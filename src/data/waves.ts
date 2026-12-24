import { BALANCE } from '../config/balance';
import type { MonsterId } from './monsters';

export interface WaveDef {
  /** 등장 순서대로의 몬스터 목록 */
  spawns: MonsterId[];
  /** 등장 간격(초) */
  interval: number;
  hpScale: number;
  bossHpScale: number;
  speedScale: number;
  /** 웨이브 클리어 보상 */
  clearGold: number;
  hasBoss: boolean;
}

/** 등장 시작 웨이브와 비중 */
const POOL: { id: MonsterId; from: number; weight: number }[] = [
  { id: 'slime', from: 1, weight: 4 },
  { id: 'bat', from: 2, weight: 2 },
  { id: 'goblin', from: 4, weight: 3 },
  { id: 'skeleton', from: 7, weight: 3 },
  { id: 'golem', from: 9, weight: 1 },
];

export const isBossWave = (wave: number): boolean => wave % BALANCE.bossEvery === 0;

/** 같은 웨이브는 항상 같은 구성이다. 난이도 곡선은 여기서 조정한다. */
export function buildWave(wave: number): WaveDef {
  const hasBoss = isBossWave(wave);
  const pool = POOL.filter((p) => p.from <= wave);
  const cycle = pool.flatMap((p) => Array<MonsterId>(p.weight).fill(p.id));
  const count = Math.round((6 + wave * 1.1) * (hasBoss ? 0.6 : 1));
  // 7은 비중 배열 길이(4·6·9·12·13)와 서로소라서 종류가 고르게 섞인다
  const spawns = Array.from({ length: count }, (_, i) => cycle[(i * 7 + wave) % cycle.length]!);
  if (hasBoss) spawns.splice(Math.floor(count / 2), 0, 'demonlord');
  return {
    spawns,
    interval: Math.max(0.55, 1.15 - wave * 0.03),
    hpScale: BALANCE.hpGrowth ** (wave - 1) * (1 + BALANCE.lateHpBonus * Math.max(0, wave - BALANCE.lateWave)),
    bossHpScale: BALANCE.bossHpGrowth ** (wave - 1),
    speedScale: 1 + (wave - 1) * 0.01,
    clearGold: 20 + wave * 4,
    hasBoss,
  };
}
