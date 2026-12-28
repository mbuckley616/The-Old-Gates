/* global THREE */
// Thorngate (Session 3482; the map's place 7, docs/regions/deepwood-road.md): the small walled post where the road goes
// into the old wood. Canon (docs/lore_canon.md): thinly kept, three guards where six used to be, a thornbush grown over
// its gate that nobody trims "because doing so would feel like an admission that things are getting worse".
/* What is here, on ground brought level (`thornLand`, a yard 34 m by 31 m; the Deepwood's land is told of it by the one
   call at the foot of world/deepwood.js, `thorngate`):
     the north wall   stone, 4.6 m, a parapet on its north side; the gate in it stands on the road with its two leaves
                      swung open into the yard, and over it the thornbush, as wide as the gate's block and half as tall
                      again, hanging down both faces. The wall's walk is choked by it: the watch is kept east of it
     the platform     in the north-east corner, up a stone stair along the wall: the view up the road into the trees,
                      and the beacon's iron basket on its post, laid with wood and never lit
     the guardroom    west of the gate, a room to walk into: a hearth with a fire, one bed, a table. `THORN.rest` is
                      where a rest would be taken (the bed and the hearth), for whoever makes it one: nothing is hooked
     the barracks     south of it, a room to walk into: six beds, three made up and three stripped to the slats
     the shop         a booth against the east wall, its counter's shutter down
     the stable       two stalls, straw, a manger and nobody
     the notice board by the south way in: nails, and nothing to read
   South of the wall the wood is thinned and no great tree stands (`thornClear`, `great`): open and light. North of it the
   great trees stand thick from 24 m of the road at once, where the wood's own rule thins them for 75 m from it.
   A faint path leaves the road 12 m north of the gate and goes west, toward the troll's lair (world/lair.js): its first
   hundred metres are worn on the ground and marked by a stake and two small cairns.
   Three guards and their warden stand here as bodies only, in the Crown's kit (actors/folk.js, `LOOKS.guard` and
   `captain`): no name, no line, a nod to one who comes close. By day one keeps the gate, one the south way and one the
   yard, the warden at the guardroom's door; by night one is on the platform, the warden at his fire, and two are abed
   (unseen). Every size is a first guess, and nothing here is named on the screen but the place. */
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { Mesher, SURF } from './kit.js';
import { smooth, lerp, fbm, rng, spline, distToPath, dampAngle } from '../core/util.js';
import { giantAt } from './greatwood.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';
import { LOOKS } from '../actors/folk.js';

/* `gx`: the road's line through the gate. `zn`, `zs`: the middle of the north and the south wall. `x0`, `x1`: the inner
   faces of the west and the east wall. `level`: the yard. `wall`: the north wall's height, the others', the south one's */
export const THORN = {
  x: -170.4, z: -430, gx: -170.4, zn: -446, zs: -414, x0: -187.4, x1: -153.4, level: 167.8, wall: [4.6, 3.4, 1.3], gate: [2.4, 2.7, 3.9], south: [-168.2, 4.2],
  name: 'Thorngate',
  /* where a rest would be taken: beside the guardroom's bed, facing its hearth */
  rest: { bed: [-185.3, -443.3], hearth: [-182.1, -438.4], at: [-182.6, -441.6, Math.PI] },
  /* where the jump-ins stand: on the road south of it, and inside by the guardroom's door, facing the gate */
  road: [-167.4, -408.5, 0], yard: [-173.6, -436.2, 0],
  platform: [-155.6, -443.6],
};
mapMark('deepwood', THORN.name, THORN.x, THORN.z, 'post', { side: 'w', at: 'at Thorngate', near: 60 });   /* on the Deepwood's map (world/mapmarks.js; Session 3492) */
const T = THORN, L = T.level;
/* the faint path to the lair: from the road north of the gate, west */
const PATH = [[-170.2, -458], [-182, -463.5], [-198, -466], [-216, -470.5], [-236, -474], [-254, -480], [-270, -484.5]];
export const LAIR_PATH = spline(PATH, 3);

// ---- the land: level under the post, and the wood's own again `blend` metres out
const FLAT = { x0: T.x0 - 3.2, x1: T.x1 + 3.2, z0: T.zn - 3.6, z1: T.zs + 3.2, blend: 17 };
const outside = (x, z) => Math.hypot(Math.max(FLAT.x0 - x, 0, x - FLAT.x1), Math.max(FLAT.z0 - z, 0, z - FLAT.z1));
export function thornLand(h, x, z) {
  if (x < FLAT.x0 - FLAT.blend || x > FLAT.x1 + FLAT.blend || z < FLAT.z0 - FLAT.blend || z > FLAT.z1 + FLAT.blend) return h;
  const d = outside(x, z); return d >= FLAT.blend ? h : lerp(L, h, smooth(0, FLAT.blend, d));
}
/* how much of the wood's small trees is left at a place, 0..1: none in the yard or hard by its walls, a third of them
   for a hundred metres south of the wall (the open wood), and none on the lair's path */
export function thornClear(x, z) {
  const dx = x - T.x, dz = z - T.z; if (Math.abs(dx) > 300 || Math.abs(dz) > 300) return 1;
  let k = smooth(4, 9, outside(x, z) + 3.2);
  if (k > 0) { const south = smooth(T.zn - 14, T.zn + 4, z), d = Math.hypot(dx, dz); k *= 1 - south * 0.68 * smooth(135, 75, d); }
  if (k > 0 && x < -168 && x > -276 && z < -452 && z > -492) k *= smooth(1.6, 4, distToPath(LAIR_PATH, x, z)[0]);
  /* and north of the wall the wood is thicker than anywhere: the road goes into it as into a door */
  return k * (1 + 0.6 * dark(x, z));
}
/* 0..1, the dark wood north of the wall: from the wall itself, for 150 m about the road */
function dark(x, z) {
  const dx = x - T.x, dz = z - T.z; if (Math.abs(dx) > 190 || Math.abs(dz) > 190) return 0;
  return smooth(T.zn + 1, T.zn - 5, z) * smooth(185, 125, Math.hypot(dx, dz));
}
/* there its small trees are mostly pines, dark all the year, in drifts with the wood's own between */
const pinesAt = (x, z) => dark(x, z) > 0.5 && fbm(x * 0.021 + 7, z * 0.021, 2, 3482) > -0.22;
/* the great trees about it (the Deepwood's `flora.great`, which this wraps): none south of the wall for 120 m, none on
   the post or the lair's path; and north of the wall, for 150 m, the wood's own rule asked again as if this were the
   deepest of the wood and with the road counted further off than it is: none nearer the road than its 24 m, and from
   29 m as many as stand anywhere (the wood's own rule thins them to 75 m). Everything else that rule keeps (jump-ins,
   packs' rounds, enemies' places, camps) it still keeps */
let road = null;
function great(g0, x, z, def) {
  const dx = x - T.x, dz = z - T.z; if (Math.abs(dx) > 190 || Math.abs(dz) > 190) return g0;
  const d = Math.hypot(dx, dz), north = smooth(T.zn - 5, T.zn - 13, z);
  let g = g0 * Math.max(north, smooth(95, 135, d));
  if (north > 0 && d < 175) {
    road = road || def.roads.main.filter((p) => p.z < T.zn + 30 && p.z > T.zn - 230);
    const r = distToPath(road, x, z)[0], near = giantAt(x, z, 240, 24 + (r - 24) * 10, 1e9, 1e9, def.packs, def.foes) * 1.02;
    /* and no thinner ground between the stands here: where one may stand, one does */
    g = Math.max(g, Math.min(1, near * 8) * north * smooth(175, 120, d));
  }
  if (g > 0) g *= smooth(4.5, 8, outside(x, z)) * (x < -168 && x > -276 && z < -450 && z > -494 ? smooth(4, 7.5, distToPath(LAIR_PATH, x, z)[0]) : 1);
  return g;
}

// ---- what it is made of
const C = { stone: 0x7f7b70, stoneD: 0x5f5c55, stoneL: 0x8e897c, cap: 0x6c695f, wood: 0x6a4a2e, woodD: 0x4a3320, woodG: 0x6e675a, slate: 0x4c4e55, iron: 0x2c2c30, crimson: 0x8c1d19, hay: 0xb99a48, wool: 0x7d7566, linen: 0xc9bfa6, earth: 0x4f4336, thatch: 0x857247, thatchEnd: 0x5a4c2e };
const BUSH = [0x3a5626, 0x47682c, 0x547a34, 0x33502a, 0x415e28, 0x5d8238], BUSH_IN = [0x1f3018, 0x263a1c, 0x2a4220], BUSH_OLD = [0x6e6230, 0x7a5a2c, 0x5c5a2a], STEM = [0x4a3a2a, 0x3c2e22, 0x56432f];

let M = null, Z = null;
/* a block by its corners, drawn; and made solid */
const blk = (x0, x1, y0, y1, z0, z1, foot = 0.86, skip = 0) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, foot, skip);
const sol = (x0, x1, z0, z1, y0, y1) => Z.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1);
const both = (x0, x1, y0, y1, z0, z1, foot) => { blk(x0, x1, y0, y1, z0, z1, foot); sol(x0, x1, z0, z1, y0, y1); };
/* a top to stand on, for one who comes down on a thing: a solid with none throws a body aside */
const top = (x0, x1, z0, z1, y) => Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y);

