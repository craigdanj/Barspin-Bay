// Ties it together: scene, camera, traffic, controls, the three render finishes and the interface.
import * as THREE from '../vendor/three.module.min.js';
import { buildCity, carGeo, Geo, M, T, SPOTS, ROUTE, heightAt, lakeR, LAKE } from './world.js';
import { LOOKS } from './looks.js';
import { shared as U, material, quadVert, brightFrag, blurFrag, finishFrag } from './shader.js';
import { Ride, RiderModel, TRICKS } from './ride.js';

const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
await new Promise(r => setTimeout(r, 30)); // let the page paint first
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('load').textContent = 'This prototype needs WebGL, which is turned off in this browser.'; throw e; }
renderer.autoClear = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;

/* ---------- scene ---------- */
const scene = new THREE.Scene(), city = buildCity(), mCity = material(1), mAct = material(0);
const put = (g, mat, cast, parent = scene) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
put(city.ground, mCity, false); put(city.solid, mCity, true); const water = put(city.water, mCity, false);
{ // trees, four kinds, instanced
  const blob = (g, x, y, z, r, sy, mat) => { const b = new THREE.IcosahedronGeometry(1, 3), p = b.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .10 * Math.sin(v.x * 5 + x * 3) * Math.cos(v.z * 5 + z) + .07 * Math.sin(v.y * 7 + v.x * 3); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } b.deleteAttribute('uv'); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); b.attributes.normal.setXYZ(i, v.x, v.y, v.z); } g.add(b, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(r, r * sy, r)), mat, T.leaf); };
  const kinds = [0, 1].map(k => { const g = new Geo(), m = k ? M.leafB : M.leafA; g.cyl(0, 0, 0, .2, .13, 2.4, M.trunk, { seg: 7 }); blob(g, 0, 3.5, 0, 1.75, .86, m); blob(g, 1.05, 2.95, .5, 1.1, .85, m); blob(g, -.95, 3.05, .55, 1.15, .85, m); blob(g, .1, 2.95, -1.05, 1.15, .85, m); return g; });
  const con = new Geo(); con.cyl(0, 0, 0, .18, .12, 1.4, M.trunk, { seg: 6 }); for (let i = 0; i < 4; i++) con.cyl(0, 1 + i * 1.15, 0, 1.75 - i * .38, .15, 1.75, M.leafA, { seg: 11, type: T.leaf }); kinds.push(con);
  const bush = new Geo(); blob(bush, 0, .45, 0, .9, .75, M.leafA); blob(bush, .7, .35, .3, .62, .8, M.leafA); kinds.push(bush);
  kinds.forEach((g, k) => { const l = city.trees.filter(t => t.k === k), im = new THREE.InstancedMesh(g.build(), mCity, l.length); l.forEach((t, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(t.x, .1, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.r), new THREE.Vector3(t.s, t.s * (.92 + (i % 5) * .05), t.s)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); });
}
/* Ground contact shade and night light pools, both looked up by map position */
{
  const n = 512, a = new Float32Array(n * n), ix = v => Math.max(0, Math.min(n - 1, Math.round((v / 256 + .5) * n)));
  for (const [x, z, w, d, h] of city.foot) for (let j = ix(z - d / 2); j <= ix(z + d / 2); j++) for (let i = ix(x - w / 2); i <= ix(x + w / 2); i++) a[j * n + i] = Math.max(a[j * n + i], Math.min(1, h / 5));
  for (const t of city.trees) for (let j = ix(t.z - t.s * 1.3); j <= ix(t.z + t.s * 1.3); j++) for (let i = ix(t.x - t.s * 1.3); i <= ix(t.x + t.s * 1.3); i++) a[j * n + i] = Math.max(a[j * n + i], .7);
  const blur = (s, st, ot) => { const o = new Float32Array(n * n), r = 3; for (let j = 0; j < n; j++) { let q = 0; for (let i = -r; i < n; i++) { if (i + r < n) q += s[j * ot + (i + r) * st]; if (i - r - 1 >= 0) q -= s[j * ot + (i - r - 1) * st]; if (i >= 0) o[j * ot + i * st] = q / (2 * r + 1); } } return o; };
  let b = a; for (let k = 0; k < 3; k++) b = blur(blur(b, 1, n), n, 1);
  const px = new Uint8Array(n * n * 4); b.forEach((v, i) => { px[i * 4] = 255 * (1 - .66 * Math.min(1, v * 1.15)); px[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(px, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uAO.value = t;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter';
  for (const l of city.lights) { const x = (l.x / 256 + .5) * 1024, y = (l.z / 256 + .5) * 1024, r = l.r * 4.9, q = g.createRadialGradient(x, y, 0, x, y, r), s = (k => `rgba(${l.c.join()},${k * l.i})`); q.addColorStop(0, s(.72)); q.addColorStop(.25, s(.5)); q.addColorStop(.6, s(.17)); q.addColorStop(1, s(0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const lt = new THREE.CanvasTexture(c); lt.flipY = false; lt.colorSpace = THREE.NoColorSpace; U.uLM.value = lt;
}
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

/* ---------- riders, cars, people ---------- */
const hero = new Ride(Math.round(ROUTE.length * .955)); hero.demo = true; const heroM = new RiderModel(mAct); scene.add(heroM.root);
const rivals = [[.36, M.jersey2, M.accC], [.7, M.jersey3, M.accB]].map(([f, j, fr]) => { const r = new Ride(Math.round(ROUTE.length * f)), m = new RiderModel(mCity, j, fr, M.trim); r.demo = true; scene.add(m.root); return { r, m }; });
const loop = (x0, z0, x1, z1, rev) => { const p = [], r = 5, arc = (cx, cz, a) => { for (let i = 0; i < 8; i++) p.push([cx + Math.cos(a + i / 8 * Math.PI / 2) * r, cz + Math.sin(a + i / 8 * Math.PI / 2) * r]); }, ln = (a, b) => { const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let i = 0; i < n; i++) p.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); }; ln([x1, z0 + r], [x1, z1 - r]); arc(x1 - r, z1 - r, 0); ln([x1 - r, z1], [x0 + r, z1]); arc(x0 + r, z1 - r, Math.PI / 2); ln([x0, z1 - r], [x0, z0 + r]); arc(x0 + r, z0 + r, Math.PI); ln([x0 + r, z0], [x1 - r, z0]); arc(x1 - r, z0 + r, -Math.PI / 2); return rev ? p.reverse() : p; };
const loops = [loop(-69.8, -69.8, 69.8, -2.2), loop(-69.8, 2.2, 69.8, 69.8), loop(-74.2, -74.2, 74.2, 74.2, true)];
const cars = Array.from({ length: 12 }, (_, i) => { const L = i % 3, g = new Geo(); carGeo(g, [M.carA, M.taxi, M.carB, M.carC][(i * 3 + (i >> 2)) % 4], 0, 0, 0, 0, i % 5 === 4); const m = put(g.build(), mCity, true); return { L, s: loops[L].length * ((i - L) / 12 + .06 * L), v: 7, m, x: 0, z: 0, dx: 0, dz: 1 }; });
const at = (p, s) => { const n = p.length; s = ((s % n) + n) % n; const i = Math.floor(s), a = p[i], b = p[(i + 1) % n], f = s - i; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
const walks = [[-66, -66, -6, -6], [6, -66, 66, -6], [-66, 6, 66, 66], [-122, -66, -78, -6], [-122, 6, -78, 66], [-66, -122, -6, -78], [6, -122, 66, -78], [78, -66, 122, -6]].map(b => loop(b[0] + 2.7, b[1] + 2.7, b[2] - 2.7, b[3] - 2.7)); walks.push(Array.from({ length: 170 }, (_, k) => { const t = k / 170 * 6.28319, r = lakeR(t), x = Math.cos(t) * r; return [LAKE.x + Math.cos(t) * (r + 4), LAKE.z + Math.sin(t) * (r + 4 + 9 * Math.exp(-((x / 10) ** 2)))]; }));
const peds = Array.from({ length: 34 }, (_, i) => { const g = new Geo(), top = [M.pedA, M.pedB, M.pedC, M.accB][i % 4], bot = [M.pants, M.black, M.pedB][i % 3], sd = i * .37; const leg = (x, s) => { const c = new Geo(); c.cyl(x, 0, 0, .09, .11, .85, bot, { seg: 7, type: T.leg, seed: sd }); for (let k = 0; k < c.f.length; k += 4) c.f[k] = s; g.p.push(...c.p); g.n.push(...c.n); g.m.push(...c.m); g.f.push(...c.f); }; leg(-.11, 1); leg(.11, -1); g.cyl(0, .8, 0, .2, .25, .68, top, { seg: 10 }); g.ball(0, 1.7, 0, .17, M.skin); g.ball(0, 1.77, -.03, .175, i % 3 ? M.black : top, { sy: .8 }); const m = put(g.build(), mCity, true); m.scale.setScalar(1.25); const w = walks[i % 5 === 0 ? 8 : i % 8]; return { w, s: i * 47.3, v: 1.3 + (i % 5) * .12, d: i % 2 ? 1 : -1, m }; });
/* Readability aids: ring under the rider, landing ring, air trail */
const ringGeo = (r0, r1) => { const g = new Geo(); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.28319, b = (i + 1) / 32 * 6.28319, P = (t, r) => [Math.cos(t) * r, 0, Math.sin(t) * r]; g.quad(P(a, r0), P(a, r1), P(b, r1), P(b, r0), M.ride, T.mark, 0, 1, 1, [0, 1, 0]); } return g.build(); };
const land = put(ringGeo(.78, 1), mAct, false), goalRing = put(ringGeo(2.2, 2.6), mAct, false), goalPin = put((() => { const g = new Geo(); g.cyl(0, 0, 0, .02, .62, 1.1, M.ride, { seg: 4 }); return g.build(); })(), mAct, true);
const TN = 34, trailG = new THREE.BufferGeometry(); for (const [k, s, v] of [['position', 3], ['normal', 3, [0, 1, 0]], ['aM', 1, [M.ride]], ['aF', 4, [0, 0, 0, T.mark]]]) { const a = new Float32Array(TN * 2 * s); if (v) for (let i = 0; i < a.length; i++) a[i] = v[i % s]; trailG.setAttribute(k, new THREE.BufferAttribute(a, s)); } { const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); trailG.setIndex(ix); } put(trailG, mAct, false); const trail = [];
const puffN = 48, puffG = new Geo(); puffG.ball(0, 0, 0, 1, M.puff); const puffs = new THREE.InstancedMesh(puffG.build(), mAct, puffN); puffs.frustumCulled = false; scene.add(puffs); const PF = Array.from({ length: puffN }, () => ({ l: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 0 })); let pi = 0;
const puff = (x, y, z, n, pw, s) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = PF[pi++ % puffN]; Object.assign(q, { l: 1, x, y: y + .1, z, vx: Math.cos(a) * pw * Math.random(), vz: Math.sin(a) * pw * Math.random(), vy: pw * (.3 + Math.random() * .8), s: s * (.6 + Math.random() * .7) }); } };

/* ---------- camera and lights ---------- */
const cam = new THREE.PerspectiveCamera(28, 1, 10, 300), PITCH = 50 * Math.PI / 180, back = new THREE.Vector3(Math.cos(PITCH) / Math.SQRT2, Math.sin(PITCH), Math.cos(PITCH) / Math.SQRT2);
const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = 1.6; scene.add(sun, sun.target);
const focus = new THREE.Vector3(), look = new THREE.Vector3(); let zoom = 44, dist = 44, over = false, overK = 0;
function aim(asp) { // The angle never changes. Only position follows the rider.
  const fit = Math.max(1, Math.min(1.75, 1.15 / asp)), k = overK * overK * (3 - 2 * overK), d = (dist * (1 - k) + 455 * Math.max(1, 1.6 / asp) * k) * (1 + (fit - 1) * (1 - k)), p = look.clone().multiplyScalar(1 - k);
  cam.aspect = asp; cam.near = d * .35; cam.far = d * 1.5 + 120; cam.position.copy(p).addScaledVector(back, d); cam.up.set(0, 1, 0); cam.lookAt(p); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); U.uFogN.value = d + 14; U.uFogF.value = d + 95 + k * 300;
  const ext = (24 + dist * .34) * fit * (1 - k) + 178 * k, sc = sun.shadow.camera; if (Math.abs(sc.right - ext) > .01) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = 480; sc.updateProjectionMatrix(); } return { p, ext };
}

