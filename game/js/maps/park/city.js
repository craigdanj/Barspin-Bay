// Builds Pandamonium Park. Tall things stand towards the back of the island, so they rarely hide a rider.
import { M, T } from '../../geo.js';
import { WALK, prim, solid, heightAt } from '../../surface.js';
import { OCTO, ARMS, octoY, armIn } from './octopus.js';
import { E, POOL, LAGOON, SPINE, spineY, PUMP, pumpY, on } from './land.js';
import { nearRoute, ROUTES } from '../../routes.js';
import { makeKit, AMB, COOL, RED, GRN } from '../../kit.js';
import { rides } from '../../rides.js';
import { parts } from '../../streets.js';
import { Path } from '../../tracks.js';
import * as THREE from '../../../vendor/three.module.min.js';

const LAWNS = [[-166, -112, -146, -72], [-118, -92, -78, -70], [-166, -34, -146, -22], [-140, 8, -122, 32], [-168, 60, -156, 140], [-100, 48, -74, 80], [-104, 86, -64, 98], [-86, 126, -48, 140], [-20, 74, 6, 100], [-28, -54, 2, -26], [-90, -58, -66, -44], [-14, 106, 24, 122], [140, -122, 160, -106], [140, -92, 158, -30], [92, 90, 106, 104], [92, 112, 108, 124], [-108, -44, -92, -22], [-8, 52, 6, 64], [20, 52, 28, 82]];
const PI = Math.PI, PINK = [255, 90, 160];
export function buildCity() {
  const K = makeKit(77), { G, S, W, rr, pick, light, free, tree, rect, ring, land, ramp, deck, edge, rail, table, boost, vent, loopTrack, lamp, bench, umbrella, cart, planter, bin, container, boat, RND } = K, { lay, cannon, bouncy, bumper, ring: fire, bent, bands } = rides(K), { trail } = parts(K);
  const wood = { chev: 1 }, candy = [M.accA, M.accB, M.accC], hole = ([x, z, w, d, r]) => rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, r), box = o => rect(o.x0, o.z0, o.x1, o.z1);
  const zone = (x0, z0, x1, z1, m, r = 3, t = T.slab, up = .008) => G.poly(rect(x0, z0, x1, z1, r), [], WALK + up, m, t), dot = (x, z, r, m, up = .014, y = WALK) => G.poly(ring(x, z, () => r, 36), [], y + up, m, T.mark), path = (pts, w = 7, m = M.path, up = .006) => G.ribbon(pts, w, WALK + up, m, T.slab);
  const loopAt = (u, S0, r, shift) => { const [x, z] = on(u, S0); loopTrack(x, z, PI * .75, r, shift); };
  const lights = (pts, sag = 1.2) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2.2); let was = a; for (let k = 1; k <= n; k++) { const t = k / n, p = a.map((v, j) => v + (b[j] - v) * t); p[1] -= Math.sin(t * PI) * sag; S.rod(was, p, .03, M.black, 3); if (k < n) S.ball(p[0], p[1] - .16, p[2], .19, k % 3 ? M.lamp : M.signA, { type: T.glow, seg: 5 }); was = p; } } for (const p of pts) S.cyl(p[0], heightAt(p[0], p[2]) - .1, p[2], .1, .08, p[1] - heightAt(p[0], p[2]) + .1, M.trim, { seg: 5 }); };

  /* ---------- the island ---------- */
  const octo = { x0: 36, z0: -119, x1: 134, z1: -21 }, shore = rect(-E, -E, E, E, 16);
  G.poly(shore, [hole(POOL), hole(LAGOON), box(octo), box(SPINE), box(PUMP)], WALK, M.walk, T.pavers); G.skirt(shore, -4, WALK, M.stone); G.ribbon([...shore, shore[0]], 1.4, WALK + .02, M.curb, T.mark);
  { const far = 2200, y = -.42, q = (a, b, c, d) => W.quad([a, y, d], [c, y, d], [c, y, b], [a, y, b], M.water, T.water, 0, 0, 0, [0, 1, 0]); q(-far, E - 6, far, far); q(-far, -far, far, 6 - E); q(E - 6, 6 - E, far, E - 6); q(-far, 6 - E, 6 - E, E - 6); }
  const pool = o => { const h = hole(o), [x, z, w, d] = o, y = -.42, u = [.8, 0]; G.skirt(h, -.7, WALK, M.court, true); W.tri([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [0, 1, 0], M.water, T.water, 0, u, u, u); W.tri([x - w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 1, 0], M.water, T.water, 0, u, u, u); G.ribbon([...h, h[0]], 1.5, WALK + .02, M.trim, T.mark); }; pool(POOL); pool(LAGOON);
  path([...ROUTES.lap, ROUTES.lap[0]].map(p => [p.x, p.z])); path(ROUTES.coast.map(p => [p.x, p.z]), 6, M.accB, .004); path([[-36, -102], [8, -102]], 6, M.accC, .009); path([[48, -140], [66, -140]], 9, M.path, .01); path([[32, 12], [46, 12]], 6); path([[66, 86], [66, 94]], 6);
  for (const l of LAWNS) { const [a, b, c, d] = l; G.poly(rect(a - .5, b - .5, c + .5, d + .5, 5.4), [], WALK + .002, M.trim, T.mark); G.poly(rect(a, b, c, d, 5), [], WALK + .0035, M.grass, T.grass); }
  for (const [x, z, r, m] of [[-140, -96, 9, 0], [-124, -36, 8, 1], [-150, -8, 7, 2], [-20, -62, 7, 0], [12, 76, 9, 1], [14, 128, 8, 2], [-60, 92, 0, 0], [-92, 142, 8, 1], [-56, 148, 7, 0], [154, -100, 6, 1], [146, -10, 8, 0], [-64, 62, 8, 2], [-100, -56, 7, 0], [112, 150, 7, 1]]) if (r) { dot(x, z, r, candy[m], .003); dot(x, z, r * .72, M.trim, .0045); dot(x, z, r * .5, candy[(m + 1) % 3], .006); }
  // Small things to hit on the way from one ride to the next
  for (const [x, z, r] of [[-140, -96, PI / 2], [-124, -36, PI * .75], [-150, -8, PI], [12, 76, 0], [14, 128, PI / 2], [-92, 142, -PI / 2], [146, -10, 0], [-100, -56, PI * .75]]) table(x, z, r, 4.4, 1.5, 4.5, 3, 5.5, { mat: M.wood, type: T.wood, y0: WALK, chev: 1 });
  for (const [x, z, a, b] of [[-20, -62, 5, -3], [-56, 148, 6, 0], [-64, 62, 0, 6], [154, -100, 0, 6], [-146, 28, 0, 7], [-76, -40, -5, 5], [-150, -46, 0, 6], [100, 108, 0, 6], [2, 104, 6, 0], [-112, -8, 5, -5]]) rail([x - a, .85, z - b], [x + a, .85, z + b]); for (const [x, z, w, d] of [[-134, -64, 9, 1.6], [-94, 112, 1.6, 9], [100, 128, 1.6, 9], [-60, -66, 9, 1.6], [20, 66, 9, 1.6]]) deck(x, z, w, d, .55 + WALK, M.stone, 0, { ledge: 1, side: M.accA });
  // Railings along the edge, which you can grind
  for (let a = -146; a < 150; a += 20) { for (const [p, q] of [[[a, .85, 169.6], [a + 13, .85, 169.6]], [[169.6, .85, a], [169.6, .85, a + 13]], [[a, .85, -169.6], [a + 13, .85, -169.6]], [[-169.6, .85, a], [-169.6, .85, a + 13]]]) rail(p, q); lamp(170, a + 16.5, -1, 0); lamp(a + 16.5, 170, 0, -1); }

  /* ---------- the mega ramp: tower, duck, big top, bullseye ---------- */
  {
    zone(-122, -150, -92, -130, M.accC); zone(-61, -151, 66, -129, M.accC);
    S.box(-159.5, 0, -140, 23, 14, 25, M.wallD, { type: T.windows, bay: 2.5, floor: 3.5, top: M.concrete, topType: T.slab }); solid(-159.5, -140, 23, 25, 14); K.footprint(-159.5, -140, 23, 25, 14); for (const y of [3.4, 6.9, 10.4]) S.box(-159.5, y, -140, 23.5, .5, 25.5, M.accB); dot(-159, -140, 5, M.accA, .02, 14); dot(-159, -140, 3, M.trim, .03, 14); dot(-159, -140, 1.2, M.accA, .04, 14);
    for (const [x, z, w, d] of [[-170.8, -140, .4, 25], [-159.5, -152.3, 23, .4], [-159.5, -127.7, 23, .4], [-148.2, -150, .4, 5], [-148.2, -130, .4, 5]]) { S.box(x, 14, z, w, .8, d, M.accA, { type: T.stripes }); solid(x, z, w, d, 14.8); }
    for (const [x, z] of [[-169, -150.5], [-169, -129.5]]) { S.cyl(x, 14, z, .14, .1, 9, M.trim, { seg: 6 }); S.tri([x, 23, z], [x, 20.4, z], [x + 4, 21.7, z + .6], [0, 0, 1], M.accA); }
    ramp(-134, -140, 13, 28, 14 - WALK, -PI / 2, 1.35, M.skateA, { type: T.slab, noLip: 1, side: M.accA }); for (const q of [-1, 1]) S.rod([-148, 14.8, -140 + q * 6.6], [-127, 2.6, -140 + q * 6.6], .11, M.ride); S.rod([-148, 14.05, -146.4], [-148, 14.05, -133.6], .11, M.ride);
    boost(-109, -140, PI / 2, 19, 6); ramp(-98, -140, 8, 8, 4.2, PI / 2, 1.7, M.accB, { ...wood, type: T.slab, side: M.accA }); ramp(-51, -140, 13, 24, 4, -PI / 2, 1.1, M.accB, { noLip: 1, type: T.slab, side: M.accA }); fire(-74, 12.4, -140, PI / 2, 3);
    // The duck
    { const [x, z] = [-77, -139]; S.ball(x, .9, z, 6.2, M.taxi, { sy: .62, sx: 1.05, seg: 26 }); S.ball(x - 5, 2.6, z - 2.4, 2.6, M.taxi, { sy: .9, seg: 14 }); S.ball(x + 2.3, 5.9, z + 2.3, 3, M.taxi, { seg: 22 }); S.ball(x + 4.6, 5.3, z + 4.6, 1.5, M.beak, { sy: .42, seg: 14 }); for (const [a, b] of [[4.9, 1.6], [1.6, 4.9]]) { S.ball(x + a, 6.7, z + b, .62, M.trim, { seg: 10 }); S.ball(x + a + .3, 6.8, z + b + .3, .36, M.black, { seg: 8 }); } for (const [a, b] of [[4.6, -3.2], [-3.2, 4.6]]) S.ball(x + a, 2, z + b, 2.4, M.accB, { sy: .55, seg: 12 }); solid(x, z, 9, 9, 7); K.footprint(x, z, 12, 12, 4); light(x, z, 14, AMB, 1); }
    // The big top
    boost(-21, -140, PI / 2, 19, 6); ramp(-7.5, -140, 8, 7, 3.4, PI / 2, 1.7, M.wood, wood); ramp(37, -140, 13, 22, 3, -PI / 2, 1.1, M.wood, { noLip: 1 }); fire(16, 11.6, -140, PI / 2, 3);
    S.cyl(14, 0, -140, 8, 8, 3, M.trim, { seg: 22, type: T.stripes }); for (let k = 0; k < 22; k++) { const a = k / 22 * 2 * PI, b = (k + 1) / 22 * 2 * PI, P = (t, r, y) => [14 + Math.cos(t) * r, y, -140 + Math.sin(t) * r]; S.tri(P(a, 9, 2.9), P(b, 9, 2.9), [14, 7.6, -140], [Math.cos(a) * .5, .86, Math.sin(a) * .5], k % 2 ? M.accA : M.trim); } S.cyl(14, 7.4, -140, .08, .08, 1.6, M.black, { seg: 4 }); solid(14, -140, 13, 13, 5); K.footprint(14, -140, 16, 16, 5); light(14, -130, 14, AMB, 1); light(14, -150, 12, RED, .8);
    // The bullseye, a great soft target
    for (const [r, m, u] of [[11.5, M.accA, .016], [9, M.trim, .024], [6.5, M.accA, .032], [4, M.trim, .04], [1.8, M.accB, .048]]) dot(80, -140, r, m, u); light(80, -140, 18, PINK, 1.1);
    for (const [x, z, r] of [[-66, -160, 0], [-30, -158, 0], [36, -158, 0], [104, -160, 0]]) { for (let k = 0; k < 4; k++) S.box(x, 0, z - k * 1.1, 18, .5 + k * .7, 1.1, k % 2 ? M.accC : M.trim); solid(x, z - 1.6, 18, 4.4, 2.4); for (let k = 0; k < 4; k++) for (let q = -8; q < 8.5; q += 1.35) if (RND() < .62) { const y = .5 + k * .7, m = pick([M.pedA, M.pedB, M.pedC, M.accB, M.accA]); S.cyl(x + q, y, z - k * 1.1, .26, .3, .75, m, { seg: 6 }); S.ball(x + q, y + 1, z - k * 1.1, .24, M.skin, { seg: 6 }); } light(x, z + 3, 10, COOL, .8); }
  }

  /* ---------- geysers and the shot up to the tower ---------- */
  vent(-24, -102, 13, 8); vent(-41.5, -102, 13, 8); cannon(-104, -101.4, -159, -140, { up: 21, ty: 14, end: 6 }); fire(-32.5, 5.6, -102, PI / 2, 2.6);
  // Teacups
  dot(-62, -100, 8.5, M.trim, .012); for (const [a, m] of [[.3, M.accA], [2.4, M.accB], [4.5, M.accC]]) { const x = -62 + Math.cos(a) * 5, z = -100 + Math.sin(a) * 5; S.cyl(x, WALK, z, 2.4, 2.4, .16, M.trim, { seg: 18 }); S.cyl(x, .28, z, 1.1, 1.9, 1.5, m, { seg: 18 }); S.cyl(x, 1.76, z, 1.7, 1.7, .05, M.dirt, { seg: 16 }); S.add(new THREE.TorusGeometry(.55, .15, 6, 12), new THREE.Matrix4().makeRotationY(-a).setPosition(x + Math.cos(a) * 2.1, 1.1, z + Math.sin(a) * 2.1), m); solid(x, z, 3.4, 3.4, 1.8); } light(-62, -100, 13, PINK, .9);

  /* ---------- the coaster ---------- */
  {
    const p = new Path(-126, WALK + .02, 152, PI).line(6).climb(15, .7, 10).line(3).climb(-12.5, .85, 9).line(3).loop(6, 4.5).line(5).climb(5, .5, 9).roll(24, 1, 1.7).line(3).bend(PI * 1.75, 11, -5.5).line(3).tilt(.36, 9).line(1);
    lay('The Screamer', p, { v: 19, need: 3, pts: 1200, w: 4, legs: 7 });
    zone(-140, 146, -110, 168, M.accA); for (const x of [-131, -121]) { S.box(x, 0, 156, .5, 4.6, .5, M.trim); S.box(x, 0, 148, .5, 4.6, .5, M.trim); solid(x, 156, .7, .7, 4); solid(x, 148, .7, .7, 4); } S.box(-126, 4.6, 152, 12, .3, 10, M.accB, { type: T.stripes }); light(-126, 157, 12, AMB, 1); boost(-109.5, 32.4, PI * .75, 18, 6);
  }

  /* ---------- loop lane ---------- */
  {
    G.ribbon([on(-100), on(-70), on(-60, -82.5), on(-42, -82.5), on(-30, -87.6), on(-6, -87.6), on(6, -93.8), on(56, -93.8)], 9, WALK + .012, M.accB, T.slab);
    { const [x, z] = on(-92); boost(x, z, PI * .75, 18, 6); } loopAt(-76, -78, 3.9, 3.2); loopAt(-48, -82.5, 5.8, 3.6); { const [x, z] = on(-30, -87.6); boost(x, z, PI * .75, 20, 6); } loopAt(-14, -87.6, 8.6, 4.4);
    { const [x, z] = on(5, -93.8); boost(x, z, PI * .75, 17, 6); const a = on(12.5, -93.8), b = on(44, -93.8), c = on(31, -93.8), f = on(31, -93.8); ramp(a[0], a[1], 6, 7, 2.6, PI * .75, 1.7, M.wood, wood); ramp(b[0], b[1], 10, 18, 2.4, -PI / 4, 1.1, M.wood, { noLip: 1 }); fire(f[0], 7.8, f[1], PI * .75, 2.7);
      S.box(c[0], 0, c[1], 5, 2.6, 5, M.trim, { type: T.stripes, rot: PI / 4, noTop: 1 }); S.box(c[0], 2.6, c[1], 6, .3, 6, M.accA, { rot: PI / 4 }); S.cyl(c[0], 2.9, c[1], .8, 1.1, 1.3, M.accA, { seg: 12 }); for (let k = 0; k < 9; k++) S.ball(c[0] + rr(-.7, .7), 4.2 + rr(0, .3), c[1] + rr(-.7, .7), .4, M.trim, { seg: 7 }); solid(c[0], c[1], 5, 5, 4, PI / 4); K.footprint(c[0], c[1], 5, 5, 2.6); light(c[0], c[1], 11, AMB, 1); }
  }

  // Two jumps on the way round the lap
  for (const [x, z, r] of [[-112, 84, PI], [29, -57, 0]]) table(x, z, r, 5, 1.7, 5, 3, 6, { mat: M.wood, type: T.wood, y0: WALK, chev: 1 });

  /* ---------- the panda, who holds a ring of fire for you ---------- */
  {
    const R = PI * .75, q = Math.SQRT1_2, up = u => on(u, -54), [rx, rz] = up(-52), B = [rx - 7.6 * q, rz - 7.6 * q], P = (r, y, f) => [B[0] + (r + f) * q, y, B[1] + (f - r) * q], ball = (r, y, f, s, m, o = {}) => S.ball(...P(r, y, f), s, m, { seg: 14, ...o });
    { const [a, b] = up(-73), [c, d] = up(-63.5), [e, f] = up(-40); boost(a, b, R, 15, 5); ramp(c, d, 6, 6, 2, R, 1.6, M.accA, { type: T.slab, side: M.accB, chev: 1 }); ramp(e, f, 7, 9, 1.6, R + PI, 1.1, M.accB, { type: T.slab, side: M.accA, noLip: 1 }); } fire(rx, 5.2, rz, R + .5, 2.8);
    dot(B[0], B[1], 8.4, M.grass, .012); G.ribbon([...ring(B[0], B[1], () => 8.4, 36), [B[0] + 8.4, B[1]]], .6, WALK + .02, M.trim, T.mark);
    ball(0, 3.5, 0, 4.3, M.trim, { sy: .92, seg: 26 }); ball(0, 6.1, 0, 3.5, M.black, { sy: .5, seg: 22 }); ball(0, 9.1, .5, 3.15, M.trim, { sy: .92, seg: 26 });
    for (const s of [-1, 1]) {
      ball(s * 2.25, 11.5, -.1, 1.15, M.black); ball(s * 2.3, 11.6, .55, .6, M.accA); // ears
      ball(s * 1.3, 10, 3.0, .95, M.black, { sy: 1.1 }); ball(s * 1.2, 10.35, 3.65, .5, M.trim); ball(s * 1.12, 10.5, 3.98, .28, M.black, { seg: 8 }); ball(s * 2.05, 8.8, 3.0, .5, M.accA, { sy: .7 }); // eyes and cheeks
      ball(s * 3.3, 1.5, 3.2, 1.75, M.black, { seg: 18 }); ball(s * 3.4, 2.3, 4.45, .85, M.accA); for (const [a, b] of [[-.75, 3.2], [0, 3.5], [.75, 3.2]]) ball(s * 3.4 + a, b, 4.1, .3, M.accA, { seg: 8 }); // feet
{ const hand = P(s * .75 - 1.35, 5.2, 5), elbow = P(s * 2.5 - .5, 5.3, 3.3); S.rod(P(s * 2.9, 6.1, .6), elbow, 1.05, M.black, 10); S.rod(elbow, hand, .95, M.black, 10); S.ball(...elbow, 1.05, M.black, { seg: 14 }); S.ball(...hand, 1.05, M.black, { seg: 14 }); } // arms
    }
    ball(0, 9.1, 3.35, .95, M.trim, { sy: .75 }); ball(0, 9.55, 4.1, .42, M.black, { sy: .7 });
    for (const [r, f, h] of [[-6.3, -2.6, 8], [-5.6, -4, 9.5], [-7, -1.2, 6.5], [6.4, -2.4, 8.6], [5.7, -3.8, 7], [7.1, -1, 6]]) { const a = P(r, 0, f); for (let k = 0; k < h; k += 1.6) S.cyl(a[0], k, a[2], .24, .2, 1.5, Math.round(k / 1.6) % 2 ? M.leafA : M.grass, { seg: 7 }); for (let k = 0; k < 5; k++) { const t = k * 1.26 + r, y = h * (.6 + k * .1), z = a[2]; S.tri([a[0], y, z], [a[0] + Math.cos(t) * 1.7, y - .3, z + Math.sin(t) * 1.7], [a[0] + Math.cos(t + .4) * .9, y + .35, z + Math.sin(t + .4) * .9], [0, 1, 0], M.leafA); } }
    solid(B[0], B[1], 7, 7, 11, PI / 4); K.footprint(B[0], B[1], 12, 12, 9); light(B[0] + 5, B[1] + 5, 16, AMB, 1.1); light(rx, rz, 10, PINK, .9);
  }

  /* ---------- the globe of death ---------- */
  {
    const [x, z, r] = [-44, 36, 5.2], R = r + .2, y = WALK + r, P = (a, b) => [x + Math.cos(a) * Math.cos(b) * R, y + Math.sin(b) * R, z + Math.sin(a) * Math.cos(b) * R]; dot(x, z, 7, M.accA); dot(x, z, 6, M.black, .02);
    lay('Globe of death', new Path(x, WALK + .02, z, -PI / 2).globe(r, 3, PI / 2), { v: 18, need: 6, pts: 700, w: 4, wide: .5, mat: M.metal, mat2: M.accB, under: M.metal });
    for (let k = 0; k < 10; k++) for (let i = -6; i < 7; i++) if (i > -5) S.rod(P(k * PI / 5, i * PI / 14), P(k * PI / 5, (i + 1) * PI / 14), .07, k % 2 ? M.metal : M.ride, 4); for (const b of [-.55, 0, .5, 1]) for (let k = 0; k < 20; k++) S.rod(P(k * PI / 10, b), P((k + 1) * PI / 10, b), .07, M.metal, 4); light(x, z, 13, PINK, 1); path([[-20, 36], [-37, 36]], 5, M.accB, .01); path([[-44, 43], [-44, 62]], 5, M.accB, .01);
    for (const [a, b] of [[-52, 30], [-52, 42], [-37, 28]]) solid(a, b, .3, .3, 1);
  }

  /* ---------- the shark, and the pipe inside it ---------- */
  {
    const A = [-44, 84], yaw = -PI / 4, d = [-Math.SQRT1_2, Math.SQRT1_2], s = [Math.SQRT1_2, Math.SQRT1_2], cy = 4.6, P = (t, a, r) => [A[0] + d[0] * t + s[0] * Math.cos(a) * r, cy + Math.sin(a) * r, A[1] + d[1] * t + s[1] * Math.cos(a) * r];
    G.ribbon([P(-7, 0, 0), P(60, 0, 0)].map(p => [p[0], p[2]]), 13, WALK + .013, M.court, T.slab); lay('Shark pipe', new Path(A[0], WALK + .02, A[1], yaw).line(4).roll(44, 2, 4.2).line(4), { v: 15, need: 6, pts: 600, w: 7, auto: true, mat: M.accB, mat2: M.accA });
    // The head: a shell over the first 15 m, open below, with the snout drawn out to a point and a lower jaw on the ground
    const N = 22, prof = t => t < 4 ? 5.5 + t * .15 : 6.1 - Math.max(0, t - 9) * .09, nose = [-9.5, 1.9], back = [-d[0], 0, -d[1]], snout = (a, k, r = 5.4) => { const p = P(-1, a, r), q = [A[0] + d[0] * nose[0], cy + nose[1], A[1] + d[1] * nose[0]], w = Math.pow(k, 1.5); return p.map((v, i) => v + (q[i] - v) * (i === 1 ? w : k * .1 + w * .9) + (i === 1 ? 0 : d[i ? 1 : 0] * nose[0] * (k - w) * .8)); };
    for (let i = 0; i < 10; i++) for (let k = 0; k < N; k++) { const t0 = i * 1.6 - 1, t1 = t0 + 1.6, a = -.5 + (PI + 1) * k / N, b = -.5 + (PI + 1) * (k + 1) / N, m = (a + b) / 2, n = [s[0] * Math.cos(m), Math.sin(m), s[1] * Math.cos(m)]; S.quad(P(t0, a, prof(t0)), P(t0, b, prof(t0)), P(t1, b, prof(t1)), P(t1, a, prof(t1)), m < .3 || m > PI - .3 ? M.trim : M.wallD, 0, 0, 1, 1, n); }
    for (let k = 0; k < 14; k++) for (let i = 0; i < 6; i++) { const a = .28 + (PI - .56) * k / 14, b = .28 + (PI - .56) * (k + 1) / 14, m = (a + b) / 2, n = [s[0] * Math.cos(m) * .8 - d[0] * .35, Math.sin(m) * .8 + .1, s[1] * Math.cos(m) * .8 - d[1] * .35], u = i / 6, v = (i + 1) / 6; S.quad(snout(a, u), snout(b, u), snout(b, v), snout(a, v), M.wallD, 0, 0, 1, 1, n); if (i < 5) S.quad(snout(a, u, 5), snout(b, u, 5), snout(b, v, 5), snout(a, v, 5), M.accA, 0, 0, 1, 1, [0, -1, 0]); }
    for (const e of [.28, PI - .28]) for (let i = 0; i < 6; i++) { const p = snout(e, i / 6.4), q = snout(e, (i + .9) / 6.4), c = p.map((v, k) => (v + q[k]) / 2); c[1] -= 1.5 - i * .12; S.tri(p, q, c, [s[0], .3, s[1]], M.paint); S.tri(p, q, c, [-s[0], .3, -s[1]], M.paint); }
    for (let k = 0; k < 13; k++) { const x = -5 + k * 10 / 12, l = -4.6 - 3.2 * Math.cos(x / 5 * PI / 2), p = P(l, 0, x); if (Math.abs(x) > 2.6) { S.tri([p[0] - s[0] * .5, .1, p[2] - s[1] * .5], [p[0] + s[0] * .5, .1, p[2] + s[1] * .5], [p[0], 1.5, p[2]], back, M.paint); solid(p[0], p[2], .6, .6, .8); } } { const l = Array.from({ length: 17 }, (_, i) => { const x = -5.6 + i * .7, p = P(-5.2 - 3.5 * Math.cos(x / 5.6 * PI / 2), 0, x); return [p[0], p[2]]; }), q = [P(0, 0, 5.6), P(0, 0, -5.6)].map(p => [p[0], p[2]]); G.poly([...l, ...q], [], WALK + .022, M.accA, T.mark); G.ribbon(l, .7, WALK + .03, M.wallD, T.mark); }
    for (const a of [.72, PI - .72]) { const p = P(1.2, a, 5.5), q = P(.7, a, 6.45), sg = a < 1 ? 1 : -1; S.ball(p[0], p[1], p[2], 1.35, M.trim, { seg: 16 }); S.ball(q[0], q[1], q[2], .66, M.black, { seg: 10 }); S.rod(P(-1.2, a + .1 * sg, 6.9), P(2.9, a + .36 * sg, 6.5), .36, M.roofDark, 6); }
    for (const q of [2.7, 3.1, 3.5].map(v => v + 7)) for (const sgn of [0, PI]) S.rod(P(q * 1.2 - 3, sgn + (sgn ? -.1 : .1), 6.1), P(q * 1.2 - 3, sgn + (sgn ? -.5 : .5), 6.1), .14, M.black, 4);
    for (const n of [1, -1]) { const w = n * .25; S.tri(P(8, PI / 2 + .02 * n, 6), P(15, PI / 2 + .02 * n, 5.4), P(15.5, PI / 2, 10.4), [s[0] * n, 0, s[1] * n], M.wallD); S.tri(P(8, .1, 6), P(12.5, .1, 5.9), P(15, -.16, 11), [0, n, 0], M.wallD); S.tri(P(8, PI - .1, 6), P(12.5, PI - .1, 5.9), P(15, PI + .16, 11), [0, n, 0], M.wallD); S.tri(P(50, PI / 2, 4.6), P(54, PI / 2, 4.6), P(58, PI / 2 + w * .01, 11), [s[0] * n, 0, s[1] * n], M.wallD); S.tri(P(52, PI / 2, 4.6), P(55, PI / 2, 5), P(58, PI / 2, .6), [s[0] * n, 0, s[1] * n], M.wallD); }
    for (let t = 16.5; t < 51; t += 3.1) { const r = 5.1 - (t - 16) * .012; for (let k = 0; k < 12; k++) { const a = -.42 + (PI + .84) * k / 12, b = -.42 + (PI + .84) * (k + 1) / 12; S.rod(P(t, a, r), P(t, b, r), .17, M.trim, 5); } if (Math.round(t) % 2) light(P(t, 0, 0)[0], P(t, 0, 0)[2], 8, COOL, .7); } S.rod(P(14, PI / 2, 5), P(52, PI / 2, 4.7), .34, M.trim, 7); for (const a of [-.42, PI + .42]) S.rod(P(0, a, 5), P(50, a, 4.8), .2, M.metal, 6);
    for (const t of [0, 16, 32, 48]) for (const q of [-5.1, 5.1]) { const p = P(t, 0, q); solid(p[0], p[2], .7, .7, 2, PI / 4); } light(P(5, 0, 0)[0], P(5, 0, 0)[2], 13, RED, 1);
  }

  /* ---------- the plaza: small things for quick tricks ---------- */
  {
    zone(-24, -20, 40, 50, M.court, 8); dot(8, 16, 7, M.accA); dot(8, 16, 5.6, M.trim, .02); for (let k = 0; k < 5; k++) { const a = k * PI * .4 - .5, P = (t, r) => [8 + Math.cos(t) * r, WALK + .03, 16 + Math.sin(t) * r]; G.tri(P(a - .5, 2.1), P(a, 5.3), P(a + .5, 2.1), [0, 1, 0], M.accB, T.mark); } dot(8, 16, 2.2, M.accB, .028);
    ramp(8, 6.5, 5, 5, 1.5, PI, 1.4, M.wood, wood); deck(8, 1.5, 5, 5, 1.5, M.wood, T.wood, { y0: WALK, side: M.accA }); ramp(8, -3.5, 5, 5, 1.5, 0, 1.2, M.wood, { noLip: 1 }); rail([10.8, 1.95, -.8], [10.8, 1.95, 3.8]);
    for (const [x, z] of [[-14, 6], [-14, 24]]) deck(x, z, 1.6, 11, .55 + WALK, M.stone, 0, { ledge: 1 }); deck(28, 24, 3, 9, .35 + WALK, M.accB, 0, { ledge: 1 }); rail([20, .85, -4], [20, .85, 8]); rail([-4, .85, -10], [-4, 1.5, 0]); rail([18, .7, 42], [30, .7, 42]); table(-8, 38, PI / 2, 4, 1.1, 4, 2.5, 4.5, { mat: M.wood, type: T.wood, y0: WALK });
    for (const [x, z, r] of [[-21, 4, -PI / 2], [-21, 20, -PI / 2], [14, -17, PI], [36, 36, PI / 2]]) ramp(x, z, 7, 4.6, 1.7, r, 1.8, M.skateA, { type: T.slab }); loopTrack(-2, 22, PI * .75, 3.3, 3); { const s = Math.SQRT1_2 * 9; boost(-2 - s, 22 + s, PI * .75, 14, 3.4, 5); }
    bent(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [24 + 10 * t, WALK + .75 + 1.6 * Math.sin(t * PI), 10 - 9 * Math.sin(t * PI * .5) - 4]; }), 9, 2); // a bent rainbow
    lights([[-23, 5.5, -18], [-23, 5.5, 16], [-23, 5.5, 48]]); lights([[-23, 5.5, -18], [6, 5.5, -19.4], [38, 5.5, -18]]); lights([[38, 5.5, -18], [39.4, 5.5, 14], [38, 5.5, 48]]); for (const [x, z] of [[-10, 14], [18, 28], [8, -14], [30, 6]]) light(x, z, 14, AMB, .8);
  }

  /* ---------- the octopus ---------- */
  {
    const t = land(octo.x0, octo.z0, octo.x1, octo.z1, .82, (x, z) => WALK + octoY(x, z), () => null); bands(t, (x, z) => { const h = OCTO.r - Math.hypot(x - OCTO.x, z - OCTO.z); return Math.max(h > 6 ? h : Math.min(h, 6), Math.min(6, armIn(x, z))); }, [[-1e9, M.court, T.slab], [0, M.accA, T.slab], [.6, M.skateB, T.slab], [2.5, M.skateA, T.slab], [9, M.accA, T.slab], [9.7, M.skateB, T.slab]]);
    for (const l of ARMS) for (let i = 4; i < 13; i++) { const [x, z] = l[i], r = .95 - i * .035, y = t.at(x, z); for (const [q, m, u] of [[r, M.trim, .07], [r * .55, M.accA, .1]]) G.poly(ring(x, z, () => q, 12), [], y + u, m, T.mark); }
    for (const l of ARMS) { const [x, z] = l[8]; light(x, z, 8, PINK, .6); } light(OCTO.x, OCTO.z, 20, COOL, 1);
    for (const [a, b] of [[17.5, 6.5], [6.5, 17.5]]) { const x = OCTO.x + a * .84, z = OCTO.z + b * .84, q = octoY(x, z) < -.1 ? 1.35 : 1.12, X = OCTO.x + (x - OCTO.x) * q, Z = OCTO.z + (z - OCTO.z) * q; S.ball(X, .5, Z, 1.9, M.trim, { seg: 16 }); S.ball(X + .7, 1.3, Z + .7, 1, M.black, { seg: 12 }); S.ball(X + 1.1, 2, Z + .9, .3, M.trim, { seg: 7 }); solid(X, Z, 2.4, 2.4, 2); }
  }

  /* ---------- the spine ramp ---------- */
  bands(land(SPINE.x0, SPINE.z0, SPINE.x1, SPINE.z1, .8, (x, z) => WALK + spineY(x, z), () => null), (x, z) => Math.abs(x - 74) >= 24 ? 20 : spineY(x, z), [[-1e9, M.accC, T.slab], [1.1, M.accB, T.slab], [3.2, M.trim, T.slab], [15, M.accA, T.slab]]);
  for (const [x, y] of [[73, 3.76], [75, 3.76], [52, 3.76], [96, 3.76]]) edge([x, y, -7], [x, y, 27]); for (const x of [58, 90]) light(x, 10, 18, AMB, .8); for (const z of [-12, 32]) lamp(104.5, z, -1, 0);
  cannon(106.17, -6.3, 80, -140, { up: 23, end: 9, mat: M.accC });

  /* ---------- the pump track and its volcano ---------- */
  {
    const g = land(PUMP.x0, PUMP.z0, PUMP.x1, PUMP.z1, .8, (x, z) => WALK + pumpY(x, z), () => null); bands(g, (x, z) => 9 - Math.hypot(x - 66, z - 64), [[-1e9, M.grass, T.grass], [0, M.dirt, T.dirt], [5.4, M.accA, T.dirt], [6, M.dirt, T.dirt], [7, M.accB, T.dirt]]); trail(g, ROUTES.pump, 2.9, M.dirt, .05, true);
    for (const [x, z] of [[54, 60], [54, 68], [78, 60], [78, 68]]) tree(x, z, .6, 3); light(66, 64, 12, RED, 1.2); for (const [x, z] of [[34, 45], [98, 45], [34, 83], [98, 83]]) { lamp(x, z, x < 60 ? 1 : -1, 0); tree(x + (x < 60 ? 0 : 1), z + (z < 60 ? 3 : -3), .8); }
  }

  /* ---------- the pinball table ---------- */
  {
    zone(32, 92, 88, 162, M.skateA, 4); zone(33.4, 93.4, 86.6, 160.6, M.skateB, 3, T.slab, .012); zone(35, 95, 85, 159, M.skateA, 3, T.slab, .016); dot(60, 126, 15, M.accC, .02); dot(60, 126, 13.4, M.skateA, .024);
    for (const [x, z, m] of [[60, 112, M.accA], [50, 120, M.accB], [70, 120, M.accC], [60, 128, M.accB], [48, 134, M.accC], [72, 134, M.accA], [60, 142, M.accC]]) bumper(x, z, m);
    for (const [x, z, w, d] of [[33, 112, 1.2, 28], [33, 146, 1.2, 14], [87, 108, 1.2, 22], [87, 142, 1.2, 26], [46, 93, 18, 1.2], [76, 93, 14, 1.2]]) { deck(x, z, w, d, .6 + WALK, M.accB, 0, { ledge: 1, side: M.accA }); }
    boost(45, 152, PI * .86, 17, 5, 7); boost(75, 152, PI * 1.14, 17, 5, 7); boost(82, 120, PI, 18, 4, 6); for (const [x, r] of [[51, .5], [69, -.5]]) { const s = Math.sin(r + PI / 2), c = Math.cos(r + PI / 2), a = x < 60 ? 1 : -1; S.rod([x - 3.4 * a, .42, 154], [x + 3 * a, .42, 156], .5, M.trim, 10); S.cyl(x - 3.4 * a, WALK, 154, .9, .9, .9, M.accA, { seg: 14 }); solid(x - 3.4 * a, 154, 1.2, 1.2, .8); }
    for (let k = 0; k < 5; k++) { const x = 44 + k * 8; dot(x, 100, 1.3, k % 2 ? M.accB : M.trim, .03); dot(x, 100, .8, M.ride, .036); light(x, 100, 5, GRN, .7); } light(60, 126, 24, PINK, .9);
    cannon(26, 152.08, -14, 140, { up: 17, end: 5, mat: M.accB });
  }

  /* ---------- the bounce house ---------- */
  {
    bouncy(-36, 122, 4, 4); const tower = (x, z, h, m) => { S.cyl(x, 0, z, 1.9, 1.9, h, m, { seg: 16 }); for (let y = 1; y < h; y += 1.6) S.cyl(x, y, z, 2.05, 2.05, .3, M.trim, { seg: 16 }); S.cyl(x, h, z, 2.4, .1, 3.4, M.accB, { seg: 16 }); S.ball(x, h + 3.5, z, .4, M.accA, { seg: 8 }); solid(x, z, 3, 3, h + 2); K.footprint(x, z, 3.6, 3.6, h); light(x, z, 8, PINK, .7); };
    tower(-38.4, 119.6, 7, M.accA); tower(-38.4, 156.4, 5.4, M.accC); tower(-1.6, 119.6, 5.4, M.accC); const wall = (x, z, w, d) => { S.box(x, 0, z, w, 1.9, d, M.accA); for (let k = 0; k < 9; k++) S.ball(x + (w > d ? -w / 2 + (k + .5) * w / 9 : 0), 2, z + (d > w ? -d / 2 + (k + .5) * d / 9 : 0), 1.1, k % 2 ? M.accB : M.accC, { sy: .7, seg: 10 }); solid(x, z, w, d, 2.4); K.footprint(x, z, w, d, 2); }; wall(-37.6, 138, 1.4, 31); wall(-20, 120.4, 31, 1.4);
  }

  /* ---------- the sea serpent and its long rail ---------- */
  {
    const n = 44, at = i => { const t = i / (n - 1); const u = Math.max(0, (t - .16) / .84); return [134 + 10 * Math.min(1, u * 5) * Math.sin(u * 2 * PI), 1.75 + (t < .1 ? 0 : 1.15 * Math.sin((t - .1) / .9 * 5 * PI) ** 2) + t * .9, 11.5 + t * 109]; }, pts = Array.from({ length: n }, (_, i) => at(i)); bent(pts, 11, 0);
    pts.forEach((p, i) => { if (!i) return; const q = pts[i - 1], m = i % 4 < 2 ? M.grass : M.court, k = .55 + .5 * Math.min(1, i / 9); S.rod([q[0], q[1] - .25 - k, q[2]], [p[0], p[1] - .25 - k, p[2]], k, m, 10); S.ball(p[0], p[1] - .25 - k, p[2], k * 1.02, m, { seg: 9 }); if (i % 2) for (const a of [-1, 1]) S.tri([p[0] + a * k * .8, p[1] - .5, p[2] - .8], [p[0] + a * k * .8, p[1] - .5, p[2] + .8], [p[0] + a * (k + 1), p[1] + .25, p[2] + .5], [a, .4, 0], M.accA); });
    const e = pts[n - 1]; S.ball(e[0], e[1] - 1.5, e[2] + 1.2, 1.9, M.grass, { sz: 1.5, sy: .8, seg: 16 }); for (const a of [-1.25, 1.25]) { S.ball(e[0] + a, e[1] - .2, e[2] + 1.2, .7, M.trim, { seg: 10 }); S.ball(e[0] + a, e[1], e[2] + 1.8, .38, M.black, { seg: 8 }); } S.rod([e[0], e[1] - 1.9, e[2] + 3.8], [e[0], e[1] - 2.1, e[2] + 6], .16, M.accA, 5);
    ramp(134, 5.4, 5, 4.6, 1.3, 0, 1.6, M.wood, wood); zone(128, -10, 140, 8, M.accC); light(134, 6, 9, AMB, .8); for (let i = 5; i < n; i += 8) light(pts[i][0], pts[i][2], 9, GRN, .7);
    const x = 134; for (const [a, z] of [[118, 26], [150, 52], [117, 74], [149, 104], [120, 110]]) boat(a, z, rr(0, 3), pick(candy), RND() < .5); zone(124, 127, 144, 140, M.accC);
  }

  /* ---------- the big wheel, and the boardwalk ramps ---------- */
  {
    const c = [150, 15, -146], q = Math.SQRT1_2, P = (t, r, o) => [c[0] + Math.cos(t) * r * q + o * q, c[1] + Math.sin(t) * r, c[2] - Math.cos(t) * r * q + o * q], n = 24; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI; for (const o of [-1.1, 1.1]) { S.rod(P(a, 12.4, o), P(b, 12.4, o), .18, M.accA, 5); S.rod(P(a, 9, o), P(b, 9, o), .09, M.accB, 4); if (k % 2) S.rod([c[0] + o * q, c[1], c[2] + o * q], P(a, 12.4, o), .09, M.trim, 4); } if (k % 2) { const p = P(a, 12.4, 0); S.rod(P(a, 12.4, -1.1), P(a, 12.4, 1.1), .1, M.ride, 5); S.box(p[0], p[1] - 2, p[2], 1.8, 1.3, 1.8, candy[(k >> 1) % 3], { rot: PI / 4 }); S.cyl(p[0], p[1] - .7, p[2], 1.3, .1, .5, M.trim, { seg: 8 }); } S.ball(...P(a, 12.4, 1.3), .24, M.lamp, { type: T.glow, seg: 5 }); }
    for (const o of [-2, 2]) for (const s of [-6, 6]) S.rod([c[0] + s * q + o * q, 0, c[2] - s * q + o * q], [c[0] + o * q, c[1], c[2] + o * q], .32, M.trim, 6); S.rod([c[0] - 2 * q, c[1], c[2] - 2 * q], [c[0] + 2 * q, c[1], c[2] + 2 * q], .7, M.accB, 10); solid(c[0], c[2], 11, 4, 5, PI / 4); K.footprint(c[0], c[2], 8, 8, 5); light(c[0] + 4, c[2] + 4, 22, PINK, 1.2);
    for (const [x, z, r] of [[165, -86, 0], [165, -6, 0], [165, 86, 0], [94, 165, -PI / 2], [-52, 165, -PI / 2]]) table(x, z, r, 5, 1.9, 5, 5, 7, { mat: M.wood, type: T.wood, y0: WALK, open: 1, chev: 1 });
    // The back lot, behind the scenes
    rail([112, .85, 150], [128, .85, 150]); deck(140, 150, 12, 1.6, .55 + WALK, M.stone, 0, { ledge: 1 }); ramp(110, 142, 7, 4.6, 1.7, -PI / 2, 1.8, M.skateA, { type: T.slab }); container(146, 142, WALK, M.accC, true); container(152, 156, WALK, M.accA, true); rail([28, .85, 120], [28, .85, 134]);
  }

  /* ---------- stalls, trees and everyday things ---------- */
  const stall = (x, z, m) => { if (!free(x, z, 2.4)) return; S.box(x, 0, z, 3.4, 1.1, 2.6, M.trim, { type: T.stripes }); for (const [a, b] of [[-1.6, -1.2], [1.6, -1.2], [1.6, 1.2], [-1.6, 1.2]]) S.rod([x + a, 1, z + b], [x + a, 2.7, z + b], .07, M.trim, 4); S.box(x, 2.7, z, 4.2, 1.1, 3.4, m, { tw: .5, td: .5 }); S.ball(x, 4, z, .35, M.accB, { seg: 8 }); for (let k = 0; k < 4; k++) S.ball(x - 1.2 + k * .8, 1.35, z + .7, .28, pick(candy), { seg: 7 }); solid(x, z, 3.6, 2.8, 3); K.footprint(x, z, 3.6, 2.8, 2.7); light(x, z + 2, 8, AMB, .9); };
  for (const [x, z] of [[-90, 60], [-74, 58], [-66, 72], [-88, 78], [-96, 142], [-70, 146], [-58, 154], [8, 74], [18, 82], [6, 92], [18, 108], [-30, -28], [-20, -40], [-84, -76], [-100, -70], [20, -68], [58, -128], [100, 98], [98, 112], [-140, -100], [-120, -70], [-150, -60], [-136, -30]]) stall(x, z, pick(candy));
  { const balloons = (x, z) => { if (!free(x, z, 1)) return; S.cyl(x, .1, z, .3, .3, .5, M.metal, { seg: 7 }); for (let k = 0; k < 7; k++) { const a = k * .9, p = [x + Math.cos(a) * .8, 3.2 + (k % 3) * .7, z + Math.sin(a) * .8]; S.rod([x, .5, z], p, .02, M.trim, 3); S.ball(...p, .46, pick([...candy, M.skateA, M.candy]), { sy: 1.2, seg: 9 }); } solid(x, z, .8, .8, 1); }; for (const [x, z] of [[-28, 56], [-54, 62], [26, 88], [22, -52], [-34, -84], [100, 38], [96, 90], [-86, 100], [-98, -40], [-146, 0], [60, 40]]) balloons(x, z); }
  for (const [x, z, a, b] of [[-96, 100, 1, 0], [-70, 90, 1, 0], [-20, 90, 1, 0], [10, 116, -1, 0], [-46, 14, 0, 1], [-104, -20, 1, 0], [-120, -50, 1, 0], [-70, -62, 1, 0], [-86, -112, 0, 1], [18, -112, 0, 1], [66, -124, 0, -1], [108, -126, 0, -1], [138, -80, -1, 0], [138, -40, -1, 0], [108, 42, -1, 0], [108, 92, -1, 0], [160, 60, 1, 0], [160, 20, 1, 0], [100, 146, 0, 1], [-150, 90, 1, 0], [-150, 20, 1, 0], [-60, 140, -1, 0], [-86, 160, 0, -1], [-140, -80, 1, 0]]) lamp(x, z, a, b);
  // Nothing grows or stands where people ride
  const RIDES = [[-172, -160, 100, -118], [-46, -110, 10, -94], [-114, -110, -94, -92], [-24, -20, 40, 50], [34, -121, 136, -19], [44, -16, 104, 36], [98, -16, 114, 14], [28, 40, 104, 88], [22, 86, 92, 164], [16, 142, 40, 162], [-42, 114, 2, 160], [-140, 40, -108, 172], [122, -16, 146, 12], [122, 124, 146, 144], [-54, 24, -20, 68], [96, 134, 160, 162], [138, -162, 164, -130], ...[-84, -76, -68, -60, -52, -44, -36, -28].map(u => { const [x, z] = on(u, -54); return [x - 6, z - 6, x + 6, z + 6]; })], off = (x, z, m = 0) => !RIDES.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m);
  for (const [x0, z0, x1, z1] of LAWNS) for (let n = 0, k = 0; k < 90 && n < (x1 - x0) * (z1 - z0) / 85; k++) { const x = rr(x0 + 1, x1 - 1), z = rr(z0 + 1, z1 - 1); if (!off(x, z) || !free(x, z, 1.8) || K.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4.4)) continue; tree(x, z, rr(.75, 1.2), RND() < .24 ? 1 : RND() < .2 ? 3 : 0); n++; }
  for (let i = 0; i < 300; i++) { const x = rr(-164, 164), z = rr(-164, 164); if (!off(x, z, 1) || !free(x, z, 1)) continue; const k = RND(); if (k < .26) bin(x, z); else if (k < .5) planter(x, z); else if (k < .74) bench(x, z, k * 40); else if (k < .88) umbrella(x, z); else cart(x, z); }
  boat(190, 60, .4, M.accA, 1); boat(196, -70, 2, M.trim, 1); boat(60, 192, 1.2, M.accB, 1); boat(-90, 196, .6, M.accC, 1);
  return { ground: G, solid: S, water: W, trees: K.trees, lights: K.lights, foot: K.foot };
}
