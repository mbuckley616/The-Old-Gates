/* global THREE */
/* Ironhaven, piece 2: the wall, its towers and the four gates, walked, with stairs (docs/regions/ironhaven.md, "Walls and
   gates"; Session 3540). One wall about 1,575 m round on `PLAN.wall`, 14 m tall with a walk 4 m wide between an outer
   parapet with merlons and a low inner one; nineteen round towers of 22 m; four gates, each two towers and what stands
   between them. Dark stone, heavy; what is fine in it is iron: the Lake Gate's door leaves, the portcullises, the
   fire baskets on every tower, the banner-irons.

   How it is laid out. The wall is a ring of NODES, each a round tower, and LINKS between neighbours: a stretch of wall,
   or a gate (a gate is the link between its own two towers). The walk goes right round at one height rule, `topY(z)`:
   14 m over `baseY(z)`, which is the city's ground (`streetY`) made level about each gate, so that a gate's deck and
   the two stretches that meet it are one height. It is a function of z alone, so every floor of the walk (each
   stretch, each tower's room, each gate's deck) answers with it and no two disagree at a join. The walk passes
   THROUGH every tower by two doors and a round room, and over every gate through the room above its arch.
   Stairs: a stone flight up the wall's inner face beside every gate and at every third tower, and from the walk beside
   each of those towers a flight hung on the wall's inner side up to the tower's top. Every other top is reached by
   the leap a player has here.

   Two meshes, near and far, in a `THREE.LOD` about the city's middle: within `NEAR` of it the near one, beyond it the
   far one (the same stone in fewer faces; from the Brow it is always the far one). What is solid is made once, with
   the near one.

   The gates. The Lake Gate (south, on the causeway) is the great one and stands open: twin towers of 30 m, iron
   leaves 12 m tall swung in, the portcullis drawn up, a terrace over the King's Way behind. The Royal Gate (east) is
   as large and is shut, leaves closed and portcullis down: La Route Royale is shut until the commission (canon, Q7).
   The West Gate is the old town's working gate, lower, with oak leaves open and a timber gallery over its arch. The
   Mine Gate is narrow and shut by its portcullis alone: the north road is drawn and shut. A shut gate stops nobody who
   can leap the wall; it is there to say the road is shut. Names are the paper's drafts.

   This piece owns from z = -80 north at the Lake Gate; its two towers stand 7 m south of that line on the quay's
   strip, which the causeway's piece is told of. Nobody lives here: no person, chest, enemy or line of talk. */
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { lerp, smooth, clamp } from '../core/util.js';
import { PLAN } from './ironhaven.js';
import { PORT, at as portAt } from './ironhaven-rooms-lakegate-port.js';

const TALL = PLAN.wallTall, CITY = { x: 0, y: 240, z: -300 }, NEAR = 540;
/* the wall's cross-section: half its thickness, half the walk, the two parapets' heights, a merlon's top, a bay */
const W = { half: 2.6, walk: 2.0, sill: 1.0, inner: 0.9, merlon: 2.1, bay: 2.4, plinth: 0.5 };
const TOWER = { r: 5.6, tall: PLAN.towerTall, ring: 2.0, door: 1.3, head: 3.0, room: 4.6, crown: 0.7 };
const TUCK = 0.7;   /* how much further than its last bay a stretch's faces run, inside the tower it meets */
const STAIR = { wide: 2.2, slope: 0.7, riser: 0.25, hung: 1.7, reach: 6.0 };
/* the ground the wall is built to: the city's own, level about each gate (south of z = -95 for the Lake Gate, from
   -286 to -380 for the West and Royal Gates, north of -480 for the Mine Gate) */
export const baseY = (z) => (z >= -95 ? PLAN.lakeGate.y : z >= -286 ? PLAN.lakeGate.y + (PLAN.square.y - PLAN.lakeGate.y) * (-95 - z) / 191 : z >= -380 ? PLAN.square.y : PLAN.square.y + 6 * smooth(-380, -480, z));
export const topY = (z) => baseY(z) + TALL;

const unit = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
/* the gates: which corner of `PLAN.wall` each stands on, which way is out, half its passage, the arch's crown, its
   towers, how far the block runs out (front) and in (back) from the wall's line */
export const GATES = {
  lake: { name: 'The Lake Gate', corner: 1, at: PLAN.lakeGate, out: [0, 1], half: 4.5, rise: 3.4, crown: 12.6, pier: 2, turret: true, R: 7, tall: 30, front: 3, back: -18, terrace: true, doors: 'iron', open: true, port: 'up', pale: true, flights: 2, roof: 20 },
  royal: { name: 'The Royal Gate', corner: 4, at: PLAN.royalGate, out: [1, 0], half: 4.5, rise: 3.4, crown: 12.6, pier: 2, turret: true, R: 7, tall: 30, front: 3, back: -9, doors: 'iron', open: false, port: 'down', pale: true, bands: true, flights: 2, roof: 23 },
  mine: { name: 'The Mine Gate', corner: 9, at: PLAN.mineGate, out: unit(-50, -146), half: 2.3, rise: 2.3, crown: 6.6, pier: 1.5, R: 5.2, tall: 24, front: 2.5, back: -7, doors: null, port: 'down', flights: 1, roof: 19.5 },
  west: { name: 'The West Gate', corner: 11, at: PLAN.westGate, out: [-1, 0], half: 3, rise: 3, crown: 7.5, pier: 1.5, R: 5.2, tall: 24, front: 2.5, back: -7, doors: 'oak', open: true, port: 'up', timber: true, flights: 1, roof: 19 },
};
/* towers between the corners, by the stretch they stand on */
const MIDS = { 0: 2, 1: 2, 3: 1, 4: 1, 5: 1, 7: 1, 10: 1, 11: 1 };

const STONE = [0x5f6268, 0x5a5d63, 0x64676e, 0x565960], DARK = 0x44474d, PAVE = 0x6c6e72, IRON = 0x24262b, IRON_L = 0x3a3d44, PALE = 0xc6bea9, CRIMSON = 0x8c1d19, GILT = 0xb38d30, OAK = 0x4d3a27, OAK_D = 0x35281c, SLATE = 0x3b4049, FIRE = 0xff8a30, SLIT = 0x1b1a18, BOARD = 0x7d6547, FRAME = 0x2c2118;

/* ---------------- the ring ---------------- */
function ring() {
  const N = [], P = PLAN.wall, n = P.length, gateAt = {};
  for (const k in GATES) gateAt[GATES[k].corner] = GATES[k];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], g = gateAt[i];
    if (g) {
      /* a gate's own frame: +z out, x along the ring; its two towers either side of the passage */
      g.yaw = Math.atan2(g.out[0], g.out[1]); g.c = g.half + g.pier + g.R; g.y = baseY(a[1]);
      const c = Math.cos(g.yaw), s = Math.sin(g.yaw);
      for (const side of [-1, 1]) N.push({ x: a[0] + side * g.c * c, z: a[1] - side * g.c * s, R: g.R, top: g.y + g.tall, gate: g, side });
    } else N.push({ x: a[0], z: a[1], R: TOWER.r });
    const m = MIDS[i] || 0;
    for (let k = 1; k <= m; k++) N.push({ x: lerp(a[0], b[0], k / (m + 1)), z: lerp(a[1], b[1], k / (m + 1)), R: TOWER.r });
  }
  let plain = 0;
  N.forEach((t, i) => {
    t.i = i; if (t.top === undefined) t.top = baseY(t.z) + TOWER.tall;
    if (!t.gate) t.stair = plain++ % 3 === 0;
    const p = N[(i + N.length - 1) % N.length], q = N[(i + 1) % N.length];
    t.doors = [Math.atan2(p.z - t.z, p.x - t.x), Math.atan2(q.z - t.z, q.x - t.x)]; t.gaps = [];
  });
  /* the links, and the flights on each: `up` a stone flight from the ground to the walk, landing a bay from the tower
     at that end; `hung` a flight from the walk to the top of the tower at its far end */
  const L = N.map((a, i) => { const b = N[(i + 1) % N.length]; return { a, b, len: Math.hypot(b.x - a.x, b.z - a.z), gate: a.gate && a.side < 0 ? a.gate : null, up: [], hung: false }; });
  N.forEach((t, i) => {
    const after = L[i], before = L[(i + N.length - 1) % N.length];
    if (t.gate && t.side > 0) after.up.push(-1);
    if (t.gate && t.side < 0 && t.gate.flights > 1) before.up.push(1);
  });
  N.forEach((t, i) => {
    if (!t.stair) return; const after = L[i], before = L[(i + N.length - 1) % N.length];
    if (!after.up.length && after.len > 40) after.up.push(-1);
    if (before.len > 48 || !before.up.includes(-1)) before.hung = true;
  });
  return { N, L };
}

