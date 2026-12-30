// Builds Mischief Mountain: ground, river, waterfalls, bridges, jumps, forest, cabins and lights.
import { M, T } from '../../geo.js';
import { TERRAIN, prim, solid, heightAt } from '../../surface.js';
import { EDGE, REACHES, FALLS, TARN, tarnR, LAKE, lakeR, shore, CHAIR } from './land.js';
import { ROUTES } from '../../routes.js';
import { lay, lie } from './terrain.js';
import { CROSSINGS, JUMPS } from './features.js';
import { makeKit, AMB, COOL, GRN } from '../../kit.js';
import { parts } from '../../streets.js';

const PI = Math.PI;
export function buildCity() {
  const K = makeKit(57), { G, S, W, rr, pick, light, ring, land, ramp, edge, rail, boost, house, RND } = K, { trail } = parts(K);
  const near = (x, z) => lie(x, z).d, wave = (x, z) => Math.sin(x * .05 + 1) * Math.cos(z * .043) + .6 * Math.sin(x * .11 - z * .09) + .3 * Math.sin(x * .31 + z * .27);

  /* ---------- ground ---------- */
  const steep = (x, z) => { const t = TERRAIN[0], e = .9; return Math.hypot(t.at(x + e, z) - t.at(x - e, z), t.at(x, z + e) - t.at(x, z - e)) / (2 * e); };
  const ground = land(-240, -240, 240, 240, 1.5, lay, () => [M.grass, T.wild]);
  // Slopes beyond the fence, only to look at
  const far = (x, z) => { const q = 236, X = Math.min(q, Math.max(-q, x)), Z = Math.min(q, Math.max(-q, z)), d = Math.hypot(x - X, z - Z); return lay(X, Z) - .4 + (x < -q || z < -q ? 1 : -.12) * Math.min(26, d * .35) + Math.sin(x * .09) * Math.cos(z * .08) * Math.min(3, d * .1); };
  for (let i = -44; i < 44; i++) for (let j = -44; j < 44; j++) { const x = i * 8, z = j * 8; if (x > -236 && x < 232 && z > -236 && z < 232) continue; const P = (a, b) => [a, far(a, b), b], a = P(x, z), b = P(x + 8, z), c = P(x + 8, z + 8), d = P(x, z + 8), n = [a[1] - b[1], 8, a[1] - d[1]], l = Math.hypot(...n); G.quad(d, c, b, a, M.grass, T.wild, 0, 8, 8, n.map(v => v / l)); }

  // Trails, left out where the canyon cuts them
  Object.entries(ROUTES).forEach(([name, r], k) => {
    const cuts = CROSSINGS[name], half = name === 'dirt' ? 2.9 : name.startsWith('bridge') ? 1.7 : 2.4, mat = name === 'dirt' || name === 'ridge' ? M.dirt : M.path, lift = .06 + k * .007;
    if (r.closed) { trail(ground, r, half, mat, lift, true); return; } let a = 0; for (const [i, j] of [...cuts, [r.length, 0]]) { if (i - a > 2) trail(ground, r.slice(a, i), half, mat, lift); a = j; }
  });

  for (const [x, z, R] of [[197, 200, 8], [-206, -207, 6.5]]) trail(ground, ring(x, z, () => R / 2, 20).map(p => Array.isArray(p) ? { x: p[0], z: p[1] } : p), R / 2, M.path, .055, true); // where the trails meet

  /* ---------- water ---------- */
  REACHES.forEach(({ L, w, line }) => {
    const y = L - (L ? .02 : .42), n = line.length, row = i => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sx = -(b[1] - a[1]) / l, sz = (b[0] - a[0]) / l; return Array.from({ length: 7 }, (_, k) => { const u = (k / 3 - 1) * (w + .35); return [line[i][0] + sx * u, y, line[i][1] + sz * u]; }); };
    let last = row(0); for (let i = 1; i < n; i++) { const r = row(i); for (let k = 0; k < 6; k++) { const u = [Math.abs(k / 3 - 1), 0], v = [Math.abs((k + 1) / 3 - 1), 0]; W.tri(last[k], r[k], r[k + 1], [0, 1, 0], M.water, T.water, 0, u, u, v); W.tri(last[k], r[k + 1], last[k + 1], [0, 1, 0], M.water, T.water, 0, u, v, v); } last = r; }
  });
  // Round water, with foam at the edge except where a river runs in or out
  const pool = (c, f, n, y, { line, w }) => {
    const P = (k, r) => { const t = k / n * 6.28318, R = f(t) * r, x = c.x + Math.cos(t) * R, z = c.z + Math.sin(t) * R; let d = 99; for (const [a, b] of line) d = Math.min(d, Math.hypot(a - x, b - z)); return [[x, y, z], [Math.min(r, Math.max(.5, d / (w * .95))), 0]]; };
    const R = [0, .4, .7, .86, 1]; for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) { const a = P(k, R[i]), b = P(k, R[i + 1]), d = P(k + 1, R[i + 1]), e = P(k + 1, R[i]); W.tri(a[0], b[0], d[0], [0, 1, 0], M.water, T.water, 0, a[1], b[1], d[1]); if (i) W.tri(a[0], d[0], e[0], [0, 1, 0], M.water, T.water, 0, a[1], d[1], e[1]); }
  };
  pool(TARN, t => tarnR(t) + .3, 60, 41, REACHES[0]); pool(LAKE, t => lakeR(t) + .3, 90, -.4, REACHES[3]); FALLS.forEach((f, i) => pool([{ x: 36, z: -142 }, { x: -30, z: 22 }, { x: 90, z: 94 }][i], () => [10.3, 10.3, 9.8][i], 40, f.b[1] ? f.b[1] + .01 : -.39, REACHES[i + 1]));
  for (const { a, b, w } of FALLS) {
    const y1 = b[1] || -.38, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, N = 16, H = a[1] - y1, P = (t, q) => { const s = Math.min(1, t * 1.02), f = -1.2 + (l + 1.6) * Math.pow(s, .62), y = t < .08 ? a[1] + .02 : a[1] - H * Math.pow((t - .08) / .92, 1.25), v = q * w * (1 + .12 * t) * 1.02, out = (1 - q * q) * .7 * Math.min(1, t * 4); return [a[0] + ux * (f + out) - uz * v, y, a[2] + uz * (f + out) + ux * v]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const t0 = i / N, t1 = (i + 1) / N, q0 = k / 3 - 1, q1 = (k + 1) / 3 - 1, n = i ? [ux * .85, .52, uz * .85] : [0, 1, 0], A = P(t0, q0), B = P(t0, q1), C = P(t1, q1), D = P(t1, q0), uv = (t, q) => [(q + 1) / 2, t * (H + l)]; W.tri(A, B, C, n, M.trim, T.fall, 0, uv(t0, q0), uv(t0, q1), uv(t1, q1)); W.tri(A, C, D, n, M.trim, T.fall, 0, uv(t0, q0), uv(t1, q1), uv(t1, q0)); }
    const c = [b[0] + ux * 1.6, y1 + .05, b[2] + uz * 1.6], R = w * 1.35; for (let k = 0; k < 28; k++) for (const [r0, r1] of [[0, .5], [.5, 1]]) { const p = (t, r) => [c[0] + Math.cos(t) * R * r, c[1], c[2] + Math.sin(t) * R * r], t0 = k / 28 * 6.2832, t1 = (k + 1) / 28 * 6.2832; W.tri(p(t0, r0), p(t0, r1), p(t1, r1), [0, 1, 0], M.trim, T.fall, 1, [r0, 0], [r1, 0], [r1, 0]); if (r0) W.tri(p(t0, r0), p(t1, r1), p(t1, r0), [0, 1, 0], M.trim, T.fall, 1, [r0, 0], [r1, 0], [r0, 0]); }
    light(c[0], c[2], 20, COOL, .45);
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) { const x = b[0] - uz * q * (w + .8 + k * 1.3) + ux * rr(-1, 2.5), z = b[2] + ux * q * (w + .8 + k * 1.3) + uz * rr(-1, 2.5); S.ball(x, y1, z, rr(.8, 1.7), pick([M.stone, M.concrete]), { seg: 6, sy: .8 }); }
  }

  /* ---------- jumps ---------- */
  // A kicker whose lip is at sample i, standing on the ground at its foot
  const at = (r, i) => r[r.closed ? (i + r.length) % r.length : Math.max(0, Math.min(r.length - 1, Math.round(i)))];
  const kick = (r, i, d, h, w, mat, o = {}) => { const p = at(r, i), s = p.tx, c = p.tz, fx = p.x - s * d, fz = p.z - c * d, y0 = heightAt(fx, fz) - .02; ramp(p.x - s * d / 2, p.z - c * d / 2, w, d, h, Math.atan2(s, c), o.e ?? 1.6, mat, { y0, sink: 3, type: mat === M.wood ? T.wood : T.dirt, chev: 1, drape: 1, ...o }); };
  const down = (r, i, d, h, w, mat, back = 0) => { const p = at(r, i), s = p.tx, c = p.tz, foot = lay(p.x, p.z), fx = p.x + s * d, fz = p.z + c * d, y0 = heightAt(fx, fz) - .02; ramp(p.x + s * d / 2, p.z + c * d / 2, w, d, Math.max(h, foot - y0 + .4), Math.atan2(-s, -c), 1.1, mat, { y0, sink: 3, type: mat === M.wood ? T.wood : T.dirt, noLip: 1 }); if (!back) return; const top = y0 + Math.max(h, foot - y0 + .4), g = heightAt(p.x - s * back, p.z - c * back) - .02; ramp(p.x - s * back / 2, p.z - c * back / 2, w, back, Math.max(.2, top - g), Math.atan2(s, c), 1, mat, { y0: g, sink: 3, type: T.dirt, noLip: 1 }); }; // the near side slopes too, so coming up short is only a bump
  for (const [name, cuts] of Object.entries(CROSSINGS)) for (const [i, j] of cuts) {
    const r = ROUTES[name]; if (name.startsWith('bridge')) {
      const p = at(r, i - 2), q = at(r, j + 2), ya = p.y + .1, yb = q.y + .1, up = yb >= ya, l = Math.hypot(q.x - p.x, q.z - p.z), s = (q.x - p.x) / l, c = (q.z - p.z) / l, x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; // the deck, sloping from bank to bank
      prim({ x, z, w: 3.8, d: l, y0: Math.min(ya, yb), h: Math.max(.01, Math.abs(yb - ya)), e: 1, c: up ? c : -c, s: up ? s : -s }); K.footprint(x, z, 4, 4, 1.5); const Q = (t, o, y) => [p.x + s * l * t + c * o, ya + (yb - ya) * t + y, p.z + c * l * t - s * o];
      for (let k = 0, n = Math.round(l / .62); k < n; k++) { const a = Q((k + .5) / n, 0, -.16); S.box(a[0], a[1], a[2], 3.9, .15, .54, k % 5 ? M.wood : M.wallD, { rot: Math.atan2(s, c) }); }
      for (const o of [-1.95, 1.95]) { const n = Math.round(l / 3.2); for (let k = 0; k <= n; k++) { S.rod(Q(k / n, o, -.3), Q(k / n, o, 1.05), .09, M.trunk, 5); if (k < n) for (const y of [.98, .52]) S.rod(Q(k / n, o, y), Q((k + 1) / n, o, y), .05, M.ride, 4); } S.rod(Q(0, o * .8, -.35), Q(1, o * .8, -.35), .2, M.trunk, 6); const m = Q(.5, o, 0); prim({ x: m[0], z: m[2], w: .3, d: l, y0: 0, h: Math.max(ya, yb) + .9, e: 0, c, s }); }
      for (const t of [0, 1]) for (const o of [-1.95, 1.95]) { const a = Q(t, o, 0); lantern(a[0], a[2], a[1]); } continue;
    }
    const far = j - i > 22; kick(r, i - 1, far ? 8 : 6.5, far ? 3.3 : 2.5, 6, M.wood, { e: 1.7 });
    if (far) { const p = at(r, i - 23), t = Math.atan2(p.tx, p.tz); boost(p.x, p.z, t, 19, 4.4, 6, 1); }
    for (const k of [j + 2]) for (const o of [-3.4, 3.4]) { const p = at(r, k); flag(p.x + p.tz * o, p.z - p.tx * o); }
  }
  for (const { name, i, kind } of JUMPS) {
    const r = ROUTES[name]; if (kind === 'double') { kick(r, i, 5.5, 1.7, 5, M.dirt); down(r, i + 10, 8, 1.4, 5.4, M.dirt, 4); }
    if (kind === 'table') { kick(r, i, 5, 1.4, 5, M.wood); down(r, i + 6, 7, 1.4, 5, M.wood); }
    if (kind === 'step') kick(r, i, 7, 1.7, 4.6, M.wood, { e: 1.25 });
    if (kind === 'log') { const a = at(r, i - 2), b = at(r, i + 12), o = 1.5, P = p => [p.x + a.tz * o, heightAt(p.x + a.tz * o, p.z - a.tx * o) + .82, p.z - a.tx * o], A = P(a), B = P(b); S.rod([A[0], A[1] - .24, A[2]], [B[0], B[1] - .24, B[2]], .26, M.trunk, 9); for (const t of [.08, .5, .92]) { const x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, y = A[1] + (B[1] - A[1]) * t; S.rod([x, y - 1.4, z], [x, y - .3, z], .16, M.wood, 5); } edge(A, B); }
  }
  { const r = ROUTES.dirt; for (const [i, h, g] of [[24, 1.7, 9], [62, 2, 11], [174, 1.6, 7], [212, 1.6, 7]]) { kick(r, i, 6, h, 5.4, M.dirt); down(r, i + g, 7, h - .2, 5.6, M.dirt, 4); } }

  /* ---------- lights, flags and the chairlift ---------- */
  function lantern(x, z, y = heightAt(x, z)) { S.rod([x, y - .4, z], [x, y + 2.1, z], .09, M.trunk, 5); S.box(x, y + 1.72, z, .34, .42, .34, M.lamp, { type: T.glow }); S.box(x, y + 2.14, z, .5, .1, .5, M.black, { tw: .2, td: .2 }); solid(x, z, .25, .25, y + 2); light(x, z, 10, AMB, 1); }
  function flag(x, z) { const y = heightAt(x, z); S.rod([x, y - .3, z], [x, y + 2.3, z], .05, M.trim, 4); S.tri([x, y + 2.3, z], [x, y + 1.5, z], [x + .9, y + 1.9, z - .5], [.4, .2, .8], M.ride); }
  Object.entries(ROUTES).forEach(([name, r]) => { if (name.startsWith('bridge')) return; for (let i = 12, k = 0; i < r.length - 6; i += 27, k++) { const p = r[i], o = k % 2 ? 4.3 : -4.3, x = p.x + p.tz * o, z = p.z - p.tx * o; if (shore(x, z) > 3 && near(x, z) > 3.7) lantern(x, z); } });
  {
    const { from: a, to: b } = CHAIR, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, wire = o => { let last; const pts = [0]; for (let s = 55; s < l - 30; s += 55) pts.push(s); pts.push(l); const top = s => { const x = a[0] + ux * s, z = a[1] + uz * s; return Math.max(heightAt(x, z), REACHES[0].L * 0) + (s && s < l ? 11 : 5); }; for (const s of pts) { const p = [a[0] + ux * s - uz * o, top(s), a[1] + uz * s + ux * o]; if (last) S.rod(last, p, .05, M.black, 4); last = p; } };
    wire(1.6); wire(-1.6);
    for (let s = 55; s < l - 30; s += 55) { const x = a[0] + ux * s, z = a[1] + uz * s, y = heightAt(x, z); if (near(x, z) < 1.8 || shore(x, z) < 1) continue; S.cyl(x, y - 1, z, .4, .26, 12, M.metal, { seg: 8 }); S.rod([x + uz * 2, y + 11, z - ux * 2], [x - uz * 2, y + 11, z + ux * 2], .16, M.metal, 5); solid(x, z, .8, .8, y + 11); }
    for (let s = 25, k = 0; s < l - 20; s += 27, k++) { const o = k % 2 ? 1.6 : -1.6, i = Math.floor(s / 55), s0 = i * 55, s1 = s0 + 55 > l - 30 ? l : s0 + 55, h = v => heightAt(a[0] + ux * v, a[1] + uz * v) + (v && v < l ? 11 : 5), y = h(s0) + (h(s1) - h(s0)) * (s - s0) / (s1 - s0), x = a[0] + ux * s - uz * o, z = a[1] + uz * s + ux * o; S.rod([x, y, z], [x, y - 2.1, z], .05, M.black, 4); S.box(x, y - 2.6, z, 1.7, .12, .8, pick([M.accA, M.accB, M.accC]), { rot: Math.atan2(ux, uz) }); S.box(x - ux * .35, y - 2.5, z - uz * .35, 1.7, .8, .1, M.wood, { rot: Math.atan2(ux, uz) }); }
    for (const [x, z] of [a, b]) { const y = heightAt(x, z); G.ribbon(ring(x, z, () => 2.3, 24), .4, (X, Z) => heightAt(X, Z) + .12, M.ride, T.mark, 0, true); G.ribbon(ring(x, z, () => 1.3, 20), .3, (X, Z) => heightAt(X, Z) + .12, M.ride, T.mark, 0, true); light(x, z, 12, GRN, 1); for (const [p, q] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) { S.rod([x + p, y - 1, z + q], [x + p, y + 4.4, z + q], .16, M.wood, 6); solid(x + p, z + q, .4, .4, y + 4); } S.box(x, y + 4.4, z, 8.4, 1.6, 8.4, M.tile, { tw: 1, td: 1, type: T.tiles }); }
  }

  /* ---------- base camp, tarn camp and the lookout ---------- */
  const spots = [[...CHAIR.from, 8], [...CHAIR.to, 8]], keep = (x, z, r) => spots.push([x, z, r]);
  const cabin = (x, z, w, d, turn) => { const y = heightAt(x, z); house(x, z, w, d, y + 3.1, turn, { wall: pick([M.wallA, M.wallB, M.wallD]), tile: pick([M.tile, M.roofDark]) }); keep(x, z, Math.max(w, d) * .5 + 2.5); };
  const fire = (x, z) => { const y = heightAt(x, z); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832; S.ball(x + Math.cos(a) * 1.05, y + .08, z + Math.sin(a) * 1.05, .28, M.stone, { seg: 5 }); } for (let k = 0; k < 4; k++) { const a = k * .785; S.rod([x - Math.cos(a) * .7, y + .12, z - Math.sin(a) * .7], [x + Math.cos(a) * .7, y + .3, z + Math.sin(a) * .7], .1, M.trunk, 5); } S.cyl(x, y + .15, z, .5, .04, 1.1, M.accB, { seg: 7, type: T.glow }); S.cyl(x, y + .15, z, .3, .02, .8, M.lamp, { seg: 6, type: T.glow }); light(x, z, 17, [255, 150, 60], 1); for (const a of [.6, 2.4, 4.6]) { const X = x + Math.cos(a) * 3.2, Z = z + Math.sin(a) * 3.2; S.rod([X - Math.sin(a) * 1.2, heightAt(X, Z) + .3, Z + Math.cos(a) * 1.2], [X + Math.sin(a) * 1.2, heightAt(X, Z) + .3, Z - Math.cos(a) * 1.2], .28, M.trunk, 7); solid(X, Z, 1.6, 1.6, heightAt(X, Z) + .6); } solid(x, z, 1.4, 1.4, y + .8); keep(x, z, 5); };
  const tent = (x, z, r, m) => { const y = heightAt(x, z) - .1, s = Math.sin(r), c = Math.cos(r), P = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c]; for (const q of [-1, 1]) S.quad(P(q * 1.5, 0, -1.7), P(q * 1.5, 0, 1.7), P(0, 1.9, 1.7), P(0, 1.9, -1.7), m, 0, 0, 1, 1, [q * .78 * c, .62, -q * .78 * s]); for (const b of [-1.7, 1.7]) S.tri(P(-1.5, 0, b), P(1.5, 0, b), P(0, 1.9, b), [Math.sign(b) * s, 0, Math.sign(b) * c], b > 0 ? M.trim : m); solid(x, z, 2.6, 3, y + 1.8, r); light(x, z, 6, AMB, .7); keep(x, z, 2.6); };
  cabin(172, 216, 9, 7); cabin(152, 212, 7, 7, true); cabin(226, 186, 7, 9, true); cabin(214, 226, 9, 7); fire(202, 213); tent(190, 220, .4, M.accB); tent(184, 226, 1.4, M.accC); tent(222, 172, 2, M.accA);
  cabin(-188, -52, 8, 7); fire(-176, -40); tent(-184, -32, .8, M.accA); tent(-170, -30, 2.2, M.accB); { const x = -128, z = -46; const y = 41.35; S.box(-131, y - .5, -52, 3, .5, 11, M.wood, { rot: .9, type: T.wood }); }
  cabin(20, -176, 7, 7, true); fire(-12, 40); tent(-2, 44, .3, M.accC); cabin(-134, 78, 7, 7); cabin(166, 0, 8, 7);
  { // The fire lookout: a cabin on tall legs
    const x = -218, z = -176, y = heightAt(x, z), h = 9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { S.rod([x + a * 2.6, y - 1, z + b * 2.6], [x + a * 1.9, y + h, z + b * 1.9], .22, M.trunk, 6); solid(x + a * 2.3, z + b * 2.3, .6, .6, y + h); } for (let k = 1; k < 4; k++) for (const s of [-1, 1]) { const q = 2.6 - .7 * k / 4, Y = y + h * k / 4; S.rod([x - q, Y, z + s * q], [x + q, Y, z + s * q], .1, M.wood, 4); S.rod([x + s * q, Y, z - q], [x + s * q, Y, z + q], .1, M.wood, 4); }
    S.box(x, y + h, z, 6.4, .3, 6.4, M.wood, { type: T.wood }); S.box(x, y + h + .3, z, 4.4, 2.6, 4.4, M.wallB, { type: T.windows, bay: 2.2, floor: 2.6 }); S.box(x, y + h + 2.9, z, 6, 1.7, 6, M.accA, { tw: .4, td: .4, type: T.tiles }); light(x, z, 13, AMB, 1); keep(x, z, 5); K.footprint(x, z, 5, 5, 6);
  }
  for (const [x, z] of [[-194, -190], [-6, -212], [60, 158], [-70, 164], [214, -2]]) { const y = heightAt(x, z); if (near(x, z) < 3) continue; S.rod([x, y - .3, z], [x, y + 2.2, z], .1, M.trunk, 5); for (const [h, r, m] of [[1.7, .5, M.accB], [1.25, -.6, M.accA]]) S.box(x + Math.cos(r) * .5, y + h, z, 1.5, .34, .1, m, { rot: r }); solid(x, z, .3, .3, y + 2); } // signposts

  /* ---------- forest, rocks and flowers ---------- */
  const busy = (x, z, r) => spots.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2] + r) || JOBSITES.some(s => Math.hypot(s[0] - x, s[1] - z) < 5 + r);
  const plant = (x, z, s, k) => { const y = heightAt(x, z) - .08; K.trees.push({ x, z, y, s, k, r: RND() * 6.28 }); if (k !== 3) prim({ x, z, w: .55, d: .55, y0: y, h: 3, e: 0, c: 1, s: 0 }); };
  for (let i = -36; i < 36; i++) for (let j = -36; j < 36; j++) {
    const x = (i + .5 + rr(-.42, .42)) * 6.5, z = (j + .5 + rr(-.42, .42)) * 6.5; if (Math.abs(x) > 231 || Math.abs(z) > 231) continue; const d = near(x, z), h = lay(x, z), dense = .5 + wave(x * .7 + 40, z * .7) * .34 + (x < -50 && z > 30 ? .3 : 0) - (x > 90 && z < 60 ? .16 : 0) - (h > 55 ? .2 : 0);
    if (RND() > dense || d < 3.7 || shore(x, z) < 2.6 || steep(x, z) > .8 || busy(x, z, 1)) continue; const q = RND(); plant(x, z, rr(.85, h > 55 ? 1.15 : 1.6), q < (h > 40 ? .9 : .62) ? 2 : q < .8 ? 1 : q < .9 ? 0 : 3);
  }
  for (let n = 0, k = 0; k < 6000 && n < 330; k++) { const x = rr(-230, 230), z = rr(-230, 230), s = steep(x, z), w = shore(x, z), r = s > .8 ? rr(.7, 1.6) : rr(.35, 1.15); if (near(x, z) < 3.2 + r || w < r * .6 || busy(x, z, r) || (w > 9 && s < .5 && RND() < .6)) continue; const y = heightAt(x, z); S.ball(x, y + r * .15, z, r, y > 55 ? M.court : pick([M.stone, M.stone, M.concrete]), { seg: 6, sy: rr(.6, .85), sx: rr(.9, 1.3), sz: rr(.8, 1.2) }); solid(x, z, r * 1.5, r * 1.5, y + r * .7); n++; }
  for (let k = 0; k < 70; k++) { const x = rr(-225, 225), z = rr(-225, 225), m = pick([M.accA, M.accB, M.trim, M.jersey4]); if (lay(x, z) > 52) continue; for (let n = 0; n < 9; n++) { const X = x + rr(-2.6, 2.6), Z = z + rr(-2.6, 2.6); if (near(X, Z) < 2.8 || shore(X, Z) < 1.5 || steep(X, Z) > .6) continue; const y = heightAt(X, Z), s = rr(.13, .22); S.box(X, y + .22, Z, s, s, s, m, { rot: RND() * 3 }); } }
  for (let k = 0; k < 420; k++) { const a = rr(-300, 300), b = 242 + RND() * 46, [x, z] = [[a, -b], [-b, a], [a, b], [b, a]][k % 4]; K.trees.push({ x, z, y: far(x, z) - .3, s: rr(1.1, 1.8), k: RND() < .8 ? 2 : 1, r: RND() * 6 }); }

  // The fence along the bottom edges
  for (let a = -228; a < 236; a += 4) for (const v of [0, 1]) { const x = v ? EDGE + 1 : a, z = v ? a : EDGE + 1; if (shore(x, z) < 1) { solid(v ? x + 2 : x + 2, v ? z + 2 : z + 2, v ? 1 : 4.1, v ? 4.1 : 1, 9); continue; } const y = lay(x, z), y2 = lay(v ? x : x + 4, v ? z + 4 : z), X = v ? x : x + 4, Z = v ? z + 4 : z; S.rod([x, y - .4, z], [x, y + 1.25, z], .11, M.trunk, 5); for (const h of [.5, 1.05]) S.rod([x, y + h, z], [X, y2 + h, Z], .07, M.wood, 4); solid((x + X) / 2, (z + Z) / 2, v ? .6 : 4.1, v ? 4.1 : .6, Math.max(y, y2) + 9); }
  return { ground: G, solid: S, water: W, trees: K.trees, lights: K.lights, foot: K.foot };
}
import { JOBS, SPOTS } from './content.js';
const JOBSITES = [...JOBS.filter(j => j.kind !== 'race').flatMap(j => [[j.x, j.z], ...(j.to ? [j.to] : [])]), ...SPOTS.map(s => [s.x, s.z])];
