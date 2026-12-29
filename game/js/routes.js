// Riding lines: the demo lap and the race courses. Defined before the city so nothing gets built on top of them.
import * as THREE from '../vendor/three.module.min.js';

// Turns control points into evenly spaced samples with a safe speed at each one.
export function makeRoute(pts, { closed = false, vmax = 12.5, slow = [], grip = 15 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal'); curve.arcLengthDivisions = pts.length * 24;
  const len = curve.getLength(), n = Math.round(len), step = len / n, r = curve.getSpacedPoints(n).map(p => ({ x: p.x, z: p.z, v: vmax })); if (closed) r.pop();
  const m = r.length, I = i => closed ? (i + m) % m : Math.max(0, Math.min(m - 1, i));
  for (let i = 0; i < m; i++) {
    const a = r[I(i - 3)], b = r[i], c = r[I(i + 3)]; let d = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    if (closed || (i > 3 && i < m - 4)) b.v = Math.min(vmax, Math.sqrt(grip / Math.max(.05, d / (3 * step))));
    for (const [x0, z0, x1, z1, v] of slow) if (b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1) b.v = Math.min(b.v, v);
  }
  for (let k = 0; k < 2; k++) for (let i = m - 1; i >= 0; i--) { if (!closed && i === m - 1) continue; const q = r[I(i + 1)].v; r[i].v = Math.min(r[i].v, Math.sqrt(q * q + 18 * step)); }
  r.closed = closed; r.len = len; return r;
}
const arc = (cx, cz, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
const P = Math.PI;

export const ROUTES = {
  // Lake gap, car park roof, bakery roof, skatepark, bowl, pump track
  rooftop: makeRoute([[0, 54], [0, 45], [0, 36], [0, 24], [0, 8], [0, -8], [.4, -18], [4, -26], [12, -29], [24, -29], [38, -29], [48, -28.4], [53.5, -25], [54, -19.5], [50, -16.3], [42, -16], [31, -16], [10, -16], [-6, -16], [-20, -16], [-36, -16], [-46, -17.5], [-53, -23], [-56, -32], [-54.5, -39], [-49, -42], [-40, -42], [-30, -42], [-20, -40.5], [-14, -34], [-13, -22], [-13.5, -9], [-18, 1], [-28, 4.8], [-44, 4.8], [-53, 7], [-57, 14], [-57, 44], [-55.5, 53], [-48, 59.5], [-30, 61], [-12, 61], [-3, 59.5]], { closed: true, slow: [[-56, -90, -24, -30, 8.2], [-90, 12, -53, 46, 8.5]] }),
  // Dirt track: four straights joined by banked turns
  track: makeRoute([[-44, 90], [0, 90], [44, 90], ...arc(50, 96, 6, -P / 2, P / 2), [44, 102], [0, 102], [-38, 102], ...arc(-44, 108, 6, -P / 2, -P * 1.5), [-38, 114], [0, 114], [44, 114], ...arc(50, 120, 6, -P / 2, P / 2), [44, 126], [0, 126], [-46, 126], [-54, 123], [-57, 116], [-57, 100], [-54, 93]], { closed: true, grip: 24 }),
  // Streets around downtown and the old town
  streets: makeRoute([[-58, -74], [-20, -74], [40, -74], [62, -75], [70, -84], [70, -110], [70, -134], [62, -142], [40, -142], [-40, -142], [-100, -142], [-134, -142], [-142, -134], [-142, -110], [-142, -84], [-134, -75], [-100, -74]], { closed: true, vmax: 13.5 }),
  // From the top of Kite Hill down to the dirt track
  hill: makeRoute([[-150, 150], [-140, 147], [-126, 143], [-110, 138], [-96, 134], [-86, 126], [-82, 112], [-79, 96], [-74, 80], [-62, 71], [-40, 70.5], [-10, 70.5], [30, 70.5], [60, 71], [74, 78], [76, 92]], { vmax: 13.5 }),
  // Corner to corner across the whole city
  crossing: makeRoute([[-196, -216], [-170, -216], [-152, -214], [-144.5, -204], [-144, -180], [-144, -150], [-144, -100], [-142, -80], [-132, -73], [-116, -70], [-108, -60], [-108, -36], [-108, -12], [-108, 0], [-108, 12], [-108, 36], [-108, 60], [-101, 70], [-86, 72], [-40, 72], [20, 72], [60, 72], [72, 77], [76, 90], [82, 104], [86, 122], [90, 138], [94, 148], [106, 148], [122, 148], [145, 148], [168, 148], [193, 148], [202, 152], [205, 164], [205, 182], [206, 200]], { vmax: 13 })
};

const hash = new Map(), HC = 4; for (const r of Object.values(ROUTES)) for (const p of r) { const k = Math.floor(p.x / HC) * 1000 + Math.floor(p.z / HC); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p); }
// Distance to the nearest riding line, capped at 8 m.
export function nearRoute(x, z) {
  let m = 64; const i = Math.floor(x / HC), j = Math.floor(z / HC);
  for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) for (const p of hash.get(a * 1000 + b) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
}