/* a lump of leaf: an icosahedron pushed about, each face a green of its own, darker underneath; `sway` moves it in wind */
const ICO = new THREE.IcosahedronGeometry(1, 1).toNonIndexed().attributes.position.array;
function clump(R, x, y, z, sx, sy, sz, tones = BUSH, spike = 0) {
  const seed = Math.floor(R() * 1000), vs = [];
  for (let i = 0; i < ICO.length; i += 3) { const vx = ICO[i], vy = ICO[i + 1], vz = ICO[i + 2], d = 1 + fbm(vx * 1.7 + seed, vy * 1.7 + vz * 2.1, 2, seed) * 0.5; vs.push([x + vx * d * sx, y + vy * d * sy, z + vz * d * sz]); }
  for (let i = 0; i < vs.length; i += 3) {
    const a = vs[i], b = vs[i + 1], c = vs[i + 2], up = ((a[1] + b[1] + c[1]) / 3 - y) / sy, k = 0.62 + 0.38 * Math.min(1, Math.max(0, up * 0.6 + 0.55));
    M.ink(R.pick(tones), SURF.plain, 0.16);
    if (!spike) { M.tri(a, b, c, k, k, k); continue; }
    /* a thorn bush is not a smooth thing: each face is drawn out to a point, paler at its tip */
    const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3, dx = (mx - x) / sx, dy = (my - y) / sy, dz = (mz - z) / sz, dl = Math.hypot(dx, dy, dz) || 1, s = spike * R.range(0.5, 1.5) / dl;
    const tip = [mx + dx * s, my + dy * s + spike * 0.15, mz + dz * s], kt = Math.min(1.25, k + 0.3);
    M.tri(a, b, tip, k, k, kt).tri(b, c, tip, k, k, kt).tri(c, a, tip, k, k, kt);
  }
}
/* a thorn stem from a to b, as thick as `r`: a bent rod of three faces, with spurs */
function stem(R, a, b, r, spurs = 3) {
  const n = 4, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * 0.35; pts.push([lerp(a[0], b[0], t) + R.range(-w, w), lerp(a[1], b[1], t) + R.range(-w, w) * 0.5, lerp(a[2], b[2], t) + R.range(-w, w)]); }
  M.ink(R.pick(STEM), SURF.wood, 0.12);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[i + 1], rr = r * (1 - 0.5 * i / n);
    for (let k = 0; k < 3; k++) { const up = q[1] >= p[1] ? 1 : -1, a0 = up * k / 3 * 6.283, a1 = up * (k + 1) / 3 * 6.283; M.quad([p[0] + Math.cos(a1) * rr, p[1], p[2] + Math.sin(a1) * rr], [p[0] + Math.cos(a0) * rr, p[1], p[2] + Math.sin(a0) * rr], [q[0] + Math.cos(a0) * rr * 0.8, q[1], q[2] + Math.sin(a0) * rr * 0.8], [q[0] + Math.cos(a1) * rr * 0.8, q[1], q[2] + Math.sin(a1) * rr * 0.8]); }
    if (i < spurs) { const s = R.range(0.5, 1.1), dx = R.range(-1, 1), dz = R.range(-1, 1); M.tri([q[0] - 0.03, q[1], q[2]], [q[0] + 0.03, q[1], q[2]], [q[0] + dx * s, q[1] + R.range(0.1, 0.5), q[2] + dz * s]); M.tri([q[0] + 0.03, q[1], q[2]], [q[0] - 0.03, q[1], q[2]], [q[0] + dx * s, q[1] + R.range(0.1, 0.5), q[2] + dz * s]); }
  }
}

/* a bed against a wall, its head to the west: a frame, and either a tick, a blanket and a pillow, or the bare slats and a
   rolled tick at its foot */
function bed(x, z, made) {
  const y = L + 0.06;
  M.ink(C.woodD, SURF.wood).box(x + 0.02, y + 0.55, z, 0.04, 0.5, 0.46).box(x + 1.98, y + 0.36, z, 0.04, 0.32, 0.46);
  M.ink(C.wood, SURF.wood).box(x + 1, y + 0.36, z - 0.44, 0.96, 0.07, 0.03).box(x + 1, y + 0.36, z + 0.44, 0.96, 0.07, 0.03);
  if (made) {
    M.ink(C.linen, SURF.cloth, 0.05).box(x + 1, y + 0.47, z, 0.94, 0.08, 0.41, 0, 0.9);
    M.ink(C.crimson, SURF.cloth, 0.1).box(x + 1.22, y + 0.52, z, 0.7, 0.05, 0.43, 0, 0.9); M.ink(C.linen, SURF.cloth, 0.04).box(x + 0.3, y + 0.59, z, 0.18, 0.06, 0.3, 0, 0.95);
  } else {
    for (let i = 0; i < 6; i++) M.ink(C.woodG, SURF.wood, 0.14).box(x + 0.25 + i * 0.3, y + 0.38, z, 0.07, 0.02, 0.41);
    M.ink(C.hay, SURF.cloth, 0.12).log(x + 1.7, y + 0.56, z, 0.16, 0.38, 7, Math.PI / 2);
  }
  sol(x, x + 2, z - 0.47, z + 0.47, y - 1, y + (made ? 0.56 : 0.42)); top(x, x + 2, z - 0.47, z + 0.47, y + (made ? 0.56 : 0.42));
  /* a foot-locker for each */
  M.ink(made ? C.wood : C.woodG, SURF.wood).box(x + 2.42, y + 0.2, z, 0.22, 0.2, 0.36); M.ink(C.iron).box(x + 2.42, y + 0.3, z, 0.23, 0.02, 0.37);
  sol(x + 2.2, x + 2.64, z - 0.36, z + 0.36, y - 1, y + 0.4); top(x + 2.2, x + 2.64, z - 0.36, z + 0.36, y + 0.4);
}
/* a lantern hung on an iron bracket: a glow by day, a light and a halo by night (`out.fires` with `ring`, which is lit
   and throws no flame; `out.lamps`) */
function lantern(out, x, y, z, dx, dz) {
  M.ink(C.iron).box(x - dx * 0.2, y + 0.34, z - dz * 0.2, 0.03 + Math.abs(dx) * 0.2, 0.025, 0.03 + Math.abs(dz) * 0.2).box(x, y + 0.24, z, 0.012, 0.1, 0.012);
  M.ink(C.iron).box(x, y + 0.14, z, 0.085, 0.012, 0.085).box(x, y - 0.13, z, 0.085, 0.012, 0.085);
  M.ink(0xffb060, SURF.ember, 0).box(x, y, z, 0.065, 0.12, 0.065, 0, 1);
  out.lamps.push({ x, y, z }); out.fires.push({ x, y: y - 0.4, z, r: 0.75, ring: true, color: [1.0, 0.6, 0.26] });
}
/* a room of stone with a slate roof: walls `t` thick to `h`, a doorway `door` = [side, at, half-width] left open, a floor
   of flags, a roof whose ridge runs the long way. Its walls are solid and its floor a floor */
function room(x0, x1, z0, z1, h, door, opt = {}) {
  const t = 0.42, y0 = L - 3, y1 = L + h, dh = 2.15, [side, at, dw] = door;
  const withDoor = (s, a0, a1, fixed0, fixed1) => {
    /* the wall on side `s`, from a0 to a1 along it, between fixed0 and fixed1 across it */
    const horiz = s === 'n' || s === 's';
    const W = (a, b, ya = y0, yb = y1, solid = true) => { M.ink(C.stone, SURF.stone, 0.1); if (horiz) { blk(a, b, ya, yb, fixed0, fixed1); if (solid) sol(a, b, fixed0, fixed1, ya, yb); } else { blk(fixed0, fixed1, ya, yb, a, b); if (solid) sol(fixed0, fixed1, a, b, ya, yb); } };
    if (s !== side) { W(a0, a1); return; }
    W(a0, at - dw); W(at + dw, a1); W(at - dw, at + dw, L + dh, y1); W(at - dw, at + dw, y0, L + 0.04, false);
    /* the frame: two posts and a lintel of oak */
    M.ink(C.woodD, SURF.wood);
    for (const e of [at - dw - 0.02, at + dw + 0.02]) { if (horiz) blk(e - 0.07, e + 0.07, L, L + dh, fixed0 - 0.03, fixed1 + 0.03); else blk(fixed0 - 0.03, fixed1 + 0.03, L, L + dh, e - 0.07, e + 0.07); }
    if (horiz) blk(at - dw - 0.1, at + dw + 0.1, L + dh, L + dh + 0.16, fixed0 - 0.04, fixed1 + 0.04); else blk(fixed0 - 0.04, fixed1 + 0.04, L + dh, L + dh + 0.16, at - dw - 0.1, at + dw + 0.1);
  };
  withDoor('n', x0, x1, z0, z0 + t); withDoor('s', x0, x1, z1 - t, z1); withDoor('w', z0 + t, z1 - t, x0, x0 + t); withDoor('e', z0 + t, z1 - t, x1 - t, x1);
  /* the floor: flags, a hand over the yard */
  M.ink(0x6b675e, SURF.slab, 0.1).box((x0 + x1) / 2, L + 0.03, (z0 + z1) / 2, (x1 - x0) / 2 - t, 0.03, (z1 - z0) / 2 - t, 0, 1);
  Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, L + 0.06);
  /* the roof: its ridge the long way, gables of stone under its ends, open underneath to the rafters */
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, long = x1 - x0 >= z1 - z0, hl = (long ? x1 - x0 : z1 - z0) / 2, hs = (long ? z1 - z0 : x1 - x0) / 2, rise = opt.rise || hs * 0.72, yaw = long ? 0 : Math.PI / 2;
  M.at(cx, 0, cz, yaw);
  M.ink(opt.thatch ? C.thatch : C.slate, opt.thatch ? SURF.thatch : SURF.plain, 0.12).roof(0, y1 - 0.02, 0, hl + 0.35, hs + 0.45, rise + 0.28, 0, opt.thatch ? C.thatchEnd : 0x3a3c42, 0.16, [hl - t, hs - t]);
  { /* its underside, seen from the room: boards on the rafters */
    const ye = y1 - 0.1, yr = y1 + rise + 0.2, he = hs + 0.45, U = (x, y, z) => [x, y, z];
    M.ink(0x3e2e20, SURF.wood, 0.14).quad(U(-hl, ye, -he), U(hl, ye, -he), U(hl, yr, 0), U(-hl, yr, 0), 0.75, 0.75, 0.55, 0.55).quad(U(hl, ye, he), U(-hl, ye, he), U(-hl, yr, 0), U(hl, yr, 0), 0.75, 0.75, 0.55, 0.55);
  }
  M.ink(C.stone, SURF.stone, 0.1).gable(-hl + 0.02, y1, 0, hs, rise, 0, -1).gable(hl - 0.02, y1, 0, hs, rise, 0, 1).gable(-hl + t, y1 - 0.1, 0, hs + 0.45, rise + 0.3, 0, 1).gable(hl - t, y1 - 0.1, 0, hs + 0.45, rise + 0.3, 0, -1);
  /* tie beams, seen from inside */
  M.ink(C.woodD, SURF.wood); for (let i = 1; i < Math.round(hl / 1.4); i++) { const u = -hl + i * (2 * hl) / Math.round(hl / 1.4); M.box(u, y1 - 0.02, 0, 0.07, 0.08, hs); }
  M.at(0, 0, 0, 0);
  /* a roof to stand on, for one who comes down on it: in two slopes */
  for (const sgn of [-1, 1]) {
    const f = Z.floor(cx + (long ? 0 : sgn * hs / 2), cz + (long ? sgn * hs / 2 : 0), long ? hl + 0.35 : hs / 2 + 0.22, long ? hs / 2 + 0.22 : hl + 0.35, 0, (lx, lz) => y1 + rise * (1 - Math.abs((long ? lz : lx) + sgn * hs / 2) / hs), true);
    void f;
  }
  return { y1, rise };
}

