import { bonus as perk, lootChance } from './prestigeModel';
import { activePath, pathFor, rules } from './specializations';
import { petFor } from './campModel';
import { character, derived, type Stats } from './characters';
import type { GameState } from './GameStateProvider';
import {
  activeProfile,
  itemsEquipped,
  itemForSlot,
  equippedBy,
  newProfile,
  type BonusKey,
  type Item,
  type Slot,
  type Rarity,
} from './progressionModel';
import {
  equipmentData,
  eligibility,
  generateLoot,
  itemBonuses,
  optimalLoadout,
  rarities,
  rarity,
  random,
  salePrice,
  upgradeCost,
  rerollAffix,
  setCount,
  setFor,
  legendaryFor,
} from './equipment';
import config from '../data/progression.json';
import talentData from '../data/talents.json';

export const progressionConfig = config;
type TalentNode = {
  id: string;
  name: string;
  stat: BonusKey;
  value: number;
  maxRank: number;
  minLevel: number;
  requires: string | null;
  requiredRank: number;
};
type Branch = { id: string; name: string; nodes: TalentNode[] };
export const branchesFor = (id: string) =>
  talentData[id as keyof typeof talentData] as Branch[];
export function xpToNext(level: number) {
  return level >= config.maxLevel
    ? 0
    : Math.round(
        config.baseXp +
          config.xpLinear * (level - 1) +
          config.xpQuadratic * (level - 1) ** 2,
      );
}
export function heroStats(s: GameState) {
  const p = activeProfile(s),
    c = character(s.hero.characterId),
    bonus = { ...p.allocated },
    extra: Partial<Record<BonusKey, number>> = {};
  const add = (key: BonusKey, value: number) => {
    if (key in bonus) bonus[key as keyof Stats] += value;
    else extra[key] = (extra[key] ?? 0) + value;
  };
  const path = activePath(s);
  if (path) {
    add(path.stat, path.bonus);
    add(path.passive.key, path.passive.value);
  }
  const items = itemsEquipped(s);
  for (const item of items)
    for (const a of itemBonuses(item)) add(a.key, a.value);
  for (const branch of branchesFor(c.id))
    for (const n of branch.nodes) add(n.stat, n.value * (p.talents[n.id] ?? 0));
  const count = setCount(items, c.id),
    set = setFor(c.id);
  if (count >= 2) add(set.twoBonus.stat as keyof Stats, set.twoBonus.value);
  const st = derived(c, p.level, bonus);
  return {
    ...st,
    hp: Math.round(st.hp + (extra.hp ?? 0)),
    attack: st.attack + (extra.attack ?? 0),
    defense: st.defense + (extra.defense ?? 0),
    crit: Math.min(0.65, st.crit + (extra.crit ?? 0) / 100),
    dodge: Math.min(0.45, st.dodge + (extra.dodge ?? 0) / 100),
    speed: Math.min(0.7, (extra.speed ?? 0) / 100),
    cooldown: Math.min(0.5, (extra.cooldown ?? 0) / 100),
    skillPower: (extra.skillPower ?? 0) / 100,
  };
}
export function skillBonus(s: GameState, index: number) {
  const items = itemsEquipped(s),
    id = s.hero.characterId,
    set = setFor(id),
    legend = legendaryFor(id),
    st = heroStats(s);
  let power = 1 + st.skillPower,
    cooldown = st.cooldown;
  if (setCount(items, id) >= 3 && set.threeBonus.skillIndex === index) {
    power += set.threeBonus.power;
    cooldown += set.threeBonus.cooldown;
  }
  if (
    items.some((i) => i.legendary && i.classId === id) &&
    legend.skillIndex === index
  ) {
    power += legend.power;
    cooldown += legend.cooldown;
  }
  return { power, cooldown: Math.min(0.65, cooldown) };
}
export function addXp(s: GameState, amount: number) {
  const p = activeProfile(s);
  let levels = 0;
  if (p.level >= config.maxLevel) return levels;
  p.xp += Math.max(0, Math.floor(amount));
  while (p.level < config.maxLevel && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    p.statPoints += config.statPointsPerLevel;
    p.talentPoints += config.talentPointsPerLevel;
    levels++;
  }
  if (p.level >= config.maxLevel) p.xp = 0;
  s.hero.level = p.level;
  if (levels && s.hero.hp > 0 && !s.travel.run) s.hero.hp = heroStats(s).hp;
  return levels;
}
export function reward(
  s: GameState,
  elite: boolean,
  level: number,
  rate = 1,
  slot?: Slot,
  quality?: Rarity,
  bonus = 0,
  relic?: { name: string; slot: string; key: string; value: number },
) {
  const p = activeProfile(s);
  const pet = petFor(s);
  const xp = Math.round(
    (1 + perk(s, 'xp') / 100) *
      (1 + (pet?.xp ?? 0)) *
      rate *
      (config.killXp + config.killXpPerLevel * (level - 1)) *
      (elite ? config.eliteXpMultiplier : 1),
  );
  const gold = Math.round(
    (1 + perk(s, 'gold') / 100) *
      (1 + (pet?.gold ?? 0)) *
      (config.goldPerKill + level * config.goldPerLevel) *
      (elite ? config.eliteGoldMultiplier : 1),
  );
  const levels = addXp(s, xp);
  s.progress.gold += gold;
  s.progress.materials += elite ? 2 : 1;
  const item = generateLoot(
    character(s.hero.characterId),
    Math.min(config.maxLevel, p.level + bonus),
    'i' + s.progress.nextId++,
    () => random(s),
    relic ? (quality === 'mythique' ? 'mythique' : 'epique') : quality,
    relic ? true : undefined,
    relic ? (relic.slot as Slot) : slot,
    !relic,
    activePath(s),
    lootChance(s),
  );
  if (relic) {
    item.name = relic.name;
    item.base.push({
      key: relic.key as import('./progressionModel').AffixKey,
      value: relic.value,
    });
  }
  const full = s.progress.inventory.length >= equipmentData.loot.capacity;
  if (full) {
    s.progress.gold += salePrice(item);
    s.progress.lastLoot =
      'Inventaire plein : ' +
      item.name +
      ' vendu (+ ' +
      salePrice(item) +
      ' or)';
  } else {
    s.progress.inventory.push(item);
    s.progress.lastLoot = item.name + ' · ' + rarity(item.rarity).name;
  }
  return { xp, gold, levels, item, full };
}
export function grantStarter(s: GameState, id: string) {
  const c = character(id);
  for (const slot of ['weapon', 'chest'] as const) {
    if (s.progress.inventory.length >= equipmentData.loot.capacity) break;
    // Kit de départ neutre, sans modifier la graine de la simulation.
    s.progress.inventory.push(
      generateLoot(
        c,
        s.progress.heroes[id].level,
        'i' + s.progress.nextId++,
        () => 0.35,
        'commun',
        true,
        slot,
      ),
    );
  }
}
export function prepareHero(s: GameState, id: string) {
  if (!s.progress.heroes[id]) {
    s.progress.heroes[id] = { ...newProfile(), statPoints: perk(s, 'points') };
    grantStarter(s, id);
  }
  s.hero.characterId = id;
  s.hero.level = s.progress.heroes[id].level;
  s.hero.hp = heroStats(s).hp;
}
export type Action =
  | { type: 'specialize'; id: string; payment: 'gold' | 'gems'; now: number }
  | { type: 'equip' | 'sell' | 'upgrade' | 'lock'; id: string }
  | { type: 'unequip'; slot: Slot }
  | { type: 'best' }
  | { type: 'stat'; key: keyof Stats }
  | { type: 'talent'; id: string }
  | { type: 'enchant'; id: string; index: number }
  | { type: 'fusion'; ids: string[] }
  | { type: 'sellCommon' };
