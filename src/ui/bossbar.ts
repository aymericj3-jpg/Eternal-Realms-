// Grande barre de vie affichée tant qu'un boss est en vie.
import './bossbar.css';

let root: HTMLDivElement | null = null;
let shown = '';

export function bossBar(name = '', ratio = 0, phase = 1) {
  const play = document.getElementById('play');
  if (!play) return;
  if (!root) {
    root = document.createElement('div');
    root.id = 'bossbar';
    root.innerHTML = '<b></b><div><span></span></div>';
    play.append(root);
  }
  root.hidden = !name;
  if (!name) {
    shown = '';
    return;
  }
  if (shown !== name) {
    // Relance l'animation d'entrée pour un nouveau boss.
    shown = name;
    root.classList.remove('enter');
    void root.offsetWidth;
    root.classList.add('enter');
  }
  root.querySelector('b')!.textContent = name + ' · Phase ' + phase;
  root.querySelector('span')!.style.width =
    Math.max(0, Math.min(1, ratio)) * 100 + '%';
}
