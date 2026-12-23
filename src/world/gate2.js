/* global THREE */
// Inside the lesser gate under the Greenmeadow (backlog 4.6; Session 3437; Michael, 23 Dec 2026, on where the night's
// fights should live: "Agree with proposed locations": the guardian, the gargoyle and the fire elemental in a small
// second dungeon in the Deepwood, the guardian midway and the fire elemental its boss). A zone of its own, `gate2`,
// entered from the Deepwood (world/gate2ruin.js is its outside): x across, north is -z as everywhere, the door at the
// origin and the way in running north from it. Its names are plain drafts.
//
// The rock is the ground, as in the crypt (world/crypt.js): each room is a `cell`, a flat-sided shape on the plan with
// a floor's height and a ceiling's, the ground is the floor of whichever cell a point is in and ROCK everywhere else,
// and the zone keeps the land's rules (collide.js, `land`): a rise too steep to walk is a wall, to a body and to the
// camera alike. The walls, the floors and the ceilings are drawn from the same cells (`draw`), so what is solid is
// what is seen: where two cells meet along a side there is no wall, only the riser where one floor stands over the
// other and the lintel where one ceiling hangs under the other.
//
// The way through, about twenty minutes (every length a first guess):
//
//   the slit and its stair      down three metres from the door
//   the landing                 a barred door in its west wall, which opens from the far side only
//   the court of the gods       round, open to the sky far overhead; the gargoyle sleeps on its stonework
//   the broken gallery          a hall whose floor has fallen: a gap to jump (or the pit, and the climb out of it),
//                               a ledge to pull up onto, the dead that walk and one that throws
//   the lamp room               round and domed: the guardian (the Clearing Light), and a slab across the way on
//                               that stands while it does
//   the drop                    two ledges down, four metres each: no way back up
//   the hot passage             the forge's flue, to the room before the last
//   the last door's room        the barred door's stair goes up from here to the landing: lift the bar, and one who
//                               dies beyond it comes back by the short way
//   the forge                   eight-sided, bare, room to move: the fire elemental
//   the vault                   what the gate kept: the best chest, and a stair up into the meadow
import { G, say } from '../game/ctx.js';
import { Zones, roomZone } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { TIERS } from './layout.js';
import { under } from './under.js';
import { S, flag, setFlag } from '../game/state.js';
import { YARD } from '../actors/ember.js';
import { COURTS, GG, godsMesh } from '../actors/gargoyle.js';
import { rng } from '../core/util.js';

const ROCK = 80, TAU = Math.PI * 2;
const ramp = (v, v0, y0, v1, y1) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));

/* where things are, for whoever stands someone in here (the jump-ins, the foes' table, a check) */
export const GATE2 = {
  name: 'The Lesser Gate', inside: 'Under the Greenmeadow',   /* drafts, both */
  wake: [0, -1.5, 0],                                  // just inside the door, facing in: where you stand when you come in, and where one who dies in here begins again
  court: { x: 0, z: -44, ap: 19, y: -3, top: 26 },
  lamp: { x: -84, z: -44, ap: 17, y: -1 },
  forge: { x: -30, z: 14, ap: 18, y: -9 },
  bar: { x: -5.3, z: -17.5 },                          // the barred door between the landing and the stair up from the last door's room
  seal: { gargoyle: { x: -21, z: -44 }, guardian: { x: -84, z: -25 }, boss: { x: -30, z: 34 } },
  /* where the jump-ins stand: [x, z, yaw] */
  at: { in: [0, -1.5, 0], guardian: [-60, -44, Math.PI / 2], boss: [-30, -9.5, Math.PI], court: [0, -23.2, 0] },
  ids: { gargoyle: 'gate2:gargoyle', guardian: 'gate2:guardian', boss: 'gate2:ember' },
  flags: { bar: 'gate2_bar', been: 'gate2_been' },
};

// ---- the cells. `pts` go round the cell; `y` is its floor and `top` its ceiling, each a height or a function of x and z
const rect = (id, x0, x1, z0, z1, y, top, o = {}) => ({ id, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, top, ...o });
/* a round room as a shape of `n` flat sides, `ap` from its middle to the middle of a side, a side square to each of the
   four ways (n a multiple of four) so that a passage meets it flat */
