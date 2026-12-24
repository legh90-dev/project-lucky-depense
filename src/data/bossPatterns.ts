/** 공격 범위의 모양. 판정과 화면 표시가 같은 값을 쓴다 (core/shapes.ts) */
export type PatternArea =
  /** 보스 중심 원 */
  | { type: 'self'; radius: number }
  /** 대상이 서 있던 자리의 원. count 가 2 이상이면 주변에 흩뿌린다 */
  | { type: 'target'; radius: number; count?: number; spread?: number }
  /** 보스에게서 대상 방향으로 뻗는 직선 */
  | { type: 'line'; length: number; halfWidth: number };

export interface BossPattern {
  id: string;
  name: string;
  area: PatternArea;
  /** 대상이 이 거리 안에 있을 때만 사용 */
  castRange: number;
  /** 예고 표시부터 실제 공격까지(초) */
  windup: number;
  /** 공격 뒤의 빈틈(초). 이 동안 받는 피해가 늘어난다 */
  recover: number;
  /** 빈틈이 끝난 뒤 다음 공격까지(초) */
  cooldown: number;
  damage: number;
}

export const BOSS_PATTERNS = {
  cleave: { id: 'cleave', name: '도끼 휘두르기', area: { type: 'self', radius: 175 }, castRange: 190, windup: 0.8, recover: 0.6, cooldown: 1.8, damage: 55 },
  slam: { id: 'slam', name: '지옥 강타', area: { type: 'target', radius: 150 }, castRange: 620, windup: 1.3, recover: 1.7, cooldown: 2.6, damage: 120 },
  charge: { id: 'charge', name: '마검 파동', area: { type: 'line', length: 640, halfWidth: 78 }, castRange: 560, windup: 1.15, recover: 1.5, cooldown: 2.4, damage: 110 },
  meteor: { id: 'meteor', name: '불꽃 유성', area: { type: 'target', radius: 105, count: 4, spread: 190 }, castRange: 700, windup: 1.5, recover: 1.8, cooldown: 2.6, damage: 105 },
} as const satisfies Record<string, BossPattern>;
