import Phaser from 'phaser';
import type { SkillDef } from '../data/skills';
import { COLOR, addText, bake, drawPanel } from './theme';

export const SKILL_W = 188, SKILL_H = 160;

/** 기사 스킬 버튼: 아이콘·이름·쿨타임·해금 여부. 누르는 즉시 발동한다. */
export class SkillButton extends Phaser.GameObjects.Container {
  private readonly face: Phaser.GameObjects.Image;
  private readonly icon: Phaser.GameObjects.Image;
  private readonly cover: Phaser.GameObjects.Image;
  private readonly timer: Phaser.GameObjects.Text;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly duration: Phaser.GameObjects.Rectangle;
  private wasReady = true;
  private shownCount = '';
  private shownCover = -1;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly skill: SkillDef, onUse: () => void) {
    super(scene, x, y);
    const w = SKILL_W, h = SKILL_H;
    this.face = scene.add.image(0, 0, this.faceTexture(true));
    this.icon = scene.add.image(0, -22, 'icons', skill.icon).setDisplaySize(104, 104);
    const name = addText(scene, 0, 54, skill.name, 33, '#ffffff', 7).setOrigin(0.5);
    this.cover = scene.add.image(0, 0, bake(scene, 'skill-cover', 0, 0, w, h, (g) => g.fillStyle(0x150f30, 0.68).fillRoundedRect(0, 0, w, h - 10, 30))).setVisible(false);
    this.timer = addText(scene, 0, -20, '', 64, '#ffffff', 11).setOrigin(0.5);
    this.duration = scene.add.rectangle(-w / 2 + 22, -h / 2 + 18, w - 44, 10, 0xffe27a).setOrigin(0, 0.5).setVisible(false);
    this.glow = scene.add.image(0, 0, bake(scene, 'skill-glow', -8, -8, w + 16, h + 16, (g) => g.lineStyle(9, 0xffffff).strokeRoundedRect(0, 0, w, h, 32))).setAlpha(0);
    this.add([this.face, this.icon, this.cover, name, this.timer, this.duration, this.glow]);
    this.setSize(w, h).setInteractive({ useHandCursor: true });
    // 액션 스킬이므로 손을 뗄 때가 아니라 누르는 순간 발동한다
    this.on('pointerdown', onUse);
    scene.add.existing(this);
  }

  /** 발동 성공: 눌림과 번쩍임 */
  playUse(): void {
    this.scene.tweens.killTweensOf(this);
    this.setScale(0.86);
    this.scene.tweens.add({ targets: this, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.shine(1.18);
  }

  /** 쓸 수 없을 때: 좌우로 흔들린다 */
  playDenied(): void {
    if (this.scene.tweens.isTweening(this.icon)) return;
    this.scene.tweens.add({ targets: this.icon, x: { from: -7, to: 7 }, duration: 45, yoyo: true, repeat: 2, onComplete: () => this.icon.setX(0) });
  }

  /** active: 지속 효과가 남은 비율 (0 이면 꺼짐) */
  refresh(level: number, cooldown: number, down: boolean, active: number): void {
    const locked = level < this.skill.unlockLevel, ready = !locked && !down && cooldown <= 0;
    this.face.setTexture(this.faceTexture(ready));
    this.icon.setTint(locked ? 0x6a6590 : 0xffffff);
    const ratio = locked ? 0 : Math.min(1, cooldown / this.skill.cooldown);
    const text = locked ? `Lv.${this.skill.unlockLevel}` : cooldown <= 0 ? '' : cooldown < 1 ? cooldown.toFixed(1) : String(Math.ceil(cooldown));
    if (text !== this.shownCount) {
      this.shownCount = text;
      this.timer.setText(text).setFontSize(locked ? 44 : 64);
    }
    const cover = Math.round(ratio * SKILL_H);
    if (cover !== this.shownCover) {
      this.shownCover = cover;
      this.cover.setVisible(cover > 0).setCrop(0, SKILL_H - cover, SKILL_W, cover);
    }
    this.duration.setVisible(active > 0).setScale(active, 1);
    if (ready && !this.wasReady) this.shine(1.08);
    this.wasReady = ready;
  }

  private shine(scale: number): void {
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.setAlpha(1).setScale(1);
    this.scene.tweens.add({ targets: this.glow, alpha: 0, scale, duration: 380, ease: 'Quad.easeOut' });
  }

  private faceTexture(ready: boolean): string {
    return bake(this.scene, `skill-face-${ready}`, -8, -8, SKILL_W + 16, SKILL_H + 16, (g) =>
      drawPanel(g, 0, 0, SKILL_W, SKILL_H, 32, ready ? 0x4b7fe0 : 0x5d5688, { depth: 12, gloss: ready ? 0.2 : 0.08, edge: COLOR.ink }));
  }
}
