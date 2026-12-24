import Phaser from 'phaser';
import { monsterTexture } from '../config/assets';
import { FIELD, PATH, heroPoint, type Point } from '../config/battlefield';
import { GAME_WIDTH } from '../config/layout';
import type { Monster } from '../core/Battle';
import type { HeroDef } from '../data/heroes';
import { COLOR, bake } from './theme';

interface MonsterSprite {
  image: Phaser.GameObjects.Image;
  scale: number;
  flashUntil: number;
  /** 걷는 모습의 시작 위상 */
  phase: number;
}

/** 전장: 길, 차원문, 몬스터, 체력바. 전투 좌표(1000×600)를 화면 좌표로 바꾸는 유일한 곳이다. */
export class BattleView {
  private readonly road: Phaser.GameObjects.Image;
  private readonly rangeRing: Phaser.GameObjects.Graphics;
  private readonly portal: Phaser.GameObjects.Image;
  private readonly layer: Phaser.GameObjects.Container;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly sprites = new Map<number, MonsterSprite>();
  private top = 0;
  private scaleY = 1;
  private readonly scaleX = GAME_WIDTH / FIELD.width;

  constructor(private readonly scene: Phaser.Scene) {
    this.road = scene.add.image(0, 0, '__DEFAULT').setOrigin(0);
    this.rangeRing = scene.add.graphics();
    this.portal = scene.add.image(0, 0, 'bg-portal').setOrigin(0.5, 0.92);
    this.layer = scene.add.container(0, 0);
    this.bars = scene.add.graphics();
  }

  layout(top: number, height: number): void {
    this.top = top;
    this.scaleY = height / FIELD.height;
    const start = this.toScreen(PATH[0]!);
    this.portal.setPosition(start.x - 8, start.y + 34).setDisplaySize(130, 162);
    // 화면 비율마다 길 모양이 달라지므로 높이를 키에 넣고, 이전 비율의 텍스처는 버린다
    const old = this.road.texture.key, h = Math.ceil(height), key = `road-${h}`;
    bake(this.scene, key, 0, top, GAME_WIDTH, h, (g) => this.drawRoad(g));
    this.road.setTexture(key).setY(top);
    if (old !== key && old.startsWith('road-')) this.scene.textures.remove(old);
  }

  toScreen(p: Point): Point {
    return { x: p.x * this.scaleX, y: this.top + p.y * this.scaleY };
  }

  /** 범위 공격 반경의 화면 크기 (가로 기준) */
  radius(r: number): number {
    return r * this.scaleX;
  }

  screenPointOf(uid: number): Point | null {
    const s = this.sprites.get(uid);
    return s ? { x: s.image.x, y: s.image.y - s.image.displayHeight * 0.45 } : null;
  }

  sync(monsters: readonly Monster[], now: number): void {
    const alive = new Set<number>();
    this.bars.clear();
    for (const m of monsters) {
      alive.add(m.uid);
      const s = this.sprites.get(m.uid) ?? this.createSprite(m);
      const p = this.toScreen(m);
      const dx = p.x - s.image.x;
      if (Math.abs(dx) > 0.3) s.image.setFlipX(dx < 0);
      // 이동 거리에 맞춰 통통 튀며 걷는다 (감속되면 걸음도 느려진다)
      const step = Math.sin(m.distance * 0.085 + s.phase);
      const squash = 1 + step * 0.05;
      s.image.setPosition(p.x, p.y + 30 - Math.abs(step) * 9).setAngle(step * 4).setScale(s.scale * (2 - squash), s.scale * squash);
      if (now < s.flashUntil) s.image.setTintFill(0xffffff);
      else if (m.slowFactor < 1) s.image.setTint(0x7fc8ff);
      else s.image.clearTint();
      this.drawHpBar(m, p.x, p.y + 30 - m.def.size - 12);
    }
    for (const [uid, s] of this.sprites) {
      if (alive.has(uid)) continue;
      s.image.destroy();
      this.sprites.delete(uid);
    }
    // 아래쪽(가까운 쪽)에 있는 몬스터가 앞에 그려지게 한다
    this.layer.sort('y');
  }

  flash(uid: number, now: number): void {
    const s = this.sprites.get(uid);
    if (s) s.flashUntil = now + 70;
  }

  showRange(hero: HeroDef | null, slot: number): void {
    this.rangeRing.clear();
    if (!hero) return;
    const c = this.toScreen(heroPoint(slot));
    const w = hero.range * 2 * this.scaleX, h = hero.range * 2 * this.scaleY;
    this.rangeRing.fillStyle(0xffffff, 0.16).fillEllipse(c.x, c.y, w, h, 64);
    this.rangeRing.lineStyle(6, 0xffffff, 0.75).strokeEllipse(c.x, c.y, w, h, 64);
  }

  private createSprite(m: Monster): MonsterSprite {
    const image = this.scene.add.image(0, 0, monsterTexture(m.def.id)).setOrigin(0.5, 0.93).setDisplaySize(m.def.size, m.def.size);
    this.layer.add(image);
    const s: MonsterSprite = { image, scale: image.scaleX, flashUntil: 0, phase: m.uid };
    image.setPosition(this.toScreen(m).x, 0);
    this.sprites.set(m.uid, s);
    return s;
  }

  private drawHpBar(m: Monster, x: number, y: number): void {
    // 보스 체력은 상단 상태줄에 크게 표시한다
    if (m.hp >= m.maxHp || m.def.boss) return;
    const w = 78, h = 12;
    this.bars.fillStyle(COLOR.ink).fillRect(x - w / 2 - 4, y - 4, w + 8, h + 8);
    this.bars.fillStyle(COLOR.red).fillRect(x - w / 2, y, w * Math.max(0, m.hp / m.maxHp), h);
  }

  private drawRoad(g: Phaser.GameObjects.Graphics): void {
    const points = PATH.map((p) => this.toScreen(p));
    const width = Math.min(112, 128 * this.scaleY + 10);
    for (const [extra, color] of [[14, 0xb58d55], [0, 0xecd3a0]] as const) {
      const w = width + extra;
      g.fillStyle(color);
      points.forEach((p, i) => {
        if (i < points.length - 1) g.fillCircle(p.x, p.y, w / 2);
        const q = points[i + 1];
        if (!q) return;
        if (p.y === q.y) g.fillRect(Math.min(p.x, q.x), p.y - w / 2, Math.abs(q.x - p.x), w);
        else g.fillRect(p.x - w / 2, p.y, w, q.y - p.y);
      });
    }
    // 진행 방향 화살표
    g.fillStyle(0xcfae74);
    points.slice(1).forEach((q, i) => {
      const p = points[i]!, len = Math.hypot(q.x - p.x, q.y - p.y);
      const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
      for (let d = 110; d < len - 60; d += 130) {
        const x = p.x + ux * d, y = p.y + uy * d, r = 13;
        g.fillTriangle(x + ux * r, y + uy * r, x - ux * r - uy * r, y - uy * r + ux * r, x - ux * r + uy * r, y - uy * r - ux * r);
      }
    });
  }
}
