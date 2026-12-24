import { BALANCE } from '../config/balance';
import { HERO_BODY_RADIUS, OBSTACLES, PATH_LENGTH, heroPoint, pointAt, type Obstacle, type Point } from '../config/battlefield';
import type { AttackStyle, HeroDef } from '../data/heroes';
import { NO_MODIFIERS, type Modifiers } from '../data/modifiers';
import { MONSTERS, type MonsterDef } from '../data/monsters';
import type { SkillDef } from '../data/skills';
import type { WaveDef } from '../data/waves';
import { newBossState, openingMultiplier, stepBoss, type BossCast, type BossState } from './bossAi';
import type { Knight, KnightWorld, SkillResult } from './Knight';
import type { Unlock } from './Profile';
import type { Rng } from './random';
import { contains } from './shapes';

export interface Monster extends Point {
  uid: number;
  def: MonsterDef;
  hp: number;
  maxHp: number;
  speed: number;
  distance: number;
  slowFactor: number;
  slowSeconds: number;
  /** 등장 직후 멈춰 있는 시간 (보스의 포효) */
  entranceSeconds: number;
  /** 성문 앞에서 공격이 끝날 때까지 남은 시간. 아직 걷는 중이면 null */
  gateSeconds: number | null;
  /** 기사를 공격하는 동작이 끝날 때까지 남은 시간. 공격 중이 아니면 null */
  strikeSeconds: number | null;
  strikeWait: number;
  /** 보스만: 공격 패턴 진행 상태 */
  boss: BossState | null;
}

/** 지원 영웅 한 칸의 전투 상태 */
export interface SupportState { hp: number; /** 기절이 풀릴 때까지 남은 시간. 0 이면 싸울 수 있다 */ downSeconds: number }

/** 화면 연출용 알림. 규칙 계산에는 쓰이지 않는다. */
export type BattleEvent =
  /** 공격 동작 시작. windup 초 뒤에 release 가 온다 */
  | { type: 'attack'; slot: number; hero: HeroDef; target: Point }
  /** 타격·발사 순간. travel 초 뒤에 impact 가 온다 */
  | { type: 'release'; slot: number; style: AttackStyle; targetUid: number; target: Point; travel: number }
  | { type: 'impact'; style: AttackStyle; at: Point; radius: number }
  | { type: 'hit'; uid: number; at: Point; damage: number; crit: boolean }
  | { type: 'kill'; monster: Monster; gold: number }
  | { type: 'leak'; monster: Monster; damage: number }
  | { type: 'boss'; monster: Monster }
  | { type: 'knightAttack'; target: Point }
  | { type: 'knightStrike'; at: Point }
  | { type: 'skill'; skill: SkillDef; angle: number }
  | { type: 'skillRelease'; skill: SkillDef; at: Point }
  | { type: 'knightHurt'; damage: number; at: Point; blocked: boolean }
  | { type: 'knightDown' }
  | { type: 'knightUp' }
  | { type: 'heroHurt'; slot: number; damage: number }
  | { type: 'heroDown'; slot: number }
  | { type: 'levelUp'; level: number; unlocks: Unlock[] }
  /** 보스의 예고된 공격이 떨어지는 순간 */
  | { type: 'bossStrike'; cast: BossCast }
  | { type: 'waveStart'; wave: number; boss: boolean }
  | { type: 'waveClear'; wave: number; gold: number }
  | { type: 'end'; won: boolean };

/** 덩치 큰 보스는 차원문에서 조금 나온 자리에 나타난다 */
const BOSS_START = 60;

/** 진행 중인 공격 동작 */
interface Swing { hero: HeroDef; targetUid: number; seconds: number; strikesLeft: number }

interface PendingHit { hero: HeroDef; damage: number; crit: boolean; seconds: number; targetUid: number; at: Point }

export interface BattleHooks {
  board: () => readonly (HeroDef | null)[];
  rng: Rng;
  emit: (event: BattleEvent) => void;
  onKill: (monster: Monster, byKnight: boolean) => void;
  onLeak: (monster: Monster) => void;
  /** 직접 조작하는 기사. 없으면 지원 영웅만 싸운다 */
  knight?: Knight;
  /** 강화 카드·레벨·장비의 합산 효과 */
  modifiers?: () => Modifiers;
}

