import type { FormationName } from '../content/profile';

/**
 * Every formation is a small drawing. We rasterize it, then scatter petals
 * over the painted pixels. Four flat paints pick which petals land where.
 */
const PAINT = { bloom: '#ff0000', gold: '#00ff00', leaf: '#0000ff', pale: '#ffff00' };

const SHADES: Record<keyof typeof PAINT, number[][]> = {
  bloom: [[74, 58, 176], [98, 80, 201], [118, 100, 219], [84, 62, 190], [139, 121, 230]],
  gold: [[255, 205, 64], [250, 186, 40], [255, 219, 105]],
  leaf: [[24, 78, 58], [35, 98, 72], [48, 120, 86]],
  pale: [[188, 176, 240], [203, 193, 245], [176, 163, 235]],
};

export interface Formation {
  /** xyz per petal; y is up, centered on 0, in drawing units */
  points: Float32Array;
  colors: Uint8Array;
  width: number;
  height: number;
  /** painted area in square drawing units, used to size petals */
  area: number;
  spin: number;
}

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
interface Spec { w: number; h: number; draw: Draw; depth: number; spin?: number }

export const FONT = '"Anek Latin Variable", sans-serif';

function text(value: string, weight = 800): Draw {
  return (c, w, h) => {
    c.fillStyle = PAINT.bloom;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    let size = h;
    c.font = `${weight} ${size}px ${FONT}`;
    const m = c.measureText(value);
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    size *= Math.min(w / inkW, h / inkH) * 0.98;
    c.font = `${weight} ${size}px ${FONT}`;
    const f = c.measureText(value);
    const y = (h + f.actualBoundingBoxAscent - f.actualBoundingBoxDescent) / 2;
    const x = w / 2 + (f.actualBoundingBoxLeft - f.actualBoundingBoxRight) / 2;
    c.fillText(value, x, y);
  };
}

const poly = (c: CanvasRenderingContext2D, pts: number[][]) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};

const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};

