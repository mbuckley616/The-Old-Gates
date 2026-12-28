/* global THREE */
/* The Gilded Coast's pieces, listed once (Session 3697). THE CONTRACT is this comment; the same on one page, with what
   each piece must measure before it is done, is docs/regions/gilded-coast-pieces.md. Read that first.

   A PIECE is one file, `world/coast-<piece>.js`, already there with an empty row in it, and as many new files of its own as
   it wants, `coast-<piece>-*.js`. It edits those and NOTHING ELSE: not this file, coast.js, coast-plan.js, coast-grey.js,
   game/jumps.js, src/perf.js or another piece. Whatever it would have added to a shared list is a field of its row:

     id, order        given: leave them. Pieces are built in this order
     replaces         ['palace', …]: the grey stand-ins (`GREY`, coast-grey.js) it has built for real; they are not raised
     build(g, zone)   draws into the group `g` and makes it solid in `zone`; returns what the game must know of it, each
                      optional: `chests`, `spots`, `herbs`, `fires`, `lamps`, `smokes` (as any region's build does), and `lit`:
                      [[x, y, z, r, g, b, reach], …], lamps and windows for piece 26 to turn into light that falls on things
     land             [{ box: [x0, x1, z0, z1], y: (x, z, h) => h }]: ground it needs otherwise. `h` is what is there; hand it
                      back unchanged at the box's edge. Asked half a million times: no loops in it. At load only
     water(x, z, y)   the level of water of its own, or -1e9 where it has none: that at once outside its own box, being asked for
                      every body in every step. The highest answer is the water there. It draws it itself (coast-quarry-works.js)
     clear            [{ box } | { x, z, r } | { poly }]: where no tree or rock may stand
     holes            rows of a region's `holes` (world/sinkhole.js): land not drawn, for a shaft or a cellar
     paint(T)         its ground's paint: `T.bare([{ box } | { pts, wide } | { poly }])` paving, `T.grass(poly)` grass where the
                      land had paved it, `T.crops(poly)`, `T.earth(poly)`, and `T.stroke`, `T.disc`, `T.cut` as a region has them.
                      The city's streets are painted already, from `STREETS`
     foes, packs      rows of enemies and of roaming packs (world/ironhaven-heath.js has both); `early`, as a region's
     life()           { flocks, deer, herons, pigeons, stock, warrens, … }: lists only. Every piece's are laid end to end
     rooms            rooms behind doors, each a row as the head of world/ironhaven-rooms.js says it, its id `coast-…`
     shrines          [{ id, name, x, z, to: [dx, dz], stone, cap, lichen, gift }]: wayshrines (world/wayshrines.js, `WAYSHRINES`);
                      each is raised, and is a rest and a place to travel to
     beds             rows of `BEDS` (world/beds.js), `region: 'coast'`
     names            [[x, z, r, 'name'], …]: what the screen says one has come to. A draft unless the canon has it
     scores           { key: score }: pieces of music in the form of core/town-scores.js; `music(x, z, hour)` returns a key where
                      this piece has music, or null. The first piece that answers is heard
     mix(m)           what the open air sounds like where you stand: hand back `m`, changed
     tick(dt, p, hour)   every frame while the Coast, or one of its rooms, is where you are. Return early when far off
     lifts            columns of rising air, as `LIFTS` (game/lifts.js), `region: 'coast'`
     views            [{ jump, name }]: its busiest views, counted against the budget (src/perf.js, `SPOTS`)
     jumps(kit)       its jump-ins, each id beginning `coast-`; `kit` as in world/ironhaven-kingsway.js

   What needs no field, being a call from the piece's own module: `mapMark('coast', …)` (world/mapmarks.js), `shelter` (roofs
   the rain stops at), `under` (caves), `gloomVolume` (dark under rock), `Hot.lay`, `addRound` (a guard's walk), `KIT.def`
   (sounds), `nearFar` (world/ironhaven-outside-kit.js: fine near, plain far), `person` (people), `Horses.add`.
   Houses are laid by `lay` (coast-kit.js) along `STREETS`, and by nothing else.

   FOOTING. A mesh named `coast:<piece>:paving` lies on the land and is stood on as it is drawn, up to 46 cm over it: lay no floor
   there. One named `coast:<piece>:stair` holds stairs, whose slopes (`zone.floor` with a function) are carried to the middle
   of their treads by themselves. Any other floor is yours: `zone.floor(x, z, hx, hz, yaw, y)`.
   HEIGHTS. In the city ask `cityY` (coast-plan.js); elsewhere `Land.heightAt`, and only inside `build`, `tick` or a jump-in's
   `setup`, never as the module loads: a jump-in's `at` is written out in numbers.
   IDS. Every id a save may keep (a chest, a spot, a foe, a room, a shrine) begins `coast:<piece>:`, or `coast-` for a room,
   and is never renamed. This file looks the rows over as they arrive and says what clashes (`G.errs`, which every suite reads).
   LATE. These files come after the start (world/far.js): nothing outside them may import one of them but coast-all.js.

   WHOSE GROUND, x0 to x1; z0 to z1, metres. Build, paint and clear inside your own; look across the line, never reach.
      1 kit         none                                    14 quarry      -620 to -330;   20 to  490
      2 palace       400 to  460; -355 to   30             15 oakwood     -440 to   60;  490 to 1016
      3 avenue       100 to  480; -470 to -320             16 headland     560 to  930; -1016 to -690
      4 gardens      480 to  670; -462 to -262             17 wreck        440 to  830;  300 to  595
      5 hill         112 to  668; -676 to -470             18 rooms-palace   19 rooms-church
      6 oldtown      226 to  480;  -30 to  290             20 rooms-city     21 rooms-port       a zone each
      7 basins       480 to  700;  -30 to  290             22 folk    23 guards    24 sounds     none: they move over all
      8 river        112 to  480; the banks: -320 to -262, -30 to 0, and the water between
      9 portclare    270 to  620;  595 to  845             25 skyline      all, last and alone
     10 ships        hulls: at 456, 716, and on the river  26 lamps        all: the city by night (render/lamplight.js)
     11 scarp       -720 to -330; -640 to   20
     12 plain       -330 to  230; -750 to  760, but for 13 and 15
     13 isle        -170 to   10; -200 to   20
   Where two boxes meet or overlap, the palace has its own whole; the road of `ROADS` and the street of `STREETS` belong to
   whoever's ground they cross, and are kept clear by both. */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { LIFTS } from '../game/lifts.js';
