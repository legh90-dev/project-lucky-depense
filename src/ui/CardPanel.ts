import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/layout';
import type { RunState } from '../core/RunState';
import { CARD_GROUPS, cardValue, type CardDef } from '../data/cards';
import { Button } from './Button';
import { COLOR, addText, bake, cssColor, drawPanel, shade } from './theme';

const W = 324, H = 690, GAP = 18;
/** 전투 중 누르던 손가락에 실수로 선택되지 않도록 잠깐 입력을 받지 않는다 */
const GUARD_MS = 450;

/** 웨이브가 끝나면 나오는 강화 카드 3장. 하나를 고르면 사라진다. */
export class CardPanel extends Phaser.GameObjects.Container {
  readonly buttons: Button[] = [];
  private readonly openedAt: number;
  private chosen = false;

  constructor(scene: Phaser.Scene, run: RunState, clearedWave: number, private readonly onChoose: (index: number) => void) {
    super(scene, GAME_WIDTH / 2, 0);
    this.openedAt = scene.time.now;
    const shadow = scene.add.rectangle(0, 0, GAME_WIDTH * 2, 5200, 0x150f30, 0.66).setInteractive();
    const title = addText(scene, 0, -H / 2 - 128, `웨이브 ${clearedWave} 클리어!`, 72, '#ffe27a', 13).setOrigin(0.5);
    const sub = addText(scene, 0, -H / 2 - 56, '강화 카드를 하나 고르세요', 42, '#ffffff', 8).setOrigin(0.5);
    this.add([shadow, title, sub]);
    const { offers } = run;
    offers.forEach((card, i) => {
      const view = this.createCard(card, run.stackOf(card.id), i);
      view.setPosition((i - (offers.length - 1) / 2) * (W + GAP), 60).setAlpha(0);
      this.add(view);
      scene.tweens.add({ targets: view, y: 0, alpha: 1, delay: 90 * i, duration: 260, ease: 'Back.easeOut' });
    });
    this.setDepth(150);
    scene.add.existing(this);
  }

  layout(height: number): void {
    this.setY(height / 2 + 50);
  }

  private createCard(card: CardDef, stack: number, index: number): Phaser.GameObjects.Container {
    const { scene } = this, { label, color } = CARD_GROUPS[card.group];
    const top = -H / 2, pick = () => this.pick(index);
    const bg = scene.add.image(0, 0, bake(scene, `card-${card.group}`, -10, -10, W + 20, H + 20, (g) => {
      drawPanel(g, 0, 0, W, H, 40, color, { depth: 14, gloss: 0 });
      g.fillStyle(COLOR.cream).fillRoundedRect(16, 82, W - 32, H - 112, 28);
      g.fillStyle(shade(color, 0.8)).fillCircle(W / 2, 186, 84);
      g.fillStyle(0xffffff, 0.22).fillCircle(W / 2, 186, 74);
    })).setInteractive({ useHandCursor: true }).on('pointerup', pick);
    const group = addText(scene, 0, top + 42, label, 40, '#ffffff', 7).setOrigin(0.5);
    const icon = scene.add.image(0, top + 186, 'icons', card.icon).setDisplaySize(138, 138);
    const name = addText(scene, 0, top + 304, card.name, 42, '#3a2438').setOrigin(0.5);
    const value = addText(scene, 0, top + 368, cardValue(card), 66, cssColor(shade(color, 0.82))).setOrigin(0.5);
    const text = addText(scene, 0, top + 446, card.description, 30, '#6b5a70').setOrigin(0.5).setAlign('center').setWordWrapWidth(W - 60).setLineSpacing(2);
    const stacks = addText(scene, 0, top + 514, `보유 ${stack} / ${card.maxStacks}`, 30, stack ? '#a8552e' : '#a393a6').setOrigin(0.5);
    const button = new Button(scene, 0, top + 598, { width: W - 64, height: 108, color: 0xffa91f, fontSize: 52, onClick: pick });
    button.label.setText('선택');
    this.buttons.push(button);
    return scene.add.container(0, 0, [bg, group, icon, name, value, text, stacks, button]);
  }

  private pick(index: number): void {
    if (this.chosen || this.scene.time.now - this.openedAt < GUARD_MS) return;
    this.chosen = true;
    this.onChoose(index);
    this.scene.tweens.add({ targets: this, alpha: 0, duration: 160, onComplete: () => this.destroy() });
  }
}