/* ---------- render ---------- */
const quadCam = new THREE.Camera(), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); quad.frustumCulled = false; quadScene.add(quad);
const pass = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: quadVert, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
const v2 = () => new THREE.Vector2(), pBright = pass(brightFrag, { tC: null, uRes: v2(), uTh: .9, uRect: new THREE.Vector4() }), pBlur = pass(blurFrag, { tC: null, uRes: v2(), uDir: v2() }), pFin = pass(finishFrag, { tC: null, tI: null, tD: null, tB: null, tB2: null, uRes: v2(), uFocusPx: v2(), uRect: new THREE.Vector4(), uLook: 0, uTime: 0, uPx: 1, uNear: 1, uFar: 2, uTilt: 1 });
let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), rt, rf, b1, b2, b3, b4;
const hf = { type: THREE.HalfFloatType, depthBuffer: false };
function size() {
  const w = Math.max(2, Math.round(stage.clientWidth * dpr)), h = Math.max(2, Math.round(stage.clientHeight * dpr)); if (w === W && h === H) return; W = w; H = h; renderer.setPixelRatio(1); renderer.setSize(W, H, false); for (const t of [rt, rf, b1, b2, b3, b4]) t?.dispose();
  rt = new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  rf = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { count: 2, type: THREE.HalfFloatType }); const q = [W >> 2, H >> 2], e = [W >> 4, H >> 4].map(v => Math.max(v, 2)); b1 = new THREE.WebGLRenderTarget(...q, hf); b2 = new THREE.WebGLRenderTarget(...q, hf); b3 = new THREE.WebGLRenderTarget(...e, hf); b4 = new THREE.WebGLRenderTarget(...e, hf);
}
const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(quadScene, quadCam); };
const rcam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), bg = new THREE.Color();
function renderLook(L, x, y, w, h) { // rectangle in device pixels from the bottom left
  const { p, ext } = aim(w / h); U.uLook.value = L.kind; L.pal.forEach((c, i) => U.uPal.value[i].copy(c)); U.uSun.value.copy(L.sun); U.uSunC.value.fromArray(L.sunC); U.uSky.value.fromArray(L.sky); U.uGnd.value.fromArray(L.gnd); U.uFog.value.set(L.fog);
  mCity.uniforms.uCut.value = overK < .3 ? 1 : 0; U.uCutR.value = 4.4;
  const tx = ext * 2 / 2048, sp = p.clone(); sp.x = Math.round(sp.x / tx / 4) * tx * 4; sp.z = Math.round(sp.z / tx / 4) * tx * 4; sun.target.position.copy(sp); sun.position.copy(sp).addScaledVector(L.sun, 210); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
  renderer.setClearColor(bg.set(L.bg), 1);
  U.uReflOn.value = 0; U.uRefl.value = black;
  if (L.kind !== 1) { // mirror image of the scene, for the lake and wet streets
    rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); const u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); rcam.up.set(u.x, -u.y, u.z); rcam.lookAt(p.x, -p.y, p.z); rcam.updateMatrixWorld(true); rcam.projectionMatrix.copy(cam.projectionMatrix); rcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uTexMat.value.copy(bias).multiply(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); U.uClip.value = 1; const c = mCity.uniforms.uCut.value; mCity.uniforms.uCut.value = 0; water.visible = false; renderer.setRenderTarget(rf); renderer.setClearColor(L.kind ? bg.setRGB(.045, .105, .115) : bg.setRGB(.42, .56, .58), 1); renderer.render(scene, rcam); water.visible = true; U.uClip.value = 0; mCity.uniforms.uCut.value = c; U.uReflOn.value = 1; U.uRefl.value = rf.textures[0]; renderer.setClearColor(bg.set(L.bg), 1);
  }
  rt.viewport.set(x, y, w, h); rt.scissor.set(x, y, w, h); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(scene, cam);
  if (L.kind !== 1) {
    pBright.uniforms.tC.value = rt.textures[0]; pBright.uniforms.uRes.value.set(b1.width, b1.height); pBright.uniforms.uTh.value = L.kind ? .55 : 1.1; pBright.uniforms.uRect.value.set(x / W, y / H, (x + w) / W, (y + h) / H); draw(pBright, b1);
    const bl = (a, b, dx, dy) => { pBlur.uniforms.tC.value = a.texture; pBlur.uniforms.uRes.value.set(b.width, b.height); pBlur.uniforms.uDir.value.set(dx, dy); draw(pBlur, b); };
    bl(b1, b2, 1, 0); bl(b2, b1, 0, 1); bl(b1, b3, 1, 0); bl(b3, b4, 0, 1); bl(b4, b3, 1.6, 0); bl(b3, b4, 0, 1.6);
  }
  const f = pFin.uniforms; f.tC.value = rt.textures[0]; f.tI.value = rt.textures[1]; f.tD.value = rt.depthTexture; f.tB.value = b1.texture; f.tB2.value = b4.texture; f.uRes.value.set(W, H); f.uRect.value.set(x, y, w, h); f.uLook.value = L.kind; f.uTime.value = U.uTime.value; f.uPx.value = Math.max(.8, dpr * Math.min(1.25, H / dpr / 720)) * (L.kind === 1 ? 1 - overK * .42 : 1); f.uNear.value = cam.near; f.uFar.value = cam.far; f.uTilt.value = 1 - overK * .4;
  renderer.setRenderTarget(null); renderer.setScissorTest(true); renderer.setScissor(x, y, w, h); renderer.setViewport(0, 0, W, H); quad.material = pFin; renderer.render(quadScene, quadCam); renderer.setScissorTest(false);
}

