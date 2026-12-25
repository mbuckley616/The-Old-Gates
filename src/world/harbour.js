/* global THREE */
// What the hamlet on the bay holds to find, and what stands off it for a leap or a glide (Session 3385; backlog 1.14,
// "Owed, places: a mast, a deck or a rock off the shore for a leap or a glide. Owed, systems: what the hamlet holds to
// find"). Five things, each with a chest of its own:
//   the skerry     a stack of sea-worn rock on the shoal 70 m off the jetty's head, 14 m over the water: a shelf that
//                  slopes into the sea to swim onto, seven stacks round it each a jump and a pull over the last (the
//                  tors' climb), and a chest on its top. A great jump or a glide lands on it; nothing else but the swim
//   the mast-top   a lookout's tub at the head of the mast of the larger boat tied at the jetty, 6.5 m up: a leap or a
//                  glide lands in it, and nothing climbs to it
//   the net shed   a chest under its thatch
//   the jetty      a chest on a staging slung between the piles under the boards, awash: found and opened swimming
//   a roof         a chest on a thatcher's staging at the ridge of the cottage nearest the shore; its thatch can be
//                  stood on, and two crates behind it are the way up for one with no powers
// Where each stands and how tall are first guesses; what each chest holds is the rule's (`reach`, game/loot.js). Nothing here is named in the game, nobody
// speaks of it, and the vale's land is as it was: everything stands on it, or on the sea's bed.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { HAMLET, HOUSES, jettyAt } from './layout.js';
import { HULL, line } from './hamlet.js';
import { rng } from '../core/util.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
const WOOD = 0x6a4c32, WOODD = 0x3e2c1e, ROPE = 0x8a7a58;

/* The skerry: its middle, the bearing its shelf faces (toward the jetty's head: a bearing θ looks along (cos θ, sin θ)
   in x and z), and the climb: `steps` stacks `ring` metres out from the middle, each `turn` further round and `rise`
   higher than the last, the first over the shelf's flat (`shelf` over the water) and the last a pull under the core's
   top. It stands on the shoal there, 2.6 m of water, and 28 m and more from where either boat sails (BOATS) */
export const SKERRY = { id: 'skerry', x: 411, z: 336, face: 2.92, ring: 4.7, steps: 7, turn: 0.8, rise: 1.7, shelf: 0.6, core: 3.1, hx: 1.75, hz: 1.5,
  reach: 2 };
export const skerryTop = (S = SKERRY) => S.shelf + (S.steps + 1) * S.rise;
/* the larger boat at the jetty, as world/hamlet.js lays it, and where its mast stands */
export function mastAt() {
  const J = HAMLET.jetty, m = HAMLET.moored[1], [x, z] = jettyAt(m.x, m.z), yaw = J.yaw + m.yaw, L = m.len / 2, mz = -L * (1 - HULL.mast * 0.95);
  return { x, z, yaw, len: m.len, mz, mh: m.len * 0.82, wx: x + mz * Math.sin(yaw), wz: z + mz * Math.cos(yaw), nest: m.len * 0.78 };
}
/* the cottage whose roof is stood on */
export const ROOFED = 'hamlet-2';

