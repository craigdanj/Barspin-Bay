// The lie of the land in Barspin Bay: streets, lakes, and where things start.
import { WALK, HALF, inside } from '../../shape.js';

export const EDGE = 236; // sea wall
const X = [-216, -144, -72, 0, 72, 144, 216]; // road centre lines, both ways
export const LAKE = { x: 0, z: 33 };
export const lakeR = t => { const c = Math.cos(t); return 5 + 38 * c * c + Math.abs(c) ** 1.5 * (1.8 * Math.sin(3 * t + 1) + 1.2 * Math.sin(5 * t)); };
export const LONG = { x: 146, z: 148 };
export const longR = t => 37 + 6 * Math.sin(2 * t + .6) + 3.2 * Math.sin(3 * t + 2) + 1.4 * Math.sin(5 * t);
export const BASIN = { x0: 160, z0: -132, x1: 202, z1: -92 };
function inWater(x, z, m = 0) {
  if (Math.abs(x) > EDGE - m || Math.abs(z) > EDGE - m) return true;
  if (Math.abs(x) < 66 && z > 6 && z < 66) return inside(LAKE, lakeR, x, z, m);
  if (x > 84 && z > 84) return inside(LONG, longR, x, z, m);
  return x > BASIN.x0 - m && x < BASIN.x1 + m && z > BASIN.z0 - m && z < BASIN.z1 + m;
}

/* The skatepark bowl, as in the look prototype */
export const BOWL = { x: -40, z: -42, R: 10, D: 2 };
export const bowlY = r => { const t = Math.min(1, Math.max(0, (r / BOWL.R - .4) / .6)); return -BOWL.D * (1 - Math.pow(t, 1.7)); };

export default {
  roads: {
    X, Z: X, // road pieces left out so that some blocks join into larger places
    noV: new Set(['3,3', '3,4', '1,4', '1,5', '5,4', '5,5', '5,2']), noH: new Set(['5,0', '5,1', '5,4', '5,5'])
  },
  cars: 26, people: 72, joined: [[2, 3, 3, 3], [2, 4, 3, 4], [0, 4, 1, 5], [4, 4, 5, 5], [4, 2, 5, 2]], // blocks that people walk round as one
  start: [0, 57, Math.PI], demo: 24, rivals: [['rooftop', .36], ['track', .2], ['rooftop', .72]],
  lift: 7.6, follow: .8, // most upward speed a ramp gives, and how closely the camera follows height
  inWater,
  // Islands and the barge: fine to land on, but never where a wet rider is put back.
  islet: (x, z) => (x > 112 && x < 178 && z > 138 && z < 158) || (x > 169 && x < 193 && z > -119 && z < -105) || (x > 19 && x < 29 && z > 28 && z < 38),
  // Ground that is neither street nor terrain grid: the bowl and the pump track
  shape(x, z, h) {
    const br = Math.hypot(x - BOWL.x, z - BOWL.z); if (br < BOWL.R) h = bowlY(br) + WALK;
    if (Math.abs(x + 57) < 3 && z > 14 && z < 44) h += .42 * (1 - Math.cos((z - 14) / 30 * Math.PI * 10)) * Math.min(1, (3 - Math.abs(x + 57)) * 1.6);
    return h;
  },
  // The ground colours of the map picture. box(x0, z0, x1, z1, slot) and blob(points, slot) draw on it.
  trails: ['track'],
  paint({ box, blob, streets }) {
    box(-240, -240, 240, 240, 'water'); box(-236, -236, 236, 236, 'walk'); for (const [a, b, d, e] of [[0, 4, 1, 5], [4, 4, 5, 5], [2, 3, 3, 3], [2, 4, 3, 4], [0, 2, 0, 2], [4, 3, 4, 3], [5, 3, 5, 3], [2, 5, 2, 5]]) box(X[a] + HALF, X[b] + HALF, X[d + 1] - HALF, X[e + 1] - HALF, 'grass');
    streets(); for (const [L, f] of [[LAKE, lakeR], [LONG, longR]]) blob(Array.from({ length: 90 }, (_, i) => { const t = i / 90 * 6.283, r = f(t); return [L.x + Math.cos(t) * r, L.z + Math.sin(t) * r]; }), 'water'); box(BASIN.x0, BASIN.z0, BASIN.x1, BASIN.z1, 'water');
  }
};
