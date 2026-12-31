import { mounts } from './guildArt';
import { paintRegional } from './regionalArt';
// Les poses sont peintes en pixels entiers, une seule fois pour le monde et le menu.
let sheet: HTMLCanvasElement | undefined;
const palettes = [
  [
    '#07151d',
    '#203039',
    '#36524b',
    '#588066',
    '#a8be77',
    '#ffe2a1',
    '#9dff65',
    '#faffce',
  ],
  [
    '#201126',
    '#442039',
    '#883246',
    '#ce6139',
    '#ffb854',
    '#ffe49a',
    '#52f5e1',
    '#d8ffff',
  ],
  [
    '#100f2a',
    '#20214c',
    '#37468b',
    '#587ed2',
    '#95cafe',
    '#deeaff',
    '#ffc850',
    '#fffbd3',
  ],
];
const masks = [
  [
    '000000',
    '003300',
    '024430',
    '023540',
    '123450',
    '012345',
    '012344',
    '001234',
    '001123',
    '011222',
    '012343',
    '012344',
    '001234',
    '001235',
    '000124',
    '000013',
    '000012',
    '000001',
  ],
  [
    '0000000',
    '0000111',
    '0001443',
    '0013541',
    '0124431',
    '0143321',
    '0142321',
    '0132231',
    '0123341',
    '0134431',
    '0135511',
    '0122124',
    '0012343',
    '0014321',
    '0001321',
    '0000124',
    '0000012',
    '0000001',
  ],
  [
    '00000001',
    '01000014',
    '01410145',
    '01341454',
    '01234432',
    '00122111',
    '00114554',
    '01452112',
    '01421667',
    '01321667',
    '00142112',
    '00134443',
    '00012321',
    '00123431',
    '00014314',
    '00013134',
    '00001123',
    '00000112',
  ],
];
export function beaconAtlas() {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 11 * 64;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  palettes.forEach((colors, row) => {
    for (let f = 0; f < 16; f++) {
      const cast = f === 8 || f === 9 || f === 15,
        attack = f === 6 || f === 7,
        fall = f === 11 || f === 12;
      const lift = cast ? -2 : f % 2 ? 1 : 0;
      ctx.save();
      ctx.translate(f * 32 + 16, row * 32 + 10 + lift);
      if (fall) {
        ctx.translate(0, f === 11 ? 7 : 13);
        ctx.scale(1, f === 11 ? 0.65 : 0.31);
        ctx.globalAlpha = f === 11 ? 0.8 : 0.52;
      }
      const rect = (
        x: number,
        y: number,
        w: number,
        h: number,
        color: number,
      ) => {
        ctx.fillStyle = f === 10 && color > 1 ? '#fff5db' : colors[color];
        ctx.fillRect(x, y, w, h);
      };
      const gem = (x: number, y: number) => {
        rect(x - 1, y, 3, 3, 6);
        rect(x, y - 1, 1, 5, 7);
      };
      for (let side = 0; side < 2; side++) {
        ctx.save();
        if (side) ctx.scale(-1, 1);
        if (row === 0) {
          // Bois ramifiés et lanternes du cerf.
          rect(-6, 8, 4, 10, 1);
          rect(-6, 11, 2, 6, 3);
          rect(-7, 17, 5, 2, 1);
          for (let k = 0; k < 8; k++) {
            rect(-5 - k, 2 - k, 4, 3, 1);
            rect(-4 - k, 2 - k, 2, 2, 4);
          }
          for (const x of [-12, -8, -5]) {
            const y = x === -12 ? -7 : x === -8 ? -6 : -4;
            rect(x, y, 2, 6, 4);
            rect(x, y, 1, 4, 5);
            gem(x, y);
          }
          rect(-13, 4, 7, 3, 1);
          rect(-11, 5, 5, 3, 3);
          rect(-10, 5, 3, 1, 5);
        } else if (row === 1) {
          // Pattes articulées et pinces de scarabée.
          for (let k = 0; k < 3; k++) {
            const x = -14 + k * 2,
              y = 3 + k * 5 + (attack ? -2 : 0);
            rect(x, y, 10, 3, 1);
            rect(x, y, 3, 5, 2);
            rect(x, y, 2, 3, 4);
            rect(x - 1, y + 4, 2, 2, 5);
          }
          for (let k = 0; k < 5; k++) rect(-5 - k, 3 - k * 2, 3, 4, 4);
          rect(-9, -5, 2, 4, 5);
          rect(-8, -6, 3, 2, 5);
        } else {
          // Grandes rémiges bleues bordées d’argent.
          for (let k = 0; k < 7; k++) {
            const y = 2 + k + (cast ? -5 : attack ? 2 : 0),
              x = -16 + k;
            rect(x, y, 2, 8, 1);
            rect(x + 1, y + 1, 2, 8, 2);
            rect(x, y, 2, 5, 3);
            rect(x, y, 1, 4, 5);
          }
        }
        const mask = masks[row];
        mask.forEach((line, y) => {
          for (let x = 0; x < line.length; x++)
            if (line[x] !== '0')
              rect(x - line.length, y, 1, 1, Number(line[x]));
        });
        if (row === 0) {
          rect(-5, 7, 5, 4, 1);
          rect(-4, 8, 3, 2, 6);
          rect(-3, 8, 1, 2, 7);
          rect(-2, 13, 2, 2, 1);
        }
        if (row === 1) {
          rect(-4, 4, 4, 3, 1);
          rect(-3, 5, 2, 1, 6);
          rect(-2, 8, 2, 3, 4);
        }
        if (row === 2) {
          rect(-1, 10, 1, 3, 6);
          rect(-2, 10, 1, 1, 7);
        }
        if (attack || cast || f >= 13) gem(-12, cast ? 0 : 10);
        ctx.restore();
      }
      ctx.restore();
    }
  });
  paintRegional(ctx);
  mounts(ctx);
  sheet = canvas;
  return sheet;
}