const round = (id, cx, cz, ap, n, y, top, o = {}) => { const r = ap / Math.cos(Math.PI / n), pts = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return { id, pts, y, top, round: { x: cx, z: cz, ap }, ...o }; };
const C = GATE2.court, L = GATE2.lamp, F = GATE2.forge;
const stairY = (x, z) => ramp(z, -2, 0, -12, -3), backY = (x) => ramp(x, -24, -9, -5, -3);
const CELLS = [
  rect('lobby', -2, 2, -2, 0, 0, 5.5, { tone: 1.15 }),
  rect('flight', -2, 2, -12, -2, stairY, (x, z) => stairY(x, z) + 5.5, { tone: 1.05, steps: { along: 'z', from: -2, to: -12, n: 15 } }),
  rect('foot', -2, 2, -14, -12, -3, 2.5),
  rect('landing', -5, 5, -22, -14, -3, 2.5),
  rect('toCourt', -1.5, 1.5, -25, -22, -3, 0.6),
  round('court', C.x, C.z, C.ap, 24, C.y, C.top, { sky: true, hex: 0x6f7377, sh: [0.72, 1.2] }),   /* lit from overhead: its walls are brightest at the top */
  rect('toGallery', -23, -19, -45.5, -42.5, -3, 0.6),
  rect('g1', -36, -23, -48, -40, -3, 5),
  rect('pit', -39.4, -36, -48, -42, -7, 5, { tone: 0.7 }),
  rect('step', -39.4, -36, -42, -40, -5, 5, { tone: 0.8 }),
  rect('g2', -50, -39.4, -48, -40, -3, 5),
  rect('g3', -63, -50, -48, -40, -1, 5),
  rect('toLamp', -67, -63, -45.5, -42.5, -1, 2.6),
  round('lamp', L.x, L.z, L.ap, 24, L.y, 8, { dome: 8, hex: 0x7c766a, sh: [1.0, 0.62] }),
  rect('toDrop', -85.5, -82.5, -27, -23, -1, 2.6),
  rect('d1', -89, -79, -23, -19.5, -1, 6, { tone: 0.95 }),
  rect('d2', -89, -79, -19.5, -15.5, -5, 6, { tone: 0.85 }),
  rect('d3', -89, -79, -15.5, -8, -9, 6, { tone: 0.8, hot: true }),
  rect('flue', -79, -36, -14, -10, -9, -4.6, { hot: true }),
  rect('niche', -60, -56, -10, -7, -9, -6.4, { tone: 0.8 }),
  rect('ante', -36, -24, -20, -8, -9, -3.4, { hot: true }),
  rect('back', -24, -5, -19, -16, backY, (x) => backY(x) + 3.6, { steps: { along: 'x', from: -24, to: -5, n: 30 } }),
  rect('toForge', -32, -28, -8, -4, -9, -4.4, { hot: true }),
  round('forge', F.x, F.z, F.ap, 8, F.y, 4, { hex: 0x7a5a44, sh: [1.05, 0.42] }),
  rect('toVault', -31.5, -28.5, 32, 36, -9, -5, {}),
  rect('vault', -37, -23, 36, 46, -9, -3.6, { tone: 1.2 }),
  rect('wayOut', -23, -20, 40, 42.4, (x) => ramp(x, -23, -9, -20, -7.6), (x) => ramp(x, -23, -5.4, -20, -4), { tone: 1.6, steps: { along: 'x', from: -23, to: -20, n: 7 } }),
];
for (const c of CELLS) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mx = 0, mz = 0;
  for (const [x, z] of c.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); mx += x; mz += z; }
  c.box = [x0, x1, z0, z1]; c.mid = [mx / c.pts.length, mz / c.pts.length];
  /* the turn of its corners, so that inside is known whichever way they were written */
  let a = 0; for (let i = 0; i < c.pts.length; i++) { const p = c.pts[i], q = c.pts[(i + 1) % c.pts.length]; a += p[0] * q[1] - q[0] * p[1]; } c.turn = Math.sign(a);
}
const yOf = (c, x, z) => (typeof c.y === 'function' ? c.y(x, z) : c.y), topOf = (c, x, z) => (typeof c.top === 'function' ? c.top(x, z) : c.top);
function cellAt(x, z) {
  for (const c of CELLS) {
    const b = c.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue;
    const P = c.pts; let inside = true;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) * c.turn < -1e-9) { inside = false; break; } }
    if (inside) return c;
  }
  return null;
}
export function gate2Ground(x, z) { const c = cellAt(x, z); return c ? yOf(c, x, z) : ROCK; }
/* the ceiling over a place, as it is drawn: the camera's arm and a body going up stop under it */
export function gate2Roof(x, z) {
  const c = cellAt(x, z); if (!c) return 1e9;
  const t = topOf(c, x, z); if (!c.dome) return t;
  return t + c.dome * Math.max(0, 1 - Math.hypot(x - c.round.x, z - c.round.z) / c.round.ap);
}
/* its zone is there from the first, so that a save made in it is known for one of the game's places before the Deepwood
   is built (game/play.js, `apply`); the rooms themselves are made with the region */
{ const Z = roomZone('gate2'); Z.ground = gate2Ground; Z.roof = gate2Roof; Z.land = true; Z.solid = ROCK; }
TIERS.gate2 = 3;   /* a step over the farmland it lies under (tier 2), as the nave is a step over the vale */
export const gate2Room = (x, z) => { const c = cellAt(x, z); return c ? c.id : null; };

// ---- who is in here, and what is to be found
/* The three that are beaten once and stay beaten (each kind is `unique`: the world's row remembers it, actors/foes.js),
   and between them the kinds a gate has: the dead that walk, and one that throws. The dead here are not `unique`: they
   are back when you are, as the nave's are. The gargoyle's row is made by `gargoyleHere` (below), once its court is */
export const FOES = [
  { id: 'gate2:g1:0', kind: 'dead', zone: 'gate2', x: -29.5, z: -46, yaw: -Math.PI / 2 + 0.4 },
  { id: 'gate2:g1:1', kind: 'dead', zone: 'gate2', x: -33, z: -42, yaw: -Math.PI / 2 - 0.3 },
  { id: 'gate2:g3:0', kind: 'wraith', zone: 'gate2', x: -56, z: -44.6, yaw: -Math.PI / 2 },
  { id: 'gate2:g3:1', kind: 'dead', zone: 'gate2', x: -60, z: -42, yaw: -Math.PI / 2 + 0.3 },
  { id: GATE2.ids.guardian, kind: 'sentinel', zone: 'gate2', x: L.x, z: L.z, y: L.y, yaw: -Math.PI / 2 },   /* in the room's middle: its ground is measured from where it hangs */
  { id: 'gate2:flue:0', kind: 'dead', zone: 'gate2', x: -66, z: -12.6, yaw: Math.PI / 2 + 0.3 },
  { id: 'gate2:flue:1', kind: 'dead', zone: 'gate2', x: -47, z: -11.4, yaw: Math.PI / 2 - 0.3 },
  { id: GATE2.ids.boss, kind: 'ember', zone: 'gate2', x: F.x, z: F.z + 5, y: F.y, yaw: 0 },
];
/* the gargoyle's row. Its `home` is the middle of the court of the gods, where the seventh place stands empty; it
   sleeps on the shoulder of the small gate north of that (its own module seats it), looking at the way in. Its
   court is `courtOfGods` (below), handed to its own module by its id (actors/gargoyle.js, `COURTS`) */
export function gargoyleHere() { return [{ id: GATE2.ids.gargoyle, kind: 'gargoyle', zone: 'gate2', x: C.x, z: C.z, yaw: Math.PI }]; }
/* three chests by the loot rule (game/loot.js): one down in the gallery's pit, off the way (reach 1); a box in a niche of
   the hot passage, behind the guardian (reach 2, and a box holds less); and the vault's, behind the last fight (reach 2).
   A chest's front is its -z: each looks at where a player stands, and what it holds is thrown onto level floor */
