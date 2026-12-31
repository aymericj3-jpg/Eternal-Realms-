import { harvest, route, riding } from './guild';
import { rules as prestige } from './prestigeModel';
import { skillAt } from './specializations';
import { advanceRoll, rolling } from './roll';
import { petFor } from './campModel';
import { drink, record } from './quests';
import {
  cfg,
  enemyType,
  escapePattern,
  regionLevel,
  newTravel,
  travel,
  copyRewards,
  tickAdventure,
  stats,
  xpRate,
  avoid,
} from './adventure';
import type { Slot } from './progressionModel';
import { damage } from './combat';
import { character, derived, type Character, type Skill } from './characters';
import type {
  Actor,
  GameState,
  Monster,
  StatusKind,
} from './GameStateProvider';
import data from '../data/monsters.json';
import balance from '../data/balance.json';
import { newProgression } from './progressionModel';
import {
  heroStats,
  reward,
  skillBonus,
  prepareHero,
  grantStarter,
} from './progression';

export const WIDTH = 640,
  HEIGHT = 360;
export const monsters = data;
export const distance = (
  a: { x: number; y: number },
  b: { x: number; y: number },
) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export const monsterData = enemyType;
export const monsterStats = stats;
export type Event = {
  kind:
    | 'poison'
    | 'burn'
    | 'damage'
    | 'critical'
    | 'heal'
    | 'dodge'
    | 'shield'
    | 'skill'
    | 'death'
    | 'loot'
    | 'level';
  x: number;
  y: number;
  text: string;
  range?: number;
  targetX?: number;
  targetY?: number;
  rarity?: string;
};
export type Input = { x: number; y: number; skill?: number; roll?: boolean };
export const initial = (
  id = 'guerrier',
  seed = 12345,
  types = data.map((m) => m.id),
): GameState => {
  const c = character(id),
    st = derived(c);
  const spawns = [
    [520, 170],
    [470, 65],
    [110, 80],
    [130, 275],
    [540, 285],
    [320, 48],
  ];
  const state: GameState = {
    version: 8,
    travel: newTravel(),
    progress: newProgression(c.id),
    hero: {
      characterId: c.id,
      level: 1,
      x: 320,
      y: 180,
      hp: st.hp,
      cooldown: 0,
      effects: [],
      resource: c.resource === 'rage' ? 35 : 100,
      rage: 0,
      skillCooldowns: [0, 0, 0, 0, 0, 0, 0],
      skillLock: 0,
      shield: 0,
      shieldTime: 0,
      buff: 0,
      buffTime: 0,
      stealth: 0,
      trap: null,
      summon: 0,
      summonPower: 0,
      summonTick: 0,
      combo: 0,
      respawn: 0,
    },
    monsters: types.map((type, i) => {
      const [x, y] = spawns[i % spawns.length];
      return {
        id: i,
        type,
        level: 1,
        x,
        y,
        spawnX: x,
        spawnY: y,
        hp: monsterData(type).hp,
        cooldown: 0,
        effects: [],
        mode: 'errance',
        timer: 0,
        heading: i,
        taunt: 0,
        fled: false,
      };
    }),
    kills: 0,
    deaths: 0,
    seed: seed >>> 0,
    time: 0,
  };
  grantStarter(state, c.id);
  return state;
};
export function switchCharacter(old: GameState, id: string): GameState {
  if (old.hero.characterId === id) return old;
  const s = initial(id, old.seed);
  s.progress = structuredClone(old.progress);
  s.travel = structuredClone(old.travel);
  s.kills = old.kills;
  s.deaths = old.deaths;
  s.time = old.time;
  prepareHero(s, id);
  travel(s, s.travel.zone);
  return s;
}
function rng(s: GameState) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
function move(a: Actor, x: number, y: number, amount: number) {
  const n = Math.max(1, Math.sqrt(x * x + y * y));
  a.x = clamp(a.x + (x / n) * amount, 16, WIDTH - 16);
  a.y = clamp(a.y + (y / n) * amount, 32, HEIGHT - 16);
}
const has = (a: Actor, kind: StatusKind) =>
  a.effects.some((e) => e.kind === kind);
