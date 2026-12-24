import { MONSTERS } from '../data/monsters';
import { HEROES } from '../data/heroes';

export interface ImageAsset {
  key: string;
  /** public/ 기준 상대 경로. png·webp·jpg·svg 모두 가능 */
  path: string;
  /** svg 일 때만 사용하는 렌더링 크기 */
  svgSize?: { width: number; height: number };
}

export const monsterTexture = (monsterId: string): string => `monster-${monsterId}`;
export const heroTexture = (heroId: string): string => `hero-${heroId}`;

/**
 * 정식 이미지로 교체하는 방법:
 * 1) public/assets 아래에 파일을 넣고  2) 이 표의 path 만 바꾼다.
 * 영웅은 정사각형, 발끝이 아래쪽에 오는 투명 배경 이미지를 기준으로 한다.
 */
const HERO_IMAGE_PATHS: Record<string, string> = {
  squire: 'assets/heroes/squire.svg',
  archer: 'assets/heroes/archer.svg',
  apprentice: 'assets/heroes/apprentice.svg',
  bomber: 'assets/heroes/bomber.svg',
  paladin: 'assets/heroes/paladin.svg',
  assassin: 'assets/heroes/assassin.svg',
  frostmage: 'assets/heroes/frostmage.svg',
  dragonknight: 'assets/heroes/dragonknight.svg',
};

/** 몬스터는 오른쪽을 바라보는 정사각형 이미지를 기준으로 한다. (왼쪽으로 갈 때 자동 반전) */
const MONSTER_IMAGE_PATHS: Record<string, string> = {
  slime: 'assets/monsters/slime.svg',
  bat: 'assets/monsters/bat.svg',
  goblin: 'assets/monsters/goblin.svg',
  skeleton: 'assets/monsters/skeleton.svg',
  golem: 'assets/monsters/golem.svg',
  demonlord: 'assets/monsters/demonlord.svg',
};

export const IMAGE_ASSETS: readonly ImageAsset[] = [
  { key: 'bg-field', path: 'assets/background/field.svg', svgSize: { width: 1080, height: 3400 } },
  { key: 'bg-castle', path: 'assets/background/castle.svg', svgSize: { width: 900, height: 600 } },
  { key: 'bg-wall', path: 'assets/background/wall.svg', svgSize: { width: 1032, height: 150 } },
  { key: 'bg-portal', path: 'assets/background/portal.svg', svgSize: { width: 160, height: 200 } },
  { key: 'icon-coin', path: 'assets/ui/coin.svg', svgSize: { width: 96, height: 96 } },
  { key: 'icon-heart', path: 'assets/ui/heart.svg', svgSize: { width: 96, height: 96 } },
  { key: 'icon-summon', path: 'assets/ui/summon.svg', svgSize: { width: 96, height: 96 } },
  ...HEROES.map((hero) => ({
    key: heroTexture(hero.id),
    path: HERO_IMAGE_PATHS[hero.id] ?? `assets/heroes/${hero.id}.png`,
    svgSize: { width: 256, height: 256 },
  })),
  ...Object.keys(MONSTERS).map((id) => ({
    key: monsterTexture(id),
    path: MONSTER_IMAGE_PATHS[id] ?? `assets/monsters/${id}.png`,
    svgSize: { width: 240, height: 240 },
  })),
];
