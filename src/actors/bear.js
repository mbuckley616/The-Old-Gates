/* global THREE */
// The bear (backlog 1.14; Session 3397): its body, how it moves, its blows and the mind that orders them, in one file.
// Michael on the first drawing (Session 3356), 23 Dec 2026: "Right animal, draw it again", and "Want to redraw it to
// look more realistic / threatening"; and of the fights, the same day: "More unique enemies, akin in difficulty and
// challenge to the Warden ... I'd like more fights with interesting attack patterns and challenging combat."
// actors/foes.js makes it and runs it as it does every foe; what is the bear's alone is here and reaches that file
// through its row (`BEAR`) and the four calls of `beast`. It stands on its jump-in only until he has seen it.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { canTake, take, hold, hurt, free } from './taken.js';
import { parking, clearingDue, cleared, clearBlow, pressed, answered, traded } from './clearing.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { Ragdoll, BEAST } from './ragdoll.js';
import { Zones } from '../world/collide.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';

/* PARKED ON (Session 3491; actors/clearing.js has the rule and Michael's words): a player is parked on the bear while
   they stand within `within` metres of its hide and have landed a blow on it by hand in the last `swung` seconds.
   `secs` of that, counted on the game's clock and run off at `cools` a second when it stops, and its next choice of a
   blow is the one that clears them off it (`CRASH`, below), not again within `again` seconds. And so that it is
   learned before it is needed, it comes unasked on a seeded roll of `chance` when the bear chooses a blow close in,
   no sooner than `rare` seconds after the last. First guesses */
export const PARKED = { within: 2.2, swung: 1.6, secs: 1.2, cools: 0.5, again: 4, rare: 14, chance: 0.14, knocks: 2, knock: 1.3, keeps: 0.4, earned: 2.5, missed: 2.4, steady: 5, trade: 1.4 };

// ---- the body. After OG-084's Crag Bear and OG-142's two (the one that holds its ground, the alpha): two metres at
// the hump on all fours and three and a half from nose to rump, over three metres reared. The wolf's bone names, so
// the beasts' ragdoll carries it, and a jaw of its own. The shoulders are the highest and heaviest of it, the head is
// carried under them, long, with a real muzzle and a jaw that opens on teeth; the forelegs are columns that end in
// paws a foot wide with five claws as long as a hand. The coat is the whole point of the redraw: some seven hundred
// clumps of hair laid over the hull, each a small ridged spike lying back along the body, long in the mane over the
// hump, in the ruff under the throat and behind the legs (the second pass: broad locks laid flat, a deep brown; see below).
// in the legs and under the belly, a burnt brown above, paler only at the tips along the hump. One eye is blind under
// three old scars, and an ear is torn.
const BEAR_BONES = [
  ['hips', null, 0, 1.3, 0.8], ['spine', 'hips', 0, 1.36, 0.1], ['chest', 'spine', 0, 1.42, -0.62], ['neck', 'chest', 0, 1.34, -1.12], ['head', 'neck', 0, 1.2, -1.5], ['jaw', 'head', 0, 1.04, -1.53],
  ['tail', 'hips', 0, 1.4, 1.3], ['tail2', 'tail', 0, 1.32, 1.4],
  ['flU', 'chest', 0.5, 1.25, -0.75], ['flL', 'flU', 0.5, 0.62, -0.74], ['frU', 'chest', -0.5, 1.25, -0.75], ['frL', 'frU', -0.5, 0.62, -0.74],
  ['hlU', 'hips', 0.44, 1.2, 0.82], ['hlL', 'hlU', 0.44, 0.58, 0.92], ['hrU', 'hips', -0.44, 1.2, 0.82], ['hrL', 'hrU', -0.44, 0.58, 0.92],
];
const _c0 = new THREE.Color(), _c1 = new THREE.Color();
export const mix = (a, b, t) => _c0.set(a).lerp(_c1.set(b), sat(t)).getHex();
export const shade = (c, k) => _c0.set(c).multiplyScalar(k).getHex();
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* one clump of hair: a lock with its root sunk in the hull, lying along `dir`, ridged down its middle and blunt at its
   end. Each face has corners of its own and is lit as it lies, a little toward the hull's own light: corners shared
   between the faces catch the sky's rim on every edge, and a lock reads as a quill */
export function tuft(B, p, n, dir, len, wid, c0, c1, w) {
  let s = cross(dir, n); if (Math.hypot(s[0], s[1], s[2]) < 0.05) s = cross(dir, [0.3, 0.9, 0.2]); s = norm(s);
  const at = (a, b, c) => [p[0] + n[0] * a + s[0] * b + dir[0] * c, p[1] + n[1] * a + s[1] * b + dir[1] * c, p[2] + n[2] * a + s[2] * b + dir[2] * c];
  const q = [at(-0.05, wid, 0), at(-0.05, -wid, 0), at(wid * 0.2, 0, len * 0.45), at(-0.012, wid * 0.62, len * 0.94), at(-0.012, -wid * 0.5, len)], cm = mix(c0, c1, 0.45), col = [c0, c0, cm, c1, c1];
  const mid = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k] + q[4][k]) / 5);
  for (const [a, b, c] of [[0, 2, 3], [2, 4, 3], [2, 1, 4], [1, 0, 4], [0, 3, 4], [0, 1, 2]]) {
    let fn = cross([q[b][0] - q[a][0], q[b][1] - q[a][1], q[b][2] - q[a][2]], [q[c][0] - q[a][0], q[c][1] - q[a][1], q[c][2] - q[a][2]]);
    const out = fn[0] * ((q[a][0] + q[b][0] + q[c][0]) / 3 - mid[0]) + fn[1] * ((q[a][1] + q[b][1] + q[c][1]) / 3 - mid[1]) + fn[2] * ((q[a][2] + q[b][2] + q[c][2]) / 3 - mid[2]);
    const tri = out >= 0 ? [a, b, c] : [a, c, b]; fn = norm(out >= 0 ? fn : [-fn[0], -fn[1], -fn[2]]);
    const base = B.pos.length / 3, lit = norm([fn[0] * 0.12 + n[0] * 0.88, fn[1] * 0.12 + n[1] * 0.88, fn[2] * 0.12 + n[2] * 0.88]);
    for (const i of tri) B.vert(q[i][0], q[i][1], q[i][2], col[i], w);
    B.ind.push(base, base + 1, base + 2); (B.lit = B.lit || []).push([base, lit]);
  }
}
/* `d` laid down on a hull whose normal is `n`: along it, the tip `lift` of its length off the hull */
export const lay = (n, d, lift = 0.04) => { const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; return norm([d[0] - n[0] * (k - lift), d[1] - n[1] * (k - lift), d[2] - n[2] * (k - lift)]); };
/* hair over a tube's rings (the same rings `Builder.tube` sweeps): `n` clumps, between the angles `th` about it, each
   lying along `flow` and lifted `lift` off the hull, `droop` of its length hung down. `col(y)` is the coat there */
