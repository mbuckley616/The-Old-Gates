/* The Vault of the Tide, its numbers (Session 3619; docs/regions/ironhaven-dungeons.md). Every measured length of the place is in
   `T`, and nothing else in its modules has one of its own. How a later piece joins on is at the head of `ironhaven-vault-parts.js`.

   THE METRES. The plan's own zero for heights: the floor at 4, the water out at 2, the water in at 58, the quay at 60. North is
   -z as everywhere: you come in at the north, down a stair under the lake, and the hall's middle is x 0, z 0. A length `u` along the
   plan's drawing is z = u - 65. An angle `a` in the hall is measured from the north (the quay), round by the east: x = r sin a,
   z = -r cos a.
   WHAT IS NOT AS THE DRAWING HAS IT, so that water can rise anywhere without a body being caught under stone: everything that
   touches the water stands on the floor (the quay, its stair, the far landing, the rim stair: no ledges with air under them), and
   the two ways off the hall's far wall lie side by side, not one over the other. So the ground is one height at every place
   (`ground`), and only the bridge and the two landings it joins lie over anything, all of them above the highest water.

   This file imports nothing of the game's, so anything may import it. */
export const T = {
  R: 65, FLOOR: 4, OUT: 2, IN: 58, WALL: 80, DOME: 10.4,
  SECS: 67,                      /* the water's whole journey, one way (90 until he played it, 26 Dec: "a biiit too long"; Session 3649). The drain's music is written to it: core/vault-scores.js */
  RING: 10,                      /* how long the hall answers a bell */
  ROCK: 300, SOLID: 290,
  /* the stair under the lake: [z, y] down its middle, and how high and wide it is */
  way: { line: [[-157, 106], [-151, 106], [-116, 86], [-110, 86], [-68, 60], [-60, 60]], hw: 4, high: 9 },
  quay: { x0: -10, x1: 10, z: -55, y: 60 },
  /* THE ROUND WALL (Session 3649): four tiers of arches, each a recess one can stand in: `n` round the hall, the first turned `off` of a
     share from the quay; the sill, where the head springs, half its width. The fourth's sill is a step under the full water, so that a
     swimmer walks in. `inset`: how deep they are, and `room` how far in there is ground. `bands`: the courses that stand out between, y0, y1, how far */
  tiers: [{ n: 18, off: 0.5, y0: 4, y1: 23, sill: 4, spring: 13.8, hw: 7.2 }, { n: 22, off: 0, y0: 25, y1: 41, sill: 25.5, spring: 33, hw: 6 }, { n: 26, off: 0, y0: 43, y1: 55.2, sill: 43.5, spring: 48.4, hw: 5 }, { n: 30, off: 0, y0: 56.6, y1: 80, sill: 57.1, spring: 64.9, hw: 4.1 }],
  inset: 2.2, room: 2.15, bands: [[23, 25, 0.7], [41, 43, 0.7], [55.2, 56.6, 0.5], [78.4, 80, 1.5]],
  /* those of them that are ways through: tier, which, and their own sill, spring and half width */
  ways: [{ t: 3, i: 0, sill: 60, spring: 65, hw: 4 }, { t: 3, i: 16, sill: 60, spring: 63.5, hw: 3.5 }, { t: 0, i: 8, sill: 4, spring: 7.5, hw: 3.5 }],
  /* the rim stair: from the quay's east side round by the east. Four flights of 14, a landing after each but the last */
  rim: { r0: 59.5, flight: 19.5, rest: 5, drop: 14, n: 4 },
  /* the short stairs up to the bridge's two ends: up one lane along the wall, a turn, and back up the other */
  lane: { in0: 57.6, in1: 61.2, run: 10.5, turn: 5, mid: 67, top: 74 },
  bridge: { y: 74, hw: 2.5, thick: 1.8, z0: -55, z1: 53 },
  landing: { near: [-9.9, 2.5, -65, -55], far: [-17.9, 2.5, 53, 65] },   /* x0, x1, z0, z1, at the bridge's height */
  pier: { x0: -18.5, x1: 2.5, z: 53, y: 60, steps: [-7, -2.6, 6.8, 55.4] },   /* the far landing at the water's edge, and the steps into the water before it: x0, x1, how long, how low */
  giant: { x: 0, z: -17, top: 60, head: 70, hands: [10, 15.6], half: [6.6, 9.4], waist: [4.6, 7.7], yaw: 0.72 },   /* `yaw`: turned from the east toward the quay, which sees three quarters of its face */
  /* the giant's cloak behind it, in steps no taller than one may drop without hurt: a way down off its shoulders */
  cloak: { n: 9, rise: 6, run: 1.5, hw: 5 },
  deep: { x: 26, z: 25, r: 22, y: -16, ramp: { r0: 18.4, run: 31, a: Math.PI * 1.02 }, grate: { x: 26, z: 46, y: -8 } },   /* the last pool, off the bridge's line; its ramp goes down round its wall */
  /* WHERE THE GREAT GATE STANDS (Session 3788): the last pool is open on its east side, in a cut through the hall's floor as deep as it
     is, from one joint of its wall to another (`a0` to `a1`, angles about the pool); in the cut a shelf `step` over the bed, and on it the gate,
     its face at `front`. The shelf is only what lies beyond the pool's own round: within that the bed is as it was */
  heart: { a0: 0.8377, a1: 2.4155, x1: 60.2, z0: 10.27, z1: 41.47, front: 48.4, z: 25, step: 3, rise: 1.4, door: 4.6, foot: -17 },
  pools: [{ x: -33, z: -12, r: 6.5, y: 2.9, top: 3.75 }, /* and one right under the far steps, deep enough to leap into: the way down for whoever is left on them, their gate still barred */ { x: -4.8, z: 39.2, r: 7, y: -1.6, top: 3.75, lip: 2.2, shelf: 1.7 }],
  drains: [[26, 25, 9], [-33, -12, 4.2], [-20, 33, 3.6]],   /* x, z, how wide the whirl */
  pass: { x0: 7.8, x1: 14.8, z1: 76, high: 7 },
  /* what draws one on when the hall is empty: the great fall's water and the last of the deep pool's run over the slabs and down the passage
     (courses of x, z, half width; the fall's own goes into the pool under the far steps and out at its other side), to a round of day in the pillar hall's roof, straight ahead of whoever looks in */
  runs: [[[-19.4, 50.6, 1.7], [-16, 48.6, 1.4], [-13, 46, 1.4], [-10.6, 43.2, 1.9]], [[1.4, 42.4, 1.7], [4.2, 47.5, 1.3], [7.6, 53.5, 1.6], [10.4, 60, 2], [11.3, 66, 2], [11.3, 73, 1.9], [11.3, 80, 1.9], [11.2, 87, 2.8]], [[14.6, 44.6, 1.5], [15.2, 50, 1.2], [13.6, 56, 1.4], [12, 62, 1.6]]],
  beacon: { x: 11.3, z: 90.7, r: 1.7 },
  pillars: { x0: -7, x1: 23, z0: 76, z1: 112, high: 9, r: 0.95, xs: [-1.5, 3.6, 8.2, 14.4, 19], zs: [81, 87.5, 94, 100.5] },
  well: { x: -13.5, z: 105.5, r: 5.5, low: -4, top: 68, shelf: -10.2, door: 3, ramp: [103.4, 107], run: 3.2, toe: 0.2, eye: 4.6, weed: [8.6, 14.4, 20.2, 25.6, 39.8, 45.6, 51.4] },   /* `eye`: the round of lake in its roof; `weed`: the heights of its broken ledges */   /* the floor east of `shelf` is dry with the water out: the second bell's. West of it is water always */
  niche: { x0: -16, x1: -11, z1: 118.5, y: 30, high: 6 },
  gallery: { x0: -17, x1: -10, z1: 100.4, y: 60, high: 7, slope: 7, low: 55.8 },
  eye: { x: 0, z: 3, r: 12, y: 90.4, pane: 92 },
  falls: [{ a: -0.86, w: 3, r: 62.6 }, { a: Math.PI + 0.36, w: 4, r: 55.6 }],   /* they never stop; from under the rim, at 77 */
  FALL: 77,
  /* the three bells: where each hangs, how large it is, and where one stands to ring it by hand */
  bells: [
    { id: 'quay', name: 'the first bell', x: 5.2, z: -57.2, y: 60, hang: 2.05, r: 0.62, pitch: 1 },
    { id: 'well', name: 'the second bell', x: -9.0, z: 103.2, y: 4, hang: 2.05, r: 0.62, pitch: 1.12 },
    { id: 'great', name: 'the great bell', x: -5.6, z: -60.6, y: 74, hang: 2.7, r: 1.25, pitch: 0.56 },
  ],
  /* the two gates that open from one side: the far one from the gallery, the near one from the bridge */
  gates: [
    { id: 'gallery', x: -4.8, z: 53.25, along: 'x', w: 4.4, y: 60, high: 2.7, from: [0, 1] },
    { id: 'stair', x: -10.15, z: -58.6, along: 'z', w: 3.5, y: 74, high: 2.7, from: [1, 0] },
  ],
  /* a fall into the water (`soft`): how much of it must lie under its top for a fall at so many metres a second to do no hurt */
  dive: { easy: 17, shallow: 2, hard: 34, deep: 4.6 },
  wake: [0, -60.5, Math.PI, 60],
};
const { R, FLOOR, ROCK } = T;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1), TAU = Math.PI * 2;
export const angle = (x, z) => Math.atan2(x, -z);                          /* 0 at the quay, round by the east */
export const at = (a, r) => [r * Math.sin(a), -r * Math.cos(a)];
const wrap = (a) => { while (a < -Math.PI) a += TAU; while (a > Math.PI) a -= TAU; return a; };
export const RIM0 = Math.asin(T.quay.x1 / 62), RIMR = 62;                   /* where the rim stair leaves the quay, and the radius its lengths are measured at */
export const RIM_LONG = T.rim.n * T.rim.flight + (T.rim.n - 1) * T.rim.rest;
export function rimY(s) {
  const { flight, rest, drop, n } = T.rim; let y = T.quay.y;
  for (let i = 0; i < n; i++) { if (s <= flight) return y - drop * clamp(s / flight, 0, 1); s -= flight; y -= drop; if (i < n - 1) { if (s <= rest) return y; s -= rest; } }
  return y;
}
export const RB = R + T.room;                                               /* how far out the round wall's recesses go, for a body's middle */
/* one arch of the wall: its own sill, spring and half width, or those of a way through */
export const arch = (t, i) => T.ways.find((w) => w.t === t && w.i === i) || T.tiers[t];
/* the recess a place in the ring lies in, for one whose feet are at y: how high its head is there, or null (a pier, or the open hall) */
export function recess(x, z, y) {
  const r = Math.hypot(x, z); if (r <= R || r > RB + 0.01) return null; const a = angle(x, z);
  for (let t = 0; t < T.tiers.length; t++) { const q = T.tiers[t]; if (y >= q.y1 - 1) continue; const s = TAU / q.n, k = (a < 0 ? a + TAU : a) / s - q.off, i = Math.round(k), u = Math.abs(k - i) * s * R, A = arch(t, ((i % q.n) + q.n) % q.n); return u > A.hw ? null : A.spring + Math.sqrt(A.hw * A.hw - u * u); }
  return null;
}
/* the high recesses each have a small round of bronze at the back, which moves the water as a bell does: or one who stood in one while
   the water left would be left there. Where each hangs: its place, its sill, its angle. None where a stair or a landing fills the recess */
