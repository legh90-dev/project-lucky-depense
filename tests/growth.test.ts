import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/config/balance';
import { EXPERIENCE, KNIGHT, xpToNext } from '../src/config/growth';
import type { BattleEvent } from '../src/core/Battle';
import { GameSession } from '../src/core/GameSession';
import { Profile, knightStats, newProfileState, unlocksAt } from '../src/core/Profile';
import { RunState } from '../src/core/RunState';
import { CARDS } from '../src/data/cards';
import { NO_MODIFIERS, sumModifiers } from '../src/data/modifiers';
import { MONSTERS } from '../src/data/monsters';
import { seeded } from './support/bot';

const atLevel = (level: number) => new Profile({ ...newProfileState(), knight: { level, xp: 0 } });
/** 1웨이브를 끝내고 카드를 고르는 단계까지 진행한다 */
const toChoice = (profile = atLevel(20), seed = 1) => {
  const s = new GameSession(seeded(seed), profile);
  for (let i = 0; i < 9; i++) s.summon();
  for (let t = 0; t < 1200 && s.phase !== 'choose'; t++) s.tick(0.1);
  expect(s.phase).toBe('choose');
  return s;
};

describe('경험치와 레벨', () => {
  it('필요 경험치를 채우면 레벨이 오르고 남은 경험치는 이월된다', () => {
    const p = new Profile();
    expect(p.addXp(xpToNext(1) - 1)).toEqual([]);
    expect(p.addXp(4).map((g) => g.level)).toEqual([2]);
    expect([p.level, p.xp]).toEqual([2, 3]);
  });
  it('한 번에 여러 레벨이 오를 수 있고, 최고 레벨에서 멈춘다', () => {
    const p = new Profile();
    expect(p.addXp(1e9)).toHaveLength(KNIGHT.maxLevel - 1);
    expect([p.level, p.xp, p.xpRatio, p.addXp(100)]).toEqual([KNIGHT.maxLevel, 0, 1, []]);
  });
  it('레벨이 오를 때마다 네 가지 능력치가 모두 증가한다', () => {
    for (let l = 2; l <= KNIGHT.maxLevel; l++) {
      const a = knightStats(l - 1, NO_MODIFIERS), b = knightStats(l, NO_MODIFIERS);
      for (const key of ['attack', 'maxHp', 'defense', 'attacksPerSecond'] as const) expect(b[key], `${key} Lv.${l}`).toBeGreaterThan(a[key]);
    }
  });
  it('정해진 레벨에서 스킬과 패시브가 해금된다', () => {
    const names = (l: number) => unlocksAt(l).map((u) => (u.type === 'skill' ? u.skill.id : 'passive'));
    expect([5, 10, 15, 20, 25].map(names)).toEqual([['passive'], ['swordWave'], ['passive'], ['spinSlash'], ['passive']]);
    expect(knightStats(5, atLevel(5).modifiers()).attacksPerSecond / knightStats(5, NO_MODIFIERS).attacksPerSecond).toBeCloseTo(1.15);
    expect(atLevel(25).modifiers()).toMatchObject({ knightAttackSpeed: 0.15, knightDefense: 0.4, knightCrit: 0.15 });
  });
  it('전투에서 처치와 웨이브 클리어로 경험치를 얻고, 레벨업이 기사 능력치에 반영된다', () => {
    const s = new GameSession(seeded(3));
    const ups: number[] = [];
    let xp = 0;
    s.onBattleEvent((e: BattleEvent) => {
      if (e.type === 'levelUp') ups.push(e.level);
      if (e.type === 'kill') xp += e.monster.def.xp;
    });
    for (let i = 0; i < 9; i++) s.summon();
    for (let t = 0; t < 1200 && s.phase !== 'choose'; t++) s.tick(0.1);
    const total = s.profile.xp + Array.from({ length: s.profile.level - 1 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(xp * EXPERIENCE.assistRatio + EXPERIENCE.waveBase + EXPERIENCE.waveGrowth);
    expect(ups.at(-1)).toBe(s.profile.level);
    expect(s.knight.stats).toEqual(knightStats(s.profile.level, s.modifiers));
  });
  it('성장 데이터는 JSON 으로 저장하고 되살릴 수 있으며, 손상된 값은 새로 시작한다', () => {
    const p = atLevel(12);
    p.state.equipped.weapon = { uid: 'a', slot: 'weapon', grade: 'rare', modifiers: { knightAttack: 0.5 } };
    const back = Profile.parse(p.serialize());
    expect(back.state).toEqual(p.state);
    expect(back.modifiers().knightAttack).toBe(0.5);
    for (const bad of ['', '{}', 'null', '{"version":1,"knight":{"level":99,"xp":0}}']) expect(Profile.parse(bad).level).toBe(1);
  });
});

describe('강화 카드', () => {
  it('웨이브가 끝나면 서로 다른 카드 3장이 나오고, 고를 때까지 시간과 수입이 멈춘다', () => {
    const s = toChoice();
    expect(new Set(s.run.offers.map((c) => c.id)).size).toBe(3);
    const gold = s.gold;
    s.tick(30);
    expect([s.gold, s.phase, s.useSkill(2)]).toEqual([gold, 'choose', { ok: false, reason: 'ended' }]);
    expect(s.chooseCard(3)).toBeNull();
    expect(s.chooseCard(1)).not.toBeNull();
    expect([s.phase, s.run.offers.length, s.chooseCard(0)]).toEqual(['prepare', 0, null]);
  });
  it('13종 모두 실제 능력치나 보상을 바꾼다', () => {
    for (const card of CARDS) {
      const s = toChoice();
      const before = s.modifiers[card.effect.stat], stats = { ...s.knight.stats };
      s.run.offers = [card];
      s.chooseCard(0);
      expect(s.modifiers[card.effect.stat] - before, card.id).toBeCloseTo(card.effect.amount);
      const now = s.knight.stats;
      const changed = {
        knightAttack: now.attack > stats.attack, knightAttackSpeed: now.attacksPerSecond > stats.attacksPerSecond, skillDamage: now.skillDamage > stats.skillDamage,
        knightMaxHp: now.maxHp > stats.maxHp, knightDefense: now.defense > stats.defense, knightCrit: now.critChance > stats.critChance,
        allAttack: now.attack > stats.attack, allAttackSpeed: now.attacksPerSecond > stats.attacksPerSecond,
        allHp: now.maxHp > stats.maxHp && s.support(0).hp > s.board[0]!.maxHp,
      }[card.effect.stat as string];
      if (card.group === 'knight' || card.group === 'all') expect(changed, card.id).toBe(true);
    }
  });
  it('경제 카드는 수입과 처치 보상을 정확한 비율로 늘린다', () => {
    const s = toChoice();
    s.run.offers = [CARDS.find((c) => c.id === 'gold-gain')!];
    s.chooseCard(0);
    const gold = s.gold;
    for (let i = 0; i < 40; i++) s.tick(0.1);
    expect(s.gold - gold).toBe(Math.floor(4 * BALANCE.goldPerSecond * 1.3 + 1e-6));
    s.run.draw(() => 0);
    const t = toChoice();
    t.run.offers = [CARDS.find((c) => c.id === 'kill-reward')!];
    t.chooseCard(0);
    let base = 0, got = 0;
    t.onBattleEvent((e) => { if (e.type === 'kill') { base += MONSTERS[e.monster.def.id as 'slime'].reward; got += e.gold; } });
    for (let i = 0; i < 1200 && t.phase !== 'choose'; i++) t.tick(0.1);
    expect(base).toBeGreaterThan(10);
    expect(Math.abs(got - base * 1.5)).toBeLessThan(1);
  });
  it('최대 중첩에 도달한 카드는 더 나오지 않는다', () => {
    const run = new RunState(), rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      run.draw(rng);
      if (!run.offers.length) break;
      run.choose(0);
    }
    for (const c of CARDS) expect(run.stackOf(c.id), c.id).toBe(c.maxStacks);
    expect(run.offers).toEqual([]);
    const capped = knightStats(KNIGHT.maxLevel, sumModifiers(atLevel(30).modifiers(), run.modifiers()));
    expect(capped.critChance).toBeLessThanOrEqual(KNIGHT.maxCritChance);
    expect(capped.attacksPerSecond).toBeLessThanOrEqual(KNIGHT.maxAttacksPerSecond);
    expect(run.modifiers().bossGuard).toBeLessThan(1);
  });
  it('재도전하면 카드는 초기화되고 기사 레벨은 유지된다', () => {
    const s = toChoice();
    s.chooseCard(0);
    expect(s.run.cardCount).toBe(1);
    const again = new GameSession(seeded(2), s.profile);
    expect([again.run.cardCount, again.profile.level]).toEqual([0, s.profile.level]);
    expect(again.knight.stats).toEqual(knightStats(s.profile.level, s.profile.modifiers()));
  });
});
