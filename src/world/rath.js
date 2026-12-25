/* global THREE */
// The ring fort (Session 3551; backlog 1.14, "a land worth leaving the road for"): on the shelf under the west scarp, in
// the wood between the scarp's foot and the westreach meadows, where nothing to find or fight stood within 250 m. After
// the Gatelands' Irish register (OG-014, OG-059) and the old raths of its countryside: a round earthwork older than the
// village, its bank and ditch grown over and its inside left alone, as such places are. A ring of bank, an outer ditch
// and a low counterscarp round a level green; a gap through them on the east, where two standing stones were its gate.
// Inside, the footing of a round house in dry stone, its roof long fallen in, a cold hearth and a quern; the stump of a
// smaller hut; and a lone hawthorn that nobody has cut. In the round house's floor a square of dark: a stone stair goes
// down into a souterrain, the stone-lined passage dug under the fort, which runs south, turns east and ends in a
// beehive chamber of corbelled stone. The chest is there, in the dark, at the back.
// The bank, the ditch and the green are cut into the land (`cut`, called from `valeRaw` in world/land.js; only here). The
// passage is not: the land is a surface with no underside, so it is a pocket under it, as the falls' caves are
// (world/collide.js, `pit` with a `top`), its walls, roof and floor solids and floors of its own, and the land is not
// drawn over the stair's well (`holes`). Dark by the place (render/gloom.js) and heard as a chamber (world/under.js).
// Nothing guards it yet: that is the systems builder's (backlog 1.14). Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { crownGeo } from '../render/flora.js';
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { under } from './under.js';
import { rng, smooth, lerp } from '../core/util.js';

/* Everything in world coordinates. The fort's middle (`x`, `z`) and its green's level `F`. Each ring of the earthwork is
   [inner, middle, outer radius, height]: the bank stands on the green's edge, the ditch is dug below the land as it lies,
   the counterscarp is a low lip outside it. `gate`: the gap's half width, on the east (+ x). The round house: its middle,
   its outer radius and its wall's thickness; its door is on the east. The souterrain: the stair's head (`x`, `z`), its
   half width, its treads (each `rise` down and `tread` along, going south), how many of them lie open to the sky; then
   the passage's turns from the stair's foot (`line`), its half width and height, and the chamber at its end. `deep`:
   how far under the green the passage's floor lies */
export const RATH = {
  id: 'rath', reach: 2,
  x: -890, z: -320, F: 47, green: 14,
  bank: [15, 18.5, 22, 2.2], ditch: [22, 25, 28, 1.7], counter: [28, 29.5, 31, 0.5], gate: 3.2,
  house: { x: -896, z: -322.5, r: 4.6, th: 0.78 },
  hut: { x: -886, z: -329.5, r: 2.7, th: 0.6 },
  stair: { x: -894.8, z: -322.6, hw: 0.85, n: 12, rise: 0.25, tread: 0.3, open: 10 },
  line: [[-894.8, -319.0], [-894.8, -313.6], [-886.6, -313.6]], hw: 0.95, h: 2.4,
  chamber: { x: -884.2, z: -313.6, r: 2.4 },
  deep: 3.0,
  thorn: { x: -880.6, z: -321.4 },
  /* where its jump-in stands: on the causeway outside the gap, looking in */
  from: { x: -857, z: -319.5 },
};
const P0 = RATH;
/* where the roof begins: past the last open tread by a body's reach, so one coming down that tread's front edge has
   not yet put a shoulder under the first capstone */
const openOf = (P = P0) => P.stair.z + P.stair.open * P.stair.tread + 0.45;
const FLOOR = P0.F - P0.deep, TOP = P0.F - 0.15, ROOF = FLOOR + P0.h;   /* the passage's floor, the pocket's top, the roof's underside */

const bump = (r, [a, m, b, h]) => (r <= a || r >= b ? 0 : h * 0.5 * (1 + Math.cos(Math.PI * (r - m) / (r < m ? m - a : b - m))));
/* how much of the earthwork the gap takes away at (x, z): none away from the east, all on its line */
const gapAt = (x, z, P = P0) => (x <= P.x ? 0 : smooth(P.gate + 2, P.gate, Math.abs(z - P.z)));

