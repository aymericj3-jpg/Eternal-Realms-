import { it, expect, vi } from 'vitest';
import { daily, selectPet, settle, unlock } from '../src/core/camp';
import { initial, step, switchCharacter } from '../src/core/world';
import { activeProfile } from '../src/core/progressionModel';
import { migrate } from '../src/core/migration';
import { addXp, reward } from '../src/core/progression';
import { save, load } from '../src/storage/save';
const hour = 3600000,
  day = 24 * hour;
it('plafonne les gains à huit heures sans toucher aux missions et ignore les retours temporels', () => {
  const s = initial();
  expect(settle(s, day)).toBeNull();
  expect(settle(s, day - 1)).toBeNull();
  const report = settle(s, day * 2)!;
  expect(report.minutes).toBe(480);
  expect(report.levels).toBeGreaterThan(0);
  expect(s.progress.gold).toBe(report.gold);
  expect(s.progress.journal.counts).toEqual({});
  expect(settle(s, day * 2)).toBeNull();
  expect(settle(s, day * 2 + hour)?.minutes).toBe(60);
});
it('aucune XP fictive au plafond et pas de crédit avant une minute', () => {
  const s = initial();
  addXp(s, 1e9);
  settle(s, day);
  expect(settle(s, day + 59000)).toBeNull();
  expect(settle(s, day + hour)?.xp).toBe(0);
});
it('migre le stockage v3 et préserve sa copie sans doubler les crédits', () => {
  const s = initial('mage');
  s.progress.gold = 32;
  s.progress.journal.gems = 7;
  const raw = JSON.parse(JSON.stringify(s));
  raw.version = 3;
  delete raw.progress.camp;
  const db = new Map([['eternal-realms-v3', JSON.stringify(raw)]]);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => db.get(k),
    setItem: (k: string, v: string) => db.set(k, v),
  });
  try {
    const next = load()!;
    expect(next.version).toBe(8);
    expect(next.progress.journal.gems).toBe(7);
    expect(settle(next, day)).toBeNull();
    save(next, day);
    const ret = load()!;
    const report = settle(ret, day + hour)!;
    save(ret, day + hour);
    const again = load()!;
    expect(settle(again, day + hour)).toBeNull();
    expect(again.progress.gold).toBe(32 + report.gold);
    expect(db.get('eternal-realms-v3')).toBe(JSON.stringify(raw));
    expect(migrate({ ...raw, version: 9 })).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
it('cadeau unique par journée UTC et succès partagés entre les héros', () => {
  const s = initial();
  expect(unlock(s, 'first')).toBe(false);
  s.kills = 1;
  expect(unlock(s, 'first')).toBe(true);
  expect(daily(s, day)).toBe(true);
  expect(daily(s, day + hour)).toBe(false);
  const t = switchCharacter(s, 'archer');
  expect(unlock(t, 'first')).toBe(false);
  expect(daily(t, 2 * day)).toBe(true);
  expect(daily(t, day)).toBe(false);
  expect(t.progress.camp.days).toBe(2);
});
it('les bonus et le ramassage dépendent du familier débloqué', () => {
  const s = initial(),
    t = initial();
  expect(selectPet(s, 'owl')).toBe(false);
  t.kills = 12;
  expect(selectPet(t, 'owl')).toBe(true);
  const a = reward(s, false, 1),
    b = reward(t, false, 1);
  expect(a.gold).toBeGreaterThan(b.gold);
  expect(b.xp).toBeGreaterThan(a.xp);
  const original = initial('mage', 3, ['slime']);
  original.progress.camp.steps = 4;
  Object.assign(original.monsters[0], { x: 320, y: 180, hp: 1 });
  const after = step(original, { x: 0, y: 0 }, 0.025).state;
  expect(after.progress.camp.found).toBe(1);
  expect(after.progress.materials).toBe(2);
  expect(original.progress.camp.found).toBe(0);
});
it('soins automatiques sur option avec conservation du délai', () => {
  const s = initial('mage', 4, []);
  s.travel.auto = true;
  s.hero.hp = 10;
  expect(step(s, { x: 0, y: 0 }, 0.025).state.hero.hp).toBe(10);
  s.progress.camp.autoPotion = true;
  const next = step(s, { x: 0, y: 0 }, 0.025).state;
  expect(next.hero.hp).toBeGreaterThan(10);
  expect(s.progress.journal.potions).toBe(2);
  next.hero.hp = 10;
  expect(step(next, { x: 0, y: 0 }, 0.025).state.progress.journal.potions).toBe(
    1,
  );
  expect(activeProfile(next).level).toBe(1);
});
