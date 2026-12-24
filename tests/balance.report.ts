/** 밸런스 확인용: npm run balance */
import { playGame, type Strategy } from './support/bot';

const games = 150;
for (const strategy of ['idle', 'summon-only', 'casual', 'active'] as Strategy[]) {
  const runs = Array.from({ length: games }, (_, i) => playGame(i + 1, strategy));
  const wins = runs.filter((r) => r.session.phase === 'won');
  const lost = runs.filter((r) => r.session.phase === 'lost').map((r) => r.session.wave).sort((a, b) => a - b);
  const avg = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(0) : '-');
  const at: Record<number, number> = {};
  for (const w of lost) at[w] = (at[w] ?? 0) + 1;
  console.log(strategy.padEnd(12), `승률 ${((wins.length / games) * 100).toFixed(0)}%`, `승리 평균 ${avg(wins.map((r) => r.seconds))}초`,
    `남은 HP ${avg(wins.map((r) => r.session.hp))}`, `패배 웨이브 ${JSON.stringify(at)}`);
}
