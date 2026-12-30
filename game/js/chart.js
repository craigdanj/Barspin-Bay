// The full map: a flat picture of the whole town to drag, zoom and tap. Up on the map is up on the screen while riding.
import * as THREE from '../vendor/three.module.min.js';
import { M } from './geo.js';
import { LAND, RX, RZ, HALF, hasV, hasH, RAILS, PADS, LOOPS } from './surface.js';
import { ROUTES } from './routes.js';
import { JOBS, SPOTS, GAPS, TOKENS } from './content.js';
import { DAY, NIGHT } from './sky.js';

const HALFMAP = LAND.half ?? 240, Q = Math.SQRT1_2, FONT = 'Gabarito,ui-rounded,"SF Pro Rounded",system-ui,sans-serif', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const MARK = { race: '⚑', run: '■', jam: '★' };

// Draws the town flat, in metres. The caller sets the scale. fine: also draw what only shows up close.
export function ground(g, night, foot, fine) {
  const P = (night ? NIGHT : DAY).pal, col = m => '#' + new THREE.Color(...P[M[m]].slice(0, 3)).getHexString(), box = (x0, z0, x1, z1, m) => { g.fillStyle = col(m); g.fillRect(x0, z0, x1 - x0, z1 - z0); };
  const blob = (l, m) => { g.fillStyle = col(m); g.beginPath(); for (const p of l) g.lineTo(p[0], p[1]); g.fill(); }, line = (l, w, m) => { g.strokeStyle = col(m); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const p of l) g.lineTo(p[0], p[1]); g.stroke(); };
  const streets = () => {
    for (let i = 0; i < RX.length; i++) for (let j = 0; j < RZ.length; j++) { if (hasV(i, j)) box(RX[i] - HALF, RZ[j] - HALF, RX[i] + HALF, RZ[j + 1] + HALF, 'road'); if (hasH(j, i)) box(RX[i] - HALF, RZ[j] - HALF, RX[i + 1] + HALF, RZ[j] + HALF, 'road'); }
    if (!fine) return; g.setLineDash([2.6, 2.4]); for (let i = 0; i < RX.length; i++) for (let j = 0; j < RZ.length; j++) { if (hasV(i, j)) line([[RX[i], RZ[j] + 10], [RX[i], RZ[j + 1] - 10]], .3, 'paint'); if (hasH(j, i)) line([[RX[i] + 10, RZ[j]], [RX[i + 1] - 10, RZ[j]]], .3, 'paint'); } g.setLineDash([]);
  };
  LAND.paint({ box, blob, line, streets }); for (const k of LAND.trails ?? []) { const l = ROUTES[k].map(p => [p.x, p.z]); if (ROUTES[k].closed) l.push(l[0]); line(l, 5, 'dirt'); }
  for (const [x, z, w, d, h] of foot) if (h > 3) { box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 'roofDark'); if (fine) box(x - w / 2 + .7, z - d / 2 + .7, x + w / 2 - .7, z + d / 2 - .7, 'roofLight'); }
  for (const [x, z, w, d, h] of foot) if (h < 2.7 && h > .9) box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 'ride');
  for (const p of PADS) { g.save(); g.translate(p.x, p.z); g.rotate(-p.rot); box(-p.w / 2, -p.d / 2, p.w / 2, p.d / 2, 'black'); line(p.up ? [[-1, 0], [1, 0]] : [[-1.3, -1], [0, .8], [1.3, -1]], .7, 'ride'); g.restore(); }
  for (const l of LOOPS) line([[l.x - l.s * l.r, l.z - l.c * l.r], [l.x + l.s * l.r + l.c * l.shift, l.z + l.c * l.r - l.s * l.shift]], 2.4, 'accA');
  if (fine) for (const r of RAILS) line([[r.a[0], r.a[2]], [r.b[0], r.b[2]]], .45, 'ride');
}

