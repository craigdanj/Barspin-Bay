// The city: geometry, ride surface (a height field), lights and the demo route.
// 1 unit = 1 metre. Camera looks towards -x,-z, so +x and +z walls are the ones you see.
import * as THREE from '../vendor/three.module.min.js';

// Material slots. Every look supplies its own colour for each slot.
export const MATS = ['road', 'walk', 'curb', 'paint', 'lane', 'grass', 'grass2', 'path', 'water', 'wallA', 'wallB', 'wallC', 'wallD', 'wallE',
  'roofDark', 'roofLight', 'trim', 'glass', 'metal', 'concrete', 'ride', 'wood', 'leafA', 'leafB', 'trunk', 'accA', 'accB', 'accC', 'dirt', 'lamp',
  'signA', 'signB', 'carA', 'carB', 'carC', 'black', 'skin', 'jersey', 'pants', 'helmet', 'frame', 'rim', 'shoe', 'jersey2', 'jersey3',
  'pedA', 'pedB', 'pedC', 'stone', 'taxi', 'head', 'tail', 'tile', 'base', 'puff', 'skateA', 'skateB'];
export const M = Object.fromEntries(MATS.map((k, i) => [k, i]));
// Surface treatments, drawn by the shader.
export const T = { plain: 0, windows: 1, shop: 2, curtain: 3, asphalt: 5, pavers: 6, grass: 7, slab: 8, wood: 9, roof: 10, tiles: 11, leaf: 12, water: 13, dirt: 14, corr: 15, skate: 17, glow: 19, stripes: 20, parking: 21, leg: 22, mark: 23 };

export function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const R = rng(20);
const rr = (a, b) => a + (b - a) * R();
const pick = a => a[Math.floor(R() * a.length)];

export class Geo {
  constructor() { this.p = []; this.n = []; this.m = []; this.f = []; }
  tri(a, b, c, n, mat, type = 0, seed = 0, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    for (const [v, u] of [[a, ua], [b, ub], [c, uc]]) {
      this.p.push(...v); this.n.push(...n); this.m.push(mat); this.f.push(u[0], u[1], seed, type);
    }
  }
  quad(a, b, c, d, mat, type = 0, seed = 0, w, h, n) {
    if (!n) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    }
    w ??= Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); h ??= Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    this.tri(a, b, c, n, mat, type, seed, [0, 0], [w, 0], [w, h]);
    this.tri(a, c, d, n, mat, type, seed, [0, 0], [w, h], [0, h]);
  }
  // Box with optional rotation about y, taper (tw, td = top size) and top shift.
  box(cx, y0, cz, w, h, d, mat, o = {}) {
    const { rot = 0, type = 0, seed = 0, top = mat, topType = o.topMat === undefined && type < 5 ? 0 : type, tw = w, td = d, tz = 0, bay = 0, floor = 0, noTop } = o;
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (x, y, z) => [cx + x * c + z * s, y, cz - x * s + z * c];
    const b = [P(-w / 2, y0, -d / 2), P(w / 2, y0, -d / 2), P(w / 2, y0, d / 2), P(-w / 2, y0, d / 2)];
    const y1 = y0 + h;
    const t = [P(-tw / 2, y1, -td / 2 + tz), P(tw / 2, y1, -td / 2 + tz), P(tw / 2, y1, td / 2 + tz), P(-tw / 2, y1, td / 2 + tz)];
    const fit = (l, u) => u ? Math.max(1, Math.round(l / u)) * u : l;
    const H = floor ? fit(h, floor) : h;
    const mid = [cx, y0 + h / 2, cz];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, L = i % 2 ? d : w;
      // outward normal
      let e = [b[i][0] - b[j][0], 0, b[i][2] - b[j][2]], g = [t[j][0] - b[j][0], h, t[j][2] - b[j][2]];
      let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
      const q = [(b[i][0] + b[j][0]) / 2 - mid[0], 0, (b[i][2] + b[j][2]) / 2 - mid[2]];
      if (n[0] * q[0] + n[2] * q[2] < 0) n = n.map(v => -v);
      this.quad(b[j], b[i], t[i], t[j], mat, type, seed + i * .13, fit(L, bay), H, n);
    }
    if (!noTop) this.quad(t[3], t[2], t[1], t[0], top, topType, seed, tw, td, [0, 1, 0]);
  }
  add(g, mtx, mat, type = 0, seed = 0) {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mtx);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.m.push(mat); this.f.push(0, 0, seed, type);
    }
  }
  cyl(x, y0, z, r0, r1, h, mat, o = {}) {
    this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg || 12), new THREE.Matrix4().makeTranslation(x, y0 + h / 2, z), mat, o.type, o.seed);
  }
  ball(x, y, z, r, mat, o = {}) {
    this.add(new THREE.SphereGeometry(r, 14, 10), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), mat, o.type, o.seed);
  }
  rod(a, b, r, mat, seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    this.add(new THREE.CylinderGeometry(r, r, l, seg), new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), mat);
  }
  poly(pts, holes, y, mat, type = 0, seed = 0) {
    const c = pts.map(p => new THREE.Vector2(p[0], p[1])), hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.area(c) < 0) c.reverse();
    hs.forEach(h => { if (THREE.ShapeUtils.area(h) > 0) h.reverse(); });
    const all = [...c, ...hs.flat()];
    for (const f of THREE.ShapeUtils.triangulateShape(c, hs)) this.tri(...f.map(i => [all[i].x, y, all[i].y]), [0, 1, 0], mat, type, seed);
  }
  skirt(pts, y0, y1, mat, inward, type = 0) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (inward) { nx = -nx; nz = -nz; }
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], mat, type, 0, l, y1 - y0, [nx, 0, nz]);
    }
  }
  ribbon(pts, w, y, mat, type = 0, seed = 0, closed) {
    const n = pts.length, L = [], RR = [];
    for (let i = 0; i < n; i++) {
      const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const yy = typeof y === 'function' ? y(pts[i]) : y;
      L.push([pts[i][0] - dz * w / 2, yy, pts[i][1] + dx * w / 2]); RR.push([pts[i][0] + dz * w / 2, yy, pts[i][1] - dx * w / 2]);
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; this.quad(L[i], RR[i], RR[j], L[j], mat, type, seed, w, 1, [0, 1, 0]); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 1)); g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 4));
    return g;
  }
}

