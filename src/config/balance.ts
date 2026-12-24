/** 게임 밸런스 수치. 기획 조정은 이 파일에서 한다. (영웅·몬스터·웨이브 개별 수치는 data/) */
export const BALANCE = {
  kingdomMaxHp: 100,
  startWave: 1,
  finalWave: 20,
  bossEvery: 5,
  /** 첫 웨이브 전 준비 시간(초) */
  firstPrepareSeconds: 10,
  /** 웨이브 사이 준비 시간(초) */
  prepareSeconds: 5,
  /** 웨이브마다 체력에 곱해지는 배율 */
  hpGrowth: 1.2,
  bossHpGrowth: 1.178,
  /** 이 웨이브 이후로는 상위 등급 영웅의 성장에 맞춰 체력이 추가로 증가한다 */
  lateWave: 9,
  lateHpBonus: 0.43,
  /** 치명타 피해 배율 */
  critMultiplier: 2,
  /** 지원 효과 중첩 상한 */
  maxAttackBonus: 0.48,
  maxGuard: 0.5,
  /** 보스에게는 감속이 절반만 적용된다 */
  bossSlowResist: 0.5,
  /** 보스가 차원문 앞에서 포효하며 멈춰 있는 시간(초) */
  bossEntrance: 1.4,
  /** 성문 앞에 멈춰 선 시간과, 그 뒤 공격 준비 동작 시간(초). 준비가 끝나는 순간 왕국이 피해를 입는다 */
  gatePause: 0.3,
  gateWindup: 0.55,
  startGold: 200,
  summonCost: 20,
  /** 임시 자동 골드 수입 */
  goldPerSecond: 5,
  boardCols: 3,
  boardRows: 3,
  mergeCount: 3,
} as const;

export const BOARD_SIZE = BALANCE.boardCols * BALANCE.boardRows;
