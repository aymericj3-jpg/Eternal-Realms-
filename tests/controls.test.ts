import { it, expect } from 'vitest';
import { autoWants, initial } from '../src/core/world';
import { compose, enter } from '../src/core/adventure';
import { heroStats } from '../src/core/progression';
import { digitSkill } from '../src/ui/shortcuts';
it('respecte le clavier AZERTY et les raccourcis personnalisés', () => {
  for (let i = 1; i <= 5; i++) {
    expect(digitSkill('Digit' + i, [...'zqsd12345'])).toBe(String(i));
    expect(digitSkill('Digit' + i, [...'zqsdabcde'])).toBeUndefined();
  }
});
it('réserve le soin à moins de 65 % et tient compte du rôle du groupe', () => {
  const s = initial('pretre');
  const hp = heroStats(s).hp;
  s.hero.hp = hp * 0.65;
  expect(autoWants(s, 1)).toBe(false);
  s.hero.hp = hp * 0.64;
  expect(autoWants(s, 1)).toBe(true);
  enter(s, 0, 0, 'Soutien', compose(s, 'Soutien'), 100);
  s.hero.hp = hp;
  const r = s.travel.run!;
  r.party[1].hp = 1;
  expect(autoWants(s, 1)).toBe(true);
  r.role = 'Dégâts';
  expect(autoWants(s, 1)).toBe(false);
});
it('attend une menace proche pour le bouclier, le repli et les bonus', () => {
  for (const [id, index, threshold] of [
    ['mage', 2, 0.8],
    ['archer', 3, 0.5],
    ['pretre', 3, 1.1],
  ] as const) {
    const s = initial(id),
      hp = heroStats(s).hp;
    s.hero.resource = 100;
    s.monsters = [s.monsters[0]];
    const m = s.monsters[0];
    m.x = s.hero.x + 181;
    m.y = s.hero.y;
    s.hero.hp = 0.4 * hp;
    expect(autoWants(s, index)).toBe(false);
    m.x--;
    expect(autoWants(s, index)).toBe(true);
    s.hero.hp = hp * threshold;
    if (threshold < 1) expect(autoWants(s, index)).toBe(false);
  }
});
