/* global THREE */
// Hearthwick, the Deepwood road's town (backlog 4.3; Session 3480). The map's place 2 (docs/regions/deepwood-road.md):
// "a waypoint on the road with the best inn on it, Oda's ... a stable, and a smith, a trader, farms round it and a mill
// on the brook". Built tonight as a place to walk through: its people's talk and its decision are the story's, not this
// file's. It is meant to be unlike Ashenmoor at a glance: where the vale's village is cream lime and thatch, this is a
// road town of honey stone below and close-studded timber over ochre plaster above, the upper floors jettied out,
// steep roofs of red clay tile, and tall stone stacks standing outside the gable ends.
//
// What stands (every place a first guess, in the region's own measure, north -z):
//   the inn        Oda's, the largest house: two floors and a loft with dormers. Its common room and the snug beside
//                  it are walked into (open, as the vale's rooms are); the floors over them are shut.
//   the stable     across the yard: nine stalls in a row, each 3.1 m by 3.6 m, open to an aisle, a hay loft over them.
//                  Empty tonight (`STALLS` says where a horse stands).
//   the mill       down on the brook south of the ford, its wheel turning (`MILL.turning` stops it).
//   the smithy, the trader's house with its shuttered counter, seven cottages with gardens, a paddock by the brook,
//   a graveyard on the rise west of the brook, a market cross where the road widens, a clapper bridge by the ford,
//   four hedged fields and three copses.
// It is built on the land as it lies: every house stands on a stone footing brought level over its own ground.
// The Deepwood's definition is told of all of it by one call (`hearthwick`, at the foot of world/deepwood.js).
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { rng, smooth, gauss } from '../core/util.js';
import { lodge } from './lodgings.js';   /* the snug, let by the week (Session 3603), on a line of its own */
import { U, HEAD, FOG } from '../render/shared.js';
import { pad, way, shape, bound, boundMade, plan, raise, underfoot, gap, face, keepStreet, block } from './hearthwick-ground.js';   /* the town's footing (Session 3509) */

export const WICK = { x: 300, z: 380, name: 'Hearthwick' };
mapMark('deepwood', WICK.name, 340, 385, 'town', { side: 's', at: 'in Hearthwick', near: 110 });   /* on the Deepwood's map, at the street by the inn; WICK is the ford (world/mapmarks.js; Session 3492) */
/* the mill's wheel turns while this is set (the story stops it in one ending); `speed` in turns of a radian a second */
export const MILL = { turning: true, speed: 0.55, x: 297, z: 424 };
/* filled as the town is built: where each stall's horse stands (its middle, facing the manger), where the inn's beds
   are and where one stands beside each, and where the inn's and the stable's doors are */
export const STALLS = [], BEDS = [];
export const AT = { road: [391, 390.4, Math.PI / 2], yard: [356, 375, 0], mill: [311, 437, 0.95], scarp: [196, 150, -2.75], bank: [319, 385.6, Math.PI / 2], smith: [364.6, 392.6, Math.PI] };

const C = { stone: 0xa89c80, stoneD: 0x80786a, stoneW: 0x968a70, timber: 0x34261a, plaster: [0xd8b784, 0xcda673, 0xe0c79c, 0xc9996e, 0xd4ae7c], tile: [0x84472f, 0x763d2a, 0x8f5236, 0x7c432e], tileEnd: 0x4e261c,
  wood: 0x6a4a2e, woodD: 0x49321f, board: 0x5a4028, door: [0x5a2a20, 0x2f4638, 0x2c3d52, 0x4b3420], iron: 0x2c2c30, hay: 0xa98c44, straw: 0x8c7644, hedge: 0x2f4a1c, hedgeT: 0x3d5c24, linen: 0xd8d0bc, gilt: 0xb38d30, pot: 0x9a5234 };
const frame = (h) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return (lx, lz) => [h.x + lx * c + lz * s, h.z - lx * s + lz * c]; };
/* the faces of a wall, upright: across x at z (s, the way it faces, -1 or 1), or across z at x */
const zF = (M, x0, x1, y0, y1, z, s, f = 0.82) => (s < 0 ? M.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], f, f, 1, 1) : M.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], f, f, 1, 1));
const xF = (M, z0, z1, y0, y1, x, s, f = 0.82) => (s < 0 ? M.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], f, f, 1, 1) : M.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], f, f, 1, 1));
/* a window: a pane that is lit after dark, leaded, in a timber frame; `side` on a wall that runs along z */
function win(M, x, y, z, side, hw = 0.38, hh = 0.46) {
  M.ink(0x2a2218, SURF.window, 0);
  if (side) M.box(x, y, z, 0.035, hh, hw, 0, 1); else M.box(x, y, z, hw, hh, 0.035, 0, 1);
  M.ink(C.timber, SURF.wood);
  const a = hw + 0.06, b = hh + 0.05;
  if (side) M.box(x, y + b, z, 0.06, 0.05, a).box(x, y - b, z, 0.08, 0.05, a + 0.03).box(x, y, z - a + 0.02, 0.06, b, 0.045).box(x, y, z + a - 0.02, 0.06, b, 0.045).box(x, y, z, 0.045, hh, 0.022).box(x, y, z, 0.045, 0.022, hw);
  else M.box(x, y + b, z, a, 0.05, 0.06).box(x, y - b, z, a + 0.03, 0.05, 0.08).box(x - a + 0.02, y, z, 0.045, b, 0.06).box(x + a - 0.02, y, z, 0.045, b, 0.06).box(x, y, z, 0.022, hh, 0.045).box(x, y, z, hw, 0.022, 0.045);
}
/* close studs on a wall's face between two rails */
function studsZ(M, x0, x1, y0, y1, z, every = 0.82) { const n = Math.max(1, Math.round((x1 - x0) / every)); for (let i = 0; i <= n; i++) M.box(x0 + (x1 - x0) * i / n, (y0 + y1) / 2, z, 0.06, (y1 - y0) / 2, 0.04); }
function studsX(M, z0, z1, y0, y1, x, every = 0.82) { const n = Math.max(1, Math.round((z1 - z0) / every)); for (let i = 0; i <= n; i++) M.box(x, (y0 + y1) / 2, z0 + (z1 - z0) * i / n, 0.04, (y1 - y0) / 2, 0.06); }

/* a lean-to's roof, an awning, a hood: four corners in a ring, and a thickness. Tile on top, boards beneath, a fascia
   on every edge: there is no side it is not drawn from (Session 3509: "paper thin and 2 dimensional") */
function pent(M, a, b, c, d, ink, thick = 0.16) {
  const lo = (q) => [q[0], q[1] - thick, q[2]], cx = (a[0] + b[0] + c[0] + d[0]) / 4, cz = (a[2] + b[2] + c[2] + d[2]) / 4;
  M.ink(ink, SURF.thatch, 0.14); face(M, a, b, c, d, [0, 1, 0]);
  M.ink(0x4a3320, SURF.wood, 0.1); face(M, lo(a), lo(b), lo(c), lo(d), [0, -1, 0], 0.62, 0.62);
  M.ink(C.tileEnd, SURF.wood, 0.08); const R = [a, b, c, d];
  for (let i = 0; i < 4; i++) { const p = R[i], q = R[(i + 1) % 4]; face(M, lo(p), lo(q), q, p, [(p[0] + q[0]) / 2 - cx, 0, (p[2] + q[2]) / 2 - cz], 0.75, 0.85); }
}

/* a roof of clay tile over a rectangle, its ridge along x: each slope laid in courses, every course a little proud of
   the one above and every few tiles their own shade, so that it reads as tile and not as a red plane; the verges, the
   eaves' edge and the underside as the kit's own roof has them (`hole`, as there, leaves the underside open) */
function tiles(M, y0, hx, hz, rise, ink, hole) {
  const bands = Math.max(4, Math.round(Math.hypot(hz, rise) / 0.5)), cols = Math.max(1, Math.round(hx * 2 / 1.3)), drop = 0.16;
  M.ink(ink, SURF.thatch, 0.2);
  for (const s of [-1, 1]) for (let b = 0; b < bands; b++) {
    const t0 = b / bands, t1 = (b + 1) / bands, za = s * hz * (1 - t0), zb = s * hz * (1 - t1), ya = y0 + rise * t0 + 0.05, yb = y0 + rise * t1 + 0.004;
    /* the butt of the course, facing down the slope */
    if (s < 0) M.quad([hx, ya - 0.06, za], [-hx, ya - 0.06, za], [-hx, ya, za], [hx, ya, za], 0.6, 0.6, 0.6, 0.6); else M.quad([-hx, ya - 0.06, za], [hx, ya - 0.06, za], [hx, ya, za], [-hx, ya, za], 0.6, 0.6, 0.6, 0.6);
    for (let c = 0; c < cols; c++) {
      const xa = -hx + 2 * hx * c / cols, xb = -hx + 2 * hx * (c + 1) / cols;
      if (s < 0) M.quad([xb, ya, za], [xa, ya, za], [xa, yb, zb], [xb, yb, zb]); else M.quad([xa, ya, za], [xb, ya, za], [xb, yb, zb], [xa, yb, zb]);
    }
  }
  const a = [-hx, y0, -hz], b = [hx, y0, -hz], d = [-hx, y0, hz], e = [hx, y0, hz], r0 = [-hx, y0 + rise, 0], r1 = [hx, y0 + rise, 0], lo = (q) => [q[0], q[1] - drop, q[2]];
  /* each slope from beneath, in boards: looked up at from under the eaves or from a loft it is a roof, not the sky */
  M.ink(0x4a3320, SURF.wood, 0.1); for (const s of [-1, 1]) face(M, [-hx, y0 - 0.03, s * hz], [hx, y0 - 0.03, s * hz], [hx, y0 + rise - 0.03, 0], [-hx, y0 + rise - 0.03, 0], [0, -1, -s * 0.2], 0.6, 0.5);
  /* and the gables' tile from within */
  M.ink(C.tileEnd, SURF.wood, 0.1).tri([-hx, y0, -hz], [-hx, y0 + rise, 0], [-hx, y0, hz], 0.6, 0.6, 0.6).tri([hx, y0, hz], [hx, y0 + rise, 0], [hx, y0, -hz], 0.6, 0.6, 0.6);
  M.ink(C.tileEnd, SURF.thatch, 0.1).tri(a, d, r0, 0.8, 0.8, 1).tri(e, b, r1, 0.8, 0.8, 1);
  M.quad(lo(b), lo(a), a, b, 0.7, 0.7, 0.7, 0.7).quad(lo(d), lo(e), e, d, 0.7, 0.7, 0.7, 0.7);
  M.ink(0x4a3320, SURF.wood, 0.1); const U4 = (x0, x1, z0, z1) => M.quad([x0, y0 - drop, z0], [x1, y0 - drop, z0], [x1, y0 - drop, z1], [x0, y0 - drop, z1], 0.6, 0.6, 0.6, 0.6);
  if (!hole) U4(-hx, hx, -hz, hz); else { const [ix, iz] = hole; U4(-hx, hx, -hz, -iz); U4(-hx, hx, iz, hz); U4(-hx, -ix, -iz, iz); U4(ix, hx, -iz, iz); }
}

/* what is under a roof is solid too: the space inside its slopes, in four steps that keep within the tile, so that one
   who comes at a roof from the air is stopped by it and one who stands on it stands as before */
function roofSolid(zone, h, y0, RW, RD, RR) { for (let i = 0; i < 4; i++) { const hz = RD * (1 - (i + 1) / 4) + (i === 3 ? RD * 0.08 : 0); if (hz > 0.1) zone.box(h.x, h.z, RW - 0.15, hz, h.yaw, y0 + RR * i / 4 - (i ? 0 : 0.2), y0 + RR * (i + 1) / 4 - 0.12); } }

/* ---- small things, each stood on the ground where it is (or on `y`, when it is given) */
const gY = (x, z, y) => (y === undefined ? heightAt(x, z) : y);
function barrel(M, zone, x, z, s = 1, y) { y = gY(x, z, y); M.at(x, y, z).ink(C.wood, SURF.wood).drum(0, 0, 0, 0.34 * s, 0.4 * s, 0.45 * s, 9, false).drum(0, 0.45 * s, 0, 0.4 * s, 0.33 * s, 0.45 * s, 9, true); M.ink(C.iron).drum(0, 0.2 * s, 0, 0.385 * s, 0.39 * s, 0.05 * s, 9, false).drum(0, 0.66 * s, 0, 0.385 * s, 0.375 * s, 0.05 * s, 9, false); zone.circle(x, z, 0.4 * s, y - 1, y + 0.9 * s); }
function crate(M, zone, x, z, s = 0.42, yaw = 0, y) { y = gY(x, z, y); M.at(x, y, z, yaw).ink(C.wood, SURF.wood).box(0, s, 0, s, s, s); M.ink(C.woodD, SURF.wood).box(0, s * 2, 0, s * 1.04, 0.03, s * 1.04).box(0, s, s + 0.01, s * 1.02, 0.05, 0.02); zone.box(x, z, s, s, yaw, y - 1, y + s * 2); }
function bench(M, zone, x, z, yaw, y, len = 0.9) { y = gY(x, z, y); M.at(x, y, z, yaw).ink(C.wood, SURF.wood).box(0, 0.44, 0, len, 0.035, 0.2).box(-len + 0.15, 0.2, 0, 0.05, 0.22, 0.17).box(len - 0.15, 0.2, 0, 0.05, 0.22, 0.17); zone.box(x, z, len, 0.2, yaw, y - 1, y + 0.48); }
function bale(M, zone, x, z, yaw, y, solid = true) { y = gY(x, z, y); M.at(x, y, z, yaw).ink(C.hay, SURF.thatch, 0.14).box(0, 0.3, 0, 0.55, 0.3, 0.32); M.ink(0x6a5a34).box(-0.25, 0.3, 0, 0.015, 0.31, 0.33).box(0.25, 0.3, 0, 0.015, 0.31, 0.33); if (solid) zone.box(x, z, 0.55, 0.32, yaw, y - 1, y + 0.6); }
function lantern(M, out, x, y, z, big) { M.ink(C.iron).box(x, y + 0.17, z, 0.09, 0.02, 0.09).box(x, y - 0.13, z, 0.08, 0.02, 0.08); M.ink(0xffb060, SURF.ember, 0).box(x, y + 0.02, z, 0.065, 0.13, 0.065, 0, 1); const q = new THREE.Vector3(x, y, z).applyMatrix4(M.m); out.lamps.push({ x: q.x, y: q.y, z: q.z, big }); }
function lampPost(M, zone, out, x, z, yaw = 0) { const y = heightAt(x, z); M.at(x, y, z, yaw).ink(C.woodD, SURF.wood).box(0, 1.5, 0, 0.07, 1.5, 0.07).box(0.28, 2.86, 0, 0.34, 0.045, 0.045); M.ink(C.iron).box(0.55, 2.7, 0, 0.012, 0.14, 0.012); lantern(M, out, 0.55, 2.4, 0); zone.circle(x, z, 0.12, y - 1, y + 3); }
function cart(M, zone, x, z, yaw, load) {
  const y = heightAt(x, z); M.at(x, y, z, yaw).ink(C.wood, SURF.wood).box(0, 0.78, 0, 1.35, 0.06, 0.64).box(0, 1.02, 0.62, 1.35, 0.2, 0.03).box(0, 1.02, -0.62, 1.35, 0.2, 0.03).box(-1.33, 1.02, 0, 0.03, 0.2, 0.62).box(2.0, 0.62, 0.32, 0.8, 0.035, 0.035).box(2.0, 0.62, -0.32, 0.8, 0.035, 0.035);
  M.ink(C.woodD, SURF.wood).log(0, 0.52, 0.74, 0.52, 0.045, 12, Math.PI / 2).log(0, 0.52, -0.74, 0.52, 0.045, 12, Math.PI / 2).log(0, 0.52, 0, 0.05, 0.74, 6, Math.PI / 2);
  if (load === 'hay') M.ink(C.hay, SURF.thatch, 0.14).box(0, 1.12, 0, 1.2, 0.32, 0.55).box(-0.1, 1.5, 0, 0.9, 0.14, 0.42);
  if (load === 'sacks') for (let i = 0; i < 4; i++) M.ink(0xc2b48e, SURF.cloth, 0.1).box(-0.8 + i * 0.52, 1.0, (i & 1) * 0.2 - 0.1, 0.24, 0.17, 0.34, i * 0.4);
  zone.box(x, z, 1.4, 0.8, yaw, y - 1, y + 1.25);
}
/* a rail between two points, each with its own height: a ribbon seen from both sides */
function rail(M, a, b, ya, yb, t = 0.1) { M.quad([a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + t, b[1]], [a[0], ya + t, a[1]]); M.quad([b[0], yb, b[1]], [a[0], ya, a[1]], [a[0], ya + t, a[1]], [b[0], yb + t, b[1]]); }
/* a fence of posts and rails over the ground as it lies; `gap` [from, to] in metres along it is left open */
function fence(M, zone, ax, az, bx, bz, o = {}) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (o.every || 1.9))), hgt = o.h || 1.15, rails = o.rails || [0.45, 0.95];
  M.at(0, 0, 0); let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = heightAt(x, z), open = o.gap && t * len > o.gap[0] && t * len < o.gap[1];
    M.ink(C.woodD, SURF.wood, 0.1).box(x, y + hgt / 2 - 0.1, z, 0.055, hgt / 2 + 0.1, 0.055);
    if (prev && !(open || prev.open)) { M.ink(C.wood, SURF.wood, 0.12); for (const r of rails) rail(M, [prev.x, prev.z], [x, z], prev.y + r, y + r); zone.wall(prev.x, prev.z, x, z, 0.16, Math.min(prev.y, y) - 1, Math.max(prev.y, y) + hgt); }
    prev = { x, z, y, open };
  }
}
/* a low wall of field stone over the ground as it lies */
function stoneWall(M, zone, ax, az, bx, bz, hgt = 0.95, gap) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.4)), yaw = Math.atan2(-(bz - az), bx - ax);
  M.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2; if (gap && tm * len > gap[0] && tm * len < gap[1]) continue;
    const x = ax + (bx - ax) * tm, z = az + (bz - az) * tm, y0 = Math.min(heightAt(ax + (bx - ax) * t0, az + (bz - az) * t0), heightAt(ax + (bx - ax) * t1, az + (bz - az) * t1)), y1 = heightAt(x, z) + hgt, hl = len / n / 2 + 0.03;
    M.ink(C.stoneW, SURF.stone, 0.12).box(x, (y0 - 0.4 + y1) / 2, z, hl, (y1 - y0 + 0.4) / 2, 0.24, yaw, 0.82); M.ink(C.stoneD, SURF.stone, 0.12).box(x, y1 + 0.05, z, hl, 0.06, 0.29, yaw, 1);
    zone.box(x, z, hl, 0.27, yaw, y0 - 1, y1 + 0.1); zone.floor(x, z, hl, 0.27, yaw, y1 + 0.11, true);
  }
}
/* a hedge: thick, shoulder high, laid over the ground as it lies */
function hedge(M, zone, ax, az, bx, bz, gap) {
  const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3.6)), yaw = Math.atan2(-(bz - az), bx - ax), R = rng('hedge:' + Math.round(ax) + ':' + Math.round(az) + ':' + Math.round(bx));
  M.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2; if (gap && tm * len > gap[0] && tm * len < gap[1]) continue;
    const x = ax + (bx - ax) * tm, z = az + (bz - az) * tm, y = Math.min(heightAt(ax + (bx - ax) * t0, az + (bz - az) * t0), heightAt(ax + (bx - ax) * t1, az + (bz - az) * t1), heightAt(x, z)), hl = len / n / 2 + 0.25, hh = 0.75 + R() * 0.2, hw = 0.6 + R() * 0.15;
    M.ink(C.hedge, SURF.plain, 0.22).box(x, y + hh - 0.2, z, hl, hh + 0.2, hw, yaw + (R() - 0.5) * 0.06, 0.7); M.ink(C.hedgeT, SURF.plain, 0.25).box(x + (R() - 0.5) * 0.3, y + hh * 2 + 0.05, z + (R() - 0.5) * 0.3, hl * 0.8, 0.22, hw * 0.68, yaw, 0.9);
    zone.box(x, z, hl - 0.2, hw, yaw, y - 1, y + hh * 2 + 0.25);
  }
}

