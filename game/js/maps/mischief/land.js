// The lie of the land on Mischief Mountain: a summit in the far corner, a river that falls three times, and a lake at the bottom.
import { inside } from '../../shape.js';

export const EDGE = 233; // the fence
export const CHAIR = { from: [214, 210], to: [-212, -214], yaw: Math.PI / 4 }; // ride in at the bottom, come out at the top
const curve = (t, l) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const [a, p] = l[i - 1], [b, q] = l[i], u = Math.min(1, Math.max(0, (t - a) / (b - a))), s = (j) => { const A = l[Math.max(0, j - 1)], B = l[Math.min(l.length - 1, j + 1)]; return (B[1] - A[1]) / (B[0] - A[0]); }, h = b - a, u2 = u * u, u3 = u2 * u; return p * (2 * u3 - 3 * u2 + 1) + s(i - 1) * h * (u3 - 2 * u2 + u) + q * (3 * u2 - 2 * u3) + s(i) * h * (u3 - u2); };
const FALL = [[-240, 66], [-200, 62], [-150, 54.5], [-80, 45], [-20, 34], [40, 22], [90, 11], [130, 4.4], [170, 3.2], [240, 2.6]];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- the river ---------- */
// Each reach lies flat at its own level. Between them the water falls.
export const LAKE = { x: 138, z: 110 }, lakeR = t => 36 + 2.4 * Math.sin(3 * t + 1) + 1.4 * Math.sin(5 * t);
export const TARN = { x: -150, z: -60 }, tarnR = t => 23 + 2 * Math.sin(3 * t) + 1.2 * Math.sin(5 * t + 2);
const POOLS = [[TARN, tarnR, 0], [{ x: 36, z: -142 }, () => 10, 1], [{ x: -30, z: 22 }, () => 10, 2], [{ x: 90, z: 94 }, () => 9.5, 3], [LAKE, lakeR, 3]];
export const REACHES = [
  { L: 41, w: 5, pts: [[-150, -60], [-110, -95], [-60, -118], [-15, -135], [21, -142]] },
  { L: 26, w: 6, pts: [[36, -142], [58, -120], [62, -85], [45, -50], [12, -25], [-22, -8], [-30, 6]] },
  { L: 12, w: 6, pts: [[-30, 22], [-24, 50], [0, 76], [36, 90], [62, 93.5], [80.5, 94]] },
  { L: 0, w: 6.5, pts: [[90, 94], [112, 101], [138, 110], [160, 119], [185, 128], [215, 139], [260, 156]] }
];
// Where the water goes over: from, to, width
export const FALLS = [{ a: [21, 41, -142], b: [27.4, 26, -142], w: 5 }, { a: [-30, 26, 6], b: [-30, 12, 13.2], w: 6 }, { a: [80.5, 12, 94], b: [86.2, 0, 94], w: 6 }];
// Smooth centre lines through the points
for (const r of REACHES) { const p = r.pts, o = []; for (let i = 0; i < p.length - 1; i++) { const A = p[Math.max(0, i - 1)], B = p[i], C = p[i + 1], D = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(C[0] - B[0], C[1] - B[1]) / 2.5); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * B[j] + (C[j] - A[j]) * t + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * t * t + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * t * t * t); o.push([f(0), f(1)]); } } o.push(p[p.length - 1]); r.line = o; }
// Metres from the edge of each reach's water, negative inside it, looked up on a 1 m grid
const N = 501, HALFN = 250, FAR = 30, sd = REACHES.map(() => new Float32Array(N * N).fill(FAR));
REACHES.forEach((r, k) => {
  const g = sd[k], put = (x, z, R, f) => { for (let j = Math.max(0, Math.floor(z - R + HALFN)); j <= Math.min(N - 1, z + R + HALFN); j++) for (let i = Math.max(0, Math.floor(x - R + HALFN)); i <= Math.min(N - 1, x + R + HALFN); i++) { const v = f(i - HALFN, j - HALFN), q = j * N + i; if (v < g[q]) g[q] = v; } };
  for (let i = 0; i < r.line.length - 1; i++) { const [ax, az] = r.line[i], [bx, bz] = r.line[i + 1], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; put((ax + bx) / 2, (az + bz) / 2, r.w + 22, (x, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)); return Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w; }); }
  for (const [c, f, n] of POOLS) if (n === k) put(c.x, c.z, 62, (x, z) => Math.hypot(x - c.x, z - c.z) - f(Math.atan2(z - c.z, x - c.x)));
});
const look = (g, x, z) => { const u = Math.min(N - 1.001, Math.max(0, x + HALFN)), v = Math.min(N - 1.001, Math.max(0, z + HALFN)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * N + i; return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + N] * (1 - a) + g[q + N + 1] * a) * b; };
export const shore = (x, z) => { let m = FAR; for (const g of sd) m = Math.min(m, look(g, x, z)); return m; };
const inWater = (x, z, m = 0) => shore(x, z) < m;
const level = (x, z) => { let b = 0, m = 9; sd.forEach((g, k) => { const s = look(g, x, z); if (s < m) { m = s; b = REACHES[k].L; } }); return m > 3 ? -9 : b; };

