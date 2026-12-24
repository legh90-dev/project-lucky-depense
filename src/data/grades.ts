export type Grade = 'common' | 'rare' | 'epic' | 'legendary';

export interface GradeInfo {
  label: string;
  stars: number;
  /** 소환 확률 가중치 (합계 100 = %) */
  summonWeight: number;
  sellPrice: number;
  color: number;
  /** 합성 결과 등급. null 이면 최고 등급 */
  next: Grade | null;
}

export const GRADES: Record<Grade, GradeInfo> = {
  common: { label: '일반', stars: 1, summonWeight: 72, sellPrice: 10, color: 0x7d95a8, next: 'rare' },
  rare: { label: '희귀', stars: 2, summonWeight: 22, sellPrice: 20, color: 0x2f86ee, next: 'epic' },
  epic: { label: '영웅', stars: 3, summonWeight: 5, sellPrice: 40, color: 0xa04ae8, next: 'legendary' },
  legendary: { label: '전설', stars: 4, summonWeight: 1, sellPrice: 80, color: 0xf59a14, next: null },
};
