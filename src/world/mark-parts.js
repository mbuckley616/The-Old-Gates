/* global THREE */
/* The Mark's pieces, listed once (Session 4008). THE CONTRACT is this comment and the head of world/coast-parts.js: a row of the Mark holds what a row of the Coast does, field for
   field (`replaces`, `build`, `land`, `water`, `clear`, `holes`, `paint`, `foes`, `packs`, `life`, `rooms`, `shrines`, `beds`, `names`, `scores` with `music`, `mix`, `tick`, `lifts`,
   `views`, `jumps`), and nothing else. What a piece must measure before it is done, on one page: docs/regions/the-mark-pieces.md. Read that first.

   A PIECE is one file, `world/mark-<piece>.js`, already there with an empty row in it, and as many new files of its own as it wants, `mark-<piece>-*.js`. It edits those and NOTHING
   ELSE: not this file, mark.js, mark-plan.js, mark-grey.js, game/jumps.js, src/perf.js or another piece.
   What is not as on the Coast:
     IDS      a saved id begins `mark:<piece>:`, a room's and a jump-in's `mark-`
     PLACES   are said by the line: `on(s, w)` and `off(x, z)` (mark-plan.js), s metres in from the strait's mouth, w metres to its left; so the city, on the right, is at w under 0. Inward is west and the city is on the north shore. A
              row's `box`es are in x and z, as the Coast's are. A thing turned by `YAW` has its own x along the strait and its own z to the north
     HEIGHTS  in the city ask `cityY`, elsewhere `Land.heightAt`, inside `build`, `tick` or a jump-in's `setup` and never as the module loads
     FOOTING  a mesh named `mark:<piece>:paving` lies on the land and is stood on as it is drawn; one named `mark:<piece>:stair` holds stairs, their slopes carried to the middle of
              the treads. The front three metres of every terrace are over nothing (the land cannot fall sheer): they are a floor of yours (`zone.floor`)
     SNOW     lies by itself on the land (`frost`, render/terrain.js). On what you build it is yours to draw
     COLD     the whole country wears you down (`cold`, mark.js; game/coldland.js, Session 3988), and its sea kills. A fire warms whoever stands by it when it is a row of the `fires`
              your `build` returns, `{ x, y, z, r }`, r 0.3 or more; a roof over you is a row of `shelter` (world/shelter.js). No walk of yours goes three minutes without one or the other
     LINKS    the region is on no list of the game's until it is brought (`bring`, world/regions.js), so a row's `shrines`, `beds`, `rooms`, `lifts` and `scores` are given to the game
              only then, and an ordinary game never hears of them. Nothing outside these files may import one but mark-all.js

   WHOSE GROUND, by the line (s; w) or in x and z, metres. Build, paint and clear inside your own; look across the line, never reach.
      1 kit       none: it moves over all
      3 street    s 274 to 340, w -152 to -340
      4 east      s 100 to 306, w -84 to -322
      4 west      s 306 to 560, w -84 to -322
      5 keep      s 255 to 365, w -322 to -430
      6 harbour   s 256 to 364, w -78 to -156
      7 port      x 390 to 650, z 580 to 830
      8 loch      s 1250 to 1620, w -190 to 190
      9 gatehall  none: a zone of its own
     11 heights   s 760 to 1000, w -420 to 330; x -700 to -430, z 230 to 430
     12 shore     x 850 to 1016, z -430 to -230; x -160 to 390, z 700 to 1016
     13 mine      x -140 to 60, z 440 to 610
     14 wild      what is left: the moor, the wood, the pass
     16 rooms     none: a zone each
     17 folk      none: they move over all
     18 lamps     none: last, and alone
     15 stones    none: mark-stones.js, five places that stand on others' ground (Session 4046)
     19 landing   s 100 to 560, w 78 to 200
   The numbers are those of docs/regions/the-mark.md, section 8: its 2 and 10 are the giant (Session 3981’s), and its 15 is stone’s places, which stand on others’ ground.
   The roads of `ROADS` belong to whoever's ground they cross and are kept clear by all; `STAIRS`, `BRIDGES` and `QUAY` (mark-plan.js) say where each must meet the next. */
