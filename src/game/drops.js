// What falls and lies (Michael, 17 Dec 2026: "I wonder if we could have items actually 'drop' on the ground and have
// different meshes to represent their type and rarity ... Having items immediately snap to your inventory is not my
// preference here. They should pop out when a chest opens / an enemy is killed, and you should have to walk over (or at
// least near) them to collect them"; Session 3294). Nothing a chest holds or a body carried goes to your pack by
// itself any more. It is thrown out onto the ground (`Drops.spill`), lies there turning, and is yours when you come
// near: within PULL it comes to you, and at REACH it is taken, by the game's own `give` and `earn`.
//
// A Healing Draught is the one thing here that is never yours to carry (his A on #3181, 26 Dec 2026; Session 3673): touched,
// it fills one empty drink of the flask there and then, in a fight or out of one, with whatever the flask holds (`refill`,
// state.js). With no drink empty it is not drawn to you and stays lying. It has a red light of its own (DRAUGHT).
//
// What lies is the world's, and is kept with it: a row of `S.w.drops` each, written the moment it is thrown (so a chest
// opened and a game left at once loses nothing) by the named changes `drop` and `lift` (state.js). A row is
// { k, id, n, x, y, z, zone, day }: `k` is of place and index (`chest:<id>:<i>`, `foe:<id>:<day>:<i>`), `id` an item's or
// 'gold', and x, y, z where it came to rest, which a seeded stream of its key chose. How it gets there (the arc, the
// hop, the turning, the coming to you) is drawn and no more.
//
// What it looks like is by what it is (SHAPES: a thing for the hand is itself, a thing to wear is itself off a body,
// and the rest are small things of their own: a coin, a flask, a loaf, a pouch ...), and how prized it is by its light
// (TIER, by `rarity` in state.js): a ring on the ground under it in that colour, and over the two best a beam.
import { G, say } from './ctx.js';
import { S, ITEMS, give, earn, drop, lift, lessen, roomFor, refill, rarity, RARITY, wanted, shapeOf, pieceOf } from './state.js';
import { Zones } from '../world/collide.js';
import { mawAt } from '../world/swell.js';
import { heldItem } from '../actors/rig.js';
import { pieceFor as wornPiece } from '../actors/figure-piece.js';   /* (Session 3611) */
import { thing } from '../actors/things.js';   /* (a cloak on the ground; Session 3640) */
import { Mesher, SURF } from '../world/kit.js';
import { rng } from '../core/util.js';

/* `wait`: how long after it is thrown a thing shows (a chest's lid is opening), and `stagger` between one and the next.
   `fly` seconds in the air, over an arc of `arc` metres, then one hop (`hop`: seconds, metres). From a chest it lands
   `far` metres out, in a fan of `fan` radians either side of the chest's front; from a body, `ring` metres from it, any
   way. It hangs `hover` over the ground, bobbing `bob`, turning `turn` radians a second. `rest` seconds after it lands
   it can be had: within `pull` metres it comes to you, from `speed[0]` to `speed[1]` metres a second, and within `reach`
   it is taken. `coins`: what one coin of each size is worth, and `most` the most coins one purse is thrown as. `keep`:
   the most things left lying in a world, and `days` how long what a body dropped lies (what a chest held lies for
   good). `seen`: how far off one is drawn. First guesses, all of them. */
export const DROP = { wait: 0.3, stagger: 0.07, fly: 0.62, arc: [0.9, 1.4], hop: [0.24, 0.16], far: [1.5, 2.8], fan: 1.3, ring: [0.7, 1.7], hover: 0.3, bob: 0.05, turn: 1.5,
  rest: 0.7, pull: 1.6, reach: 0.6, speed: [2.5, 11], coins: [20, 5, 1], most: 8, keep: 60, days: 2, seen: 70 };
/* the light of each rarity: its colour as it goes into bloom (kept low: ten times this is a flat blob), how strong the
   ring is, and how tall a beam stands over it. Coins have their own, and no rarity. The most prized is violet and
   not gold (Michael, 21 Dec 2026: "Gold is gold, so i wonder if we should do red/purple for the highest tier(s)"):
   gold is the coins' colour, and theirs alone; Session 3344 */
export const TIER = [{ ring: 0.5, beam: 0 }, { ring: 0.9, beam: 0 }, { ring: 1, beam: 1.5 }, { ring: 1, beam: 2.4 }].map((t, i) => ({ name: RARITY[i].word.toLowerCase(), c: RARITY[i].light, ...t }));   /* the colours are the ladder's own (state.js; Session 3909) */
/* what an errand wants: the common pale, brighter and under a tall beam. It was violet, and is not a treasure (Session 3909) */
const WANTED = { c: [1, 0.95, 0.84], ring: 1, beam: 2.4 };
/* a Healing Draught's: a soft red, wider than the rest and with a low beam, to be found by a glance in a fight. `pull`: it comes
   from a little further off than other things do; `big`: how much larger than a pack's flask it lies; `lift`: how much higher it hangs, over long grass; `glow`: the soft light round it, metres across. Its
   lights are laid over what is behind them and not added to it: red added to green grass is orange */
const DRAUGHT = { c: [0.95, 0.05, 0.05], ring: 1, beam: 1.7, bright: 0.9, wide: 1.9, big: 1.7, glow: 1.25, lift: 0.3, pull: 2.4 };
const drinks = (id) => !!(ITEMS[id] && ITEMS[id].refills);
const COIN = { c: [0.9, 0.62, 0.16], ring: 0.45, beam: 0 };
const BLADE = /(^rusty|sword|dagger|great)$/;   /* a blade by its kind's name, whatever its metal (Session 3950) */