/** 전체 지원 효과 합산 (중첩 상한 적용) */
export function auraOf(board: readonly (HeroDef | null)[]): { attackBonus: number; guard: number } {
  let attackBonus = 0, guard = 0;
  for (const hero of board) {
    attackBonus += hero?.aura?.attackBonus ?? 0;
    guard += hero?.aura?.guard ?? 0;
  }
  return { attackBonus: Math.min(attackBonus, BALANCE.maxAttackBonus), guard: Math.min(guard, BALANCE.maxGuard) };
}

/** 성문을 통과한 몬스터가 왕국에 주는 피해 */
export const leakDamage = (def: MonsterDef, guard: number): number => Math.max(1, Math.round(def.damage * (1 - guard)));

/** 한 웨이브 안의 몬스터 등장·이동과 영웅 자동 공격을 계산한다. */
export class Battle {
  readonly monsters: Monster[] = [];
  private wave: WaveDef | null = null;
  private spawned = 0;
  private spawnTimer = 0;
  private nextUid = 1;
  private pending: PendingHit[] = [];
  private readonly cooldowns: number[] = [];
  private readonly swings: (Swing | null)[] = [];
  private readonly supports: SupportState[] = [];

  constructor(private readonly hooks: BattleHooks) {}

  get remaining(): number {
    return this.monsters.length + (this.wave ? this.wave.spawns.length - this.spawned : 0);
  }

  private get modifiers(): Modifiers { return this.hooks.modifiers?.() ?? NO_MODIFIERS; }

  supportMaxHp(hero: HeroDef): number { return Math.round(hero.maxHp * (1 + this.modifiers.allHp)); }

  support(slot: number): SupportState {
    const hero = this.hooks.board()[slot];
    return (this.supports[slot] ??= { hp: hero ? this.supportMaxHp(hero) : 0, downSeconds: 0 });
  }

  /** 모든 지원 영웅의 체력을 채운다 (웨이브 시작, 최대 HP 증가) */
  healSupports(): void {
    this.hooks.board().forEach((hero, slot) => { if (hero) this.support(slot).hp = this.supportMaxHp(hero); });
  }

  useSkill(index: number, level: number): SkillResult {
    return this.hooks.knight?.useSkill(index, level, this.knightWorld()) ?? { ok: false, reason: 'locked' };
  }

  startWave(wave: WaveDef): void {
    this.healSupports();
    this.wave = wave;
    this.spawned = 0;
    this.spawnTimer = 0;
  }

  /** 칸의 영웅이 바뀌면 호출한다. 새 영웅은 등장 연출만큼 기다렸다가 공격한다. */
  resetSlot(slot: number): void {
    this.swings[slot] = null;
    this.cooldowns[slot] = 0.35;
    delete this.supports[slot];
  }

  step(dt: number): void {
    this.spawn(dt);
    this.move(dt);
    this.resolveHits(dt);
    this.swing(dt);
    this.attack(dt);
    this.hooks.knight?.step(dt, this.knightWorld());
  }

  private spawn(dt: number): void {
    if (!this.wave || this.spawned >= this.wave.spawns.length) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer += this.wave.interval;
    const def = MONSTERS[this.wave.spawns[this.spawned++]!];
    const hp = Math.round(def.hp * (def.boss ? this.wave.bossHpScale : this.wave.hpScale));
    const monster: Monster = {
      uid: this.nextUid++, def, hp, maxHp: hp, speed: def.speed * this.wave.speedScale,
      distance: def.boss ? BOSS_START : 0, slowFactor: 1, slowSeconds: 0,
      entranceSeconds: def.boss ? BALANCE.bossEntrance : 0, gateSeconds: null, strikeSeconds: null, strikeWait: 0.3,
      boss: def.boss ? newBossState() : null, ...pointAt(def.boss ? BOSS_START : 0),
    };
    this.monsters.push(monster);
    if (def.boss) this.hooks.emit({ type: 'boss', monster });
  }

  private move(dt: number): void {
    for (const m of [...this.monsters]) {
      if (m.slowSeconds > 0 && (m.slowSeconds -= dt) <= 0) m.slowFactor = 1;
      if (m.entranceSeconds > 0) {
        m.entranceSeconds -= dt;
        continue;
      }
      if (m.gateSeconds === null && this.engage(m, dt)) continue;
      if (m.gateSeconds === null) {
        m.distance = Math.min(PATH_LENGTH, m.distance + m.speed * m.slowFactor * dt);
        Object.assign(m, pointAt(m.distance));
        if (m.distance >= PATH_LENGTH) m.gateSeconds = BALANCE.gatePause + BALANCE.gateWindup;
        continue;
      }
      // 성문 공격: 준비 동작이 끝나기 전에 쓰러뜨리면 막을 수 있다
      if ((m.gateSeconds -= dt) > 0) continue;
      this.remove(m);
      this.hooks.onLeak(m);
    }
  }

