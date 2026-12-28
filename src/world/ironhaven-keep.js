/* global THREE */
/* Ironhaven, piece 4: the crag and the Keep (a shell), the Long Stair and the beacon (docs/regions/ironhaven.md, "in what order"; Session 3542).
   Everything of the piece lives here:
   - `build(g, zone)` is called once, the first time the region is loaded, in the order of `order`; what it returns
     is kept in `G.builtOf.ironhaven.keep`.
   - `jumps(kit)` returns this piece's jump-ins, as rows of `JUMPS` (`game/jumps.js`).
   `PLAN` is an import from `./ironhaven.js`, which imports nothing of this.

   What stands here, south to north (north is -z; heights are metres over the sea):
   - THE LONG STAIR, dark stone against the rock, from the square's north side (243) to the gate (296): one broad
     flight to a first landing (250.5), then two arms that part east and west along the face to a tower each (273) and
     turn back to meet over the middle (296) on a belvedere, and a forecourt from there to the gate. A flight is a slope
     to walk, with a block drawn for each tread (as the Old Gate's are). The rock is not reshaped: the stair stands
     before it on its own masonry, and the top of it is level with the crag's top so that no rock comes up through it.
   - THE CURTAIN WALL round the crag's level top, 7 m tall with a walk on it, a gatehouse of two towers at the stair's
     head, six towers on its round, a gate east (for the ramp from the Garrison) and a postern west (for the High
     Bridge from the Close): both are openings left clear for the piece that builds those.
   - LORD CALDRIC'S KEEP, a shell: the old dark block with a square tower at each corner and a slate roof, and on its
     south face the Crown's new front in pale stone under red tile, with the door (shut) and its windows.
   - THE BEACON TOWER behind the keep, 44 m, its top (340) the highest floor of the city: a stair wound round it, a
     ring to stand on, and an iron basket whose fire burns from dusk to dawn (`fire`, below) and is dark by day.
   Two finishes: three meshes near (the stair; the keep and its wall; the beacon) and one far (`NEAR`), and the fire.
   Solid is what is drawn: every wall, tower, roof and parapet is a solid or a floor of the zone. */
import { G } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { U } from '../render/shared.js';
import { PLAN } from './ironhaven.js';

const C = PLAN.crag, TOP = C.top, SQ = PLAN.square.y, RAD = Math.PI / 180;
/* the stair: where each part lies (z runs north as it falls) and the height of each landing */
export const STAIR = { foot: -378, a: -389, b: -396, c: -404, gate: -417.5, half: 8, mid: 12, out: 44, end: 53, y1: 250.5, y2: 273, base: SQ - 4 };
/* the curtain: an oval about the crag's middle, 24 sides; the walk's height; where its two side openings are (the side's number) */
export const YARD = { a: 57, b: 38, n: 24, thick: 2.6, tall: 7, walk: TOP + 7, east: 6, west: 16, gap: [5, 4] };
/* the keep's block, its front, its corner towers, its roofs */
export const BLOCK = { x: 23, z0: -464, z1: -440, eave: TOP + 21, rise: 4, front: { x: 9, z: -435.5, eave: TOP + 24.5, rise: 3.5 }, wing: { x: 37, z0: -462, z1: -444, eave: TOP + 13, rise: 5 }, tower: { half: 4.5, top: TOP + 24, at: [[19.5, -460.5], [-19.5, -460.5], [19.5, -443.5], [-19.5, -443.5]] } };
/* the beacon: the plan's place and height; its stair's sweep */
export const BEACON = { x: PLAN.tall.beacon[0], z: PLAN.tall.beacon[1], r: PLAN.tall.beacon[3], top: C.beaconTop, ring: 6.1, crown: { r: 8.2, y0: 4.3, y1: 5.9, y2: 7.0, y3: 10 }, stair: { r0: PLAN.tall.beacon[3], r1: 7.7, n: 28, step: 22.5 * RAD } };
export const NEAR = 520;   /* metres from the crag's middle within which the near finish is drawn: from the Lake Gate, yes; from the causeway's middle and the Brow, no */

const DARK = 0x5d5f66, DARK2 = 0x4d4f57, DEEP = 0x34363c, PALE = 0xd9d0ba, PALE2 = 0xc6bca4, CAP = 0x9a968c, TILE = 0x9c4a33, SLATE = 0x3e434c, IRON = 0x25272c, OAK = 0x3b2a1c, GLASS = 0x1c2430, CRIMSON = 0x8c1d19, GILT = 0xb38d30;

/* ---------------- shapes ---------------- */
const bx = (M, x0, x1, y0, y1, z0, z1, foot = 1, skip = 0) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, (y1 - y0) / 2, Math.abs(z1 - z0) / 2, 0, foot, skip);
/* eight corners in the order Mesher.box keeps them */
function hex(M, v, skip = 0) {
  M.quad(v[1], v[0], v[3], v[2], 0.8, 0.8, 1, 1); M.quad(v[4], v[5], v[6], v[7], 0.8, 0.8, 1, 1); M.quad(v[0], v[4], v[7], v[3], 0.8, 0.8, 1, 1); M.quad(v[5], v[1], v[2], v[6], 0.8, 0.8, 1, 1);
  if (!(skip & 1)) M.quad(v[3], v[7], v[6], v[2]); if (!(skip & 2)) M.quad(v[0], v[1], v[5], v[4]);
}
/* a block whose foot and top run from one height at x0 (or z0) to another at x1 (z1); x0 < x1 and z0 < z1 */
const wedgeX = (M, x0, x1, z0, z1, lo0, lo1, hi0, hi1, skip = 2) => hex(M, [[x0, lo0, z0], [x1, lo1, z0], [x1, hi1, z0], [x0, hi0, z0], [x0, lo0, z1], [x1, lo1, z1], [x1, hi1, z1], [x0, hi0, z1]], skip);
const wedgeZ = (M, x0, x1, z0, z1, lo0, lo1, hi0, hi1, skip = 2) => hex(M, [[x0, lo0, z0], [x1, lo0, z0], [x1, hi0, z0], [x0, hi0, z0], [x0, lo1, z1], [x1, lo1, z1], [x1, hi1, z1], [x0, hi1, z1]], skip);
/* a framed opening standing `depth` proud of a wall, drawn about the mesher's own origin and facing its +z: `back`
   inks the panel behind it (a door, a window, a blind niche); none for a way through */
function arch(M, o) {
  const { W, top, w, hs, rise, depth, n = 8, back, pointed, bare } = o, hw = w / 2, HW = W / 2, d = depth;
  const yAt = (x) => hs + rise * (pointed ? 1 - Math.pow(Math.abs(x) / hw, 1.7) : Math.sqrt(Math.max(0, 1 - (x / hw) ** 2)));
  M.quad([-HW, 0, d], [-hw, 0, d], [-hw, top, d], [-HW, top, d], 0.85, 0.85, 1, 1); M.quad([hw, 0, d], [HW, 0, d], [HW, top, d], [hw, top, d], 0.85, 0.85, 1, 1);
  if (!bare) { M.quad([-HW, 0, 0], [-HW, 0, d], [-HW, top, d], [-HW, top, 0]); M.quad([HW, 0, d], [HW, 0, 0], [HW, top, 0], [HW, top, d]); M.quad([-HW, top, d], [HW, top, d], [HW, top, 0], [-HW, top, 0]); }
  if (!bare) { M.quad([-hw, 0, d], [-hw, 0, 0], [-hw, hs, 0], [-hw, hs, d], 0.6, 0.6, 0.7, 0.7); M.quad([hw, 0, 0], [hw, 0, d], [hw, hs, d], [hw, hs, 0], 0.6, 0.6, 0.7, 0.7); }
  const xs = []; for (let i = 0; i <= n; i++) xs.push(-hw + w * i / n);
  for (let i = 0; i < n; i++) {
    const x0 = xs[i], x1 = xs[i + 1], y0 = yAt(x0), y1 = yAt(x1);
    M.quad([x0, y0, d], [x1, y1, d], [x1, top, d], [x0, top, d]);
    if (!bare) M.quad([x0, y0, d], [x0, y0, 0], [x1, y1, 0], [x1, y1, d], 0.6, 0.6, 0.6, 0.6);
  }
  if (back) {
    const col = M.col.clone(), surf = M.surf, jit = M.jit; M.ink(back[0], back[1], back[2] === undefined ? 0.05 : back[2]);
    for (let i = 0; i < n; i++) { const x0 = xs[i], x1 = xs[i + 1]; M.quad([x0, 0, 0.03], [x1, 0, 0.03], [x1, yAt(x1), 0.03], [x0, yAt(x0), 0.03], 0.8, 0.8, 1, 1); }
    M.col.copy(col); M.surf = surf; M.jit = jit;
  }
}
/* a piece of a ring about (cx, cz): from angle a0 to a1 (0 is north, growing by east), radius r0 to r1; its foot and top
   each given at a0 and at a1 */
