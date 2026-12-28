/* global THREE */
// The quilled stalker (Session 3406; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and challenge to the
// Warden ... interesting attack patterns and challenging combat, with varying degrees of difficulty and enemy health /
// toughness"). The lightest of that night's five: an elite, a quarter of the keeper's health, that is seldom where you
// swing. After OG-040's long-legged quilled runner of the Gatelands (the name written in that picture is its
// generator's, and the canon has none: "Thorn Stalker" is a plain draft), made a hunter: as tall at the shoulder as a
// man's chest and lean as a sighthound, a long narrow head under tall ears, dark stockings, and from the poll to the
// end of the tail a cape of banded quills that lies along its back when it is easy and stands up in a fan when it
// means to leap. Its body, its moves and its mind are all here; actors/foes.js holds only its row in KINDS (`STALKER`),
// where its body is picked, and where its mind and its blows are asked. It is made only where the jump `stalker` sets
// its flag: drawn and fought, then put to Michael (backlog 1.11's way).
//
// The fight is reading and patience, and what the eye sees is the rule: quills up, wait; quills down, strike. What it
// does, how each is told, and the answer you already have:
//   the pounce   from 4.5 to 10.5 m. Told by the quills standing up and rattling, the forequarters going down, and red
//                at the jaw: 0.9 s. It leaves the ground on a line set as it leaves and lands 2 m past you. No guard
//                stops it, nothing turns it and no blow breaks it off; a roll through it or a run to the side is out
//                of it, and where it lands it stands blown (`WIND` seconds; hardly at all if it landed on you) with its quills down and its back to
//                you: the fight's one long opening.
//   the feint    the same crouch with the quills DOWN and a hiss in place of the rattle: a hop of a stride and a
//                spring back. Nothing to answer; one who rolls at it has spent the roll.
//   the rakes    close in, two forepaws one after the other, 0.45 s apart. A guard stops both, the first can be
//                turned, a step back is out of them; after the second it stands half a second before it is gone.
//   the lash     close in, it whirls and its quilled tail comes all the way round, behind it too. Told by the tail
//                going up, the quills standing and a hiss; a guard stops it at a price, a roll or two steps back is
//                out of it.
//   the coil     for one who stands over it and only cuts (Session 3491): down on its belly, bent round, the tail
//                lashing and rattling for 0.8 s, then once round low. Jump it or roll through; no guard stops it.
// Struck by hand when it is on its feet it springs away backwards, so a blow is one blow; struck when it is blown or
// staggered it cannot. While its quills stand, three-fifths of any blow is lost in them (`QUILLS`). An arrow or a
// dart neither checks it nor breaks its footing: it goes the other way round and comes sooner, it never comes
// straight on, and before a bow it does not walk. Under half its health (`RAGE`) it stops circling and comes leap
// after leap, each told a fifth shorter, its quills up whenever it is not blown, and is blown for less. It keeps to
// the side of you that has cover from a bow or the higher ground. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { Ragdoll } from './ragdoll.js';
import { Zones } from '../world/collide.js';
import { S } from '../game/state.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { parking, sated, parkedOn, clearingDue, cleared, clearBlow } from './clearing.js';

/* PARKED ON (Session 3491; actors/clearing.js has the rule and Michael's words): a player is parked on the stalker
   while they stand within `within` metres of its hide and have landed a blow on it by hand in the last `swung`
   seconds. It is seldom where a blade is for long, so its count is short and slow to run off (`secs` seconds, lost
   at `cools` a second): one who cuts at it both times it stands blown has parked on it, and as it gets its wind the
   second time it coils and sweeps them off their feet (`COIL`, below), not again within `again` seconds. And so that
   it is learned before it is needed, it comes unasked on a seeded roll of `chance` when it answers one who has come
   in close, no sooner than `rare` seconds after the last. First guesses.
   Of PRESSED (Session 3596) it has only the price of a trade, and that it is not left open by a leap that landed: its
   footing is light and breaks as it did (`keeps`, `steady`), since a blow in close is what a careful player has */
export const PARKED = { within: 2.0, swung: 1.6, secs: 1.2, cools: 0.12, again: 4, rare: 14, chance: 0.12, knock: 0.9, keeps: 1, earned: 1, missed: 0, steady: 0, trade: 1.4, far: false };

/* where it is shown, on its jump-in alone: open grass in the vale's south-west, the most level 50 m there is that is
   137 m or more from every pack's round, site and house and 260 m from a road; `from` is where you stand, from it.
   The Burnt Farm (world/farmstead.js) landed the same night 120 m east of it: its outlaws see 17 m and are behind you */
export const STALKER_AT = { x: -640, z: 340, yaw: Math.atan2(-14, -14), from: [14, 14] };

// ---- the body: the wolf's bones by name, so the ragdoll carries it (actors/ragdoll.js), with a jaw and five crests.
// It is drawn standing square and `SET` then lays it down into a hunter's carriage, every point of the body and every
// bone alike: the legs shorter under the same trunk, and the neck let down and forward until the head is carried
// level with the withers and before them. The second pass (Session 3406) drew it again inside the same bones: legs
// with a shoulder, an elbow, a haunch, a stifle and a hock; a deep chest and a tucked waist; a coat of broken colour
const SET = (x, y, z) => { y = y < 0.95 ? y * 0.86 : y - 0.133; const n = Math.min(0.34, Math.max(0, -0.42 - z)); return [x, y - n * 0.72, z - n * 0.35]; };
const BONES = [
  ['hips', null, 0, 0.98, 0.42], ['spine', 'hips', 0, 1.0, 0.06], ['chest', 'spine', 0, 1.0, -0.3], ['neck', 'chest', 0, 1.08, -0.46], ['head', 'neck', 0, 1.4, -0.72],
  ['jaw', 'head', 0, 1.345, -0.78],
  ['tail', 'hips', 0, 1.0, 0.62], ['tail2', 'tail', 0, 0.95, 0.98],
  ['flU', 'chest', 0.13, 0.95, -0.31], ['flL', 'flU', 0.13, 0.6, -0.23], ['frU', 'chest', -0.13, 0.95, -0.31], ['frL', 'frU', -0.13, 0.6, -0.23],
  ['hlU', 'hips', 0.13, 0.95, 0.4], ['hlL', 'hlU', 0.13, 0.42, 0.58], ['hrU', 'hips', -0.13, 0.95, 0.4], ['hrL', 'hrU', -0.13, 0.42, 0.58],
  ['c1', 'neck', 0, 1.34, -0.56], ['c2', 'chest', 0, 1.17, -0.3], ['c3', 'spine', 0, 1.13, 0.04], ['c4', 'hips', 0, 1.14, 0.36], ['c5', 'hips', 0, 1.06, 0.6],
].map((b) => [b[0], b[1], ...SET(b[2], b[3], b[4])]);
/* the line of its back, from the poll to the root of the tail: where the quills are rooted */
const BACK = [[-0.7, 1.47], [-0.56, 1.33], [-0.42, 1.2], [-0.28, 1.155], [0.05, 1.125], [0.36, 1.15], [0.6, 1.06], [0.66, 1.03]];
const backY = (z) => { for (let i = 1; i < BACK.length; i++) if (z <= BACK[i][0]) { const a = BACK[i - 1], b = BACK[i]; return a[1] + (b[1] - a[1]) * sat((z - a[0]) / (b[0] - a[0])); } return BACK[BACK.length - 1][1]; };
const CRESTS = [['c1', 'neck', -0.44], ['c2', 'chest', -0.14], ['c3', 'spine', 0.2], ['c4', 'hips', 0.5], ['c5', 'hips', 9]];
/* how far each crest stands up when the quills are raised, in radians */
const RAISE = [0.7, 0.95, 1.0, 0.9, 0.6];
/* colour, mixed and shaded; and a number between 0 and 1 that is a place's own, for a coat that is not one flat colour */
const _ca = new THREE.Color(), _cb = new THREE.Color();
const mix = (a, b, t) => _ca.set(a).lerp(_cb.set(b), sat(t)).getHex(), shade = (c, k) => _ca.set(c).multiplyScalar(k).getHex();
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/* a tube as the Builder's (actors/rig.js), with two things it has not: `sub` rings drawn between each two given, on a
   curve through them, so a limb swells and narrows as muscle does; and colour by corner, `col(x, y, z, s, t)`, where
   `s` runs from −1 on the side `v` points away from to 1 on the side it points to, and `t` along the length */
