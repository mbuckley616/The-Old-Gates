/* global THREE */
/* Ironhaven's streets made busy (Session 3768): those who are added to the ninety-nine of `ironhaven-folk-plan.js`, who keep their
   places and hours. Nobody here is written out by hand. `fill(T)` is handed the crowd as it is being made, when the doors are known and
   the city is solid, and answers with places and people of the same shape as the plan's:
     THE PLACES are looked for: a line of them along each street, a shop window, a step to sit on, the ground beside a doorstep. One is
     kept only where a body stands clear on level ground, a metre and more from every other.
     THE PEOPLE are made by trade, each from a home of the right part of the city, out of one stream of rolls: when they set out, where
     they go one place after another, and how long they stay. A place is written down as taken for those hours, so no two share it.
   Two things more than the plan's own people have: `wet` (what rain does to them: 'in', they stay at home; 'out', they are seen only
   then, under what shelter there is) and `file` (they walk behind another, so many places back). ironhaven-folk-city.js keeps both.
   Everybody goes after the plan's, and each trade after the one before: whoever is added goes at the foot */
import { rng } from '../core/util.js';
import { G } from '../game/ctx.js';
import { LOOKS, MORE } from './ironhaven-folk-body.js';
import { bare, onKnees } from '../actors/emptyhand.js';
import { POSE, CARRY, BUSY, PROPS } from './ironhaven-folk-crowd.js';

/* ---------------- what they wear ----------------
   The capital's better cloth among the working town's wool: deep blue, bottle green, plum, ochre. The Crown's crimson is on nobody */
const W = (o) => ({ woman: true, dress: true, skirt: 'long', hairStyle: 'bun', bulk: 0.95, shoulders: 0.9, h: 0.955, ...o }), M = (o) => ({ skirt: 'tunic', hairStyle: 'short', ...o }), BRASS = 0x8a7446;
Object.assign(LOOKS, {
  lady2: W({ tunic: 0x34455e, wear: { shawl: 0x8a7a62 }, trim: BRASS }), lady3: W({ tunic: 0x503c46, wear: { hood: 0x4a3040 }, trim: BRASS, hairStyle: 'long' }), lady4: W({ tunic: 0x80663c, wear: { shawl: 0x5c4a38 }, hairStyle: 'tail' }), lady5: W({ tunic: 0x3a5644, wear: { felt: 0x2e2b28 }, trim: BRASS, hairStyle: 'long' }),
  gent2: M({ robe: true, tunic: 0x35435a, wear: { felt: 0x2b2826 }, trim: BRASS, beard: true }), gent3: M({ tunic: 0x503c46, wear: { felt: 0x3e342a }, trim: BRASS }), gent4: M({ tunic: 0x3a5644, wear: { cap: 0x2e3a30 }, trim: BRASS, beard: true }), gent5: M({ robe: true, tunic: 0x54402c, wear: { shawl: 0x2f2a28, cap: 0x2b2826 }, trim: BRASS, grey: true, beard: true, full: true, bulk: 1.16 }),
  clerk3: M({ robe: true, tunic: 0x474f58, wear: { cap: 0x2e3338, satchel: 0x3a2a1a } }), clerk4: W({ tunic: 0x4a4f4a, wear: { satchel: 0x4a3222 }, hairStyle: 'tail' }),
  young: M({ tunic: 0x3d5468 }), young2: M({ tunic: 0x864f33, wear: { cap: 0x47505a } }), young3: M({ tunic: 0x5e6048, wear: { scarf: 0x80663c }, beard: true }), maid: W({ tunic: 0x5a6a74, wear: { kerchief: 0xb9ae96, bib: 0xc4b99f } }), lass: W({ tunic: 0x4e6a58, hairStyle: 'tail' }), lass2: W({ tunic: 0x876440, wear: { shawl: 0x6b5a44 }, hairStyle: 'long' }), lass3: W({ tunic: 0x6a4a5a, hairStyle: 'bun', wear: { bib: 0x9a8f7a } }),
  prentice: M({ tunic: 0x70654f, child: 12, kid: 1, wear: { cap: 0x3a3630, bib: 0x4a3a28 } }), prentice2: M({ tunic: 0x47505a, child: 11, kid: 2, wear: { bib: 0x5c4a34 } }), boy3: M({ tunic: 0x7a4630, child: 8, kid: 2 }), girl3: W({ tunic: 0x80663c, child: 8, kid: 1, hairStyle: 'tail' }), nurse: W({ tunic: 0x5c6468, wear: { coif: 0xc6bca4, bib: 0xc4b99f } }),
  recruit: M({ tunic: 0x8c826e, wear: { cap: 0x47505a, scarf: 0x47505a } }), recruit2: M({ tunic: 0x8c826e, wear: { scarf: 0x47505a }, bulk: 0.94 }), drill: M({ tunic: 0x47505a, wear: { felt: 0x2e2b28, scarf: 0x8c826e }, beard: true, grey: true, bulk: 1.14 }),
  huckster: W({ tunic: 0x7a5a34, wear: { straw: 0xa88f58, bib: 0xa89c84 }, bulk: 1.06 }), huckster2: W({ tunic: 0x4d5a4a, wear: { kerchief: 0x80663c, shawl: 0x5c554a } }), lighter: M({ tunic: 0x3e4246, wear: { cap: 0x57504a, satchel: 0x3a2a1a } }), carter: M({ tunic: 0x6b5a44, wear: { felt: 0x4a4036 }, beard: true, bulk: 1.1 }),
});

