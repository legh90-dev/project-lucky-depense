import type { Modifiers } from './modifiers';

/**
 * 장비의 데이터 형식. MVP 0.4 에는 획득·합성·화면이 없고, 저장 형식과 능력치 연결만 정해 둔다.
 * 장착된 장비의 modifiers 는 지금도 기사 능력치 계산에 포함된다 (core/Profile.ts).
 */
export type EquipmentSlot = 'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'accessory';
export type EquipmentGrade = 'common' | 'advanced' | 'rare' | 'heroic' | 'legendary' | 'mythic';

export interface EquipmentItem {
  uid: string;
  slot: EquipmentSlot;
  grade: EquipmentGrade;
  /** 기본 능력치와 추가 옵션을 합친 효과 */
  modifiers: Partial<Modifiers>;
}
