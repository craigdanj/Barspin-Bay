// The Rider menu's room: the bike and rider on a turning stand, drawn with the same material and finish as the city.
import * as THREE from '../vendor/three.module.min.js';
import { Geo, M, T } from './geo.js';
import { shared as U, material } from './shader.js';
import { skyAt } from './sky.js';
import { RiderModel } from './rider.js';

const Y = 500, TOP = .24; // far above the map, so none of the city's shade or lamp light reaches in here
const SUN = new THREE.Vector3(-.5, .72, .62).normalize(), LIGHT = { sunC: [2.9, 2.55, 2.1], sky: [.5, .5, .56], gnd: [.4, .34, .3], back: [.2, .24, .25] };
const still = matchMedia('(prefers-reduced-motion:reduce)');

export class Room {
  constructor(view) {
    this.view = view; const s = this.scene = new THREE.Scene(), mat = material(0), add = (f, cast = true) => { const g = new Geo(); f(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = cast; m.receiveShadow = true; m.position.y = Y; s.add(m); return m; };
    add(g => { g.box(0, -.3, 0, 60, .3, 30, M.concrete, { type: T.slab }); g.box(0, 0, -4.6, 60, 9, .3, M.wallD, { type: T.corr }); g.box(0, 0, -4.4, 60, .35, .16, M.roofDark); g.box(0, 3.5, -4.4, 60, .12, .1, M.trim); }, false);
    const tyre = (g, m, r = .5) => { g.add(new THREE.TorusGeometry(r, r * .19, 8, 28), m, M.black); }, wheel = (g, x, y) => { const m = new THREE.Matrix4().makeTranslation(x, y, -4.28); tyre(g, m, .46); g.add(new THREE.TorusGeometry(.37, .03, 5, 26), m, M.rim); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; g.rod([x + Math.cos(a) * .37, y + Math.sin(a) * .37, -4.28], [x - Math.cos(a) * .37, y - Math.sin(a) * .37, -4.28], .012, M.rim, 3); } };
    add(g => { // tyres, spare wheels and a bench along the back wall
      for (let i = 0; i < 4; i++) tyre(g, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-3.6 + (i % 2) * .06, .1 + i * .19, -3.4)); wheel(g, -3.3, 2.5); wheel(g, -2.05, 2.5);
      g.box(2.6, .95, -3.8, 2.8, .1, 1, M.wood); for (const x of [1.35, 3.85]) for (const z of [-4.2, -3.4]) g.box(x, 0, z, .1, .95, .1, M.metal); g.box(1.9, 1.05, -3.8, .7, .34, .4, M.accA); g.box(1.9, 1.39, -3.8, .26, .06, .06, M.metal); for (const [x, m] of [[2.7, M.accB], [2.98, M.accC], [3.26, M.trim]]) g.cyl(x, 1.05, -3.85, .11, .11, .3, m, { seg: 12 });
    });
    this.stand = add(g => { g.cyl(0, 0, 0, 2.15, 2.05, TOP, M.roofDark, { seg: 56 }); g.cyl(0, TOP, 0, 1.96, 1.96, .012, M.trim, { seg: 56 }); g.cyl(0, TOP + .012, 0, 1.86, 1.86, .006, M.roofLight, { seg: 56 }); g.box(0, TOP + .012, 1.62, .5, .012, .16, M.trim); });
    this.model = new RiderModel(mat); s.add(this.model.root); this.pose = { x: 0, y: Y + TOP + .02, z: 0, yaw: 0, pitch: 0, roll: 0, steer: 1.1, v: 0, vy: 0, wheel: 0, crank: Math.PI / 2, squash: 0, down: 0, air: false, grind: false, boosting: false, trick: null, tt: 0, ut: 0 };
    this.cam = new THREE.PerspectiveCamera(28, 1, 1, 60); const l = this.sun = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 2; const c = l.shadow.camera; c.left = c.bottom = -5.5; c.right = c.top = 5.5; c.near = 1; c.far = 40; l.position.copy(SUN).multiplyScalar(18).setY(SUN.y * 18 + Y); l.target.position.set(0, Y, 0); s.add(l, l.target); this.open();
  }
  open() { this.yaw = 1.05; this.spin = 0; this.held = false; this.rest = 0; this.want = null; this.at = null; this.rider(true); }
  // Turn to a side and move in on one part: see MENU in wardrobe.js
  look(see) { if (this.see === see && this.at) return; this.see = see; if (!this.at) { this.at = see.slice(1); this.yaw = see[0]; return; } this.want = this.yaw + Math.atan2(Math.sin(see[0] - this.yaw), Math.cos(see[0] - this.yaw)); this.spin = 0; }
  rider(on) { const m = this.model; m.torso.visible = m.head.visible = on; for (const o of m.L) for (const k of ['th', 'sh', 'ua', 'fa', 'ft', 'hd']) o[k].visible = on; }
  turn(a) { this.yaw += a; this.spin = 0; this.rest = 2.5; this.want = null; }
  // side and foot: how much of the picture, 0 to 1, the list covers on the right and the buttons cover at the bottom
  render(look, dt, side, foot) {
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 6); this.at = this.at.map((a, i) => a + (this.see[i + 1] - a) * k); if (this.want !== null) { this.yaw += (this.want - this.yaw) * k; if (Math.abs(this.want - this.yaw) < .01) { this.want = null; this.rest = 3; } }
    else if (!this.held) { this.yaw += this.spin * dt; this.spin *= Math.exp(-dt * 3); if (this.rest > 0) this.rest -= dt; else if (!still.matches) this.yaw += dt * .45; }
    const v = this.view; v.size(); v.clock += dt; const { r, W, H } = v, c = this.cam, [high, tall] = this.at, t = Math.tan(Math.PI / 180 * 14), d = Math.max(tall / 2 / t / (1 - foot), Math.min(3.7, tall * 1.35) / 2 / t / (W * (1 - side) / H)), mid = Y + TOP + high;
    this.pose.yaw = this.yaw; this.stand.rotation.y = this.yaw; this.model.wear(look); this.model.update(this.pose, dt); c.aspect = W / H; c.setViewOffset(W, H, W * side / 2, H * foot * .5, W, H); c.position.set(0, mid + d * .2, d); c.lookAt(0, mid, 0); c.updateMatrixWorld(true);
    skyAt(16.5, look, 0).pal.forEach((p, i) => U.uPal.value[i].copy(p)); U.uTime.value = v.clock % 4000; U.uN.value = U.uL.value = U.uWet.value = U.uReflOn.value = U.uClip.value = 0; U.uRefl.value = v.none; U.uSun.value.copy(SUN); U.uSunC.value.fromArray(LIGHT.sunC); U.uSky.value.fromArray(LIGHT.sky); U.uGnd.value.fromArray(LIGHT.gnd); U.uFogN.value = 90; U.uFogF.value = 200;
    r.info.reset(); r.shadowMap.needsUpdate = true; r.setClearColor((this.bg ??= new THREE.Color()).setRGB(...LIGHT.back), 1); r.setRenderTarget(v.rt); r.render(this.scene, c); v.finish(0, 0, 0, 0, 1);
  }
}
