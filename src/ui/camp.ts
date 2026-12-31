import { renderPrestige } from './prestige';
import { bonus } from '../core/prestigeModel';
import { en } from './settings';
import { tr } from './lang';
import type { GameState } from '../core/GameStateProvider';
import {
  config,
  daily,
  dayAt,
  metrics,
  selectPet,
  unlock,
  type Summary,
} from '../core/camp';
import { character } from '../core/characters';
export function showCamp(
  root: HTMLDialogElement,
  s: GameState,
  save: () => void,
  close: () => void,
  commit: (next: GameState, reset: boolean) => boolean,
  summary?: Summary,
) {
  let notice = '';
  function add<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    parent: HTMLElement,
    text = '',
  ) {
    const node = document.createElement(tag);
    node.textContent = tr(text);
    parent.append(node);
    return node;
  }
  function button(
    parent: HTMLElement,
    label: string,
    action: () => void,
    disabled = false,
  ) {
    const b = add('button', parent, label);
    b.disabled = disabled;
    b.onclick = action;
    return b;
  }
  function render() {
    const p = s.progress,
      c = p.camp;
    root.replaceChildren();
    const header = add('header', root);
    add('h2', header, summary ? 'Bon retour au camp' : 'Campement');
    button(header, 'Fermer', () => root.close());
    if (summary) {
      const box = add('article', root);
      add(
        'strong',
        box,
        character(s.hero.characterId).name +
          ' · ' +
          Math.floor(summary.minutes / 60) +
          ' h ' +
          (summary.minutes % 60) +
          ' min créditées',
      );
      add(
        'p',
        box,
        '+' +
          summary.xp +
          ' XP · +' +
          summary.gold +
          ' or · +' +
          summary.materials +
          ' matériaux' +
          (summary.levels ? ' · +' + summary.levels + ' niv.' : ''),
      );
    }
    add(
      'p',
      root,
      p.gold +
        ' or · ' +
        p.journal.gems +
        ' gemmes · ' +
        (en ? 'Offline limit' : 'Limite hors ligne') +
        ' ' +
        (config.offline.hours + bonus(s, 'hours')) +
        ' h',
    );
    if (notice) add('strong', root, notice).setAttribute('role', 'status');
    renderPrestige(root, s, (next, reset) => {
      if (!next || !commit(next, reset))
        notice = en
          ? 'Save failed. No changes made.'
          : 'Échec de sauvegarde. Partie inchangée.';
      else {
        s = next;
        summary = undefined;
        notice = reset
          ? en
            ? 'Reborn in the Meadow'
            : 'Renaissance dans la Prairie'
          : en
            ? 'Permanent bonus unlocked'
            : 'Bonus permanent acquis';
      }
      render();
      root.scrollTop = 0;
    });
    const gift = config.daily[c.days % config.daily.length],
      taken = c.day >= dayAt(Date.now());
    const dailyBox = add('section', root);
    add('h3', dailyBox, 'Cadeau quotidien · minuit UTC');
    button(
      dailyBox,
      taken
        ? 'Cadeau reçu aujourd’hui'
        : 'Jour ' +
            (1 + (c.days % 7)) +
            ' · Recevoir ' +
            gift.gold +
            ' or et ' +
            gift.gems +
            ' gemmes',
      () => {
        notice = daily(s, Date.now())
          ? 'Cadeau ajouté.'
          : 'Cadeau indisponible.';
        save();
        render();
      },
      taken,
    );
    const label = add('label', root);
    const input = add('input', label);
    input.type = 'checkbox';
    input.checked = c.autoPotion;
    input.onchange = () => {
      c.autoPotion = input.checked;
      save();
    };
    label.append(' Mode Auto · boire une potion sous 30 % de PV');
    add('h3', root, 'Familiers');
    const pets = add('section', root);
    for (const pet of config.pets) {
      const selected = c.pet === pet.id,
        locked = s.kills < pet.kills;
      const box = add('article', pets);
      box.style.borderLeft = '4px solid ' + pet.color;
      add('strong', box, pet.name);
      add(
        'p',
        box,
        [
          pet.gold ? '+' + Math.round(pet.gold * 100) + ' % or' : '',
          pet.xp ? '+' + Math.round(pet.xp * 100) + ' % XP' : '',
          '1 matériau tous les ' + pet.pickup + ' ennemis',
        ]
          .filter(Boolean)
          .join(' · '),
      );
      button(
        box,
        locked
          ? pet.kills + ' victoires requises'
          : selected
            ? 'Actif · Renvoyer'
            : 'Accompagner',
        () => {
          selectPet(s, selected ? '' : pet.id);
          save();
          render();
        },
        locked,
      );
    }
    add(
      'h3',
      root,
      'Succès · ' + c.claimed.length + '/' + config.achievements.length,
    );
    const m = metrics(s),
      names = {
        duels: 'duels',
        elo: 'Elo',
        cycles: 'renaissances',
        paths: 'spécialisations',
        kills: 'victoires',
        level: 'niveau',
        chapters: 'chapitres',
        found: 'matériaux ramassés',
        days: 'cadeaux reçus',
      };
    for (const a of config.achievements) {
      const k = a.metric as keyof typeof m,
        box = add('article', root),
        done = c.claimed.includes(a.id);
      add('strong', box, a.name);
      add('p', box, names[k] + ' · ' + Math.min(m[k], a.goal) + ' / ' + a.goal);
      button(
        box,
        done
          ? 'Réclamé'
          : 'Recevoir ' + a.gold + ' or et ' + a.gems + ' gemmes',
        () => {
          if (unlock(s, a.id)) notice = a.name + ' · Récompense reçue';
          save();
          render();
        },
        done || m[k] < a.goal,
      );
    }
  }
  render();
  root.onclose = close;
  root.showModal();
  root.scrollTop = 0;
}
