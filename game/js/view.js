// Draws the city: scene, fixed camera, shadows, reflections and the finish pass. Tuned for phones first.
import * as THREE from '../vendor/three.module.min.js';
import { Geo, M, T } from './geo.js';
import { carGeo } from './kit.js';
import { LAND, TERRAIN, heightAt, inWater, level } from './surface.js';
import { shared as U, material, WORLD, quadVert, brightFrag, blurFrag, finishFrag } from './shader.js';
import { skyAt } from './sky.js';
import { RiderModel } from './rider.js';
import { Room } from './room.js';
import { JOBS, TOKENS } from './content.js';
import { dress } from './wardrobe.js';

const PITCH = 50 * Math.PI / 180, BACK = new THREE.Vector3(Math.cos(PITCH) / Math.SQRT2, Math.sin(PITCH), Math.cos(PITCH) / Math.SQRT2);
export const QUALITY = { high: { dpr: 2, refl: 2, taps: 10, shadow: 2048, aa: 4 }, medium: { dpr: 1.6, refl: 2, taps: 7, shadow: 1536, aa: 4 }, low: { dpr: 1.15, refl: 4, taps: 4, shadow: 1024, aa: 2 } };

export class View {
  constructor(canvas, stage, city) {
    this.stage = stage; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    // Some Android phones cannot draw to half-float pictures, or not with smoothed edges: use what this one has
    const gl = r.getContext(), half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); this.type = half ? THREE.HalfFloatType : THREE.UnsignedByteType; this.maxAA = Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, half ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES) || []));
    this.scene = new THREE.Scene(); this.mCity = material(1); this.mAct = material(0); this.water = new THREE.Group(); this.scene.add(this.water); this.puffs = []; this.trail = []; this.clock = 0; this.zoom = 38; this.dist = 38; this.fade = 1; this.boostK = 0; this.look = new THREE.Vector3(); this.focus = new THREE.Vector3(); this.W = this.H = 0;
    for (const g of city.ground.chunks(48)) this.put(g, this.mCity, false); for (const g of city.solid.chunks(48)) this.put(g, this.mCity, true); for (const g of city.water.chunks(96)) this.put(g, this.mCity, false, this.water);
    this.plant(city.trees); this.maps(city); this.actors(city); this.passes();
    this.cam = new THREE.PerspectiveCamera(28, 1, 10, 300); this.rcam = new THREE.PerspectiveCamera(); const s = this.sun = new THREE.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.bias = -.0006; s.shadow.normalBias = .05; s.shadow.radius = 1.6; this.scene.add(s, s.target);
    this.quality('high');
  }
  put(g, m, cast, parent = this.scene) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
  quality(name) { const q = this.q = QUALITY[name]; this.dpr = Math.min(devicePixelRatio || 1, q.dpr); U.uTaps.value = q.taps; const s = this.sun.shadow; if (s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null; } this.W = 0; }

  /* ---------- scene ---------- */
  plant(trees) {
    // Round leaf shapes with shared corners, so each tree stays cheap
    const ball = (() => { const g = new THREE.IcosahedronGeometry(1, 2).attributes.position, id = new Map(), v = [], ix = []; for (let i = 0; i < g.count; i++) { const k = [g.getX(i), g.getY(i), g.getZ(i)].map(n => n.toFixed(3)).join(); let n = id.get(k); if (n === undefined) { id.set(k, n = v.length); v.push([g.getX(i), g.getY(i), g.getZ(i)]); } ix.push(n); } return { v, ix }; })();
    const blob = (g, x, y, z, r, sy, mat) => { const at = g.m.length; for (const p of ball.v) { const k = 1 + .1 * Math.sin(p[0] * 5 + x * 3) * Math.cos(p[2] * 5 + z) + .07 * Math.sin(p[1] * 7 + p[0] * 3); g.vert([x + p[0] * k * r, y + p[1] * k * r * sy, z + p[2] * k * r], p, mat, 0, 0, 0, T.leaf); } for (const i of ball.ix) g.ix.push(at + i); };
    const kinds = [0, 1].map(k => { const g = new Geo(), m = k ? M.leafB : M.leafA; g.cyl(0, 0, 0, .2, .13, 2.4, M.trunk, { seg: 6 }); blob(g, 0, 3.5, 0, 1.75, .86, m); blob(g, 1.05, 2.95, .5, 1.1, .85, m); blob(g, -.95, 3.05, .55, 1.15, .85, m); blob(g, .1, 2.95, -1.05, 1.15, .85, m); return g; });
    const con = new Geo(); con.cyl(0, 0, 0, .18, .12, 1.4, M.trunk, { seg: 6 }); for (let i = 0; i < 4; i++) con.cyl(0, 1 + i * 1.15, 0, 1.75 - i * .38, .15, 1.75, M.leafA, { seg: 10, type: T.leaf }); kinds.push(con); const bush = new Geo(); blob(bush, 0, .45, 0, .9, .75, M.leafA); blob(bush, .7, .35, .3, .62, .8, M.leafA); kinds.push(bush);
    const geo = kinds.map(g => g.build()), bins = new Map(); trees.forEach((t, i) => { const k = `${t.k},${Math.floor(t.x / 72)},${Math.floor(t.z / 72)}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push([t, i]); });
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (const l of bins.values()) { const im = new THREE.InstancedMesh(geo[l[0][0].k], this.mCity, l.length); l.forEach(([t, i], n) => im.setMatrixAt(n, mt.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(Y, t.r), new THREE.Vector3(t.s, t.s * (.92 + (i % 5) * .05), t.s)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im); }
  }
  // Two maps looked up by position: shade where things meet the ground, and pools of lamp light
  maps(city) {
    const n = 1024, a = new Float32Array(n * n), ix = v => Math.max(0, Math.min(n - 1, Math.round((v / WORLD + .5) * n))), fill = (x, z, w, d, k) => { for (let j = ix(z - d / 2); j <= ix(z + d / 2); j++) for (let i = ix(x - w / 2); i <= ix(x + w / 2); i++) if (a[j * n + i] < k) a[j * n + i] = k; };
    for (const [x, z, w, d, h] of city.foot) fill(x, z, w, d, Math.min(1, h / 5)); for (const t of city.trees) fill(t.x, t.z, t.s * 2.6, t.s * 2.6, .7);
    let s = a, o = new Float32Array(n * n); const blur = (st, ot, r = 3) => { for (let j = 0; j < n; j++) { let q = 0; for (let i = -r; i < n; i++) { if (i + r < n) q += s[j * ot + (i + r) * st]; if (i - r - 1 >= 0) q -= s[j * ot + (i - r - 1) * st]; if (i >= 0) o[j * ot + i * st] = q / (2 * r + 1); } } [s, o] = [o, s]; }; for (let k = 0; k < 2; k++) { blur(1, n); blur(n, 1); }
    const px = new Uint8Array(n * n); for (let i = 0; i < px.length; i++) px[i] = 255 * (1 - .66 * Math.min(1, s[i] * 1.15)); const t = new THREE.DataTexture(px, n, n, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uAO.value = t;
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
    for (const l of city.lights) { const x = (l.x / WORLD + .5) * S, y = (l.z / WORLD + .5) * S, r = l.r * 4.9, q = g.createRadialGradient(x, y, 0, x, y, r), f = k => `rgba(${l.c.join()},${k * l.i})`; q.addColorStop(0, f(.72)); q.addColorStop(.25, f(.5)); q.addColorStop(.6, f(.17)); q.addColorStop(1, f(0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const lt = new THREE.CanvasTexture(c); lt.flipY = false; lt.generateMipmaps = false; lt.minFilter = THREE.LinearFilter; lt.colorSpace = THREE.NoColorSpace; U.uLM.value = lt;
    // On a mountain, light and shade need to know how high the ground is
    const m = LAND.hills ? WORLD : 1, hd = new Uint16Array(m * m); if (m > 1) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) hd[j * m + i] = THREE.DataUtils.toHalfFloat(TERRAIN[0].at(i + .5 - m / 2, j + .5 - m / 2)); const ht = new THREE.DataTexture(hd, m, m, THREE.RedFormat, THREE.HalfFloatType); ht.unpackAlignment = 2; ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; U.uGH.value = ht;
  }
  actors(city) {
    this.hero = new RiderModel(this.mAct); this.scene.add(this.hero.root); this.riders = [[M.jersey2, M.accC], [M.jersey3, M.accB], [M.jersey4, M.trim]].map(([jersey, frame]) => { const m = new RiderModel(this.mCity, { jersey, frame, helmet: M.trim, pants: M.black, tyre: M.black, rims: M.rim, grip: M.ride, seat: M.black, kicks: M.shoe, hair: M.trunk, pack: M.black, tone: M.skin }); this.scene.add(m.root); return m; });
    const cars = [M.carA, M.taxi, M.carB, M.carC].flatMap(m => [0, 1].map(van => { const g = new Geo(); carGeo(g, m, 0, 0, 0, 0, van && m !== M.taxi); return g.build(); })); this.carM = Array.from({ length: LAND.cars }, (_, i) => this.put(cars[i * 5 % 8], this.mCity, true));
    const ped = Array.from({ length: 6 }, (_, i) => { const g = new Geo(), top = [M.pedA, M.pedB, M.pedC, M.accB, M.accA, M.trim][i], bot = [M.black, M.pedB, M.accC][i % 3]; for (const s of [1, -1]) { const at = g.f.length; g.cyl(-.11 * s, 0, 0, .09, .11, .85, bot, { seg: 6, type: T.leg, seed: i * .37 }); for (let k = at; k < g.f.length; k += 4) g.f[k] = s; } g.cyl(0, .8, 0, .2, .25, .68, top, { seg: 9 }); g.ball(0, 1.7, 0, .17, M.skin); g.ball(0, 1.77, -.03, .175, i % 3 ? M.black : top, { sy: .8 }); return g.build(); }); this.pedM = Array.from({ length: LAND.people }, (_, i) => { const m = this.put(ped[i % 6], this.mCity, true); m.scale.setScalar(1.25); return m; });
    // Reading aids: landing ring, goals, job rings, tokens, trail and dust
    const ring = (r0, r1, n = 36) => { const g = new Geo(); for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, P = (t, r) => [Math.cos(t) * r, 0, Math.sin(t) * r]; g.quad(P(a, r0), P(a, r1), P(b, r1), P(b, r0), M.ride, T.mark, 0, 1, 1, [0, 1, 0]); } return g; };
    this.land = this.put(ring(.78, 1).build(), this.mAct, false); this.goal = this.put(ring(3.5, 4.1).build(), this.mAct, false); this.goal2 = this.put(ring(2.4, 2.7).build(), this.mAct, false); const pin = new Geo(); pin.cyl(0, 0, 0, .02, .8, 1.4, M.ride, { seg: 4 }); this.pin = this.put(pin.build(), this.mAct, true);
    const jobs = { race: g => { g.box(0, 0, 0, .12, 2, .12, M.trim); g.box(.62, 1.1, 0, 1.2, .8, .06, M.ride); }, run: g => { g.box(0, .3, 0, 1.1, .9, 1.1, M.ride); g.box(0, .3, 0, 1.14, .92, .28, M.trim); }, jam: g => { g.ball(0, .8, 0, .75, M.ride); g.cyl(0, .7, 0, .95, .95, .2, M.trim, { seg: 14 }); } };
    const rg = ring(2.7, 3.1).build(), kinds = Object.fromEntries(Object.entries(jobs).map(([k, f]) => { const g = new Geo(); f(g); return [k, g.build()]; })); this.jobM = JOBS.map(j => { const y = heightAt(j.x, j.z), a = this.put(rg, this.mAct, false), b = this.put(kinds[j.kind], this.mAct, true); a.position.set(j.x, y + .08, j.z); b.position.set(j.x, y + 2.6, j.z); return { a, b, y }; });
    const coin = new Geo(); coin.add(new THREE.CylinderGeometry(.62, .62, .16, 6), new THREE.Matrix4().makeRotationX(Math.PI / 2), M.ride); coin.add(new THREE.CylinderGeometry(.34, .34, .22, 6), new THREE.Matrix4().makeRotationX(Math.PI / 2), M.trim); this.coinG = coin.build(); this.tokM = TOKENS.map(t => { const m = this.put(this.coinG, this.mAct, true); m.position.set(t.x, t.y, t.z); return m; });
    const N = this.TN = 34, tg = this.trailG = new THREE.BufferGeometry(); for (const [k, s, v] of [['position', 3], ['normal', 3, [0, 1, 0]], ['aM', 4, [M.ride, 0, 0, 0]], ['aF', 4, [0, 0, 0, T.mark]]]) { const a = new Float32Array(N * 2 * s); if (v) for (let i = 0; i < a.length; i++) a[i] = v[i % s]; tg.setAttribute(k, new THREE.BufferAttribute(a, s)); } const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix); this.put(tg, this.mAct, false).frustumCulled = false;
    const pg = new Geo(); pg.ball(0, 0, 0, 1, M.puff, { seg: 8 }); this.dust = new THREE.InstancedMesh(pg.build(), this.mAct, 48); this.dust.frustumCulled = false; this.scene.add(this.dust); this.puffs = Array.from({ length: 48 }, () => ({ l: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 0 })); this.pi = 0;
  }
  puff(x, y, z, n, pw, s) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; Object.assign(this.puffs[this.pi++ % 48], { l: 1, x, y: y + .1, z, vx: Math.cos(a) * pw * Math.random(), vz: Math.sin(a) * pw * Math.random(), vy: pw * (.3 + Math.random() * .8), s: s * (.6 + Math.random() * .7) }); } }

  /* ---------- targets and passes ---------- */
  passes() {
    this.qc = new THREE.Camera(); this.qs = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.qs.add(this.quad); const v2 = () => new THREE.Vector2();
    const pass = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: quadVert, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
    this.pB = pass(brightFrag, { tC: null, uRes: v2(), uTh: .9 }); this.pBl = pass(blurFrag, { tC: null, uRes: v2(), uDir: v2() }); this.pF = pass(finishFrag, { tC: null, tB: null, tB2: null, uRes: v2(), uTime: 0, uPx: 1, uTilt: 1, uN: 0, uRain: 0, uBoost: 0, uFade: 1 }); this.none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.none.needsUpdate = true;
  }
  size() {
    const w = Math.max(2, Math.round(this.stage.clientWidth * this.dpr)), h = Math.max(2, Math.round(this.stage.clientHeight * this.dpr)); if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); for (const t of this.rts || []) t.dispose();
    const type = this.type, HF = { type, depthBuffer: false }, RT = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), o); this.rt = RT(w, h, { type, samples: Math.min(this.q.aa, this.maxAA) }); this.rf = RT(w / this.q.refl, h / this.q.refl, { type }); this.b = [RT(w / 4, h / 4, HF), RT(w / 4, h / 4, HF), RT(w / 16, h / 16, HF), RT(w / 16, h / 16, HF)]; this.rts = [this.rt, this.rf, ...this.b];
  }
  draw(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  aim() { // The angle never changes. The camera only follows the rider.
    const asp = this.W / this.H, c = this.cam, fit = Math.max(1, Math.min(1.75, 1.15 / asp)), d = this.dist * fit, p = this.look.clone();
    c.aspect = asp; c.near = d * .3; c.far = d * 1.5 + 160; c.position.copy(p).addScaledVector(BACK, d); c.up.set(0, 1, 0); c.lookAt(p); c.updateProjectionMatrix(); c.updateMatrixWorld(true); U.uFogN.value = d + 14; U.uFogF.value = d + 95; return { p, ext: (24 + this.dist * .34) * fit };
  }
  ground(px, py, y) { const v = new THREE.Vector3(px / this.stage.clientWidth * 2 - 1, 1 - py / this.stage.clientHeight * 2, .5).unproject(this.cam).sub(this.cam.position), t = (y - this.cam.position.y) / v.y; return [this.cam.position.x + v.x * t, this.cam.position.z + v.z * t]; }

  /* ---------- one frame ---------- */
  sync(game, dt) {
    const h = game.hero, mt = (this.mt ??= new THREE.Matrix4()), qI = (this.qI ??= new THREE.Quaternion()), P = (this.P ??= new THREE.Vector3()), S = (this.S ??= new THREE.Vector3()), t = this.clock += dt;
    this.hero.wear(dress(game.save.look, game.save.rider)); this.hero.update(h, dt); this.riders.forEach((m, i) => { const r = game.rivals[i], on = Math.hypot(r.x - h.x, r.z - h.z) < 110; m.root.visible = on; if (on) m.update(r, dt); });
    game.traffic.cars.forEach((c, i) => { const m = this.carM[i]; m.position.set(c.x, 0, c.z); m.rotation.y = Math.atan2(c.dx, c.dz); }); [...game.traffic.cars].sort((a, b) => (a.x - h.x) ** 2 + (a.z - h.z) ** 2 - (b.x - h.x) ** 2 - (b.z - h.z) ** 2).slice(0, 6).forEach((c, i) => U.uCars.value[i].set(c.x, c.z, c.dx, c.dz));
    game.people.list.forEach((p, i) => { const m = this.pedM[i]; m.visible = Math.abs(p.x - h.x) < 90 && Math.abs(p.z - h.z) < 90; if (m.visible) { m.position.set(p.x, .12 + Math.sin(Math.PI * Math.min(1, p.hop * 2)) * .5, p.z); m.rotation.y = p.yaw; } });
    this.puffs.forEach((q, i) => { if (q.l > 0) { q.l -= dt * 1.7; q.vy -= 5 * dt; q.x += q.vx * dt; q.y = Math.max(q.y + q.vy * dt, .05); q.z += q.vz * dt; } const s = Math.max(0, q.l) * q.s; this.dust.setMatrixAt(i, mt.compose(P.set(q.x, q.y, q.z), qI, S.set(s, s, s))); }); this.dust.instanceMatrix.needsUpdate = true;
    const lead = h.track || h.loop ? 0 : .32, hv = h.v * lead; this.focus.set(h.x + Math.sin(h.yaw) * hv, h.y * LAND.follow, h.z + Math.cos(h.yaw) * hv); this.look.lerp(this.focus, 1 - Math.exp(-dt * 5)); this.dist += (this.zoom + (h.v > 13 ? 4 : 0) + Math.min(5, h.y) - this.dist) * Math.min(1, dt * 3);
    U.uFocus.value.set(h.x, h.y, h.z); U.uHeadP.value.set(h.x + Math.sin(h.yaw) * .6, h.y + 1.1, h.z + Math.cos(h.yaw) * .6); U.uHeadD.value.set(Math.sin(h.yaw), -.2, Math.cos(h.yaw)).normalize();
    // The landing ring closes up while a trick still has too long to go
    const pr = h.air ? h.predict() : null; this.land.visible = !!pr && pr.t > .12 && h.airT > .06; if (this.land.visible) { const safe = !h.trick || (1 - h.tt) * h.trick.t < pr.t + .1; this.land.position.set(pr.x, pr.y + .07, pr.z); this.land.scale.setScalar((.8 + pr.t * 1.1) * (safe ? 1 : .55 + .15 * Math.sin(t * 30))); }
    const g = game.demo ? null : game.target(), show = g && !g.quiet; this.goal.visible = this.pin.visible = !!show; if (show) { const y = heightAt(g.x, g.z); this.goal.position.set(g.x, Math.max(y, 0) + .1, g.z); this.pin.position.set(g.x, Math.max(y, 0) + 4 + Math.sin(t * 3) * .3, g.z); this.pin.rotation.y = t * 1.6; }
    const g2 = game.job?.kind === 'race' && game.phase !== 'free' ? game.gates[game.gate + 1] : null; this.goal2.visible = !!g2; if (g2) this.goal2.position.set(g2.x, Math.max(0, heightAt(g2.x, g2.z)) + .1, g2.z);
    this.jobM.forEach((m, i) => { const on = !game.demo && !game.job, ok = on && game.canStart(JOBS[i]); m.a.visible = on; m.b.visible = ok; m.b.rotation.y = t * 1.2; m.b.position.y = m.y + 2.6 + Math.sin(t * 2.4 + i) * .2; m.a.scale.setScalar(ok ? 1 : .6); }); this.tokM.forEach((m, i) => { m.visible = !game.demo && !game.found.tokens.includes(i); m.rotation.y = t * 2.2 + i; });
    const tr = this.trail, N = this.TN; if (h.air && h.airT > .05 || h.grind || h.boosting || h.track) tr.unshift([h.x, h.y + .3, h.z]); else { tr.pop(); tr.pop(); } if (tr.length > N) tr.length = N; const p = this.trailG.attributes.position; for (let i = 0; i < N; i++) { const q = tr[Math.min(i, tr.length - 1)] || [0, -9, 0], r = tr.length ? .2 * (1 - i / N) : 0, a = tr[Math.min(i + 1, tr.length - 1)] || q, b = tr[Math.max(0, Math.min(i, tr.length - 1) - 1)] || q; let dx = b[2] - a[2], dz = a[0] - b[0]; const l = Math.hypot(dx, dz) || 1; dx *= r / l; dz *= r / l; p.setXYZ(i * 2, q[0] - dx, q[1], q[2] - dz); p.setXYZ(i * 2 + 1, q[0] + dx, q[1], q[2] + dz); } p.needsUpdate = true;
    if (dt) this.fade += (1 - this.fade) * Math.min(1, dt * 2.6); this.boostK += ((h.boosting ? 1 : 0) - this.boostK) * Math.min(1, dt * 6);
  }
  render(game) {
    this.size(); const { r, scene, cam, rcam, mCity, W, H } = this, { p, ext } = this.aim(), s = skyAt(game.tod, dress(game.save.look, game.save.rider), game.wet); r.info.reset();
    s.pal.forEach((c, i) => U.uPal.value[i].copy(c)); U.uTime.value = this.clock % 4000; U.uN.value = s.n; U.uL.value = s.lamps; U.uWet.value = s.wet; U.uSun.value.copy(s.sun); U.uSunC.value.fromArray(s.sunC); U.uSky.value.fromArray(s.sky); U.uGnd.value.fromArray(s.gnd); U.uFog.value.fromArray(s.fog); mCity.uniforms.uCut.value = 1;
    const L = this.sun, sc = L.shadow.camera, far = Math.max(210, ext * 1.7), tx = ext * 8 / this.q.shadow; if (Math.abs(sc.right - ext) > .01) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = far * 2.3; sc.updateProjectionMatrix(); } const sp = p.clone(); sp.x = Math.round(sp.x / tx) * tx; sp.z = Math.round(sp.z / tx) * tx; L.target.position.copy(sp); L.position.copy(sp).addScaledVector(s.sun, far); L.target.updateMatrixWorld(); r.shadowMap.needsUpdate = true;
    const bg = (this.bg ??= new THREE.Color()); U.uReflOn.value = 0; U.uRefl.value = this.none;
    if (s.wet > .01 && !LAND.hills || this.wetView(p, ext)) { // mirror image, for water and wet streets
      rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); const u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); rcam.up.set(u.x, -u.y, u.z); rcam.lookAt(p.x, -p.y, p.z); rcam.updateMatrixWorld(true); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      U.uTexMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); U.uClip.value = 1; const c = mCity.uniforms.uCut.value; mCity.uniforms.uCut.value = 0; this.water.visible = false; r.setRenderTarget(this.rf); r.setClearColor(bg.setRGB(...s.back), 1); r.render(scene, rcam); this.water.visible = true; U.uClip.value = 0; mCity.uniforms.uCut.value = c; U.uReflOn.value = 1; U.uRefl.value = this.rf.texture;
    }
    r.setClearColor(bg.setRGB(...s.back).multiplyScalar(.6), 1); r.setRenderTarget(this.rt); r.render(scene, cam); this.finish(s.n, s.rain, 1, this.boostK, this.fade);
    return s;
  }
  get room() { return this.stand ??= new Room(this); } // built the first time someone opens the Rider menu
  // Glow, film colour and the rest of the finish, from the drawn picture to the screen
  finish(n, rain, tilt, boost, fade) {
    const { W, H } = this, [b1, b2, b3, b4] = this.b; this.pB.uniforms.tC.value = this.rt.texture; this.pB.uniforms.uRes.value.set(b1.width, b1.height); this.pB.uniforms.uTh.value = 1.1 - .55 * n; this.draw(this.pB, b1); const bl = (a, b, x, y) => { const u = this.pBl.uniforms; u.tC.value = a.texture; u.uRes.value.set(b.width, b.height); u.uDir.value.set(x, y); this.draw(this.pBl, b); }; bl(b1, b2, 1, 0); bl(b2, b1, 0, 1); bl(b1, b3, 1, 0); bl(b3, b4, 0, 1); bl(b4, b3, 1.6, 0); bl(b3, b4, 0, 1.6);
    const f = this.pF.uniforms; f.tC.value = this.rt.texture; f.tB.value = b1.texture; f.tB2.value = b4.texture; f.uRes.value.set(W, H); f.uTime.value = this.clock % 500; f.uPx.value = Math.max(.8, this.dpr * Math.min(1.25, H / this.dpr / 720)); f.uTilt.value = tilt; f.uN.value = n; f.uRain.value = rain; f.uBoost.value = boost; f.uFade.value = fade; this.draw(this.pF, null);
  }
  wetView(p, e) { for (const a of [-1, -.5, 0, .5, 1]) for (const b of [-1, -.5, 0, .5, 1]) if (inWater(p.x + a * e, p.z + b * e) && Math.abs(level(p.x + a * e, p.z + b * e)) < 1) return true; return false; }
}
