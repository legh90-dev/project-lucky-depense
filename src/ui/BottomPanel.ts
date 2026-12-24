import Phaser from 'phaser';
import { BALANCE, BOARD_SIZE } from '../config/balance';
import { BOTTOM_PANEL_HEIGHT, GAME_WIDTH, SCREEN_MARGIN } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import { Button } from './Button';
import { COLOR, addText, bake, cssColor, drawPanel, shade } from './theme';

interface Handlers {
  onSummon: () => void;
  onMerge: () => void;
  onSell: () => void;
}

/** 하단: 선택한 영웅 정보(합성·판매), 보유 골드, 소환 버튼 */
export class BottomPanel extends Phaser.GameObjects.Container {
  private readonly hint: Phaser.GameObjects.Text;
  private readonly info: Phaser.GameObjects.Container;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly gradeText: Phaser.GameObjects.Text;
  private readonly statText: Phaser.GameObjects.Text;
  private readonly goldText: Phaser.GameObjects.Text;
  private readonly mergeButton: Button;
  private readonly sellButton: Button;
  private readonly summonButton: Button;
  private readonly countText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, handlers: Handlers) {
    super(scene, 0, 0);
    const bg = scene.add.image(0, -8, bake(scene, 'bottom-panel', 0, -8, GAME_WIDTH, BOTTOM_PANEL_HEIGHT + 16, (g) => {
      drawPanel(g, SCREEN_MARGIN, 0, GAME_WIDTH - SCREEN_MARGIN * 2, BOTTOM_PANEL_HEIGHT, 44, COLOR.panel, { gloss: 0 });
      g.fillStyle(COLOR.cream).fillRoundedRect(48, 20, GAME_WIDTH - 96, 156, 28);
      g.fillStyle(0x241c48).fillRoundedRect(48, 194, 350, 152, 28);
    })).setOrigin(0);

    this.hint = addText(scene, GAME_WIDTH / 2, 98, '', 40, '#6b5a70').setOrigin(0.5).setAlign('center');

    this.gradeText = addText(scene, 76, 26, '', 36);
    this.nameText = addText(scene, 76, 66, '', 46, '#3a2438');
    this.statText = addText(scene, 76, 122, '', 32, '#6b5a70');
    this.mergeButton = new Button(scene, 696, 98, { width: 232, height: 128, color: 0x9b5cf0, fontSize: 44, onClick: handlers.onMerge });
    this.sellButton = new Button(scene, 920, 98, { width: 184, height: 128, color: 0xe88a3c, fontSize: 40, onClick: handlers.onSell });
    this.info = scene.add.container(0, 0, [this.gradeText, this.nameText, this.statText, this.mergeButton, this.sellButton]);

    const coin = scene.add.image(116, 246, 'icon-coin').setDisplaySize(92, 92);
    this.goldText = addText(scene, 176, 246, '', 62, '#ffe27a').setOrigin(0, 0.5);
    const income = addText(scene, 223, 314, `초당 +${BALANCE.goldPerSecond} 골드`, 34, '#cfc6ff').setOrigin(0.5);

    this.summonButton = new Button(scene, 726, 270, { width: 608, height: 150, color: 0xffa91f, fontSize: 70, onClick: handlers.onSummon });
    this.summonButton.label.setText('영웅 소환').setX(26).setY(-32);
    const crystal = scene.add.image(-222, -6, 'icon-summon').setDisplaySize(112, 112);
    const costCoin = scene.add.image(-24, 40, 'icon-coin').setDisplaySize(50, 50);
    const costText = addText(scene, 10, 40, String(BALANCE.summonCost), 46, '#ffffff', 8).setOrigin(0, 0.5);
    this.countText = addText(scene, 278, 42, '', 36, '#fff4dc', 7).setOrigin(1, 0.5);
    this.summonButton.add([crystal, costCoin, costText, this.countText]);

    this.add([bg, this.hint, this.info, coin, this.goldText, income, this.summonButton]);
    scene.add.existing(this);
  }

  refresh(session: GameSession, selected: number | null): void {
    this.goldText.setText(formatGold(session.gold));
    this.summonButton.setEnabledLook(session.canSummon);
    this.countText.setText(`${session.heroCount}/${BOARD_SIZE}`);

    const hero = selected === null ? null : session.board[selected] ?? null;
    this.info.setVisible(!!hero);
    this.hint.setVisible(!hero);
    if (!hero) {
      this.hint.setText(hintFor(session));
      return;
    }
    const grade = GRADES[hero.grade];
    const bonus = session.aura.attackBonus;
    this.gradeText.setText(`${grade.label} · ${hero.role}`).setColor(cssColor(shade(grade.color, 0.72)));
    this.nameText.setText(hero.name);
    this.statText.setText(`공격 ${hero.attack}${hero.strikes ? `×${hero.strikes.count}` : ''}${bonus ? `(+${Math.round(bonus * 100)}%)` : ''}  속도 ${hero.attacksPerSecond.toFixed(1)}  사거리 ${(hero.range / 100).toFixed(1)}`);
    this.mergeButton.setEnabledLook(session.canMerge(selected!));
    this.mergeButton.label.setText(
      grade.next ? `합성\n${Math.min(session.countOf(hero.id), BALANCE.mergeCount)} / ${BALANCE.mergeCount}` : '최고\n등급',
    );
    this.sellButton.label.setText(`판매\n+${grade.sellPrice}`);
  }
}

function hintFor(session: GameSession): string {
  if (session.heroCount === 0) return '소환 버튼을 눌러 영웅을 불러오세요';
  if (session.board.some((_, slot) => session.canMerge(slot))) return '"합성!" 표시가 뜬 영웅을 눌러보세요';
  if (session.isBoardFull) return '자리가 가득 찼어요\n영웅을 눌러 판매할 수 있어요';
  return '같은 영웅 3명을 모으면\n상위 등급으로 합성할 수 있어요';
}

const formatGold = (gold: number): string =>
  gold < 100_000 ? gold.toLocaleString('en-US') : `${(Math.floor(gold / 1000) / 10).toFixed(1)}만`;
