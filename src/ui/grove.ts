import type Phaser from 'phaser';

// Les rangées sont fusionnées en bandes de couleur sur la texture du sol.
const crown = [
  '       11   11',
  '     11551115511',
  '    1544445443441',
  '   15445544433341',
  '  14454443334533411',
  '  143443334443333341',
  ' 1433332344332233341',
  ' 1322331233323443321',
  '  12234441223433321',
  '  114543331133232211',
  ' 1454443333433223341',
  ' 1443332233332233321',
  '  13322112222233221',
  '  12221 1221112221',
  '   111   11   111',
];
const wood = [
  '  11211   11',
  '  13421 1321',
  '   14321321',
  '   1342321',
  '    14321',
  '    14321',
  '   1343221',
  '  143322221',
  ' 11221121111',
];
export function grove(
  f: Phaser.GameObjects.Graphics,
  zone: number,
  rand: (span: number) => number,
) {
  const stamp = (
    rows: string[],
    x: number,
    y: number,
    palette: number[],
    step: number,
  ) => {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length;) {
        const start = i,
          key = row[i++];
        while (row[i] === key) i++;
        if (key !== ' ')
          f.fillStyle(palette[Number(key) - 1]).fillRect(
            x + step * start,
            y + step * j,
            (i - start) * step,
            step,
          );
      }
    });
  };
  const leaves = zone
    ? [0x122334, 0x174146, 0x20665d, 0x329174, 0x78cab0]
    : [0x142e30, 0x21533c, 0x38804b, 0x6da643, 0xbad960];
  const bark = [0x201c2b, 0x452a29, 0x754433, 0xb97e47];
  for (const [x, y] of [
    [48, 115],
    [102, 102],
    [164, 84],
    [391, 86],
    [482, 105],
    [545, 120],
    [610, 92],
    [8, 261],
    [130, 285],
    [197, 323],
    [358, 316],
    [467, 306],
    [573, 284],
    [631, 305],
  ]) {
    const step = zone || rand(3) ? 3 : 2;
    f.fillStyle(0x101d29, 0.28)
      .fillEllipse(x + 8, y, step * 22, step * 6)
      .fillEllipse(x, y, step * 13, step * 3);
    stamp(wood, x - 6 * step, y - 8 * step, bark, step);
    stamp(crown, x - 10 * step, y - 19 * step, leaves, step);
    for (let k = 0; k < 6; k++) {
      const u = x + rand(40) - 20,
        v = y + rand(8);
      f.fillStyle(leaves[2])
        .fillRect(u, v - 4, 2, 4)
        .fillRect(u - 2, v - 2, 3, 2);
      if (k % 2 === 0)
        f.fillStyle(zone ? 0x83eee2 : 0xffcc79).fillRect(u - 1, v - 5, 3, 2);
    }
  }
}
