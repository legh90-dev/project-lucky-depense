import { CARDS, CARD_CHOICES, type CardDef } from '../data/cards';
import { sumModifiers, type Modifiers } from '../data/modifiers';
import { pick, type Rng } from './random';

/** 이번 토벌에서만 유지되는 성장(강화 카드). 재도전하면 새로 만들어지므로 저절로 초기화된다. */
export class RunState {
  private readonly stacks = new Map<string, number>();
  /** 지금 고를 수 있는 카드. 비어 있으면 선택할 때가 아니다 */
  offers: readonly CardDef[] = [];

  stackOf(id: string): number { return this.stacks.get(id) ?? 0; }
  get cardCount(): number { return [...this.stacks.values()].reduce((a, b) => a + b, 0); }

  /** 최대 중첩에 도달하지 않은 카드 중 서로 다른 것을 뽑는다 */
  draw(rng: Rng): void {
    const pool = CARDS.filter((c) => this.stackOf(c.id) < c.maxStacks);
    const offers: CardDef[] = [];
    while (offers.length < CARD_CHOICES && pool.length) {
      const card = pick(pool, rng);
      offers.push(card);
      pool.splice(pool.indexOf(card), 1);
    }
    this.offers = offers;
  }

  choose(index: number): CardDef | null {
    const card = this.offers[index];
    if (!card) return null;
    this.stacks.set(card.id, this.stackOf(card.id) + 1);
    this.offers = [];
    return card;
  }

  modifiers(): Modifiers {
    return sumModifiers(...CARDS.map((c) => ({ [c.effect.stat]: c.effect.amount * this.stackOf(c.id) })));
  }
}
