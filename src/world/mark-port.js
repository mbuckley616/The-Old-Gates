/* global THREE */
/* The Mark, piece 7: Port Blackhand, where the free captains lie (Session 4028). What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: x 390 to 650, z 580 to 830.
   A town made of ships, on a shelf of rock over a black beach. Nobody here has ever built a house: a ship that is taken is stripped on the slip in the west of the cove, and what is left
   of her is hauled up, turned over and lived in. This file says where everything is; `mark-port-build.js` draws what is not a house, `mark-port-works.js` is what that is drawn with, and
   the small hulls and sheds are the kit's (mark-kit.js). One comes in by land under two crossed horns and down a ramp, or by sea to one of two jetties; the two roads are one lane of old
   deck planks that passes the captains' hall and the great black hand. Doors with a lamp are for rooms that are yet to be (`DOORS`), and where people will stand is `STAND` */
import * as Land from './land.js';
import { G } from '../game/ctx.js';
import { begin } from './mark-kit.js';
import { berth } from './seaships-kinds.js';
import { clamp, lerp, rng } from '../core/util.js';
import { Works, plankWay, hung, perch, flight, OAK, PALE, TAR } from './mark-port-works.js';
import * as B from './mark-port-build.js';

const PI = Math.PI;
/* ---------------- where everything is ---------------- region's metres; `yaw` its front along (sin yaw, cos yaw) */
const RAMP = [[482, 642.6, 19.4], [489, 645.4, 18], [496.5, 649.6, 16.4], [502.5, 657, 14.6], [505.5, 666, 12.8], [507.5, 676, 10.9], [510, 685.5, 9.0], [512, 690, 8.25]];
const GATE = { x: 490.5, z: 646, yaw: 1.08 }, HALLAT = { x: 551, z: 654.5, y: 9 }, HAND = { x: 528, z: 684, yaw: -0.12 }, PROWAT = { x: 592, z: 727, yaw: -0.32 }, WHARF = { x0: 499, x1: 606, z0: 751, z1: 770, y: 3.4 }, ROOF = { x: 573, z: 758.5 }, SLIP = { x: 450, z: 775 }, KETTLE = { x: 474, z: 757 };
const JETTIES = [{ x: 540, half: 2, end: 812 }, { x: 586, half: 1.8, end: 808 }];
const SHIPS = [{ x: 545.9, z: 798, yaw: PI, side: 1, from: 542 }, { x: 580.4, z: 797, yaw: PI, side: -1, from: 584.2 }];
const LANES = [
  { half: 2.5, pts: [...RAMP.map(([x, z]) => [x, z]), [518, 699], [527, 707], [533, 718], [537, 733], [540, 751.4]] },   /* from the gate to the first jetty */
  { half: 2.1, pts: [[512, 690], [524, 679.5], [544.5, 674.6], [562, 677], [580, 686], [588, 700], [590, 716]] },   /* before the captains' hall, round to the light */
  { half: 1.9, pts: [[533, 718], [514, 719.5], [492, 721], [474, 726], [464, 738], [461, 749]] },   /* west, to the slip */
  { half: 1.9, pts: [[533, 718], [552, 717], [572, 721], [583, 729], [586, 740], [587, 751.4]] },   /* east, under the light, to the second jetty */
  { half: 1.6, pts: [[461, 749], [475, 749.5], [499, 756]] },   /* along the top of the beach */
];
/* the kit's houses: [kind, x, z, front (degrees from south, west is minus), more] */
const HOUSES = [
  ['hull', 474, 673, 40, {}], ['hull', 488, 690, 62, {}], ['hull', 470, 696, 18, {}], ['store', 487, 667, 60, {}],
  ['hull', 497, 708, 4, {}], ['hull', 476, 711, 8, {}], ['hull', 552, 703, 178, { width: 19 }], ['shed', 566, 698, 120, {}],
  ['hull', 515, 733, 186, { id: 'alehouse', opens: true, width: 23, depth: 8, tall: 4.6, lit: 1, smoke: null }], ['hull', 490, 735, 176, { id: 'west', width: 18, smoke: null }], ['hull', 556, 732, 184, { id: 'keel', width: 19, tall: 4.4, smoke: null }], ['shed', 573, 735, 190, {}],
  ['shed', 512, 746.5, -4, {}], ['shed', 523, 747, 3, {}], ['store', 551, 746, 0, {}], ['shed', 561, 747, -3, {}],
  ['hull', 575, 703, -60, { width: 16 }], ['store', 571, 672, -20, {}], ['store', 540, 638, 170, {}], ['hull', 519, 641, 74, { width: 15 }],
  ['shed', 458, 731, 60, { id: 'wright', opens: true, width: 9, depth: 7 }], ['hull', 449, 742, 82, { width: 17 }], ['hull', 455, 712, 60, { width: 16 }], ['shed', 483, 752, 200, {}],
];
/* [what, x, z, front in degrees, `true` on the wharf's boards] */
const THINGS = [
  ['nets', 505, 753.2, 0, true], ['fish', 517.5, 753, 0, true], ['fish', 526, 753.2, 0, true], ['barrel', 548, 753, 0, true], ['sacks', 555, 753, 0, true], ['nets', 600, 753.4, 0, true], ['fire', 531.5, 760, 0, true], ['fire', 508, 762, 0, true], ['bench', 534.5, 761.5, -60, true], ['nets', 602, 763, -90, true],
  ['boat', 478, 773, 30], ['boat', 486, 768.5, 14], ['boat', 494, 773, -8], ['boat', 428, 777, 60], ['boat', 435, 768, 40], ['fish', 470, 741, 100], ['fish', 474, 742.5, 100], ['hides', 499, 727, 176], ['logs', 503, 713.6, 5], ['logs', 484, 716, 8], ['heap', 541, 709, 0], ['heap', 507, 725, 0], ['heap', 479, 688, 60], ['heap', 580, 694, 0], ['sledge', 519, 676.5, 40], ['skis', 481.5, 717, 8], ['barrel', 503, 726.8, 186], ['bench', 507, 727, 186], ['barrel', 527, 727.4, 186], ['sacks', 548, 739.6, 184], ['banner', 541.8, 725, -80], ['banner', 531.6, 733, 100], ['banner', 501, 697, 60], ['banner', 499.4, 659.6, 75],
  ['fire', 545, 721.6, 180], ['fire', 470, 745, 90], ['fire', 495, 700.5, 40], ['logs', 442, 762.5, 90], ['hides', 465, 719.6, 20], ['nets', 480, 738, 176], ['antlers', 0, 0, 0],
].filter((t) => t[1]);
export const DOORS = ['the captains’ hall', 'alehouse', 'wright'];   /* (a room each: piece 16) */
/* people, for piece 17: [x, z, yaw, what they would be at] */
export const STAND = [[492, 650, 1.1, 'the gate’s watch'], [531, 692, 2.8, 'by the great fire'], [523, 694, 1.2, 'by the great fire'], [544.5, 673.5, 0, 'the hall’s door'], [571, 755, 0, 'selling, under the long roof'], [565.5, 763, PI, 'buying'], [533, 763, 0.4, 'by the wharf’s fire'], [540, 803, 0, 'the jetty’s end'], [458, 757, 0, 'the windlass'], [471, 758.5, 1.6, 'the tar'], [443, 771, 1.6, 'the wright, at the prize'], [519, 754.8, 0, 'at the fish'], [510, 727, PI, 'outside the alehouse'], [588, 726, 0, 'in the lee of the light']];

