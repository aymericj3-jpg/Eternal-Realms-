import { skillIcon } from './skillIcon';
import './arena.css';
import { en } from './settings';
import { tr } from './lang';
import { portrait } from './atlas';
import { character, characters } from '../core/characters';
import type { GameState } from '../core/GameStateProvider';
import {
  advanceDuel,
  challenge,
  finishDuel,
  league,
  nearby,
  place,
  purchase,
  refresh,
  standings,
  type Order,
} from '../core/arena';
import { arena as rules, type Fighter } from '../core/arenaModel';
const t = (fr: string, english: string) => (en ? english : fr);
export function showArena(s: GameState, save: () => void, close: () => void) {
  const a = s.progress.arena,
    root = document.createElement('dialog');
  root.id = 'duel-room';
  document.body.append(root);
  let hero = s.hero.characterId,
    tab = 0,
    timer = 0,
    notice = '';
  function add<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    parent: HTMLElement,
    label = '',
    cls = '',
  ) {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = label;
    parent.append(e);
    return e;
  }
  function button(
    parent: HTMLElement,
    label: string,
    act: () => void,
    blocked = false,
  ) {
    const b = add('button', parent, label);
    b.disabled = blocked;
    b.onclick = act;
    return b;
  }
  function face(parent: HTMLElement, id: string) {
    const box = add('div', parent, '', 'face');
    box.innerHTML = portrait(id, character(id).color);
    return box;
  }
  function sync() {
    refresh(a, Date.now());
    if (a.prize) {
      notice +=
        ' · ' + t('Saison terminée', 'Season over') + ' +' + a.prize + ' ◆';
      a.prize = 0;
    }
    save();
  }
  function lobby() {
    clearInterval(timer);
    root.replaceChildren();
    sync();
    const head = add('div', root, '', 'duel-head'),
      l = league(a.rating);
    add(
      'strong',
      head,
      t('Arène', 'Arena') + '  ·  ' + (en ? l.en : l.name) + '  #' + place(a),
    );
    add(
      'span',
      head,
      a.rating +
        ' Elo   ·   ' +
        a.coins +
        ' ◆   ·   ' +
        a.wins +
        '/' +
        a.played +
        ' ' +
        t('victoires', 'wins'),
    );
    button(head, t('Fermer', 'Close'), () => root.close());
    const nav = add('div', root, '', 'duel-nav');
    [
      t('Défier', 'Challenge'),
      t('Classement', 'Leaderboard'),
      t('Boutique', 'Shop'),
    ].forEach((label, i) =>
      button(nav, label, () => {
        tab = i;
        lobby();
      }).setAttribute('aria-pressed', String(tab === i)),
    );
    if (notice)
      add('p', root, notice, 'verdict').setAttribute('role', 'status');
    if (tab === 2) {
      add(
        'p',
        root,
        t('Médailles', 'Medals') +
          ' ◆ ' +
          a.coins +
          ' · ' +
          s.progress.journal.gems +
          t(' gemmes', ' gems') +
          ' · ' +
          a.tickets +
          ' tickets',
      );
      const shop = (
        id: string,
        label: string,
        cost: string,
        locked: boolean,
      ) => {
        const row = add('div', root, '', 'rival');
        add('strong', row, label);
        button(
          row,
          cost,
          () => {
            if (purchase(s, id)) {
              notice = t('Reçu', 'Received') + ' · ' + label;
              lobby();
            }
          },
          locked,
        );
      };
      shop(
        'ticket',
        '1 ticket',
        rules.ticket + t(' gemmes', ' gems'),
        s.progress.journal.gems < rules.ticket,
      );
      const names: Record<string, string> = {
        gold: t('or', 'gold'),
        potions: 'potions',
        materials: t('matériaux', 'materials'),
        gems: t('gemmes', 'gems'),
      };
      for (const item of rules.shop)
        shop(
          item.id,
          item.qty + ' ' + names[item.id],
          item.cost + ' ◆',
          a.coins < item.cost,
        );
      return;
    }
    const list = standings(a),
      pos = place(a),
      near = nearby(a);
    if (!tab) {
      const row = add('div', root, '', 'duel-pick');
      face(row, hero);
      const select = add('select', row);
      select.setAttribute('aria-label', t('Héros', 'Hero'));
      for (const h of characters)
        select.add(new Option(tr(h.name), h.id, false, hero === h.id));
      select.onchange = () => {
        hero = select.value;
        lobby();
      };
      add(
        'span',
        row,
        a.free +
          '/' +
          rules.daily +
          t(' gratuits', ' free') +
          ' · ' +
          a.tickets +
          ' tickets',
      );
      if (!a.played)
        add(
          'p',
          root,
          t(
            'Choisis un héros puis défie un rival IA. Approche et attaques de base automatiques. Utilise la garde avant son ultime ou active Auto.',
            'Pick a hero and an AI rival. Movement and basic attacks are automatic. Guard before their ultimate or use Auto.',
          ),
        );
      add(
        'p',
        root,
        t(
          'Niveau et équipement égalisés · Recharge à minuit UTC',
          'Equalized level and gear · Refills at midnight UTC',
        ),
      );
      if (s.travel.run || !s.hero.hp)
        add(
          'p',
          root,
          t(
            'Reviens vivant en zone libre pour combattre.',
            'Return alive to the open world to fight.',
          ),
        );
    } else {
      add(
        'p',
        root,
        t(
          '100 profils IA · Fin de saison lundi à 00 h UTC après au moins un duel.',
          '100 AI rivals · Season ends Monday at 00:00 UTC. Play at least once.',
        ),
      );
      add(
        'p',
        root,
        rules.leagues
          .map(
            (l) => (en ? l.en : l.name) + ' ' + l.min + '+ → ' + l.prize + ' ◆',
          )
          .join('   ·   '),
      );
    }
    const mine = () =>
      add(
        'p',
        root,
        '#' + pos + '  ' + t('Toi', 'You') + ' · ' + a.rating + ' Elo',
        'verdict',
      );
    for (const r of tab
      ? list
      : near.sort(
          (x, y) =>
            Math.abs(x.rating - a.rating) - Math.abs(y.rating - a.rating),
        )) {
      const index = list.indexOf(r) + 1;
      if (tab && index === pos) mine();
      const row = add('div', root, '', 'rival');
      face(row, r.hero);
      const info = add('div', row);
      add(
        'strong',
        info,
        '#' +
          (index >= pos ? index + 1 : index) +
          '  ' +
          r.name +
          ' · ' +
          r.rating +
          ' Elo',
      );
      add(
        'small',
        info,
        tr(character(r.hero).name) +
          ' ' +
          t('niv. ', 'Lv. ') +
          r.level +
          ' · ' +
          tr(r.weapon) +
          ' / ' +
          tr(r.armor),
      );
      if (!tab)
        button(
          row,
          t('Défier', 'Fight'),
          () => {
            if (challenge(s, r.id, hero, Date.now())) {
              notice = '';
              save();
              fight();
            } else lobby();
          },
          !!s.travel.run || !s.hero.hp || !(a.free + a.tickets),
        );
    }
    if (tab && pos > list.length) mine();
    root.scrollTop = 0;
  }
  function fight() {
    root.replaceChildren();
    const d = a.duel!,
      c = rules.combat,
      h = character(d.player.hero);
    let auto = false,
      order: Order = 'wait';
    const head = add('div', root, '', 'duel-head');
    const clock = add('strong', head);
    function end(quit = false) {
      const previous = league(a.rating);
      const result = finishDuel(a, quit);
      if (!result) return;
      notice =
        (result.outcome > 0
          ? t('Victoire', 'Victory')
          : result.outcome < 0
            ? t('Défaite', 'Defeat')
            : t('Égalité', 'Draw')) +
        ' · ' +
        (result.change > 0 ? '+' : '') +
        result.change +
        ' Elo · +' +
        result.coins +
        ' ◆';
      if (league(a.rating).min > previous.min)
        notice +=
          ' · ' +
          t('Promotion en ', 'Promoted to ') +
          (en ? league(a.rating).en : league(a.rating).name);
      lobby();
    }
    button(head, t('Abandonner', 'Forfeit'), () => {
      if (
        confirm(
          t(
            'Abandonner ce duel et perdre des points ?',
            'Forfeit this duel and lose rating?',
          ),
        )
      )
        end(true);
    });
    const bars = add('div', root, '', 'duel-bars'),
      field = add('div', root, '', 'duel-field');
    const wall = add('div', field, '', 'ramparts');
    for (let i = 0; i < 9; i++) add('i', wall);
    function unit(f: Fighter, name: string, enemy: boolean) {
      const panel = add('div', bars),
        label = add('strong', panel),
        hp = add('progress', panel),
        rage = add('progress', panel);
      hp.max = c.hp;
      rage.max = 100;
      const sprite = face(field, f.hero),
        popup = add('b', sprite);
      if (enemy) sprite.classList.add('foe');
      let last = f.hp;
      return () => {
        label.textContent =
          name +
          ' · ' +
          f.hp +
          t(' PV · ', ' HP · ') +
          f.rage.toFixed(0) +
          ' %';
        hp.value = f.hp;
        rage.value = f.rage;
        sprite.style.left = f.x / 5 + '%';
        sprite.classList.toggle('guarding', !!f.shield);
        sprite.classList.toggle('casting', !!f.cast);
        if (f.hp < last) popup.textContent = '−' + (last - f.hp);
        else if (!f.hit) popup.textContent = '';
        last = f.hp;
      };
    }
    const left = unit(d.player, tr(h.name), false),
      right = unit(d.enemy, a.rivals.find((r) => r.id === d.rival)!.name, true);
    const controls = add('div', root, '', 'duel-nav');
    const skill = (key: Order) =>
      button(controls, '', () => {
        order = key;
      });
    const strike = skill('strike'),
      guard = skill('guard'),
      ult = skill('ultimate');
    for (const [b, e] of [
      [strike, h.skills[0].effect],
      [guard, 'shield'],
      [ult, h.ultimate.effect],
    ] as const) {
      b.innerHTML = skillIcon(e, b === ult ? 4 : 0);
      add('span', b);
    }
    const toggle = button(controls, 'Auto', () => {
      auto = !auto;
      toggle.setAttribute('aria-pressed', String(auto));
    });
    function paint() {
      clock.textContent =
        t('Duel', 'Duel') +
        '  ·  ' +
        Math.ceil(((c.limit - d.tick) * c.tick) / 1000) +
        ' s';
      left();
      right();
      const p = d.player;
      function cd(b: HTMLButtonElement, name: string, time: number) {
        b.disabled = time > 0;
        b.lastChild!.textContent =
          name + (time ? ' ' + (time / 10).toFixed(1) + ' s' : '');
      }
      cd(strike, tr(h.skills[0].name), p.skill);
      cd(guard, t('Garde', 'Guard'), p.guard);
      ult.disabled = p.rage < 100;
      ult.lastChild!.textContent = tr(h.ultimate.name);
    }
    paint();
    root.scrollTop = 0;
    timer = window.setInterval(() => {
      if (document.hidden) return;
      const done = advanceDuel(
        d,
        order !== 'wait' ? order : auto ? 'auto' : 'wait',
      );
      if (
        order === 'guard' ||
        (order === 'strike' && d.player.skill) ||
        (order === 'ultimate' && !d.player.rage)
      )
        order = 'wait';
      paint();
      if (done) end();
    }, c.tick);
  }
  root.oncancel = (e) => {
    if (a.duel) e.preventDefault();
  };
  root.onclose = () => {
    clearInterval(timer);
    root.remove();
    close();
  };
  root.showModal();
  if (a.duel) fight();
  else lobby();
}
