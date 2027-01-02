import { rules as guildRules } from '../core/guild';
import { activePath, paths, rules, favored } from '../core/specializations';
import { skillIcon, effectNames } from './skillIcon';
import { tr } from './lang';
import { portrait } from './atlas';
import { en } from './settings';
import './armory.css';
import { localize } from './lang';
import { character, type Stats } from '../core/characters';
import type { GameState } from '../core/GameStateProvider';
import {
  activeProfile,
  equippedBy,
  itemForSlot,
  itemsEquipped,
  type Item,
  type Slot,
  type AffixKey,
} from '../core/progressionModel';
import {
  equipmentData,
  affixName,
  currentComparison,
  eligibility,
  itemBonuses,
  itemScore,
  rarity,
  rarities,
  salePrice,
  setFor,
  setCount,
  legendaryFor,
  slots,
  upgradeCost,
} from '../core/equipment';
import {
  branchesFor,
  heroStats,
  talentReason,
  xpToNext,
  type Action,
} from '../core/progression';
type Tab = 'inventory' | 'talents';
const esc = (v: unknown) =>
  String(v).replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ]!,
  );
const fmt = (n: number) => Math.round(n * 10) / 10;
const title = (key: string) =>
  key in equipmentData.affixes
    ? affixName(key as AffixKey)
    : key === 'dodge'
      ? 'Esquive (%)'
      : 'Puissance compétences (%)';
