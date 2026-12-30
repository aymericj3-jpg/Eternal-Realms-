import { prefs, settings, sound, key, en } from './ui/settings';
import { tr, localize } from './ui/lang';
import { debugReward } from './core/debug';
import { journal } from './ui/journal';
import { drink, refresh, tracked, complete, people } from './core/quests';
import { interpolate } from './ui/motion';
import { cfg, travel, commands } from './core/adventure';
import { expedition } from './ui/expedition';
import Phaser from 'phaser';
import './style.css';
import {
  characters,
  character,
  derived,
  type Character,
  type Skill,
} from './core/characters';
import {
  initial,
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
import { load, save as persist, exportSave } from './storage/save';
import { heroStats, xpToNext, perform } from './core/progression';
import { activeProfile, itemForSlot } from './core/progressionModel';
import { rarity } from './core/equipment';
import { management } from './ui/management';

const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const icons: Record<string, string> = {
  guerrier: '⚔',
  chevalier: '🛡',
  berserker: '🪓',
  paladin: '✦',
  archer: '➶',
  chasseur: '⌖',
  arbaletrier: '➹',
  mage: '✧',
  pyromancien: '♨',
  cryomancien: '❄',
  invocateur: '☉',
  pretre: '✚',
  assassin: '†',
  moine: '✊',
  necromancien: '☠',
};
const effectNames: Record<string, string> = {
  hit: 'Dégâts',
  area: 'Zone',
  heal: 'Soin',
  shield: 'Bouclier',
  dash: 'Charge',
  stun: 'Étourdissement',
  taunt: 'Provocation',
  buff: 'Bonus',
  drain: 'Drain',
  freeze: 'Gel',
  retreat: 'Repli',
  poison: 'Poison',
  summon: 'Invocation',
  stealth: 'Furtivité',
  burn: 'Brûlure',
  trap: 'Piège',
};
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
    summary,
  );
}
el('camp-open').onclick = () => openCamp();
const keys = new Set<string>();
let lastFeedback = 0;
function portrait(c: Character) {
  return (
    '<span class="portrait" style="--accent:' +
    c.color +
    '">' +
    icons[c.id] +
    '</span>'
  );
}
function detailSkill(s: Skill) {
  return (
    '<div><strong>' +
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
    portrait(c) +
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
      .map(([k, v]) => '<div class="stat"><b>' + v + '</b>' + k + '</div>')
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
    detailSkill(c.ultimate) +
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
  b.innerHTML =
    portrait(c) +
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
localize(el('play').querySelector('header')!);
function hints() {
  el('play').querySelector('.hint')!.textContent =
    (en ? 'Move' : 'Déplacement') +
    ' · ' +
    prefs.keys.slice(0, 4).join(' ').toUpperCase() +
    ' / ↕ ↔ · ' +
    (en ? 'Skills' : 'Compétences') +
    ' · ' +
    prefs.keys.slice(4).join(' ');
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
  el('skillbar').replaceChildren();
  [...c.skills, c.ultimate].forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'skill-button' + (i === 4 ? ' ultimate' : '');
    b.id = 'skill-' + i;
    b.title = tr(s.name + ' · ' + effectNames[s.effect]);
    b.innerHTML = '<b>' + tr(s.name) + '</b><span></span>';
    b.onclick = () => {
      pending = i;
    };
    el('skillbar').append(b);
  });
  if (!game)
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: 'game',
      width: WIDTH,
      height: HEIGHT,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: Arena,
      backgroundColor: '#31543b',
      render: { antialias: true },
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
el('inventory-open').onclick = () => {
  if (!state) return;
  running = false;
  pending = undefined;
  resetInput();
  el('play').hidden = true;
  el('management').hidden = false;
  manager.open('inventory');
};
window.addEventListener('keydown', (e) => {
  if (!running) return;
  const k = key(e.key);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k))
    e.preventDefault();
  keys.add(k);
  if (/^[1-5]$/.test(k) && !e.repeat) pending = Number(k) - 1;
});
window.addEventListener('keyup', (e) => keys.delete(key(e.key)));
function resetInput() {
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
  else reconnect();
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
  joy = { x: dx / n, y: dy / n };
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
  writeText(potion, wait > 0 ? 'Soin ' + wait + ' s' : 'Potion ×' + j.potions);
  writeText(
    el('book'),
    (s.travel.zone === 5 && !s.travel.run ? 'Ville / Journal' : 'Journal') +
      (q && complete(j, q) ? ' ✓' : ''),
  );

  const t = s.travel,
    r = t.run;
  el('choose').toggleAttribute('disabled', !!r);
  writeText(el('atlas'), r ? 'Groupe' : 'Monde');
  writeText(el('auto'), t.auto ? 'Auto ✓' : 'Auto');
  el('auto').setAttribute('aria-pressed', String(t.auto));
  const boss = s.monsters.find((m) => m.boss !== undefined && m.hp > 0);
  writeText(
    el('location'),
    (r
      ? 'Étage ' +
        r.floor +
        ' · ' +
        cfg.rooms[r.rooms[r.index]].name +
        ' · ' +
        Math.floor(r.elapsed) +
        ' s · ' +
        commands[r.command]
      : cfg.zones[t.zone].name +
        (t.event ? ' · ' + t.event + ' ' + Math.ceil(t.delay) + ' s' : '')) +
      (boss
        ? ' · ' +
          cfg.bosses[boss.boss!].name +
          ' P' +
          cfg.phases.filter((p) => boss.hp / monsterStats(boss).hp <= p.below)
            .length
        : ''),
  );

  writeText(el('hero-name'), c.name + ' · Niv. ' + p.level);
  meter(
    'xp',
    p.xp,
    Math.max(1, xpToNext(p.level)),
    xpToNext(p.level)
      ? p.xp + ' / ' + xpToNext(p.level) + ' XP'
      : 'Niveau maximal',
  );
  writeText(
    el('gold-label'),
    s.progress.gold + ' or · ' + s.progress.inventory.length + ' objets',
  );
  writeText(
    el('loot-notice'),
    s.progress.lastLoot ? 'Dernier butin : ' + s.progress.lastLoot : '',
  );
  meter('hp', h.hp, st.hp, 'PV ' + Math.ceil(h.hp) + ' / ' + st.hp);
  meter('resource', h.resource, 100, c.resource + ' ' + Math.floor(h.resource));
  meter('rage', h.rage, 100, 'Ultime ' + Math.floor(h.rage) + ' %');
  writeText(el('record'), 'Victoires ' + s.kills + ' · Morts ' + s.deaths);
  [...c.skills, c.ultimate].forEach((skill, i) => {
    const b = el<HTMLButtonElement>('skill-' + i);
    if (!b) return;
    const cd = h.skillCooldowns[i];
    const disabled =
      cd > 0 ||
      h.skillLock > 0 ||
      h.hp <= 0 ||
      (i === 4 ? h.rage < 100 : h.resource < skill.cost);
    if (b.disabled !== disabled) b.disabled = disabled;
    writeText(
      b.querySelector('span')!,
      cd > 0
        ? cd.toFixed(1) + ' s'
        : i === 4
          ? 'Rage 100 %'
          : skill.cost + ' ' + c.resource,
    );
  });
}
class Arena extends Phaser.Scene {
  floor!: Phaser.GameObjects.Graphics;
  g!: Phaser.GameObjects.Graphics;
  float: Phaser.GameObjects.Text[] = [];
  cursor = 0;
  fx: Phaser.GameObjects.Graphics[] = [];
  fxCursor = 0;