/* the vale's land, cut: called last in `valeRaw` (world/land.js). The green held level, the bank raised over its edge,
   the ditch dug and the counterscarp heaped beyond; through the gap a causeway runs from the green out to the land */
export function cut(h, x, z, P = P0) {
  const dx = x - P.x, dz = z - P.z; if (Math.abs(dx) > P.counter[2] + 1 || Math.abs(dz) > P.counter[2] + 1) return h;
  const r = Math.hypot(dx, dz); if (r >= P.counter[2]) return h;
  const t = smooth(P.green, P.bank[2], r), base = lerp(P.F, h, t), g = gapAt(x, z, P);
  if (r <= P.green) return P.F;
  const ring = bump(r, P.bank) - bump(r, P.ditch) + bump(r, P.counter);
  /* the causeway: the green's level eased out to the land as it lies, over the ditch's line */
  const way = lerp(P.F, h, smooth(P.green, P.counter[2] + 1, r));
  return lerp(base + ring, way, g);
}
/* no tree on the earthwork or inside it, nor on the way in (world/land.js, `valeForest`) */
export function bare(x, z, P = P0) {
  const r = Math.hypot(x - P.x, z - P.z), out = smooth(P.counter[2] + 6, P.counter[2] + 1, r);
  const way = x > P.x ? smooth(8, 4, Math.abs(z - P.z)) * smooth(P.counter[2] + 16, P.counter[2] + 8, x - P.x) : 0;
  return Math.max(out, way);
}
/* where the land is not drawn: over the stair's well, so that it shows (world/land.js, `HOLES`; render/terrain.js) */
export function rathHoles(P = P0) {
  const S = P.stair, len = openOf(P) - S.z;
  return [{ x: S.x, z: S.z + len / 2, hx: S.hw + 0.08, hz: len / 2 + 0.04, yaw: 0 }];
}
/* What the fort does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   on it or in it, and a trodden way in from the gap to the round house's door */
export function rathPaint(g, { X, Z, stroke, disc }, P = P0) {
  disc(P.x, P.z, P.counter[2] + 3, '#300000', 4);
  const way = [{ x: P.x + P.counter[2] + 8, z: P.z + 0.5 }, { x: P.x + P.bank[1], z: P.z }, { x: P.x + 4, z: P.z - 1.5 }, { x: P.house.x + P.house.r + 0.6, z: P.house.z }];
  stroke(way, 2.4, '#400000', 1.6); stroke(way, 1.2, '#600000', 0.8);
  disc(P.house.x, P.house.z, P.house.r - 0.6, '#480000', 1.2);
  /* and no grass through the stair's well, as through the floor of a house one goes into */
  for (const h of rathHoles(P)) { g.save(); g.filter = 'none'; g.fillStyle = '#00ff00'; g.fillRect(X(h.x - h.hx - 0.3), Z(h.z - h.hz - 0.3), X(h.x + h.hx + 0.3) - X(h.x - h.hx - 0.3), Z(h.z + h.hz + 0.3) - Z(h.z - h.hz - 0.3)); g.restore(); }
}

const STONE = [0x77736a, 0x6b675f, 0x837e73, 0x706a5e, 0x5f5a51], DARKST = [0x4f4a42, 0x58524a, 0x48443d, 0x5d574d];
const MOSS = [0x5d6a3a, 0x52603a, 0x66703f], EARTH = 0x3b3128, POLE = 0x4d3f31, BARK = 0x463a2f;

/* its dark, and the day down the well (world/cavedark.js, `darkVale`, which hands in its own makers): the passage and
   the chamber as two boxes under the green, between the roof and the turf, deepening from the well's foot */
export function darkRath({ gloomVolume, glow, deep, DAYLIT }, P = P0) {
  const S = P.stair, hw = P.hw, L = P.line, C = P.chamber, openZ = openOf(P), m = [S.x, openZ - 0.2], dark = deep(0.95), ramp = [0.2, 6];
  gloomVolume({ zone: 'vale', x: S.x, z: (openZ + L[1][1] + hw + 0.4) / 2, hx: hw + 0.55, hz: (L[1][1] + hw + 0.4 - openZ) / 2, top: TOP - 0.05, dark, mouth: m, ramp });
  gloomVolume({ zone: 'vale', x: (S.x + C.x + C.r + 0.4) / 2, z: C.z, hx: (C.x + C.r + 0.4 - S.x) / 2, hz: C.r + 0.45, top: TOP - 0.05, dark, mouth: m, ramp });
  glow('vale', S.x, FLOOR + 1.2, openZ + 0.6, DAYLIT(0.13, 7));
}