export function coat(B, R, rings, o) {
  const u = o.u || [1, 0, 0], v = o.v || [0, 0, 1], th = o.th || [0, TAU], len = o.len, wid = o.wid || 0.06, lift = o.lift ?? 0.04, droop = o.droop || 0;
  const seg = []; let total = 0;
  for (let i = 0; i < rings.length - 1; i++) { const a = rings[i].p, b = rings[i + 1].p, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * (rings[i].ru + rings[i + 1].ru); seg.push(l); total += l; }
  for (let k = 0; k < o.n; k++) {
    let x = R() * total, i = 0; while (i < seg.length - 1 && x > seg[i]) x -= seg[i++];
    const t = R(), a = rings[i], b = rings[i + 1], ang = th[0] + (th[1] - th[0]) * R(), c = Math.cos(ang), s = Math.sin(ang);
    const ru = a.ru + (b.ru - a.ru) * t, rvA = s < 0 && a.rvF !== undefined ? a.rvF : a.rv, rvB = s < 0 && b.rvF !== undefined ? b.rvF : b.rv, rv = rvA + (rvB - rvA) * t;
    const p = [0, 1, 2].map((j) => a.p[j] + (b.p[j] - a.p[j]) * t + u[j] * c * ru + v[j] * s * rv);
    if (o.skip && o.skip(p[0], p[1], p[2])) continue;
    const n = norm([0, 1, 2].map((j) => u[j] * c / ru + v[j] * s / rv)), f = o.flow, fd = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
    const dir = lay(n, [f[0], f[1] - droop, f[2]], lift);
    const [c0, c1] = o.col(p[1], R), w = typeof (t < 0.5 ? a : b).w === 'function' ? (t < 0.5 ? a : b).w(c, s) : (t < 0.5 ? a : b).w;
    tuft(B, p, n, dir, len[0] + (len[1] - len[0]) * R(), wid * (0.75 + R() * 0.5), c0, c1, w);
  }
}
export function buildBear(o = {}) {
  const fur = o.fur || 0x5c3d26, dark = o.dark || 0x2b1c13, tips = o.tips || 0x8e6c42, muzzle = o.muzzle || 0x84623f, nose = 0x0b0807, claw = 0xd2c8ae, clawRoot = 0x4a3a2a, gum = 0x4a1412, tongue = 0x8a3a38, tooth = 0xe2dac0, scar = 0xb39484;
  const B = new Builder(BEAR_BONES), U = [1, 0, 0], V = [0, 1, 0], H = ['head', 1], J = ['jaw', 1], R = rng('bear:coat');
  /* the coat by height: near black low, the body's brown above the elbow, and the tips paler over the hump */
  const body = (y) => mix(dark, fur, (y - 0.25) / 0.95);
  const col = (y, r) => { const k = 0.82 + r() * 0.36, b = shade(body(y), k); return [shade(b, 0.62), y > 1.25 ? mix(shade(b, 1.15), tips, (y - 1.25) / 0.7 * (0.3 + r() * 0.6)) : shade(b, 1.15)]; };
  // the trunk, rump to the root of the neck: deep in the chest, the belly hung lower than the line of the back
  const trunk = [
    { p: [0, 1.14, 1.5], ru: 0.16, rv: 0.18, w: ['hips', 1], c: dark },
    { p: [0, 1.14, 1.36], ru: 0.4, rv: 0.34, w: ['hips', 1], c: body(1.2) },
    { p: [0, 1.14, 0.98], ru: 0.54, rv: 0.44, rvF: 0.4, w: ['hips', 1], c: body(1.3) },
    { p: [0, 1.16, 0.48], ru: 0.55, rv: 0.4, rvF: 0.36, w: ['hips', 0.4, 'spine', 0.6], c: body(1.3) },
    { p: [0, 1.2, -0.04], ru: 0.58, rv: 0.46, rvF: 0.42, w: ['spine', 0.6, 'chest', 0.4], c: body(1.3) },
    { p: [0, 1.26, -0.5], ru: 0.62, rv: 0.62, rvF: 0.5, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.28, -0.86], ru: 0.56, rv: 0.56, rvF: 0.5, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.26, -1.12], ru: 0.42, rv: 0.4, w: ['chest', 0.5, 'neck', 0.5], c: body(1.25) },
    { p: [0, 1.22, -1.34], ru: 0.36, rv: 0.34, w: ['neck', 0.6, 'head', 0.4], c: body(1.25) },
    { p: [0, 1.2, -1.5], ru: 0.34, rv: 0.33, w: H, c: body(1.25) },
  ];
  B.tube(trunk, { u: U, v: V, seg: 14 });
  /* the hump over the shoulders, and the back falling away from it */
  const humpC = (x, y) => mix(body(1.4), tips, (y - 1.6) / 1.4);
  B.ellipsoid([0, 1.58, -0.5], [0.56, 0.5, 0.8], humpC, ['chest', 1], { ws: 12, hs: 7 });
  B.ellipsoid([0, 1.46, 0.2], [0.5, 0.24, 0.6], humpC, ['spine', 0.6, 'chest', 0.4], { ws: 12, hs: 6 });
  /* the ruff: a mass of hair under the throat and down the front of the chest */
  B.ellipsoid([0, 1.0, -1.1], [0.3, 0.24, 0.3], body(0.95), ['chest', 0.4, 'neck', 0.6], { ws: 10, hs: 6 });
  /* (drawn a third broader and deeper than the numbers below, about the poll: `big`) */
  const big = (x, y, z) => [x * 1.36, 1.2 + (y - 1.2) * 1.36, -1.42 + (z + 1.42) * 1.14]; B.xf = big;
  // the head: a broad skull, a brow, a long muzzle that is only the upper jaw, so that the lower one can fall open
  const skull = body(1.25), HEAD = [
    { p: [0, 1.2, -1.42], ru: 0.31, rv: 0.3, w: H, c: skull },
    { p: [0, 1.2, -1.6], ru: 0.3, rv: 0.28, w: H, c: skull },
    { p: [0, 1.15, -1.72], ru: 0.24, rv: 0.25, rvF: 0.12, w: H, c: mix(skull, muzzle, 0.3) },
    { p: [0, 1.06, -1.82], ru: 0.18, rv: 0.2, rvF: 0.06, w: H, c: mix(skull, muzzle, 0.8) },
    { p: [0, 1.05, -1.98], ru: 0.165, rv: 0.19, rvF: 0.055, w: H, c: muzzle },
    { p: [0, 1.05, -2.1], ru: 0.145, rv: 0.165, rvF: 0.05, w: H, c: muzzle },
    { p: [0, 1.06, -2.17], ru: 0.1, rv: 0.12, rvF: 0.02, w: H, c: shade(muzzle, 0.8), capC: shade(muzzle, 0.7) },
  ];
  B.tube(HEAD, { u: U, v: V, seg: 12 });
  const onHead = (z, ang) => { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1].p[2] > z) i++; const a = HEAD[i], b = HEAD[i + 1], t = sat((z - a.p[2]) / (b.p[2] - a.p[2])), ru = a.ru + (b.ru - a.ru) * t, rv = a.rv + (b.rv - a.rv) * t, y = a.p[1] + (b.p[1] - a.p[1]) * t; return [Math.cos(ang) * (ru + 0.004), y + Math.sin(ang) * (rv + 0.004), z]; };
  B.ellipsoid([0, 1.16, -2.17], [0.058, 0.045, 0.04], nose, H, { ws: 8, hs: 5 });                      /* the nose */
  B.box([0, 1.035, -1.93], [0.115, 0.012, 0.2], gum, H);                                                /* the roof of the mouth */
  /* the lower jaw, on a bone of its own, hinged under the ear: its floor, the tongue, and the teeth it carries */
  B.tube([
    { p: [0, 1.04, -1.5], ru: 0.24, rv: 0.04, rvF: 0.16, w: ['head', 0.6, 'jaw', 0.4], c: shade(skull, 0.8) },
    { p: [0, 1.02, -1.74], ru: 0.17, rv: 0.02, rvF: 0.11, w: J, c: shade(skull, 0.7) },
    { p: [0, 1.01, -1.96], ru: 0.135, rv: 0.02, rvF: 0.075, w: J, c: shade(muzzle, 0.6) },
    { p: [0, 1.01, -2.09], ru: 0.095, rv: 0.02, rvF: 0.05, w: J, c: shade(muzzle, 0.55) },
  ], { u: U, v: V, seg: 10 });
  B.box([0, 1.028, -1.9], [0.095, 0.006, 0.19], gum, J); B.ellipsoid([0, 1.035, -1.9], [0.06, 0.018, 0.17], tongue, J, { ws: 6, hs: 4 });
  const fang = (x, y, z, l, r, w, dy) => B.tube([{ p: [x, y, z], ru: r, rv: r, w, c: tooth }, { p: [x * 1.02, y + dy * l * 0.6, z - 0.012], ru: r * 0.6, rv: r * 0.6, w, c: tooth }, { p: [x * 1.03, y + dy * l, z - 0.02], ru: 0.003, rv: 0.003, w, c: tooth }], { u: U, v: [0, 0, 1], seg: 5 });
  for (const sx of [1, -1]) {
    fang(0.095 * sx, 1.03, -2.05, 0.08, 0.023, H, -1); fang(0.066 * sx, 1.03, -1.99, 0.085, 0.018, J, 1);
    for (let k = 0; k < 3; k++) { fang((0.016 + k * 0.024) * sx, 1.035, -2.13 + k * 0.012, 0.022, 0.009, H, -1); fang((0.014 + k * 0.021) * sx, 1.025, -2.07 + k * 0.01, 0.02, 0.008, J, 1); }
    for (let k = 0; k < 3; k++) { fang((0.1 + k * 0.004) * sx, 1.035, -1.93 + k * 0.06, 0.026, 0.014, H, -1); fang((0.075 + k * 0.006) * sx, 1.025, -1.88 + k * 0.06, 0.024, 0.013, J, 1); }
    /* a cheek of long hair, a small round ear (the near one torn), an eye set small and deep under the brow */
    B.ellipsoid([0.25 * sx, 1.1, -1.46], [0.15, 0.24, 0.2], shade(skull, 0.9), H, { ws: 8, hs: 5 });
    B.ellipsoid([0.24 * sx, 1.47, -1.42], [0.1, 0.1, 0.05], shade(skull, 0.85), H, { ws: 8, hs: 6, keep: sx > 0 ? (x, y) => !(y > 1.74 && x > 0.32) : null });
    B.ellipsoid([0.24 * sx, 1.46, -1.45], [0.055, 0.06, 0.02], 0x2a1a12, H, { ws: 6, hs: 4 });
    { const e = onHead(-1.735, 0.72); B.ellipsoid([e[0] * sx, e[1] + 0.03, e[2] + 0.02], [0.05, 0.022, 0.05], shade(skull, 0.7), H, { ws: 6, hs: 4 }); B.ellipsoid([(e[0] - 0.006) * sx, e[1], e[2]], [0.02, 0.018, 0.018], sx > 0 ? 0x6e695f : 0x070504, H, { ws: 6, hs: 4 }); if (sx < 0) B.box([-(e[0] + 0.01), e[1] + 0.006, e[2] - 0.012], [0.004, 0.004, 0.003], 0xd8d0bc, H); }
  }
  /* three old scars from the forehead down over the near eye onto the muzzle, laid on the head's own surface */
  for (let k = 0; k < 3; k++) B.tube([0, 1, 2, 3, 4].map((i) => ({ p: onHead(-1.56 - k * 0.05 - i * 0.075, 1.2 - i * 0.2 - k * 0.04), ru: i % 4 ? 0.008 : 0.002, rv: i % 4 ? 0.017 : 0.004, w: H, c: scar })), { u: [0.5, 0.86, 0], v: [0, 0, 1], seg: 4 });
  B.xf = null;
  /* a stub of a tail */
  B.ellipsoid([0, 1.34, 1.46], [0.09, 0.1, 0.09], dark, ['tail', 1], { ws: 6, hs: 4 });
  const legs = [];
  for (const sx of [1, -1]) {
    const fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL', x = 0.5 * sx, xh = 0.44 * sx;
    /* a foreleg: the shoulder is a slab of muscle set on the side of the chest, the arm under it as thick as a man */
    const fore = [
      { p: [0.34 * sx, 1.84, -0.66], ru: 0.14, rv: 0.3, w: ['chest', 1], c: body(1.5) },
      { p: [0.43 * sx, 1.6, -0.7], ru: 0.27, rv: 0.46, w: ['chest', 0.75, fu, 0.25], c: body(1.4) },
      { p: [0.53 * sx, 1.24, -0.75], ru: 0.312, rv: 0.396, w: ['chest', 0.3, fu, 0.7], c: body(1.2) },
      { p: [0.52 * sx, 0.9, -0.74], ru: 0.252, rv: 0.3, w: [fu, 1], c: body(0.9) },
      { p: [x, 0.62, -0.74], ru: 0.216, rv: 0.24, w: [fu, 0.5, fl, 0.5], c: body(0.7) },
      { p: [x, 0.3, -0.76], ru: 0.192, rv: 0.204, w: [fl, 1], c: dark },
      { p: [x, 0.11, -0.84], ru: 0.228, rv: 0.3, w: [fl, 1], c: dark },
      { p: [x, 0, -0.86], ru: 0.216, rv: 0.288, w: [fl, 1], c: shade(dark, 0.8) },
    ];
    B.tube(fore, { seg: 10 }); legs.push([fore, 60, [0.16, 0.26]]);
    for (let k = 0; k < 5; k++) {
      const cx = x + (k - 2) * 0.075, cz = -1.07 + Math.abs(k - 2) * 0.03;
      B.ellipsoid([cx, 0.07, cz + 0.02], [0.045, 0.06, 0.07], shade(dark, 0.85), [fl, 1], { ws: 6, hs: 4 });
      B.tube([{ p: [cx, 0.085, cz - 0.02], ru: 0.02, rv: 0.024, w: [fl, 1], c: clawRoot }, { p: [cx, 0.075, cz - 0.1], ru: 0.014, rv: 0.016, w: [fl, 1], c: claw }, { p: [cx, 0.03, cz - 0.17], ru: 0.008, rv: 0.009, w: [fl, 1], c: claw }, { p: [cx, 0, cz - 0.2], ru: 0.002, rv: 0.002, w: [fl, 1], c: claw }], { u: U, v: V, seg: 5 });
    }
    /* a hind leg: a heavy haunch, the hock low, the foot set down flat its whole length */
    const hind = [
      { p: [0.32 * sx, 1.62, 0.84], ru: 0.14, rv: 0.3, w: ['hips', 1], c: body(1.4) },
      { p: [0.41 * sx, 1.42, 0.82], ru: 0.3, rv: 0.48, w: ['hips', 0.7, hu, 0.3], c: body(1.3) },
      { p: [0.46 * sx, 1.08, 0.84], ru: 0.31, rv: 0.414, w: ['hips', 0.25, hu, 0.75], c: body(1.1) },
      { p: [0.45 * sx, 0.8, 0.88], ru: 0.241, rv: 0.287, w: [hu, 1], c: body(0.85) },
      { p: [xh, 0.58, 0.92], ru: 0.196, rv: 0.218, w: [hu, 0.5, hl, 0.5], c: body(0.7) },
      { p: [xh, 0.28, 0.9], ru: 0.172, rv: 0.184, w: [hl, 1], c: dark },
      { p: [xh, 0.1, 0.78], ru: 0.196, rv: 0.322, w: [hl, 1], c: dark },
      { p: [xh, 0, 0.76], ru: 0.184, rv: 0.31, w: [hl, 1], c: shade(dark, 0.8) },
    ];
    B.tube(hind, { seg: 10 }); legs.push([hind, 50, [0.15, 0.24]]);
    for (let k = 0; k < 5; k++) { const cx = xh + (k - 2) * 0.062; B.tube([{ p: [cx, 0.06, 0.52], ru: 0.016, rv: 0.02, w: [hl, 1], c: clawRoot }, { p: [cx, 0.04, 0.44], ru: 0.01, rv: 0.012, w: [hl, 1], c: claw }, { p: [cx, 0, 0.39], ru: 0.002, rv: 0.002, w: [hl, 1], c: claw }], { u: U, v: V, seg: 5 }); }
  }
  // ---- the coat. Along the body the hair lies back and hangs; down a leg it hangs, longest behind it
  const back = [0, 0, 1], down = [0, -1, 0];
  coat(B, R, trunk.slice(1, 8), { u: U, v: V, n: 170, th: [0.15, Math.PI - 0.15], len: [0.2, 0.32], wid: 0.17, lift: 0.04, droop: 0.25, flow: back, col });   /* the back and the sides */
  coat(B, R, trunk.slice(1, 8), { u: U, v: V, n: 100, th: [-0.5, 0.35], len: [0.24, 0.36], wid: 0.16, lift: 0.05, droop: 0.6, flow: back, col });
  coat(B, R, trunk.slice(1, 8), { u: U, v: V, n: 100, th: [Math.PI - 0.35, Math.PI + 0.5], len: [0.24, 0.36], wid: 0.16, lift: 0.05, droop: 0.6, flow: back, col });
  coat(B, R, trunk.slice(1, 8), { u: U, v: V, n: 50, th: [Math.PI + 0.5, TAU - 0.5], len: [0.14, 0.22], wid: 0.12, lift: 0.04, droop: 1.2, flow: back, col });      /* the belly's fringe */
  coat(B, R, trunk.slice(0, 2), { u: U, v: V, n: 26, th: [0, TAU], len: [0.16, 0.26], wid: 0.14, lift: 0.04, droop: 0.5, flow: back, col });
  coat(B, R, trunk.slice(7), { u: U, v: V, n: 60, th: [0, TAU], len: [0.18, 0.28], wid: 0.13, lift: 0.05, droop: 0.35, flow: back, col });                             /* the neck */
  B.xf = big; coat(B, R, HEAD.slice(0, 3), { u: U, v: V, n: 46, th: [0.2, Math.PI - 0.2], len: [0.1, 0.16], wid: 0.08, lift: 0.04, droop: 0.05, flow: back, col: (y, r) => { const c = shade(skull, 0.8 + r() * 0.3); return [shade(c, 0.85), c]; } }); B.xf = null;
  for (const [rings, n, len] of legs) {
    coat(B, R, rings.slice(0, 6), { n, th: [0, TAU], len, wid: 0.12, lift: 0.03, droop: 0.1, flow: down, col });
    coat(B, R, rings.slice(2, 6), { n: 10, th: [0.9, 2.2], len: [0.2, 0.3], wid: 0.11, lift: 0.12, droop: 0.4, flow: down, col });                                 /* the feathering behind */
  }
  /* the mane: a crest of long clumps from the poll over the hump and down the back, and the hump's own shag */
  const spineY = (z) => (z < -1.12 ? 1.53 + (z + 1.5) * 0.33 : 1.58 + 0.5 * Math.sqrt(Math.max(0, 1 - ((z + 0.5) / 0.8) ** 2)));
  for (let k = 0; k < 30; k++) {
    const z = -1.5 + k * 0.05 + R() * 0.03, x = (R() - 0.5) * 0.24, y = Math.max(spineY(z), 1.62) - Math.abs(x) * 0.3 - 0.02, w = z < -1.1 ? ['neck', 0.6, 'head', 0.4] : ['chest', 1], big = z > -1.0 ? 1 : 0.7, n = norm([x * 1.2, 1, 0]);
    const c = shade(mix(body(1.4), tips, 0.35 + R() * 0.5), 0.85 + R() * 0.3);
    tuft(B, [x, y, z], n, lay(n, [x * 0.8, 0, 1], 0.14), (0.24 + R() * 0.14) * big, 0.15 * big, shade(c, 0.65), c, w);
  }
  for (let k = 0; k < 170; k++) {
    const m = k < 115 ? [0.56, 1.58, 0.5, -0.5, 0.8] : [0.5, 1.46, 0.24, 0.2, 0.6], a = R() * TAU, ph = 0.1 + R() * 1.1, n = [Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)], p = [n[0] * m[0], m[1] + n[1] * m[2], m[3] + n[2] * m[4]];
    const c = shade(mix(body(1.4), tips, sat((p[1] - 1.55) / 0.5) * (0.25 + R() * 0.5)), 0.85 + R() * 0.3), hn = norm([n[0] / m[0], n[1] / m[2], n[2] / m[4]]);
    tuft(B, p, hn, lay(hn, [n[0] * 0.3, -0.3, 0.95], 0.06), 0.22 + R() * 0.14, 0.17, shade(c, 0.62), c, k < 115 ? ['chest', 1] : ['spine', 0.6, 'chest', 0.4]);
  }
  /* the ruff's long hair, hung from the jaw's corners to the breast; and the cheeks' */
  for (let k = 0; k < 44; k++) {
    const a = R() * TAU, ph = 0.9 + R() * 1.7, n = [Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)], p = [n[0] * 0.3, 1.0 + n[1] * 0.24, -1.1 + n[2] * 0.3];
    const c = shade(body(p[1] + 0.2), 0.8 + R() * 0.35);
    tuft(B, p, n, lay(n, [n[0] * 0.3, -1, 0.4], 0.08), 0.18 + R() * 0.14, 0.11, shade(c, 0.65), shade(c, 1.15), ['chest', 0.4, 'neck', 0.6]);
  }
  B.xf = big;
  for (const sx of [1, -1]) for (let k = 0; k < 16; k++) {
    const a = R() * Math.PI - Math.PI / 2, ph = 0.5 + R() * 2.2, n = [Math.sin(ph) * Math.cos(a) * sx, Math.cos(ph), Math.sin(ph) * Math.sin(a)], p = [0.25 * sx + n[0] * 0.15, 1.1 + n[1] * 0.24, -1.46 + n[2] * 0.2];
    const c = shade(skull, 0.8 + R() * 0.35);
    tuft(B, p, n, lay(n, [sx * 0.3, -0.6, 0.7], 0.06), 0.12 + R() * 0.1, 0.09, shade(c, 0.7), shade(c, 1.15), H);
  }
  B.xf = null;
  const geo = B.geometry(), nor = geo.attributes.normal;
  for (const [at, v] of B.lit) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]);
  const skel = makeSkeleton(BEAR_BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list };
}
/* limp, it is the beasts' ragdoll with a bear's girth: the trunk's points as thick as the trunk, so that it lies on
   the grass and not half in it */
