// Builds Tailwhip Town. Tall buildings stand on the far sides of their blocks, so they never hide a riding line.
import { M, T } from '../../geo.js';
import { inside } from '../../shape.js';
import { WALK, prim, solid, heightAt, inWater, boxDist, dish } from '../../surface.js';
import { EDGE, CLIFF, CANAL, BRIDGES, POND, pondR, PIT, COOLING, BARGES, QUARRY, quarryY, hillY } from './land.js';
import { nearRoute, ROUTES } from '../../routes.js';
import { makeKit, AMB, COOL, RED } from '../../kit.js';
import { parts, streets } from '../../streets.js';

const PI = Math.PI;
export function buildCity() {
  const K = makeKit(41), { G, S, W, rr, pick, light, free, tree, rect, ring, strip, land, ramp, deck, edge, rail, table, boost, vent, loopTrack, building, house, lamp, bench, umbrella, cart, planter, bin, container, boat, lakeWater, RND } = K, { B, lay, coping, trail } = parts(K);
  const lip = (x0, z0, x1, z1, y) => S.rod([x0, y + .05, z0], [x1, y + .05, z1], .1, M.ride);
  const roof = (x0, z0, x1, z1, h, o) => building(x0, z0, x1, z1, h, { open: 1, bare: 1, ...o });
  const chimney = (x, z, h, r = 1.8) => { S.cyl(x, 0, z, r * 1.25, r * .8, h, M.wallA, { seg: 14, type: T.corr }); for (const k of [.72, .86, .97]) S.cyl(x, h * k, z, r * 1.02, r * .98, h * .05, M.trim, { seg: 14 }); S.cyl(x, h, z, r * .7, r * .7, .1, M.black, { seg: 12 }); solid(x, z, r * 2.2, r * 2.2, h); K.footprint(x, z, r * 2, r * 2, h); light(x, z, 9, RED, .5); };
  const wood = { chev: 1 };

  // Still water in one even colour, unlike a lake, which deepens towards the middle
  const pool = (x0, z0, x1, z1, u = .84) => { const a = [x0, -.42, z1], b = [x1, -.42, z1], c = [x1, -.42, z0], d = [x0, -.42, z0], n = [0, 1, 0], q = [u, 0]; W.tri(a, b, c, n, M.water, T.water, 0, q, q, q); W.tri(a, c, d, n, M.water, T.water, 0, q, q, q); };

  /* ---------- the foundry: mega ramp and its tower ---------- */
  {
    const c = COOLING, hole = rect(c.x0, c.z0, c.x1, c.z1); lay(B(2, 0, 2, 1), M.concrete, T.slab, [hole]);
    G.skirt(hole, -.62, WALK, M.stone, true); pool(c.x0, c.z0, c.x1, c.z1); G.ribbon(hole, 1.2, WALK + .02, M.accB, T.stripes, 0, true);
    // Way up: one long ramp, then a deck round to the top of the drop
    ramp(70, -120, 8, 60, 12 - WALK, PI, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 }); for (const x of [66, 74]) S.rod([x, .9, -90], [x, 12.8, -150], .08, M.ride);
    const top = (x0, z0, x1, z1, o = {}) => { S.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 12, z1 - z0, M.wallA, { type: T.windows, bay: 2.5, floor: 4, top: M.concrete, topType: T.slab, seed: 9 }); solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 12); K.footprint((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 12); };
    top(62, -178, 78, -150); top(12, -178, 62, -164);
    for (const [a, b, d, e] of [[12, -177.8, 78, -177.8], [77.8, -178, 77.8, -150], [12.2, -178, 12.2, -164], [28, -164.2, 62, -164.2]]) { const w = Math.abs(d - a) || .3, l = Math.abs(e - b) || .3; S.box((a + d) / 2, 12, (b + e) / 2, w, .8, l, M.accB, { type: T.stripes }); solid((a + d) / 2, (b + e) / 2, w, l, 12.8); }
    ramp(20, -155, 13, 18, 12 - WALK, PI, 1.35, M.skateA, { type: T.slab, noLip: 1 }); boost(20, -137, 0, 19, 6); ramp(20, -124, 8, 8, 3.6, 0, 1.7, M.wood, wood); ramp(20, -84, 11, 18, 3.8, PI, 1.1, M.wood, { noLip: 1 });
    for (const q of [-1, 1]) { S.rod([20 + q * 6.6, 12.8, -164], [20 + q * 6.6, .9, -146], .1, M.ride); S.cyl(20 + q * 7.4, 0, -120, .25, .25, 9, M.black, { seg: 6 }); } S.box(20, 8, -120, 15.4, 1.4, .3, M.ride); solid(12.6, -120, .5, .5, 9); solid(27.4, -120, .5, .5, 9);
    // Casting halls, chimneys and the blast furnace
    building(36, -148, 60, -132, 9, { shop: false, wall: M.wallD, roof: M.roofDark }); roof(40, -112, 56, -76, 5, { shop: false, wall: M.wallA }); ramp(48, -74, 6, 4, 1.4, 0, 1.6, M.wood, { y0: 5 });
    vent(48, -119, 15, 8); lip(40, -76, 56, -76, 5); ramp(48, -56, 7, 8, 2, PI, 1.1, M.wood, { noLip: 1 });
    chimney(0, -192, 40, 2.4); chimney(12, -194, 34, 2); chimney(24, -192, 46, 2.6); S.cyl(48, 0, -191, 7, 5, 18, M.wallE, { seg: 18, type: T.corr }); S.cyl(48, 18, -191, 5, 2, 6, M.roofDark, { seg: 18 }); S.rod([48, 22, -191], [68, 4, -194], 1, M.metal, 10); solid(48, -191, 13, 13, 24); K.footprint(48, -191, 13, 13, 24); building(62, -202, 82, -186, 7, { shop: false, wall: M.wallE });
    building(-12, -186, 4, -150, 8.5, { shop: false, wall: M.wallA }); for (const z of [-140, -60]) lamp(80, z, -1, 0); lamp(6, -90, 1, 0); lamp(34, -66, -1, 0); lamp(-8, -110, 1, 0);
    rail([-9, .85, -96], [-9, .85, -80]); deck(-6, -40, 14, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([28, .85, -36], [42, .85, -36]); table(70, -34, -PI / 2, 5, 1.6, 5, 4, 6, { mat: M.wood, type: T.wood, y0: WALK });
    for (const [x, z, m] of [[82, -100, M.accC], [82, -108, M.accA], [82, -80, M.accB]]) container(x, z, WALK, m); for (const [x, z] of [[-8, -70], [36, -52], [80, -40]]) { for (let k = 0; k < 3; k++) S.rod([x - 2 + k * 2, .7, z - 2], [x - 2 + k * 2, .7, z + 2], .7, M.metal, 10); solid(x, z, 6, 4, 1.3); }
  }

  /* ---------- the canal, its bridges and barges ---------- */
  {
    const [z0, z1] = CANAL, cuts = [[CLIFF, BRIDGES[0] - 8], [BRIDGES[0] + 8, BRIDGES[1] - 8], [BRIDGES[1] + 8, BRIDGES[2] - 8], [BRIDGES[2] + 8, BRIDGES[3] - 8], [BRIDGES[3] + 8, EDGE]];
    for (const [a, b] of cuts) { pool(a, z0, b, z1); for (const [z, n] of [[z0, 1], [z1, -1]]) { S.quad([a, -.7, z], [b, -.7, z], [b, WALK, z], [a, WALK, z], M.stone, 0, 0, 1, 1, [0, 0, n]); G.ribbon([[a, z], [b, z]], .9, WALK + .02, M.stone, T.mark); } for (const [x, n] of [[a, 1], [b, -1]]) if (x > CLIFF && x < EDGE) S.quad([x, -.7, z0], [x, -.7, z1], [x, .1, z1], [x, .1, z0], M.stone, 0, 0, 1, 1, [n, 0, 0]); }
    // The quays, in pieces beside the water
    for (const [i, i2] of [[0, 0], [1, 2], [3, 3]]) { const b = B(i, 2, i2, 2); for (const [a, c] of [[b.z0, z0], [z1, b.z1]]) { G.poly(rect(b.x0, a, b.x1, c, 2), [], WALK, M.walk, T.pavers); G.skirt(rect(b.x0, a, b.x1, c, 2), 0, WALK, M.curb); } }
    for (const x of BRIDGES) for (const q of [-1, 1]) { G.poly(rect(q < 0 ? x - 8 : x + 6, z0, q < 0 ? x - 6 : x + 8, z1), [], WALK, M.walk, T.pavers); G.skirt(rect(q < 0 ? x - 8 : x + 6, z0 - 1, q < 0 ? x - 6 : x + 8, z1 + 1), 0, WALK, M.curb); for (let z = z0 + 2; z < z1; z += 6) if (Math.abs(z - 24) > 4 || x < 0) S.box(x + q * 7.7, WALK, z, .3, .9, .3, M.metal); if (x < 0) { S.box(x + q * 7.7, 1, 24, .16, .14, 27, M.ride); solid(x + q * 7.7, 24, .3, 27, 1.1); } }
    // Canal leap
    boost(20, -4, 0, 18.5, 6); ramp(20, 4, 8, 8, 3, 0, 1.7, M.wood, wood); ramp(20, 47, 11, 14, 2.4, PI, 1.1, M.wood, { noLip: 1 });
    // Broken bridge
    ramp(-20, -1, 9, 12, 3 - WALK, 0, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 }); deck(-20, 11.5, 9, 13, 3, M.concrete, T.asphalt, { side: M.concrete, sideType: T.parking, bay: 4 }); ramp(-20, 15.7, 5, 4.6, 1.3, 0, 1.6, M.wood, { y0: 3 }); deck(-20, 38, 9, 16, 3, M.concrete, T.asphalt, { side: M.concrete, sideType: T.parking, bay: 4 }); ramp(-20, 52, 9, 12, 3 - WALK, PI, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 });
    for (const z of [18, 30]) { S.rod([-24.4, 3.05, z], [-15.6, 3.05, z], .1, M.ride); for (const x of [-23, -20.5, -17]) S.rod([x, 2.7, z], [x + rr(-.5, .5), 2.5, z + (z < 24 ? 1 : -1) * rr(.8, 1.8)], .07, M.metal, 4); }
    for (const q of [-4.3, 4.3]) { rail([-20 + q, 3.75, 5.5], [-20 + q, 3.75, 12]); rail([-20 + q, 3.75, 34], [-20 + q, 3.75, 45.5]); }
    // Barges
    for (const [x, z, w, d] of BARGES) { S.box(x, -1, z, w, 1.35, d, x < 0 ? M.accC : pick([M.accA, M.accB, M.accC]), { top: M.wood, topType: T.wood }); solid(x, z, w - .2, d - .2, .35); K.footprint(x, z, w, d, 1); }
    ramp(-68, 41, 6, 6, 1.6, PI, 1.6, M.wood, wood); ramp(-68, 17.2, 5.4, 4.4, 1.4, PI, 1.6, M.wood, { y0: .35 }); for (const x of [121.4, 154.4]) ramp(x, 24, 5, 4.6, 1.4, PI / 2, 1.6, M.wood, { y0: .35 }); ramp(107, 24, 5, 4.6, 1.2, -PI / 2, 1.6, M.wood, { y0: .35 });
    boat(-160, 20, 1.5, M.accA); boat(-90, 32, 1.6, M.trim, 1); boat(50, 28, 1.4, M.accC, 1); boat(-180, 30, 1.7, M.accB);
    // Quayside
    building(40, 46, 84, 57, 6.8, { wall: M.wallE }); building(-108, 46, -90, 57, 7.4); building(-54, 47, -34, 57, 6); building(100, 46, 140, 57, 8, { shop: false, wall: M.wallA }); building(150, 47, 190, 57, 6, { shop: false, wall: M.wallD }); building(-200, 47, -172, 57, 7); building(-160, -8, -132, 0, 5, { shop: false, wall: M.wallB });
    for (const [x, z] of [[130, -3], [138, -3], [170, -4], [120, 5]]) container(x, z, WALK, pick([M.accA, M.accB, M.accC, M.carB]), true); for (const x of [-100, -40, 60, 110, 190, -190, -140]) { lamp(x, 7.8, 0, -1); lamp(x + 7, 40.4, 0, 1); }
    rail([-52, .85, 2], [-38, .85, 2]); deck(66, 1, 12, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([-96, .85, 42.5], [-82, .85, 42.5]); for (let x = -196; x < 200; x += 9) if (free(x, 8.6, .4)) S.cyl(x, .1, 8.8, .22, .3, .6, M.black, { seg: 8 });
    for (const [x, z] of [[-104, 2], [-90, 4], [-34, 4], [0, 52], [74, 5], [196, 52], [-150, 53], [-126, 42]]) if (free(x, z, 1)) tree(x, z, rr(.8, 1.1));
    { const x = 162; for (const a of [x - 8, x + 8]) for (const z of [-6, 3]) { S.box(a, 0, z, .8, 15, .8, M.accB); solid(a, z, 1, 1, 15); } S.box(x, 15, -1.5, 18, 1.4, 10.4, M.accB); S.box(x, 16.4, 8, 2.6, 1.3, 34, M.accB); S.rod([x, 16, 20], [x, 7, 20], .06, M.black, 4); S.box(x, 5, 20, 6, 2.2, 2.4, M.accA, { type: T.corr }); light(x, 6, 13, COOL, 1); }
  }

  /* ---------- the rooftops ---------- */
  {
    lay(B(1, 1), M.walk, T.pavers);
    ramp(-68, -38.5, 7, 29, 8 - WALK, PI, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 }); for (const x of [-71.6, -64.4]) S.rod([x, .9, -24], [x, 8.8, -53], .08, M.ride);
    roof(-76, -64, -60, -53, 8, { wall: M.wallA }); ramp(-68, -62, 6, 4, 1.1, PI, 1.6, M.wood, { y0: 8, chev: 1 }); roof(-76, -84, -60, -72, 9, { wall: M.wallC }); ramp(-68, -82, 6, 4, 1, PI, 1.6, M.wood, { y0: 9 }); roof(-76, -104, -60, -92, 7, { wall: M.wallE });
    for (const [z, h] of [[-64, 8], [-72, 9], [-84, 9], [-92, 7], [-104, 7]]) lip(-75, z, -61, z, h); for (const [z, h, d] of [[-58.5, 8, 11], [-78, 9, 12], [-98, 7, 12]]) for (const x of [-75.8, -60.2]) { S.box(x, h, z, .35, .6, d, M.trim); solid(x, z, .35, d, h + .6); }
    building(-108, -104, -84, -82, 26, { wall: M.wallD, roof: M.roofLight }); building(-108, -74, -86, -50, 17, { wall: M.wallA }); building(-108, -42, -84, -28, 9); building(-52, -104, -30, -90, 6.4); building(-50, -80, -30, -62, 6); building(-52, -50, -30, -30, 5.8);
    for (const z of [-86, -56, -26]) lamp(-56, z, 1, 0); for (const z of [-68, -88]) light(-68, z, 10, COOL, .8); cart(-40, -85); planter(-80, -46, 1.3, 4); bin(-57, -70);
  }

  /* ---------- downtown: vents, the skywire and the street canyon ---------- */
  {
    lay(B(1, 0), M.walk, T.pavers);
    vent(-50, -172, 19, 8); roof(-60, -201, -40, -182, 10, { wall: M.wallC }); for (const [x, z, w, d] of [[-50, -200.8, 20, .4], [-40.2, -191.5, .4, 19]]) { S.box(x, 10, z, w, .8, d, M.trim); solid(x, z, w, d, 10.8); }
    roof(-109, -201, -91, -182, 8, { wall: M.wallD, type: T.curtain }); rail([-56.5, 10.75, -191.5], [-95, 8.72, -191.5], (x) => x > -60 ? 10 : x < -91 ? 8 : 6.4); lip(-60, -200, -60, -183, 10); lip(-91, -200, -91, -183, 8); lip(-109, -200, -109, -183, 8);
    ramp(-106.8, -191.5, 6, 4.4, 1.4, -PI / 2, 1.6, M.wood, { y0: 8, chev: 1 });
    // A second vent for the lower roof, and steps back to the street
    vent(-100, -166, 17, 7.5); building(-108, -158, -96, -122, 7, { wall: M.wallB }); building(-34, -200, -28, -160, 12, { wall: M.wallA }); building(-84, -200, -68, -186, 5.4, { wall: M.wallE });
    deck(-64, -158, 14, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([-88, .85, -140], [-88, .85, -126]); ramp(-38, -124, 5, 4.6, 1.3, PI, 1.6, M.wood, wood); deck(-80, -168, 8, 8, .5 + WALK, M.stone, T.pavers, { ledge: 1 }); S.cyl(-80, .6, -168, .7, .3, 5, M.stone, { seg: 6 }); S.ball(-80, 6, -168, 1.1, M.accB); solid(-80, -168, 1.5, 1.5, 6);
    for (const [x, z] of [[-92, -124], [-82, -122], [-32, -150], [-104, -174]]) if (free(x, z, 1)) tree(x, z, rr(.8, 1)); for (const z of [-128, -150]) lamp(-91, z, 1, 0); lamp(-30, -140, -1, 0); umbrella(-84, -146); umbrella(-80, -150);
  }
  {
    lay(B(0, 0), M.walk, T.pavers);
    roof(-146, -201, -123, -182, 6, { wall: M.wallA }); ramp(-155, -191.5, 7, 18, 6 - WALK, PI / 2, 1, M.concrete, { type: T.slab, noLip: 1, chev: 1 }); lip(-123, -200, -123, -183, 6);
    building(-200, -202, -178, -178, 54, { type: T.curtain, wall: M.glass, roof: M.roofLight }); building(-202, -166, -180, -146, 34, { wall: M.wallC }); building(-202, -138, -182, -120, 20, { type: T.curtain, wall: M.glass }); building(-150, -136, -126, -120, 6.4, { wall: M.wallB });
    S.box(-160, 0, -160, 12, 9, 12, M.glass, { type: T.curtain, bay: 1.7, tw: 1, td: 1 }); solid(-160, -160, 9, 9, 8); K.footprint(-160, -160, 12, 12, 9); deck(-140, -160, 14, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 }); deck(-140, -152, 14, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([-170, .85, -140], [-158, .85, -140]); table(-136, -168, -PI / 2, 5, 1.5, 5, 4, 6, { mat: M.wood, type: T.wood, y0: WALK });
    for (const [x, z] of [[-172, -172], [-172, -150], [-150, -146], [-130, -146], [-176, -126], [-160, -126]]) if (free(x, z, 1)) tree(x, z, rr(.85, 1.1)); for (const x of [-170, -132]) lamp(x, -143, 0, 1);
  }

  /* ---------- the dirt stadium ---------- */
  {
    lay(B(0, 1), null);
    const berm = (x, z, cx, cz, q) => { const r = Math.hypot(x - cx, z - cz), k = Math.min(1, Math.max(0, (x - cx) * q / 5 + .3)); return k * (r < 8 ? 0 : r < 12.6 ? 2 * Math.pow((r - 8) / 4.6, 1.7) : Math.max(0, 2 * (1 - (r - 12.6) / 2.2))); };
    const ground = land(-202, -106, -122, -22, .9, (x, z) => WALK + Math.max(berm(x, z, -139, -87, 1), berm(x, z, -181, -69, -1), berm(x, z, -139, -51, 1)), () => [M.grass, T.grass], .006);
    trail(ground, ROUTES.stadium, 2.9, M.dirt, .05, true);
    const big = (x, z, d, h, gap) => table(x, z, d * PI / 2, 6, h, 6, gap, 7, { y0: WALK, open: 1, chev: 1 }); big(-162, -96, 1, 2.4, 9); big(-160, -78, -1, 2.6, 10); big(-161, -60, 1, 2.4, 9); big(-162, -42, -1, 3, 12);
    for (const [x, z, w] of [[-162, -102.5, 40], [-160, -26, 44]]) { for (let k = 0; k < 4; k++) S.box(x, 0, z + (z < -60 ? -.8 * k : .8 * k), w, .5 + k * .55, .8, M.wood, { type: T.wood }); solid(x, z + (z < -60 ? -1.2 : 1.2), w, 3.2, 2); }
    for (const x of [-200, -124]) for (const z of [-104, -24]) { S.cyl(x, 0, z, .3, .2, 13, M.metal, { seg: 8 }); S.box(x, 12.6, z, 3, 1.4, .4, M.lamp, { type: T.glow }); solid(x, z, .8, .8, 13); light(x + (x < -160 ? 14 : -14), z + (z < -60 ? 14 : -14), 24, COOL, .9); } light(-162, -64, 26, COOL, .8);
    for (const [x, z] of [[-184, -87], [-139, -69], [-184, -51]]) { S.cyl(x, .1, z, .5, .5, .5, M.black, { seg: 10 }); S.cyl(x, .6, z, .5, .5, .3, M.trim, { seg: 10 }); solid(x, z, 1, 1, .9); }
  }

  /* ---------- the hill ---------- */
  {
    lay(B(0, 3), null); const wall = 2.6, H = (x, z) => { const e = Math.min(1, Math.max(0, Math.min(x + 202, z - 70, 202 - z) / wall)); return WALK + (hillY(x + 202) - WALK) * e; }, ground = land(-202, 70, -122, 202, 1, H, (x, z) => x < -199.5 || z < 72.5 || z > 199.5 ? [M.stone, T.tiles] : Math.abs(z - 104) < 4 || Math.abs(z - 156) < 4 || Math.abs(z - 190) < 5 ? [M.road, T.asphalt] : [M.grass, T.grass]);
    const at = (x, z) => ground.at(x, z);
    for (const z of [104, 156, 190]) for (const [u, h] of [[12, 1], [48, 1]]) if (z !== 190 || u < 40) ramp(-202 + u - 1.9, z, 5, 3.8, h, PI / 2, 1.6, M.wood, { y0: at(-202 + u - 2, z), chev: 1 });
    for (const z of [100.2, 107.8, 152.2, 159.8]) for (let u = 13; u < 76; u += 1) if (at(-202 + u, z) > .3) S.box(-202 + u + .5, at(-202 + u + 1, z) - .3, z, 1.05, .55, .3, M.curb);
    for (const u of [26, 44, 61]) { for (const z of [104, 156]) for (let k = -3.6; k < 3.6; k += 1.2) G.quad([-202 + u - 1, at(-202 + u, z) + .03, z + k + .6], [-202 + u + 1, at(-202 + u, z) + .03, z + k + .6], [-202 + u + 1, at(-202 + u, z) + .03, z + k], [-202 + u - 1, at(-202 + u, z) + .03, z + k], M.paint, T.mark, 0, 1, 1, [0, 1, 0]); }
    // Houses stand on the steps, their walls running down into the slope
    for (const [u, base] of [[6, 18], [26, 13.5], [44, 9], [61, 4.5]]) for (const z of [84, 92.5, 117, 127, 137, 146, 168, 178]) { if (z === 92.5 || RND() < .2) continue; const w = u === 61 ? 5.6 : 7.4, d = 7.4, h = base + pick([3.4, 3.4, 6]); house(-202 + u, z, w, d, h, true); }
    for (let z = 74; z < 200; z += 9) if (Math.abs(z - 104) > 6 && Math.abs(z - 156) > 6 && Math.abs(z - 190) > 7) for (const u of [17, 35, 53, 70]) if (RND() < .6) tree(-202 + u, z + rr(-3, 3), rr(.7, 1.05), RND() < .4 ? 3 : undefined);
    for (const u of [8, 28, 46, 63]) for (const z of [98.8, 150.8]) { const y = at(-202 + u, z); if (y > .3) lamp(-202 + u, z, 0, 1); }
    rail([-172, 14.3, 101.4], [-163, 14.3, 101.4]); edge([-154, 9.9, 152.4], [-144, 5.4, 152.4]); edge([-190, 18.9, 152.4], [-180, 14.4, 152.4]);
    // The flyover, broken wherever it crosses a street
    const span = (x0, x1, h, kick) => { const w = x1 - x0, c = (x0 + x1) / 2; S.box(c, h - 1.3, 190, w, 1.3, 10, M.concrete, { top: M.road, topType: T.asphalt }); solid(c, 190, w, 10, h); K.footprint(c, 190, w, 6, 1.2); for (let x = x0 + 5; x < x1 - 2; x += 14) { S.box(x, 0, 190, 2, h - 1.2, 7, M.concrete); }
      for (const z of [185.2, 194.8]) { S.box(c, h, z, w, .5, .35, M.trim); solid(c, z, w, .35, h + .5); edge([x0 + .3, h + .56, z], [x1 - .3, h + .56, z]); } for (let x = x0 + 2; x < x1 - 5; x += 5) strip(x, 189.9, x + 2.6, 190.1, h + .02, M.paint, T.mark); if (kick) ramp(x1 - 2.25, 190, 6, 4.5, 1.3, PI / 2, 1.6, M.wood, { y0: h, chev: 1 }); for (const x of [x0, x1]) lip(x, 185.5, x, 194.5, h); light(c, 190, 14, AMB, .8); };
    span(-162, -123, 9, 1); span(-110, -27, 8, 1); span(-13, 30, 7, 1); span(44, 85, 5.5, 1); ramp(113, 190, 10, 28, 4.6, -PI / 2, 1, M.concrete, { type: T.slab, noLip: 1 });
  }

  /* ---------- Mill square: where you start ---------- */
  {
    lay(B(1, 3), M.walk, T.pavers);
    building(-108, 74, -88, 96, 13, { wall: M.wallA }); building(-108, 111, -90, 126, 7); building(-108, 130, -92, 150, 9, { wall: M.wallC }); building(-108, 158, -90, 178, 6.4); building(-46, 160, -28, 180, 5.6); building(-44, 74, -28, 92, 6);
    S.box(-99, 13, 85, 5, 9, 5, M.wallC, { type: T.windows, bay: 2.5, floor: 3 }); S.box(-99, 22, 85, 5.8, 4, 5.8, M.accC, { tw: .4, td: .4 });
    // The old mill wheel, a fountain, ledges, a stair set and quarters
    S.cyl(-68, WALK, 152, 5, 5, .5, M.stone, { seg: 26 }); S.cyl(-68, .55, 152, 4.5, 4.5, .1, M.water, { seg: 26 }); { const a = [-68, 5, 152]; for (let k = 0; k < 12; k++) { const t = k / 12 * 6.283, u = t + .5236, P = (q, r, z) => [a[0] + Math.cos(q) * r, a[1] + Math.sin(q) * r, a[2] + z]; for (const z of [-.8, .8]) { S.rod(P(t, 4, z), P(u, 4, z), .16, M.wood, 5); S.rod([a[0], a[1], a[2] + z], P(t, 4, z), .1, M.wood, 4); } S.rod(P(t, 4, -.8), P(t, 4, .8), .2, M.accA, 5); } S.rod([-68, 5, 149.6], [-68, 5, 154.4], .3, M.metal, 8); for (const z of [149.8, 154.2]) S.box(-68, .4, z, .8, 4.8, .6, M.stone); } solid(-68, 152, 9, 9, 3); K.footprint(-68, 152, 9, 9, 3); light(-68, 152, 13, COOL, 1);
    for (const [x, z] of [[-82, 128], [-54, 140]]) deck(x, z, 1.5, 14, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([-78, .85, 100], [-78, .85, 114]); rail([-58, .85, 98], [-58, .85, 108]); ramp(-36, 122, 8, 5, 2, PI / 2, 1.9, M.skateA, { type: T.slab }); ramp(-36, 140, 8, 5, 2, PI / 2, 1.9, M.skateA, { type: T.slab }); ramp(-68, 168, 7, 5, 1.8, 0, 1.8, M.skateA, { type: T.slab });
    table(-52, 116, 0, 5, 1.4, 4.5, 4, 5, { mat: M.wood, type: T.wood, y0: WALK });
    for (const [x, z] of [[-84, 142], [-84, 160], [-52, 158], [-36, 100], [-36, 112], [-80, 76], [-54, 76]]) if (free(x, z, 1)) tree(x, z, rr(.85, 1.1)); for (const [x, z] of [[-74, 138], [-62, 118], [-80, 172], [-50, 90], [-80, 92]]) lamp(x, z, 1, 0); for (const [x, z] of [[-86, 122], [-86, 146], [-50, 170]]) umbrella(x, z); cart(-86, 154); bench(-76, 144, PI / 2); bench(-60, 146, -PI / 2);
  }

  /* ---------- the fairground ---------- */
  {
    lay(B(2, 3), M.grass, T.grass); G.ribbon([[20, 70], [20, 96], [22, 112], [12, 125], [-14, 129]], 7, WALK + .03, M.path, T.dirt); G.ribbon([[84, 112], [20, 112]], 7, WALK + .032, M.path, T.dirt); G.ribbon([[50, 112], [52, 140], [40, 160], [30, 176]], 5, WALK + .034, M.path, T.dirt);
    boost(20, 76, 0, 17); loopTrack(20, 88, 0, 5.6, 3.6);
    // A run of vents: each one throws you on to the next
    vent(76, 112, 13.5, 8, 6); vent(58.6, 112, 13.5, 8, 6); vent(41.2, 112, 13.5, 8, 6);
    { const c = [66, 13, 86], P = (t, r, z) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2] + z]; for (let k = 0; k < 20; k++) { const t = k / 20 * 6.283, u = (k + 1) / 20 * 6.283; for (const z of [-1, 1]) { S.rod(P(t, 11, z), P(u, 11, z), .16, M.accA, 5); if (k % 2) S.rod([c[0], c[1], c[2] + z], P(t, 11, z), .08, M.trim, 4); } if (k % 2) { const p = P(t, 11, 0); S.box(p[0], p[1] - 1.9, p[2], 1.7, 1.3, 1.7, pick([M.accA, M.accB, M.accC, M.skateA])); S.rod(P(t, 11, -1), P(t, 11, 1), .1, M.ride, 5); } } for (const z of [-1.8, 1.8]) for (const q of [-5, 5]) S.rod([c[0] + q, 0, c[2] + z], [c[0], c[1], c[2] + z], .3, M.trim, 6); S.rod([c[0], c[1], c[2] - 2], [c[0], c[1], c[2] + 2], .6, M.accB, 10); solid(66, 86, 14, 5, 6); K.footprint(66, 86, 14, 4, 4); for (const x of [58, 66, 74]) light(x, 90, 11, x === 66 ? RED : AMB, .9); }
    const tent = (x, z, r, h, m) => { S.cyl(x, 0, z, r, r, h, M.trim, { seg: 16, type: T.stripes }); S.cyl(x, h, z, r * 1.12, .2, r * .8, m, { seg: 16 }); S.cyl(x, h + r * .8, z, .06, .06, 1.6, M.black, { seg: 4 }); S.box(x + .5, h + r * .8 + 1, z, 1, .5, .05, M.ride); solid(x, z, r * 1.6, r * 1.6, h + 1); K.footprint(x, z, r * 1.8, r * 1.8, h); light(x, z + r + 1, 9, AMB, .9); }; tent(-2, 88, 6, 4, M.accA); tent(4, 160, 8, 5, M.accC); tent(66, 164, 7, 4.4, M.accB); tent(-4, 108, 3.4, 2.8, M.accB);
    { const [x, z] = [66, 138]; S.cyl(x, WALK, z, 4.6, 4.6, .4, M.accB, { seg: 20 }); S.cyl(x, .5, z, .5, .5, 4, M.trim, { seg: 8 }); S.cyl(x, 3.8, z, 5, .3, 1.8, M.accA, { seg: 20 }); for (let k = 0; k < 8; k++) { const t = k * .785, a = x + Math.cos(t) * 3.4, b = z + Math.sin(t) * 3.4; S.rod([a, .5, b], [a, 3.9, b], .05, M.metal, 4); S.box(a, 1.3, b, .5, .8, 1.2, pick([M.trim, M.wood, M.accC]), { rot: -t }); } solid(x, z, 8, 8, 4); K.footprint(x, z, 8, 8, 3); light(x, z, 10, AMB, 1); }
    ramp(38, 143, 6, 5, 1.7, 0, 1.6, M.wood, wood); ramp(37.8, 162, 7, 7, 1.7, PI, 1.1, M.wood, { noLip: 1 }); cart(38, 152.6); rail([6, .85, 134], [18, .85, 134]); rail([-8, .85, 144], [-8, .85, 156]); deck(26, 170, 12, 1.4, .55 + WALK, M.stone, 0, { ledge: 1 });
    for (const [x, z] of [[34, 92], [36, 98], [48, 78], [10, 140], [26, 146], [52, 128], [80, 124]]) if (free(x, z, 1.6)) cart(x, z); for (let k = 0; k < 9; k++) { const a = k / 9; S.ball(-10 + a * 92, 5.4 - Math.sin(a * PI * 3 % PI) * .8, 72, .18, M.lamp, { type: T.glow, seg: 5 }); } for (const [x, z] of [[30, 104], [48, 104], [66, 104], [10, 118], [46, 150], [-10, 136]]) lamp(x, z, 0, 1);
    for (let n = 0, k = 0; k < 300 && n < 18; k++) { const x = rr(-11, 83), z = rr(73, 182); if (!free(x, z, 2.4) || K.trees.some(t => Math.hypot(t.x - x, t.z - z) < 6) || Math.abs(z - 112) < 6) continue; tree(x, z, rr(.8, 1.15)); n++; }
  }

  /* ---------- the water works: spillway and cauldron ---------- */
  {
    const x0 = 106, z0 = 78, x1 = 196, z1 = 180; lay(B(3, 3), M.concrete, T.slab, [rect(x0, z0, x1, z1)]);
    const a = (x, z) => -boxDist(x, z, 128, 126, 28, 90, 12), c = (x, z) => 21 - Math.hypot(x - 172, z - 106), b = (x, z) => -boxDist(x, z, 170, 154, 44, 34, 14), j = (x, z) => -boxDist(x, z, 150, 126, 40, 13, 5), f = (x, z) => Math.min(dish(a(x, z), 10, 4.6), dish(c(x, z), 15, 6), dish(b(x, z), 11, 3.4), dish(j(x, z), 6, 2.6)), s = (x, z) => Math.max(a(x, z), b(x, z), c(x, z), j(x, z));
    land(x0, z0, x1, z1, .9, (x, z) => WALK + f(x, z), (x, z) => { const h = f(x, z); return s(x, z) < .2 ? [M.concrete, T.slab] : h < -5.2 ? [M.court, T.slab] : h < -4.3 ? [M.wallA, T.slab] : h < -2.4 ? [M.skateA, T.slab] : [M.skateB, T.slab]; });
    S.box(170, 0, 74, 40, 6, 5, M.concrete, { type: T.parking, bay: 5 }); solid(170, 74, 40, 5, 6); K.footprint(170, 74, 40, 5, 6); for (const x of [156, 166, 176, 186]) { S.rod([x, 2.4, 76], [x, 2.4, 78.4], 1.5, M.metal, 14); S.rod([x, 2.4, 78.35], [x, 2.4, 78.45], 1.2, M.black, 14); }
    deck(150, 172, 1.4, 9, .55 + WALK, M.stone, 0, { ledge: 1 }); rail([108, .85, 96], [108, .85, 112]); rail([148.5, .85, 84], [148.5, .85, 98]); for (const z of [84, 120, 156]) { lamp(107.5, z, 1, 0); lamp(198.5, z + 6, -1, 0); } light(128, 126, 22, COOL, .8); light(172, 106, 20, GRNISH, .8); light(170, 154, 18, COOL, .7);
    S.cyl(194, 0, 194, 5, 5, 9, M.wallD, { seg: 18, type: T.corr }); S.cyl(194, 9, 194, 5.2, .4, 2.4, M.roofDark, { seg: 18 }); solid(194, 194, 9, 9, 10); K.footprint(194, 194, 9, 9, 9);
  }

  /* ---------- the quarry ---------- */
  {
    const q = QUARRY; lay(B(3, 0, 3, 1), M.path, T.dirt, [rect(q.x0, q.z0, q.x1, q.z1)]);
    const rough = (x, z) => .22 * Math.sin(x * .9 + z * .31) * Math.sin(z * .7 - x * .22), pit = land(q.x0, q.z0, q.x1, q.z1, 1, (x, z) => { const h = quarryY(x, z), e = Math.min(1, Math.max(0, (Math.min(x - q.x0, q.x1 - x, q.z1 - z, z - q.z0) - .5) / 3)); if (inside(POND, pondR, x, z, -.4)) return h - .9; return h + rough(x, z) * e * Math.min(1, Math.max(0, (nearRoute(x, z) - 3) / 3)); }, (x, z, h) => { const d = Math.min(x - q.x0, q.x1 - x, q.z1 - z), flat = d > 20 || (d > 6 && d < 13), up = -.42 * (z - q.z0) > quarryY(x, z) - .2; return up ? [M.path, T.dirt] : d > 20 ? [M.sand, T.dirt] : flat ? [M.path, T.dirt] : d < 6 ? [M.dirt, T.tiles] : [M.stone, T.tiles]; });
    trail(pit, ROUTES.quarry.filter(p => p.z < -32 && p.z > -194 && p.x < 188), 2.4, M.dirt, .06);
    const pond = ring(POND.x, POND.z, pondR, 40); lakeWater(POND, pondR, 40, PIT - .3); G.ribbon(pond, 1.6, PIT - .2, M.sand, T.dirt, 0, true);
    ramp(149, -24.8, 7, 4.6, 1.6, PI, 1.6, M.wood, wood); table(149, -93, PI, 7, 2.8, 7, 11, 8, { y0: -10.9, open: 1, chev: 1 }); table(149, -140, PI, 6, 1.8, 5, 5, 6, { y0: -10.9 }); table(160, -120, 0, 6, 2, 5, 6, 6, { y0: -10.9 });
    // Diggers, spoil heaps and a conveyor over the edge
    const digger = (x, z, r) => { const y = heightAt(x, z); S.box(x, y, z, 3.4, 1, 4.6, M.black, { rot: r }); S.box(x, y + 1, z, 3.2, 1.9, 3.6, M.accB, { rot: r }); const c = Math.cos(r), s = Math.sin(r), p = (l, h) => [x + s * l, y + h, z + c * l]; S.rod(p(1.6, 2.4), p(5, 5.4), .3, M.accB, 6); S.rod(p(5, 5.4), p(7, 2), .24, M.accB, 6); const b = p(7, 1); S.box(b[0], b[1], b[2], 1.5, 1.2, 1.2, M.metal, { rot: r }); solid(x, z, 4.4, 4.8, y + 3, r); }; digger(163, -78, 2.4); digger(136, -160, 1.2); digger(114.5, -70, 0);
    for (const [x, z, r] of [[134, -70, 3], [166, -150, 3.4], [133, -138, 2.6]]) { const y = heightAt(x, z); S.cyl(x, y - .1, z, r, .3, r * .7, M.sand, { seg: 14, type: T.dirt }); solid(x, z, r, r, y + r * .5); }
    S.rod([178, 6, -60], [156, -7, -70], .7, M.metal, 8); for (const [x, y] of [[178, 5.6], [170, 1.2]]) { S.rod([x, heightAt(x, -60 - (178 - x) * .45), -60 - (178 - x) * .45], [x, y, -60 - (178 - x) * .45], .2, M.accB, 5); } solid(178, -60, 1, 1, 5);
    rail([104.5, .85, -120], [104.5, .85, -100]); for (const z of [-180, -140, -100, -60]) { lamp(104, z, 1, 0); light(149, z, 16, COOL, .5); if (nearRoute(200, z) > 2) lamp(200.5, z, -1, 0); } for (let z = -190; z < -30; z += 8) for (const x of [107]) if (free(x, z, .3)) S.box(x, WALK, z, .4, .9, 5, M.accB, { type: T.stripes });
    container(103, -34, WALK, M.accC); container(103, -196, WALK, M.accA);
  }

  /* ---------- streets, river wall and cliffs ---------- */
  streets(K);
  for (const [a, b, c, d] of [[CLIFF, CLIFF, -214, CANAL[0]], [CLIFF, CANAL[1], -214, EDGE], [214, CLIFF, EDGE, CANAL[0]], [214, CANAL[1], EDGE, EDGE], [-214, CLIFF, 214, -214], [-214, 214, 214, EDGE]]) strip(a, b, c, d, WALK, M.walk, T.pavers); for (const [a, b] of [[-214, CANAL[0]], [CANAL[1], 214]]) for (const q of [-1, 1]) S.quad([q * 214, 0, a], [q * 214, 0, b], [q * 214, WALK, b], [q * 214, WALK, a], M.curb, 0, 0, 1, 1, [-q, 0, 0]); for (const q of [-1, 1]) S.quad([-214, 0, q * 214], [214, 0, q * 214], [214, WALK, q * 214], [-214, WALK, q * 214], M.curb, 0, 0, 1, 1, [0, 0, -q]);
  { const e = EDGE; S.quad([CLIFF, -4, e], [e, -4, e], [e, WALK, e], [CLIFF, WALK, e], M.stone, 0, 0, 1, 1, [0, 0, 1]); S.quad([e, -4, CLIFF], [e, -4, e], [e, WALK, e], [e, WALK, CLIFF], M.stone, 0, 0, 1, 1, [1, 0, 0]);
    for (let a = -206; a < 212; a += 19) { if (nearRoute(a, 231) > 3) a % 38 ? rail([a, .85, 233.4], [a + 12, .85, 233.4]) : tree(a, 230, rr(.8, 1.1)); if (Math.abs(a - 24) > 22 && Math.abs(a + 12 - 24) > 20) a % 38 ? rail([233.4, .85, a], [233.4, .85, a + 12]) : tree(230, a, rr(.8, 1.1)); if (Math.abs(a + 9 - 24) > 18) lamp(227, a + 9, -1, 0); lamp(a + 9, 227, 0, -1); }
    // Layered rock, with pines along the top
    const N = 90, rows = 6, J = (i, k) => k === 0 ? 0 : (Math.sin(i * 1.7 + k * 2.1) + Math.sin(i * .63 + k * 4.4)) * .9 - k * 1.5, Y = (i, k) => k / rows * (15 + 2.2 * Math.sin(i * .5) + 1.6 * Math.sin(i * 1.3 + 2)); for (const v of [0, 1]) for (let i = 0; i < N; i++) for (let k = 0; k < rows; k++) { const s = n => CLIFF - 16 + (EDGE + 16 - CLIFF) * n / N, P = (n, r) => v ? [CLIFF + J(n, r), Y(n, r), s(n)] : [s(n + .37), Y(n + 40, r), CLIFF + J(n + 40, r)], A = P(i, k), Bq = P(i + 1, k), C = P(i + 1, k + 1), D = P(i, k + 1), gap = v && s(i + 1) > CANAL[0] && s(i) < CANAL[1] && k < 2; S.quad(A, Bq, C, D, gap ? M.black : k % 3 === 1 ? M.dirt : M.stone, T.dirt); }
    G.quad([-330, 14.4, 330], [CLIFF - 6, 14.4, 330], [CLIFF - 6, 14.4, -330], [-330, 14.4, -330], M.grass2, T.grass, 0, 1, 1, [0, 1, 0]); G.quad([-330, 14.4, CLIFF - 6], [330, 14.4, CLIFF - 6], [330, 14.4, -330], [-330, 14.4, -330], M.grass2, T.grass, 0, 1, 1, [0, 1, 0]);
    for (let k = 0; k < 190; k++) { const a = rr(-235, 235), d = 9 + RND() * 34, p = k % 2 ? [CLIFF - d, a] : [a, CLIFF - d]; K.trees.push({ x: p[0], z: p[1], y: 14.2, s: rr(1, 1.7), k: RND() < .75 ? 2 : 0, r: RND() * 6 }); }
    const far = e + 150, y = -.42; W.quad([e, y, far], [far, y, far], [far, y, -330], [e, y, -330], M.water, T.water, 0, 0, 0, [0, 1, 0]); W.quad([-330, y, far], [e, y, far], [e, y, e], [-330, y, e], M.water, T.water, 0, 0, 0, [0, 1, 0]); W.quad([far, y, 2200], [2200, y, 2200], [2200, y, -2200], [far, y, -2200], M.water, T.water, 0, 0, 0, [0, 1, 0]); W.quad([-2200, y, 2200], [far, y, 2200], [far, y, far], [-2200, y, far], M.water, T.water, 0, 0, 0, [0, 1, 0]);
    boat(250, 90, .3, M.accA, 1); boat(252, -60, 2, M.trim, 1); boat(60, 250, 1.2, M.accB, 1); boat(-110, 253, .5, M.trim, 1); }
  for (let i = 0; i < 300; i++) { const x = rr(-220, 222), z = rr(-220, 222); if (!free(x, z, 1) || Math.abs(x + 68) < 14 && z > 90 && z < 145) continue; const k = RND(); if (k < .42) bin(x, z); else if (k < .66) S.cyl(x, .12, z, .24, .03, .6, M.ride, { seg: 7 }); else if (k < .84) planter(x, z); else bench(x, z, k * 40); }
  return { ground: G, solid: S, water: W, trees: K.trees, lights: K.lights, foot: K.foot };
}
const GRNISH = [120, 235, 215];
