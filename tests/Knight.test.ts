import { describe, expect, it } from 'vitest';
import { BALANCE, BOARD_SIZE } from '../src/config/balance';
import { HERO_BODY_RADIUS, KNIGHT_BOUNDS, KNIGHT_START, OBSTACLES, heroPoint, pointAt } from '../src/config/battlefield';
import { KNIGHT } from '../src/config/growth';
import { Battle, type BattleEvent, type Monster } from '../src/core/Battle';
import { Knight } from '../src/core/Knight';
import { knightStats } from '../src/core/Profile';
import { contains, outline, type Shape } from '../src/core/shapes';
import { BOSS_PATTERNS, type BossPattern } from '../src/data/bossPatterns';
import { HEROES, type HeroDef } from '../src/data/heroes';
import { sumModifiers, type Modifiers } from '../src/data/modifiers';
import { MONSTERS, type MonsterId } from '../src/data/monsters';
import { KINGDOM_ROAD } from '../src/data/regions';
import { SKILLS } from '../src/data/skills';
import { buildWave } from '../src/data/waves';

const DT = 1 / 30;
const WAVE = 0, SPIN = 1, SHIELD = 2;

function field(spawns: MonsterId[] = [], opt: { mods?: Partial<Modifiers>; patterns?: BossPattern[]; board?: (HeroDef | null)[]; rng?: () => number } = {}) {
  const events: BattleEvent[] = [], mods = sumModifiers(opt.mods ?? {});
  const board = Array.from({ length: BOARD_SIZE }, (_, i) => opt.board?.[i] ?? null);
  const knight = new Knight(knightStats(1, mods));
  const battle = new Battle({
    board: () => board, rng: opt.rng ?? (() => 0.99), emit: (e) => events.push(e), onKill: () => {}, onLeak: () => {}, knight, modifiers: () => mods,
  });
  battle.startWave({ spawns, interval: 0.01, hpScale: 1e6, bossHpScale: 1e6, speedScale: 1, clearGold: 0, hasBoss: false, bossPatterns: opt.patterns ?? [] });
  const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds / DT); i++) battle.step(DT); };
  /** 몬스터를 모두 등장시키고, 기사에게서 (dx, dy) 떨어진 자리에 세워 둔다. 공격은 하지 않게 한다 */
  const put = (...offsets: [number, number][]): Monster[] => {
    Object.assign(knight, { x: 640, y: 125 });
    battle.step(DT); battle.step(DT); battle.step(DT); battle.step(DT); battle.step(DT);
    battle.monsters.forEach((m, i) => {
      const [dx, dy] = offsets[i]!;
      // 등장 연출 중인 몬스터는 움직이지도 공격하지도 않는다
      Object.assign(m, { entranceSeconds: 1e9, x: knight.x + dx, y: knight.y + dy });
    });
    events.length = 0;
    return battle.monsters;
  };
  return { battle, knight, events, run, put, board };
}
const damageTo = (events: BattleEvent[], uid: number) => events.flatMap((e) => (e.type === 'hit' && e.uid === uid ? [e.damage] : []));

describe('기사 이동', () => {
  it('설정된 속도로 움직이고, 입력을 놓으면 멈춘다', () => {
    const { knight, run } = field();
    knight.steer(1, 0);
    run(1);
    expect(knight.x - KNIGHT_START.x).toBeCloseTo(KNIGHT.moveSpeed, 0);
    expect(knight.moving).toBe(true);
    knight.steer(0, 0);
    const x = knight.x;
    run(1);
    expect([knight.x, knight.moving]).toEqual([x, false]);
  });
  it('대각선이나 과한 입력으로도 더 빨라지지 않는다', () => {
    const { knight, run } = field();
    Object.assign(knight, { x: 850, y: 300 });
    knight.steer(-0.1, 9);
    run(1);
    expect(knight.y - 300).toBeLessThanOrEqual(KNIGHT.moveSpeed + 0.01);
  });
  it('어느 방향으로 오래 밀어도 전장을 벗어나거나 성·차원문·영웅을 통과하지 않는다', () => {
    const { knight, battle } = field([], { board: HEROES.slice(0, 8) as HeroDef[] });
    const bodies = HEROES.slice(0, 8).map((_, i) => ({ ...heroPoint(i), r: HERO_BODY_RADIUS }));
    for (let a = 0; a < 72; a++) {
      knight.steer(Math.cos(a * 2.4), Math.sin(a * 2.4));
      for (let i = 0; i < 90; i++) {
        battle.step(DT);
        expect(knight.x).toBeGreaterThanOrEqual(KNIGHT_BOUNDS.minX);
        expect(knight.x).toBeLessThanOrEqual(KNIGHT_BOUNDS.maxX);
        expect(knight.y).toBeGreaterThanOrEqual(KNIGHT_BOUNDS.minY);
        expect(knight.y).toBeLessThanOrEqual(KNIGHT_BOUNDS.maxY);
        for (const o of OBSTACLES) {
          if (o.type === 'rect') expect(knight.x > o.x && knight.x < o.x + o.w && knight.y > o.y && knight.y < o.y + o.h).toBe(false);
        }
        for (const b of bodies) expect(Math.hypot(knight.x - b.x, knight.y - b.y)).toBeGreaterThan(b.r);
      }
    }
  });
  it('누른 곳까지 걸어가고, 조이스틱을 움직이면 취소된다', () => {
    const { knight, run } = field();
    knight.walkTo({ x: 880, y: 300 });
    run(2.5);
    expect(Math.hypot(knight.x - 880, knight.y - 300)).toBeLessThan(10);
    knight.walkTo({ x: 880, y: 700 });
    knight.steer(0, -1);
    knight.steer(0, 0);
    const y = knight.y;
    run(1);
    expect(knight.y).toBe(y);
  });
});

