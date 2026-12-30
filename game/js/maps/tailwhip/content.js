// Tailwhip Town: named places, gaps to jump, jobs and tokens. Everything here is bigger than in Barspin Bay.
export const SPOTS = [
  ['Mill square', -68, 128], ['The foundry', 2, -84], ['Mega ramp', 44, -171], ['Cooling pond', 6, -106], ['Canal quay', -50, 4], ['Broken bridge', -20, -5], ['The rooftops', -56, -58], ['Vent alley', -50, -160], ['Glassworks', -174, -134], ['Dirt stadium', -190, -30], ['Hill top', -198, 111], ['Steep street', -152, 150], ['The flyover', -60, 199], ['The fairground', 60, 128], ['The loop', 14, 80], ['The spillway', 130, 74], ['The cauldron', 194, 128], ['Quarry rim', 196, -110], ['Quarry floor', 149, -140], ['Barge row', 100, 4], ['Lock gates', -160, 48], ['Riverside', 228, 140]
].map(([name, x, z]) => ({ name, x, z }));

// a: where you take off, b: where you land, [x, z, radius]. s and t are a run-up that makes it, used by the checks.
export const GAPS = [
  { name: 'Mega gap', a: [20, -120, 4], b: [20, -84, 12], s: [20, -168], t: [20, -60] },
  { name: 'Canal leap', a: [20, 8, 4], b: [20, 44, 12], s: [20, -40], t: [20, 60] },
  { name: 'Broken bridge gap', a: [-20, 18, 4], b: [-20, 36, 8], s: [-20, -14], t: [-20, 58] },
  { name: 'Barge drop', a: [-68, 38, 4], b: [-68, 24, 9], s: [-68, 56], t: [-68, 17] },
  { name: 'Barge exit', a: [-68, 15, 4], b: [-68, 2, 9], s: [-68, 32], t: [-68, -8] },
  { name: 'Chimney alley', a: [-68, -64, 4], b: [-68, -76, 9], s: [-68, -26], t: [-68, -86] },
  { name: 'Sky alley', a: [-68, -84, 4], b: [-68, -98, 9], s: [-68, -26], t: [-68, -106] },
  { name: 'Roofline drop', a: [-68, -104, 4], b: [-68, -117, 9], s: [-68, -93], t: [-68, -130] },
  { name: 'Vent shaft', a: [-50, -172, 4], b: [-50, -192, 9], s: [-50, -150], t: [-50, -199] },
  { name: 'Street canyon', a: [-109, -191, 4], b: [-128, -191, 11], s: [-92, -191], t: [-142, -191] },
  { name: 'Top step', a: [-190, 104, 4], b: [-173, 104, 10], s: [-201, 104], t: [-160, 104] },
  { name: 'Bottom step', a: [-154, 104, 4], b: [-137, 104, 11], s: [-172, 104], t: [-124, 104] },
  { name: 'Flyover one', a: [-123, 190, 4], b: [-106, 190, 10], s: [-158, 190], t: [-90, 190] },
  { name: 'Flyover two', a: [-27, 190, 4], b: [-10, 190, 10], s: [-60, 190], t: [6, 190] },
  { name: 'Flyover three', a: [30, 190, 4], b: [47, 190, 10], s: [2, 190], t: [62, 190] },
  { name: 'Flyover four', a: [85, 190, 4], b: [103, 190, 10], s: [58, 190], t: [122, 190] },
  { name: 'Quarry plunge', a: [149, -27, 4], b: [149, -56, 14], s: [149, -6], t: [149, -76] },
  { name: 'Quarry double', a: [149, -84, 4], b: [149, -102, 10], s: [149, -60], t: [149, -118] },
  { name: 'Stadium triple', a: [-157, -42, 5], b: [-176, -42, 9], s: [-136, -42], t: [-190, -42] },
  { name: 'Barge row one', a: [123.5, 24, 4], b: [140, 24, 9], s: [106, 24], t: [150, 24] },
  { name: 'Barge row two', a: [156.5, 24, 4], b: [173, 24, 9], s: [139, 24], t: [184, 24] },
  { name: 'Hall jump', a: [48, -74, 4], b: [48, -58, 10], s: [48, -128], t: [48, -40] }
];