const ringAt = (cx, cz, r, a, y) => [cx + r * Math.sin(a), y, cz - r * Math.cos(a)];
function sector(M, cx, cz, r0, r1, a0, a1, lo0, lo1, hi0, hi1, skip = 0) {
  const P = (r, a, y) => ringAt(cx, cz, r, a, y);
  hex(M, [P(r1, a0, lo0), P(r1, a1, lo1), P(r1, a1, hi1), P(r1, a0, hi0), P(r0, a0, lo0), P(r0, a1, lo1), P(r0, a1, hi1), P(r0, a0, hi0)], skip);
}

/* ---------------- solids (none when `Z` is null: the far finish) ---------------- */
const sb = (Z, x0, x1, z0, z1, y0, y1) => Z && Z.box((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, 0, y0, y1);
/* an arch's own solid: strips under its drawn curve, so that a head leaping under it meets the stone where the stone is
   (until Session 3795 one flat box stood across the springing) */
const vaultOf = (Z, xc, w, z0, z1, spring, rise, top, m) => { if (Z) for (let i = 0; i < m; i++) { const a = -w / 2 + (w * i) / m, b = a + w / m; sb(Z, xc + a, xc + b, z0, z1, spring + rise * (1 - Math.pow(Math.abs(a + b) / w, 1.7)), top); } };
const fl = (Z, x0, x1, z0, z1, y) => Z && Z.floor((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, 0, y);
/* what holds a slope's sides and stands under it: boxes in steps, each a hand under its low end's height (one who walks
   the slope is over them; one who comes at its side is stopped) */
function under(Z, x0, x1, z0, z1, ya, yb, along, lo, n) {
  if (!Z) return;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, y = Math.min(ya + (yb - ya) * u0, ya + (yb - ya) * u1) - 0.15;   /* (under the low end by what the slope rises in a body's own half width: a walker's edge is over the next step before their feet are) */
    if (along === 'x') sb(Z, x0 + (x1 - x0) * u0, x0 + (x1 - x0) * u1, z0, z1, lo, y); else sb(Z, x0, x1, z0 + (z1 - z0) * u0, z0 + (z1 - z0) * u1, lo, y);
  }
}
/* a parapet 1.1 m over a walking line that runs from `ya` at the low-numbered end to `yb` at the other, along x or z,
   with a pale coping; solid, and its top holds whoever lands on it */
function rail(M, Z, fine, x0, x1, z0, z1, ya, yb, along = 'x') {
  const h = 1.1, cap = 0.22, o = 0.1;
  M.ink(DARK, SURF.slab, 0.08);
  if (along === 'x') wedgeX(M, x0, x1, z0, z1, ya - 0.6, yb - 0.6, ya + h, yb + h, 3); else wedgeZ(M, x0, x1, z0, z1, ya - 0.6, yb - 0.6, ya + h, yb + h, 3);
  M.ink(CAP, SURF.slab, 0.06);
  if (along === 'x') wedgeX(M, x0, x1, z0 - o, z1 + o, ya + h, yb + h, ya + h + cap, yb + h + cap, 0); else wedgeZ(M, x0 - o, x1 + o, z0, z1, ya + h, yb + h, ya + h + cap, yb + h + cap, 0);
  if (!Z) return;
  const L = along === 'x' ? x1 - x0 : z1 - z0, n = ya === yb ? 1 : Math.max(1, Math.ceil(L / 1.5));
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, a = ya + (yb - ya) * u0, b = ya + (yb - ya) * u1;
    if (along === 'x') sb(Z, x0 + L * u0, x0 + L * u1, z0, z1, Math.min(a, b) - 0.6, Math.max(a, b) + h + cap); else sb(Z, x0, x1, z0 + L * u0, z0 + L * u1, Math.min(a, b) - 0.6, Math.max(a, b) + h + cap);
  }
  fl(Z, x0, x1, z0, z1, (lx, lz) => (ya + yb) / 2 + (yb - ya) * ((along === 'x' ? lx : lz) / L) + h + cap);
}

