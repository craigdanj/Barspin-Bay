// Rides the city without graphics: every course, every gap, and whether every goal can be reached.
import { buildCity } from './game/js/city.js';
import { LAND, heightAt, inWater } from './game/js/surface.js';
import { Ride } from './game/js/ride.js';
import { ROUTES, FIRST } from './game/js/routes.js';
import { GAPS, JOBS, SPOTS, TOKENS, placeTokens } from './game/js/content.js';
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
import { HERE } from './game/js/maps.js';
const t0 = performance.now(), city = buildCity(); placeTokens();
console.log(`${HERE.name}: ${city.ground.tris + city.solid.tris + city.water.tris | 0} triangles in ${performance.now() - t0 | 0} ms`);
for (const k of ['ground', 'solid', 'water']) if (city[k].p.some(v => !Number.isFinite(v)) || city[k].n.some(v => !Number.isFinite(v))) fail(k + ' has broken numbers');

// Courses, ridden by the autopilot
for (const [name, route] of Object.entries(ROUTES)) {
  const r = new Ride(route, 0); let t = 0, done = false, last = 0;
  for (; t < 150 && !done; t += 1 / 120) { r.step(1 / 120, r.auto()); for (const e of r.ev.splice(0)) if (['bump', 'splash', 'crash'].includes(e.t)) fail(`${name}: ${e.t} at ${r.x.toFixed(0)},${r.z.toFixed(0)}`); if (route.closed ? last - r.i > route.length / 2 : r.i >= route.length - 3) done = true; last = r.i; }
  done ? console.log(`course ${name}: ${route.len | 0} m, ${t.toFixed(1)} s`) : fail(`${name} never finished`);
}
// Gaps, at normal top speed and with boost
for (const g of GAPS) for (const boost of [false, true]) {
  const r = new Ride(FIRST, 0), yaw = Math.atan2(g.t[0] - g.s[0], g.t[1] - g.s[1]); r.put(g.s[0], g.s[1], yaw, boost ? 9 : 5); let hit = null, log = [];
  let rode = false; for (let t = 0; t < 20 && !hit; t += 1 / 120) { rode ||= !!r.track; const y = rode ? r.yaw : Math.atan2(g.t[0] - r.x, g.t[1] - r.z), past = !rode && Math.abs(Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw))) > 1.2; if (past) break; if (boost) r.boostT = 1; r.step(1 / 120, { yaw: y, v: 12.5 }); for (const e of r.ev.splice(0)) { if (['splash', 'crash', 'bump'].includes(e.t)) log.push(`${e.t} ${r.x.toFixed(0)},${r.z.toFixed(0)}`); if (e.t === 'land') { log.push(`${e.from.map(v => v.toFixed(0))}>${e.to.map(v => v.toFixed(0))}`); if (Math.hypot(e.from[0] - g.a[0], e.from[1] - g.a[1]) < g.a[2] && Math.hypot(e.to[0] - g.b[0], e.to[1] - g.b[1]) < g.b[2]) hit = e; } } }
  if (hit) console.log(`gap ${g.name}${boost ? ' (boost)' : ''}: ${hit.d.toFixed(1)} m, ${hit.air.toFixed(2)} s`); else if (boost) console.log(`note ${g.name} overshoots with boost: ${log.join(' ')}`); else fail(`${g.name}: ${log.join(' ')}`);
}
// Where a bike can get to without jumping, on a 1 m grid, with the shortest way there
const N = 476, at = (x, z) => (Math.round(z) + 238) * N + Math.round(x) + 238, H = new Float32Array(N * N), D = new Float32Array(N * N).fill(1e9); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = inWater(i - 238, j - 238, .3) && heightAt(i - 238, j - 238) < 0 ? -99 : heightAt(i - 238, j - 238);
function flood(x, z) { D.fill(1e9); let q = [at(x, z)]; D[q[0]] = 0; const buckets = [q]; for (let d = 0; d < buckets.length; d++) for (const k of buckets[d] || []) { if (D[k] < d / 2 - .5) continue; for (const [a, b, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const n = k + b * N + a; if (n < 0 || n >= N * N || H[n] < -50 || H[n] - H[k] > .62) continue; const e = D[k] + c; if (e < D[n] - .01) { D[n] = e; (buckets[Math.floor(e * 2)] ??= []).push(n); } } } }
flood(LAND.start[0], LAND.start[1]);
for (const s of SPOTS) if (D[at(s.x, s.z)] > 1e8) fail(`place ${s.name} can't be reached`);
for (const j of JOBS) if (D[at(j.x, j.z)] > 1e8) fail(`job ${j.name} can't be reached`);
for (const t of TOKENS) if (D[at(t.x, t.z)] > 1e8) console.log(`note token ${t.x.toFixed(0)},${t.z.toFixed(0)} needs a jump`);
for (const j of JOBS.filter(j => j.kind === 'run')) { flood(j.x, j.z); const d = D[at(...j.to)]; if (d > 1e8) fail(`delivery ${j.name} has no way through`); else { const need = d / 12.2 + 2; console.log(`delivery ${j.name}: ${d.toFixed(0)} m, about ${need.toFixed(0)} s flat out, allowed ${j.time}`); if (j.time < need * 1.2) fail(`${j.name} is too tight`); if (j.time > need * 1.75) fail(`${j.name} is too easy`); } }
console.log(TOKENS.length, 'tokens'); console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
