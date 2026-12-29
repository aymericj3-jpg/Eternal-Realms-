import { characters } from '../core/characters';
import type { GameState } from '../core/GameStateProvider';
const KEY = 'eternal-realms-v2';
export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null; // La version 1 ne possédait pas de personnage choisi.
    const s = JSON.parse(raw) as GameState;
    if (
      s.version === 2 &&
      characters.some((c) => c.id === s.hero?.characterId) &&
      Array.isArray(s.monsters) &&
      Array.isArray(s.hero.skillCooldowns)
    )
      return s;
  } catch {
    /* Une sauvegarde invalide ne doit pas bloquer le jeu. */
  }
  return null;
}
export function save(s: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* Stockage désactivé. */
  }
}
export function exportSave(s: GameState) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
  );
  a.download = 'eternal-realms.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
