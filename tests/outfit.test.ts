import { it, expect } from 'vitest';
import { gearFrame, Outfit } from '../src/ui/outfit';
import { initial } from '../src/core/world';
import {
  activeProfile,
  type Item,
  type Slot,
} from '../src/core/progressionModel';
import { rarities } from '../src/core/equipment';
const slots: Slot[] = [
  'weapon',
  'head',
  'chest',
  'hands',
  'legs',
  'feet',
  'ring',
  'amulet',
];
it('réserve 66 cases distinctes hors des poses et des armes', () => {
  const frames = new Set<number>();
  for (const slot of slots)
    for (const r of rarities)
      for (const type of slot === 'chest'
        ? ['lourde', 'intermédiaire', 'légère', 'tissu']
        : ['']) {
        const f = gearFrame({ slot, type, rarity: r.id });
        expect(
          r.id === 'mythique'
            ? f >= 656 && f <= 666
            : f >= 0 &&
                f < 512 &&
                (f < 240
                  ? f % 16 >= 13
                  : (f >= 393 && f <= 397) ||
                    (f >= 415 && f <= 479 && f % 16 === 15)),
        ).toBe(true);
        frames.add(f);
      }
  expect(frames.size).toBe(66);
});
it('suit les huit pièces sans changer la sauvegarde et retire les accessoires à la mort', () => {
  const s = initial('mage'),
    outfit = new Outfit();
  for (const slot of slots) {
    const item = {
      id: slot,
      slot,
      rarity: 'rare',
      type: slot === 'chest' ? 'tissu' : 'bâton',
    } as Item;
    s.progress.inventory.push(item);
    activeProfile(s).equipped[slot] = item.id;
  }
  const before = JSON.stringify(s);
  outfit.compose(s, 'bâton', 2);
  expect(outfit.count).toBe(10);
  expect(outfit.layers[3].mirror).toBe(true);
  expect(outfit.layers[3].y - outfit.layers[4].y).toBe(6);
  outfit.compose(s, 'bâton', 12);
  expect(outfit.count).toBe(0);
  expect(JSON.stringify(s)).toBe(before);
});
it('distingue la frappe, le recul de tir et la récupération', () => {
  const o = new Outfit();
  o.compose(undefined, 'épée', 7, 0.095);
  expect(o.layers[0].angle).toBeGreaterThan(75);
  o.compose(undefined, 'arc', 7, 0.095);
  expect(o.layers[0].angle).toBeCloseTo(0);
  o.compose(undefined, 'épée', 7, 0);
  expect(o.dx + 3).toBeCloseTo(0);
  o.compose(undefined, 'épée', 7, 0.095, false);
  expect(o.dx).toBe(0);
});