/* ---------- controls ---------- */
let cur = 0, all = false, auto = !calm, score = 0, ptr = null; const keys = new Set();
const manual = () => { if (auto) setAuto(false); if (over) setOver(false); };
const setAuto = v => { auto = v; hero.demo = v; $('auto').setAttribute('aria-pressed', v); if (v) hero.snap(); };
const setOver = v => { over = v; $('over').setAttribute('aria-pressed', v); };
const setAll = v => { all = v; $('compare').setAttribute('aria-pressed', v); document.querySelectorAll('#looks button').forEach((b, i) => b.setAttribute('aria-pressed', !v && i === cur)); $('hud').classList.toggle('off', v); $('tags').hidden = !v; $('title').textContent = v ? 'All three, same moment' : LOOKS[cur].name; $('note').textContent = v ? 'One ride drawn three ways at once. Pick a look on the left to see it full size with its own interface.' : LOOKS[cur].note; };
const setLook = (i, hash) => { cur = i; document.body.dataset.look = LOOKS[i].id; setAll(false); paintMap(); if (hash) history.replaceState(null, '', '#' + LOOKS[i].id); };
$('looks').innerHTML = LOOKS.map((l, i) => `<button data-i="${i}" aria-pressed="false"><i>${['road', 'walk', 'wallA', i === 0 ? 'wallB' : 'grass', 'water', 'ride'].map(k => { const c = l.pal[M[k]]; return `<u style="background:#${new THREE.Color(c.x, c.y, c.z).getHexString()}"></u>`; }).join('')}</i>${l.name}</button>`).join('');
$('tags').innerHTML = LOOKS.map(l => `<span>${l.name}</span>`).join('');
$('looks').onclick = e => { const b = e.target.closest('button'); if (b) setLook(+b.dataset.i, true); }; $('compare').onclick = () => setAll(!all); $('over').onclick = () => setOver(!over); $('auto').onclick = () => setAuto(!auto);
const RIDEKEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; if (e.metaKey || e.ctrlKey) return; if (RIDEKEYS[e.code] || e.code === 'Space') { e.preventDefault(); manual(); } if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') hero.hop(); const k = +e.key; if (k >= 1 && k <= 4) { hero.doTrick(k - 1); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); ptr = null; });
canvas.addEventListener('pointerdown', e => { canvas.focus(); if (all) return; canvas.setPointerCapture(e.pointerId); ptr = [e.offsetX, e.offsetY]; manual(); }); canvas.addEventListener('pointermove', e => { if (ptr) ptr = [e.offsetX, e.offsetY]; }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => ptr = null);
stage.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(82, Math.max(26, zoom * (1 + e.deltaY * .0012))); }, { passive: false });
$('tHop').onpointerdown = () => { manual(); hero.hop(); }; let tk = 0; $('tTrick').onpointerdown = () => { if (!hero.air) { manual(); hero.hop(); } setTimeout(() => hero.doTrick(tk++ % 4), 60); };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function input() {
  if (auto) { const a = hero.auto(); return a; }
  let x = 0, y = 0; for (const k of keys) if (RIDEKEYS[k]) { x += RIDEKEYS[k][0]; y += RIDEKEYS[k][1]; }
  if (x || y) { const r = Math.SQRT1_2; return { yaw: Math.atan2(x * r - y * r, -x * r - y * r), v: keys.has('ShiftLeft') ? 15 : 12 }; }
  if (ptr) { aim(stage.clientWidth / stage.clientHeight); ray.setFromCamera({ x: ptr[0] / stage.clientWidth * 2 - 1, y: 1 - ptr[1] / stage.clientHeight * 2 }, cam); plane.constant = -hero.y; if (ray.ray.intersectPlane(plane, hitP)) { const dx = hitP.x - hero.x, dz = hitP.z - hero.z, d = Math.hypot(dx, dz); if (d > .9) return { yaw: Math.atan2(dx, dz), v: Math.min(13, 3 + d * 1.3) }; } }
  return { yaw: null, v: 0 };
}

