/* global THREE */
// La Porte Grise, the Crown's post where the road leaves the Deepwood for Ironhaven (the map's place 10,
// docs/regions/deepwood-road.md; Session 3484). The canon's words for it: "the grey gate", named by whoever built
// Ironhaven's administration, "sounds official, feels cold", properly staffed in the way Thorngate is not. So it is
// everything Thorngate is not: dressed grey stone with nothing fallen from it, a gatehouse across the road between
// two round towers, a curtain wall running into the trees either side, the Crown's crimson on every pole, and a
// yard behind it where everything stands in rows: a barrack block, the quartermaster's store with its crates stacked
// and tallied, a stable, a drill yard with straw targets, a well, braziers that are lit at dusk. Eight soldiers keep
// it, in the Crown's kit as the vale's are (actors/folk.js, `CROWN`; OG-048): they look at you, nod, and say nothing.
//
// The road to Ironhaven is a thing to be earned later (Michael, 24 Dec 2026), so the gate is shut: the portcullis is
// down and the doors behind it are barred, and one who walks up to it is told so in a line and no more.
//
// Where it stands. The map puts the place at the road's end, 54 m from the region's north edge, and from 70 m inside
// an edge that is no way out a wind carries a player back (world/regions.js, `edgeWind`): the band begins at
// z = -954. So the post stands 50 m back down the road from the map's point, square to the road as it runs there
// (north-east), and everything a player can stand on (the yard, both stairs, the wall's top, the towers) lies south
// of z = -948; `GRISE.band` is the test's measure of that. North of the wall is the wood as it was, and the wind.
// It is drawn in a frame of its own: x along the wall (east of south-east is +x), -z out through the gate.
//
// The land under it is levelled (the wood rises a metre in ten here): the Deepwood's `raw` is wrapped, flat over the
// post and eased back into the slope over 24 m. The Deepwood is told of all of it by one call, `porteGrise`, at the
// foot of world/deepwood.js, as the lesser gate is.
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { smooth, rng, dampAngle } from '../core/util.js';
import { Actor } from '../actors/actor.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { crownShield } from './ironhaven-guards-kit.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';

/* `x`, `z`: the middle of the gate's passage, on the road; `yaw`: the frame's turn (a body with this yaw looks out
   through the gate); `level`: the height the ground is levelled to. `band`: where the edge's wind begins (z), and
   `north`: the northmost thing a player can stand on, with what is left between them */
export const GRISE = { x: 496, z: -905, yaw: -1.071, level: 223, name: 'La Porte Grise', band: -954, half: [58, -10, 58] /* the levelled ground: half its width, and from where to where along the road */, ease: 24 };
mapMark('deepwood', GRISE.name, GRISE.x, GRISE.z, 'gate', { side: 'w', at: 'at La Porte Grise', near: 80 });   /* on the Deepwood's map (world/mapmarks.js; Session 3492) */
const C0 = Math.cos(GRISE.yaw), S0 = Math.sin(GRISE.yaw);
/* a place in the post's own frame, in the world: [x, z] */
export const at = (lx, lz) => [GRISE.x + lx * C0 + lz * S0, GRISE.z - lx * S0 + lz * C0];
const local = (x, z) => { const dx = x - GRISE.x, dz = z - GRISE.z; return [dx * C0 - dz * S0, dx * S0 + dz * C0]; };
/* the yaw of one who stands in the post and looks along (dx, dz) of its frame */
const look = (dx, dz) => Math.atan2(-(dx * C0 + dz * S0), -(-dx * S0 + dz * C0));
/* how far outside the levelled ground a place is, in metres (0 inside it) */
function outside(x, z) {
  const [lx, lz] = local(x, z), H = GRISE.half;
  return Math.hypot(Math.max(0, Math.abs(lx) - H[0]), Math.max(0, H[1] - lz, lz - H[2]));
}
/* 1 where the wood grows as it did, 0 on the post: the yard, the wall and a few metres round them; the palisades run
   on into standing trees */
export function griseClear(x, z) {
  if (Math.abs(x - GRISE.x) > 110 || Math.abs(z - GRISE.z) > 110) return 1;
  const [lx, lz] = local(x, z);
  const yard = Math.hypot(Math.max(0, Math.abs(lx) - 33), Math.max(0, 5 - lz, lz - 60)), wall = Math.hypot(Math.max(0, Math.abs(lx) - 47), Math.max(0, Math.abs(lz) - 2));
  return Math.min(smooth(4, 11, yard), smooth(7, 13, wall));
}

/* The measures. The wall: half its thickness, its height, how far it runs each side. The towers: where each stands,
   its radius, its height, and the crown that stands out over it. The gatehouse: half its width and depth, its height,
   and the passage through it. Everything is in metres over the levelled ground */
const WALL = { t: 1.6, h: 6, from: 13.2, to: 42, turret: 2.3, pale: 56 };
const TOWER = { x: 9.5, z: -1.2, r: 4.2, h: 12.5, top: 4.55 };
const HOUSE = { hx: 5.6, hz: 3.2, h: 8.6, pass: 2.1, spring: 3.3, port: 2.4, door: -1.6 };
/* the two stairs, both on the east side, a switchback: stone, from the yard by the tower's foot east up the wall's
   inner face to its top; and timber, from the wall's top back west up to the east tower's. [from x, to x, from y, to y, z from, z to] */
const STAIR = { a: [17, 29, 0, WALL.h, WALL.t, WALL.t + 1.9], b: [24.5, 14.3, WALL.h, TOWER.h, 0.1, WALL.t] };
const rise = (s, lx) => s[2] + (s[3] - s[2]) * Math.min(1, Math.max(0, (lx - s[0]) / (s[1] - s[0])));
/* where things stand: the chest on the east tower, the braziers (the last two on the towers), the well, the targets */
const CHEST = { id: 'dw-grise', lx: TOWER.x - 3.0, lz: TOWER.z + 0.2 };
const BRAZIERS = [[-4.3, 5.4, 0], [4.3, 5.4, 0], [-8, 26, 0], [13, 21.5, 0], [-TOWER.x - 1.1, TOWER.z + 3.2, TOWER.h], [TOWER.x + 1.1, TOWER.z + 3.2, TOWER.h]];
const TARGETS = [-21, -17, -13, -9].map((x) => [x, 47.2]);
/* where the jump-ins stand, and what they look at: on the road south of the yard with the gate ahead; in the yard;
   and on the east tower's top looking out over the wall (for a picture) */
export const GRISE_AT = { road: [...at(0, 72), look(0, -1)], yard: [...at(1.5, 31), look(-0.1, -1)], tower: [...at(TOWER.x + 0.4, TOWER.z + 1.0), look(0.05, -1)] };

const GREY = [0x8b8f94, 0x84888e, 0x7d8188, 0x90949a], DARK = 0x666a70, SLATE = 0x464c56, TIMBER = 0x4a3826, TIMBER_D = 0x33271b, IRON = 0x2c2e33, CRIMSON = 0x8c1d19, GILT = 0xb38d30, STRAW = 0xb59a52;

