import { expect, it } from 'vitest';
import { initial, step } from '../src/core/world';
import {
  cfg,
  compose,
  enter,
  regionLevel,
  unlocked,
  travel,
} from '../src/core/adventure';
import { activeProfile } from '../src/core/progressionModel';
import {
  generateLoot,
  slots,
  random,
  eligibility,
} from '../src/core/equipment';
import { addXp, xpToNext } from '../src/core/progression';
import { character } from '../src/core/characters';
import { migrate } from '../src/core/migration';
it('reprend un ancien héros au niveau 60 puis progresse jusqu’au niveau 100', () => {
  const old = initial();
  old.hero.level = activeProfile(old).level = 60;
  const s = migrate(old)!;
  expect(addXp(s, xpToNext(60))).toBe(1);
  expect(old.hero.level).toBe(60);
  addXp(s, 1e8);
  expect(compose(s, 'Tank').every((a) => a.level >= 98 && a.level <= 100)).toBe(
    true,
  );
  expect(regionLevel(0, 100)).toBe(1);
  travel(s, 8);
  expect(s.monsters[0].level).toBe(96);
  expect(s.monsters[0].type).toBe('ray');
  expect(generateLoot(character('mage'), 110, 'test', () => 0.5).level).toBe(
    100,
  );
});
it.each([8, 9, 10])(
  'donjon %i : verrou, trois salles, victoire et pièce mythique',
  (kind) => {
    let s = initial('guerrier');
    const p = activeProfile(s),
      d = cfg.dungeons[kind];
    const level = d.minimum!;
    s.hero.level = p.level = level;
    const tickets = s.travel.tickets;
    expect(enter(s, kind, 0, 'Dégâts', compose(s, 'Dégâts'), 100)).toBe(false);
    expect(s.travel.tickets).toBe(tickets);
    s.travel.trophies[d.guardian!] = 1;
    s.hero.level--;
    expect(unlocked(s, kind)).toBe(false);
    s.hero.level++;
    p.allocated.vitalite = level - 1;
    p.allocated.force = level - 1;
    for (const { id: slot } of slots) {
      const item = generateLoot(
        character('guerrier'),
        level,
        slot,
        () => random(s),
        'epique',
        true,
        slot,
        false,
      );
      s.progress.inventory.push(item);
      p.equipped[slot] = slot;
    }
    s.travel.auto = true;
    s.progress.camp.autoPotion = true;
    expect(enter(s, kind, 0, 'Dégâts', compose(s, 'Dégâts'), 100)).toBe(true);
    const phases = new Set<number>();
    for (let i = 0; i < 2000 && !s.travel.run!.result; i++) {
      phases.add(s.travel.run!.index);
      s = step(s, { x: 0, y: 0 }, 0.05).state;
    }
    expect([...phases]).toEqual([0, 1, 2]);
    expect(s.travel.run!.result).toContain('Victoire');
    const item = s.progress.inventory.at(-1)!;
    expect(item.name).toBe(d.relic!.name);
    expect(item.rarity).toBe('mythique');
    expect(item.affixes).toHaveLength(6);
    expect(eligibility(s, item)).toBeNull();
    expect(
      migrate(JSON.parse(JSON.stringify(s)))!.progress.inventory.at(-1),
    ).toEqual(item);
  },
);
