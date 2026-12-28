/* global THREE */
// Godric, the trader (Session 3962; docs/story/the-deepwood-lines.md, section 7, chosen by Michael on 28 Dec 2026, #3444). Every word is in game/wick-folk-words.js.
//   his day      before his counter by the road from seven until seven, a folded coat over his hands; then in at his own door. What he sells and buys is
//                world/hearthwick-sellers.js's, asked for in his talk and nowhere else
//   the boots    on the counter: he turns them round, so that the name inside is to the wall, the first time you ask
//   sold         the frame by the market cross is hung with coats
//   after the fire   a pile of blankets at the counter's end, with no price on it
import { G } from '../game/ctx.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { burnt, rider, town } from '../game/wick.js';
import { GODRIC } from '../game/wick-folk-words.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { TRADER } from './hearthwick.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { between, box, ease, floorAt, resident, thing } from './wickprops.js';

const met = () => sit('godric:met'), once = (k) => () => { met(); sit('godric:' + k); }, SHOW = 'Let me see what you have.';
const picks = {}; for (const n in GODRIC.nodes) GODRIC.nodes[n].opts.forEach((o, i) => { if (o[0] === SHOW) picks[n + ': ' + i] = () => G.emit('shop', 'wick-trader'); });
export const Godric = sitter('godric', { words: GODRIC, picks, when: {
  'The first time': () => true,
  'Any other time': () => !!sat('godric:met'),
  'You told Wat to sell: once': () => town() === 'sell' && !sat('godric:sold'),
  'You told Wat to keep them: once': () => town() === 'keep' && !sat('godric:kept'),
  'You said sell, and the quiet rider has come: once': () => town() === 'sell' && !!rider() && !sat('godric:ridersold'),
  'You have seen Ashenmoor burned': () => burnt() && (town() !== 'sell' || !rider() || !!sat('godric:ridersold')) /* (what is said once goes first: the page's section 13) */,
  'you have not asked': () => !sat('godric:boots'),
}, does: { first: met, sold: once('sold'), kept: once('kept'), ridersold: once('ridersold'), blankets: met, boots: () => sit('godric:boots') } });