import { Wood } from '../core/wood.js';
import { SPOTS } from '../perf.js';
import './laid.js';   /* no grass where paving lies (Session 3887) */
import { COAST, part, settle, setFinish } from './coast.js';
import { PLAN } from './coast-plan.js';
import { Zones, isOpen } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { footingSteps } from './ironhaven-footing.js';
import { treadSteps } from './ironhaven-treads.js';
import { giveShrine, raiseShrines } from './wayshrines.js';
import { giveBed } from './beds.js';
import { openRooms, doors } from './roomkit.js';
import { GREY, raiseGrey } from './coast-grey.js';
import { KIT } from './coast-kit.js';
import { PALACE } from './coast-palace.js';
import { AVENUE } from './coast-avenue.js';
import { GARDENS } from './coast-gardens.js';
import { HILL } from './coast-hill.js';
import { FOUNTAIN } from './coast-fountain.js';   /* the square at the hill's foot, where water's jump is earned (Session 3810) */
import { OLDTOWN } from './coast-oldtown.js';
import { BASINS } from './coast-basins.js';
import { RIVER } from './coast-river.js';
import { PORTCLARE } from './coast-portclare.js';
import { SHIPS } from './coast-ships.js';
import { SCARP } from './coast-scarp.js';
import { PLAIN } from './coast-plain.js';
import { ISLE } from './coast-isle.js';
import { QUARRY } from './coast-quarry.js';
import { OAKWOOD } from './coast-oakwood.js';
import { HEADLAND } from './coast-headland.js';
import { WRECK } from './coast-wreck.js';
import { ROOMS_PALACE } from './coast-rooms-palace.js';
import { ROOMS_CHURCH } from './coast-rooms-church.js';
import { ROOMS_CITY } from './coast-rooms-city.js';
import { ROOMS_PORT } from './coast-rooms-port.js';
import { FOLK } from './coast-folk.js';
import { GUARDS } from './coast-guards.js';
import { SOUNDS } from './coast-sounds.js';
import { SKYLINE } from './coast-skyline.js';
import { LAMPS, lightUp } from './coast-lamps.js';
import { DANGER } from './coast-danger.js';   /* the camps, the packs and the finds (Session 3755) */

