import { riding } from '../core/guild';
import { activePath } from '../core/specializations';
import { itemForSlot } from '../core/progressionModel';
import { Outfit } from './outfit';
import type { GameState } from '../core/GameStateProvider';
import { visibleAt } from './view';
import { rolling, roll } from '../core/roll';
import type Phaser from 'phaser';
import { characters } from '../core/characters';
import regional from '../data/regional.json';
import monsters from '../data/monsters.json';
import { Pose } from './pose';
import type { Actor } from '../core/GameStateProvider';
import { sound, prefs } from './settings';
const rows = new Map([...characters, ...monsters].map((c, i) => [c.id, i]));
regional.forEach((m, i) => rows.set(m.id, i < 3 ? 38 + i : 48 + i));
export function portrait(id: string, color: string, state?: GameState) {
  let layers = '';
  if (state) {
    color = activePath(state)?.color ?? color;
    const outfit = new Outfit();
    outfit.compose(
      state,
      itemForSlot(state, 'weapon')?.type ??
        characters.find((c) => c.id === id)?.allowedWeapons[0] ??
        '',
    );
    for (let i = 0; i < outfit.count; i++) {
      const l = outfit.layers[i];
      layers +=
        (l.frame >= 656
          ? '<i class="mythic-layer" style="background-position:'
          : '<i style="background-position:') +
        ((l.frame % 16) * 100) / 15 +
        '% ' +
        (l.frame >= 656 ? 100 : (Math.floor(l.frame / 16) * 100) / 31) +
        '%;transform:translate(' +
        (l.x * 100) / 64 +
        '%,' +
        (l.y * 100) / 64 +
        '%) rotate(' +
        l.angle +
        'deg) scaleX(' +
        (l.mirror ? -1 : 1) +
        ')"></i>';
    }
  }
  const row = rows.get(id) ?? 0;
  return (
    '<span class="portrait" style="--accent:' +
    color +
    ';background-position:0 ' +
    (row * 100) / 31 +
    '%">' +
    layers +
    '</span>'
  );
}
export class Atlas {
  private outfit = new Outfit();
  private pool: Phaser.GameObjects.Image[] = [];
  private poses: Pose[] = [];
  private simple = false;
  private used = 0;
  private zone = -1;
  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < 128; i++)
      this.pool.push(scene.add.image(0, 0, 'actors', 0).setVisible(false));
    for (let i = 0; i < 64; i++) this.poses.push(new Pose());
  }
  begin(zone: number, time: number, low: boolean) {
    this.simple = low;
    this.used = 0;
    if (zone !== this.zone) {
      for (const p of this.poses) p.id = '';
      this.zone = zone;
    }
    if (zone >= 6) return;
    const tick = low ? 0 : Math.floor(time * 4);
    const base = (25 + zone) * 16;
    for (let i = 0; i < 12; i++) {
      const x = 27 + i * 53;
      if (zone === 0 || zone === 1 || zone === 5)
        this.draw(base + 12 + ((tick + i) % 2), x, 350, 1.7);
      if (zone === 5) continue;
      if (zone === 4 || zone === 2) {
        if (i % 3 === 0) this.draw(base + 8 + ((tick + i) % 4), x, 25, 1.6);
      } else this.draw(base + ((tick + i) % 4), x, 13 + (i % 3) * 5, 1.8);
      if (zone < 2)
        this.draw(base + 4 + ((tick + i) % 4), x, ((i * 101) % 240) + 58, 1.25);
    }
    if (zone === 5)
      for (let i = 0; i < 5; i++) {
        const x = 64 + 128 * i;
        this.draw(base + i, x, 51, 2.85);
        this.draw([4, 2, 8, 11, 1][i] * 16 + (tick % 2), x, 95, 1.6);
        this.draw(base + 8 + ((tick + i) % 4), x + 46, 87, 1.35);
      }
  }
  private draw(
    frame: number,
    x: number,
    y: number,
    scale: number,
    flip = false,
    alpha = 1,
    angle = 0,
  ) {
    if (!visibleAt(x, y)) return;
    const img = this.pool[this.used];
    if (!img) return;
    this.used++;
    const sheet =
      frame >= 240 && frame < 336
        ? 'beasts'
        : frame >= 768
          ? 'beacon'
          : frame >= 560
            ? 'depths'
            : frame >= 512
              ? 'guardians'
              : 'actors';
    if (sheet === 'beasts') frame -= 240;
    else if (frame >= 768) frame -= 768;
    else if (frame >= 560) frame -= 560;
    else if (frame >= 512) frame -= 512;
    if (img.texture.key !== sheet) img.setTexture(sheet, frame);
    else if (Number(img.frame.name) !== frame) img.setFrame(frame);
    img
      .setPosition(Math.round(x * 2) / 2, Math.round(y * 2) / 2)
      .setScale(scale / 2)
      .setFlipX(flip)
      .setAlpha(alpha)
      .setAngle(angle)
      .setVisible(true);
  }
  actor(
    index: number,
    id: string,
    a: Actor,
    time: number,
    skill: number,
    weapon = '',
    boss = -1,
    phase = -1,
    alpha = 1,
    compact = false,
    state?: GameState,
  ) {
    const p = this.poses[index];
    if (!p) return;
    const prev = p.roar;
    const f = p.sample(id, a, time, skill, phase);
    if (f < 0) return;
    const row =
      boss >= 9
        ? 48 + boss - 9
        : boss >= 3
          ? 32 + boss - 3
          : boss >= 0
            ? 21 + boss
            : (rows.get(id) ?? 15);
    const size = compact
      ? 0.79
      : boss >= 0
        ? 2.2 * (0.55 + 0.45 * Math.min(1, (time - p.born) * 3))
        : index === 0
          ? 1.8
          : 1.4;
    if (boss >= 0 && prev !== p.roar) sound('roar');
    if (rolling(a, time) && a.hp > 0) {
      const progress = 1 - ((a.rollUntil ?? time) - time) / roll.duration;
      const angle = (a.rollX ?? 1) < 0 ? -360 : 360;
      if (!compact && !this.simple && prefs.visual)
        for (let k = 2; k > 0; k--)
          this.draw(
            row * 16 + 6,
            a.x - (a.rollX ?? 0) * k * 10,
            a.y - (a.rollY ?? 0) * k * 10,
            size * 0.8,
            p.flip,
            0.32 / k,
            angle * (progress - 0.12 * k),
          );
      this.draw(
        row * 16 + 6,
        a.x,
        a.y,
        size * 0.86,
        p.flip,
        alpha,
        angle * progress,
      );
      return;
    }
    if (row >= 15 && row <= 20 && !this.simple && prefs.visual && a.hp > 0) {
      p.animate(id, time, f);
      this.draw(
        row * 16 + f,
        a.x + p.dx,
        a.y + p.dy,
        size * p.scale,
        p.flip,
        alpha,
        p.angle,
      );
      return;
    }
    if (compact || row >= 15 || a.hp <= 0) {
      this.draw(row * 16 + f, a.x, a.y, size, p.flip, alpha);
      return;
    }
    const dir = p.flip ? -1 : 1,
      scale = size / 2,
      o = this.outfit;
    o.compose(
      state,
      weapon,
      f,
      (f === 8 || f === 9 ? p.cast : p.attack) - time,
      prefs.visual,
    );
    const mounted = index === 0 && state && riding(state);
    if (mounted)
      this.draw(
        58 * 16 +
          state!.progress.guild.mount * 4 +
          (f >= 2 && f <= 5 ? f - 2 : 0),
        a.x,
        a.y + 6,
        1.96,
        p.flip,
        alpha,
      );
    const x = a.x + dir * o.dx * scale,
      y = a.y + o.dy * scale - (mounted ? 8 : 0);
    // La cape est derrière le torse, les armes restent au premier plan.
    if (index === 0 && prefs.visual && !this.simple) {
      const frame = Math.floor(time * (f >= 2 && f <= 7 ? 10 : 5)) % 4;
      this.draw(54 * 16 + row * 4 + frame, x, y, size, p.flip, alpha);
    }
    const lean = p.flip ? -1 : 1;
    const sway =
      prefs.visual && !this.simple && f < 2
        ? Math.sin(time * 3 + index) * 0.75
        : 0;
    this.draw(
      row * 16 + f,
      x,
      y + sway,
      size,
      p.flip,
      alpha,
      lean * (f === 6 ? -4 : f === 7 ? 5 : f === 10 ? -6 : 0),
    );
    for (let i = 0; i < o.count; i++) {
      const l = o.layers[i];
      this.draw(
        l.frame,
        x + dir * l.x * scale,
        y + sway + l.y * scale,
        size,
        p.flip !== l.mirror,
        alpha,
        dir * l.angle,
      );
    }
  }
  pet(id: string, x: number, y: number) {
    this.draw(496 + (id === 'fox' ? 0 : id === 'owl' ? 1 : 2), x, y, 0.9);
  }
  end() {
    for (let i = this.used; i < this.pool.length && this.pool[i].visible; i++)
      this.pool[i].setVisible(false);
  }
}