function skin(B, rings, o) {
  const u = o.u || [1, 0, 0], v = o.v || [0, 0, 1], seg = o.seg || 12, sub = o.sub || 1, R = [], first = [], n = rings.length;
  const g = (i) => rings[clamp(i, 0, n - 1)], rf = (r) => (r.rvF === undefined ? r.rv : r.rvF);
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), w = {};
    for (let q = 0; q < b.w.length; q += 2) w[b.w[q]] = (w[b.w[q]] || 0) + b.w[q + 1] * (1 - t);
    for (let q = 0; q < c.w.length; q += 2) w[c.w[q]] = (w[c.w[q]] || 0) + c.w[q + 1] * t;
    const ws = Object.entries(w).filter((e) => e[1] > 0.001).sort((x, y) => y[1] - x[1]).slice(0, 4).flat();
    R.push({ p: [0, 1, 2].map((j) => cr(a.p[j], b.p[j], c.p[j], d.p[j], t)), ru: Math.max(0.001, cr(a.ru, b.ru, c.ru, d.ru, t)), rv: Math.max(0.001, cr(a.rv, b.rv, c.rv, d.rv, t)), rvF: Math.max(0.001, cr(rf(a), rf(b), rf(c), rf(d), t)), w: ws, c: t < 0.5 ? b.c : c.c, t: (i + t) / (n - 1) });
  }
  { const e = rings[n - 1]; R.push({ ...e, rvF: rf(e), t: 1 }); }
  const A = R[0].p, Z = R[R.length - 1].p, cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
  const flip = cx * (Z[0] - A[0]) + cy * (Z[1] - A[1]) + cz * (Z[2] - A[2]) < 0;
  R.forEach((r, ri) => {
    first.push(B.pos.length / 3);
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * TAU, c = Math.cos(th), s = Math.sin(th), rv = s < 0 ? r.rvF : r.rv;
      const x = r.p[0] + u[0] * c * r.ru + v[0] * s * rv, y = r.p[1] + u[1] * c * r.ru + v[1] * s * rv, z = r.p[2] + u[2] * c * r.ru + v[2] * s * rv;
      B.vert(x, y, z, r.c !== undefined ? r.c : o.col(x, y, z, s, r.t), r.w);
    }
    if (ri > 0) { const p0 = first[ri - 1], p1 = first[ri]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, a = p0 + k, b = p0 + k1, c = p1 + k, d = p1 + k1; if (flip) B.ind.push(a, c, b, b, c, d); else B.ind.push(a, b, c, b, d, c); } }
  });
  const cap = (ri, rev) => { const r = R[ri], c = B.vert(r.p[0], r.p[1], r.p[2], r.c !== undefined ? r.c : o.col(r.p[0], r.p[1], r.p[2], 0, r.t), r.w), p = first[ri]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) B.ind.push(c, p + k1, p + k); else B.ind.push(c, p + k, p + k1); } };
  cap(0, !flip); cap(R.length - 1, flip);
}
export function buildStalker(o = {}) {
  const f = o.fur || 0x684434, hi = o.light || 0x866a4e, sad = o.saddle || 0x35221a, d = o.dark || 0x1c1411, pale = o.pale || 0xb8aa8e, qd = o.quill || 0x2c1c17, tip = o.tips || 0xe6dcc2, claw = 0x14100e, mouth = 0x3a1414, fang = 0xe8e0cc;
  const B = new Builder(BONES), U = [1, 0, 0], V = [0, 1, 0], H = ['head', 1], R = rng('stalker:quills'), RC = rng('stalker:coat'); B.xf = SET;
  /* the coat of the trunk and the neck: the body's brown broken light and dark, a dark saddle under the quills, the
     belly and the throat pale, and dark bars down the flank between them */
  const coat = (x, y, z, s) => {
    const n = hash(x, y, z), m = hash(z, x, y); let c = mix(f, hi, n * 0.8);
    c = mix(c, sad, sat((Math.sin(z * 25 + s * 3.4 + m * 0.7) - 0.1) / 0.5) * sat((s + 0.6) / 0.3) * 0.8);
    c = mix(c, sad, sat((s - 0.45) / 0.4) * 0.85); c = mix(c, pale, sat((-0.3 - s) / 0.45) * (0.75 + 0.25 * n));
    return shade(c, 0.86 + 0.28 * m);
  };
  /* the trunk: the deep narrow chest of a runner, down to the elbow; a waist tucked up hard behind it; a full haunch */
  const TR = [
    { p: [0, 1.0, 0.7], ru: 0.05, rv: 0.06, w: ['hips', 1] },
    { p: [0, 1.0, 0.58], ru: 0.13, rv: 0.15, w: ['hips', 1] },
    { p: [0, 0.99, 0.4], ru: 0.175, rv: 0.18, rvF: 0.19, w: ['hips', 1] },
    { p: [0, 1.0, 0.2], ru: 0.15, rv: 0.15, rvF: 0.13, w: ['hips', 0.5, 'spine', 0.5] },
    { p: [0, 1.02, 0.04], ru: 0.132, rv: 0.135, rvF: 0.1, w: ['spine', 1] },
    { p: [0, 1.0, -0.14], ru: 0.165, rv: 0.17, rvF: 0.22, w: ['spine', 0.4, 'chest', 0.6] },
    { p: [0, 0.98, -0.3], ru: 0.2, rv: 0.21, rvF: 0.34, w: ['chest', 1] },
    { p: [0, 0.99, -0.44], ru: 0.17, rv: 0.19, rvF: 0.3, w: ['chest', 0.8, 'neck', 0.2] },
    { p: [0, 1.03, -0.56], ru: 0.085, rv: 0.12, rvF: 0.17, w: ['chest', 0.6, 'neck', 0.4] },
  ];
  skin(B, TR, { u: U, v: V, seg: 16, sub: 3, col: coat });
  /* the neck: thick where it leaves the shoulders, and carried low */
  skin(B, [
    { p: [0, 1.02, -0.4], ru: 0.125, rv: 0.15, rvF: 0.18, w: ['chest', 0.7, 'neck', 0.3] },
    { p: [0, 1.15, -0.53], ru: 0.1, rv: 0.12, rvF: 0.125, w: ['neck', 1] },
    { p: [0, 1.3, -0.65], ru: 0.084, rv: 0.095, w: ['neck', 0.6, 'head', 0.4] },
    { p: [0, 1.4, -0.71], ru: 0.076, rv: 0.078, w: H },
  ], { u: U, v: [0, 0.63, 0.78], seg: 12, sub: 3, col: coat });
  /* the head: a broad skull with the cheeks standing out, a brow, a stop under it and a long muzzle; dark down the
     top of it from the brow to the nose, pale under the eye and along the lip */
  const mask = (x, y, z, s, t) => { const n = hash(x, y, z); let c = mix(f, hi, n * 0.6); c = mix(c, d, sat((s + 0.05) / 0.5) * sat((t - 0.2) / 0.3) * 0.9); c = mix(c, pale, sat((-0.15 - s) / 0.4)); return shade(c, 0.9 + 0.2 * n); };
  skin(B, [
    { p: [0, 1.4, -0.62], ru: 0.078, rv: 0.072, w: H },
    { p: [0, 1.4, -0.74], ru: 0.104, rv: 0.086, rvF: 0.07, w: H },
    { p: [0, 1.405, -0.84], ru: 0.086, rv: 0.078, rvF: 0.06, w: H },
    { p: [0, 1.385, -0.91], ru: 0.06, rv: 0.05, w: H },
    { p: [0, 1.375, -1.02], ru: 0.05, rv: 0.042, w: H },
    { p: [0, 1.37, -1.13], ru: 0.044, rv: 0.038, w: H },
    { p: [0, 1.366, -1.19], ru: 0.028, rv: 0.026, w: H, c: 0x0c0908 },
  ], { u: U, v: V, seg: 12, sub: 2, col: mask });
  for (const sx of [1, -1]) {
    /* the muscle of the jaw, standing out of the cheek; a brow that slants down to the nose, and the eye sunk under it */
    B.ellipsoid([0.078 * sx, 1.365, -0.77], [0.036, 0.055, 0.065], (x, y, z) => mix(hi, pale, sat((1.38 - y) / 0.05)), H, { ws: 6, hs: 5 });
    B.tube([{ p: [0.1 * sx, 1.472, -0.79], ru: 0.02, rv: 0.014, w: H, c: sad }, { p: [0.07 * sx, 1.462, -0.86], ru: 0.03, rv: 0.02, w: H, c: d }, { p: [0.032 * sx, 1.43, -0.93], ru: 0.014, rv: 0.012, w: H, c: d }], { u: U, v: V, seg: 6 });
    B.ellipsoid([0.073 * sx, 1.428, -0.875], [0.017, 0.012, 0.022], o.eye || 0xf6c63a, H, { ws: 6, hs: 4 }); B.box([0.086 * sx, 1.428, -0.882], [0.004, 0.011, 0.006], 0x0a0706, H);
    /* the fangs, long enough to show past the lip with the mouth shut, and two teeth behind each */
    B.tube([{ p: [0.03 * sx, 1.35, -1.12], ru: 0.012, rv: 0.012, w: H, c: fang }, { p: [0.031 * sx, 1.245, -1.105], ru: 0.001, rv: 0.001, w: H, c: fang }], { u: U, v: [0, 0, 1], seg: 5 });
    for (const tz of [-1.05, -0.99]) B.tube([{ p: [0.04 * sx, 1.345, tz], ru: 0.007, rv: 0.008, w: H, c: fang }, { p: [0.04 * sx, 1.305, tz + 0.005], ru: 0.001, rv: 0.001, w: H, c: fang }], { u: U, v: [0, 0, 1], seg: 4 });
    /* an ear as long as the head, narrow, dark behind and pale within, leaned out a little */
    B.tube([{ p: [0.06 * sx, 1.44, -0.67], ru: 0.034, rv: 0.016, w: H, c: sad }, { p: [0.088 * sx, 1.58, -0.64], ru: 0.044, rv: 0.013, w: H, c: d }, { p: [0.104 * sx, 1.7, -0.61], ru: 0.028, rv: 0.008, w: H, c: d }, { p: [0.112 * sx, 1.78, -0.59], ru: 0.003, rv: 0.003, w: H, c: d }], { u: U, v: [0, 0.2, 1], seg: 6 });
    B.tube([{ p: [0.065 * sx, 1.47, -0.684], ru: 0.018, rv: 0.004, w: H, c: pale }, { p: [0.09 * sx, 1.58, -0.654], ru: 0.024, rv: 0.004, w: H, c: pale }, { p: [0.103 * sx, 1.69, -0.622], ru: 0.011, rv: 0.003, w: H, c: pale }], { u: U, v: [0, 0.2, 1], seg: 4 });
  }
  /* the lower jaw on a bone of its own, so that the mouth opens: deep at the hinge, pale under, dark within, two fangs */
  const J = ['jaw', 1];
  B.tube([{ p: [0, 1.34, -0.76], ru: 0.07, rv: 0.02, rvF: 0.045, w: J, c: pale }, { p: [0, 1.335, -0.93], ru: 0.046, rv: 0.016, rvF: 0.032, w: J, c: mouth }, { p: [0, 1.335, -1.08], ru: 0.036, rv: 0.012, rvF: 0.024, w: J, c: mouth }, { p: [0, 1.337, -1.16], ru: 0.012, rv: 0.008, w: J, c: d }], { u: U, v: V, seg: 8 });
  for (const sx of [1, -1]) B.tube([{ p: [0.022 * sx, 1.345, -1.08], ru: 0.008, rv: 0.008, w: J, c: fang }, { p: [0.022 * sx, 1.4, -1.085], ru: 0.001, rv: 0.001, w: J, c: fang }], { u: U, v: [0, 0, 1], seg: 4 });
  /* a leg's coat: the body's brown over the muscle, going down through the saddle's dark to black below the joint,
     paler down the inside and behind */
  const limb = (sx) => (x, y, z, s) => { const n = hash(x, y, z); let c = mix(f, hi, n * 0.7); c = mix(c, pale, sat((0.06 - (x - 0.13 * sx) * sx) / 0.1) * sat((y - 0.5) / 0.2) * 0.55); c = mix(c, d, sat((0.72 - y) / 0.36)); return shade(c, 0.86 + 0.28 * n); };
  for (const sx of [1, -1]) {
    const x = 0.13 * sx, fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL';
    /* a foreleg: the shoulder laid on the chest, the arm back to the point of the elbow, a long dry forearm, the wrist,
       and a broad paw of four toes with hooked claws */
    skin(B, [
      { p: [x * 0.86, 1.1, -0.3], ru: 0.06, rv: 0.11, w: ['chest', 0.75, fu, 0.25] },
      { p: [x, 0.95, -0.31], ru: 0.09, rv: 0.155, w: ['chest', 0.4, fu, 0.6] },
      { p: [x, 0.8, -0.26], ru: 0.078, rv: 0.125, w: [fu, 1] },
      { p: [x, 0.66, -0.2], ru: 0.06, rv: 0.088, w: [fu, 1] },
      { p: [x, 0.58, -0.25], ru: 0.054, rv: 0.074, w: [fu, 0.5, fl, 0.5] },
      { p: [x, 0.42, -0.3], ru: 0.042, rv: 0.052, w: [fl, 1] },
      { p: [x, 0.28, -0.31], ru: 0.04, rv: 0.046, w: [fl, 1] },
      { p: [x, 0.13, -0.3], ru: 0.034, rv: 0.04, w: [fl, 1] },
      { p: [x, 0.06, -0.33], ru: 0.052, rv: 0.07, w: [fl, 1] },
      { p: [x, 0.004, -0.35], ru: 0.046, rv: 0.064, w: [fl, 1] },
    ], { seg: 10, sub: 2, col: limb(sx) });
    for (let k = -1.5; k <= 1.5; k++) {
      B.ellipsoid([x + k * 0.026, 0.035, -0.415 + Math.abs(k) * 0.012], [0.016, 0.03, 0.04], d, [fl, 1], { ws: 6, hs: 4 });
      B.tube([{ p: [x + k * 0.027, 0.05, -0.44 + Math.abs(k) * 0.012], ru: 0.009, rv: 0.011, w: [fl, 1], c: claw }, { p: [x + k * 0.03, 0.04, -0.49 + Math.abs(k) * 0.012], ru: 0.006, rv: 0.007, w: [fl, 1], c: tip }, { p: [x + k * 0.031, 0.004, -0.52 + Math.abs(k) * 0.012], ru: 0.001, rv: 0.001, w: [fl, 1], c: tip }], { u: U, v: V, seg: 4 });
    }
    /* a hind leg: the haunch, the thigh forward to the stifle, back to the point of a hock carried high, and a long
       foot down from it: the leg of something that leaps */
    skin(B, [
      { p: [x * 0.84, 1.1, 0.4], ru: 0.07, rv: 0.15, w: ['hips', 0.75, hu, 0.25] },
      { p: [x, 0.93, 0.4], ru: 0.105, rv: 0.2, w: ['hips', 0.4, hu, 0.6] },
      { p: [x, 0.77, 0.36], ru: 0.09, rv: 0.165, w: [hu, 1] },
      { p: [x, 0.63, 0.35], ru: 0.066, rv: 0.115, w: [hu, 1] },
      { p: [x, 0.52, 0.45], ru: 0.05, rv: 0.076, w: [hu, 1] },
      { p: [x, 0.42, 0.58], ru: 0.04, rv: 0.052, w: [hu, 0.5, hl, 0.5] },
      { p: [x, 0.25, 0.55], ru: 0.034, rv: 0.04, w: [hl, 1] },
      { p: [x, 0.12, 0.5], ru: 0.034, rv: 0.04, w: [hl, 1] },
      { p: [x, 0.058, 0.46], ru: 0.05, rv: 0.07, w: [hl, 1] },
      { p: [x, 0.004, 0.44], ru: 0.044, rv: 0.064, w: [hl, 1] },
    ], { seg: 10, sub: 2, col: limb(sx) });
    for (let k = -1.5; k <= 1.5; k++) {
      B.ellipsoid([x + k * 0.025, 0.035, 0.38 + Math.abs(k) * 0.012], [0.015, 0.03, 0.038], d, [hl, 1], { ws: 6, hs: 4 });
      B.tube([{ p: [x + k * 0.026, 0.045, 0.355 + Math.abs(k) * 0.012], ru: 0.008, rv: 0.01, w: [hl, 1], c: claw }, { p: [x + k * 0.029, 0.006, 0.305 + Math.abs(k) * 0.012], ru: 0.001, rv: 0.001, w: [hl, 1], c: tip }], { u: U, v: V, seg: 4 });
    }
  }
  /* the tail's own length, under its quills */
  B.tube([{ p: [0, 1.0, 0.6], ru: 0.06, rv: 0.065, w: ['hips', 0.5, 'tail', 0.5], c: sad }, { p: [0, 0.98, 0.8], ru: 0.042, rv: 0.042, w: ['tail', 1], c: sad }, { p: [0, 0.95, 0.98], ru: 0.032, rv: 0.032, w: ['tail', 0.5, 'tail2', 0.5], c: qd }, { p: [0, 0.92, 1.2], ru: 0.02, rv: 0.02, w: ['tail2', 1], c: qd }, { p: [0, 0.9, 1.36], ru: 0.004, rv: 0.004, w: ['tail2', 1], c: qd }], { u: U, v: V, seg: 6 });
  /* fur that stands off the hide: a short flat lock, lying along `dir`. Pale and dark ones streak the flank; dark ones feather the back of the thigh. They are what breaks the body's outline */
  const lock = (p, dir, len, w, wide, c0, c1) => {
    const l = Math.hypot(dir[0], dir[1], dir[2]), dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l;
    let ux = dz, uz = -dx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux, at = (t) => [p[0] + dx * len * t, p[1] + dy * len * t - 0.2 * len * t * t, p[2] + dz * len * t];
    B.tube([{ p: at(0), ru: wide, rv: wide * 0.3, w, c: c0 }, { p: at(0.5), ru: wide * 0.8, rv: wide * 0.22, w, c: c1 }, { p: at(1), ru: 0.001, rv: 0.001, w, c: c1 }], { u: [ux, 0, uz], v: [vx, vy, vz], seg: 4, cap: false });
  };
  /* where the trunk's hide is, at `z` along it and `th` round it (0 at the side, a quarter turn at the spine) */
  const hideAt = (z, th, sx) => {
    let i = 1; while (i < TR.length - 1 && TR[i].p[2] > z) i++;
    const a = TR[i - 1], b = TR[i], t = sat((a.p[2] - z) / (a.p[2] - b.p[2])), L = (k, fb) => { const va = a[k] === undefined ? a[fb] : a[k], vb = b[k] === undefined ? b[fb] : b[k]; return va + (vb - va) * t; };
    const s = Math.sin(th), rv = s < 0 ? L('rvF', 'rv') : L('rv', 'rv');
    return { p: [Math.cos(th) * L('ru', 'ru') * sx, a.p[1] + (b.p[1] - a.p[1]) * t + s * rv, z], w: t < 0.5 ? a.w : b.w };
  };
  for (let i = 0; i < 100; i++) {
    const sx = i % 2 ? 1 : -1, z = -0.5 + RC() * 1.06, th = -1.0 + RC() * 1.9, h = hideAt(z, th, sx), low = th < -0.35, r = RC();
    const c0 = low ? mix(pale, f, r * 0.5) : r < 0.1 ? tip : r < 0.5 ? sad : mix(f, hi, RC());
    lock(h.p, [sx * (0.25 + RC() * 0.25), (low ? -0.5 : -0.12) + (RC() - 0.5) * 0.3, 1], 0.07 + RC() * 0.07, h.w, 0.02 + RC() * 0.012, shade(c0, 0.8), c0);
  }
  for (const sx of [1, -1]) {
    /* feathering down the back of each thigh and each forearm, and the fur of the cheek swept back */
    for (let i = 0; i < 9; i++) { const y = 0.5 + i * 0.055 + RC() * 0.02, hu = sx > 0 ? 'hlU' : 'hrU'; lock([0.13 * sx + (RC() - 0.5) * 0.06, y, 0.44 + sat((y - 0.52) / 0.3) * 0.13 - sat((y - 0.8) / 0.2) * 0.02], [sx * (RC() - 0.3) * 0.3, -0.7, 1], 0.1 + RC() * 0.07, [hu, 1], 0.022 + RC() * 0.01, sad, RC() < 0.4 ? pale : f); }
    for (let i = 0; i < 5; i++) { const y = 0.6 + i * 0.05, fu = sx > 0 ? 'flU' : 'frU'; lock([0.13 * sx + (RC() - 0.5) * 0.04, y, -0.13 - sat((y - 0.66) / 0.2) * 0.03], [0, -0.8, 1], 0.07 + RC() * 0.05, [fu, 1], 0.018 + RC() * 0.008, sad, f); }
    for (let i = 0; i < 7; i++) lock([0.09 * sx, 1.33 + i * 0.016, -0.74 + RC() * 0.04], [sx * 0.8, -0.25 + (RC() - 0.5) * 0.4, 1], 0.07 + RC() * 0.05, H, 0.014 + RC() * 0.006, mix(hi, pale, 0.5), pale);
  }
  /* a quill: a flat blade, dark at the root, banded, pale at the point. Its root is the body's and the rest of it its
     crest's, so that a crest turned up lifts its quills off the back while their roots stay in the hide */
  const cq = new THREE.Color(), band = (a, b, t) => cq.set(a).lerp(new THREE.Color(b), t).getHex();
  const quill = (p, dir, len, wRoot, wRest, wide, pal, bend = 0.16) => {
    const l = Math.hypot(dir[0], dir[1], dir[2]), dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l;
    /* across the blade: level, and square to its length */
    let ux = dz, uz = -dx; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux, at = (t) => [p[0] + dx * len * t, p[1] + dy * len * t - bend * len * t * t, p[2] + dz * len * t];
    const c0 = pal ? band(qd, tip, 0.5) : qd, c1 = pal ? tip : band(qd, f, 0.35), c2 = pal ? qd : tip;
    B.tube([{ p: at(0), ru: wide, rv: wide * 0.3, w: wRoot, c: qd }, { p: at(0.3), ru: wide * 1.05, rv: wide * 0.26, w: wRest, c: c0 }, { p: at(0.62), ru: wide * 0.8, rv: wide * 0.2, w: wRest, c: c1 }, { p: at(0.86), ru: wide * 0.45, rv: wide * 0.12, w: wRest, c: c2 }, { p: at(1), ru: 0.001, rv: 0.001, w: wRest, c: tip }], { u: [ux, 0, uz], v: [vx, vy, vz], seg: 4, cap: false });
  };
  /* the cape: rows of quills from the poll to the root of the tail, longest over the loins, swept back along the body */
  const N = 34;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), z = -0.66 + 1.3 * t, ci = CRESTS.findIndex((c) => z < c[2]), [cb, bb] = CRESTS[ci];
    const long = 0.3 + 0.56 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.8), up = 0.5 - 0.22 * t;
    for (const row of [0, 1, -1, 2, -2]) {
      if (Math.abs(row) === 2 && (i % 2 || t < 0.12)) continue;
      const side = row * 0.5, x = side * 0.07 + (R() - 0.5) * 0.02, y = backY(z) - Math.abs(side) * 0.05 - 0.015, len = long * (1 - Math.abs(side) * 0.22) * (0.82 + R() * 0.36);
      const a = up * (1 - Math.abs(side) * 0.45) + (R() - 0.5) * 0.16;
      quill([x, y, z + (R() - 0.5) * 0.03], [side * 0.62 + (R() - 0.5) * 0.1, Math.sin(a), Math.cos(a)], len, [bb, 1], [cb, 1], 0.026 + R() * 0.014, R() < 0.3, 0.1 + R() * 0.14);
      /* and a shorter one under it, so the cape is thick at its root */
      if (row > -2 && row < 2) quill([x * 1.3 + (R() - 0.5) * 0.04, y - 0.02, z + 0.02], [side * 0.9 + (R() - 0.5) * 0.3, Math.sin(a * 0.6), Math.cos(a * 0.6)], len * (0.4 + R() * 0.2), [bb, 1], [cb, 1], 0.028 + R() * 0.012, R() < 0.2, 0.2);
    }
  }
  /* the tail's plume: quills all round it, laid back, longer toward its end */
  for (let i = 0; i < 26; i++) {
    const t = i / 25, z = 0.66 + 0.66 * t, y = 1.0 - 0.09 * t, th = R() * TAU, out = 0.3 + R() * 0.25, w = t < 0.45 ? ['tail', 1] : ['tail2', 1];
    quill([Math.cos(th) * 0.02, y + Math.sin(th) * 0.02, z], [Math.cos(th) * out, Math.sin(th) * out * 0.9 + 0.08, 1], 0.26 + 0.24 * t + R() * 0.1, w, w, 0.022 + R() * 0.012, R() < 0.35);
  }
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  /* a quill is a blade with no thickness to speak of: seen from either side */
  mesh.material.side = THREE.DoubleSide;
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list };
}

