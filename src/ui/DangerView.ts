import type Phaser from 'phaser';
import type { Monster } from '../core/Battle';
import { outline, type Shape } from '../core/shapes';
import type { MapView } from './MapView';

interface Mark { shape: Shape; color: number; seconds: number; left: number }

/** 바닥에 그리는 공격 범위: 보스의 예고와 기사 스킬. 판정과 같은 도형(core/shapes.ts)을 그대로 그린다. */
export class DangerView {
  private marks: Mark[] = [];
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly map: MapView) {
    this.g = map.floor;
  }

  /** 스킬이 닿는 범위를 잠깐 보여 준다 */
  flash(shape: Shape, color: number, seconds: number): void {
    this.marks.push({ shape, color, seconds, left: seconds });
  }

  update(monsters: readonly Monster[], dt: number): void {
    this.g.clear();
    this.marks = this.marks.filter((m) => {
      m.left -= dt;
      if (m.left <= 0) return false;
      const a = m.left / m.seconds;
      this.draw(m.shape, m.color, 0.32 * a, 0.9 * a);
      return true;
    });
    for (const { boss } of monsters) {
      if (boss?.cast?.phase !== 'windup') continue;
      const { shapes, seconds, pattern } = boss.cast;
      const progress = 1 - Math.max(0, seconds) / pattern.windup;
      for (const shape of shapes) {
        this.draw(shape, 0xff2b3f, 0.24, 1);
        // 안쪽이 가득 차는 순간 공격이 떨어진다
        this.g.fillStyle(0xff2b3f, 0.36).fillPoints(this.points(shape, progress), true);
      }
    }
  }

  private draw(shape: Shape, color: number, fill: number, edge: number): void {
    const points = this.points(shape, 1);
    this.g.fillStyle(color, fill).fillPoints(points, true);
    this.g.lineStyle(11, 0x3a2438, edge * 0.45).strokePoints(points, true, true);
    this.g.lineStyle(5, color, edge).strokePoints(points, true, true);
  }

  private points(shape: Shape, progress: number): Phaser.Math.Vector2[] {
    return outline(shape, progress).map((p) => this.map.toScreen(p)) as Phaser.Math.Vector2[];
  }
}
