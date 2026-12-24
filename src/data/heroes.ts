import type { Grade } from './grades';

export interface HeroDef {
  /** 에셋 키와 저장 데이터에 쓰이는 고유 id. 출시 후 변경 금지 */
  id: string;
  name: string;
  grade: Grade;
  role: string;
  /** 아래 전투 수치는 임시값이며 전투 시스템에서 사용할 예정 */
  attack: number;
  attacksPerSecond: number;
  range: number;
}

/** 임시 영웅 8종 */
export const HEROES: readonly HeroDef[] = [
  { id: 'squire', name: '견습 기사 알렌', grade: 'common', role: '근접', attack: 12, attacksPerSecond: 1.0, range: 1 },
  { id: 'archer', name: '숲 궁수 리아', grade: 'common', role: '원거리', attack: 8, attacksPerSecond: 1.5, range: 4 },
  { id: 'apprentice', name: '꼬마 마법사 루미', grade: 'common', role: '마법', attack: 15, attacksPerSecond: 0.7, range: 3 },
  { id: 'lancer', name: '왕실 창기사 로언', grade: 'rare', role: '근접', attack: 34, attacksPerSecond: 1.0, range: 2 },
  { id: 'priest', name: '별빛 사제 엘리', grade: 'rare', role: '지원', attack: 22, attacksPerSecond: 1.2, range: 3 },
  { id: 'assassin', name: '그림자 카인', grade: 'epic', role: '암살', attack: 70, attacksPerSecond: 2.0, range: 1 },
  { id: 'pyromancer', name: '화염술사 이그니', grade: 'epic', role: '마법', attack: 130, attacksPerSecond: 0.9, range: 4 },
  { id: 'dragonknight', name: '용기사 드레이크', grade: 'legendary', role: '근접', attack: 380, attacksPerSecond: 1.2, range: 2 },
];

export const heroesOfGrade = (grade: Grade): HeroDef[] => HEROES.filter((h) => h.grade === grade);