/* ---------------- the Long Stair ---------------- */
function stair(M, Z, fine) {
  const S = STAIR, lo = S.base, tread = (n, fn) => { if (fine) for (let i = 0; i < n; i++) { M.ink(i % 2 ? DARK : DARK2, SURF.slab, 0.06); fn(i); } };
  const mass = () => M.ink(DARK2, SURF.slab, 0.1);
  /* the first flight: 16 m wide (the King's Way's width), up the middle to the first landing */
  {
    const n = 19, run = (S.foot - S.a) / n, rise = (S.y1 - SQ) / n;
    mass(); wedgeZ(M, -S.half, S.half, S.a, S.foot, lo, lo, S.y1 - 0.1, SQ - 0.1, 2);
    tread(n, (i) => bx(M, -S.half + 0.7, S.half - 0.7, SQ + (i + 1) * rise - 0.5, SQ + (i + 1) * rise, S.foot - (i + 1) * run, S.foot - i * run, 0.75, 2));
    Z && Z.floor(0, (S.a + S.foot) / 2, S.half, (S.foot - S.a) / 2, 0, (lx, lz) => Math.min(S.y1, SQ + rise / 2 + (S.y1 - SQ) * (0.5 - lz / (S.foot - S.a))));   /* (half a step over the slope's foot, here and on the flights after it: the middle of each tread as it is drawn, where it ran along their backs and the feet were a step deep; Session 3668) */
    under(Z, -S.half, S.half, S.foot, S.a, SQ, S.y1, 'z', lo, 8);
    for (const s of [-1, 1]) {
      rail(M, Z, fine, Math.min(s * S.half, s * (S.half - 0.7)), Math.max(s * S.half, s * (S.half - 0.7)), S.a, S.foot, S.y1, SQ, 'z');
      /* a pedestal at the foot, either side */
      const px = s * (S.half + 0.25), pz = S.foot + 1.1;
      M.ink(DARK, SURF.slab, 0.08); bx(M, px - 1.1, px + 1.1, SQ - 1, SQ + 3.4, pz - 1.1, pz + 1.1, 0.8, 2);
      M.ink(CAP, SURF.slab, 0.06); bx(M, px - 1.3, px + 1.3, SQ + 3.4, SQ + 3.75, pz - 1.3, pz + 1.3, 1, 0);
      if (fine) { M.drum(px, SQ + 3.75, pz, 0.95, 0, 1.5, 4, false); M.ink(IRON, SURF.plain, 0.04); M.box(px, SQ + 2, pz + 1.12, 0.5, 0.7, 0.03, 0, 1); }
      sb(Z, px - 1.3, px + 1.3, pz - 1.3, pz + 1.3, SQ - 1, SQ + 3.75); fl(Z, px - 1.3, px + 1.3, pz - 1.3, pz + 1.3, SQ + 3.75);
    }
  }
  /* the first landing */
  mass(); bx(M, -S.mid, S.mid, lo, S.y1, S.b, S.a, 0.8, 2); fl(Z, -S.mid, S.mid, S.b, S.a, S.y1); sb(Z, -S.mid, S.mid, S.b, S.a, lo, S.y1 - 0.5);
  for (const s of [-1, 1]) rail(M, Z, fine, Math.min(s * S.half, s * S.mid), Math.max(s * S.half, s * S.mid), S.a, S.a + 0.7, S.y1, S.y1, 'x');
  for (const s of [-1, 1]) {
    const xa = s * S.mid, xb = s * S.out, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), L = S.out - S.mid, n = 56, run = L / n;
    /* the lower arm: out from the landing along the face to the end tower */
    {
      const yL = s > 0 ? S.y1 : S.y2, yR = s > 0 ? S.y2 : S.y1, rise = (S.y2 - S.y1) / n;
      mass(); wedgeX(M, x0, x1, S.b, S.a, lo, lo, yL - 0.1, yR - 0.1, 2);
      tread(n, (i) => { const u = xa + s * i * run, v = xa + s * (i + 1) * run; bx(M, Math.min(u, v), Math.max(u, v), S.y1 + (i + 1) * rise - 0.5, S.y1 + (i + 1) * rise, S.b, S.a + 0.7, 0.75, 2); });
      Z && Z.floor((xa + xb) / 2, (S.a + S.b) / 2, L / 2, (S.a - S.b) / 2, 0, (lx) => Math.min(S.y2, (S.y1 + S.y2 + rise) / 2 + (S.y2 - S.y1) * (s * lx / L)));
      under(Z, xa, xb, S.b, S.a, S.y1, S.y2, 'x', lo, 16);
      rail(M, Z, fine, x0, x1, S.a, S.a + 0.7, yL, yR, 'x');
      /* buttresses on its south face, each to the parapet's foot */
      if (fine) for (let k = 1; k < 4; k++) { const x = xa + s * k * 8, y = S.y1 + (S.y2 - S.y1) * (k * 8 / L); M.ink(DARK, SURF.slab, 0.08); bx(M, x - 0.8, x + 0.8, lo, y - 1.2, S.a + 0.7, S.a + 1.5, 0.75, 2); M.ink(CAP, SURF.slab, 0.06); wedgeZ(M, x - 0.8, x + 0.8, S.a + 0.7, S.a + 1.5, y - 1.2, y - 1.2, y - 0.3, y - 1.05, 2);   /* (never to nothing: a face with no height has no normal, and drew as a white speck) */ sb(Z, x - 0.8, x + 0.8, S.a + 0.7, S.a + 1.5, lo, y - 0.6); }
    }
    /* the upper arm: back from the end tower to the middle, one band further in, carried on four tall arches so that
       the rock shows through them: each arch's head is level and the stair's slope stands on it */
    {
      const yL = s > 0 ? TOP : S.y2, yR = s > 0 ? S.y2 : TOP, rise = (TOP - S.y2) / n, yAt = (ax) => S.y2 + (TOP - S.y2) * (S.out - ax) / L, D = S.b - S.c;
      for (let k = 0; k < 4; k++) {
        const ax0 = S.mid + 8 * k, ax1 = ax0 + 8, xc = s * (ax0 + ax1) / 2, hHi = yAt(ax0), hLo = yAt(ax1), head = hLo - 0.9, o = { W: 8, top: head - lo, w: 5.6, hs: head - lo - 5.4, rise: 4.4, depth: D, n: fine ? 8 : 4, pointed: true };
        mass(); M.at(xc, lo, S.c, 0); arch(M, o); M.at(xc, lo, S.b, Math.PI); arch(M, { ...o, bare: true }); M.at(0, 0, 0, 0);
        const bx0 = Math.min(s * ax0, s * ax1), bx1 = Math.max(s * ax0, s * ax1);
        wedgeX(M, bx0, bx1, S.c, S.b, head, head, (s > 0 ? hHi : hLo) - 0.1, (s > 0 ? hLo : hHi) - 0.1, 0);
        for (const e of [-1, 1]) sb(Z, xc + e * 2.8, xc + e * 4, S.c, S.b, lo, head);
        vaultOf(Z, xc, 5.6, S.c, S.b, head - 5.4, 4.4, head, 8); under(Z, s * ax1, s * ax0, S.c, S.b, hLo, hHi, 'x', head - 0.2, 4);
      }
      tread(n, (i) => { const u = xb - s * i * run, v = xb - s * (i + 1) * run; bx(M, Math.min(u, v), Math.max(u, v), S.y2 + (i + 1) * rise - 0.5, S.y2 + (i + 1) * rise, S.c + 0.7, S.b - 1, 0.75, 2); });
      Z && Z.floor((xa + xb) / 2, (S.b + S.c) / 2, L / 2, (S.b - S.c) / 2, 0, (lx) => Math.min(TOP, (S.y2 + TOP + rise) / 2 - (TOP - S.y2) * (s * lx / L)));
      rail(M, Z, fine, x0, x1, S.b - 1, S.b, yL, yR, 'x'); rail(M, Z, fine, x0, x1, S.c, S.c + 0.7, yL, yR, 'x');
      rail(M, Z, fine, x0, x1, S.b, S.b + 0.7, s > 0 ? S.y1 : S.y2, s > 0 ? S.y2 : S.y1, 'x');   /* and the lower arm's inner side: under the arches is a drop to the rock */
    }
    /* the end tower, where the arms turn: a metre proud of both, a parapet on its three open sides */
    {
      const e0 = s * (S.out - 0.5), e1 = s * S.end, tx0 = Math.min(e0, e1), tx1 = Math.max(e0, e1), tz0 = S.c - 1, tz1 = S.a + 1;
      mass(); bx(M, tx0, tx1, lo, S.y2, tz0, tz1, 0.7, 2); M.ink(DARK, SURF.slab, 0.08); bx(M, tx0 - 0.3, tx1 + 0.3, S.y2 - 1.6, S.y2 - 0.6, tz0 - 0.3, tz1 + 0.3, 0.8, 0);
      fl(Z, tx0, tx1, tz0, tz1, S.y2); sb(Z, tx0, tx1, tz0, tz1, lo, S.y2 - 0.5);
      rail(M, Z, fine, tx0, tx1, tz1 - 0.7, tz1, S.y2, S.y2, 'x'); rail(M, Z, fine, tx0, tx1, tz0, tz0 + 0.7, S.y2, S.y2, 'x');
      rail(M, Z, fine, s > 0 ? tx1 - 0.7 : tx0, s > 0 ? tx1 : tx0 + 0.7, tz0 + 0.7, tz1 - 0.7, S.y2, S.y2, 'z');
      if (fine) { M.at((tx0 + tx1) / 2, SQ + 1, tz1, 0); M.ink(DARK, SURF.slab, 0.08); arch(M, { W: 7.4, top: 23, w: 4.2, hs: 15, rise: 4, depth: 0.5, n: 8, pointed: true, back: [DEEP, SURF.slab] }); M.at(0, 0, 0, 0); sb(Z, (tx0 + tx1) / 2 - 3.7, (tx0 + tx1) / 2 + 3.7, tz1, tz1 + 0.5, SQ, SQ + 24); }
    }
  }
  /* the middle: one great arch the arms meet on, open, with the rock behind it and the belvedere on its top; and a
     deck from there over the rock to the gate */
  {
    const D = S.b - S.c, o = { W: 2 * S.mid, top: TOP - lo, w: 18.4, hs: TOP - lo - 16, rise: 12.5, depth: D, n: fine ? 14 : 6, pointed: true };
    mass(); M.at(0, lo, S.c, 0); arch(M, o); M.at(0, lo, S.b, Math.PI); arch(M, { ...o, bare: true }); M.at(0, 0, 0, 0);
    for (const e of [-1, 1]) sb(Z, e > 0 ? 9.2 : -S.mid, e > 0 ? S.mid : -9.2, S.c, S.b, lo, TOP - 0.5);
    vaultOf(Z, 0, 18.4, S.c, S.b, TOP - 16, 12.5, TOP - 0.5, 20);
    mass(); bx(M, -9.2, 9.2, S.y1 - 1.5, S.y1, S.c, S.b, 0.8, 2); fl(Z, -9.2, 9.2, S.c, S.b, S.y1);   /* the landing runs on under the arch to the rock, which comes up through its paving at the back */
    bx(M, -S.mid, S.mid, TOP - 2.2, TOP, S.gate, S.c, 0.8, 0); sb(Z, -S.mid, S.mid, S.gate, S.c, TOP - 2.2, TOP - 0.5);
    for (const e of [-1, 1]) { bx(M, e > 0 ? S.mid - 1.6 : -S.mid, e > 0 ? S.mid : -S.mid + 1.6, TOP - 30, TOP - 2.2, S.gate + 4, S.c, 0.7, 3); sb(Z, e > 0 ? S.mid - 1.6 : -S.mid, e > 0 ? S.mid : -S.mid + 1.6, S.gate + 4, S.c, TOP - 30, TOP - 2.2); }
    fl(Z, -S.mid, S.mid, S.gate, S.b, TOP);
    rail(M, Z, fine, -S.mid, S.mid, S.b - 1, S.b, TOP, TOP, 'x');
    for (const e of [-1, 1]) rail(M, Z, fine, e > 0 ? S.mid - 0.7 : -S.mid, e > 0 ? S.mid : -S.mid + 0.7, S.gate + 4.5, S.c, TOP, TOP, 'z');
    if (fine) { M.ink(DARK, SURF.slab, 0.08); bx(M, -S.mid - 0.3, S.mid + 0.3, TOP - 2.4, TOP - 1.5, S.b - 0.2, S.b + 0.5, 0.8, 0); }
  }
}

