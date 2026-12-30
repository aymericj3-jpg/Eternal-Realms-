// Costumes originaux des quinze héros. Coordonnées locales en pixels entiers.
const fabrics = [
  'aa3545',
  '37558b',
  'b44629',
  'ece3bd',
  '448356',
  '864f3c',
  '547c86',
  '6441ba',
  'd54126',
  '298aba',
  '963fa5',
  'f5e6ca',
  '66284f',
  'd57a27',
  '237363',
];
const hair = [
  '8c4734',
  '503743',
  'bd462c',
  'e6b967',
  'e8ae60',
  '582c27',
  '873c2b',
  '4e3468',
  'ff8532',
  'dcf8ff',
  'e28cc6',
  'f0ca89',
  '443454',
  '462933',
  'c8c0b4',
];
const edge = '100f21',
  gold = 'edac53',
  shine = 'fff0b0',
  silver = 'b7dae8',
  white = 'f7fbff',
  leather = '653638',
  dark = '302336';
function tone(hex, k) {
  return hex
    .match(/../g)
    .map((s) =>
      Math.min(255, Math.round(parseInt(s, 16) * k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
}
// Les monstres et les héros partagent le tracé entier et le contour.
export function brush(gem) {
  const pixels = new Array(4096);
  const dot = (c, x, y) => {
    if (x >= 0 && x < 64 && y >= 0 && y < 64) pixels[y * 64 + x] = c;
  };
  const rect = (c, x, y, w = 1, h = 1) => {
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) dot(c, x + j, y + i);
  };
  const line = (c, x, y, u, v, w = 1) => {
    const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
    for (let i = 0; i <= n; i++)
      rect(
        c,
        Math.round(x + ((u - x) * i) / n),
        Math.round(y + ((v - y) * i) / n),
        w,
        w,
      );
  };
  const poly = (c, ...p) => {
    const ys = p.filter((_, i) => i % 2);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const cuts = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        if (p[i + 1] > y !== p[j + 1] > y)
          cuts.push(
            Math.round(
              p[i] + ((y - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1]),
            ),
          );
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2)
        rect(c, cuts[i], y, cuts[i + 1] - cuts[i]);
    }
  };
  const jewel = (x, y, n = 3, c = gem) => {
    poly(edge, x, y - n - 1, x + n + 1, y, x, y + n + 2, x - n - 1, y);
    poly(c, x, y - n, x + n, y, x, y + n + 1, x - n, y);
    rect(white, x - 1, y - 1, 2, 2);
  };
  const mirrored =
    (side) =>
    (c, ...p) =>
      poly(c, ...p.map((a, i) => (i % 2 ? a : 32 + side * (a - 32))));
  const paint = (put, f, ox, oy) => {
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const i = y * 64 + x,
          c = pixels[i];
        if (c) put(f === 10 ? tone(c, 1.35) : c, x + ox, y + oy);
        else if (
          pixels[i - 1] ||
          pixels[i + 1] ||
          pixels[i - 64] ||
          pixels[i + 64]
        )
          put(edge, x + ox, y + oy);
      }
  };

  return { rect, line, poly, mirrored, jewel, paint };
}
export function figure(id, f, put) {
  const fabric = fabrics[id],
    lit = tone(fabric, 1.35),
    fold = tone(fabric, 0.58),
    deep = tone(fabric, 0.34),
    lock = hair[id],
    metal = id === 3 ? 'ffcc6e' : silver;
  const skin = [
    'f5b27d',
    'eba96f',
    'd28154',
    'ffc692',
    'ffd5a1',
    'd38a5d',
    'be7653',
    'ffce98',
    'ef9f68',
    'ffd6ba',
    'ce875e',
    'ffcb99',
    'f1ad94',
    'c78057',
    'b4c3b9',
  ][id];
  const gem = [
    '67eafa',
    '7ac7ff',
    'ffb946',
    '62ebdc',
    'a3ff88',
    'ffb655',
    'ff9a42',
    '8efaff',
    'ffe773',
    'afffff',
    'ec92ff',
    '50e6cf',
    'ff629d',
    'ffce5c',
    '66ffb0',
  ][id];
  const step = [0, 0, -1, 0, 1, 0][f] || 0,
    cast = f === 8 || f === 9,
    swing = f === 7;
  const ox = f === 10 ? -3 : swing ? 3 : f === 6 ? -2 : 0,
    oy = f === 11 ? 7 : f === 9 ? -2 : step || f === 1 ? 1 : 0;
  const robe = [7, 8, 9, 10, 11, 14].includes(id),
    knight = [0, 1, 3].includes(id),
    hood = [4, 5, 12, 14].includes(id);
  const { rect, line, poly, mirrored, jewel, paint } = brush(gem);
  if (f === 12) {
    poly(fold, 10, 53, 24, 44, 43, 46, 54, 55, 18, 57);
    rect(gold, 21, 49, 12, 2);
    jewel(37, 50);
  } else {
    // Cape fendue, jambarts et bottes.
    for (const s of [-1, 1]) {
      const p = mirrored(s),
        foot = step * s * 3;
      p(deep, 34, 27, 46, 29, 53 + step, 54, 41, 50, 37, 54);
      p(fold, 40, 32, 45, 33, 50 + step, 51, 43, 47);
      // Passementerie et plis de cape. Le pan extérieur suit la foulée.
      p(fabric, 44, 37, 46, 37, 51 + step, 52, 48, 48);
      p(gold, 46, 46, 52 + step, 51, 52 + step, 53, 46, 48);
      p(lit, 42, 40, 45, 44, 46, 48);
      p(
        edge,
        32,
        42,
        42,
        41,
        43,
        52 + foot,
        46,
        54 + foot,
        46,
        57 + foot,
        34,
        57 + foot,
      );
      p(leather, 34, 45, 41, 45, 42, 52 + foot, 44, 54 + foot, 35, 54 + foot);
      p(
        knight ? metal : gold,
        34,
        47 + foot,
        42,
        46 + foot,
        42,
        49 + foot,
        35,
        50 + foot,
      );
      p(
        knight ? '567299' : dark,
        36,
        49 + foot,
        41,
        49 + foot,
        41,
        53 + foot,
        36,
        54 + foot,
      );
    }
    if (robe) {
      poly(deep, 24, 34, 40, 34, 48, 54, 16, 54);
      poly(fabric, 25, 36, 31, 37, 26, 52, 19, 52);
      poly(fold, 34, 36, 40, 38, 46, 52, 38, 52);
      line(gold, 19, 52, 45, 52);
      line(shine, 21, 50, 26, 42);
      line(gold, 38, 42, 43, 50);
    }
    poly(edge, 18, 32, 26, 26, 38, 26, 46, 32, 41, 45, 31, 49, 22, 44);
    poly(
      knight ? '587391' : fold,
      19,
      32,
      31,
      28,
      44,
      31,
      40,
      42,
      31,
      46,
      23,
      41,
    );
    poly(knight ? metal : fabric, 21, 31, 30, 30, 34, 35, 31, 41, 23, 38);
    poly(knight ? white : lit, 21, 31, 30, 33, 25, 35);
    line(gold, 23, 32, 31, 38, 2);
    line(gold, 32, 38, 40, 32, 2);
    rect(dark, 22, 40, 20, 4);
    rect(leather, 22, 40, 19, 2);
    rect(gold, 29, 40, 6, 4);
    rect(edge, 31, 41, 2, 2);
    for (const side of [-1, 1]) {
      const p = mirrored(side),
        arm = side === 1 ? (cast ? -10 : swing ? -5 : step * 2) : -step * 2;
      p(edge, 40, 31, 48, 31, 51, 42 + arm, 46, 45 + arm, 41, 41 + arm);
      p(knight ? metal : leather, 43, 34, 48, 33, 49, 41 + arm, 45, 42 + arm);
      p(skin, 44, 39 + arm, 49, 38 + arm, 49, 42 + arm, 45, 42 + arm);
      p(edge, 39, 28, 46, 27, 51, 34, 43, 37, 38, 33);
      p(knight ? metal : lit, 40, 29, 46, 28, 49, 33, 43, 35, 39, 33);
      p(knight ? '50749b' : fold, 42, 31, 47, 30, 49, 33, 43, 35);
      p(shine, 40, 29, 46, 28, 44, 30, 40, 31);
    }
    // Visage de trois quarts et lumière latérale.
    poly(edge, 17, 14, 24, 8, 42, 9, 47, 18, 45, 27, 37, 32, 27, 31, 19, 26);
    poly(tone(skin, 0.66), 20, 17, 43, 15, 44, 25, 37, 31, 26, 29);
    poly(skin, 24, 16, 43, 16, 43, 26, 37, 29, 28, 28, 24, 25);
    for (const x of [27, 38]) {
      rect(edge, x - 1, 20, 6, 2);
      rect(edge, x, 22, 4, 4);
      rect(gem, x + 1, 24, 3, 2);
      rect(white, x + 1, 22, 2, 2);
    }
    rect(leather, 33, 27, 3, 1);
    if (knight) {
      // Trois heaumes : crête, cornes, ailes.
      poly(
        '415777',
        17,
        23,
        18,
        13,
        26,
        7,
        40,
        8,
        46,
        15,
        47,
        24,
        43,
        29,
        42,
        19,
        26,
        20,
        24,
        29,
        18,
        26,
      );
      poly(metal, 18, 17, 21, 12, 27, 8, 39, 9, 44, 14, 45, 18, 35, 16, 23, 20);
      poly(white, 21, 15, 27, 9, 34, 9, 28, 13);
      line(gold, 19, 20, 35, 16, 2);
      line(shine, 35, 16, 45, 18, 2);
      if (id === 0) {
        poly(fold, 15, 17, 12, 7, 19, 3, 33, 4, 35, 12, 31, 12, 26, 8, 18, 10);
        poly(lit, 12, 11, 13, 6, 18, 3, 31, 4, 32, 7, 19, 6);
      }
      if (id === 1) {
        poly('49617e', 21, 22, 34, 25, 45, 22, 43, 29, 34, 33, 23, 29);
        for (let x = 28; x <= 40; x += 3) rect(edge, x, 26, 1, 4);
      }
      if (id !== 0)
        for (const side of [-1, 1]) {
          const p = mirrored(side);
          p(gold, 41, 16, 49, 10, 52, 3, 52, 14, 47, 21);
          p(shine, 44, 15, 51, 7, 49, 14, 46, 17);
          if (id === 3) p(white, 43, 18, 55, 12, 51, 19, 46, 21);
        }
      jewel(34, 15);
      poly(edge, 9, 34, 19, 30, 28, 34, 26, 46, 18, 52, 10, 45);
      poly(gold, 10, 35, 19, 32, 26, 35, 24, 45, 18, 50, 12, 44);
      poly(fold, 12, 36, 19, 34, 24, 36, 22, 44, 18, 47, 14, 43);
      jewel(18, 40);
    } else if (hood) {
      poly(
        deep,
        12,
        28,
        16,
        14,
        29,
        5,
        42,
        9,
        49,
        21,
        44,
        26,
        43,
        19,
        35,
        16,
        26,
        21,
        23,
        31,
      );
      poly(fabric, 14, 24, 18, 14, 29, 6, 41, 10, 46, 17, 36, 14, 23, 19);
      line(lit, 18, 15, 29, 7, 2);
      line(gold, 24, 20, 35, 15);
      poly(fold, 17, 25, 32, 29, 44, 26, 39, 34, 25, 35);
      line(lit, 19, 26, 34, 30, 2);
      if (id === 4) poly(shine, 20, 16, 12, 12, 9, 3, 18, 7, 22, 14);
      if (id === 5)
        for (const s of [-1, 1]) mirrored(s)('c88855', 19, 17, 14, 5, 25, 10);
      if (id === 12) {
        poly(dark, 24, 24, 35, 27, 45, 24, 39, 31, 29, 31);
        poly(lit, 24, 30, 7, 23, 12, 29, 5, 31, 22, 34);
      }
      if (id === 14) {
        rect('e7e2c6', 26, 10, 12, 7);
        rect('e7e2c6', 29, 17, 6, 2);
        rect(edge, 28, 13, 3, 3);
        rect(edge, 34, 13, 3, 3);
        rect(gem, 29, 14);
        rect(gem, 35, 14);
      }
    } else {
      poly(
        tone(lock, 0.49),
        15,
        27,
        16,
        13,
        26,
        6,
        41,
        8,
        49,
        17,
        45,
        25,
        40,
        16,
        31,
        20,
        32,
        16,
        25,
        23,
        23,
        32,
      );
      poly(
        lock,
        15,
        21,
        19,
        10,
        27,
        7,
        39,
        8,
        46,
        15,
        38,
        13,
        32,
        18,
        32,
        14,
        22,
        23,
        23,
        18,
      );
      line(tone(lock, 1.25), 19, 15, 26, 9, 2);
      if (id === 2) {
        poly(lock, 21, 26, 33, 30, 44, 26, 40, 34, 32, 39, 23, 34);
        for (const s of [-1, 1])
          mirrored(s)(shine, 43, 17, 52, 13, 54, 4, 57, 14, 51, 20);
      }
      if (id === 6) {
        rect(leather, 16, 12, 30, 6);
        for (const x of [24, 36]) {
          rect(gold, x, 10, 9, 8);
          rect('306781', x + 1, 11, 7, 6);
          rect(white, x + 2, 12, 3, 2);
        }
      }
      if (id === 7) {
        poly(fold, 15, 16, 25, 6, 40, 3, 46, 5, 36, 8, 45, 16);
        poly(fabric, 18, 15, 26, 7, 39, 4, 31, 9, 36, 15);
        poly(deep, 8, 19, 21, 14, 44, 14, 55, 19, 36, 18, 23, 21);
        line(gold, 20, 15, 43, 14, 2);
        jewel(34, 14);
      }
      if (id === 8) {
        poly(
          'ef472a',
          17,
          17,
          12,
          8,
          23,
          11,
          26,
          3,
          30,
          8,
          41,
          2,
          40,
          9,
          48,
          7,
          44,
          16,
          32,
          11,
        );
        poly('ffdc58', 22, 14, 26, 6, 29, 12, 38, 6, 35, 14);
      }
      if (id === 9 || id === 11 || id === 10) {
        for (const s of [-1, 1]) {
          const p = mirrored(s);
          p(lock, 18, 17, 23, 21, 22, 33, 15, 37, 18, 29);
          if (id === 10) p(gold, 19, 17, 11, 12, 16, 3, 16, 10, 24, 13);
        }
        line(gold, 20, 13, 32, 17, 2);
        line(shine, 33, 17, 44, 13, 2);
        if (id === 9)
          for (let i = -1; i <= 1; i++)
            poly(
              '90faff',
              28 + i * 8,
              13,
              31 + i * 10,
              3 + Math.abs(i) * 3,
              35 + i * 8,
              14,
              32 + i * 8,
              16,
            );
        if (id === 11) {
          line(shine, 19, 7, 26, 4);
          rect(shine, 26, 4, 14);
          line(shine, 40, 4, 46, 7);
          rect(gold, 31, 7, 3, 9);
          rect(gold, 28, 10, 9, 2);
        }
        jewel(32, 16);
      }
      if (id === 13) {
        rect('b22b36', 17, 16, 29, 3);
        poly('ff5642', 19, 16, 6, 11, 11, 18, 3, 22, 17, 20);
        rect(gold, 32, 16, 4, 3);
        for (let x = 22; x < 43; x += 4)
          rect(
            leather,
            x,
            33 + Math.round(4 * Math.sin(((x - 22) / 20) * Math.PI)),
            3,
            3,
          );
      }
    }
    // Fermoir, boucles et broderie du tabard.
    rect(shine, 29, 40, 5);
    rect(gold, 25, 41, 2, 2);
    rect(gold, 37, 41, 2, 2);
    if (robe) {
      poly(fabric, 28, 44, 36, 44, 37, 52, 32, 55, 27, 52);
      line(gold, 28, 51, 32, 54);
      line(gold, 32, 54, 36, 51);
      jewel(32, 48, 2);
    }
    jewel(32, 35, 2);
    if (cast) jewel(49, 22, 5);
  }
  paint(put, f, ox, oy);
}
