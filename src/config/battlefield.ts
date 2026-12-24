import { BALANCE } from './balance';

/**
 * 전투 계산용 좌표계. 화면 크기와 무관하게 항상 1000×1000 이므로
 * 기기마다 난이도가 달라지지 않는다. 화면 변환은 MapView 가 맡는다.
 */
export const FIELD = { width: 1000, height: 1000 } as const;

export interface Point { x: number; y: number }

/** 기사가 움직일 수 있는 범위와 시작·부활 위치 */
export const KNIGHT_BOUNDS = { minX: 40, maxX: 960, minY: 62, maxY: 955 } as const;
export const KNIGHT_START: Point = { x: 640, y: 125 };
export const KNIGHT_REVIVE: Point = { x: 360, y: 885 };

export type Obstacle = { type: 'circle'; x: number; y: number; r: number } | { type: 'rect'; x: number; y: number; w: number; h: number };
/** 기사가 지나갈 수 없는 지형: 성, 차원문, 횃불. 지원 영웅이 서 있는 자리는 Battle 이 더한다 */
export const OBSTACLES: readonly Obstacle[] = [
  { type: 'rect', x: 0, y: 815, w: 236, h: 135 },
  { type: 'circle', x: 66, y: 108, r: 46 },
  { type: 'circle', x: 292, y: 806, r: 12 },
  { type: 'circle', x: 292, y: 968, r: 12 },
];
export const HERO_BODY_RADIUS = 34;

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
