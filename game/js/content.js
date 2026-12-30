// Everything there is to do on the map being played, and the bikes to earn.
import { MAP } from './maps.js';
import { heightAt, inWater, WALK } from './surface.js';
import { ROUTES } from './routes.js';
import { rng } from './geo.js';

const here = await import(`./maps/${MAP}/content.js`);
export const { SPOTS, GAPS, JOBS } = here;
for (const j of JOBS) if (j.kind === 'race') { const p = ROUTES[j.route][j.at]; j.x = p.x; j.z = p.z; }

export const TOKENS = [];
export function placeTokens() {
  const R = rng(77), flat = here.flat ?? ((x, z) => [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(o => Math.abs(heightAt(x + o[0], z + o[1]) - WALK) <= .04)); TOKENS.length = 0; for (const [x, z] of here.HIGH) TOKENS.push({ x, z, y: heightAt(x, z) + 1 });
  for (let i = 0; i < 9000 && TOKENS.length < here.COUNT; i++) { const x = -228 + R() * 456, z = -228 + R() * 456; if (!flat(x, z) || inWater(x, z, 2) || TOKENS.some(t => Math.hypot(t.x - x, t.z - z) < 36)) continue; TOKENS.push({ x, z, y: heightAt(x, z) + 1 }); }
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