function status(a: Actor, kind: StatusKind, power: number, duration: number) {
  const prior = a.effects.find((e) => e.kind === kind);
  if (prior) {
    prior.remaining = Math.max(prior.remaining, duration);
    prior.power = Math.max(prior.power, power);
  } else a.effects.push({ kind, power, remaining: duration, tick: 1 });
}
function event(
  events: Event[],
  kind: Event['kind'],
  a: Actor,
  text: string,
  range?: number,
) {
  events.push({ kind, x: a.x, y: a.y, text, range });
}
function hitHero(
  s: GameState,
  power: number,
  events: Event[],
  kind: Event['kind'] = 'damage',
) {
  const h = s.hero,
    c = character(h.characterId),
    st = heroStats(s);
  if (h.hp <= 0) return;
  if (rolling(h, s.time) || rng(s) < st.dodge || h.stealth > 0) {
    event(events, 'dodge', h, 'Esquive');
    return;
  }
  let amount = damage(power, st.defense);
  if (c.id === 'chevalier') amount = Math.max(1, Math.round(amount * 0.83));
  const absorbed = Math.min(h.shield, amount);
  h.shield -= absorbed;
  amount -= absorbed;
  h.hp = Math.max(0, h.hp - amount);
  if (amount) event(events, kind, h, '−' + amount);
  if (absorbed) event(events, 'shield', h, '−' + absorbed + ' 🛡');
  h.rage = Math.min(100, h.rage + balance.rageOnDamage);
  if (c.resource === 'rage') h.resource = Math.min(100, h.resource + 8);
}
function hurtMonster(
  s: GameState,
  m: Monster,
  amount: number,
  events: Event[],
  kind: Event['kind'] = 'damage',
) {
  if (m.hp <= 0) return;
  const actual = Math.min(m.hp, Math.max(1, Math.round(amount)));
  m.hp -= actual;
  event(events, kind, m, String(Math.round(actual)));
  if (m.hp <= 0) {
    m.mode = 'mort';
    m.timer = balance.respawnSeconds;
    m.effects = [];
    s.kills++;
    copyRewards(s);
    const book = s.progress.prestige.bestiary;
    const species = m.boss === undefined ? m.type : 'boss' + m.boss;
    s.progress.prestige = {
      ...s.progress.prestige,
      bestiary: { ...book, [species]: (book[species] ?? 0) + 1 },
    };
    record(s, m.type, true);
    const pet = petFor(s),
      camp = s.progress.camp;
    if (pet && ++camp.steps >= pet.pickup) {
      camp.steps = 0;
      camp.found++;
      s.progress.materials++;
      event(events, 'loot', s.hero, pet.name.split(' ')[0] + ' +1 matériau');
    }
    const t = s.travel,
      r = t.run,
      slots = cfg.zones[t.zone].loot;
    if (!r && t.zone === prestige.zone) {
      if (m.boss === prestige.boss) t.finalBoss = true;
      else if (!s.monsters.some((a) => a.boss === prestige.boss && a.hp > 0))
        t.hunt = Math.min(prestige.hunt, t.hunt + 1);
    }
    const region = cfg.zones[t.zone];
    let relic;
    if (!r && region.guardian !== undefined) {
      if (m.boss === region.guardian) {
        const drops = cfg.bosses[m.boss].drops!;
        const victories = t.trophies[m.boss] ?? 0;
        relic = drops[victories % drops.length];
        t.trophies = { ...t.trophies, [m.boss]: victories + 1 };
        record(s, 'guardian' + m.boss);
        t.warnings = t.warnings.filter((w) => w.source !== m.boss);
      } else if (
        !s.monsters.some(
          (other) => other.boss === region.guardian && other.hp > 0,
        )
      ) {
        t.hunt = Math.min(region.threshold!, t.hunt + 1);
      }
    }
    const result = reward(
      s,
      monsterData(m.type).kind === 'elite',
      m.level,
      r ? cfg.difficulties[r.difficulty].reward : xpRate(t.zone, s.hero.level),
      !r && rng(s) < 0.5
        ? (slots[Math.floor(rng(s) * slots.length)] as Slot)
        : undefined,
      relic && m.boss !== undefined && cfg.bosses[m.boss].quality === 'mythique'
        ? 'mythique'
        : undefined,
      r ? cfg.difficulties[r.difficulty].bonus : 0,
      relic,
    );
    for (const id of new Set(r?.party.map((a) => a.id))) {
      const b = (t.bonds[id] ??= { xp: 0, affinity: 0 });
      b.xp += Math.ceil(result.xp * 0.3);
    }
    event(events, 'death', m, 'Vaincu');
    event(events, 'loot', m, '+' + result.xp + ' XP · +' + result.gold + ' or');
    if (relic) event(events, 'loot', m, s.progress.lastLoot);
    events[events.length - 1].rarity = result.item?.rarity;
    if (result.levels)
      event(events, 'level', s.hero, 'Niveau ' + s.hero.level + ' !');
  }
}
function heal(s: GameState, amount: number, events: Event[]) {
  const h = s.hero,
    max = heroStats(s).hp;
  const v = Math.min(max - h.hp, Math.max(0, Math.round(amount)));
  h.hp += v;
  if (v) event(events, 'heal', h, '+' + v);
}
// Calcul commun aux attaques automatiques et aux compétences.
function strike(
  s: GameState,
  m: Monster,
  power: number,
  events: Event[],
  area = false,
) {
  const h = s.hero,
    c = character(h.characterId),
    st = heroStats(s),
    md = monsterStats(m);
  let multiplier = 1 + h.buff;
  if (c.id === 'berserker') multiplier += 0.48 * (1 - h.hp / st.hp);
  if (c.id === 'paladin' && md.undead) multiplier += 0.27;
  if (c.id === 'mage' && area) multiplier += 0.18;
  if (c.id === 'cryomancien' && has(m, 'freeze')) multiplier += 0.2;
  if (c.id === 'assassin' && h.stealth > 0) {
    multiplier += 0.6;
    h.stealth = 0;
  }
  if (c.id === 'moine') {
    h.combo = (h.combo + 1) % 3;
    if (h.combo === 0) multiplier += 0.45;
  }
  const critical = rng(s) < st.crit;
  const n = damage(
    st.attack *
      power *
      multiplier *
      (critical ? balance.criticalMultiplier : 1),
    md.defense * (c.id === 'arbaletrier' ? 0.45 : 1),
  );
  hurtMonster(s, m, n, events, critical ? 'critical' : 'damage');
  h.rage = Math.min(100, h.rage + balance.rageOnHit);
  if (c.resource === 'rage') h.resource = Math.min(100, h.resource + 7);
  return n;
}
export function nearest(s: GameState, range = Infinity) {
  let best: Monster | undefined;
  let limit = range * range;
  for (const m of s.monsters) {
    if (m.hp <= 0) continue;
    const d = (m.x - s.hero.x) ** 2 + (m.y - s.hero.y) ** 2;
    if (d < limit || (!best && d === limit)) {
      limit = d;
      best = m;
    }
  }
  return best;
}
const selfEffects = [
  'shield',
  'heal',
  'buff',
  'stealth',
  'retreat',
  'taunt',
  'trap',
];
export function canUse(s: GameState, index: number): boolean {
  const h = s.hero,
    c = character(h.characterId),
    skill = skillAt(s, index);
  if (
    !skill ||
    h.hp <= 0 ||
    h.skillCooldowns[index] > 0 ||
    h.skillLock > 0 ||
    has(h, 'stun') ||
    (index === 4 ? h.rage < 100 : h.resource < skill.cost)
  )
    return false;
  return (
    selfEffects.includes(skill.effect) || !!nearest(s, skill.range || c.range)
  );
}
function cast(
  s: GameState,
  c: Character,
  skill: Skill,
  index: number,
  events: Event[],
) {
  if (!canUse(s, index)) return;
  const h = s.hero,
    st = heroStats(s),
    target = nearest(s, skill.range || c.range);
  const bonus = skillBonus(s, index);
  skill = { ...skill, power: skill.power * bonus.power };
  h.skillCooldowns[index] = skill.cooldown * (1 - bonus.cooldown);
  h.skillLock = 0.65;
  h.cooldown = Math.max(h.cooldown, 0.35);
  if (index === 4) h.rage = 0;
  else h.resource -= skill.cost;
  event(events, 'skill', h, skill.name, Math.min(200, skill.range || 60));
  if (target) {
    const ev = events[events.length - 1];
    ev.targetX = target.x;
    ev.targetY = target.y;
  }
  switch (skill.effect) {
    case 'heal':
      if (s.travel.run?.role === 'Soutien')
        for (const a of s.travel.run.party)
          if (a.hp > 0)
            a.hp = Math.min(a.max, a.hp + Math.round(a.max * skill.power));
      heal(s, st.hp * skill.power * (c.id === 'pretre' ? 1.2 : 1), events);
      break;
    case 'shield':
      h.shield = Math.max(
        h.shield,
        Math.round(st.hp * skill.power * (c.id === 'pretre' ? 1.2 : 1)),
      );
      h.shieldTime = skill.duration;
      break;
    case 'buff':
      h.buff = skill.power;
      h.buffTime = skill.duration;
      break;
    case 'stealth':
      h.stealth = skill.duration;
      break;
    case 'retreat': {
      const m = nearest(s);
      if (m) {
        const d = distance(h, m) || 1;
        move(h, (h.x - m.x) / d, (h.y - m.y) / d, skill.range);
      }
      break;
    }
    case 'trap': {
      const d = target ? distance(h, target) || 1 : 1;
      const reach = target ? Math.min(d, skill.range * 0.65) : 0;
      h.trap = {
        x: h.x + (target ? ((target.x - h.x) / d) * reach : 0),
        y: h.y + (target ? ((target.y - h.y) / d) * reach : 0),
        remaining: 8,
        power: skill.power,
        stun: skill.duration,
      };
      const marker = events[events.length - 1];
      marker.targetX = h.trap.x;
      marker.targetY = h.trap.y;
      break;
    }
    case 'taunt':
      for (const m of s.monsters)
        if (m.hp > 0 && distance(m, h) < skill.range) m.taunt = skill.duration;
      break;
    case 'summon':
      h.summon =
        skill.duration +
        (c.id === 'invocateur' || c.id === 'necromancien' ? 2 : 0);
      h.summonPower = skill.power * (c.id === 'invocateur' ? 1.15 : 1);
      h.summonTick = 0;
      break;
    case 'dash':
      if (target) {
        const d = distance(h, target) || 1;
        move(
          h,
          (target.x - h.x) / d,
          (target.y - h.y) / d,
          Math.max(0, d - 27),
        );
        strike(s, target, skill.power, events);
      }
      break;
    case 'area':
      for (const m of s.monsters)
        if (m.hp > 0 && distance(h, m) <= skill.range)
          strike(s, m, skill.power, events, true);
      break;
    default: {
      if (!target) break;
      const n = strike(s, target, skill.power, events);
      if (skill.effect === 'drain')
        heal(s, n * (c.id === 'necromancien' ? 0.85 : 0.5), events);
      if (
        skill.effect === 'poison' ||
        skill.effect === 'burn' ||
        skill.effect === 'freeze' ||
        skill.effect === 'stun'
      ) {
        const targets =
          skill.effect === 'freeze' &&
          (skill.name === 'Nova glaciale' || index === 4)
            ? s.monsters.filter((m) => distance(m, h) <= skill.range)
            : [target];
        for (const m of targets)
          if (m.hp > 0)
            status(
              m,
              skill.effect,
              st.attack * (c.id === 'pyromancien' ? 0.27 : 0.2),
              skill.duration +
                (c.id === 'pyromancien' && skill.effect === 'burn'
                  ? 1.5
                  : c.id === 'cryomancien' && skill.effect === 'freeze'
                    ? 1
                    : 0),
            );
      }
    }
  }
  if (index === 4) h.rage = 0;
}
function tickEffects(s: GameState, a: Actor, dt: number, events: Event[]) {
  if (!a.effects.length) return;
  for (const e of a.effects) {
    e.remaining -= dt;
    e.tick -= dt;
    if (
      (e.kind === 'burn' || e.kind === 'poison') &&
      e.tick <= 0 &&
      e.remaining >= 0
    ) {
      e.tick += 1;
      if (a === s.hero) hitHero(s, e.power, events, e.kind);
      else hurtMonster(s, a as Monster, e.power, events, e.kind);
    }
  }
  a.effects = a.effects.filter((e) => e.remaining > 0);
}
// En mode Auto, garde les compétences défensives pour les moments utiles.
export function autoWants(s: GameState, index: number): boolean {
  if (!canUse(s, index)) return false;
  const h = s.hero,
    skill = skillAt(s, index)!;
  if (!selfEffects.includes(skill.effect)) return true;
  const life = h.hp / heroStats(s).hp,
    close = !!nearest(s, 180);
  switch (skill.effect) {
    case 'heal':
      return (
        life < 0.65 ||
        (s.travel.run?.role === 'Soutien' &&
          s.travel.run.party.some((a) => a.hp > 0 && a.hp < a.max * 0.65))
      );
    case 'shield':
      return close && life < 0.8;
    case 'retreat':
      return close && life < 0.5;
    default:
      return close;
  }
}
// Transition pure; l'IA et le hasard sont reproductibles depuis la sauvegarde.
export function step(
  old: GameState,
  input: Input,
  dt: number,
): { state: GameState; events: Event[] } {
  // Copie uniquement la simulation; le butin déclenche une copie isolée de la réserve.
  const s: GameState = {
      ...old,
      travel: {
        ...old.travel,
        warnings: old.travel.warnings.map((w) => ({ ...w })),
        run: old.travel.run
          ? {
              ...old.travel.run,
              party: old.travel.run.party.map((a) => ({ ...a })),
            }
          : null,
      },
      hero: {
        ...old.hero,
        trap: old.hero.trap && { ...old.hero.trap },
        effects: old.hero.effects.map((e) => ({ ...e })),
      },
      monsters: old.monsters.map((m) => ({
        ...m,
        effects: m.effects.map((e) => ({ ...e })),
      })),
    },
    h = s.hero,
    c = character(h.characterId),
    st = heroStats(s),
    events: Event[] = [];
  dt = clamp(dt, 0, 0.1);
  const t = s.travel,
    r = t.run;
  if (r?.result) return { state: old, events };
  s.time += dt;
  const evade = advanceRoll(
    h,
    s.time,
    dt,
    input.x,
    input.y,
    !!input.roll,
    move,
  );
  if (h.hp > 0 || r)
    tickAdventure(
      s,
      dt,
      move,
      (m, n) => hurtMonster(s, m, n, events),
      (a, msg) => event(events, 'skill', a, msg),
    );
  if (r?.result) return { state: s, events };
  if (h.hp <= 0 && old.hero.hp > 0) {
    s.deaths++;
    h.respawn = balance.heroRespawnSeconds;
    if (r) r.result = 'Défaite · ' + Math.ceil(r.elapsed) + ' s';
    return { state: s, events };
  }
  if (t.auto && h.hp > 0 && !input.x && !input.y) {
    if (
      s.progress.camp.autoPotion &&
      h.hp < st.hp * 0.3 &&
      s.progress.journal.potions > 0 &&
      s.time >= s.progress.journal.readyAt
    ) {
      s.progress = { ...s.progress, journal: { ...s.progress.journal } };
      const before = h.hp;
      if (drink(s)) event(events, 'heal', h, '+' + (h.hp - before));
    }
    const w = t.warnings.find((w) => distance(h, w) < w.radius + 5),
      node = route(s),
      target = t.chest ?? node ?? nearest(s);
    const v = w
      ? (w.source ?? 0) >= 9
        ? escapePattern(h, t.warnings)
        : avoid(h, w)
      : target && distance(h, target) > (t.chest || node ? 20 : c.range * 0.85)
        ? { x: target.x - h.x, y: target.y - h.y }
        : { x: 0, y: 0 };
    input = {
      ...v,
      skill: input.skill ?? [4, 5, 6, 0, 1, 2, 3].find((i) => autoWants(s, i)),
    };
  }

  for (const m of s.monsters) {
    if (m.hp <= 0) {
      if (r || m.temporary) continue;
      m.timer -= dt;
      if (m.timer <= 0) {
        m.level = t.zone === 5 ? 1 : regionLevel(t.zone, h.level);
        m.hp = monsterStats(m).hp;
        m.x = m.spawnX;
        m.y = m.spawnY;
        m.mode = 'errance';
        m.cooldown = 0;
        m.fled = false;
        m.taunt = 0;
        m.effects = [];
        m.timer = 1;
      }
      continue;
    }
    tickEffects(s, m, dt, events);
  }
  if (h.hp <= 0) {
    h.respawn -= dt;
    if (h.respawn <= 0) {
      s.hero = { ...initial(c.id).hero, level: h.level, hp: st.hp };
      if (cfg.zones[t.zone].guardian !== undefined) t.warnings = [];
      for (const m of s.monsters) {
        if (
          m.hp > 0 &&
          m.boss !== undefined &&
          m.boss === cfg.zones[t.zone].guardian
        ) {
          m.hp = monsterStats(m).hp;
          m.effects = [];
          m.blast = 2;
          m.cooldown = 0;
        }
        m.x = m.spawnX;
        m.y = m.spawnY;
        m.mode = m.hp > 0 ? 'errance' : 'mort';
      }
    }
    return { state: s, events };
  }
  h.cooldown = Math.max(0, h.cooldown - dt);
  h.skillLock = Math.max(0, h.skillLock - dt);
  h.skillCooldowns = h.skillCooldowns.map((cd) => Math.max(0, cd - dt));
  h.resource = Math.min(
    100,
    h.resource + dt * balance.resourceRegen[c.resource],
  );
  h.shieldTime -= dt;
  if (h.shieldTime <= 0) h.shield = 0;
  h.buffTime -= dt;
  if (h.buffTime <= 0) h.buff = 0;
  h.stealth = Math.max(0, h.stealth - dt);
  h.summon = Math.max(0, h.summon - dt);
  h.summonTick -= dt;
  tickEffects(s, h, dt, events);
  if (!evade && !has(h, 'stun'))
    move(
      h,
      input.x,
      input.y,
      c.speed *
        dt *
        (1 + (riding(s)?.speed ?? 0) / 100) *
        (has(h, 'freeze') ? 0.4 : 1),
    );
  const gathered = harvest(s);
  if (gathered) event(events, 'loot', h, gathered);
  if (!evade && input.skill !== undefined) {
    const skill = skillAt(s, input.skill);
    if (skill) cast(s, c, skill, input.skill, events);
  }
  const target = nearest(s, c.range);
  if (!evade && h.hp > 0 && !has(h, 'stun') && target && h.cooldown <= 0) {
    strike(s, target, c.attackInterval, events);
    h.cooldown = c.attackInterval / (1 + st.speed);
  }
  if (h.trap) {
    h.trap.remaining -= dt;
    const caught = s.monsters.find(
      (m) => m.hp > 0 && distance(m, h.trap!) < 28,
    );
    if (caught) {
      strike(s, caught, h.trap.power, events);
      if (caught.hp > 0) status(caught, 'stun', 0, h.trap.stun);
      h.trap = null;
    } else if (h.trap.remaining <= 0) h.trap = null;
  }
  if ((h.summon > 0 || c.id === 'chasseur') && h.summonTick <= 0) {
    const m = nearest(s, 175);
    if (m) {
      strike(s, m, h.summon > 0 ? h.summonPower * 0.65 : 0.26, events);
      h.summonTick = 1.15;
    }
  }
  for (const m of s.monsters) {
    if (m.hp <= 0 || h.hp <= 0) continue;
    // Une attaque peut éliminer le protecteur entre deux monstres.
    let victim: GameState['hero'] | import('./adventure').Ally = h;
    if (r && m.taunt <= 0) {
      let closest = (m.x - h.x) ** 2 + (m.y - h.y) ** 2;
      for (const ally of r.party) {
        if (ally.hp <= 0) continue;
        if (ally.guard > 0) {
          victim = ally;
          break;
        }
        const gap = (m.x - ally.x) ** 2 + (m.y - ally.y) ** 2;
        if (gap < closest) {
          victim = ally;
          closest = gap;
        }
      }
    }
    const md = monsterStats(m),
      d = distance(m, victim),
      dx = (victim.x - m.x) / (d || 1),
      dy = (victim.y - m.y) / (d || 1);
    m.cooldown -= dt;
    m.taunt = Math.max(0, m.taunt - dt);
    m.timer -= dt;
    if (has(m, 'stun')) continue;
    const speed = md.speed * (has(m, 'freeze') ? 0.23 : 1);
    if (
      m.hp < md.hp * 0.18 &&
      md.kind !== 'elite' &&
      !m.fled &&
      m.taunt === 0
    ) {
      m.mode = 'fuite';
      m.fled = true;
      m.timer = 1.15;
    }
    if (m.mode === 'fuite' && m.timer > 0) {
      move(m, -dx, -dy, speed * dt);
      continue;
    }
    if (!r && (d > balance.monsterAggro || h.stealth > 0) && m.taunt <= 0) {
      m.mode = 'errance';
      if (m.timer <= 0) {
        m.heading = rng(s) * Math.PI * 2;
        m.timer = 1 + rng(s) * 2;
      }
      if (distance(m, { x: m.spawnX, y: m.spawnY }) > 45)
        move(m, m.spawnX - m.x, m.spawnY - m.y, speed * 0.3 * dt);
      else move(m, Math.cos(m.heading), Math.sin(m.heading), speed * 0.25 * dt);
      continue;
    }
    if (d > md.range) {
      m.mode = 'poursuite';
      move(m, dx, dy, speed * dt);
    } else {
      m.mode = 'attaque';
      if (md.kind === 'ranged' && d < md.range * 0.55)
        move(m, -dx, -dy, speed * 0.75 * dt);
      if (m.cooldown <= 0) {
        if (rolling(victim, s.time)) {
          m.cooldown = md.interval;
          event(events, 'dodge', victim, 'Esquive');
          continue;
        }
        if ('defense' in victim) {
          const n = damage(md.attack, victim.defense),
            absorb = Math.min(victim.shield, n);
          victim.shield -= absorb;
          victim.hp = Math.max(0, victim.hp - n + absorb);
          m.cooldown = md.interval;
          continue;
        }
        hitHero(s, md.attack, events);
        m.cooldown = md.interval;
        if (h.hp > 0 && rng(s) < 0.18) {
          if (m.type === 'moth') status(h, 'poison', 16, 3);
          if (m.type === 'scorpion') status(h, 'burn', 20, 2);
          if (m.type === 'sentinel') status(h, 'stun', 0, 0.5);
          if (m.type === 'crab') status(h, 'poison', 14, 3);
          if (m.type === 'salamander') status(h, 'burn', 18, 3);
          if (m.type === 'ray') status(h, 'freeze', 0, 0.85);
          if (m.type === 'slime') status(h, 'poison', 10, 3);
          if (m.type === 'wisp') status(h, 'burn', 12, 3);
          if (m.type === 'golem') status(h, 'stun', 0, 0.6);
          if (m.type === 'skeleton') status(h, 'freeze', 0, 1.2);
        }
      }
    }
  }
  if (h.hp <= 0) {
    s.deaths++;
    if (r) r.result = 'Défaite · ' + Math.ceil(r.elapsed) + ' s';
    h.respawn = balance.heroRespawnSeconds;
    event(events, 'death', h, 'Réapparition…');
  }
  return { state: s, events };
}
