// The rules: scoring, jobs, races, finding things and saving. No graphics or sound here; it only reports what happened.
import { Ride, TRICKS } from './ride.js';
import { ROUTES, FIRST } from './routes.js';
import { MAP, MAPS, isOpen } from './maps.js';
import { LISTS, tidy } from './wardrobe.js';
import { SPOTS, GAPS, JOBS, TOKENS, placeTokens } from './content.js';
import { LAND, inWater } from './surface.js';
import { Traffic, People } from './traffic.js';
import { nightAt, SPEED } from './sky.js';

export const fresh = () => ({ v: 1, cred: 0, jobs: {}, best: {}, gaps: [], spots: [], tokens: [], rider: 'm', tod: 16.5, rain: 1, run: 2, seen: {}, set: { sound: true, buzz: true, cam: 1, clock: 'moving', quality: 'auto' } });
const near = (a, x, z, r) => (a.x - x) ** 2 + (a.z - z) ** 2 < r * r;

export class Game {
  constructor(save, tell) {
    const f = fresh(); this.save = { ...f, ...save, set: { ...f.set, ...save?.set } }; this.save.map = MAP; this.save.look = tidy(this.save);
    // What has been found on this map. Barspin Bay's lists sit in the save itself, where they were before there were other maps.
    this.found = MAP === 'bay' ? this.save : ((this.save.maps ??= {})[MAP] ??= { gaps: [], spots: [], tokens: [] }); this.tell = tell; placeTokens();
    this.hero = new Ride(FIRST, FIRST.length - LAND.demo); this.hero.demo = true; this.demo = true;
    this.rivals = LAND.rivals.map(([k, f], i) => { const r = new Ride(ROUTES[k], Math.round(ROUTES[k].length * f)); r.demo = true; r.home = k; r.k = .9 + i * .02; return r; });
    this.traffic = new Traffic(); this.people = new People(); this.job = null; this.phase = 'free'; this.combo = null; this.score = 0; this.way = null; this.offer = null; this.acc = 0; this.tn = 0; this.skip = 0; this.age = this.bumpT = 0; this.wx = this.rainy;
  }
  // The title screen is always sunny. The rider's own clock and weather wait until they ride
  get tod() { return this.demo ? 15 : this.save.tod; }
  get wet() { return this.demo ? 0 : this.wx; }
  get night() { return nightAt(this.tod) > .5; }
  get rainy() { const c = this.save.set.clock; return c === 'night' ? 1 : c === 'clear' ? 0 : this.save.rain; }
  get won() { return JOBS.filter(j => (this.save.jobs[j.id] || 0) >= .5).length; }
  earn(n) { // and say so when it opens a map or something in the Rider menu
    const was = this.save.cred, now = this.save.cred += n, fresh = l => l.filter(q => !isOpen(q, was) && isOpen(q, now)), map = fresh(MAPS), gear = Object.values(LISTS).flatMap(fresh); if (map.length) this.tell('map', map.at(-1)); if (gear.length) this.tell('gear', { n: gear.length });
  }
  start() { this.demo = this.hero.demo = false; this.hero.put(...LAND.start, 0); this.hero.boost = 1; this.combo = null; this.score = 0; }
  canStart(j) { return (!j.when || (j.when === 'night') === this.night) && this.won >= (j.need || 0); }