export const CHESTS = [
  { id: 'gate2-pit', zone: 'gate2', small: true, x: -37.7, z: -47.3, yaw: Math.PI, reach: 1 },
  { id: 'gate2-niche', zone: 'gate2', small: true, x: -58, z: -7.7, yaw: 0, reach: 2 },
  { id: 'gate2-vault', zone: 'gate2', x: -30, z: 44.6, yaw: 0, reach: 2 },
];

// ---- drawing it
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
const BASALT = 0x5e5b57, WARM = 0x76604c;
function draw(M, out) {
  // a face whose lit side looks toward the point p, whatever order its corners came in (as the hall's)
  const Q = (a, b, c, d, p, ka = 1, kb = 1, kc = 1, kd = 1) => {
    _n.subVectors(_a.fromArray(b), _b.fromArray(a)).cross(_a.fromArray(d).sub(_b));
    if (_n.dot(_a.fromArray(p).sub(_b)) < 0) M.quad(a, d, c, b, ka, kd, kc, kb); else M.quad(a, b, c, d, ka, kb, kc, kd);
  };
  const stone = (c, k = 1) => new THREE.Color(c.hex || (c.hot ? WARM : BASALT)).multiplyScalar(k * (c.tone || 1)).getHex();
  /* a wall's face from (ax, az) to (bx, bz), between two heights at each end, seen from the cell's middle. A tall one is
     laid in courses so that its shade runs from the floor's light up into the dark */
  const face = (c, ax, az, bx, bz, a0, b0, a1, b1, k0 = 0.92, k1 = 0.34) => {
    if (a1 - a0 < 0.01 && b1 - b0 < 0.01) return;
    const p = [c.mid[0], (a0 + a1) / 2, c.mid[1]], n = Math.max(1, Math.ceil(Math.max(a1 - a0, b1 - b0) / 9));
    for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, L = (lo, hi, t) => lo + (hi - lo) * t, ku = L(k0, k1, Math.sqrt(u)), kv = L(k0, k1, Math.sqrt(v));
      Q([ax, L(a0, a1, u), az], [bx, L(b0, b1, u), bz], [bx, L(b0, b1, v), bz], [ax, L(a0, a1, v), az], p, ku, ku, kv, kv); }
  };
  for (const c of CELLS) {
    const P = c.pts, n = P.length, [mx, mz] = c.mid, my = yOf(c, mx, mz), mt = topOf(c, mx, mz);
    // the floor, and the ceiling (a dome's rises to its crown; a court's is the sky)
    M.ink(stone(c, 0.95), SURF.slab, 0.08);
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, my, mz], [p[0], yOf(c, p[0], p[1]), p[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [q[0], yOf(c, q[0], q[1]), q[1]], [mx, my + 5, mz], 0.95, 0.85, 0.85, 0.85); }
    if (c.sky) M.ink(0xffffff, SURF.pane, 0); else M.ink(stone(c, 0.6), SURF.slab, 0.1);
    const apex = mt + (c.dome || 0), kc = c.sky ? 1 : c.dome ? 0.62 : 0.4;
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; Q([mx, apex, mz], [p[0], topOf(c, p[0], p[1]), p[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [q[0], topOf(c, q[0], q[1]), q[1]], [mx, my, mz], kc * (c.dome ? 0.5 : 1), kc, kc, kc); }
    // its sides: wall where nothing adjoins, and where a cell does, the riser up to its floor and the lintel down to its ceiling
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez), ux = ex / el, uz = ez / el, cuts = [];
      for (const o of CELLS) {
        if (o === c) continue; const b = o.box; if (Math.max(p[0], q[0]) < b[0] - 0.01 || Math.min(p[0], q[0]) > b[1] + 0.01 || Math.max(p[1], q[1]) < b[2] - 0.01 || Math.min(p[1], q[1]) > b[3] + 0.01) continue;
        for (let j = 0; j < o.pts.length; j++) {
          const r = o.pts[j], s = o.pts[(j + 1) % o.pts.length];
          const off = (v) => Math.abs((v[0] - p[0]) * uz - (v[1] - p[1]) * ux); if (off(r) > 0.01 || off(s) > 0.01) continue;
          const t0 = (r[0] - p[0]) * ux + (r[1] - p[1]) * uz, t1 = (s[0] - p[0]) * ux + (s[1] - p[1]) * uz, lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(el, Math.max(t0, t1));
          if (hi - lo > 0.01) cuts.push([lo, hi, o]);
        }
      }
      cuts.sort((u, v) => u[0] - v[0]);
      const at = (t) => [p[0] + ux * t, p[1] + uz * t];
      const sh = c.sh || [0.92, 0.4];   /* how lit its walls are at the foot and at the head */
      const wall = (t0, t1) => { if (t1 - t0 < 0.01) return; const a = at(t0), b = at(t1); M.ink(stone(c), SURF.stone, 0.12); face(c, a[0], a[1], b[0], b[1], yOf(c, ...a), yOf(c, ...b), topOf(c, ...a), topOf(c, ...b), sh[0], sh[1]); };
      let t = 0;
      for (const [lo, hi, o] of cuts) {
        wall(t, lo); t = hi; const a = at(lo), b = at(hi);
        const ya = yOf(c, ...a), yb = yOf(c, ...b), oa = yOf(o, ...a), ob = yOf(o, ...b), ta = topOf(c, ...a), tb = topOf(c, ...b), pa = topOf(o, ...a), pb = topOf(o, ...b);
        M.ink(stone(c, 0.9), SURF.stone, 0.12);
        if (oa > ya + 0.01 || ob > yb + 0.01) face(c, a[0], a[1], b[0], b[1], ya, yb, Math.max(ya, oa), Math.max(yb, ob), 0.8, 0.8);
        if (pa < ta - 0.01 || pb < tb - 0.01) face(c, a[0], a[1], b[0], b[1], Math.min(ta, pa), Math.min(tb, pb), ta, tb, 0.5, 0.3);
      }
      wall(t, el);
    }
    // a flight of steps drawn over a slope of the ground
    if (c.steps) {
      const s = c.steps, b = c.box, zdir = s.along === 'z';
      for (let i = 0; i < s.n; i++) {
        const u0 = s.from + (s.to - s.from) * i / s.n, u1 = s.from + (s.to - s.from) * (i + 1) / s.n, um = (u0 + u1) / 2, hu = Math.abs(u1 - u0) / 2;
        const ya = zdir ? yOf(c, 0, u0) : yOf(c, u0, 0), yb = zdir ? yOf(c, 0, u1) : yOf(c, u1, 0), y = Math.max(ya, yb);
        M.ink(stone(c, i % 2 ? 0.9 : 1), SURF.slab, 0.08);
        if (zdir) M.box((b[0] + b[1]) / 2, y - 0.5, um, (b[1] - b[0]) / 2, 0.5, hu, 0, 0.7); else M.box(um, y - 0.5, (b[2] + b[3]) / 2, hu, 0.5, (b[3] - b[2]) / 2, 0, 0.7);
      }
    }
  }
  dress(M, out, Q, stone);
}

