import Phaser from 'phaser';
import { monsterTexture } from '../config/assets';
import type { Point } from '../config/battlefield';
import { GAME_WIDTH } from '../config/layout';
import type { Monster } from '../core/Battle';
import type { AttackStyle } from '../data/heroes';
import { COLOR, FONT, addText } from './theme';

const DIGITS = 'digits';
const MAX_NUMBERS = 36;
const STYLE_COLOR: Record<AttackStyle, number> = {
  slash: 0xffffff, arrow: 0xffe9b0, magic: 0xc08bff, bomb: 0xff8a2c, hammer: 0xffd95e, dagger: 0xe07bff, frost: 0x8fe6ff, dragon: 0xff5a2c,
};

/** 투사체·타격·데미지 숫자·안내 배너. 게임 결과에는 영향을 주지 않는다. */
export class EffectsView {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private banner: Phaser.GameObjects.Container | null = null;
  private numbers = 0;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private readonly scene: Phaser.Scene) {
    this.layer = scene.add.container(0, 0).setDepth(50);
    this.flash = scene.add.rectangle(0, 0, GAME_WIDTH, 3000, COLOR.red).setOrigin(0).setAlpha(0).setDepth(60);
    this.createDigitFont();
  }

  /** targetOf 는 매 프레임 표적의 현재 위치를 돌려준다 (표적이 사라지면 null) */
  projectile(style: AttackStyle, from: Point, to: Point, durationMs: number, targetOf: () => Point | null): void {
    const g = this.projectileShape(style).setPosition(from.x, from.y);
    this.layer.add(g);
    let end = to;
    const arc = style === 'bomb' ? 150 : 0;
    this.scene.tweens.addCounter({
      from: 0, to: 1, duration: Math.max(30, durationMs),
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        end = targetOf() ?? end;
        const x = from.x + (end.x - from.x) * t, y = from.y + (end.y - from.y) * t - Math.sin(t * Math.PI) * arc;
        g.setRotation(style === 'dagger' || style === 'bomb' ? t * 14 : Math.atan2(y - g.y, x - g.x) || g.rotation).setPosition(x, y);
      },
      onComplete: () => g.destroy(),
    });
  }

  impact(style: AttackStyle, at: Point, radius: number): void {
    const color = STYLE_COLOR[style];
    if (radius > 0) {
      const ring = this.scene.add.circle(at.x, at.y, radius, color, 0.38).setStrokeStyle(10, color).setScale(0.25);
      this.layer.add(ring);
      this.scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 320, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
      this.sparks(at, color, style === 'dragon' ? 9 : 6, radius * 0.9);
      return;
    }
    // 베기 자국
    const g = this.scene.add.graphics({ x: at.x, y: at.y }).setAngle(Phaser.Math.Between(-60, 20));
    const size = style === 'arrow' ? 26 : style === 'dagger' ? 48 : 66;
    g.fillStyle(COLOR.ink, 0.7).fillTriangle(-size, 0, 0, -13, size, 0).fillTriangle(-size, 0, 0, 13, size, 0);
    g.fillStyle(color).fillTriangle(-size * 0.9, 0, 0, -8, size * 0.9, 0).fillTriangle(-size * 0.9, 0, 0, 8, size * 0.9, 0);
    this.layer.add(g);
    this.scene.tweens.add({ targets: g, scaleX: 1.35, scaleY: 0.1, alpha: 0.2, duration: 190, onComplete: () => g.destroy() });
  }

  damageNumber(at: Point, damage: number, crit: boolean): void {
    // 숫자가 화면을 덮거나 프레임을 떨어뜨리지 않도록 동시 표시 수를 제한한다
    if (this.numbers >= MAX_NUMBERS && !crit) return;
    this.numbers++;
    const text = this.scene.add.bitmapText(at.x + Phaser.Math.Between(-24, 24), at.y - 24, DIGITS, crit ? `${damage}!` : String(damage))
      .setLetterSpacing(-9).setOrigin(0.5).setScale(crit ? 1.15 : 0.72).setTint(crit ? 0xffd21f : 0xffffff);
    this.layer.add(text);
    this.scene.tweens.add({
      targets: text, y: text.y - 62, alpha: { from: 1, to: 0 }, duration: crit ? 750 : 560, ease: 'Cubic.easeIn',
      onComplete: () => { this.numbers--; text.destroy(); },
    });
  }

  monsterDeath(monster: Monster, at: Point, gold: number): void {
    const { size, color, id, boss } = monster.def;
    const body = this.scene.add.image(at.x, at.y, monsterTexture(id)).setDisplaySize(size, size).setTintFill(0xffffff);
    this.layer.add(body);
    this.scene.tweens.add({
      targets: body, scaleX: body.scaleX * 1.35, scaleY: 0, alpha: 0.3, duration: boss ? 600 : 230, ease: 'Quad.easeIn', onComplete: () => body.destroy(),
    });
    this.sparks(at, color, boss ? 26 : 7, boss ? 260 : 85);
    this.goldText(at, gold, boss ? 72 : 36);
    if (boss) this.shake(260, 0.008);
  }

  leak(at: Point): void {
    this.sparks(at, COLOR.red, 10, 130);
    this.screenFlash(0.3, 1);
    this.shake(140, 0.005);
  }

  bossWarning(name: string, y: number): void {
    this.screenFlash(0.34, 3);
    this.shake(350, 0.005);
    this.showBanner('보스 등장!', name, y, '#ff7a86', 1700);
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

  private sparks(at: Point, color: number, count: number, reach: number): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random(), r = reach * (0.6 + Math.random() * 0.4);
      const dot = this.scene.add.circle(at.x, at.y, 6 + Math.random() * 8, i % 3 ? color : 0xfff1b8);
      this.layer.add(dot);
      this.scene.tweens.add({ targets: dot, x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r, scale: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => dot.destroy() });
    }
  }

  private screenFlash(alpha: number, times: number): void {
    this.scene.tweens.killTweensOf(this.flash);
    this.flash.setAlpha(alpha);
    this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: 260, repeat: this.calm ? 0 : times - 1 });
  }

  private shake(duration: number, intensity: number): void {
    if (!this.calm) this.scene.cameras.main.shake(duration, intensity);
  }

  private projectileShape(style: AttackStyle): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics();
    const color = STYLE_COLOR[style];
    switch (style) {
      case 'arrow':
        g.lineStyle(12, COLOR.ink).lineBetween(-32, 0, 18, 0).lineStyle(6, 0xd9a35c).lineBetween(-30, 0, 18, 0);
        return g.fillStyle(COLOR.ink).fillTriangle(10, -14, 38, 0, 10, 14).fillStyle(0xf4faff).fillTriangle(15, -8, 32, 0, 15, 8);
      case 'dagger':
        g.fillStyle(COLOR.ink).fillTriangle(-30, 0, 0, -13, 30, 0).fillTriangle(-30, 0, 0, 13, 30, 0);
        return g.fillStyle(0xf0dcff).fillTriangle(-24, 0, 0, -8, 24, 0).fillTriangle(-24, 0, 0, 8, 24, 0);
      case 'bomb':
        g.fillStyle(COLOR.ink).fillCircle(0, 0, 25).fillStyle(0x5a5478).fillCircle(0, 0, 20).fillStyle(0xa9a3cc).fillCircle(-7, -7, 6);
        return g.fillStyle(0xffc93c).fillCircle(19, -21, 9);
      default: {
        const r = style === 'dragon' ? 27 : 18;
        g.fillStyle(color, 0.35).fillTriangle(-r * 3.4, 0, 0, -r, 0, r);
        g.fillStyle(COLOR.ink).fillCircle(0, 0, r + 5).fillStyle(color).fillCircle(0, 0, r);
        return g.fillStyle(0xffffff, 0.9).fillCircle(r * 0.25, 0, r * 0.45);
      }
    }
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
}