const labels: Record<keyof Stats, string> = {
  force: 'Force',
  agilite: 'Agilité',
  intelligence: 'Intelligence',
  vitalite: 'Vitalité',
  chance: 'Chance',
};
export function management(
  root: HTMLElement,
  get: () => GameState | null,
  act: (action: Action) => { ok: boolean; message: string },
  back: () => void,
) {
  let tab: Tab = 'inventory',
    selected: string | null = null,
    sort = 'score',
    filter = 'all',
    part = '',
    fusion = new Set<string>(),
    message = '',
    error = false;
  const glyphs: Record<Slot, string> = {
    weapon: 'M5 19L19 5L21 3L20 9L10 19M4 13L11 20M3 21L7 17',
    head: 'M4 18V10L7 5L12 3L17 5L20 10V18L15 21V15L18 13H6L9 15V21ZM12 3V11',
    chest:
      'M3 6L8 3Q12 10 16 3L21 6L19 12L17 10V21H7V10L5 12ZM8 12L12 16L16 12',
    hands: 'M6 21L3 12V8H6V12V5H9V11V3H12V11V5H15V13L19 9L21 12L15 21ZM6 18H16',
    legs: 'M5 3H19V21H14L12 10L10 21H5ZM5 7H19',
    feet: 'M6 4H15V14L21 17V21H4V17L6 14ZM6 8H15M5 17H20',
    ring: 'M9 10L6 6L9 3H15L18 6L15 10M12 9A6 6 0 1 1 11.99 9',
    amulet: 'M3 3L12 12L21 3M12 9L17 15L12 22L7 15ZM12 13V17',
  };
  // Une silhouette par famille d’arme.
  const weaponGlyphs: Record<string, string> = {
    épée: 'M20 3L14 4L6 13L11 18L20 9ZM4 13L11 20M7 17L3 21',
    hache: 'M5 21L16 7M12 4C18 1 23 7 20 14C17 12 15 10 12 4Z',
    arc: 'M6 3C22 6 22 18 6 21M6 3V21M3 12H16M13 9L16 12L13 15',
    arbalète: 'M4 8C9 2 16 2 21 8M4 8L12 11L21 8M12 3V21M9 18H15',
    bâton: 'M6 21L15 9M17 3A3.5 3.5 0 1 0 17 10A3.5 3.5 0 1 0 17 3Z',
    sceptre: 'M6 21L14 11M17 2L21 7L17 12L13 7ZM11 11L16 15',
    dagues: 'M4 3L15 14M20 3L9 14M13 17L18 12M6 12L11 17M16 15L21 20M8 15L3 20',
    'gants de combat':
      'M5 11V6H9V4H13V5H17V7H20V14L16 18V21H7V16L4 13ZM9 6V11M13 5V11M17 7V11',
    grimoire:
      'M5 4H19V21H7C4 21 4 17 7 17H19M5 4V19M12 7L15 10.5L12 14L9 10.5Z',
  };
  const icon = (i: { slot: Slot; type?: string }) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="' +
    ((i.slot === 'weapon' && weaponGlyphs[i.type ?? '']) || glyphs[i.slot]) +
    '"/></svg>';

  const itemName = (i: Item) =>
    esc(i.name) + (i.upgrade ? ' +' + i.upgrade : '');
  const rerender = (action: Action) => {
    const result = act(action);
    message = result.message;
    error = !result.ok;
    if (result.ok && action.type === 'fusion') fusion.clear();
    render();
  };
  function render() {
    const s = get();
    if (!s) return;
    const scroll = root.querySelector('.bag-panel')?.scrollTop ?? 0;
    const left = root.querySelector('.equipment-panel')?.scrollTop ?? 0;
    const old = root.querySelector<HTMLDialogElement>('.item-panel');
    const offset = old?.scrollTop ?? 0;
    old?.close();
    root.classList.toggle('armory', tab === 'inventory');
    const c = character(s.hero.characterId),
      p = activeProfile(s),
      st = heroStats(s),
      bag = s.progress.inventory;
    fusion = new Set([...fusion].filter((id) => bag.some((i) => i.id === id)));
    if (selected && !bag.some((i) => i.id === selected)) selected = null;
    const item = bag.find((i) => i.id === selected);
    root.innerHTML =
      '<header class="management-header"><div><p class="eyebrow">ETERNAL REALMS · ' +
      esc(c.name) +
      '</p><h1>' +
      (tab === 'inventory' ? 'Inventaire' : 'Progression') +
      '</h1><p>Niveau ' +
      p.level +
      ' · ' +
      s.progress.gold +
      ' or · ' +
      s.progress.materials +
      ' matériaux</p></div><button data-click="back">Retour au jeu</button></header>' +
      '<nav class="manage-tabs"><button data-click="inventory" class="' +
      (tab === 'inventory' ? 'active' : '') +
      '">Inventaire (' +
      bag.length +
      '/' +
      equipmentData.loot.capacity +
      ')</button><button data-click="talents" class="' +
      (tab === 'talents' ? 'active' : '') +
      '">Stats et talents (' +
      (p.statPoints + p.talentPoints) +
      ')</button></nav><div class="manage-message ' +
      (error ? 'error' : '') +
      '" role="status">' +
      esc(message) +
      '</div>';
    if (tab === 'inventory') {
      const set = setFor(c.id),
        count = setCount(itemsEquipped(s), c.id);
      // Un seul calcul par objet pendant le tri et le filtrage.
      const scores = new Map(bag.map((i) => [i.id, itemScore(i, c.id)]));
      const upgrades = new Set(
        bag
          .filter(
            (i) =>
              !equippedBy(s, i.id) &&
              !eligibility(s, i) &&
              currentComparison(s, i).delta > 0,
          )
          .map((i) => i.id),
      );
      const visible = bag
        .filter((i) => !part || i.slot === part)
        .filter(
          (i) =>
            filter === 'all' ||
            (filter === 'upgrade'
              ? upgrades.has(i.id)
              : filter === 'usable'
                ? !eligibility(s, i)
                : filter === 'other'
                  ? !!eligibility(s, i)
                  : !!equippedBy(s, i.id)),
        );
      visible.sort((a, b) =>
        sort === 'rarity'
          ? rarities.findIndex((r) => r.id === b.rarity) -
              rarities.findIndex((r) => r.id === a.rarity) || b.level - a.level
          : sort === 'level'
            ? b.level - a.level
            : sort === 'slot'
              ? a.slot.localeCompare(b.slot)
              : sort === 'new'
                ? Number(b.id.slice(1)) - Number(a.id.slice(1))
                : scores.get(b.id)! - scores.get(a.id)!,
      );
      root.innerHTML +=
        '<div class="inventory-layout"><section class="equipment-panel"><h2>Équipement</h2><p class="power-line">Attaque ' +
        fmt(st.attack) +
        ' · Défense ' +
        fmt(st.defense) +
        ' · PV ' +
        st.hp +
        '</p><div class="equip-slots"><div class="hero-stand">' +
        portrait(c.id, c.color, s) +
        '<strong>' +
        esc(c.name) +
        '</strong></div>' +
        slots
          .map((slot) => {
            const i = itemForSlot(s, slot.id);
            return (
              '<button class="equip-slot" ' +
              (i
                ? 'data-item="' +
                  esc(i.id) +
                  '" style="--rarity:' +
                  rarity(i.rarity).color +
                  '"'
                : 'disabled') +
              '><span class="slot-icon">' +
              icon(i ?? { slot: slot.id }) +
              '</span><span><small>' +
              slot.name +
              '</small><b>' +
              (i ? itemName(i) : 'Vide') +
              '</b></span></button>'
            );
          })
          .join('') +
        '</div><div class="set-card"><b>' +
        esc(set.name) +
        '</b><p>' +
        count +
        '/3 pièces · ' +
        (count >= 2 ? '✓' : '○') +
        ' 2 : +' +
        set.twoBonus.value +
        ' ' +
        title(set.twoBonus.stat) +
        '</p><p>' +
        (count >= 3 ? '✓' : '○') +
        ' 3 : ' +
        esc(c.skills[0].name) +
        ' +24 % puissance, −12 % recharge</p></div><div class="set-card"><b>' +
        esc(legendaryFor(c.id).name) +
        '</b><p>Arme légendaire · ' +
        esc(c.skills[0].name) +
        ' +35 % puissance, −15 % recharge</p></div></section>' +
        '<section class="bag-panel"><div class="bag-title"><select id="part" aria-label="' +
        (en ? 'Equipment slot' : 'Emplacement') +
        '"><option value="">' +
        (en ? 'All slots' : 'Tous les types') +
        '</option>' +
        slots
          .map(
            (slot) =>
              '<option value="' +
              slot.id +
              '" ' +
              (slot.id === part ? 'selected' : '') +
              '>' +
              tr(slot.name) +
              '</option>',
          )
          .join('') +
        '</select><strong class="quantity">' +
        visible.length +
        '/' +
        bag.length +
        '</strong></div><div class="bag-filters"><label>Filtre<select id="bag-filter">' +
        [
          ['all', 'Tous'],
          ['upgrade', (en ? 'Upgrades' : 'Mieux') + ' ↑ ' + upgrades.size],
          ['usable', 'Utilisables'],
          ['other', 'Non équipables'],
          ['equipped', 'Équipés'],
        ]
          .map(
            ([value, label]) =>
              '<option value="' +
              value +
              '" ' +
              (value === filter ? 'selected' : '') +
              '>' +
              label +
              '</option>',
          )
          .join('') +
        '</select></label><label>Tri<select id="bag-sort">' +
        [
          ['score', 'Meilleur score'],
          ['rarity', 'Rareté'],
          ['level', 'Niveau'],
          ['slot', 'Emplacement'],
          ['new', 'Récent'],
        ]
          .map(
            ([value, label]) =>
              '<option value="' +
              value +
              '" ' +
              (value === sort ? 'selected' : '') +
              '>' +
              label +
              '</option>',
          )
          .join('') +
        '</select></label></div>' +
        '<div class="bag-grid">' +
        visible
          .map((i) => {
            const reason = eligibility(s, i),
              equipped = equippedBy(s, i.id);
            return (
              '<button data-item="' +
              esc(i.id) +
              '" class="bag-item ' +
              (i.rarity === 'mythique' ? 'mythic ' : '') +
              (selected === i.id ? 'active ' : '') +
              (reason ? 'forbidden ' : '') +
              ' ' +
              (fusion.has(i.id) ? 'fusion-selected' : '') +
              '" style="--rarity:' +
              rarity(i.rarity).color +
              '" aria-label="' +
              esc(i.name) +
              '" title="' +
              esc(reason ?? i.name) +
              '"><span class="item-symbol">' +
              icon(i) +
              (i.rune === undefined
                ? ''
                : '<i class="engraved" title="' +
                  (en
                    ? guildRules.runes[i.rune].en
                    : guildRules.runes[i.rune].name) +
                  '">◆</i>') +
              (upgrades.has(i.id) ? '<i class="gain-mark">↑</i>' : '') +
              '</span><small>Niv. ' +
              i.level +
              (equipped ? ' · ✓' : i.locked ? ' · ⚿' : '') +
              '</small><b>' +
              itemName(i) +
              '</b>' +
              (reason ? '<em>Interdit</em>' : '') +
              '</button>'
            );
          })
          .join('') +
        (visible.length
          ? '<div class="bag-item placeholder" aria-hidden="true"></div>'.repeat(
              Math.max(0, 4 - visible.length),
            )
          : '') +
        (visible.length
          ? ''
          : part || filter !== 'all'
            ? '<button class="clear-view" data-click="clear-view">' +
              (en
                ? 'No matches · Reset filters'
                : 'Aucun résultat · Effacer les filtres') +
              '</button>'
            : '<p class="empty-state">Aucun objet dans cette vue. Combats des monstres pour obtenir du butin.</p>') +
        '</div><div class="bag-tools"><button data-click="best">Meilleur équipement</button><button data-click="sellCommon">Vendre communs</button></div><div class="fusion-panel"><b>Fusion ' +
        fusion.size +
        '/3</b><span>3 objets identiques en rareté · ' +
        equipmentData.loot.fusionGold +
        ' or + ' +
        equipmentData.loot.fusionMaterial +
        ' matériaux</span><div>' +
        [...fusion]
          .map(
            (id) =>
              '<button data-unfusion="' +
              esc(id) +
              '">' +
              itemName(bag.find((i) => i.id === id)!) +
              ' ×</button>',
          )
          .join('') +
        '</div><button data-click="fusion" ' +
        (fusion.size !== 3 ? 'disabled' : '') +
        '>Fusionner</button></div></section>' +
        '<dialog class="item-panel"><div class="sheet-bar"><strong role="status">' +
        esc(message) +
        '</strong><button data-click="close-sheet">' +
        (en ? 'Close' : 'Fermer') +
        '</button></div>' +
        (item
          ? itemDetail(s, item)
          : '<h2>Objet sélectionné</h2><p>Sélectionne un objet de la réserve ou un équipement pour le comparer et agir.</p>') +
        '</dialog></div><nav class="bag-tabs">' +
        [
          ['all', 'Tous'],
          ['upgrade', (en ? 'Upgrades' : 'Mieux') + ' ↑ ' + upgrades.size],
          ['usable', 'Utilisables'],
          ['other', 'Non équipables'],
          ['equipped', 'Équipés'],
        ]
          .map(
            ([value, label]) =>
              '<button data-filter="' +
              value +
              '" aria-pressed="' +
              (value === filter) +
              '">' +
              label +
              '</button>',
          )
          .join('') +
        '</nav>';
    } else {
      root.innerHTML +=
        choices(s) +
        '<div class="progress-layout"><section class="stat-panel"><h2>Statistiques</h2><p>Niveau ' +
        p.level +
        ' · ' +
        (xpToNext(p.level)
          ? p.xp + ' / ' + xpToNext(p.level) + ' XP'
          : 'niveau maximal') +
        '</p><progress value="' +
        p.xp +
        '" max="' +
        Math.max(1, xpToNext(p.level)) +
        '"></progress><p>Points disponibles : <b>' +
        p.statPoints +
        '</b></p><div class="stat-list">' +
        Object.keys(labels)
          .map(
            (k) =>
              '<div><span>' +
              labels[k as keyof Stats] +
              '</span><b>' +
              st.stats[k as keyof Stats] +
              '</b><button data-stat="' +
              k +
              '" ' +
              (p.statPoints < 1 ? 'disabled' : '') +
              ' aria-label="Augmenter ' +
              labels[k as keyof Stats] +
              '">+</button></div>',
          )
          .join('') +
        '</div><div class="derived-list">PV ' +
        st.hp +
        ' · Attaque ' +
        fmt(st.attack) +
        '<br>Défense ' +
        fmt(st.defense) +
        ' · Critique ' +
        fmt(st.crit * 100) +
        ' %<br>Esquive ' +
        fmt(st.dodge * 100) +
        ' % · Réduction recharge ' +
        fmt(st.cooldown * 100) +
        ' %</div></section><section class="talent-panel"><h2>Arbre de talents</h2><p>Points de talent disponibles : <b>' +
        p.talentPoints +
        '</b></p><div class="talent-tree">' +
        branchesFor(c.id)
          .map(
            (branch) =>
              '<div class="talent-branch"><h3>' +
              esc(branch.name) +
              '</h3>' +
              branch.nodes
                .map((node) => {
                  const rank = p.talents[node.id] ?? 0,
                    reason = talentReason(s, node);
                  return (
                    '<div class="talent-node ' +
                    (rank ? 'learned' : '') +
                    '"><b>' +
                    esc(node.name.split(' · ')[1]) +
                    '</b><span>' +
                    title(node.stat) +
                    ' +' +
                    node.value +
                    ' / rang</span><small>Rang ' +
                    rank +
                    '/' +
                    node.maxRank +
                    ' · Niv. ' +
                    node.minLevel +
                    '</small><button data-talent="' +
                    node.id +
                    '" ' +
                    (reason ? 'disabled' : '') +
                    '>' +
                    esc(reason ?? 'Apprendre (+1)') +
                    '</button></div>'
                  );
                })
                .join('') +
              '</div>',
          )
          .join('') +
        '</div></section></div>';
    }
    localize(root);
    if (tab === 'inventory') {
      const grid = root.querySelector<HTMLElement>('.bag-panel')!;
      grid.scrollTop = scroll;
      root.querySelector<HTMLElement>('.equipment-panel')!.scrollTop = left;
      if (item) {
        const d = root.querySelector<HTMLDialogElement>('.item-panel')!;
        d.oncancel = () => {
          selected = null;
        };
        d.showModal();
        d.scrollTop = offset;
      }
    }
  }
  function itemDetail(s: GameState, item: Item) {
    const c = character(s.hero.characterId),
      reason = eligibility(s, item),
      holder = equippedBy(s, item.id),
      comparison = currentComparison(s, item),
      cost = upgradeCost(item);
    const comparisonItem = comparison.equipped;
    const sums = (i: Item | undefined) => {
      const total: Partial<Record<AffixKey, number>> = {};
      if (i)
        for (const a of itemBonuses(i))
          total[a.key] = (total[a.key] ?? 0) + a.value;
      return total;
    };
    const next = sums(item),
      old = sums(comparisonItem);
    return (
      '<div class="item-heading" style="--rarity:' +
      rarity(item.rarity).color +
      '"><span class="item-symbol">' +
      icon(item) +
      '</span><h2>' +
      itemName(item) +
      '</h2><p>' +
      rarity(item.rarity).name +
      ' · Niv. ' +
      item.level +
      ' · ' +
      esc(item.type) +
      (item.rune === undefined
        ? ''
        : ' · ' +
          (en
            ? guildRules.runes[item.rune].en
            : guildRules.runes[item.rune].name)) +
      '</p></div>' +
      (reason
        ? '<p class="restriction">' + esc(reason) + '</p>'
        : '<p class="valid-gear">✓ Compatible</p>') +
      (holder ? '<p>Équipé par ' + esc(character(holder).name) + '</p>' : '') +
      '<h3>Prérequis</h3><p>Niveau ' +
      item.level +
      ' · ' +
      Object.entries(item.requirements)
        .map(([k, v]) => title(k) + ' ' + v)
        .join(' · ') +
      '</p>' +
      '<h3>Comparaison automatique</h3><small>' +
      (comparisonItem
        ? 'Équipé : ' + itemName(comparisonItem)
        : 'Emplacement vide') +
      '</small><p class="' +
      (comparison.delta >= 0 ? 'valid-gear' : 'restriction') +
      '">Score de rôle : ' +
      (comparison.delta > 0 ? '+' : '') +
      comparison.delta +
      '</p><div class="compare-list">' +
      [...new Set([...Object.keys(next), ...Object.keys(old)])]
        .map((k) => {
          const key = k as AffixKey,
            d = fmt((next[key] ?? 0) - (old[key] ?? 0));
          return (
            '<div><span>' +
            title(k) +
            '</span><b>' +
            fmt(next[key] ?? 0) +
            '</b><small class="' +
            (d > 0 ? 'valid-gear' : d < 0 ? 'restriction' : '') +
            '">' +
            (d > 0 ? '+' : '') +
            d +
            '</small></div>'
          );
        })
        .join('') +
      '</div>' +
      (item.setId
        ? '<p>Set : ' + esc(setFor(item.classId!).name) + '</p>'
        : '') +
      (item.legendary
        ? '<p>Bonus légendaire : ' +
          esc(character(item.classId!).skills[0].name) +
          ' +35 % puissance, −15 % recharge</p>'
        : '') +
      '<div class="item-actions"><button data-click="' +
      (holder === c.id ? 'unequip' : 'equip') +
      '" ' +
      (holder === c.id ? '' : reason ? 'disabled' : '') +
      '>' +
      (holder === c.id ? 'Déséquiper' : 'Équiper') +
      '</button><button data-click="lock">' +
      (item.locked ? 'Déverrouiller' : 'Verrouiller') +
      '</button><button data-click="sell" ' +
      (holder || item.locked ? 'disabled' : '') +
      '>Vendre ' +
      salePrice(item) +
      ' or</button><button data-click="upgrade" ' +
      (item.upgrade >= equipmentData.loot.upgradeMax ? 'disabled' : '') +
      '>Améliorer +' +
      (item.upgrade + 1) +
      ' · ' +
      cost.gold +
      ' or, ' +
      cost.materials +
      ' mat.</button><button data-click="addFusion" ' +
      (holder ||
      item.locked ||
      item.rarity === 'legendaire' ||
      item.rarity === 'mythique' ||
      fusion.size >= 3 ||
      fusion.has(item.id)
        ? 'disabled'
        : '') +
      '>Ajouter à la fusion</button></div>' +
      '<h3>Enchanter un affixe</h3><p>' +
      equipmentData.loot.enchantGold +
      ' or · ' +
      equipmentData.loot.enchantMaterial +
      ' matériaux</p><div class="affix-actions">' +
      item.affixes
        .map(
          (a, i) =>
            '<button data-enchant="' +
            i +
            '">' +
            title(a.key) +
            ' +' +
            a.value +
            ' ↻</button>',
        )
        .join('') +
      '</div>'
    );
  }
  root.addEventListener('change', (e) => {
    const t = e.target as HTMLSelectElement;
    if (t.id === 'part') {
      part = t.value;
      render();
      root.querySelector<HTMLElement>('.bag-panel')!.scrollTop = 0;
    }
    if (t.id === 'bag-sort') {
      sort = t.value;
      render();
      root.querySelector<HTMLElement>('.bag-panel')!.scrollTop = 0;
    }
    if (t.id === 'bag-filter') {
      filter = t.value;
      render();
    }
  });
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b || b.disabled) return;
    const s = get();
    if (!s) return;
    if (b.dataset.path) {
      const next = paths.find((p) => p.id === b.dataset.path);
      if (!next) return;
      const payment = b.dataset.pay === 'gems' ? 'gems' : 'gold';
      const price = activePath(s)
        ? payment === 'gold'
          ? rules.gold + (en ? ' gold' : ' or')
          : rules.gems + (en ? ' gems' : ' gemmes')
        : en
          ? 'Free'
          : 'Gratuit';
      if (
        confirm(
          (en ? 'Choose ' : 'Choisir ') +
            tr(next.name) +
            ' · ' +
            price +
            ' · ' +
            rules.hours +
            (en
              ? ' h before changing again?'
              : ' h avant de pouvoir changer ?'),
        )
      )
        rerender({ type: 'specialize', id: next.id, payment, now: Date.now() });
      return;
    }
    if (b.dataset.filter || b.dataset.click === 'clear-view') {
      if (!b.dataset.filter) part = '';
      filter = b.dataset.filter ?? 'all';
      selected = null;
      message = '';
      render();
      root.querySelector<HTMLElement>('.bag-panel')!.scrollTop = 0;
      return;
    }
    if (b.dataset.click === 'close-sheet') {
      selected = null;
      render();
      return;
    }
    if (b.dataset.item) {
      selected = b.dataset.item;
      message = '';
      render();

      return;
    }
    if (b.dataset.unfusion) {
      fusion.delete(b.dataset.unfusion);
      render();
      return;
    }
    if (b.dataset.stat) {
      rerender({ type: 'stat', key: b.dataset.stat as keyof Stats });
      return;
    }
    if (b.dataset.talent) {
      rerender({ type: 'talent', id: b.dataset.talent });
      return;
    }
    if (b.dataset.enchant !== undefined && selected) {
      rerender({
        type: 'enchant',
        id: selected,
        index: Number(b.dataset.enchant),
      });
      return;
    }
    const click = b.dataset.click;
    if (!click) return;
    if (click === 'back') {
      back();
      return;
    }
    if (click === 'inventory' || click === 'talents') {
      selected = null;
      tab = click;
      message = '';
      render();
      return;
    }
    if (click === 'best' || click === 'sellCommon') {
      if (
        click === 'sellCommon' &&
        !window.confirm(
          en
            ? 'Sell all unlocked, unequipped common items, including hidden ones?'
            : 'Vendre tous les objets communs libres non verrouillés, même ceux masqués par les filtres ?',
        )
      )
        return;
      rerender({ type: click });
      return;
    }
    if (click === 'fusion') {
      rerender({ type: 'fusion', ids: [...fusion] });
      return;
    }
    if (!selected) return;
    const item = s.progress.inventory.find((i) => i.id === selected);
    if (!item) return;
    if (click === 'addFusion') {
      const first = s.progress.inventory.find((i) => i.id === [...fusion][0]);
      if (first && first.rarity !== item.rarity) {
        message = 'La rareté doit être identique.';
        error = true;
      } else {
        fusion.add(item.id);
        selected = null;
        message = 'Objet ajouté à la fusion.';
        error = false;
      }
      render();
      return;
    }
    if (click === 'unequip') {
      rerender({ type: 'unequip', slot: item.slot as Slot });
      return;
    }
    if (
      click === 'sell' ||
      click === 'lock' ||
      click === 'equip' ||
      click === 'upgrade'
    ) {
      rerender({ type: click, id: item.id });
      return;
    }
  });
  return {
    open(next: Tab) {
      tab = next;
      selected = null;
      message = '';
      error = false;
      render();
    },
  };
}

