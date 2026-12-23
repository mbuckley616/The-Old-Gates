/* global THREE */
// The broad water (Session 3386; backlog 1.14, his ask of 21 Dec 2026: rivers "substantially wider" that "clearly
// bisect a region so that swimming becomes more common, but is comparatively a lot slower").
/* An Dearg, west of where the road comes down to it, below its last rapid: for 270 m it lies broad in its valley, ninety
   metres from bank to bank and over a swimmer's head for seventy of them, and the upland west of the road is cut in two
   by it. The way round is the rapid at its head, a wade, or the road's crossing at its foot. In it a stack of rock stands
   `rock.top` metres out of the water with a chest on its crown: nothing swims up it, and the great jump or a glide off
   the north bank's hill lands there. On the far bank, a shelf over the water with an outlaws' camp on it, and their
   chest. The land of it (the channel, the stack, the shelf) is cut in world/deepwood.js from the numbers here; what
   stands on it is made here. Every number is a first guess, and the name is a plain draft */
import { smooth, fbm, rng } from '../core/util.js';
import { heightAt } from './land.js';
import { SURF } from './kit.js';
import { reachAt } from './droichead.js';
import { WOODS } from './updraft.js';

export const MERE = {
  /* along the river, by x: where it begins to widen, is full, begins to close and is the river again */
  from: -405, full: -345, ebb: -195, to: -135,
  half: 45, deep: 3.4, wander: 0.16,          // half its width, its depth in the middle, how far its shore wanders
  berm: 26,                                   // the bank is held over the water this far back from it
  rock: { x: -266, z: -175, r: 4.6, top: 7,   // the stack: its crown's radius and height over the water
    /* (Session 3427) the stack is a rock of its own (`crag`, below), solid to its outline at every height as the sea
       stack and the crag are (world/updraft.js): `drawn` is its girth. The land keeps a core inside it, `land` metres across its flat and `under` lower
       than the crown, which nothing shows and nobody touches: it is there so that the ground has a height on the crown */
    land: 5.2, under: 0.5, drawn: { foot: 8.0, waist: 6.9, head: 7.0, crown: 5.3, shoulder: 3.2, sides: 10, long: 1.1 },   /* (the land is baked on a two-metre grid: a core narrower than this has no flat left at its middle) */
    /* rocks awash about its foot, by bearing (0 is south, toward the near shore; a quarter turn is east): how far out, how
       big, how far its flat crown stands over the water. Each is solid as drawn and its crown is stood on; to a swimmer
       it is a wall. None lies due south, where the swim from the near shore comes in */
    awash: [[0.75, 11.4, 1.2, 0.7], [2.25, 11.0, 0.9, 0.45], [2.75, 12.6, 1.5, 0.9], [3.3, 10.8, 1.0, 0.5], [3.9, 12.2, 1.3, 0.75], [5.4, 11.2, 1.1, 0.6], [5.75, 12.8, 0.8, 0.35]],
    /* and the two made to come out of the water on: a slab at its east foot and one at its west, each flat `flat` over
       the water against the rock and sloping from there into the river, as the shelf of the rock off the jetty does.
       A swimmer walks up it and stands; nothing goes on up from it (the crown is six and a half metres over it) */
    slabs: [{ a: Math.PI / 2, r0: 6.4, r1: 13.4, hw: 1.7, flat: 0.45, drop: 2.3 }, { a: -Math.PI / 2 + 0.25, r0: 6.4, r1: 13.0, hw: 1.5, flat: 0.4, drop: 2.2 }] },
  /* the shelf on the north bank: its middle along the river, half its length, where it begins and ends back from the water */
  shelf: { x: -285, half: 34, ramp: 26, s0: 8, s1: 36 },
  camp: { x: -285, z: -243 },
  name: 'The Broad Water',
};
/* 0..1, how much of the broad water there is at x; and half the water's width where it is full, its shore wandering */
/* and east of it, the reach the bridge of Droichead spans: as broad, as deep, to be swum (world/droichead.js; Session 3425) */
export const mereAt = (x) => Math.max(smooth(MERE.from, MERE.full, x) * smooth(MERE.to, MERE.ebb, x), reachAt(x));
export const mereHalf = (x, z) => MERE.half * (1 + fbm(x * 0.011, z * 0.011, 2, 253) * MERE.wander);
/* how much of the north bank's shelf there is at x */
export const shelfAt = (x) => smooth(MERE.shelf.half + MERE.shelf.ramp, MERE.shelf.half, Math.abs(x - MERE.shelf.x));
/* the land's core inside the stack, given the water's level there; under the ground everywhere else. (Until Session
   3427 this was the stack itself: land on a two-metre grid, drawn as a block with boulders hung on its faces that
   stopped nobody. His note of 23 Dec 2026: "the rock and smaller rocks around it in the center do not appear to have
   any collision / have odd collision".) */