// ---- what each looks like
const protos = {}, V3 = THREE.Vector3, _box = new THREE.Box3(), _v = new V3(), _c = new V3();
const flip = new THREE.Matrix4().makeRotationX(Math.PI), edge = [new THREE.Matrix4().makeRotationX(Math.PI / 2), new THREE.Matrix4().makeRotationX(-Math.PI / 2)];
/* the small things, each made once about its own middle and copied after (a copy shares its shape and its stuff) */
const SHAPES = {
  /* a coin stood on its edge, so that turning it shows its face and then its rim: three sizes */
  coin(M, r = 0.085, t = 0.014) { for (const m of edge) { M.m.copy(m); M.ink(0xd9a534, SURF.gilt, 0.03).drum(0, 0, 0, r, r, t, 14, true); M.ink(0xf0c452, SURF.gilt, 0.02).drum(0, t, 0, r * 0.62, r * 0.5, t * 0.6, 10, true); } },
  coin5(M) { SHAPES.coin(M, 0.12, 0.018); },
  coin20(M) { SHAPES.coin(M, 0.16, 0.024); for (const m of edge) { M.m.copy(m); M.ink(0xa02a22, SURF.plain, 0.02).drum(0, 0.036, 0, 0.036, 0.014, 0.016, 6, true); } },
  /* a stoppered flask, red for a draught (the green one was the Stamina Tonic's, until Session 3495) */
  flask(M, hex = 0xa8302a) {
    M.ink(hex, SURF.plain, 0.04).drum(0, -0.13, 0, 0.07, 0.09, 0.03, 8, false).drum(0, -0.1, 0, 0.09, 0.09, 0.09, 8, false).drum(0, -0.01, 0, 0.09, 0.035, 0.06, 8, false);
    M.ink(0x9fb0a8, SURF.plain, 0.03).drum(0, 0.05, 0, 0.035, 0.035, 0.06, 8, false).drum(0, 0.11, 0, 0.046, 0.046, 0.012, 8, true);
    M.ink(0x8a6a44, SURF.wood, 0.05).drum(0, 0.12, 0, 0.03, 0.034, 0.035, 6, true);
    M.m.copy(flip); M.ink(hex, SURF.plain, 0.04).drum(0, 0.13, 0, 0.07, 0.07, 0.001, 8, true);
  },
  /* the two newer herbs, lying, as their plants are told apart (world/herbs.js; Session 3495): a flat yellow-white head on a stem, and a blue cap */
  yarrow(M) { M.ink(0x6f8a4a, SURF.plain, 0.08).box(0, 0, 0, 0.011, 0.15, 0.011); M.ink(0xf3e9a8, SURF.plain, 0.04).drum(0, 0.13, 0, 0.03, 0.11, 0.03, 7, true).drum(0, 0.16, 0, 0.11, 0.085, 0.016, 7, true); },
  bluecap(M) { M.ink(0xd9d6c4, SURF.plain, 0.04).box(0, -0.04, 0, 0.02, 0.09, 0.02); M.ink(0x2f66d6, SURF.plain, 0.03).drum(0, 0.04, 0, 0.1, 0.05, 0.06, 7, true); },
  /* a round loaf, scored */
  loaf(M) { M.ink(0xb27a3a, SURF.plain, 0.08).drum(0, -0.06, 0, 0.11, 0.15, 0.05, 9, false).drum(0, -0.01, 0, 0.15, 0.1, 0.06, 9, true); M.ink(0xe2c48a, SURF.plain, 0.04).box(0, 0.052, 0, 0.09, 0.004, 0.012, 0.5).box(0, 0.052, 0, 0.09, 0.004, 0.012, -0.6); M.m.copy(flip); M.ink(0x8f5f2c, SURF.plain, 0.06).drum(0, 0.06, 0, 0.11, 0.11, 0.001, 9, true); },
  /* a cut of meat on its bone */
  haunch(M) { M.ink(0x8f3a30, SURF.plain, 0.08).log(0.02, 0, 0, 0.075, 0.1, 8); M.ink(0x6f2a24, SURF.plain, 0.06).log(0.13, 0, 0, 0.05, 0.02, 8); M.ink(0xe9e2cf, SURF.plain, 0.03).log(-0.14, 0, 0, 0.02, 0.07, 6).log(-0.21, 0, 0, 0.034, 0.014, 6); },
  /* food tied in a cloth */
  bundle(M) { M.ink(0xcbbd98, SURF.plain, 0.06).drum(0, -0.09, 0, 0.09, 0.12, 0.07, 8, false).drum(0, -0.02, 0, 0.12, 0.05, 0.08, 8, false); M.ink(0xb9a981, SURF.plain, 0.05).drum(0, 0.06, 0, 0.03, 0.085, 0.06, 6, true); M.ink(0x6a4a2c, SURF.plain, 0.04).drum(0, 0.045, 0, 0.052, 0.052, 0.02, 6, false); M.m.copy(flip); M.ink(0xb9a981, SURF.plain, 0.05).drum(0, 0.09, 0, 0.09, 0.09, 0.001, 8, true); },
  /* a leather pouch, drawn shut */
  pouch(M) { M.ink(0x7a5836, SURF.plain, 0.07).drum(0, -0.1, 0, 0.08, 0.115, 0.08, 8, false).drum(0, -0.02, 0, 0.115, 0.05, 0.08, 8, false); M.ink(0x2e2118, SURF.plain, 0.03).drum(0, 0.058, 0, 0.055, 0.055, 0.018, 6, false); M.ink(0x8a6642, SURF.plain, 0.06).drum(0, 0.074, 0, 0.045, 0.08, 0.04, 6, true); M.m.copy(flip); M.ink(0x5f4429, SURF.plain, 0.05).drum(0, 0.1, 0, 0.08, 0.08, 0.001, 8, true); },
  /* a hide rolled and tied */
  hide(M) { M.ink(0x6f6a62, SURF.plain, 0.09).log(0, 0, 0, 0.075, 0.17, 9); M.ink(0xb9ad98, SURF.plain, 0.05).log(0, 0, 0, 0.05, 0.176, 8); M.ink(0x3a2a1a, SURF.plain, 0.03).log(-0.08, 0, 0, 0.08, 0.012, 9).log(0.08, 0, 0, 0.08, 0.012, 9); },
  /* a tusk */
  tusk(M) { M.ink(0xe6dcc2, SURF.plain, 0.04).drum(0, -0.12, 0, 0.045, 0.03, 0.12, 6, false).drum(0.012, 0, 0, 0.03, 0, 0.14, 6, false); M.m.copy(flip); M.ink(0x8a7a5a, SURF.plain, 0.04).drum(0, 0.12, 0, 0.045, 0.045, 0.001, 6, true); },
  /* an ember: a shard that burns */
  ember(M) { M.ink(0xff7a28, SURF.ember, 0).drum(0, 0, 0, 0.065, 0, 0.13, 5, false); M.m.copy(flip); M.drum(0, 0, 0, 0.065, 0, 0.09, 5, false); },
  /* a sprig of moonwort */
  herb(M) { M.ink(0x5a8054, SURF.plain, 0.1).box(0, 0, 0, 0.012, 0.15, 0.012); for (let i = 0; i < 5; i++) { const a = i * 1.257; M.ink(0x7c9c74, SURF.plain, 0.12).box(Math.cos(a) * 0.08, -0.1 + i * 0.03, Math.sin(a) * 0.08, 0.075, 0.007, 0.04, -a); } M.ink(0xdfe9ff, SURF.plain, 0).drum(0, 0.13, 0, 0.018, 0.06, 0.05, 6, true); },
  /* a book, shut */
  book(M) { M.ink(0x5a2b28, SURF.plain, 0.05).box(0, 0.032, 0, 0.115, 0.008, 0.155).box(0, -0.032, 0, 0.115, 0.008, 0.155).box(-0.11, 0, 0, 0.008, 0.03, 0.155); M.ink(0xe4d9bb, SURF.plain, 0.04).box(0.004, 0, 0, 0.1, 0.024, 0.145); M.ink(0xc9a040, SURF.gilt, 0.02).box(0, 0.041, 0, 0.05, 0.002, 0.07); },
  /* a charm on its cord */
  charm(M) { for (const m of edge) { M.m.copy(m); M.ink(0x8f6a3a, SURF.gilt, 0.04).drum(0, 0, 0, 0.075, 0.075, 0.012, 10, true); M.ink(0x4a9a8a, SURF.plain, 0.03).drum(0, 0.012, 0, 0.03, 0.018, 0.012, 6, true); } M.m.identity(); M.ink(0x8f6a3a, SURF.gilt, 0.04).box(0, 0.095, 0, 0.022, 0.022, 0.008); M.ink(0x3a2a1a, SURF.plain, 0.03).box(0, 0.16, 0, 0.006, 0.05, 0.006); },
  /* a paper rolled and sealed: something a quest wants */
  /* the crypt's iron key, stood on its bit: a ring, a shank and two teeth */
  key(M) { M.ink(0x5a5550, SURF.plain, 0.05); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; M.box(Math.cos(a) * 0.075, 0.13 + Math.sin(a) * 0.075, 0, 0.018, 0.026, 0.016); } M.box(0, -0.05, 0, 0.018, 0.11, 0.018).box(0, 0.045, 0, 0.03, 0.014, 0.026).box(0.045, -0.1, 0, 0.032, 0.015, 0.014).box(0.04, -0.145, 0, 0.027, 0.015, 0.014); },
  scroll(M) { M.ink(0xe6dcc0, SURF.plain, 0.04).log(0, 0, 0, 0.045, 0.15, 8); M.ink(0x6a4a2c, SURF.wood, 0.05).log(-0.165, 0, 0, 0.055, 0.018, 8).log(0.165, 0, 0, 0.055, 0.018, 8); M.ink(0xa02a22, SURF.plain, 0.03).box(0, 0, 0.046, 0.03, 0.03, 0.008); },
  /* a strongbox: a small iron-bound box of its own */
  casket(M) { M.ink(0x4a3524, SURF.wood, 0.06).box(0, -0.02, 0, 0.15, 0.08, 0.1); M.ink(0x56402b, SURF.wood, 0.06).box(0, 0.075, 0, 0.155, 0.018, 0.105); M.ink(0x2c2c30, SURF.plain, 0.04).box(-0.09, 0, 0, 0.018, 0.1, 0.108).box(0.09, 0, 0, 0.018, 0.1, 0.108); M.ink(0xb38d30, SURF.gilt, 0.02).box(0, 0.02, -0.104, 0.025, 0.03, 0.008); },
  /* ---- what the unique creatures leave (Session 3433), each its own shape */
  /* the keeper's coal: a lump of black stone, cracked, with the fire showing in the cracks and at its top */
  coal(M) { M.ink(0x1c1612, SURF.plain, 0.12).drum(0, -0.12, 0, 0.07, 0.125, 0.09, 6, false).drum(0, -0.03, 0, 0.125, 0.085, 0.1, 6, false); M.ink(0xff6a1e, SURF.ember, 0).drum(0, 0.07, 0, 0.07, 0, 0.07, 5, false).box(0, -0.03, 0, 0.122, 0.005, 0.122, 0.4).box(0, -0.06, 0, 0.005, 0.06, 0.112, 1.1); M.m.copy(flip); M.ink(0x1c1612, SURF.plain, 0.1).drum(0, 0.12, 0, 0.07, 0.07, 0.001, 6, true); },
  /* the troll's shard: a long blade of grey stone, moss down one side */
  shard(M) { M.ink(0x6f7370, SURF.stone, 0.1).drum(0, -0.17, 0, 0.075, 0.05, 0.16, 4, false).drum(0, -0.01, 0, 0.05, 0, 0.2, 4, false); M.ink(0x5c8a3a, SURF.plain, 0.14).box(0.03, -0.09, 0.03, 0.03, 0.07, 0.03, 0.6).box(0.016, 0.02, 0.022, 0.02, 0.04, 0.02, 0.3); M.m.copy(flip); M.ink(0x4e524f, SURF.stone, 0.08).drum(0, 0.17, 0, 0.075, 0.075, 0.001, 4, true); },
  /* the elemental's cinder: black stone, three lumps of it, glowing where they meet */
  cinder(M) { M.ink(0x241a16, SURF.plain, 0.12).drum(-0.05, -0.09, 0, 0.05, 0.075, 0.07, 5, true).drum(0.06, -0.09, 0.02, 0.045, 0.065, 0.06, 5, true).drum(0, -0.01, -0.01, 0.06, 0.035, 0.09, 5, true); M.ink(0xff8a2a, SURF.ember, 0).box(0.005, -0.03, 0.005, 0.03, 0.03, 0.03, 0.7); M.m.copy(flip); M.ink(0x241a16, SURF.plain, 0.1).drum(0.05, 0.09, 0, 0.05, 0.05, 0.001, 5, true).drum(-0.06, 0.09, 0.02, 0.045, 0.045, 0.001, 5, true); },
  /* the Clearing Light's seed: a point of white-gold light in a cage of six ribs */
  seed(M) { M.ink(0xfff0b8, SURF.ember, 0).drum(0, 0, 0, 0.05, 0, 0.07, 6, false); for (let i = 0; i < 6; i++) { const a = i * 1.047; M.ink(0xe6dcc2, SURF.plain, 0.04).box(Math.cos(a) * 0.085, 0, Math.sin(a) * 0.085, 0.008, 0.1, 0.012, -a).box(Math.cos(a) * 0.05, 0.11, Math.sin(a) * 0.05, 0.04, 0.008, 0.012, -a).box(Math.cos(a) * 0.05, -0.11, Math.sin(a) * 0.05, 0.04, 0.008, 0.012, -a); } M.m.copy(flip); M.ink(0xfff0b8, SURF.ember, 0).drum(0, 0, 0, 0.05, 0, 0.07, 6, false); },
  /* the gargoyle's heart: a fist of grey stone, a pale seam round it */
  heart(M) { M.ink(0x8a8a86, SURF.stone, 0.1).drum(0, -0.13, 0, 0.04, 0.11, 0.1, 7, false).drum(0, -0.03, 0, 0.11, 0.12, 0.05, 7, false).drum(-0.045, 0.02, 0, 0.07, 0.03, 0.07, 6, true).drum(0.05, 0.02, 0, 0.065, 0.03, 0.06, 6, true); M.ink(0xcfe6ff, SURF.ember, 0).box(0, -0.03, 0, 0.114, 0.006, 0.114, 0.3); M.m.copy(flip); M.ink(0x6a6a66, SURF.stone, 0.08).drum(0, 0.13, 0, 0.04, 0.04, 0.001, 7, true); },
  /* the stone giant's: a chip of an arch in three pieces that do not touch, a blue light where they should (Session 3593) */
  hanging(M) { M.ink(0x8b877c, SURF.stone, 0.1).box(-0.02, -0.1, 0, 0.1, 0.045, 0.075, 0.1).box(0.03, 0.02, 0.01, 0.085, 0.04, 0.07, 0.4).box(-0.02, 0.13, 0, 0.065, 0.035, 0.05, -0.3); M.ink(0xa8d0ff, SURF.ember, 0).box(0.005, -0.04, 0, 0.05, 0.008, 0.035, 0.2).box(0.005, 0.078, 0, 0.04, 0.008, 0.03, 0); },
  /* the Sky Leviathan's: a pale spine with a rag of web on it (Session 3671) */
  spine(M) { M.ink(0xd8cdb4, SURF.plain, 0.05).drum(0, -0.2, 0, 0.034, 0.024, 0.16, 6, true).drum(0, -0.04, 0, 0.03, 0.018, 0.14, 6, false).drum(0, 0.1, 0, 0.018, 0.002, 0.13, 6, false); M.ink(0xa9cfe0, SURF.plain, 0.05).box(0.05, -0.05, 0, 0.045, 0.09, 0.004, 0).box(0.035, 0.08, 0, 0.03, 0.05, 0.004, 0); M.ink(0x8fd0ff, SURF.ember, 0).box(0, -0.205, 0, 0.02, 0.008, 0.02, 0.4); },
  /* the bear's pelt: a great roll of black fur, tied, a paw's claws hanging from one end */
  pelt(M) { M.ink(0x2a2019, SURF.plain, 0.14).log(0, 0, 0, 0.105, 0.2, 10); M.ink(0x9a8468, SURF.plain, 0.05).log(0, 0, 0, 0.07, 0.207, 8); M.ink(0x5a4630, SURF.plain, 0.03).log(-0.1, 0, 0, 0.11, 0.012, 10).log(0.1, 0, 0, 0.11, 0.012, 10); M.ink(0x2a2019, SURF.plain, 0.1).box(0.2, -0.09, 0.04, 0.035, 0.05, 0.05); for (let i = 0; i < 4; i++) M.ink(0xe6dcc2, SURF.plain, 0.03).box(0.2, -0.15, 0.005 + i * 0.024, 0.008, 0.022, 0.006); },
  /* the duelist's clasp: a silver ring stood on edge, a small blade across it */
  clasp(M) { for (const m of edge) { M.m.copy(m); M.ink(0xc9ced6, SURF.gilt, 0.03).drum(0, 0, 0, 0.1, 0.1, 0.012, 12, true); M.ink(0x7a1c1c, SURF.plain, 0.03).drum(0, 0.012, 0, 0.07, 0.06, 0.006, 12, true); } M.m.identity(); M.ink(0xe8ecf2, SURF.gilt, 0.02).box(0, 0, 0, 0.135, 0.014, 0.022).box(-0.08, 0, 0, 0.008, 0.04, 0.024); },
  /* the Faolchú's Mark (Session 3681): a black disc on edge, a cut or two across it, and its cord */
  mark(M) { for (const m of edge) { M.m.copy(m); M.ink(0x1d1815, SURF.plain, 0.05).drum(0, 0, 0, 0.11, 0.105, 0.016, 12, true); } M.m.identity(); M.ink(0xb8ab92, SURF.plain, 0.03).box(0, 0, 0, 0.012, 0.13, 0.02).box(0.035, 0.03, 0, 0.05, 0.01, 0.02).box(-0.03, -0.02, 0, 0.045, 0.01, 0.02).box(0.03, -0.05, 0, 0.035, 0.01, 0.02); M.ink(0x6e5238, SURF.plain, 0.05).drum(0, 0.11, 0, 0.03, 0.03, 0.03, 6, false).box(0.05, -0.1, 0.03, 0.09, 0.012, 0.012); },
  /* the mimic's tooth: a long hooked fang with a splinter of oak at its root */
  tooth(M) { M.ink(0xefe6cc, SURF.plain, 0.04).drum(0, -0.1, 0, 0.05, 0.036, 0.1, 6, false).drum(0.014, 0, 0, 0.036, 0.016, 0.09, 6, false).drum(0.04, 0.085, 0, 0.016, 0, 0.07, 6, false); M.ink(0x5a3f26, SURF.wood, 0.08).drum(0, -0.15, 0, 0.06, 0.055, 0.05, 6, false); M.m.copy(flip); M.ink(0x4a3320, SURF.wood, 0.06).drum(0, 0.15, 0, 0.06, 0.06, 0.001, 6, true); },
  /* the stalker's quills: five long banded spines, tied in a sheaf */
  quills(M) { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.03, z = (i % 2) * 0.03 - 0.015, top = 0.2 - Math.abs(i - 2) * 0.03; M.ink(0x2a2420, SURF.plain, 0.04).drum(x, -0.2, z, 0.012, 0.014, 0.12, 5, false); M.ink(0xe9e2cf, SURF.plain, 0.03).drum(x, -0.08, z, 0.014, 0.012, 0.1, 5, false); M.ink(0x2a2420, SURF.plain, 0.04).drum(x, 0.02, z, 0.012, 0.009, 0.08, 5, false); M.ink(0xe9e2cf, SURF.plain, 0.03).drum(x, 0.1, z, 0.009, 0, top - 0.1 + 0.06, 5, false); } M.ink(0x6a4a2c, SURF.plain, 0.04).drum(0, -0.1, 0, 0.085, 0.085, 0.022, 8, false); },
};
/* which of them an item is, when it is not a thing for the hand or to wear */
const BY_ID = { crypt_key: 'key', keeper_coal: 'coal', troll_shard: 'shard', warm_cinder: 'cinder', light_seed: 'seed', faolchu_mark: 'mark', hanging_stone: 'hanging', sail_rib: 'spine', stone_heart: 'heart', bear_pelt: 'pelt', duelist_clasp: 'clasp', mimic_tooth: 'tooth', stalker_quills: 'quills',
  draught: 'flask', yarrow: 'yarrow', bluecap: 'bluecap', bread: 'loaf', venison: 'haunch', boar_meat: 'haunch', wolf_pelt: 'hide', deer_hide: 'hide', goat_meat: 'haunch', goat_hide: 'hide', boar_tusk: 'tusk', ember: 'ember', strongbox: 'casket' };
