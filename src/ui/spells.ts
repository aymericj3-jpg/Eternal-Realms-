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
      // Symboles animés limités aux huit emplacements déjà réservés.
      switch (s.shape) {
        case 'stun':
          for (let k = 0; k < 3; k++) {
            const a = t * tau + (k * tau) / 3,
              u = x + Math.cos(a) * 11,
              v = y - 11 + Math.sin(a) * 4;
            g.moveTo(u - 3, v);
            g.lineTo(u + 3, v);
            g.moveTo(u, v - 3);
            g.lineTo(u, v + 3);
          }
          break;
        case 'retreat':
        case 'stealth':
          for (let k = 0; k < (low ? 1 : 3); k++) {
            const u = 4 + t * 9 + k * 4;
            for (let d = -1; d <= 1; d += 2) {
              g.moveTo(x + d * u, y - 6);
              g.lineTo(x + d * (u + (s.shape === 'retreat' ? 4 : -4)), y);
              g.lineTo(x + d * u, y + 6);
            }
          }
          break;
        case 'summon':
          g.ellipse(x, y + 5, r, r / 2, 0, 0, tau);
          for (let k = 0; k <= 5; k++) {
            const a = t + (2 * tau * k) / 5,
              u = x + Math.cos(a) * r,
              v = y + 5 + (Math.sin(a) * r) / 2;
            if (k === 0) g.moveTo(u, v);
            else g.lineTo(u, v);
          }
          break;
        case 'buff':
          for (let k = 0; k < 2; k++) {
            const v = y + 6 - t * 15 - k * 6;
            g.moveTo(x - 7, v);
            g.lineTo(x, v - 5);
            g.lineTo(x + 7, v);
          }
          break;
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
          {
            const radius = Math.max(6, s.range) * (1 - (1 - t) ** 3);
            g.arc(x, y, radius, 0, tau);
            if (!low)
              for (let k = 0; k < 8; k++) {
                const a = (k * tau) / 8 + t * 0.4,
                  dx = Math.cos(a),
                  dy = Math.sin(a);
                g.moveTo(x + dx * radius, y + dy * radius);
                const inner = radius * (s.shape === 'taunt' ? 0.55 : 0.87);
                g.lineTo(x + dx * inner, y + dy * inner);
              }
          }
          break;
        case 'poison':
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
          g.ellipse(x, y + 3, 10, 5, 0, 0, tau);
          for (let k = -1; k <= 1; k++) {
            g.moveTo(x + k * 6 - 3, y + 5);
            g.lineTo(x + k * 6, y + 1 - 8 * t);
            g.lineTo(x + k * 6 + 3, y + 5);
          }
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
