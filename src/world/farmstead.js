// The burnt farmstead in the vale's south-west (Session 3382; backlog 1.14, "a land worth leaving the road for"): a farm
// that burned and was left, and that outlaws now keep. What stands of it is made to be seen from a way off: one gable of
// the house with its chimney, and the black frame of the barn. A well, their fire in the yard, and behind the barn,
// under what is left of a lean-to, what they have put by. Everything is built ON the land as it is: nothing here
// changes the vale's heights, its paint or its woods. Every place and size is a first guess; the name on screen
// ("The Burnt Farm", game/play.js) is a plain draft until the writers give it one.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng } from '../core/util.js';

/* The farm in its own frame: + x east and + z south before it is turned by `yaw` (as a body is turned: its -z is the way
   a body with that yaw faces). `farmAt` turns a point of that frame into the world's. The house is `hx` by `hz` about
   its middle, its long side along x and its standing gable to the west; the barn's long side is along z, its doors to
   the south. Open, level ground with no wood on it, 100 m and more from any pack's round and 230 m from a road */
export const FARMSTEAD = {
  id: 'farmstead', x: -520, z: 350, yaw: 0.35, r: 34, name: 'The Burnt Farm',
  house: { x: -10, z: -3, hx: 4.6, hz: 3.2 }, barn: { x: 11, z: -5, hx: 4, hz: 6, top: 3.6, rise: 2.7 },
  well: { x: -2.5, z: 8.5 }, fire: { x: 1.5, z: 1.2 },
  /* the chest behind the barn, under the lean-to on its east side, its front to the north where the way in is */
  chest: { x: 16.3, z: -6.8 },
  /* who keeps it: three outlaws and one with a bow (the vale is tier 1, so no chief). [x, z, kind, the point each faces] */
  foes: [[2.2, 3.4, 'bandit', [1.5, 1.2]], [-6.5, 3.6, 'bandit', [-2, 12], true], [9.5, 4.5, 'bandit', [4, 14]], [3.5, -9.5, 'archer', [1.5, 1.2]]],
  /* where its jump-in stands: out on the grass to the south, before the gap in its fence, the whole of it ahead */
  from: { x: 9, z: 33 },
};
export function farmAt(lx, lz, F = FARMSTEAD) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [F.x + lx * c + lz * s, F.z - lx * s + lz * c]; }
/* its outlaws as the rows foes are made from (actors/foes.js, `table`): ids of place and index */
export function farmFoes(F = FARMSTEAD) {
  return F.foes.map(([lx, lz, kind, to, shield], i) => {
    const [x, z] = farmAt(lx, lz, F);
    return { id: F.id + ':' + i, kind, x, z, yaw: F.yaw + Math.atan2(-(to[0] - lx), -(to[1] - lz)), shield: !!shield, weapon: shield ? 'sword' : undefined };
  });
}

/* what the farm does to the vale's paint (world/land.js, `valePaint`, which hands in its own brushes): bare earth on the
   house's floor, the barn's, the yard about the fire and under the lean-to, as the hamlet and the den wear theirs. It
   changes no height; without it the grass stands knee high through the floors and over the chest */
export function farmPaint({ stroke, disc }, F = FARMSTEAD) {
  const P = (lx, lz) => { const [x, z] = farmAt(lx, lz, F); return { x, z }; }, h = F.house, b = F.barn;
  stroke([P(h.x - h.hx + 2.6, h.z), P(h.x + h.hx - 1.6, h.z)], 5.6, '#900000', 0.9);
  stroke([P(b.x, b.z - b.hz + 3.4), P(b.x, b.z + b.hz - 2.6)], 7, '#800000', 1.2);
  stroke([P(b.x + b.hx + 1.6, b.z - b.hz - 1), P(b.x + b.hx + 1.6, b.z + 1)], 2.6, '#900000', 0.8);
  { const [x, z] = farmAt(F.fire.x, F.fire.z, F); disc(x, z, 5.5, '#700000', 3); }
  stroke([P(h.x - 1.2, h.z + h.hz), P(F.fire.x - 2, F.fire.z + 1), P(F.well.x, F.well.z - 1.5)], 1.6, '#600000', 1.4);
}

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
const CHAR = 0x1b1714, CHAR2 = 0x262019, ASH = 0x4a4640, SOOT = 0x34302b, STONES = [0x77736a, 0x6c685f, 0x7f7a6f, 0x646058], IRON = 0x2c2c30;