/* ---- a house: a stone footing brought level, a lower storey of stone (or of timber and plaster), an upper one of
   close studs jettied out over it (`up`), a steep tiled roof with its ridge along the house's own x, and a stone stack
   standing outside one gable. Its front, where the door is, is its own -z. Shut: it is solid through.
   Returns its floor's height and the frame it was built in, for whatever is stood against it */
function house(M, zone, h, out) {
  const R = rng('wick:' + h.id), P = frame(h), w = h.w, d = h.d, sH = h.stone === undefined ? 2.5 : h.stone, uH = h.up || 0, j = uH ? (h.jetty === undefined ? 0.3 : h.jetty) : 0, top = sH + uH, W = w + j, D = d + j;
  let hi = -1e9, lo = 1e9; for (const [a, b] of [[-w, -d], [w, -d], [-w, d], [w, d], [0, 0], [0, -d], [0, d]]) { const q = P(a, b), y = heightAt(q[0], q[1]); hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const F = h.floor !== undefined ? h.floor : hi + 0.18, rise = D * (h.pitch || 1.2), under = F - lo + 0.7 + (h.sink || 0);
  const plaster = h.plaster !== undefined ? C.plaster[h.plaster] : R.pick(C.plaster), tile = h.tile !== undefined ? C.tile[h.tile] : R.pick(C.tile), timbered = h.lower === 'timber';
  M.at(h.x, F, h.z, h.yaw);
  /* the footing, down into the ground at its lowest corner */
  M.ink(h.footInk || C.stoneD, SURF.stone, 0.1).box(0, -under / 2, 0, w + 0.09, under / 2, d + 0.09, 0, 0.8, 2);
  /* the lower storey */
  if (timbered) {
    M.ink(plaster, SURF.plaster, 0.05).box(0, sH / 2, 0, w, sH / 2, d, 0, 0.85, 3); M.ink(C.timber, SURF.wood);
    for (const sz of [-1, 1]) { studsZ(M, -w, w, 0, sH, sz * (d + 0.02), 1.25); M.box(0, sH * 0.52, sz * (d + 0.025), w, 0.06, 0.04); }
    for (const sx of [-1, 1]) { studsX(M, -d, d, 0, sH, sx * (w + 0.02), 1.25); M.box(sx * (w + 0.025), sH * 0.52, 0, 0.04, 0.06, d); }
    for (const sz of [-1, 1]) M.box(0, 0.08, sz * (d + 0.03), w + 0.04, 0.09, 0.05); for (const sx of [-1, 1]) M.box(sx * (w + 0.03), 0.08, 0, 0.05, 0.09, d + 0.04);
  } else M.ink(h.stoneInk || C.stone, SURF.ruin, 0.1).box(0, sH / 2, 0, w, sH / 2, d, 0, 0.85, 3);
  /* the upper storey, jettied: its floor's beam, its plate, and close studs between them */
  if (uH) {
    M.ink(plaster, SURF.plaster, 0.05).box(0, sH + uH / 2, 0, W, uH / 2, D, 0, 0.92, 1);
    M.ink(C.timber, SURF.wood);
    for (const sz of [-1, 1]) { M.box(0, sH + 0.09, sz * (D + 0.03), W + 0.05, 0.11, 0.06).box(0, top - 0.08, sz * (D + 0.03), W + 0.05, 0.09, 0.05); studsZ(M, -W, W, sH + 0.2, top - 0.17, sz * (D + 0.02)); }
    for (const sx of [-1, 1]) { M.box(sx * (W + 0.03), sH + 0.09, 0, 0.06, 0.11, D + 0.05).box(sx * (W + 0.03), top - 0.08, 0, 0.05, 0.09, D + 0.05); studsX(M, -D, D, sH + 0.2, top - 0.17, sx * (W + 0.02)); }
    /* the joists' ends under the jetty, front and back */
    if (j > 0.1) for (const sz of [-1, 1]) for (let x = -w + 0.3; x <= w - 0.2; x += 1.1) M.box(x, sH - 0.09, sz * (d + j / 2), 0.07, 0.08, j / 2 + 0.02);
  }
  /* the gables: plaster and a frame of timbers, or boards */
  M.ink(h.gable === 'board' ? C.board : plaster, h.gable === 'board' ? SURF.wood : SURF.plaster, 0.05).gable(-W, top, 0, D, rise, 0, -1).gable(W, top, 0, D, rise, 0, 1);
  M.ink(C.timber, SURF.wood);
  for (const sx of [-1, 1]) { const x = sx * (W + 0.02); M.box(x, top + 0.02, 0, 0.05, 0.1, D).box(x, top + rise * 0.5 - 0.05, 0, 0.04, rise * 0.5 - 0.1, 0.07).box(x, top + rise * 0.46, 0, 0.04, 0.06, D * 0.52); for (const sz of [-1, 1]) M.box(x, top + rise * 0.22, sz * D * 0.5, 0.04, rise * 0.22, 0.055); }
  /* the roof: clay tile, steep, a dark ridge */
  const RW = W + 0.42, RD = D + 0.5, RR = rise + 0.42, ry = top - 0.1;
  tiles(M, ry, RW, RD, RR, tile); M.ink(C.tileEnd, SURF.stone, 0.1).box(0, ry + RR + 0.02, 0, RW + 0.02, 0.09, 0.15);
  /* the stack, outside a gable: a broad breast to the eaves, a shaft above them, a cap and two pots */
  const cs = h.chim === undefined ? (R() < 0.5 ? -1 : 1) : h.chim;
  if (cs) {
    const cx = cs * (W + 0.44), ctop = top + rise + 1.35;
    M.ink(C.stone, SURF.stone, 0.12).box(cx, (top + 0.5 - under) / 2, 0, 0.44, (top + 0.5 + under) / 2, 0.85, 0, 0.82).box(cx - cs * 0.06, (ctop + top + 0.5) / 2, 0, 0.36, (ctop - top - 0.5) / 2, 0.45, 0, 1);
    M.ink(C.stoneD, SURF.stone).box(cx - cs * 0.06, ctop + 0.06, 0, 0.44, 0.07, 0.53); M.ink(C.pot, SURF.plain, 0.1).drum(cx - cs * 0.06, ctop + 0.13, -0.2, 0.12, 0.1, 0.34, 7, false).drum(cx - cs * 0.06, ctop + 0.13, 0.2, 0.12, 0.1, 0.34, 7, false);
    const q = P(cx - cs * 0.06, 0); if (!h.cold) { out.smokes.push({ x: q[0], y: F + ctop + 0.6, z: q[1], k: h.smoke || 1 }); out.plumes.push({ x: q[0], y: F + ctop + 0.4, z: q[1], s: h.smoke || 1 }); }
    const b = P(cx, 0); zone.box(b[0], b[1], 0.44, 0.85, h.yaw, lo - 2, F + ctop + 0.2); zone.floor(b[0], b[1], 0.44, 0.85, h.yaw, F + ctop + 0.22, true);   /* and a top, for one who comes down on it (Session 3509) */
  }
  /* windows: either side of the door, on the back, and in the gable that has no stack */
  const dx = h.door === undefined ? R.range(-w * 0.3, w * 0.3) : h.door, dw = 0.5, dh = 1.02;
  const wy = Math.min(1.5, sH - 0.85), uy = sH + uH * 0.52;
  for (const sx of [-1, 1]) {
    const x = sx * w * 0.6;
    if (Math.abs(x - dx) > dw + 0.65 && !(h.noWin && h.noWin(x))) win(M, x, wy, -d - 0.02, 0);
    if (!h.blindBack) win(M, sx * w * 0.5, wy, d + 0.02, 0);
    if (uH) { win(M, x, uy, -D - 0.02, 0); win(M, sx * w * 0.5, uy, D + 0.02, 0); }
  }
  { const sx = cs ? -cs : 1; win(M, sx * (w + 0.02), wy, 0, 1); if (uH) win(M, sx * (W + 0.02), uy, 0, 1); if (rise > 3.6) win(M, sx * (W + 0.03), top + rise * 0.3, 0, 1, 0.3, 0.36); }
  /* the door, its frame, its step and the lantern beside it */
  if (h.door !== null) {
    M.ink(h.doorInk || R.pick(C.door), SURF.wood, 0.06).box(dx, dh, -d - 0.04, dw, dh, 0.05, 0, 0.85); M.ink(C.iron).box(dx + dw * 0.7, dh, -d - 0.1, 0.03, 0.03, 0.02).box(dx, dh * 1.55, -d - 0.095, dw, 0.03, 0.01).box(dx, dh * 0.45, -d - 0.095, dw, 0.03, 0.01);
    M.ink(C.timber, SURF.wood).box(dx - dw - 0.08, dh + 0.04, -d - 0.05, 0.08, dh + 0.04, 0.08).box(dx + dw + 0.08, dh + 0.04, -d - 0.05, 0.08, dh + 0.04, 0.08).box(dx, dh * 2 + 0.12, -d - 0.05, dw + 0.22, 0.1, 0.09);
    const q = P(dx, -d - 0.5), gy = heightAt(q[0], q[1]), drop = Math.max(0.2, F - gy + 0.15);
    M.ink(C.stoneD, SURF.stone).box(dx, -drop / 2, -d - 0.5, dw + 0.32, drop / 2, 0.45); if (drop > 0.45) M.box(dx, -drop / 2 - 0.18, -d - 1.2, dw + 0.42, drop / 2, 0.38);
    zone.box(q[0], q[1], dw + 0.32, 0.45, h.yaw, lo - 2, F - 0.02); zone.floor(q[0], q[1], dw + 0.32, 0.45, h.yaw, F);
    if (!h.cold) { M.ink(C.iron).box(dx + dw + 0.42, 2.05, -d - 0.1, 0.02, 0.02, 0.12); lantern(M, out, dx + dw + 0.42, 1.85, -d - 0.2); }
  }
  /* solid as drawn: the lower storey, the upper one where it stands out over it, and the roof to stand on */
  zone.box(h.x, h.z, w + 0.05, d + 0.05, h.yaw, lo - 2, F + sH + 0.02); if (uH) zone.box(h.x, h.z, W, D, h.yaw, F + sH, F + top + 0.1);
  zone.floor(h.x, h.z, RW, RD, h.yaw, (lx, lz) => F + ry + RR * (1 - Math.abs(lz) / RD), true); roofSolid(zone, h, F + ry, RW, RD, RR);
  zone.box(h.x, h.z, RW - 0.5, RD * 0.5, h.yaw, F + top, F + ry + RR * 0.5 - 0.2);   /* and nobody inside the roof */
  return { F, P, w, d, W, D, top, rise, R, dx, cs, lo };
}

/* a cottage's garden behind it: a fence, rows of greens, bean poles, and flowers under the back windows */
function garden(M, zone, h, B) {
  const { P, w, D, R } = B, a = P(-w - 0.7, D + 0.6), b = P(-w - 0.7, D + 6.6), c = P(w + 0.7, D + 6.6), e = P(w + 0.7, D + 0.6), o = { every: 1.3, h: 0.95, rails: [0.3, 0.6, 0.85] };
  fence(M, zone, a[0], a[1], b[0], b[1], o); fence(M, zone, b[0], b[1], c[0], c[1], { ...o, gap: [w - 0.2, w + 1.5] }); fence(M, zone, c[0], c[1], e[0], e[1], o);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const q = P(-w + 0.6 + i * (w * 2 - 1.2) / 5, D + 1.7 + r * 1.25), y = heightAt(q[0], q[1]); M.at(q[0], y, q[1], R.range(0, 3)).ink(R.pick([0x4a6a2a, 0x5a7a34, 0x6a7a2a, 0x3f6a3a]), 0, 0.2).box(0, 0.14, 0, 0.17, 0.17, 0.17, 0, 0.6); }
  for (let i = 0; i < 3; i++) { const q = P(-w + 0.5 + i * 0.9, D + 5.7), y = heightAt(q[0], q[1]); M.at(q[0], y, q[1]).ink(C.woodD, SURF.wood).drum(0, 0, 0, 0.025, 0.02, 1.7, 4, false); M.ink(0x4a7a30, 0, 0.2).drum(0, 0.2, 0, 0.16, 0.05, 1.2, 5, false); }
  for (let i = 0; i < 7; i++) { const q = P(-w + 0.4 + i * (w * 2 - 0.8) / 6, D + 0.45), y = heightAt(q[0], q[1]); M.at(q[0], y, q[1]).ink(0x4a7030, 0, 0.2).box(0, 0.16, 0, 0.14, 0.2, 0.12, 0, 0.7); M.ink(R.pick([0xc8a030, 0xb84a3a, 0xd8d0c0, 0x8a5a9a]), 0, 0.1).box(0, 0.4, 0, 0.1, 0.06, 0.09, 0, 1); }
}

/* where the houses stand: [id, x, z, yaw, w, d, what is its own] */
const INN = { id: 'inn', x: 338, z: 372, yaw: Math.PI, w: 9, d: 5.5 };
const STABLE = { id: 'stable', x: 368.1, z: 365, yaw: Math.PI / 2, w: 14.5, d: 3.6 };
const COTTAGES = [
  { id: 'c1', x: 392, z: 377, yaw: Math.PI, w: 4.3, d: 3.2, stone: 2.5, plaster: 0, tile: 0, gable: 'board' },
  { id: 'c2', x: 392, z: 404.5, yaw: 0, w: 4.0, d: 3.1, stone: 2.4, up: 0, lower: 'timber', plaster: 2, tile: 2 },
  { id: 'c3', x: 319.5, z: 405, yaw: 0, w: 3.7, d: 3.0, stone: 2.4, plaster: 3, tile: 1 },
  { id: 'c4', x: 259.9, z: 374.3, yaw: -0.535, w: 4.2, d: 3.1, stone: 2.5, lower: 'timber', plaster: 1, tile: 3 },
  { id: 'c5', x: 256.1, z: 342.7, yaw: 2.607, w: 4.4, d: 3.2, stone: 2.5, up: 2.2, jetty: 0.28, plaster: 4, tile: 0, pitch: 1.05 },
  { id: 'c6', x: 224, z: 346.9, yaw: -0.735, w: 3.8, d: 3.0, stone: 2.4, plaster: 2, tile: 2, gable: 'board' },
  { id: 'c7', x: 276, z: 350, yaw: Math.PI, w: 4.0, d: 3.0, stone: 2.5, lower: 'timber', plaster: 0, tile: 1 },
];
const SMITHY = { id: 'smithy', x: 366, z: 403, yaw: 0, w: 4.4, d: 3.4, stone: 2.9, tile: 1, chim: 0, door: -2.6, noWin: (x) => x > -1, pitch: 1.05 };
const TRADER = { id: 'trader', x: 334, z: 402, yaw: 0, w: 4.8, d: 3.6, stone: 2.7, up: 2.4, jetty: 0.35, plaster: 1, tile: 3, door: -3.0, noWin: (x) => x > 0, chim: -1 };
const MILLH = { id: 'mill', x: MILL.x, z: MILL.z, yaw: -Math.PI / 2, w: 4.6, d: 4.4, stone: 2.7, up: 2.5, jetty: 0.25, plaster: 2, tile: 0, door: 1.6, chim: 0, footInk: C.stone, pitch: 1.1, blindBack: true };
const CROSS = { x: 350, z: 394.8 }, WELL = { x: 355.5, z: 361.5 }, GRAVES = { x: 236, z: 406, hx: 8.5, hz: 7 }, PADDOCK = { x: 338, z: 338, hx: 14, hz: 11.5 }, BRIDGE = { x: 298.8, z: 371, half: 3.5 };
export { INN, STABLE, SMITHY, TRADER };   /* where the roofed ones stand, for world/shelter-places.js (Session 3519) */
/* the fields: their middle, half sizes, what grows, and where the gap in the hedge is (side, metres along it) */
const FIELDS = [
  { x: 412, z: 442, hx: 26, hz: 19, crop: 'wheat', gate: ['n', 6] },
  { x: 346, z: 452, hx: 20, hz: 17, crop: 'rows', gate: ['n', 20] },
  { x: 262, z: 300, hx: 21, hz: 17, crop: 'wheat', gate: ['s', 10] },
  { x: 386, z: 326, hx: 19, hz: 17, crop: 'grass', gate: ['s', 8] },
];
const COPSES = [[188, 442, 30], [402, 502, 30], [347, 286, 24]];
/* worn ways off the road: to the mill, to the graveyard, to the paddock and the clapper bridge, and each cottage's own */
const LANES = [
  [[331, 389.5], [326, 396.5], [313, 399], [307.5, 409], [305.5, 417]],
  [[268, 365.5], [258, 384], [248, 394], [240, 398.5]],
  [[356, 381], [356, 366], [352, 354], [344, 350.5]],
  [[266, 364], [262, 369.5]], [[250, 353.5], [253.5, 347.5]], [[232.5, 338], [227.5, 342.5]], [[268.5, 365.5], [272, 358.5], [276.5, 355]], [[392, 390.5], [392, 381.5]], [[392, 390.5], [392, 400]], [[319.5, 398.2], [319.5, 400.5]],
];

