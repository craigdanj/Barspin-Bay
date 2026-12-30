// Time of day. Golden hour is the day, After rain is the night, and everything between is a blend of the two.
import { MATS, M } from './geo.js';
import { LAND } from './surface.js';
import * as THREE from '../vendor/three.module.min.js';

const pal = (o, when) => { o = { ...o, ...LAND.colours?.[when] }; // '#rrggbb' or ['#rrggbb', glow]
  const miss = MATS.filter(k => !o[k]); if (miss.length) throw new Error('Palette is missing ' + miss.join(', '));
  return MATS.map(k => { const [h, g] = Array.isArray(o[k]) ? o[k] : [o[k], 0], c = new THREE.Color(h); return [c.r, c.g, c.b, g]; });
};
export const DAY = {
  az: Math.atan2(.74, -.42), sunC: [3.35, 2.2, 1.18], sky: [.42, .46, .56], gnd: [.42, .3, .24], fog: [.81, .47, .30], back: [.42, .56, .58],
  pal: pal({ road: '#6a6268', walk: '#c9b196', curb: '#e6d3b8', paint: '#fff4e0', lane: '#4c8f8b', grass: '#76923f', grass2: '#8ea34a', path: '#d3ab74', water: '#2a8f96', wallA: '#bf5640', wallB: '#e9b28a', wallC: '#f1dfc4', wallD: '#7d9d9c', wallE: '#d7944c', roofDark: '#6f5a5c', roofLight: '#b39d88', trim: '#f2e2c8', glass: '#3a6671', metal: '#a09a96', concrete: '#bba894', ride: '#ff4a3a', wood: '#c08b56', leafA: '#5f8735', leafB: '#d9862c', trunk: '#6f4c39', accA: '#d9483a', accB: '#f0b13a', accC: '#2f7c86', dirt: '#a8744c', lamp: ['#ffe3ae', .6], signA: '#d9483a', signB: '#2f7c86', carA: '#efe6d8', carB: '#4d8791', carC: '#b9493b', black: '#2e2a30', skin: '#c98a62', jersey: '#2340e6', pants: '#26242e', helmet: '#ffffff', frame: '#ff4a3a', rim: '#f5efe4', shoe: '#ffffff', jersey2: '#f0b13a', jersey3: '#6d9438', pedA: '#e9b28a', pedB: '#2f7c86', pedC: '#f1dfc4', stone: '#d9cdb9', taxi: '#f5b72e', head: ['#fff2d0', .6], tail: '#d9382e', tile: '#cd6a45', base: '#8a6250', puff: '#f3dcbc', skateA: '#dd9a6c', skateB: '#d9c8b0', sand: '#e3c48f', court: '#3f8a90', jersey4: '#a24a8c', tyre: '#2e2a30', rims: '#f5efe4', grip: '#ff4a3a', seat: '#2e2a30', kicks: '#ffffff', hair: '#6f4c39', pack: '#2e2a30', beak: '#ff8a1e', candy: '#ff6fa8', tone: '#c98a62' }, 'day')
};
export const NIGHT = {
  sun: [-.42, .78, .55], sunC: [.17, .27, .31], sky: [.075, .125, .15], gnd: [.045, .055, .055], fog: [.0021, .0052, .0048], back: [.045, .105, .115],
  pal: pal({ road: '#3b4245', walk: '#6d7271', curb: '#8c908c', paint: '#d9ddd2', lane: '#2f5a57', grass: '#3f6a45', grass2: '#4d7a4d', path: '#8a7b62', water: '#0c2a2e', wallA: '#8c4a3c', wallB: '#a88a72', wallC: '#b3ab98', wallD: '#5a7472', wallE: '#94673f', roofDark: '#363b3e', roofLight: '#62686a', trim: '#aeb0a6', glass: '#22383c', metal: '#7e8786', concrete: '#7d8280', ride: ['#3dffb0', 1], wood: '#8a6847', leafA: '#3a6a3c', leafB: '#8a6a2e', trunk: '#4a382c', accA: '#c4402f', accB: '#d99a2e', accC: '#2a7a72', dirt: '#6d5240', lamp: ['#ffc27a', 5], signA: ['#ff4a30', 2.6], signB: ['#38f0c0', 1.9], carA: '#c9cdca', carB: '#3f6c78', carC: '#8d3329', black: '#15191a', skin: '#c08a66', jersey: ['#f4ffe0', .32], pants: '#2b3134', helmet: ['#ffffff', .3], frame: ['#3dffb0', .7], rim: ['#ffffff', .35], shoe: '#ffffff', jersey2: ['#ffb23d', .22], jersey3: ['#ff6a4a', .22], pedA: '#b7a58c', pedB: '#4d7f86', pedC: '#c25a45', stone: '#7f8480', taxi: '#d9a52c', head: ['#f4fff2', 5], tail: ['#ff2c1a', 4], tile: '#7a4636', base: '#0b1211', puff: '#cfe6e2', skateA: '#5b8580', skateB: '#8b918e', sand: '#8f8064', court: '#2f5f63', jersey4: ['#c08cff', .22], tyre: '#2e2a30', rims: '#f5efe4', grip: '#ff4a3a', seat: '#2e2a30', kicks: '#ffffff', hair: '#6f4c39', pack: '#2e2a30', beak: '#ff8a1e', candy: '#ff6fa8', tone: '#c98a62' }, 'night')
};
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export const nightAt = h => h < 12 ? 1 - step(4.8, 6.6, h) : step(18.2, 20.2, h);
export const SPEED = 24 / 720; // game hours per second: a full day takes 12 minutes

