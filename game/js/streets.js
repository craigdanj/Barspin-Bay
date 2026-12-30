// Pieces that both towns use: blocks, pool edges, paths over hills, and the streets with their paint, lamps and trees.
import { M, T } from './geo.js';
import { RX, RZ, WALK, HALF, hasV, hasH, heightAt, inWater } from './surface.js';
import { nearRoute } from './routes.js';

export function parts(K) {
  const { G, S, rect, block } = K;
  const B = (i, j, i2 = i, j2 = j) => ({ x0: RX[i] + HALF, z0: RZ[j] + HALF, x1: RX[i2 + 1] - HALF, z1: RZ[j2 + 1] - HALF });
  const lay = (b, m, t, holes) => block(b.x0, b.z0, b.x1, b.z1, m, t, holes);
  const coping = (cx, cz, w, d, r) => { const p = rect(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, r); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) S.rod([a[0], WALK + .02, a[1]], [b[0], WALK + .02, b[1]], .11, M.ride, 5); }); };

  // A smooth path laid over a terrain grid, seven points across so it bends with the ground
  const trail = (t, pts, half, mat, lift, closed) => {
    const n = pts.length, at = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], row = i => {
      const p = at(i), a = at(i - 1), b = at(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, sx = -(b.z - a.z) / l, sz = (b.x - a.x) / l, e = .3;
      return Array.from({ length: 7 }, (_, k) => { const u = (k / 3 - 1) * half, x = p.x + sx * u, z = p.z + sz * u, dx = (t.at(x + e, z) - t.at(x - e, z)) / (2 * e), dz = (t.at(x, z + e) - t.at(x, z - e)) / (2 * e), q = Math.hypot(dx, 1, dz); return G.vert([x, t.at(x, z) + lift, z], [-dx / q, 1 / q, -dz / q], mat, 0, 0, 0, T.dirt); });
    };
    let last = row(0); for (let i = 1; i < n + (closed ? 1 : 0); i++) { const r = row(i); for (let k = 0; k < 6; k++) G.ix.push(last[k], r[k], last[k + 1], last[k + 1], r[k], r[k + 1]); last = r; }
  };
  return { B, lay, coping, trail };
}

export function streets(K) {
  const { G, rr, rect, ring, strip, lamp, pit } = K;
  const mark = (vert, c, from, to) => {
    const q = (a0, b0, a1, b1, y, m) => vert ? strip(c + b0, a0, c + b1, a1, y, m, T.mark) : strip(a0, c + b0, a1, c + b1, y, m, T.mark);
    q(from, -5.8, to, -4.2, .015, M.lane); q(from, 4.2, to, 5.8, .015, M.lane); for (let s = from + 1; s < to - 2; s += 5) q(s, -.09, s + 2.6, .09, .02, M.paint);
    for (const e of [from - 3.4, to + .6]) for (let k = -5.4; k < 5.2; k += 1.25) q(e, k, e + 2.8, k + .62, .02, M.paint); q(from - .1, .3, from + .25, 4.1, .02, M.paint); q(to - .25, -4.1, to + .1, -.3, .02, M.paint);
  };
  const clear = (x, z) => nearRoute(x, z) > 2 && Math.abs(heightAt(x, z) - WALK) < .05;
  for (let i = 0; i < Math.max(RX.length, RZ.length); i++) for (let j = 0; j < Math.max(RX.length, RZ.length) - 1; j++) for (const v of [true, false]) {
    if (!(v ? hasV(i, j) : hasH(i, j))) continue; const c = (v ? RX : RZ)[i], a = (v ? RZ : RX)[j], b = (v ? RZ : RX)[j + 1];
    if (v) strip(c - 8, a - 6, c + 8, b + 6, 0, M.road, T.asphalt); else strip(a - 6, c - 8, b + 6, c + 8, 0, M.road, T.asphalt);
    mark(v, c, a + 10, b - 10); const at = (s, o) => v ? [c + o, s] : [s, c + o];
    for (let s = a + 18; s <= b - 13; s += 19) { const p = at(s, -7), q = at(s + 9, 7); if (clear(...p)) lamp(p[0], p[1], v ? 1 : 0, v ? 0 : 1); if (clear(...q)) lamp(q[0], q[1], v ? -1 : 0, v ? 0 : -1); }
    for (let s = a + 27; s <= b - 13; s += 19) for (const o of [-7.3, 7.3]) { const p = at(s + (o > 0 ? -8 : 0), o); if (clear(...p) && !inWater(p[0], p[1], 1)) pit(...p); }
    const h = at(rr(a + 12, b - 12), rr(-3, 3)); G.poly(ring(h[0], h[1], () => .42, 12), [], .018, M.metal, T.mark);
  }
}
