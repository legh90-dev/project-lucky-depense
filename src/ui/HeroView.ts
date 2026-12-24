import Phaser from 'phaser';
import { FOOT_MARGIN, HERO_CLIPS, HERO_LOOKS, frameSizeOf } from '../config/animations';
import { spriteKey } from '../config/assets';
import { BALANCE, BOARD_SIZE } from '../config/balance';
import { heroPoint, type Point } from '../config/battlefield';
import type { GameSession } from '../core/GameSession';
import { GRADES } from '../data/grades';
import type { HeroDef } from '../data/heroes';
import type { MapView } from './MapView';
import { SpriteAnimator } from './SpriteAnimator';
import { COLOR, addText, bake, drawPanel } from './theme';

type State = 'idle' | 'attack' | 'hit' | 'death' | 'down';
interface Actor { hero: HeroDef; sprite: Phaser.GameObjects.Image; anim: SpriteAnimator; state: State }
interface Slot {
  zone: Phaser.GameObjects.Zone;
  pad: Phaser.GameObjects.Image;
  badge: Phaser.GameObjects.Container;
  actor: Actor | null;
}

const PAD_W = 240, PAD_H = 110;
/** 앞줄 영웅의 머리에 가리지 않도록 별은 발판 왼쪽 테두리를 따라 놓는다 */
const STAR_SPOTS = [{ x: -98, y: 0 }, { x: -80, y: 21 }, { x: -52, y: 32 }, { x: -21, y: 36 }] as const;

