// Fairground pieces: coaster track, cannons, trampolines, bumpers, bent rails and rings of fire.
import { M, T } from './geo.js';
import { track, pad, hoop, railPath, solid, heightAt } from './surface.js';
import { G as PULL } from './ride.js';
import * as THREE from '../vendor/three.module.min.js';

export function rides(K) {
  const { G, S, light } = K, AMB = [255, 176, 92], PINK = [255, 90, 160], GRN = [90, 235, 190];
  // Draws a finished path and makes it rideable. legs: posts down to the ground every so many metres.
  const lay = (name, path, o = {}) => {
    const l = path.done(), t = track(name, l, o), w = (o.wide ?? 1.9) / 2, A = o.mat ?? M.accB, B = o.mat2 ?? M.trim, P = (q, s, h) => q.p.map((v, k) => v + q.x[k] * s + q.u[k] * h); let leg = 0;
    for (let i = 0; i < l.length - 1; i += 2) {
      const a = l[i], b = l[Math.min(l.length - 1, i + 2)], n = a.u; S.quad(P(a, -w, 0), P(a, w, 0), P(b, w, 0), P(b, -w, 0), i % 8 < 4 ? A : B, 0, 0, 1, 1, n); S.quad(P(a, -w, -.14), P(a, w, -.14), P(b, w, -.14), P(b, -w, -.14), o.under ?? M.accA, 0, 0, 1, 1, n.map(v => -v)); for (const s of [-w, w]) S.rod(P(a, s, .04), P(b, s, .04), .1, M.ride, 5);
      if (o.legs && a.d - leg > o.legs && a.u[1] > .35 && a.p[1] > 1.4) { leg = a.d; const low = l.some(q => Math.abs(q.d - a.d) > 6 && Math.hypot(q.p[0] - a.p[0], q.p[2] - a.p[2]) < 2.6 && q.p[1] < a.p[1]); if (!low) for (const s of [-1, 1]) { const p = P(a, s * w, -.15), g = [p[0] + a.x[0] * s * p[1] * .1, heightAt(p[0], p[2]), p[2] + a.x[2] * s * p[1] * .1]; S.rod(g, p, .13, M.trim, 5); solid(g[0], g[2], .5, .5, g[1] + 2); } }
      if (i % 40 === 0) light(a.p[0], a.p[2], 7, i % 80 ? PINK : AMB, .5);
    } return t;
  };
  // Ride in at the back and get fired at a point tx, tz. up: how hard upwards. end: the speed you land with.
  const cannon = (x, z, tx, tz, o = {}) => {
    const up = o.up ?? 18, y = heightAt(x, z), aim = Math.atan2(tx - x, tz - z), out = 3, lift = 3, drop = y + lift - (o.ty ?? heightAt(tx, tz)), t = (up + Math.sqrt(up * up + 2 * PULL * drop)) / PULL, v = (Math.hypot(tx - x, tz - z) - out) / t, s = Math.sin(aim), c = Math.cos(aim), m = o.mat ?? M.accA, at = (l, h, q = 0) => [x + s * l + c * q, y + h, z + c * l - s * q];
    pad(x, z, 4, 4, aim, v, up, { aim, out, lift, end: o.end ?? 11, tx, tz }); S.rod(at(-.9, .8), at(3.3, 4.3), 1.25, m, 16); S.rod(at(2.7, 3.8), at(3.4, 4.38), 1.5, M.accB, 16); S.rod(at(3.38, 4.36), at(3.46, 4.43), 1.12, M.black, 16); S.rod(at(-1.1, .65), at(-.5, 1.15), 1.4, M.accB, 16); for (const q of [-1.6, 1.6]) { S.rod(at(.2, 1.15, q - .16), at(.2, 1.15, q + .16), 1.15, M.wood, 14); S.rod(at(.2, 1.15, q - .2), at(.2, 1.15, q + .2), .3, M.accB, 8); }
    for (let k = 0; k < 3; k++) { const a = at(-6.6 + k * 1.5, .03, -1.1), b = at(-5.7 + k * 1.5, .03), q = at(-6.6 + k * 1.5, .03, 1.1), d = at(-6 + k * 1.5, .03, 1.1), e = at(-5.1 + k * 1.5, .03), f = at(-6 + k * 1.5, .03, -1.1); G.quad(a, b, e, f, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); G.quad(b, q, d, e, M.ride, T.mark, 0, 1, 1, [0, 1, 0]); }
    light(x, z, 9, PINK, 1); return { x, z, aim, t };
  };
  // Trampolines side by side, so you can bounce from one to the next
  const bouncy = (x0, z0, nx, nz, size = 8, up = 9.5) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + .5) * size, z = z0 + (j + .5) * size, y = heightAt(x, z), r = size / 2; pad(x, z, size, size, 0, 4.2, up, { bounce: true }); const sq = (q, h, m, t) => G.quad([x - q, y + h, z + q], [x + q, y + h, z + q], [x + q, y + h, z - q], [x - q, y + h, z - q], m, t, 0, 1, 1, [0, 1, 0]); sq(r, .02, [M.accA, M.accB, M.accC][(i + j) % 3], 0); sq(r - .8, .04, M.black, T.mark); sq(r - 2.6, .06, [M.accB, M.accC, M.accA][(i + j) % 3], T.mark); sq(r - 3.1, .08, M.black, T.mark); if ((i + j) % 2) light(x, z, 6, PINK, .7); } };
  const bumper = (x, z, m = M.accA) => { const y = heightAt(x, z); pad(x, z, 4.4, 4.4, 0, 12, 4.6, { kick: true }); S.cyl(x, y, z, 1.35, 1.2, .8, M.trim, { seg: 18 }); S.cyl(x, y + .75, z, 1.8, 1.55, .45, m, { seg: 18 }); S.cyl(x, y + 1.2, z, 1.2, .95, .16, M.ride, { seg: 18 }); S.cyl(x, y + 1.36, z, .6, .5, .06, M.trim, { seg: 14 }); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, b = (k + 1) / 24 * 6.2832, P = (t, r) => [x + Math.cos(t) * r, y + .03, z + Math.sin(t) * r]; G.quad(P(a, 2), P(a, 2.25), P(b, 2.25), P(b, 2), M.ride, T.mark, 0, 1, 1, [0, 1, 0]); } light(x, z, 7, PINK, 1); };
  const ring = (x, y, z, yaw, r = 2.7) => {
    hoop(x, y, z, r, yaw); const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); S.add(new THREE.TorusGeometry(r + .25, .2, 8, 30), m, M.ride); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, c = Math.cos(yaw), s = Math.sin(yaw), R = q => [x + Math.cos(a) * q * c, y + Math.sin(a) * q, z - Math.cos(a) * q * s], b = R(r + .35), t = R(r + 1 + .35 * (k % 3)); t[1] += .5; S.rod(b, t, .16, k % 2 ? M.accB : M.head, 4); }
    for (const q of [-1, 1]) S.rod([x + q * (r + .5) * Math.cos(yaw), Math.max(-1, heightAt(x + q * (r + .5) * Math.cos(yaw), z - q * (r + .5) * Math.sin(yaw))), z - q * (r + .5) * Math.sin(yaw)], [x + q * (r + .35) * Math.cos(yaw), y, z - q * (r + .35) * Math.sin(yaw)], .12, M.metal, 5); light(x, z, 11, AMB, 1.2);
  };
  // A rail that bends, along points [x, y, z]
  const bent = (pts, keep = 11, posts = 3) => { railPath(pts, keep); pts.forEach((p, i) => { if (i) S.rod(pts[i - 1], p, .09, M.ride); if (posts && i % posts === 0) S.rod([p[0], heightAt(p[0], p[2]), p[2]], p, .05, M.metal, 5); }); };
  // Skins a terrain grid in coloured bands with smooth edges. field(x, z) is measured in metres; each stop is [from this value up, material, surface].
  const bands = (t, field, stops) => {
    const nx = t.nx + 1, F = new Float32Array(nx * (t.nz + 1)); for (let j = 0; j <= t.nz; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = field(t.x0 + i * t.sx, t.z0 + j * t.sz);
    const cut = (l, v, up) => { const o = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], p = up ? a[2] >= v : a[2] < v, q = up ? b[2] >= v : b[2] < v; if (p) o.push(a); if (p !== q) { const k = (v - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, v]); } } return o; }, e = .45;
    const vert = ([x, z], m, ty) => { const dx = (t.at(x + e, z) - t.at(x - e, z)) / (2 * e), dz = (t.at(x, z + e) - t.at(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return G.vert([x, t.at(x, z), z], [-dx / l, 1 / l, -dz / l], m, 1, 0, 0, ty); };
    for (let j = 0; j < t.nz; j++) for (let i = 0; i < t.nx; i++) {
      const x = t.x0 + i * t.sx, z = t.z0 + j * t.sz, k = j * nx + i, cell = [[x, z, F[k]], [x, z + t.sz, F[k + nx]], [x + t.sx, z + t.sz, F[k + nx + 1]], [x + t.sx, z, F[k + 1]]], lo = Math.min(...cell.map(c => c[2])), hi = Math.max(...cell.map(c => c[2]));
      stops.forEach(([v, m, ty], n) => { const top = stops[n + 1]?.[0] ?? 1e9; if (hi < v || lo >= top) return; let l = cell; if (lo < v) l = cut(l, v, true); if (hi >= top) l = cut(l, top, false); if (l.length < 3) return; const ids = l.map(p => vert(p, m, ty)); for (let q = 1; q < ids.length - 1; q++) G.ix.push(ids[0], ids[q], ids[q + 1]); });
    }
  };
  return { bands, lay, cannon, bouncy, bumper, ring, bent };
}
