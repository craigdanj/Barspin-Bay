// The lie of the land in Pandemonium Park: an island amusement park that riders have taken over.
import { boxDist } from '../../shape.js';
import { ROUTES } from './routes.js';
import { ARMS, OCTO } from './octopus.js';

export const E = 172; // from the middle to the edge of the island
export const POOL = [-76, -140, 30, 34, 8], LAGOON = [134, 68, 48, 116, 16]; // x, z, width, length, corner
// The line of loops runs from left to right across the screen. u is metres along it, S is x + z.
export const on = (u, S = -78) => [(u * Math.SQRT2 + S) / 2, (S - u * Math.SQRT2) / 2];

/* ---------- the spine ramp and the pump track ---------- */
const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const SPINE = { x0: 46, z0: -14, x1: 102, z1: 34 };
export const spineY = (x, z) => { const a = Math.abs(x - 74), H = 3.6, h = a < 1 ? H : a < 9 ? H * Math.pow(1 - (a - 1) / 8, 1.8) : a < 14 ? 0 : a < 22 ? H * Math.pow((a - 14) / 8, 1.8) : a < 24 ? H : H * Math.max(0, 28 - a) / 4; return h * smooth(Math.min(z + 14, 34 - z) / 6); };
export const PUMP = { x0: 30, z0: 42, x1: 102, z1: 86 };
export function pumpY(x, z) { // rollers down the straights, berms round the ends, a volcano in the middle
  const r = ROUTES.pump; let m = 1e9, k = 0; for (let i = 0; i < r.length; i++) { const d = (r[i].x - x) ** 2 + (r[i].z - z) ** 2; if (d < m) { m = d; k = i; } } m = Math.sqrt(m);
  const end = x < 49 ? 49 - x : x > 83 ? x - 83 : 0, out = Math.hypot(end, z - 64) - 13, roll = .34 * (1 - Math.cos((x - 49) / 34 * 5 * 6.2832)) * (x > 49 && x < 83 ? 1 : 0) * smooth((4.6 - m) / 1.6), berm = end && out > .4 ? 1.7 * Math.pow(Math.min(1, (out - .4) / 3.4), 1.6) * smooth(end / 5) * smooth((6.6 - out) / 2.6) : 0;
  return Math.max(roll, berm, 3 * Math.pow(Math.max(0, 1 - Math.max(0, Math.hypot(x - 66, z - 64) - 1.4) / 7.6), 1.5));
}

const inWater = (x, z, m = 0) => boxDist(x, z, 0, 0, E * 2, E * 2, 16) > -m || boxDist(x, z, ...POOL) < m || boxDist(x, z, ...LAGOON) < m;
export default {
  roads: { X: [], Z: [], noV: new Set(), noH: new Set() }, half: 180,
  cars: 0, people: 34, joined: [], walks: [[24, 37, 108, 91], [-47, 110, 7, 163], [104, -8, 164, 134], [-31, -27, 47, 57], [-104, 44, -56, 84]],
  start: [10, 36, Math.PI * 1.22], demo: 20, rivals: [['lap', .3], ['pump', .2], ['lap', .65]],
  lift: 13.5, follow: .92, inWater, islet: () => false,
  // Bubblegum, sunshine and sea
  colours: {
    day: { walk: '#e6cba6', path: '#f2dcb4', curb: '#fff0d8', concrete: '#d8c3ae', accA: '#f0568a', accB: '#ffc42e', accC: '#1d9fa6', skateA: '#7d5bc4', skateB: '#c58be0', court: '#37b6b8', stone: '#e3c7a4', wallA: '#e8667a', wallB: '#ffb27a', wallC: '#fff0d2', wallD: '#5d9fc4', wallE: '#f0a63a', roofDark: '#6a4a78', roofLight: '#d9a8b8', dirt: '#b87148', grass: '#83a83e', water: '#1f9aa8', wood: '#cf9a5c' },
    night: { walk: '#746d72', path: '#8a8072', accA: '#c23a70', accB: '#e0a42e', accC: '#1f7f88', skateA: '#4e3a8c', skateB: '#7d5a9c', court: '#1f6a74', stone: '#837a78', wallA: '#94404e', wallB: '#a87252', wallD: '#3c6884', wallE: '#9c6a2c', roofDark: '#3c3048', roofLight: '#76606c', dirt: '#6e4a3a' }
  },
  paint({ box, blob, line }) {
    box(-240, -240, 240, 240, 'water'); box(-E, -E, E, E, 'walk'); const oval = (x, z, r, m) => blob(Array.from({ length: 40 }, (_, i) => [x + Math.cos(i / 6.366) * r, z + Math.sin(i / 6.366) * r]), m);
    line(ROUTES.lap.map(p => [p.x, p.z]).concat([[ROUTES.lap[0].x, ROUTES.lap[0].z]]), 7, 'path'); box(-24, -20, 40, 50, 'court'); box(32, 92, 88, 160, 'skateA'); box(PUMP.x0, PUMP.z0, PUMP.x1, PUMP.z1, 'grass'); line(ROUTES.pump.map(p => [p.x, p.z]).concat([[49, 51]]), 5, 'dirt'); oval(66, 64, 7, 'dirt'); oval(66, 64, 2, 'accB');
    box(37, -118, 133, -22, 'court'); for (const l of ARMS) { line(l, 7.6, 'skateB'); line(l, 4, 'skateA'); } oval(OCTO.x, OCTO.z, OCTO.r, 'skateB'); oval(OCTO.x, OCTO.z, OCTO.r - 5, 'skateA');
    box(46, -14, 102, 34, 'accB'); for (const x of [60, 88]) box(x - 3, -12, x + 3, 32, 'accC'); box(-36, 122, -4, 154, 'accA'); box(-34, 124, -6, 152, 'black');
    for (const [x, z, w, d] of [POOL, LAGOON]) box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 'water'); oval(-76, -140, 6, 'accB'); oval(80, -140, 11, 'accA'); oval(80, -140, 7, 'curb'); oval(80, -140, 3, 'accA');
    line([[-126, 152], [-126, 100], [-131, 92], [-131, 49], [-138, 39], [-149, 41], [-152, 50], [-146, 59], [-137, 59], [-128, 51]], 3, 'accA'); line([[-44, 84], [-81, 121]], 9, 'wallD'); oval(-44, 36, 5.4, 'metal'); line(Array.from({ length: 26 }, (_, i) => [134 + 10 * Math.sin(i / 25 * 6.283), 16 + i * 4.2]), 2.6, 'grass');
  }
};