  /** 가까운 기사를 공격하거나 보스 패턴을 쓴다. 그동안 제자리에 멈춰 있으면 true */
  private engage(m: Monster, dt: number): boolean {
    const knight = this.hooks.knight;
    if (m.boss) {
      const struck = stepBoss(m.boss, m, this.bossTargets(m), this.wave?.bossPatterns ?? [], dt, this.hooks.rng);
      if (struck) this.bossStrike(struck);
      return m.boss.cast !== null;
    }
    m.strikeWait -= dt;
    if (!knight || knight.isDown) {
      m.strikeSeconds = null;
      return false;
    }
    const distance = Math.hypot(knight.x - m.x, knight.y - m.y);
    if (m.strikeSeconds === null) {
      if (m.strikeWait > 0 || distance > BALANCE.strikeRange) return false;
      m.strikeSeconds = BALANCE.strikeWindup;
      return true;
    }
    if ((m.strikeSeconds -= dt) > 0) return true;
    m.strikeSeconds = null;
    m.strikeWait = BALANCE.strikeCooldown;
    // 준비 동작 중에 물러나면 피할 수 있다
    if (distance <= BALANCE.strikeReach) knight.hurt(m.def.strike * this.power, this.hooks);
    return true;
  }

  private get power(): number { return this.wave?.powerScale ?? 1; }

  /** 기사를 먼저 노리고, 쓰러져 있으면 가까운 지원 영웅을 노린다 */
  private bossTargets(m: Monster): Point[] {
    const { knight } = this.hooks;
    if (knight && !knight.isDown) return [knight];
    return this.hooks.board().flatMap((hero, slot) => (hero && !this.support(slot).downSeconds ? [heroPoint(slot)] : []))
      .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
  }

  private bossStrike(cast: BossCast): void {
    const { knight, board, emit } = this.hooks, { bossGuard } = this.modifiers, damage = cast.pattern.damage * this.power;
    const inside = (p: Point) => cast.shapes.some((s) => contains(s, p));
    emit({ type: 'bossStrike', cast });
    if (knight && inside(knight)) knight.hurt(damage, this.hooks, bossGuard);
    board().forEach((hero, slot) => {
      const state = this.support(slot);
      if (!hero || state.downSeconds > 0 || !inside(heroPoint(slot))) return;
      const dealt = Math.round(damage * (1 - bossGuard));
      state.hp = Math.max(0, state.hp - dealt);
      emit({ type: 'heroHurt', slot, damage: dealt });
      if (state.hp > 0) return;
      state.downSeconds = BALANCE.heroDownSeconds;
      this.swings[slot] = null;
      emit({ type: 'heroDown', slot });
    });
  }

  private knightWorld(): KnightWorld {
    const bodies = this.hooks.board().flatMap((hero, slot): Obstacle[] => (hero ? [{ type: 'circle', ...heroPoint(slot), r: HERO_BODY_RADIUS }] : []));
    return {
      monsters: this.monsters, obstacles: [...OBSTACLES, ...bodies], rng: this.hooks.rng, emit: this.hooks.emit,
      strike: (m, damage, crit) => this.damage(m, damage, crit, true),
    };
  }

  private attack(dt: number): void {
    const { allAttackSpeed } = this.modifiers;
    this.hooks.board().forEach((hero, slot) => {
      const state = this.support(slot);
      if (hero && state.downSeconds > 0) {
        if ((state.downSeconds -= dt) > 0) return;
        state.downSeconds = 0;
        state.hp = this.supportMaxHp(hero);
      }
      const cooldown = (this.cooldowns[slot] ?? 0) - dt;
      this.cooldowns[slot] = Math.max(0, cooldown);
      if (!hero || cooldown > 0) return;
      const from = heroPoint(slot);
      const target = this.findTarget(from, hero.range);
      if (!target) return;
      // 남은 음수 시간을 이월해서 실제 공격 속도가 데이터와 일치하게 한다
      this.cooldowns[slot] = 1 / (hero.attacksPerSecond * (1 + allAttackSpeed)) + Math.max(cooldown, -dt);
      this.swings[slot] = { hero, targetUid: target.uid, seconds: hero.windup, strikesLeft: hero.strikes?.count ?? 1 };
      this.hooks.emit({ type: 'attack', slot, hero, target: { x: target.x, y: target.y } });
    });
  }

