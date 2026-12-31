import { expect, it } from 'vitest';
import { initial } from '../src/core/world';
import { debugReward } from '../src/core/debug';
import { activeProfile } from '../src/core/progressionModel';
it('respecte le niveau maximum en mode test', () => {
  const s = initial();
  for (let n = 1; n < 100; n++) expect(debugReward(s, 'level')).toBe(true);
  expect(debugReward(s, 'level')).toBe(false);
  expect(activeProfile(s).level).toBe(100);
  expect(s.hero.level).toBe(100);
});
it('ajoute or et objet avec un identifiant unique', () => {
  const s = initial(),
    p = s.progress,
    g = p.gold,
    n = p.inventory.length;
  debugReward(s, 'gold');
  debugReward(s, 'loot');
  expect(p.gold).toBe(g + 1000);
  expect(p.inventory.length).toBe(n + 1);
  expect(new Set(p.inventory.map((i) => i.id)).size).toBe(n + 1);
});
