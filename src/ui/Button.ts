import Phaser from 'phaser';
import { COLOR, addText, bake, drawPanel } from './theme';

export interface ButtonOptions {
  width: number;
  height: number;
  color: number;
  fontSize: number;
  onClick: () => void;
}

/** 좌상단이 아닌 중심 기준으로 배치되는 버튼. 비활성 상태에서 누르면 onClick 쪽에서 이유를 안내한다. */
export class Button extends Phaser.GameObjects.Container {
  readonly label: Phaser.GameObjects.Text;
  private readonly face: Phaser.GameObjects.Image;
  private active_ = true;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly options: ButtonOptions) {
    super(scene, x, y);
    this.face = scene.add.image(0, 0, '__DEFAULT');
    this.label = addText(scene, 0, -5, '', options.fontSize, '#ffffff', 8).setOrigin(0.5).setAlign('center');
    this.add([this.face, this.label]);
    this.setSize(options.width, options.height);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => this.pressTo(0.94));
    this.on('pointerout', () => this.pressTo(1));
    this.on('pointerup', () => {
      this.pressTo(1);
      options.onClick();
    });
    this.redraw();
    scene.add.existing(this);
  }

  setEnabledLook(enabled: boolean): this {
    if (enabled !== this.active_) {
      this.active_ = enabled;
      this.redraw();
    }
    return this;
  }

  private redraw(): void {
    const { width: w, height: h } = this.options;
    const color = this.active_ ? this.options.color : COLOR.disabled;
    this.face.setTexture(bake(this.scene, `button-${w}-${h}-${color}`, -8, -8, w + 16, h + 16, (g) =>
      drawPanel(g, 0, 0, w, h, Math.min(34, h / 3), color, { depth: 14, gloss: 0.2 })));
  }

  private pressTo(scale: number): void {
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({ targets: this, scale, duration: 70 });
  }
}
