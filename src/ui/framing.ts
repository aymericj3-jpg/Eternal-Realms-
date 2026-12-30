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

// La marge inclut le sprite du boss, la barre de vie et le tremblement.
export function inFrame(
  x: number,
  y: number,
  midX: number,
  midY: number,
  zoomX: number,
  zoomY: number,
  margin = 48,
) {
  return (
    Math.abs(x - midX) <= WIDTH / (2 * zoomX) + margin &&
    Math.abs(y - midY) <= HEIGHT / (2 * zoomY) + margin
  );
}

// La densité de rendu ne modifie ni les distances ni les coordonnées tactiles.
export function density(quality: string, low: boolean) {
  if (quality === 'high') return 2;
  if (quality === 'low' || (quality === 'auto' && low)) return 1;
  return 1.5;
}
