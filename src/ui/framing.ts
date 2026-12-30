import { WIDTH, HEIGHT } from '../core/world';

// Le zoom à 100 % remplit le téléphone. Le minimum montre la carte entière.
export function framing(w: number, h: number, requested: number) {
  const cover = Math.max(w / WIDTH, h / HEIGHT);
  const min = Math.min(w / WIDTH, h / HEIGHT) / cover;
  const factor = Math.max(min, Math.min(2, requested));
  const scale = cover * factor;
  return {
    factor,
    min,
    zoomX: (scale * WIDTH) / w,
    zoomY: (scale * HEIGHT) / h,
  };
}
export function center(target: number, size: number, zoom: number) {
  const half = size / (2 * Math.max(1, zoom));
  return Math.max(half, Math.min(size - half, target));
}
export function worldPoint(
  pixel: number,
  extent: number,
  size: number,
  zoom: number,
  mid: number,
) {
  return mid + ((pixel / extent - 0.5) * size) / zoom;
}
