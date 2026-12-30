/* global THREE */
/* The trolls asleep under the snow (Session 4016; the Mark, piece 14). docs/regions/the-mark.md: "Trolls asleep under snow, which look like boulders
   until you are close." A body of its own on the cave troll's bones, so that it moves as one (actors/troll.js), and a fight of its own.

   ASLEEP. It is a drift among boulders that carry snow as it does. What tells it from them, to one who looks: it breathes. Every few seconds a breath
   comes out of a hole in it and stands in the air; its back rises and falls by a hand; it can be heard from `HEAR` metres; and a few locks of its hair
   come through the snow. Upright you wake it within `WAKE` metres, crouched within `CREEP`; an arrow wakes it, and lands. It heaves for `RISE` seconds before
   it is up, which is enough to be out of `BURST`.
   UP. The cave troll's sweep, smash, stamp and grab, and a block of ice where that one throws a boulder. It is lighter on its feet and lighter armoured.
   UNDER. At half its health, and again whenever you will not stand near it, it goes back into the snow. It is a ridge that comes at you, `RUN` metres a
   second, turning slowly; nothing touches it there. Where it has you it stops, and the snow lifts for `LIFT` seconds, and then it comes up through it. Be
   elsewhere: it has thrown itself up to the waist and is stuck so for `STUCK` seconds, with no arms to spare and its hide open. That is the way to beat it.
   It keeps to its own ground (`leash`): walk away and it goes home and lies down. First guesses, every number */
import { G, say } from '../game/ctx.js';
import { makeSkeleton, bodyMaterial } from '../actors/rig.js';
import { Builder, tuft, lay, shade, mix, norm, keptShape } from '../actors/builder.js';
import { T, TROLL, TrollAnim, TrollMind } from '../actors/troll.js';
import { clearBlow } from '../actors/clearing.js';
import { lambert } from '../render/shared.js';
import { Zones } from './collide.js';
import { clamp, damp, dampAngle, angDelta, rng, sat, smooth, vnoise, TAU } from '../core/util.js';
import { print, walker } from './mark-wild-tracks.js';

import { across, lock, pelt } from './mark-wild-hair.js';
const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
export const DEEP = { hear: 17, wake: 8.5, creep: 3.6, rise: 1.5, burst: 3.0, run: 6.6, turn: 1.5, lift: 0.8, stuck: 2.4, reach: 2.3, most: 5, again: 17, far: 9.5, sink: 1.0, down: 4.3, waist: 1.55 };

/* ---------------- the body ----------------
   The cave troll's joints and none of its stone: a pelt to the shins, white over blue-grey, a bare black face set in a mane, two horns that go back and
   down like a ram's worn short, hands like shovels, and ice grown in the hair of its shoulders */
