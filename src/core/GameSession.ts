import { BALANCE, BOARD_SIZE } from '../config/balance';
import { GRADES, type Grade } from '../data/grades';
import { buildWave } from '../data/waves';
import { Battle, auraOf, leakDamage, type BattleEvent, type Monster } from './Battle';
import { heroesOfGrade, type HeroDef } from '../data/heroes';
import { pick, pickWeighted, type Rng } from './random';

export type SummonResult =
  | { ok: true; slot: number; hero: HeroDef }
  | { ok: false; reason: 'no-gold' | 'board-full' | 'ended' };

export type MergeResult =
  | { ok: true; slot: number; consumed: number[]; hero: HeroDef }
  | { ok: false; reason: 'empty' | 'max-grade' | 'not-enough' | 'ended' };

export type SellResult = { ok: true; gold: number } | { ok: false; reason: 'empty' | 'ended' };

/** prepare: 웨이브 사이 준비 시간 */
export type Phase = 'prepare' | 'combat' | 'won' | 'lost';

/** 전투 계산 간격. 기기 프레임과 무관하게 같은 결과가 나오도록 고정한다. */
const STEP = 1 / 30;

/**
 * 한 판의 상태와 규칙. Phaser 에 의존하지 않으므로 단독으로 테스트할 수 있다.
 * 상태가 바뀌면 구독자에게 알리고, 화면은 이 값을 읽어서 다시 그린다.
 */
export class GameSession {
  private readonly slots: (HeroDef | null)[] = Array.from({ length: BOARD_SIZE }, () => null);
  private readonly listeners = new Set<() => void>();
  private _gold: number = BALANCE.startGold;
  private _hp: number = BALANCE.kingdomMaxHp;
  private _wave: number = BALANCE.startWave;
  private incomeRemainder = 0;
  private stepRemainder = 0;
  private readonly battleListeners = new Set<(event: BattleEvent) => void>();
  private readonly battle: Battle;
  private _phase: Phase = 'prepare';
  private _prepareLeft: number = BALANCE.firstPrepareSeconds;
  private _earnedGold = 0;
  private _kills = 0;

  constructor(private readonly rng: Rng = Math.random) {
    this.battle = new Battle({
      board: () => this.slots,
      rng: () => this.rng(),
      emit: (event) => this.emit(event),
      onKill: (monster) => this.handleKill(monster),
      onLeak: (monster) => this.handleLeak(monster),
    });
  }

  get phase(): Phase { return this._phase; }
  get isOver(): boolean { return this._phase === 'won' || this._phase === 'lost'; }
  get prepareLeft(): number { return this._prepareLeft; }
  get monsters(): readonly Monster[] { return this.battle.monsters; }
  /** 이번 웨이브에서 아직 처리하지 못한 적의 수 */
  get enemiesLeft(): number { return this.battle.remaining; }
  /** 이번 판에서 번 골드 (시작 골드와 판매 금액 제외) */
  get earnedGold(): number { return this._earnedGold; }
  get kills(): number { return this._kills; }
  get aura(): { attackBonus: number; guard: number } { return auraOf(this.slots); }

  get gold(): number { return this._gold; }
  get hp(): number { return this._hp; }
  get wave(): number { return this._wave; }
  get board(): readonly (HeroDef | null)[] { return this.slots; }
  get heroCount(): number { return this.slots.filter(Boolean).length; }
  get isBoardFull(): boolean { return !this.slots.includes(null); }
  get canSummon(): boolean { return !this.isOver && !this.isBoardFull && this._gold >= BALANCE.summonCost; }

  /** 변경 알림을 구독한다. 반환된 함수를 호출하면 해제된다. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** 전투 연출용 알림을 구독한다. */
  onBattleEvent(listener: (event: BattleEvent) => void): () => void {
    this.battleListeners.add(listener);
    return () => this.battleListeners.delete(listener);
  }

  countOf(heroId: string): number {
    return this.slots.filter((h) => h?.id === heroId).length;
  }

  canMerge(slot: number): boolean {
    const hero = this.slots[slot];
    return !!hero && GRADES[hero.grade].next !== null && this.countOf(hero.id) >= BALANCE.mergeCount;
  }

  summon(): SummonResult {
    if (this.isOver) return { ok: false, reason: 'ended' };
    const slot = this.slots.indexOf(null);
    if (slot < 0) return { ok: false, reason: 'board-full' };
    if (this._gold < BALANCE.summonCost) return { ok: false, reason: 'no-gold' };

    const grade = pickWeighted(Object.keys(GRADES) as Grade[], (g) => GRADES[g].summonWeight, this.rng);
    const hero = pick(heroesOfGrade(grade), this.rng);
    this._gold -= BALANCE.summonCost;
    this.slots[slot] = hero;
    this.battle.resetSlot(slot);
    this.notify();
    return { ok: true, slot, hero };
  }