const GREYS = [0x7d776b, 0x86806f, 0x746f64, 0x8c8574, 0x6c675d], WET = [0x3c4038, 0x44483c, 0x363b34], WEED = [0x2c3d26, 0x35472b, 0x283722], MOSS = [0x66723f, 0x727e48, 0x8a8a5c, 0x9a9468], CAPS = [0xb0a995, 0xa8a18e, 0xb7b09a];
/* a boulder: a twice-cut icosahedron stretched and broken, as the vale's are and the wreck's ledge (world/wreck.js),
   dark to a hand over the water. In the world's frame */
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position.array, v = []; for (let i = 0; i < a.length; i += 3) v.push([a[i], a[i + 1], a[i + 2]]); g.dispose(); return v; })();
function rock(M, R, cx, cy0, cz, hx, hy, hz, col) {
  const p = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)], yaw = R.range(0, 6.28), c = Math.cos(yaw), s = Math.sin(yaw);
  const P = ([x, y, z]) => {
    const k = 1 + 0.16 * Math.sin(x * 3.1 + p[0]) * Math.sin(y * 2.7 + p[1]) + 0.12 * Math.sin(z * 3.7 + p[2] + x * 1.3) + 0.06 * Math.sin((x + y + z) * 6.1 + p[0]);
    const lx = x * hx * k, lz = z * hz * k; return [cx + lx * c + lz * s, cy0 + y * hy * k, cz - lx * s + lz * c];
  };
  const wet = (q) => 0.5 + 0.5 * Math.min(1, Math.max(0, (q[1] - 0.05) / 0.4));
  M.at(0, 0, 0).ink(col, SURF.plaster, 0.14);
  for (let i = 0; i < ICO.length; i += 3) { const a = P(ICO[i]), b = P(ICO[i + 1]), d = P(ICO[i + 2]); M.tri(a, b, d, wet(a), wet(b), wet(d)); }
}
/* A pillar of rock, drawn to the box that is solid (Session 3427; his note of 23 Dec 2026 on this rock: "the central
   mesh is not a firm exterior, and it obscures the climbing path. You can phase through the rock"). In the frame the
   mesher is set to, which is the box's own: from `bed` up to a flat top at `top`, `hx` by `hz` about its middle, and
   nowhere more than a hand outside that box or inside it, at any height: what is drawn is what stops a body, and no
   pillar stands in over its neighbour's top. (Until this each was a crag a third wider than its box and wider again
   toward its foot, leaning: a body went a metre into the rock before anything stopped it, and the middle one's skin
   lay over the inner half of every step of the climb.) Its outline is twelve corners, none square to the next: two
   on each side of the box, a little proud of it, and one cut across each corner; the same outline is drawn again
   every metre or two on the way down, each corner in or out by a few fingers, so each band is facets of its own.
   Its top and the band under its rim are pale, worn and dry: from the water each top is a bright edge, and the tops
   are the way up. What the tide covers is dark, with weed at the water's line. `waist`: under that height it stands
   `k` times as wide, a shoulder (the box for it is the caller's, as the floor and the box of the rest are) */
