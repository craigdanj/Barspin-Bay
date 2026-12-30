// The maps, and which one is being played. need: cred that opens it.
import { SAVED } from './store.js';

export const MAPS = [
  { id: 'bay', name: 'Barspin Bay', need: 0, text: 'An island city with a lake, rooftops and a harbour.' }
];
const want = globalThis.process?.env?.MAP ?? SAVED?.map;
export const HERE = MAPS.find(m => m.id === want) ?? MAPS[0], MAP = HERE.id;