export function stackAt(x, z, level) {
  const R = MERE.rock, r = Math.hypot(x - R.x, z - R.z); if (r > R.land + 4) return -1e9;
  const out = Math.max(0, r - R.land);
  return level + R.top - R.under - out * 9 - out * out;
}

export const CHESTS = [
  // on the stack's crown
  { id: 'dw-mere-rock', x: MERE.rock.x + 0.6, z: MERE.rock.z - 1.2, yaw: 0, reach: 3 },
  // the outlaws', at the back of their camp
  { id: 'dw-mere-camp', x: MERE.camp.x + 3.4, z: MERE.camp.z - 4.6, yaw: 0.3, reach: 2 },
];
/* three outlaws about their fire, the one with the bow at the back */
export const FOES = [
  { id: 'dw-mere:0', kind: 'bandit', x: MERE.camp.x - 2.6, z: MERE.camp.z + 1.4, yaw: Math.PI },
  { id: 'dw-mere:1', kind: 'bandit', x: MERE.camp.x + 2.8, z: MERE.camp.z + 0.6, yaw: Math.PI, shield: true, weapon: 'sword' },
  { id: 'dw-mere:2', kind: 'archer', x: MERE.camp.x - 0.4, z: MERE.camp.z - 3.4, yaw: Math.PI },
];

/* what stands there: the camp (a fire in a ring of stones, two lean-tos of hide on poles with their backs to the wood,
   a few crates) and boulders about the stack's foot and along the near shore. `boulder` is the Deepwood's own */
export function buildMere(M, zone, boulder, level, fires) {
  const C = MERE.camp, R = rng('dw-mere');
  { const x = C.x, z = C.z, y = heightAt(x, z);
    M.at(x, y, z); M.ink(0x5a564e, SURF.stone);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.14, 0.12, 0.11, a); }
    M.ink(0x2a1a10, SURF.wood).log(0, 0.16, 0, 0.07, 0.45, 6, 0.5).log(0, 0.2, 0, 0.07, 0.45, 6, 2.1).log(0, 0.24, 0, 0.06, 0.4, 6, 3.6);
    M.ink(0xff8030, SURF.ember, 0).box(0, 0.1, 0, 0.3, 0.06, 0.3, 0.4, 1);
    fires.push({ x, y: y + 0.25, z, r: 1 }); zone.circle(x, z, 0.6, y - 1, y + 0.5); }
  for (const [dx, dz, yaw] of [[-4.6, -3.2, 0.5], [4.8, -1.6, -0.75]]) {
    const x = C.x + dx, z = C.z + dz, y = heightAt(x, z) - 0.05, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];   // across, up, and forward (toward the fire)
    M.at(0, 0, 0, 0); M.ink(0x4a3524, SURF.wood, 0.1);
    for (const u of [-1.5, 1.5]) { const p = P(u, 0.95, 1.0); M.box(p[0], p[1], p[2], 0.05, 0.95, 0.05, yaw); }
    { const p = P(0, 1.9, 1.0); M.log(p[0], p[1], p[2], 0.05, 1.7, 6, yaw + Math.PI / 2); }
    M.ink(0x7a6a4c, SURF.cloth, 0.08).cloth(P(-1.6, 1.92, 1.05), P(1.6, 1.92, 1.05), P(1.7, 0.02, -1.3), P(-1.7, 0.02, -1.3), 0.4);
    M.ink(0x5d4a33, SURF.cloth, 0.08); { const p = P(0, 0.07, 0); M.box(p[0], p[1], p[2], 0.9, 0.06, 0.45, yaw); }   // a bedroll under it
  }
  M.at(0, 0, 0, 0);
  for (const [dx, dz, s, yaw] of [[5.6, -4.8, 0.42, 0.2], [6.5, -4.3, 0.34, 0.9], [-1.8, -5.4, 0.38, 0.4]]) {
    const x = C.x + dx, z = C.z + dz, y = heightAt(x, z);
    M.ink(0x6b4f33, SURF.wood, 0.1).box(x, y + s - 0.04, z, s, s, s, yaw); zone.circle(x, z, s * 1.1, y - 1, y + s * 2);
  }
  /* the stack: one rock from the river's bed to its crown, solid to its outline at every height, its crown a floor */
  const K = MERE.rock;
  const base = crag(M, R, zone, K, level);   /* the rock's own colour: the stones awash and the slabs are pieces of it */
  for (const [a, r, s, t] of K.awash) stone(M, R, zone, K.x + Math.sin(a) * r, K.z + Math.cos(a) * r, s, level + t, level, base);
  for (const S of K.slabs) slab(M, R, zone, K, S, level, base);
  M.at(0, 0, 0, 0);
  return base;
}