export const PLATES = []; export function plates() {
  if (!PLATES.length) T.tiers.forEach((q, t) => { for (let i = 0; t && i < q.n; i++) { const a = (i + q.off) * TAU / q.n, [x, z] = at(a, R + 1), [bx, bz] = at(a, R + T.inset - 0.1); if (arch(t, i) === q && ground(x, z) < q.sill - 1) PLATES.push({ x, z, bx, bz, a, y: q.sill, t, i, hw: q.hw }); } });
  return PLATES;
}
export const wayY = (z) => { const L = T.way.line; for (let i = 1; i < L.length; i++) if (z <= L[i][0]) return mix(L[i - 1][1], L[i][1], (z - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };
/* the two double stairs: where each begins, and which way round it goes */
export const TWINS = [{ id: 'near', a: -Math.asin(10 / 62), dir: -1, foot: 60 }, { id: 'far', a: Math.PI + Math.asin(18.5 / 62), dir: 1, foot: 60 }];
/* a twin's height at a place: undefined off it. Its lanes are straight up and down; between them the inner one's own side is the wall */
export function twinY(t, a, r) {
  const L = T.lane; if (r < L.in0) return undefined; const s = wrap(a - t.a) * t.dir * RIMR; if (s < (r < L.in1 ? 0 : -1.2) || s > L.run + L.turn) return undefined;
  if (s > L.run) return L.mid; const k = clamp(s / L.run, 0, 1); return r < L.in1 ? mix(L.top, L.mid, k) : mix(t.foot, L.mid, k);
}
/* the cut the gate stands in, beyond the pool's own round */
export const inHeart = (x, z) => { const Q = T.heart; return x > 38 && x < Q.x1 && z > Q.z0 && z < Q.z1 && Math.hypot(x - T.deep.x, z - T.deep.z) >= T.deep.r; };
/* the way in at the gate's foot: broad steps out of the pool, and level from there in between its leaves (Session 3833) */
export const atGate = (x, z) => x > 44.5 && x < T.heart.front + 6 && Math.abs(z - T.heart.z) < T.heart.door;
export const gateRise = (x) => clamp((x - 44.7) / 3.6, 0, 1) * T.heart.rise;
export const rampS = (x, z) => { const D = T.deep; let a = Math.atan2(x - D.x, -(z - D.z)) - D.ramp.a; while (a < 0) a += TAU; return a * 20; };
/* the ground: one height at every place, and rock where there is no room at all */
export function ground(x, z) {
  const r = Math.hypot(x, z), W = T.well;
  if (z < -R + 1.5 && z >= T.way.line[0][0] && Math.abs(x) <= T.way.hw) return wayY(z);
  const V = T.gallery, H0 = T.pass; if (r > R && z > 0 && r <= RB) { if (x >= H0.x0 && x <= H0.x1) return FLOOR; if (x >= V.x0 && x <= V.x1) return V.y; }
  if (r <= RB) {   /* the hall, and the recesses of its wall: behind a stair or a landing they are its own height */
    const Q = T.quay, P = T.pier, D = T.deep; 
    if (r > T.lane.in0) {
      const a = angle(x, z); if (r > T.rim.r0 && a > 0 && a < 2) { const s = (a - RIM0) * RIMR; if (s > -1.5 && s < RIM_LONG) return rimY(Math.max(0, s)); }
      if (x < 0) for (const t of TWINS) { const y = twinY(t, a, r); if (y !== undefined) return y; }
    }
    if (z < Q.z && x >= Q.x0 && x <= Q.x1) return Q.y;
    if (z > P.z && x >= P.x0 && x <= P.x1) return P.y;
    const st = P.steps; if (z > P.z - st[2] && z <= P.z && x >= st[0] && x <= st[1]) return mix(P.y, st[3], (P.z - z) / st[2]);
    const d = Math.hypot(x - D.x, z - D.z);
    if (x > 44.5 && atGate(x, z)) return D.y + gateRise(x);
    if (d < D.r) { if (d > D.ramp.r0) { const s = rampS(x, z); if (s < D.ramp.run) return mix(FLOOR, D.y, s / D.ramp.run); } return D.y; }
    if (inHeart(x, z)) return D.y + T.heart.step;
    for (const q of T.pools) { const e = Math.hypot(x - q.x, z - q.z); if (e < q.r) { const l = q.lip || 1.6; return q.shelf && (e < q.r - l || z > q.z) ? q.y : mix(q.shelf || q.y, FLOOR, (e - q.r + l) / l); } }
    return FLOOR;
  }
  const H = T.pass; if (z > 0 && z < H.z1 + 0.05 && x >= H.x0 && x <= H.x1) return FLOOR;
  const G = T.gallery, w = Math.hypot(x - W.x, z - W.z);
  if (w <= W.r) { if (x > W.shelf) return FLOOR; const [r0, r1] = W.ramp; if (z > r0 && z < r1 && x > W.shelf - W.run) return mix(FLOOR, W.toe, (W.shelf - x) / W.run); return W.low; }
  const P = T.pillars; if (z >= P.z0 && z <= P.z1 && x >= P.x0 && x <= P.x1) return FLOOR;
  if (x > W.x && x < P.x0 && Math.abs(z - W.z) <= W.door) return FLOOR;
  if (z > 60 && z < G.z1 + 0.6 && x >= G.x0 && x <= G.x1) return mix(G.y, G.low, (z - (G.z1 - G.slope)) / G.slope);
  const N = T.niche; if (z > W.z && z <= N.z1 && x >= N.x0 && x <= N.x1) return N.y;
  return ROCK;
}
/* the low rooms, whose ceiling the water reaches: 'pass', 'pillars', 'neck' (between them and the well) and 'niche'; else null */
export function chamber(x, z) {
  if (Math.hypot(x, z) <= RB) return null; const W = T.well, P = T.pillars, H = T.pass, N = T.niche;
  if (Math.hypot(x - W.x, z - W.z) <= W.r) return null;
  if (z > 0 && z < H.z1 && x >= H.x0 && x <= H.x1) return 'pass';
  if (z >= P.z0 && z <= P.z1 && x >= P.x0 && x <= P.x1) return 'pillars';
  if (x > W.x && x < P.x0 && Math.abs(z - W.z) <= W.door) return 'neck';
  if (z > W.z && z <= N.z1 && x >= N.x0 && x <= N.x1) return 'niche';
  return null;
}
export const domeY = (x, z) => { const E = T.eye, k = Math.hypot(x, z) / R; if (Math.hypot(x - E.x, z - E.z) < E.r) return E.pane; return T.WALL + T.DOME * Math.sqrt(Math.max(0, 1 - k * k)); };
export function roof(x, z) {
  const c = chamber(x, z); if (c) return c === 'pass' ? FLOOR + T.pass.high : c === 'niche' ? T.niche.y + T.niche.high : FLOOR + T.pillars.high;
  { const r = Math.hypot(x, z); if (r <= R || (r <= RB && !(z < 0 && Math.abs(x) <= T.way.hw))) return domeY(x, z); }
  if (z < 0) return wayY(z) + T.way.high;
  if (Math.hypot(x - T.well.x, z - T.well.z) <= T.well.r) return T.well.top;
  return T.gallery.y + T.gallery.high;
}
/* the water's top at so many seconds from the bell, going to `to`: slow, then fast, then slow */
export const curve = (t, coming) => { const k = clamp(t / T.SECS, 0, 1), e = k * k * (3 - 2 * k); return coming ? mix(T.OUT, T.IN, e) : mix(T.IN, T.OUT, e); };
/* how deep the water must be for one who meets it at `sp` metres a second */
export const needs = (sp) => { const D = T.dive; return mix(D.shallow, D.deep, (sp - D.easy) / (D.hard - D.easy)); };
