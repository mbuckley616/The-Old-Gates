/* A guardroom of the palace (Session 3729): in by the door on the sea side of the north gate's yard. Stone, a fire, the watch's table and
   their arms, two windows on the yard and two on the sea; and a wooden stair to a door high in the wall, which is the way to the roofs. That
   door comes out through the front of the gatehouse at y 64 (`outside`, below: the only thing this piece draws out of doors), beside the
   roof walks and the hanging garden that were there already. In metres about the room: x as the palace has it, z from the yard's middle
   (the palace's -169.5), its 0 the road's 36 */
import { G } from '../game/ctx.js';
import { House, K, G4, PI, SURF } from './coast-rooms-palace-build.js';
import { light } from './coast-rooms-palace-light.js';
import { banner } from './coast-rooms-palace-hall.js';
import { Mesher } from './kit.js';
import * as T from './ironhaven-rooms-hall-things.js';

const ID = 'coast-guardroom', P = SURF.plain, W = SURF.wood;
export const GUARD4 = { x0: 9.2, x1: 22.4, z0: -5.8, z1: 5.8, top: 8.2, deck: 4.9 };
const R = GUARD4, UP = { x: 21.1, z: R.z0 };
const ROOF = { x: 441.6, y: 64, z: -165 - 176 };   /* where the stair's head opens on the roofs, in the region's own metres */

