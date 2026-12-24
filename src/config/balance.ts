/** 게임 밸런스 수치. 기획 조정은 이 파일에서 한다. */
export const BALANCE = {
  kingdomMaxHp: 100,
  startWave: 1,
  startGold: 200,
  summonCost: 20,
  /** 임시: 전투 보상이 구현되기 전까지 사용하는 초당 골드 수입 */
  goldPerSecond: 5,
  boardCols: 3,
  boardRows: 3,
  mergeCount: 3,
} as const;

export const BOARD_SIZE = BALANCE.boardCols * BALANCE.boardRows;
