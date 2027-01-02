/* global THREE */
// Hild, mason and gravekeeper (Session 3962; docs/story/the-deepwood-lines.md, section 5, chosen by Michael on 28 Dec 2026, #3444). Every word is in game/wick-folk-words.js.
//   her day      on a block before a dressed stone with nothing on it, from half past seven until dusk, her hands in her lap. Then out at the gate and up the road to her door
//   sold         a second stone stands by the first, with a name cut in it; and once the man whose name it is has come to look at it, it lies on its face in the grass
//   kept         she has one of the nine lanterns on her knee and trims it (the rest are on the sills: world/wicklanterns.js)
//   the day      "Behind the falls somebody counted eleven days" and what follows wait for Back By Supper, which is not built: `DAY`
import { G } from '../game/ctx.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { rider, town } from '../game/wick.js';
import { HILD } from '../game/wick-folk-words.js';
import { joined } from '../actors/emptyhand.js'; import { LOOKS, SCALE } from '../actors/folk.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { box, drum, resident, thing } from './wickprops.js';

const DAY = () => false;
const met = () => sit('hild:met'), once = (k) => () => { met(); sit('hild:' + k); };
export const Hild = sitter('hild', { words: HILD, when: {
  'The first time': () => true,
  'Any other time': () => !!sat('hild:met'),
  'You told Wat to sell: once': () => town() === 'sell' && !sat('hild:sold') && !rider() /* (she speaks of a stone that stands) */,
  'You told Wat to keep them: once': () => town() === 'keep' && !sat('hild:kept'),
  'You said sell, and the quiet rider has come: once': () => town() === 'sell' && !!rider() && !sat('hild:ridersold'),
  'You said keep, and the quiet rider has come: once': () => town() === 'keep' && !!rider() && !sat('hild:riderkept'),
  'You brought her the day: any time after': DAY,
  'you have the torn tag from behind the falls': DAY,
}, does: { first: met, sold: once('sold'), kept: once('kept'), ridersold: once('ridersold'), riderkept: once('riderkept') } });

