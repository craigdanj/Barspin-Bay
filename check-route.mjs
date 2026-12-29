// Rides the demo route without graphics and reports every jump, bump and splash.
import { Ride } from './look-prototypes/js/ride.js';
import { ROUTE, buildCity } from './look-prototypes/js/world.js';
const city = buildCity(); console.log('triangles', city.solid.attributes.position.count / 3 | 0, city.ground.attributes.position.count / 3 | 0, 'trees', city.trees.length, 'lights', city.lights.length, 'nan', city.solid.attributes.position.array.some(Number.isNaN), city.solid.attributes.normal.array.some(Number.isNaN));
const r = new Ride(0); r.demo = true; let t = 0, stuck = 0, laps = 0, last = 0, bad = 0, off = 0;
while (t < 150) { const a = r.auto(); off = Math.max(off, r.air ? 0 : a.off); r.step(1 / 120, { yaw: a.yaw, v: a.v }); t += 1 / 120; if (r.i < 40 && last > 500) laps++; last = r.i; stuck = r.v < 1 ? stuck + 1 : 0;
  for (const e of r.ev.splice(0)) { if (e.t !== 'jump') console.log(t.toFixed(1).padStart(6), e.t.padEnd(7), 'x', r.x.toFixed(1), 'z', r.z.toFixed(1), 'y', r.y.toFixed(1), 'v', r.v.toFixed(1), e.air ? `air ${e.air.toFixed(2)}s ${e.d.toFixed(1)}m` : ''); if (e.t === 'splash' || e.t === 'bump') bad++; }
  if (stuck > 240) { console.log('STUCK at', r.x.toFixed(1), r.z.toFixed(1), r.y.toFixed(1), 'route', r.i, ROUTE[r.i]); bad++; break; } }
console.log({ laps, bad, maxOffRoute: +off.toFixed(2) });