/* ---------------- the tools: one frame at a time, drawn into one mesher, solids into the zone ---------------- */
const _u = new THREE.Vector3(), _v = new THREE.Vector3();
function tools(M, zone) {
  let fx = 0, fy = 0, fz = 0, yaw = 0, c = 1, s = 0, pick = 0;
  const K = {
    M, zone,
    at(x, y, z, a = 0) { fx = x; fy = y; fz = z; yaw = a; c = Math.cos(a); s = Math.sin(a); M.at(x - CITY.x, y - CITY.y, z - CITY.z, a); return K; },
    w: (lx, lz) => [fx + lx * c + lz * s, fz - lx * s + lz * c],
    box(lx, lz, hx, hz, y0, y1, turn = 0) { if (!zone) return null; const [x, z] = K.w(lx, lz); return zone.box(x, z, hx, hz, yaw + turn, fy + y0, fy + y1); },
    circle(lx, lz, r, y0, y1) { if (!zone) return null; const [x, z] = K.w(lx, lz); return zone.circle(x, z, r, fy + y0, fy + y1); },
    /* a floor by its middle and half sizes in the frame; `y` a height, or a function of a place of the FRAME */
    floor(lx, lz, hx, hz, y, turn = 0) {
      if (!zone) return {}; const [x, z] = K.w(lx, lz), ct = Math.cos(turn), st = Math.sin(turn), oy = fy;
      return zone.floor(x, z, hx, hz, yaw + turn, typeof y === 'function' ? (a, b) => oy + y(lx + a * ct + b * st, lz - a * st + b * ct) : fy + y);
    },
    stone(hex) { M.ink(hex === undefined ? STONE[pick++ % STONE.length] : hex, SURF.ruin, 0.05); return K; },
    ink(hex, surf = SURF.plain, jit = 0.04) { M.ink(hex, surf, jit); return K; },
    /* a face by its four corners in any order round it, turned to look along `n` */
    face(a, b, cc, d, n, ka = 1, kb = 1, kc = 1, kd = 1) {
      _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(_v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]));
      if (_u.x * n[0] + _u.y * n[1] + _u.z * n[2] >= 0) M.quad(a, b, cc, d, ka, kb, kc, kd); else M.quad(a, d, cc, b, ka, kd, kc, kb);
      return K;
    },
    tri(a, b, cc, n) {
      _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(_v.set(cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]));
      if (_u.x * n[0] + _u.y * n[1] + _u.z * n[2] >= 0) M.tri(a, b, cc); else M.tri(a, cc, b);
      return K;
    },
    /* a block from x0 to x1 and z0 to z1, its foot `b` and its top `t` each a height or [at x0, at x1]; `skip`: 1 the
       top, 2 the foot (left out unless asked for: `under`), 4 the x0 end, 8 the x1 end, 16 the z0 side, 32 the z1 side */
    slab(x0, x1, z0, z1, b, t, skip = 0, under = false, foot = 0.85) {
      const B = typeof b === 'number' ? [b, b] : b, T = typeof t === 'number' ? [t, t] : t;
      const p = (x, z, top) => [x ? x1 : x0, (top ? T : B)[x], z ? z1 : z0];
      if (!(skip & 1)) K.face(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), [0, 1, 0]);
      if (under) K.face(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
      if (!(skip & 4)) K.face(p(0, 0, 0), p(0, 1, 0), p(0, 1, 1), p(0, 0, 1), [-1, 0, 0], foot, foot, 1, 1);
      if (!(skip & 8)) K.face(p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1), [1, 0, 0], foot, foot, 1, 1);
      if (!(skip & 16)) K.face(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), [0, 0, -1], foot, foot, 1, 1);
      if (!(skip & 32)) K.face(p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1), [0, 0, 1], foot, foot, 1, 1);
      return K;
    },
    /* part of a drum's skin between two bearings, looking out (1) or in (-1) */
    arc(r, a0, a1, y0, y1, out = 1, k0 = 1, k1 = 1) {
      const am = (a0 + a1) / 2, P = (a, y) => [r * Math.cos(a), y, r * Math.sin(a)];
      return K.face(P(a0, y0), P(a1, y0), P(a1, y1), P(a0, y1), [out * Math.cos(am), 0, out * Math.sin(am)], k0, k0, k1, k1);
    },
    /* a flat ring between two bearings and two radii, looking up (1) or down (-1) */
    fan(r0, r1, a0, a1, y, up = 1) {
      const P = (r, a) => [r * Math.cos(a), typeof y === 'function' ? y(r * Math.sin(a)) : y, r * Math.sin(a)];
      if (r0 < 0.01) return K.tri(P(0, 0), P(r1, a0), P(r1, a1), [0, up, 0]);
      return K.face(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), [0, up, 0]);
    },
  };
  return K;
}
/* the yaw of a box whose long side lies across bearing `a` (a stone of a ring), and of one that lies along it */
const across = (a) => Math.atan2(-Math.cos(a), -Math.sin(a)), along = (a) => -a;

/* a fire basket on three legs: iron, and the fire in it (SURF.ember burns at any hour) */
function brazier(K, x, y, z, k = 1, legs = 3) {
  const M = K.M;
  K.ink(IRON, SURF.plain, 0.04);
  for (let i = 0; i < legs; i++) { const a = i * 2.094 + 0.4; M.box(x + Math.cos(a) * 0.42 * k, y + 0.55 * k, z + Math.sin(a) * 0.42 * k, 0.05 * k, 0.55 * k, 0.05 * k, 0, 0.9); }
  M.drum(x, y + 1.0 * k, z, 0.42 * k, 0.66 * k, 0.5 * k, 8, false, 0.8);
  K.ink(FIRE, SURF.ember, 0.1); M.drum(x, y + 1.4 * k, z, 0.5 * k, 0.3 * k, 0.16 * k, 6, true, 1);
  for (const [ox, oz, r, hh] of [[0.14, -0.1, 0.24, 0.95], [-0.2, 0.08, 0.2, 0.7], [0.06, 0.22, 0.17, 0.55]]) M.drum(x + ox * k, y + 1.5 * k, z + oz * k, r * k, 0, hh * k, 4, false, 1);
}
/* a long banner on an iron arm, hung flat against a drum at bearing `a`: the Crown's crimson with a gilt bar */
function banner(K, R, a, y, drop, wide = 2.2) {
  const M = K.M, e = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)], r = R + 0.55, P = (u, yy, rr = r) => [e[0] * rr + f[0] * u, yy, e[1] * rr + f[1] * u];
  K.ink(IRON, SURF.plain, 0.04); M.box(e[0] * r, y + 0.08, e[1] * r, wide / 2 + 0.3, 0.06, 0.06, across(a), 1);
  for (const u of [-wide / 2 - 0.15, wide / 2 + 0.15]) M.box(e[0] * (R + 0.25) + f[0] * u, y + 0.08, e[1] * (R + 0.25) + f[1] * u, 0.32, 0.05, 0.05, along(a), 1);
  K.ink(CRIMSON, SURF.cloth, 0.05); M.cloth(P(-wide / 2, y), P(wide / 2, y), P(wide / 2, y - drop), P(-wide / 2, y - drop), 0.5);
  K.ink(GILT, SURF.cloth, 0.05); M.cloth(P(-0.22, y - 0.5, r + 0.03), P(0.22, y - 0.5, r + 0.03), P(0.22, y - drop + 0.6, r + 0.03), P(-0.22, y - drop + 0.6, r + 0.03), 0.5);
}

/* a watch turret on a great gate's tower, set back from its face: a drum, a slate cone and an iron spike with a pennant.
   The cone is stood on as it slopes */
const TURRET = { r: 3.3, tall: 9, eave: 4.1, cone: 8.5 };
function turret(K, t, D, af) {
  const M = K.M, T = TURRET, yt = t.top, x = 0, z = 0, seg = D ? 12 : 8, y1 = yt + T.tall;
  K.stone(D ? undefined : STONE[0]); M.drum(x, yt, z, T.r, T.r, T.tall, seg, false, 0.9);
  K.ink(SLATE, SURF.plain, 0.14); M.drum(x, y1 - 0.25, z, T.eave, 0, T.cone + 0.25, seg, false, 0.85);
  if (!D) return;
  K.stone(DARK); M.drum(x, y1 - 0.5, z, T.r + 0.2, T.r + 0.2, 0.3, seg, false, 1);
  K.ink(IRON, SURF.plain, 0.04); M.box(x, y1 + T.cone + 1.2, z, 0.05, 1.4, 0.05, 0, 1);
  K.ink(GILT, SURF.gilt, 0.04); M.drum(x, y1 + T.cone - 0.1, z, 0.16, 0.16, 0.3, 6, true, 1);
  K.ink(CRIMSON, SURF.cloth, 0.05); M.cloth([x, y1 + T.cone + 2.5, z], [x + Math.sin(af) * 2.6, y1 + T.cone + 2.1, z - Math.cos(af) * 2.6], [x + Math.sin(af) * 2.6, y1 + T.cone + 1.9, z - Math.cos(af) * 2.6], [x, y1 + T.cone + 1.4, z], 0.5);
  for (const d of [0, 1.571, 3.142, 4.712]) { const a = af + d; K.ink(SLIT, SURF.window, 0.02); M.box(x + Math.cos(a) * (T.r + 0.02), yt + 5.6, z + Math.sin(a) * (T.r + 0.02), 0.13, 0.8, 0.03, across(a), 1); }
  K.stone(DARK); M.drum(x, yt + 3.6, z, T.r + 0.1, T.r + 0.1, 0.3, seg, false, 1);
  K.circle(x, z, T.r, yt - 0.5, y1);
  const f = K.floor(x, z, T.eave, T.eave, (a, b) => y1 + T.cone * Math.max(0, 1 - Math.hypot(a - x, b - z) / T.eave)); f.in = (a, b) => a * a + b * b < T.eave * T.eave;
}

/* ---------------- a tower ----------------
   Round, battered at the foot, solid to the walk; at the walk a round room with a door to each neighbour; over the
   room a crown that stands out on corbels, a flat top to stand on inside a ring of merlons, and a fire basket */
