// What the bike rides on. The whole map is one height field: roads, terrain grids, water and solid shapes.
import { MAP } from './maps.js';
import { WALK, HALF } from './shape.js';
export * from './shape.js';

export const LAND = (await import(`./maps/${MAP}/land.js`)).default;
const { X, Z, noV, noH } = LAND.roads, NX = X.length, NZ = Z.length;
export const RX = X, RZ = Z;
export const hasV = (i, j) => i >= 0 && i < NX && j >= 0 && j < NZ - 1 && !noV.has(i + ',' + j);  // road x=X[i], z from Z[j] to Z[j+1]
export const hasH = (j, i) => i >= 0 && i < NX - 1 && j >= 0 && j < NZ && !noH.has(j + ',' + i);  // road z=Z[j], x from X[i] to X[i+1]
const near = (v, R) => { for (let k = 0; k < R.length; k++) if (Math.abs(v - R[k]) < HALF) return k; return -1; };
const seg = (v, R) => { let k = 0; while (k < R.length - 2 && v >= R[k + 1]) k++; return k; };
export function inRoad(x, z) {
  if (!NX || x < X[0] - HALF || x > X[NX - 1] + HALF || z < Z[0] - HALF || z > Z[NZ - 1] + HALF) return false;
  const i = near(x, X), j = near(z, Z);
  if (i >= 0 && j >= 0) return hasV(i, j) || hasV(i, j - 1) || hasH(j, i) || hasH(j, i - 1);
  if (i >= 0) return hasV(i, seg(z, Z)); if (j >= 0) return hasH(j, seg(x, X)); return false;
}

/* ---------- solid shapes ---------- */
const cells = new Map(), CELL = 8, key = (i, j) => i * 1000 + j;
export function prim(o) {
  const r = Math.hypot(o.w, o.d) / 2;
  for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++) for (let j = Math.floor((o.z - r) / CELL); j <= Math.floor((o.z + r) / CELL); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
}
export const solid = (x, z, w, d, h, rot = 0) => prim({ x, z, w, d, y0: 0, h, e: 0, c: Math.cos(rot), s: Math.sin(rot) });

/* ---------- terrain grids: hills, ditches, pools, the race track ---------- */
export const TERRAIN = [];
export function terrain(x0, z0, x1, z1, st, fn) {
  const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), h = new Float32Array((nx + 1) * (nz + 1)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) h[j * (nx + 1) + i] = fn(x0 + i * sx, z0 + j * sz);
  const t = { x0, z0, x1, z1, nx, nz, sx, sz, h, at(x, z) { const u = Math.min(nx - 1e-6, Math.max(0, (x - x0) / sx)), v = Math.min(nz - 1e-6, Math.max(0, (z - z0) / sz)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * (nx + 1) + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + nx + 1] * (1 - a) + h[k + nx + 2] * a) * b; } };
  TERRAIN.push(t); return t;
}

/* ---------- water ---------- */
export const inWater = LAND.inWater, islet = LAND.islet, level = LAND.level ?? (() => 0); // level: how high the water stands
export const sunk = (x, z, h) => inWater(x, z) && h < level(x, z) - .3;

export function heightAt(x, z) {
  let h = inRoad(x, z) ? 0 : WALK;
  if (inWater(x, z)) h = level(x, z) - .5;
  else {
    for (const t of TERRAIN) if (x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1) h = t.at(x, z);
    if (LAND.shape) h = LAND.shape(x, z, h);
  }
  const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (l) for (const o of l) {
    const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
    if (Math.abs(lx) > o.w / 2 || Math.abs(lz) > o.d / 2) continue;
    const t = lz / o.d + .5, v = o.arch ? o.y0 + o.h * Math.sin(Math.PI * t) : o.y0 + (o.e ? o.h * Math.pow(t, o.e) : o.h);
    if (v > h) h = v;
  }
  return h;
}

/* ---------- rails and ledges you can grind ---------- */
export const RAILS = [];
export function railLine(a, b, keep = 0) { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), r = { a, b, l, dx: dx / l, dz: dz / l, dy: (b[1] - a[1]) / l, keep }; RAILS.push(r); return r; }
// A bent rail: short straight ones that lead into each other. keep: the slowest you can go on it
export function railPath(pts, keep) { let was = null; for (let i = 0; i < pts.length - 1; i++) { const r = railLine(pts[i], pts[i + 1], keep); if (was) { was.next = r; r.prev = was; } was = r; } }
// The rail under a bike in the air, if it is close and pointing the right way.
export function findRail(x, y, z, yaw, reach = 1) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = reach;
  for (const r of RAILS) {
    const px = x - r.a[0], pz = z - r.a[2], s = px * r.dx + pz * r.dz; if (s < .1 || s > r.l - .3) continue;
    const d = Math.abs(px * r.dz - pz * r.dx), ry = r.a[1] + r.dy * s, dot = fx * r.dx + fz * r.dz;
    if (d < bd && y < ry + .45 && y > ry - .45 && Math.abs(dot) > .62) { bd = d; best = { r, s, dir: Math.sign(dot) }; }
  }
  return best;
}

/* ---------- speed strips, air vents and loops ---------- */
// A strip sets a speed, v. A vent throws the bike up at speed up, and slows it to v so it lands where it should.
// Vents come in other kinds too. bounce: a trampoline, higher each time. aim: a cannon, which also turns you that way. kick: a bumper that throws you off.
export const PADS = [], LOOPS = [];
export const pad = (x, z, w, d, rot, v, up = 0, o = {}) => { const p = { x, z, w, d, rot, v, up, y: heightAt(x, z), c: Math.cos(rot), s: Math.sin(rot), ...o }; PADS.push(p); return p; };
export const padAt = (x, z, y) => { for (const p of PADS) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.c - dz * p.s) < p.w / 2 && Math.abs(dx * p.s + dz * p.c) < p.d / 2 && Math.abs(y - p.y) < 1.2) return p; } return null; };
// A loop is entered at x, z heading yaw. It is a circle of radius r that comes down shift metres to one side.
export const loop = (x, z, yaw, r, shift) => LOOPS.push({ x, z, r, shift, y: heightAt(x, z), yaw, s: Math.sin(yaw), c: Math.cos(yaw) });
// A track carries the bike along the frames in l (see tracks.js). v: its usual speed, need: how fast to enter, w: how wide the way in is.
export const TRACKS = [], HOOPS = [];
export const track = (name, l, o = {}) => { const t = { name, l, len: l.at(-1).d, v: 15, need: 5, w: 3.4, pts: 400, ...o }; TRACKS.push(t); return t; };
// A ring to jump through, facing yaw
export const hoop = (x, y, z, r, yaw) => HOOPS.push({ x, y, z, r, s: Math.sin(yaw), c: Math.cos(yaw) });
export const LOOP_V = 11; // slower than this and the bike just rolls underneath
