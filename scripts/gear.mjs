import { brush } from './figures.mjs';
const ink = '19162e',
  gold = 'f2b756',
  light = 'fff3c8',
  steel = '7492ad',
  white = 'efffff',
  leather = '864331';
// Les neuf armes pivotent toutes autour de la poignée centrale.
export function weapon(id, put) {
  const { rect, line, poly, mirrored, jewel, paint } = brush('55eaff');
  if (id === 2 || id === 3) {
    for (const side of [-1, 1]) {
      const y = 32 + side * (id === 2 ? 21 : 15);
      line(leather, 32, 32, 38, 32 + side * 10, 3);
      line(gold, 33, 32, 39, 32 + side * 10, 2);
      line(gold, 39, 32 + side * 10, 32, y, 2);
      line(white, 32, y, 27, 32);
    }
    if (id === 3) {
      rect(leather, 17, 29, 30, 7);
      rect(gold, 22, 30, 22, 2);
      rect(ink, 19, 32, 29, 2);
      rect(steel, 16, 30, 6, 6);
    }
    line(white, 23, 32, 48, 32);
    poly(white, 46, 28, 54, 32, 46, 37);
    poly(steel, 46, 32, 54, 32, 46, 37);
  } else if (id === 8) {
    poly(leather, 22, 22, 42, 19, 44, 40, 23, 44);
    rect(light, 24, 22, 17, 17);
    poly('682449', 24, 24, 44, 21, 44, 40, 24, 43);
    line(gold, 26, 25, 26, 40, 2);
    jewel(35, 32, 6);
  } else if (id === 7) {
    rect(leather, 24, 30, 13, 10);
    rect(gold, 24, 35, 13, 3);
    for (let i = 0; i < 4; i++) {
      rect(steel, 25 + i * 4, 25, 3, 9);
      rect(white, 25 + i * 4, 25, 3, 3);
    }
    jewel(32, 32);
  } else {
    rect(leather, 30, 17, 5, id === 4 || id === 5 ? 38 : 24);
    rect(gold, 31, 18, 1, id === 4 || id === 5 ? 36 : 20);
    if (id === 1) {
      poly(steel, 20, 7, 32, 12, 44, 5, 49, 15, 45, 24, 32, 19, 20, 22);
      poly(white, 43, 6, 47, 5, 51, 15, 46, 25, 43, 24, 47, 15);
      rect(gold, 29, 8, 7, 14);
      jewel(32, 15);
    } else if (id === 4 || id === 5) {
      for (const side of [-1, 1]) {
        mirrored(side)(gold, 32, 22, 41, 9, 40, 18, 34, 25);
        if (id === 5) mirrored(side)(light, 34, 13, 46, 8, 42, 15, 34, 18);
      }
      jewel(32, 13, 7, id === 4 ? '5edaff' : 'ff7d67');
      rect(gold, 30, 49, 5, 4);
    } else {
      const tip = id === 0 ? 2 : 11;
      poly(steel, 28, 25, 28, tip + 8, 32, tip, 37, tip + 8, 37, 25);
      poly(white, 28, 25, 28, tip + 8, 32, tip, 32, 25);
      line('3aaed4', 32, tip + 8, 32, 22);
      for (const side of [-1, 1])
        mirrored(side)(gold, 32, 24, 43, 20, 41, 26, 32, 28);
      jewel(32, 25, 3);
      rect(gold, 29, 38, 7, 3);
    }
  }
  paint(put, 0, 0, 0);
}
export function gear(kind, color, put) {
  const { rect, line, poly, mirrored, jewel, paint } = brush(color);
  if (kind < 4) {
    for (const s of [-1, 1]) {
      const p = mirrored(s);
      if (kind === 0) {
        p(steel, 39, 30, 47, 25, 53, 34, 44, 38, 39, 35);
        p(color, 40, 30, 47, 26, 52, 33, 43, 35);
        p(white, 40, 30, 47, 26, 49, 28, 42, 32);
        p(steel, 33, 38, 41, 33, 40, 39, 33, 42);
      } else if (kind === 1) {
        p(leather, 40, 30, 46, 28, 51, 35, 42, 37);
        p(color, 40, 30, 46, 28, 49, 32, 42, 34);
        p(gold, 35, 36, 43, 31, 43, 34, 35, 40);
      } else if (kind === 2) {
        p(color, 39, 34, 51, 26, 48, 34, 43, 36);
        p(light, 41, 33, 48, 29, 45, 33);
      } else {
        p(color, 37, 34, 46, 29, 50, 33, 43, 35, 39, 41);
        p(color, 35, 43, 39, 43, 46, 53, 40, 51);
        p(light, 36, 43, 38, 43, 43, 51);
      }
      p(color, 33, 38, 40, 33, 39, 37, 33, 41);
    }
  } else if (kind === 4) {
    for (const side of [-1, 1])
      mirrored(side)(color, 32, 14, 44, 10, 42, 14, 32, 18);
    jewel(32, 14, 4);
  } else if (kind === 5) {
    rect(steel, 43, 36, 8, 7);
    rect(color, 42, 35, 9, 4);
    rect(white, 43, 35, 5, 1);
  } else if (kind === 6) {
    poly(color, 26, 43, 38, 43, 36, 49, 32, 52, 28, 49);
    line(light, 29, 45, 35, 45);
  } else if (kind === 7) {
    rect(steel, 35, 50, 8, 5);
    rect(color, 34, 49, 9, 3);
    rect(light, 35, 49, 4, 1);
    rect(color, 40, 54, 5, 2);
  } else if (kind === 8) jewel(32, 36, 4);
  else if (kind === 9) jewel(17, 41, 2);
  else jewel(32, 32, 3);
  paint(put, 0, 0, 0);
}