function pillar(M, R, hx, hz, bed, top, o = {}) {
  const cut = [0, 1, 2, 3].map(() => [R.range(0.06, 0.2), R.range(0.06, 0.2)]), at = [0, 1, 2, 3].map(() => [R.range(0.38, 0.6), R.range(0.38, 0.6)]), out = [0, 1, 2, 3, 4, 5, 6, 7].map(() => R.range(0.02, 0.12)), n = 12;
  /* (`v`: how far each corner of a ring stands over or under its height, so that no course runs level round the rock) */
  const ring = (y, k, j, v = 0) => { const J = () => R.range(-j, j), X = hx * k, Z = hz * k, pts = [
    [X + out[0] + J(), y, -at[0][0] * Z], [X + out[1] + J(), y, at[0][1] * Z], [X - cut[0][0] + J(), y, Z - cut[0][1] + J()],
    [at[1][0] * X, y, Z + out[2] + J()], [-at[1][1] * X, y, Z + out[3] + J()], [-X + cut[1][0] + J(), y, Z - cut[1][1] + J()],
    [-X - out[4] + J(), y, at[2][0] * Z], [-X - out[5] + J(), y, -at[2][1] * Z], [-X + cut[2][0] + J(), y, -Z + cut[2][1] + J()],
    [-at[3][0] * X, y, -Z - out[6] + J()], [at[3][1] * X, y, -Z - out[7] + J()], [X - cut[3][0] + J(), y, -Z + cut[3][1] + J()]];
    if (v) for (const q of pts) q[1] += R.range(-v, v); return { y, pts }; };
  const W = o.waist, kAt = (y) => (W && y < W.y - 0.01 ? W.k : 1), rings = [ring(top, 0.985, 0.015)];
  let y = top - R.range(0.3, 0.42); rings.push(ring(y, 1, 0.03, 0.1));
  while (y > bed + 0.01) {
    let ny = y - (y > 0.5 ? R.range(1.0, 2.0) : R.range(1.6, 3)); if (y > 0.55 && ny < 0.55) ny = 0.45; if (W && y > W.y + 0.01 && ny < W.y + 0.5) ny = W.y; if (ny < bed + 0.9) ny = bed;
    const free = ny > 0.5 && ny > bed + 0.01 && !(W && Math.abs(ny - W.y) < 0.01);   /* the tide's line, the bed and a shoulder are level */
    rings.push(ring(ny, kAt(y - 0.02) * (free ? R.range(0.985, 1.03) : 1), 0.07, free ? 0.38 : 0)); if (W && Math.abs(ny - W.y) < 0.01) rings.push(ring(ny - 0.04, W.k, 0.05));
    y = ny;
  }
  const cap = o.cap || R.pick(CAPS), base = R.pick(GREYS);
  M.ink(cap, SURF.plaster, 0.16); for (let i = 0; i < n; i++) M.tri([0, top, 0], rings[0].pts[(i + 1) % n], rings[0].pts[i]);
  for (let k = 0; k + 1 < rings.length; k++) {
    const U = rings[k].pts, D = rings[k + 1].pts, under = rings[k].y <= 0.5, col = k === 0 ? cap : under ? R.pick(WET) : base, sh = (q) => (under ? 0.8 : k === 0 ? 1.12 : 0.7 + 0.3 * Math.min(1, Math.max(0, (q[1] - 0.45) / 1.2)));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; M.ink(k > 0 && !under && R.range(0, 1) < 0.22 ? R.pick(GREYS) : col, SURF.plaster, 0.16);
      if (R.range(0, 1) < 0.5) { M.tri(D[j], D[i], U[i], sh(D[j]), sh(D[i]), sh(U[i])); M.tri(D[j], U[i], U[j], sh(D[j]), sh(U[i]), sh(U[j])); }
      else { M.tri(D[j], D[i], U[j], sh(D[j]), sh(D[i]), sh(U[j])); M.tri(D[i], U[i], U[j], sh(D[i]), sh(U[i]), sh(U[j])); }
    }
    /* weed, hung from the tide's line */
    if (Math.abs(rings[k].y - 0.45) < 0.01) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = U[i], b = U[j], f = R.range(0.2, 0.8);
      M.ink(R.pick(WEED), SURF.plaster, 0.2).tri([(a[0] * (1 - f) + b[0] * f) * 1.02, R.range(-0.5, -0.1), (a[2] * (1 - f) + b[2] * f) * 1.02], a, b, 0.8, 1, 1);
    }
  }
}
/* A rock awash, in the world's frame: a boulder broad in the water whose crown is worn flat `t` over it, drawn from
   under the water up. It is solid as wide as it is drawn at the water (a circle, to its crown) and its crown is a
   floor, so one who leaps or glides onto it stands there; to a swimmer it is a wall. (Until Session 3427 these were
   drawn with their crowns a metre under the water and were solid to well over it: walls of nothing in the sea round
   the rock.) */
