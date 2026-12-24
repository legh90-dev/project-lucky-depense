export type SkillId = 'swordWave' | 'spinSlash' | 'guardianShield';

interface SkillBase {
  id: SkillId;
  name: string;
  /** 해금 레벨 */
  unlockLevel: number;
  /** 재사용 대기 시간(초) */
  cooldown: number;
  /** 사용부터 효과가 나올 때까지의 준비 동작(초) */
  windup: number;
  /** ui/icons 시트의 칸 번호 */
  icon: number;
}
export type SkillDef = SkillBase & (
  | { kind: 'wave'; /** 공격력 배율 */ power: number; distance: number; halfWidth: number; speed: number }
  | { kind: 'spin'; power: number; radius: number }
  | { kind: 'shield'; /** 받는 피해 감소 비율 */ guard: number; seconds: number }
);

/** 기사 알렌의 액티브 스킬. 수치 조정은 이 표에서만 한다. */
export const SKILLS: readonly SkillDef[] = [
  { id: 'swordWave', kind: 'wave', name: '검기', unlockLevel: 10, cooldown: 8, windup: 0.16, icon: 0, power: 2, distance: 620, halfWidth: 72, speed: 1100 },
  { id: 'spinSlash', kind: 'spin', name: '회전 베기', unlockLevel: 20, cooldown: 12, windup: 0.14, icon: 1, power: 2.5, radius: 185 },
  { id: 'guardianShield', kind: 'shield', name: '수호의 방패', unlockLevel: 1, cooldown: 20, windup: 0, icon: 2, guard: 0.5, seconds: 5 },
];