/* ---- the town's footing (Session 3509; world/hearthwick-ground.js): a level pad under every building, the road graded
   down to the ford and up again between walls, and a quay cut into each bank from the ford to the footbridge ---- */
const footing = (h, m = 2.2, more = {}) => pad({ id: h.id, x: h.x, z: h.z, hx: h.w + m, hz: h.d + m, yaw: h.yaw, core: [h.w, h.d], ...more });
const fore = (h, lz, hx, hz, more = {}) => { const q = frame(h)(0, lz); return pad({ id: h.id, x: q[0], z: q[1], hx, hz, yaw: h.yaw, co: [0, -lz], ...more }); };
footing(INN, 2, { y: 43.3377, bare: true });   /* as the inn's floor has stood since it was built: the bed's height is read from it */
pad({ id: 'stable', x: STABLE.x - 0.6, z: STABLE.z, hx: STABLE.d + 2.6, hz: STABLE.w + 1.6, y: 42.061, bare: true });   /* and the stalls' */
for (const h of COTTAGES) fore(h, 3.1, h.w + 2.4, h.d + 5.5, { core: [h.w, h.d] });   /* the house and the garden behind it on one level */
fore(SMITHY, -2.7, SMITHY.w + 3.6, SMITHY.d + 4.6, { core: [SMITHY.w, SMITHY.d + 2.7], co: [0, 0] });
fore(TRADER, -1.4, TRADER.w + 2.4, TRADER.d + 3.4, { core: [TRADER.w, TRADER.d + 1.4], co: [0, 0], bare: true });
const MILLPAD = pad({ id: 'millyard', x: 305.4, z: 424, hx: 3.6, hz: 8.5, y: 39.75, cap: 2.0, bank: 3 });   /* the mill's forecourt, on the bank above the wheel */
pad({ id: 'cross', x: CROSS.x, z: CROSS.z, hx: 4, hz: 4, core: [2, 2], bare: true });
const QUAY = { y: 34.36, e: pad({ id: 'quay-e', x: 305.35, z: 371.25, hx: 3.15, hz: 4.75, y: 34.36, ease: 2, cap: 2.2, bank: 9 }), w: pad({ id: 'quay-w', x: 292.25, z: 369.5, hx: 3.25, hz: 3, y: 34.36, ease: 2, cap: 2.2, bank: 9 }) };
/* the road through the dell: where it fell seven metres in ten it now falls nine in twenty-eight, cut into each bank */
const DELL = way({ id: 'dell', flat: 5.5, ease: 2, wall: 4.6, cap: 2.4, bank: 8, pts: null, make(raw) {
  const pts = ROAD.filter((q) => q.x > 258 && q.x < 342 && q.z > 300); let f = 0; for (let i = 1; i < pts.length; i++) if (raw(pts[i].x, pts[i].z) < raw(pts[f].x, pts[f].z)) f = i;
  const sF = pts[f].d, yF = raw(pts[f].x, pts[f].z), east = pts[0].d < sF, at = (d) => { let b = pts[0]; for (const q of pts) if (Math.abs(q.d - d) < Math.abs(b.d - d)) b = q; return b; };
  const RUN_E = 29, RUN_W = 27, LEVEL = 3, qe = at(sF + (east ? -1 : 1) * (LEVEL + RUN_E)), qw = at(sF + (east ? 1 : -1) * (LEVEL + RUN_W)), yE = raw(qe.x, qe.z), yW = raw(qw.x, qw.z);
  DELL.ford = [pts[f].x, pts[f].z, yF];
  return pts.filter((q) => Math.abs(q.d - sF) <= LEVEL + Math.max(RUN_E, RUN_W) + 1 && ((q.d < sF) === east ? Math.abs(q.d - sF) <= LEVEL + RUN_E + 0.5 : Math.abs(q.d - sF) <= LEVEL + RUN_W + 0.5))
    .map((q) => { const s = Math.abs(q.d - sF), e = (q.d < sF) === east, u = Math.max(0, Math.min(1, (s - LEVEL) / (e ? RUN_E : RUN_W))); return [q.x, q.z, yF + ((e ? yE : yW) - yF) * u]; });
} });
boundMade(DELL, 258, 342, 352, 394);
gap(299, 380, 10);   /* the ford itself: the brook runs through */
gap(305.5, 414.5, 3.2);   /* where the lane comes onto the mill's forecourt */

/* nothing grows wild on the fields, the paddock or the graveyard; and three copses stand round the town */
function wood(f, x, z) {
  if (Math.abs(x - WICK.x) > 260 || Math.abs(z - WICK.z) > 260) return f;
  for (const [cx, cz, r] of COPSES) f = Math.max(f, gauss(Math.hypot(x - cx, z - cz), r) * 0.92);
  for (const q of [...FIELDS, PADDOCK, GRAVES]) f *= smooth(-1, 6, Math.max(Math.abs(x - q.x) - q.hx, Math.abs(z - q.z) - q.hz));
  for (const h of [INN, STABLE, SMITHY, TRADER, MILLH, ...COTTAGES]) f *= smooth(9, 15, Math.hypot(x - h.x, z - h.z) - h.w);
  return f;
}

