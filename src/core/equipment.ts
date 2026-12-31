import { runeBonus } from './guild';
import { favored, rules, type Path } from './specializations';
import progression from '../data/progression.json';
import data from '../data/equipment.json';
import {
  characters,
  character,
  derived,
  type Stats,
  type Character,
} from './characters';
import type { GameState } from './GameStateProvider';
import {
  equippedBy,
  itemsEquipped,
  itemForSlot,
  type Affix,
  type AffixKey,
  type Item,
  type Slot,
  type Rarity,
} from './progressionModel';

export const equipmentData = data;
export const slots = data.slots as { id: Slot; name: string; icon: string }[];
export const rarities = data.rarities as {
  id: Rarity;
  name: string;
  color: string;
  weight: number;
  affixes: number;
  multiplier: number;
}[];
export const rarity = (id: Rarity) =>
  rarities.find((r) => r.id === id) ?? rarities[0];
export const affixName = (key: AffixKey) => data.affixes[key].name;
export const gearProfile = (id: string) =>
  data.profiles[id as keyof typeof data.profiles];
export const setFor = (id: string) => data.sets[id as keyof typeof data.sets];
export const legendaryFor = (id: string) =>
  data.legendaries[id as keyof typeof data.legendaries];
export const armorSlots: Slot[] = ['head', 'chest', 'hands', 'legs', 'feet'];
type RNG = () => number;
export function random(s: Pick<GameState, 'seed'>) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
const pick = <T>(values: T[], rng: RNG) =>
  values[Math.min(values.length - 1, Math.floor(rng() * values.length))];
