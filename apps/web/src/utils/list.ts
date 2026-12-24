/** from 자리의 것을 to 자리로 옮긴다. 없는 자리면 그대로 둔다 */
export const moveItem = <T>(items: T[], from: number, to: number): T[] => {
  if (from === to || !(from in items) || !(to in items)) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** id가 같은 것은 처음 것만 남긴다. 순서는 그대로다 */
export const uniqueById = <T extends { id: string }>(items: T[]): T[] => {
  const seen = new Set<string>();
  return items.filter(({ id }) => !seen.has(id) && seen.add(id));
};