/* ---- the inn. In its own frame x runs west and -z is its front, south, on the road; the yard is at its east end */
function inn(M, zone, out) {
  const h = INN, P = frame(h), w = h.w, d = h.d, t = 0.4, sH = 3.0, uH = 2.6, j = 0.4, top = sH + uH, W = w + j, D = d + j, rise = D * 1.12, ix = w - t, iz = d - t, CE = 2.9;
  let hi = -1e9, lo = 1e9; for (let a = -w; a <= w; a += 3) for (const b of [-d - 2, -d, 0, d]) { const q = P(a, b), y = heightAt(q[0], q[1]); hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const F = hi + 0.12, under = F - lo + 0.7, home = () => M.at(h.x, F, h.z, h.yaw), wp = (lx, y, lz) => { const q = P(lx, lz); return { x: q[0], y: F + y, z: q[1] }; };
  const B = (lx, lz, hx, hz, y0, y1) => { const q = P(lx, lz); zone.box(q[0], q[1], hx, hz, h.yaw, F + y0, F + y1); };
  const FD = [-2.2, -0.9], YD = [0.4, 1.7], DH = 2.15, PX = [3.0, 3.3], PO = [-1.7, -0.5];   /* the front door, the yard door, a door's height, the partition and the way through it */
  home();
  M.ink(C.stoneD, SURF.stone, 0.1).box(0, -under / 2, 0, w + 0.1, under / 2, d + 0.1, 0, 0.8, 2);
  // the shell from outside: stone, round the two doorways
  M.ink(C.stone, SURF.stone, 0.1);
  zF(M, -w, FD[0], 0, sH, -d, -1); zF(M, FD[1], w, 0, sH, -d, -1); zF(M, FD[0], FD[1], DH, sH, -d, -1, 1);
  xF(M, -d, YD[0], 0, sH, -w, -1); xF(M, YD[1], d, 0, sH, -w, -1); xF(M, YD[0], YD[1], DH, sH, -w, -1, 1);
  zF(M, -w, w, 0, sH, d, 1); xF(M, -d, d, 0, sH, w, 1);
  /* dressed quoins at the corners and round the doors, paler */
  M.ink(0xbdb296, SURF.block, 0.06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 0.2; y < sH - 0.1; y += 0.5) M.box(sx * (w + 0.01), y, sz * (d + 0.01), 0.22 + ((y * 2) & 1) * 0.1, 0.2, 0.22 + (1 - ((y * 2) & 1)) * 0.1, 0, 1);
  // the upper floor, jettied, close-studded; the gables; the roof with the loft's three dormers
  M.ink(C.plaster[0], SURF.plaster, 0.05).box(0, sH + uH / 2, 0, W, uH / 2, D, 0, 0.92, 1);
  M.ink(C.timber, SURF.wood);
  for (const sz of [-1, 1]) { M.box(0, sH + 0.1, sz * (D + 0.03), W + 0.05, 0.13, 0.07).box(0, top - 0.08, sz * (D + 0.03), W + 0.05, 0.1, 0.06); studsZ(M, -W, W, sH + 0.23, top - 0.18, sz * (D + 0.02), 0.72); M.box(0, sH + uH * 0.36, sz * (D + 0.025), W, 0.05, 0.04); }
  for (const sx of [-1, 1]) { M.box(sx * (W + 0.03), sH + 0.1, 0, 0.07, 0.13, D + 0.05).box(sx * (W + 0.03), top - 0.08, 0, 0.06, 0.1, D + 0.05); studsX(M, -D, D, sH + 0.23, top - 0.18, sx * (W + 0.02), 0.72); }
  for (const sz of [-1, 1]) for (let x = -w + 0.3; x <= w - 0.2; x += 0.95) M.box(x, sH - 0.1, sz * (d + j / 2), 0.08, 0.09, j / 2 + 0.03);
  for (const sx of [-1, 1]) for (let z = -d + 0.3; z <= d - 0.2; z += 0.95) M.box(sx * (w + j / 2), sH - 0.1, z, j / 2 + 0.03, 0.09, 0.08);
  M.ink(C.plaster[0], SURF.plaster, 0.05).gable(-W, top, 0, D, rise, 0, -1).gable(W, top, 0, D, rise, 0, 1);
  M.ink(C.timber, SURF.wood);
  for (const sx of [-1, 1]) { const x = sx * (W + 0.02); M.box(x, top + 0.02, 0, 0.05, 0.11, D).box(x, top + rise * 0.5 - 0.05, 0, 0.04, rise * 0.5 - 0.1, 0.08).box(x, top + rise * 0.42, 0, 0.04, 0.07, D * 0.56).box(x, top + rise * 0.7, 0, 0.04, 0.06, D * 0.28); for (const k of [0.3, 0.62]) for (const sz of [-1, 1]) M.box(x, top + rise * (1 - k) * 0.5, sz * D * k, 0.04, rise * (1 - k) * 0.5, 0.055); }
  const RW = W + 0.45, RD = D + 0.55, RR = rise + 0.45, ry = top - 0.1, zAt = (yh) => -RD * (1 - yh / RR);
  tiles(M, ry, RW, RD, RR, C.tile[0]); M.ink(C.tileEnd, SURF.stone, 0.1).box(0, ry + RR + 0.02, 0, RW + 0.02, 0.1, 0.16);
  for (const lx of [-5.6, 0, 5.6]) {
    const zf = zAt(1.0), zb = zAt(2.5), y0 = ry + 0.95, y1 = ry + 2.3;
    M.ink(C.plaster[2], SURF.plaster, 0.05).box(lx, (y0 + y1) / 2, (zf + zb) / 2, 0.72, (y1 - y0) / 2, (zb - zf) / 2, 0, 0.95, 2);
    M.ink(C.timber, SURF.wood).box(lx - 0.72, (y0 + y1) / 2, zf - 0.01, 0.05, (y1 - y0) / 2, 0.05).box(lx + 0.72, (y0 + y1) / 2, zf - 0.01, 0.05, (y1 - y0) / 2, 0.05);
    win(M, lx, (y0 + y1) / 2 + 0.05, zf - 0.02, 0, 0.36, 0.4);
    M.ink(C.tile[1], SURF.thatch, 0.13).roof(lx, y1, (zf + zAt(3.3)) / 2 - 0.15, (zAt(3.3) - zf) / 2 + 0.25, 0.95, 0.75, Math.PI / 2, C.plaster[2], 0.1);
    { const zc = (zf + zAt(3.3)) / 2 - 0.15, hz = (zAt(3.3) - zf) / 2 + 0.25, q = P(lx, zc); zone.box(q[0], q[1], 0.95, hz, h.yaw, F + y0 - 0.4, F + y1 + 0.3); zone.floor(q[0], q[1], 0.95, hz, h.yaw, (ax) => F + y1 + 0.78 * (1 - Math.abs(ax) / 0.95), true); }   /* a dormer is solid, with a roof to land on (the audit of Session 3520) */
  }
  // the stacks: the common room's hearth on the back wall, a tall one standing by the eaves; and one on the west gable
  const HX = -3.5, st1 = top + rise * 0.78, st2 = top + rise + 1.4;
  M.ink(C.stone, SURF.stone, 0.12).box(HX, (sH + 0.6 - under) / 2, d + 0.5, 1.5, (sH + 0.6 + under) / 2, 0.5, 0, 0.82).box(HX, (st1 + sH + 0.6) / 2, d + 0.52, 0.62, (st1 - sH - 0.6) / 2, 0.46, 0, 1);
  M.ink(C.stoneD, SURF.stone).box(HX, st1 + 0.07, d + 0.52, 0.72, 0.08, 0.55); for (const o of [-0.32, 0, 0.32]) M.ink(C.pot, SURF.plain, 0.1).drum(HX + o, st1 + 0.15, d + 0.52, 0.12, 0.1, 0.36, 7, false);
  M.ink(C.stone, SURF.stone, 0.12).box(W + 0.46, (top + 0.5 - under) / 2, 0, 0.46, (top + 0.5 + under) / 2, 0.95, 0, 0.82).box(W + 0.4, (st2 + top + 0.5) / 2, 0, 0.38, (st2 - top - 0.5) / 2, 0.5, 0, 1);
  M.ink(C.stoneD, SURF.stone).box(W + 0.4, st2 + 0.07, 0, 0.46, 0.08, 0.58); for (const o of [-0.22, 0.22]) M.ink(C.pot, SURF.plain, 0.1).drum(W + 0.4, st2 + 0.15, o, 0.12, 0.1, 0.36, 7, false);
  for (const [lx, lz, y, s] of [[HX, d + 0.52, st1, 1.6], [W + 0.4, 0, st2, 1]]) { const q = wp(lx, y + 0.6, lz); out.smokes.push({ ...q, k: s }); out.plumes.push({ x: q.x, y: q.y - 0.2, z: q.z, s }); }
  B(HX, d + 0.5, 1.5, 0.5, -under - 1, st1 + 0.2); B(W + 0.46, 0, 0.46, 0.95, -under - 1, st2 + 0.2);
  // windows: the ground floor's are tall and leaded; the upper floor's in a row
  const GW = [[-7.2, -1], [-4.9, -1], [1.5, -1], [6.1, -1], [-7.0, 1], [0.6, 1], [6.1, 1]];
  for (const [lx, s] of GW) win(M, lx, 1.55, s * (d + 0.02), 0, 0.5, 0.6);
  win(M, w + 0.02, 1.55, -2.8, 1, 0.45, 0.6); win(M, -w - 0.02, 1.55, -2.9, 1, 0.5, 0.6);
  for (const lx of [-7.2, -4.4, -1.6, 1.6, 4.4, 7.2]) { win(M, lx, sH + uH * 0.55, -D - 0.02, 0, 0.42, 0.5); win(M, lx, sH + uH * 0.55, D + 0.02, 0, 0.42, 0.5); }
  for (const sx of [-1, 1]) { win(M, sx * (W + 0.02), sH + uH * 0.55, sx > 0 ? -3 : -2.4, 1, 0.42, 0.5); win(M, sx * (W + 0.02), sH + uH * 0.55, sx > 0 ? 3 : 2.4, 1, 0.42, 0.5); win(M, sx * (W + 0.03), top + rise * 0.24, sx > 0 ? -2.4 : 0, 1, 0.34, 0.4); }
  // the doors stand open: frames, lintels, a porch hood over the front one and a lantern at each
  M.ink(C.timber, SURF.wood);
  M.box(FD[0] - 0.09, DH / 2, -d - 0.04, 0.1, DH / 2, 0.1).box(FD[1] + 0.09, DH / 2, -d - 0.04, 0.1, DH / 2, 0.1).box((FD[0] + FD[1]) / 2, DH + 0.12, -d - 0.04, 0.95, 0.13, 0.11);
  M.box(-w - 0.04, DH / 2, YD[0] - 0.09, 0.1, DH / 2, 0.1).box(-w - 0.04, DH / 2, YD[1] + 0.09, 0.1, DH / 2, 0.1).box(-w - 0.04, DH + 0.12, (YD[0] + YD[1]) / 2, 0.11, 0.13, 0.95);
  for (const sx of [-1, 1]) M.box((FD[0] + FD[1]) / 2 + sx * 1.05, 2.45, -d - 0.55, 0.05, 0.05, 0.55);
  pent(M, [FD[1] + 0.5, 2.5, -d - 1.2], [FD[0] - 0.5, 2.5, -d - 1.2], [FD[0] - 0.5, 2.95, -d], [FD[1] + 0.5, 2.95, -d], C.tile[1]);
  /* the door leaves, swung back against the wall inside */
  M.ink(C.door[0], SURF.wood, 0.06).box(FD[1] + 0.05, DH / 2, -iz + 0.62, 0.04, DH / 2 - 0.03, 0.62).box(-ix + 0.62, DH / 2, YD[1] + 0.05, 0.62, DH / 2 - 0.03, 0.04);
  lantern(M, out, FD[0] - 0.45, 1.95, -d - 0.22, true); lantern(M, out, -w - 0.22, 1.95, YD[1] + 0.45, true);
  // ---- within: lit in pools by the hearth and the lanterns, at any hour
  const hearth = wp(HX, 0.9, iz - 0.9);
  const LIT = M.lit = { ...hearth, r: 4.6, base: 0.22, also: [[-5.8, -2.6, 2.2, 3.0], [-0.8, 0.9, 2.2, 3.0], [1.0, -3.6, 2.2, 2.2], [6.2, 0.6, 2.1, 2.6], [-7.6, 1.0, 2.0, 1.8], [7.7, 0, 0.8, 2.4], [6.3, -4.4, 1.2, 1.4]].map(([lx, lz, y, r]) => ({ ...wp(lx, y, lz), r, base: 0.22 })) };
  /* the lining, in pieces of a metre and a half so the pools of light fall on the walls too */
  const cut = (a, b) => { const n = Math.max(1, Math.round((b - a) / 1.5)), o = []; for (let i = 0; i < n; i++) o.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); return o; };
  const zS = (x0, x1, y0, y1, z, s) => { for (const [a, b] of cut(x0, x1)) for (const [p, q] of cut(y0, y1)) zF(M, a, b, p, q, z, s, 1); };
  const xS = (z0, z1, y0, y1, x, s) => { for (const [a, b] of cut(z0, z1)) for (const [p, q] of cut(y0, y1)) xF(M, a, b, p, q, x, s, 1); };
  M.ink(0xd8c7a0, SURF.plaster, 0.05);
  zS(-ix, FD[0], 0, CE, -iz, 1); zS(FD[1], ix, 0, CE, -iz, 1); zF(M, FD[0], FD[1], DH, CE, -iz, 1, 1);
  xS(-iz, YD[0], 0, CE, -ix, 1); xS(YD[1], iz, 0, CE, -ix, 1); xF(M, YD[0], YD[1], DH, CE, -ix, 1, 1);
  zS(-ix, ix, 0, CE, iz, -1); xS(-iz, iz, 0, CE, ix, -1);
  /* the partition between the common room and the snug, with its way through */
  xS(-iz, PO[0], 0, CE, PX[0], -1); xS(PO[1], iz, 0, CE, PX[0], -1); xF(M, PO[0], PO[1], DH, CE, PX[0], -1, 1);
  xS(-iz, PO[0], 0, CE, PX[1], 1); xS(PO[1], iz, 0, CE, PX[1], 1); xF(M, PO[0], PO[1], DH, CE, PX[1], 1, 1);
  M.ink(C.timber, SURF.wood, 0.05);
  zF(M, PX[0], PX[1], 0, DH, PO[0], 1, 1); zF(M, PX[0], PX[1], 0, DH, PO[1], -1, 1); M.quad([PX[0], DH, PO[0]], [PX[1], DH, PO[0]], [PX[1], DH, PO[1]], [PX[0], DH, PO[1]]);
  /* the reveals of the two outer doorways, through the wall's thickness */
  xF(M, -d, -iz, 0, DH, FD[0], 1, 1); xF(M, -d, -iz, 0, DH, FD[1], -1, 1); M.quad([FD[0], DH, -d], [FD[1], DH, -d], [FD[1], DH, -iz], [FD[0], DH, -iz]);
  zF(M, -w, -ix, 0, DH, YD[0], 1, 1); zF(M, -w, -ix, 0, DH, YD[1], -1, 1); M.quad([-w, DH, YD[1]], [-w, DH, YD[0]], [-ix, DH, YD[0]], [-ix, DH, YD[1]]);
  /* a dark dado of boards round the common room, and the floors: flags in the common room, boards in the snug */
  M.ink(0x4a3524, SURF.wood, 0.08);
  for (const [a, b] of [[-ix, FD[0]], [FD[1], PX[0]]]) zF(M, a, b, 0, 1.0, -iz + 0.02, 1, 1);
  zF(M, -ix, HX - 1.5, 0, 1.0, iz - 0.02, -1, 1); zF(M, HX + 1.5, PX[0], 0, 1.0, iz - 0.02, -1, 1); xF(M, -iz, YD[0], 0, 1.0, -ix + 0.02, 1, 1);
  for (const [a, b] of cut(-ix, PX[0])) for (const [p, q] of cut(-iz, iz)) M.ink(0x8f8676, SURF.slab, 0.08).quad([a, 0.01, q], [b, 0.01, q], [b, 0.01, p], [a, 0.01, p]);
  for (const [a, b] of cut(PX[1], ix)) for (const [p, q] of cut(-iz, iz)) M.ink(0x6e5236, SURF.wood, 0.1).quad([a, 0.01, q], [b, 0.01, q], [b, 0.01, p], [a, 0.01, p]);
  M.ink(0x8f8676, SURF.slab, 0.08).quad([FD[0], 0.01, -iz], [FD[1], 0.01, -iz], [FD[1], 0.01, -d], [FD[0], 0.01, -d]).quad([-w, 0.01, YD[1]], [-ix, 0.01, YD[1]], [-ix, 0.01, YD[0]], [-w, 0.01, YD[0]]);
  /* the ceiling: boards on heavy joists, a great beam down the room */
  for (const [a, b] of cut(-ix, ix)) for (const [p, q] of cut(-iz, iz)) M.ink(0x5a4228, SURF.wood, 0.1).quad([a, CE, p], [b, CE, p], [b, CE, q], [a, CE, q]);
  M.ink(C.timber, SURF.wood, 0.06); for (let x = -ix + 0.8; x < ix; x += 1.45) M.box(x, CE - 0.1, 0, 0.07, 0.1, iz); M.box(-2.8, CE - 0.26, 0, 0.14, 0.16, iz).box(6.0, CE - 0.26, 0, 0.12, 0.14, iz);
  /* the panes from within, bright by day */
  for (const [lx, s] of GW) { M.ink(0xffffff, SURF.pane, 0).box(lx, 1.55, s * (iz - 0.01), 0.5, 0.6, 0.015, 0, 1); M.ink(C.timber, SURF.wood).box(lx, 1.55, s * (iz - 0.03), 0.025, 0.6, 0.03).box(lx, 1.55, s * (iz - 0.03), 0.5, 0.025, 0.03).box(lx, 0.9, s * (iz - 0.06), 0.58, 0.04, 0.09); }
  M.ink(0xffffff, SURF.pane, 0).box(ix - 0.01, 1.55, -2.8, 0.015, 0.6, 0.45, 0, 1).box(-ix + 0.01, 1.55, -2.9, 0.015, 0.6, 0.5, 0, 1);
  // the hearth: a wide stone fireplace on the back wall, its beam, its hood, the fire
  M.ink(C.stone, SURF.stone, 0.1).box(HX - 1.25, 0.8, iz - 0.4, 0.3, 0.8, 0.4).box(HX + 1.25, 0.8, iz - 0.4, 0.3, 0.8, 0.4).box(HX, 2.3, iz - 0.3, 1.55, 0.6, 0.3).box(HX, 0.1, iz - 0.55, 1.6, 0.1, 0.6);
  M.ink(C.timber, SURF.wood).box(HX, 1.62, iz - 0.42, 1.62, 0.12, 0.42); M.ink(0x15110e, 0, 0.02).box(HX, 0.9, iz - 0.04, 0.95, 0.7, 0.03, 0, 1);
  M.ink(0x2a1c12, SURF.wood).log(HX, 0.3, iz - 0.5, 0.09, 0.5, 6).log(HX + 0.1, 0.38, iz - 0.42, 0.08, 0.45, 6, 0.4); M.ink(0xff7020, SURF.ember, 0).box(HX, 0.24, iz - 0.48, 0.5, 0.05, 0.24, 0, 1);
  { const q = wp(HX, 0.42, iz - 0.5); out.fires.push({ x: q.x, y: q.y, z: q.z, r: 0.75 }); }
  B(HX - 1.25, iz - 0.4, 0.3, 0.4, -1, 1.7); B(HX + 1.25, iz - 0.4, 0.3, 0.4, -1, 1.7); B(HX, iz - 0.3, 1.6, 0.3, 1.5, CE); B(HX, iz - 0.2, 1.0, 0.2, -1, 1.6);
  /* a high-backed settle and two stools before it */
  M.ink(C.wood, SURF.wood).box(HX, 0.45, 2.3, 1.1, 0.04, 0.26).box(HX, 0.85, 2.02, 1.1, 0.75, 0.04).box(HX - 1.1, 0.6, 2.2, 0.04, 0.6, 0.3).box(HX + 1.1, 0.6, 2.2, 0.04, 0.6, 0.3); B(HX, 2.2, 1.14, 0.3, -1, 1.6);
  const stool = (lx, lz) => { M.ink(C.wood, SURF.wood).drum(lx, 0.4, lz, 0.2, 0.2, 0.05, 8, true); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) M.box(lx + Math.cos(i * 2.1) * 0.13, 0.2, lz + Math.sin(i * 2.1) * 0.13, 0.025, 0.2, 0.025); const q = P(lx, lz); zone.circle(q[0], q[1], 0.2, F - 1, F + 0.45); };
  stool(HX - 1.9, 3.5); stool(HX + 1.9, 3.4);
  // the long table under the front windows, benches both sides; a small table by the door; mugs and a loaf
  const table = (lx, lz, hx, hz) => { M.ink(C.wood, SURF.wood).box(lx, 0.78, lz, hx, 0.04, hz); M.ink(C.woodD, SURF.wood).box(lx - hx + 0.25, 0.37, lz, 0.05, 0.37, hz - 0.08).box(lx + hx - 0.25, 0.37, lz, 0.05, 0.37, hz - 0.08).box(lx, 0.3, lz, hx - 0.25, 0.03, 0.03); B(lx, lz, hx, hz, -1, 0.82); };
  const seat = (lx, lz, hx) => { M.ink(C.wood, SURF.wood).box(lx, 0.44, lz, hx, 0.035, 0.17); M.ink(C.woodD, SURF.wood).box(lx - hx + 0.2, 0.2, lz, 0.04, 0.22, 0.14).box(lx + hx - 0.2, 0.2, lz, 0.04, 0.22, 0.14); B(lx, lz, hx, 0.17, -1, 0.48); };
  const mug = (lx, lz) => M.ink(0x6a5a44, SURF.wood, 0.1).drum(lx, 0.82, lz, 0.05, 0.045, 0.12, 6, true);
  table(-5.8, -3.2, 2.1, 0.42); seat(-5.8, -4.0, 1.9); seat(-5.8, -2.4, 1.9); for (const [a, b] of [[-7.2, -3.3], [-6.1, -3.05], [-4.6, -3.3], [-5.3, -3.1]]) mug(a, b); M.ink(0xa87a40, 0, 0.1).box(-6.6, 0.87, -3.2, 0.16, 0.06, 0.1, 0.4);
  /* a round table in the middle of the room */
  M.ink(C.wood, SURF.wood).drum(-0.8, 0.74, 1.6, 0.62, 0.62, 0.05, 12, true); M.ink(C.woodD, SURF.wood).drum(-0.8, 0, 1.6, 0.16, 0.08, 0.74, 6, false); { const q = P(-0.8, 1.6); zone.circle(q[0], q[1], 0.62, F - 1, F + 0.8); } mug(-0.9, 1.5); mug(-0.55, 1.8); stool(-1.75, 1.5); stool(-0.6, 2.6); stool(-0.5, 0.65);
  // the bar: a counter down the partition, three casks racked behind it, a shelf of mugs
  M.ink(0x5a4028, SURF.wood).box(1.6, 0.52, 2.3, 0.3, 0.52, 2.1); M.ink(C.wood, SURF.wood).box(1.55, 1.07, 2.3, 0.4, 0.035, 2.2); B(1.6, 2.3, 0.4, 2.2, -1, 1.1);
  M.ink(C.woodD, SURF.wood).box(2.6, 0.45, 2.3, 0.3, 0.45, 1.9); B(2.6, 2.3, 0.4, 1.9, -1, 1.8);
  for (const lz of [1.0, 2.3, 3.6]) { M.ink(C.wood, SURF.wood).log(2.55, 1.3, lz, 0.4, 0.42, 10); M.ink(C.iron).log(2.55, 1.3, lz, 0.41, 0.03, 10).box(2.1, 1.2, lz, 0.05, 0.03, 0.03); }
  M.ink(C.wood, SURF.wood).box(2.85, 2.2, 2.3, 0.14, 0.025, 1.8); for (let i = 0; i < 6; i++) M.ink(0x6a5a44, SURF.wood, 0.1).drum(2.82, 2.23, 0.9 + i * 0.55, 0.05, 0.045, 0.12, 6, true);
  mug(1.5, 1.2); mug(1.6, 3.0); M.ink(0x3a5a3a, 0, 0.1).drum(1.45, 1.1, 3.8, 0.06, 0.035, 0.26, 6, true);
  // a steep stair up the east wall to the floor above, whose hatch is shut
  M.ink(C.wood, SURF.wood); for (let i = 0; i < 9; i++) M.box(-ix + 0.48, 0.3 + i * 0.3, 2.35 + i * 0.3, 0.45, 0.03, 0.15);
  M.ink(C.woodD, SURF.wood).quad([-ix + 0.95, 0, 2.2], [-ix + 0.95, 0, 5.0], [-ix + 0.95, 2.85, 5.0], [-ix + 0.95, 0.12, 2.2]).quad([-ix + 0.95, 0, 5.0], [-ix + 0.95, 0, 2.2], [-ix + 0.95, 0.12, 2.2], [-ix + 0.95, 2.85, 5.0]);
  M.ink(0x3a2a1a, SURF.wood).box(-ix + 0.5, CE - 0.03, 4.3, 0.46, 0.03, 0.75); B(-ix + 0.48, 3.65, 0.48, 1.4, -1, CE);
  // lanterns hung from the joists
  for (const [lx, lz] of [[-5.8, -2.6], [-0.8, 0.9], [1.0, -3.6]]) { M.ink(C.iron).box(lx, CE - 0.42, lz, 0.012, 0.22, 0.012).box(lx, CE - 0.62, lz, 0.09, 0.02, 0.09).box(lx, CE - 0.92, lz, 0.08, 0.02, 0.08); M.ink(0xffb060, SURF.ember, 0).box(lx, CE - 0.77, lz, 0.065, 0.13, 0.065, 0, 1); }
  // a bed for the night, under the front window with a curtain to it (Session 3603: the snug it stood in is let by the week); and the snug: a bed, a fire, a chest, a table with a candle, a rug
  M.ink(0x7a3328, SURF.cloth, 0.08).box(5.6, 0.02, 0.3, 1.3, 0.008, 0.9);
  const bed = (lx, lz, s) => {   /* its head to the west wall; `s` the side one stands at */
    M.ink(C.woodD, SURF.wood).box(lx, 0.25, lz, 1.05, 0.25, 0.55).box(lx + 1.07, 0.6, lz, 0.05, 0.6, 0.58).box(lx - 1.07, 0.4, lz, 0.05, 0.4, 0.58);
    M.ink(C.linen, SURF.cloth, 0.06).box(lx, 0.56, lz, 1.0, 0.07, 0.5).box(lx + 0.72, 0.68, lz, 0.2, 0.06, 0.34); M.ink(lz > 0 ? 0x8a3a24 : 0x34503c, SURF.cloth, 0.08).box(lx - 0.3, 0.635, lz, 0.72, 0.045, 0.52);
    B(lx, lz, 1.1, 0.58, -1, 0.7);
    const at = wp(lx, 0, lz), by = wp(lx - 0.1, 0, lz + s * 1.0); BEDS.push({ id: 'wick-inn:' + BEDS.length, x: at.x, y: F, z: at.z, yaw: h.yaw + Math.PI / 2, top: F + 0.63, stand: [by.x, by.z], zone: 'deepwood' });
  };
  bed(1.65, -4.45, 1); bed(7.4, 4.4, -1);
  /* the traveller's bed: a rail on two posts along its open side, its curtain drawn back to both ends, and a stool */
  M.ink(C.woodD, SURF.wood); for (const x of [0.5, 2.8]) { M.box(x, 1.1, -3.84, 0.05, 1.1, 0.05).box(x, 2.12, -4.45, 0.04, 0.04, 0.62); B(x, -3.84, 0.06, 0.06, -1, 2.2); } M.box(1.65, 2.16, -3.84, 1.2, 0.04, 0.04);
  for (const [x, s] of [[0.58, 1], [2.72, -1]]) for (let i = 0; i < 5; i++) M.ink(i % 2 ? 0x6e2c22 : 0x5c231b, SURF.cloth, 0.05).box(x + s * i * 0.065, 1.2, -3.84 + (i % 2) * 0.035, 0.036, 0.92, 0.02);
  stool(0.2, -4.2);
  /* the snug's hearth, on the back of the west stack: jambs and a lintel of stone, a breast to the ceiling, a small fire */
  { const x = ix - 0.32; M.ink(C.stone, SURF.stone, 0.1).box(x, 0.55, -0.72, 0.32, 0.55, 0.22).box(x, 0.55, 0.72, 0.32, 0.55, 0.22).box(x, 1.28, 0, 0.32, 0.2, 0.94).box(x + 0.08, 2.18, 0, 0.24, 0.72, 0.72).box(x - 0.1, 0.05, 0, 0.5, 0.05, 0.9);
    M.ink(C.timber, SURF.wood).box(x - 0.08, 1.52, 0, 0.32, 0.05, 1.02); M.ink(0x15110e, 0, 0.02).box(ix - 0.04, 0.6, 0, 0.03, 0.5, 0.5, 0, 1); M.ink(0x2a1c12, SURF.wood).log(x + 0.02, 0.2, 0, 0.07, 0.34, 6, Math.PI / 2).log(x + 0.08, 0.27, 0.05, 0.06, 0.3, 6, Math.PI / 2 + 0.4); M.ink(0xff7020, SURF.ember, 0).box(x + 0.04, 0.14, 0, 0.16, 0.04, 0.32, 0, 1);
    mug(x - 0.2, -0.6); { const q = wp(x + 0.02, 0.3, 0); out.fires.push({ x: q.x, y: q.y, z: q.z, r: 0.5 }); } B(x, 0, 0.34, 0.96, -1, CE); B(x - 0.1, 0, 0.5, 0.9, -1, 0.1); }
  /* the snug's door: the inn's own boards, ledged, on a hinge at the south side of the way through (world/lodgings.js swings it) */
  { const D = new Mesher(3603), lw = PO[1] - PO[0] - 0.06, lh = DH - 0.05; D.lit = { x: 1, y: 1.3, z: 0.5, r: 3, base: 0.4 };
    for (let i = 0; i < 5; i++) D.ink(C.door[0], SURF.wood, 0.1).box(0, lh / 2, lw * (i + 0.5) / 5, 0.03, lh / 2, lw / 10 - 0.005, 0, 0.88);
    D.ink(0x2a120e, SURF.wood, 0.02).box(0, lh / 2, lw / 2, 0.012, lh / 2 - 0.01, lw / 2 - 0.01);   /* (behind the joints of the boards, or the day shows through them) */
    D.ink(C.woodD, SURF.wood); for (const y of [0.35, lh / 2, lh - 0.35]) D.box(0.04, y, lw / 2, 0.015, 0.06, lw / 2 - 0.03); D.ink(C.iron); for (const y of [0.35, lh - 0.35]) D.box(-0.036, y, lw * 0.32, 0.008, 0.03, lw * 0.32);
    for (const s of [-1, 1]) D.box(s * 0.05, 1.0, lw - 0.12, 0.012, 0.09, 0.035).box(s * 0.085, 1.02, lw - 0.15, 0.012, 0.012, 0.06);
    /* its frame: posts and a head on both faces of the partition, and a stop on the common room's side for it to shut against */
    M.ink(C.woodD, SURF.wood); for (const x of [PX[0] - 0.02, PX[1] + 0.02]) { for (const [z, o] of [[PO[0], -1], [PO[1], 1]]) M.box(x, DH / 2 + 0.04, z + o * 0.07, 0.03, DH / 2 + 0.04, 0.08); M.box(x, DH + 0.07, (PO[0] + PO[1]) / 2, 0.03, 0.08, (PO[1] - PO[0]) / 2 + 0.15); }
    M.box((PX[0] + PX[1]) / 2, 0.005, (PO[0] + PO[1]) / 2, (PX[1] - PX[0]) / 2 + 0.03, 0.012, (PO[1] - PO[0]) / 2);   /* its sill, of the same oak: no floor was drawn under the partition, and the town's paving showed there in the light of outdoors */
    { const sx = (PX[0] + PX[1]) / 2 - 0.065; for (const [z, o] of [[PO[0], 1], [PO[1], -1]]) M.box(sx, DH / 2, z + o * 0.03, 0.025, DH / 2, 0.04); M.box(sx, DH - 0.05, (PO[0] + PO[1]) / 2, 0.025, 0.06, (PO[1] - PO[0]) / 2); }
    out.spots.push(...lodge(M.group, zone, { id: 'wick-room', zone: 'deepwood', at: [h.x, F, h.z, h.yaw], y: 0, kind: 'bound', chest: [5.55, 4.72, 0], pegs: { lay: [[PX[1] + 0.13, 1.75, 2.6], [PX[1] + 0.13, 1.45, 2.6], [PX[1] + 0.13, 1.15, 2.6]], wall: PX[1], face: 1 },
      paper: [PX[0], 1.5, -2.35, Math.PI / 2], bed: [7.3, 3.4], door: { x: (PX[0] + PX[1]) / 2, z0: PO[0], z1: PO[1], h: DH, in: 1, room: [PX[1], -iz, ix, iz], leaf: D.mesh('door:wick-room') } })); }
  B(5.55, 4.72, 0.52, 0.36, -1, 0.68);   /* (the chest) */
  /* its table, under the front window: a candle, a plate and a stool */
  M.ink(C.wood, SURF.wood).box(6.1, 0.74, -4.7, 0.62, 0.03, 0.34).box(5.6, 0.37, -4.7, 0.04, 0.37, 0.28).box(6.6, 0.37, -4.7, 0.04, 0.37, 0.28); B(6.1, -4.7, 0.64, 0.36, -1, 0.78); M.ink(0xe8dcc0, 0, 0).drum(6.45, 0.77, -4.75, 0.025, 0.025, 0.16, 5, true); M.ink(0xffb060, SURF.ember, 0).box(6.45, 0.98, -4.75, 0.018, 0.035, 0.018, 0, 1); M.ink(0x8a7a60, SURF.plain, 0.05).drum(5.95, 0.77, -4.65, 0.11, 0.13, 0.015, 10, true); stool(6.1, -4.0);
  M.ink(C.iron).box(6.2, CE - 0.5, 0.6, 0.012, 0.3, 0.012); M.ink(0xffb060, SURF.ember, 0).box(6.2, CE - 0.9, 0.6, 0.06, 0.12, 0.06, 0, 1);
  M.lit = null;
  // ---- solid as drawn: the walls round their doorways, the floor above as a ceiling, the roof to stand on
  const wallZ = (x0, x1, lz, y0 = -under - 1, y1 = sH) => B((x0 + x1) / 2, lz, (x1 - x0) / 2, t / 2, y0, y1), wallX = (z0, z1, lx, y0 = -under - 1, y1 = sH, th = t) => B(lx, (z0 + z1) / 2, th / 2, (z1 - z0) / 2, y0, y1);
  wallZ(-w, FD[0], -d + t / 2); wallZ(FD[1], w, -d + t / 2); wallZ(FD[0], FD[1], -d + t / 2, DH, sH);
  wallX(-d, YD[0], -w + t / 2); wallX(YD[1], d, -w + t / 2); wallX(YD[0], YD[1], -w + t / 2, DH, sH);
  wallZ(-w, w, d - t / 2); wallX(-d, d, w - t / 2);
  wallX(-iz, PO[0], (PX[0] + PX[1]) / 2, -1, CE, 0.3); wallX(PO[1], iz, (PX[0] + PX[1]) / 2, -1, CE, 0.3); wallX(PO[0], PO[1], (PX[0] + PX[1]) / 2, DH, CE, 0.3);
  zone.floor(h.x, h.z, w, d, h.yaw, F);
  zone.box(h.x, h.z, W, D, h.yaw, F + CE, F + top + 0.1);
  zone.floor(h.x, h.z, RW, RD, h.yaw, (lx, lz) => F + ry + RR * (1 - Math.abs(lz) / RD), true); roofSolid(zone, h, F + ry, RW, RD, RR);
  zone.box(h.x, h.z, RW - 0.5, RD * 0.5, h.yaw, F + top, F + ry + RR * 0.5 - 0.2);
  /* a sloped sill of stone before each door, down to the ground as it lies */
  const sill = (lx, lz, hx, hz, along) => {
    const q = P(lx, lz), run = along === 'z' ? hz * 2 : hx * 2, far = along === 'z' ? P(lx, lz - hz) : P(lx - hx, lz), drop = Math.max(0.1, F - heightAt(far[0], far[1]) + 0.12);
    const y = (ax, az) => { const k = along === 'z' ? (hz - az) / run : (hx - ax) / run; return F - Math.max(0, Math.min(1, k)) * drop; };
    home(); M.ink(C.stoneD, SURF.slab, 0.08).quad([lx - hx, y(-hx, hz) - F, lz + hz], [lx + hx, y(hx, hz) - F, lz + hz], [lx + hx, y(hx, -hz) - F, lz - hz], [lx - hx, y(-hx, -hz) - F, lz - hz]);
    M.ink(C.stoneD, SURF.stone, 0.1); const both = (a, b, c, e) => M.quad(a, b, c, e).quad(e, c, b, a);
    if (along === 'z') for (const sx of [-1, 1]) both([lx + sx * hx, -drop - 0.5, lz - hz], [lx + sx * hx, -drop - 0.5, lz + hz], [lx + sx * hx, 0, lz + hz], [lx + sx * hx, -drop, lz - hz]);
    else for (const sz of [-1, 1]) both([lx - hx, -drop - 0.5, lz + sz * hz], [lx + hx, -drop - 0.5, lz + sz * hz], [lx + hx, 0, lz + sz * hz], [lx - hx, -drop, lz + sz * hz]);
    zone.floor(q[0], q[1], hx, hz, h.yaw, y);
  };
  sill((FD[0] + FD[1]) / 2, -d - 1.1, 1.0, 1.1, 'z'); sill(-w - 1.1, (YD[0] + YD[1]) / 2, 1.1, 1.0, 'x');
  // ---- before it: the sign on its post by the road, benches under the windows, casks, a mounting block
  {
    const q = P(-5.2, -d - 8.6), y = heightAt(q[0], q[1]); M.at(q[0], y, q[1], h.yaw);
    M.ink(C.woodD, SURF.wood).box(0, 2.3, 0, 0.11, 2.3, 0.11).box(0.75, 4.35, 0, 0.9, 0.07, 0.07).box(0.4, 3.95, 0, 0.05, 0.05, 0.05); M.quad([0.1, 3.5, 0.04], [0.75, 4.3, 0.04], [0.75, 4.2, 0.04], [0.1, 3.38, 0.04]).quad([0.75, 4.3, -0.04], [0.1, 3.5, -0.04], [0.1, 3.38, -0.04], [0.75, 4.2, -0.04]);
    M.ink(C.iron).box(0.55, 4.12, 0, 0.012, 0.16, 0.012).box(1.35, 4.12, 0, 0.012, 0.16, 0.012);
    /* the board: oxblood, a gilt hearth with a flame in it, on both faces */
    M.ink(0x5e2018, SURF.wood, 0.04).box(0.95, 3.45, 0, 0.55, 0.52, 0.035); M.ink(C.gilt, SURF.plain, 0.04);
    for (const s of [-1, 1]) { const z = s * 0.045; M.box(0.95, 3.02, z, 0.47, 0.03, 0.006).box(0.95, 3.88, z, 0.47, 0.03, 0.006).box(0.5, 3.45, z, 0.03, 0.43, 0.006).box(1.4, 3.45, z, 0.03, 0.43, 0.006).box(0.72, 3.3, z, 0.04, 0.2, 0.006).box(1.18, 3.3, z, 0.04, 0.2, 0.006).box(0.95, 3.53, z, 0.27, 0.04, 0.006); M.ink(0xffb050, SURF.ember, 0).box(0.95, 3.27, z, 0.07, 0.11, 0.006, 0, 1).box(0.95, 3.4, z, 0.035, 0.07, 0.006, 0, 1); M.ink(C.gilt, SURF.plain, 0.04); }
    lantern(M, out, 0, 2.6, -0.3, true); zone.circle(q[0], q[1], 0.16, y - 1, y + 4.6);
    AT.sign = [q[0], q[1]];
  }
  for (const lx of [-6.0, 4.0]) { const q = P(lx, -d - 0.6); bench(M, zone, q[0], q[1], h.yaw, undefined, 1.2); }
  for (const [lx, lz, s] of [[8.2, -d - 0.7, 1], [7.4, -d - 0.6, 0.85], [-8.3, -d - 0.7, 0.95]]) { const q = P(lx, lz); barrel(M, zone, q[0], q[1], s); }
  { const q = P(-9.6, -d - 2.4), y = heightAt(q[0], q[1]); M.at(q[0], y, q[1], h.yaw).ink(C.stoneD, SURF.stone).box(0, 0.2, 0, 0.6, 0.25, 0.4).box(0.25, 0.5, 0, 0.35, 0.2, 0.4); zone.box(q[0], q[1], 0.6, 0.4, h.yaw, y - 1, y + 0.45); }
  AT.inn = { P, door: P((FD[0] + FD[1]) / 2, -d - 2.2), yard: P(-w - 2.2, (YD[0] + YD[1]) / 2), room: P(-1.5, -1), hearth: P(HX, 3.3), bar: P(0.75, 2.3), snug: P(5.4, -1.1), F };
  return { F, P };
}

