// Where things stand in the vale: Ashenmoor's plots, who waits where, what lairs where. North is -z; a thing with
// yaw 0 faces north, and a building's door is on the side it faces.
const E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, N = 0;

export const HOUSES = [
  { id: 'forge', kind: 'forge', x: -15, z: 126, yaw: W, w: 9.5, d: 7, room: true },
  { id: 'inn', kind: 'inn', x: -61, z: 177, yaw: E, w: 13, d: 8.5, room: true },
  { id: 'edna', kind: 'cottage', x: -80, z: 141, yaw: S, w: 8, d: 6.4, garden: true, room: true },
  { id: 'mira', kind: 'shop', x: -29, z: 187, yaw: W, w: 8.4, d: 6.6 },
  { id: 'c1', kind: 'cottage', x: -41, z: 105, yaw: E, w: 7.6, d: 6 },
  { id: 'c2', kind: 'cottage', x: -106, z: 141, yaw: S, w: 8.6, d: 6.2 },
  { id: 'c3', kind: 'cottage', x: -63, z: 215, yaw: E, w: 7.4, d: 6 },
  { id: 'c4', kind: 'cottage', x: -27, z: 223, yaw: W, w: 8, d: 6.2 },
  { id: 'c5', kind: 'cottage', x: 1, z: 165, yaw: S, w: 7.2, d: 5.8 },
  { id: 'c6', kind: 'cottage', x: -141, z: 173, yaw: N, w: 8, d: 6 },
  { id: 'farm', kind: 'cottage', x: 101, z: 243, yaw: W, w: 9.5, d: 6.6 },
  { id: 'barn', kind: 'barn', x: 124, z: 262, yaw: W, w: 11, d: 8 },
];
/* The house whose room holds a point, or null. A house with a room is hollow, so anywhere within its walls is its
   doorway or its room (Session 3237: what you hear in one) */
const within = (h, x, z) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.yaw), s = Math.sin(h.yaw); return Math.abs(dx * c - dz * s) < h.w / 2 && Math.abs(dx * s + dz * c) < h.d / 2; };
export function roomAt(x, z) {
  for (const h of HOUSES) if (h.room && within(h, x, z)) return h;
  return within(ORATORY, x, z) ? ORATORY : null;
}
export const SITES = {
  well: { x: -33, z: 166 }, board: { x: -47.5, z: 139 }, stall: { x: -55, z: 144, yaw: S }, oratory: { x: -104, z: 184, yaw: N }, tower: { x: -117, z: 176 },
  wagon: { x: 41, z: 203, yaw: 2.2 }, post: { x: -9, z: 99 }, anvil: { x: -23.4, z: 127.6 },
  crypt: { x: 4, z: 566 }, shrine: { x: 14, z: 548 },
  camp: { x: 60, z: -392 }, gate: { x: 60, z: -437 }, door: { x: 60, z: -440 },
  den: { x: 252, z: -244 }, glade: { x: 175, z: -170 }, ruin: { x: 540, z: -130 }, bridge: { x: 112, z: 30 },
};
/* the oratory is a room too (Session 3241), though it is no house: its walls, as `buildVale` draws them round SITES.oratory */
export const ORATORY = { id: 'oratory', kind: 'oratory', x: SITES.oratory.x, z: SITES.oratory.z, yaw: SITES.oratory.yaw, w: 7.2, d: 12.4, room: true };
export const FOLK = {
  bram: { x: -22.2, z: 127.6, yaw: 1.2, name: 'Bram', title: 'Smith of Ashenmoor', gesture: 'hammer' },
  edna: { x: -80, z: 146.4, yaw: S, name: 'Edna', title: 'Healer' },
  mira: { x: -35, z: 186.4, yaw: W, name: 'Mira', title: 'Apothecary' },
  barnaby: { x: -55, z: 143, yaw: S, name: 'Barnaby', title: 'Goods and Sundries' },
  oswin: { x: -104, z: 175.6, yaw: N, name: 'Brother Oswin', title: 'Keeper of the Oratory', gesture: 'pray' },
  sera: { x: -11, z: 100.5, yaw: 0.5, name: 'Sera', title: 'Village Guard', gesture: 'arms' },
  nessa: { x: -53.6, z: 177.4, yaw: E, name: 'Nessa', title: 'Keeper of the Hammer and Sheaf' },
  corwin: { x: 38.4, z: 206.2, yaw: 2.4, name: 'Corwin', title: 'Travelling Merchant' },
  tom: { x: 96.6, z: 246.6, yaw: W, name: 'Tom', title: 'Farmer' },
  finn: { x: -35, z: 169, yaw: 0.4, name: 'Finn', title: 'Village Boy', wander: 7 },
  captain: { x: 55.6, z: -388, yaw: S, name: 'Captain Ronan', title: 'Crown Warden of the North Door' },
  guard1: { x: 52, z: -418, yaw: S, name: 'Crown Guard', title: '', gesture: 'arms', plain: true },
  guard2: { x: 68, z: -418, yaw: S, name: 'Crown Guard', title: '', gesture: 'arms', plain: true },
  guard3: { x: 66.5, z: -389.5, yaw: -1.9, name: 'Crown Guard', title: '', gesture: 'warm', plain: true },
};
// where a quest's mark points: someone, or somewhere
export const MARKS = {
  village: { x: -40, z: 150 }, gate: SITES.gate, den: SITES.den, ruin: SITES.ruin, sigil: { x: 0, z: -252, zone: 'gate' }, hall: { x: 0, z: -40, zone: 'gate' },
};
for (const k in FOLK) MARKS[k] = FOLK[k];
/* How dangerous a place is, from 1 (the plan's item 1.10, Michael's of 7 Dec 2026): the vale is the home ring, 1; the
   Greywood and the old watchtower are 2; inside the North Door is 2, and each floor below it one more. A foe and a
   chest are of the tier where they stand, and nothing is of the character's level. The plan fixes the tiers; what a
   tier does to a foe's numbers or to what a chest holds is not decided, so nothing in play reads it yet (Session
   3201). The two rings are first guesses: the wood's is about its den and leaves the road north and the glade out */
export const TIERS = { vale: 1, gate: 2, rings: [{ name: 'the Greywood', x: SITES.den.x, z: SITES.den.z, r: 90, tier: 2 }, { name: 'the Old Watchtower', x: SITES.ruin.x, z: SITES.ruin.z, r: 75, tier: 2 }] };
export function tierAt(zone, x, z, floor = 0) {
  let t = TIERS[zone] || 1;
  if (zone === 'vale') for (const q of TIERS.rings) if (Math.hypot(x - q.x, z - q.z) < q.r) t = Math.max(t, q.tier);
  return t + floor;
}
// the hall inside the gate has its own ground: x across (-13..13), z from 0 at the door down to -260
export const HALL = { w: 26, len: 262, wardenZ: -214, sigilZ: -252, doorZ: -4 };
