/* global THREE */
/* The Mark, piece 6: the harbour under the city, and the deck over it (docs/regions/the-mark-pieces.md). Three great arches at the city's foot, with a river falling between two of them; a ship is steered in under one
   and tied up at the jetty that is kept for her, among the long ships of the Mark. A stair goes up along the back wall into the city, and two lifts go up through the deck. On the deck is the fish market, at the foot of
   the great stair. What a piece is: the head of world/mark-parts.js. Its ground: s 256 to 364, w -78 to -156.
     mark-harbour-plan.js   its numbers       mark-harbour-arch.js   the stone: arches, vault, deck, quay, stair
     mark-harbour-ships.js  jetties and ships  mark-harbour-lift.js  the lifts    mark-harbour-deck.js  the river, the market, fires, cranes
     mark-harbour-haul.js   how a ship gets out again */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { gloomMap } from '../render/gloom.js';
import { START } from '../game/sail.js';
import { setFlag } from '../game/state.js';
import { SHIP } from './ship.js';
import { on, off, CITY } from './mark-plan.js';
import { begin } from './mark-kit.js';
import { bridge } from './mark-street-river.js';
import { Gangway } from './gangway.js';
import { GLOWS } from './cavedark.js';
import { shelter } from './shelter.js';
import { mapMark } from './mapmarks.js';
import { Part, at, WATER, TOP, QY, W, E, UNDER, LIP, BACK, BERTH, LIFT, world } from './mark-harbour-plan.js';
import { stone, top, quay } from './mark-harbour-arch.js';
import { jetties, fleet, ride, LANTERNS } from './mark-harbour-ships.js';
import { seat, make, lifts, set } from './mark-harbour-lift.js';
import { haul } from './mark-harbour-haul.js';
import { river, channel, basket, stall, crane, hang, HUNG } from './mark-harbour-deck.js';

/* your ship on her way in, out on the strait and before the middle arch, for the link that sails her there */
const ON = at(BERTH.ship[0] + 2, -8); START.markharbour = { zone: 'mark', on: ON, yaw: WATER, set: 0, v: 2.6 };
const aboard = (lx, lz) => { const [X, Z] = ON, c = Math.cos(WATER), s = Math.sin(WATER); return [X + lx * c + lz * s, Z - lx * s + lz * c, WATER]; };
const S_ = CITY.street, spot = (x, z, x2, z2) => { const [a, b] = at(x, z), [c, d] = at(x2, z2); return [a, b, Math.atan2(-(c - a), -(d - b))]; };
{ const [x, z] = at(-4, -96); mapMark('mark', 'The Harbour', x, z, 'port'); }

/* the hill's foot behind the back wall and beyond the two side ones, let down out of sight: the land cannot fall sheer, and it leaned in through the stone (what is over it there is the terraces' own floor) */
const [OX, OZ] = at(0, 0), hollow = (() => { const c = [[-56, -156], [48, -156], [-56, -84], [48, -84]].map(([x, z]) => at(x, z)), X = c.map((q) => q[0]), Z = c.map((q) => q[1]); return { box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], y(x, z, h) { const C = Math.cos(WATER), N = Math.sin(WATER), dx = x - OX, dz = z - OZ, u = dx * C - dz * N, v = dx * N + dz * C; return u > -54.6 && u < 46.6 && v > -154.4 && v < -84 ? Math.min(h, -14) : h; } }; })();

