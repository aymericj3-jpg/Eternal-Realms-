import type { Actor } from '../core/GameStateProvider';
// État visuel local à chaque emplacement du groupe de sprites.
export class Pose {
  dx = 0;
  dy = 0;
  scale = 1;
  angle = 0;
  // Décalages visuels uniquement. La cible et les collisions restent fixes.
  animate(id: string, time: number, frame: number) {
    const dir = this.flip ? -1 : 1;
    const wave = Math.sin((time - this.born) * 5 + this.x * 0.03);
    this.dx = this.angle = 0;
    this.scale = 1;
    this.dy = id === 'wisp' ? wave * 3 : 0;
    if (frame === 10) {
      this.dx = -dir * 3;
      this.angle = -dir * 6;
    } else if (frame === 6 || frame === 7) {
      const t = Math.max(0, Math.min(1, 1 - (this.attack - time) / 0.26));
      const force =
        t < 0.34
          ? -t * 6
          : Math.sin(((t - 0.34) * Math.PI) / 0.66) *
            (id === 'wolf' ? 7 : id === 'bandit' ? -3 : 4);
      this.dx = dir * force;
      this.angle = dir * force * 1.7;
      if (id === 'wolf') this.dy = -Math.max(0, force) * 0.55;
    } else if (frame === 8 || frame === 9) {
      this.scale =
        1 + 0.1 * Math.sin((Math.max(0, this.cast - time) * Math.PI) / 0.35);
    } else if (id === 'slime') this.scale = 1 + wave * 0.06;
    else if (frame >= 2 && frame <= 5)
      this.dy = frame % 2 ? (id === 'golem' ? -1 : -2) : 0;
  }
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