  /** 선택한 칸의 영웅과 같은 영웅 2명을 소모해, 선택한 칸에 다음 등급 랜덤 영웅을 만든다. */
  merge(slot: number): MergeResult {
    if (this.isOver) return { ok: false, reason: 'ended' };
    const source = this.slots[slot];
    if (!source) return { ok: false, reason: 'empty' };
    const nextGrade = GRADES[source.grade].next;
    if (!nextGrade) return { ok: false, reason: 'max-grade' };
    if (!this.canMerge(slot)) return { ok: false, reason: 'not-enough' };

    const consumed: number[] = [];
    this.slots.forEach((h, i) => {
      if (i !== slot && h?.id === source.id && consumed.length < BALANCE.mergeCount - 1) consumed.push(i);
    });
    for (const i of consumed) this.slots[i] = null;
    const hero = pick(heroesOfGrade(nextGrade), this.rng);
    this.slots[slot] = hero;
    this.battle.resetSlot(slot);
    this.notify();
    return { ok: true, slot, consumed, hero };
  }

  sell(slot: number): SellResult {
    if (this.isOver) return { ok: false, reason: 'ended' };
    const hero = this.slots[slot];
    if (!hero) return { ok: false, reason: 'empty' };
    const gold = GRADES[hero.grade].sellPrice;
    this.slots[slot] = null;
    this._gold += gold;
    this.notify();
    return { ok: true, gold };
  }

  /** 시간을 진행한다. 자동 수입과 전투가 함께 흐른다. */
  tick(deltaSeconds: number): void {
    this.stepRemainder += deltaSeconds;
    while (this.stepRemainder >= STEP && !this.isOver) {
      this.stepRemainder -= STEP;
      this.step(STEP);
    }
    if (this.isOver) return;
    this.incomeRemainder += deltaSeconds * BALANCE.goldPerSecond;
    const income = Math.floor(this.incomeRemainder);
    if (income <= 0) return;
    this.incomeRemainder -= income;
    this.earn(income);
  }

  /** 골드를 획득한다. 결과 화면의 획득 골드에도 합산된다. */
  earn(amount: number): void {
    this._gold += amount;
    this._earnedGold += amount;
    this.notify();
  }

  /** 왕국 피해. HP 가 0 이 되면 패배한다. */
  damageKingdom(amount: number): void {
    if (this.isOver) return;
    this._hp = Math.max(0, this._hp - amount);
    if (this._hp === 0) this.finish(false);
    else this.notify();
  }

  private step(dt: number): void {
    // 준비 시간에도 battle 을 진행해 재공격 대기 시간이 자연스럽게 흐르게 한다
    this.battle.step(dt);
    if (this._phase === 'prepare') {
      this._prepareLeft = Math.max(0, this._prepareLeft - dt);
      if (this._prepareLeft === 0) this.startWave();
    } else if (this._phase === 'combat' && this.battle.remaining === 0) {
      this.clearWave();
    }
  }

  private startWave(): void {
    const wave = buildWave(this._wave);
    this._phase = 'combat';
    this.battle.startWave(wave);
    this.emit({ type: 'waveStart', wave: this._wave, boss: wave.hasBoss });
    this.notify();
  }

  private clearWave(): void {
    const gold = buildWave(this._wave).clearGold;
    this.emit({ type: 'waveClear', wave: this._wave, gold });
    this._phase = 'prepare';
    this._prepareLeft = BALANCE.prepareSeconds;
    this._wave += 1;
    this.earn(gold);
  }

  private handleKill(monster: Monster): void {
    if (this.isOver) return;
    this._kills += 1;
    // 보스 보상은 등장 회차마다 커진다 (5웨이브 1배, 10웨이브 2배 …)
    const gold = monster.def.reward * (monster.def.boss ? this._wave / BALANCE.bossEvery : 1);
    this.emit({ type: 'kill', monster, gold });
    this.earn(gold);
    if (monster.def.boss && this._wave === BALANCE.finalWave) this.finish(true);
  }

  private handleLeak(monster: Monster): void {
    if (this.isOver) return;
    // 최종 보스가 성문을 통과하면 처치할 기회가 없으므로 즉시 패배한다
    const finalBoss = monster.def.boss && this._wave === BALANCE.finalWave;
    const damage = finalBoss ? this._hp : leakDamage(monster.def, this.aura.guard);
    this.emit({ type: 'leak', monster, damage });
    this.damageKingdom(damage);
  }

  private finish(won: boolean): void {
    this._phase = won ? 'won' : 'lost';
    this.emit({ type: 'end', won });
    this.notify();
  }

  private emit(event: BattleEvent): void {
    // 승패가 정해진 뒤 같은 계산 단계에 남아 있던 타격은 알리지 않는다
    if (this.isOver && event.type !== 'end') return;
    for (const listener of this.battleListeners) listener(event);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