let base = GRISE.level;
function* build(g, zone) {
  const M = new Mesher(3484), R = rng('dw-grise'), out = { fires: [], spots: [], chests: [], smokes: [] };
  base = GRISE.level;
  const yaw = GRISE.yaw, pick = () => GREY[Math.floor(R() * GREY.length)];
  M.at(GRISE.x, base, GRISE.z, yaw);
  /* solids and floors, given in the post's frame and metres over its ground */
  const box = (lx, lz, hx, hz, y0, y1, turn = 0) => { const [x, z] = at(lx, lz); return zone.box(x, z, hx, hz, yaw + turn, base + y0, base + y1); };
  const circle = (lx, lz, r, y0, y1) => { const [x, z] = at(lx, lz); return zone.circle(x, z, r, base + y0, base + y1); };
  const floor = (lx, lz, hx, hz, y, high = false) => { const [x, z] = at(lx, lz); return zone.floor(x, z, hx, hz, yaw, typeof y === 'function' ? (a, b) => base + y(a + lx, b + lz) : base + y, high); };
  /* a face given by its four corners in any order round it, turned to look along `n` */
  const _u = new THREE.Vector3(), _v = new THREE.Vector3();
  const face = (a, b, c, d, n, ka = 1, kb = 1, kc = 1, kd = 1) => {
    _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(_v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]));
    if (_u.x * n[0] + _u.y * n[1] + _u.z * n[2] >= 0) M.quad(a, b, c, d, ka, kb, kc, kd); else M.quad(a, d, c, b, ka, kd, kc, kb);
  };
  const stone = (hex = pick()) => M.ink(hex, SURF.block, 0.08);
  /* the ground's own height at a place of the frame, over the levelled ground: for what stands beyond it */
  const gy = (lx, lz) => { const [x, z] = at(lx, lz); return heightAt(x, z) - base; };

  // ---- a row of merlons along x at (z, y): each `w` wide with `gap` between, on a low wall under them
  const merlons = (x0, x1, z, y, hz = 0.25, solid = true) => {
    const cx = (x0 + x1) / 2, hx = Math.abs(x1 - x0) / 2;
    stone().box(cx, y + 0.45, z, hx, 0.45, hz, 0, 0.92);
    if (solid) box(cx, z, hx, hz, y, y + 0.9);
    const n = Math.max(1, Math.round(hx * 2 / 2.1)), w = hx * 2 / n;
    for (let i = 0; i < n; i++) { const mx = Math.min(x0, x1) + (i + 0.5) * w; stone().box(mx, y + 1.3, z, w * 0.3, 0.4, hz, 0, 0.95); if (solid) box(mx, z, w * 0.3, hz, y + 0.9, y + 1.7); }
  };

  // ---- the gatehouse: two piers, the arch between them, and the room over it
  {
    const H = HOUSE, n = 12, arc = (i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * H.pass, H.spring + Math.sin(a) * H.pass]; }, crown = H.spring + H.pass;
    for (const s of [-1, 1]) { const cx = s * (H.pass + H.hx) / 2, hx = (H.hx - H.pass) / 2; stone(GREY[1]).box(cx, H.h / 2, 0, hx, H.h / 2, H.hz, 0, 0.82); stone(DARK).box(cx, 0.35, 0, hx + 0.12, 0.35, H.hz + 0.12, 0, 0.9); }
    stone(GREY[1]).box(0, (crown + H.h) / 2, 0, H.pass, (H.h - crown) / 2, H.hz, 0, 0.95);
    for (let i = 0; i < n; i++) {
      const [xa, ya] = arc(i), [xb, yb] = arc(i + 1);
      for (const s of [-1, 1]) { stone(GREY[2]); face([xa, ya, s * H.hz], [xb, yb, s * H.hz], [xb, crown, s * H.hz], [xa, crown, s * H.hz], [0, 0, s]); }
      M.ink(DARK, SURF.block, 0.08); face([xa, ya, H.hz], [xb, yb, H.hz], [xb, yb, -H.hz], [xa, ya, -H.hz], [-(xa + xb), -1, 0], 0.7, 0.7, 0.5, 0.5);
      /* the arch's ring of dressed stones, paler, standing a hand proud of each face */
      for (const s of [-1, 1]) { const o = (q, k) => [q[0] * k, H.spring + (q[1] - H.spring) * k, s * (H.hz + 0.06)]; M.ink(0x9a9ea4, SURF.carved, 0.06); face(o([xa, ya], 1), o([xb, yb], 1), o([xb, yb], 1.22), o([xa, ya], 1.22), [0, 0, s]); }
    }
    for (const s of [-1, 1]) for (const z of [-1, 1]) { M.ink(0x9a9ea4, SURF.carved, 0.06); face([s * H.pass, 0, z * (H.hz + 0.06)], [s * H.pass * 1.22, 0, z * (H.hz + 0.06)], [s * H.pass * 1.22, H.spring, z * (H.hz + 0.06)], [s * H.pass, H.spring, z * (H.hz + 0.06)], [0, 0, z]); }
    /* the passage's own walls and its floor of setts */
    for (const s of [-1, 1]) { M.ink(DARK, SURF.block, 0.08); const e = s * (H.pass - 0.012);   /* a finger proud of the pier it lines: in the pier's own plane the two flickered in bands (Session 3885) */ face([e, 0, H.hz], [e, 0, -H.hz], [e, H.spring, -H.hz], [e, H.spring, H.hz], [-s, 0, 0], 0.6, 0.45, 0.6, 0.75); }
    M.ink(0x5e6166, SURF.slab, 0.1); face([-H.pass, 0.03, H.hz], [H.pass, 0.03, H.hz], [H.pass, 0.03, -H.hz], [-H.pass, 0.03, -H.hz], [0, 1, 0], 0.8, 0.8, 0.5, 0.5);
    /* the barred doors: two leaves of oak in iron, shut, a beam across them in its brackets; seen through the grille
       from the yard, and filling the arch from the road beyond */
    GATE.from = M.p.length;   /* the doors and the grille, from here to `to`: they are put by when the gate is open */
    for (const s of [-1, 1]) {
      M.ink(TIMBER_D, SURF.wood, 0.1).box(s * H.pass / 2, crown / 2, H.door, H.pass / 2 - 0.02, crown / 2, 0.11, 0, 0.75);
      for (const y of [0.9, 2.5, 4.0]) for (const z of [-1, 1]) M.ink(IRON, 0, 0.05).box(s * H.pass / 2, y, H.door + z * 0.13, H.pass / 2 - 0.12, 0.07, 0.02, 0, 0.9);
      M.ink(IRON, 0, 0.05).box(s * (H.pass - 0.18), 1.55, H.door + 0.3, 0.07, 0.2, 0.16, 0, 0.9);
    }
    M.ink(TIMBER, SURF.wood, 0.1).box(0, 1.55, H.door + 0.3, H.pass - 0.06, 0.11, 0.09, 0, 0.85);
    /* the portcullis, down: oak bars shod and bound in iron, a hand's depth inside the yard's face of the arch */
    for (let i = -4; i <= 4; i++) { M.ink(i % 2 ? 0x3b2d20 : 0x43331f, SURF.wood, 0.08).box(i * 0.47, crown / 2 + 0.12, H.port, 0.075, crown / 2 - 0.12, 0.075, 0, 0.8); M.ink(IRON, 0, 0.04).drum(i * 0.47, 0.02, H.port, 0.02, 0.1, 0.24, 4, false); M.ink(IRON, 0, 0.04).box(i * 0.47, 0.34, H.port, 0.085, 0.1, 0.085, 0, 0.9); }
    for (let y = 0.95; y < crown - 0.2; y += 0.85) M.ink(IRON, 0, 0.05).box(0, y, H.port, H.pass - 0.02, 0.06, 0.095, 0, 0.85);
    GATE.to = M.p.length;
    /* its slot over the arch, and the two chains that hold it */
    M.ink(0x1a1b1e, 0, 0).box(0, crown + 0.02, H.port, H.pass - 0.1, 0.03, 0.14, 0, 1);
    /* a course between the storeys, the room's three slits, the Crown's arms cut over the arch (a gilt bar on crimson, as
       its banners are) and the two long banners either side of it */
    for (const s of [-1, 1]) {
      stone(0x9a9ea4).box(0, crown + 0.75, s * (H.hz + 0.05), H.hx + 0.1, 0.13, 0.1, 0, 0.95);
      for (const x of [-3.6, 0, 3.6]) M.ink(0x0c0c0e, 0, 0).box(x, crown + 2.0, s * (H.hz + 0.012), 0.09, 0.55, 0.01, 0, 1);
    }
    M.ink(CRIMSON, SURF.cloth, 0.05).box(0, crown + 0.02, H.hz + 0.09, 0.62, 0.5, 0.03, 0, 0.9); M.ink(GILT, SURF.gilt, 0.02).box(0, crown + 0.02, H.hz + 0.125, 0.16, 0.4, 0.01, 0, 1);
    for (const s of [-1, 1]) {
      const x = s * 3.85, z = H.hz + 0.16, t = 7.7, b = 3.6, w = 0.62;
      M.ink(TIMBER_D, SURF.wood).box(x, t + 0.06, z - 0.05, w + 0.12, 0.05, 0.05, 0, 1);
      M.ink(CRIMSON, SURF.cloth).cloth([x - w, t, z], [x + w, t, z], [x + w, b, z], [x - w, b, z], 0.5);
      M.ink(GILT, SURF.cloth).cloth([x - 0.15, t - 0.25, z + 0.03], [x + 0.15, t - 0.25, z + 0.03], [x + 0.15, b + 0.3, z + 0.03], [x - 0.15, b + 0.3, z + 0.03], 0.52);
    }
    /* its roof, walked on: a parapet either side */
    M.ink(0x6c7076, SURF.slab, 0.08); face([-H.hx, H.h + 0.01, H.hz], [H.hx, H.h + 0.01, H.hz], [H.hx, H.h + 0.01, -H.hz], [-H.hx, H.h + 0.01, -H.hz], [0, 1, 0]);
    merlons(-H.hx, H.hx, -H.hz + 0.25, H.h); merlons(-H.hx, H.hx, H.hz - 0.25, H.h);
    /* solid: the piers, and the whole of the arch from the grille to the far face */
    for (const s of [-1, 1]) box(s * (H.pass + H.hx) / 2, 0, (H.hx - H.pass) / 2, H.hz, -3, H.h);
    GATE.solid = box(0, (H.port + 0.15 - H.hz) / 2, H.pass, (H.port + 0.15 + H.hz) / 2, -3, H.h); box(0, 0, H.pass, H.hz, crown - 0.4, H.h);
    floor(0, 0, H.hx, H.hz, H.h);
  }

  // ---- the two towers: round, battered a little at the foot, a crown standing out on a corbel course, slits
  for (const s of [-1, 1]) {
    const T = TOWER, cx = s * T.x, cz = T.z, east = s > 0;
    stone(GREY[0]).drum(cx, -0.5, cz, T.r + 0.5, T.r + 0.18, 2.4, 22, false, 0.8);
    stone(GREY[0]).drum(cx, 1.9, cz, T.r + 0.18, T.r, T.h - 2.9, 22, false, 0.95);
    stone(0x9a9ea4).drum(cx, T.h - 1.0, cz, T.r, T.top, 0.5, 22, false, 0.8); stone(GREY[3]).drum(cx, T.h - 0.5, cz, T.top, T.top, 0.5, 22, true, 0.95);
    M.ink(0x6c7076, SURF.slab, 0.08).drum(cx, T.h, cz, T.top - 0.5, T.top - 0.5, 0.012, 22, true, 1);
    for (const a of [0.5, 1.75, -0.6, 2.9, -1.9]) for (const y of [3.4, 8.2]) { const r = T.r + 0.1 - (y > 5 ? 0.06 : 0), ax = cx + Math.sin(a) * r, az = cz - Math.cos(a) * r; M.ink(0x0c0c0e, 0, 0).box(ax, y, az, 0.085, 0.6, 0.03, -a, 1); }
    /* the parapet: a ring of low wall with merlons on it, open on the east tower where the stair comes up */
    const N = 18, pr = T.top - 0.27;
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * Math.PI * 2, ax = cx + Math.cos(a) * pr, az = cz + Math.sin(a) * pr, hl = pr * Math.tan(Math.PI / N) + 0.02, turn = Math.PI / 2 - a;
      /* the gap: toward the stair's head, east and a little south (+x, +z) */
      if (east && Math.abs(a - 0.42) < 0.34) continue;
      stone().box(ax, T.h + 0.45, az, hl, 0.45, 0.25, turn, 0.92); box(ax, az, hl, 0.25, T.h, T.h + 0.9, turn);
      if (i % 2 === 0) { stone().box(ax, T.h + 1.3, az, hl * 0.72, 0.4, 0.25, turn, 0.95); box(ax, az, hl * 0.72, 0.25, T.h + 0.9, T.h + 1.7, turn); }
    }
    circle(cx, cz, T.r + 0.2, -3, T.h - 0.5);
    { const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ring.push(at(cx + Math.cos(a) * T.top, cz + Math.sin(a) * T.top)); } zone.prism(ring, base + T.h - 1, base + T.h - 0.4); zone.prism(ring, -1e9, 1e9, base + T.h); }
    /* the Crown's banner on a pole at the back of each top, clear of the view north */
    {
      const px = cx - s * 1.9, pz = cz + 3.0, y0 = T.h, hgt = 5.4, w = 0.7, t = y0 + hgt - 0.3, b = t - 2.6;
      M.ink(TIMBER_D, SURF.wood).drum(px, y0, pz, 0.08, 0.05, hgt, 6).box(px, t + 0.05, pz, w + 0.1, 0.04, 0.04);
      M.ink(CRIMSON, SURF.cloth).cloth([px - w, t, pz + 0.03], [px + w, t, pz + 0.03], [px + w, b, pz + 0.03], [px - w, b, pz + 0.03], 1);
      M.ink(GILT, SURF.cloth).cloth([px - 0.17, t - 0.2, pz + 0.06], [px + 0.17, t - 0.2, pz + 0.06], [px + 0.17, b + 0.3, pz + 0.06], [px - 0.17, b + 0.3, pz + 0.06], 1.02);
      circle(px, pz, 0.12, y0, y0 + 2.2);
    }
  }

  // ---- the curtain wall either side: dressed stone on a plinth, buttressed outside, a walk on top behind a parapet
  for (const s of [-1, 1]) {
    const W = WALL, x0 = s * W.from, x1 = s * W.to, cx = (x0 + x1) / 2, hx = Math.abs(x1 - x0) / 2;
    stone(GREY[0]).box(cx, W.h / 2 - 1, 0, hx, W.h / 2 + 1, W.t, 0, 0.84); stone(DARK).box(cx, 0.1, 0, hx, 0.5, W.t + 0.14, 0, 0.9);
    stone(0x9a9ea4).box(cx, W.h - 0.12, -W.t - 0.06, hx, 0.12, 0.08, 0, 0.95);
    for (let x = W.from + 4; x < W.to - 2; x += 7) { stone(GREY[2]).box(s * x, 2.0, -W.t - 0.4, 0.6, 2.4, 0.42, 0, 0.84); M.ink(GREY[2], SURF.block, 0.08); face([s * x - 0.6, 4.4, -W.t - 0.82], [s * x + 0.6, 4.4, -W.t - 0.82], [s * x + 0.6, 5.3, -W.t], [s * x - 0.6, 5.3, -W.t], [0, 1, -1]); box(s * x, -W.t - 0.4, 0.6, 0.42, -3, 4.4); }
    M.ink(0x6c7076, SURF.slab, 0.08); face([x0, W.h + 0.01, W.t], [x1, W.h + 0.01, W.t], [x1, W.h + 0.01, -W.t], [x0, W.h + 0.01, -W.t], [0, 1, 0]);
    merlons(x0, x1, -W.t + 0.25, W.h);
    box(cx, 0, hx, W.t, -4, W.h); floor(cx, 0, hx, W.t, W.h);
    /* the turret that ends it: square, a storey over the walk, capped in slate */
    const tx = s * (W.to + W.turret), th = W.h + 2.2;
    stone(GREY[1]).box(tx, th / 2 - 1, 0, W.turret, th / 2 + 1, W.turret, 0, 0.84); stone(DARK).box(tx, 0.1, 0, W.turret + 0.14, 0.5, W.turret + 0.14, 0, 0.9);
    stone(0x9a9ea4).box(tx, th - 0.1, 0, W.turret + 0.12, 0.12, W.turret + 0.12, 0, 0.95);
    for (const [dx, dz, t] of [[0, -1, 0], [s, 0, Math.PI / 2]]) M.ink(0x0c0c0e, 0, 0).box(tx + dx * (W.turret + 0.012), W.h + 0.9, dz * (W.turret + 0.012), 0.085, 0.5, 0.012, t, 1);
    { const r = W.turret + 0.3, y = th + 0.02, ap = [tx, th + 2.4, 0], c = [[tx - r, y, -r], [tx + r, y, -r], [tx + r, y, r], [tx - r, y, r]];
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], mx = (a[0] + b[0]) / 2 - tx, mz = (a[2] + b[2]) / 2; M.ink(SLATE, SURF.slab, 0.1); _u.set(b[0] - a[0], 0, b[2] - a[2]).cross(_v.set(ap[0] - a[0], ap[1] - a[1], ap[2] - a[2])); if (_u.x * mx + _u.z * mz + _u.y >= 0) M.tri(a, b, ap, 0.85, 0.85, 1); else M.tri(b, a, ap, 0.85, 0.85, 1); } }
    box(tx, 0, W.turret, W.turret, -4, th);
    floor(tx, 0, W.turret + 0.3, W.turret + 0.3, (lx, lz) => th + 2.4 * (1 - Math.max(Math.abs(lx - tx), Math.abs(lz)) / (W.turret + 0.3)));
    /* and the palisade that runs on from it into the trees: sharpened stakes, on the ground as it lies */
    for (let x = W.to + W.turret * 2 + 0.3; x < W.pale; x += 0.46) { const y = gy(s * x, 0), h = 3.0 + R() * 0.5; M.ink(R() < 0.5 ? TIMBER : 0x54402a, SURF.wood, 0.12).drum(s * x, y - 0.4, (R() - 0.5) * 0.12, 0.2, 0.17, h, 5, false).drum(s * x, y - 0.4 + h, 0, 0.17, 0, 0.5, 5, false); }
    { const a = W.to + W.turret * 2, cxp = s * (a + W.pale) / 2, y = Math.min(gy(s * a, 0), gy(s * W.pale, 0)); box(cxp, 0, (W.pale - a) / 2 + 0.1, 0.24, y - 3, Math.max(gy(s * a, 0), gy(s * W.pale, 0)) + 3.1); }
  }

  // ---- the stone stair up the east wall's inner face, from the yard to the walk, and its landing
  {
    const [xa, xb, ya, yb, z0, z1] = STAIR.a, n = 24, d = Math.sign(xb - xa), run = Math.abs(xb - xa) / n, cz = (z0 + z1) / 2, hz = (z1 - z0) / 2, land = 2.5, lx0 = xb + d * land / 2;
    for (let i = 0; i < n; i++) { const x = xa + d * (i + 0.5) * run, y = ya + (yb - ya) * (i + 1) / n; stone(i % 2 ? GREY[1] : GREY[2]).box(x, y / 2 - 0.5, cz, run / 2, y / 2 + 0.5, hz, 0, 0.86); box(x, cz, run / 2, hz, -3, y - (yb - ya) / n); }
    stone(GREY[1]).box(lx0, yb / 2 - 0.5, cz, land / 2, yb / 2 + 0.5, hz, 0, 0.86); box(lx0, cz, land / 2, hz, -3, yb);
    floor((xa + xb + d * land) / 2, cz, (Math.abs(xb - xa) + land) / 2, hz, (lx) => rise(STAIR.a, lx));
    /* a low wall down its open side, stepped with it, and round the landing */
    for (let i = 0; i < 6; i++) { const xm = xa + d * (i + 0.5) * Math.abs(xb - xa) / 6, lo = rise(STAIR.a, xm - d), hi = rise(STAIR.a, xm + d); stone(GREY[3]).box(xm, (hi + 0.9) / 2 - 0.5, z1 + 0.16, 1.0, (hi + 0.9) / 2 + 0.5, 0.16, 0, 0.9); box(xm, z1 + 0.16, 1.0, 0.16, lo - 3, hi + 0.9); }
    stone(GREY[3]).box(lx0, yb / 2 + 0.45 - 0.5, z1 + 0.16, land / 2, yb / 2 + 0.45 + 0.5, 0.16, 0, 0.9); box(lx0, z1 + 0.16, land / 2, 0.16, -3, yb + 0.9);
    stone(GREY[3]).box(xb + d * (land + 0.16), yb / 2 + 0.45 - 0.5, cz, 0.16, yb / 2 + 0.45 + 0.5, hz + 0.32, 0, 0.9); box(xb + d * (land + 0.16), cz, 0.16, hz + 0.32, -3, yb + 0.9);
  }
  // ---- the timber stair from the walk to the east tower's top: two strings, treads, a rail either side, on posts
  {
    const [xa, xb, ya, yb, z0, z1] = STAIR.b, n = 26, run = (xa - xb) / n, cz = (z0 + z1) / 2, hz = (z1 - z0) / 2;
    for (let i = 0; i < n; i++) { const x = xa - (i + 0.5) * run, y = ya + (yb - ya) * (i + 0.5) / n; M.ink(i % 2 ? TIMBER : 0x54402a, SURF.wood, 0.1).box(x, y + 0.06, cz, run / 2 + 0.03, 0.04, hz, 0, 0.9); }
    const beam = (z, lift, hy, hzz, hex) => { const q = [[xa, ya + lift - hy, z - hzz], [xb, yb + lift - hy, z - hzz], [xb, yb + lift + hy, z - hzz], [xa, ya + lift + hy, z - hzz]], p = q.map((v) => [v[0], v[1], z + hzz]);
      M.ink(hex, SURF.wood, 0.1); face(q[0], q[1], q[2], q[3], [0, 0, -1]); face(p[0], p[1], p[2], p[3], [0, 0, 1]); face(q[3], q[2], p[2], p[3], [0, 1, 0]); face(q[0], q[1], p[1], p[0], [0, -1, 0]); };
    for (const z of [z0 + 0.06, z1 - 0.06]) { beam(z, -0.14, 0.14, 0.06, TIMBER_D); beam(z, 1.0, 0.05, 0.05, TIMBER); }
    for (let k = 0; k <= 5; k++) { const x = xa - (xa - xb) * k / 5, y = rise(STAIR.b, x); for (const z of [z0 + 0.06, z1 - 0.06]) { M.ink(TIMBER_D, SURF.wood, 0.1).box(x, y + 0.5, z, 0.06, 0.55, 0.06); if (k > 0) M.ink(TIMBER_D, SURF.wood, 0.1).box(x, (y + WALL.h) / 2 - 0.1, z, 0.09, (y - WALL.h) / 2 - 0.1, 0.09, 0, 0.8); } }
    floor((xa + xb) / 2, cz, (xa - xb) / 2, hz, (lx) => rise(STAIR.b, lx), true);
    /* the rails, solid as far up as a body on the stair stands: a stepped run of thin boxes down each side */
    for (let i = 0; i < 10; i++) { const xm = xa - (i + 0.5) * (xa - xb) / 10, lo = rise(STAIR.b, xm + 0.6), hi = rise(STAIR.b, xm - 0.6); for (const z of [z0 + 0.06, z1 - 0.06]) box(xm, z, 0.52, 0.07, lo + 0.1, hi + 1.05); }
    /* the head of it: a stage of planks from the stair to the tower's top */
    M.ink(TIMBER, SURF.wood, 0.1).box(xb - 0.55, yb - 0.06, cz, 0.75, 0.06, hz + 0.1, 0, 0.9); floor(xb - 0.55, cz, 0.75, hz + 0.1, yb, true);
    for (const z of [z0 - 0.02, z1 + 0.02]) { M.ink(TIMBER, SURF.wood, 0.1).box(xb - 0.3, yb + 1.0, z, 0.55, 0.05, 0.05); box(xb - 0.3, z, 0.55, 0.07, yb, yb + 1.05); }
    /* a rail along the walk's yard side, but where the stone stair's landing meets it and where the timber stair stands */
    for (const [a, b] of [[STAIR.b[0], STAIR.a[1]], [STAIR.a[1] + 2.5, WALL.to]]) { const cxr = (a + b) / 2, hxr = (b - a) / 2; M.ink(TIMBER, SURF.wood, 0.1).box(cxr, WALL.h + 1.0, WALL.t - 0.08, hxr, 0.05, 0.05); for (let x = a + 0.1; x <= b; x += 2.05) M.ink(TIMBER_D, SURF.wood, 0.1).box(x, WALL.h + 0.5, WALL.t - 0.08, 0.05, 0.5, 0.05); box(cxr, WALL.t - 0.08, hxr, 0.07, WALL.h, WALL.h + 1.05); }
    { const a = -WALL.to, b = -WALL.from, cxr = (a + b) / 2, hxr = (b - a) / 2; M.ink(TIMBER, SURF.wood, 0.1).box(cxr, WALL.h + 1.0, WALL.t - 0.08, hxr, 0.05, 0.05); for (let x = a + 0.1; x <= b; x += 2.05) M.ink(TIMBER_D, SURF.wood, 0.1).box(x, WALL.h + 0.5, WALL.t - 0.08, 0.05, 0.5, 0.05); box(cxr, WALL.t - 0.08, hxr, 0.07, WALL.h, WALL.h + 1.05); }
  }

  // ---- the yard. Flags before the gate; the road through; and each thing in its place
  M.ink(0x6c7076, SURF.slab, 0.1); face([-7.5, 0.035, HOUSE.hz + 0.12], [7.5, 0.035, HOUSE.hz + 0.12], [7.5, 0.035, 13], [-7.5, 0.035, 13], [0, 1, 0], 0.85, 0.85, 1, 1);
  /* a building of the Crown's: dressed stone to the eaves, slate over it, its long side along the frame's z. `door`:
     which side its door is on (+1 east, -1 west), and where along it */
  const hall = (cx, cz, hx, hz, h, rs, door, doors, wins) => {
    stone(GREY[1]).box(cx, h / 2 - 0.5, cz, hx, h / 2 + 0.5, hz, 0, 0.84); stone(DARK).box(cx, 0.1, cz, hx + 0.1, 0.45, hz + 0.1, 0, 0.9);
    M.ink(SLATE, SURF.slab, 0.1).roof(cx, h, cz, hz + 0.45, hx + 0.4, rs, Math.PI / 2, GREY[1], 0.16);
    const fx = cx + door * (hx + 0.02);
    for (const dz of doors) { M.ink(0x9a9ea4, SURF.carved, 0.06).box(fx, 1.2, cz + dz, 0.03, 1.22, 0.72, 0, 0.95); M.ink(TIMBER_D, SURF.wood, 0.1).box(fx + door * 0.02, 1.08, cz + dz, 0.03, 1.08, 0.56, 0, 0.8); M.ink(IRON, 0, 0.04).box(fx + door * 0.05, 1.1, cz + dz + 0.4, 0.015, 0.05, 0.05); stone(DARK).box(fx + door * 0.4, 0.08, cz + dz, 0.4, 0.1, 0.8, 0, 0.95); }
    for (const dz of wins) { M.ink(0x9a9ea4, SURF.carved, 0.06).box(fx, 2.0, cz + dz, 0.03, 0.56, 0.46, 0, 0.95); M.ink(0x2a2f38, SURF.window, 0).box(fx + door * 0.02, 2.0, cz + dz, 0.03, 0.44, 0.34, 0, 1); M.ink(TIMBER_D, SURF.wood, 0.1).box(fx + door * 0.045, 2.0, cz + dz, 0.012, 0.44, 0.025).box(fx + door * 0.045, 2.0, cz + dz, 0.012, 0.025, 0.34); }
    box(cx, cz, hx, hz, -3, h); floor(cx, cz, hx + 0.4, hz + 0.45, (lx) => h + rs * (1 - Math.abs(lx - cx) / (hx + 0.4)));
    /* and under the slates it is solid too, in two steps that keep under the roof's own slope: nothing glides in at a gable */
    for (const k of [1, 2]) box(cx, cz, hx * (1 - k / 3), hz + 0.4, h - 0.2, h + rs * k / 3 - 0.05);
  };
  /* the barrack block, on the west side: one long room, a door and four windows to the yard, a stack at its north end */
  {
    const cx = -23, cz = 25, hx = 3.8, hz = 10.5, h = 3.6;
    hall(cx, cz, hx, hz, h, 2.5, 1, [0], [-7.2, -3.6, 3.6, 7.2]);
    stone(GREY[2]).box(cx, 3.6, cz - hz + 0.8, 0.7, 3.9, 0.6, 0, 0.9); stone(DARK).box(cx, 7.55, cz - hz + 0.8, 0.8, 0.1, 0.7); box(cx, cz - hz + 0.8, 0.7, 0.6, h, 7.6);
    const [sx, sz] = at(cx, cz - hz + 0.8); out.smokes.push({ x: sx, y: base + 7.8, z: sz, k: 1 });
    /* a bench under the windows, and a rack of spears by the door */
    M.ink(TIMBER, SURF.wood, 0.1).box(cx + hx + 0.5, 0.45, cz + 5.4, 0.22, 0.035, 1.3).box(cx + hx + 0.5, 0.22, cz + 4.3, 0.18, 0.22, 0.05).box(cx + hx + 0.5, 0.22, cz + 6.5, 0.18, 0.22, 0.05); box(cx + hx + 0.5, cz + 5.4, 0.24, 1.3, -1, 0.5);
    M.ink(TIMBER_D, SURF.wood, 0.1).box(cx + hx + 0.3, 0.75, cz - 2.2, 0.05, 0.75, 0.05).box(cx + hx + 0.3, 0.75, cz - 4.2, 0.05, 0.75, 0.05).box(cx + hx + 0.3, 1.4, cz - 3.2, 0.04, 0.04, 1.05);
    for (let i = 0; i < 5; i++) { M.ink(0x6a5236, SURF.wood, 0.1).box(cx + hx + 0.42, 1.2, cz - 4.0 + i * 0.4, 0.02, 1.25, 0.02); M.ink(0xa9adb3, 0, 0.04).box(cx + hx + 0.42, 2.58, cz - 4.0 + i * 0.4, 0.012, 0.15, 0.03); }
    box(cx + hx + 0.36, cz - 3.2, 0.14, 1.1, -1, 2.4);
  }
  /* the quartermaster's store, on the east side: a stone store with a slate lean-to along its yard side, and under
     that the stock, in rows, counted */
  {
    const cx = 23.5, cz = 14, hx = 3.6, hz = 4.6, h = 3.4;
    hall(cx, cz, hx, hz, h, 2.2, -1, [-2.4], [1.6]);
    const x0 = cx - hx - 4.2, x1 = cx - hx, z0 = cz - hz + 0.3, z1 = cz + hz + 2.6;
    for (const z of [z0, (z0 + z1) / 2, z1]) { M.ink(TIMBER_D, SURF.wood, 0.1).box(x0, 1.3, z, 0.09, 1.3, 0.09, 0, 0.8); circle(x0, z, 0.14, -1, 2.6); }
    M.ink(TIMBER_D, SURF.wood, 0.1).box(x0, 2.62, (z0 + z1) / 2, 0.08, 0.07, (z1 - z0) / 2 + 0.3);
    M.ink(SLATE, SURF.slab, 0.1); face([x0 - 0.35, 2.7, z0 - 0.3], [x1, 3.35, z0 - 0.3], [x1, 3.35, z1 + 0.3], [x0 - 0.35, 2.7, z1 + 0.3], [0, 1, 0]); M.ink(0x2c2620, SURF.wood, 0.1); face([x0 - 0.35, 2.66, z0 - 0.3], [x1, 3.31, z0 - 0.3], [x1, 3.31, z1 + 0.3], [x0 - 0.35, 2.66, z1 + 0.3], [0, -1, 0], 0.6, 0.6, 0.6, 0.6);
    floor((x0 + x1) / 2 - 0.17, (z0 + z1) / 2, (x1 - x0) / 2 + 0.17, (z1 - z0) / 2 + 0.3, (lx) => 2.7 + 0.65 * (lx - (x0 - 0.35)) / (x1 - x0 + 0.35), true);
    /* the stock: crates three by two by two with a third course on half of them, every one the same and square to the
       wall, each marked with the Crown's bar; a row of barrels; sacks */
    const crate = (x, y, z, k = 0.42) => { M.ink(0x7a5c38, SURF.wood, 0.1).box(x, y + k, z, k, k, k, 0, 0.85); M.ink(TIMBER_D, SURF.wood, 0.06).box(x, y + k, z, k + 0.012, 0.05, k + 0.012).box(x - k - 0.006, y + k, z, 0.012, k, 0.05); M.ink(CRIMSON, SURF.cloth, 0.04).box(x - k - 0.012, y + k + 0.16, z, 0.006, 0.09, 0.2, 0, 1); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < (i < 2 ? 3 : 2); k++) crate(x1 - 0.55 - j * 0.9, k * 0.845, cz + 2.9 + i * 0.9);
    box(x1 - 1.0, cz + 3.8, 0.9, 1.38, -1, 1.7); floor(x1 - 1.0, cz + 3.8, 0.9, 1.38, 1.69);
    for (let i = 0; i < 4; i++) { const bz = cz - 1.2 + i * 0.86; M.ink(0x6a4a2c, SURF.wood, 0.1).drum(x1 - 0.5, 0, bz, 0.34, 0.4, 0.5, 9, false).drum(x1 - 0.5, 0.5, bz, 0.4, 0.34, 0.5, 9, true); M.ink(IRON, 0, 0.04).drum(x1 - 0.5, 0.2, bz, 0.385, 0.395, 0.06, 9, false).drum(x1 - 0.5, 0.76, bz, 0.385, 0.375, 0.06, 9, false); circle(x1 - 0.5, bz, 0.4, -1, 1.0); }
    for (let i = 0; i < 5; i++) { M.ink(i % 2 ? 0xa39474 : 0x988a6a, SURF.cloth, 0.1).box(x1 - 1.6 - (i % 2) * 0.1, 0.2 + Math.floor(i / 3) * 0.34, cz + 0.2 + (i % 3) * 0.62, 0.36, 0.19, 0.27, 0.1 * (i % 2), 0.8); }
    box(x1 - 1.6, cz + 0.8, 0.45, 0.95, -1, 0.7);
    /* the tally: a slate on a post by the stock, rows of chalk strokes in fives; and a writing desk with its ledger */
    { const tx = x0 + 0.9, tz = cz + 3.8; M.ink(TIMBER_D, SURF.wood, 0.1).box(tx, 0.8, tz, 0.05, 0.8, 0.05); M.ink(0x23262b, SURF.slab, 0.04).box(tx - 0.06, 1.45, tz, 0.02, 0.42, 0.34, 0, 1); M.ink(TIMBER, SURF.wood, 0.08).box(tx - 0.06, 1.45, tz, 0.016, 0.46, 0.38, 0, 1);
      for (let r = 0; r < 5; r++) for (let k = 0; k < 4 + (r % 2); k++) { if (r === 4 && k > 2) break; M.ink(0xd8d8d0, 0, 0).box(tx - 0.085, 1.74 - r * 0.14, tz - 0.26 + k * 0.035 + Math.floor(k / 5) * 0.05, 0.002, 0.045, 0.005, 0, 1); M.ink(0xd8d8d0, 0, 0).box(tx - 0.085, 1.74 - r * 0.14, tz + 0.02 + k * 0.035, 0.002, 0.045, 0.005, 0, 1); }
      circle(tx, tz, 0.16, -1, 1.9);
      const dx = x0 + 1.6, dz = cz - 2.6; M.ink(TIMBER, SURF.wood, 0.1).box(dx, 0.92, dz, 0.42, 0.035, 0.6); for (const [a, b] of [[-0.36, -0.52], [0.36, -0.52], [-0.36, 0.52], [0.36, 0.52]]) M.ink(TIMBER_D, SURF.wood, 0.1).box(dx + a, 0.45, dz + b, 0.04, 0.45, 0.04);
      M.ink(0xd9d2bc, SURF.cloth, 0.04).box(dx, 0.975, dz, 0.2, 0.02, 0.28, 0.08, 1); M.ink(0x5a1a16, SURF.cloth, 0.04).box(dx + 0.02, 0.965, dz - 0.3, 0.21, 0.012, 0.03, 0.08, 1); M.ink(0x1c1c1c, 0, 0).drum(dx - 0.28, 0.955, dz + 0.4, 0.035, 0.03, 0.07, 6);
      box(dx, dz, 0.44, 0.62, -1, 0.96); }
  }
  /* the stable, further down the east side: timber on a stone footing, open to the yard, three stalls; a trough before
     it, hay within. No horse stands in it yet */
  {
    const cx = 24, cz = 39, hx = 3.6, hz = 6.2, h = 3.0, back = cx + hx;
    stone(DARK).box(cx, -0.22, cz, hx, 0.3, hz, 0, 0.9);
    M.ink(TIMBER, SURF.wood, 0.12).box(back - 0.1, h / 2 + 0.2, cz, 0.1, h / 2, hz, 0, 0.8); box(back - 0.1, cz, 0.12, hz, -1, h + 0.6);
    for (const s of [-1, 1]) { M.ink(TIMBER, SURF.wood, 0.12).box(cx, h / 2 + 0.2, cz + s * (hz - 0.1), hx, h / 2, 0.1, 0, 0.8); box(cx, cz + s * (hz - 0.1), hx, 0.12, -1, h + 0.6); }
    for (const dz of [-hz / 3, hz / 3]) { M.ink(0x54402a, SURF.wood, 0.12).box(cx + 0.6, 0.95, cz + dz, hx - 0.8, 0.7, 0.06, 0, 0.85); box(cx + 0.6, cz + dz, hx - 0.8, 0.08, -1, 1.65); }
    for (const dz of [-hz + 0.1, -hz / 3, hz / 3, hz - 0.1]) { M.ink(TIMBER_D, SURF.wood, 0.1).box(cx - hx + 0.1, h / 2 + 0.2, cz + dz, 0.1, h / 2, 0.1, 0, 0.8); circle(cx - hx + 0.1, cz + dz, 0.14, -1, h + 0.5); }
    M.ink(TIMBER_D, SURF.wood, 0.1).box(cx - hx + 0.1, h + 0.12, cz, 0.1, 0.1, hz);
    M.ink(SLATE, SURF.slab, 0.1); face([cx - hx - 0.5, h + 0.2, cz - hz - 0.3], [back + 0.3, h + 1.5, cz - hz - 0.3], [back + 0.3, h + 1.5, cz + hz + 0.3], [cx - hx - 0.5, h + 0.2, cz + hz + 0.3], [0, 1, 0]);
    M.ink(0x2c2620, SURF.wood, 0.1); face([cx - hx - 0.5, h + 0.14, cz - hz - 0.3], [back + 0.3, h + 1.44, cz - hz - 0.3], [back + 0.3, h + 1.44, cz + hz + 0.3], [cx - hx - 0.5, h + 0.14, cz + hz + 0.3], [0, -1, 0], 0.55, 0.55, 0.55, 0.55);
    for (const s of [-1, 1]) { M.ink(TIMBER, SURF.wood, 0.12); const z = cz + s * (hz - 0.1); face([cx - hx, h + 0.2, z], [back, h + 0.2, z], [back, h + 1.45, z], [cx - hx, h + 0.3, z], [0, 0, s]); }
    floor(cx - 0.1, cz, hx + 0.4, hz + 0.3, (lx) => h + 0.2 + 1.3 * (lx - (cx - hx - 0.5)) / (hx * 2 + 0.8), true);
    for (const dz of [-hz * 2 / 3, 0, hz * 2 / 3]) { M.ink(STRAW, SURF.thatch, 0.14).box(cx + 1.6, 0.1, cz + dz, 1.5, 0.05, 1.6, 0, 0.9); M.ink(STRAW, SURF.thatch, 0.14).log(cx + 2.6, 0.6, cz + dz, 0.5, 0.55, 9, Math.PI / 2); box(cx + 2.6, cz + dz, 0.55, 0.6, -1, 1.1); }
    const tx = cx - hx - 1.6; M.ink(TIMBER, SURF.wood, 0.1).box(tx, 0.42, cz, 0.36, 0.2, 1.5, 0, 0.85); M.ink(0x2c3a44, SURF.pane, 0).box(tx, 0.6, cz, 0.28, 0.02, 1.42, 0, 1); for (const s of [-1, 1]) M.ink(TIMBER_D, SURF.wood, 0.1).box(tx, 0.12, cz + s * 1.2, 0.3, 0.12, 0.08); box(tx, cz, 0.38, 1.52, -1, 0.66);
    /* tack on the end wall: two saddles on pegs, a bucket */
    M.ink(0x4a2e1a, SURF.wood, 0.08).box(cx - hx - 0.35, 0.22, cz + hz - 1.2, 0.2, 0.22, 0.2, 0.3, 0.85);
  }
  /* the drill yard, on the west side beyond the barracks: four straw targets on posts in a row, the ground before
     them trodden; a rack of practice swords */
  for (const [x, z] of TARGETS) {
    M.ink(TIMBER_D, SURF.wood, 0.1).box(x, 0.85, z, 0.07, 0.95, 0.07, 0, 0.8).box(x, 1.36, z, 0.5, 0.05, 0.05);
    M.ink(STRAW, SURF.thatch, 0.16).drum(x, 0.7, z, 0.24, 0.3, 0.75, 8, false).drum(x, 1.45, z, 0.3, 0.2, 0.18, 8, true).drum(x, 1.66, z, 0.17, 0.15, 0.3, 7, true);
    M.ink(0x6a5236, SURF.cloth, 0.08).drum(x, 1.02, z, 0.285, 0.29, 0.07, 8, false).drum(x, 1.6, z, 0.19, 0.19, 0.05, 7, false);
    for (const s of [-1, 1]) M.ink(STRAW, SURF.thatch, 0.16).log(x + s * 0.38, 1.36, z, 0.085, 0.16, 6);
    M.ink(CRIMSON, SURF.cloth, 0.04).box(x, 1.2, z - 0.3, 0.09, 0.09, 0.012, 0, 1);
    circle(x, z, 0.3, -1, 1.95);
  }
  { const x = -27.5, z = 44; M.ink(TIMBER_D, SURF.wood, 0.1).box(x, 0.6, z - 0.9, 0.05, 0.6, 0.05).box(x, 0.6, z + 0.9, 0.05, 0.6, 0.05).box(x, 1.1, z, 0.04, 0.04, 0.95).box(x, 0.35, z, 0.04, 0.04, 0.95);
    for (let i = 0; i < 5; i++) { M.ink(0x7a6040, SURF.wood, 0.1).box(x + 0.09, 0.78, z - 0.7 + i * 0.35, 0.018, 0.62, 0.03); M.ink(TIMBER_D, SURF.wood, 0.1).box(x + 0.09, 1.08, z - 0.7 + i * 0.35, 0.02, 0.02, 0.1); }
    box(x + 0.03, z, 0.14, 1.0, -1, 1.5); }
  /* the well: a round kerb of dressed stone, a windlass under a small slate roof, a bucket on the kerb */
  {
    const [x, z] = [7, 30];
    stone(GREY[0]).drum(x, 0, z, 1.15, 1.1, 0.85, 14, false); stone(0x9a9ea4).drum(x, 0.85, z, 1.2, 1.2, 0.1, 14, true); M.ink(0x0a0c10, 0, 0).drum(x, 0.955, z, 0.82, 0.82, 0.004, 14, true, 1);
    for (const s of [-1, 1]) M.ink(TIMBER_D, SURF.wood, 0.1).box(x + s * 1.02, 1.55, z, 0.07, 0.75, 0.07);
    M.ink(TIMBER, SURF.wood, 0.1).log(x, 1.95, z, 0.09, 1.0, 7); M.ink(IRON, 0, 0.04).box(x + 1.22, 1.95, z, 0.03, 0.18, 0.03).box(x + 1.28, 2.12, z, 0.08, 0.025, 0.025);
    M.ink(0x8a7a58, SURF.cloth, 0.06).box(x - 0.2, 1.45, z, 0.012, 0.5, 0.012);
    M.ink(SLATE, SURF.slab, 0.1).roof(x, 2.3, z, 1.3, 0.8, 0.6, 0, TIMBER_D, 0.08);
    M.ink(0x6a4a2c, SURF.wood, 0.1).drum(x - 0.2, 0.95, z + 0.88, 0.13, 0.16, 0.3, 8, false);
    /* solid to its roof, whose ridge is stood on: nobody stands in the well's mouth under it */
    circle(x, z, 1.2, -1, 2.3); floor(x, z, 1.3, 0.8, (lx, lz) => 2.3 + 0.6 * (1 - Math.abs(lz - z) / 0.8));
  }
  /* the braziers: an iron basket on three legs, coals in it by day and a fire at dusk (the sentries' update lights
     them: a fire's row is the game's, and is given the zone only while it burns) */
  const fires = [];
  for (const [lx, lz, y] of BRAZIERS) {
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; M.ink(IRON, 0, 0.04).box(lx + Math.cos(a) * 0.2, y + 0.42, lz + Math.sin(a) * 0.2, 0.025, 0.44, 0.025); }
    M.ink(IRON, 0, 0.04).drum(lx, y + 0.8, lz, 0.2, 0.34, 0.3, 8, false).drum(lx, y + 0.8, lz, 0.2, 0.2, 0.01, 8, true);
    M.ink(0x2a1d16, 0, 0.2).drum(lx, y + 1.0, lz, 0.29, 0.26, 0.06, 8, true); M.ink(0x1c0804, SURF.ember, 0).box(lx, y + 1.065, lz, 0.1, 0.01, 0.1, 0.5, 1);
    circle(lx, lz, 0.32, y - 1, y + 1.1);
    const [x, z] = at(lx, lz), f = { x, y: base + y + 1.15, z, r: 0.75, zone: 'deepwood' }; fires.push(f); out.fires.push(f);
  }
  /* the way in from the road: a banner either side of it where the yard begins, and a rail fence round the yard,
     squared off, with the gap for the road */
  for (const s of [-1, 1]) {
    const px = s * 5.2, pz = 57, hgt = 7, w = 0.72, t = hgt - 0.3, b = t - 3.0;
    M.ink(TIMBER_D, SURF.wood).drum(px, 0, pz, 0.1, 0.06, hgt, 6).box(px, t + 0.05, pz, w + 0.1, 0.04, 0.04); stone(DARK).drum(px, 0, pz, 0.36, 0.3, 0.4, 8, true);
    M.ink(CRIMSON, SURF.cloth).cloth([px - w, t, pz + 0.03], [px + w, t, pz + 0.03], [px + w, b, pz + 0.03], [px - w, b, pz + 0.03], 1);
    M.ink(GILT, SURF.cloth).cloth([px - 0.17, t - 0.2, pz + 0.06], [px + 0.17, t - 0.2, pz + 0.06], [px + 0.17, b + 0.3, pz + 0.06], [px - 0.17, b + 0.3, pz + 0.06], 1.02);
    circle(px, pz, 0.36, -1, 3);
    const rail = (ax, az, bx, bz) => { const along = Math.abs(bx - ax) > Math.abs(bz - az), l = along ? Math.abs(bx - ax) : Math.abs(bz - az), cxr = (ax + bx) / 2, czr = (az + bz) / 2;
      for (const y of [0.5, 0.95]) M.ink(TIMBER, SURF.wood, 0.1).box(cxr, y, czr, along ? l / 2 : 0.035, 0.05, along ? 0.035 : l / 2);
      const n = Math.round(l / 2.5); for (let i = 0; i <= n; i++) M.ink(TIMBER_D, SURF.wood, 0.1).box(ax + (bx - ax) * i / n, 0.55, az + (bz - az) * i / n, 0.06, 0.6, 0.06, 0, 0.8);
      box(cxr, czr, along ? l / 2 : 0.08, along ? 0.08 : l / 2, -1, 1.1); };
    rail(s * 7.5, 57, s * 32.4, 57); rail(s * 32.4, 57, s * 32.4, WALL.t + (s > 0 ? 2.4 : 0.1));
  }

  // ---- the chest on the east tower's top, its front to the middle of the floor
  { const [x, z] = at(CHEST.lx, CHEST.lz); out.chests.push({ id: CHEST.id, x, z, yaw: look(1, 0.12), reach: 2 }); }

  const mesh = M.mesh('deepwood:porte-grise'); g.add(mesh); GATE.mesh = mesh; GATE.open = false; GATE.kept = null;
  post(fires);
  return out;
}