function lump(M, R, x, z, s, t) {
  const hx = s * R.range(1.3, 1.5), hz = s * R.range(1.1, 1.3), hy = Math.max(1.1, s * 0.95), cy = t - hy * 0.72, yaw = R.range(0, 6.28), c = Math.cos(yaw), sn = Math.sin(yaw), p = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)];
  const P = ([ux, uy, uz]) => { const k = 1 + 0.1 * Math.sin(ux * 3.1 + p[0]) * Math.sin(uy * 2.7 + p[1]) + 0.08 * Math.sin(uz * 3.7 + p[2] + ux * 1.3), w = Math.hypot(ux, uz), g = w > 1e-6 ? Math.sqrt(w) / w : 1 /* its sides stand: a barrel, not a ball */, lx = ux * g * hx * k, lz = uz * g * hz * k; return [x + lx * c + lz * sn, Math.min(t, cy + uy * hy * (uy > 0 ? 1.25 : 1) * k), z - lx * sn + lz * c]; };
  const col = R.pick(GREYS), cap = R.pick(CAPS), wet = (q) => 0.55 + 0.45 * Math.min(1, Math.max(0, (q[1] - 0.05) / 0.4));
  M.at(0, 0, 0);
  for (let i = 0; i < ICO.length; i += 3) { const a = P(ICO[i]), b = P(ICO[i + 1]), d = P(ICO[i + 2]), flat = Math.min(a[1], b[1], d[1]) > t - 0.02; M.ink(flat ? cap : col, SURF.plaster, 0.14).tri(a, b, d, wet(a), wet(b), wet(d)); }
  /* as wide as it is at a swimmer's chest, and its flat as wide as the crown is cut */
  const u = Math.min(0.9, Math.max(0, (-0.3 - cy) / hy)), r = Math.sqrt(hx * hz) * Math.sqrt(Math.sqrt(1 - u * u)) * 0.9, v = 0.72 / 1.25, f = Math.sqrt(Math.sqrt(1 - v * v)) * 0.66;
  Z.circle(x, z, r, cy - hy - 1, t); Z.floor(x, z, hx * f, hz * f, yaw, t);
}
/* lichen and moss lying on a top: a patch with no square corner */
function patch(M, R, x, y, z, r) {
  const n = 6, a0 = R.range(0, 6.28), P = (i) => { const a = a0 + i / n * Math.PI * 2, k = r * R.range(0.55, 1.1); return [x + Math.cos(a) * k, y, z + Math.sin(a) * k * 0.8]; }, pts = []; for (let i = 0; i < n; i++) pts.push(P(i));
  M.ink(R.pick(MOSS), SURF.plaster, 0.2); for (let i = 0; i < n; i++) M.tri([x, y, z], pts[(i + 1) % n], pts[i]);
}
/* a tuft of sea grass: blades that stand from their foot and stir at the tip */
function tuft(M, R, x, y, z, n = 12, h = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = R.range(0, 6.28), r = R.range(0, 0.28), bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, hh = h * R.range(0.6, 1.2), lx = Math.cos(a) * hh * 0.35, lz = Math.sin(a) * hh * 0.35, w = 0.035;
    M.ink(R.pick([0x6f8a45, 0x7d9650, 0x8fa060, 0x5f7a3c]), SURF.cloth, 0.1).cloth([bx - Math.sin(a) * w, y, bz + Math.cos(a) * w], [bx + Math.sin(a) * w, y, bz - Math.cos(a) * w], [bx + lx + Math.sin(a) * 0.008, y + hh, bz + lz], [bx + lx - Math.sin(a) * 0.008, y + hh, bz + lz], 0.25);
  }
}

