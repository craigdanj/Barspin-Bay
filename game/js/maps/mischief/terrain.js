// The ground with its trails worked in: each one is levelled across, smoothed along, and banked on the bends.
import { slope, cut, shore } from './land.js';
import { ROUTES } from './routes.js';

const REACH = 9, C = 6, cells = new Map(), smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
for (const [name, r] of Object.entries(ROUTES)) {
  const n = r.length, I = i => r.closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i)), raw = r.map(p => slope(p.x, p.z));
  r.forEach((p, i) => {
    let s = 0, w = 0; for (let k = -14; k <= 14; k++) { const q = 1 - Math.abs(k) / 15; s += raw[I(i + k)] * q; w += q; } p.y = s / w;
    const a = r[I(i - 1)], b = r[I(i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l;
    const c = r[I(i - 5)], d = r[I(i + 5)], t = Math.atan2(Math.sin(Math.atan2(d.x - p.x, d.z - p.z) - Math.atan2(p.x - c.x, p.z - c.z)), Math.cos(Math.atan2(d.x - p.x, d.z - p.z) - Math.atan2(p.x - c.x, p.z - c.z))); p.bend = !r.closed && (i < 6 || i > n - 7) ? 0 : t / 5;
  });
  r.forEach((p, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += r[I(i + k)].bend; p.bank = name === 'dirt' || shore(p.x, p.z) < 12 ? 0 : s / 9; });
  for (const p of r) { const k = Math.floor(p.x / C) * 1000 + Math.floor(p.z / C); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
}
// Height of the ground, and how far the nearest trail is
export function lie(x, z) {
  let h = slope(x, z), m = REACH, s = 0, w = 0, best = null; const i = Math.floor(x / C), j = Math.floor(z / C);
  for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) for (const p of cells.get(a * 1000 + b) || []) { const d = Math.hypot(p.x - x, p.z - z); if (d >= REACH) continue; const q = Math.pow(1 - d / REACH, 5); s += p.y * q; w += q; if (d < m) { m = d; best = p; } }
  if (best) { const out = -((x - best.x) * best.tz - (z - best.z) * best.tx) * Math.sign(best.bank), berm = Math.min(1.5, Math.abs(best.bank) * 17) * smooth(1.4, 4.6, out) * (1 - smooth(5.4, 8.4, out)); const y = s / w, k = 1 - smooth(3.4, 8.6, m); h += (y - h) * k; if (berm > .05) h = Math.max(h, y + berm * Math.max(k, .2) / Math.max(k, .2)); }
  return { h: cut(x, z, h), d: m };
}
export const lay = (x, z) => lie(x, z).h;
