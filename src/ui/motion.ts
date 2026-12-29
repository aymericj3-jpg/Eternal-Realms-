// Le rendu suit les deux derniers états sans modifier les coordonnées de combat.
export function interpolate<T extends { x: number; y: number; hp: number }>(
  current: T,
  previous: T | undefined,
  alpha: number,
): T {
  if (!previous || previous.hp <= 0 || current.hp <= 0) return current;
  const dx = current.x - previous.x,
    dy = current.y - previous.y;
  // Une charge ou une téléportation doit rester instantanée.
  if ((!dx && !dy) || dx * dx + dy * dy > 24 * 24) return current;
  return { ...current, x: previous.x + dx * alpha, y: previous.y + dy * alpha };
}
