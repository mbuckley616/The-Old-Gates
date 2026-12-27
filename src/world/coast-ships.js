/* The Gilded Coast, piece 10: the ships to walk on (Session 3726). What a piece is and what its row may hold: the head of
   world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. The one that will be yours lies at Portclare's inner quay, and is
   that piece's. These are the others:
     trader    in Portclare's pool, along the south pier: a gangway to her deck, an open hold with a chest in it
     fisher    in the pool, by the short pier, nets hung to dry; and another at anchor off the city, her sail up
     patrol    the Crown's, on a round between the open sea and the river: in under the palace's great arch and out again
     barge     on the river from the isle's water to the broken bridge and past it, her mast let down to go under
     raider    a black sail far out, that nobody can reach
   Four files more: coast-ships-hull.js (how any of them is drawn and made solid), -kinds.js (what each is), -go.js (where each is, and who is
   aboard), -climb.js (rungs, chain, rigging). Nobody is aboard, and nothing of them is saved but the chest */
import { S as State } from '../game/state.js';
import { G } from '../game/ctx.js';
import { shelter } from './shelter.js';
import { sat, lerp } from '../core/util.js';
import { trader, patrol, fisher, barge, raider } from './coast-ships-kinds.js';
import { Round, moor, hook, FLEET } from './coast-ships-go.js';
import { Climb } from './coast-ships-climb.js';
import { Pen, WD } from './coast-ships-hull.js';
import { lay } from './coast-ships-things.js';

const PI = Math.PI;
export const BERTH = { trader: { x: 474, z: 748.05, yaw: -PI / 2 }, fisher: { x: 509.9, z: 671.6, yaw: PI + 0.226 }, off: { x: 752, z: 72, yaw: 0.9 } };
/* the patrol's round: she lies a while off the gardens, comes in by the middle of the river, under the great arch dead straight, turns in the wide
   water above it and goes out the same way */
export const PATROL = new Round([[770, -330], [742, -250], [668, -186], [560, -165], [430, -165], [335, -164], [276, -140], [222, -132], [184, -168], [206, -214], [262, -222], [330, -172], [430, -165], [560, -165], [676, -160], [790, -176], [872, -260], [884, -400], [820, -462], [776, -410]], { times: 6, rest: 0.13 });
/* the barge's: down past the isle on its south side, through the one whole arch of the broken bridge, about, and back */
export const BARGE = new Round([[60, -104], [0, -88], [-70, -96], [-110, -107], [-140, -108], [-172, -107], [-226, -92], [-280, -72], [-326, -62], [-352, -42], [-338, -18], [-302, -12], [-254, -40], [-204, -86], [-168, -107], [-140, -108], [-112, -109], [-64, -98], [0, -92], [70, -118], [130, -150], [150, -186], [112, -196], [84, -160]], { times: 5 });
/* how far down her mast is by where she is: down by the bridge, up again past it */
const BRIDGE = -140, foldAt = (x) => 1 - sat((Math.abs(x - BRIDGE) - 20) / 34);
/* the black sail goes up and down out there, slowly */
const FAR = new Round([[1560, -420], [1440, -80], [1500, 420], [1660, 60]], { times: 1 });
const HOLD = { id: 'coast:ships:hold', x: 1.15, y: 0.5, z: 4.1 };
export const MADE = {};

