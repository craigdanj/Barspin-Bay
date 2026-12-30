// Tracks the bike rides on by itself, any way up: coasters, corkscrews and the globe of death.
// A Path is steered like a pen: straight on, round a bend, up a climb, over a loop. It leaves a frame every half metre.
export const STEP = .5;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ease = t => t * t * (3 - 2 * t), PI2 = Math.PI * 2;

export class Path {
  constructor(x, y, z, yaw) { this.p = [x, y, z]; this.yaw = yaw; this.pitch = 0; this.bank = 0; this.out = []; this.mark(); }
  get f() { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c]; }
  get side() { return [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; }
  mark() { const s = Math.sin(this.pitch), u = [-Math.sin(this.yaw) * s, Math.cos(this.pitch), -Math.cos(this.yaw) * s], r = this.side, c = Math.cos(this.bank), b = Math.sin(this.bank); this.out.push({ p: [...this.p], u: u.map((v, i) => v * c + r[i] * b) }); }
  go(len, turn) { const n = Math.max(1, Math.round(len / STEP)); for (let i = 0; i < n; i++) { turn?.((i + .5) / n, n); const f = this.f; this.p = this.p.map((v, k) => v + f[k] * len / n); turn?.((i + 1) / n, 0); this.mark(); } return this; }
  line(len) { return this.go(len); }
  tilt(to, r) { const a = this.pitch; return this.go(Math.abs(to - a) * r, t => { this.pitch = a + (to - a) * t; }); }
  // Up or down by dh, at the given steepness, rounded off at both ends
  climb(dh, steep, r) { const a = Math.sign(dh) * steep, left = Math.abs(dh) - 2 * r * (1 - Math.cos(steep)); this.tilt(a, r); if (left > .1) this.line(left / Math.sin(steep)); return this.tilt(0, r); }
  // A banked bend, falling or rising by dh on the way
  bend(turn, r, dh = 0, lean = .8) { const a = this.yaw, y = this.p[1], len = Math.abs(turn) * r; this.go(len, t => { this.yaw = a + turn * t; this.bank = Math.sign(turn) * lean * Math.min(1, 5 * t, 5 * (1 - t)); this.p[1] = y + dh * ease(t); }); this.bank = 0; return this; }
  loop(r, shift) { const s = this.side; let was = 0; this.go(PI2 * r, t => { this.pitch = PI2 * t; this.p = this.p.map((v, i) => v + s[i] * shift * (t - was)); was = t; }); this.pitch = 0; return this; }
  // A corkscrew: the wheels wind round a line rad metres above the track
  roll(len, turns, rad) {
    const f = this.f, s = this.side, o = [...this.p], n = Math.round(len / STEP * Math.max(1, Math.hypot(1, PI2 * turns * rad / len)));
    for (let i = 1; i <= n; i++) { const t = i / n, a = PI2 * turns * (t * .3 + ease(t) * .7), u = [s[0] * Math.sin(a), Math.cos(a), s[2] * Math.sin(a)]; this.p = o.map((v, k) => v + f[k] * len * t + (k === 1 ? rad : 0) - u[k] * rad); this.out.push({ p: [...this.p], u }); }
    this.p = o.map((v, k) => v + f[k] * len); return this;
  }
  // Loops inside a ball, each one turned a little from the last
  globe(r, loops, turn) { const o = [this.p[0], this.p[1] + r, this.p[2]], a0 = this.yaw, n = Math.round(PI2 * r * loops / STEP); for (let i = 1; i <= n; i++) { const t = i / n, a = PI2 * loops * t, y = a0 + turn * t, s = Math.sin(a), u = [-s * Math.sin(y), Math.cos(a), -s * Math.cos(y)]; this.out.push({ p: o.map((v, k) => v - u[k] * r), u }); } this.yaw = a0 + turn; this.p = [o[0], o[1] - r, o[2]]; return this; }
  // Finished frames: place p, up u, forward f and right-hand side x, with the distance d along the track
  done() {
    const l = this.out; let d = 0; l.forEach((q, i) => {
      const a = l[Math.max(0, i - 1)].p, b = l[Math.min(l.length - 1, i + 1)].p; let f = b.map((v, k) => v - a[k]), m = Math.hypot(...f) || 1; f = f.map(v => v / m); const k = q.u[0] * f[0] + q.u[1] * f[1] + q.u[2] * f[2]; let u = q.u.map((v, i) => v - f[i] * k); m = Math.hypot(...u) || 1; q.u = u.map(v => v / m); q.f = f; q.x = cross(q.u, f);
      if (i) d += Math.hypot(...q.p.map((v, k) => v - l[i - 1].p[k])); q.d = d; }); return l;
  }
}
// Where the track is after s metres
export function along(T, s) {
  const l = T.l; let a = 0, b = l.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l[m].d <= s) a = m; else b = m; }
  const A = l[a], B = l[b], t = Math.min(1, Math.max(0, (s - A.d) / (B.d - A.d || 1))), mix = k => A[k].map((v, i) => v + (B[k][i] - v) * t), unit = v => { const m = Math.hypot(...v) || 1; return v.map(q => q / m); }, u = unit(mix('u')), f = unit(mix('f')); return { p: mix('p'), u, f, x: cross(u, f) };
}