const BONES = [
  ['hips', null, 0, 1.5, 0.12], ['spine', 'hips', 0, 1.95, 0.08], ['chest', 'spine', 0, 2.5, -0.1], ['neck', 'chest', 0, 2.95, -0.72], ['head', 'neck', 0, 3.0, -1.0], ['jaw', 'head', 0, 2.92, -1.02],
  ['aL', 'chest', 1.0, 3.0, -0.3], ['eL', 'aL', 1.22, 1.9, -0.38], ['wL', 'eL', 1.26, 0.86, -0.62], ['aR', 'chest', -1.0, 3.0, -0.3], ['eR', 'aR', -1.22, 1.9, -0.38], ['wR', 'eR', -1.26, 0.86, -0.62],
  ['tL', 'hips', 0.52, 1.42, 0.12], ['kL', 'tL', 0.62, 0.78, 0], ['fL', 'kL', 0.64, 0.16, 0.1], ['tR', 'hips', -0.52, 1.42, 0.12], ['kR', 'tR', -0.62, 0.78, 0], ['fR', 'kR', -0.64, 0.16, 0.1],
];
const FUR = 0xe2e4e4, UNDER = 0x66727f, ROOT = 0x465a72, HIDE = 0x3c4450, PALM = 0x2c313a, HORN = 0x4b4640, TUSK = 0xd9d3bf, ICE = 0xa9d3ec, EYE = 0x9fe6ff;
function* shape() {
  const B = new Builder(BONES), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], R = rng('snowtroll'), H = ['head', 1], J = ['jaw', 1];
  const col = (y, r) => { const c = shade(mix(UNDER, FUR, (y - 0.3) / 2.4), 0.84 + r() * 0.26); return [mix(shade(c, 0.6), ROOT, 0.55), mix(c, 0xffffff, 0.35 + r() * 0.5)]; };   /* blue and dark at the root, white at the tip */
  const TR = [
    { p: [0, 1.08, 0.14], ru: 0.46, rv: 0.42, w: ['hips', 1], c: UNDER }, { p: [0, 1.4, 0.14], ru: 0.72, rv: 0.62, w: ['hips', 1], c: UNDER }, { p: [0, 1.8, 0.1], ru: 0.84, rv: 0.72, rvF: 0.78, w: ['hips', 0.5, 'spine', 0.5], c: UNDER },
    { p: [0, 2.2, 0.04], ru: 0.96, rv: 0.86, rvF: 0.8, w: ['spine', 1], c: UNDER }, { p: [0, 2.65, -0.08], ru: 1.12, rv: 1.0, rvF: 0.76, w: ['chest', 1], c: UNDER }, { p: [0, 3.05, -0.18], ru: 1.18, rv: 1.06, rvF: 0.62, w: ['chest', 1], c: UNDER },
    { p: [0, 3.45, -0.14], ru: 1.02, rv: 0.98, rvF: 0.46, w: ['chest', 1], c: UNDER }, { p: [0, 3.8, 0.02], ru: 0.66, rv: 0.66, rvF: 0.34, w: ['chest', 1], c: UNDER }, { p: [0, 3.98, 0.1], ru: 0.2, rv: 0.22, w: ['chest', 1], c: UNDER } ];
  B.tube(TR, { u: X, v: Z, seg: 16 });
  const NK = [{ p: [0, 2.88, -0.46], ru: 0.56, rv: 0.5, w: ['chest', 0.7, 'neck', 0.3], c: UNDER }, { p: [0, 2.98, -0.78], ru: 0.46, rv: 0.44, w: ['neck', 1], c: UNDER }, { p: [0, 3.04, -1.04], ru: 0.38, rv: 0.38, w: ['neck', 0.4, 'head', 0.6], c: UNDER }]; B.tube(NK, { u: X, v: Y, seg: 12 });
  /* the face: bare, creased, blue-black; a long upper lip, a nose with no bridge, eyes that hold what light there is */
  B.ellipsoid([0, 3.12, -1.12], [0.4, 0.36, 0.42], UNDER, H, { ws: 12, hs: 8 }); B.ellipsoid([0, 3.06, -1.36], [0.31, 0.3, 0.24], HIDE, H, { ws: 12, hs: 8 });
  /* a brow that hangs over the eyes, and drawn down between them; under the nose a long heavy lip that covers the teeth until the jaw drops */
  B.ellipsoid([0, 3.285, -1.45], [0.37, 0.095, 0.19], shade(HIDE, 0.8), H, { ws: 12, hs: 6 }); for (const s of [1, -1]) B.tube([{ p: [0.03 * s, 3.17, -1.62], ru: 0.03, rv: 0.035, w: H, c: shade(HIDE, 0.7) }, { p: [0.15 * s, 3.235, -1.61], ru: 0.055, rv: 0.05, w: H, c: shade(HIDE, 0.75) }, { p: [0.3 * s, 3.255, -1.5], ru: 0.03, rv: 0.04, w: H, c: shade(HIDE, 0.75) }], { u: Y, v: Z, seg: 7 });
  B.ellipsoid([0, 2.965, -1.545], [0.255, 0.125, 0.165], shade(HIDE, 1.12), H, { ws: 12, hs: 7 }); B.ellipsoid([0, 3.1, -1.6], [0.12, 0.075, 0.075], shade(HIDE, 0.7), H, { ws: 8, hs: 5 });
  for (let k = 0; k < 3; k++) B.ellipsoid([0, 3.17 + k * 0.035, -1.56 + k * 0.02], [0.13 - k * 0.02, 0.014, 0.03], shade(HIDE, 0.6), H, { ws: 8, hs: 3 });
  B.tube([{ p: [0, 2.86, -1.0], ru: 0.37, rv: 0.15, w: J, c: HIDE }, { p: [0, 2.77, -1.3], ru: 0.34, rv: 0.15, w: J, c: HIDE }, { p: [0, 2.77, -1.54], ru: 0.27, rv: 0.12, w: J, c: shade(HIDE, 1.1) }, { p: [0, 2.81, -1.66], ru: 0.15, rv: 0.07, w: J, c: HIDE }], { u: X, v: Y, seg: 10 });
  B.ellipsoid([0, 2.88, -1.36], [0.21, 0.06, 0.22], 0x1a1016, H, { ws: 8, hs: 4 }); yield;
  for (const s of [1, -1]) {
    B.ellipsoid([0.16 * s, 3.18, -1.52], [0.085, 0.05, 0.06], 0x0c0e12, H, { ws: 6, hs: 4 }); B.ellipsoid([0.16 * s, 3.178, -1.565], [0.034, 0.024, 0.02], EYE, H, { ws: 6, hs: 4 }); B.ellipsoid([0.25 * s, 3.02, -1.46], [0.1, 0.13, 0.12], shade(HIDE, 1.05), H, { ws: 8, hs: 5 });
    B.tube([{ p: [0.2 * s, 2.82, -1.56], ru: 0.055, rv: 0.055, w: J, c: TUSK }, { p: [0.25 * s, 2.98, -1.64], ru: 0.04, rv: 0.04, w: J, c: TUSK }, { p: [0.23 * s, 3.14, -1.6], ru: 0.003, rv: 0.003, w: J, c: TUSK }], { u: X, v: Z, seg: 6 });
    /* worn pegs, no two alike and gaps between, set back behind the lip: seen when it roars or strikes, and at no other time */
    for (const [x, l, r] of s > 0 ? [[0.03, 0.05, 0.02], [0.085, 0.1, 0.026], [0.19, 0.075, 0.024]] : [[0.045, 0.085, 0.024], [0.13, 0.045, 0.02], [0.18, 0.1, 0.026]]) B.tube([{ p: [x * s, 2.9, -1.55 + x * 0.35], ru: r, rv: r, w: H, c: shade(TUSK, 0.8) }, { p: [x * s * 1.05, 2.9 - l, -1.55 + x * 0.35], ru: r * 0.45, rv: r * 0.4, w: H, c: shade(TUSK, 0.62) }], { u: X, v: Z, seg: 5 });
    for (const [x, l] of s > 0 ? [[0.06, 0.05], [0.13, 0.08]] : [[0.02, 0.07], [0.11, 0.04]]) B.tube([{ p: [x * s, 2.84, -1.52 + x * 0.3], ru: 0.022, rv: 0.022, w: J, c: shade(TUSK, 0.7) }, { p: [x * s, 2.86 + l, -1.52 + x * 0.3], ru: 0.009, rv: 0.009, w: J, c: TUSK }], { u: X, v: Z, seg: 5 });
    /* a horn: out from the brow, back, round and down */
    const hn = []; for (let i = 0; i < 9; i++) { const t = i / 8, a = -0.5 + t * 3.5, r = 0.36 - t * 0.1; hn.push({ p: [(0.3 + 0.26 * smooth(0, 0.6, t)) * s, 3.2 + Math.cos(a) * r - 0.06, -1.1 + Math.sin(a) * r], ru: 0.115 * (1 - t * 0.86) * (i % 2 ? 1 : 0.9), rv: 0.13 * (1 - t * 0.86) * (i % 2 ? 1 : 0.9), w: H, c: i % 2 ? HORN : shade(HORN, 0.72) }); }
    B.tube(hn, { u: X, v: Y, seg: 8 });
  }
  yield; const limbs = [];
  for (const s of [1, -1]) {
    const a = s > 0 ? 'aL' : 'aR', e = s > 0 ? 'eL' : 'eR', w = s > 0 ? 'wL' : 'wR', t = s > 0 ? 'tL' : 'tR', k = s > 0 ? 'kL' : 'kR', f = s > 0 ? 'fL' : 'fR';
    B.ellipsoid([1.0 * s, 3.1, -0.26], [0.58, 0.54, 0.6], UNDER, ['chest', 0.5, a, 0.5], { ws: 12, hs: 8 });
    const arm = [ { p: [1.02 * s, 2.92, -0.3], ru: 0.38, rv: 0.42, w: ['chest', 0.35, a, 0.65], c: UNDER }, { p: [1.1 * s, 2.45, -0.33], ru: 0.37, rv: 0.4, w: [a, 1], c: UNDER }, { p: [1.2 * s, 1.98, -0.37], ru: 0.32, rv: 0.34, w: [a, 0.5, e, 0.5], c: UNDER },
      { p: [1.24 * s, 1.6, -0.45], ru: 0.42, rv: 0.44, w: [e, 1], c: UNDER }, { p: [1.26 * s, 1.2, -0.54], ru: 0.38, rv: 0.4, w: [e, 1], c: UNDER }, { p: [1.26 * s, 0.9, -0.61], ru: 0.28, rv: 0.29, w: [e, 0.5, w, 0.5], c: HIDE }, { p: [1.26 * s, 0.7, -0.65], ru: 0.34, rv: 0.2, w: [w, 1], c: PALM }, { p: [1.26 * s, 0.46, -0.69], ru: 0.35, rv: 0.16, w: [w, 1], c: PALM } ];
    B.tube(arm, { u: X, v: Z, seg: 12 }); limbs.push([arm.slice(0, 6), 110, [0.34, 0.6]]);
    for (let i = 0; i < 4; i++) { const x = (1.26 + (i - 1.5) * 0.17) * s; B.tube([{ p: [x, 0.52, -0.7], ru: 0.082, rv: 0.085, w: [w, 1], c: PALM }, { p: [x, 0.28, -0.77], ru: 0.078, rv: 0.07, w: [w, 1], c: PALM }, { p: [x, 0.14, -0.74], ru: 0.06, rv: 0.05, w: [w, 1], c: 0x16181c }, { p: [x, -0.04, -0.68], ru: 0.016, rv: 0.016, w: [w, 1], c: 0x2a2a2a }], { u: X, v: Z, seg: 6 }); }
    B.tube([{ p: [0.94 * s, 0.7, -0.7], ru: 0.09, rv: 0.09, w: [w, 1], c: PALM }, { p: [0.82 * s, 0.48, -0.8], ru: 0.07, rv: 0.07, w: [w, 1], c: PALM }, { p: [0.8 * s, 0.32, -0.82], ru: 0.016, rv: 0.016, w: [w, 1], c: 0x2a2a2a }], { u: X, v: Z, seg: 6 });
    const leg = [ { p: [0.5 * s, 1.5, 0.12], ru: 0.42, rv: 0.47, w: ['hips', 0.6, t, 0.4], c: UNDER }, { p: [0.57 * s, 1.12, 0.07], ru: 0.41, rv: 0.44, w: [t, 1], c: UNDER }, { p: [0.62 * s, 0.78, 0], ru: 0.32, rv: 0.35, w: [t, 0.5, k, 0.5], c: UNDER }, { p: [0.63 * s, 0.5, 0.07], ru: 0.33, rv: 0.35, w: [k, 1], c: UNDER }, { p: [0.64 * s, 0.2, 0.1], ru: 0.26, rv: 0.28, w: [k, 0.5, f, 0.5], c: HIDE }, { p: [0.64 * s, 0, 0.1], ru: 0.28, rv: 0.3, w: [f, 1], c: PALM } ];
    B.tube(leg, { u: X, v: Z, seg: 12 }); limbs.push([leg.slice(0, 5), 70, [0.26, 0.46]]);
    B.tube([{ p: [0.64 * s, 0.12, 0.38], ru: 0.22, rv: 0.12, w: [f, 1], c: PALM }, { p: [0.65 * s, 0.14, 0], ru: 0.33, rv: 0.15, w: [f, 1], c: PALM }, { p: [0.67 * s, 0.1, -0.42], ru: 0.38, rv: 0.1, w: [f, 1], c: PALM }], { u: X, v: Y, seg: 10 });
    for (let i = 0; i < 4; i++) B.ellipsoid([(0.67 + (i - 1.5) * 0.19) * s, 0.08, -0.54], [0.095, 0.08, 0.13], shade(PALM, 1.2), [f, 1], { ws: 6, hs: 4 });
    yield;
  }
  const down = [0, -1, 0];
  /* the pelt: long locks, longest off the shoulders and the forearms, and a mane that stands out round the face */
  const hair = { mat: 0.16, ice: 0.22, col };
  pelt(B, R, TR.slice(1, 8), { u: X, v: Z, n: 900, th: [0, Math.PI], len: [0.34, 0.56], wid: 0.046, lift: 0.07, droop: 0.2, flow: down, ...hair }); yield;
  pelt(B, R, TR.slice(1, 7), { u: X, v: Z, n: 620, th: [Math.PI, TAU], len: [0.26, 0.46], wid: 0.044, lift: 0.05, droop: 0.2, flow: down, ...hair }); yield;
  pelt(B, R, NK, { u: X, v: Y, n: 330, th: [0, TAU], len: [0.28, 0.48], wid: 0.038, lift: 0.16, droop: 0.9, flow: [0, 0, 1], ...hair }); yield;
  for (const [rings, n, len] of limbs) { pelt(B, R, rings, { u: X, v: Z, n: Math.round(n * 3.6), th: [0, TAU], len: [len[0] * 0.8, len[1] * 0.85], wid: 0.04, lift: 0.07, droop: 0.1, flow: down, ...hair }); yield; }
  /* and the hump, which is what is seen of it when it stoops */
  const L = [0.6, 1, 1, 1.45], own1 = () => ({ side: (R() - 0.5) * 0.16, ice: R() < 0.04 ? 0.05 + R() * 0.09 : 0 });
  pelt(B, R, TR.slice(4), { u: X, v: Z, n: 520, th: [0, TAU], len: [0.26, 0.42], wid: 0.044, lift: 0.05, droop: 0.1, flow: [0, 0.1, 1], ...hair }); yield;
  for (let k = 0; k < 900; k++) { const a = R() * TAU, h = R(), y = 2.95 + h * 0.98, q = Math.sqrt(Math.max(0.05, 1 - ((y - 2.7) / 1.3) ** 2)), n = norm([Math.cos(a), 0.35 + h * 0.9, Math.sin(a)]), z = Math.sin(a) * (Math.sin(a) > 0 ? 1.06 : 0.56) * q - 0.08, [c0, c1] = col(3.2, R); lock(B, [Math.cos(a) * 1.12 * q, y, z], n, lay(n, [Math.cos(a) * 0.4 + (R() - 0.5) * 0.3, -0.7, 0.8], 0.05), (0.3 + R() * 0.24) * L[k & 3], 0.044, c0, c1, ['chest', 1], own1()); if (k % 200 === 199) yield; }
  for (let k = 0; k < 760; k++) { const a = R() * TAU, ph = Math.acos(1 - R() * 1.75), s = k % 2 ? 1 : -1, n = [Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)], [c0, c1] = col(3.2, R); lock(B, [1.0 * s + n[0] * 0.56, 3.1 + n[1] * 0.52, -0.26 + n[2] * 0.58], n, lay(n, [n[0] * 0.6, -1, n[2] * 0.5 + (R() - 0.5) * 0.3], 0.05), (0.32 + R() * 0.26) * L[(k >> 1) & 3], 0.046, c0, c1, ['chest', 0.5, s > 0 ? 'aL' : 'aR', 0.5], own1()); }
  yield;
  for (let k = 0; k < 300; k++) { const a = -0.35 + (Math.PI + 0.7) * R(), n = norm([Math.cos(a), Math.sin(a), 0.25]), [c0, c1] = col(3, R); lock(B, [n[0] * 0.37, 3.1 + n[1] * 0.34, -1.12 - R() * 0.14], n, lay(n, [n[0], n[1] * 0.2 - 0.5, 0.8], 0.3), (0.2 + R() * 0.2) * L[k & 3], 0.03, c0, c1, H, { side: (R() - 0.5) * 0.08 }); }
  /* over the forehead, down to the brow */
  for (let k = 0; k < 260; k++) { const a = R() * TAU, r = Math.sqrt(R()), n = norm([Math.cos(a) * r * 0.85, 0.75, Math.sin(a) * r * 0.75 - 0.35]), [c0, c1] = col(2.9, R); lock(B, [n[0] * 0.4, 3.12 + n[1] * 0.36, -1.12 + n[2] * 0.42], n, lay(n, [n[0] * 0.5 + (R() - 0.5) * 0.3, 0.15, 1], 0.12), (0.15 + R() * 0.12) * L[k & 3], 0.026, c0, c1, H, { side: (R() - 0.5) * 0.06 }); }
  for (let k = 0; k < 46; k++) { const x = (k / 45 - 0.5) * 0.62, [c0, c1] = col(2.4, R), n = norm([x, 0.5, -1]); lock(B, [x, 3.35 - x * x * 0.3, -1.52 + x * x * 0.7], n, lay(n, [x * 0.6 + (R() - 0.5) * 0.4, -1, -0.3], 0.25), 0.07 + R() * 0.07, 0.017, c0, mix(c0, c1, 0.5), H, { side: (R() - 0.5) * 0.04 }); }
  for (let k = 0; k < 110; k++) { const x = (R() - 0.5) * 0.52, [c0, c1] = col(2.4, R); lock(B, [x, 2.72, -1.2 - R() * 0.36], [0, -1, 0], lay([0, -1, 0], [x * 0.4 + (R() - 0.5) * 0.3, -1, 0.1], 0.6), (0.3 + R() * 0.3) * L[k & 3], 0.026, c0, c1, J, { ice: R() < 0.12 ? 0.08 : 0 }); }
  yield; /* ice in it: blades off the shoulders and down the spine, and a fringe of it at each forearm */
  const spike = (p, d, l, r, w, c = ICE) => { const q = (k) => [p[0] + d[0] * l * k, p[1] + d[1] * l * k, p[2] + d[2] * l * k]; B.tube([{ p: q(0), ru: r, rv: r * 0.7, w, c: shade(c, 0.72) }, { p: q(0.55), ru: r * 0.6, rv: r * 0.42, w, c }, { p: q(1), ru: 0.004, rv: 0.004, w, c: 0xf2fbff }], { ...across(norm(d)), seg: 5 }); };
  for (const s of [1, -1]) { for (let k = 0; k < 9; k++) { const an = R() * 2.6 - 0.4, up = 0.4 + R() * 0.8, n = norm([Math.cos(an) * Math.cos(up) * s, Math.sin(up), Math.sin(an) * Math.cos(up)]); spike([1.0 * s + n[0] * 0.44, 3.1 + n[1] * 0.42, -0.26 + n[2] * 0.44], norm([n[0], n[1] + 0.5, n[2] + 0.3]), 0.3 + R() * 0.42, 0.08 + R() * 0.05, ['chest', 0.5, s > 0 ? 'aL' : 'aR', 0.5]); } for (let k = 0; k < 9; k++) { const y = 0.95 + k * 0.09; spike([(1.3 + R() * 0.2) * s, y, -0.2 - R() * 0.2], [0.05 * s, -1, 0.08], 0.22 + R() * 0.24, 0.035, [s > 0 ? 'eL' : 'eR', 1]); } }
  [[3.9, 0.2, 0.5], [3.62, 0.66, 0.6], [3.2, 0.86, 0.5], [2.75, 0.88, 0.4], [2.3, 0.8, 0.3]].forEach(([y, z, l], i) => spike([i % 2 ? 0.08 : -0.07, y, z], norm([i % 2 ? 0.15 : -0.15, 0.6, 0.7]), l, 0.12, [i > 3 ? 'spine' : 'chest', 1]));
  yield; const geo = B.geometry(), nor = geo.attributes.normal; for (const [at, v] of B.lit) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]); return geo;
}
function build() {
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(keptShape('snowtroll', shape), bodyMaterial()); mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ'; return { root, mesh, bones: skel.bones, list: skel.list, rest: skel.rest };
}

