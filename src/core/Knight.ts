import { KNIGHT } from '../config/growth';
import { KNIGHT_BOUNDS, KNIGHT_REVIVE, KNIGHT_START, type Obstacle, type Point } from '../config/battlefield';
import { SKILLS, type SkillDef } from '../data/skills';
import type { BattleEvent, Monster } from './Battle';
import type { KnightStats } from './Profile';
import type { Rng } from './random';
import { contains, pushOut, type Shape } from './shapes';

/** 기사가 전장에서 필요로 하는 것. Battle 이 제공한다. */
export interface KnightWorld {
  monsters: readonly Monster[];
  obstacles: readonly Obstacle[];
  rng: Rng;
  emit: (event: BattleEvent) => void;
  strike: (monster: Monster, damage: number, crit: boolean) => void;
}

/** 날아가는 검기. 한 마리에게 한 번만 적중한다. */
export interface SwordWave { origin: Point; angle: number; travelled: number; skill: SkillDef & { kind: 'wave' }; hit: Set<number> }

export type SkillResult = { ok: true } | { ok: false; reason: 'locked' | 'cooldown' | 'down' | 'ended' };

/** 검기의 앞날 두께: 이 거리만큼 뒤까지 닿는다 */
const WAVE_DEPTH = 46;

/** 플레이어가 직접 움직이는 기사 알렌. 이동·자동 공격·스킬·피해를 계산한다. */
export class Knight implements Point {
  x = KNIGHT_START.x;
  y = KNIGHT_START.y;
  hp: number;
  /** 바라보는 방향(라디안) */
  facing = 0;
  moving = false;
  /** 쓰러져 있는 남은 시간. 0 이면 살아 있다 */
  downSeconds = 0;
  shieldSeconds = 0;
  readonly cooldowns: number[] = SKILLS.map(() => 0);
  waves: SwordWave[] = [];
  private input: Point = { x: 0, y: 0 };
  private destination: Point | null = null;
  private attackWait = 0;
  private swing: { uid: number; seconds: number } | null = null;
  private cast: { skill: SkillDef; seconds: number } | null = null;
  private sinceHurt = 99;

  constructor(private _stats: KnightStats) {
    this.hp = _stats.maxHp;
  }

  get stats(): KnightStats { return this._stats; }
  get isDown(): boolean { return this.downSeconds > 0; }

  /** 능력치가 바뀌어도 HP 비율은 유지한다 */
  setStats(stats: KnightStats, heal = false): void {
    const ratio = this.hp / this._stats.maxHp;
    this._stats = stats;
    if (!this.isDown) this.hp = heal ? stats.maxHp : Math.max(1, Math.round(ratio * stats.maxHp));
  }

  /** 조이스틱 입력. 길이는 0~1 이며 넘으면 1 로 줄인다 */
  steer(x: number, y: number): void {
    const length = Math.max(1, Math.hypot(x, y));
    this.input = { x: x / length, y: y / length };
    if (x || y) this.destination = null;
  }

  /** 누른 곳으로 걸어간다 */
  walkTo(p: Point): void {
    this.destination = { x: p.x, y: p.y };
  }

  stop(): void {
    this.steer(0, 0);
    this.destination = null;
  }

  useSkill(index: number, level: number, world: KnightWorld): SkillResult {
    const skill = SKILLS[index]!;
    if (level < skill.unlockLevel) return { ok: false, reason: 'locked' };
    if (this.isDown) return { ok: false, reason: 'down' };
    if (this.cooldowns[index]! > 0 || this.cast) return { ok: false, reason: 'cooldown' };
    this.cooldowns[index] = skill.cooldown;
    if (skill.kind === 'shield') {
      this.shieldSeconds = skill.seconds;
      world.emit({ type: 'skill', skill, angle: this.facing });
      return { ok: true };
    }
    // 검기는 닿을 수 있는 가장 가까운 적을 향하고, 적이 없으면 바라보는 앞쪽으로 나간다
    const target = skill.kind === 'wave' ? this.nearest(world, skill.distance) : null;
    if (target) this.face(target);
    this.swing = null;
    this.cast = { skill, seconds: skill.windup };
    world.emit({ type: 'skill', skill, angle: this.facing });
    return { ok: true };
  }

