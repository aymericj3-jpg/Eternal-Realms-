// Formule déterministe, indépendante du rendu.
export function damage(attack: number, defense: number): number {
  return Math.max(1, Math.round(attack - defense));
}
