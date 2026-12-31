import type { GameState } from '../core/GameStateProvider';
import { itemForSlot, type Slot, type Item } from '../core/progressionModel';
import equipment from '../data/equipment.json';
const weapons = [
  'épée',
  'hache',
  'arc',
  'arbalète',
  'bâton',
  'sceptre',
  'dagues',
  'gants de combat',
  'grimoire',
];
const armor = ['lourde', 'intermédiaire', 'légère', 'tissu'];
const slots: Slot[] = [
  'chest',
  'head',
  'legs',
  'feet',
  'hands',
  'amulet',
  'ring',
];
const kinds = {
  head: 4,
  hands: 5,
  legs: 6,
  feet: 7,
  amulet: 8,
  ring: 9,
  weapon: 10,
};
const ranks = new Map(equipment.rarities.map((r, i) => [r.id, i]));
// Même répartition que scripts/atlas.mjs. Les cases 0 à 12 restent les poses.
export function gearFrame(item: Pick<Item, 'type' | 'slot' | 'rarity'>) {
  const rank = ranks.get(item.rarity);
  const kind =
    item.slot === 'chest' ? armor.indexOf(item.type) : kinds[item.slot];
  if (rank === undefined || kind < 0) return -1;
  if (item.rarity === 'mythique') return 656 + kind;
  if (kind === 10) return (25 + rank) * 16 + 15;
  if (kind === 9) return 24 * 16 + 9 + rank;
  const i = kind * 5 + rank;
  return Math.floor(i / 3) * 16 + 13 + (i % 3);
}
function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}
// Coordonnées dans le repère du héros, avant retournement. Réutilisé à chaque image.
export class Outfit {
  layers = Array.from({ length: 11 }, () => ({
    frame: 0,
    x: 0,
    y: 0,
    angle: 0,
    mirror: false,
  }));
  count = 0;
  dx = 0;
  dy = 0;
  private add(frame: number, x = 0, y = 0, angle = 0, mirror = false) {
    if (frame < 0) return;
    const layer = this.layers[this.count++];
    layer.frame = frame;
    layer.x = x;
    layer.y = y;
    layer.angle = angle;
    layer.mirror = mirror;
  }
  compose(
    state: GameState | undefined,
    weapon: string,
    f = 0,
    remaining = 0,
    animate = true,
  ) {
    this.count = 0;
    this.dx = 0;
    this.dy = 0;
    if (f >= 11) return;
    const w = weapons.indexOf(weapon);
    const bow = w === 2 || w === 3,
      magic = w === 4 || w === 5 || w === 8;
    const step = f === 2 ? -1 : f === 4 ? 1 : 0,
      casting = f === 8 || f === 9;
    const ox = f === 10 ? -3 : f === 7 ? 3 : f === 6 ? -2 : 0,
      oy = f === 9 ? -2 : step || f === 1 ? 1 : 0;
    const rest = bow ? 6 : magic ? 15 : 19;
    let angle = rest,
      reach = 0,
      lift = 0;
    if (animate && (f === 6 || f === 7)) {
      const t = 0.26 - remaining;
      const wind = smooth(t / 0.08),
        strike = smooth((t - 0.08) / 0.085),
        recover = smooth((t - 0.165) / 0.095);
      const pull = wind - strike,
        hit = strike - recover;
      this.dx = -2 * pull + (bow ? -1 : 4) * hit - ox;
      this.dy = 1.5 * pull - hit;
      angle += bow
        ? -12 * pull - 6 * hit
        : magic
          ? -18 * pull + 24 * hit
          : -56 * pull + 69 * hit;
      reach = bow ? 3 * pull : 3 * hit;
    } else if (animate && casting) {
      const t = 0.42 - remaining;
      lift = smooth(t / 0.2) - smooth((t - 0.23) / 0.19);
      this.dy = -3 * lift - oy;
      angle -= lift * 24;
    }
    const arm = casting ? -10 : f === 7 ? -5 : step * 2;
    if (state)
      for (const slot of slots) {
        const item = itemForSlot(state, slot);
        if (!item) continue;
        const frame = gearFrame(item);
        if (slot === 'feet') this.add(frame, ox, oy - step * 3, 0, true);
        this.add(
          frame,
          ox,
          oy +
            (slot === 'feet'
              ? step * 3
              : slot === 'hands'
                ? arm
                : slot === 'ring'
                  ? -step * 2
                  : 0),
        );
      }
    if (w >= 0) {
      const x = ox + 15 + reach,
        y = oy + 8 + arm;
      this.add(384 + w, x, y, angle);
      const item = state && itemForSlot(state, 'weapon');
      if (item) this.add(gearFrame(item), x, y, angle);
    }
  }
}
