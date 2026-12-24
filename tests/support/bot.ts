import { GRADES } from '../../src/data/grades';
import { BOARD_SIZE } from '../../src/config/balance';
import { pointAt } from '../../src/config/battlefield';
import { KNIGHT } from '../../src/config/growth';
import { GameSession } from '../../src/core/GameSession';
import { Profile } from '../../src/core/Profile';
import { contains } from '../../src/core/shapes';

/** 재현 가능한 난수 (mulberry32) */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Strategy = 'idle' | 'summon-only' | 'casual' | 'active';

/**
 * 한 판을 끝까지 자동으로 플레이한다. casual 은 4초, active 는 1초마다 한 번 소환·합성을 판단한다.
 * 기사: summon-only 는 세워 두기만 하고, casual 은 적을 따라다니며 스킬을 쓰고, active 는 보스의 예고된 공격도 피한다.
 */
export function playGame(seed: number, strategy: Strategy, profile = new Profile(), onStep?: (s: GameSession) => void): { session: GameSession; seconds: number } {
  const session = new GameSession(seeded(seed), profile);
  const every = strategy === 'casual' ? 20 : 5;
  let steps = 0;
  while (!session.isOver && steps < 18000) {
    if (session.phase === 'choose') session.chooseCard(strategy === 'active' ? bestCard(session) : 0);
    if (strategy !== 'idle' && steps % every === 0) act(session, strategy);
    if (strategy === 'casual' || strategy === 'active') pilot(session, strategy === 'active');
    session.tick(0.2);
    onStep?.(session);
    steps++;
  }
  return { session, seconds: steps / 5 };
}

const PREFERENCE = ['all-attack', 'knight-attack', 'all-speed', 'knight-speed', 'knight-skill', 'boss-damage', 'gold-gain', 'knight-crit'];
function bestCard(s: GameSession): number {
  const rank = s.run.offers.map((c) => (PREFERENCE.includes(c.id) ? PREFERENCE.indexOf(c.id) : 99));
  return rank.indexOf(Math.min(...rank));
}

function pilot(s: GameSession, dodge: boolean): void {
  const k = s.knight;
  const danger = s.monsters.flatMap((m) => (m.boss?.cast?.phase === 'windup' ? m.boss.cast.shapes : [])).filter((shape) => contains(shape, k));
  if (dodge && danger.length) {
    // 가장 가까운 안전한 자리로 피한다
    for (let r = 60; r <= 420; r += 40) {
      for (let i = 0; i < 12; i++) {
        const p = { x: k.x + Math.cos(i * 0.524) * r, y: k.y + Math.sin(i * 0.524) * r };
        if (p.x < 60 || p.x > 940 || p.y < 80 || p.y > 940 || danger.some((d) => contains(d, p))) continue;
        return k.walkTo(p);
      }
    }
  }
  const lead = [...s.monsters].sort((a, b) => b.distance - a.distance)[0];
  if (!lead) return k.stop();
  const near = Math.hypot(lead.x - k.x, lead.y - k.y);
  if (near > KNIGHT.attackRange * 0.8) k.walkTo(pointAt(lead.distance + 40));
  else k.stop();
  if (near < 180) s.useSkill(1);
  if (near < 450) s.useSkill(0);
  if (k.hp < k.stats.maxHp * 0.6) s.useSkill(2);
}

function act(s: GameSession, strategy: Strategy): void {
  if (strategy !== 'summon-only') {
    for (let i = 0; i < BOARD_SIZE; i++) if (s.canMerge(i)) s.merge(i);
    if (s.isBoardFull && s.gold >= 20) {
      // 가장 낮은 등급 중 짝이 가장 적은 영웅을 판다
      const cost = (i: number) => GRADES[s.board[i]!.grade].stars * 10 + s.countOf(s.board[i]!.id);
      const worst = [...Array(BOARD_SIZE).keys()].sort((a, b) => cost(a) - cost(b))[0]!;
      if (GRADES[s.board[worst]!.grade].stars < 3) s.sell(worst);
    }
  }
  while (s.canSummon) s.summon();
}
