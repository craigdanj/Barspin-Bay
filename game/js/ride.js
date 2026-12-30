// Riding physics on the height field, plus the autopilot that other riders use.
import { LAND, heightAt, inWater, islet, sunk, findRail, PADS, padAt, LOOPS, LOOP_V, TRACKS, HOOPS } from './surface.js';
import { along } from './tracks.js';

export const G = 12.5, HOP = 4.9, TOP = 12.5, BOOST = 17;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Seconds each trick needs. Land before it is nearly done and you crash.
export const TRICKS = [
  { name: 'Barspin', k: 'bar', t: .48, pts: 100 }, { name: 'Tabletop', k: 'table', t: .58, pts: 120 }, { name: 'Tailwhip', k: 'whip', t: .64, pts: 200 },
  { name: '360', k: 'spin', t: .72, pts: 220 }, { name: 'Backflip', k: 'flip', t: .86, pts: 300 }];
// The same flick again, early in a trick, turns it into the big version. These need a long way to fall.
export const BIG = [
  { name: 'Double barspin', k: 'bar', t: .84, pts: 260, n: 2 }, { name: 'Superman', k: 'super', t: 1.05, pts: 420, n: 1 }, { name: 'Double tailwhip', k: 'whip', t: 1.16, pts: 560, n: 2 },
  { name: '720', k: 'spin', t: 1.25, pts: 620, n: 2 }, { name: 'Double backflip', k: 'flip', t: 1.45, pts: 900, n: 2 }];
export const DONE = .8, LATE = .7; // how much of a trick must be done to land it, and the last moment to double it
const ease = t => t * t * (3 - 2 * t);
// How far into the big trick we already are, so the spin carries on without a jump
const carry = (tt, b) => { const want = ease(Math.min(1, tt)) / b.n; let a = 0, z = 1; for (let i = 0; i < 14; i++) { const m = (a + z) / 2; if (ease(m) < want) a = m; else z = m; } return a; };

