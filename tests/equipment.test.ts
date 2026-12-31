import { describe, it, expect } from 'vitest';
import { characters, character } from '../src/core/characters';
import { initial, step, switchCharacter } from '../src/core/world';
import {
  generateLoot,
  eligibility,
  gearProfile,
  rarities,
  slots,
  setFor,
  legendaryFor,
  loadoutScore,
  optimalLoadout,
  rarity,
  itemBonuses,
} from '../src/core/equipment';
import {
  activeProfile,
  itemsEquipped,
  type Item,
  type AffixKey,
  type Slot,
} from '../src/core/progressionModel';
import {
  addXp,
  branchesFor,
  heroStats,
  perform,
  skillBonus,
  xpToNext,
} from '../src/core/progression';
import { migrate } from '../src/core/migration';

function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function loot(
  id: string,
  level = 1,
  slot: Slot = 'weapon',
  key = 'test',
  r: 'commun' | 'rare' | 'epique' | 'legendaire' = 'commun',
): Item {
  return generateLoot(character(id), level, key, rng(1234), r, true, slot);
}
function equip(s: ReturnType<typeof initial>, i: Item) {
  s.progress.inventory.push(i);
  return perform(s, { type: 'equip', id: i.id });
}
describe('Équipement spécifique', () => {
  it('15 sets, 15 armes légendaires uniques et huit emplacements', () => {
    expect(slots).toHaveLength(8);
    expect(new Set(characters.map((c) => setFor(c.id).id)).size).toBe(15);
    expect(new Set(characters.map((c) => legendaryFor(c.id).name)).size).toBe(
      15,
    );
    expect(rarities).toHaveLength(6);
    for (const c of characters) {
      expect(c.allowedWeapons).toContain(legendaryFor(c.id).weapon);
      expect(setFor(c.id).slots).toHaveLength(3);
    }
  });
  it('aucun personnage ne peut équiper chaque type interdit, même en modifiant la commande', () => {
    const weapons = [...new Set(characters.flatMap((c) => c.allowedWeapons))];
    const armors = [...new Set(characters.flatMap((c) => c.allowedArmor))];
    for (const c of characters) {
      const s = initial(c.id),
        w = loot(c.id);
      for (const type of weapons.filter((w) => !c.allowedWeapons.includes(w))) {
        const i = { ...w, id: 'bad-w', type };
        const result = equip(structuredClone(s), i);
        expect(result.ok, c.id + ' ' + type).toBe(false);
        expect(result.message).toMatch(/Arme interdite/);
      }
      for (const type of armors.filter((a) => !c.allowedArmor.includes(a))) {
        const i = { ...loot(c.id, 1, 'chest'), id: 'bad-a', type };
        const result = equip(structuredClone(s), i);
        expect(result.ok, c.id + ' ' + type).toBe(false);
        expect(result.message).toMatch(/Armure interdite/);
      }
      const wrong = loot(
        characters.find((x) => x.id !== c.id)!.id,
        1,
        'weapon',
        'foreign',
        'legendaire',
      );
      expect(equip(structuredClone(s), wrong).ok).toBe(false);
    }
  });
  it('prérequis niveau et statistiques permanentes', () => {
    const s = initial('mage');
    expect(equip(structuredClone(s), loot('mage', 3)).message).toContain(
      'Niveau 3',
    );
    expect(
      equip(structuredClone(s), {
        ...loot('mage'),
        requirements: { intelligence: 999 },
      }).message,
    ).toContain('Intelligence 999');
    expect(equip(s, loot('mage')).ok).toBe(true);
  });
  it('7 objets sur 10 sont réellement équipables à niveau égal pour chacun des 15 héros', () => {
    for (const c of characters) {
      const s = initial(c.id),
        random = rng(3343);
      addXp(s, 1200);
      const level = s.hero.level;
      let usable = 0;
      for (let i = 0; i < 2000; i++) {
        const item = generateLoot(c, level, 't' + i, random);
        if (!eligibility(s, item)) usable++;
        expect(item.affixes.length).toBe(rarity(item.rarity).affixes);
        expect(new Set(item.affixes.map((a) => a.key)).size).toBe(
          item.affixes.length,
        );
      }
      expect(usable / 2000, c.id).toBeGreaterThan(0.67);
      expect(usable / 2000, c.id).toBeLessThan(0.73);
    }
  });
  it('pondérations par personnage mesurées sur 30 000 affixes', () => {
    for (const c of characters) {
      const random = rng(9881),
        p = gearProfile(c.id),
        n = 2000,
        counts: Partial<Record<AffixKey, number>> = {};
      const total = Object.values(p.affixWeights).reduce((a, b) => a + b, 0);
      for (let i = 0; i < n; i++) {
        const a = generateLoot(c, 20, 't' + i, random, 'commun', true)
          .affixes[0];
        counts[a.key] = (counts[a.key] ?? 0) + 1;
      }
      for (const [key, weight] of Object.entries(p.affixWeights)) {
        const observed = (counts[key as AffixKey] ?? 0) / n;
        expect(
          Math.abs(observed - weight / total),
          c.id + ' ' + key,
        ).toBeLessThan(0.035);
      }
    }
    expect(gearProfile('mage').affixWeights.intelligence).toBeGreaterThan(
      gearProfile('mage').affixWeights.force,
    );
    expect(gearProfile('assassin').affixWeights.crit).toBeGreaterThan(
      gearProfile('assassin').affixWeights.hp,
    );
    expect(gearProfile('chevalier').affixWeights.defense).toBeGreaterThan(
      gearProfile('chevalier').affixWeights.crit,
    );
  });
  it('bonus de set et arme légendaire appliqués aux compétences', () => {
    let s = initial('mage');
    for (const slot of setFor('mage').slots as Slot[]) {
      const i = {
        ...loot('mage', 1, slot, 'set-' + slot),
        setId: setFor('mage').id,
        classId: 'mage',
        slot,
        type: 'tissu',
      };
      const r = equip(s, i);
      expect(r.ok).toBe(true);
      s = r.state;
    }
    const legend = loot('mage', 1, 'weapon', 'legend', 'legendaire'),
      r = equip(s, legend);
    expect(r.ok).toBe(true);
    s = r.state;
    expect(skillBonus(s, 0).power).toBeCloseTo(1.59, 2);
    expect(skillBonus(s, 0).cooldown).toBeGreaterThanOrEqual(0.27);
    expect(skillBonus(s, 1).power).toBe(1);
    s.monsters[0].x = s.hero.x + 30;
    s.monsters[0].y = s.hero.y;
    const after = step(s, { x: 0, y: 0, skill: 0 }, 0.01).state;
    expect(after.hero.skillCooldowns[0]).toBeLessThan(
      character('mage').skills[0].cooldown,
    );
  });
  it('meilleur équipement valide, ne vole pas les équipements d’un autre héros, tient compte du set', () => {
    const s = initial('mage');
    const old = JSON.stringify(s);
    const item = loot('mage', 1, 'weapon', 'legend', 'legendaire');
    s.progress.inventory.push(
      item,
      loot('chevalier', 1, 'weapon', 'forbidden', 'legendaire'),
    );
    const best = perform(s, { type: 'best' });
    expect(best.ok).toBe(true);
    expect(activeProfile(best.state).equipped.weapon).toBe(item.id);
    expect(
      itemsEquipped(best.state).every((i) => !eligibility(best.state, i)),
    ).toBe(true);
    expect(loadoutScore(itemsEquipped(best.state), 'mage')).toBeGreaterThan(0);
    expect(optimalLoadout(best.state)).toEqual(
      activeProfile(best.state).equipped,
    );
    expect(JSON.stringify(initial('mage'))).toBe(old);
    const other = switchCharacter(best.state, 'cryomancien');
    expect(equippedByOther(other, item)).toBe(true);
  });
});
const equippedByOther = (s: ReturnType<typeof initial>, i: Item) =>
  s.progress.heroes.mage.equipped.weapon === i.id && eligibility(s, i) !== null;
