import { tr } from './lang';
import { tracked, complete } from '../core/quests';
import {
  cfg,
  commands,
  compose,
  enter,
  refill,
  travel,
  advance,
  xpRate,
  type GroupProvider,
  type Role,
  type Ally,
} from '../core/adventure';
import { character } from '../core/characters';
import type { GameState } from '../core/GameStateProvider';
const provider: GroupProvider = {
  async find(s, role) {
    await new Promise((resolve) =>
      setTimeout(resolve, 2000 + Math.random() * 3000),
    );
    return compose(s, role);
  },
};
const options = (names: string[], selected: number) =>
  names
    .map(
      (n, i) =>
        '<option value="' +
        i +
        '" ' +
        (i === selected ? 'selected' : '') +
        '>' +
        tr(n) +
        '</option>',
    )
    .join('');
const roles: Role[] = ['Tank', 'Dégâts', 'Soutien'];
export function expedition(root: HTMLElement, s: GameState, close: () => void) {
  const t = s.travel;
  let kind = 0,
    difficulty = 0,
    role = 1,
    party: Ally[] = [],
    search = 0;
  function button(label: string, fn: () => void, disabled = false) {
    const b = document.createElement('button');
    b.textContent = tr(label);
    b.onclick = fn;
    b.disabled = disabled;
    root.append(b);
    return b;
  }
  function line(msg: string, tag = 'p') {
    const e = document.createElement(tag);
    e.textContent = tr(msg);
    root.append(e);
  }
  function select(
    label: string,
    values: string[],
    value: number,
    update: (i: number) => void,
  ) {
    const l = document.createElement('label');
    l.textContent = tr(label);
    const e = document.createElement('select');
    e.innerHTML = options(values, value);
    e.onchange = () => {
      update(+e.value);
      party = [];
      render();
    };
    l.append(e);
    root.append(l);
  }
  function render() {
    search++;
    root.replaceChildren();
    refill(t, Date.now());
    const r = t.run;
    line(r ? 'Expédition' : 'Carte du monde', 'h1');
    if (!r?.result)
      button('Retour au jeu', () => {
        search++;
        close();
      });
    select(
      'Niveau de l’IA',
      cfg.ai.map((x) => x.name),
      t.ai,
      (i) => (t.ai = i),
    );
    if (r) {
      line(r.result || cfg.rooms[r.rooms[r.index]].name, 'h2');
      for (const a of r.party)
        line(
          a.name +
            ' · ' +
            a.role +
            ' · ' +
            a.hp +
            '/' +
            a.max +
            ' PV · ' +
            a.action +
            ' · Rage ' +
            Math.min(100, a.charge) +
            ' %',
        );
      if (!r.result)
        commands.forEach((name, i) =>
          button(
            name,
            () => {
              if (i === 3) r.party.forEach((a) => (a.order = true));
              else r.command = i;
              close();
            },
            i === r.command,
          ),
        );
      if (r.kind === 3 && r.result.startsWith('Victoire'))
        button('Monter à l’étage ' + (r.floor + 1), () => {
          advance(s);
          close();
        });
      button(r.result ? 'Retour en ville' : 'Abandonner le donjon', () => {
        if (
          !r.result &&
          !confirm('Quitter le donjon ? L’entrée reste consommée.')
        )
          return;
        travel(s, 5);
        close();
      });
      return;
    }
    line('Téléportation · ' + cfg.zones[t.zone].name, 'h2');
    const mission = tracked(s.progress.journal);
    cfg.zones.forEach((z, i) =>
      button(
        (mission?.zone === i && !complete(s.progress.journal, mission)
          ? '◆ '
          : '') +
          z.name +
          (i === 5
            ? ''
            : ' · niv. ' +
              z.level +
              ' · XP ×' +
              xpRate(i, s.hero.level).toFixed(2)),
        () => {
          travel(s, i);
          close();
        },
        i === t.zone,
      ),
    );
    line('Recherche de donjon', 'h2');
    line(
      t.tickets +
        '/' +
        cfg.capacity +
        ' entrées · +1 toutes les ' +
        cfg.rechargeHours +
        ' h · ' +
        (cfg.dailyLimit - t.spent) +
        ' départs restants aujourd’hui (UTC)',
    );
    select(
      'Donjon',
      cfg.dungeons.map((d) => d.name),
      kind,
      (i) => (kind = i),
    );
    select(
      'Difficulté',
      cfg.difficulties.map((d) => d.name + ' · équipement +' + d.bonus),
      difficulty,
      (i) => (difficulty = i),
    );
    select('Mon rôle', roles, role, (i) => (role = i));
    line(
      'Les sceaux infligent ' +
        Math.round(cfg.sealDamage * 100) +
        ' % de PV toutes les 4 s. Évite les cercles rouges. Si tu choisis Soutien, prends un héros soigneur.',
    );
    const daily = kind === 2 && t.daily === t.day;
    if (!party.length) {
      const b = button(
        daily ? 'Déjà joué aujourd’hui' : 'Rechercher 3 compagnons IA',
        async () => {
          const token = ++search;
          b.disabled = true;
          b.textContent = tr('Recherche en cours…');
          const result = await provider.find(s, roles[role]);
          if (token !== search) return;
          party = result;
          render();
        },
        daily || !t.tickets || t.spent >= cfg.dailyLimit,
      );
    } else {
      for (const a of party)
        line(
          a.name +
            ' · ' +
            character(a.id).name +
            ' niv. ' +
            a.level +
            ' · ' +
            a.role +
            ' · ' +
            a.gear.map((i) => i.name).join(' / '),
        );
      button('Entrer · 1 entrée', () => {
        if (enter(s, kind, difficulty, roles[role], party, Date.now())) close();
        else render();
      }).className = 'primary';
    }
    if (t.zone === 5) {
      line('Auberge · recrutement', 'h2');
      line('Les recrues sont prioritaires pour les places de leur rôle.');
      for (const role of roles)
        for (const id of cfg.profiles[role]) {
          const b = t.bonds[id],
            fav = t.favorites.includes(id);
          button(
            (fav ? 'Libérer ' : 'Recruter ') +
              character(id).name +
              ' · ' +
              role +
              ' · ' +
              (b?.xp ?? 0) +
              ' XP · Affinité ' +
              (b?.affinity ?? 0),
            () => {
              t.favorites = t.favorites.filter((x) => x !== id);
              if (!fav) t.favorites.unshift(id);
              party = [];
              render();
            },
          );
        }
    }
  }
  render();
}
