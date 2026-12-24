import type { Modifiers } from '../data/modifiers';

/** 기사 알렌의 기본 능력치와 성장 수치 */
export const KNIGHT = {
  name: '기사 알렌',
  maxLevel: 30,
  base: { attack: 22, maxHp: 240, defense: 10, attacksPerSecond: 1.3, critChance: 0.05 },
  /** 레벨마다: 공격력·HP 는 곱해지고, 방어력·공격 속도는 더해진다 */
  perLevel: { attack: 1.13, maxHp: 1.08, defense: 2, attacksPerSecond: 0.012 },
  critMultiplier: 2,
  maxCritChance: 0.75,
  maxAttacksPerSecond: 3.2,
  moveSpeed: 235,
  /** 장애물과 부딪히는 몸 반지름 */
  bodyRadius: 24,
  attackRange: 150,
  /** 대상 주변의 적도 함께 벤다 */
  cleaveRadius: 75,
  windup: 0.18,
  /** 쓰러진 뒤 성에서 다시 나올 때까지(초) */
  reviveSeconds: 8,
  /** 이 시간 동안 맞지 않으면 초당 최대 HP 의 regenRatio 만큼 회복 */
  regenDelay: 3,
  regenRatio: 0.05,
} as const;

export interface LevelMilestone { level: number; label: string; passive?: Partial<Modifiers> }
/** 레벨 구간 보상. 스킬 해금 레벨은 data/skills.ts 에 있다. */
export const MILESTONES: readonly LevelMilestone[] = [
  { level: 5, label: '공격 속도 +15%', passive: { knightAttackSpeed: 0.15 } },
  { level: 15, label: '방어력 +40%', passive: { knightDefense: 0.4 } },
  { level: 25, label: '치명타 확률 +15%', passive: { knightCrit: 0.15 } },
  // Lv.30: 추가 성장 콘텐츠(전직·각성)가 들어갈 자리
];

export const EXPERIENCE = {
  /** 레벨 l 에서 다음 레벨까지 필요한 경험치 = base × growth^(l-1) */
  base: 18,
  growth: 1.17,
  /** 지원 영웅이 처치했을 때 받는 비율 (기사가 처치하면 1) */
  assistRatio: 0.5,
  /** 웨이브가 오를수록 몬스터 경험치가 늘어나는 비율 */
  perWave: 0.1,
  /** 웨이브 클리어 보상 */
  waveBase: 10,
  waveGrowth: 5,
} as const;

export const xpToNext = (level: number): number => Math.round(EXPERIENCE.base * EXPERIENCE.growth ** (level - 1));