/* ---- the soldiers. Eight, in the Crown's kit (actors/folk.js, `CROWN`, copied here so that the land does not import
   the people; OG-048): two at the gate, one on each tower, three who drill at the targets by day and stand at the
   yard's brazier by night, and one by the store. Where each is comes off the hour alone, as the townsfolk's does
   (actors/folk.js): nothing is rolled or saved. They are no one to talk to and have no names: within a few metres one
   looks at you and nods, once. They are not among `G.folk`, so nothing offers a word with them */
const CROWN = { skin: 0xc09674, hair: 0x2a1c14, tunic: 0x8c1d19, surcoat: 0x7a1a16, mantle: 0x6e1713, armour: 0x42464c, sleeve: 0x3e4248, trousers: 0x2a2626, boots: 0x241a14, leather: 0x2a1c12, trim: 0xb08a2e, pauldron: 0x5a5e65, bracer: 0x3e3a34, glove: 0x3a2a1a, hood: 0x44484e, helm: 'nasal', helmC: 0x62676e, helmTrim: 0xb08a2e, gauntlet: 0x42464c, greaves: 0x50545a, greavesTrim: 0x666b72 };
const SKIN = [0xc09674, 0xb88660, 0xc9a07c, 0xa87a54], HAIR = [0x2a1c14, 0x4a3420, 0x6a5a48, 0x1c1612];
const DAY = [6, 19.2], PACE = 1.25;   /* the hours the day's posts are kept between, and a walk's speed (a play-second is 1/100 of an hour) */
/* each: [x, z, looking along (dx, dz), what the hands do, metres up] by day, and by night where that differs */
const POSTS = [
  { day: [-3.4, 4.7, 0, 1, 'rest'] }, { day: [3.4, 4.7, 0, 1, 'rest'] },
  { day: [-TOWER.x, TOWER.z - 3.1, 0, -1, 'rest', TOWER.h] }, { day: [TOWER.x + 0.6, TOWER.z - 3.1, 0, -1, 'rest', TOWER.h] },
  { day: [TARGETS[0][0], TARGETS[0][1] - 1.5, 0, 1, 'drill'], night: [-9.4, 26, 1, 0, 'warm'] },
  { day: [TARGETS[1][0], TARGETS[1][1] - 1.5, 0, 1, 'drill'], night: [-7.3, 27.2, -0.5, -1, 'warm'] },
  { day: [TARGETS[3][0], TARGETS[3][1] - 1.5, 0, 1, 'drill'], night: [-7.3, 24.8, -0.5, 1, 'warm'] },
  { day: [14.6, 16.2, -1, 0.2, 'arms'], night: [14.3, 21.5, -1, 0, 'warm'] },
];
/* what the hands do, as poses (actors/anim.js sets the hands from a function it is given): the arms folded and the
   hands held to a fire are the vale's guards' own, and the drill is a cut at the straw every two and a half seconds;
   and over any of them the nod, `k` 0 to 1 through it */
