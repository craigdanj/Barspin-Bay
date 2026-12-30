// Mischief Mountain: named places, gaps to jump, jobs and tokens.
import { ROUTES } from './routes.js';
import { JUMPS } from './features.js';
import { lie } from './terrain.js';
import { slope, shore } from './land.js';

export const SPOTS = [
  ['The summit', -196, -196], ['Fire lookout', -210, -168], ['Snow bowl', -120, -150], ['Mirror tarn', -178, -62], ['Tarn bridge', -96, -132], ['Ribbon falls', 50, -165], ['The hermitage', 28, -166], ['Red ridge', 176, -204], ['Switchbacks', 160, -100], ['Thunder falls', -46, 34], ['Canyon camp', -8, 46], ['Hollow bridge', 36, -66], ['Twisted pines', -140, 120], ['Old woodshed', -128, 86], ['Rainbow falls', 100, 72], ['The dirt jumps', 20, 190], ['Sunny meadow', 150, 30], ['Swan lake', 118, 150], ['Lake bridge', 176, 152], ['Base camp', 196, 206]
].map(([name, x, z]) => ({ name, x, z }));

const NAMES = { double: ['Fox double', 'Badger double', 'Otter double', 'Magpie double', 'Lynx double', 'Heron double', 'Marmot double', 'Stoat double', 'Raven double'] }; let n = 0;
export const GAPS = [
  { name: 'Creek leap', a: [-43.5, -133, 4], b: [-38, -108, 11], s: [-48.5, -153], t: [-35.5, -96] },
  { name: 'Canyon gap', a: [-9.5, -25, 4], b: [3, -1, 12], s: [-18.5, -43.5], t: [11, 15.5] },
  { name: 'Gorge gap', a: [20.5, 76, 4], b: [11, 100, 12], s: [27.5, 58.5], t: [6.5, 112] },
  { name: 'Ribbon falls gap', a: [38.4, -159, 4], b: [38.4, -116, 14], s: [38.2, -182], t: [37.6, -103] },
  { name: 'Thunder falls gap', a: [-48, 22, 4], b: [-4, 22, 14], s: [-73, 21.8], t: [12, 23] },
  { name: 'Rainbow falls gap', a: [92, 77, 4], b: [92, 114, 14], s: [91.7, 56], t: [92, 128] },
  { name: 'Outlet leap', a: [206, 125, 4], b: [206, 151, 11], s: [206, 98], t: [206, 172] },
  ...JUMPS.filter(j => j.kind === 'double').map(({ name, i }) => { const r = ROUTES[name], p = r[i], f = d => [p.x + p.tx * d, p.z + p.tz * d]; return { name: NAMES.double[n++], a: [...f(0), 4], b: [...f(15), 9], s: f(-24), t: f(26) }; }),
  { name: 'Big dipper', a: [ROUTES.dirt[62].x, ROUTES.dirt[62].z, 4], b: [ROUTES.dirt[62].x + 15, 172, 9], s: [-4, 172], t: [70, 172] }
];

export const JOBS = [
  { id: 'm-pines', kind: 'race', name: 'Twisted pines', route: 'pines', at: 0, laps: 1, pay: 400, text: 'One lap of tight bends between the trees.' },
  { id: 'm-summit', kind: 'race', name: 'Mischief run', route: 'summit', at: 6, laps: 0, pay: 600, text: 'Summit to base camp, over the canyon three times.' },
  { id: 'm-falls', kind: 'race', name: 'Three waterfalls', route: 'falls', at: 4, laps: 0, pay: 700, text: 'Jump past Ribbon, Thunder and Rainbow falls.' },
  { id: 'm-ridge', kind: 'race', name: 'Red ridge', route: 'ridge', at: 4, laps: 0, pay: 500, when: 'day', text: 'Switchbacks down the sunny side.' },
  { id: 'm-dirt', kind: 'race', name: 'Dirt dash', route: 'dirt', at: 2, laps: 3, pay: 400, text: 'Three laps of the dirt jumps.' },
  { id: 'm-lantern', kind: 'race', name: 'Lantern run', route: 'summit', at: 6, laps: 0, pay: 700, need: 5, when: 'night', text: 'The Mischief run by lantern light.' },
  { id: 'm-post', kind: 'run', name: 'Mountain post', x: 208, z: 196, to: [166, 10], time: 31, pay: 300, text: 'Letters from base camp to the meadow cabin.' },
  { id: 'm-soup', kind: 'run', name: 'Hot soup', x: -182, z: -44, to: [-126, 86], time: 24, pay: 300, text: 'Tarn camp to the woodshed before it goes cold.' },
  { id: 'm-rope', kind: 'run', name: 'Spare rope', x: 28, z: -170, to: [-8, 46], time: 37, pay: 350, text: 'The climbers at Canyon camp have run short.' },
  { id: 'm-owl', kind: 'run', name: 'Lost owl', x: -206, z: -164, to: [-104, 122], time: 46, pay: 400, when: 'night', text: 'Take the owl from the lookout home to the pines.' },
  { id: 'm-dirtjam', kind: 'jam', name: 'Dirt jam', x: 2, z: 190, c: [20, 190, 62], time: 60, goal: 4500, pay: 350, text: 'Score on the dirt jumps in one minute.' },
  { id: 'm-fallsjam', kind: 'jam', name: 'Thunder jam', x: -80, z: 32, c: [-30, 24, 62], time: 75, goal: 4500, pay: 400, text: 'Score around Thunder falls. Go big.' },
  { id: 'm-ridgejam', kind: 'jam', name: 'Ridge jam', x: 90, z: -206, c: [140, -200, 80], time: 75, goal: 4500, pay: 350, when: 'day', text: 'Score along the top of Red ridge.' }
];

export const HIGH = [[-42, -125], [-5, -16.5], [18, 83], [38.5, -142], [-30, 22], [92, 94], [206, 135]];
export const COUNT = 60;
// Tokens lie close to the trails, on ground you can ride
export const flat = (x, z) => { const { d } = lie(x, z); return d < 7 && shore(x, z) > 3; };