/* a square timber from a to b (world points), `t` half its thickness: four sides and two ends, each face turned outward */
function beam(M, a, b, t) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
  let u = [-d[2], 0, d[0]]; const ul = Math.hypot(u[0], u[2]); u = ul < 0.05 ? [1, 0, 0] : [u[0] / ul, 0, u[2] / ul];
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const P = (e, i, j) => [e[0] + (u[0] * i + v[0] * j) * t, e[1] + (u[1] * i + v[1] * j) * t, e[2] + (u[2] * i + v[2] * j) * t];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const face = (p, q, r, s) => {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = (p[0] + r[0]) / 2 - mid[0], cy = (p[1] + r[1]) / 2 - mid[1], cz = (p[2] + r[2]) / 2 - mid[2];
    if (nx * cx + ny * cy + nz * cz >= 0) M.quad(p, q, r, s); else M.quad(s, r, q, p);
  };
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [i0, j0] = C[k], [i1, j1] = C[(k + 1) % 4]; face(P(a, i0, j0), P(a, i1, j1), P(b, i1, j1), P(b, i0, j0)); }
  face(P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)); face(P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1));
}

export function buildFarmstead(g, out, F = FARMSTEAD) {
  const M = new Mesher(3382), R = rng('farmstead'), yaw = F.yaw, W = (lx, lz) => farmAt(lx, lz, F);
  /* a point of the farm's frame in the world, `up` over its own ground */
  const G3 = (lx, lz, up = 0) => { const [x, z] = W(lx, lz); return [x, H(x, z) + up, z]; };
  const world = () => M.at(0, 0, 0);
  const timber = (a, b, t, hex = R.pick([CHAR, CHAR2])) => { world().ink(hex, SURF.wood, 0.12); beam(M, a, b, t); };

  /* a run of broken wall from (ax, az) to (bx, bz), `tops` its height piece by piece (0: fallen away there). Each piece
     stands on its own ground and goes well under it, is solid, and its top is a floor, as the watchtower's walls are */
  const wall = (ax, az, bx, bz, tops, thick = 0.27) => {
    const n = tops.length * 2, L = Math.hypot(bx - ax, bz - az), hl = L / n / 2, wy = yaw + Math.atan2(-(bz - az), bx - ax);
    for (let j = 0; j < n; j++) {
      const top = tops[j >> 1]; if (top <= 0) continue;
      /* two pieces to each height given, the second worn toward its neighbour's, so a wall's top is ragged and not a stair */
      const next = tops[Math.min(tops.length - 1, (j >> 1) + 1)], hh = Math.max(0.3, (j & 1 ? top + (next - top) * 0.4 : top) + R.range(-0.16, 0.12));
      const t = (j + 0.5) / n, lx = ax + (bx - ax) * t, lz = az + (bz - az) * t, [x, z] = W(lx, lz), y = H(x, z), burnt = hh > 1.5 ? Math.min(hh * 0.3, R.range(0.45, 0.95)) : 0, lo = hh - burnt;
      M.at(x, y, z, wy).ink(R.pick(STONES), SURF.stone, 0.14).box(0, lo / 2 - 0.45, 0, hl + 0.01, lo / 2 + 0.45, thick);
      /* the top courses, blackened where the roof burned down onto them */
      if (burnt) M.ink(R.pick([ASH, SOOT, 0x565149]), SURF.stone, 0.14).box(0, lo + burnt / 2, 0, hl + 0.01, burnt / 2, thick, 0, 1);
      Z.box(x, z, hl, thick, wy, y - 2, y + hh); Z.floor(x, z, hl, thick, wy, y + hh);
    }
  };
  /* loose stone: a few lumps about (lx, lz), the big ones solid */
  const rubble = (lx, lz, r, n) => {
    for (let i = 0; i < n; i++) {
      const a = R.range(0, 6.283), d = r * Math.sqrt(R.range(0, 1)), [x, z] = W(lx + Math.cos(a) * d, lz + Math.sin(a) * d), y = H(x, z), k = R.range(0.16, 0.5);
      M.at(x, y, z, R.range(0, 3)).ink(R.pick(STONES), SURF.stone, 0.15).box(0, k * 0.3, 0, k, k * 0.5, k * 0.7, R.range(0, 1));
      if (k > 0.42) Z.circle(x, z, k * 0.8, y - 1, y + k * 0.8);
    }
  };
  const barrel = (lx, lz, s = 1) => { const [x, y, z] = G3(lx, lz); M.at(x, y, z).ink(0x5a4028, SURF.wood).drum(0, 0, 0, 0.34 * s, 0.38 * s, 0.45 * s, 9, false).drum(0, 0.45 * s, 0, 0.38 * s, 0.33 * s, 0.45 * s, 9, true); M.ink(IRON).drum(0, 0.2 * s, 0, 0.385 * s, 0.39 * s, 0.05, 9, false).drum(0, 0.66 * s, 0, 0.385 * s, 0.375 * s, 0.05, 9, false); Z.circle(x, z, 0.4 * s, y - 1, y + 0.95 * s); };
  const crate = (lx, lz, s = 0.4, turn = 0) => { const [x, y, z] = G3(lx, lz); M.at(x, y, z, yaw + turn).ink(0x6a4a2e, SURF.wood).box(0, s, 0, s, s, s); M.ink(0x3e2c1e, SURF.wood).box(0, s * 2, 0, s * 1.03, 0.03, s * 1.03).box(0, s, s, s * 1.02, 0.05, 0.02).box(0, s, -s, s * 1.02, 0.05, 0.02); Z.box(x, z, s, s, yaw + turn, y - 1, y + s * 2); };

  // ---- the house: four walls of field stone with no roof, the west gable and its chimney still up
  {
    const h = F.house, x0 = h.x - h.hx, x1 = h.x + h.hx, z0 = h.z - h.hz, z1 = h.z + h.hz;
    wall(x0, z1, x0, z0, [2.7, 3.6, 4.6, 4.7, 3.7, 2.8]);                  /* the gable */
    wall(x0, z0, x1, z0, [2.7, 2.6, 2.7, 1.1, 2.5, 1.9, 1.1, 0.6]);        /* the back wall, a window's sill in it */
    wall(x0, z1, x1, z1, [2.6, 2.4, 0, 2.3, 1.6, 0.9, 0.5, 0]);            /* the front, its doorway to the yard */
    wall(x1, z0, x1, z1, [0.5, 0.9, 0, 0.4, 1.1, 0.7]);                    /* the east end, down */
    /* the chimney up the outside of the gable, the tallest thing on the farm; a black hearth inside */
    { const [x, y, z] = G3(x0 - 0.55, h.z); M.at(x, y, z, yaw).ink(0x6f6b61, SURF.stone, 0.14).box(0, 1.9, 0, 0.55, 2.4, 0.72).ink(0x625e55, SURF.stone, 0.14).box(0.06, 5.0, 0, 0.42, 0.75, 0.5, 0, 1).ink(0x4c4841, SURF.stone, 0.14).box(0.06, 6.3, 0, 0.42, 0.55, 0.5, 0, 1);
      M.ink(SOOT, SURF.stone, 0.1).box(0.06, 6.93, 0, 0.5, 0.09, 0.58).ink(0x0d0b0a, 0, 0).box(0.06, 7.03, 0, 0.28, 0.02, 0.32);
      M.ink(0x0f0d0c, 0, 0.02).box(0.85, 0.55, 0, 0.04, 0.6, 0.55).ink(ASH, SURF.stone, 0.1).box(1.25, 0.05, 0, 0.45, 0.07, 0.8);
      Z.box(x, z, 0.55, 0.72, yaw, y - 2, y + 7); }
    /* the door's lintel, charred and still across; and what came down of the roof, lying where it fell */
    { const a = G3(h.x - 2.4, z1, 2.25), b = G3(h.x - 0.1, z1, 2.2); timber(a, b, 0.11); }
    for (const [ax, az, ay, bx, bz, by] of [[x0 + 0.4, h.z - 1.2, 2.9, h.x + 0.6, h.z + 0.4, 0.12], [x0 + 0.5, h.z + 1.4, 2.3, h.x - 0.8, h.z + 2.2, 0.1], [h.x - 1, z0 + 0.3, 2.5, h.x + 1.8, h.z + 1.3, 0.1], [h.x + 0.5, h.z - 0.6, 0.14, x1 + 1.2, h.z + 0.3, 0.5], [h.x + 1.2, h.z + 1.5, 0.12, h.x + 3.6, h.z - 1.9, 0.14]])
      timber(G3(ax, az, ay), G3(bx, bz, by), R.range(0.08, 0.11));
    /* a few flags of the floor showing through, and the fallen east end */
    for (let i = 0; i < 9; i++) { const [x, y, z] = G3(h.x + R.range(-3.8, 2.5), h.z + R.range(-2.4, 2.4)); M.at(x, y, z, yaw + R.range(-0.1, 0.1)).ink(R.pick([0x6f6b62, 0x625e56]), SURF.slab, 0.12).box(0, 0.0, 0, R.range(0.4, 0.7), 0.05, R.range(0.35, 0.6)); }
    rubble(x1 + 0.6, h.z, 2.6, 16); rubble(h.x + 2.6, z1 + 0.8, 1.6, 7); rubble(x0 + 1.5, z0 - 0.9, 1.2, 4);
  }

  // ---- the barn: its frame, burned black, on a low sill of stone; two trusses of the roof still up, the rest down
  {
    const b = F.barn, zs = [-6, -2, 2, 6];
    let base = -1e9; for (const sx of [-1, 1]) for (const dz of zs) { const [x, z] = W(b.x + sx * b.hx, b.z + dz); base = Math.max(base, H(x, z)); }
    const top = base + b.top, at = (lx, y, lz) => { const [x, z] = W(b.x + lx, b.z + lz); return [x, y, z]; };
    /* the sill, open at the south end for the doors */
    wall(b.x - b.hx, b.z - b.hz, b.x - b.hx, b.z + b.hz, [0.5, 0.45, 0.5, 0.4, 0.45, 0.5, 0.4, 0.45], 0.24);
    wall(b.x + b.hx, b.z - b.hz, b.x + b.hx, b.z + b.hz, [0.5, 0.5, 0.45, 0.5, 0.4, 0.5, 0.45, 0.35], 0.24);
    wall(b.x - b.hx, b.z - b.hz, b.x + b.hx, b.z - b.hz, [0.5, 0.45, 0.5, 0.45, 0.4, 0.5], 0.24);
    wall(b.x - b.hx, b.z + b.hz, b.x + b.hx, b.z + b.hz, [0.45, 0, 0, 0, 0, 0.4], 0.24);
    /* eight posts: how much of each is left, by side (west, east) and bay from the north */
    const left = { '-1': [1, 1, 1, 0.42], 1: [1, 1, 0.8, 0.3] };
    for (const sx of [-1, 1]) zs.forEach((dz, i) => {
      const k = left[sx][i], [x, z] = W(b.x + sx * b.hx, b.z + dz), y = H(x, z), lean = k < 1 ? R.range(-0.25, 0.25) : 0;
      timber([x, y - 0.3, z], [x + lean, y + (top - y) * k, z + lean * 0.6], 0.13); Z.circle(x, z, 0.18, y - 1, y + (top - y) * k);
    });
    /* the plates along the tops of the posts that stand, a tie across each truss, and the rafters up to the ridge */
    timber(at(-b.hx, top, -6.3), at(-b.hx, top, 2.6), 0.12); timber(at(b.hx, top, -6.3), at(b.hx, top - 0.05, -1.4), 0.12);
    for (const dz of [-6, -2]) {
      timber(at(-b.hx - 0.35, top + 0.14, dz), at(b.hx + 0.35, top + 0.14, dz), 0.12);
      for (const sx of [-1, 1]) timber(at(sx * (b.hx + 0.45), top + 0.05, dz), at(0, top + b.rise, dz), 0.1);
      timber(at(0, top + 0.2, dz), at(0, top + b.rise - 0.1, dz), 0.08);       /* the king post */
    }
    timber(at(-b.hx - 0.4, top + 0.05, -4), at(0, top + b.rise, -4), 0.07); timber(at(b.hx + 0.4, top + 0.05, -4.1), at(0, top + b.rise, -4), 0.07);
    timber(at(0, top + b.rise + 0.06, -6.5), at(0.1, top + b.rise + 0.02, -0.4), 0.09);   /* the ridge, broken off short */
    /* the third truss half down: its tie hangs from the west post to the floor, a rafter with it */
    { const [fx, fz] = W(b.x + 2.2, b.z + 2.6), fy = H(fx, fz); timber(at(-b.hx, top + 0.1, 2), [fx, fy + 0.15, fz], 0.11); }
    { const [fx, fz] = W(b.x + 0.8, b.z + 0.6), fy = H(fx, fz); timber(at(-b.hx - 0.2, top - 0.1, 2.3), [fx, fy + 0.12, fz], 0.09); }
    for (const [ax, az, bx, bz] of [[-2.6, -3.4, 1.9, -1.2], [-1, 3.6, 3.1, 4.9], [-3, 4.4, -0.4, 1.4], [1.2, -4.6, 3.2, -2.4]]) timber(G3(b.x + ax, b.z + az, 0.12), G3(b.x + bx, b.z + bz, R.range(0.12, 0.5)), R.range(0.08, 0.11));
    /* boards still on the east side, in the two bays the lean-to stood against: what hides the chest from the yard */
    for (let dz = -5.82; dz < 1.9; dz += 0.36) {
      if (R.chance(0.14)) continue;
      const [x, z] = W(b.x + b.hx + 0.14, b.z + dz), y = H(x, z), hh = R.range(1.9, 2.9);
      M.at(x, y, z, yaw).ink(R.pick([CHAR, CHAR2, 0x2e261e]), SURF.wood, 0.12).box(0, hh / 2 + 0.2, 0, 0.03, hh / 2, 0.16, R.range(-0.03, 0.03));
    }
    { const [x, z] = W(b.x + b.hx + 0.14, b.z - 2), y = H(x, z); Z.box(x, z, 0.1, 4, yaw, y - 1, y + 2.4); }
    /* the lean-to behind: five of its rafters still lean from the barn's side to the grass, and under them the outlaws'
       store. Its south end is shut by barrels and a crate, so the way in is round the north end of the barn */
    for (const dz of [-5.6, -4.3, -3.1, -1.7, -0.4]) { const [fx, fz] = W(b.x + b.hx + 3.3 + R.range(-0.2, 0.2), b.z + dz + R.range(-0.2, 0.2)); timber(at(b.hx + 0.2, base + 2.9, dz), [fx, H(fx, fz) - 0.1, fz], 0.07); }
    timber(G3(b.x + b.hx + 2.35, b.z - 6, 0.85), G3(b.x + b.hx + 2.3, b.z + 0.1, 0.8), 0.06);   /* the purlin they rest on */
    for (const dz of [-6, -3, 0.1]) { const [x, y, z] = G3(b.x + b.hx + 2.35, b.z + dz); timber([x, y - 0.2, z], [x, y + 0.8, z], 0.07); Z.circle(x, z, 0.12, y - 1, y + 0.85); }
    barrel(b.x + b.hx + 0.9, b.z + 0.9); barrel(b.x + b.hx + 1.75, b.z + 0.7, 0.9); crate(b.x + b.hx + 1.2, b.z - 0.1, 0.36, 0.3); crate(b.x + b.hx + 2.05, b.z - 0.3, 0.3, -0.2);
    { const c = F.chest, [x, z] = W(c.x, c.z); out.chests.push({ id: F.id, x, z, yaw, reach: 2 });   /* behind its fight: filled by the rule (game/loot.js) */ }
  }

  // ---- the well: a ring of stone, two posts and a windlass, a bucket on the rim
  {
    const [x, y, z] = G3(F.well.x, F.well.z);
    M.at(x, y, z, yaw).ink(0x77736a, SURF.stone, 0.14).drum(0, -0.4, 0, 1.02, 0.95, 1.25, 12, false);
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * 6.283, a1 = (i + 1) / 12 * 6.283, P = (a, r) => [Math.cos(a) * r, 0.85, Math.sin(a) * r]; M.ink(R.pick(STONES), SURF.stone, 0.12).quad(P(a1, 0.95), P(a0, 0.95), P(a0, 0.66), P(a1, 0.66)); M.ink(0x4c4a44, SURF.stone, 0.1).quad(P(a0, 0.66), [Math.cos(a0) * 0.66, -0.9, Math.sin(a0) * 0.66], [Math.cos(a1) * 0.66, -0.9, Math.sin(a1) * 0.66], P(a1, 0.66), 1, 0.15, 0.15, 1); }
    M.ink(0x07090a, 0, 0).drum(0, -0.92, 0, 0.66, 0.66, 0.02, 12, true);
    M.ink(0x3e2c1e, SURF.wood).box(-1.12, 1.1, 0, 0.08, 1.2, 0.08).box(1.12, 1.1, 0, 0.08, 1.2, 0.08).log(0, 1.95, 0, 0.07, 1.3, 7, 0).ink(0x8a7a58, 0, 0.1).log(0, 1.95, 0, 0.1, 0.3, 7, 0).box(0.1, 1.45, 0.1, 0.012, 0.5, 0.012);
    M.ink(0x5a4028, SURF.wood).drum(0.62, 0.85, 0.5, 0.15, 0.19, 0.3, 8, false).ink(0x15120f, 0, 0).drum(0.62, 1.1, 0.5, 0.17, 0.17, 0.01, 8, true);
    Z.circle(x, z, 1.02, y - 2, y + 0.85); Z.floor(x, z, 0.7, 0.7, yaw, y + 0.85);
    for (const sx of [-1, 1]) { const [px, pz] = W(F.well.x + sx * 1.12, F.well.z); Z.circle(px, pz, 0.12, y - 1, y + 2.3); }
  }

  // ---- the yard: their fire, lit, with a log to sit on, bedrolls, and what they eat and drink from
  {
    const [x, y, z] = G3(F.fire.x, F.fire.z);
    M.at(x, y, z).ink(0x5f5b52, SURF.stone); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.14, 0.12, 0.11, a); }
    M.ink(0x2a1a10, SURF.wood).log(0, 0.16, 0, 0.07, 0.45, 6, 0.5).log(0, 0.2, 0, 0.07, 0.45, 6, 2.1).log(0, 0.24, 0, 0.06, 0.4, 6, 3.6); M.ink(0xff8030, SURF.ember, 0).box(0, 0.1, 0, 0.3, 0.06, 0.3, 0.4, 1);
    out.fires.push({ x, y: y + 0.25, z, r: 1 }); out.smokes.push({ x, y: y + 0.7, z, k: 1 }); Z.circle(x, z, 0.6, y - 1, y + 0.5);
    { const [lx, ly, lz] = G3(F.fire.x - 1.9, F.fire.z + 0.6); M.at(lx, ly, lz, yaw + 1.2).ink(0x4a3a2a, SURF.wood, 0.1).log(0, 0.22, 0, 0.22, 1.1, 8, 0); Z.box(lx, lz, 1.1, 0.22, yaw + 1.2, ly - 1, ly + 0.44); }
    for (const [bx, bz, t, hex] of [[F.fire.x + 1.4, F.fire.z - 1.9, 0.5, 0x6a5a40], [F.fire.x + 2.4, F.fire.z + 0.9, -0.9, 0x5c4a3a], [F.fire.x - 0.6, F.fire.z - 2.4, 1.4, 0x5a5540]]) {
      const [px, py, pz] = G3(bx, bz); M.at(px, py, pz, yaw + t).ink(hex, SURF.cloth, 0.1).box(0, 0.04, 0, 0.36, 0.04, 0.95).ink(0x7a6a50, SURF.cloth, 0.1).log(0, 0.12, -0.85, 0.12, 0.34, 7, 0);
    }
    crate(F.fire.x + 3.4, F.fire.z - 1.2, 0.38, 0.4); barrel(F.fire.x + 3.9, F.fire.z - 0.1, 0.9);
  }

  // ---- round about: the orchard's trees, burned to black poles, and what is left of the yard's fence
  for (const [lx, lz, hh] of [[-21, 9, 4.6], [-25, 2, 3.4], [-17, 15, 3.9], [-9, 17, 2.6], [22, 9, 4.2], [-22, -9, 3.1]]) {
    const [x, y, z] = G3(lx, lz), a = R.range(0, 6.283), lean = 0.35;
    M.at(x, y, z, a).ink(R.pick([CHAR, CHAR2]), SURF.wood, 0.14).drum(0, -0.3, 0, 0.26, 0.17, hh * 0.55 + 0.3, 7, false);
    timber([x, y + hh * 0.55 - 0.05, z], [x + Math.cos(a) * lean, y + hh, z + Math.sin(a) * lean], 0.1);
    for (const [k, len, up] of [[0.5, 1.5, 0.9], [0.72, 1.1, 0.7], [0.9, 0.7, 0.5]]) { const b = a + R.range(1, 5.2), by = y + hh * k; timber([x + Math.cos(a) * lean * Math.max(0, k - 0.55) * 2, by, z + Math.sin(a) * lean * Math.max(0, k - 0.55) * 2], [x + Math.cos(b) * len, by + up, z + Math.sin(b) * len], 0.045); }
    Z.circle(x, z, 0.3, y - 1, y + hh * 0.6);
  }
  for (const [ax, az, bx, bz, gaps] of [[-16, 12, 6, 15, [2, 5, 6]], [12, 12, 24, 6, [1, 4]], [-17, 11, -19, -8, [3, 4, 7]]]) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 2.1), post = (i) => G3(ax + (bx - ax) * i / n, az + (bz - az) * i / n);
    for (let i = 0; i <= n; i++) {
      const p = post(i), gone = gaps.includes(i), hh = gone ? R.range(0.25, 0.55) : 1.05;
      timber([p[0], p[1] - 0.2, p[2]], [p[0] + (gone ? R.range(-0.1, 0.1) : 0), p[1] + hh, p[2]], 0.055, gone ? CHAR : 0x3a2c20); Z.circle(p[0], p[2], 0.1, p[1] - 1, p[1] + hh);
      if (i < n && !gone && !gaps.includes(i + 1)) { const q = post(i + 1); timber([p[0], p[1] + 0.85, p[2]], [q[0], q[1] + 0.85, q[2]], 0.035, 0x3a2c20); timber([p[0], p[1] + 0.48, p[2]], [q[0], q[1] + 0.48, q[2]], 0.035, 0x3a2c20); Z.wall(p[0], p[2], q[0], q[2], 0.16, Math.min(p[1], q[1]) - 1, Math.max(p[1], q[1]) + 0.95); }
      else if (i < n && !gone) { const q = post(i + 1); timber([p[0], p[1] + 0.85, p[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.06, (p[2] + q[2]) / 2], 0.035, CHAR2); }   /* a rail fallen at one end */
    }
  }
  g.add(M.mesh('farmstead'));
}