/* ---------------- the ground ---------------- the road stopped fifteen metres up on the end of a spur: it comes down to the shelf now by a ramp; the wharf's bank is cut back under its boards, the cove is dug
   deep enough to lie a ship in, and the light stands on a level place */
const rampAt = (x, z) => { let best = 1e9, y = 0; for (let i = 1; i < RAMP.length; i++) { const [ax, az, ay] = RAMP[i - 1], [bx, bz, by] = RAMP[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; y = lerp(ay, by, t); } } return [best, y]; };
const LAND = [
  { box: [472, 530, 630, 702], y: (x, z, h) => { const [d, y] = rampAt(x, z), o = Math.max(0, d - 4.2), k = clamp((x - 478) / 6, 0, 1); return lerp(h, clamp(h, y - o * 0.95, y + o * 1.1), k); } },
  { box: [494, 611, 742, 774], y: (x, z, h) => { const k = clamp((z - 742) / 9, 0, 1) * clamp((x - 494) / 5, 0, 1) * clamp((611 - x) / 5, 0, 1); return Math.min(h, lerp(h, Math.min(h, 3.12), k)); } },
  { box: [532, 596, 774, 828], y: (x, z, h) => { const e = Math.max(0, 540 - x, x - 588, 782 - z, z - 820) / 8; return Math.min(h, lerp(-3, h, clamp(e, 0, 1))); } },
  { box: [578, 606, 713, 741], y: (x, z, h) => lerp(4.95, h, clamp((Math.hypot(x - PROWAT.x, z - PROWAT.z) - 8) / 5, 0, 1)) },
  { box: [514, 542, 670, 704], y: (x, z, h) => lerp(8.3, h, clamp((Math.hypot(x - 527.6, z - 688) - 6) / 5, 0, 1)) },
];

