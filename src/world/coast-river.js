/* The Gilded Coast, piece 8: the river’s quays, the bluff’s stairs and the floating market (Session 3725). It is four files more:
     coast-river-banks.js   the two quays, the bluff’s wall and the walk along its top, cranes, nets
     coast-river-stairs.js  the six ways up, each with a list of what it is
     coast-river-market.js  the market’s rafts and boats, and the lamps strung over them
     coast-river-raft.js    how a raft floats, and how one who fell in climbs out
   Its ground (x; z): 112 to 480, the banks and the water between. The bluff itself is 34 to 46 m in from the river, so the wall
   and the stairs stand to z -350 in the north and z 20 in the south. The palace has its own strip, x 398 to 462, whole.
   HEIGHTS. The quays 3.1, the rafts’ planks 0.55 to 0.7, the walk along the bluff 36.
   EACH RAFT is a floor that goes somewhere (world/deck.js), its id `coast:river:raft-<n>`, `barge-<n>` or `boat-<n>`. People to stand on
   one (piece 22) are given its `deck.world(x, y, z)` each frame; stalls’ counters face the way their awnings are low */
import { nearFar } from './ironhaven-outside-kit.js';
import { shelter } from './shelter.js';
import { Bank, chord, zAt, ground, paving, quays, bluff, side, gallery, gear, crane, nets, goods, gangway, tarring, painted, chandler, drying, cellar, stage, STAGE } from './coast-river-banks.js';
import { STAIRS, CELL } from './coast-river-stairs.js';
import { plant } from './coast-trees.js';
import { market, strung, plain } from './coast-river-market.js';
import { tick as rafts } from './coast-river-raft.js';
import { raiseArms, workCranes } from './coast-river-cranes.js';

const CRANES = [[226, -1], [306, -1], [328, 1]], tick = (dt, p, hour) => { rafts(dt, p, hour); workCranes(p, hour); };

function* build(g, zone) {
  const lit = [], pair = function* (id, c, dist, draw, far = draw) { yield; const a = new Bank(true, zone), b = new Bank(false, null); for (const [B, how] of [[a, draw], [b, far]]) { const w = how(B); if (w && w.next) yield* w; yield; } lit.push(...a.lit); nearFar(g, 'coast:river:' + id, c, a.mesh('coast:river:' + id + ':near'), b.mesh('coast:river:' + id + ':far'), dist); };
  const P = new Bank(true, zone); yield* paving(P, g, zone); yield; g.add(P.mesh('coast:river:paving'));
  yield* pair('banks', [270, 18, -165], 330, function* (B) { quays(B); yield; bluff(B); yield; side(B); yield; gallery(B, -1); gallery(B, 1); });
  for (const [id, s] of Object.entries(STAIRS)) { const F = chord(...s.x, s.dir); yield* pair('stair-' + id, [F.x, 18, F.z], 130, (B) => { B.place(F.x, F.z, F.yaw); s.draw(B); }); }
  yield* pair('gear', [270, 5, -165], 260, function* (B) { for (const [x, dir] of CRANES) gear(B, x, 3.2, dir, crane); if (!B.fine) return; for (const [x, d, dir] of [[238, 12, -1], [262, 16, -1], [168, 9, -1], [290, 10, 1]]) gear(B, x, d, dir, nets); for (const [x, d, dir] of [[218, 5, -1], [298, 6, -1], [318, 7, 1], [156, 14, -1], [376, 12, -1], [472, 7, -1], [362, 10, 1]]) gear(B, x, d, dir, (q) => goods(q, x)); yield;
    /* thick here and bare there: by the tar pot, at the two chandlers', among the nets, at a few of the cellars' doors */
    const P = Math.PI, tar = (q) => tarring(q), sell = (seed, kind) => (q) => chandler(q, seed, kind), door = (n) => (q) => cellar(q, n), paint = (hex) => (q) => painted(q, hex);
    for (const [x, d, dir, f, turn] of [[213, 19, -1, tar], [204, 22, -1, paint(0x9a2c24), 0.5], [219, 27, -1, drying], [213, 31.5, -1, door(0)],
      [294, 29.5, -1, sell(2, 'rope')], [283, 29.5, -1, sell(4, 'pots')], [289, 19.5, -1, sell(0, 'fish'), P], [300, 20, -1, (q) => goods(q, 5)], [308, 31, -1, door(1)],
      [382, 25, -1, drying], [388, 32, -1, door(2)],
      [312, 21, 1, tar], [303, 23, 1, paint(0x3d6a5a), -0.4], [309, 12, 1, drying], [320, 31, 1, door(3)],
      [373, 29, 1, sell(1, 'cloth')], [363, 29, 1, sell(3, 'fruit')], [368, 18.5, 1, sell(5, 'spice'), P], [387, 20, 1, drying]]) gear(B, x, d, dir, f, turn || 0); yield;
    stage(B); gangway(B, 392, -307.6); gangway(B, 467, -307.6); });
  yield* pair('strung', [430, 5, -287], 150, (B) => strung(B.place(430, -165, 0)), (B) => plain(B.place(430, -165, 0)));
  yield; raiseArms(g, CRANES); plant(g, 'river'); yield; const m = yield* market(g, zone); lit.push(...m.lit); 
  
  const W = chord(...STAIRS.rock.x, -1), c = Math.cos(W.yaw), s = Math.sin(W.yaw), u = (CELL.x0 + CELL.x1) / 2, v = CELL.z0 + 0.7, tar = [[213, 19, -1], [312, 21, 1]].map(([x, d, dir]) => { const F = chord(x - 4, x + 4, dir, d), k = Math.cos(F.yaw), n = Math.sin(F.yaw); return { x: F.x + 2.6 * k + 0.4 * n, y: 3.25, z: F.z - 2.6 * n + 0.4 * k, r: 0.3, zone: 'coast' }; });
  const cx = W.x + u * c + v * s, cz = W.z - u * s + v * c;
  return { lit, fires: [...m.fires, ...tar], chests: [
    { id: 'coast:river:cell', x: cx, z: cz, up: CELL.y - zone.groundAt(cx, cz, 1e9) /* a chest is stood on the topmost floor, the walk's */, yaw: W.yaw + Math.PI, reach: 2 },   /* behind the ivy, half way up the shaft */
    { id: 'coast:river:stage', x: STAGE.x + 0.6, y: STAGE.y, z: STAGE.z + 0.7, yaw: Math.PI / 4, reach: 1 }] };   /* a leap past the last raft */
}

