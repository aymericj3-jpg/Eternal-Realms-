import { it, expect } from 'vitest';
import { interpolate } from '../src/ui/motion';
import { initial, step } from '../src/core/world';
import { compose, enter } from '../src/core/adventure';
it('affiche un déplacement régulier à 60 Hz pour 40 calculs par seconde', () => {
  const actor = (x: number) => ({ x, y: 0, hp: 1 });
  for (let i = 2; i < 120; i++) {
    const time = (i * 40) / 60,
      tick = Math.floor(time);
    const pos = interpolate(
      actor(tick * 3),
      actor((tick - 1) * 3),
      time - tick,
    );
    expect(pos.x).toBeCloseTo(i * 2 - 3);
  }
});
it('ne lisse ni les téléportations ni les réapparitions', () => {
  const h = initial().hero;
  expect(interpolate(h, { ...h, x: h.x + 100 }, 0.5)).toBe(h);
  expect(interpolate(h, { ...h, x: h.x + 1, hp: 0 }, 0.5)).toBe(h);
});
it('isole les effets, les liens et les récompenses entre deux calculs', () => {
  const s = initial();
  const group = compose(s, 'Dégâts');
  enter(s, 0, 0, 'Dégâts', group, 100);
  s.travel.bonds[group[0].id] = { xp: 1, affinity: 2 };
  s.monsters[0].hp = 1;
  s.monsters[0].x = s.hero.x;
  s.monsters[0].y = s.hero.y;
  s.hero.effects.push({ kind: 'poison', tick: 1, remaining: 2, power: 1 });
  const old = JSON.stringify(s);
  const next = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(next.kills).toBe(1);
  expect(next.travel.bonds[group[0].id].xp).toBeGreaterThan(1);
  expect(JSON.stringify(s)).toBe(old);
});
