/* global THREE */
/* What the people in Ironhaven's rooms do with themselves (Session 3579): how one sits on a chair, kneels, stands on a ladder or lies in
   a bunk, what the hands do there, and the small things they do it with.
   Hands are given in the body's own frame as `actors/anim.js` has it (x right, y up from the soles, forward is −z), standing. One who
   sits has the same hands lowered by `c.dy`, how far the hips have come down; what is laid on a table is given from its top, `c.T`.
   A thing held is drawn at the fist after the arms are solved (`after`), upright whatever the wrist does, so it never leaves the hand */
import { HotIron, atFire, bringing } from '../actors/hotiron.js'; import { ANVIL } from '../actors/hammering.js';
import { lambert, RIM } from '../render/shared.js';
import { G } from '../game/ctx.js';
import { clamp, sat, smooth } from '../core/util.js';
import { folded } from '../actors/anim.js'; import { bare, joined, onKnees } from '../actors/emptyhand.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
const PINE = 0x7a5a36, DARK = 0x4a3422, CLAY = 0x7d5a40, IRON = 0x4a4d52, PAPER = 0xcfc3a2;

/* ---------------- how a body rests ----------------
   Each answers where the hips are; `e` is how far down into it they have come, `h` how high the seat is */
export const REST = {
  chair(P, A, e, h, hy) { const y = h + 0.115; A.f0.set(0.11, 0.085, -0.4); A.f1.set(-0.12, 0.085, -0.36); P.lean = 0.05 * e; P.crouch = 0; return hy + (y - hy) * e; },
  /* a stool as high as a counter: the feet on its rail */
  stool(P, A, e, h, hy) { const y = h + 0.115; A.f0.set(0.1, h - 0.36, -0.33); A.f1.set(-0.1, h - 0.36, -0.3); P.lean = 0.08 * e; P.crouch = 0; return hy + (y - hy) * e; },
  /* a bench with somebody deep in it, the legs out before them */
  deep(P, A, e, h, hy) { const y = h + 0.12; A.f0.set(0.12, 0.085, -0.58); A.f1.set(-0.1, 0.085, -0.5); P.lean = -0.16 * e; P.crouch = 0; return hy + (y - hy) * e; },
  kneel(P, A, e, h, hy) { A.f0.set(0.1, 0.1, 0.36); A.f1.set(-0.1, 0.1, 0.36); P.lean = 0.06 * e; P.crouch = 0; return hy + (0.52 - hy) * e; },
  ladder(P, A, e, h, hy) { A.f0.set(0.1, 0.1, -0.1); A.f1.set(-0.1, 0.4, -0.16); P.lean = 0.1; P.crouch = 0; return hy - 0.03 * e; },
};
/* how a hand is asked for: `R` and `L`, standing height given, lowered with a seated body */
const R = (P, c, x, y, z, w = 1) => { P.rw = w; P.rh.set(x, y + c.dy, z); }, L = (P, c, x, y, z, w = 1) => { P.lw = w; P.lh.set(x, y + c.dy, z); };
/* and on a table, from its top */
const Rt = (P, c, x, y, z) => { P.rw = 1; P.rh.set(x, c.T + y, z); }, Lt = (P, c, x, y, z) => { P.lw = 1; P.lh.set(x, c.T + y, z); };
/* an empty hand laid on it, palm down */
const DOWN = [0, -1, 0], flat = (P, c, x, z) => { Lt(P, c, x, 0.03, z); bare(P, null, DOWN, 0.28); };
const mouth = (P, c, k, x, y, z) => { P.rh.x += (0.075 - P.rh.x) * k; P.rh.y += (1.535 + c.dy + y - P.rh.y) * k; P.rh.z += (-0.235 + z - P.rh.z) * k; };
/* 0, then 1 and back, once in `per` seconds, `up` of it on the way, held to `hold` */
const once = (t, per, a, b, d, e) => { const u = (t / per) % 1; return smooth(a, b, u) * (1 - smooth(d, e, u)); };

