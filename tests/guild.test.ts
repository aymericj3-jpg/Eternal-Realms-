import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { migrate } from '../src/core/migration';
import {
  join,
  rank,
  rules,
  harvest,
  site,
  festival,
  saddle,
  riding,
  mastery,
  donate,
  recruitMember,
  engrave,
} from '../src/core/guild';
import { compose, enter, finish, travel } from '../src/core/adventure';
import { heroStats } from '../src/core/progression';
import { rebirth } from '../src/core/prestige';
const idle = { x: 0, y: 0 };
it('migre la v7 et respecte les favoris de l’auberge', () => {
  const raw = JSON.parse(JSON.stringify(initial()));
  raw.version = 7;
  delete raw.progress.guild;
  raw.travel.favorites = ['chevalier'];
  const s = migrate(raw)!;
  expect(s.version).toBe(8);
  expect(raw.progress.guild).toBeUndefined();
  const team = compose(s, 'Dégâts');
  expect(join(s, 1)).toBe(true);
  expect(join(s, 2)).toBe(false);
  const next = compose(s, 'Dégâts');
  expect(next[0].id).toBe('chevalier');
  expect(next[0].attack).toBeCloseTo(team[0].attack * 1.02);
  expect(next[1].attack).toBe(team[1].attack);
});
it('verse la renommée une seule fois par coffre avec recrue et borne les dons', () => {
  const s = initial();
  join(s, 0);
  recruitMember(s, 'pretre');
  const members = compose(s, 'Tank');
  expect(members.some((m) => m.id === 'pretre')).toBe(true);
  expect(enter(s, 0, 0, 'Tank', members, 100)).toBe(true);
  expect(recruitMember(s, 'pretre')).toBe(false);
  finish(s);
  finish(s);
  expect(s.progress.guild.renown).toBe(25);
  travel(s, 0);
  const g = s.progress.guild;
  g.stock = [100, 100, 100];
  for (let i = 0; i < 20; i++) donate(s);
  expect(rank(g)).toBe(6);
  expect(g.stock).toEqual([76, 76, 76]);
});
it('récolte sans mutation et conserve la recharge pendant les téléportations', () => {
  const old = initial('mage', 123, []);
  old.hero.x = 205;
  old.hero.y = 122;
  const s = step(old, idle, 0.025).state;
  expect(old.progress.guild.stock[0]).toBe(0);
  expect(s.progress.guild.stock[0]).toBe(1);
  travel(s, 3);
  s.hero.x = 205;
  s.hero.y = 122;
  expect(harvest(s)).toBeUndefined();
  for (let n = 0; n < 4; n++) {
    s.time += 33;
    harvest(s);
  }
  expect(mastery(s.progress.guild, 0)).toBe(2);
});
it('le mode Auto suit les trois pistes seulement sur demande', () => {
  let s = initial('mage', 11, []);
  s.travel.auto = true;
  s = step(s, idle, 0.05).state;
  expect(s.hero.x).toBe(320);
  s.progress.guild.route = true;
  for (let i = 0; i < 160; i++) s = step(s, idle, 0.05).state;
  expect(s.progress.guild.stock).toEqual([1, 1, 1]);
});
it('les trois événements sont uniques malgré un rechargement', () => {
  let s = initial();
  join(s, 1);
  for (let i = 0; i < 3; i++) {
    s.time = i * 90 + 60;
    expect(festival(s)).toBe(rules.events[i]);
    Object.assign(s.hero, site(s));
    expect(harvest(s)).toBeTruthy();
    s = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(festival(s)).toBeUndefined();
    expect(harvest(s)).toBeUndefined();
  }
  expect(s.progress.guild.stock).toEqual([5, 5, 5]);
  expect(s.progress.guild.renown).toBe(45);
  expect(s.progress.gold).toBe(120);
  expect(s.progress.journal).toMatchObject({ gems: 2, potions: 4 });
});
it('remplace la rune au lieu de cumuler les bonus, protège les objets verrouillés', () => {
  const s = initial(),
    g = s.progress.guild,
    i = s.progress.inventory[0];
  s.progress.heroes.guerrier.equipped[i.slot] = i.id;
  const base = heroStats(s);
  expect(engrave(s, i.id, 0)).toBe(false);
  g.stock = [10, 10, 10];
  expect(engrave(s, i.id, 0)).toBe(true);
  expect(heroStats(s).hp).toBe(base.hp + 70);
  expect(engrave(s, i.id, 0)).toBe(false);
  expect(engrave(s, i.id, 1)).toBe(true);
  expect(heroStats(s).hp).toBe(base.hp);
  expect(heroStats(s).attack).toBeCloseTo(base.attack + 14);
  i.locked = true;
  expect(engrave(s, i.id, 2)).toBe(false);
  expect(g.stock).toEqual([5, 5, 8]);
});
it('débite une fois la monture et désactive la vitesse en donjon', () => {
  const s = initial();
  join(s, 0);
  const g = s.progress.guild;
  g.stock = [10, 10, 10];
  const dx = step(s, { x: 1, y: 0 }, 0.05).state.hero.x - s.hero.x;
  expect(saddle(s, 1)).toBe(false);
  expect(saddle(s, 0)).toBe(true);
  saddle(s, 0);
  saddle(s, 0);
  expect(g.stock).toEqual([8, 10, 8]);
  expect(step(s, { x: 1, y: 0 }, 0.05).state.hero.x - s.hero.x).toBeCloseTo(
    dx * 1.2,
  );
  enter(s, 0, 0, 'Tank', compose(s, 'Tank'), 100);
  expect(riding(s)).toBeUndefined();
});
it('conserve les acquis après renaissance et recale les délais', () => {
  const s = initial();
  s.time = 100;
  s.travel.finalBoss = true;
  s.hero.level = 60;
  join(s, 2);
  s.progress.guild.stock = [8, 8, 8];
  saddle(s, 0);
  s.progress.guild.ready[1] = 119;
  const next = rebirth(s)!;
  expect(next.progress.guild).toEqual({
    ...s.progress.guild,
    ready: [0, 19, 0],
  });
});
