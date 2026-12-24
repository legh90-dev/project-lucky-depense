import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH, SCREEN_MARGIN, TOP_BAR_HEIGHT } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { COLOR, addText, drawPanel } from './theme';

const BAR = { x: 176, y: 82, w: 486, h: 48 };

/** 상단: 왕국 HP 와 현재 웨이브 */
export class TopBar extends Phaser.GameObjects.Container {
  private readonly hpFill: Phaser.GameObjects.Graphics;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly waveText: Phaser.GameObjects.Text;
  private drawnHp = -1;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    const bg = scene.add.graphics();
    drawPanel(bg, SCREEN_MARGIN, 0, 672, TOP_BAR_HEIGHT, 36, COLOR.panel);
    drawPanel(bg, 728, 0, GAME_WIDTH - SCREEN_MARGIN - 728, TOP_BAR_HEIGHT, 36, COLOR.gold);
    bg.fillStyle(COLOR.ink).fillRoundedRect(BAR.x - 5, BAR.y - 5, BAR.w + 10, BAR.h + 10, 28);
    bg.fillStyle(0x241c48).fillRoundedRect(BAR.x, BAR.y, BAR.w, BAR.h, 24);

    this.hpFill = scene.add.graphics();
    const heart = scene.add.image(102, 74, 'icon-heart').setDisplaySize(108, 108);
    const title = addText(scene, BAR.x, 14, '왕국 HP', 42);
    this.hpText = addText(scene, BAR.x + BAR.w / 2, BAR.y + BAR.h / 2, '', 38, '#ffffff', 7).setOrigin(0.5);
    const waveTitle = addText(scene, 892, 40, '웨이브', 40, '#7a3f0c').setOrigin(0.5);
    this.waveText = addText(scene, 892, 98, '', 78, '#ffffff', 10).setOrigin(0.5);

    this.add([bg, this.hpFill, heart, title, this.hpText, waveTitle, this.waveText]);
    scene.add.existing(this);
  }

  refresh(session: GameSession): void {
    this.waveText.setText(String(session.wave));
    if (session.hp === this.drawnHp) return;
    this.drawnHp = session.hp;
    const ratio = session.hp / BALANCE.kingdomMaxHp;
    this.hpText.setText(`${session.hp} / ${BALANCE.kingdomMaxHp}`);
    this.hpFill.clear();
    if (ratio <= 0) return;
    const w = Math.max(BAR.h, BAR.w * ratio);
    this.hpFill.fillStyle(ratio > 0.3 ? COLOR.green : COLOR.red).fillRoundedRect(BAR.x, BAR.y, w, BAR.h, 24);
    this.hpFill.fillStyle(0xffffff, 0.28).fillRoundedRect(BAR.x + 12, BAR.y + 7, w - 24, 12, 6);
  }
}