/* what counts as speaking with somebody near: two who do it take turns */
export const TALKS = new Set(['talk', 'chat']);
export const POSES = {
  /* ---- at a table ---- */
  eat(P, t, c) { const k = once(t + c.ph, 4.6, 0.3, 0.45, 0.58, 0.76); Rt(P, c, 0.12, 0.09, -0.37); mouth(P, c, k, 0, -0.02, 0); P.rd.set(-1, 0.2, -0.1); flat(P, c, -0.19, -0.34); P.lean = 0.13 + 0.06 * (1 - k); P.head = -0.24 + 0.14 * k; c.spoon = 1; },
  drink(P, t, c) { const k = once(t + c.ph, 13, 0.12, 0.2, 0.3, 0.4); Rt(P, c, 0.19, 0.075, -0.36); mouth(P, c, k, 0, 0, 0.02); P.rd.set(-0.12, 1, -0.1); flat(P, c, -0.18, -0.3); P.lean = 0.1 - 0.08 * k; P.head = -0.06 + 0.2 * k; c.tip = k; c.mug = 1; },
  talk(P, t, c) {
    const on = Math.sin(G.t * 0.37 + (c.pair || 0)) * (c.turn || 1) > -0.2; POSES.drink(P, on ? 11 - c.ph : t, c); if (!on) return;
    const k = Math.sin(t * 2.1) * 0.5 + 0.5, k2 = Math.sin(t * 1.3 + 1) * 0.5 + 0.5; L(P, c, -0.26 + k2 * 0.08, 1.12 + k * 0.12, -0.32 - k * 0.05); bare(P, null, [0.72, 0.5, -0.4], 0.28); P.twist = Math.sin(t * 0.7) * 0.05; P.head = Math.sin(t * 2.9) * 0.05;
  },
  read(P, t, c) { const k = once(t + c.ph * 2, 12, 0.02, 0.05, 0.06, 0.1); Rt(P, c, 0.18 - 0.2 * k, 0.03 + 0.07 * k, -0.35); flat(P, c, -0.18, -0.34); P.rd.set(-1, 0, -0.1); bare(P, DOWN, null, 0.28); P.lean = 0.2; P.head = -0.46 + Math.sin(t * 0.23 + c.ph) * 0.05; },
  write(P, t, c) { const u = (t / 7 + c.ph) % 1, dip = smooth(0.82, 0.87, u) * (1 - smooth(0.93, 0.99, u)); Rt(P, c, 0.06 + 0.12 * Math.min(1, u / 0.8) + 0.1 * dip, 0.075 + Math.sin(t * 17) * 0.004 * (1 - dip) + 0.05 * dip, -0.36 - 0.08 * dip); P.rd.set(-1, 0.35, 0); flat(P, c, -0.17, -0.32); P.lean = 0.2; P.head = -0.46; c.quill = 1; },
  copy(P, t, c) { POSES.write(P, t, c); },
  game(P, t, c) { const k = once(t + c.ph * 3, 17, 0.1, 0.15, 0.2, 0.27); L(P, c, -0.04, 1.44, -0.2); Rt(P, c, 0.17, 0.05 + 0.08 * k, -0.28 - 0.2 * k); P.rd.set(-1, 0, -0.1); P.lean = 0.24; P.head = -0.32; },
  dice(P, t, c) { const u = (t / 6 + c.ph * 0.2) % 1, sh = u < 0.3 ? 1 : 0, go = smooth(0.3, 0.36, u) * (1 - smooth(0.5, 0.65, u)); Rt(P, c, 0.16 - 0.08 * go, 0.2 * (1 - go) * (u < 0.4 ? 1 : 0.35) + 0.06 + sh * Math.sin(t * 22) * 0.025, -0.3 - 0.18 * go); P.rd.set(-1, 0, -0.1); flat(P, c, -0.2, -0.3); P.lean = 0.18; P.head = -0.25; },
  lap(P, t, c) { onKnees(P); P.head = -0.05 + Math.sin(t * 0.31 + c.ph) * 0.05; },
  doze(P, t, c) { R(P, c, 0.07, 1.16, -0.22); L(P, c, -0.08, 1.16, -0.21); P.rd.set(-1, 0.1, -0.1); bare(P, DOWN, DOWN); joined(P, 3); P.head = -0.5 + Math.sin(t * 0.9) * 0.025; P.lean = 0.02; P.bend = 0.05; },
  pray(P, t, c) { R(P, c, 0.001, 1.3, -0.26); L(P, c, -0.001, 1.3, -0.26); P.rd.set(0, 1, -0.25); bare(P, [-1, 0, 0], [1, 0, 0], 0.03); P.lean = 0.12; P.head = -0.42; },
  warm(P, t, c) { const k = once(t + c.ph, 9, 0.5, 0.56, 0.74, 0.8), r = Math.sin(t * 9) * 0.03 * k; R(P, c, 0.15 - 0.1 * k, 1.2 + 0.02 * k + r, -0.44 + 0.08 * k); L(P, c, -0.15 + 0.1 * k, 1.2 + 0.02 * k - r, -0.44 + 0.08 * k); P.rd.set(-1, 0, 0); bare(P, [-k, 0.3 * k - 0.3, k - 1], [k, 0.3 * k - 0.3, k - 1], 0.12); P.lean = 0.14; P.head = -0.1; },
  spin(P, t, c) { const u = (t * 0.22) % 1, k = u < 0.75 ? u / 0.75 : 1 - (u - 0.75) / 0.25; L(P, c, -0.2 - 0.18 * k, 1.22 + 0.12 * k, -0.34 + 0.16 * k); R(P, c, 0.17 + 0.05 * Math.sin(t * 5), 1.22 + 0.05 * Math.cos(t * 5), -0.42); P.rd.set(0, 0, -1); P.head = -0.2; },
  harp(P, t, c) { const a = Math.sin(t * 3.1), b = Math.sin(t * 2.3 + 1); R(P, c, 0.1, 1.42 + 0.06 * a, -0.44 - 0.04 * b); L(P, c, -0.1, 1.4 + 0.08 * b, -0.5 + 0.04 * a); P.rd.set(-1, 0.3, 0); P.lean = 0.14; P.head = -0.12; },
  mend(P, t, c) { const k = Math.sin(t * 1.6) * 0.5 + 0.5; R(P, c, 0.06 + 0.14 * k, 1.24 + 0.1 * k, -0.3); L(P, c, -0.08, 1.22, -0.3); P.rd.set(-1, 0.3, 0); P.lean = 0.14; P.head = -0.4; c.work = 1; },
  /* ---- on the feet ---- */
  stand(P, t, c) { P.head = Math.sin(t * 0.3 + c.ph) * 0.04; if (c.i % 2) { folded(P); } else { R(P, c, 0.06, 1.0, -0.2); L(P, c, -0.05, 1.02, -0.215); P.rd.set(-0.8, -0.3, -0.5); bare(P, [0, 0, 1], [0, 0, 1]); joined(P, 1); } },
  back(P) { P.rw = P.lw = 1; P.rh.set(0.07, 0.98, 0.2); P.lh.set(-0.07, 0.96, 0.21); P.rd.set(-0.8, -0.4, 0.3); bare(P, [0, 0, 1], [0, 0, 1]); joined(P, 2); },
  chat(P, t, c) { const on = Math.sin(G.t * 0.37 + (c.pair || 0)) * (c.turn || 1) > -0.2; if (!on) { POSES.stand(P, t, c); return; } const k = Math.sin(t * 2.1) * 0.5 + 0.5, k2 = Math.sin(t * 1.3 + 1) * 0.5 + 0.5; R(P, c, 0.3 - k2 * 0.06, 1.02 + k * 0.14, -0.3 - k * 0.05, 0.8); P.rd.set(0, 0.3, -1); bare(P, [-0.72, 0.5, -0.4], null, 0.28); P.twist = Math.sin(t * 0.7) * 0.06; },
  rail(P, t, c) { Rt(P, c, 0.2, 0.03, -0.33); Lt(P, c, -0.2, 0.03, -0.33); P.rd.set(-1, 0, 0); bare(P, DOWN, DOWN, 0.3); P.lean = 0.2; P.head = -0.12 + Math.sin(t * 0.27) * 0.06; },
  wipe(P, t, c) { const w = Math.sin(t * 0.35) * 0.12; Rt(P, c, 0.12 + w + 0.11 * Math.cos(t * 3.6), 0.05, -0.42 + 0.06 * Math.sin(t * 3.6)); flat(P, c, -0.24, -0.3); P.rd.set(-1, 0, 0); P.lean = 0.2; P.head = -0.36; c.rag = 1; },
  /* a page of a ledger, and whatever it counts */
  tally(P, t, c) { const u = (t / 6 + c.ph) % 1, k = smooth(0.4, 0.48, u) * (1 - smooth(0.88, 0.97, u)); L(P, c, -0.1, 1.13, -0.3); R(P, c, 0.06 + 0.04 * Math.sin(t * 3) * k, 1.22 + (1 - k) * 0.02, -0.31); P.rd.set(-1, 0.35, 0); P.head = -0.42 * k + 0.04; P.lean = 0.05; c.ledger = 1; c.quill = 1; },
  shelve(P, t, c) { const u = (t / 9 + c.ph) % 1, k = smooth(0.1, 0.24, u) * (1 - smooth(0.44, 0.56, u)), y = c.reach || 1.5; R(P, c, 0.16 + 0.04 * k, 1.16 + (y - 1.16) * k, -0.3 - 0.2 * k); L(P, c, -0.13, 1.12, -0.26); P.rd.set(0, 1, 0); P.head = 0.25 * k - 0.32 * (1 - k); c.book = 1; },
  rung(P, t, c) { const u = (t / 8 + c.ph) % 1, k = smooth(0.15, 0.3, u) * (1 - smooth(0.6, 0.75, u)); L(P, c, -0.21, 1.36, -0.3); R(P, c, 0.2 + 0.1 * k, 1.25 + 0.22 * k, -0.3 - 0.2 * k); P.rd.set(0, 0.1, -1); P.head = 0.05; P.lean = 0.06; },
  sweep(P, t) { const k = Math.sin(t * 2.2); P.rw = P.lw = 1; P.rh.set(0.12 + 0.07 * k, 1.24, -0.22); P.lh.set(-0.09 + 0.2 * k, 0.95, -0.4); P.rd.set(-0.6, -0.5, -0.6); P.lean = 0.17; P.twist = 0.16 * k; P.head = -0.3; },
  stir(P, t) { const x = 0.07 * Math.cos(t * 1.8), z = 0.07 * Math.sin(t * 1.8); P.rw = P.lw = 1; P.rh.set(0.1 + x * 0.4, 1.56, -0.34 + z * 0.4); P.lh.set(-0.02 + x, 1.41, -0.56 + z); P.rd.set(-0.6, -0.5, -0.6); P.lean = 0.14; P.head = -0.36; },
  taper(P, t, c) { const u = (t / 7 + c.ph) % 1, k = smooth(0.1, 0.25, u) * (1 - smooth(0.7, 0.85, u)), y = c.reach || 1.45; R(P, c, 0.12 + 0.05 * Math.sin(t * 0.8) * k, 1.2 + (y - 1.2) * k, -0.3 - 0.16 * k); P.rd.set(0, 0.6, -0.8); L(P, c, -0.05, 1.12, -0.24, 0.8 * (1 - k)); P.head = (y > 1.4 ? 0.1 : -0.2) * k - 0.12; },
  dip(P, t, c) { const u = (t / 8) % 1, k = smooth(0.1, 0.3, u) * (1 - smooth(0.42, 0.66, u)), y = 1.32 - 0.24 * k; P.rw = P.lw = 1; P.rh.set(0.24, y, -0.42); P.lh.set(-0.24, y, -0.42); P.rd.set(0, 1, 0); P.lean = 0.1 + 0.08 * k; P.head = -0.34; c.rod = 1; },
  grind(P, t) { const k = Math.sin(t * 1.5) * 0.09; P.rw = P.lw = 1; P.rh.set(0.24 + k, 1.03, -0.42); P.lh.set(-0.24 + k, 1.03, -0.44); P.rd.set(0, 0, -1); P.lean = 0.2; P.head = -0.36; },
  oil(P, t, c) { const k = Math.sin(t * 1.7); Lt(P, c, -0.24, 0.07, -0.34); Rt(P, c, 0.08 + 0.17 * k, 0.09, -0.36); P.rd.set(-1, 0, 0); P.lean = 0.2; P.head = -0.4; c.rag = 1; },
  fire: atFire, bring: bringing,   /* a smith's iron in the coals, and carried (Session 4019) */
  tongs(P, t) { P.rw = P.lw = 1; const k = Math.sin(t * 0.6) * 0.03; P.rh.set(0.14, 1.02 + k, -0.4); P.lh.set(-0.1, 1.05 + k, -0.44); P.rd.set(0, 0, -1); P.lean = 0.16; P.head = -0.28; },
  /* the one held stroke at a man of straw, and back to guard */
  drill(P, t, c) { const u = (t / 2.6 + c.ph) % 1, up = smooth(0.3, 0.52, u) * (1 - smooth(0.56, 0.66, u)), hit = smooth(0.58, 0.67, u) * (1 - smooth(0.78, 0.96, u)); P.rw = 1; P.lw = 0.8; P.rh.set(0.2 - 0.14 * hit, 1.15 + 0.5 * up - 0.02 * hit, -0.34 + 0.2 * up - 0.18 * hit); P.rd.set(-0.15 - 0.25 * hit, 0.75 + 0.5 * up - 0.75 * hit, -0.7 + 0.9 * up - 0.4 * hit); P.lh.set(-0.2, 1.12, -0.24); P.lean = 0.08 - 0.06 * up + 0.16 * hit; P.twist = -0.22 * up + 0.24 * hit; P.crouch = 0.05 + 0.04 * hit; },
  box(P) { P.rw = P.lw = 1; P.rh.set(0.23, 1.0, -0.36); P.lh.set(-0.23, 1.0, -0.36); P.rd.set(0, 1, 0); P.lean = 0.0; },
  /* a box taken up or set down: `c.bend` is how far down he is with it */
  heave(P, t, c) { const k = c.bend || 0; P.rw = P.lw = c.load || k > 0.05 ? 1 : 0.2; P.rh.set(0.24, 1.0 - 0.62 * k, -0.36 - 0.12 * k); P.lh.set(-0.24, 1.0 - 0.62 * k, -0.36 - 0.12 * k); P.rd.set(0, 1, 0); P.crouch = 0.5 * k; P.lean = 0.62 * k; P.head = -0.25 * k; },
  tray(P, t, c) { P.rw = P.lw = 1; P.rh.set(0.19, 1.08, -0.33); P.lh.set(-0.19, 1.08, -0.33); P.rd.set(0, 1, 0); P.head = -0.03; },
  /* leaning over a table to set something down on it */
  serve(P, t, c) { const k = smooth(0.2, 0.9, c.here) * (1 - smooth(2.4, 3.2, c.here)); P.rw = P.lw = 1; P.lh.set(-0.17, 1.08, -0.3); P.rh.set(0.19 - 0.05 * k, 1.08 + (c.T + 0.09 - 1.08) * k, -0.33 - 0.2 * k); P.rd.set(0, 1, 0); P.lean = 0.26 * k; P.head = -0.2 * k; c.one = 1; },
  start(P, t, c) { R(P, c, 0.2, 1.3, -0.34); L(P, c, -0.2, 1.26, -0.32); P.rd.set(0, 1, -0.2); bare(P, [0.1, -0.2, -1], [-0.1, -0.2, -1], 0.15); P.lean = -0.1; P.crouch = c.dy ? 0 : 0.12; P.twist = 0; P.head = 0; },
  none() {},
};