describe('기사 자동 공격', () => {
  it('사거리 안의 적만 공격 속도대로 공격하고, 준비 동작이 끝날 때 피해를 준다', () => {
    const f = field(['golem']);
    f.put([KNIGHT.attackRange + 10, 0]);
    f.run(2);
    expect(f.events.filter((e) => e.type === 'knightAttack')).toHaveLength(0);
    const g = field(['golem']);
    const [m] = g.put([100, 0]);
    g.battle.step(DT);
    expect(g.events.map((e) => e.type)).toEqual(['knightAttack']);
    g.run(KNIGHT.windup - DT * 2);
    expect(damageTo(g.events, m!.uid)).toHaveLength(0);
    g.run(DT * 3);
    expect(damageTo(g.events, m!.uid)).toEqual([KNIGHT.base.attack]);
    g.run(10);
    expect(Math.abs(damageTo(g.events, m!.uid).length - 10 * KNIGHT.base.attacksPerSecond)).toBeLessThanOrEqual(1.5);
  });
  it('움직이는 동안에도 공격이 이어진다', () => {
    const f = field(['golem']);
    const [m] = f.put([60, 0]);
    let moved = 0;
    for (let i = 0; i < 90; i++) {
      f.knight.steer(Math.cos(i / 8), Math.sin(i / 8));
      f.battle.step(DT);
      if (f.knight.moving) moved++;
    }
    expect(moved).toBeGreaterThan(80);
    expect(damageTo(f.events, m!.uid).length).toBeGreaterThanOrEqual(3);
  });
});