  /* ---------- jobs ---------- */
  begin(j) {
    const h = this.hero; this.job = j; this.phase = 'ready'; this.t = -3; this.offer = null; this.combo = null; this.score = 0; this.count = 4; h.trick = null; h.grind = null; h.down = h.sink = 0; h.boost = Math.max(1, h.boost);
    if (j.kind === 'race') {
      const rt = ROUTES[j.route], p = rt[j.at], q = rt[j.at + 2], yaw = Math.atan2(q.x - p.x, q.z - p.z), sx = Math.cos(yaw), sz = -Math.sin(yaw); h.put(p.x, p.z, yaw, 0); this.gates = [];
      for (let i = j.at + 36; i < rt.length - 20; i += 36) { let k = i; while (k < rt.length - 8 && inWater(rt[k].x, rt[k].z, 2)) k++; this.gates.push({ x: rt[k].x, z: rt[k].z, i: k }); }
      this.gates.push(rt.closed ? { x: p.x, z: p.z, i: rt.length } : { ...rt[rt.length - 4], i: rt.length - 4 }); this.laps = j.laps || 1; this.lap = 0; this.gate = 0; this.home = [];
      this.rivals.forEach((r, n) => { const s = [-1.7, 1.7, 3.4][n]; r.route = rt; r.place(j.at); r.put(p.x + sx * s, p.z + sz * s, yaw, 0); r.i = j.at; r.lap = 0; r.last = r.i; r.k = [.86, .92, .97][n]; r.end = null; r.demo = false; });
    } else h.v = 0;
    this.tell('begin', j);
  }
  // Metres ridden so far, for race places
  far(r) { const j = this.job, rt = ROUTES[j.route]; if (r === this.hero) { const g = this.gates[this.gate], i = Math.max(0, g.i - Math.hypot(g.x - r.x, g.z - r.z)); return this.lap * rt.length + i; } return r.lap * rt.length + r.i; }
  get rank() { const f = this.far(this.hero); return 1 + this.rivals.filter(r => r.end || this.far(r) > f).length; }
  target() { const j = this.job; if (this.phase === 'on' || this.phase === 'ready') { if (j.kind === 'race') return this.gates[this.gate]; if (j.kind === 'run') return { x: j.to[0], z: j.to[1] }; return { x: j.c[0], z: j.c[1], quiet: true }; } return this.way; }
  finish(win, frac = win ? 1 : 0, extra = {}) {
    const j = this.job, was = this.save.jobs[j.id] || 0, pay = Math.max(0, Math.round((frac - was) * j.pay)); this.save.jobs[j.id] = Math.max(was, frac); const b = this.save.best[j.id], val = extra.time ?? extra.score; let record = false; if (win && val !== undefined && (b === undefined || (extra.time !== undefined ? val < b : val > b))) { this.save.best[j.id] = val; record = b !== undefined; }
    this.phase = 'free'; this.job = null; if (j.kind === 'race') this.rivals.forEach((r, i) => { r.demo = true; r.route = ROUTES[r.home]; r.k = .9 + i * .02; r.place(Math.round(r.route.length * (.2 + i * .25))); }); this.combo = null; if (pay) this.earn(pay); this.tell('result', { job: j, win, pay, record, frac, ...extra }); this.tell('save');
  }
  quit() { if (this.job) this.finish(false, 0, { quit: true }); }

  /* ---------- scoring ---------- */
  chain(names, pts, more) { const c = this.combo ??= { pts: 0, mult: 0, names: [], t: 0 }; c.pts += pts; c.mult += more; c.names.push(...names); c.t = 2.8; this.tell('combo', c); }
  bank() { const c = this.combo; if (!c) return; const total = Math.round(c.pts * Math.max(1, c.mult) / 10) * 10; this.combo = null; this.score += total; if (!this.job) this.earn(Math.floor(total / 60)); else if (this.job.kind === 'jam' && this.t < this.job.time + 9) this.jam = (this.jam || 0) + total; this.tell('bank', { total, names: c.names }); }
  tricks(list) { let p = 0; const seen = this.combo?.names || []; list.forEach((t, i) => { p += seen.includes(t.name) || list.indexOf(t) < i ? t.pts * .4 : t.pts; }); return p; }
  inZone() { const j = this.job; return !j || j.kind !== 'jam' || near(this.hero, j.c[0], j.c[1], j.c[2]); }
  heroEvents() {
    const h = this.hero;
    for (const e of h.ev.splice(0)) {
      this.tell(e.t, e); if (this.demo) continue;
      if (e.t === 'land') {
        const names = e.tricks.map(t => t.name), big = e.d > 8; let pts = this.tricks(e.tricks) + (e.d > 5 ? e.d * 8 : 0), more = names.length + (big ? 1 : 0); h.boost = Math.min(3, h.boost + names.length * .3 + (big ? .25 : 0));
        const g = GAPS.findIndex(g => Math.hypot(e.from[0] - g.a[0], e.from[1] - g.a[1]) < g.a[2] && Math.hypot(e.to[0] - g.b[0], e.to[1] - g.b[1]) < g.b[2]);
        if (g >= 0) { const gap = GAPS[g]; pts += 150; more++; names.push(gap.name); if (!this.found.gaps.includes(g)) { this.found.gaps.push(g); this.earn(100); h.boost = Math.min(3, h.boost + 1); this.tell('gap', { gap, n: this.found.gaps.length }); this.tell('save'); } }
        if (names.length || big) { if (!names.length) names.push('Big air'); if (this.inZone()) this.chain(names, pts, more); }
      } else if (e.t === 'grind') { if (this.inZone()) this.chain([...e.tricks.map(t => t.name), 'Grind'], this.tricks(e.tricks) + 60, 1 + e.tricks.length); }
      else if (e.t === 'grindEnd') { h.boost = Math.min(3, h.boost + e.d * .04); if (this.combo) { this.combo.pts += e.d * 14; this.tell('combo', this.combo); } }
      else if (e.t === 'loop') { h.boost = Math.min(3, h.boost + .5); if (this.inZone()) this.chain(['Loop'], 400, 1); }
      else if (e.t === 'track') { h.boost = Math.min(3, h.boost + .5); if (this.inZone()) this.chain([e.T.name], e.T.pts, 2); }
      else if (e.t === 'hoop') { if (this.inZone()) this.chain(['Ring of fire'], 250, 1); }
      else if (e.t === 'vent' && e.kind === 'bumper') { if (this.inZone()) this.chain(['Bumper'], 90, .5); }
      else if (e.t === 'vent' && e.kind === 'cannon') { if (this.inZone()) this.chain(['Cannon'], 200, 1); }
      else if (e.t === 'crash' || e.t === 'splash') { if (this.combo) this.tell('lost', this.combo); this.combo = null; }
    }
  }

