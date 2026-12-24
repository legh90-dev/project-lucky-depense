import { KNIGHT, MILESTONES, xpToNext, type LevelMilestone } from '../config/growth';
import type { EquipmentItem, EquipmentSlot } from '../data/equipment';
import { sumModifiers, type Modifiers } from '../data/modifiers';
import { SKILLS, type SkillDef } from '../data/skills';

/**
 * 토벌이 끝나도 유지되는 장기 성장 데이터. JSON 으로 그대로 저장할 수 있는 값만 담는다.
 * 저장소에 쓰는 기능은 아직 없으며, 게임이 켜져 있는 동안(재도전 포함)만 유지된다.
 */
export interface ProfileState {
  version: 1;
  knight: { level: number; xp: number };
  /** 향후 장비 시스템 */
  equipped: Partial<Record<EquipmentSlot, EquipmentItem>>;
  inventory: EquipmentItem[];
}

export const newProfileState = (): ProfileState => ({ version: 1, knight: { level: 1, xp: 0 }, equipped: {}, inventory: [] });

export interface KnightStats {
  attack: number;
  maxHp: number;
  defense: number;
  attacksPerSecond: number;
  critChance: number;
  skillDamage: number;
}

export type Unlock = { type: 'passive'; milestone: LevelMilestone } | { type: 'skill'; skill: SkillDef };

export class Profile {
  constructor(readonly state: ProfileState = newProfileState()) {}

  /** 저장된 값을 되살린다. 형식이 다르거나 손상되었으면 새로 시작한다. */
  static parse(json: string): Profile {
    try {
      const s = JSON.parse(json) as ProfileState;
      const { level, xp } = s.knight;
      if (s.version === 1 && Number.isInteger(level) && level >= 1 && level <= KNIGHT.maxLevel && xp >= 0 && Array.isArray(s.inventory) && s.equipped) return new Profile(s);
    } catch { /* 아래에서 새로 시작 */ }
    return new Profile();
  }
  serialize(): string { return JSON.stringify(this.state); }

  get level(): number { return this.state.knight.level; }
  get xp(): number { return this.state.knight.xp; }
  get isMaxLevel(): boolean { return this.level >= KNIGHT.maxLevel; }
  /** 다음 레벨까지의 진행률 (0~1) */
  get xpRatio(): number { return this.isMaxLevel ? 1 : this.xp / xpToNext(this.level); }

  /** 경험치를 더하고, 오른 레벨마다 새로 얻은 것을 돌려준다 */
  addXp(amount: number): { level: number; unlocks: Unlock[] }[] {
    const k = this.state.knight, gained = [];
    if (this.isMaxLevel) return [];
    k.xp += amount;
    while (!this.isMaxLevel && k.xp >= xpToNext(k.level)) {
      k.xp -= xpToNext(k.level);
      k.level += 1;
      gained.push({ level: k.level, unlocks: unlocksAt(k.level) });
    }
    if (this.isMaxLevel) k.xp = 0;
    return gained;
  }

  /** 레벨 패시브와 장비의 효과 */
  modifiers(): Modifiers {
    return sumModifiers(
      ...MILESTONES.filter((m) => m.level <= this.level).map((m) => m.passive ?? {}),
      ...Object.values(this.state.equipped).map((item) => item.modifiers),
    );
  }
}

export function unlocksAt(level: number): Unlock[] {
  return [
    ...SKILLS.filter((s) => s.unlockLevel === level).map((skill): Unlock => ({ type: 'skill', skill })),
    ...MILESTONES.filter((m) => m.level === level).map((milestone): Unlock => ({ type: 'passive', milestone })),
  ];
}

/** 레벨과 모든 보정을 합친 기사 능력치 */
export function knightStats(level: number, m: Modifiers): KnightStats {
  const { base, perLevel } = KNIGHT, up = level - 1;
  return {
    attack: base.attack * perLevel.attack ** up * (1 + m.knightAttack + m.allAttack),
    maxHp: Math.round(base.maxHp * perLevel.maxHp ** up * (1 + m.knightMaxHp + m.allHp)),
    defense: Math.round((base.defense + perLevel.defense * up) * (1 + m.knightDefense)),
    attacksPerSecond: Math.min(KNIGHT.maxAttacksPerSecond, (base.attacksPerSecond + perLevel.attacksPerSecond * up) * (1 + m.knightAttackSpeed + m.allAttackSpeed)),
    critChance: Math.min(KNIGHT.maxCritChance, base.critChance + m.knightCrit),
    skillDamage: 1 + m.skillDamage,
  };
}
