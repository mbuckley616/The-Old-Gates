/* global THREE */
// The small picture a save keeps of where you stood (backlog 3.8; Session 3598; Michael's B on DECISION #199: "each save
// keeps a small picture of where you stood ... the picture is taken as the save is written"). A save asks for one
// (`want`), and the next frame fit to be seen is drawn once more, small, and made a JPEG (about 15 KB).
// Fit to be seen: nothing of a fade over it, nobody dead or speaking, no scene playing, not the glass. A page lying open
// is not part of the drawn frame and so is never in one. What is asked for in the dark of a door is taken when the dark has lifted.
//
// Pictures are in IndexedDB, not beside the saves: `localStorage` is a few megabytes for the whole site and is the saves'.
// Nothing waits for one and nothing depends on one: with no IndexedDB (a private window may refuse it), or with a
// picture gone, the save is whole and the register shows its place without.
import { G } from './ctx.js';

export const SIZE = { w: 320, h: 180, quality: 0.8 };
/* how long a save the game makes by itself waits before it takes another, in seconds: some write one a few seconds after the last */
const EVERY = 10;
const DB = 'og2.pictures', STORE = 'pictures';

let base = null, cv = null, big = null, rt = null, last = -1e9, taking = 0, held = null;
const owed = new Map(), cache = new Map(), ms = [], after = [];

// ---- where they are kept
/* a promise of the store, or of nothing where the browser has none to give */
const db = () => base || (base = new Promise((ok) => {
  try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(STORE); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); base = null; }; ok(q.result); }; q.onerror = q.onblocked = () => ok(null); } catch (e) { ok(null); }
}));
const ask = async (mode, fn) => { const d = await db(); if (!d) return null; return new Promise((ok) => { try { const t = d.transaction(STORE, mode), q = fn(t.objectStore(STORE)); t.oncomplete = () => ok(q ? q.result : null); t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }); };
const url = (p) => (p.url || (p.url = URL.createObjectURL(new Blob([p.data], { type: 'image/jpeg' }))));
function remember(key, p) { const was = cache.get(key); if (was && was.url && was.data !== p.data) URL.revokeObjectURL(was.url); cache.set(key, p); }
async function keep(key, p) { remember(key, p); await ask('readwrite', (s) => s.put({ at: p.at, zone: p.zone, x: p.x, z: p.z, data: p.data }, key)); G.emit('picture', key); }

// ---- taking one
const fit = () => G.started && !G.noDraw && !G.opening && !G.cinematic && !G.talking && G.player && !G.player.dead && !G.player.dying && G.post.final.uniforms.uFade.value < 0.02;
const where = () => ({ zone: G.zone, x: G.player.pos.x, z: G.player.pos.z });
/* The frame just drawn, as a promise of a JPEG's bytes. Its last pass is drawn a second time into a target `TALL` high, which
   is asked of the card without waiting for it (three's `readRenderTargetPixelsAsync`): copying the canvas itself made the
   frame stand until the card had finished. A frame or two later the bytes are in, are drawn the right way up and cut to
   the picture's shape at half that size, and the browser squeezes them in its own time */
const TALL = SIZE.h * 2;
async function shoot() {
  const t0 = performance.now(), r = G.renderer, src = r.domElement, w = Math.max(SIZE.w, Math.round(TALL * src.width / Math.max(1, src.height)));
  if (!rt || rt.width !== w) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(w, TALL, { depthBuffer: false }); }
  G.post.pass(G.post.final, rt); r.setRenderTarget(null);
  const px = new Uint8Array(w * TALL * 4), read = r.readRenderTargetPixelsAsync(rt, 0, 0, w, TALL, px); note(ms, t0);
  try { await read; } catch (e) { return null; }
  const t1 = performance.now(); if (!cv) { cv = document.createElement('canvas'); cv.width = SIZE.w; cv.height = SIZE.h; big = document.createElement('canvas'); }
  if (big.width !== w || big.height !== TALL) { big.width = w; big.height = TALL; }
  big.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, TALL), 0, 0);
  const c = cv.getContext('2d', { alpha: false, willReadFrequently: true }), k = Math.min(w / SIZE.w, TALL / SIZE.h), cw = SIZE.w * k, ch = SIZE.h * k;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.setTransform(1, 0, 0, -1, 0, SIZE.h); c.drawImage(big, (w - cw) / 2, (TALL - ch) / 2, cw, ch, 0, 0, SIZE.w, SIZE.h);
  const blob = new Promise((ok) => cv.toBlob(ok, 'image/jpeg', SIZE.quality)); note(after, t1);
  const b = await blob; return b ? b.arrayBuffer() : null;
}
const note = (list, t) => { list.push(performance.now() - t); if (list.length > 60) list.shift(); };

