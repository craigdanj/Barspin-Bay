// Riding lines: control points in, evenly spaced samples with a safe speed out.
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
export const arc = (cx, cz, r, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
