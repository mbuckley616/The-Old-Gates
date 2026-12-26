/* global THREE */
// The small pictures in the lists (Session 3622): each row of the pack, a shop and a rented chest carries one of its own
// thing, taken once from the same shape the card turns (figure.js, pose) and kept. No row is a live view.
// `pic(h, id, base)` hands a row its canvas at once and fills it when its picture is taken: `tick` takes a few in a frame,
// in the order they were asked for, so a list fills from its head and no frame waits on it. A worn thing's picture is
// kept by the body it was cut from. What is kept is pixels alone (25 KB a thing); the shape is let go as soon as it has
// been drawn, and the two targets when the page shuts.
import { G } from '../game/ctx.js';
import { studio, expose, seenAs, keyOf, pose, frameThing } from './figure.js';

const SIZE = 80, EACH = 3, MOST = 6, SPEND = 5;   /* its pixels a side; the most begun in a frame, on their way at once, and milliseconds given to beginning them */
const kept = new Map(), asked = new Map(), on = new Set();
let S0 = null, rt = null, out = null, lean = null, spin = null;

const lay = (cv, pic) => { cv.width = cv.height = SIZE; cv.getContext('2d').drawImage(pic, 0, 0); };
function take(key, want) {
  if (!S0) { S0 = studio(); lean = new THREE.Group(); spin = new THREE.Group(); S0.scene.add(lean); lean.add(spin); S0.cam.aspect = 1; S0.cam.updateProjectionMatrix(); }
  if (!rt) { rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 }); out = new THREE.WebGLRenderTarget(SIZE, SIZE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); }
  const q = pose(want); if (!q) { asked.delete(key); return Promise.resolve(); }
  spin.add(q.mesh); spin.rotation.y = q.sway ? q.yaw * 0.5 : q.yaw; frameThing(q, S0.cam, lean); expose(S0.scene, S0.cam, rt, out); spin.remove(q.mesh); q.drop();
  const buf = new Uint8Array(SIZE * SIZE * 4); on.add(key);
  return G.renderer.readRenderTargetPixelsAsync(out, 0, 0, SIZE, SIZE, buf).then(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), SIZE, SIZE), 0, 0); kept.set(key, cv);
    const a = asked.get(key); asked.delete(key); if (a) for (const c of a.of) lay(c, cv);
  }, () => { /* refused by the card: it is asked for again */ }).finally(() => on.delete(key));
}
export const Thumbs = {
  /* a row's picture: a canvas of the page */
  pic(h, id, base) {
    const cv = h('canvas', 'pn-pic'), want = seenAs(id, base), key = keyOf(want); cv.setAttribute('aria-hidden', 'true'); if (!key) return cv;
    if (kept.has(key)) lay(cv, kept.get(key)); else { cv.width = cv.height = 1; const a = asked.get(key); if (a) a.of.push(cv); else asked.set(key, { want, of: [cv] }); }
    return cv;
  },
  tick() {
    if (!asked.size || G.noDraw || !G.renderer) return; const t0 = performance.now(); let n = 0;
    for (const [key, a] of asked) { if (n >= EACH || on.size >= MOST || performance.now() - t0 > SPEND) break; if (on.has(key)) continue; a.of = a.of.filter((c) => c.isConnected); if (!a.of.length) { asked.delete(key); continue; } take(key, a.want); n++; }
  },
  /* the page has shut: what was asked for and not begun is dropped, and the targets go */
  rest() { if (!rt && !asked.size) return; if (on.size) return; asked.clear(); if (rt) { rt.dispose(); out.dispose(); rt = out = null; } },
  /* for a check: every picture still owed, taken now whatever G.noDraw says */
  async all() { for (const [key, a] of [...asked]) if (!on.has(key)) await take(key, a.want); while (on.size) await new Promise((r) => setTimeout(r, 5)); return kept.size; },
  get state() { return { kept: kept.size, owed: asked.size }; },
};
