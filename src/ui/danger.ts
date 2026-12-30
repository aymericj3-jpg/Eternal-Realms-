import type Phaser from 'phaser';

// Les symboles restent lisibles même si deux couleurs sont difficiles à distinguer.
export const signs = [
  { mark: '◆', color: 0xffce61 },
  { mark: '▲', color: 0xff785b },
  { mark: '●', color: 0x58f4db },
];
export function danger(
  g: Phaser.GameObjects.Graphics,
  w: {
    x: number;
    y: number;
    radius: number;
    time: number;
    source?: number;
    duration?: number;
  },
  animate: boolean,
) {
  const { x, y, radius: r, time } = w;
  const sign = w.source === undefined ? undefined : signs[w.source];
  const color = sign?.color ?? 0xff846b;
  const left = Math.max(0, Math.min(1, time / (w.duration ?? 1.45)));
  g.fillStyle(0xd31838, time <= 0.35 ? 0.44 : 0.23)
    .fillCircle(x, y, r)
    .lineStyle(2, 0xff5d58)
    .strokeCircle(x, y, r);
  if (animate) g.lineStyle(1.5, color).strokeCircle(x, y, r * left);
  if (!sign) return;
  // Repère au bord intérieur pour ne pas recouvrir la cible.
  const v = y - r + 10;
  g.fillStyle(0x191528, 0.95).fillCircle(x, v, 7).fillStyle(color);
  if (w.source === 0)
    g.fillTriangle(x - 5, v, x, v - 5, x + 5, v).fillTriangle(
      x - 5,
      v,
      x,
      v + 5,
      x + 5,
      v,
    );
  else if (w.source === 1) g.fillTriangle(x, v - 5, x - 5, v + 4, x + 5, v + 4);
  else g.fillCircle(x, v, 4);
}
