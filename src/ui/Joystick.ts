import Phaser from 'phaser';
import type { Point } from '../config/battlefield';
import { GAME_WIDTH } from '../config/layout';
import { COLOR, bake } from './theme';

const BASE = 112, KNOB = 52;
/** 이만큼 움직이기 전까지는 누르기로 본다 */
const TAP_SLOP = 20;
/** 이 거리에서 최고 속도가 된다. 화면 끝에서도 손가락이 움직일 여유가 있도록 짧게 잡는다 */
const FULL = 62;
const TAP_MS = 450;

interface Handlers {
  /** 화면 기준 이동 방향. 길이 0~1 */
  onSteer: (x: number, y: number) => void;
  /** 짧게 누른 화면 좌표 */
  onTap: (p: Point) => void;
}

/**
 * 전장 어디를 끌어도 그 자리에 나타나는 가상 조이스틱. 짧게 누르면 onTap 으로 알린다.
 * 손가락 하나를 정해 추적하므로 다른 손가락으로 스킬을 눌러도 이동이 끊기지 않는다.
 */
export class Joystick {
  private readonly zone: Phaser.GameObjects.Zone;
  private readonly base: Phaser.GameObjects.Image;
  private readonly knob: Phaser.GameObjects.Image;
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key> | null;
  private pointer: Phaser.Input.Pointer | null = null;
  private start: Point = { x: 0, y: 0 };
  private startedAt = 0;
  private dragging = false;
  private keyed = false;
  private rest: Point = { x: 0, y: 0 };

  constructor(private readonly scene: Phaser.Scene, private readonly handlers: Handlers) {
    this.zone = scene.add.zone(0, 0, GAME_WIDTH, 10).setOrigin(0).setInteractive();
    this.base = scene.add.image(0, 0, bake(scene, 'stick-base', -BASE - 6, -BASE - 6, BASE * 2 + 12, BASE * 2 + 12, (g) => {
      g.fillStyle(0x241c48, 0.5).fillCircle(0, 0, BASE);
      g.lineStyle(7, 0xffffff, 0.85).strokeCircle(0, 0, BASE);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2, at = (r: number, d: number) => ({ x: Math.cos(a + d) * r, y: Math.sin(a + d) * r });
        const tip = at(BASE - 16, 0), l = at(BASE - 36, -0.24), r = at(BASE - 36, 0.24);
        g.fillStyle(0xffffff, 0.9).fillTriangle(tip.x, tip.y, l.x, l.y, r.x, r.y);
      }
    }));
    this.knob = scene.add.image(0, 0, bake(scene, 'stick-knob', -KNOB - 4, -KNOB - 4, KNOB * 2 + 8, KNOB * 2 + 8, (g) => {
      g.fillStyle(COLOR.ink).fillCircle(0, 0, KNOB + 2);
      g.fillStyle(0x4b86e4).fillCircle(0, 0, KNOB - 4);
      g.fillStyle(0xffffff, 0.3).fillEllipse(-4, -16, 58, 34);
    }));
    this.keys = scene.input.keyboard?.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT') as Record<string, Phaser.Input.Keyboard.Key> | null ?? null;
    this.zone.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p));
  }

  layout(top: number, bottom: number): void {
    this.zone.setPosition(0, top).setSize(GAME_WIDTH, bottom - top);
    this.rest = { x: GAME_WIDTH - 140, y: bottom - 136 };
    if (!this.pointer) this.toRest();
  }

  /** 매 프레임 호출한다. 손을 뗀 알림을 놓쳐도(화면 밖, 알림창) 여기서 멈춘다 */
  update(): void {
    this.readKeys();
    const p = this.pointer;
    if (!p) return;
    if (!p.isDown) return this.release(true);
    const dx = p.x - this.start.x, dy = p.y - this.start.y, d = Math.hypot(dx, dy);
    if (!this.dragging && d < TAP_SLOP) return;
    this.dragging = true;
    if (d > BASE) {
      // 손가락이 멀어지면 받침이 따라가서, 방향을 바꿀 때 되돌아올 거리가 짧다
      this.start = { x: p.x - (dx / d) * BASE, y: p.y - (dy / d) * BASE };
    }
    this.base.setPosition(this.start.x, this.start.y).setAlpha(0.8);
    const k = Math.min(1, (BASE - 30) / Math.max(1, d));
    this.knob.setPosition(this.start.x + dx * k, this.start.y + dy * k).setAlpha(1);
    const speed = Math.min(1, d / FULL) / Math.max(1, d);
    this.handlers.onSteer(dx * speed, dy * speed);
  }

  /** 카드 선택·결과 화면처럼 조작을 끊어야 할 때 */
  release(tap = false): void {
    const p = this.pointer;
    if (!p) return;
    this.pointer = null;
    this.toRest();
    if (this.dragging) this.handlers.onSteer(0, 0);
    else if (tap && this.scene.time.now - this.startedAt < TAP_MS) this.handlers.onTap(this.start);
    this.dragging = false;
  }

  private press(p: Phaser.Input.Pointer): void {
    if (this.pointer) return;
    this.pointer = p;
    this.start = { x: p.x, y: p.y };
    this.startedAt = this.scene.time.now;
    this.dragging = false;
  }

  private toRest(): void {
    this.base.setPosition(this.rest.x, this.rest.y).setAlpha(0.38);
    this.knob.setPosition(this.rest.x, this.rest.y).setAlpha(0.45);
  }

  /** PC 에서는 방향키와 WASD 로도 움직인다 */
  private readKeys(): void {
    const k = this.keys;
    if (!k) return;
    const x = Number(k.D!.isDown || k.RIGHT!.isDown) - Number(k.A!.isDown || k.LEFT!.isDown);
    const y = Number(k.S!.isDown || k.DOWN!.isDown) - Number(k.W!.isDown || k.UP!.isDown);
    if (x || y || this.keyed) this.handlers.onSteer(x, y);
    this.keyed = x !== 0 || y !== 0;
  }
}
