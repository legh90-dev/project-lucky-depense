import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH, SCREEN_MARGIN, TOP_BAR_HEIGHT } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { COLOR, addText, bake, drawPanel } from './theme';

const BAR = { x: 176, y: 82, w: 486, h: 48 };

/** 상단: 왕국 HP 와 현재 웨이브 */
export class TopBar extends Phaser.GameObjects.Container {
  private readonly hpFill: Phaser.GameObjects.Graphics;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly waveText: Phaser.GameObjects.Text;
  private readonly heart: Phaser.GameObjects.Image;
  private drawnHp = -1;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    const bg = scene.add.image(0, -8, bake(scene, 'topbar', 0, -8, GAME_WIDTH, TOP_BAR_HEIGHT + 16, (g) => {
      drawPanel(g, SCREEN_MARGIN, 0, 672, TOP_BAR_HEIGHT, 36, COLOR.panel);
      drawPanel(g, 728, 0, GAME_WIDTH - SCREEN_MARGIN - 728, TOP_BAR_HEIGHT, 36, COLOR.gold);
      g.fillStyle(COLOR.ink).fillRoundedRect(BAR.x - 5, BAR.y - 5, BAR.w + 10, BAR.h + 10, 28);
      g.fillStyle(0x241c48).fillRoundedRect(BAR.x, BAR.y, BAR.w, BAR.h, 24);
    })).setOrigin(0);

    this.hpFill = scene.add.graphics();
    this.heart = scene.add.image(102, 74, 'icon-heart').setDisplaySize(108, 108);
    const title = addText(scene, BAR.x, 14, '왕국 HP', 42);
    this.hpText = addText(scene, BAR.x + BAR.w / 2, BAR.y + BAR.h / 2, '', 38, '#ffffff', 7).setOrigin(0.5);
    const waveTitle = addText(scene, 892, 40, '웨이브', 40, '#7a3f0c').setOrigin(0.5);
    this.waveText = addText(scene, 892, 98, '', 68, '#ffffff', 10).setOrigin(0.5);

    this.add([bg, this.hpFill, this.heart, title, this.hpText, waveTitle, this.waveText]);
    scene.add.existing(this);
  }

  /** 왕국이 피해를 입었을 때의 연출 */
  playDamage(amount: number): void {
    const text = addText(this.scene, BAR.x + BAR.w - 10, 42, `-${amount}`, 58, '#ff8a94', 9).setOrigin(1, 0.5);
    this.add(text);
    this.scene.tweens.add({ targets: text, y: 4, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Quad.easeIn', onComplete: () => text.destroy() });
    this.scene.tweens.killTweensOf(this.heart);
    this.heart.setDisplaySize(108, 108);
    this.scene.tweens.add({ targets: this.heart, scale: this.heart.scale * 1.35, duration: 90, yoyo: true, repeat: 1 });
  }

  refresh(session: GameSession): void {
    this.waveText.setText(`${session.wave}/${BALANCE.finalWave}`);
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
