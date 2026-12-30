const self = new Set([
  'heal',
  'shield',
  'buff',
  'stealth',
  'summon',
  'taunt',
  'retreat',
  'area',
]);
export function onCaster(shape: string) {
  return self.has(shape);
}
const tau = 2 * Math.PI;
export class SpellPool {
  private slots = Array.from({ length: 8 }, () => ({
    start: -5,
    shape: '',
    color: '',
    x: 0,
    y: 0,
    u: 0,
    v: 0,
    range: 0,
  }));
  private next = 0;
  reset() {
    for (const s of this.slots) s.start = -5;
  }
  cast(
    time: number,
    shape: string,
    color: string,
    x: number,
    y: number,
    tx: number,
    ty: number,
    range: number,
  ) {
    const s = this.slots[this.next++ % this.slots.length];
    s.start = time;
    s.shape = shape;
    s.color = color;
    s.x = x / 2;
    s.y = y / 2;
    s.u = tx / 2;
    s.v = ty / 2;
    s.range = range / 2;
  }
  draw(g: CanvasRenderingContext2D, time: number, low: boolean) {
    g.save();
    for (let i = 0; i < (low ? 2 : this.slots.length); i++) {
      const s =
        this.slots[(this.next + this.slots.length - 1 - i) % this.slots.length];
      const t = (time - s.start) / 0.46;
      if (t < 0 || t >= 1) continue;
      const x = s.u,
        y = s.v,
        r = 8 + 10 * t;
      g.globalAlpha = 0.9 * (1 - t * t);
      g.strokeStyle = g.fillStyle = s.color;
      g.lineWidth = low ? 1 : 1.6;
      g.beginPath();
      switch (s.shape) {
        case 'shield':
          g.moveTo(x, y - 15);
          g.lineTo(x + 12, y - 10);
          g.quadraticCurveTo(x + 12, y + 5, x, y + 11);
          g.quadraticCurveTo(x - 12, y + 5, x - 12, y - 10);
          g.closePath();
          break;
        case 'heal':
          g.ellipse(x, y + 7, 13, 4, 0, 0, tau);
          g.fillRect(x - 1, y - 6 - t * 14, 3, 9);
          g.fillRect(x - 4, y - 3 - t * 14, 9, 3);
          break;
        case 'freeze':
          for (let k = 0; k < 6; k++) {
            const a = (tau * k) / 6,
              dx = Math.cos(a),
              dy = Math.sin(a);
            g.moveTo(x + dx * r, y + dy * r);
            g.lineTo(x + dx * 6 - 2 * dy, y + dy * 6 + 2 * dx);
            g.lineTo(x + dx * 6 + 2 * dy, y + dy * 6 - 2 * dx);
            g.closePath();
          }
          g.fill();
          continue;
        case 'burn':
        case 'drain':
        case 'dash': {
          const back = s.shape === 'drain',
            dx = x - s.x,
            dy = y - s.y;
          g.moveTo(s.x, s.y);
          g.lineTo(x, y);
          const p = back ? 1 - t : t;
          g.fillStyle = '#fff4c9';
          g.fillRect(s.x + dx * p - 2, s.y + dy * p - 2, 4, 4);
          if (!low && s.shape === 'burn')
            for (let k = 0; k < 5; k++)
              g.fillRect(x - 9 + 4 * k, y - 12 * t, 3, 4 + (k % 3) * 3);
          break;
        }
        case 'area':
        case 'taunt':
          g.arc(x, y, Math.max(6, s.range) * (1 - (1 - t) ** 3), 0, tau);
          break;
        case 'poison':
        case 'summon':
        case 'buff':
        case 'stealth':
          for (let k = 0; k < 3; k++) {
            const a = (tau * k) / 3 + t * 3;
            g.moveTo(x + r * Math.cos(a), y + 7 * Math.sin(a) - t * 9);
            g.arc(
              x + r * Math.cos(a) - 2,
              y + 7 * Math.sin(a) - t * 9,
              2,
              0,
              tau,
            );
          }
          break;
        case 'trap':
          g.rect(x - 7, y - 7, 14, 14);
          break;
        default: {
          const a = Math.atan2(y - s.y, x - s.x);
          g.arc(x, y, r, a - 1.6 + t, a + 1 + t);
          g.moveTo(x - 5, y + 5);
          g.lineTo(x + 5, y - 5);
        }
      }
      g.stroke();
    }
    g.restore();
  }
}
