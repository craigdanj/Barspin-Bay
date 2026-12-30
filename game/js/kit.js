// Building blocks for the city: streets, ramps, rails, buildings, houses and street furniture.
// Each piece draws itself and adds its shape to the ride surface.
import { Geo, M, T, rng } from './geo.js';
import { WALK, prim, solid, railLine, heightAt, terrain, pad, loop } from './surface.js';
import { nearRoute } from './routes.js';
import * as THREE from '../vendor/three.module.min.js';

export const AMB = [255, 176, 92], COOL = [190, 235, 225], RED = [255, 84, 60], GRN = [90, 235, 190];
const PI = Math.PI;

export function makeKit(seedNo) {
  const G = new Geo(), S = new Geo(), W = new Geo(), lights = [], trees = [], foot = [], RND = rng(seedNo);
  const rr = (a, b) => a + (b - a) * RND(), pick = a => a[Math.floor(RND() * a.length)];
  const light = (x, z, r, c, i = 1) => lights.push({ x, z, r, c, i });
  const footprint = (x, z, w, d, h) => foot.push([x, z, w, d, h]);
  const free = (x, z, r = 2) => nearRoute(x, z) > r + 1.6 && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(o => { const h = heightAt(x + o[0], z + o[1]); return h > .05 && h < .2; });
  // Tree kinds: 0 green, 1 autumn, 2 conifer, 3 bush
  const tree = (x, z, s, k) => { const y = heightAt(x, z) - .02; trees.push({ x, z, y, s, k: k ?? (RND() < .24 ? 1 : 0), r: RND() * 6.28 }); if (k !== 3) prim({ x, z, w: .5, d: .5, y0: y, h: 3, e: 0, c: 1, s: 0 }); };
  const rect = (x0, z0, x1, z1, r = 0) => {
    if (!r) return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const o = []; for (const [cx, cz, a] of [[x1 - r, z0 + r, -PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, PI / 2], [x0 + r, z0 + r, PI]]) for (let i = 0; i <= 5; i++) { const t = a + i / 5 * PI / 2; o.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); }
    return o;
  };
  const ring = (cx, cz, f, n = 72) => Array.from({ length: n }, (_, k) => { const t = k / n * PI * 2, r = f(t); return [cx + Math.cos(t) * r, cz + Math.sin(t) * r]; });
  const strip = (x0, z0, x1, z1, y, m, t = 0) => G.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], m, t, 0, x1 - x0, z1 - z0, [0, 1, 0]);
  // A city block: pavement round the outside, one surface inside
  const block = (x0, z0, x1, z1, inner, type, holes = []) => {
    const o = rect(x0, z0, x1, z1, 5), i = rect(x0 + 4, z0 + 4, x1 - 4, z1 - 4, 2);
    G.poly(o, [i], WALK, M.walk, T.pavers); G.skirt(o, 0, WALK, M.curb); if (inner !== null) G.poly(i, holes, WALK, inner, type);
    G.ribbon([...o, o[0]], .34, WALK + .006, M.curb, T.mark);
  };
  // Terrain grid with its mesh. paint(x, z, h) returns [slot, treatment].
  const land = (x0, z0, x1, z1, st, fn, paint, lift = 0) => {
    const t = terrain(x0, z0, x1, z1, st, fn), id = new Map(), nx = t.nx + 1;
    const vert = (i, j, m, ty) => { const k = (j * nx + i) * 4096 + m * 64 + ty; let v = id.get(k); if (v !== undefined) return v; const H = (a, b) => t.h[Math.max(0, Math.min(t.nz, b)) * nx + Math.max(0, Math.min(t.nx, a))], dx = (H(i + 1, j) - H(i - 1, j)) / (2 * t.sx), dz = (H(i, j + 1) - H(i, j - 1)) / (2 * t.sz), l = Math.hypot(dx, 1, dz); id.set(k, v = G.vert([x0 + i * t.sx, H(i, j) + lift, z0 + j * t.sz], [-dx / l, 1 / l, -dz / l], m, 1, 0, 0, ty)); return v; };
    for (let j = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++) { const x = x0 + (i + .5) * t.sx, z = z0 + (j + .5) * t.sz, p = paint(x, z, t.at(x, z)); if (!p) continue; const [m, ty] = p, a = vert(i, j, m, ty), b = vert(i + 1, j, m, ty), c = vert(i + 1, j + 1, m, ty), d = vert(i, j + 1, m, ty); G.ix.push(a, c, b, a, d, c); }
    return t;
  };

  /* ---------- things to ride ---------- */
  // A ramp rises along its local +z; rot turns that towards (sin rot, cos rot). e curves it.
  const ramp = (x, z, w, d, h, rot, e, mat, o = {}) => {
    const y0 = o.y0 ?? WALK, c = Math.cos(rot), s = Math.sin(rot), N = e === 1 ? 1 : 8;
    const P = (lx, y, lz) => [x + lx * c + lz * s, y0 + y, z - lx * s + lz * c], Y = t => h * Math.pow(t, e), ty = o.type ?? T.wood, sk = o.sink ?? 0;
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N, dy = (Y(b) - Y(a)) / (d / N), l = Math.hypot(1, dy);
      S.quad(P(-w / 2, Y(a), (a - .5) * d), P(w / 2, Y(a), (a - .5) * d), P(w / 2, Y(b), (b - .5) * d), P(-w / 2, Y(b), (b - .5) * d), mat, ty, 0, w, d / N, [-dy / l * s, 1 / l, -dy / l * c]);
      for (const q of [-1, 1]) S.quad(P(q * w / 2, -sk, (a - .5) * d), P(q * w / 2, -sk, (b - .5) * d), P(q * w / 2, Y(b), (b - .5) * d), P(q * w / 2, Y(a), (a - .5) * d), o.side ?? mat, 0, 0, 1, 1, [q * c, 0, -q * s]);
    }
    S.quad(P(-w / 2, -sk, d / 2), P(w / 2, -sk, d / 2), P(w / 2, h, d / 2), P(-w / 2, h, d / 2), o.side ?? mat, 0, 0, w, h, [s, 0, c]);
    if (!o.noLip) { S.rod(P(-w / 2 - .05, h, d / 2 - .06), P(w / 2 + .05, h, d / 2 - .06), .11, M.ride, 6); const p = P(0, 0, d / 2); light(p[0], p[2], 4, GRN, .5); }
    if (o.chev) for (let k = 0; k < 3; k++) { const zz = -d / 2 - 2.2 - k * 1.7, cw = w * .24, Q = (lx, lz) => { const p = P(lx, .02, lz); if (o.drape) p[1] = heightAt(p[0], p[2]) + .05; return p; }; const a = Q(-cw, zz), b = Q(0, zz + 1), q = Q(cw, zz), f = Q(cw, zz + .55), g = Q(0, zz + 1.55), i = Q(-cw, zz + .55); G.quad(a, b, g, i, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); G.quad(b, q, f, g, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); }
    prim({ x, z, w, d, y0, h, e, c, s }); footprint(x, z, Math.abs(c) > .5 ? w : d, Math.abs(c) > .5 ? d : w, h);
  };
  const edge = (a, b) => { S.rod(a, b, .07, M.ride, 5); railLine(a, b); };
  // A raised slab. ledge: which long sides can be ground.
  const deck = (x, z, w, d, h, mat, type = 0, o = {}) => {
    const y0 = o.y0 ?? 0; S.box(x, y0, z, w, h, d, o.side ?? mat, { type: o.sideType ?? 0, top: mat, topType: type, bay: o.bay, seed: o.seed }); solid(x, z, w, d, y0 + h); footprint(x, z, w, d, h);
    if (o.ledge) { const y = y0 + h + .02; if (w >= d) for (const q of [-1, 1]) edge([x - w / 2, y, z + q * d / 2], [x + w / 2, y, z + q * d / 2]); else for (const q of [-1, 1]) edge([x + q * w / 2, y, z - d / 2], [x + q * w / 2, y, z + d / 2]); }
  };
  const rail = (a, b, gy) => { S.rod(a, b, .07, M.ride); railLine(a, b); const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 5)); for (let i = 0; i <= n; i++) { const t = .03 + .94 * i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; S.rod([x, gy ? gy(x, z) : y - .7, z], [x, y, z], .05, M.metal, 5); } };
  // Kicker, flat top and landing, all in dirt
  const table = (x, z, rot, w, h, up, flat, down, o = {}) => {
    const s = Math.sin(rot), c = Math.cos(rot), y0 = o.y0 ?? heightAt(x, z), L = up + flat + down, at = l => [x + s * (l - L / 2), z + c * (l - L / 2)], m = o.mat ?? M.dirt, type = o.type ?? T.dirt, a = at(up / 2), f = at(up + flat / 2), b = at(L - down / 2);
    ramp(a[0], a[1], w, up, h, rot, 1.6, m, { y0, type, chev: o.chev, drape: 1 });
    if (flat > 0 && !o.open) { S.box(f[0], y0, f[1], w, h, flat, m, { rot, top: m, topType: type }); prim({ x: f[0], z: f[1], w, d: flat, y0, h, e: 0, c, s }); }
    ramp(b[0], b[1], w, down, h, rot + PI, 1.15, m, { y0, type, noLip: 1 });
  };

  // Speed strip: arrows on a dark mat. v is the speed it gives.
  const boost = (x, z, rot, v = 19, w = 4.4, d = 6, drape) => {
    const s = Math.sin(rot), c = Math.cos(rot), y = heightAt(x, z), H = drape && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => heightAt(x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c)), sag = drape ? Math.max(0, y - (H[0] + H[1] + H[2] + H[3]) / 4) + .1 : 0,
      P = (lx, lz, up) => { const u = lx / w + .5, v = lz / d + .5; return [x + lx * c + lz * s, (drape ? (H[0] * (1 - u) + H[1] * u) * (1 - v) + (H[2] * (1 - u) + H[3] * u) * v + sag : y) + up, z - lx * s + lz * c]; }; pad(x, z, w, d, rot, v); light(x, z, 6, GRN, .8);
    G.quad(P(-w / 2, d / 2, .025), P(w / 2, d / 2, .025), P(w / 2, -d / 2, .025), P(-w / 2, -d / 2, .025), M.black, T.mark, 0, 1, 1, [0, 1, 0]);
    for (let k = 0; k < 4; k++) { const b = -d / 2 + .3 + k * 1.35, a = w * .4; for (const q of [-1, 1]) G.quad(P(q * a, b, .045), P(0, b + .8, .045), P(0, b + 1.35, .045), P(q * a, b + .55, .045), M.ride, T.mark, 0, 1, 1, [0, 1, 0]); }
  };
  // Air vent: a grille that blows the bike up at speed up, moving on at v.
  const vent = (x, z, up, v, w = 5) => {
    const y = heightAt(x, z); pad(x, z, w, w, 0, v, up); light(x, z, 8, GRN, 1); G.poly(rect(x - w / 2, z - w / 2, x + w / 2, z + w / 2), [], y + .025, M.black, T.mark); for (let k = -w / 2 + .5; k < w / 2; k += .8) G.poly(rect(x - w / 2 + .4, z + k, x + w / 2 - .4, z + k + .22), [], y + .05, M.metal, T.mark);
    for (const r of [.62, 1.35]) G.ribbon(ring(x, z, () => r, 20), .24, y + .06, M.ride, T.mark, 0, true); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.box(x + a * (w / 2 + .2), y, z + b * (w / 2 + .2), .4, .5, .4, M.accB);
  };
  // The loop: a band of track that winds round once and comes down beside where it started
  const loopTrack = (x, z, yaw, r = 5.5, shift = 3.6, w = 3) => {
    const s = Math.sin(yaw), c = Math.cos(yaw), y = heightAt(x, z), N = 44; loop(x, z, yaw, r, shift); const P = (a, q, o) => { const f = Math.sin(a) * (r + o), l = shift * a / 6.2832 + q; return [x + s * f + c * l, y + r - Math.cos(a) * (r + o) + .03, z + c * f - s * l]; };
    for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, m = (a + b) / 2, n = [-Math.sin(m) * s, Math.cos(m), -Math.sin(m) * c]; S.quad(P(a, -w / 2, 0), P(a, w / 2, 0), P(b, w / 2, 0), P(b, -w / 2, 0), i % 4 < 2 ? M.accB : M.trim, 0, 0, 1, 1, n); S.quad(P(a, -w / 2, .16), P(a, w / 2, .16), P(b, w / 2, .16), P(b, -w / 2, .16), M.accA, 0, 0, 1, 1, n.map(v => -v)); for (const q of [-1, 1]) S.rod(P(a, q * w / 2, .08), P(b, q * w / 2, .08), .1, M.ride, 5); }
    for (const [a, q] of [[2.2, -1], [4.08, 1], [2.2, 1], [4.08, -1]]) { const p = P(a, q * w / 2, .1), o = [x + s * Math.sin(a) * (r + 3) + c * (shift / 2 + q * (w / 2 + shift / 2 + 1)), y, z + c * Math.sin(a) * (r + 3) - s * (shift / 2 + q * (w / 2 + shift / 2 + 1))]; S.rod(o, p, .13, M.metal, 6); solid(o[0], o[2], .5, .5, y + 2); }
    light(x, z, 13, AMB, 1); footprint(x + c * shift / 2, z - s * shift / 2, 4, 4, 1);
  };

  /* ---------- buildings ---------- */
  const awn = [M.accA, M.accB, M.accC], walls = [M.wallA, M.wallB, M.wallC, M.wallD, M.wallE];
  const clutter = (x0, z0, x1, z1, y, h) => {
    const w = x1 - x0, d = z1 - z0, used = []; let p; if (w < 5 || d < 5) return;
    const spot = r => { for (let k = 0; k < 14; k++) { const x = rr(x0 + r + .6, x1 - r - .6), z = rr(z0 + r + .6, z1 - r - .6); if (used.every(u => Math.hypot(u[0] - x, u[1] - z) > u[2] + r)) { used.push([x, z, r]); return [x, z]; } } };
    if (h > 9 && (p = spot(2))) { S.box(p[0], y, p[1], 2.8, 2.4, 3.2, M.trim, { top: M.roofDark }); S.box(p[0], y, p[1] + 1.62, 1, 2, .06, M.accC); }
    if (h > 14 && RND() < .75 && (p = spot(2))) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.rod([p[0] + a, y, p[1] + b], [p[0] + a * .9, y + 2.2, p[1] + b * .9], .09, M.metal, 4); S.cyl(p[0], y + 2.2, p[1], 1.45, 1.4, 2.5, M.wood, { type: T.corr }); S.cyl(p[0], y + 4.7, p[1], 1.6, .05, 1.1, M.roofDark); }
    for (let i = 0, n = Math.floor(w * d / 55) + 1; i < n; i++) if (p = spot(1)) {
      const k = RND();
      if (k < .45) { S.box(p[0], y, p[1], 1.5, .95, 1.3, M.metal); S.cyl(p[0], y + .95, p[1], .5, .5, .05, M.black, { seg: 10 }); }
      else if (k < .65) S.box(p[0], y, p[1], 1.6, .35, 1.6, M.trim, { tw: 1.3, td: 1.3, top: M.glass, topType: T.skylight, seed: RND() });
      else if (k < .8) { S.cyl(p[0], y, p[1], .16, .16, 1.2, M.metal, { seg: 6 }); S.cyl(p[0], y + 1.2, p[1], .28, .1, .25, M.metal, { seg: 6 }); }
      else for (let q = 0; q < 3; q++) S.box(p[0], y + .25, p[1] - 1 + q, 1.8, .07, .85, M.glass);
    }
    if (RND() < .28 && (p = spot(2.6))) { S.box(p[0], y, p[1], 4.6, .18, 4, M.wood, { type: T.wood }); S.box(p[0] - 1.4, y + .18, p[1] - 1.4, 1.4, .5, .6, M.leafA, { type: T.leaf }); S.cyl(p[0] + .6, y, p[1] + .4, .05, .05, 2.2, M.metal, { seg: 5 }); S.cyl(p[0] + .6, y + 2, p[1] + .4, 1.5, .05, .55, pick(awn), { seg: 8 }); }
  };
  const building = (x0, z0, x1, z1, h, o = {}) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, seed = RND() * 50, wall = o.wall ?? pick(walls), shop = o.shop ?? true, low = shop && h < 5, g = shop ? (low ? h : 3.8) : 0, roof = o.roof ?? pick([M.roofDark, M.roofLight, M.roofLight]);
    if (shop) { S.box(cx, 0, cz, w - (low ? 0 : .3), g, d - (low ? 0 : .3), M.trim, { type: T.shop, bay: 3.4, seed, noTop: !low, top: roof, topType: T.roof }); if (!low) S.box(cx, g - .05, cz, w + .35, .32, d + .35, M.trim); }
    if (!low) S.box(cx, g, cz, w, h - g, d, wall, { type: o.type ?? T.windows, bay: o.type === T.curtain ? 1.7 : 2.5, floor: 3.2, seed, top: roof, topType: T.roof });
    if (!o.open) for (const [a, b, c, e] of [[cx, z0 + .2, w + .3, .4], [cx, z1 - .2, w + .3, .4], [x0 + .2, cz, .4, d], [x1 - .2, cz, .4, d]]) S.box(a, h, b, c, .7, e, o.type === T.curtain ? M.metal : M.trim);
    if (!o.bare) clutter(x0, z0, x1, z1, h, h);
    if (shop) {
      const aw = (ax, az, L, along) => { const m = pick(awn), y1 = 3.35, y0 = 2.75, q = 1.5; if (along) S.quad([ax - L / 2, y0, az + q], [ax + L / 2, y0, az + q], [ax + L / 2, y1, az], [ax - L / 2, y1, az], m, T.stripes, seed, L, 1); else S.quad([ax + q, y0, az + L / 2], [ax + q, y0, az - L / 2], [ax, y1, az - L / 2], [ax, y1, az + L / 2], m, T.stripes, seed, L, 1); };
      for (let s = x0 + 2.4; s < x1 - 2; s += 5.2) if (RND() < .75) { aw(s, z1 - .1, 3.6, 1); light(s, z1 + 2, 6.5, RND() < .7 ? AMB : COOL, .62); }
      for (let s = z0 + 2.4; s < z1 - 2; s += 5.2) if (RND() < .75) { aw(x1 - .1, s, 3.6, 0); light(x1 + 2, s, 6.5, RND() < .7 ? AMB : COOL, .62); }
      if (RND() < .7 && h > 8) { const c = RND() < .5, sh = Math.min(4.4, h - 6); S.box(x1 + .55, 4.6, z1 - 1, .9, sh, .28, c ? M.signA : M.signB, { type: T.glow, seed }); light(x1 + 1.5, z1 + .5, 9, c ? RED : GRN, .7); }
    } else light(cx, z1 + 1, 6, AMB, .4);
    solid(cx, cz, w, d, h); footprint(cx, cz, w, d, h);
  };
  const house = (cx, cz, w, d, h, rot90, o = {}) => {
    const seed = RND() * 50, wall = o.wall ?? pick([M.wallB, M.wallC, M.wallC, M.wallD, M.wallE]), rh = (rot90 ? w : d) * .42, tile = o.tile ?? pick([M.tile, M.tile, M.roofDark]);
    S.box(cx, 0, cz, w, h, d, wall, { type: T.windows, bay: 2.5, floor: h / Math.max(1, Math.round(h / 3)), seed });
    const X = w / 2 + .5, Z = d / 2 + .5, y = h - .15;
    const q = rot90 ? [[[-X, y, -Z], [-X, y, Z], [0, y + rh, Z], [0, y + rh, -Z]], [[X, y, Z], [X, y, -Z], [0, y + rh, -Z], [0, y + rh, Z]]] : [[[X, y, -Z], [-X, y, -Z], [-X, y + rh, 0], [X, y + rh, 0]], [[-X, y, Z], [X, y, Z], [X, y + rh, 0], [-X, y + rh, 0]]];
    q.forEach((v, i) => { const s = i ? 1 : -1, b = rot90 ? X : Z, l = Math.hypot(rh, b), n = rot90 ? [s * rh / l, b / l, 0] : [0, b / l, s * rh / l], p = v.map(k => [k[0] + cx, k[1], k[2] + cz]); S.quad(...p, tile, T.tiles, seed, rot90 ? 2 * Z : 2 * X, l, n); S.quad(...p.map(k => [k[0], k[1] - .16, k[2]]), M.trim, 0, 0, 1, 1, n); });
    for (const s of [-1, 1]) { const a = rot90 ? [[-w / 2, h, s * d / 2], [w / 2, h, s * d / 2], [0, h + rh * .93, s * d / 2]] : [[s * w / 2, h, -d / 2], [s * w / 2, h, d / 2], [s * w / 2, h + rh * .93, 0]]; S.tri(...a.map(k => [k[0] + cx, k[1], k[2] + cz]), rot90 ? [0, 0, s] : [s, 0, 0], wall, 0, seed); }
    S.box(cx + w * .24, h + .4, cz - d * .2, .9, rh + .3, .9, M.wallA, { top: M.black });
    solid(cx, cz, w, d, h + rh); footprint(cx, cz, w, d, h); light(cx, cz + d / 2 + 1.5, 6, AMB, .45);
  };

  /* ---------- street furniture ---------- */
  const lamp = (x, z, dx, dz) => { const y = Math.max(0, heightAt(x, z) - .1); S.cyl(x, y, z, .11, .07, 5.4, M.black, { seg: 5 }); S.rod([x, y + 5.35, z], [x + dx * 1.7, y + 5.6, z + dz * 1.7], .06, M.black, 4); const a = Math.abs(dx), b = Math.abs(dz); S.box(x + dx * 1.8, y + 5.45, z + dz * 1.8, .35 + a * .6, .16, .35 + b * .6, M.black); S.box(x + dx * 1.8, y + 5.39, z + dz * 1.8, .3 + a * .5, .07, .3 + b * .5, M.lamp, { type: T.glow }); solid(x, z, .3, .3, y + 5); light(x + dx * 2.6, z + dz * 2.6, 12, AMB, 1); };
  const pit = (x, z) => { if (nearRoute(x, z) < 3.2) return; G.quad([x - .8, .135, z + .8], [x + .8, .135, z + .8], [x + .8, .135, z - .8], [x - .8, .135, z - .8], M.dirt, T.dirt, 0, 1, 1, [0, 1, 0]); tree(x, z, rr(.75, 1)); };
  const bench = (x, z, rot) => { if (!free(x, z, 1)) return; const s = Math.sin(rot), c = Math.cos(rot); S.box(x, .45, z, 1.9, .09, .5, M.wood, { rot }); S.box(x - .27 * s, .6, z - .27 * c, 1.9, .4, .07, M.wood, { rot }); for (const q of [-.7, .7]) S.box(x + q * c, .1, z - q * s, .08, .38, .45, M.black, { rot }); solid(x, z, 1.9, .6, .6, rot); };
  const umbrella = (x, z, m = pick(awn)) => { S.cyl(x, .1, z, .05, .05, 2.3, M.metal, { seg: 5 }); S.cyl(x, 2, z, 1.6, .06, .6, m, { seg: 8 }); S.cyl(x, .1, z, .5, .5, .75, M.trim, { seg: 10 }); solid(x, z, 1, 1, 1); for (let k = 0; k < 3; k++) S.box(x + Math.cos(k * 2.1) * 1.05, .1, z + Math.sin(k * 2.1) * 1.05, .4, .45, .4, m); };
  const cart = (x, z, m = pick(awn)) => { S.box(x, .5, z, 2.2, .9, 1.2, m); S.box(x, 2.2, z, 2.7, .14, 1.9, M.trim, { type: T.stripes }); for (const [a, b] of [[-1, -.5], [1, -.5], [1, .5], [-1, .5]]) S.rod([x + a, 1.3, z + b], [x + a, 2.2, z + b], .035, M.metal, 4); S.cyl(x - .6, .1, z + .62, .32, .32, .08, M.black, { seg: 8 }); solid(x, z, 2.4, 1.3, 2.3); light(x, z, 7, AMB, .9); };
  const planter = (x, z, w = 1.3, d = 1.3) => { S.box(x, .1, z, w, .6, d, M.trim); for (let i = 0, n = Math.max(1, Math.round(Math.max(w, d) / 1.4)); i < n; i++) { const o = (i - (n - 1) / 2) * 1.4; S.ball(x + (w > d ? o : 0), 1.05, z + (w > d ? 0 : o), .78, M.leafA, { type: T.leaf, seg: 9 }); } solid(x, z, w, d, 1.3); };
  const bin = (x, z) => { S.cyl(x, .1, z, .28, .32, .85, M.metal, { seg: 8 }); solid(x, z, .6, .6, .9); };
  const container = (x, z, y, m, along) => { const w = along ? 6.1 : 2.5, d = along ? 2.5 : 6.1; S.box(x, y, z, w, 2.6, d, m, { type: T.corr, top: m, topType: T.corr }); solid(x, z, w, d, y + 2.6); footprint(x, z, w, d, 2.6); };
  const boat = (x, z, rot, m, sail) => { S.box(x, -.55, z, .9, .5, 2.3, m, { rot, tw: 1.3, td: 2.9, top: M.wood }); if (sail) { S.cyl(x, -.1, z, .05, .04, 3.6, M.trunk, { seg: 5 }); const c = Math.cos(rot), s = Math.sin(rot); S.tri([x, 3.4, z], [x - 1.7 * s, .5, z - 1.7 * c], [x, .5, z], [c, 0, -s], M.trim); S.tri([x, 3.1, z], [x + 1.3 * s, .5, z + 1.3 * c], [x, .5, z], [c, 0, -s], M.accA); } };
  const lakeWater = (L, f, n = 160, y = -.42) => { for (let k = 0; k < n; k++) for (let j = 0; j < 8; j++) { const t0 = k / n * 6.28319, t1 = (k + 1) / n * 6.28319, a = j / 8, b = (j + 1) / 8, P = (t, q) => [L.x + Math.cos(t) * f(t) * q, y, L.z + Math.sin(t) * f(t) * q]; W.tri(P(t0, a), P(t0, b), P(t1, b), [0, 1, 0], M.water, T.water, 0, [a, 0], [b, 0], [b, 0]); W.tri(P(t0, a), P(t1, b), P(t1, a), [0, 1, 0], M.water, T.water, 0, [a, 0], [b, 0], [a, 0]); } };
  return { G, S, W, lights, trees, foot, RND, rr, pick, light, footprint, free, tree, rect, ring, strip, block, land, ramp, deck, edge, rail, table, boost, vent, loopTrack, clutter, building, house, lamp, pit, bench, umbrella, cart, planter, bin, container, boat, lakeWater, awn, walls };
}