/* ---------------- what they hold ---------------- */
let MAT = null; const made = {};
const mat = () => MAT || (MAT = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'roomfolk', fpars: '#define RIM_K 0.4', flight: RIM }));
function shape(parts) {
  const p = [], n = [], c = [], col = new THREE.Color();
  for (const [g0, hex] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal; col.set(hex); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(col.r, col.g, col.b); } g0.dispose(); if (g !== g0) g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
const cyl = (a, b, h, s, x, y, z, open) => new THREE.CylinderGeometry(a, b, h, s, 1, !!open).translate(x, y, z), box = (a, b, d, x, y, z) => new THREE.BoxGeometry(a, b, d).translate(x, y, z);
const mug = (x = 0, y = 0, z = 0) => [[cyl(0.043, 0.047, 0.12, 9, x, y + 0.06, z, true), PINE], [cyl(0.041, 0.041, 0.004, 9, x, y + 0.1, z), 0x9a6a2a], [cyl(0.047, 0.049, 0.014, 9, x, y + 0.03, z, true), IRON], [box(0.012, 0.075, 0.035, x + 0.055, y + 0.06, z), PINE]];
/* a blanket over one who lies on his back with his feet toward −z (REST 'lie', actors/anim.js), from the chest to past the feet */
function blanket() {
  const nx = 12, nz = 12, P = [], I = [], C = [], col = new THREE.Color(), LONG = [[-0.98, 0.08, 0.3], [-0.94, 0.3, 0.26], [-0.75, 0.34, 0.27], [-0.42, 0.48, 0.37], [-0.15, 0.43, 0.38], [0.1, 0.34, 0.33], [0.42, 0.32, 0.34]];
  const at = (z) => { let i = 0; while (i < LONG.length - 2 && z > LONG[i + 1][0]) i++; const a = LONG[i], b = LONG[i + 1], u = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -0.42 + 0.84 * i / nx, z = -0.98 + 1.4 * j / nz, [h, w] = at(z), u = Math.abs(x); P.push(x, i % nx ? 0.015 + (h - 0.015) * (1 - smooth(w * 0.62, w * 1.42, u)) : -0.09, z); col.set(j >= nz - 1 ? 0xa39677 : 0x5b4a3a).multiplyScalar(0.94 + 0.06 * Math.sin(i * 2 + j)); C.push(col.r, col.g, col.b); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const MAKE = {
  mug: () => shape(mug()),
  tray: () => shape([[box(0.44, 0.018, 0.28, 0, 0, 0), PINE], ...mug(-0.13, 0.01, 0.03), ...mug(0.02, 0.01, -0.06), ...mug(0.13, 0.01, 0.05)]),
  bowl: () => shape([[cyl(0.085, 0.045, 0.06, 10, 0, 0.032, 0, true), CLAY], [cyl(0.075, 0.075, 0.004, 10, 0, 0.05, 0), 0x6a4a26]]),
  spoon: () => shape([[new THREE.CylinderGeometry(0.006, 0.006, 0.15, 5).rotateX(Math.PI / 2).translate(0, 0, -0.03), PINE], [new THREE.SphereGeometry(0.02, 6, 4).scale(1, 0.5, 1.3).translate(0, 0, -0.12), PINE]]),
  quill: () => shape([[new THREE.ConeGeometry(0.016, 0.2, 4).rotateX(Math.PI).scale(1, 1, 0.25).rotateX(-0.5).translate(0, 0.07, 0.045), 0xd8d0bc]]),
  ledger: () => shape([[box(0.25, 0.022, 0.33, 0, 0, 0), 0x5a3524], [box(0.235, 0.02, 0.31, 0, 0.012, 0), PAPER]]),
  book: () => shape([[box(0.045, 0.24, 0.17, 0, 0.05, 0), 0x5a2f24], [box(0.035, 0.225, 0.165, 0, 0.05, -0.006), PAPER], [box(0.05, 0.25, 0.18, 0.055, 0.055, 0), 0x3a4a3e]]),
  open: () => shape([[box(0.36, 0.014, 0.25, 0, 0.007, 0), 0x5a2f24], [box(0.165, 0.022, 0.23, -0.085, 0.024, 0).rotateZ(0.05), PAPER], [box(0.165, 0.022, 0.23, 0.085, 0.024, 0).rotateZ(-0.05), PAPER], ...[-0.07, -0.035, 0, 0.035, 0.07].flatMap((z) => [-1, 1].map((e) => [box(0.12, 0.002, 0.008, 0.085 * e, 0.038 - 0.004 * 1, z).rotateZ(-0.05 * e), 0x6a5a44]))]),
  rag: () => shape([[new THREE.SphereGeometry(0.07, 8, 4).scale(1.1, 0.28, 0.85), 0x9c927c]]),
  work: () => shape([[box(0.24, 0.02, 0.2, 0, -0.02, 0.02), 0x7a6a50], [box(0.22, 0.1, 0.015, 0, -0.06, -0.08), 0x6e5e46]]),
  /* these lie along −z from the upper hand, as long as they are */
  broom: () => shape([[new THREE.CylinderGeometry(0.013, 0.013, 1.36, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), PINE], [new THREE.CylinderGeometry(0.03, 0.095, 0.34, 7).rotateX(Math.PI / 2).translate(0, 0, -1.3), 0x9a7c40], [new THREE.CylinderGeometry(0.036, 0.036, 0.03, 7).rotateX(Math.PI / 2).translate(0, 0, -1.16), DARK]]),
  ladle: () => shape([[new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6).rotateX(Math.PI / 2).translate(0, 0, -0.4), PINE], [new THREE.SphereGeometry(0.05, 7, 5).translate(0, 0, -0.88), PINE]]),
  taper: () => shape([[new THREE.CylinderGeometry(0.006, 0.006, 0.42, 5).rotateX(Math.PI / 2).translate(0, 0, -0.2), 0xcabb92]]),
  rod: () => shape([[new THREE.CylinderGeometry(0.009, 0.009, 0.66, 5).rotateZ(Math.PI / 2), PINE], ...[-0.18, -0.09, 0, 0.09, 0.18].map((x) => [cyl(0.012, 0.015, 0.24, 6, x, -0.17, 0), 0xd2c294])]),
  /* a blade across the two fists */
  blade: () => shape([[box(0.6, 0.012, 0.045, -0.02, 0, 0), 0x8d939b], [box(0.13, 0.03, 0.03, 0.32, 0, 0), DARK], [box(0.022, 0.03, 0.14, 0.255, 0, 0), IRON]]),
  bar: () => shape([[new THREE.CylinderGeometry(0.014, 0.014, 0.62, 5).rotateX(Math.PI / 2).translate(0, 0, -0.18), IRON]]),
  hot: () => shape([[box(0.05, 0.035, 0.24, 0, 0, 0), 0xffffff]]),
  crate: () => shape([[box(0.44, 0.28, 0.32, 0, 0, 0), PINE], [box(0.46, 0.05, 0.34, 0, 0.1, 0), DARK], [box(0.46, 0.05, 0.34, 0, -0.1, 0), DARK]]),
  blanket,
};
let HOT = null, FLAME = null;
export function prop(kind) {
  if (kind === 'iron') { const m = new HotIron(); m.visible = false; return m; }   /* a smith's, in his tongs (actors/hotiron.js; Session 4019) */
  const g = made[kind] || (made[kind] = MAKE[kind]());
  const m = new THREE.Mesh(g, kind === 'hot' ? HOT || (HOT = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.62, 0.12) })) : mat()); m.castShadow = kind !== 'hot' && kind !== 'spoon' && kind !== 'quill'; m.visible = false; m.userData.kind = kind;
  if (kind === 'taper') { const f = new THREE.Mesh(made.flame || (made.flame = new THREE.OctahedronGeometry(0.016, 0).scale(1, 1.9, 1)), FLAME || (FLAME = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.1, 0.6) }))); f.position.set(0, 0.02, -0.42); m.add(f); }
  return m;
}
/* the things each kind of work is done with, made with the body */
export const NEEDS = { eat: ['bowl', 'spoon'], drink: ['mug'], talk: ['mug'], write: ['quill'], copy: ['quill', 'open'], read: ['open'], tally: ['ledger', 'quill'], wipe: ['rag'], oil: ['rag', 'blade'], shelve: ['book'], sweep: ['broom'], stir: ['ladle'], taper: ['taper'], dip: ['rod'], grind: ['blade'], tongs: ['bar', 'hot'], heave: ['crate'], serve: ['tray'], mend: ['work'], sleep: ['blanket'], hammer: ['iron'], fire: ['iron'], bring: ['iron'] };

