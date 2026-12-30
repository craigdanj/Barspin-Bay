// Helmet shapes with more to them than a plain shell. Each is built around the rider's head: centre 0, radius .125, facing +z.
import * as THREE from '../vendor/three.module.min.js';
import { M } from './geo.js';

// A skin over rings going down: [height, half width, reach forward, reach back, how pointed the front is, degrees left open at each end]. from and to: the part to cover, in degrees from straight ahead
export function skin(rings, from = -180, to = 180, n = 32) {
  const p = [], ix = [], g = new THREE.BufferGeometry(); rings.forEach(([y, w, f, b, k = 1, e = 0], j) => { for (let i = 0; i <= n; i++) { const a = (from + e + (to - from - 2 * e) * i / n) * Math.PI / 180, c = Math.cos(a); p.push(w * Math.sin(a), y, c > 0 ? f * c ** k : b * c); if (j && i < n) { const q = j * (n + 1) + i, o = q - n - 1; ix.push(o, q, o + 1, o + 1, q, q + 1); } } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// The full-face helmet, like the ones downhill racers wear: long visor, goggles, and a chin guard that reaches forward
export function downhill(g, shell) {
  const I = new THREE.Matrix4(), side = (s, a, b) => s > 0 ? [a, b] : [-b, -a], add = (rings, m, from, to, n) => g.add(skin(rings, from, to, n), I, m), box = (x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0) => g.add(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), m);
  add([[.212, .004, .004, .03], [.204, .06, .055, .095], [.18, .108, .115, .15], [.14, .142, .155, .186], [.09, .16, .178, .204], [.052, .166, .186, .208]], shell); // crown
  for (const s of [-1, 1]) add([[.052, .166, .186, .208], [0, .169, .186, .205], [-.05, .166, .186, .194]], shell, ...side(s, 64, 180), 14); // sides and back
  add([[-.06, .135, .17, .15, .9], [-.05, .163, .262, .194, 1.5], [-.066, .169, .288, .192, 1.6], [-.108, .156, .296, .174, 1.7], [-.14, .132, .262, .146, 1.5], [-.15, .108, .2, .12]], shell); // chin guard
  add([[.05, .158, .181, 0], [-.05, .158, .187, 0]], M.black, -68, 68, 16); add([[.034, .15, .194, 0], [.0, .152, .2, 0], [-.034, .148, .194, 0]], M.accB, -52, 52, 14); // goggles
  for (const s of [-1, 1]) add([[.02, .173, 0, .212], [-.018, .173, 0, .209]], M.black, ...side(s, 66, 180), 14); // and their strap
  for (const s of [-1, 1]) { add([[.128, .149, .166, .194], [.094, .162, .183, .207]], M.trim, ...side(s, 48, 150), 12); box(s * .052, .186, .062, .03, .014, .075, M.black, .42, 0, -s * .3); box(s * .05, .2, -.055, .028, .014, .08, M.black, -.2, 0, -s * .22); box(s * .112, -.098, .188, .07, .03, .02, M.black, 0, s * .72, s * .16); box(s * .152, .1, .07, .02, .034, .034, M.black); }
  box(0, -.1, .284, .076, .046, .026, M.black, .04); for (const x of [-.018, .018]) box(x, -.1, .294, .009, .046, .014, shell, .04); // mouth vent
  // Visor: raised down the middle, narrower at the tip and kicked up
  const rows = [[.09, .128, .142], [.2, .17, .14], [.3, .2, .122], [.372, .208, .086]], cols = [-1, -.42, -.3, .3, .42, 1], up = [0, .012, .026, .026, .012, 0];
  for (const [drop, m] of [[0, shell], [.014, M.black]]) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const P = (r, c) => [cols[c] * rows[r][2], rows[r][1] + up[c] - drop - Math.abs(cols[c]) * .016, rows[r][0]]; g.quad(P(j, i), P(j + 1, i), P(j + 1, i + 1), P(j, i + 1), !drop && i === 2 && j ? M.trim : m); }
}

/* ---------- the silly ones ---------- */
const put = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const egg = (g, m, x, y, z, w, h, d, rx, ry, rz) => g.add(new THREE.SphereGeometry(1, 16, 11), put(x, y, z, rx, ry, rz, w, h, d), m);
const spike = (g, m, x, y, z, r, h, rx, ry, rz, n = 10) => g.add(new THREE.ConeGeometry(r, h, n), put(x, y, z, rx, ry, rz), m);
const tube = (g, m, pts, r, n = 16) => g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 7), new THREE.Matrix4(), m);
// A flat piece standing up along the middle, drawn from the side: points are [forward, up]
const fin = (g, m, pts, thick, at = new THREE.Matrix4()) => g.add(new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(20)), { depth: thick, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }), at.clone().multiply(put(thick / 2, 0, 0, 0, -Math.PI / 2)), m);
// The shell: a dome down to the brow, then sides and back that leave the face open
function dome(g, m, r, [w, h, d], brow = 1.42, low = 2.1, gap = 2.3) { const q = put(0, .04, -.008, 0, 0, 0, w, h, d); g.add(new THREE.SphereGeometry(r, 24, 12, 0, 6.2832, 0, brow), q, m); g.add(new THREE.SphereGeometry(r, 20, 6, Math.PI / 2 + gap / 2, 6.2832 - gap, brow, low - brow), q, m); }
// An eye looking out along (a, b): a is how far round to the side, b how far up
function eye(g, x, y, z, r, a, b, pupil = .62) { const n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], P = k => [x + n[0] * r * k, y + n[1] * r * k, z + n[2] * r * k], p = P(1.02); g.ball(x, y, z, r, M.shoe, { seg: 14 }); g.ball(...P(.5), r * pupil, M.black, { seg: 12 }); g.ball(p[0], p[1] + r * .24, p[2], r * .17, M.shoe, { seg: 6 }); }

