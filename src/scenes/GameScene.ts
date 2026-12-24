import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { heroPoint } from '../config/battlefield';
import { computeLayout } from '../config/layout';
import type { BattleEvent } from '../core/Battle';
import { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import { BottomPanel } from '../ui/BottomPanel';
import { EffectsView } from '../ui/EffectsView';
import { HeroView } from '../ui/HeroView';
import { MapView } from '../ui/MapView';
import { MonsterView } from '../ui/MonsterView';
import { ResultPanel } from '../ui/ResultPanel';
import { StatusBar } from '../ui/StatusBar';
import { Toast } from '../ui/Toast';
import { TopBar } from '../ui/TopBar';

/** 입력을 GameSession 에 전달하고 결과를 화면에 반영하는 메인 화면 */
export class GameScene extends Phaser.Scene {
  session!: GameSession;
  private selected: number | null = null;
  private background!: Phaser.GameObjects.Image;
  private map!: MapView;
  private monsters!: MonsterView;
  private effects!: EffectsView;
  private statusBar!: StatusBar;
  private result: ResultPanel | null = null;
  /** 배속은 재도전 후에도 유지한다 */
  private speed = 1;
  private bannerY = 0;
  private topBar!: TopBar;
  private heroes!: HeroView;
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
    // 만드는 순서가 곧 그리는 순서다: 맵 → 캐릭터 → 체력바 → 이펙트 → 합성 표시 → UI
    this.map = new MapView(this);
    this.monsters = new MonsterView(this, this.map);
    this.effects = new EffectsView(this);
    this.heroes = new HeroView(this, this.map, (slot) => this.selectSlot(slot));
    this.topBar = new TopBar(this);
    this.statusBar = new StatusBar(this, () => this.toggleSpeed());
    this.statusBar.setSpeed(this.speed);
    this.bottomPanel = new BottomPanel(this, {
      onSummon: () => this.summon(),
      onMerge: () => this.merge(),
      onSell: () => this.sell(),
    });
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
    const dt = (Math.min(deltaMs, 100) / 1000) * this.speed;
    // 애니메이션을 먼저 진행해야 이번 프레임에 시작된 공격이 로직과 같은 시각에서 출발한다
    this.heroes.update(dt);
    this.effects.update(dt);
    this.session.tick(dt);
    this.monsters.sync(this.session.monsters, dt, this.session.isOver);
    this.map.update(this.time.now);
    this.statusBar.refresh(this.session);
  }

  private layout(): void {
    const l = computeLayout(this.scale.height);
    this.background.setY(l.backgroundY);
    this.topBar.setY(l.topBarY);
    this.statusBar.setY(l.statusY);
    this.map.layout(l.map.top, l.map.height);
    this.heroes.layout();
    this.bottomPanel.setY(l.bottomPanelY);
    this.toast.setBaseY(l.toastY);
    this.bannerY = l.bannerY;
    this.result?.layout(this.scale.height);
    this.showSelectedRange();
  }

  private toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.statusBar.setSpeed(this.speed);
  }

  private showSelectedRange(): void {
    const hero = this.selected === null ? null : this.session.board[this.selected];
    this.map.showRange(hero ? heroPoint(this.selected!) : null, hero?.range);
  }

  /** 전투 알림을 화면 연출로 바꾼다 */
  private playEvent(e: BattleEvent): void {
    switch (e.type) {
      case 'attack':
        this.heroes.playAttack(e.slot, e.target);
        break;
      case 'release':
        if (e.travel > 0) {
          const target = () => this.monsters.center(e.targetUid);
          this.effects.shoot(e.style, this.heroes.muzzle(e.slot), target() ?? this.map.toScreen(e.target), e.travel, target);
        }
        break;
      case 'impact': {
        const ground = this.map.toScreen(e.at);
        this.effects.impact(e.style, ground, { x: ground.x, y: ground.y - 52 * this.map.actorScale }, this.map.radius(e.radius));
        break;
      }
      case 'hit': {
        const ground = this.map.toScreen(e.at);
        this.monsters.hit(e.uid);
        if (e.crit) this.effects.critical(this.monsters.center(e.uid) ?? ground);
        this.effects.damageNumber(this.monsters.head(e.uid) ?? ground, e.damage, e.crit);
        break;
      }
      case 'kill': {
        const at = this.map.toScreen(e.monster), boss = !!e.monster.def.boss;
        this.monsters.kill(e.monster.uid);
        this.effects.gold(at, e.gold, boss);
        if (!boss) break;
        this.effects.bossDeath(at);
        this.effects.showBanner('보스 처치!', `특별 보상 +${e.gold} 골드`, this.bannerY, '#ffe27a', 1300);
        break;
      }
      case 'leak':
        this.monsters.breach(e.monster.uid);
        this.effects.gateHit(this.map.toScreen(e.monster));
        this.map.shakeCastle();
        this.heroes.playHit();
        this.topBar.playDamage(e.damage);
        break;
      case 'boss':
        this.effects.bossWarning(e.monster.def.name, this.bannerY);
        // 포효하는 순간에 맞춰 충격파가 퍼지고 영웅들이 움찔한다
        this.time.delayedCall((BALANCE.bossEntrance - 0.5) * 1000 / this.speed, () => {
          const at = this.monsters.center(e.monster.uid);
          if (!at || this.session.isOver) return;
          this.effects.bossRoar(at);
          this.heroes.playHit();
        });
        break;
      case 'waveStart':
        this.effects.showBanner(`웨이브 ${e.wave}`, e.boss ? '보스가 다가오고 있어요' : '몬스터가 몰려옵니다', this.bannerY);
        break;
      case 'waveClear':
        this.effects.showBanner(`웨이브 ${e.wave} 클리어`, `보상 +${e.gold} 골드`, this.bannerY, '#9df0a8', 1200);
        break;
      case 'end':
        this.selected = null;
        if (!e.won) this.heroes.playDefeat();
        this.time.delayedCall(1100, () => this.showResult());
        break;
    }
  }

  private showResult(): void {
    this.result = new ResultPanel(this, this.session, () => this.scene.restart());
    this.result.layout(this.scale.height);
  }

  private refresh(): void {
    this.topBar.refresh(this.session);
    if (this.session.phase !== 'lost') this.heroes.refresh(this.session, this.selected);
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
    const { grade, name } = result.hero;
    this.effects.summonLight(this.map.toScreen(heroPoint(result.slot)), grade === 'common' ? 0xffffff : GRADES[grade].color, grade !== 'common');
    if (grade === 'epic' || grade === 'legendary') this.toast.show(`${GRADES[grade].label} 등급! ${name}`, '#ffe27a');
  }

  private merge(): void {
    if (this.selected === null) return;
    const result = this.session.merge(this.selected);
    if (!result.ok) {
      if (result.reason === 'ended') return;
      this.toast.show(result.reason === 'max-grade' ? '이미 최고 등급이에요' : '같은 영웅 3명이 필요해요');
      return;
    }
    const { color } = GRADES[result.hero.grade];
    for (const slot of result.consumed) this.effects.soul(this.heroes.center(slot), this.heroes.center(result.slot), color);
    this.effects.summonLight(this.map.toScreen(heroPoint(result.slot)), color, true);
    this.toast.show(`합성 성공! ${GRADES[result.hero.grade].label} ${result.hero.name}`, '#ffe27a');
  }

  private sell(): void {
    if (this.selected === null) return;
    const slot = this.selected;
    this.selected = null;
    const result = this.session.sell(slot);
    if (result.ok) this.effects.gold(this.heroes.center(slot), result.gold, true);
  }
}