function tower(K, t, D) {
  const { x, z, R } = t, M = K.M, yt = t.top, seg = 16, da = Math.PI * 2 / seg;
  K.at(x, 0, z, 0);
  let g = 1e9; for (let i = 0; i < 8; i++) g = Math.min(g, heightAt(x + Math.cos(i * 0.785) * (R + 0.8), z + Math.sin(i * 0.785) * (R + 0.8)));
  const lo = topY(z + R), hi = topY(z - R), yc = hi + TOWER.room, ri = R - TOWER.ring, cw = t.gate ? 1.1 : TOWER.crown, rc = R + cw, rs = rc - 0.6, Yl = (lz) => topY(z + lz);
  const gt = t.gate, band = gt && gt.bands;
  if (!D) {
    K.stone(STONE[0]); M.drum(0, g - 3, 0, R + 0.8, R, 7, 10, false, 0.8); M.drum(0, g + 4, 0, R, R, yt - 1.7 - g - 4, 10, false, 1);
    M.drum(0, yt - 1.7, 0, rc, rc, 2.7, 10, true, 1);
    if (gt && gt.turret) turret(K, t, 0, Math.atan2(gt.out[1], gt.out[0]));
    if (band) for (let y = gt.y + 6; y < yt - 4; y += 5.5) { K.ink(PALE, SURF.carved, 0.05); M.drum(0, y, 0, R + 0.06, R + 0.06, 0.9, 10, false, 1); }
    return;
  }
  /* the foot and the shaft, to under the room */
  K.stone(); M.drum(0, g - 3, 0, R + 0.8, R, 7, seg, false, 0.78); K.stone(); M.drum(0, g + 4, 0, R, R, lo - 1 - g - 4, seg, false, 1);
  K.stone(DARK); M.drum(0, g + 3.9, 0, R + 0.12, R + 0.12, 0.35, seg, false, 1);
  if (band) for (let y = gt.y + 6; y < lo - 2; y += 5.5) { K.ink(PALE, SURF.carved, 0.05); M.drum(0, y, 0, R + 0.06, R + 0.06, 0.9, seg, false, 1); }
  K.circle(0, 0, R + 0.5, -1e9, g + 2.2); K.circle(0, 0, R, -1e9, lo - 0.5);
  /* the room's ring, but for its doors */
  const hd = Math.asin(1.75 / (R - 1)), doors = t.doors.slice().sort((a, b) => a - b);
  doors.forEach((a, i) => {
    let b = doors[(i + 1) % doors.length]; if (b <= a) b += Math.PI * 2;
    const a0 = a + hd, a1 = b - hd, n = Math.max(1, Math.ceil((a1 - a0) / da));
    for (let k = 0; k < n; k++) {
      const p0 = lerp(a0, a1, k / n), p1 = lerp(a0, a1, (k + 1) / n), am = (p0 + p1) / 2;
      K.stone().arc(R, p0, p1, lo - 1, yt - 2.4, 1); K.stone(DARK).arc(ri, p0, p1, lo - 0.4, yc, -1, 0.55, 0.8);
      K.box(Math.cos(am) * (R - 1), Math.sin(am) * (R - 1), R * Math.tan((p1 - p0) / 2) + 0.04, 1.0, lo - 0.4, yt, across(am));
    }
  });
  for (const a of t.doors) {
    const e = [Math.cos(a), Math.sin(a)], f = [-Math.sin(a), Math.cos(a)], P = (u, v, y) => [e[0] * u + f[0] * v, y, e[1] * u + f[1] * v], yd = Yl(e[1] * (R - 1)) + TOWER.head;
    for (const s of [-1, 1]) {
      K.stone(DARK); M.box(e[0] * (R - 1.15) + f[0] * s * 1.75, (lo - 1 + yt - 2.4) / 2, e[1] * (R - 1.15) + f[1] * s * 1.75, 1.15, (yt - 2.4 - lo + 1) / 2, 0.45, along(a), 0.9);
      K.box(e[0] * (R - 1.15) + f[0] * s * 1.75, e[1] * (R - 1.15) + f[1] * s * 1.75, 1.15, 0.45, lo - 0.4, yt, along(a));
    }
    K.stone().arc(R, a - hd, a + hd, yd, yt - 2.4, 1); K.stone(DARK).arc(ri, a - hd, a + hd, yd, yc, -1, 0.6, 0.8);
    K.stone(DARK).face(P(ri - 0.1, -1.3, yd), P(R + 0.02, -1.3, yd), P(R + 0.02, 1.3, yd), P(ri - 0.1, 1.3, yd), [0, -1, 0], 0.5, 0.7, 0.7, 0.5);
    K.stone(DARK); M.box(e[0] * (R + 0.08), yd + 0.3, e[1] * (R + 0.08), 0.22, 0.3, 1.75, along(a), 1);
    K.ink(PAVE, SURF.slab, 0.06).face(P(ri - 0.2, -1.3, Yl(P(ri - 0.2, -1.3, 0)[2])), P(R + 0.4, -1.3, Yl(P(R + 0.4, -1.3, 0)[2])), P(R + 0.4, 1.3, Yl(P(R + 0.4, 1.3, 0)[2])), P(ri - 0.2, 1.3, Yl(P(ri - 0.2, 1.3, 0)[2])), [0, 1, 0], 0.6, 1, 1, 0.6);
    K.box(e[0] * (R - 1), e[1] * (R - 1), 1.0, 1.3, yd, yt, along(a));
  }
  /* the room's floor and its ceiling */
  for (let i = 0; i < seg; i++) { K.ink(PAVE, SURF.slab, 0.06).fan(0, ri, i * da, (i + 1) * da, Yl, 1); K.stone(DARK).fan(0, ri, i * da, (i + 1) * da, yc, -1); }
  const f2 = K.floor(0, 0, ri + 0.1, ri + 0.1, (a, b) => Yl(b)); f2.in = (a, b) => a * a + b * b < (ri + 0.1) * (ri + 0.1);
  K.circle(0, 0, ri + 0.3, yc, yt - 0.05);
  /* the crown: corbels, the ring that stands out on them, the top, and its parapet with merlons */
  const gap = (am) => t.gaps.some((q) => Math.abs(Math.atan2(Math.sin(am - q), Math.cos(am - q))) < 0.34);
  for (let i = 0; i < seg; i++) {
    const a0 = i * da, a1 = a0 + da, am = a0 + da / 2, ex = Math.cos(am), ez = Math.sin(am);
    K.stone(DARK); M.box(ex * (R + cw / 2 - 0.05), yt - 2.05, ez * (R + cw / 2 - 0.05), 0.34, 0.35, cw / 2 + 0.05, across(am), 0.8); M.box(ex * (R + cw / 4), yt - 2.6, ez * (R + cw / 4), 0.26, 0.22, cw / 4 + 0.05, across(am), 0.8);
    K.stone().arc(rc, a0, a1, yt - 1.7, yt, 1).fan(R, rc, a0, a1, yt - 1.7, -1);
    K.ink(PAVE, SURF.slab, 0.06).fan(0, rs, a0, a1, yt, 1);
    if (gap(am)) { K.ink(PAVE, SURF.slab, 0.06).fan(rs, rc, a0, a1, yt, 1); continue; }
    K.stone().arc(rc, a0, a1, yt, yt + W.sill, 1).arc(rs, a0, a1, yt, yt + W.sill, -1).fan(rs, rc, a0, a1, yt + W.sill, 1);
    K.box(ex * (rc - 0.3), ez * (rc - 0.3), rc * Math.tan(da / 2) + 0.04, 0.3, yt - 0.2, yt + W.sill, across(am));
    if (i % 2 === 0) { const hx = (rc - 0.3) * Math.tan(da / 2) * 0.66; K.stone(); M.box(ex * (rc - 0.3), yt + (W.sill + W.merlon) / 2, ez * (rc - 0.3), hx, (W.merlon - W.sill) / 2, 0.3, across(am), 1, 2); K.box(ex * (rc - 0.3), ez * (rc - 0.3), hx, 0.3, yt + W.sill - 0.1, yt + W.merlon, across(am)); }
  }
  K.circle(0, 0, rc, yt - 1.7, yt - 0.05);
  const f1 = K.floor(0, 0, rc, rc, yt); f1.in = (a, b) => a * a + b * b < rc * rc;
  const f3 = K.floor(0, 0, rc, rc, yt + W.sill); f3.in = (a, b) => { const q = a * a + b * b; return q < rc * rc && q > (rc - 0.6) * (rc - 0.6); };   /* the parapet's top holds one who comes down on it */
  const ao = Math.atan2(z - CITY.z, x - CITY.x), af = gt ? Math.atan2(gt.out[1], gt.out[0]) : ao;
  if (gt && gt.turret) turret(K, t, 1, af); else brazier(K, 0, yt, 0, gt ? 1.4 : 1.1);
  if (gt && gt.pale && !band) { K.ink(PALE, SURF.carved, 0.05); M.drum(0, lo - 1.5, 0, R + 0.1, R + 0.1, 0.4, seg, false, 1); M.drum(0, yt - 2.9, 0, R + 0.1, R + 0.1, 0.4, seg, false, 1); }
  if (!gt) {
    /* a pennant on an iron pole, on the side away from the city */
    const px = Math.cos(ao) * (R - 0.5), pz = Math.sin(ao) * (R - 0.5), f = [-Math.sin(ao), Math.cos(ao)];
    K.ink(IRON, SURF.plain, 0.04); M.box(px, yt + 3, pz, 0.06, 3, 0.06, 0, 0.9);
    K.ink(CRIMSON, SURF.cloth, 0.05); M.cloth([px, yt + 5.9, pz], [px + f[0] * 2.8, yt + 5.5, pz + f[1] * 2.8], [px + f[0] * 2.8, yt + 5.3, pz + f[1] * 2.8], [px, yt + 4.7, pz], 0.5);
  }
  /* slits that look out of the room, lit from inside by night */
  for (const d of [-0.55, 0, 0.55]) { const a = ao + d; if (t.doors.some((q) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < hd + 0.15)) continue; K.ink(SLIT, SURF.window, 0.02); M.box(Math.cos(a) * (R + 0.02), hi + 1.9, Math.sin(a) * (R + 0.02), 0.11, 0.8, 0.03, across(a), 1); }
  if (gt) {
    /* a gate's tower: slits up its height, the Crown's banner on its face, a fire on an iron arm */
    for (let y = g + 6; y < lo - 3; y += 6) for (const d of [-0.5, 0.5]) { K.ink(SLIT, SURF.window, 0.02); M.box(Math.cos(af + d) * (R + 0.02), y, Math.sin(af + d) * (R + 0.02), 0.11, 0.9, 0.03, across(af + d), 1); }
    if (gt.pale) banner(K, R, af + t.side * 0.12, yt - 3.2, gt.tall * 0.42);
  }
}

/* ---------------- a flight of steps, along x in the frame ----------------
   From (x0, y0) up to (x1, y1), between z0 and z1. `mass`: stone to the ground under it (its open side is z0);
   else it hangs, a slab on brackets. A slope to walk, with a block drawn for each tread (as world/oldgate.js) */
