import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { compose, enter } from '../src/core/adventure';
import { rolling } from '../src/core/roll';
it('roule 84 pixels en 300 ms, recharge deux secondes et respecte l’endurance', () => {
  const old = initial();
  old.monsters = [];
  old.hero.x = 100;
  const tick = (s = old, roll = false) =>
    step(s, { x: roll ? 1 : 0, y: 0, roll }, 0.025).state;
  let s = tick(old, true);
  expect(old.hero.x).toBe(100);
  expect(s.hero.stamina).toBe(65);
  for (let i = 1; i < 12; i++) s = tick(s);
  expect(s.hero.x).toBeCloseTo(184);
  expect(rolling(s.hero, s.time)).toBe(true);
  s = tick(s, true);
  expect(rolling(s.hero, s.time)).toBe(false);
  for (let i = 13; i < 80; i++) s = tick(s);
  expect(rolling(tick(s, true).hero, 2.025)).toBe(true);
  s.hero.stamina = 10;
  expect(rolling(tick(s, true).hero, 2.025)).toBe(false);
});
it('évite une explosion et les dégâts persistants pendant la roulade', () => {
  const s = initial();
  s.monsters = [];
  s.hero.effects.push({ kind: 'poison', remaining: 2, tick: 0, power: 25 });
  s.travel.warnings.push({ ...s.hero, radius: 90, power: 0.4, time: 0.02 });
  expect(step(s, { x: 0, y: 0, roll: true }, 0.025).state.hero.hp).toBe(
    s.hero.hp,
  );
  expect(step(s, { x: 0, y: 0 }, 0.025).state.hero.hp).toBeLessThan(s.hero.hp);
});
it('un allié roule avant la résolution du piège', () => {
  const s = initial();
  enter(s, 0, 0, 'Tank', compose(s, 'Tank'), 100);
  const a = s.travel.run!.party[0];
  s.travel.warnings.push({
    x: a.x,
    y: a.y,
    radius: 80,
    power: 0.4,
    time: 0.01,
  });
  const b = step(s, { x: 0, y: 0 }, 0.025).state.travel.run!.party[0];
  expect(b.hp).toBe(a.hp);
  expect(b.stamina).toBe(65);
  expect(b.action).toBe('Esquive');
});
