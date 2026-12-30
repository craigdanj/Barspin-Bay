// Cars that find their own way round the streets, and people walking round the blocks.
import { LAND, RX, RZ, HALF, hasV, hasH } from './surface.js';
import { rng } from './geo.js';

const NX = RX.length, NZ = RZ.length;
const link = (a, b) => { const [i, j] = a, [m, n] = b; return i === m ? hasV(i, Math.min(j, n)) : hasH(j, Math.min(i, m)); };
const next = (a, from) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [a[0] + d[0], a[1] + d[1]]).filter(b => b[0] >= 0 && b[1] >= 0 && b[0] < NX && b[1] < NZ && link(a, b) && !(from && b[0] === from[0] && b[1] === from[1]));
const same = (o, c) => id(o.a) === id(c.a) && id(o.b) === id(c.b), id = n => n[0] * NZ + n[1], LANE = 2.3, IN = 9;
// A lane from one crossing to the next, on the right-hand side
const lane = (a, b) => { const x0 = RX[a[0]], z0 = RZ[a[1]], x1 = RX[b[0]], z1 = RZ[b[1]], dx = Math.sign(x1 - x0), dz = Math.sign(z1 - z0), ox = -dz * LANE, oz = dx * LANE; return { x0: x0 + dx * IN + ox, z0: z0 + dz * IN + oz, x1: x1 - dx * IN + ox, z1: z1 - dz * IN + oz, dx, dz, len: Math.abs(x1 - x0) + Math.abs(z1 - z0) - 2 * IN }; };

export class Traffic {
  constructor(n = LAND.cars, seed = 5) {
    this.R = rng(seed); this.lock = new Map(); this.cars = []; const used = new Set();
    while (this.cars.length < n) { const a = [Math.floor(this.R() * NX), Math.floor(this.R() * NZ)], o = next(a); if (!o.length) continue; const b = o[Math.floor(this.R() * o.length)], k = id(a) * 1000 + id(b); if (used.has(k)) continue; used.add(k); const c = { a, b, l: lane(a, b), s: Math.min(10 + this.R() * 30, lane(a, b).len - 8), v: 6, turn: null, x: 0, z: 0, dx: 0, dz: 1, i: this.cars.length }; this.place(c); this.cars.push(c); }
  }
  place(c) {
    if (c.turn) { const t = c.turn, u = c.s / t.len, k = 1 - u; c.x = k * k * t.p[0] + 2 * k * u * t.q[0] + u * u * t.r[0]; c.z = k * k * t.p[1] + 2 * k * u * t.q[1] + u * u * t.r[1]; const dx = 2 * k * (t.q[0] - t.p[0]) + 2 * u * (t.r[0] - t.q[0]), dz = 2 * k * (t.q[1] - t.p[1]) + 2 * u * (t.r[1] - t.q[1]), l = Math.hypot(dx, dz) || 1; c.dx = dx / l; c.dz = dz / l; }
    else { const l = c.l; c.x = l.x0 + l.dx * c.s; c.z = l.z0 + l.dz * c.s; c.dx = l.dx; c.dz = l.dz; }
  }
  // riders: anyone cars should brake for. A slow bike already beside the car is no reason to wait, or the two could block each other for good.
  step(dt, riders) {
    for (const c of this.cars) {
      let top = 7.5;
      for (const r of riders) if (r.y < 2) { const ex = r.x - c.x, ez = r.z - c.z; if (r.v < 3 && ex * c.dx + ez * c.dz < 3 && Math.abs(ex * c.dz - ez * c.dx) > 1.3) continue; const dx = r.x + Math.sin(r.yaw) * r.v * .5 - c.x, dz = r.z + Math.cos(r.yaw) * r.v * .5 - c.z, f = dx * c.dx + dz * c.dz; if (f > 0 && f < 11 && Math.abs(dx * c.dz - dz * c.dx) < 3) top = 0; }
      for (const o of this.cars) if (o !== c && (same(o, c) || c.turn && id(o.a) === id(c.b) && id(o.b) === id(c.n))) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * c.dx + dz * c.dz; if (f > 0 && f < 8.5 && Math.abs(dx * c.dz - dz * c.dx) < 1.6 && o.dx * c.dx + o.dz * c.dz > -.3) top = Math.min(top, f < 6.6 ? 0 : o.v); }
      if (!c.turn && c.s > c.l.len - 7) { // ask for the crossing, stop at the line until it is ours
        const k = id(c.b); if (!c.n) { const o = next(c.b, c.a); c.n = o[Math.floor(this.R() * o.length)] ?? c.a; }
        const l = lane(c.b, c.n), room = !this.cars.some(o => o !== c && !o.turn && id(o.a) === k && id(o.b) === id(c.n) && o.s < 7);
        const first = !this.cars.some(o => o !== c && !o.turn && same(o, c) && o.s > c.s); if (!this.lock.has(k) && room && first) this.lock.set(k, c); if (this.lock.get(k) !== c) top = Math.min(top, Math.max(0, (c.l.len - c.s) * 1.4));
        else if (c.s >= c.l.len) { const p = [c.l.x1, c.l.z1], r = [l.x0, l.z0], straight = Math.abs(c.l.dx * l.dx + c.l.dz * l.dz) > .5, q = straight ? [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2] : c.l.dx ? [r[0], p[1]] : [p[0], r[1]]; const d = Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.hypot(r[0] - q[0], r[1] - q[1]); c.turn = { p, q, r, len: d * (straight ? 1 : .82) }; c.nl = l; c.s = 0; }
      }
      if (c.turn) top = Math.min(top, 6);
      c.v += Math.max(-14 * dt, Math.min(4 * dt, top - c.v)); if (!c.turn && c.s > c.l.len - .2 && this.lock.get(id(c.b)) !== c) c.v = 0; c.s += c.v * dt;
      if (c.turn && c.s >= c.turn.len) { this.lock.delete(id(c.b)); c.a = c.b; c.b = c.n; c.n = null; c.l = c.nl; c.turn = null; c.s = 0; }
      this.place(c);
    }
  }
}