/* a rock awash: a boulder broad in the water, its sides standing and its crown worn flat `top` high, mossed. Solid as
   wide as it is drawn at the water, and its crown a floor */
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position.array, v = []; for (let i = 0; i < a.length; i += 3) v.push([a[i], a[i + 1], a[i + 2]]); g.dispose(); return v; })();
const GREYS = [0x6c665e, 0x77716a, 0x625e57], MOSS = [0x4f5d2e, 0x586632, 0x46542a], DARK = [0x3f3d38, 0x45423c];
function stone(M, R, zone, x, z, s, top, level, base) {
  const hx = s * R.range(1.3, 1.5), hz = s * R.range(1.1, 1.3), hy = Math.max(1.1, s * 0.95), cy = top - hy * 0.72, yaw = R.range(0, 6.28), c = Math.cos(yaw), sn = Math.sin(yaw), p = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)];
  const P = ([ux, uy, uz]) => { const k = 1 + 0.1 * Math.sin(ux * 3.1 + p[0]) * Math.sin(uy * 2.7 + p[1]) + 0.08 * Math.sin(uz * 3.7 + p[2] + ux * 1.3), w = Math.hypot(ux, uz), g = w > 1e-6 ? Math.sqrt(w) / w : 1, lx = ux * g * hx * k, lz = uz * g * hz * k; return [x + lx * c + lz * sn, Math.min(top, cy + uy * hy * (uy > 0 ? 1.25 : 1) * k), z - lx * sn + lz * c]; };
  const col = (R.pick(GREYS), base), moss = R.pick(MOSS), wet = (q) => 0.5 + 0.5 * Math.min(1, Math.max(0, (q[1] - level - 0.05) / 0.45));
  M.at(0, 0, 0, 0);
  for (let i = 0; i < ICO.length; i += 3) { const a = P(ICO[i]), b = P(ICO[i + 1]), d = P(ICO[i + 2]), flat = Math.min(a[1], b[1], d[1]) > top - 0.02; const hi = (a[1] + b[1] + d[1]) / 3 > top - 0.3; M.ink(flat || hi ? moss : Math.max(a[1], b[1], d[1]) < level + 0.2 ? 0x3a3f33 : col, SURF.plain, flat || hi ? 0.1 : 0.14).tri(a, b, d, wet(a), wet(b), wet(d)); }
  const u = Math.min(0.9, Math.max(0, (level - 0.3 - cy) / hy)), r = Math.sqrt(hx * hz) * Math.sqrt(Math.sqrt(1 - u * u)) * 0.9, v = 0.72 / 1.25, f = Math.sqrt(Math.sqrt(1 - v * v)) * 0.66;
  zone.circle(x, z, r, cy - hy - 1, top); zone.floor(x, z, hx * f, hz * f, yaw, top);
}
/* a slab to come out of the water on, in its own frame (z out from the stack's middle): flat against the rock, then
   sloping into the river. Its top is a floor, so a swimmer comes onto it where it is under them and walks up; under
   its flat, and under each strip of its slope a hand lower than the slope, it is solid (the rule the shelf of the rock
   off the jetty found: a strip level with the slope is a wall to feet that are not on it yet) */
