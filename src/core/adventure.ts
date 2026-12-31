import { guildBonus, rank, rules as guildRules } from './guild';
import { strength, rules as prestige } from './prestigeModel';
import { pathFor, rules } from './specializations';
import { advanceRoll, rolling } from './roll';
import { record } from './quests';
import cfg from '../data/adventure.json';
import { character, characters, derived } from './characters';
import type { GameState, Actor, Monster } from './GameStateProvider';
import { random, generateLoot, itemBonuses } from './equipment';
import { heroStats, reward } from './progression';
import type { Rarity } from './progressionModel';
import standard from '../data/monsters.json';
import regional from '../data/regional.json';
export const enemies = [...standard, ...regional];
import progression from '../data/progression.json';
export { cfg };
export type Role = keyof typeof cfg.profiles;
export const roles: Role[] = ['Tank', 'Dégâts', 'Dégâts', 'Soutien'];
export const commands = [
  'Suivre',
  'Attaquer ma cible',
  'Défendre',
  'Utiliser l’ultime',
  'Autonome',
];
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
type Point = { x: number; y: number };
type Warning = Point & {
  source?: number;
  duration?: number;
  radius: number;
  time: number;
  power: number;
};
type Bond = { xp: number; affinity: number };
export function recruit(id: string, role: Role, level: number, i: number) {
  const c = character(id),
    path =
      level >= rules.level ? pathFor(id, id + '-' + (1 + (i % 2))) : undefined,
    st = derived(c, level, path ? { [path.stat]: path.bonus } : {});
  const gear = (['weapon', 'chest'] as const).map((slot) =>
    generateLoot(c, level, id + slot, () => 0.45, 'inhabituel', true, slot),
  );
  const bonus = gear.flatMap(itemBonuses).reduce((sum, a) => sum + a.value, 0);
  const max = Math.round(
    st.hp +
      bonus +
      (path?.passive.key === 'hp' ? path.passive.value : 0) +
      (role === 'Tank' ? 60 : 0),
  );
  return {
    id,
    specialization: path?.id,
    name: cfg.names[characters.indexOf(c)],
    role,
    level,
    gear,
    max,
    hp: max,
    attack:
      st.attack +
      bonus * 0.35 +
      (path?.passive.key === 'attack' ? path.passive.value : 0),
    defense:
      st.defense +
      bonus * 0.15 +
      (path?.passive.key === 'defense' ? path.passive.value : 0),
    x: 115,
    y: 100 + 75 * i,
    cooldown: 0,
    effects: [] as Actor['effects'],
    shield: 0,
    skill: 0,
    charge: 0,
    order: false,
    guard: 0,
    stamina: 100,
    rollUntil: 0,
    rollReady: 0,
    rollX: 0,
    rollY: 0,
    action: 'Suivre',
  };
}
export type Ally = ReturnType<typeof recruit>;
export interface GroupProvider {
  find(s: GameState, role: Role, size?: number): Promise<Ally[]>;
}
export const raidBosses = (kind: number) => cfg.dungeons[kind]?.raid;
function member(s: GameState, id: string, job: Role, level: number, i: number) {
  const a = recruit(id, job, level, i);
  const factor = 1 + guildBonus(s, id) / 100;
  a.attack *= factor;
  a.max = Math.round(a.max * factor);
  a.hp = a.max;
  return a;
}
export function compose(s: GameState, role: Role, size = 4) {
  if (cfg.raid.sizes.includes(size)) {
    const slots = Array.from(
      { length: size },
      (_, i) => cfg.raid.squad[i % 10] as Role,
    );
    slots.splice(slots.indexOf(role), 1);
    const counts: Record<Role, number> = { Tank: 0, Soutien: 0, Dégâts: 0 };
    return slots.map((job, i) => {
      const ids = cfg.profiles[job]
        .slice()
        .sort(
          (a, b) =>
            Number(s.travel.favorites.includes(b)) -
            Number(s.travel.favorites.includes(a)),
        );
      const id = ids[counts[job]++ % ids.length];
      const a = member(s, id, job, s.hero.level, i);
      a.name += ' · ' + (i + 1);
      return a;
    });
  }
  const missing = roles.slice();
  missing.splice(missing.indexOf(role), 1);
  const used = new Set<string>();
  return missing.map((r, i) => {
    const list = cfg.profiles[r],
      fav = s.travel.favorites.find((id) => list.includes(id) && !used.has(id));
    const id =
      fav ??
      list.filter((x) => !used.has(x))[
        (s.seed + i) % list.filter((x) => !used.has(x)).length
      ];
    used.add(id);
    return member(
      s,
      id,
      r,
      Math.min(
        progression.maxLevel,
        Math.max(
          1,
          s.hero.level +
            ((s.seed + i) % 5) -
            2 +
            Math.min(2, Math.floor((s.travel.bonds[id]?.xp ?? 0) / 300)),
          s.hero.level - 2,
        ),
        s.hero.level + 2,
      ),
      i,
    );
  });
}
type Run = {
  kind: number;
  difficulty: number;
  role: Role;
  rooms: number[];
  index: number;
  floor: number;
  elapsed: number;
  level: number;
  party: Ally[];
  command: number;
  result: string;
  next: number;
  pressure: number;
};
export function newTravel() {
  return {
    zone: 0,
    hunt: 0,
    trophies: {} as Record<number, number>,
    auto: false,
    ai: 1,
    tickets: cfg.capacity,
    stamp: 0,
    day: -1,
    spent: 0,
    daily: -1,
    bonds: {} as Record<string, Bond>,
    favorites: [] as string[],
    run: null as Run | null,
    warnings: [] as Warning[],
    event: '',
    delay: cfg.eventDelay,
    chest: null as Point | null,
    trapTime: 0,
    finalBoss: false,
  };
}
export type Travel = ReturnType<typeof newTravel>;
export function refill(t: Travel, now: number) {
  const day = Math.floor(now / 86400000),
    period = cfg.rechargeHours * 3600000;
  if (t.day < day) {
    t.day = day;
    t.spent = 0;
  }
  if (!t.stamp || t.tickets === cfg.capacity) t.stamp = now;
  const n = Math.max(0, Math.floor((now - t.stamp) / period));
  t.tickets = Math.min(cfg.capacity, t.tickets + n);
  t.stamp += n * period;
}
// Les nouvelles régions restent utiles au-delà du niveau 60.
export function regionLevel(zone: number, level: number) {
  const base = cfg.zones[zone].level;
  return zone >= 6 && level > 60 ? Math.max(base, level - 4) : base;
}
export function unlocked(s: GameState, kind: number) {
  const d = cfg.dungeons[kind];
  return (
    !!d &&
    (d.guardian === undefined ||
      ((s.travel.trophies[d.guardian] ?? 0) > 0 && s.hero.level >= d.minimum!))
  );
}
export function xpRate(zone: number, level: number) {
  const z = cfg.zones[zone],
    gap = level - regionLevel(zone, level);
  return z.xp * (gap > 13 ? 0.35 : gap >= -3 && gap <= 6 ? 1.25 : 1);
}
const species = new Map(enemies.map((e) => [e.id, e]));
export const enemyType = (id: string) => species.get(id) ?? enemies[0];
export function stats(m: Monster) {
  const base = enemyType(m.type),
    n = m.level - 1,
    b = cfg.bosses[m.boss ?? -1];
  return {
    ...base,
    hp: Math.round(
      base.hp *
        (1 + n * progression.monsterHealthPerLevel) *
        (b?.hp ?? 1) *
        (m.scale ?? 1) *
        (m.raidHealth ?? 1),
    ),
    attack:
      base.attack *
      (1 + n * progression.monsterAttackPerLevel) *
      (b?.attack ?? 1) *
      (m.scale ?? 1),
    defense: base.defense * (1 + n * progression.monsterDefensePerLevel),
  };
}
function spawn(
  s: GameState,
  type: string,
  x: number,
  y: number,
  boss?: number,
  temporary = false,
) {
  const r = s.travel.run;
  const m: Monster = {
    id: s.monsters.length,
    type,
    x,
    y,
    spawnX: x,
    spawnY: y,
    level: r?.level ?? regionLevel(s.travel.zone, s.hero.level),
    hp: 0,
    cooldown: 0,
    effects: [],
    mode: 'errance',
    timer: 0,
    heading: x,
    taunt: 0,
    fled: false,
    boss,
    temporary,
    scale: r
      ? cfg.difficulties[r.difficulty].power * (1 + 0.12 * (r.floor - 1))
      : (cfg.zones[s.travel.zone].power ?? 1),
    blast: 2,
  };
  m.scale = (m.scale ?? 1) * strength(s);
  m.hp = stats(m).hp;
  s.monsters.push(m);
}
export function travel(s: GameState, zone: number) {
  const t = s.travel;
  Object.assign(t, {
    zone,
    hunt: 0,
    run: null,
    warnings: [],
    delay: cfg.eventDelay,
    event: '',
    chest: null,
  });
  Object.assign(s.hero, {
    x: 320,
    y: 180,
    effects: [],
    trap: null,
    respawn: 0,
    hp: zone === 5 && s.hero.hp > 0 ? s.hero.hp : heroStats(s).hp,
  });
  s.monsters = [];
  cfg.zones[zone].monsters.forEach((type, i) =>
    spawn(s, type, [90, 520, 120, 500, 310][i], [85, 87, 269, 270, 43][i]),
  );
}
export function room(s: GameState) {
  const t = s.travel,
    r = t.run!,
    id = r.rooms[r.index];
  s.monsters = [];
  t.warnings = [];
  t.trapTime = 1;
  Object.assign(s.hero, { x: 110, y: 180, trap: null });
  const bosses = raidBosses(r.kind);
  if (bosses) {
    s.hero.x = 195;
    r.party.forEach((a, i) =>
      Object.assign(a, {
        x: 40 + 23 * Math.floor(i / 10),
        y: 45 + 30 * (i % 10),
      }),
    );
    bosses.forEach((boss, i) => {
      spawn(s, 'golem', 450, bosses.length === 1 ? 180 : 80 + i * 100, boss);
      const m = s.monsters[i];
      m.scale =
        cfg.difficulties[r.difficulty].power * cfg.raid.power * strength(s);
      m.raidHealth =
        ((cfg.raid.health[boss] * (1 + r.party.length)) / cfg.bosses[boss].hp) *
        (bosses.length > 1 ? cfg.raid.trioHealth : 1);
      m.hp = stats(m).hp;
      m.blast = 2 + i * 1.35;
    });
    return;
  }
  r.party.forEach((a, i) => Object.assign(a, { x: 120, y: 105 + i * 75 }));
  cfg.rooms[id].wave.forEach((type, i) =>
    spawn(
      s,
      type,
      435 + i * 54,
      180 + (i === 0 ? 0 : i === 1 ? -82 : 80),
      i === 0 ? cfg.rooms[id].boss : undefined,
    ),
  );
}
export function enter(
  s: GameState,
  kind: number,
  difficulty: number,
  role: Role,
  party: Ally[],
  now: number,
) {
  const t = s.travel;
  refill(t, now);
  if (
    t.run ||
    !t.tickets ||
    t.spent >= cfg.dailyLimit ||
    (kind === 2 && t.daily === t.day) ||
    !unlocked(s, kind) ||
    !cfg.difficulties[difficulty] ||
    (raidBosses(kind)
      ? !cfg.raid.sizes.includes(party.length + 1)
      : party.length !== 3)
  )
    return false;
  if (kind === 2) t.daily = t.day;
  t.tickets--;
  t.spent++;
  t.chest = null;
  t.event = '';
  const rooms = cfg.dungeons[kind].rooms.map((id) =>
    id >= 3
      ? id
      : kind === 1
        ? Math.floor(random(s) * 3)
        : kind === 2
          ? (t.day + id) % 3
          : id,
  );
  t.run = {
    kind,
    difficulty,
    role,
    rooms,
    index: 0,
    floor: 1,
    elapsed: 0,
    level: s.hero.level,
    party,
    command: 4,
    result: '',
    next: 0,
    pressure: 4,
  };
  s.hero.hp = heroStats(s).hp;
  s.hero.effects = [];
  room(s);
  return true;
}
export function advance(s: GameState) {
  const r = s.travel.run!;
  if (r.kind !== 3 || !r.result.startsWith('Victoire')) return;
  r.floor++;
  r.index = 0;
  r.elapsed = 0;
  r.result = '';
  r.pressure = 4;
  s.hero.hp = heroStats(s).hp;
  r.party.forEach((a) => (a.hp = a.max));
  room(s);
}
// Le butin modifie uniquement le profil actif, la liste des objets et les liens du groupe.
export function copyRewards(s: GameState) {
  const p = s.progress,
    id = s.hero.characterId;
  s.progress = {
    ...p,
    camp: { ...p.camp },
    journal: {
      ...p.journal,
      claimed: { ...p.journal.claimed },
      counts: { ...p.journal.counts },
    },
    inventory: p.inventory.slice(),
    heroes: { ...p.heroes, [id]: { ...p.heroes[id] } },
  };
  if (s.travel.run) {
    const b = (s.travel.bonds = { ...s.travel.bonds });
    for (const a of s.travel.run.party) if (b[a.id]) b[a.id] = { ...b[a.id] };
  }
}
export function finish(s: GameState) {
  const t = s.travel,
    r = t.run!;
  if (r.result) return;
  const grade =
      cfg.rewards.find(
        (g, i) => r.elapsed <= (cfg.dungeons[r.kind].times?.[i] ?? g.seconds),
      ) ?? cfg.rewards[3],
    d = cfg.difficulties[r.difficulty];
  const raid = raidBosses(r.kind);
  const relic = cfg.dungeons[r.kind].relic;
  const multiplier = relic
    ? 3
    : raid
      ? cfg.raid.reward[cfg.raid.sizes.indexOf(r.party.length + 1)] *
        (raid.length > 1 ? 1.5 : 1)
      : 1;
  const gold = Math.round(grade.gold * d.reward * r.floor * multiplier);
  copyRewards(s);
  record(s, r.kind === 0 ? 'story' : 'win');
  const drop = reward(
    s,
    true,
    r.level,
    d.reward * multiplier,
    undefined,
    relic
      ? 'mythique'
      : raid && grade.grade !== 'S'
        ? 'rare'
        : (grade.rarity as Rarity),
    d.bonus + r.floor - 1,
    relic,
  );
  if (
    rank(s.progress.guild) &&
    r.party.some((a) => t.favorites.includes(a.id))
  ) {
    s.progress.guild = {
      ...s.progress.guild,
      renown: s.progress.guild.renown + guildRules.victory,
    };
  }
  s.progress.gold += gold;
  s.progress.journal.gems += d.gems ?? 0;
  for (const id of new Set(r.party.map((a) => a.id))) {
    const b = (t.bonds[id] ??= { xp: 0, affinity: 0 });
    b.affinity++;
    b.xp += drop.xp;
  }
  r.result =
    'Victoire · ' +
    grade.grade +
    ' · ' +
    Math.ceil(r.elapsed) +
    ' s · Coffre : ' +
    (gold + drop.gold) +
    ' or, ' +
    drop.xp +
    ' XP · ' +
    (d.gems ? '+' + d.gems + ' gemmes · ' : '') +
    s.progress.lastLoot;
}
export function chooseTarget(a: Ally, s: GameState) {
  const r = s.travel.run!,
    support = r.party.find((p) => p.role === 'Soutien' && p.hp > 0) ?? s.hero;
  // À score égal, la première cible vivante reste prioritaire.
  const point = r.command !== 4 ? s.hero : a.role === 'Tank' ? support : a;
  const damage = r.command === 4 && a.role === 'Dégâts';
  let best: Monster | undefined;
  let min = Infinity;
  for (const m of s.monsters) {
    if (m.hp <= 0) continue;
    let score: number;
    if (damage) {
      const md = stats(m);
      score = (m.hp / md.hp) * 100 - md.range;
    } else score = (m.x - point.x) ** 2 + (m.y - point.y) ** 2;
    if (score < min) {
      best = m;
      min = score;
    }
  }
  return best;
}
export function avoid(a: Point, w: Warning) {
  let x = a.x - w.x,
    y = a.y - w.y;
  if (!x && !y) x = a.x > 320 ? -1 : 1;
  if ((a.x < 90 && x < 0) || (a.x > 550 && x > 0)) x = -x;
  if ((a.y < 110 && y < 0) || (a.y > 250 && y > 0)) y = -y;
  return { x, y };
}
// Choisir un passage dégagé au lieu de fuir le premier cercle vers le suivant.
const exits = Array.from({ length: 16 }, (_, i) => ({
  x: Math.cos((i * Math.PI) / 8),
  y: Math.sin((i * Math.PI) / 8),
}));
export function escapePattern(h: Point, warnings: Warning[]) {
  let best = exits[0],
    score = -Infinity;
  for (const dir of exits) {
    const x = h.x + dir.x * 76,
      y = h.y + dir.y * 76;
    if (x < 16 || x > 624 || y < 32 || y > 344) continue;
    let margin = Infinity;
    for (const w of warnings) {
      const dx = x - w.x,
        dy = y - w.y;
      margin = Math.min(margin, dx * dx + dy * dy - (w.radius + 6) ** 2);
    }
    if (margin > score) {
      best = dir;
      score = margin;
    }
  }
  return best;
}
export const spacing = (distance: number, reach: number, follow: boolean) =>
  distance > reach
    ? 1
    : !follow && reach > 95 && distance < reach * 0.55
      ? -1
      : 0;
