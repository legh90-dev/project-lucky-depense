export interface MonsterDef {
  id: string;
  name: string;
  /** 1웨이브 기준 체력. 웨이브 배율은 data/waves.ts */
  hp: number;
  /** 초당 이동 거리 (전장 좌표) */
  speed: number;
  /** 왕국 도달 시 피해량 */
  damage: number;
  /** 처치 보상 골드 */
  reward: number;
  /** 사망 효과·체력바에 쓰는 대표 색 */
  color: number;
  /** 화면 표시 크기 */
  size: number;
  boss?: boolean;
}

export type MonsterId = 'slime' | 'bat' | 'goblin' | 'skeleton' | 'golem' | 'demonlord';

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  slime: { id: 'slime', name: '초록 슬라임', hp: 60, speed: 85, damage: 5, reward: 2, color: 0x6fd35c, size: 96 },
  bat: { id: 'bat', name: '동굴 박쥐', hp: 42, speed: 150, damage: 4, reward: 2, color: 0x9a6be0, size: 100 },
  goblin: { id: 'goblin', name: '약탈자 고블린', hp: 95, speed: 105, damage: 7, reward: 3, color: 0xe0a13c, size: 106 },
  skeleton: { id: 'skeleton', name: '해골 병사', hp: 150, speed: 85, damage: 9, reward: 4, color: 0xe8e4d8, size: 112 },
  golem: { id: 'golem', name: '바위 골렘', hp: 360, speed: 58, damage: 15, reward: 8, color: 0x8b93a8, size: 134 },
  demonlord: { id: 'demonlord', name: '마왕 바르가스', hp: 1300, speed: 52, damage: 50, reward: 60, color: 0xd8344a, size: 164, boss: true },
};