// ---- its blows. A `pose` names how the body shows one (StalkerAnim, below)
const RAKE1 = { name: 'rake', pose: 'rake', side: 1, dur: 0.8, hit: [0.5, 0.62], dmg: 0.8, post: 0.8, lunge: [0.38, 0.6, 1.5], sfx: 'swing_light', stop: 0.05, tell: 0.5, range: 2.8, reach: 1.75, arc: 1.0 };
const RAKE2 = { name: 'rake', pose: 'rake', side: -1, dur: 1.05, hit: [0.36, 0.48], dmg: 0.8, post: 0.8, lunge: [0.24, 0.46, 1.1], sfx: 'swing_light', stop: 0.05, tell: 0.36, range: 3.4, reach: 1.75, arc: 1.0 };
const LASH = { name: 'lash', pose: 'lash', dur: 1.3, hit: [0.64, 0.84], dmg: 1.1, post: 1.6, sfx: 'swing_heavy', wind: 'stalker_hiss', stop: 0.07, tell: 0.64, range: 2.8, reach: 2.5, arc: 3.2, big: true, armor: true };
const POUNCE = { name: 'pounce', pose: 'pounce', dur: 1.48, hit: [0.9, 1.36], dmg: 2.0, post: 2.4, lunge: [0.9, 1.36, 10.4], past: 2, hop: 4.6, sfx: 'stalker_shriek', wind: 'stalker_rattle', stop: 0.1, tell: 0.9, range: 10.5, minRange: 4.5, reach: 1.25, arc: 0.75, big: true, heavy: true, unblockable: true, parry: false, armor: true };
const FEINT = { name: 'feint', pose: 'feint', noHit: true, dur: 0.72, lunge: [0.5, 0.64, 1.5], hop: 2.4, wind: 'stalker_hiss' };
/* blown where a pounce lands, for this long, at first and under half its health (that was 0.75 s, and whoever had got
   out of the leap could not walk back to it in the time: it was hit, on the whole, by those it had landed on; one whose
   leap has landed is blown for 0.45 of it; Session 3596); under `RAGE.at` of its health it
   stops circling, and its blows are thrown at `RAGE.rate` of their pace; a spring back, its pace and its length */
