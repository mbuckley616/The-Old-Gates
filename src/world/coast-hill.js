/* global THREE */
/* The Gilded Coast, piece 5: the mages’ hill and their court (Session 3720). What a piece is and what its row may hold: the
   head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. Its ground (x; z): 112 to 668; -676 to -470.
   THE WAYS UP from the Great Court’s north side: the great stair, straight, over three hanging terraces; or the ride, a lane in
   three legs with villas on its upper side and the city on its lower. At the top the mages’ court (coast-hill-court.js) and
   a street of villas out to the sea’s edge. From the street’s east end a lane goes along the hill’s sea side, with a path down
   to the shore and one up to the ride’s last turn.
   ITS FILES: -plan.js the lines and the ground; -walls.js the masonry; -court.js; -green.js what grows; -finds.js a garden,
   a fountain and a sundial to come upon */
import * as H from './coast-hill-plan.js';
import { laySteps, house, raise } from './coast-kit.js';
import { rng } from '../core/util.js';
import { Mason } from './coast-gardens-kit.js';
import { mapMark } from './mapmarks.js';
import { buildWalls, buildLanes, buildStair } from './coast-hill-walls.js';
import { buildCourt, turnRings, GALLERY } from './coast-hill-court.js';
import { plant } from './coast-hill-green.js';
import { buildFinds, kept, GARDEN, DIAL } from './coast-hill-finds.js';
import { S as SAVE } from '../game/state.js';

const { RIDE, CROWN, SHORE, DOWN, UPPATH, LEG, spanX, line, near } = H;
const crossing = (x, z) => near(DOWN, x, z).d < 3 || near(UPPATH, x, z).d < 3;
/* the villas along the ride’s bends, each set square to the lane where it stands: a row laid along straight stretches cuts the
   corners. `side` as the kit has it, 1 for the right hand of the lane’s way */