export function talentReason(s: GameState, node: TalentNode) {
  const p = activeProfile(s),
    rank = p.talents[node.id] ?? 0;
  if (rank >= node.maxRank) return 'Rang maximal';
  if (p.level < node.minLevel) return 'Niveau ' + node.minLevel;
  if (node.requires && (p.talents[node.requires] ?? 0) < node.requiredRank)
    return 'Rang ' + node.requiredRank + ' du talent précédent';
  if (p.talentPoints <= 0) return 'Aucun point de talent';
  return null;
}
export function perform(
  old: GameState,
  a: Action,
): { state: GameState; ok: boolean; message: string } {
  const s = structuredClone(old),
    p = activeProfile(s),
    id = s.hero.characterId,
    bag = s.progress.inventory,
    stBefore = heroStats(s);
  const fail = (message: string) => ({ state: old, ok: false, message });
  const ok = (message: string) => {
    const max = heroStats(s).hp;
    if (s.hero.hp > 0)
      s.hero.hp = Math.min(
        max,
        Math.max(1, Math.round((s.hero.hp / stBefore.hp) * max)),
      );
    return { state: s, ok: true, message };
  };
  if (a.type === 'specialize') {
    const next = pathFor(id, a.id);
    if (
      !next ||
      p.level < rules.level ||
      s.travel.run ||
      !Number.isFinite(a.now) ||
      a.now < 0
    )
      return fail('Voie indisponible.');
    if (p.specialization === next.id) return fail('Voie déjà active.');
    if (p.specialization) {
      if (a.now < (p.changeReadyAt ?? 0))
        return fail('Changement en recharge.');
      if (a.payment === 'gold') {
        if (s.progress.gold < rules.gold)
          return fail('Ressources insuffisantes.');
        s.progress.gold -= rules.gold;
      } else {
        if (s.progress.journal.gems < rules.gems)
          return fail('Ressources insuffisantes.');
        s.progress.journal.gems -= rules.gems;
      }
    }
    p.specialization = next.id;
    p.changeReadyAt = a.now + rules.hours * 3600000;
    return ok(next.name);
  }
  if (a.type === 'stat') {
    if (p.statPoints <= 0 || !(a.key in p.allocated))
      return fail('Aucun point disponible.');
    p.allocated[a.key]++;
    p.statPoints--;
    return ok('Statistique augmentée.');
  }
  if (a.type === 'talent') {
    const node = branchesFor(id)
      .flatMap((b) => b.nodes)
      .find((n) => n.id === a.id);
    if (!node) return fail('Talent introuvable.');
    const reason = talentReason(s, node);
    if (reason) return fail(reason);
    p.talents[node.id] = (p.talents[node.id] ?? 0) + 1;
    p.talentPoints--;
    return ok('Talent amélioré.');
  }
  if (a.type === 'best') {
    p.equipped = optimalLoadout(s);
    return ok('Meilleur ensemble équipé selon le rôle et les sets.');
  }
  if (a.type === 'unequip') {
    if (!itemForSlot(s, a.slot)) return fail('Emplacement vide.');
    delete p.equipped[a.slot];
    return ok('Objet déséquipé.');
  }
  if (a.type === 'sellCommon') {
    const sold = bag.filter(
      (i) => i.rarity === 'commun' && !i.locked && !equippedBy(s, i.id),
    );
    if (!sold.length) return fail('Aucun objet commun libre.');
    const value = sold.reduce((sum, i) => sum + salePrice(i), 0);
    s.progress.inventory = bag.filter((i) => !sold.includes(i));
    s.progress.gold += value;
    return ok(sold.length + ' objets vendus · +' + value + ' or.');
  }
  if (a.type === 'fusion') {
    if (new Set(a.ids).size !== 3 || a.ids.length !== 3)
      return fail('Sélectionne 3 objets distincts.');
    const items = a.ids.map((id) => bag.find((i) => i.id === id));
    if (items.some((i) => !i || i.locked || equippedBy(s, i.id)))
      return fail('Un objet manque, est verrouillé ou équipé.');
    const list = items as Item[],
      r = list[0].rarity,
      idx = rarities.findIndex((x) => x.id === r);
    if (
      list.some((i) => i.rarity !== r) ||
      idx < 0 ||
      r === 'legendaire' ||
      r === 'mythique'
    )
      return fail('3 objets de même rareté, non légendaires.');
    if (
      s.progress.gold < equipmentData.loot.fusionGold ||
      s.progress.materials < equipmentData.loot.fusionMaterial
    )
      return fail('Ressources insuffisantes.');
    s.progress.gold -= equipmentData.loot.fusionGold;
    s.progress.materials -= equipmentData.loot.fusionMaterial;
    s.progress.inventory = bag.filter((i) => !a.ids.includes(i.id));
    const level = Math.min(p.level, Math.max(...list.map((i) => i.level)));
    const item = generateLoot(
      character(id),
      level,
      'i' + s.progress.nextId++,
      () => random(s),
      rarities[idx + 1].id as Rarity,
      true,
    );
    s.progress.inventory.push(item);
    s.progress.lastLoot = item.name;
    return ok('Fusion réussie : ' + item.name + '.');
  }
  const item = bag.find((i) => i.id === a.id);
  if (!item) return fail('Objet introuvable.');
  if (a.type === 'equip') {
    const reason = eligibility(s, item);
    if (reason) return fail(reason);
    p.equipped[item.slot] = item.id;
    return ok('Objet équipé.');
  }
  if (a.type === 'lock') {
    item.locked = !item.locked;
    return ok(item.locked ? 'Objet verrouillé.' : 'Objet déverrouillé.');
  }
  if (a.type === 'sell') {
    if (item.locked || equippedBy(s, item.id))
      return fail('Déséquipe et déverrouille cet objet.');
    const price = salePrice(item);
    s.progress.inventory = bag.filter((i) => i.id !== item.id);
    s.progress.gold += price;
    return ok('Vendu : +' + price + ' or.');
  }
  if (a.type === 'upgrade') {
    const cost = upgradeCost(item);
    if (item.upgrade >= equipmentData.loot.upgradeMax)
      return fail('Amélioration maximale.');
    if (s.progress.gold < cost.gold || s.progress.materials < cost.materials)
      return fail('Ressources insuffisantes.');
    s.progress.gold -= cost.gold;
    s.progress.materials -= cost.materials;
    item.upgrade++;
    return ok('Amélioration +' + item.upgrade + '.');
  }
  if (a.type === 'enchant') {
    if (!item.affixes[a.index]) return fail('Affixe introuvable.');
    if (
      s.progress.gold < equipmentData.loot.enchantGold ||
      s.progress.materials < equipmentData.loot.enchantMaterial
    )
      return fail('Ressources insuffisantes.');
    s.progress.gold -= equipmentData.loot.enchantGold;
    s.progress.materials -= equipmentData.loot.enchantMaterial;
    rerollAffix(s, item, a.index);
    return ok('Affixe enchanté.');
  }
  return fail('Action inconnue.');
}
