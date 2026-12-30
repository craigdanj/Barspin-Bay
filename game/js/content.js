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
