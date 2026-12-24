import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/layout';
import { addText } from './theme';

/** 화면 가운데에 잠깐 나타나는 안내 문구 */
export class Toast extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;
  private baseY = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, GAME_WIDTH / 2, 0);
    this.bg = scene.add.graphics();
    this.text = addText(scene, 0, 0, '', 46).setOrigin(0.5);
    this.add([this.bg, this.text]);
    this.setAlpha(0).setDepth(100);
    scene.add.existing(this);
  }

  setBaseY(y: number): void {
    this.baseY = y;
    this.y = y;
  }

  show(message: string, color = '#ffffff'): void {
    this.text.setText(message).setColor(color);
    const w = this.text.width + 88, h = 96;
    this.bg.clear().fillStyle(0x241c48, 0.94).fillRoundedRect(-w / 2, -h / 2, w, h, 48);
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1).setY(this.baseY + 20);
    this.scene.tweens.add({ targets: this, y: this.baseY, duration: 140, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: this, alpha: 0, delay: 1300, duration: 250 });
  }
}
