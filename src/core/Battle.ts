import { BALANCE } from '../config/balance';
import { PATH_LENGTH, heroPoint, pointAt, type Point } from '../config/battlefield';
import type { AttackStyle, HeroDef } from '../data/heroes';
import { MONSTERS, type MonsterDef } from '../data/monsters';
import type { WaveDef } from '../data/waves';
import type { Rng } from './random';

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
}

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
  onKill: (monster: Monster) => void;
  onLeak: (monster: Monster) => void;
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

  constructor(private readonly hooks: BattleHooks) {}

  get remaining(): number {
    return this.monsters.length + (this.wave ? this.wave.spawns.length - this.spawned : 0);
  }

  startWave(wave: WaveDef): void {
    this.wave = wave;
    this.spawned = 0;
    this.spawnTimer = 0;
  }

  /** 칸의 영웅이 바뀌면 호출한다. 새 영웅은 등장 연출만큼 기다렸다가 공격한다. */
  resetSlot(slot: number): void {
    this.swings[slot] = null;
    this.cooldowns[slot] = 0.35;
  }

  step(dt: number): void {
    this.spawn(dt);
    this.move(dt);
    this.resolveHits(dt);
    this.swing(dt);
    this.attack(dt);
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
      entranceSeconds: def.boss ? BALANCE.bossEntrance : 0, gateSeconds: null, ...pointAt(def.boss ? BOSS_START : 0),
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

  private attack(dt: number): void {
    this.hooks.board().forEach((hero, slot) => {
      const cooldown = (this.cooldowns[slot] ?? 0) - dt;
      this.cooldowns[slot] = Math.max(0, cooldown);
      if (!hero || cooldown > 0) return;
      const from = heroPoint(slot);
      const target = this.findTarget(from, hero.range);
      if (!target) return;
      // 남은 음수 시간을 이월해서 실제 공격 속도가 데이터와 일치하게 한다
      this.cooldowns[slot] = 1 / hero.attacksPerSecond + Math.max(cooldown, -dt);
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
      const damage = Math.round(hero.attack * (1 + attackBonus) * (crit ? BALANCE.critMultiplier : 1));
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
      for (const m of victims) this.damage(m, hit);
    }
  }

  private damage(m: Monster, { hero, damage, crit }: PendingHit): void {
    m.hp -= damage;
    this.hooks.emit({ type: 'hit', uid: m.uid, at: { x: m.x, y: m.y }, damage, crit });
    if (hero.slow) {
      const factor = m.def.boss ? 1 - (1 - hero.slow.factor) * BALANCE.bossSlowResist : hero.slow.factor;
      m.slowFactor = Math.min(m.slowFactor, factor);
      m.slowSeconds = Math.max(m.slowSeconds, hero.slow.seconds);
    }
    if (m.hp > 0) return;
    this.remove(m);
    this.hooks.onKill(m);
  }

  private remove(m: Monster): void {
    const i = this.monsters.indexOf(m);
    if (i >= 0) this.monsters.splice(i, 1);
  }
}
