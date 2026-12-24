import Phaser from 'phaser';
import { GAME_WIDTH, computeLayout } from '../config/layout';
import { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import { BOARD_HEIGHT, BOARD_WIDTH, BoardView } from '../ui/BoardView';
import { BottomPanel } from '../ui/BottomPanel';
import { Toast } from '../ui/Toast';
import { TopBar } from '../ui/TopBar';

/** 입력을 GameSession 에 전달하고 결과를 화면에 반영하는 메인 화면 */
export class GameScene extends Phaser.Scene {
  session!: GameSession;
  private selected: number | null = null;
  private background!: Phaser.GameObjects.Image;
  private castle!: Phaser.GameObjects.Image;
  private topBar!: TopBar;
  private board!: BoardView;
  private bottomPanel!: BottomPanel;
  private toast!: Toast;

  constructor() {
    super('Game');
  }

  create(): void {
    this.session = new GameSession();
    this.selected = null;
    this.background = this.add.image(0, 0, 'bg-field').setOrigin(0);
    this.castle = this.add.image(GAME_WIDTH / 2, 0, 'bg-castle').setOrigin(0.5, 1);
    this.board = new BoardView(this, (slot) => this.selectSlot(slot));
    this.topBar = new TopBar(this);
    this.bottomPanel = new BottomPanel(this, {
      onSummon: () => this.summon(),
      onMerge: () => this.merge(),
      onSell: () => this.sell(),
    });
    this.toast = new Toast(this);

    const unsubscribe = this.session.onChange(() => this.refresh());
    this.scale.on('resize', this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe();
      this.scale.off('resize', this.layout, this);
    });
    this.layout();
    this.refresh();
  }

  override update(_time: number, deltaMs: number): void {
    this.session.tick(deltaMs / 1000);
  }

  private layout(): void {
    const l = computeLayout(this.scale.height, BOARD_WIDTH, BOARD_HEIGHT);
    this.background.setY(l.backgroundY);
    this.castle.setY(l.castle.bottom).setScale(l.castle.height / this.castle.height);
    this.topBar.setY(l.topBarY);
    this.board.setScale(l.board.scale).setPosition((GAME_WIDTH - BOARD_WIDTH * l.board.scale) / 2, l.board.top);
    this.bottomPanel.setY(l.bottomPanelY);
    this.toast.setBaseY(l.board.top - 30);
  }

  private refresh(): void {
    this.topBar.refresh(this.session);
    this.board.refresh(this.session, this.selected);
    this.bottomPanel.refresh(this.session, this.selected);
  }

  private selectSlot(slot: number): void {
    this.selected = this.session.board[slot] && this.selected !== slot ? slot : null;
    this.refresh();
  }

  private summon(): void {
    const result = this.session.summon();
    if (!result.ok) {
      this.toast.show(result.reason === 'no-gold' ? '골드가 부족해요' : '자리가 없어요. 합성하거나 판매하세요');
      return;
    }
    this.board.playSummon(result.slot);
    const { grade, name } = result.hero;
    if (grade === 'epic' || grade === 'legendary') this.toast.show(`${GRADES[grade].label} 등급! ${name}`, '#ffe27a');
  }

  private merge(): void {
    if (this.selected === null) return;
    const source = this.session.board[this.selected];
    const result = this.session.merge(this.selected);
    if (!result.ok) {
      this.toast.show(result.reason === 'max-grade' ? '이미 최고 등급이에요' : '같은 영웅 3명이 필요해요');
      return;
    }
    this.board.playMerge(result.consumed, source!, result.slot);
    this.toast.show(`합성 성공! ${GRADES[result.hero.grade].label} ${result.hero.name}`, '#ffe27a');
  }

  private sell(): void {
    if (this.selected === null) return;
    const slot = this.selected;
    this.selected = null;
    const result = this.session.sell(slot);
    if (result.ok) this.board.playSell(slot, result.gold);
  }
}
