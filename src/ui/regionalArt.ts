import { characters } from '../core/characters';
// Même atlas en mémoire pour les trois espèces et les capes des quinze héros.
export function paintRegional(g: CanvasRenderingContext2D) {
  const dark = '#100f21',
    gold = '#ffd581';
  for (let i = 0; i < 16; i++) {
    const wave = [0, 1, 2, 1, 0, -1, -2, -1][i % 8];
    for (let j = 0; j < 3; j++) {
      g.save();
      g.translate(
        i * 32 + 16,
        112 + j * 32 + (i === 11 ? 7 : i === 12 ? 11 : wave),
      );
      if (i === 11 || i === 12) g.scale(1, i === 11 ? 0.6 : 0.24);
      const box = (x: number, y: number, w: number, h: number, c: string) => {
        g.fillStyle = i === 10 ? '#fff' : c;
        g.fillRect(x, y, w, h);
      };
      const bright = ['#baff88', '#fff2a1', '#afffff'][j];
      const mid = ['#50bfa3', '#ff914e', '#7396ff'][j];
      const shade = ['#23535c', '#a33542', '#3e3a8b'][j];
      if (j === 1) {
        for (let k = 0; k < 6; k++) {
          const x = [-2, -6, -10, -12, -11, -7][k],
            y = [3, 2, -1, -5, -9, -11][k];
          box(x, y, 6, 6, dark);
          box(x + 1, y + 1, 4, 4, shade);
          box(x + 1, y + 1, 3, 2, mid);
        }
        box(-1, -10, 2, 3, bright);
        box(0, -8, 2, 2, mid);
      }
      for (let side = 0; side < 2; side++) {
        g.save();
        if (side) g.scale(-1, 1);
        if (j === 0) {
          const dy = i === 7 || i === 9 ? -4 : wave * 2;
          for (let k = 0; k < 8; k++) {
            const y = -9 + Math.floor(k * 0.8) + dy;
            box(-14 + k, y, 6, 10, dark);
            box(-13 + k, y + 1, 4, 7, mid);
            box(-13 + k, y + 1, 2, 4, bright);
            box(-11 + k, 5 - Math.floor(k * 0.7), 4, 5, shade);
            box(-10 + k, 6 - Math.floor(k * 0.7), 2, 3, bright);
          }
          box(-11, -5 + dy, 5, 5, shade);
          box(-10, -4 + dy, 3, 3, gold);
          box(-3, -6, 3, 14, dark);
          box(-2, 1, 2, 5, shade);
          box(-2, -3, 2, 2, bright);
          box(-5, -9, 2, 4, bright);
        } else if (j === 1) {
          for (let k = 0; k < 3; k++) {
            const x = -11 + k * 2;
            box(x, k * 3 + 2, 7, 3, dark);
            box(x, k * 3 + 2, 2, 4, mid);
          }
          const y = i === 6 || i === 7 ? -5 : -1;
          box(-14, y, 7, 6, dark);
          box(-13, y, 5, 4, mid);
          box(-13, y - 3, 2, 4, bright);
          box(-7, -3, 7, 11, dark);
          box(-6, -2, 6, 8, shade);
          box(-4, -2, 4, 3, mid);
          box(-4, 1, 3, 2, bright);
        } else {
          const y = i === 8 || i === 9 ? -6 : wave;
          box(-13, y - 5, 5, 12, dark);
          box(-12, y - 4, 3, 9, mid);
          box(-12, y - 4, 1, 7, bright);
          box(-8, -8, 8, 15, dark);
          box(-7, -7, 7, 12, shade);
          box(-6, -7, 6, 2, gold);
          box(-4, -13, 4, 5, mid);
          box(-2, -13, 2, 5, bright);
          box(-5, -4, 5, 6, dark);
          box(-3, -3, 3, 4, bright);
          box(-1, -3, 1, 4, dark);
          for (let k = 0; k < 5; k++)
            box(-5 + k, 6 + k, 2, 3, k % 2 ? mid : gold);
        }
        if (i === 8 || i === 9) {
          box(-15, -12, 4, 1, bright);
          box(-14, -14, 1, 5, bright);
        }
        g.restore();
      }
      g.restore();
    }
    if (i % 4 === 0)
      for (let h = 0; h < characters.length; h++) {
        g.save();
        g.translate(
          ((h % 4) * 4 + i / 4) * 32 + 16,
          (6 + Math.floor(h / 4)) * 32 + 16,
        );
        const color = characters[h].color;
        for (let k = 0; k < 13; k++) {
          const x =
            -6 -
            Math.floor(k * 0.5) +
            Math.round(Math.sin((i + k) * 0.55) * k * 0.16);
          g.fillStyle = dark;
          g.fillRect(x - 1, k - 1, 10, 2);
          g.fillStyle = color;
          g.fillRect(x, k - 1, 8, 1);
          g.fillStyle = '#11163099';
          g.fillRect(x + 2, k - 1, 4, 1);
          if (k === 11 || k === 4) {
            g.fillStyle = gold;
            g.fillRect(x, k - 1, 7, 1);
          }
        }
        g.restore();
      }
  }
}
