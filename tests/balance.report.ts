/** 밸런스 확인용: npm run balance */
import { Profile } from '../src/core/Profile';
import { playGame, type Strategy } from './support/bot';

const games = 100;
for (const strategy of ['idle', 'summon-only', 'casual', 'active'] as Strategy[]) {
  const runs = Array.from({ length: games }, (_, i) => playGame(i + 1, strategy));
  const wins = runs.filter((r) => r.session.phase === 'won');
  const lost = runs.filter((r) => r.session.phase === 'lost').map((r) => r.session.wave).sort((a, b) => a - b);
  const avg = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(0) : '-');
  const levels = avg(runs.map((r) => r.session.profile.level));
  const at: Record<number, number> = {};
  for (const w of lost) at[w] = (at[w] ?? 0) + 1;
  console.log(strategy.padEnd(12), `승률 ${((wins.length / games) * 100).toFixed(0)}%`, `승리 평균 ${avg(wins.map((r) => r.seconds))}초`,
    `남은 HP ${avg(wins.map((r) => r.session.hp))}`, `도달 레벨 ${levels}`, `패배 웨이브 ${JSON.stringify(at)}`);
}

// 기사의 성장이 재도전에 어떤 차이를 만드는지: 같은 프로필로 세 번 이어서 플레이
for (const strategy of ['casual', 'active'] as Strategy[]) {
  const wins = [0, 0, 0], level = [0, 0, 0];
  for (let i = 0; i < 40; i++) {
    const profile = new Profile();
    for (let run = 0; run < 3; run++) {
      if (playGame(1000 + i * 3 + run, strategy, profile).session.phase === 'won') wins[run]!++;
      level[run]! += profile.level;
    }
  }
  console.log(`${strategy} 이어하기`, wins.map((w, r) => `${r + 1}회차 승률 ${((w / 40) * 100).toFixed(0)}% Lv.${(level[r]! / 40).toFixed(0)}`).join(' → '));
}
