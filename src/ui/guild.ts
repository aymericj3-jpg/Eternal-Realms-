import './guild.css';
import { heroStats } from '../core/progression';
import {
  rules,
  rank,
  mastery,
  join,
  recruitMember,
  donate,
  saddle,
  engrave,
  festival,
  cycle,
} from '../core/guild';
import { character } from '../core/characters';
import { cfg } from '../core/adventure';
import { portrait } from './atlas';
import { en } from './settings';
import { tr } from './lang';
import type { GameState } from '../core/GameStateProvider';
const t = (fr: string, english: string) => (en ? english : fr);
const name = (entry: { name: string; en: string }) => t(entry.name, entry.en);
const material = (i: number) => t(rules.jobs[i].item, rules.jobs[i].english);
export function showGuild(s: GameState, save: () => void, close: () => void) {
  const root = document.createElement('dialog'),
    g = s.progress.guild;
  root.id = 'guild-room';
  document.body.append(root);
  let tab = 0,
    selected = s.progress.inventory[0]?.id,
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
  function btn(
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
  function row(title: string, details: string) {
    const box = add('article', root),
      info = add('div', box);
    add('strong', info, title);
    add('small', info, details);
    return box;
  }
  function act(fn: () => boolean, text: string) {
    if (fn()) {
      s.hero.hp = Math.min(s.hero.hp, heroStats(s).hp);
      notice = text;
      save();
    } else notice = t('Action indisponible.', 'Action unavailable.');
    render();
  }
  const cost = (values: number[]) =>
    values
      .map((v, i) => (v ? v + ' ' + material(i) : ''))
      .filter(Boolean)
      .join(' · ');
  const short = (values: number[]) => values.some((v, i) => v > g.stock[i]);
  function render() {
    const top = root.scrollTop;
    root.replaceChildren();
    const head = add('header', root),
      banner = rules.guilds[g.banner],
      level = rank(g);
    const title = add(
      'strong',
      head,
      banner
        ? '◆ ' +
            name(banner) +
            ' · ' +
            t('Rang ', 'Rank ') +
            level +
            '/' +
            rules.maxGuild
        : t('Maison des guildes', 'Guild hall'),
    );
    if (banner) title.style.color = banner.color;
    btn(head, t('Fermer', 'Close'), () => root.close());
    const nav = add('nav', root);
    [
      t('Guilde', 'Guild'),
      t('Récolte', 'Gather'),
      t('Forge', 'Forge'),
      t('Montures', 'Mounts'),
    ].forEach((label, i) =>
      btn(nav, label, () => {
        tab = i;
        notice = '';
        root.scrollTop = 0;
        render();
      }).setAttribute('aria-pressed', String(i === tab)),
    );
    const stock = add('div', root, '', 'stock');
    g.stock.forEach(
      (v, i) =>
        (add('span', stock, '◆ ' + material(i) + ' × ' + v).style.color =
          rules.jobs[i].color),
    );
    if (notice) add('p', root, notice, 'notice').setAttribute('role', 'status');
    if (tab === 0) {
      if (!banner) {
        add(
          'p',
          root,
          t(
            'Choisis définitivement la bannière de ta guilde locale. Les trois donnent les mêmes bonus. Tes recrues de Port-Aube te rejoindront.',
            'Choose a permanent banner for your local guild. All grant the same bonuses. Your Port-Aube recruits will join you.',
          ),
        );
        rules.guilds.forEach((b, i) => {
          const box = row('◆ ' + name(b), t('Compagnons IA', 'AI companions'));
          box.style.borderLeftColor = b.color;
          btn(box, t('Fonder', 'Found'), () => {
            if (
              confirm(
                t(
                  'Fonder définitivement cette guilde ? ',
                  'Permanently choose this guild? ',
                ) + name(b),
              )
            )
              act(() => join(s, i), name(b));
          });
        });
      } else {
        const next =
          level < rules.maxGuild
            ? g.renown + ' / ' + level * rules.renownStep
            : 'MAX';
        add(
          'p',
          root,
          t('Renommée ', 'Renown ') +
            next +
            ' · +' +
            level * rules.buff +
            t(
              ' % de PV et d’attaque pour tes recrues. Une victoire en donjon ou en raid avec une recrue rapporte 25 points.',
              '% HP and attack for recruits. Win a dungeon or raid with a recruit for 25 points.',
            ),
        );
        btn(
          row(
            t('Contribution', 'Contribution') + ' · +' + rules.donationXp,
            cost(rules.donation),
          ),
          t('Donner', 'Donate'),
          () =>
            act(() => donate(s), t('Contribution reçue', 'Donation received')),
          level >= rules.maxGuild || short(rules.donation),
        );
        add(
          'p',
          root,
          t(
            'Tes recrues sont prioritaires selon les rôles disponibles.',
            'Recruits take priority for available roles.',
          ),
        );
        for (const [role, ids] of Object.entries(cfg.profiles))
          for (const id of ids) {
            const h = character(id),
              b = s.travel.bonds[id],
              hired = s.travel.favorites.includes(id);
            const box = row(
              tr(h.name) + ' · ' + tr(role),
              (b?.xp ?? 0) +
                ' XP · ' +
                t('Affinité ', 'Affinity ') +
                (b?.affinity ?? 0),
            );
            const icon = document.createElement('div');
            icon.innerHTML = portrait(id, h.color);
            box.prepend(icon);
            btn(
              box,
              hired ? t('Libérer', 'Release') : t('Recruter', 'Recruit'),
              () =>
                act(
                  () => recruitMember(s, id),
                  tr(h.name) +
                    (hired
                      ? t(' a quitté la guilde.', ' left the guild.')
                      : t(' rejoint la guilde.', ' joined the guild.')),
                ),
            );
          }
      }
    } else if (tab === 1) {
      add(
        'p',
        root,
        t(
          'Approche les ressources en zone libre pour les ramasser. Les couleurs correspondent aux points sur la mini-carte. Tous les cinq ramassages, le rendement augmente.',
          'Walk up to resources in free roam. Match their colours to the minimap. Every five collections increase yield.',
        ),
      );
      btn(
        root,
        t('Récolter en mode Auto', 'Gather in Auto') + (g.route ? ' ✓' : ' ○'),
        () => {
          g.route = !g.route;
          save();
          render();
        },
      ).setAttribute('aria-pressed', String(g.route));
      const event = festival(s),
        n = cycle(s),
        next = n + (g.claimed === n ? 1 : 0);
      const left = Math.ceil(
        (next + 1) * rules.period - s.time - (event ? 0 : rules.duration),
      );
      const challenge = event ?? rules.events[next % rules.events.length];
      const loot = challenge.gold
        ? challenge.gold + t(' or', ' gold')
        : challenge.gems
          ? challenge.gems + t(' gemmes', ' gems')
          : challenge.potions + ' potions';
      if (s.travel.zone !== 5)
        row(
          name(challenge) +
            ' · ' +
            (event ? t('reste ', 'left ') : t('dans ', 'in ')) +
            left +
            ' s',
          t(
            'Étoile dorée · 5 ressources et 15 points si tu as une guilde.',
            'Golden star · 5 materials and 15 points if you have a guild.',
          ) +
            ' +' +
            loot,
        );
      rules.jobs.forEach((j, i) => {
        const m = mastery(g, i);
        const box = row(
          name(j) + ' · ' + m + '/' + rules.maxRank,
          '+' +
            m +
            ' ' +
            material(i) +
            ' · ' +
            (g.ready[i] > s.time
              ? Math.ceil(g.ready[i] - s.time) + ' s'
              : t('Disponible', 'Available')),
        );
        box.style.borderLeftColor = j.color;
        const bar = add('progress', box);
        bar.max = rules.rankStep;
        bar.value =
          m === rules.maxRank ? rules.rankStep : g.xp[i] % rules.rankStep;
      });
    } else if (tab === 2) {
      add(
        'p',
        root,
        t(
          'Une rune par pièce. Remplacer la rune consomme les ressources indiquées. Les objets verrouillés sont protégés.',
          'One rune per item. Replacing a rune costs the listed resources. Locked items are protected.',
        ),
      );
      const select = add('select', root);
      select.setAttribute('aria-label', t('Objet', 'Item'));
      for (const i of s.progress.inventory)
        select.add(
          new Option(
            tr(i.name) +
              ' · ' +
              t('Niv. ', 'Lv. ') +
              i.level +
              ' · ' +
              i.id +
              (i.locked ? ' ◆' : ''),
            i.id,
            false,
            i.id === selected,
          ),
        );
      select.onchange = () => {
        selected = select.value;
        notice = '';
        render();
      };
      const item = s.progress.inventory.find((i) => i.id === selected);
      if (!item) {
        add('p', root, t('Sac vide', 'Empty bag'));
        return;
      }
      const old = item.rune === undefined ? undefined : rules.runes[item.rune];
      add(
        'p',
        root,
        item.locked
          ? t('Objet verrouillé', 'Locked item')
          : old
            ? t('Rune actuelle · ', 'Current rune · ') + name(old)
            : t('Emplacement libre', 'Empty socket'),
      );
      rules.runes.forEach((r, i) => {
        const label =
          name(r) +
          ' · +' +
          r.value +
          ' ' +
          tr(
            r.key === 'hp' ? 'PV' : r.key === 'attack' ? 'Attaque' : 'Défense',
          );
        btn(
          row(label, cost(r.cost)),
          old ? t('Remplacer', 'Replace') : t('Graver', 'Engrave'),
          () => {
            if (
              !old ||
              confirm(
                t('Remplacer ', 'Replace ') +
                  name(old) +
                  ' → ' +
                  name(r) +
                  ' ?',
              )
            )
              act(() => engrave(s, item.id, i), label);
          },
          item.locked || item.rune === i || short(r.cost),
        );
      });
    } else {
      add(
        'p',
        root,
        t(
          'Bonus de vitesse en ville et en zone libre. Une monture acquise peut être rappelée gratuitement.',
          'Speed bonus in town and free roam. Recall owned mounts for free.',
        ),
      );
      rules.mounts.forEach((m, i) => {
        const owned = g.stable.includes(i),
          active = g.mount === i;
        btn(
          row(
            name(m) + ' · +' + m.speed + ' %',
            owned
              ? t('Acquise', 'Owned')
              : t('Rang ', 'Rank ') + m.rank + ' · ' + cost(m.cost),
          ),
          active
            ? t('Descendre', 'Dismount')
            : owned
              ? t('Monter', 'Ride')
              : t('Acquérir', 'Unlock'),
          () => act(() => saddle(s, i), name(m)),
          level < m.rank || (!owned && short(m.cost)),
        );
      });
    }
    root.scrollTop = top;
  }
  root.onclose = () => {
    root.remove();
    close();
  };
  root.showModal();
  render();
}