/* ---- the stable. In its own frame x runs north along the row and -z is its open front, west, on the yard */
function stable(M, zone, out) {
  const h = STABLE, P = frame(h), w = h.w, d = h.d, t = 0.35, sH = 3.0, N = 9, SW = 3.1, x0 = -N * SW / 2, deep = 3.65, zs = d - t - deep, LOFT = 2.85;
  let hi = -1e9, lo = 1e9; for (let a = -w; a <= w; a += 3) for (const b of [-d - 1.6, -d, d]) { const q = P(a, b), y = heightAt(q[0], q[1]); hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const F = hi + 0.1, under = F - lo + 0.7, B = (lx, lz, hx, hz, y0, y1) => { const q = P(lx, lz); return zone.box(q[0], q[1], hx, hz, h.yaw, F + y0, F + y1); };
  M.at(h.x, F, h.z, h.yaw);
  M.ink(C.stoneD, SURF.stone, 0.1).box(0, -under / 2, 0, w + 0.08, under / 2, d + 0.08, 0, 0.8, 2);
  // the back and the two ends, of stone, seen from without and from within
  M.ink(C.stone, SURF.stone, 0.1); zF(M, -w, w, 0, sH, d, 1); xF(M, -d, d, 0, sH, -w, -1); xF(M, -d, d, 0, sH, w, 1);
  const lit = { ...(() => { const q = P(0, -1); return { x: q[0], y: F + 2.3, z: q[1] }; })(), r: 9, base: 0.36 };
  M.lit = lit; M.ink(0x9a8f76, SURF.stone, 0.1); zF(M, -w + t, w - t, 0, sH, d - t, -1, 1); xF(M, -d, d - t, 0, sH, -w + t, 1, 1); xF(M, -d, d - t, 0, sH, w - t, -1, 1);
  M.ink(C.stone, SURF.stone, 0.1); zF(M, -w, -w + t, 0, sH, -d, -1); zF(M, w - t, w, 0, sH, -d, -1); M.lit = null;
  /* its long back wall, toward the road in: buttresses of stone with sloped heads, and a slit of dark over each stall for air */
  for (let i = 0; i <= 4; i++) { const bx = -w + 0.6 + i * (2 * w - 1.2) / 4; M.ink(C.stoneD, SURF.stone, 0.1).box(bx, (sH * 0.72 - under) / 2, d + 0.3, 0.42, (sH * 0.72 + under) / 2, 0.3, 0, 0.8, 2);
    M.quad([bx - 0.42, sH * 0.72, d + 0.6], [bx + 0.42, sH * 0.72, d + 0.6], [bx + 0.42, sH * 0.72 + 0.5, d + 0.02], [bx - 0.42, sH * 0.72 + 0.5, d + 0.02], 0.9, 0.9, 1, 1);
    { const q = P(bx, d + 0.3); zone.box(q[0], q[1], 0.42, 0.3, h.yaw, F - under, F + sH * 0.72 + 0.3); } }
  for (let i = 0; i < N; i++) { const sx = x0 + (i + 0.5) * SW; M.ink(0x0c0a08, 0, 0.02).box(sx, 2.3, d + 0.012, 0.09, 0.32, 0.012, 0, 1); M.ink(C.stoneD, SURF.stone).box(sx, 2.68, d + 0.03, 0.2, 0.05, 0.03).box(sx, 1.93, d + 0.03, 0.2, 0.04, 0.04); }
  M.ink(C.board, SURF.wood, 0.08).gable(-w, sH, 0, d, d * 0.95, 0, -1).gable(w, sH, 0, d, d * 0.95, 0, 1); { const was = M.seed; M.gable(-w + 0.04, sH, 0, d, d * 0.95, 0, 1).gable(w - 0.04, sH, 0, d, d * 0.95, 0, -1); M.seed = was; }   /* and from within: the sky stood in both ends of the loft (Session 3670) */
  /* a loft door in the north gable, with its hoist beam */
  M.ink(C.woodD, SURF.wood).box(w + 0.03, sH + 0.95, 0, 0.04, 0.75, 0.6).box(w + 0.6, sH + 2.0, 0, 0.7, 0.07, 0.07); M.ink(C.iron).box(w + 1.15, sH + 1.6, 0, 0.012, 0.35, 0.012);
  // the front: ten oak posts on stone pads, a beam over them, braces
  M.ink(C.timber, SURF.wood, 0.06);
  for (let i = 0; i <= N; i++) { const x = x0 + i * SW; M.box(x, sH / 2 + 0.1, -d + 0.14, 0.13, sH / 2 - 0.1, 0.13); M.quad([x - 0.06, 2.2, -d + 0.14], [x + 0.06, 2.2, -d + 0.14], [x + 0.06, sH - 0.1, -d + 0.7], [x - 0.06, sH - 0.1, -d + 0.7]).quad([x + 0.06, 2.2, -d + 0.14], [x - 0.06, 2.2, -d + 0.14], [x - 0.06, sH - 0.1, -d + 0.7], [x + 0.06, sH - 0.1, -d + 0.7]); const q = P(x, -d + 0.14); zone.circle(q[0], q[1], 0.16, F - 1, F + sH); }
  M.ink(C.stoneD, SURF.stone); for (let i = 0; i <= N; i++) M.box(x0 + i * SW, 0.1, -d + 0.14, 0.2, 0.1, 0.2);
  M.ink(C.timber, SURF.wood, 0.06).box(0, sH - 0.02, -d + 0.14, w, 0.14, 0.12);
  // the roof: tile, lower in the pitch than a house's, a ridge; open underneath to its rafters
  const rise = d * 0.95, RW = w + 0.5, RD = d + 0.75, RR = rise + 0.7, ry = sH - 0.05;
  tiles(M, ry, RW, RD, RR, C.tile[3], [w - t, d - 0.1]); M.ink(C.tileEnd, SURF.stone, 0.1).box(0, ry + RR + 0.02, 0, RW + 0.02, 0.08, 0.14);
  M.lit = lit;
  M.ink(0x4a3320, SURF.wood, 0.1); for (const s of [-1, 1]) M.quad([-w, ry - 0.02, s * RD * 0.98], [w, ry - 0.02, s * RD * 0.98], [w, ry + RR - 0.06, 0], [-w, ry + RR - 0.06, 0], 0.7, 0.7, 0.5, 0.5).quad([w, ry - 0.02, s * RD * 0.98], [-w, ry - 0.02, s * RD * 0.98], [-w, ry + RR - 0.06, 0], [w, ry + RR - 0.06, 0], 0.7, 0.7, 0.5, 0.5);
  M.ink(C.timber, SURF.wood, 0.06); for (let i = 0; i <= N; i++) { const x = x0 + i * SW; M.box(x, sH, 0, 0.08, 0.1, d - 0.1); M.box(x, sH + rise * 0.5, 0, 0.06, rise * 0.5, 0.06); }
  // the floor: cobbles in the aisle, straw in the stalls
  for (let i = 0; i < N; i++) { const a = x0 + i * SW, b = a + SW; M.ink(0x7c766a, SURF.stone, 0.1).quad([a, 0.01, zs], [b, 0.01, zs], [b, 0.01, -d], [a, 0.01, -d]); M.ink(C.straw, SURF.thatch, 0.16).quad([a, 0.03, d - t], [b, 0.03, d - t], [b, 0.03, zs], [a, 0.03, zs]); }
  // nine stalls: partitions of boards with a tall post at the aisle, a manger and a hay rack on the back wall, a ring,
  // a half door folded back, and a tag on the post (nothing written on it)
  for (let i = 0; i <= N; i++) {
    const x = x0 + i * SW;
    if (i > 0 && i < N) { M.ink(0x5e452c, SURF.wood, 0.1).box(x, 0.75, (zs + d - t) / 2, 0.05, 0.75, deep / 2); M.ink(C.timber, SURF.wood).box(x, 1.52, (zs + d - t) / 2, 0.07, 0.04, deep / 2); B(x, (zs + d - t) / 2, 0.07, deep / 2, -1, 1.56); }
    M.ink(C.timber, SURF.wood, 0.06).box(x, LOFT / 2, zs, 0.1, LOFT / 2, 0.1); if (i > 0 && i < N) { const q = P(x, zs); zone.circle(q[0], q[1], 0.13, F - 1, F + LOFT); }
    if (i < N) {
      const mx = x + SW / 2;
      M.ink(0x5e452c, SURF.wood, 0.1).box(x + 0.09, 0.66, zs + 0.72, 0.035, 0.56, 0.62); M.ink(C.iron).box(x + 0.13, 0.9, zs + 0.3, 0.012, 0.05, 0.05);
      M.ink(C.wood, SURF.wood).box(mx, 0.85, d - t - 0.3, 0.9, 0.16, 0.28); M.ink(C.woodD, SURF.wood).box(mx - 0.8, 0.35, d - t - 0.3, 0.05, 0.35, 0.05).box(mx + 0.8, 0.35, d - t - 0.3, 0.05, 0.35, 0.05); M.ink(C.hay, SURF.thatch, 0.16).box(mx, 1.0, d - t - 0.3, 0.8, 0.04, 0.2);
      B(mx, d - t - 0.3, 0.9, 0.28, -1, 1.02);
      M.ink(C.woodD, SURF.wood); for (let k = -4; k <= 4; k++) M.quad([mx + k * 0.16 + 0.02, 1.5, d - t - 0.04], [mx + k * 0.16 - 0.02, 1.5, d - t - 0.04], [mx + k * 0.16 - 0.02, 2.2, d - t - 0.42], [mx + k * 0.16 + 0.02, 2.2, d - t - 0.42]);
      M.box(mx, 2.2, d - t - 0.42, 0.72, 0.03, 0.03); M.ink(C.hay, SURF.thatch, 0.16).box(mx, 1.9, d - t - 0.16, 0.6, 0.3, 0.1);
      M.ink(C.iron).box(mx + 1.2, 1.3, d - t - 0.03, 0.05, 0.05, 0.012);
      M.ink(0xcfc4a4, SURF.plain, 0.05).box(x + SW - 0.1, 1.75, zs - 0.11, 0.07, 0.05, 0.008, 0, 1);
      const q = P(mx, zs + deep / 2 + 0.1); STALLS.push({ id: 'wick-stall:' + i, x: q[0], y: F, z: q[1], yaw: -Math.PI / 2, zone: 'deepwood', door: P(mx, zs - 0.6), wide: SW - 0.14, deep });
    }
  }
  // the hay loft over the stalls: boards on the stall posts, bales and loose hay, a ladder at the north end
  M.ink(0x5a4228, SURF.wood, 0.1).box(0, LOFT + 0.04, (zs + d - t) / 2, w - t, 0.05, deep / 2 + 0.1); M.ink(C.timber, SURF.wood, 0.06).box(0, LOFT - 0.08, zs, w - t, 0.09, 0.08);
  { const R = rng('wick:loft'); for (let i = 0; i < 26; i++) { const lx = R.range(-w + 1.2, w - 1.6), lz = R.range(zs + 0.5, d - t - 0.5), tier = R() < 0.3 ? 1 : 0; M.at(h.x, F, h.z, h.yaw).ink(C.hay, SURF.thatch, 0.16).box(lx, LOFT + 0.39 + tier * 0.58, lz, 0.55, 0.3, 0.32, R.range(0, 3)); }
    M.at(h.x, F, h.z, h.yaw).ink(C.hay, SURF.thatch, 0.18).box(-w + 3, LOFT + 0.5, 1.6, 1.8, 0.42, 1.2).box(6, LOFT + 0.36, 1.9, 2.4, 0.28, 1.0); }
  M.ink(C.woodD, SURF.wood).quad([w - t - 0.9, 0, zs - 0.75], [w - t - 0.82, 0, zs - 0.75], [w - t - 0.82, LOFT + 0.9, zs - 0.05], [w - t - 0.9, LOFT + 0.9, zs - 0.05]).quad([w - t - 0.4, 0, zs - 0.75], [w - t - 0.32, 0, zs - 0.75], [w - t - 0.32, LOFT + 0.9, zs - 0.05], [w - t - 0.4, LOFT + 0.9, zs - 0.05]);
  for (let i = 1; i < 10; i++) { const k = i / 10.5; M.box(w - t - 0.61, k * (LOFT + 0.9), zs - 0.75 + k * 0.7, 0.26, 0.022, 0.022); }
  /* in the aisle: a barrow of muck, buckets, a saddle rail, forks against a post, two lanterns under the beam */
  M.ink(C.wood, SURF.wood).box(-w + 1.5, 1.1, -0.3, 0.05, 0.05, 1.1).box(-w + 1.5, 0.55, -1.3, 0.05, 0.55, 0.05).box(-w + 1.5, 0.55, 0.7, 0.05, 0.55, 0.05); for (const lz of [-0.9, -0.1]) M.ink(0x6a3a22, SURF.cloth, 0.08).box(-w + 1.5, 1.24, lz, 0.2, 0.1, 0.24);
  B(-w + 1.5, -0.3, 0.2, 1.1, -1, 1.3);
  for (const [lx, lz] of [[-3.3, -2.6], [5.9, -2.5], [9.2, -2.9]]) { M.ink(C.wood, SURF.wood).drum(lx, 0, lz, 0.15, 0.18, 0.3, 8, false); M.ink(C.iron).drum(lx, 0.12, lz, 0.17, 0.172, 0.03, 8, false); }
  for (const lx of [-6.2, 6.2]) { M.ink(C.iron).box(lx, sH - 0.3, -d + 0.5, 0.012, 0.16, 0.012); lantern(M, out, lx, sH - 0.6, -d + 0.5); }
  M.lit = null;
  // ---- solid as drawn
  B(0, d - t / 2, w, t / 2, -under - 1, sH); B(-w + t / 2, 0, t / 2, d, -under - 1, sH); B(w - t / 2, 0, t / 2, d, -under - 1, sH);
  zone.floor(h.x, h.z, w, d + 1.7, h.yaw, (lx, lz) => F - Math.max(0, -d - lz) * 0.55);   /* its floor, and a cobbled sill down to the yard along its whole front */
  B(0, (zs + d - t) / 2, w - t, deep / 2 + 0.1, LOFT - 0.05, LOFT + 0.08); { const q = P(0, (zs + d - t) / 2); zone.floor(q[0], q[1], w - t, deep / 2 + 0.1, h.yaw, F + LOFT + 0.09, true); }
  zone.floor(h.x, h.z, RW, RD, h.yaw, (lx, lz) => F + ry + RR * (1 - Math.abs(lz) / RD), true); roofSolid(zone, h, F + ry, RW, RD, RR);
  M.at(0, 0, 0).ink(0x7c766a, SURF.stone, 0.1);
  for (let i = 0, n = 10; i < n; i++) { const p0 = P(-w + (2 * w) * i / n, -d), p1 = P(-w + (2 * w) * (i + 1) / n, -d), p2 = P(-w + (2 * w) * (i + 1) / n, -d - 1.7), p3 = P(-w + (2 * w) * i / n, -d - 1.7); M.quad([p0[0], F + 0.01, p0[1]], [p1[0], F + 0.01, p1[1]], [p2[0], F - 0.93, p2[1]], [p3[0], F - 0.93, p3[1]]); }
  AT.stable = { aisle: P(0, -1.9), south: P(-w + 2.2, -1.9), F };
  return { F, P };
}

/* ---- the mill's wheel: built about its own axle, which lies along x, so that it is turned by one number */
function wheel(r, wide) {
  const M = new Mesher(34807), hw = wide / 2, N = 16, A = (i) => i / N * Math.PI * 2, pt = (x, rad, a) => [x, Math.cos(a) * rad, Math.sin(a) * rad];
  M.at(0, 0, 0);
  for (const sx of [-1, 1]) {
    const xa = sx * hw, xb = sx * (hw - 0.09);
    for (let i = 0; i < N; i++) {
      const a0 = A(i), a1 = A(i + 1);
      for (const [r0, r1] of [[r - 0.26, r], [r * 0.52, r * 0.52 + 0.12]]) {
        M.ink(0x4a3624, SURF.wood, 0.1);
        const q = [pt(xa, r0, a0), pt(xa, r1, a0), pt(xa, r1, a1), pt(xa, r0, a1)], p = [pt(xb, r0, a0), pt(xb, r1, a0), pt(xb, r1, a1), pt(xb, r0, a1)];
        M.quad(q[0], q[3], q[2], q[1]); M.quad(q[0], q[1], q[2], q[3]); M.quad(p[0], p[1], p[2], p[3]); M.quad(p[0], p[3], p[2], p[1]);
        M.quad(pt(xa, r1, a0), pt(xb, r1, a0), pt(xb, r1, a1), pt(xa, r1, a1)); M.quad(pt(xb, r1, a0), pt(xa, r1, a0), pt(xa, r1, a1), pt(xb, r1, a1));
        M.quad(pt(xa, r0, a0), pt(xb, r0, a0), pt(xb, r0, a1), pt(xa, r0, a1)); M.quad(pt(xb, r0, a0), pt(xa, r0, a0), pt(xa, r0, a1), pt(xb, r0, a1));
      }
    }
    /* eight spokes a side, each a bar seen from both faces */
    M.ink(0x3a2a1c, SURF.wood, 0.08);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.07, x = sx * (hw - 0.045);
      const P4 = [[x, c * 0.2 - s * e, s * 0.2 + c * e], [x, c * (r - 0.2) - s * e, s * (r - 0.2) + c * e], [x, c * (r - 0.2) + s * e, s * (r - 0.2) - c * e], [x, c * 0.2 + s * e, s * 0.2 - c * e]];
      M.quad(P4[0], P4[1], P4[2], P4[3]); M.quad(P4[3], P4[2], P4[1], P4[0]); }
  }
  /* the floats: sixteen boards across the rim, each seen from both faces, dark with wet */
  for (let i = 0; i < N; i++) { const a = A(i + 0.5); M.ink(0x3c3024, SURF.wood, 0.12); M.quad(pt(-hw, r - 0.62, a), pt(hw, r - 0.62, a), pt(hw, r + 0.14, a), pt(-hw, r + 0.14, a)); M.quad(pt(hw, r - 0.62, a), pt(-hw, r - 0.62, a), pt(-hw, r + 0.14, a), pt(hw, r + 0.14, a)); }
  M.ink(0x3a2a1c, SURF.wood, 0.08).log(0, 0, 0, 0.3, hw + 0.12, 8); M.ink(C.iron).log(0, 0, 0, 0.32, 0.05, 8);
  const mesh = M.mesh('hearthwick:wheel'); mesh.frustumCulled = false; return mesh;
}
function mill(M, g, zone, out, water) {
  const h = MILLH, P = frame(h), front = P(0, -h.d - 1.2);
  h.floor = heightAt(front[0], front[1]) + 0.25;
  h.sink = 6;   /* its footing goes down the bank to the brook's bed */
  const B = house(M, zone, h, out), F = B.F, bx = h.x - h.d;   /* its west wall, over the brook */
  /* where the brook runs past it, and how high its water lies */
  let wx = bx - 2.1; { let best = 1e9; for (let x = bx - 6; x <= bx - 0.5; x += 0.1) { const y = heightAt(x, h.z); if (y < best) { best = y; wx = x; } } }
  const lv = water(wx, h.z), level = lv > -1e8 ? lv : heightAt(wx, h.z) + 0.4, r = 3.4, wide = 1.5, ay = level + r - 0.36;
  const wm = wheel(r, wide); wm.matrixAutoUpdate = false; g.add(wm);
  let ang = 0, last = -1;
  const place = () => { wm.matrix.makeRotationX(ang).setPosition(wx, ay, h.z); wm.matrixWorld.copy(wm.matrix); };
  place();
  /* turned as it is drawn, by the clock: nothing reads where it has got to */
  wm.onBeforeRender = () => { const t = U.uTime.value, dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t; if (MILL.turning) { ang -= dt * MILL.speed; place(); } };
  MILL.wheel = { x: wx, y: ay, z: h.z, r, mesh: wm, angle: () => ang };
  /* the axle from the wheel into the mill's wall, a pier of stone on the far bank for its other end, and a board over it */
  M.at(0, 0, 0).ink(0x3a2a1c, SURF.wood, 0.08).log((wx + bx) / 2 + 0.4, ay, h.z, 0.2, (bx - wx) / 2 + 0.5, 8).log(wx - wide / 2 - 0.55, ay, h.z, 0.2, 0.5, 8);
  const px = wx - wide / 2 - 1.0, py = heightAt(px, h.z);
  M.ink(C.stone, SURF.stone, 0.1).box(px, (py - 0.8 + ay) / 2 - 0.1, h.z, 0.45, (ay - py + 0.8) / 2 - 0.1, 0.6, 0, 0.82); M.ink(C.stoneD, SURF.stone).box(px, ay - 0.18, h.z, 0.5, 0.06, 0.66);
  zone.box(px, h.z, 0.45, 0.6, 0, py - 2, ay - 0.1);
  zone.box(wx, h.z, wide / 2 + 0.05, r + 0.1, 0, level - 2, ay + r + 0.1);
  /* an arch of dark in the wall where the axle goes in, and a hatch over the wheel */
  M.ink(0x0c0a08, 0, 0.02).box(bx - 0.03, ay, h.z, 0.02, 0.55, 0.6, 0, 1); M.ink(C.woodD, SURF.wood).box(bx - 0.05, F + 1.45, h.z, 0.04, 0.55, 0.45);
  out.smokes.push({ x: wx, y: level + 0.3, z: h.z + r * 0.7, k: 0.25, s: 0.4, mist: true });
  /* by its door: sacks on a cart, a worn stone leant on the wall, a hoist beam over the door */
  const q = P(-2.8, -h.d - 3.4); cart(M, zone, q[0], q[1], h.yaw + 0.3, 'sacks');
  M.at(h.x, F, h.z, h.yaw).ink(0x8f887c, SURF.stone, 0.08).log(-2.6, 0.62, -h.d - 0.22, 0.62, 0.11, 14, Math.PI / 2 + 0.16); M.ink(C.iron).log(-2.6, 0.62, -h.d - 0.34, 0.1, 0.02, 6, Math.PI / 2 + 0.16);
  { const s = P(-2.6, -h.d - 0.25); zone.box(s[0], s[1], 0.62, 0.16, h.yaw, F - 1, F + 1.25); }
  M.ink(C.timber, SURF.wood).box(B.dx, B.top - 0.3, -B.D - 0.6, 0.07, 0.07, 0.7); M.ink(C.iron).box(B.dx, B.top - 0.7, -B.D - 1.15, 0.012, 0.35, 0.012);
  for (const [lx, lz] of [[3.6, -h.d - 0.6], [3.0, -h.d - 0.55]]) { M.ink(0xc2b48e, SURF.cloth, 0.1).box(lx, 0.25, lz, 0.26, 0.3, 0.2, lx); }
  AT.millDoor = P(B.dx, -h.d - 2);
}

