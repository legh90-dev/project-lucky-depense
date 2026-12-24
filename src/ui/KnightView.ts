import Phaser from 'phaser';
import { FOOT_MARGIN, FX, KNIGHT_CLIPS, KNIGHT_STRIKE, SPIN_STRIKE, SWORD_WAVE, frameSizeOf } from '../config/animations';
import { spriteKey } from '../config/assets';
import type { Point } from '../config/battlefield';
import { KNIGHT } from '../config/growth';
import type { Knight, SwordWave } from '../core/Knight';
import type { SkillDef } from '../data/skills';
import type { MapView } from './MapView';
import { SpriteAnimator } from './SpriteAnimator';
import { COLOR, bake } from './theme';

type State = 'idle' | 'run' | 'attack' | 'skill' | 'hit' | 'down' | 'victory';

/** 직접 조작하는 기사 알렌의 모습. Knight 의 값을 읽어 동작을 고르고, 규칙은 갖지 않는다. */
export class KnightView {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly anim: SpriteAnimator;
  private readonly ring: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Image;
  private readonly bars: Phaser.GameObjects.Graphics;
  /** 검기는 몬스터에 가려지지 않게 캐릭터 위에 그린다 */
  private readonly waveLayer: Phaser.GameObjects.Container;
  private readonly waves = new Map<SwordWave, Phaser.GameObjects.Image>();
  private readonly spare: Phaser.GameObjects.Image[] = [];
  private state: State = 'idle';
  /** 공격 동작이 이동용 그림인지 */
  private attackStart: number = KNIGHT_CLIPS.attack.start;
  private flash = 0;
  private clock = 0;
  private defeated = false;

  constructor(private readonly scene: Phaser.Scene, private readonly map: MapView, private readonly knight: Knight) {
    const size = frameSizeOf('knight');
    this.ring = scene.add.image(0, 0, bake(scene, 'knight-ring', -90, -40, 180, 80, (g) => {
      g.fillStyle(0x38b4ff, 0.3).fillEllipse(0, 0, 150, 58, 40);
      g.lineStyle(10, 0x173a78, 0.8).strokeEllipse(0, 0, 150, 58, 40);
      g.lineStyle(5, 0x8fe0ff, 1).strokeEllipse(0, 0, 150, 58, 40);
    }));
    map.pads.add(this.ring);
    this.sprite = scene.add.image(0, 0, spriteKey('knight'), KNIGHT_CLIPS.idle.start).setOrigin(0.5, (size - FOOT_MARGIN) / size);
    map.actors.add(this.sprite);
    this.bubble = scene.add.image(0, 0, 'fx', FX.shield.row * 8).setVisible(false);
    map.actors.add(this.bubble);
    this.anim = new SpriteAnimator(this.sprite);
    this.anim.play(KNIGHT_CLIPS.idle);
    this.waveLayer = scene.add.container(0, 0);
    this.bars = scene.add.graphics();
  }

  playAttack(target: Point): void {
    this.faceScreen(this.map.toScreen(target).x);
    this.state = 'attack';
    this.attackStart = this.knight.moving ? KNIGHT_CLIPS.runAttack.start : KNIGHT_CLIPS.attack.start;
    this.anim.playAttack(KNIGHT_CLIPS.attack, KNIGHT_STRIKE, KNIGHT.windup, 0, 0.045);
  }

  playSkill(skill: SkillDef): void {
    this.state = 'skill';
    this.attackStart = KNIGHT_CLIPS.attack.start;
    if (skill.kind === 'shield') this.anim.play(KNIGHT_CLIPS.guard);
    else if (skill.kind === 'spin') this.anim.playAttack(KNIGHT_CLIPS.spin, SPIN_STRIKE, skill.windup, 0, 0.05);
    else {
      this.sprite.setFlipX(Math.cos(this.knight.facing) < 0);
      this.anim.playAttack(KNIGHT_CLIPS.attack, KNIGHT_STRIKE, skill.windup);
    }
  }

  playHurt(): void {
    this.flash = 0.07;
    if (this.state !== 'idle' && this.state !== 'run') return;
    this.state = 'hit';
    this.anim.play(KNIGHT_CLIPS.hit);
  }

  playDown(): void {
    this.state = 'down';
    this.anim.play(KNIGHT_CLIPS.death);
  }

  /** 왕국이 무너졌을 때: 다시 일어나지 않는다 */
  playDefeat(): void {
    this.defeated = true;
    if (this.state !== 'down') this.playDown();
  }

  playVictory(): void {
    if (this.state === 'down') return;
    this.state = 'victory';
    this.anim.play(KNIGHT_CLIPS.victory);
  }

