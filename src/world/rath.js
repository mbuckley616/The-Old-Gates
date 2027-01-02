/* global THREE */
// The ring fort (Session 3551; backlog 1.14, "a land worth leaving the road for"): on the shelf under the west scarp, in
// the wood between the scarp's foot and the westreach meadows, where nothing to find or fight stood within 250 m. After
// the Gatelands' Irish register (OG-014, OG-059) and the old raths of its countryside: a round earthwork older than the
// village, its bank and ditch grown over and its inside left alone, as such places are. A ring of bank, an outer ditch
// and a low counterscarp round a level green; a gap through them on the east, where two standing stones were its gate.
// Inside, the footing of a round house in dry stone, its roof long fallen in, a cold hearth and a quern; the stump of a
// smaller hut; and a lone hawthorn that nobody has cut. In the round house's floor a stone stair goes down west into a
// souterrain, the stone-lined passage dug under the fort: a broad gallery that runs north and south from the stair's
// foot, turns east and ends in a beehive chamber of corbelled stone. The chest is there, at the back.
// (Made again in Session 4138. Michael: "too narrow / too short. It's hard to see under there / combat is not fun in that
// tight of a space. Also, the player's head clips against the ceiling". It was 1.9 m wide and 2.4 high. Now 5.2 wide, upright
// to 3 m and corbelled in to a roof at 4.1, the chamber 8.4 across and 4.8 high; the stair, straight and broad, climbs
// east, so that one comes up it with the gap, and the great gate's hill beyond, before one. By day two lights reach it: the
// stair, and a hole in the chamber's crown, where the hawthorn's roots have had a stone out. Every stone of the roof is solid
// where it is drawn, so a head, or the eye behind it, stops under it)
// The bank, the ditch and the green are cut into the land (`cut`, called from `valeRaw` in world/land.js; only here). The
// passage is not: the land is a surface with no underside, so it is a pocket under it, as the falls' caves are
// (world/collide.js, `pit` with a `top`), its walls, roof and floor solids and floors of its own, and the land is not
// drawn over the stair's well (`holes`). Dark by the place (render/gloom.js) and heard as a chamber (world/under.js).
// Four of the dead keep it (world/valefour.js; Session 3565). Every size, colour and place is a first guess.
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
   its outer radius and its wall's thickness; its door is on the east. The souterrain: `stair` is where one stands at the
   stair's foot, in the gallery; `well` the stair itself, going up east from `x`: its half width, its treads (each `rise` up
   and `tread` along), and how far from its foot it is roofed (`under`). `line`: the gallery's middle, and the turn east. `hw`
   its half width, `up` how high its walls stand upright, `crown` its roof over the middle; then the chamber, with its own,
   and `gone`, where its crown has fallen in, from its middle. `deep`: how far under the green the floor lies */
export const RATH = {
  id: 'rath', reach: 2,
  x: -890, z: -320, F: 47, green: 14,
  bank: [15, 18.5, 22, 2.2], ditch: [22, 25, 28, 1.7], counter: [28, 29.5, 31, 0.5], gate: 3.2,
  house: { x: -889, z: -319.6, r: 5.2, th: 0.78 },
  hut: { x: -886, z: -329.5, r: 2.7, th: 0.6 },
  stair: { x: -894.8, z: -319.6 },
  well: { x: -892.2, z: -319.6, hw: 1.1, n: 18, rise: 5 / 18, tread: 0.32, under: 0.8 },
  line: [[-894.8, -323.8], [-894.8, -313.6], [-887.2, -313.6]], hw: 2.6, up: 3.0, crown: 4.1,
  chamber: { x: -884.2, z: -313.6, r: 4.2, up: 2.8, gone: { x: 1.22, z: 0.79, hx: 0.6, hz: 0.55 } },
  deep: 5,
  thorn: { x: -881.4, z: -311.8 },
  /* where its jump-in stands: on the causeway outside the gap, looking in */
  from: { x: -857, z: -319.5 },
};
const P0 = RATH;
const FLOOR = P0.F - P0.deep, TOP = P0.F - 0.15;   /* the floor, and the top of what is under the turf */
/* the gallery's faces: west, east, north, south; and its leg east, from the east face to the chamber, between `n` and `s` */
const G0 = { w: P0.stair.x - P0.hw, e: P0.stair.x + P0.hw, n: P0.line[0][1], s: P0.line[1][1] + P0.hw, in: P0.line[1][1] - P0.hw, to: P0.line[2][0] };
const headOf = (W) => W.x + W.n * W.tread;   /* the stair's top, where the green begins */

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
/* where the land is not drawn: over the stair's well, and over the hole in the chamber's crown (world/land.js, `HOLES`; render/terrain.js). And,
   under the turf alone (`top`), nowhere over the plan: the ground is drawn in squares whose edges hang down some way, and two such edges cross the gallery */