function slab(M, R, zone, K, S, level, base) {
  const sa = Math.sin(S.a), ca = Math.cos(S.a), mid = (S.r0 + S.r1) / 2, hz = (S.r1 - S.r0) / 2, hx = S.hw, zs = hz * 0.1, x = K.x + sa * mid, z = K.z + ca * mid, flat = level + S.flat, bed = level - MERE.deep - 1;
  const fy = (lx, lz) => flat - Math.max(0, lz - zs) / (hz - zs) * S.drop;
  M.at(x, 0, z, S.a);
  const rows = [-hz, -hz * 0.45, zs, zs + (hz - zs) * 0.35, zs + (hz - zs) * 0.7, hz + 0.2].map((lz) => { const y = fy(0, Math.min(lz, hz)), l = -hx - R.range(0.02, 0.25), r = hx + R.range(0.02, 0.25);
    return { y, T: [[l, y, lz + R.range(-0.12, 0.12)], [r, y, lz + R.range(-0.12, 0.12)]], B: [[l - R.range(0.2, 0.6), bed, lz], [r + R.range(0.2, 0.6), bed, lz]] }; });
  for (let k = 0; k + 1 < rows.length; k++) {
    const a = rows[k], b = rows[k + 1], under = b.y < flat - 0.01, sh = (q) => (q[1] < level + 0.25 ? 0.6 : 1);
    M.ink(under ? R.pick(DARK) : (R.pick(GREYS), k === 0 ? MOSS[1] : base), SURF.plain, 0.12).tri(a.T[0], b.T[0], b.T[1], sh(a.T[0]), sh(b.T[0]), sh(b.T[1])).tri(a.T[0], b.T[1], a.T[1], sh(a.T[0]), sh(b.T[1]), sh(a.T[1]));
    M.ink(R.pick(DARK), SURF.plain, 0.1).tri(a.B[0], b.B[0], b.T[0], 0.7, 0.7, sh(b.T[0])).tri(a.B[0], b.T[0], a.T[0], 0.7, sh(b.T[0]), sh(a.T[0]));
    M.tri(b.B[1], a.B[1], a.T[1], 0.7, 0.7, sh(a.T[1])).tri(b.B[1], a.T[1], b.T[1], 0.7, sh(a.T[1]), sh(b.T[1]));
  }
  { const e = rows[rows.length - 1]; M.ink(DARK[0], SURF.plain, 0.1).tri(e.B[0], e.B[1], e.T[1], 0.7, 0.7, 0.75).tri(e.B[0], e.T[1], e.T[0], 0.7, 0.75, 0.75); }
  zone.floor(x, z, hx, hz, S.a, fy);
  const strip = (z0, z1, y1) => zone.box(K.x + sa * (mid + (z0 + z1) / 2), K.z + ca * (mid + (z0 + z1) / 2), hx, (z1 - z0) / 2, S.a, bed - 1, y1);
  strip(-hz, zs - 0.45, flat); for (let z0 = zs - 0.45; z0 < zs + (hz - zs) * 0.55; z0 += 0.15) strip(z0, z0 + 0.15, fy(0, z0 + 0.15) - 0.2);
}

/* The stack: one rock from the river's bed to a level crown. Its outline is a ring of corners, none square to the
   next and longer one way than the other; the ring is drawn again every metre or so on the way down, wider toward
   the foot, each corner in or out and up or down on its own, so no course runs level round it; at every second or
   third ring the rock below stands out a hand, a ledge with moss on it. Each band between two rings is solid to
   their outline (Zone.prism), and the crown is a floor to its rim: what is drawn is what stops a body */
