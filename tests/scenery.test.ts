import { it, expect, vi } from 'vitest';
import scenery from '../src/data/scenery.json';
import adventure from '../src/data/adventure.json';
import { SpellPool, onCaster } from '../src/ui/spells';
it('attribue un sceau distinct à chaque salle', () => {
  expect(scenery.rooms.length).toBe(adventure.rooms.length);
  expect(new Set(scenery.rooms.map((r) => r.points)).size).toBe(
    adventure.rooms.length,
  );
  expect(scenery.paths.length).toBe(4);
});
it('centre les effets de groupe sur le lanceur', () => {
  for (const spell of ['heal', 'shield', 'area', 'taunt'])
    expect(onCaster(spell)).toBe(true);
  for (const spell of ['burn', 'freeze', 'drain', 'trap'])
    expect(onCaster(spell)).toBe(false);
});
it('borne les tracés de raid et les retire à expiration ou au changement de salle', () => {
  const pool = new SpellPool(),
    stroke = vi.fn();
  const g = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke,
  } as unknown as CanvasRenderingContext2D;
  for (let i = 0; i < 60; i++) pool.cast(1, 'area', '#fff', 20, 30, 20, 30, 50);
  pool.draw(g, 1.1, false);
  expect(stroke).toHaveBeenCalledTimes(8);
  stroke.mockClear();
  pool.draw(g, 1.2, true);
  expect(stroke).toHaveBeenCalledTimes(2);
  stroke.mockClear();
  pool.draw(g, 1.5, false);
  pool.reset();
  pool.draw(g, 1.3, false);
  expect(stroke).not.toHaveBeenCalled();
});