export function buildRath(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('rath'), M = new Mesher(3551), F = P.F;
  const frame = (x, y, z, yaw, pitch = 0, roll = 0) => {
    M.m.makeRotationY(yaw);
    if (pitch) M.m.multiply(new THREE.Matrix4().makeRotationZ(pitch)); if (roll) M.m.multiply(new THREE.Matrix4().makeRotationX(roll));
    M.m.setPosition(x, y, z); return M;
  };
  const stone = (x, y, z, hx, hy, hz, yaw = R.range(0, 6), col = R.pick(STONE)) => M.ink(col, SURF.block, 0.12).at(0, 0, 0, 0).box(x, y, z, hx, hy, hz, yaw, 0.88);

  /* ---- the gate: two standing stones either side of the gap, where the bank ends, one leaning a little */
  for (const s of [-1, 1]) {
    const x = P.x + P.bank[0] + 0.6, z = P.z + s * (P.gate + 0.4), y = H(x, z), ht = s < 0 ? 1.95 : 1.7;
    M.ink(R.pick(STONE), SURF.block, 0.1); frame(x, y - 0.4, z, 0.1 * s, 0, s * 0.06).box(0, (ht + 0.4) / 2, 0, 0.3, (ht + 0.4) / 2, 0.45, 0, 0.85);
    M.ink(R.pick(MOSS), SURF.thatch, 0.12); frame(x, y - 0.4, z, 0.1 * s, 0, s * 0.06).box(0.02, ht * 0.55, 0, 0.31, ht * 0.32, 0.4, 0, 0.9);
    Z.box(x, z, 0.32, 0.47, 0.1 * s, y - 1, y + ht);
  }

  /* ---- a dry-stone ring: the round house and the hut. Courses of rough stone, ruined to a height that wanders round
     the ring, a door gap on the east, and turf on what is left of the top. `skip` leaves the ring open at those angles */
  const ring = (C, lo, hi, door) => {
    const inner = C.r - C.th, n = Math.round(C.r * 2 * Math.PI / 0.55), wall = [];
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2; if (door && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < door) continue;
      const k = 0.5 + 0.5 * Math.sin(a * 2 + 1.3) * Math.cos(a * 3 - 0.4), top = F + lo + (hi - lo) * k;
      const cx = C.x + Math.cos(a) * (C.r - C.th / 2), cz = C.z + Math.sin(a) * (C.r - C.th / 2), yaw = -a;
      for (let y = F - 0.1, row = 0; y < top - 0.05; row++) {
        const ch = Math.min(top - y, R.range(0.17, 0.27));
        const seg = C.r * 2 * Math.PI / n, off = row % 2 ? 0.5 : 0, aa = a + off * (Math.PI * 2 / n) * 0.5;
        for (const side of [-1, 1]) { const rr = C.r - C.th / 2 + side * C.th * 0.26; stone(C.x + Math.cos(aa) * rr, y + ch / 2, C.z + Math.sin(aa) * rr, C.th * 0.25, ch / 2 - 0.01, seg / 2 * (side > 0 ? 1.04 : 0.92) + R.range(-0.03, 0.05), -aa + R.range(-0.05, 0.05), row % 3 ? R.pick(STONE) : R.pick(DARKST)); }
        y += ch;
      }
      M.ink(R.pick(MOSS), SURF.thatch, 0.14).at(0, 0, 0, 0).box(cx, top + 0.04, cz, C.th * 0.52, 0.06, C.r * Math.PI / n + 0.03, yaw, 0.9);
      wall.push([cx, cz, top, yaw]);
      /* solid to its top: a box a stone long, its own way round */
      Z.box(cx, cz, C.th / 2, C.r * Math.PI / n, yaw, F - 0.12, top);
    }
    /* stones that fell out of it, on the ground round its foot */
    for (let i = 0; i < Math.round(C.r * 2); i++) { const a = R.range(0, Math.PI * 2), d = R.pick([inner - R.range(0.3, 0.9), C.r + R.range(0.3, 1.2)]); stone(C.x + Math.cos(a) * d, F + 0.08, C.z + Math.sin(a) * d, R.range(0.14, 0.24), R.range(0.08, 0.14), R.range(0.12, 0.2)); }
    return wall;
  };
  ring(P.house, 0.5, 1.35, 0.38);
  ring(P.hut, 0.25, 0.7, 0.45);

  /* ---- in the round house: the hearth's ring of stones in the middle, a quern by the wall, and the roof's poles fallen
     in across the floor, one still leaning on the wall */
  { const C = P.house, hx = C.x - 1.2, hz = C.z - 0.9;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; stone(hx + Math.cos(a) * 0.6, F + 0.06, hz + Math.sin(a) * 0.6, 0.13, 0.08, 0.1, a); }
    M.ink(0x1d1a17, SURF.plain, 0.05).at(hx, F + 0.02, hz, 0).drum(0, 0, 0, 0.48, 0.44, 0.03, 9, true, 1);
    { const qx = C.x - 2.4, qz = C.z + 1.7; M.ink(0x8a857a, SURF.block, 0.08).at(qx, F, qz, 0).drum(0, 0, 0, 0.38, 0.36, 0.16, 12, true, 0.9); M.ink(0x7b766c, SURF.block, 0.08).at(qx, F + 0.16, qz, 0).drum(0, 0, 0, 0.36, 0.33, 0.12, 12, true, 0.95); M.ink(0x2a2622, SURF.plain, 0.02).at(qx, F + 0.285, qz, 0).drum(0, 0, 0, 0.05, 0.05, 0.01, 6, true, 1); Z.circle(qx, qz, 0.38, F - 1, F + 0.28); }
    for (const [a, d, len, tilt] of [[2.4, 0.5, 4.2, 0.05], [3.3, 1.1, 3.6, 0.04], [4.4, 0.2, 3.9, 0.07], [5.6, 1.6, 3.1, 0.03]]) {
      const x = C.x + Math.cos(a) * d - 0.6, z = C.z + Math.sin(a) * d - 1.2; if (Math.hypot(x - P.stair.x, z - (P.stair.z + 1.3)) < 2.2) continue;
      M.ink(R.pick([POLE, 0x3f3428, 0x55473a]), SURF.wood, 0.14); frame(x, F + 0.1, z, a, tilt).log(0, 0, 0, 0.07, len / 2, 6);
    }
    /* one pole still leaning from the floor up onto the wall's top, on the west */
    M.ink(POLE, SURF.wood, 0.12); frame(C.x - 2.2, F + 0.65, C.z - 0.4, 0.15, 0.42).log(0, 0, 0, 0.08, 1.6, 6);
  }

  /* ---- the hawthorn: a crooked trunk out of the green, leaning as the west wind made it, its crown spread low and
     ragged, dark leaves with the haws red in them */
  { const T = P.thorn, y = H(T.x, T.z);
    const segs = [[0, 0, 0, 0.17], [0.25, 1.1, -0.15, 0.14], [0.65, 1.9, -0.05, 0.11], [1.05, 2.5, 0.25, 0.08]];
    M.ink(BARK, SURF.wood, 0.14);
    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i], b = segs[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(-dz, dx), pitch = Math.atan2(dy, Math.hypot(dx, dz));
      frame(T.x + a[0], y + a[1] - (i ? 0 : 0.2), T.z + a[2], yaw, pitch - Math.PI / 2).drum(0, 0, 0, a[3], b[3], len + (i ? 0.05 : 0.25), 7, false, 0.9);
    }
    for (const [bx, by, bz, yaw, pitch, L] of [[0.65, 1.9, -0.05, 2.2, 0.5, 1.6], [0.65, 1.9, -0.05, -0.4, 0.35, 1.9], [1.05, 2.5, 0.25, 0.8, 0.6, 1.3], [0.25, 1.1, -0.15, 3.6, 0.45, 1.5]]) {
      M.ink(BARK, SURF.wood, 0.14); frame(T.x + bx, y + by, T.z + bz, yaw, pitch - Math.PI / 2).drum(0, 0, 0, 0.06, 0.025, L, 5, false, 0.9);
    }
    /* the haws, in clusters about the crown's rim and underside (the crown is the wood's own leaf, below) */
    for (let i = 0; i < 34; i++) {
      const a = R.range(0, Math.PI * 2), d = R.range(0.8, 2.2), cx = T.x + 0.75 + Math.cos(a) * d, cz = T.z + Math.sin(a) * d * 0.88, cy = y + 2.1 + R.range(-0.15, 0.5) - d * 0.12;
      for (let k = 0; k < 4; k++) M.ink(R.pick([0x8c1d14, 0x9e2a18, 0x7a1810]), SURF.plain, 0.1).at(0, 0, 0, 0).box(cx + R.range(-0.15, 0.15), cy + R.range(-0.1, 0.05), cz + R.range(-0.15, 0.15), 0.035, 0.035, 0.035, 0, 1);
    }
    Z.circle(T.x, T.z, 0.22, y - 1, y + 2.4);
  }

  /* ---- the souterrain. Its plan: the stair (going south from its head), then each leg of `line`, then the chamber */
  const S = P.stair, hw = P.hw, foot = S.z + S.n * S.tread, openZ = openOf(P);
  const L = P.line, C = P.chamber;
  /* where a body is held: all of it is a pit, the land lying at its floor for whoever is in it (the treads are floors
     on it), as the cellar under the inn is. Over the roofed part the green is a floor at the land's own height: one
     who walks over it stands there, and one under it, far below, is not held up to it. (A pocket under the land, a
     pit with a `top`, meets the open well badly: a body coming up out of one is weighed against the land drawn over
     the well, three metres up, and stopped there) */
  Z.pit(S.x, (S.z + openZ) / 2, S.hw, (openZ - S.z) / 2, 0, FLOOR);
  const turf = (x, z, hx, hz, pz = 0.6) => { Z.pit(x, z, hx, hz, 0, FLOOR); Z.floor(x, z + (0.6 - pz) / 2, hx + 0.6, hz + (0.6 + pz) / 2, 0, F); };
  turf(S.x, (openZ + L[1][1] + hw) / 2, hw + 0.05, (L[1][1] + hw - openZ) / 2, 0);   /* (none of the turf reaches back over the well) */
  turf((L[1][0] + hw + L[2][0]) / 2, L[1][1], (L[2][0] - L[1][0] - hw) / 2, hw + 0.05);
  turf(C.x, C.z, C.r + 0.1, C.r + 0.1);
  /* the treads: floors, each a stone block, with what is under it solid */
  for (let i = 0; i < S.n; i++) {
    const z0 = S.z + i * S.tread, y = F - (i + 1) * S.rise;
    M.ink(R.pick(STONE), SURF.block, 0.1).at(0, 0, 0, 0).box(S.x, y - 0.12, z0 + S.tread / 2, S.hw, 0.12, S.tread / 2 + 0.02, 0, 0.8);
    if (i < S.n - 1) M.ink(R.pick(DARKST), SURF.block, 0.1).at(0, 0, 0, 0).box(S.x, (y - 0.24 + FLOOR) / 2, z0 + S.tread / 2, S.hw - 0.02, (y - 0.24 - FLOOR) / 2, S.tread / 2, 0, 0.7);
    Z.floor(S.x, z0 + S.tread / 2, S.hw, S.tread / 2, 0, y);
  }
  /* a wall of dry stone from the floor up to `top`, along a run from (ax, az) to (bx, bz), its face to the side `n`
     points to: courses of rough stone on a dark backing, and solid behind its face */
  const wall = (ax, az, bx, bz, nx, nz, top, solidTop = top) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx);
    M.ink(0x1a1714, SURF.block, 0.04).at(0, 0, 0, 0).box((ax + bx) / 2 - nx * 0.3, (FLOOR + top) / 2, (az + bz) / 2 - nz * 0.3, len / 2 + 0.3, (top - FLOOR) / 2, 0.22, yaw, 0.9);
    for (let y = FLOOR, row = 0; y < top - 0.04; row++) {
      const ch = Math.min(top - y, R.range(0.2, 0.32));
      for (let s = row % 2 ? -0.25 : 0; s < len;) {
        const l = Math.min(len - Math.max(0, s), R.range(0.32, 0.62)), m = Math.max(0, s) + l / 2, dp = R.range(0.04, 0.09);
        if (l > 0.08) stone(ax + tx * m - nx * (0.08 - dp), y + ch / 2, az + tz * m - nz * (0.08 - dp), l / 2 - 0.015, ch / 2 - 0.015, 0.09, yaw, y < FLOOR + 0.6 ? R.pick(DARKST) : R.pick(STONE));
        s = Math.max(0, s) + l;
      }
      y += ch;
    }
    Z.box((ax + bx) / 2 - nx * 0.3, (az + bz) / 2 - nz * 0.3, len / 2 + 0.3, 0.3, yaw, FLOOR - 1, solidTop);
  };
  /* the stair's well, lined to the green: its sides, and its head where it begins */
  wall(S.x - S.hw, S.z, S.x - S.hw, openZ, 1, 0, F + 0.05, F - 0.2);
  wall(S.x + S.hw, S.z, S.x + S.hw, openZ, -1, 0, F + 0.05, F - 0.2);
  wall(S.x - S.hw, S.z, S.x + S.hw, S.z, 0, 1, F + 0.05, F - 0.2);
  /* and a kerb of flat stones round its lip */
  for (let z = S.z - 0.2; z < openZ + 0.1; z += 0.5) for (const s of [-1, 1]) stone(S.x + s * (S.hw + 0.25), F + 0.04, z + 0.25, 0.24, 0.07, 0.24, R.range(-0.1, 0.1));
  for (const x of [-0.6, 0, 0.6]) stone(S.x + x, F + 0.04, S.z - 0.28, 0.3, 0.07, 0.22, R.range(-0.1, 0.1));
  /* the roofed passage, from the well's end: its walls to the roof */
  const RT = ROOF + 0.02;
  wall(S.x - hw, openZ, S.x - hw, L[1][1] + hw, 1, 0, RT);
  wall(S.x + hw, openZ, S.x + hw, L[1][1] - hw, -1, 0, RT);
  wall(S.x - hw, L[1][1] + hw, L[2][0], L[1][1] + hw, 0, -1, RT);
  wall(S.x + hw, L[1][1] - hw, L[2][0], L[1][1] - hw, 0, 1, RT);
  /* where the well's side walls stand beyond the passage's, the stair's narrower: the step between them */
  for (const s of [-1, 1]) wall(S.x + s * hw, openZ, S.x + s * S.hw, openZ, 0, 1, RT);
  /* its floor: beaten earth with flags laid in it, and on the stair's foot */
  { const flags = (x0, x1, z0, z1) => { M.ink(EARTH, SURF.plain, 0.08).at(0, 0, 0, 0).box((x0 + x1) / 2, FLOOR - 0.05, (z0 + z1) / 2, (x1 - x0) / 2, 0.05, (z1 - z0) / 2, 0, 1);
      for (let x = x0 + 0.05; x < x1 - 0.2; x += 0.7) for (let z = z0 + 0.05; z < z1 - 0.2; z += 0.75) if (R() < 0.7) stone(x + 0.33, FLOOR + 0.01, z + 0.35, Math.min(0.32, (x1 - x) / 2 - 0.02), 0.025, Math.min(0.34, (z1 - z) / 2 - 0.02), R.range(-0.15, 0.15), R.pick(DARKST)); };
    flags(S.x - hw, S.x + hw, openZ - 0.6, L[1][1] + hw); flags(S.x + hw, L[2][0], L[1][1] - hw, L[1][1] + hw); }
  /* the roof: capstones across from wall to wall, under the green's turf, a little uneven, the first one the lintel
     over the well's end; and the house's wall stands on them where it crosses */
  const caps = (ax, az, bx, bz, w) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx);
    for (let s = 0; s < len;) {
      const l = Math.min(len - s, R.range(0.6, 0.9)), m = s + l / 2, cy = ROOF + 0.16 + R.range(-0.03, 0.03);
      stone(ax + tx * m, cy, az + tz * m, l / 2 - 0.02, 0.16, w, yaw + R.range(-0.04, 0.04), R.pick(DARKST));
      Z.box(ax + tx * m, az + tz * m, l / 2, w, yaw, ROOF, TOP - 0.02);
      s += l;
    }
  };
  caps(S.x, openZ - 0.05, S.x, L[1][1] + hw, hw + 0.45);
  caps(S.x + hw, L[1][1], L[2][0], L[1][1], hw + 0.45);
  stone(S.x, F - 0.2, openZ + 0.05, S.hw + 0.4, 0.2, 0.22, 0, 0x5a554c);   /* the lintel, seen from the well */

  /* a dark lid over the whole chamber and the passage's end, under the turf: nothing past a corbel's edge but dark */
  M.ink(0x0d0b09, SURF.plain, 0.02).at(0, 0, 0, 0).box(C.x - 0.6, TOP - 0.08, C.z, C.r + 1.4, 0.06, C.r + 0.7, 0, 1);
  /* ---- the chamber: a round cell walled in dry stone to a man's height, then corbelled in, course over course, each a
     hand further in than the last, to one flat stone at the top. Open on the west, where the passage comes in */
  { const n = 22, r = C.r, inA = Math.PI, gapA = Math.asin(Math.min(0.99, (hw + 0.05) / r));
    const up = 1.7, courses = 5, cap = TOP - 0.05;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2, open = Math.abs(Math.atan2(Math.sin(a - inA), Math.cos(a - inA))) < gapA + 0.05;
      const cx = (d) => C.x + Math.cos(a) * d, cz = (d) => C.z + Math.sin(a) * d, yaw = -a + Math.PI / 2, seg = r * 2 * Math.PI / n;
      if (!open) {
        M.ink(0x1a1714, SURF.block, 0.04).at(0, 0, 0, 0).box(cx(r + 0.3), (FLOOR + FLOOR + up) / 2, cz(r + 0.3), seg / 2 + 0.05, up / 2, 0.22, yaw, 0.9);
        for (let y = FLOOR, row = 0; y < FLOOR + up - 0.04; row++) { const ch = Math.min(FLOOR + up - y, R.range(0.2, 0.3)); stone(cx(r + 0.06), y + ch / 2, cz(r + 0.06), seg / 2 - 0.02, ch / 2 - 0.015, 0.1, yaw + R.range(-0.05, 0.05), y < FLOOR + 0.5 ? R.pick(DARKST) : R.pick(STONE)); y += ch; }
        Z.box(cx(r + 0.3), cz(r + 0.3), seg / 2 + 0.06, 0.3, yaw, FLOOR - 1, cap);
      }
      /* the corbels: over the door too, the first course over it its lintel */
      for (let k = 0; k < courses; k++) {
        const y0 = FLOOR + up + k * (cap - FLOOR - up) / courses, ch = (cap - FLOOR - up) / courses, rr = r - (k + 0.5) * (r - 0.55) / courses;
        if (open && y0 < ROOF) continue;
        stone(cx(rr + 0.12), y0 + ch / 2, cz(rr + 0.12), (rr * 2 * Math.PI / n) / 2 + 0.03, ch / 2 - 0.01, 0.2, yaw, R.pick(STONE));
      }
    }
    stone(C.x, cap - 0.08, C.z, 0.75, 0.1, 0.75, 0.4, 0x5a554c);
    /* behind the corbels, a dark shell seen from inside, so no course's edge shows the turf's underside past it */
    M.ink(0x15120f, SURF.block, 0.04);
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, y0 = FLOOR + up - 0.1, r0 = r + 0.32, r1 = 0.7;
      const A = [C.x + Math.cos(a0) * r0, y0, C.z + Math.sin(a0) * r0], B = [C.x + Math.cos(a1) * r0, y0, C.z + Math.sin(a1) * r0], Cc = [C.x + Math.cos(a1) * r1, cap, C.z + Math.sin(a1) * r1], D = [C.x + Math.cos(a0) * r1, cap, C.z + Math.sin(a0) * r1];
      M.at(0, 0, 0, 0).quad(A, B, Cc, D, 0.8, 0.8, 1, 1);
    }
    Z.box(C.x, C.z, 0.9, 0.9, 0.4, cap - 0.2, TOP - 0.02);
    /* its floor, flagged */
    M.ink(EARTH, SURF.plain, 0.08).at(C.x, FLOOR - 0.1, C.z, 0).drum(0, 0, 0, r + 0.1, r + 0.1, 0.1, n, true, 1);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + R.range(-0.2, 0.2), d = i ? R.range(0.9, 1.8) : 0; stone(C.x + Math.cos(a) * d, FLOOR + 0.01, C.z + Math.sin(a) * d, R.range(0.3, 0.45), 0.025, R.range(0.3, 0.42), R.range(0, 6), R.pick(DARKST)); }
    /* what was left down here: a broken crock and a heap of old bones of some beast, by the wall */
    { const bx = C.x - 0.4, bz = C.z + 1.7; M.ink(0x6e5a44, SURF.plain, 0.1).at(bx, FLOOR, bz, 0).drum(0, 0, 0, 0.2, 0.24, 0.32, 8, false, 0.9); for (let k = 0; k < 3; k++) M.ink(0x6e5a44, SURF.plain, 0.1).at(0, 0, 0, 0).box(bx + 0.4 + k * 0.12, FLOOR + 0.03, bz - 0.2 + k * 0.08, 0.09, 0.02, 0.07, k, 1); }
    for (let k = 0; k < 7; k++) M.ink(R.pick([0xcfc6ae, 0xbdb39a, 0xd8d0ba]), SURF.plain, 0.1).at(0, 0, 0, 0).box(C.x + 0.2 + R.range(-0.4, 0.4), FLOOR + 0.03, C.z - 1.6 + R.range(-0.3, 0.3), R.range(0.12, 0.25), 0.025, 0.03, R.range(0, 6), 1);
  }
  /* the chest at the chamber's back, its front to the way in */
  const chest = { id: P.id, x: C.x + C.r - 0.75, z: C.z, yaw: Math.PI / 2, reach: P.reach, up: -P.deep };   /* `up`: on the chamber's floor, under the green it would be stood on */

  const inPlan = (x, z) => (Math.abs(x - S.x) < hw + 0.1 && z > openZ - 0.1 && z < L[1][1] + hw) || (Math.abs(z - L[1][1]) < hw + 0.1 && x > S.x - hw && x < L[2][0] + 0.2) || Math.hypot(x - C.x, z - C.z) < C.r + 0.1;
  under({ id: P.id, zone: 'vale', kind: 'chamber', size: 14, box: [S.x - 2, C.x + C.r + 1, S.z - 1, L[1][1] + C.r + 1],
    at(x, y, z) { if (y > TOP || y < FLOOR - 1 || !inPlan(x, z)) return null; return { k: smooth(0, 2.5, (z - openZ) + Math.max(0, x - S.x)) }; } });

  const mesh = M.mesh('rath'); scene.add(mesh);
  /* the hawthorn's crown: the oak's leaf cards (render/flora.js, `crownGeo`) on puffs of its own, low and wide, a dark
     winter green, as the hunters' lookout's great trees are made (world/lookout.js) */
  { const T = P.thorn, y = H(T.x, T.z), mat = G.flora && G.flora.made.leafMats.broad, V = (a, b, c) => new THREE.Vector3(a, b, c);
    if (mat) {
      const puffs = [{ c: V(0.8, 2.75, 0.05), r: V(1.9, 0.85, 1.7) }, { c: V(-0.3, 2.35, 0.9), r: V(1.0, 0.6, 0.9) }, { c: V(2.0, 2.4, -0.6), r: V(1.1, 0.65, 1.0) }, { c: V(1.1, 2.3, 1.5), r: V(0.9, 0.55, 0.8) }, { c: V(0.2, 2.5, -1.3), r: V(0.95, 0.6, 0.85) }];
      const m = new THREE.Mesh(crownGeo(puffs, rng('rath:thorn'), [[0.05, 0.1, 0.03], [0.045, 0.085, 0.028], [0.06, 0.11, 0.032]], 0.42), mat);
      m.name = 'rath:thorn'; m.position.set(T.x, y, T.z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
    } }
  return { mesh, chest };
}