const HANDS = {
  rest: () => {},
  arms: (P) => { P.rw = 1; P.lw = 1; P.rh.set(-0.1, 1.2, -0.2); P.lh.set(0.1, 1.17, -0.21); P.rd.set(-1, 0.1, 0); },
  warm: (P) => { P.rw = 1; P.lw = 1; P.rh.set(0.16, 1.08, -0.46); P.lh.set(-0.16, 1.08, -0.46); P.rd.set(0, 0.6, -0.8); P.lean = 0.1; },
  drill: (P, t, ph) => { const k = ((t + ph) / 2.5) % 1, up = k < 0.5 ? smooth(0, 0.5, k) : 1 - smooth(0.5, 0.62, k); P.rw = 1; P.rh.set(0.3 - up * 0.08, 0.95 + up * 0.62, -0.5 + up * 0.36); P.rd.set(-0.15 + up * 0.1, 0.1 + up * 0.9, -1 + up * 1.25); P.lean = 0.14 - up * 0.1; P.twist = 0.18 - up * 0.36; P.lw = 0.7; P.lh.set(-0.24, 1.08, -0.2); },
};
const _h = new THREE.Vector3();
export class Sentry extends Actor {
  constructor(i, row) {
    const d = row.day, [x, z] = at(d[0], d[1]);
    super({ id: 'grise:' + i, team: 'folk', name: '', zone: 'deepwood', x, z, y: base + (d[5] || 0), yaw: look(d[2], d[3]), hp: 999, scale: 0.98 + rng('grise:h:' + i)() * 0.06 });
    this.title = ''; this.plain = true; this.row = row; this.i = i; this.nod = -1; this.close = false;
    const T = rng('walk:grise:' + i), L = { ...CROWN, skin: SKIN[i % SKIN.length], hair: HAIR[(i * 3) % HAIR.length], bulk: 0.96 + T() * 0.14, shoulders: 0.98 + T() * 0.08 };
    if (i % 3 === 1) L.beard = L.hair;
    this.look = L;   /* kept for the fighting body that stands in for him (actors/crown.js; Session 3515), on a line of its own */
    this.rig = person(L); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T });
    if (i < 7) this.anim.hold(heldItem('crownsword'), i < 4 ? crownShield() : null);   /* the store's man carries a tally, not a sword */
    this.hands = (P, t) => { HANDS[this.pose || 'rest'](P, t, this.i * 0.9); if (this.nod >= 0) { const k = Math.sin(Math.min(1, this.nod / 0.9) * Math.PI); P.head = (P.head || 0) - 0.34 * k; } };
    this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  /* where the hour puts them: at the day's post or the night's, or on the straight walk between the two */
  place(hour) {
    const r = this.row, D = r.day, N = r.night || D, night = hour >= DAY[1] || hour < DAY[0], from = night ? D : N, to = night ? N : D;
    const secs = ((hour - (night ? DAY[1] : DAY[0]) + 24) % 24) * 100, len = Math.hypot(to[0] - from[0], to[1] - from[1]), m = secs * PACE;
    if (m >= len) return { x: to[0], z: to[1], yaw: look(to[2], to[3]), pose: to[4], up: to[5] || 0, there: true };
    const k = m / len; return { x: from[0] + (to[0] - from[0]) * k, z: from[1] + (to[1] - from[1]) * k, yaw: look(to[0] - from[0], to[1] - from[1]), pose: 'rest', up: 0, there: false, v: PACE };
  }
  update(dt) {
    if (G.zone !== 'deepwood') { if (this.rig.root.visible) this.rig.root.visible = false; return; }
    if (this.i === 0) tend(dt);
    if (this.away) { this.rig.root.visible = false; return; }   /* he is fighting, or fallen until morning (actors/crown.js; Session 3515) */
    const p = G.player, q = this.place(G.sky.hour), [x, z] = at(q.x, q.z), pos = this.pos;
    const jumped = Math.hypot(x - pos.x, z - pos.z) > 3; pos.x = x; pos.z = z;
    const d = this.dist(p), near = d < 150; this.rig.root.visible = near; if (!near) { this.yaw = q.yaw; return; }
    pos.y = q.up ? base + q.up : heightAt(x, z);
    const level = Math.abs(p.pos.y - pos.y) < 2.5, close = d < 4.5 && level && !p.dead;
    if (close && !this.close) this.nod = 0; this.close = close; if (this.nod >= 0) { this.nod += dt; if (this.nod > 0.9) this.nod = -1; }
    this.yaw = jumped ? q.yaw : dampAngle(this.yaw, q.yaw, q.there ? 3 : 8, dt);
    this.pose = q.pose; const drill = q.pose === 'drill' && !(close && d < 2.4);
    if (!drill && q.pose === 'drill') this.pose = 'rest';
    if (d < 0.8 && level && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - pos.x) * k; p.pos.z += (p.pos.z - pos.z) * k; }
    const s = this.st, fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), v = q.there || jumped ? 0 : PACE;
    s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = this.yaw; s.vx = fx * v; s.vz = fz * v; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = drill; s.block = false; s.action = null;
    s.gesture = this.hands; s.look = d < 7 && level && !p.dead ? p.headPos(_h) : null;
    this.anim.update(dt, s);
  }
}
/* What the post itself does, once a frame while the Deepwood is where you are (the first sentry calls it): the
   braziers burn from dusk to first light, and one who comes up to the gate is told that it is shut, once each time
   they come. The line is a plain draft, and no one says it */