function flight(K, o, D) {
  const { x0, x1, z0, z1, y0, y1, mass, yb } = o, M = K.M, run = Math.abs(x1 - x0), dir = Math.sign(x1 - x0), n = Math.max(2, Math.round((y1 - y0) / STAIR.riser)), r = (y1 - y0) / n;
  const yAt = (x) => y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0), 0, 1);
  if (!D) { if (mass) { K.stone(STONE[1]).face([x0, yb, z0], [x1, yb, z0], [x1, y1, z0], [x0, y0, z0], [0, 0, -1]).face([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], [0, 1, 0]); } return; }
  for (let k = 0; k < n; k++) {
    const xa = lerp(x0, x1, k / n), xb = lerp(x0, x1, (k + 1) / n), ya = y0 + k * r, yy = ya + r;
    K.ink(PAVE, SURF.slab, 0.08).face([xa, yy, z0], [xb, yy, z0], [xb, yy, z1], [xa, yy, z1], [0, 1, 0]);
    K.stone(DARK).face([xa, ya, z0], [xa, yy, z0], [xa, yy, z1], [xa, ya, z1], [-dir, 0, 0], 0.8, 1, 1, 0.8);
  }
  const lowX = Math.min(x0, x1), hiX = Math.max(x0, x1), kerb = 0.32;
  if (mass) {
    K.stone().face([x0, yb, z0], [x1, yb, z0], [x1, y1, z0], [x0, y0, z0], [0, 0, -1], 0.75, 0.75, 1, 1);
    K.stone().face([x0, yb, z0], [x0, yb, z1], [x0, y0, z1], [x0, y0, z0], [-dir, 0, 0]);
  } else {
    K.stone(DARK).face([x0, y0 - 0.55, z0], [x1, y1 - 0.55, z0], [x1, y1 - 0.55, z1], [x0, y0 - 0.55, z1], [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
    K.stone().face([x0, y0 - 0.55, z0], [x1, y1 - 0.55, z0], [x1, y1, z0], [x0, y0, z0], [0, 0, -1]);
    for (let x = lowX + 1.2; x < hiX - 0.5; x += 2.4) { const y = yAt(x) - 0.55; K.stone(DARK); M.box(x, y - 0.7, (z0 + z1) / 2 + 0.2, 0.28, 0.7, (z1 - z0) / 2 - 0.2, 0, 0.8); }
  }
  /* kerbs: the open side always, and the wall's side of a hung flight, which climbs clear of the parapet */
  for (const zk of mass ? [z0] : [z0, z1 - kerb]) {
    K.stone().face([x0, y0, zk], [x1, y1, zk], [x1, y1 + 0.9, zk], [x0, y0 + 0.9, zk], [0, 0, -1]).face([x0, y0, zk + kerb], [x1, y1, zk + kerb], [x1, y1 + 0.9, zk + kerb], [x0, y0 + 0.9, zk + kerb], [0, 0, 1]);
    K.stone().face([x0, y0 + 0.9, zk], [x1, y1 + 0.9, zk], [x1, y1 + 0.9, zk + kerb], [x0, y0 + 0.9, zk + kerb], [0, 1, 0]);
  }
  const m = Math.max(1, Math.ceil(run)), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  for (let i = 0; i < m; i++) {
    const xa = lerp(lowX, hiX, i / m), xb = lerp(lowX, hiX, (i + 1) / m), yl = Math.min(yAt(xa), yAt(xb)), yh = Math.max(yAt(xa), yAt(xb)), cx = (xa + xb) / 2, hx = (xb - xa) / 2;
    K.box(cx, zm, hx, hz, mass ? -1e9 : yl - 0.6, yl - 0.12);
    K.box(cx, z0 + kerb / 2, hx, kerb / 2, yl - 0.3, yh + 0.9);
    if (!mass) K.box(cx, z1 - kerb / 2, hx, kerb / 2, yl - 0.3, yh + 0.9);
  }
  K.floor(xm, zm, run / 2, hz, (a) => yAt(a) + r / 2);
}

/* ---------------- a stretch of wall between two towers ---------------- */
function span(K, L, D) {
  const { a: A, b: B, len } = L, ux = (B.x - A.x) / len, uz = (B.z - A.z) / len, M = K.M;
  K.at(A.x, 0, A.z, Math.atan2(-uz, ux));
  const wz = (x, lat) => A.z + x * uz + lat * ux, Yv = (x, lat) => topY(wz(x, lat)), gnd = (x, lat) => heightAt(A.x + x * ux - lat * uz, wz(x, lat));
  const xa = A.R - 0.6, xb = len - (B.R - 0.6), n = Math.max(1, Math.round((xb - xa) / W.bay)), bl = (xb - xa) / n, bx = (j) => xa + j * bl;
  const top = (lat, dy = 0) => (x) => [x, Yv(x, lat) + dy, lat], abs = (lat, y) => (x) => [x, typeof y === 'function' ? y(x) : y, lat];
  const strip = (x0, x1, ra, rb, nh, ka = 1, kb = 1) => K.face(ra(x0), ra(x1), rb(x1), rb(x0), nh, ka, ka, kb, kb);
  /* where the inner parapet is left open: the bay a flight lands on. [bay, which way the flight climbs, hung] */
  const lands = [];
  for (const dir of L.up) lands.push({ bay: dir > 0 ? n - 2 : 1, dir, hung: false });
  let hungBay = -1;
  if (L.hung) { for (let j = 0; j < n; j++) if (bx(j + 1) <= len - 14.2) hungBay = j; if (hungBay < 3 || lands.some((q) => Math.abs(q.bay - hungBay) < 2)) hungBay = -1; else lands.push({ bay: hungBay, dir: 1, hung: true }); }
  const open = (j) => lands.some((q) => q.bay === j);
  const foot = (x0, x1) => Math.min(gnd(x0, 3.2), gnd(x1, 3.2), gnd(x0, -3.2), gnd(x1, -3.2)) - 2.5;
  const UP = [0, 1, 0], OUT = [0, 0, 1], IN = [0, 0, -1];
  const his = [];
  if (!D) {
    /* far: the two faces and the top in runs of four bays, and each merlon as three faces */
    for (let j = 0; j < n; j += 4) { const x0 = j ? bx(j) : xa - TUCK, x1 = j + 4 < n ? bx(j + 4) : xb + TUCK, yb = foot(x0, x1); K.stone(STONE[0]); strip(x0, x1, abs(W.half, yb), top(W.half, W.sill), OUT, 0.8, 1); strip(x0, x1, abs(-W.half, yb), top(-W.half, W.inner), IN, 0.8, 1); K.ink(PAVE, SURF.slab, 0.06); strip(x0, x1, top(-W.half, W.inner), top(W.half, W.sill), UP); }
    K.stone(STONE[2]);
    for (let j = 0; j < n; j++) { const m0 = bx(j) + bl * 0.2, m1 = bx(j + 1) - bl * 0.22; strip(m0, m1, top(W.half, W.sill), top(W.half, W.merlon), OUT); strip(m0, m1, top(W.walk, W.sill), top(W.walk, W.merlon), IN); strip(m0, m1, top(W.walk, W.merlon), top(W.half, W.merlon), UP); }
  } else {
    /* the two faces carried on into the tower at each end: a tower is a drum of flat sides, and where a face stopped the daylight came between them */
    for (const [x0, x1] of [[xa - TUCK, xa], [xb, xb + TUCK]]) { const yb = foot(x0, x1); K.stone(STONE[0]); strip(x0, x1, abs(W.half, yb), top(W.half, W.sill), OUT, 0.8, 1); strip(x0, x1, abs(-W.half, yb), top(-W.half, W.inner), IN, 0.8, 1); }
    for (let j = 0; j < n; j++) {
    const x0 = bx(j), x1 = bx(j + 1), yb = foot(x0, x1), gap = open(j), cx = (x0 + x1) / 2, hx = bl / 2 + 0.02;
    const g0 = (x) => gnd(x, 3.3);
    K.stone(); strip(x0, x1, abs(W.half, yb), top(W.half, W.sill), OUT, 0.8, 1);
    K.stone(); strip(x0, x1, abs(-W.half, yb), top(-W.half, gap ? 0 : W.inner), IN, 0.8, 1);
    K.ink(PAVE, SURF.slab, 0.06); strip(x0, x1, top(gap ? -W.half : -W.walk), top(W.walk), UP);
    K.stone(); strip(x0, x1, top(W.walk), top(W.walk, W.sill), IN, 0.8, 1); strip(x0, x1, top(W.walk, W.sill), top(W.half, W.sill), UP);
    if (!gap) { strip(x0, x1, top(-W.walk), top(-W.walk, W.inner), OUT, 0.8, 1); strip(x0, x1, top(-W.walk, W.inner), top(-W.half, W.inner), UP); }
    /* the merlon */
    const m0 = x0 + bl * 0.2, m1 = x1 - bl * 0.22, t0 = top(W.walk, W.sill), t1 = top(W.walk, W.merlon), o0 = top(W.half, W.sill), o1 = top(W.half, W.merlon);
    K.stone(); strip(m0, m1, t0, t1, IN); strip(m0, m1, o0, o1, OUT); strip(m0, m1, t1, o1, UP);
    K.face(t0(m0), o0(m0), o1(m0), t1(m0), [-1, 0, 0]).face(t0(m1), o0(m1), o1(m1), t1(m1), [1, 0, 0]);
    /* a course under the parapet, and the plinth with its weathered top */
    K.stone(DARK); strip(x0, x1, top(W.half, -0.85), top(W.half + 0.25, -0.85), [0, -1, 0], 0.7, 0.7); strip(x0, x1, top(W.half + 0.25, -0.85), top(W.half + 0.25, -0.4), OUT); strip(x0, x1, top(W.half + 0.25, -0.4), top(W.half, -0.4), UP);
    K.stone(); strip(x0, x1, abs(W.half + W.plinth, yb), abs(W.half + W.plinth, (x) => g0(x) + 2.3), OUT, 0.75, 0.95); strip(x0, x1, abs(W.half + W.plinth, (x) => g0(x) + 2.3), abs(W.half, (x) => g0(x) + 3.0), [0, 0.6, 0.8]);
    /* a buttress every fifth bay */
    if (j % 5 === 2) { const p0 = cx - 0.9, p1 = cx + 0.9, zb = W.half + 0.75, cap = top(zb, -1.6), wallc = top(W.half, -0.95); K.stone(); strip(p0, p1, abs(zb, yb), cap, OUT, 0.75, 1); strip(p0, p1, cap, wallc, [0, 0.6, 0.8]); K.face(abs(W.half, yb)(p0), abs(zb, yb)(p0), cap(p0), wallc(p0), [-1, 0, 0], 0.75, 0.75, 1, 1).face(abs(W.half, yb)(p1), abs(zb, yb)(p1), cap(p1), wallc(p1), [1, 0, 0], 0.75, 0.75, 1, 1); K.box(cx, W.half + 0.4, 0.9, 0.4, -1e9, Yv(cx, 0) - 1.8); }
    const ys = [Yv(x0, -W.half), Yv(x1, -W.half), Yv(x0, W.half), Yv(x1, W.half)], lo = Math.min(...ys), hi = Math.max(...ys);
    K.box(cx, 0, hx, W.half, -1e9, lo - 0.1); K.box(cx, W.half + W.plinth / 2, hx, W.plinth / 2, -1e9, Math.min(g0(x0), g0(x1)) + 2.3);
    K.box(cx, (W.walk + W.half) / 2, hx, (W.half - W.walk) / 2, lo - 0.3, hi + W.sill);
    if (!gap) K.box(cx, -(W.walk + W.half) / 2, hx, (W.half - W.walk) / 2, lo - 0.3, hi + W.inner);
    K.box((m0 + m1) / 2, (W.walk + W.half) / 2, (m1 - m0) / 2, (W.half - W.walk) / 2, lo + W.sill - 0.1, hi + W.merlon);
    his[j] = hi;
    }
  }
  K.floor(len / 2, 0, len / 2, W.walk, (x, lat) => Yv(x, lat));
  /* the parapets' tops hold whoever comes down on them: a merlon's top, the sill between two, the inner wall's coping */
  if (D) {
    const bay = (x) => Math.floor((x - xa) / bl), on = (x) => { const j = bay(x); return j >= 0 && j < n && his[j] !== undefined; };
    K.floor(len / 2, (W.walk + W.half) / 2, len / 2, (W.half - W.walk) / 2, (x) => { if (!on(x)) return -1e9; const j = bay(x), f = (x - bx(j)) / bl; return his[j] + (f >= 0.2 && f <= 0.78 ? W.merlon : W.sill); });
    K.floor(len / 2, -(W.walk + W.half) / 2, len / 2, (W.half - W.walk) / 2, (x) => (on(x) && !open(bay(x)) ? his[bay(x)] + W.inner : -1e9));
  }
  /* the flights */
  for (const q of lands) {
    const l0 = bx(q.bay), l1 = bx(q.bay + 1), wide = q.hung ? STAIR.hung : STAIR.wide, z0 = -W.half - wide, z1 = -W.half, zm = (z0 + z1) / 2, lcx = (l0 + l1) / 2, lhx = (l1 - l0) / 2;
    const ys = [Yv(l0, z0), Yv(l1, z0), Yv(l0, z1), Yv(l1, z1)], lo = Math.min(...ys), hi = Math.max(...ys), yb = foot(l0, l1) - 1;
    if (!q.hung) {
      /* from the ground up to the landing: the run is found from the ground where it starts */
      const xe = q.dir > 0 ? l0 : l1, ye = Yv(xe, zm); let run = TALL / STAIR.slope, y0 = 0, xs = 0;
      for (let k = 0; k < 3; k++) { xs = xe - q.dir * run; y0 = gnd(xs, zm); run = (ye - y0) / STAIR.slope; }
      flight(K, { x0: xs, x1: xe, z0, z1, y0, y1: ye, mass: true, yb: Math.min(y0, gnd(xe, zm)) - 2.5 }, D);
      /* the landing: a pier of stone with the walk's height on it, kerbed on its open side and its far end */
      const far = q.dir > 0 ? l1 : l0;
      K.stone(); K.face([l0, yb, z0], [l1, yb, z0], [l1, Yv(l1, z0), z0], [l0, Yv(l0, z0), z0], IN, 0.75, 0.75, 1, 1).face([far, yb, z0], [far, yb, z1], [far, Yv(far, z1), z1], [far, Yv(far, z0), z0], [q.dir, 0, 0], 0.75, 0.75, 1, 1);
      if (D) {
        K.ink(PAVE, SURF.slab, 0.06).face(top(z0)(l0), top(z0)(l1), top(z1)(l1), top(z1)(l0), UP);
        K.stone(); K.slab(l0, l1, z0, z0 + 0.32, [Yv(l0, z0), Yv(l1, z0)], [Yv(l0, z0) + 0.9, Yv(l1, z0) + 0.9], 0); K.slab(far - 0.16, far + 0.16, z0, z1, lo, hi + 0.9, 0);
        K.box(lcx, zm, lhx, wide / 2, -1e9, lo - 0.1); K.box(lcx, z0 + 0.16, lhx, 0.16, lo - 0.3, hi + 0.9); K.box(far, zm, 0.16, wide / 2, lo - 0.3, hi + 0.9);
        K.floor(lcx, (z0 - W.walk) / 2, lhx, (-W.walk - z0) / 2, (x, lat) => Yv(x, lat));
      }
    } else if (D) {
      /* hung: a landing outside the parapet at the walk's height, the flight up toward the tower, and a step onto its top */
      const xt = len - STAIR.reach, yt = B.top;
      K.stone(DARK).slab(l0, l1, z0, z1, lo - 0.55, [Yv(l0, zm), Yv(l1, zm)], 1 | 8, true); K.ink(PAVE, SURF.slab, 0.06).face(top(z0)(l0), top(z0)(l1), top(z1)(l1), top(z1)(l0), UP);
      K.stone(); K.slab(l0, l1, z0, z0 + 0.32, lo, hi + 0.9, 0); K.slab(l0 - 0.16, l0 + 0.16, z0, z1, lo, hi + 0.9, 0);
      K.box(lcx, zm, lhx, wide / 2, lo - 0.6, lo - 0.1); K.box(lcx, z0 + 0.16, lhx, 0.16, lo - 0.3, hi + 0.9); K.box(l0, zm, 0.16, wide / 2, lo - 0.3, hi + 0.9);
      K.floor(lcx, (z0 - W.walk) / 2, lhx, (-W.walk - z0) / 2, (x, lat) => Yv(x, lat));
      flight(K, { x0: l1, x1: xt, z0, z1, y0: Yv(l1, zm), y1: yt, mass: false }, D);
      const xe = len - 4.2;
      K.stone(DARK).slab(xt, xe, z0, z1, yt - 0.55, yt, 1 | 8, true); K.ink(PAVE, SURF.slab, 0.06).face([xt, yt, z0], [xe, yt, z0], [xe, yt, z1], [xt, yt, z1], UP);
      K.stone(); K.slab(xt, xe, z0, z0 + 0.32, yt, yt + 0.9, 0);
      K.box((xt + xe) / 2, zm, (xe - xt) / 2, wide / 2, yt - 0.6, yt - 0.05); K.box((xt + xe) / 2, z0 + 0.16, (xe - xt) / 2, 0.16, yt - 0.3, yt + 0.9);
      K.floor((xt + xe) / 2, zm, (xe - xt) / 2, wide / 2, yt);
    }
  }
}
/* where a hung flight comes onto its tower's top: the parapet is left open there (set before the towers are built) */
function hungGaps(L) {
  for (const l of L) if (l.hung && !l.gate) {
    const ux = (l.b.x - l.a.x) / l.len, uz = (l.b.z - l.a.z) / l.len, lx = -5.0, lat = -W.half - STAIR.hung / 2;
    l.b.gaps.push(Math.atan2(lx * uz + lat * ux, lx * ux - lat * uz));
  }
}

/* ---------------- a gate: what stands between its two towers ----------------
   In its own frame: +z out, x along the ring, y over its ground. A hall through the wall between two end walls, each
   with a round arch; over it the walk's deck, and on the deck a room over the outer arch that the walk goes through */
function gate(K, g, D) {
  const M = K.M, h = g.half, hh = h + 0.7, c = g.c, R = g.R, zf = g.front, zb = g.back, cr = g.crown, rise = g.rise, sp = cr - rise, hall = cr + 0.5, E = 1.5, xo = c - 1, deck = TALL, roof = g.roof, xr = c - R + 0.6, xw = c - R + 1.4;
  K.at(g.at.x, g.y, g.at.z, g.yaw);
  const zr = g.terrace ? -4 : zb + 1.2;                    /* the room's back wall, its inner face */
  const stoneInk = () => (g.timber ? K.ink(BOARD, SURF.wood, 0.12) : K.stone());
  if (!D) {
    K.stone(STONE[0]);
    for (const s of [-1, 1]) M.box(s * (hh + xo) / 2, deck / 2 - 1, (zf + zb) / 2, (xo - hh) / 2, deck / 2 + 1, (zf - zb) / 2, 0, 0.8);
    M.box(0, (cr + deck) / 2, (zf + zb) / 2, hh, (deck - cr) / 2, (zf - zb) / 2, 0, 1);
    if (g.timber) K.ink(OAK, SURF.wood, 0.1); M.box(0, (deck + roof) / 2, (zr - 1.2 + zf + 0.7) / 2, xw, (roof - deck) / 2, (zf + 0.7 - zr + 1.2) / 2, 0, 1);
    if (g.doors && !g.open) { K.ink(IRON, SURF.plain, 0.04); M.box(0, cr / 2, zf - 0.8, h, cr / 2, 0.1, 0, 1); }
    if (g.turret) { const e0 = zr - 0.5, e1 = zf - 0.3, zm = (e0 + e1) / 2; K.ink(SLATE, SURF.plain, 0.14); for (const q of [e0, e1]) K.face([-xw, roof + 0.25, q], [xw, roof + 0.25, q], [xw, roof + 5.45, zm], [-xw, roof + 5.45, zm], [0, 0.5, q - zm]); }
    return;
  }
  const n = 12, arc = (i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * h, sp + Math.sin(a) * rise]; };
  /* the two end walls, each with its arch, and the hall between them */
  for (const [z0, z1, s] of [[zf - E, zf, 1], [zb, zb + E, -1]]) {
    const zo = s > 0 ? z1 : z0, zi = s > 0 ? z0 : z1;
    for (let i = 0; i < n; i++) {
      const [xa, ya] = arc(i), [xb, yb] = arc(i + 1);
      K.stone().face([xa, ya, zo], [xb, yb, zo], [xb, deck, zo], [xa, deck, zo], [0, 0, s]);
      K.stone(DARK).face([xa, ya, zi], [xb, yb, zi], [xb, hall, zi], [xa, hall, zi], [0, 0, -s], 0.6, 0.6, 0.5, 0.5);
      K.stone(DARK).face([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1], [-(xa + xb), -1, 0], 0.6, 0.6, 0.6, 0.6);
      if (g.pale && (s > 0 || g.terrace)) { const o = (q, k) => [q[0] * k, sp + (q[1] - sp) * k, zo + s * 0.07]; K.ink(PALE, SURF.carved, 0.06).face(o([xa, ya], 1), o([xb, yb], 1), o([xb, yb], 1.17), o([xa, ya], 1.17), [0, 0, s]); const o2 = (q, k) => [q[0] * k, sp + (q[1] - sp) * k, zo + s * 0.16]; K.stone(DARK).face(o2([xa, ya], 1.17), o2([xb, yb], 1.17), o2([xb, yb], 1.25), o2([xa, ya], 1.25), [0, 0, s]); }
    }
    for (const q of [-1, 1]) {
      K.stone().face([q * h, -1, zo], [q * xo, -1, zo], [q * xo, deck, zo], [q * h, deck, zo], [0, 0, s], 0.78, 0.78, 1, 1);
      K.stone(DARK).face([q * h, 0, z0], [q * h, 0, z1], [q * h, sp, z1], [q * h, sp, z0], [-q, 0, 0], 0.6, 0.6, 0.7, 0.7);
      K.stone(DARK).face([q * h, 0, zi], [q * hh, 0, zi], [q * hh, hall, zi], [q * h, hall, zi], [0, 0, -s], 0.5, 0.5, 0.5, 0.5);
      if (g.pale && (s > 0 || g.terrace)) K.ink(PALE, SURF.carved, 0.06).face([q * h, 0, zo + s * 0.07], [q * h * 1.17, 0, zo + s * 0.07], [q * h * 1.17, sp, zo + s * 0.07], [q * h, sp, zo + s * 0.07], [0, 0, s]);
      /* solid: the wall beside the opening, and the arch's shoulders */
      K.box(q * (h + xo) / 2, (z0 + z1) / 2, (xo - h) / 2, E / 2, -1e9, deck - 0.1); K.box(q * h * 0.85, (z0 + z1) / 2, h * 0.15, E / 2, sp + rise * 0.52, deck - 0.1);
    }
    K.box(0, (z0 + z1) / 2, h, E / 2, cr - 0.15, deck - 0.1);
  }
  for (const q of [-1, 1]) {
    K.stone(DARK).face([q * hh, 0, zb + E], [q * hh, 0, zf - E], [q * hh, hall, zf - E], [q * hh, hall, zb + E], [-q, 0, 0], 0.5, 0.65, 0.6, 0.45);
    K.box(q * (hh + xo) / 2, (zf + zb) / 2, (xo - hh) / 2, (zf - zb) / 2 - E, -1e9, deck - 0.1);
    /* the block's own side, where it stands clear of its tower behind */
    if (zb < -R) K.stone().face([q * xo, -1, zb], [q * xo, -1, -R * 0.6], [q * xo, deck, -R * 0.6], [q * xo, deck, zb], [q, 0, 0], 0.78, 0.78, 1, 1);
  }
  K.stone(DARK).face([-hh, hall, zb + E], [hh, hall, zb + E], [hh, hall, zf - E], [-hh, hall, zf - E], [0, -1, 0], 0.45, 0.45, 0.5, 0.5);
  K.box(0, (zf + zb) / 2, hh, (zf - zb) / 2 - E, hall, deck - 0.1);
  /* murder holes in the hall's ceiling: iron grates */
  for (let z = zb + E + 2; z < zf - E - 1; z += 4) { K.ink(IRON, SURF.plain, 0.03); M.box(0, hall - 0.03, z, 0.7, 0.03, 0.7, 0, 1); }
  K.ink(PAVE, SURF.slab, 0.08).face([-hh, 0.05, zb - 1.5], [hh, 0.05, zb - 1.5], [hh, 0.05, zf + 1.5], [-hh, 0.05, zf + 1.5], [0, 1, 0], 0.9, 0.9, 0.9, 0.9);

  /* the deck, and the room over the outer arch: it stands out over the gate on corbels, and the walk goes through it */
  const zrf = zf + (g.timber ? 1.5 : 0.7), zrb = zr - 1.2;
  K.ink(PAVE, SURF.slab, 0.06).face([-xo, deck, zb], [xo, deck, zb], [xo, deck, zrb], [-xo, deck, zrb], [0, 1, 0]);
  K.ink(PAVE, SURF.slab, 0.06).face([-xr - 0.6, deck + 0.02, zrb], [xr + 0.6, deck + 0.02, zrb], [xr + 0.6, deck + 0.02, zf - 0.5], [-xr - 0.6, deck + 0.02, zf - 0.5], [0, 1, 0], 0.6, 0.6, 0.6, 0.6);
  K.floor(0, (zb + zrf) / 2, xo, (zrf - zb) / 2, deck);
  for (let x = -xw + 0.5; x <= xw - 0.4; x += 1.25) { if (g.timber) { K.ink(FRAME, SURF.wood, 0.1); M.box(x, deck - 1.2, (zf + zrf) / 2, 0.13, 0.16, (zrf - zf) / 2, 0, 0.8); K.face([x - 0.1, deck - 1.3, zrf - 0.1], [x + 0.1, deck - 1.3, zrf - 0.1], [x + 0.1, deck - 2.7, zf], [x - 0.1, deck - 2.7, zf], [0, -0.7, 0.7]); } else { K.stone(DARK); M.box(x, deck - 1.45, zf + 0.35, 0.28, 0.4, 0.36, 0, 0.8); } }
  /* the front wall, with three lit slits and the arms; the back wall with a door onto the terrace, or blind */
  stoneInk().slab(-xw, xw, zf - 0.5, zrf, deck - 1.05, roof + (g.timber ? 1.2 : W.sill), 4 | 8, true);
  K.box(0, (zf - 0.5 + zrf) / 2, xw, (zrf - zf + 0.5) / 2, deck - 1.05, roof + W.sill);
  for (const x of [-xw * 0.62, xw * 0.62]) { K.ink(SLIT, SURF.window, 0.02); M.box(x, deck + 2.2, zrf + 0.02, 0.13, 0.9, 0.02, 0, 1); }
  if (g.pale) { K.ink(CRIMSON, SURF.plain, 0.04); M.box(0, deck + 2.7, zrf + 0.08, 1.7, 1.9, 0.06, 0, 1); K.ink(GILT, SURF.gilt, 0.04); M.box(0, deck + 2.9, zrf + 0.16, 1.7, 0.36, 0.03, 0, 1); M.box(0, deck + 2.7, zrf + 0.04, 1.86, 2.06, 0.03, 0, 1); K.ink(PALE, SURF.carved, 0.05); M.box(0, deck - 0.9, zrf + 0.06, xw, 0.2, 0.08, 0, 1); }
  else { K.ink(SLIT, SURF.window, 0.02); M.box(0, deck + 2.2, zrf + 0.02, 0.13, 0.9, 0.02, 0, 1); }
  if (g.terrace) {
    for (const q of [-1, 1]) { stoneInk().slab(q < 0 ? -xw : 1.3, q < 0 ? -1.3 : xw, zrb, zr, deck, roof, 4 | 8); K.box(q * (xw + 1.3) / 2, (zrb + zr) / 2, (xw - 1.3) / 2, 0.6, deck - 0.2, roof); }
    stoneInk().slab(-1.3, 1.3, zrb, zr, deck + TOWER.head, roof, 4 | 8, true); K.box(0, (zrb + zr) / 2, 1.3, 0.6, deck + TOWER.head, roof);
  } else { stoneInk().slab(-xw, xw, zrb, zr, deck - 1, roof, 4 | 8); K.box(0, (zrb + zr) / 2, xw, 0.6, deck - 0.2, roof); }
  /* inside the room: its ceiling; and its roof, to stand on, with merlons to the front and a low wall behind */
  const ceil = roof - 1.3;
  K.stone(DARK).face([-xw, ceil, zrb], [xw, ceil, zrb], [xw, ceil, zf - 0.5], [-xw, ceil, zf - 0.5], [0, -1, 0], 0.5, 0.5, 0.5, 0.5);
  K.box(0, (zrb + zrf) / 2, xw, (zrf - zrb) / 2, ceil, roof - 0.05);
  if (g.timber) {
    /* a timber gallery under a pent roof of slate that falls to the front; its roof is stood on as it slopes */
    const y0 = roof + 2.4, y1 = roof + 0.6, ry = (z) => lerp(y0, y1 - 0.25, clamp((z - zrb) / (zrf + 0.9 - zrb), 0, 1));
    for (let x = -xw - 0.3; x < xw + 0.29; x += (xw + 0.3) / 4) K.ink(SLATE, SURF.plain, 0.16).face([x, y0, zrb], [x + (xw + 0.3) / 4, y0, zrb], [x + (xw + 0.3) / 4, y1 - 0.25, zrf + 0.9], [x, y1 - 0.25, zrf + 0.9], [0, 1, 0.3]);
    K.ink(FRAME, SURF.wood, 0.1).face([-xw - 0.3, y0 - 0.25, zrb], [xw + 0.3, y0 - 0.25, zrb], [xw + 0.3, y1 - 0.5, zrf + 0.9], [-xw - 0.3, y1 - 0.5, zrf + 0.9], [0, -1, -0.3], 0.6, 0.6, 0.6, 0.6);
    M.box(0, y1 - 0.38, zrf + 0.9, xw + 0.3, 0.14, 0.06, 0, 1);
    /* its back and the room's under it, which the city sees: dark boards framed in posts and rails on one deep beam, with
       two rows of shuttered lights */
    K.ink(OAK_D, SURF.wood, 0.1).face([-xw, roof, zrb], [xw, roof, zrb], [xw, y0, zrb], [-xw, y0, zrb], [0, 0, -1]);
    { const n = Math.max(4, Math.round(xw * 2 / 1.7)), w = xw * 2 / n, lo = deck - 0.9, rail = (y, h = 0.11) => { K.ink(FRAME, SURF.wood, 0.1); M.box(0, y, zrb - 0.08, xw, h, 0.1, 0, 1); };
      K.ink(OAK, SURF.wood, 0.1); M.box(0, deck - 0.62, zrb - 0.12, xw + 0.1, 0.5, 0.16, 0, 1); rail(roof); rail(y0 - 0.12); rail(deck + 1.25); rail(deck + 2.75);
      for (let i = 0; i <= n; i++) { K.ink(FRAME, SURF.wood, 0.1); M.box(-xw + i * w, (lo + y0) / 2, zrb - 0.08, 0.12, (y0 - lo) / 2, 0.09, 0, 0.9); if (i < n) { K.ink(SLIT, SURF.window, 0.02); M.box(-xw + (i + 0.5) * w, deck + 2, zrb - 0.03, w / 2 - 0.25, 0.6, 0.03, 0, 1); M.box(-xw + (i + 0.5) * w, (roof + y0) / 2, zrb - 0.03, w / 2 - 0.3, 0.5, 0.03, 0, 1); } } }
    /* the frame on the boards: posts, rails, braces, and a row of shuttered lights */
    const np = Math.max(4, Math.round(xw * 2 / 1.5)), pw = xw * 2 / np;
    for (let i = 0; i <= np; i++) { const x = -xw + i * pw; K.ink(FRAME, SURF.wood, 0.1); M.box(x, (deck - 1 + roof + 1) / 2, zrf + 0.07, 0.15, (roof + 2 - deck) / 2, 0.1, 0, 0.9); if (i < np) { K.ink(SLIT, SURF.window, 0.02); M.box(x + pw / 2, deck + 2.3, zrf + 0.03, pw / 2 - 0.3, 0.42, 0.02, 0, 1); K.ink(FRAME, SURF.wood, 0.1).face([x + 0.1, deck - 0.7, zrf + 0.06], [x + 0.3, deck - 0.7, zrf + 0.06], [x + pw - 0.1, deck + 1.1, zrf + 0.06], [x + pw - 0.3, deck + 1.1, zrf + 0.06], [0, 0, 1]); } }
    for (const y of [deck - 0.85, deck + 1.3, deck + 3.3, roof + 0.9]) { K.ink(FRAME, SURF.wood, 0.1); M.box(0, y, zrf + 0.07, xw, 0.14, 0.1, 0, 1); }
    K.floor(0, (zrb + zrf + 0.9) / 2, xw + 0.3, (zrf + 0.9 - zrb) / 2, (x, z) => ry(z));
    K.box(0, (zrb + zrf) / 2, xw, (zrf - zrb) / 2, roof - 0.05, roof + 0.15);
  } else {
    K.ink(PAVE, SURF.slab, 0.06).face([-xw, roof, zrb], [xw, roof, zrb], [xw, roof, zrf], [-xw, roof, zrf], [0, 1, 0]);
    K.floor(0, (zrb + zrf) / 2, xw, (zrf - zrb) / 2, roof);
    const nm = Math.max(2, Math.round(xw * 2 / W.bay)), mw = xw * 2 / nm;
    for (let i = 0; i < nm; i++) { const mx = -xw + (i + 0.5) * mw; K.stone(); M.box(mx, roof + (W.sill + W.merlon) / 2, zrf - 0.3, mw * 0.3, (W.merlon - W.sill) / 2, 0.3, 0, 1, 2); K.box(mx, zrf - 0.3, mw * 0.3, 0.3, roof + W.sill - 0.1, roof + W.merlon); }
    K.stone().slab(-xw, xw, zrb, zrb + 0.5, roof, roof + W.inner, 4 | 8); K.box(0, zrb + 0.25, xw, 0.25, roof - 0.1, roof + W.inner);
    if (g.turret) {
      const e0 = zrb + 0.7, e1 = zrf - 1.0, zm = (e0 + e1) / 2, hz = (e1 - e0) / 2, up = 5.2, y0 = roof + 0.25, ry = (z) => y0 + up * Math.max(0, 1 - Math.abs(z - zm) / hz);
      K.ink(SLATE, SURF.plain, 0.14);
      for (let x = -xw; x < xw - 0.01; x += xw / 3) for (const q of [e0, e1]) K.face([x, y0, q], [x + xw / 3, y0, q], [x + xw / 3, y0 + up, zm], [x, y0 + up, zm], [0, 0.5, q - zm]);
      K.ink(IRON, SURF.plain, 0.04); M.box(0, y0 + up + 0.05, zm, xw, 0.07, 0.07, 0, 1);
      for (let x = -xw + 0.5; x < xw; x += 0.9) M.drum(x, y0 + up, zm, 0.07, 0.004, 0.75, 4, false, 1);
      K.floor(0, zm, xw, hz, (x, z) => ry(z));
    }
  }
  if (g.terrace) {
    /* the terrace over the inner arch: a parapet on its three open sides, and a fire at each back corner */
    K.stone().slab(-xo, xo, zb, zb + 0.5, deck - 0.3, deck + W.sill, 0); K.box(0, zb + 0.25, xo, 0.25, deck - 0.3, deck + W.sill);
    for (const q of [-1, 1]) { K.stone().slab(q * xo - 0.25, q * xo + 0.25, zb, -R * 0.55, deck - 0.3, deck + W.sill, 0); K.box(q * xo, (zb - R * 0.55) / 2, 0.25, (-R * 0.55 - zb) / 2, deck - 0.3, deck + W.sill); brazier(K, q * (xo - 1.3), deck, zb + 1.5, 1); }
  }

  /* the leaves: each hung at the inner face of the outer wall, shaped to the arch they shut */
  if (g.doors) {
    const th = g.open ? 1.22 : 0, zh = zf - E - 0.14, iron = g.doors === 'iron';
    for (const q of [-1, 1]) {
      const d = [-q * Math.cos(th), -Math.sin(th)], nn = [-d[1] * q, d[0] * q], P = (u, y, w) => [q * h + d[0] * u + nn[0] * w, y, zh + d[1] * u + nn[1] * w], topAt = (u) => sp + rise * Math.sqrt(Math.max(0, 1 - (h - u) * (h - u) / (h * h))) - 0.06;
      const m = 5, T = 0.13;
      for (let k = 0; k < m; k++) {
        const u0 = h * k / m + 0.03, u1 = h * (k + 1) / m - (k === m - 1 ? 0.04 : 0);
        for (const w of [-T, T]) { if (iron) K.ink(k % 2 ? IRON : 0x292b31, SURF.plain, 0.05); else K.ink(k % 2 ? OAK : OAK_D, SURF.wood, 0.1); K.face(P(u0, 0.06, w), P(u1, 0.06, w), P(u1, topAt(u1), w), P(u0, topAt(u0), w), [nn[0] * w, 0, nn[1] * w], 0.75, 0.75, 1, 1); }
        K.ink(IRON, SURF.plain, 0.04).face(P(u0, topAt(u0), -T), P(u1, topAt(u1), -T), P(u1, topAt(u1), T), P(u0, topAt(u0), T), [0, 1, 0]);
      }
      K.ink(IRON, SURF.plain, 0.04).face(P(h - 0.04, 0.06, -T), P(h - 0.04, 0.06, T), P(h - 0.04, topAt(h), T), P(h - 0.04, topAt(h), -T), [d[0], 0, d[1]]);
      /* straps across it with their rivets, a ring to haul it by */
      for (let y = 1.1; y < sp + 0.2; y += iron ? 2.3 : 1.7) for (const w of [-T - 0.03, T + 0.03]) {
        K.ink(IRON_L, SURF.plain, 0.04).face(P(0.05, y - 0.16, w), P(h - 0.1, y - 0.16, w), P(h - 0.1, y + 0.16, w), P(0.05, y + 0.16, w), [nn[0] * w, 0, nn[1] * w]);
        for (let u = 0.35; u < h - 0.2; u += 0.55) K.ink(0x4a4d55, SURF.plain, 0.03).face(P(u - 0.06, y - 0.06, w * 1.25), P(u + 0.06, y - 0.06, w * 1.25), P(u + 0.06, y + 0.06, w * 1.25), P(u - 0.06, y + 0.06, w * 1.25), [nn[0] * w, 0, nn[1] * w]);
      }
      const mid = P(h / 2, 0, 0); K.box(mid[0], mid[2], h / 2, 0.16, 0, cr - 0.6, Math.atan2(-d[1], d[0]));
    }
    if (!g.open) { K.ink(OAK_D, SURF.wood, 0.1); M.box(0, 2.0, zh - 0.3, h - 0.05, 0.2, 0.16, 0, 1); M.box(0, 5.2, zh - 0.3, h - 0.05, 0.2, 0.16, 0, 1); }
  }
  /* the portcullis, in its slot in the outer wall: iron bars shod with points; down, or drawn up with its teeth showing */
  if (g.terrace) {   /* the Lake Gate's is wound from the room over it, so it is a mesh of its own (`lakePort`) */
    K.ink(SLIT, SURF.plain, 0.02).face([-h, deck + 0.03, zf - 0.72], [h, deck + 0.03, zf - 0.72], [h, deck + 0.03, zf - 0.5], [-h, deck + 0.03, zf - 0.5], [0, 1, 0]);
    lakeDoors(K, g); K.at(g.at.x, g.y, g.at.z, g.yaw);   /* back to the gate's own ground: its two standing fires, drawn next, hung in the air by the west tower's top (Session 3668) */
  } else if (g.port) {
    const zp = zf - 0.55, down = g.port === 'down', yb = down ? 0.3 : cr - Math.min(2.6, cr * 0.3), topAt = (x) => sp + rise * Math.sqrt(Math.max(0, 1 - x * x / (h * h)));
    const nb = Math.round(h * 2 / 0.62), step = h * 2 / nb;
    for (let i = 1; i < nb; i++) { const x = -h + i * step, yt = Math.max(yb + 0.2, topAt(x)); K.ink(IRON, SURF.plain, 0.04); M.box(x, (yb + yt) / 2, zp, 0.075, (yt - yb) / 2, 0.075, 0, 0.9); M.drum(x, yb - 0.45, zp, 0.004, 0.12, 0.45, 4, false, 1); }
    for (let y = yb + 0.45; y < cr - 0.2; y += 0.9) { const half = y <= sp ? h : h * Math.sqrt(Math.max(0, 1 - (y - sp) * (y - sp) / (rise * rise))); if (half < 0.4) continue; K.ink(IRON_L, SURF.plain, 0.04); M.box(0, y, zp, half - 0.03, 0.07, 0.09, 0, 0.9); }
    if (down) K.box(0, zp, h, 0.14, 0, cr);
  }
  /* a standing fire either side of the outer arch: an iron column and its basket (the lesser gates', on an arm) */
  for (const q of [-1, 1]) {
    if (g.pale) { const x = q * (h + 1.5), z = zf + 1.6; K.ink(IRON, SURF.plain, 0.04); M.drum(x, 0, z, 0.34, 0.16, 4.2, 6, false, 0.8); M.drum(x, 0, z, 0.55, 0.3, 0.4, 6, false, 0.8); brazier(K, x, 2.6, z, 1.5, 0);   /* (on the column, not on legs that hang beside it) */
      K.circle(x, z, 0.36, -1e9, 4.4);
      K.ink(PALE, SURF.carved, 0.05); M.box(0, cr + 0.5, zf + 0.16, 0.42, 0.62, 0.16, 0, 1); }
    else { const x = q * (h + 1.3), y = Math.min(sp, 4.6), z = zf + 1.0; K.ink(IRON, SURF.plain, 0.04); M.box(x, y + 0.95, zf + 0.5, 0.06, 0.06, 0.5, 0, 1); brazier(K, x, y, z, 0.8); }
  }
}

