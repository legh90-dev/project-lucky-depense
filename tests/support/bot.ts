import { GRADES } from '../../src/data/grades';
import { BOARD_SIZE } from '../../src/config/balance';
import { GameSession } from '../../src/core/GameSession';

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

/** 한 판을 끝까지 자동으로 플레이한다. casual 은 4초, active 는 1초마다 한 번 판단한다. */
export function playGame(seed: number, strategy: Strategy): { session: GameSession; seconds: number } {
  const session = new GameSession(seeded(seed));
  const every = strategy === 'casual' ? 4 : 1;
  let seconds = 0;
  while (!session.isOver && seconds < 3600) {
    if (strategy !== 'idle' && seconds % every === 0) act(session, strategy);
    session.tick(1);
    seconds++;
  }
  return { session, seconds };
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
