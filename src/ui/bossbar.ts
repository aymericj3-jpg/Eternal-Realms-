import './bossbar.css';

type Gauge = { name: string; ratio: number; phase: number };
let root: HTMLDivElement | undefined;
let shown = '';
const bars: HTMLDivElement[] = [];

// Trois jauges réutilisables pour les combats simultanés.
export function bossBar(name = '', ratio = 0, phase = 1, group?: Gauge[]) {
  const play = document.getElementById('play');
  if (!play) return;
  if (!root) {
    root = document.createElement('div');
    root.id = 'bossbar';
    for (let i = 0; i < 3; i++) {
      const bar = document.createElement('div');
      bar.innerHTML = '<b></b><div><span></span></div>';
      bars.push(bar);
      root.append(bar);
    }
    play.append(root);
  }
  const entries = group ?? (name ? [{ name, ratio, phase }] : []);
  root.hidden = !entries.length;
  const key = entries.map((e) => e.name).join('/');
  if (!key) {
    shown = '';
    return;
  }
  if (key !== shown) {
    shown = key;
    root.classList.toggle('trio', entries.length > 1);
    root.classList.remove('enter');
    void root.offsetWidth;
    root.classList.add('enter');
  }
  bars.forEach((bar, i) => {
    const e = entries[i];
    bar.hidden = !e;
    if (!e) return;
    const title = bar.querySelector('b')!;
    const text = e.name + (entries.length > 1 ? ' · P' : ' · Phase ') + e.phase;
    if (title.textContent !== text) title.textContent = text;
    bar.querySelector('span')!.style.width =
      Math.max(0, Math.min(1, e.ratio)) * 100 + '%';
  });
}
