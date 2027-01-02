import { grove } from './grove';
import type Phaser from 'phaser';
import scenery from '../data/scenery.json';

type Floor = Phaser.GameObjects.Graphics;
const ink = (hex: string) => parseInt(hex.slice(1), 16);

// La graine locale laisse intact le hasard du butin et des combats.
export function landscape(
  f: Floor,
  zone: number,
  room: number,
  tile: number,
  accent: number,
) {
  let seed = 873 + zone * 193 + room;
  function rand(span: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * span);
  }
  if (zone === 4) {
    const theme = scenery.rooms[room] ?? scenery.rooms[0],
      tint = ink(theme.color);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 20; i++) {
        const x = i * 32 + (j % 2) * 16,
          y = j * 24;
        f.fillStyle(tile, 0.42 + rand(5) / 10).fillRect(x, y, 31, 23);
        f.fillStyle(0xdac6ff, 0.12).fillRect(x + 1, y, 29, 1);
        if (!rand(5))
          f.lineStyle(1, 0x151020, 0.45)
            .lineBetween(x + 7, y, x + 13, y + 6)
            .lineBetween(x + 13, y + 6, x + 10, y + 11);
      }
    for (const x of [70, 570]) {
      f.fillStyle(0x171126, 0.65).fillRect(x - 19, 32, 38, 314);
      f.fillStyle(tint, 0.35)
        .fillRect(x - 16, 32, 2, 314)
        .fillRect(x + 14, 32, 2, 314);
      for (let y = 53; y < 344; y += 36)
        f.lineStyle(2, tint, 0.48).strokeTriangle(
          x - 8,
          y + 5,
          x,
          y - 6,
          x + 8,
          y + 5,
        );
    }
    f.fillStyle(0x150f24, 0.32).fillCircle(320, 180, 112);
    f.lineStyle(2, tint, 0.37)
      .strokeCircle(320, 180, 118)
      .strokeCircle(320, 180, 112)
      .strokeCircle(320, 180, 44);
    for (let i = 0; i < theme.points; i++) {
      const a = (i * 2 * Math.PI) / theme.points,
        dx = Math.sin(a),
        dy = -Math.cos(a);
      f.fillStyle(tint, 0.16).fillTriangle(
        320 + dx * 102,
        180 + dy * 102,
        320 + dx * 44 - dy * 12,
        180 + dy * 44 + dx * 12,
        320 + dx * 44 + dy * 12,
        180 + dy * 44 - dx * 12,
      );
      f.lineStyle(2, tint, 0.5).lineBetween(
        320 + dx * 62,
        180 + dy * 62,
        320 + dx * 96,
        180 + dy * 96,
      );
      const x = 320 + dx * 115,
        y = 180 + dy * 115;
      f.fillStyle(tint, 0.82)
        .fillTriangle(x - 4, y, x, y - 7, x + 4, y)
        .fillTriangle(x - 4, y, x, y + 7, x + 4, y);
    }
    return;
  }
  if (zone >= 9) {
    // Les décors du troisième acte sont précalculés lors de l’entrée en zone.
    if (zone === 9) {
      for (let i = 0; i < 110; i++) {
        const x = rand(640),
          y = rand(360);
        f.fillStyle(tile, 0.6).fillEllipse(x, y, 28 + rand(64), 6 + rand(12));
        f.fillStyle(accent, 0.24).fillRect(x, y, rand(14) + 5, 1);
        if (i % 4 === 0)
          f.fillStyle(0x507e47)
            .fillEllipse(x, y, 13, 7)
            .fillStyle(0xffcf9a)
            .fillRect(x, y - 3, 3, 3);
      }
    } else if (zone === 10) {
      for (let i = 0; i < 12; i++) {
        for (let x = 0; x < 640; x += 4) {
          const y = Math.round(i * 34 + 12 * Math.sin(x / 65 + i));
          f.fillStyle(tile, 0.65)
            .fillRect(x, y, 4, 16)
            .fillStyle(accent, 0.4)
            .fillRect(x, y, 4, 2);
        }
      }
    } else {
      for (let y = 0; y < 360; y += 24)
        for (let x = 0; x < 660; x += 32)
          f.fillStyle(tile, 0.38 + rand(5) * 0.09).fillRect(
            x - (y % 48 ? 16 : 0),
            y,
            31,
            23,
          );
      for (const r of [43, 48, 110, 114, 148])
        f.lineStyle(2, accent, 0.32).strokeCircle(320, 180, r);
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12;
        f.lineStyle(2, accent, 0.45).lineBetween(
          320 + Math.cos(a) * 115,
          180 + Math.sin(a) * 115,
          320 + Math.cos(a) * (k % 3 ? 120 : 144),
          180 + Math.sin(a) * (k % 3 ? 120 : 144),
        );
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = 32 + (i % 8) * 82,
        y = i < 8 ? 42 + rand(26) : 321 + rand(27);
      f.fillStyle(0x080e21, 0.55).fillEllipse(x, y, 50, 14);
      if (zone === 9) {
        f.fillStyle(0x1a1b24)
          .fillRect(x - 4, y - 42, 8, 44)
          .fillRect(x - 5, y - 39, 24, 4);
        f.fillStyle(0x516253).fillRect(x - 2, y - 36, 2, 32);
        f.fillStyle(accent, 0.13)
          .fillCircle(x + 13, y - 22, 17)
          .fillStyle(0xfde397)
          .fillRect(x + 9, y - 29, 8, 12)
          .fillStyle(0xfffadc)
          .fillRect(x + 11, y - 27, 3, 8);
        for (let n = -2; n <= 2; n++)
          f.fillStyle(0x487440).fillTriangle(
            x + n * 4,
            y,
            x + n * 8,
            y - 15 - rand(9),
            x + n * 4 + 4,
            y,
          );
      } else if (zone === 10) {
        for (let n = -1; n <= 1; n++) {
          const u = x + n * 11,
            h = 18 + rand(24);
          f.fillStyle(0xd77654)
            .fillTriangle(u - 10, y, u + n * 6, y - h, u + 9, y)
            .fillStyle(accent)
            .fillTriangle(u - 10, y, u + n * 6, y - h, u, y - 5);
          f.fillStyle(0xffefd0).fillRect(u + n * 6 - 1, y - h, 3, 5);
        }
      } else {
        f.fillStyle(0x141733)
          .fillRect(x - 12, y - 38, 24, 38)
          .fillStyle(0x586094)
          .fillRect(x - 9, y - 36, 5, 34)
          .fillRect(x - 14, y - 39, 28, 5);
        f.fillStyle(accent, 0.16)
          .fillCircle(x, y - 36, 18)
          .fillStyle(accent)
          .fillTriangle(x - 6, y - 38, x, y - 50, x + 6, y - 38);
      }
    }
    return;
  }
  if (zone >= 6) {
    // L’arène centrale reste dégagée. Les reliefs sont peints une seule fois.
    for (let i = 0; i < 130; i++) {
      const x = rand(640),
        y = rand(360);
      if (zone === 6) {
        f.fillStyle(tile, 0.84).fillEllipse(x, y, rand(76) + 23, rand(17) + 4);
        f.fillStyle(accent, 0.48)
          .fillRect(x, y, 9 + rand(14), 1)
          .fillRect(x - 4, y + 2, 4, 1);
      } else if (zone === 7) {
        const u = (i % 13) * 50,
          v = Math.floor(i / 13) * 36;
        f.fillStyle(tile, 0.35 + rand(5) * 0.11).fillRect(u, v, 48, 34);
        f.fillStyle(accent, 0.35)
          .fillRect(u + 4, v + 3, 2, 2)
          .fillRect(u + 42, v + 3, 2, 2);
      } else {
        f.fillStyle(tile, 0.48).fillEllipse(x, y, rand(80) + 10, 24);
        f.fillStyle(accent, 0.8)
          .fillRect(x, y, 1, 3)
          .fillRect(x - 1, y + 1, 3, 1);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = 24 + (i % 9) * 74,
        y = i < 9 ? 44 + rand(31) : 290 + rand(36);
      f.fillStyle(0x110e25, 0.6).fillEllipse(x, y, 44, 12);
      if (zone === 6) {
        f.fillStyle(0x387a88).fillEllipse(x, y - 4, 38, 12);
        for (let k = -1; k <= 1; k++) {
          const h = 12 + rand(21),
            u = x + k * 9;
          f.fillStyle(k === 0 ? 0xff9187 : 0xffc19b)
            .fillRect(u, y - h, 4, h)
            .fillRect(u - 5, y - h + 5, 6, 3)
            .fillRect(u - 5, y - h, 3, 6);
        }
        f.fillStyle(0xfff0c4).fillCircle(x - 7, y, 3);
      } else if (zone === 7) {
        f.fillStyle(0x250f20).fillRect(x - 15, y - 35, 30, 35);
        f.fillStyle(0x99504b)
          .fillRect(x - 18, y - 37, 36, 6)
          .fillRect(x - 18, y - 5, 36, 6);
        for (let k = -1; k <= 1; k++)
          f.fillStyle(accent)
            .fillRect(x + k * 7 - 2, y - 25, 4, 15)
            .fillStyle(0xffe890)
            .fillRect(x + k * 7 - 2, y - 16, 4, 6);
      } else {
        f.fillStyle(0x18152b).fillTriangle(
          x - 23,
          y - 13,
          x + 23,
          y - 13,
          x + 4,
          y + 18,
        );
        f.fillStyle(0x865da9).fillEllipse(x, y - 13, 46, 12);
        f.fillStyle(accent)
          .fillTriangle(x - 9, y - 20, x, y - 46, x + 9, y - 20)
          .fillTriangle(x - 9, y - 20, x, y - 10, x + 9, y - 20);
        f.fillStyle(0x8857d4).fillTriangle(x, y - 42, x + 8, y - 20, x, y - 12);
      }
    }
    f.lineStyle(2, accent, 0.29)
      .strokeCircle(320, 180, 110)
      .strokeCircle(320, 180, 103);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        x = 320 + 106 * Math.cos(a),
        y = 180 + 106 * Math.sin(a);
      f.fillStyle(accent, 0.65).fillCircle(x, y, 4);
    }
    return;
  }
  const path = ink(scenery.paths[zone]);
  for (let i = 0; i < 150; i++) {
    const x = rand(640),
      y = rand(360),
      w = rand(40) + 10;
    f.fillStyle(tile, 0.6).fillEllipse(x, y, w * 2, w);
    if (zone === 2 || zone === 3)
      f.fillStyle(accent, 0.24)
        .fillRect(x, y, w, 2)
        .fillRect(x + w, y + 2, 9, 2);
  }
  for (let x = 0; x < 640; x += 4) {
    const y =
        178 + Math.round(28 * Math.sin(x / 86 + zone) + 7 * Math.cos(x / 27)),
      w = 19 + rand(6);
    f.fillStyle(0x241d28, 0.16).fillRect(x, y - w - 3, 4, w * 2 + 6);
    f.fillStyle(path, 0.47).fillRect(x, y - w, 4, 2 * w);
    f.fillStyle(path, 0.45).fillRect(x, y + rand(32) - 16, 4 + rand(6), 2);
    f.fillStyle(tile, 0.75).fillRect(x, y + w - rand(6), 6, 4);
  }
  for (let i = 0; i < 110; i++) {
    const x = rand(640),
      y = rand(2) * 226 + rand(115);
    f.fillStyle(0x142232, 0.32).fillEllipse(x, y, 14, 4);
    if (i % 5 === 0) {
      f.fillStyle(0x34404c, 0.75).fillRect(x - 5, y - 4, 10, 5);
      f.fillStyle(zone === 3 ? 0xf0ffff : accent, 0.76)
        .fillRect(x - 4, y - 6, 7, 3)
        .fillRect(x - 5, y - 4, 3, 2);
    } else if (zone < 2) {
      f.fillStyle(accent, 0.67)
        .fillRect(x, y - 6, 2, 6)
        .fillRect(x - 3, y - 3, 3, 2)
        .fillRect(x + 2, y - 4, 3, 2);
      if (i % 3 === 0)
        f.fillStyle(zone ? 0x72e6cd : i % 2 ? 0xffce68 : 0xffefda).fillRect(
          x - 1,
          y - 8,
          4,
          3,
        );
    } else if (zone === 2) {
      f.fillStyle(path, 0.68)
        .fillRect(x - 6, y - 2, 10, 2)
        .fillRect(x + 5, y, 6, 2);
    } else
      f.fillStyle(accent, 0.66)
        .fillRect(x - 6, y - 3, 11, 4)
        .fillRect(x - 2, y - 5, 6, 2);
  }
  // Dalles usées et reflets sur le sentier, en dehors des repères de combat.
  for (let x = 0; x < 640; x += 8) {
    const y =
      178 + Math.round(28 * Math.sin(x / 86 + zone) + 7 * Math.cos(x / 27));
    const v = y + rand(33) - 16,
      w = 4 + rand(8);
    f.fillStyle(0x1e1b31, 0.23).fillRect(x, v + 2, w, 3);
    f.fillStyle(path, 0.68)
      .fillRect(x, v, w, 3)
      .fillStyle(0xffefd0, 0.45)
      .fillRect(x + 1, v, w - 2, 1);
    if (zone < 2) {
      const edge = y + (rand(2) ? 1 : -1) * (23 + rand(6));
      f.fillStyle(0x1b3828, 0.6).fillRect(x - 2, edge, 7, 2);
      f.fillStyle(zone ? 0x5da891 : 0x98be53, 0.8)
        .fillRect(x, edge - 4, 2, 5)
        .fillRect(x + 2, edge - 2, 2, 2);
    }
  }
  if (zone < 2) {
    grove(f, zone, rand);
    return;
  }
  // Petits reliefs sur les bords pour dégager la piste centrale.
  for (let i = 0; i < 14; i++) {
    const x = 28 + (i % 7) * 92 + rand(30),
      y = i < 7 ? 52 + rand(45) : 273 + rand(36);
    f.fillStyle(0x142230, 0.38).fillEllipse(x, y, 36, 9);
    if (zone === 3) {
      for (const d of [-9, 8, 0]) {
        const h = d ? 12 : 26;
        f.fillStyle(0x5ec5ed).fillTriangle(
          x + d - 6,
          y,
          x + d,
          y - h,
          x + d + 6,
          y,
        );
        f.fillStyle(0xd7ffff).fillTriangle(
          x + d - 6,
          y,
          x + d,
          y - h,
          x + d,
          y - 4,
        );
      }
    } else if (zone === 2) {
      f.fillStyle(0x255047)
        .fillRect(x - 4, y - 23, 9, 24)
        .fillRect(x - 12, y - 17, 5, 11)
        .fillRect(x - 10, y - 10, 9, 5)
        .fillRect(x + 2, y - 14, 10, 5)
        .fillRect(x + 8, y - 20, 5, 9);
      f.fillStyle(0x83a962)
        .fillRect(x - 3, y - 22, 3, 21)
        .fillRect(x + 8, y - 19, 2, 8);
      f.fillStyle(0xff9371).fillRect(x - 2, y - 26, 5, 4);
    }
  }
}