export function rathHoles(P = P0) {
  const W = P.well, a = W.x + W.under, b = headOf(W), C = P.chamber, O = C.gone;
  return [{ x: (a + b) / 2, z: W.z, hx: (b - a) / 2 + 0.04, hz: W.hw + 0.08, yaw: 0 }, { x: C.x + O.x, z: C.z + O.z, hx: O.hx, hz: O.hz, yaw: 0 },
    { x: (G0.w + C.x + C.r) / 2, z: (G0.n + C.z + C.r) / 2, hx: (C.x + C.r - G0.w) / 2 + 1, hz: (C.z + C.r - G0.n) / 2 + 1, yaw: 0, top: TOP }];
}
/* What the fort does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   on it or in it, and a trodden way in from the gap to the round house's door */
export function rathPaint(g, { X, Z, stroke, disc }, P = P0) {
  disc(P.x, P.z, P.counter[2] + 3, '#300000', 4);
  const way = [{ x: P.x + P.counter[2] + 8, z: P.z + 0.5 }, { x: P.x + P.bank[1], z: P.z }, { x: P.house.x + P.house.r + 0.4, z: P.house.z }];
  stroke(way, 2.4, '#400000', 1.6); stroke(way, 1.2, '#600000', 0.8);
  disc(P.house.x, P.house.z, P.house.r - 0.6, '#480000', 1.2);
  /* and no grass through the two holes, as through the floor of a house one goes into */
  for (const h of rathHoles(P)) { if (h.top) continue; g.save(); g.filter = 'none'; g.fillStyle = '#00ff00'; const e = h.hx < 1 ? 0 : 0.3; g.fillRect(X(h.x - h.hx - e), Z(h.z - h.hz - e), X(h.x + h.hx + e) - X(h.x - h.hx - e), Z(h.z + h.hz + e) - Z(h.z - h.hz - e)); g.restore(); }
}

const STONE = [0x77736a, 0x6b675f, 0x837e73, 0x706a5e, 0x5f5a51], DARKST = [0x4f4a42, 0x58524a, 0x48443d, 0x5d574d];
const MOSS = [0x5d6a3a, 0x52603a, 0x66703f], EARTH = 0x3b3128, POLE = 0x4d3f31, BARK = 0x463a2f;

/* its dark, and the day that comes into it (world/cavedark.js, `darkVale`, which hands in its own makers): the gallery, and
   its leg east with the chamber, as two boxes under the green. Dusk and not night by day, deepening from the stair's foot; a light
   at that foot, and one under the hole in the chamber's crown, each with a little of the moon in it by night */
