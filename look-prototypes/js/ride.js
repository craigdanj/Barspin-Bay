// Riding: physics on the height field, the demo autopilot, and the articulated rider model.
import * as THREE from '../vendor/three.module.min.js';
import { Geo, M, T, heightAt, inLake, ROUTE } from './world.js';

const G = 12.5, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const TRICKS = [{ name: 'Tabletop', k: 'table', t: .75 }, { name: 'Barspin', k: 'bar', t: .6 }, { name: 'Backflip', k: 'flip', t: .95 }, { name: '360', k: 'spin', t: .85 }];

export class Ride {
  constructor(i = 0) { this.i = i; const p = ROUTE[i], q = ROUTE[(i + 2) % ROUTE.length]; Object.assign(this, { x: p.x, z: p.z, y: heightAt(p.x, p.z), yaw: Math.atan2(q.x - p.x, q.z - p.z), v: 6, vy: 0, air: false, airT: 0, trick: null, tt: 0, sink: 0, steer: 0, crank: 0, pitch: 0, roll: 0, squash: 0, ev: [], n: 0, from: [p.x, p.z] }); }
  // Distance along the route to the point we are nearest, searched forwards only.
  auto() {
    let best = 1e9, b = this.i; const n = ROUTE.length;
    for (let k = 0; k < 26; k++) { const j = (this.i + k) % n, d = (ROUTE[j].x - this.x) ** 2 + (ROUTE[j].z - this.z) ** 2; if (d < best) { best = d; b = j; } }
    this.i = b; const t = ROUTE[(b + Math.round(3 + this.v * .32)) % n];
    return { yaw: Math.atan2(t.x - this.x, t.z - this.z), v: ROUTE[(b + 2) % n].v, off: Math.sqrt(best) };
  }
  snap() { let m = 1e9; ROUTE.forEach((p, i) => { const d = Math.hypot(p.x - this.x, p.z - this.z); if (d < m) { m = d; this.i = i; } }); if (m > 5) this.place(this.i); }
  place(i) { const p = ROUTE[i], q = ROUTE[(i + 2) % ROUTE.length]; this.i = i; this.x = p.x; this.z = p.z; this.y = heightAt(p.x, p.z); this.yaw = Math.atan2(q.x - p.x, q.z - p.z); this.v = 5; this.vy = 0; this.air = false; this.trick = null; this.sink = 0; }
  // Seconds until landing and where, if nothing changes.
  predict() { let x = this.x, y = this.y, z = this.z, vy = this.vy, t = 0; const dx = Math.sin(this.yaw) * this.v, dz = Math.cos(this.yaw) * this.v; for (; t < 4; t += .03) { vy -= G * .03; y += vy * .03; x += dx * .03; z += dz * .03; const h = heightAt(x, z); if (y <= h && vy < 0) return { t, x, y: h, z }; } return { t, x, y, z }; }
  doTrick(k) { if (this.air && !this.trick && this.airT > .04) { const p = this.predict().t; this.trick = TRICKS[k]; this.tt = 0; this.td = clamp(p * .92, .45, 1.3); return true; } }
  hop() { if (!this.air && !this.sink) { this.vy = 4.9; this.air = true; this.airT = 0; this.from = [this.x, this.z]; this.ev.push({ t: 'jump' }); } }
  step(dt, inp) {
    if (this.demo && !this.sink) { this.idle = this.v < 1.2 && !this.air ? (this.idle || 0) + dt : 0; if (this.idle > 1.5) { this.idle = 0; this.place((this.i + ROUTE.length - 25) % ROUTE.length); } }
    if (this.sink) { this.sink -= dt; this.v *= .9; if (this.sink <= 0) { const i = this.i, r = this.safe; if (r && !this.demo) { this.x = r.x; this.z = r.z; this.y = heightAt(r.x, r.z); this.yaw = r.yaw + Math.PI; this.v = 0; this.sink = 0; this.air = false; } else this.place((i + ROUTE.length - 45) % ROUTE.length); } return; }
    const want = inp.yaw, top = inp.v ?? 0;
    if (!this.air) {
      if (want !== null) { const d = wrap(want - this.yaw), r = 4.4 - Math.min(this.v, 14) * .13, s = clamp(d * 7, -r, r); this.yaw += s * dt; this.steer += (s - this.steer) * Math.min(1, dt * 12); if (Math.abs(d) > 1.2) this.v *= 1 - 1.6 * dt; } else this.steer *= 1 - 8 * dt;
      const a = want === null ? -3.2 : top > this.v ? 8.5 * (1 - this.v / 22) : -8; this.v = Math.max(0, want !== null && top > this.v ? Math.min(top, this.v + a * dt) : Math.max(want === null ? 0 : top, this.v + a * dt)); if (inp.brake) this.v = Math.max(0, this.v - 16 * dt);
    } else this.steer *= 1 - 3 * dt;
    const dx = Math.sin(this.yaw) * this.v * dt, dz = Math.cos(this.yaw) * this.v * dt; let nx = this.x + dx, nz = this.z + dz, h = heightAt(nx, nz); const lim = this.y + .32 + Math.hypot(dx, dz) * 1.7;
    if (h > lim || Math.abs(nx) > 119 || Math.abs(nz) > 119) {
      if (heightAt(nx, this.z) <= lim && Math.abs(nx) < 119) nz = this.z; else if (heightAt(this.x, nz) <= lim && Math.abs(nz) < 119) nx = this.x; else { nx = this.x; nz = this.z; }
      const hit = this.v * (1 - Math.hypot(nx - this.x, nz - this.z) / (Math.hypot(dx, dz) || 1)); this.v = Math.max(0, this.v - hit * .5); if (hit > 3) this.ev.push({ t: 'bump' }); h = heightAt(nx, nz);
    }
    const run = Math.hypot(nx - this.x, nz - this.z);
    if (this.air) {
      this.vy -= G * dt; this.y += this.vy * dt; this.airT += dt; if (this.trick) { this.tt += dt / this.td; if (this.tt >= 1) { this.done = this.trick.name; this.trick = null; } }
      if (this.y <= h) { this.y = h; this.air = false; this.squash = Math.min(1, -this.vy / 8); const d = Math.hypot(nx - this.from[0], nz - this.from[1]); if (this.airT > .3) this.ev.push({ t: 'land', name: this.done, air: this.airT, d }); this.done = null; this.trick = null; this.vy = 0; }
    } else {
      const rise = h - this.y, slope = run > 1e-4 ? rise / run : 0; let vy = slope - (this.ps || 0) < .45 && slope < 1.7 ? Math.min(7.6, rise / dt) : 0; this.ps = slope; /* a sudden step is a kerb, not a ramp */ const yb = this.y + this.vy * dt - .5 * G * dt * dt;
      if (yb > h + .012 && this.v > 1.5) { this.air = true; this.airT = 0; this.y = Math.max(yb, h); this.vy -= G * dt; this.from = [nx, nz]; if (this.vy > 2.4 || this.y - h > 1) this.ev.push({ t: 'jump' }); }
      else { this.y = h; this.vy = vy; }
    }
    this.x = nx; this.z = nz; this.crank += (this.air ? 0 : want !== null && top >= this.v - .5 ? this.v * .55 : 0) * dt * 2; this.squash *= 1 - 5 * dt; this.wheel = (this.wheel || 0) + this.v * dt / .25;
    if (!this.air && h < -.3 && inLake(nx, nz)) { this.sink = 1; this.ev.push({ t: 'splash' }); return; }
    if (!this.air && !inLake(nx, nz, 1.5) && (this.st = (this.st || 0) + dt) > .5) { this.st = 0; this.safe = { x: nx, z: nz, yaw: this.yaw }; }
    const s = Math.sin(this.yaw) * .5, c = Math.cos(this.yaw) * .5; let tp; if (this.air) tp = -Math.atan2(this.vy, Math.max(this.v, 3)) * .75; else { const f = heightAt(nx + s, nz + c), b = heightAt(nx - s, nz - c); tp = Math.abs(f - b) < 1.5 ? -Math.atan2(f - b, 1) : 0; } this.pitch += (tp - this.pitch) * Math.min(1, dt * (this.air ? 6 : 16));
    this.roll += ((this.air ? 0 : clamp(-this.steer * this.v * .034, -.55, .55)) - this.roll) * Math.min(1, dt * 9);
  }
}