/* ---------------- what they carry and hold ---------------- */
Object.assign(MORE, {
  /* two wheels' worth of nothing: one wheel before, two shafts, and sacks */
  barrow: (B, w, bar, drum) => {
    const oak = 0x6b5136, dk = 0x4a3826; for (const s of [-1, 1]) { bar([0.25 * s, 0.74, -0.2], [0.2 * s, 0.42, -1.45], 0.026, oak); bar([0.22 * s, 0.5, -0.72], [0.24 * s, 0.03, -0.68], 0.022, dk); }
    B.box([0, 0.56, -0.92], [0.27, 0.02, 0.36], oak, w); for (const s of [-1, 1]) B.box([0.28 * s, 0.67, -0.92], [0.016, 0.12, 0.36], dk, w); B.box([0, 0.67, -1.28], [0.28, 0.13, 0.016], dk, w);
    const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (t) => [0, 0.23 + Math.sin(t) * 0.2, -1.5 + Math.cos(t) * 0.2]; bar(p(a), p(b), 0.027, dk, 5); if (i % 3 === 0) bar([0, 0.23, -1.5], p(a), 0.013, oak, 4); }
    B.ellipsoid([0.02, 0.75, -0.8], [0.2, 0.15, 0.17], 0x9a8a68, w, { ws: 8, hs: 6 }); B.ellipsoid([-0.03, 0.76, -1.07], [0.21, 0.15, 0.17], 0x857658, w, { ws: 8, hs: 6 }); void drum;
  },
  crate: (B, w) => { B.box([0, 0, 0], [0.25, 0.17, 0.17], 0x7a6242, w); for (const s of [-0.19, 0.19]) B.box([s, 0, 0], [0.022, 0.176, 0.176], 0x553f28, w); B.box([0, 0.172, 0], [0.2, 0.008, 0.13], 0x8a7a50, w); },
  bundle: (B, w, bar) => { B.ellipsoid([0, 0, 0], [0.11, 0.11, 0.24], 0x8a7a62, w, { ws: 8, hs: 6 }); for (const z of [-0.1, 0.1]) B.tube([{ p: [0, 0, z - 0.012], ru: 0.106, rv: 0.106, w, c: 0x4a3826 }, { p: [0, 0, z + 0.012], ru: 0.106, rv: 0.106, w, c: 0x4a3826 }], { seg: 9, cap: false }); void bar; },
  papers: (B, w) => { B.box([0, 0, 0], [0.09, 0.125, 0.012], 0xcfc4a4, w); B.box([0.012, 0.01, 0.014], [0.085, 0.118, 0.004], 0xded5ba, w); B.box([0, -0.02, 0.02], [0.095, 0.012, 0.004], 0x7a4630, w); },
  tray: (B, w, bar) => { B.box([0, 0, 0], [0.3, 0.012, 0.18], 0x6e5436, w); for (const s of [-1, 1]) { B.box([0.3 * s, 0.03, 0], [0.012, 0.035, 0.18], 0x5a4228, w); B.box([0, 0.03, 0.17 * s], [0.3, 0.035, 0.012], 0x5a4228, w); bar([0.28 * s, 0.05, 0.12], [0.12 * s, 0.46, 0.19], 0.009, 0x3a2a1a, 4); } for (let i = 0; i < 8; i++) B.ellipsoid([-0.21 + (i % 4) * 0.14, 0.05, -0.07 + Math.floor(i / 4) * 0.14], [0.058, 0.04, 0.052], [0xa87a42, 0xb98a4e, 0x9a6a38][i % 3], w, { ws: 6, hs: 4 }); },
  pole: (B, w, bar) => { bar([0, -0.5, 0], [0, 1.55, 0], 0.014, 0x5c4630); bar([0, 1.55, 0], [0, 1.68, 0], 0.02, 0x26241f); B.ellipsoid([0, 1.71, 0], [0.02, 0.035, 0.02], 0xffb050, w, { ws: 5, hs: 4 }); },
  staff: (B, w, bar) => { bar([0, -0.62, 0], [0, 1.15, 0], 0.016, 0x7a5f3e); },
  pail: (B, w, bar, drum) => { drum(0, -0.14, 0.13, 0, 0.105, 0.135, 0x75593a, 9, 'start'); drum(0, -0.06, -0.03, 0, 0.122, 0.125, 0x3a3834, 9, false); for (const s of [-1, 1]) bar([0.13 * s, 0.11, 0], [0, 0.3, 0], 0.009, 0x8a7a5a, 4); },
  loaf: (B, w) => { B.ellipsoid([0, 0, 0], [0.075, 0.04, 0.045], 0xa87a42, w, { ws: 7, hs: 5 }); },
});
Object.assign(CARRY, {
  barrow: { at: [0, 0, 0], set: [0, 0, 0], hand(P) { P.rw = P.lw = 1; P.rh.set(0.25, 0.78, -0.24); P.lh.set(-0.25, 0.78, -0.24); P.rd.set(0, 0, -1); P.lean += 0.12; } },
  crate: { at: [0, 1.12, -0.38], set: [0.62, 0.175, -0.1], hand(P) { P.rw = P.lw = 1; P.rh.set(0.25, 1.02, -0.36); P.lh.set(-0.25, 1.02, -0.36); P.rd.set(0, 0.2, -1); P.lean -= 0.05; } },
  bundle: { at: [0.27, 1.13, -0.03], set: [0.5, 0.11, -0.1], hand(P) { P.rw = 1; P.rh.set(0.26, 1.0, -0.2); P.rd.set(-0.1, 0.2, -1); } },
  papers: { at: [-0.13, 1.16, -0.23], rot: [-0.35, 0.25, 0], hand(P) { P.lw = 1; P.lh.set(-0.17, 1.07, -0.22); P.rd.set(0, 0, -1); } },
  tray: { at: [0, 1.02, -0.36], hand(P) { P.rw = P.lw = 1; P.rh.set(0.29, 1.01, -0.32); P.lh.set(-0.29, 1.01, -0.32); P.rd.set(0, 0, -1); } },
  pole: { at: [0.27, 1.02, -0.18], rot: [-0.22, 0, -0.08], hand(P) { P.rw = 1; P.rh.set(0.28, 1.05, -0.2); P.rd.set(0, 0.1, -1); } },
  pail: { at: [0.34, 0.5, -0.05], set: [0.55, 0.14, -0.1], hand(P) { P.rw = 1; P.rh.set(0.34, 0.79, -0.05); P.rd.set(0, 0, -1); P.lean += 0.03; } },
  staff: { at: [0.17, 1.3, 0.02], rot: [0.62, 0, 0], hand(P) { P.rw = 1; P.rh.set(0.17, 1.13, -0.22); P.rd.set(0, 0.4, -1); } },
});
const once = (t, per, a, b, d, e) => { const u = (t / per) % 1, s = (x, y) => { const k = Math.max(0, Math.min(1, (u - x) / (y - x))); return k * k * (3 - 2 * k); }; return s(a, b) * (1 - s(d, e)); };
Object.assign(POSE, {
  /* bread, held at the chest and taken to the mouth now and then */
  eat(P, t, c) { const k = once(t + c.i * 1.7, 6.4, 0.3, 0.42, 0.55, 0.7); P.rw = P.lw = 1; P.rh.set(0.12 - 0.06 * k, 1.2 + 0.31 * k, -0.27 + 0.06 * k); P.lh.set(-0.13, 1.13, -0.27); P.rd.set(-0.6, 0.7, -0.2); P.lean = 0.08; P.head = -0.14 + 0.1 * k + Math.sin(t * 0.3 + c.i) * 0.03; },
  rest(P, t, c) { onKnees(P); P.head = -0.03 + Math.sin(t * 0.31 + c.i) * 0.06; },
  romp(P, t, c) { const k = Math.abs(Math.sin(t * 4 + c.i)); P.rw = P.lw = 1; P.rh.set(0.3, 1.25 + 0.4 * k, -0.12); P.lh.set(-0.3, 1.25 + 0.4 * k, -0.12); P.rd.set(0, 1, 0); bare(P, [-0.3, 0, -1], [0.3, 0, -1], 0.18); P.crouch = 0.12 * (1 - k); },
  /* the pole put up to the lamp */
  light(P, t) { P.rw = P.lw = 1; const k = Math.sin(t * 1.1) * 0.03; P.rh.set(0.1, 1.5 + k, -0.34); P.lh.set(-0.02, 1.12 + k, -0.26); P.rd.set(0, 1, -0.3); P.head = 0.3; P.lean = -0.04; },
  /* wares held out, one hand over them */
  cry(P, t, c) { const k = once(t + c.i, 4.5, 0.2, 0.35, 0.6, 0.8); P.twist = Math.sin(t * 0.5 + c.i) * 0.2; P.head = 0.06 * k; },
  /* a rope drawn up out of a well, one hand over the other */
  draw(P, t, c) { const u = t * 2.1 + c.i, a = Math.sin(u), b = -a; P.rw = P.lw = 1; P.rh.set(0.05, 1.22 + 0.17 * a, -0.42 - 0.05 * Math.cos(u)); P.lh.set(-0.05, 1.22 + 0.17 * b, -0.42 + 0.05 * Math.cos(u)); P.rd.set(0, 0.6, -0.8); P.lean = 0.14 - 0.05 * Math.abs(a); P.head = -0.22; },
  /* in the rain: the cloth drawn close at the throat, the head down */
  wet(P) { P.lw = 1; P.lh.set(0.02, 1.36, -0.17); P.lean += 0.1; P.head = -0.2; },
  /* and under a roof, looking up at it */
  shelter(P, t, c) { POSE.arms(P); P.head = 0.16 * once(t + c.i * 3, 9, 0.1, 0.2, 0.5, 0.6); },
});
for (const k of ['eat', 'rest', 'romp', 'draw']) BUSY.add(k); PROPS.eat = 'loaf';

