import { BALANCE, BOARD_SIZE } from '../config/balance';
import { GRADES, type Grade } from '../data/grades';
import { heroesOfGrade, type HeroDef } from '../data/heroes';
import { pick, pickWeighted, type Rng } from './random';

export type SummonResult =
  | { ok: true; slot: number; hero: HeroDef }
  | { ok: false; reason: 'no-gold' | 'board-full' };

export type MergeResult =
  | { ok: true; slot: number; consumed: number[]; hero: HeroDef }
  | { ok: false; reason: 'empty' | 'max-grade' | 'not-enough' };

export type SellResult = { ok: true; gold: number } | { ok: false; reason: 'empty' };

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

  constructor(private readonly rng: Rng = Math.random) {}

  get gold(): number { return this._gold; }
  get hp(): number { return this._hp; }
  get wave(): number { return this._wave; }
  get board(): readonly (HeroDef | null)[] { return this.slots; }
  get heroCount(): number { return this.slots.filter(Boolean).length; }
  get isBoardFull(): boolean { return !this.slots.includes(null); }
  get canSummon(): boolean { return !this.isBoardFull && this._gold >= BALANCE.summonCost; }

  /** 변경 알림을 구독한다. 반환된 함수를 호출하면 해제된다. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  countOf(heroId: string): number {
    return this.slots.filter((h) => h?.id === heroId).length;
  }

  canMerge(slot: number): boolean {
    const hero = this.slots[slot];
    return !!hero && GRADES[hero.grade].next !== null && this.countOf(hero.id) >= BALANCE.mergeCount;
  }

  summon(): SummonResult {
    const slot = this.slots.indexOf(null);
    if (slot < 0) return { ok: false, reason: 'board-full' };
    if (this._gold < BALANCE.summonCost) return { ok: false, reason: 'no-gold' };

    const grade = pickWeighted(Object.keys(GRADES) as Grade[], (g) => GRADES[g].summonWeight, this.rng);
    const hero = pick(heroesOfGrade(grade), this.rng);
    this._gold -= BALANCE.summonCost;
    this.slots[slot] = hero;
    this.notify();
    return { ok: true, slot, hero };
  }

  /** 선택한 칸의 영웅과 같은 영웅 2명을 소모해, 선택한 칸에 다음 등급 랜덤 영웅을 만든다. */
  merge(slot: number): MergeResult {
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
    this.notify();
    return { ok: true, slot, consumed, hero };
  }

  sell(slot: number): SellResult {
    const hero = this.slots[slot];
    if (!hero) return { ok: false, reason: 'empty' };
    const gold = GRADES[hero.grade].sellPrice;
    this.slots[slot] = null;
    this._gold += gold;
    this.notify();
    return { ok: true, gold };
  }

  /** 시간 경과에 따른 골드 수입 (임시 경제) */
  tick(deltaSeconds: number): void {
    this.incomeRemainder += deltaSeconds * BALANCE.goldPerSecond;
    const earned = Math.floor(this.incomeRemainder);
    if (earned <= 0) return;
    this.incomeRemainder -= earned;
    this._gold += earned;
    this.notify();
  }

  /* 아래 두 함수는 전투 시스템이 호출할 진입점이다. 화면 표시는 이미 연결되어 있다. */
  damageKingdom(amount: number): void {
    this._hp = Math.max(0, this._hp - amount);
    this.notify();
  }

  advanceWave(): void {
    this._wave += 1;
    this.notify();
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