const out = { sun: new THREE.Vector3(), sunC: [0, 0, 0], pal: Array.from({ length: 72 }, () => new THREE.Vector4()) };
// Everything the renderer needs for a clock time, 0 to 24.
// rain: 1 for a night of rain, 0 for a clear one.
// look: from dress() in wardrobe.js, the colours the rider chose
const GLOW = { frame: .7, grip: .7, jersey: .34, helmet: .34, rims: .3, kicks: .12, pack: .06, pants: .05, seat: .05, hair: .05, tone: .03, tyre: .04 }; // how much each lights up at night
export function skyAt(h, look, rain = 1) {
  const n = nightAt(h), dusk = 4 * n * (1 - n), day = Math.min(1, Math.max(0, (h - 5) / 14.5));
  out.n = n; out.lamps = step(.3, .75, n); out.wet = step(.4, .95, n) * rain; out.rain = step(.55, 1, n) * rain;
  if (n < .5) { // the sun drifts across the golden side of the sky and sinks
    const az = DAY.az + (.5 - day) * .9, el = mix(.3, .6, Math.sin(Math.PI * day)) * (1 - n * .8), k = Math.pow(1 - 2 * n, .8), low = 1 - Math.sin(Math.PI * day);
    out.sun.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); out.sunC = [DAY.sunC[0] * k, DAY.sunC[1] * k * (1 - low * .14 - n * .5), DAY.sunC[2] * k * (1 - low * .3 - n * .7)];
  } else { out.sun.set(...NIGHT.sun).normalize(); out.sunC = NIGHT.sunC.map(v => v * (2 * n - 1)); }
  out.sky = mix3(DAY.sky, NIGHT.sky, n).map((v, i) => v + dusk * [.07, .03, .13][i]); out.gnd = mix3(DAY.gnd, NIGHT.gnd, n); out.fog = mix3(DAY.fog, NIGHT.fog, n).map((v, i) => v + dusk * [.02, -.03, .06][i]); out.back = mix3(DAY.back, NIGHT.back, n).map((v, i) => v + dusk * [.1, .0, .1][i]);
  DAY.pal.forEach((d, i) => { const q = NIGHT.pal[i]; out.pal[i].set(mix(d[0], q[0], n), mix(d[1], q[1], n), mix(d[2], q[2], n), mix(d[3], q[3], out.lamps)); });
  if (look) { look.rgb ??= Object.entries(look.c).map(([k, c]) => [k, new THREE.Color(c)]); for (const [k, c] of look.rgb) out.pal[M[k]].set(c.r, c.g, c.b, out.lamps * GLOW[k]); }
  return out;
}