/* the gangway from the south pier up to the trader's rail, and what holds her; the fishing boat's two ropes */
function ashore(g, zone, T, F) {
  const m = new Pen(37261, true), W = (S, x, y, z) => { const v = S.deck.world(x, y, z); return [v.x, v.y, v.z]; }, q = W(T, 4.75, 4.2, 0.55), x = q[0], z0 = 756.6, z1 = q[2] - 0.1, y0 = 2.79, y1 = 4.22, w = 0.55;
  for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10; m.ink(0x9a7b50, WD, 0.14).box(x, lerp(y0, y1, t) - 0.04, lerp(z0, z1, t), w, 0.045, (z0 - z1) / 20 - 0.012); } for (const e of [-1, 1]) { m.ink(0x5a4128, WD).spar([x + e * (w - 0.05), y0 - 0.1, z0], [x + e * (w - 0.05), y1 - 0.14, z1], 0.07); m.ink(0x5a4128, WD); for (const t of [0.05, 0.95]) m.spar([x + e * w, lerp(y0, y1, t), lerp(z0, z1, t)], [x + e * w, lerp(y0, y1, t) + 1, lerp(z0, z1, t)], 0.04); m.ink(0x8b7750, 0).sag([x + e * w, y0 + 1, lerp(z0, z1, 0.05)], [x + e * w, y1 + 1, lerp(z0, z1, 0.95)], 0.18, 0.025); }
  for (let i = 0; i < 3; i++) m.ink(0x9a7b50, WD, 0.14).box(x, 3.98 - i * 0.26, z1 - 0.34 - i * 0.4, w, 0.05, 0.22);
  zone.floor(x, (z0 + z1) / 2, w + 0.02, (z0 - z1) / 2 + 0.02, 0, (lx, lz) => lerp(y1, y0, sat(lz / (z0 - z1) + 0.5))); zone.floor(x, z1 - 0.6, w + 0.02, 0.62, 0, (lx, lz) => 4.03 - Math.min(2, Math.floor(sat(0.5 - lz / 1.24) * 3)) * 0.26);
  m.ink(0x8b7750, 0, 0.1); for (const [lz, px] of [[-11.6, 489], [11.6, 459.5]]) m.sag(W(T, 3.4, lz < 0 ? 5.3 : 7.2, lz), [px, 3.3, 755], 0.7, 0.04, 8); for (const [lz, k] of [[-5.6, 0.22], [5.6, 0.86]]) { const a = [512 + 7 * k - 3.3, 653.6 + 30.4 * k + 0.7]; m.sag(W(F, 1.2, 1.5, lz), [a[0], 3.2, a[1]], 0.3, 0.03, 6); }
  const mesh = m.mesh('coast:ships:ashore'); g.add(mesh);
}