/* ---------------- towers, the curtain, the gatehouse ---------------- */
/* a round tower from `y0` to a top at `yTop` that is stood on, a crown a hand wider and a ring of eight about it, every other side a merlon */
function tower(M, Z, fine, x, z, r, y0, yTop, ink = DARK) {
  const R = r + 0.35, seg = fine ? 12 : 8;
  M.ink(ink, SURF.slab, 0.1).drum(x, y0, z, r, r, yTop - 2.2 - y0, seg, false, 0.6);
  M.drum(x, yTop - 2.2, z, r, R, 0.8, seg, false, 0.8); M.ink(DARK2, SURF.slab, 0.08).drum(x, yTop - 1.4, z, R, R, 1.4, seg, true, 0.9);
  Z && Z.circle(x, z, r, y0 - 1, yTop);
  if (Z) { const f = Z.floor(x, z, R, R, 0, (lx, lz) => { const a = Math.atan2(lx, -lz), k = Math.round(a / (Math.PI / 4)); if (Math.hypot(lx, lz) * Math.cos(a - k * Math.PI / 4) < R - 0.6) return yTop; return yTop + (((k % 8) + 8) % 2 ? 1.1 : 1.9); }); f.in = (lx, lz) => lx * lx + lz * lz <= R * R; }
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, h = k % 2 ? 1.1 : 1.9, rr = R - 0.3, px = x + rr * Math.sin(a), pz = z - rr * Math.cos(a), w = (R - 0.5) * Math.tan(Math.PI / 8);
    if (fine || !(k % 2)) M.ink(k % 2 ? DARK : DARK2, SURF.slab, 0.08).box(px, yTop + h / 2, pz, w, h / 2, 0.3, -a, 1, 2);
    Z && Z.box(px, pz, w, 0.3, -a, yTop, yTop + h);
  }
}
const oval = (th, a = YARD.a, b = YARD.b) => [C.x + a * Math.sin(th), C.z + b * Math.cos(th)];   /* 0 is the south point, growing by east */
/* one side of the curtain, i of 24: its ends on the outer face, its middle, its length, its yaw and the way in */
function side(i) {
  const p0 = oval((i - 0.5) * 15 * RAD), p1 = oval((i + 0.5) * 15 * RAD), dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2;
  let nx = dz / L, nz = -dx / L; if ((C.x - mx) * nx + (C.z - mz) * nz < 0) { nx = -nx; nz = -nz; }
  const yaw = Math.atan2(-dz, dx), c = Math.cos(yaw), s = Math.sin(yaw), out = Math.sign(-(nx * s + nz * c));   /* which way the box's own z looks: +1 if outward */
  return { p0, p1, L, mx, mz, nx, nz, yaw, out, ux: dx / L, uz: dz / L };
}
/* where one stands on the walk of a side, and the yaw that looks outward from it */
export function onWalk(i) { const q = side(i), t = YARD.thick; return [q.mx + q.nx * (t / 2 + 0.2), q.mz + q.nz * (t / 2 + 0.2), Math.atan2(-q.nx, -q.nz) + Math.PI]; }
function curtain(M, Z, fine) {
  const Y = YARD, lo = TOP - 2, walk = Y.walk, t = Y.thick;
  for (let i = 1; i < Y.n; i++) {
    const q = side(i), cx = q.mx + q.nx * t / 2, cz = q.mz + q.nz * t / 2, hx = q.L / 2 + 0.25, gap = i === Y.east ? Y.gap[0] : i === Y.west ? Y.gap[1] : 0;
    M.ink(i % 2 ? DARK : DARK2, SURF.slab, 0.1);
    if (!gap) { M.box(cx, (lo + walk) / 2, cz, hx, (walk - lo) / 2, t / 2, q.yaw, 0.7, 2); Z && Z.box(cx, cz, hx, t / 2, q.yaw, lo, walk - 0.5); }
    else {
      /* an opening left for another piece's way in: two stubs of wall and the wall carried over it */
      const w = (q.L - gap) / 4 + 0.125, off = gap / 2 + w - 0.125;
      for (const e of [-1, 1]) { const px = cx + q.ux * e * off, pz = cz + q.uz * e * off; M.box(px, (lo + walk) / 2, pz, w, (walk - lo) / 2, t / 2, q.yaw, 0.7, 2); Z && Z.box(px, pz, w, t / 2, q.yaw, lo, walk - 0.5); }
      M.box(cx, walk - 1.25, cz, gap / 2, 1.25, t / 2, q.yaw, 0.9, 0); Z && Z.box(cx, cz, gap / 2, t / 2, q.yaw, walk - 2.5, walk - 0.5);
      if (fine) { M.ink(CAP, SURF.slab, 0.06); for (const e of [-1, 1]) M.box(cx + q.ux * e * (gap / 2 + 0.3), TOP + 2.3, cz + q.uz * e * (gap / 2 + 0.3), 0.32, 2.3, t / 2 + 0.12, q.yaw, 0.9, 2); M.box(cx, walk - 2.7, cz, gap / 2 + 0.62, 0.25, t / 2 + 0.12, q.yaw, 1, 0); }
    }
    /* the parapet on the outer face, a merlon every 2.8 m or so; the walk and the parapet's top are one floor */
    const px = q.mx + q.nx * 0.25, pz = q.mz + q.nz * 0.25, k = Math.max(2, Math.round(q.L / 2.8)), pitch = q.L / k;
    M.ink(DARK, SURF.slab, 0.08).box(px, walk + 0.55, pz, hx, 0.55, 0.25, q.yaw, 1, 2); Z && Z.box(px, pz, hx, 0.25, q.yaw, walk, walk + 1.1);
    if (fine) for (let j = 0; j < k; j++) { const u = (j + 0.5) * pitch - q.L / 2; M.ink(j % 2 ? DARK : DARK2, SURF.slab, 0.08).box(px + q.ux * u, walk + 1.5, pz + q.uz * u, 0.8, 0.4, 0.25, q.yaw, 1, 2); }
    Z && Z.floor(cx, cz, hx, t / 2, q.yaw, (lx, lz) => { if (q.out * lz < t / 2 - 0.5) return walk; const f = ((lx + q.L / 2) / pitch) % 1, m = Math.abs((f < 0 ? f + 1 : f) - 0.5) * pitch < 0.8; return walk + (m ? 1.9 : 1.1); });
  }
  /* six towers on the round, clear of the two side openings */
  for (const j of [3, 6, 9, 14, 17, 20]) { const p = oval((j + 0.5) * 15 * RAD, Y.a - 0.6, Y.b - 0.6); tower(M, Z, fine, p[0], p[1], 3.8, TOP - 3, walk + 5.5); }
  /* the gatehouse: two towers at the stair's head, the gate between them (open), a chamber over it */
  const gz = oval(7.5 * RAD)[1] - 0.3, gx = 7.6, gr = 4.4, gy = TOP + 18, z0 = gz - 2.9, z1 = gz + 2.4, by = TOP + 6.5, bt = TOP + 12.5;
  for (const s of [-1, 1]) tower(M, Z, fine, s * gx, gz, gr, TOP - 9, gy, DARK);
  M.ink(DARK2, SURF.slab, 0.1); bx(M, -3.6, 3.6, by, bt, z0, z1, 0.9, 0); sb(Z, -3.6, 3.6, z0, z1, by, bt);
  if (Z) Z.floor(0, (z0 + z1) / 2, 3.6, (z1 - z0) / 2, 0, (lx, lz) => bt + (Math.abs(lz) > (z1 - z0) / 2 - 0.5 ? 1.1 : 0));
  M.ink(DARK, SURF.slab, 0.08); bx(M, -3.6, 3.6, bt, bt + 1.1, z1 - 0.5, z1, 1, 2); bx(M, -3.6, 3.6, bt, bt + 1.1, z0, z0 + 0.5, 1, 2);
  sb(Z, -3.6, 3.6, z1 - 0.5, z1, bt, bt + 1.1); sb(Z, -3.6, 3.6, z0, z0 + 0.5, bt, bt + 1.1);
  if (fine) {
    /* the gate's arch on both faces, the jambs between, the teeth of the raised portcullis, and the Crown's two banners */
    M.ink(DARK, SURF.slab, 0.08); M.at(0, TOP, z1 - 1.0, 0); arch(M, { W: 6.6, top: 6.5, w: 5, hs: 3.6, rise: 2.5, depth: 1.0, n: 10 });
    M.at(0, TOP, z0 + 1.0, Math.PI); arch(M, { W: 6.6, top: 6.5, w: 5, hs: 3.6, rise: 2.5, depth: 1.0, n: 10 }); M.at(0, 0, 0, 0);
    for (const s of [-1, 1]) { M.ink(DARK2, SURF.slab, 0.08); bx(M, s > 0 ? 2.5 : -3.3, s > 0 ? 3.3 : -2.5, TOP - 0.5, by, z0 + 1, z1 - 1, 0.8, 3); sb(Z, s > 0 ? 2.5 : -3.3, s > 0 ? 3.3 : -2.5, z0, z1, TOP - 1, by); }
    M.ink(IRON, SURF.plain, 0.04); for (let k = -3; k <= 3; k++) M.box(k * 0.7, TOP + 5.55, z1 - 1.5, 0.07, 0.55, 0.07, 0, 1); M.box(0, TOP + 5.5, z1 - 1.5, 2.5, 0.07, 0.07, 0, 1);
    M.ink(CAP, SURF.slab, 0.06); bx(M, -3.7, 3.7, by, by + 0.4, z1, z1 + 0.25, 1, 0);
    for (const s of [-1, 1]) { const x = s * 1.9, z = z1 + 0.14; M.ink(CRIMSON, SURF.cloth, 0.05).cloth([x - 0.75, bt - 0.4, z], [x + 0.75, bt - 0.4, z], [x + 0.75, by + 0.9, z], [x - 0.75, by + 0.9, z], 0.5); M.ink(GILT, SURF.gilt, 0.03).box(x, bt - 0.3, z, 0.85, 0.07, 0.07, 0, 1); }
  }
  /* a stair up to the walk either side of the gate, from the yard */
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 20.5 : -23.5, x1 = x0 + 3, za = -435, zb = -424, n = 18, run = (zb - za) / n, rise = (walk - TOP) / n;
    M.ink(DARK2, SURF.slab, 0.1); wedgeZ(M, x0, x1, za, zb, TOP - 0.5, TOP - 0.5, TOP - 0.1, walk - 0.1, 2); bx(M, x0, x1, TOP - 0.5, walk, zb - 0.1, zb + 2.6, 0.8, 2);
    if (fine) for (let i = 0; i < n; i++) { M.ink(i % 2 ? DARK : DARK2, SURF.slab, 0.06); bx(M, x0, x1, TOP + (i + 1) * rise - 0.45, TOP + (i + 1) * rise, za + i * run, za + (i + 1) * run, 0.75, 2); }
    Z && Z.floor((x0 + x1) / 2, (za + zb) / 2, 1.5, (zb - za) / 2, 0, (lx, lz) => Math.min(walk, TOP + rise / 2 + (walk - TOP) * (0.5 + lz / (zb - za))));
    fl(Z, x0, x1, zb - 0.1, zb + 2.6, walk); under(Z, x0, x1, za, zb, TOP, walk, 'z', TOP - 1, 8); sb(Z, x0, x1, zb - 0.1, zb + 2.6, TOP - 1, walk - 0.5);
  }
}