  hudElapsed = 0;
  surface = -1;
  labels: Phaser.GameObjects.Text[] = [];

  create() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!running || !state || state.travel.run || state.travel.zone !== 5)
        return;
      const i = people.findIndex(
        (_, i) =>
          Math.abs(pointer.x - (64 + i * 128)) < 59 &&
          pointer.y > 45 &&
          pointer.y < 145,
      );
      if (i >= 0) openJournal(i);
    });
    this.floor = this.add.graphics().setVisible(false);
    this.g = this.add.graphics();
    if (new URLSearchParams(location.search).get('fps') === '1') {
      this.fpsLabel = this.add
        .text(320, 335, '', {
          fontFamily: 'monospace',
          fontSize: '14px',
          backgroundColor: '#101720',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(10);
    }
    for (let i = 0; i < 48; i++)
      this.float.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'system-ui',
            fontSize: '14px',
            fontStyle: 'bold',
            stroke: '#18201e',
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setVisible(false)
          .setDepth(5),
      );
    for (let i = 0; i < 12; i++)
      this.fx.push(this.add.graphics().setDepth(2).setVisible(false));
  }
  maxHpLevel = 0;
  low = false;
  slow = 0;
  emit(e: Event) {
    sound(e.kind);
    if (this.low && (e.kind === 'damage' || e.kind === 'skill')) return;

    const t = this.float[this.cursor++ % this.float.length];
    this.tweens.killTweensOf(t);
    const color =
      e.kind === 'loot' || e.kind === 'level'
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
    t.setText(e.kind === 'critical' ? '✦ ' + e.text : e.text)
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
    if (e.kind === 'skill' && prefs.quality !== 'medium') {
      const fx = this.fx[this.fxCursor++ % this.fx.length];
      this.tweens.killTweensOf(fx);
      fx.clear()
        .lineStyle(2, 0xf5dfaa, 0.7)
        .strokeCircle(e.x, e.y, Math.min(e.range ?? 50, 120))
        .setAlpha(1)
        .setVisible(true);
      this.tweens.add({
        targets: fx,
        alpha: 0,
        duration: 380,
        onComplete: () => fx.setVisible(false),
      });
    }
  }
  bar(x: number, y: number, hp: number, max: number, hero = false) {
    if (this.low) {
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
  fpsLabel?: Phaser.GameObjects.Text;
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
        (prefs.quality === 'auto' && this.slow >= 12);
    }
    if (this.fpsLabel) {
      const now = performance.now();
      if (!this.sampledAt || now - this.sampledAt > 2000) {
        this.sampledAt = now;
        this.frameCount = 0;
      }
      this.frameCount++;
      if (now - this.sampledAt >= 1000) {
        this.fpsLabel.setText(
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
    const dx =
      Number(keys.has('d') || keys.has('arrowright')) -
      Number(keys.has('a') || keys.has('q') || keys.has('arrowleft'));
    const dy =
      Number(keys.has('s') || keys.has('arrowdown')) -
      Number(keys.has('w') || keys.has('z') || keys.has('arrowup'));
    if (pending !== undefined && !canUse(state, pending)) {
      el('skill-feedback').textContent =
        'Compétence indisponible : approche la cible, attends la recharge ou récupère ta ressource.';
      lastFeedback = Date.now();
    }
    // Pas fixe indépendant du rafraîchissement de l’écran.
    this.accumulator += Math.min(100, delta);
    const events: Event[] = [];
    while (this.accumulator >= 25) {
      const next: ReturnType<typeof step> = step(
        state,
        { x: dx || joy.x, y: dy || joy.y, skill: pending },
        0.025,
      );
      this.previous = state;
      state = next.state;
      events.push(...next.events);
      pending = undefined;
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
    g.clear();
    const t = state.travel,
      r = t.run;
    if (r?.result) {
      openWorld();
      return;
    }
    const zone = r ? 4 : t.zone;
    if (zone !== this.surface) {
      this.surface = zone;
      if (zone === 5 && !this.labels.length)
        this.labels = people.map((p, i) =>
          this.add
            .text(64 + 128 * i, 121, tr(p.role), {
              fontSize: '12px',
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
          if (zone === 1 && k < 4)
            f.fillStyle(0x102e2a, 0.7).fillTriangle(
              x,
              y + 24,
              x + 15,
              y - 14,
              x + 30,
              y + 24,
            );
          if (zone === 5 && j === 1 && i % 4 === 1)
            f.fillStyle(0x392d29)
              .fillRect(x, y, 66, 48)
              .fillStyle(0xab5740)
              .fillTriangle(x - 6, y + 4, x + 33, y - 24, x + 72, y + 4)
              .fillStyle(accent)
              .fillRect(x + 22, y + 17, 18, 31);
        }
      f.lineStyle(2, accent, 0.35)
        .strokeCircle(320, 180, 69)
        .strokeCircle(320, 180, 75);
      if (zone === 5) f.fillStyle(0x74f4d0, 0.4).fillCircle(320, 180, 55);
      if (zone === 5)
        people.forEach((_, i) => {
          const x = 64 + 128 * i;
          f.fillStyle([0xdeb574, 0xde785a, 0x93d584, 0x8bc4e7, 0xba96ed][i])
            .fillRoundedRect(x - 9, 88, 18, 21, 5)
            .fillStyle(0xf1c795)
            .fillCircle(x, 85, 7);
        });
      // Une texture réutilisée pour toutes les zones, sans retracer les tuiles à chaque image.
      const first = !this.textures.exists('terrain');
      f.generateTexture('terrain', WIDTH, HEIGHT);
      if (first) this.add.image(0, 0, 'terrain').setOrigin(0).setDepth(-1);
    }
    if (!this.low)
      g.fillStyle(
        0x0b102b,
        0.26 * (1 - Math.cos(state.time / 45)) * 0.5,
      ).fillRect(0, 0, 640, 360);
    for (const w of t.warnings)
      g.fillStyle(0xff3030, 0.22)
        .fillCircle(w.x, w.y, w.radius)
        .lineStyle(3, 0xff7668)
        .strokeCircle(w.x, w.y, w.radius)
        .strokeCircle(w.x, w.y, w.radius * Math.min(1, w.time / 1.45));
    if (t.chest)
      g.fillStyle(0x66371c)
        .fillRect(t.chest.x - 12, t.chest.y - 8, 24, 16)
        .lineStyle(3, 0xffcf54)
        .strokeRect(t.chest.x - 12, t.chest.y - 8, 24, 16);
    for (let i = 0; r && i < r.party.length; i++) {
      const a = interpolate(r.party[i], prev?.travel.run?.party[i], alpha);
      if (a.hp > 0) {
        const color =
          a.role === 'Tank'
            ? 0x79cfff
            : a.role === 'Soutien'
              ? 0x76eea2
              : 0xffb779;
        g.fillStyle(color)
          .fillRoundedRect(a.x - 8, a.y - 7, 16, 20, 4)
          .fillStyle(0xffd0a6)
          .fillCircle(a.x, a.y - 10, 7);
        g.lineStyle(2, color).strokeCircle(a.x, a.y, 17);
        this.bar(a.x, a.y, a.hp, a.max, true);
      }
    }
    g.fillStyle(0x091721, 0.75).fillRoundedRect(533, 292, 104, 64, 5);
    for (const a of [...state.monsters, ...(r?.party ?? []), h])
      if (a.hp > 0)
        g.fillStyle(
          a === h ? 0xffffff : 'mode' in a ? 0xff7762 : 0x84f5b2,
        ).fillCircle(536 + a.x * 0.15, 295 + a.y * 0.16, a === h ? 3 : 2);

    const mission = tracked(state.progress.journal);
    if (
      mission &&
      !complete(state.progress.journal, mission) &&
      (mission.zone === -1 || mission.zone === (r ? -2 : zone))
    ) {
      if (zone === 5)
        g.lineStyle(2, 0xffcf53).strokeCircle(
          536 + (64 + 128 * mission.npc) * 0.15,
          302,
          5,
        );
      else
        for (const m of state.monsters)
          if (
            m.hp > 0 &&
            (mission.goal === m.type ||
              mission.goal === 'kill' ||
              mission.zone === -2)
          )
            g.lineStyle(1, 0xffcf53).strokeCircle(
              536 + m.x * 0.15,
              295 + m.y * 0.16,
              4,
            );
    }
    for (let i = 0; i < state.monsters.length; i++) {
      const current = state.monsters[i],
        prior = prev?.monsters[i];
      if (current.hp <= 0) continue;
      const m = interpolate(
        current,
        prior?.id === current.id && prior.type === current.type
          ? prior
          : undefined,
        alpha,
      );
      const md = monsterStats(m),
        col = parseInt(md.color.slice(1), 16);
      if (!this.low && prefs.quality !== 'medium')
        g.fillStyle(0x101b19, 0.4).fillEllipse(m.x, m.y + 11, 31, 10);
      g.fillStyle(col);
      if (this.low) g.fillRect(m.x - 11, m.y - 10, 22, 22);
      else if (m.type === 'slime')
        g.fillRoundedRect(m.x - 15, m.y - 9, 30, 22, 10);
      else if (m.type === 'wisp') g.fillCircle(m.x, m.y, 10);
      else if (m.type === 'golem')
        g.fillRoundedRect(m.x - 15, m.y - 15, 30, 30, 5);
      else g.fillRoundedRect(m.x - 10, m.y - 13, 20, 26, 6);
      g.fillStyle(0x25312e)
        .fillCircle(m.x - 5, m.y - 3, 2)
        .fillCircle(m.x + 5, m.y - 3, 2);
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
      this.bar(m.x, m.y, m.hp, md.hp);
    }
    if (h.trap) {
      g.lineStyle(2, 0xe5c27e, 0.85)
        .strokeCircle(h.trap.x, h.trap.y, 12)
        .strokeRect(h.trap.x - 6, h.trap.y - 6, 12, 12);
    }
    if (h.hp > 0) {
      const colorOf = (
        slot: import('./core/progressionModel').Slot,
        fallback: number,
      ) => {
        const item = itemForSlot(state!, slot);
        return item
          ? Phaser.Display.Color.HexStringToColor(rarity(item.rarity).color)
              .color
          : fallback;
      };
      const original = parseInt(c.color.slice(1), 16);
      const col = colorOf('chest', original);
      const equippedWeapon = itemForSlot(state, 'weapon'),
        weaponType = equippedWeapon?.type ?? c.allowedWeapons[0];
      g.fillStyle(0x121c20, 0.45).fillEllipse(h.x, h.y + 12, 29, 9);
      g.fillStyle(col, h.stealth > 0 ? 0.4 : 1).fillRoundedRect(
        h.x - 9,
        h.y - 9,
        18,
        23,
        5,
      );
      g.fillStyle(0xe4c6a2, h.stealth > 0 ? 0.4 : 1).fillCircle(
        h.x,
        h.y - 10,
        7,
      );
      if (itemForSlot(state, 'head'))
        g.fillStyle(colorOf('head', col)).fillRoundedRect(
          h.x - 7,
          h.y - 16,
          14,
          7,
          3,
        );
      if (itemForSlot(state, 'legs'))
        g.fillStyle(colorOf('legs', col)).fillRect(h.x - 7, h.y + 5, 14, 7);
      if (itemForSlot(state, 'feet'))
        g.fillStyle(colorOf('feet', col))
          .fillRect(h.x - 9, h.y + 12, 7, 4)
          .fillRect(h.x + 2, h.y + 12, 7, 4);
      if (itemForSlot(state, 'hands'))
        g.fillStyle(colorOf('hands', col))
          .fillCircle(h.x - 11, h.y + 3, 4)
          .fillCircle(h.x + 11, h.y + 3, 4);
      if (itemForSlot(state, 'amulet'))
        g.fillStyle(colorOf('amulet', col)).fillCircle(h.x, h.y - 1, 3);
      if (itemForSlot(state, 'ring'))
        g.lineStyle(2, colorOf('ring', col), 1).strokeCircle(
          h.x + 11,
          h.y + 3,
          4,
        );
      g.lineStyle(equippedWeapon ? 4 : 3, colorOf('weapon', 0xe6e1d4), 0.9);
      if (weaponType === 'arc' || weaponType === 'arbalète')
        g.strokeCircle(h.x + 13, h.y, 8);
      else if (weaponType === 'grimoire') g.strokeRect(h.x + 9, h.y - 6, 9, 13);
      else if (weaponType === 'gants de combat')
        g.strokeCircle(h.x + 14, h.y, 4).strokeCircle(h.x - 14, h.y, 4);
      else if (weaponType === 'hache')
        g.lineBetween(h.x + 11, h.y + 9, h.x + 18, h.y - 14).strokeRect(
          h.x + 13,
          h.y - 16,
          10,
          7,
        );
      else if (weaponType === 'dagues')
        g.lineBetween(h.x + 11, h.y + 7, h.x + 17, h.y - 6).lineBetween(
          h.x - 11,
          h.y + 7,
          h.x - 17,
          h.y - 6,
        );
      else g.lineBetween(h.x + 11, h.y + 9, h.x + 18, h.y - 14);
      if (c.allowedArmor[0] === 'lourde' || c.id === 'guerrier')
        g.fillStyle(0x667c93).fillRoundedRect(h.x - 17, h.y - 5, 10, 15, 3);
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
        g.fillStyle(col, 0.9).fillCircle(h.x - 23, h.y + 9, 6);
      const pet = petFor(state);
      if (pet) {
        const x = h.x + 23,
          y = h.y + 14 + Math.sin(state.time * 4) * 2,
          color = parseInt(pet.color.slice(1), 16);
        g.fillStyle(0x102027, 0.35).fillEllipse(x, h.y + 22, 16, 6);
        g.fillStyle(color)
          .fillCircle(x, y, 7)
          .fillTriangle(x - 6, y - 2, x - 6, y - 11, x, y - 5)
          .fillTriangle(x + 6, y - 2, x + 6, y - 11, x, y - 5);
        g.fillStyle(0x15222e)
          .fillCircle(x - 3, y - 1, 1.3)
          .fillCircle(x + 3, y - 1, 1.3);
      }
      this.bar(h.x, h.y, h.hp, this.maxHp, true);
    }
    for (const e of events) this.emit(e);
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
