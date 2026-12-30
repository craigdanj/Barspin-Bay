// Everything drawn over the city: riding display, map, menus and results.
import { HERE, MAPS, isOpen } from './maps.js';
import { Chart, ground } from './chart.js';
import { JOBS, SPOTS, GAPS, TOKENS } from './content.js';
import { LISTS, MENU, find, dress } from './wardrobe.js';
import { QUALITY } from './view.js';
import { TRICKS, BIG, DONE, LATE } from './ride.js';

const $ = id => document.getElementById(id), el = (t, txt, c) => { const e = document.createElement(t); if (txt !== undefined) e.textContent = txt; if (c) e.className = c; return e; };
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${(Math.max(0, s) % 60).toFixed(1).padStart(4, '0')}`, nth = n => ['1st', '2nd', '3rd', '4th'][n - 1], num = n => Math.round(n).toLocaleString('en');
const KIND = { race: 'Race', run: 'Delivery', jam: 'Trick jam' };

export class UI {
  constructor(app, city) {
    this.app = app; this.foot = city.foot; this.maps = {}; this.pick = null; this.saw = null; this.mc = $('mini').getContext('2d'); this.hintT = 0;
    const on = (id, f) => $(id).addEventListener('click', () => { app.sound.wake(); app.sound.play('tap'); f(); }); on('bPlay', () => app.play()); on('bRider', () => this.rider()); on('bSet', () => this.settings()); on('bPause', () => app.pause()); on('bMap', () => app.openMap()); on('bMini', () => app.openMap()); on('bMaps', () => this.travel()); on('bBack', () => app.resume()); on('bGo', () => app.go()); on('bKeep', () => this.back()); for (const b of $('who').children) b.onclick = () => { app.game.save.rider = b.dataset.w; app.store(); app.sound.play('tap'); this.rider(); }; $('kits').addEventListener('scroll', () => this.more()); this.stand();
    const m = this.chart = new Chart($('chart'), city.foot, p => { this.pick = p; if (p) app.sound.play('tap'); this.card(); }); on('bIn', () => m.zoom(1.5)); on('bOut', () => m.zoom(1 / 1.5)); on('bMe', () => { const h = app.game.hero; m.x = h.x; m.z = h.z; m.zoom(Math.max(1, 1.6 / m.s)); }); addEventListener('resize', () => { m.dirty = true; });
    for (const b of $('layers').children) b.onclick = () => { const k = b.dataset.k; m.show[k] = !m.show[k]; b.setAttribute('aria-pressed', m.show[k]); app.sound.play('tap'); if (this.pick?.kind === k) { this.pick = m.picked = null; this.card(); } m.dirty = true; };
  }
  screen(s) { document.body.dataset.screen = s; }
  time(night) { const t = night ? 'night' : 'day'; if (document.body.dataset.time !== t) document.body.dataset.time = t; }

  /* ---------- riding ---------- */
  paint(k) { // the round map, drawn once for day and once for night
    if (this.maps[k]) return this.maps[k]; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 960; g.scale(2, 2); g.translate(240, 240); ground(g, k === 'night', this.foot); return this.maps[k] = c;
  }
  hud(game, dt) {
    const h = game.hero, g = this.mc, night = game.night, S = 1.25, t = game.target(), rc = night ? '#3dffb0' : '#ff4a3a'; g.save(); g.clearRect(0, 0, 240, 240); g.translate(120, 120); g.rotate(Math.PI / 4); g.scale(S, S); g.drawImage(this.paint(night ? 'night' : 'day'), -(h.x + 240) * 2, -(h.z + 240) * 2); g.restore();
    const dot = (x, z, r, c, keep) => { let a = (x - h.x - z + h.z) * Math.SQRT1_2 * S * 2, b = (x - h.x + z - h.z) * Math.SQRT1_2 * S * 2; const l = Math.hypot(a, b); if (l > 104) { if (!keep) return; a *= 104 / l; b *= 104 / l; } g.beginPath(); g.arc(120 + a, 120 + b, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#15171c'; g.stroke(); };
    if (!game.job) JOBS.forEach(j => { if (game.canStart(j)) dot(j.x, j.z, 8, (game.save.jobs[j.id] || 0) >= 1 ? '#fff8ea' : rc); }); for (const r of game.rivals) dot(r.x, r.z, 7, '#f0b13a'); if (t) dot(t.x, t.z, 12, rc, true);
    g.save(); g.translate(120, 120); g.rotate(Math.atan2(Math.sin(h.yaw) - Math.cos(h.yaw), -(Math.sin(h.yaw) + Math.cos(h.yaw)))); g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 14); g.lineTo(0, 7); g.lineTo(-12, 14); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#15171c'; g.lineWidth = 7; g.stroke(); g.fill(); g.restore();
    const j = game.job; $('goal').hidden = !t; if (t) { const dx = t.x - h.x, dz = t.z - h.z; $('arrow').style.rotate = Math.atan2(dx - dz, -(dx + dz)) + 'rad'; const d = Math.round(Math.hypot(dx, dz)); let a = t.name, b = d + ' m'; if (j) { const run = game.phase === 'on' ? game.t : 0; if (j.kind === 'race') { a = game.phase === 'on' ? nth(Math.min(4, game.rank)) : j.name; b = `${clock(run)}${game.laps > 1 ? `   lap ${game.lap + 1} of ${game.laps}` : ''}`; } else if (j.kind === 'run') { a = clock(j.time - run); b = `${d} m to go`; } else { a = `${num((game.jam || 0))} of ${num(j.goal)}`; b = game.inZone() ? `${clock(j.time - run)} left` : 'Get back to the spot'; } } this.text('gName', a); this.text('gText', b); }
    this.text2($('cred').firstElementChild, num(game.save.cred)); [...$('boost').querySelectorAll('u')].forEach((u, i) => { const f = Math.round(Math.min(1, Math.max(0, h.boost - i)) * 100) + '%'; if (u.dataset.f !== f) { u.dataset.f = f; u.style.setProperty('--f', f); } }); const air = h.air && h.airT > .05; $('hud').classList.toggle('air', air); if (air) { const left = h.predict().t; for (const [c, k] of [['u', 4], ['d', 1], ['l', 3], ['r', 2]]) {
      const e = (this.lab ??= {})[c] ??= document.querySelector('#pad .' + c), twice = h.trick === TRICKS[k] && h.tt < LATE, q = twice ? BIG[k] : TRICKS[k]; e.classList.toggle('no', h.trick && !twice || left < q.t * (twice ? DONE - h.tt * .5 : DONE) + .04); this.text2(e, q.name); } } if (this.hintT > 0 && (this.hintT -= dt) <= 0) $('hint').classList.remove('on');
  }
  text(id, s) { this.text2($(id), s); }
  text2(e, s) { if (e.textContent !== s) e.textContent = s; }
  pop(a, b) { const p = $('pop'); p.textContent = a; if (b) p.append(el('small', b)); p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); document.body.classList.add('popping'); clearTimeout(this.popT); this.popT = setTimeout(() => document.body.classList.remove('popping'), 1900); }
  hint(s, sec = 6) { $('hint').textContent = s; $('hint').classList.add('on'); this.hintT = sec; }
  unhint() { this.hintT = .01; }
  count(n) { const c = $('count'); c.textContent = n > 0 ? n : 'Go'; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
  combo(c) { const e = $('combo'); if (!c) { e.classList.remove('on'); return; } e.classList.add('on'); e.firstChild.textContent = `${num(c.pts)} × ${Math.max(1, c.mult)}`; const l = c.names.slice(-4); e.lastChild.textContent = (c.names.length > 4 ? '… + ' : '') + l.join(' + '); }
  shut(j, g) { return g.won < (j.need || 0) ? `Win ${j.need} jobs first. You have ${g.won}.` : j.when === 'night' ? 'Opens after dark.' : 'Opens in daylight.'; }
  offer(j, g) { const o = $('offer'); o.hidden = !j; if (!j) return; const ok = g.canStart(j), [b, s] = [o.querySelector('b'), o.querySelector('span')]; b.textContent = j.name; s.textContent = ok ? j.text : this.shut(j, g); const go = $('bGo'); go.textContent = ok ? 'Start' : j.when === 'night' ? 'Wait for dark' : 'Wait for day'; go.hidden = !ok && g.won < (j.need || 0); }

  /* ---------- map ---------- */
  stats(g) { const d = el('dl'), S = g.save, F = g.found; for (const [a, b] of [['Jobs won', `${JOBS.filter(j => (S.jobs[j.id] || 0) >= .5).length} of ${JOBS.length}`], ['Gaps landed', `${F.gaps.length} of ${GAPS.length}`], ['Tokens', `${F.tokens.length} of ${TOKENS.length}`], ['Places found', `${F.spots.length} of ${SPOTS.length}`]]) d.append(el('dt', a), el('dd', b)); return d; }
  card() {
    const c = $('card'), a = this.app, g = a.game, F = g.found, k = this.pick?.kind, i = this.pick?.i, act = (t, f, main) => { const b = el('button', t, main ? 'main' : ''); b.onclick = () => { a.sound.play('tap'); f(); }; c.append(b); }; c.replaceChildren();
    const guide = (x, z, name) => { if (!g.job) act('Guide me there', () => { g.way = { x, z, name }; a.resume(); }, 1); };
    if (!k) { c.append(el('h2', HERE.name), this.stats(g), el('p', 'Drag to look around. Tap a marker to see what it is.', 'tip')); if (!g.job && MAPS.length > 1) act('Change map', () => this.travel()); return; }
    if (k === 'jobs') { const j = JOBS[i], won = g.save.jobs[j.id] || 0, best = g.save.best[j.id]; c.append(el('h2', j.name), el('p', `${KIND[j.kind]}. ${j.text}`), el('p', g.canStart(j) ? won >= 1 ? 'Finished. Ride it again for a better result.' : `Pays up to ${Math.round(j.pay * (1 - won))} cred.` : this.shut(j, g))); if (best !== undefined) c.append(el('p', `Best: ${j.kind === 'jam' ? num(best) + ' points' : clock(best)}`)); guide(j.x, j.z, j.name); }
    if (k === 'gaps') { const q = GAPS[i], far = Math.round(Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1])); c.append(el('h2', q.name), el('p', `Gap, about ${far} m from take-off to landing.`), el('p', F.gaps.includes(i) ? 'You have landed this one.' : 'Land it to earn 100 cred.')); guide(q.s[0], q.s[1], q.name); }
    if (k === 'places') { const q = SPOTS[i]; c.append(el('h2', q.name), el('p', F.spots.includes(i) ? 'You have been here.' : 'You have not been here yet. Finding it earns 20 cred.')); guide(q.x, q.z, q.name); }
    if (k === 'tokens') { const q = TOKENS[i]; c.append(el('h2', 'Token'), el('p', q.y > 2 ? 'This one is up high. Picking it up earns 10 cred.' : 'Picking it up earns 10 cred.')); guide(q.x, q.z, 'Token'); }
  }
  // Choosing where to ride
  travel() {
    const a = this.app, g = a.game, box = el('div', undefined, 'towns'); for (const m of MAPS) { const open = isOpen(m, g.save.cred), here = m === HERE, b = el('button'), i = new Image(); i.src = `maps/${m.id}.jpg`; i.alt = ''; b.append(i, el('b', m.name), el('span', m.text), el('em', here ? 'You are here' : open ? 'Ride here' : `Opens at ${num(m.need)} cred`)); b.disabled = !open; if (here) b.setAttribute('aria-current', 'true'); b.onclick = () => { a.sound.play('tap'); if (here) g.demo ? a.play() : a.resume(); else a.travel(m); }; box.append(b); }
    this.sheet('Where to ride', MAPS.some(m => !isOpen(m, g.save.cred)) ? `You have ${num(g.save.cred)} cred. Earn more to open new maps.` : null, box, this.row(['Back', () => this.back()]));
  }

  /* ---------- sheets ---------- */
  sheet(title, text, ...kids) { const b = document.querySelector('#sheet .box'); b.replaceChildren(el('h2', title)); if (text) b.append(el('p', text)); b.append(...kids); b.scrollTop = 0; this.screen('sheet'); }
  row(...l) { const r = el('div', undefined, 'row'); for (const [t, f, main] of l) { const b = el('button', t, main ? 'main' : ''); b.onclick = () => { this.app.sound.play('tap'); f(); }; r.append(b); } return r; }
  pause() { const a = this.app, g = a.game, s = this.stats(g); s.style.marginTop = '12px'; this.sheet(g.job ? g.job.name : 'Paused', g.job ? g.job.text : null, s, this.row(['Keep riding', () => a.resume(), 1], ...(g.job ? [['Give up the job', () => { g.quit(); a.resume(); }]] : [['Map', () => a.openMap()], ['Change map', () => this.travel()]]), ['Rider', () => this.rider()], ['Settings', () => this.settings()], ['Title screen', () => a.title()])); }
  back() { const a = this.app; a.game.demo ? a.title() : this.pause(); }
  // The Rider menu: the wardrobe and the bike. `trying` is what the stand shows, which can include things that are still locked.
  rider() {
    const g = this.app.game, S = g.save, room = this.app.view.room; if (document.body.dataset.screen !== 'rider') { this.trying = { ...S.look }; this.tab = 'wear'; this.part = MENU.wear.parts[0]; this.last = null; room.open(); }
    const { tab, part } = this, go = f => { this.app.sound.play('tap'); this.last = null; f(); this.rider(); this.reveal(); }, chip = (t, on, f) => { const b = el('button', t); b.setAttribute('aria-pressed', on); b.onclick = f; return b; };
    $('kTabs').replaceChildren(...Object.entries(MENU).map(([k, m]) => chip(m.name, k === tab, () => go(() => { this.tab = k; this.part = m.parts[0]; })))); $('kParts').replaceChildren(...MENU[tab].parts.map(p => chip(p.name, p === part, () => go(() => { this.part = p; }))));
    const option = (k, q) => { const open = isOpen(q, S.cred), b = el('button'); b.setAttribute('aria-pressed', this.trying[k] === q.id); if (!open) b.className = 'shut'; b.onclick = () => { const set = { [k]: q.id, ...this.suit(k, q) }; Object.assign(this.trying, set); this.last = [k, q.id]; if (open) { Object.assign(S.look, set); this.app.store(); } this.app.sound.play(open ? 'token' : 'tap'); const y = $('kits').scrollTop; this.rider(); $('kits').scrollTop = y; this.more(); }; return b; };
    const box = []; if (part.pick) { const d = el('div', undefined, 'kits'); for (const q of LISTS[part.pick]) { const b = option(part.pick, q); b.append(el('b', q.name)); if (b.className) b.append(el('small', `${num(q.need)} cred`)); d.append(b); } box.push(d); }
    if (part.tint && !(part.pick === 'bag' && this.trying.bag === 'none')) { const d = el('div', undefined, 'tints'); for (const q of LISTS[part.tint]) { const b = option(part.tint, q); b.style.setProperty('--c', q.c); b.setAttribute('aria-label', q.name); b.title = q.name; d.append(b); } box.push(d); }
    $('kits').replaceChildren(...box); const k = this.last?.[0] ?? part.tint ?? part.pick, q = find(k, this.trying[k]); $('kText').textContent = isOpen(q, S.cred) ? q.name : `${q.name} opens at ${num(q.need)} cred.`;
    $('who').hidden = tab !== 'wear'; for (const b of $('who').children) b.setAttribute('aria-pressed', b.dataset.w === S.rider); room.rider(tab === 'wear'); room.look(part.see); const first = document.body.dataset.screen !== 'rider'; this.screen('rider'); if (first) this.reveal(); else this.more();
  }
  // A silly helmet arrives in its own colour, and the colour from before comes back with a normal one
  suit(k, q) {
    const l = this.trying, was = find('helmet', l.helmet); if (k !== 'helmet' || q === was) return {}; if (q.suits) { if (!was.suits) this.plain = l.helmetC; return { helmetC: q.suits }; }
    return this.plain && l.helmetC === was.suits ? { helmetC: this.plain } : {};
  }
  reveal() { const k = $('kits'), b = k.querySelector('[aria-pressed=true]'); k.scrollTop = b ? b.offsetTop - k.offsetTop - k.clientHeight / 2 + 24 : 0; this.more(); }
  more() { const k = $('kits'); k.classList.toggle('more', k.scrollHeight - k.scrollTop - k.clientHeight > 6); } // fade the list out while there is more below
  // Drag the stand to turn it
  stand() {
    const s = $('spin'), room = () => this.app.view.room; let x = 0, t = 0;
    s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); x = e.clientX; t = e.timeStamp; const r = room(); r.held = true; r.spin = 0; });
    s.addEventListener('pointermove', e => { const r = room(); if (!r.held) return; const a = (e.clientX - x) * .011, d = Math.max(.004, (e.timeStamp - t) / 1000); r.turn(a); r.spin = Math.max(-9, Math.min(9, a / d)); x = e.clientX; t = e.timeStamp; });
    for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, e => { const r = room(); if (e.timeStamp - t > 80) r.spin = 0; r.held = false; r.rest = 2.5; });
    s.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); room().turn(d * .25); } });
  }
  room(dt) { const b = $('bay'), s = $('stage'), w = s.clientWidth, h = s.clientHeight; this.app.view.room.render(dress(this.part.tint === 'skin' && this.trying.helmet === 'full' ? { ...this.trying, helmet: 'bmx' } : this.trying, this.app.game.save.rider), dt, Math.min(.6, (w - b.offsetLeft) / w), Math.min(.25, 66 / h)); }
  settings() {
    const S = this.app.game.save.set, box = el('div', undefined, 'set'), line = (n, k, opts) => { const d = el('div'); for (const [t, v] of opts) { const b = el('button', t); b.setAttribute('aria-pressed', S[k] === v); b.onclick = () => { S[k] = v; this.app.apply(); this.app.store(); this.app.sound.play('tap'); this.settings(); }; d.append(b); } box.append(el('span', n), d); };
    line('Time of day', 'clock', [['Moving', 'moving'], ['Golden hour', 'day'], ['Rainy night', 'night'], ['Clear night', 'clear']]); line('Camera', 'cam', [['Close', 0], ['Normal', 1], ['Far', 2]]); line('Sound', 'sound', [['On', true], ['Off', false]]); if (this.app.canBuzz) line('Vibration', 'buzz', [['On', true], ['Off', false]]); line('Graphics', 'quality', [['Auto', 'auto'], ...Object.keys(QUALITY).map(k => [k[0].toUpperCase() + k.slice(1), k])]);
    this.sheet('Settings', null, box, this.row(['Done', () => this.back(), 1]));
  }
  result(r) {
    const j = r.job, a = this.app, lines = []; let t; if (j.kind === 'race') { t = r.time === undefined ? 'Out of time' : `${nth(r.place)} place`; if (r.time !== undefined) lines.push(`Your time: ${clock(r.time)}.`); } else if (j.kind === 'run') { t = r.win ? 'Delivered' : 'Too late'; if (r.win) lines.push(`${clock(r.time)}, with ${(j.time - r.time).toFixed(1)} seconds to spare.`); } else { t = r.win ? 'Jam won' : 'Not quite'; lines.push(`${num(r.score || 0)} points. The goal is ${num(j.goal)}.`); } if (r.record) lines.push('That beats your best.'); if (r.pay) lines.push(`You earned ${r.pay} cred.`);
    this.sheet(t, `${j.name}. ${lines.join(' ')}`, this.row(['Keep riding', () => a.resume(), 1], ['Try again', () => { if (!a.game.canStart(j)) { a.resume(); return; } const h = a.game.hero; h.put(j.x, j.z, h.yaw, 0); a.resume(); a.game.begin(j); }]));
  }
  titleStat(g) { const n = g.found.gaps.length; $('tStat').textContent = `${HERE.name}. ` + (g.save.cred ? `${num(g.save.cred)} cred, ${g.won} ${g.won === 1 ? 'job' : 'jobs'} won here, ${n} ${n === 1 ? 'gap' : 'gaps'} landed` : HERE.text); }
}
