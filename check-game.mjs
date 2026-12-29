// Plays the rules without graphics: every race with a rider holding the autopilot line, traffic for five minutes, and saving.
import { buildCity } from './game/js/city.js';
import { Game } from './game/js/game.js';
import { JOBS, KITS } from './game/js/content.js';
buildCity(); let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const log = []; const g = new Game(null, (t, d) => log.push([t, d])); for (let i = 0; i < 60 * 60; i++) g.update(1 / 60, { yaw: null, v: 0 });
const crash = log.filter(e => ['crash', 'splash', 'bump'].includes(e[0])); console.log('demo minute:', log.filter(e => e[0] === 'land').length, 'landings,', crash.length, 'mishaps'); if (crash.length) fail('demo rider had trouble');
g.start();
for (const j of JOBS.filter(j => j.kind === 'race')) for (const boost of [false, true]) {
  g.save.set.clock = j.when === 'night' ? 'night' : 'day'; g.save.tod = j.when === 'night' ? 22 : 15; log.length = 0; g.begin(j); g.hero.route = g.rivals[0].route; g.hero.i = j.at; let res; for (let i = 0; i < 60 * 200 && !res; i++) { if (boost && !g.hero.air) { const a = g.hero.auto(); if (Math.abs(Math.sin(a.yaw - g.hero.yaw)) < .1 && a.v > 12) g.hero.burst(); } g.update(1 / 60, g.phase === 'on' ? { ...g.hero.auto(), auto: false } : { yaw: null, v: 0 }); res = log.find(e => e[0] === 'result'); }
  if (!res) fail(`${j.name} never ended`); else console.log(`${j.name}${boost ? ' with boost' : ''}: place ${res[1].place}, ${res[1].time?.toFixed(1)} s, crashes ${log.filter(e => e[0] === 'crash').length}, gates ${log.filter(e => e[0] === 'gate').length}`);
}
let still = new Map(), worst = 0; for (let i = 0; i < 60 * 300; i++) { g.traffic.step(1 / 60, []); for (const c of g.traffic.cars) { const s = c.v < .2 ? (still.get(c.i) || 0) + 1 / 60 : 0; still.set(c.i, s); worst = Math.max(worst, s); } }
let hits = 0; for (const a of g.traffic.cars) for (const b of g.traffic.cars) if (a.i < b.i && Math.hypot(a.x - b.x, a.z - b.z) < 2) hits++;
console.log(`traffic: longest wait ${worst.toFixed(0)} s, ${hits} overlapping`); if (worst > 40) fail('traffic jam');
const again = new Game(JSON.parse(JSON.stringify(g.save)), () => {}); if (again.save.cred !== g.save.cred || again.won !== g.won) fail('save lost something'); console.log('cred', g.save.cred, 'kits', KITS.filter(k => g.save.cred >= k.need).length);
console.log(bad ? `${bad} problems` : 'All good'); process.exit(bad ? 1 : 0);
