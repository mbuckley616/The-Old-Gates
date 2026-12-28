/* global THREE */
// The page one reads while the game loads (Session 3961). Michael, 28 Dec 2026, of the short dark between the vale and the forest: "using loading screens as a
// way to teach people about the game is clever and not the worst thing to do". A dark page: one thing of the game turning in the light, and two or three plain lines.
//
// WHEN. `during(to, fn)` is asked wherever the screen is already dark and `fn` is about to stand you somewhere else. A wait under `SLOW` keeps the plain dark, as it always was:
// he likes how short it is. Over that, the page; and once it is up it stays until the reader sends it away (his note, 28 Dec 2026; Session 3992): when the game is ready, and never before `LEAST`,
//   the line at the foot grows, beats and says so, and the game waits for a key, a button or a click. One pressed before that does nothing, so nobody shuts it by hitting keys in the dark.
//   How long a wait will be is known two ways. What is made in pieces (a region, a room) is made here a few milliseconds at a time, so the page comes up when the dark has
//   lasted `SLOW` and there is more to do. What is done in one go (a save stood up, the first picture of a place) holds the page's thread, so that is guessed before it begins:
//   from how long the same thing took last on this machine (`T`, kept in the browser), or the first time from how long this machine took to start.
//   Whatever is guessed, the page is painted before the work begins.
// WHAT IS HELD. From the first of it to the last the game is not stepped (`held`, asked by main.js): nobody can be struck while they read. Two frames of the place are
//   drawn behind the page before it goes, so that what a card is slow at (its shaders) is behind it too.
// A browser that a script drives never sees it, nor does the readout or the measuring fighter: there `fn` runs at once, as it did. `&loading=on` in the address asks for it all the same.
// The lines, and the rule of a new one: ui/loadlines.js. The jump-in `loading-page` turns them over by a press.
import { G, say } from '../game/ctx.js';
import { asked } from '../game/late.js';
import { S, meet } from '../game/state.js';
import { FAR, whenFar } from '../world/far.js';
import { canRaise, raiseAhead, regionOf } from '../world/regions.js';
import { makeThing, seenAs } from './figure.js';
import { DEAD_BONES, deadGeometry, deadMaterial } from '../actors/dead.js';
import { buildHorse } from '../actors/horse.js';
import { LINES, choose, said } from './loadlines.js';

export const SLOW = 750, LEAST = 2500;
const PIECE = 12, DRAW = 30, KEY = 'og2.loads';   /* milliseconds of work between two turns of the browser's own; the least between two pictures of the thing; where the times are kept */
const now = () => performance.now(), query = new URLSearchParams(location.search), asks = query.get('loading') === 'on';
const never = ['perf', 'curve', 'music', 'stones', 'sounds', 'voices'].some((k) => query.has(k));

