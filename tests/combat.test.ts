import { describe, it, expect } from 'vitest';
import { damage } from '../src/core/combat';
describe('Dégâts', () => {
  it('soustrait la défense', () => expect(damage(12, 2)).toBe(10));
  it('garantit un minimum', () => expect(damage(2, 9)).toBe(1));
});