function skerry(M, R, chests) {
  const S = SKERRY, yawOf = (th) => Math.PI / 2 - th, out = (th, r) => [S.x + Math.cos(th) * r, S.z + Math.sin(th) * r];
  /* a stack about (x, z), turned so that its own z looks out from the middle: a pillar from the sea's bed to `top`. Its
     top is a floor and what is under it is solid, a turned box, and the pillar is drawn to that box (Session 3427) */
  const stack = (x, z, yaw, hx, hz, top, last) => {
    let bed = 1e9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) bed = Math.min(bed, H(x + a * hx, z + b * hz)); bed -= 0.6;
    M.at(x, 0, z, yaw);
    pillar(M, R, hx, hz, bed, top, last ? { waist: { y: top - 3, k: (hx + 0.35) / hx } } : {});
    /* lichen and moss on the top, kept off the edges you pull over */
    for (let i = 0; i < 2 + (last ? 6 : 0); i++) patch(M, R, R.range(-hx, hx) * 0.55, top + 0.012, R.range(-hz, hz) * 0.55, R.range(0.22, 0.5));
    Z.floor(x, z, hx, hz, yaw, top); Z.box(x, z, hx, hz, yaw, bed - 1, top);
    if (last) Z.box(x, z, hx + 0.35, hz + 0.35, yaw, bed - 1, top - 3);
  };
  for (let i = 0; i < S.steps; i++) { const th = S.face + (i + 1) * S.turn, [x, z] = out(th, S.ring); stack(x, z, yawOf(th), S.hx, S.hz, S.shelf + (i + 1) * S.rise, false); }
  const top = skerryTop(); stack(S.x, S.z, yawOf(S.face), S.core, S.core, top, true);
  /* on the top, at the corner away from the last pull and from the chest: a fin of rock standing a man's height over
     it, a boulder against its foot, and sea grass in their lee. The fin is solid */
  {
    const th = S.face + Math.PI * 0.75, [fx, fz] = out(th, S.core * 1.02), [bx, bz] = out(th + 0.5, S.core * 0.78), [gx, gz] = out(th - 0.45, S.core * 0.6);
    rock(M, R, fx, top + 0.5, fz, 0.8, 1.05, 0.68, R.pick(GREYS));   /* (it was drawn half sunk in the top and solid a metre over its own head) */
    rock(M, R, bx, top - 0.25, bz, 0.55, 0.45, 0.45, R.pick(GREYS));
    M.at(0, 0, 0); tuft(M, R, gx, top, gz, 16, 0.55); tuft(M, R, gx + 0.5, top, gz - 0.35, 9, 0.4); { const [tx, tz] = out(th + 1.3, S.core * 0.7); tuft(M, R, tx, top, tz, 8, 0.4); }
    Z.circle(fx, fz, 0.66, top - 1.5, top + 1.5);
  }
  /* the shelf: a slab that lies flat `shelf` over the water against the rock and slopes from there into the sea, in its
     own frame (z out from the middle). Its top is a floor, so a swimmer comes onto it where it is under them and walks
     up; under its flat, and under each strip of its slope down to where the floor takes a swimmer, it is solid. Drawn
     as one broken slab: rows across it, each a little wider or narrower than the last, its sides falling to the bed */
  {
    const hx = 1.9, hz = 2.9, zs = 0.6, mid = 5.9, drop = 2.4, [x, z] = out(S.face, mid), yaw = yawOf(S.face), fy = (lx, lz) => S.shelf - Math.max(0, lz - zs) / (hz - zs) * drop;
    let bed = 1e9; for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1], [0, 0]]) { const [bx, bz] = out(S.face + a * 0.25, mid + b * hz); bed = Math.min(bed, H(bx, bz)); } bed -= 0.6;
    M.at(x, 0, z, yaw);
    const rows = [-hz, -1.5, -0.3, zs, zs + 0.8, zs + 1.6, hz + 0.25].map((lz) => { const y = fy(0, Math.min(lz, hz)), l = -hx - R.range(0.05, 0.4), r = hx + R.range(0.05, 0.4), m = R.range(-0.5, 0.5);
      return { T: [[l, y, lz + R.range(-0.15, 0.15)], [m, y, lz], [r, y, lz + R.range(-0.15, 0.15)]], B: [[l - R.range(0.3, 0.8), bed, lz], [r + R.range(0.3, 0.8), bed, lz]], y }; });
    for (let k = 0; k + 1 < rows.length; k++) {
      const a = rows[k], b = rows[k + 1], wet = b.y < S.shelf - 0.01, sh = (q) => (q[1] < 0.3 ? 0.78 : 1);
      for (const i of [0, 1]) { M.ink(wet ? R.pick(WET) : R.pick(CAPS), SURF.plaster, 0.16);   /* its flat is pale and dry, as the tops are: where you come out of the water */ M.tri(a.T[i], b.T[i], b.T[i + 1], sh(a.T[i]), sh(b.T[i]), sh(b.T[i + 1])); M.tri(a.T[i], b.T[i + 1], a.T[i + 1], sh(a.T[i]), sh(b.T[i + 1]), sh(a.T[i + 1])); }
      M.ink(a.y < 0.5 ? R.pick(WET) : R.pick(GREYS), SURF.plaster, 0.16); M.tri(a.B[0], b.B[0], b.T[0], 0.75, 0.75, sh(b.T[0])); M.tri(a.B[0], b.T[0], a.T[0], 0.75, sh(b.T[0]), sh(a.T[0]));
      M.ink(a.y < 0.5 ? R.pick(WET) : R.pick(GREYS), SURF.plaster, 0.16); M.tri(b.B[1], a.B[1], a.T[2], 0.75, 0.75, sh(a.T[2])); M.tri(b.B[1], a.T[2], b.T[2], 0.75, sh(a.T[2]), sh(b.T[2]));
      /* weed on the slope, and hung down its sides where the water stands */
      if (wet && a.y > -0.9) for (let i = 0; i < 3; i++) { const f = R.range(0.1, 0.9), g = R.range(0.1, 0.9), q = [a.T[0][0] * (1 - f) + a.T[2][0] * f, 0, a.T[0][2] * (1 - g) + b.T[0][2] * g]; q[1] = fy(0, q[2]) + 0.025; patch(M, R, q[0], q[1], q[2], R.range(0.15, 0.3)); }
    }
    { const e = rows[rows.length - 1]; M.ink(WET[0], SURF.plaster, 0.16).tri(e.B[0], e.B[1], e.T[2], 0.7, 0.7, 0.8).tri(e.B[0], e.T[2], e.T[0], 0.7, 0.8, 0.8); }
    Z.floor(x, z, hx, hz, yaw, fy);
    const strip = (z0, z1, y1) => { const [bx, bz] = out(S.face, mid + (z0 + z1) / 2); Z.box(bx, bz, hx, (z1 - z0) / 2, yaw, bed - 1, y1); };
    /* (a strip's top is kept a hand under where one walking the slope has their feet as their body reaches it, or it
       would be a wall to them: the first try stopped the swimmer at the slope's foot) */
    strip(-hz, zs - 0.45, S.shelf); for (let z0 = zs - 0.45; z0 < zs + 1.2; z0 += 0.15) strip(z0, z0 + 0.15, fy(0, z0 + 0.15) - 0.2);
  }
  /* rocks awash about it, away from the side the swim comes in on, and lesser ones fallen against its foot between the
     stacks: each drawn with its crown out of the water, solid as drawn, its crown stood on (`lump`) */
  for (const [da, r, s, t] of [[1.5, 10.5, 1.5, 0.9], [2.3, 12.5, 1.0, 0.4], [3.4, 9.5, 1.2, 0.6], [4.6, 11.5, 1.7, 1.1], [5.3, 13, 0.8, 0.3],
    [1.15, 7.6, 0.8, 0.7], [1.95, 7.4, 0.65, 0.35], [2.75, 7.7, 0.9, 0.9], [3.6, 7.4, 0.7, 0.5], [4.4, 7.8, 0.95, 0.8], [5.15, 7.4, 0.65, 0.4]]) { const [x, z] = out(S.face + da, r); lump(M, R, x, z, s, t); }
  M.at(0, 0, 0);
  /* the chest in the middle of the top, its front to the side the climb comes up on */
  const [cx, cz] = out(S.face + S.steps * S.turn + Math.PI, 0.5);
  chests.push({ id: S.id, x: cx, z: cz, yaw: Math.atan2(-Math.cos(S.face + S.steps * S.turn), -Math.sin(S.face + S.steps * S.turn)), reach: S.reach });   /* (a front is at -z: it had its back to the climb until Session 3583) */
}

