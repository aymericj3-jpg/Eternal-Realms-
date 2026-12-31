// Les mêmes symboles indiquent l'effet sur la fiche et sur la commande tactile.
const runes: Record<string, [string, string]> = {
  hit: ['#ffe0a2', 'M4 20 9 15M5 11 13 19M9 13 18 3 22 2 21 7 11 15Z'],
  area: [
    '#d6afff',
    'M12 2 14 9 21 6 16 12 22 16 14 15 12 22 10 15 2 16 8 12 3 6 10 9Z',
  ],
  heal: ['#6dffb4', 'M9 3H15V9H21V15H15V21H9V15H3V9H9Z'],
  shield: ['#77cffb', 'M12 2 21 6 19 15 12 22 5 15 3 6ZM12 6V17'],
  dash: ['#ffbd72', 'M3 5 11 12 3 19M11 5 20 12 11 19'],
  stun: ['#ffed76', 'M14 2 4 14H11L9 22 20 9H13Z'],
  taunt: [
    '#ff8b79',
    'M3 4 7 8 12 6 17 8 21 4 20 16 12 22 4 16ZM8 12 10 14M16 12 14 14',
  ],
  buff: ['#f6d169', 'M4 14 12 6 20 14M4 21 12 13 20 21M12 2V6'],
  drain: [
    '#fb709d',
    'M12 2Q5 10 5 15A7 7 0 0 0 19 15Q19 10 12 2ZM9 15Q9 18 12 18',
  ],
  freeze: [
    '#72efff',
    'M12 2V22M4 7 20 17M4 17 20 7M9 4 12 7 15 4M9 20 12 17 15 20M4 11 8 9 7 5M17 19 16 15 20 13',
  ],
  retreat: ['#9fcbff', 'M12 4 4 12 12 20M20 4 12 12 20 20'],
  poison: [
    '#b5ef7e',
    'M5 15Q-1 4 12 3Q25 4 19 15L16 16V21H8V16ZM7 10 10 12M17 10 14 12M12 17V21',
  ],
  summon: ['#e4a0ff', 'M12 2 22 19H2ZM12 22 3 6H21Z'],
  stealth: ['#cbadff', 'M21 13A9 9 0 1 1 11 3Q7 16 21 13ZM16 3V9M13 6H19'],
  burn: [
    '#ff9863',
    'M10 2Q25 12 17 20Q12 24 6 19Q2 14 6 8L9 12Q12 7 10 2ZM12 13 15 19 10 19Z',
  ],
  trap: ['#edc47b', 'M3 5 8 11 12 5 16 11 21 5 19 17H5ZM7 21H17'],
};
export const skillColor = (effect: string) => (runes[effect] ?? runes.hit)[0];
// Le symbole indique la famille et les coches distinguent deux sorts du même type.
export function skillIcon(effect: string, index = 0) {
  const [color, path] = runes[effect] ?? runes.hit;
  const marks =
    index === 4
      ? '<path fill="#ffe09b" d="M8 3 12 5 16 1 20 5 24 3 22 8H10Z"/>'
      : Array.from(
          { length: index + 1 },
          (_, i) =>
            '<circle cx="' +
            (16 + (i - index / 2) * 4) +
            '" cy="29" r="1.25" fill="currentColor"/>',
        ).join('');
  return (
    '<svg aria-hidden="true" viewBox="0 0 32 32" style="color:' +
    color +
    '"><path fill="currentColor" opacity=".19" d="M16 2 28 9V23L16 30 4 23V9Z"/><g transform="translate(4 4)" stroke-linejoin="round" stroke-linecap="round"><path fill="none" stroke="#060d20" stroke-width="4" d="' +
    path +
    '"/><path stroke="currentColor" stroke-width="2.1" fill="currentColor" fill-opacity=".26" d="' +
    path +
    '"/></g>' +
    marks +
    '</svg>'
  );
}

export const effectNames: Record<string, string> = {
  hit: 'Dégâts',
  area: 'Zone',
  heal: 'Soin',
  shield: 'Bouclier',
  dash: 'Charge',
  stun: 'Étourdissement',
  taunt: 'Provocation',
  buff: 'Bonus',
  drain: 'Drain',
  freeze: 'Gel',
  retreat: 'Repli',
  poison: 'Poison',
  summon: 'Invocation',
  stealth: 'Furtivité',
  burn: 'Brûlure',
  trap: 'Piège',
};