/** 전장에 서 있는 영웅들. 세션 상태와 전투 알림을 받아 동작만 재생하고 규칙은 갖지 않는다. */
export class HeroView {
  readonly slots: Slot[] = [];
  /** 판매·합성·패배로 퇴장하는 중인 영웅 */
  private leaving: Actor[] = [];
  private readonly badges: Phaser.GameObjects.Container;
  private readonly bars: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly map: MapView) {
    this.bars = scene.add.graphics();
    this.badges = scene.add.container(0, 0);
    for (let i = 0; i < BOARD_SIZE; i++) {
      const zone = scene.add.zone(0, 0, 10, 10);
      const pad = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
      map.pads.add(pad);
      const badge = this.createBadge();
      this.badges.add(badge);
      this.slots.push({ zone, pad, badge, actor: null });
    }
  }

  layout(): void {
    const cell = { w: this.map.radius(254), h: this.map.toScreen(heroPoint(3)).y - this.map.toScreen(heroPoint(0)).y };
    this.slots.forEach((s, i) => {
      const p = this.map.toScreen(heroPoint(i));
      s.zone.setPosition(p.x, p.y - cell.h * 0.26).setSize(cell.w, cell.h);
      s.pad.setPosition(p.x, p.y);
      s.badge.setPosition(p.x + 84, p.y + 8);
      if (s.actor) this.place(s.actor, i);
    });
  }

  /** 화면 좌표에 있는 칸 번호. 없으면 null */
  slotAt(p: Point): number | null {
    const i = this.slots.findIndex(({ zone }) => zone.getBounds().contains(p.x, p.y));
    return i < 0 ? null : i;
  }

  refresh(session: GameSession, selected: number | null): void {
    const selectedId = selected === null ? null : session.board[selected]?.id;
    this.slots.forEach((slot, i) => {
      const hero = session.board[i] ?? null;
      if (hero !== (slot.actor?.hero ?? null)) {
        if (slot.actor) this.dismiss(slot);
        if (hero) this.enter(slot, i, hero);
      }
      slot.badge.setVisible(session.canMerge(i));
      slot.pad.setVisible(!!hero);
      if (hero) slot.pad.setTexture(this.padTexture(hero, i === selected ? 'selected' : hero.id === selectedId ? 'match' : 'normal'));
    });
  }

  update(dt: number, session: GameSession): void {
    this.bars.clear();
    this.slots.forEach(({ actor }, i) => {
      if (!actor) return;
      this.showHealth(actor, i, session);
      actor.anim.update(dt);
      if (actor.anim.done && actor.state !== 'death' && actor.state !== 'down') this.idle(actor);
    });
    this.leaving = this.leaving.filter((actor) => {
      actor.anim.update(dt);
      if (!actor.anim.done) return true;
      actor.sprite.destroy();
      return false;
    });
  }

  playAttack(slot: number, target: Point): void {
    const actor = this.slots[slot]!.actor;
    if (!actor) return;
    const { hero, sprite, anim } = actor;
    const dx = this.map.toScreen(target).x - sprite.x;
    if (Math.abs(dx) > 20) sprite.setFlipX(dx < 0);
    actor.state = 'attack';
    anim.playAttack(HERO_CLIPS.attack, HERO_LOOKS[hero.style].strikes, hero.windup, hero.strikes?.gap);
  }

  /** 왕국이 공격받거나 보스가 포효할 때 움찔한다. 공격 중인 영웅은 공격을 이어 간다. */
  playHit(): void {
    for (const { actor } of this.slots) {
      if (actor?.state !== 'idle') continue;
      actor.state = 'hit';
      actor.anim.play(HERO_CLIPS.hit);
    }
  }

  /** 패배: 모두 쓰러져 사라진다 */
  playDefeat(): void {
    for (const slot of this.slots) {
      if (!slot.actor) continue;
      this.dismiss(slot);
      slot.pad.setVisible(false);
    }
  }

  /** 체력과 기절 상태. 다치지 않은 영웅에게는 아무것도 표시하지 않는다 */
  private showHealth(actor: Actor, slot: number, session: GameSession): void {
    const { hp, downSeconds } = session.support(slot), { sprite } = actor, max = session.supportMaxHp(actor.hero);
    if (downSeconds > 0 && actor.state !== 'down') {
      actor.state = 'down';
      actor.anim.invalidate();
      actor.anim.show(HERO_CLIPS.death.start + 2);
      sprite.setTint(0xa79fc8);
    } else if (downSeconds <= 0 && actor.state === 'down') {
      sprite.clearTint();
      this.idle(actor);
    }
    if (hp >= max && downSeconds <= 0) return;
    // 기절 중에는 회복까지 남은 시간을 회색 막대로 보여 준다
    const ratio = downSeconds > 0 ? 1 - downSeconds / BALANCE.heroDownSeconds : hp / max;
    const w = 84, x = sprite.x - w / 2, y = sprite.y - 176 * this.map.actorScale;
    this.bars.fillStyle(COLOR.ink).fillRect(x - 4, y - 4, w + 8, 20);
    this.bars.fillStyle(downSeconds > 0 ? 0xb9b2dc : 0x5fe07a).fillRect(x, y, w * Math.max(0, ratio), 12);
  }

  /** 투사체가 출발하는 화면 좌표 */
  muzzle(slot: number): Point {
    const actor = this.slots[slot]!.actor, p = this.map.toScreen(heroPoint(slot));
    if (!actor) return p;
    const { x, y } = HERO_LOOKS[actor.hero.style].muzzle, s = this.map.actorScale;
    return { x: p.x + (actor.sprite.flipX ? -x : x) * s, y: p.y + y * s };
  }

  /** 영웅 가슴 높이의 화면 좌표 */
  center(slot: number): Point {
    const p = this.map.toScreen(heroPoint(slot));
    return { x: p.x, y: p.y - 66 * this.map.actorScale };
  }

  private enter(slot: Slot, index: number, hero: HeroDef): void {
    const size = frameSizeOf(hero.id);
    const sprite = this.scene.add.image(0, 0, spriteKey(hero.id), 0).setOrigin(0.5, (size - FOOT_MARGIN) / size);
    this.map.actors.add(sprite);
    const actor: Actor = { hero, sprite, anim: new SpriteAnimator(sprite), state: 'idle' };
    slot.actor = actor;
    this.place(actor, index);
    actor.anim.play(HERO_CLIPS.idle, (index * 0.37) % HERO_CLIPS.idle.seconds);
    const s = this.map.actorScale;
    sprite.setScale(s * 0.5, s * 1.5).setAlpha(0);
    this.scene.tweens.add({ targets: sprite, scaleX: s, scaleY: s, alpha: 1, duration: 280, ease: 'Back.easeOut' });
  }

  private dismiss(slot: Slot): void {
    const actor = slot.actor!;
    slot.actor = null;
    this.scene.tweens.killTweensOf(actor.sprite);
    actor.sprite.setAlpha(1).clearTint().setScale(this.map.actorScale);
    actor.state = 'death';
    actor.anim.play(HERO_CLIPS.death);
    this.leaving.push(actor);
  }

  private place(actor: Actor, index: number): void {
    const p = this.map.toScreen(heroPoint(index));
    this.scene.tweens.killTweensOf(actor.sprite);
    actor.sprite.setPosition(p.x, p.y).setScale(this.map.actorScale).setAlpha(1);
  }

  private idle(actor: Actor): void {
    actor.state = 'idle';
    actor.anim.play(HERO_CLIPS.idle);
  }

  private createBadge(): Phaser.GameObjects.Container {
    const bg = this.scene.add.image(0, 0, bake(this.scene, 'merge-badge', -66, -34, 132, 68, (g) =>
      drawPanel(g, -58, -26, 116, 52, 24, COLOR.red, { depth: 6 })));
    const badge = this.scene.add.container(0, 0, [bg, addText(this.scene, 0, -2, '합성!', 36).setOrigin(0.5)]).setVisible(false);
    this.scene.tweens.add({ targets: badge, scale: 1.1, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return badge;
  }

  /** 발밑 문양과 등급 별. 등급과 선택 상태의 조합마다 한 장씩만 만든다. */
  private padTexture(hero: HeroDef, state: 'normal' | 'match' | 'selected'): string {
    const grade = GRADES[hero.grade];
    return bake(this.scene, `pad-${hero.grade}-${state}`, -PAD_W / 2, -PAD_H / 2, PAD_W, PAD_H, (g) => {
      const edge = state === 'selected' ? 0xffffff : state === 'match' ? 0xffe27a : COLOR.ink;
      g.fillStyle(edge, state === 'normal' ? 0.85 : 1).fillEllipse(0, -3, 206, 74, 48);
      g.fillStyle(grade.color).fillEllipse(0, -3, 190, 62, 48);
      g.fillStyle(0xffffff, 0.35).fillEllipse(0, -3, 158, 48, 48);
      g.fillStyle(grade.color, 0.55).fillEllipse(0, -3, 146, 41, 48);
      for (let i = 0; i < grade.stars; i++) this.star(g, STAR_SPOTS[i]!.x, STAR_SPOTS[i]!.y, 11);
    });
  }

  private star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
    const shape = (radius: number) => Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? radius * 0.5 : radius;
      return new Phaser.Math.Vector2(x + Math.cos(a) * q, y + Math.sin(a) * q);
    });
    g.fillStyle(COLOR.ink).fillPoints(shape(r + 6), true);
    g.fillStyle(0xffdf4a).fillPoints(shape(r), true);
  }
}