import { G } from '../game/ctx.js';
import { LIFTS } from '../game/lifts.js';
import { START } from '../game/sail.js';
import { SPOTS } from '../perf.js';
import './laid.js';
import { MARK, part, settle, setFinish } from './mark.js';
import * as P from './mark-plan.js';
import { BYLINK } from './regions.js';
import { Zones } from './collide.js';
import { footingSteps } from './ironhaven-footing.js';
import { treadSteps } from './ironhaven-treads.js';
import { topSteps } from './mark-tops.js';
import { giveShrine, raiseShrines } from './wayshrines.js';
import { giveBed } from './beds.js';
import { openRooms, doors } from './roomkit.js';
import { Wood } from '../core/wood.js';
import { setFlag } from '../game/state.js';
import { SHIP } from './ship.js';
import { GREY, raiseGrey } from './mark-grey.js';
import { KIT } from './mark-kit.js';
import { STREET } from './mark-street.js';
import { WEST } from './mark-west.js';
import { EAST } from './mark-east.js';
import { KEEP } from './mark-keep.js';
import { HARBOUR } from './mark-harbour.js';
import { LANDING } from './mark-landing.js';
import { PORT } from './mark-port.js';
import { LOCH } from './mark-loch.js';
import { HEIGHTS } from './mark-heights.js';
import { SHORE } from './mark-shore.js';
import { MINE } from './mark-mine.js';
import { STONES } from './mark-stones.js';
import { WILD } from './mark-wild.js';
import { GATEHALL } from './mark-gatehall.js';
import { ROOMS } from './mark-rooms.js';
import { FOLK } from './mark-folk.js';
import { LAMPS } from './mark-lamps.js';
import { GOING } from './mark-ships.js';   /* the ships that go about, of piece 17 too (Session 4049) */
import { SOUNDS } from './mark-sounds.js';   /* the sounds and the music, piece 17's second half (Session 4045) */

export const MARK_PARTS = [KIT, STREET, EAST, WEST, KEEP, HARBOUR, PORT, LOCH, GATEHALL, HEIGHTS, SHORE, MINE, STONES, WILD, ROOMS, FOLK, LAMPS, LANDING, SOUNDS, GOING];
MARK_PARTS.forEach(part);
const all = (k) => MARK_PARTS.flatMap((p) => p[k] || []), have = (k) => MARK_PARTS.filter((p) => p[k]);

/* ---------------- the rows looked over ---------------- */
const wrong = (s) => { console.error('mark: ' + s); (G.errs || (G.errs = [])).push('mark: ' + s); };
{ const seen = {}; for (const p of MARK_PARTS) {
  for (const id of p.replaces || []) { if (!GREY[id]) wrong(`${p.id} replaces ${id}, which is no stand-in`); else if (GREY[id].of !== p.id) wrong(`${p.id} replaces ${id}, which is ${GREY[id].of}'s`); }
  for (const r of [...(p.rooms || []), ...(p.shrines || []), ...(p.beds || [])]) { if (seen[r.id]) wrong(`${p.id} and ${seen[r.id]} both name ${r.id}`); seen[r.id] = p.id; if (!/^mark[:-]/.test(r.id)) wrong(`${p.id}: ${r.id} does not begin with mark`); } } }

/* ---------------- what each hands over ---------------- given to the game when a link has brought the region, and not before */
const rooms = all('rooms'), shrines = all('shrines').map((w) => ({ ...w, region: 'mark' }));
settle();
MARK.opened = () => { openRooms(rooms, 'mark', MARK.name); for (const p of have('scores')) Wood.add(p.scores); LIFTS.push(...all('lifts')); shrines.forEach(giveShrine); all('beds').forEach(giveBed); };
BYLINK.mark = MARK;
SPOTS.push({ jump: 'mark-top', name: 'The Mark: the city from its keep' }, { jump: 'mark-sail', name: 'The Mark: sailing in' }, ...all('views'));

/* what is done once every piece is up, as the region is first made (mark.js, `build`) */
const PAVED = /^mark:[\w:-]*:paving$/, STAIR = /^mark:[\w:-]*:stair$/;
setFinish(function* (g, zone, made) {
  const grey = new THREE.Group(); grey.name = 'mark:grey'; g.add(grey); yield* raiseGrey(grey, zone, all('replaces')); yield;
  const fires = grey.children.flatMap((o) => o.userData.fires || []);
  for (const id in made) if (made[id].floors.length) { yield* treadSteps(made[id].group, zone, { low: false, floors: made[id].floors, only: STAIR }); yield; }
  yield* footingSteps(g, zone, PAVED); yield;
  yield* topSteps(g, zone); yield;   /* and what is left: rims, copings, ledges and roofs (Session 4076) */
  const out = { spots: [], fires }; if (shrines.length) out.spots.push(...raiseShrines(g, zone, shrines, 'mark', 60).spots);
  for (const r of rooms) if (r.outside) { yield; r.outside(g, zone); }
  out.spots.push(...rooms.flatMap(doors)); return out;
});

