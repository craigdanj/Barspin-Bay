// The city: 36 blocks on an island. Tall buildings are set back from the far sides of their block so they never hide a street.
import { M, T } from '../../geo.js';
import { RX as R, WALK, HALF, hasV, hasH, prim, solid, heightAt, inWater, boxDist, dish } from '../../surface.js';
import { EDGE, LONG, longR, BASIN } from './land.js';
import { nearRoute, ROUTES } from '../../routes.js';
import { makeKit, carGeo, AMB, COOL } from '../../kit.js';
import { centre } from './centre.js';

const PI = Math.PI;
export function buildCity() {
  const K = makeKit(20), { G, S, W, rr, pick, light, free, tree, rect, ring, strip, block, land, ramp, deck, edge, rail, table, building, house, lamp, pit, bench, umbrella, cart, planter, bin, container, boat, lakeWater, RND } = K;
  const B = (i, j, i2 = i, j2 = j) => ({ x0: R[i] + HALF, z0: R[j] + HALF, x1: R[i2 + 1] - HALF, z1: R[j2 + 1] - HALF });
  const lay = (b, m, t, holes) => block(b.x0, b.z0, b.x1, b.z1, m, t, holes);
  const coping = (cx, cz, w, d, r) => { const p = rect(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, r); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) S.rod([a[0], WALK + .02, a[1]], [b[0], WALK + .02, b[1]], .11, M.ride, 5); }); };

  centre(K, B);

  /* ---------- downtown ---------- */
  const towerBlock = (i, j, h, o = {}) => {
    const { x0, z0 } = B(i, j); lay(B(i, j), M.walk, T.pavers);
    building(x0 + 30, z0 + 30, x0 + 54, z0 + 54, h, o); building(x0 + 6, z0 + 36, x0 + 22, z0 + 54, rr(6.4, 8)); building(x0 + 36, z0 + 6, x0 + 54, z0 + 22, rr(6.4, 8));
    deck(x0 + 15, z0 + 15, 9, 9, .5 + WALK, M.stone, T.pavers, { ledge: 1 }); S.cyl(x0 + 15, .6, z0 + 15, 1.1, .5, 3.4, M.stone, { seg: 6 }); S.ball(x0 + 15, 4.7, z0 + 15, 1.2, M.accB, { sy: 1.2 }); solid(x0 + 15, z0 + 15, 2, 2, 5);
    for (const [a, b] of [[26, 9], [9, 26], [27, 27]]) planter(x0 + a, z0 + b, 2.8, 1.3);
    rail([x0 + 24, .85, z0 + 12], [x0 + 33, .85, z0 + 12]); bench(x0 + 21, z0 + 21, PI / 4);
  };
  towerBlock(0, 0, 46, { type: T.curtain, wall: M.glass, roof: M.roofLight }); towerBlock(0, 1, 33, { wall: M.wallA });
  { // Meridian car park: two open levels and a drop
    lay(B(1, 0), M.concrete, T.slab);
    const lvl = (x0, z0, x1, z1, y, h) => { const w = x1 - x0, d = z1 - z0; S.box((x0 + x1) / 2, y, (z0 + z1) / 2, w, h, d, M.concrete, { type: T.parking, bay: 5, top: M.roofLight, topType: T.slab, seed: 3 }); solid((x0 + x1) / 2, (z0 + z1) / 2, w, d, y + h); K.footprint((x0 + x1) / 2, (z0 + z1) / 2, w, d, h); };
    lvl(-126, -206, -84, -168, 0, 4); lvl(-104, -206, -84, -186, 4, 3.6);
    ramp(-122, -160, 6, 16, 4 - WALK, PI, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 });
    ramp(-111, -196, 6, 14, 3.6, PI / 2, 1, M.concrete, { type: T.slab, noLip: 1, y0: 4, chev: 1 });
    ramp(-94, -188, 5, 4, .8, 0, 1.4, M.wood, { y0: 7.6, chev: 1 }); ramp(-98, -170, 5, 4, .9, 0, 1.4, M.wood, { y0: 4, chev: 1 });
    building(-110, -162, -88, -152, 3.4, { open: 1, bare: 1 });
    const wall = (cx, cz, w, d, y) => { S.box(cx, y, cz, w, .8, d, M.trim); solid(cx, cz, w, d, y + .8); };
    wall(-105, -205.85, 42, .3, 4); wall(-125.85, -190, .3, 32, 4); wall(-84.15, -187, .3, 38, 4); wall(-114, -168.15, 9, .3, 4); wall(-88, -168.15, 8, .3, 4); wall(-94, -205.85, 20, .3, 7.6); wall(-84.15, -196, .3, 20, 7.6);
    for (const [x, z, m] of [[-88, -181, M.carA], [-88, -177.6, M.carB], [-88, -174.2, M.carC]]) { carGeo(S, m, x, 4, z, -PI / 2); solid(x, z, 4.2, 1.9, 5.3); }
    for (const s of [-119, -125]) S.rod([s, WALK + .8, -152], [s, 4.8, -168], .07, M.ride);
    planter(-134, -170, 1.3, 6); planter(-134, -186, 1.3, 6); tree(-132, -200, 1); tree(-86, -156, 1);
  }
  { // Civic plaza: a sunken dish with rails, in front of the town hall
    lay(B(1, 1), M.walk, T.pavers, [rect(-126, -126, -98, -98)]);
    land(-126, -126, -98, -98, .7, (x, z) => WALK + dish(-boxDist(x, z, -112, -112, 26, 26, 9), 5, 1.4), (x, z) => boxDist(x, z, -112, -112, 26, 26, 9) > -.2 ? [M.walk, T.pavers] : boxDist(x, z, -112, -112, 26, 26, 9) > -6 ? [M.stone, T.slab] : [M.skateB, T.slab]);
    coping(-112, -112, 26, 26, 9);
    deck(-112, -112, 5, 5, .5, M.stone, T.pavers, { y0: -1.28, ledge: 1 }); S.cyl(-112, -.8, -112, .9, .4, 3.6, M.stone, { seg: 6 }); S.ball(-112, 3.6, -112, 1, M.accA); solid(-112, -112, 1.6, 1.6, 3);
    for (const x of [-116.5, -107.5]) rail([x, .85, -126.2], [x, -.6, -118.6], heightAt); rail([-126.2, .85, -108], [-118.6, -.6, -108], heightAt);
    building(-95, -132, -82, -96, 11, { wall: M.wallC, roof: M.roofDark }); S.box(-88.5, 11, -101, 6, 11, 6, M.wallC, { type: T.windows, bay: 2.5, floor: 3.2 }); S.box(-88.5, 22, -101, 6.6, 3.4, 6.6, M.accC, { tw: .4, td: .4 }); S.cyl(-88.5, 18.4, -97.9, 1.6, 1.6, .2, M.trim);
    building(-134, -92, -104, -82, 5.6); for (const z of [-132, -124, -116, -108, -100]) tree(-131.5, z, .95);
  }

  /* ---------- old town ---------- */
  const oldBlock = (i, j) => {
    const { x0, z0 } = B(i, j); lay(B(i, j), M.walk, T.pavers); const c = [[5, 19], [25, 38], [43.5, 55]];
    c.forEach((a, m) => c.forEach((b, n) => { if (m === 1 && n === 1) return; building(x0 + a[0], z0 + b[0], x0 + a[1], z0 + b[1], m === 2 && n === 2 ? rr(12, 15) : rr(4.4, 5.8) + (m + n) * .9, { shop: m !== 1 || n !== 1 }); }));
    cart(x0 + 29, z0 + 29); planter(x0 + 35, z0 + 34); tree(x0 + 28, z0 + 35, .8, 0); bin(x0 + 22, z0 + 12); bin(x0 + 40.5, z0 + 47);
    for (const [a, b] of [[22, 20], [40.7, 24], [22, 41]]) light(x0 + a, z0 + b, 8, AMB, .7);
  };
  oldBlock(2, 0); oldBlock(3, 0);
  { // Roofline: up a ramp, then roof to roof over the alleys
    lay(B(2, 1), M.walk, T.pavers);
    building(-61, -134, -40, -118, 4, { open: 1, bare: 1, wall: M.wallA }); building(-61, -112, -40, -97, 3.4, { open: 1, bare: 1 }); building(-61, -92, -40, -82, 2.9, { open: 1, bare: 1 });
    ramp(-32, -126, 6, 16, 4 - WALK, -PI / 2, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 }); for (const z of [-129.1, -122.9]) S.rod([-24, .9, z], [-40, 4.8, z], .07, M.ride);
    ramp(-50, -120, 5, 4, .9, 0, 1.4, M.wood, { y0: 4, chev: 1 }); ramp(-50, -98.6, 5, 3.2, .6, 0, 1.4, M.wood, { y0: 3.4 });
    for (const [x, z, h, d] of [[-60.6, -126, 4, 16], [-60.6, -104.5, 3.4, 15], [-60.6, -87, 2.9, 10], [-40.4, -104.5, 3.4, 15], [-40.4, -87, 2.9, 10]]) { S.box(x, h, z, .3, .5, d, M.trim); solid(x, z, .3, d, h + .5); }
    for (const [z, h] of [[-118.05, 4], [-112, 3.4], [-97, 3.4], [-92, 2.9], [-82, 2.9]]) S.rod([-60, h + .05, z], [-41, h + .05, z], .1, M.ride);
    building(-34, -115, -10, -100, 6.4); building(-34, -95, -22, -82, 7.4); building(-18, -95, -10, -82, 11); tree(-14, -130, 1); planter(-20, -119, 6, 1.3);
  }
  { // Market square
    lay(B(3, 1), M.walk, T.pavers);
    for (const [x, z] of [[14, -128], [28, -128], [14, -118], [28, -118], [14, -92], [28, -92]]) cart(x, z);
    building(48, -134, 62, -104, 7, { wall: M.wallC }); building(52, -98, 62, -82, 9.5); S.box(44, 0, -94, 6, 17, 6, M.wallB, { type: T.windows, bay: 2.5, floor: 3.2 }); S.box(44, 17, -94, 6.8, .5, 6.8, M.trim); S.box(44, 17.5, -94, 6.6, 4, 6.6, M.tile, { tw: .3, td: .3 }); S.cyl(44, 13, -90.95, 1.5, 1.5, .15, M.trim); S.cyl(47.05, 13, -94, .01, .01, .01, M.trim); solid(44, -94, 6, 6, 17); K.footprint(44, -94, 6, 6, 17); light(44, -88, 10, AMB, .9);
    ramp(21, -112.5, 4.4, 4.6, 1.35, 0, 1.5, M.wood, { chev: 1 }); for (const z of [-107.4, -104.6, -101.8]) { S.box(21, .1, z, 5, .55, 1.7, M.wood, { type: T.wood }); S.box(20, .65, z, 1.6, .3, 1.2, M.accB); S.box(22, .65, z, 1.6, .3, 1.2, M.accA); solid(21, z, 5, 1.7, .95); } ramp(21, -97.6, 4.4, 4.6, 1.2, PI, 1.2, M.wood, { noLip: 1 });
    deck(37, -118, 7, 7, .5 + WALK, M.stone, T.pavers, { ledge: 1 }); S.cyl(37, .6, -118, 2, 2, .5, M.stone, { seg: 18 }); S.cyl(37, 1.05, -118, 1.7, 1.7, .08, M.water, { seg: 18 }); S.cyl(37, 1, -118, .3, .2, 1.4, M.stone); solid(37, -118, 4, 4, 1.4);
    for (const [x, z] of [[36, -106], [40, -104], [36, -84], [42, -85]]) umbrella(x, z); for (const z of [-124, -112, -100, -88]) tree(10.5, z, .85);
    rail([32, .85, -101], [32, .85, -91]);
  }

  /* ---------- docks ---------- */
  const boxes = [M.accA, M.accB, M.accC, M.carB, M.carA];
  { // Container yard
    lay(B(4, 0), M.concrete, T.slab);
    for (const z of [-203, -192, -181, -170, -159]) for (const x of [87, 94, 101, 114, 121, 128]) { if (RND() < .16) continue; const n = z < -190 || x < 100 ? 1 : RND() < .45 ? 2 : 1; for (let k = 0; k < n; k++) container(x, z, WALK + k * 2.6, pick(boxes), true); if (RND() < .6) container(x, z + 2.6, WALK, pick(boxes), true); }
    lamp(107.5, -186, 0, 1); lamp(107.5, -164, 0, 1);
  }
  { // Warehouses with a roof to roof gap
    lay(B(5, 0), M.concrete, T.slab);
    const shed = (x0, z0, x1, z1, h, m) => { const w = x1 - x0, d = z1 - z0; S.box((x0 + x1) / 2, 0, (z0 + z1) / 2, w, h, d, m, { type: T.corr, top: M.roofLight, topType: T.roof }); solid((x0 + x1) / 2, (z0 + z1) / 2, w, d, h); K.footprint((x0 + x1) / 2, (z0 + z1) / 2, w, d, h); for (let x = x0 + 4; x < x1 - 2; x += 7) { S.box(x, 0, z1 + .06, 3.6, 3, .12, M.trim); light(x, z1 + 2, 6, COOL, .7); } };
    shed(172, -176, 205, -158, 4.6, M.wallD); shed(158, -205, 205, -184, 4, M.wallA);
    ramp(163, -166, 6, 18, 4.6 - WALK, PI / 2, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 }); ramp(190, -174, 5, 4, .9, PI, 1.4, M.wood, { y0: 4.6, chev: 1 });
    for (const [z, h, a, b] of [[-176, 4.6, 173, 204], [-184, 4, 159, 204]]) S.rod([a, h + .05, z], [b, h + .05, z], .1, M.ride);
    container(161, -178.5, WALK, M.accB, true); container(156.4, -154.8, WALK, M.accC, true); for (const [x, z] of [[200, -180], [180, -154.5]]) bin(x, z);
  }
  { // Container line: up, over the gap, down
    lay(B(4, 1), M.concrete, T.slab);
    for (const x of [106.7, 109.3]) for (const [z, m] of [[-96.2, M.accA], [-102.4, M.accC], [-114.7, M.accB], [-120.9, M.carB]]) container(x, z, WALK, x < 108 ? m : pick(boxes));
    solid(108, -99.3, 5.1, 12.3, WALK + 2.6); solid(108, -117.8, 5.1, 12.3, WALK + 2.6); // no crack between the boxes
    ramp(108, -87.6, 5, 11, 2.6, PI, 1, M.metal, { chev: 1, noLip: 1 }); ramp(108, -103.7, 4.6, 3.6, .75, PI, 1.4, M.wood, { y0: WALK + 2.6 }); ramp(108, -128, 5, 8, 2.6, 0, 1, M.metal, { noLip: 1 });
    for (const z of [-105.45, -111.6]) S.rod([105.6, 2.75, z], [110.4, 2.75, z], .1, M.ride);
    building(83, -134, 97, -112, 6.4, { wall: M.wallD }); for (const z of [-100, -90]) container(90, z, WALK, pick(boxes), true); rail([118, .85, -128], [118, .85, -118]); deck(126, -92, 10, 1.2, .5 + WALK, M.concrete, T.slab, { ledge: 1 });
    for (const [x, z] of [[130, -130], [124, -126], [132, -84]]) { S.box(x, .1, z, 1.6, 1, 1.6, M.wood, { type: T.wood }); solid(x, z, 1.6, 1.6, 1.1); }
  }
  { // Harbour basin and the barge
    const b = BASIN, hole = rect(b.x0, b.z0, b.x1, b.z1); lay(B(5, 1), M.concrete, T.slab, [hole]);
    G.skirt(hole, -.62, WALK, M.stone, true); W.quad([b.x0, -.42, b.z1], [b.x1, -.42, b.z1], [b.x1, -.42, b.z0], [b.x0, -.42, b.z0], M.water, T.water, 0, .6, 1, [0, 1, 0]);
    S.box(181, -1, -112, 21, 1.35, 12.6, M.accC, { top: M.wood, topType: T.wood }); solid(181, -112, 20.6, 12.2, .35); K.footprint(181, -112, 21, 12, 1);
    ramp(157, -112, 5, 5, 1.45, PI / 2, 1.6, M.wood, { chev: 1 }); ramp(188.6, -112, 5, 4.6, 1.4, PI / 2, 1.6, M.wood, { y0: .35, chev: 1 });
    boat(168, -124, .4, M.accA, 1); boat(196, -98, 1.4, M.trim, 1); boat(176, -97, 1.7, M.accB); boat(186, -128, 1.5, M.accA);
    const cx = 178; for (const x of [cx - 7, cx + 7]) for (const z of [-89, -84]) { S.box(x, 0, z, .7, 13, .7, M.accB); solid(x, z, .9, .9, 13); } S.box(cx, 13, -86.5, 16, 1.2, 6.4, M.accB); S.box(cx, 14.2, -95, 2.4, 1.2, 30, M.accB); S.box(cx, 11.4, -103, 2.2, 1, 2.2, M.black); S.rod([cx, 11.4, -103], [cx, 6, -103], .05, M.black, 4); S.box(cx, 4.4, -103, 5.6, 1.9, 2.2, M.accA, { type: T.corr }); light(cx, -92, 12, COOL, 1);
    for (let x = 163; x < 201; x += 6) S.cyl(x, .1, -90.6, .22, .3, .6, M.black, { seg: 8 });
  }

  /* ---------- estate and school ---------- */
  { // Estate: a raised walkway between slab blocks
    lay(B(0, 2), M.grass, T.grass);
    building(-176, -31, -156, -12, 22, { shop: false, wall: M.wallC }); building(-205, -27, -187, -13, 8.4, { shop: false, wall: M.wallD }); building(-174, -62, -156, -50, 7, { shop: false, wall: M.wallB });
    deck(-181, -41, 26, 5, 3, M.concrete, T.slab, { side: M.concrete, sideType: T.parking, bay: 5, ledge: 1 }); ramp(-200, -41, 5, 12, 3 - WALK, PI / 2, 1, M.concrete, { type: T.slab, chev: 1, noLip: 1 }); ramp(-162, -41, 5, 12, 3 - WALK, -PI / 2, 1, M.concrete, { type: T.slab, noLip: 1 });
    G.ribbon([[-206, -41], [-154, -41]], 7, WALK + .03, M.path, T.dirt); G.ribbon([[-181, -62], [-181, -12]], 3, WALK + .03, M.path, T.dirt);
    deck(-198, -56, 9, 1.2, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([-190, .85, -52], [-180, .85, -52]); for (const [x, z] of [[-203, -50], [-192, -58], [-184, -20], [-183, -34], [-204, -34], [-178, -56]]) tree(x, z, rr(.9, 1.2));
  }
  { // School yard: a stair set, a handrail and a ball court
    lay(B(0, 3), M.concrete, T.slab);
    building(-172, 36, -156, 60, 7.4, { shop: false, wall: M.wallA }); building(-205, 50, -176, 60, 6.8, { shop: false, wall: M.wallA });
    strip(-204, 14, -180, 42, WALK + .015, M.court, T.mark); for (const [a, b, c, d] of [[-204, 14, -180, 14.15], [-204, 41.85, -180, 42], [-204, 14, -203.85, 42], [-180.15, 14, -180, 42], [-204, 27.9, -180, 28.05]]) strip(a, b, c, d, WALK + .03, M.paint, T.mark); G.ribbon(ring(-192, 28, () => 3.2, 30), .15, WALK + .03, M.paint, T.mark, 0, true);
    for (const [z, q] of [[15, 1], [41, -1]]) { S.cyl(-192, 0, z, .1, .1, 4, M.black, { seg: 6 }); S.box(-192, 3.3, z + q * .5, 1.9, 1.2, .1, M.trim); S.cyl(-192, 3.3, z + q, .28, .28, .06, M.accA, { seg: 10 }); solid(-192, z, .4, .4, 4); }
    deck(-163, 20, 14, 18, 1.4, M.walk, T.pavers, { side: M.stone }); for (let i = 0; i < 5; i++) S.box(-170.3 - i * .5, 0, 20, .52, 1.4 - (i + 1) * .24, 9, M.stone); prim({ x: -171.4, z: 20, w: 9, d: 2.8, y0: WALK, h: 1.26, e: 1, c: 0, s: 1 });
    ramp(-159, 32.5, 5, 7, 1.4 - WALK, PI, 1, M.concrete, { type: T.slab, noLip: 1 }); rail([-169.6, 2.2, 20], [-173.6, .85, 20]); edge([-170, 1.45, 11.1], [-156, 1.45, 11.1]);
    planter(-160, 14, 4, 1.3); for (const z of [47, 55]) bench(-174, z, -PI / 2); for (const [x, z] of [[-177, 13], [-177, 46], [-206, 46]]) tree(x, z, .9);
  }

  /* ---------- the ditch: two storm drains with banked sides ---------- */
  for (const [j, cz] of [[2, -36], [3, 36]]) {
    lay(B(1, j), M.concrete, T.slab, [rect(-126, cz - 23, -90, cz + 23)]); const d = (x, z) => -boxDist(x, z, -108, cz, 34, 44, 6);
    land(-126, cz - 23, -90, cz + 23, .75, (x, z) => WALK + dish(d(x, z), 7, 2.6), (x, z) => d(x, z) < .3 ? [M.concrete, T.slab] : d(x, z) > 7 ? Math.abs(x + 108) < 2 ? [M.skateB, T.slab] : [M.skateA, T.slab] : [M.concrete, T.slab]);
    coping(-108, cz, 34, 44, 6); const y = WALK - 2.6;
    if (j === 2) { deck(-115, cz, 1.2, 14, .55, M.stone, 0, { y0: y, ledge: 1 }); rail([-101.5, y + .75, cz - 7], [-101.5, y + .75, cz + 7]); }
    else { table(-115, cz, PI, 4, 1.1, 4, 3, 4, { y0: y, mat: M.skateA, type: T.slab }); deck(-101.5, cz, 1.2, 12, .55, M.stone, 0, { y0: y, ledge: 1 }); }
    for (const z of [cz - 18, cz - 6, cz + 6, cz + 18]) { tree(-131.5, z, rr(.8, 1.1)); if (z !== cz - 6) S.box(-85, .1, z, 1.1, 1, 6, pick(K.awn)), solid(-85, z, 1.1, 6, 1.1); }
    for (const z of [cz - 14, cz + 14]) { lamp(-128, z, 1, 0); lamp(-88, z + 6, -1, 0); }
  }

  /* ---------- building site ---------- */
  {
    lay(B(4, 2, 5, 2), M.dirt, T.dirt, [rect(83, -45, 132, -11)]);
    const hump = (x, z, a, b, r, h) => h * Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / (r * r))), fade = (x, z) => Math.min(1, Math.max(0, -boxDist(x, z, 107.5, -28, 49, 34, 1) / 4));
    const site = land(83, -45, 132, -11, .8, (x, z) => WALK + fade(x, z) * (hump(x, z, 94, -34, 6, 2.6) + hump(x, z, 107, -22, 6.5, 2.4) + hump(x, z, 121, -34, 6, 2.7) + hump(x, z, 94, -18, 4, 1.4) + hump(x, z, 108, -37, 4, 1.5) + hump(x, z, 124, -18, 4.5, 1.8)), (x, z, h) => h > 1.75 ? [M.sand, T.dirt] : [M.dirt, T.dirt]);
    for (const [x, z] of [[94, -34], [107, -22], [121, -34], [94, -18], [108, -37], [124, -18]]) { // sand caps: a smooth edge at one height round each mound
      const N = 36, RINGS = 7, c = G.vert([x, site.at(x, z) + .05, z], [0, 1, 0], M.sand, 0, 0, 0, T.dirt), v = Array.from({ length: N }, (_, i) => { const a = i / N * PI * 2, dx = Math.cos(a), dz = Math.sin(a); let r = .3; while (r < 7 && site.at(x + dx * r, z + dz * r) > 1.3) r += .05; return Array.from({ length: RINGS }, (_, k) => { const q = r * (k + 1) / RINGS, X = x + dx * q, Z = z + dz * q, e = .4, gx = (site.at(X + e, Z) - site.at(X - e, Z)) / (2 * e), gz = (site.at(X, Z + e) - site.at(X, Z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); return G.vert([X, site.at(X, Z) + .05, Z], [-gx / l, 1 / l, -gz / l], M.sand, 0, 0, 0, T.dirt); }); });
      for (let i = 0; i < N; i++) { const a = v[i], b = v[(i + 1) % N]; G.ix.push(c, b[0], a[0]); for (let k = 0; k < RINGS - 1; k++) G.ix.push(a[k], b[k], a[k + 1], b[k], b[k + 1], a[k + 1]); }
    }
    // Dirt line along the back fence
    for (const [x, f] of [[92, 3], [111, 4], [131, 5], [152, 6]]) table(x, -54, PI / 2, 4.4, 1.25, 4, f, 5, { y0: WALK, chev: x === 92 });
    // Half-built floors
    const floor = (x0, z0, x1, z1, h) => { deck((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, M.concrete, T.slab, { side: M.concrete, sideType: T.parking, bay: 5 }); }; floor(154, -46, 180, -22, 3.2); floor(188.5, -44, 205, -22, 2.7);
    ramp(146.5, -26, 6, 15, 3.2 - WALK, PI / 2, 1, M.wood, { chev: 1, noLip: 1 }); ramp(178, -37, 5, 4, .9, PI / 2, 1.4, M.wood, { y0: 3.2, chev: 1 }); ramp(196, -17.5, 5, 9, 2.7 - WALK, PI, 1, M.wood, { noLip: 1 });
    for (const [x, z] of [[158, -43], [166, -43], [174, -43], [158, -33]]) { S.box(x, 3.2, z, .7, 3.4, .7, M.concrete); solid(x, z, .7, .7, 6.6); for (const q of [-.2, .2]) S.rod([x + q, 6.6, z], [x + q, 7.4, z], .04, M.accA, 4); }
    for (const [z, a] of [[-30.6, 3.95], [-22.2, 3.95]]) rail([164, a, z], [177, a, z]);
    S.box(137, 0, -17, 1.6, 27, 1.6, M.accB); S.box(143, 27, -17, 34, 1.2, 1.2, M.accB); S.box(129, 25.6, -17, 3, 1.8, 2, M.black); S.box(137, 24.4, -15.6, 1.6, 2, 1.4, M.glass); S.rod([155, 27, -17], [155, 12, -17], .05, M.black, 4); S.box(155, 11, -17, 4, .4, .6, M.accA); solid(137, -17, 2, 2, 27);
    for (const [x, z] of [[186, -56], [193, -56]]) { S.rod([x, 1.1, z - 2.7], [x, 1.1, z + 2.7], 1, M.stone, 14); solid(x, z, 1.8, 5.4, 1.6); edge([x, 2.15, z - 2.7], [x, 2.15, z + 2.7]); }
    for (let x = 84; x < 204; x += 5) if (Math.abs(x - 144) > 6 && nearRoute(x, -10.5) > 3) { S.box(x, .1, -10.4, 4.8, 1.2, .16, pick([M.accB, M.accB, M.trim])); if (x > 134) solid(x, -10.4, 4.8, .3, 1.3); }
    container(172, -14.5, WALK, M.accC, true); light(172, -11.5, 8, COOL, .9); for (const [x, z] of [[134, -48], [184, -48], [148, -12]]) lamp(x, z, 0, 1);
  }

  /* ---------- houses ---------- */
  const suburb = (i, j, o = {}) => {
    const { x0, z0 } = B(i, j); lay(B(i, j), M.grass, T.grass, o.holes);
    for (const a of [12, 30, 48]) { house(x0 + a, z0 + 48, rr(10, 12), rr(9, 10.5), pick([3.2, 6, 6]), RND() < .5); house(x0 + a, z0 + (o.tight ? 10.5 : 12.5), rr(10, 11.5), o.tight ? 8 : rr(9, 10.5), pick([3.2, 3.2, 6]), RND() < .5); strip(x0 + a - 7.6, z0 + 53, x0 + a - 5.2, z0 + 56, WALK + .02, M.walk, T.slab); }
    for (let n = 0, k = 0; k < 60 && n < 7; k++) { const x = x0 + rr(6, 54), z = z0 + rr(18, 42); if (o.keep?.(x, z) || !free(x, z, 1)) continue; tree(x, z, rr(.8, 1.25), RND() < .3 ? 3 : undefined); n++; }
  };
  { // Two drained swimming pools
    const p1 = (x, z) => -Math.min(boxDist(x, z, 98, 36, 15, 11, 5), 99), p2 = (x, z) => -boxDist(x, z, 118, 36, 13, 13, 6.4);
    suburb(4, 3, { tight: 1, holes: [rect(88, 27, 128, 45)], keep: (x, z) => x > 86 && x < 130 && z > 25 && z < 47 });
    land(88, 27, 128, 45, .5, (x, z) => WALK + dish(p1(x, z), 3.4, 1.7) + dish(p2(x, z), 3.8, 2), (x, z) => { const s = Math.max(p1(x, z), p2(x, z)); return s < -1.6 ? [M.grass, T.grass] : s < .1 ? [M.walk, T.pavers] : s < 3.4 ? [M.skateB, T.slab] : [M.court, T.slab]; });
    // Smooth rings cover the stepped edges of the terrain grid: round each deck, and round the painted floor
    const oval = (x, z, w, d, r) => { const o = []; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 10; i++) { const t = (a + i / 10) * PI / 2; o.push([x + sx * (w / 2 - r) + Math.cos(t) * r, z + sz * (d / 2 - r) + Math.sin(t) * r]); } return o; };
    for (const [x, w, d, r, b, D] of [[98, 15, 11, 5, 3.4, 1.7], [118, 13, 13, 6.4, 3.8, 2]]) { G.ribbon(oval(x, 36, w + 3.2, d + 3.2, r + 1.6), 1, WALK + .025, M.stone, T.mark, 0, true); G.ribbon(oval(x, 36, w - 2 * b + .3, d - 2 * b + .3, Math.max(1.2, r - b)), .9, WALK - D + .05, M.trim, T.mark, 0, true); }
    coping(98, 36, 15, 11, 5); coping(118, 36, 13, 13, 6.4); umbrella(108.4, 28.5); for (const [x, z] of [[96, 28.6], [100, 28.6]]) S.box(x, .25, z, .8, .2, 2, M.trim); light(98, 36, 13, COOL, .7); light(118, 36, 13, COOL, .7);
  }
  suburb(5, 3); suburb(2, 5); { const b = B(5, 3); G.ribbon([[b.x0 + 4, b.z0 + 30], [b.x0 + 30, b.z0 + 28], [b.x1 - 4, b.z0 + 30]], 3, WALK + .03, M.path, T.dirt); table(b.x0 + 30, b.z0 + 29, PI / 2, 3.6, .9, 3.6, 2.5, 4, { y0: WALK }); }
  { // Corner shops and the diner
    lay(B(3, 5), M.walk, T.pavers); building(10, 184, 30, 204, 6.6); building(35, 188, 62, 204, 8.2); building(10, 154, 24, 176, 4.6, { wall: M.wallE });
    deck(44, 166, 16, 9, .3, M.concrete, T.slab, { y0: 3.9 }); for (const x of [38, 50]) for (const z of [163, 169]) S.cyl(x, 0, z, .2, .2, 4, M.metal, { seg: 6 });
    ramp(31.5, 166, 4.6, 9.4, 4.05, PI / 2, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 }); for (const z of [163.6, 168.4]) { S.box(44, .1, z, 1.2, 1.6, .7, M.accA); } edge([36, 4.24, 161.6], [52, 4.24, 161.6]); light(44, 166, 13, COOL, 1); light(44, 172, 11, COOL, .8);
    umbrella(29, 158); umbrella(29, 176); cart(55, 178); rail([56, .85, 158], [56, .85, 172]);
  }

  // A smooth path laid over a terrain grid, seven points across so it bends with the ground
  const trail = (t, pts, half, mat, lift, closed) => {
    const n = pts.length, at = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], row = i => {
      const p = at(i), a = at(i - 1), b = at(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, sx = -(b.z - a.z) / l, sz = (b.x - a.x) / l, e = .3;
      return Array.from({ length: 7 }, (_, k) => { const u = (k / 3 - 1) * half, x = p.x + sx * u, z = p.z + sz * u, dx = (t.at(x + e, z) - t.at(x - e, z)) / (2 * e), dz = (t.at(x, z + e) - t.at(x, z - e)) / (2 * e), q = Math.hypot(dx, 1, dz); return G.vert([x, t.at(x, z) + lift, z], [-dx / q, 1 / q, -dz / q], mat, 0, 0, 0, T.dirt); });
    };
    let last = row(0); for (let i = 1; i < n + (closed ? 1 : 0); i++) { const r = row(i); for (let k = 0; k < 6; k++) G.ix.push(last[k], r[k], last[k + 1], last[k + 1], r[k], r[k + 1]); last = r; }
  };

  /* ---------- Kite Hill ---------- */
  {
    const H = { x: -146, z: 146 }, top = (x, z) => { const t = Math.min(1, Math.max(0, 1 - (Math.hypot(x - H.x, z - H.z) - 7) / 52)); return WALK + 10 * t * t * (3 - 2 * t); }; lay(B(0, 4, 1, 5), null);
    const ped = Array.from({ length: 280 }, (_, k) => { const t = k / 279, a = PI * .35 + t * PI * 2.9, r = 58 - t * 50; return [H.x + Math.cos(a) * r, H.z + Math.sin(a) * r]; }), path = (x, z) => ped.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 6);
    const hill = land(-206, 82, -82, 206, 1.25, top, () => [M.grass, T.grass]); trail(hill, ped.map(([x, z]) => ({ x, z })), 1.5, M.path, .06);
    trail(hill, ROUTES.hill.filter(p => p.x > -205 && p.x < -83 && p.z > 83 && p.z < 205), 1.8, M.dirt, .08);
    for (const [x, z, r, h, d] of [[-129, 143.9, 1.84, 1.2, 4.4], [-108.6, 137.5, 1.84, 1.3, 4.4]]) ramp(x, z, 5, d, h, r, 1.5, M.wood, { y0: heightAt(x, z) - .1, chev: 1, sink: 1.2, drape: 1 });
    for (const [x, z, a] of [[-160, 128, 3.7], [-134, 168, .6], [-168, 160, 5.2], [-120, 160, .9]]) table(x, z, a, 4, 1, 4, 2.4, 4.6, { y0: heightAt(x, z) - .1 });
    S.cyl(-152, 9.9, 141, 2.8, 2.8, .3, M.stone, { seg: 8 }); for (let k = 0; k < 6; k++) S.cyl(-152 + Math.cos(k * 1.047) * 2.4, 10.2, 141 + Math.sin(k * 1.047) * 2.4, .1, .1, 2.6, M.trim, { seg: 5 }); S.cyl(-152, 12.8, 141, 3.3, .2, 1.5, M.accA, { seg: 8 }); prim({ x: -152, z: 141, w: 4.4, d: 4.4, y0: 0, h: 12.8, e: 0, c: 1, s: 0 }); light(-152, 141, 9, AMB, 1);
    for (let n = 0, k = 0; k < 900 && n < 74; k++) { const x = rr(-203, -85), z = rr(85, 203); if (nearRoute(x, z) < 4.5 || path(x, z) || Math.hypot(x - H.x, z - H.z) < 11 || Math.hypot(x + 160, z - 128) < 9 || Math.hypot(x + 134, z - 168) < 9 || Math.hypot(x + 168, z - 160) < 9 || Math.hypot(x + 120, z - 160) < 9 || K.trees.some(t => Math.hypot(t.x - x, t.z - z) < 5)) continue; tree(x, z, rr(.8, 1.4), RND() < .3 ? 2 : RND() < .3 ? 3 : undefined); n++; }
    ped.forEach((p, k) => { if (k % 40 === 18 && nearRoute(p[0], p[1]) > 4) lamp(p[0] + 2, p[1] + 1, -1, 0); });
  }

  /* ---------- dirt track ---------- */
  {
    lay(B(2, 4, 3, 4), null);
    const berm = (x, z, cx, cz, q) => { const r = Math.hypot(x - cx, z - cz), side = Math.min(1, Math.max(0, (x - cx) * q / 5 + .3)); return side * (r < 5 ? 0 : r < 9.4 ? 1.5 * Math.pow((r - 5) / 4.4, 1.7) : Math.max(0, 1.5 * (1 - (r - 9.4) / 2))); };
    const roll = (x, z) => x > 2 && x < 34 ? .36 * (1 - Math.cos((x - 2) / 32 * PI * 12)) * Math.min(1, Math.max(0, 3 - Math.abs(z - 90))) : 0;
    const ground = land(-62, 82, 62, 134, .8, (x, z) => WALK + Math.max(berm(x, z, 50, 96, 1), berm(x, z, 50, 120, 1), berm(x, z, -44, 108, -1)) + roll(x, z), (x, z) => nearRoute(x, z) < (x > 1 && x < 35 && z < 94 ? 2.8 : 1.9) ? [M.dirt, T.dirt] : [M.grass, T.grass], .006);
    trail(ground, ROUTES.track, 2.7, M.dirt, .04, true);
    table(8, 102, -PI / 2, 5, 1.2, 4.4, 4, 5.4, { y0: WALK }); table(-16, 114, PI / 2, 5, 1.1, 4.2, 3, 5, { y0: WALK }); table(17, 114, PI / 2, 5, 1.3, 4.4, 5, 5.6, { y0: WALK }); table(22, 126, -PI / 2, 5, 1.2, 4.4, 4, 5.4, { y0: WALK }); table(-14, 126, -PI / 2, 5, 1.4, 4.6, 6, 6, { y0: WALK });
    for (const z of [86.2, 93.8]) { S.cyl(-36, 0, z, .2, .2, 5, M.black, { seg: 6 }); solid(-36, z, .5, .5, 5); } S.box(-36, 4.4, 90, .4, 1.3, 7.8, M.ride); strip(-37.4, 87, -36.4, 93, WALK + .03, M.paint, T.mark);
    for (let k = 0; k < 3; k++) S.box(-14 + k * .1, 0, 85.4 - k * 1, 26, .5 + k * .55, 1, M.wood, { type: T.wood }); solid(-14, 84.4, 26, 3, 1.6); for (const x of [-30, -10, 10, 30, 46]) for (const z of [96, 108, 120]) if (nearRoute(x, z) > 4) { S.cyl(x, .1, z, .5, .5, .5, M.black, { seg: 10 }); S.cyl(x, .6, z, .5, .5, .3, M.trim, { seg: 10 }); solid(x, z, 1, 1, .9); }
    for (const x of [-40, 0, 40]) lamp(x, 131.5, 0, -1); for (const x of [-20, 20]) lamp(x, 108, 0, 1);
  }

  /* ---------- Long Lake ---------- */
  {
    const pts = ring(LONG.x, LONG.z, longR, 200); lay(B(4, 4, 5, 5), M.grass, T.grass, [pts]);
    G.skirt(pts, -.62, WALK, M.stone, true); G.ribbon(pts, .7, WALK + .02, M.stone, T.pavers, 0, true); lakeWater(LONG, longR, 200);
    const walk = ring(LONG.x, LONG.z, t => longR(t) + 6, 160); G.ribbon(walk, 3, WALK + .03, M.path, T.dirt, 0, true);
    for (let k = 14; k < 46; k++) { const a = pts[k], b = pts[k + 1], A = [LONG.x + (a[0] - LONG.x) * 1.12, LONG.z + (a[1] - LONG.z) * 1.12], C = [LONG.x + (b[0] - LONG.x) * 1.12, LONG.z + (b[1] - LONG.z) * 1.12]; G.quad([a[0], WALK + .025, a[1]], [b[0], WALK + .025, b[1]], [C[0], WALK + .025, C[1]], [A[0], WALK + .025, A[1]], M.sand, T.dirt, 0, 1, 1, [0, 1, 0]); }
    // Three islands to hop across
    ramp(105.4, 148, 5, 5, 1.4, PI / 2, 1.6, M.wood, { chev: 1 });
    for (const [x, d, h] of [[122, 4.6, 1.3], [145, 4.6, 1.3], [168, 5.4, 1.95]]) { const isle = ring(x, 148, t => 7.4 / Math.pow(Math.abs(Math.cos(t)) ** 5 + Math.abs(Math.sin(t)) ** 5, .2), 40); S.skirt(isle, -.8, WALK, M.stone); G.poly(isle, [], WALK, M.grass, T.grass); prim({ x, z: 148, w: 14.4, d: 14.4, y0: 0, h: WALK, e: 0, c: 1, s: 0 }); ramp(x + 7 - d / 2, 148, 5, d, h, PI / 2, 1.6, M.wood); tree(x - 3, 153, .9, 0); tree(x + 2, 142.6, .8, 2); tree(x - 5, 142.5, .8, 3); G.ribbon([[x - 7, 148], [x + 5, 148]], 3, WALK + .03, M.path, T.dirt); }
    deck(141, 177, 3.2, 21, .62, M.wood, T.wood, { y0: -.36, ledge: 1 }); boat(136, 174, .1, M.accB); boat(146, 170, .3, M.accC); boat(120, 170, 1, M.trim, 1); boat(170, 128, 2, M.accA, 1); boat(156, 122, .7, M.trim, 1);
    house(196, 92, 11, 9, 3.2, true, { wall: M.accA, tile: M.roofDark }); house(92, 198, 10, 9, 3.2, false, { wall: M.wallC }); for (const [x, z] of [[182, 186], [188, 180], [176, 191]]) umbrella(x, z);
    walk.forEach((p, k) => { const t = k / 160 * 6.28319; if (k % 13 === 0 && nearRoute(p[0], p[1]) > 4) { bench(p[0] + Math.cos(t) * 2.6, p[1] + Math.sin(t) * 2.6, Math.atan2(-Math.cos(t), -Math.sin(t))); lamp(p[0] + Math.cos(t + .06) * 2.6, p[1] + Math.sin(t + .06) * 2.6, -Math.cos(t), -Math.sin(t)); } });
    table(196, 128, 0, 4, 1.1, 4, 3, 5, { y0: WALK }); rail([92, .85, 176], [92, .85, 188]);
    for (let n = 0, k = 0; k < 1200 && n < 80; k++) { const x = rr(84, 204), z = rr(84, 204); if (inWater(x, z, 2.4) || !free(x, z, 1.4) || walk.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.6) || K.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4.5) || (x > LONG.x && z > LONG.z && inWater(x, z, 9))) continue; tree(x, z, rr(.85, 1.4), RND() < .2 ? 2 : RND() < .2 ? 3 : undefined); n++; }
  }

  /* ---------- streets, promenade and sea ---------- */
  const mark = (vert, c, from, to) => {
    const q = (a0, b0, a1, b1, y, m) => vert ? strip(c + b0, a0, c + b1, a1, y, m, T.mark) : strip(a0, c + b0, a1, c + b1, y, m, T.mark);
    q(from, -5.8, to, -4.2, .015, M.lane); q(from, 4.2, to, 5.8, .015, M.lane); for (let s = from + 1; s < to - 2; s += 5) q(s, -.09, s + 2.6, .09, .02, M.paint);
    for (const e of [from - 3.4, to + .6]) for (let k = -5.4; k < 5.2; k += 1.25) q(e, k, e + 2.8, k + .62, .02, M.paint); q(from - .1, .3, from + .25, 4.1, .02, M.paint); q(to - .25, -4.1, to + .1, -.3, .02, M.paint);
  };
  const clear = (x, z) => nearRoute(x, z) > 2 && Math.abs(heightAt(x, z) - WALK) < .05;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) for (const v of [true, false]) {
    if (!(v ? hasV(i, j) : hasH(i, j))) continue; const c = R[i], a = R[j], b = R[j + 1];
    if (v) strip(c - 8, a - 6, c + 8, b + 6, 0, M.road, T.asphalt); else strip(a - 6, c - 8, b + 6, c + 8, 0, M.road, T.asphalt);
    mark(v, c, a + 10, b - 10); const at = (s, o) => v ? [c + o, s] : [s, c + o];
    for (let s = a + 18; s <= b - 13; s += 19) { const p = at(s, -7), q = at(s + 9, 7); if (clear(...p)) lamp(p[0], p[1], v ? 1 : 0, v ? 0 : 1); if (clear(...q)) lamp(q[0], q[1], v ? -1 : 0, v ? 0 : -1); }
    for (let s = a + 27; s <= b - 13; s += 19) for (const o of [-7.3, 7.3]) { const p = at(s + (o > 0 ? -8 : 0), o); if (clear(...p) && !inWater(p[0], p[1], 1)) pit(...p); }
    const h = at(rr(a + 12, b - 12), rr(-3, 3)); G.poly(ring(h[0], h[1], () => .42, 12), [], .018, M.metal, T.mark);
  }
  G.poly(rect(-EDGE, -EDGE, EDGE, EDGE), [rect(-222, -222, 222, 222, 5)], WALK, M.walk, T.pavers); G.skirt(rect(-222, -222, 222, 222, 5), 0, WALK, M.curb, true);
  { const e = EDGE, o = rect(-e, -e, e, e); S.skirt(o, -4, WALK, M.stone); G.ribbon(o, .9, WALK + .02, M.stone, T.mark, 0, true);
    for (const s of [-1, 1]) for (let a = -210; a < 205; a += 23) { for (const v of [0, 1]) { const x = v ? s * 233 : a, z = v ? a : s * 233; if (Math.abs(a % 46) < 23 && s > 0) v ? rail([233.6, .85, a], [233.6, .85, a + 13]) : rail([a, .85, 233.6], [a + 13, .85, 233.6]); else if (nearRoute(x, z) > 4) tree(x, z, rr(.8, 1.1), 0); const l = v ? [s * 229, a + 16] : [a + 16, s * 229]; if (nearRoute(...l) > 3) lamp(l[0], l[1], v ? s : 0, v ? 0 : s); const bx = v ? s * 231 : a + 8, bz = v ? a + 8 : s * 231; bench(bx, bz, v ? s * PI / 2 : s > 0 ? 0 : PI); } }
    const far = e + 150, y = -.42; for (let a = -far; a < far; a += 77.2) for (const [p, q, r0, r1] of [[e, e + 3, 1, .75], [e + 3, e + 16, .75, .3], [e + 16, far, .3, 0]]) for (const s of [-1, 1]) for (const v of [0, 1]) { const lim = v ? q : p, a0 = Math.max(a, -lim), a1 = Math.min(a + 77.2, lim); if (a1 <= a0) continue; const P = (d, t) => v ? [t, y, s * d] : [s * d, y, t], A = P(p, a0), C = P(q, a0), D = P(q, a1), E = P(p, a1); W.tri(A, C, D, [0, 1, 0], M.water, T.water, 0, [r0, 0], [r1, 0], [r1, 0]); W.tri(A, D, E, [0, 1, 0], M.water, T.water, 0, [r0, 0], [r1, 0], [r0, 0]); }
    for (const [x0, z0, x1, z1] of [[-2200, -2200, 2200, -far], [-2200, far, 2200, 2200], [-2200, -far, -far, far], [far, -far, 2200, far]]) W.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], M.water, T.water, 0, 0, 0, [0, 1, 0]);
    boat(250, 60, .3, M.trim, 1); boat(254, -40, 2, M.accA, 1); boat(40, 252, 1.2, M.accB, 1); boat(-90, 255, .5, M.trim, 1); boat(251, 160, 1, M.accC, 1); boat(246, -160, .1, M.accB); }
  // Small things on the pavements
  for (let i = 0; i < 420; i++) { const x = rr(-220, 220), z = rr(-220, 220); if (!free(x, z, 1)) continue; const k = RND(); if (k < .4) bin(x, z); else if (k < .62) S.cyl(x, .12, z, .24, .03, .6, M.ride, { seg: 7 }); else if (k < .8) planter(x, z); else bench(x, z, k * 40); }
  return { ground: G, solid: S, water: W, trees: K.trees, lights: K.lights, foot: K.foot };
}
