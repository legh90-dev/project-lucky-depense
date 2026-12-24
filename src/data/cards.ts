import type { Modifiers } from './modifiers';

export type CardGroup = 'knight' | 'all' | 'gold' | 'boss';
export interface CardDef {
  id: string;
  group: CardGroup;
  name: string;
  description: string;
  /** 1장당 효과 */
  effect: { stat: keyof Modifiers; amount: number };
  /** 같은 카드를 고를 수 있는 최대 횟수. 이 횟수에 도달하면 더 이상 나오지 않는다 */
  maxStacks: number;
  /** ui/icons 시트의 칸 번호 */
  icon: number;
}

export const CARD_CHOICES = 3;
export const CARD_GROUPS: Record<CardGroup, { label: string; color: number }> = {
  knight: { label: '기사 강화', color: 0x3f86e0 },
  all: { label: '전체 영웅', color: 0x9b5cf0 },
  gold: { label: '경제', color: 0xe0921c },
  boss: { label: '보스 특화', color: 0xd0405a },
};

export const CARDS: readonly CardDef[] = [
  { id: 'knight-attack', group: 'knight', name: '날카로운 검', description: '기사 알렌의 공격력이 올라요', effect: { stat: 'knightAttack', amount: 0.2 }, maxStacks: 5, icon: 3 },
  { id: 'knight-speed', group: 'knight', name: '질풍 검술', description: '기사 알렌이 더 빠르게 공격해요', effect: { stat: 'knightAttackSpeed', amount: 0.15 }, maxStacks: 4, icon: 4 },
  { id: 'knight-skill', group: 'knight', name: '검의 깨달음', description: '검기와 회전 베기가 더 강해져요', effect: { stat: 'skillDamage', amount: 0.25 }, maxStacks: 5, icon: 5 },
  { id: 'knight-hp', group: 'knight', name: '강인한 체력', description: '기사 알렌의 최대 HP가 올라요', effect: { stat: 'knightMaxHp', amount: 0.2 }, maxStacks: 5, icon: 6 },
  { id: 'knight-defense', group: 'knight', name: '강철 갑옷', description: '기사 알렌의 방어력이 올라요', effect: { stat: 'knightDefense', amount: 0.3 }, maxStacks: 5, icon: 7 },
  { id: 'knight-crit', group: 'knight', name: '급소 공격', description: '기사 알렌의 치명타 확률이 올라요', effect: { stat: 'knightCrit', amount: 0.08 }, maxStacks: 5, icon: 8 },
  { id: 'all-attack', group: 'all', name: '전투의 함성', description: '기사와 모든 지원 영웅의 공격력이 올라요', effect: { stat: 'allAttack', amount: 0.15 }, maxStacks: 5, icon: 9 },
  { id: 'all-speed', group: 'all', name: '진격의 북소리', description: '기사와 모든 지원 영웅이 빠르게 공격해요', effect: { stat: 'allAttackSpeed', amount: 0.1 }, maxStacks: 4, icon: 10 },
  { id: 'all-hp', group: 'all', name: '생명의 축복', description: '기사와 모든 지원 영웅의 HP가 올라요', effect: { stat: 'allHp', amount: 0.25 }, maxStacks: 4, icon: 11 },
  { id: 'gold-gain', group: 'gold', name: '황금 손', description: '모든 골드 수입이 늘어요', effect: { stat: 'goldGain', amount: 0.3 }, maxStacks: 3, icon: 12 },
  { id: 'kill-reward', group: 'gold', name: '현상금', description: '몬스터를 처치할 때 골드를 더 받아요', effect: { stat: 'killReward', amount: 0.5 }, maxStacks: 3, icon: 13 },
  { id: 'boss-damage', group: 'boss', name: '거인 사냥꾼', description: '보스에게 주는 피해가 늘어요', effect: { stat: 'bossDamage', amount: 0.25 }, maxStacks: 4, icon: 14 },
  { id: 'boss-guard', group: 'boss', name: '마왕의 약점', description: '보스에게 받는 피해가 줄어요', effect: { stat: 'bossGuard', amount: 0.15 }, maxStacks: 4, icon: 15 },
];

/** 카드에 크게 표시하는 수치 */
export const cardValue = ({ effect: { stat, amount } }: CardDef): string =>
  `${stat === 'bossGuard' ? '-' : '+'}${Math.round(amount * 100)}%${stat === 'knightCrit' ? 'p' : ''}`;