function villas(g, zone) {
  const R = rng('coast:hill:villas'), sheets = [], ground = (x, z) => H.hillY(x, z);
  for (const [i0, i1, side] of [[...spanX('a', 190, 338), 1], [...spanX('b', 186, 284), -1], [...spanX('b', 390, 466), -1]]) {
    let last = null, n = 0; for (let i = i0; i <= i1; i++) {
      if (side > 0 && i > GARDEN.i[0] - 2 && i < GARDEN.i[1] + 2) continue;
      const q = RIDE[i], w = 10 + Math.round(R() * 7) / 2, d = 9 + Math.round(R() * 5) / 2, front = 2.4 + R() * 1.2, off = RIDE.half + 0.5 + front + d / 2, x = q.x - q.tz * side * off, z = q.z + q.tx * side * off;
      if (side > 0 && Math.hypot(x - GARDEN.x, z - GARDEN.z) < 7.2 + w / 2) continue;
      if (last && Math.hypot(x - last.x, z - last.z) < (w + last.w) / 2 + 2.6) continue;
      const yaw = Math.atan2(q.tz * side, -q.tx * side), c = Math.cos(yaw), k = Math.sin(yaw), at = (a, b) => [x + a * c + b * k, z - a * k + b * c], P = [-1, 0, 1].flatMap((a) => [-1, 1].map((b) => ground(...at(a * w / 2, b * d / 2)))), face = [-1, 0, 1].map((a) => ground(...at(a * w / 2, d / 2)));
      if ([-1, 0, 1].some((a) => near(RIDE, ...at(a * (w / 2 + 1), d / 2 + front)).d < RIDE.half + 0.15)) continue;
      const h = house({ look: 'hill', w, d, storeys: 2 + Math.floor(R() * 2.6), dress: { L: true, R: true, B: side < 0 }, yard: { front, left: 1.1, right: 1.1, wallL: true, wallR: true, high: 1.9 }, seed: Math.floor(R() * 4294967295) }, { x, z, yaw, floor: Math.max(...face) + 0.36, low: Math.min(...P), ground });
      h.id = `villas:${side < 0 ? 'b' : 'a'}:${sheets.length}:${n++}`; sheets.push(h); last = { x, z, w }; } }
  return raise(g, zone, sheets, 'villas');
}
const row = (L, i, step, side) => ({ width: [11, 15.5], yard: [2.2, 3.4], storeys: [2, 4], pts: line(L, i[0], i[1], step), wide: L.half * 2 + 0.6, sides: side });
function* houses(g, zone) {
  return yield* laySteps(g, zone, { id: 'hill', look: 'hill', bounds: [116, 566, -674, -474], keep: [{ x: H.M.x, z: H.M.z, r: 47 }, [408, 452, -536, -474]],
    ok: (x, z) => !crossing(x, z), open: (x, z) => x > 556 || (x > 482 && z < -600) || z > -470,
    streets: [{ pts: [[372, -470], [488, -470]], wide: 12, sides: 'left', look: 'avenue', depth: [10.4, 11.4], shops: 0.4, arcade: false },
      row(CROWN, [4, CROWN.length - 1], 33, 'both'), row(SHORE, [15, SHORE.length - 1], 18, 'right')] });
}
/* the hill is grass but for its lanes, the Court’s north side and what stands about the top */
function paint(T) {
  T.grass([[104, -470], [366, -470], [372, -477], [494, -477], [648, -477], [648, -690], [104, -690]]);
  for (const L of H.LANES) T.stroke(T.pts(L.map((q) => [q.x, q.z])), L.half * 2 + 0.6, '#00c800', 0.4);
  for (const w of H.WALLS) if (w.walk) T.stroke(T.pts(w.pts.map((q) => [q.x + q.nx * 2.4, q.z + q.nz * 2.4])), 4.6, '#00c800', 0.4);   /* and the way along each wall’s top */
  { const c = Math.cos(GARDEN.yaw), k = Math.sin(GARDEN.yaw), e = (b) => [GARDEN.x + b * k, GARDEN.z + b * c]; T.stroke(T.pts([e(-5.6), e(6.2)]), 11.6, '#00c800', 0.4); }
  T.stroke(T.pts([[H.FOUNT.x - 4.6, H.FOUNT.z], [H.FOUNT.x + 0.4, H.FOUNT.z]]), 6.4, '#00c800', 0.4); T.disc(DIAL.x, DIAL.z, 5.6, '#00c800', 0.4); T.stroke(T.pts([[478, DIAL.z], [488, DIAL.z]]), 7.6, '#00c800', 0.4);
  T.disc(H.M.x, H.M.z, 40, '#00c000', 0.5); T.bare([{ box: [373, 490, -490, -474] }]);
}
function* build(g, zone) {
  const t0 = performance.now(), m = new Mason(zone), root = new THREE.Object3D(), fine = new THREE.Group(); root.name = 'coast:hill'; fine.name = 'coast:hill:fine';
  buildWalls(m); yield; yield* buildLanes(g, zone); yield; buildStair(m); yield; const court = yield* buildCourt(m, root); yield; const D = yield* houses(g, zone); yield; const V = villas(g, zone); yield; const F = yield* buildFinds(m); yield; const trees = yield* plant(root, fine, zone, { lav: F.lav, ivy: F.ivy, roofAt: (x, z) => (kept(x, z) ? 9 : Math.max(D.roofAt(x, z), V.roofAt(x, z))) }); root.add(F.water);
  for (let i = 10; i < RIDE.length - 6; i += 16) { const q = RIDE[i], s = i < LEG.a[1] ? -1 : i < LEG.b[1] ? 1 : -1, x = q.x - q.tz * s * 4.7, z = q.z + q.tx * s * 4.7; if (Math.abs(x - H.STAIR.x) > 8 && !kept(x, z)) m.lantern(x, q.y, z); }
  yield; const q = yield* m.meshes('coast:hill'); for (const k of ['s', 't', 'p', 'v']) root.add(q[k]); q.p.castShadow = false; fine.add(q.d); root.add(q.f); q.f.castShadow = q.f.visible = false; root.add(fine); g.add(root);
  /* fine within 95 m of it, plain beyond */
  root.isLOD = true; root.autoUpdate = true; let is = null; root.update = (cam) => { const p = cam.position, d = Math.hypot(Math.max(150 - p.x, 0, p.x - 600), Math.max(-670 - p.z, 0, p.z + 480), Math.max(0, p.y - 130)), on = d < (is ? 105 : 95); if (on !== is) { is = on; fine.visible = on; q.f.visible = !on; } };
  root.userData = { ms: Math.round(performance.now() - t0), houses: [D.houses.length, V.houses.length], trees };
  return { chests: court.chests, lamps: m.lamps.map((l) => ({ ...l, zone: 'coast', size: 1.1 })), lit: [...court.lit, ...D.lit, ...V.lit, ...m.lamps.map((l) => [l.x, l.y, l.z, 1, 0.62, 0.3, 9])] };
}
mapMark('coast', 'The Mages’ Court', H.M.x, H.M.z, 'land', { small: true, at: 'at the mages’ court', near: 60 });

