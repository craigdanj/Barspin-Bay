// Starts everything and runs the loop.
import { buildCity } from './city.js';
import { View } from './view.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { LAND } from './surface.js';
import { HERE } from './maps.js';
import { SAVED, MOVED, native, post, keep, move } from './store.js';

const $ = id => document.getElementById(id), host = window.BMXHost;
if (!native && location.protocol.startsWith('http')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Gabarito:wght@600;800;900&display=swap'; document.head.append(l); }
// Android tells the page where the camera cut-out is; iPhones do that by themselves
window.bmxInsets = t => t.split(',').forEach((v, i) => document.documentElement.style.setProperty('--s' + 'ltrb'[i], v + 'px')); if (host) bmxInsets(host.insets());
$('load').textContent = `Building ${HERE.name}…`; const paint = () => new Promise(r => setTimeout(r, 30)); await paint();

const city = buildCity(), sound = new Sound(); await paint(); let view; try { view = new View($('view'), $('stage'), city); } catch (e) { $('load').textContent = 'Barspin Bay needs 3D graphics, which are turned off or missing here.'; throw e; }
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
const BUZZ = { hop: 'light', land: 'medium', grind: 'medium', crash: 'heavy', splash: 'heavy', bump: 'medium', token: 'light', gap: 'success', result: 'success', boost: 'medium', strip: 'light', vent: 'heavy', loop: 'medium', track: 'heavy', hoop: 'success' };
const app = {
  sound, view, canBuzz: !!native || 'vibrate' in navigator, paused: false, mode: 'title',
  buzz(k) { const b = BUZZ[k]; if (!b || !app.game.save.set.buzz || app.game.demo) return; native ? post({ buzz: b }) : navigator.userActivation?.hasBeenActive !== false && navigator.vibrate?.({ light: 8, medium: 16, heavy: 40, success: [12, 40, 20] }[b]); },
  store() { keep(app.game.save); },
  apply() { const S = app.game.save.set; sound.mute(!S.sound); view.zoom = [31, 38, 48][S.cam]; const q = S.quality === 'auto' ? 'high' : S.quality; if (app.q !== S.quality) { app.q = S.quality; view.quality(q); perf.reset(q); } },
  set(mode, screen) { app.mode = mode; app.paused = mode !== 'play' && mode !== 'title'; input.live = mode === 'play'; input.clear(); if (screen) ui.screen(screen); },
  play() { app.game.start(); if (app.game.night) view.fade = 0; view.look.set(LAND.start[0], app.game.hero.y, LAND.start[1]); app.set('play', 'play'); lesson(); }, resume() { if (app.game.demo) return app.title(); app.set('play', 'play'); }, pause() { if (app.mode === 'play') { app.set('pause'); ui.pause(); app.store(); } else if (app.mode !== 'title') app.resume(); }, openMap() { if (app.game.demo) return; app.set('map', 'map'); ui.pick = null; ui.card(); ui.chart.open(app.game.hero); },
  travel(m) { app.game.quit(); app.set('travel', 'load'); $('load').textContent = `Building ${m.name}…`; app.game.save.map = m.id; setTimeout(() => move(app.game.save), 60); },
  title() { const g = app.game; g.quit(); g.demo = g.hero.demo = true; g.combo = null; g.way = null; ui.combo(null); ui.offer(null); g.hero.snap(); app.set('title', 'title'); ui.titleStat(g); app.store(); },
  go() { const g = app.game, j = g.offer; if (app.mode !== 'play' || !j) return; if (g.canStart(j)) { g.begin(j); ui.offer(null); } else if (g.won >= (j.need || 0)) { g.skip = j.when === 'night' ? 20.6 : 7.5; g.save.set.clock = 'moving'; } }
};
const STEPS = ['high', 'medium', 'low'], perf = { // in Auto, step the graphics down if frames run late, but only if that helps
  reset(q) { Object.assign(perf, { avg: .016, n: 0, was: 0, stop: false, at: STEPS.indexOf(q) }); },
  watch(dt) {
    if (app.game.save.set.quality !== 'auto' || document.hidden || dt > .5 || perf.stop) return; perf.avg += (dt - perf.avg) * .04; if (++perf.n < 120) return;
    if (perf.was) { if (perf.avg > perf.was * .94) { view.quality(STEPS[--perf.at]); perf.stop = true; return; } perf.was = 0; }
    if (perf.avg > .0205 && perf.at < 2) { perf.was = perf.avg; view.quality(STEPS[++perf.at]); perf.n = 0; }
  }
};

const tell = (k, e) => {
  const g = app.game, h = g?.hero; if (!g) return; const demo = g.demo; if (!demo) { sound.play(k, e); app.buzz(k); }
  if (k === 'land') { view.puff(h.x, h.y, h.z, 7, 2.2, .26); learned('trick', e.tricks.length); } else if (k === 'splash') { view.puff(h.x, 0, h.z, 18, 5, .3); if (!demo) ui.pop('Splash', 'Back on dry land in a second'); } else if (k === 'crash') { view.puff(h.x, h.y, h.z, 9, 2.4, .24); if (!demo) ui.pop(e.why === 'trick' ? 'Landed too early' : 'Crash', e.why === 'trick' ? 'Finish the trick before the wheels touch' : ''); }
  if (k === 'chair') { view.fade = 0; view.look.set(h.x, h.y, h.z); ui.pop('Summit', 'Up on the chairlift'); }
  if (k === 'vent') view.puff(h.x, h.y, h.z, e.kind === 'cannon' ? 30 : e.kind === 'vent' ? 14 : 6, e.kind === 'cannon' ? 7 : 4, e.kind === 'cannon' ? .6 : .3); if (k === 'hoop') view.puff(h.x, h.y, h.z, 16, 5, .3); if (demo) return;
  if (k === 'combo') ui.combo(e); else if (k === 'bank') { ui.combo(null); ui.pop(num(e.total), e.names.slice(-3).join(' + ')); } else if (k === 'lost') ui.combo(null); else if (k === 'gap') ui.pop(e.gap.name, 'New gap, 100 cred'); else if (k === 'token') ui.pop(`${e.n} of ${e.of}`, 'Token, 10 cred'); else if (k === 'spot') ui.pop(e.spot.name, 'New place, 20 cred'); else if (k === 'gear') setTimeout(() => ui.pop(e.n > 1 ? `${e.n} new things` : 'Something new', 'Open the Rider menu to try them'), 2100); else if (k === 'map') setTimeout(() => ui.pop(e.name, 'New map open. Pause to ride there'), 4300);
  else if (k === 'offer') ui.offer(e, g); else if (k === 'begin') { ui.combo(null); ui.unhint(); } else if (k === 'count') ui.count(e); else if (k === 'lap') ui.pop(`Lap ${e.n}`, `of ${e.of}`); else if (k === 'result') { if (!e.quit) { app.set('result'); ui.result(e); } } else if (k === 'save') app.store(); else if (k === 'hop') learned('hop', 1); else if (k === 'arrive') ui.unhint();
};
const num = n => Math.round(n).toLocaleString('en');
app.game = new Game(SAVED, tell); const ui = app.ui = new UI(app, city);
const act = { hop: () => app.game.hero.hop(), trick: (k, again) => { const ok = app.game.hero.doTrick(k, again); if (ok) sound.play('trick'); return ok; }, boost: () => { if (app.mode === 'play') { const ok = app.game.hero.burst(); if (ok) learned('boost', 1); } }, pause: () => app.pause(), map: () => app.openMap(), go: () => app.go() };
const input = new Input($('stage'), act); perf.reset('high'); app.apply(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sound.wake(), true);

/* First ride: one short tip at a time, each shown until it is done */
const touch = () => document.body.classList.contains('touch'), TIPS = [['ride', () => touch() ? 'Slide your left thumb to ride' : 'Ride with W A S D, or hold the mouse'], ['hop', () => touch() ? 'Tap the right side to hop' : 'Press Space to hop'], ['trick', () => touch() ? 'Hop, then flick your right thumb down for a tabletop' : 'In the air, press 2 for a tabletop'], ['boost', () => touch() ? 'Tap Boost for a burst of speed' : 'Press Shift for a burst of speed'], ['job', () => 'Ride into a ring to start a job, or open the map to find one']];
function lesson() { const s = app.game.save.seen, t = TIPS.find(t => !s[t[0]]); if (!t || app.mode !== 'play' || app.game.job) return; ui.hint(t[1](), t[0] === 'job' ? 8 : 60); if (t[0] === 'job') { s.job = 1; app.store(); } }
function learned(k, ok) { const s = app.game.save.seen; if (!ok || s[k] || app.game.demo) return; s[k] = 1; app.store(); ui.unhint(); setTimeout(lesson, 1300); }

let last = performance.now(), idle = 0; const dressing = () => document.body.dataset.screen === 'rider';
function tick(dt, show = true) {
  const g = app.game, h = g.hero; if (dressing()) { ui.time(g.night); if (show) ui.room(dt); return; } const inp = input.read(h, view); if (!app.paused) { h.pedal = inp.yaw !== null; g.update(dt, inp); if (inp.yaw !== null && h.v > 6) learned('ride', 1); }
  ui.time(g.night); if (app.mode === 'map') { ui.chart.draw(g); return; } view.sync(g, app.paused ? 0 : dt); if (app.paused) view.clock += dt * .5; if (app.mode === 'play') ui.hud(g, dt); if (!show) return; const sky = view.render(g); sound.ride(h, sky, dt, app.paused || g.demo);
}
function frame(t) { requestAnimationFrame(frame); const raw = (t - last) / 1000; if (app.paused && app.mode !== 'map' && !dressing() && ++idle % 2) return; last = t; tick(Math.min(.05, Math.max(0, raw))); if (!app.paused && !dressing()) perf.watch(raw); }
window.bmxLeave = () => { if (app.mode === 'play') app.pause(); app.store(); };
window.bmxBack = () => { if (app.mode === 'play') app.pause(); else if (app.mode !== 'title') app.resume(); else if (['sheet', 'rider'].includes(document.body.dataset.screen)) app.title(); else return false; return true; }; // Android's back button: false means leave the game
document.addEventListener('visibilitychange', () => { if (document.hidden) { bmxLeave(); sound.c?.suspend(); } else sound.c?.resume(); });
// For checking from the console: run(seconds) advances the game, bench(n) times full frames including the graphics chip.
window.bmx = { app, view, input, ui, tick, run(sec, inp, until) { const r = input.read; if (inp) input.read = () => typeof inp === 'function' ? inp(app.game.hero) : inp; for (let t = 0; t < sec; t += 1 / 60) { tick(1 / 60, false); if (until?.(app.game)) break; } input.read = r; tick(0); }, bench(n = 60) { const gl = view.r.getContext(), b = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { tick(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } return +((performance.now() - t) / n).toFixed(2); }, at(x, z, tod, yaw = 0) { const g = app.game; g.hero.put(x, z, yaw, 0); if (tod !== undefined) g.save.tod = tod; view.look.set(x, g.hero.y, z); tick(1 / 60); tick(1 / 60); } };
view.look.set(app.game.hero.x, 0, app.game.hero.z); tick(1 / 60); app.title(); if (MOVED) app.play(); post({ ready: true }); requestAnimationFrame(t => { last = t; frame(t); });