const laneD = (x, z) => { let best = 1e9, to = null; for (const l of LANES) for (let i = 1; i < l.pts.length; i++) { const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - l.half; if (d < best) { best = d; to = [ax + dx * t, az + dz * t]; } } return [best, to]; };
/* what the kit does not know is there: [x, z, radius] */
const KEEP = [[551, 655, 0], [HAND.x, 688, 9.5], [PROWAT.x, PROWAT.z, 8.5], [GATE.x, GATE.z, 9], [SLIP.x, SLIP.z, 13], [KETTLE.x, KETTLE.z, 6], [450, 753, 5], [573, 727.5, 3.5], [537, 672, 6], [474, 733, 5]];
/* small hulls, sheds and stores put wherever one goes in: near a lane, its front to it or its end, off whatever stands. The same ones every time */
function fill(D) {
  const r = rng('mark:port:fill'); let n = 0; for (let i = 0; i < 1500 && n < 27; i++) {
    const x = 436 + r() * 164, z = 632 + r() * 118, k = r(), kind = k < 0.5 ? 'hull' : k < 0.86 ? 'shed' : 'store', w = kind === 'hull' ? 11.5 + r() * 4 : 4.2 + r() * 2.4, d = kind === 'hull' ? 5 + r() * 1.2 : 4 + r() * 1.6, [near, to] = laneD(x, z); if (near > 15 || near < 3.4) continue;
    const yaw = Math.atan2(to[0] - x, to[1] - z) + (r() < 0.28 ? PI / 2 : 0) + (r() - 0.5) * 0.5, c = Math.cos(yaw), s = Math.sin(yaw), P = []; for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) P.push([x + u * (w / 2 + 0.6) * c + v * (d / 2 + 0.5) * s, z - u * (w / 2 + 0.6) * s + v * (d / 2 + 0.5) * c]);
    if (P.some(([a, b]) => laneD(a, b)[0] < 1 || rampAt(a, b)[0] < 9 || !D.free(a, b, 0.55) || KEEP.some(([X, Z, R]) => R && Math.hypot(a - X, b - Z) < R) || (Math.abs(a - 551) < 31 && b > 643 && b < 672) || b > 749.5)) continue; const Y = P.map(([a, b]) => Land.heightAt(a, b)), hi = Math.max(...Y); if (hi - Math.min(...Y) > 1.9 || hi > 13) continue;
    D.house({ kind, x, z, yaw, width: w, depth: d, id: 'fill' + n++, ...(kind === 'hull' ? { tall: 2.9 + r() * 0.7 } : {}), smoke: r() < 0.3 });
  }
}
/* ---------------- the way over the roofs ---------------- from the light's first floor by a hung bridge to a stand on posts, over two ships' keels and the lane between them, and down at the west */
function upper(q, D) {
  /* (their chimneys would stand in it: these three have none, and the alehouse a pipe of iron to one side) */
  const a = D.find('keel'), b = D.find('alehouse'), c = D.find('west'), ya = a.top + 0.35, yb = b.top + 0.35, yc = c.top + 0.35, s0 = [586.15, 4.95 + B.PROW.p1, 726.5], p = [572.6, 10.2, 727.6];
  perch(q, p[0], p[1], p[2], 0, 1.3, 1.2, p[1] - Land.heightAt(p[0], p[2]) + 0.8, [0, 2]); hung(q, [p[0] + 1.3, p[1], p[2]], s0, 0.72, 0.02);
  const deck = (h, y) => perch(q, h.x, y, h.z, 0, 2.6, 1.35, 1.0, [0, 2]); deck(a, ya); deck(b, yb); deck(c, yc);
  hung(q, [a.x + 2.6, ya, a.z], [p[0] - 1.3, p[1], p[2]], 0.72, 0.02); hung(q, [b.x + 2.6, yb, b.z], [a.x - 2.6, ya, a.z], 0.72, 0.035); hung(q, [c.x + 2.6, yc, c.z], [b.x - 2.6, yb, b.z], 0.72, 0.025);
  for (const u of [-6.5, 6.5]) { q.at(b.x + u, b.top - 2.6, b.z - 2.2, 0); q.b.ink(0x26282c, 0, 0.05).drum(0, 0, 0, 0.2, 0.18, 3.1, 8).drum(0, 3.25, 0, 0.36, 0.05, 0.22, 8); q.post(0, 0, 0.2, 0, 3).smoke(0, 3.5, 0, 0.5); }
  /* and down */
  const x1 = c.x - 8.4, g = Land.heightAt(x1 - 8.6, c.z) + 0.1; perch(q, c.x - 5.5, yc, c.z, 0, 2.9, 0.9, 1.4, [0, 2]); q.at(x1, 0, c.z, 0); flight(q, q.b, 1, -8.6, 0, g, yc, 0, 0.75); for (const u of [-0.2, -3, -6]) for (const e of [-1, 1]) q.b.ink(TAR[1], 4).spar([u, 4, e * 0.8], [u, yc + (g - yc) * -u / 8.6 - 0.1, e * 0.8], 0.11, 0.1, 6);
}
const MASTS = [[518.5, 693, 15, 0x7e2a20, 0.4], [497.5, 664, 12, 0x2a2830, 1.2], [532, 745.5, 14, 0x7e2a20, 0.2], [603.6, 753.2, 13, 0x7e2a20, -0.3], [544, 687, 11, 0x2a2830, 2.2], [467, 744, 12, 0x7e2a20, 0.9]];
const LINES = [[546, 710.5, -8, 5, 0], [522, 712, 25, 4.4, 1], [503, 686, 70, 5, 1], [484, 727, 4, 5, 0], [570, 690, -30, 4.5, 1], [479, 742.5, 10, 6, 0], [566, 712, 5, 4.5, 0], [548, 680.5, -10, 4, 1]];

