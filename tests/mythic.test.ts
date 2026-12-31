import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { enter, cfg, compose } from '../src/core/adventure';
import { character } from '../src/core/characters';
import { slots, random, generateLoot } from '../src/core/equipment';
it.each([11, 12, 13])(
  'donjon mythique %i : verrou, escorte et coffre aux quatre difficultés',
  (k) => {
    for (const difficulty of [0, 1, 2, 3]) {
      let s = initial('guerrier');
      const p = s.progress.heroes.guerrier,
        l = cfg.dungeons[k].minimum!;
      const tickets = s.travel.tickets;
      expect(enter(s, k, difficulty, 'Dégâts', compose(s, 'Dégâts'), 100)).toBe(
        false,
      );
      expect(s.travel.tickets).toBe(tickets);
      s.travel.trophies[k - 2] = 1;
      s.hero.level = p.level = l;
      p.allocated.vitalite = l - 1;
      p.allocated.force = l - 1;
      p.specialization = 'guerrier-1';
      for (const { id: slot } of slots) {
        const item = generateLoot(
          character('guerrier'),
          l,
          slot,
          () => random(s),
          difficulty === 0 ? 'epique' : 'mythique',
          true,
          slot,
          false,
        );
        s.progress.inventory.push(item);
        p.equipped[slot] = slot;
      }
      s.travel.auto = true;
      s.progress.camp.autoPotion = true;
      s.progress.journal.potions = 15;
      expect(enter(s, k, difficulty, 'Dégâts', compose(s, 'Dégâts'), 100)).toBe(
        true,
      );
      let marked = false,
        escorted = false;
      for (let n = 0; n < 3000 && !s.travel.run!.result; n++) {
        s = step(s, { x: 0, y: 0 }, 0.05).state;
        if (s.travel.warnings.some((w) => w.duration === 1.6)) marked = true;
        if (
          s.travel.run!.index === 2 &&
          s.monsters.length === 2 &&
          s.monsters[0].boss === k - 2 &&
          s.monsters[1].boss === undefined
        )
          escorted = true;
      }
      expect(escorted).toBe(true);
      expect(marked).toBe(difficulty === 3);
      expect(s.travel.run!.result).toContain('Victoire');
      expect(s.progress.journal.gems).toBe(difficulty === 3 ? 4 : 0);
      expect(s.progress.inventory.at(-1)?.name).toBe(
        cfg.dungeons[k].relic!.name,
      );
    }
  },
  20000,
);