function* build(g, zone) {
  M = new Mesher(3482); Z = zone;
  const R = rng('thorngate'), out = { fires: [], lamps: [], smokes: [], spots: [], chests: [] };
  const [HN, HW, HS] = T.wall, [gw, , arch] = T.gate, gx = T.gx, zn = T.zn, zs = T.zs, x0 = T.x0, x1 = T.x1, deep = L - 3.2;
  M.at(0, 0, 0, 0);

  // ---- the north wall, either side of the gate's block, with its parapet and merlons on the wood's side
  const BLOCK = 4.6;   /* the gate's block: half its width; it stands a little proud of the wall and higher */
  for (const [a, b] of [[x0 - 0.9, gx - BLOCK], [gx + BLOCK, x1 + 0.9]]) {
    M.ink(C.stone, SURF.stone, 0.1); both(a, b, deep, L + HN, zn - 0.8, zn + 0.8);
    M.ink(C.cap, SURF.stone, 0.08); both(a, b, L + HN, L + HN + 1.0, zn - 0.8, zn - 0.4);
    for (let x = a + 0.7; x < b - 0.6; x += 1.9) { M.ink(C.stone, SURF.stone, 0.1); both(x - 0.5, x + 0.5, L + HN + 1.0, L + HN + 1.7, zn - 0.8, zn - 0.4); }
    /* the walk on its top */
    Z.floor((a + b) / 2, zn + 0.2, (b - a) / 2, 0.6, 0, L + HN);
    M.ink(C.stoneD, SURF.slab, 0.08).box((a + b) / 2, L + HN + 0.01, zn + 0.2, (b - a) / 2, 0.012, 0.6, 0, 1);
  }
  // ---- the gate's block: two piers and an arch, the passage 4.8 m wide and open
  {
    const z0 = zn - 1.15, z1 = zn + 1.0, crown = L + 6.1;
    M.ink(C.stoneL, SURF.stone, 0.1);
    for (const s of [-1, 1]) { const a = gx + s * gw, b = gx + s * BLOCK; both(Math.min(a, b), Math.max(a, b), deep, crown, z0, z1); }
    /* over the passage: the wall above the arch, face by face, and the arch's underside */
    const N = 12, spring = L + T.gate[1], rise = arch - T.gate[1], ax = (i) => gx - gw + (2 * gw) * i / N, ay = (i) => spring + rise * Math.sin(Math.PI * i / N);
    for (let i = 0; i < N; i++) {
      const xa = ax(i), xb = ax(i + 1), ya = ay(i), yb = ay(i + 1);
      M.ink(C.stoneL, SURF.stone, 0.1).quad([xa, ya, z0], [xa, crown, z0], [xb, crown, z0], [xb, yb, z0]).quad([xb, yb, z1], [xb, crown, z1], [xa, crown, z1], [xa, ya, z1]);
      M.ink(C.stoneD, SURF.stone, 0.1).quad([xa, ya, z1], [xa, ya, z0], [xb, yb, z0], [xb, yb, z1], 0.6, 0.6, 0.6, 0.6);
      /* the arch's ring of cut stones, proud of both faces */
      const o = 0.42, xo = (i2) => gx + (ax(i2) - gx) * (1 + o / gw), yo = (i2) => ay(i2) + o;
      M.ink(i % 2 ? C.cap : C.stoneL, SURF.block, 0.06).quad([xa, ya, z0 - 0.05], [xo(i), yo(i), z0 - 0.05], [xo(i + 1), yo(i + 1), z0 - 0.05], [xb, yb, z0 - 0.05]).quad([xb, yb, z1 + 0.05], [xo(i + 1), yo(i + 1), z1 + 0.05], [xo(i), yo(i), z1 + 0.05], [xa, ya, z1 + 0.05]);
    }
    M.ink(C.stoneL, SURF.stone, 0.1).quad([gx - gw, crown, z0], [gx - gw, crown, z1], [gx + gw, crown, z1], [gx + gw, crown, z0]);
    sol(gx - gw, gx + gw, z0, z1, L + arch - 0.5, crown);   /* over the passage: a roof to one under it */
    /* buttresses on the wood's side */
    for (const s of [-1, 1]) { M.ink(C.stone, SURF.stone, 0.1); both(gx + s * (BLOCK - 0.6) - 0.6, gx + s * (BLOCK - 0.6) + 0.6, deep, L + 3.2, z0 - 0.8, z0); M.quad([gx + s * (BLOCK - 0.6) - 0.6, L + 3.2, z0 - 0.8], [gx + s * (BLOCK - 0.6) - 0.6, L + 4.4, z0], [gx + s * (BLOCK - 0.6) + 0.6, L + 4.4, z0], [gx + s * (BLOCK - 0.6) + 0.6, L + 3.2, z0 - 0.8]); }
    /* the crown of the block, under the bush: stood on, for one who leaps there */
    Z.floor(gx, (z0 + z1) / 2, BLOCK, (z1 - z0) / 2, 0, crown);
    /* the two leaves, of oak and iron, swung open into the yard and left so: grass at their feet */
    for (const s of [-1, 1]) {
      const hx = gx + s * (gw - 0.12), lz0 = z1 - 0.05, lz1 = z1 + 2.3;
      M.ink(C.woodD, SURF.wood, 0.14); both(hx - 0.07, hx + 0.07, L + 0.05, L + 3.35, lz0, lz1);
      M.ink(C.iron); for (const yy of [0.55, 1.7, 2.85]) M.box(hx - s * 0.08, L + yy, (lz0 + lz1) / 2, 0.012, 0.05, (lz1 - lz0) / 2 - 0.08);
      M.ink(C.wood, SURF.wood, 0.14); for (let k = 0; k < 5; k++) M.box(hx - s * 0.075, L + 1.7, lz0 + 0.25 + k * 0.45, 0.008, 1.62, 0.015);
      for (let k = 0; k < 5; k++) { const tz = lz0 + 0.3 + R() * 1.9; M.ink(R.pick([0x4f6a34, 0x5a7440, 0x466032]), SURF.plain, 0.1).tri([hx - s * 0.5, L, tz - 0.14], [hx - s * 0.5, L, tz + 0.14], [hx - s * (0.45 + R() * 0.2), L + 0.35 + R() * 0.3, tz], 0.7, 0.7, 1); }
    }
    /* a lantern in the passage's mouth, on the yard's side: by night the gate is a lit doorway from both sides */
    lantern(out, gx - gw - 0.55, L + 2.7, z1 + 0.35, 0, 1);

    // ---- the thornbush: over the block's top and down both its faces, wider than the block, a third again as tall
    const B = rng('thorngate:bush');
    /* its dark body: over the block, and down both its faces */
    const main = [[0, 7.7, 0, 3.6, 2.0, 2.3], [-3.1, 7.0, -0.3, 2.7, 1.8, 2.1], [3.0, 7.1, 0.2, 2.8, 1.9, 2.0], [-5.4, 6.0, -0.2, 2.0, 1.6, 1.8], [5.3, 6.2, 0.1, 2.1, 1.6, 1.8], [0.6, 9.2, -0.2, 2.4, 1.4, 1.8], [-2.0, 8.7, 0.4, 1.8, 1.2, 1.5], [1.4, 10.3, 0.1, 2.0, 1.3, 1.6], [-3.9, 8.3, -0.1, 1.7, 1.2, 1.6], [4.2, 8.6, 0, 1.8, 1.3, 1.6], [-7.6, 4.3, -0.4, 1.2, 1.5, 1.2], [7.8, 4.5, -0.3, 1.2, 1.6, 1.2],
      [-3.6, 4.9, -1.8, 1.8, 1.8, 0.95], [3.5, 5.0, -1.85, 1.9, 1.9, 0.95], [-5.6, 3.4, -1.7, 1.2, 1.7, 0.8], [5.4, 3.1, -1.8, 1.3, 2.1, 0.8], [0, 5.3, -1.8, 2.2, 0.95, 0.85],
      [-3.8, 5.0, 1.6, 1.6, 1.4, 0.85], [3.9, 4.7, 1.55, 1.7, 1.6, 0.85], [0.2, 5.4, 1.6, 2.0, 0.85, 0.75], [-6.9, 5.3, 0.2, 1.4, 1.1, 1.3], [7.0, 5.5, -0.1, 1.5, 1.2, 1.3]];
    for (const [dx, dy, dz, sx, sy, sz] of main) clump(B, gx + dx, L + dy, zn + dz, sx * 0.9, sy * 0.9, sz * 0.9, BUSH_IN, 0.35);
    /* its skin: sprays of leaf all over that body, each drawn out to points, the lit greens */
    for (const [dx, dy, dz, sx, sy, sz] of main) for (let i = 0; i < 7; i++) {
      const a = B.range(0, 6.283), e = B.range(-0.5, 1.2), ce = Math.cos(e), r = B.range(0.5, 1.0);
      clump(B, gx + dx + Math.cos(a) * ce * sx * 0.95, L + dy + Math.sin(e) * sy * 0.95, zn + dz + Math.sin(a) * ce * sz * 0.95, r, r * 0.8, r, B() < 0.12 ? BUSH_OLD : BUSH, 0.5);
    }
    /* canes: long arms thrown up and out of it that arch over and hang, a spray of leaf at each joint */
    const cane = (from, ax, az, len, up) => {
      let p = from; const n = 5;
      for (let i = 1; i <= n; i++) { const t = i / n, q = [from[0] + ax * len * t, from[1] + up * Math.sin(t * 2.6) * len * 0.45 - t * t * len * 0.25, from[2] + az * len * t]; stem(B, p, q, 0.05 * (1.2 - t), 1); const r = 0.42 * (1.15 - t * 0.5); clump(B, q[0], q[1] + 0.1, q[2], r, r * 0.7, r, BUSH, 0.45); p = q; }
    };
    yield; for (let i = 0; i < 26; i++) { const a = B.range(0, 6.283), fx = gx + B.range(-6, 6), fy = L + B.range(6.6, 9.4) - Math.abs(fx - gx) * 0.22; cane([fx, fy, zn + B.range(-1.2, 1.2)], Math.cos(a) * 0.8, Math.sin(a), B.range(2.2, 4.4), B.range(0.5, 1.1)); }
    yield; /* runners hanging into the arch's mouth, on both sides; the passage is kept clear by the carts and by nothing else */
    for (let i = 0; i < 16; i++) { const f = i % 2 ? z1 + 0.25 : z0 - 0.3, dx = B.range(-3.2, 3.2), hang = 4.7 + B.range(0, 0.6), len = B.range(0.5, 1.3) + Math.abs(dx) * 0.35; stem(B, [gx + dx, L + hang, f], [gx + dx + B.range(-0.3, 0.3), L + hang - len, f + (i % 2 ? 0.12 : -0.12)], 0.035, 1); clump(B, gx + dx, L + hang - len * 0.55, f, 0.36, len * 0.52, 0.28, BUSH, 0.3); }
    /* its trunks: three, as thick as a thigh, out of the ground at the piers' feet on the wood's side and up the wall */
    for (const [dx, lean] of [[-3.5, 0.5], [3.4, -0.4], [-5.3, 0.2]]) {
      const fx = gx + dx, fz = z0 - 1.25;
      stem(B, [fx, L - 0.3, fz], [fx + lean, L + 3.4, z0 - 0.35], 0.19, 3); stem(B, [fx + lean, L + 3.3, z0 - 0.35], [fx + lean * 2, L + 6.2, z0 - 0.1], 0.13, 3);
      Z.circle(fx, fz, 0.3, L - 1, L + 2.2);
    }
    /* hips, dull red, a few */
    for (let i = 0; i < 40; i++) { const dx = B.range(-6, 6), dy = B.range(4.4, 8.8), f = B() < 0.6 ? -1 : 1; M.ink(0x9a2c1c, SURF.plain, 0.2).box(gx + dx, L + dy, zn + f * (2.4 + B.range(0, 0.5)) * (dy > 6.4 ? 0.95 : 1), 0.06, 0.06, 0.06, B() * 3, 1); }
    /* solid: its body over the block, as high as it is drawn thick, and its top to stand on (knee deep in it) */
    sol(gx - 2.5, gx + 2.5, zn - 2.2, zn + 2.0, crown - 0.1, L + 9.7); for (const s2 of [-1, 1]) { const u = (a, b) => [gx + Math.min(s2 * a, s2 * b), gx + Math.max(s2 * a, s2 * b)]; sol(...u(2.5, 4.5), zn - 2.2, zn + 2.0, crown - 0.1, L + 8.4); sol(...u(4.5, 6.4), zn - 2.1, zn + 1.9, crown - 0.1, L + 6.3); }
    Z.floor(gx, zn - 0.1, 6.4, 2.1, 0, (lx) => L + Math.max(6.5, 10.4 - 0.095 * lx * lx), true);
    sol(gx - 8.8, gx - 4.6, zn - 1.5, zn + 1.5, L + HN, L + 6.2); sol(gx + 4.6, gx + 9.0, zn - 1.5, zn + 1.5, L + HN, L + 6.4);
    /* what it has shed on the road under it: nobody sweeps either */
    for (let i = 0; i < 14; i++) { const lx = gx + B.range(-2.2, 2.2), lz = zn + B.range(-3.2, 1.6); M.ink(B.pick([0x5a4a2a, 0x4a3c24, 0x6a5630]), SURF.plain, 0.2).box(lx, L + 0.015, lz, B.range(0.05, 0.12), 0.012, B.range(0.03, 0.08), B() * 3, 1); }
  }

  // ---- the thorn has got away along the wall's foot on the wood's side, and up the road's verges for fifty metres
  {
    const B = rng('thorngate:thicket'), H = G.Land.heightAt, way = G.Land.region().roads.main.filter((q) => q.z < zn && q.z > zn - 70);
    const roadX = (z) => way.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)).x;
    const thicket = (x, z, r) => {
      const y = H(x, z) - 0.15, hgt = r * B.range(0.75, 1.1);
      clump(B, x, y + hgt * 0.5, z, r * 0.8, hgt * 0.62, r * 0.8, BUSH_IN, 0.3);
      for (let i = 0; i < 3; i++) { const a = B.range(0, 6.283), rr = r * B.range(0.4, 0.6); clump(B, x + Math.cos(a) * r * 0.5, y + hgt * B.range(0.55, 1.0), z + Math.sin(a) * r * 0.5, rr, rr * 0.8, rr, B() < 0.06 ? BUSH_OLD : BUSH, 0.4); }
      Z.circle(x, z, r * 0.8, y - 1, y + hgt * 1.05); Z.floor(x, z, r * 0.62, r * 0.62, 0, y + hgt * 1.05);
    };
    yield; for (let x = x0; x < x1; x += 3.1) { if (Math.abs(x - gx) < 8.5 || B() < 0.25) continue; thicket(x + B.range(-0.8, 0.8), zn - 1.9 - B.range(0, 1.3), B.range(1.0, 1.7) * (Math.abs(x - gx) < 13 ? 1.25 : 1)); }
    for (let z = zn - 7; z > zn - 56; z -= 4.3) for (const sd of [-1, 1]) {
      if (sd < 0) yield;
      if (B() < 0.22 || (sd < 0 && z < zn - 8 && z > zn - 17)) continue;   /* the lair's path leaves here */
      thicket(roadX(z) + sd * (6.6 + B.range(0, 4.5)), z + B.range(-1.2, 1.2), 0.75 + B.range(0.2, 0.8) * smooth(zn - 60, zn - 30, z + 0.01));
    }
  }

  // ---- the west and east walls, and the south one with the way in left open: two piers, and a bar that is up
  for (const x of [x0 - 0.9, x1]) { M.ink(C.stone, SURF.stone, 0.1); both(x, x + 0.9, deep, L + HW, zn + 0.8, zs + 0.45); M.ink(C.cap, SURF.stone, 0.08).box(x + 0.45, L + HW + 0.07, (zn + zs) / 2 + 0.6, 0.52, 0.07, (zs - zn) / 2 - 0.15); top(x - 0.07, x + 0.97, zn + 0.8, zs + 0.45, L + HW + 0.14); }
  {
    const [sx, sw] = T.south;
    for (const [a, b] of [[x0 - 0.9, sx - sw], [sx + sw, x1 + 0.9]]) { M.ink(C.stone, SURF.stone, 0.1); both(a, b, deep, L + HS, zs - 0.45, zs + 0.45); M.ink(C.cap, SURF.stone, 0.08).box((a + b) / 2, L + HS + 0.07, zs, (b - a) / 2 + 0.05, 0.07, 0.52); top(a, b, zs - 0.52, zs + 0.52, L + HS + 0.14); }
    for (const s of [-1, 1]) { const px = sx + s * (sw + 0.1); M.ink(C.stoneL, SURF.stone, 0.1); both(px - 0.55, px + 0.55, deep, L + 2.1, zs - 0.6, zs + 0.6); M.ink(C.cap, SURF.stone, 0.08).box(px, L + 2.18, zs, 0.63, 0.08, 0.68); top(px - 0.63, px + 0.63, zs - 0.68, zs + 0.68, L + 2.26); }
    /* the Crown's banner on a pole inside each pier, as its camp at the North Door flies them (world/build.js): crimson
       and a gilt stripe; these two have hung through a good many winters, and the east one has lost its foot */
    for (const s2 of [-1, 1]) {
      const bx = sx + s2 * (sw + 1.5), bz = zs - 1.1, hgt = 6.2, w = 0.62, t = hgt - 0.3, b = t - hgt * (s2 > 0 ? 0.26 : 0.42);
      M.at(bx, L, bz, 0).ink(C.woodD, SURF.wood).drum(0, 0, 0, 0.07, 0.05, hgt, 6).box(0, hgt - 0.25, 0, 0.75, 0.035, 0.035);
      M.ink(s2 > 0 ? 0x74231d : 0x7f1f1a, SURF.cloth, 0.12).cloth([-w, t, 0.02], [w, t, 0.02], [w, b + (s2 > 0 ? 0.35 : 0), 0.02], [-w, b, 0.02], 1);
      M.ink(0x9c7c2c, SURF.cloth, 0.1).cloth([-0.16, t - 0.2, 0.05], [0.16, t - 0.2, 0.05], [0.16, b + 0.42, 0.05], [-0.16, b + 0.3, 0.05], 1.02);
      M.at(0, 0, 0, 0); Z.circle(bx, bz, 0.12, L, L + hgt);
    }
    /* the bar: a pole on a pivot at the west pier, weighted, standing up */
    const px = sx - sw + 0.5; M.ink(C.woodD, SURF.wood); both(px - 0.09, px + 0.09, L, L + 1.15, zs + 0.72, zs + 0.9);
    M.ink(C.crimson, SURF.wood, 0.1).quad([px - 0.06, L + 1.0, zs + 0.92], [px + 0.06, L + 1.0, zs + 0.92], [px + 0.8, L + 4.4, zs + 0.92], [px + 0.7, L + 4.42, zs + 0.92]).quad([px + 0.06, L + 1.0, zs + 0.93], [px - 0.06, L + 1.0, zs + 0.93], [px + 0.7, L + 4.42, zs + 0.93], [px + 0.8, L + 4.4, zs + 0.93]);
    M.ink(C.stoneD, SURF.stone).box(px - 0.22, L + 0.72, zs + 0.92, 0.16, 0.16, 0.1);
  }

  // ---- the stair to the platform, along the north wall east of the gate; and the platform in the corner
  {
    const sx0 = gx + BLOCK + 0.5, sx1 = x1 - 4.4, z0 = zn + 0.8, z1 = zn + 2.3, n = 20, run = sx1 - sx0, yAt = (x) => L + HN * Math.min(1, Math.max(0, (x - sx0) / run + 0.5 / n));
    for (let i = 0; i < n; i++) {
      const a = sx0 + run * i / n, b = sx0 + run * (i + 1) / n, y = L + HN * (i + 1) / n;
      M.ink(i % 2 ? C.stone : C.stoneL, SURF.stone, 0.08); blk(a, b, deep, y, z0, z1);
      if (i > 0) sol(a, b, z0, z1, deep, yAt(a) - 0.05);   /* under the feet of one on the flight, a body's width back down it too: it stops only who comes at its side */
    }
    Z.floor((sx0 + sx1) / 2, (z0 + z1) / 2, run / 2, (z1 - z0) / 2, 0, (lx) => yAt(lx + (sx0 + sx1) / 2));
    /* the platform: stone to the walk's height, boarded, a rail on the yard's side and the south */
    const pz1 = zn + 3.6;
    M.ink(C.stone, SURF.stone, 0.1); blk(sx1, x1, deep, L + HN, z0, pz1); sol(sx1, x1, z0, pz1, deep, L + HN - 0.4);
    Z.floor((sx1 + x1) / 2, (z0 + pz1) / 2, (x1 - sx1) / 2, (pz1 - z0) / 2, 0, L + HN);
    for (let i = 0; i < 9; i++) M.ink(i % 2 ? C.wood : C.woodD, SURF.wood, 0.14).box(sx1 + 0.25 + i * 0.49, L + HN + 0.02, (z0 + pz1) / 2, 0.235, 0.02, (pz1 - z0) / 2, 0, 1);
    M.ink(C.woodD, SURF.wood);
    for (const px of [sx1 + 0.08, (sx1 + x1) / 2, x1 - 0.08]) blk(px - 0.06, px + 0.06, L + HN, L + HN + 1.05, pz1 - 0.12, pz1);
    blk(sx1, x1, L + HN + 0.95, L + HN + 1.05, pz1 - 0.11, pz1 - 0.01); blk(sx1, x1, L + HN + 0.5, L + HN + 0.57, pz1 - 0.09, pz1 - 0.03);
    sol(sx1, x1, pz1 - 0.12, pz1, L + HN, L + HN + 1.05);
    blk(sx1, sx1 + 0.1, L + HN + 0.95, L + HN + 1.05, z1, pz1); blk(sx1 + 0.02, sx1 + 0.08, L + HN, L + HN + 1.0, z1 + 0.6, z1 + 0.7); sol(sx1, sx1 + 0.12, z1, pz1, L + HN, L + HN + 1.05);
    /* the east wall is lower than the platform: a parapet along it here */
    M.ink(C.cap, SURF.stone, 0.08); both(x1, x1 + 0.9, L + HW, L + HN + 1.0, zn + 0.8, pz1 + 0.2);
    /* the beacon: an iron basket on a post at the corner, laid with split wood, grey with weather, and not lit */
    const bx = x1 - 0.75, bz = zn + 1.5, by = L + HN;
    M.ink(C.woodD, SURF.wood); blk(bx - 0.09, bx + 0.09, by, by + 2.3, bz - 0.09, bz + 0.09); Z.circle(bx, bz, 0.16, by, by + 2.4); Z.circle(bx, bz, 0.5, by + 2.3, by + 3.05); top(bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.4, by + 3.05);
    M.ink(C.iron); M.drum(bx, by + 2.3, bz, 0.2, 0.46, 0.08, 8, true);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; M.box(bx + Math.cos(a) * 0.5, by + 2.68, bz + Math.sin(a) * 0.5, 0.018, 0.34, 0.018, -a); }
    for (const yy of [2.5, 3.0]) for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.283; M.box(bx + Math.cos(a) * 0.48, by + yy, bz + Math.sin(a) * 0.48, 0.19, 0.016, 0.016, -a + Math.PI / 2); }
    for (let k = 0; k < 6; k++) M.ink(k % 2 ? 0x6e675a : 0x7a7264, SURF.wood, 0.14).log(bx + R.range(-0.12, 0.12), by + 2.5 + k * 0.09, bz + R.range(-0.12, 0.12), 0.07, 0.36, 5, R() * 3);
  }

  // ---- the guardroom, west of the gate against the north wall: a door to the road, a hearth, a bed, a table
  {
    const gx0 = x0 + 0.3, gx1 = gx - BLOCK - 1.6, gz0 = zn + 0.8, gz1 = zn + 8.4, t = 0.42;
    const hr = T.rest.hearth, hearth = { x: hr[0], y: L + 1.0, z: hr[1], r: 5, base: 0.5 };
    const rm = room(gx0, gx1, gz0, gz1, 2.7, ['e', zn + 4.6, 0.62]);
    M.lit = hearth;
    /* the hearth, in the middle of the south wall: a stone breast, a fire on its floor, the stack through the roof */
    const hx = hr[0], hz = gz1 - t;
    M.ink(C.stoneD, SURF.stone, 0.1); both(hx - 1.0, hx - 0.6, L, L + 2.7, hz - 0.7, hz); both(hx + 0.6, hx + 1.0, L, L + 2.7, hz - 0.7, hz); both(hx - 0.6, hx + 0.6, L + 1.25, L + 2.7, hz - 0.7, hz);
    M.ink(0x2a2622, SURF.stone, 0.1).box(hx, L + 0.1, hz - 0.35, 0.6, 0.05, 0.35, 0, 1); M.ink(0x15120f, SURF.plain, 0.05).quad([hx - 0.6, L + 0.1, hz - 0.02], [hx + 0.6, L + 0.1, hz - 0.02], [hx + 0.6, L + 1.25, hz - 0.02], [hx - 0.6, L + 1.25, hz - 0.02]);
    for (let k = 0; k < 4; k++) M.ink(0x3a2a1c, SURF.wood, 0.2).log(hx + R.range(-0.1, 0.1), L + 0.2 + (k % 2) * 0.1, hz - 0.36 + R.range(-0.08, 0.08), 0.06, 0.3, 5, k * 0.9);
    M.ink(0xffa050, SURF.ember, 0).box(hx, L + 0.2, hz - 0.36, 0.2, 0.04, 0.14, 0.3, 1);
    M.lit = null;
    out.fires.push({ x: hx, y: L + 0.28, z: hz - 0.38, r: 0.8, dark: 0.35 });
    const stackTop = rm.y1 + rm.rise + 1.0;
    M.ink(C.stoneD, SURF.stone, 0.1); both(hx - 0.45, hx + 0.45, rm.y1, stackTop, hz - 0.62, hz + 0.3); top(hx - 0.52, hx + 0.52, hz - 0.68, hz + 0.36, stackTop + 0.11); M.ink(C.cap, SURF.stone).box(hx, stackTop + 0.05, hz - 0.16, 0.52, 0.06, 0.52);
    out.smokes.push({ x: hx, y: stackTop + 0.2, z: hz - 0.16, k: 1.3 });
    M.lit = hearth;
    /* the bed, in the north-west corner, made; a peg rail and a cloak over it */
    const [bx, bz] = T.rest.bed; bed(bx - 1.0, bz, true);
    M.ink(C.woodD, SURF.wood).box(gx0 + t + 0.03, L + 1.7, gz0 + 3.0, 0.03, 0.05, 0.7); M.ink(C.crimson, SURF.cloth, 0.1).box(gx0 + t + 0.1, L + 1.25, gz0 + 2.7, 0.06, 0.45, 0.2, 0, 0.8);
    /* the table by the east wall, north of the door: a ledger shut, an inkhorn, a candle not lit; a stool */
    const tx = gx1 - t - 0.55, tz = gz0 + 1.9;
    M.ink(C.wood, SURF.wood).box(tx, L + 0.8, tz, 0.5, 0.035, 0.8); for (const [dx, dz] of [[-0.42, -0.7], [0.42, -0.7], [-0.42, 0.7], [0.42, 0.7]]) M.ink(C.woodD, SURF.wood).box(tx + dx, L + 0.42, tz + dz, 0.04, 0.37, 0.04);
    sol(tx - 0.5, tx + 0.5, tz - 0.8, tz + 0.8, L, L + 0.84); top(tx - 0.5, tx + 0.5, tz - 0.8, tz + 0.8, L + 0.84);
    M.ink(0x4a2f22, SURF.plain, 0.1).box(tx - 0.05, L + 0.865, tz - 0.2, 0.17, 0.03, 0.23, 0.2, 1); M.ink(0x2a2420).drum(tx + 0.2, L + 0.835, tz + 0.3, 0.04, 0.03, 0.09, 6); M.ink(C.linen).drum(tx + 0.1, L + 0.835, tz + 0.55, 0.025, 0.025, 0.13, 6);
    M.ink(C.wood, SURF.wood).drum(tx - 0.85, L + 0.06, tz + 0.1, 0.18, 0.2, 0.42, 8); Z.circle(tx - 0.85, tz + 0.1, 0.2, L, L + 0.5);
    /* a rack of spears on the north wall, three where six would go */
    const rz = gz0 + t + 0.06;
    M.ink(C.woodD, SURF.wood).box(hx + 0.6, L + 1.5, rz, 1.1, 0.04, 0.04).box(hx + 0.6, L + 0.5, rz, 1.1, 0.04, 0.04);
    for (const k of [0, 2, 3]) { M.ink(C.wood, SURF.wood).box(hx - 0.3 + k * 0.36, L + 1.15, rz + 0.07, 0.018, 1.1, 0.018); M.ink(0xa9adb3).box(hx - 0.3 + k * 0.36, L + 2.34, rz + 0.07, 0.03, 0.12, 0.008); }
    M.lit = null;
    /* a slit in the wall to the road, shuttered from inside: drawn only */
    M.ink(0x15120f).box(gx1 + 0.005, L + 1.5, gz0 + 2.0, 0.006, 0.35, 0.12, 0, 1);
    /* the lantern by its door, and a bench under it */
    lantern(out, gx1 + 0.5, L + 2.25, zn + 3.55, 1, 0);
    M.ink(C.wood, SURF.wood).box(gx1 + 0.3, L + 0.44, zn + 6.6, 0.2, 0.035, 0.8).box(gx1 + 0.3, L + 0.2, zn + 6.0, 0.17, 0.22, 0.05).box(gx1 + 0.3, L + 0.2, zn + 7.2, 0.17, 0.22, 0.05); sol(gx1 + 0.08, gx1 + 0.52, zn + 5.8, zn + 7.4, L, L + 0.5); top(gx1 + 0.08, gx1 + 0.52, zn + 5.8, zn + 7.4, L + 0.5);
  }

  // ---- the barracks, south of it: six beds along the west wall, the three nearest the door made up
  {
    const bx0 = x0 + 0.3, bx1 = x0 + 7.6, bz0 = zn + 10.2, bz1 = zn + 23.4;
    room(bx0, bx1, bz0, bz1, 2.6, ['e', bz1 - 1.8, 0.62]);
    for (let i = 0; i < 6; i++) bed(bx0 + 0.5, bz1 - 1.35 - i * 1.98, i < 3);
    /* pegs down the east wall: three with a shield and a cloak, three bare */
    const px = bx1 - 0.42 - 0.04;
    for (let i = 0; i < 6; i++) {
      const pz = bz0 + 1.3 + i * 1.55; M.ink(C.woodD, SURF.wood).box(px, L + 1.75, pz, 0.05, 0.03, 0.03);
      if (i >= 3) { M.ink(C.crimson, SURF.wood, 0.1).log(px - 0.05, L + 1.2, pz, 0.34, 0.025, 10); M.ink(0xb08a2e).log(px - 0.09, L + 1.2, pz, 0.08, 0.02, 8); }
    }
    /* a cold brazier in the aisle */
    const cz = (bz0 + bz1) / 2 - 1.5, cx = bx0 + 4.4; M.ink(C.iron).drum(cx, L + 0.06, cz, 0.12, 0.3, 0.5, 8, false).drum(cx, L + 0.56, cz, 0.3, 0.26, 0.04, 8, true); M.ink(0x4a4640, SURF.plain, 0.2).drum(cx, L + 0.57, cz, 0.24, 0.2, 0.05, 7, true); Z.circle(cx, cz, 0.3, L, L + 0.62);
  }

  // ---- the shop: a booth against the east wall, a counter under an awning's frame, the shutter down and barred
  {
    const sx0 = x1 - 4.6, sz0 = zn + 9.6, sz1 = zn + 15.4, h = 2.5;
    M.ink(C.stone, SURF.stone, 0.1); both(sx0 + 0.25, x1, L - 1, L + 0.95, sz0, sz1);
    M.ink(C.wood, SURF.wood, 0.14); blk(sx0 + 0.25, x1, L + 0.95, L + h, sz0, sz1); sol(sx0 + 0.25, x1, sz0, sz1, L + 0.95, L + h + 0.6);
    M.at((sx0 + x1) / 2 + 0.1, 0, (sz0 + sz1) / 2, Math.PI / 2); M.ink(C.slate, SURF.plain, 0.12).roof(0, L + h, 0, (sz1 - sz0) / 2 + 0.3, (x1 - sx0) / 2 + 0.25, 0.9, 0, 0x3a3c42); M.at(0, 0, 0, 0);
    /* the counter, and the shutter: boards across the opening, an iron bar and a lock */
    M.ink(C.woodD, SURF.wood); both(sx0 - 0.2, sx0 + 0.3, L + 0.9, L + 1.0, sz0 + 0.5, sz1 - 0.5); for (const z of [sz0 + 0.7, sz1 - 0.7]) blk(sx0 - 0.15, sx0 - 0.05, L, L + 0.9, z - 0.05, z + 0.05);
    sol(sx0 - 0.2, sx0 + 0.3, sz0 + 0.5, sz1 - 0.5, L, L + 1.0); top(sx0 - 0.2, sx0 + 0.3, sz0 + 0.5, sz1 - 0.5, L + 1.0);
    Z.floor((sx0 + x1) / 2 + 0.1, (sz0 + sz1) / 2, (x1 - sx0) / 2 + 0.25, (sz1 - sz0) / 2 + 0.3, 0, (lx) => L + h + 0.9 * (1 - Math.abs(lx) / ((x1 - sx0) / 2 + 0.25)));   /* its roof, to stand on */
    for (let i = 0; i < 7; i++) M.ink(i % 2 ? C.woodG : 0x625a4c, SURF.wood, 0.16).box(sx0 + 0.24, L + 1.62, sz0 + 0.95 + i * 0.62, 0.02, 0.6, 0.3, 0, 0.92);
    M.ink(C.iron).box(sx0 + 0.21, L + 1.55, (sz0 + sz1) / 2, 0.02, 0.04, (sz1 - sz0) / 2 - 0.6).box(sx0 + 0.19, L + 1.42, (sz0 + sz1) / 2, 0.03, 0.08, 0.06);
    /* a sign bracket with no sign on it, and an empty crate and a barrel by the counter */
    M.ink(C.iron).box(sx0 - 0.25, L + 2.45, sz0 + 0.2, 0.5, 0.02, 0.02); for (const k of [-0.6, -0.1]) M.box(sx0 + k, L + 2.36, sz0 + 0.2, 0.008, 0.08, 0.008);
    const cy = L; M.ink(C.wood, SURF.wood).box(sx0 - 0.6, cy + 0.3, sz1 - 0.2, 0.3, 0.3, 0.3, 0.3); sol(sx0 - 0.92, sx0 - 0.28, sz1 - 0.52, sz1 + 0.12, cy, cy + 0.6);
    M.ink(C.wood, SURF.wood).drum(sx0 - 0.55, cy, sz1 + 0.75, 0.3, 0.34, 0.45, 9, false).drum(sx0 - 0.55, cy + 0.45, sz1 + 0.75, 0.34, 0.3, 0.42, 9, true); Z.circle(sx0 - 0.55, sz1 + 0.75, 0.36, cy, cy + 0.9);
  }

  // ---- the stable: a shed against the east wall, open to the yard, two stalls, straw, a manger each, and nobody
  {
    const sx0 = x1 - 6.2, sz0 = zn + 19.4, sz1 = zs - 2.4, h = 2.5, mid = (sz0 + sz1) / 2;
    M.ink(C.woodD, SURF.wood);
    for (const z of [sz0, mid, sz1]) { both(sx0 - 0.1, sx0 + 0.1, L, L + h, z - 0.1, z + 0.1); }
    for (const z of [sz0, sz1]) { M.ink(C.wood, SURF.wood, 0.14); both(sx0, x1, L, L + h, z - 0.07, z + 0.07); }
    M.ink(C.wood, SURF.wood, 0.14); both(sx0 + 1.6, x1, L, L + 1.35, mid - 0.06, mid + 0.06);
    M.ink(C.woodD, SURF.wood).box(sx0, L + h, mid, 0.1, 0.1, (sz1 - sz0) / 2 + 0.1);
    /* a lean-to roof, high at the wall and low at the yard */
    const ya = L + h + 0.15, yb = L + HW + 0.5;
    M.ink(C.thatch, SURF.thatch, 0.12).quad([sx0 - 0.6, ya, sz1 + 0.4], [x1 + 0.1, yb, sz1 + 0.4], [x1 + 0.1, yb, sz0 - 0.4], [sx0 - 0.6, ya, sz0 - 0.4]).quad([sx0 - 0.6, ya - 0.14, sz0 - 0.4], [x1 + 0.1, yb - 0.14, sz0 - 0.4], [x1 + 0.1, yb - 0.14, sz1 + 0.4], [sx0 - 0.6, ya - 0.14, sz1 + 0.4], 0.6, 0.6, 0.6, 0.6);
    M.ink(C.thatchEnd, SURF.thatch).quad([sx0 - 0.6, ya - 0.14, sz1 + 0.4], [sx0 - 0.6, ya, sz1 + 0.4], [sx0 - 0.6, ya, sz0 - 0.4], [sx0 - 0.6, ya - 0.14, sz0 - 0.4]);
    Z.floor((sx0 - 0.6 + x1) / 2, mid, (x1 - sx0 + 0.6) / 2, (sz1 - sz0) / 2 + 0.4, 0, (lx) => lerp(ya, yb, (lx + (x1 - sx0 + 0.6) / 2) / (x1 - sx0 + 0.6)), true);
    for (const z of [(sz0 + mid) / 2, (mid + sz1) / 2]) {
      /* straw on the floor, a manger on the wall with a little old hay, a ring and a halter rope hung up */
      M.ink(C.hay, SURF.thatch, 0.2).box(sx0 + 3.4, L + 0.04, z, 2.5, 0.04, 1.6, 0, 1);
      M.ink(C.woodD, SURF.wood).box(x1 - 0.4, L + 0.95, z, 0.3, 0.05, 0.75).box(x1 - 0.68, L + 1.1, z, 0.03, 0.2, 0.75); M.ink(C.hay, SURF.thatch, 0.2).box(x1 - 0.4, L + 1.04, z + 0.2, 0.22, 0.05, 0.4, 0, 1);
      sol(x1 - 0.72, x1, z - 0.75, z + 0.75, L + 0.8, L + 1.3);
      M.ink(C.iron).box(sx0 + 1.9, L + 1.5, z > mid ? sz1 - 0.1 : sz0 + 0.1, 0.05, 0.05, 0.02); M.ink(0x8a7a58, SURF.cloth).box(sx0 + 1.9, L + 1.15, z > mid ? sz1 - 0.13 : sz0 + 0.13, 0.02, 0.32, 0.02);
    }
    /* a water trough by its front, dry, leaves in it */
    const tz = sz0 - 1.2, tx = sx0 + 1.2; M.ink(C.woodD, SURF.wood).box(tx, L + 0.28, tz, 0.9, 0.28, 0.3); M.ink(0x3a3026, SURF.plain, 0.1).box(tx, L + 0.5, tz, 0.8, 0.07, 0.22, 0, 1); for (let i = 0; i < 5; i++) M.ink(0x6a5630, SURF.plain, 0.2).box(tx + R.range(-0.6, 0.6), L + 0.575, tz + R.range(-0.15, 0.15), 0.06, 0.005, 0.04, R() * 3, 1); sol(tx - 0.9, tx + 0.9, tz - 0.3, tz + 0.3, L, L + 0.57); top(tx - 0.9, tx + 0.9, tz - 0.3, tz + 0.3, L + 0.57);
  }

  // ---- the notice board, inside the south way, west of the road: bare boards, nails, the corner of one old sheet
  {
    const nx = T.south[0] - T.south[1] - 3.6, nz = zs - 2.7, yaw = 0.5;
    M.at(nx, L, nz, yaw);
    M.ink(C.woodD, SURF.wood).box(-0.85, 1.15, 0, 0.07, 1.15, 0.07).box(0.85, 1.15, 0, 0.07, 1.15, 0.07);
    for (let i = 0; i < 4; i++) M.ink(i % 2 ? C.woodG : 0x7a7264, SURF.wood, 0.16).box(0, 1.18 + i * 0.27, 0.03, 0.82, 0.125, 0.025);
    M.ink(C.slate, SURF.plain, 0.1).roof(0, 2.3, 0, 1.05, 0.28, 0.2, 0, 0x3a3c42, 0.05);
    for (const [u, v] of [[-0.5, 1.9], [-0.1, 1.7], [0.35, 1.95], [0.55, 1.45], [-0.6, 1.35], [0.05, 1.3]]) M.ink(0x1e1c1c).box(u, v, 0.06, 0.012, 0.012, 0.008, 0, 1);
    M.ink(C.linen, SURF.cloth, 0.05).tri([-0.5, 1.9, 0.062], [-0.38, 1.9, 0.062], [-0.5, 1.76, 0.062]);
    M.at(0, 0, 0, 0); Z.box(nx, nz, 0.92, 0.12, yaw, L, L + 2.5);
  }
  // ---- in the yard: a woodpile and a block in the south-west corner, a spear rack by the gate with two spears in it
  {
    const wx = x0 + 1.6, wz = zs - 3.2;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7 - r; k++) M.ink(R.pick([0x6a4a2e, 0x5c4630, 0x74573a]), SURF.wood, 0.16).log(wx, L + 0.16 + r * 0.27, wz - 1.0 + k * 0.31 + r * 0.15, 0.15, 0.55, 6, 0);
    sol(wx - 0.55, wx + 0.55, wz - 1.15, wz + 0.95, L, L + 0.6); sol(wx - 0.55, wx + 0.55, wz - 0.75, wz + 0.75, L + 0.6, L + 1.12); top(wx - 0.55, wx + 0.55, wz - 0.75, wz + 0.75, L + 1.12);
    M.ink(C.woodD, SURF.wood).drum(wx + 1.9, L, wz + 0.2, 0.34, 0.32, 0.5, 9, true); Z.circle(wx + 1.9, wz + 0.2, 0.34, L, L + 0.5);
    M.ink(C.wood, SURF.wood).box(wx + 1.9, L + 0.78, wz + 0.2, 0.025, 0.3, 0.025, 0.4); M.ink(0x8a8e94).box(wx + 1.98, L + 0.56, wz + 0.2, 0.1, 0.07, 0.015, 0.4);
    /* against the barracks' wall, north of its door */
    const rx = x0 + 7.85, rz = zn + 14;
    M.ink(C.woodD, SURF.wood).box(rx, L + 0.7, rz - 0.8, 0.05, 0.7, 0.05).box(rx, L + 0.7, rz + 0.8, 0.05, 0.7, 0.05).box(rx, L + 1.3, rz, 0.04, 0.04, 0.9);
    for (const k of [0, 3]) { M.ink(C.wood, SURF.wood).box(rx + 0.12, L + 1.1, rz - 0.6 + k * 0.4, 0.02, 1.15, 0.02); M.ink(0xa9adb3).box(rx + 0.12, L + 2.35, rz - 0.6 + k * 0.4, 0.01, 0.14, 0.03); }
    sol(rx - 0.1, rx + 0.25, rz - 0.9, rz + 0.9, L, L + 2.4);
  }
  // ---- the lair's path: a stake with a rag at its start, and two small cairns along it
  {
    const H = G.Land.heightAt, [sx, sz] = [-174.6, -459.6], y = H(sx, sz);
    M.at(sx, y, sz, 0.3); M.ink(C.woodG, SURF.wood, 0.16).box(0, 0.75, 0, 0.05, 0.8, 0.05, 0.2); M.ink(0x6e1713, SURF.cloth, 0.1).cloth([0.05, 1.45, 0], [0.4, 1.4, 0.03], [0.36, 1.08, 0.03], [0.05, 1.2, 0], 0.5); M.at(0, 0, 0, 0);
    Z.circle(sx, sz, 0.12, y, y + 1.6);
    for (const [cx, cz] of [[-217.5, -468.2], [-268.6, -481.6]]) {
      let h = H(cx, cz) - 0.12;
      for (let i = 0; i < 5; i++) { const r = 0.4 - i * 0.06, t = R.range(0.1, 0.15); M.ink(R.pick([0x8a857a, 0x7c776c, 0x948e82]), SURF.stone, 0.12).drum(cx + R.range(-0.04, 0.04), h, cz + R.range(-0.04, 0.04), r, r * 0.85, t * 2, 7, true); h += t * 2 - 0.02; }
      Z.circle(cx, cz, 0.42, H(cx, cz) - 0.5, H(cx, cz) + 1.0);
    }
  }
  yield; g.add(M.mesh('deepwood:thorngate')); M = null; yield;
  Garrison.build(g);
  return out;
}

