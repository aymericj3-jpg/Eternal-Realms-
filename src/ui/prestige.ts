import './prestige.css';
import { en } from './settings';
import { tr } from './lang';
import { exportSave } from '../storage/save';
import type { GameState } from '../core/GameStateProvider';
import { cfg, enemies } from '../core/adventure';
import { rebirth, buy } from '../core/prestige';
import {
  rules,
  eligible,
  rank,
  bonus,
  lootChance,
  strength,
  souls,
} from '../core/prestigeModel';

export function renderPrestige(
  root: HTMLElement,
  s: GameState,
  apply: (next: GameState | null, reset: boolean) => void,
) {
  const p = s.progress,
    a = p.prestige,
    r = rank(s),
    n = souls(s);
  function add<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    parent: HTMLElement,
    label = '',
  ) {
    const e = document.createElement(tag);
    e.textContent = label;
    parent.append(e);
    return e;
  }
  function action(
    parent: HTMLElement,
    label: string,
    fn: () => void,
    disabled = false,
  ) {
    const b = add('button', parent, label);
    b.disabled = disabled;
    b.onclick = fn;
    return b;
  }
  const box = add('article', root);
  box.className = 'rebirth';
  box.style.borderColor = r.color;
  add(
    'strong',
    box,
    (en ? r.en : r.name) +
      '  ·  ' +
      a.cycles +
      (en ? ' rebirths' : ' renaissances'),
  ).style.color = r.color;
  add('b', box, ' ◈ ' + a.souls + (en ? ' Souls' : ' Âmes'));
  add(
    'p',
    box,
    (en ? 'Enemy HP and attack +' : 'PV et attaque ennemis +') +
      Math.round((strength(s) - 1) * 100) +
      ' % · ' +
      (en ? 'Rare drops +' : 'Butin rare +') +
      Math.round(lootChance(s) * 100) +
      ' pts',
  );
  const boss = tr(cfg.bosses[rules.boss].name),
    zone = tr(cfg.zones[rules.zone].name);
  add(
    'p',
    box,
    (en ? 'Level ' : 'Niveau ') +
      s.hero.level +
      '/' +
      rules.level +
      ' · ' +
      (s.travel.finalBoss ? '✓ ' : '') +
      boss +
      ' — ' +
      zone +
      (!s.travel.finalBoss
        ? ' (' +
          rules.hunt +
          (en ? ' kills to summon)' : ' victoires pour l’invoquer)')
        : ''),
  );
  if (s.travel.run || s.hero.hp <= 0)
    add(
      'p',
      box,
      en
        ? 'Return alive to the open world first.'
        : 'Reviens en vie en zone libre.',
    );
  const review = add('details', box);
  add(
    'summary',
    review,
    (en ? 'Review rebirth' : 'Préparer la renaissance') + '  ·  +' + n + ' ◈',
  );
  const kept = p.inventory.filter((i) => i.locked).length;
  add(
    'p',
    review,
    en
      ? 'All heroes return to level 1 in the Meadow. Stats, talents, specializations, story, zones and trophies reset.'
      : 'Tous les héros repartent au niveau 1 dans la Prairie. Stats, talents, spécialisations, histoire, zones et trophées sont réinitialisés.',
  );
  add(
    'strong',
    review,
    en
      ? 'Lost  ·  ' +
          p.gold +
          ' gold and ' +
          (p.inventory.length - kept) +
          ' unlocked items'
      : 'Perte de ' +
          p.gold +
          ' or et de ' +
          (p.inventory.length - kept) +
          ' objets non verrouillés',
  ).style.color = '#ffa994';
  add(
    'p',
    review,
    en
      ? 'Keep ' +
          kept +
          ' locked items in your bag, heroes, achievements, bestiary, pets, bonds, guild, professions, mounts, gems, potions, materials, side missions, entry limits, Souls and upgrades. Lock valuables in Inventory first.'
      : 'Tu gardes ' +
          kept +
          ' objets verrouillés dans le sac, tes héros, succès, bestiaire, familiers, liens, guilde, métiers, montures, gemmes, potions, matériaux, missions annexes, limites d’entrée, Âmes et bonus. Verrouille tes objets précieux dans l’inventaire.',
  );
  add(
    'p',
    review,
    (en ? 'After rebirth' : 'Après renaissance') +
      ' · ' +
      (a.souls + n) +
      ' ◈ · ' +
      (en ? 'Enemy power +' : 'Puissance ennemie +') +
      Math.round(
        Math.min(a.cycles + 1, rules.world.cap) * rules.world.power * 100,
      ) +
      ' %',
  );
  action(review, 'Export JSON', () => exportSave(s));
  action(review, en ? 'Cancel' : 'Annuler', () => (review.open = false));
  action(
    review,
    en ? 'Confirm rebirth' : 'Confirmer la renaissance',
    () => apply(rebirth(s), true),
    !eligible(s),
  ).className = 'confirm-cycle';
  const shop = add('details', box);
  shop.open = a.cycles > 0;
  add(
    'summary',
    shop,
    en
      ? 'Soul shop · Permanent upgrades'
      : 'Boutique d’Âmes · Bonus permanents',
  );
  for (const item of rules.shop) {
    const row = add('div', shop),
      level = a.perks[item.id] ?? 0,
      max = level >= item.cap;
    add(
      'span',
      row,
      (en ? item.en : item.name) +
        ' · +' +
        bonus(s, item.id) +
        item.unit +
        ' (' +
        level +
        '/' +
        item.cap +
        ')',
    );
    action(
      row,
      max ? 'Max' : (en ? 'Buy ' : 'Acheter ') + item.cost + ' ◈',
      () => apply(buy(s, item.id), false),
      max || a.souls < item.cost || !a.cycles,
    );
  }
  const book = add('details', box);
  add(
    'summary',
    book,
    (en ? 'Bestiary' : 'Bestiaire') + ' · ' + Object.keys(a.bestiary).length,
  );
  add(
    'p',
    book,
    en
      ? 'Kills recorded since 0.9.9'
      : 'Victoires enregistrées depuis la 0.9.9',
  );
  for (const [id, count] of Object.entries(a.bestiary)) {
    const monster = id.startsWith('boss')
      ? cfg.bosses[Number(id.slice(4))]
      : enemies.find((e) => e.id === id);
    add('p', book, tr(monster?.name ?? id) + ' × ' + count);
  }
}
