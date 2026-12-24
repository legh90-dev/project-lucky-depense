import Phaser from 'phaser';
import { heroTexture } from '../config/assets';
import { BALANCE, BOARD_SIZE } from '../config/balance';
import type { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import type { HeroDef } from '../data/heroes';
import { COLOR, addText, bake, drawPanel, shade } from './theme';

const CELL_W = 316, CELL_H = 186, GAP = 12, PAD = 24;
/** 성벽 이미지가 차지하는 배치판 윗부분 */
const HEADER = 128;
const HERO_SIZE = 178;
const FOOT_Y = 84;
export const BOARD_WIDTH = PAD * 2 + CELL_W * BALANCE.boardCols + GAP * (BALANCE.boardCols - 1);
export const BOARD_HEIGHT = HEADER + CELL_H * BALANCE.boardRows + GAP * (BALANCE.boardRows - 1) + PAD;

interface Cell {
  x: number;
  y: number;
  base: Phaser.GameObjects.Image;
  sprite: Phaser.GameObjects.Image;
  badge: Phaser.GameObjects.Container;
  hero: HeroDef | null;
  drawnKey: string;
}

/** 중앙 3×3 영웅 배치판. 세션 상태를 그리기만 하고 규칙은 갖지 않는다. */
export class BoardView extends Phaser.GameObjects.Container {
  private readonly cells: Cell[] = [];
  private readonly countText: Phaser.GameObjects.Text;
  private readonly effects: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, onCellTap: (slot: number) => void) {
    super(scene, 0, 0);
    const frame = scene.add.image(-8, 0, bake(scene, 'board-frame', -8, 0, BOARD_WIDTH + 16, BOARD_HEIGHT + 8, (g) => {
      drawPanel(g, 0, 60, BOARD_WIDTH, BOARD_HEIGHT - 60, 44, COLOR.wood, { depth: 16, gloss: 0 });
      g.fillStyle(COLOR.woodDark, 0.5).fillRoundedRect(12, HEADER - 10, BOARD_WIDTH - 24, BOARD_HEIGHT - HEADER - 10, 34);
    })).setOrigin(0);
    const title = addText(scene, 34, 88, '영웅 배치판', 42, '#fff4dc', 7).setOrigin(0, 0.5);
    this.countText = addText(scene, BOARD_WIDTH - 34, 88, '', 42, '#fff4dc', 7).setOrigin(1, 0.5);
    const wall = scene.add.image(BOARD_WIDTH / 2, 0, 'bg-wall').setOrigin(0.5, 0).setDisplaySize(BOARD_WIDTH, 124);
    this.add([frame, wall, title, this.countText]);

    for (let slot = 0; slot < BOARD_SIZE; slot++) this.cells.push(this.createCell(slot, onCellTap));
    // 칸 바닥 → 영웅 → 배지 → 효과 순서로 쌓아 이웃 칸이 영웅을 가리지 않게 한다
    this.add(this.cells.map((c) => c.base));
    this.add(this.cells.map((c) => c.sprite));
    this.add(this.cells.map((c) => c.badge));
    this.effects = scene.add.container(0, 0);
    this.add(this.effects);
    scene.add.existing(this);
  }

  refresh(session: GameSession, selected: number | null): void {
    this.countText.setText(`${session.heroCount} / ${BOARD_SIZE}`);
    const selectedId = selected === null ? null : session.board[selected]?.id;
    this.cells.forEach((cell, slot) => {
      const hero = session.board[slot] ?? null;
      const mergeable = session.canMerge(slot);
      const matches = !!hero && hero.id === selectedId;
      const key = `${hero?.id}|${slot === selected}|${matches}|${mergeable}`;
      if (key === cell.drawnKey) return;
      cell.drawnKey = key;
      if (hero !== cell.hero) {
        cell.hero = hero;
        this.scene.tweens.killTweensOf(cell.sprite);
        cell.sprite.setVisible(!!hero);
        if (hero) this.poseIdle(cell, slot);
      }
      cell.base.setTexture(this.cellTexture(hero, slot === selected, matches));
      cell.badge.setVisible(mergeable);
    });
  }

  playSummon(slot: number): void {
    const cell = this.cells[slot]!;
    const color = GRADES[cell.hero!.grade].color;
    this.burst(cell, color, 10);
    this.popIn(cell, slot);
  }

  playMerge(consumed: number[], from: HeroDef, target: number): void {
    const to = this.cells[target]!;
    to.sprite.setVisible(false);
    for (const slot of consumed) {
      const cell = this.cells[slot]!;
      const ghost = this.scene.add.image(cell.x, cell.y - 8, heroTexture(from.id)).setDisplaySize(HERO_SIZE, HERO_SIZE);
      this.effects.add(ghost);
      this.scene.tweens.add({
        targets: ghost, x: to.x, y: to.y, alpha: 0.4, scale: ghost.scale * 0.5,
        duration: 260, ease: 'Quad.easeIn', onComplete: () => ghost.destroy(),
      });
    }
    this.scene.time.delayedCall(250, () => {
      if (!to.hero) return; // 연출 중에 판매된 경우
      to.sprite.setVisible(true);
      this.burst(to, GRADES[to.hero.grade].color, 18);
      this.popIn(to, target);
    });
  }

  playSell(slot: number, gold: number): void {
    const cell = this.cells[slot]!;
    const text = addText(this.scene, cell.x, cell.y, `+${gold}`, 64, '#ffd84a', 10).setOrigin(0.5);
    this.effects.add(text);
    this.scene.tweens.add({ targets: text, y: cell.y - 110, alpha: 0, duration: 800, ease: 'Quad.easeOut', onComplete: () => text.destroy() });
  }

  /** 영웅이 공격할 때 살짝 튀어 오르는 동작 */
  playAttack(slot: number, towardRight: boolean): void {
    const { sprite, hero, y } = this.cells[slot]!;
    if (!hero || !sprite.visible) return;
    this.scene.tweens.add({
      targets: sprite, y: { from: y + FOOT_Y, to: y + FOOT_Y - 16 }, angle: { from: 0, to: towardRight ? 9 : -9 },
      duration: 80, yoyo: true, ease: 'Quad.easeOut',
    });
  }

  /** 투사체가 출발할 영웅의 화면 좌표 */
  heroScreenPoint(slot: number): { x: number; y: number } {
    const { x, y } = this.cells[slot]!;
    return { x: this.x + x * this.scale, y: this.y + (y - 20) * this.scale };
  }

  private createCell(slot: number, onTap: (slot: number) => void): Cell {
    const col = slot % BALANCE.boardCols, row = Math.floor(slot / BALANCE.boardCols);
    const x = PAD + CELL_W / 2 + col * (CELL_W + GAP);
    const y = HEADER + CELL_H / 2 + row * (CELL_H + GAP);
    const base = this.scene.add.image(x, y, this.cellTexture(null, false, false)).setInteractive({ useHandCursor: true });
    base.on('pointerdown', () => onTap(slot));

    const badgeBg = this.scene.add.image(0, 0, bake(this.scene, 'merge-badge', -66, -34, 132, 68, (g) =>
      drawPanel(g, -58, -26, 116, 52, 24, COLOR.red, { depth: 6 })));
    const badgeText = addText(this.scene, 0, -2, '합성!', 36).setOrigin(0.5);
    const badge = this.scene.add.container(x + CELL_W / 2 - 64, y - CELL_H / 2 + 32, [badgeBg, badgeText]).setVisible(false);
    this.scene.tweens.add({ targets: badge, scale: 1.1, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const sprite = this.scene.add.image(x, y, '__DEFAULT').setVisible(false);
    return { x, y, base, sprite, badge, hero: null, drawnKey: '' };
  }

  private poseIdle(cell: Cell, slot: number): void {
    const { sprite } = cell;
    sprite.setTexture(heroTexture(cell.hero!.id)).setOrigin(0.5, 1).setDisplaySize(HERO_SIZE, HERO_SIZE).setPosition(cell.x, cell.y + FOOT_Y).setAngle(0);
    // 숨쉬기 동작
    this.scene.tweens.add({
      targets: sprite, scaleY: sprite.scaleY * 0.965, duration: 760, delay: slot * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  private popIn(cell: Cell, slot: number): void {
    const { sprite } = cell;
    this.scene.tweens.killTweensOf(sprite);
    sprite.setDisplaySize(HERO_SIZE, HERO_SIZE);
    const scale = sprite.scaleX;
    sprite.setScale(scale * 0.2);
    this.scene.tweens.add({ targets: sprite, scale, duration: 300, ease: 'Back.easeOut', onComplete: () => this.poseIdle(cell, slot) });
  }

  private burst(cell: Cell, color: number, count: number): void {
    const ring = this.scene.add.circle(cell.x, cell.y, 60).setStrokeStyle(16, color);
    this.effects.add(ring);
    this.scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const spark = this.scene.add.star(cell.x, cell.y, 5, 9, 22, i % 2 ? 0xfff1a8 : color);
      this.effects.add(spark);
      this.scene.tweens.add({
        targets: spark, x: cell.x + Math.cos(angle) * 180, y: cell.y + Math.sin(angle) * 180, angle: 180, scale: 0,
        duration: 520, ease: 'Quad.easeOut', onComplete: () => spark.destroy(),
      });
    }
  }

  /** 칸 배경. 등급과 선택 상태의 조합마다 한 장씩만 만든다. */
  private cellTexture(hero: HeroDef | null, selected: boolean, matches: boolean): string {
    const state = selected ? 'selected' : matches ? 'match' : 'normal';
    const hw = CELL_W / 2, hh = CELL_H / 2;
    return bake(this.scene, `cell-${hero?.grade ?? 'empty'}-${hero ? state : ''}`, -hw, -hh, CELL_W, CELL_H, (g) => {
      if (!hero) {
        g.fillStyle(shade(COLOR.wood, 0.62)).fillRoundedRect(-hw, -hh, CELL_W, CELL_H, 28);
        g.fillStyle(shade(COLOR.wood, 0.76)).fillRoundedRect(-hw, -hh + 9, CELL_W, CELL_H - 9, 28);
        return;
      }
      const grade = GRADES[hero.grade];
      g.fillStyle(selected ? 0xffffff : matches ? 0xffe27a : COLOR.ink).fillRoundedRect(-hw, -hh, CELL_W, CELL_H, 28);
      g.fillStyle(grade.color).fillRoundedRect(-hw + 8, -hh + 8, CELL_W - 16, CELL_H - 16, 22);
      g.fillStyle(0xffffff, 0.5).fillRoundedRect(-hw + 60, -hh + 17, CELL_W - 77, CELL_H - 34, 16);
      // 등급 별 (왼쪽 세로줄)
      for (let i = 0; i < grade.stars; i++) this.star(g, -hw + 34, hh - 34 - i * 39, 15);
    });
  }

  private star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
    const shape = (radius: number) => Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? radius * 0.5 : radius;
      return new Phaser.Math.Vector2(x + Math.cos(a) * q, y + Math.sin(a) * q);
    });
    g.fillStyle(COLOR.ink).fillPoints(shape(r + 6), true);
    g.fillStyle(0xffdf4a).fillPoints(shape(r), true);
  }
}
