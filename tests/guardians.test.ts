import { it, expect } from 'vitest';
import { initial, step } from '../src/core/world';
import { travel, cfg, stats } from '../src/core/adventure';
import { claim } from '../src/core/quests';
import { migrate } from '../src/core/migration';
import { eligibility } from '../src/core/equipment';
import { skillIcon } from '../src/ui/skillIcon';
import { characters } from '../src/core/characters';
const idle = { x: 0, y: 0 };
it('reprend le chapitre 10 et la chasse sans modifier la sauvegarde source', () => {
  const old = JSON.parse(JSON.stringify(initial()));
  delete old.travel.hunt;
  delete old.travel.trophies;
  for (let i = 1; i <= 10; i++) old.progress.journal.claimed['c' + i] = true;
  const s = migrate(old)!;
  expect(s.travel.hunt).toBe(0);
  expect(s.travel.trophies).toEqual({});
  expect(old.travel.hunt).toBeUndefined();
  expect(s.progress.journal.claimed.c10).toBe(true);
});
it.each([6, 7, 8])(
  'zone %i : apparition, attaques, victoire et rotation des pièces',
  (zone) => {
    let s = initial('mage');
    for (let i = 1; i <= 10 + (zone - 6) * 2; i++)
      s.progress.journal.claimed['c' + i] = true;
    const region = cfg.zones[zone],
      id = region.guardian!,
      boss = cfg.bosses[id];
    travel(s, zone);
    const chapter = 11 + (zone - 6) * 2;
    for (let n = 0; n < region.threshold!; n++) {
      const target = s.monsters[n % 5];
      Object.assign(target, { hp: 1, x: s.hero.x, y: s.hero.y });
      s.hero.cooldown = 0;
      s = step(s, idle, 0.025).state;
      expect(s.travel.hunt).toBe(n + 1);
      expect(s.monsters.some((m) => m.boss !== undefined)).toBe(false);
    }
    for (let i = 0; i < 4; i++) {
      s.travel.hunt = region.threshold!;
      s = step(s, idle, 0.025).state;
      const m = s.monsters.find((m) => m.boss === id)!;
      expect(m.hp).toBe(stats(m).hp);
      expect(s.travel.hunt).toBe(0);
      m.blast = 0;
      s = step(s, idle, 0.025).state;
      expect(s.travel.warnings).toHaveLength(zone === 7 ? 2 : 5);
      const target = s.monsters.find((m) => m.boss === id)!;
      Object.assign(target, { hp: 1, x: s.hero.x, y: s.hero.y });
      s.hero.cooldown = 0;
      const old = s;
      s = step(s, idle, 0.025).state;
      expect(old.travel.trophies[id] ?? 0).toBe(i);
      expect(s.travel.warnings).toEqual([]);
      const item = s.progress.inventory.at(-1)!;
      expect(item.name).toBe(boss.drops![i % 3].name);
      expect(item.rarity).toBe('epique');
      expect(eligibility(s, item)).toBeFalsy();
      expect(s.travel.trophies[id]).toBe(i + 1);
      s = migrate(JSON.parse(JSON.stringify(s)))!;
      if (i === 0) {
        expect(claim(s, 'c' + (chapter + 1))).toBe(false);
        expect(claim(s, 'c' + chapter)).toBe(true);
        expect(claim(s, 'c' + (chapter + 1))).toBe(true);
      }
    }
  },
);
it('réinitialise le gardien à la réapparition et la chasse au départ', () => {
  const s = initial();
  travel(s, 8);
  s.travel.hunt = 10;
  const fight = step(s, idle, 0.025).state;
  fight.hero.hp = 0;
  fight.hero.respawn = 0.01;
  fight.monsters.at(-1)!.hp = 5;
  const back = step(fight, idle, 0.025).state;
  const m = back.monsters.at(-1)!;
  expect(m.hp).toBe(stats(m).hp);
  back.travel.hunt = 4;
  travel(back, 6);
  expect(back.travel.hunt).toBe(0);
});
it('distingue les cinq icônes de chaque héros', () => {
  for (const c of characters)
    expect(
      new Set([...c.skills, c.ultimate].map((s, i) => skillIcon(s.effect, i)))
        .size,
    ).toBe(5);
});