/* ---------------- the Lake Gate, gone into (Session 3585; `ironhaven-rooms-lakegate.js` is the inside) ----------------
   Its three doors, shut: in the passage's west wall, in the west tower's room on the walk, and in the turret on that tower's
   top. Where one stands at them is that file's. And its portcullis, which is wound from inside: `-port.js` says where it
   is, and let down it stops 3.2 m over the road, so the way through is never closed */
function lakeDoors(K, g) {
  const M = K.M, leaf = (x, y, z, yaw, w, h) => {
    K.at(x, y, z, yaw); K.ink(PALE, SURF.carved, 0.05); for (const e of [-1, 1]) M.box(e * (w + 0.14), h / 2, 0.06, 0.14, h / 2, 0.12, 0, 0.85); M.box(0, h + 0.16, 0.07, w + 0.36, 0.16, 0.14, 0, 1);
    for (let i = 0; i < 6; i++) { K.ink(i % 2 ? OAK : OAK_D, SURF.wood, 0.1); M.box(-w + (i + 0.5) * w / 3, h / 2, 0.03, w / 6 - 0.008, h / 2, 0.05, 0, 0.8); }
    K.ink(IRON, SURF.plain, 0.03); for (const q of [0.18, 0.8]) M.box(-w * 0.2, h * q, 0.09, w * 0.78, 0.045, 0.015, 0, 1); M.box(w * 0.72, h * 0.46, 0.11, 0.035, 0.1, 0.035, 0, 1); K.box(0, 0, w + 0.28, 0.12, 0, h + 0.3);
  }, b = 225 * Math.PI / 180, x = g.at.x - g.c;
  leaf(g.at.x - g.half - 0.7, g.y + 0.05, g.at.z - 10, Math.PI / 2, 0.8, 2.75);
  leaf(x + Math.sin(b) * 4.9, g.y + TALL, g.at.z + Math.cos(b) * 4.9, b + Math.PI, 0.75, 2.4);
  leaf(x, g.y + g.tall, g.at.z + TURRET.r - 0.06, 0, 0.75, 2.4);
}
function lakePort(zone) {
  const g = GATES.lake, M = new Mesher(3585), K = tools(M, null), h = g.half, nb = Math.round(h * 2 / 0.62), step = h * 2 / nb, z = g.front - 0.55, y0 = PORT.up, y1 = 19.2;
  K.at(0, 0, 0, 0); for (let i = 1; i < nb; i++) { const x = -h + i * step; K.ink(IRON, SURF.plain, 0.04); for (let y = y0; y < y1 - 0.01; y += 2.3) M.box(x, y + 1.15, 0, 0.075, 1.15, 0.075, 0, 0.95); M.drum(x, y0 - PORT.points, 0, 0.004, 0.12, PORT.points, 4, false, 1); }
  for (let y = y0 + 0.45; y < y1; y += 0.9) { K.ink(IRON_L, SURF.plain, 0.04); M.box(0, y, 0, h - 0.03, 0.07, 0.09, 0, 0.9); }
  const m = M.mesh('ironhaven:lake-portcullis'), X = g.at.x, Y = g.at.y, Z = g.at.z + z, s = zone.box(g.at.x, g.at.z + z, h, 0.09, 0, g.at.y + y0 - PORT.points, g.at.y + y1); let was = -1;
  m.castShadow = true; m.matrixAutoUpdate = false; const set = () => { const d = portAt() * PORT.travel; if (d === was) return; was = d; m.position.set(X, Y - d, Z); m.updateMatrix(); s.y0 = g.at.y + y0 - PORT.points - d; s.y1 = g.at.y + y1 - d; }; set();
  /* it stands still but for eight seconds after a hand is on the wheel; it is set as it is about to be drawn, a frame behind at most */
  m.onBeforeRender = () => { if (portAt() * PORT.travel === was) return; set(); m.updateMatrixWorld(true); }; return m;
}