/* ---------- ride surface ---------- */
const prims = [], cells = new Map(), CELL = 8, key = (i, j) => i * 1000 + j;
function prim(o) {
  prims.push(o); const r = Math.hypot(o.w, o.d) / 2;
  for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++) for (let j = Math.floor((o.z - r) / CELL); j <= Math.floor((o.z + r) / CELL); j++) {
    const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o);
  }
}
export const solid = (x, z, w, d, h, rot = 0) => prim({ x, z, w, d, y0: 0, h, e: 0, c: Math.cos(rot), s: Math.sin(rot) });

export const LAKE = { x: 0, z: 33 };
export const lakeR = t => { const c = Math.cos(t); return 5 + 38 * c * c + Math.abs(c) ** 1.5 * (1.8 * Math.sin(3 * t + 1) + 1.2 * Math.sin(5 * t)); };
export const inLake = (x, z, m = 0) => { const dx = x - LAKE.x, dz = z - LAKE.z; return Math.hypot(dx, dz) < lakeR(Math.atan2(dz, dx)) + m; };
const BOWL = { x: -40, z: -42, R: 10, D: 2 };
const bowlY = r => { const t = Math.min(1, Math.max(0, (r / BOWL.R - .4) / .6)); return -BOWL.D * (1 - Math.pow(t, 1.7)); };
const WALK = .12, inRoad = (x, z) => [-72, 72].some(a => Math.abs(x - a) < 6 || Math.abs(z - a) < 6) || Math.abs(z) < 6 || (Math.abs(x) < 6 && z < 0);

export function heightAt(x, z) {
  let h = inRoad(x, z) ? 0 : WALK;
  if (Math.abs(x) < 66 && z > 6 && z < 66 && inLake(x, z)) h = -.5;
  const br = Math.hypot(x - BOWL.x, z - BOWL.z); if (br < BOWL.R) h = bowlY(br) + WALK;
  if (Math.abs(x + 57) < 3 && z > 14 && z < 44) h += .42 * (1 - Math.cos((z - 14) / 30 * Math.PI * 10)) * Math.min(1, (3 - Math.abs(x + 57)) * 1.6);
  const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (l) for (const o of l) {
    const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
    if (Math.abs(lx) > o.w / 2 || Math.abs(lz) > o.d / 2) continue;
    const t = lz / o.d + .5, v = o.arch ? o.y0 + o.h * Math.sin(Math.PI * t) : o.y0 + (o.e ? o.h * Math.pow(t, o.e) : o.h);
    if (v > h) h = v;
  }
  return h;
}

/* ---------- demo route: lake gap, car park roof, roof gap, funbox, bowl, pump track ---------- */
const RP = [[0, 54], [0, 45], [0, 36], [0, 24], [0, 8], [0, -8], [.4, -18], [4, -26], [12, -29], [24, -29], [38, -29], [48, -28.4], [53.5, -25], [54, -19.5], [50, -16.3], [42, -16], [31, -16], [10, -16], [-6, -16], [-20, -16], [-36, -16], [-46, -17.5], [-53, -23], [-56, -32], [-54.5, -39], [-49, -42], [-40, -42], [-30, -42], [-20, -40.5], [-14, -34], [-13, -22], [-13.5, -9], [-18, 1], [-28, 4.8], [-44, 4.8], [-53, 7], [-57, 14], [-57, 44], [-55.5, 53], [-48, 59.5], [-30, 61], [-12, 61], [-3, 59.5]];
const curve = new THREE.CatmullRomCurve3(RP.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
export const ROUTE = curve.getSpacedPoints(560).slice(0, -1).map(p => ({ x: p.x, z: p.z, v: 12.5 }));
{
  const n = ROUTE.length, step = curve.getLength() / n;
  for (let i = 0; i < n; i++) {
    const a = ROUTE[(i + n - 3) % n], b = ROUTE[i], c = ROUTE[(i + 3) % n];
    let d = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z); d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    b.v = Math.min(12.5, Math.sqrt(15 / Math.max(.05, d / (3 * step))));
    if (b.x < -24 && b.x > -56 && b.z < -30) b.v = Math.min(b.v, 8.2);
    if (b.x < -53 && b.z > 12 && b.z < 46) b.v = Math.min(b.v, 8.5);
  }
  for (let k = 0; k < 2; k++) for (let i = n - 1; i >= 0; i--) { const q = ROUTE[(i + 1) % n].v; ROUTE[i].v = Math.min(ROUTE[i].v, Math.sqrt(q * q + 2 * 9 * step)); }
}
export const SPOTS = [
  { name: 'Lake gap', x: 0, z: 24 }, { name: 'Car park roof', x: 50, z: -28 }, { name: 'Bakery roof', x: 20, z: -16 },
  { name: 'Skatepark', x: -28, z: -16 }, { name: 'The bowl', x: -40, z: -42 }, { name: 'Pump track', x: -57, z: 28 }];
