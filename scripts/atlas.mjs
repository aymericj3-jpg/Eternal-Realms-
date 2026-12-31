import { depths } from './depths.mjs';
import { guardian } from './guardians.mjs';
import { weapon, gear } from './gear.mjs';
// Dessin pixel par pixel, sans dépendance graphique. Chaque ligne contient 16 poses.
import { enemy } from './enemies.mjs';
import { figure } from './figures.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const data = (name) =>
  JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'));
const heroes = data('characters'),
  mobs = data('monsters'),
  zones = data('adventure').zones;
if (heroes.length !== 15 || mobs.length !== 6)
  throw Error('Vérifier la disposition des lignes de l’atlas');
const W = 1024,
  H = 2048,
  buf = Buffer.alloc((4 * W + 1) * H);
const ink = '#141726',
  snow = '#fff6d8',
  gold = '#ffd276',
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
    dx = dy = 0;
    if (row < 15 && frame >= 13) continue;
    shadow();
    const draw = row < heroes.length ? figure : enemy;
    draw(row, frame, put);
  }
function put(hex, x, y) {
  if (x < 0 || x >= 64 || y < 0 || y >= 64) return;
  buf.writeUInt32BE(
    parseInt(hex, 16) * 256 + 255,
    (row * 64 + y) * (4 * W + 1) + 1 + 4 * (frame * 64 + x),
  );
}
// Les colonnes inutilisées des héros accueillent les pièces d’armure.
const ranks = data('equipment').rarities;
for (let i = 0; i < 50; i++) {
  row = i < 45 ? Math.floor(i / 3) : 24;
  frame = i < 45 ? 13 + (i % 3) : 9 + i - 45;
  gear(Math.floor(i / 5), ranks[i % 5].color.slice(1), put);
}
row = 24;
for (frame = 0; frame < 9; frame++) weapon(frame, put);
for (const [i, z] of zones.slice(0, 6).entries()) {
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
      if (i < 5) {
        gear(10, ranks[i].color.slice(1), put);
        continue;
      }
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
function exportPng(path, height) {
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk(
        'IHDR',
        Buffer.concat([uint(W), uint(height), Buffer.from([8, 6, 0, 0, 0])]),
      ),
      chunk('IDAT', deflateSync(buf.subarray(0, (4 * W + 1) * height))),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
exportPng('public/atlas.png', H);
buf.fill(0);
for (row = 0; row < 3; row++)
  for (frame = 0; frame < 16; frame++) {
    shadow();
    guardian(row, frame, put);
  }
exportPng('public/guardians.png', 192);
buf.fill(0);
for (row = 0; row < 6; row++)
  for (frame = 0; frame < 16; frame++) {
    shadow();
    depths(row, frame, put);
  }
row = 6;
for (frame = 0; frame < 11; frame++) gear(frame, ranks[5].color.slice(1), put);
exportPng('public/depths.png', 448);
