import type { Actor } from './GameStateProvider';
import balance from '../data/balance.json';
export const roll = balance.roll;
// Temps absolus en secondes de simulation, conservés dans la sauvegarde.
export function rolling(a: Actor, now: number) {
  return (a.rollUntil ?? 0) > now + 1e-8;
}
export function advanceRoll(
  a: Actor,
  now: number,
  dt: number,
  x: number,
  y: number,
  request: boolean,
  move: (a: Actor, x: number, y: number, n: number) => void,
) {
  if (a.hp <= 0) return false;
  const energy = a.stamina ?? 100;
  if (
    request &&
    now + 1e-8 >= (a.rollReady ?? 0) &&
    energy >= roll.cost &&
    !a.effects.some((e) => e.kind === 'stun')
  ) {
    const length = Math.hypot(x, y);
    a.rollX = length ? x / length : a.x > 320 ? -1 : 1;
    a.rollY = length ? y / length : 0;
    a.rollUntil = now + roll.duration;
    a.rollReady = now + roll.cooldown;
    a.stamina = energy - roll.cost;
  }
  if (rolling(a, now)) {
    move(
      a,
      a.rollX ?? 1,
      a.rollY ?? 0,
      (roll.distance * Math.min(dt, (a.rollUntil ?? now) - now)) /
        roll.duration,
    );
    return true;
  }
  a.stamina = Math.min(100, energy + roll.regen * dt);
  return false;
}
