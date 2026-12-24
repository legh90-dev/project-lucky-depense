import Phaser from 'phaser';
import { BALANCE, BOARD_SIZE } from '../config/balance';
import { BOTTOM_PANEL_HEIGHT, GAME_WIDTH, SCREEN_MARGIN } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { SKILLS } from '../data/skills';
import { Button } from './Button';
import { SKILL_W, SkillButton } from './SkillButton';
import { COLOR, addText, bake, drawPanel } from './theme';

interface Handlers {
  onSummon: () => void;
  onSkill: (index: number) => void;
}

const BAR = { x: 66, w: 300, hpY: 90, xpY: 142 };

/** 하단: 기사 상태(레벨·HP·경험치)와 스킬 버튼, 보유 골드, 소환 버튼 */
export class BottomPanel extends Phaser.GameObjects.Container {
  readonly summonButton: Button;
  readonly skillButtons: SkillButton[];
  private readonly hint: Phaser.GameObjects.Text;
  private readonly goldText: Phaser.GameObjects.Text;
  private readonly countText: Phaser.GameObjects.Text;
  private readonly incomeText: Phaser.GameObjects.Text;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly bars: Phaser.GameObjects.Graphics;
  private drawnKey = '';

  constructor(scene: Phaser.Scene, handlers: Handlers) {
    super(scene, 0, 0);
    const bg = scene.add.image(0, -8, bake(scene, 'bottom-panel', 0, -8, GAME_WIDTH, BOTTOM_PANEL_HEIGHT + 16, (g) => {
      drawPanel(g, SCREEN_MARGIN, 0, GAME_WIDTH - SCREEN_MARGIN * 2, BOTTOM_PANEL_HEIGHT, 44, COLOR.panel, { gloss: 0 });
      g.fillStyle(0x241c48).fillRoundedRect(48, 18, 336, 164, 28).fillRoundedRect(48, 198, 336, 152, 28);
      g.fillStyle(COLOR.ink).fillRoundedRect(BAR.x - 4, BAR.hpY - 4, BAR.w + 8, 44, 18).fillRoundedRect(BAR.x - 4, BAR.xpY - 4, BAR.w + 8, 28, 13);
    })).setOrigin(0);
    // 패널을 눌러도 뒤쪽 전장으로 입력이 가지 않게 한다
    bg.setInteractive();
    this.hint = addText(scene, GAME_WIDTH / 2, -34, '', 34, '#ffffff', 8).setOrigin(0.5);
    this.bars = scene.add.graphics();
    this.levelText = addText(scene, BAR.x, 26, '', 40, '#ffe27a');
    this.hpText = addText(scene, BAR.x + BAR.w / 2, BAR.hpY + 18, '', 28, '#ffffff', 6).setOrigin(0.5);

    this.skillButtons = SKILLS.map((skill, i) => new SkillButton(scene, 501 + i * (SKILL_W + 26), 98, skill, () => handlers.onSkill(i)));

    const coin = scene.add.image(108, 250, 'icon-coin').setDisplaySize(84, 84);
    this.goldText = addText(scene, 164, 250, '', 58, '#ffe27a').setOrigin(0, 0.5);
    this.incomeText = addText(scene, 216, 316, '', 32, '#cfc6ff').setOrigin(0.5);

    this.summonButton = new Button(scene, 718, 274, { width: 624, height: 146, color: 0xffa91f, fontSize: 66, onClick: handlers.onSummon });
    this.summonButton.label.setText('영웅 소환').setX(26).setY(-32);
    const crystal = scene.add.image(-228, -6, 'icon-summon').setDisplaySize(108, 108);
    const costCoin = scene.add.image(-24, 38, 'icon-coin').setDisplaySize(48, 48);
    const costText = addText(scene, 10, 38, String(BALANCE.summonCost), 44, '#ffffff', 8).setOrigin(0, 0.5);
    this.countText = addText(scene, 284, 40, '', 36, '#fff4dc', 7).setOrigin(1, 0.5);
    this.summonButton.add([crystal, costCoin, costText, this.countText]);

    this.add([bg, this.hint, this.bars, this.levelText, this.hpText, ...this.skillButtons, coin, this.goldText, this.incomeText, this.summonButton]);
    scene.add.existing(this);
  }

  refresh(session: GameSession, selected: number | null): void {
    this.goldText.setText(formatGold(session.gold));
    this.incomeText.setText(`초당 +${+(BALANCE.goldPerSecond * (1 + session.modifiers.goldGain)).toFixed(1)} 골드`);
    this.summonButton.setEnabledLook(session.canSummon);
    this.countText.setText(`${session.heroCount}/${BOARD_SIZE}`);
    this.hint.setText(session.phase === 'prepare' && selected === null ? hintFor(session) : '');
  }

  /** 매 프레임 바뀌는 값: 기사 HP, 경험치, 스킬 쿨타임 */
  update(session: GameSession): void {
    const { knight, profile } = session;
    SKILLS.forEach((skill, i) => this.skillButtons[i]!.refresh(
      profile.level, knight.cooldowns[i]!, knight.isDown, skill.kind === 'shield' ? knight.shieldSeconds / skill.seconds : 0));
    const hp = Math.ceil(knight.hp), status = knight.isDown ? `부활까지 ${Math.ceil(knight.downSeconds)}초` : `${hp} / ${knight.stats.maxHp}`;
    const hpWidth = Math.round((BAR.w * knight.hp) / knight.stats.maxHp), xpWidth = Math.round(BAR.w * profile.xpRatio);
    const key = `${status}|${hpWidth}|${xpWidth}|${profile.level}`;
    if (key === this.drawnKey) return;
    this.drawnKey = key;
    this.hpText.setText(status);
    this.levelText.setText(`Lv.${profile.level} 알렌`);
    this.bars.clear();
    if (hpWidth > 0 && !knight.isDown) this.bars.fillStyle(hpWidth > BAR.w * 0.35 ? COLOR.green : COLOR.red).fillRoundedRect(BAR.x, BAR.hpY, Math.max(30, hpWidth), 36, 15);
    if (xpWidth > 0) this.bars.fillStyle(0x4fc3ff).fillRoundedRect(BAR.x, BAR.xpY, Math.max(20, xpWidth), 20, 10);
  }
}

function hintFor(session: GameSession): string {
  if (session.heroCount === 0) return '전장을 끌어 알렌을 움직이고, 영웅을 소환하세요';
  if (session.board.some((_, slot) => session.canMerge(slot))) return '"합성!" 표시가 뜬 영웅을 눌러보세요';
  if (session.isBoardFull) return '자리가 가득 찼어요. 영웅을 눌러 판매할 수 있어요';
  return '';
}

const formatGold = (gold: number): string =>
  gold < 100_000 ? gold.toLocaleString('en-US') : `${(Math.floor(gold / 1000) / 10).toFixed(1)}만`;
