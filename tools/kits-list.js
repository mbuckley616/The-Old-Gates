/* The catalogue of the world's building kits, as `tools/kits.mjs` reads it: for each kit how it is begun, and for each of its
   pieces what it is and one call that draws it. Sizes, what is solid, the arguments and who uses a piece are NOT written
   here: they are measured and read (kits-page.js, kits.mjs), so they cannot go stale.

   A kit:    id, file, title, what (one line), begin (how a place starts it), `cls` the class its pieces are methods of (none:
             they are functions the file exports), `over` the kit whose class it extends, `land` true if it stands on the ground
             itself, `back` true if its front is toward -z, make(zone, g, at) -> K, finish(K, g, zone, at), pieces, left
   A piece:  [name, what it is, (K, zone, g, at) => the call, options]. The name is the call's own; words after a comma tell two
             rows of one call apart. Options: wall (it hangs on a wall), hang (it hangs from above: measured from its own foot),
             one (the call that draws only one, where the picture shows several: that is what is measured), under (metres shown below the floor), yaw and up (where it is looked at from), back, ground: 0 (none drawn)
   call:     how a piece is asked for, `$` its kind, where it is not a call of its own name
   left:     [[names, why], ...]: what the file has that is no piece. A name in neither stops `kits.mjs` */
import { drain } from '/src/core/util.js';
import { Mesher, SURF } from '/src/world/kit.js';
import * as Land from '/src/world/land.js';
import { Kit, W } from '/src/world/ironhaven-rooms-kit.js';
import { Joiner } from '/src/world/ironhaven-rooms-joinery.js';
import { Port as Coast, C as CC } from '/src/world/coast-rooms-kit.js';
import { Port as Clare, P as PC } from '/src/world/coast-rooms-port-kit.js';
import * as Lane from '/src/world/coast-rooms-lane.js';
import * as Home from '/src/world/coast-rooms-port-home.js';
import { Berth, N } from '/src/world/mark-rooms-kit.js';
import { Fit, C as FC } from '/src/world/ironhaven-rooms-square-kit.js';
import * as Gardens from '/src/world/coast-gardens-kit.js';
import { Builder } from '/src/world/coast-avenue-kit.js';
import { Build as Basin, C as BC } from '/src/world/coast-basins-kit.js';
import * as Church from '/src/world/coast-church-kit.js';
import { Site } from '/src/world/coast-danger-kit.js';
import * as Mages from '/src/world/coast-mages-rooms-kit.js';
import * as Ship from '/src/world/fogship-kit.js';
import * as Farm from '/src/world/ironhaven-farms-kit.js';
import * as Hammers from '/src/world/ironhaven-hammers-kit.js';
import * as Heath from '/src/world/ironhaven-heath-kit.js';
import * as Outside from '/src/world/ironhaven-outside-kit.js';
import * as Heights from '/src/world/mark-heights-kit.js';
import { Build as Landing } from '/src/world/mark-landing-kit.js';
import * as Keep from '/src/world/mark-keep-kit.js';
import { begin } from '/src/world/mark-kit.js';
import * as CoastKit from '/src/world/coast-kit.js';
import * as Iron from '/src/world/ironhaven-kit.js';
import { rng } from '/src/core/util.js';

/* a flat place of land, for what stands on the ground by itself: found once */
export const FLAT = { at: null, find() {
  if (this.at) return this.at.slice(); const H = Land.heightAt; let best = 1e9;
  for (let x = -1500; x <= 1500; x += 60) for (let z = -1500; z <= 1500; z += 60) { const y = H(x, z); let d = 0; for (let i = 0; i < 12 && d < best; i++) { const a = i * 0.524; for (const r of [2, 4, 6]) d = Math.max(d, Math.abs(H(x + Math.cos(a) * r, z + Math.sin(a) * r) - y)); } if (d < best) { best = d; this.at = [x, y, z]; } if (best < 0.002) return this.at.slice(); }
  return this.at.slice();
} };

const IN = W, PI = Math.PI, one = (K, g, name = 'sheet') => { g.add(K.M.mesh(name)); };
const mesher = (zone) => { const M = new Mesher(7); M.zone = zone; M.out = { fires: [], smokes: [], lit: [], glows: [], coals: [], lights: [] }; return M; }, lay = (M, g) => { g.add(M.mesh('sheet')); };
const rooms = (Of) => ({ make: (zone) => new Of(zone, 5).at(0, 0, 0), finish: (K, g) => { one(K, g); if (K.S) g.add(K.S.mesh('shell')); } });
/* a house kit's things, and whatever is cut from its stone: one call to `begin`, and one thing in it */
let nth = 0; const mark = { make: (zone, g) => begin(g, zone, { id: 'sheet' + nth++ }), finish: (D, g) => { D.all = true; drain(D.done()); g.traverse((o) => { o.visible = true; }); } };
const shape = (fn) => (D) => D.shape({ x: 0, z: 0, y: 0, yaw: 0 }, fn), thing = (what, n = 3) => (D) => D.thing(what, { x: 0, z: 0, y: 0, yaw: 0, seed: n }), lodge = (o) => (D) => D.house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o });
const PLACE = { x: 0, z: 0, yaw: 0, floor: 0.3, low: 0, ground: () => 0 };
const plain = { make: mesher, finish: lay };