function smithy(M, zone, out) {
  const h = SMITHY, B = house(M, zone, h, out), { F, P, w, d } = B, fx = w - 1.5, zp = -d - 3.7;
  M.at(h.x, F, h.z, h.yaw);
  /* the forge's lean-to on the front: three posts, a beam, a roof of tile off the wall, open on three sides */
  M.ink(C.timber, SURF.wood, 0.06); for (const lx of [-3.2, -0.6, 1.9, w]) { M.box(lx, 1.2, zp, 0.11, 1.2, 0.11); const q = P(lx, zp); zone.circle(q[0], q[1], 0.14, F - 2, F + 2.5); }
  M.box((w - 3.2) / 2, 2.38, zp, (w + 3.2) / 2 + 0.2, 0.1, 0.1); for (const lx of [-3.2, w]) M.box(lx, 2.86, (zp - d) / 2, 0.07, 0.07, (-d - zp) / 2);   /* the beam on the posts, a rafter at each end */
  pent(M, [w + 0.5, 2.5, zp - 0.5], [-3.4, 2.5, zp - 0.5], [-3.4, 3.35, -d], [w + 0.5, 3.35, -d], C.tile[2]);
  { const hx = (w + 3.9) / 2, hz = (-d - zp + 0.5) / 2, q = P((w - 2.9) / 2, (zp - 0.5 - d) / 2); zone.floor(q[0], q[1], hx, hz, h.yaw, (lx, lz) => F + 2.52 + 0.85 * (lz + hz) / (2 * hz), true); zone.box(q[0], q[1], hx, hz, h.yaw, F + 2.3, F + 2.48); }   /* it holds one who lands on it, and stops a head from under */
  /* the hearth: a block of stone waist high with the fire on it, a hood, and the stack up through the lean-to's roof */
  const ctop = B.top + B.rise + 0.9;
  M.ink(C.stoneD, SURF.stone, 0.1).box(fx, 0.5 - 0.4, -d - 1.15, 1.05, 0.5 + 0.4, 0.8).box(fx, 2.25, -d - 0.5, 0.9, 0.55, 0.5).box(fx, (ctop + 2.8) / 2, -d - 0.42, 0.5, (ctop - 2.8) / 2, 0.42, 0, 1); M.ink(C.stone, SURF.stone).box(fx, ctop + 0.06, -d - 0.42, 0.58, 0.07, 0.5);
  M.ink(0x1a1512, 0, 0.05).box(fx, 1.02, -d - 1.15, 0.85, 0.03, 0.62, 0, 1); M.ink(0xff7020, SURF.ember, 0).box(fx, 1.06, -d - 1.1, 0.5, 0.04, 0.36, 0, 1);
  { const q = P(fx, -d - 1.15); zone.box(q[0], q[1], 1.05, 0.8, h.yaw, F - 2, F + 1.05); out.fires.push({ x: q[0], y: F + 1.25, z: q[1], r: 0.7, forge: true }); const s = P(fx, -d - 0.42); out.smokes.push({ x: s[0], y: F + ctop + 0.5, z: s[1], k: 2 }); out.plumes.push({ x: s[0], y: F + ctop + 0.3, z: s[1], s: 1.5, dark: 1 }); zone.box(s[0], s[1], 0.9, 0.5, h.yaw, F + 1.7, F + ctop); zone.floor(s[0], s[1], 0.9, 0.5, h.yaw, F + ctop + 0.02, true); }
  /* the bellows beside it, the anvil on its stump, the quench trough, tongs and hammers on a rail, a heap of charcoal */
  M.ink(0x5a3a26, SURF.cloth, 0.08).box(fx - 1.55, 0.95, -d - 0.9, 0.45, 0.14, 0.3); M.ink(C.woodD, SURF.wood).box(fx - 1.55, 0.5, -d - 0.9, 0.06, 0.5, 0.06);
  M.ink(0x4a3a2a, SURF.wood, 0.08).drum(0.2, -0.3, -d - 2.3, 0.33, 0.3, 0.86, 9); M.ink(0x3a3a3e, 0, 0.05).box(0.2, 0.6, -d - 2.3, 0.28, 0.03, 0.16).box(0.2, 0.7, -d - 2.3, 0.2, 0.08, 0.1).box(0.24, 0.82, -d - 2.3, 0.29, 0.05, 0.14).box(-0.16, 0.835, -d - 2.3, 0.1, 0.035, 0.075);
  { const q = P(0.2, -d - 2.3); zone.circle(q[0], q[1], 0.35, F - 2, F + 0.86); }
  M.ink(C.wood, SURF.wood).box(-1.4, 0.3 - 0.2, -d - 1.1, 0.34, 0.3 + 0.2, 0.9); M.ink(0x1a2a30, 0, 0.03).box(-1.4, 0.58, -d - 1.1, 0.27, 0.02, 0.82, 0, 1); { const q = P(-1.4, -d - 1.1); zone.box(q[0], q[1], 0.34, 0.9, h.yaw, F - 2, F + 0.6); }
  M.ink(C.wood, SURF.wood).box(-0.2, 1.55, -d - 0.1, 1.0, 0.04, 0.04); M.ink(0x9a9ea6, 0, 0.05); for (const [lx, l] of [[-1.0, 0.5], [-0.6, 0.42], [-0.2, 0.55], [0.3, 0.46]]) M.box(lx, 1.55 - l / 2, -d - 0.16, 0.025, l / 2, 0.012);
  M.ink(0x1c1a18, 0, 0.2).drum(w - 0.4, -0.2, -d - 2.6, 0.75, 0.1, 0.75, 7, false);
  M.ink(0x6e675c, SURF.stone, 0.08).log(-2.6, 0.55, -d - 2.9, 0.42, 0.07, 12, Math.PI / 2); M.ink(C.woodD, SURF.wood).box(-2.6, 0.26, -d - 2.9, 0.3, 0.26, 0.05); { const q = P(-2.6, -d - 2.9); zone.box(q[0], q[1], 0.32, 0.42, h.yaw, F - 2, F + 0.98); }
  /* horseshoes on the door post, a sign of one over the lean-to */
  M.ink(0x8a8e96, 0, 0.05); for (let i = 0; i < 3; i++) M.box(h.door + 0.72, 1.2 + i * 0.25, -d - 0.14, 0.06, 0.07, 0.012);
  /* the porch's floor (Session 3509): a slab of stone a step high under the whole lean-to and the things that stand by it,
     kerbed, with a step down to the road along its front. It has sides and it is solid; the ground under it is level */
  { const x0 = -3.5, x1 = w + 0.7, z0 = zp - 0.55, mx = (x0 + x1) / 2, hx = (x1 - x0) / 2, mz = (z0 - d) / 2, hz = (-d - z0) / 2;
    M.ink(C.stoneD, SURF.stone, 0.1).box(mx, -0.45, mz, hx, 0.44, hz, 0, 0.85, 1); M.ink(0x4a4038, SURF.plain, 0.15).box(mx, 0.0, mz, hx - 0.22, 0.012, hz - 0.22, 0, 1);
    M.ink(C.stone, SURF.slab, 0.08).box(mx, -0.5, z0 - 0.34, hx, 0.41, 0.34, 0, 0.9).box(x0 - 0.34, -0.5, mz - 0.17, 0.34, 0.41, hz + 0.17, 0, 0.9).box(x1 + 0.34, -0.5, mz - 0.17, 0.34, 0.41, hz + 0.17, 0, 0.9);
    const q = P(mx, mz); zone.floor(q[0], q[1], hx, hz, h.yaw, F + 0.012);
    const f = P(mx, mz - 0.17); zone.floor(f[0], f[1], hx + 0.68, hz + 0.51, h.yaw, F - 0.09); }
  AT.smithy = P(-0.6, zp - 1.4);
}

