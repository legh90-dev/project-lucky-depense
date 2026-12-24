/// <reference types="node" />
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { FX, HERO_CLIPS, KNIGHT_CLIPS, KNIGHT_STRIKE, HERO_LOOKS, MONSTER_CLIPS, MONSTER_LOOKS, MONSTER_STRIKE, SPIN_STRIKE } from '../src/config/animations';
import { IMAGE_ASSETS, SHEET_ASSETS } from '../src/config/assets';
import { BOARD_SIZE } from '../src/config/balance';
import { PATH, heroPoint } from '../src/config/battlefield';
import { CARDS } from '../src/data/cards';
import { HEROES } from '../src/data/heroes';
import { MONSTERS } from '../src/data/monsters';
import { SKILLS } from '../src/data/skills';
// @ts-expect-error 타입이 없는 생성 도구
import { MAP_PATH, MAP_SLOTS } from '../tools/sprites/scenery.mjs';

const COLS = 8;
const rowsOf = (key: string) => (key === 'sprite-knight' ? 7 : 3);

describe('이미지 에셋', () => {
  it('등록된 이미지가 모두 있다', () => {
    for (const { path } of [...IMAGE_ASSETS, ...SHEET_ASSETS]) expect(existsSync(`public/${path}`), path).toBe(true);
  });
  it('캐릭터 시트의 크기가 규격과 같다', async () => {
    for (const { key, path, frame } of SHEET_ASSETS.filter((s) => s.key.startsWith('sprite-'))) {
      const { width, height } = await sharp(`public/${path}`).metadata();
      expect([width, height], key).toEqual([frame.frameWidth * COLS, frame.frameHeight * rowsOf(key)]);
    }
  });
  it('모든 동작 칸에 그림이 있다 (빈 칸으로 깜빡이지 않는다)', async () => {
    for (const { key, path, frame } of SHEET_ASSETS.filter((s) => s.key.startsWith('sprite-'))) {
      const { data, info } = await sharp(`public/${path}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < rowsOf(key) * COLS; i++) {
        const x0 = (i % COLS) * frame.frameWidth, y0 = Math.floor(i / COLS) * frame.frameHeight;
        let filled = 0;
        for (let y = y0; y < y0 + frame.frameHeight; y += 6) {
          for (let x = x0; x < x0 + frame.frameWidth; x += 6) if (data[(y * info.width + x) * 4 + 3]! > 8) filled++;
        }
        // 마지막 칸은 거의 사라진 상태라 비어 있어도 된다
        if (i !== (key === 'sprite-knight' ? 49 : 23)) expect(filled, `${key} ${i}번 칸`).toBeGreaterThan(20);
      }
    }
  });
  it('모든 영웅·몬스터에 동작 정보가 있고, 타격 프레임이 공격 동작 안에 있다', () => {
    for (const h of HEROES) {
      const { strikes } = HERO_LOOKS[h.style];
      expect(strikes, h.id).toHaveLength(h.strikes?.count ?? 1);
      expect(Math.max(...strikes)).toBeLessThan(HERO_CLIPS.attack.count);
    }
    expect(Object.keys(MONSTER_LOOKS).sort()).toEqual(Object.keys(MONSTERS).sort());
    expect(MONSTER_STRIKE[0]).toBeLessThan(MONSTER_CLIPS.attack.count);
  });
  it('기사 알렌의 동작이 시트 안에 겹치지 않고 들어 있다', () => {
    const cells = Object.values(KNIGHT_CLIPS).flatMap((c) => Array.from({ length: c.count }, (_, i) => c.start + i));
    expect(new Set(cells).size).toBe(cells.length);
    expect(Math.max(...cells)).toBe(rowsOf('sprite-knight') * COLS - 1);
    expect(KNIGHT_CLIPS.attack.count).toBe(KNIGHT_CLIPS.runAttack.count);
    expect(KNIGHT_STRIKE[0]).toBeLessThan(KNIGHT_CLIPS.attack.count);
    expect(SPIN_STRIKE[0]).toBeLessThan(KNIGHT_CLIPS.spin.count);
  });
  it('모든 스킬과 강화 카드에 서로 다른 아이콘이 있다', async () => {
    const icons = [...SKILLS, ...CARDS].map((x) => x.icon);
    expect(new Set(icons).size).toBe(icons.length);
    const { width, height } = await sharp('public/assets/ui/icons.webp').metadata();
    expect(Math.max(...icons)).toBeLessThan((width! / 128) * (height! / 128));
  });
  it('이펙트 시트에 모든 줄이 들어 있다', async () => {
    const { width, height } = await sharp('public/assets/fx/effects.webp').metadata();
    expect(width).toBe(192 * COLS);
    expect(height).toBeGreaterThanOrEqual((Math.max(...Object.values(FX).map((f) => f.row)) + 1) * 192);
  });
  it('맵 그림의 길과 자리가 전투 좌표와 일치한다', () => {
    PATH.slice(0, 3).forEach((p, i) => expect([p.x, p.y]).toEqual(MAP_PATH[i]));
    expect(PATH.at(-1)!.y).toBe(MAP_PATH.at(-1)[1]);
    for (let i = 0; i < BOARD_SIZE; i++) expect([heroPoint(i).x, heroPoint(i).y]).toEqual(MAP_SLOTS[i]);
  });
});