function choices(s: GameState) {
  const p = activeProfile(s),
    current = activePath(s);
  const wait = Math.max(
    0,
    Math.ceil(((p.changeReadyAt ?? 0) - Date.now()) / 60000),
  );
  const msg = (fr: string, english: string) => (en ? english : fr);
  if (p.level < rules.level)
    return (
      '<p class="path-note">' +
      msg('Spécialisation au niveau ', 'Specialization at level ') +
      rules.level +
      '</p>'
    );
  const header =
    msg('Spécialisation', 'Specialization') +
    ' · ' +
    s.progress.gold +
    msg(' or', ' gold') +
    ' · ' +
    s.progress.journal.gems +
    msg(' gemmes', ' gems');
  const help = s.travel.run
    ? msg('Quitte le donjon pour choisir.', 'Leave the dungeon to choose.')
    : wait
      ? msg('Changement dans ', 'Switch in ') + wait + ' min'
      : msg(
          'Deux techniques en plus sur 6 et 7. Le nouvel ultime remplace le précédent.',
          'Two more abilities on 6 and 7. The new ultimate replaces your old one.',
        );
  return (
    '<section class="path-panel"><h2>' +
    header +
    '</h2><p>' +
    help +
    '</p><div class="paths">' +
    paths
      .filter((o) => o.hero === s.hero.characterId)
      .map((o) => {
        const choice = (pay: string, price: string, disabled: boolean) =>
          '<button data-path="' +
          o.id +
          '" data-pay="' +
          pay +
          '" ' +
          (disabled || s.travel.run ? 'disabled' : '') +
          '>' +
          price +
          '</button>';
        const buttons =
          current === o
            ? '<strong>' + msg('Voie active', 'Active path') + '</strong>'
            : !current
              ? choice(
                  'gold',
                  msg('Choisir gratuitement', 'Choose for free'),
                  false,
                )
              : choice(
                  'gold',
                  rules.gold + msg(' or', ' gold'),
                  s.progress.gold < rules.gold,
                ) +
                choice(
                  'gems',
                  rules.gems + msg(' gemmes', ' gems'),
                  s.progress.journal.gems < rules.gems,
                );
        return (
          '<article style="--path:' +
          o.color +
          '"><h3>◆ ' +
          o.name +
          '</h3><p>+' +
          o.bonus +
          ' ' +
          labels[o.stat] +
          ' · ' +
          msg('Passive', 'Passive') +
          ' · ' +
          o.passive.name +
          ' +' +
          o.passive.value +
          ' ' +
          title(o.passive.key) +
          '</p>' +
          [...o.skills, o.ultimate]
            .map(
              (k, i) =>
                '<div class="path-skill">' +
                skillIcon(k.effect, [5, 6, 4][i]) +
                '<div><b>' +
                (i === 2 ? msg('Ultime', 'Ultimate') : i + 6) +
                ' · ' +
                k.name +
                '</b><br>' +
                effectNames[k.effect] +
                ' · ' +
                k.cooldown +
                ' s · ' +
                (i === 2
                  ? '100 % rage'
                  : k.cost + ' ' + character(o.hero).resource) +
                '</div></div>',
            )
            .join('') +
          '<p>' +
          msg('Butin favorisé', 'Favored loot') +
          ' · ' +
          slots.find((k) => k.id === o.slot)!.name +
          ' · ' +
          title(favored(o)) +
          '</p>' +
          buttons +
          '</article>'
        );
      })
      .join('') +
    '</div></section>'
  );
}