export function carGeo(S, m, x = 0, y = 0, z = 0, rot = 0, van) {
  const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], B = (lx, y0, lz, w, h, d, mat, o = {}) => { const p = at(lx, lz); S.box(p[0], y + y0, p[1], w, h, d, mat, { rot, ...o }); };
  B(0, .28, 0, 1.86, .52, 4.3, m, { tw: 1.78, td: 4.15 });
  if (van) { B(0, .8, -.35, 1.78, 1.2, 3.4, m, { tw: 1.66, td: 3.25 }); B(0, .95, 1.42, 1.6, .75, .3, M.glass, { tw: 1.5, td: .1, tz: -.1 }); }
  else B(0, .8, -.25, 1.66, .56, 2.35, M.glass, { tw: 1.36, td: 1.45, tz: -.08, top: m, topType: 0 });
  if (m === M.taxi) B(0, 1.36, -.3, .7, .2, .28, M.lamp, { type: T.glow });
  for (const lx of [-.84, .84]) for (const lz of [-1.35, 1.35]) { const p = at(lx, lz); S.add(new THREE.CylinderGeometry(.34, .34, .24, 10), new THREE.Matrix4().makeRotationY(rot).multiply(new THREE.Matrix4().makeRotationZ(PI / 2)).setPosition(p[0], y + .34, p[1]), M.black); }
  for (const q of [-.62, .62]) { B(q, .52, 2.13, .38, .16, .08, M.head, { type: T.glow }); B(q, .55, -2.13, .38, .14, .08, M.tail, { type: T.glow }); }
}