describe('기사 스킬', () => {
  it('해금 전에는 쓸 수 없고, 레벨이 되면 쓸 수 있다', () => {
    for (const [i, skill] of SKILLS.entries()) {
      const { battle } = field();
      if (skill.unlockLevel > 1) expect(battle.useSkill(i, skill.unlockLevel - 1)).toEqual({ ok: false, reason: 'locked' });
      expect(battle.useSkill(i, skill.unlockLevel)).toEqual({ ok: true });
    }
  });
  it('쿨타임이 설정값과 정확히 같다', () => {
    for (const [i, skill] of SKILLS.entries()) {
      const { battle, knight, run } = field();
      battle.useSkill(i, 30);
      expect(knight.cooldowns[i]).toBe(skill.cooldown);
      run(skill.cooldown - 0.1);
      expect(battle.useSkill(i, 30)).toEqual({ ok: false, reason: 'cooldown' });
      run(0.2);
      expect(battle.useSkill(i, 30)).toEqual({ ok: true });
    }
  });
  it('검기는 앞쪽 직선의 여러 적을 200%로 한 번씩만 때리고, 폭과 거리 밖은 맞지 않는다', () => {
    const f = field(['golem', 'golem', 'golem', 'golem']);
    const [near, far, side, behind] = f.put([200, 0], [300, 60], [250, 90], [-240, 0]);
    f.battle.useSkill(WAVE, 30);
    f.run(1);
    const expected = Math.round(KNIGHT.base.attack * 2);
    expect(damageTo(f.events, near!.uid)).toEqual([expected]);
    expect(damageTo(f.events, far!.uid)).toEqual([expected]);
    expect(damageTo(f.events, side!.uid)).toEqual([]);
    expect(damageTo(f.events, behind!.uid)).toEqual([]);
  });
  it('회전 베기는 원 안의 모든 적을 250%로 때린다', () => {
    const spin = SKILLS[SPIN]!;
    const r = spin.kind === 'spin' ? spin.radius : 0;
    const f = field(['golem', 'golem', 'golem']);
    const [a, b, out] = f.put([r - 5, 0], [0, 160], [0, r + 5]);
    f.battle.useSkill(SPIN, 30);
    f.run(0.2);
    const expected = Math.round(KNIGHT.base.attack * 2.5);
    expect(damageTo(f.events, a!.uid)).toEqual([expected]);
    expect(damageTo(f.events, b!.uid)).toEqual([expected]);
    expect(damageTo(f.events, out!.uid)).toEqual([]);
  });
  it('수호의 방패는 5초 동안 받는 피해를 절반으로 줄인다', () => {
    const f = field();
    const take = () => {
      f.events.length = 0;
      f.knight.hurt(50, { emit: (e) => f.events.push(e) });
      const e = f.events.find((x) => x.type === 'knightHurt');
      return e?.type === 'knightHurt' ? e.damage : 0;
    };
    const normal = take();
    f.battle.useSkill(SHIELD, 1);
    f.run(4.9);
    expect(Math.abs(take() - normal / 2)).toBeLessThanOrEqual(1);
    f.run(0.2);
    expect(take()).toBe(normal);
  });
  it('쓰러지면 스킬을 쓸 수 없고, 정해진 시간 뒤 체력을 채워 돌아온다', () => {
    const f = field();
    f.knight.hurt(1e6, { emit: (e) => f.events.push(e) });
    expect([f.knight.isDown, f.battle.useSkill(SHIELD, 30)]).toEqual([true, { ok: false, reason: 'down' }]);
    f.run(KNIGHT.reviveSeconds + 0.1);
    expect([f.knight.isDown, f.knight.hp]).toEqual([false, f.knight.stats.maxHp]);
  });
});

describe('몬스터의 기사 공격', () => {
  it('가까이 있으면 멈춰서 공격하고, 준비 동작 중에 물러나면 맞지 않는다', () => {
    for (const escape of [false, true]) {
      const f = field(['goblin']);
      f.run(1);
      const m = f.battle.monsters[0]!;
      Object.assign(f.knight, { x: m.x + 40, y: m.y });
      f.battle.step(DT);
      expect(m.strikeSeconds).not.toBeNull();
      const distance = m.distance;
      if (escape) Object.assign(f.knight, { x: m.x + BALANCE.strikeReach + 60 });
      f.run(BALANCE.strikeWindup - DT);
      expect(m.distance).toBe(distance);
      f.run(DT * 3);
      expect(f.events.some((e) => e.type === 'knightHurt')).toBe(!escape);
    }
  });
});