// ---- its four: bodies only. A post is [x, z, yaw, y over the yard]; by day and by night
const E_ = -Math.PI / 2, S_ = Math.PI;   /* a body faces (-sin yaw, -cos yaw): east, and south */
const POSTS = [
  { id: 'warden', look: 'captain', scale: 1.02, held: null, day: [T.gx - 6.2 + 0.9, T.zn + 5.9, E_, 0], night: [T.rest.hearth[0] + 0.1, T.rest.hearth[1] - 2.0, S_, 0.06], gNight: 'warm' },
  { id: 'gate', look: 'guard', scale: 1, held: 'crownsword', day: [T.gx - 3.7, T.zn + 2.7, E_ - 0.4, 0], night: [T.x0 + 3.4, T.zn + 22.05, E_, 0.06] /* by his bed in the barracks (Session 3515: unseen before, and nobody to turn out) */ },
  { id: 'south', look: 'guard', scale: 0.98, held: 'crownsword', day: [T.south[0] + T.south[1] - 0.9, T.zs - 1.3, S_ + 0.25, 0], night: [T.x0 + 3.4, T.zn + 20.07, E_, 0.06] },
  { id: 'yard', look: 'guard', scale: 1.03, held: 'crownsword', day: [T.x0 + 9.3, T.zn + 15.5, E_ - 0.2, 0], night: [T.platform[0], T.platform[1], 0.35, T.wall[0]] },
];
/* its walls as a soldier must go round them (actors/crown.js): the guardroom and the barracks, each with its door to
   the yard, then the yard with the south way and the gate. A door is a point in its opening, the way out, half its width */