const GIRTH = { hp: 0.44, sp: 0.46, cp: 0.5, kl: 0.2, hl: 0.24, hr: 0.24, fl: 0.24, fr: 0.24, nk: 0.32, hd: 0.27, ns: 0.11, t1: 0.1, t2: 0.08, te: 0.05, flk: 0.16, flf: 0.15, frk: 0.16, frf: 0.15, hlk: 0.16, hlf: 0.15, hrk: 0.16, hrf: 0.15 };
const RAG = { ...BEAST, size: 1.3, pts: BEAST.pts.map(([n, bone, off, r, m]) => [n, bone, n === 'ns' ? [0, -0.1, -0.6] : n === 'kl' ? [0, -0.3, 0] : off, GIRTH[n] || r, m * 3]) };

// ---- how it moves. Its own: a bear walks one foot at a time with its shoulders rolling, gallops in bounds, and
// stands up. Every blow has a shape of its own before it comes, which is how it is told apart from the others
const KEYS = ['rear', 'crouch', 'front', 'nx', 'hx', 'hy', 'hz', 'jaw', 'cy', 'cz', 'ax0', 'ax1', 'az0', 'az1', 'al0', 'al1', 'shake', 'hop', 'hl'];
const REAR = 1.18;
export class BearAnim {
  constructor(rig, scale, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = scale; rig.root.scale.setScalar(scale);
    this.phase = r(); this.t = r() * 9; this.pitch = 0; this.fl = 0; this.flv = 0; this.look = 0; this.s = null; this.at = 'jaw';
    this.p = {}; this.q = {}; for (const k of KEYS) this.p[k] = this.q[k] = 0;
    this.hip = this.b.hips.position.clone();
  }
  flinch(dx, dz, k = 1) { if (this.rag) return this.rag.kick(dx, dz, k); this.flv += 2.6 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  paw(i, out) { return out.set(0, -0.56, -0.2).applyMatrix4(this.b[i ? 'frL' : 'flL'].matrixWorld); }
  /* where the blow in hand is told (actors/foes.js, `tell`): at the paw that is coming, between the two, or at the jaw */
  hand(side, out) {
    if (this.at === 'jaw') return out.set(0, -0.1, -0.55).applyMatrix4(this.b.head.matrixWorld);
    if (this.at === 'both') { this.paw(0, out); const x = out.x, y = out.y, z = out.z; this.paw(1, out); return out.set((out.x + x) / 2, (out.y + y) / 2, (out.z + z) / 2); }
    return this.paw(this.at, out);
  }
  /* where its paws come down: the middle of the wave a slam sends through the ground (`quake`) */
  blade(a, b) { const s = this.s; if (!s) return false; b.set(s.x - Math.sin(s.yaw) * 1.7 * this.sc, s.y, s.z - Math.cos(s.yaw) * 1.7 * this.sc); if (a !== b) a.copy(b); return true; }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale']; this.t += dt; this.s = s;
    if (s.mode === 'dead') {
      if (!this.rag) this.rag = new Ragdoll(this.rig, s, RAG);
      this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
      this.rag.step(dt, s); return;
    }
    if (this.rag) { this.rag = null; for (const k in b) b[k].rotation.set(0, 0, 0); }
    /* `gal`: flat out (Session 3442). A run is not the walk sped up: the strides get long, not quick (2.6 a second at
       most, four metres each at its fastest), the back bends and opens, the forefeet reach together and the hind feet
       come up under the chest, there is a moment with nothing on the ground, and the head is carried low and still */
    const v = Math.hypot(s.vx, s.vz) / sc, run = sat((v - 2.4) / 3), gal = sat((v - 6.5) / 3), moving = sat(v / 0.6);
    if (v > 0.15) this.phase = (this.phase + dt * Math.min(0.55 + v * 0.24, 2.35 + 0.25 * gal)) % 1;
    const ph = this.phase * TAU, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), T = this.t;
    const yf = zone.groundAt(s.x + fx * 0.75 * sc, s.z + fz * 0.75 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.8 * sc, s.z - fz * 0.8 * sc, s.y + 1);
    this.pitch = damp(this.pitch, clamp(Math.atan2(yf - yb, 1.55 * sc), -0.45, 0.45), 6, dt);
    const q = this.q; for (const k of KEYS) q[k] = 0;
    let K = 7; this.at = 'jaw';
    const A = s.action, d = A && A.def, t = A ? A.t : 0, up = (a, c) => smooth(a, c, t);
    if (s.mode === 'stagger') { q.crouch = 0.24; q.front = -0.16; q.nx = -0.55; q.hx = -0.25; q.cz = Math.sin(T * 2.4) * 0.07; q.jaw = 0.3 + Math.sin(T * 7) * 0.12; K = 8; }
    else if (d && d.pose === 'roar') {
      /* up onto its hind legs, the forepaws hung wide, and the head thrown forward with the jaws open */
      const r = up(0.08, 0.6) * (1 - up(d.dur - 0.6, d.dur - 0.12)), j = up(0.5, 0.72) * (1 - up(d.dur - 0.75, d.dur - 0.5));
      q.rear = r; q.jaw = j; q.hx = 0.3 * j; q.nx = 0.12 * j; q.ax0 = q.ax1 = 0.85 * r; q.az0 = 0.5 * r; q.az1 = -0.5 * r; q.al0 = q.al1 = -0.55 * r; q.shake = j; K = 9;
    } else if (d && d.pose === 'rage') {
      /* on all fours: the head low and out, the jaws wide, one paw brought down on the ground */
      const j = up(0.2, 0.42) * (1 - up(d.dur - 0.45, d.dur - 0.2)), st = up(0.05, 0.3) * (1 - up(0.42, 0.5));
      q.front = -0.1 * j; q.crouch = 0.1 * j; q.nx = -0.3 * j; q.hx = 0.5 * j; q.jaw = j; q.ax0 = 0.95 * st; q.al0 = -1.1 * st; q.shake = j; K = 14;
    } else if (d && d.pose === 'swipe') {
      /* half up, one paw carried out wide and back at the height of a man's head, then across. `side` is the paw */
      const i = d.side, sg = i ? -1 : 1, h0 = d.hit[0], h1 = d.hit[1], wind = up(0, h0 * 0.5), go = up(h0 - 0.15, h0 + 0.03), rec = up(h1 + 0.05, h1 + 0.5), lift = wind * (1 - up(h1, h1 + 0.45));
      q.rear = 0.3 * lift; q['ax' + i] = 1.55 * wind * (1 - go) + 1.2 * go * (1 - rec); q['az' + i] = sg * (1.05 * wind * (1 - go) - 0.6 * go * (1 - rec)); q['al' + i] = -1.0 * wind * (1 - go) - 0.15 * go * (1 - rec);
      q['ax' + (1 - i)] = 0.45 * lift; q['al' + (1 - i)] = -0.9 * lift;
      q.cy = -sg * 0.42 * wind * (1 - go) + sg * 0.5 * go * (1 - rec); q.cz = -sg * 0.12 * wind * (1 - go) + sg * 0.14 * go * (1 - rec); q.jaw = 0.45 * wind * (1 - rec); q.hx = 0.08; K = 22; this.at = i;
    } else if (d && d.pose === 'bite') {
      /* the head drawn back and cocked over, the jaws open; then the whole neck thrown out and the jaws shut */
      const h0 = d.hit[0], h1 = d.hit[1], wind = up(0.04, h0 * 0.6) * (1 - up(h0 - 0.1, h0)), snap = up(h0 - 0.1, h0 + 0.02) * (1 - up(h1, h1 + 0.35));
      q.crouch = 0.15 * wind; q.front = -0.1 * wind - 0.08 * snap; q.nx = 0.34 * wind - 0.2 * snap; q.hx = 0.2 * wind + 0.16 * snap; q.hz = 0.45 * wind; q.jaw = up(0.06, h0 * 0.5) * (1 - up(h0, h0 + 0.07)); K = 26;
    } else if (d && d.pose === 'charge') {
      /* the head goes down between the shoulders and a forepaw tears at the ground; it runs with the head still down,
         and after it stands blowing */
      const L = d.lunge, end = d.land !== undefined ? d.land + 0.3 : L[1], down = up(0.05, L[0] * 0.6) * (1 - up(end + 0.25, end + 0.85)), go = up(L[0] - 0.06, L[0] + 0.06) * (1 - up(L[1] - 0.04, L[1] + 0.1)), blown = up(end, end + 0.2) * (1 - up(d.dur - 0.3, d.dur)), pre = down * (1 - go) * (1 - blown) * (t < L[0] ? 1 : 0);
      q.crouch = 0.18 * down * (1 - go) + 0.05 * go + Math.sin(T * 9) * 0.03 * blown; q.front = -0.08 * down; q.nx = -0.5 * down; q.hx = 0.22 * down + 0.2 * go; q.jaw = 0.25 * down + (0.3 + Math.sin(T * 9) * 0.15) * blown;
      q.ax0 = (0.5 + 0.5 * Math.sin(t * 12)) * 0.75 * pre; q.al0 = -(0.5 + 0.5 * Math.sin(t * 12 + 1.2)) * 0.9 * pre; K = 14;
      /* and the run ends in a leap (Session 3420): it sits back on its haunches with its forepaws gathered under it
         and its head low and level, a held moment; then it is in the air, forepaws thrown out ahead and the jaws wide;
         and it comes down on them. Missed, it stands blowing where it landed */
      if (d.gather !== undefined && t >= d.gather - 0.08) {
        const g = up(d.gather - 0.08, d.gather + 0.22) * (1 - up(d.leap - 0.05, d.leap + 0.08)), fl = up(d.leap - 0.04, d.leap + 0.1) * (1 - up(d.land - 0.07, d.land + 0.03)), dn = up(d.land - 0.05, d.land + 0.04) * (1 - up(d.land + 0.3, d.land + 0.8));
        const air = sat((t - d.leap) / (d.land - d.leap)), w = Math.min(1, g + fl + dn), mix = (k, v) => { q[k] += (v - q[k]) * w; };
        mix('crouch', 0.3 * g + 0.2 * dn); mix('rear', 0.16 * g + 0.34 * fl * (1 - air) - 0.1 * fl * air); mix('front', -0.12 * g - 0.16 * dn); mix('nx', -0.3 * g + 0.1 * fl - 0.4 * dn); mix('hx', 0.3 * g + 0.2 * fl + 0.3 * dn);
        mix('jaw', 0.2 * g + fl + 0.5 * dn); mix('ax0', -0.5 * g + 1.5 * fl); mix('ax1', -0.5 * g + 1.5 * fl); mix('al0', -0.9 * g - 0.35 * fl); mix('al1', -0.9 * g - 0.35 * fl); mix('az0', 0.2 * fl); mix('az1', -0.2 * fl); q.hl = 0.9 * fl;
        q.hop = t >= d.leap && t < d.land ? 4 * air * (1 - air) * (d.high || 0.5) : 0; if (w > 0.02) K = fl > 0.02 || dn > 0.02 ? 26 : 16;
      }
    } else if (d && d.pose === 'maul') {
      /* over the one it has borne down: forepaws planted either side, the head hung low over them; each bite the head
         is drawn up and back, then driven down with the jaws shut on them and shaken; then it steps back off */
      const off = up(d.off, d.off + 0.4); let bite = 0, wind = 0;
      for (const bt of d.bites) { wind = Math.max(wind, up(bt - 0.42, bt - 0.12) * (1 - up(bt - 0.08, bt))); bite = Math.max(bite, up(bt - 0.08, bt) * (1 - up(bt + 0.16, bt + 0.34))); }
      const on = 1 - off;
      q.crouch = (0.16 + 0.1 * bite) * on; q.front = (-0.2 - 0.14 * bite + 0.1 * wind) * on; q.nx = (-0.5 - 0.35 * bite + 0.4 * wind) * on; q.hx = (0.45 + 0.3 * bite - 0.25 * wind) * on;
      q.jaw = (0.25 + 0.75 * wind) * (1 - bite) * on + 0.15 * off; q.hz = Math.sin(T * 26) * 0.3 * bite; q.shake = bite; q.ax0 = q.ax1 = 0.25 * on; q.az0 = 0.22 * on; q.az1 = -0.22 * on; K = bite > 0.02 ? 30 : 13;
    } else if (d && d.pose === 'slam') {
      /* all the way up, both paws over its head, a held moment; then its whole weight comes down on them */
      const h0 = d.hit[0], rise = up(0.05, 0.62), fall = up(h0 - 0.18, h0), rest = up(d.dur - 0.7, d.dur), high = rise * (1 - fall), low = fall * (1 - rest);
      q.rear = high; q.ax0 = q.ax1 = 2.55 * high + 0.3 * low; q.az0 = 0.32 * high; q.az1 = -0.32 * high; q.al0 = q.al1 = -0.35 * high;
      q.jaw = 0.9 * high + (0.3 + Math.sin(T * 8) * 0.12) * low; q.hx = 0.25 * high + 0.1 * low; q.front = -0.2 * low; q.nx = -0.42 * low; q.crouch = (0.14 + Math.sin(T * 8) * 0.02) * low; K = fall > 0.02 && rest < 0.5 ? 30 : 11; this.at = 'both';
    } else if (d && d.pose === 'crash') {
      /* the clearing blow (Session 3491): up to its full height and held there, taller than for anything else it does,
         the forepaws spread as wide as they go and the head thrown back roaring; then all of it comes down at once */
      const h0 = d.hit[0], rise = up(0.04, 0.5), fall = up(h0 - 0.14, h0), rest = up(d.dur - 0.7, d.dur), high = rise * (1 - fall), low = fall * (1 - rest), sway = Math.sin(T * 5) * 0.05 * high;
      q.rear = 1.12 * high; q.ax0 = q.ax1 = 1.95 * high + 0.3 * low; q.az0 = 1.05 * high + sway; q.az1 = -1.05 * high + sway; q.al0 = q.al1 = -0.5 * high;
      q.jaw = high + (0.3 + Math.sin(T * 8) * 0.12) * low; q.hx = -0.3 * high + 0.1 * low; q.nx = 0.2 * high - 0.42 * low; q.cz = sway; q.shake = high; q.front = -0.22 * low; q.crouch = (0.16 + Math.sin(T * 8) * 0.02) * low; K = fall > 0.02 && rest < 0.5 ? 30 : 10; this.at = 'both';
    } else if (s.alert) { q.nx = -0.2 - 0.16 * gal; q.hx = 0.14 + 0.14 * gal; q.crouch = 0.04; q.front = -0.07 * gal; q.jaw = 0.14 + Math.max(0, Math.sin(T * 1.3)) * 0.1 + 0.2 * gal; }
    else if (v < 0.2) { q.hx = Math.sin(T * 0.4) * 0.12 - 0.05; q.nx = Math.sin(T * 0.23) * 0.1 - 0.06; q.hy = Math.sin(T * 0.17) * 0.3; K = 2.5; }
    else { q.nx = -0.1 - 0.2 * gal; q.hx = 0.04 + 0.16 * gal; q.front = -0.07 * gal; q.jaw = 0.2 * gal; }
    const p = this.p, kk = 1 - Math.exp(-K * dt); for (const k of KEYS) p[k] += (q[k] - p[k]) * kk;
    this.flv += (-this.fl * 140 - this.flv * 15) * dt; this.fl += this.flv * dt;
    const rearA = p.rear * REAR, sh = p.shake * Math.sin(T * 34) * 0.02;
    p.hop = q.hop; /* a leap's height is where it is, not eased to */
    this.root.position.set(s.x, s.y + p.hop * sc, s.z); this.root.rotation.set(this.pitch * (1 - p.rear), s.yaw, 0);
    /* the gait: a walk that sets one foot down at a time, and a gallop of two bounds, fore and hind */
    const bob = (Math.sin(ph * 2) * 0.02 * (1 - run) + Math.sin(ph) * 0.08 * run + Math.max(0, Math.sin(ph - 0.9)) * 0.2 * gal) * moving, breath = Math.sin(T * 1.5) * 0.012;
    const gp = Math.sin(ph) * (0.13 + 0.13 * gal) * run, roll = Math.sin(ph) * 0.06 * moving * (1 - run), sway = Math.sin(ph) * 0.06 * moving * (1 - run);
    b.hips.position.set(this.hip.x, this.hip.y - p.crouch + bob - this.fl * 0.06 - p.rear * 0.1, this.hip.z - p.rear * 0.5);
    b.hips.rotation.set(rearA + gp - this.fl * 0.12, sway, -roll * 0.6);
    b.spine.rotation.set(-gp * 1.3 + p.crouch * 0.3 - p.rear * 0.08 + breath, -sway + p.cy * 0.4, 0);
    b.chest.rotation.set(gp * 0.5 + p.front - breath, -sway * 0.6 + p.cy * 0.6 + sh, p.cz + roll * 1.6);
    let ly = 0; if (s.look) ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.8, 0.8);
    this.look = damp(this.look, ly, 5, dt);
    const nod = Math.sin(ph * 2 + 0.8) * 0.05 * moving * (1 - run) + Math.sin(ph + 1) * 0.1 * run;
    b.neck.rotation.set(p.nx - rearA * 0.55 + this.fl * 0.25 + nod, this.look * 0.5 + p.hy * 0.6 + sway, 0);
    b.head.rotation.set(p.hx - rearA * 0.45 - nod * 0.6 - p.front * 0.5, this.look * 0.5 + p.hy * 0.4 + sh * 2, p.hz - roll);
    b.jaw.rotation.set(-p.jaw * 0.72, 0, 0);
    b.tail.rotation.set(-0.3 + Math.sin(ph) * 0.1 * moving, 0, 0); b.tail2.rotation.set(0, 0, 0);
    const amp = (0.3 + 0.36 * run + 0.3 * gal) * sat(v / 0.5), wk = 1 - run, bodyP = b.hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x, drop = p.crouch + p.rear * 0.1;
    const off = { fl: Math.PI * 0.5 * wk, fr: Math.PI * 1.5 * wk + 0.5 * run, hl: Math.PI * run, hr: Math.PI * wk + (Math.PI + 0.5) * run };
    for (const [n, i] of [['fl', 0], ['fr', 1]]) {
      const a = ph + off[n], free = sat(p.rear * 3), g = 1 - free;
      b[n + 'U'].rotation.set(Math.sin(a) * amp * g - bodyP + p['ax' + i] + drop * 0.9 * g, 0, p['az' + i]);
      b[n + 'L'].rotation.set(-Math.max(0, Math.cos(a)) * amp * 1.5 * g + p['al' + i] - drop * 1.5 * g, 0, 0);
    }
    for (const n of ['hl', 'hr']) {
      const a = ph + off[n], g = 1 - p.rear * 0.8;
      b[n + 'U'].rotation.set(Math.sin(a) * amp * g - b.hips.rotation.x + drop * 1.2 - p.hl, -sway, roll * 0.6);
      b[n + 'L'].rotation.set(-Math.max(0, Math.cos(a)) * amp * 1.2 * g - drop * 1.8 + p.hl * 0.5, 0, 0);
    }
    this.root.updateMatrixWorld(true);
  }
}