const powers = (kit) => () => { kit.leaper(200); SAVE.c.glide = true; };
export const HILL = {
  id: 'hill', order: 5, replaces: ['hill-houses', 'mages', 'hill-trees'], land: H.LAND, paint, build, tick: (dt, p, hour) => turnRings(dt, hour),
  clear: [{ box: [112, 640, -676, -470] }],
  names: [[H.M.x, H.M.z, 46, 'The Mages’ Court'], [430, -512, 40, 'The Hanging Terraces']],
  views: [{ jump: 'coast-hill', name: 'The mages’ hill, from the Court' }],
  jumps: (kit) => ({
    'coast-hill': { name: 'The Gilded Coast: the mages’ hill', what: 'at the foot of the great stair, late in the afternoon. The stair goes straight up over three hanging terraces; the lane to its left winds up between the villas. At the top is the mages’ round court', hour: 16.2, zone: 'coast', say: 'Climb the stair, then go on to the tower with the gold ring.', at: kit.facing(430, -462, 430, -520), pitch: -0.16, setup: powers(kit) },
    'coast-hill-garden': { name: 'The Gilded Coast: the garden on the hill', what: 'on the hill’s lower lane, where one garden gate stands open. Go on up the lane from there: at the turn is a fountain with a cup', hour: 10.5, zone: 'coast', say: 'Go in at the open gate, then follow the lane round its turn.', at: kit.facing(261.6, -487.6, 270.5, -501), pitch: -0.04, setup: powers(kit) },
    'coast-hill-dial': { name: 'The Gilded Coast: the sundial', what: 'on the round look-out at the end of the hill’s top street, over the sea. The shadow of the ball lies at the hour it is', hour: 14, zone: 'coast', say: 'Read the hour, wait a little, and read it again.', at: kit.facing(490.9, -633.7, 487.7, -636.6), y: 66.2, pitch: 0.42, setup: powers(kit) },
    'coast-mages': { name: 'The Gilded Coast: the mages’ court', what: 'in the mages’ round court as the light goes. A stair winds up the outside of the tower to a gallery over the whole city, and something is left on the very top for whoever can leap to it', hour: 18.1, zone: 'coast', say: 'Climb the outside of the tower.', at: kit.facing(350, -607.5, 330, -616), pitch: -0.3, setup: powers(kit) },
    'coast-mages-tower': { name: 'The Gilded Coast: the top of the mages’ tower', what: 'on the gallery of the mages’ tower at dusk, forty metres over their court, with the gold ring lit above you', hour: 18.2, zone: 'coast', say: 'Look over the city, then glide down to it.', at: kit.facing(GALLERY.at[0], GALLERY.at[2], GALLERY.at[0] + 20, GALLERY.at[2] + 60), y: GALLERY.y + 0.1, setup: powers(kit) },
  }),
};
