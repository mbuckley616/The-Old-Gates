/* global THREE */
// The whale's bones (Session 3557; backlog 1.14, "a land worth leaving the road for"): on the strand of the vale's south-east
// shore, under the wooded headland, where nothing to find or fight stood within 250 m. A great whale came ashore here long
// ago and the sea and the gulls have left only its bones, bleached and lying along the tide line: the skull at the south-east
// end, its long jaws fallen in the shingle beside it, the spine arched over a cage of ribs that you can walk inside, and the
// tail end sinking away into the stones. On the sea side three ribs are gone, two of them lying in the shingle: that is the
// way in, and the chest someone hid in there is against the ribs on the land side. The spine can be walked from where the tail
// goes into the ground up to the skull. Up the bank, where the path comes out of the wood, someone stood two jawbones of
// another whale up as an arch over the way down, after the old coasts' custom, tied at the top and footed in cairns.
// Driftwood and shingle on the strand. Four outlaws live in it (world/valefour.js; Session 3565). Everything is
// built ON the land as it is: no height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, smooth, lerp } from '../core/util.js';

/* Everything in world coordinates. The whale's frame: `x`, `z` is the middle of its ribcage, and `yaw` turns its own + u (the
   way the head lies, south-east along the shore) and + v (across it, up the beach to the land), as a box's x and z are
   turned (world/collide.js). `lift`: how high the spine's middle stands over the ground through the ribcage. The spine runs
   from `tail` (where it is under the shingle) to `neck` (where the skull begins), and the skull to `snout`. Ribs: the first's
   place along the spine, the step between them, how many, and how far out the longest reaches; `gone`, the sea side's
   ribs the sea took (the way in); `broke`, a land side rib snapped off short. The arch: its middle and its yaw (as a
   body's: it faces the way down to the strand), its span and height. `from`: where its jump-in stands */
export const WHALE = {
  id: 'whale', reach: 1,
  x: 803, z: 861, yaw: -1.107,
  lift: 2.9, tail: -12.5, neck: 7.4, snout: 13.6,
  ribs: { u0: -2.6, step: 0.82, n: 12, out: 2.85 },
  gone: [4, 5, 6], broke: [9],
  chest: { u: 1.5, v: 1.25 },
  arch: { x: 777.5, z: 855.5, yaw: -1.95, span: 1.45, h: 5.2 },
  path: [[754, 849], [766, 852], [777.5, 855.5], [786, 858], [792, 859]],
  from: { x: 785.95, z: 851.8 },
};
const P0 = WHALE;
/* a point of the whale's frame in the world */
export const whaleAt = (u, v, P = P0) => [P.x + Math.cos(P.yaw) * u + Math.sin(P.yaw) * v, P.z - Math.sin(P.yaw) * u + Math.cos(P.yaw) * v];

/* What the strand does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   on the bones or under the arch, and a path trodden down from the wood through the arch to the stones. It changes no
   height */
export function whalePaint(g, { stroke, disc }, P = P0) {
  for (const u of [-10, -4, 2, 8, 13]) { const [x, z] = whaleAt(u, 0, P); disc(x, z, 7.5, '#140000', 3); }
  disc(P.arch.x, P.arch.z, 5, '#200000', 3);
  stroke(P.path.map(([x, z]) => ({ x, z })), 2.2, '#400000', 1.4);
  /* the ground in the ribs and out by the gap, trodden bare by those who live there (Session 3565; world/valefour.js) */
  { const Q = (u, v) => { const [x, z] = whaleAt(u, v, P); return { x, z }; }; stroke([Q(-3.6, -0.4), Q(1.5, 0), Q(6.2, 0)], 3.8, '#800000', 1.1); }
}

const BONE = [0xd9d1bd, 0xcfc6ad, 0xc4bba2, 0xe0d9c7], OLD = [0xb3aa93, 0xa89f88], GREEN = [0x8a9172, 0x7b8466];
const DARK = 0x2a2621, ROPE = 0x5b4d39, DRIFT = [0x9c9584, 0x8b8577, 0xa7a091], PEBBLE = [0xa8a294, 0x9a958a, 0xb3ac9c, 0x8f8b82, 0xbab3a3];

