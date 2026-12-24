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
  /** 전장이 차지하는 화면 영역 */
  field: { top: number; height: number };
  board: { top: number; scale: number };
  bottomPanelY: number;
  backgroundY: number;
}

/** 위에서부터 상단바 → 전투 상태줄 → 전장 → 성벽·배치판 → 하단 패널 순서로 쌓는다. */
export function computeLayout(height: number, boardWidth: number, boardHeight: number): ScreenLayout {
  const topBarY = SCREEN_MARGIN;
  const statusY = topBarY + TOP_BAR_HEIGHT + 14;
  const fieldTop = statusY + STATUS_HEIGHT;
  const bottomPanelY = height - BOTTOM_PANEL_HEIGHT - SCREEN_MARGIN;
  const area = bottomPanelY - 22 - fieldTop;
  const minField = 400;
  const scale = Math.min(1, (area - minField) / boardHeight, (GAME_WIDTH - 2 * SCREEN_MARGIN) / boardWidth);
  const fieldHeight = area - boardHeight * scale;
  return {
    topBarY,
    statusY,
    field: { top: fieldTop, height: fieldHeight },
    board: { top: fieldTop + fieldHeight, scale },
    bottomPanelY,
    backgroundY: fieldTop + 10 - BG_HORIZON,
  };
}
