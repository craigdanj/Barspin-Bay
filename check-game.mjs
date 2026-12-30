// Plays the rules without graphics: every race with a rider holding the autopilot line, traffic for five minutes, and saving.
import { buildCity } from './game/js/city.js';
import { Game } from './game/js/game.js';
import { JOBS } from './game/js/content.js'; import { LISTS, MENU, tidy, dress } from './game/js/wardrobe.js';
buildCity(); let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const log = []; const g = new Game(null, (t, d) => log.push([t, d])); for (let i = 0; i < 60 * 60; i++) g.update(1 / 60, { yaw: null, v: 0 });
const crash = log.filter(e => ['crash', 'splash', 'bump'].includes(e[0])); console.log('demo minute:', log.filter(e => e[0] === 'land').length, 'landings,', crash.length, 'mishaps'); if (crash.length) fail('demo rider had trouble');
g.start();
for (const j of JOBS.filter(j => j.kind === 'race')) for (const boost of [false, true]) {
  g.save.set.clock = j.when === 'night' ? 'night' : 'day'; g.save.tod = j.when === 'night' ? 22 : 15; log.length = 0; g.begin(j); g.hero.route = g.rivals[0].route; g.hero.i = j.at; let res; for (let i = 0; i < 60 * 200 && !res; i++) { if (boost && !g.hero.air) { const a = g.hero.auto(); if (Math.abs(Math.sin(a.yaw - g.hero.yaw)) < .1 && a.v > 12) g.hero.burst(); } g.update(1 / 60, g.phase === 'on' ? { ...g.hero.auto(), auto: false } : { yaw: null, v: 0 }); res = log.find(e => e[0] === 'result'); }
  if (!res) fail(`${j.name} never ended`); else console.log(`${j.name}${boost ? ' with boost' : ''}: place ${res[1].place}, ${res[1].time?.toFixed(1)} s, crashes ${log.filter(e => e[0] === 'crash').length}, gates ${log.filter(e => e[0] === 'gate').length}`);
}
import { Traffic } from './game/js/traffic.js';
let still = new Map(), worst = 0; for (let k = 1; k <= 24; k++) { const t = new Traffic(LAND.cars, k * 7), w = new Map(); for (let i = 0; i < 60 * 300; i++) { t.step(1 / 60, []); for (const c of t.cars) { const s = c.v < .2 ? (w.get(c.i) || 0) + 1 / 60 : 0; w.set(c.i, s); worst = Math.max(worst, s); } } for (const a of t.cars) for (const b of t.cars) if (a.i < b.i && Math.hypot(a.x - b.x, a.z - b.z) < 2) fail(`cars overlap, start ${k}`); } console.log(`24 other starts: longest wait ${worst.toFixed(0)} s`); for (let i = 0; i < 60 * 300; i++) { g.traffic.step(1 / 60, []); for (const c of g.traffic.cars) { const s = c.v < .2 ? (still.get(c.i) || 0) + 1 / 60 : 0; still.set(c.i, s); worst = Math.max(worst, s); } }
let hits = 0; for (const a of g.traffic.cars) for (const b of g.traffic.cars) if (a.i < b.i && Math.hypot(a.x - b.x, a.z - b.z) < 2) hits++;
console.log(`traffic: longest wait ${worst.toFixed(0)} s, ${hits} overlapping`); if (worst > 60) fail('traffic jam');
// Flicking twice makes the big trick, but only when there is time to land it
import { TRICKS, BIG, Ride } from './game/js/ride.js';
import { FIRST } from './game/js/routes.js';
for (let k = 0; k < 5; k++) for (const [vy, want] of [[12, BIG[k].name], [4.5, TRICKS[k].name]]) { const r = new Ride(FIRST, 0); r.put(0, 57, 0, 0); r.vy = vy; r.takeoff(); r.doTrick(k); for (let i = 0; i < 24; i++) r.step(1 / 120, { yaw: null }); r.doTrick(k); for (let i = 0; i < 400 && r.air; i++) r.step(1 / 120, { yaw: null }); const e = r.ev.find(e => e.t === 'land'), got = e ? e.tricks[0]?.name : 'crash'; if (vy > 5 && got !== want || vy < 5 && got !== want && TRICKS[k].t * .8 < .7) fail(`double ${TRICKS[k].name} at ${vy}: ${got}`); }
// Speed strips, air vents and loops, each ridden straight on
import { LAND, PADS, LOOPS } from './game/js/surface.js';
{ const go = (x, z, yaw, v, sec) => { const r = new Ride(FIRST, 0), l = []; r.put(x, z, yaw, v); for (let i = 0; i < sec * 120; i++) { r.step(1 / 120, { yaw, v }); l.push(...r.ev.map(e => e.t)); r.ev.length = 0; } return l; };
  for (const p of PADS) { const l = go(p.x - p.s * 5, p.z - p.c * 5, p.rot, 10, 1); if (!l.includes(p.up ? 'vent' : 'strip')) fail(`pad at ${p.x},${p.z} did nothing`); }
  for (const p of LOOPS) for (const v of [12, 17]) { const l = go(p.x - p.s * 4, p.z - p.c * 4, p.yaw, v, 4); if (!l.includes('loopEnd') || l.includes('crash')) fail(`loop at ${p.x},${p.z} at ${v}: ${l}`); }
  console.log(PADS.filter(p => !p.up).length, 'strips,', PADS.filter(p => p.up).length, 'vents,', LOOPS.length, 'loops'); }