/* the lookout's tub at the mast's head: a round floor of boards with a low rim of staves, the mast up through its
   middle to a pole and a pennant, and a box in it */
function nest(M, R, chests) {
  const B = mastAt(), y = B.nest, r = 0.9, mz = B.mz;
  M.at(B.x, 0, B.z, B.yaw);
  M.ink(WOODD, SURF.wood, 0.08).drum(0, y - 0.3, mz, 0.2, r, 0.22, 10, false).drum(0, y - 0.08, mz, r, r, 0.08, 10, true);
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; M.ink(R.pick([WOOD, 0x5e4430, 0x745438]), SURF.wood, 0.1).box(Math.cos(a) * r, y + 0.2, mz + Math.sin(a) * r, 0.03, 0.22, 0.27, -a, 0.9); }
  M.ink(0x2c2c30, 0, 0.05).drum(0, y + 0.3, mz, r + 0.035, r + 0.035, 0.05, 10, false);
  M.ink(0x5a4632, SURF.wood, 0.06).drum(0, HULL.floor + B.mh - 0.05, mz, 0.05, 0.03, 1.5, 6, true);
  const py = HULL.floor + B.mh + 1.4;
  M.ink(0x8a2f24, SURF.cloth, 0.06).cloth([0, py, mz], [0, py - 0.34, mz], [0.05, py - 0.22, mz + 1.0], [0.05, py - 0.12, mz + 1.0], 0.7);
  M.ink(ROPE, 0, 0.05); for (const a of [0.8, 2.4, 3.9, 5.5]) line(M, [Math.cos(a) * r * 0.95, y - 0.1, mz + Math.sin(a) * r * 0.95], [0, y - 1.3, mz], 0.012);
  Z.floor(B.wx, B.wz, r, r, B.yaw, y);
  const lz = mz + 0.45;
  chests.push({ id: 'mast', small: true, x: B.x + lz * Math.sin(B.yaw), z: B.z + lz * Math.cos(B.yaw), yaw: B.yaw + Math.PI, reach: 3 });
}