function build(g, zone) {
  const S = new House(zone, 3732); S.part('shell', 37320); S.put(0, 0, 0, 0); const st = 0xcdbb98, o = { hex: st, surf: SURF.stone };
  const door = { c: 0, hw: 0.95, y0: 0, hs: 2.1, rise: 0.95, n: 8, deep: 0.9, sill: false, ring: 0.28, trim: K.dress }, yard = [-4.4, 4.4].map((c) => ({ c, hw: 0.55, y0: 1.6, hs: 2.3, rise: 0.5, n: 6, win: true, pane: 0.8, day: 1.0, reach: 14, ring: 0.2, trim: K.dress })), sea = [-0.5, 4.2].map((c) => ({ c, hw: 0.85, y0: 2.4, hs: 4.3, rise: 0.85, n: 8, win: true, pane: 0.9, day: 1.4, reach: 18, trim: K.dress })), head = { c: UP.x, hw: 0.7, y0: R.deck, hs: 1.75, rise: 0.7, n: 8, deep: 1.3, sill: false, ring: 0.22, trim: K.dress };
  S.side('x', R.x0, 1, R.z0, R.z1, 0, R.top, [door, ...yard], o); S.side('x', R.x1, -1, R.z0, R.z1, 0, R.top, sea, o); S.side('z', R.z0, 1, R.x0, R.x1, 0, R.top, [head], { ...o, thick: 1.4 }); S.side('z', R.z1, -1, R.x0, R.x1, 0, R.top, [], o);
  S.put(R.x0 - 0.82, 0, 0, PI / 2).doors(0.94, 3.0, { hex: K.wood, panel: K.wood2 }); S.put(0, 0, 0, 0);
  /* beams and boards over it */
  S.ink(0x6d5238, W, 0.08).level(R.x0, R.x1, R.z0, R.z1, R.top, -1, 1.4); for (const i of G4(6)) S.ink(0x54391f, W, 0.08).bx(R.x0 + 1.3 + i * 2.12 - 0.16, R.x0 + 1.3 + i * 2.12 + 0.16, R.top - 0.38, R.top, R.z0, R.z1, false, 1); for (const e of [-2.4, 2.4]) S.bx(R.x0, R.x1, R.top - 0.62, R.top - 0.38, e - 0.16, e + 0.16, false, 1);
  S.part('floor', 37321); S.tiles(R.x0, R.x1, R.z0, R.z1, 0, 0.95, 0xb5a27f, 0xa8956f, K.shade, 0);
  /* the stair: up the north wall to a landing before the door */
  S.part('stair', 37322); S.flight('x', 11.6, 19.6, R.z0, R.z0 + 1.6, 0, R.deck, { open: true, hex: K.wood2, tread: K.wood, surf: W }); S.floorAt(19.6, R.x1, R.z0, R.z0 + 2.0, R.deck); S.ink(K.wood, W, 0.07); for (const i of G4(7)) S.bx(19.6, R.x1, R.deck - 0.07, R.deck, R.z0 + i * 2 / 7, R.z0 + (i + 1) * 2 / 7 - 0.01); S.bx(19.6, R.x1, R.deck - 0.35, R.deck - 0.07, R.z0 + 1.7, R.z0 + 1.95).bx(19.75, 19.95, 0, R.deck - 0.35, R.z0 + 1.7, R.z0 + 1.95); S.Z.box(21, R.z0 + 1, 1.4, 1, 0, R.deck - 0.35, R.deck - 0.05); S.Z.box(19.85, R.z0 + 1.82, 0.12, 0.14, 0, 0, R.deck - 0.3);
  const rl = (a, b) => { S.ink(K.wood2, W, 0.06).bar([a[0], a[1] + 1.0, a[2]], [b[0], b[1] + 1.0, b[2]], 0.045); const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.8)), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (const i of G4(n + 1)) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; S.bx(x - 0.035, x + 0.035, y - 0.1, y + 1.0, z - 0.035, z + 0.035); if (i < n) { const u = (i + 0.5) / n; S.Z.box(a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, Math.hypot(b[0] - a[0], b[2] - a[2]) / n / 2, 0.05, yaw, y - 0.1, y + 1.0 + (b[1] - a[1]) / n); } } }; rl([11.7, 0.05, R.z0 + 1.64], [19.6, R.deck, R.z0 + 1.64]); rl([19.6, R.deck, R.z0 + 1.66], [19.6, R.deck, R.z0 + 1.95]); rl([19.6, R.deck, R.z0 + 1.96], [R.x1 - 0.04, R.deck, R.z0 + 1.96]);
  /* through the door: the first steps of the turret's stair, going up into the light */
  S.ink(K.dress, P, 0.06); for (const i of G4(6)) S.bx(UP.x - 0.7, UP.x + 0.7, R.deck, R.deck + 0.18 * (i + 1), R.z0 - 0.72 - i * 0.2, R.z0 - 0.52 - i * 0.2); for (const e of [-1, 1]) S.ink(st, SURF.stone, 0.04).bx(UP.x + e * 0.95 - 0.25, UP.x + e * 0.95 + 0.25, R.deck, R.deck + 3.6, R.z0 - 2.6, R.z0 - 0.5); /* between the turret's walls, or they hang over the sea */ S.Z.box(UP.x, R.z0 - 1.1, 0.75, 0.4, 0, R.deck, R.deck + 3); S.floorAt(UP.x - 0.7, UP.x + 0.7, R.z0 - 0.7, R.z0, R.deck); S.panes.push({ x: UP.x, y: R.deck + 2.3, z: R.z0 - 1.25, nx: 0, nz: 1, a: 1.6, i: 1.4, r: 6 });
  S.part('things', 37323, 0.4);
  /* the fire */
  S.put(14.6, 0, R.z1, PI); S.ink(K.dress, P, 0.05); for (const e of [-1, 1]) S.bx(e * 1.25 - 0.22, e * 1.25 + 0.22, 0, 1.55, 0, 0.62, true); S.bx(-1.6, 1.6, 1.55, 1.85, 0, 0.75).bx(-1.7, 1.7, 1.85, 1.95, 0, 0.85); S.solid(0, 0.4, 1.7, 0.42, 1.55, 1.95); S.ink(st, P, 0.04).bx(-1.2, 1.2, 1.95, R.top, 0, 0.5); S.ink(K.soot, P, 0.1).bx(-1.03, 1.03, 0, 1.55, 0, 0.04).bx(-1.4, 1.4, 0, 0.05, 0, 0.95); S.put(14.6, 0.05, R.z1 - 0.38, PI); T.logs(S, 0.72, 0.8); S.lamp(0, 0.8, 0.5, 10, 13, 0); S.put(14.6, 1.95, R.z1 - 0.4, PI); T.mug(S, -1.2, 0, 0); T.stick(S, 1.2, 0, 0, 1); T.shield(S, 0, 1.3, 0.12, 1.4, 0x9a1f22, 0xd79a2c, 'half');
  /* the watch's table: cards face down, dice, bread, a lamp */
  S.put(14.6, 0, 0.6, 0.06); T.table(S, 1.25, 0.55); T.jug(S, 0.75, 0.75, 0.1); T.mug(S, 0.5, 0.75, -0.3); T.mug(S, -0.6, 0.75, 0.32); T.mug(S, -0.95, 0.75, -0.2); T.loaf(S, 0.1, 0.75, 0.25, 0.5); T.stick(S, -0.1, 0.75, -0.02, 1); S.lamp(0, 1.5, 0, 3.4, 8); for (const [x, z, a] of [[-0.35, -0.3, 0.2], [-0.28, -0.28, 0.5], [0.3, 0.3, -0.2], [-0.8, 0.2, 0.9], [0.18, -0.12, 1.2]]) S.ink(0x23395c, P, 0.05).b(x, 0.754, z, 0.035, 0.003, 0.052, a); for (const x of [0.3, 0.37]) S.ink(K.linen, P, 0).b(x, 0.765, -0.1, 0.014, 0.014, 0.014, x * 9); for (const [x, z] of [[13.5, 1.6], [15.1, 1.75], [14.3, -0.55], [16.3, 0.7]]) { S.put(x, 0, z, 0); T.stool(S); }
  /* arms along the walls, helms on a shelf, two beds, a stand of harness */
  S.put(R.x0 + 0.22, 0, -2.5, PI / 2); T.rack(S, 0.95, true); S.put(R.x0 + 0.22, 0, 2.45, PI / 2); T.rack(S, 0.8, false); S.put(18.8, 0, R.z1 - 0.5, PI); T.armour(S, 0x8d9298, 'crimson'); S.put(20.1, 0, R.z1 - 0.5, PI); T.armour(S, 0x8d9298, 'crimson'); for (const [z, y] of [[4.55, 0]]) { S.put(R.x1 - 1.1, y, z, 0); }
  for (const z of [1.7, -1.3]) { S.put(R.x1 - 1.1, 0, z, 0); S.ink(K.wood, W, 0.08).bx(-1.02, 1.02, 0.24, 0.36, -0.46, 0.46); for (const a of [-1, 1]) for (const b of [-1, 1]) S.bx(a * 0.97 - 0.05, a * 0.97 + 0.05, 0, a > 0 ? 0.95 : 0.5, b * 0.42 - 0.05, b * 0.42 + 0.05); S.bx(0.94, 1.0, 0.5, 0.9, -0.42, 0.42).ink(K.linen, SURF.cloth, 0.06).bx(-0.97, 0.95, 0.36, 0.48, -0.42, 0.42).bx(0.55, 0.92, 0.48, 0.58, -0.3, 0.3).ink(K.crimson, SURF.cloth, 0.08).bx(-0.98, 0.35, 0.42, 0.52, -0.445, 0.445); S.solid(0, 0, 1.02, 0.46, 0, 0.5).shade(1.0, 0.45, 0.5, 0.3); }
  /* a board of keys by the door */
  S.put(R.x0 + 0.02, 1.5, -1.45 + 0.1, PI / 2); S.ink(K.wood, W, 0.05).bx(-0.32, 0.32, -0.25, 0.25, 0, 0.03); for (const i of G4(10)) { const x = -0.24 + (i % 5) * 0.12, y = i < 5 ? 0.14 : -0.06; S.ink(i % 3 ? K.iron : K.brass, P).b(x, y, 0.045, 0.012, 0.012, 0.02); if (i !== 7) S.b(x, y - 0.06, 0.045, 0.005, 0.045, 0.004).b(x + 0.012, y - 0.1, 0.045, 0.012, 0.008, 0.004).d(x, y - 0.02, 0.045, 0.018, 0.018, 0.004, 7); }
  banner(S, 16.4, 7.5, R.z0 + 0.02, 0, 0.75, 2.6); S.put(R.x0 + 0.02, 0, 1.45, PI / 2).bracket(0, 2.3, 0, 2.8, 9); S.put(R.x1 - 0.02, 0, 1.85, -PI / 2).bracket(0, 2.6, 0, 2.8, 9); S.put(18.2, R.deck - 1.0, R.z0 + 1.75, 0);
  /* under the stair, what the watch has taken off people: a cage of iron with its door ajar */
  { const x0 = 16.3, x1 = 19.5, z = R.z0 + 1.55, y = 2.6; S.put(0, 0, 0, 0); S.ink(K.iron, P, 0.05); for (const i of G4(17)) { const x = x0 + (x1 - x0) * i / 16; if (x > 17.9 && x < 18.95) continue; S.bx(x - 0.014, x + 0.014, 0, Math.min(y, (x - 11.6) / 8 * R.deck - 0.45), z - 0.014, z + 0.014); } S.bx(x0, 17.9, 1.2, 1.25, z - 0.02, z + 0.02).bx(18.95, x1, 1.2, 1.25, z - 0.02, z + 0.02); S.Z.box((x0 + 17.9) / 2, z, (17.9 - x0) / 2, 0.04, 0, 0, y); S.Z.box((18.95 + x1) / 2, z, (x1 - 18.95) / 2, 0.04, 0, 0, y); for (const i of G4(8)) S.bx(x0 - 0.014, x0 + 0.014, 0, 2.4, R.z0 + 0.1 + i * 0.2, R.z0 + 0.128 + i * 0.2); S.Z.box(x0, R.z0 + 0.8, 0.04, 0.8, 0, 0, 2.4);
    S.put(17.9, 0, z, -1.15); for (const i of G4(6)) S.ink(K.iron, P).bx(i * 0.2 - 0.014, i * 0.2 + 0.014, 0.05, 2.3, -0.014, 0.014); for (const q of [0.1, 1.2, 2.25]) S.bx(0, 1.02, q, q + 0.05, -0.02, 0.02); S.solid(0.5, 0, 0.5, 0.04, 0, 2.3, true); S.put(0, 0, 0, 0); S.ink(K.wood, W, 0.1).bx(16.4, 16.88, 0, 0.42, R.z0 + 0.1, R.z0 + 0.6, true).bx(16.42, 16.85, 0, 0.5, R.z0 + 0.85, R.z0 + 1.3, true); S.put(16.64, 0.42, R.z0 + 0.35, 0); T.scroll(S, 0, 0, 0, 0.4); S.put(0, 0, 0, 0); }
  const out = S.finish(g, ID, { up: 36, ways: WAYS }); sail = out.sail;
  return { shell: out.shell, fires: S.fires, chests: [{ id: 'coast:rooms-palace:guardroom', x: 17.35, z: R.z0 + 0.72, y: 0, yaw: -PI / 2, tier: 3, reach: 2 }] };
}
let sail = null;
const WAYS = [{ from: [300, 500], to: [420, -500], secs: 300, at: 0.45, sail: 0xc98b2b }, { from: [700, -600], to: [600, 700], secs: 480, at: 0.6, sail: 0x9a1f22 }];
/* the head of the stair, in the gatehouse's inner face over the roofs: a doorway of dressed stone, dark within, and one step */
function outside(g, zone) {
  const M = new Mesher(37325), { x, y, z } = ROOF; M.at(x, y, z, 0); M.ink(0x2b241c, P, 0).box(0, 1.2, 0.02, 0.72, 1.2, 0.03, 0, 1); M.ink(K.dress, P, 0.03); for (const e of [-1, 1]) M.box(e * 0.86, 1.25, 0.12, 0.16, 1.25, 0.14, 0, 0.95); M.box(0, 2.6, 0.13, 1.1, 0.14, 0.18, 0, 1).box(0, 2.8, 0.16, 1.22, 0.07, 0.24, 0, 1); M.ink(K.gilt, P, 0.03).box(0, 2.6, 0.32, 0.13, 0.13, 0.03, 0, 1); M.ink(K.wood, W, 0.06).box(-0.62, 1.2, 0.5, 0.03, 1.18, 0.42, 0, 0.9);
  const m = M.mesh('coast:rooms-palace:roofdoor'); m.castShadow = false; g.add(m); for (const e of [-1, 1]) zone.box(x + e * 0.86, z + 0.12, 0.16, 0.14, 0, y, y + 2.5); zone.box(x - 0.62, z + 0.5, 0.04, 0.42, 0, y, y + 2.4);
}
const D = { x: 436.6, z: -334.5, y: 36, yaw: PI / 2 };
export const GUARDROOM = {
  id: ID, name: 'The Guardroom', within: 'Within the palace', door: D, stand: [10.2, 0, -PI / 2, 0], build, outside, sun: true, air: 0.4, step: (x, z) => (z < R.z0 + 2 && x > 19.6 ? 'step_wood' : 'step_stone'), roof: () => R.top - 0.5,
  plan: [[R.x0, R.z0, R.x1, R.z1]], light: { day: { amb: [0.66, 0.62, 0.56], ambI: 1.0, gnd: [0.34, 0.27, 0.19], fog: [0.08, 0.07, 0.055], fogD: 0.004, key: [1.0, 0.92, 0.8], keyI: 0.4, dir: [0.5, 0.8, 0.2], fill: 0.4 }, night: { amb: [0.52, 0.4, 0.3], ambI: 0.6, gnd: [0.24, 0.15, 0.08], fog: [0.024, 0.016, 0.01], fogD: 0.006, key: [1.0, 0.7, 0.4], keyI: 0.35, dir: [0.15, 0.95, 0.2], fill: 0.45 } },
  tick() { light(G.t, 36, 1, 0.14); if (sail) sail(G.t); },
  doors() {
    const go = (zone, x, z, y, yaw, name) => (q, play) => play.enterZone(zone, { x, z, y, yaw, name });
    return [
      { id: ID + ':in', zone: 'coast', x: 436.9, z: D.z, y: 36, r: 2.1, label: 'Go in: ' + GUARDROOM.name, door: true, act: go(ID, 10.2, 0, 0, -PI / 2, GUARDROOM.name) },
      { id: ID + ':out', zone: ID, x: 9.6, z: 0, y: 0, r: 1.5, label: 'Go out to the gate', door: true, act: go('coast', D.x, D.z, 36, D.yaw, 'The palace gate') },
      { id: ID + ':up', zone: ID, x: UP.x, z: R.z0 + 0.4, y: R.deck, r: 1.3, label: 'Go up to the roof', door: true, act: go('coast', ROOF.x, ROOF.z + 1.6, ROOF.y, PI, 'The palace roofs') },
      { id: ID + ':down', zone: 'coast', x: ROOF.x, z: ROOF.z + 0.7, y: ROOF.y, r: 1.5, label: 'Go down to the guardroom', door: true, act: go(ID, UP.x, R.z0 + 1.0, R.deck, PI, GUARDROOM.name) },
    ];
  },
};
