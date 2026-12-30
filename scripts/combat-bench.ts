import { initial, step } from '../src/core/world';
import { compose, enter } from '../src/core/adventure';

// 50 adversaires et trois alliés. Chaque série repart du même état.
const start = initial('mage');
enter(start, 0, 0, 'Dégâts', compose(start, 'Dégâts'), 100);
start.travel.run!.command = 4;
const group = start.monsters;
start.monsters = Array.from({ length: 50 }, (_, i) => ({
  ...group[i % group.length],
  id: i,
  x: 45 + (i % 10) * 59,
  y: 55 + Math.floor(i / 10) * 53,
}));
function series(sim: typeof step) {
  let s = start;
  for (let i = 0; i < 20; i++) s = sim(s, { x: 0, y: 0 }, 0.025).state;
  return s;
}
const samples: number[] = [];
for (let i = 0; i < 35; i++) {
  const before = performance.now();
  const s = series(step);
  if (s.travel.run?.result) throw Error('Combat interrompu');
  if (i >= 5) samples.push(performance.now() - before);
}
console.log(
  'Durée médiane pour 20 pas (ms)',
  samples.sort((a, b) => a - b)[15],
);
