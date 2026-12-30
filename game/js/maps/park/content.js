// Pandamonium Park: named places, gaps to jump, jobs and tokens.
export const SPOTS = [
  ['The plaza', 8, 16], ['Duck pond', -76, -118], ['Under the tower', -140, -118], ['Tea stop', -60, -86], ['The big top', 14, -124], ['The bullseye', 80, -140], ['Octopus head', 85, -70], ['The big wheel', 140, -128], ['The spine', 74, 38], ['Volcano track', 66, 88], ['Serpent lagoon', 104, 70], ['Pinball table', 58, 126], ['Bounce house', -20, 118], ['Shark pipe', -38, 92], ['Globe of death', -34, 36], ['Coaster station', -122, 160], ['Loop lane', -78, -14], ['Snack bar', -32, -62], ['The panda', -58, 6], ['Back lot', 128, 148], ['Sea view', 164, -100]
].map(([name, x, z]) => ({ name, x, z }));

const on = (u, S) => [(u * Math.SQRT2 + S) / 2, (S - u * Math.SQRT2) / 2], L = (u, r) => [...on(u, -93.8), r];
// a: where you take off, b: where you land, [x, z, radius]. s and t are a run-up that makes it, used by the checks.
export const GAPS = [
  { name: 'Rubber duck gap', a: [-94, -140, 4], b: [-51, -140, 13], s: [-158, -140], t: [-34, -140] },
  { name: 'Over the big top', a: [-4, -140, 4], b: [37, -140, 13], s: [-36, -140], t: [54, -140] },
  { name: 'Snack bar gap', a: L(16, 4), b: L(44, 12), s: on(-4, -93.8), t: on(60, -93.8) },
  { name: 'Panda hoop', a: [...on(-60, -54), 4], b: [...on(-42, -54), 9], s: on(-86, -54), t: on(-22, -54) },
  { name: 'Coaster jump', a: [-128.6, 51.7, 5], b: [-109, 32, 12], s: [-126, 162], t: [-126, 60] },
  { name: 'Tower shot', a: [-106.2, -102.8, 5], b: [-159, -140, 8], s: [-95.4, -95.4], t: [-159, -140] },
  { name: 'The big shot', a: [105.6, -9.2, 6], b: [80, -140, 11], s: [107.8, 2], t: [80, -140] },
  { name: 'Special delivery', a: [23, 151.5, 6], b: [-14, 140, 10], s: [34, 154.5], t: [-14, 140] },
  { name: 'Geyser one', a: [-24, -102, 5], b: [-41, -102, 10], s: [-10, -102], t: [-50, -102] },
  { name: 'Geyser two', a: [-41.5, -102, 5], b: [-58, -102, 10], s: [-32, -102], t: [-68, -102] },
  { name: 'Sea view gap', a: [165, -92, 5], b: [165, -80, 9], s: [165, -112], t: [165, -66] },
  { name: 'Long wave', a: [165, -12, 5], b: [165, 2, 9], s: [165, -36], t: [165, 18] },
  { name: 'Lagoon double', a: [165, 80, 5], b: [165, 94, 9], s: [165, 56], t: [165, 110] },
  { name: 'Back lot gap', a: [100, 165, 5], b: [86, 165, 9], s: [124, 165], t: [70, 165] },
  { name: 'Boardwalk gap', a: [-46, 165, 5], b: [-60, 165, 9], s: [-22, 165], t: [-76, 165] },
  { name: 'Spine transfer', a: [73, 10, 5], b: [90, 10, 9], s: [59, 10], t: [97, 10] },
  { name: 'Volcano hop', a: [66, 64, 5], b: [77, 64, 9], s: [54, 64], t: [84, 64] },
  { name: 'Plaza funbox', a: [8, 4, 4], b: [8, -7, 6], s: [8, 26], t: [8, -18] }
];

export const JOBS = [
  { id: 'p-lap', kind: 'race', name: 'Pandamonium lap', route: 'lap', at: 6, laps: 1, pay: 500, text: 'Through the shark, round three loops and over the snack bar.' },
  { id: 'p-pump', kind: 'race', name: 'Volcano sprint', route: 'pump', at: 2, laps: 3, pay: 350, text: 'Three laps of rollers and berms round the volcano.' },
  { id: 'p-coast', kind: 'race', name: 'Boardwalk dash', route: 'coast', at: 2, laps: 0, pay: 400, text: 'Flat out along two sides of the island.' },
  { id: 'p-octo', kind: 'race', name: 'Eight arms', route: 'octo', at: 2, laps: 2, pay: 350, when: 'night', text: 'In by one arm, over the head and out by another. Twice.' },
  { id: 'p-candy', kind: 'run', name: 'Candy floss', x: -26, z: -52, to: [-34, 36], time: 14, pay: 250, text: 'Sticky, pink and wanted at the globe of death.' },
  { id: 'p-bulb', kind: 'run', name: 'Ten thousand bulbs', x: -118, z: 160, to: [134, -140], time: 48, pay: 400, text: 'New light bulbs for the big wheel.' },
  { id: 'p-fish', kind: 'run', name: 'Feeding time', x: 104, z: 134, to: [-38, 92], time: 24, pay: 250, when: 'day', text: 'A bucket of fish for the shark.' },
  { id: 'p-lost', kind: 'run', name: 'Lost teddy', x: 40, z: -128, to: [-20, 114], time: 34, pay: 300, text: 'From the big top to the bounce house before bedtime.' },
  { id: 'p-mega', kind: 'jam', name: 'Mega ramp jam', x: -96, z: -112, c: [-70, -130, 105], time: 90, goal: 7000, pay: 400, text: 'Take the cannon up the tower, then clear the duck.' },
  { id: 'p-loops', kind: 'jam', name: 'Upside down hour', x: -108, z: 64, c: [-70, -5, 95], time: 75, goal: 6000, pay: 350, text: 'Loops, globe and coaster. Stay upside down.' },
  { id: 'p-pinball', kind: 'jam', name: 'Full tilt', x: 58, z: 88, c: [60, 126, 44], time: 60, goal: 4000, pay: 350, text: 'You are the ball. Score on the pinball table.' },
  { id: 'p-bounce', kind: 'jam', name: 'Sky high', x: 2, z: 116, c: [-20, 138, 40], time: 60, goal: 6000, pay: 350, text: 'Bounce higher each time and land the doubles.' },
  { id: 'p-octojam', kind: 'jam', name: 'Ink session', x: 34, z: -8, c: [85, -70, 58], time: 60, goal: 4000, pay: 350, when: 'day', text: 'Carve the octopus for one minute.' },
  { id: 'p-plaza', kind: 'jam', name: 'Plaza session', x: 24, z: 40, c: [8, 14, 40], time: 60, goal: 4000, pay: 300, text: 'Small ramps, rails and ledges. Big combos.' }
];

export const HIGH = [[-159, -146], [-132, -140], [-51, -140], [37, -140], [80, -140], [85, -70], [74, 10], [50, 10], [98, 10], [66, 64], [-20, 138], [-28, 130], [-12, 146], [165, -92], [165, -12], [165, 80], [60, 130], [36, 64], [96, 64], [8, -2], [100, 165], [-46, 165], on(44, -93.8), [-44, 60], [52, -103], [118, -38]];
export const COUNT = 46;
