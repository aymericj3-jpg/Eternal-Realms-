import { it, expect } from 'vitest';
import {
  density,
  center,
  framing,
  worldPoint,
  inFrame,
} from '../src/ui/framing';
import { WIDTH, HEIGHT } from '../src/core/world';

it.each([
  [640, 360],
  [812, 375],
  [960, 432],
  [640, 320],
  [375, 812],
])('garde les proportions et les bords sur %i × %i', (w, h) => {
  const { zoomX, zoomY } = framing(w, h, 1);
  expect((zoomX * w) / WIDTH).toBeCloseTo((zoomY * h) / HEIGHT);
  expect(zoomX).toBeGreaterThanOrEqual(0.99999);
  expect(zoomY).toBeGreaterThanOrEqual(0.99999);
  for (const [size, zoom] of [
    [WIDTH, zoomX],
    [HEIGHT, zoomY],
  ]) {
    expect(center(0, size, zoom) - size / (2 * zoom)).toBeCloseTo(0);
    expect(center(size, size, zoom) + size / (2 * zoom)).toBeCloseTo(size);
  }
});
it('montre tout le terrain au minimum et borne le zoom maximal', () => {
  const f = framing(844, 390, 0);
  expect(f.zoomX).toBeLessThanOrEqual(1);
  expect(f.zoomY).toBeCloseTo(1);
  expect(center(12, WIDTH, f.zoomX)).toBe(WIDTH / 2);
  expect(framing(844, 390, 9).factor).toBe(2);
});
it('retrouve le marchand sous le doigt à droite de la ville', () => {
  const f = framing(812, 375, 2);
  const mid = center(615, WIDTH, f.zoomX);
  expect(worldPoint(812 * 0.8, 812, WIDTH, f.zoomX, mid)).toBeCloseTo(576);
});

it('préserve les silhouettes en bord de caméra et écarte les ennemis hors champ', () => {
  expect(inFrame(100, 180, 320, 180, 2, 2)).toBe(false);
  expect(inFrame(120, 180, 320, 180, 2, 2)).toBe(true);
  expect(inFrame(320, 25, 320, 180, 2, 2)).toBe(false);
  expect(inFrame(0, 0, 320, 180, 1, 1)).toBe(true);
});
it('conserve le même champ et le même point tactile en haute définition', () => {
  const f = framing(844, 390, 1.25);
  for (const ratio of [
    density('low', false),
    density('medium', false),
    density('high', false),
  ]) {
    expect((WIDTH * ratio) / (f.zoomX * ratio)).toBeCloseTo(WIDTH / f.zoomX);
    expect(
      worldPoint(675.2, 844, WIDTH * ratio, f.zoomX * ratio, 320),
    ).toBeCloseTo(worldPoint(675.2, 844, WIDTH, f.zoomX, 320));
  }
  expect(density('auto', true)).toBe(1);
  expect(density('high', true)).toBe(2);
});