export const SHIPS = {
  id: 'ships', order: 10, replaces: ['ships'],
  *build(g, zone) {
    hook(); FLEET.length = 0; const t0 = performance.now();
    const T = moor(trader(), BERTH.trader, 0.5); yield; const F = moor(fisher('smack', { hull: 0x2f8a87, top: 0xe8e0c8, cap: 0xb4432c, sail: 0xc39a6a, nets: true }), BERTH.fisher); yield; const A = moor(fisher('smack-2', { hull: 0x35608f, top: 0xe8e0c8, cap: 0xd9b45a, sail: 0xc8803e, band: 0xe6dbbd, set: true, anchor: true }), BERTH.off, 1.3); yield; const P = moor(patrol(), { round: PATROL }, 0.8); yield; const B = moor(barge(), { round: BARGE }, 0.6); yield; const K = moor(raider(), { round: FAR });
    B.foldAt = foldAt; T.chest = HOLD; Object.assign(MADE, { trader: T, fisher: F, off: A, patrol: P, barge: B, raider: K });
    for (const S of FLEET) { S.first = true; g.add(S.root); if (S.wake) { S.wake.group.visible = false; g.add(S.wake.group); } }
    yield; ashore(g, zone, T, F); yield; const things = lay(MADE, zone), c = T.deck.world(HOLD.x, HOLD.y, HOLD.z);
    shelter({ id: 'coast:ships:hold', zone: 'coast', x: BERTH.trader.x - 1.2, z: BERTH.trader.z, hx: 6, hz: 4.2, top: 3.1, kind: 'wood' });
    const lamp = (S, x, y, z, r = 9) => { const v = S.deck.world(x, y, z); return [v.x, v.y, v.z, 1, 0.62, 0.28, r]; };
    MADE.ms = Math.round(performance.now() - t0);
    /* their people, after the region is made: a person is an actor (coast-folk.js) */
    Promise.resolve().then(() => import('./coast-ships-crew.js')).then((m) => { G.shipfolk = new m.Shipfolk(MADE, things); G.actors.push(G.shipfolk); }).catch((e) => { console.error('coast ships', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });
    return { chests: [{ id: HOLD.id, x: c.x, z: c.z, yaw: BERTH.trader.yaw, up: HOLD.y - 3.2, reach: 2 }], lit: [lamp(T, 0, 2.6, 0.55, 8), lamp(T, -3.6, 8, 5.9), lamp(T, 3.6, 8, 5.9), lamp(F, 0, 2.2, 6, 6)] };
  },
  views: [{ jump: 'coast-ships', name: 'The ships in Portclare’s harbour' }],
  jumps({ facing, leaper }) {
    const setup = () => { leaper(200); State.c.glide = true; }, aboard = (S, x, y, z, yaw) => { const p = G.player, d = MADE[S].deck, v = d.world(x, y, z); p.pos.copy(v); p.yaw = d.yaw + yaw; p.vel.set(0, 0, 0); p.grounded = true; p.deck = d; p.deckK = 1; G.cam.yaw = p.yaw; G.cam.init = false; };
    return {
      'coast-ships': { name: 'The Gilded Coast: the ships in the harbour', what: 'on the south pier at Portclare in the morning, beside a fat trading ship. A gangway goes up to her deck. Men are carrying sacks from the pier down into her hold, where there is a chest, and her rigging can be climbed', hour: 9.6, zone: 'coast', say: 'Go aboard. Then climb the rigging.', at: facing(486, 758, 476, 751), y: 2.8, setup },
      'coast-ships-leap': { name: 'The Gilded Coast: glide down to a ship', what: 'on the rail of a balcony of the palace, high over the great arch, in the late afternoon. The Crown’s ship with the red sails is coming in to pass right under you. Jump off, hold jump to glide, and land on her deck', hour: 17.05, zone: 'coast', say: 'Jump off, and glide down to the ship.', at: facing(457.3, -162.5, 580, -176), y: 45, pitch: 0.3, setup },
      'coast-ships-patrol': { name: 'The Gilded Coast: under the palace by ship', what: 'on the deck of the Crown’s patrol ship as she comes in from the sea in the late afternoon. Stay aboard: in about half a minute she sails under the palace. There is a man at the wheel, two who go aloft, a lookout, and one asleep on the ropes. You can climb her rigging on the way', hour: 17.0, zone: 'coast', say: 'Stay aboard, and look up.', at: facing(633, -174.7, 430, -165) /* (where she has carried you a second on: she makes five and a half metres in it) */, setup, open() { aboard('patrol', 1.7, 1.95, -1, 0); } },
      'coast-ships-swim': { name: 'The Gilded Coast: a boat at anchor', what: 'in the sea off the city, by a fishing boat at anchor, where two men are hauling in a net. Swim at her side to climb in. The city is behind her', hour: 18.3, zone: 'coast', say: 'Swim to the boat.', at: facing(768, 84, 752, 72), setup },
      'coast-ships-night': { name: 'The Gilded Coast: the harbour watchman', what: 'on the deck of the trading ship in Portclare’s harbour, late in the evening. Her men have gone home, and a watchman walks her deck with a lantern', hour: 22.1, zone: 'coast', say: 'Watch him go round.', at: facing(472, 749.64, 461, 749.64), y: 3.2, setup, open() { aboard('trader', 1.6, 3.2, 2, Math.PI); } },
      'coast-ships-barge': { name: 'The Gilded Coast: the river barge', what: 'on a slow barge on the river, just before the broken bridge. Her mast lies down to go under it, and gets up again on the other side. One man steers, and his washing is out', hour: 10.15, zone: 'coast', say: 'Stay aboard, or step off when you like.', at: facing(-65, -95, -140, -108), setup, open() { aboard('barge', 0, 2.75, 6.8, 0); } },
    };
  },
};
G.ships = { FLEET, MADE, Climb };