// ---- its blows. Five, each told by a shape of its own (above) and each with an answer a player already has:
// `swipe`: a paw across at head height and then the other, a short beat between. Blocked, parried (the second never
//   comes), rolled, or stepped back out of. It is open for a second after the second.
// `bite`: only after a swipe has been stopped on a guard: the jaws, straight through where the guard was held. Its
//   weight is half again a swipe's on a guard, so standing behind a shield through all three costs most of a breath;
//   a roll or a parry answers it.
// `charge`: from six metres and more. The head goes down, a paw tears the ground for a second, and it runs a line it
//   set before it ran: three metres past its mark and it stands blowing for over a second. A roll through it or a
//   step off the line is out of it; nothing turns it, and a guard holds it at a price.
// `slam`: all the way up, a held moment, and its weight on both paws: what stands under them is struck, and a wave
//   goes through the ground about them that no guard stops. Out of its reach, or a roll or a jump as it lands. The
//   longest opening it gives: a second and a half with its head on the ground.
// `crash`: the sixth (Session 3491), for one who stands on it and only swings: see CRASH, below.
// `roar`: up on its hind legs when it first turns on you; nothing is struck. Below half its health it roars again,
//   on all fours (`rage`), and from then every blow of its is quicker, the waits between them shorter, and a charge
//   that has run past you is turned about and run again. Every number here is a first guess.
const DUST = 0xb9aa8c;
const SWIPE2 = { name: 'swipe', pose: 'swipe', side: 1, dur: 1.25, hit: [0.36, 0.5], dmg: 1.1, post: 1.4, lunge: [0.24, 0.48, 1.7], sfx: 'swing_heavy', stop: 0.07, tell: 0.36, range: 3.4, reach: 2.9, arc: 1.2, chain: 0.6 };
const SWIPE = { name: 'swipe', pose: 'swipe', side: 0, dur: 1.2, hit: [0.5, 0.64], dmg: 1.0, post: 1.3, lunge: [0.36, 0.62, 1.9], sfx: 'swing_heavy', stop: 0.07, tell: 0.5, range: 3.4, reach: 2.9, arc: 1.2, chain: 0.74, next: SWIPE2, voice: ['bear_growl', 0.05] };
const BITE = { name: 'bite', pose: 'bite', dur: 1.4, hit: [0.46, 0.6], dmg: 1.3, post: 1.6, lunge: [0.34, 0.58, 2.1], sfx: 'bear_snap', stop: 0.08, tell: 0.46, range: 3.6, reach: 2.9, arc: 0.75, big: true, voice: ['bear_growl', 0.02] };
const SLAM = { name: 'slam', pose: 'slam', dur: 2.35, hit: [0.95, 1.1], dmg: 1.4, post: 3.0, lunge: [0.8, 1.06, 1.6], sfx: 'swing_heavy', stop: 0.14, tell: 0.95, range: 3.8, reach: 3.1, arc: 0.8, big: true, heavy: true, armor: true, quake: 3.4, ring: DUST, voice: ['bear_roar', 0.3], shake: 0.25 };
/* The charge, and the pounce it ends in (Session 3420; Michael, 23 Dec 2026: "Should have a pounce attack as part of its
   charge, where if its not dodged, it tackles you to the ground, and bites you, doing a large amount of damage").
   It paws the ground as before, and runs; `from` metres short of its mark (or where the run gives out) it sits back
   on its haunches for `leap - gather` seconds, and leaps: `land - leap` seconds in the air, at where its mark stood
   as it left the ground and a little the way they were going (`lead` seconds of it), `least` to `most` metres. Nothing
   turns it in the air. As it lands, whoever is within `catch` metres of where its forepaws come down is borne to the
   ground. So it is read for a full second, and a roll through the landing, a sprint or a turn aside as it leaves the
   ground is out of it; walking on in a straight line is not. Missed, it skids and stands blowing with its head down
   for a second and a half: the opening. The run itself strikes nothing now.
   A raised guard does not stop a bear: you go down behind it. But the tackle is taken on the guard, at a heavy blow's
   price in breath, and it is on you one bite fewer. It cannot be parried.
   What it costs: the tackle `dmg` 0.55 and each of three bites 1.0, of its power of 15: 8 and three of 14 on a new
   character's 100 health with nothing worn, about half. Behind a guard, two bites: about 28. */
