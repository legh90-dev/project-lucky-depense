import Phaser from 'phaser';

export const FONT = 'Jua, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

export const COLOR = {
  ink: 0x3a2438,
  panel: 0x3b3170,
  panelEdge: 0x6c5cc0,
  cream: 0xfff4dc,
  wood: 0xb9743f,
  woodDark: 0x7c4526,
  gold: 0xffc42e,
  green: 0x4cc26a,
  red: 0xff5268,
  disabled: 0x8d88a5,
} as const;

export function addText(
  scene: Phaser.Scene, x: number, y: number, content: string, size: number, color = '#ffffff', stroke = 0,
): Phaser.GameObjects.Text {
  const text = scene.add.text(x, y, content, { fontFamily: FONT, fontSize: `${size}px`, color, padding: { x: 4, y: 6 } });
  if (stroke) text.setStroke('#3a2438', stroke);
  return text;
}

/**
 * 움직이지 않는 도형을 텍스처로 한 번만 그려 둔다. (Graphics 는 매 프레임 다시 계산되어 모바일에서 무겁다)
 * draw 는 (x, y)~(x+w, y+h) 영역에 그리고, 반환값은 텍스처 키다. 같은 키는 재사용한다.
 */
export function bake(
  scene: Phaser.Scene, key: string, x: number, y: number, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void,
): string {
  if (!scene.textures.exists(key)) {
    const g = scene.make.graphics({}, false);
    g.translateCanvas(-x, -y);
    draw(g);
    g.generateTexture(key, Math.ceil(w), Math.ceil(h));
    g.destroy();
  }
  return key;
}

/** 외곽선·아랫면 두께·윗면 광택이 있는 카툰풍 패널 */
export function drawPanel(
  g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, r: number,
  fill: number, options: { edge?: number; depth?: number; gloss?: number } = {},
): void {
  const { edge = COLOR.ink, depth = 10, gloss = 0.14 } = options;
  g.fillStyle(edge).fillRoundedRect(x - 6, y - 6, w + 12, h + 12, r + 6);
  g.fillStyle(shade(fill, 0.68)).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(fill).fillRoundedRect(x, y, w, h - depth, r);
  if (gloss) g.fillStyle(0xffffff, gloss).fillRoundedRect(x + 8, y + 7, w - 16, (h - depth) * 0.4, Math.min(r * 0.7, h * 0.18));
}

export function shade(color: number, factor: number): number {
  const c = Phaser.Display.Color.IntegerToColor(color);
  return Phaser.Display.Color.GetColor(c.red * factor, c.green * factor, c.blue * factor);
}

export const cssColor = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;