describe('보스 패턴', () => {
  const start = (pattern: BossPattern, board?: (HeroDef | null)[]) => {
    const f = field(['demonlord'], { patterns: [pattern], board });
    f.run(BALANCE.bossEntrance + 0.3);
    const m = f.battle.monsters[0]!;
    Object.assign(m, { distance: 700, ...pointAt(700) });
    Object.assign(f.knight, { x: m.x + 90, y: m.y + 60 });
    for (let i = 0; i < 90 && !m.boss!.cast; i++) f.battle.step(DT);
    const cast = m.boss!.cast!;
    f.events.length = 0;
    return { ...f, m, cast };
  };
  const all = Object.values(BOSS_PATTERNS);
  it('공격 전에 예고하고, 예고 시간이 지난 뒤에만 피해를 주며, 그 동안 멈춰 있다', () => {
    for (const pattern of all) {
      const { cast, run, events, knight, m } = start(pattern);
      expect([cast.phase, cast.seconds], pattern.id).toEqual(['windup', pattern.windup]);
      const at = m.distance;
      run(pattern.windup - DT * 2);
      expect(events.some((e) => e.type === 'bossStrike' || e.type === 'knightHurt'), pattern.id).toBe(false);
      run(DT * 4);
      expect(events.map((e) => e.type), pattern.id).toContain('knightHurt');
      expect(m.distance).toBe(at);
      expect(knight.hp).toBeLessThan(knight.stats.maxHp);
    }
  });
  it('표시된 범위 밖으로 움직이면 피할 수 있다', () => {
    for (const pattern of all) {
      const { cast, run, events, knight } = start(pattern);
      // 걸어서 피할 수 있는 거리에 안전한 자리가 있는지 찾는다
      const reach = KNIGHT.moveSpeed * (pattern.windup - 0.1);
      const safe = Array.from({ length: 48 }, (_, i) => ({ x: knight.x + Math.cos(i / 7.64) * reach, y: knight.y + Math.sin(i / 7.64) * reach }))
        .find((p) => p.x > 60 && p.x < 940 && p.y > 80 && p.y < 940 && !cast.shapes.some((s) => contains(s, p)));
      expect(safe, pattern.id).toBeDefined();
      knight.walkTo(safe!);
      run(pattern.windup + DT);
      expect(events.some((e) => e.type === 'bossStrike'), pattern.id).toBe(true);
      expect(events.some((e) => e.type === 'knightHurt'), pattern.id).toBe(false);
    }
  });
  it('화면에 그리는 테두리와 피해 판정이 같다', () => {
    const shapes: Shape[] = [{ type: 'circle', x: 300, y: 200, r: 150 }, { type: 'line', x: 100, y: 500, angle: 0.7, length: 400, halfWidth: 70 }];
    for (const s of shapes) {
      const points = outline(s), cx = points.reduce((n, p) => n + p.x, 0) / points.length, cy = points.reduce((n, p) => n + p.y, 0) / points.length;
      for (const p of points) {
        expect(contains(s, { x: cx + (p.x - cx) * 0.99, y: cy + (p.y - cy) * 0.99 })).toBe(true);
        expect(contains(s, { x: cx + (p.x - cx) * 1.02, y: cy + (p.y - cy) * 1.02 })).toBe(false);
      }
    }
  });
  it('공격 뒤 빈틈에는 피해가 더 들어가고, 보스 피해 카드도 적용된다', () => {
    const { m, run, battle, events, knight } = start(BOSS_PATTERNS.slam);
    run(BOSS_PATTERNS.slam.windup + DT * 2);
    expect(m.boss!.cast!.phase).toBe('recover');
    knight.hp = knight.stats.maxHp;
    Object.assign(knight, { x: m.x + 60, y: m.y });
    events.length = 0;
    battle.useSkill(SPIN, 30);
    run(0.2);
    expect(damageTo(events, m.uid)[0]).toBe(Math.round(KNIGHT.base.attack * 2.5 * (1 + BALANCE.openingBonus)));
    const f = field(['demonlord'], { mods: { bossDamage: 0.5 } });
    const [boss] = f.put([80, 0]);
    f.battle.useSkill(SPIN, 30);
    f.run(0.2);
    expect(damageTo(f.events, boss!.uid)[0]).toBe(Math.round(KNIGHT.base.attack * 2.5 * 1.5));
  });
  it('범위 안의 지원 영웅은 체력을 잃고, 쓰러지면 잠시 공격하지 못하다가 회복한다', () => {
    const archer = HEROES.find((h) => h.id === 'archer')!;
    const f = field(['demonlord'], { board: [null, archer], patterns: [{ ...BOSS_PATTERNS.slam, cooldown: 1e6, damage: 999 }] });
    f.run(BALANCE.bossEntrance + 0.2);
    const p = heroPoint(1);
    Object.assign(f.knight, { x: p.x + 70, y: p.y });
    Object.assign(f.battle.monsters[0]!, { distance: 250, ...pointAt(250) });
    f.run(3.2);
    expect(f.events.some((e) => e.type === 'heroDown' && e.slot === 1)).toBe(true);
    expect(f.battle.support(1).downSeconds).toBeGreaterThan(0);
    f.events.length = 0;
    f.run(BALANCE.heroDownSeconds - 3);
    expect(f.events.some((e) => e.type === 'attack')).toBe(false);
    f.run(3.5);
    expect(f.battle.support(1)).toEqual({ hp: archer.maxHp, downSeconds: 0 });
  });
  it('모든 보스 웨이브에 패턴이 있고, 뒤로 갈수록 종류가 늘어난다', () => {
    const counts = [5, 10, 15, 20].map((w) => new Set(buildWave(w).bossPatterns!.map((p) => p.id)).size);
    expect(counts).toEqual([2, 3, 3, 4]);
    expect(MONSTERS[KINGDOM_ROAD.boss].boss).toBe(true);
  });
});
