import { BOSS_PATTERNS, type BossPattern } from './bossPatterns';
import type { MonsterId } from './monsters';

/** 지역 하나의 몬스터 구성과 보스 행동. 새 지역은 이 형식의 데이터를 추가해 만든다. */
export interface RegionDef {
  id: string;
  name: string;
  /** 등장 시작 웨이브와 비중 */
  pool: readonly { id: MonsterId; from: number; weight: number }[];
  boss: MonsterId;
  /** from 웨이브부터 쓰는 보스 패턴. 적힌 순서대로 돌아가며 사용한다 */
  bossPatterns: readonly { from: number; patterns: readonly BossPattern[] }[];
}

const { cleave, slam, charge, meteor } = BOSS_PATTERNS;

export const KINGDOM_ROAD: RegionDef = {
  id: 'kingdom-road',
  name: '왕국의 길목',
  pool: [
    { id: 'slime', from: 1, weight: 4 },
    { id: 'bat', from: 2, weight: 2 },
    { id: 'goblin', from: 4, weight: 3 },
    { id: 'skeleton', from: 7, weight: 3 },
    { id: 'golem', from: 9, weight: 1 },
  ],
  boss: 'demonlord',
  bossPatterns: [
    { from: 1, patterns: [slam, cleave] },
    { from: 10, patterns: [slam, cleave, charge] },
    { from: 15, patterns: [charge, cleave, meteor] },
    { from: 20, patterns: [slam, cleave, charge, meteor] },
  ],
};
