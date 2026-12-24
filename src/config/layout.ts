/** 모든 UI 는 가로 1080 기준 좌표를 쓰고, 세로 길이만 기기 비율에 맞춰 늘어난다. */
export const GAME_WIDTH = 1080;
const MIN_HEIGHT = 1620; // 3:2 보다 짧은 화면(태블릿·PC)은 좌우 여백으로 처리
const MAX_HEIGHT = 2480;

export const TOP_BAR_HEIGHT = 156;
export const BOTTOM_PANEL_HEIGHT = 410;
export const SCREEN_MARGIN = 24;
/** 배경 이미지에서 지평선이 있는 y 좌표 */
const BG_HORIZON = 900;

export function gameHeightFor(viewWidth: number, viewHeight: number): number {
  const height = (GAME_WIDTH * viewHeight) / Math.max(1, viewWidth);
  return Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, height)));
}

export interface ScreenLayout {
  topBarY: number;
  bottomPanelY: number;
  board: { top: number; scale: number };
  castle: { bottom: number; height: number };
  backgroundY: number;
}

export function computeLayout(height: number, boardWidth: number, boardHeight: number): ScreenLayout {
  const topBarY = SCREEN_MARGIN;
  const bottomPanelY = height - BOTTOM_PANEL_HEIGHT - SCREEN_MARGIN;
  const areaTop = topBarY + TOP_BAR_HEIGHT + 12;
  const areaBottom = bottomPanelY - 24;
  const area = areaBottom - areaTop;

  const minCastle = 190;
  const scale = Math.min(1, (area - minCastle) / boardHeight, (GAME_WIDTH - 2 * SCREEN_MARGIN) / boardWidth);
  const slack = area - boardHeight * scale;
  const boardTop = areaTop + minCastle + (slack - minCastle) * 0.6;
  const castleBottom = boardTop + 14;

  return {
    topBarY,
    bottomPanelY,
    board: { top: boardTop, scale },
    castle: { bottom: castleBottom, height: Math.min(560, castleBottom - areaTop) },
    backgroundY: castleBottom - 40 - BG_HORIZON,
  };
}