const ROOMS = [
  { x0: T.x0 + 0.3, x1: T.gx - 6.2, z0: T.zn + 0.8, z1: T.zn + 8.4, doors: [{ x: T.gx - 6.2, z: T.zn + 4.6, nx: 1, nz: 0, w: 0.62 }] },
  { x0: T.x0 + 0.3, x1: T.x0 + 7.6, z0: T.zn + 10.2, z1: T.zn + 23.4, doors: [{ x: T.x0 + 7.6, z: T.zn + 21.6, nx: 1, nz: 0, w: 0.62 }] },
  { x0: T.x0, x1: T.x1, z0: T.zn, z1: T.zs, doors: [{ x: T.south[0], z: T.zs, nx: 0, nz: 1, w: T.south[1] }, { x: T.gx, z: T.zn, nx: 0, nz: -1, w: T.gate[0] }] },
];
/* arms folded; and, for a moment after one comes close, a nod */
const stand = (w) => (P, t) => { P.rw = 1; P.lw = 1; P.rh.set(-0.1, 1.2, -0.2); P.lh.set(0.1, 1.17, -0.21); P.rd.set(-1, 0.1, 0); const k = (G.t - w.nodT) / 0.9; if (k > 0 && k < 1) P.head = (P.head || 0) - 0.42 * Math.sin(k * Math.PI); void t; };
const _v = new THREE.Vector3();
export const Garrison = {
  list: [],
  build(g) {
    this.list = POSTS.map((o) => {
      const rig = person(LOOKS[o.look]), anim = new HumanAnim(rig, { scale: o.scale, r: rng('walk:thorngate:' + o.id) });
      if (o.held) anim.hold(heldItem(o.held), null);
      rig.root.visible = false; g.add(rig.root);
      const w = { o, rig, anim, at: null, night: null, yaw: 0, near: false, nodT: -9, st: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 } };
      w.gesture = stand(w); return w;
    });
    import('./thorngate-ways.js').then((m) => m.thornMen(() => this.list)).catch((e) => { (G.errs || (G.errs = [])).push(String(e)); });   /* who may be asked the way, and to where: fetched when the post is built, never at a start (game/askway.js; Session 3787) */
    /* and each can fight (actors/crown.js; Session 3515): a fighting body stands in for one of these while there is
       something to fight, from where the hour has him. The one on the wall is the watch, and stays up there */
    const list = this.list.map((w) => ({ id: w.o.id, look: LOOKS[w.o.look], scale: w.o.scale, weapon: w.o.look === 'captain' ? 'longsword' : 'sword', where: () => (w.at ? { x: w.at[0], z: w.at[1], yaw: w.at[2], y: T.level + w.at[3], hold: w.at[3] > 1 } : null), show: (on) => { w.away = !on; } }));
    if (G.crownPost) G.crownPost({ id: 'thorngate', zone: 'deepwood', x: T.x, z: T.z, rooms: ROOMS, stations: () => list });
  },
  /* who stands where at this hour: the watch changes while nobody is near enough to see it change */
  update(dt, hour, p) {
    const night = hour < 6.5 || hour >= 19.5, leapt = this.hour === undefined || Math.abs(hour - this.hour) > 0.25;   /* the clock moved by itself: a jump-in, a rest, time passed */
    this.hour = hour;
    for (const w of this.list) {
      const d0 = w.at ? Math.hypot(p.pos.x - w.at[0], p.pos.z - w.at[1]) : 1e9;
      if (w.night !== night && (w.night === null || leapt || d0 > 70)) { w.night = night; w.at = night ? w.o.night : w.o.day; if (w.at) w.yaw = w.at[2]; }
      const at = w.at, d = at ? Math.hypot(p.pos.x - at[0], p.pos.z - at[1]) : 1e9, on = !!at && d < 140 && !w.away;
      w.rig.root.visible = on; if (!on) continue;
      const y = T.level + at[3], close = d < 3.4 && Math.abs(p.pos.y - y) < 2.5 && !p.dead;
      if (close && !w.near) w.nodT = G.t + 0.35; w.near = close;
      const want = close && !(w.night && w.o.gNight) ? Math.atan2(-(p.pos.x - at[0]), -(p.pos.z - at[1])) : at[2];
      w.yaw = dt > 0 ? dampAngle(w.yaw, want, 3, dt) : want;
      /* a body is not walked through */
      if (d < 0.75 && Math.abs(p.pos.y - y) < 1.8 && !p.dead) { const k = (0.75 - d) / (d || 1); p.pos.x += (p.pos.x - at[0]) * k; p.pos.z += (p.pos.z - at[1]) * k; }
      const s = w.st; s.x = at[0]; s.y = y; s.z = at[1]; s.yaw = w.yaw; s.gesture = w.night && w.o.gNight && !close ? w.o.gNight : w.gesture; s.look = d < 7 ? p.headPos(_v) : null; s.armed = false; s.block = false; s.action = null;
      w.anim.update(dt, s);
    }
  },
};

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js): the land brought level, what is built, the
   yard's trodden earth and the lair's path on the ground, the wood thinned south of it and the great trees brought in
   north of it, and its name over the place. Each of the definition's own is kept and added to */