export function tickAdventure(
  s: GameState,
  dt: number,
  move: (a: Actor, x: number, y: number, n: number) => void,
  hurt: (m: Monster, n: number) => void,
  show: (a: Actor, text: string) => void,
) {
  const t = s.travel,
    r = t.run,
    h = s.hero,
    ai = cfg.ai[t.ai],
    party = r?.party ?? [],
    members = [h, ...party],
    raid = r && raidBosses(r.kind);
  const max = (a: (typeof members)[number]) =>
    'max' in a ? a.max : heroStats(s).hp;
  const injure = (a: (typeof members)[number], fraction: number) => {
    if (rolling(a, s.time)) return;
    const hit = Math.round(max(a) * fraction),
      blocked = Math.min(a.shield, hit);
    a.shield -= blocked;
    a.hp = Math.max(0, a.hp - hit + blocked);
  };
  if (!r && t.zone !== 5) {
    const region = cfg.zones[t.zone];
    if (
      region.guardian !== undefined &&
      t.hunt >= region.threshold! &&
      !s.monsters.some((m) => m.boss !== undefined && m.hp > 0)
    ) {
      spawn(s, 'golem', 320, 67, region.guardian, true);
      t.hunt = 0;
    }
    if (
      t.zone === prestige.zone &&
      t.hunt >= prestige.hunt &&
      t.event !== 'Boss mondial' &&
      !s.monsters.some((m) => m.boss === prestige.boss && m.hp > 0)
    ) {
      t.event = 'Boss mondial';
      t.delay = cfg.countdown;
    }
    t.delay -= dt;
    if (t.delay <= 0) {
      if (t.event === 'Boss mondial') {
        if (!s.monsters.some((m) => m.boss === prestige.boss && m.hp > 0)) {
          spawn(s, 'golem', 320, 65, prestige.boss, true);
          if (t.zone === prestige.zone) t.hunt = 0;
        }
        t.event = '';
        t.delay = cfg.eventDelay;
      } else if (t.event) {
        t.event = '';
        t.delay = cfg.eventDelay;
      } else {
        // Les gardiens locaux remplacent le boss mondial aléatoire.
        t.event = cfg.events[Math.floor(random(s) * 4)];
        if (region.guardian !== undefined && t.event === 'Boss mondial')
          t.event = 'Coffre caché';
        t.delay = cfg.countdown;
        if (t.event === 'Élite') spawn(s, 'golem', 90, 175, undefined, true);
        if (t.event === 'Invasion')
          for (let i = 0; i < 4; i++)
            spawn(s, 'wolf', 90 + i * 145, 60, undefined, true);
        if (t.event === 'Coffre caché')
          t.chest = { x: 60 + random(s) * 520, y: 55 + random(s) * 250 };
      }
    }
    if (t.chest && dist(h, t.chest) < 31) {
      copyRewards(s);
      reward(s, true, h.level, 1, undefined, 'rare');
      t.chest = null;
      show(h, 'Coffre ouvert');
    }
    s.monsters = s.monsters.filter((m) => !m.temporary || m.hp > 0);
  }
  if (r) {
    if (h.hp <= 0) {
      r.result = 'Défaite · ' + Math.ceil(r.elapsed) + ' s';
      return;
    }
    r.elapsed += dt;
    if (!s.monsters.some((m) => m.hp > 0)) {
      if (r.index === r.rooms.length - 1) {
        finish(s);
        return;
      }
      if ((r.next += dt) >= 1) {
        r.next = 0;
        r.index++;
        room(s);
      }
      return;
    }
    if ((r.pressure -= dt) <= 0) {
      r.pressure = 4;
      const mode = cfg.difficulties[r.difficulty];
      if (mode.markRadius && mode.markDelay && mode.markDamage)
        t.warnings.push({
          x: h.x,
          y: h.y,
          radius: mode.markRadius,
          time: mode.markDelay,
          duration: mode.markDelay,
          power: mode.markDamage,
        });
      for (const a of members)
        if (a.hp > 0) injure(a, raid ? cfg.raid.seal : cfg.sealDamage);
    }
    if ((t.trapTime -= dt) <= 0) {
      t.trapTime = 3;
      for (const [x, y] of cfg.rooms[r.rooms[r.index]].traps)
        t.warnings.push({ x, y, radius: 36, time: 1.35, power: 0.18 });
    }
  }
  for (const m of s.monsters)
    if (m.boss !== undefined && m.hp > 0) {
      const phase = cfg.phases
        .filter((p) => m.hp / stats(m).hp <= p.below)
        .pop()!;
      if ((m.blast = (m.blast ?? 2) - dt) <= 0) {
        m.blast = phase.interval;
        const warn = (x: number, y: number, radius: number, time = 1.45) =>
          t.warnings.push({
            x,
            y,
            radius,
            time,
            duration: time,
            source: m.boss,
            power: 0.34,
          });
        const pattern = cfg.bosses[m.boss].pattern;
        const radius = Math.round(phase.radius * 0.68);
        if (pattern === 'roots') {
          // La tenaille laisse deux sorties perpendiculaires au joueur.
          const count = cfg.phases.indexOf(phase) + 2;
          for (let k = count; k >= 1; k--)
            for (const side of [-1, 1])
              warn(
                h.x + side * k * radius * 1.65,
                h.y,
                radius,
                0.83 + (count - k) * 0.25,
              );
          warn(h.x, h.y, radius + 6, 0.83 + count * 0.25);
        } else if (pattern === 'mirrors') {
          const reach = 2 + cfg.phases.indexOf(phase);
          for (let k = -reach; k <= reach; k++) {
            const offset = k * radius * 1.28;
            warn(h.x + offset, h.y + offset, radius, 1.05);
            warn(h.x + offset, h.y - offset, radius, 1.94);
          }
        } else if (pattern === 'beacon') {
          // Une seule rotation échantillonnée au lancement, sans suivre la fuite du héros.
          const start = Math.atan2(h.y - m.y, h.x - m.x);
          const beams = 3 + cfg.phases.indexOf(phase);
          warn(m.x, m.y, radius + 14, 1.15);
          for (let k = 0; k < beams; k++) {
            const angle = start + (k * Math.PI * 2) / beams;
            for (let n = 1; n <= 3; n++) {
              const distance = n * radius * 1.87;
              warn(
                m.x + Math.cos(angle) * distance,
                m.y + Math.sin(angle) * distance,
                radius,
                1.05 + k * 0.28,
              );
            }
          }
        } else if (pattern === 'cross') {
          warn(h.x, h.y, radius, 1.25);
          for (const d of [-1, 1]) {
            warn(h.x + d * radius * 1.9, h.y, radius, 1.75);
            warn(h.x, h.y + d * radius * 1.9, radius, 1.75);
          }
        } else if (pattern === 'fuse') {
          for (let k = 0; k < 3; k++)
            warn(
              m.x + ((h.x - m.x) * k) / 2,
              m.y + ((h.y - m.y) * k) / 2,
              radius + 6,
              1.05 + k * 0.45,
            );
        } else if (pattern === 'crown') {
          warn(h.x, h.y, radius, 1.15);
          for (let k = 0; k < 6; k++) {
            const angle = (k * Math.PI) / 3 + phase.interval;
            warn(
              h.x + Math.cos(angle) * 104,
              h.y + Math.sin(angle) * 104,
              radius * 0.7,
              1.95,
            );
          }
        } else if (pattern === 'tide') {
          for (let k = -2; k <= 2; k++)
            warn(h.x + k * radius * 1.9, h.y, radius, 1.3 + Math.abs(k) * 0.22);
        } else if (pattern === 'forge') {
          warn(m.x, m.y, phase.radius + 18, 1.32);
          warn(h.x, h.y, radius, 1.95);
        } else if (pattern === 'eclipse') {
          warn(h.x, h.y, radius, 1.18);
          for (let k = 0; k < 4; k++) {
            const angle = (k * Math.PI) / 2 + phase.interval;
            warn(
              h.x + Math.cos(angle) * 100,
              h.y + Math.sin(angle) * 100,
              radius * 0.72,
              1.75,
            );
          }
        } else if (!raid) warn(h.x, h.y, phase.radius);
        else {
          // Guetteur : salve en ligne. Varkel : onde au contact. Ancien : météores.
          const radius = Math.round(phase.radius * 0.72);
          warn(h.x, h.y, radius);
          if (m.boss === 0) {
            warn(h.x, h.y - radius * 1.8, radius, 1.65);
            warn(h.x, h.y + radius * 1.8, radius, 1.65);
          }
          if (m.boss === 1) warn(m.x, m.y, phase.radius + 12, 1.8);
          const live = party.filter((a) => a.hp > 0);
          const count = Math.ceil(members.length / (m.boss === 2 ? 10 : 20));
          for (let i = 0; i < count && live.length; i++) {
            const [a] = live.splice(Math.floor(random(s) * live.length), 1);
            warn(a.x, a.y, radius, 1.55);
          }
        }
      }
    }
  // L’esquive précède la résolution des zones dangereuses.
  for (const a of party) {
    const danger = t.warnings.find(
      (w) => w.time <= ai.dodge && dist(a, w) < w.radius + 8,
    );
    const v = danger
      ? (danger.source ?? 0) >= 9
        ? escapePattern(a, t.warnings)
        : avoid(a, danger)
      : undefined;
    advanceRoll(a, s.time, dt, v?.x ?? 0, v?.y ?? 0, !!danger, move);
  }
  for (const w of t.warnings)
    if ((w.time -= dt) <= 0)
      for (const a of members)
        if (a.hp > 0 && dist(a, w) < w.radius) injure(a, w.power);
  t.warnings = t.warnings.filter((w) => w.time > 0);
  if (!r) return;
  for (let slot = 0; slot < party.length; slot++) {
    const a = party[slot];
    if (a.hp <= 0) continue;
    a.cooldown -= dt;
    a.skill -= dt;
    a.guard -= dt;
    if (rolling(a, s.time)) {
      a.action = 'Esquive';
      continue;
    }
    const w = t.warnings.find(
      (w) => w.time < ai.dodge && dist(a, w) < w.radius + 8,
    );
    if (w) {
      const v =
        (w.source ?? 0) >= 9 ? escapePattern(a, t.warnings) : avoid(a, w);
      move(a, v.x, v.y, ai.speed * 1.5 * dt);
      a.action = 'Esquive';
      continue;
    }
    const c = character(a.id),
      path = pathFor(a.id, a.specialization),
      ultimateSkill = path?.ultimate ?? c.ultimate,
      target = chooseTarget(a, s);
    if (!target) continue;
    if (h.hp <= 0) continue;
    // En raid les soins restent dans une escouade de dix.
    const groupStart = 10 * Math.floor((slot + 1) / 10);
    const patients =
      raid && a.role === 'Soutien'
        ? members.slice(groupStart, groupStart + 10)
        : members;
    const ultimate = a.charge >= 100 && (a.order || r.command !== 0);
    if (ultimate) {
      a.charge = 0;
      a.order = false;
      show(a, ultimateSkill.name);
      if (path && ultimateSkill.effect === 'area') {
        for (const m of s.monsters)
          if (m.hp > 0 && dist(a, m) <= ultimateSkill.range)
            hurt(m, a.attack * ultimateSkill.power);
        continue;
      }
      if (a.role === 'Soutien')
        for (const b of patients) {
          if (b.hp > 0)
            b.hp = Math.min(
              max(b),
              b.hp + Math.round(max(b) * ultimateSkill.power),
            );
        }
      else if (a.role === 'Tank')
        a.shield = Math.round(a.max * (path ? 0.8 : 0.6));
      else hurt(target, a.attack * ultimateSkill.power);
      continue;
    }
    // Seul le soigneur disponible a besoin de comparer les PV.
    let weak: (typeof members)[number] = patients.includes(h) ? h : a;
    if (a.role === 'Soutien' && a.skill <= 0) {
      let ratio = weak.hp / max(weak);
      for (const b of patients) {
        if (b.hp > 0 && b.hp / max(b) < ratio) {
          weak = b;
          ratio = b.hp / max(b);
        }
      }
      if (
        weak.hp <
          max(weak) * (path?.skills[1].effect === 'shield' ? 0.98 : 0.92) ||
        (patients.includes(h) && h.effects.length)
      ) {
        const spell =
          path?.skills.find(
            (k) => k.effect === 'heal' || k.effect === 'shield',
          ) ?? c.skills[1];
        a.action = spell.name;
        a.skill = spell.cooldown * 0.32;
        weak.hp = Math.min(
          max(weak),
          weak.hp + Math.round(max(weak) * ai.heal),
        );
        for (const b of patients)
          if (b.hp > 0 && b !== weak)
            b.hp = Math.min(max(b), b.hp + Math.round(max(b) * ai.heal * 0.45));
        weak.shield = Math.round(
          max(weak) * (spell.effect === 'shield' ? 0.22 : 0.1),
        );
        if (patients.includes(h)) h.effects = [];
        a.charge += 20;
        show(weak, '+' + spell.name);
        continue;
      }
    }
    const follow =
      r.command === 0 || (r.command === 2 && dist(target, h) > 120);
    const goal = follow ? h : target,
      d = dist(a, goal),
      reach = follow ? 42 : c.range;
    const dir = spacing(d, reach, follow);
    a.action = follow ? 'Suivre' : 'Attaque';
    if (raid && !follow) {
      // Répartir les alliés autour de leur cible sans bloquer leur portée.
      const angle = slot * 2.39996;
      const radius = c.range * (0.62 + 0.1 * (slot % 4));
      const x = target.x + Math.cos(angle) * radius - a.x,
        y = target.y + Math.sin(angle) * radius - a.y;
      if (Math.hypot(x, y) > 4) move(a, x, y, ai.speed * dt);
    } else if (dir)
      move(a, (goal.x - a.x) * dir, (goal.y - a.y) * dir, ai.speed * dt);
    if (a.role === 'Tank' && dist(a, target) < 115 && !follow && a.skill <= 0) {
      a.guard = path?.skills[0].effect === 'taunt' ? 5 : 4;
      a.skill = 6;
      a.shield = Math.round(
        a.max * (path?.skills[1].effect === 'shield' ? 0.25 : 0.14),
      );
      a.action =
        path?.skills.find((k) => k.effect === 'taunt' || k.effect === 'shield')
          ?.name ?? 'Provocation';
      show(a, a.action);
    }
    if (dist(a, target) <= c.range + 5 && a.cooldown <= 0) {
      const spell =
        a.role === 'Dégâts' && a.skill <= 0
          ? (path?.skills.find((k) =>
              [
                'hit',
                'area',
                'freeze',
                'stun',
                'dash',
                'burn',
                'drain',
                'poison',
              ].includes(k.effect),
            ) ??
            c.skills.find((k) =>
              [
                'hit',
                'area',
                'burn',
                'poison',
                'stun',
                'freeze',
                'dash',
                'drain',
              ].includes(k.effect),
            ))
          : null;
      a.cooldown =
        c.attackInterval / (path?.passive.key === 'speed' ? 1.09 : 1);
      a.charge += 12;
      if (spell) {
        a.skill =
          spell.cooldown * (path?.passive.key === 'cooldown' ? 0.92 : 1);
        if (path && spell.effect === 'area')
          for (const m of s.monsters)
            if (m !== target && m.hp > 0 && dist(m, a) <= spell.range)
              hurt(m, a.attack * spell.power);
        if (path && spell.effect === 'drain')
          a.hp = Math.min(a.max, a.hp + Math.round(a.attack * 0.5));
        if (
          path &&
          (spell.effect === 'freeze' || spell.effect === 'stun') &&
          !target.effects.some((e) => e.kind === spell.effect)
        )
          target.effects.push({
            kind: spell.effect,
            power: 0,
            remaining: spell.duration,
            tick: 1,
          });
        show(a, spell.name);
      }
      hurt(
        target,
        Math.max(
          1,
          a.attack * (spell?.power ?? c.attackInterval) -
            stats(target).defense * 0.5,
        ),
      );
    }
  }
}