/* half the height of the taller ones, so that each hangs clear of the ground */
const TALL = { coal: 0.14, shard: 0.2, seed: 0.13, hanging: 0.17, spine: 0.21, heart: 0.14, pelt: 0.16, tooth: 0.17, quills: 0.22, clasp: 0.11, mark: 0.14 };
const BY_TYPE = { potion: 'flask', food: 'bundle', herb: 'herb', book: 'book', charm: 'charm', quest: 'scroll', misc: 'pouch', ammo: 'pouch' };
function small(kind) {
  if (!protos[kind]) { const M = new Mesher(31); M.at(0, 0, 0); SHAPES[kind](M); const m = M.mesh('drop-' + kind); m.castShadow = false; m.receiveShadow = false; protos[kind] = m; }
  return protos[kind].clone();
}
/* a thing's own shape, about its own middle and no bigger than `fit` metres: [what is drawn, half its height, whether its shape is its own to throw away] */
function fitted(m, fit) {
  const hold = new THREE.Group(); m.updateMatrixWorld(true); _box.setFromObject(m); _box.getSize(_v); _box.getCenter(_c);
  const s = Math.min(1, fit / Math.max(_v.x, _v.y, _v.z, 0.01)); m.matrixAutoUpdate = true; m.position.sub(_c); hold.add(m); hold.scale.setScalar(s);
  return [hold, _v.y * s / 2];
}
function shape(d) {
  if (d.id === 'gold') return [small(d.n >= DROP.coins[0] ? 'coin20' : d.n >= DROP.coins[1] ? 'coin5' : 'coin'), d.n >= DROP.coins[0] ? 0.16 : d.n >= DROP.coins[1] ? 0.12 : 0.085, false];
  const it = ITEMS[d.id], held = shapeOf(it), piece = !held && G.player ? pieceOf(it, G.player.base) : null;
  if (d.id === 'arrow') { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = heldItem('arrow'); a.rotation.set(Math.PI / 2, 0, (i - 1) * 0.16); a.position.x = (i - 1) * 0.05; g.add(a); } return [...fitted(g, 0.8), false]; }
  if (held) { const m = heldItem(held); m.rotation.x = BLADE.test(held) ? -Math.PI / 2 : /^(steel|mithril)shield$/.test(held) ? 0 : Math.PI / 2; m.rotation.z = 0.16; return [...fitted(m, 1.05), false]; }
  if (it && (it.type === 'cloak' || it.treasure)) { const m = thing(d.id); if (m) return [...fitted(m, it.treasure && it.type !== 'cloak' ? 0.42 : 0.6), true]; }   /* a cloak lies as the thing it is (actors/things.js; Session 3640) */
  if (piece) { const m = wornPiece(piece.spec, piece.slot); if (m) return [...fitted(m, 0.55), true]; }
  const kind = BY_ID[d.id] || BY_TYPE[it && it.type] || 'pouch';
  return [small(kind), TALL[kind] || (kind === 'flask' || kind === 'yarrow' || kind === 'herb' ? 0.15 : 0.1), false];
}
/* the lights: one ring's shape and one beam's for all of them, and stuff by colour */
let ringG = null, beamG = null, beamT = null, haloT = null; const mats = {};
function light(c, k, tex, over) {
  const key = c.join() + k + (tex ? 'b' : '') + (over ? 'o' : ''); if (mats[key]) return mats[key];
  return (mats[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(c[0] * k, c[1] * k, c[2] * k), map: tex || null, transparent: true, blending: over ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}
function lights(g, tier) {
  if (!ringG) {
    ringG = new THREE.RingGeometry(0.19, 0.245, 30); ringG.rotateX(-Math.PI / 2);
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const x = cv.getContext('2d'), up = x.createLinearGradient(0, 128, 0, 0); up.addColorStop(0, 'rgba(255,255,255,.9)'); up.addColorStop(0.35, 'rgba(255,255,255,.35)'); up.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = up; x.fillRect(0, 0, 32, 128); x.globalCompositeOperation = 'destination-in'; const across = x.createLinearGradient(0, 0, 32, 0); across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(0.5, 'rgba(0,0,0,1)'); across.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = across; x.fillRect(0, 0, 32, 128);
    beamT = new THREE.CanvasTexture(cv); beamG = new THREE.PlaneGeometry(0.3, 1); beamG.translate(0, 0.5, 0);
  }
  const ring = new THREE.Mesh(ringG, light(tier.c, tier.ring, null, tier.glow)); ring.renderOrder = 4; g.add(ring);
  let beam = null;
  if (tier.beam) { beam = new THREE.Group(); for (const a of [0, Math.PI / 2]) { const q = new THREE.Mesh(beamG, light(tier.c, tier.bright || 0.55, beamT, tier.glow)); q.rotation.y = a; q.scale.y = tier.beam; q.renderOrder = 4; beam.add(q); } g.add(beam); }
  let halo = null;
  if (tier.glow) {
    if (!haloT) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.4, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); haloT = new THREE.CanvasTexture(cv); }
    const k = 'halo' + tier.c.join(); if (!mats[k]) mats[k] = new THREE.SpriteMaterial({ map: haloT, color: new THREE.Color().setRGB(tier.c[0], tier.c[1], tier.c[2]), transparent: true, opacity: 0.75, depthWrite: false, fog: false });
    halo = new THREE.Sprite(mats[k]); halo.renderOrder = 4; g.add(halo);
  }
  return [ring, beam, halo];
}

