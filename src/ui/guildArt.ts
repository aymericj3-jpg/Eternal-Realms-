import type Phaser from 'phaser';
import type { GameState } from '../core/GameStateProvider';
import { rules, festival, site, outdoors } from '../core/guild';
// Les gisements sont visibles même en qualité basse.
export function resources(g: Phaser.GameObjects.Graphics, s: GameState) {
  if (!outdoors(s)) return;
  for (let i = 0; i < rules.jobs.length; i++) {
    if (s.progress.guild.ready[i] > s.time) continue;
    const { x, y, color } = rules.jobs[i];
    const c = parseInt(color.slice(1), 16);
    g.fillStyle(0x0b1621, 0.85).fillEllipse(x, y + 3, 28, 12);
    if (i === 0) {
      for (const d of [-1, 1])
        g.fillStyle(c).fillTriangle(
          x,
          y + 3,
          x + d * 11,
          y - 6,
          x + d * 4,
          y - 8,
        );
      g.fillStyle(0xffe6aa).fillRect(x - 2, y - 12, 5, 5);
    } else if (i === 1) {
      for (const d of [-5, 3])
        g.fillStyle(c)
          .fillTriangle(x + d - 5, y + 4, x + d + 1, y - 12, x + d + 5, y + 3)
          .fillStyle(0x4372b4)
          .fillTriangle(x + d, y + 4, x + d + 1, y - 12, x + d + 5, y + 3);
    } else {
      g.fillStyle(0x7d492c)
        .fillRect(x - 7, y - 12, 14, 16)
        .fillStyle(c)
        .fillEllipse(x, y - 12, 15, 7)
        .fillRect(x - 4, y - 8, 2, 10)
        .fillStyle(0x915027)
        .fillEllipse(x, y - 12, 8, 4);
    }
  }
  if (festival(s)) {
    const { x, y } = site(s);
    g.lineStyle(2, 0xffca53)
      .strokeCircle(x, y, 16)
      .fillStyle(0xffe884)
      .fillTriangle(x, y - 13, x - 8, y + 7, x + 8, y + 7)
      .fillTriangle(x, y + 13, x - 8, y - 7, x + 8, y - 7);
  }
}
// Quatre poses par monture, dans la dernière ligne de l’atlas.
export function mounts(g: CanvasRenderingContext2D) {
  for (let i = 0; i < 12; i++) {
    g.save();
    g.translate(i * 32 + 16, 336);
    const k = Math.floor(i / 4),
      light = ['#e89955', '#d8f6ff', '#ffd465'][k],
      dark = ['#803835', '#4b739e', '#b5372f'][k];
    const rect = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const ink = '#151224';
    for (let leg = 0; leg < 4; leg++) {
      const x = [-8, -5, 4, 7][leg] + [0, 2, 0, -2][(i + leg) % 4];
      rect(x, 4, 3, 7, ink);
      rect(x + 1, 4, 2, 5, dark);
    }
    rect(-10, -3, 19, 10, ink);
    rect(-9, -2, 18, 8, dark);
    rect(-8, -2, 14, 5, light);
    rect(-5, -3, 10, 8, '#2c3045');
    rect(-3, -2, 1, 7, '#ffc251');
    rect(6, -10, 6, 14, ink);
    rect(7, -9, 4, 12, light);
    rect(8, -10, 6, 7, dark);
    rect(10, -7, 6, 5, ink);
    rect(10, -6, 5, 3, light);
    rect(10, -9, 2, 2, 'white');
    rect(-13, -3, 4, 4, dark);
    rect(-15, 0, 3, 6, light);
    rect(7, -13, 2, 4, light);
    if (k === 1) {
      rect(4, -15, 2, 6, '#ffe9ac');
      rect(3, -12, 6, 2, '#ffe9ac');
      rect(2, -14, 2, 4, '#ffe9ac');
    }
    if (k === 2)
      for (let j = 0; j < 4; j++)
        rect(-13 + j * 3, -7 - (j % 2) * 3, 3, 8, light);
    g.restore();
  }
}
