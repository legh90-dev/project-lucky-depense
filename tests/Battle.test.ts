import { describe, expect, it } from 'vitest';
import { BALANCE, BOARD_SIZE } from '../src/config/balance';
import { PATH, PATH_LENGTH, heroPoint, pointAt } from '../src/config/battlefield';
import { Battle, auraOf, leakDamage, type BattleEvent, type Monster } from '../src/core/Battle';
import { GameSession } from '../src/core/GameSession';
import { Profile, newProfileState } from '../src/core/Profile';
import { HEROES, type HeroDef } from '../src/data/heroes';
import { MONSTERS, type MonsterId } from '../src/data/monsters';
import { buildWave, isBossWave, type WaveDef } from '../src/data/waves';
import { playGame } from './support/bot';

const DT = 1 / 30;
const heroOf = (id: string): HeroDef => HEROES.find((h) => h.id === id)!;
const waveOf = (spawns: MonsterId[], over: Partial<WaveDef> = {}): WaveDef => ({
  spawns, interval: 0.01, hpScale: 1, bossHpScale: 1, speedScale: 1, clearGold: 0, hasBoss: false, ...over,
});

function arena(heroes: HeroDef[], wave: WaveDef, rng = () => 0.99) {
  const board = Array.from({ length: BOARD_SIZE }, (_, i) => heroes[i] ?? null);
  const events: BattleEvent[] = [], leaks: Monster[] = [], kills: Monster[] = [];
  const battle = new Battle({
    board: () => board, rng, emit: (e) => events.push(e), onKill: (m) => kills.push(m), onLeak: (m) => leaks.push(m),
  });
  battle.startWave(wave);
  const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds / DT); i++) battle.step(DT); };
  /** 모든 몬스터를 경로상의 같은 위치에 세워 둔다 */
  const place = (distance: number) => {
    run(0.2);
    for (const m of battle.monsters) Object.assign(m, { distance, speed: 0, ...pointAt(distance) });
  };
  return { battle, events, leaks, kills, run, place };
}
/** 첫 두 칸의 영웅이 모두 닿는 위쪽 길 */
const IN_RANGE = 300;
const hits = (events: BattleEvent[]) => events.filter((e) => e.type === 'hit');

describe('몬스터 데이터와 이동', () => {
  it('일반 5종과 보스 1종이 있다', () => {
    const all = Object.values(MONSTERS);
    expect([all.filter((m) => !m.boss).length, all.filter((m) => m.boss).length]).toEqual([5, 1]);
    for (const m of all) expect(Math.min(m.hp, m.speed, m.damage, m.reward)).toBeGreaterThan(0);
  });
  it('경로의 시작에서 끝까지 이동해 왕국에 도달한다', () => {
    expect(pointAt(0)).toEqual(PATH[0]);
    expect(pointAt(PATH_LENGTH + 5)).toEqual(PATH.at(-1));
    const a = arena([], waveOf(['slime']));
    a.run(PATH_LENGTH / MONSTERS.slime.speed - 1);
    expect([a.battle.monsters.length, a.leaks.length, a.battle.monsters[0]!.gateSeconds]).toEqual([1, 0, null]);
    a.run(1.4);
    // 성문에 닿자마자 피해를 주지 않고, 멈춰 서서 공격 동작을 마친 뒤에 피해를 준다
    expect([a.battle.monsters[0]!.distance, a.leaks.length]).toEqual([PATH_LENGTH, 0]);
    a.run(1);
    expect([a.battle.monsters.length, a.leaks.length, a.battle.remaining]).toEqual([0, 1, 0]);
  });
});

