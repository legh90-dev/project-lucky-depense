import { describe, expect, it } from 'vitest';
import { Profile, newProfileState } from '../src/core/Profile';
import { playGame } from './support/bot';

describe('밸런스', () => {
  const rate = (strategy: 'summon-only' | 'casual' | 'active') =>
    Array.from({ length: 30 }, (_, i) => playGame(i + 1, strategy).session.phase).filter((p) => p === 'won').length / 30;
  it('합성 없이는 이기기 어렵고, 합성을 쓰면 이길 수 있되 보장되지는 않는다', () => {
    expect(rate('summon-only')).toBeLessThan(0.1);
    const casual = rate('casual');
    expect(casual).toBeGreaterThan(0.35);
    expect(casual).toBeLessThan(0.9);
    expect(rate('active')).toBeGreaterThanOrEqual(casual);
  }, 60_000);
  it('기사 레벨을 쌓은 뒤 다시 도전하면 눈에 띄게 유리하다', () => {
    const veteran = () => new Profile({ ...newProfileState(), knight: { level: 30, xp: 0 } });
    const wins = Array.from({ length: 30 }, (_, i) => playGame(i + 1, 'casual', veteran()).session.phase).filter((p) => p === 'won').length / 30;
    expect(wins).toBeGreaterThan(rate('casual') + 0.1);
  }, 60_000);
});
