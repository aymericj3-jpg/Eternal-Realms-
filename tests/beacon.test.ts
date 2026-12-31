import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { travel, cfg, stats } from '../src/core/adventure';
import { claim, tracked } from '../src/core/quests';
import { migrate } from '../src/core/migration';
import { eligibility } from '../src/core/equipment';
import { heroStats } from '../src/core/progression';
import { slots, random, generateLoot } from '../src/core/equipment';
import { character, characters } from '../src/core/characters';
import { reward } from '../src/core/progression';
const idle = { x: 0, y: 0 };
it.each([9, 10, 11])(
  'enchaîne les deux chapitres et les trois phases en région %i',
  (zone) => {
    const z = cfg.zones[zone],
      id = z.guardian!,
      chapter = 17 + 2 * (zone - 9);
    let s = initial('mage');
    s.hero.level = s.progress.heroes.mage.level = z.level;
    for (let k = 1; k < chapter; k++)
      s.progress.journal.claimed['c' + k] = true;
    expect(tracked(s.progress.journal)?.id).toBe('c' + chapter);
    travel(s, zone);
    for (let n = 0; n < z.threshold!; n++) {
      const target = s.monsters[n % 5];
      Object.assign(target, { hp: 1, x: s.hero.x, y: s.hero.y });
      s.hero.cooldown = 0;
      s = step(s, idle, 0.025).state;
    }
    expect(s.travel.hunt).toBe(z.threshold);
    s = step(s, idle, 0.025).state;
    for (const [phase, ratio] of [1, 0.5, 0.2].entries()) {
      const boss = s.monsters.find((m) => m.boss === id)!;
      expect(boss).toBeDefined();
      boss.hp = Math.round(stats(boss).hp * ratio);
      boss.blast = 0;
      s.travel.warnings = [];
      s = step(s, idle, 0.025).state;
      expect(s.travel.warnings).toHaveLength(
        [5, 10, 10][zone - 9] + phase * [2, 4, 3][zone - 9],
      );
      expect(
        s.travel.warnings.every((w) => w.source === id && w.time > 0),
      ).toBe(true);
    }
    s = migrate(JSON.parse(JSON.stringify(s)))!;
    for (let i = 0; i < 4; i++) {
      if (i) {
        s.travel.hunt = z.threshold!;
        s = step(s, idle, 0.025).state;
      }
      const m = s.monsters.find((m) => m.boss === id && m.hp > 0)!;
      Object.assign(m, { hp: 1, x: s.hero.x, y: s.hero.y });
      s.hero.cooldown = 0;
      s = step(s, idle, 0.025).state;
      expect(s.travel.warnings).toEqual([]);
      expect(s.travel.trophies[id]).toBe(i + 1);
      const item = s.progress.inventory.at(-1)!;
      expect(item.rarity).toBe('mythique');
      expect(item.name).toBe(cfg.bosses[id].drops![i % 3].name);
      expect(eligibility(s, item)).toBeNull();
    }
    expect(claim(s, 'c' + chapter)).toBe(true);
    expect(claim(s, 'c' + (chapter + 1))).toBe(true);
    expect(claim(s, 'c' + (chapter + 1))).toBe(false);
  },
);
it('les neuf pièces mythiques conviennent aux quinze héros', () => {
  for (const h of characters) {
    const s = initial(h.id);
    s.hero.level = s.progress.heroes[h.id].level = 100;
    for (const b of cfg.bosses.slice(9))
      for (const relic of b.drops!) {
        const item = reward(
          s,
          true,
          100,
          1,
          undefined,
          'mythique',
          0,
          relic,
        ).item;
        expect(item.slot).toBe(relic.slot);
        expect(eligibility(s, item)).toBeNull();
      }
  }
});

it.each([9, 10, 11])(
  'un guerrier en équipement épique peut vaincre le gardien de la région %i en Auto',
  (z) => {
    const id = 'guerrier';
    let s = initial(id);
    const p = s.progress.heroes[id],
      l = cfg.zones[z].level;
    s.hero.level = p.level = l;
    p.allocated.vitalite = l - 1;
    p.allocated[id === 'guerrier' ? 'force' : 'intelligence'] = l - 1;
    p.specialization = id + '-1';
    for (const { id: slot } of slots) {
      const item = generateLoot(
        character(id),
        l,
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
    travel(s, z);
    s.travel.auto = true;
    s.progress.camp.autoPotion = true;
    s.progress.journal.potions = 15;
    expect(s.hero.hp).toBe(heroStats(s).hp);
    for (let n = 0; n < 2400 && !s.travel.trophies[z]; n++)
      s = step(s, idle, 0.05).state;
    expect(s.travel.trophies[z]).toBe(1);
    expect(s.progress.inventory.some((i) => i.rarity === 'mythique')).toBe(
      true,
    );
  },
  15000,
);