describe('영웅 자동 공격', () => {
  it('8종 모두, 어느 칸에 놓아도 성문 앞의 적을 공격한다', () => {
    for (const hero of HEROES) {
      for (let slot = 0; slot < BOARD_SIZE; slot++) {
        const heroes: HeroDef[] = [];
        heroes[slot] = hero;
        // 가장 구석 칸에서도 닿는 구간이 있는지, 실제로 한 번 통과시켜 확인한다
        const a = arena(heroes, waveOf(['golem']));
        a.run(PATH_LENGTH / MONSTERS.golem.speed + 2);
        expect(hits(a.events).length, `${hero.id}@${slot}`).toBeGreaterThan(0);
      }
    }
  });
  it('사거리 밖의 적은 공격하지 않는다', () => {
    const a = arena([heroOf('squire')], waveOf(['golem']));
    a.place(1200); // 오른쪽 길
    a.events.length = 0;
    const p = pointAt(1200), h = heroPoint(0);
    expect(Math.hypot(p.x - h.x, p.y - h.y)).toBeGreaterThan(heroOf('squire').range);
    a.run(3);
    expect(a.events.filter((e) => e.type === 'attack')).toHaveLength(0);
  });
  it('데이터의 공격 속도대로 공격한다', () => {
    for (const id of ['archer', 'assassin', 'bomber']) {
      const a = arena([heroOf(id)], waveOf(['golem'], { hpScale: 1e6 }));
      a.place(IN_RANGE);
      a.events.length = 0;
      a.run(20);
      const n = a.events.filter((e) => e.type === 'attack').length;
      expect(Math.abs(n - heroOf(id).attacksPerSecond * 20), id).toBeLessThanOrEqual(1.5);
    }
  });
  it('준비 동작이 끝나는 순간에 발사하고, 투사체가 닿을 때 피해가 들어간다', () => {
    for (const hero of HEROES) {
      const a = arena([], waveOf(['golem'], { hpScale: 1e6 }));
      a.place(PATH_LENGTH - 1);
      const at: Record<string, number[]> = { attack: [], release: [], hit: [] };
      const slot = 6, board = Array.from({ length: BOARD_SIZE }, (_, i) => (i === slot ? hero : null));
      let now = 0, travel = 0;
      const b = new Battle({ board: () => board, rng: () => 0.99, onKill: () => {}, onLeak: () => {}, emit: (e) => {
        at[e.type]?.push(now);
        if (e.type === 'release') travel = e.travel;
      } });
      b.monsters.push(...a.battle.monsters);
      for (let i = 0; i < Math.floor(1 / hero.attacksPerSecond / DT) - 1; i++) { now = i * DT; b.step(DT); }
      const strikes = hero.strikes?.count ?? 1;
      expect([at.attack!.length, at.release!.length, at.hit!.length], hero.id).toEqual([1, strikes, strikes]);
      expect(Math.abs(at.release![0]! - at.attack![0]! - hero.windup), hero.id).toBeLessThanOrEqual(DT + 1e-6);
      expect(Math.abs(at.hit!.at(-1)! - at.release!.at(-1)! - travel), hero.id).toBeLessThanOrEqual(DT + 1e-6);
      // 다음 공격이 시작되기 전에 동작이 끝나야 한다
      expect(hero.windup + (hero.strikes ? hero.strikes.gap : 0), hero.id).toBeLessThan(1 / hero.attacksPerSecond);
    }
  });
  it('준비 동작 중에 영웅이 사라지면 공격이 취소되고, 대상이 쓰러지면 다른 적을 노린다', () => {
    const board: (HeroDef | null)[] = Array(BOARD_SIZE).fill(null);
    const start = () => {
      const a = arena([], waveOf(['golem', 'golem'], { hpScale: 1e6 }));
      a.place(PATH_LENGTH - 1);
      const events: BattleEvent[] = [];
      const b = new Battle({ board: () => board, rng: () => 0.99, onKill: () => {}, onLeak: () => {}, emit: (e) => events.push(e) });
      b.monsters.push(...a.battle.monsters);
      board[7] = heroOf('bomber');
      b.step(DT);
      expect(events.map((e) => e.type)).toEqual(['attack']);
      return { b, events, run: () => { for (let i = 0; i < 20; i++) b.step(DT); } };
    };
    const sold = start();
    board[7] = null;
    sold.run();
    expect(sold.events).toHaveLength(1);
    const retarget = start();
    const first = retarget.b.monsters.shift()!;
    retarget.run();
    const release = retarget.events.find((e) => e.type === 'release');
    expect(release).toMatchObject({ targetUid: retarget.b.monsters[0]!.uid });
    expect(first.uid).not.toBe(retarget.b.monsters[0]!.uid);
  });
  it('성문에 가장 가까운 적을 먼저 노린다', () => {
    const a = arena([heroOf('archer')], waveOf(['golem', 'golem']));
    a.place(IN_RANGE);
    const lead = a.battle.monsters[1]!;
    Object.assign(lead, { distance: IN_RANGE + 100, ...pointAt(IN_RANGE + 100) });
    a.run(1);
    a.events.length = 0;
    a.run(2);
    const targets = a.events.flatMap((e) => (e.type === 'release' ? [e.targetUid] : []));
    expect(new Set(targets)).toEqual(new Set([lead.uid]));
  });
  it('단일 공격은 1마리, 범위 공격은 뭉친 적 모두에게 피해를 준다', () => {
    const victims = (id: string) => {
      const a = arena([heroOf(id)], waveOf(['golem', 'golem', 'golem'], { hpScale: 1e6 }));
      a.place(IN_RANGE);
      a.events.length = 0;
      a.run(3);
      return new Set(hits(a.events).map((e) => e.type === 'hit' && e.uid)).size;
    };
    for (const id of ['squire', 'archer', 'paladin', 'assassin']) expect(victims(id), id).toBe(1);
    for (const id of ['apprentice', 'bomber', 'frostmage', 'dragonknight']) expect(victims(id), id).toBe(3);
  });
  it('빙결술사는 적을 느리게 하고, 보스에게는 절반만 적용되며, 시간이 지나면 풀린다', () => {
    for (const [id, factor] of [['golem', 0.5], ['demonlord', 0.75]] as const) {
      const a = arena([heroOf('frostmage')], waveOf([id], { hpScale: 1e6, bossHpScale: 1e6 }));
      a.place(IN_RANGE);
      a.run(1.5);
      const m = a.battle.monsters[0]!;
      expect(m.slowFactor).toBe(factor);
      Object.assign(m, { distance: 950, ...pointAt(950) }); // 사거리 밖(오른쪽 위)으로
      a.run(3.5);
      expect(m.slowFactor).toBe(1);
    }
  });
  it('암살자는 치명타로 2배 피해를 준다', () => {
    const a = arena([heroOf('assassin')], waveOf(['golem'], { hpScale: 1e6 }), () => 0);
    a.place(IN_RANGE);
    a.run(1.2);
    expect(hits(a.events)[0]).toMatchObject({ crit: true, damage: heroOf('assassin').attack * BALANCE.critMultiplier });
  });
  it('성기사는 아군 공격력을 높이고, 중첩에는 상한이 있다', () => {
    const a = arena([heroOf('archer'), heroOf('paladin')], waveOf(['golem'], { hpScale: 1e6 }));
    a.place(IN_RANGE);
    a.run(2);
    const damages = hits(a.events).map((e) => (e.type === 'hit' ? e.damage : 0));
    expect(damages).toContain(Math.round(heroOf('archer').attack * 1.12));
    expect(auraOf(Array(9).fill(heroOf('paladin')))).toEqual({ attackBonus: BALANCE.maxAttackBonus, guard: BALANCE.maxGuard });
  });
});

