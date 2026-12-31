import { migrate } from '../core/migration';
import type { GameState } from '../core/GameStateProvider';
const KEY = 'eternal-realms-v8';
const V2 = 'eternal-realms-v2';
export function load(): GameState | null {
  for (const key of [
    KEY,
    'eternal-realms-v7',
    'eternal-realms-v6',
    'eternal-realms-v5',
    'eternal-realms-v4',
    'eternal-realms-v3',
    V2,
  ]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const s = migrate(JSON.parse(raw));
      if (s) return s;
    } catch {
      /* Une sauvegarde invalide ne doit pas bloquer le jeu. */
    }
  }
  return null;
}
export function save(s: GameState, now = Date.now()) {
  s.progress.camp.lastSeen = Math.max(s.progress.camp.lastSeen, now);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    return false;
  }
  return true;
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
export function backup(s: GameState) {
  try {
    localStorage.setItem('eternal-realms-before-rebirth', JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