/* ---------- the mountain ---------- */
// The slope before the river cuts into it
export function slope(x, z) {
  const d = (x + z) / 2, k = 1 - smooth(70, 125, d) * .85; let h = curve(d, FALL) + k * (2.1 * Math.sin(x * .031 + 1.3) * Math.cos(z * .027) + 1.1 * Math.sin(x * .071 + z * .053) + .6 * Math.sin(z * .13 - x * .09));
  const up = -229 - Math.min(x, z); if (up > 0) h += Math.min(16, up * 3); // rock walls behind the summit
  sd.forEach((g, i) => { const s = look(g, x, z); if (s < 14) h = Math.max(h, REACHES[i].L + 1 - Math.max(0, s - 8) * .5); }); // banks that always hold the water
  return h;
}
// The canyon: rock walls from the water up to the slope
export function cut(x, z, h) { sd.forEach((g, i) => { const s = look(g, x, z); if (s < FAR) h = Math.min(h, s <= 0 ? REACHES[i].L - 1.6 : REACHES[i].L - .5 + s * 2.6); }); return h; }

export default {
  roads: { X: [], Z: [], noV: new Set(), noH: new Set() },
  cars: 0, people: 0, joined: [], hills: true,
  start: [-203, -203, Math.PI / 4], demo: 20, rivals: [['pines', .3], ['dirt', .2], ['pines', .7]],
  trails: ['pines', 'summit', 'falls', 'ridge', 'dirt', 'bridge1', 'bridge2', 'bridge3', 'bridge4'],
  lift: 11.5, follow: 1, falls: FALLS, chair: CHAIR,
  beyond: ['#3f6a3a', '#1f3f2c'], // around the map, by day and by night
  inWater, level, islet: () => false,
  // Pine green, warm rock and snow
  colours: {
    day: { grass: '#4f8040', grass2: '#7d9a44', leafA: '#3f7440', leafB: '#d98a2b', stone: '#b08a72', dirt: '#b3703f', path: '#c79a62', sand: '#e0c08a', water: '#2a93a0', wood: '#a8703f', court: '#f3f1ea', concrete: '#93796c', wallA: '#8f4a30', wallB: '#a8683c', wallC: '#c08b56', wallD: '#7a5a42', wallE: '#94562f', tile: '#3d6b5c', roofDark: '#4c4a44' },
    night: { grass: '#33603f', grass2: '#42704a', leafA: '#29583c', stone: '#66605c', dirt: '#6e5038', path: '#80684a', wood: '#74543a', court: '#a9bcc0', concrete: '#565456', wallA: '#6a3c2c', wallB: '#7c5236', wallC: '#8c6a48', wallD: '#54443a', wallE: '#6c4630', tile: '#24473e' }
  },
  paint({ box, blob, line }) {
    box(-240, -240, 240, 240, 'grass');
    // Height lines every 6 m, and snow above the highest
    const CONTOURS = [56, 50, 44, 38, 32, 26, 20, 14, 8].map(h => { const l = []; for (let v = -240; v <= 240; v += 6) { let a = -240 + Math.abs(v), b = 240 - Math.abs(v); if (b - a < 1 || slope(b + v, b - v) > h) continue; let d = a; while (d < b && slope(d + v, d - v) > h) d += 3; l.push([d + v, d - v]); } return l; });
    blob([...CONTOURS[0], [-240, -240]], 'court'); for (const l of CONTOURS) if (l.length > 2) line(l, 1.6, 'grass2');
    for (const r of REACHES) line(r.line, r.w * 2 + 5, 'stone'); for (const [w, m] of [[1.08, 'stone'], [1, 'water']]) for (const [c, f] of POOLS) blob(Array.from({ length: 48 }, (_, i) => { const t = i / 48 * 6.2832, r = f(t) * w; return [c.x + Math.cos(t) * r, c.z + Math.sin(t) * r]; }), m);
    for (const r of REACHES) line(r.line, r.w * 2, 'water'); for (const f of FALLS) line([[f.a[0], f.a[2]], [f.b[0], f.b[2]]], f.w * 1.8, 'court');
  }
};