export const JOBS = [
  { id: 't-lap', kind: 'race', name: 'Foundry lap', route: 'lap', at: 0, laps: 1, pay: 500, text: 'Mega ramp, canal, loop, barge and rooftops in one lap.' },
  { id: 't-stadium', kind: 'race', name: 'Stadium heat', route: 'stadium', at: 4, laps: 2, pay: 400, text: 'Two laps of berms and big doubles.' },
  { id: 't-bomb', kind: 'race', name: 'Hill bomb', route: 'bomb', at: 1, laps: 0, pay: 450, text: 'Down the steps and along the broken flyover.' },
  { id: 't-quarry', kind: 'race', name: 'Quarry plunge', route: 'quarry', at: 2, laps: 2, pay: 450, when: 'day', text: 'Two trips off the rim and back up the haul road.' },
  { id: 't-ring', kind: 'race', name: 'Night shift', route: 'ring', at: 4, laps: 1, pay: 450, when: 'night', text: 'Once round the foundry and downtown, through traffic.' },
  { id: 't-grand', kind: 'race', name: 'Top to bottom', route: 'grand', at: 1, laps: 0, pay: 1000, need: 6, text: 'From the top of the hill to the quarry floor.' },
  { id: 't-lunch', kind: 'run', name: 'Foundry lunch', x: -82, z: 118, to: [2, -60], time: 32, pay: 300, text: 'Hot lunch from Mill square to the foundry gate.' },
  { id: 't-bolts', kind: 'run', name: 'Box of bolts', x: 80, z: -52, to: [-190, -30], time: 34, pay: 300, text: 'Foundry to the dirt stadium.' },
  { id: 't-prize', kind: 'run', name: 'Fairground prize', x: 60, z: 134, to: [-160, 48], time: 32, pay: 300, when: 'day', text: 'A giant teddy for the lock keeper.' },
  { id: 't-core', kind: 'run', name: 'Rock sample', x: 149, z: -146, to: [-40, -130], time: 38, pay: 350, text: 'Up out of the quarry and into downtown.' },
  { id: 't-late', kind: 'run', name: 'Late shift', x: -40, z: -126, to: [130, 74], time: 40, pay: 350, when: 'night', text: 'Downtown to the water works before the gates shut.' },
  { id: 't-mega', kind: 'jam', name: 'Mega ramp jam', x: 74, z: -66, c: [38, -120, 72], time: 75, goal: 6000, pay: 400, text: 'Score around the mega ramp. Go for doubles.' },
  { id: 't-spill', kind: 'jam', name: 'Spillway session', x: 110, z: 72, c: [150, 126, 66], time: 60, goal: 5000, pay: 350, text: 'Score in the spillway and the cauldron in one minute.' },
  { id: 't-fair', kind: 'jam', name: 'Fairground jam', x: 34, z: 132, c: [36, 118, 56], time: 60, goal: 5000, pay: 350, when: 'day', text: 'Loop, vents and rails in one minute.' },
  { id: 't-roofs', kind: 'jam', name: 'Skywire jam', x: -36, z: -150, c: [-74, -160, 62], time: 75, goal: 5000, pay: 400, when: 'night', text: 'Score on the vents, the wire and the roofs.' },
  { id: 't-steps', kind: 'jam', name: 'Steep street jam', x: -128, z: 128, c: [-162, 130, 58], time: 60, goal: 4500, pay: 350, text: 'Score on the hill in one minute.' }
];

export const HIGH = [[20, -171], [70, -120], [20, -80], [20, 44], [-20, 11], [-20, 38], [-68, 24], [-68, -58], [-68, -78], [-68, -97], [-50, -188], [-99, -190], [-134, -191], [-172, 104], [-196, 150], [-137, 190], [-60, 190], [8, 190], [60, 190], [149, -58], [149, -140], [196, -80], [147, 24], [180, 24], [48, -100], [128, 120], [170, 110], [-139, -87]];
export const COUNT = 60;