const routeDist = (x, z) => { let m = 1e9; for (let i = 0; i < ROUTE.length; i += 2) { const d = (ROUTE[i].x - x) ** 2 + (ROUTE[i].z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
const free = (x, z, r = 2) => routeDist(x, z) > r + 1.6 && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(o => { const h = heightAt(x + o[0], z + o[1]); return h > .05 && h < .2; });

/* ---------- build ---------- */
export function buildCity() {
  const G = new Geo(), S = new Geo(), lights = [], trees = [], foot = [];
  const light = (x, z, r, c, i = 1) => lights.push({ x, z, r, c, i });
  const AMB = [255, 176, 92], COOL = [190, 235, 225], RED = [255, 84, 60], GRN = [90, 235, 190];
  const tree = (x, z, s, k) => { trees.push({ x, z, s, k: k ?? (R() < .24 ? 1 : 0), r: R() * 6.28 }); solid(x, z, .5, .5, 3); };
  const footprint = (x, z, w, d, h) => foot.push([x, z, w, d, h]);
  const rect = (x0, z0, x1, z1, r = 0) => {
    if (!r) return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const o = []; for (const [cx, cz, a] of [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]]) for (let i = 0; i <= 6; i++) { const t = a + i / 6 * Math.PI / 2; o.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); }
    return o;
  };

  // Ground slab the whole diorama sits on
  S.box(0, -9, 0, 244, 4.5, 244, M.base);
  S.skirt(rect(-122, -122, 122, 122), -5, 0, M.base);
  // Roads
  const strip = (x0, z0, x1, z1, y, m, t = 0) => G.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], m, t, 0, x1 - x0, z1 - z0, [0, 1, 0]);
  for (const a of [-72, 72]) { strip(a - 8, -122, a + 8, 122, 0, M.road, T.asphalt); strip(-122, a - 8, 122, a + 8, 0, M.road, T.asphalt); }
  strip(-122, -8, 122, 8, 0, M.road, T.asphalt); strip(-8, -122, 8, 0, 0, M.road, T.asphalt);
  // Markings
  const road = (vert, c, from, to) => {
    const q = (a0, b0, a1, b1, y, m) => vert ? strip(c + b0, a0, c + b1, a1, y, m, T.mark) : strip(a0, c + b0, a1, c + b1, y, m, T.mark);
    q(from, -5.8, to, -4.2, .015, M.lane); q(from, 4.2, to, 5.8, .015, M.lane);
    for (let s = from + 1; s < to - 2; s += 5) q(s, -.09, s + 2.6, .09, .02, M.paint);
    for (const e of [from - 3.4, to + .6]) for (let k = -5.4; k < 5.2; k += 1.25) q(e, k, e + 2.8, k + .62, .02, M.paint);
    q(from - .1, .3, from + .25, 4.1, .02, M.paint); q(to - .25, -4.1, to + .1, -.3, .02, M.paint);
  };
  for (const c of [-72, 72]) for (const [a, b] of [[-118, -82], [-62, -10], [10, 62], [82, 118]]) road(true, c, a, b);
  for (const [a, b] of [[-118, -82], [-62, -10]]) road(true, 0, a, b);
  for (const c of [-72, 0, 72]) for (const [a, b] of [[-118, -82], [-62, -10], [10, 62], [82, 118]]) road(false, c, a, b);
  for (let i = 0; i < 26; i++) { const v = R() < .5, c = pick([-72, 0, 72]), s = rr(-110, 110), k = rr(-3, 3), p = v ? [c === 0 ? -72 : c, s] : [s, c]; const m = []; for (let j = 0; j < 14; j++) m.push([p[0] + (v ? k : 0) + Math.cos(j / 14 * 6.283) * .42, p[1] + (v ? 0 : k) + Math.sin(j / 14 * 6.283) * .42]); G.poly(m, [], .018, M.metal, T.mark); }

  // Blocks
  const block = (x0, z0, x1, z1, inner, type, holes = []) => {
    const o = rect(x0, z0, x1, z1, 5), i = rect(x0 + 4, z0 + 4, x1 - 4, z1 - 4, 2);
    G.poly(o, [i], WALK, M.walk, T.pavers); G.skirt(o, 0, WALK, M.curb); G.poly(i, holes, WALK, inner, type);
    G.ribbon([...o, o[0]], .34, WALK + .006, M.curb, T.mark);
  };
  const ring = (cx, cz, f, n = 72) => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, r = f(t); return [cx + Math.cos(t) * r, cz + Math.sin(t) * r]; });
  const lakePts = ring(LAKE.x, LAKE.z, lakeR, 160), bowlPts = ring(BOWL.x, BOWL.z, () => BOWL.R, 56);
  block(-66, -66, -6, -6, M.concrete, T.skate, [bowlPts]);
  block(6, -66, 66, -6, M.concrete, T.slab);
  block(-66, 6, 66, 66, M.grass, T.grass, [lakePts]);
  for (const [a, b] of [[-122, -78], [-66, -6], [6, 66], [78, 122]]) { block(-122, a, -78, b, M.concrete, T.slab); block(78, a, 122, b, M.grass, T.grass); }
  for (const [a, b] of [[-66, -6], [6, 66]]) block(a, -122, b, -78, M.concrete, T.slab);
  block(-66, 78, 66, 122, M.grass, T.grass);

  // Lake
  G.skirt(lakePts, -.62, WALK, M.stone, true); G.ribbon([...lakePts, lakePts[0]], .7, WALK + .02, M.stone, T.pavers);
  const water = new Geo();
  for (let k = 0; k < 160; k++) for (let j = 0; j < 8; j++) {
    const t0 = k / 160 * 6.28319, t1 = (k + 1) / 160 * 6.28319, a = j / 8, b = (j + 1) / 8, P = (t, q) => [LAKE.x + Math.cos(t) * lakeR(t) * q, -.42, LAKE.z + Math.sin(t) * lakeR(t) * q];
    water.tri(P(t0, a), P(t0, b), P(t1, b), [0, 1, 0], M.water, T.water, 0, [a, 0], [b, 0], [b, 0]); water.tri(P(t0, a), P(t1, b), P(t1, a), [0, 1, 0], M.water, T.water, 0, [a, 0], [b, 0], [a, 0]);
  }
  // Park paths
  const lakePath = Array.from({ length: 120 }, (_, k) => { const t = k / 120 * 6.28319, r = lakeR(t), x = Math.cos(t) * r; return [LAKE.x + Math.cos(t) * (r + 4), LAKE.z + Math.sin(t) * (r + 4 + 9 * Math.exp(-((x / 10) ** 2)))]; });
  G.ribbon(lakePath, 2.8, WALK + .03, M.path, T.dirt, 0, true);
  G.ribbon([[0, 6], [0, 12], [0, 21]], 4.4, WALK + .035, M.path, T.dirt); G.ribbon([[0, 44], [0, 52], [-2, 58], [-8, 61], [-28, 61], [-48, 59.5], [-54, 54.5], [-57, 45]], 3.6, WALK + .035, M.path, T.dirt);
  G.ribbon([[2, 58], [10, 60], [30, 58], [50, 48], [58, 36], [58, 18], [54, 6]], 2.8, WALK + .032, M.path, T.dirt);
  G.ribbon([[-52, 6], [-56, 10], [-57, 14]], 4, WALK + .035, M.path, T.dirt);
  // Pump track
  const pump = Array.from({ length: 61 }, (_, i) => [-57, 14 + i / 2]);
  for (let i = 0; i < 60; i++) for (const [a, b, m] of [[-3, -1.9, M.grass2], [-1.9, 1.9, M.dirt], [1.9, 3, M.grass2]]) {
    const z0 = pump[i][1], z1 = pump[i + 1][1], H = (x, z) => heightAt(-57 + x * .999, Math.min(43.99, Math.max(14.01, z))) + .04, A = [-57 + a, H(a, z0), z0], B = [-57 + b, H(b, z0), z0], C = [-57 + b, H(b, z1), z1], D = [-57 + a, H(a, z1), z1], dy = (H(0, z1) - H(0, z0)) / (z1 - z0), l = Math.hypot(1, dy);
    G.quad(A, B, C, D, m, m === M.dirt ? T.dirt : T.grass, 0, 1, 1, [0, 1 / l, -dy / l]);
  }

  /* --- ramps --- */
  const ramp = (x, z, w, d, h, rot, e, mat, o = {}) => { // rises along local +z
    const y0 = o.y0 ?? WALK, c = Math.cos(rot), s = Math.sin(rot), N = e === 1 ? 1 : 10;
    const P = (lx, y, lz) => [x + lx * c + lz * s, y0 + y, z - lx * s + lz * c], Y = t => h * Math.pow(t, e), ty = o.type ?? T.wood;
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N, dy = (Y(b) - Y(a)) / (d / N), l = Math.hypot(1, dy);
      S.quad(P(-w / 2, Y(a), (a - .5) * d), P(w / 2, Y(a), (a - .5) * d), P(w / 2, Y(b), (b - .5) * d), P(-w / 2, Y(b), (b - .5) * d), mat, ty, 0, w, d / N, [-dy / l * s, 1 / l, -dy / l * c]);
      for (const q of [-1, 1]) S.quad(P(q * w / 2, 0, (a - .5) * d), P(q * w / 2, 0, (b - .5) * d), P(q * w / 2, Y(b), (b - .5) * d), P(q * w / 2, Y(a), (a - .5) * d), o.side ?? mat, 0, 0, 1, 1, [q * c, 0, -q * s]);
    }
    S.quad(P(-w / 2, 0, d / 2), P(w / 2, 0, d / 2), P(w / 2, h, d / 2), P(-w / 2, h, d / 2), o.side ?? mat, 0, 0, w, h, [s, 0, c]);
    if (!o.noLip) { S.rod(P(-w / 2 - .05, h, d / 2 - .06), P(w / 2 + .05, h, d / 2 - .06), .11, M.ride, 8); light(P(0, 0, d / 2)[0], P(0, 0, d / 2)[2], 4, GRN, .5); }
    if (o.chev) for (let k = 0; k < 3; k++) { const zz = -d / 2 - 2.2 - k * 1.7, cw = w * .24, a = P(-cw, .02, zz), b = P(0, .02, zz + 1), q = P(cw, .02, zz), f = P(cw, .02, zz + .55), g = P(0, .02, zz + 1.55), i = P(-cw, .02, zz + .55); G.quad(a, b, g, i, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); G.quad(b, q, f, g, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); }
    prim({ x, z, w, d, y0, h, e, c, s }); footprint(x, z, Math.abs(c) > .5 ? w : d, Math.abs(c) > .5 ? d : w, h);
  };
  const deck = (x, z, w, d, h, mat, type = 0, o = {}) => { S.box(x, o.y0 ?? 0, z, w, h, d, o.side ?? mat, { type: o.sideType ?? 0, top: mat, topType: type }); solid(x, z, w, d, (o.y0 ?? 0) + h); footprint(x, z, w, d, h); };
  const PI = Math.PI;
  // Lake gap
  ramp(0, 41.7, 5, 5.4, 1.85, PI, 1.6, M.wood, { chev: 1 }); ramp(0, 23.8, 5.4, 5.4, 1.4, 0, 1.25, M.wood);
  // Funbox + skatepark
  ramp(-22.5, -16, 5, 5, 1.6, -PI / 2, 1.5, M.skateA, { chev: 1, type: T.slab }); deck(-27.75, -16, 5.5, 5, 1.6 + WALK, M.skateB, T.slab); ramp(-33, -16, 5, 5, 1.6, PI / 2, 1.2, M.skateA, { type: T.slab, noLip: 1 });
  S.rod([-25, 2.15, -13.9], [-30.5, 2.15, -13.9], .06, M.ride); for (const x of [-25.2, -27.7, -30.3]) S.rod([x, 1.7, -13.9], [x, 2.15, -13.9], .04, M.metal);
  ramp(-59, -26, 18, 3.6, 2, -PI / 2, 2.1, M.concrete, { type: T.slab }); deck(-61.4, -26, 1.2, 18, 2 + WALK, M.skateB, T.slab);
  ramp(-28, -59, 26, 3.6, 2, PI, 2.1, M.concrete, { type: T.slab }); deck(-28, -61.4, 26, 1.2, 2 + WALK, M.skateB, T.slab);
  ramp(-22, -29, 7, 3, 1.1, -PI / 2, 1.6, M.skateA, { type: T.slab }); ramp(-25, -29, 7, 3, 1.1, PI / 2, 1.6, M.skateA, { type: T.slab, noLip: 1 });
  for (const [x, z, w, d] of [[-42, -24, 7, .9], [-47, -55, .9, 6]]) deck(x, z, w, d, .5 + WALK, M.skateB, 0);
  S.rod([-36, .75, -25.5], [-29.5, .75, -25.5], .055, M.ride); for (const x of [-35.8, -29.7]) S.rod([x, 0, -25.5], [x, .75, -25.5], .05, M.metal);
  // Bowl
  for (let k = 0; k < 56; k++) for (let j = 0; j < 14; j++) {
    const t0 = k / 56 * 6.28319, t1 = (k + 1) / 56 * 6.28319, a = j / 14 * BOWL.R, b = (j + 1) / 14 * BOWL.R, P = (t, r) => [BOWL.x + Math.cos(t) * r, bowlY(r) + WALK, BOWL.z + Math.sin(t) * r];
    const sl = (bowlY(b) - bowlY(a)) / (b - a), l = Math.hypot(1, sl), tm = (t0 + t1) / 2; G.quad(P(t0, a), P(t0, b), P(t1, b), P(t1, a), j < 6 ? M.skateA : M.skateB, T.slab, 0, 1, 1, [-sl * Math.cos(tm) / l, 1 / l, -sl * Math.sin(tm) / l]);
  }
  for (let k = 0; k < 56; k++) { const a = bowlPts[k], b = bowlPts[(k + 1) % 56]; S.rod([a[0], WALK + .02, a[1]], [b[0], WALK + .02, b[1]], .12, M.ride); }

  /* --- buildings --- */
  const awn = [M.accA, M.accB, M.accC], walls = [M.wallA, M.wallB, M.wallC, M.wallD, M.wallE];
  const clutter = (x0, z0, x1, z1, y, h) => {
    const w = x1 - x0, d = z1 - z0, used = [];
    const spot = r => { for (let k = 0; k < 14; k++) { const x = rr(x0 + r + .6, x1 - r - .6), z = rr(z0 + r + .6, z1 - r - .6); if (used.every(u => Math.hypot(u[0] - x, u[1] - z) > u[2] + r)) { used.push([x, z, r]); return [x, z]; } } };
    let p; if (w < 5 || d < 5) return;
    if (h > 9 && (p = spot(2))) { S.box(p[0], y, p[1], 2.8, 2.4, 3.2, M.trim, { top: M.roofDark }); S.box(p[0], y, p[1] + 1.62, 1, 2, .06, M.accC); }
    if (h > 14 && R() < .75 && (p = spot(2))) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) S.rod([p[0] + a, y, p[1] + b], [p[0] + a * .9, y + 2.2, p[1] + b * .9], .09, M.metal); S.cyl(p[0], y + 2.2, p[1], 1.45, 1.4, 2.5, M.wood, { type: T.corr }); S.cyl(p[0], y + 4.7, p[1], 1.6, .05, 1.1, M.roofDark); }
    for (let i = 0, n = Math.floor(w * d / 45) + 1; i < n; i++) if (p = spot(1)) {
      const k = R();
      if (k < .45) { S.box(p[0], y, p[1], 1.5, .95, 1.3, M.metal); S.cyl(p[0], y + .95, p[1], .5, .5, .05, M.black, { seg: 14 }); }
      else if (k < .65) { S.box(p[0], y, p[1], 1.6, .35, 1.6, M.trim, { tw: 1.3, td: 1.3, top: M.glass, topType: T.glow + 5 }); }
      else if (k < .8) { S.cyl(p[0], y, p[1], .16, .16, 1.2, M.metal, { seg: 8 }); S.cyl(p[0], y + 1.2, p[1], .28, .1, .25, M.metal, { seg: 8 }); }
      else for (let q = 0; q < 3; q++) S.box(p[0], y + .25, p[1] - 1 + q, 1.8, .07, .85, M.glass, { type: T.plain });
    }
    if (R() < .28 && (p = spot(2.6))) { S.box(p[0], y, p[1], 4.6, .18, 4, M.wood, { type: T.wood }); S.box(p[0] - 1.4, y + .18, p[1] - 1.4, 1.4, .5, .6, M.leafA, { type: T.leaf }); S.cyl(p[0] + .6, y, p[1] + .4, .05, .05, 2.2, M.metal, { seg: 5 }); S.cyl(p[0] + .6, y + 2, p[1] + .4, 1.5, .05, .55, pick(awn), { seg: 8 }); }
  };
  const building = (x0, z0, x1, z1, h, o = {}) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, seed = R() * 50, wall = o.wall ?? pick(walls), shop = o.shop ?? true, g = shop ? 3.8 : 0, roof = o.roof ?? pick([M.roofDark, M.roofLight, M.roofLight]);
    if (shop) { S.box(cx, 0, cz, w - .3, g, d - .3, M.trim, { type: T.shop, bay: 3.4, seed, noTop: 1 }); S.box(cx, g - .05, cz, w + .35, .32, d + .35, M.trim); }
    S.box(cx, g, cz, w, h - g, d, wall, { type: o.type ?? T.windows, bay: o.type === T.curtain ? 1.7 : 2.5, floor: 3.2, seed, top: roof, topType: T.roof });
    for (const [a, b, c, e] of [[cx, z0 + .2, w + .3, .4], [cx, z1 - .2, w + .3, .4], [x0 + .2, cz, .4, d], [x1 - .2, cz, .4, d]]) S.box(a, h, b, c, .7, e, o.type === T.curtain ? M.metal : M.trim);
    if (!o.bare) clutter(x0, z0, x1, z1, h, h);
    if (shop) {
      const aw = (ax, az, L, along) => { const m = pick(awn), y1 = 3.35, y0 = 2.75, q = 1.5; if (along) S.quad([ax - L / 2, y0, az + q], [ax + L / 2, y0, az + q], [ax + L / 2, y1, az], [ax - L / 2, y1, az], m, T.stripes, seed, L, 1); else S.quad([ax + q, y0, az + L / 2], [ax + q, y0, az - L / 2], [ax, y1, az - L / 2], [ax, y1, az + L / 2], m, T.stripes, seed, L, 1); };
      for (let s = x0 + 2.4; s < x1 - 2; s += 5.2) if (R() < .75) { aw(s, z1 - .1, 3.6, 1); light(s, z1 + 2, 6.5, R() < .7 ? AMB : COOL, .62); }
      for (let s = z0 + 2.4; s < z1 - 2; s += 5.2) if (R() < .75) { aw(x1 - .1, s, 3.6, 0); light(x1 + 2, s, 6.5, R() < .7 ? AMB : COOL, .62); }
      if (R() < .7 && h > 8) { const c = R() < .5, sy = 4.6, sh = Math.min(4.4, h - 6); S.box(x1 + .55, sy, z1 - 1, .9, sh, .28, c ? M.signA : M.signB, { type: T.glow, seed }); light(x1 + 1.5, z1 + .5, 9, c ? RED : GRN, .7); }
    } else light(cx, z1 + 1, 6, AMB, .4);
    solid(cx, cz, w, d, h); footprint(cx, cz, w, d, h);
  };
  const house = (cx, cz, w, d, h, rot90, o = {}) => {
    const seed = R() * 50, wall = o.wall ?? pick([M.wallB, M.wallC, M.wallC, M.wallD, M.wallE]), rh = (rot90 ? w : d) * .42, ov = .5, tile = o.tile ?? pick([M.tile, M.tile, M.roofDark]);
    S.box(cx, 0, cz, w, h, d, wall, { type: T.windows, bay: 2.5, floor: h / Math.max(1, Math.round(h / 3)), seed });
    const X = w / 2 + ov, Z = d / 2 + ov, y = h - .15;
    const q = rot90 ? [[[-X, y, -Z], [-X, y, Z], [0, y + rh, Z], [0, y + rh, -Z]], [[X, y, Z], [X, y, -Z], [0, y + rh, -Z], [0, y + rh, Z]]] : [[[X, y, -Z], [-X, y, -Z], [-X, y + rh, 0], [X, y + rh, 0]], [[-X, y, Z], [X, y, Z], [X, y + rh, 0], [-X, y + rh, 0]]];
    q.forEach((v, i) => { const s = i ? 1 : -1, b = rot90 ? X : Z, l = Math.hypot(rh, b), n = rot90 ? [s * rh / l, b / l, 0] : [0, b / l, s * rh / l]; const p = v.map(k => [k[0] + cx, k[1], k[2] + cz]); S.quad(...p, tile, T.tiles, seed, rot90 ? 2 * Z : 2 * X, l, n); S.quad(...p.map(k => [k[0], k[1] - .16, k[2]]), M.trim, 0, 0, 1, 1, n); });
    for (const s of [-1, 1]) { const a = rot90 ? [[-w / 2, h, s * d / 2], [w / 2, h, s * d / 2], [0, h + rh * .93, s * d / 2]] : [[s * w / 2, h, -d / 2], [s * w / 2, h, d / 2], [s * w / 2, h + rh * .93, 0]]; S.tri(...a.map(k => [k[0] + cx, k[1], k[2] + cz]), rot90 ? [0, 0, s] : [s, 0, 0], wall, 0, seed); }
    S.box(cx + w * .24, h + .4, cz - d * .2, .9, rh + .3, .9, M.wallA, { top: M.black });
    solid(cx, cz, w, d, h + rh); footprint(cx, cz, w, d, h); light(cx, cz + d / 2 + 1.5, 6, AMB, .45);
  };
  // City centre block
  building(10, -62, 30, -44, 35, { type: T.curtain, wall: M.glass, roof: M.roofLight }); building(35, -62, 62, -45, 24, { wall: M.wallA });
  // Raised plaza with steps
  deck(21, -38.5, 26, 7, 1.2, M.walk, T.pavers, { side: M.stone });
  for (let i = 0; i < 4; i++) S.box(21, 0, -34.7 + i * .5, 18, 1.2 - (i + 1) * .27, .52, M.stone); prim({ x: 21, z: -33.9, w: 18, d: 2.2, y0: WALK, h: 1.05, e: 1, c: -1, s: 0 });
  for (const x of [14.5, 27.5]) { S.rod([x, 1.95, -35.2], [x, .85, -32.6], .06, M.ride); S.rod([x, 1.2, -35], [x, 1.9, -35], .05, M.metal); S.rod([x, .1, -32.8], [x, .95, -32.8], .05, M.metal); }
  S.cyl(21, 1.2, -39, 2.4, 2.4, .55, M.stone, { seg: 24 }); S.cyl(21, 1.7, -39, 2.1, 2.1, .08, M.water, { seg: 24, type: T.plain }); S.cyl(21, 1.7, -39, .4, .25, 1.4, M.stone); S.ball(21, 3.2, -39, .45, M.ride); solid(21, -39, 4.4, 4.4, 1.75);
  for (const x of [11.5, 15.5, 26.5, 30.5]) { S.box(x, 1.2, -40.5, 1.8, .55, 1.4, M.trim); S.ball(x, 2, -40.5, .85, M.leafA, { sy: .7, type: T.leaf }); solid(x, -40.5, 1.8, 1.4, 1.8); }
  // Car park
  const cp = { x0: 38, x1: 62, z0: -40, z1: -10, h: 4 };
  S.box(50, 0, -25, 24, 4, 30, M.concrete, { type: T.parking, top: M.roofLight, topType: T.slab, bay: 5, seed: 3 }); solid(50, -25, 24, 30, 4); footprint(50, -25, 24, 30, 4);
  for (let i = 0; i < 8; i++) for (const [x, w] of [[59.4, 4.6]]) strip(x - w / 2, -39 + i * 3.2, x + w / 2, -38.88 + i * 3.2, 4.02, M.paint, T.mark);
  const par = (cx, cz, w, d) => { S.box(cx, 4, cz, w, .8, d, M.trim); solid(cx, cz, w, d, 4.8); };
  par(50, -39.85, 24, .3); par(61.85, -25, .3, 30); par(50, -10.15, 24, .3); par(38.15, -36.2, .3, 7.4); par(38.15, -22.3, .3, 6.6); par(38.15, -11.8, .3, 3.4);
  ramp(30, -29, 6, 16, 4 - WALK, PI / 2, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 });
  for (const z of [-32.1, -25.9]) S.rod([22.5, .9, z], [38, 4.9, z], .07, M.ride);
  ramp(40.2, -16, 5, 4, .95, -PI / 2, 1.4, M.wood, { y0: 4, chev: 1 });
  // Bakery, whose roof is the landing
  S.box(20.5, 0, -16, 21, 3.6, 10, M.trim, { type: T.shop, bay: 3.4, seed: 8, top: M.roofLight, topType: T.roof }); solid(20.5, -16, 21, 10, 3.6); footprint(20.5, -16, 21, 10, 3.6);
  for (const z of [-20.85, -11.15]) { S.box(20.5, 3.6, z, 21, .45, .3, M.wallE); solid(20.5, z, 21, .3, 4.05); }
  S.rod([10.05, 3.66, -20.5], [10.05, 3.66, -11.5], .1, M.ride); S.rod([30.95, 3.66, -20.5], [30.95, 3.66, -11.5], .1, M.ride);
  for (let x = 12.5; x < 30; x += 4.4) { S.quad([x - 1.9, 2.75, -9.5], [x + 1.9, 2.75, -9.5], [x + 1.9, 3.35, -11], [x - 1.9, 3.35, -11], M.accA, T.stripes, 1, 3.8, 1); light(x, -8.8, 6.5, AMB, .7); }
  S.box(27, 3.6, -19.6, 1.5, .95, 1.3, M.metal); S.box(24.5, 3.6, -19.6, 1.5, .95, 1.3, M.metal);

  // Outer rows. Tall on the far sides (west and north), low on the near sides so they don't hide the street.
  const row = (from, to, put) => { let s = from; while (s < to - 6) { let w = rr(10, 16); if (to - s - w < 8) w = to - s; put(s, s + w); s += w + (R() < .25 ? 3 : .06); } };
  for (const [a, b] of [[-62, -10], [10, 62], [-118, -82], [82, 118]]) {
    row(a, b, (s, e) => building(-82 - rr(13, 16), s, -82, e, rr(11, 25)));
    row(a, b, (s, e) => building(-118, s, -101, e, rr(8, 16), { shop: false }));
    if (Math.abs(a) < 80) { row(a, b, (s, e) => building(s, -82 - rr(13, 16), e, -82, rr(11, 25))); row(a, b, (s, e) => building(s, -118, e, -101, rr(8, 16), { shop: false })); }
  }
  for (const [a, b] of [[-62, -10], [10, 62], [82, 118], [-118, -82]]) for (let s = a + 6; s < b - 3; s += 13) {
    if (a === -62 && s > -36 && s < -20) { house(90.5, s, 14, 11, 6.5, true, { wall: M.wallA }); continue; }
    house(88.5 + rr(0, 1.5), s, rr(8.5, 10), rr(9, 10.5), pick([3.2, 6, 6]), R() < .5); if (R() < .8) tree(98 + rr(0, 5), s + rr(-3, 3), rr(.9, 1.3)); house(110, s, 9, 9.5, pick([3.2, 6]), R() < .5);
  }
  for (let s = -58; s < 60; s += 13.2) { house(s, 88.8 + rr(0, 1.5), rr(9, 10.5), rr(8.5, 10), pick([3.2, 6, 6]), R() < .5); if (R() < .8) tree(s + rr(-3, 3), 99 + rr(0, 4), rr(.9, 1.3)); house(s, 110, 9.5, 9, pick([3.2, 6]), R() < .5); }

  /* --- street furniture --- */
  const lamp = (x, z, dx, dz) => { S.cyl(x, 0, z, .11, .07, 5.4, M.black, { seg: 6 }); S.rod([x, 5.35, z], [x + dx * 1.7, 5.6, z + dz * 1.7], .06, M.black); S.box(x + dx * 1.8, 5.45, z + dz * 1.8, .35 + Math.abs(dx) * .6, .16, .35 + Math.abs(dz) * .6, M.black); S.box(x + dx * 1.8, 5.39, z + dz * 1.8, .3 + Math.abs(dx) * .5, .07, .3 + Math.abs(dz) * .5, M.lamp, { type: T.glow }); solid(x, z, .3, .3, 5); light(x + dx * 2.6, z + dz * 2.6, 12, AMB, 1); };
  const segs = [[-58, -12], [12, 58]];
  for (const [a, b] of segs) for (let s = a + 4; s <= b; s += 19) {
    for (const x of [-72, 72]) { lamp(x - 7, s, 1, 0); lamp(x + 7, s + 9, -1, 0); } for (const z of [-72, 72, 0]) { if (routeDist(s, z - 7) > 2) lamp(s, z - 7, 0, 1); if (routeDist(s + 9, z + 7) > 2) lamp(s + 9, z + 7, 0, -1); }
  }
  for (const s of [-54, -38]) { lamp(-7, s, 1, 0); lamp(7, s + 8, -1, 0); }
  const pit = (x, z) => { if (routeDist(x, z) < 3.2) return; G.quad([x - .8, .135, z + .8], [x + .8, .135, z + .8], [x + .8, .135, z - .8], [x - .8, .135, z - .8], M.dirt, T.dirt, 0, 1, 1, [0, 1, 0]); tree(x, z, rr(.75, 1)); };
  for (const [a, b] of segs) for (let s = a + 13; s <= b; s += 19) { for (const x of [-79.3, -64.7, 64.7, 79.3]) pit(x, s); for (const z of [-79.3, -64.7, 79.3, 64.7]) pit(s, z); if (s > 0) pit(s, 8); }
  const bench = (x, z, rot) => { if (!free(x, z, 1)) return; S.box(x, .45, z, 1.9, .09, .5, M.wood, { rot }); S.box(x - .27 * Math.sin(rot), .6, z - .27 * Math.cos(rot), 1.9, .4, .07, M.wood, { rot }); for (const q of [-.7, .7]) S.box(x + q * Math.cos(rot), .1, z - q * Math.sin(rot), .08, .38, .45, M.black, { rot }); solid(x, z, 1.9, .6, .6, rot); };
  for (let k = 0; k < 120; k += 9) { const p = lakePath[k], t = k / 120 * 6.28319; bench(p[0] + Math.cos(t) * 2.4, p[1] + Math.sin(t) * 2.4, Math.atan2(-Math.cos(t), -Math.sin(t))); if (k % 18 === 0 && free(p[0] + Math.cos(t + .05) * 2.4, p[1] + Math.sin(t + .05) * 2.4, .5)) lamp(p[0] + Math.cos(t + .05) * 2.4, p[1] + Math.sin(t + .05) * 2.4, -Math.cos(t), -Math.sin(t)); }
  const umbrella = (x, z, m) => { S.cyl(x, .1, z, .05, .05, 2.3, M.metal, { seg: 5 }); S.cyl(x, 2, z, 1.6, .06, .6, m, { seg: 8, type: T.plain }); S.cyl(x, .1, z, .5, .5, .75, M.trim, { seg: 12 }); solid(x, z, 1, 1, 1); for (let k = 0; k < 3; k++) S.box(x + Math.cos(k * 2.1) * 1.05, .1, z + Math.sin(k * 2.1) * 1.05, .4, .45, .4, m); };
  for (const [x, z] of [[14, -8.1], [19, -8.1], [24, -8.1]]) umbrella(x, z, pick(awn));
  const cart = (x, z, m) => { S.box(x, .5, z, 2.2, .9, 1.2, m); S.box(x, 2.2, z, 2.7, .14, 1.9, M.trim, { type: T.stripes }); for (const [a, b] of [[-1, -.5], [1, -.5], [1, .5], [-1, .5]]) S.rod([x + a, 1.3, z + b], [x + a, 2.2, z + b], .035, M.metal); S.cyl(x - .6, .1, z + .62, .32, .32, .08, M.black); solid(x, z, 2.4, 1.3, 2.3); light(x, z, 7, AMB, .9); };
  cart(-14, 9.6, M.accB); cart(38, 11.5, M.accA); cart(-9.2, -46, M.accC); cart(33, 60.8, M.accB);
  for (let i = 0; i < 90; i++) { const x = rr(-64, 64), z = rr(-64, 64); if (z > -8 && z < 8) continue; if (z < -8 && x > 8) continue; if (!free(x, z, .7)) continue; const k = R(); if (k < .4) { S.cyl(x, .1, z, .28, .32, .85, M.metal, { seg: 10 }); solid(x, z, .6, .6, .9); } else if (k < .7 && z < 0) { S.cyl(x, .12, z, .24, .03, .6, M.ride, { seg: 8 }); } else if (z < 0) { S.box(x, .1, z, 1.6, .55, .5, M.trim, { rot: k * 9 }); solid(x, z, .9, .9, .6); } }
  // Hoardings around the skatepark, benches, fence
  for (let s = -58; s < -44; s += 4) S.box(s + 2, .1, -9.7, 3.9, 1.1, .16, pick(awn)), solid(s + 2, -9.7, 3.9, .3, 1.2);
  // Trees in the park
  for (let i = 0, n = 0; i < 1400 && n < 92; i++) { const x = rr(-62, 62), z = rr(11, 63); if (inLake(x, z, 2.2) || !free(x, z, 1.7) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; if (lakePath.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4)) continue; tree(x, z, rr(.85, 1.45), R() < .16 ? 2 : undefined); n++; }
  for (let i = 0, n = 0; i < 900 && n < 70; i++) { const x = rr(-63, 63), z = rr(10, 64); if (inLake(x, z, 1) || !free(x, z, .6)) continue; trees.push({ x, z, s: rr(.5, 1), k: 3, r: R() * 6 }); n++; }
  for (const [x, z] of [[-10, -62], [-61, -61], [-61, -12], [-10.2, -55], [-55, -61], [32.5, -54], [64, -62]]) tree(x, z, 1.05, 0);
  // Bridge over the west lobe, island on the east lobe
  { const bx = -27, z0 = 14.5, z1 = 52.5, L = z1 - z0; prim({ x: bx, z: (z0 + z1) / 2, w: 3.6, d: L, y0: WALK, h: 1.5, arch: 1, e: 0, c: 1, s: 0 });
    const Y = z => WALK + .05 + 1.5 * Math.sin(Math.PI * (z - z0) / L);
    for (let i = 0; i < 38; i++) { const a = z0 + i, b = a + 1, dy = Y(b) - Y(a), l = Math.hypot(1, dy); S.quad([bx - 1.8, Y(a), a], [bx + 1.8, Y(a), a], [bx + 1.8, Y(b), b], [bx - 1.8, Y(b), b], M.wood, T.wood, 0, 3.6, 1, [0, 1 / l, -dy / l]); for (const q of [-1.8, 1.8]) { S.quad([bx + q, Y(a) - .35, a], [bx + q, Y(b) - .35, b], [bx + q, Y(b), b], [bx + q, Y(a), a], M.wood, 0, 0, 1, 1, [Math.sign(q), 0, 0]); S.rod([bx + q, Y(a) + .95, a], [bx + q, Y(b) + .95, b], .06, M.trim, 5); if (i % 2 === 0) S.rod([bx + q, Y(a), a], [bx + q, Y(a) + .95, a], .05, M.trim, 5); } }
    for (const z of [22, 28, 38, 44]) for (const q of [-1.3, 1.3]) S.cyl(bx + q, -2, z, .16, .16, 2.8, M.trunk, { seg: 6 }); }
  const isle = ring(24, 33, t => 4 + .5 * Math.sin(3 * t), 28); S.skirt(isle, -.8, .1, M.stone); G.poly(isle, [], .1, M.grass, T.grass); trees.push({ x: 23.4, z: 32.4, s: 1.3, k: 1, r: 1 }, { x: 25.6, z: 34.6, s: .7, k: 0, r: 3 }, { x: 22, z: 35, s: .8, k: 3, r: 0 }); solid(24, 33, 7, 7, .1);
  // Dock and boats
  S.box(12.5, -.35, 47.6, 2.2, .5, 7, M.wood, { type: T.wood }); prim({ x: 12.5, z: 47.6, w: 2.2, d: 7, y0: 0, h: .15, e: 0, c: 1, s: 0 });
  const boat = (x, z, rot, m, sail) => { S.box(x, -.55, z, .9, .5, 2.3, m, { rot, tw: 1.3, td: 2.9, top: M.wood }); if (sail) { S.cyl(x, -.1, z, .05, .04, 3.6, M.trunk, { seg: 5 }); const c = Math.cos(rot), s = Math.sin(rot); S.tri([x, 3.4, z], [x - 1.7 * s, .5, z - 1.7 * c], [x, .5, z], [c, 0, -s], M.trim); S.tri([x, 3.1, z], [x + 1.3 * s, .5, z + 1.3 * c], [x, .5, z], [c, 0, -s], M.accA); } };
  boat(15, 42, .6, M.accA, 1); boat(33, 25, 2.1, M.trim, 1); boat(14.6, 47.5, .1, M.accB); boat(10.4, 44.6, .2, M.accC); boat(-16, 30, 1.2, M.accB, 1); boat(-37, 38, .5, M.trim, 1);
  // Parked cars on the car park roof
  const cars = [[59.4, -37.4, M.carA], [59.4, -31, M.carB], [59.4, -24.5, M.taxi], [59.4, -18.2, M.carC]];
  for (const [x, z, m] of cars) { carGeo(S, m, x, 4, z, -PI / 2); solid(x, z, 4.2, 1.9, 5.3); }
  for (const [x, z] of [[9, -23.5], [13, -23.5]]) { S.box(x, .1, z, 1.3, .6, 1.3, M.trim); S.ball(x, 1.1, z, .8, M.leafA, { type: T.leaf }); solid(x, z, 1.3, 1.3, 1.3); }
  return { ground: G.build(), solid: S.build(), water: water.build(), trees, lights, foot };
}