/* ---- what turns, when it is no item: a shape stood about its own middle and about a unit tall. `make` gives an object to draw; the ones that come after a start are put here by ui/loadshapes.js */
export const SHAPES = {
  /* the heads of the dead at the gates, each off its own body */
  skull: { yaw: Math.PI - 0.35, above: 0.08, make: () => headOf('gate', 0) }, risen: { yaw: Math.PI - 0.35, above: 0.08, make: () => headOf('gate', 2) }, sunk: { yaw: Math.PI + 0.35, above: 0.08, make: () => headOf('gate', 1) },
  horse: { yaw: 0.9, above: 0.12, make: () => plain(buildHorse({ coat: 'bay' })) },
};
const HEAD = new Set(['head', 'jaw'].map((n) => DEAD_BONES.findIndex((b) => b[0] === n)));
/* every corner of a dead man's body that hangs on the head or the jaw */
function headOf(fam, n) {
  const g = deadGeometry(fam, n, false), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, q = g.index, idx = [];
  const on = (i) => { let k = 0; for (let j = 0; j < 4; j++) if (HEAD.has(si.getComponent(i, j))) k += sw.getComponent(i, j); return k > 0.6; };
  for (let i = 0; i < q.count; i += 3) { const a = q.getX(i), b = q.getX(i + 1), c = q.getX(i + 2); if (on(a) && on(b) && on(c)) idx.push(a, b, c); }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(idx); return new THREE.Mesh(o, deadMaterial());
}
/* a body as it stands before anything moves it */
export const plain = (rig) => new THREE.Mesh(rig.mesh.geometry, rig.mesh.material);
/* a shape as ui/figure.js frames a thing */
function posed(id) {
  const s = SHAPES[id], o = s.make(), box = new THREE.Box3(), v = new THREE.Vector3(); o.updateMatrixWorld(true);
  /* (only the corners that are drawn: a head's shape still holds its whole body's) */
  let far = 0; const each = (fn) => o.traverse((m) => { if (!m.isMesh || m.visible === false) return; const p = m.geometry.attributes.position, q = m.geometry.index, n = q ? q.count : p.count, by = Math.max(1, Math.floor(n / 6000)); for (let i = 0; i < n; i += by) fn(v.fromBufferAttribute(p, q ? q.getX(i) : i).applyMatrix4(m.matrixWorld)); });
  each((p) => box.expandByPoint(p)); const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), k = 1 / Math.max(size.y, 1e-3); each((p) => { far = Math.max(far, Math.hypot(p.x - c.x, p.z - c.z)); });
  const g = new THREE.Group(); o.position.sub(c); g.add(o); g.scale.setScalar(k);
  return { mesh: g, half: 0.5, wide: far * k, deep: far * k, sway: 0, long: false, above: s.above ?? 0.15, yaw: s.yaw ?? 0, kind: id, worn: false, drop() { if (s.drop) s.drop(o); } };
}
const shown = (id) => (SHAPES[id] ? { id, posed: () => posed(id) } : seenAs(id));
const here = (id) => !!shown(id);

/* ---- how long things took on this machine, and what was said last */
let T = { ms: {}, said: [], pace: 1 };
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') T = { ms: o.ms && typeof o.ms === 'object' ? o.ms : {}, said: Array.isArray(o.said) ? o.said : [], pace: +o.pace > 0 ? +o.pace : 1 }; } catch (e) { /* a first visit, or the store is shut */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) { /* the store is shut */ } };
const VALE = 2000;   /* milliseconds the vale's making takes at a pace of 1. (Never the whole start's time: most of that may be the files coming, which says nothing of the machine) */
const GUESS = { place: 90, first: 300, telling: 500, hall: 1000 };   /* (the Old Gate's hall is carved the first time anybody goes in, in one go: world/gateornate.js) */
/* what `fn` and its first picture take at that pace, the first time: a place seen before, one never seen, and a whole save stood up */

/* ---- a turn of the browser's own, so that it may draw and take a key; and a moment in which it has surely drawn */
const turns = [], line = new MessageChannel(); line.port1.onmessage = () => { const f = turns.shift(); if (f) f(); };
const turn = () => new Promise((r) => { turns.push(r); line.port2.postMessage(0); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* (a tab nobody looks at is given no frames: it goes on all the same) */
const frame = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), sleep(120)]);

