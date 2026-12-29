import type { Progression } from './progressionModel';
// Les structures ne contiennent que des valeurs sérialisables; aucun objet Phaser.
export type StatusKind = 'poison' | 'burn' | 'freeze' | 'stun';
export interface Status {
  kind: StatusKind;
  remaining: number;
  power: number;
  tick: number;
}
export interface Actor {
  x: number;
  y: number;
  hp: number;
  cooldown: number;
  effects: Status[];
}
export interface Hero extends Actor {
  characterId: string;
  level: number;
  resource: number;
  rage: number;
  skillCooldowns: number[];
  skillLock: number;
  shield: number;
  shieldTime: number;
  buff: number;
  buffTime: number;
  stealth: number;
  trap: {
    x: number;
    y: number;
    remaining: number;
    power: number;
    stun: number;
  } | null;
  summon: number;
  summonPower: number;
  summonTick: number;
  combo: number;
  respawn: number;
}
export interface Monster extends Actor {
  id: number;
  type: string;
  level: number;
  mode: 'errance' | 'poursuite' | 'attaque' | 'fuite' | 'mort';
  spawnX: number;
  spawnY: number;
  timer: number;
  heading: number;
  taunt: number;
  fled: boolean;
  boss?: number;
  temporary?: boolean;
  scale?: number;
  blast?: number;
}
export interface GameState {
  version: 3;
  travel: import('./adventure').Travel;
  progress: Progression;
  hero: Hero;
  monsters: Monster[];
  kills: number;
  deaths: number;
  seed: number;
  time: number;
}
export interface GameStateProvider {
  getState(): GameState;
  save(state: GameState): void;
}