function crag(M, R, zone, K, level) {
  const D = K.drawn, n = D.sides, top = level + K.top, y0 = level - MERE.deep - 1.4, tall = top - y0, ang = [], rad = [], la = R.range(0, 3.14);
  for (let j = 0; j < n; j++) { ang.push((j + R.range(-0.28, 0.28)) / n * Math.PI * 2); rad.push(R.range(0.9, 1.1)); }
  const body = (y) => { const t = (y - y0) / tall; return t < 0.5 ? D.foot + (D.waist - D.foot) * smooth(0, 0.5, t) : t < 0.9 ? D.waist + (D.head - D.waist) * smooth(0.5, 0.9, t) : D.head; };
  /* its shoulder: the last `shoulder` metres under the crown come in as a quarter of a circle does, not as a corner */
  const girth = (y) => { const d = top - y, H = D.shoulder; if (d >= H) return body(y); const u = 1 - d / H; return D.crown + (body(top - H) - D.crown) * Math.sqrt(1 - u * u); };
  const ring = (y, k, jit, v) => { const pts = ang.map((a, j) => { const r = girth(y) * k * rad[j] * (1 + R.range(-jit, jit)) * (1 + (D.long - 1) * Math.cos(a - la) ** 2); return [Math.cos(a) * r, y + (v ? R.range(-v, v) : 0), Math.sin(a) * r]; }); pts.y = y; return pts; };
  const rings = [ring(top, 0.97, 0.015, 0)]; let y = top - R.range(0.35, 0.5), k = 1, since = 0; rings.push(ring(y, k, 0.03, 0.08));
  while (y > y0 + 0.01) {
    let ny = y - R.range(0.9, 1.6); if (y > level + 0.45 && ny < level + 0.45) ny = level + 0.3; if (ny < y0 + 0.9) ny = y0;
    const free = ny > level + 0.4;
    rings.push(ring(ny, k, 0.05, free ? 0.3 : 0)); y = ny; since++;
    if (free && since >= 2 && R.range(0, 1) < 0.6) { k *= R.range(1.035, 1.07); const led = ring(ny - 0.02, k, 0.03, 0.05); led.ledge = true; rings.push(led); since = 0; }
  }
  /* (the follow-up to Session 3427) each ring is rounded before it is drawn or made solid: a curve through its corners,
     three steps a side, so the rock has shoulders and no flat faces four metres wide; the solid follows the same curve.
     Its upper faces are mossed, in drapes that hang further down some sides than others, its crown is turf with grass
     in it, and from a metre over the river down it is dark and wet. What only colours it comes off a stream of its own
     (`L`), so that the rocks made after this one are the rocks they were */
  const base = R.pick(WOODS), L = rng('dw-mere-look'), SUB = 3, N = n * SUB, ph = [L.range(0, 6.28), L.range(0, 6.28)];
  const round = (P) => { const out = []; for (let i = 0; i < n; i++) { const p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let s = 0; s < SUB; s++) { const t = s / SUB, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3))); } }
    out.y = P.y; out.ledge = P.ledge; return out; };
  /* two more rings on the shoulder, each the crown's own outline let out, so that the stream the other rocks are made from is not drawn on */
  let more; { const g0 = girth(top) * 0.97; more = [0.1, 0.3, 0.6].filter((d) => top - d > rings[1].y + 0.12).map((d) => { const k = girth(top - d) / g0, e = rings[0].map((q, j) => [q[0] * k, top - d + (rings[1][j][1] - rings[1].y) * 0.5, q[2] * k]); e.y = top - d; return e; }); rings.splice(1, 0, ...more); }
  for (let b = 0; b < rings.length; b++) rings[b] = round(rings[b]);
  for (const q of rings[0]) q[1] = top;
  const TURF = [0x44552a, 0x4a5a2c, 0x3e4e27], BLADE = [0x55682f, 0x4c5f2b, 0x607234];
  /* how far down from the crown the moss hangs at a bearing: a metre here, three and a half there */
  const drape = (q) => { const a = Math.atan2(q[2], q[0]); return 2.0 + 1.5 * (1 + Math.sin(a * 2 + ph[0])) + 0.5 * Math.sin(a * 5 + ph[1]); };
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], sat = (v) => Math.min(1, Math.max(0, v));
  const ROCK = rgb(base), MOSSC = mix(rgb(MOSS[0]), rgb(MOSS[1]), 0.5), WETC = rgb(0x2f3329), TURFC = rgb(TURF[1]);
  /* its skin is drawn smooth: every corner has the rock's own slope for its normal and a colour of its own, so the moss
     fades into the stone and the stone into the wet, as the land's does, and no face shows as a flat */
  const NB = rings.length, V = rings.map((P, b) => P.map((q, i) => {
    const pr = P[(i + N - 1) % N], nx = P[(i + 1) % N], up = rings[Math.max(0, b - 1)][i], dn = rings[Math.min(NB - 1, b + 1)][i];
    const t = [nx[0] - pr[0], nx[1] - pr[1], nx[2] - pr[2]], d = [dn[0] - up[0], dn[1] - up[1], dn[2] - up[2]];
    let n = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((v) => v / l);
    if (n[0] * q[0] + n[2] * q[2] < 0) n = n.map((v) => -v);
    if (b === 0) { n = [n[0] * 0.5, 0.85, n[2] * 0.5]; }
    const f1 = fbm(q[0] * 0.45 + 31, q[2] * 0.45 + q[1] * 0.6, 3, 811), f2 = fbm(q[0] * 1.3 + q[1] * 0.9, q[2] * 1.3 - 17, 2, 977);
    const deep = top - q[1], m = b === 0 ? 1 : sat((drape(q) - deep) / 1.4 + (f1 - 0.5) * 2.4) * 0.95 + sat((f2 - 0.55) * 4) * 0.55, w = sat((level + 1.5 - q[1]) / 1.1);
    let c = mix(ROCK.map((v) => v * (0.8 + 0.3 * f2)), MOSSC.map((v) => v * (0.75 + 0.4 * f1)), sat(m)); c = mix(c, WETC, w * 0.9); if (q[1] < level + 0.25) c = c.map((v) => v * 0.7);
    return { p: q, n, c }; }));
  const put = (v) => { M.p.push(K.x + v.p[0], v.p[1], K.z + v.p[2]); M.n.push(v.n[0], v.n[1], v.n[2]); M.c.push(v.c[0], v.c[1], v.c[2]); M.s.push(SURF.plain, 0); };
  M.at(K.x, 0, K.z, 0);
  R.pick(MOSS);
  { const C = V[0], turf = (q, k) => { const f = fbm(q[0] * 0.6 + 5, q[2] * 0.6, 2, 613); return { p: q, n: [0, 1, 0], c: mix(TURFC, MOSSC, sat(f * 1.4 - 0.2)).map((v) => v * k * (0.8 + 0.35 * f)) }; };
    const I = C.map((v) => turf([v.p[0] * 0.55, top + 0.05, v.p[2] * 0.55], 1)), O = turf([0, top + 0.08, 0], 1);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; put(O); put(I[j]); put(I[i]); put(I[i]); put(I[j]); put(C[j]); put(I[i]); put(C[j]); put(C[i]); }
    /* grass in the turf */
    for (let i = 0; i < 90; i++) { const a = L.range(0, 6.283), q = rings[0][Math.floor(a / 6.283 * N) % N], rr = Math.hypot(q[0], q[2]) * Math.sqrt(L.range(0.02, 0.96)), x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = L.range(0.18, 0.42), w = L.range(0.03, 0.06);
      M.ink(L.pick(BLADE), SURF.plain, 0.12);
      for (let k = 0; k < 3; k++) { const d = L.range(0, 6.283), cx = Math.cos(d), cz = Math.sin(d), A = [x - cz * w, top + 0.02, z + cx * w], B = [x + cz * w, top + 0.02, z - cx * w], T = [x + cx * h * 0.4, top + h, z + cz * h * 0.4]; M.tri(A, B, T, 0.7, 0.7, 1.1).tri(B, A, T, 0.7, 0.7, 1.1); } } }
  for (let b = 0; b + 1 < NB; b++) {
    const U = rings[b], Lw = rings[b + 1], A = V[b], B = V[b + 1];
    if (b === 0 || b > more.length) for (let i = 0; i < n; i++) { if (!Lw.ledge) { if (R.range(0, 1) < 0.2) R.pick(WOODS); } else R.pick(MOSS); R.range(0, 1); }   /* the stream's draws, kept as they were: the stones awash come off it after this */
    for (let i = 0; i < N; i++) { const j = (i + 1) % N;
      if ((i + b) % 2) { put(B[j]); put(B[i]); put(A[i]); put(B[j]); put(A[i]); put(A[j]); } else { put(B[j]); put(B[i]); put(A[j]); put(B[i]); put(A[i]); put(A[j]); } }
    { const y1 = Math.min(U.y, top - 0.3), yb = Lw.y - (Lw.y <= y0 + 0.01 ? 3 : 0); if (U.y - Lw.y > 0.2 && y1 - yb > 0.05) zone.prism(U.map((q, j) => [K.x + (q[0] + Lw[j][0]) / 2, K.z + (q[2] + Lw[j][2]) / 2]), yb, y1); }   /* the last hand under the crown is the floor's: the land's core inside has its ground there */
  }
  zone.prism(rings[0].map((q) => [K.x + q[0] * 0.97, K.z + q[2] * 0.97]), 0, 0, top);
  /* a few stones sunk in the turf at its rim, low enough to walk over */
  for (let i = 0; i < 5; i++) { const a = 1.2 + i * 1.1 + R.range(-0.3, 0.3), r = D.crown * R.range(0.62, 0.8), s = R.range(0.2, 0.42);
    M.at(K.x + Math.cos(a) * r, top, K.z + Math.sin(a) * r, R.range(0, 3)).ink((R.pick(WOODS), 0x5f5c52), SURF.plain, 0.14).box(0, s * 0.12, 0, s * R.range(1, 1.5) * 0.8, s * 0.22, s * 0.8, 0, 0.55); }
  M.at(0, 0, 0, 0);
  return base;
}