  step(dt: number, world: KnightWorld): void {
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i]! - dt);
    this.advanceWaves(dt, world);
    if (this.isDown) {
      if ((this.downSeconds -= dt) > 0) return;
      this.downSeconds = 0;
      this.hp = this._stats.maxHp;
      this.sinceHurt = 99;
      Object.assign(this, KNIGHT_REVIVE);
      world.emit({ type: 'knightUp' });
    }
    this.shieldSeconds = Math.max(0, this.shieldSeconds - dt);
    this.sinceHurt += dt;
    if (this.sinceHurt > KNIGHT.regenDelay) this.hp = Math.min(this._stats.maxHp, this.hp + this._stats.maxHp * KNIGHT.regenRatio * dt);
    this.move(dt, world);
    this.act(dt, world);
  }

  /** 방어력·보호막을 적용해 피해를 받는다. bossGuard 는 보스 피해 감소 비율 */
  hurt(raw: number, world: Pick<KnightWorld, 'emit'>, bossGuard = 0): void {
    if (this.isDown) return;
    const shield = SKILLS.find((s) => s.kind === 'shield')!;
    const guard = this.shieldSeconds > 0 && shield.kind === 'shield' ? shield.guard : 0;
    const damage = Math.max(1, Math.round(raw * (100 / (100 + this._stats.defense)) * (1 - guard) * (1 - bossGuard)));
    this.hp = Math.max(0, this.hp - damage);
    this.sinceHurt = 0;
    world.emit({ type: 'knightHurt', damage, at: { x: this.x, y: this.y }, blocked: guard > 0 });
    if (this.hp > 0) return;
    this.downSeconds = KNIGHT.reviveSeconds;
    this.shieldSeconds = 0;
    this.swing = this.cast = null;
    this.moving = false;
    this.destination = null;
    world.emit({ type: 'knightDown' });
  }

  private move(dt: number, world: KnightWorld): void {
    let { x: vx, y: vy } = this.input;
    if (this.destination) {
      const dx = this.destination.x - this.x, dy = this.destination.y - this.y, d = Math.hypot(dx, dy);
      if (d < KNIGHT.moveSpeed * dt) this.destination = null;
      else [vx, vy] = [dx / d, dy / d];
    }
    const from = { x: this.x, y: this.y };
    this.x += vx * KNIGHT.moveSpeed * dt;
    this.y += vy * KNIGHT.moveSpeed * dt;
    pushOut(this, KNIGHT.bodyRadius, world.obstacles);
    this.clamp();
    const speed = Math.hypot(this.x - from.x, this.y - from.y) / dt;
    this.moving = (vx !== 0 || vy !== 0) && speed > 8;
    // 장애물에 막혀 더 갈 수 없으면 자동 이동을 끝낸다
    if (this.destination && speed < KNIGHT.moveSpeed * 0.15) this.destination = null;
    if (this.moving && !this.swing && !this.cast) this.facing = Math.atan2(vy, vx);
  }

  private clamp(): void {
    this.x = Math.max(KNIGHT_BOUNDS.minX, Math.min(KNIGHT_BOUNDS.maxX, this.x));
    this.y = Math.max(KNIGHT_BOUNDS.minY, Math.min(KNIGHT_BOUNDS.maxY, this.y));
  }

  private act(dt: number, world: KnightWorld): void {
    this.attackWait -= dt;
    if (this.cast) {
      if ((this.cast.seconds -= dt) <= 0) {
        const { skill } = this.cast;
        this.cast = null;
        this.release(skill, world);
      }
      return;
    }
    if (this.swing) {
      if ((this.swing.seconds -= dt) > 0) return;
      const uid = this.swing.uid;
      this.swing = null;
      const target = world.monsters.find((m) => m.uid === uid && this.distance(m) <= KNIGHT.attackRange * 1.2) ?? this.nearest(world, KNIGHT.attackRange);
      if (!target) return;
      const { x, y } = target;
      world.emit({ type: 'knightStrike', at: { x, y } });
      this.hitAll(world, { type: 'circle', x, y, r: KNIGHT.cleaveRadius }, 1);
      return;
    }
    if (this.attackWait > 0) return;
    const target = this.nearest(world, KNIGHT.attackRange);
    if (!target) return void (this.attackWait = 0);
    // 남은 음수 시간을 이월해서 실제 공격 속도가 능력치와 일치하게 한다
    this.attackWait = 1 / this._stats.attacksPerSecond + Math.max(this.attackWait, -dt);
    this.face(target);
    this.swing = { uid: target.uid, seconds: KNIGHT.windup };
    world.emit({ type: 'knightAttack', target: { x: target.x, y: target.y } });
  }

  private release(skill: SkillDef, world: KnightWorld): void {
    if (skill.kind === 'wave') this.waves.push({ origin: { x: this.x, y: this.y }, angle: this.facing, travelled: 0, skill, hit: new Set() });
    if (skill.kind === 'spin') this.hitAll(world, { type: 'circle', x: this.x, y: this.y, r: skill.radius }, skill.power * this._stats.skillDamage);
    world.emit({ type: 'skillRelease', skill, at: { x: this.x, y: this.y } });
  }

  private advanceWaves(dt: number, world: KnightWorld): void {
    this.waves = this.waves.filter((w) => {
      const { speed, distance, halfWidth, power } = w.skill;
      const tail = Math.max(0, w.travelled - WAVE_DEPTH);
      w.travelled = Math.min(distance, w.travelled + speed * dt);
      const area: Shape = {
        type: 'line', x: w.origin.x + Math.cos(w.angle) * tail, y: w.origin.y + Math.sin(w.angle) * tail,
        angle: w.angle, length: w.travelled - tail, halfWidth,
      };
      this.hitAll(world, area, power * this._stats.skillDamage, w.hit);
      return w.travelled < distance;
    });
  }

  private hitAll(world: KnightWorld, area: Shape, power: number, already?: Set<number>): void {
    for (const m of world.monsters.filter((m) => contains(area, m) && !already?.has(m.uid))) {
      already?.add(m.uid);
      const crit = world.rng() < this._stats.critChance;
      world.strike(m, this._stats.attack * power * (crit ? KNIGHT.critMultiplier : 1), crit);
    }
  }

  private nearest(world: KnightWorld, range: number): Monster | null {
    let best: Monster | null = null, near = range;
    for (const m of world.monsters) {
      const d = this.distance(m);
      if (d <= near) [best, near] = [m, d];
    }
    return best;
  }

  private distance(p: Point): number { return Math.hypot(p.x - this.x, p.y - this.y); }
  private face(p: Point): void { this.facing = Math.atan2(p.y - this.y, p.x - this.x); }
}
