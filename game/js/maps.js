// The maps, and which one is being played. need: cred that opens it.
import { SAVED } from './store.js';

export const MAPS = [
  { id: 'bay', name: 'Barspin Bay', need: 0, text: 'An island city with a lake, rooftops and a harbour.' },
  { id: 'tailwhip', name: 'Tailwhip Town', need: 2500, text: 'A steel town of mega ramps, rooftops, a loop and a quarry.' },
  { id: 'mischief', name: 'Mischief Mountain', need: 0, text: 'Forest trails, canyon gaps and jumps past three waterfalls.' },
  { id: 'park', name: 'Pandemonium Park', need: 0, text: 'A funfair for bikes, with a coaster, cannons and a giant octopus.' }
];
// While testing, every map and bike is open. Set this to false to earn them with cred again.
export const ALL_OPEN = true;
export const isOpen = (thing, cred) => ALL_OPEN || cred >= thing.need;

const want = globalThis.process?.env?.MAP ?? SAVED?.map;
export const HERE = MAPS.find(m => m.id === want) ?? MAPS[0], MAP = HERE.id;