/* ---------------- a drift, and a boulder with its cap ----------------
   One recipe for both, so that they are of a kind at a glance: `rock` 0 is all snow. Flat-faced below, round above */
const kept = new Map();
export function lump(seed, r, rock, squat = 0.72) {
  const g = new THREE.IcosahedronGeometry(1, rock ? 4 : 8).toNonIndexed(), p = g.attributes.position, c = [], A = new THREE.Color(0x4c5058), D = new THREE.Color(0x33363d), S0 = new THREE.Color(0xdde6f0), S1 = new THREE.Color(0xb4c4da), q = new THREE.Color(), v = new V3(), at = (x, y, z) => { const n = vnoise(x * 1.7 + y, z * 1.7 - y * 0.8, seed) - 0.5, m = vnoise(x * 4 + y * 2, z * 4 - y, seed + 7) - 0.5; return 1 + n * (rock ? 0.5 : 0.3) + m * (rock ? 0.12 : 0.05); };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = at(v.x, v.y, v.z), cap = rock ? smooth(0.2, 0.5, v.y + (vnoise(v.x * 3, v.z * 3, seed + 3) - 0.5) * 0.5) * 0.09 : 0; p.setXYZ(i, v.x * (k + cap) * r, v.y * (k + cap) * r * squat, v.z * (k + cap) * r * 0.9); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) / r, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / (3 * r * squat), z = p.getZ(i) / r, up = n.getY(i), sn = rock ? smooth(0.18, 0.5, y + (vnoise(x * 3, z * 3, seed + 3) - 0.5) * 0.5) * sat(up * 2.4 + 0.5) : 1, t = vnoise(x * 5 + y, z * 5, seed + 5); q.copy(A).lerp(D, t).lerp(t > 0.5 ? S0 : S1, sn > 0.5 ? 1 : 0); if (!rock) q.copy(S1).lerp(S0, sat(up * 0.9 + 0.35)); for (let j = 0; j < 3; j++) c.push(q.r, q.g, q.b); }
  /* snow is round: its faces share the light of the ball they came from */
  for (let i = 0; i < p.count; i++) if (!rock || c[i * 3 + 2] > 0.4) { v.set(p.getX(i), p.getY(i) / (squat * squat), p.getZ(i)).normalize(); n.setXYZ(i, n.getX(i) * 0.3 + v.x * 0.7, n.getY(i) * 0.3 + v.y * 0.7, n.getZ(i) * 0.3 + v.z * 0.7); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
let MAT = null; const mat = () => MAT || (MAT = lambert({ vertexColors: true }));
const once = (k, make) => { if (!kept.has(k)) { const g = make(); g.dispose = () => {}; kept.set(k, g); } return kept.get(k); };
/* locks of hair that have come through the snow over it */
function locks() { const B = new Builder([['root', null, 0, 0, 0]]), R = rng('mw:locks'); for (let k = 0; k < 26; k++) { const a = R() * TAU, r = 0.35 + R() * 1.0, n = norm([Math.cos(a) * r * 0.5, 1, Math.sin(a) * r * 0.5]); tuft(B, [Math.cos(a) * r, 1.0 - r * r * 0.34, Math.sin(a) * r * 0.9], n, lay(n, [Math.cos(a), -0.1, 0.6], 0.16), 0.2 + R() * 0.2, 0.035, 0x5a6470, 0x7e8993, ['root', 1]); } const g = B.geometry(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; }

/* ---------------- its own shapes ---------------- */
const key = (t, k) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i], u = smooth(a[0], b[0], t); return typeof a[1] === 'number' ? a[1] + (b[1] - a[1]) * u : a[1].map((v, j) => v + (b[1][j] - v) * u); } return k[k.length - 1][1]; };
const flip = (v) => [-v[0], v[1], v[2]], REST = [1.38, 1.28, -1.0];
const OWN = {
  /* up out of the snow: both arms flung, the head back; then it stands into its place */
  rise(t, D) { const h = key(t, [[0, [0.9, 2.2, -0.9]], [0.3, [1.3, 4.6, -0.4]], [0.75, [1.9, 3.6, -0.6]], [1.3, REST]]); D.L = h; D.R = flip(h); D.lean = key(t, [[0, 0.7], [0.3, -0.35], [0.8, -0.2], [1.3, 0.3]]); D.jaw = key(t, [[0, 0.2], [0.25, 1], [1, 1], [1.3, 0.3]]); D.headP = key(t, [[0, 0], [0.3, 0.4], [1.3, 0]]); },
  /* stuck to the waist: it beats at the snow with both arms, one and then the other */
  stuck(t, D) { const q = Math.sin(t * 7.5), b = Math.sin(t * 7.5 + Math.PI); D.L = [1.35, 2.35 + 0.5 * Math.max(0, q), -1.15 - 0.2 * q]; D.R = [-1.35, 2.35 + 0.5 * Math.max(0, b), -1.15 - 0.2 * b]; D.lean = 0.75 + 0.1 * q; D.twist = 0.22 * q; D.jaw = 0.8; D.headP = 0.15; },
  /* down into it: it turns its shoulders over and digs */
  dive(t, D) { const q = Math.sin(t * 13); D.L = [0.75, 0.5 + 0.4 * q, -1.55]; D.R = [-0.75, 0.5 - 0.4 * q, -1.55]; D.lean = key(t, [[0, 0.3], [0.35, 1.2]]); D.crouch = key(t, [[0, 0.1], [0.4, 0.6]]); D.jaw = 0.4; },
};
class Anim extends TrollAnim { want(s, v) { const D = super.want(s, v), A = s.action; if (A && A.def.snow) { OWN[A.def.snow](A.t, D); D.strike = 'both'; } if (!A && s.mode !== 'stagger' && s.mode !== 'dead') D.jaw = 0.015 + 0.015 * Math.sin(this.t * 1.4); /* its mouth is shut unless it has a use for it */ return D; } }