export const WIND = [1.05, 1.25], RAGE = { at: 0.5, rate: 1.25, turn: 0.9 }, SPRING = { speed: 9.5, secs: 0.46, hop: 3.4 };
/* how far off it circles, how near a mark may come before it gives ground, and how near before it answers */
const RING = 8.2, SHY = 5.6, CLOSE = 3.3;
/* its quills standing, a blow has to find its way through them: this much of any blow's harm is lost while they are
   up (a leap gathering, the lash, its turn at half its health, and from then on whenever it is not blown). Lying, they
   stop nothing. So what the eye sees is the rule: quills up, wait; quills down, strike */
export const QUILLS = 0.6;
const hide = (f, up) => { f.armor = up ? QUILLS : 0; };
/* The blow that clears one off it (Session 3491; `PARKED`, at the head of this file). It coils: down almost onto its
   belly, bent round on itself, the quills up and the tail lashing from side to side with a rattle, for `hit[0]`
   seconds. Then the whole length of it whips once round, tail last and low, and takes the legs from everyone within
   `r` metres of it: struck (`dmg`), thrown off their feet a short way and left lying (`SWEPT`). Then it is away into
   the dark, as after any blow of its, to come again. The answers: jump it (it passes under anyone `low` metres off
   the ground), roll through it, or be out of its reach. It goes under a guard and cannot be turned. First guesses */