  /** 준비 동작을 진행하고, 타격 시점이 되면 피해를 내보낸다 */
  private swing(dt: number): void {
    const board = this.hooks.board();
    const { attackBonus } = auraOf(board);
    this.swings.forEach((swing, slot) => {
      if (!swing) return;
      // 준비 중에 판매·합성된 영웅의 공격은 취소된다
      if (board[slot] !== swing.hero) return void (this.swings[slot] = null);
      if ((swing.seconds -= dt) > 0) return;
      const { hero } = swing;
      swing.seconds += hero.strikes?.gap ?? 0;
      if (--swing.strikesLeft <= 0) this.swings[slot] = null;
      const from = heroPoint(slot);
      // 준비 동작 중에 대상이 쓰러졌으면 다른 적을 노린다
      const target = this.monsters.find((m) => m.uid === swing.targetUid) ?? this.findTarget(from, hero.range);
      if (!target) return;
      swing.targetUid = target.uid;
      const crit = !!hero.critChance && this.hooks.rng() < hero.critChance;
      const damage = Math.round(hero.attack * (1 + attackBonus + this.modifiers.allAttack) * (crit ? BALANCE.critMultiplier : 1));
      const at = { x: target.x, y: target.y };
      const travel = hero.projectileSpeed ? Math.hypot(at.x - from.x, at.y - from.y) / hero.projectileSpeed : 0;
      this.pending.push({ hero, damage, crit, seconds: travel, targetUid: target.uid, at });
      this.hooks.emit({ type: 'release', slot, style: hero.style, targetUid: target.uid, target: at, travel });
    });
  }

  /** 사거리 안에서 성문에 가장 가까운 몬스터를 고른다 */
  private findTarget(from: Point, range: number): Monster | null {
    let best: Monster | null = null;
    for (const m of this.monsters) {
      if (Math.hypot(m.x - from.x, m.y - from.y) <= range && (!best || m.distance > best.distance)) best = m;
    }
    return best;
  }

  private resolveHits(dt: number): void {
    const landed: PendingHit[] = [];
    this.pending = this.pending.filter((hit) => {
      hit.seconds -= dt;
      if (hit.seconds > 0) return true;
      landed.push(hit);
      return false;
    });
    for (const hit of landed) {
      const target = this.monsters.find((m) => m.uid === hit.targetUid);
      if (target) hit.at = { x: target.x, y: target.y };
      const { style, splashRadius } = hit.hero;
      // 단일 공격은 대상이 먼저 쓰러지면 빗나가고, 범위 공격은 그 자리에서 터진다
      if (!splashRadius && !target) continue;
      this.hooks.emit({ type: 'impact', style, at: hit.at, radius: splashRadius });
      const victims = splashRadius
        ? this.monsters.filter((m) => Math.hypot(m.x - hit.at.x, m.y - hit.at.y) <= splashRadius)
        : [target!];
      for (const m of victims) {
        if (hit.hero.slow) this.slow(m, hit.hero.slow);
        this.damage(m, hit.damage, hit.crit, false);
      }
    }
  }

  private slow(m: Monster, { factor, seconds }: { factor: number; seconds: number }): void {
    m.slowFactor = Math.min(m.slowFactor, m.def.boss ? 1 - (1 - factor) * BALANCE.bossSlowResist : factor);
    m.slowSeconds = Math.max(m.slowSeconds, seconds);
  }

  private damage(m: Monster, base: number, crit: boolean, byKnight: boolean): void {
    if (m.hp <= 0) return;
    const damage = Math.round(base * (m.def.boss ? (1 + this.modifiers.bossDamage) * openingMultiplier(m.boss) : 1));
    m.hp -= damage;
    this.hooks.emit({ type: 'hit', uid: m.uid, at: { x: m.x, y: m.y }, damage, crit });
    if (m.hp > 0) return;
    this.remove(m);
    this.hooks.onKill(m, byKnight);
  }

  private remove(m: Monster): void {
    const i = this.monsters.indexOf(m);
    if (i >= 0) this.monsters.splice(i, 1);
  }
}
