import data from '../data/specializations.json';
import config from '../data/progression.json';
import { character, type Skill, type Stats } from './characters';
import type { AffixKey, BonusKey, Slot } from './progressionModel';
import type { GameState } from './GameStateProvider';
export const rules = config.specialization;
export type Path = {
  id: string;
  hero: string;
  name: string;
  color: string;
  stat: keyof Stats;
  bonus: number;
  passive: { name: string; key: BonusKey; value: number };
  slot: Slot;
  skills: Skill[];
  ultimate: Skill;
};
export const paths = data as Path[];
const byId = new Map(paths.map((p) => [p.id, p]));
export function pathFor(hero: string, id?: string) {
  const p = id ? byId.get(id) : undefined;
  return p?.hero === hero ? p : undefined;
}
export function activePath(s: GameState) {
  const id = s.hero.characterId;
  return pathFor(id, s.progress.heroes[id]?.specialization);
}
export function skillAt(s: GameState, i: number) {
  const c = character(s.hero.characterId);
  if (i < 4) return c.skills[i];
  const path = activePath(s);
  return i === 4 ? (path?.ultimate ?? c.ultimate) : path?.skills[i - 5];
}
export function loadout(s: GameState) {
  const c = character(s.hero.characterId),
    p = activePath(s);
  return [...c.skills, p?.ultimate ?? c.ultimate, ...(p?.skills ?? [])];
}
export function favored(p: Path): AffixKey {
  const k = p.passive.key;
  return k === 'dodge' || k === 'skillPower' ? p.stat : k;
}