// The clock comes round again, and nights are a mix of rain and clear
{ const w = new Game(null, () => {}); w.demo = false; w.sim = () => {}; w.heroEvents = () => {}; w.traffic.step = w.people.step = () => {}; let dawns = 0, dark = 0, nights = '', was = w.night; for (let i = 0; i < 720 * 40 * 10; i++) { w.update(.1, null); const n = w.night; dark += n; if (n && !was) nights += w.wx > .5 ? 'R' : 'c'; if (!n && was) dawns++; was = n; }
  console.log(`40 days: ${dawns} dawns, nights ${nights}, ${(dark / 10 / 40 / 60).toFixed(1)} min of dark in each 12 min day`); if (dawns < 39 || /RRR|ccc/.test(nights) || !/R/.test(nights) || !/c/.test(nights)) fail('weather or clock is stuck'); }
const again = new Game(JSON.parse(JSON.stringify(g.save)), () => {}); if (again.save.cred !== g.save.cred || again.won !== g.won) fail('save lost something'); console.log('cred', g.save.cred);
// The wardrobe: every option can be worn, ids are not repeated, and an old save keeps the bike and clothes it had
{ let n = 0; const base = tidy({}); for (const [k, l] of Object.entries(LISTS)) { if (new Set(l.map(q => q.id)).size !== l.length) fail(k + ' repeats an id'); if (l[0].need) fail(k + ' has nothing free'); for (const q of l) { n++; for (const who of ['m', 'f']) { const d = dress({ ...base, [k]: q.id }, who); if (Object.values(d.c).some(c => !/^#[0-9a-f]{6}$/.test(c))) fail(`${k} ${q.id} has no colour`); } } }
  const old = tidy({ kit: 2 }), junk = tidy({ look: { frame: 'gone', hair: 'pink' } }); if (old.frame !== 'taxi' || old.top !== 'tee' || old.topC !== 'black' || old.legsC !== 'grey' || old.helmetC !== 'taxi-yellow') fail('old save lost its bike'); const o2 = tidy({ look: { outfit: 'pink-hoodie', bag: 'courier' } }); if ([o2.top, o2.topC, o2.legs, o2.legsC, o2.bag].join() !== 'hoodie,pink,shorts,navy,courier') fail('an outfit did not carry over'); if (junk.frame !== 'coral' || junk.hair !== 'pink') fail('a look with a missing part broke');
  if (tidy({}).skin !== 'tan' || tidy({ look: { hair: 'pink' } }).skin !== 'tan') fail('an old save changed skin colour'); if (LISTS.skin.some(q => q.need)) fail('a skin colour costs cred');
  for (const q of LISTS.helmet) if (q.suits) { const c = LISTS.helmetC.find(c => c.id === q.suits); if (!c) fail(`${q.name} has no colour of its own`); else if (c.need > q.need) fail(`${q.name} opens before its colour`); }
  for (const p of Object.values(MENU).flatMap(m => m.parts)) for (const k of [p.pick, p.tint]) if (k && !LISTS[k]) fail(`menu part ${p.name} is empty`); console.log(n, 'things to wear and fit'); }
console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
