// What the bike rides on. The whole city is one height field: roads, terrain grids, water and solid shapes.
// 1 unit = 1 metre. The camera looks towards -x,-z.
export const R = [-216, -144, -72, 0, 72, 144, 216];   // road centre lines, both ways
export const WALK = .12, HALF = 6, EDGE = 236;          // kerb height, half road width, sea wall
// Road pieces left out so that some blocks join into larger places.
const noV = new Set(['3,3', '3,4', '1,4', '1,5', '5,4', '5,5', '5,2']), noH = new Set(['5,0', '5,1', '5,4', '5,5']);
export const hasV = (i, j) => i >= 0 && i < 7 && j >= 0 && j < 6 && !noV.has(i + ',' + j);  // road x=R[i], z from R[j] to R[j+1]
export const hasH = (j, i) => i >= 0 && i < 6 && j >= 0 && j < 7 && !noH.has(j + ',' + i);  // road z=R[j], x from R[i] to R[i+1]
const near = v => { const k = Math.round((v + 216) / 72); return k >= 0 && k < 7 && Math.abs(v - R[k]) < HALF ? k : -1; };
const seg = v => Math.max(0, Math.min(5, Math.floor((v + 216) / 72)));
export function inRoad(x, z) {
  if (Math.abs(x) > 222 || Math.abs(z) > 222) return false;
  const i = near(x), j = near(z);
  if (i >= 0 && j >= 0) return hasV(i, j) || hasV(i, j - 1) || hasH(j, i) || hasH(j, i - 1);
  if (i >= 0) return hasV(i, seg(z)); if (j >= 0) return hasH(j, seg(x)); return false;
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
// Signed distance to a rounded rectangle: negative inside.
export const boxDist = (x, z, cx, cz, w, d, r) => { const a = Math.abs(x - cx) - w / 2 + r, b = Math.abs(z - cz) - d / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
// A curved hole: s metres in from the rim, bank metres of curve, D metres deep.
export const dish = (s, bank, D) => s <= 0 ? 0 : -D * (1 - Math.pow(1 - Math.min(1, s / bank), 1.8));

/* ---------- water ---------- */
export const LAKE = { x: 0, z: 33 };
export const lakeR = t => { const c = Math.cos(t); return 5 + 38 * c * c + Math.abs(c) ** 1.5 * (1.8 * Math.sin(3 * t + 1) + 1.2 * Math.sin(5 * t)); };
export const LONG = { x: 146, z: 148 };
export const longR = t => 37 + 6 * Math.sin(2 * t + .6) + 3.2 * Math.sin(3 * t + 2) + 1.4 * Math.sin(5 * t);
export const BASIN = { x0: 160, z0: -132, x1: 202, z1: -92 };
const inside = (L, f, x, z, m) => { const dx = x - L.x, dz = z - L.z; return Math.hypot(dx, dz) < f(Math.atan2(dz, dx)) + m; };
export function inWater(x, z, m = 0) {
  if (Math.abs(x) > EDGE - m || Math.abs(z) > EDGE - m) return true;
  if (Math.abs(x) < 66 && z > 6 && z < 66) return inside(LAKE, lakeR, x, z, m);
  if (x > 84 && z > 84) return inside(LONG, longR, x, z, m);
  return x > BASIN.x0 - m && x < BASIN.x1 + m && z > BASIN.z0 - m && z < BASIN.z1 + m;
}

// Islands and the barge: fine to land on, but never where a wet rider is put back.
export const islet = (x, z) => (x > 112 && x < 178 && z > 138 && z < 158) || (x > 169 && x < 193 && z > -119 && z < -105) || (x > 19 && x < 29 && z > 28 && z < 38);

/* ---------- skatepark bowl and pump track, as in the look prototype ---------- */
export const BOWL = { x: -40, z: -42, R: 10, D: 2 };
export const bowlY = r => { const t = Math.min(1, Math.max(0, (r / BOWL.R - .4) / .6)); return -BOWL.D * (1 - Math.pow(t, 1.7)); };

export function heightAt(x, z) {
  let h = inRoad(x, z) ? 0 : WALK;
  if (inWater(x, z)) h = -.5;
  else {
    for (const t of TERRAIN) if (x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1) h = t.at(x, z);
    const br = Math.hypot(x - BOWL.x, z - BOWL.z); if (br < BOWL.R) h = bowlY(br) + WALK;
    if (Math.abs(x + 57) < 3 && z > 14 && z < 44) h += .42 * (1 - Math.cos((z - 14) / 30 * Math.PI * 10)) * Math.min(1, (3 - Math.abs(x + 57)) * 1.6);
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
export function railLine(a, b) { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); RAILS.push({ a, b, l, dx: dx / l, dz: dz / l, dy: (b[1] - a[1]) / l }); }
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