export const SHUT = 'The gate is shut. The portcullis is down, and the doors behind it are barred.';
let FIRES = [], told = false;
/* Open, for one who may go north to Ironhaven (game/act-one.js, on its test links alone; Session 3700): the leaves and the grille are
   drawn at no size and stop nobody. The mesh is one, so their corners are gathered to a point and put back where they were */
const GATE = { from: 0, to: 0, solid: null, mesh: null, open: false, kept: null };
function swung() {
  const want = !!(G.act && G.act.road()), o = GATE; if (want === o.open || !o.mesh) return; o.open = want; o.solid.dead = want;
  const at = o.mesh.geometry.attributes.position, A = at.array; if (!o.kept) o.kept = A.slice(o.from, o.to);
  if (want) A.fill(0, o.from, o.to); else A.set(o.kept, o.from); at.needsUpdate = true;
}
function tend() {
  swung();
  const lit = (G.sky.night || 0) > 0.25; for (const f of FIRES) f.zone = lit ? 'deepwood' : 'deepwood:unlit';
  const p = G.player, [lx, lz] = local(p.pos.x, p.pos.z), by = Math.abs(lx) < 2.6 && lz > HOUSE.port && lz < HOUSE.hz + 2.6 && Math.abs(p.pos.y - base) < 1.5;
  if (by && !told && !GATE.open && G.started && !p.dead) { told = true; G.emit('note', SHUT); }
  else if (told && Math.hypot(lx, lz - 4) > 14) told = false;
}
function post(fires) {
  FIRES = fires; told = false;
  if (G.grise) return; G.grise = POSTS.map((row, i) => new Sentry(i, row)); G.actors.push(...G.grise);
}

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js), as the lesser gate does: what is built, the
   ground levelled under it, the yard's earth and the flags painted, the wood kept off it (the great trees too), and
   the name over the place, which is the canon's */
