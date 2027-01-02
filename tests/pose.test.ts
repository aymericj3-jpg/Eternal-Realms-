import { it, expect } from 'vitest';
import { Pose } from '../src/ui/pose';
const actor = () => ({ x: 100, y: 100, hp: 50, cooldown: 0, effects: [] });
it('enchaîne les poses sans modifier le combat', () => {
  const p = new Pose(),
    a = actor();
  const f = (t: number, s = 0) => p.sample('mage', a, t, s);
  expect(f(0)).toBe(0);
  a.x--;
  expect(f(0.1)).toBe(3);
  expect(p.flip).toBe(true);
  a.cooldown = 1;
  expect(f(0.2)).toBe(6);
  expect(f(0.35)).toBe(7);
  expect(f(0.6, 0.5)).toBe(8);
  expect(f(0.9, 0.2)).toBe(9);
  a.hp--;
  expect(f(1)).toBe(10);
  a.hp = 0;
  expect(f(2)).toBe(11);
  expect(f(2.4)).toBe(12);
  expect(f(3)).toBe(-1);
  a.hp = 50;
  expect(f(4)).toBe(0);
  expect(a.cooldown).toBe(1);
});
it('déclenche une entrée puis un cri à chaque nouvelle phase', () => {
  const p = new Pose(),
    a = actor();
  for (let i = 0; i < 3; i++) {
    expect(p.sample('boss', a, i * 4, 0, i)).toBe(8);
    expect(p.sample('boss', a, i * 4 + 0.5, 0, i)).toBe(9);
    expect(p.sample('boss', a, i * 4 + 1, 0, i)).toBe(13 + i);
  }
});
it('inverse le bond du loup et remet les décalages à zéro au repos', () => {
  const p = new Pose();
  const a = actor();
  p.sample('wolf', a, 0, 0);
  a.cooldown = 1;
  const f = p.sample('wolf', a, 1, 0);
  p.animate('wolf', 1.17, f);
  expect(p.dx).toBeGreaterThan(5);
  expect(p.dy).toBeLessThan(0);
  const dx = p.dx;
  p.flip = true;
  p.animate('wolf', 1.17, f);
  expect(p.dx).toBe(-dx);
  p.animate('wolf', 2, 0);
  expect([p.dx, p.dy, p.angle, p.scale]).toEqual([0, 0, 0, 1]);
  expect(a.x).toBe(100);
});
