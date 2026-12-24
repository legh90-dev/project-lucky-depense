import Phaser from 'phaser';
import { heroTexture } from '../config/assets';
import { BALANCE, BOARD_SIZE } from '../config/balance';
import type { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import type { HeroDef } from '../data/heroes';
import { COLOR, addText, drawPanel, shade } from './theme';

const CELL = 286, GAP = 16, PAD = 25, HEADER = 68;
export const BOARD_WIDTH = PAD * 2 + CELL * BALANCE.boardCols + GAP * (BALANCE.boardCols - 1);
export const BOARD_HEIGHT = HEADER + CELL * BALANCE.boardRows + GAP * (BALANCE.boardRows - 1) + PAD;

interface Cell {
  x: number;
  y: number;
  base: Phaser.GameObjects.Graphics;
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
    const frame = scene.add.graphics();
    drawPanel(frame, 0, 0, BOARD_WIDTH, BOARD_HEIGHT, 44, COLOR.wood, { depth: 16, gloss: 0 });
    frame.fillStyle(COLOR.woodDark, 0.5).fillRoundedRect(14, HEADER - 8, BOARD_WIDTH - 28, BOARD_HEIGHT - HEADER - 14, 34);
    const title = addText(scene, 34, 34, '영웅 배치판', 40, '#fff4dc', 7).setOrigin(0, 0.5);
    this.countText = addText(scene, BOARD_WIDTH - 34, 34, '', 40, '#fff4dc', 7).setOrigin(1, 0.5);
    this.add([frame, title, this.countText]);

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
        cell.sprite.setVisible(!!hero).setAlpha(1);
        if (hero) this.poseIdle(cell, slot);
      }
      this.drawBase(cell, slot === selected, matches);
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
      const ghost = this.scene.add.image(cell.x, cell.y - 8, heroTexture(from.id)).setDisplaySize(236, 236);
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

  private createCell(slot: number, onTap: (slot: number) => void): Cell {
    const col = slot % BALANCE.boardCols, row = Math.floor(slot / BALANCE.boardCols);
    const x = PAD + CELL / 2 + col * (CELL + GAP);
    const y = HEADER + CELL / 2 + row * (CELL + GAP);
    const base = this.scene.add.graphics({ x, y });
    base.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-CELL / 2, -CELL / 2, CELL, CELL),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    base.on('pointerdown', () => onTap(slot));

    const badgeBg = this.scene.add.graphics();
    drawPanel(badgeBg, -58, -26, 116, 52, 24, COLOR.red, { depth: 6 });
    const badgeText = addText(this.scene, 0, -2, '합성!', 36).setOrigin(0.5);
    const badge = this.scene.add.container(x + CELL / 2 - 66, y - CELL / 2 + 34, [badgeBg, badgeText]).setVisible(false);
    this.scene.tweens.add({ targets: badge, scale: 1.1, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const sprite = this.scene.add.image(x, y, '__DEFAULT').setVisible(false);
    return { x, y, base, sprite, badge, hero: null, drawnKey: '' };
  }

  private poseIdle(cell: Cell, slot: number): void {
    const { sprite } = cell;
    sprite.setTexture(heroTexture(cell.hero!.id)).setOrigin(0.5, 1).setDisplaySize(236, 236).setPosition(cell.x, cell.y + 104);
    // 숨쉬기 동작
    this.scene.tweens.add({
      targets: sprite, scaleY: sprite.scaleY * 0.965, duration: 760, delay: slot * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  private popIn(cell: Cell, slot: number): void {
    const { sprite } = cell;
    this.scene.tweens.killTweensOf(sprite);
    sprite.setDisplaySize(236, 236);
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

  private drawBase(cell: Cell, selected: boolean, matches: boolean): void {
    const g = cell.base.clear();
    const half = CELL / 2;
    if (!cell.hero) {
      g.fillStyle(shade(COLOR.wood, 0.62)).fillRoundedRect(-half, -half, CELL, CELL, 32);
      g.fillStyle(shade(COLOR.wood, 0.76)).fillRoundedRect(-half, -half + 10, CELL, CELL - 10, 32);
      return;
    }
    const grade = GRADES[cell.hero.grade];
    g.fillStyle(selected ? 0xffffff : matches ? 0xffe27a : COLOR.ink).fillRoundedRect(-half, -half, CELL, CELL, 32);
    g.fillStyle(grade.color).fillRoundedRect(-half + 9, -half + 9, CELL - 18, CELL - 18, 25);
    g.fillStyle(0xffffff, 0.55).fillRoundedRect(-half + 20, -half + 20, CELL - 40, CELL - 88, 18);
    // 등급 별
    for (let i = 0; i < grade.stars; i++) this.star(g, (i - (grade.stars - 1) / 2) * 42, half - 36, 19);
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
