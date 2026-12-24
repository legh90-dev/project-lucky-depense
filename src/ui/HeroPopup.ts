import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import type { Point } from '../config/battlefield';
import { GAME_WIDTH, SCREEN_MARGIN } from '../config/layout';
import type { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import { Button } from './Button';
import { COLOR, addText, bake, cssColor, drawPanel, shade } from './theme';

const W = 720, H = 172;

/** 선택한 지원 영웅의 정보와 합성·판매 버튼. 영웅 바로 옆에 뜬다. */
export class HeroPopup extends Phaser.GameObjects.Container {
  readonly mergeButton: Button;
  readonly sellButton: Button;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly gradeText: Phaser.GameObjects.Text;
  private readonly statText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, handlers: { onMerge: () => void; onSell: () => void }) {
    super(scene, 0, 0);
    // 팝업의 빈 곳을 눌러도 아래의 전장으로 입력이 새지 않게 한다
    const bg = scene.add.image(0, 0, bake(scene, 'hero-popup', -8, -8, W + 16, H + 16, (g) => drawPanel(g, 0, 0, W, H, 34, COLOR.cream, { gloss: 0 }))).setInteractive();
    const left = -W / 2 + 28;
    this.gradeText = addText(scene, left, -76, '', 34);
    this.nameText = addText(scene, left, -38, '', 42, '#3a2438');
    this.statText = addText(scene, left, 12, '', 28, '#6b5a70').setLineSpacing(-4);
    this.mergeButton = new Button(scene, 98, -4, { width: 196, height: 128, color: 0x9b5cf0, fontSize: 42, onClick: handlers.onMerge });
    this.sellButton = new Button(scene, 282, -4, { width: 132, height: 128, color: 0xe88a3c, fontSize: 36, onClick: handlers.onSell });
    this.add([bg, this.gradeText, this.nameText, this.statText, this.mergeButton, this.sellButton]);
    this.setVisible(false);
    scene.add.existing(this);
  }

  /** foot: 영웅 발끝의 화면 좌표, tall: 영웅 키 */
  refresh(session: GameSession, slot: number | null, foot: Point | null, tall: number): void {
    const hero = slot === null ? null : session.board[slot] ?? null;
    this.setVisible(!!hero && !!foot);
    if (!hero || !foot) return;
    // 맨 윗줄은 아래에, 나머지는 머리 위에 띄워 자기 자신을 가리지 않는다
    const below = slot! < BALANCE.boardCols;
    const x = Phaser.Math.Clamp(foot.x, SCREEN_MARGIN + W / 2, GAME_WIDTH - SCREEN_MARGIN - W / 2);
    this.setPosition(x, below ? foot.y + 48 + H / 2 : foot.y - tall - H / 2);
    const grade = GRADES[hero.grade], { allAttack, allAttackSpeed } = session.modifiers, bonus = session.aura.attackBonus + allAttack;
    this.gradeText.setText(`${grade.label} · ${hero.role}`).setColor(cssColor(shade(grade.color, 0.72)));
    this.nameText.setText(hero.name);
    this.statText.setText(`공격 ${hero.attack}${hero.strikes ? `×${hero.strikes.count}` : ''}${bonus ? ` (+${Math.round(bonus * 100)}%)` : ''}  체력 ${session.supportMaxHp(hero)}\n속도 ${(hero.attacksPerSecond * (1 + allAttackSpeed)).toFixed(1)}  사거리 ${(hero.range / 100).toFixed(1)}`);
    this.mergeButton.setEnabledLook(session.canMerge(slot!));
    this.mergeButton.label.setText(grade.next ? `합성\n${Math.min(session.countOf(hero.id), BALANCE.mergeCount)} / ${BALANCE.mergeCount}` : '최고\n등급');
    this.sellButton.label.setText(`판매\n+${grade.sellPrice}`);
  }
}
