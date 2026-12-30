// Helmet shapes with more to them than a plain shell. Each is built around the rider's head: centre 0, radius .125, facing +z.
import * as THREE from '../vendor/three.module.min.js';
import { M } from './geo.js';

// A skin over rings going down: [height, half width, reach forward, reach back, how pointed the front is]. from and to: the part to cover, in degrees from straight ahead
function skin(rings, from = -180, to = 180, n = 32) {
  const p = [], ix = [], g = new THREE.BufferGeometry(); rings.forEach(([y, w, f, b, k = 1], j) => { for (let i = 0; i <= n; i++) { const a = (from + (to - from) * i / n) * Math.PI / 180, c = Math.cos(a); p.push(w * Math.sin(a), y, c > 0 ? f * c ** k : b * c); if (j && i < n) { const q = j * (n + 1) + i, o = q - n - 1; ix.push(o, q, o + 1, o + 1, q, q + 1); } } });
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
