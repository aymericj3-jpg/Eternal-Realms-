import { newTravel } from './adventure';
import { characters } from './characters';
import type { GameState } from './GameStateProvider';
import { newProgression, newJournal } from './progressionModel';
import { heroStats, progressionConfig, grantStarter } from './progression';

// Conversion d'une sauvegarde 0.2.0 sans écraser sa copie d'origine.
type Legacy = Omit<GameState, 'version' | 'progress' | 'monsters'> & {
  version: 2;
  monsters: Omit<GameState['monsters'][number], 'level'>[];
};
function validHero(raw: unknown): raw is Legacy | GameState {
  if (typeof raw !== 'object' || !raw) return false;
  const s = raw as Legacy | GameState;
  return (
    (s.version === 2 || s.version === 3) &&
    characters.some((c) => c.id === s.hero?.characterId) &&
    Array.isArray(s.monsters) &&
    Array.isArray(s.hero.skillCooldowns) &&
    Number.isFinite(s.hero.hp) &&
    Number.isFinite(s.seed)
  );
}
export function migrate(raw: unknown): GameState | null {
  if (!validHero(raw)) return null;
  if (raw.version === 3) {
    if (
      !raw.progress ||
      !Array.isArray(raw.progress.inventory) ||
      !raw.progress.heroes?.[raw.hero.characterId]
    )
      return null;
    const copy = structuredClone(raw);
    copy.travel ??= newTravel();
    copy.progress.journal ??= newJournal();
    return copy;
  }
  const old = structuredClone(raw);
  const progress = newProgression(old.hero.characterId),
    p = progress.heroes[old.hero.characterId];
  p.level = Math.max(1, Math.min(60, Math.floor(old.hero.level || 1)));
  p.statPoints = (p.level - 1) * progressionConfig.statPointsPerLevel;
  p.talentPoints = (p.level - 1) * progressionConfig.talentPointsPerLevel;
  const s: GameState = {
    ...old,
    travel: newTravel(),
    version: 3,
    progress,
    monsters: old.monsters.map((m) => ({ ...m, level: p.level })),
  };
  grantStarter(s, s.hero.characterId);
  s.hero.level = p.level;
  s.hero.hp = Math.min(heroStats(s).hp, s.hero.hp);
  return s;
}
