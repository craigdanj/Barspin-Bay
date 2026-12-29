// The three art directions. Same city, same camera; colour, light, surface and finish change.
import { MATS } from './world.js';
import * as THREE from '../vendor/three.module.min.js';

const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const pal = o => { // '#rrggbb' or ['#rrggbb', glow]
  const miss = MATS.filter(k => !o[k]); if (miss.length) throw new Error('Palette is missing ' + miss.join(', '));
  return MATS.map(k => { const [h, g] = Array.isArray(o[k]) ? o[k] : [o[k], 0], c = new THREE.Color(h); return new THREE.Vector4(c.r, c.g, c.b, g); });
};

export const LOOKS = [
  {
    id: 'golden-hour', name: 'Golden hour', kind: 0,
    note: 'A hand-built miniature city in low evening sun. Long shadows and warm walls, with coral marking everything you can ride.',
    sun: dir(-.42, .52, .74), sunC: [3.35, 2.2, 1.18], sky: [.42, .46, .56], gnd: [.42, .3, .24], fog: '#e9b98c', bg: '#e6b58a',
    pal: pal({ road: '#6a6268', walk: '#c9b196', curb: '#e6d3b8', paint: '#fff4e0', lane: '#4c8f8b', grass: '#76923f', grass2: '#8ea34a', path: '#d3ab74', water: '#2a8f96', wallA: '#bf5640', wallB: '#e9b28a', wallC: '#f1dfc4', wallD: '#7d9d9c', wallE: '#d7944c', roofDark: '#6f5a5c', roofLight: '#b39d88', trim: '#f2e2c8', glass: '#3a6671', metal: '#a09a96', concrete: '#bba894', ride: '#ff4a3a', wood: '#c08b56', leafA: '#5f8735', leafB: '#d9862c', trunk: '#6f4c39', accA: '#d9483a', accB: '#f0b13a', accC: '#2f7c86', dirt: '#a8744c', lamp: ['#ffe3ae', .6], signA: '#d9483a', signB: '#2f7c86', carA: '#efe6d8', carB: '#4d8791', carC: '#b9493b', black: '#2e2a30', skin: '#c98a62', jersey: '#2340e6', pants: '#26242e', helmet: '#ffffff', frame: '#ff4a3a', rim: '#f5efe4', shoe: '#ffffff', jersey2: '#f0b13a', jersey3: '#6d9438', pedA: '#e9b28a', pedB: '#2f7c86', pedC: '#f1dfc4', stone: '#d9cdb9', taxi: '#f5b72e', head: ['#fff2d0', .6], tail: '#d9382e', tile: '#cd6a45', base: '#8a6250', puff: '#f3dcbc', skateA: '#dd9a6c', skateB: '#d9c8b0' })
  },
  {
    id: 'zine', name: 'Zine', kind: 1,
    note: 'A photocopied skate zine that moves. Four flat inks, black outlines and dot shadows, with pink kept only for the rider and what you can ride.',
    sun: dir(.62, .85, .3), sunC: [1, 1, 1], sky: [1, 1, 1], gnd: [1, 1, 1], fog: '#f2efe6', bg: '#ffd21f',
    pal: pal({ road: '#a9b9ea', walk: '#f6f3ea', curb: '#ffffff', paint: '#ffffff', lane: '#7f98e6', grass: '#52c58c', grass2: '#7fd8a6', path: '#f8e9a6', water: '#2f5bf0', wallA: '#ffd21f', wallB: '#f6f3ea', wallC: '#8fb0ff', wallD: '#ffe88a', wallE: '#3f66ee', roofDark: '#8fa6ea', roofLight: '#f6f3ea', trim: '#ffffff', glass: '#2747c4', metal: '#d5dcf0', concrete: '#eceae2', ride: '#ff3f86', wood: '#ffe88a', leafA: '#2ea66f', leafB: '#ffd21f', trunk: '#2747c4', accA: '#3f66ee', accB: '#ffd21f', accC: '#2ea66f', dirt: '#ffe08a', lamp: '#ffd21f', signA: '#ffd21f', signB: '#3f66ee', carA: '#ffffff', carB: '#ffd21f', carC: '#3f66ee', black: '#17172a', skin: '#ffd9b8', jersey: '#ff3f86', pants: '#ffffff', helmet: '#ffffff', frame: '#ff3f86', rim: '#ffffff', shoe: '#ff3f86', jersey2: '#ffd21f', jersey3: '#52c58c', pedA: '#ffffff', pedB: '#8fb0ff', pedC: '#ffd21f', stone: '#dfe5f7', taxi: '#ffd21f', head: '#ffffff', tail: '#3f66ee', tile: '#3f66ee', base: '#17172a', puff: '#ffffff', skateA: '#ffd21f', skateB: '#ffffff' })
  },
  {
    id: 'after-rain', name: 'After rain', kind: 2,
    note: 'Midnight, in the last of the rain. Wet streets mirror the shop lights, and glowing green edges show where you can ride.',
    sun: dir(-.42, .78, .55), sunC: [.17, .27, .31], sky: [.075, .125, .15], gnd: [.045, .055, .055], fog: '#07100f', bg: '#060c0c',
    pal: pal({ road: '#3b4245', walk: '#6d7271', curb: '#8c908c', paint: '#d9ddd2', lane: '#2f5a57', grass: '#3f6a45', grass2: '#4d7a4d', path: '#8a7b62', water: '#0c2a2e', wallA: '#8c4a3c', wallB: '#a88a72', wallC: '#b3ab98', wallD: '#5a7472', wallE: '#94673f', roofDark: '#363b3e', roofLight: '#62686a', trim: '#aeb0a6', glass: '#22383c', metal: '#7e8786', concrete: '#7d8280', ride: ['#3dffb0', 1], wood: '#8a6847', leafA: '#3a6a3c', leafB: '#8a6a2e', trunk: '#4a382c', accA: '#c4402f', accB: '#d99a2e', accC: '#2a7a72', dirt: '#6d5240', lamp: ['#ffc27a', 5], signA: ['#ff4a30', 2.6], signB: ['#38f0c0', 1.9], carA: '#c9cdca', carB: '#3f6c78', carC: '#8d3329', black: '#15191a', skin: '#c08a66', jersey: ['#f4ffe0', .32], pants: '#2b3134', helmet: ['#ffffff', .3], frame: ['#3dffb0', .7], rim: ['#ffffff', .35], shoe: '#ffffff', jersey2: ['#ffb23d', .22], jersey3: ['#ff6a4a', .22], pedA: '#b7a58c', pedB: '#4d7f86', pedC: '#c25a45', stone: '#7f8480', taxi: '#d9a52c', head: ['#f4fff2', 5], tail: ['#ff2c1a', 4], tile: '#7a4636', base: '#0b1211', puff: '#cfe6e2', skateA: '#5b8580', skateB: '#8b918e' })
  }
];