export const COAST_PARTS = [KIT, PALACE, AVENUE, GARDENS, HILL, FOUNTAIN, OLDTOWN, BASINS, RIVER, PORTCLARE, SHIPS, SCARP, PLAIN, ISLE,
  QUARRY, OAKWOOD, HEADLAND, WRECK, ROOMS_PALACE, ROOMS_CHURCH, ROOMS_CITY, ROOMS_PORT, FOLK, GUARDS, SOUNDS, SKYLINE, LAMPS, DANGER];
COAST_PARTS.forEach(part);
const all = (k) => COAST_PARTS.flatMap((p) => p[k] || []), have = (k) => COAST_PARTS.filter((p) => p[k]);

/* ---------------- the rows looked over ---------------- */
{
  const wrong = (s) => { console.error('coast: ' + s); (G.errs || (G.errs = [])).push('coast: ' + s); }, seen = {};
  for (const p of COAST_PARTS) {
    for (const id of p.replaces || []) { if (!GREY[id]) wrong(`${p.id} replaces ${id}, which is no stand-in`); else if (GREY[id].of !== p.id && p.id !== 'skyline') wrong(`${p.id} replaces ${id}, which is ${GREY[id].of}'s`); }
    for (const r of [...(p.rooms || []), ...(p.shrines || []), ...(p.beds || [])]) { if (seen[r.id]) wrong(`${p.id} and ${seen[r.id]} both name ${r.id}`); seen[r.id] = p.id; if (!/^coast[:-]/.test(r.id)) wrong(`${p.id}: ${r.id} does not begin with coast`); }
  }
}

/* ---------------- what each hands over, laid where the game looks for it ---------------- */
const rooms = all('rooms'), shrines = all('shrines').map((w) => ({ ...w, region: 'coast' }));
settle();
openRooms(rooms, 'coast', COAST.name);
for (const p of have('scores')) Wood.add(p.scores);
LIFTS.push(...all('lifts'));
G.on('far', () => { shrines.forEach(giveShrine); all('beds').forEach(giveBed); SPOTS.push(...VIEWS, ...all('views')); });

/* what is done once every piece is up, as the region is first made (coast.js, `build`) */
const PAVED = /^coast:[\w:-]*:paving$/, STAIR = /^coast:[\w:-]*:stair$/;
setFinish(function* (g, zone, made) {
  const grey = new THREE.Group(), t0 = performance.now(); grey.name = 'coast:grey'; g.add(grey);
  const took = raiseGrey(grey, zone, all('replaces')), t1 = performance.now(); yield grey;
  for (const id in made) if (made[id].floors.length) { yield* treadSteps(made[id].group, zone, { low: false, floors: made[id].floors, only: STAIR }); yield 'stairs'; }
  yield* footingSteps(g, zone, PAVED); yield 'footing';
  const out = { spots: [], took, ms: { grey: Math.round(t1 - t0), footing: Math.round(performance.now() - t1) } };
  yield; if (shrines.length) out.spots.push(...raiseShrines(g, zone, shrines, 'coast', 60).spots);
  for (const r of rooms) if (r.outside) { yield; r.outside(g, zone); }
  out.spots.push(...rooms.flatMap(doors)); yield* lightUp({ made });
  return out;
});

