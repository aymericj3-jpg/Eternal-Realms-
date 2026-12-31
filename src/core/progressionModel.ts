import { newGuild, type Guild } from './guild';
import { newArena, type Arena } from './arenaModel';
import { newPrestige, type Prestige } from './prestigeModel';
import { newCamp, type Camp } from './campModel';
import type { Stats } from './characters';
import type { GameState } from './GameStateProvider';

export type Slot =
  'weapon' | 'head' | 'chest' | 'hands' | 'legs' | 'feet' | 'ring' | 'amulet';
export type Rarity =
  'commun' | 'inhabituel' | 'rare' | 'epique' | 'legendaire' | 'mythique';
export type AffixKey =
  keyof Stats | 'attack' | 'defense' | 'hp' | 'crit' | 'speed' | 'cooldown';
export type BonusKey = AffixKey | 'dodge' | 'skillPower';
export interface Affix {
  key: AffixKey;
  value: number;
}
export interface Item {
  id: string;
  name: string;
  slot: Slot;
  type: string;
  rarity: Rarity;
  level: number;
  requirements: Partial<Pick<Stats, 'force' | 'agilite' | 'intelligence'>>;
  affixes: Affix[];
  base: Affix[];
  upgrade: number;
  rune?: number;
  locked: boolean;
  profileId: string;
  classId?: string;
  setId?: string;
  legendary?: boolean;
}
export interface CharacterProgress {
  specialization?: string;
  changeReadyAt?: number;
  level: number;
  xp: number;
  statPoints: number;
  talentPoints: number;
  allocated: Stats;
  talents: Record<string, number>;
  equipped: Partial<Record<Slot, string>>;
}
export const newJournal = () => ({
  gems: 0,
  potions: 2,
  readyAt: 0,
  day: -1,
  week: -1,
  tracked: 'c1',
  counts: {} as Record<string, number>,
  claimed: {} as Record<string, boolean>,
});
export type Journal = ReturnType<typeof newJournal>;
export interface Progression {
  guild: Guild;
  arena: Arena;
  camp: Camp;
  prestige: Prestige;
  journal: Journal;
  gold: number;
  materials: number;
  inventory: Item[];
  heroes: Record<string, CharacterProgress>;
  nextId: number;
  lastLoot: string;
}
export const emptyStats = (): Stats => ({
  force: 0,
  agilite: 0,
  intelligence: 0,
  vitalite: 0,
  chance: 0,
});
export const newProfile = (): CharacterProgress => ({
  level: 1,
  xp: 0,
  statPoints: 0,
  talentPoints: 0,
  allocated: emptyStats(),
  talents: {},
  equipped: {},
});
export const newProgression = (id: string): Progression => ({
  guild: newGuild(),
  arena: newArena(),
  camp: newCamp(),
  prestige: newPrestige(),
  journal: newJournal(),
  gold: 0,
  materials: 0,
  inventory: [],
  heroes: { [id]: newProfile() },
  nextId: 1,
  lastLoot: '',
});
export const activeProfile = (s: GameState) =>
  s.progress.heroes[s.hero.characterId];
export const itemsEquipped = (s: GameState, id = s.hero.characterId) => {
  const p = s.progress.heroes[id];
  return Object.values(p?.equipped ?? {})
    .map((id) => s.progress.inventory.find((item) => item.id === id))
    .filter((i): i is Item => !!i);
};
export const equippedBy = (s: GameState, itemId: string) =>
  Object.entries(s.progress.heroes).find(([, p]) =>
    Object.values(p.equipped).includes(itemId),
  )?.[0];
export const itemForSlot = (s: GameState, slot: Slot) => {
  const id = activeProfile(s).equipped[slot];
  return id ? s.progress.inventory.find((i) => i.id === id) : undefined;
};
