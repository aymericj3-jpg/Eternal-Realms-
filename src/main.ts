import { beasts } from './ui/beasts';
import { showGuild } from './ui/guild';
import { resources } from './ui/guildArt';
import { festival, riding, rules as guildRules } from './core/guild';
import { beaconAtlas } from './ui/beaconAtlas';
import { showArena } from './ui/arena';
import { activePath, loadout, rules } from './core/specializations';
import { effectNames } from './ui/skillIcon';
import './ui/paths.css';
import { landscape } from './ui/landscape';
import { danger } from './ui/danger';
import { density } from './ui/framing';
import { skillIcon, skillColor } from './ui/skillIcon';
import { icons, radar, bonuses } from './ui/hud';
import { digitSkill } from './ui/shortcuts';
import { Effects } from './ui/effects';
import { roll } from './core/roll';
import { Atlas, portrait } from './ui/atlas';
import { prefs, settings, sound, key, en } from './ui/settings';
import { tr, localize } from './ui/lang';
import { debugReward } from './core/debug';
import { journal } from './ui/journal';
import { drink, refresh, tracked, complete, people } from './core/quests';
import { interpolate } from './ui/motion';
import { cfg, travel, commands } from './core/adventure';
import { expedition } from './ui/expedition';
import { viewButtons, follow, townPoint, visibleAt } from './ui/view';
import { bossBar } from './ui/bossbar';
import Phaser from 'phaser';
import './style.css';
import './hud.css';
import './ui/clarity.css';
import './ui/realms.css';
import './ui/comfort.css';
import { comfort } from './ui/comfort';
import {
  characters,
  character,
  derived,
  type Character,
  type Skill,
} from './core/characters';
import {
  initial,
  nearest,
  step,
  monsterStats,
  switchCharacter,
  WIDTH,
  HEIGHT,
  canUse,
  type Event,
} from './core/world';
import type { GameState } from './core/GameStateProvider';
import { settle, type Summary, dayAt } from './core/camp';
import { petFor } from './core/campModel';
import { showCamp } from './ui/camp';
import { rank, eligible, rules as prestigeRules } from './core/prestigeModel';
import { backup, load, save as persist, exportSave } from './storage/save';
import { heroStats, xpToNext, perform } from './core/progression';
import { activeProfile, itemForSlot } from './core/progressionModel';
import { management } from './ui/management';

const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
let state: GameState | null = load(),
  selected = character(state?.hero.characterId ?? 'guerrier'),
  running = false,
  game: Phaser.Game | undefined,
  pending: number | undefined,
  joy = { x: 0, y: 0 };
function save(s: GameState) {
  el('storage-warning').hidden = persist(s);
}
let resumeAfterCamp = false;
function openCamp(summary?: Summary) {
  if (!state) return;
  const dialog = el<HTMLDialogElement>('camp');
  if (!dialog.open) resumeAfterCamp = running;
  if (dialog.open) dialog.close();
  running = false;
  pending = undefined;
  resetInput();
  showCamp(
    dialog,
    state,
    () => save(state!),
    () => {
      if (dialog.open) return;
      running = resumeAfterCamp;
      if (state) {
        updateHud(state);
        if (!el('selection').hidden) choose(selected);
      }
    },
    (next, reset) => {
      if (reset && !backup(state!)) return false;
      if (!persist(next)) return false;
      state = next;
      if (reset) drawSkills(next);
      return true;
    },
    summary,
  );
}
el('camp-open').onclick = () => openCamp();
el('guild').textContent = en ? 'Guild' : 'Guilde';
el('guild').onclick = () => {
  if (!state || state.travel.run) return;
  running = false;
  showGuild(
    state,
    () => save(state!),
    () => {
      state!.progress = { ...state!.progress };
      running = true;
      updateHud(state!);
      reconnect();
    },
  );
};
el('duels').textContent = en ? 'Arena' : 'Arène';
el('duels').onclick = () => {
  if (!state) return;
  running = false;
  showArena(
    state,
    () => save(state!),
    () => {
      running = true;
      updateHud(state!);
      reconnect();
    },
  );
};
const keys = new Set<string>();
let lastFeedback = 0,
  noticeCycle = -1,
  noticeHero = '';
