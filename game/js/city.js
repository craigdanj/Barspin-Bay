// Builds the map being played.
import { MAP } from './maps.js';
export const { buildCity } = await import(`./maps/${MAP}/city.js`);
