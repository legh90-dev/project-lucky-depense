import Phaser from 'phaser';
import { GAME_WIDTH, computeLayout } from '../config/layout';
import type { BattleEvent } from '../core/Battle';
import { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import { BattleView } from '../ui/BattleView';
import { BOARD_HEIGHT, BOARD_WIDTH, BoardView } from '../ui/BoardView';
import { BottomPanel } from '../ui/BottomPanel';
import { EffectsView } from '../ui/EffectsView';
import { ResultPanel } from '../ui/ResultPanel';
import { StatusBar } from '../ui/StatusBar';
import { Toast } from '../ui/Toast';
import { TopBar } from '../ui/TopBar';

/** 입력을 GameSession 에 전달하고 결과를 화면에 반영하는 메인 화면 */
export class GameScene extends Phaser.Scene {
  session!: GameSession;
  private selected: number | null = null;
  private background!: Phaser.GameObjects.Image;
  private battle!: BattleView;
  private effects!: EffectsView;
  private statusBar!: StatusBar;
  private result: ResultPanel | null = null;
  /** 배속은 재도전 후에도 유지한다 */
  private speed = 1;
  private bannerY = 0;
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
    this.result = null;
    this.background = this.add.image(0, 0, 'bg-field').setOrigin(0);
    this.battle = new BattleView(this);
    this.board = new BoardView(this, (slot) => this.selectSlot(slot));
    this.topBar = new TopBar(this);
    this.statusBar = new StatusBar(this, () => this.toggleSpeed());
    this.statusBar.setSpeed(this.speed);
    this.bottomPanel = new BottomPanel(this, {
      onSummon: () => this.summon(),
      onMerge: () => this.merge(),
      onSell: () => this.sell(),
    });
    this.effects = new EffectsView(this);
    this.toast = new Toast(this);

    const unsubscribers = [
      this.session.onChange(() => this.refresh()),
      this.session.onBattleEvent((event) => this.playEvent(event)),
    ];
    this.scale.on('resize', this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const off of unsubscribers) off();
      this.scale.off('resize', this.layout, this);
    });
    this.layout();
    this.refresh();
  }

  override update(_time: number, deltaMs: number): void {
    // 화면이 잠시 멈췄다 돌아와도 전투가 한꺼번에 진행되지 않도록 한 프레임의 길이를 제한한다
    this.session.tick((Math.min(deltaMs, 100) / 1000) * this.speed);
    this.battle.sync(this.session.monsters, this.time.now);
    this.statusBar.refresh(this.session);
  }

  private layout(): void {
    const l = computeLayout(this.scale.height, BOARD_WIDTH, BOARD_HEIGHT);
    this.background.setY(l.backgroundY);
    this.topBar.setY(l.topBarY);
    this.statusBar.setY(l.statusY);
    this.battle.layout(l.field.top, l.field.height);
    this.board.setScale(l.board.scale).setPosition((GAME_WIDTH - BOARD_WIDTH * l.board.scale) / 2, l.board.top);
    this.bottomPanel.setY(l.bottomPanelY);
    this.toast.setBaseY(l.board.top + 20);
    this.bannerY = l.field.top + l.field.height * 0.45;
    this.result?.layout(this.scale.height);
    this.showSelectedRange();
  }

  private toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.statusBar.setSpeed(this.speed);
  }

  private showSelectedRange(): void {
    this.battle.showRange(this.selected === null ? null : this.session.board[this.selected] ?? null, this.selected ?? 0);
  }

  /** 전투 알림을 화면 연출로 바꾼다 */
  private playEvent(e: BattleEvent): void {
    switch (e.type) {
      case 'attack': {
        const from = this.board.heroScreenPoint(e.slot);
        const to = this.battle.toScreen(e.target);
        this.board.playAttack(e.slot, to.x > from.x);
        if (e.travel > 0) {
          this.effects.projectile(e.style, from, to, (e.travel * 1000) / this.speed, () => this.battle.screenPointOf(e.targetUid));
        }
        break;
      }
      case 'impact':
        this.effects.impact(e.style, this.battle.toScreen(e.at), this.battle.radius(e.radius));
        break;
      case 'hit':
        this.battle.flash(e.uid, this.time.now);
        this.effects.damageNumber(this.battle.screenPointOf(e.uid) ?? this.battle.toScreen(e.at), e.damage, e.crit);
        break;
      case 'kill':
        this.effects.monsterDeath(e.monster, this.battle.toScreen(e.monster), e.gold);
        if (e.monster.def.boss) this.effects.showBanner('보스 처치!', `특별 보상 +${e.gold} 골드`, this.bannerY, '#ffe27a', 1300);
        break;
      case 'leak':
        this.effects.leak(this.battle.toScreen(e.monster));
        this.topBar.playDamage(e.damage);
        break;
      case 'boss':
        this.effects.bossWarning(e.monster.def.name, this.bannerY);
        break;
      case 'waveStart':
        this.effects.showBanner(`웨이브 ${e.wave}`, e.boss ? '보스가 다가오고 있어요' : '몬스터가 몰려옵니다', this.bannerY);
        break;
      case 'waveClear':
        this.effects.showBanner(`웨이브 ${e.wave} 클리어`, `보상 +${e.gold} 골드`, this.bannerY, '#9df0a8', 1200);
        break;
      case 'end':
        this.selected = null;
        this.time.delayedCall(900, () => this.showResult());
        break;
    }
  }

  private showResult(): void {
    this.result = new ResultPanel(this, this.session, () => this.scene.restart());
    this.result.layout(this.scale.height);
  }

  private refresh(): void {
    this.topBar.refresh(this.session);
    this.board.refresh(this.session, this.selected);
    this.bottomPanel.refresh(this.session, this.selected);
    this.showSelectedRange();
  }

  private selectSlot(slot: number): void {
    this.selected = this.session.board[slot] && this.selected !== slot ? slot : null;
    this.refresh();
  }

  private summon(): void {
    const result = this.session.summon();
    if (!result.ok) {
      if (result.reason === 'ended') return;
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
      if (result.reason === 'ended') return;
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
