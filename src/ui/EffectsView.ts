import Phaser from 'phaser';
import { FX, FX_CELL, SHOTS, type FxName } from '../config/animations';
import type { Point } from '../config/battlefield';
import { GAME_WIDTH } from '../config/layout';
import type { AttackStyle } from '../data/heroes';
import { COLOR, FONT, addText } from './theme';

const DIGITS = 'digits', CRIT_LABEL = 'crit-label';
const MAX_NUMBERS = 36;
/** 이펙트 그림에서 효과가 차지하는 반지름. 범위 공격의 실제 반경에 맞춰 확대할 때 쓴다 */
const FX_RADIUS = 86;

interface Playing { image: Phaser.GameObjects.Image; first: number; count: number; seconds: number; elapsed: number }
interface Shot {
  image: Phaser.GameObjects.Image;
  style: AttackStyle;
  from: Point;
  to: Point;
  seconds: number;
  elapsed: number;
  targetOf: () => Point | null;
}

/** 투사체·타격·데미지 숫자·안내 배너. 게임 결과에는 영향을 주지 않는다. */
export class EffectsView {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private banner: Phaser.GameObjects.Container | null = null;
  private numbers = 0;
  private playing: Playing[] = [];
  private shots: Shot[] = [];
  private readonly pool: Phaser.GameObjects.Image[] = [];
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly scene: Phaser.Scene) {
    this.layer = scene.add.container(0, 0);
    this.flash = scene.add.rectangle(0, 0, GAME_WIDTH, 3000, COLOR.red).setOrigin(0).setAlpha(0).setDepth(60);
    this.createDigitFont();
    this.createCritLabel();
  }

  /** 전투 시간만큼 이펙트와 투사체를 진행한다 (배속이 그대로 반영된다) */
  update(dt: number): void {
    this.playing = this.playing.filter((p) => {
      p.elapsed += dt;
      if (p.elapsed >= p.seconds) return this.recycle(p.image);
      p.image.setFrame(p.first + Math.floor((p.elapsed / p.seconds) * p.count), false, false);
      return true;
    });
    this.shots = this.shots.filter((s) => {
      s.elapsed += dt;
      if (s.elapsed >= s.seconds) return this.recycle(s.image);
      this.moveShot(s);
      return true;
    });
  }

  /** targetOf 는 표적의 현재 위치를 돌려준다 (표적이 사라지면 null) */
  shoot(style: AttackStyle, from: Point, to: Point, seconds: number, targetOf: () => Point | null): void {
    const look = SHOTS[style];
    if (!look) return;
    const image = this.takeImage(look.frames[0]!).setPosition(from.x, from.y).setScale(look.scale);
    const shot: Shot = { image, style, from, to, seconds: Math.max(0.03, seconds), elapsed: 0, targetOf };
    this.shots.push(shot);
    this.moveShot(shot);
    image.setRotation(look.spin ? 0 : Math.atan2(to.y - from.y, to.x - from.x));
  }

  /** ground: 맞은 자리의 바닥, body: 몸통 높이, radius: 범위 공격의 화면 반경 */
  impact(style: AttackStyle, ground: Point, body: Point, radius: number): void {
    const area = Math.max(1, radius / FX_RADIUS);
    switch (style) {
      case 'slash':
        this.play('slash', body, 1.15).setAngle(Phaser.Math.Between(-25, 35));
        return void this.play('spark', body, 0.75);
      case 'arrow':
        return void this.play('spark', body, 0.7);
      case 'dagger':
        return void this.play('slash', body, 0.85).setAngle(Phaser.Math.Between(-80, 80)).setTint(0xe4b0ff);
      case 'holy':
        return void this.play('holy', { x: ground.x, y: ground.y - 70 * 1.7 }, 1.7);
      case 'magic':
        return void this.play('magic', body, area);
      case 'frost':
        return void this.play('ice', { x: ground.x, y: ground.y - 40 * area }, area);
      case 'bomb':
        this.play('dust', ground, area * 1.3);
        return void this.play('explosion', body, area * 1.1);
      case 'dragon':
        this.play('magic', body, area).setTint(0xffa040);
        return void this.play('fire', { x: ground.x, y: ground.y - 36 * area }, area * 0.95);
    }
  }

  critical(at: Point): void {
    this.play('crit', at, 1);
    const label = this.takeImage(0).setTexture(CRIT_LABEL).setPosition(at.x, at.y - 74).setScale(1.5);
    this.layer.bringToTop(label);
    this.scene.tweens.add({ targets: label, scale: 0.9, duration: 130, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: label, y: label.y - 40, alpha: 0, delay: 330, duration: 260, onComplete: () => this.recycle(label) });
  }

  damageNumber(at: Point, damage: number, crit: boolean): void {
    // 숫자가 화면을 덮거나 프레임을 떨어뜨리지 않도록 동시 표시 수를 제한한다
    if (this.numbers >= MAX_NUMBERS && !crit) return;
    this.numbers++;
    const text = this.scene.add.bitmapText(at.x + Phaser.Math.Between(-24, 24), at.y - 14, DIGITS, crit ? `${damage}!` : String(damage))
      .setLetterSpacing(-9).setOrigin(0.5).setScale(crit ? 1.3 : 0.78).setTint(crit ? 0xffd21f : 0xffffff);
    this.layer.add(text);
    this.scene.tweens.add({
      targets: text, y: text.y - 62, alpha: { from: 1, to: 0 }, duration: crit ? 750 : 560, ease: 'Cubic.easeIn',
      onComplete: () => { this.numbers--; text.destroy(); },
    });
  }

  /** 아군이 받은 피해. 보호막으로 줄어든 피해는 노랗게 표시한다 */
  painNumber(at: Point, damage: number, blocked = false): void {
    const text = this.scene.add.bitmapText(at.x, at.y - 20, DIGITS, `-${damage}`).setLetterSpacing(-9).setOrigin(0.5).setScale(0.95).setTint(blocked ? 0xffe27a : 0xff6a78);
    this.layer.add(text);
    this.scene.tweens.add({ targets: text, y: text.y - 70, alpha: { from: 1, to: 0 }, duration: 800, ease: 'Cubic.easeIn', onComplete: () => text.destroy() });
  }

  knightSlash(body: Point, left: boolean): void {
    this.play('slash', body, 1.3).setFlipX(left).setAngle(Phaser.Math.Between(-20, 30));
  }

  /** 회전 베기. rx, ry 는 실제 판정 범위의 화면 크기 */
  spinSlash(ground: Point, rx: number, ry: number): void {
    this.play('spin', { x: ground.x, y: ground.y }, 1).setScale(rx / FX_RADIUS, ry / FX_RADIUS);
    this.play('dust', ground, 2);
    this.shake(110, 0.004);
  }

  /** 보스의 예고된 공격이 떨어질 때 */
  blast(at: Point, radius: number, big: boolean): void {
    const area = radius / FX_RADIUS;
    this.play('explosion', { x: at.x, y: at.y - 20 }, area);
    this.play('fire', { x: at.x, y: at.y - 36 * area }, area * 0.9);
    if (big) this.shake(200, 0.008);
  }

  levelUp(foot: Point): void {
    this.play('holy', { x: foot.x, y: foot.y - 140 }, 2).setTint(0x8fe0ff);
    this.play('magic', { x: foot.x, y: foot.y - 60 }, 1.5).setTint(0x8fe0ff);
  }

  /** 이동할 자리 표시 */
  tapMark(at: Point): void {
    this.play('dust', at, 0.9);
  }

  /** 지원 영웅이 기절할 때 */
  stun(body: Point): void {
    this.play('crit', body, 1.1);
  }

  shieldUp(body: Point): void {
    this.play('magic', body, 1.5).setTint(0xffe27a);
  }

  /** 소환·합성으로 영웅이 나타날 때의 빛기둥 */
  summonLight(foot: Point, color: number, big: boolean): void {
    const scale = big ? 2.1 : 1.6;
    this.play('holy', { x: foot.x, y: foot.y - 70 * scale }, scale).setTint(color);
    this.play('dust', foot, big ? 1.7 : 1.2);
  }

  /** 합성 재료가 빛이 되어 날아간다 */
  soul(from: Point, to: Point, color: number): void {
    const orb = this.takeImage(SHOTS.magic!.frames[0]!).setPosition(from.x, from.y).setTint(color).setRotation(Math.atan2(to.y - from.y, to.x - from.x));
    this.scene.tweens.add({ targets: orb, x: to.x, y: to.y, duration: 240, ease: 'Quad.easeIn', onComplete: () => this.recycle(orb) });
  }

  /** 영웅 판매나 몬스터 처치로 얻은 골드 */
  gold(at: Point, amount: number, big = false): void {
    this.goldText(at, amount, big ? 72 : 40);
  }

  bossDeath(at: Point): void {
    for (let i = 0; i < 5; i++) {
      this.scene.time.delayedCall(i * 110, () => this.play(i % 2 ? 'fire' : 'explosion', { x: at.x + (i - 2) * 46, y: at.y - 60 - (i % 3) * 42 }, 1.5));
    }
    this.shake(420, 0.009);
  }

  gateHit(at: Point): void {
    this.play('crit', { x: at.x - 46, y: at.y - 60 }, 1.3);
    this.play('dust', at, 1.5);
    this.screenFlash(0.3, 1);
    this.shake(140, 0.005);
  }

  bossRoar(at: Point): void {
    this.play('magic', at, 3.2).setTint(0xff5a5a).setAlpha(0.45);
    this.shake(420, 0.007);
  }

  bossWarning(name: string, y: number): void {
    this.screenFlash(0.34, 3);
    this.showBanner('보스 등장!', name, y, '#ff7a86', 1300);
  }

  showBanner(title: string, subtitle: string, y: number, color = '#ffffff', holdMs = 950): void {
    this.banner?.destroy();
    const strip = this.scene.add.graphics();
    strip.fillStyle(0x241c48, 0.74).fillRect(-GAME_WIDTH / 2, -78, GAME_WIDTH, 156);
    strip.fillStyle(COLOR.gold).fillRect(-GAME_WIDTH / 2, -78, GAME_WIDTH, 6).fillRect(-GAME_WIDTH / 2, 72, GAME_WIDTH, 7);
    const head = addText(this.scene, 0, -22, title, 72, color, 12).setOrigin(0.5);
    const sub = addText(this.scene, 0, 44, subtitle, 36).setOrigin(0.5);
    const banner = this.scene.add.container(GAME_WIDTH / 2, y, [strip, head, sub]).setDepth(70).setScale(1, 0);
    this.banner = banner;
    this.scene.tweens.add({ targets: banner, scaleY: 1, duration: 160, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: banner, alpha: 0, delay: holdMs, duration: 220,
      onComplete: () => { banner.destroy(); if (this.banner === banner) this.banner = null; },
    });
  }

  private goldText(at: Point, gold: number, size: number): void {
    const text = this.scene.add.bitmapText(at.x, at.y - 8, DIGITS, `+${gold}`).setLetterSpacing(-9).setOrigin(0.5).setScale(size / 48).setTint(0xffe14a);
    this.layer.add(text);
    this.scene.tweens.add({ targets: text, y: text.y - 90, alpha: { from: 1, to: 0 }, duration: 950, ease: 'Quad.easeIn', onComplete: () => text.destroy() });
  }

  private play(name: FxName, at: Point, scale: number): Phaser.GameObjects.Image {
    const fx = FX[name], first = fx.row * 8 + ('first' in fx ? fx.first : 0);
    const image = this.takeImage(first).setPosition(at.x, at.y).setScale(scale);
    this.playing.push({ image, first, count: fx.count, seconds: fx.seconds, elapsed: 0 });
    return image;
  }

  private moveShot(s: Shot): void {
    const look = SHOTS[s.style]!, t = s.elapsed / s.seconds;
    s.to = s.targetOf() ?? s.to;
    const x = s.from.x + (s.to.x - s.from.x) * t;
    const y = s.from.y + (s.to.y - s.from.y) * t - Math.sin(t * Math.PI) * (look.arc ?? 0);
    if (look.spin) s.image.setRotation(s.elapsed * 13);
    else if (t > 0) s.image.setRotation(Math.atan2(y - s.image.y, x - s.image.x) || s.image.rotation);
    if (look.frames.length > 1) s.image.setFrame(look.frames[Math.floor(s.elapsed * 16) % look.frames.length]!, false, false);
    s.image.setPosition(x, y);
  }

  private takeImage(frame: number): Phaser.GameObjects.Image {
    const image = this.pool.pop() ?? this.scene.add.image(0, 0, 'fx');
    image.setTexture('fx', frame).setVisible(true).setAlpha(1).setRotation(0).setScale(1).setFlipX(false).clearTint();
    this.layer.add(image);
    return image;
  }

  /** 다 쓴 이미지를 보관한다. filter 에서 바로 쓰도록 false 를 돌려준다 */
  private recycle(image: Phaser.GameObjects.Image): false {
    this.layer.remove(image);
    this.pool.push(image.setVisible(false));
    return false;
  }

  private screenFlash(alpha: number, times: number): void {
    this.scene.tweens.killTweensOf(this.flash);
    this.flash.setAlpha(alpha);
    this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: 260, repeat: this.calm ? 0 : times - 1 });
  }

  private shake(duration: number, intensity: number): void {
    if (!this.calm) this.scene.cameras.main.shake(duration, intensity);
  }

  /** 자주 바뀌는 숫자는 글자마다 캔버스를 새로 그리지 않도록 비트맵 폰트로 만든다 */
  private createDigitFont(): void {
    if (this.scene.cache.bitmapFont.exists(DIGITS)) return;
    const chars = '0123456789+-!', w = 38, h = 64;
    const texture = this.scene.textures.createCanvas(DIGITS, w * chars.length, h)!;
    const ctx = texture.getContext();
    ctx.font = `52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    [...chars].forEach((c, i) => {
      const x = w * i + w / 2;
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#3a2438';
      ctx.strokeText(c, x, h / 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c, x, h / 2);
    });
    texture.refresh();
    const config = { image: DIGITS, width: w, height: h, chars, charsPerRow: chars.length, 'offset.x': 0, 'offset.y': 0, 'spacing.x': 0, 'spacing.y': 0, lineSpacing: 0 };
    this.scene.cache.bitmapFont.add(DIGITS, Phaser.GameObjects.RetroFont.Parse(this.scene, config as unknown as Phaser.Types.GameObjects.BitmapText.RetroFontConfig));
  }

  private createCritLabel(): void {
    if (this.scene.textures.exists(CRIT_LABEL)) return;
    const texture = this.scene.textures.createCanvas(CRIT_LABEL, FX_CELL, 72)!, ctx = texture.getContext();
    ctx.font = `50px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#3a2438';
    ctx.strokeText('치명타!', FX_CELL / 2, 38);
    ctx.fillStyle = '#ff6a4a';
    ctx.fillText('치명타!', FX_CELL / 2, 38);
    texture.refresh();
  }
}
