import { paths } from '../core/specializations';
import { SpellPool, onCaster } from './spells';
import Phaser from 'phaser';
import { characters } from '../core/characters';
import type { Event } from '../core/world';
import { prefs } from './settings';
import { rarity } from '../core/equipment';
import type { Rarity } from '../core/progressionModel';

// Les gradients et les particules sont préparés une seule fois.
const styles = new Map<
  string,
  { color: string; shape: string; seed: number }
>();
const colors: Record<string, string> = {
  burn: '#ff7327',
  freeze: '#8eeaff',
  heal: '#68ffbe',
  poison: '#aff052',
  drain: '#da77ff',
  shield: '#60baff',
  stun: '#ffe991',
  stealth: '#9880ff',
};
characters.forEach((hero, i) =>
  [...hero.skills, hero.ultimate].forEach((skill, j) => {
    styles.set(skill.name, {
      color: colors[skill.effect] ?? hero.color,
      shape: skill.effect,
      seed: i * 5 + j,
    });
  }),
);
paths.forEach((p, i) =>
  [...p.skills, p.ultimate].forEach((skill, j) =>
    styles.set(skill.name, {
      color: p.color,
      shape: skill.effect,
      seed: 75 + i * 3 + j,
    }),
  ),
);
function gradient(radius: number, inner: string, outer: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = radius * 2;
  const g = canvas.getContext('2d')!,
    fill = g.createRadialGradient(radius, radius, 0, radius, radius, radius);
  fill.addColorStop(0, inner);
  fill.addColorStop(1, outer);
  g.fillStyle = fill;
  g.fillRect(0, 0, radius * 2, radius * 2);
  return canvas;
}
export class Effects {
  private texture: Phaser.Textures.CanvasTexture;
  private view: Phaser.GameObjects.Image;
  private lights: Phaser.GameObjects.PointLight[] = [];
  private lamp = gradient(36, '#ffb74790', '#ffb74700');
  private mask = gradient(99, '#00000000', '#050516da');
  private shade = gradient(100, '#00000000', '#01061563');
  private mist = gradient(48, '#d4c4fa36', '#d4c4fa00');
  private spells = new SpellPool();
  private particles = Array.from({ length: 160 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    t: -5,
    color: '',
    shape: '',
    size: 1,
  }));
  private flashes = Array.from({ length: 12 }, () => ({ x: 0, y: 0, t: -5 }));
  private beams = Array.from({ length: 8 }, () => ({
    x: 0,
    y: 0,
    t: -5,
    color: '',
    height: 0,
  }));
  private beam = 0;
  private cursor = 0;
  private flash = 0;
  private zone = -1;
  private used = 0;
  private stamp = -1;
  constructor(scene: Phaser.Scene) {
    this.texture = scene.textures.createCanvas('ambiance', 320, 180)!;
    this.view = scene.add
      .image(0, 0, 'ambiance')
      .setOrigin(0)
      .setScale(2)
      .setDepth(0.5);
    if (scene.game.renderer.type === Phaser.WEBGL)
      for (let i = 0; i < 8; i++)
        this.lights.push(
          scene.add
            .pointlight(0, 0, 0xffac55, 62, 0.45)
            .setDepth(0.6)
            .setVisible(false),
        );
  }
  emit(e: Event, time: number, low: boolean) {
    if (!prefs.visual) return;
    if (
      !low &&
      prefs.impact &&
      ['critical', 'damage'].includes(e.kind) &&
      !e.text.startsWith('−')
    ) {
      const f = this.flashes[this.flash++ % 12];
      f.x = e.x;
      f.y = e.y;
      f.t = time;
    }
    // Rayon de butin : plus haut quand l’objet est plus rare.
    if (e.rarity) {
      const b = this.beams[this.beam++ % this.beams.length];
      const ranks = [
        'commun',
        'inhabituel',
        'rare',
        'epique',
        'legendaire',
        'mythique',
      ];
      b.x = e.x;
      b.y = e.y;
      b.t = time;
      b.color = rarity(e.rarity as Rarity).color;
      b.height = 24 + ranks.indexOf(e.rarity) * 12;
    }
    const style = styles.get(e.text);
    if (!style && e.kind !== 'critical' && !e.rarity) return;
    const seed = style?.seed ?? 1,
      shape = style?.shape ?? 'hit',
      n = low ? 3 : prefs.quality === 'medium' ? 8 : 15 + (seed % 5);
    const local = onCaster(shape),
      tx = local ? e.x : (e.targetX ?? e.x),
      ty = local ? e.y : (e.targetY ?? e.y);
    if (style)
      this.spells.cast(
        time,
        shape,
        style.color,
        e.x,
        e.y,
        tx,
        ty,
        e.range ?? 50,
      );
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.cursor++ % this.particles.length],
        angle = (i * 6.283) / n + seed * 0.71,
        speed = 40 + ((seed * 13 + i * 29) % 80);
      p.color =
        style?.color ??
        (e.rarity === 'mythique'
          ? '#ff6399'
          : e.rarity === 'epique'
            ? '#ca86ff'
            : '#ffce65');
      p.t = time;
      p.shape = shape;
      p.size = 1 + (i % 3);
      const trail = shape === 'burn' || shape === 'dash' || shape === 'drain';
      p.x = trail
        ? e.x + ((tx - e.x) * i) / n
        : shape === 'heal' || shape === 'shield'
          ? e.x
          : tx;
      p.y = trail
        ? e.y + ((ty - e.y) * i) / n
        : shape === 'heal' || shape === 'shield'
          ? e.y
          : ty;
      p.vx = Math.cos(angle) * speed * (trail ? 0.18 : 1);
      p.vy =
        shape === 'burn' || shape === 'heal' ? -speed : Math.sin(angle) * speed;
    }
  }
  private light(x: number, y: number, intensity: number) {
    const l = this.lights[this.used++];
    if (l) {
      l.setPosition(x, y).setVisible(true);
      l.intensity = intensity;
    } else {
      const g = this.texture.context;
      g.globalAlpha = intensity;
      g.drawImage(this.lamp, x / 2 - 36, y / 2 - 36);
      g.globalAlpha = 1;
    }
  }
  enter(zone: number) {
    if (zone !== this.zone) {
      this.zone = zone;
      this.spells.reset();
      for (const p of this.particles) p.t = -5;
      for (const f of this.flashes) f.t = -5;
      for (const b of this.beams) b.t = -5;
      this.stamp = -1;
    }
  }
  draw(zone: number, time: number, x: number, y: number, low: boolean) {
    const g = this.texture.context;
    if (!prefs.visual) {
      this.view.setVisible(false);
      for (const l of this.lights) l.setVisible(false);
      return;
    }
    const stamp = Math.floor(time * (low ? 15 : 30));
    if (stamp === this.stamp && this.view.visible) return;
    this.stamp = stamp;
    this.view.setVisible(true);
    this.used = 0;
    g.clearRect(0, 0, 320, 180);
    if (!low) {
      g.fillStyle = '#101342';
      g.globalAlpha = 0.16 * (1 - Math.cos(time / 45));
      g.fillRect(0, 0, 320, 180);
      g.globalAlpha = 1;
      if (zone === 4)
        g.drawImage(this.mask, x / 2 - 320, y / 2 - 320, 640, 640);
      g.drawImage(this.shade, -55, -45, 430, 270);
      const flicker = 0.48 + 0.08 * Math.sin(time * 10);
      if (zone === 5)
        for (let i = 0; i < 5; i++) this.light(110 + 128 * i, 80, flicker);
      if (zone === 4 || zone === 2)
        for (let i = 0; i < 4; i++) this.light(27 + 159 * i, 20, flicker);
      if (zone === 4) this.light(x, y, 0.26);
      // Reflets de l’eau, escarbilles et poussière astrale sans sprites supplémentaires.
      if (zone >= 6) {
        g.fillStyle =
          zone === 9
            ? '#b8ff6bcc'
            : zone === 10
              ? '#ffd499ad'
              : zone === 11
                ? '#b9ecffcc'
                : zone === 6
                  ? '#91f7fb88'
                  : zone === 7
                    ? '#ffab69bb'
                    : '#eed6ffcc';
        for (let i = 0; i < 24; i++) {
          const u = (i * 127 + time * 8) % 320,
            v = 180 - ((i * 73 + time * (zone === 7 ? 30 : 6)) % 180);
          const glow = 0.55 + 0.4 * Math.sin(time * 3 + i);
          g.globalAlpha = glow;
          g.fillRect(
            u,
            v,
            zone === 10 ? 5 : zone === 9 ? 2 : zone === 6 ? 8 : 1,
            zone === 7 ? 3 : 1,
          );
          if (zone === 8 && glow > 0.8) g.fillRect(u - 1, v, 3, 1);
        }
        g.globalAlpha = 1;
      }
      if (zone > 0 && zone < 5) {
        const n = zone === 4 ? 6 : prefs.quality === 'medium' ? 24 : 56;
        g.fillStyle =
          zone === 1 ? '#b8e4ff88' : zone === 2 ? '#ffcd8399' : '#f1ffffcc';
        for (let i = 0; i < n; i++) {
          const u =
              ((i * 127 + time * (zone === 2 ? 130 : zone === 1 ? 30 : 8)) %
                400) -
              40,
            v =
              ((i * 53 +
                time * (zone === 1 ? 160 : zone === 3 ? 25 : 3 + (i % 3))) %
                190) -
              5;
          if (zone === 4) g.drawImage(this.mist, u - 48, v - 48);
          else if (zone === 1)
            for (let k = 0; k < 3; k++) g.fillRect(u + k, v + k * 2, 1, 2);
          else g.fillRect(u, v, zone === 2 ? 6 : 1 + (i % 2), 1 + (i % 2));
        }
      }
    }
    this.spells.draw(g, time, low);
    for (const b of this.beams) {
      const age = time - b.t;
      if (age < 0 || age > 1.6) continue;
      const u = b.x / 2,
        v = b.y / 2;
      g.fillStyle = b.color;
      g.globalAlpha = 0.35 * (1 - age / 1.6);
      g.fillRect(u - 5, v - b.height, 10, b.height);
      g.globalAlpha = 1 - age / 1.6;
      g.fillRect(u - 2, v - b.height, 4, b.height);
      g.fillRect(u - 8, v - 1, 16, 2);
    }
    for (const p of this.particles) {
      const age = time - p.t;
      if (age < 0 || age > 0.48) continue;
      const u = (p.x + p.vx * age) / 2,
        v = (p.y + p.vy * age) / 2;
      if (!low && this.used < 7 && age < 0.28 && p.size === 3)
        this.light(u * 2, v * 2, 0.38 - age);
      g.fillStyle = p.color;
      g.globalAlpha = 1 - age / 0.48;
      if (p.shape === 'freeze' || p.shape === 'stun') {
        g.strokeStyle = p.color;
        g.beginPath();
        g.moveTo(u, v);
        g.lineTo(u + 3, v - 4);
        g.lineTo(u + 1, v - 4);
        g.lineTo(u + 5, v - 9);
        g.stroke();
      } else if (p.shape === 'heal') {
        g.fillRect(u - 2, v, 5, 1);
        g.fillRect(u, v - 2, 1, 5);
      } else g.fillRect(u, v, p.size, p.shape === 'burn' ? 5 : p.size);
    }
    g.globalAlpha = 1;
    if (!low && prefs.impact)
      for (const f of this.flashes)
        if (time - f.t < 0.09) {
          g.fillStyle = '#ffffffad';
          g.beginPath();
          g.arc(f.x / 2, f.y / 2, 6, 0, Math.PI * 2);
          g.fill();
        }
    for (let i = this.used; i < this.lights.length; i++)
      this.lights[i].setVisible(false);
    this.texture.refresh();
  }
}
