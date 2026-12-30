// The octopus: a bowl for a head and eight ditches for arms.
import { dish } from '../../shape.js';

export const OCTO = { x: 85, z: -70, r: 17 };
export const ARMS = Array.from({ length: 8 }, (_, k) => Array.from({ length: 13 }, (_, i) => { const r = 8 + i * 2.9, a = k * Math.PI / 4 + .2 + .62 * Math.pow(Math.max(0, r - 10) / 33, 1.4); return [OCTO.x + Math.cos(a) * r, OCTO.z + Math.sin(a) * r]; }));
// Metres in from the edge of the nearest arm
export const armIn = (x, z) => { let m = -9; for (const l of ARMS) for (let i = 0; i < l.length - 1; i++) { const [a, b] = l[i], dx = l[i + 1][0] - a, dz = l[i + 1][1] - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))), w = 4.3 - .9 * (i + t) / 12, d = Math.hypot(x - a - dx * t, z - b - dz * t); m = Math.max(m, w - d); if (i === l.length - 2) m = Math.max(m, 5.2 - Math.hypot(x - l[i + 1][0], z - l[i + 1][1])); } return m; };
export const octoY = (x, z) => Math.min(dish(OCTO.r - Math.hypot(x - OCTO.x, z - OCTO.z), 12, 4.6), dish(armIn(x, z), 4, 2.2));
