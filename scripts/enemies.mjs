import { brush } from './figures.mjs';
// Un dessin par espèce, calculé à la création de l’atlas.
const edge = '171329',
  ivory = 'fff1c5',
  white = 'ffffff',
  gold = 'f2a94c',
  ruby = 'fc504b',
  steel = '859eba';
export function enemy(row, f, put) {
  const i = row - 15,
    glow = [
      'cafa6e',
      'ffae51',
      'ffa657',
      '9bfcf1',
      'efbcff',
      '93dbfd',
      'ffcf63',
      'ff6351',
      '6bffdf',
    ][i];
  const { rect: r, line: l, poly: p, jewel: j, mirrored, paint } = brush(glow);
  const ellipse = (color, x, y, a, b) => {
    for (let k = -b; k <= b; k++) {
      const w = Math.round(a * Math.sqrt(1 - (k * k) / (b * b)));
      r(color, x - w, y + k, 2 * w + 1);
    }
  };
  const step = [0, 0, -1, 0, 1, 0][f] ?? 0,
    cast = f === 8 || f === 9,
    strike = f === 7,
    open = cast || strike,
    phase = Math.max(0, f - 13);
  const bob = step || f === 1 || f === 14 ? 1 : 0;
  const both = (fn) => {
    for (const side of [-1, 1]) fn(mirrored(side), side);
  };
  if (f === 12) {
    p('433448', 9, 54, 18, 47, 37, 44, 53, 51, 48, 55, 18, 56);
    j(32, 49);
    r(glow, 18, 47, 4, 2);
    r(glow, 44, 51, 5, 1);
  } else if (i === 0) {
    // Gelée translucide, jeune pousse et bulles.
    ellipse('1d564c', 32, 40, 22, 13);
    ellipse('55b869', 31, 37, 19, 13);
    ellipse('9fe86c', 28, 33, 14, 9);
    p('248455', 31, 28, 21, 23, 20, 17, 29, 18, 32, 24, 36, 14, 46, 12, 43, 20);
    l('d4fc73', 32, 25, 42, 16, 2);
    r(white, 20, 30, 7, 3);
    r(white, 17, 33, 3, 3);
    for (const x of [26, 39]) {
      r(edge, x, 36, 4, 6);
      r(white, x, 36, 2, 2);
    }
    r(edge, 31, 43, 7, open ? 5 : 2);
    r('95f8a9', 16, 44, 5, 2);
    ellipse('78ef8a', 49, 24 - bob * 3, 2, 2);
  } else if (i === 1) {
    // Loup ardoise, échine de ronces.
    p('344463', 23, 46, 11, 45, 4, 36, 4, 24, 11, 31, 21, 35);
    p('afcee3', 5, 26, 13, 35, 7, 34);
    for (const x of [16, 24, 36, 43]) {
      const y = 53 + ((x % 3) - 1) * 3 * step;
      r('394760', x, 40, 6, y - 40);
      r(ivory, x, y - 3, 8, 3);
    }
    p('4f6689', 12, 45, 16, 31, 28, 25, 43, 25, 51, 38, 44, 47, 22, 43);
    p('93adc5', 14, 36, 22, 26, 29, 28, 36, 17, 40, 38, 25, 32);
    p(
      '374063',
      23,
      33,
      31,
      20,
      30,
      8,
      42,
      17,
      51,
      9,
      51,
      25,
      59,
      32,
      55,
      39,
      42,
      43,
      32,
      47,
      34,
      41,
    );
    p('95b3d3', 32, 13, 42, 20, 50, 16, 47, 25, 54, 30, 42, 34, 26, 38, 35, 29);
    p(ivory, 31, 37, 42, 32, 56, 31, 58, 37, 45, 38, 36, 44);
    l(edge, 43, 27, 50, 25, 2);
    r(gold, 46, 28, 4, 2);
    r(edge, 55, 31, 5, 4);
    r(edge, 44, 36, 12, open ? 5 : 2);
    r(white, 46, 36, 2, 3);
    for (const x of [16, 22, 28]) p('69a767', x, 31, x - 3, 21, x + 6, 28);
  } else if (i === 2 || i === 3) {
    const bone = i === 3;
    for (const x of [20, 36]) {
      const y = 51 + step * (x === 20 ? 3 : -3);
      r(edge, x, 38, 7, y - 35);
      r(bone ? ivory : '94594b', x + 1, 41, 4, y - 42);
      r('683948', x, y, 10, 4);
    }
    p('4d3043', 12, 49, 20, 27, 42, 25, 47, 48, 35, 44, 24, 48);
    r(edge, 23, 29, 20, 15);
    if (bone) {
      for (let k = 0; k < 3; k++) r('d7c6a0', 24, 32 + 4 * k, 16, 2);
      r(ivory, 31, 32, 3, 12);
      ellipse('bcaa96', 32, 21, 14, 12);
      ellipse(ivory, 33, 19, 13, 11);
      r(ivory, 26, 25, 15, 8);
      for (const x of [23, 36]) {
        ellipse(edge, x + 3, 22, 4, 4);
        r(glow, x + 3, 22, 3, 2);
      }
      for (const x of [29, 33, 37]) r(edge, x, 30, 1, 4);
      r(edge, 32, 26, 2, 3);
      l('997b79', 32, 10, 29, 15);
      l('997b79', 29, 15, 32, 17);
    } else {
      p('772b42', 12, 32, 15, 15, 33, 5, 46, 13, 50, 28, 39, 34, 21, 31);
      p('c2474a', 14, 23, 18, 14, 32, 6, 43, 13, 32, 11, 24, 15);
      p(edge, 19, 28, 24, 18, 36, 14, 46, 20, 43, 31, 26, 32);
      r(gold, 27, 22, 5, 2);
      r(gold, 39, 22, 5, 2);
      p(ruby, 22, 26, 35, 30, 45, 26, 39, 35, 15, 30, 6, 35, 10, 27);
      l('c8874e', 24, 32, 38, 41, 3);
      j(31, 37, 2);
    }
    r('603443', 20, 42, 23, 4);
    r(gold, 30, 42, 5, 4);
    if (bone) {
      p(steel, 47, 39, 48, 12, 52, 7, 54, 39);
      l(white, 51, 11, 51, 35);
      r(gold, 44, 36, 12, 3);
      r('87533c', 49, 39, 3, 8);
    } else {
      l(gold, 47, 18, 56, 31, 2);
      l(gold, 56, 31, 47, 48, 2);
      l(ivory, 47, 18, 44, 33);
      l(ivory, 44, 33, 47, 48);
      l(steel, 43, 33, 60, 33, 2);
    }
    r('94594b', 43, 36, 6, 6);
    r(steel, 15, 31, 8, 7);
    r(white, 16, 31, 5, 2);
  } else if (i === 4) {
    p(
      '5d3394',
      30,
      55,
      15,
      40,
      12,
      20,
      23,
      30,
      21,
      17,
      36,
      4,
      33,
      19,
      44,
      15,
      40,
      28,
      52,
      21,
      47,
      41,
    );
    ellipse('ad5fe2', 32, 34, 14, 14);
    ellipse('482b78', 33, 35, 11, 9);
    for (const x of [26, 37]) r(white, x, 32, 4, 5);
    l('f9b9ff', 22, 28, 30, 20, 2);
    j(12, 13 + bob * 3, 2);
    j(52, 42 - bob * 4, 2);
    j(32, 47, 3);
  } else if (i === 5 || i === 7) {
    // Golem de schiste et Varkel, colosse de lave.
    const lava = i === 7,
      rock = lava ? '5c2741' : '51617d',
      top = lava ? 'ae4445' : '899cb8',
      light = lava ? 'ff9755' : 'bfdbdc';
    both((q, s) => {
      const y = 53 + s * step * 3;
      q(rock, 34, 37, 46, 37, 50, y, 35, y);
      q(top, 36, 41, 46, 40, 47, 46, 37, 47);
      q(edge, 38, 22, 54, 18, 60, 32, 57, 46, 46, 45, 43, 35);
      q(rock, 42, 24, 53, 19, 58, 33, 55, 43, 48, 42);
      q(top, 42, 24, 53, 20, 56, 28, 47, 32);
      q(light, 42, 24, 53, 20, 52, 23, 44, 26);
      q(glow, 46, 33, 55, 29, 51, 35, 56, 38, 49, 36);
      if (lava) {
        q(gold, 39, 20, 50, 13, 52, 3, 56, 15, 46, 24);
        q(ivory, 50, 14, 52, 4, 54, 12);
      }
    });
    p(rock, 15, 27, 21, 17, 43, 17, 49, 26, 42, 45, 23, 45);
    p(top, 18, 25, 27, 18, 43, 20, 47, 25, 33, 33);
    p(edge, 21, 13, 38, 9, 44, 15, 41, 27, 32, 32, 22, 26);
    p(rock, 19, 14, 30, 9, 41, 11, 46, 17, 33, 20);
    l(light, 20, 14, 32, 10, 2);
    l(glow, 24, 20, 30, 22, 2);
    l(glow, 35, 22, 41, 20, 2);
    j(32, 37, open ? 7 : 5);
    if (lava) {
      p(ruby, 26, 12, 23, 5, 31, 9, 35, 2, 39, 12);
      r(gold, 29, 9, 7, 3);
    }
  } else if (i === 6) {
    // Le Guetteur, œil solaire aux six rémiges.
    both((q) => {
      for (let k = 0; k < 3; k++) {
        const y = 10 + k * 10 + (cast ? -3 : bob);
        q('b76a31', 38, 27, 60, y, 56, y + 10, 43, 43);
        q(ivory, 39, 27, 60, y, 56, y + 5, 44, 35);
      }
      q(gold, 32, 54, 45, 37, 49, 45, 42, 53, 40, 46);
    });
    ellipse('733f35', 32, 30, 18, 18);
    ellipse(gold, 32, 29, 17, 17);
    ellipse('392541', 32, 30, 14, 14);
    p(ivory, 18, 29, 26, 22, 38, 22, 46, 29, 36, 38, 26, 37);
    ellipse('e66d27', 32, 29, 7, open ? 10 : 8);
    r(edge, 30, 22, 4, 14);
    r(white, 28, 24, 4, 4);
    j(32, 12, 6);
    j(32, 47, 4);
  } else {
    // L’Ancien, masque de jade et ramure de cristal.
    both((q) => {
      q('174556', 32, 53, 44, 21, 57, 27, 50, 32, 58, 50, 45, 45, 40, 57);
      q('359a97', 35, 50, 45, 23, 52, 26, 46, 32, 53, 45, 43, 41);
      q('75e8cc', 39, 22, 48, 12, 48, 3, 52, 12, 60, 7, 55, 17, 48, 18, 43, 26);
      q(ivory, 41, 22, 54, 14, 49, 19, 45, 25);
      q(gold, 41, 30, 54, 24, 47, 33);
    });
    p(edge, 17, 19, 32, 11, 47, 19, 43, 34, 32, 50, 20, 35);
    p('9be5cf', 18, 20, 32, 14, 46, 20, 42, 31, 32, 40, 23, 32);
    p(ivory, 19, 20, 31, 14, 33, 34, 26, 29);
    p(edge, 21, 22, 32, 28, 43, 22, 39, 31, 32, 33, 24, 30);
    r(glow, 26, 27, 4, 3);
    r(glow, 35, 27, 4, 3);
    j(32, 17, 5);
    j(32, 43, 4);
    j(10, 36 + bob * 3, 4);
    j(54, 36 - bob * 3, 4);
  }
  if (f !== 12) {
    if (cast) for (const x of [13, 32, 51]) j(x, 7 + (x % 3) * 3, 2);
    if (strike) l(white, 45, 37, 58, 26, 2);
    if (i >= 6)
      for (let k = 0; k < phase; k++) {
        j(14 + k * 7, 53, 2);
        j(50 - k * 7, 53, 2);
      }
  }
  const ox = strike ? 3 : f === 6 ? -2 : f === 10 ? -3 : 0;
  const oy = f === 11 ? 7 : cast ? -2 : bob;
  paint(
    (c, x, y) => put(c, x, f === 11 ? Math.round(54 + (y - 60) * 0.55) : y),
    f,
    ox,
    oy,
  );
}