function detailSkill(s: Skill, index: number) {
  return (
    '<div>' +
    skillIcon(s.effect, index) +
    '<strong>' +
    s.name +
    '</strong><small>' +
    effectNames[s.effect] +
    ' · ' +
    s.cooldown +
    ' s · ' +
    s.cost +
    (s.duration ? ' · ' + s.duration + ' s d’effet' : '') +
    '</small></div>'
  );
}
function choose(c: Character) {
  selected = c;
  el('detail').style.setProperty('--tone', c.color);
  el('detail').scrollTop = 0;
  for (const button of Array.from(
    el('roster').querySelectorAll<HTMLButtonElement>('button'),
  )) {
    const active = button.dataset.id === c.id;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  const level = state?.progress.heroes[c.id]?.level ?? 1;
  const st = derived(c, level);
  el('detail').innerHTML =
    '<div class="detail-head">' +
    portrait(c.id, c.color) +
    '<div><div class="details-sub">' +
    c.role +
    ' · ' +
    c.difficulty +
    '</div><h2>' +
    c.name +
    ' · Niv. ' +
    level +
    '</h2><small>' +
    c.allowedWeapons.join(', ') +
    ' · armure ' +
    c.allowedArmor.join(', ') +
    '</small></div></div>' +
    '<p>' +
    c.style +
    '<br><b>Faiblesse :</b> ' +
    c.weakness +
    '</p><div class="stats">' +
    Object.entries(st.stats)
      .map(
        ([k, v]) =>
          '<div class="stat"><b>' +
          v +
          '</b>' +
          (en
            ? k
            : k === 'agilite'
              ? 'agilité'
              : k === 'vitalite'
                ? 'vitalité'
                : k) +
          '</div>',
      )
      .join('') +
    '</div>' +
    '<p>PV ' +
    st.hp +
    ' · Attaque ' +
    st.attack.toFixed(1) +
    ' · Portée ' +
    c.range +
    ' · ' +
    c.resource +
    '</p><div class="skill-preview">' +
    c.skills.map(detailSkill).join('') +
    detailSkill(c.ultimate, 4) +
    '<div><strong>' +
    c.passive.name +
    '</strong><small>Passive · ' +
    c.passive.description +
    '</small></div></div><button class="primary" id="start">Jouer : ' +
    c.name +
    '</button>';
  localize(el('detail'));
  el('start').onclick = () => start(c);
}
for (const c of characters) {
  const b = document.createElement('button');
  b.className = 'character-card';
  b.dataset.id = c.id;
  b.style.setProperty('--tone', c.color);
  b.innerHTML =
    portrait(c.id, c.color) +
    '<span><strong>' +
    c.name +
    '</strong><small>' +
    c.role +
    '</small></span>';
  b.onclick = () => choose(c);
  el('roster').append(b);
}
localize(el('roster'));
localize(el('selection').querySelector('header')!);
localize(el('quick'));
if (en) {
  el('inventory-open').textContent = 'Inventory';
  el('shop').textContent = 'Shop';
  el('dismiss').textContent = 'Close';
}
el('aim').textContent = en ? 'Attack' : 'Attaque';
el('aim').title = en ? 'Target nearest enemy' : 'Viser le plus proche';
el('radar').title = en ? 'World' : 'Monde';
icons();
comfort();
let aimUntil = -1,
  aimId = -1,
  bonusMarkup = '';
const quick = el<HTMLDialogElement>('quick');
el('menu-open').onclick = () => {
  resetInput();
  pending = undefined;
  running = false;
  quick.showModal();
};
quick.addEventListener('cancel', () => {
  running = true;
});
quick.addEventListener(
  'click',
  (e) => {
    if ((e.target as HTMLElement).closest('#view')) return;
    if ((e.target as HTMLElement).closest('button')) {
      quick.close();
      running = true;
    }
  },
  true,
);
el('aim').onclick = () => {
  if (!state || !running) return;
  const target = nearest(state);
  if (!target) {
    el('skill-feedback').textContent = en ? 'No target' : 'Aucune cible';
    lastFeedback = Date.now();
    return;
  }
  aimId = target.id;
  aimUntil = state.time + 3;
};
el('shop').onclick = () => {
  if (!state || state.travel.run) return;
  if (state.travel.zone !== 5) {
    if (
      !confirm(
        en
          ? 'Travel to Port-Aube to shop?'
          : 'Rejoindre Port-Aube pour accéder à la boutique ?',
      )
    )
      return;
    travel(state, 5);
    save(state);
  }
  openJournal(0);
};
el('radar').onclick = () => openWorld();
viewButtons();

function hints() {
  document.body.classList.toggle('no-vfx', !prefs.visual);
  el('play').querySelector('.hint')!.textContent =
    (en ? 'Move' : 'Déplacement') +
    ' · ' +
    prefs.keys.slice(0, 4).join(' ').toUpperCase() +
    ' / ↕ ↔ · ' +
    (en ? 'Skills' : 'Compétences') +
    ' · ' +
    prefs.keys.slice(4).join(' ') +
    (en ? ' · Roll: Shift' : ' · Roulade : Maj');
}
hints();
el('prefs').onclick = () => settings(hints);
el('settings').onclick = () => {
  if (!state || !running) return;
  resetInput();
  pending = undefined;
  running = false;
  settings(
    () => {
      hints();
      if (state) {
        running = true;
        updateHud(state);
      }
    },
    (a) => {
      if (!state) return false;
      const ok = debugReward(state, a);
      if (ok) {
        save(state);
        updateHud(state);
      }
      return ok;
    },
  );
};
choose(selected);
el('resume').hidden = !state;
el('resume').onclick = () => {
  if (state) start(character(state.hero.characterId));
};
function start(c: Character) {
  if (state?.travel.run && c.id !== state.hero.characterId) {
    alert('Reprends ton donjon et quitte-le avant de changer de héros.');
    return;
  }
  if (!state) {
    state = initial(c.id, Date.now());
    travel(state, 0);
  } else if (state.hero.characterId !== c.id)
    state = switchCharacter(state, c.id);
  save(state);
  pending = undefined;
  keys.clear();
  joy = { x: 0, y: 0 };
  el('selection').hidden = true;
  el('management').hidden = true;
  el('play').hidden = false;
  running = true;
  el('hero-name').textContent = c.name + ' · Niv. ' + state.hero.level;
  drawSkills(state);
  if (!game)
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: 'game',
      width: WIDTH,
      height: HEIGHT,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: Arena,
      backgroundColor: '#31543b',
      pixelArt: true,
      render: { antialias: false, roundPixels: true },
    });
  else game.scale.refresh();
  updateHud(state);
}
function openWorld() {
  if (!state) return;
  running = false;
  pending = undefined;
  resetInput();
  el('play').hidden = true;
  el('expedition').hidden = false;
  expedition(el('expedition'), state, () => {
    el('expedition').hidden = true;
    el('play').hidden = false;
    running = true;
    game?.scale.refresh();
    save(state!);
    updateHud(state!);
  });
}
el('atlas').onclick = openWorld;
el('book').onclick = () => openJournal();
function openJournal(npc = -1) {
  if (!state) return;
  running = false;
  pending = undefined;
  resetInput();
  el('play').hidden = true;
  el('journal').hidden = false;
  journal(
    el('journal'),
    state,
    () => save(state!),
    () => {
      el('journal').hidden = true;
      el('play').hidden = false;
      running = true;
      game?.scale.refresh();
      updateHud(state!);
      save(state!);
    },
    openWorld,
    npc,
  );
}
el('potion').onclick = () => {
  if (state && drink(state)) {
    updateHud(state);
    save(state);
  }
};