describe('웨이브', () => {
  it('5웨이브마다 보스가 한 마리 나온다', () => {
    for (let w = 1; w <= BALANCE.finalWave; w++) {
      const bosses = buildWave(w).spawns.filter((id) => MONSTERS[id].boss).length;
      expect(bosses, `wave ${w}`).toBe(w % 5 === 0 ? 1 : 0);
      expect(isBossWave(w)).toBe(w % 5 === 0);
    }
  });
  it('일반 웨이브는 갈수록 수와 체력이 늘고, 5종이 모두 등장한다', () => {
    const waves = Array.from({ length: 20 }, (_, i) => buildWave(i + 1));
    const normal = waves.filter((w) => !w.hasBoss);
    for (let i = 1; i < normal.length; i++) expect(normal[i]!.spawns.length).toBeGreaterThanOrEqual(normal[i - 1]!.spawns.length);
    for (let i = 1; i < waves.length; i++) expect(waves[i]!.hpScale).toBeGreaterThan(waves[i - 1]!.hpScale);
    expect(new Set(waves.flatMap((w) => w.spawns)).size).toBe(6);
  });
});

/** 골드와 무관한 카드를 우선 고른다 */
const chooseAny = (s: GameSession) => {
  if (s.phase === 'choose') s.chooseCard(Math.max(0, s.run.offers.findIndex((c) => c.group !== 'gold')));
};
/** 용기사만 소환되는 세션 */
const strong = (level = 1) => {
  const s = new GameSession(() => 0.999, new Profile({ ...newProfileState(), knight: { level, xp: 0 } }));
  s.earn(1000);
  while (s.canSummon) s.summon();
  return s;
};
const runUntil = (s: GameSession, done: () => boolean, limit = 600) => {
  for (let t = 0; t < limit && !done(); t += 0.1) {
    s.tick(0.1);
    if (!done()) chooseAny(s);
  }
  expect(done()).toBe(true);
};