/* ---------- interface ---------- */
const mini = $('mini').getContext('2d'), map = document.createElement('canvas'); map.width = map.height = 768;
function paintMap() {
  const g = map.getContext('2d'), L = LOOKS[cur], c = k => { const q = L.pal[M[k]]; return '#' + new THREE.Color(q.x, q.y, q.z).getHexString(); }, S = 768 / 256, X = v => (v + 128) * S; g.fillStyle = c('walk'); g.fillRect(0, 0, 768, 768);
  g.fillStyle = c('grass'); g.fillRect(X(-66), X(6), 132 * S, 60 * S); g.fillStyle = c('road'); for (const a of [-72, 72]) { g.fillRect(X(a - 6), 0, 12 * S, 768); g.fillRect(0, X(a - 6), 768, 12 * S); } g.fillRect(0, X(-6), 768, 12 * S); g.fillRect(X(-6), 0, 12 * S, 128 * S);
  g.fillStyle = c('water'); g.beginPath(); for (let i = 0; i < 90; i++) { const t = i / 90 * 6.283, r = lakeR(t); g.lineTo(X(LAKE.x + Math.cos(t) * r), X(LAKE.z + Math.sin(t) * r)); } g.fill(); g.fillStyle = c('roofDark'); for (const [x, z, w, d, h] of city.foot) if (h > 3) g.fillRect(X(x - w / 2), X(z - d / 2), w * S, d * S);
  g.fillStyle = c('ride'); for (const [x, z, w, d, h] of city.foot) if (h < 2.4 && h > 1) g.fillRect(X(x - w / 2), X(z - d / 2), w * S, d * S); g.strokeStyle = c('ride'); g.lineWidth = 5; g.beginPath(); g.arc(X(-40), X(-42), 10 * S, 0, 7); g.stroke();
}
let goal = 0; const spotOf = () => SPOTS[goal];
function hud() {
  const s = spotOf(), dx = s.x - hero.x, dz = s.z - hero.z, d = Math.hypot(dx, dz); $('spot').textContent = s.name; $('dist').textContent = Math.round(d) + ' m away'; $('arrow').style.rotate = Math.atan2(dx - dz, -(dx + dz)) + 'rad'; $('kmh').textContent = Math.round(hero.v * 3.0); $('score').textContent = score.toLocaleString('en');
  const g = mini, S = 300 / 96; g.save(); g.fillStyle = '#' + bg.set(LOOKS[cur].bg).getHexString(); g.fillRect(0, 0, 300, 300); g.translate(150, 150); g.rotate(Math.PI / 4); g.scale(S / 3, S / 3); g.drawImage(map, -(hero.x + 128) * 3, -(hero.z + 128) * 3); g.restore();
  const dot = (x, z, r, c, o) => { let a = (x - hero.x - z + hero.z) * Math.SQRT1_2 * S, b = (x - hero.x + z - hero.z) * Math.SQRT1_2 * S; const l = Math.hypot(a, b); if (l > 128) { if (!o) return; a *= 128 / l; b *= 128 / l; } g.beginPath(); g.arc(150 + a, 150 + b, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#15171c'; g.stroke(); }; const q = LOOKS[cur].pal[M.ride], rc = '#' + bg.setRGB(q.x, q.y, q.z).getHexString(); dot(s.x, s.z, 11, rc, 1); for (const r of rivals) dot(r.r.x, r.r.z, 7, '#fff');
  g.save(); g.translate(150, 150); g.rotate(Math.atan2(Math.sin(hero.yaw) - Math.cos(hero.yaw), -(Math.sin(hero.yaw) + Math.cos(hero.yaw)))); g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 14); g.lineTo(0, 7); g.lineTo(-12, 14); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#15171c'; g.lineWidth = 7; g.stroke(); g.fill(); g.restore();
}
const pop = (a, b) => { const p = $('pop'); p.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; p.append(s); } p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); };

