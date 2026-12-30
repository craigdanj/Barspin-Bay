// The riding lines of the map being played. Defined before the map is built, so nothing gets built on top of them.
import { MAP } from './maps.js';

export const { ROUTES } = await import(`./maps/${MAP}/routes.js`);
export const FIRST = Object.values(ROUTES)[0]; // the demo lap

const hash = new Map(), HC = 4; for (const r of Object.values(ROUTES)) for (const p of r) { const k = Math.floor(p.x / HC) * 1000 + Math.floor(p.z / HC); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(p); }
// Distance to the nearest riding line, capped at 8 m.
export function nearRoute(x, z) {
  let m = 64; const i = Math.floor(x / HC), j = Math.floor(z / HC);
  for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) for (const p of hash.get(a * 1000 + b) || []) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
}