export function buildWhale(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('whale'), M = new Mesher(3557);
  const W = (u, v) => whaleAt(u, v, P), G = (u, v) => { const [x, z] = W(u, v); return H(x, z); };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  /* a bone from a to b (world points), tapering from r0 to r1: a drum whose own y is turned onto the line */
  const bone = (a, b, r0, r1, seg = 6) => {
    _a.set(...a); _b.set(...b); _d.subVectors(_b, _a); const len = _d.length(); if (len < 1e-3) return;
    _q.setFromUnitVectors(UP, _d.normalize()); M.m.compose(_a, _q, _s); M.drum(0, -0.02, 0, r0, r1, len + 0.04, seg, true, 0.9);
  };
  /* a chain of bones through points [x, y, z], their radius going from r0 to r1 along it */
  const chain = (pts, r0, r1, seg = 6) => { for (let i = 0; i + 1 < pts.length; i++) bone(pts[i], pts[i + 1], lerp(r0, r1, i / (pts.length - 1)), lerp(r0, r1, (i + 1) / (pts.length - 1)), seg); };
  const world = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };

  /* ---- the spine: its middle's height along it, held up through the ribcage and the neck, going down into the shingle
     toward the tail */
  const gm = (u) => G(u, 0);
  const ys = (u) => gm(u) - 0.25 + (P.lift + 0.25) * smooth(P.tail, -2.4, u);
  const rad = (u) => lerp(0.13, 0.36, smooth(P.tail, 0, u));
  for (let u = P.tail; u <= P.neck - 0.2; u += 0.56) {
    const r = rad(u), y = ys(u), y2 = ys(u + 0.3), pitch = Math.atan2(y2 - y, 0.3), [x, z] = W(u, 0);
    M.ink(R.pick(BONE), SURF.block, 0.07); M.m.makeRotationY(P.yaw); M.m.multiply(new THREE.Matrix4().makeRotationZ(pitch)); M.m.setPosition(x, y, z);
    M.log(0, 0, 0, r, 0.21, 9);
    M.ink(R.pick(OLD), SURF.block, 0.08); M.log(0.215, 0, 0, r * 0.82, 0.03, 9);   /* the disc between, weathered darker */
    const sp = lerp(0.18, 0.62, smooth(P.tail, 0, u));
    if (u > P.tail + 3) M.ink(R.pick(BONE), SURF.block, 0.07).box(0, -0.05, 0, 0.06, 0.04, r + lerp(0.12, 0.42, smooth(P.tail, 0, u)), 0, 0.95);   /* the processes out to each side */
    M.ink(R.pick(BONE), SURF.block, 0.07); bone(world(u, 0, y + r * 0.7), world(u - 0.3, 0, y + r + sp), 0.075, 0.025, 5);   /* the spine's blade, up and swept back */
  }
  /* stood on along its top (the blades are thin and are not stood on), held from the sides; in short pieces, as it bends */
  for (let u = P.tail + 0.5; u < P.neck; u += 1) {
    const u1 = Math.min(P.neck, u + 1), m = (u + u1) / 2, [cx, cz] = W(m, 0), top = (k) => ys(k) + rad(k) * 0.95;
    if (top(u1) < gm(m) + 0.1) continue;
    Z.box(cx, cz, (u1 - u) / 2, rad(m) + 0.2, P.yaw, ys(m) - rad(m) * 1.1, Math.min(top(u), top(u1)) - 0.4);   /* its top under the floor's, so it never stands up as a step in front of one walking it */
    Z.floor(cx, cz, (u1 - u) / 2 + 0.02, rad(m) + 0.25, P.yaw, (lx) => top(m + lx));   /* wider than the bone, so a body walking it is not tipped off by a step to the side */
  }

  /* ---- the ribs: out from the spine and down to the shingle, bowed outward, swept a little back toward the tail. Each is a
     wall where it stands, piece by piece, high enough over the middle to walk under */
  const ribs = P.ribs; let chest = null;
  for (let i = 0; i < ribs.n; i++) {
    const u = ribs.u0 + i * ribs.step, out = ribs.out * (0.62 + 0.38 * Math.sin(Math.PI * (i + 0.6) / (ribs.n + 0.2))), y0 = ys(u);
    for (const s of [-1, 1]) {
      if (s < 0 && P.gone.includes(i)) continue;
      const K = 7, short = s > 0 && P.broke.includes(i) ? 3 : K, pts = [];
      for (let k = 0; k <= short; k++) {
        const t = k / K, v = s * (0.3 + (out - 0.3) * Math.sin(Math.PI * t / 2) + 0.18 * Math.sin(Math.PI * t)), uu = u - 0.35 * t;
        const c = Math.cos(Math.PI * t / 2), y = y0 * c + (G(uu, v) - 0.25) * (1 - c) + 0.25 * Math.sin(Math.PI * t) * c;
        pts.push([uu, v, y]);
      }
      M.ink(R.pick(BONE), SURF.block, 0.08); chain(pts.map(([a, b, y]) => world(a, b, y)), 0.15, short < K ? 0.11 : 0.07, 6);
      if (short === K) { M.ink(R.pick(GREEN), SURF.block, 0.1); const [a, b, y] = pts[K]; bone(world(a, b, y - 0.05), world(a - 0.02, b - s * 0.02, y + 0.45), 0.1, 0.085, 6); }   /* weed at its foot */
      for (let k = 0; k < short; k++) {
        const [ua, va, ya] = pts[k], [ub, vb, yb] = pts[k + 1], [cx, cz] = W((ua + ub) / 2, (va + vb) / 2), lo = Math.min(ya, yb) - 0.15, hi = Math.max(ya, yb) + 0.15;
        Z.box(cx, cz, 0.43, Math.abs(vb - va) / 2 + 0.12, P.yaw, k === short - 1 && short === K ? lo - 2 : lo, hi);
      }
    }
  }
  /* the two the sea took, lying in the shingle at the gap; and a loose vertebra or two */
  for (const [u, v, a] of [[1.0, -3.8, 0.4], [2.6, -4.6, -0.3]]) {
    const [x, z] = W(u, v), yaw = P.yaw + a, pts = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5, lx = (t - 0.5) * 3.4, lz = Math.sin(Math.PI * t) * 0.7, px = x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, pz = z - Math.sin(yaw) * lx + Math.cos(yaw) * lz; pts.push([px, H(px, pz) + 0.08, pz]); }
    M.ink(R.pick(OLD), SURF.block, 0.08); chain(pts, 0.13, 0.07, 6);
  }
  for (const [u, v] of [[-6.5, -3.2], [-8.8, 2.6], [10.5, -4.2]]) { const [x, z] = W(u, v); M.ink(R.pick(OLD), SURF.block, 0.08).at(x, H(x, z) + 0.1, z, R.range(0, 6)).drum(0, -0.1, 0, 0.3, 0.27, 0.36, 9, true, 0.85).box(0, 0.36, 0, 0.05, 0.22, 0.11, 0, 0.95); Z.circle(x, z, 0.3, H(x, z) - 1, H(x, z) + 0.3); }

  /* ---- the chest, against the land side's ribs inside the cage, its front to the way in */
  { const [x, z] = W(P.chest.u, P.chest.v); chest = { id: P.id, x, z, yaw: P.yaw, reach: P.reach }; }

  /* ---- the skull: a long low wedge from the neck to the snout, its crown broad and high where the spine meets it and
     its beak running out flat and narrow, resting on the shingle. Cross-sections lofted along it: an arch over the
     ground on each, its foot sunk in the stones */
  { const ST = [[P.neck - 0.3, 1.25, 0.95, 2.35], [P.neck + 1.0, 1.75, 1.1, 2.05], [P.neck + 2.2, 1.55, 0.9, 1.55], [P.neck + 3.4, 1.15, 0.6, 1.05], [P.neck + 4.7, 0.78, 0.42, 0.72], [P.snout, 0.28, 0.22, 0.42]];
    const NS = 12, ring = ([u, rx, ry, cy]) => { const pts = []; for (let j = 0; j <= NS; j++) { const a = Math.PI * j / NS, v = Math.cos(a) * rx, g = G(u, v); pts.push(world(u, v, j === 0 || j === NS ? g - 0.3 : Math.max(g + 0.05, gm(u) + cy + Math.sin(a) * ry - ry * 0.35))); } return pts; };
    const rings = ST.map(ring); M.m.identity();   /* the rings are in world points */
    for (let k = 0; k + 1 < rings.length; k++) {
      M.ink(k < 2 ? BONE[1] : BONE[k % 2 ? 0 : 2], SURF.block, 0.06);
      for (let j = 0; j < NS; j++) M.quad(rings[k][j + 1], rings[k][j], rings[k + 1][j], rings[k + 1][j + 1], 0.85, 0.85, 0.85, 0.85);
    }
    M.ink(BONE[2], SURF.block, 0.06); { const r = rings[0], c = world(ST[0][0] - 0.05, 0, gm(ST[0][0]) + ST[0][3] - 0.2); for (let j = 0; j < NS; j++) M.tri(r[j + 1], r[j], c); }
    { const r = rings[rings.length - 1], c = world(P.snout + 0.2, 0, gm(P.snout) + 0.3); for (let j = 0; j < NS; j++) M.tri(r[j], r[j + 1], c); }
    /* the eyes' hollows low on the crown's sides, and the nostrils' slot on its top where the beak begins */
    M.ink(DARK, SURF.plain, 0.04); for (const s of [-1, 1]) { const u = ST[1][0], [x, z] = W(u, s * (ST[1][1] - 0.02)); M.at(x, gm(u) + 1.2, z, P.yaw).box(0, 0, 0, 0.26, 0.13, 0.05, 0, 1); }   /* on the crown's side, where the eyes were */
    /* solid as it stands, in pieces, and stood on along its top */
    for (let k = 0; k + 1 < ST.length; k++) {
      const [ua, rxa, rya, cya] = ST[k], [ub, rxb, ryb, cyb] = ST[k + 1], m = (ua + ub) / 2, [cx, cz] = W(m, 0), top = gm(m) + Math.min(cya + rya * 0.65, cyb + ryb * 0.65);
      Z.box(cx, cz, (ub - ua) / 2, Math.max(rxa, rxb) * 0.92, P.yaw, gm(m) - 2, top - 0.4);
      Z.floor(cx, cz, (ub - ua) / 2, Math.min(rxa, rxb) * 0.6, P.yaw, (lx) => { const t = (lx + (ub - ua) / 2) / (ub - ua); return gm(m) + lerp(cya + rya * 0.65, cyb + ryb * 0.65, t); });
    }
  }
  /* ---- its jaws: two long bowed bones in the shingle. One lies where it fell on the sea side; the other was dragged off
     up the beach and lies askew */
  for (const [u0, v0, a, bow] of [[P.neck - 0.2, -2.1, 0.08, -1], [P.neck + 0.6, 4.3, 0.42, 1]]) {
    const pts = [], L = 7.2;
    for (let k = 0; k <= 7; k++) { const t = k / 7, lu = t * L, lv = bow * Math.sin(Math.PI * t) * 0.9, u = u0 + Math.cos(a) * lu - Math.sin(a) * lv, v = v0 + Math.sin(a) * lu * -bow + Math.cos(a) * lv; pts.push(world(u, v, G(u, v) + lerp(0.2, 0.09, t))); }
    M.ink(R.pick(OLD), SURF.block, 0.08); chain(pts, 0.26, 0.1, 7);
    for (let k = 0; k + 1 < pts.length; k += 2) { const q = pts[k]; Z.circle(q[0], q[2], 0.22, q[1] - 1, q[1] + 0.2); }
  }

  /* ---- the arch up the bank: two jawbones stood up on end, bowed out and leaning in till they meet, tied at the top with
     old rope, each footed in a cairn of beach stones */
  { const A = P.arch, c = Math.cos(A.yaw), s = Math.sin(A.yaw), g = Math.min(H(A.x - 1.6 * c, A.z + 1.6 * s), H(A.x + 1.6 * c, A.z - 1.6 * s));
    /* across the arch is the body's own x (yaw's right hand), so its feet are either side of the way through */
    const at = (lx, y, lz = 0) => [A.x + c * lx + s * lz, y, A.z - s * lx + c * lz];
    for (const side of [-1, 1]) {
      const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(at(side * (A.span - (A.span + 0.04) * t * t + 0.35 * Math.sin(Math.PI * t)), g - 0.3 + (A.h + 0.3) * Math.sin(Math.PI * t / 2), 0.05 * Math.sin(Math.PI * t))); }
      M.ink(R.pick(OLD), SURF.block, 0.08); chain(pts, 0.24, 0.12, 7);
      const [fx, , fz] = at(side * A.span, 0), fg = H(fx, fz);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + R.range(-0.2, 0.2), d = R.range(0.3, 0.55); M.ink(R.pick(PEBBLE), SURF.block, 0.12).at(fx + Math.cos(a) * d, fg + R.range(-0.02, 0.18), fz + Math.sin(a) * d, R.range(0, 6)).box(0, 0.08, 0, R.range(0.12, 0.2), R.range(0.1, 0.16), R.range(0.1, 0.17), 0, 0.85); }
      Z.circle(fx, fz, 0.62, fg - 1, fg + 0.4); Z.circle(fx, fz, 0.3, fg - 1, fg + 3.2);
    }
    /* where they meet, bound round with turns of old rope */
    { const [x, , z] = at(0, 0); M.ink(ROPE, SURF.wood, 0.12); for (let k = 0; k < 3; k++) M.at(x, g + A.h - 0.62 + k * 0.17, z, A.yaw + k).drum(0, 0, 0, 0.3 - k * 0.04, 0.3 - k * 0.04, 0.12, 9, true, 0.95); }
  }

  /* ---- driftwood up the strand, grey and smooth; and shingle about the bones */
  for (const [u, v, a, hl, r] of [[-4, 5.6, 0.3, 2.6, 0.24], [6, 6.4, -0.5, 1.7, 0.17], [-13.5, 3.6, -1.2, 3.4, 0.3], [14.5, 2.5, 2.4, 1.3, 0.14], [-1.5, -6.2, -0.2, 1.2, 0.12]]) {
    const [x, z] = W(u, v), yaw = P.yaw + a, g = Math.min(H(x + Math.cos(yaw) * hl, z - Math.sin(yaw) * hl), H(x - Math.cos(yaw) * hl, z + Math.sin(yaw) * hl), H(x, z));
    M.ink(R.pick(DRIFT), SURF.wood, 0.1).at(x, g + r * 0.7, z, yaw).log(0, 0, 0, r, hl, 8);
    if (r > 0.2) { M.ink(R.pick(DRIFT), SURF.wood, 0.1); bone([x + Math.cos(yaw) * hl * 0.9, g + r, z - Math.sin(yaw) * hl * 0.9], [x + Math.cos(yaw + 0.8) * (hl + 1.1), g + 0.5, z - Math.sin(yaw + 0.8) * (hl + 1.1)], r * 0.5, r * 0.25, 6); }
    Z.box(x, z, hl, r, yaw, g - 1, g + r * 1.6); Z.floor(x, z, hl, r * 0.6, yaw, g + r * 1.65);
  }
  for (let i = 0; i < 90; i++) {
    const u = R.range(-15, 16), v = R.range(-7, 4), [x, z] = W(u, v), g = H(x, z); if (g < Land.waterAt(x, z) - 0.1 || g > 2.4) continue;   /* on the sand only */
    const r = R.range(0.05, 0.11);
    M.ink(R.pick(PEBBLE), SURF.block, 0.14).at(x, g - r * 0.3, z, R.range(0, 6)).box(0, r * 0.3, 0, r * R.range(1.0, 1.6), r * 0.35, r, R.range(-0.3, 0.3), 0.8);
  }

  const mesh = M.mesh('whale'); scene.add(mesh);
  return { mesh, chest };
}