export const HARBOUR = {
  id: 'harbour', order: 6, land: [hollow], replaces: ['harbour', 'harbour-ships'],
  *build(g, zone) {
    const near = new THREE.Group(), out = { fires: [], smokes: [], lit: [], lamps: [] }; near.name = 'mark:harbour:near'; g.add(near); const S = (n) => new Part(zone, n), done = function* (q) { yield; yield* q.into(g, near); };
    { const q = S('arches'); yield* stone(q); yield* done(q); }
    { const q = S('deck'); yield* top(q); channel(q); bridge(q, { k: 2, long: 8, half: 2.6, w: -112 }); yield; for (const [x, z, k] of [[16, -112, 'fish'], [26, -112, 'fish'], [36, -112, 'cloth'], [16, -127, 'pots'], [26, -127, 'fish'], [36, -127, 'cloth']]) stall(q, x, z, k); basket(q, 21, TOP, -119.5, 1.25, out.fires); basket(q, -9.6, TOP, -97, 1.25, out.fires); basket(q, -36, TOP, -128, 1.25, out.fires); crane(q, 38, -90.6, TOP, -Math.PI / 2 - 0.35, 5.6, TOP - 6); crane(q, -34, -90.6, TOP, -Math.PI / 2 + 0.2, 5.6, TOP - 11); seat(q); yield* done(q); }
    { const q = S('quay'); yield* quay(q); jetties(q); hang(q); yield; for (const [x, z] of [[-29, -141], [12.2, -142.6], [30, -142.4]]) basket(q, x, QY, z, 1.05, out.fires, 1); crane(q, 17.6, -139.2, QY, -Math.PI / 2 - 0.2, 3.6, QY + 1.4); crane(q, -25, -139.2, QY, -Math.PI / 2, 3.6, QY + 1.9); yield* fleet(g, q); yield* done(q); }
    make(g, zone); yield; out.smokes.push(...river(g)); yield;
    /* what lies about, from the house kit */
    const D = begin(g, zone, { id: 'harbour' }), put = (what, x, z, y, face, id) => D.thing(what, { s: S_ - x, w: z, y, face, ...(id ? { id } : {}) });
    for (const [w, x, z, f] of [['barrel', 6, -143.4, 'water'], ['nets', 20, -143.6, 'water'], ['sacks', 24.6, -143.4, 'water'], ['barrel', 36, -143.4, 'water'], ['logs', 41, -143.2, 'water'], ['sacks', -13.4, -143.4, 'water'], ['nets', -8, -143.6, 'water'], ['barrel', -37.6, -143.0, 'water'], ['hides', 40, -150.6, 'water'], ['logs', 33, -150.8, 'water'], ['barrel', 28.6, -150.6, 'water'], ['sacks', -49.6, -150.4, 'in']]) put(w, x, z, QY, f);
    for (const [w, x, z, f] of [['fish', 31, -103, 'water'], ['fish', 22, -103, 'water'], ['boat', 38, -138, 'water'], ['nets', 28, -139, 'water'], ['barrel', 40.8, -119.6, 'out'], ['sacks', -48.6, -142, 'in'], ['barrel', -37, -147, 'out'], ['logs', -48.4, -121, 'in'], ['hides', -40, -104, 'water'], ['boat', -31, -103, 'water'], ['bench', -33, -130.4, 'water'], ['bench', 12.5, -97, 'water'], ['heap', 42, -98, 'in'], ['heap', -48, -95, 'in'], ['sledge', -30, -139, 'cliff']]) put(w, x, z, TOP, f);
    const kit = yield* D.done(); for (const k of ['fires', 'smokes', 'lit', 'lamps']) out[k].push(...(kit[k] || [])); out.houses = kit.houses;
    /* dark under the arches, more the further in; dry; and the lanterns of the place that is yours */
    const [cx, cz] = at((W + E) / 2, (LIP + BACK) / 2), C = Math.cos(WATER), N = Math.sin(WATER), hx = Math.abs(C) * 53 + Math.abs(N) * 37, hz = Math.abs(N) * 53 + Math.abs(C) * 37, [mx, mz] = at(-4, -58), [ox, oz] = at(0, 0);
    gloomMap({ zone: 'mark', x: cx, z: cz, hx, hz, dark: 0.27, mouth: [mx, mz], ramp: [34, 92] }, (x, z) => { const dx = x - ox, dz = z - oz, u = dx * C - dz * N, v = dx * N + dz * C; return u > W - 3.6 && u < E + 3.6 && v > BACK - 4 && v < LIP - 2 ? UNDER + 1.5 : null; });
    shelter({ id: 'mark:harbour', zone: 'mark', x: cx, z: cz, yaw: WATER, hx: (E - W) / 2, hz: 31, top: UNDER, floor: -2, kind: 'stone', open: true });
    for (const [x, y, z] of [...LANTERNS, ...HUNG]) { const w = world(x, y, z); GLOWS.push({ zone: 'mark', x: w.x, y: w.y, z: w.z, r: 0.75, glow: true, dark: 1, reach: 26, color: [1, 0.62, 0.3] }); }
    { const [x, z] = at(...BERTH.ship), [fx, fz] = at(...BERTH.foot); Gangway.add('mark', { region: 'mark', ship: [x, z, WATER], foot: [fx, QY + 0.08, fz], rail: [-3.4, 3.16, 0], run: BERTH.run }); }
    const bits = near.children.slice(), eye = new THREE.Vector3(); near.updateMatrixWorld = function (f) { THREE.Group.prototype.updateMatrixWorld.call(this, f); if (!G.camera) return; eye.setFromMatrixPosition(G.camera.matrixWorld); for (const m of bits) { const s = m.geometry.boundingSphere; m.visible = eye.distanceTo(s.center) < s.radius + 90; } };
    for (const f of out.fires) out.lit.push([f.x, f.y, f.z, 1, 0.62, 0.28, 12]); for (const [x, y, z] of [...LANTERNS, ...HUNG]) { const w = world(x, y, z); out.lit.push([w.x, w.y, w.z, 1, 0.62, 0.28, 12]); }
    return out;
  },
  tick(dt, p) { ride(U.uTime.value); lifts(dt, p); haul(dt); },
  /* the fall into the harbour's mouth, loudest out on the water before it, and under the arches a roar behind everything */
  mix(m) { const p = G.player.pos, [s, w] = off(p.x, p.z), d = Math.hypot(s - CITY.river, w + 82); if (d < 95) m.falls = Math.max(m.falls || 0, (1 - d / 95) ** 1.6 * (p.y > 30 ? 0.6 : 1)); return m; },
  views: [{ jump: 'mark-harbour', name: 'The Mark: under the arches' }],
  jumps(kit) {
    return {
      'mark-harbour-sail': { name: 'The Mark: into the harbour', what: 'at the wheel of your ship, close before three great arches at the foot of the snowy city, with a river falling between two of them. Her sails are in. An empty jetty with two lanterns waits for her under the middle arch, on the left', hour: 9.6, zone: 'mark', say: 'Go in under the middle arch. Take her sails in early, and tie up at the jetty on the left.', at: aboard(0, SHIP.helm[2] + 0.74), y: SHIP.quarter + 0.02, setup() { kit.glider(200); setFlag('hull'); setFlag('ship', 'markharbour'); }, open() { G.sail.sync(); G.sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.1; } },
      'mark-harbour-deck': { name: 'The Mark: the fish market', what: 'on the deck over the harbour, among the stalls, on a cold morning. The great stair goes up behind the market and the river runs past it to fall off the edge. The stair down to the ships is behind the stalls', hour: 10.2, zone: 'mark', say: 'Look over the wall at the edge, where the river goes over.', at: spot(8, -119, 34, -122), y: TOP + 0.02, pitch: -0.04, setup() { kit.glider(200); } },
      'mark-harbour-lift': { name: 'The Mark: the harbour’s lifts', what: 'on the quay under the arches, before two planks that go up on ropes through the roof into the city. One waits in front of you', hour: 11, zone: 'mark', say: 'Stand on it. It goes up by itself in a few seconds.', at: spot(LIFT.xs[0] + 0.3, -146.2, LIFT.xs[0], -152), y: QY + 0.02, pitch: 0.02, setup() { kit.glider(200); }, open() { set(0); } },
    };
  },
};
void on;