export const Picture = {
  /* a save has been written to `key` at `at` (its `wrote`), and would have a picture. `soon`: the player asked for the save */
  want(key, at, soon) { owed.set(key, { at, ...where() }); if (soon) last = -1e9; },
  /* called when a frame has just been drawn, while the last pass still holds it (main.js) */
  frame() {
    if (held && !held.done && fit()) { held.done = true; const h = held; h.where = where(); shoot().then((data) => { h.data = data; h.ok(data); }, () => h.ok(null)); }
    if (!owed.size || performance.now() - last < EVERY * 1000 || !fit()) return;
    /* one who has gone through a door since the save was written is somewhere else: that save's picture is not of there */
    const now = where(), rows = [...owed].filter(([, o]) => o.zone === now.zone && Math.hypot(o.x - now.x, o.z - now.z) < 60); owed.clear(); if (!rows.length) return;
    last = performance.now(); taking++;
    shoot().then((data) => (data ? Promise.all(rows.map(([key, o]) => keep(key, { ...o, data }))) : null)).then(() => { taking--; }, () => { taking--; });
  },
  /* The view as it is now, for as long as a page lies over it: asked for as the page opens (ui/register.js), given to
     whatever is saved from that page (`give`), let go when it shuts */
  hold() { const h = { done: false, data: null }; h.taken = new Promise((ok) => { h.ok = ok; }); held = h; },
  give(key, at) { const h = held; if (!h || !h.done) { this.want(key, at, true); return; } owed.delete(key); taking++; h.taken.then((data) => (data ? keep(key, { at, ...h.where, data }) : null)).then(() => { taking--; }, () => { taking--; }); },
  release() { held = null; },
  /* the picture kept for a save, as an address an <img> can show, or null. A save written since its picture was taken
     still has it if it was written near there; one of somewhere else is not shown */
  async of(key, save) {
    let p = cache.get(key); if (!p) { p = await ask('readonly', (s) => s.get(key)); if (p && p.data) cache.set(key, p); }
    if (!p || !p.data) return null;
    return p.at === save.at || (p.zone === save.zone && Math.hypot(p.x - save.x, p.z - save.z) < 60) ? url(p) : null;
  },
  /* the picture of one save given to another too (game/save.js: the place you left, kept as you load) */
  async copy(from, to, at) { const p = cache.get(from) || await ask('readonly', (s) => s.get(from)); if (p && p.data) await keep(to, { at, zone: p.zone, x: p.x, z: p.z, data: p.data }); },
  /* a picture from a file, for a save a jump-in invents (game/registerjump.js) */
  async plant(key, save, file) { try { const r = await fetch(file); if (r.ok) await keep(key, { at: save.at, zone: save.zone, x: save.x, z: save.z, data: await r.arrayBuffer() }); } catch (e) { /* it goes without */ } },
  forget(key) { owed.delete(key); const p = cache.get(key); if (p && p.url) URL.revokeObjectURL(p.url); cache.delete(key); return ask('readwrite', (s) => s.delete(key)); },
  /* every picture under a prefix (a jump-in's, as the next begins) */
  wipe(prefix) { for (const k of [...owed.keys()]) if (k.startsWith(prefix)) owed.delete(k); for (const k of [...cache.keys()]) if (k.startsWith(prefix)) cache.delete(k); return ask('readwrite', (s) => s.delete(IDBKeyRange.bound(prefix, prefix + '\uffff'))); },
  /* every picture asked for has been taken and kept, or `most` milliseconds have gone by: before the page is left */
  settled(most = 900) { last = -1e9; const t0 = performance.now(); return new Promise((ok) => { const look = () => (!owed.size && !taking) || performance.now() - t0 > most ? ok() : setTimeout(look, 30); look(); }); },
  /* for a check: what taking one has cost the frame it was taken in, and the later one it came back to, in milliseconds;
     and what is still owed */
  get cost() { const of = (l) => ({ n: l.length, worst: +Math.max(0, ...l).toFixed(1), mean: +(l.reduce((a, b) => a + b, 0) / (l.length || 1)).toFixed(1) }); return { frame: of(ms), later: of(after) }; }, get owed() { return [...owed.keys()]; },
};
