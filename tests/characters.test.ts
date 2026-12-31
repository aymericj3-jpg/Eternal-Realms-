import { describe, it, expect } from 'vitest';
import { characters, derived, character } from '../src/core/characters';
import {
  initial,
  step,
  canUse,
  distance,
  monsters,
  monsterData,
  nearest,
} from '../src/core/world';

describe('Personnages', () => {
  it('15 personnages uniques, quatre actives, une passive et un ultime', () => {
    expect(characters.length).toBe(15);
    expect(new Set(characters.map((c) => c.id)).size).toBe(15);
    for (const c of characters) {
      expect(c.skills).toHaveLength(4);
      expect(c.passive.name).toBeTruthy();
      expect(c.ultimate.cost).toBe(100);
      expect(c.allowedWeapons.length).toBeGreaterThan(0);
      expect(c.allowedArmor.length).toBeGreaterThan(0);
      expect(derived(c, 30).hp).toBeGreaterThan(derived(c, 1).hp);
    }
  });
  it('le moteur est pur, reproductible et sérialisable', () => {
    const s = initial('mage');
    const old = JSON.stringify(s);
    expect(step(s, { x: 1, y: 0 }, 0.1)).toEqual(step(s, { x: 1, y: 0 }, 0.1));
    expect(JSON.stringify(s)).toBe(old);
    expect(
      JSON.parse(JSON.stringify(step(s, { x: 1, y: 0 }, 0.1).state)).version,
    ).toBe(6);
  });
  it('une compétence consomme une ressource et déclenche une recharge', () => {
    const s = initial('guerrier', 1, ['slime']);
    s.monsters[0].x = s.hero.x + 30;
    s.monsters[0].y = s.hero.y;
    const r = step(s, { x: 0, y: 0, skill: 0 }, 0.01).state;
    expect(r.hero.resource).toBeLessThan(s.hero.resource);
    expect(r.hero.skillCooldowns[0]).toBeGreaterThan(0);
    expect(canUse(r, 0)).toBe(false);
    expect(r.monsters[0].hp).toBeLessThan(s.monsters[0].hp);
  });
  it('les effets d’état, les invocations et les soins sont appliqués', () => {
    const s = initial('pyromancien', 1, ['slime']);
    s.monsters[0].x = s.hero.x + 60;
    s.monsters[0].y = s.hero.y;
    const burn = step(s, { x: 0, y: 0, skill: 0 }, 0.05).state;
    expect(burn.monsters[0].effects.some((e) => e.kind === 'burn')).toBe(true);
    const p = initial('pretre', 1, ['slime']);
    p.hero.hp = 60;
    expect(
      step(p, { x: 0, y: 0, skill: 1 }, 0.05).state.hero.hp,
    ).toBeGreaterThan(60);
    const i = initial('invocateur', 1, ['slime']);
    i.monsters[0].x = i.hero.x + 70;
    i.monsters[0].y = i.hero.y;
    expect(
      step(i, { x: 0, y: 0, skill: 0 }, 0.05).state.hero.summon,
    ).toBeGreaterThan(0);
  });
  it('la rage est nécessaire pour lancer un ultime', () => {
    const s = initial('mage', 3, ['slime']);
    s.monsters[0].x = s.hero.x + 40;
    s.monsters[0].y = s.hero.y;
    expect(canUse(s, 4)).toBe(false);
    s.hero.rage = 100;
    expect(canUse(s, 4)).toBe(true);
    expect(
      step(s, { x: 0, y: 0, skill: 4 }, 0.01).state.hero.skillCooldowns[4],
    ).toBeGreaterThan(0);
  });
  it('un monstre vaincu réapparaît et le héros peut mourir', () => {
    let s = initial('guerrier', 2, ['slime']);
    s.monsters[0].hp = 1;
    s.monsters[0].x = s.hero.x + 30;
    s.monsters[0].y = s.hero.y;
    s = step(s, { x: 0, y: 0 }, 0.1).state;
    expect(s.kills).toBe(1);
    for (let i = 0; i < 32; i++) s = step(s, { x: 0, y: 0 }, 0.1).state;
    expect(s.monsters[0].hp).toBeGreaterThan(0);
    s.hero.hp = 1;
    s.monsters[0].x = s.hero.x;
    s.monsters[0].y = s.hero.y;
    s.monsters[0].cooldown = 0;
    s.hero.cooldown = 1;
    s.seed = 90000;
    for (let i = 0; i < 25 && s.deaths === 0; i++)
      s = step(s, { x: 0, y: 0 }, 0.1).state;
    expect(s.deaths).toBe(1);
  });
});

// L'agent de test commun se rapproche selon la portée et utilise ses actions
// en fonction des mêmes règles de coût et de recharge que le joueur.
function simulate(id: string, enemy: string, seed: number) {
  let s = initial(id, seed, [enemy]);
  const c = character(id),
    max = derived(c).hp;
  for (let i = 0; i < 450 && s.kills === 0 && s.deaths === 0; i++) {
    const h = s.hero,
      m = nearest(s);
    if (!m) break;
    const d = distance(h, m),
      range = c.range;
    const approach = d > range * 0.87 ? 1 : 0;
    const x = ((m.x - h.x) / (d || 1)) * approach,
      y = ((m.y - h.y) / (d || 1)) * approach;
    const all = [...c.skills, c.ultimate];
    const usable = all
      .map((skill, index) => ({ skill, index }))
      .filter(({ skill, index }) => {
        if (!canUse(s, index)) return false;
        if (skill.effect === 'heal') return h.hp < max * 0.73;
        if (skill.effect === 'shield')
          return h.shield === 0 && d <= monsterData(enemy).range + 20;
        if (skill.effect === 'retreat' || skill.effect === 'taunt')
          return false;
        if (skill.effect === 'buff' || skill.effect === 'stealth')
          return d < range * 1.1;
        if (skill.effect === 'summon') return h.summon < 1;
        return true;
      });
    const skill = usable.sort((a, b) => b.index - a.index)[0]?.index;
    s = step(s, { x, y, skill }, 0.1).state;
  }
  return { win: s.kills > 0, time: s.time, hp: s.hero.hp / max };
}
describe('Équilibrage des combats solo (niveau 1)', () => {
  it('évalue chaque personnage contre les six ennemis sur 12 graines', () => {
    const results = characters.map((c) => {
      const fights = monsters.flatMap((m) =>
        Array.from({ length: 12 }, (_, i) =>
          simulate(c.id, m.id, 1009 + i * 997),
        ),
      );
      const wins = fights.filter((f) => f.win);
      return {
        id: c.id,
        win: wins.length / fights.length,
        time: wins.reduce((a, f) => a + f.time, 0) / Math.max(1, wins.length),
        health: wins.reduce((a, f) => a + f.hp, 0) / Math.max(1, wins.length),
      };
    });
    console.table(
      results.map((r) => ({
        ...r,
        win: r.win.toFixed(2),
        time: r.time.toFixed(2),
        health: r.health.toFixed(2),
      })),
    );
    expect(Math.min(...results.map((r) => r.win))).toBeGreaterThanOrEqual(0.65);
    const times = results.map((r) => r.time);
    expect(Math.max(...times) / Math.min(...times)).toBeLessThan(2.5);
    expect(
      Math.max(...results.map((r) => r.win)) -
        Math.min(...results.map((r) => r.win)),
    ).toBeLessThanOrEqual(0.35);
  });
});