describe('Progression et artisanat', () => {
  it('progression de 1 à 100, points et plafond', () => {
    let s = initial('guerrier');
    const before = heroStats(s);
    expect(addXp(s, xpToNext(1))).toBe(1);
    expect(s.hero.level).toBe(2);
    expect(activeProfile(s).statPoints).toBe(2);
    s = perform(s, { type: 'stat', key: 'force' }).state;
    expect(heroStats(s).attack).toBeGreaterThan(before.attack);
    expect(
      perform(s, { type: 'talent', id: branchesFor('guerrier')[0].nodes[1].id })
        .ok,
    ).toBe(false);
    s = perform(s, {
      type: 'talent',
      id: branchesFor('guerrier')[0].nodes[0].id,
    }).state;
    expect(activeProfile(s).talentPoints).toBe(0);
    addXp(s, 100000000);
    expect(s.hero.level).toBe(100);
    expect(activeProfile(s).xp).toBe(0);
    expect(xpToNext(100)).toBe(0);
  });
  it('victoire accorde XP, or, matériaux et un objet sans muter le précédent état', () => {
    const s = initial('guerrier', 3, ['slime']);
    s.monsters[0].hp = 1;
    s.monsters[0].x = s.hero.x + 25;
    s.monsters[0].y = s.hero.y;
    const before = JSON.stringify(s);
    const next = step(s, { x: 0, y: 0 }, 0.1).state;
    expect(next.kills).toBe(1);
    expect(activeProfile(next).xp).toBeGreaterThan(0);
    expect(next.progress.gold).toBeGreaterThan(0);
    expect(next.progress.inventory).toHaveLength(
      s.progress.inventory.length + 1,
    );
    expect(JSON.stringify(s)).toBe(before);
  });
  it('amélioration, enchantement, vente et fusion consomment les coûts et protègent les objets équipés/verrouillés', () => {
    let s = initial('mage');
    s.progress.gold = 500;
    s.progress.materials = 30;
    const i = loot('mage', 1, 'weapon', 'a'),
      j = loot('mage', 1, 'head', 'b'),
      k = loot('mage', 1, 'feet', 'c');
    s.progress.inventory.push(i, j, k);
    let r = perform(s, { type: 'upgrade', id: 'a' });
    expect(r.ok).toBe(true);
    expect(r.state.progress.gold).toBeLessThan(500);
    expect(
      itemBonuses(r.state.progress.inventory.find((x) => x.id === 'a')!)[0]
        .value,
    ).toBeGreaterThan(itemBonuses(i)[0].value);
    s = r.state;
    r = perform(s, { type: 'enchant', id: 'a', index: 0 });
    expect(r.ok).toBe(true);
    expect(
      r.state.progress.inventory.find((x) => x.id === 'a')!.affixes[0].key,
    ).not.toBe(i.affixes[0].key);
    s = r.state;
    s = perform(s, { type: 'lock', id: 'a' }).state;
    expect(perform(s, { type: 'sell', id: 'a' }).ok).toBe(false);
    expect(perform(s, { type: 'fusion', ids: ['a', 'b', 'c'] }).ok).toBe(false);
    s = perform(s, { type: 'lock', id: 'a' }).state;
    s = perform(s, { type: 'equip', id: 'a' }).state;
    expect(perform(s, { type: 'sell', id: 'a' }).ok).toBe(false);
    s = perform(s, { type: 'unequip', slot: 'weapon' }).state;
    r = perform(s, { type: 'fusion', ids: ['a', 'b', 'c'] });
    expect(r.ok).toBe(true);
    expect(
      r.state.progress.inventory.some((i) => i.rarity === 'inhabituel'),
    ).toBe(true);
    expect(r.state.progress.inventory).toHaveLength(
      s.progress.inventory.length - 2,
    );
    expect(perform(r.state, { type: 'sell', id: 'a' }).ok).toBe(false);
  });
  it('changement de héros conserve or, réserve et progression séparée', () => {
    let s = initial('mage');
    s.progress.gold = 40;
    addXp(s, 100);
    s = perform(s, { type: 'best' }).state;
    const lv = s.hero.level,
      items = s.progress.inventory.length;
    s = switchCharacter(s, 'guerrier');
    expect(s.hero.level).toBe(1);
    expect(s.progress.gold).toBe(40);
    expect(s.progress.inventory.length).toBeGreaterThanOrEqual(items);
    s = switchCharacter(s, 'mage');
    expect(s.hero.level).toBe(lv);
    expect(itemsEquipped(s).length).toBeGreaterThan(0);
  });
  it('migre sans effacer la sauvegarde v2', () => {
    const v3 = initial('mage');
    v3.kills = 12;
    v3.hero.hp = 78;
    const old = {
      ...v3,
      version: 2,
      progress: undefined,
      monsters: v3.monsters.map((m) => ({ ...m, level: undefined })),
    };
    const next = migrate(old)!;
    expect(next.version).toBe(4);
    expect(next.kills).toBe(12);
    expect(next.hero.hp).toBe(78);
    expect(next.hero.characterId).toBe('mage');
    expect(next.progress.inventory.length).toBe(2);
    expect(old.version).toBe(2);
    expect(migrate({ version: 2 })).toBeNull();
  });
});