export class People {
  constructor(n = LAND.people) {
    const G = rng(9), loops = [], seen = new Set(); for (const [i, j, k, l] of LAND.joined || []) { for (let a = i; a <= k; a++) for (let b = j; b <= l; b++) seen.add(a * 100 + b); loops.push([i, j, k, l]); } for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) if (!seen.has(i * 100 + j)) loops.push([i, j, i, j]);
    const walks = LAND.walks || loops.map(([a, b, c, d]) => [RX[a] + HALF, RZ[b] + HALF, RX[c + 1] - HALF, RZ[d + 1] - HALF]);
    this.list = Array.from({ length: n }, (_, i) => { const [a, b, c, d] = walks[Math.floor(G() * walks.length)], o = 2.4 + G() * .8, x0 = a + o, z0 = b + o, x1 = c - o, z1 = d - o, L = 2 * (x1 - x0 + z1 - z0); return { x0, z0, x1, z1, L, s: G() * L, d: G() < .5 ? 1 : -1, v: 1.2 + G() * .5, k: i % 6, x: 0, z: 0, yaw: 0, off: 0, hop: 0 }; });
  }
  step(dt, r) {
    for (const p of this.list) {
      p.s = ((p.s + p.v * p.d * dt) % p.L + p.L) % p.L; let s = p.s, x, z, a; const w = p.x1 - p.x0, h = p.z1 - p.z0;
      if (s < w) { x = p.x0 + s; z = p.z0; a = PI2; } else if ((s -= w) < h) { x = p.x1; z = p.z0 + s; a = 0; } else if ((s -= h) < w) { x = p.x1 - s; z = p.z1; a = -PI2; } else { s -= w; x = p.x0; z = p.z1 - s; a = Math.PI; }
      const want = a + (p.d < 0 ? Math.PI : 0); p.yaw += Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) * Math.min(1, dt * 6);
      // Jump clear when the rider comes close
      const dx = x + Math.cos(a) * p.off - r.x, dz = z - Math.sin(a) * p.off - r.z, near = dx * dx + dz * dz < 7 && r.v > 2.5 && r.y < 1.5, side = Math.sign(dx * Math.cos(a) - dz * Math.sin(a)) || 1; if (near && !p.hop) { p.hop = .5; p.side = side; p.fresh = true; }
      p.hop = Math.max(0, p.hop - dt); p.off += ((p.hop ? p.side * 1.6 : 0) - p.off) * Math.min(1, dt * (p.hop ? 11 : 1.2)); p.x = x + Math.cos(a) * p.off; p.z = z - Math.sin(a) * p.off;
    }
  }
}
const PI2 = Math.PI / 2;
