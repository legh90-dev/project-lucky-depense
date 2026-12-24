import { BALANCE } from '../config/balance';
import type { BossPattern } from './bossPatterns';
import type { MonsterId } from './monsters';
import { KINGDOM_ROAD, type RegionDef } from './regions';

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
  /** 기사와 지원 영웅에게 주는 피해 배율 */
  powerScale?: number;
  bossPatterns?: readonly BossPattern[];
}

export const isBossWave = (wave: number): boolean => wave % BALANCE.bossEvery === 0;

/** 같은 웨이브는 항상 같은 구성이다. 난이도 곡선은 여기서 조정한다. */
export function buildWave(wave: number, region: RegionDef = KINGDOM_ROAD): WaveDef {
  const hasBoss = isBossWave(wave);
  const pool = region.pool.filter((p) => p.from <= wave);
  const cycle = pool.flatMap((p) => Array<MonsterId>(p.weight).fill(p.id));
  const count = Math.round((6 + wave * 1.1) * (hasBoss ? 0.6 : 1));
  // 7은 비중 배열 길이(4·6·9·12·13)와 서로소라서 종류가 고르게 섞인다
  const spawns = Array.from({ length: count }, (_, i) => cycle[(i * 7 + wave) % cycle.length]!);
  if (hasBoss) spawns.splice(Math.floor(count / 2), 0, region.boss);
  return {
    spawns,
    interval: Math.max(0.55, 1.15 - wave * 0.03),
    hpScale: BALANCE.hpGrowth ** (wave - 1) * (1 + BALANCE.lateHpBonus * Math.max(0, wave - BALANCE.lateWave)),
    bossHpScale: BALANCE.bossHpGrowth ** (wave - 1),
    speedScale: 1 + (wave - 1) * 0.01,
    clearGold: 20 + wave * 4,
    hasBoss,
    powerScale: 1 + (wave - 1) * BALANCE.powerPerWave,
    bossPatterns: region.bossPatterns.filter((p) => p.from <= wave).at(-1)!.patterns,
  };
}
