// Controls. Touch first: ride with a thumb on the left, hop and flick tricks on the right. Keys, mouse and gamepads work too.
import { clamp } from './ride.js';
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
// Screen directions to map directions: the city is turned 45 degrees under the camera.
const toYaw = (x, y) => Math.atan2((x - y) * Math.SQRT1_2, (-x - y) * Math.SQRT1_2);
export const FLICK = { tap: 0, down: 1, right: 2, left: 3, up: 4 };

export class Input {
  constructor(stage, act) {
    this.act = act; this.keys = new Set(); this.stick = null; this.pad = null; this.mouse = null; this.live = false; this.btn = {}; this.R = 52; const $ = id => document.getElementById(id), base = $('stick'), knob = $('knob');
    const canvas = $('view'), at = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top, b.width]; };
    canvas.addEventListener('pointerdown', e => {
      if (!this.live) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { } const [x, y, w] = at(e); if (e.pointerType === 'mouse') { if (e.button === 0) this.mouse = [x, y]; return; } document.body.classList.add('touch');
      if (x < w * .46) { if (this.stick) return; this.stick = { id: e.pointerId, x, y, dx: 0, dy: 0 }; base.style.left = x + 'px'; base.style.top = y + 'px'; base.classList.add('on'); knob.style.transform = ''; }
      else if (!this.pad) { this.pad = { id: e.pointerId, x, y, t: performance.now(), hopped: act.hop(), used: false }; }
    });
    canvas.addEventListener('pointermove', e => {
      const [x, y] = at(e); if (this.mouse && e.pointerType === 'mouse') this.mouse = [x, y];
      const s = this.stick; if (s && s.id === e.pointerId) { let dx = x - s.x, dy = y - s.y; const l = Math.hypot(dx, dy), R = this.R; if (l > R * 1.5) { s.x += dx * (1 - R * 1.5 / l); s.y += dy * (1 - R * 1.5 / l); base.style.left = s.x + 'px'; base.style.top = s.y + 'px'; } const k = Math.min(1, R / (l || 1)); s.dx = dx * k / R; s.dy = -dy * k / R; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
      const p = this.pad; if (p && p.id === e.pointerId) { const dx = x - p.x, dy = y - p.y; if (Math.hypot(dx, dy) > 26) { const k = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; if (act.trick(FLICK[k], !p.used)) p.used = true; p.x = x; p.y = y; } }
    });
    const up = e => { if (e.pointerType === 'mouse') this.mouse = null; if (this.stick?.id === e.pointerId) this.rest(); const p = this.pad; if (p?.id === e.pointerId) { if (!p.used && !p.hopped && performance.now() - p.t < 260) act.trick(FLICK.tap); this.pad = null; } }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, up); canvas.addEventListener('contextmenu', e => e.preventDefault());
    $('boost').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); act.boost(); });
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) act.pause(); return; } if (!this.live) return; if (KEYS[e.code] || e.code === 'Space') e.preventDefault(); if (e.repeat) return; document.body.classList.remove('touch'); this.keys.add(e.code); if (e.code === 'Space') act.hop(); if (e.code.startsWith('Shift')) act.boost(); if (e.code === 'KeyM') act.map(); if (e.code === 'KeyE' || e.code === 'Enter') act.go(); const k = +e.key; if (k >= 1 && k <= 5) act.trick(k - 1); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear());
  }
  rest() { this.stick = null; const b = document.getElementById('stick'); b.classList.remove('on'); b.style.left = b.style.top = b.firstElementChild.style.transform = ''; }
  clear() { this.keys.clear(); this.pad = this.mouse = null; this.rest(); }
  press(p, i, f) { const v = !!p.buttons[i]?.pressed; if (v && !this.btn[i]) f(); this.btn[i] = v; }
  read(hero, view) {
    const p = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g?.connected && g.mapping === 'standard') : null; let x = 0, y = 0;
    if (p) { this.press(p, 9, () => this.act.pause()); if (this.live) { this.press(p, 0, () => this.act.hop()); this.press(p, 7, () => this.act.boost()); this.press(p, 8, () => this.act.map()); this.press(p, 2, () => this.act.go()); this.press(p, 3, () => this.act.trick(0)); const rx = p.axes[2] || 0, ry = p.axes[3] || 0, l = Math.hypot(rx, ry); if (l > .7 && !this.flicked) { this.flicked = true; this.act.trick(FLICK[Math.abs(rx) > Math.abs(ry) ? (rx > 0 ? 'right' : 'left') : ry > 0 ? 'down' : 'up']); } else if (l < .4) this.flicked = false; if (Math.hypot(p.axes[0], p.axes[1]) > .2) { x = p.axes[0]; y = -p.axes[1]; } } }
    if (!this.live) return { yaw: null, v: 0 }; for (const k of this.keys) if (KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; }
    if (this.stick && Math.hypot(this.stick.dx, this.stick.dy) > .18) { x = this.stick.dx; y = this.stick.dy; }
    const l = Math.min(1, Math.hypot(x, y)); if (l > .05) return { yaw: toYaw(x, y), v: clamp(3 + (l - .15) * 12.5, 3, 12.5) };
    if (this.mouse) { const [gx, gz] = view.ground(this.mouse[0], this.mouse[1], hero.y), dx = gx - hero.x, dz = gz - hero.z, d = Math.hypot(dx, dz); if (d > .9) return { yaw: Math.atan2(dx, dz), v: Math.min(12.5, 3 + d * 1.3) }; }
    return { yaw: null, v: 0 };
  }
}