el('auto').onclick = () => {
  if (state) {
    state.travel.auto = !state.travel.auto;
    updateHud(state);
    save(state);
  }
};
el('choose').onclick = () => {
  if (state) {
    save(state);
    choose(character(state.hero.characterId));
  }
  running = false;
  keys.clear();
  pending = undefined;
  el('play').hidden = true;
  el('selection').hidden = false;
  el('resume').hidden = !state;
};
el('export').onclick = () => {
  if (state) exportSave(state);
};
const manager = management(
  el('management'),
  () => state,
  (action) => {
    if (!state) return { ok: false, message: 'Aucune partie.' };
    const r = perform(state, action);
    state = r.state;
    if (r.ok && action.type === 'specialize') drawSkills(state);
    if (r.ok) save(state);
    return r;
  },
  () => {
    if (!state) return;
    el('management').hidden = true;
    el('play').hidden = false;
    running = true;
    game?.scale.refresh();
    updateHud(state);
  },
);
el('talents').onclick = () => manage('talents');
el('inventory-open').onclick = () => manage('inventory');
function manage(tab: 'inventory' | 'talents') {
  if (!state) return;
  running = false;
  pending = undefined;
  resetInput();
  el('play').hidden = true;
  el('management').hidden = false;
  manager.open(tab);
}
let rollRequested = false;
const dodge = el<HTMLButtonElement>('roll');
dodge.onpointerdown = (e) => {
  if (running && e.button === 0 && !dodge.disabled) {
    e.preventDefault();
    rollRequested = true;
  }
};
dodge.onclick = (e) => {
  if (running && e.detail === 0) rollRequested = true;
};
window.addEventListener('keydown', (e) => {
  if (!running) return;
  if (e.key === 'Shift' && !e.repeat) {
    rollRequested = true;
    return;
  }
  if (e.key === ' ' && e.target instanceof HTMLButtonElement) return;
  const k =
    /^Digit[67]$/.test(e.code) && !prefs.keys.includes(e.key.toLowerCase())
      ? e.code.slice(5)
      : (digitSkill(e.code, prefs.keys) ?? key(e.key));
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
    e.preventDefault();
  if (!/^[1-7]$/.test(k)) keys.add(k);
  if (/^[1-7]$/.test(k) && !e.repeat) pending = Number(k) - 1;
});
window.addEventListener('keyup', (e) => keys.delete(key(e.key)));
function resetInput() {
  aimUntil = -1;
  rollRequested = false;
  pointer = null;
  keys.clear();
  joy = { x: 0, y: 0 };
  el('stick').style.transform = '';
  if (state) save(state);
}
// Le libellé et le crédit utilisent la même durée, y compris au retour d’un onglet masqué.
function reconnect() {
  if (!state) return;
  const result = settle(state, Date.now());
  save(state);
  if (result) openCamp(result);
}
window.addEventListener('blur', () => {
  if (!document.hidden) resetInput();
});
window.addEventListener('pagehide', () => {
  if (!document.hidden) resetInput();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetInput();
  else if (!document.querySelector('#duel-room,#guild-room')) reconnect();
});
const joystick = el('joystick');
let pointer: number | null = null;
function moveStick(e: PointerEvent) {
  if (pointer !== e.pointerId) return;
  const r = joystick.getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2,
    limit = r.width * 0.32,
    n = Math.max(limit, Math.hypot(dx, dy));
  // Évite les déplacements involontaires quand le pouce revient au centre.
  joy = dx * dx + dy * dy < 25 ? { x: 0, y: 0 } : { x: dx / n, y: dy / n };
  el('stick').style.transform =
    'translate(' + joy.x * limit + 'px,' + joy.y * limit + 'px)';
}
joystick.onpointerdown = (e) => {
  if (pointer !== null) return;
  pointer = e.pointerId;
  joystick.setPointerCapture(pointer);
  moveStick(e);
};
joystick.onpointermove = moveStick;
function release(e: PointerEvent) {
  if (e.pointerId === pointer) {
    pointer = null;
    joy = { x: 0, y: 0 };
    el('stick').style.transform = '';
  }
}
joystick.onpointerup = release;
joystick.onpointercancel = release;
joystick.onlostpointercapture = release;
function writeText(node: HTMLElement, text: string) {
  text = tr(text);
  if (node.textContent !== text) node.textContent = text;
}
function meter(id: string, value: number, max: number, label: string) {
  const width = Math.max(0, Math.min(100, (value / max) * 100)) + '%';
  const bar = el(id + '-fill');
  if (bar.style.width !== width) bar.style.width = width;
  writeText(el(id + '-label'), label);
}
function updateHud(s: GameState) {
  const h = s.hero,
    c = character(h.characterId),
    st = heroStats(s);
  const left = Math.max(0, (h.rollReady ?? 0) - s.time);
  const stamina = h.stamina ?? 100;
  dodge.disabled =
    h.hp <= 0 ||
    left > 1e-8 ||
    stamina < roll.cost ||
    h.effects.some((e) => e.kind === 'stun');
  writeText(
    dodge,
    (left > 1e-8 ? left.toFixed(1) + ' s' : en ? 'Roll' : 'Roulade') +
      ' · ' +
      Math.floor(stamina),
  );
  dodge.style.setProperty('--energy', stamina + '%');
  writeText(
    el('camp-open'),
    s.progress.camp.day < dayAt(Date.now()) ? 'Camp •' : 'Camp',
  );
  const p = activeProfile(s),
    j = s.progress.journal,
    q = tracked(j);
  const wait = Math.ceil(j.readyAt - s.time);
  const potion = el<HTMLButtonElement>('potion');
  potion.disabled = wait > 0 || !j.potions || h.hp <= 0 || h.hp >= st.hp;
  writeText(
    el('dose'),
    wait > 0 ? 'Soin ' + wait + ' s' : 'Potion ×' + j.potions,
  );
  writeText(
    el('quest-name'),
    (en ? 'Quests' : 'Quêtes') + (q && complete(j, q) ? ' ✓' : ''),
  );
  writeText(el('level'), String(h.level));
  el('shop').toggleAttribute('disabled', !!s.travel.run);
  radar(s, el<HTMLCanvasElement>('map'));
  const buffs = bonuses(s);
  if (buffs !== bonusMarkup) {
    bonusMarkup = buffs;
    el('bonuses').innerHTML = buffs;
  }
  const t = s.travel,
    r = t.run;
  el('guild').toggleAttribute('disabled', !!r);
  el('choose').toggleAttribute('disabled', !!r);
  writeText(el('atlas'), r ? 'Groupe' : 'Monde');
  writeText(el('auto'), t.auto ? 'Auto ✓' : 'Auto');
  el('auto').setAttribute('aria-pressed', String(t.auto));
  const raid = r && cfg.dungeons[r.kind].raid;
  const boss = s.monsters.find((m) => m.boss !== undefined && m.hp > 0);
  writeText(
    el('location'),
    raid && r
      ? 'Raid · ' +
          (r.party.filter((a) => a.hp > 0).length + Number(h.hp > 0)) +
          '/' +
          (r.party.length + 1) +
          ' · ' +
          Math.floor(r.elapsed) +
          ' s'
      : (r
          ? 'Étage ' +
            r.floor +
            ' · ' +
            cfg.rooms[r.rooms[r.index]].name +
            ' · ' +
            Math.floor(r.elapsed) +
            ' s · ' +
            commands[r.command]
          : cfg.zones[t.zone].name +
            ((t.zone === prestigeRules.zone
              ? prestigeRules.hunt
              : cfg.zones[t.zone].threshold) && !boss
              ? ' · ' +
                t.hunt +
                '/' +
                (t.zone === prestigeRules.zone
                  ? prestigeRules.hunt
                  : cfg.zones[t.zone].threshold)
              : '') +
            (t.event
              ? ' · ' + t.event + ' ' + Math.ceil(t.delay) + ' s'
              : '')) +
          (boss
            ? ' · ' +
              cfg.bosses[boss.boss!].name +
              ' P' +
              cfg.phases.filter(
                (p) => boss.hp / monsterStats(boss).hp <= p.below,
              ).length
            : ''),
  );

  if (boss) {
    const live =
      raid && raid.length > 1
        ? s.monsters.filter((m) => m.boss !== undefined && m.hp > 0)
        : [boss];
    bossBar(
      live.map((m) => {
        const ratio = m.hp / monsterStats(m).hp;
        return {
          id: m.boss!,
          name: tr(cfg.bosses[m.boss!].name),
          ratio,
          phase: cfg.phases.filter((p) => ratio <= p.below).length,
        };
      }),
    );
  } else bossBar();
  el('location').classList.toggle(
    'long',
    !!r || !!t.event || !!boss || el('location').textContent!.length > 12,
  );
  const path = activePath(s);
  const ready = p.level >= rules.level && !path;
  el('talents').classList.toggle('path-ready', ready);
  if (ready && noticeHero !== c.id && !s.travel.run) {
    noticeHero = c.id;
    el('skill-feedback').textContent = en
      ? 'Choose a specialization in Talents'
      : 'Choisis ta spécialisation dans Talents';
    lastFeedback = Date.now() + 2800;
  }
  const cycle = s.progress.prestige.cycles;
  if (eligible(s) && noticeCycle !== cycle) {
    noticeCycle = cycle;
    el('skill-feedback').textContent = en
      ? 'Rebirth available in Camp'
      : 'Renaissance disponible au Camp';
    lastFeedback = Date.now() + 2800;
  }
  const title = rank(s);
  el('level').style.outline = cycle ? '2px solid ' + title.color : '';
  writeText(
    el('hero-name'),
    (path?.name ?? c.name) +
      (en ? ' · Lv. ' : ' · Niv. ') +
      p.level +
      (cycle ? ' · ' + (en ? title.en : title.name) : ''),
  );
  meter(
    'xp',
    p.xp,
    Math.max(1, xpToNext(p.level)),
    xpToNext(p.level)
      ? p.xp + ' / ' + xpToNext(p.level) + ' XP'
      : 'Niveau maximal',
  );
  writeText(el('gold-label'), String(s.progress.gold));
  writeText(el('gems'), String(j.gems));
  writeText(
    el('loot-notice'),
    festival(s)
      ? '✦ ' +
          festival(s)!.name +
          ' · ' +
          Math.ceil(guildRules.period - (s.time % guildRules.period)) +
          ' s'
      : s.progress.lastLoot
        ? 'Dernier butin : ' + s.progress.lastLoot
        : '',
  );
  meter('hp', h.hp, st.hp, 'PV ' + Math.ceil(h.hp) + ' / ' + st.hp);
  meter('resource', h.resource, 100, c.resource + ' ' + Math.floor(h.resource));
  meter('rage', h.rage, 100, 'Ultime ' + Math.floor(h.rage) + ' %');
  writeText(el('record'), 'Victoires ' + s.kills + ' · Morts ' + s.deaths);
  loadout(s).forEach((skill, i) => {
    const b = el<HTMLButtonElement>('skill-' + i);
    if (!b) return;
    const cd = h.skillCooldowns[i];
    const disabled =
      cd > 0 ||
      h.skillLock > 0 ||
      h.hp <= 0 ||
      (i === 4 ? h.rage < 100 : h.resource < skill.cost);
    if (b.disabled !== disabled) b.disabled = disabled;
    b.classList.toggle('cooling', cd > 0);
    b.classList.toggle('charged', i === 4 && !disabled);
    if (cd > 0)
      b.style.setProperty(
        '--ready',
        Math.max(0, 100 - (100 * cd) / skill.cooldown) + '%',
      );
    writeText(
      b.querySelector('span')!,
      cd > 0
        ? cd.toFixed(1) + ' s'
        : i === 4
          ? Math.floor(h.rage) + '%'
          : String(skill.cost),
    );
  });
}
class Arena extends Phaser.Scene {
  floor!: Phaser.GameObjects.Graphics;
  g!: Phaser.GameObjects.Graphics;
  float: Phaser.GameObjects.Text[] = [];
  cursor = 0;

