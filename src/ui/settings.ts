import type { Cheat } from '../core/debug';
const storage = 'realms.preferences.1';
const defaults = {
  visual: true,
  fps: false,
  impact: true,
  quality: 'auto',
  music: 0,
  effects: 25,
  lang: 'fr',
  keys: ['z', 'q', 's', 'd', '1', '2', '3', '4', '5'],
};
export let prefs = defaults;
try {
  const data = JSON.parse(localStorage.getItem(storage) ?? 'null');
  if (
    data &&
    Array.isArray(data.keys) &&
    data.keys.length === 9 &&
    data.keys.every((k: unknown) => typeof k === 'string') &&
    [data.music, data.effects].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100,
    )
  )
    prefs = { ...defaults, ...data };
} catch {
  /* Le jeu reste accessible en navigation privée. */
}
export const en = prefs.lang === 'en';
document.documentElement.lang = en ? 'en' : 'fr';
const theme = new Audio();
theme.loop = true;
theme.preload = 'none';
let context: AudioContext | undefined,
  last = 0;
function sync() {
  theme.volume = prefs.music / 100;
  if (!prefs.music || document.hidden) theme.pause();
  else {
    if (!theme.src) theme.src = new URL('theme.mp3', document.baseURI).href;
    if (theme.paused) void theme.play().catch(() => {});
  }
}
document.addEventListener('visibilitychange', sync);
document.addEventListener('click', () => {
  sync();
  if (prefs.effects && window.AudioContext) {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    sound('click');
  }
});
export function sound(kind: string) {
  if (!context || !prefs.effects || document.hidden) return;
  const now = context.currentTime;
  if (now < last && kind !== 'roar') return;
  last = now + 0.09;
  const o = context.createOscillator(),
    gain = context.createGain();
  const roar = kind === 'roar';
  if (roar) o.type = 'sawtooth';
  const high = ['loot', 'heal', 'level'].includes(kind);
  o.frequency.value = high
    ? 520
    : kind === 'click'
      ? 390
      : kind === 'skill'
        ? 320
        : 130;
  o.frequency.exponentialRampToValueAtTime(
    high ? 880 : roar ? 32 : 65,
    now + (roar ? 0.48 : 0.11),
  );
  gain.gain.value = prefs.effects * 0.0016;
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (roar ? 0.49 : 0.14));
  o.connect(gain).connect(context.destination);
  o.start();
  o.stop(now + (roar ? 0.5 : 0.15));
}
export function key(k: string) {
  const i = prefs.keys.indexOf(k.toLowerCase());
  if (i >= 0) return defaults.keys[i];
  return defaults.keys.includes(k.toLowerCase()) ? '' : k.toLowerCase();
}
export function settings(
  close: () => void,
  debug?: (action: Cheat) => boolean,
) {
  const d = document.createElement('dialog');
  d.className = 'preferences';
  document.body.append(d);
  const label = (fr: string, english: string) => (en ? english : fr);
  d.innerHTML =
    '<h2>Options</h2><form><label>Langue / Language<select name="lang"><option value="fr">Français</option><option value="en">English (beta)</option></select></label><label>' +
    label('Qualité', 'Quality') +
    '<select name="quality"><option value="auto">Auto</option><option value="low">' +
    label('Basse', 'Low') +
    '</option><option value="medium">' +
    label('Moyenne', 'Medium') +
    '</option><option value="high">' +
    label('Haute', 'High') +
    '</option></select></label><label>' +
    label('Musique', 'Music') +
    '<input type="range" name="music"></label><label>' +
    label('Effets sonores', 'Sound effects') +
    '<input type="range" name="effects"></label><fieldset><legend>' +
    label('Touches · déplacement et compétences', 'Movement and skill keys') +
    '</legend></fieldset><output role="status"></output><button class="primary">' +
    label('Enregistrer', 'Save') +
    '</button> <button type="button">' +
    label('Annuler', 'Cancel') +
    '</button></form>';
  const form = d.querySelector('form')!,
    out = d.querySelector('output')!;
  const control = (name: string) =>
    form.elements.namedItem(name) as HTMLInputElement;
  for (const name of ['music', 'effects', 'quality', 'lang'] as const)
    control(name).value = String(prefs[name]);
  for (const name of ['visual', 'impact', 'fps'] as const) {
    const l = document.createElement('label'),
      box = document.createElement('input');
    l.textContent =
      name === 'fps'
        ? label('Afficher les FPS', 'Show FPS')
        : name === 'visual'
          ? label('Effets visuels et météo', 'Visual effects and weather')
          : label('Secousses, flashs, ralenti', 'Shake, flashes, slow motion');
    box.type = 'checkbox';
    box.name = name;
    box.checked = prefs[name];
    l.append(box);
    form.querySelector('fieldset')!.before(l);
  }
  const inputs = prefs.keys.map((k, i) => {
    const l = document.createElement('label'),
      input = document.createElement('input');
    l.textContent = ['↑', '←', '↓', '→', '1', '2', '3', '4', '5'][i];
    input.value = k;
    input.maxLength = 1;
    input.required = true;
    l.append(input);
    form.querySelector('fieldset')!.append(l);
    return input;
  });
  d.querySelector<HTMLButtonElement>('button[type=button]')!.onclick = () =>
    d.close();
  if (debug && new URLSearchParams(location.search).get('debug') === '1') {
    const p = document.createElement('p');
    p.textContent = label(
      'Debug · modifie la sauvegarde',
      'Debug · changes your save',
    );
    form.before(p);
    for (const a of ['gold', 'level', 'loot'] as const) {
      const b = document.createElement('button');
      b.textContent = {
        gold: label('+1000 or', '+1000 gold'),
        level: label('+1 niveau', '+1 level'),
        loot: label('+1 objet', '+1 item'),
      }[a];
      b.onclick = () => {
        out.value = debug(a)
          ? '✓ ' + b.textContent
          : label('Limite atteinte', 'Limit reached');
      };
      p.append(b);
    }
  }
  d.onclose = () => {
    d.remove();
    close();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const keys = inputs.map((i) => i.value.trim().toLowerCase());
    if (keys.includes('') || new Set(keys).size !== 9) {
      out.value = label(
        'Choisis neuf touches différentes',
        'Choose nine different keys',
      );
      return;
    }
    const next = {
      visual: control('visual').checked,
      fps: control('fps').checked,
      impact: control('impact').checked,
      keys,
      lang: control('lang').value,
      quality: control('quality').value,
      music: +control('music').value,
      effects: +control('effects').value,
    };
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      out.value = label('Stockage indisponible', 'Storage unavailable');
      return;
    }
    const reload = next.lang !== prefs.lang;
    prefs = next;
    sync();
    d.close();
    if (reload) location.reload();
  };
  d.showModal();
}
