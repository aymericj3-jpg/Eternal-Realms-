import config from '../data/camp.json';
import type { GameState } from './GameStateProvider';
export const newCamp = () => ({
  lastSeen: 0,
  day: -1,
  days: 0,
  claimed: [] as string[],
  pet: 'fox',
  found: 0,
  steps: 0,
  autoPotion: false,
});
export type Camp = ReturnType<typeof newCamp>;
export const petFor = (s: GameState) =>
  config.pets.find((p) => p.id === s.progress.camp.pet && p.kills <= s.kills);
