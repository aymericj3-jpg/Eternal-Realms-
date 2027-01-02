import { en } from './settings';

// Masques indépendants du texte actualisé en cours de partie.
const marks: Record<string, string> = {
  atlas: 'M12 2L22 12 12 22 2 12Z M16 8L10 10 8 16 14 14Z',
  'camp-open': 'M3 20L15 3M21 20L9 3M3 20H21M9 20L12 14 15 20',
  guild: 'M5 22V3H20L16 8 20 14H5 M9 8H12',
  duels: 'M3 3L7 4 20 19M21 3L17 4 4 19M14 20L20 14M4 14L10 20',
  settings: 'M3 6H21M3 12H21M3 18H21M8 4V8M15 10V14M10 16V20',
  choose: 'M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7 M4 21V18Q12 9 20 18V21Z',
  export: 'M12 3V15L7 10M12 15L17 10M4 15V21H20V15',
  dismiss: 'M4 12H20M12 4L20 12 12 20',
};
export function comfort() {
  const get = (id: string) => document.getElementById(id)!;
  for (const [id, d] of Object.entries(marks)) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      d +
      '"/></svg>';
    get(id).style.setProperty(
      '--mark',
      'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")',
    );
  }
  const key = 'realms.focus',
    toggle = get('focus-mode'),
    restore = get('expand-actions');
  const apply = (on: boolean) => {
    get('play').classList.toggle('focused', on);
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent =
      (on ? '✓ ' : '') + (en ? 'Compact HUD' : 'Mode compact');
    restore.hidden = !on;
  };
  restore.textContent = en ? 'Show all' : 'Afficher';
  const change = (on: boolean) => {
    apply(on);
    try {
      localStorage.setItem(key, String(on));
    } catch {
      /* Reste valable pour la session. */
    }
  };
  toggle.onclick = () => change(!get('play').classList.contains('focused'));
  restore.onclick = () => change(false);
  try {
    apply(localStorage.getItem(key) === 'true');
  } catch {
    apply(false);
  }
}
