import {
  arena as rules,
  type Arena,
  type Rival,
  type Duel,
  type Fighter,
} from './arenaModel';
import type { GameState } from './GameStateProvider';
import { characters, character } from './characters';
import { cfg, spacing } from './adventure';
import { damage } from './combat';
import { random } from './equipment';
const c = rules.combat;
export const league = (score: number) =>
  rules.leagues.filter((l) => score >= l.min).at(-1)!;
export interface ArenaProvider {
  profiles(day: number): Rival[];
}
export class LocalArena implements ArenaProvider {
  profiles(day: number) {
    return Array.from({ length: rules.size }, (_, id) => {
      const hero = characters[(id * 7 + 3) % characters.length];
      return {
        id,
        name:
          cfg.names[id % cfg.names.length] +
          ' ' +
          rules.titles[Math.floor(id / cfg.names.length)],
        hero: hero.id,
        level: 1 + ((id * 3 + day) % 100),
        rating: 750 + id * 9 + ((id * day) % 25),
        weapon: hero.allowedWeapons[0],
        armor: hero.allowedArmor[0],
      };
    });
  }
}
export function refresh(
  a: Arena,
  now: number,
  provider: ArenaProvider = new LocalArena(),
) {
  const day = Math.floor(now / 86400000),
    week = Math.floor((day + 3) / 7);
  if (!Number.isFinite(now) || day <= a.day || a.duel) return;
  if (a.day < 0) a.rivals = provider.profiles(day);
  else
    for (const r of a.rivals) {
      r.level = r.level === 100 ? 99 : r.level + 1;
      r.rating = Math.max(0, r.rating + ((day * 13 + r.id * 17) % 61) - 30);
    }
  if (week > a.week) {
    if (a.week >= 0 && a.weekly) {
      a.prize = league(a.rating).prize;
      a.coins += a.prize;
      a.rating = Math.round((a.rating + rules.initial) / 2);
    }
    a.week = week;
    a.weekly = 0;
  }
  a.free = rules.daily;
  a.day = day;
}
export function standings(a: Arena) {
  return [...a.rivals].sort((x, y) => y.rating - x.rating || x.id - y.id);
}
export const place = (a: Arena) =>
  1 + a.rivals.filter((r) => r.rating > a.rating).length;
export function nearby(a: Arena) {
  const index = place(a) - 1;
  return standings(a).slice(
    Math.max(0, index - rules.near),
    index + rules.near,
  );
}
export function purchase(s: GameState, id: string) {
  const p = s.progress,
    a = p.arena;
  if (a.duel) return false;
  if (id === 'ticket') {
    if (p.journal.gems < rules.ticket) return false;
    p.journal.gems -= rules.ticket;
    a.tickets++;
    return true;
  }
  const item = rules.shop.find((i) => i.id === id);
  if (!item || a.coins < item.cost) return false;
  a.coins -= item.cost;
  if (id === 'gold' || id === 'materials') p[id] += item.qty;
  else if (id === 'potions' || id === 'gems') p.journal[id] += item.qty;
  return true;
}
function fighter(hero: string, x: number): Fighter {
  return {
    hero,
    x,
    hp: c.hp,
    attack: 0,
    skill: 0,
    guard: 0,
    shield: 0,
    rage: 0,
    hit: 0,
    cast: 0,
  };
}
export const duel = (hero: string, rival: Rival, seed: number): Duel => ({
  player: fighter(hero, 90),
  enemy: fighter(rival.hero, 410),
  rival: rival.id,
  tick: 0,
  seed,
});
export function challenge(s: GameState, id: number, hero: string, now: number) {
  const a = s.progress.arena;
  refresh(a, now);
  const r = nearby(a).find((x) => x.id === id);
  if (
    a.duel ||
    s.travel.run ||
    s.hero.hp <= 0 ||
    !r ||
    !characters.some((h) => h.id === hero) ||
    (!a.free && !a.tickets)
  )
    return false;
  if (a.free) a.free--;
  else a.tickets--;
  a.duel = duel(hero, r, Math.floor(random(s) * 4294967296));
  return true;
}
export type Order = 'auto' | 'wait' | 'strike' | 'guard' | 'ultimate';
// Même placement que les compagnons, sur l’axe horizontal du duel.
function prepare(f: Fighter, target: Fighter, order: Order, roll: number) {
  const h = character(f.hero),
    gap = Math.abs(f.x - target.x);
  for (const key of [
    'attack',
    'skill',
    'guard',
    'shield',
    'hit',
    'cast',
  ] as const)
    f[key] = Math.max(0, f[key] - 1);
  const dir = spacing(gap, h.range, false);
  f.x = Math.max(
    35,
    Math.min(465, f.x + Math.sign(target.x - f.x) * dir * (dir < 0 ? 3 : 12)),
  );
  if (order === 'auto') {
    order =
      !f.guard && target.rage >= 92
        ? 'guard'
        : f.rage >= 100
          ? 'ultimate'
          : !f.skill
            ? 'strike'
            : 'wait';
  }
  if (order === 'guard' && !f.guard) {
    f.guard = c.guard;
    f.shield = c.shield;
  }
  if (gap > h.range + 8) return 0;
  let power = 0;
  if (!f.attack) {
    f.attack = Math.round(h.attackInterval * 10);
    power = f.attack / 10;
    f.rage = Math.min(100, f.rage + power * 14);
  }
  if (order === 'strike' && !f.skill) {
    f.skill = c.strike;
    power += 1.55;
    f.cast = 4;
  }
  if (order === 'ultimate' && f.rage >= 100) {
    f.rage = 0;
    power += 3;
    f.cast = 7;
  }
  const factor = (c.balance as Record<string, number>)[h.id] ?? 1;
  return power ? damage(power * factor * c.power * (0.6 + roll * 0.8), 0) : 0;
}
function receive(f: Fighter, value: number) {
  if (value) {
    f.hp = Math.max(0, f.hp - Math.round(value * (f.shield ? 0.25 : 1)));
    f.hit = 2;
  }
}
export function advanceDuel(d: Duel, order: Order) {
  const a = d.player,
    b = d.enemy,
    prior = { ...a };
  const hit = prepare(a, b, order, random(d)),
    counter = prepare(b, prior, 'auto', random(d));
  receive(a, counter);
  receive(b, hit);
  d.tick++;
  return !a.hp || !b.hp || d.tick >= c.limit;
}
export function finishDuel(a: Arena, forfeit = false) {
  const d = a.duel;
  if (!d || (!forfeit && d.player.hp && d.enemy.hp && d.tick < c.limit))
    return null;
  const r = a.rivals.find((x) => x.id === d.rival)!;
  const outcome = forfeit ? -1 : Math.sign(d.player.hp - d.enemy.hp);
  const expected = 1 / (1 + 10 ** ((r.rating - a.rating) / 400));
  const change = Math.max(
    -a.rating,
    Math.round(rules.k * ((outcome + 1) / 2 - expected)),
  );
  const coins = outcome > 0 ? rules.win : outcome < 0 ? rules.loss : rules.draw;
  a.rating += change;
  r.rating = Math.max(0, r.rating - change);
  a.peak = Math.max(a.rating, a.peak);
  a.played++;
  a.weekly++;
  if (outcome > 0) a.wins++;
  a.coins += coins;
  a.duel = null;
  return { outcome, change, coins };
}
