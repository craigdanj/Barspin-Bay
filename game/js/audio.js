// Every sound is made here as it plays, so there are no sound files to load.
import { LAND } from './surface.js';
export class Sound {
  constructor() { this.on = true; }
  wake() { // browsers and phones only allow sound after a touch
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    const loop = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.out); s.start(0, Math.random()); return { b, g: g.gain, f: b.frequency }; };
    this.tyre = loop('bandpass', 420, .7); this.wind = loop('highpass', 1400, .3); this.scrape = loop('bandpass', 2600, 5); this.scrape2 = loop('bandpass', 5200, 8); this.rain = loop('highpass', 2400, .2); this.city = loop('lowpass', 160, .4); this.fall = loop('lowpass', 1100, .3); this.next = 0; this.bird = this.cricket = 0;
  }
  mute(v) { this.on = !v; if (this.c) this.out.gain.setTargetAtTime(v ? 0 : .8, this.c.currentTime, .05); }
  tone(f, len, vol, o = {}) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + (o.at || 0), s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(g).connect(this.out); s.start(t); s.stop(t + len + .02); }
  hiss(f, len, vol, o = {}) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = o.type || 'bandpass'; b.Q.value = o.q ?? 1; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + len + .02); }
  // Loops that follow the ride, called every frame
  ride(r, sky, dt, quiet) {
    const c = this.c; if (!c) return; const t = c.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .06), go = quiet ? 0 : 1, roll = go && !r.air && !r.grind && !r.down && !r.sink ? Math.min(1, r.v / 13) : 0;
    set(this.tyre.g, roll * roll * .2 * (1 + sky.wet * .8)); set(this.tyre.f, 260 + r.v * 34 + sky.wet * 900); set(this.wind.g, go * Math.max(0, r.v - 8) * .0045); set(this.scrape.g, go && r.grind ? .3 : 0); set(this.scrape.f, 2100 + r.v * 70); set(this.scrape2.g, go && r.grind ? .14 : 0); set(this.rain.g, sky.rain * .05); set(this.city.g, LAND.hills ? 0 : .1); if (LAND.falls) { let d = 99; for (const f of LAND.falls) d = Math.min(d, Math.hypot(f.b[0] - r.x, f.b[2] - r.z)); set(this.fall.g, .34 * Math.exp(-d / 17)); }
    if (roll && !r.pedal && r.v > 1.5) { this.next -= dt * r.v * 3.4; if (this.next <= 0) { this.next = 1; this.hiss(5200, .012, .05, { q: 4 }); } }
    this.bird -= dt; if (sky.n < .2 && this.bird < 0) { this.bird = 2 + Math.random() * 6; const f = 2600 + Math.random() * 1700; for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) this.tone(f * (1 + Math.random() * .2), .09, .014, { at: i * .13, to: f * 1.35 }); }
    this.cricket -= dt; if (sky.n > .25 && sky.rain < .6 && this.cricket < 0) { this.cricket = .7 + Math.random(); for (let i = 0; i < 4; i++) this.tone(4300, .035, .008, { at: i * .05, type: 'triangle' }); }
  }
  play(k, e) {
    const T = (...a) => this.tone(...a), Hs = (...a) => this.hiss(...a), seq = (l, len, vol, gap, o) => l.forEach((f, i) => T(f, len, vol, { ...o, at: i * gap }));
    ({
      hop: () => { Hs(500, .14, .16, { to: 1500 }); T(150, .08, .14, { to: 90 }); }, jump: () => Hs(700, .28, .1, { to: 2200 }), trick: () => Hs(1200, .22, .13, { to: 3400, q: 2 }), boost: () => { Hs(300, .7, .28, { to: 2600, q: .8 }); T(110, .5, .12, { to: 330, type: 'sawtooth' }); },
      land: () => { const v = Math.min(1, e.air); T(120, .16, .4 * v, { to: 48 }); Hs(380, .12, .3 * v); if (e.tricks.length) T(660, .2, .07, { type: 'triangle' }); }, bump: () => { T(170, .1, .3, { to: 80, type: 'triangle' }); Hs(900, .07, .2); },
      grind: () => { T(1750, .22, .1, { type: 'triangle' }); T(2630, .3, .07); Hs(3000, .08, .25); }, grindEnd: () => T(1300, .12, .05), crash: () => { T(90, .3, .5, { to: 40 }); for (let i = 0; i < 5; i++) { Hs(1500 + i * 700, .1, .26, { at: i * .07 }); T(900 + i * 330, .12, .07, { at: i * .08, type: 'triangle' }); } }, splash: () => { Hs(900, .6, .45, { to: 300, q: .5 }); Hs(3000, .35, .2, { at: .05 }); },
      strip: () => { Hs(400, .4, .2, { to: 3000, q: .9 }); T(220, .3, .08, { to: 660, type: 'sawtooth' }); }, vent: () => { Hs(250, .9, .4, { to: 1800, q: .6 }); T(90, .5, .2, { to: 240 }); }, loop: () => { Hs(500, 1.3, .22, { to: 2400, q: 1.2 }); T(260, 1.2, .06, { to: 520, type: 'triangle' }); },
      token: () => seq([988, 1319], .22, .12, .07), spot: () => seq([523, 659, 784], .5, .08, .1, { type: 'triangle' }), gap: () => seq([523, 784, 1047, 1319], .5, .11, .08, { type: 'triangle' }), kit: () => seq([392, 523, 659, 784, 1047], .6, .1, .09, { type: 'triangle' }), gate: () => T(880, .12, .08, { type: 'triangle' }), lap: () => seq([880, 1175], .2, .1, .1, { type: 'triangle' }),
      count: () => T(e > 0 ? 440 : 880, e > 0 ? .16 : .5, .16, { type: 'triangle' }), begin: () => seq([392, 523], .2, .1, .1, { type: 'triangle' }), result: () => e.win ? seq([523, 659, 784, 1047], .7, .13, .12, { type: 'triangle' }) : seq([392, 330, 262], .5, .1, .16, { type: 'triangle' }), bank: () => seq([659, 988], .22, .07, .06, { type: 'triangle' }), lost: () => T(220, .3, .1, { to: 110, type: 'triangle' }), dodge: () => { for (const f of [2093, 3136]) { T(f, .3, .05); T(f, .3, .05, { at: .12 }); } }, tap: () => T(520, .05, .08, { type: 'triangle' }), arrive: () => seq([659, 784], .3, .1, .1)
    })[k]?.();
  }
}
