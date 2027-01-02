import type Phaser from 'phaser';

// Les ornements sont intégrés aux poses au chargement, sans sprite supplémentaire.
export function beasts(scene: Phaser.Scene) {
  if (scene.textures.exists('beasts')) return;
  const base = scene.textures
    .get('actors')
    .getSourceImage() as HTMLImageElement;
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 384;
  const g = sheet.getContext('2d')!;
  g.drawImage(base, 0, 15 * 64, 1024, 384, 0, 0, 1024, 384);
  g.scale(2, 2);
  const dot = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  for (let row = 0; row < 6; row++)
    for (let f = 0; f <= 10; f++) {
      g.save();
      g.translate(32 * f, 32 * row);
      const dark = '#17182b',
        gold = '#ffbc55',
        light = '#fff9bd',
        ice = '#a5faff';
      switch (row) {
        case 0:
          // Fleur de mousse.
          dot(13, 9, 2, 5, '#347348');
          dot(11, 7, 6, 3, '#ff738c');
          dot(13, 5, 2, 7, '#ff99b0');
          dot(13, 7, 2, 2, light);
          dot(20, 21, 2, 1, '#b3ff8b');
          break;
        case 1:
          // Crête épineuse, écharpe et boucle.
          for (let k = 0; k < 3; k++) {
            dot(9 + 3 * k, 14 - k, 2, 4, '#236557');
            dot(9 + 3 * k, 13 - k, 1, 3, '#86e29d');
          }
          dot(15, 18, 3, 2, '#ac392f');
          dot(16, 20, 4, 2, '#e55239');
          dot(19, 21, 3, 2, gold);
          dot(24, 14, 1, 1, '#ff9b46');
          break;
        case 2:
          dot(6, 14, 2, 2, gold);
          dot(8, 12, 2, 2, gold);
          dot(10, 11, 2, 2, gold);
          dot(12, 10, 6, 1, gold);
          dot(18, 9, 4, 1, gold);
          dot(10, 20, 4, 3, dark);
          dot(11, 20, 2, 2, gold);
          dot(11, 20, 1, 1, light);
          break;
        case 3:
          // Heaume fendu et gemme d’âme.
          dot(9, 8, 2, 4, dark);
          dot(8, 6, 2, 4, '#8097a8');
          dot(7, 5, 1, 3, ice);
          dot(21, 8, 2, 4, dark);
          dot(22, 6, 2, 4, '#8097a8');
          dot(24, 5, 1, 3, ice);
          dot(10, 10, 12, 2, '#526579');
          dot(11, 10, 10, 1, ice);
          dot(14, 9, 4, 4, dark);
          dot(15, 9, 2, 4, '#3ac9fc');
          dot(15, 10, 2, 1, '#ffffff');
          break;
        case 4:
          for (let k = 0; k < 3; k++) {
            const x = k === 0 ? 4 : k === 1 ? 26 : 15,
              y = k === 0 ? 15 : k === 1 ? 13 : 7;
            dot(x - 1, y, 4, 2, '#b168eb');
            dot(x, y - 2, 2, 6, '#cf92ff');
            dot(x, y, 2, 2, light);
          }
          dot(12, 16, 2, 2, ice);
          dot(18, 16, 2, 2, ice);
          break;
        case 5:
          for (const x of [6, 24]) {
            dot(x - 1, 8, 4, 6, dark);
            dot(x, 6, 2, 7, '#369bd3');
            dot(x, 7, 1, 5, ice);
            dot(x - 2, 14, 6, 1, gold);
          }
          dot(15, 16, 2, 6, '#35d6ff');
          dot(14, 18, 4, 2, ice);
          dot(15, 18, 2, 2, '#fff');
      }
      g.restore();
    }
  const atlas = scene.textures.addCanvas('beasts', sheet)!;
  for (let i = 0; i < 96; i++)
    atlas.add(String(i), 0, (i % 16) * 64, Math.floor(i / 16) * 64, 64, 64);
}