/* What stands in the rooms. Everything here that a body can touch is made solid as it is drawn */
function dress(M, out, Q, stone) {
  const Z = Zones.gate2, cell = (id) => CELLS.find((c) => c.id === id);
  const fire = (x, y, z, r = 0.8, o = {}) => out.fires.push({ x, y, z, r, amber: true, zone: 'gate2', ...o });
  /* a brazier on a foot: stone, a bowl, embers; `s` its size */
  const brazier = (x, y, z, s = 1) => {
    M.ink(0x2c2a30, SURF.slab, 0.1).drum(x, y, z, 0.26 * s, 0.18 * s, 0.95 * s, 6, false).drum(x, y + 0.95 * s, z, 0.3 * s, 0.46 * s, 0.3 * s, 8, false);
    M.ink(0xff8a30, SURF.ember, 0).drum(x, y + 1.24 * s, z, 0.4 * s, 0.4 * s, 0.02, 8, true);
    fire(x, y + 1.4 * s, z, 0.8 * s); Z.circle(x, z, 0.46 * s, y - 1, y + 1.3 * s);
  };
  /* a band of the gate's script along a wall, a hand proud of it: from (ax, az) to (bx, bz) at height y, `h` tall, on the side `p` looks from */
  const band = (ax, az, bx, bz, y, h, p, surf = SURF.etched) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, s = Math.sign((p[0] - ax) * nx + (p[1] - az) * nz) || 1, o = 0.03 * s;
    M.ink(surf === SURF.etched ? 0x3c352e : 0xffa040, surf, 0); Q([ax + nx * o, y, az + nz * o], [bx + nx * o, y, bz + nz * o], [bx + nx * o, y + h, bz + nz * o], [ax + nx * o, y + h, az + nz * o], [p[0], y, p[1]]);
  };
  /* loose stone: a fallen block, solid */
  const block = (x, y, z, hx, hy, hz, yaw, k = 1) => { M.ink(new THREE.Color(BASALT).multiplyScalar(k).getHex(), SURF.stone, 0.14).box(x, y + hy, z, hx, hy, hz, yaw, 0.7); Z.box(x, z, hx, hz, yaw, y - 1, y + hy * 2); };

  // ---- the slit, the door and the stair
  {
    /* the door: a slit of day in the south wall, as the nave's is */
    M.ink(0xffffff, SURF.pane, 0); Q([-0.6, 0, -0.03], [0.6, 0, -0.03], [0.6, 4.6, -0.03], [-0.6, 4.6, -0.03], [0, 2, -3]);
    fire(0, 2.4, -0.6, 0.7, { ring: true, color: [0.9, 0.9, 0.84] });
    for (const sx of [-1, 1]) { band(sx * 2, -2.2, sx * 2, -11.8, -0.6, 0.5, [0, -7]); M.at(0, 0, 0); }
    out.spots.push({ id: 'gate2-exit', zone: 'gate2', x: 0, z: -0.9, r: 2.0, label: 'Leave by the door', door: true, act: (s, play) => play.enterZone('deepwood', OUTSIDE.door) });
  }
  // ---- the landing: two braziers, and the barred door in the west wall
  {
    brazier(3.9, -3, -15.2); brazier(3.9, -3, -20.8);
    band(5, -15.8, 5, -20.2, -1.6, 0.6, [0, -18]);
  }
  // ---- the court of the gods: seven places round it, six of them filled, columns against the wall to stand behind, the sky overhead
  {
    const y = C.y, R = C.ap;
    /* a ring in the floor, and the script round the wall at twice a man's height, and again high up */
    M.ink(0x57534e, SURF.slab, 0.06).drum(C.x, y, C.z, 11.2, 11.2, 0.03, 48, true); M.ink(stone(cell('court'), 0.95), SURF.slab, 0.06).drum(C.x, y + 0.005, C.z, 10.6, 10.6, 0.03, 48, true);
    const c = cell('court'), P = c.pts;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; for (const [h, t] of [[y + 4.2, 0.7], [y + 13, 0.9]]) band(p[0], p[1], q[0], q[1], h, t, [C.x, C.z]); }
    /* eight half-columns against the wall, between the ways in: cover from what comes down out of the air */
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU, x = C.x + Math.cos(a) * (R - 1.3), z = C.z + Math.sin(a) * (R - 1.3);
      M.ink(stone(c, 1.1), SURF.stone, 0.1).drum(x, y, z, 1.15, 1.0, 0.7, 10, true).drum(x, y + 0.7, z, 0.9, 0.85, 9.5, 10, true).drum(x, y + 10.2, z, 1.0, 1.25, 0.6, 10, true);
      Z.circle(x, z, 1.05, y - 1, y + 10.8);
    }
    /* daylight down the shaft, as one of the game's lamps */
    fire(C.x, y + 9, C.z, 1.6, { ring: true, color: [0.72, 0.8, 0.95] });
  }
  // ---- the broken gallery
  {
    const g1 = cell('g1'), y = -3;
    brazier(-24.2, y, -47); brazier(-24.2, y, -41);
    /* the broken edges of the floor either side of the gap, and what fell: rubble on the pit's floor */
    for (const [x, s] of [[-36, 1], [-39.4, -1]]) for (let i = 0; i < 7; i++) { const z = -47.6 + i * 0.86 + M.rnd() * 0.2; M.ink(stone(g1, 0.8 + M.rnd() * 0.3), SURF.stone, 0.14).box(x + s * (0.1 + M.rnd() * 0.25), y - 0.22, z, 0.3 + M.rnd() * 0.2, 0.22, 0.36, M.rnd() * 0.5 - 0.25, 0.7); }
    for (let i = 0; i < 9; i++) M.ink(stone(g1, 0.6 + M.rnd() * 0.3), SURF.stone, 0.14).box(-39 + M.rnd() * 2.6, -7 + 0.14, -46.2 + M.rnd() * 3.8, 0.2 + M.rnd() * 0.3, 0.14, 0.2 + M.rnd() * 0.25, M.rnd() * 3, 0.7);
    /* the ledge's face: the stumps of a stair that is gone */
    for (let i = 0; i < 3; i++) block(-49.3 - i * 0.05, y, -47.2 + i * 0.1, 0.5, 0.22 + i * 0.05, 0.7, 0.1 * i, 1.1);
    band(-23, -48, -36, -48, y + 1.5, 0.6, [-30, -44]); band(-39.4, -40, -63, -40, y + 1.5, 0.6, [-50, -44]); band(-39.4, -48, -63, -48, y + 1.5, 0.6, [-50, -44]);
    brazier(-61.8, -1, -47); brazier(-61.8, -1, -41);
    /* two fallen drums on the upper floor, to stand behind when it throws */
    M.ink(stone(g1, 1.15), SURF.stone, 0.1).drum(-53.2, -1, -46.4, 0.8, 0.8, 1.1, 10, true); Z.circle(-53.2, -46.4, 0.8, -2, 0.1);
    M.ink(stone(g1, 1.05), SURF.stone, 0.1).drum(-45, -3, -41.6, 0.8, 0.8, 1.2, 10, true); Z.circle(-45, -41.6, 0.8, -4, -1.8);
  }
  // ---- the lamp room: the guardian's. A ring in the floor at the edge of where it will go, six niches of pale light, the script under the dome
  {
    const c = cell('lamp'), y = L.y, P = c.pts;
    M.ink(0x6a665e, SURF.slab, 0.06).drum(L.x, y, L.z, 15.4, 15.4, 0.03, 56, true); M.ink(stone(c, 0.95), SURF.slab, 0.06).drum(L.x, y + 0.005, L.z, 14.9, 14.9, 0.03, 56, true);
    M.ink(0x6a665e, SURF.slab, 0.06).drum(L.x, y + 0.01, L.z, 2.2, 2.2, 0.03, 24, true); M.ink(0xfff0c8, SURF.gilt, 0).drum(L.x, y + 0.015, L.z, 1.5, 1.5, 0.03, 24, true);
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; band(p[0], p[1], q[0], q[1], 7.1, 0.8, [L.x, L.z]); }
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6 * TAU + Math.PI / 6, x = L.x + Math.cos(a) * (L.ap - 0.25), z = L.z + Math.sin(a) * (L.ap - 0.25), yaw = -a + Math.PI / 2;
      M.ink(0x0e0d0f, 0, 0).box(x, y + 2.4, z, 0.7, 1.5, 0.12, yaw, 1); M.ink(0xfff2d0, SURF.gilt, 0).box(x - Math.cos(a) * 0.1, y + 1.3, z - Math.sin(a) * 0.1, 0.22, 0.34, 0.08, yaw, 1);
      if (i % 2 === 0) fire(x - Math.cos(a) * 0.5, y + 1.6, z - Math.sin(a) * 0.5, 0.7, { ring: true, color: [1.0, 0.93, 0.7] });
    }
  }
  // ---- the drop: nothing but its ledges, and the forge's light coming up from below
  {
    M.ink(0xff8a30, SURF.ember, 0); Q([-88.97, -8.9, -15.3], [-88.97, -8.9, -8.2], [-88.97, -8.55, -8.2], [-88.97, -8.55, -15.3], [-84, -8, -12]);
    fire(-87.6, -8.2, -11.8, 1.1);
    band(-79, -23, -79, -19.6, 0.4, 0.6, [-84, -21]); band(-89, -23, -89, -19.6, 0.4, 0.6, [-84, -21]);
  }
  // ---- the hot passage: a channel of embers down each side of the floor, script on the walls, a box in a niche
  {
    for (const z of [-13.9, -10.1]) { M.ink(0xff8a30, SURF.ember, 0); Q([-78.8, -8.985, z - 0.05], [-36.2, -8.985, z - 0.05], [-36.2, -8.985, z + 0.05], [-78.8, -8.985, z + 0.05], [-57, -5, z]); }
    band(-78.5, -14, -36.5, -14, -7.6, 0.55, [-57, -12]); band(-78.5, -10, -60.3, -10, -7.6, 0.55, [-57, -12]); band(-55.7, -10, -36.5, -10, -7.6, 0.55, [-57, -12]);
    for (const x of [-72, -42]) fire(x, -8.6, -12, 0.9);
  }
  // ---- the last door's room
  {
    brazier(-34.6, -9, -18.6); brazier(-34.6, -9, -9.4); brazier(-25.4, -9, -9.4);
    /* the last door: its jambs and lintel proud of the south wall, lit */
    M.ink(0x2c2a30, SURF.slab, 0.1).box(-32.5, -6.6, -8.12, 0.45, 2.4, 0.14, 0, 0.8).box(-27.5, -6.6, -8.12, 0.45, 2.4, 0.14, 0, 0.8).box(-30, -3.95, -8.12, 2.95, 0.3, 0.14, 0, 0.9);
    band(-32.9, -8.3, -32.1, -8.3, -8.6, 4.0, [-30, -14], SURF.script); band(-27.9, -8.3, -27.1, -8.3, -8.6, 4.0, [-30, -14], SURF.script);
  }
  // ---- the forge: a ring in its floor, a slot of fire down each of its eight walls, four great braziers
  {
    const c = cell('forge'), y = F.y, P = c.pts;
    M.ink(0x3a2c24, SURF.slab, 0.06).drum(F.x, y, F.z, 16.9, 16.9, 0.03, 56, true); M.ink(stone(c, 0.95), SURF.slab, 0.06).drum(F.x, y + 0.005, F.z, 16.3, 16.3, 0.03, 56, true);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
      const axis = Math.abs(ux) > 0.99 || Math.abs(uz) > 0.99;   /* the four square walls have a door or will; the slots stand either side of the middle there, and in it on the slant ones */
      for (const t of axis ? [-4.6, 4.6] : [0]) { const sx = mx + ux * t, sz = mz + uz * t; band(sx - ux * 0.22, sz - uz * 0.22, sx + ux * 0.22, sz + uz * 0.22, y + 0.4, 9.5, [F.x, F.z], SURF.script); }
      band(p[0], p[1], q[0], q[1], y + 10.6, 0.7, [F.x, F.z]);
      /* a great brazier in each slant corner, well outside where the fight goes */
      if (!axis) { const bx = F.x + (mx - F.x) * 0.955, bz = F.z + (mz - F.z) * 0.955; brazier(bx, y, bz, 1.5); }
    }
  }
  // ---- the vault: a low dais for what was kept, script on the end wall, and the stair out with the day at its head
  {
    const y = -9;
    M.ink(0x57534e, SURF.slab, 0.08).box(-30, y + 0.1, 44.6, 2.2, 0.1, 1.1, 0, 0.8); Z.floor(-30, 44.6, 2.2, 1.1, 0, y + 0.2);
    band(-36.5, 46, -23.5, 46, y + 1.3, 2.6, [-30, 41]);
    brazier(-35.6, y, 37.4); brazier(-24.4, y, 37.4);
    M.ink(0xffffff, SURF.pane, 0); Q([-20.03, -7.6, 40.1], [-20.03, -7.6, 42.3], [-20.03, -4.1, 42.3], [-20.03, -4.1, 40.1], [-22, -7, 41.2]);
    fire(-20.8, -6.2, 41.2, 0.7, { ring: true, color: [0.9, 0.9, 0.84] });
    out.spots.push({ id: 'gate2-up', zone: 'gate2', x: -21.2, z: 41.2, r: 1.7, label: 'Climb out to the meadow', door: true, act: (s, play) => play.enterZone('deepwood', OUTSIDE.back) });
  }
}