/* ---------------- every frame ---------------- in the Mark, or in one of its rooms (main.js asks after the Coast's) */
const ticks = have('tick'), mixes = have('mix');
export const Mark = {
  here: () => G.region === 'mark' && (G.zone === 'mark' || (Zones[G.zone] && Zones[G.zone].region === 'mark')),
  update(dt) { if (!Mark.here()) return; const p = G.player, h = G.sky ? G.sky.hour : 12; for (const q of ticks) q.tick(dt, p, h); },
  mix(m) { if (G.zone === 'mark') for (const p of mixes) m = p.mix(m) || m; return m; },
};
G.Mark = Mark;

/* ---------------- the land's own jump-ins ---------------- their places written out in numbers by the line, which is numbers alone */
const spot = (s, w, s2, w2) => { const [x, z] = P.on(s, w), [a, b] = P.on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };
/* your ship at the strait's mouth, under half sail, for `mark-sail` (game/sail.js, `START`: `zone` says that she may lie in this region) */
{ const [x, z, yaw] = spot(-34, 26, 310, -20); START.mark = { zone: 'mark', on: [x, z], yaw, set: 1, v: 6 }; }
const aboard = (lx, lz) => { const { on: [X, Z], yaw } = START.mark, c = Math.cos(yaw), s = Math.sin(yaw); return [X + lx * c + lz * s, Z - lx * s + lz * c, yaw]; };
const own = (kit) => { const get = () => { kit.glider(200); }, X = P.CITY.street; return {
  'mark-sail': { name: 'The Mark: sailing in', what: 'at the wheel of your ship in the mouth of a strait between black cliffs, on a cold morning, under half sail. A city climbs the right-hand side. Straight ahead, far off, is a great door in a mountain. Three arches stand at the city’s foot: sail in under one. All of it is plain grey blocks yet', hour: 9.4, zone: 'mark', say: 'Sail in. The harbour is under the arches on the right.', at: aboard(0, SHIP.helm[2] + 0.74 - 9),   /* where she has carried you a second and a half in; `take` sets you at the wheel */ y: SHIP.quarter + 0.02, setup() { kit.seasoned(); S_kit(kit.S); setFlag('ship', 'mark'); }, open() { G.sail.sync(); G.sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.12; } },
  mark: { name: 'The Mark: the foot of the great stair', what: 'on foot in the city of the Mark, at the bottom of its one great street, a stair that goes straight up the cliff beside a falling river, with a fire on every terrace. The harbour is under your feet. Walk up it. All of it is plain grey blocks yet', hour: 9.8, zone: 'mark', say: 'Go up the stair, to the keep at the top.', at: spot(X, -130, X, -200), y: P.level(2) + 0.14, pitch: -0.18, setup: get },
  'mark-harbour': { name: 'The Mark: the harbour under the city', what: 'on the quay of the same city, under its great arches. A stair behind you goes up through the roof into the street', hour: 9.6, zone: 'mark', say: 'The stair is along the back wall.', at: spot(340, -141.5, 310, -90), y: P.QUAY.y + 0.02, setup: get },
  'mark-top': { name: 'The Mark: the city from its keep', what: 'at the top of the great stair, before the captains’ hall, looking down over the whole city and the water. The glide is yours', hour: 9.8, zone: 'mark', say: 'The whole city is below you. Glide anywhere but into the water: it kills.', at: spot(X - 2, P.KEEP.door - 1, X + 30, -40), y: P.KEEP.y + 0.02, pitch: 0.3, setup: get },
  'mark-gate': { name: 'The Mark: the gate of stone', what: 'at the head of a long lake behind the city, on the first landing of a stair as wide as a street, before a door 150 metres tall in the side of a mountain. It does not open yet', hour: 9.8, zone: 'mark', say: 'Go up to the door.', at: spot(P.PLAN.stair.s0 + 14.5, 0, P.GATE.s, 0), y: 10.3, pitch: -0.2, setup: get },
  'mark-port': { name: 'The Mark: Port Blackhand', what: 'on a jetty off a black beach in the south of the same country, in the pirates’ town: old ships turned upside down and lived in', hour: 14, zone: 'mark', say: 'The road up from the beach leads to the strait.', at: PORT_AT, y: 2.27, setup: get },
}; };
const PORT_AT = [540, 800, Math.atan2(35, 110)], S_kit = (S) => { S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; };
export const markJumps = (kit) => {
  const out = own(kit); for (const p of have('jumps')) { const J = p.jumps(kit); for (const id in J) { if (!/^mark-/.test(id) || out[id]) wrong(`${p.id}'s jump-in ${id} is taken, or does not begin mark-`); out[id] = J[id]; } }
  return out;
};
