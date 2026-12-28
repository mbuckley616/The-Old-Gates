/* The Gilded Coast, piece 12: the plain: the farms, the windmills, the poplars, the vines (Session 3724). Its brief, its
   ground and its measures are in docs/regions/gilded-coast-pieces.md, and the contract is the head of coast-parts.js.
     coast-plain-plan.js     where everything is: fields, strips, hedges, trees, tracks. Numbers only
     coast-plain-crops.js    what grows in the fields: a sheet far off, stalks near by
     coast-plain-green.js    hedges, walls, vines and trees
     coast-plain-mills.js    the five windmills
     coast-plain-road.js     the King's road: its kerbs, setts, milestones
     coast-plain-down.js     under the cliff: the terraced orchard, the scrub, the shepherd's hut
     coast-plain-steads.js   the five hamlets, and what stands in the fields
   Every size, colour and place is a first guess, every name a draft */
import * as Land from './land.js';
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { mapMark } from './mapmarks.js';
import { HAMLETS } from './coast-plan.js';
import { sow, growing, tilled } from './coast-plain-crops.js';
import { fence, vineyards, plant, greening } from './coast-plain-green.js';
import { buildMills, KNOLLS, MILLS, TOP, round, turning } from './coast-plain-mills.js';
import { houses, steads, paddling, HOLLOW } from './coast-plain-steads.js';
import { STEPS, terraces, scrub, hut } from './coast-plain-down.js';
import { royal } from './coast-plain-road.js';
import { PASTURES, TERRACE, HUT, TRACKS, VINES, ring, BLOCKS, AT } from './coast-plain-plan.js';

const NAMES = ['Threshers’ Green', 'Duckpond', 'Bucket Green', 'Presshouse', 'Dovecote'];
HAMLETS.forEach(([x, z], i) => mapMark('coast', NAMES[i], x, z + 7, 'town', { side: i === 4 ? 'w' : 'e', small: true, at: 'at ' + NAMES[i], near: 48 }));
mapMark('coast', 'The windmills', 40, -668, 'land', { small: true, at: 'by the windmills', near: 110 });
mapMark('coast', 'The chapel in the corn', AT.chapel.x, AT.chapel.z, 'shrine', { side: 'e', small: true, at: 'at the chapel in the corn', near: 20 });

/* four who have made camp at the far end of the big orchard, well back from the road; wolves along the wood's edge */
const OUTLAWS = [
  { id: 'coast:plain:orchard:0', kind: 'bandit', x: -284, z: -662, yaw: 0.5, shield: true, weapon: 'axe' }, { id: 'coast:plain:orchard:1', kind: 'bandit', x: -279.5, z: -666, yaw: -1.2 },
  { id: 'coast:plain:orchard:2', kind: 'bandit', x: -287.5, z: -668, yaw: 1.9 }, { id: 'coast:plain:orchard:3', kind: 'archer', x: -276, z: -672, yaw: -0.4 },
].map((r) => ({ ...r, band: 'coast-orchard' }));

/* the gap in the rail of the mill over the duck pond: where the jump-in stands, looking out over the plank */
const GAP = [...round(MILLS[0], Math.PI, 6.4), ...round(MILLS[0], Math.PI, 40)];   /* on the plank itself: against the tower the view had no room behind you (Session 3773) */