// ---- what closes and opens: the two slabs that stand while a guard lives, and the barred door
const SHUT = [];
function shutters(group) {
  const Z = Zones.gate2;
  const slab = (name, x, z, hx, hz, y, h, on, glow) => {
    const M = new Mesher(9100 + SHUT.length); M.at(0, 0, 0);
    M.ink(0x3a3836, SURF.slab, 0.08).box(x, y + h / 2, z, hx, h / 2, hz, 0, 0.8);
    if (glow) { const along = hx > hz; M.ink(0xffa040, SURF.script, 0); for (const s of [-1, 1]) { if (along) M.quad([x - hx * 0.7, y + 0.5, z + s * (hz + 0.02)], [x + hx * 0.7, y + 0.5, z + s * (hz + 0.02)], [x + hx * 0.7, y + h - 0.5, z + s * (hz + 0.02)], [x - hx * 0.7, y + h - 0.5, z + s * (hz + 0.02)]); else M.quad([x + s * (hx + 0.02), y + 0.5, z - hz * 0.7], [x + s * (hx + 0.02), y + 0.5, z + hz * 0.7], [x + s * (hx + 0.02), y + h - 0.5, z + hz * 0.7], [x + s * (hx + 0.02), y + h - 0.5, z - hz * 0.7]); } }
    else { M.ink(0x2a2018, SURF.wood, 0.1).box(x - hx - 0.08, y + 1.3, z, 0.08, 0.11, hz * 0.96, 0, 0.9); }   /* the bar, on the side it is lifted from */
    const mesh = M.mesh('gate2:' + name); mesh.castShadow = false; mesh.material = mesh.material.clone ? mesh.material : mesh.material; group.add(mesh);
    SHUT.push({ name, mesh, box: Z.box(x, z, hx, hz, 0, y - 1, y + h), on, x, y, z });
  };
  slab('seal-gargoyle', GATE2.seal.gargoyle.x, GATE2.seal.gargoyle.z, 0.35, 1.5, -3, 3.6, () => !down(GATE2.ids.gargoyle), false);
  slab('seal-guardian', GATE2.seal.guardian.x, GATE2.seal.guardian.z, 1.5, 0.35, -1, 3.6, () => !down(GATE2.ids.guardian), true);
  slab('seal-boss', GATE2.seal.boss.x, GATE2.seal.boss.z, 1.5, 0.35, -9, 4, () => !down(GATE2.ids.boss), true);
  slab('bar', GATE2.bar.x, GATE2.bar.z, 0.3, 1.5, -3, 3.4, () => !flag(GATE2.flags.bar), false);
}
/* beaten: the world's row says so, or it has this moment fallen (the row is written after its death is told) */
const down = (id) => !!S.w.dead[id] || G.foes.some((f) => f.id === id && f.dead);
/* each stands or is gone as the world's row says; one that goes while you are in here is heard to go */
export function syncGate2(heard) {
  for (const s of SHUT) { const on = s.on(); if (heard && !on && s.mesh.visible && G.zone === 'gate2') { say('door', _a.set(s.x, s.y, s.z)); G.fx?.dust(_a.set(s.x, s.y + 0.2, s.z), 16); } s.mesh.visible = on; s.box.dead = !on; }
}

