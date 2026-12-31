import rules from '../data/prestige.json';
import type { GameState } from './GameStateProvider';
export { rules };
export const newPrestige = () => ({
  cycles: 0,
  souls: 0,
  perks: {} as Record<string, number>,
  bestiary: {} as Record<string, number>,
  peaks: { level: 0, paths: 0, chapters: 0 },
});
export type Prestige = ReturnType<typeof newPrestige>;
export function bonus(s: GameState, id: string) {
  const item = rules.shop.find((i) => i.id === id);
  return item
    ? Math.min(item.cap, s.progress.prestige.perks[id] ?? 0) * item.value
    : 0;
}
export const tier = (s: GameState) =>
  Math.min(s.progress.prestige.cycles, rules.world.cap);
export const strength = (s: GameState) => 1 + tier(s) * rules.world.power;
export const lootChance = (s: GameState) =>
  tier(s) * rules.world.loot + bonus(s, 'loot') / 100;
export const rank = (s: GameState) =>
  rules.ranks.filter((r) => r.from <= s.progress.prestige.cycles).at(-1)!;
export function eligible(s: GameState) {
  return (
    !s.travel.run &&
    s.hero.hp > 0 &&
    s.hero.level >= rules.level &&
    s.travel.finalBoss
  );
}
export function souls(s: GameState) {
  const q = rules.souls;
  const chapters = Object.entries(s.progress.journal.claimed).filter(
    ([id, done]) => done && /^c\d+$/.test(id),
  ).length;
  const guardians = Object.values(s.travel.trophies).filter(
    (n) => n > 0,
  ).length;
  return (
    q.base +
    Math.floor(Math.max(0, s.hero.level - rules.level) / q.levelsPerSoul) +
    Math.floor(chapters / q.chaptersPerSoul) +
    guardians * q.perGuardian
  );
}
