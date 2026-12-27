/* global THREE */
// Where a mimic may be (Session 3435). Asked where the night's new fights should live, with "the mimic: a rare chest in
// caves and dungeons" put to him, Michael answered (23 Dec 2026, in chat): "Agree with proposed locations."
//
// A mimic is never one of the game's chests: those keep their ids, their loot and their kinds, and none of this file
// touches them. It is an EXTRA chest, in a place where a chest might stand and a careful player would wonder why one
// does: a bay just inside a door that nobody guards, an aisle that already has its chest, the side of a den
// away from where the pack lay. `HAUNTS` are those places, by id. In each world a roll off the world's own number
// (`S.w.seed`, given as a new game begins; game/play.js) and the place's id says which one or two of them hold a mimic.
// The others hold nothing at all: a worn slab on the floor where something once stood, and that is all. So it is rare,
// it differs from one telling to the next, and it is the same every time that world is loaded, for everyone in it
// (the co-op rules: nothing here reads the character, the clock or `Math.random`).
//
// One that is there is a row of the table of who lairs where (actors/foes.js), `unique`: beaten, the world's row
// remembers it by its place (`S.w.dead['mimic:<place>']`) and that place is empty from then on. What it is, how it
// looks at rest, what gives it away and how it fights are actors/mimic.js; what it drops is its own table there.
// One who never opens it, shoots it or swings at it is never attacked: asleep it sees nothing and is found by nothing.
//
// Every place and both numbers of `RARE` are first guesses.
import { G } from './ctx.js';
import { S } from './state.js';
import { rng } from '../core/util.js';
import { Mesher, SURF } from '../world/kit.js';
import { Zones } from '../world/collide.js';
import { denLine } from '../world/layout.js';
import { HOLLOW } from '../world/hollow.js';

/* how many of the places hold one in a world: one, or (with this chance) two */
export const RARE = { two: 0.5 };

/* The places: an id that outlives a reload, the zone, the region whose table it joins, and `at()`: where it stands and
   which way its front looks (a chest's front is the way a body faces: (-sin yaw, -cos yaw)). `why` is for whoever reads
   this, not for the screen.
   Two caves were measured and left out, for want of room for this fight (it leaps five metres): the cave behind the
   Deepwood's falls, whose passage is under three metres wide with the pool behind it, and the barrow's chamber, which
   has 19 m2 of floor a body can stand on, with two of the Uncleared on it. Nor is the crypt a new character wakes in */
export const HAUNTS = [
  /* the nave's first empty bay, in the east aisle behind the second pier: twenty strides from the door, before the first
     of the Uncleared, with nothing between it and anyone who walks in */
  { id: 'nave-bay', zone: 'gate', region: 'vale', why: 'too easy to reach', at: () => ({ x: 11.85, z: -35, yaw: Math.PI / 2 }) },
  /* and deep in it, in the west aisle beyond the two Wraiths: the nave's own chest stands in this same aisle 47 m back */
  { id: 'nave-deep', zone: 'gate', region: 'vale', why: 'an aisle that already had its chest', at: () => ({ x: -11.85, z: -243, yaw: -Math.PI / 2 }) /* in the keeper's ground since the hall was cut (Session 3446) */ },
  /* the wolves' den, at the chamber's widest, against the east wall: the den's chest is at the back, to the west */
  { id: 'den', zone: 'vale', region: 'vale', why: 'wolves keep nothing', at: () => { const L = denLine(), q = L.reduce((a, b) => (b.w > a.w ? b : a)), k = q.w - 1.9; return { x: q.x - q.tz * k, z: q.z + q.tx * k, yaw: Math.atan2(-q.tz, q.tx) }; } },
  /* the boars' hollow, in the chamber's north side as you come round the bend, short of the old boar and his chest */
  { id: 'hollow', zone: 'vale', region: 'vale', why: 'the first thing seen round the bend', at: () => ({ x: HOLLOW.x + 12.6, z: HOLLOW.z - 15.4 - 3.6, yaw: Math.PI }) },
  /* the Vault of the Tide's hall of pillars, in the far corner by a lamp: the hall already has its chest, by the other lamp (Session 3655) */
  { id: 'vault-pillars', zone: 'iron-vault', region: 'ironhaven', own: true /* its slab is its room's to draw */, why: 'a hall that already had its chest', at: () => ({ x: 17.4, z: 110.6, yaw: 0 }) },
];
/* and where one always is, in every world: outside the roll, so that none of these takes another place's turn. Its slab is its
   place's to draw (Session 3727) */