const STONE = { x: 238.6, z: 411.4 }, SEAT = { x: 238.6, z: 410.1, high: 0.42 }, SECOND = { x: 239.75, z: 411.45 }, HOME = { x: 259.9, z: 374.3 };
const y = (c, h) => h + c.dy;
const lap = (P, t, c) => { P.rh.set(0.07, y(c, 1.145), -0.3); P.lh.set(-0.07, y(c, 1.135), -0.29); P.rd.set(-1, 0, -0.1); joined(P, 3); P.lean = 0.05; P.head = -0.16 + 0.02 * Math.sin(t * 0.35); };
/* the lantern stood on her knee: one hand steadies it, the other is at the wick with a small pair of shears */
const trims = (P, t, c) => { const k = Math.max(0, Math.sin(t * 0.9)) ** 2; P.rw = P.lw = 1; P.lh.set(-0.115, y(c, 1.2), -0.34); P.rh.set(0.13 - 0.03 * k, y(c, 1.24 + 0.05 * k), -0.35); P.rd.set(-0.8, -0.1, -0.5); P.lean = 0.1; P.head = -0.4; };
const looks = (P, t, c) => { trims(P, 0, c); P.head = -0.06; };
LINE_MOOD.hild = { '*': 'calm', first: 'wary', whose: 'calm', guess: 'wary', dead: 'tired', any: 'tired', sold: 'wary', kept: 'calm', ridersold: 'sad', riderkept: 'noticing', date: 'noticing', scratches: 'calm', room: 'calm', three: 'sad', bare: 'calm', cut: 'calm' };
LOOKS.hild = { woman: true, fair: 0.35, faceSeed: 14, age: 0.6, skin: 0xb98a6c, hair: 0x8e8a82, hairStyle: 'short', tunic: 0x4c5054, sleeve: 0x8c887c, apron: 0x5a4632, trousers: 0x35322c, trim: 0x3a3c40, boots: 0x2c241c, leather: 0x32261c, skirt: 'tunic', bulk: 1.04, shoulders: 1.08 };
SCALE.hild = 1.0;
/* a stone like the yard's others, dressed. `cut`: how many lines of letters are on it */
function stone(M, x, yy, z, cut) {
  M.at(x, yy - 0.1, z).ink(0xb2ada0, SURF.block, 0.05).box(0, 0.54, 0, 0.33, 0.54, 0.075, 0, 0.9).box(0, 1.14, 0, 0.24, 0.075, 0.075, 0, 1);
  M.ink(0x56524a, SURF.plain, 0); for (let r = 0; r < cut; r++) { const n = r ? 5 : 7, wd = r ? 0.03 : 0.036, yl = 0.86 - r * 0.17; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * wd * 2.1; M.box(a, yl, -0.077, 0.005, r ? 0.034 : 0.046, 0.002); if ((i * 7 + r) % 3) M.box(a + wd * 0.5, yl + ((i * 5) % 3 - 1) * 0.03, -0.077, wd * 0.5, 0.0055, 0.002); } }
}
let PL = null;
const state = () => (town() !== 'sell' ? 'none' : rider() ? 'down' : 'up');
const settle = (T) => { if (!T.up) return; const s = state(); T.up.visible = s === 'up'; T.down.visible = s === 'down'; T.solid.dead = s !== 'up'; };
export const T = resident('hild', {
  name: 'Hild', title: 'Mason', start: [SEAT.x, SEAT.z],
  make(T) {
    const Z = G.Zones.deepwood, h = heightAt(STONE.x, STONE.z), s = heightAt(SEAT.x, SEAT.z), k = heightAt(SECOND.x, SECOND.z);
    const mesh = (name, make) => { const M = new Mesher(3965); make(M); return T.add(M.mesh('hearthwick:' + name)); };
    mesh('blank', (M) => { stone(M, STONE.x, h, STONE.z, 0); M.at(SEAT.x, s, SEAT.z).ink(0x8e8a80, SURF.block, 0.08).box(0, SEAT.high / 2 - 0.1, 0, 0.3, SEAT.high / 2 + 0.1, 0.2, 0.08, 0.85);
      /* her maul and two chisels on the grass, and chips */
      M.at(SEAT.x + 0.62, s, SEAT.z + 0.25, 0.7).ink(0x6b4f33, SURF.wood, 0.1).drum(0, 0, 0, 0.055, 0.07, 0.14, 9, true).drum(0, 0.14, 0, 0.016, 0.018, 0.15, 7, true); M.ink(0x4a4e55, SURF.plain, 0.05).box(0.2, 0.012, 0.05, 0.011, 0.011, 0.1, 0.4).box(0.27, 0.012, 0.02, 0.009, 0.009, 0.09, 0.2); });
    T.up = mesh('named', (M) => stone(M, SECOND.x, k, SECOND.z, 2));
    T.down = mesh('facedown', (M) => { M.at(SECOND.x + 0.1, k + 0.06, SECOND.z - 0.75, 0.24).ink(0xa8a396, SURF.block, 0.07).box(0, 0.02, 0, 0.33, 0.075, 0.54, 0, 0.9).box(0, 0.02, -0.6, 0.24, 0.075, 0.075, 0, 1); M.ink(0x4a3a28, 0, 0.2).box(0.02, -0.055, 0.86, 0.36, 0.02, 0.1); });
    Z.box(STONE.x, STONE.z, 0.33, 0.1, 0, h - 1, h + 1.1); Z.box(SEAT.x, SEAT.z, 0.3, 0.2, 0.08, s - 1, s + SEAT.high - 0.02); T.solid = Z.box(SECOND.x, SECOND.z, 0.33, 0.1, 0, k - 1, k + 1.1);
    T.lamp = T.add(thing([[drum(0.05, 0.06, 0.02, 0, 0.0, 0, 8), 0x3a3834], [drum(0.06, 0.05, 0.03, 0, 0.17, 0, 8), 0x3a3834], ...[0, 1, 2, 3].map((i) => [box(0.008, 0.15, 0.008, Math.cos(i * 1.571 + 0.785) * 0.055, 0.085, Math.sin(i * 1.571 + 0.785) * 0.055), 0x3a3834]), [drum(0.022, 0.02, 0.07, 0, 0.045, 0, 8), 0xe0d6b8], [new THREE.TorusGeometry(0.035, 0.005, 5, 12).translate(0, 0.21, 0), 0x3a3834]]));
    T.shears = T.add(thing([[box(0.007, 0.006, 0.1, 0.008, 0, -0.06, 0.12), 0x8a8e94], [box(0.007, 0.006, 0.1, -0.008, 0, -0.06, -0.12), 0x8a8e94]]));
    settle(T);
    const via = [[238.4, 408.9], [237.2, 403.6], [239.4, 400.4], [239.4, 398.2], [248, 394], [258, 384]], hm = (G.builtOf.deepwood.hearthwick || {}).AT, c4 = hm && hm.homes && hm.homes.c4;
    const at = c4 ? { x: c4.at[0], z: c4.at[1], yaw: c4.yaw + Math.PI, out: c4.out } : { ...HOME, yaw: 0, out: [HOME.x, HOME.z] };
    PL = { seat: { x: SEAT.x, z: SEAT.z, y: s, yaw: Math.PI, seat: SEAT.high, rest: 'chair', get does() { return town() === 'keep' ? trims : lap; }, by: [...via].reverse() }, home: { x: at.x, z: at.z, yaw: at.yaw, in: true, by: [...via, at.out] } };
  },
  where(T) { const h = G.sky.hour; return !T.talks() && (h < 7.5 || h >= 19) ? PL.home : PL.seat; },
  during: () => (town() === 'keep' ? looks : lap),
  after(T) { const on = T.vis && T.at === PL.seat && T.folk.c.dy < -0.1 && town() === 'keep'; T.lamp.visible = T.shears.visible = false; T.holds = on; if (!on) return; const f = T.folk; f.rig.bones.handL.getWorldPosition(T.lamp.position); const s = Math.sin(f.yaw), c = Math.cos(f.yaw); T.lamp.position.x += c * 0.1 - s * 0.02; T.lamp.position.z += -s * 0.1 - c * 0.02; T.lamp.position.y -= 0.075; T.lamp.rotation.y = f.yaw; T.lamp.visible = true; f.rig.bones.handR.getWorldPosition(T.shears.position); T.shears.rotation.set(0, f.yaw + 1.1, 0); T.shears.visible = true; },
  away: settle,
});
G.hild = { T, PLACES: () => PL, state };
