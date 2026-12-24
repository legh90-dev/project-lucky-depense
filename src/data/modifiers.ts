/**
 * 능력치 보정의 공통 형식. 강화 카드·레벨 패시브·(향후) 장비가 모두 이 형식으로 효과를 내므로
 * 새 성장 시스템을 추가해도 전투 코드는 바뀌지 않는다. 값은 비율이다 (0.2 = +20%).
 */
export interface Modifiers {
  knightAttack: number;
  knightAttackSpeed: number;
  knightMaxHp: number;
  knightDefense: number;
  /** 치명타 확률에 그대로 더한다 (0.05 = +5%p) */
  knightCrit: number;
  skillDamage: number;
  /** 기사와 지원 영웅 모두에게 적용 */
  allAttack: number;
  allAttackSpeed: number;
  allHp: number;
  /** 자동 수입·처치·웨이브 보상 전체 */
  goldGain: number;
  /** 처치 보상에만 추가 */
  killReward: number;
  bossDamage: number;
  /** 보스에게 받는 피해 감소 */
  bossGuard: number;
}

export const NO_MODIFIERS: Readonly<Modifiers> = {
  knightAttack: 0, knightAttackSpeed: 0, knightMaxHp: 0, knightDefense: 0, knightCrit: 0, skillDamage: 0,
  allAttack: 0, allAttackSpeed: 0, allHp: 0, goldGain: 0, killReward: 0, bossDamage: 0, bossGuard: 0,
};

export function sumModifiers(...sources: Partial<Modifiers>[]): Modifiers {
  const out = { ...NO_MODIFIERS };
  for (const source of sources) for (const key of Object.keys(source) as (keyof Modifiers)[]) out[key] += source[key] ?? 0;
  return out;
}