// ---- the court of the gods, as a gargoyle's court (actors/gargoyle.js builds one of its own for its jump-in, on a
// hilltop in the vale, and that one is left where it is: this is its like, made of this place's stone, with that
// one's six gods). Seven places: six gods on plinths in a ring, and in the middle the place that was made for a
// statue and has none. North of it a small gate that leads nowhere, and on its shoulder the watcher, which is not a
// statue. Two broken pillars it goes up onto to mend, each with a fallen drum beside it to stand on. Everything here
// is solid, and all of it is cover from what comes down out of the air
const GODS = { ring: 12.5, n: 6, plinth: 1.2, wake: 15, keep: 17.4, perches: [[-8.5, -6.5], [8.5, -6.5]], arch: { z: -6.2, spring: 2.76, ri: 1.5, hz: 0.55, top: 4.98 } /* the last as actors/gargoyle.js's `ARCH`, which its `SEAT` is measured from */ };
function courtOfGods(group) {
  const Z = Zones.gate2, y = C.y, M = new Mesher(34371), R = rng('gate2:gods'), col = (k = 1) => new THREE.Color(0x6f7377).multiplyScalar(k * R.range(0.9, 1.08)).getHex();
  /* the seventh place, empty: two steps and a block, a metre and a half in all. It is the gargoyle's `home`, the middle of its fight */
  M.ink(col(0.9), SURF.slab, 0.08).drum(C.x, y, C.z, 2.3, 2.3, 0.25, 12, true).drum(C.x, y + 0.25, C.z, 1.7, 1.7, 0.25, 12, true);
  M.ink(col(1.0), SURF.carved, 0.08).drum(C.x, y + 0.5, C.z, 1.15, 1.1, 1.0, 8, true);
  Z.circle(C.x, C.z, 1.15, y - 1, y + 1.5); Z.floor(C.x, C.z, 1.7, 1.7, 0, y + 0.5);
  /* the six gods, each on a plinth and looking at the middle: the carvings are actors/gargoyle.js's own (`godsMesh`;
     Session 3424's Sea, Sky, Beasts, Weaver, Stone and Hearth), so that the gods here are the gods there */
  const six = [];
  for (let i = 0; i < GODS.n; i++) {
    const a = (45 + i * 60) / 360 * TAU, x = C.x + Math.cos(a) * GODS.ring, z = C.z + Math.sin(a) * GODS.ring, yaw = Math.atan2(-(C.x - x), -(C.z - z)), h = GODS.plinth;
    M.at(x, y, z, yaw);
    M.ink(col(0.88), SURF.slab, 0.08).box(0, 0.15, 0, 0.92, 0.15, 0.92).ink(col(0.95), SURF.stone, 0.08).box(0, 0.3 + (h - 0.3) / 2, 0, 0.72, (h - 0.3) / 2, 0.72);
    six.push([x, y + h, z, yaw, i, h, 0.74]);
    Z.box(x, z, 0.82, 0.82, yaw, y - 1, y + h + (i === 4 ? 2.6 : 2.1));
  }
  /* the small gate north of the middle place, a doorway that leads nowhere: two piers and a round arch under a flat
     top. The gargoyle sleeps on its west shoulder (its own module's `SEAT`: 1.95 m west and 6.2 m north of its `home`,
     4.98 m up), looking at the way in */
  {
    M.at(0, 0, 0);
    const A = GODS.arch, az = C.z + A.z, N = 12, T = y + A.top, S = y + A.spring;
    for (const sx of [-1, 1]) {
      M.ink(col(0.9), SURF.slab, 0.08).box(C.x + sx * 1.95, y + 0.14, az, 0.6, 0.14, A.hz + 0.12);
      M.ink(col(1.0), SURF.stone, 0.08).box(C.x + sx * 1.95, y + 0.28 + (A.top - 0.28) / 2, az, 0.45, (A.top - 0.28) / 2, A.hz);
      Z.box(C.x + sx * 1.95, az, 0.5, A.hz + 0.05, 0, y - 1, T);
    }
    const P = (th, up, sz) => [C.x + A.ri * Math.cos(th), up ? T : S + A.ri * Math.sin(th), az + sz * A.hz];
    M.ink(col(1.04), SURF.stone, 0.08);
    for (let i = 0; i < N; i++) {
      const t0 = Math.PI * i / N, t1 = Math.PI * (i + 1) / N;
      M.quad(P(t0, 1, 1), P(t1, 1, 1), P(t1, 0, 1), P(t0, 0, 1)); M.quad(P(t1, 1, -1), P(t0, 1, -1), P(t0, 0, -1), P(t1, 0, -1));   /* the two faces over the opening */
      M.ink(col(0.8), SURF.stone, 0.08).quad(P(t1, 0, -1), P(t0, 0, -1), P(t0, 0, 1), P(t1, 0, 1), 0.7, 0.7, 0.7, 0.7); M.ink(col(1.04), SURF.stone, 0.08);   /* and the underside of the arch */
    }
    M.ink(col(1.1), SURF.slab, 0.08).quad([C.x - A.ri, T, az + A.hz], [C.x + A.ri, T, az + A.hz], [C.x + A.ri, T, az - A.hz], [C.x - A.ri, T, az - A.hz]);
    M.ink(0x2e2924, SURF.etched, 0).quad([C.x - 1.2, T - 0.5, az + A.hz + 0.01], [C.x + 1.2, T - 0.5, az + A.hz + 0.01], [C.x + 1.2, T - 0.14, az + A.hz + 0.01], [C.x - 1.2, T - 0.14, az + A.hz + 0.01]);
    Z.box(C.x, az, A.ri, A.hz + 0.05, 0, S + 1.1, T);   /* the stone over the opening: one walks under it */
  }
  M.at(0, 0, 0);
  const mesh = M.mesh('gate2:gods'); mesh.castShadow = false; group.add(mesh);
  const gods = godsMesh(six); gods.name = 'gate2:six'; gods.castShadow = false; group.add(gods);
  /* the two it mends on: each whole or fallen, a mesh of its own and a solid of its own, as its module's are */
  const H = GG.perch.top, pillars = GODS.perches.map(([lx, lz], i) => {
    const W = new Mesher(34372 + i), Fm = new Mesher(34375 + i), x = C.x + lx, z = C.z + lz, P = { x, z, top: y + H, dead: false, cracks: 0 };
    W.ink(col(0.9), SURF.slab, 0.1).box(x, y + 0.14, z, 0.82, 0.14, 0.82); let t = y + 0.28;
    while (t < y + H - 0.01) { const d = Math.min(0.8, y + H - t); W.ink(col(1.05), SURF.stone, 0.12).drum(x + R.range(-0.03, 0.03), t, z + R.range(-0.03, 0.03), 0.6, 0.58, d, 12, true); t += d; }
    Fm.ink(col(0.9), SURF.slab, 0.1).box(x, y + 0.14, z, 0.82, 0.14, 0.82); Fm.ink(col(1.05), SURF.stone, 0.12).drum(x, y + 0.28, z, 0.6, 0.55, 0.5, 12, true);
    for (let n = 0; n < 3; n++) { const a = R.range(0, TAU), r = 1.3 + n * 0.5; Fm.ink(col(1), SURF.stone, 0.12).log(x + Math.cos(a) * r, y + 0.42, z + Math.sin(a) * r, 0.42, 0.38, 10, R.range(0, 3)); }
    P.whole = W.mesh('gate2:perch'); P.fallen = Fm.mesh('gate2:perch-fallen'); P.whole.castShadow = P.fallen.castShadow = false; P.fallen.visible = false; group.add(P.whole); group.add(P.fallen);
    P.col = Z.circle(x, z, 0.68, y, y + H);
    /* the drum that fell from it, on end on the side the court's middle is: a step up, from which a blade reaches the top */
    const bx = x - Math.sign(lx) * 1.75, bz = z + 0.5, D = new Mesher(34378 + i); D.ink(col(1), SURF.stone, 0.12).drum(bx, y, bz, 0.66, 0.64, 1.1, 12, true); const dm = D.mesh('gate2:perch-drum'); dm.castShadow = false; group.add(dm);
    Z.floor(bx, bz, 0.62, 0.62, 0, y + 1.1); Z.box(bx, bz, 0.62, 0.62, 0, y, y + 1.08);
    return P;
  });
  COURTS[GATE2.ids.gargoyle] = { top: y, pillars, wake: GODS.wake, show(on) { if (on) this.mend(); }, mend() { for (const P of pillars) { P.dead = false; P.cracks = 0; P.whole.visible = true; P.fallen.visible = false; P.col.dead = false; } } };
}
/* a flyer keeps its own height and asks the ground only that it is not under it: over this place's rock that answer is
   the rock's top. So the one that flies here is kept over the court's floor, a body's width inside its columns */