/* ---------------- the Keep ---------------- */
function keep(M, Z, fine) {
  const B = BLOCK, F = B.front, T = B.tower, zr = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2;
  /* the old block, dark; its south face between the towers is the Crown's, pale */
  M.ink(DARK2, SURF.slab, 0.1); bx(M, -B.x, B.x, TOP - 0.6, B.eave, B.z0, B.z1 - 0.4, 0.6, 3);
  M.ink(PALE, SURF.slab, 0.07); bx(M, -15, 15, TOP - 0.6, B.eave, B.z1 - 0.4, B.z1, 0.85, 3);
  sb(Z, -B.x, B.x, B.z0, B.z1, TOP - 1, B.eave);
  /* the corner towers: square, the old work, each with its ring of merlons and a top to stand on */
  for (const [x, z] of T.at) {
    const h = T.half, R = h + 0.4;
    M.ink(DARK, SURF.slab, 0.1); bx(M, x - h, x + h, TOP - 0.6, T.top - 1.6, z - h, z + h, 0.6, 3); M.ink(DARK2, SURF.slab, 0.08); bx(M, x - R, x + R, T.top - 1.6, T.top, z - R, z + R, 0.85, 0);
    sb(Z, x - h, x + h, z - h, z + h, TOP - 1, T.top - 1.6); sb(Z, x - R, x + R, z - R, z + R, T.top - 1.6, T.top - 0.5);
    const mer = (lx, lz) => (Math.abs(lx) > 3 && Math.abs(lz) > 3) || Math.abs(lx) < 0.9 || Math.abs(lz) < 0.9;
    Z && Z.floor(x, z, R, R, 0, (lx, lz) => (Math.max(Math.abs(lx), Math.abs(lz)) < R - 0.5 ? T.top : T.top + (mer(lx, lz) ? 1.9 : 1.1)));
    M.ink(DARK, SURF.slab, 0.08);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const px = x + ax * (R - 0.25), pz = z + az * (R - 0.25), wx = ax ? 0.25 : R, wz = az ? 0.25 : R;
      M.box(px, T.top + 0.55, pz, wx, 0.55, wz, 0, 1, 2); Z && Z.box(px, pz, wx, wz, 0, T.top, T.top + 1.1);
      if (fine) { M.box(px, T.top + 1.5, pz, ax ? 0.25 : 0.9, 0.4, az ? 0.25 : 0.9, 0, 1, 2); for (const e of [-1, 1]) M.box(px + (ax ? 0 : e * (R - 0.95)), T.top + 1.5, pz + (az ? 0 : e * (R - 0.95)), ax ? 0.25 : 0.95, 0.4, az ? 0.25 : 0.95, 0, 1, 2); }
    }
    if (fine) { M.ink(DEEP, SURF.plain, 0.03); for (const y of [TOP + 7, TOP + 14, TOP + 20.5]) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) M.box(x + ax * (h + 0.02), y, z + az * (h + 0.02), ax ? 0.03 : 0.22, 1.3, az ? 0.03 : 0.22, 0, 1); }
  }
  /* the slate roof of the block, ridge east to west; what stands on it is held */
  M.ink(SLATE, SURF.slab, 0.1).roof(0, B.eave, zr, B.x - 0.2, hz + 0.35, B.rise, 0, DARK2, 0.2);
  Z && Z.floor(0, zr, B.x, hz, 0, (lx, lz) => B.eave + B.rise * (1 - Math.abs(lz) / hz));
  for (const s of [-1, 1]) sb(Z, s > 0 ? B.x - 0.5 : -B.x, s > 0 ? B.x : -B.x + 0.5, zr - 4, zr + 4, B.eave, B.eave + B.rise * 0.7);
  /* the Crown's front: a pale frontispiece under red tile, its gable to the square; the door, shut */
  const fz = F.z;
  M.ink(PALE, SURF.slab, 0.07); bx(M, -F.x, F.x, TOP - 0.6, F.eave, B.z1, fz, 0.85, 3); sb(Z, -F.x, F.x, B.z1, fz, TOP - 1, F.eave);
  /* (the roof's own underside faces up: without a wall under every eave there was sky between the front and its pediment.
     So the front's side walls run back under the eaves to the block's ridge, and a cornice as wide as the roof closes it from below) */
  bx(M, -F.x, F.x, B.eave - 0.3, F.eave, zr, B.z1, 1, 3); M.ink(PALE2, SURF.slab, 0.06); bx(M, -F.x - 0.5, F.x + 0.5, F.eave - 0.5, F.eave + 0.02, zr, fz + 0.5, 1, 1);
  M.ink(TILE, SURF.thatch, 0.12).roof(0, F.eave, (fz + 0.5 + zr) / 2, (fz + 0.5 - zr) / 2, F.x + 0.5, F.rise, Math.PI / 2, PALE, 0.02);
  Z && Z.floor(0, (fz + zr) / 2, F.x, (fz - zr) / 2, 0, (lx) => F.eave + F.rise * (1 - Math.abs(lx) / F.x));
  sb(Z, -F.x * 0.55, F.x * 0.55, fz - 0.5, fz, F.eave, F.eave + F.rise * 0.45);
  /* the block's own windows show at night from far off: three lights on the front in either finish */
  const pane = (x, y0, w, h, z) => { M.ink(GLASS, SURF.window, 0.03); M.quad([x - w / 2, y0, z], [x + w / 2, y0, z], [x + w / 2, y0 + h, z], [x - w / 2, y0 + h, z]); };
  /* the wings: a lower range either side, the old work, slate over them; two lit windows each to the yard */
  const Wg = B.wing, wzr = (Wg.z0 + Wg.z1) / 2, whz = (Wg.z1 - Wg.z0) / 2;
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? B.x : -Wg.x, x1 = s > 0 ? Wg.x : -B.x, xm = (x0 + x1) / 2;
    M.ink(DARK, SURF.slab, 0.1); bx(M, x0, x1, TOP - 0.6, Wg.eave, Wg.z0, Wg.z1, 0.6, 3); sb(Z, x0, x1, Wg.z0, Wg.z1, TOP - 1, Wg.eave);
    M.ink(SLATE, SURF.slab, 0.1).roof(xm, Wg.eave, wzr, (x1 - x0) / 2 + 0.3, whz + 0.35, Wg.rise, 0, DARK, 0.2);
    Z && Z.floor(xm, wzr, (x1 - x0) / 2, whz, 0, (lx, lz) => Wg.eave + Wg.rise * (1 - Math.abs(lz) / whz));
    sb(Z, s > 0 ? x1 - 0.5 : x0, s > 0 ? x1 : x0 + 0.5, wzr - 4.5, wzr + 4.5, Wg.eave, Wg.eave + Wg.rise * 0.5);
    for (const wx of [xm - 3.2, xm + 3.2]) {
      if (fine) { M.ink(PALE2, SURF.slab, 0.06); M.at(wx, TOP + 4.5, Wg.z1, 0); arch(M, { W: 2.8, top: 6, w: 1.6, hs: 3.9, rise: 0.9, depth: 0.25, n: 6, back: [GLASS, SURF.window, 0.03] }); M.at(0, 0, 0, 0); }
      else { M.ink(GLASS, SURF.window, 0.03); M.quad([wx - 0.8, TOP + 4.5, Wg.z1 + 0.06], [wx + 0.8, TOP + 4.5, Wg.z1 + 0.06], [wx + 0.8, TOP + 9, Wg.z1 + 0.06], [wx - 0.8, TOP + 9, Wg.z1 + 0.06]); }
    }
    if (fine) { M.ink(DARK2, SURF.slab, 0.08); for (const bxx of [xm - 6.4, xm, xm + 6.4]) { bx(M, bxx - 0.5, bxx + 0.5, TOP - 0.6, Wg.eave - 2, Wg.z1, Wg.z1 + 0.5, 0.7, 2); sb(Z, bxx - 0.5, bxx + 0.5, Wg.z1, Wg.z1 + 0.5, TOP - 1, Wg.eave - 2); } }
  }
  if (!fine) { pane(0, TOP + 11.8, 5, 9, fz + 0.06); for (const s of [-1, 1]) pane(s * 12, TOP + 11.8, 2, 5.5, B.z1 + 0.06); return; }
  /* near: a plinth, pilasters, a cornice; the door in its arch up three steps; the great window; a window in two storeys on each side bay */
  M.ink(PALE2, SURF.slab, 0.06); bx(M, -F.x - 0.3, F.x + 0.3, TOP - 0.6, TOP + 1.4, fz, fz + 0.3, 0.9, 2); bx(M, -F.x - 0.45, F.x + 0.45, F.eave - 1.1, F.eave - 0.2, fz - 0.2, fz + 0.45, 1, 0);
  for (const s of [-1, 1]) { bx(M, s * F.x - 0.7, s * F.x + 0.7, TOP + 1.4, F.eave - 1.1, fz, fz + 0.35, 0.9, 3); bx(M, s * 15 - 0.6, s * 15 + 0.6, TOP - 0.6, B.eave - 1, B.z1, B.z1 + 0.3, 0.9, 3); }
  bx(M, -15, 15, B.eave - 1, B.eave - 0.2, B.z1 - 0.2, B.z1 + 0.4, 1, 0); bx(M, -15, 15, TOP - 0.6, TOP + 1.2, B.z1, B.z1 + 0.25, 0.9, 2);
  sb(Z, -F.x - 0.45, F.x + 0.45, fz, fz + 0.4, TOP - 1, F.eave);
  bx(M, -F.x - 0.2, F.x + 0.2, TOP + 10.6, TOP + 11.1, fz, fz + 0.32, 1, 0); for (const s of [-1, 1]) bx(M, s > 0 ? F.x : -15, s > 0 ? 15 : -F.x, TOP + 10.6, TOP + 11.1, B.z1, B.z1 + 0.28, 1, 0);   /* a string course between the storeys */
  /* the steps and the door */
  for (let k = 0; k < 3; k++) { M.ink(k % 2 ? PALE : PALE2, SURF.slab, 0.06); bx(M, -5 - (2 - k) * 0.5, 5 + (2 - k) * 0.5, TOP - 0.3, TOP + (k + 1) * 0.25, fz + 0.3, fz + 1.2 + (2 - k) * 0.5, 0.9, 2); }
  Z && Z.floor(0, fz + 1.3, 6, 1.0, 0, (lx, lz) => TOP + (lz < -0.1 && Math.abs(lx) <= 5 ? 0.75 : lz < 0.4 && Math.abs(lx) <= 5.5 ? 0.5 : 0.25));
  M.ink(PALE2, SURF.slab, 0.06); M.at(0, TOP + 0.75, fz + 0.3, 0); arch(M, { W: 8, top: 10.2, w: 4.6, hs: 6, rise: 2.4, depth: 0.55, n: 10, back: [OAK, SURF.wood, 0.1] }); M.at(0, 0, 0, 0);
  M.ink(IRON, SURF.plain, 0.04); for (const y of [1.6, 3.6, 5.6]) M.box(0, TOP + 0.75 + y, fz + 0.37, 2.25, 0.09, 0.03, 0, 1); M.box(0, TOP + 4.6, fz + 0.37, 0.05, 3.9, 0.03, 0, 1);
  for (const s of [-1, 1]) M.box(s * 0.45, TOP + 4.2, fz + 0.4, 0.12, 0.12, 0.05, 0, 1);
  sb(Z, -4, 4, fz + 0.3, fz + 0.9, TOP, TOP + 11);
  /* the great window over the door, and the Crown's gold in the gable */
  M.ink(PALE2, SURF.slab, 0.06); M.at(0, TOP + 11.6, fz, 0); arch(M, { W: 7.6, top: 11.6, w: 5, hs: 7.2, rise: 2.6, depth: 0.4, n: 10, back: [GLASS, SURF.window, 0.03] });
  M.ink(PALE2, SURF.slab, 0.05); for (const x of [-0.85, 0.85]) M.box(x, 4.1, 0.2, 0.09, 4.1, 0.08, 0, 1); M.box(0, 4.8, 0.2, 2.5, 0.09, 0.08, 0, 1); M.at(0, 0, 0, 0);
  M.ink(GILT, SURF.gilt, 0.03).box(0, F.eave + 1.45, fz + 0.56, 0.75, 0.75, 0.08, 0, 1);
  /* the side bays: two storeys of tall windows; and the Crown's banners either side of the door */
  for (const s of [-1, 1]) {
    for (const y of [TOP + 2.6, TOP + 11.6]) { M.ink(PALE2, SURF.slab, 0.06); M.at(s * 12, y, B.z1, 0); arch(M, { W: 3.4, top: 7.6, w: 2, hs: 5, rise: 1.1, depth: 0.3, n: 6, back: [GLASS, SURF.window, 0.03] }); M.at(0, 0, 0, 0); }
    const x = s * 6.9, z = fz + 0.5; M.ink(CRIMSON, SURF.cloth, 0.05).cloth([x - 0.8, TOP + 20, z], [x + 0.8, TOP + 20, z], [x + 0.8, TOP + 11.5, z], [x - 0.8, TOP + 11.5, z], 0.45); M.ink(GILT, SURF.gilt, 0.03).box(x, TOP + 20.1, z, 0.9, 0.07, 0.07, 0, 1);
  }
  /* the old faces: buttresses, a string course, slits */
  M.ink(DARK, SURF.slab, 0.08);
  for (const x of [-9, -3, 3, 9]) { bx(M, x - 0.7, x + 0.7, TOP - 0.6, B.eave - 3, B.z0 - 0.7, B.z0, 0.7, 2); sb(Z, x - 0.7, x + 0.7, B.z0 - 0.7, B.z0, TOP - 1, B.eave - 3); }
  bx(M, -15, 15, TOP + 10, TOP + 10.5, B.z0 - 0.15, B.z0, 1, 0);
  M.ink(DEEP, SURF.plain, 0.03); for (const x of [-12, -6, 0, 6, 12]) for (const y of [TOP + 5, TOP + 14.5]) M.box(x, y, B.z0 - 0.02, 0.22, 1.4, 0.03, 0, 1);
}

