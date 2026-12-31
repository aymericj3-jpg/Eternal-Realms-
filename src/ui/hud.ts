import type { GameState } from '../core/GameStateProvider';
import { outdoors, rules, site, festival } from '../core/guild';
import { tracked, complete } from '../core/quests';
import { en } from './settings';

// Pictogrammes originaux dessinés sur une grille de 24 unités.
const paths: Record<string, string> = {
  shop: 'M3 10L6 4H18L21 10V12L18 14L15 12L12 14L9 12L6 14L3 12ZM5 14V21H19V14M10 21V16H14V21',
  'inventory-open':
    'M8 6V3H16V6M4 20V9L7 6H17L20 9V20ZM4 11H20M10 11V14H14V11M8 17H16',
  talents:
    'M12 21V10L8 6L12 2L16 6L12 10M12 17L4 11M12 17L20 11M2 9H6V13H2ZM18 9H22V13H18Z',
  book: 'M4 4H18V17H7L5 19L7 21H20M4 4V19M8 8H14M8 12H12M17 11L20 9L22 11V19L20 17L17 19Z',
  'menu-open': 'M3 6H21M3 12H21M3 18H21M7 4V8M16 10V14M10 16V20',
  aim: 'M4 20L10 14M5 10L14 19M9 12L17 3L22 2L21 7L12 16M5 3L9 7M16 16L21 21M20 13L13 20M3 5L7 9',
  potion: 'M9 3H15V6H9ZM10 6V10L5 15V19L8 22H16L19 19V15L14 10V6M6 15H18',
};
export function icons() {
  for (const [id, path] of Object.entries(paths)) {
    const b = document.getElementById(id)!;
    b.insertAdjacentHTML(
      'afterbegin',
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="' +
        path +
        '"/></svg>',
    );
  }
}
export function radar(s: GameState, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!,
    t = s.travel,
    q = tracked(s.progress.journal);
  const active =
    q &&
    !complete(s.progress.journal, q) &&
    (q.zone === -1 || q.zone === (t.run ? -2 : t.zone));
  ctx.clearRect(0, 0, 120, 120);
  const point = (x: number, y: number, color: string, size: number) => {
    const u = 60 + (x - 320) * 0.147,
      v = 60 + (y - 180) * 0.147;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(u, v, size, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const m of s.monsters)
    if (m.hp > 0) {
      if (
        active &&
        (q.goal === m.type ||
          q.goal === 'guardian' + m.boss ||
          q.goal === 'kill' ||
          q.zone === -2)
      )
        point(m.x, m.y, '#ffda67', 8);
      point(
        m.x,
        m.y,
        m.boss !== undefined ? '#ed91ff' : '#ff7164',
        m.boss !== undefined ? 6 : 4,
      );
    }
  if (t.zone === 5 && !t.run)
    for (let i = 0; i < 5; i++)
      point(64 + i * 128, 90, active && q.npc === i ? '#ffcd42' : '#a3dac8', 4);
  if (outdoors(s)) {
    rules.jobs.forEach((j, i) => {
      if (s.progress.guild.ready[i] <= s.time) point(j.x, j.y, j.color, 3);
    });
    if (festival(s)) {
      const p = site(s);
      point(p.x, p.y, '#ffde60', 6);
    }
  }
  if (t.chest) point(t.chest.x, t.chest.y, '#ffcd42', 6);
  if (t.run)
    for (const a of t.run.party)
      if (a.hp > 0)
        point(a.x, a.y, '#46ffb7', t.run.party.length > 3 ? 1.5 : 4);
  point(s.hero.x, s.hero.y, '#122434', 8);
  point(s.hero.x, s.hero.y, 'white', 5);
}
export function bonuses(s: GameState) {
  const h = s.hero;
  return [
    [h.shield > 0, '⬡', en ? 'Shield' : 'Bouclier'],
    [h.buffTime > 0, '↑', en ? 'Power' : 'Puissance'],
    [h.stealth > 0, '◐', en ? 'Stealth' : 'Furtivité'],
    [h.summon > 0, '✦', en ? 'Summon' : 'Invocation'],
  ]
    .filter((v) => v[0])
    .map(
      (v) =>
        '<span title="' +
        v[2] +
        '" aria-label="' +
        v[2] +
        '">' +
        v[1] +
        '</span>',
    )
    .join('');
}