export class Chart {
  constructor(canvas, foot, pick) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.foot = foot; this.onPick = pick; this.x = this.z = 0; this.s = 1.6; this.at = new Map(); this.hits = []; this.picked = null; this.dirty = true; this.show = { jobs: true, gaps: true, places: true, tokens: false };
    const pos = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch { } const p = pos(e); this.at.set(e.pointerId, p); this.tap = this.at.size === 1 ? { p, far: 0 } : null; });
    canvas.addEventListener('pointermove', e => {
      const was = this.at.get(e.pointerId); if (!was) return; const now = pos(e), others = [...this.at.entries()].filter(q => q[0] !== e.pointerId);
      if (!others.length) { if (this.tap) { this.tap.far = Math.max(this.tap.far, Math.hypot(now[0] - this.tap.p[0], now[1] - this.tap.p[1])); if (this.tap.far < 7) return; } this.pan(now[0] - was[0], now[1] - was[1]); }
      else { const o = others[0][1], d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]), m0 = [(was[0] + o[0]) / 2, (was[1] + o[1]) / 2], m1 = [(now[0] + o[0]) / 2, (now[1] + o[1]) / 2]; this.zoom(d1 / Math.max(20, d0), ...m0); this.pan(m1[0] - m0[0], m1[1] - m0[1]); }
      this.at.set(e.pointerId, now);
    });
    for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => { if (!this.at.delete(e.pointerId)) return; const t = this.tap; this.tap = null; if (k === 'pointerup' && t && t.far < 7) this.press(...t.p); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) this.zoom(Math.exp(-clamp(e.deltaY, -80, 80) * (e.ctrlKey ? .012 : .004)), ...p); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) this.pan(...k); else if (e.key === '+' || e.key === '=') this.zoom(1.4); else if (e.key === '-') this.zoom(1 / 1.4); else return; e.preventDefault(); });
  }
  // The part of the screen the card does not cover, and the zoom that fits the whole map into it
  size() { const b = this.c.getBoundingClientRect(), side = document.getElementById('card').getBoundingClientRect(); this.W = b.width; this.H = b.height; this.cx = (side.width ? side.left - b.left : b.width) / 2; this.cy = b.height / 2; this.min = Math.min(this.H, this.cx * 2) / (HALFMAP * 2.92); }
  open(hero) { this.at.clear(); this.picked = null; this.size(); this.s = Math.max(this.min, this.H / 230); this.x = hero.x; this.z = hero.z; this.dirty = true; }
  pan(dx, dy) { this.x -= (dx + dy) * Q / this.s; this.z -= (dy - dx) * Q / this.s; this.hold(); }
  hold() { const m = HALFMAP * clamp((this.s / this.min - 1) * 1.2, 0, 1); this.x = clamp(this.x, -m, m); this.z = clamp(this.z, -m, m); this.dirty = true; } // zoomed right out, the map sits in the middle
  // Zoom while the point under the fingers stays put
  zoom(k, px = this.cx, py = this.cy) { const s = clamp(this.s * k, this.min, 9), a = px - this.cx, b = py - this.cy, d = 1 / this.s - 1 / s; this.x += (a + b) * Q * d; this.z += (b - a) * Q * d; this.s = s; this.hold(); }
  put(x, z) { x -= this.x; z -= this.z; return [this.cx + (x - z) * Q * this.s, this.cy + (x + z) * Q * this.s]; }
  press(px, py) { let best = null, m = 30; for (const h of this.hits) { const d = Math.hypot(h.p[0] - px, h.p[1] - py) - (h.kind === 'jobs' ? 5 : 0); if (d < m) { m = d; best = h; } } this.picked = best && { kind: best.kind, i: best.i }; this.dirty = true; this.onPick(this.picked); }
  is(kind, i) { return this.picked?.kind === kind && this.picked.i === i; }

  draw(game) {
    const night = game.night; if (!this.dirty && night === this.wasNight) return; this.dirty = false; this.wasNight = night; this.size(); this.s = Math.max(this.s, this.min);
    const g = this.g, r = Math.min(2.5, devicePixelRatio || 1), W = Math.round(this.W * r), H = Math.round(this.H * r), s = this.s, F = game.found, css = getComputedStyle(document.body), ink = css.getPropertyValue('--ink').trim(), card = css.getPropertyValue('--card').trim(), hot = css.getPropertyValue('--hot').trim(), hotInk = css.getPropertyValue('--hotInk').trim(), gold = '#f4b52e';
    if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = LAND.beyond?.[+game.night] ?? css.getPropertyValue('--sea').trim(); g.fillRect(0, 0, this.W, this.H);
    g.save(); g.translate(this.cx, this.cy); g.rotate(Math.PI / 4); g.scale(s, s); g.translate(-this.x, -this.z); g.beginPath(); g.rect(-240, -240, 480, 480); g.clip(); ground(g, night, this.foot, s > 1.3); g.restore();
    this.hits = []; const full = [], hit = (kind, i, p) => this.hits.push({ kind, i, p }), disc = (p, rad, fill, edge = card, w = 3) => { g.beginPath(); g.arc(p[0], p[1], rad, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = edge; g.stroke(); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // A name goes under its marker, unless something is already written there
    const label = (t, p, size, o = {}) => { g.font = `${o.bold ? 800 : 600} ${size}px ${FONT}`; const w = g.measureText(t).width + 8, y = p[1] + (o.dy ?? 0), b = [p[0] - w / 2, y - size * .65, p[0] + w / 2, y + size * .65]; if (b[2] < 0 || b[0] > this.W || b[3] < 0 || b[1] > this.H || !o.force && full.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return; full.push(b); g.lineWidth = 4.5; g.strokeStyle = card; g.strokeText(t, p[0], y); g.fillStyle = ink; g.globalAlpha = o.dim ? .72 : 1; g.fillText(t, p[0], y); g.globalAlpha = 1; }, take = (p, d) => full.push([p[0] - d, p[1] - d, p[0] + d, p[1] + d]);

    if (this.show.tokens) TOKENS.forEach((t, i) => { if (!F.tokens.includes(i)) { const p = this.put(t.x, t.z); disc(p, clamp(s * 1.6, 3.5, 8), gold, '#3a2408', 1.5); hit('tokens', i, p); } });
    if (this.show.gaps) GAPS.forEach((q, i) => {
      const a = this.put(q.a[0], q.a[1]), b = this.put(q.b[0], q.b[1]), got = F.gaps.includes(i), on = this.is('gaps', i), big = s > 1.1 || on, c = got ? card : hot, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (const [w, k] of [[big ? 8 : 5, got ? ink : card], [big ? 4 : 2.5, c]]) { g.strokeStyle = g.fillStyle = k; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); const h = big ? 9 : 5; g.moveTo(b[0] - (ux - uy * .8) * h, b[1] - (uy + ux * .8) * h); g.lineTo(b[0], b[1]); g.lineTo(b[0] - (ux + uy * .8) * h, b[1] - (uy - ux * .8) * h); g.stroke(); }
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (on) { g.beginPath(); g.arc(m[0], m[1], l / 2 + 12, 0, 7); g.strokeStyle = card; g.lineWidth = 4; g.stroke(); } hit('gaps', i, m); if (big) take(m, 9);
    });
    // Markers that would overlap are pushed apart, so each can be tapped
    const J = this.show.jobs ? JOBS.map(j => this.put(j.x, j.z)) : []; for (let n = 0; n < 6; n++) for (let a = 0; a < J.length; a++) for (let b = 0; b < a; b++) { const dx = J[a][0] - J[b][0] || .1, dy = J[a][1] - J[b][1], l = Math.hypot(dx, dy); if (l < 32) { const k = (32 - l) / l / 2; J[a][0] += dx * k; J[a][1] += dy * k; J[b][0] -= dx * k; J[b][1] -= dy * k; } }
    J.forEach((p, i) => { const j = JOBS[i], won = (game.save.jobs[j.id] || 0) >= 1, open = game.canStart(j), on = this.is('jobs', i); disc(p, on ? 18 : 13, won ? card : open ? hot : '#7c6c6c', won ? hot : card); g.font = `900 ${on ? 20 : 15}px ${FONT}`; g.fillStyle = won ? ink : open ? hotInk : '#fff8ea'; g.fillText(MARK[j.kind], p[0], p[1] + 1); hit('jobs', i, p); take(p, 14); });
    const t = game.target(), h = game.hero, me = this.put(h.x, h.z); if (t) { const p = this.put(t.x, t.z); g.setLineDash([9, 8]); g.lineCap = 'round'; for (const [w, k] of [[7, card], [3.5, hot]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(...me); g.lineTo(...p); g.stroke(); } g.setLineDash([]); g.beginPath(); g.arc(p[0], p[1], 20, 0, 7); g.stroke(); }
    g.save(); g.translate(...me); g.rotate(Math.atan2(Math.sin(h.yaw) - Math.cos(h.yaw), -(Math.sin(h.yaw) + Math.cos(h.yaw)))); g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 7); g.lineTo(-12, 13); g.closePath(); g.lineWidth = 6; g.strokeStyle = '#15171c'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore(); take(me, 12);

    const P = this.picked; if (P?.kind === 'jobs') label(JOBS[P.i].name, J[P.i], 16, { bold: 1, dy: 31, force: 1 }); if (P?.kind === 'gaps') { const q = GAPS[P.i]; label(q.name, this.put((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2), 16, { bold: 1, dy: 24, force: 1 }); }
    if (this.show.places) SPOTS.forEach((q, i) => { const p = this.put(q.x, q.z), got = F.spots.includes(i), on = this.is('places', i); disc(p, on ? 8 : 4.5, got ? ink : card, got ? card : ink, 2); hit('places', i, p); label(q.name, p, on ? 17 : s > 1.1 ? 15 : 12.5, { bold: 1, dy: on ? 19 : 14, force: on, dim: !got }); });
    if (s > 2) J.forEach((p, i) => label(JOBS[i].name, p, 13, { dy: 24 })); if (s > 2 && this.show.gaps) GAPS.forEach((q, i) => label(q.name, this.put((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2), 13, { dy: 18, dim: 1 }));
  }
}