// ---- the things themselves
const live = []; let goldSum = 0, goldT = 0;
/* a unique creature's own thing is not swept off the ground with the rest of what bodies dropped (Session 3433) */
const kept = (d) => !!(ITEMS[d.id] && ITEMS[d.id].trophy);
const tierOf = (d) => (d.id === 'gold' ? COIN : drinks(d.id) ? DRAUGHT : wanted(d.id) ? WANTED : TIER[rarity(d.id)] || TIER[0]);
function make(d, from, wait) {
  const g = new THREE.Group(), spin = new THREE.Group(), tier = tierOf(d), [m, half, own] = shape(d), [ring, beam, halo] = lights(g, tier);
  if (tier.big) m.scale.multiplyScalar(tier.big);
  spin.add(m); g.add(spin); g.position.set(d.x, d.y, d.z); G.scene.add(g);
  const e = { d, g, spin, m, own, ring, beam, halo, tier, half: half * (tier.big || 1) + (tier.lift || 0), from: from || null, t: from ? -wait : DROP.fly + DROP.hop[0] + DROP.rest, pull: 0, arc: 1, x: d.x, y: d.y, z: d.z, ph: (d.x * 7.3 + d.z * 3.1) % 6.283 };
  place(e, 0); g.visible = false; live.push(e); return e;
}
function unmake(e) { G.scene.remove(e.g); if (e.own) e.m.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
/* where it is drawn at this moment of its life: waiting, in the air, hopping, or hanging where it lies */
function place(e, dt) {
  const d = e.d, T = DROP.fly, H = DROP.hop, top = d.y + DROP.hover + e.half;
  let x = e.x, z = e.z, y = top, k = 1;
  if (e.from && e.t < T) {
    const u = Math.max(0, e.t) / T; x = e.from.x + (d.x - e.from.x) * u; z = e.from.z + (d.z - e.from.z) * u; y = e.from.y + (top - e.from.y) * u + e.arc * 4 * u * (1 - u); k = Math.min(1, 0.35 + u * 1.3); e.spin.rotation.y += dt * 11; e.spin.rotation.x = (1 - u) * 1.4;
  } else if (e.from && e.t < T + H[0]) { const u = (e.t - T) / H[0]; y = top + H[1] * 4 * u * (1 - u); e.spin.rotation.x = 0; e.spin.rotation.y += dt * 5; }
  else { y = top + Math.sin(G.t * 2.1 + e.ph) * DROP.bob * (1 - e.pull); e.spin.rotation.x = 0; e.spin.rotation.y += dt * DROP.turn * (1 + 5 * e.pull); if (e.pull) y = e.y; }
  e.spin.position.set(x - d.x, y - d.y, z - d.z); e.spin.scale.setScalar(k * (1 - 0.45 * e.pull));
  /* its light stays on the ground where it will lie, and comes up as it lands */
  const lit = e.from ? Math.min(1, Math.max(0, (e.t - T * 0.6) / (T * 0.5))) : 1, s = (1 + Math.sin(G.t * 3 + e.ph) * 0.08) * lit * (1 - e.pull);
  if (e.halo) { e.halo.position.copy(e.spin.position); e.halo.scale.setScalar(Math.max(0.001, e.tier.glow * (e.from ? Math.min(1, Math.max(0, e.t / T)) : 1) * (1 + Math.sin(G.t * 3 + e.ph) * 0.12) * (1 - 0.6 * e.pull))); }
  e.ring.position.y = 0.04; e.ring.scale.setScalar(Math.max(0.001, s * (e.tier.wide || 1))); if (e.beam) { e.beam.position.y = 0.04; e.beam.scale.set(lit * (1 - e.pull), Math.max(0.001, lit * (1 - e.pull)), lit * (1 - e.pull)); }
}
/* gold is thrown as coins: as few as make it up, and never more than `most` (the smallest are put together until it is) */
function coins(n) {
  const out = []; for (const v of DROP.coins) while (n >= v) { out.push(v); n -= v; }
  while (out.length > DROP.most) { const a = out.pop(); out[out.length - 1] += a; }
  return out;
}

export const Drops = {
  live,
  /* what a chest held or a body carried, thrown out from (x, y, z): `o.loot` as [[id, n]], `o.gold` a sum, `o.yaw` the
     way a chest faces (without one it goes every way), `o.up` how far over the ground it starts, `o.wait` seconds
     before the first shows. Every one of them is the world's from this moment */
  spill(key, x, y, z, zone, o = {}) {
    const things = [...(o.loot || []).filter((q) => ITEMS[q[0]] && q[1] > 0).flatMap(([id, n]) => (drinks(id) ? Array.from({ length: n }, () => [id, 1]) : [[id, n]])), ...coins(o.gold || 0).map((v) => ['gold', v])];
    if (!things.length || !Zones[zone]) return [];   /* (nor from a body that stands in no zone: a mimic still asleep; Session 3433) */
    while (S.w.drops.some((q) => q.k === key + ':0')) key += '+';
    const R = rng('spill:' + key), zn = Zones[zone], chest = o.yaw !== undefined, out = [];
    things.forEach(([id, n], i) => {
      /* a chest throws them forward in a fan, each to its own part of it; a body lets them fall round it */
      const a = chest ? o.yaw + ((i + 0.5) / things.length * 2 - 1) * DROP.fan + R.range(-0.12, 0.12) : R.range(0, Math.PI * 2);
      let far = chest ? R.range(DROP.far[0], DROP.far[1]) : R.range(DROP.ring[0], DROP.ring[1]), rx = x, rz = z, ry = y;
      for (let tries = 0; tries < 5; tries++, far *= 0.62) {
        const tx = x - Math.sin(a) * far, tz = z - Math.cos(a) * far, ty = zn.groundAt(tx, tz, y + 1.2);
        /* not into a wall, not off an edge, not up onto something */
        if (zn.blocked(tx, ty + 0.5, tz, 0.22) || Math.abs(ty - y) > 1.3) continue;
        rx = tx; rz = tz; ry = ty; break;
      }
      if (Zones[zone].open && ry < 0 && (!G.diving || !S.w.flags.dive) /* (where one can dive it lies on the bed; Session 3614) */) ry = Math.max(ry, mawAt(rx, rz)) /* (0, but in a whirl: world/swell.js; Session 4014) */;                    // on the water, not under it
      const d = { k: key + ':' + i, id, n, x: +rx.toFixed(2), y: +ry.toFixed(2), z: +rz.toFixed(2), zone, day: S.w.day };
      drop(d);
      const e = make(d, new V3(x, y + (o.up === undefined ? 0.6 : o.up), z), (o.wait || 0) + i * DROP.stagger); e.arc = R.range(DROP.arc[0], DROP.arc[1]); out.push(e);
    });
    /* a world holds only so much on its ground: past `keep`, the oldest of what bodies dropped goes first */
    for (let over = S.w.drops.length - DROP.keep; over > 0; over--) { const old = S.w.drops.find((q) => q.k.startsWith('foe:') && !kept(q)); if (!old) break; this.forget(old.k); }
    return out;
  },
  forget(k) { lift(k); const i = live.findIndex((e) => e.d.k === k); if (i >= 0) { unmake(live[i]); live.splice(i, 1); } },
  /* the ground as the world's row has it: on a load, a new game, a change of zone or a rest. What a body dropped
     more than `days` ago is gone */
  sync() {
    for (const e of live) unmake(e); live.length = 0; goldSum = 0; goldT = 0;
    if (!S.w.drops) return;
    for (const d of [...S.w.drops]) { if (d.k.startsWith('foe:') && !kept(d) && S.w.day - d.day >= DROP.days) { lift(d.k); continue; } if (ITEMS[d.id] || d.id === 'gold') make(d); else lift(d.k); }
  },
  /* taken: into the pack or the purse by the game's own changes, with its light let go as sparks */
  take(e) {
    /* a Healing Draught fills as many empty drinks as it is and there are; what is over stays lying where it fell, a row of the world still */
    const heals = drinks(e.d.id);
    if (heals) {
      _v.set(e.x, e.y, e.z); const k = refill(e.d.n);
      if (k) { say('flask_fill', _v); G.fx.burst(_v, e.tier.c, 16, 2, 0.06); G.emit('note', k > 1 ? k + ' drinks refilled' : 'One drink refilled', 'gain'); }
      if (k < e.d.n) { if (k) { lessen(e.d.k, k); G.emit('save'); } e.pull = 0; e.x = e.d.x; e.z = e.d.z; return false; }
    }
    const d = lift(e.d.k), i = live.indexOf(e); if (i >= 0) live.splice(i, 1); unmake(e); if (!d) return;
    if (heals) { G.emit('save'); return; }
    _v.set(e.x, e.y, e.z); G.fx.burst(_v, e.tier.c, 10, 1.6, 0.05);
    if (d.id === 'gold') { earn(d.n, true); say('coin', _v); goldSum += d.n; goldT = 0.4; } else give(d.id, d.n);
    G.emit('save');
  },
  /* everything lying within `r` metres of you taken at once: for a check, and for a run that measures something else */
  gather(r = 1e9) { const p = G.player; for (const e of [...live]) if (e.d.zone === G.zone && Math.hypot(e.d.x - p.pos.x, e.d.z - p.pos.z) <= r) this.take(e); if (goldSum) { G.emit('note', goldSum + ' gold', 'gain'); goldSum = 0; goldT = 0; } },
  update(dt) {
    const p = G.player, can = G.started && p && !p.dead && !G.opening;
    /* coins taken close together are told as one sum */
    if (goldT > 0 && (goldT -= dt) <= 0 && goldSum) { G.emit('note', goldSum + ' gold', 'gain'); goldSum = 0; }
    for (let i = live.length - 1; i >= 0; i--) {
      const e = live[i], d = e.d;
      if (d.zone !== G.zone) { e.g.visible = false; continue; }
      const far = p ? Math.hypot(d.x - p.pos.x, d.z - p.pos.z) : 0;
      if (far > DROP.seen && !e.from) { e.g.visible = false; continue; }
      const was = e.t; e.t += dt; e.g.visible = e.t >= 0;
      if (was < 0 && e.t >= 0) say('swing_light', e.g.position, 0.25);
      if (was < DROP.fly && e.t >= DROP.fly && e.from) say(d.id === 'gold' ? 'coin' : 'step_stone', e.g.position, 0.3);
      /* landed and settled, it comes to one who is near, and is theirs when it reaches them */
      if (can && e.t >= DROP.fly + DROP.hop[0] + DROP.rest) {
        const py = p.pos.y + 0.9;
        /* a Healing Draught with no drink to fill does not come: it lies, and says why once each time you walk up to it out of a fight */
        const reach = e.tier.pull || DROP.pull, none = d.id !== 'gold' && roomFor(d.id) <= 0;
        if (none) { e.pull = 0; if (far < DROP.pull && !e.told && !(G.enemyNear && G.enemyNear())) { e.told = true; G.emit('note', 'Your flask is full.'); } else if (far > DROP.pull * 2) e.told = false; }
        else if (!e.pull) { if (far < reach && Math.abs(d.y - p.pos.y) < 2.2) { e.pull = 0.001; e.y = d.y + DROP.hover + e.half; } }
        if (e.pull) {
          e.pull = Math.min(1, e.pull + dt * 2.6);
          const dx = p.pos.x - e.x, dy = py - e.y, dz = p.pos.z - e.z, l = Math.hypot(dx, dy, dz) || 1e-4, step = Math.min(l, (DROP.speed[0] + (DROP.speed[1] - DROP.speed[0]) * e.pull) * dt);
          e.x += dx / l * step; e.y += dy / l * step; e.z += dz / l * step;
          if (l - step < DROP.reach && this.take(e) !== false) continue;
        }
      }
      place(e, dt);
    }
  },
};
/* a body that falls lets go of what it carried (actors/foes.js says so on the bus, and knows nothing of this) */
G.on('spill', (key, o) => Drops.spill(key, o.x, o.y, o.z, o.zone, o));   /* the bus carries four things: where and what go as one */
G.Drops = Drops;
