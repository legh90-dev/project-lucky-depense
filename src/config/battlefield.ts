import { BALANCE } from './balance';

/**
 * 전투 계산용 좌표계. 화면 크기와 무관하게 항상 1000×600 이므로
 * 기기마다 난이도가 달라지지 않는다. 화면 변환은 BattleView 가 맡는다.
 */
export const FIELD = { width: 1000, height: 600 } as const;

export interface Point { x: number; y: number }

/** 몬스터 이동 경로: 왼쪽 위 차원문 → 지그재그 → 성문 */
export const PATH: readonly Point[] = [
  { x: 70, y: 140 },
  { x: 880, y: 140 },
  { x: 880, y: 305 },
  { x: 130, y: 305 },
  { x: 130, y: 465 },
  { x: 500, y: 465 },
  { x: 500, y: 600 },
];

const segments = PATH.slice(1).map((to, i) => {
  const from = PATH[i]!;
  return { from, to, length: Math.hypot(to.x - from.x, to.y - from.y) };
});
export const PATH_LENGTH = segments.reduce((sum, s) => sum + s.length, 0);

export function pointAt(distance: number): Point {
  let rest = Math.max(0, distance);
  for (const { from, to, length } of segments) {
    if (rest <= length) {
      const t = rest / length;
      return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    }
    rest -= length;
  }
  return { ...PATH[PATH.length - 1]! };
}

/** 영웅의 사거리 기준점. 뒷줄도 쓸모 있도록 줄 간격을 좁게 잡았다. */
export function heroPoint(slot: number): Point {
  const col = slot % BALANCE.boardCols, row = Math.floor(slot / BALANCE.boardCols);
  return { x: 180 + col * 320, y: 640 + row * 20 };
}
