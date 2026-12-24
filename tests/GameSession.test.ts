import { describe, expect, it, vi } from 'vitest';
import { BALANCE, BOARD_SIZE } from '../src/config/balance';
import { GameSession } from '../src/core/GameSession';
import { GRADES } from '../src/data/grades';
import { HEROES, heroesOfGrade } from '../src/data/heroes';

/** 주어진 값을 순서대로 돌려주고, 다 쓰면 0(일반 등급 첫 영웅)을 반환 */
const seq = (...values: number[]) => () => values.shift() ?? 0;
const fill = (s: GameSession, n: number) => {
  s.earn(5000);
  for (let i = 0; i < n; i++) expect(s.summon().ok).toBe(true);
};

describe('데이터', () => {
  it('영웅은 8종이고 id 가 겹치지 않으며, 모든 등급에 영웅이 있다', () => {
    expect(HEROES).toHaveLength(8);
    expect(new Set(HEROES.map((h) => h.id)).size).toBe(8);
    for (const g of Object.keys(GRADES)) expect(heroesOfGrade(g as keyof typeof GRADES).length).toBeGreaterThan(0);
  });
  it('소환 확률 합계는 100%', () => {
    expect(Object.values(GRADES).reduce((n, g) => n + g.summonWeight, 0)).toBe(100);
  });
});

describe('소환', () => {
  it('골드를 쓰고 첫 빈칸에 영웅을 놓는다', () => {
    const s = new GameSession(seq());
    expect(s.summon()).toMatchObject({ ok: true, slot: 0 });
    expect(s.gold).toBe(BALANCE.startGold - BALANCE.summonCost);
    expect(s.heroCount).toBe(1);
  });
  it('골드가 부족하면 아무것도 바뀌지 않는다', () => {
    const s = new GameSession(seq());
    while (s.gold >= BALANCE.summonCost) { s.summon(); s.sell(0); }
    const gold = s.gold;
    expect(s.summon()).toEqual({ ok: false, reason: 'no-gold' });
    expect([s.gold, s.heroCount]).toEqual([gold, 0]);
  });
  it('자리가 없으면 골드를 쓰지 않는다', () => {
    const s = new GameSession(seq());
    fill(s, BOARD_SIZE);
    const gold = s.gold;
    expect(s.summon()).toEqual({ ok: false, reason: 'board-full' });
    expect(s.gold).toBe(gold);
  });
  it('실제 난수로도 등급 분포가 설정 확률에 가깝다', () => {
    const s = new GameSession();
    const n = 20000, seen: Record<string, number> = {};
    s.earn(n * BALANCE.summonCost);
    for (let i = 0; i < n; i++) {
      const r = s.summon();
      if (!r.ok) throw new Error(r.reason);
      seen[r.hero.grade] = (seen[r.hero.grade] ?? 0) + 1;
      s.sell(r.slot);
    }
    for (const [g, info] of Object.entries(GRADES)) {
      expect(Math.abs(((seen[g] ?? 0) / n) * 100 - info.summonWeight)).toBeLessThan(2);
    }
  });
});

describe('합성', () => {
  it('2명으로는 합성할 수 없다', () => {
    const s = new GameSession(seq());
    fill(s, 2);
    expect(s.merge(0)).toEqual({ ok: false, reason: 'not-enough' });
    expect(s.heroCount).toBe(2);
  });
  it('같은 영웅 3명을 소모해 선택한 칸에 다음 등급 영웅을 만든다', () => {
    const s = new GameSession(seq());
    fill(s, 4);
    const r = s.merge(2);
    expect(r).toMatchObject({ ok: true, slot: 2, consumed: [0, 1] });
    expect(s.board[2]?.grade).toBe('rare');
    expect(s.board[3]?.grade).toBe('common');
    expect(s.heroCount).toBe(2);
  });
  it('결과 영웅은 상위 등급 안에서 랜덤이다', () => {
    const ids = [0, 0.99].map((roll) => {
      const s = new GameSession(seq(0, 0, 0, 0, 0, 0, roll));
      fill(s, 3);
      s.merge(0);
      return s.board[0]?.id;
    });
    expect(new Set(ids).size).toBe(2);
  });
  it('서로 다른 영웅은 같은 등급이어도 합성되지 않는다', () => {
    const s = new GameSession(seq(0, 0, 0, 0.5, 0, 0.99));
    fill(s, 3);
    expect(new Set(s.board.slice(0, 3).map((h) => h?.id)).size).toBe(3);
    expect(s.merge(0)).toEqual({ ok: false, reason: 'not-enough' });
  });
  it('전설 등급과 빈칸은 합성할 수 없다', () => {
    const s = new GameSession(seq(0.999, 0, 0.999, 0, 0.999, 0));
    fill(s, 3);
    expect(s.merge(0)).toEqual({ ok: false, reason: 'max-grade' });
    expect(s.merge(8)).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('골드·HP·웨이브', () => {
  it('판매하면 칸이 비고 골드를 받는다', () => {
    const s = new GameSession(seq());
    s.summon();
    const gold = s.gold;
    expect(s.sell(0)).toEqual({ ok: true, gold: GRADES.common.sellPrice });
    expect([s.gold, s.board[0]]).toEqual([gold + GRADES.common.sellPrice, null]);
  });
  it('짧은 프레임이 쌓여도 초당 수입이 정확하다', () => {
    const s = new GameSession(seq());
    for (let i = 0; i < 640; i++) s.tick(1 / 64);
    expect(s.gold).toBe(BALANCE.startGold + BALANCE.goldPerSecond * 10);
  });
  it('HP 는 0 아래로 내려가지 않고, 변경을 알린다', () => {
    const s = new GameSession(seq());
    const fn = vi.fn();
    const off = s.onChange(fn);
    s.damageKingdom(30);
    s.damageKingdom(9999);
    expect([s.hp, s.phase, fn.mock.calls.length]).toEqual([0, 'lost', 2]);
    off();
    s.earn(1);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
