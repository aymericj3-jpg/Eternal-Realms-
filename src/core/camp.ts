import { bonus } from './prestigeModel';
import config from '../data/camp.json';
import type { GameState } from './GameStateProvider';
import { addXp, xpToNext } from './progression';
import { activeProfile } from './progressionModel';
export { config };
import { petFor } from './campModel';
export const dayAt = (now: number) => Math.floor(now / 86400000);
export function selectPet(s: GameState, id: string) {
  if (id !== '' && !config.pets.some((p) => p.id === id && s.kills >= p.kills))
    return false;
  s.progress.camp.pet = id;
  return true;
}
export function daily(s: GameState, now: number) {
  const c = s.progress.camp,
    day = dayAt(now);
  if (!Number.isFinite(now) || day <= c.day || now < c.lastSeen) return false;
  const gift = config.daily[c.days % config.daily.length];
  c.day = day;
  c.days++;
  s.progress.gold += gift.gold;
  s.progress.journal.gems += gift.gems;
  return true;
}
export function metrics(s: GameState) {
  const p = s.progress;
  return {
    duels: p.arena.played,
    elo: p.arena.peak,
    cycles: p.prestige.cycles,
    paths: Math.max(
      p.prestige.peaks.paths,
      Object.values(p.heroes).filter((h) => h.specialization).length,
    ),
    kills: s.kills,
    level: Math.max(
      p.prestige.peaks.level,
      ...Object.values(p.heroes).map((h) => h.level),
    ),
    chapters: Math.max(
      p.prestige.peaks.chapters,
      Object.keys(p.journal.claimed).filter(
        (k) => /^c\d+$/.test(k) && p.journal.claimed[k],
      ).length,
    ),
    found: p.camp.found,
    days: p.camp.days,
  };
}
export function unlock(s: GameState, id: string) {
  const a = config.achievements.find((x) => x.id === id),
    p = s.progress,
    m = metrics(s);
  if (
    !a ||
    p.camp.claimed.includes(id) ||
    !(m[a.metric as keyof typeof m] >= a.goal)
  )
    return false;
  p.camp.claimed.push(id);
  p.gold += a.gold;
  p.journal.gems += a.gems;
  return true;
}
// Le temps rémunéré est consommé une seule fois, sans simuler les combats absents.
export function settle(s: GameState, now: number) {
  const p = s.progress,
    c = p.camp,
    previous = c.lastSeen,
    rule = config.offline;
  if (!Number.isFinite(now) || now <= previous) return null;
  c.lastSeen = now;
  if (!previous) return null;
  const minutes = Math.min(
    (rule.hours + bonus(s, 'hours')) * 60,
    Math.floor((now - previous) / 60000),
  );
  if (!minutes) return null;
  const factor = 1 + bonus(s, 'offline') / 100,
    pet = petFor(s),
    hero = activeProfile(s);
  let remaining = -hero.xp;
  for (let level = hero.level; xpToNext(level) > 0; level++)
    remaining += xpToNext(level);
  const xp = Math.min(
    Math.max(0, remaining),
    Math.floor(
      factor *
        minutes *
        (rule.baseXp + rule.xpPerLevel * hero.level) *
        (1 + (pet?.xp ?? 0)),
    ),
  );
  const gold = Math.floor(
      factor * minutes * rule.goldPerMinute * (1 + (pet?.gold ?? 0)),
    ),
    materials = Math.floor((factor * minutes) / rule.minutesPerMaterial);
  const levels = addXp(s, xp);
  p.gold += gold;
  p.materials += materials;
  return { minutes, xp, gold, materials, levels };
}
export type Summary = NonNullable<ReturnType<typeof settle>>;
