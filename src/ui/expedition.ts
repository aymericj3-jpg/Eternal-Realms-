import { equipmentData } from '../core/equipment';
import { beaconAtlas } from './beaconAtlas';
import { pathFor } from '../core/specializations';
import { signs } from './danger';
import { en } from './settings';
import { tr } from './lang';
import { tracked, complete } from '../core/quests';
import {
  cfg,
  enemies,
  raidBosses,
  unlocked,
  regionLevel,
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
  async find(s, role, size) {
    await new Promise((resolve) =>
      setTimeout(resolve, 2000 + Math.random() * 3000),
    );
    return compose(s, role, size);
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
  let sizeIndex = 0,
    kind = 0,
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
  function roster(list: Ally[], active: boolean) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent =
      (en ? 'AI companions' : 'Compagnons IA') +
      ' · ' +
      list.filter((a) => a.hp > 0).length +
      '/' +
      list.length;
    details.append(summary);
    for (const a of list) {
      const p = document.createElement('p');
      p.textContent = tr(
        a.name +
          ' · ' +
          (pathFor(a.id, a.specialization)?.name ?? character(a.id).name) +
          ' · ' +
          a.role +
          ' · ' +
          (active
            ? Math.ceil(a.hp) +
              '/' +
              a.max +
              ' PV · ' +
              a.action +
              ' · Rage ' +
              Math.min(100, a.charge) +
              ' %'
            : 'niv. ' +
              a.level +
              ' · ' +
              a.gear.map((i) => i.name).join(' / ')),
      );
      details.append(p);
    }
    root.append(details);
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
    const raid = raidBosses(r?.kind ?? kind);
    const size = raid ? cfg.raid.sizes[sizeIndex] : 4;
    if (!r)
      button(
        raid
          ? en
            ? 'World & dungeons'
            : 'Monde et donjons'
          : 'Raids · 10 / 20 / 40 / 60',
        () => {
          kind = raid ? 0 : cfg.dungeons.findIndex((d) => d.raid);
          party = [];
          render();
        },
      ).className = 'primary';
    select(
      'Niveau de l’IA',
      cfg.ai.map((x) => x.name),
      t.ai,
      (i) => (t.ai = i),
    );
    if (r) {
      line(r.result || cfg.rooms[r.rooms[r.index]].name, 'h2');
      if (raid) line(cfg.dungeons[r.kind].name + ' · ' + (r.party.length + 1));
      if (!raid)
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
      if (raid) roster(r.party, true);
      return;
    }
    if (!raid) {
      line('Téléportation · ' + cfg.zones[t.zone].name, 'h2');
      const mission = tracked(s.progress.journal);
      const realms = document.createElement('div');
      realms.className = 'realm-list';
      const north = document.createElement('div');
      north.className = 'realm-list';
      cfg.zones.forEach((z, i) => {
        const link = button(
          (mission?.zone === i && !complete(s.progress.journal, mission)
            ? '◆ '
            : '') +
            z.name +
            (i === 5
              ? ''
              : (en ? ' · Lv. ' : ' · niv. ') +
                regionLevel(i, s.hero.level) +
                ' · XP ×' +
                xpRate(i, s.hero.level).toFixed(2)),
          () => {
            travel(s, i);
            close();
          },
          i === t.zone,
        );
        if (z.guardian === undefined) return;
        const id = z.guardian,
          boss = cfg.bosses[id],
          drops = boss.drops!;
        const card = document.createElement('article');
        card.style.setProperty('--realm', z.colors[2]);
        const icon = document.createElement('i');
        if (id >= 9) {
          const thumb = document.createElement('canvas');
          thumb.width = thumb.height = 64;
          thumb
            .getContext('2d')!
            .drawImage(beaconAtlas(), 0, (id - 9) * 64, 64, 64, 0, 0, 64, 64);
          icon.style.background = 'none';
          icon.append(thumb);
        } else icon.style.backgroundPosition = '0 ' + (id - 3) * 50 + '%';
        const title = document.createElement('strong');
        title.textContent =
          tr(boss.name) + ' · ' + z.threshold + ' ' + tr('victoires sur place');
        const hint = document.createElement('p');
        hint.textContent = tr(boss.hint!);
        const prize = document.createElement('small');
        prize.textContent =
          tr(
            boss.quality === 'mythique'
              ? 'Mythique en rotation'
              : 'Butin en rotation',
          ) +
          ' · ' +
          tr(drops[(t.trophies[id] ?? 0) % drops.length].name);
        card.append(icon, title, hint, prize, link);
        (id >= 9 ? north : realms).append(card);
      });
      line('Acte II · Les noms engloutis', 'h2');
      root.append(realms);
      line('Acte III · Le phare à rebours', 'h2');
      if (s.progress.inventory.length >= equipmentData.loot.capacity)
        line('Sac plein · Libère une place avant le combat', 'p');
      root.append(north);
      line('Recherche de donjon', 'h2');
    } else line(en ? 'Choose your raid' : 'Choisis ton raid', 'h2');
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
    const choices = cfg.dungeons
      .map((d, i) => ({ ...d, i }))
      .filter((d) => !!d.raid === !!raid);
    select(
      raid ? 'Boss' : 'Donjon',
      choices.map((d) => (unlocked(s, d.i) ? '' : '◇ ') + d.name),
      choices.findIndex((d) => d.i === kind),
      (i) => (kind = choices[i].i),
    );
    const secret = cfg.dungeons[kind];
    if (secret.guardian !== undefined) {
      const locked = !unlocked(s, kind);
      const guardian = cfg.bosses[secret.guardian];
      const id = cfg.rooms[secret.rooms[secret.rooms.length - 1]].boss!;
      const box = document.createElement('article');
      box.className = 'legend-preview';
      const face = document.createElement('i');
      if (id >= 9) {
        const portrait = document.createElement('canvas');
        portrait.width = portrait.height = 64;
        portrait
          .getContext('2d')!
          .drawImage(beaconAtlas(), 0, (id - 9) * 64, 64, 64, 0, 0, 64, 64);
        face.style.background = 'none';
        face.append(portrait);
      } else face.style.backgroundPosition = '0 ' + ((id - 6) * 100) / 6 + '%';
      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = locked
        ? (en ? 'Defeat ' : 'Vaincre ') +
          tr(guardian.name) +
          (en ? ' · Level ' : ' · Niveau ') +
          secret.minimum +
          (id >= 9 ? ' · ' + tr(secret.relic!.name) : '')
        : tr(cfg.bosses[id].name) +
          ' · ' +
          tr('Mythique') +
          ' · ' +
          tr(secret.relic!.name);
      const note = document.createElement('p');
      note.textContent = locked
        ? (en ? 'Hunt in ' : 'Chasse dans ') +
          tr(cfg.zones.find((z) => z.guardian === secret.guardian)!.name)
        : tr(cfg.bosses[id].hint!);
      if (!locked) {
        if (id >= 9)
          note.textContent +=
            (en ? ' · Guarded by ' : ' · Escorté par ') +
            tr(
              enemies.find((e) => e.id === cfg.rooms[secret.rooms[2]].wave[1])!
                .name,
            );
        note.textContent +=
          (en ? ' · S rank within ' : ' · Note S en ') +
          secret.times![0] +
          (id >= 9
            ? en
              ? ' s. Keep 9 free slots.'
              : ' s. Prévois 9 places libres.'
            : en
              ? ' s. Keep 6 free bag slots.'
              : ' s. Prévois 6 places libres.');
      }
      info.append(title, note);
      if (!locked) box.append(face);
      box.append(info);
      root.append(box);
      if (locked) return;
    }
    if (raid) {
      select(
        en ? 'Group size' : 'Effectif',
        cfg.raid.sizes.map((n) => n + (en ? ' fighters' : ' combattants')),
        sizeIndex,
        (i) => (sizeIndex = i),
      );
    }
    select(
      'Difficulté',
      cfg.difficulties.map(
        (d) =>
          tr(d.name) +
          (en ? ' · gear +' : ' · équipement +') +
          d.bonus +
          (d.gems ? ' · +' + d.gems + (en ? ' gems' : ' gemmes') : ''),
      ),
      difficulty,
      (i) => (difficulty = i),
    );
    if (cfg.difficulties[difficulty].markRadius)
      line(
        en
          ? 'Every 4 s a mark targets your position. Move within 1.6 s.'
          : 'Une marque vise ta position toutes les 4 s. Déplace-toi en moins de 1,6 s.',
      );
    select('Mon rôle', roles, role, (i) => (role = i));
    if (raid) {
      line(
        (en ? 'You + ' : 'Toi + ') +
          (size - 1) +
          (en ? ' AI · ' : ' IA · ') +
          size / 5 +
          ' tanks · ' +
          size / 5 +
          (en ? ' healers · ' : ' soutiens · ') +
          size * 0.6 +
          (en ? ' damage dealers' : ' dégâts'),
      );
      const hints = en
        ? ['Dodge the line', 'Leave the shockwave', 'Spread out for meteors']
        : [
            'Évite la ligne',
            'Sors de l’onde de choc',
            'Écarte-toi des météores',
          ];
      const panel = document.createElement('div');
      panel.className = 'boss-preview';
      for (const id of raid) {
        const card = document.createElement('article');
        const art = document.createElement('i');
        art.style.backgroundPosition = '0 ' + ((21 + id) * 100) / 31 + '%';
        const title = document.createElement('strong');
        title.textContent = signs[id].mark + ' ' + tr(cfg.bosses[id].name);
        card.style.setProperty('--sign', '#' + signs[id].color.toString(16));
        const subtitle = document.createElement('span');
        subtitle.textContent = hints[id];
        card.append(art, title, subtitle);
        panel.append(card);
      }
      root.append(panel);
      line(
        en
          ? 'Three phases per boss. Lose 10% HP every 4 s. Rare or better chest on victory.'
          : 'Trois phases par boss. Perte de 10 % des PV toutes les 4 s. Coffre rare ou supérieur en cas de victoire.',
      );
    } else
      line(
        'Les sceaux infligent ' +
          Math.round(cfg.sealDamage * 100) +
          ' % de PV toutes les 4 s. Évite les cercles rouges. Si tu choisis Soutien, prends un héros soigneur.',
      );
    const daily = kind === 2 && t.daily === t.day;
    if (!party.length) {
      const b = button(
        daily
          ? 'Déjà joué aujourd’hui'
          : en
            ? 'Find ' + (size - 1) + ' AI companions'
            : 'Rechercher ' + (size - 1) + ' compagnons IA',
        async () => {
          const token = ++search;
          b.disabled = true;
          b.textContent = tr('Recherche en cours…');
          const result = await provider.find(s, roles[role], size);
          if (token !== search) return;
          party = result;
          render();
        },
        daily || !t.tickets || t.spent >= cfg.dailyLimit,
      );
    } else {
      if (!raid)
        for (const a of party)
          line(
            a.name +
              ' · ' +
              (pathFor(a.id, a.specialization)?.name ?? character(a.id).name) +
              ' niv. ' +
              a.level +
              ' · ' +
              a.role +
              ' · ' +
              a.gear.map((i) => i.name).join(' / '),
          );
      button(
        raid
          ? en
            ? 'Launch raid · 1 ticket'
            : 'Lancer le raid · 1 entrée'
          : 'Entrer · 1 entrée',
        () => {
          if (enter(s, kind, difficulty, roles[role], party, Date.now()))
            close();
          else render();
        },
      ).className = 'primary';
      if (raid) roster(party, false);
    }
    if (!raid && t.zone === 5) {
      line('Auberge · recrutement', 'h2');
      line('Les recrues sont prioritaires pour les places de leur rôle.');
      for (const role of new Set(roles))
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
