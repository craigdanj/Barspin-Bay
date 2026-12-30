// Mesh building: material slots, surface treatments and the vertex builder everything is made with.
import * as THREE from '../vendor/three.module.min.js';

// Material slots. Day and night each give every slot a colour (see sky.js).
export const MATS = ['road', 'walk', 'curb', 'paint', 'lane', 'grass', 'grass2', 'path', 'water', 'wallA', 'wallB', 'wallC', 'wallD', 'wallE',
  'roofDark', 'roofLight', 'trim', 'glass', 'metal', 'concrete', 'ride', 'wood', 'leafA', 'leafB', 'trunk', 'accA', 'accB', 'accC', 'dirt', 'lamp',
  'signA', 'signB', 'carA', 'carB', 'carC', 'black', 'skin', 'jersey', 'pants', 'helmet', 'frame', 'rim', 'shoe', 'jersey2', 'jersey3',
  'pedA', 'pedB', 'pedC', 'stone', 'taxi', 'head', 'tail', 'tile', 'base', 'puff', 'skateA', 'skateB', 'sand', 'court', 'jersey4',
  'tyre', 'rims', 'grip', 'seat', 'kicks', 'hair', 'pack', 'beak', 'candy', 'tone'];
export const M = Object.fromEntries(MATS.map((k, i) => [k, i]));
// Surface treatments, drawn by the shader.
export const T = { plain: 0, windows: 1, shop: 2, curtain: 3, asphalt: 5, pavers: 6, grass: 7, slab: 8, wood: 9, roof: 10, tiles: 11, leaf: 12, water: 13, dirt: 14, corr: 15, fall: 16, skate: 17, glow: 19, stripes: 20, parking: 21, leg: 22, mark: 23, skylight: 24, wild: 25 };