/* ---------------- where they go ---------------- */
const S = Math.PI, FOLK = 125;   /* metres walked in an hour of the day */
const LAMPS = (z) => Math.abs(((z + 104) % 8 + 12) % 8 - 4) > 2.9;   /* the King's Way's lamps stand every eight metres from z = -104, at x = 5.5 either side */

export function* fill(T) {   /* (in steps, for a crowd made before anybody is there; Session 3886) */
  const zone = T.zone, D = T.doors, old = T.plan.PLACES, R = rng('iron:more'), P = {}, people = [], all = [], grid = new Map();
  const cell = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4), note = (x, z) => { const k = cell(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z]); };
  for (const k in old) if (!old[k].hide) note(old[k].x, old[k].z);
  const lone = (x, z, r) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of grid.get(cell(x + a * 4, z + b * 4)) || []) if (Math.hypot(q[0] - x, q[1] - z) < r) return false; return true; };
  const under = (x, z) => T.lend(x, z, () => T.stand(x, z, null)), open = (x, z, y, r = 0.36) => zone.clearAt(x, z, y, 0.3, null, r);
  const level = (x, z, y) => T.lend(x, z, () => { for (let a = 0; a < 6; a++) if (Math.abs(zone.groundAt(x + Math.cos(a * 1.047) * 0.3, z + Math.sin(a * 1.047) * 0.3, y + 0.2) - y) > 0.12) return false; return true; });
  /* whether one can go straight to it from the nearest way, as they will */
  const reach = (x, z) => { let bx = 0, bz = 0, bd = 1e9; for (const [, pts] of T.plan.WAYS) for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; bx = px; bz = pz; } } const n = Math.ceil(bd / 0.5); if (bd > 14) return false; for (let i = 0; i < n; i++) { const px = x + (bx - x) * i / n, pz = z + (bz - z) * i / n; if (!open(px, pz, under(px, pz), 0.28)) return false; } return true; };
  /* one place, or a pair of them: put down if there is room, and its names are answered */
  const put = (id, x, z, o, r = 1.05) => { const y = under(x, z); if (!lone(x, z, r) || !open(x, z, y) || (!o.seated && (!level(x, z, y) || !reach(x, z)))) return null; const q = { x, z, ...o }; if (o.how) q.y = y; P[id] = q; note(x, z); all.push(id); return id; };
  const pair = (id, x, z, a, o = {}) => { const ax = x + Math.cos(a) * 0.62, az = z + Math.sin(a) * 0.62, bx = x - Math.cos(a) * 0.62, bz = z - Math.sin(a) * 0.62; for (const [u, v] of [[ax, az], [bx, bz]]) { const y = under(u, v); if (!lone(u, v, 1.3) || !open(u, v, y) || !level(u, v, y) || !reach(u, v)) return null; } P[id + 'a'] = { x: ax, z: az, to: [bx, bz], ...o }; P[id + 'b'] = { x: bx, z: bz, to: [ax, az], ...o }; note(ax, az); note(bx, bz); all.push(id + 'a', id + 'b'); return id; };
  const A = {}, add = (k, id) => { if (id) (A[k] || (A[k] = [])).push(id); };

  /* the King's Way: a shop window every five metres up both its sides, and between them two and two in talk on the flags */
  yield; for (let z = -108, i = 0; z > -298; z -= 2.6, i++) for (const s of [-1, 1]) { yield;
    if (!LAMPS(z)) continue; const at = z < -235 ? 'high' : z < -165 ? 'mid' : 'low';
    if ((i + (s > 0 ? 1 : 0)) % 3 === 1) add('talk-' + at, pair(`cw${s}${i}`, 6.1 * s, z, Math.PI / 2 + 0.2)); else add('win-' + at, put(`cv${s}${i}`, 5.9 * s, z, { to: [9 * s, z] }, 1.5));
  }
  /* the square: before the statue, two and two about it, and the south steps and the statue's own to sit on */
  yield; for (const [x, z] of [[-9, -347], [9.5, -346.5], [-17, -349], [18, -349], [-13, -341], [12.5, -350.5], [-22, -357], [22, -357], [0.8, -346.5]]) add('gaze', put('cg' + x, x, z, { to: [0, -361] }, 1.7));
  yield; for (const [x, z, a] of [[-24, -330, 0.4], [25, -333, 1.2], [-30, -345, 2], [30, -350, 0.2], [-12, -324, 1], [13, -322, 2.4], [-33, -320, 0.7], [-26, -366, 0], [27, -367, 1.4]]) add('talk-sq', pair('cs' + x, x, z, a));
  yield; for (let x = 10; x < 37; x += 1.05, yield) for (const s of [-1, 1]) if (Math.floor(x / 1.05) % 4) add('steps', put('ce' + Math.round(x * s * 10), x * s, -311.2, { yaw: S, seat: 0, how: 'step', seated: true, via: [[x * s, -308.6]] }, 0.8));
  yield; for (let x = -5.5; x < 6; x += 1.1) if (Math.abs(x) > 1.2) add('steps', put('cf' + Math.round(x * 10), x, -355.62, { yaw: S, seat: 0, how: 'step', seated: true, via: [[x, -352.6]] }, 0.8));
  /* inside the gate, where one stops and looks up the street, and before the inn */
  yield; for (const [x, z] of [[-13, -100], [13.5, -99.4], [-20, -102], [20.5, -102.2]]) add('gate', put('ca' + x, x, z, { to: [0, -140] }, 1.6));
  yield; for (const [x, z, a] of [[58, -94.8, 0.3], [70, -95, 1.9], [48.6, -95.4, 1], [76.6, -96.6, 0.2]]) add('talk-inn', pair('ci' + x, x, z, a));
  /* the market: before the stalls' counters, and two and two in the open of it */
  A.buy = Object.keys(old).filter((k) => /^buy\d/.test(k)); for (let x = -106, i = 0; x < -43; x += 6.3, i++) for (const z of [-111.6, -118.9, -127.6, -137.4]) add('talk-mk', pair(`ck${i}${-z}`, x + (z % 3), z, 0.4 + i));
  /* the quays: along the water, and two and two by the wall */
  yield; for (let x = -150; x < 156; x += 7) { if (x < 104 && Math.abs(x - 87) > 5) add('water', put('cq' + x, x, -59.4, { yaw: S }, 2)); /* (the mole and its landing lie beyond, and the timber at 87) */ if (Math.abs(x) > 14 && !(x % 2)) add('talk-quay', pair('cr' + x, x + 3, -73.5, 0.6)); }
  /* every other street of the city: a talk at one side and the other, and somebody who has stopped */
  const lines = { low: ['under-w', 'under-e', 'main-w', 'main-e', 'north-w', 'north-e', 'mid-e', 'back-w', 'back-e'], ham: ['smiths', 'hammer-s', 'chain', 'hammer-n'], gar: ['avenue', 'g-cross', 'row1', 'row2', 'row3', 'g-lane', 'g-back'], cls: ['close-1', 'close-2', 'square-w', 'square-e', 'cross'] };
  yield; for (const k in lines) for (const n of lines[k]) { yield;
    const [, pts, wide] = T.plan.WAYS.find((w) => w[0] === n); let left = 6, i = 0;
    for (let j = 0; j < pts.length - 1; j++) { const [ax, az] = pts[j], [bx, bz] = pts[j + 1], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; let m = left; for (; m < l; m += 9.5, i++) { const s = i % 2 ? 1 : -1, o = (wide / 2 + 0.55) * s, x = ax + ux * m - uz * o, z = az + uz * m + ux * o; if (Math.abs(x) > 172 || (n === 'hammer-n' && z < -404)) continue; if (i % 3) add(k + '-talk', pair(`cl${n}${i}`, x, z, Math.atan2(uz, ux))); else add(k, put(`cl${n}${i}`, x, z, { yaw: Math.atan2(-uz * s, ux * s) + (i % 2 ? 0.5 : -0.5) }, 1.6)); } left = m - l; }
  }
  /* beside a doorstep, looking along the street or at whoever is with them */
  const door = {}, homes = (f) => Object.keys(D).filter((k) => D[k].via && f(D[k].x, D[k].z, k[0]));
  yield; for (const k of homes((x, z, d) => 'lkhg'.includes(d) && Math.abs(x) < 175)) { yield; const d = D[k], [x, z] = d.via[1], c = Math.cos(d.yaw), s = Math.sin(d.yaw); for (const e of [1, -1]) { const id = put('cd' + k, x + c * e * 1.35, z - s * e * 1.35, { yaw: d.yaw + Math.PI + e * 0.9 }, 1.5); if (id) { door[k] = id; break; } } }
  /* under cover when it rains: the arch of the gate, and close in against the fronts below the awnings and the jetties */
  yield; for (const [x, z] of [[-4.6, -84], [-4.8, -87], [4.6, -84.6], [4.8, -87.4], [-4.7, -90], [4.7, -90.4]]) add('dry', put('cx' + x + z, x, z, { yaw: x < 0 ? -S / 2 : S / 2 }, 1.2));
  yield; for (let z = -109, i = 0; z > -292; z -= 5.2, i++, yield) for (const s of [-1, 1]) add('dry', put(`cy${s}${i}`, 7.15 * s, z, { yaw: s < 0 ? -S / 2 : S / 2 }, 1.1));
  /* the lamps of the King's Way, from its middle side */
  yield; for (const s of [-1, 1]) for (let z = -112, i = 0; z > -300; z -= 16, i++) add('lamp' + s, put(`cj${s}${i}`, 4.5 * s, z - (s > 0 ? 8 : 0), { to: [5.6 * s, z - (s > 0 ? 8 : 0)] }, 0.9));
  P['herald'] = { x: -50.6, z: -333.5, hide: true, via: [[-49.4, -333.5], [-45.2, -333.5]], leaf: null }; delete P.herald.leaf;
  /* a house called at: the porter goes in with it, and is out again presently */
  const call = homes((x, z, d) => d === 'k' && Math.abs(x) < 10); for (const k of call) P['in:' + k] = D[k];

  /* ---------------- who holds which place, and when ---------------- */
  const taken = {}, isFree = (id, a, b) => !(taken[id] || []).some((q) => a < q[1] && b > q[0]), take = (id, a, b) => (taken[id] || (taken[id] = [])).push([a - 0.15, b + 0.3]);
  yield; for (const [, , day] of T.plan.PEOPLE) day.forEach((r, i) => { if (old[r[1]] && /^buy/.test(r[1])) take(r[1], r[0], (day[i + 1] || [24])[0]); });   /* (the plan's own buyers have their hours at the stalls) */
  const pick = (L) => L[Math.floor(R() * L.length)], at = (id) => P[id] || old[id], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) * 1.12 / FOLK;
  const some = (ks, a, b, from, min = 0, with_ = false) => { const L = ks.flatMap((k) => A[k] || []); for (let n = 0; n < 40 && L.length; n++) { const id = pick(L), q = at(id); if (!isFree(id, a, b) || (from && Math.hypot(q.x - from.x, q.z - from.z) < min)) continue; if (with_ && !beside(q)) continue; return id; } return null; };
  /* room at somebody's side for the one they walk with */
  const beside = (q) => { const y = q.yaw !== undefined ? q.yaw : Math.atan2(-(q.to[0] - q.x), -(q.to[1] - q.z)), x = q.x - Math.cos(y) * 0.72, z = q.z + Math.sin(y) * 0.72, h = under(x, z); if (!open(x, z, h)) return false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of grid.get(cell(x + a * 4, z + b * 4)) || []) if ((o[0] !== q.x || o[1] !== q.z) && Math.hypot(o[0] - x, o[1] - z) < 0.75) return false; return true; };
  const person = (home, look, day, o = {}) => { people.push([home, look, day, { dwell: 0.12, ...o }]); return people[people.length - 1]; };
  /* a round: from `t` (when they come to the first place) until `end` (when they set off home). `areas` are taken in turn, each a list of
     kinds of place; `stay` is how long at each. Told as the day's rows */
  const round = (home, t, end, areas, does, stay, two) => {
    const day = []; let from = D[home], i = Math.floor(R() * areas.length);
    for (let n = 0; n < 24 && t < end; n++, i++) { const w = stay[0] + R() * (stay[1] - stay[0]), id = some(areas[i % areas.length], t, t + w, from, 45, two); if (!id) { t += 0.1; continue; } const q = at(id); if (day.length) t = Math.max(t, day.end + far(from, q)); if (t > end && day.length) break; take(id, t, t + w); day.push([+t.toFixed(2), id, typeof does === 'function' ? does(id) : does]); day.end = t + w; t = day.end; from = q; }
    if (day.length) day.push([+Math.min(27.9, day.end + far(from, D[home])).toFixed(2), 'home']); return day;
  };
  const cut = (day) => day.map((r) => [r[0] % 24, ...r.slice(1)]).sort((a, b) => a[0] - b[0]);
  const near = (x0, x1, z0, z1, d) => homes((x, z, k) => x > x0 && x < x1 && z > z0 && z < z1 && (!d || d.includes(k))), WAY = near(-40, 40, -300, -100), LOW = near(-125, 125, -200, -92, 'l'), HAM = near(-120, -50, -300, -198, 'h'), GAR = near(40, 180, -300, -198, 'g'), CLS = near(-125, -80, -470, -410), RICH = near(-10, 10, -300, -100, 'k');
  const span = (a, b) => a + R() * (b - a), look = (id) => (/^cg/.test(id) ? 'look' : /^c[qa]/.test(id) ? (R() < 0.5 ? 'arms' : 'look') : 'look'), UPDOWN = [['win-low', 'gate'], ['win-high', 'gaze'], ['win-low'], ['win-mid', 'gaze']];
  const FINE = ['lady', 'lady2', 'lady3', 'lady4', 'lady5', 'gentleman', 'gent2', 'gent3', 'gent4', 'gent5'], PLAIN = ['townsman', 'townsman2', 'woman', 'woman2', 'woman3', 'goodwife', 'goodwife2', 'goodwife3', 'man', 'man2', 'young', 'young2', 'young3', 'maid', 'lass', 'lass2', 'lass3'], WOMEN = /^(lady|woman|goodwife|maid|lass|huckster|nurse)/, basket = (l) => (WOMEN.test(l) && R() < 0.55 && !/^lady/.test(l) ? { carry: 'basket' } : {});

  /* ---------------- the trades ---------------- */
  /* those the street is for: up it and down it, from a window to the statue and back, in four waves, so that at one o'clock it is as full as at ten */
  yield; for (const [n, a0, a1, b0, b1] of [[16, 7.6, 9.4, 11.4, 12.4], [24, 11, 12.5, 14.4, 15.8], [16, 14.2, 15.8, 17.4, 18.8], [24, 17.6, 19.6, 21.6, 22.8]]) for (let i = 0; i < n; i++) { const l = R() < 0.5 ? pick(FINE) : pick(PLAIN), h = pick(R() < 0.6 ? WAY : R() < 0.5 ? LOW : GAR); person(h, l, cut(round(h, span(a0, a1), span(b0, b1), UPDOWN, look, [0.08, 0.3])), { ...basket(l), wet: R() < 0.75 ? 'in' : null, ...(a0 > 17 && i % 5 === 0 ? { lantern: true } : {}) }); }
  /* by twos: of an afternoon, and most of all of an evening, under the lamps */
  let tag = 0; const HE = ['young', 'young2', 'young3', 'gent3', 'gent4', 'gent2', 'townsman'], SHE = ['lass', 'lass2', 'lass3', 'lady2', 'lady3', 'lady4', 'lady5'];
  yield; for (const [n, a0, a1, b0, b1] of [[3, 9, 10, 12, 13], [6, 12, 13.4, 15.6, 17], [19, 17.4, 19.8, 21.6, 22.9]]) for (let i = 0; i < n; i++) { const h = pick(R() < 0.6 ? WAY : LOW), t = 'two' + tag++; person(h, pick(HE), cut(round(h, span(a0, a1), span(b0, b1), [['win-low', 'gate'], ['gaze', 'win-high'], ['win-low'], ['gaze', 'win-mid']], look, [0.1, 0.35], true)), { tag: t, wet: 'in' }); person(h, pick(SHE), [], { with: t, wet: 'in' }); }
  /* two who meet and stand talking */
  const meet = (areas, t, w, H, L1, L2, does = 'talk') => { const L = areas.flatMap((k) => A[k] || []); for (let n = 0; n < 40 && L.length; n++) { const id = pick(L); if (!isFree(id + 'a', t, t + w)) continue; take(id + 'a', t, t + w); take(id + 'b', t, t + w); for (const [e, LL] of [['a', L1], ['b', L2]]) { const h = pick(H), l = pick(LL); person(h, l, cut([[+(t + R() * 0.1).toFixed(2), id + e, does], [+(t + w + far(at(id + e), D[h])).toFixed(2), 'home']]), { ...basket(l), wet: 'in' }); } return; } };
  yield; for (const t of [8.6, 9.7, 11, 12.4, 12.7, 13, 14.4, 15.6, 17, 18.6, 19.8, 20.3, 20.7, 21]) meet(['talk-low', 'talk-mid', 'talk-high'], t, span(0.7, 1.3), [...WAY, ...LOW], [...FINE, ...PLAIN], [...FINE, ...PLAIN]);
  yield; for (const t of [9.5, 12.5, 12.9, 16, 18.4, 20.4, 20.8]) meet(['talk-sq'], t, span(0.8, 1.4), [...WAY, ...GAR, ...HAM], [...FINE, ...PLAIN], [...FINE, ...PLAIN]);
  yield; for (const t of [7.6, 9, 11.4, 13, 15.4]) meet(['talk-quay'], t, span(0.7, 1.2), LOW, ['docker', 'docker3', 'porter'], ['docker2', 'docker4', 'carter']);
  yield; for (const t of [8, 9.2, 10.4, 12.4, 13, 15, 16.8, 18.4, 19.2]) meet(['low-talk'], t, span(0.7, 1.3), LOW, PLAIN, PLAIN);
  yield; for (const t of [9, 12.6, 16.6]) { meet(['ham-talk'], t, 1, HAM, ['collier', 'smith2', 'founder2'], ['founder', 'man', 'goodwife']); meet(['gar-talk'], t + 0.3, 1, GAR, PLAIN, PLAIN); }
  meet(['cls-talk'], 10.2, 1, GAR, ['scholar2', 'clerk3'], ['clerk', 'clerk4']); meet(['cls-talk'], 12.9, 1.1, GAR, ['clerk3', 'clerk2'], ['clerk4', 'scholar']);
  /* clerks with papers, between the Herald's Office, the Guild, the great houses and the gate */
  yield; for (let i = 0; i < 11; i++) { const h = pick(i % 3 ? GAR : WAY), day = []; let t = span(7.4, 9), from = D[h], dry = false; while (t < 17.6) { const to = dry ? pick(['herald', 'herald', 'guild']) : 'in:' + pick(call), q = at(to); if (day.length) t += far(from, q); day.push([+t.toFixed(2), to]); t += 0.12 + R() * 0.25; from = q; dry = !dry; } day.push([+(t + far(from, D[h])).toFixed(2), 'home']); person(h, ['clerk', 'clerk3', 'clerk4', 'clerk2', 'clerk3'][i % 5], day, { carry: i % 4 === 3 ? 'book' : 'papers', quick: 1.12 }); }
  /* porters and carters: from the quays and the stores to the doors of the King's Way, the whole day, a barrow to every third */
  yield; for (let i = 0; i < 14; i++) { const h = pick(LOW), day = []; let t = span(6.6, 8), from = D[h], up = i % 2 === 0; while (t < 17) { const w = up ? 0.12 : 0.2 + R() * 0.2, to = up ? 'in:' + pick(call) : some(['water', 'water', 'low'], t, t + w, null, 0) || 'gate-in', q = at(to); if (day.length) t += far(from, q); if (!up) take(to, t - 0.4, t + w + 0.4); day.push([+t.toFixed(2), to, up ? null : i % 3 ? 'arms' : null]); t += w; from = q; up = !up; } day.push([+(t + far(from, D[h])).toFixed(2), 'home']); person(h, ['porter', 'carter', 'docker4', 'porter2'][i % 4], day, { carry: ['barrow', 'crate', 'sack', 'barrow', 'yoke', 'crate', 'sack'][i % 7] }); }
  /* apprentices, sent running from the forges with a thing wrapped in cloth */
  yield; for (let i = 0; i < 10; i++) { const h = pick(i % 2 ? HAM : LOW), day = []; let t = span(7, 8.4), from = D[h]; for (let n = 0; n < 6 && t < 17; n++) { const back = n % 2, to = back ? some(i % 2 ? ['ham'] : ['low'], t, t + 0.2) : 'in:' + pick(call); if (!to) continue; const q = at(to); if (day.length) t += far(from, q) / 1.25; if (back) take(to, t - 0.4, t + 0.5); day.push([+t.toFixed(2), to, back ? 'arms' : null]); t += 0.15 + R() * 0.15; from = q; } day.push([+(t + far(from, D[h])).toFixed(2), 'home']); person(h, i % 3 === 1 ? 'prentice2' : 'prentice', day, { carry: i % 3 === 2 ? 'crate' : 'bundle', child: true, quick: 1.25 }); }
  /* market women with a tray, who go where the people are */
  yield; for (let i = 0; i < 7; i++) { const h = pick(LOW); person(h, ['huckster', 'huckster2'][i % 2], cut(round(h, span(8, 10.4), i % 2 ? 15.5 : 18.6, [['win-low', 'gate'], ['gaze'], ['win-mid', 'win-high'], ['low']], 'cry', [0.5, 0.9])), { carry: 'tray' }); }
  /* at noon, on the steps: out of the forges, the offices and the shops with bread, and a sit in the sun after */
  yield; for (let i = 0; i < 22; i++) { const t = span(11.6, 12.5), w = span(0.9, 1.7), id = some(['steps'], t, t + w); if (!id) break; take(id, t, t + w); const h = pick(i % 3 === 0 ? HAM : i % 3 === 1 ? GAR : WAY); person(h, pick(i % 3 === 0 ? ['smith2', 'founder2', 'collier', 'man'] : i % 3 === 1 ? ['clerk3', 'clerk4', 'recruit2', 'porter', 'groom'] : ['maid', 'lass3', 'young2', 'young', 'woman2']), cut([[+t.toFixed(2), id, 'eat'], [+(t + w + far(at(id), D[h])).toFixed(2), 'home']]), { wet: 'in' }); }
  /* and of an evening, a few who sit there and watch the lamps come on */
  yield; for (let i = 0; i < 12; i++) { const t = span(17.8, 20), w = span(1, 2.2), id = some(['steps'], t, t + w); if (!id) break; take(id, t, t + w); const h = pick(WAY); person(h, pick(['young', 'young3', 'lass', 'lass2', 'townsman', 'oldman']), cut([[+t.toFixed(2), id, 'rest'], [+(t + w + far(at(id), D[h])).toFixed(2), 'home']]), { wet: 'in' }); }
  /* children who run about the statue, morning and afternoon, and who minds them */
  const run = [[-6, -346], [7, -343], [-11, -334], [4, -333], [13, -340], [-15, -345], [10, -331], [-5, -339]].map(([x, z], i) => put('cc' + i, x, z, { to: [0, -340] }, 0.9)).filter(Boolean);
  ['boy3', 'girl3', 'boy2', 'girl', 'girl3', 'boy'].forEach((l, i) => { const h = pick(WAY), day = []; for (const [a, b] of i < 4 ? [[9 + i * 0.1, 11.6], [14 + i * 0.1, 16.9]] : [[12.3, 15.6]]) { let k = i, t = a; while (t < b) { day.push([+t.toFixed(2), run[k % run.length], k % 3 ? 'romp' : 'look']); k += 1 + (k % 2) * 2; t += 0.2; } day.push([+(t + 0.6).toFixed(2), 'home']); } person(h, l, day, { child: true, quick: 1.75, dwell: 0.03, wet: 'in' }); });
  yield; for (const [t, e] of [[8.9, 11.8], [12.2, 15.8], [14, 17]]) { const id = some(['gaze'], t, e, null, 0); if (id) { take(id, t, e); const h = pick(WAY); person(h, 'nurse', [[t, id, 'arms'], [e + far(at(id), D[h]), 'home']], { wet: 'in' }); } }
  /* at their own doors: the step swept of a morning, a word with a neighbour, and the air of an evening */
  const steps = Object.keys(door); for (let i = 0; i < 28 && steps.length; i++) { const k = steps.splice(Math.floor(R() * steps.length), 1)[0], id = door[k], a = span(6.4, 9), b = span(11, 14.5), e = span(17.6, 19.8); take(id, 0, 24); person(k, i % 6 === 5 ? 'oldman' : pick(['goodwife', 'goodwife3', 'maid', 'woman', 'oldwoman', 'lass3']), [[+a.toFixed(2), id, 'sweep'], [+(a + span(0.7, 1.4)).toFixed(2), 'home'], [+b.toFixed(2), id, i % 2 ? 'sweep' : 'arms'], [+(b + span(0.6, 1.4)).toFixed(2), 'home'], [+e.toFixed(2), id, 'arms'], [+(e + span(0.8, 2.2)).toFixed(2), 'home']], { wet: 'in' }); }
  /* the rest of the city about its business: down one street and up another */
  yield; for (const [n, H, areas, L] of [[16, LOW, [['low'], ['water'], ['low']], PLAIN], [7, HAM, [['ham'], ['low'], ['ham']], ['collier', 'smith3', 'founder', 'goodwife2', 'man', 'woman2']], [11, GAR, [['gar'], ['cls'], ['gar'], ['win-high']], [...PLAIN, 'groom', 'groom2', 'clerk3']]]) for (let i = 0; i < n; i++) { const h = pick(H), l = pick(L), a = i % 3 === 0 ? span(7, 9) : i % 3 === 1 ? span(10.6, 12.6) : span(14.6, 17); person(h, l, cut(round(h, a, a + span(3.2, 4.8), areas, look, [0.1, 0.4])), { ...basket(l), ...(i % 5 === 4 && !WOMEN.test(l) ? { carry: 'sack' } : {}), wet: R() < 0.5 ? 'in' : null }); }
  /* a file of recruits marched out of the Garrison, down the King's Way to the gate and home, before noon and again at four */
  { const h = 'g43', day = []; for (const t of [9.2, 15.2]) day.push([t, 'cz0'], [t + 0.01, 'cz1'], [t + 0.02, 'cz2'], [t + 0.03, 'home']); if (put('cz0', 2.4, -297.5, { yaw: 0 }, 0.2) && put('cz1', 0.6, -104.5, { yaw: 0 }, 0.2) && put('cz2', 2.2, -299, { yaw: 0 }, 0.2)) { person(h, 'drill', day, { tag: 'file', dwell: 0, side: 0.4, carry: 'stick' }); for (let i = 1; i < 8; i++) person(h, i % 3 ? 'recruit' : 'recruit2', day, { file: ['file', i], dwell: 0, carry: 'staff' }); } }
  /* the inn: they come to it at dusk, and it lets them out by ones and twos before eleven */
  yield; for (let i = 0; i < 16; i++) { const h = pick([...LOW, ...WAY]), out = i < 8 ? span(22.2, 23) : span(20.8, 22.4), id = i % 2 ? null : pick(A['talk-inn'] || []), day = [[+span(17.6, 20.2).toFixed(2), 'inn']]; const go = (e) => { if (e && isFree(e, out, out + 0.5)) { take(e, out, out + 0.5); day.push([+out.toFixed(2), e, 'talk']); return at(e); } return old.inn; }, q = go(id && id + (i % 4 ? 'b' : 'a')); day.push([+((out + 0.5 + far(q, D[h])) % 24).toFixed(2), 'home']); person(h, pick(['man', 'man2', 'docker', 'docker3', 'townsman', 'smith3', 'carter', 'young2']), cut(day), { sway: i % 3 === 0, lantern: i % 5 === 1, late: true }); }
  /* the lamplighters, one to each side of the King's Way as the light goes */
  yield; for (const s of [-1, 1]) { const L = A['lamp' + s] || [], h = pick(WAY); if (L.length) person(h, 'lighter', [...L.map((id, i) => [+(16.5 + i * 0.17).toFixed(2), id, 'light']), [+(16.5 + L.length * 0.17 + 1).toFixed(2), 'home']], { carry: 'pole', dwell: 0.03 }); }
  /* the town's watch: one goes home at half past eight when the other has come with his lantern, and that one walks till morning */
  { const id = (A['talk-low'] || []).find((k) => isFree(k + 'a', 19, 21.4)); if (id) { take(id + 'a', 19, 21.4); take(id + 'b', 19, 21.4); person(pick(LOW), 'watcher', [[14, 'gate-in', 'arms'], [19.6, id + 'a', 'talk'], [21.4, 'home']], { carry: 'stick', late: true }); person(pick(LOW), 'watcher', [[1.2, 'sq-f', 'look'], [3, 'gate-in', 'arms'], [5, 'sq-f', 'arms'], [6.4, 'home'], [20.2, id + 'b', 'talk'], [22.6, 'sq-f', 'arms'], [23.7, 'gate-in', 'arms']], { lantern: true, late: true }); } }
  /* and after eleven whoever has a reason: a carter late with his barrow, a midwife, a baker's man up before the rest, one who cannot sleep */
  person('k13', 'carter', [[19.4, 'q-t', 'arms'], [21.6, 'in:k14'], [22.4, 'q-t', 'arms'], [0.4, 'home']], { carry: 'barrow', late: true }); person('l53', 'nurse', [[22.9, 'in:k50'], [1.6, 'home']], { lantern: true, carry: 'bundle', late: true, quick: 1.2 }); person('l47', 'baker', [[4.6, 'gate-in', 'arms'], [5.4, 'in:k25'], [7, 'home']], { carry: 'sack', late: true, lantern: true }); person('k9', 'gent5', [[23.2, 'cg-9', 'look'], [0.9, 'home']], { lantern: true, late: true });
  /* the market as long as it stands: buyers from stall to stall, and those who have met there; the last when the keepers are packing up */
  yield; for (const [n, a0, a1, b0, b1] of [[8, 8, 10, 11, 12.4], [17, 11, 12.7, 13.8, 14.6], [6, 15, 16, 17, 18.4]]) for (let i = 0; i < n; i++) { const h = pick(LOW), l = pick(PLAIN); person(h, l, cut(round(h, span(a0, a1), span(b0, b1), a0 < 14 ? [['buy'], ['buy'], ['low', 'buy']] : [['low'], ['low', 'water']], look, [0.15, 0.4])), { ...(WOMEN.test(l) ? { carry: 'basket' } : i % 3 ? {} : { carry: 'sack' }), wet: R() < 0.7 ? 'in' : null }); }
  yield; for (const t of [10.6, 11.6, 12.3, 12.8, 13.2, 14.2]) meet(['talk-mk'], t, span(0.8, 1.4), LOW, PLAIN, PLAIN);
  /* Low Town when the day's work is done: home from the quays and the forges, and out again to the lanes */
  yield; for (const t of [17.2, 17.8, 18.8, 19.6, 20.4]) meet(['low-talk'], t, span(0.8, 1.5), LOW, PLAIN, ['docker', 'docker3', 'man', 'man2', 'smith3', 'young2']);
  yield; for (let i = 0; i < 16; i++) { const h = pick(LOW), l = pick(i % 2 ? ['docker', 'docker2', 'docker3', 'docker4', 'porter', 'carter', 'man', 'smith3'] : PLAIN); person(h, l, cut(round(h, span(16.2, 18), span(18.8, 20.6), [['low'], ['low', 'water']], look, [0.08, 0.3])), { ...basket(l), wet: R() < 0.6 ? 'in' : null }); }
  /* seen only in the rain: those it caught, under what cover there is */
  yield; for (let i = 0; i < 26; i++) { const t = span(7.4, 17), w = span(1.6, 4), id = some(['dry'], t, t + w); if (!id) continue; take(id, t, t + w); const h = pick(WAY); person(h, pick([...PLAIN, 'lady', 'gent3', 'porter', 'clerk']), cut([[+t.toFixed(2), id, 'shelter'], [+(t + w + far(at(id), D[h])).toFixed(2), 'home']]), { wet: 'out' }); }
  /* Low Town's wells, in the courts behind its houses (Session 3815): a place at the rim of each that can be walked to straight from a street, and those who
     live nearest it come with a pail, first thing and toward evening */
  const B = G.builtOf && G.builtOf.ironhaven && G.builtOf.ironhaven.lowtown, wells = B ? B.props.yards.courts.filter((q) => q.what === 'well') : [], theirs = homes((x, z, k) => k === 'l'), used = new Set();
  yield; for (const [i, q] of wells.entries()) {
    let id = null; for (let k = 0; k < 24 && !id; k++) { const a = k * 0.2618; id = put('well' + i, q.x + Math.sin(a) * 1.46, q.z + Math.cos(a) * 1.46, { to: [q.x, q.z] }, 1.2); } if (!id) continue; add('well', id);
    const near = theirs.filter((h) => !used.has(h)).sort((a, b) => Math.hypot(D[a].x - q.x, D[a].z - q.z) - Math.hypot(D[b].x - q.x, D[b].z - q.z)).slice(0, 2);
    near.forEach((h, n) => { used.add(h); const day = [], go = far(at(id), D[h]); for (const t0 of [6.5, 8.1, 10.4, 16.6, 18.2]) { const t = t0 + n * 0.8 + R() * 0.25, w = 0.22 + R() * 0.1; take(id, t, t + w); day.push([+t.toFixed(2), id, 'draw'], [+(t + w + go).toFixed(2), 'home']); } person(h, pick(['maid', 'lass3', 'goodwife2', 'woman3', 'goodwife3', 'prentice2']), day, { carry: 'pail', wet: 'in', side: 0.08 /* (the middle of an alley) */ }); });
  }
  return { places: P, people: people.filter((p) => p[2].length || p[3].with), kinds: A, G };
}
