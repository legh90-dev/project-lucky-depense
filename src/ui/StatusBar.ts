import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { GAME_WIDTH, SCREEN_MARGIN } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { isBossWave } from '../data/waves';
import { Button } from './Button';
import { COLOR, addText } from './theme';

const WIDTH = 846;

/** 전장 위의 한 줄: 준비 시간 / 남은 적 / 보스 체력, 그리고 배속 버튼 */
export class StatusBar extends Phaser.GameObjects.Container {
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;
  private readonly speedButton: Button;
  private drawnKey = '';

  constructor(scene: Phaser.Scene, onToggleSpeed: () => void) {
    super(scene, 0, 0);
    this.bar = scene.add.graphics();
    this.text = addText(scene, SCREEN_MARGIN + WIDTH / 2, 38, '', 38, '#ffffff', 7).setOrigin(0.5);
    this.speedButton = new Button(scene, GAME_WIDTH - SCREEN_MARGIN - 86, 40, {
      width: 160, height: 84, color: 0x4b86e4, fontSize: 40, onClick: onToggleSpeed,
    });
    this.add([this.bar, this.text, this.speedButton]);
    scene.add.existing(this);
  }

  setSpeed(speed: number): void {
    this.speedButton.label.setText(`${speed}배속`);
  }

  refresh(session: GameSession): void {
    const boss = session.monsters.find((m) => m.def.boss);
    let text: string, ratio = 0, color: number = COLOR.panelEdge;
    if (boss) {
      ratio = Math.max(0, boss.hp / boss.maxHp);
      color = COLOR.red;
      const cast = boss.boss?.cast;
      const state = !cast ? '' : cast.phase === 'windup' ? ` · ${cast.pattern.name}!` : ` · 빈틈! 피해 +${Math.round(BALANCE.openingBonus * 100)}%`;
      text = `${boss.def.name}  ${Math.ceil(ratio * 100)}%${state}`;
    } else if (session.phase === 'prepare') {
      const next = isBossWave(session.wave) ? '보스 웨이브' : `웨이브 ${session.wave}`;
      text = `${next} 시작까지 ${Math.ceil(session.prepareLeft)}초`;
    } else if (session.phase === 'choose') {
      text = '강화 카드를 고르세요';
    } else {
      text = `남은 적 ${session.enemiesLeft}`;
    }
    const key = `${text}|${Math.round(ratio * 200)}`;
    if (key === this.drawnKey) return;
    this.drawnKey = key;
    this.text.setText(text);
    this.bar.clear();
    this.bar.fillStyle(COLOR.ink).fillRoundedRect(SCREEN_MARGIN, 4, WIDTH, 68, 26);
    this.bar.fillStyle(0x241c48).fillRoundedRect(SCREEN_MARGIN + 6, 10, WIDTH - 12, 56, 21);
    if (ratio > 0) this.bar.fillStyle(color).fillRoundedRect(SCREEN_MARGIN + 6, 10, Math.max(42, (WIDTH - 12) * ratio), 56, 21);
  }
}