  /** 몸통 가운데의 화면 좌표 */
  center(): Point { return { x: this.sprite.x, y: this.sprite.y - 66 * this.sprite.scaleY }; }
  head(): Point { return { x: this.sprite.x, y: this.sprite.y - 165 * this.sprite.scaleY }; }

  update(dt: number): void {
    const k = this.knight, p = this.map.toScreen(k), s = this.map.actorScale * 1.06;
    this.clock += dt;
    this.sprite.setPosition(p.x, p.y).setScale(s);
    this.ring.setPosition(p.x, p.y - 3).setScale(this.map.actorScale).setVisible(!k.isDown && !this.defeated);
    this.animate(dt);
    this.flash -= dt;
    if (this.flash > 0) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();
    // 보호막은 끝나기 1초 전부터 깜빡인다
    const shield = k.shieldSeconds;
    this.bubble.setVisible(shield > 0 && (shield > 1 || Math.floor(shield * 8) % 2 === 0));
    if (shield > 0) this.bubble.setPosition(p.x, p.y + 0.5).setOrigin(0.5, 0.86).setScale(s * 1.02).setFrame(FX.shield.row * 8 + (Math.floor(this.clock * 9) % FX.shield.count), false, false);
    this.drawWaves();
    this.drawBars(shield);
  }

  private animate(dt: number): void {
    const k = this.knight;
    this.anim.update(dt);
    if (this.state === 'victory') return;
    if (this.state === 'down') {
      if (!k.isDown && !this.defeated) this.become('idle');
      return;
    }
    // 이동 공격 그림은 제자리 공격 그림과 칸 구성이 같으므로 시작 칸만 바꾼다
    if (this.state === 'attack' && !this.anim.done) {
      this.anim.shift(this.attackStart - KNIGHT_CLIPS.attack.start);
      return;
    }
    if ((this.state === 'skill' || this.state === 'hit') && !this.anim.done) return;
    if (k.moving && Math.abs(Math.cos(k.facing)) > 0.2) this.sprite.setFlipX(Math.cos(k.facing) < 0);
    const next = k.moving ? 'run' : 'idle';
    if (this.state !== next) this.become(next);
  }

  private become(state: 'idle' | 'run'): void {
    this.state = state;
    this.anim.play(KNIGHT_CLIPS[state]);
  }

  private faceScreen(x: number): void {
    if (Math.abs(x - this.sprite.x) > 12) this.sprite.setFlipX(x < this.sprite.x);
  }

  private drawWaves(): void {
    const { waves } = this.knight;
    for (const [wave, image] of this.waves) {
      if (waves.includes(wave)) continue;
      this.spare.push(image.setVisible(false));
      this.waves.delete(wave);
    }
    for (const w of waves) {
      const image = this.waves.get(w) ?? (this.spare.pop() ?? this.newWave()).setVisible(true);
      this.waves.set(w, image);
      const at = (d: number) => this.map.toScreen({ x: w.origin.x + Math.cos(w.angle) * d, y: w.origin.y + Math.sin(w.angle) * d });
      const a = at(w.travelled), b = at(w.travelled + 10);
      const size = this.map.radius(w.skill.halfWidth) / SWORD_WAVE.halfHeight;
      image.setPosition(a.x, a.y - 30 * this.map.actorScale).setRotation(Math.atan2(b.y - a.y, b.x - a.x)).setScale(size)
        .setAlpha(Math.min(1, (w.skill.distance - w.travelled) / 120 + 0.25));
    }
  }

  private newWave(): Phaser.GameObjects.Image {
    // 앞날이 판정 위치에 오도록 기준점을 앞쪽에 둔다
    const image = this.scene.add.image(0, 0, 'fx', SWORD_WAVE.frame).setOrigin(0.77, 0.5);
    this.waveLayer.add(image);
    return image;
  }

  private drawBars(shield: number): void {
    const k = this.knight, g = this.bars.clear();
    if (k.isDown || this.defeated) return;
    const w = 116, h = 14, x = this.sprite.x - w / 2, y = this.head().y - 16;
    g.fillStyle(COLOR.ink).fillRect(x - 4, y - 4, w + 8, h + 8);
    g.fillStyle(0x241c48).fillRect(x, y, w, h);
    const ratio = k.hp / k.stats.maxHp;
    g.fillStyle(ratio > 0.35 ? 0x5fe07a : COLOR.red).fillRect(x, y, w * ratio, h);
    if (shield <= 0) return;
    const total = this.shieldTotal;
    g.fillStyle(COLOR.ink).fillRect(x - 4, y - 17, w + 8, 13);
    g.fillStyle(0xffe27a).fillRect(x, y - 13, w * Math.min(1, shield / total), 7);
  }

  /** 보호막이 처음 켜졌을 때의 길이 (남은 시간 막대의 기준) */
  shieldTotal = 1;
}
