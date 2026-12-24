import type { Obstacle, Point } from '../config/battlefield';
import type { PatternArea } from '../data/bossPatterns';
import type { Rng } from './random';

/** 전장 위의 공격 범위. 판정(contains)과 화면 표시(outline)가 같은 값을 쓰므로 서로 어긋날 수 없다. */
export type Shape =
  | { type: 'circle'; x: number; y: number; r: number }
  | { type: 'line'; x: number; y: number; angle: number; length: number; halfWidth: number };

export function contains(s: Shape, p: Point): boolean {
  const dx = p.x - s.x, dy = p.y - s.y;
  if (s.type === 'circle') return Math.hypot(dx, dy) <= s.r;
  const along = dx * Math.cos(s.angle) + dy * Math.sin(s.angle), across = -dx * Math.sin(s.angle) + dy * Math.cos(s.angle);
  return along >= 0 && along <= s.length && Math.abs(across) <= s.halfWidth;
}

/** 범위의 테두리 점들. progress 는 0~1 로 차오르는 표시용 비율 */
export function outline(s: Shape, progress = 1): Point[] {
  if (s.type === 'circle') {
    return Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return { x: s.x + Math.cos(a) * s.r * progress, y: s.y + Math.sin(a) * s.r * progress };
    });
  }
  const at = (u: number, v: number) => ({ x: s.x + u * Math.cos(s.angle) - v * Math.sin(s.angle), y: s.y + u * Math.sin(s.angle) + v * Math.cos(s.angle) });
  const l = s.length * progress, w = s.halfWidth;
  return [at(0, -w), at(l, -w), at(l, w), at(0, w)];
}

export function patternShapes(area: PatternArea, from: Point, target: Point, rng: Rng): Shape[] {
  switch (area.type) {
    case 'self':
      return [{ type: 'circle', x: from.x, y: from.y, r: area.radius }];
    case 'line':
      return [{ type: 'line', x: from.x, y: from.y, angle: Math.atan2(target.y - from.y, target.x - from.x), length: area.length, halfWidth: area.halfWidth }];
    case 'target': {
      const start = rng() * Math.PI * 2, extra = (area.count ?? 1) - 1, spread = area.spread ?? 0;
      return [
        { type: 'circle', x: target.x, y: target.y, r: area.radius },
        ...Array.from({ length: extra }, (_, i): Shape => {
          const a = start + (i / extra) * Math.PI * 2;
          return { type: 'circle', x: target.x + Math.cos(a) * spread, y: target.y + Math.sin(a) * spread, r: area.radius };
        }),
      ];
    }
  }
}

/** 반지름 r 인 몸을 장애물 밖으로 밀어낸다. 비스듬히 부딪히면 옆으로 미끄러진다. */
export function pushOut(p: Point, r: number, obstacles: readonly Obstacle[]): void {
  for (const o of obstacles) {
    if (o.type === 'circle') {
      let dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy);
      const min = o.r + r;
      if (d >= min) continue;
      if (d < 0.01) [dx, dy, d] = [0, 1, 1];
      p.x = o.x + (dx / d) * min;
      p.y = o.y + (dy / d) * min;
      continue;
    }
    const cx = Math.max(o.x, Math.min(o.x + o.w, p.x)), cy = Math.max(o.y, Math.min(o.y + o.h, p.y));
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > 0.01) {
      p.x = cx + (dx / d) * r;
      p.y = cy + (dy / d) * r;
    } else if (o.x + o.w - p.x < p.y - o.y) p.x = o.x + o.w + r; // 안쪽에 있으면 가까운 오른쪽이나 위로
    else p.y = o.y - r;
  }
}
