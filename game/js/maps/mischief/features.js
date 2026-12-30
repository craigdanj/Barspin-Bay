// Where the trails cross the river, and where there is room for a jump or a log to grind.
import { ROUTES } from './routes.js';
import { lay } from './terrain.js';

// Stretches where the canyon cuts a trail: [first sample over the edge, first sample back on the ground]
export const CROSSINGS = {};
for (const [name, r] of Object.entries(ROUTES)) { const l = CROSSINGS[name] = []; let a = -1; for (let i = 0; i < r.length; i++) { const gone = lay(r[i].x, r[i].z) < r[i].y - .35; if (gone && a < 0) a = i; if (!gone && a >= 0) { l.push([a, i]); a = -1; } } }

export const JUMPS = [];
for (const name of ['pines', 'summit', 'falls', 'ridge']) {
  const r = ROUTES[name], n = r.length, I = i => r.closed ? (i + n) % n : i, others = Object.entries(ROUTES).filter(([k]) => k !== name).flatMap(([, q]) => q); let k = JUMPS.length, last = -40;
  for (let i = 24; i < n - 44; i++) {
    if (i - last < 44) continue; let ok = true; const turn = (a, b) => { const p = r[I(a)], q = r[I(b)]; return Math.abs(Math.sin(Math.atan2(p.tx, p.tz) - Math.atan2(q.tx, q.tz))); };
    if (turn(i - 9, i) > .16 || turn(i, i + 12) > .2 || turn(i + 12, i + 24) > .5 || CROSSINGS[name].some(([a, b]) => i > a - 46 && i < b + 26)) continue;
    for (let j = i - 10; j < i + 26 && ok; j += 4) { const p = r[I(j)]; if (others.some(q => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 90)) ok = false; } if (!ok) continue;
    const drop = r[i].y - r[I(i + 16)].y; if (drop < -.6) continue; // never jump uphill
    JUMPS.push({ name, i, kind: ['double', 'log', 'table', 'double', 'step'][k++ % 5] }); last = i;
  }
}