const COIL = { name: 'coil', pose: 'coil', noHit: true, dur: 1.25, hit: [0.8, 0.85], tell: 0.8, r: 2.4, low: 0.3, dmg: 1.7, post: 0, big: true, heavy: true, armor: true, unblockable: true, parry: false, stop: 0.1, wind: 'stalker_rattle' };
/* swept off their feet: a shorter throw than a bear's, as long on the ground */
export const SWEPT = { fling: 5, up: 3.6, lie: 0.85, rise: 1.2 };
export const STALKER_MOVES = { RAKE1, RAKE2, LASH, POUNCE, FEINT, COIL, PARKED, SWEPT };

class StalkerAnim {
  constructor(rig, scale, r = Math.random, of = null) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = scale; this.of = of; rig.root.scale.setScalar(scale);
    this.phase = r(); this.t = r() * 9; this.pitch = 0; this.fl = 0; this.flv = 0; this.hy = 0;
    this.cr = 0; this.hp = 0; this.np = 0; this.br = 0; this.jw = 0; this.rc = 0; this.rr = 0; this.tl = -0.2; this.lift = 0; this.hit = 0; this.side = 1; this.hv = 0; this.spin = 0; this.coil = 0; this.whip = 0;
    this.hipY = this.b.hips.position.y;
  }
  flinch(dx, dz, k = 1) { if (this.rag) return this.rag.kick(dx, dz, k); this.flv += 4 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale'], f = this.of; this.t += dt;
    if (s.mode === 'dead') {
      if (!this.rag) this.rag = Ragdoll.beast(this.rig, s);
      this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
      this.rag.step(dt, s); return;
    }
    this.rag = null;
    const v = Math.hypot(s.vx, s.vz) / sc, run = sat((v - 2) / 3.5);
    if (v > 0.2) this.phase = (this.phase + dt * (1.1 + v * 0.3)) % 1;
    const ph = this.phase * TAU, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const yf = zone.groundAt(s.x + fx * 0.4 * sc, s.z + fz * 0.4 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.4 * sc, s.z - fz * 0.4 * sc, s.y + 1);
    const air = f && !f.grounded;
    this.pitch = damp(this.pitch, air ? 0 : clamp(Math.atan2(yf - yb, 0.8 * sc), -0.5, 0.5), 8, dt);
    /* what the body is asked for: how low it sits, the neck and the head, how far the quills stand, the jaw, the legs
       thrown out before and behind (a leap), the forequarters lifted, a forepaw raised and brought down, the tail */
    let crouch = 0, headP = 0, neckP = 0, tail = -0.15 + Math.sin(this.t * 1.3) * 0.06, snapK = 18, bristle = 0.04, jaw = 0, reach = 0, rear = 0, lift = 0, hit = 0, heave = 0, shiver = 0, spin = 0, coil = 0, whip = 0;
    const A = s.action, sk = f && f.sk, mode = f && sk && f.ai === 'fight' && f.mode === 'move' && !A ? sk.mode : '', rage = !!(sk && sk.rage && f.ai === 'fight');
    if (s.mode === 'stagger') { crouch = 0.3; headP = 0.25; neckP = -1.05; tail = 0.5; jaw = 0.5; heave = 1; snapK = 12; }
    else if (A && (A.def.pose === 'pounce' || A.def.pose === 'feint')) {
      /* the leap: the forequarters go down and the haunches gather, then the whole length of it is thrown out flat,
         and it comes down onto its forelegs. The feint is the same crouch with the quills left lying, and half a leap */
      const d = A.def, t = A.t, L0 = d.lunge[0], L1 = d.lunge[1], real = d.pose === 'pounce';
      const wind = smooth(0, L0 * 0.45, t) * (1 - smooth(L0 - 0.08, L0 + 0.02, t)), fly = smooth(L0 - 0.05, L0 + 0.05, t) * (1 - smooth(L1 - 0.03, L1 + 0.08, t)), land = smooth(L1 - 0.02, L1 + 0.06, t);
      crouch = 0.3 * wind + 0.2 * land; rear = -0.2 * wind + 0.1 * fly - 0.12 * land; neckP = -0.8 * wind - 0.45 * fly - 0.6 * land; headP = 0.5 * wind + 0.4 * fly + 0.2 * land;
      reach = fly * (real ? 1 : 0.5); jaw = (real ? 0.25 : 0.5) * wind + (real ? 1 : 0.4) * fly + 0.4 * land; tail = -0.5 * wind - 0.25 * fly; bristle = real ? 1 : 0.1; shiver = real ? wind : 0; snapK = 26;
    } else if (A && A.def.pose === 'rake') {
      /* a rake: it rises a little off its forelegs, one paw comes up beside the head and is brought down and across */
      const d = A.def, t = A.t, h0 = d.hit[0], h1 = d.hit[1], wind = smooth(0, h0 * 0.55, t) * (1 - smooth(h0 - 0.1, h0, t)), snap = smooth(h0 - 0.1, h0 + 0.02, t) * (1 - smooth(h1, h1 + 0.25, t));
      this.side = d.side; rear = 0.26 * wind + 0.1 * snap; crouch = 0.08 * wind + 0.05 * snap; neckP = -0.25 * wind - 0.5 * snap; headP = 0.25 * wind + 0.3 * snap; jaw = 0.6; bristle = 0.55; lift = wind; hit = snap; tail = -0.3; snapK = 30;
    } else if (A && A.def.pose === 'lash') {
      /* the lash: the tail goes up and the quills stand, it sinks, and the whole body is whirled once round */
      const d = A.def, t = A.t, h0 = d.hit[0], h1 = d.hit[1], wind = smooth(0, h0 * 0.5, t) * (1 - smooth(h0 - 0.1, h0 + 0.05, t));
      spin = smooth(h0 - 0.12, h1 + 0.1, t) * TAU; crouch = 0.16 * wind + 0.06; neckP = -0.6; headP = 0.3; tail = -0.95 * wind - 0.35 * (1 - wind); bristle = 1; shiver = wind; jaw = 0.4; snapK = 26;
    } else if (A && A.def.pose === 'coil') {
      /* the coil (Session 3491): lower than for anything else, bent round on itself with the head looking back along
         its own flank, quills up, the tail lashing wide; then once round, flat, the tail thrown out behind it */
      const d = A.def, t = A.t, h0 = d.hit[0], wind = smooth(0, 0.22, t) * (1 - smooth(h0 - 0.08, h0 + 0.02, t)), go = smooth(h0 - 0.08, h0 + 0.24, t);
      spin = go * TAU; crouch = 0.36 * wind + 0.12 * (1 - wind); neckP = -0.75; headP = 0.4; coil = wind; whip = wind; tail = -0.1 * wind + 0.15 * (1 - wind); bristle = 1; shiver = wind; jaw = 0.5 + 0.5 * go; rear = -0.1 * wind; snapK = 26;
    } else if (mode === 'spring') { reach = 0.75 * (1 - smooth(SPRING.secs * 0.6, SPRING.secs, sk.t)); bristle = 0.7; neckP = -0.4; headP = 0.3; jaw = 0.5; tail = -0.4; snapK = 26; }
    else if (mode === 'winded') { crouch = 0.1; neckP = -1.0; headP = 0.25; jaw = 0.7; heave = 1; tail = 0.45; bristle = 0; snapK = 9; }
    else if (mode === 'turn') { crouch = 0.14; neckP = -0.5; headP = 0.6; jaw = 1; bristle = 1; shiver = 1; tail = -0.9; }
    else if (s.alert) { neckP = -0.62; headP = 0.42; crouch = 0.06; bristle = rage ? 0.85 : 0.38; shiver = rage ? 0.5 : 0; jaw = rage ? 0.45 : 0.12; tail = rage ? -0.6 : -0.05; }
    else if (v < 0.2) { headP = Math.sin(this.t * 0.4) * 0.12; neckP = Math.sin(this.t * 0.23) * 0.06; }
    this.cr = damp(this.cr, crouch, snapK, dt); this.hp = damp(this.hp, headP, snapK, dt); this.np = damp(this.np, neckP, snapK, dt); this.br = damp(this.br, bristle, bristle > this.br ? 9 : 5, dt); this.jw = damp(this.jw, jaw, 14, dt);
    this.rc = damp(this.rc, reach, 24, dt); this.rr = damp(this.rr, rear, snapK, dt); this.tl = damp(this.tl, tail, 10, dt); this.lift = damp(this.lift, lift, 26, dt); this.hit = damp(this.hit, hit, 34, dt); this.hv = damp(this.hv, heave, 5, dt);
    this.spin = spin; this.coil = damp(this.coil, coil, 14, dt); this.whip = damp(this.whip, whip, 12, dt);
    this.flv += (-this.fl * 160 - this.flv * 16) * dt; this.fl += this.flv * dt;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(this.pitch + this.rr, s.yaw + this.spin, 0);
    const gait = 1 - this.rc, breath = Math.sin(this.t * 9.5) * this.hv;
    const bob = Math.sin(ph * 2) * (0.012 + 0.035 * run) * sat(v) * gait;
    b.hips.position.y = this.hipY - this.cr + bob - this.fl * 0.05 + breath * 0.012;
    b.hips.rotation.x = Math.sin(ph) * 0.1 * run * gait - this.fl * 0.2 - this.rc * 0.12; b.spine.rotation.x = -Math.sin(ph) * 0.14 * run * gait + this.cr * 0.5 + breath * 0.03; b.chest.rotation.x = Math.sin(ph + 0.6) * 0.1 * run * gait - this.cr * 0.8 + this.rc * 0.14;
    b.spine.rotation.y = Math.sin(ph) * 0.07 * sat(v) * (1 - run); b.chest.rotation.y = -Math.sin(ph) * 0.05 * sat(v) * (1 - run) - this.side * (this.lift * 0.18 - this.hit * 0.3) + this.coil * 0.55; b.spine.rotation.y += this.coil * 0.5; b.hips.rotation.y = -this.coil * 0.35;
    let ly = 0;
    if (s.look) ly = clamp(angDelta(s.yaw + this.spin, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -1.2, 1.2);
    this.hy = damp(this.hy, this.spin ? 0 : ly, 6, dt);
    b.neck.rotation.set(this.np + this.fl * 0.3 + breath * 0.03, this.hy * 0.5 * (1 - this.coil) + this.coil * 0.6, 0); b.head.rotation.set(this.hp - this.np * 0.55, this.hy * 0.5, 0);
    b.jaw.rotation.x = -this.jw * 0.62;
    b.tail.rotation.x = this.tl + Math.sin(ph) * 0.08 * sat(v); b.tail2.rotation.x = this.tl * 0.5; b.tail.rotation.y = Math.sin(this.t * 2.3) * 0.16 * (1 - this.br) + Math.sin(this.t * 11) * 0.1 * this.br + Math.sin(this.t * 17) * 0.95 * this.whip; b.tail2.rotation.y = Math.sin(this.t * 17 - 1.1) * 0.8 * this.whip;
    /* the quills: each crest stood up by how far they are raised, a wave of it running back along the body, and a shiver */
    for (let i = 0; i < 5; i++) b['c' + (i + 1)].rotation.x = -RAISE[i] * this.br * (0.9 + 0.1 * Math.sin(this.t * 3 - i)) + Math.sin(this.t * 41 + i * 1.7) * 0.035 * shiver * this.br + this.fl * 0.15;
    const amp = (0.42 + 0.42 * run) * sat(v / 0.7) * gait, legs = [['flU', 'flL', 0, 1], ['frU', 'frL', Math.PI * (1 - run) + 0.45 * run, -1], ['hlU', 'hlL', Math.PI, 1], ['hrU', 'hrL', (Math.PI + 0.45) * run, -1]];
    for (const [u, l, off, sd] of legs) {
      const a = ph + off, hind = u[0] === 'h', mine = !hind && sd === this.side;
      b[u].rotation.x = Math.sin(a) * amp + (hind ? this.cr * 2.2 : -this.cr * 1.6) - b.hips.rotation.x * (hind ? 1 : 0) + (hind ? -1.05 : 1.15) * this.rc - (hind ? 0 : this.rr * 0.8) + (mine ? 1.5 * this.lift + 0.75 * this.hit : 0);
      b[l].rotation.x = -Math.max(0, Math.cos(a)) * amp * 1.5 * (hind ? 0.8 : 1) + (hind ? -this.cr * 3.4 : this.cr * 2.6) + (hind ? 0.5 : -0.25) * this.rc + (mine ? -1.45 * this.lift - 0.2 * this.hit : 0);
      if (!hind) b[u].rotation.z = mine ? -sd * (0.3 * this.lift - 0.45 * this.hit) : 0;
    }
    this.root.updateMatrixWorld(true);
  }
}
export { StalkerAnim };

