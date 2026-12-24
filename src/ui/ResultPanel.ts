import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { Button } from './Button';
import { COLOR, addText, drawPanel } from './theme';

const W = 860, H = 1080;

/** 승리·패배 결과 화면. 뒤쪽 조작을 막고 재도전만 받는다. */
export class ResultPanel extends Phaser.GameObjects.Container {
  private readonly shade: Phaser.GameObjects.Rectangle;
  readonly retryButton: Button;

  constructor(scene: Phaser.Scene, session: GameSession, onRetry: () => void) {
    super(scene, GAME_WIDTH / 2, 0);
    const won = session.phase === 'won';
    this.shade = scene.add.rectangle(0, 0, GAME_WIDTH * 2, 4000, 0x150f30, 0.72).setInteractive();
    const bg = scene.add.graphics();
    drawPanel(bg, -W / 2, -H / 2, W, H, 60, COLOR.panel, { gloss: 0 });
    drawPanel(bg, -330, -H / 2 - 66, 660, 156, 50, won ? COLOR.gold : 0x8a4a68, { depth: 14 });
    bg.fillStyle(won ? 0x8fd4ff : 0x5a4a72).fillRoundedRect(-W / 2 + 44, -H / 2 + 128, W - 88, 344, 34);

    const title = addText(scene, 0, -H / 2 + 8, won ? '승리!' : '패배', 100, '#ffffff', 14).setOrigin(0.5);
    const castle = scene.add.image(0, -H / 2 + 470, 'bg-castle').setOrigin(0.5, 1).setDisplaySize(495, 330);
    if (!won) castle.setTint(0x8a7a9c);
    const message = addText(scene, 0, 0, won ? '마왕을 물리치고 왕국을 지켰어요!' : '알렌의 레벨은 그대로 이어집니다', 42).setOrigin(0.5);
    this.add([this.shade, bg, title, castle, message]);

    const rows: [string, string][] = [
      ['도달 웨이브', `${session.wave} / ${BALANCE.finalWave}`],
      ['획득한 골드', session.earnedGold.toLocaleString('en-US')],
      ['처치한 몬스터', session.kills.toLocaleString('en-US')],
      ['기사 알렌', `Lv.${session.profile.level}`],
    ];
    rows.forEach(([label, value], i) => {
      const y = 74 + i * 74;
      bg.fillStyle(0x241c48).fillRoundedRect(-W / 2 + 44, y - 32, W - 88, 64, 22);
      this.add([
        addText(scene, -W / 2 + 80, y, label, 42, '#cfc6ff').setOrigin(0, 0.5),
        addText(scene, W / 2 - 80, y, value, 50, '#ffe27a').setOrigin(1, 0.5),
      ]);
    });

    this.retryButton = new Button(scene, 0, 432, { width: 560, height: 140, color: 0xffa91f, fontSize: 68, onClick: onRetry });
    this.retryButton.label.setText('재도전');
    this.add(this.retryButton);
    this.setDepth(200).setAlpha(0);
    scene.add.existing(this);
    scene.tweens.add({ targets: this, alpha: 1, duration: 260 });
  }

  layout(height: number): void {
    this.setY(height / 2 + 20);
  }
}
