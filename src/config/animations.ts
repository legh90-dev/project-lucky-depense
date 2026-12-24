import type { AttackStyle } from '../data/heroes';
import type { MonsterId } from '../data/monsters';

/**
 * 스프라이트시트 규격 (tools/sprites/build.mjs 와 같은 순서여야 한다)
 * - 가로 8칸, 왼쪽 위부터 순서대로. 모든 캐릭터는 오른쪽을 바라본다.
 * - 발끝은 칸의 가로 중앙, 아래에서 24px 위.
 */
export const FOOT_MARGIN = 24;
export const frameSizeOf = (id: string): number => (id === 'demonlord' ? 384 : 256);

export interface Clip { start: number; count: number; /** 한 번 재생하는 시간(초) */ seconds: number; loop?: boolean }

export const HERO_CLIPS = {
  idle: { start: 0, count: 6, seconds: 1.1, loop: true },
  attack: { start: 6, count: 10, seconds: 0.7 },
  hit: { start: 16, count: 2, seconds: 0.26 },
  death: { start: 18, count: 6, seconds: 0.75 },
} as const satisfies Record<string, Clip>;

/** 직접 조작하는 기사 알렌 (8칸 × 7줄). 공격과 이동 공격은 칸 구성이 같다 */
export const KNIGHT_CLIPS = {
  run: { start: 0, count: 8, seconds: 0.56, loop: true },
  idle: { start: 8, count: 6, seconds: 1.1, loop: true },
  attack: { start: 14, count: 8, seconds: 0.5 },
  runAttack: { start: 22, count: 8, seconds: 0.5 },
  spin: { start: 30, count: 8, seconds: 0.5 },
  guard: { start: 38, count: 4, seconds: 0.4 },
  hit: { start: 42, count: 2, seconds: 0.2 },
  death: { start: 44, count: 6, seconds: 0.9 },
  victory: { start: 50, count: 6, seconds: 0.8, loop: true },
} as const satisfies Record<string, Clip>;
export const KNIGHT_STRIKE = [3] as const;
export const SPIN_STRIKE = [2] as const;
/** 검기 그림: 이펙트 시트의 칸 번호와, 그림에서 날 끝까지의 높이 */
export const SWORD_WAVE = { frame: 71, halfHeight: 62 } as const;

export const MONSTER_CLIPS = {
  walk: { start: 0, count: 8, seconds: 0.8, loop: true },
  idle: { start: 8, count: 4, seconds: 0.9, loop: true },
  attack: { start: 12, count: 6, seconds: 0.8 },
  hit: { start: 18, count: 2, seconds: 0.16 },
  death: { start: 20, count: 4, seconds: 0.42 },
} as const satisfies Record<string, Clip>;

/** 공격 클립 안에서 타격이 일어나는 프레임. 전투 로직의 타격 시점에 이 프레임이 나오도록 재생 속도를 맞춘다. */
export const MONSTER_STRIKE = [3] as const;
export interface HeroLook {
  strikes: readonly number[];
  /** 투사체가 나가는 위치 (발끝 기준, 오른쪽을 볼 때) */
  muzzle: { x: number; y: number };
}
export const HERO_LOOKS: Record<AttackStyle, HeroLook> = {
  slash: { strikes: [5], muzzle: { x: 60, y: -60 } },
  arrow: { strikes: [5], muzzle: { x: 58, y: -76 } },
  magic: { strikes: [5], muzzle: { x: 88, y: -84 } },
  bomb: { strikes: [5], muzzle: { x: 46, y: -96 } },
  holy: { strikes: [5], muzzle: { x: 60, y: -60 } },
  dagger: { strikes: [3, 6], muzzle: { x: 66, y: -58 } },
  frost: { strikes: [5], muzzle: { x: 86, y: -80 } },
  dragon: { strikes: [5], muzzle: { x: 80, y: -70 } },
};

export interface MonsterLook {
  scale: number;
  /** 걷기 한 바퀴에 나아가는 거리. 감속되면 발걸음도 함께 느려진다 */
  stride: number;
  /** 머리 끝 높이. 체력바와 데미지 숫자 위치에 쓴다 */
  height: number;
}
export const MONSTER_LOOKS: Record<MonsterId, MonsterLook> = {
  slime: { scale: 0.86, stride: 78, height: 100 },
  bat: { scale: 0.86, stride: 72, height: 128 },
  goblin: { scale: 0.92, stride: 74, height: 146 },
  skeleton: { scale: 0.96, stride: 64, height: 162 },
  golem: { scale: 1.2, stride: 66, height: 138 },
  demonlord: { scale: 0.86, stride: 74, height: 232 },
};

/** 이펙트 시트: 192px 칸, 가로 8칸. row 는 줄 번호 */
export const FX_CELL = 192;
export const FX = {
  slash: { row: 0, count: 5, seconds: 0.22 },
  explosion: { row: 1, count: 8, seconds: 0.5 },
  magic: { row: 2, count: 7, seconds: 0.4 },
  ice: { row: 3, count: 8, seconds: 0.62 },
  holy: { row: 4, count: 7, seconds: 0.45 },
  fire: { row: 5, count: 8, seconds: 0.52 },
  spark: { row: 6, count: 5, seconds: 0.18 },
  crit: { row: 7, count: 6, seconds: 0.3 },
  dust: { row: 9, first: 1, count: 5, seconds: 0.4 },
  spin: { row: 10, count: 6, seconds: 0.36 },
  shield: { row: 11, count: 6, seconds: 0.66 },
} as const;
export type FxName = keyof typeof FX;
export const FOOT_ICE_FRAME = 9 * 8;
/** 투사체 칸 번호. 두 개면 번갈아 보여 준다 */
export const SHOTS: Partial<Record<AttackStyle, { frames: readonly number[]; scale: number; spin?: boolean; arc?: number }>> = {
  arrow: { frames: [64], scale: 0.85 },
  dagger: { frames: [65], scale: 0.8 },
  bomb: { frames: [66], scale: 0.95, spin: true, arc: 190 },
  magic: { frames: [67], scale: 0.95 },
  frost: { frames: [68], scale: 1.05 },
  dragon: { frames: [69, 70], scale: 1.35 },
  slash: { frames: [71], scale: 0.85 },
};
