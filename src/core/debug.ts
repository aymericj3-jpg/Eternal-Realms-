import type { GameState } from './GameStateProvider';
import { generateLoot, equipmentData, random } from './equipment';
import { character } from './characters';
import { addXp, xpToNext, progressionConfig } from './progression';
import { activeProfile } from './progressionModel';
export type Cheat = 'gold' | 'level' | 'loot';
export function debugReward(s: GameState, action: Cheat) {
  if (action === 'gold') s.progress.gold += 1000;
  else if (action === 'level') {
    const p = activeProfile(s);
    if (p.level >= progressionConfig.maxLevel) return false;
    addXp(s, xpToNext(p.level) - p.xp);
  } else {
    if (s.progress.inventory.length >= equipmentData.loot.capacity)
      return false;
    s.progress.inventory.push(
      generateLoot(
        character(s.hero.characterId),
        s.hero.level,
        'i' + s.progress.nextId++,
        () => random(s),
        undefined,
        true,
      ),
    );
  }
  return true;
}