export function darkRath({ gloomVolume, glow, deep, DAYLIT }, P = P0) {
  const W = P.well, C = P.chamber, O = C.gone, m = [W.x + 0.4, W.z], dark = deep(0.58), ramp = [0.5, 9], x1 = G0.e + 0.6, pad = 0.5;
  gloomVolume({ zone: 'vale', x: (G0.w - pad + x1) / 2, z: (G0.n + G0.s) / 2, hx: (x1 - G0.w + pad) / 2, hz: (G0.s - G0.n) / 2 + pad, top: TOP - 0.05, dark, mouth: m, ramp });
  gloomVolume({ zone: 'vale', x: (x1 + C.x + C.r + pad) / 2, z: C.z, hx: (C.x + C.r + pad - x1) / 2, hz: C.r + pad, top: TOP - 0.05, dark, mouth: m, ramp });
  const day = (r, reach, moon) => { const d = DAYLIT(r, reach); return { r, reach, get color() { const c = d.color; return [Math.max(c[0], 0.5 * moon), Math.max(c[1], 0.62 * moon), Math.max(c[2], 0.8 * moon)]; } }; };
  glow('vale', W.x - 1.0, FLOOR + 2.3, W.z, day(0.7, 14, 0.2));
  glow('vale', C.x + O.x * 0.8, FLOOR + 2.5, C.z + O.z * 0.8, day(0.8, 14, 0.25));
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
  ring(P.house, 0.5, 1.35, 0.3);
  ring(P.hut, 0.25, 0.7, 0.45);

  /* ---- in the round house, round the stair's well in the middle of its floor: the hearth's ring of stones on the north, a
     quern by the south wall, and the roof's poles fallen in across what floor is left, one still leaning on the wall */
  { const C = P.house, hx = C.x - 0.6, hz = C.z - 2.75;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; stone(hx + Math.cos(a) * 0.6, F + 0.06, hz + Math.sin(a) * 0.6, 0.13, 0.08, 0.1, a); }
    M.ink(0x1d1a17, SURF.plain, 0.05).at(hx, F + 0.02, hz, 0).drum(0, 0, 0, 0.48, 0.44, 0.03, 9, true, 1);
    { const qx = C.x - 1.1, qz = C.z + 3.1; M.ink(0x8a857a, SURF.block, 0.08).at(qx, F, qz, 0).drum(0, 0, 0, 0.38, 0.36, 0.16, 12, true, 0.9); M.ink(0x7b766c, SURF.block, 0.08).at(qx, F + 0.16, qz, 0).drum(0, 0, 0, 0.36, 0.33, 0.12, 12, true, 0.95); M.ink(0x2a2622, SURF.plain, 0.02).at(qx, F + 0.285, qz, 0).drum(0, 0, 0, 0.05, 0.05, 0.01, 6, true, 1); Z.circle(qx, qz, 0.38, F - 1, F + 0.28); }
    for (const [u, v, a, len, tilt] of [[-3.3, 0.3, 1.45, 3.4, 0.05], [-3.0, -0.6, 1.9, 3.0, 0.04], [1.5, 2.6, 0.5, 3.1, 0.06], [1.7, -2.6, -0.55, 2.6, 0.04]]) { M.ink(R.pick([POLE, 0x3f3428, 0x55473a]), SURF.wood, 0.14); frame(C.x + u, F + 0.1, C.z + v, a, tilt).log(0, 0, 0, 0.07, len / 2, 6); }
    /* one pole still leaning from the floor up onto the wall's top, on the west */
    M.ink(POLE, SURF.wood, 0.12); frame(C.x - 3.4, F + 0.62, C.z + 1.3, 0.3, 0.42).log(0, 0, 0, 0.08, 1.4, 6);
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

  /* ---- the souterrain. All of it is a pit, the land lying at its floor for whoever is in it, as the cellar under the inn is,
     and the treads are floors on it. Over the roofed part the green is a floor at the land's own height: one who walks over it
     stands there, and one under it, far below, is not held up to it. (A pocket under the land, a pit with a `top`, meets
     the open well badly: a body coming up out of one is weighed against the land drawn over the well, and stopped there) */
  const W = P.well, C = P.chamber, head = headOf(W), lid = W.x + W.under;
  const pit = (x0, x1, z0, z1) => Z.pit((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, FLOOR), turf = (x0, x1, z0, z1) => Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, F);
  pit(W.x, head, W.z - W.hw, W.z + W.hw);
  pit(G0.w - 0.05, G0.e, G0.n - 0.05, G0.s + 0.05); turf(G0.w - 0.6, lid, G0.n - 0.6, G0.s + 0.6);   /* (none of the turf reaches over the open well) */
  pit(G0.e, G0.to + 0.1, G0.in - 0.05, G0.s + 0.05); turf(G0.e, G0.to + 0.6, G0.in - 0.6, G0.s + 0.6);
  pit(C.x - C.r - 0.1, C.x + C.r + 0.1, C.z - C.r - 0.1, C.z + C.r + 0.1); turf(C.x - C.r - 0.4, C.x + C.r + 0.4, C.z - C.r - 0.4, C.z + C.r + 0.4);
  /* the treads, from the top down: each a stone block, with what is under it drawn dark */
  for (let i = 0; i < W.n; i++) {
    const x = head - (i + 0.5) * W.tread, y = F - (i + 1) * W.rise; if (y <= FLOOR + 0.01) { Z.floor(x, W.z, W.tread / 2, W.hw, 0, FLOOR); continue; }
    M.ink(R.pick(STONE), SURF.block, 0.1).at(0, 0, 0, 0).box(x, y - 0.13, W.z, W.tread / 2 + 0.02, 0.13, W.hw, 0, 0.8);
    M.ink(R.pick(DARKST), SURF.block, 0.1).at(0, 0, 0, 0).box(x, (y - 0.26 + FLOOR) / 2, W.z, W.tread / 2, Math.max(0.02, (y - 0.26 - FLOOR) / 2), W.hw - 0.02, 0, 0.7);
    Z.floor(x, W.z, W.tread / 2, W.hw, 0, y); Z.box(x, W.z, W.tread / 2, W.hw, 0, FLOOR - 1, y - 0.22);   /* (solid, for the eye that follows one up; low enough under each tread that no body meets the next but one) */
  }
  /* a wall of dry stone from `bot` up to `top`, along a run from (ax, az) to (bx, bz), its face to the side `n` points to:
     courses of rough stone on a dark backing, solid behind its face. `e`: how far its back runs on past each end, where that is a corner one is inside of */
  const wall = (ax, az, bx, bz, nx, nz, top, { solid = top, bot = FLOOR, e = [0.3, 0.3] } = {}) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx), o = (e[1] - e[0]) / 2, hl = (len + e[0] + e[1]) / 2, mx = (ax + bx) / 2 + tx * o - nx * 0.3, mz = (az + bz) / 2 + tz * o - nz * 0.3;
    { const a = e[0] || -0.16, b = e[1] || -0.16, q = (b - a) / 2;   /* (short of a corner that stands out, where it would show past the other wall's stones) */
      M.ink(0x1a1714, SURF.block, 0.04).at(0, 0, 0, 0).box((ax + bx) / 2 + tx * q - nx * 0.3, (bot + top) / 2, (az + bz) / 2 + tz * q - nz * 0.3, (len + a + b) / 2, (top - bot) / 2, 0.18, yaw, 0.9); }
    for (let y = bot, row = 0; y < top - 0.04; row++) {
      let ch = R.range(0.24, 0.4); if (top - y - ch < 0.14) ch = top - y;
      for (let s = row % 2 ? -0.3 : 0; s < len;) {
        const l = Math.min(len - Math.max(0, s), R.range(0.42, 0.95)), m = Math.max(0, s) + l / 2, dp = R.range(0.03, 0.1);
        if (l > 0.08) stone(ax + tx * m - nx * (0.19 - dp), y + ch / 2, az + tz * m - nz * (0.19 - dp), l / 2 - 0.012, ch / 2 - 0.012, 0.11, yaw, y < FLOOR + 0.6 ? R.pick(DARKST) : R.pick(STONE));
        s = Math.max(0, s) + l;
      }
      y += ch;
    }
    Z.box(mx, mz, hl, 0.3, yaw, bot === FLOOR ? FLOOR - 1 : bot, solid);
  };
  /* one course of the corbels over such a wall: long stones laid across it, out over the floor by `d`, solid from that edge back */
  const corbel = (ax, az, bx, bz, nx, nz, d, y, ch) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx), q = (k) => [(ax + bx) / 2 + nx * k, (az + bz) / 2 + nz * k];
    for (let s = 0; s < len - 0.01;) { let l = R.range(0.55, 1.05); if (len - s - l < 0.35) l = len - s; const m = s + l / 2, k = (d - 0.3) / 2; stone(ax + tx * m + nx * k, y + ch / 2, az + tz * m + nz * k, l / 2 - 0.008, ch / 2 - 0.006, (d + 0.3) / 2 - R.range(0, 0.035), yaw, R.pick(STONE)); s += l; }
    { const [x, z] = q((d - 0.5) / 2); M.ink(0x1a1714, SURF.block, 0.04).at(0, 0, 0, 0).box(x, y + ch / 2, z, len / 2, ch / 2, (d + 0.3) / 2, yaw, 0.9); }
    { const [x, z] = q((d - 0.6) / 2); Z.box(x, z, len / 2, (d + 0.6) / 2, yaw, y, y + ch + 0.01); }
  };
  const UP = FLOOR + P.up, CROWN = FLOOR + P.crown, K = 3, CH = (P.crown - P.up) / K, door = [W.z - W.hw, W.z + W.hw], over = UP + 2 * CH;   /* `over`: the lintel's underside, over the stair's foot */
  /* the stair's well, lined to the green: its sides, its head, and what stands over its lintel; a kerb of flat stones round its lip */
  wall(W.x, door[0], head, door[0], 0, 1, F + 0.05, { solid: F - 0.2, e: [0, 0.3] }); wall(W.x, door[1], head, door[1], 0, -1, F + 0.05, { solid: F - 0.2, e: [0, 0.3] });
  wall(head, door[0], head, door[1], -1, 0, F - 0.01, { solid: F - W.rise - 0.05 });
  stone((W.x + lid) / 2, over + 0.24, W.z, W.under / 2 + 0.03, 0.24, W.hw + 0.5, 0, 0x6a645a); wall(lid, door[0], lid, door[1], 1, 0, F + 0.05, { bot: over + 0.46, solid: F - 0.2 });
  Z.box((W.x + lid) / 2, W.z, W.under / 2, W.hw + 0.5, 0, over, TOP);
  for (let x = lid - 0.1; x < head + 0.3; x += 0.52) for (const s of [-1, 1]) stone(x + 0.25, F + 0.04, W.z + s * (W.hw + 0.25), 0.25, 0.07, 0.24, R.range(-0.1, 0.1));
  for (const z of [-0.95, -0.3, 0.35, 1.0]) stone(lid - 0.28, F + 0.04, W.z + z, 0.22, 0.07, 0.31, R.range(-0.1, 0.1));
  /* the gallery's walls, upright; then three courses of corbels; then the capstones across */
  wall(G0.w, G0.n, G0.w, G0.s, 1, 0, UP); wall(G0.w, G0.n, G0.e, G0.n, 0, 1, UP); wall(G0.w, G0.s, G0.to, G0.s, 0, -1, UP);
  wall(G0.e, G0.n, G0.e, door[0], -1, 0, UP, { e: [0.3, 0] }); wall(G0.e, door[1], G0.e, G0.in, -1, 0, UP, { e: [0, 0] }); wall(G0.e, G0.in, G0.to, G0.in, 0, 1, UP, { e: [0, 0.3] });
  for (let k = 0; k < K; k++) {
    const d = (k + 1) * (P.hw - 1.5) / K, y = UP + k * CH;
    corbel(G0.w, G0.n, G0.w, G0.s, 1, 0, d, y, CH); corbel(G0.w, G0.n, G0.e, G0.n, 0, 1, d, y, CH); corbel(G0.w, G0.s, G0.to, G0.s, 0, -1, d, y, CH);
    if (k < 2) { corbel(G0.e, G0.n, G0.e, door[0], -1, 0, d, y, CH); corbel(G0.e, door[1], G0.e, G0.in + d, -1, 0, d, y, CH); } else corbel(G0.e, G0.n, G0.e, G0.in + d, -1, 0, d, y, CH);
    corbel(G0.e - d, G0.in, G0.to, G0.in, 0, 1, d, y, CH);
  }
  const caps = (ax, az, bx, bz, w) => {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, yaw = Math.atan2(-tz, tx);
    M.ink(0x15120f, SURF.plain, 0.02).at(0, 0, 0, 0).box((ax + bx) / 2, CROWN + 0.44, (az + bz) / 2, len / 2, 0.06, w, yaw, 1);   /* (dark behind the cracks) */
    for (let s = 0; s < len - 0.01;) { let l = R.range(0.85, 1.35); if (len - s - l < 0.5) l = len - s; const m = s + l / 2; stone(ax + tx * m, CROWN + 0.2 + R.range(0, 0.05), az + tz * m, l / 2 - 0.012, 0.2, w, yaw + R.range(-0.012, 0.012), R.pick(DARKST)); s += l; }
    Z.box((ax + bx) / 2, (az + bz) / 2, len / 2, w, yaw, CROWN, TOP - 0.02);
  };
  caps(P.line[0][0], G0.n, P.line[1][0], G0.s, 1.95); caps(P.line[1][0] + 1.95, C.z, G0.to, C.z, 1.95);
  /* the floor: beaten earth with flags laid in it */
  { const flags = (x0, x1, z0, z1) => { M.ink(EARTH, SURF.plain, 0.08).at(0, 0, 0, 0).box((x0 + x1) / 2, FLOOR - 0.05, (z0 + z1) / 2, (x1 - x0) / 2 + 0.3, 0.05, (z1 - z0) / 2 + 0.3, 0, 1);
      for (let x = x0 + 0.05; x < x1 - 0.2; x += 0.98) for (let z = z0 + 0.05; z < z1 - 0.2; z += 0.9) if (R() < 0.72) { const hx = Math.min(0.46, (x1 - x) / 2 - 0.02), hz = Math.min(0.42, (z1 - z) / 2 - 0.02); stone(x + hx, FLOOR + 0.01, z + hz, hx, 0.025, hz, R.range(-0.09, 0.09), R.pick(DARKST)); } };
    flags(G0.w, G0.e, G0.n, G0.s); flags(G0.e, G0.to, G0.in, G0.s); M.ink(EARTH, SURF.plain, 0.08).at(0, 0, 0, 0).box(W.x + 0.2, FLOOR - 0.05, W.z, 0.3, 0.05, W.hw, 0, 1); }
  /* what was kept down here: crocks along the back walls, where nobody fights, one of them in pieces; and a few stones out of the wall in the north corner */
  const crock = (x, z, k, whole = true) => { M.ink(R.pick([0x6e5a44, 0x7a6248, 0x61503e]), SURF.plain, 0.1).at(x, FLOOR, z, 0); if (whole) { M.drum(0, 0, 0, 0.2 * k, 0.3 * k, 0.36 * k, 10, false, 0.85).drum(0, 0.36 * k, 0, 0.3 * k, 0.17 * k, 0.24 * k, 10, false, 1).drum(0, 0.6 * k, 0, 0.17 * k, 0.21 * k, 0.07 * k, 10, false, 1); Z.circle(x, z, 0.3 * k, FLOOR - 1, FLOOR + 0.67 * k); } else { M.drum(0, 0, 0, 0.2 * k, 0.28 * k, 0.26 * k, 10, false, 0.8); for (let i = 0; i < 5; i++) M.at(x, FLOOR + 0.03, z, i * 1.3).box(0.45 * k + i * 0.05, 0, 0, 0.1, 0.02, 0.07, i, 1); Z.circle(x, z, 0.28 * k, FLOOR - 1, FLOOR + 0.26 * k); } };
  crock(G0.w + 0.45, G0.s - 0.5, 1.15); crock(G0.w + 1.15, G0.s - 0.42, 0.9); crock(G0.w + 0.42, G0.s - 1.25, 0.8, false); crock(C.x - 0.5, C.z + C.r - 0.5, 1.0); crock(C.x + 0.3, C.z + C.r - 0.55, 0.85, false);
  for (let i = 0; i < 9; i++) stone(G0.w + 0.25 + R.range(0, 0.9), FLOOR + 0.1 + (i > 6 ? 0.16 : 0), G0.n + 0.25 + R.range(0, 0.7), R.range(0.14, 0.26), R.range(0.08, 0.13), R.range(0.12, 0.2));
  Z.circle(G0.w + 0.6, G0.n + 0.5, 0.5, FLOOR - 1, FLOOR + 0.3);

  /* ---- the chamber: a round cell walled in dry stone, then corbelled in, course over course, to one flat stone at the top.
     Open on the west, where the gallery comes in; and broken on the south-east, high up, where the hawthorn stands over it */
  { const n = 26, r = C.r, gapA = Math.asin((P.hw + 0.02) / r), up = C.up, N = 5, cap = TOP - 0.05, ch = (cap - FLOOR - up) / N, O = C.gone, ao = Math.atan2(O.z, O.x), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), ox = C.x + O.x, oz = C.z + O.z;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2, open = off(a, Math.PI) < gapA, cx = (d) => C.x + Math.cos(a) * d, cz = (d) => C.z + Math.sin(a) * d, yaw = -a + Math.PI / 2, seg = r * 2 * Math.PI / n;
      if (!open) {
        M.ink(0x1a1714, SURF.block, 0.04).at(0, 0, 0, 0).box(cx(r + 0.36), FLOOR + up / 2, cz(r + 0.36), seg / 2 + 0.08, up / 2, 0.22, yaw, 0.9);
        for (let y = FLOOR; y < FLOOR + up - 0.04;) { let c = R.range(0.26, 0.42); if (FLOOR + up - y - c < 0.14) c = FLOOR + up - y; const cut = R.range(0.3, 0.7); for (const [u, l] of [[-seg / 2 + seg * cut / 2, cut], [seg / 2 - seg * (1 - cut) / 2, 1 - cut]]) stone(cx(r + 0.13) - Math.sin(a) * u, y + c / 2, cz(r + 0.13) + Math.cos(a) * u, seg * l / 2 + 0.005, c / 2 - 0.012, 0.13, yaw + R.range(-0.03, 0.03), y < FLOOR + 0.5 ? R.pick(DARKST) : R.pick(STONE)); y += c; }
        Z.box(cx(r + 0.3), cz(r + 0.3), seg / 2 + 0.06, 0.3, yaw, FLOOR - 1, FLOOR + up + 0.01);
      }
      for (let k = 0; k < N; k++) {
        const y0 = FLOOR + up + k * ch, r0 = r - (k + 1) * 0.7, sill = open && y0 < CROWN + 0.15, r1 = sill ? r + 0.25 : r0 + 1.0; if (open && y0 < CROWN - 0.15) continue;   /* (over the way in, the first course is its lintel) */
        if (k > 2 && off(a, ao) < 0.47) continue;
        stone(cx((r0 + r1) / 2), y0 + ch / 2, cz((r0 + r1) / 2), r1 * Math.PI / n + 0.02, ch / 2 - 0.006, (r1 - r0) / 2 + R.range(-0.03, 0.03), yaw, R.pick(STONE));
        Z.box(cx((r0 + Math.max(r1, r0 + 1.3)) / 2), cz((r0 + Math.max(r1, r0 + 1.3)) / 2), (sill ? r1 : r0 + 0.5) * Math.PI / n + 0.05, (Math.max(r1, r0 + 1.3) - r0) / 2, yaw, y0, y0 + ch + 0.01);
      }
    }
    for (const s of [-1, 1]) for (let y = FLOOR; y < FLOOR + up - 0.04;) { let c = R.range(0.3, 0.5); if (FLOOR + up - y - c < 0.16) c = FLOOR + up - y; stone(G0.to - 0.1 + R.range(-0.02, 0.02), y + c / 2, C.z + s * (P.hw + 0.27), R.range(0.17, 0.2), c / 2 - 0.012, 0.3, 0, R.pick(STONE)); y += c; }   /* the jambs of the way in */
    /* the crown: what is left of its flat stone */
    stone(C.x - 0.28, cap - 0.1, C.z - 0.2, 0.72, 0.1, 0.85, 0.4, 0x5a554c); Z.box(C.x - 0.28, C.z - 0.2, 0.72, 0.85, 0.4, cap - 0.2, TOP - 0.02);
    /* behind the stones, dark: a lid under the turf with the hole left in it, and the dark between each course and the next */
    { const x0 = C.x - r - 1.2, x1 = C.x + r + 0.6, z0 = C.z - r - 0.6, z1 = C.z + r + 0.6, L = (a, b, c, d) => M.ink(0x0d0b09, SURF.plain, 0.02).at(0, 0, 0, 0).box((a + b) / 2, TOP - 0.02, (c + d) / 2, (b - a) / 2, 0.03, (d - c) / 2, 0, 1);
      L(x0, ox - O.hx, z0, z1); L(ox + O.hx, x1, z0, z1); L(ox - O.hx, ox + O.hx, z0, oz - O.hz); L(ox - O.hx, ox + O.hx, oz + O.hz, z1); }
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, p = (a, d, y) => [C.x + Math.cos(a) * d, y, C.z + Math.sin(a) * d]; if (off((a0 + a1) / 2, Math.PI) < gapA) continue; M.ink(off((a0 + a1) / 2, ao) < 0.62 ? 0x3a2e22 : 0x15120f, SURF.plain, 0.06).at(0, 0, 0, 0).quad(p(a0, r + 0.5, FLOOR + up), p(a1, r + 0.5, FLOOR + up), p(a1, r - 0.9, TOP), p(a0, r - 0.9, TOP), 0.8, 0.8, 1, 1); }
    /* the hole: earth in its sides up to the grass, and the tree's roots over it, through it and hanging */
    for (const s of [-1, 1]) M.ink(0x3a2e22, SURF.plain, 0.1).at(0, 0, 0, 0).box(ox + s * (O.hx + 0.05), F - 0.15, oz, 0.08, 0.14, O.hz + 0.12, 0, 0.9).box(ox, F - 0.15, oz + s * (O.hz + 0.05), O.hx + 0.12, 0.14, 0.08, 0, 0.9);
    for (let i = 0; i < 17; i++) { const a = i / 17 * Math.PI * 2, q = 1 / Math.max(Math.abs(Math.cos(a)) / (O.hx + 0.04), Math.abs(Math.sin(a)) / (O.hz + 0.04)), x = ox + Math.cos(a) * q, z = oz + Math.sin(a) * q; if (i % 3 === 1) stone(x, F + 0.03, z, R.range(0.12, 0.22), R.range(0.05, 0.1), R.range(0.1, 0.17)); else M.ink(R.pick(MOSS), SURF.thatch, 0.16).at(0, 0, 0, 0).box(x, F - 0.01, z, R.range(0.13, 0.22), R.range(0.05, 0.1), R.range(0.1, 0.18), R.range(0, 6), 0.75); }
    const T = P.thorn, root = (pts, w) => { M.ink(BARK, SURF.wood, 0.14); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; frame(a[0], a[1], a[2], Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) - Math.PI / 2).drum(0, 0, 0, w * (1 - i / pts.length), w * (1 - (i + 1) / pts.length), Math.hypot(dx, dy, dz) + 0.02, 6, false, 0.85); } };
    for (const [u, v, fall, w, sw] of [[0.42, -0.3, 1.5, 0.075, 0.2], [0.2, 0.36, 2.0, 0.065, -0.25], [-0.42, 0.1, 1.1, 0.055, 0.15], [-0.1, -0.42, 0.8, 0.045, -0.1], [0.5, 0.3, 1.2, 0.05, -0.3]]) { const x = ox + u, z = oz + v; root([[T.x, F + 0.2, T.z], [(T.x + x) / 2, F + 0.2, (T.z + z) / 2 + sw * 0.5], [x, F + 0.06, z], [x - 0.1, F - 0.45, z + sw * 0.3], [x - 0.18, F - 0.3 - fall * 0.6, z + sw], [x - 0.1, F - 0.3 - fall, z + sw * 0.6]], w); }
    for (const [u, v, b] of [[-0.75, -0.35, 0.2], [0.35, -0.8, -0.15], [-0.35, 0.85, 0.2]]) { const x = ox + u, z = oz + v; root([[T.x, F + 0.15, T.z], [T.x * 0.55 + x * 0.45 + b, F + 0.2, T.z * 0.55 + z * 0.45 - b], [x + 0.2, F + 0.12, z + b * 0.5], [x - 0.35, F - 0.06, z - b * 0.4]], 0.09); }
    Z.box(ox, oz, O.hx + 0.1, O.hz + 0.1, 0, F - 0.1, F + 0.5);   /* (nobody walks on the air over it) */
    /* its floor, flagged; and under the hole what came down through it */
    M.ink(EARTH, SURF.plain, 0.08).at(C.x, FLOOR - 0.1, C.z, 0).drum(0, 0, 0, r + 0.4, r + 0.4, 0.1, n, true, 1);
    for (let i = 0; i < 26; i++) { const k = i < 1 ? 0 : i < 7 ? 1 : i < 15 ? 2 : 3, m = [1, 6, 8, 11][k], a = (i - [0, 1, 7, 15][k]) / m * Math.PI * 2 + k * 0.4, d = k * 1.18; if (k === 3 && R() < 0.3) continue; stone(C.x + Math.cos(a) * d, FLOOR + 0.01, C.z + Math.sin(a) * d, R.range(0.36, 0.5), 0.025, R.range(0.34, 0.46), -a + R.range(-0.2, 0.2), R.pick(DARKST)); }
    for (let i = 0; i < 9; i++) { const a = R.range(0, 6.28), d = R.range(0, 0.75); stone(ox + 0.5 + Math.cos(a) * d, FLOOR + 0.06, oz + 1.35 + Math.sin(a) * d * 0.7, R.range(0.1, 0.24), R.range(0.05, 0.1), R.range(0.1, 0.18)); }
    for (let i = 0; i < 6; i++) M.ink(R.pick(MOSS), SURF.thatch, 0.14).at(0, 0, 0, 0).box(ox + 0.2 + R.range(-0.5, 0.7), FLOOR + 0.03, oz + 0.9 + R.range(-0.4, 0.8), R.range(0.12, 0.3), 0.02, R.range(0.1, 0.24), R.range(0, 6), 0.9);
    /* a heap of old bones of some beast, by the north wall */
    for (let k = 0; k < 11; k++) M.ink(R.pick([0xcfc6ae, 0xbdb39a, 0xd8d0ba]), SURF.plain, 0.1).at(0, 0, 0, 0).box(C.x + 0.3 + R.range(-0.6, 0.6), FLOOR + 0.04, C.z - r + 0.75 + R.range(-0.3, 0.3), R.range(0.12, 0.28), 0.025, 0.03, R.range(0, 6), 1);
  }
  /* the chest at the chamber's back, its front to the way in */
  const chest = { id: P.id, x: C.x + C.r - 0.75, z: C.z, yaw: Math.PI / 2, reach: P.reach, up: -P.deep };   /* `up`: on the chamber's floor, under the green it would be stood on */

  const inPlan = (x, z) => (x > G0.w - 0.1 && x < G0.e + 0.1 && z > G0.n - 0.1 && z < G0.s + 0.1) || (x >= G0.e && x < G0.to + 0.2 && z > G0.in - 0.1 && z < G0.s + 0.1) || (x >= G0.e && x < lid && Math.abs(z - W.z) < W.hw) || Math.hypot(x - C.x, z - C.z) < C.r + 0.1;
  under({ id: P.id, zone: 'vale', kind: 'chamber', size: 20, box: [G0.w - 1, C.x + C.r + 1, G0.n - 1, C.z + C.r + 1],
    at(x, y, z) { if (y > TOP - 1 || y < FLOOR - 1 || !inPlan(x, z)) return null; return { k: smooth(0, 3.5, Math.hypot(x - lid, z - W.z)) }; } });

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