export function duck(g, shell) {
  dome(g, shell, .195, [1, 1, 1.05]); egg(g, M.beak, 0, .08, .225, .1, .034, .11, -.12); egg(g, M.beak, 0, .098, .305, .092, .02, .058, -.42); egg(g, M.beak, 0, .046, .215, .078, .02, .085, .16);
  for (const s of [-1, 1]) { eye(g, s * .092, .158, .135, .044, s * .5, .1); g.ball(s * .026, .112, .27, .008, M.black, { seg: 6 }); }
  for (const [x, h, a] of [[-.028, .045, .4], [0, .062, 0], [.028, .045, -.4]]) egg(g, shell, x, .25, -.03, .017, h, .02, -.5, 0, a); // a tuft on top
}
export function shark(g, shell) {
  dome(g, shell, .192, [1, 1, 1.12]); egg(g, shell, 0, .115, .15, .135, .078, .19, -.08); // snout
  for (let i = -4; i <= 4; i++) { const a = i * .27, r = .182 + .03 * Math.cos(a); spike(g, M.shoe, Math.sin(a) * r, .04, Math.cos(a) * r, .026, .062, Math.PI, a, 0, 4); } // teeth above the face
  g.add(skin([[-.075, .17, .2, 0], [-.095, .184, .222, 0], [-.13, .165, .2, 0], [-.148, .125, .15, 0]], -98, 98, 22), new THREE.Matrix4(), shell); for (let i = -3; i <= 3; i++) { const a = i * .3, r = .172 + .028 * Math.cos(a); spike(g, M.shoe, Math.sin(a) * r, -.056, Math.cos(a) * r, .023, .052, 0, a, 0, 4); } // and the jaw below it
  for (const s of [-1, 1]) { eye(g, s * .118, .148, .142, .031, s * .95, .15, .74); for (const z of [-.035, -.07, -.105]) g.rod([s * .186, .06, z], [s * .184, -.01, z - .012], .006, M.black, 4); fin(g, shell, [[.05, 0], [-.02, .1], [-.09, .15], [-.075, .06], [-.07, 0], [.05, 0]], .016, put(s * .165, -.01, -.03, 0, 0, -s * 1.75)); }
  fin(g, shell, [[.1, 0], [.05, .1], [-.02, .185], [-.1, .22], [-.085, .13], [-.09, 0], [.1, 0]], .026, put(0, .21, -.01)); fin(g, shell, [[.04, -.02], [-.07, .1], [-.14, .15], [-.115, .04], [-.13, -.06], [-.05, -.05], [.04, -.02]], .02, put(0, .04, -.215));
}
export function frog(g, shell) {
  dome(g, shell, .188, [1.12, .93, 1.08]); tube(g, M.black, Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * .3, y = .078 + (i - 4) ** 2 * .0032, k = Math.sqrt(1 - ((y - .04) / .175) ** 2); return [Math.sin(a) * .212 * k, y, Math.cos(a) * .205 * k - .008]; }), .007, 24); // smile
  for (const s of [-1, 1]) { g.ball(s * .108, .205, .07, .072, shell, { seg: 16 }); eye(g, s * .114, .214, .1, .057, s * .22, .12, .6); egg(g, M.candy, s * .176, .108, .095, .026, .02, .012, 0, s * 1.05); g.ball(s * .024, .15, .176, .008, M.black, { seg: 6 }); }
  tube(g, M.candy, [[.02, .06, .17], [.025, .04, .25], [.03, .05, .34], [.035, .1, .4], [.036, .15, .4]], .017, 20); g.ball(.036, .16, .4, .026, M.candy); // the tongue, and the fly it caught
  g.ball(.036, .195, .4, .02, M.black, { sz: 1.4 }); for (const s of [-1, 1]) egg(g, M.shoe, .036 + s * .026, .213, .39, .026, .004, .014, 0, s * .5, s * .4);
}
export function unicorn(g, shell) {
  dome(g, shell, .19, [1, 1, 1.08]); egg(g, shell, 0, .1, .175, .088, .062, .125, .16); egg(g, M.candy, 0, .078, .262, .066, .046, .045, .16); // muzzle
  const h = put(0, .215, .115, .62); g.add(new THREE.ConeGeometry(.036, .27, 12), h.clone().multiply(put(0, .12, 0)), M.accB); for (let i = 0; i < 6; i++) g.add(new THREE.TorusGeometry(.034 - i * .0052, .0062, 5, 14), h.clone().multiply(put(0, .012 + i * .037, 0, Math.PI / 2 + .22)), M.trim); // horn
  for (const s of [-1, 1]) { eye(g, s * .112, .142, .135, .036, s * .75, .1, .7); for (const k of [-1, 0, 1]) g.rod([s * .124, .168, .155 - k * .012], [s * (.148 + .006 * k), .2, .172 - k * .024], .0045, M.black, 4); g.ball(s * .024, .098, .3, .009, M.black, { seg: 6 }); spike(g, shell, s * .1, .25, .01, .038, .1, .1, 0, -s * .3); spike(g, M.candy, s * .102, .245, .028, .022, .07, .1, 0, -s * .3); }
  [M.candy, M.beak, M.accB, M.leafA, M.accC, M.jersey4].forEach((m, i) => { const a = .1 + i * .46; egg(g, m, (i % 2 ? .014 : -.014), .04 + Math.cos(a) * .2, -.01 - Math.sin(a) * .215, .042, .05, .062, -a); }); // rainbow mane
}
export function cone(g, shell) {
  const lean = put(0, 0, 0, -.1, 0, -.1), on = (geo, q, m) => g.add(geo, lean.clone().multiply(q), m), ring = (y, h, k, m) => { const r = y => .152 - (y - .09) * .3; on(new THREE.CylinderGeometry(r(y + h) + k, r(y) + k, h, 22), put(0, y + h / 2, 0), m); };
  on(new THREE.SphereGeometry(.158, 18, 8, 0, 6.2832, 0, 1.75), put(0, .015, -.005), M.black); const b = new THREE.Shape(), w = .15, e = .195; b.moveTo(-w, -e); b.lineTo(w, -e); b.quadraticCurveTo(e, -e, e, -w); b.lineTo(e, w); b.quadraticCurveTo(e, e, w, e); b.lineTo(-w, e); b.quadraticCurveTo(-e, e, -e, w); b.lineTo(-e, -w); b.quadraticCurveTo(-e, -e, -w, -e);
  on(new THREE.ExtrudeGeometry(b, { depth: .026, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 4 }), put(0, .062, 0, -Math.PI / 2), shell); ring(.09, .36, 0, shell); ring(.17, .085, .004, M.shoe); ring(.305, .055, .004, M.shoe); on(new THREE.TorusGeometry(.04, .011, 6, 16), put(0, .45, 0, Math.PI / 2), shell); on(new THREE.CircleGeometry(.036, 14), put(0, .452, 0, -Math.PI / 2), M.black);
  for (const s of [-1, 1]) g.rod([s * .14, .02, .02], [s * .045, -.125, .06], .009, M.black, 4);
}