export function carGeo(S, m, x = 0, y = 0, z = 0, rot = 0, van) {
  const c = Math.cos(rot), s = Math.sin(rot), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], B = (lx, y0, lz, w, h, d, mat, o = {}) => { const p = at(lx, lz); S.box(p[0], y + y0, p[1], w, h, d, mat, { rot, ...o }); };
  B(0, .28, 0, 1.86, .52, 4.3, m, { tw: 1.78, td: 4.15 });
  if (van) { B(0, .8, -.35, 1.78, 1.2, 3.4, m, { tw: 1.66, td: 3.25 }); B(0, .95, 1.42, 1.6, .75, .3, M.glass, { tw: 1.5, td: .1, tz: -.1 }); }
  else { B(0, .8, -.25, 1.66, .56, 2.35, M.glass, { tw: 1.36, td: 1.45, tz: -.08, top: m, topType: 0 }); }
  if (m === M.taxi) B(0, 1.36, -.3, .7, .2, .28, M.lamp, { type: T.glow });
  for (const lx of [-.84, .84]) for (const lz of [-1.35, 1.35]) { const p = at(lx, lz); S.add(new THREE.CylinderGeometry(.34, .34, .24, 12), new THREE.Matrix4().makeRotationY(rot).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).setPosition(p[0], y + .34, p[1]), M.black); }
  for (const q of [-.62, .62]) { B(q, .52, 2.13, .38, .16, .08, M.head, { type: T.glow }); B(q, .55, -2.13, .38, .14, .08, M.tail, { type: T.glow }); }
}
