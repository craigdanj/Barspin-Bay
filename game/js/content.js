// Everything there is to do: named places, gaps to jump, jobs, tokens and paint jobs.
import { heightAt, inWater, WALK } from './surface.js';
import { ROUTES } from './routes.js';
import { rng } from './geo.js';

export const SPOTS = [
  ['Central lake', 0, 57], ['The bowl', -40, -31], ['Pump track', -57, 11], ['Bakery corner', 33, -8], ['Meridian car park', -135, -152], ['Glass tower', -180, -184], ['Civic plaza', -128, -130], ['Old town', 6, -180], ['The roofline', -16, -138], ['Market square', 34, -112], ['Container yard', 107, -180], ['The warehouses', 154, -180], ['Box car row', 116, -100], ['Harbour basin', 156, -124], ['The estate', -181, -50], ['The school yard', -178, 28], ['North ditch', -86, -20], ['South ditch', -86, 22], ['The building site', 144, -30], ['The pools', 108, 24], ['Kite Hill', -146, 141], ['The dirt track', -60, 78], ['The diner', 28, 168], ['Long Lake', 96, 140]
].map(([name, x, z]) => ({ name, x, z }));

// a: where you take off, b: where you land, [x, z, radius]. s and t are a run-up that makes it, used by the checks.
export const GAPS = [
  { name: 'Lake gap', a: [0, 39, 4], b: [0, 24, 9], s: [0, 57], t: [0, 10] },
  { name: 'Bakery gap', a: [38, -16, 4], b: [25, -16, 9], s: [53, -16], t: [8, -16] },
  { name: 'Bakery drop', a: [10, -16, 4], b: [0, -16, 7], s: [29, -16], t: [-14, -16] },
  { name: 'Funbox', a: [-25, -16, 4], b: [-39, -16, 9], s: [-7, -16], t: [-50, -16] },
  { name: 'Ditch blast', a: [-108, -14, 5], b: [-108, 0, 11], s: [-108, -54], t: [-108, 12] },
  { name: 'Island hop', a: [108, 148, 4], b: [122, 148, 9], s: [90, 148], t: [128, 148] },
  { name: 'Lake escape', a: [174.8, 148, 4], b: [194, 148, 9], s: [90, 148], t: [204, 148] },
  { name: 'Barge gap', a: [160, -112, 4], b: [177, -112, 10], s: [122, -112], t: [186, -112] },
  { name: 'Barge exit', a: [191, -112, 4], b: [207, -112, 9], s: [172, -112], t: [218, -112] },
  { name: 'Box car gap', a: [108, -105.5, 4], b: [108, -118, 9], s: [108, -78], t: [108, -132] },
  { name: 'Warehouse gap', a: [190, -176, 4], b: [190, -190, 9], s: [190, -160], t: [190, -203] },
  { name: 'Top deck drop', a: [-94, -186, 4], b: [-94, -173, 9], s: [-94, -204], t: [-94, -168.6] },
  { name: 'Kiosk gap', a: [-98, -168, 4], b: [-98, -156, 8], s: [-98, -184], t: [-98, -146] },
  { name: 'Alley gap', a: [-50, -118, 4], b: [-50, -105, 9], s: [-50, -132], t: [-50, -97] },
  { name: 'Washing line', a: [-50, -97, 4], b: [-50, -87, 8], s: [-50, -111], t: [-50, -78] },
  { name: 'Market hop', a: [21, -110, 4], b: [21, -96, 9], s: [21, -138], t: [21, -84] },
  { name: 'Scaffold gap', a: [180, -37, 4], b: [194, -37, 9], s: [161, -37], t: [204, -37] },
  { name: 'Kite Hill leap', a: [-127, 143, 5], b: [-108, 137, 11], s: [-142, 147.6], t: [-96, 134] },
  { name: 'School steps', a: [-170, 20, 5], b: [-177, 20, 6], s: [-157, 24], t: [-190, 14] },
  { name: 'Canopy drop', a: [52, 166, 4], b: [63, 166, 8], s: [36, 166], t: [70, 166] }
];

