import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { compose, enter, stats, finish, cfg } from '../src/core/adventure';
import { migrate } from '../src/core/migration';

it.each([10, 20, 40, 60])('compose et restaure le raid à %i', (size) => {
  for (const role of ['Tank', 'Dégâts', 'Soutien'] as const) {
    const s = initial('mage');
    const party = compose(s, role, size);
    const jobs = [role, ...party.map((a) => a.role)];
    expect(jobs).toHaveLength(size);
    expect(jobs.filter((r) => r === 'Tank')).toHaveLength(size / 5);
    expect(jobs.filter((r) => r === 'Soutien')).toHaveLength(size / 5);
    expect(new Set(party.map((a) => a.name)).size).toBe(size - 1);
    expect(enter(s, 7, 0, role, party, 100)).toBe(true);
    expect(
      party.every((a) => a.x > 0 && a.x < 640 && a.y > 0 && a.y < 360),
    ).toBe(true);
    expect(s.monsters.map((m) => m.boss)).toEqual([0, 1, 2]);
    expect(s.monsters.every((m) => m.hp === stats(m).hp)).toBe(true);
    const saved = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(
      step(saved, { x: 0, y: 0 }, 0.025).state.travel.run?.party.length,
    ).toBe(size - 1);
  }
});
it('rejette un groupe incomplet et conserve les entrées', () => {
  const s = initial();
  expect(enter(s, 4, 0, 'Tank', compose(s, 'Tank'), 100)).toBe(false);
  expect(s.travel.tickets).toBe(cfg.capacity);
  expect(enter(s, 0, 0, 'Tank', compose(s, 'Tank', 10), 100)).toBe(false);
});
it('déclenche les trois attaques et attend le dernier boss avant le coffre', () => {
  let s = initial();
  enter(s, 7, 0, 'Tank', compose(s, 'Tank', 10), 100);
  for (const m of s.monsters) m.blast = 0;
  s = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(s.travel.warnings.length).toBeGreaterThanOrEqual(9);
  s.monsters[0].hp = s.monsters[1].hp = 0;
  s = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(s.travel.run!.result).toBe('');
  s.monsters[2].hp = 0;
  s = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(s.travel.run!.result).toContain('Victoire');
  const gold = s.progress.gold;
  finish(s);
  expect(s.progress.gold).toBe(gold);
});
it('vient à bout des trois souverains à 60 en mode Auto', () => {
  let s = initial('mage');
  s.travel.auto = true;
  enter(s, 7, 0, 'Dégâts', compose(s, 'Dégâts', 60), 100);
  for (let i = 0; i < 4000 && !s.travel.run?.result; i++)
    s = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(s.travel.run!.result).toContain('Victoire');
  expect(s.monsters.every((m) => m.hp === 0)).toBe(true);
}, 30000);

it('identifie chaque attaque de boss et conserve son délai initial en sauvegarde', () => {
  const s = initial();
  enter(s, 7, 0, 'Tank', compose(s, 'Tank', 10), 100);
  for (const m of s.monsters) m.blast = 0;
  const next = step(s, { x: 0, y: 0 }, 0.025).state;
  const warnings = migrate(JSON.parse(JSON.stringify(next)))!.travel.warnings;
  expect(new Set(warnings.map((w) => w.source))).toEqual(new Set([0, 1, 2]));
  expect(warnings.every((w) => w.duration! > w.time && w.time > 0)).toBe(true);
  expect(s.travel.warnings).toHaveLength(0);
});
