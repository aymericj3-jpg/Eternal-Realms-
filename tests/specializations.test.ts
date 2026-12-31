import { describe, it, expect } from 'vitest';
import { initial, step, canUse, switchCharacter } from '../src/core/world';
import { activeProfile } from '../src/core/progressionModel';
import { heroStats, perform } from '../src/core/progression';
import { characters, character } from '../src/core/characters';
import { generateLoot, random } from '../src/core/equipment';
import { paths, rules, activePath, loadout } from '../src/core/specializations';
import { migrate } from '../src/core/migration';
import { unlock } from '../src/core/camp';
import { compose } from '../src/core/adventure';
const choose = (
  s: ReturnType<typeof initial>,
  id: string,
  now = 100,
  payment: 'gold' | 'gems' = 'gold',
) => perform(s, { type: 'specialize', id, now, payment });
function hero(id = 'mage') {
  const s = initial(id, 42, ['golem']);
  activeProfile(s).level = s.hero.level = 30;
  s.hero.resource = s.hero.rage = 100;
  Object.assign(s.monsters[0], {
    x: s.hero.x + 20,
    y: s.hero.y,
    hp: 5000,
    cooldown: 10,
  });
  return s;
}
describe('Voies de spécialisation', () => {
  it('migre le stockage v4, conserve les recharges et isole les personnages', () => {
    const old = JSON.parse(JSON.stringify(hero()));
    old.version = 4;
    old.hero.skillCooldowns = [1, 2, 3, 4, 5];
    const migrated = migrate(old)!;
    expect(migrated.version).toBe(5);
    expect(migrated.hero.skillCooldowns).toEqual([1, 2, 3, 4, 5, 0, 0]);
    expect(old.hero.skillCooldowns).toHaveLength(5);
    const next = choose(migrated, 'mage-1').state;
    const other = switchCharacter(next, 'archer');
    expect(activePath(other)).toBeUndefined();
    expect(activePath(switchCharacter(other, 'mage'))?.name).toBe('Archimage');
    expect(unlock(next, 'path')).toBe(true);
    expect(unlock(next, 'path')).toBe(false);
  });
  it('contrôle le niveau, la classe, le délai et les deux monnaies', () => {
    const s = hero();
    expect(choose(initial('mage'), 'mage-1').ok).toBe(false);
    expect(choose(s, 'archer-1').ok).toBe(false);
    const next = choose(s, 'mage-1').state;
    const after = 100 + rules.hours * 3600000;
    expect(choose(next, 'mage-2', after).ok).toBe(false);
    next.progress.gold = rules.gold;
    next.progress.journal.gems = rules.gems;
    expect(choose(next, 'mage-2', after - 1).state).toBe(next);
    const paid = choose(next, 'mage-2', after);
    expect(paid.ok).toBe(true);
    expect(paid.state.progress.gold).toBe(0);
    expect(next.progress.gold).toBe(rules.gold);
    const gems = choose(paid.state, 'mage-1', after * 2, 'gems');
    expect(gems.ok).toBe(true);
    expect(gems.state.progress.journal.gems).toBe(0);
  });
  it('exécute les 60 techniques et les 30 ultimes avec leur propre recharge', () => {
    expect(new Set(paths.map((p) => p.id)).size).toBe(30);
    for (const c of characters) {
      const options = paths.filter((p) => p.hero === c.id);
      expect(options).toHaveLength(2);
      for (const p of options) {
        const before = hero(c.id),
          s = choose(before, p.id).state;
        expect(canUse(before, 5)).toBe(false);
        expect(loadout(s)).toHaveLength(7);
        expect(heroStats(s).stats[p.stat]).toBe(
          heroStats(before).stats[p.stat] + p.bonus,
        );
        for (const i of [4, 5, 6]) {
          const k = loadout(s)[i];
          const { state, events } = step(s, { x: 0, y: 0, skill: i }, 0.025);
          expect(
            events.some((e) => e.kind === 'skill' && e.text === k.name),
            k.name,
          ).toBe(true);
          expect(state.hero.skillCooldowns[i]).toBeGreaterThan(0);
          expect(canUse(state, i)).toBe(false);
          // Le familier du Chasseur et les invocations frappent aussitôt après l’ultime.
          if (i === 4)
            expect(state.hero.rage, p.name).toBe(
              k.effect === 'summon' || c.id === 'chasseur' ? 9 : 0,
            );
        }
      }
    }
  });
  it('favorise le bon emplacement et les affixes sans changer les objets imposés', () => {
    const s = hero(),
      p = paths.find((p) => p.id === 'mage-2')!;
    function sample(path?: typeof p) {
      let slots = 0,
        affixes = 0;
      for (let i = 0; i < 800; i++) {
        const item = generateLoot(
          character('mage'),
          30,
          'x',
          () => random(s),
          'commun',
          true,
          undefined,
          false,
          path,
        );
        if (item.slot === p.slot) slots++;
        if (item.affixes[0].key === 'cooldown') affixes++;
      }
      return { slots, affixes };
    }
    const a = sample(),
      b = sample(p);
    expect(b.slots).toBeGreaterThan(a.slots * 2);
    expect(b.affixes).toBeGreaterThan(a.affixes * 1.35);
    expect(
      generateLoot(
        character('mage'),
        30,
        'x',
        () => 0,
        'commun',
        true,
        'feet',
        false,
        p,
      ).slot,
    ).toBe('feet');
  });
  it('spécialise les compagnons selon leur niveau', () => {
    const s = hero();
    s.hero.level = 40;
    for (const a of compose(s, 'Dégâts'))
      expect(
        paths.some((p) => p.id === a.specialization && p.hero === a.id),
      ).toBe(true);
    expect(compose(initial(), 'Tank').every((a) => !a.specialization)).toBe(
      true,
    );
  });
});