function weighted<T>(entries: [T, number][], rng: RNG): T {
  let roll = rng() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll < 0) return key;
  }
  return entries[entries.length - 1][0];
}
function round(n: number) {
  return Math.round(n * 10) / 10;
}
function rollAffix(
  id: string,
  level: number,
  itemRarity: Rarity,
  rng: RNG,
  excluded: AffixKey[] = [],
  path?: Path,
): Affix {
  const weights = gearProfile(id).affixWeights;
  const key = weighted(
    Object.entries(weights)
      .map(
        ([k, v]) =>
          [k, path && k === favored(path) ? v * rules.weight : v] as [
            string,
            number,
          ],
      )
      .filter(([k]) => !excluded.includes(k as AffixKey)) as [
      AffixKey,
      number,
    ][],
    rng,
  );
  const percentage = ['crit', 'speed', 'cooldown'].includes(key);
  const factor = percentage ? 1 + (level - 1) * 0.012 : 1 + (level - 1) * 0.055;
  return {
    key,
    value: Math.max(
      0.5,
      round(
        data.affixes[key].value *
          rarity(itemRarity).multiplier *
          factor *
          (0.8 + rng() * 0.4),
      ),
    ),
  };
}
export function generateLoot(
  c: Character,
  level: number,
  id: string,
  rng: RNG,
  forcedRarity?: Rarity,
  forceUsable?: boolean,
  forcedSlot?: Slot,
  allowSet = true,
  path?: Path,
  rareBonus = 0,
): Item {
  level = Math.max(1, Math.min(progression.maxLevel, Math.floor(level)));
  const usable = forceUsable ?? rng() < data.loot.usableChance;
  const r =
    forcedRarity ??
    weighted(
      rarities
        .filter((r) => r.weight > 0)
        .map((r) => {
          // Transférer une part des objets communs vers les rares, sans réduire les autres chances.
          const shift = Math.min(rarities[0].weight, rareBonus * 100);
          return [
            r.id,
            r.weight +
              (r.id === 'rare' ? shift : r.id === 'commun' ? -shift : 0),
          ];
        }),
      rng,
    );
  const offClasses = characters.filter(
    (other) =>
      other.id !== c.id &&
      (other.allowedWeapons.some((w) => !c.allowedWeapons.includes(w)) ||
        other.allowedArmor.some((a) => !c.allowedArmor.includes(a))),
  );
  let target: Character = usable ? c : pick(offClasses, rng);
  let slot: Slot =
    forcedSlot ??
    (usable && path && path.hero === c.id && rng() < rules.slotChance
      ? path.slot
      : pick(
          slots.map((s) => s.id),
          rng,
        ));
  let classId: string | undefined,
    setId: string | undefined,
    legendary = false,
    name = '';
  if (r === 'legendaire') {
    // Une arme de classe est toujours exclusive, même si deux héros utilisent le même type.
    target = usable
      ? c
      : pick(
          characters.filter((other) => other.id !== c.id),
          rng,
        );
    slot = 'weapon';
    classId = target.id;
    legendary = true;
    name = legendaryFor(target.id).name;
  } else if (r === 'epique' && allowSet && rng() < data.loot.setChanceEpic) {
    slot = pick(setFor(target.id).slots as Slot[], rng);
    classId = target.id;
    setId = setFor(target.id).id;
    name =
      slots.find((s) => s.id === slot)!.name + ' · ' + setFor(target.id).name;
  } else if (!usable) {
    const forbiddenWeapons = target.allowedWeapons.filter(
      (w) => !c.allowedWeapons.includes(w),
    );
    const forbiddenArmor = target.allowedArmor.filter(
      (a) => !c.allowedArmor.includes(a),
    );
    slot =
      forbiddenWeapons.length && (!forbiddenArmor.length || rng() < 0.5)
        ? 'weapon'
        : pick(armorSlots, rng);
  }
  const weapon = slot === 'weapon',
    armor = armorSlots.includes(slot);
  let type = weapon
    ? pick(target.allowedWeapons, rng)
    : armor
      ? pick(target.allowedArmor, rng)
      : slot === 'ring'
        ? 'anneau'
        : 'amulette';
  if (legendary) type = legendaryFor(target.id).weapon;
  else if (!usable && !classId) {
    const forbidden = (
      weapon ? target.allowedWeapons : target.allowedArmor
    ).filter((t) => !(weapon ? c.allowedWeapons : c.allowedArmor).includes(t));
    type = pick(forbidden, rng);
  }
  if (!name) {
    const title = weapon
      ? type
      : slots.find((s) => s.id === slot)!.name + (armor ? ' ' + type : '');
    name =
      title.charAt(0).toUpperCase() +
      title.slice(1) +
      ' ' +
      ['des landes', 'du veilleur', 'de l’aube', 'du voyageur', 'des ronces'][
        Math.floor(rng() * 5)
      ];
  }
  const primary = gearProfile(target.id).primary as
    'force' | 'agilite' | 'intelligence';
  const requirements: Item['requirements'] = {
    [primary]: Math.max(
      1,
      Math.floor(derived(target, level).stats[primary] * 0.75),
    ),
  };
  const a = rarity(r).multiplier,
    factor = 1 + (level - 1) * 0.085;
  const base: Affix[] = weapon
    ? [{ key: 'attack', value: round(3.2 * a * factor) }]
    : armor
      ? [
          { key: 'defense', value: round(1.05 * a * factor) },
          { key: 'hp', value: round(3 * a * factor) },
        ]
      : [{ key: 'hp', value: round(3.5 * a * factor) }];
  const affixes: Affix[] = [];
  for (let n = 0; n < rarity(r).affixes; n++)
    affixes.push(
      rollAffix(
        target.id,
        level,
        r,
        rng,
        affixes.map((a) => a.key),
        path?.hero === target.id ? path : undefined,
      ),
    );
  return {
    id,
    name,
    slot,
    type,
    rarity: r,
    level,
    requirements,
    base,
    affixes,
    upgrade: 0,
    locked: false,
    profileId: target.id,
    ...(classId ? { classId } : {}),
    ...(setId ? { setId } : {}),
    ...(legendary ? { legendary } : {}),
  };
}
export function itemBonuses(item: Item): Affix[] {
  const rune = runeBonus(item);
  const list = [...item.base, ...item.affixes];
  if (rune) list.push(rune);
  return list.map((a) => ({
    key: a.key,
    value: round(a.value * (1 + item.upgrade * data.loot.upgradeRate)),
  }));
}
export function eligibility(
  s: GameState,
  item: Item,
  id = s.hero.characterId,
): string | null {
  const c = character(id),
    p = s.progress.heroes[id];
  if (!p) return 'Personnage non commencé.';
  if (item.classId && item.classId !== id)
    return 'Réservé au ' + character(item.classId).name + '.';
  if (item.slot === 'weapon' && !c.allowedWeapons.includes(item.type))
    return 'Arme interdite : ' + item.type + '.';
  if (armorSlots.includes(item.slot) && !c.allowedArmor.includes(item.type))
    return 'Armure interdite : ' + item.type + '.';
  if (item.level > p.level) return 'Niveau ' + item.level + ' requis.';
  // Les prérequis utilisent les stats permanentes (base, croissance, points), non l'objet lui-même.
  const stats = derived(c, p.level, p.allocated).stats;
  for (const [key, value] of Object.entries(item.requirements))
    if (stats[key as keyof Stats] < value)
      return (
        affixName(key as AffixKey) +
        ' ' +
        value +
        ' requis (' +
        stats[key as keyof Stats] +
        ').'
      );
  const holder = equippedBy(s, item.id);
  if (holder && holder !== id)
    return 'Déjà équipé par ' + character(holder).name + '.';
  return null;
}
export function itemScore(item: Item, id: string) {
  const w = gearProfile(id).scoreWeights;
  return (
    itemBonuses(item).reduce(
      (n, a) => n + (a.value / data.affixes[a.key].value) * w[a.key],
      0,
    ) + (item.legendary ? 9 : 0)
  );
}
export function setCount(items: Item[], id: string) {
  return items.filter((i) => i.setId === setFor(id).id).length;
}
export function loadoutScore(items: Item[], id: string) {
  const count = setCount(items, id);
  return (
    items.reduce((v, i) => v + itemScore(i, id), 0) +
    (count >= 2 ? 6 : 0) +
    (count >= 3 ? 12 : 0)
  );
}
export function optimalLoadout(s: GameState): Partial<Record<Slot, string>> {
  const id = s.hero.characterId;
  const candidates = s.progress.inventory.filter((i) => !eligibility(s, i));
  const chosenSet = setFor(id).id;
  let highest = -1,
    best: Partial<Record<Slot, string>> = {};
  // Seules trois positions peuvent compléter un set. On teste les huit combinaisons
  // et on conserve le meilleur ensemble selon le score de rôle et les bonus de set.
  const setSlots = setFor(id).slots as Slot[];
  for (let mask = 0; mask < 2 ** setSlots.length; mask++) {
    const list: Item[] = [];
    for (const { id: slot } of slots) {
      const idx = setSlots.indexOf(slot),
        want = idx >= 0 ? (mask & (1 << idx)) !== 0 : false;
      const allowed = candidates.filter(
        (i) => i.slot === slot && (idx < 0 || (i.setId === chosenSet) === want),
      );
      const top = allowed.sort(
        (a, b) => itemScore(b, id) - itemScore(a, id),
      )[0];
      if (top) list.push(top);
    }
    const score = loadoutScore(list, id);
    if (score > highest) {
      highest = score;
      best = Object.fromEntries(list.map((i) => [i.slot, i.id]));
    }
  }
  return best;
}
export const salePrice = (item: Item) =>
  Math.max(
    1,
    Math.round(
      (6 + item.level * 2) *
        rarity(item.rarity).multiplier *
        (1 + item.upgrade * 0.15),
    ),
  );
export const upgradeCost = (item: Item) => ({
  gold: Math.round(
    data.loot.upgradeGold * (item.upgrade + 1) * rarity(item.rarity).multiplier,
  ),
  materials: 1 + Math.floor(item.upgrade / 2),
});
export function rerollAffix(s: GameState, item: Item, index: number) {
  const previous = item.affixes[index];
  if (!previous) return;
  item.affixes[index] = rollAffix(
    item.profileId,
    item.level,
    item.rarity,
    () => random(s),
    item.affixes.map((a) => a.key),
  );
}
export function currentComparison(s: GameState, item: Item) {
  const equipped = itemForSlot(s, item.slot);
  const current = itemsEquipped(s);
  return {
    equipped,
    delta: round(
      loadoutScore(
        [...current.filter((i) => i.slot !== item.slot), item],
        s.hero.characterId,
      ) - loadoutScore(current, s.hero.characterId),
    ),
  };
}
