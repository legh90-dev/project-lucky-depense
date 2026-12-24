import { BALANCE } from './balance';

/**
 * 전투 계산용 좌표계. 화면 크기와 무관하게 항상 1000×1000 이므로
 * 기기마다 난이도가 달라지지 않는다. 화면 변환은 MapView 가 맡는다.
 */
export const FIELD = { width: 1000, height: 1000 } as const;

export interface Point { x: number; y: number }

/** 몬스터 이동 경로: 왼쪽 위 차원문 → 영웅 진형을 빙 돌아 → 왼쪽 아래 성문 */
export const PATH: readonly Point[] = [
  { x: 70, y: 115 },
  { x: 900, y: 115 },
  { x: 900, y: 885 },
  { x: 250, y: 885 },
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

/** 영웅이 서는 자리(발끝). 사거리도 이 점에서 잰다. 길이 진형을 둘러싸므로 어느 칸이든 닿는 구간이 있다. */
export function heroPoint(slot: number): Point {
  const col = slot % BALANCE.boardCols, row = Math.floor(slot / BALANCE.boardCols);
  return { x: 155 + col * 260, y: 345 + row * 190 };
}
