import Phaser from 'phaser';
import { FOOT_ICE_FRAME, FOOT_MARGIN, MONSTER_CLIPS, MONSTER_LOOKS, MONSTER_STRIKE, frameSizeOf, type MonsterLook } from '../config/animations';
import { spriteKey } from '../config/assets';
import { BALANCE } from '../config/balance';
import type { Point } from '../config/battlefield';
import type { Monster } from '../core/Battle';
import type { MonsterId } from '../data/monsters';
import type { MapView } from './MapView';
import { SpriteAnimator } from './SpriteAnimator';
import { COLOR } from './theme';

type State = 'walk' | 'idle' | 'attack' | 'hit' | 'death' | 'enter';
interface Actor {
  sprite: Phaser.GameObjects.Image;
  anim: SpriteAnimator;
  look: MonsterLook;
  state: State;
  /** 떼로 몰려올 때 한 줄로 겹치지 않도록 주는 위치 차이 */
  offset: Point;
  flash: number;
  /** 다음 피격 동작까지 남은 시간. 연속으로 맞아도 걷는 모습이 유지되게 한다 */
  hitWait: number;
  ice: Phaser.GameObjects.Image | null;
}

/** 몬스터 스프라이트와 체력바. 상태는 Monster 값에서 읽고, 여기서는 동작만 고른다. */
export class MonsterView {
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly actors = new Map<number, Actor>();
  private leaving: Actor[] = [];
  /** 다 쓴 스프라이트를 모아 다시 쓴다 */
  private readonly pool: Phaser.GameObjects.Image[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly map: MapView) {
    this.bars = scene.add.graphics();
  }

  /** focus: 몬스터가 공격할 때 바라보는 기사의 위치 */
  sync(monsters: readonly Monster[], dt: number, over: boolean, focus: Point): void {
    this.bars.clear();
    for (const m of monsters) {
      const a = this.actors.get(m.uid) ?? this.create(m);
      const p = this.map.toScreen(m);
      const x = p.x + a.offset.x, y = p.y + a.offset.y;
      if (m.strikeSeconds !== null || m.boss?.cast?.phase === 'windup') a.sprite.setFlipX(this.map.toScreen(focus).x < x);
      else if (Math.abs(x - a.sprite.x) > 0.2) a.sprite.setFlipX(x < a.sprite.x);
      a.sprite.setPosition(x, y);
      this.animate(a, m, dt, over);
      this.decorate(a, m, dt);
      this.drawHpBar(m, x, y - a.look.height * a.sprite.scaleY - 14);
    }
    // 알림을 놓친 경우에도 사라진 몬스터가 화면에 남지 않게 한다
    if (this.actors.size !== monsters.length) {
      const alive = new Set(monsters.map((m) => m.uid));
      for (const uid of [...this.actors.keys()]) if (!alive.has(uid)) this.kill(uid);
    }
    this.leaving = this.leaving.filter((a) => {
      a.anim.update(dt);
      if (a.anim.done && a.state === 'attack') {
        a.sprite.setAlpha(a.sprite.alpha - dt * 5);
        if (a.sprite.alpha > 0.05) return true;
      }
      if (!a.anim.done) return true;
      this.release(a);
      return false;
    });
  }

  /** 쓰러진 몬스터: 사망 동작 후 사라진다 */
  kill(uid: number): void {
    const a = this.detach(uid);
    if (!a) return;
    a.state = 'death';
    a.anim.play(MONSTER_CLIPS.death);
  }

  /** 성문을 공격한 몬스터: 남은 공격 동작을 마치고 성 안으로 사라진다 */
  breach(uid: number): void {
    this.detach(uid);
  }

  hit(uid: number): void {
    const a = this.actors.get(uid);
    if (!a) return;
    if (a.flash < -0.12) a.flash = 0.05;
    if (a.hitWait > 0 || a.state !== 'walk') return;
    a.state = 'hit';
    a.hitWait = 1;
    a.anim.play(MONSTER_CLIPS.hit);
  }

  /** 몸통 가운데의 화면 좌표. 사라졌으면 null */
  center(uid: number): Point | null {
    const a = this.actors.get(uid);
    return a ? { x: a.sprite.x, y: a.sprite.y - a.look.height * a.sprite.scaleY * 0.5 } : null;
  }

  head(uid: number): Point | null {
    const a = this.actors.get(uid);
    return a ? { x: a.sprite.x, y: a.sprite.y - a.look.height * a.sprite.scaleY } : null;
  }

