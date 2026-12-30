// The lie of the land in Tailwhip Town: a steel town between cliffs and a river, with a canal, a quarry and a steep hill.
import { HALF, inside } from '../../shape.js';

export const EDGE = 236, CLIFF = -226; // river wall on two sides, rock face on the other two
export const X = [-208, -116, -20, 92, 208], Z = [-208, -112, -16, 64, 208]; // road centre lines
export const CANAL = [10, 38], BRIDGES = [-208, -116, 92, 208];
export const POND = { x: 130, z: -112 }, pondR = t => 7 + .8 * Math.sin(3 * t) + .5 * Math.sin(5 * t + 1), PIT = -10.5; // the pond at the bottom of the quarry
export const COOLING = { x0: 11, z0: -118, x1: 29, z1: -94 };
export const BARGES = [[-68, 24, 7, 18], [114, 24, 20, 9], [147, 24, 20, 9], [180, 24, 20, 9]]; // x, z, width, length

function inWater(x, z, m = 0) {
  if (x > EDGE - m || z > EDGE - m) return true;
  if (z > CANAL[0] - m && z < CANAL[1] + m && x > CLIFF) return !BRIDGES.some(b => Math.abs(x - b) < 8 - m);
  if (x > COOLING.x0 - m && x < COOLING.x1 + m && z > COOLING.z0 - m && z < COOLING.z1 + m) return true;
  return z < 0 && inside(POND, pondR, x, z, m);
}

// The hill: four flat steps, each with a drop. u is metres from the top.
const STEPS = [[0, 18], [12, 18], [22, 13.5], [30, 13.5], [40, 9], [48, 9], [58, 4.5], [64, 4.5], [76, .12], [90, .12]];
export const hillY = u => { for (let i = 1; i < STEPS.length; i++) if (u <= STEPS[i][0]) { const [a, p] = STEPS[i - 1], [b, q] = STEPS[i], t = (u - a) / (b - a); return p + (q - p) * t; } return .12; };
// The quarry: two benches down to a floor 11 m below the streets, with a haul road up the far end.
const side = s => s <= 0 ? 0 : s < 6 ? -5 * s / 6 : s < 13 ? -5 : s < 20 ? -5 - 6 * (s - 13) / 7 : -11;
export const QUARRY = { x0: 108, z0: -196, x1: 190, z1: -28 };
export const quarryY = (x, z) => Math.max(side(Math.min(x - QUARRY.x0, QUARRY.x1 - x, QUARRY.z1 - z)), Math.min(0, -.42 * (z - QUARRY.z0))) + .12;

export default {
  roads: { X, Z, noV: new Set(['2,2']), noH: new Set(['1,2', '1,3']) },
  cars: 20, people: 46, joined: [[2, 0, 2, 1], [3, 0, 3, 1], [1, 2, 2, 2]],
  start: [-68, 136, Math.PI], demo: 20, rivals: [['lap', .3], ['stadium', .2], ['lap', .65]],
  trails: ['stadium'], lift: 11.5, follow: .9,
  inWater, islet: (x, z) => BARGES.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + 1 && Math.abs(z - b) < d / 2 + 1),
  level: (x, z) => x > 100 && z < 0 && x < EDGE ? PIT : 0,
  shape: (x, z, h) => x < CLIFF || z < CLIFF ? 15 : h,
  // Rust, brick and river blue
  colours: {
    day: { walk: '#a9978a', path: '#b98f63', sand: '#c9a878', curb: '#d2bfa8', wallA: '#9c4632', wallB: '#cf8a5c', wallC: '#dcc7a2', wallD: '#5e808a', wallE: '#b5653a', roofDark: '#5a4a4e', roofLight: '#a08a7c', accA: '#e2582c', accB: '#f4b52e', accC: '#33689c', skateA: '#3d8c92', skateB: '#e0cba8', stone: '#b99a80', grass: '#7f9440', water: '#24808c', dirt: '#a9653f', concrete: '#9d9088' },
    night: { wallA: '#733a2e', wallB: '#96705a', wallD: '#48606c', accC: '#2b5a86', skateA: '#2a6468', stone: '#7c6c60', dirt: '#694632' }
  },
  paint({ box, blob, line, streets }) {
    box(-240, -240, 240, 240, 'stone'); box(-226, -226, 236, 236, 'walk'); box(236, -240, 240, 240, 'water'); box(-240, 236, 240, 240, 'water');
    box(-202, -106, -122, -22, 'grass'); box(-202, 70, -122, 202, 'grass2'); box(-14, 70, 86, 202, 'grass'); box(QUARRY.x0, QUARRY.z0, QUARRY.x1, QUARRY.z1, 'dirt'); box(QUARRY.x0 + 20, QUARRY.z0 + 22, QUARRY.x1 - 20, QUARRY.z1 - 20, 'sand');
    for (const [, u] of [[0, 17], [0, 35], [0, 53], [0, 70]]) box(-202 + u - 5, 72, -202 + u + 5, 200, 'grass');
    box(114, 81, 142, 171, 'skateA'); box(148, 137, 192, 171, 'skateA'); box(130, 120, 170, 132, 'skateB'); blob(Array.from({ length: 32 }, (_, i) => [172 + Math.cos(i / 5.093) * 21, 106 + Math.sin(i / 5.093) * 21]), 'skateA');
    box(CLIFF, CANAL[0], 240, CANAL[1], 'water'); box(COOLING.x0, COOLING.z0, COOLING.x1, COOLING.z1, 'water'); blob(Array.from({ length: 40 }, (_, i) => { const t = i / 40 * 6.283, r = pondR(t); return [POND.x + Math.cos(t) * r, POND.z + Math.sin(t) * r]; }), 'water');
    streets(); for (const b of BRIDGES) box(b - HALF, CANAL[0], b + HALF, CANAL[1], 'road');
  }
};
