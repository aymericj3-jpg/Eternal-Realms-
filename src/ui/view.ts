import type Phaser from 'phaser';
import { WIDTH, HEIGHT } from '../core/world';
import { center, framing, worldPoint, inFrame } from './framing';
import { en } from './settings';

const KEY = 'realms.zoom';
let requested = 1;
try {
  const saved = Number(localStorage.getItem(KEY));
  if (saved > 0 && saved <= 2) requested = saved;
} catch {
  /* La caméra fonctionne sans stockage. */
}
let frame = framing(WIDTH, HEIGHT, requested);
let midX = WIDTH / 2,
  midY = HEIGHT / 2;

// Les coordonnées du monde restent en 640 × 360, quelle que soit la résolution.
export function follow(scene: Phaser.Scene, x: number, y: number) {
  const { zoomX, zoomY } = frame;
  midX = center(x, WIDTH, zoomX);
  midY = center(y, HEIGHT, zoomY);
  const camera = scene.cameras.main;
  const sx = zoomX * (scene.scale.width / WIDTH),
    sy = zoomY * (scene.scale.height / HEIGHT);
  if (camera.zoomX !== sx || camera.zoomY !== sy) camera.setZoom(sx, sy);
  camera.centerOn(midX, midY);
}

// En ville, le doigt doit viser le PNJ visible même après un changement de format.
export function townPoint(
  canvas: HTMLCanvasElement,
  event: MouseEvent | TouchEvent,
) {
  const point = 'changedTouches' in event ? event.changedTouches[0] : event;
  const rect = canvas.getBoundingClientRect();
  return {
    x: worldPoint(
      point.clientX - rect.left,
      rect.width,
      WIDTH,
      frame.zoomX,
      midX,
    ),
    y: worldPoint(
      point.clientY - rect.top,
      rect.height,
      HEIGHT,
      frame.zoomY,
      midY,
    ),
  };
}

export function viewButtons() {
  const get = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const game = get('game'),
    plus = get('zoom-in'),
    minus = get('zoom-out'),
    reset = get('zoom-reset'),
    full = get('fullscreen');
  const refresh = () => {
    const w = game.clientWidth,
      h = game.clientHeight;
    if (!w || !h) return;
    frame = framing(w, h, requested);
    reset.textContent = 'Zoom ' + Math.round(frame.factor * 100) + ' %';
    minus.disabled = frame.factor <= frame.min;
    plus.disabled = frame.factor >= 2;
  };
  new ResizeObserver(refresh).observe(game);
  const change = (value: number) => {
    requested = Math.min(2, Math.max(frame.min, value));
    refresh();
    try {
      localStorage.setItem(KEY, String(requested));
    } catch {
      /* Réglage temporaire. */
    }
  };
  plus.onclick = () => change(frame.factor * 1.25);
  minus.onclick = () => change(frame.factor * 0.8);
  reset.onclick = () => change(1);
  plus.ariaLabel = en ? 'Zoom in' : 'Zoom avant';
  minus.ariaLabel = en ? 'Zoom out' : 'Zoom arrière';
  reset.title = en ? 'Reset zoom' : 'Réinitialiser le zoom';
  full.hidden = !document.fullscreenEnabled;
  const label = () => {
    full.ariaLabel = document.fullscreenElement
      ? en
        ? 'Exit fullscreen'
        : 'Quitter le plein écran'
      : en
        ? 'Fullscreen'
        : 'Plein écran';
  };
  label();
  document.addEventListener('fullscreenchange', label);
  full.onclick = () => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    void request.catch(() => {
      full.textContent = '!';
    });
  };
}

export function visibleAt(x: number, y: number, margin = 48) {
  return inFrame(x, y, midX, midY, frame.zoomX, frame.zoomY, margin);
}
