import { HEROES } from '../data/heroes';
import { MONSTERS } from '../data/monsters';
import { FX_CELL, frameSizeOf } from './animations';

export interface ImageAsset {
  key: string;
  /** public/ 기준 상대 경로. png·webp·jpg·svg 모두 가능 */
  path: string;
  /** svg 일 때만 사용하는 렌더링 크기 */
  svgSize?: { width: number; height: number };
}
export interface SheetAsset {
  key: string;
  path: string;
  frame: { frameWidth: number; frameHeight: number };
}

/** 영웅·몬스터의 스프라이트시트 키 */
export const spriteKey = (id: string): string => `sprite-${id}`;

/** 한 장짜리 이미지 */
export const IMAGE_ASSETS: readonly ImageAsset[] = [
  { key: 'bg-field', path: 'assets/background/field.svg', svgSize: { width: 1080, height: 3400 } },
  { key: 'bg-castle', path: 'assets/background/castle.svg', svgSize: { width: 900, height: 600 } },
  { key: 'bg-portal', path: 'assets/background/portal.svg', svgSize: { width: 240, height: 300 } },
  { key: 'bg-map', path: 'assets/background/map.webp' },
  { key: 'bg-tree', path: 'assets/background/tree.webp' },
  { key: 'bg-bush', path: 'assets/background/bush.webp' },
  { key: 'bg-rock', path: 'assets/background/rock.webp' },
  { key: 'icon-coin', path: 'assets/ui/coin.svg', svgSize: { width: 96, height: 96 } },
  { key: 'icon-heart', path: 'assets/ui/heart.svg', svgSize: { width: 96, height: 96 } },
  { key: 'icon-summon', path: 'assets/ui/summon.svg', svgSize: { width: 96, height: 96 } },
];

const square = (size: number) => ({ frameWidth: size, frameHeight: size });

/**
 * 여러 동작이 들어 있는 스프라이트시트. 칸 배치와 동작 순서는 config/animations.ts 에 있다.
 * 같은 규격으로 그린 정식 그림을 같은 파일 이름으로 덮어쓰면 코드 수정 없이 교체된다.
 */
export const SHEET_ASSETS: readonly SheetAsset[] = [
  { key: 'fx', path: 'assets/fx/effects.webp', frame: square(FX_CELL) },
  { key: 'bg-torch', path: 'assets/background/torch.webp', frame: { frameWidth: 80, frameHeight: 170 } },
  { key: 'icons', path: 'assets/ui/icons.webp', frame: square(128) },
  ...['knight', ...HEROES.map((h) => h.id), ...Object.keys(MONSTERS)].map((id) => ({
    key: spriteKey(id), path: `assets/sprites/${id}.webp`, frame: square(frameSizeOf(id)),
  })),
];