/* ---------------- all of it raised ---------------- */
let trims = [], moored = [];
function* raise(g, zone) {
  const out = { fires: [], smokes: [], lamps: [], lit: [], chests: [], spots: [] }, y = (x, z) => Land.heightAt(x, z); trims = []; moored = [];
  /* what one Works drew, as two meshes: the thing, and its trim for near by */
  const own = function* (name, seed, fn) { const q = new Works(zone, seed), r = fn(q); yield; for (const k of ['fires', 'smokes', 'lamps', 'lit']) out[k].push(...q[k]); for (const [m, n] of [[q.b, name], [q.t, name + ':trim']]) { const w = m.meshSteps('mark:port:' + n); let v; while (!(v = w.next()).done) yield; const M = v.value; if (!M.geometry.attributes.position.count) continue; g.add(M); if (m === q.t) { M.visible = false; trims.push(M); } } yield; return r; };
  const paving = new Works(zone, 41); for (const l of LANES) { plankWay(paving.b, paving.r, l.pts, l.half, { inks: OAK.concat(PALE, TAR.slice(1, 2)) }); yield; } { const w = paving.b.meshSteps('mark:port:paving'); let v; while (!(v = w.next()).done) yield; v.value.castShadow = false; g.add(v.value); }
  yield* own('gate', 51, (q) => { q.at(GATE.x, rampAt(GATE.x, GATE.z)[1], GATE.z, GATE.yaw); B.gate(q); B.kerbs(q, RAMP); });
  const door = yield* own('hall', 52, (q) => { q.at(HALLAT.x, HALLAT.y, HALLAT.z); return B.hall(q); });
  yield* own('hand', 53, (q) => { q.at(HAND.x, 8.3, HAND.z, HAND.yaw); B.fist(q); });
  const nest = yield* own('light', 54, (q) => { q.at(PROWAT.x, 4.95, PROWAT.z, PROWAT.yaw); return B.prow(q); });
  yield* own('wharf', 55, (q) => B.wharf(q, WHARF, JETTIES));
  yield* own('roof', 56, (q) => { q.at(ROOF.x, WHARF.y, ROOF.z, 0); B.longroof(q); });
  yield* own('slip', 57, (q) => { q.at(SLIP.x, y(SLIP.x, SLIP.z), SLIP.z, PI / 2); B.slip(q, 0.105); q.at(SLIP.x, y(SLIP.x, 753), 753, 0); B.windlass(q, 7.5); });
  yield* own('tar', 58, (q) => { q.at(KETTLE.x, y(KETTLE.x, KETTLE.z), KETTLE.z, -0.3); B.kettle(q); for (const [x, z, a, l, n, k] of [[437, 757, 0.15, 3.4, 5, 0], [436.6, 761, 0.05, 3.0, 3, 1], [462.5, 763, 1.5, 3.2, 4, 0], [463, 771.5, 1.62, 2.8, 2, 1]]) { q.at(x, y(x, z), z, a); B.stack(q, l, n, k ? OAK : PALE); } });
  /* her crews' ships, tied up with their bows to the sea, and a plank to each */
  for (const [i, s] of SHIPS.entries()) { const S = berth('raider', 'mark', 41 + i); yield; S.root.matrix.makeRotationY(s.yaw).setPosition(s.x, 0, s.z); S.root.matrixWorldNeedsUpdate = true; S.trim(0, 0, 0); S.deck.zone = 'mark'; S.deck.set(s.x, 0, s.z, s.yaw, 0, 0, true); S.deck.lay(); g.add(S.root); moored.push({ S, s }); for (const [x, Y, z] of S.lamps) out.lit.push([s.x - x, Y, s.z - z, 1, 0.3, 0.16, 7]); }
  yield* own('planks', 59, (q) => { for (const s of SHIPS) { const z = s.z + 3.8; B.gangplank(q, s.from, z, s.side, 2.25, 0.98, 2.0, 3.1, 0.86); B.ties(q, s); } });
  /* the houses, and all that lies about; then as many more as there is room for beside the lanes */
  const D = begin(g, zone, { id: 'port' }), rad = (d) => d * PI / 180; for (const [kind, x, z, a, more] of HOUSES) D.house({ kind, x, z, yaw: rad(a), ...more }); for (const [what, x, z, a, up] of THINGS) D.thing(what, { x, z, yaw: rad(a), ...(up ? { y: WHARF.y } : {}) });
fill(D); yield;
  yield* own('upper', 60, (q) => upper(q, D)); yield* own('masts', 61, (q) => { for (const [x, z, h, hex, t] of MASTS) { q.at(x, z > WHARF.z0 ? WHARF.y : y(x, z), z, 0); B.mast(q, h, hex, t); } for (const [x, z, a, l, k] of LINES) { q.at(x, y(x, z), z, rad(a)); B.line(q, l, k); } });
  const kit = yield* D.done(); for (const k of ['fires', 'smokes', 'lamps', 'lit']) out[k].push(...kit[k]); out.kit = kit.kit; out.houses = kit.houses; out.door = door;
  out.chests.push({ id: 'mark:port:nest', x: nest.x, z: nest.z, y: nest.y, yaw: nest.yaw, reach: 2 });
  return out;
}
const eye = new THREE.Vector3();
export const PORT = {
  id: 'port', order: 7, replaces: ['port', 'port-ships'], land: LAND,
  clear: [{ box: [462, 604, 640, 772] }, { box: [424, 500, 700, 800] }, { poly: [[476, 634], [500, 640], [520, 690], [500, 700], [480, 654]] }],
  paint(T) { for (const l of LANES) T.bare([{ pts: l.pts, wide: l.half * 2 + 3.4 }], '#a00000'); T.disc(531, 691, 15, '#900000', 4); T.disc(456, 766, 27, '#b00000', 6); T.bare([{ box: [478, 604, 748, 776] }], '#a80000'); },
  *build(g, zone) { return yield* raise(g, zone); },
  views: [{ jump: 'mark-port-gate', name: 'The Mark: Port Blackhand from its gate' }, { jump: 'mark-port-light', name: 'The Mark: Port Blackhand from its light' }],
  jumps: (kit) => ({
    'mark-port-gate': { name: 'The Mark: the gate of Port Blackhand', what: 'on the road above the pirates’ town, before two crossed ship’s horns with a black hand over them. The whole town is below, made of old ships turned upside down. A lane of planks goes down through it to the jetties', hour: 10.2, zone: 'mark', say: 'Go down through the town to the ships.', at: [472.5, 638.3, Math.atan2(-24, -11)], pitch: 0.1, setup() { kit.glider(200); } },
    'mark-port-light': { name: 'The Mark: the light of Port Blackhand', what: 'up in half a ship that stands on her end: the harbour’s light, over the same town. One stair down, a hung bridge goes off over the roofs. A chest is on the perch over your head, for one who can leap', hour: 15.4, zone: 'mark', say: 'Go down one stair, then over the roofs by the bridge.', at: [591.4, 728.7, 1.62], y: 16.4, pitch: 0.12, setup() { kit.glider(200); } },
    'mark-port-night': { name: 'The Mark: Port Blackhand by night', what: 'by the great fire in the middle of the same town after dark, before the black hand it is named for and the captains’ hall. The cold wears you down away from a fire', hour: 21.4, zone: 'mark', say: 'Look about. A door with a lamp will be a room later.', at: [533, 697, Math.atan2(5, 13)], setup() { kit.glider(200); } },
  }),
  tick() { const c = G.camera; if (!c) return; eye.setFromMatrixPosition(c.matrixWorld); for (const m of trims) { const s = m.geometry.boundingSphere; m.visible = eye.distanceTo(s.center) < s.radius + 110; } for (const { S, s } of moored) S.show(Math.hypot(eye.x - s.x, eye.z - s.z)); },
};
