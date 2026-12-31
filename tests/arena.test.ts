import { it, expect } from 'vitest';
import { characters } from '../src/core/characters';
import { newArena } from '../src/core/arenaModel';
import {
  advanceDuel,
  challenge,
  duel,
  finishDuel,
  league,
  nearby,
  place,
  purchase,
  refresh,
  standings,
} from '../src/core/arena';
import { initial } from '../src/core/world';
import { migrate } from '../src/core/migration';
import { rebirth } from '../src/core/prestige';
import { unlock } from '../src/core/camp';
const day = 86400000;
it('migre la v6 sans modifier la source et conserve la ligue après renaissance', () => {
  const raw = JSON.parse(JSON.stringify(initial()));
  raw.version = 6;
  delete raw.progress.arena;
  const s = migrate(raw)!;
  expect(raw.progress.arena).toBeUndefined();
  expect(s.version).toBe(8);
  const a = s.progress.arena;
  refresh(a, day);
  a.peak = a.rating = 1250;
  s.travel.finalBoss = true;
  s.hero.level = 60;
  expect(unlock(s, 'goldLeague')).toBe(true);
  expect(rebirth(s)!.progress.arena).toEqual(a);
});
it('classe 100 profils distincts et limite les défis au voisinage', () => {
  const s = initial(),
    a = s.progress.arena;
  refresh(a, day);
  expect(new Set(a.rivals.map((r) => r.name)).size).toBe(100);
  expect(standings(a)[place(a) - 1].rating).toBeLessThanOrEqual(a.rating);
  expect(challenge(s, standings(a)[0].id, 'mage', day)).toBe(false);
  const before = structuredClone(a.rivals);
  refresh(a, 2 * day);
  expect(a.rivals.every((r, i) => r.level !== before[i].level)).toBe(true);
  expect(standings(a).map((r) => r.id)).not.toEqual(
    before.sort((x, y) => y.rating - x.rating).map((r) => r.id),
  );
});
it('débite les entrées, interdit les doubles paiements et garde les tickets à minuit', () => {
  const s = initial(),
    a = s.progress.arena;
  refresh(a, day);
  expect(purchase(s, 'ticket')).toBe(false);
  s.progress.journal.gems = 6;
  purchase(s, 'ticket');
  purchase(s, 'ticket');
  for (let i = 0; i < 6; i++) {
    const id = nearby(a)[0].id;
    expect(challenge(s, id, 'mage', day)).toBe(true);
    expect(challenge(s, id, 'mage', day)).toBe(false);
    expect(finishDuel(a)).toBeNull();
    expect(finishDuel(a, true)!.change).toBeLessThan(0);
    expect(finishDuel(a, true)).toBeNull();
  }
  expect(a.free).toBe(0);
  expect(a.tickets).toBe(1);
  expect(s.progress.journal.gems).toBe(0);
  refresh(a, 2 * day);
  expect(a.free).toBe(5);
  expect(a.tickets).toBe(1);
  expect(unlock(s, 'duel')).toBe(true);
  expect(unlock(s, 'duel')).toBe(false);
});
it('crédite une seule semaine jouée, puis débite la boutique', () => {
  const s = initial(),
    a = s.progress.arena;
  refresh(a, 3 * day);
  a.rating = 1300;
  a.weekly = 1;
  expect(league(a.rating).name).toBe('Or');
  refresh(a, 4 * day);
  refresh(a, 3 * day);
  refresh(a, 4 * day);
  refresh(a, 11 * day);
  expect(a.coins).toBe(75);
  expect(purchase(s, 'gems')).toBe(true);
  expect(s.progress.journal.gems).toBe(5);
  expect(purchase(s, 'gold')).toBe(false);
  expect(a.coins).toBe(15);
});
it('reprend le même duel après sauvegarde et attribue le résultat une fois', () => {
  const s = initial(),
    a = s.progress.arena;
  refresh(a, day);
  challenge(s, nearby(a)[0].id, 'archer', day);
  for (let i = 0; i < 35; i++) advanceDuel(a.duel!, 'auto');
  const copy = migrate(JSON.parse(JSON.stringify(s)))!.progress.arena;
  for (const x of [a, copy]) {
    while (!advanceDuel(x.duel!, 'auto')) {
      /* dérouler le duel */
    }
    expect(finishDuel(x)).not.toBeNull();
    expect(finishDuel(x)).toBeNull();
  }
  expect(copy).toEqual(a);
});
it('aucun héros ne dépasse 60 % sur 4200 duels automatiques à niveau égal', () => {
  const a = newArena();
  refresh(a, day);
  const rates = characters.map((h, i) => {
    let wins = 0,
      total = 0;
    for (const [k, e] of characters.entries())
      if (h !== e)
        for (let n = 0; n < 20; n++) {
          const d = duel(
            h.id,
            { ...a.rivals[0], hero: e.id },
            (n + 5) * 277371 + i * 2201 + k * 389,
          );
          while (!advanceDuel(d, 'auto')) {
            /* même moteur que la partie */
          }
          wins += Number(d.player.hp > d.enemy.hp);
          total++;
        }
    return wins / total;
  });
  console.log(
    'Victoires en %',
    rates.map((r) => +(r * 100).toFixed(1)),
  );
  expect(Math.max(...rates)).toBeLessThanOrEqual(0.6);
  expect(Math.min(...rates)).toBeGreaterThan(0.3);
}, 30000);