let el = null, words = null, foot = null, thing = null, drawn = 0, line0 = null, off = null;
function build() {
  const d = (cls, to) => { const e = document.createElement('div'); e.className = cls; if (to) to.appendChild(e); return e; };
  el = d('ld'); const inner = d('ld-in', el), left = d('ld-thing', inner); words = d('ld-words', inner); foot = d('ld-foot', el); el.setAttribute('role', 'status');
  thing = makeThing(); left.appendChild(thing.el); document.body.appendChild(el);
}
/* the page's key and button, while it is up: nothing under it hears them. What walks you is heard again by the game when it goes on, so a key held through it is still held */
const EARS = ['keydown', 'mousedown', 'mouseup', 'click', 'touchstart', 'wheel', 'contextmenu'];
function hear(e) {
  if (e.type === 'keydown') { if (!e.repeat) { Loading.press(e.code, e); if (e.code !== 'Escape' && !Loading.book && G.Input && G.Input._set) G.Input._set(e.code, true); } }
  else if (e.type === 'mousedown' || e.type === 'touchstart') Loading.press('', e);
  if (e.type !== 'touchstart' && e.type !== 'wheel') e.preventDefault(); e.stopImmediatePropagation();
  /* (the game's sound waits for a first press of anything, and hears this one: main.js) */
  if ((e.type === 'keydown' || e.type === 'mousedown') && G.Input && !(G.sound && G.sound.ready)) dispatchEvent(new Event('pointerdown'));
}
let pads = [];
function padPressed() { let hit = -1; const P = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of P) if (p && p.connected) { p.buttons.forEach((b, i) => { const on = b.pressed || b.value > 0.5; if (on && pads[i] === false) hit = i; pads[i] = on; }); break; } return hit; }