export const PLAIN = {
  id: 'plain', order: 12, replaces: ['hamlets', 'poplars', 'vines', 'mills'],
  land: [...KNOLLS, HOLLOW, STEPS],
  clear: [...BLOCKS.map((B) => ({ poly: ring(B) })), ...VINES.map((v) => ({ poly: v.poly })), ...MILLS.map((m) => ({ x: m.x, z: m.z, r: 16 })), ...HAMLETS.map(([x, z, n]) => ({ box: [x - n * 6 - 12, x + n * 6 + 12, z - 24, z + 34] })), { x: AT.dove.x, z: AT.dove.z, r: 8 }, ...PASTURES.map((p) => ({ poly: p.poly })), { poly: TERRACE.poly }],
  names: [...HAMLETS.map(([x, z], i) => [x, z + 7, 42, NAMES[i]]), [AT.chapel.x, AT.chapel.z, 18, 'The Chapel in the Corn']],
  foes: OUTLAWS, packs: [{ id: 'coast-plain-woodside', who: ['alpha', 'wolf', 'wolf'], route: [[-300, 476], [-200, 474], [-104, 476]] }],
  life: () => ({
    stock: [{ id: 'coast-mill-sheep', x: -20, z: -712, r: 20, ewe: 9, ram: 1, lamb: 3 }, { id: 'coast-river-cattle', x: -48, z: -262, hx: 20, hz: 9, rot: 0.1, cow: 5, calf: 1, coat: ['russet', 'dun', 'russet', 'dark', 'dun'] }, { id: 'coast-fold-sheep', x: -456, z: -350, hx: 18, hz: 30, rot: 0, ewe: 12, ram: 1, lamb: 4 }, { id: 'coast-upper-cattle', x: -424, z: -694, hx: 22, hz: 26, rot: 0, cow: 5, calf: 2, coat: ['russet', 'dun', 'dark'] }, { id: 'coast-south-sheep', x: -368, z: 310, hx: 24, hz: 36, rot: 0, ewe: 10, lamb: 3 },
      { id: 'coast-thresh-hens', x: -176, z: -506, r: 7, hen: 5, cock: 1, coat: ['buff', 'red', 'white'] }, { id: 'coast-pond-hens', x: -20, z: -574, r: 6, hen: 4, coat: ['speckled', 'white'] }, { id: 'coast-green-hens', x: 100, z: 442, r: 6, hen: 4, cock: 1, coat: ['black', 'buff'] }, { id: 'coast-press-hens', x: -160, z: 296, r: 6, hen: 4, coat: ['red', 'white'] }],
    pigeons: [{ x: AT.dove.x - 7, z: AT.dove.z - 4, n: 6 }, { x: -262, z: -400, n: 5 }, { x: 60, z: 300, n: 5 }], flocks: [{ x: AT.dove.x, z: AT.dove.z, y: 24, r: 30, n: 9, kind: 1 }, { x: -60, z: -380, y: 22, r: 60, n: 8, kind: 1 }],
  }),
  *build(g, zone) { yield* sow(g); yield; yield* fence(g, zone); yield; yield* vineyards(g, zone); yield; const olives = terraces(g, zone); yield; const bushes = scrub(); yield; yield* plant(g, zone, [...olives, ...bushes]); yield; royal(g, zone); yield; hut(g, zone); yield; const D = yield* houses(g, zone); yield; const a = buildMills(g, zone); yield; const b = yield* steads(g, zone); return { chests: [...a.chests, ...b.chests], spots: b.spots, lit: D.lit }; },
  paint(T) {
    tilled(T); T.disc(HUT.x, HUT.z, 4, '#900000', 1.5); for (const t of TRACKS) T.stroke(T.pts(t.pts), t.w, '#780000', 0.7);
    for (const m of MILLS) T.disc(m.x, m.z, 7.5, '#600000', 2); T.disc(AT.well.x, AT.well.z, 6, '#b00000', 1.5); T.disc(AT.thresh.x, AT.thresh.z, 9, '#d00000', 0.8); T.disc(AT.pond.x, AT.pond.z, AT.pond.r + 1, '#780000', 1.2); T.disc(AT.press.x, AT.press.z, 8.5, '#a00000', 1.5); T.disc(AT.dove.x, AT.dove.z, 5, '#600000', 1.5); T.disc(AT.rick.x, AT.rick.z, 6, '#800000', 1); T.disc(AT.chapel.x, AT.chapel.z, 6, '#400000', 2);
    for (const [x, z, w] of [[-190, -506, 34], [-8, -581, 26], [-174, 296, 34], [180, 733, 26]]) T.stroke(T.pts([[x - w, z - 4], [x, z], [x + w, z + 5]]), 4.2, '#780000', 1);
  },
  tick() { growing(); greening(); turning(); paddling(); },
  views: [{ jump: 'coast-plain', name: 'The plain, from the road' }],
  jumps({ facing, leaper }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'coast-plain': { name: 'The Gilded Coast: the farms', what: 'on the road to the city on a late summer afternoon, with poplars down both sides and fields of wheat, barley and flax beyond the walls. The great jump and the glide are yours. A hamlet is behind you on the left', hour: 16.8, zone: 'coast', say: 'Walk into the corn, or on to the city.', at: facing(-206, -462, -80, -424), setup },
      'coast-mill': { name: 'The Gilded Coast: a windmill’s gallery', what: 'on the wooden gallery round a windmill, in the evening, its sails turning on the other side. There is a gap in the rail before you with a plank run out: a place to glide from. A stone stair winds down round the outside', hour: 18.1, zone: 'coast', say: 'Jump from the plank, and hold it to glide.', at: facing(...GAP), pitch: 0.05, setup, open() { const p = G.player, m = MILLS[0]; p.pos.y = Land.heightAt(m.x, m.z) + TOP + 0.02; p.vel.set(0, 0, 0); } },
      'coast-pasture': { name: 'The Gilded Coast: under the cliff', what: 'in a walled pasture below the cliff in the afternoon, by a shepherd’s hut, with sheep about you, an orchard in terraces down the slope toward the river and the city beyond', hour: 16, zone: 'coast', say: 'Look about, then go down through the orchard.', at: facing(-457, -397, -428, -320), setup },
      'coast-chapel': { name: 'The Gilded Coast: the chapel in the corn', what: 'on the trodden path through a field of standing wheat, a little before noon, before the ruined chapel in the middle of it', hour: 11, zone: 'coast', say: 'Look inside.', at: facing(-88, 240, AT.chapel.x, AT.chapel.z), setup },
      'coast-well': { name: 'The Gilded Coast: a hamlet’s green', what: 'on the green of a farming hamlet on the far side of the river, in the morning, by its well', hour: 9, zone: 'coast', say: 'Wind up the bucket.', at: facing(104, 445.5, AT.well.x, AT.well.z), setup },
    };
  },
};