// when: 'day' or 'night' jobs only open then. time is in seconds.
export const JOBS = [
  { id: 'rooftop', kind: 'race', name: 'Rooftop run', route: 'rooftop', at: 0, laps: 1, pay: 300, text: 'One lap over the lake, the car park and the bakery.' },
  { id: 'track', kind: 'race', name: 'Dirt track heat', route: 'track', at: 8, laps: 2, pay: 300, text: 'Two laps of banked turns and tabletops.' },
  { id: 'hill', kind: 'race', name: 'Kite Hill downhill', route: 'hill', at: 2, laps: 0, pay: 300, when: 'day', text: 'From the bandstand to the Long Lake gate.' },
  { id: 'streets', kind: 'race', name: 'Midnight streets', route: 'streets', at: 4, laps: 1, pay: 350, when: 'night', text: 'A lap of downtown and the old town, through traffic.' },
  { id: 'crossing', kind: 'race', name: 'City crossing', route: 'crossing', at: 2, laps: 0, pay: 800, need: 7, text: 'Corner to corner: ditches, streets and three islands.' },
  { id: 'bread', kind: 'run', name: 'Bread for the docks', x: 34, z: -7.6, to: [154.5, -170], time: 35, pay: 200, text: 'Fresh from the bakery to the warehouses.' },
  { id: 'parcel', kind: 'run', name: 'Estate parcel', x: 9, z: -111, to: [-181, -58], time: 32, pay: 200, text: 'Market square to the estate.' },
  { id: 'boat', kind: 'run', name: 'Boat part', x: 152, z: -86, to: [141, 190], time: 45, pay: 250, text: 'Harbour to the Long Lake pier.' },
  { id: 'homework', kind: 'run', name: 'Lost homework', x: 180, z: 35, to: [-176, 9], time: 48, pay: 250, when: 'day', text: 'The far houses to the school yard.' },
  { id: 'night', kind: 'run', name: 'Night shift', x: 28, z: 181, to: [148, -30], time: 37, pay: 250, when: 'night', text: 'Hot food from the diner to the building site.' },
  { id: 'wheel', kind: 'run', name: 'Spare wheel', x: -58, z: 80, to: [-130, -96], time: 31, pay: 200, text: 'Dirt track to the Civic plaza.' },
  { id: 'park', kind: 'jam', name: 'Skatepark jam', x: -10, z: -24, c: [-36, -36, 46], time: 60, goal: 3000, pay: 200, text: 'Score in the skatepark in one minute.' },
  { id: 'ditch', kind: 'jam', name: 'Ditch session', x: -88, z: -60, c: [-108, -20, 62], time: 60, goal: 2500, pay: 200, text: 'Score in the ditch in one minute.' },
  { id: 'pools', kind: 'jam', name: 'Pool party', x: 108, z: 47.5, c: [108, 36, 34], time: 60, goal: 2000, pay: 200, when: 'day', text: 'Score around the drained pools in one minute.' },
  { id: 'site', kind: 'jam', name: 'Site after hours', x: 138, z: -30, c: [144, -36, 72], time: 60, goal: 3500, pay: 250, when: 'night', text: 'Score on the building site in one minute.' },
  { id: 'roofs', kind: 'jam', name: 'Roofline jam', x: -14, z: -122, c: [-44, -108, 50], time: 75, goal: 3000, pay: 250, text: 'Score on the old town roofs.' }
];
for (const j of JOBS) if (j.kind === 'race') { const p = ROUTES[j.route][j.at]; j.x = p.x; j.z = p.z; }

// Tokens: some up high by hand, the rest spread over the pavements and parks.
const HIGH = [[50, -36], [20, -16], [-27.7, -16], [-58, -26], [-88, -196], [-115, -190], [-99, -156], [-54, -130], [-45, -104], [-50, -86], [200, -172], [165, -200], [108, -98], [108, -118], [-181, -41], [158, -26], [200, -30], [-146, 150], [44, 166], [141, 169], [-27, 33], [122, 151], [168, 145], [-108, 36], [-40, -42]];
export const TOKENS = [];
export function placeTokens() {
  const R = rng(77); TOKENS.length = 0; for (const [x, z] of HIGH) TOKENS.push({ x, z, y: heightAt(x, z) + 1 });
  for (let i = 0; i < 9000 && TOKENS.length < 60; i++) { const x = -228 + R() * 456, z = -228 + R() * 456; if ([[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(o => Math.abs(heightAt(x + o[0], z + o[1]) - WALK) > .04) || inWater(x, z, 2) || TOKENS.some(t => Math.hypot(t.x - x, t.z - z) < 36)) continue; TOKENS.push({ x, z, y: WALK + 1 }); }
}

// Bikes and kits, opened by cred. Colours are [day, night glow].
export const KITS = [
  { name: 'Coral', need: 0, frame: '#ff4a3a', jersey: '#2340e6', helmet: '#ffffff', pants: '#26242e' },
  { name: 'Harbour', need: 200, frame: '#14b8a6', jersey: '#f59e2b', helmet: '#0f3d4c', pants: '#2b2f3a' },
  { name: 'Taxi', need: 500, frame: '#ffc21a', jersey: '#1d1f27', helmet: '#ffc21a', pants: '#3b3d47' },
  { name: 'Bakery', need: 900, frame: '#fff1d6', jersey: '#d64545', helmet: '#fff1d6', pants: '#5a3d34' },
  { name: 'Kite', need: 1500, frame: '#e84aa7', jersey: '#ffffff', helmet: '#e84aa7', pants: '#33254a' },
  { name: 'Dirt', need: 2300, frame: '#a4d13c', jersey: '#7a4a2a', helmet: '#a4d13c', pants: '#2c241f' },
  { name: 'Night bus', need: 3300, frame: '#7c5cff', jersey: '#e8ff4a', helmet: '#e8ff4a', pants: '#1c1a33' },
  { name: 'City crosser', need: 4800, frame: '#ffffff', jersey: '#ff4a3a', helmet: '#ffd84a', pants: '#ffffff' }];