/* under the jetty, between two pairs of its piles where the water is over a head: two timbers slung under the boards
   and a few planks across them, a hand under the water, with a chest on them. It is opened from the water (a chest is
   offered to one whose feet are within 1.6 m of its foot: a swimmer's are, and the boards' are not) */
function under(M, R, chests) {
  const J = HAMLET.jetty, lz = -30, y = -0.4, [x, z] = jettyAt(0, lz);
  M.at(x, 0, z, J.yaw).ink(WOODD, SURF.wood, 0.08);
  for (const s of [-1, 1]) M.box(s * 0.55, y, 0, 0.07, 0.07, 1.62);
  for (let i = -2; i <= 2; i++) M.ink(R.pick([0x4a3a2a, 0x433426, 0x54422e]), SURF.wood, 0.1).box(0, y + 0.09, i * 0.2, 0.7, 0.022, 0.09, R.range(-0.03, 0.03));
  M.ink(ROPE, 0, 0.05); for (const s of [-1, 1]) for (const e of [-1, 1]) line(M, [s * 0.55, y, e * 1.5], [s * (J.hw - 0.15), J.top - 0.25, e * 1.5], 0.014);
  chests.push({ id: 'jetty', x, z, yaw: 0, up: y + 0.11 - J.top, reach: 1 });
}

/* in the net shed, in the corner by its shoreward posts */
function shed(chests) {
  const s = HAMLET.shed, lx = -1.5, lz = -0.9;
  chests.push({ id: 'netshed', x: s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw), z: s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw), yaw: s.yaw, reach: 0 });
}

/* A roof to stand on. A shut cottage is one solid from the ground up for ever (world/build.js, `house`), so a body
   over it was put out by its nearest wall. This one's solid is stopped under its eaves; its thatch is a floor that rises
   to the ridge as the thatch does; its chimney is solid over that; and what is under the thatch, between the walls'
   top and the ridge, is solid too, so nobody comes in at a gable. At the ridge by the chimney a thatcher's staging of
   boards holds the chest, and behind the house, just clear of the eaves, two crates are stood on: from the taller, a jump
   and a pull take the eaves (the roof's own rise, a metre in a metre, is within what a pull will stand you on) */
