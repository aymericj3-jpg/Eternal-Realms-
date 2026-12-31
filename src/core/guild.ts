import rules from '../data/guild.json';
import type { GameState } from './GameStateProvider';
import type { Item, AffixKey } from './progressionModel';
import { characters } from './characters';
export { rules };
export const newGuild = () => ({
  banner: -1,
  renown: 0,
  stock: [0, 0, 0],
  xp: [0, 0, 0],
  ready: [0, 0, 0],
  route: false,
  mount: -1,
  stable: [] as number[],
  claimed: -1,
});
export type Guild = ReturnType<typeof newGuild>;
export const rank = (g: Guild) =>
  g.banner < 0
    ? 0
    : Math.min(rules.maxGuild, 1 + Math.floor(g.renown / rules.renownStep));
export const mastery = (g: Guild, i: number) =>
  Math.min(rules.maxRank, 1 + Math.floor(g.xp[i] / rules.rankStep));
export const outdoors = (s: GameState) => !s.travel.run && s.travel.zone !== 5;
export const riding = (s: GameState) =>
  s.travel.run ? undefined : rules.mounts[s.progress.guild.mount];
export function join(s: GameState, index: number) {
  const g = s.progress.guild;
  if (s.travel.run || g.banner !== -1 || !rules.guilds[index]) return false;
  g.banner = index;
  return true;
}
export function recruitMember(s: GameState, id: string) {
  if (
    s.travel.run ||
    !rank(s.progress.guild) ||
    !characters.some((h) => h.id === id)
  )
    return false;
  const list = s.travel.favorites;
  s.travel.favorites = list.includes(id)
    ? list.filter((x) => x !== id)
    : [id, ...list];
  return true;
}
export function guildBonus(s: GameState, id: string) {
  return s.travel.favorites.includes(id)
    ? rank(s.progress.guild) * rules.buff
    : 0;
}
function pay(g: Guild, cost: number[]) {
  if (cost.some((v, i) => v > g.stock[i])) return false;
  g.stock = g.stock.map((v, i) => v - cost[i]);
  return true;
}
export function donate(s: GameState) {
  const g = s.progress.guild;
  if (
    s.travel.run ||
    !rank(g) ||
    rank(g) >= rules.maxGuild ||
    !pay(g, rules.donation)
  )
    return false;
  g.renown += rules.donationXp;
  return true;
}
export function saddle(s: GameState, index: number) {
  const g = s.progress.guild,
    m = rules.mounts[index];
  if (!m || s.travel.run || rank(g) < m.rank) return false;
  if (!g.stable.includes(index)) {
    if (!pay(g, m.cost)) return false;
    g.stable.push(index);
  }
  g.mount = g.mount === index ? -1 : index;
  return true;
}
export function engrave(s: GameState, id: string, index: number) {
  const g = s.progress.guild,
    item = s.progress.inventory.find((x) => x.id === id),
    r = rules.runes[index];
  if (
    s.travel.run ||
    !r ||
    !item ||
    item.locked ||
    item.rune === index ||
    !pay(g, r.cost)
  )
    return false;
  item.rune = index;
  return true;
}
export function runeBonus(item: Item) {
  const r = item.rune === undefined ? undefined : rules.runes[item.rune];
  return r ? { key: r.key as AffixKey, value: r.value } : undefined;
}
// L’horloge de jeu ne progresse ni dans les menus ni hors ligne.
export const cycle = (s: GameState) => Math.floor(s.time / rules.period);
export function festival(s: GameState) {
  const n = cycle(s);
  if (
    !outdoors(s) ||
    s.time % rules.period < rules.period - rules.duration ||
    s.progress.guild.claimed === n
  )
    return;
  return rules.events[n % rules.events.length];
}
export function site(s: GameState) {
  return rules.sites[cycle(s) % rules.sites.length];
}
export function route(s: GameState) {
  const g = s.progress.guild;
  if (!g.route || !outdoors(s)) return;
  if (festival(s)) return site(s);
  let best = Infinity,
    point;
  for (const [i, p] of rules.jobs.entries()) {
    if (g.ready[i] > s.time) continue;
    const dist = (s.hero.x - p.x) ** 2 + (s.hero.y - p.y) ** 2;
    if (dist < best) {
      point = p;
      best = dist;
    }
  }
  return point;
}
export function harvest(s: GameState) {
  if (!outdoors(s) || s.hero.hp <= 0) return;
  const g = s.progress.guild;
  const near = (p: { x: number; y: number }) =>
    (s.hero.x - p.x) ** 2 + (s.hero.y - p.y) ** 2 <= rules.range ** 2;
  const event = festival(s);
  const special = event && near(site(s));
  const i = special
    ? event.job
    : rules.jobs.findIndex((p, k) => g.ready[k] <= s.time && near(p));
  if (i < 0) return;
  const qty = special ? rules.eventYield : mastery(g, i);
  // Conserver l’état de départ du pas de simulation.
  const next = {
    ...g,
    stock: g.stock.slice(),
    xp: g.xp.slice(),
    ready: g.ready.slice(),
  };
  next.stock[i] += qty;
  next.xp[i]++;
  if (special) {
    next.claimed = cycle(s);
    if (rank(g)) next.renown += rules.eventXp;
  } else next.ready[i] = s.time + rules.cooldown;
  s.progress = { ...s.progress, guild: next };
  if (special) {
    const j = s.progress.journal;
    s.progress.gold += event.gold ?? 0;
    s.progress.journal = {
      ...j,
      gems: j.gems + (event.gems ?? 0),
      potions: j.potions + (event.potions ?? 0),
    };
  }
  return '+' + qty + ' ' + rules.jobs[i].item;
}
