import { brush } from './figures.mjs';
// Trois gardiens originaux. Les poses partagent les mêmes repères que les héros.
export function guardian(i, f, put) {
  const main = ['3295ae', 'b74926', '7b53c6'][i],
    shade = ['15405e', '502333', '372262'][i],
    glow = ['83ffef', 'ffbe44', 'efaeff'][i],
    light = 'fff5d5',
    ink = '130f27';
  const { mirrored, jewel, rect, line, poly, paint } = brush(glow);
  const lift = f === 8 || f === 9 ? 6 : f === 7 ? 4 : f === 6 ? -3 : 0;
  const sway = f === 2 ? -2 : f === 4 ? 2 : 0;
  const phase = Math.max(0, f - 13);
  for (const side of [-1, 1]) {
    const p = mirrored(side),
      x = (n) => 32 + side * (n - 32);
    if (i === 0) {
      // Nageoires de corail et lance à trois dents.
      p(shade, 35, 22, 58, 9 + lift, 55, 26, 62, 28, 44, 46, 38, 33);
      p(main, 40, 25, 56, 14 + lift, 51, 28, 58, 29, 44, 36);
      p(glow, 41, 26, 56, 14 + lift, 47, 26);
      p(shade, 32, 31, 43, 33, 49 + sway, 50, 57, 51, 51, 57, 36, 49, 32, 54);
      p(main, 33, 36, 42, 38, 46 + sway, 49, 53, 52, 43, 51, 33, 46);
      if (side === 1) {
        rect(light, 53, 13 - lift, 2, 43);
        for (let k = -1; k <= 1; k++) {
          line(glow, 54, 23 - lift, 54 + k * 6, 17 - lift, 2);
          rect(glow, 54 + k * 6, 10 - lift, 2, 8);
        }
      }
    } else if (i === 1) {
      // Poings de basalte rivetés et évents du four.
      p(ink, 35, 21, 52, 15, 62, 24, 57, 37, 43, 41);
      p(main, 36, 22, 51, 17, 60, 24, 55, 32, 42, 34);
      p(glow, 43, 23, 52, 20, 58, 24, 49, 23);
      p(ink, 43, 34 - lift, 58, 33 - lift, 61, 49 - lift, 42, 51 - lift);
      for (let j = 0; j < 3; j++) {
        rect(main, x(46 + j * 5) - 2, 36 - lift, 4, 12);
        rect(glow, x(46 + j * 5) - 2, 37 - lift, 4, 3);
      }
      p(shade, 32, 37, 41, 37, 45, 56 + sway * side, 34, 56 + sway * side);
      p(main, 34, 46, 42, 45, 44, 51 + sway * side, 35, 51 + sway * side);
    } else {
      // Ailes disjointes d'un astre éclaté.
      for (let k = 0; k < 3; k++) {
        const y = 12 + k * 13 - lift;
        p(
          shade,
          38,
          26 + k * 5,
          62 - k * 2,
          y,
          56 - k * 2,
          y + 12,
          42,
          41 + k * 3,
        );
        p(
          main,
          39,
          26 + k * 5,
          61 - k * 2,
          y,
          51 - k * 2,
          y + 13,
          42,
          36 + k * 4,
        );
        p(glow, 43, 26 + k * 5, 61 - k * 2, y, 53 - k * 2, y + 8);
      }
      p(shade, 32, 34, 43, 38, 39, 51, 32, 59);
      jewel(x(54), 35 - lift, 4);
    }
  }
  poly(ink, 17, 23, 30, 17, 47, 23, 43, 42, 32, 49, 21, 42);
  poly(main, 19, 25, 32, 18, 45, 25, 41, 39, 32, 46, 23, 39);
  poly(shade, 20, 28, 32, 34, 44, 28, 40, 39, 32, 45, 24, 39);
  jewel(32, 37, 5 + phase);
  poly(ink, 18, 15, 32, 5, 46, 15, 43, 26, 32, 32, 21, 26);
  for (const side of [-1, 1]) {
    const p = mirrored(side);
    p(main, 32, 8, 42, 12, 49, 3, 46, 18, 38, 21, 32, 17);
    p(glow, 36, 14, 48, 5, 44, 14);
    p(glow, 34, 23, 42, 20, 40, 24, 35, 25);
    p(light, 35, 23, 39, 22, 37, 24);
    if (phase) jewel(32 + side * 22, 10, phase + 1);
  }
  if (i === 0) jewel(32, 12, 5);
  if (i === 1) for (let k = 0; k < 3; k++) rect(glow, 28 + k * 4, 26, 2, 4);
  if (i === 2) {
    poly(glow, 32, 1, 37, 13, 32, 20, 27, 13);
    jewel(32, 12, 3, ink);
  }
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
    f === 7 ? 2 : f === 10 ? -2 : 0,
    f === 1 ? 1 : 0,
  );
}