export function porteGrise(def) {
  const build0 = def.build, paint0 = def.paint, forest0 = def.forest, raw0 = def.raw, great0 = def.flora && def.flora.great;
  def.raw = (x, z, far) => {
    const h = raw0(x, z, far); if (Math.abs(x - GRISE.x) > 150 || Math.abs(z - GRISE.z) > 150) return h;
    const k = smooth(GRISE.ease, 0, outside(x, z)); return k > 0 ? h + (GRISE.level - h) * k : h;
  };
  def.build = function* (g, zone) {
    const out = yield* build0(g, zone); yield; const mine = yield* build(g, zone);
    for (const k of ['chests', 'spots', 'fires', 'smokes']) out[k] = [...(out[k] || []), ...mine[k]];
    return out;
  };
  def.paint = function* (g, T) {
    yield* paint0(g, T); yield;
    const P = (lx, lz) => { const [x, z] = at(lx, lz); return { x, z }; };
    T.stroke([P(-WALL.pale, 0), P(WALL.pale, 0)], 9, '#003800', 2);                    // nothing grows against the wall
    { const [x, z] = at(0, 31); T.disc(x, z, 31, '#006000', 4); }                      // the yard, its grass kept short and thin
    T.stroke([P(19, 10), P(19, 22)], 7, '#00a000', 1.5); T.stroke([P(23, 33.5), P(23, 44.5)], 9, '#00a000', 1.5);   // bare under the store's lean-to and in the stable
    T.stroke([P(-7, 8), P(7, 8)], 11, '#00a000', 2); { const [x, z] = at(7, 30); T.disc(x, z, 3, '#00a000', 1.5); } { const [x, z] = at(-8, 26); T.disc(x, z, 3.2, '#00a000', 1.5); }   // before the gate, round the well and the yard's fire
    T.stroke([P(-22, 45.6), P(-8, 45.6)], 5, '#00a000', 2);                             // the drill ground, trodden
    T.stroke([P(0, 3), P(0, 60)], 6.5, '#700000', 2); T.stroke([P(0, 3), P(0, 60)], 3.4, '#900000', 0.8);   // the road, straight through to the gate
  };
  def.forest = (x, z, h) => forest0(x, z, h) * griseClear(x, z);
  if (great0) def.flora.great = (x, z) => (griseClear(x, z) < 1 ? 0 : great0(x, z));
  def.names = [...(def.names || []), [...at(0, 26), 62, GRISE.name]];
  return def;
}
