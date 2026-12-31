import { it, expect } from 'vitest';
import { initial, step, switchCharacter } from '../src/core/world';
import { newProfile, activeProfile } from '../src/core/progressionModel';
import { travel } from '../src/core/adventure';
import { migrate } from '../src/core/migration';
import { settle, unlock } from '../src/core/camp';
import { buy, rebirth } from '../src/core/prestige';
import {
  strength,
  lootChance,
  rank,
  souls,
  newPrestige,
} from '../src/core/prestigeModel';
function ready() {
  const s = initial();
  s.hero.level = activeProfile(s).level = 60;
  s.travel.finalBoss = true;
  return s;
}
it('exige les deux conditions et refuse de renaître en étant mort', () => {
  const s = ready();
  s.hero.level = 59;
  expect(rebirth(s)).toBeNull();
  s.hero.level = 60;
  s.travel.finalBoss = false;
  expect(rebirth(s)).toBeNull();
  s.travel.finalBoss = true;
  s.hero.hp = 0;
  expect(rebirth(s)).toBeNull();
});
it('conserve exactement la progression permanente et retire les objets non verrouillés même équipés', () => {
  const s = ready(),
    p = s.progress;
  p.heroes.mage = { ...newProfile(), level: 33, specialization: 'archimage' };
  p.gold = 999;
  p.materials = 42;
  p.camp.claimed = ['first'];
  p.inventory[0].locked = true;
  activeProfile(s).equipped[p.inventory[1].slot] = p.inventory[1].id;
  p.journal.gems = 77;
  p.journal.claimed = { c1: true, c2: true, side: true };
  p.journal.counts = { c3: 7, side: 3 };
  s.travel.trophies[3] = 3;
  s.travel.tickets = 1;
  s.kills = 75;
  p.prestige.bestiary.wolf = 12;
  p.prestige.souls = 3;
  p.prestige.perks.points = 1;
  const before = structuredClone(s),
    next = rebirth(s)!;
  expect(s).toEqual(before);
  expect(souls(s)).toBe(15);
  const hero = { ...newProfile(), statPoints: 3 };
  expect(next.progress).toEqual({
    guild: p.guild,
    arena: p.arena,
    camp: p.camp,
    materials: 42,
    inventory: [p.inventory[0]],
    nextId: p.nextId,
    lastLoot: '',
    gold: 0,
    heroes: { guerrier: hero, mage: hero },
    journal: {
      ...p.journal,
      claimed: { side: true },
      counts: { side: 3 },
      tracked: 'c1',
    },
    prestige: {
      cycles: 1,
      souls: 18,
      bestiary: { wolf: 12 },
      perks: { points: 1 },
      peaks: { level: 60, paths: 1, chapters: 2 },
    },
  });
  expect(next.travel).toMatchObject({
    tickets: 1,
    finalBoss: false,
    zone: 0,
    trophies: {},
  });
  expect(next.kills).toBe(75);
  expect(next.hero.level).toBe(1);
  expect(rebirth(next)).toBeNull();
  expect(unlock(next, 'rebirth')).toBe(true);
  expect(unlock(next, 'rebirth')).toBe(false);
});
it('déclenche le décompte puis un seul Ancien au seuil de chasse', () => {
  const s = initial();
  travel(s, 4);
  s.travel.hunt = 12;
  const frame = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(frame.travel.event).toBe('Boss mondial');
  frame.travel.delay = 0;
  const next = step(frame, { x: 0, y: 0 }, 0.025).state;
  expect(next.monsters.filter((m) => m.boss === 2)).toHaveLength(1);
  expect(next.travel.hunt).toBe(0);
});
it('plafonne les bonus, facture les Âmes et crédite les nouveaux héros', () => {
  let s = rebirth(ready())!;
  expect(s.monsters[0].scale).toBeCloseTo(1.05);
  s = buy(s, 'points')!;
  expect(s.progress.prestige.souls).toBe(7);
  expect(activeProfile(switchCharacter(s, 'mage')).statPoints).toBe(3);
  s = buy(s, 'hours')!;
  expect(buy(s, 'xp')).toBeNull();
  s.progress.prestige.souls = 100;
  s.progress.prestige.cycles = 20;
  for (let i = 0; i < 5; i++) s = buy(s, 'loot')!;
  expect(buy(s, 'loot')).toBeNull();
  expect(strength(s)).toBe(1.5);
  expect(lootChance(s)).toBeCloseTo(0.35);
  expect(rank(s).name).toBe('Éternel');
  s = buy(s, 'offline')!;
  settle(s, 1);
  const report = settle(s, 1 + 86400000)!;
  expect(report.minutes).toBe(540);
  expect(report.materials).toBe(62);
});
it('migre une v5 avec sa victoire et relit une v8 sans doubler les Âmes', () => {
  const raw = JSON.parse(JSON.stringify(ready()));
  raw.version = 5;
  delete raw.progress.prestige;
  const s = migrate(raw)!;
  expect(s.progress.prestige).toEqual(newPrestige());
  expect(raw.progress.prestige).toBeUndefined();
  const next = rebirth(s)!;
  expect(
    migrate(JSON.parse(JSON.stringify(next)))?.progress.prestige.souls,
  ).toBe(12);
});