/* (Session 3442: `lead` is now the whole of the leap, 0.5 s, and `most` 10 m, so that one who runs straight on is caught
   and one who turns as it leaves the ground is not; and after one who is running from it, it runs on to `near` before it
   gathers, since they will be 3.6 m further off by the time it leaves the ground. `fled`: the pace away that counts) */
const POUNCE = { from: 6.2, near: 3.4, fled: 4, least: 1.5, most: 10, lead: 0.5, catch: 1.3, short: 1.3, shove: 5.5 };
/* how fast its mark is going away from it, metres a second */
const away = (f, tg) => { const dx = tg.pos.x - f.pos.x, dz = tg.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1; return (tg.vel.x * dx + tg.vel.z * dz) / l; };
const RUN = 0.95; /* the longest it runs before it must leap: 15 m in it, 15.8 m/s (it was 13) */
const charge = (t0, o) => ({ name: 'charge', pose: 'charge', noHit: true, dur: t0 + RUN + 2.3, hit: [t0 + RUN + 1, t0 + RUN + 1.05], lunge: [t0, t0 + RUN, 15], gather: t0 + RUN, leap: t0 + RUN + 0.5, land: t0 + RUN + 1, skid: [t0 + RUN + 1, t0 + RUN + 1.35, 2.6], dmg: 0.55, post: 2.4, stop: 0.12, tell: t0, range: 14, minRange: 6, big: true, parry: false, armor: true, voice: ['bear_huff', 0.1], ...o });
const CHARGE = charge(0.6);
/* the two of a charge chained, below half: the first is done blowing sooner, the second is told in less and turns about as it is */
const CHARGE_B = charge(0.5, { spin: 9 });
/* after one who is running from it there is no pawing the ground: it is already running. The sitting back and the leap are the notice */
const CHASE = charge(0.2);
const CHARGE_A = charge(0.6, { dur: 0.6 + RUN + 1.65, again: CHARGE_B });
/* over one it has borne down: `bites` are when the jaws shut, `off` when it steps back and lets them up */
const MAUL = { name: 'maul', pose: 'maul', noHit: true, hit: [99, 99], armor: true, dur: 3.9, bites: [0.75, 1.45, 2.15], off: 2.6, back: [2.7, 3.5, 2.4] };
const MAUL2 = { ...MAUL, dur: 3.2, bites: [0.75, 1.45], off: 1.9, back: [2.0, 2.8, 2.4] };
const JAWS = { name: 'bear_bite', dmg: 0.85 /* of a power of 18: what three bites cost is what Session 3420 set, 46 */, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 };
/* The blow that clears one off it (Session 3491; `PARKED`, at the head of this file). It rears to its full height with
   a roar and its forepaws spread, stands so for most of a second, and comes down with both of them on the ground
   before it: `hit[0]` seconds from the first sign to the blow, turning with its mark only until it is up (`set`). Whoever is within `r` metres of where the paws land,
   `ahead` of its middle, is struck for twice a swipe and thrown back to lie winded (`THROWN`). The answers: back away
   out of it, or step or roll out to the side once it is up; a raised guard takes half of it (`guard`) and is broken,
   its bearer staggered where they stand for `reel` seconds. It cannot be turned. After it the bear's head is on the
   ground for a second and a half, as after a slam: the opening for one who got out. First guesses, every number */
