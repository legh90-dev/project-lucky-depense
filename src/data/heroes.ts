import type { Grade } from './grades';

/** 공격 연출과 판정 방식. splashRadius 가 0 이면 단일 대상이다. */
export type AttackStyle = 'slash' | 'arrow' | 'magic' | 'bomb' | 'holy' | 'dagger' | 'frost' | 'dragon';

export interface HeroDef {
  /** 에셋 키와 저장 데이터에 쓰이는 고유 id. 출시 후 변경 금지 */
  id: string;
  name: string;
  grade: Grade;
  /** 화면에 표시하는 전투 특성 */
  role: string;
  style: AttackStyle;
  attack: number;
  /** 보스의 범위 공격을 견디는 체력. 0 이 되면 잠시 기절한다 */
  maxHp: number;
  attacksPerSecond: number;
  /** 공격 시작부터 타격·발사까지의 준비 동작(초). 화면의 타격 프레임이 이 시점에 맞춰진다 */
  windup: number;
  /** 한 번의 공격 동작에서 때리는 횟수와 간격(초). attack 은 1타 기준이다 */
  strikes?: { count: number; gap: number };
  /** 전장 좌표 기준 사거리 (config/battlefield.ts 참고) */
  range: number;
  /** 투사체 속도(초당 거리). 0 이면 타격 순간 바로 적중 */
  projectileSpeed: number;
  splashRadius: number;
  critChance?: number;
  slow?: { factor: number; seconds: number };
  /** 배치된 동안 적용되는 지원 효과. attackBonus: 전체 공격력 증가, guard: 왕국 피해 감소 */
  aura?: { attackBonus: number; guard: number };
}

/** 지원 영웅 8종. 직접 조작하는 기사 알렌은 config/growth.ts 와 core/Knight.ts 에 있다. */
export const HEROES: readonly HeroDef[] = [
  { id: 'squire', name: '견습 기사 레온', grade: 'common', role: '근거리 단일', style: 'slash',
    attack: 26, maxHp: 170, attacksPerSecond: 1.0, windup: 0.3, range: 400, projectileSpeed: 1800, splashRadius: 0 },
  { id: 'archer', name: '숲 궁수 리아', grade: 'common', role: '원거리 단일', style: 'arrow',
    attack: 11, maxHp: 100, attacksPerSecond: 1.5, windup: 0.3, range: 620, projectileSpeed: 1300, splashRadius: 0 },
  { id: 'apprentice', name: '꼬마 마법사 루미', grade: 'common', role: '광역 마법', style: 'magic',
    attack: 13, maxHp: 100, attacksPerSecond: 0.75, windup: 0.42, range: 480, projectileSpeed: 800, splashRadius: 90 },
  { id: 'bomber', name: '폭탄병 토비', grade: 'rare', role: '범위 폭발', style: 'bomb',
    attack: 52, maxHp: 200, attacksPerSecond: 0.55, windup: 0.45, range: 520, projectileSpeed: 620, splashRadius: 135 },
  { id: 'paladin', name: '성기사 로언', grade: 'rare', role: '방어·지원', style: 'holy',
    attack: 48, maxHp: 360, attacksPerSecond: 0.9, windup: 0.42, range: 420, projectileSpeed: 0, splashRadius: 0,
    aura: { attackBonus: 0.12, guard: 0.1 } },
  { id: 'assassin', name: '그림자 카인', grade: 'epic', role: '빠른 단일', style: 'dagger',
    attack: 78, maxHp: 240, attacksPerSecond: 1.25, windup: 0.17, strikes: { count: 2, gap: 0.17 }, range: 450, projectileSpeed: 1600, splashRadius: 0, critChance: 0.25 },
  { id: 'frostmage', name: '빙결술사 네바', grade: 'epic', role: '이동 속도 감소', style: 'frost',
    attack: 80, maxHp: 240, attacksPerSecond: 0.9, windup: 0.45, range: 560, projectileSpeed: 850, splashRadius: 120,
    slow: { factor: 0.5, seconds: 2 } },
  { id: 'dragonknight', name: '용기사 드레이크', grade: 'legendary', role: '강력한 범위', style: 'dragon',
    attack: 480, maxHp: 560, attacksPerSecond: 0.9, windup: 0.45, range: 640, projectileSpeed: 1000, splashRadius: 165 },
];

export const heroesOfGrade = (grade: Grade): HeroDef[] => HEROES.filter((h) => h.grade === grade);