/* ---------------- the beacon ---------------- */
function beacon(M, Z, fine) {
  const B = BEACON, S = B.stair, x = B.x, z = B.z, seg = fine ? 16 : 10, neck = B.top - 2.6;
  M.ink(DARK, SURF.slab, 0.1).drum(x, TOP - 0.6, z, B.r, B.r, neck - TOP + 0.6, seg, false, 0.6);
  M.drum(x, neck, z, B.r, B.ring, 1.2, seg, false, 0.8); M.ink(DARK2, SURF.slab, 0.08).drum(x, neck + 1.2, z, B.ring, B.ring, 1.4, seg, true, 0.9);
  Z && Z.circle(x, z, B.r, TOP - 1, B.top);
  /* the ring to stand on, its parapet of fourteen (open where the stair comes up), and the fire's basket on its block */
  const n = 14, gate = (S.n * S.step) % (Math.PI * 2), open = (a) => { let d = Math.abs(a - gate) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d < 0.3; };
  if (Z) { const f = Z.floor(x, z, B.ring, B.ring, 0, (lx, lz) => { const a = (Math.atan2(lx, -lz) + Math.PI * 2) % (Math.PI * 2), k = Math.round(a / (Math.PI * 2) * n), ak = k / n * Math.PI * 2; if (Math.hypot(lx, lz) * Math.cos(a - ak) < B.ring - 0.6 || open(ak % (Math.PI * 2))) return B.top; return B.top + ((k % n) % 2 ? 1.1 : 1.9); }); f.in = (lx, lz) => lx * lx + lz * lz <= B.ring * B.ring; }
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2; if (open(a)) continue;
    const h = k % 2 ? 1.1 : 1.9, rr = B.ring - 0.3, w = B.ring * Math.tan(Math.PI / n), p = ringAt(x, z, rr, a, 0);
    if (fine || !(k % 2)) M.ink(k % 2 ? DARK : DARK2, SURF.slab, 0.08).box(p[0], B.top + h / 2, p[2], w, h / 2, 0.3, -a, 1, 2);
    Z && Z.box(p[0], p[2], w, 0.3, -a, B.top, B.top + h);
  }
  M.ink(DARK2, SURF.slab, 0.08).drum(x, B.top, z, 1.5, 1.3, 0.9, 8, true, 0.8);
  M.ink(IRON, SURF.plain, 0.04).drum(x, B.top + 0.9, z, 1.15, 1.9, 1.3, 10, false, 0.7); M.ink(0x16110e, SURF.plain, 0.2).drum(x, B.top + 2.0, z, 1.7, 1.7, 0.02, 10, true, 1);
  Z && Z.circle(x, z, 1.9, B.top, B.top + 2.0); if (Z) { const f = Z.floor(x, z, 1.9, 1.9, 0, B.top + 2.02); f.in = (lx, lz) => lx * lx + lz * lz <= 3.61; }   /* (one who comes down on the basket stands on its coals) */
  /* the fire-crown: six piers off the parapet carry a wide ring of stone and a low slate cap, the fire burning in the open between them */
  const CR = B.crown;
  for (let k = 0; k < n; k += 2) { const a = k / n * Math.PI * 2; if (open(a)) continue; const p = ringAt(x, z, B.ring - 0.45, a, 0); M.ink(DARK, SURF.slab, 0.08).box(p[0], B.top + CR.y0 / 2, p[2], 0.6, CR.y0 / 2, 0.45, -a, 1, 3); Z && Z.box(p[0], p[2], 0.6, 0.45, -a, B.top, B.top + CR.y0); }
  M.ink(DARK, SURF.slab, 0.1).drum(x, B.top + CR.y0, z, B.ring, CR.r, CR.y1 - CR.y0, seg, false, 0.7); M.ink(DARK2, SURF.slab, 0.08).drum(x, B.top + CR.y1, z, CR.r, CR.r, CR.y2 - CR.y1, seg, false, 0.9);
  M.ink(SLATE, SURF.slab, 0.1).drum(x, B.top + CR.y2, z, CR.r + 0.3, 0, CR.y3 - CR.y2, seg, false, 0.85);
  M.ink(0x1b1a1c, SURF.plain, 0.1); for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, y = B.top + CR.y0; for (const [r, yy] of [[B.ring, y], [CR.r + 0.3, B.top + CR.y2]]) M.tri([x + Math.cos(a1) * r, yy, z + Math.sin(a1) * r], [x, yy, z], [x + Math.cos(a0) * r, yy, z + Math.sin(a0) * r], 0.6, 0.5, 0.6); }
  if (Z) { Z.circle(x, z, B.ring, B.top + CR.y0, B.top + CR.y1); Z.circle(x, z, CR.r, B.top + CR.y1 - 0.3, B.top + CR.y2); Z.circle(x, z, CR.r * 0.62, B.top + CR.y2, B.top + CR.y2 + (CR.y3 - CR.y2) * 0.36); Z.circle(x, z, CR.r * 0.3, B.top + CR.y2, B.top + CR.y2 + (CR.y3 - CR.y2) * 0.68);
    const f = Z.floor(x, z, CR.r + 0.3, CR.r + 0.3, 0, (lx, lz) => B.top + CR.y2 + (CR.y3 - CR.y2) * Math.max(0, 1 - Math.hypot(lx, lz) / (CR.r + 0.3))); f.in = (lx, lz) => lx * lx + lz * lz <= (CR.r + 0.3) * (CR.r + 0.3); }
  if (!fine) return;
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3, p = ringAt(x, z, 1.75, a, 0); M.ink(IRON, SURF.plain, 0.04).box(p[0], B.top + 1.1, p[2], 0.06, 1.1, 0.06, 0, 1); }
  /* bands and slits up the shaft */
  for (const y of [TOP + 11, TOP + 22, TOP + 33]) M.ink(DARK2, SURF.slab, 0.08).drum(x, y, z, B.r + 0.18, B.r + 0.18, 0.6, seg, false, 1);
  M.ink(DEEP, SURF.plain, 0.03); for (let k = 0; k < 6; k++) { const a = k * 1.9 + 0.5, p = ringAt(x, z, B.r - 0.02, a, 0); M.box(p[0], TOP + 6 + k * 5.5, p[2], 0.2, 1.2, 0.1, -a, 1); }
  /* the stair wound round it: 28 pieces of a ring, four treads to each, a parapet on the open side */
  const rise = (B.top - TOP) / S.n, slope = rise / (S.step * (S.r0 + S.r1) / 2), rm = (S.r0 + S.r1) / 2;
  for (let i = 0; i < S.n; i++) {
    const a0 = i * S.step, a1 = a0 + S.step, y0 = TOP + i * rise, y1 = y0 + rise, am = (a0 + a1) / 2;
    for (let k = 0; k < 4; k++) { const b0 = a0 + S.step * k / 4, b1 = a0 + S.step * (k + 1) / 4, yt = y0 + rise * (k + 1) / 4; M.ink((i * 4 + k) % 2 ? DARK : DARK2, SURF.slab, 0.06); sector(M, x, z, S.r0 - 0.1, S.r1 - 0.3, b0, b1, yt - 0.55, yt - 0.55, yt, yt, 0); }
    M.ink(DARK, SURF.slab, 0.08); sector(M, x, z, S.r1 - 0.3, S.r1, a0, a1, y0 - 0.7, y1 - 0.7, y0 + 1.25, y1 + 1.25, 0);
    const c = ringAt(x, z, rm, am, 0), hl = S.r1 * Math.tan(S.step / 2) + 0.05;
    Z.floor(c[0], c[2], hl, (S.r1 - S.r0) / 2 + 0.05, -am, (lx) => Math.min(B.top, (y0 + y1) / 2 + Math.max(-1.45, Math.min(1.45, lx)) * slope));
    for (let k = 0; k < 2; k++) { const b0 = a0 + S.step * k / 2, b1 = b0 + S.step / 2, p = ringAt(x, z, S.r1 - 0.15, b0, 0), q = ringAt(x, z, S.r1 - 0.15, b1, 0), ya = y0 + rise * k / 2; Z.wall(p[0], p[2], q[0], q[2], 0.3, ya - 0.7, ya + rise / 2 + 1.25); }
  }
  /* the stair's head is shut beyond the ring's gap, and a slab lies at its foot */
  { const ae = S.n * S.step, p = ringAt(x, z, B.ring - 0.2, ae + 0.05, 0), q = ringAt(x, z, S.r1, ae + 0.05, 0); M.ink(DARK, SURF.slab, 0.08); sector(M, x, z, B.ring - 0.2, S.r1, ae, ae + 0.06, B.top - 1.2, B.top - 1.2, B.top + 1.25, B.top + 1.25, 0); Z.wall(p[0], p[2], q[0], q[2], 0.4, B.top - 1.2, B.top + 1.25); }
  M.ink(DARK2, SURF.slab, 0.08); sector(M, x, z, S.r0 - 0.1, S.r1 + 0.6, -0.45, 0, TOP - 0.5, TOP - 0.5, TOP + 0.06, TOP + 0.06, 2);
}

