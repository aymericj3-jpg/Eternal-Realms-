// Plein écran et zoom : la caméra suit le héros sans déformer l'image.
import type Phaser from 'phaser';
import { WIDTH, HEIGHT } from '../core/world';

const KEY = 'realms.zoom';
let factor: number | null = null;
try {
  const saved = Number(localStorage.getItem(KEY));
  if (saved >= 0.25 && saved <= 2) factor = saved;
} catch {
  /* Stockage indisponible : zoom par défaut. */
}

const limits = (w: number, h: number) => {
  const cover = Math.max(w / WIDTH, h / HEIGHT);
  return { cover, min: Math.min(w / WIDTH, h / HEIGHT) / cover, max: 2 };
};
const current = (w: number, h: number) => {
  const l = limits(w, h);
  return Math.min(l.max, Math.max(l.min, factor ?? (w >= h ? 1 : 0.75)));
};
const axis = (target: number, view: number, size: number) =>
  view >= size
    ? size / 2
    : Math.min(size - view / 2, Math.max(view / 2, target));

export function follow(scene: Phaser.Scene, x: number, y: number) {
  const { width, height } = scene.scale;
  if (!width || !height) return;
  const zoom = limits(width, height).cover * current(width, height);
  scene.cameras.main
    .setZoom(zoom)
    .centerOn(
      axis(x, width / zoom, WIDTH),
      axis(y, height / zoom, HEIGHT),
    );
}

export function viewButtons() {
  const get = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const change = (step: number) => {
    const game = get('game');
    const w = game.clientWidth,
      h = game.clientHeight;
    if (!w || !h) return;
    const l = limits(w, h);
    factor = Math.min(l.max, Math.max(l.min, current(w, h) * step));
    try {
      localStorage.setItem(KEY, String(factor));
    } catch {
      /* Le zoom reste actif pour cette partie. */
    }
  };
  get('zoom-in').onclick = () => change(1.25);
  get('zoom-out').onclick = () => change(0.8);
  const full = get('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    void request.catch(() => {});
  };
}
