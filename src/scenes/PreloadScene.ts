import Phaser from 'phaser';
import { IMAGE_ASSETS, SHEET_ASSETS } from '../config/assets';
import { GAME_WIDTH } from '../config/layout';
import { COLOR, addText } from '../ui/theme';

/** 폰트와 이미지를 불러오고 진행률을 표시한다. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    const y = this.scale.height / 2;
    const label = addText(this, GAME_WIDTH / 2, y - 70, '왕국으로 가는 중…', 52).setOrigin(0.5);
    const bar = this.add.graphics();
    const failed: string[] = [];
    this.load.on('progress', (value: number) => {
      bar.clear().fillStyle(0x1a1438).fillRoundedRect(190, y, 700, 44, 22);
      if (value > 0.07) bar.fillStyle(COLOR.gold).fillRoundedRect(190, y, 700 * value, 44, 22);
    });
    this.load.on('loaderror', (file: Phaser.Loader.File) => failed.push(file.key));
    this.load.once('complete', () => {
      if (failed.length === 0) return void this.scene.start('Game');
      console.error('에셋을 불러오지 못했습니다:', failed);
      label.setText('이미지를 불러오지 못했어요\n화면을 누르면 다시 시도합니다').setAlign('center');
      this.input.once('pointerup', () => window.location.reload());
    });

    for (const { key, path, svgSize } of IMAGE_ASSETS) {
      if (path.endsWith('.svg')) this.load.svg(key, path, svgSize);
      else this.load.image(key, path);
    }
    for (const { key, path, frame } of SHEET_ASSETS) this.load.spritesheet(key, path, frame);
  }
}