const CRASH_HALF = { name: 'bear_crash', dmg: 1.0, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 };
const CRASH = { name: 'crash', pose: 'crash', noHit: true, dur: 2.9, hit: [1.15, 1.2], set: 0.5, tell: 1.15, range: 3.4, ahead: 1.8, r: 2.2, dmg: 2.0, post: 0, big: true, heavy: true, armor: true, unblockable: true, parry: false, stop: 0.14, guard: CRASH_HALF, reel: 1.1, voice: ['bear_roar', 0.08], shake: 0.4 };
/* thrown by it: further than the dungeon boss's blow throws (7 m/s), longer on the ground (0.2 s) and slower up (0.9 s) */
export const THROWN = { fling: 8.5, up: 5.5, lie: 0.9, rise: 1.25 };
function crash(f, a, df) {
  a.hold = null; a.rate = f.rate;   /* no held moment added at the top: it is told for `hit[0]` seconds, and that is the count a player learns */
  if (a.t >= df.set) f.turn = 0;
  if (a.did || a.t < df.hit[0]) return; a.did = true;
  const x = f.pos.x + f.fx * df.ahead, z = f.pos.z + f.fz * df.ahead, y = Zones[f.zone].groundAt(x, z, f.pos.y + 1);
  G.fx?.ring(x, y, z, df.r, DUST, 0.5); G.fx?.dust(_v.set(x, y, z), 12); say('boss_slam', f.pos, 0.9); say('pounce_land', f.pos, 1);
  const far = f.dist(G.player); if (far < 25) G.cam?.shake(0.6 * (1 - far / 25));
  a.waved = clearBlow(f, a, x, z, df.r, df, THROWN, f.pos.x, f.pos.z) > 0;
}
const ROAR = { name: 'roar', pose: 'roar', dur: 2.1, noHit: true, hit: [99, 99], voice: ['bear_roar', 0.5], shake: 0.4 };
const RAGE = { name: 'roar', pose: 'rage', dur: 1.5, noHit: true, hit: [99, 99], voice: ['bear_roar', 0.2], shake: 0.45, rate: 1.15 };
/* the run, the gathering, the leap and the landing (POUNCE) */
function pounce(f, a, df, tg, dt) {
  const t = a.t, P = POUNCE;
  if (t >= df.lunge[0] && t < df.gather) {
    /* running: it bears on its mark, less than it turns at a walk, and is done running when it is near enough to leap */
    f.turn = 1.6; if (G.fx && Math.random() < dt * 14) G.fx.dust(f.pos, 2);
    a.lungeK = 1; /* at its full pace however near its mark stood as it began (Session 3442): the run is ended by nearness, below, and a run paced to where the mark had stood never caught one who ran */
    if (tg && f.dist(tg) - tg.radius <= (away(f, tg) > P.fled ? P.near : P.from)) a.t = df.gather;
  } else if (t >= df.gather && t < df.leap) {
    f.turn = 5; if (!a.sat) { a.sat = true; say('bear_growl', f.pos, 0.9); }
  } else if (t >= df.leap && t < df.land) {
    f.turn = 0;
    if (a.lx === undefined) {
      /* the line and the length are set as it leaves the ground, and nothing changes them after */
      let dx = f.fx, dz = f.fz, L = P.least;
      if (tg && !tg.dead) { const tx = tg.pos.x + tg.vel.x * P.lead - f.pos.x, tz = tg.pos.z + tg.vel.z * P.lead - f.pos.z, l = Math.hypot(tx, tz) || 1; dx = tx / l; dz = tz / l; L = clamp(l - P.short, P.least, P.most); f.yaw = Math.atan2(-dx, -dz); }
      a.lx = dx; a.lz = dz; a.sp = L / (df.land - df.leap); say('bear_roar', f.pos, 0.7); say('swing_heavy', f.pos, 0.9); G.fx?.dust(f.pos, 6);
    }
    f.vel.x = a.lx * a.sp; f.vel.z = a.lz * a.sp;
  } else if (t >= df.land) {
    f.turn = 0;
    if (!a.landed) {
      a.landed = true; if (a.lx === undefined) { a.lx = f.fx; a.lz = f.fz; }
      const cx = f.pos.x + a.lx * P.short, cz = f.pos.z + a.lz * P.short;
      say('pounce_land', f.pos, 1); G.fx?.dust(_v.set(cx, f.pos.y, cz), 8); const far = f.dist(G.player); if (far < 20) G.cam?.shake(0.35 * (1 - far / 20));
      for (const o of targets(f)) {
        if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - cx, o.pos.z - cz) > P.catch + o.radius || Math.abs(o.pos.y - f.pos.y) > 2.5) continue;
        /* one the tackle itself kills is borne down all the same, as a body (actors/taken.js, `seize`) */
        const can = canTake(o); if (can) o.seize = f;
        const how = strike(f, o, df, a, _v.set(o.pos.x, o.pos.y + o.height * 0.6, o.pos.z).clone(), f.pos.x - a.lx, f.pos.z - a.lz);
        o.seize = null;
        if (how === 'dodge' || o.dead) continue;
        a.hit.add(o);
        if (can) { bearDown(f, o, a, how === 'block' ? MAUL2 : MAUL); if (o.dying && !o.down) o.onDie(f, 0, 0); return; }
      }
    }
    /* missed: it slides on the way it was going, and stands */
    const k = df.skid; f.vel.x = t < k[1] ? a.lx * k[2] / (k[1] - k[0]) * (1 - (t - k[0]) / (k[1] - k[0])) * 2 : f.vel.x; f.vel.z = t < k[1] ? a.lz * k[2] / (k[1] - k[0]) * (1 - (t - k[0]) / (k[1] - k[0])) * 2 : f.vel.z;
    if (!a.blown && t >= df.land + 0.45) { a.blown = true; say('bear_huff', f.pos); }
  }
}
/* it has them: they go over backward the way it was leaping, turned to face it, and it stands over them */
function bearDown(f, o, a, mv) {
  const P = POUNCE, dx = a.lx, dz = a.lz;
  o.yaw = Math.atan2(dx, dz);
  if (!take(o, f, 'pinned', { x: dx * P.shove, z: dz * P.shove, y: -2 })) return;
  say('tackle', o.pos, 1); G.cam?.shake(0.6);
  const m = f.startMove(mv); m.rate = 1; m.hit.add(o); m.lx = dx; m.lz = dz; m.who = o; m.bit = 0; f.vel.set(0, 0, 0); f.gripped = o;
}
/* seconds it stands over one its jaws have killed before it steps off */
const DEAD_OFF = 0.5;
function maul(f, a, df, dt) {
  const o = a.who; f.turn = 0;
  if (a.t < df.off && o && o.down && o.down.by === f && !(o.dying && G.t - o.dying.t > DEAD_OFF)) {
    hold(o, f);
    /* it keeps its forepaws either side of their chest as they slide to a stop: its middle `MAUL_AT` short of their hips */
    const wx = o.pos.x - a.lx * MAUL_AT, wz = o.pos.z - a.lz * MAUL_AT; f.vel.x = (wx - f.pos.x) * 9; f.vel.z = (wz - f.pos.z) * 9; f.yaw = Math.atan2(-a.lx, -a.lz);
    while (!o.dying && a.bit < df.bites.length && a.t >= df.bites[a.bit]) {
      a.bit++; say('bear_snap', o.pos, 1); say('maul', o.pos, 1); hurt(o, f, JAWS); o.anim?.flinch?.((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 1.6);
      if (o.dead || o.dying) break;
    }
  } else {
    if (!a.let) { a.let = true; if (o) free(o, f); f.gripped = null; if (!o || !o.dead) say('bear_huff', f.pos, 0.8); }
    const k = df.back; f.vel.x = a.t >= k[0] && a.t < k[1] ? -a.lx * k[2] / (k[1] - k[0]) : 0; f.vel.z = a.t >= k[0] && a.t < k[1] ? -a.lz * k[2] / (k[1] - k[0]) : 0;
    if (a.t < df.off) a.t = df.off; /* let go early (they died, or something broke its hold): straight to stepping off */
  }
}
const MAUL_AT = 1.25, _v = new THREE.Vector3();
const start = (f, mv, tg) => (tg && !tg.dead ? f.begin(mv, tg, f.dist(tg)) : f.startMove(mv));
/* what actors/foes.js asks of it: when it turns on its mark, each frame it lives, which blow next, and when one ends */
const MIND = {
  aggro(f, tg) { if (f.act || f.mode !== 'move' || G.t - (f.roarT ?? -99) < 25) return; f.roarT = G.t; start(f, ROAR, tg); },
  tick(f, dt, tg, d) {
    f.turn = BEAR.turn; if (!f.dmgMod) f.dmgMod = (tgt, def, a) => traded(f, PARKED, tgt, a); if (f.ai === 'fight') parking(f, tg, d, dt, PARKED);
    /* its wind (Session 3442): `FAST.secs` of running flat out and it is blown for `FAST.rest`, and runs slower than a
       sprint until it has its breath; standing, striking or walking gives the wind back */
    const sp = Math.hypot(f.vel.x, f.vel.z);
    if (f.blownT > 0) { f.blownT -= dt; if (f.blownT <= 0) f.windT = 0; }
    else if (f.ai === 'fight' && !f.act && sp > FAST.blown + 1) { f.windT = (f.windT || 0) + dt; if (f.windT >= FAST.secs) { f.blownT = FAST.rest; say('bear_huff', f.pos, 0.9); } if (G.fx && Math.random() < dt * 9) G.fx.dust(f.pos, 2); }
    else f.windT = Math.max(0, (f.windT || 0) - dt * 0.7);
    /* below half: once, and it says so before anything else */
    if (f.rate === 1 && f.ai === 'fight' && f.hp < f.hpMax * 0.5) { f.rate = RAGE.rate; f.rageDue = true; }
    if (f.rageDue && f.ai !== 'fight') f.rageDue = false;
    if (f.rageDue && !f.act && f.mode === 'move') { f.rageDue = false; start(f, RAGE, tg); return; }
    /* struck twice with no blow of its own to answer for, it waits no longer (PRESSED, actors/clearing.js; Session 3576):
       between blows its next comes at once, and a roar is broken off for it. It used to stand and be struck through both */
    if (f.ai === 'fight' && f.mode === 'move' && tg && !tg.down && pressed(f, PARKED) && (!f.act || f.act.def.pose === 'roar' || f.act.def.pose === 'rage') && d - tg.radius <= SWIPE.range * 0.94) { if (f.act) { f.act = null; f.release(); } f.cool = 0; }
    const a = f.act; if (!a) return;
    const df = a.def;
    if (df.voice && !a.voiced && a.t >= df.voice[1]) { a.voiced = true; say(df.voice[0], f.pos); const far = f.dist(G.player); if (df.shake && far < 30) G.cam?.shake(df.shake * (1 - far / 30)); }
    /* a chained charge turns about faster than a bear turns, until its line is set */
    if (df.spin && tg && a.t < df.lunge[0] - 0.22) f.yaw = dampAngle(f.yaw, f.yawTo(tg), df.spin, dt);
    if (df.gather !== undefined) pounce(f, a, df, tg, dt);
    else if (df === MAUL || df === MAUL2) maul(f, a, df, dt);
    else if (df === CRASH) crash(f, a, df);
    /* the combination: the second paw after the first, and the jaws after the second if a guard stopped either */
    if (df.chain && a.t >= df.chain && tg && !tg.dead && f.ai === 'fight') {
      if (df.next) { if (df === SWIPE) f.stopped = 0; f.last = df; f.begin(df.next, tg, d); }
      /* the jaws after the second paw: always when a guard stopped either, and otherwise on a roll (Session 3442) */
      else if (f.stopped || rng('bite:' + f.id + ':' + f.swingN).chance(f.rate > 1 ? FAST.bite[1] : FAST.bite[0])) { f.stopped = 0; f.last = df; f.begin(BITE, tg, d); }
    }
  },
  pick(f, d, tg) {
    if (tg.down && tg.down.by === f && !f.gripped) return null;   /* one it has thrown down is not struck at until they are up (actors/clearing.js) */
    const R = rng('ai:' + f.id + ':' + f.swingN), reach = d - tg.radius, hot = f.rate > 1;
    /* from six metres it charges, and not twice running unless its mark is far: after one it comes in at a run instead
       (the roll that was here was keyed by its count of blows, so one that failed kept failing and it walked in) */
    if (d >= CHARGE.minRange) {
      /* one who is running from it is run down first, and leapt at from `FAST.chase` */
      if (away(f, tg) > POUNCE.fled) return reach <= FAST.chase ? CHASE : null;
      if (reach > CHARGE.range || (G.t - (f.chargeT ?? -99) < FAST.again && d < FAST.sure)) return null; f.chargeT = G.t; return hot ? CHARGE_A : CHARGE;
    }
    if (reach > SWIPE.range * 0.94) return null;
    f.stopped = 0; const hit = pressed(f, PARKED); answered(f);
    /* one who has stood on it and kept swinging is cleared off it; and now and then it is shown unasked (PARKED) */
    if (f.last !== CRASH && clearingDue(f, PARKED)) { cleared(f); return CRASH; }
    return !hit /* struck twice, it answers with the quicker: the paws (Session 3576) */ && f.last !== SLAM && R.chance(hot ? 0.5 : 0.4) ? SLAM : SWIPE;
  },
  /* how fast it comes on (actors/foes.js asks, in a fight, each frame it is not striking): from `FAST.near` and
     further it runs flat out, faster than a sprint, until its wind is gone */
  pace(f, sp, dir, d) { return dir > 0 && d > FAST.near ? (f.blownT > 0 ? FAST.blown : FAST.burst) : sp; },
  after(f, a, tg) { const nx = a.def.again; if (nx && f.rate > 1 && tg && !tg.dead && f.ai === 'fight' && f.mode === 'move' && f.token()) f.begin(nx, tg, f.dist(tg)); },
};
/* Fast and frightening (Session 3442). Michael, 23 Dec 2026, after fighting it where it now lives: "Combat wise, after
   fighting it again, I think it needs to be faster overall. It feels too bumbling / slow. Bears are fast and powerful,
   it should be scary to encounter one." `burst`: its run, metres a second, where a sprint is 7.3; `secs` of that and
   it is `blown` for `rest`, slower than a sprint. `near`: inside this it is at its fighting pace. `again` and `sure`:
   it does not charge twice within `again` seconds of each other unless its mark is `sure` metres off. `chase`: how
   near it runs to one who is running away before it leaps. `bite`: the
   chance of the jaws after an unblocked second paw, and that below half health */
export const FAST = { burst: 10.6, secs: 4, blown: 6.0, rest: 2.6, near: 5.5, again: 5, sure: 10, chase: 9, bite: [0.45, 0.7] };
G.on('blocked', (tgt, att) => { if (att && att.k && att.k.beast === MIND && att.act && att.act.def.pose === 'swipe') att.stopped = 1; });
/* Its row (actors/foes.js, `KINDS`). An elite beast: near half the Warden's health and none of its armour, as hard to
   stagger, and no blow that is not heavy stops one of its own (`poise`). Since Session 3442 it turns nearly twice as
   fast as it did, runs faster than a sprint for as long as its wind lasts (`FAST`), follows 70 m, waits half as long
   between blows and strikes a fifth harder. It sees less far than a wolf: it is come upon. Where it lives is
   world/wild.js; the jump-in `bear` is the fight alone. Its name is a plain stand-in */
export const BEAR = { hp: 220, power: 18, posture: 140, poise: 1, staggerDur: 2.2, radius: 0.95, height: 2.0, nose: 2.1, mass: 5, walk: 1.3, run: 10.6, fight: 4.4, turn: 6.5, sight: 18, leash: 70, keep: 3.4, gap: [0.45, 0.9], moves: [SWIPE, SWIPE2, BITE, SLAM, CHARGE], beast: MIND, tellAt: 'hand', gold: [0, 0], loot: [], idle: 'wander', voice: 'bear_growl', cry: 'bear_huff', dies: 'bear_groan', name: 'Bear' };
export const BEAR_MOVES = { PARKED, CRASH, THROWN, FAST, CHASE, SWIPE, SWIPE2, BITE, SLAM, CHARGE, CHARGE_A, CHARGE_B, ROAR, RAGE, MAUL, MAUL2, JAWS, POUNCE };
