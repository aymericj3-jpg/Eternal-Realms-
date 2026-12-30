import data from '../data/quests.json';
import type { GameState } from './GameStateProvider';
import { activeProfile } from './progressionModel';
import { addXp, heroStats } from './progression';
import { character } from './characters';
import { equipmentData, random, generateLoot } from './equipment';
export const { people, offers, quests } = data;
export type Quest = (typeof quests)[number];
import type { Journal } from './progressionModel';
export function refresh(j: Journal, now: number) {
  const day = Math.floor(now / 86400000),
    week = Math.floor((day + 3) / 7);
  if (day <= j.day) return;
  for (const q of quests)
    if (
      q.type === 'Quotidienne' ||
      (q.type === 'Hebdomadaire' && week > j.week)
    ) {
      delete j.counts[q.id];
      delete j.claimed[q.id];
    }
  j.day = day;
  j.week = week;
}
export function active(j: Journal, q: Quest) {
  return (
    !j.claimed[q.id] &&
    (q.type !== 'Histoire' ||
      quests.find((x) => x.type === 'Histoire' && !j.claimed[x.id]) === q)
  );
}
export const complete = (j: Journal, q: Quest) =>
  (j.counts[q.id] ?? 0) >= q.count;
export const tracked = (j: Journal) =>
  quests.find((q) => q.id === j.tracked && active(j, q)) ??
  quests.find((q) => active(j, q));
// Ne pas perdre une victoire si la récompense du chapitre de chasse attend encore.
function readyForGuardian(j: Journal, q: Quest) {
  const previous = quests[quests.indexOf(q) - 1];
  return (
    !!previous &&
    previous.zone === q.zone &&
    active(j, previous) &&
    complete(j, previous)
  );
}
export function record(s: GameState, goal: string, kill = false) {
  const j = s.progress.journal,
    zone = s.travel.run ? -2 : s.travel.zone;
  for (const q of quests)
    if (
      (q.zone === -1 || q.zone === zone) &&
      (q.goal === goal ||
        (kill && q.goal === 'kill') ||
        (goal === 'story' && q.goal === 'win')) &&
      (active(j, q) ||
        (goal.startsWith('guardian') && readyForGuardian(j, q))) &&
      !complete(j, q)
    )
      j.counts[q.id] = (j.counts[q.id] ?? 0) + 1;
}
export function claim(s: GameState, id: string) {
  const j = s.progress.journal,
    q = quests.find((q) => q.id === id);
  if (!q || !active(j, q) || !complete(j, q)) return false;
  j.claimed[id] = true;
  j.gems += q.gems;
  s.progress.gold += q.gold;
  addXp(s, q.xp);
  if (id === j.tracked) j.tracked = tracked(j)?.id ?? '';
  return true;
}
export function drink(s: GameState) {
  const j = s.progress.journal,
    h = s.hero,
    max = heroStats(s).hp;
  if (
    !j.potions ||
    h.hp <= 0 ||
    h.hp >= max ||
    s.time < j.readyAt ||
    s.travel.run?.result
  )
    return false;
  j.potions--;
  j.readyAt = s.time + 8;
  h.hp = Math.min(max, h.hp + Math.round(0.4 * max));
  return true;
}
export function purchase(s: GameState, index: number) {
  const p = s.progress,
    j = p.journal,
    o = offers[index],
    h = s.hero;
  if (!o || s.travel.zone !== 5 || s.travel.run)
    return 'Service disponible à Port-Aube.';
  if (p.gold < o.gold || p.materials < o.materials || j.gems < o.gems)
    return 'Ressources insuffisantes.';
  let message = o.name + ' · Terminé';
  if (o.kind === 'heal') {
    if (h.hp === heroStats(s).hp && !h.effects.length)
      return 'Tu es déjà en pleine forme.';
    h.hp = heroStats(s).hp;
    h.effects = [];
  } else if (o.kind === 'reset') {
    const hero = activeProfile(s),
      points = Object.values(hero.talents).reduce((a, b) => a + b, 0);
    if (!points) return 'Aucun point à restituer.';
    hero.talentPoints += points;
    hero.talents = {};
    h.hp = Math.min(h.hp, heroStats(s).hp);
  } else if (o.kind === 'brew') {
    j.potions += 2;
    record(s, 'brew');
  } else if (o.kind === 'potion') j.potions++;
  else {
    if (p.inventory.length >= equipmentData.loot.capacity)
      return 'Libère une place dans ton inventaire.';
    const item = generateLoot(
      character(h.characterId),
      h.level,
      'i' + p.nextId++,
      () => random(s),
      o.kind === 'epic' ? 'epique' : 'rare',
      true,
      o.kind === 'chest' ? 'chest' : 'weapon',
      false,
    );
    p.inventory.push(item);
    message = p.lastLoot = item.name;
    if (o.npc === 1) record(s, 'forge');
  }
  p.gold -= o.gold;
  p.materials -= o.materials;
  j.gems -= o.gems;
  return message;
}