export const FIXED = [
  { id: 'coast-tunnel', zone: 'coast-tunnel', region: 'coast', own: true, why: 'a chest before the last length', at: () => ({ x: 4.5, z: -157, yaw: Math.PI / 2 }) },
];
export const hauntOf = (id) => HAUNTS.find((h) => h.id === id) || FIXED.find((h) => h.id === id) || null;

/* which places hold a mimic in the world of this number: each place's own roll off the number and its id, the lowest
   one or two of them. Adding a place tomorrow moves no other place's roll, though it may take another's turn */
export function mimicsIn(seed = 0) {
  const n = rng('mimics:' + seed).chance(RARE.two) ? 2 : 1;
  return HAUNTS.map((h) => [rng('mimic:' + seed + ':' + h.id)(), h.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
}
/* the first world's number, from 1, in which exactly these places hold one (for a jump-in, which names its world) */
export function seedWith(...ids) {
  const want = [...ids].sort().join();
  for (let s = 1; s < 100000; s++) if (mimicsIn(s).sort().join() === want) return s;
  return 0;
}
export const mimicId = (place) => 'mimic:' + place;
/* how far off the square of its slab one sits: one of the small wrongs it is told by (actors/mimic.js) */
export const SKEW = 0.1;
/* What is solid at a place while a mimic sits there as a chest: a chest's own box. Each place has ONE, put into its
   zone the first time it is wanted and never again, switched off (`dead`) whenever no chest stands there. A solid
   put at every spawn would grow the zone's count of what was ever put in it by one each time, and the vale's count is
   part of what the `saves` suite holds the vale to, "to the bit", across a journey to another region and back */
const solids = {};
export function lairSolid(place) {
  if (solids[place]) return solids[place];
  const h = hauntOf(place), p = h.at(), Z = Zones[h.zone], y = Z.groundAt(p.x, p.z, 1e9), it = Z.box(p.x, p.z, 0.55, 0.36, p.yaw + SKEW, y - 1, y + 0.6);
  it.dead = true; return (solids[place] = it);
}

/* the rows of the table for a region: a mimic at each of its places that holds one in this world. One beaten is left
   out by the table's own rule (`S.w.dead`), as anyone `unique` is */
export function mimicRows(region) {
  dress(region);
  const has = mimicsIn(S.w.seed);
  return [...HAUNTS.filter((h) => has.includes(h.id)), ...FIXED].filter((h) => h.region === region).map((h) => { const p = h.at(); return { id: mimicId(h.id), kind: 'mimic', zone: h.zone, x: p.x, z: p.z, yaw: p.yaw + SKEW, wild: h.id, unique: true }; });
}

/* what every place has, mimic or none: a worn slab let into the floor, a little paler than what is round it, with the
   marks of four feet. One draw for a zone's places, made the first time its table is (the land under the vale's is the
   vale's, so not before the vale is loaded), and hung on what that zone already shows and hides */
const dressed = {};
function dress(region) {
  if (dressed[region] || typeof THREE === 'undefined') return; dressed[region] = true;
  const by = {};
  for (const h of HAUNTS) if (h.region === region && !h.own) (by[h.zone] = by[h.zone] || []).push(h);
  for (const zone in by) {
    const group = zone === 'gate' ? G.hall && G.hall.group : G.builtOf && G.builtOf[zone] && G.builtOf[zone].group; if (!group) { dressed[region] = false; continue; }
    const M = new Mesher(3435), Z = Zones[zone];
    for (const h of by[zone]) {
      const p = h.at(), y = Z.groundAt(p.x, p.z, 1e9), R = rng('haunt:' + h.id);
      M.at(p.x, y, p.z, p.yaw);
      /* (thick downward, so that on a cave's sloping floor no side of it hangs in the air) */
      M.ink(zone === 'gate' ? 0x4a4852 : 0x3e3b36, SURF.slab, 0.1).box(0, -0.16, 0, 0.74, 0.2, 0.5, 0, 0.8);
      M.ink(zone === 'gate' ? 0x2c2a30 : 0x24221f, SURF.plain, 0.04);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * 0.44, 0.044, sz * 0.24, 0.05, 0.003, 0.05, R.range(-0.2, 0.2), 0.7);
      lairSolid(h.id);   /* every place's, now, whichever of them hold one in this world: the count is the same in every world */
    }
    const mesh = M.mesh('haunts:' + zone); mesh.castShadow = false; group.add(mesh);
  }
}
