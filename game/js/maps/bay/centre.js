// The middle of the city, as in the look prototype: skatepark, city centre, and the park with its lake.
import { M, T } from '../../geo.js';
import { WALK, prim, solid, heightAt, inWater } from '../../surface.js';
import { LAKE, lakeR, BOWL, bowlY } from './land.js';
import { nearRoute } from '../../routes.js';
import { carGeo, AMB } from '../../kit.js';

const PI = Math.PI;
export const lakePath = Array.from({ length: 120 }, (_, k) => { const t = k / 120 * 6.28319, r = lakeR(t), x = Math.cos(t) * r; return [LAKE.x + Math.cos(t) * (r + 4), LAKE.z + Math.sin(t) * (r + 4 + 9 * Math.exp(-((x / 10) ** 2)))]; });

export function centre(K, B) {
  const { G, S, rr, pick, light, free, tree, ring, strip, block, ramp, deck, edge, rail, building, lamp, bench, umbrella, cart, bin, boat, lakeWater, RND, awn, footprint } = K;
  const lakePts = ring(LAKE.x, LAKE.z, lakeR, 160), bowlPts = ring(BOWL.x, BOWL.z, () => BOWL.R, 48);
  block(-66, -66, -6, -6, M.concrete, T.skate, [bowlPts]); block(6, -66, 66, -6, M.concrete, T.slab); block(-66, 6, 66, 66, M.grass, T.grass, [lakePts]);

  // Lake and park paths
  G.skirt(lakePts, -.62, WALK, M.stone, true); G.ribbon(lakePts, .7, WALK + .02, M.stone, T.pavers, 0, true); lakeWater(LAKE, lakeR);
  G.ribbon(lakePath, 2.8, WALK + .03, M.path, T.dirt, 0, true);
  G.ribbon([[0, 6], [0, 12], [0, 21]], 4.4, WALK + .035, M.path, T.dirt); G.ribbon([[0, 44], [0, 52], [-2, 58], [-8, 61], [-28, 61], [-48, 59.5], [-54, 54.5], [-57, 45]], 3.6, WALK + .035, M.path, T.dirt);
  G.ribbon([[2, 58], [10, 60], [30, 58], [50, 48], [58, 36], [58, 18], [54, 6]], 2.8, WALK + .032, M.path, T.dirt); G.ribbon([[-52, 6], [-56, 10], [-57, 14]], 4, WALK + .035, M.path, T.dirt);
  // Pump track
  for (let i = 0; i < 60; i++) for (const [a, b, m] of [[-3, -1.9, M.grass2], [-1.9, 1.9, M.dirt], [1.9, 3, M.grass2]]) {
    const z0 = 14 + i / 2, z1 = z0 + .5, H = (x, z) => heightAt(-57 + x * .999, Math.min(43.99, Math.max(14.01, z))) + .04, dy = (H(0, z1) - H(0, z0)) * 2, l = Math.hypot(1, dy);
    G.quad([-57 + a, H(a, z0), z0], [-57 + b, H(b, z0), z0], [-57 + b, H(b, z1), z1], [-57 + a, H(a, z1), z1], m, m === M.dirt ? T.dirt : T.grass, 0, 1, 1, [0, 1 / l, -dy / l]);
  }
  // Lake gap
  ramp(0, 41.7, 5, 5.4, 1.85, PI, 1.6, M.wood, { chev: 1 }); ramp(0, 23.8, 5.4, 5.4, 1.4, 0, 1.25, M.wood);
  // Funbox and skatepark
  ramp(-22.5, -16, 5, 5, 1.6, -PI / 2, 1.5, M.skateA, { chev: 1, type: T.slab }); deck(-27.75, -16, 5.5, 5, 1.6 + WALK, M.skateB, T.slab); ramp(-33, -16, 5, 5, 1.6, PI / 2, 1.2, M.skateA, { type: T.slab, noLip: 1 });
  rail([-24, 2.3, -13.7], [-31.5, 2.3, -13.7], () => .9);
  ramp(-59, -26, 18, 3.6, 2, -PI / 2, 2.1, M.concrete, { type: T.slab }); deck(-61.4, -26, 1.2, 18, 2 + WALK, M.skateB, T.slab);
  ramp(-28, -59, 26, 3.6, 2, PI, 2.1, M.concrete, { type: T.slab }); deck(-28, -61.4, 26, 1.2, 2 + WALK, M.skateB, T.slab);
  ramp(-22, -29, 7, 3, 1.1, -PI / 2, 1.6, M.skateA, { type: T.slab }); ramp(-25, -29, 7, 3, 1.1, PI / 2, 1.6, M.skateA, { type: T.slab, noLip: 1 });
  deck(-42, -24, 7, .9, .5 + WALK, M.skateB, 0, { ledge: 1 }); deck(-47, -55, .9, 6, .5 + WALK, M.skateB, 0, { ledge: 1 }); rail([-37, .85, -25.5], [-29, .85, -25.5]);
  // Bowl
  for (let k = 0; k < 48; k++) for (let j = 0; j < 12; j++) {
    const t0 = k / 48 * 6.28319, t1 = (k + 1) / 48 * 6.28319, a = j / 12 * BOWL.R, b = (j + 1) / 12 * BOWL.R, P = (t, r) => [BOWL.x + Math.cos(t) * r, bowlY(r) + WALK, BOWL.z + Math.sin(t) * r], sl = (bowlY(b) - bowlY(a)) / (b - a), l = Math.hypot(1, sl), tm = (t0 + t1) / 2;
    G.quad(P(t0, a), P(t0, b), P(t1, b), P(t1, a), j < 5 ? M.skateA : M.skateB, T.slab, 0, 1, 1, [-sl * Math.cos(tm) / l, 1 / l, -sl * Math.sin(tm) / l]);
  }
  bowlPts.forEach((a, k) => { const b = bowlPts[(k + 1) % 48]; S.rod([a[0], WALK + .02, a[1]], [b[0], WALK + .02, b[1]], .12, M.ride, 5); });

  // City centre
  building(10, -62, 30, -44, 35, { type: T.curtain, wall: M.glass, roof: M.roofLight }); building(35, -62, 62, -45, 24, { wall: M.wallA });
  deck(21, -38.5, 26, 7, 1.2, M.walk, T.pavers, { side: M.stone });
  for (let i = 0; i < 4; i++) S.box(21, 0, -34.7 + i * .5, 18, 1.2 - (i + 1) * .27, .52, M.stone); prim({ x: 21, z: -33.9, w: 18, d: 2.2, y0: WALK, h: 1.05, e: 1, c: -1, s: 0 });
  for (const x of [14.5, 27.5]) rail([x, 1.98, -35.4], [x, .85, -32.4]);
  S.cyl(21, 1.2, -39, 2.4, 2.4, .55, M.stone, { seg: 20 }); S.cyl(21, 1.7, -39, 2.1, 2.1, .08, M.water, { seg: 20 }); S.cyl(21, 1.7, -39, .4, .25, 1.4, M.stone); S.ball(21, 3.2, -39, .45, M.accB); solid(21, -39, 4.4, 4.4, 1.75);
  for (const x of [11.5, 15.5, 26.5, 30.5]) { S.box(x, 1.2, -40.5, 1.8, .55, 1.4, M.trim); S.ball(x, 2, -40.5, .85, M.leafA, { sy: .7, type: T.leaf }); solid(x, -40.5, 1.8, 1.4, 1.8); }
  // Car park
  S.box(50, 0, -25, 24, 4, 30, M.concrete, { type: T.parking, top: M.roofLight, topType: T.slab, bay: 5, seed: 3 }); solid(50, -25, 24, 30, 4); footprint(50, -25, 24, 30, 4);
  for (let i = 0; i < 8; i++) strip(57.1, -39 + i * 3.2, 61.7, -38.88 + i * 3.2, 4.02, M.paint, T.mark);
  const par = (cx, cz, w, d) => { S.box(cx, 4, cz, w, .8, d, M.trim); solid(cx, cz, w, d, 4.8); };
  par(50, -39.85, 24, .3); par(61.85, -25, .3, 30); par(50, -10.15, 24, .3); par(38.15, -36.2, .3, 7.4); par(38.15, -22.3, .3, 6.6); par(38.15, -11.8, .3, 3.4);
  ramp(30, -29, 6, 16, 4 - WALK, PI / 2, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 });
  for (const z of [-32.1, -25.9]) S.rod([22.5, .9, z], [38, 4.9, z], .07, M.ride);
  ramp(40.2, -16, 5, 4, .95, -PI / 2, 1.4, M.wood, { y0: 4, chev: 1 });
  // Bakery, whose roof is the landing
  S.box(20.5, 0, -16, 21, 3.6, 10, M.trim, { type: T.shop, bay: 3.4, seed: 8, top: M.roofLight, topType: T.roof }); solid(20.5, -16, 21, 10, 3.6); footprint(20.5, -16, 21, 10, 3.6);
  for (const z of [-20.85, -11.15]) { S.box(20.5, 3.6, z, 21, .45, .3, M.wallE); solid(20.5, z, 21, .3, 4.05); }
  for (const x of [10.05, 30.95]) S.rod([x, 3.66, -20.5], [x, 3.66, -11.5], .1, M.ride);
  for (let x = 12.5; x < 30; x += 4.4) { S.quad([x - 1.9, 2.75, -9.5], [x + 1.9, 2.75, -9.5], [x + 1.9, 3.35, -11], [x - 1.9, 3.35, -11], M.accA, T.stripes, 1, 3.8, 1); light(x, -8.8, 6.5, AMB, .7); }
  for (const x of [27, 24.5]) S.box(x, 3.6, -19.6, 1.5, .95, 1.3, M.metal);

  for (let k = 0; k < 120; k += 9) { const p = lakePath[k], t = k / 120 * 6.28319; bench(p[0] + Math.cos(t) * 2.4, p[1] + Math.sin(t) * 2.4, Math.atan2(-Math.cos(t), -Math.sin(t))); const q = [p[0] + Math.cos(t + .05) * 2.4, p[1] + Math.sin(t + .05) * 2.4]; if (k % 18 === 0 && free(q[0], q[1], .5)) lamp(q[0], q[1], -Math.cos(t), -Math.sin(t)); }
  for (const x of [14, 19, 24]) umbrella(x, -8.1); cart(-14, 9.6, M.accB); cart(38, 11.5, M.accA); cart(-9.2, -46, M.accC); cart(33, 60.8, M.accB);
  for (let s = -58; s < -44; s += 4) { S.box(s + 2, .1, -9.7, 3.9, 1.1, .16, pick(awn)); solid(s + 2, -9.7, 3.9, .3, 1.2); }
  for (let i = 0, n = 0; i < 1400 && n < 84; i++) { const x = rr(-62, 62), z = rr(11, 63); if (inWater(x, z, 2.2) || !free(x, z, 1.7) || K.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4) || lakePath.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4)) continue; tree(x, z, rr(.85, 1.45), RND() < .16 ? 2 : undefined); n++; }
  for (let i = 0, n = 0; i < 900 && n < 50; i++) { const x = rr(-63, 63), z = rr(10, 64); if (inWater(x, z, 1) || !free(x, z, .6)) continue; tree(x, z, rr(.5, 1), 3); n++; }
  for (const [x, z] of [[-10, -62], [-61, -61], [-61, -12], [-10.2, -55], [-55, -61], [32.5, -54], [64, -62]]) tree(x, z, 1.05, 0);

  { // Bridge over the west side of the lake
    const bx = -27, z0 = 14.5, z1 = 52.5, L = z1 - z0; prim({ x: bx, z: (z0 + z1) / 2, w: 3.6, d: L, y0: WALK, h: 1.5, arch: 1, e: 0, c: 1, s: 0 }); const Y = z => WALK + .05 + 1.5 * Math.sin(PI * (z - z0) / L);
    for (let i = 0; i < 38; i++) { const a = z0 + i, b = a + 1, dy = Y(b) - Y(a), l = Math.hypot(1, dy); S.quad([bx - 1.8, Y(a), a], [bx + 1.8, Y(a), a], [bx + 1.8, Y(b), b], [bx - 1.8, Y(b), b], M.wood, T.wood, 0, 3.6, 1, [0, 1 / l, -dy / l]); for (const q of [-1.8, 1.8]) { S.quad([bx + q, Y(a) - .35, a], [bx + q, Y(b) - .35, b], [bx + q, Y(b), b], [bx + q, Y(a), a], M.wood, 0, 0, 1, 1, [Math.sign(q), 0, 0]); S.rod([bx + q, Y(a) + .95, a], [bx + q, Y(b) + .95, b], .06, M.trim, 4); if (i % 2 === 0) S.rod([bx + q, Y(a), a], [bx + q, Y(a) + .95, a], .05, M.trim, 4); } }
    for (const z of [22, 28, 38, 44]) for (const q of [-1.3, 1.3]) S.cyl(bx + q, -2, z, .16, .16, 2.8, M.trunk, { seg: 6 });
  }
  const isle = ring(24, 33, t => 4 + .5 * Math.sin(3 * t), 28); S.skirt(isle, -.8, .1, M.stone); G.poly(isle, [], .1, M.grass, T.grass); prim({ x: 24, z: 33, w: 7, d: 7, y0: 0, h: .1, e: 0, c: 1, s: 0 }); tree(23.4, 32.4, 1.3, 1); tree(25.6, 34.6, .7, 0); tree(22, 35, .8, 3);
  S.box(12.5, -.35, 47.6, 2.2, .5, 7, M.wood, { type: T.wood }); prim({ x: 12.5, z: 47.6, w: 2.2, d: 7, y0: 0, h: .15, e: 0, c: 1, s: 0 });
  boat(15, 42, .6, M.accA, 1); boat(33, 25, 2.1, M.trim, 1); boat(14.6, 47.5, .1, M.accB); boat(10.4, 44.6, .2, M.accC); boat(-16, 30, 1.2, M.accB, 1); boat(-37, 38, .5, M.trim, 1);
  for (const [x, z, m] of [[59.4, -37.4, M.carA], [59.4, -31, M.carB], [59.4, -24.5, M.taxi], [59.4, -18.2, M.carC]]) { carGeo(S, m, x, 4, z, -PI / 2); solid(x, z, 4.2, 1.9, 5.3); }
  for (const x of [9, 13]) { S.box(x, .1, -23.5, 1.3, .6, 1.3, M.trim); S.ball(x, 1.1, -23.5, .8, M.leafA, { type: T.leaf }); solid(x, -23.5, 1.3, 1.3, 1.3); }
}
