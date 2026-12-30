// The rider: a jointed figure whose hands and feet follow the bike.
import * as THREE from '../vendor/three.module.min.js';
import { Geo, M, T } from './geo.js';
import { clamp } from './ride.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V();
// A skin over rings going down: [height, half width, reach forward, reach back, how pointed the front is]. from and to: the part to cover, in degrees from straight ahead
function skin(rings, from = -180, to = 180, n = 32) {
  const p = [], ix = [], g = new THREE.BufferGeometry(); rings.forEach(([y, w, f, b, k = 1], j) => { for (let i = 0; i <= n; i++) { const a = (from + (to - from) * i / n) * Math.PI / 180, c = Math.cos(a); p.push(w * Math.sin(a), y, c > 0 ? f * c ** k : b * c); if (j && i < n) { const q = j * (n + 1) + i, o = q - n - 1; ix.push(o, q, o + 1, o + 1, q, q + 1); } } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// The full-face helmet, like the ones downhill racers wear: long visor, goggles, and a chin guard that reaches forward
function downhill(g, shell) {
  const I = new THREE.Matrix4(), side = (s, a, b) => s > 0 ? [a, b] : [-b, -a], add = (rings, m, from, to, n) => g.add(skin(rings, from, to, n), I, m), box = (x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0) => g.add(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), m);
  add([[.212, .004, .004, .03], [.204, .06, .055, .095], [.18, .108, .115, .15], [.14, .142, .155, .186], [.09, .16, .178, .204], [.052, .166, .186, .208]], shell); // crown
  for (const s of [-1, 1]) add([[.052, .166, .186, .208], [0, .169, .186, .205], [-.05, .166, .186, .194]], shell, ...side(s, 64, 180), 14); // sides and back
  add([[-.06, .135, .17, .15, .9], [-.05, .163, .262, .194, 1.5], [-.066, .169, .288, .192, 1.6], [-.108, .156, .296, .174, 1.7], [-.14, .132, .262, .146, 1.5], [-.15, .108, .2, .12]], shell); // chin guard
  add([[.05, .158, .181, 0], [-.05, .158, .187, 0]], M.black, -68, 68, 16); add([[.034, .15, .194, 0], [.0, .152, .2, 0], [-.034, .148, .194, 0]], M.accB, -52, 52, 14); // goggles
  for (const s of [-1, 1]) add([[.02, .173, 0, .212], [-.018, .173, 0, .209]], M.black, ...side(s, 66, 180), 14); // and their strap
  for (const s of [-1, 1]) { add([[.128, .149, .166, .194], [.094, .162, .183, .207]], M.trim, ...side(s, 48, 150), 12); box(s * .052, .186, .062, .03, .014, .075, M.black, .42, 0, -s * .3); box(s * .05, .2, -.055, .028, .014, .08, M.black, -.2, 0, -s * .22); box(s * .112, -.098, .188, .07, .03, .02, M.black, 0, s * .72, s * .16); box(s * .152, .1, .07, .02, .034, .034, M.black); }
  box(0, -.1, .284, .076, .046, .026, M.black, .04); for (const x of [-.018, .018]) box(x, -.1, .294, .009, .046, .014, shell, .04); // mouth vent
  // Visor: raised down the middle, narrower at the tip and kicked up
  const rows = [[.09, .128, .142], [.2, .17, .14], [.3, .2, .122], [.372, .208, .086]], cols = [-1, -.42, -.3, .3, .42, 1], up = [0, .012, .026, .026, .012, 0];
  for (const [drop, m] of [[0, shell], [.014, M.black]]) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const P = (r, c) => [cols[c] * rows[r][2], rows[r][1] + up[c] - drop - Math.abs(cols[c]) * .016, rows[r][0]]; g.quad(P(j, i), P(j + 1, i), P(j + 1, i + 1), P(j, i + 1), !drop && i === 2 && j ? M.trim : m); }
}

export class RiderModel {
  constructor(mat, { jersey = M.jersey, frame = M.frame, helmet = M.helmet, pants = M.pants, tyre = M.tyre, rims = M.rims, grip = M.grip, seat = M.seat, kicks = M.kicks, hair = M.hair, pack = M.pack } = {}) {
    const mk = f => { const g = new Geo(); f(g); const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
    const cap = (r, l, m) => mk(g => g.add(new THREE.CapsuleGeometry(r, l, 4, 9), new THREE.Matrix4(), m));
    this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.pivot); this.pivot.add(this.body); this.pivot.position.y = .7; this.body.position.y = -.7; this.root.scale.setScalar(1.55);
    const wheel = () => mk(g => { const q = new THREE.Matrix4().makeRotationY(Math.PI / 2); g.add(new THREE.TorusGeometry(.225, .042, 7, 20), q, tyre); g.add(new THREE.TorusGeometry(.18, .014, 4, 18), q, rims); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; g.rod([0, Math.cos(a) * .18, Math.sin(a) * .18], [0, -Math.cos(a) * .18, -Math.sin(a) * .18], .007, rims, 3); } g.rod([-.09, 0, 0], [.09, 0, 0], .026, frame); });
    this.bike = new THREE.Group(); this.body.add(this.bike);
    this.bike.add(mk(g => { const bb = [0, .29, -.06], st = [0, .55, -.17], h0 = [0, .52, .3], h1 = [0, .64, .27]; g.rod(bb, h0, .034, frame, 8); g.rod(st, h1, .028, frame, 8); g.rod(bb, st, .028, frame, 8); g.rod(h0, h1, .036, frame, 8); for (const s of [-.07, .07]) { g.rod([s * .6, .29, -.08], [s, .25, -.44], .018, frame); g.rod([s * .4, .5, -.17], [s, .25, -.44], .016, frame); g.rod([s, .25, -.44], [s * 3.1, .25, -.44], .026, M.rim); } g.box(0, .6, -.2, .13, .055, .27, seat, { tw: .1, td: .24 }); }));
    this.rw = wheel(); this.rw.position.set(0, .25, -.44); this.bike.add(this.rw);
    this.front = new THREE.Group(); this.front.position.set(0, .6, .285); this.bike.add(this.front);
    this.front.add(mk(g => { for (const s of [-.075, .075]) { g.rod([s * .7, -.1, .02], [s, -.35, .22], .019, frame); g.rod([s, -.35, .22], [s * 3, -.35, .22], .026, M.rim); g.rod([s * .6, .06, .03], [s * 2.6, .34, -.02], .017, frame); g.rod([s * 2.6, .34, -.02], [s * 4.9, .36, -.07], .017, frame); g.rod([s * 3.7, .35, -.045], [s * 5, .36, -.07], .028, grip); } g.rod([-.15, .23, 0], [.15, .23, 0], .014, frame); g.box(0, .03, .04, .07, .07, .1, M.rim); g.box(0, .26, .03, .2, .15, .02, M.trim); g.box(0, .12, .07, .07, .06, .05, M.head, { type: T.glow }); }));
    this.fw = wheel(); this.fw.position.set(0, -.35, .22); this.front.add(this.fw);
    this.cr = mk(g => { g.add(new THREE.CylinderGeometry(.08, .08, .02, 14), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(.055, 0, 0), M.rim); for (const s of [-1, 1]) { g.rod([s * .08, 0, 0], [s * .08, s * .17, 0], .018, M.black); g.box(s * .14, s * .17 - .012, 0, .11, .025, .1, grip); } }); this.cr.position.set(0, .29, -.06); this.bike.add(this.cr);
    const lathe = (pts, n = 22) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(p => (p.x = Math.max(0, p.x), p)), 16);
    this.torso = new THREE.Group(); this.men = [mk(g => g.add(new THREE.CapsuleGeometry(.155, .25, 5, 12), new THREE.Matrix4().makeScale(1.16, 1, .86), jersey))]; this.women = [mk(g => g.add(lathe([[0, -.285], [.11, -.262], [.158, -.19], [.16, -.12], [.142, -.04], [.124, .03], [.13, .1], [.143, .165], [.132, .225], [.08, .27], [0, .285]]), new THREE.Matrix4().makeScale(1.1, 1, .84), jersey))];
    // Clothes and gear: every choice is built once, and wear() shows the ones picked
    const pick = o => { const g = new THREE.Group(); for (const [k, m] of Object.entries(o)) { m.name = k; g.add(m); } return g; }, ball = (r, p0, pl, t0, tl, sx = 1, sy = 1, sz = 1, y = 0, z = 0) => [new THREE.SphereGeometry(r, 18, 10, p0, pl, t0, tl), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(0, y, z)], front = Math.PI / 2;
    const chest = (w, d) => mk(g => { for (const [y, h, m] of [[.05, .075, M.trim], [.145, .018, M.black]]) g.add(new THREE.CylinderGeometry(1, 1, h, 20, 1, true), new THREE.Matrix4().makeScale(w, 1, d).setPosition(0, y, 0), m); });
    this.top = pick({ hoodie: mk(g => { g.ball(0, .235, -.075, .125, jersey, { sx: 1.05, sy: .62, sz: .8 }); g.box(0, -.21, .1, .21, .12, .055, jersey, { tw: .15 }); g.add(new THREE.TorusGeometry(.155, .026, 6, 18), new THREE.Matrix4().makeRotationX(front).scale(new THREE.Vector3(1.08, .84, 1)).setPosition(0, -.235, 0), jersey); for (const x of [-.035, .035]) g.rod([x, .2, .115], [x, .07, .142], .008, M.trim, 4); }), race: this.band = pick({ m: chest(.183, .137), f: chest(.151, .118) }) });
    this.bag = pick({
      pack: mk(g => { g.box(0, -.1, -.2, .26, .32, .13, pack, { tw: .22, td: .1 }); g.box(0, -.02, -.262, .2, .06, .02, M.ride); }),
      small: mk(g => { g.ball(0, .02, -.165, .115, pack, { sy: 1.25, sz: .62 }); g.box(0, -.06, -.238, .1, .06, .02, M.trim); }),
      courier: mk(g => { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, k = Math.cos(a) * .25; p.push(V(k * .72, k * .86, Math.sin(a) * .162)); } g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 32, .017, 5, true), new THREE.Matrix4(), pack); g.box(-.07, -.27, -.2, .34, .22, .11, pack, { tw: .34, td: .1 }); g.box(-.07, -.17, -.26, .36, .13, .025, pack); g.box(-.07, -.15, -.276, .06, .06, .012, M.ride); })
    });
    this.torso.add(this.men[0], this.women[0], this.top, this.bag);
    this.head = mk(g => g.ball(0, 0, 0, .125, M.skin)); this.lid = pick({
      bmx: mk(g => { g.add(...ball(.168, 0, 6.2832, 0, 1.75, .95, 1, 1.12, .03, -.01), helmet); g.box(0, .075, .17, .2, .022, .13, M.black); for (const x of [-.05, 0, .05]) g.box(x, .15, -.02, .022, .05, .2, M.ride); }),
      skate: mk(g => { g.add(...ball(.172, 0, 6.2832, 0, 1.5, 1, 1.04, 1.1, .025, -.008), helmet); g.add(...ball(.172, front + 1.15, 6.2832 - 2.3, 1.45, .62, 1, 1.04, 1.1, .025, -.008), helmet); for (const x of [-.055, .055]) for (const z of [-.07, .02]) g.box(x, .176, z, .03, .014, .055, M.black); for (const s of [-1, 1]) g.rod([s * .148, -.05, .02], [s * .045, -.125, .06], .009, M.black, 4); }),
      full: mk(g => downhill(g, helmet))
    }); this.head.add(this.lid);
    // Hair below the helmet: short, or longer with a ponytail that swings
    const cut = (low, w) => mk(g => g.add(new THREE.SphereGeometry(.136, 14, 8, Math.PI * (1.5 - w / 2), Math.PI * w, 1.1, low), new THREE.Matrix4(), hair)); this.men.push(cut(.75, .92)); this.women.push(cut(1.2, .84)); this.pony = mk(g => { g.add(lathe([[0, .01], [.035, -.02], [.066, -.11], [.07, -.21], [.046, -.33], [0, -.44]], 14), new THREE.Matrix4().makeScale(1, 1, .85), hair); g.ball(0, -.02, 0, .046, M.ride); }); this.pony.position.set(0, .0, -.165); this.women.push(this.pony); this.head.add(this.men[1], this.women[1], this.pony);
    this.body.add(this.torso, this.head); this.L = [-1, 1].map(s => {
      const sole = g => g.box(0, -.043, .055, .108, .026, .286, M.trim, { tw: .104, td: .28 }), shoe = g => g.box(0, -.022, .05, .1, .074, .27, kicks, { tw: .085, td: .2, tz: -.02 });
      const o = { s, th: pick({ slim: cap(.085, .32, pants), baggy: cap(.103, .3, pants) }), sh: pick({ long: cap(.066, .32, pants), baggy: mk(g => { g.cyl(0, -.2, 0, .092, .105, .36, pants, { seg: 11 }); g.ball(0, -.2, 0, .095, pants); }), pads: mk(g => { g.add(new THREE.CapsuleGeometry(.066, .32, 4, 9), new THREE.Matrix4(), pants); g.cyl(0, -.25, 0, .088, .078, .17, M.black, { seg: 10 }); g.cyl(0, -.19, 0, .092, .09, .03, M.trim, { seg: 10 }); }), shorts: mk(g => { g.add(new THREE.CapsuleGeometry(.056, .33, 4, 9), new THREE.Matrix4(), M.skin); g.cyl(0, .07, 0, .06, .057, .13, M.trim, { seg: 9 }); g.cyl(0, -.24, 0, .078, .088, .13, pants, { seg: 10 }); /* the knee end is down here: see bone() */ }) }), ua: pick({ sleeve: cap(.062, .2, jersey), race: mk(g => { g.add(new THREE.CapsuleGeometry(.062, .2, 4, 9), new THREE.Matrix4(), jersey); g.cyl(0, -.02, 0, .066, .066, .06, M.trim, { seg: 10 }); }), bare: cap(.053, .21, M.skin) }), fa: pick({ sleeve: cap(.055, .19, jersey), bare: cap(.047, .2, M.skin) }),
        ft: pick({ low: mk(g => { sole(g); shoe(g); }), high: mk(g => { sole(g); shoe(g); g.cyl(0, .02, -.03, .072, .07, .105, kicks, { seg: 10 }); g.cyl(0, .115, -.03, .074, .074, .02, M.trim, { seg: 10 }); g.box(0, .045, .055, .05, .02, .09, M.trim); }) }), hd: mk(g => g.ball(0, 0, 0, .06, M.black)) }; this.body.add(o.th, o.sh, o.ua, o.fa, o.ft, o.hd); return o; });
    this.sq = 0; this.wear({ who: 'm', top: 'tee', legs: 'long', helmet: 'bmx', shoes: 'low', bag: 'pack' });
  }
  wear(d) { // d: from dress() in wardrobe.js
    if (this.on === d) return; this.on = d; const show = (g, k) => { for (const m of g.children) m.visible = m.name === k; }; this.who(d.who); show(this.top, d.top); show(this.bag, d.bag); show(this.lid, d.helmet);
    show(this.band, d.who); for (const o of this.L) { show(o.th, d.legs === 'baggy' ? 'baggy' : 'slim'); show(o.sh, d.legs); show(o.ua, { vest: 'bare', race: 'race' }[d.top] ?? 'sleeve'); show(o.fa, ['hoodie', 'long', 'race'].includes(d.top) ? 'sleeve' : 'bare'); show(o.ft, d.shoes); }
  }
  who(w) { // 'm' or 'f'
    if (this.is === w) return; this.is = w; const f = w === 'f'; for (const m of this.men) m.visible = !f; for (const m of this.women) m.visible = f; this.wide = f ? .163 : .19;
    for (const o of this.L) { const s = (m, k) => m.scale.set(k, 1, k); s(o.ua, f ? .82 : 1); s(o.fa, f ? .86 : 1); s(o.th, f ? .95 : 1); s(o.sh, f ? .88 : 1); }
  }
  bone(m, a, b) { m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(up, t1.subVectors(b, a).normalize()); }
  ik(A, B, l1, l2, pole, a, b) { const d = t2.subVectors(B, A), L = clamp(d.length(), .05, (l1 + l2) * .995), n = d.clone().normalize(), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = t3.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(), J = A.clone().addScaledVector(n, k).addScaledVector(p, h), E = A.clone().addScaledVector(n, L); this.bone(a, A, J); this.bone(b, J, E); return E; }
  update(r, dt) {
    const fall = r.down ? Math.min(1, (1.25 - r.down) * 5) * Math.min(1, r.down * 4) : 0, t = r.trick?.k, turns = r.trick?.n || 1, k = t ? r.tt * r.tt * (3 - 2 * r.tt) : 0, bell = t ? Math.sin(Math.PI * clamp(r.tt, 0, 1)) : 0, sup = t === 'super' ? bell * Math.min(1, r.ut * 5) : 0, tab = t === 'table' ? bell : t === 'super' ? bell - sup : 0;
    this.root.position.set(r.x, r.y - (r.sink ? (1 - r.sink) * 1.6 : 0) - fall * .45, r.z); this.root.rotation.y = r.yaw + fall * .9;
    this.pivot.rotation.set(r.pitch - (t === 'flip' ? k * 6.2832 * turns : 0) + (t === 'super' ? sup * .5 : 0), t === 'spin' ? k * 6.2832 * turns : 0, r.roll + fall * 1.35, 'YXZ');
    this.bike.rotation.set(0, 0, 0); this.bike.position.set(0, 0, 0);
    if (tab) { this.bike.rotation.z = -tab * 1.25; this.bike.position.set(-tab * .1, tab * .32, tab * .05); } if (sup) this.bike.position.z += sup * .1;
    if (t === 'whip') { const a = k * 6.2832 * turns; this.bike.rotation.y = a; this.bike.position.set(-.285 * Math.sin(a), bell * .06, .285 * (1 - Math.cos(a))); }
    if (fall) { this.bike.position.set(fall * .35, 0, -fall * .3); this.bike.rotation.y = fall * .7; }
    this.front.rotation.set(-.12, clamp(r.steer * .16, -.5, .5) + (t === 'bar' ? k * 6.2832 * turns : 0) + tab * .9 - (t === 'whip' ? k * 6.2832 * turns : 0), 0); this.rw.rotation.x = this.fw.rotation.x = r.wheel; this.cr.rotation.x = r.grind ? Math.PI / 2 : r.crank;
    this.sq += ((r.grind ? .13 : r.air ? (r.vy > 1 ? .02 : .1) : r.squash * .22 + Math.min(.08, r.v * .006) + (r.boosting ? .07 : 0)) - this.sq) * Math.min(1, dt * 12); const tuck = this.sq + (t === 'flip' || t === 'spin' ? bell * .14 : 0), pump = r.air || r.grind ? 0 : Math.sin(r.crank * 2) * .012;
    const lean = -r.roll * .1 + (r.grind ? Math.sin(r.wheel * .15) * .03 : 0), hip = V(lean, 1 - tuck * 1.3 + pump + sup * .22, -.3 - sup * .42), ch = V(lean * .4, 1.36 - tuck * 1.5 + pump - sup * .08, .06 - sup * .1), mid = hip.clone().lerp(ch, .56);
    this.torso.position.copy(mid); this.torso.quaternion.setFromUnitVectors(up, t1.subVectors(ch, hip).normalize()); this.head.position.set(ch.x, ch.y + .235, ch.z + .11); this.head.rotation.set(.12, clamp(r.steer * .12, -.4, .4), 0); if (this.is === 'f') { this.sway = (this.sway || 0) + (clamp(r.v * .055 - (r.air ? r.vy * .09 : 0), -.1, .95) - (this.sway || 0)) * Math.min(1, dt * 7); this.pony.rotation.set(.8 + this.sway, 0, clamp(-r.steer * .12, -.3, .3) + Math.sin(r.wheel * .5) * Math.min(.1, r.v * .01)); }
    this.body.updateMatrixWorld(true); const inv = this.body.matrixWorld.clone().invert();
    for (const o of this.L) {
      const s = o.s, foot = sup > .02 ? V(s * .15, s * .17, 0).applyMatrix4(this.cr.matrixWorld).applyMatrix4(inv).lerp(V(s * .13, 1.12, -1.5), sup) : t === 'whip' && r.tt < .88 ? V(s * .16, .42 + bell * .12, -.02) : V(s * .15, s * .17, 0).applyMatrix4(this.cr.matrixWorld).applyMatrix4(inv); foot.y += .07; const E = this.ik(V(hip.x + s * .09, hip.y - .04, hip.z), foot, .43, .43, V(s * .45, .25, 1), o.th, o.sh); o.ft.position.copy(E); o.ft.rotation.set(.1, s * .12, 0);
      const hand = t === 'bar' && r.tt < .86 ? V(ch.x + s * (.4 + bell * .12), ch.y - .16, ch.z + .22) : V(s * .33, .365, -.065).applyMatrix4(this.front.matrixWorld).applyMatrix4(inv), H = this.ik(V(ch.x + s * this.wide, ch.y - .01, ch.z), hand, .29, .29, V(s * .9, .25, -.35), o.ua, o.fa); o.hd.position.copy(H);
    }
  }
}
