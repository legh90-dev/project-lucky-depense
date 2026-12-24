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
  hpGrowth: 1.24,
  bossHpGrowth: 1.22,
  /** 이 웨이브 이후로는 상위 등급 영웅의 성장에 맞춰 체력이 추가로 증가한다 */
  lateWave: 9,
  lateHpBonus: 0.68,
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
  /** 웨이브마다 몬스터·보스가 기사와 지원 영웅에게 주는 피해가 늘어나는 비율 */
  powerPerWave: 0.13,
  /** 몬스터가 기사를 공격하는 거리, 준비 동작(초), 피할 수 있는 여유 거리, 다음 공격까지(초) */
  strikeRange: 85,
  strikeWindup: 0.45,
  strikeReach: 115,
  strikeCooldown: 1.7,
  /** 공격을 마친 보스의 빈틈에 추가로 들어가는 피해 비율 */
  openingBonus: 0.35,
  /** 지원 영웅이 기절해 있는 시간(초) */
  heroDownSeconds: 7,
  startGold: 200,
  summonCost: 20,
  /** 임시 자동 골드 수입 */
  goldPerSecond: 5,
  boardCols: 3,
  boardRows: 3,
  mergeCount: 3,
} as const;

export const BOARD_SIZE = BALANCE.boardCols * BALANCE.boardRows;
