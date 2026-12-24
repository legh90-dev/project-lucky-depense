import Phaser from 'phaser';
import { FIELD, PATH, type Point } from '../config/battlefield';
import { GAME_WIDTH } from '../config/layout';
import { bake } from './theme';

/** 장식 위치 (전장 좌표). front 는 캐릭터와 앞뒤를 가리는 소품이다. */
const SCENERY: { key: string; x: number; y: number; size: number; front?: boolean }[] = [
  { key: 'bg-tree', x: 235, y: 26, size: 0.8 }, { key: 'bg-tree', x: 330, y: 12, size: 0.62 }, { key: 'bg-tree', x: 700, y: 22, size: 0.78 },
  { key: 'bg-tree', x: 955, y: 22, size: 0.9 }, { key: 'bg-bush', x: 520, y: 26, size: 0.7 }, { key: 'bg-rock', x: 805, y: 28, size: 0.6 },
  { key: 'bg-bush', x: 455, y: 996, size: 0.8, front: true }, { key: 'bg-rock', x: 610, y: 990, size: 0.6, front: true }, { key: 'bg-bush', x: 800, y: 998, size: 0.72, front: true },
];
const TORCHES: Point[] = [{ x: 292, y: 806 }, { x: 292, y: 968 }];
const CASTLE = { x: 124, y: 944, width: 268 };

/** 전투 맵: 길, 배치 광장, 성, 소품. 전장 좌표를 화면 좌표로 바꾸는 유일한 곳이다. */
export class MapView {
  /** 영웅 발밑 문양이 놓이는 층 (맵 위, 캐릭터 아래) */
  readonly pads: Phaser.GameObjects.Container;
  /** 영웅·몬스터·성이 함께 들어가 y 순서로 앞뒤가 정해지는 층 */
  readonly actors: Phaser.GameObjects.Container;
  /** 공격 범위를 그리는 바닥 층 */
  readonly floor: Phaser.GameObjects.Graphics;
  /** 캐릭터 표시 배율. 화면이 길면 줄 간격에 맞춰 커진다 */
  actorScale = 1;
  private readonly ground: Phaser.GameObjects.Image;
  private readonly portal: Phaser.GameObjects.Image;
  private readonly castle: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Image;
  private readonly props: { image: Phaser.GameObjects.Image; at: Point }[] = [];
  private readonly torches: Phaser.GameObjects.Image[] = [];
  private top = 0;
  private scaleY = 1;
  private readonly scaleX = GAME_WIDTH / FIELD.width;

  constructor(private readonly scene: Phaser.Scene) {
    this.ground = scene.add.image(0, 0, 'bg-map').setOrigin(0);
    const back = scene.add.container(0, 0);
    this.portal = scene.add.image(0, 0, 'bg-portal').setOrigin(0.5, 0.93).setDisplaySize(150, 188);
    this.pads = scene.add.container(0, 0);
    this.ring = scene.add.image(0, 0, bake(scene, 'range-ring', -256, -256, 512, 512, (g) => {
      g.fillStyle(0xffffff, 0.13).fillCircle(0, 0, 252);
      g.lineStyle(5, 0xffffff, 0.8).strokeCircle(0, 0, 252);
    })).setVisible(false);
    this.floor = scene.add.graphics();
    this.actors = scene.add.container(0, 0);
    for (const s of SCENERY) {
      const image = scene.add.image(0, 0, s.key).setOrigin(0.5, 0.93).setScale(s.size);
      (s.front ? this.actors : back).add(image);
      this.props.push({ image, at: s });
    }
    for (const at of TORCHES) {
      const image = scene.add.image(0, 0, 'bg-torch', 0).setOrigin(0.5, 0.94).setScale(0.8);
      this.actors.add(image);
      this.torches.push(image);
      this.props.push({ image, at });
    }
    this.castle = scene.add.image(0, 0, 'bg-castle').setOrigin(0.5, 0.98).setDisplaySize(CASTLE.width, (CASTLE.width * 2) / 3);
    this.actors.add(this.castle);
    this.props.push({ image: this.castle, at: CASTLE });
  }

  layout(top: number, height: number): void {
    this.top = top;
    this.scaleY = height / FIELD.height;
    this.actorScale = Phaser.Math.Clamp((this.scaleY * 190) / 172, 0.94, 1.4);
    this.ground.setPosition(0, top).setDisplaySize(GAME_WIDTH, height);
    const start = this.toScreen(PATH[0]!);
    this.portal.setPosition(start.x - 4, start.y + 34);
    for (const { image, at } of this.props) {
      const p = this.toScreen(at);
      image.setPosition(p.x, p.y);
    }
  }

  toScreen(p: Point): Point {
    return { x: p.x * this.scaleX, y: this.top + p.y * this.scaleY };
  }

  toField(p: Point): Point {
    return { x: p.x / this.scaleX, y: (p.y - this.top) / this.scaleY };
  }

  /** 화면에서 끈 방향을 전장 방향으로. 세로로 늘어난 화면에서도 손가락 방향 그대로 움직인다 */
  toFieldDirection(x: number, y: number): Point {
    const fx = x / this.scaleX, fy = y / this.scaleY, length = Math.hypot(fx, fy);
    if (!length) return { x: 0, y: 0 };
    const speed = Math.hypot(x, y) / length;
    return { x: fx * speed, y: fy * speed };
  }

  /** 전장 거리를 화면 크기로 (가로 기준) */
  radius(r: number): number {
    return r * this.scaleX;
  }

  radiusY(r: number): number {
    return r * this.scaleY;
  }

  showRange(center: Point | null, range = 0): void {
    this.ring.setVisible(!!center);
    if (!center) return;
    const p = this.toScreen(center);
    this.ring.setPosition(p.x, p.y).setDisplaySize(range * 2 * this.scaleX * 1.016, range * 2 * this.scaleY * 1.016);
  }

  /** 앞뒤 순서와 횃불을 갱신한다 */
  update(now: number): void {
    this.torches.forEach((t, i) => t.setFrame(Math.floor(now / 110 + i * 1.7) % 4, false, false));
    this.actors.sort('y');
  }

  shakeCastle(): void {
    const { x } = this.toScreen(CASTLE);
    this.scene.tweens.killTweensOf(this.castle);
    this.castle.setX(x).setTint(0xff9a9a);
    this.scene.tweens.add({ targets: this.castle, x: { from: x - 7, to: x + 7 }, duration: 45, yoyo: true, repeat: 2, onComplete: () => this.castle.setX(x).clearTint() });
  }
}