export const RIVER = {
  id: 'river', order: 8, replaces: ['banks', 'market'], build, tick,
  land: [{ box: [112, 398, -366, -240], y: ground }, { box: [398, 480, -330, -290], y: ground }, { box: [228, 404, -90, 46], y: ground }, { box: [452, 470, -60, 0], y: ground }],
  clear: [{ box: [112, 480, -352, -262] }, { box: [228, 404, -60, 26] }],
  paint(T) { const n = []; for (const [dir, x0, x1] of [[-1, 112, 480], [1, 230, 404]]) for (let x = x0; x < x1; x += 12) { const a = zAt(x + 6, dir, 0), b = zAt(x + 6, dir, 42); n.push({ box: [x, Math.min(x + 12.5, x1), Math.min(a, b), Math.max(a, b)] }); } T.bare(n); },
  views: [{ jump: 'coast-market', name: 'In the floating market' }],
  jumps: (kit) => ({
    'coast-market': { name: 'The Gilded Coast: the floating market', what: 'on the rafts of the floating market, under the palace’s arches, in the late afternoon. The floor moves. Hop from boat to boat, and if you fall in, swim at any edge to climb out', hour: 16.4, zone: 'coast', say: 'Hop from raft to raft.', at: kit.facing(396.6, -303, 430, -282), y: 0.8, setup() { kit.glider(200); } },
    'coast-market-night': { name: 'The Gilded Coast: the market by lamplight', what: 'on the quay above the floating market after dark, its lamps lit. The gangway in front of you goes down to it', hour: 20.6, zone: 'coast', say: 'Go down to the market.', at: kit.facing(392, -316.5, 414, -285), y: 3.2, setup() { kit.glider(200); } },
    'coast-stairs': { name: 'The Gilded Coast: the way up to the Court', what: 'on the quay at the foot of the grand stair, one of six ways up the bluff, each of them different', hour: 15.5, zone: 'coast', say: 'Climb to the top.', at: kit.facing(345, -309, 345, -340), y: 3.2, setup() { kit.glider(200); } },
    'coast-stairs-broken': { name: 'The Gilded Coast: the broken stair', what: 'part way up an old stair with a flight of it gone. Run and jump the gap', hour: 15.5, zone: 'coast', say: 'Jump the gap.', at: kit.facing(155.2, -297.8, 140, -297.8), y: 9.5, setup() { kit.glider(200); } },
  }),
};