/* the fist's middle, in the body's frame */
function fist(c, side, out) { const h = side > 0 ? c.rig.bones.handR : c.rig.bones.handL; out.set(0, -0.075, -0.005).applyMatrix4(h.matrixWorld); return c.rig.root.worldToLocal(out); }
/* a long thing in both hands: from the right fist through the left */
function pole(c, m) { fist(c, 1, _a); fist(c, -1, _b); m.position.copy(_a); _b.sub(_a).normalize(); m.quaternion.setFromUnitVectors(_a.set(0, 0, -1), _b); }
const LAY = {
  mug(c, m) { if (!c.mug) { m.visible = false; return; } fist(c, 1, _a); m.position.set(_a.x - 0.01, Math.max(c.T, _a.y - 0.065), _a.z - 0.03); m.rotation.set(0.9 * (c.tip || 0), 0, 0); if (c.tip < 0.02) m.position.y = Math.max(c.T, _a.y - 0.065); },
  bowl(c, m) { m.position.set(0, c.T, -0.44); }, spoon(c, m) { fist(c, 1, _a); m.position.copy(_a); m.rotation.set(-0.35, 0.5, 0); },
  open(c, m) { m.position.set(0, c.T, -0.42); },
  quill(c, m) { fist(c, 1, _a); m.position.set(_a.x - 0.02, _a.y - 0.03, _a.z - 0.03); }, ledger(c, m) { fist(c, -1, _a); m.position.set(_a.x + 0.05, _a.y + 0.045, _a.z - 0.06); m.rotation.set(0.32, 0, 0); },
  rag(c, m) { fist(c, 1, _a); m.position.set(_a.x, _a.y - 0.03, _a.z - 0.03); }, work(c, m) { fist(c, -1, _a); m.position.set(_a.x + 0.09, _a.y, _a.z); },
  book(c, m) { fist(c, -1, _a); m.position.set(_a.x + 0.03, _a.y - 0.02, _a.z - 0.02); }, broom: pole, ladle: pole,
  taper(c, m) { fist(c, 1, _a); m.position.copy(_a); m.quaternion.setFromUnitVectors(_b.set(0, 0, -1), _a.set(0, 0.62, -0.78).normalize()); },
  rod(c, m) { fist(c, 1, _a); fist(c, -1, _b); m.position.copy(_a).add(_b).multiplyScalar(0.5); }, blade(c, m) { if (c.doing === 'oil') { m.position.set(-0.02, c.T + 0.03, -0.42); return; } fist(c, 1, _a); fist(c, -1, _b); m.position.copy(_a).add(_b).multiplyScalar(0.5); },
  iron(c, m) { m.lay(c.anim, c.doing === 'hammer' ? 'strike' : c.doing === 'bring' ? 'bring' : c.at && c.at.id === 'quench' ? 'dip' : 'fire', c.st.mark || ANVIL); },
  bar: pole, hot(c, m) { fist(c, 1, _a); fist(c, -1, _b); _b.sub(_a).normalize(); m.position.copy(_a).addScaledVector(_b, 0.58); m.quaternion.setFromUnitVectors(_a.set(0, 0, -1), _b); },
  crate(c, m) { fist(c, 1, _a); fist(c, -1, _b); m.position.copy(_a).add(_b).multiplyScalar(0.5); m.position.z -= 0.06; m.rotation.set(0, 0, 0); }, tray(c, m) { fist(c, -1, _b); m.position.set(0, _b.y + 0.03, _b.z - 0.09); }, blanket(c, m) { m.position.set(0, c.st.rest ? c.st.rest.h / c.sc + 0.02 : 0, 0); },
};
/* the things drawn in the hands this frame: what this work needs, and whatever is carried between two pieces of it */
export function hold(c) {
  const need = NEEDS[c.doing]; for (const k in c.props) {
    const m = c.props[k]; m.visible = k === 'iron' ? !!need && need[0] === 'iron' : k === 'crate' ? !!c.load : k === 'tray' ? c.carry === 'tray' || c.doing === 'serve' || c.doing === 'tray' : k === 'hot' || k === 'bar' || k === 'blanket' ? c.doing !== null && !!need && need.includes(k) && c.settled > 0.5 : (!!need && need.includes(k) && c.settled > 0.5) || c.carry === k;
    if (m.visible) LAY[k](c, m);
  }
}