/* ---------------- the fire ----------------
   Cards that face the eye: five of flame over the basket and one of glow about it. Additive, and scaled by the night
   (`uNight`), so by day nothing is drawn. Small numbers: this goes into bloom as it is */
function fire(x, y, z) {
  const P = [], O = [], UV = [], K = [], I = [];
  const card = (cx, cy, cz, w, h, kind, ph) => { const b = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(cx, cy, cz); O.push((u - 0.5) * w, v * h - (kind ? h / 2 : 0)); UV.push(u, v); K.push(kind, ph); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let k = 0; k < 5; k++) { const a = k * 2.4; card(x + Math.sin(a) * 0.8 * (k ? 1 : 0), y, z + Math.cos(a) * 0.8 * (k ? 1 : 0), k ? 3.2 : 4.4, k ? 5 : 7.5, 0, k * 0.37); }
  card(x, y + 2.6, z, 40, 40, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uNight: U.uNight, noiseTex: U.noiseTex }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute vec2 aO; attribute vec2 aK; varying vec2 vUv; varying vec2 vK; void main() { vUv = uv; vK = aK; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xy += aO; gl_Position = projectionMatrix * mv; }',
    fragmentShader: /* glsl */`uniform float uTime, uNight; uniform sampler2D noiseTex; varying vec2 vUv; varying vec2 vK;
      void main() {
        float lit = smoothstep(0.1, 0.5, uNight); vec3 col;
        if (vK.x < 0.5) {
          float h = vUv.y, px = abs(vUv.x * 2.0 - 1.0);
          float n1 = texture2D(noiseTex, vec2(vUv.x * 0.31 + vK.y, h * 0.27 - uTime * 0.42)).r, n2 = texture2D(noiseTex, vec2(vUv.x * 0.83 + vK.y * 3.1, h * 0.7 - uTime * 0.95)).g;
          float w = (1.0 - h) * (0.5 + 0.55 * n1), m = (1.0 - smoothstep(w * 0.3, w, px + (n2 - 0.5) * 0.45 * h)) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.5 + 0.45 * n1, 1.0, h));
          col = mix(vec3(1.5, 0.3, 0.03), vec3(2.4, 1.25, 0.36), m * (1.0 - h)) * m;
        } else {
          float f = max(0.0, 1.0 - length(vUv * 2.0 - 1.0)), fl = 0.86 + 0.14 * sin(uTime * 6.3) * sin(uTime * 2.7 + 1.0);
          col = vec3(1.0, 0.42, 0.1) * (f * f * f * 0.3 + pow(f, 10.0) * 3.0) * fl;
        }
        gl_FragColor = vec4(col * lit, 1.0);
      }`,
  }));
  m.name = 'ironhaven:beacon-fire'; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.matrixAutoUpdate = false; m.renderOrder = 5;
  return m;
}