describe('한 판의 흐름', () => {
  it('준비 시간 후 웨이브가 시작되고, 클리어하면 보상과 다음 준비 시간이 온다', () => {
    const s = strong();
    const events: BattleEvent[] = [];
    s.onBattleEvent((e) => events.push(e));
    s.tick(BALANCE.firstPrepareSeconds - 0.5);
    expect([s.phase, s.monsters.length]).toEqual(['prepare', 0]);
    s.tick(1);
    expect([s.phase, s.monsters.length]).toEqual(['combat', 1]);
    runUntil(s, () => s.wave === 2);
    // 강화 카드를 고를 때까지 시간이 멈추고, 고르면 준비 시간이 시작된다
    expect(s.phase).toBe('choose');
    s.tick(5);
    expect(s.phase).toBe('choose');
    expect(s.chooseCard(0)).not.toBeNull();
    expect(s.phase).toBe('prepare');
    expect(s.prepareLeft).toBeGreaterThan(BALANCE.prepareSeconds - 0.2);
    expect(s.kills).toBe(buildWave(1).spawns.length);
    expect(events).toContainEqual({ type: 'waveClear', wave: 1, gold: buildWave(1).clearGold });
  });
  it('골드는 수입 + 처치 + 보스 + 클리어 보상의 합과 정확히 같다', () => {
    const s = strong();
    const before = s.gold;
    let rewards = 0, bossGold = 0, seconds = 0;
    s.onBattleEvent((e) => {
      if (e.type === 'kill' || e.type === 'waveClear') rewards += e.gold;
      if (e.type === 'kill' && e.monster.def.boss) bossGold = e.gold;
    });
    while (s.wave < 6 && seconds < 600) { s.tick(0.5); seconds += 0.5; chooseAny(s); }
    expect(bossGold).toBe(MONSTERS.demonlord.reward);
    expect(s.gold - before).toBe(rewards + Math.floor(seconds * BALANCE.goldPerSecond));
  });
  it('몬스터가 통과하면 HP 가 피해량만큼 줄어든다', () => {
    const s = new GameSession(() => 0);
    let leaked = 0;
    s.onBattleEvent((e) => {
      if (e.type !== 'leak') return;
      expect(e.damage).toBe(e.monster.def.damage);
      leaked += e.damage;
    });
    runUntil(s, () => leaked > 0);
    expect(s.hp).toBe(BALANCE.kingdomMaxHp - leaked);
  });
  it('성기사는 왕국이 받는 피해를 줄인다', () => {
    expect(leakDamage(MONSTERS.golem, 0)).toBe(15);
    expect(leakDamage(MONSTERS.golem, auraOf([heroOf('paladin'), heroOf('paladin')]).guard)).toBe(12);
    expect(leakDamage(MONSTERS.bat, 0.99)).toBe(1);
  });
  it('방어하지 않으면 패배하고, 이후에는 아무것도 진행되지 않는다', () => {
    const { session: s } = playGame(1, 'idle');
    expect([s.phase, s.hp]).toEqual(['lost', 0]);
    const snapshot = [s.gold, s.earnedGold, s.wave, s.kills];
    s.tick(60);
    expect([s.gold, s.earnedGold, s.wave, s.kills]).toEqual(snapshot);
    expect(s.summon()).toEqual({ ok: false, reason: 'ended' });
    expect(s.merge(0)).toEqual({ ok: false, reason: 'ended' });
    expect(s.sell(0)).toEqual({ ok: false, reason: 'ended' });
  });
  it('20웨이브 최종 보스를 처치하는 순간 승리한다', () => {
    const s = strong(30);
    let last: BattleEvent | null = null, killedBoss = 0;
    s.onBattleEvent((e) => { last = e; if (e.type === 'kill' && e.monster.def.boss) killedBoss++; });
    runUntil(s, () => s.isOver, 1500);
    expect([s.phase, s.wave, killedBoss]).toEqual(['won', 20, 4]);
    expect(last).toEqual({ type: 'end', won: true });
  });
  it('프레임 속도가 달라도 결과가 같다', () => {
    const play = (fps: number) => {
      const s = strong();
      for (let i = 0; i < 90 * fps; i++) { s.tick(1 / fps); chooseAny(s); }
      return [s.wave, s.kills, s.hp];
    };
    expect(play(32)).toEqual(play(64));
  });
});