// ---- its mind. `f.sk` is what it is doing when it has no blow in hand: circling, sprung away, blown, turning
const fresh = (f) => ({ mode: 'circle', t: 0, wait: 1.1 + f.turns() * 0.8, n: 0, hp: f.hp, rage: false, acting: null, hits: 0, until: 0, dir: f.strafe, flipT: 1.5, feinted: false, force: null, next: null, plan: null, planT: 0, press: 0, sx: 0, sz: 0, lookT: 0, slow: 0, drew: -9 });
/* a turn of its mind begun: `at` is the clock's time then, which runs on while it reels (its own `t` does not) */
const to = (sk, mode) => { sk.mode = mode; sk.t = 0; sk.at = G.t; sk.begun = false; };
const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt); };
function begin(f, mv, tg, d) {
  if (!f.token()) return null;
  const a = f.startMove(mv); a.rate = f.rate; f.vel.x *= 0.3; f.vel.z *= 0.3; f.lastHeavy = false;
  if (mv.lunge) a.lungeK = mv.past ? 1 : clamp((d - tg.radius - f.radius - (mv.reach || 1.4) * 0.45) / (mv.lunge[2] * f.scale), 0.12, 1);
  if (mv.wind) say(mv.wind, f.pos, 0.95);
  f.sk.acting = a;
  return a;
}
/* blown, it is open (PRESSED, actors/clearing.js; Session 3596) */
function blown() { return !!this.sk && this.sk.mode === 'winded' && !this.act && !sated(this); }
/* the coil's one moment: the sweep, at everyone about it (actors/clearing.js) */
function coiling(f, a) {
  const d = a.def; if (a.did || a.t < d.hit[0]) return; a.did = true;
  say('swing_heavy', f.pos, 1); say('stalker_hiss', f.pos, 1); G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, d.r * f.scale, 0x8a7a5c, 0.35); G.fx?.dust(f.pos, 8);
  a.waved = clearBlow(f, a, f.pos.x, f.pos.z, d.r * f.scale, d, SWEPT) > 0;
}
/* each frame of a blow, before it is advanced (actors/foes.js asks): a leap leaves the ground and comes down again */
export function stalkerActing(f, a, dt, tg) {
  const sk = f.sk || (f.sk = fresh(f)), d = a.def; sk.acting = a; f.wide = blown;
  parking(f, tg, tg ? f.dist(tg) : 99, dt, PARKED);
  if (d === COIL) { coiling(f, a); hide(f, true); return; }
  if (d.noHit && tg && a.t < d.lunge[0] - 0.1) f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn, dt);
  if (d.hop && !a.sprung && a.t + dt * a.rate >= d.lunge[0]) { a.sprung = true; f.grounded = false; f.airT = 0; f.vel.y = d.hop; G.fx?.dust(f.pos, 4); }
  hide(f, d === LASH || (d === POUNCE && a.t < d.lunge[1]));
  if (a.sprung && !a.landed && f.grounded && a.t > d.lunge[0] + 0.05) { a.landed = true; G.fx?.dust(f.pos, 6); say('land', f.pos, 0.8); }
}
/* each frame it is in the fight with no blow in hand and is not reeling. True: it has seen to itself */
export function stalkerMind(f, dt, tg, d) {
  const Z = Zones[f.zone]; if (Z.via && Z.via(f.pos, tg.pos)) return false;
  let sk = f.sk; if (!sk || (sk.rage && f.rate === 1) || (!sk.rage && f.hp >= f.hpMax && sk.hp < f.hpMax)) sk = f.sk = fresh(f); /* put back at its post, it begins again */
  const k = f.k, ux = (tg.pos.x - f.pos.x) / (d || 1), uz = (tg.pos.z - f.pos.z) / (d || 1), R = () => rng('stalk:' + f.id + ':' + S.w.day + ':' + sk.n++);
  const by = sk.by, struck = by === 'hand'; sk.by = null; sk.hp = f.hp; sk.t += dt; f.wide = blown; parking(f, tg, d, dt, PARKED);
  /* the blow that has just ended, or was broken off */
  const a = sk.acting; sk.acting = null;
  if (a) {
    const df = a.def, done = a.t >= df.dur;
    if (done && df === POUNCE) { to(sk, 'winded'); sk.until = WIND[sk.rage ? 1 : 0] * (sated(f) ? 0.45 : 1); sk.hits = 0;   /* one whose leap got its mark is not blown by it for long: a slow blow already on its way finds it gone (Session 3596) */ }
    else if (done && df === RAKE1 && d < RAKE2.range + tg.radius && begin(f, RAKE2, tg, d)) return true;
    else if (by !== 'shot') { to(sk, 'spring'); if (done && df === FEINT) { sk.feinted = true; sk.force = sk.rage || R().chance(0.5) ? 'pounce' : null; } }
  }
  if (struck) { if (sk.mode === 'winded' || sk.mode === 'turn') sk.hits++; else if (sk.mode !== 'spring') to(sk, 'spring'); }
  /* an arrow or a dart that finds it does not send it back: it goes the other way round, and comes sooner */
  if (by === 'shot' && sk.mode !== 'winded' && sk.mode !== 'turn') { sk.wait = Math.min(sk.wait, 0.3); sk.dir = -sk.dir; sk.flipT = 0.5 + f.turns() * 0.4; sk.drew = G.t; }
  if (!sk.rage && f.hp < f.hpMax * RAGE.at) { sk.rage = true; f.rate = RAGE.rate; to(sk, 'turn'); say('stalker_shriek', f.pos, 1); say('stalker_rattle', f.pos, 1); }
  const ta = tg.act && tg.act.def, drawing = !!tg.drawing || !!(ta && (ta.shot || ta.loose !== undefined)); if (drawing) sk.drew = G.t;
  const shot = G.t - sk.drew < 4; /* its mark fights from far off: it does not walk, and does not go long one way */
  if (sk.mode === 'turn') {
    still(f, dt); f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn, dt);
    if (G.t - sk.at >= RAGE.turn) { to(sk, 'hunt'); f.cool = 0; }
  } else if (sk.mode === 'winded') {
    /* blown: it stands where it came down, turned as it landed */
    still(f, dt);
    /* one who has stood over it and cut at it each time it was blown is swept off their feet as it gets its wind (PARKED) */
    if (G.t - sk.at >= sk.until && sk.hits && d < CLOSE && parkedOn(f, PARKED) && begin(f, COIL, tg, d)) { cleared(f); return true; }
    if (G.t - sk.at >= sk.until) { if (sk.hits || d < CLOSE + 0.4) to(sk, 'spring'); else to(sk, sk.rage ? 'hunt' : 'circle'); f.cool = Math.min(f.cool, 0.3); }
  } else if (sk.mode === 'spring') {
    /* away backwards from its mark, off the ground, turning to face it as it goes */
    if (!sk.begun) { sk.begun = true; sk.sx = -ux * SPRING.speed; sk.sz = -uz * SPRING.speed; if (f.grounded) { f.grounded = false; f.airT = 0; f.vel.y = SPRING.hop; G.fx?.dust(f.pos, 3); } }
    const kf = 1 - smooth(SPRING.secs * 0.7, SPRING.secs, sk.t); f.vel.x = sk.sx * kf; f.vel.z = sk.sz * kf; f.yaw = dampAngle(f.yaw, f.yawTo(tg), 16, dt);
    if (sk.t >= SPRING.secs && f.grounded) { to(sk, sk.rage ? 'hunt' : 'circle'); sk.wait = sk.force ? 0.4 : 0.9 + f.turns() * 1.4; f.cool = Math.max(f.cool, 0.35); }
  } else {
    const hunt = sk.mode === 'hunt', reach = d - tg.radius, ready = f.cool <= 0 && !tg.down;   /* one swept off their feet is not leapt at until they are up */
    /* a mark that has come in close is answered, with the paws or the tail; one it means to rake is run at */
    if (ready && reach <= RAKE1.range * 0.93) {
      const front = ux * f.fx + uz * f.fz, lash = front < 0.2 || sk.press >= 2 || R().chance(0.28);
      sk.press = lash ? 0 : sk.press + 1; sk.force = null; sk.plan = null;
      if (clearingDue(f, PARKED) && begin(f, COIL, tg, d)) { cleared(f); return true; }   /* the coil: for one parked on it, and now and then unasked */
      if (begin(f, lash ? LASH : RAKE1, tg, d)) return true;
    }
    const clear = d <= POUNCE.range && d >= POUNCE.minRange;
    let want = null;
    if (hunt) want = ready && clear ? 'pounce' : null;
    else {
      sk.wait -= dt * (shot ? 2 : 1);
      /* what it does next is chosen once, as its wait runs out, and kept until it can be done */
      if (sk.wait <= 0 && !sk.next && sk.plan !== 'dart') { const x = R()(); sk.next = sk.force || (x < 0.5 ? 'pounce' : x < 0.8 && !sk.feinted ? 'feint' : x < 0.8 ? 'pounce' : 'dart'); }
      if (sk.next === 'dart') { sk.plan = 'dart'; sk.planT = 2.2; sk.next = null; sk.wait = 1.2 + f.turns() * 1.5; }
      want = ready && clear ? sk.next : null;
    }
    if (want && Z.sight(f.pos.x, f.pos.y + 1, f.pos.z, tg.pos.x, tg.pos.y + 1, tg.pos.z)) {
      const mv = want === 'feint' ? FEINT : POUNCE;
      if (begin(f, mv, tg, d)) { sk.force = null; sk.next = null; if (mv === POUNCE) sk.feinted = false; sk.wait = 1.4 + f.turns() * 1.8; return true; }
    }
    /* where it goes meanwhile. Hunting, it makes the room for the next leap and never stands; circling, it holds its
       ring, gives ground to one who comes at it, and jinks at its run before a drawn bow */
    let vx, vz, sp;
    if (sk.plan === 'dart' && !hunt) {
      sk.planT -= dt; if (sk.planT <= 0 || struck) sk.plan = null;
      sp = k.run; vx = ux * sp; vz = uz * sp;
    } else {
      const ring = hunt ? 6.5 : RING, press = d < (hunt ? POUNCE.minRange + 0.4 : SHY);
      sk.flipT -= dt; if (sk.flipT <= 0) { sk.dir = -sk.dir; sk.flipT = shot ? 0.45 + f.turns() * 0.6 : 2 + f.turns() * 3; }
      /* it keeps to the side of its mark that hides it from a bow, or that stands higher: looked for twice a second */
      sk.lookT -= dt;
      if (sk.lookT <= 0) {
        sk.lookT = 0.5; const here = Z.groundAt(f.pos.x, f.pos.z, f.pos.y + 1); let best = 0, bd = 0;
        for (const s of [1, -1]) {
          let cx = -ux - uz * 0.8 * s, cz = -uz + ux * 0.8 * s; const cl = Math.hypot(cx, cz); cx = tg.pos.x + cx / cl * ring; cz = tg.pos.z + cz / cl * ring;
          const gy = Z.groundAt(cx, cz, f.pos.y + 3), sc = (shot && !Z.sight(cx, gy + 1, cz, tg.pos.x, tg.pos.y + 1.2, tg.pos.z) ? 3 : 0) + clamp(gy - here, -2, 2);
          if (s === 1) best = sc; else bd = best - sc;
        }
        if (Math.abs(bd) > 0.6) { sk.dir = bd > 0 ? 1 : -1; sk.flipT = Math.max(sk.flipT, 1.2); }
      }
      sp = shot || press || hunt ? k.run : d > ring + 5 ? k.run : k.fight;
      /* it never comes straight on: from far off its way in is a curve */
      const rad = press ? -0.9 : clamp((d - ring) * 0.6, -1, 0.8), tan = Math.sqrt(Math.max(0.15, 1 - rad * rad)) * sk.dir;
      vx = (ux * rad - uz * tan) * sp; vz = (uz * rad + ux * tan) * sp;
      /* held by something solid, it goes the other way round */
      if (Math.hypot(f.vel.x, f.vel.z) < 0.25 * sp) { sk.slow += dt; if (sk.slow > 0.5) { sk.dir = -sk.dir; sk.slow = 0; } } else sk.slow = 0;
    }
    f.vel.x = damp(f.vel.x, vx, 7, dt); f.vel.z = damp(f.vel.z, vz, 7, dt);
    f.yaw = dampAngle(f.yaw, Math.atan2(-vx, -vz), f.turn, dt);
  }
  hide(f, sk.mode === 'turn' || (sk.rage && sk.mode !== 'winded'));
  return true;
}
/* a blow taken (actors/foes.js asks, after the blow has done what a blow does). By hand, on its feet: it does not
   stand to be struck again, and is away almost before the blade is back. An arrow or a dart does not check it at all.
   Blown or staggered it takes blows as anything does */