function trader(M, zone, out) {
  const h = TRADER, B = house(M, zone, h, out), { F, P, d } = B, cx = 1.9, hw = 1.45;
  M.at(h.x, F, h.z, h.yaw);
  /* the counter: a wide opening shut by two leaves of painted boards, a shelf on brackets, a pent of tile over it */
  M.ink(C.timber, SURF.wood).box(cx, 2.12, -d - 0.04, hw + 0.12, 0.08, 0.08).box(cx - hw - 0.06, 1.5, -d - 0.04, 0.07, 0.6, 0.08).box(cx + hw + 0.06, 1.5, -d - 0.04, 0.07, 0.6, 0.08);
  for (const s of [-1, 1]) { M.ink(0x2f4638, SURF.wood, 0.07).box(cx + s * hw / 2, 1.5, -d - 0.06, hw / 2 - 0.02, 0.55, 0.035, 0, 0.9); M.ink(C.iron).box(cx + s * hw / 2, 1.82, -d - 0.105, hw / 2 - 0.05, 0.03, 0.008).box(cx + s * hw / 2, 1.2, -d - 0.105, hw / 2 - 0.05, 0.03, 0.008); }
  M.ink(C.iron).box(cx, 1.5, -d - 0.11, 0.05, 0.07, 0.015);
  M.ink(C.wood, SURF.wood).box(cx, 0.92, -d - 0.3, hw + 0.15, 0.04, 0.3); M.ink(C.woodD, SURF.wood); for (const s of [-1, 1]) M.quad([cx + s * hw, 0.4, -d - 0.02], [cx + s * hw, 0.9, -d - 0.55], [cx + s * hw, 0.9, -d - 0.02], [cx + s * hw, 0.9, -d - 0.02]).quad([cx + s * hw, 0.9, -d - 0.55], [cx + s * hw, 0.4, -d - 0.02], [cx + s * hw, 0.9, -d - 0.02], [cx + s * hw, 0.9, -d - 0.02]);
  { const q = P(cx, -d - 0.3); zone.box(q[0], q[1], hw + 0.15, 0.3, h.yaw, F + 0.5, F + 0.96); }
  pent(M, [cx + hw + 0.4, 2.35, -d - 1.15], [cx - hw - 0.4, 2.35, -d - 1.15], [cx - hw - 0.4, 2.68, -d], [cx + hw + 0.4, 2.68, -d], C.tile[2]);
  /* the sign on its bracket: a pair of scales, gilt on dark green */
  M.ink(C.iron).box(-1.2, 3.4, -B.D - 0.5, 0.025, 0.025, 0.5); M.ink(0x243a2c, SURF.wood, 0.04).box(-1.2, 2.95, -B.D - 0.6, 0.03, 0.34, 0.36); M.ink(C.gilt, SURF.plain, 0.04);
  for (const s of [-1, 1]) { const x = -1.2 + s * 0.038; M.box(x, 3.1, -B.D - 0.6, 0.005, 0.02, 0.24).box(x, 2.98, -B.D - 0.6, 0.005, 0.14, 0.02).box(x, 2.86, -B.D - 0.8, 0.005, 0.025, 0.09).box(x, 2.86, -B.D - 0.4, 0.005, 0.025, 0.09); }
  /* crates, casks and a bolt of cloth by the door */
  for (const [lx, lz, s, y] of [[-0.6, -d - 0.7, 0.42, 0], [-0.7, -d - 0.72, 0.3, 0.84], [4.2, -d - 0.75, 0.38, 0]]) { const q = P(lx, lz); crate(M, zone, q[0], q[1], s, h.yaw + lx, heightAt(q[0], q[1]) + y); }
  { const q = P(-4.3, -d - 0.7); barrel(M, zone, q[0], q[1], 0.95); const r = P(3.3, -d - 1.0); barrel(M, zone, r[0], r[1], 0.8); }
  AT.trader = P(cx, -d - 1.7);
}

/* the market cross where the road widens: three steps, a shaft, a lantern head under a little roof of stone */
function cross(M, zone, out) {
  const { x, z } = CROSS, y = heightAt(x, z) - 0.15;
  M.at(x, y, z, Math.PI / 8).ink(C.stone, SURF.stone, 0.1).drum(0, 0, 0, 2.1, 2.1, 0.32, 8, true).drum(0, 0.32, 0, 1.55, 1.55, 0.3, 8, true).drum(0, 0.62, 0, 1.0, 1.0, 0.3, 8, true);
  M.ink(0xb8ad92, SURF.block, 0.06).drum(0, 0.92, 0, 0.34, 0.27, 0.5, 8, true).drum(0, 1.42, 0, 0.2, 0.16, 2.5, 8, true).drum(0, 3.92, 0, 0.3, 0.36, 0.16, 8, true);
  M.ink(C.stone, SURF.stone, 0.1); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; M.box(Math.cos(a) * 0.26, 4.4, Math.sin(a) * 0.26, 0.05, 0.34, 0.05, -a); }
  M.ink(0xffb060, SURF.ember, 0).box(0, 4.36, 0, 0.11, 0.2, 0.11, 0, 1); M.ink(C.stoneD, SURF.stone, 0.1).drum(0, 4.74, 0, 0.5, 0.0, 0.5, 4, false);
  out.lamps.push({ x, y: y + 4.36, z, big: true });
  zone.circle(x, z, 2.05, y - 1, y + 0.32); zone.circle(x, z, 1.5, y - 1, y + 0.62); zone.circle(x, z, 0.95, y - 1, y + 0.92); zone.circle(x, z, 0.3, y - 1, y + 5.2);
  for (const [r, top] of [[2.05, 0.32], [1.5, 0.62], [0.95, 0.92]]) zone.floor(x, z, r * 0.92, r * 0.92, 0, y + top);
}

/* the yard between the inn and the stable: a well with a roof of tile, a long trough, a gateway on the road, low walls */
function yard(M, zone, out) {
  const { x, z } = WELL, y = heightAt(x, z);
  M.at(x, y, z).ink(C.stone, SURF.stone, 0.12).drum(0, -0.5, 0, 1.1, 1.05, 1.4, 12, false); M.ink(0x15181c).drum(0, 0.82, 0, 0.8, 0.8, 0.02, 12, true); M.ink(C.stoneD, SURF.stone).drum(0, 0.84, 0, 1.14, 1.08, 0.08, 12, false);
  M.ink(C.timber, SURF.wood).box(-1.0, 1.55, 0, 0.09, 1.55, 0.09).box(1.0, 1.55, 0, 0.09, 1.55, 0.09).log(0, 2.35, 0, 0.08, 1.05, 6); M.ink(C.tile[1], SURF.thatch, 0.12).roof(0, 2.9, 0, 1.5, 0.95, 0.85, 0, C.tileEnd);
  M.ink(C.wood, SURF.wood).drum(0.25, 0.9, 0.3, 0.16, 0.19, 0.3, 8, false); zone.circle(x, z, 1.2, y - 1, y + 1.0); zone.floor(x, z, 0.85, 0.85, 0, y + 0.86, true); zone.floor(x, z, 1.5, 0.95, 0, (lx, lz) => y + 2.9 + 0.85 * (1 - Math.abs(lz) / 0.95), true);
  { const tx = x + 3.4, tz = z - 1.2, ty = heightAt(tx, tz); M.at(tx, ty, tz, 0.2).ink(C.stoneD, SURF.stone, 0.1).box(0, 0.25, 0, 1.5, 0.3, 0.42); M.ink(0x1a2a30, 0, 0.03).box(0, 0.54, 0, 1.38, 0.02, 0.32, 0, 1); zone.box(tx, tz, 1.5, 0.42, 0.2, ty - 1, ty + 0.56); }
  /* the gateway on the road: two tall posts, a beam, a lantern hung from it */
  const gz = 382.2, ga = 352.6, gb = 359.4;
  for (const gx of [ga, gb]) { const gy = heightAt(gx, gz); M.at(gx, gy, gz).ink(C.timber, SURF.wood, 0.06).box(0, 1.85, 0, 0.14, 1.95, 0.14); M.ink(C.stoneD, SURF.stone).box(0, 0.12, 0, 0.24, 0.16, 0.24); zone.circle(gx, gz, 0.2, gy - 1, gy + 3.8); }
  { const gy = Math.max(heightAt(ga, gz), heightAt(gb, gz)); M.at((ga + gb) / 2, gy, gz).ink(C.timber, SURF.wood, 0.06).box(0, 3.72, 0, (gb - ga) / 2 + 0.35, 0.12, 0.12); M.ink(C.iron).box(0, 3.4, 0, 0.012, 0.2, 0.012); lantern(M, out, 0, 3.05, 0, true); }
  stoneWall(M, zone, 348.2, gz, ga - 0.3, gz, 1.1); stoneWall(M, zone, gb + 0.3, gz, 364.4, gz, 1.1);
  /* its north end: a low wall with the way out to the paddock, a stack of hay, a cart, a midden */
  stoneWall(M, zone, 347.6, 355.4, 364.4, 355.4, 1.0, [5.2, 9.4]);
  cart(M, zone, 361.5, 358.6, 2.2, 'hay');
  for (const [bx, bz, yw, up] of [[349.4, 357.2, 0.1, 0], [350.6, 357.3, 0.2, 0], [349.9, 357.25, 0.15, 0.6], [349.3, 358.0, 1.6, 0]]) bale(M, zone, bx, bz, yw, heightAt(bx, bz) + up, up === 0);
  barrel(M, zone, 363.6, 380.6); barrel(M, zone, 362.8, 381.0, 0.85); crate(M, zone, 349.2, 381.0, 0.4, 0.3);
  /* hitching rails along the inn's east wall */
  for (const hz of [363.5, 359.5]) { const hx = 348.6, hy = heightAt(hx, hz); M.at(hx, hy, hz).ink(C.woodD, SURF.wood).box(0, 0.55, -1.2, 0.06, 0.55, 0.06).box(0, 0.55, 1.2, 0.06, 0.55, 0.06).box(0, 1.05, 0, 0.05, 0.05, 1.35); zone.box(hx, hz, 0.08, 1.35, 0, hy - 1, hy + 1.12); }
}

/* the clapper bridge beside the ford: three slabs on two piers, a stride wide */
function bridge(M, zone, water) {
  const { x, z, half } = BRIDGE, lv = water(x, z), y = (lv > -1e8 ? lv : heightAt(x, z) + 0.4) + 0.78;
  M.at(0, 0, 0);
  for (const [cx, hl] of [[x - 2.35, 1.2], [x, 1.2], [x + 2.35, 1.2]]) M.ink(0x8e8a80, SURF.slab, 0.08).box(cx, y - 0.11, z, hl, 0.11, 0.72, 0, 0.9);
  for (const cx of [x - 1.18, x + 1.18]) M.ink(C.stoneD, SURF.stone, 0.1).box(cx, y - 0.9, z, 0.3, 0.68, 0.6, 0, 0.8);
  zone.floor(x, z, half, 0.72, 0, y); zone.box(x, z, half, 0.72, 0, y - 1.7, y - 0.03);
  BRIDGE.y = y;
}

/* the paddock by the brook: posts and three rails, a gate on the lane from the yard, a trough, a field shelter */
function paddock(M, zone) {
  const { x, z, hx, hz } = PADDOCK, o = { every: 2.4, h: 1.3, rails: [0.4, 0.8, 1.15] };
  fence(M, zone, x - hx, z - hz, x + hx, z - hz, o); fence(M, zone, x + hx, z - hz, x + hx, z + hz, o); fence(M, zone, x - hx, z + hz, x - hx, z - hz, o);
  fence(M, zone, x + hx, z + hz, x - hx, z + hz, { ...o, gap: [5.5, 9.5] });
  /* the gate, standing open */
  { const gx = x + hx - 5.5, gz = z + hz, gy = heightAt(gx, gz); M.at(gx, gy, gz, 1.1).ink(C.wood, SURF.wood, 0.1); for (const r of [0.3, 0.6, 0.9, 1.2]) M.box(-1.7, r, 0, 1.7, 0.035, 0.03); M.box(-0.05, 0.75, 0, 0.04, 0.6, 0.035).box(-3.35, 0.75, 0, 0.04, 0.6, 0.035); M.quad([-0.05, 0.3, 0.03], [-3.35, 1.2, 0.03], [-3.35, 1.28, 0.03], [-0.05, 0.38, 0.03]).quad([-3.35, 1.2, -0.03], [-0.05, 0.3, -0.03], [-0.05, 0.38, -0.03], [-3.35, 1.28, -0.03]); }
  { const tx = x + 6, tz = z - hz + 1.2, ty = heightAt(tx, tz); M.at(tx, ty, tz).ink(C.wood, SURF.wood).box(0, 0.28, 0, 1.2, 0.26, 0.35); M.ink(0x1a2a30, 0, 0.03).box(0, 0.53, 0, 1.1, 0.02, 0.27, 0, 1); zone.box(tx, tz, 1.2, 0.35, 0, ty - 1, ty + 0.56); }
  /* the shelter: three walls of boards and a roof of one pitch, open to the south */
  { const sx = x - 7, sz = z - hz + 2.6, sy = Math.max(heightAt(sx - 2.6, sz), heightAt(sx + 2.6, sz), heightAt(sx, sz)) + 0.05; M.at(sx, sy, sz).ink(C.board, SURF.wood, 0.1).box(0, 1.05 - 0.3, -1.5, 2.6, 1.05 + 0.3, 0.05).box(-2.6, 1.15 - 0.3, 0, 0.05, 1.15 + 0.3, 1.5).box(2.6, 1.15 - 0.3, 0, 0.05, 1.15 + 0.3, 1.5);
    M.ink(C.timber, SURF.wood); for (const s of [-1, 1]) M.box(s * 2.6, 1.3 - 0.3, 1.5, 0.08, 1.3 + 0.3, 0.08);
    pent(M, [-2.9, 2.15, -1.8], [-2.9, 2.75, 1.85], [2.9, 2.75, 1.85], [2.9, 2.15, -1.8], C.tile[3]);
    M.ink(C.straw, SURF.thatch, 0.16).box(0, 0.06, 0, 2.4, 0.06, 1.3);
    zone.box(sx, sz - 1.5, 2.6, 0.08, 0, sy - 1.5, sy + 2.1); zone.box(sx - 2.6, sz, 0.08, 1.5, 0, sy - 1.5, sy + 2.3); zone.box(sx + 2.6, sz, 0.08, 1.5, 0, sy - 1.5, sy + 2.3);
    zone.box(sx, sz, 2.9, 1.85, 0, sy + 2.1, sy + 2.5); zone.floor(sx, sz, 2.9, 1.85, 0, (lx, lz) => sy + 2.45 + lz * 0.165, true); }
}

