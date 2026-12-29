import data from '../data/characters.json';
import balance from '../data/balance.json';

export type Stats = {
  force: number;
  agilite: number;
  intelligence: number;
  vitalite: number;
  chance: number;
};
export type Resource = keyof typeof balance.resourceRegen;
export type Effect =
  | 'hit'
  | 'area'
  | 'shield'
  | 'heal'
  | 'dash'
  | 'stun'
  | 'taunt'
  | 'buff'
  | 'drain'
  | 'freeze'
  | 'retreat'
  | 'poison'
  | 'summon'
  | 'stealth'
  | 'burn'
  | 'trap';
export interface Skill {
  name: string;
  effect: Effect;
  power: number;
  cost: number;
  cooldown: number;
  range: number;
  duration: number;
}
export interface Character {
  id: string;
  name: string;
  role: string;
  resource: Resource;
  allowedWeapons: string[];
  allowedArmor: string[];
  baseStats: Stats;
  growth: Stats;
  range: number;
  attackInterval: number;
  speed: number;
  color: string;
  difficulty: string;
  style: string;
  weakness: string;
  passive: { name: string; description: string };
  skills: Skill[];
  ultimate: Skill;
}
export const characters = data as Character[];
export function character(id: string): Character {
  return characters.find((c) => c.id === id) ?? characters[0];
}
export function derived(c: Character, level = 1, bonus?: Partial<Stats>) {
  const stats = { ...c.baseStats };
  for (const key of Object.keys(stats) as (keyof Stats)[]) {
    stats[key] = Math.round(
      stats[key] +
        c.growth[key] * (Math.max(1, level) - 1) +
        (bonus?.[key] ?? 0),
    );
  }
  const main = Math.max(stats.force, stats.agilite, stats.intelligence);
  const scale =
    balance.damageScale[c.id as keyof typeof balance.damageScale] ?? 1;
  return {
    stats,
    hp: balance.baseHp + stats.vitalite * balance.hpPerVitality,
    attack: (balance.baseAttack + main * balance.attackPerMainStat) * scale,
    defense:
      balance.baseDefense +
      stats.vitalite * balance.defensePerVitality +
      (balance.armorDefense[
        c.allowedArmor[0] as keyof typeof balance.armorDefense
      ] ?? 0),
    crit: Math.min(
      0.45,
      stats.chance * balance.criticalPerChance +
        (c.id === 'assassin' ? 0.09 : c.id === 'archer' ? 0.05 : 0),
    ),
    dodge: Math.min(
      0.32,
      stats.agilite * balance.dodgePerAgility + (c.id === 'moine' ? 0.08 : 0),
    ),
    maxResource: balance.maxResource,
  };
}
