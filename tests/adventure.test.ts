import { expect, it } from 'vitest';
import { initial, step } from '../src/core/world';
import {
  compose,
  enter,
  roles,
  travel,
  refill,
  xpRate,
  chooseTarget,
  recruit,
} from '../src/core/adventure';
import { migrate } from '../src/core/migration';
it('complète les trois rôles et respecte les niveaux', () => {
  for (const role of roles) {
    const s = initial();
    const group = compose(s, role);
    expect([role, ...group.map((a) => a.role)].sort()).toEqual(
      [...roles].sort(),
    );
    expect(
      group.every(
        (a) => a.gear.length === 2 && Math.abs(a.level - s.hero.level) <= 2,
      ),
    ).toBe(true);
  }
});
it('migre, voyage et recharge sans dépasser le plafond', () => {
  const s = initial();
  expect(migrate({ ...s, travel: undefined })?.travel.tickets).toBe(5);
  travel(s, 5);
  expect(s.monsters).toHaveLength(0);
  travel(s, 2);
  expect(s.monsters[0].level).toBe(24);
  expect(xpRate(0, 20)).toBeLessThan(xpRate(0, 1));
  const t = s.travel;
  refill(t, 100);
  t.tickets = 2;
  refill(t, 14400100);
  expect(t.tickets).toBe(3);
});
it('cible à distance et évite un piège', () => {
  const s = initial();
  enter(s, 0, 0, 'Tank', compose(s, 'Tank'), 100);
  const a = s.travel.run!.party[0];
  s.monsters[1].type = 'wisp';
  expect(chooseTarget(a, s)?.type).toBe('wisp');
  s.travel.warnings.push({ x: a.x, y: a.y, radius: 36, time: 0.6, power: 0.3 });
  expect(step(s, { x: 0, y: 0 }, 0.1).state.travel.run?.party[0].action).toBe(
    'Esquive',
  );
});
it('compare des expéditions complètes avec et sans soutien', () => {
  const scores = [0, 0];
  for (let seed = 1; seed <= 10; seed++)
    for (const mode of [0, 1]) {
      let s = initial('guerrier', seed);
      s.travel.auto = true;
      const g = compose(s, 'Dégâts');
      if (mode) g[2] = recruit('archer', 'Dégâts', g[2].level, 2);
      enter(s, 0, 0, 'Dégâts', g, 100);
      for (let i = 0; i < 7200 && !s.travel.run?.result; i++)
        s = step(s, { x: 0, y: 0 }, 0.025).state;
      if (s.travel.run?.result.startsWith('Victoire')) scores[mode]++;
    }
  console.log(scores);
  expect(scores[0]).toBeGreaterThanOrEqual(7);
  expect(scores[1]).toBeLessThanOrEqual(3);
}, 30000);
it('conserve le groupe et le chrono puis bloque la seconde quotidienne', () => {
  let s = initial('mage');
  const now = 86400100;
  expect(enter(s, 2, 1, 'Dégâts', compose(s, 'Dégâts'), now)).toBe(true);
  s = step(s, { x: 1, y: 0 }, 0.025).state;
  expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  travel(s, 5);
  expect(enter(s, 2, 1, 'Dégâts', compose(s, 'Dégâts'), now)).toBe(false);
  expect(s.travel.tickets).toBe(4);
  expect(enter(s, 2, 1, 'Dégâts', compose(s, 'Dégâts'), now + 86400000)).toBe(
    true,
  );
});
it('un piège fatal termine la partie, sans réapparition', () => {
  const s = initial();
  enter(s, 0, 0, 'Dégâts', compose(s, 'Dégâts'), 100);
  s.hero.hp = 1;
  s.travel.warnings.push({
    x: s.hero.x,
    y: s.hero.y,
    radius: 36,
    time: 0.01,
    power: 0.3,
  });
  const next = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(next.travel.run?.result).toContain('Défaite');
  expect(next.hero.hp).toBe(0);
});
it('priorité à la cible du joueur sur ordre, soins et purge', () => {
  const s = initial();
  enter(s, 0, 0, 'Dégâts', compose(s, 'Dégâts'), 100);
  s.travel.run!.command = 1;
  s.hero.hp = 20;
  s.hero.effects.push({ kind: 'poison', tick: 1, remaining: 4, power: 10 });
  s.monsters[1].x = s.hero.x + 5;
  s.monsters[1].y = s.hero.y;
  expect(chooseTarget(s.travel.run!.party[1], s)).toBe(s.monsters[1]);
  const after = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(after.hero.hp).toBeGreaterThan(20);
  expect(after.hero.effects).toHaveLength(0);
});
it('conserve la première cible à égalité et ignore les morts', () => {
  const s = initial();
  enter(s, 0, 0, 'Tank', compose(s, 'Tank'), 100);
  const r = s.travel.run!;
  const a = r.party[0];
  const m = s.monsters[0];
  s.monsters = [m, { ...m, id: 1 }];
  for (const order of [0, 1, 2, 3, 4]) {
    r.command = order;
    expect(chooseTarget(a, s)).toBe(m);
  }
  m.hp = 0;
  expect(chooseTarget(a, s)).toBe(s.monsters[1]);
  s.monsters[1].hp = 0;
  expect(chooseTarget(a, s)).toBeUndefined();
});