export const Loading = {
  on: 0, up: false, book: false, ready: false /* the game is waiting for the reader */, since: 0, pressed: false, force: asks, shows: 0, starting: 0,
  /* the game is not stepped while this is so (main.js) */
  get held() { return this.on > 0 || this.up; },
  /* is it wanted at all: the settings’ row, or the store before there are settings */
  get wanted() {
    if (never || (navigator.webdriver && !this.force)) return false; if (G.settings) return G.settings.loading !== false;
    try { return JSON.parse(localStorage.getItem('og2.settings') || '{}').loading !== false; } catch (e) { return true; }
  },
  /* for a check: the thing drawn once by itself, whatever G.noDraw says; true when it is on the page */
  async picture() { const no = G.noDraw; G.noDraw = true; thing.tick(0); G.noDraw = no; return thing.picture(); },
  get line() { return line0; }, get thing() { return thing ? thing.state : null; },

  /* ---- the page itself */
  /* the dark alone, over a picture that has not gone dark by itself */
  dark() { if (!el) build(); if (this.up) return; clearTimeout(off); el.className = 'ld is-dark'; },
  async show(to, bare) {
    if (this.up) return; if (!el) build(); clearTimeout(off);
    this.put(choose({ zone: to, region: regionOf(to || 'vale'), lately: T.said, shape: here, bare: !!bare }));
    this.up = true; this.shows++; this.since = now(); this.pressed = this.ready = false; foot.className = 'ld-foot'; pads = []; for (const k of EARS) addEventListener(k, hear, { capture: true, passive: false });
    el.className = 'ld is-dark is-up'; foot.textContent = 'Loading'; this.paint(); await frame(); this.paint(); await frame();   /* painted, before anything holds the thread */
  },
  put(l) {
    line0 = l; words.textContent = ''; for (const s of said(l, !!(G.Input && G.Input.pad)).split(/(?<=[.?!]) (?=[A-Z])/)) {
      const p = document.createElement('p'); s.split(/[{}]/).forEach((q, i) => { const e = i % 2 ? document.createElement('b') : null; if (e) { e.textContent = q; p.appendChild(e); } else p.append(q); }); words.appendChild(p); }
    T.said = [l.id, ...T.said.filter((q) => q !== l.id)].slice(0, LINES.length); keep(); thing.show(shown(l.show));
  },
  paint() { const t = now(); if (!this.up || t - drawn < DRAW) return; const dt = Math.min((t - drawn) / 1000, 0.1); drawn = t; try { thing.tick(dt); } catch (e) { if (!this.torn) { this.torn = true; console.error('loading', e); } } if (padPressed() >= 0) this.press('pad'); },   /* (after a long piece it goes on from where it stopped: it never leaps round) */
  press(code, e) { if (this.book) { this.turnTo(code, e); return; } this.pressed = true; },
  /* it goes when the reader says so, and the game goes on from under it */
  async close() {
    if (!this.up) { if (el) el.className = 'ld'; return; }
    while (now() - this.since < LEAST) { await frame(); this.paint(); }
    this.pressed = false; this.ready = true; foot.textContent = G.Input && G.Input.pad ? 'Press any button' : 'Press any key'; foot.className = 'ld-foot is-ready';
    while (this.up && !this.pressed) { await frame(); this.paint(); }
    if (this.up) this.gone();
  },
  gone() {
    this.up = this.book = this.ready = false; foot.className = 'ld-foot'; for (const k of EARS) removeEventListener(k, hear, { capture: true });
    const I = G.Input; if (I && I.end) { I.end(); for (const a of ['attack', 'dodge', 'jump', 'heavy', 'interact', 'flask', 'spell', 'lock', 'pause', 'inventory', 'map', 'journal', 'character']) I.clear(a); }   /* the press that sent it away does nothing else */
    el.className = 'ld is-dark is-going'; off = setTimeout(() => { el.className = 'ld'; thing.rest(); }, 420);
  },

  /* ---- a start (main.js): from the renderer's first moment until the title or the link’s place has been drawn. Where the last start here was quick it is dark until `SLOW` has passed */
  async boot() { if (!this.wanted) return; this.on++; this.starting = now(); if (!(T.ms.boot < SLOW)) await this.show(null, true); },
  /* between two pieces of it: nothing at all where there is to be no page */
  breath() { if (!this.starting) return undefined; if (!this.up) return now() - this.starting > SLOW ? this.show(null, true) : undefined; this.paint(); return turn(); },
  /* the vale made (`gen`), a few milliseconds at a time while the page is wanted; and by how long it takes, how fast this machine is */
  async run(gen) {
    let ms = 0, r; const go = (until) => { const t = now(); do r = gen.next(); while (!r.done && now() < until); ms += now() - t; };
    if (!this.starting) go(Infinity); else while (!(r && r.done)) { go(now() + PIECE); await this.breath(); }
    T.pace = Math.min(20, Math.max(0.05, ms / VALE)); keep(); return r.value;
  },
  async booted() { if (!this.starting) return; T.ms.boot = Math.round(now() - this.starting); keep(); this.starting = 0; await this.first();
    /* a link whose place comes after the first frame (world/far.js) goes on under the same page: one press, and not one for the start and one for the place */
    for (const t0 = now(); asked && this.up && this.on === 1 && !G.started && !FAR.here && !(FAR.tries > 1) && now() - t0 < 60000;) { await frame(); this.paint(); }
    await this.let(); },

  /* ---- a wait (game/play.js): `to` the zone gone to, or a function that says it once the files are here; `o.wait` what is waited for first (whenFar), and `o.ready` whether it has come;
     `o.telling`: a whole save is stood up, and the picture under it may not be dark yet */
  during(to, fn, o = {}) {
    const wait = o.wait || whenFar; if (!this.wanted) return wait(fn);
    if (o.wait ? o.ready : FAR.here) { const zone = typeof to === 'function' ? to() : to; if (!this.on && !cold(zone) && this.guess(zone, o) < SLOW) { const t0 = now(), key = keyOf(zone, o); fn(); frame().then(frame).then(() => note(key, zone, now() - t0)); return undefined; } }
    this.work(to, fn, wait, o); return undefined;
  },
  guess(zone, o = {}) { const v = T.ms[keyOf(zone, o)]; return typeof v === 'number' ? v : (o.telling ? GUESS.telling : SEEN.has(zone) ? GUESS.place : zone === 'gate' ? GUESS.hall : GUESS.first) * T.pace; },
  async work(to, fn, wait, o) {
    this.on++; const t0 = now(), late = () => (!this.up && now() - t0 > SLOW ? this.show(zone) : undefined); let zone = null, key = null, t1 = 0, done = false; if (o.telling) this.dark();
    try {
      let come = false; wait(() => { come = true; }); while (!come) { await late(); this.paint(); await sleep(16); }
      zone = typeof to === 'function' ? to() : to; key = keyOf(zone, o); if (this.guess(zone, o) >= SLOW) await this.show(zone);
      for (let job = cold(zone); job; job = cold(zone)) { const end = now() + PIECE; let more = true; while (more && now() < end) more = job(); await late(); if (!this.up) await turn(); else await this.breath(); }
      t1 = now(); done = true; fn(); await this.first(); note(key, zone, now() - t1);
    } catch (e) { console.error('loading', e); if (!done) try { fn(); } catch (e2) { console.error('loading', e2); } }
    await this.let();
  },
  /* the place drawn twice behind the page, or the dark: whatever is slow about a first picture is over before it is seen */
  async first() { if (G.manual || !G.step || !G.region /* a link outside the vale, whose land is not there yet (Session 3985) */) return; for (let i = 0; i < 2; i++) { try { G.step(1 / 60); } catch (e) { console.error('loading', e); } this.paint(); await frame(); } },
  async let() { if (--this.on > 0) return; this.on = 0; if (this.up && !this.book) { this.on = 1; try { await this.close(); } finally { this.on = 0; if (this.up) this.gone(); } } else if (!this.up && el) el.className = 'ld'; },

  /* ---- all of them at leisure, for him to read: a press for the next, Left for the one before, Esc to be done (the jump-in `loading-page`) */
  async leisure() {
    if (this.up) return; if (!el) build(); clearTimeout(off); this.book = true; this.up = true; this.n = 0; for (const k of EARS) addEventListener(k, hear, { capture: true, passive: false });
    this.ready = false; foot.className = 'ld-foot'; this.leaf(); el.className = 'ld is-dark is-up'; while (this.up && this.book) { this.paint(); await frame(); }
  },
  leaf() { const l = LINES[this.n]; T.said = T.said.filter((q) => q !== l.id); this.put(l); foot.textContent = this.n + 1 + ' of ' + LINES.length + '.  Any key for the next, Left arrow for the one before, Esc to stop'; },
  turnTo(code) { if (code === 'Escape' || this.n >= LINES.length - 1 && code !== 'ArrowLeft') { this.gone(); return; } this.n = Math.max(0, this.n + (code === 'ArrowLeft' ? -1 : 1)); say('ui_page'); this.leaf(); },
};
G.loading = Loading;