const SPECS: Record<FormationName, Spec> = {
  name: { w: 640, h: 236, depth: 10, draw: text('Kelsey') },
  revenue: { w: 560, h: 260, depth: 10, draw: text('$30K') },

  // Seen from the city: Devil's Peak, the flat table, then Lion's Head.
  mountain: {
    w: 640, h: 380, depth: 26,
    draw: (c) => {
      c.fillStyle = PAINT.gold;
      disc(c, 566, 62, 40);
      c.fillStyle = PAINT.bloom;
      poly(c, [
        [0, 300], [40, 250], [78, 190], [104, 142], [122, 118], [140, 138], [160, 176], [178, 170],
        [190, 112], [200, 98], [250, 94], [320, 97], [392, 92], [404, 100], [418, 158], [446, 204],
        [474, 214], [500, 178], [518, 146], [532, 140], [546, 156], [566, 204], [600, 244], [640, 262],
        [640, 300],
      ]);
      c.fillStyle = PAINT.leaf;
      poly(c, [[0, 296], [120, 276], [260, 288], [400, 272], [540, 284], [640, 268], [640, 318], [0, 318]]);
      c.fillStyle = PAINT.pale;
      c.fillRect(40, 332, 560, 9);
      c.fillRect(110, 350, 400, 8);
      c.fillRect(200, 367, 250, 7);
    },
  },

  renewals: {
    w: 420, h: 420, depth: 14,
    draw: (c) => {
      const start = -Math.PI / 2;
      const end = start + Math.PI * 2 * 0.92;
      c.lineWidth = 44;
      c.strokeStyle = PAINT.bloom;
      c.beginPath(); c.arc(210, 210, 184, start, end); c.stroke();
      c.strokeStyle = PAINT.gold;
      c.beginPath(); c.arc(210, 210, 184, end + 0.05, start + Math.PI * 2 - 0.05); c.stroke();
      c.save();
      c.translate(88, 150);
      text('92%')(c, 244, 120);
      c.restore();
    },
  },

  // Three stacked slabs: the few accounts at the top get attention first.
  tiers: {
    w: 460, h: 400, depth: 18,
    draw: (c) => {
      const slab = (cx: number, y: number, half: number, thick: number, top: string, side: string) => {
        const rise = half * 0.42;
        c.fillStyle = side;
        poly(c, [[cx - half, y], [cx, y + rise], [cx + half, y], [cx + half, y + thick], [cx, y + rise + thick], [cx - half, y + thick]]);
        c.fillStyle = top;
        poly(c, [[cx, y - rise], [cx + half, y], [cx, y + rise], [cx - half, y]]);
      };
      slab(230, 270, 222, 32, PAINT.leaf, PAINT.pale);
      slab(230, 172, 152, 32, PAINT.bloom, PAINT.pale);
      slab(230, 82, 86, 30, PAINT.gold, PAINT.pale);
    },
  },

  bridge: {
    w: 640, h: 300, depth: 16,
    draw: (c) => {
      c.fillStyle = PAINT.leaf;
      poly(c, [[0, 300], [0, 196], [70, 200], [120, 240], [140, 300]]);
      poly(c, [[640, 300], [640, 196], [570, 200], [520, 240], [500, 300]]);
      c.strokeStyle = PAINT.bloom;
      c.lineWidth = 20;
      c.beginPath(); c.moveTo(60, 200); c.quadraticCurveTo(320, 176, 580, 200); c.stroke();
      c.lineWidth = 18;
      c.beginPath(); c.moveTo(84, 236); c.quadraticCurveTo(320, -150, 556, 236); c.stroke();
      c.lineWidth = 7;
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const x = 84 + 472 * t;
        const y = 236 * (1 - t) ** 2 - 300 * t * (1 - t) + 236 * t * t;
        if (y < 180) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, 190); c.stroke(); }
      }
      c.fillStyle = PAINT.gold;
      disc(c, 60, 172, 20);
      disc(c, 580, 172, 20);
    },
  },

  calendar: {
    w: 440, h: 420, depth: 12,
    draw: (c) => {
      c.fillStyle = PAINT.bloom;
      c.beginPath(); c.roundRect(0, 20, 440, 74, 22); c.fill();
      c.fillStyle = PAINT.leaf;
      c.beginPath(); c.roundRect(96, 0, 22, 52, 11); c.fill();
      c.beginPath(); c.roundRect(322, 0, 22, 52, 11); c.fill();
      for (let r = 0; r < 4; r++) {
        for (let d = 0; d < 5; d++) {
          c.fillStyle = r === 1 && d === 3 ? PAINT.gold : (r * 5 + d) % 4 === 1 ? PAINT.bloom : PAINT.pale;
          c.beginPath(); c.roundRect(d * 90, 114 + r * 78, 80, 66, 14); c.fill();
        }
      }
    },
  },

  tree: {
    w: 560, h: 520, depth: 60,
    draw: (c) => {
      c.strokeStyle = PAINT.leaf;
      c.lineCap = 'round';
      const limb = (w: number, p: number[]) => {
        c.lineWidth = w;
        c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke();
      };
      c.fillStyle = PAINT.bloom;
      [[280, 120, 108], [172, 170, 92], [392, 168, 94], [100, 236, 66], [462, 238, 66], [280, 208, 84]]
        .forEach(([x, y, r]) => disc(c, x, y, r));
      c.fillStyle = PAINT.pale;
      [[230, 84, 34], [350, 110, 30], [140, 150, 28], [430, 196, 26]].forEach(([x, y, r]) => disc(c, x, y, r));
      limb(30, [280, 486, 292, 390, 274, 300]);
      limb(18, [276, 350, 230, 300, 172, 262]);
      limb(18, [282, 340, 340, 290, 396, 256]);
      c.fillStyle = PAINT.pale;
      c.beginPath(); c.ellipse(280, 496, 220, 20, 0, 0, Math.PI * 2); c.fill();
    },
  },

  thinking: {
    w: 400, h: 400, depth: 50, spin: 1,
    draw: (c) => {
      c.strokeStyle = PAINT.bloom;
      c.lineWidth = 54;
      c.beginPath(); c.arc(200, 200, 140, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = PAINT.gold;
      c.lineWidth = 10;
      c.beginPath(); c.arc(200, 200, 92, 0, Math.PI * 2); c.stroke();
    },
  },
};

const cache = new Map<string, Formation>();

export function buildFormation(name: FormationName, count: number): Formation {
  const key = `${name}:${count}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const { w, h, draw, depth, spin = 0 } = SPECS[name];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  draw(c, w, h);
  const px = c.getImageData(0, 0, w, h).data;

  const filled: number[] = [];
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 140) filled.push(i);

  const points = new Float32Array(count * 3);
  const colors = new Uint8Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Stratified pick: even coverage, so letters stay crisp with fewer petals.
    const at = filled[Math.floor(((i + Math.random()) / count) * filled.length)] ?? 0;
    points[i * 3] = (at % w) + Math.random() - w / 2;
    points[i * 3 + 1] = h / 2 - (Math.floor(at / w) + Math.random());
    points[i * 3 + 2] = (Math.random() - 0.5) * depth;
    const r = px[at * 4] > 128;
    const g = px[at * 4 + 1] > 128;
    const shades = SHADES[r && g ? 'pale' : r ? 'bloom' : g ? 'gold' : 'leaf'];
    colors.set(shades[Math.floor(Math.random() * shades.length)], i * 3);
  }

  // Shuffle so petals cross paths between shapes instead of sliding in rows.
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    for (let k = 0; k < 3; k++) {
      [points[i * 3 + k], points[j * 3 + k]] = [points[j * 3 + k], points[i * 3 + k]];
      [colors[i * 3 + k], colors[j * 3 + k]] = [colors[j * 3 + k], colors[i * 3 + k]];
    }
  }

  const formation = { points, colors, width: w, height: h, area: filled.length, spin };
  cache.set(key, formation);
  return formation;
}