function keepInCourt() {
  const f = G.foes.find((e) => e.id === GATE2.ids.gargoyle); if (!f || f.kept) return; f.kept = true;
  const phys = f.physics; f.physics = (dt) => { phys(dt); const dx = f.pos.x - C.x, dz = f.pos.z - C.z, l = Math.hypot(dx, dz); if (l > GODS.keep) { f.pos.x = C.x + dx / l * GODS.keep; f.pos.z = C.z + dz / l * GODS.keep; } if (f.pos.y > C.y + C.top - 3) f.pos.y = C.y + C.top - 3; };
}

/* where its doors come out, in the Deepwood: set by the outside when it is built (world/gate2ruin.js) */
export const OUTSIDE = { door: { x: 0, z: 0, yaw: Math.PI, name: 'The Greenmeadow' }, back: { x: 0, z: 0, yaw: 0, name: 'The Greenmeadow' } };

/* Built with the Deepwood (world/gate2ruin.js calls this from the region's `build`): the rooms into a group of their
   own, hidden until you are in them (game/play.js, `showZone`, by `G.rooms`), and what the game must know of them */
export function buildGate2(scene) {
  const Z = Zones.gate2;
  const M = new Mesher(3437), out = { fires: [], spots: [], chests: CHESTS };
  M.at(0, 0, 0); draw(M, out);
  const mesh = M.mesh('gate2'); mesh.castShadow = false;
  const g = new THREE.Group(); g.name = 'gate2'; g.add(mesh); g.visible = false; scene.add(g);
  shutters(g); courtOfGods(g);
  /* the barred door, from its two sides: lifted from the west, and from the landing only tried */
  out.spots.push({ id: 'gate2-bar', zone: 'gate2', x: GATE2.bar.x - 1.3, z: GATE2.bar.z, r: 1.6, label: 'Lift the bar', when: () => !flag(GATE2.flags.bar), act: () => { setFlag(GATE2.flags.bar); syncGate2(true); G.emit('save'); } });
  out.spots.push({ id: 'gate2-barred', zone: 'gate2', x: GATE2.bar.x + 1.3, z: GATE2.bar.z, r: 1.6, label: 'Try the door', when: () => !flag(GATE2.flags.bar), act: () => { G.emit('note', 'Barred, from the other side.'); say('deny'); } });
  /* the fire elemental's floor (actors/ember.js, `YARD`): its middle, and half its width */
  YARD[GATE2.ids.boss] = { x: F.x, z: F.z, half: F.ap };
  /* it is all under rock, for the ear (world/under.js): a burial chamber's sound, the size of its largest room */
  under({ id: 'gate2', zone: 'gate2', kind: 'chamber', size: 38, box: [-110, 30, -70, 50], at: () => ({ k: 1 }) });
  for (const f of out.fires) G.fx.fires.push(f);
  out.group = g;
  /* the light of a place lit by its own fires: dim, warm low down and cold overhead */
  out.light = { amb: [0.42, 0.39, 0.44], ambI: 1.35, gnd: [0.17, 0.11, 0.07], fog: [0.02, 0.013, 0.01], fogD: 0.0062, fogY: 0, key: [1.0, 0.6, 0.3], keyI: 0.85, dir: new THREE.Vector3(0.2, 0.92, 0.3).normalize(), rim: [0.2, 0.16, 0.2] };
  (G.rooms || (G.rooms = {})).gate2 = { group: g, light: out.light, wake: GATE2.wake, name: GATE2.name };
  G.on('foes', () => { syncGate2(false); keepInCourt(); }); G.on('death', () => syncGate2(true));
  syncGate2(false);
  return out;
}