const P = (lx, lz) => [TRADER.x + lx, TRADER.z + lz], STAND = P(1.32, -TRADER.d - 1.0), DOOR = P(-3.0, -TRADER.d - 0.55), BOOTS = P(1.98, -TRADER.d - 0.34), PILE = P(4.2, -TRADER.d - 0.75), FRAME = [342.5, 395.6, 0.12];
const carries = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.17, 1.06 + 0.004 * Math.sin(t * 1.3), -0.31); P.lh.set(-0.17, 1.06 + 0.004 * Math.sin(t * 1.3), -0.31); P.rd.set(-0.2, 0.2, -0.95); P.head = 0.01 + 0.03 * Math.sin(t * 0.4); };
const FACE = Math.atan2(-(BOOTS[0] - STAND[0]), -(BOOTS[1] - STAND[1])), TURN = [0.7, 1.7];
const turns = (P, t) => { const e = T.e(), k = ease(0.2, TURN[0], e) * (1 - ease(TURN[1], TURN[1] + 0.7, e)); P.rw = P.lw = 1; P.lh.set(-0.17 + 0.03 * k, 1.06, -0.31); P.rh.set(0.17 - 0.1 * k, 1.06 + 0.12 * k, -0.31 - 0.32 * k); P.rd.set(-0.2, 0.1, -0.95); P.lean = 0.14 * k; P.head = -0.25 * k; };
LINE_MOOD.godric = { '*': 'pleased', first: 'pleased', ask: 'wary', loft: 'wary', boots: 'afraid', any: 'pleased', sold: 'pleased', kept: 'tired', ridersold: 'sad', blankets: 'wary' };
LOOKS.godric = { fair: 0.42, faceSeed: 6, skin: 0xc79474, hair: 0x54381f, hairStyle: 'short', beard: 0x54381f, tunic: 0x3f5a4c, sleeve: 0xc8b48c, trousers: 0x3a3028, boots: 0x2e1e14, leather: 0x4a3020, trim: 0x8a6a34, bulk: 1.16, shoulders: 1.0, skirt: 'long' };
SCALE.godric = 0.97;
/* a coat on a peg: its shoulders at the top, its skirts a little open, two sleeves that hang */
function coat(M, x, y, z, hex, s) { M.ink(hex, SURF.cloth, 0.1); M.box(x, y - 0.1, z, 0.045, 0.06, 0.19 * s).box(x, y - 0.38, z, 0.055, 0.26, 0.17 * s).box(x, y - 0.8, z, 0.07, 0.2, 0.2 * s); for (const k of [-1, 1]) M.box(x, y - 0.4, z + k * 0.225 * s, 0.045, 0.3, 0.045); M.ink(0x2c221a, SURF.wood, 0.05).box(x, y + 0.02, z, 0.012, 0.05, 0.012); }
let PL = null;
const settle = (T) => { if (!T.coats) return; T.coats.visible = T.last.visible = town() === 'sell'; T.rail.dead = town() !== 'sell'; T.pile.visible = burnt(); };
export const T = resident('godric', {
  name: 'Godric', title: 'Trader', start: STAND,
  make(T) {
    const y = floorAt(...STAND), [fx, fz, fy] = FRAME, sy = heightAt(fx, fz), F = G.Zones.deepwood.groundAt(...DOOR, heightAt(...DOOR) + 1.2), shelf = G.builtOf.deepwood.hearthwick.AT.shelf, Z = G.Zones.deepwood;
    PL = { counter: { x: STAND[0], z: STAND[1], y, yaw: 0, does: carries, by: [[DOOR[0], DOOR[1] - 1.1]] }, in: { x: DOOR[0], z: DOOR[1], y: F, yaw: Math.PI, in: true, by: [[DOOR[0], DOOR[1] - 1.1]] } };
    T.held = T.add(thing([[box(0.29, 0.026, 0.22, 0, 0, 0), 0x7a4a36], [box(0.285, 0.024, 0.205, 0.003, 0.025, 0.006), 0x84523c], [box(0.13, 0.014, 0.2, -0.02, 0.044, 0.004, 0.06), 0x5a3628], [box(0.29, 0.3, 0.018, 0, -0.14, -0.112), 0x7a4a36], [box(0.075, 0.38, 0.03, 0.09, -0.17, -0.13, 0, 0.04), 0x6e4230], [box(0.075, 0.34, 0.03, -0.08, -0.15, -0.13, 0, -0.05), 0x6e4230]]));
    const boot = (s) => [[box(0.075, 0.2, 0.09, s * 0.05, 0.12, 0.03), 0x5a3a22], [box(0.075, 0.065, 0.2, s * 0.05, 0.036, -0.02), 0x5a3a22], [box(0.08, 0.014, 0.21, s * 0.05, 0.007, -0.02), 0x2a1c12], [box(0.081, 0.025, 0.096, s * 0.05, 0.21, 0.03), 0x7a5636]];
    T.boots = T.add(thing([...boot(-1), ...boot(1), [box(0.05, 0.02, 0.002, 0, 0.196, 0.077), 0xd8caa4]])); T.boots.position.set(BOOTS[0], shelf, BOOTS[1]);
    const M = new Mesher(3966); M.at(fx, sy, fz, fy).ink(0x4a3320, SURF.wood, 0.08).box(0, 2.0, 0.45, 1.55, 0.03, 0.03); [0x3c4a5a, 0x6a4a34, 0x4e5440, 0x7a3e30, 0x54483c, 0x40403e].forEach((h, i) => coat(M, -1.26 + i * 0.42, 1.95, 0.45, h, 0.9 + (i % 3) * 0.08)); T.coats = T.add(M.mesh('hearthwick:coats'));
    { const E = new Mesher(3983); E.at(0, 0, 0); coat(E, 0, 0, 0, 0x6e5c3c, 0.9); T.last = T.add(E.mesh('hearthwick:coat')); T.last.matrixAutoUpdate = true; T.last.position.set(fx + 1.26 * Math.cos(fy) + 0.45 * Math.sin(fy), sy + 1.95, fz - 1.26 * Math.sin(fy) + 0.45 * Math.cos(fy)); T.last.rotation.y = fy; }   /* the end one is by itself: somebody tries it on (world/wickstreet-crowd.js; Session 3980) */
    { const s = Math.sin(fy), c = Math.cos(fy); T.rail = Z.box(fx + 0.45 * s, fz + 0.45 * c, 1.5, 0.26, fy, sy - 1, sy + 2.0); }
    const B = new Mesher(3967), py = topAt(...PILE); B.at(PILE[0], py, PILE[1], 0.12); for (const [i, h] of [0x7c7466, 0x6a5e4c, 0x8a8474, 0x5c5a54, 0x7a6e58].entries()) B.ink(h, SURF.cloth, 0.08).box((i % 2) * 0.012, 0.035 + i * 0.07, 0, 0.27 - (i % 3) * 0.008, 0.034, 0.2 + (i % 2) * 0.01, i * 0.05); T.pile = T.add(B.mesh('hearthwick:blankets'));
    settle(T);
  },
  where(T) { const h = G.sky.hour; return !T.talks() && (h < 7 || h >= 19) ? PL.in : PL.counter; },
  during: (n, T, f) => { f.face = n === 'boots' && T.e() < TURN[1] + 0.3 ? FACE : null; return n === 'boots' ? turns : carries; },
  after(T) {
    if (!T.boots) return; const asked = !!sat('godric:boots'), k = T.line === 'boots' ? ease(TURN[0], TURN[1], T.e()) : asked ? 1 : 0; T.boots.rotation.y = Math.PI * (1 - k) + 0.1;   /* (the name is at the heel: to the road, and then to the wall) */
    T.held.visible = false; if (T.vis && (T.at === PL.counter)) between(T.folk, T.held, 0.035, 0.02);
  },
  away: settle,
});
/* whatever is highest where the pile lies: a crate */
const topAt = (x, z) => G.Zones.deepwood.groundAt(x, z, heightAt(x, z) + 2.2);
/* at his counter now: what the shop asks (world/hearthwick-sellers.js) */
export const atCounter = () => (G.zone === 'deepwood' && T.vis && PL && T.at === PL.counter && !T.folk.busy() ? T.folk : null);
G.godric = { T, PLACES: () => PL, atCounter };
