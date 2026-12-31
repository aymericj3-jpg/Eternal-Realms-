import arena from '../data/arena.json';
export { arena };
export type Rival = {
  id: number;
  name: string;
  hero: string;
  level: number;
  rating: number;
  weapon: string;
  armor: string;
};
export type Fighter = {
  hero: string;
  hp: number;
  x: number;
  attack: number;
  skill: number;
  guard: number;
  shield: number;
  rage: number;
  hit: number;
  cast: number;
};
export type Duel = {
  player: Fighter;
  enemy: Fighter;
  rival: number;
  tick: number;
  seed: number;
};
export const newArena = () => ({
  day: -1,
  week: -1,
  free: arena.daily,
  tickets: 0,
  rating: arena.initial,
  peak: arena.initial,
  coins: 0,
  played: 0,
  wins: 0,
  weekly: 0,
  prize: 0,
  rivals: [] as Rival[],
  duel: null as Duel | null,
});
export type Arena = ReturnType<typeof newArena>;