export function thorngate(def) {
  const raw0 = def.raw, build0 = def.build, paint0 = def.paint, forest0 = def.forest, great0 = def.flora.great;
  def.raw = (x, z, far) => thornLand(raw0(x, z, far), x, z);
  def.build = function* (g, zone) {
    const out = yield* build0(g, zone); yield; const mine = yield* build(g, zone);
    for (const k of ['fires', 'lamps', 'smokes', 'spots', 'chests']) out[k] = [...(out[k] || []), ...mine[k]];
    return out;
  };
  def.paint = function* (g, P) {
    yield* paint0(g, P); yield;
    const { X, Z: ZZ, stroke, disc } = P, rect = (xa, xb, za, zb, col, blur) => { const pad = blur * 4 + 4; g.save(); g.beginPath(); g.rect(Math.floor(X(xa) - pad), Math.floor(ZZ(za) - pad), Math.ceil(X(xb) - X(xa) + pad * 2) + 1, Math.ceil(ZZ(zb) - ZZ(za) + pad * 2) + 1); g.clip(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fillRect(X(xa), ZZ(za), X(xb) - X(xa), ZZ(zb) - ZZ(za)); g.restore(); };   /* in a window cut to fit, as the land's own shapes are (world/land.js) */
    for (const [xa, xb, za, zb] of [[T.x0 - 1.4, T.x1 + 1.4, T.zn - 1.5, T.zn + 1.2], [T.x0 - 1.3, T.x0 + 8, T.zn, T.zn + 24], [T.x1 - 6.6, T.x1 + 1.3, T.zn, T.zs + 0.6]]) rect(xa, xb, za, zb, '#003000', 1);   // no grass, bush or strewn rock under the wall or beside the buildings
    for (const [xa, xb, za, zb] of [[T.x0 + 0.5, T.gx - 6.4, T.zn + 1, T.zn + 8.2], [T.x0 + 0.5, T.x0 + 7.4, T.zn + 10.4, T.zn + 23.2], [T.x1 - 6, T.x1 - 0.2, T.zn + 19.6, T.zs - 2.6]]) rect(xa, xb, za, zb, '#00b000', 0.6);   // and none at all through the floors of the guardroom, the barracks and the stable
    rect(T.x0 + 1.8, T.x1 - 1.8, T.zn + 2.2, T.zs - 1.4, '#780000', 2.2);                                   // the yard trodden to earth, as the road is; grass at the walls' feet
    stroke(LAIR_PATH, 3.0, '#5c0000', 1.6); stroke(LAIR_PATH, 1.3, '#7c0000', 0.8);                         // the lair's path: fainter and narrower than any other
    void disc;
  };
  def.forest = (x, z, h) => forest0(x, z, h) * thornClear(x, z);
  const pines0 = def.flora.pines, autumn0 = def.flora.autumn;
  def.flora = { ...def.flora, great: (x, z) => great(great0(x, z), x, z, def), pines: (x, z) => pinesAt(x, z) || (pines0 ? pines0(x, z) : false),
    autumn: (x, z) => (autumn0 ? autumn0(x, z) : 0.16) * (1 - dark(x, z)) };   /* no oak has turned in the dark wood: gold is for the light side */
  def.names = [...(def.names || []), [T.x, T.z, 46, T.name]];
  return def;
}
