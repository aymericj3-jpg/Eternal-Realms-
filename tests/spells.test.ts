import { it, expect, vi } from 'vitest';
import { SpellPool } from '../src/ui/spells';
it('limite les effets simultanés et les efface au changement de zone', () => {
  const pool = new SpellPool();
  const moveTo = vi.fn();
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    stroke() {},
    moveTo,
    lineTo() {},
    ellipse() {},
    arc() {},
  } as unknown as CanvasRenderingContext2D;
  for (const shape of [
    'stun',
    'summon',
    'buff',
    'stealth',
    'trap',
    'area',
    'taunt',
    'retreat',
    'stun',
  ])
    pool.cast(1, shape, '#fff', 10, 10, 20, 20, 40);
  pool.draw(ctx, 1.2, false);
  expect(moveTo).toHaveBeenCalledTimes(1 + 2 + 6 + 3 + 8 + 8 + 6 + 6);
  moveTo.mockClear();
  pool.draw(ctx, 1.2, true);
  expect(moveTo).toHaveBeenCalledTimes(8);
  moveTo.mockClear();
  pool.reset();
  pool.draw(ctx, 1.2, false);
  expect(moveTo).not.toHaveBeenCalled();
});
