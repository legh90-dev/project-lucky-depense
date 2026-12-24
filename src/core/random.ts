/** 0 이상 1 미만의 난수를 반환하는 함수. 테스트에서는 고정 값을 주입한다. */
export type Rng = () => number;

export function pick<T>(items: readonly T[], rng: Rng): T {
  if (items.length === 0) throw new Error('pick: 빈 목록');
  return items[Math.floor(rng() * items.length)]!;
}

export function pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number, rng: Rng): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll < 0) return item;
  }
  return items[items.length - 1]!;
}