export const KITS = [
  /* ================================ rooms ================================ */
  { id: 'rooms', file: 'ironhaven-rooms-kit.js', cls: 'Kit', title: 'Rooms: the first kit', what: 'Dark oak, limewash and iron. Every furnished room but the Herald’s is built on it, for the three kits after it add to this one.',
    begin: 'const K = new Joiner(zone, seed).at(0, 0, 0);  K.lit([{ x, y, z, r }]);  … return K.done(g, \'name\');',
    ...rooms(Kit), pieces: [
      ['table', 'A plank table on trestles', (K) => K.table(0, 0, 0.9)],
      ['table, trestle: false', 'The same on four legs', (K) => K.table(0, 0, 0.6, 0.45, 0.78, { trestle: false })],
      ['bench', 'A plain bench to go by a table', (K) => K.bench(0, 0, 0.8)],
      ['stool', 'A three-legged stool', (K) => K.stool(0, 0)],
      ['chair', 'A plain chair. Its back is to −z', (K) => K.chair(0, 0, 0)],
      ['chair, arms', 'A deep chair with arms and a cushion, `ink` its cloth', (K) => K.chair(0, 0, 0, { arms: true })],
      ['settle', 'A high-backed seat for two by a fire. Its back is to −z', (K) => K.settle(0, 0, 0)],
      ['shelves', 'Open shelves against a wall; `fill(x, y, z, i)` puts a thing at each step', (K) => K.shelves(-0.7, 0.7, -0.15, 0.1, [0.5, 1, 1.5], 0.2, (x, y, z, i) => (i % 3 ? K.bottle(x, y, z) : K.mug(x, y, z))), { back: false }],
      ['barrel', 'An upright barrel with iron hoops', (K) => K.barrel(0, 0)],
      ['cask', 'A cask on its side with a tap, its head to +z. Put a rack or a block under it', (K) => K.cask(0, 0.34, 0, 0.32, 0.42)],
      ['lantern', 'A hanging lantern. `y` is its **foot**; it is 0.44 high, and the chain goes `drop` above that: for a ceiling at `c`, `drop` = c − y − 0.44', (K) => K.lantern(0, 1.9, 0, 0.5), { hang: 1 }],
      ['wheel', 'A hanging iron wheel of candles, for a hall. `top` is the ceiling', (K) => K.wheel(0, 2.3, 0, 0.8, 3.1), { hang: 1 }],
      ['candle', 'One candle, lit', (K) => K.candle(0, 0, 0)],
      ['mug', 'A mug: pewter, clay or wood, as it falls', (K) => K.mug(0, 0, 0)],
      ['bottle', 'A bottle, in one of four colours', (K) => K.bottle(0, 0, 0)],
      ['jug', 'A clay jug', (K) => K.jug(0, 0, 0)],
      ['plate', 'A plate: `on` 0 empty, 1 bread, 2 cheese, 3 a wooden one with meat', (K) => { for (let i = 0; i < 4; i++) K.plate(i * 0.3, 0, 0, i); }, { one: (K) => K.plate(0, 0, 0, 1) }],
      ['rug', 'A rug with a border', (K) => K.rug(0, 0, 0.9, 0.6), { up: 0.7 }],
      ['picture', 'A framed picture in bands of colour', (K) => K.picture(0, 1.5, 0, 0.3, 0.38, [IN.blue, IN.cream, IN.green]), { wall: 1, hang: 1 }],
      ['banner', 'A hung cloth, its foot cut to a point, with a wheel on it', (K) => K.banner(0, 2.3, 0.01, 0.3, 1.3, IN.crimson), { wall: 1, hang: 1 }],
      ['spokes', 'The inn’s wheel sign, flat on a wall', (K) => K.spokes(0, 1.6, 0.01, 0.35), { wall: 1, hang: 1 }],
      ['logs', 'A wood fire on a hearth. The game’s flames are added in the room', (K) => K.logs(0, 0, 0)],
      ['window', 'A leaded window with an oak frame and a sill (drawn here in its wall)', (K) => { const o = [-0.6, 0.6, 1, 2.2]; K.ink(IN.lime, SURF.plaster).wall(-1.2, 1.2, 0, 2.8, 0, 1, [o]); K.window(o, 0, 1); }, { back: false }],
      ['wall', 'A stretch of wall with holes left for windows and doors. Draws only: give it its `solid`', (K) => K.ink(IN.lime, SURF.plaster).wall(-1.6, 1.6, 0, 2.8, 0, 1, [[-0.9, -0.1, 0, 2.1], [0.5, 1.1, 1.1, 2]])],
      ['boards', 'A floor of boards, each its own shade', (K) => K.boards(-1, 1, -0.8, 0.8, 0), { up: 0.7 }],
      ['beam', 'A timber from one point to another', (K) => K.ink(IN.oak).beam([-1, 2, 0], [1, 2, 0], 0.18, 0.22), { hang: 1 }],
      ['bend', 'A bent timber through several points: a brace, a crook', (K) => K.ink(IN.oak).bend([[-0.6, 1.2, 0], [-0.5, 1.7, 0], [-0.2, 2, 0], [0.4, 2.1, 0]], 0.14, 0.16), { hang: 1 }],
    ], left: [['at w ink lit b solid top sheet shellOf done', 'the pen itself: where one stands, its colour, a plain block, what is solid, the finish'], ['flame lick embers', 'fire: the flame on a wick, the flames over a hearth, a bed of coals. Drawn by `done`, on the room’s own fire meshes'], ['spokesAt', '`spokes`, carved small on a beam'], ['W', 'its colours']] },

  { id: 'joinery', file: 'ironhaven-rooms-joinery.js', cls: 'Joiner', over: 'rooms', title: 'Rooms: the joinery', what: 'What was added to the first kit: storage, arms, cloth, stairs, arches, a chimney. Use this class, not the one under it.',
    begin: 'const K = new Joiner(zone, seed).at(0, 0, 0);   // and every piece of the sheet before',
    ...rooms(Joiner), pieces: [
      ['kist', 'A chest that is only furniture (it does not open). Its front is to +z', (K) => K.kist(0, 0)],
      ['sack', 'A full sack, tied', (K) => K.sack(0, 0)],
      ['basket', 'A woven basket; `full` a colour to heap in it', (K) => K.basket(0, 0, 0, 0.24, 0.24, 0xa8763c)],
      ['bucket', 'A wooden bucket, with or without water', (K) => K.bucket(0, 0, 0, 0.16, 0.28, true)],
      ['coil', 'A coil of rope on the floor, or `hung` on a wall', (K) => K.coil(0, 0, 0)],
      ['boots', 'A pair of boots', (K) => K.boots(0, 0, 0)],
      ['book', 'A shut book', (K) => K.book(0, 0, 0)],
      ['open', 'A book lying open', (K) => K.open(0, 0, 0), { up: 0.7 }],
      ['helm', 'A helmet, to stand on a shelf', (K) => K.helm(0, 0, 0)],
      ['sword', 'A sword against a wall, point down', (K) => K.sword(0, 1.6, 0.04), { wall: 1, hang: 1 }],
      ['shield', 'A round shield on a wall', (K) => K.shield(0, 1.5, 0.05, 0.36), { wall: 1, hang: 1 }],
      ['spear', 'A spear or other long arm leant on a wall, `kind` its head', (K) => { for (let i = 0; i < 3; i++) K.spear(i * 0.25, 0.3, 0.04, 2.35, i); }, { wall: 1, one: (K) => K.spear(0, 0.3, 0.04) }],
      ['sconce', 'A candle on a brass bracket, its plate to the wall (−z), lit', (K) => K.sconce(0, 1.7, 0), { wall: 1, hang: 1 }],
      ['drape', 'A curtain gathered on a rail', (K) => K.drape(-0.6, 0.6, 2.1, 1.9, 0.05, IN.crimson), { wall: 1, hang: 1 }],
      ['hung', 'Cloth folded over a line', (K) => K.hung([-0.5, 1.7, 0], [0.5, 1.7, 0], 0.7, 0x8d8268), { hang: 1 }],
      ['heap', 'Cloth let fall in a mound: a rumpled bed, a dropped cloak', (K) => K.heap(0, 0, 0, 0.5, 0.35, 0.18, IN.blue)],
      ['door', 'A shut door of planks and iron in its frame, one leaf or two. Not solid: the wall is', (K) => K.door(0, 0, 0, 0.5, 2.05), { wall: 1 }],
      ['chimney', 'A chimney breast with its fireplace, the fire lit', (K) => K.chimney(0, 0.95, 0.55, 2.7, 1.1, 1.0, 0.8), { wall: 1 }],
      ['flight', 'A wooden stair, climbed as it is drawn', (K) => K.flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11), { yaw: 0.9 }],
      ['rail', 'A rail of turned balusters between two newels', (K) => K.rail([-0.9, 0, 0], [0.9, 0, 0])],
      ['baluster', 'One turned baluster', (K) => K.baluster(0, 0, 0, 0.9)],
      ['newel', 'One newel post with its ball', (K) => K.newel(0, 0, 0, 1.05)],
      ['planks', 'Boards on end along a wall: wainscot, a partition’s face', (K) => K.planks(-0.9, 0.9, 0, 1.1, 0.02), { wall: 1 }],
      ['pillar', 'An eight-sided stone pillar', (K) => K.pillar(0, 0, 0.26, 2.9)],
      ['head', 'The arched head of an opening `wall` left square (drawn here in its wall)', (K) => { K.ink(IN.stone, SURF.stone).wall(-1.3, 1.3, 0, 2.9, 0, 1, [[-0.7, 0.7, 0, 2.3]]); K.ink(IN.stone, SURF.stone).head(0, 0.7, 1.6, 2.3, 0, 1, 0.5, { ring: 0.16 }); }],
      ['groin', 'A groined vault over a square, with ribs', (K) => K.groin(-1.5, 1.5, -1.5, 1.5, 1.6, 1.1), { up: -0.1, hang: 1 }],
      ['arcRib', 'One rib of a vault', (K) => K.ink(IN.dress, SURF.slab).arcRib([-1.3, 0], [1.3, 0], 1.4, 1), { hang: 1 }],
    ], left: [['sub round whole shellOf', 'the pen: a frame within a frame, solid all round'], ['deck', 'an upper floor as it is stood on, not drawn: lay `boards` on it'], ['SURF W roll', 'its surfaces and colours, and a seeded roll']] },

  { id: 'coast-rooms', file: 'coast-rooms-kit.js', cls: 'Port', over: 'joinery', title: 'Rooms of the capital (Gilded Coast)', what: 'The two sheets before in driftwood, paint and tile, and what lies about in a warm port. Its light is laid on by `K.lamp`.',
    begin: 'const K = new Port(zone, h, seed, \'sun\');   // h: the house’s sheet. Ends: return K.close(g, \'coast-inn\', {});',
    make: (zone) => { const K = new Coast(zone, { yaw: 0, sy: [0], E: 9 }, 5, 'sun'); return K.home(); }, finish: (K, g) => { one(K, g); for (const k of ['S', 'V']) { const m = K[k].mesh(k); if (m.geometry.attributes.position.count) g.add(m); } }, pieces: [
      ['crate', 'A slatted crate, stood on; `ink` its paint', (K) => K.crate(0, 0, 0.4, 0.3, 0.5)],
      ['bale', 'A roped bale in sacking, stood on', (K) => K.bale(0, 0, 0.5, 0.35, 0.6)],
      ['tun', 'A great cask lying in a cradle, its head to +z, climbed onto', (K) => K.tun(0, 0, 0.55, 0.7)],
      ['amphora', 'A tall clay jar with two handles', (K) => K.amphora(0, 0, 0)],
      ['lemons', 'A bowl of lemons', (K) => K.lemons(0, 0, 0)],
      ['lemon', 'One lemon', (K) => K.lemon(0, 0, 0)],
      ['bunch', 'A hanging bunch: 0 thyme, 1 bay, 2 garlic, 3 red peppers, 4 lavender', (K) => { for (let i = 0; i < 5; i++) K.bunch(i * 0.28, 2, 0, i); }, { hang: 1, one: (K) => K.bunch(0, 2, 0, 0) }],
      ['fishOf', 'A fish, hung by its tail or laid `flat`', (K) => { K.fishOf(0, 0.02, 0, 1, true); K.fishOf(0.5, 0.5, 0, 1); }, { one: (K) => K.fishOf(0, 0.02, 0, 1, true) }],
      ['net', 'A net hung between two points, with corks', (K) => K.net([-0.9, 2, 0], [0.9, 2, 0], 1.1), { hang: 1 }],
      ['float', 'A glass float in its netting', (K) => K.float(0, 0.1, 0)],
      ['pot', 'A lobster pot', (K) => K.pot(0, 0, 0)],
      ['oar', 'An oar, or a bare spar', (K) => K.oar([-0.9, 0.05, 0], [0.9, 0.05, 0.1])],
      ['block', 'A pulley block', (K) => K.block(0, 0.12, 0)],
      ['fake', 'Rope laid down in a heaped coil', (K) => K.fake(0, 0, 0, 0.3)],
      ['ship', 'A model ship hung on threads', (K) => K.ship(0, 1.8, 0, 0), { hang: 1 }],
      ['cage', 'A hanging cane cage with a finch', (K) => K.cage(0, 1.7, 0), { hang: 1 }],
      ['hammock', 'A hammock between two hooks. Nobody can lie in it', (K) => K.hammock([-1.2, 1.6, 0], [1.2, 1.6, 0]), { hang: 1 }],
      ['chart', 'A chart of the three islands on a wall', (K) => K.chart(0, 1.5, 0.02, 0.6, 0.4), { wall: 1, hang: 1 }],
      ['wash', 'A line of washing or of flags', (K) => K.wash([-1.2, 2, 0], [1.2, 2, 0], [0xd8ccb0, 0x4d7180, 0xd3a98a, 0xd8ccb0]), { hang: 1 }],
      ['lantern', 'The hanging lantern, `y` its foot. Its chain is cut or drawn out to the ceiling over it by itself', (K) => K.lantern(0, 1.9, 0, 0.5), { hang: 1 }],
      ['louvre', 'A louvred shutter in a wall’s plane', (K) => K.louvre(-0.35, 0.35, 0.9, 2.1, 0), { hang: 1 }],
      ['ajar', 'A shutter leaf folded back in a window’s side', (K) => K.ajar(0, 0.9, 2.1, 0.45, 0.3, 1), { hang: 1, yaw: 1 }],
      ['hatch', 'A warehouse hatch, its doors open and a bar to lean on', (K) => K.hatch({ u: 0, w: 1.3, sill: 0, head: 2.1, y0: 0, y1: 2.1 }, 0.35), { yaw: 0.2 }],
      ['leafDoor', 'The street door from inside: two painted leaves, shut', (K) => K.leafDoor({ u: 0, w: 1.4, head: 2.2, sill: 0 })],
      ['pavers', 'A floor of square clay tiles', (K) => K.pavers(-1, 1, -0.8, 0.8), { up: 0.7 }],
      ['tiles', 'Glazed tiles on a wall, white and blue', (K) => K.tiles(-0.9, 0.9, 0, 1.1), { wall: 1 }],
      ['ceiling', 'A limewashed ceiling on joists', (K) => K.ceiling(-1.3, 1.3, -1, 1, 2.6), { hang: 1, up: -0.25 }],
      ['storey', 'A floor of boards with the ceiling under it', (K) => K.storey(2.6, [[-1.3, 1.3, -1, 1]]), { hang: 1, up: 0.15 }],
      ['flight', 'The joinery’s stair, here a floor one climbs from below', (K) => K.flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11), { yaw: 0.9 }],
      ['tread', 'The same with painted tiles on its risers', (K) => K.tread(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11), { yaw: 0.6 }],
    ], left: [['mesher take home light1 anchorAt into shellOf thin dark lamp face sunny close', 'the pen, the light and the finish'], ['shell', 'the four walls of a whole house with the windows its street has: see any `coast-rooms-*.js`'], ['ball', 'a plain ball, for fruit and the like'], ['rowOf planOf', 'a room’s own line, for `coast-rooms-city.js`'], ['C LIGHT SURF W roll DAY', 'colours, light and rolls']] },

  { id: 'portclare-rooms', file: 'coast-rooms-port-kit.js', cls: 'Port', over: 'joinery', title: 'Rooms of Portclare (Gilded Coast)', what: 'The joinery in grey, salt-worn wood and damp plaster, for the half-empty fishing town. Another `Port` than the one before.',
    begin: 'export const build = room(turn, (K, g, zone) => { K.on(x, y, z, yaw); … });   // K.on, never K.at',
    make: (zone) => new Clare(zone, 5, 0), finish: (K, g) => { one(K, g); if (K.S) g.add(K.S.mesh('shell')); }, pieces: [
      ['crate', 'A plain grey crate, stood on', (K) => K.crate(0, 0, 0)],
      ['bale', 'A bale of hemp in its bands, stood on', (K) => K.bale(0, 0, 0)],
      ['ladder', 'A ladder to look at, not to climb', (K) => K.ladder(0, 0, 2.4, 0.5, 0)],
      ['net', 'A hung net, sagging', (K) => K.net([-0.9, 2, 0], [0.9, 2, 0], 1.3), { hang: 1 }],
      ['rope', 'Rope through a line of points', (K) => K.rope([[-0.8, 0.04, 0], [-0.3, 0.04, 0.2], [0.2, 0.04, -0.1], [0.8, 0.04, 0.1]])],
      ['hang', 'A rope slung between two points', (K) => K.hang([-0.9, 2, 0], [0.9, 2, 0], 0.4), { hang: 1 }],
      ['pegs', 'A rail of pegs on a wall; `full(i)` hangs a thing on one', (K) => K.pegs(-0.8, 0.8, 1.6, 0.3, () => {}), { wall: 1, hang: 1 }],
      ['worn', 'The pale worn middle of a bench’s top, laid over a bench', (K) => { K.bench(0, 0, 0.8); K.worn(0, 0, 0.6, 0.14, 0.465); }, { up: 0.6, one: (K) => K.worn(0, 0, 0.6, 0.14, 0.465) }],
      ['way', 'The way out: a door of tarred boards, its bar, a step and a mat', (K) => K.way(0), { wall: 1 }],
      ['shutter', 'What stands in a window: ‘open’ panes, ‘shut’ shutters, or ‘board’ed up', (K) => { ['open', 'shut', 'board'].forEach((h, i) => K.shutter([i * 1.1 - 0.4, i * 1.1 + 0.4, 1, 2, h], 0.3)); }, { hang: 1, yaw: 0.25, one: (K) => K.shutter([-0.4, 0.4, 1, 2, 'open'], 0.3) }],
      ['damp', 'The wet and the salt rising in a plaster wall', (K) => K.damp(-1.5, 1.5, 0, 1.1), { wall: 1, yaw: 0.2 }],
      ['pale', 'A pale patch and a nail, where a picture was', (K) => K.pale(0, 1.5, 0.3, 0.4), { wall: 1, hang: 1, yaw: 0.2 }],
      ['walls', 'Four plastered walls with their windows and the damp in them, solid', (K) => K.walls({ x0: -2, x1: 2, z0: -1.6, z1: 1.6, y1: 2.6, win: { n: [[-0.5, 0.5, 1, 2, 'open']] }, sides: 'nw' })],
      ['deckBoards', 'A floor of old grey boards', (K) => K.deckBoards(-1, 1, -0.8, 0.8, 0), { up: 0.7 }],
      ['flags', 'A floor of stone flags', (K) => K.flags(-1, 1, -0.8, 0.8, 0), { up: 0.7 }],
      ['over', 'The underside of the floor above: boards on joists', (K) => K.over(-1.3, 1.3, -1, 1, 2.6), { hang: 1, up: -0.25 }],
      ['rafters', 'A pitched roof from within', (K) => K.rafters(1.8, -1.5, 1.5, 1.6, 3), { hang: 1, up: -0.1 }],
      ['flight', 'The joinery’s stair, here come at from below', (K) => K.flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11), { yaw: 0.9 }],
    ], left: [['pt on pools glow chest spot loose side sunny dirIn well part inside room', 'the frame, the light and the row of a room'], ['lamp', 'the kit’s `lantern`, and the light it gives'], ['strand', 'one thin line'], ['tread', 'a `deck` that is one low step: not drawn'], ['water', 'the sea under a floor, one mesh that moves'], ['P SURF Mesher W G DAY v3 w3 say', 'colours, and what the rooms share']] },

  { id: 'lane', file: 'coast-rooms-lane.js', title: 'Shared by the old town’s rooms (Gilded Coast)', what: 'Not a kit: pieces one room made and its neighbours borrow. It has the plain bed.',
    begin: 'cot(K, x, z, { ink });   // functions; K is the capital’s `Port`',
    make: (zone) => { const K = new Coast(zone, { yaw: 0, sy: [0], E: 9 }, 5, 'sun'); return K.home(); }, finish: (K, g) => one(K, g), pieces: [
      ['cot', 'A plain bed made up with a blanket, its head to −z; wide enough for two with `hw: 0.7, n: 2`', (K) => Lane.cot(K, 0, 0), { yaw: 0.8 }],
      ['cot, legs: false', 'The same as a box of boards: a bunk, or a pallet on the floor', (K) => Lane.cot(K, 0, 0, { legs: false, top: 0.3 }), { yaw: 0.8 }],
      ['cat', 'A cat asleep', (K) => Lane.cat(K, 0, 0, 0)],
      ['scallop', 'A scallop shell, on a thread or a wall', (K) => Lane.scallop(K, 0, 0.1, 0)],
      ['rafters', 'A pitched roof from under, with its gables', (K) => Lane.rafters(K, { ridge: 'z', w: 5, d: 5, E: 2.4, top: 4.6 }, 2.5, 2.5), { hang: 1, up: -0.1 }],
    ], left: [['sideDoor sideLeaf outdoors', 'a second door in a house of the street, in and out'], ['pitch disc roll', 'sums, and a round face']] },

  { id: 'portclare-shared', file: 'coast-rooms-port-home.js', title: 'Shared by Portclare’s rooms (Gilded Coast)', what: 'Not a kit either: what Portclare’s houses, shops and inn borrow from one another.',
    begin: 'counter(K, -2.2, 1.3, -1.1);   // functions; K is Portclare’s `Port`',
    make: (zone) => new Clare(zone, 5, 0), finish: (K, g) => { one(K, g); if (K.S) g.add(K.S.mesh('shell')); }, pieces: [
      ['cot', 'A bed of grey planks with a straw tick and a blanket', (K) => Home.cot(K, 0, 0, 0, 0), { yaw: 0.8 }],
      ['counter', 'A shop’s counter with a plank top', (K) => Home.counter(K, -1, 1, 0)],
      ['sheeted', 'A thing under a dust sheet; `seat` if it is a chair', (K) => Home.sheeted(K, 0, 0, 0, 0.6, 0.4, 0.8)],
      ['hearth', 'A hearth on a wall with a pot over it, burning small', (K) => { K.side = () => K; Home.hearth(K, 'n', 0, 0); }, { wall: 1 }],
      ['house', 'The whole inside of a small house: walls, two floors, a roof and its stair', (K) => Home.house(K, { X: 3, Z: 3.5, h: 2.7, eave: 4.2, ridge: 6 }), { up: 0.2 }],
    ], left: [['locked pick twoWays', 'a locked street door, and a second way out by the roof']] },

  { id: 'mark-rooms', file: 'mark-rooms-kit.js', cls: 'Berth', over: 'coast-rooms', title: 'Rooms of the Mark', what: 'Everything of the capital’s rooms in tarred ship’s timber, and furs, fires, and what raiders brought home.',
    begin: 'const K = new Berth(zone, seed, yaw);   … return K.close(g, \'mark-inn\', {});',
    make: (zone) => { const K = new Berth(zone, 5, 0); return K.at(0, 0, 0); }, finish: (K, g) => { one(K, g); for (const k of ['S', 'V']) { const m = K[k].mesh(k); if (m.geometry.attributes.position.count) g.add(m); } }, pieces: [
      ['bunk', 'A bed built into a wall, one or more over another, with a curtain', (K) => K.bunk(0, 0, 0, { tiers: 2 })],
      ['bunk, one bed', 'The same as a single bed, boxed in. The plain bed on four legs is `cot`, two sheets up', (K) => K.bunk(0, 0, 0, { cloth: [] })],
      ['skin', 'A fur thrown down: bear, elk, or sheep (`fleece`)', (K) => K.skin(0, 0, 0, 0), { up: 0.6 }],
      ['tubseat', 'A seat cut from a cask, with a fur', (K) => K.tubseat(0, 0, 0)],
      ['vertebra', 'A whale’s bone to sit on', (K) => K.vertebra(0, 0)],
      ['gilded', 'A worn gilt chair out of a palace', (K) => K.gilded(0, 0, 0)],
      ['fire', 'An open hearth in the middle of a floor, lit', (K) => K.fire(0, 0)],
      ['stove', 'A stove made of an iron buoy, its pipe up to `top`', (K) => K.stove(0, 0, 2.8)],
      ['cauldron', 'An iron pot on three chains from `top`', (K) => K.cauldron(0, 0.7, 0, 0.32, 2), { hang: 1 }],
      ['lantern', 'The hanging lantern, as the first kit’s: `y` is its foot', (K) => K.lantern(0, 1.9, 0, 0.5), { hang: 1 }],
      ['crystal', 'A chandelier from a palace', (K) => K.crystal(0, 2.1, 0, 0.5, 2.8), { hang: 1 }],
      ['bell', 'A hung bell with its rope', (K) => K.bell(0, 1.5, 0, 0.3, 2.5), { hang: 1 }],
      ['lady', 'A marble statue wearing coats and a hat', (K) => K.lady(0, 0, 0)],
      ['head', 'A ship’s figurehead: ‘lady’, ‘horse’, ‘bird’ or ‘seal’', (K) => { ['lady', 'horse', 'bird', 'seal'].forEach((k, i) => K.head(k, i * 1.1, 1, 0, 0.5)); }, { hang: 1, one: (K) => K.head('lady', 0, 1, 0, 0) }],
      ['portrait', 'A great painting in gilt: `kind` 0 a lady, 1 a man, 2 the sea', (K) => { for (let i = 0; i < 3; i++) K.portrait(i * 1.1, 1.6, 0, 0.4, 0.5, i); }, { wall: 1, hang: 1, yaw: 0.25, one: (K) => K.portrait(0, 1.6, 0, 0.4, 0.5, 0) }],
      ['nameboard', 'A ship’s name board, its letters planed off', (K) => K.nameboard(0, 1.8, 0, 0.9), { wall: 1, hang: 1 }],
      ['colours', 'A captain’s flag hung from a pole', (K) => K.colours(0, 2.6, 0, 0.5, 1.8, N.red, 'wave'), { hang: 1, yaw: 0.3 }],
      ['rack', 'Spears and harpoons in a rack on a wall', (K) => K.rack(0, 0.7), { wall: 1 }],
      ['tray', 'A shield laid flat to carry cups', (K) => K.tray(0, 0, 0), { up: 0.6 }],
      ['place', 'Somebody’s dinner: a plate, a cup, a loaf', (K) => { for (let i = 0; i < 3; i++) K.place(i * 0.5, 0, 0, i); }, { up: 0.6, one: (K) => K.place(0, 0, 0, 0) }],
      ['spread', 'A chart spread flat on a table', (K) => K.spread(0, 0, 0, 0.6, 0.4), { up: 0.9 }],
      ['boat', 'A rowing boat hung from ropes, or standing', (K) => K.boat(0, 0.5, 0, 0)],
      ['hung', 'Cloth over a line, thicker than the joinery’s', (K) => K.hung([-0.5, 1.7, 0], [0.5, 1.7, 0], 0.7, N.red), { hang: 1 }],
      ['decking', 'A floor of planks from a dozen ships', (K) => K.decking(-1.2, 1.2, -0.9, 0.9), { up: 0.7 }],
      ['bulkhead', 'A wall of ship’s planks on end, solid', (K) => K.bulkhead(-1.3, 1.3, () => 2.4)],
      ['rock', 'A wall of rough black stone, solid', (K) => K.rock(-1.3, 1.3, 0, 2.4)],
      ['pane', 'A window in an oak box, set on a wall', (K) => K.pane(0, 1.4, 0.8, 0.8), { wall: 1, hang: 1 }],
    ], left: [['tube', 'a limb or a horn: a shape'], ['hullOf flanks', 'the inside of an upturned ship, drawn and solid: see `mark-rooms-inn.js`'], ['lamp1 close chestAt keepOf back', 'the finish and the rows of a room'], ['DIM N W SURF roll C spot DAY', 'colours, light and rolls']] },

  { id: 'square-rooms', file: 'ironhaven-rooms-square-kit.js', cls: 'Fit', title: 'The Herald’s and the supply rooms (Ironhaven)', what: 'A second furniture kit, older and apart from the others: its calls are like the first kit’s but not the same. New rooms use the joinery.',
    begin: 'const F = new Fit(zone, seed);   F.at(x, y, z, yaw).bench(2.2);   // each piece stands at F.at',
    make: (zone) => { const F = new Fit(zone, 5); return F.at(0, 0, 0); }, finish: (K, g) => one(K, g), pieces: [
      ['bench', 'A walnut bench', (K) => K.bench(1.6)],
      ['chair', 'A plain chair; `back` 1 or −1 is which way its back is', (K) => K.chair(0, 0, -1)],
      ['stool', 'A round stool', (K) => K.stool(0, 0)],
      ['barrel', 'An upright barrel', (K) => K.barrel(0, 0)],
      ['crate', 'A pine crate, by its corners, stood on', (K) => K.crate(-0.4, 0.4, 0, 0.6, -0.3, 0.3)],
      ['candle', 'A candle, lit or not', (K) => K.candle(0, 0, 0)],
      ['stick', 'A brass candlestick and its candle', (K) => K.stick(0, 0, 0)],
      ['lantern', 'A lantern of iron and glass, its top at `y`', (K) => K.lantern(0, 2, 0), { hang: 1 }],
      ['hung', 'The same on its chain, which goes up to `top`', (K) => K.hung(0, 2, 0, 2.6), { hang: 1 }],
      ['sheets', 'Loose papers on a table', (K) => K.sheets(0, 0, 0, 4), { up: 0.9 }],
      ['open', 'A large book lying open', (K) => K.open(0, 0, 0), { up: 0.7 }],
      ['pot', 'An ink pot and its quill', (K) => K.pot(0, 0, 0)],
      ['books', 'A run of books along a shelf', (K) => K.books(-0.5, 0.5, 0, -0.1, 0.1, 0.3)],
      ['banner', 'A long crimson banner of the Crown', (K) => K.banner(0, 2.8, 0, 0.7, 2, 'horn'), { wall: 1, hang: 1 }],
      ['sign', 'A round sign: ‘horn’ or ‘sword’', (K) => { K.sign('horn', 0, 1.6, 0, 0.35); K.sign('sword', 0.95, 1.6, 0, 0.35); }, { wall: 1, hang: 1, one: (K) => K.sign('horn', 0, 1.6, 0, 0.35) }],
      ['door', 'A shut door of planks', (K) => K.door(1, 2.1), { wall: 1 }],
      ['stair', 'A straight stair', (K) => K.stair(2.4, 2.1, 1, { ink: FC.walnut, surf: SURF.wood }), { yaw: -0.5 }],
      ['wall', 'A wall with windows and arches cut in it', (K) => K.wall({ x0: -1.6, x1: 1.6, y0: 0, y1: 2.8, ink: FC.trim, ops: [{ c: 0, hw: 0.45, y0: 0.9, y1: 1.9, arch: true }] })],
    ], left: [['mesh rnd rng pick at ink W d s b round drum bar', 'the pen'], ['lamp pool wallpool Light', 'light'], ['C', 'its colours']] },

  /* ================================ the Coast out of doors, and its great rooms ================================ */
  { id: 'gardens', file: 'coast-gardens-kit.js', cls: 'Mason', title: 'Gardens and pale stone (Gilded Coast)', what: 'Dressed stone and clipped green for the palace’s terraces, in six meshes.',
    begin: 'const m = new Mason(zone);   …   const q = yield* m.meshes(\'coast:name\');   // then g.add what is in q',
    make: (zone) => new Gardens.Mason(zone), finish: (m, g) => { const q = drain(m.meshes('sheet')); for (const k in q) if (k !== 'f' && q[k].geometry.attributes.position.count) g.add(q[k]); }, pieces: [
      ['bench', 'A stone garden seat; (dx, dz) is the way it looks', (m) => m.bench(0, 0, 0, 0, 1)],
      ['urn', 'A stone urn', (m) => m.urn(0, 0, 0)],
      ['ball', 'A stone ball on a foot, for a pier', (m) => m.ball(0, 0, 0)],
      ['lantern', 'A street lantern on an iron stem', (m) => m.lantern(0, 0, 0)],
      ['hedge', 'A hedge clipped square', (m) => m.hedge(-1.2, 1.2, 0, 1.1, -0.35, 0.35)],
      ['cone', 'A clipped yew', (m) => m.cone(0, 0, 0)],
      ['rail', 'A stone balustrade along x or z, `piers` at its ends', (m) => m.rail(-1.8, 0, 1.8, 0, 0, { piers: true })],
      ['block', 'A plain block of stone, solid and stood on', (m) => m.block(-0.6, 0.6, 0, 0.9, -0.4, 0.4)],
      ['low', 'Low stone one steps up on: a kerb, a rim', (m) => m.low(-1, 1, 0, 0.25, -0.4, 0.4)],
      ['pave', 'A sheet of paving', (m) => m.pave(-1.2, 1.2, -0.9, 0.9, 0), { up: 0.7 }],
      ['gravel', 'Gravel, with holes left for beds', (m) => m.gravel(-1.2, 1.2, -0.9, 0.9, 0, [[-0.4, 0.4, -0.3, 0.3]]), { up: 0.7 }],
      ['flight', 'A wide stone stair between solid parapets', (m) => m.flight(0, 0, 0, 1, 3, 3, 0), { yaw: 0.8, under: 3.2 }],
    ], left: [['meshes', 'the finish'], ['lathe look dome', 'shapes: a turned thing, a face, a half ball of leaves'], ['greenMaterial C', 'the green’s own surface, and the colours']] },

  { id: 'avenue', file: 'coast-avenue-kit.js', cls: 'Builder', over: 'gardens', title: 'Great fronts (Gilded Coast)', what: 'What the gates and arches of the great street are cut from, over the sheet before.',
    begin: 'const m = new Builder(zone);   // and every piece of the gardens',
    make: (zone) => new Builder(zone), finish: (m, g) => { const q = drain(m.meshes('sheet')); for (const k in q) if (k !== 'f' && q[k].geometry.attributes.position.count) g.add(q[k]); }, pieces: [
      ['column', 'A turned column on a square foot', (m) => m.column(0, 0, 0, 0.4, 5)],
      ['parapet', 'A balustrade along any line', (m) => m.parapet(-2, 0, 2, 0.6, 0)],
      ['band', 'A moulding round a box: a cornice, a plinth', (m) => m.band(-1.2, 1.2, -0.8, 0.8, 0, 0.3, 0.15)],
      ['face', 'A face of wall with round-headed openings', (m) => m.face('z', 0, 1, -3, 3, 0, 5, [{ c: 0, w: 2, y0: 0, spring: 2.6 }], 0.6)],
    ], left: [] },

  { id: 'basins', file: 'coast-basins-kit.js', cls: 'Build', title: 'The harbour’s pen (Gilded Coast)', what: 'No furniture: a pen that draws and makes solid at once. The boats and the quays’ clutter drawn with it live in `coast-basins-life.js`.',
    begin: 'const M = new Build(seed, zone);   M.at(x, y, z, yaw).ink(hex, SURF.wood).blk(…);',
    make: (zone) => new Basin(5, zone).at(0, 0, 0).ink(0x8a7656, SURF.wood), finish: (M, g) => lay(M, g), pieces: [
      ['blk', 'A block, drawn and solid, and stood on', (M) => M.blk(0, 0.4, 0, 0.5, 0.4, 0.35)],
      ['cyl', 'A round post or drum, drawn and solid', (M) => M.cyl(0, 0, 0, 0.25, 0.22, 1.1)],
      ['rope', 'A rope or a thin spar, with a sag', (M) => M.rope([-1, 1.2, 0], [1, 1.2, 0], 0.03, 0.35), { hang: 1 }],
      ['bar', 'A round bar between two points', (M) => M.bar([-0.9, 0.1, 0], [0.9, 0.6, 0], 0.07)],
      ['lump', 'A rounded lump: a bush, a sack, a sleeping cat', (M) => M.lump(0, 0.25, 0, 0.45, 0.3, 0.35)],
    ], left: [['at W sol floor post mesh', 'the pen, and what is solid but not drawn'], ['basinMaterial C SURF pick', 'its surface, colours and rolls']] },

  { id: 'mages', file: 'coast-mages-rooms-kit.js', cls: 'Round', title: 'Round rooms (the mages, Gilded Coast)', what: 'For a round hall under a dome: everything is placed by an angle and a distance from the middle.',
    begin: 'const R = new Round(zone, seed);   // P(a, r, y) is a place at angle a, r metres out',
    make: (zone) => new Mages.Round(zone, 5, 0), finish: (R, g) => one(R, g), pieces: [
      ['rail', 'A curved rail of turned posts, solid', (R) => R.rail(3, 0, 0.9, 2.2, 8)],
      ['leaves', 'A tall pair of shut doors in the round wall', (R) => Mages.leaves(R, -PI / 2, 3, 1.8, 3.2, 0.1)],
      ['sconce', 'A lamp of glass and brass on the wall', (R) => Mages.sconce(R, -PI / 2, 3, 1.8, []), { hang: 1 }],
      ['drum', 'The round wall itself, in flat faces, with its windows', (R) => Mages.drum(R, { r: 3, n: 16, top: 3.4, wins: () => [], ink: [Mages.HUE.white, SURF.stone, 0.03], trim: [Mages.HUE.light, SURF.plain, 0.03] }), { up: 0.7 }],
      ['hoop', 'A hoop in any plane, as on a great instrument', (R) => R.ink(Mages.HUE.brass).hoop([0, 1.2, 0], 0.9, 0.04, [1, 0, 0], [0, 1, 0]), { hang: 1 }],
      ['ball', 'A smooth ball', (R) => R.ink(Mages.HUE.sea).ball(0, 0.4, 0, 0.4)],
      ['turn', 'Anything turned on a lathe, by its outline', (R) => R.ink(Mages.HUE.white, SURF.plain).turn(0, 0, 0, [[0.3, 0], [0.3, 0.1], [0.08, 0.25], [0.1, 0.7], [0.35, 0.9], [0, 0.92]])],
    ], left: [['ink ring skirt tube plate block plates blocks', 'the pen: rings, and what is solid by its angles'], ['metal seaGlass SEEN mirror still', 'surfaces: brass that shines, a window on the sea, still water'], ['domeAt domeProf P TAU HUE lerp yawOf G', 'sums and colours']] },

  { id: 'church', file: 'coast-church-kit.js', over: 'mages', title: 'The great church (Gilded Coast)', what: 'White stone, pointed arches and stained glass, drawn with the round rooms’ pen.',
    begin: 'const R = new Round(zone, seed);   pillar(R, x, z, y1);   // functions, not methods',
    make: (zone) => new Church.Round(zone, 5, 0), finish: (R, g) => one(R, g), pieces: [
      ['pillar', 'A great pillar with four shafts', (R) => Church.pillar(R, 0, 0, 6)],
      ['shaft', 'A slim shaft up a wall, from a bracket', (R) => Church.shaft(R, 0, 0, 1, 6), { hang: 1 }],
      ['vault', 'One bay of ribbed vault', (R) => Church.vault(R, [[-3, -3], [3, -3], [3, 3], [-3, 3]], 2, 5.5), { hang: 1, up: -0.1 }],
      ['face', 'A face of wall with pointed windows, solid', (R) => { const F = Church.plane([-3.5, 0], [3.5, 0], [0, 5]); Church.face(R, F, 0, 7, [{ u: 2, w: 1.6, y0: 2, y1: 5.8, back: 0x33414d }, { u: 5, w: 1.6, y0: 2, y1: 5.8, back: 0x33414d }]); }],
    ], left: [['Round turn', 'the pen of the round rooms, that can also stand in a frame of its own'], ['P plane head spr arc', 'sums for a wall and a pointed arch'], ['stained coloured skies sunTick', 'the coloured glass and what the sun does after it'], ['NAVE CHOIR PORCH AISLE ARM APSE Y WIN GLASS HUE TAU lerp', 'this church’s own plan and colours']] },

  { id: 'camps', file: 'coast-danger-kit.js', cls: 'Site', title: 'Camps and finds (Gilded Coast)', what: 'A bandits’ camp or a wreck by the road, standing on whatever ground there is. Its front is toward −w.', land: true, back: true,
    begin: 'const s = new Site(\'name\', { x, z, yaw }, zone, seed);   s.crate(u, w, 0.4);   … s.out(g, o);',
    make: (zone, g, at) => new Site('sheet', { x: at[0], z: at[2], yaw: 0 }, zone, 5), finish: (S, g) => one(S, g), pieces: [
      ['fire', 'A camp fire in a ring of stones, lit or cold', (S) => S.fire(0, 0, true)],
      ['lean', 'A shelter of sailcloth on poles, with a bed under it', (S) => S.lean(0, 0, 0, 0xb9ab8a)],
      ['roll', 'A bedroll', (S) => S.roll(0, 0, 0, 0x74705c), { up: 0.5 }],
      ['log', 'A log to sit on', (S) => S.log(0, 0, 0)],
      ['crate', 'A crate; `s` is half its side', (S) => S.crate(0, 0, 0.38)],
      ['cask', 'A cask, standing or (`lie`, an angle) on its side', (S) => { S.cask(0, 0); S.cask(1.1, 0, 1, 0.4); }, { one: (S) => S.cask(0, 0) }],
      ['sack', 'A sack', (S) => S.sack(0, 0)],
      ['wagon', 'A merchant’s wagon, `hood` 0 to 3 of its cover left, tipped by `tilt`', (S) => S.wagon(0, 0, 0, 2, 0xb9ab8a), { yaw: 0.9 }],
      ['skiff', 'A five-metre rowing boat, or turned over on the ground', (S) => S.skiff(0, 0, 0, false, 0x6b7f86), { yaw: 0.9 }],
      ['skiff, over', 'The same, turned over', (S) => S.skiff(0, 0, 0, true, 0x6b7f86), { yaw: 0.9 }],
    ], left: [['g put solid chest box out', 'where a thing stands, and the finish'], ['wheel', 'the wagon’s own wheel'], ['WOOD DARK IRON CHALK LINEN PALE LICHEN GREY beam hex face SURF', 'colours, and shapes of other kits']] },

  /* ================================ Ironhaven out of doors ================================ */
  { id: 'farms', file: 'ironhaven-farms-kit.js', title: 'Farms (Ironhaven)', what: 'The low dark farms outside the walls, and all that stands in a farmyard. Much of it would serve any poor country.', land: true,
    begin: 'const K = plot(M, zone, true, out);   K.on(x, z, yaw);   THINGS.trough(K);   … g.add(yield* finishSteps(M, \'name\'));',
    make: (zone, g, at) => { const M = new Mesher(5), K = Farm.plot(M, zone, true, { lights: [], smokes: [], fires: [], lit: [] }); K.on(at[0], at[2], 0); return K; }, finish: (K, g) => g.add(Farm.finish(K.M, 'sheet')), pieces: [
      ['longhouse', 'House and byre under one roof, of thatch or `turf`. A shell', (K) => Farm.longhouse(K, { L: 5.8, W: 2.9, h: 2.1, rise: 2.6, seed: 3, open: { front: [{ kind: 'window', x: -2.4, w: 0.55, y0: 0.9, y1: 1.5 }, { kind: 'door', x: -0.9, w: 1, y0: 0, y1: 1.75 }, { kind: 'window', x: 0.8, w: 0.55, y0: 0.9, y1: 1.5 }] }, stack: -1.7 })],
      ['cottage', 'A square cottage with a slate roof; a great barn is one five times the size. A shell', (K) => Farm.cottage(K, { L: 4.2, W: 2.6, h: 2.5, rise: 2.3, seed: 4, open: { front: [{ kind: 'window', x: -2.3, w: 0.8, y0: 0.8, y1: 1.6 }, { kind: 'door', x: -0.5, w: 1, y0: 0, y1: 1.85 }, { kind: 'window', x: 1.5, w: 0.8, y0: 0.8, y1: 1.6 }] }, stacks: [3.75], ends: [null, null] })],
      ['kiln', 'A round tower for drying corn', (K) => Farm.kiln(K, { r: 2.5, h: 3.5, rise: 3.6, seed: 77 })],
      ['cart', 'A two-wheeled hand or pony cart, empty or with ‘hay’ or ‘peat’', (K) => Farm.cart(K, 2), { yaw: 0.8 }],
      ['cart, hay', 'The same with a load', (K) => Farm.cart(K, 1, 'hay'), { yaw: 0.8 }],
      ['rick', 'A hay rick', (K) => Farm.rick(K, 1.8, 3.3, 3)],
      ['peats', 'A stack of cut peat', (K) => Farm.peats(K, 1.9, 0.85, 1.25, 3)],
      ['hurdles', 'Woven willow fence through points of the world', (K, z, g, at) => Farm.hurdles(K, [[at[0] - 2.1, at[2]], [at[0] + 2.1, at[2]]], 4)],
      ['dykes', 'Dry stone walls along lines of the world', (K, z, g, at) => drain(Farm.dykes(K.M, z, [{ pts: [[at[0] - 3, at[2]], [at[0] + 3, at[2]]] }], () => false, 4))],
      ['THINGS.trough', 'A stone water trough', (K) => Farm.THINGS.trough(K)],
      ['THINGS.well', 'A well with its roof and bucket', (K) => Farm.THINGS.well(K)],
      ['THINGS.wood', 'A stack of firewood', (K) => Farm.THINGS.wood(K, 6)],
      ['THINGS.washing', 'A washing line on two posts', (K) => Farm.THINGS.washing(K, 11)],
      ['THINGS.midden', 'A dung heap', (K) => Farm.THINGS.midden(K, 5)],
      ['THINGS.rail', 'A length of post and rail', (K) => Farm.THINGS.rail(K)],
      ['THINGS.skeps', 'Straw beehives on a stone shelf', (K) => Farm.THINGS.skeps(K, 1)],
      ['THINGS.stook', 'Sheaves of corn stood together', (K) => Farm.THINGS.stook(K, 2)],
      ['THINGS.scarecrow', 'A scarecrow', (K) => Farm.THINGS.scarecrow(K)],
      ['THINGS.nets', 'Nets hung to dry on a frame', (K) => Farm.THINGS.nets(K)],
      ['THINGS.kale', 'A bed of kale', (K) => Farm.THINGS.kale(K, 8, 2, 1.4), { up: 0.5 }],
      ['THINGS.churns', 'Three milk churns', (K) => Farm.THINGS.churns(K, 3)],
    ], left: [['plot round finish finishSteps farmMaterial windowLights', 'the frame, the finish and its surface'], ['INK TURF H roll', 'colours and sums']] },

  { id: 'hammers', file: 'ironhaven-hammers-kit.js', title: 'The Hammers (Ironhaven’s forges)', what: 'A pen for forges and sheds; the furnaces and trip hammers drawn with it live in `ironhaven-hammers-works.js`.',
    begin: 'const K = frame(M, zone, tops, x, y, z, yaw);',
    make: (zone) => { const M = mesher(zone); M.K = Hammers.frame(M, zone, null, 0, 0, 0); return M; }, finish: lay, pieces: [
      ['pipe', 'An iron pipe along a line of points', (M) => Hammers.pipe(M.ink(Hammers.INK.iron2), [[-0.9, 0.15, 0], [0.3, 0.15, 0], [0.6, 0.5, 0], [0.6, 1.4, 0]], 0.09)],
    ], left: [['coals hotBed', 'glowing coals, drawn by the district’s own fire mesh, and a floor that burns'], ['pitched', 'what is solid of a pitched roof'], ['frame Tops INK beam rod', 'the pen']] },

  { id: 'heath', file: 'ironhaven-heath-kit.js', title: 'The heath (Ironhaven)', what: 'Rocks, field stones and dry walls for wild ground.', land: true,
    begin: 'lump(M, zone, R, x, z, r, y0, h);   // R = rng(\'name\')',
    make: (zone, g, at) => { const M = mesher(zone); M.R = rng('sheet:heath'); return M; }, finish: lay, pieces: [
      ['lump', 'A broken boulder, solid and stood on', (M, z, g, at) => Heath.lump(M, z, M.R, at[0], at[2], 1.1, at[1], 1.5)],
      ['stones', 'Loose stones from a fist to a stool', (M, z, g, at) => Heath.stones(M, M.R, 14, () => [at[0] + M.R.range(-1, 1), at[1], at[2] + M.R.range(-0.7, 0.7)], 0.08, 0.3, Heath.GREY)],
      ['dryWall', 'A wall of field stones, as high as you say, broken where you say', (M, z, g, at) => Heath.dryWall(M, z, M.R, [[at[0] - 2, at[2]], [at[0] + 2, at[2]]], (t) => 1.2 - t * 0.15)],
      ['hearth', 'A fire in a ring of stones, burning or cold', (M, z, g, at) => { Heath.hearth(M, z, at[0], at[2], true); Heath.hearth(M, z, at[0] + 2, at[2], false); }, { one: (M, z, g, at) => Heath.hearth(M, z, at[0], at[2], true) }],
    ], left: [['skin skinSteps', 'a sheet of ground over a stretch of land'], ['frame RED GREY RGB', 'a place’s frame, and colours']] },

  { id: 'outside', file: 'ironhaven-outside-kit.js', title: 'Shapes for stone and timber', what: 'The shapes other kits are made of: a beam, a rod, a mass of rock. Everybody borrows `beam` and `nearFar` from here.',
    begin: 'beam(M, a, b, w, h);   // on any Mesher', ...plain, pieces: [
      ['beam', 'A squared timber between two points', (M) => Outside.beam(M.ink(0x5b4934, SURF.wood), [-0.9, 0.1, 0], [0.9, 1, 0], 0.16, 0.2)],
      ['rod', 'A thin iron tie', (M) => Outside.rod(M.ink(0x2e3137), [-0.9, 0.1, 0], [0.9, 1, 0], 0.025)],
      ['mass', 'A mass of rock or masonry to an outline. Draws only', (M) => { const R = rng('sheet:mass'); Outside.mass(M.ink(0x62605a, SURF.stone), R, Outside.ring(R, 0, 0, 2, 1.4, 9), 0, 1.8); }],
      ['portal', 'A great round-headed doorway in several orders, its doors shut. Its front is to −z', (M, zone) => Outside.portal(M, zone, { at: [0, 0, 0], yaw: 0, a0: 1.5, spring: 2, n: 3, da: 0.22, dd: 0.25, half: 1.9, top: 3.9, stone: [0x55575c, 0x4c4e54], surf: SURF.stone, leaf: 0x33363b, band: 0x523329, bandH: 0.13 }), { back: true }],
    ], left: [['hex face', 'a six-sided block and one face'], ['ring grow inRing floorIn', 'outlines, and a floor to one'], ['nearFar', 'a place drawn finely near to and plainly far off'], ['sub add mul cross norm mix3', 'sums']] },

  { id: 'ironhaven-houses', file: 'ironhaven-kit.js', title: 'Houses of Ironhaven', what: 'The city’s houses, a street at a time or one by one. All are shells.',
    begin: 'const D = layDistrict({ id, look: \'grey\', bounds, streets: [{ pts, wide: 8 }] });   D.add(g, zone);   watch(g, [D]);',
    make: (zone, g) => ({ zone, g }), finish: () => {}, pieces: [['grey', 'side'], ['grey', 'front'], ['grey', 'hip'], ['pale', 'side'], ['pale', 'hip'], ['pale', 'mansard']].map(([look, roof], i) => [`house, ${look} ${roof}`, `look ‘${look}’, roof ‘${roof}’: ${look === 'grey' ? 'the working town, dark stone and timber' : 'the Crown’s street, pale stone'}`, (q) => { const D = Iron.standAlone([Iron.house({ look, roof, w: 7.5, d: 9.5, storeys: 2 + (i % 2), shop: i === 1, jetty: look === 'grey' && i === 0, chimney: 1, seed: 11 + i }, PLACE)], 'sheet' + i); D.add(q.g, q.zone); D.show('near'); D.far.visible = false; D.far.userData.noSize = true; }]),
    left: [['layDistrict districtSteps standAlone aloneSteps watch', 'a street of them, one by itself, and the switch between near and far'], ['KIT LOOKS ROOFS SWITCH', 'its links, and the lists of looks and roofs']] },

  { id: 'coast-houses', file: 'coast-kit.js', title: 'Houses of the Gilded Coast', what: 'The same for the coast: six kinds of house, by the street or one by one. All are shells.',
    begin: 'lay(g, zone, { id, look: \'old\', bounds, streets: [{ pts, wide: 4.5 }] });',
    make: (zone, g) => ({ zone, g }), finish: () => {}, pieces: [['avenue', 4, 'hip', 'a great stone front'], ['hill', 2, 'hip', 'a villa'], ['old', 3, 'side', 'a narrow worn house of the old town'], ['store', 3, 'front', 'a warehouse'], ['sailor', 2, 'side', 'a sailor’s painted house'], ['farm', 1, 'side', 'a country house']].map(([look, storeys, roof, what], i) => [`house, ${look}`, `look ‘${look}’: ${what}`, (q) => { const D = CoastKit.raise(q.g, q.zone, [CoastKit.house({ look, storeys, roof, w: [10, 12, 6, 8.5, 6.5, 10][i], d: [12, 10, 8, 10, 8, 8][i], shop: look === 'old', stair: look === 'sailor', seed: 21 + i }, PLACE)], 'sheet' + i); D.show('near'); }]),
    left: [['lay laySteps raise', 'a street of them, or a list placed by hand'], ['KIT', 'its links']] },

  /* ================================ the Mark ================================ */
  { id: 'mark-houses', file: 'mark-kit.js', title: 'Houses of the Mark', what: 'Timber halls on stone feet under snow, nine kinds, and the walls of the terraces. All are shells.',
    call: 'D.house({ kind: \'$\', x, z, y, yaw, id, seed, width, tall })', begin: 'const D = begin(g, zone, { id });   D.house({ kind: \'hall\', x, z, yaw });   … return yield* D.done();', ...mark,
    pieces: [['hall', 'a long hall, its door in the long side'], ['house', 'stone below, logs or planks above'], ['tall', 'the same with two storeys over the stone'], ['store', 'a storehouse on stone posts'], ['inn', 'a long inn with a gallery to stand on'], ['smithy', 'a smithy with an open front and a forge that burns'], ['shed', 'a small dark shed'], ['hull', 'an old ship turned over on stone walls'], ['tower', 'a round watch tower']].map(([kind, what]) => [`house, ${kind}`, `kind ‘${kind}’: ${what}`, lodge({ kind, ...(kind === 'tower' ? { width: 9, tall: 18 } : {}) }), { under: 0.3 }]),
    left: [['begin', 'the start of it all. `D.house`, `D.thing` (next sheet), and the city’s own `D.row`, `D.terrace`, `D.wall` and `D.stair`, which are laid by its plan'], ['KIT', 'its links']] },

  { id: 'mark-things', file: 'mark-kit-things.js', title: 'Things before the Mark’s doors', what: 'What stands outside a northern house. Each sets its back to the place you name.',
    call: 'D.thing(\'$\', { x, z, y, yaw, seed })', begin: 'D.thing(\'barrel\', { x, z, yaw });   // D as on the sheet before; what one gets is rolled from its `seed`', ...mark, pieces: [
      ['logs', 'Firewood in a rick, with snow on it', thing('logs')], ['barrel', 'One to three barrels', thing('barrel', 4)], ['sacks', 'Three sacks in a pile', thing('sacks')], ['bench', 'A bench against the wall', thing('bench')], ['skis', 'Two pairs of skis leaning', thing('skis')], ['shield', 'A painted shield on the wall', thing('shield'), { wall: 1, hang: 1 }],
      ['antlers', 'Antlers on the wall', (D) => D.thing('antlers', { x: 0, z: 0, y: 1.8, yaw: 0, seed: 3 }), { wall: 1, hang: 1 }], ['sledge', 'A sledge', thing('sledge')], ['fish', 'A rack of drying cod', thing('fish')], ['hides', 'Hides laced in frames to dry', thing('hides')], ['nets', 'Nets hung to mend', thing('nets')], ['boat', 'A small boat keel up on logs', thing('boat'), { yaw: 0.9 }],
      ['fire', 'An iron basket of fire: it warms', thing('fire')], ['banner', 'A banner on a tall pole', thing('banner')], ['heap', 'A heap of shovelled snow', thing('heap')],
    ], left: [['thing', 'the call `D.thing` makes for you']] },

  { id: 'mark-keep', file: 'mark-keep-kit.js', title: 'The Keep (the Mark)', what: 'Shapes for towers a great deal larger than a house, and their dressing.',
    begin: 'D.shape({ x, z, y }, (K, r) => { cap(K, 8, 5, 12, 9, r); });', ...mark, pieces: [
      ['basket', 'A great iron basket of fire on a stone foot', shape((K) => Keep.basket(K, 0, 0, 0))],
      ['banner', 'A captain’s banner down a wall; `i` 0 to 6 is whose', shape((K) => { K.at(0, 0, 0); Keep.banner(K, 0, 9, 2.4, 8, 1); }), { hang: 1 }],
      ['beast', 'A carved beast’s head for the end of a roof', shape((K) => { K.at(0, 0, 0); Keep.beast(K.b, 1, 0, 1); }), { yaw: 1 }],
      ['slit', 'A tall pointed window in a stone frame, lit or dark', shape((K) => { K.at(0, 0, 0); Keep.slit(K, 0, 1, 0.9, 3, false); Keep.slit(K, 2, 1, 0.9, 3, true, 0.5); }), { wall: 1, hang: 1, one: shape((K) => { K.at(0, 0, 0); Keep.slit(K, 0, 1, 0.9, 3, false); }) }],
      ['cap', 'A pointed roof of any number of sides, under snow', shape((K, r) => { K.at(0, 0, 0); Keep.cap(K, 8, 4, 0, 8, r); })],
      ['gable', 'A long steep roof, under snow, stood on', shape((K, r) => Keep.gable(K, { xc: 0, hw: 4, y: 1, rise: 6, z0: -5, z1: 5, r }))],
      ['course', 'A band of stone round a tower', shape((K) => { K.at(0, 0, 0); Keep.course(K.b, 8, 3, 0.5, 0.6, 0.5); })],
      ['drum', 'The walls of a tower of `n` sides', shape((K) => { K.at(0, 0, 0); K.b.ink(Keep.TONE[1], 1, 0.03); Keep.drum(K.b, 8, 3.4, 3, 0, 7, 0.86, 1, true); })],
      ['flames', 'Tongues of a great fire', shape((K) => { K.at(0, 0, 0); Keep.flames(K.b, 0, 1, 2.2); })],
    ], left: [['snowOn stand side', 'snow on a slope, what is solid, and the frame of one side'], ['lerp PI OUT ROUND ALL TONE PALE DARK TAR OAK FRAME SLATE SEVEN', 'colours and sums']] },

  { id: 'heights', file: 'mark-heights-kit.js', title: 'The heights (the Mark)', what: 'A camp in the snow, and ice.',
    begin: 'campfire(M, zone, out, x, y, z);   // on any Mesher; out is what the piece’s build returns', ...plain, pieces: [
      ['campfire', 'A lit camp fire, the snow melted round it: it warms', (M, zone) => Heights.campfire(M, zone, M.out, 0, 0, 0)],
      ['logSeat', 'A log to sit on, with snow along it', (M, zone) => Heights.logSeat(M, zone, 0, 0, 0, 0)],
      ['windbreak', 'A leaning shelter of poles and hide', (M, zone) => Heights.windbreak(M, zone, 0, 0, 0, 0)],
      ['pole', 'A pole with a rag, to mark a way', (M) => Heights.pole(M, 0, 0, 0)],
      ['pillar', 'A pillar of ice', (M, zone) => Heights.pillar(M, zone, 0, 0, 0.6, 0, 4, 3)],
      ['spike', 'One icicle, hanging from its `y`', (M) => Heights.spike(M, 0, 1.5, 0, 0.9, 0.09, Heights.ICE[2]), { hang: 1 }],
    ], left: [['sheet', 'a skin of ice or snow laid over the land'], ['ICE SNOW ROCK WOOD ROPE', 'colours']] },

  { id: 'landing', file: 'mark-landing-kit.js', cls: 'Build', title: 'The Landing’s pen (the Mark)', what: 'No furniture: a pen that draws and makes solid. Prows and halls drawn with it live in `mark-landing-*.js`.',
    begin: 'const M = new Build(seed, zone);   M.at(x, y, z, yaw);',
    make: (zone) => new Landing(5, zone).at(0, 0, 0).ink(0x5b4934, SURF.wood), finish: lay, pieces: [
      ['wall', 'A block one cannot walk through', (M) => M.wall(0, 0.5, 0, 0.9, 0.5, 0.2)],
      ['beam', 'A squared timber', (M) => M.beam([-0.9, 0.1, 0], [0.9, 1, 0], 0.16)],
      ['loft', 'A carved thing along a line of points: a prow, a horn', (M) => M.loft([[0, 0, 0.2, 0.25], [0.1, 0.8, 0.18, 0.22], [0.4, 1.4, 0.12, 0.16], [0.9, 1.7, 0.05, 0.07]], () => {})],
    ], left: [['at mid world face hard stand climb ring post', 'the pen, and what is solid but not drawn'], ['C S pol', 'its colours and a seeded roll']] },

  /* ================================ the sea ================================ */
  { id: 'ships', file: 'fogship-kit.js', title: 'Ships and wrecks (the sea)', what: 'Old hulls for the fog, and the spars every sea place borrows.',
    begin: 'spar(M, a, b, r0, r1);   // on any Mesher', ...plain, pieces: [
      ['hulk', 'A whole old ship, or a broken part of one, by its numbers (`fogships.js` has eight)', (M, zone) => { const Q = []; Ship.hulk(M, { body: { box: (...a) => zone.box(...a), floor: (...a) => zone.floor(...a), prism: (...a) => zone.prism(...a), circle: (...a) => zone.circle(...a), floors: Q, solids: Q, items: Q } }, { id: 'sheet', L: 20, B: 7, fore: [2.6, 0.62], aft: [3.4, 0.6], decks: [[-1, 0.34, 1.9], [0.34, 1, 3.75]], rail: 0.75, curl: [1.5, 0.5, 4], keel: 1.8, lap: true, n: 8, weed: 0.75, ink: { hull: 0x7d776a, dark: 0x5d574c, wet: 0x343a2c, band: 0x6c665a, deck: 0x8a8272, cap: 0x55503f } }); }, { under: 2, yaw: 0.9 }],
      ['spar', 'A round spar, thinner at one end', (M) => Ship.spar(M.ink(0x6b5a44, SURF.wood), [-1.4, 0.15, 0], [1.4, 0.5, 0], 0.13, 0.07)],
      ['beam', 'A squared timber', (M) => Ship.beam(M.ink(0x6b5a44, SURF.wood), [-0.9, 0.1, 0], [0.9, 1, 0], 0.16, 0.2)],
      ['splinter', 'The broken end of a mast', (M) => Ship.splinter(M.ink(0x8a7656, SURF.wood), [0, 0.05, 0], 0.25, 0.6, rng('sheet:splinter'))],
      ['lantern', 'A ship’s lantern. Its light is the place’s to add', (M) => Ship.lantern(M, 0, 1.6, 0), { hang: 1 }],
    ], left: [['OLD NEW WEED', 'its colours']] },
];
