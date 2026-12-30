// Dessin pixel par pixel, sans dépendance graphique. Chaque ligne contient 16 poses.
import { figure } from './figures.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const data = (name) =>
  JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'));
const heroes = data('characters'),
  mobs = data('monsters'),
  zones = data('adventure').zones;
const W = 1024,
  H = 2048,
  buf = Buffer.alloc((4 * W + 1) * H);
const ink = '#141726',
  snow = '#fff6d8',
  gold = '#ffd276',
  steel = '#a7c7db',
  skin = '#ffbf86',
  red = '#ff6352';
let row = 0,
  frame = 0,
  dx = 0,
  dy = 0;
function rect(c, x, y, w = 1, h = 1, a = 255) {
  const rgb = parseInt(c.slice(1), 16);
  for (let j = y + dy; j < y + dy + h; j++)
    for (let i = x + dx; i < x + dx + w; i++) {
      if (i < 0 || j < 0 || i > 31 || j > 31) continue;
      for (let k = 0; k < 2; k++) {
        const p =
          (row * 64 + 2 * j + k) * (4 * W + 1) + 1 + 4 * (frame * 64 + 2 * i);
        buf.writeUInt32BE(rgb * 256 + a, p);
        buf.writeUInt32BE(rgb * 256 + a, p + 4);
      }
    }
}
function oval(c, x, y, w, h, a = 255) {
  for (let j = -h; j <= h; j++) {
    const k = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)));
    rect(c, x - k, y + j, k * 2 + 1, 1, a);
  }
}
function box(c, x, y, w, h) {
  rect(ink, x - 1, y - 1, w + 2, h + 2);
  rect(c, x, y, w, h);
}
function shade(c, f) {
  return (
    '#' +
    c
      .slice(1)
      .match(/../g)
      .map((s) =>
        Math.round(parseInt(s, 16) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function shadow() {
  oval(ink, 15, 26, 12, 4, 36);
  oval(ink, 15, 26, 10, 3, 68);
  oval(ink, 15, 26, 7, 2, 100);
}
for (row = 0; row < 24; row++)
  for (frame = 0; frame < 16; frame++) {
    const hero = heroes[row],
      mob = mobs[row - 15],
      boss = row >= 21;
    const c =
        hero?.color ??
        mob?.color ??
        ['#eca047', '#f25362', '#58d6ce'][row - 21],
      dark = shade(c, 0.46),
      mid = shade(c, 0.72);
    const hit = frame === 10,
      cast = frame === 8 || frame === 9,
      strike = frame === 7,
      walk = frame >= 2 && frame <= 5,
      step = walk ? [1, 0, -1, 0][frame - 2] : 0;
    dx = dy = 0;
    shadow();
    if (hero) {
      figure(row, frame, (hex, x, y) => {
        if (x < 0 || x >= 64 || y < 0 || y >= 64) return;
        buf.writeUInt32BE(
          parseInt(hex, 16) * 256 + 255,
          (row * 64 + y) * (4 * W + 1) + 1 + 4 * (frame * 64 + x),
        );
      });
      continue;
    }
    dx = hit ? -2 : strike ? 2 : frame === 6 ? -1 : 0;
    dy = frame === 1 || step || frame === 6 ? 1 : frame === 9 ? -2 : 0;
    if (frame === 11) dy = 4;
    if (frame === 12) {
      oval(ink, 15, 24, 10, 3);
      rect(dark, 7, 22, 17, 3);
      rect(c, 9, 22, 8);
      rect(gold, 18, 23, 2, 2);
      continue;
    }
    const eye = hit ? red : boss ? gold : snow;
    if (row === 17 || row === 18) {
      const bone = row === 18,
        hood = [4, 5, 12, 14, 17].includes(row),
        plate = [0, 1, 3, 6].includes(row),
        robe = [7, 8, 9, 10, 11, 14].includes(row);
      const face = bone ? snow : hood ? ink : skin;
      // Cape, bottes, plastron et ceinture.
      box(dark, 9, 14, 13, 10);
      rect(mid, 9, 14, 2, 8);
      for (const side of [-1, 1]) {
        const x = side < 0 ? 10 : 17;
        box('#473343', x, 22 + step * side, 4, 4);
        rect('#ad7654', x, 24 + step * side, 4);
      }
      box(robe ? mid : dark, 11, 14, 9, 8);
      rect(c, 11, 14, 7, 5);
      rect(snow, 12, 15, 4);
      if (robe) {
        rect(mid, 10, 19, 11, 5);
        rect(gold, 10, 23, 11);
        rect(dark, 14, 19, 2, 4);
      }
      rect(ink, 10, 19, 11, 2);
      rect(gold, 14, 19, 3, 2);
      for (const x of [7, 20]) {
        box(plate ? steel : mid, x, 14, 4, 4);
        rect(c, x, 14, 4);
        box(skin, x + 1, 18, 2, 2);
      }
      // Tête et coiffure propres à chaque silhouette.
      oval(ink, 15, 10, 7, 6);
      rect(face, 10, 8, 11, 6);
      rect(face, 12, 13, 7, 2);
      rect(hood || bone ? eye : ink, 12, 11, 2, 2);
      rect(hood || bone ? eye : ink, 18, 11, 2, 2);
      if (bone) {
        rect(ink, 11, 10, 3, 3);
        rect(ink, 17, 10, 3, 3);
        rect(ink, 15, 13);
      } else {
        const hair = plate
          ? steel
          : hood
            ? mid
            : ['#722f36', '#623549', '#bc5530', '#fff3ba', '#76433f'][row % 5];
        oval(hair, 15, 8, 6, 3);
        rect(hair, 9, 9, 2, 5);
        rect(hair, 20, 9, 2, 4);
        rect(c, 10, 8, 11);
        rect(snow, 12, 6, 4);
        if (plate) {
          rect(ink, 10, 10, 11, 3);
          rect(eye, 12, 11, 2);
          rect(eye, 17, 11, 2);
          rect(steel, 15, 8, 1, 6);
          rect(c, 14, 2, 3, 5);
          rect(mid, 11, 2, 4, 2);
        }
        if (hood) {
          rect(mid, 12, 4, 7, 3);
          rect(c, 14, 3, 3, 3);
          rect(c, 11, 13, 9, 2);
        }
        if (robe && row !== 11) {
          for (let j = 0; j < 7; j++)
            rect(j === 6 ? gold : mid, 17 - j, 2 + j, 2 + j * 2);
          box(c, 7, 8, 17, 2);
          rect(snow, 9, 8, 7);
        }
        if (row === 11 || row === 3) {
          rect(gold, 8, 6, 15);
          rect(gold, 15, 4, 1, 5);
        }
        if (row === 2 || row === 5) {
          for (const x of [8, 21]) {
            box(gold, x, 5, 2, 4);
            rect(snow, x, 3, 2, 3);
          }
        }
        if (row === 13) {
          rect(red, 9, 9, 12, 2);
          rect(red, 4, 10, 6, 2);
        }
      }
      if (row === 0 || row === 1 || row === 3) {
        box('#566486', 5, 15, 7, 7);
        rect(gold, 5, 15, 7);
        rect(gold, 8, 16, 1, 6);
        rect(steel, 6, 17, 5);
      }
      if (row === 0) {
        rect(red, 14, 2, 3, 5);
        rect(red, 10, 2, 5, 2);
        rect(red, 9, 3, 2, 4);
      }
      if (row === 1) {
        rect(steel, 10, 12, 11, 3);
        for (let i = 12; i < 20; i += 2) rect(ink, i, 13, 1, 2);
      }
      if (row === 4) {
        rect(gold, 8, 4, 2, 5);
        rect(snow, 7, 3, 2, 3);
      }
      if (row === 6) {
        box('#815033', 10, 7, 10, 2);
        rect(gold, 12, 7, 2, 2);
        rect(gold, 17, 7, 2, 2);
      }
      if (row === 8) {
        oval(red, 15, 5, 4, 3);
        rect(gold, 14, 2, 2, 5);
        rect(snow, 15, 4, 2, 3);
      }
      if (row === 9) {
        for (const x of [9, 14, 19]) {
          rect(c, x, 3, 2, 5);
          rect(snow, x, 2, 1, 4);
        }
      }
      if (row === 10) {
        rect(gold, 20, 4, 2, 5);
        rect(gold, 22, 3, 2, 3);
        rect(snow, 23, 2, 2, 2);
      }
      if (row === 12) {
        rect(ink, 10, 13, 10, 3);
        rect(c, 3, 14, 8, 2);
      }
      if (row === 14) {
        box(snow, 12, 6, 6, 4);
        rect(ink, 13, 8, 2);
        rect(ink, 17, 8, 2);
      }
      if (row === 12 || bone) box(steel, 6, 11, 1, 7);
    } else if (row === 15) {
      oval(ink, 15, 19, 11, 7);
      oval(mid, 15, 19, 10, 6);
      oval(c, 14, 17, 8, 5);
      rect(snow, 10, 14, 4, 2);
      rect(ink, 13, 18, 2, 3);
      rect(ink, 19, 18, 2, 3);
    } else if (row === 16) {
      oval(ink, 14, 19, 11, 6);
      oval(mid, 13, 18, 10, 4);
      for (const x of [7, 19])
        box(dark, x, 21 + (x === 7 ? step : -step), 3, 5);
      for (let i = 0; i < 5; i++) {
        rect(c, 2 + i, 11 + i, 2, 5);
        rect(c, 14 + i, 8 + i, 2, 6);
        rect(c, 23 - i, 8 + i, 2, 6);
      }
      box(c, 14, 13, 10, 8);
      rect(ink, 16, 15, 2, 2);
      rect(ink, 22, 15, 2, 2);
      rect(snow, 19, 18, 7, 3);
      rect(ink, 24, 17, 3, 2);
      rect(snow, 21, 21, 1, 2);
    } else if (row === 19) {
      oval(dark, 15, 15, 9, 9, 135);
      oval(c, 15, 15, 6, 7);
      oval(ink, 15, 16, 5, 4);
      rect(eye, 12, 15, 2, 2);
      rect(eye, 17, 15, 2, 2);
      for (let i = 0; i < 4; i++)
        rect(c, 10 + 3 * i, 6 + ((i + frame) % 4), 2, 6);
    } else {
      for (const x of [8, 17])
        box(dark, x, 21 + (x === 8 ? step : -step), 5, 5);
      box(dark, 7, 10, 16, 12);
      rect(mid, 8, 11, 13, 8);
      rect(c, 9, 11, 9, 2);
      for (const x of [3, 22]) {
        box(mid, x, 12, 5, 9);
        rect(c, x, 12, 5, 3);
        rect(dark, x, 17, 5, 2);
      }
      box(ink, 10, 6, 10, 7);
      rect(c, 10, 6, 10, 2);
      rect(eye, 11, 10, 3, 2);
      rect(eye, 16, 10, 3, 2);
      oval(gold, 15, 17, 2, 2);
      rect(snow, 15, 16, 1, 3);
      if (boss) {
        const phase = Math.max(0, frame - 13);
        for (const x of [6, 21]) {
          box(gold, x, 3, 2, 7);
          rect(snow, x, 2, 2, 2);
          rect(c, x - 2, 7, 6, 2);
        }
        rect(gold, 10, 5, 10);
        rect(c, 14, 2, 2, 4);
        if (frame === 9) {
          rect(ink, 11, 13, 9, 5);
          rect(snow, 12, 13, 7);
          rect(red, 13, 16, 5);
        }
        for (let j = 0; j <= phase; j++) {
          rect(eye, 4 + j * 4, 4 - j * 2, 2, 2);
          rect(eye, 25 - j * 4, 4 - j * 2, 2, 2);
        }
      }
    }
    if (strike || cast) {
      for (let j = 0; j < 7; j++)
        rect(j % 2 ? snow : c, 22 + j, cast ? 8 - j : 11 + j, 2, 2);
    }
    if (hit) rect(red, 6, 13, 18, 2, 130);
    if (frame === 11) rect(ink, 6, 18, 19, 4);
  }
// Armes sur une ligne séparée pour permettre les changements en jeu.
row = 24;
dx = dy = 0;
for (frame = 0; frame < 9; frame++) {
  if (frame === 2 || frame === 3) {
    for (let j = 0; j < 13; j++) {
      const x = 14 + Math.round(4 * Math.sin((j * Math.PI) / 12));
      rect(gold, x, 9 + j, 2);
      rect(snow, 14, 9 + j);
    }
    rect(steel, 11, 15, 12);
    if (frame === 3) box('#87512e', 10, 14, 10, 2);
  } else if (frame === 8) {
    box('#803758', 12, 10, 8, 10);
    rect(snow, 12, 10, 7);
    rect(gold, 15, 13, 2, 4);
    rect(gold, 14, 14, 4);
  } else if (frame === 7) {
    box('#854329', 13, 12, 5, 5);
    rect(gold, 13, 12, 5, 2);
  } else {
    box('#98542f', 15, 9, 1, 13);
    if (frame === 1) {
      box(steel, 12, 6, 7, 5);
      rect(snow, 18, 6, 2, 6);
    } else if (frame === 4 || frame === 5) {
      oval(gold, 15, 8, 3, 3);
      oval('#41cdea', 15, 7, 2, 2);
      rect(snow, 14, 6, 2);
      if (frame === 5) rect(gold, 10, 8, 11);
    } else {
      box(steel, 14, frame === 6 ? 10 : 4, 3, frame === 6 ? 6 : 12);
      rect(snow, 15, frame === 6 ? 10 : 4, 1, 12);
      rect(gold, 12, 16, 7, 2);
    }
  }
}
for (const [i, z] of zones.entries()) {
  row = 25 + i;
  const [base, tile, accent] = z.colors;
  for (frame = 0; frame < 16; frame++) {
    const wind = frame % 2;
    if (i === 5 && frame < 5) {
      // Port-Aube : colombages, vitrines éclairées et auvents aux couleurs des métiers.
      const cloth = ['#338f87', '#b6453b', '#79539f', '#3676a5', '#aa663a'][
        frame
      ];
      const oak = '#613639',
        light = '#c58350';
      box(oak, 3, 10, 26, 18);
      rect('#d09863', 4, 13, 24, 13);
      rect('#855047', 3, 24, 26, 3);
      rect(ink, 12, 16, 8, 12);
      rect('#342638', 13, 17, 6, 9);
      rect('#50313a', 14, 17, 1, 9);
      for (const x of [3, 10, 20, 27]) {
        rect(oak, x, 11, 2, 16);
        rect(light, x, 15, 1, 10);
        rect(ink, x, 25, 2, 2);
      }
      for (const x of [5, 22]) {
        box('#d57836', x, 17, 5, 6);
        rect('#ffd677', x, 18, 5, 5);
        rect('#fff6b8', x, 19, 4, 3);
        rect(oak, x + 2, 17, 1, 6);
        rect(oak, x, 20, 5, 1);
        rect(light, x - 1, 23, 7, 1);
        rect('#21413b', x, 23, 5, 2);
        for (let j = 0; j < 3; j++)
          rect(j === 1 ? red : '#7cb34c', x + 2 * j, 22 + (j % 2), 1, 2);
      }
      box(oak, 22, 2, 3, 6);
      rect(light, 22, 2, 4, 1);
      for (let j = 0; j < 9; j++) {
        rect(ink, 5 - Math.floor(j / 2), 3 + j, 22 + 2 * Math.floor(j / 2), 2);
        rect(
          j % 2 ? '#373451' : '#5b5573',
          6 - Math.floor(j / 2),
          3 + j,
          20 + 2 * Math.floor(j / 2),
        );
        for (let k = 6 + (j % 4); k < 26; k += 5) rect('#807390', k, 3 + j, 1);
      }
      rect(gold, 6, 3, 20, 1);
      rect(ink, 1, 11, 30, 4);
      for (let j = 0; j < 7; j++) {
        const x = 2 + j * 4,
          dy = j % 2;
        const tint = dy ? '#ffe1aa' : cloth;
        rect(shade(tint, 0.64), x, 11, 4, 5);
        rect(tint, x, 11, 3, 4);
        rect(shade(tint, 0.8), x, 14, 4, 1);
        rect(ink, x + 1, 16, 2, 1);
      }
      box(oak, 13, 6, 6, 5);
      rect('#39283e', 14, 6, 4, 5);
      rect(gold, 15, 6, 2, 5);
      rect(gold, 14, 7, 4, 3);
      rect(cloth, 15, 7, 2, 2);
      rect('#422733', 10, 27, 12, 2);
      rect(light, 11, 27, 10);
      rect('#42313c', 9, 29, 14);
      rect('#907059', 10, 28, 12);
    } else if (frame < 4) {
      shadow();
      box('#713f36', 13, 17, 5, 11);
      for (let n = 0; n < 3; n++) {
        const x = 15 + (n === 2 ? wind : 0),
          y = 18 - n * 6,
          w = 12 - n * 3;
        oval(ink, x, y, w, 6);
        oval(shade(tile, 0.8), x, y - 1, w - 1, 5);
        oval(tile, x - 1, y - 2, w - 2, 4);
        rect(accent, x - 3, y - 5, 4);
        rect(accent, x - 5, y - 4, 2);
      }
    } else if (frame < 8) {
      for (let n = 0; n < 5; n++) {
        rect(shade(tile, 0.68), 10 + n * 3, 19 - (n % 3), 2, 5);
        rect(accent, 9 + n * 3 + wind, 18 - (n % 3), 2, 3);
      }
      rect(gold, 12, 16, 2, 2);
      rect(snow, 21, 19, 2, 2);
    } else if (frame < 12) {
      box('#693e36', 14, 14, 3, 13);
      rect(gold, 12, 15, 7, 2);
      oval(red, 15, 12, 4, 5);
      rect(red, 15 + wind, 4 - wind, 2, 6);
      oval(gold, 15, 12, 3, 4);
      rect(snow, 14, 12, 2, 3);
    } else if (frame < 14) {
      rect('#235771', 0, 0, 32, 32);
      for (let j = 0; j < 7; j++)
        rect(
          j % 3 ? '#3b8795' : '#84d9c8',
          (j * 13 + wind * 3) % 25,
          4 * j + 2,
          6,
          1,
        );
      rect(base, 0, 0, 32, 2);
      rect(tile, 0, 2, 32, 2);
    } else if (frame === 14) {
      box('#ad7853', 3, 10, 26, 17);
      rect(ink, 12, 17, 7, 11);
      rect(gold, 5, 16, 4, 5);
      rect(gold, 22, 16, 4, 5);
      for (let j = 0; j < 12; j++) {
        rect(ink, 2 - (j % 2), 3 + j, 28, 2);
        rect(j % 3 ? '#a44739' : '#e17d48', 2, 3 + j, 27);
        rect(gold, 6 + (j % 4), 3 + j, 1);
      }
    } else {
      rect(base, 0, 0, 32, 32);
      for (let j = 0; j < 32; j += 8)
        for (let k = -8; k < 32; k += 16) {
          const x = k + (j % 16);
          rect(tile, x, j, 15, 7);
          rect(base, x, j, 2, 1);
          rect(base, x + 13, j + 6, 2, 1);
        }
    }
  }
}
// Familiers et glyphes de compétence.
row = 31;
for (frame = 0; frame < 3; frame++) {
  const c = ['#ef8845', '#dbc198', '#9bd1e7'][frame];
  oval(ink, 15, 20, 10, 3, 90);
  oval(ink, 15, 14, 9, 7);
  oval(c, 15, 14, 8, 6);
  for (const x of [8, 19]) {
    if (frame !== 1) {
      box(c, x, 6, 3, 5);
      rect(ink, x + 1, 4, 2, 2);
    }
    oval(snow, x + 2, 15, 3, 3);
    rect(ink, x + 2, 14, 2, 2);
  }
  rect(ink, 14, 16, 3, 2);
}
for (frame = 3; frame < 16; frame++) {
  const c = [gold, '#86d2ed', '#86e6aa', '#cf8cfa', red][frame % 5];
  oval(ink, 15, 15, 14, 14);
  oval(shade(c, 0.45), 15, 15, 12, 12);
  for (let i = 0; i < 9; i++) {
    const w = frame % 3 === 0 ? i : frame % 3 === 1 ? 8 - i : Math.floor(i / 2);
    rect(c, 15 - w, 6 + i, 1 + w * 2, 2);
    rect(c, 15 - w, 23 - i, 1 + w * 2, 2);
  }
  rect(snow, 14, 10, 3, 10);
  rect(snow, 10, 14, 11, 2);
}
// PNG RGBA sans filtre, à reconstruire avec Node 22.
function uint(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(v);
  return b;
}
function chunk(name, payload) {
  const b = Buffer.concat([Buffer.from(name), payload]);
  return Buffer.concat([uint(payload.length), b, uint(crc32(b))]);
}
writeFileSync(
  'public/atlas.png',
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk(
      'IHDR',
      Buffer.concat([uint(W), uint(H), Buffer.from([8, 6, 0, 0, 0])]),
    ),
    chunk('IDAT', deflateSync(buf)),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);