export class Ride {
  constructor(route, i = 0) { this.route = route; this.ev = []; this.boost = 1; this.boostT = 0; // boost: 0 to 3 charges
    this.place(i); this.wheel = this.crank = 0; }
  place(i) {
    const n = this.route.length; i = this.route.closed ? (i % n + n) % n : clamp(i, 0, n - 3); const p = this.route[i], q = this.route[(i + 2) % n];
    this.i = i; this.put(p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), 5);
  }
  put(x, z, yaw, v = 0) { Object.assign(this, { x, z, y: heightAt(x, z), yaw, v, vy: 0, air: false, airT: 0, trick: null, tt: 0, sink: 0, down: 0, steer: 0, pitch: 0, roll: 0, squash: 0, grind: null, loop: null, track: null, shot: null, hit: 0, padT: 0, noRail: 0, done: [], ps: 0, st: 0, from: [x, z], safe: { x, z, yaw } }); }
  // Autopilot: aim a little ahead on the route, at the speed marked there.
  auto(k = 1) {
    let best = 1e9, b = this.i; const r = this.route, n = r.length, I = j => r.closed ? j % n : Math.min(n - 1, j);
    for (let s = 0; s < 26; s++) { const j = I(this.i + s), d = (r[j].x - this.x) ** 2 + (r[j].z - this.z) ** 2; if (d < best) { best = d; b = j; } }
    this.i = b; const t = r[I(b + Math.round(3 + this.v * .32))]; return { yaw: Math.atan2(t.x - this.x, t.z - this.z), v: r[I(b + 2)].v * k, off: Math.sqrt(best), auto: true };
  }
  snap() { let m = 1e9; this.route.forEach((p, i) => { const d = Math.hypot(p.x - this.x, p.z - this.z); if (d < m) { m = d; this.i = i; } }); if (m > 5 || this.down || this.sink) this.place(this.i); }
  // Where and when we land if nothing changes.
  predict() { let { x, y, z, vy } = this, t = 0; const dx = Math.sin(this.yaw) * this.v, dz = Math.cos(this.yaw) * this.v; for (; t < 4; t += .03) { vy -= G * .03; y += vy * .03; x += dx * .03; z += dz * .03; const h = heightAt(x, z); if (y <= h && vy < 0) return { t, x, y: h, z }; } return { t, x, y, z }; }
  doTrick(k, again = true) {
    if (!this.air || this.down) return false; if (!this.trick) { this.trick = TRICKS[k]; this.tt = 0; this.ut = 0; return true; }
    if (!again || this.trick !== TRICKS[k] || this.tt > LATE) return false;
    const tt = carry(this.tt, BIG[k]); if ((DONE - tt) * BIG[k].t + .05 > this.predict().t) return false; // no time for it: keep the single
    this.tt = tt; this.trick = BIG[k]; this.ut = 0; return true;
  }
  hop() {
    if (this.sink || this.down || this.air || this.loop || this.track) return false;
    if (this.grind) this.offRail(HOP); else { this.vy = Math.max(HOP, this.vy + 2.2); this.takeoff(); }
    this.ev.push({ t: 'hop' }); return true;
  }
  burst() { if (this.boost < 1 || this.boostT > .2 || this.down || this.sink) return false; this.boost -= 1; this.boostT = 1.5; this.ev.push({ t: 'boost' }); return true; }
  takeoff() { this.air = true; this.airT = 0; this.from = [this.x, this.z]; this.done = []; }
  offRail(vy) { this.ev.push({ t: 'grindEnd', d: this.grind.d }); this.grind = null; this.noRail = .3; this.vy = vy; this.takeoff(); }
  crash(why) { if (this.down) return; this.down = 1.25; this.trick = null; this.grind = null; this.done = []; this.ev.push({ t: 'crash', why }); }
  step(dt, inp) {
    if (this.sink) { this.sink -= dt; this.v *= 1 - 6 * dt; if (this.sink <= 0) { if (this.demo) this.place(this.i - 45); else this.put(this.safe.x, this.safe.z, this.safe.yaw + Math.PI); } return; }
    if (this.down) { this.down -= dt; inp = { yaw: null, v: 0, brake: true }; if (this.down <= 0) { this.down = 0; if (this.demo) this.snap(); } }
    if (this.demo) { this.idle = this.v < 1.2 && !this.air ? (this.idle || 0) + dt : 0; if (this.idle > 1.5) { this.idle = 0; this.place(this.i - 25); } }
    this.noRail = Math.max(0, this.noRail - dt); this.squash *= 1 - 5 * dt; this.wheel += this.v * dt / .25;
    if (this.grind) return this.stepRail(dt, inp);
    if (this.loop) return this.stepLoop(dt);
    if (this.track) return this.stepTrack(dt);

    this.boostT = Math.max(0, this.boostT - dt); const want = inp.yaw, boosting = this.boosting = this.boostT > 0 && want !== null, top = boosting ? BOOST : inp.v ?? 0;
    if (!this.air) {
      if (want !== null) {
        const d = wrap(want - this.yaw), r = 4.4 - Math.min(this.v, 14) * .13, s = clamp(d * 7, -r, r); this.yaw += s * dt; this.steer += (s - this.steer) * Math.min(1, dt * 12);
        if (Math.abs(d) > 1.2) this.v *= 1 - (Math.abs(d) > 2.2 && !inp.auto ? 4 : 1.6) * dt;
      } else this.steer *= 1 - 8 * dt;
      if (this.padT > 0 && !inp.brake) this.padT -= dt; else if (want !== null && top > this.v) this.v = Math.min(top, this.v + (boosting ? 13 : 8.5) * (1 - this.v / 22) * dt); else this.v = Math.max(want === null ? 0 : top, this.v - (want === null ? 3.2 : inp.auto ? 8 : 2.2) * dt);
      if (inp.brake) this.v = Math.max(0, this.v - 9 * dt);
    } else { this.steer *= 1 - 3 * dt; if (want !== null && !inp.auto) { const r = this.shot ? .12 : .8; this.yaw += clamp(wrap(want - this.yaw) * 2, -r, r) * dt; } } this.want = want; this.auto1 = !!inp.auto;

    const dx = Math.sin(this.yaw) * this.v * dt, dz = Math.cos(this.yaw) * this.v * dt, lim = this.y + .32 + Math.hypot(dx, dz) * 1.7; let nx = this.x + dx, nz = this.z + dz, h = heightAt(nx, nz);
    if (h > lim) { // a wall: slide along it if we can
      if (heightAt(nx, this.z) <= lim) nz = this.z; else if (heightAt(this.x, nz) <= lim) nx = this.x; else { nx = this.x; nz = this.z; }
      const hit = this.v * (1 - Math.hypot(nx - this.x, nz - this.z) / (Math.hypot(dx, dz) || 1)); this.v = Math.max(0, this.v - hit * .5); h = heightAt(nx, nz);
      if (hit > 8.5 && !inp.auto) { this.v *= .3; this.crash('wall'); } else if (hit > 3) this.ev.push({ t: 'bump' });
    }
    const run = Math.hypot(nx - this.x, nz - this.z);
    if (this.air) {
      const y0 = this.y; this.vy -= G * dt; this.y += this.vy * dt; this.airT += dt;
      for (const H of HOOPS) { const at = (a, b) => (a - H.x) * H.s + (b - H.z) * H.c, p = at(this.x, this.z), q = at(nx, nz); if (p * q <= 0 && p !== q && Math.hypot((nx - H.x) * H.c - (nz - H.z) * H.s, (y0 + this.y) / 2 + .9 - H.y) < H.r) this.ev.push({ t: 'hoop', H }); }
      if (PADS.length && this.y < h + 1.4 && !this.down) { const p = padAt(nx, nz, this.y); if (p?.kick && this.airT > .15) { this.x = nx; this.z = nz; this.fling(p); return; } }
      if (this.trick) { this.ut += dt; this.tt += dt / this.trick.t; if (this.tt >= 1) { this.done.push(this.trick); this.trick = null; } }
      if (!this.noRail && this.vy < 1.4 && !this.down && !inp.auto) { const f = findRail(nx, this.y, nz, this.yaw); if (f && (!this.trick || this.tt > DONE)) { this.x = nx; this.z = nz; this.grab(f); return; } }
      if (this.y <= h) {
        this.y = h; this.air = false; this.squash = Math.min(1, -this.vy / 8); this.hit = -this.vy; this.vy = 0; if (this.shot) { this.v = Math.min(this.v, this.shot); this.shot = null; } const wet = sunk(nx, nz, h);
        if (this.trick && this.tt > DONE) { this.done.push(this.trick); this.trick = null; }
        if (this.trick && !wet) { this.x = nx; this.z = nz; this.v *= .6; this.crash('trick'); }
        else if (this.airT > .3 && !wet && !this.down) this.ev.push({ t: 'land', tricks: this.done, air: this.airT, d: Math.hypot(nx - this.from[0], nz - this.from[1]), from: this.from, to: [nx, nz] });
        this.trick = null; this.done = [];
      }
    } else {
      // A sudden step is a kerb, not a ramp, so it gives no lift.
      const rise = h - this.y, slope = run > 1e-4 ? rise / run : 0, vy = slope - this.ps < .45 && slope < 1.7 ? Math.min(LAND.lift, rise / dt) : 0, yb = this.y + this.vy * dt - .5 * G * dt * dt; this.ps = slope;
      if (yb > h + .012 && this.v > 1.5) { this.y = Math.max(yb, h); this.vy -= G * dt; const lift = this.vy > 2.4 || this.y - h > 1; this.x = nx; this.z = nz; this.takeoff(); if (lift) this.ev.push({ t: 'jump' }); }
      else { this.y = h; this.vy = vy; if (Math.abs(slope) < 1.2) this.v = clamp(this.v - G * slope * .45 * dt, 0, 21); }
    }
    if (!this.air && !this.down && PADS.length) { this.stunt(this.x, this.z, nx, nz); if (this.shot) return; }
    this.x = nx; this.z = nz; this.crank += (this.air ? 0 : want !== null && top >= this.v - .5 ? this.v * .55 : 0) * dt * 2;
    if (!this.air && sunk(nx, nz, h)) { this.sink = 1; this.trick = null; this.ev.push({ t: 'splash' }); return; }
    if (!this.air && !this.down && (this.st += dt) > .5 && !inWater(nx, nz, 1.6) && !islet(nx, nz)) { this.st = 0; this.safe = { x: nx, z: nz, yaw: this.yaw }; }
    const s = Math.sin(this.yaw) * .5, c = Math.cos(this.yaw) * .5; let tp;
    if (this.air) tp = -Math.atan2(this.vy, Math.max(this.v, 3)) * .75; else { const f = heightAt(nx + s, nz + c), b = heightAt(nx - s, nz - c); tp = Math.abs(f - b) < 1.5 ? -Math.atan2(f - b, 1) : 0; }
    this.pitch += (tp - this.pitch) * Math.min(1, dt * (this.air ? 6 : 16)); this.roll += ((this.air ? 0 : clamp(-this.steer * this.v * .034, -.55, .55)) - this.roll) * Math.min(1, dt * 9);
  }
  // Strips, vents and loops, touched while moving from x, z to nx, nz
  stunt(x, z, nx, nz) {
    const p = padAt(nx, nz, this.y); if (p) {
      if (p.up) return this.fling(p);
      if (Math.cos(this.yaw - p.rot) > .5) { if (this.padT < .8) this.ev.push({ t: 'strip' }); this.v = Math.max(this.v, p.v); this.padT = 1.4; }
    }
    if (this.v >= LOOP_V) for (const L of LOOPS) { const at = (a, b) => (a - L.x) * L.s + (b - L.z) * L.c; if (at(x, z) < 0 && at(nx, nz) >= 0 && Math.abs((nx - L.x) * L.c - (nz - L.z) * L.s) < 1.9 && Math.cos(this.yaw - L.yaw) > .8 && Math.abs(this.y - L.y) < 1) { this.loop = { L, a: 0, off: (nx - L.x) * L.c - (nz - L.z) * L.s }; this.yaw = L.yaw; this.steer = 0; this.ev.push({ t: 'loop' }); return; } }
    this.board(x, z, nx, nz);
  }
  // Thrown by a vent, trampoline, cannon or bumper
  fling(p) {
    let up = p.up; const kind = p.bounce ? 'bounce' : p.aim !== undefined ? 'cannon' : p.kick ? 'bumper' : 'vent';
    if (p.bounce) { up = Math.min(16, Math.max(up, this.hit + 2)); this.hit = 0; this.v = p.v; if (this.want != null) this.yaw = this.want; }
    else if (kind === 'cannon') { this.yaw = p.aim; this.v = p.v; this.x = p.x + Math.sin(p.aim) * p.out; this.z = p.z + Math.cos(p.aim) * p.out; this.y = p.y + p.lift; this.shot = p.end; }
    else if (p.kick) { this.yaw = Math.atan2(this.x - p.x, this.z - p.z); this.v = p.v; }
    else this.v = Math.min(this.v, p.v);
    if (this.trick) { if (this.tt > DONE) this.done.push(this.trick); this.trick = null; }
    this.steer = 0; this.vy = up; this.takeoff(); this.ev.push({ t: 'vent', kind });
  }
  stepLoop(dt) { // round the inside, upside down at the top, wheels always on the track
    const q = this.loop, L = q.L, R = L.r - 1.08; q.a += Math.max(10, this.v - 2.5 * (1 - Math.cos(q.a))) / R * dt; if (q.a >= 6.2832) { q.a = 6.2832; this.loop = null; }
    const f = Math.sin(q.a) * R, side = q.off * (1 - q.a / 6.2832) + L.shift * q.a / 6.2832; this.x = L.x + L.s * f + L.c * side; this.z = L.z + L.c * f - L.s * side; this.y = L.y + (1 - Math.cos(q.a)) * R; this.pitch = -q.a; this.roll = 0; this.yaw = L.yaw; this.squash = .35;
    if (!this.loop) { this.y = heightAt(this.x, this.z); this.pitch = 0; this.vy = 0; this.ps = 0; this.ev.push({ t: 'loopEnd' }); }
  }
  // Onto a track, if we cross its start the right way
  board(x, z, nx, nz) {
    for (const T of TRACKS) {
      if (this.v < T.need || this.auto1 && !T.auto) continue; const a = T.l[0], m = Math.hypot(a.f[0], a.f[2]), s = a.f[0] / m, c = a.f[2] / m, at = (p, q) => (p - a.p[0]) * s + (q - a.p[2]) * c, off = (nx - a.p[0]) * c - (nz - a.p[2]) * s;
      if (at(x, z) < 0 && at(nx, nz) >= 0 && Math.abs(off) < T.w / 2 && Math.sin(this.yaw) * s + Math.cos(this.yaw) * c > .7 && Math.abs(this.y - a.p[1]) < 1.2) { this.track = { T, s: 0, off }; this.steer = 0; this.ev.push({ t: 'track', T }); return; }
    }
  }
  stepTrack(dt) { // the track decides where we go; hills change the speed
    const q = this.track, T = q.T; this.boostT = Math.max(0, this.boostT - dt); this.boosting = this.boostT > 0; const here = along(T, q.s), top = T.v + (this.boosting ? 4 : 0);
    this.v = clamp(this.v + (-G * .45 * here.f[1] + (top - this.v) * 1.1) * dt, Math.min(9, T.v), T.v + 7); q.s += this.v * dt; const w = along(T, Math.min(q.s, T.len)), k = q.off * Math.max(0, 1 - q.s / 7), H = 1.085; // H: how high the middle of the rider is, which stays on the track's inside
    this.x = w.p[0] + w.x[0] * k + w.u[0] * H; this.y = w.p[1] + w.x[1] * k + (w.u[1] - 1) * H; this.z = w.p[2] + w.x[2] * k + w.u[2] * H;
    this.pitch = Math.asin(clamp(-w.f[1], -1, 1)); this.yaw = Math.atan2(w.f[0], w.f[2]); this.roll = Math.atan2(w.x[1], w.u[1]); this.squash = .3; this.crank += this.v * dt;
    if (q.s < T.len) return; const v = this.v, h = heightAt(this.x, this.z); this.track = null; this.ps = 0; this.v = v * Math.hypot(w.f[0], w.f[2]); this.vy = 0; this.ev.push({ t: 'trackEnd', T });
    if (this.y > h + .3) { this.vy = v * w.f[1]; this.takeoff(); this.ev.push({ t: 'jump' }); } else this.y = h;
  }
  grab({ r, s, dir }) {
    if (this.trick) { this.done.push(this.trick); this.trick = null; }
    this.air = false; this.vy = 0; this.v = Math.max(5, this.v); this.yaw = Math.atan2(r.dx * dir, r.dz * dir); this.grind = { r, s, dir, d: 0 }; this.steer = 0; this.squash = .5; this.ev.push({ t: 'grind', tricks: this.done }); this.done = [];
  }
  stepRail(dt) {
    const g = this.grind; let r = g.r; g.s += g.dir * this.v * dt; g.d += this.v * dt; if (g.s > r.l && g.dir > 0 && r.next) { g.s -= r.l; r = g.r = r.next; } else if (g.s < 0 && g.dir < 0 && r.prev) { r = g.r = r.prev; g.s += r.l; }
    if (r.keep) this.yaw += wrap(Math.atan2(r.dx * g.dir, r.dz * g.dir) - this.yaw) * Math.min(1, dt * 14); this.v = Math.max(4.5, r.keep, this.v - .7 * dt - r.dy * g.dir * G * .4 * dt); const s = clamp(g.s, 0, r.l);
    this.x = r.a[0] + r.dx * s; this.z = r.a[2] + r.dz * s; this.y = r.a[1] + r.dy * s + .04; this.pitch += (-Math.atan(r.dy * g.dir) - this.pitch) * Math.min(1, dt * 12); this.roll *= 1 - 8 * dt;
    if (g.s <= 0 || g.s >= r.l) this.offRail(1.1);
  }
}