/* what of a place is still to be made, as a step to take (true while there is more), or null */
let job = null;
function cold(zone) {
  if (!zone) return null; const id = regionOf(zone), R = G.rooms && G.rooms[zone];
  if (G.region && id !== G.region && id !== 'sea' && !made(id) && canRaise(id)) { if (!job || job.id !== id) { const gen = raiseAhead(id); job = { id, step: () => { const C = G.crossing; const more = C && C.ahead && !C.on ? !C.ahead(id, 1e9, 1, PIECE) : !gen.next().done; if (!more) DONE.add(id); return more; } }; } return job.step; }
  if (R && R.making && !R.out && G.region === id) { const w = R.making(); return () => !w.next().done && !R.out; }
  return null;
}
const DONE = new Set(), SEEN = new Set(), made = (id) => DONE.has(id) || (id === 'vale' ? !!G.built : !!(G.builtOf && G.builtOf[id]));
const keyOf = (zone, o) => (o.telling ? 'tell:' : SEEN.has(zone) ? '' : 'first:') + zone;
function note(key, zone, ms) { SEEN.add(zone); T.ms[key] = Math.round(ms); keep(); }

/* ---- who has been fought, so that a line about one waits for it: the kind, and what it wore or was (`S.c.fought`, by `meet`) */
G.on('hit', (att, tgt) => {
  const p = G.player, f = att === p ? tgt : tgt === p ? att : null; if (!f || f.team !== 'foe' || !f.type) return;
  meet(f.type); if (f.row && f.row.look && f.row.look.metal) meet('steel'); const way = f.way; if (way === 'wall' || way === 'rise') meet(way);
});