/* ---------- loop ---------- */
let last = performance.now(), acc = 0, now = 0, slow = 0, frames = 0, tn = 0, rn = 0; const mtx = new THREE.Matrix4(), qI = new THREE.Quaternion(), vP = new THREE.Vector3(), vS = new THREE.Vector3();
function events(r, me) { for (const e of r.ev.splice(0)) { if (e.t === 'land') { puff(r.x, r.y, r.z, 7, 2.2, .26); if (me && e.air > .42) { const pts = Math.round((e.d * 12 + (e.name ? 180 : 0)) / 10) * 10; score += pts; pop(e.name || (e.d > 8 ? 'Big air' : 'Clean'), `${e.d.toFixed(1)} m gap   +${pts}`); } } else if (e.t === 'splash') { puff(r.x, 0, r.z, 18, 5, .3); if (me) pop('Splash', 'Back on dry land in a second'); } } }
function sim(dt) {
  const inp = input(); hero.step(dt, inp); if (auto && hero.air && !hero.trick && hero.airT > .06 && hero.airT < .09 && hero.predict().t > .55) hero.doTrick([2, 0, 3, 1][tn++ % 4]);
  for (const { r } of rivals) { const a = r.auto(); r.step(dt, { yaw: a.yaw, v: a.v * .93 }); if (r.air && !r.trick && r.airT > .06 && r.airT < .09 && r.predict().t > .6) r.doTrick(rn++ % 4); }
}
function world(dt) {
  const rs = [hero, ...rivals.map(o => o.r)];
  cars.forEach((c, i) => { const p = loops[c.L]; let stop = false; for (const r of rs) if (r.y < 2) { const dx = r.x + Math.sin(r.yaw) * r.v * .5 - c.x, dz = r.z + Math.cos(r.yaw) * r.v * .5 - c.z, f = dx * c.dx + dz * c.dz, s = Math.abs(dx * c.dz - dz * c.dx); if (f > 0 && f < 11 && s < 3.2) stop = true; const ex = r.x - c.x, ez = r.z - c.z, ff = ex * c.dx + ez * c.dz, ss = ex * c.dz - ez * c.dx; if (r === hero && !auto && Math.abs(ff) < 2.5 && Math.abs(ss) < 1.25 && r.y < 1.1) { r.x = c.x + c.dx * ff + c.dz * Math.sign(ss) * 1.3; r.z = c.z + c.dz * ff - c.dx * Math.sign(ss) * 1.3; if (r.v > 4) pop('Bump'); r.v *= .5; } } for (const o of cars) if (o !== c && o.L === c.L) { const g = ((o.s - c.s) % p.length + p.length) % p.length; if (g < 9) stop = true; } c.v += ((stop ? 0 : 7) - c.v) * Math.min(1, dt * (stop ? 5 : 1.2)); c.s = (c.s + c.v * dt) % p.length; const a = at(p, c.s), b = at(p, c.s + 2.2), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; c.x = a[0]; c.z = a[1]; c.dx = (b[0] - a[0]) / l; c.dz = (b[1] - a[1]) / l; c.m.position.set(c.x, 0, c.z); c.m.rotation.y = Math.atan2(c.dx, c.dz); U.uCars.value[i].set(c.x, c.z, c.dx, c.dz); });
  for (const p of peds) { p.s += p.v * p.d * dt; const a = at(p.w, p.s), b = at(p.w, p.s + p.d); p.m.position.set(a[0], .12 + Math.abs(Math.sin(now * 7 + p.s)) * .02, a[1]); p.m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); }
  PF.forEach((q, i) => { if (q.l > 0) { q.l -= dt * 1.7; q.vy -= 5 * dt; q.x += q.vx * dt; q.y = Math.max(q.y + q.vy * dt, .05); q.z += q.vz * dt; } const s = Math.max(0, q.l) * q.s; puffs.setMatrixAt(i, mtx.compose(vP.set(q.x, q.y, q.z), qI, vS.set(s, s, s))); }); puffs.instanceMatrix.needsUpdate = true;
}
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; tick(Math.min(.05, Math.max(0, raw)));
  // Drop resolution if the machine can't keep up
  if (++frames > 40 && !document.hidden && raw < .3) { slow += (raw - slow) * .05; if (slow > .03 && dpr > .8) { dpr = Math.max(.8, dpr * .82); slow = .016; frames = 0; } }
}
function tick(dt, show = true) {
  now += dt; U.uTime.value = now; size();
  acc += dt; while (acc >= 1 / 120) { sim(1 / 120); acc -= 1 / 120; } world(dt); events(hero, true); rivals.forEach(o => events(o.r)); heroM.update(hero, dt); rivals.forEach(o => o.m.update(o.r, dt));
  const lead = .32; focus.set(hero.x + Math.sin(hero.yaw) * hero.v * lead, hero.y * .8, hero.z + Math.cos(hero.yaw) * hero.v * lead); look.lerp(focus, 1 - Math.exp(-dt * 5)); dist += (zoom - dist) * Math.min(1, dt * 7); overK += ((over ? 1 : 0) - overK) * Math.min(1, dt * 4); if (Math.abs((over ? 1 : 0) - overK) < .002) overK = over ? 1 : 0;
  U.uFocus.value.set(hero.x, hero.y, hero.z); U.uHeadP.value.set(hero.x + Math.sin(hero.yaw) * .6, hero.y + 1.1, hero.z + Math.cos(hero.yaw) * .6); U.uHeadD.value.set(Math.sin(hero.yaw), -.2, Math.cos(hero.yaw)).normalize();
  const pr = hero.air ? hero.predict() : null; land.visible = !!pr && pr.t > .12 && hero.airT > .06; if (land.visible) { land.position.set(pr.x, pr.y + .07, pr.z); land.scale.setScalar(.8 + pr.t * 1.1); }
  if (Math.hypot(spotOf().x - hero.x, spotOf().z - hero.z) < 5.5) { goal = (goal + 1) % SPOTS.length; score += 250; }
  const s = spotOf(); goalRing.position.set(s.x, heightAt(s.x, s.z) + .08, s.z); goalPin.position.set(s.x, heightAt(s.x, s.z) + 3.6 + Math.sin(now * 3) * .25, s.z); goalPin.rotation.y = now * 1.6;
  if (hero.air && hero.airT > .05) trail.unshift([hero.x, hero.y + .3, hero.z]); else trail.pop(); if (!hero.air) trail.pop(); if (trail.length > TN) trail.length = TN; { const p = trailG.attributes.position; for (let i = 0; i < TN; i++) { const q = trail[Math.min(i, trail.length - 1)] || [0, -9, 0], r = .2 * (1 - i / TN) * (trail.length ? 1 : 0), a = trail[Math.min(i + 1, trail.length - 1)] || q, b = trail[Math.max(0, Math.min(i, trail.length - 1) - 1)] || q; let dx = b[2] - a[2], dz = a[0] - b[0]; const l = Math.hypot(dx, dz) || 1; dx *= r / l; dz *= r / l; p.setXYZ(i * 2, q[0] - dx, q[1], q[2] - dz); p.setXYZ(i * 2 + 1, q[0] + dx, q[1], q[2] + dz); } p.needsUpdate = true; }
  if (!show) return;
  if (all) { const tall = W / H < 1.05, g = Math.round(3 * dpr), tags = $('tags').children; for (let i = 0; i < 3; i++) { if (tall) { const h = Math.floor((H - 2 * g) / 3); renderLook(LOOKS[i], 0, (2 - i) * (h + g), W, h); tags[i].style.cssText = `left:50%;top:${(i * (h + g) + 12 * dpr) / dpr}px`; } else { const w = Math.floor((W - 2 * g) / 3); renderLook(LOOKS[i], i * (w + g), 0, w, H); tags[i].style.cssText = `left:${(i * (w + g) + w / 2) / dpr}px;top:16px`; } } }
  else { renderLook(LOOKS[cur], 0, 0, W, H); hud(); }
}
const fromHash = () => { const i = LOOKS.findIndex(l => '#' + l.id === location.hash); setLook(i < 0 ? 0 : i); }; addEventListener('hashchange', fromHash); fromHash(); setAuto(auto); look.set(hero.x, 0, hero.z);
// For checking from the console: run(seconds) advances the ride, bench(n) times full frames including the GPU.
window.proto = { hero, run(sec, until) { for (let t = 0; t < sec; t += 1 / 60) { tick(1 / 60, false); if (until?.(hero)) break; } tick(0); }, bench(n = 60) { const gl = renderer.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { tick(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } return +((performance.now() - t) / n).toFixed(2); }, setLook, setAll, setOver, setAuto, renderer, get info() { return { dpr, ms: +(slow * 1000).toFixed(1), calls: renderer.info.render.calls }; }, jump(i) { hero.place(i); look.set(hero.x, hero.y, hero.z); }, zoom(z) { zoom = dist = z; } };
requestAnimationFrame(t => { last = t; frame(t); $('load').classList.add('done'); });
