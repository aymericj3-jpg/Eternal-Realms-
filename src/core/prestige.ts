import type { GameState } from './GameStateProvider';
import { initial } from './world';
import { travel } from './adventure';
import { newProfile } from './progressionModel';
import { eligible, bonus, rules, souls } from './prestigeModel';
import { metrics } from './camp';

// Une transition indépendante de la sauvegarde, sans toucher à la partie source.
export function rebirth(old: GameState): GameState | null {
  if (!eligible(old)) return null;
  const s = initial(old.hero.characterId, old.seed, []);
  const p = s.progress,
    before = old.progress;
  p.prestige = structuredClone(before.prestige);
  const m = metrics(old);
  p.prestige.peaks = { level: m.level, paths: m.paths, chapters: m.chapters };
  p.prestige.cycles++;
  p.prestige.souls += souls(old);
  p.inventory = structuredClone(before.inventory.filter((i) => i.locked));
  p.nextId = before.nextId;
  for (const id of Object.keys(before.heroes))
    p.heroes[id] = { ...newProfile(), statPoints: bonus(s, 'points') };
  p.materials = before.materials;
  p.guild = structuredClone(before.guild);
  p.guild.ready = before.guild.ready.map((v) => Math.max(0, v - old.time));
  p.guild.claimed = -1;
  p.arena = structuredClone(before.arena);
  p.camp = structuredClone(before.camp);
  p.journal = structuredClone(before.journal);
  p.journal.tracked = 'c1';
  p.journal.readyAt = 0;
  // Conserver les missions périodiques et leurs limites, sans rejouer leurs récompenses.
  for (const map of [p.journal.claimed, p.journal.counts])
    for (const key of Object.keys(map)) if (/^c\d+$/.test(key)) delete map[key];
  s.kills = old.kills;
  s.deaths = old.deaths;
  const { tickets, stamp, day, spent, daily, ai, bonds, favorites } =
    old.travel;
  Object.assign(
    s.travel,
    structuredClone({
      tickets,
      stamp,
      day,
      spent,
      daily,
      ai,
      bonds,
      favorites,
    }),
  );
  travel(s, 0);
  return s;
}
export function buy(old: GameState, id: string): GameState | null {
  const item = rules.shop.find((r) => r.id === id);
  const p = old.progress.prestige;
  if (
    !item ||
    !p.cycles ||
    p.souls < item.cost ||
    (p.perks[id] ?? 0) >= item.cap
  )
    return null;
  const s = structuredClone(old),
    next = s.progress.prestige;
  next.souls -= item.cost;
  next.perks[id] = (next.perks[id] ?? 0) + 1;
  if (id === 'points')
    for (const hero of Object.values(s.progress.heroes))
      hero.statPoints += item.value;
  return s;
}