/* ---------------- the build ---------------- */
export const RING = { nodes: 0, towers: 0, flights: 0, hung: 0, round: 0 };
function* build(g, zone) {
  const { N, L } = ring(), meshes = [];
  hungGaps(L); yield;
  for (const D of [1, 0]) {
    const M = new Mesher(3540 + D), K = tools(M, D ? zone : null);
    /* the stone is darker and greener toward its foot (the kit's old stone takes its damp as a fraction over its number) */
    M.surfAt = (v, surf) => (surf === SURF.ruin ? surf + 0.3 * clamp(1 - (v.y + CITY.y - baseY(v.z + CITY.z)) / 3.5, 0, 1) : surf);
    for (const t of N) { tower(K, t, D); yield; }
    for (const l of L) { if (l.gate) gate(K, l.gate, D); else span(K, l, D); yield; }
    const m = yield* M.meshSteps(D ? 'ironhaven:wall' : 'ironhaven:wall-far'); m.castShadow = !!D; meshes.push(m);
  }
  yield; /* the walk through each gate, tower to tower, is its deck (above); the count, for the devlog */
  RING.nodes = N.length; RING.towers = N.filter((t) => !t.gate).length; RING.flights = L.reduce((s, l) => s + l.up.length, 0); RING.hung = L.filter((l) => l.hung && !l.gate).length; RING.round = L.reduce((s, l) => s + l.len, 0);
  const lod = new THREE.LOD(); lod.name = 'ironhaven:wall-lod'; lod.position.set(CITY.x, CITY.y, CITY.z);
  lod.addLevel(meshes[0], 0); lod.addLevel(meshes[1], NEAR); meshes[0].add(lakePort(zone)); lod.updateMatrixWorld(true); g.add(lod);
  return { lod, near: meshes[0], far: meshes[1], nodes: N.map((t) => ({ x: t.x, z: t.z, R: t.R, top: t.top, gate: t.gate ? t.gate.name : null, stair: !!t.stair })) };
}