/* the graveyard on the rise: a low wall, a gap for a gate between two tall stones, cut stones in rows, a yew */
function graveyard(M, zone) {
  const { x, z, hx, hz } = GRAVES, R = rng('wick:graves');
  stoneWall(M, zone, x - hx, z - hz, x + hx, z - hz, 0.9, [hx + 2.2, hx + 4.6]); stoneWall(M, zone, x + hx, z - hz, x + hx, z + hz, 0.9); stoneWall(M, zone, x + hx, z + hz, x - hx, z + hz, 0.9); stoneWall(M, zone, x - hx, z + hz, x - hx, z - hz, 0.9);
  for (const gx of [x + 2.0, x + 4.8]) { const gy = heightAt(gx, z - hz); M.at(gx, gy, z - hz).ink(0xb0a68e, SURF.block, 0.06).box(0, 0.75, 0, 0.26, 0.85, 0.26).drum(0, 1.6, 0, 0.36, 0.0, 0.3, 4, false); zone.circle(gx, z - hz, 0.3, gy - 1, gy + 1.9); }
  /* the stones: cut and lettered once, some leaning, older and lower toward the back; two table tombs */
  let n = 0;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    if (R() < 0.18) continue;
    const sx = x - hx + 2.0 + i * 2.55 + R.range(-0.3, 0.3), sz = z - hz + 3.0 + r * 3.8 + R.range(-0.3, 0.3), sy = heightAt(sx, sz), hh = (0.52 - r * 0.08) * R.range(0.8, 1.15), hw = R.range(0.26, 0.36), yaw = R.range(-0.12, 0.12), lean = R.range(-0.09, 0.09) * (1 + r);
    M.at(sx, sy - 0.1, sz, yaw); M.m.multiply(new THREE.Matrix4().makeRotationX(lean));
    M.ink(R.pick([0x9a968a, 0xa39c8a, 0x8b887e]), SURF.block, 0.08).box(0, hh, 0, hw, hh, 0.07, 0, 0.8).box(0, hh * 2 + 0.06, 0, hw * 0.72, 0.07, 0.07, 0, 1);
    M.ink(0x6e6a60, SURF.plain, 0.05).box(0, hh * 1.25, -0.074, hw * 0.6, hh * 0.42, 0.003, 0, 1);
    zone.box(sx, sz, hw, 0.12, yaw, sy - 1, sy + hh * 2); n++;
  }
  for (const [tx, tz, yw] of [[x - 5.6, z - 4.6, 0.1], [x + 5.4, z + 4.4, -0.2]]) { const ty = heightAt(tx, tz); M.at(tx, ty, tz, yw).ink(0x9a968a, SURF.block, 0.08).box(0, 0.3, 0, 0.5, 0.36, 0.95, 0, 0.8); M.ink(0xa8a394, SURF.slab, 0.06).box(0, 0.7, 0, 0.6, 0.05, 1.05, 0, 1); zone.box(tx, tz, 0.6, 1.05, yw, ty - 1, ty + 0.76); zone.floor(tx, tz, 0.6, 1.05, yw, ty + 0.76, true); }
  /* the yew, old and dark, in the south-west corner */
  { const tx = x - hx + 2.6, tz = z + hz - 2.6, ty = heightAt(tx, tz); M.at(tx, ty, tz).ink(0x3e2c20, SURF.wood, 0.12).drum(0, -0.3, 0, 0.55, 0.36, 2.6, 8, false);
    for (const [ox, oy, oz, r, hgt] of [[0, 1.6, 0, 3.0, 2.6], [0.5, 3.0, 0.3, 2.3, 2.6], [-0.3, 4.3, -0.2, 1.5, 2.4], [1.6, 1.9, -1.0, 1.5, 1.8], [-1.5, 2.2, 1.0, 1.6, 1.9]]) M.ink(R.pick([0x1f3318, 0x24391b, 0x1a2c15]), SURF.plain, 0.25).drum(ox, oy, oz, r, r * 0.15, hgt, 8, true, 0.6, true);
    zone.circle(tx, tz, 0.55, ty - 1, ty + 6.5); }
  /* a bench by the gate, facing the stones */
  bench(M, zone, x + 6.6, z - hz + 1.3, 0);
  GRAVES.count = n;
}

/* the fields' hedges, each with its gap; the rows field has its furrows' greens drawn */
function fields(M, zone) {
  for (const f of FIELDS) {
    const [side, at] = f.gate, x0 = f.x - f.hx, x1 = f.x + f.hx, z0 = f.z - f.hz, z1 = f.z + f.hz, gap = [at, at + 4.4];
    hedge(M, zone, x0, z0, x1, z0, side === 'n' ? gap : null); hedge(M, zone, x1, z0, x1, z1, side === 'e' ? gap : null); hedge(M, zone, x1, z1, x0, z1, side === 's' ? gap : null); hedge(M, zone, x0, z1, x0, z0, side === 'w' ? gap : null);
    /* gate posts at the gap */
    const gz = side === 'n' ? z0 : z1, ga = side === 'n' ? x0 + at : x1 - at, gb = side === 'n' ? ga + 4.4 : ga - 4.4;
    for (const gx of [ga, gb]) { const gy = heightAt(gx, gz); M.at(gx, gy, gz).ink(C.woodD, SURF.wood).box(0, 0.7, 0, 0.1, 0.8, 0.1); zone.circle(gx, gz, 0.14, gy - 1, gy + 1.5); }
    if (f.crop === 'rows') { const R = rng('wick:rows'); for (let r = 0; r < 14; r++) for (let i = 0; i < 26; i++) { if (R() < 0.12) continue; const px = x0 + 2.6 + i * (f.hx * 2 - 5.2) / 25 + R.range(-0.15, 0.15), pz = z0 + 2.6 + r * (f.hz * 2 - 5.2) / 13, py = heightAt(px, pz); M.at(px, py, pz, R.range(0, 3)).ink(R.pick([0x4a6a2a, 0x5a7a34, 0x3f6a3a]), 0, 0.2).box(0, 0.13, 0, 0.2, 0.16, 0.2, 0, 0.6); } }
    if (f.crop === 'grass') { /* a hay rick and a rack in the pasture */ const hy = heightAt(f.x + 8, f.z - 6); M.at(f.x + 8, hy, f.z - 6).ink(C.hay, SURF.thatch, 0.16).drum(0, 0, 0, 1.7, 1.9, 1.5, 10, false).drum(0, 1.5, 0, 1.95, 0.1, 1.5, 10, false); zone.circle(f.x + 8, f.z - 6, 1.8, hy - 1, hy + 2.6); }
  }
}

/* ---- smoke that is seen from a long way off: one ribbon to a chimney, turned to the eye, leant on the wind. The
   particles of fx/fx.js are the smoke close to (they are made only within 150 m); this is what shows from the pass */
const SMOKE_V = /* glsl */`
${HEAD}
attribute vec4 aBase; attribute vec3 aSize;
varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark;
vec3 centre(float s){
  float h = s * aSize.x;
  vec2 w = uWind.xy * (0.3 + 0.7 * uWind.z);
  float drift = pow(s, 1.7) * aSize.x * 0.5;
  vec3 P = aBase.xyz + vec3(w.x * drift, h, w.y * drift);
  float ph = uTime * 0.3 + aBase.w * 6.283;
  P.x += sin(h * 0.19 - ph) * 1.1 * s; P.z += cos(h * 0.15 - ph * 0.8) * 1.1 * s;
  return P;
}
void main(){
  float s = position.y; vec3 P = centre(s), Q = centre(s + 0.04);
  vec3 T = normalize(Q - P), V = cameraPosition - P;
  vec3 side = normalize(cross(T, V));
  P += side * position.x * aSize.y * (0.16 + 0.84 * pow(s, 0.75));
  vUV = vec2(position.x, s); vSeed = aBase.w; vW = P; vDark = aSize.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const SMOKE_F = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uNight;
varying vec2 vUV; varying float vSeed; varying vec3 vW; varying float vDark;
void main(){
  float n = texture2D(noiseTex, vec2(vUV.x * 0.22 + vSeed, vUV.y * 0.8 - uTime * 0.03)).r;
  float n2 = texture2D(noiseTex, vec2(vUV.x * 0.5 + vSeed * 3.1, vUV.y * 2.1 - uTime * 0.07)).g;
  float edge = 1.0 - smoothstep(0.25, 1.0, abs(vUV.x) + (n2 - 0.5) * 0.7);
  float a = edge * smoothstep(0.0, 0.04, vUV.y) * pow(max(1.0 - vUV.y, 0.0), 2.0) * (0.4 + 0.6 * n);
  a *= mix(0.26, 0.36, vDark) * mix(1.0, 0.45, uNight) * smoothstep(3.0, 14.0, distance(cameraPosition, vW));
  if (a < 0.004) discard;
  vec3 lit = min(0.25 * uSunColor + 1.2 * uSkyColor + 0.03, vec3(1.25));
  vec3 c = mix(vec3(0.7, 0.69, 0.68), vec3(0.3, 0.29, 0.28), vDark * 0.7) * (0.8 + 0.3 * n2) * lit;
  gl_FragColor = vec4(applyFog(c, vW), a);
}`;
function plumes(list) {
  const pos = [], base = [], size = [], idx = [], SEG = 14;
  list.forEach((p, k) => {
    const v0 = pos.length / 3, tall = 24 * (0.8 + 0.4 * ((k * 0.618) % 1)) * Math.sqrt(p.s || 1), wide = 1.7 * Math.sqrt(p.s || 1);
    for (let i = 0; i <= SEG; i++) for (const s of [-1, 1]) { pos.push(s, i / SEG, 0); base.push(p.x, p.y, p.z, (k * 0.37) % 1); size.push(tall, wide, p.dark || 0); }
    for (let i = 0; i < SEG; i++) { const a = v0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 4)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ vertexShader: SMOKE_V, fragmentShader: SMOKE_F, uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.matrixAutoUpdate = false; mesh.name = 'hearthwick:smoke';
  return mesh;
}

let ROAD = [], LANDRAW = null;
/* how each pad is walled, where it is not as the rest */
const WALLS = { 'quay-e': { inset: 0.6, noRail: true }, 'quay-w': { inset: 0.6, noRail: true }, millyard: { inset: 0.8 } };
function build(g, zone, water) {
  const M = new Mesher(34800); M.group = g;   /* (what the inn hangs a door and a chest on: world/lodgings.js) */ const out = { smokes: [], fires: [], lamps: [], plumes: [], spots: [], chests: [] };
  STALLS.length = 0; BEDS.length = 0;
  raise(M, zone, plan(LANDRAW, WALLS));
  /* each quay is one level deck: a kerb course along the water, open at the footbridge, and a threshold course where it meets the road */
  { const y = QUAY.e.y, K = (x0, x1, z0, z1, top, o) => block(M, zone, [x0, z0], [x1, z0], [x0, z1], [x1, z1], y - 1.6, y - 1.6, top, top, o);
    for (const [x0, x1, zs] of [[QUAY.e.x - QUAY.e.hx - 0.1, QUAY.e.x - QUAY.e.hx + 0.3, [[QUAY.e.z - QUAY.e.hz, 369.9], [372.1, QUAY.e.z + QUAY.e.hz]]], [QUAY.w.x + QUAY.w.hx - 0.3, QUAY.w.x + QUAY.w.hx + 0.1, [[QUAY.w.z - QUAY.w.hz, 369.9], [372.1, QUAY.w.z + QUAY.w.hz]]]]) for (const [z0, z1] of zs) if (z1 - z0 > 0.3) K(x0, x1, z0, z1, y + 0.26);
    K(QUAY.e.x - QUAY.e.hx, QUAY.e.x + QUAY.e.hx, QUAY.e.z + QUAY.e.hz - 0.25, QUAY.e.z + QUAY.e.hz + 0.3, y + 0.04, { cope: false });
    K(QUAY.w.x - QUAY.w.hx, QUAY.w.x + QUAY.w.hx, QUAY.w.z + QUAY.w.hz - 0.25, QUAY.w.z + QUAY.w.hz + 0.3, y + 0.04, { cope: false }); }   /* the stone that holds the town's ground (Session 3509) */
  inn(M, zone, out); stable(M, zone, out); yard(M, zone, out);
  mill(M, g, zone, out, water); smithy(M, zone, out); trader(M, zone, out);
  for (const h of COTTAGES) { const B = house(M, zone, h, out); garden(M, zone, h, B); const q = B.P(B.dx, -h.d - 1.5); (AT.homes || (AT.homes = {}))[h.id] = { out: q, at: B.P(B.dx, -h.d - 0.5), yaw: h.yaw };
    if (B.R() < 0.7) { const b = B.P(B.cs ? -B.cs * (h.w - 0.6) : h.w - 0.6, -h.d - 0.55); barrel(M, zone, b[0], b[1], 0.9); }
    if (B.R() < 0.6) { const b = B.P(B.dx > 0 ? -h.w * 0.55 : h.w * 0.55, -h.d - 0.75); bench(M, zone, b[0], b[1], h.yaw); } }
  cross(M, zone, out); bridge(M, zone, water); paddock(M, zone); graveyard(M, zone); fields(M, zone);
  /* lamps down the street, casks and a stall's frame by the cross, a cart at the trader's */
  for (const [x, z, yaw] of [[327, 392.2, -1.6], [343.5, 384.2, 1.6], [372, 394.6, -1.6], [384, 386.2, 1.6], [313.5, 381.2, 1.2], [283, 367.6, -2.2], [262, 365.6, 0.9]]) lampPost(M, zone, out, x, z, yaw);
  { const sx = 342.5, sz = 395.6, sy = heightAt(sx, sz); M.at(sx, sy, sz, 0.12).ink(C.woodD, SURF.wood); for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(a * 1.5, 1.1, b * 0.85, 0.05, 1.15, 0.05);
    M.ink(C.wood, SURF.wood).box(0, 0.9, -0.85, 1.6, 0.04, 0.33); M.ink(0x9a4a2a, SURF.cloth).cloth([-1.7, 2.4, 0.95], [1.7, 2.4, 0.95], [1.7, 2.1, -1.4], [-1.7, 2.1, -1.4], 0.15);
    for (let i = 0; i < 6; i++) M.ink([0xb09050, 0x9a4a30, 0x6a7a44, 0xc8b48a, 0x8a5a3a, 0xa8a060][i], 0, 0.15).box(-1.25 + i * 0.5, 1.0, -0.85, 0.13, 0.08, 0.14, i);
    zone.box(sx, sz, 1.65, 1.0, 0.12, sy - 1, sy + 1.0); barrel(M, zone, 345.2, 396.4); crate(M, zone, 340.0, 396.2, 0.4, 0.5); }
  cart(M, zone, 327.4, 397.0, 0.25, 'sacks'); bench(M, zone, 353.6, 396.6, -0.5); bench(M, zone, 347.0, 397.6, 0.4);
  g.add(M.mesh('deepwood:hearthwick')); g.add(plumes(out.plumes));
  /* its people, made once the town stands (actors are not this file's to load first: world/hearthwick-folk.js) */
  import('./hearthwick-folk.js').then((m) => m.spawnWickfolk(AT, zone, ROAD)).catch((e) => { (G.errs || (G.errs = [])).push(String(e)); });
  return out;
}

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js): what is built, the ground painted under it
   (the street's cobbles, the yard, the lanes, the crops), the wood kept off it and three copses added, and its name */
export function hearthwick(def) {
  const build0 = def.build, paint0 = def.paint, forest0 = def.forest;
  ROAD = def.roads.main;
  bound(); shape(def); LANDRAW = (x, z) => def.raw(x, z);
  { const near = ROAD.filter((q) => q.x > 200 && q.x < 460 && q.z > 280); keepStreet((x, z) => near.some((q) => Math.hypot(q.x - x, q.z - z) < 7.6)); }   /* no terrace's wall in the street */   /* the town's footing in the land itself (Session 3509) */
  def.build = (g, zone) => {
    const out = build0(g, zone) || {}, town = build(g, zone, def.water);
    for (const k of ['smokes', 'fires', 'lamps', 'spots', 'chests']) out[k] = [...(out[k] || []), ...town[k]];
    out.hearthwick = { STALLS, BEDS, MILL, AT };
    return out;
  };
  def.paint = (g, T) => {
    paint0(g, T);
    const { X, Z, stroke, disc } = T, rect = (x0, z0, x1, z1, col) => { g.filter = 'none'; g.fillStyle = col; g.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0)); };
    /* crops (blue), and the bare ground of the rows field, the pasture and the paddock: no bush or stone strewn on them */
    for (const f of FIELDS) rect(f.x - f.hx + 1.5, f.z - f.hz + 1.5, f.x + f.hx - 1.5, f.z + f.hz - 1.5, f.crop === 'wheat' ? '#0000ff' : f.crop === 'rows' ? '#480000' : '#0a0000');
    rect(PADDOCK.x - PADDOCK.hx, PADDOCK.z - PADDOCK.hz, PADDOCK.x + PADDOCK.hx, PADDOCK.z + PADDOCK.hz, '#200800'); rect(GRAVES.x - GRAVES.hx, GRAVES.z - GRAVES.hz, GRAVES.x + GRAVES.hx, GRAVES.z + GRAVES.hz, '#0a0000');
    /* cobbles (green): the street from the brook's bank to the last cottage, the widening at the cross, the yard and
       the inn's front, the stable's sill, the smithy's and the trader's fronts */
    stroke(def.roads.main.filter((p) => p.x > 262 && p.x < 398 && p.z > 355), 7.5, '#00c000', 2);
    /* no grass through the flags of a retaining wall, and the quays are cobbled (Session 3509) */
    g.filter = 'none'; g.fillStyle = '#00e000'; for (const q of underfoot(plan(LANDRAW, WALLS))) { g.beginPath(); g.moveTo(X(q[0][0]), Z(q[0][1])); for (let i = 1; i < 4; i++) g.lineTo(X(q[i][0]), Z(q[i][1])); g.closePath(); g.fill(); }
    for (const k of ['e', 'w']) { const p = QUAY[k]; rect(p.x - p.hx - 1, p.z - p.hz - 1, p.x + p.hx + 1, p.z + p.hz + 1, '#00c000'); }
    rect(MILLPAD.x - MILLPAD.hx, MILLPAD.z - MILLPAD.hz, MILLPAD.x + MILLPAD.hx, MILLPAD.z + MILLPAD.hz, '#009000');
    disc(CROSS.x, CROSS.z - 3, 11, '#00d000', 3);
    rect(347, 355.5, 365, 382, '#00c000'); rect(329, 377, 348, 384.5, '#00b000'); rect(361, 395, 371, 400, '#008000'); rect(329, 396, 340, 399, '#008000');
    /* nothing grows up through a floor: the inn, the stable, each house */
    rect(INN.x - INN.w - 1.5, INN.z - INN.d - 1.5, INN.x + INN.w + 1.5, INN.z + INN.d + 1.5, '#00a000');   /* wider than its walls and stronger: grass came up through the floor in the snug's corner */ rect(STABLE.x - STABLE.d - 2, STABLE.z - STABLE.w, STABLE.x + STABLE.d, STABLE.z + STABLE.w, '#006000');
    for (const h of [SMITHY, TRADER, MILLH, ...COTTAGES]) disc(h.x, h.z, h.w + 1.2, '#005000', 1.5);
    for (const l of LANES) { const way = l.map(([x, z]) => ({ x, z })); stroke(way, 2.6, '#600000', 1.2); stroke(way, 1.2, '#8c0000', 0.6); }
  };
  def.forest = (x, z, h) => wood(forest0(x, z, h), x, z);
  def.names = [...(def.names || []), [WICK.x + 30, WICK.z, 115, WICK.name]];
  return def;
}