/* ---------- model ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V();
export class RiderModel {
  constructor(mat, jersey = M.jersey, frame = M.frame, helmet = M.helmet) {
    const mk = f => { const g = new Geo(); f(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
    const cap = (r, l, m) => mk(g => g.add(new THREE.CapsuleGeometry(r, l, 5, 10), new THREE.Matrix4(), m));
    this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.pivot); this.pivot.add(this.body); this.pivot.position.y = .7; this.body.position.y = -.7; this.root.scale.setScalar(1.55);
    const wheel = () => mk(g => { const q = new THREE.Matrix4().makeRotationY(Math.PI / 2); g.add(new THREE.TorusGeometry(.225, .042, 8, 22), q, M.black); g.add(new THREE.TorusGeometry(.18, .014, 5, 20), q, M.rim); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; g.rod([0, Math.cos(a) * .18, Math.sin(a) * .18], [0, -Math.cos(a) * .18, -Math.sin(a) * .18], .007, M.rim, 4); } g.rod([-.09, 0, 0], [.09, 0, 0], .026, frame); });
    this.bike = new THREE.Group(); this.body.add(this.bike);
    this.bike.add(mk(g => { const bb = [0, .29, -.06], st = [0, .55, -.17], h0 = [0, .52, .3], h1 = [0, .64, .27]; g.rod(bb, h0, .034, frame, 8); g.rod(st, h1, .028, frame, 8); g.rod(bb, st, .028, frame, 8); g.rod(h0, h1, .036, frame, 8); for (const s of [-.07, .07]) { g.rod([s * .6, .29, -.08], [s, .25, -.44], .018, frame); g.rod([s * .4, .5, -.17], [s, .25, -.44], .016, frame); g.rod([s, .25, -.44], [s * 3.1, .25, -.44], .026, M.rim); } g.box(0, .6, -.2, .13, .055, .27, M.black, { tw: .1, td: .24 }); }));
    this.rw = wheel(); this.rw.position.set(0, .25, -.44); this.bike.add(this.rw);
    this.front = new THREE.Group(); this.front.position.set(0, .6, .285); this.bike.add(this.front);
    this.front.add(mk(g => { for (const s of [-.075, .075]) { g.rod([s * .7, -.1, .02], [s, -.35, .22], .019, frame); g.rod([s, -.35, .22], [s * 3, -.35, .22], .026, M.rim); g.rod([s * .6, .06, .03], [s * 2.6, .34, -.02], .017, frame); g.rod([s * 2.6, .34, -.02], [s * 4.9, .36, -.07], .017, frame); g.rod([s * 3.7, .35, -.045], [s * 5, .36, -.07], .028, M.ride); } g.rod([-.15, .23, 0], [.15, .23, 0], .014, frame); g.box(0, .03, .04, .07, .07, .1, M.rim); g.box(0, .26, .03, .2, .15, .02, M.trim); g.box(0, .12, .07, .07, .06, .05, M.head, { type: T.glow }); }));
    this.fw = wheel(); this.fw.position.set(0, -.35, .22); this.front.add(this.fw);
    this.cr = mk(g => { g.add(new THREE.CylinderGeometry(.08, .08, .02, 16), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(.055, 0, 0), M.rim); for (const s of [-1, 1]) { g.rod([s * .08, 0, 0], [s * .08, s * .17, 0], .018, M.black); g.box(s * .14, s * .17 - .012, 0, .11, .025, .1, M.ride); } }); this.cr.position.set(0, .29, -.06); this.bike.add(this.cr);
    this.torso = mk(g => { g.add(new THREE.CapsuleGeometry(.155, .25, 6, 14), new THREE.Matrix4().makeScale(1.16, 1, .86), jersey); g.box(0, -.1, -.2, .26, .32, .13, M.black, { tw: .22, td: .1 }); g.box(0, -.02, -.262, .2, .06, .02, M.ride); });
    this.head = mk(g => { g.ball(0, 0, 0, .125, M.skin); g.add(new THREE.SphereGeometry(.168, 18, 12, 0, 6.2832, 0, 1.75), new THREE.Matrix4().makeScale(.95, 1, 1.12).setPosition(0, .03, -.01), helmet); g.box(0, .075, .17, .2, .022, .13, M.black); for (const x of [-.05, 0, .05]) g.box(x, .15, -.02, .022, .05, .2, M.ride); });
    this.body.add(this.torso, this.head); this.L = [-1, 1].map(s => { const o = { s, th: cap(.085, .32, M.pants), sh: cap(.066, .32, M.pants), ua: cap(.062, .2, jersey), fa: cap(.047, .2, M.skin), ft: mk(g => g.box(0, -.035, .05, .1, .085, .27, M.shoe, { tw: .085, td: .2, tz: -.02 })), hd: mk(g => g.ball(0, 0, 0, .06, M.black)) }; this.body.add(o.th, o.sh, o.ua, o.fa, o.ft, o.hd); return o; });
  }
  bone(m, a, b) { m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, t1.subVectors(b, a).normalize()); }
  ik(A, B, l1, l2, pole, a, b) { const d = t2.subVectors(B, A), L = clamp(d.length(), .05, (l1 + l2) * .995), n = d.clone().normalize(), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); const p = t3.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(), J = A.clone().addScaledVector(n, k).addScaledVector(p, h), E = A.clone().addScaledVector(n, L); this.bone(a, A, J); this.bone(b, J, E); return E; }
  update(r, dt) {
    this.root.position.set(r.x, r.y - (r.sink ? (1 - r.sink) * 1.6 : 0), r.z); this.root.rotation.y = r.yaw; const k = r.trick ? r.tt * r.tt * (3 - 2 * r.tt) : 0, bell = r.trick ? Math.sin(Math.PI * clamp(r.tt, 0, 1)) : 0, t = r.trick?.k;
    this.pivot.rotation.set(0, 0, 0); this.pivot.rotation.order = 'YXZ'; this.pivot.rotation.x = r.pitch - (t === 'flip' ? k * 6.2832 : 0); this.pivot.rotation.y = t === 'spin' ? k * 6.2832 : 0; this.pivot.rotation.z = r.roll;
    this.bike.rotation.set(0, 0, 0); this.bike.position.set(0, 0, 0); if (t === 'table') { this.bike.rotation.z = -bell * 1.25; this.bike.position.set(-bell * .1, bell * .32, bell * .05); }
    this.front.rotation.set(-.12, clamp(r.steer * .16, -.5, .5) + (t === 'bar' ? k * 6.2832 : 0) + (t === 'table' ? bell * .9 : 0), 0); this.rw.rotation.x = this.fw.rotation.x = r.wheel || 0; this.cr.rotation.x = r.crank;
    this.sq = (this.sq || 0) + ((r.air ? (r.vy > 1 ? .02 : .1) : r.squash * .22 + Math.min(.08, r.v * .006)) - (this.sq || 0)) * Math.min(1, dt * 12); const tuck = this.sq + (t === 'flip' || t === 'spin' ? bell * .14 : 0), pump = r.air ? 0 : Math.sin(r.crank * 2) * .012;
    const lean = -r.roll * .1, hip = V(lean, 1 - tuck * 1.3 + pump, -.3), ch = V(lean * .4, 1.36 - tuck * 1.5 + pump, .06), mid = hip.clone().lerp(ch, .56);
    this.torso.position.copy(mid); this.torso.quaternion.setFromUnitVectors(up, t1.subVectors(ch, hip).normalize()); this.head.position.set(ch.x, ch.y + .235, ch.z + .11); this.head.rotation.set(.12, clamp(r.steer * .12, -.4, .4), 0);
    this.body.updateMatrixWorld(true); const inv = this.body.matrixWorld.clone().invert();
    for (const o of this.L) {
      const s = o.s, foot = V(s * .15, s * .17, 0).applyMatrix4(this.cr.matrixWorld).applyMatrix4(inv); foot.y += .07; const E = this.ik(V(hip.x + s * .09, hip.y - .04, hip.z), foot, .43, .43, V(s * .45, .25, 1), o.th, o.sh); o.ft.position.copy(E); o.ft.rotation.set(.1, s * .12, 0);
      let hand = V(s * .33, .365, -.065); if (t === 'bar' && r.tt < .86) hand = V(ch.x + s * (.4 + bell * .12), ch.y - .16, ch.z + .22); else hand.applyMatrix4(this.front.matrixWorld).applyMatrix4(inv); const H = this.ik(V(ch.x + s * .19, ch.y - .01, ch.z), hand, .29, .29, V(s * .9, .25, -.35), o.ua, o.fa); o.hd.position.copy(H);
    }
  }
}