export function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export class Geo {
  constructor() { this.p = []; this.n = []; this.m = []; this.f = []; this.ix = []; }
  vert(v, n, mat, u, w, seed, type) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.m.push(mat); this.f.push(u, w, seed, type); return this.m.length - 1; }
  tri(a, b, c, n, mat, type = 0, seed = 0, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    this.ix.push(this.vert(a, n, mat, ua[0], ua[1], seed, type), this.vert(b, n, mat, ub[0], ub[1], seed, type), this.vert(c, n, mat, uc[0], uc[1], seed, type));
  }
  quad(a, b, c, d, mat, type = 0, seed = 0, w, h, n) {
    if (!n) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    }
    w ??= Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); h ??= Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const i = this.vert(a, n, mat, 0, 0, seed, type); this.vert(b, n, mat, w, 0, seed, type); this.vert(c, n, mat, w, h, seed, type); this.vert(d, n, mat, 0, h, seed, type);
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Box with optional rotation about y, taper (tw, td = top size) and top shift.
  box(cx, y0, cz, w, h, d, mat, o = {}) {
    const { rot = 0, type = 0, seed = 0, top = mat, topType = o.topMat === undefined && type < 5 ? 0 : type, tw = w, td = d, tz = 0, bay = 0, floor = 0, noTop } = o;
    const c = Math.cos(rot), s = Math.sin(rot), P = (x, y, z) => [cx + x * c + z * s, y, cz - x * s + z * c], y1 = y0 + h;
    const b = [P(-w / 2, y0, -d / 2), P(w / 2, y0, -d / 2), P(w / 2, y0, d / 2), P(-w / 2, y0, d / 2)];
    const t = [P(-tw / 2, y1, -td / 2 + tz), P(tw / 2, y1, -td / 2 + tz), P(tw / 2, y1, td / 2 + tz), P(-tw / 2, y1, td / 2 + tz)];
    const fit = (l, u) => u ? Math.max(1, Math.round(l / u)) * u : l, H = floor ? fit(h, floor) : h;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, L = i % 2 ? d : w;
      const e = [b[i][0] - b[j][0], 0, b[i][2] - b[j][2]], g = [t[j][0] - b[j][0], h, t[j][2] - b[j][2]];
      let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
      if (n[0] * ((b[i][0] + b[j][0]) / 2 - cx) + n[2] * ((b[i][2] + b[j][2]) / 2 - cz) < 0) n = n.map(v => -v);
      this.quad(b[j], b[i], t[i], t[j], mat, type, seed + i * .13, fit(L, bay), H, n);
    }
    if (!noTop) this.quad(t[3], t[2], t[1], t[0], top, topType, seed, tw, td, [0, 1, 0]);
  }
  add(g, mtx, mat, type = 0, seed = 0) {
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mtx), at = this.m.length;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mtx); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.m.push(mat); this.f.push(0, 0, seed, type);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.ix.push(at + i);
  }
  cyl(x, y0, z, r0, r1, h, mat, o = {}) { this.add(new THREE.CylinderGeometry(r1, r0, h, o.seg || 12), new THREE.Matrix4().makeTranslation(x, y0 + h / 2, z), mat, o.type, o.seed); }
  ball(x, y, z, r, mat, o = {}) { this.add(new THREE.SphereGeometry(r, o.seg || 12, o.seg ? Math.ceil(o.seg * .7) : 8), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), mat, o.type, o.seed); }
  rod(a, b, r, mat, seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    this.add(new THREE.CylinderGeometry(r, r, l, seg), new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), mat);
  }
  poly(pts, holes, y, mat, type = 0, seed = 0) {
    const c = pts.map(p => new THREE.Vector2(p[0], p[1])), hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.area(c) < 0) c.reverse();
    hs.forEach(h => { if (THREE.ShapeUtils.area(h) > 0) h.reverse(); });
    const all = [...c, ...hs.flat()], at = this.m.length; for (const q of all) this.vert([q.x, y, q.y], [0, 1, 0], mat, 0, 0, seed, type);
    for (const f of THREE.ShapeUtils.triangulateShape(c, hs)) this.ix.push(at + f[0], at + f[1], at + f[2]);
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
      const A = [pts[i][0] - dz * w / 2, pts[i][1] + dx * w / 2], B = [pts[i][0] + dz * w / 2, pts[i][1] - dx * w / 2], Y = typeof y === 'function' ? y : () => y;
      L.push([A[0], Y(A[0], A[1]), A[1]]); RR.push([B[0], Y(B[0], B[1]), B[1]]);
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; this.quad(L[i], RR[i], RR[j], L[j], mat, type, seed, w, 1, [0, 1, 0]); }
  }
  get tris() { return this.ix.length / 3; }
  // Compact buffers. With a cell size, the mesh is cut into map squares so off-screen parts are never drawn.
  pack(order, idx) {
    const n = order.length, p = new Float32Array(n * 3), nr = new Int8Array(n * 4), m = new Uint8Array(n * 4), f = new Float32Array(n * 4);
    order.forEach((o, i) => { for (let k = 0; k < 3; k++) { p[i * 3 + k] = this.p[o * 3 + k]; nr[i * 4 + k] = Math.round(this.n[o * 3 + k] * 127); } m[i * 4] = this.m[o]; for (let k = 0; k < 4; k++) f[i * 4 + k] = this.f[o * 4 + k]; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(m, 4)); g.setAttribute('aF', new THREE.BufferAttribute(f, 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
  }
  build() { return this.pack(this.m.map((_, i) => i), this.ix); }
  chunks(size) {
    const bins = new Map(), ix = this.ix, p = this.p;
    for (let t = 0; t < ix.length; t += 3) {
      const x = (p[ix[t] * 3] + p[ix[t + 1] * 3] + p[ix[t + 2] * 3]) / 3, z = (p[ix[t] * 3 + 2] + p[ix[t + 1] * 3 + 2] + p[ix[t + 2] * 3 + 2]) / 3, k = Math.floor(x / size) * 1000 + Math.floor(z / size);
      let b = bins.get(k); if (!b) bins.set(k, b = { map: new Map(), order: [], idx: [] });
      for (let j = 0; j < 3; j++) { const o = ix[t + j]; let i = b.map.get(o); if (i === undefined) { b.map.set(o, i = b.order.length); b.order.push(o); } b.idx.push(i); }
    }
    return [...bins.values()].map(b => this.pack(b.order, b.idx));
  }
}
