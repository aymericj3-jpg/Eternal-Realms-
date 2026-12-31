import { it, expect } from 'vitest';
import { initial, step, switchCharacter } from '../src/core/world';
import { travel, enter, compose, finish } from '../src/core/adventure';
import {
  active,
  claim,
  quests,
  record,
  drink,
  refresh,
  purchase,
} from '../src/core/quests';
import { migrate } from '../src/core/migration';
import { activeProfile } from '../src/core/progressionModel';
import { equipmentData } from '../src/core/equipment';
it('sauvegarde ancienne et journal partagé', () => {
  const s = initial();
  s.progress.gold = 87;
  const raw = JSON.parse(JSON.stringify(s));
  delete raw.progress.journal;
  const next = migrate(raw)!;
  expect(next.progress.gold).toBe(87);
  expect(next.progress.journal.potions).toBe(2);
  record(next, 'slime', true);
  expect(switchCharacter(next, 'mage').progress.journal.counts.c1).toBe(1);
});
it('victoire en jeu et isolation de l’état précédent', () => {
  const s = initial('mage', 3, ['slime']);
  Object.assign(s.monsters[0], { hp: 1, x: 320, y: 180 });
  const next = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(next.progress.journal.counts.c1).toBe(1);
  expect(s.progress.journal.counts).toEqual({});
});
it('vingt-deux chapitres dans l’ordre et récompenses uniques', () => {
  const s = initial();
  expect(quests.filter((q) => q.type === 'Histoire')).toHaveLength(22);
  for (const q of quests.filter((q) => q.type === 'Histoire')) {
    // Le coffre du chapitre 10 produit une nouvelle copie du journal.
    expect(active(s.progress.journal, q)).toBe(true);
    expect(claim(s, q.id)).toBe(false);
    if (q.zone >= 0) {
      travel(s, q.zone);
      for (let n = 0; n < q.count; n++) record(s, q.goal, true);
    } else {
      enter(s, 0, 0, 'Dégâts', compose(s, 'Dégâts'), 100);
      finish(s);
    }
    expect(claim(s, q.id)).toBe(true);
    const gold = s.progress.gold;
    expect(claim(s, q.id)).toBe(false);
    expect(s.progress.gold).toBe(gold);
  }
  expect(s.progress.journal.claimed.c22).toBe(true);
  expect(s.progress.journal.counts.d2).toBe(1);
});
it('renouvellement UTC, lundi et protection contre un retour d’horloge', () => {
  const s = initial(),
    j = s.progress.journal;
  refresh(j, 86400000);
  for (let i = 0; i < 10; i++) record(s, 'wolf', true);
  expect(claim(s, 'd1')).toBe(true);
  refresh(j, 0);
  expect(j.claimed.d1).toBe(true);
  refresh(j, 2 * 86400000);
  expect(j.claimed.d1).toBeUndefined();
  expect(j.counts.w2).toBe(10);
  refresh(j, 4 * 86400000);
  expect(j.counts.w2).toBeUndefined();
});
it('transactions en ville, artisanat et refus sans débit', () => {
  const s = initial(),
    p = s.progress;
  p.gold = 500;
  p.materials = 60;
  p.journal.gems = 5;
  purchase(s, 0);
  expect(p.gold).toBe(500);
  travel(s, 5);
  purchase(s, 1);
  expect(p.journal.gems).toBe(5);
  purchase(s, 3);
  expect(p.inventory.at(-1)?.slot).toBe('weapon');
  expect(p.journal.gems).toBe(2);
  expect(claim(s, 's2')).toBe(true);
  purchase(s, 4);
  expect(p.journal.potions).toBe(4);
  expect(claim(s, 's1')).toBe(true);
  p.inventory.length = equipmentData.loot.capacity;
  const gold = p.gold;
  purchase(s, 2);
  expect(p.gold).toBe(gold);
});
it('potion et délai, soins et restitution des talents', () => {
  const s = initial();
  expect(drink(s)).toBe(false);
  s.hero.hp = 1;
  expect(drink(s)).toBe(true);
  expect(drink(s)).toBe(false);
  s.time += 8;
  expect(drink(s)).toBe(true);
  travel(s, 5);
  purchase(s, 5);
  expect(s.hero.hp).toBe(initial().hero.hp);
  s.progress.gold = 100;
  activeProfile(s).talents = { x: 2 };
  purchase(s, 6);
  expect(activeProfile(s).talentPoints).toBe(2);
  expect(s.progress.gold).toBe(20);
});
