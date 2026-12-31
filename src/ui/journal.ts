import { tr } from './lang';
import {
  active,
  claim,
  complete,
  offers,
  people,
  purchase,
  quests,
  refresh,
  tracked,
} from '../core/quests';
import type { GameState } from '../core/GameStateProvider';
import { cfg, travel } from '../core/adventure';
import enemies from '../data/monsters.json';
const names: Record<string, string> = {
  ...Object.fromEntries(cfg.bosses.map((b, i) => ['guardian' + i, b.name])),
  kill: 'Ennemis vaincus',
  win: 'Donjons ou étages terminés',
  story: 'Pont des veilleurs terminé',
  brew: 'Préparations',
  forge: 'Pièces forgées',
};
export function journal(
  root: HTMLElement,
  s: GameState,
  save: () => void,
  close: () => void,
  world: () => void,
  initialNpc = -1,
) {
  const p = s.progress,
    j = p.journal;
  let npc = initialNpc,
    answer = false,
    message = '',
    archive = false;
  function element<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    parent: HTMLElement,
    label = '',
  ) {
    const e = document.createElement(tag);
    e.textContent = tr(label);
    parent.append(e);
    return e;
  }
  function button(parent: HTMLElement, label: string, action: () => void) {
    const b = element('button', parent, label);
    b.onclick = action;
    return b;
  }
  function render() {
    refresh(j, Date.now());
    root.replaceChildren();
    const town = s.travel.zone === 5 && !s.travel.run;
    const header = element('header', root);
    element('h1', header, npc < 0 ? 'Journal de quête' : 'Port-Aube');
    button(header, 'Retour au jeu', close);
    element(
      'p',
      root,
      p.gold +
        ' or · ' +
        j.gems +
        ' gemmes · ' +
        p.materials +
        ' matériaux · ' +
        j.potions +
        ' potions',
    );
    const tabs = element('nav', root);
    button(tabs, 'En cours', () => {
      npc = -1;
      archive = false;
      message = '';
      render();
    });
    button(tabs, 'Terminées', () => {
      npc = -1;
      archive = true;
      message = '';
      render();
    });
    if (!s.travel.run)
      button(tabs, town ? 'Commerces' : 'Aller à Port-Aube', () => {
        if (!town) travel(s, 5);
        npc = 0;
        message = '';
        answer = false;
        save();
        render();
      });
    if (message)
      element('strong', root, message).setAttribute('role', 'status');
    if (npc >= 0) {
      const list = element('nav', root);
      people.forEach(
        (n, i) =>
          (button(list, n.role, () => {
            npc = i;
            message = '';
            answer = false;
            render();
          }).disabled = npc === i),
      );
      const n = people[npc],
        box = element('article', root);
      element('h2', box, n.name + ' · ' + n.role);
      element(
        'p',
        box,
        j.claimed.c22 ? n.ending : j.claimed.c16 ? n.epilogue : n.greeting,
      );
      button(box, n.question, () => {
        answer = !answer;
        render();
      });
      if (answer) element('p', box, n.answer);
      for (const q of quests.filter((q) => q.npc === npc && active(j, q)))
        element('p', box, q.title + ' — ' + q.story);
      offers.forEach((o, i) => {
        if (o.npc !== npc) return;
        const price =
          [
            o.gold && o.gold + ' or',
            o.materials && o.materials + ' matériaux',
            o.gems && o.gems + ' gemmes',
          ]
            .filter(Boolean)
            .join(' + ') || 'gratuit';
        button(box, o.name + ' · ' + price, () => {
          if (
            o.kind === 'reset' &&
            !confirm('Récupérer tes points de talents pour ' + price + ' ?')
          )
            return;
          refresh(j, Date.now());
          message = purchase(s, i);
          save();
          render();
        }).className = 'service';
      });
      return;
    }
    element(
      'p',
      root,
      'Missions automatiques · XP pour le héros actif · Renouvellement à minuit UTC, le lundi pour les hebdomadaires.',
    );
    const chapters = quests.filter((q) => q.type === 'Histoire').length;
    const grid = element('div', root);
    grid.className = 'missions';
    for (const q of quests) {
      if (archive ? !j.claimed[q.id] : !active(j, q)) continue;
      const card = element('article', grid),
        focus = tracked(j) === q,
        done = complete(j, q);
      if (q.type === 'Histoire') {
        card.className = 'story-card';
        if (q.zone >= 9)
          element('strong', card, 'Acte III · Le phare à rebours');
        else if (q.zone >= 6)
          element('strong', card, 'Acte II · Les noms engloutis');
      }
      const place =
        q.zone >= 0
          ? cfg.zones[q.zone].name
          : q.zone === -2
            ? 'Donjon'
            : 'Toutes zones';
      element(
        'small',
        card,
        q.type +
          (q.type === 'Histoire' ? ' ' + q.id.slice(1) + '/' + chapters : '') +
          ' · ' +
          place,
      );
      element('h2', card, (focus ? '◆ ' : '') + q.title);
      element('p', card, people[q.npc].name + ' — ' + q.story);
      element(
        'b',
        card,
        (names[q.goal] ?? enemies.find((e) => e.id === q.goal)?.name) +
          ' · ' +
          (j.counts[q.id] ?? 0) +
          ' / ' +
          q.count,
      );
      const bar = element('progress', card);
      bar.max = q.count;
      bar.value = j.counts[q.id] ?? 0;
      element(
        'p',
        card,
        q.gold + ' or · ' + q.gems + ' gemmes · ' + q.xp + ' XP',
      );
      if (archive) continue;
      if (done)
        button(card, 'Réclamer', () => {
          refresh(j, Date.now());
          message = claim(s, q.id)
            ? 'Récompense reçue · ' + q.title
            : 'Mission expirée';
          save();
          render();
        }).className = 'primary';
      else {
        if (!focus)
          button(card, 'Suivre', () => {
            j.tracked = q.id;
            save();
            render();
          });
        if (!s.travel.run && q.zone !== -1)
          button(
            card,
            q.zone === 5
              ? 'Parler à ' + people[q.npc].name
              : q.zone === -2
                ? 'Recherche de donjon'
                : 'Aller sur place',
            () => {
              j.tracked = q.id;
              if (q.zone >= 0 && q.zone !== s.travel.zone) travel(s, q.zone);
              save();
              if (q.zone === 5) {
                npc = q.npc;
                answer = false;
                message = '';
                render();
              } else {
                close();
                if (q.zone === -2) world();
              }
            },
          );
      }
    }
    if (!grid.childElementCount)
      element('p', grid, 'Aucune mission dans cette rubrique.');
  }
  render();
}
