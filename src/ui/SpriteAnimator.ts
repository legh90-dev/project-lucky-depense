import Phaser from 'phaser';
import type { Clip } from '../config/animations';

/**
 * 스프라이트시트의 칸을 시간에 맞춰 넘긴다. 전투 시간(dt)을 받으므로 배속과 항상 일치하고,
 * 칸이 바뀔 때만 프레임을 교체한다. 이미지를 새로 만들지 않는다.
 */
export class SpriteAnimator {
  /** 각 칸이 끝나는 시각 */
  private ends: number[] = [];
  private first = 0;
  private elapsed = 0;
  private loop = false;
  private shown = -1;
  private offset = 0;
  private _done = true;

  constructor(readonly sprite: Phaser.GameObjects.Image) {}

  get done(): boolean { return this._done; }

  play(clip: Clip, offset = 0): void {
    this.begin(clip, Array.from({ length: clip.count }, (_, i) => ((i + 1) / clip.count) * clip.seconds), offset);
  }

  /** strikes 번째 칸이 정확히 windup, windup+gap … 초에 나타나도록 재생한다 */
  playAttack(clip: Clip, strikes: readonly number[], windup: number, gap = 0, tail = 0.055): void {
    const ends: number[] = [];
    let from = 0, time = 0;
    strikes.forEach((strike, k) => {
      const until = windup + gap * k;
      for (let i = from; i < strike; i++) ends.push(time + ((i - from + 1) / (strike - from)) * (until - time));
      from = strike;
      time = until;
    });
    for (let i = from; i < clip.count; i++) ends.push((time += i === from ? Math.max(0.08, tail) : tail));
    this.begin(clip, ends, 0);
  }

  update(dt: number): void {
    if (this._done) return;
    this.elapsed += dt;
    const total = this.ends[this.ends.length - 1]!;
    if (this.elapsed >= total) {
      if (this.loop) this.elapsed %= total;
      else {
        this._done = true;
        return this.show(this.first + this.offset + this.ends.length - 1);
      }
    }
    let i = 0;
    while (this.elapsed >= this.ends[i]!) i++;
    this.show(this.first + this.offset + i);
  }

  /** 칸 구성이 같은 다른 동작으로 진행 위치를 유지한 채 바꾼다 */
  shift(offset: number): void {
    this.offset = offset;
  }

  /** 시간과 무관하게 특정 칸을 보여 준다 (걷기처럼 이동 거리로 정할 때) */
  show(frame: number): void {
    if (frame === this.shown) return;
    this.shown = frame;
    this.sprite.setFrame(frame, false, false);
  }

  /** 다른 시트로 바꿨을 때 호출한다 */
  invalidate(): void {
    this.shown = -1;
    this._done = true;
  }

  private begin(clip: Clip, ends: number[], offset: number): void {
    this.first = clip.start;
    this.offset = 0;
    this.ends = ends;
    this.elapsed = offset;
    this.loop = !!clip.loop;
    this._done = false;
    this.update(0);
  }
}
