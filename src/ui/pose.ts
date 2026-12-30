import type { Actor } from '../core/GameStateProvider';
// État visuel local à chaque emplacement du groupe de sprites.
export class Pose {
  strikes = 0;
  id = '';
  x = 0;
  y = 0;
  hp = 0;
  cooldown = 0;
  skill = 0;
  born = 0;
  attack = -1;
  cast = -1;
  hurt = -1;
  death = -1;
  flip = false;
  phase = -1;
  roar = -1;
  sample(id: string, a: Actor, time: number, skill: number, phase = -1) {
    const fresh =
      this.id !== id || (this.hp <= 0 && a.hp > 0) || time < this.born;
    const moving =
      !fresh && Math.abs(a.x - this.x) + Math.abs(a.y - this.y) > 0.01;
    if (fresh) {
      this.strikes = 0;
      this.id = id;
      this.born = time;
      this.attack = this.cast = this.hurt = this.death = -1;
      this.flip = false;
      if (a.hp <= 0) this.death = time;
    } else {
      if (a.cooldown > this.cooldown) {
        this.attack = time + 0.26;
        if ('mode' in a && ++this.strikes % 3 === 0) this.cast = time + 0.35;
      }
      if (skill > this.skill) this.cast = time + 0.42;
      if (a.hp < this.hp) this.hurt = time + 0.11;
      if (a.hp <= 0 && this.hp > 0) this.death = time + 0.55;
      if (Math.abs(a.x - this.x) > 0.01) this.flip = a.x < this.x;
    }
    if (phase >= 0 && (fresh || phase !== this.phase)) this.roar = time + 0.85;
    this.phase = phase;
    this.x = a.x;
    this.y = a.y;
    this.hp = a.hp;
    this.cooldown = a.cooldown;
    this.skill = skill;
    if (a.hp <= 0)
      return time >= this.death ? -1 : this.death - time > 0.34 ? 11 : 12;
    if (phase >= 0 && time < this.roar) return this.roar - time > 0.48 ? 8 : 9;
    if (time < this.hurt) return 10;
    if (time < this.cast) return this.cast - time > 0.22 ? 8 : 9;
    if (time < this.attack) return this.attack - time > 0.16 ? 6 : 7;
    if (phase >= 0)
      return Math.floor(time * (3 + phase * 2)) % 2
        ? 13 + phase
        : phase === 2
          ? 9
          : phase === 1
            ? 7
            : 1;
    return moving ? 2 + (Math.floor(time * 10) % 4) : Math.floor(time * 2) % 2;
  }
}
