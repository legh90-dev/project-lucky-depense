/** 스프라이트시트 생성: npm run assets  →  public/assets/{sprites,fx,background}/*.webp */
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { DEFS } from './defs.mjs';
import { HERO_SHEETS } from './heroes.mjs';
import { ICONS, ICON_CELL } from './icons.mjs';
import { KNIGHT_FRAMES } from './knight.mjs';
import { MONSTER_SHEETS } from './monsters.mjs';
import { FX_CELL, FX_ROWS } from './fx.mjs';
import { SCENERY } from './scenery.mjs';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/assets');
/** src/config/animations.ts 의 순서와 같아야 한다 */
const HERO_CLIPS = [['idle', 6], ['attack', 10], ['hit', 2], ['death', 6]];
const MONSTER_CLIPS = [['walk', 8], ['idle', 4], ['attack', 6], ['hit', 2], ['death', 4]];
const COLS = 8;

async function save(path, w, h, body, quality = 92) {
  const file = resolve(OUT, `${path}.webp`);
  mkdirSync(dirname(file), { recursive: true });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${DEFS}${body}</svg>`;
  const info = await sharp(Buffer.from(svg), { limitInputPixels: false }).webp({ quality, alphaQuality: 95, effort: 5 }).toFile(file);
  console.log(`${path}.webp`.padEnd(34), `${w}x${h}`.padEnd(11), `${(info.size / 1024).toFixed(0)}KB`);
}
/** 프레임마다 별도 svg 로 감싸서 옆 칸으로 넘치지 않게 자른다 */
const cell = (i, size, body, ox = size / 2, oy = size - 24) =>
  `<svg x="${(i % COLS) * size}" y="${Math.floor(i / COLS) * size}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g transform="translate(${ox} ${oy})">${body}</g></svg>`;

function sheet(char, clips, size, id) {
  const frames = clips.flatMap(([name, count]) => {
    const list = char.frames[name];
    if (list?.length !== count) throw new Error(`${id}.${name}: ${list?.length}장 (필요 ${count}장)`);
    return list;
  });
  return save(`sprites/${id}`, COLS * size, Math.ceil(frames.length / COLS) * size, frames.map((b, i) => cell(i, size, `<g transform="scale(0.9)">${b}</g>`)).join(''));
}
const knight = () => save('sprites/knight', COLS * 256, Math.ceil(KNIGHT_FRAMES.length / COLS) * 256, KNIGHT_FRAMES.map((b, i) => cell(i, 256, `<g transform="scale(0.9)">${b}</g>`)).join(''));
const icons = () => save('ui/icons', ICON_CELL * COLS, ICON_CELL * Math.ceil(ICONS.length / COLS), ICONS.map((b, i) => cell(i, ICON_CELL, b, ICON_CELL / 2, ICON_CELL / 2)).join(''));
await Promise.all([
  knight(), icons(),
  ...Object.entries(HERO_SHEETS).map(([id, c]) => sheet(c, HERO_CLIPS, 256, id)),
  ...Object.entries(MONSTER_SHEETS).map(([id, c]) => sheet(c, MONSTER_CLIPS, id === 'demonlord' ? 384 : 256, id)),
  save('fx/effects', FX_CELL * COLS, FX_CELL * FX_ROWS.length, FX_ROWS.flatMap((row, r) => row.map((b, c) => cell(r * COLS + c, FX_CELL, b, FX_CELL / 2, FX_CELL / 2))).join('')),
  ...SCENERY.map(({ path, w, h, body, quality }) => save(path, w, h, body, quality)),
]);