export function stalkerHurt(f, from, def) {
  const sk = f.sk || (f.sk = fresh(f)), far = !!(def.shot || def.spell || def.word), open = sk.mode === 'winded' || sk.mode === 'turn';
  sk.by = far ? (sk.by === 'hand' ? 'hand' : 'shot') : 'hand';
  /* nor does what is shot at it break its footing: the weight of an arrow or a dart is taken off again */
  if (far) f.post = Math.max(0, f.post - (def.post || 0) * 10 * (from.postK || 1) * (from.postMod ? from.postMod(def) : 1));
  if (f.mode !== 'hurt' || open) return;
  if (far) { f.mode = 'move'; f.mt = 0; } else f.mt = Math.min(f.mt, 0.1);
}
/* the quilled stalker's row (actors/foes.js, KINDS). More to cut through than the Old Wolf and less than the bear; its
   footing breaks under a held blow and two quick ones landed while it cannot spring away, and it is down for less
   time than most (`staggerDur`). It leaves nothing yet:
   what it carries is his to say. `fights`, `acting` and `hurt` are its own (above); `mind` is another kind's word (actors/duelist.js) */
export const STALKER = { hid: (f) => f.ai !== 'fight' /* not shown till then: game/ctx.js, `shown` */, hp: 130, power: 14, posture: 45, staggerDur: 1.5, radius: 0.6, height: 1.65, nose: 1.12, mass: 1.3, scale: 1.2, walk: 1.4, run: 7.8, fight: 5.2, turn: 9, sight: 30, leash: 70, keep: RING, gap: [0.5, 0.9], moves: [RAKE1, LASH, POUNCE], gold: [0, 0], loot: [], idle: 'stand', voice: 'stalker_hiss', cry: 'wolf_yelp', dies: 'stalker_shriek', name: 'Thorn Stalker', fights: stalkerMind, acting: stalkerActing, hurt: stalkerHurt };
