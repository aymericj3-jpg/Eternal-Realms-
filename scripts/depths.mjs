import { brush } from './figures.mjs';
// Une ligne par créature. Les trois premières sont les souverains cachés.
export function depths(id, f, put) {
  const i = id % 3,
    boss = id < 3,
    glow = ['72fff4', 'ffce61', 'ff98fd'][i],
    shell = ['247f95', 'c54725', '8356d9'][i],
    dark = ['153552', '591d36', '372067'][i];
  const { rect, poly, mirrored, jewel, line, paint } = brush(glow);
  const step = f === 2 ? -2 : f === 4 ? 2 : 0,
    attack = f === 7 || f === 9 ? 6 : f === 6 ? -3 : 0;
  const wave = step + (f === 1 ? 2 : 0) + attack,
    phase = Math.max(0, f - 13);
  for (const side of [-1, 1]) {
    const p = mirrored(side),
      x = (n) => 32 + side * (n - 32);
    if (i === 0) {
      for (let k = 0; k < 3; k++) {
        const y = 39 + k * 5 + side * step;
        p(
          dark,
          39,
          32 + k * 3,
          53 - k * 3,
          y - 5,
          57 - k * 3,
          y + 4,
          50 - k * 3,
          y,
          38,
          38 + k * 3,
        );
      }
      p(
        shell,
        38,
        35,
        55,
        31 - wave,
        58,
        18 - wave,
        51,
        25 - wave,
        47,
        17 - wave,
        43,
        27 - wave,
      );
      p(
        glow,
        45,
        29 - wave,
        47,
        20 - wave,
        51,
        28 - wave,
        57,
        22 - wave,
        54,
        30 - wave,
      );
      if (boss) {
        line('ebc276', x(52), 13 - wave, x(52), 45 - wave, 3);
        p(
          'e1fbff',
          42,
          36 - wave,
          53,
          43 - wave,
          62,
          34 - wave,
          60,
          44 - wave,
          53,
          49 - wave,
          43,
          45 - wave,
        );
      }
    } else if (i === 1) {
      p(dark, 33, 38, 49, 32, 55, 47 + step * side, 42, 49, 39, 42);
      p(shell, 42, 38, 49, 37, 51, 45 + step * side, 43, 45);
      p(glow, 38, 31, 43, 13 - wave, 48, 29, 53, 21 - wave, 52, 36);
      if (boss) {
        p(dark, 39, 35, 42, 12, 60, 4, 55, 35 + wave, 50, 27, 45, 38);
        p(shell, 43, 32, 46, 15, 58, 8, 54, 29 + wave, 50, 20);
        line(glow, x(45), 16, x(58), 8);
      }
    } else {
      p(dark, 33, 24, 61, 11 + wave, 56, 36, 39, 46, 32, 55);
      p(shell, 36, 30, 61, 11 + wave, 53, 33, 40, 39);
      p(glow, 41, 31, 59, 15 + wave, 50, 29);
      if (boss)
        for (let k = 0; k < 3; k++) jewel(x(45 + 6 * k), 44 - k * 3 + step, 3);
    }
    if (boss) jewel(x(12), 10 + phase * 3, 2 + phase);
  }
  if (i === 1 && !boss) {
    poly(shell, 30, 42, 20, 51, 6, 40, 12, 24, 12, 39, 22, 44, 31, 32);
    jewel(12, 25, 4);
  }
  poly(dark, 15, 33, 21, 21, 42, 21, 49, 32, 42, 44, 24, 44);
  poly(shell, 17, 32, 23, 22, 41, 22, 47, 32, 33, 38);
  poly('15112b', 20, 29, 32, 34, 44, 29, 40, 38, 23, 38);
  for (const x of [25, 36]) rect(glow, x, 32, 4, 3);
  if (boss) {
    poly(dark, 18, 24, 14, 7, 26, 15, 32, 3, 38, 15, 50, 7, 46, 24);
    poly('f4bb66', 18, 12, 27, 18, 32, 7, 37, 18, 46, 12, 43, 23, 21, 23);
    jewel(32, 21, 5 + phase);
    jewel(32, 41, 4);
  } else jewel(32, 25, 3);
  if (i === 2) jewel(32, 33, boss ? 8 : 5);
  paint(
    (c, x, y) =>
      put(
        c,
        x,
        f === 12
          ? 50 + Math.floor(y / 8)
          : f === 11
            ? 32 + Math.floor(y * 0.43)
            : y,
      ),
    f,
    f === 10 ? -3 : attack,
    f === 8 ? -4 : step,
  );
}
