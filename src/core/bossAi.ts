import { BALANCE } from '../config/balance';
import type { Point } from '../config/battlefield';
import type { BossPattern } from '../data/bossPatterns';
import type { Rng } from './random';
import { patternShapes, type Shape } from './shapes';

/** 보스의 공격 진행 상태. 예고(windup) → 공격 → 빈틈(recover) */
export interface BossCast {
  pattern: BossPattern;
  phase: 'windup' | 'recover';
  seconds: number;
  shapes: readonly Shape[];
}
export interface BossState { cast: BossCast | null; wait: number; next: number }

export const newBossState = (): BossState => ({ cast: null, wait: 1.2, next: 0 });

/**
 * 보스 행동을 한 단계 진행한다. 어떤 패턴을 어떤 순서로 쓰는지는 데이터가 정하고, 여기서는 실행만 한다.
 * 공격이 떨어지는 순간에만 그 패턴을 돌려준다. targets 는 앞에 있을수록 먼저 노린다.
 */
export function stepBoss(state: BossState, at: Point, targets: readonly Point[], patterns: readonly BossPattern[], dt: number, rng: Rng): BossCast | null {
  const { cast } = state;
  if (cast) {
    if ((cast.seconds -= dt) > 0) return null;
    if (cast.phase === 'windup') {
      cast.phase = 'recover';
      cast.seconds = cast.pattern.recover;
      return cast;
    }
    state.cast = null;
    state.wait = cast.pattern.cooldown;
    return null;
  }
  if ((state.wait -= dt) > 0) return null;
  for (let i = 0; i < patterns.length; i++) {
    const index = (state.next + i) % patterns.length, pattern = patterns[index]!;
    const target = targets.find((t) => Math.hypot(t.x - at.x, t.y - at.y) <= pattern.castRange);
    if (!target) continue;
    state.next = index + 1;
    state.cast = { pattern, phase: 'windup', seconds: pattern.windup, shapes: patternShapes(pattern.area, at, target, rng) };
    return null;
  }
  return null;
}

/** 공격을 마친 보스의 빈틈에는 피해가 더 들어간다 */
export const openingMultiplier = (state: BossState | null): number => (state?.cast?.phase === 'recover' ? 1 + BALANCE.openingBonus : 1);
