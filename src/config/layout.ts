/** 모든 UI 는 가로 1080 기준 좌표를 쓰고, 세로 길이만 기기 비율에 맞춰 늘어난다. */
export const GAME_WIDTH = 1080;
const MIN_HEIGHT = 1620; // 3:2 보다 짧은 화면(태블릿·PC)은 좌우 여백으로 처리
const MAX_HEIGHT = 2480;

export const TOP_BAR_HEIGHT = 156;
export const BOTTOM_PANEL_HEIGHT = 372;
export const STATUS_HEIGHT = 84;
export const SCREEN_MARGIN = 24;
/** 배경 이미지에서 지평선이 있는 y 좌표 */
const BG_HORIZON = 900;

export function gameHeightFor(viewWidth: number, viewHeight: number): number {
  const height = (GAME_WIDTH * viewHeight) / Math.max(1, viewWidth);
  return Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, height)));
}

export interface ScreenLayout {
  topBarY: number;
  statusY: number;
  /** 전투 맵(전장 좌표 전체)이 놓이는 화면 영역 */
  map: { top: number; height: number };
  bannerY: number;
  toastY: number;
  bottomPanelY: number;
  backgroundY: number;
}

/** 길 위쪽에 보스가 설 수 있도록 상태줄과 맵 사이에 비워 두는 높이 */
const MAP_HEADROOM = 96;
/** 화면이 길어도 맵이 세로로 늘어져 보이지 않게 하는 상한. 남는 공간은 하늘이 된다 */
const MAX_MAP_HEIGHT = 1420;

/** 위에서부터 상단바 → 전투 상태줄 → 전투 맵 → 하단 패널 순서로 쌓는다. */
export function computeLayout(height: number): ScreenLayout {
  const topBarY = SCREEN_MARGIN;
  const statusY = topBarY + TOP_BAR_HEIGHT + 14;
  const areaTop = statusY + STATUS_HEIGHT;
  const bottomPanelY = height - BOTTOM_PANEL_HEIGHT - SCREEN_MARGIN;
  const mapBottom = bottomPanelY - 4;
  const mapHeight = Math.min(MAX_MAP_HEIGHT, mapBottom - areaTop - MAP_HEADROOM);
  const top = mapBottom - mapHeight;
  return {
    topBarY,
    statusY,
    map: { top, height: mapHeight },
    bannerY: areaTop + 100,
    toastY: bottomPanelY - 74,
    bottomPanelY,
    backgroundY: top - 26 - BG_HORIZON,
  };
}