function roof(M, R, chests) {
  const h = HOUSES.find((q) => q.id === ROOFED), gy = H(h.x, h.z), w = h.w / 2, d = h.d / 2, top = 0.42 + 2.5, rise = d * 1.1, c = Math.cos(h.yaw), s = Math.sin(h.yaw);
  const W = (lx, lz) => [h.x + lx * c + lz * s, h.z - lx * s + lz * c], eave = gy + top - 0.12, up = rise + 0.45, hz = d + 0.62, hx = w + 0.5;
  const a = Z.grid.get(Math.floor(h.x / 8) + ',' + Math.floor(h.z / 8)) || [];
  for (const it of a) if (it.t === 1 && it.x === h.x && it.z === h.z && it.y1 > 1e8) it.y1 = eave - 0.4;
  Z.floor(h.x, h.z, hx, hz, h.yaw, (lx, lz) => eave + up * (1 - Math.min(1, Math.abs(lz) / hz)));
  Z.box(h.x, h.z, w + 0.15, d * 0.45, h.yaw, eave - 0.4, eave + up * 0.5);
  const cx = w - 0.55, cz = d * 0.15, ridge = eave + up;
  { const [x, z] = W(cx, cz); Z.box(x, z, 0.42, 0.42, h.yaw, eave, gy + top + rise + 1.1); }
  /* the staging: two bearers across the ridge and boards along it */
  const sx = cx - 1.5, sy = ridge + 0.14;
  M.at(h.x, 0, h.z, h.yaw).ink(WOODD, SURF.wood, 0.08);
  for (const e of [-0.6, 0.6]) M.box(sx + e, sy - 0.07, 0, 0.05, 0.05, 0.75);
  for (let i = -2; i <= 2; i++) M.ink(R.pick([0x7a6248, 0x6e5840, 0x846a4e]), SURF.wood, 0.1).box(sx, sy - 0.01, i * 0.26, 0.8, 0.02, 0.12, R.range(-0.02, 0.02));
  { const [x, z] = W(sx, 0); Z.floor(x, z, 0.8, 0.66, h.yaw, sy + 0.01); chests.push({ id: 'roof', x, z, yaw: h.yaw + Math.PI, reach: 1 }); }
  /* the crates behind it */
  /* (the eaves are 2.8 m over the ground here: from one crate 1.2 m tall the pull was to be had only at the very top
     of a jump, so the taller is two, one on the other, 1.6 m, and the lesser beside it is the step up to that) */
  const crate = (lx, lz, k, tall, tw) => { const [x, z] = W(lx, lz), y = H(x, z) - 0.05, n = tall > 1.2 ? 2 : 1;
    for (let i = 0; i < n; i++) { const b = i * tall * 0.56, t = n === 2 ? (i ? tall : tall * 0.56) : tall, q = i ? k * 0.93 : k, a = i ? 0.14 : 0;
      M.at(x, y, z, h.yaw + tw + a).ink(i ? 0x735232 : 0x6a4a2e, SURF.wood).box(0, (b + t) / 2, 0, q, (t - b) / 2, q); M.ink(WOODD, SURF.wood).box(0, t, 0, q * 1.03, 0.03, q * 1.03);
      for (const e of [-1, 1]) M.box(e * q * 0.6, (b + t) / 2, -q - 0.012, 0.05, (t - b) / 2, 0.012).box(e * q * 0.6, (b + t) / 2, q + 0.012, 0.05, (t - b) / 2, 0.012).box(-q - 0.012, (b + t) / 2, e * q * 0.6, 0.012, (t - b) / 2, 0.05).box(q + 0.012, (b + t) / 2, e * q * 0.6, 0.012, (t - b) / 2, 0.05); }
    Z.box(x, z, k, k, h.yaw + tw, y - 0.5, y + tall); Z.floor(x, z, k, k, h.yaw + tw, y + tall + 0.03); };
  crate(-1.0, d + 1.37, 0.7, 1.6, 0.04); crate(0.25, d + 1.1, 0.42, 0.8, -0.15);   /* wholly clear of the eaves, so a jump off one never meets them; and nearer the wall than a body is wide */
}

/* everything above, as one mesh; what it returns are its chests, for the vale's own list (world/build.js) */
export function buildHarbour(g) {
  const M = new Mesher(3385), R = rng('harbour'), chests = [];
  skerry(M, R, chests); nest(M, R, chests); under(M, R, chests); shed(chests); roof(M, R, chests);
  g.add(M.mesh('harbour'));
  return chests;
}