/* ---------------- every frame ---------------- */
export const Coast = {
  /* in the Coast, or in one of its rooms */
  here: () => G.region === 'coast' && (G.zone === 'coast' || (Zones[G.zone] && Zones[G.zone].region === 'coast')),
  update(dt) { if (!Coast.here()) return; const p = G.player, h = G.sky ? G.sky.hour : 12; for (const q of ticks) q.tick(dt, p, h); perch(p); },
  mix(m) { if (G.zone !== 'coast' || !isOpen(G.zone)) return m; for (const p of mixes) m = p.mix(m) || m; return m; },
};
const ticks = have('tick'), mixes = have('mix'); G.Coast = Coast;

/* ---------------- the land's own jump-ins, and the views the budget counts ---------------- */
const VIEWS = [{ jump: 'coast', name: 'The Gilded Coast from the down' }, { jump: 'coast-over', name: 'Over the capital' }, { jump: 'coast-palace', name: 'Before the palace' }];
/* a plank deck in the air for `coast-over`, for looking at the pieces from: up while you are by it, gone when you leave it */
const AIR = { x: 118, y: 150, z: -286, r: 1.65 }; let deck = null;
function stage() { if (deck) return; const M = new Mesher(3697); M.at(AIR.x, AIR.y, AIR.z, 0).ink(0x7a5a38, SURF.wood, 0.1); for (let i = -1; i <= 1; i++) M.box(i * 1.1, -0.1, 0, 0.53, 0.1, AIR.r); const mesh = M.mesh('coast:perch'); G.scene.add(mesh); deck = { mesh, floor: Zones.coast.floor(AIR.x, AIR.z, AIR.r, AIR.r, 0, AIR.y) }; }
function perch(p) { if (deck && Math.hypot(p.pos.x - AIR.x, p.pos.z - AIR.z) > 40) { G.scene.remove(deck.mesh); deck.mesh.geometry.dispose(); const F = Zones.coast.floors, i = F.indexOf(deck.floor); if (i >= 0) F.splice(i, 1); deck = null; } }
const own = (kit) => ({
  coast: { name: 'The Gilded Coast: the cliff’s edge', what: 'on foot on the high grassland at the end of the road from Ironhaven, late in the afternoon, half a minute’s run from the edge of a great cliff. Below it is a new country: a river, farmland, the sea, and a capital city whose palace is also its bridge', hour: 15.9, zone: 'coast', say: 'Run straight ahead to the cliff’s edge.', at: kit.facing(-805, -345, -650, -345), setup() { kit.glider(200); } },
  'coast-sea': { name: 'The Gilded Coast: from the sea', what: 'in the water off the river’s mouth in the morning, looking at the city: the palace over the river, the gardens coming down to the sea on the right, the canals on the left', hour: 8, zone: 'coast', say: 'The city from the water.', at: kit.facing(866, -96, 430, -165), setup() { kit.glider(200); } },
  'coast-palace': { name: 'The Gilded Coast: before the palace', what: 'on the capital’s great square at the end of the main street, before the palace. The road goes in under it and over the river to the other half of the city: walk it', hour: 16.4, zone: 'coast', say: 'The road goes through the palace and over the river.', at: kit.facing(408, -447, 431, -345), pitch: -0.04, setup() { kit.glider(200); } },
  'coast-over': { name: 'The Gilded Coast: over the city', what: 'on a plank deck in the air over the river, with the whole city before you. For looking at what has been built, and gliding down to it', hour: 15.5, zone: 'coast', say: 'Step off and glide to any part of it.', at: kit.facing(AIR.x + 1.2, AIR.z + 0.4, 430, -180), y: AIR.y, pitch: 0.34, setup() { kit.glider(400); }, open: stage },
});
export const coastJumps = (kit) => {
  const out = own(kit); for (const p of have('jumps')) { const J = p.jumps(kit); for (const id in J) { if (!/^coast-/.test(id) || out[id]) G.errs.push(`coast: ${p.id}'s jump-in ${id} is taken, or does not begin coast-`); out[id] = J[id]; } }
  return out;
};