  private animate(a: Actor, m: Monster, dt: number, over: boolean): void {
    a.hitWait -= dt;
    a.anim.update(dt);
    if (over) return this.enter(a, 'idle');
    if (m.entranceSeconds > 0) {
      // 보스 등장: 잠깐 서 있다가 무기를 휘두르며 포효한다
      if (m.entranceSeconds > BALANCE.bossEntrance - 0.4) this.enter(a, 'idle');
      else if (a.state !== 'enter') {
        a.state = 'enter';
        a.anim.playAttack(MONSTER_CLIPS.attack, MONSTER_STRIKE, 0.5);
      }
      return;
    }
    if (m.gateSeconds !== null) {
      if (m.gateSeconds > BALANCE.gateWindup) return this.enter(a, 'idle');
      if (a.state !== 'attack') {
        a.state = 'attack';
        a.anim.playAttack(MONSTER_CLIPS.attack, MONSTER_STRIKE, m.gateSeconds);
      }
      return;
    }
    // 기사 공격이나 보스 패턴: 준비 시간의 끝에 타격 프레임이 오게 한다
    const cast = m.boss?.cast, strike = cast?.phase === 'windup' ? cast.seconds : m.strikeSeconds;
    if (strike !== null) {
      if (a.state === 'attack') return;
      a.state = 'attack';
      a.anim.playAttack(MONSTER_CLIPS.attack, MONSTER_STRIKE, strike);
      return;
    }
    if (a.state === 'attack' && !a.anim.done) return;
    if (cast) return this.enter(a, 'idle');
    if (a.state === 'hit' && !a.anim.done) return;
    a.state = 'walk';
    // 발걸음은 이동 거리로 정한다. 느려지면 다리도 천천히 움직인다.
    const { start, count } = MONSTER_CLIPS.walk;
    a.anim.show(start + (Math.floor((m.distance / a.look.stride) * count + m.uid * 3) % count));
  }

  private enter(a: Actor, state: 'idle'): void {
    if (a.state === state) return;
    a.state = state;
    a.anim.play(MONSTER_CLIPS[state]);
  }

  private decorate(a: Actor, m: Monster, dt: number): void {
    const frozen = m.slowFactor < 1;
    if (a.flash > 0) a.sprite.setTintFill(0xffffff);
    else if (frozen) a.sprite.setTint(0x86ccff);
    else a.sprite.clearTint();
    a.flash -= dt;
    if (frozen && !a.ice) {
      a.ice = this.takeImage('fx', FOOT_ICE_FRAME).setOrigin(0.5, 0.76);
      this.map.actors.add(a.ice);
    } else if (!frozen && a.ice) this.dropIce(a);
    // 얼음은 몬스터 바로 앞에 그려지도록 y 를 조금 크게 둔다
    a.ice?.setPosition(a.sprite.x, a.sprite.y + 1).setScale(a.sprite.scaleY * (m.def.boss ? 1.5 : 0.85));
  }

  private create(m: Monster): Actor {
    const id = m.def.id as MonsterId, look = MONSTER_LOOKS[id], size = frameSizeOf(id);
    const sprite = this.takeImage(spriteKey(id), 0).setOrigin(0.5, (size - FOOT_MARGIN) / size).setScale(look.scale * this.map.actorScale);
    this.map.actors.add(sprite);
    const p = this.map.toScreen(m);
    const spread = m.def.boss ? 0 : 1;
    const offset = { x: (((m.uid * 53) % 5) - 2) * 6 * spread, y: (((m.uid * 37) % 5) - 2) * 9 * spread + 12 };
    sprite.setPosition(p.x + offset.x, p.y + offset.y);
    const a: Actor = { sprite, anim: new SpriteAnimator(sprite), look, state: 'walk', offset, flash: -1, hitWait: 0, ice: null };
    this.actors.set(m.uid, a);
    return a;
  }

  private detach(uid: number): Actor | null {
    const a = this.actors.get(uid);
    if (!a) return null;
    this.actors.delete(uid);
    a.sprite.clearTint();
    this.dropIce(a);
    this.leaving.push(a);
    return a;
  }

  private takeImage(texture: string, frame: number): Phaser.GameObjects.Image {
    const image = this.pool.pop() ?? this.scene.add.image(0, 0, '__DEFAULT');
    return image.setTexture(texture, frame).setVisible(true).setAlpha(1).setFlipX(false).clearTint();
  }

  private dropIce(a: Actor): void {
    if (a.ice) this.recycle(a.ice);
    a.ice = null;
  }

  private release(a: Actor): void {
    this.recycle(a.sprite);
  }

  private recycle(image: Phaser.GameObjects.Image): void {
    this.map.actors.remove(image);
    this.pool.push(image.setVisible(false));
  }

  private drawHpBar(m: Monster, x: number, y: number): void {
    // 보스 체력은 상단 상태줄에 크게 표시한다
    if (m.hp >= m.maxHp || m.def.boss) return;
    const w = 84, h = 12;
    this.bars.fillStyle(COLOR.ink).fillRect(x - w / 2 - 4, y - 4, w + 8, h + 8);
    this.bars.fillStyle(COLOR.red).fillRect(x - w / 2, y, w * Math.max(0, m.hp / m.maxHp), h);
  }
}