export const WALL = {
  id: 'wall', order: 2,
  build,
  jumps(kit) {
    const { facing, leaper, S } = kit, setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-lakegate': { name: 'Ironhaven: the Lake Gate', what: 'A clear morning on the last of the way across the lake, facing the city’s great gate: two round towers of dark stone ten storeys tall with the Crown’s red banners on them, fires burning in iron baskets, and between them an arch with iron doors standing open and the teeth of a raised iron grille over your head as you go under. Walk through. Inside, a stone stair climbs the wall on each side of the gate; the walk on top goes right round the city, through every tower and over every gate. You have the great jump and the glide. Straight ahead inside, the main street climbs to the square.', hour: 9.8, zone: 'ironhaven',
        say: 'Walk through the gate. A stair on each side inside goes up onto the wall.',
        at: [0, -4, 0], setup },
      'ironhaven-wall': { name: 'Ironhaven: on the wall', what: 'A clear morning on top of the city wall a little east of the great gate, looking along it to the gate’s towers with the lake below on your left. The walk goes right round the city, about a mile: through each tower by its two doors, over each gate through the room above its arch. Beside every third tower a stair hangs on the city side and climbs to the tower’s top. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'The walk goes right round the city, through every tower and over every gate.',
        at: facing(44, -82.8, -10, -80), setup },
      'ironhaven-westgate': { name: 'Ironhaven: the West Gate', what: 'A clear afternoon on the old road outside the city’s west gate, facing it: the working gate, lower than the great one, its oak doors open under a timber gallery, the wall running away on both sides. Walk through; a stair inside on the right goes up onto the wall. You have the great jump and the glide.', hour: 15.5, zone: 'ironhaven',
        say: 'The old town’s gate. Walk through; the stair up is inside on the right.',
        at: facing(-282, -287, -240, -299), setup },
    };
  },
};