/* ---------------- the fight ---------------- */
const own = { noHit: true, armor: true, big: true, hit: [99, 99] };
const LIGHT = 0.9;   /* its blows are the cave troll's, by this much quicker to come again (`gapK`) */
const mine = (m, o) => ({ ...m, gapK: LIGHT, ...o });
export const S = {
  sweep: mine(T.sweep), smash: mine(T.smash), stamp: mine(T.stamp), throw: mine(T.throw, { speed: 21 }), grab: mine(T.grab),
  rise: { ...own, name: 'mw_rise', snow: 'rise', dur: 1.35 }, stuck: { ...own, name: 'mw_stuck', snow: 'stuck', dur: DEEP.stuck, armor: false }, dive: { ...own, name: 'mw_dive', snow: 'dive', dur: DEEP.sink },
};
/* up through the snow under you: thrown, and winded. A guard does not help one who stands on it */
const UP = { name: 'mw_up', dmg: 1.25, post: 0, big: true, unblockable: true, parry: false, stop: 0.16 }, WAKE = { ...UP, name: 'mw_wake', dmg: 0.7 }, THROWN = { fling: 7, up: 7.5, lie: 0.7, rise: 1.1 };
class Mind extends TrollMind {
  constructor(e) {
    super(e); this.st = 'drift'; this.t = 0; this.depth = DEEP.down; this.dug = false; this.digT = 0; this.bre = 1 + rng('mw:breath:' + e.id)() * 2; this.sn = 0;
    /* what it throws, and what that breaks into, are ice and packed snow, not the cave troll's rock (which makes its own where there is none) */
    const m = mat(); this.rock = new THREE.Mesh(once('ball', () => lump(91, T.throw.rock, 0, 0.95)), m); this.rock.visible = false; this.rock.castShadow = true; G.scene.add(this.rock);
    for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(once('bit' + i % 3, () => lump(92 + i % 3, T.throw.rock * 0.26, 0, 0.9)), m); q.visible = false; G.scene.add(q); this.shards.push({ m: q, v: new V3(), t: 9 }); }
    this.mound = new THREE.Group(); const snow = new THREE.Mesh(once('drift', () => lump(17, 1.75, 0, 0.62)), m), hair = new THREE.Mesh(once('locks', locks), m); snow.castShadow = snow.receiveShadow = true; this.snow = snow; this.hair = hair; this.mound.add(snow, hair); G.scene.add(this.mound); this.mound.visible = false;
    this.stepX = e.pos.x; this.stepZ = e.pos.z; const on = this.an.onStep; this.an.onStep = (s, p) => { on(s, p); print(p.x, p.z, e.yaw, 1.15, 0.8, p.y); };
    this.under(true);
  }
  under(on) { const e = this.e; e.hid = on ? () => true : null; e.iframe = on && this.st !== 'drift'; e.shove = on ? () => {} : null; }
  to(s) { this.st = s; this.t = 0; this.done = false; }
  spray(n, r, up = 3.5) { const p = this.e.pos; if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = Math.sqrt(Math.random()) * r; G.fx.soft.emit(p.x + Math.cos(a) * k, p.y + 0.15, p.z + Math.sin(a) * k, Math.cos(a) * (0.6 + Math.random() * 1.6), Math.random() * up, Math.sin(a) * (0.6 + Math.random() * 1.6), 0.8 + Math.random() * 0.7, 0.1 + Math.random() * 0.16, 0.86, 0.91, 0.98, 0.75, 7, 1.0, 0.8); } }
  /* what the drift looks like: `k` how much of it there is, `run` how long drawn out */
  heap(k, run = 0, jolt = 0) { const e = this.e, g = this.mound, z = Zones[e.zone]; g.visible = k > 0.02 && e.zone === G.zone && !e.gone && e.dist(G.player) < 130; if (!g.visible) return; const y = z.ground ? z.ground(e.pos.x, e.pos.z) : e.pos.y, sw = this.st === 'drift' ? 0.03 * Math.sin(this.t * 1.55) : 0; g.position.set(e.pos.x, y - 0.12, e.pos.z); g.rotation.set(jolt * (Math.random() - 0.5) * 0.12, e.yaw, jolt * (Math.random() - 0.5) * 0.12); this.snow.scale.set((1 - run * 0.34) * (0.4 + 0.6 * k), k * (1 - run * 0.5) * (1 + sw + jolt * 0.2), (1 + run * 0.45) * (0.4 + 0.6 * k)); this.hair.visible = this.st === 'drift'; this.hair.scale.copy(this.snow.scale); }
  update(dt, tg) {
    const e = this.e; this.t += dt; this.digT -= dt; e.sunk = this.depth;
    if (e.dead) { this.depth = damp(this.depth, 0, 2.5, dt); this.heap(0); this.under(false); this.letGo(); this.fly(dt); this.wave(dt); return; }
    const f = this[this.st]; f.call(this, dt, tg, tg ? e.dist(tg) : 1e9);
    this.fly(dt); this.wave(dt);
  }
  /* ---- asleep */
  drift(dt, tg, d) {
    const e = this.e; this.depth = DEEP.down; this.heap(1); this.bre -= dt; this.sn -= dt;
    if (this.bre <= 0) { this.bre = 4.05; if (G.fx && !G.noDraw && d < 90) { const x = e.pos.x + e.fx * 1.35, z = e.pos.z + e.fz * 1.35, y = e.pos.y + 0.75; for (let i = 0; i < 14; i++) G.fx.soft.emit(x, y, z, e.fx * (0.25 + i * 0.05) + (Math.random() - 0.5) * 0.12, 0.75 - i * 0.03, e.fz * (0.25 + i * 0.05) + (Math.random() - 0.5) * 0.12, 1.9 + Math.random() * 1.3, 0.13 + i * 0.022, 0.93, 0.96, 1, 0.55, -0.1, 1.1, 0.9); } }
    if (this.sn <= 0) { this.sn = 4.05; if (d < DEEP.hear) say('mw_snore', e.pos, 0.9); }
    if (!tg || tg.dead) return; const still = tg.sneak || Math.hypot(tg.vel.x, tg.vel.z) < 0.3, near = tg.sneak ? DEEP.creep : still ? DEEP.wake * 0.7 : tg.sprinting ? DEEP.wake * 1.35 : DEEP.wake;
    if (d < near) this.wake();
  }
  wake() { if (this.st !== 'drift') return; this.to('stir'); say('mw_heave', this.e.pos, 1); this.shake(0.2, 20); }
  /* ---- waking: the snow lifts, and slides */
  stir(dt, tg, d) {
    const e = this.e, k = sat(this.t / DEEP.rise); this.heap(1 + 0.25 * k, 0, k); if (Math.random() < dt * 20) this.spray(3, 1.6, 1.6); if (tg) e.yaw = dampAngle(e.yaw, e.yawTo(tg), 2, dt);
    if (!this.heard && this.t > DEEP.rise * 0.55) { this.heard = true; say('mw_heave', e.pos, 1); this.shake(0.25, 20); }
    if (this.t >= DEEP.rise) { this.heard = false; this.erupt(WAKE, DEEP.burst, false); e.aggro(true); }
  }
  erupt(def, r, stick) {
    const e = this.e; this.under(false); this.heap(0); say('mw_burst', e.pos, 1); say('boss_roar', e.pos, 0.9); this.shake(0.8, 34); this.spray(60, r, 7); G.fx?.ring(e.pos.x, e.pos.y, e.pos.z, r, 0xdfe9f4, 0.5);
    const a = e.startMove(S.rise); a.rate = 1; const n = clearBlow(e, a, e.pos.x, e.pos.z, r, def, THROWN); this.depth = stick && !n ? DEEP.waist + 0.8 : 1.6; this.missed = stick && !n; this.to(this.missed ? 'stuck' : 'up'); if (this.missed) { const b = e.startMove(S.stuck); b.rate = 1; e.armor = 0; e.post = Math.max(e.post, e.postMax * 0.35); e.openT = G.t; }
    e.cool = 1.2;
  }
  /* ---- caught in its own hole: the opening */
  stuck(dt) { const e = this.e; this.depth = damp(this.depth, DEEP.waist, 9, dt); e.vel.x = e.vel.z = 0; if (Math.random() < dt * 12) this.spray(2, 1.2, 2); if (this.t >= DEEP.stuck) { e.act = null; e.armor = e.k.armor; const a = e.startMove(S.rise); a.rate = 1.1; say('mw_heave', e.pos, 0.8); this.to('up'); e.cool = 1; } }
  /* ---- up, and as the cave troll is: `TrollMind.update` without its slab of stone */
  up(dt, tg) {
    const e = this.e, a = e.act, df = a && a.def, d = tg ? e.dist(tg) : 1e9, fight = e.ai === 'fight' && !!tg; this.depth = damp(this.depth, 0, 6, dt); this.heap(0); e.turn = a && (df.troll === 'slam' || (df.troll === 'smash' && a.t > df.hit[0] - 0.6)) ? 0 : e.k.turn; this.carry(dt);
    /* gone from you, it goes under where it stands and is a drift again where it sleeps: on foot a boulder could keep it from there for good */
    if ((e.ai === 'idle' || e.ai === 'return') && !a && this.t > 1.5) { e.release(); const b = e.startMove(S.dive); b.rate = 0.8; this.to('home'); say('mw_dig', e.pos, 1); return; }
    if (fight) { this.farT = d >= DEEP.far ? this.farT + dt : Math.max(0, this.farT - dt); this.grabT -= dt; if (d - tg.radius < 2.7) { if (e.mode === 'move' && (!a || (df.hit && a.t < df.hit[0]))) this.near += dt; } else this.near = Math.max(0, this.near - dt); } else this.farT = this.near = 0;
    if (a && df.troll) { if (a.side === undefined) this.begin(a, df); this[df.troll](a, df, tg, dt); }
    if (!e.act && e.mode === 'move' && fight && e.cool <= 0.4) {
      const off = Math.abs(angDelta(e.yaw, e.yawTo(tg)));
      if ((!this.dug && e.hp < e.hpMax * 0.55) || (this.digT <= 0 && (this.dug || this.farT > 5) && (this.farT > 2.2 || (this.dug && e.hp < e.hpMax * 0.55)))) { if (!(tg.down && tg.down.by)) { this.dug = true; this.digT = DEEP.again; e.release(); e.vel.set(0, 0, 0); const b = e.startMove(S.dive); b.rate = 1; say('mw_dig', e.pos, 1); say('boss_roar', e.pos, 0.6); this.to('dive'); return; } }
      if (this.near >= 2.8 && this.grabT <= 0 && off < 1.1 && e.token()) { e.begin(S.grab, tg, d); this.near = 0; this.grabT = 20; }
      else if (e.cool <= 0 && off > 1.7 && d < 6.5 && e.token()) e.begin(S.stamp, tg, d);
    }
  }
  pick(d, tg) {
    if (this.st !== 'up') return null; const e = this.e, reach = d - tg.radius, R = rng('snowtroll:' + e.id + ':' + e.swingN + ':' + Math.floor(G.t / 1.5)), c = [];
    if (d >= 9) return this.farT >= 0.9 && Zones[e.zone].sight(e.pos.x, e.pos.y + 3, e.pos.z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z) ? S.throw : null;
    if (reach <= S.sweep.reach - 0.3) c.push(S.sweep, S.sweep); if (reach <= S.smash.range) c.push(S.smash, S.smash); if (d >= 3 && (d <= 5.5 || R.chance(0.5))) c.push(S.stamp);
    const o = c.filter((m) => m !== e.last); return o.length ? R.pick(o) : c[0] || null;
  }
  /* ---- going in: it can be struck until it is gone */
  dive(dt, tg) { const e = this.e, k = sat(this.t / DEEP.sink); this.depth = DEEP.down * k * k; e.vel.x = e.vel.z = 0; if (Math.random() < dt * 40) this.spray(4, 1.8, 4); this.heap(smooth(0.5, 1, k), 0, 0.4); if (k >= 1) { e.act = null; this.to('run'); this.under(true); this.head = tg ? e.yawTo(tg) : e.yaw; this.trail = 0; } }
  home(dt) { const e = this.e, k = sat(this.t / (DEEP.sink * 1.4)); this.depth = DEEP.down * k * k; e.vel.x = e.vel.z = 0; if (Math.random() < dt * 20) this.spray(3, 1.6, 2.5); this.heap(k); if (k >= 1) { e.act = null; e.pos.set(e.home.x, e.pos.y, e.home.z); if (Zones[e.zone].ground) e.pos.y = Zones[e.zone].ground(e.home.x, e.home.z); this.to('drift'); this.under(true); this.dug = false; this.digT = 0; e.hp = e.hpMax; } }
  /* ---- under it, a ridge that comes on: its line is turned slowly, so one who runs across it is lost */
  run(dt, tg, d) {
    const e = this.e; this.depth = DEEP.down; this.head = tg ? dampAngle(this.head, e.yawTo(tg), DEEP.turn, dt) : this.head; e.yaw = this.head; const far = e.distHome() > e.leash, sp = DEEP.run * sat(this.t / 0.5);
    e.vel.x = -Math.sin(this.head) * sp; e.vel.z = -Math.cos(this.head) * sp; this.heap(0.62, 1, 0.5); this.trail -= dt; if (this.trail <= 0) { this.trail = 0.55; say('mw_dig', e.pos, 1); this.shake(0.15, 16); } if (Math.random() < dt * 30) this.spray(3, 0.9, 2.2);
    if (Math.hypot(e.pos.x - this.stepX, e.pos.z - this.stepZ) > 0.9) { this.stepX = e.pos.x; this.stepZ = e.pos.z; print(e.pos.x, e.pos.z, e.yaw, 1.9, 1.5); }
    if (d < 1.5 || this.t > DEEP.most || far || !tg || (d < 3 && Math.abs(angDelta(this.head, e.yawTo(tg))) > 1.2)) { this.to('lift'); say('mw_heave', e.pos, 1); }
  }
  lift(dt) { const e = this.e; e.vel.x = e.vel.z = 0; const k = this.t / DEEP.lift; this.heap(0.62 + 0.6 * k, 1 - k, 1); if (Math.random() < dt * 40) this.spray(4, 1.9, 2.5); this.shake(0.12, 14); if (this.t >= DEEP.lift) this.erupt(UP, DEEP.reach, true); }
  reset() { super.reset(); if (!this.mound) return; this.to('drift'); this.depth = DEEP.down; this.dug = false; this.digT = 0; this.e.armor = this.e.k.armor; this.e.moves = this.e.k.moves; this.under(true); }
  /* (a stone's own shape is shared by all of them; only what hangs in the scene is this one's) */
  dispose() { this.letGo(); for (const w of this.rings) { w.m.parent?.remove(w.m); w.m.material.dispose(); } this.rings.length = 0; for (const m of [this.rock, this.mound, ...this.shards.map((q) => q.m)]) m && m.parent?.remove(m); }
}
/* asleep, going under, or coming at you: none of what a foe does by itself (actors/foes.js). The body's own physics still carries it */
function think(e, dt, tg) {
  const m = e.mind, s = m.st; if (s === 'up') { if (e.ai === 'fight' && tg && e.act && e.act.def.snow) { e.vel.x = e.vel.z = 0; e.yaw = dampAngle(e.yaw, e.yawTo(tg), 2, dt); if (!e.runMove(dt)) e.mode = 'move'; return true; } return false; }
  if (e.act) { e.act.t += dt * e.act.rate; e.act.swing = false; } if (s === 'stuck') e.mode = 'move'; if (s === 'drift') { e.vel.x = e.vel.z = 0; e.ai = 'idle'; } return true;
}
function attach(f, T0) {
  f.rig = build(); f.anim = new Anim(f.rig, T0); f.mind = new Mind(f); f.through = 0.5; f.heavies = false; f.noGrave = true;
  const pose = f.pose.bind(f), hurt = f.onHurt.bind(f), die = f.onDie.bind(f), stag = f.onStagger.bind(f);
  /* how deep it stands is drawn, never where it is: its feet are on the land and the rest of it is under that */
  f.pose = (dt, tg) => { const was = f.sink; f.sink = was + f.mind.depth; pose(dt, tg); f.sink = was; if (f.mind.depth > DEEP.down - 0.3) f.rig.root.visible = false; };
  f.onHurt = (from, def, kx, kz) => { hurt(from, def, kx, kz); const m = f.mind; if (m.st === 'drift') { f.ai = 'idle'; f.mode = 'move'; m.wake(); m.t = DEEP.rise * 0.35; } else if (m.st !== 'up') f.mode = 'move'; };
  f.onStagger = (dur) => { const m = f.mind; if (m.st === 'stuck') { f.post = 0; return; } if (m.st !== 'up') { f.post = 0; return; } stag(dur); };
  /* a boulder between you does not send it home, as it does others (BALK, actors/foes.js): it has a way under */
  f.drawOff = () => { f.unbalk(); const m = f.mind; if (m.st === 'up') { m.dug = true; m.digT = 0; m.farT = 9; } };
  f.onDie = (from, kx, kz) => { f.mind.under(false); die(from, kx, kz); };
}
const KIND = { ...TROLL, hp: 610, power: 30, armor: 0.18, posture: 420, run: 4.4, fight: 2.4, turn: 2.8, sight: 24, leash: 27, gap: [0.9, 1.5], moves: [S.sweep, S.smash, S.stamp, S.throw, S.grab], idle: 'stand', voice: '', gold: [0, 0], loot: [], unique: true, boss: false, think, attach, name: 'Snow Troll' };
export const troll = (id, [x, z, yaw]) => ({ kind: 'snowtroll', id: 'mark:wild:troll:' + id, x, z, yaw, zone: 'mark', own: KIND, alone: true, grade: 5, asIs: true });
/* the body alone, for one of its kind that does not sleep under the snow (mark-stones-gorge.js; Session 4100) */
export { build as snowBody, Anim as SnowAnim };