  /* ---------- time ---------- */
  sim(dt, inp) {
    const h = this.hero; if (this.demo) { inp = h.auto(); if (h.air && !h.trick && h.airT > .06 && h.airT < .09) { const t = h.predict().t; if (t > .62) h.doTrick([4, 1, 3, 2, 0][this.tn++ % 5] === 4 && t < .95 ? 1 : [4, 1, 3, 2, 0][(this.tn - 1) % 5]); } }
    if (this.demo && h.air && h.trick && h.ut > .25 && h.ut < .27) h.doTrick(TRICKS.indexOf(h.trick));
    if (this.phase === 'ready') { h.v = 0; inp = { yaw: null, v: 0 }; } h.step(dt, inp);
    for (const r of this.rivals) {
      if (this.phase === 'ready' && this.job.kind === 'race') continue; let k = r.k; const race = this.phase === 'on' && this.job.kind === 'race'; if (race && !r.end) { const gap = this.far(r) - this.far(h); if (gap > 35) k *= .9; else if (gap < -30) k *= 1.06; } if (r.end) { r.step(dt, { yaw: null, v: 0, auto: true }); continue; }
      r.step(dt, r.auto(k)); if (r.air && !r.trick && r.airT > .06 && r.airT < .09 && r.predict().t > .95) r.doTrick(this.tn++ % 5); else if (r.air && r.trick && r.ut > .25 && r.ut < .27) r.doTrick(TRICKS.indexOf(r.trick));
      if (race) { if (r.route.closed && r.last - r.i > r.route.length / 2) r.lap++; r.last = r.i; if (r.lap >= this.laps && r.route.closed ? r.i >= this.job.at : !r.route.closed && r.i >= r.route.length - 4) { r.end = this.t; } }
    }
  }
  // At noon the coming night is settled: rain or clear, and never the same more than twice running
  forecast() { const S = this.save, r = S.run >= 2 ? 1 - S.rain : Math.random() < .5 ? 1 : 0; S.run = r === S.rain ? S.run + 1 : 1; S.rain = r; }
  update(dt, inp) {
    const h = this.hero, S = this.save, F = this.found; this.age += dt; this.acc += dt; while (this.acc >= 1 / 120) { this.sim(1 / 120, inp); this.acc -= 1 / 120; }
    const was = S.tod; if (this.demo) this.skip = 0; else if (this.skip) { S.tod += dt * 3.2; if (Math.abs(((S.tod - this.skip + 36) % 24) - 12) < .1) this.skip = 0; } else if (S.set.clock === 'moving') S.tod += dt * SPEED; else { const want = S.set.clock === 'day' ? 16.5 : 22, d = ((want - S.tod + 36) % 24) - 12; if (Math.abs(d) > .1) S.tod += Math.min(3.2 * dt, 1) * (d > -2 && d < 0 ? -1 : 1); } S.tod = (S.tod % 24 + 24) % 24;
    if (was < 12 && S.tod >= 12 && S.tod < 14) this.forecast(); this.wx += Math.max(-dt * .4, Math.min(dt * .4, this.rainy - this.wx));
    this.heroEvents(); this.traffic.step(dt, [h, ...this.rivals]); this.people.step(dt, h); for (const p of this.people.list) if (p.fresh) { p.fresh = false; this.tell('dodge', p); }
    if (h.y < 1.2 && !this.demo && !h.down) for (const c of this.traffic.cars) { const ex = h.x - c.x, ez = h.z - c.z, f = ex * c.dx + ez * c.dz, s = ex * c.dz - ez * c.dx; if (Math.abs(f) < 2.7 && Math.abs(s) < 1.3 && !h.air) { const side = Math.sign(s) || 1; if (h.v > 9) { h.v = 2; h.crash('car'); } else if (this.age > this.bumpT) { this.bumpT = this.age + .6; this.tell('bump'); } h.x = c.x + c.dx * f + c.dz * side * 1.4; h.z = c.z + c.dz * f - c.dx * side * 1.4; h.v *= .6; } }
    if (this.demo) return;
    if (this.combo && !h.air && !h.grind && !h.loop && !h.track) { this.combo.t -= dt; if (this.combo.t <= 0) this.bank(); }

    TOKENS.forEach((t, i) => { if (!t.got && !F.tokens.includes(i) && near(h, t.x, t.z, 2) && Math.abs(h.y + 1 - t.y) < 2.2) { F.tokens.push(i); this.earn(10); h.boost = Math.min(3, h.boost + .34); this.tell('token', { n: F.tokens.length, of: TOKENS.length, t }); this.tell('save'); } });
    SPOTS.forEach((s, i) => { if (!F.spots.includes(i) && near(h, s.x, s.z, 15)) { F.spots.push(i); this.earn(20); this.tell('spot', { spot: s, n: F.spots.length, of: SPOTS.length }); this.tell('save'); } });
    const L = LAND.chair; if (L && !this.job && !h.air && !h.down && near(h, L.from[0], L.from[1], 2.2)) { h.put(L.to[0], L.to[1], L.yaw, 4); this.combo = null; this.tell('combo', null); this.tell('chair'); } // the chairlift
    if (this.way && near(h, this.way.x, this.way.z, 5)) { this.way = null; this.tell('arrive'); }

    const j = this.job;
    if (!j) { const o = JOBS.find(j => near(h, j.x, j.z, 4.2)) || null; if (o !== this.offer) { this.offer = o; this.tell('offer', o); } return; }
    this.t += dt; if (this.phase === 'ready') { const c = Math.ceil(-this.t); if (c !== this.count) { this.count = c; this.tell('count', c); } if (this.t >= 0) { this.phase = 'on'; this.jam = 0; } return; }
    if (j.kind === 'race') {
      const g = this.gates[this.gate]; if (near(h, g.x, g.z, 9)) { this.gate++; this.tell('gate'); if (this.gate >= this.gates.length) { this.gate = 0; this.lap++; if (this.lap >= this.laps) { const place = 1 + this.rivals.filter(r => r.end).length; this.finish(place <= 3, [1, .5, .25, 0][place - 1], { place, time: this.t }); } else this.tell('lap', { n: this.lap + 1, of: this.laps }); } }
      else if (this.t > 240) this.finish(false, 0, {});
    } else if (j.kind === 'run') { if (near(h, j.to[0], j.to[1], 5)) this.finish(true, 1, { time: this.t }); else if (this.t > j.time) this.finish(false, 0, { late: true }); }
    else if (this.t > j.time && !this.combo && !h.air || this.t > j.time + 8) { const n = this.jam || 0; this.finish(n >= j.goal, n >= j.goal ? 1 : 0, { score: n }); }
  }
}
export { TRICKS };