/* ---------------- the piece ---------------- */
function* build(g, zone) {
  const grp = new THREE.Group(); grp.name = 'ironhaven:keep'; grp.matrixAutoUpdate = false;
  const near = new THREE.Group(); near.matrixAutoUpdate = false; const count = {};
  const made = function* (M, name) { yield; count[name] = M.size / 3; const m = yield* M.meshSteps('ironhaven:' + name); yield; return m; };
  let M = new Mesher(35421); M.at(0, 0, 0, 0); stair(M, zone, true); near.add(yield* made(M, 'stair'));
  M = new Mesher(35422); M.at(0, 0, 0, 0); curtain(M, zone, true); yield; keep(M, zone, true); near.add(yield* made(M, 'keep'));
  M = new Mesher(35423); M.at(0, 0, 0, 0); beacon(M, zone, true); near.add(yield* made(M, 'beacon'));
  M = new Mesher(35424); M.at(0, 0, 0, 0); stair(M, null, false); curtain(M, null, false); yield; keep(M, null, false); beacon(M, null, false); const far = yield* made(M, 'keep-far');
  const flame = fire(BEACON.x, BEACON.top + 2.0, BEACON.z);
  grp.add(near, far, flame);
  /* which finish, and whether the fire burns: asked as the scene is made ready to draw, so the frame that is drawn is right */
  const lod = () => { const cam = G.camera; if (!cam) return; const n = Math.hypot(cam.position.x - C.x, cam.position.z - C.z) < NEAR; near.visible = n; far.visible = !n; flame.visible = U.uNight.value > 0.08; };
  grp.updateMatrixWorld = function (force) { lod(); THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
  far.visible = false; g.add(grp);
  /* behind the lower arm, under the west arches, are three pockets of rock with no way out: one who hops the inner rail, or comes down the crag, stood there for good (Session 3668) */
  G.emit('built', 'ironhaven', { spots: [-16, -24, -32].map((x, i) => ({ id: 'stair:pocket:' + i, zone: 'ironhaven', x, z: STAIR.b - 2.4, y: 248.6, r: 3.4, label: 'Climb out onto the stair', door: true,
    act: (q, play) => play.enterZone('ironhaven', { x, z: (STAIR.a + STAIR.b) / 2, yaw: -Math.PI / 2, y: STAIR.y1 + (STAIR.y2 - STAIR.y1) * (-x - STAIR.mid) / (STAIR.out - STAIR.mid) + 0.5, name: 'The Long Stair' }) })) });
  return { count, near, far, flame };
}

export const KEEP = {
  id: 'keep', order: 4,
  build,
  jumps({ facing, leaper, S }) {
    const w = onWalk(2);   /* behind the parapet: on the merlon itself one step forward was sixty metres down (Session 3607) */
    return {
      'ironhaven-keep': { name: 'The Long Stair, under the Keep', what: 'A clear morning at the north side of the King’s Square, behind the statue, at the foot of the Long Stair, facing up it: one broad flight to a landing, two arms that part along the rock to a tower each and turn back to meet over the middle, and a gate between two towers at the top. Above the gate, on the rock, the lord’s keep with its new pale front, and the beacon tower behind it. The keep’s great door opens on its hall.', hour: 8.3, zone: 'ironhaven',
        say: 'The Long Stair. Climb it to the keep’s gate, or leap: the walls, the roofs and the beacon’s top all hold you.',
        at: facing(0, STAIR.foot + 7, 0, STAIR.b), setup() { leaper(200); S.c.glide = true; } },
      'ironhaven-beacon': { name: 'On the Keep’s wall, over the city', what: 'A clear morning on the battlements of the keep’s yard, beside the gatehouse at the head of the Long Stair, 60 m over the King’s Square, looking south: the stair below your feet, the statue, the main street running down between its red roofs to the great gate, the dark roofs of the old town on both sides, the lake, and the ridge beyond. Behind you is the yard, the keep and the beacon tower, with a stair wound round it to the highest floor in the city. The beacon burns from dusk to dawn. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'The keep’s wall, looking south over the city. The beacon tower is behind you: its stair goes to the top.',
        at: [w[0], w[1], Math.PI], y: YARD.walk, pitch: 0.5, setup() { leaper(200); S.c.glide = true; } },
    };
  },
};