  hudElapsed = 0;
  surface = -1;
  labels: Phaser.GameObjects.Text[] = [];

  ambience!: Effects;
  slowUntil = 0;
  art!: Atlas;
  preload() {
    this.load.spritesheet('depths', 'depths.png?v=097', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('guardians', 'guardians.png?v=096', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('actors', 'atlas.png?v=095', {
      frameWidth: 64,
      frameHeight: 64,
    });
  }
  create() {
    if (!this.textures.exists('beacon')) {
      const atlas = this.textures.addCanvas('beacon', beaconAtlas())!;
      for (let i = 0; i < (atlas.height / 64) * 16; i++)
        atlas.add(String(i), 0, (i % 16) * 64, Math.floor(i / 16) * 64, 64, 64);
    }
    beasts(this);
    this.art = new Atlas(this);
    this.ambience = new Effects(this);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!running || !state || state.travel.run || state.travel.zone !== 5)
        return;
      const point = townPoint(this.game.canvas, pointer.event);
      const i = people.findIndex(
        (_, i) =>
          Math.abs(point.x - (64 + i * 128)) < 59 &&
          point.y > 45 &&
          point.y < 145,
      );
      if (i >= 0) openJournal(i);
    });
    this.floor = this.add.graphics().setVisible(false);
    this.g = this.add.graphics();
    this.fpsLabel = document.createElement('span');
    this.fpsLabel.id = 'performance-meter';
    this.fpsLabel.hidden = true;
    el('play').append(this.fpsLabel);
    for (let i = 0; i < 48; i++)
      this.float.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'system-ui',
            resolution: 2,
            fontSize: '14px',
            fontStyle: 'bold',
            stroke: '#18201e',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setVisible(false)
          .setDepth(5),
      );
  }
  maxHpLevel = 0;
  low = false;
  slow = 0;
  resolution = 1;
  emit(e: Event) {
    sound(e.kind);
    if (
      (e.kind === 'damage' || e.kind === 'poison' || e.kind === 'burn') &&
      !visibleAt(e.x, e.y, 72)
    )
      return;
    this.ambience.emit(e, state!.time, this.low);
    if (!prefs.visual) return;
    if (e.kind === 'critical' && !this.low && prefs.impact) {
      this.slowUntil = performance.now() + 80;
      this.cameras.main.shake(80, 0.004);
    }

    if (this.low && (e.kind === 'damage' || e.kind === 'skill')) return;

    const t = this.float[this.cursor++ % this.float.length];
    this.tweens.killTweensOf(t);
    const color =
      e.kind === 'poison'
        ? '#beff62'
        : e.kind === 'burn'
          ? '#ff8b50'
          : e.kind === 'loot' || e.kind === 'level'
            ? '#f5cb79'
            : e.kind === 'heal'
              ? '#9df4a2'
              : e.kind === 'critical'
                ? '#ffe38b'
                : e.kind === 'dodge'
                  ? '#c5edff'
                  : e.kind === 'shield'
                    ? '#9ed0ff'
                    : e.kind === 'damage'
                      ? '#fff5dc'
                      : '#ecd5ac';
    t.setText(
      e.kind === 'critical'
        ? '✦ ' + e.text
        : e.kind === 'loot'
          ? tr(e.text)
          : e.text,
    )
      .setColor(color)
      .setPosition(e.x, e.y - 25)
      .setAlpha(1)
      .setVisible(true);
    this.tweens.add({
      targets: t,
      y: e.y - 48,
      alpha: 0,
      duration: 740,
      onComplete: () => t.setVisible(false),
    });
  }
  bar(x: number, y: number, hp: number, max: number, hero = false) {
    if (this.low || !hero) {
      this.g
        .fillStyle(0x172326)
        .fillRect(x - 18, y - 25, 36, 5)
        .fillStyle(hero ? 0x9be394 : 0xe98b76)
        .fillRect(x - 18, y - 25, 36 * Math.max(0, hp / max), 5);
      return;
    }
    this.g.fillStyle(0x172326).fillRoundedRect(x - 18, y - 25, 36, 5, 2);
    this.g
      .fillStyle(hero ? 0x9be394 : 0xe98b76)
      .fillRoundedRect(x - 18, y - 25, 36 * Math.max(0, hp / max), 5, 2);
  }
  fpsLabel!: HTMLSpanElement;
  forceFPS = new URLSearchParams(location.search).get('fps') === '1';
  frameCount = 0;
  sampledAt = 0;
  previous?: GameState;
  lastFrame?: GameState;
  maxHp = 0;
  profile?: GameState['progress'];
  accumulator = 0;
  update(_time: number, delta: number) {
    if (!running || !state || document.hidden) return;
    if (this.hudElapsed === 0) {
      refresh(state.progress.journal, Date.now());
      const fps = this.game.loop.actualFps;
      this.slow = Math.min(
        24,
        Math.max(0, this.slow + (fps < 42 ? 2 : fps > 55 ? -1 : 0)),
      );
      this.low =
        prefs.quality === 'low' ||
        (prefs.quality === 'auto' && this.slow >= (this.low ? 4 : 12));
      const nextDensity = density(prefs.quality, this.low);
      if (nextDensity !== this.resolution) {
        this.resolution = nextDensity;
        this.scale.setGameSize(WIDTH * nextDensity, HEIGHT * nextDensity);
        this.game.canvas.getContext('2d')!.imageSmoothingEnabled = false;
      }
    }
    const showFPS = this.forceFPS || prefs.fps;
    if (this.fpsLabel.hidden === showFPS) {
      this.fpsLabel.hidden = !showFPS;
      this.sampledAt = 0;
      this.fpsLabel.textContent = '… FPS';
    }
    if (showFPS) {
      const now = performance.now();
      if (!this.sampledAt || now - this.sampledAt > 2000) {
        this.sampledAt = now;
        this.frameCount = 0;
      }
      this.frameCount++;
      if (now - this.sampledAt >= 1000) {
        writeText(
          this.fpsLabel,
          Math.round((this.frameCount * 1000) / (now - this.sampledAt)) +
            ' FPS',
        );
        this.sampledAt = now;
        this.frameCount = 0;
      }
    }
    if (state !== this.lastFrame) {
      this.previous = undefined;
      this.accumulator = 0;
    }
    let dx =
      Number(keys.has('d') || keys.has('arrowright')) -
      Number(keys.has('a') || keys.has('q') || keys.has('arrowleft'));
    let dy =
      Number(keys.has('s') || keys.has('arrowdown')) -
      Number(keys.has('w') || keys.has('z') || keys.has('arrowup'));
    if (dx || dy || joy.x || joy.y || rollRequested) aimUntil = -1;
    const focus = aimUntil > state.time ? nearest(state) : undefined;
    if (focus && focus.id === aimId) {
      const x = focus.x - state.hero.x,
        y = focus.y - state.hero.y;
      if (Math.hypot(x, y) > character(state.hero.characterId).range * 0.92) {
        dx = x;
        dy = y;
      }
    } else aimUntil = -1;
    if (pending !== undefined && !canUse(state, pending)) {
      el('skill-feedback').textContent =
        'Compétence indisponible : approche la cible, attends la recharge ou récupère ta ressource.';
      lastFeedback = Date.now();
    }
    // Pas fixe indépendant du rafraîchissement de l’écran.
    this.accumulator +=
      Math.min(100, delta) * (performance.now() < this.slowUntil ? 0.32 : 1);
    const events: Event[] = [];
    while (this.accumulator >= 25) {
      const next: ReturnType<typeof step> = step(
        state,
        { x: dx || joy.x, y: dy || joy.y, skill: pending, roll: rollRequested },
        0.025,
      );
      this.previous = state;
      state = next.state;
      events.push(...next.events);
      pending = undefined;
      rollRequested = false;
      this.accumulator -= 25;
    }
    this.lastFrame = state;
    const prev = this.previous,
      alpha = this.accumulator / 25;
    if (
      this.profile !== state.progress ||
      this.maxHpLevel !== state.hero.level
    ) {
      this.maxHpLevel = state.hero.level;
      this.profile = state.progress;
      this.maxHp = heroStats(state).hp;
    }
    const h = interpolate(state.hero, prev?.hero, alpha),
      c = character(h.characterId),
      g = this.g;
    follow(this, h.x, h.y);
    g.clear();
    const t = state.travel,
      r = t.run;
    if (r?.result) {
      openWorld();
      return;
    }
    const zone = r ? 4 : t.zone;
    const room = r?.rooms[r.index] ?? 0;
    const surface = r ? cfg.zones.length + room : zone;
    if (surface !== this.surface) {
      this.surface = surface;
      this.ambience.enter(surface);
      if (zone === 5 && !this.labels.length)
        this.labels = people.map((p, i) =>
          this.add
            .text(64 + 128 * i, 121, tr(p.role), {
              fontSize: '12px',
              resolution: 2,
              fontFamily: 'system-ui',
              backgroundColor: '#152428',
              padding: { x: 4, y: 3 },
            })
            .setOrigin(0.5)
            .setDepth(3),
        );
      for (const label of this.labels) label.setVisible(zone === 5);

      const [base, tile, accent] = cfg.zones[zone].colors.map((c) =>
          parseInt(c.slice(1), 16),
        ),
        f = this.floor.clear();
      f.fillStyle(base).fillRect(0, 0, 640, 360);
      if (zone !== 5) landscape(f, zone, room, tile, accent);
      else {
        for (let i = 0; i < 20; i++)
          for (let j = 0; j < 12; j++) {
            const x = i * 32,
              y = j * 32,
              k = (i * 17 + j * 31) % 13;
            if (k < 6)
              f.fillStyle(tile, 0.6).fillRoundedRect(x + 1, y + 1, 30, 30, 3);
            if (k < 3)
              f.lineStyle(2, accent, 0.4)
                .lineBetween(x + 7, y + 16, x + 4, y + 11)
                .lineBetween(x + 7, y + 16, x + 11, y + 9);
            if (zone >= 4) {
              for (let b = 0; b < 4; b++)
                f.fillStyle(base, 0.55)
                  .fillRect(x, y + 8 * b, 32, 1)
                  .fillRect(x + 8 * (b % 2), y + b * 8, 1, 8)
                  .fillRect(x + 16 + 8 * (b % 2), y + b * 8, 1, 8);
            } else if (k === 6 || k === 9) {
              f.fillStyle(accent, 0.55)
                .fillRect(x + 10, y + 6, 3, 3)
                .fillRect(x + 14, y + 11, 4, 2)
                .fillRect(x + 3, y + 10, 2, 2);
            }
          }
        // Chemin de pierres usées, calculé une fois par zone.
        for (let b = 0; b < 80; b++) {
          const x = b * 8,
            y = 176 + Math.round(Math.sin(b / 11) * 25);
          f.fillStyle(accent, 0.11).fillRect(x, y - 20, 8, 42);
          f.fillStyle(tile, 0.75).fillRect(x, y + ((b * 13) % 27) - 15, 7, 5);
        }

        // Place centrale et mosaïque en étoile.
        f.fillStyle(0x222033, 0.55).fillCircle(320, 180, 51);
        f.fillStyle(0x277073, 0.7).fillCircle(320, 180, 46);
        f.lineStyle(2, 0xecc88c, 0.8)
          .strokeCircle(320, 180, 47)
          .strokeCircle(320, 180, 36);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4,
            x = Math.cos(a),
            y = Math.sin(a);
          f.fillStyle(0xd2fff0, 0.65).fillTriangle(
            320,
            180,
            320 + x * 34,
            180 + y * 34,
            320 + x * 12 - y * 6,
            180 + y * 12 + x * 6,
          );
          f.fillStyle(0x6aeee4, 0.55).fillTriangle(
            320,
            180,
            320 + x * 34,
            180 + y * 34,
            320 + x * 12 + y * 6,
            180 + y * 12 - x * 6,
          );
          f.fillStyle(0xf6d289).fillRect(319 + x * 41, 179 + y * 41, 3, 3);
        }
        f.fillStyle(0xffdf98).fillCircle(320, 180, 6);
        for (let i = 0; i < 5; i++) {
          const x = 64 + i * 128;
          f.fillStyle(0x241d2c, 0.45).fillEllipse(x, 91, 94, 15);
          f.fillStyle(0x733744).fillRect(x - 18, 83, 36, 32);
          f.fillStyle(0xffcc79, 0.7)
            .fillRect(x - 16, 84, 1, 30)
            .fillRect(x + 15, 84, 1, 30);
        }
      }
      // Murs du donjon, placés hors de la zone où l'on peut marcher.
      if (zone === 4) {
        const wall = (x: number, y: number, w: number, h: number) => {
          f.fillStyle(0x17131f).fillRect(x, y, w, h);
          for (let by = 0; by < h; by += 8)
            for (let bx = by % 16 ? -8 : 0; bx < w; bx += 16) {
              const left = Math.max(0, bx),
                width = Math.min(w, bx + 15) - left;
              if (width > 0)
                f.fillStyle(0x514a5e).fillRect(
                  x + left,
                  y + by,
                  width,
                  Math.min(7, h - by),
                );
            }
        };
        wall(0, 0, 640, 30);
        wall(0, 30, 14, 330);
        wall(626, 30, 14, 330);
        wall(14, 346, 612, 14);
        f.fillStyle(0x8a7f99).fillRect(14, 30, 612, 3);
        // Porte en bois au centre du mur nord.
        f.fillStyle(0xb08a4c).fillRect(296, 2, 48, 31);
        f.fillStyle(0x4a2e1d).fillRect(300, 6, 40, 27);
        f.fillStyle(0x2a1a12).fillRect(319, 6, 2, 27);
        f.fillStyle(0xf0c56a).fillRect(312, 19, 4, 4).fillRect(324, 19, 4, 4);
      }
      // Une texture réutilisée pour toutes les zones, sans retracer les tuiles à chaque image.
      const first = !this.textures.exists('terrain');
      f.generateTexture('terrain', WIDTH, HEIGHT);
      if (first) this.add.image(0, 0, 'terrain').setOrigin(0).setDepth(-1);
    }
    this.art.begin(zone, state.time, this.low || !prefs.visual);
    let budget = 5;
    for (const e of events) {
      if (
        r &&
        r.party.length > 3 &&
        (e.kind === 'damage' || e.kind === 'skill') &&
        !e.text.startsWith('−') &&
        budget-- <= 0
      )
        continue;
      this.emit(e);
    }
    this.ambience.draw(zone, state.time, h.x, h.y, this.low);
    for (const w of t.warnings) danger(g, w, prefs.visual);
    if (t.chest)
      g.fillStyle(0x66371c)
        .fillRect(t.chest.x - 12, t.chest.y - 8, 24, 16)
        .lineStyle(3, 0xffcf54)
        .strokeRect(t.chest.x - 12, t.chest.y - 8, 24, 16);
    resources(g, state);
    const compact = !!r && r.party.length > 3;
    for (let i = 0; r && i < r.party.length; i++) {
      const a = interpolate(r.party[i], prev?.travel.run?.party[i], alpha);
      this.art.actor(
        i + 1,
        a.id,
        a,
        state.time,
        a.skill,
        a.gear[0]?.type,
        -1,
        -1,
        compact ? 0.82 : 1,
        compact,
      );
      if (a.hp > 0) {
        const color =
          a.role === 'Tank'
            ? 0x79cfff
            : a.role === 'Soutien'
              ? 0x76eea2
              : 0xffb779;
        if (compact) {
          if (visibleAt(a.x, a.y))
            g.fillStyle(color).fillRect(
              a.x - 5,
              a.y - 13,
              (10 * a.hp) / a.max,
              2,
            );
          continue;
        }
        g.lineStyle(2, color).strokeCircle(a.x, a.y, 17);
        this.bar(a.x, a.y, a.hp, a.max, true);
      }
    }
    if (focus && aimUntil > state.time)
      g.lineStyle(2, 0xffcf53).strokeCircle(focus.x, focus.y, 21);
    for (let i = 0; i < state.monsters.length; i++) {
      const current = state.monsters[i],
        prior = prev?.monsters[i];
      if (current.hp <= 0) {
        this.art.actor(
          i + (r?.party.length ?? 3) + 1,
          current.type,
          current,
          state.time,
          0,
          '',
          current.boss,
        );
        continue;
      }
      const m = interpolate(
        current,
        prior?.id === current.id && prior.type === current.type
          ? prior
          : undefined,
        alpha,
      );
      const md = monsterStats(m);
      const phase =
        m.boss === undefined
          ? -1
          : m.hp / md.hp <= cfg.phases[2].below
            ? 2
            : m.hp / md.hp <= cfg.phases[1].below
              ? 1
              : 0;
      this.art.actor(
        i + (r?.party.length ?? 3) + 1,
        m.type,
        m,
        state.time,
        m.boss !== undefined ? (m.blast ?? 0) : 0,
        '',
        m.boss,
        phase,
      );
      if (!visibleAt(m.x, m.y)) continue;
      if (m.effects.length) {
        g.lineStyle(
          2,
          m.effects.some((e) => e.kind === 'freeze')
            ? 0x9aeafa
            : m.effects.some((e) => e.kind === 'burn')
              ? 0xf9aa61
              : 0xb8a2df,
          0.9,
        ).strokeCircle(m.x, m.y, 17);
      }
      if (m.boss !== undefined)
        g.lineStyle(3, 0xffb746).strokeCircle(m.x, m.y, 21);
      this.bar(m.x, m.y - (m.boss === undefined ? 0 : 8), m.hp, md.hp);
    }
    if (h.trap) {
      g.lineStyle(2, 0xe5c27e, 0.85)
        .strokeCircle(h.trap.x, h.trap.y, 12)
        .strokeRect(h.trap.x - 6, h.trap.y - 6, 12, 12);
    }
    if (compact && h.hp > 0) {
      g.lineStyle(3, 0x211831)
        .strokeCircle(h.x, h.y, 20)
        .lineStyle(1.5, 0xffe177)
        .strokeCircle(h.x, h.y, 20);
      g.fillStyle(0x171323)
        .fillTriangle(h.x - 7, h.y - 43, h.x + 7, h.y - 43, h.x, h.y - 33)
        .fillStyle(0xffe086)
        .fillTriangle(h.x - 5, h.y - 42, h.x + 5, h.y - 42, h.x, h.y - 35);
    }
    const weapon = itemForSlot(state, 'weapon');
    this.art.actor(
      0,
      c.id,
      h,
      state.time,
      h.skillLock,
      weapon?.type ?? c.allowedWeapons[0],
      -1,
      -1,
      h.stealth > 0 ? 0.4 : 1,
      false,
      state,
    );
    if (h.hp <= 0) this.art.end();
    if (h.hp > 0) {
      const path = activePath(state);
      if (path) {
        // Insigne de voie à côté du héros, toujours lisible en mode économique.
        const x = h.x - 18,
          y = h.y - 16;
        g.fillStyle(0x141328).fillCircle(x, y, 6);
        g.fillStyle(parseInt(path.color.slice(1), 16))
          .fillTriangle(x - 4, y, x, y - 5, x + 4, y)
          .fillTriangle(x - 4, y, x, y + 5, x + 4, y);
        g.fillStyle(0xffffff).fillRect(x - 1, y - 2, 2, 2);
      }
      if (h.effects.length)
        g.lineStyle(
          2,
          h.effects.some((e) => e.kind === 'freeze')
            ? 0x9aeafa
            : h.effects.some((e) => e.kind === 'burn')
              ? 0xf9aa61
              : 0xb8a2df,
          0.9,
        ).strokeCircle(h.x, h.y, 16);
      if (h.shield > 0)
        g.lineStyle(2, 0x9cd6ff, 0.7).strokeCircle(h.x, h.y, 20);
      if (h.summon > 0 || c.id === 'chasseur')
        g.fillStyle(parseInt(c.color.slice(1), 16), 0.9).fillCircle(
          h.x - 23,
          h.y + 9,
          6,
        );
      const pet = petFor(state);
      if (pet)
        this.art.pet(pet.id, h.x + 23, h.y + 12 + Math.sin(state.time * 4) * 2);
      this.art.end();
      // Le liseré doré distingue le joueur des alliés et suit la hauteur de la selle.
      const y = h.y - (riding(state) ? 41 : 33);
      const ratio = Math.min(1, h.hp / Math.max(1, this.maxHp));
      g.fillStyle(0x161222)
        .fillRect(h.x - 20, y, 40, 7)
        .fillStyle(0xffda8b)
        .fillRect(h.x - 19, y + 1, 38, 5)
        .fillStyle(0x39223b)
        .fillRect(h.x - 18, y + 2, 36, 3)
        .fillStyle(ratio < 0.3 ? 0xff725e : 0x50e7bb)
        .fillRect(h.x - 18, y + 2, Math.ceil(36 * ratio), 3)
        .fillStyle(0x181524)
        .fillRect(h.x - 1, y + 2, 1, 3);
    }

    this.hudElapsed += delta;
    if (this.hudElapsed > (this.low ? 160 : 100)) {
      this.hudElapsed = 0;
      updateHud(state);
      if (Date.now() - lastFeedback > 2400)
        el('skill-feedback').textContent = '';
    }
  }
}

reconnect();
window.setInterval(() => {
  if (state && !document.hidden) save(state);
}, 30000);

function drawSkills(s: GameState) {
  el('skillbar').replaceChildren();
  loadout(s).forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'skill-button' + (i === 4 ? ' ultimate' : '');
    b.id = 'skill-' + i;
    b.style.setProperty('--rune', skillColor(s.effect));

    b.setAttribute('aria-label', tr(s.name));
    b.title = tr(s.name + ' · ' + effectNames[s.effect]);
    b.innerHTML =
      '<b>' + skillIcon(s.effect, i) + tr(s.name) + '</b><span></span>';
    // pointerdown répond même si un autre doigt tient le joystick.
    b.onpointerdown = (e) => {
      if (running && !b.disabled && e.button === 0) pending = i;
    };
    // Activation au clavier (Entrée / Espace) : aucun pointeur, detail vaut 0.
    b.onclick = (e) => {
      if (e.detail === 0) pending = i;
    };
    el('skillbar').append(b);
  });
}
