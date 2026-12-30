// Pandemonium Park's riding lines.
import { makeRoute, arc } from '../../line.js';
import { ARMS, OCTO } from './octopus.js';

const P = Math.PI, on = (u, S) => [(u * Math.SQRT2 + S) / 2, (S - u * Math.SQRT2) / 2];
const IN = ARMS[7], OUT = ARMS[3], turn = p => Math.atan2(p[1] - OCTO.z, p[0] - OCTO.x);
const a0 = turn(OUT.at(-1)), a1 = turn(IN.at(-1)) + (turn(IN.at(-1)) < a0 ? 2 * P : 0), round = Array.from({ length: 6 }, (_, i) => { const a = a0 + .5 + (a1 - a0 - .95) * i / 5; return [OCTO.x + Math.cos(a) * 56, OCTO.z + Math.sin(a) * 56]; });
const OCTO_RUN = [...round, ...[12, 9, 6, 3, 1].map(i => IN[i]), [OCTO.x, OCTO.z], ...[1, 3, 6, 9, 12].map(i => OUT[i])];
export const ROUTES = {
  // Through the shark, round the coaster, down the three loops, over the snack bar and past the octopus
  lap: makeRoute([[10, 38], [0, 54], [-16, 66], [-34, 74.5], [-44, 84], [-62, 102], [-81, 121], [-90, 128.5], [-101, 129], [-109, 120], [-112, 100], [-112, 70], [-111.5, 46], on(-98, -78), on(-90, -78), on(-76, -78), on(-66, -82.5), on(-48, -82.5), on(-36, -87.6), on(-14, -87.6), on(0, -93.8), on(16, -93.8), on(44, -93.8), on(56, -94), [6, -98], [18, -99], [26.5, -91], [29, -74], [29, -40], [26, -18], [18, 6]], { closed: true }),
  pump: makeRoute([[49, 51], [66, 51], [83, 51], ...arc(83, 64, 13, -P / 2, P / 2, 8).slice(1), [66, 77], [49, 77], ...arc(49, 64, 13, P / 2, P * 1.5, 8).slice(1, -1)], { closed: true, grip: 26 }),
  // Down one side of the island and along the next
  coast: makeRoute([[118, -160], [138, -161], [154, -160], [163, -152], [165, -138], [165, -60], [165, 40], [165, 138], [163, 153], [153, 163], [138, 165], [60, 165], [-40, 165], [-104, 165], [-116, 165]], { vmax: 13.5 }),
  // In by one arm of the octopus, across its head and out by the one opposite, then half way round the outside
  octo: makeRoute(OCTO_RUN, { closed: true, grip: 20 })
};
