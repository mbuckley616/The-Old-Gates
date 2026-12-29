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
  { id: 'c4', kind: 'cottage', x: -27, z: 223, yaw: W, w: 8, d: 6.2, room: true, fit: 'home' },
  { id: 'c5', kind: 'cottage', x: 1, z: 165, yaw: S, w: 7.2, d: 5.8 },
  { id: 'c6', kind: 'cottage', x: -141, z: 173, yaw: N, w: 8, d: 6 },
  { id: 'farm', kind: 'cottage', x: 101, z: 243, yaw: W, w: 9.5, d: 6.6, room: true, fit: 'farm' },
  { id: 'barn', kind: 'barn', x: 124, z: 264, yaw: W, w: 11, d: 8 },   /* 2 m south of where it stood, to let the farm road through the yard (Session 3415) */
  /* the hamlet on the bay (Session 3362; `HAMLET`, below): shells, shut, with nobody in them yet */
  { id: 'hamlet-1', kind: 'cottage', at: 'hamlet', shut: true, x: 279, z: 333, yaw: -1.5, w: 7.4, d: 5.8 },
  { id: 'hamlet-2', kind: 'cottage', at: 'hamlet', shut: true, x: 308, z: 325, yaw: 1.45, w: 7, d: 5.6 },
  { id: 'hamlet-3', kind: 'cottage', at: 'hamlet', shut: true, x: 277, z: 364, yaw: -1.1, w: 8, d: 6 },
  { id: 'hamlet-4', kind: 'cottage', at: 'hamlet', shut: true, x: 289, z: 386, yaw: -0.25, w: 7.2, d: 5.8 },
];
/* The cellar under the Hammer and Sheaf (backlog 3.1; Session 3304), in the inn's own frame (x along it, toward the
   hearth; z across it, toward the back wall; y from the land at its middle): its room under the west half of the bar room,
   `deep` below the bar room's floor, and the well of its stair along the front wall by the door, going down to the west */
export const CELLAR = { house: 'inn', x0: -6.28, x1: -0.7, z0: -4.03, z1: 4.03, deep: 3.2, well: { x0: -6.28, x1: -3.0, z1: -3.03 } };
/* The house whose room holds a point, or null. A house with a room is hollow, so anywhere within its walls is its
   doorway or its room (Session 3237: what you hear in one) */
const within = (h, x, z) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.yaw), s = Math.sin(h.yaw); return Math.abs(dx * c - dz * s) < h.w / 2 && Math.abs(dx * s + dz * c) < h.d / 2; };
export const RAZED = new Set();   /* the houses that are no rooms while the village is burned (world/burned.js; Session 3687) */
export function roomAt(x, z) {
  for (const h of HOUSES) if (h.room && !RAZED.has(h.id) && within(h, x, z)) return h;
  return within(ORATORY, x, z) ? ORATORY : null;
}
export const SITES = {
  well: { x: -33, z: 166 }, board: { x: -47.5, z: 139 }, stall: { x: -55, z: 144, yaw: S }, oratory: { x: -104, z: 184, yaw: N }, tower: { x: -117, z: 176 },
  wagon: { x: 41, z: 203, yaw: 2.2 }, post: { x: -9, z: 99 }, anvil: { x: -23.4, z: 127.6 },
  crypt: { x: 4, z: 566 }, shrine: { x: 14, z: 548 },
  camp: { x: 60, z: -392 }, gate: { x: 60, z: -437 }, door: { x: 60, z: -440 },
  den: { x: 252, z: -244 }, glade: { x: 175, z: -170 }, ruin: { x: 540, z: -130 }, bridge: { x: 112, z: 30 },
  /* where the bear is shown, on its jump-in alone until it is placed (1.14; Session 3356): level grass at the foot of the
     wood north of the village, west of the river, 180 m or more from any pack's round, site or house, and off every road */
  bear: { x: -48, z: -80, yaw: 2.4 },
  /* where the cave troll is shown, on its jump-in alone (Session 3400; actors/troll.js): bare high ground in the far
     west of the vale, level to under two metres over 30 m about it, with no tree or rock within 38 m, 175 m from the
     nearest place and 360 m from a road */
  troll: { x: -884, z: 392, yaw: -1.5708 },
};
/* the oratory is a room too (Session 3241), though it is no house: its walls, as `buildVale` draws them round SITES.oratory */
export const ORATORY = { id: 'oratory', kind: 'oratory', x: SITES.oratory.x, z: SITES.oratory.z, yaw: SITES.oratory.yaw, w: 7.2, d: 12.4, room: true };
export const FOLK = {
  bram: { x: -22.622, z: 128.07, yaw: 1.2, name: 'Bram', title: 'Smith of Ashenmoor', gesture: 'hammer', mark: [0.155, 0.8, -0.865], fire: [-21.15, 122.85, -Math.PI / 2] /* where he stands to it (Session 4019) */ },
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
  guard3: { x: 68.1, z: -391.0, yaw: 2.1, /* (beside the fire and not in its ring of stones; Session 3872) */ name: 'Crown Guard', title: '', gesture: 'warm', plain: true },
};
/* The townsfolk (backlog 3.3, his P2 of 7 Dec 2026: "a day, a bed, and lines shared by trade"), a handful tried here
   first (Session 3314). They have no names and no lines yet: they are the village going about its day. Each sleeps in
   a house of `HOUSES`, and its `day` is a list of [hour, where, gesture]: at that hour it leaves for there by the roads
   (`actors/folk.js`), and does that once it is there. Where is a house's id (in at its door), 'inn' (the bar room), or
   one of `WORK`. `look` is drawn from the person's own stream, with these over it. Every hour and place a first guess */
export const WORK = {
  /* in a walled field (land.js `FIELDS`, by its index), at a place of its own frame: in by the gap in its north wall */
  south: { field: 0, at: [-6, -22], yaw: 2.9, via: [{ x: 62, z: 255 }] }, southb: { field: 0, at: [6, -17], yaw: -2.6, via: [{ x: 62, z: 255 }] }, west: { field: 3, at: [3, -15], yaw: 2.8 },
  /* (`dry`: where they go when it rains, and the way there: under the inn's roof, or the stall's canvas; Session 3588) */
  well: { x: -34.2, z: 164.5, yaw: -2.48, dry: [[-45, 171], [-55.2, 175.05], [-57, 175.05], [-57.5, 176.7]] },                                           /* washing at the well */
  stall: { x: -51.6, z: 145.6, yaw: 2.1, dry: [[-53.3, 145.5]] },                                           /* by Barnaby's stall, carrying for him */
  square: { x: -38.6, z: 158.2, yaw: 2.4, dry: [[-45, 171], [-55.2, 175.05], [-57, 175.05], [-58.4, 176.9]] },                                          /* the square, by the well */
  pew: { x: -104.4, z: 185.2, yaw: S, room: 'oratory' },                             /* the oratory's aisle */
  /* the inn's bar room, and the way to each from its door round the tables */
  /* (each with a place of their own since Session 3588: three had stood in one another at the `nook` of an evening) */
  bar: { x: -60.1, z: 173.65, yaw: 0, room: 'inn' }, nook: { x: -61.1, z: 173.65, yaw: 0, room: 'inn', via: [{ x: -60.6, z: 174.5 }] },
  hearth: { x: -63, z: 180, yaw: S, room: 'inn', via: [{ x: -58.8, z: 175.75 }, { x: -61.5, z: 175.75 }, { x: -62, z: 176.75 }, { x: -62.1, z: 179.3 }] },
  hearth2: { x: -62, z: 181.2, yaw: S, room: 'inn', via: [{ x: -58.8, z: 175.75 }, { x: -61.5, z: 175.75 }, { x: -62, z: 176.75 }] },
  nook2: { x: -63.2, z: 179, yaw: 0, room: 'inn', via: [{ x: -61.5, z: 176.2 }, { x: -62.2, z: 176.8 }, { x: -62.4, z: 178.8 }] }, nook3: { x: -63.2, z: 177.9, yaw: S, room: 'inn', via: [{ x: -61.5, z: 176.2 }, { x: -62.2, z: 176.8 }] },
};
export const TOWN = [
  { home: 'c5', look: { tunic: 0x6a5a3a, hairStyle: 'short' }, tool: 'hoe', day: [[5.6, 'south', 'hoe'], [17.6, 'bar', 'talk'], [21.6, 'c5']] },
  { home: 'c3', look: { tunic: 0x5a4a32, hairStyle: 'short', beard: true }, tool: 'hoe', day: [[5.4, 'west', 'hoe'], [18.0, 'hearth', 'warm'], [22.2, 'c3']] },
  { home: 'c3', look: { woman: true, dress: true, apron: 0xc8bea4, skirt: 'long', hairStyle: 'bun' }, day: [[6.8, 'well', 'scrub'], [11.8, 'c3'], [13.2, 'well', 'scrub'], [16.8, 'c3'], [19.2, 'nook2', 'talk'], [22.0, 'c3']] },
  { home: 'c6', look: { tunic: 0x4a5a6a, hairStyle: 'short' }, day: [[7.4, 'stall', 'arms'], [12.4, 'bar', 'talk'], [13.6, 'stall', 'arms'], [18.4, 'nook', 'talk'], [23.0, 'c6']] },
  { home: 'c1', look: { tunic: 0x5c564a, hair: 0xbcbcb4, hairStyle: 'short', beard: true }, old: true, day: [[8.0, 'pew', 'pray'], [10.0, 'square', 'arms'], [12.2, 'c1'], [15.0, 'square', 'arms'], [18.6, 'hearth2', 'warm'], [21.0, 'c1']] },
  { home: 'c2', look: { tunic: 0x6a3a30, hairStyle: 'tail' }, tool: 'hoe', day: [[5.8, 'southb', 'hoe'], [17.8, 'nook3', 'talk'], [22.4, 'c2']] },
];
// where a quest's mark points: someone, or somewhere
export const MARKS = {
  village: { x: -40, z: 150 }, gate: SITES.gate, den: SITES.den, ruin: SITES.ruin, sigil: { x: 0, z: -252, zone: 'gate' }, hall: { x: 0, z: -40, zone: 'gate' },
  meadows: { x: 195, z: 150 }, north_road: { x: -320, z: 940, zone: 'ironhaven' },   /* where Mira's moonwort grows, and the road Corwin sends you by (game/questmarks.js; Session 3977) */
};
for (const k in FOLK) MARKS[k] = FOLK[k];
/* How dangerous a place is, from 1 (the plan's item 1.10, Michael's of 7 Dec 2026): the vale is the home ring, 1; the
   Greywood and the old watchtower are 2; inside the North Door is 2, and each floor below it one more. A foe and a
   chest are of the tier where they stand, and nothing is of the character's level. The plan fixes the tiers; what a
   tier does to a foe's numbers or to what a chest holds is not decided, so nothing in play reads it yet (Session
   3201). The two rings are first guesses: the wood's is about its den and leaves the road north and the glade out */
export const TIERS = { vale: 1, gate: 2, rings: [{ name: 'the Greywood', x: SITES.den.x, z: SITES.den.z, r: 90, tier: 2 }, { name: 'the Old Watchtower', x: SITES.ruin.x, z: SITES.ruin.z, r: 75, tier: 2 }] };
/* (a region other than the vale gives its own: a number, or a function of where, put here by world/regions.js from its
   definition's `tier`; Session 3342) */
export function tierAt(zone, x, z, floor = 0) {
  let t = TIERS[zone] || 1; if (typeof t === 'function') t = t(x, z);
  if (zone === 'vale') for (const q of TIERS.rings) if (Math.hypot(x - q.x, z - q.z) < q.r) t = Math.max(t, q.tier);
  return t + floor;
}
/* Packs that roam the open land (backlog 1.14; Session 3347): by region, each a few of one kind (`kind` and `n`) or a
   mixed band (`who`), walking a round of `route` points and resting at each. Where a pack is, is read off the hour
   (`roamAt`), so nothing of it is saved and everyone who asks gets the same answer; a round takes `ROAM.every` hours,
   which divides the day, so midnight is no jump. Every point and every leg between two was found level, dry, clear
   of trunks and rocks, 55 m or more from a road (but for the two bands that walk one) and well away from the village,
   the crypt and every fight that was there before: a new one wants the same check. The first of a pack leads it, and
   carries what the place's tier gives (`SPOILS`, actors/foes.js). A foe's id is `pack:<id>:<index>`.
   The vale's are here; any other region's are its definition's `packs`, put here by world/regions.js (Session 3394) */
export const ROAM = { every: 4, walk: 0.65, ring: 2.6 };
export const PACKS = {
  vale: [
    { id: 'westmeadow', kind: 'wolf', n: 3, route: [[-280, 23], [-340, -12], [-280, -47]] },
    { id: 'southwest', kind: 'wolf', n: 3, route: [[-381, 454], [-448, 472], [-430, 405]] },
    { id: 'northwest', kind: 'wolf', n: 3, route: [[-512, -272], [-579, -290], [-530, -339]] },
    { id: 'farwood', kind: 'wolf', n: 3, route: [[771, -242], [704, -224], [722, -291]] },
    { id: 'eastshore', kind: 'wolf', n: 2, route: [[743, 84], [673, 84], [708, 24]] },   /* 44 m north of where it was (Session 3413): its southern leg ran through the tall ruin (Session 3354), 2.5 m from the jump-in at its foot, and wolves set down on that leg stood on the ruin's top */
    { id: 'farsouth', kind: 'wolf', n: 2, route: [[-640, 671], [-700, 636], [-640, 601]] },
    { id: 'southhill', kind: 'wolf', n: 2, route: [[-56, 784], [-123, 766], [-74, 717]] },
    { id: 'lakewood', kind: 'boar', n: 2, route: [[430, 699], [381, 650], [448, 632]] },
    { id: 'riverwood', kind: 'boar', n: 2, route: [[-314, -261], [-363, -310], [-296, -328]] },
    { id: 'westwood', kind: 'boar', n: 2, route: [[-232, -73], [-292, -108], [-232, -143]] },
    { id: 'southwood', kind: 'deer', n: 3, route: [[-218, 603], [-267, 554], [-200, 536]] },
    { id: 'lakeside', kind: 'deer', n: 3, route: [[335, 488], [265, 488], [300, 428]] },
    { id: 'westreach', kind: 'deer', n: 2, route: [[-620, -132], [-680, -97], [-680, -167]] },
    { id: 'northwood', kind: 'deer', n: 3, route: [[575, -328], [505, -328], [540, -388]] },
    { id: 'poachers', who: ['bandit', 'bandit', 'archer'], route: [[436, -372], [376, -337], [376, -407]] },
    { id: 'passwood', who: ['bandit', 'archer'], route: [[-756, 268], [-791, 208], [-721, 208]] },
    { id: 'towersouth', who: ['bandit', 'bandit'], route: [[507, 118], [440, 136], [458, 69]] },
    /* and two bands that walk a road, there and back: the east road short of the watchtower, the west road toward the pass */
    { id: 'eastroad', who: ['bandit', 'archer', 'bandit'], route: [[290, -42], [399, -62]] },
    { id: 'westroad', who: ['bandit', 'archer', 'bandit'], route: [[-429, 115], [-571, 82]] },
  ],
};
/* where a pack's middle is at `hour` of the day: on the leg from one point of its round to the next for the first
   `ROAM.walk` of that leg's share of the round, and resting at the far point for what is left. `pace` is how fast it
   is walking, in metres a second of play (`dayLength`, a day's seconds), and 0 at rest */
export function roamAt(route, hour, phase = 0, out = {}, dayLength = 2400) {
  const n = route.length, legT = ROAM.every / n, t = (((hour + phase) % ROAM.every) + ROAM.every) % ROAM.every, i = Math.min(n - 1, Math.floor(t / legT));
  const a = route[i], b = route[(i + 1) % n], u = Math.min(1, (t - i * legT) / (legT * ROAM.walk));
  out.x = a[0] + (b[0] - a[0]) * u; out.z = a[1] + (b[1] - a[1]) * u; out.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
  out.pace = u < 1 ? Math.hypot(b[0] - a[0], b[1] - a[1]) / (legT * ROAM.walk * dayLength / 24) : 0;
  return out;
}
/* Wolves go their round as a loose pack (Michael's yes to the rockfall's, 27 Dec 2026: "the other wolf packs can get the same
   walk"; Sessions 3792 and 3842). The first is the pack's middle and goes where the hour has it. Each of the others keeps its own
   side of the first, sets off `late` seconds after the one before it, and strays up to `drift` metres from its place, slowly and in its own time. At rest each ambles
   `strays` metres about, and no further, so that none walks through another. Read off the clock, as the round is. A row's `at` (actors/foes.js, `roam`) */
export const LOOSE = { late: 0.9, drift: 0.8, strays: 1.1, ring: 3.4 };
const _l0 = {}, _l1 = {};
function loosed(f, T, dl, out) {
  const i = f.looseN ?? (f.looseN = +f.id.split(':').pop()), sway = (a, b, c) => LOOSE.drift * (0.6 * Math.sin(T * a + i * 2.1 + c) + 0.4 * Math.sin(T * b + i * 3.7 + c));
  roamAt(f.route, (T - i * LOOSE.late) / dl * 24, f.phase, out, dl); if (!i) return out;
  out.x += f.slot[0] + sway(0.40 - i * 0.03, 0.66 + i * 0.05, 0); out.z += f.slot[1] + sway(0.29 + i * 0.04, 0.78 - i * 0.05, 1.3); return out;
}
export function looseAt(f, hour, out = {}, dl = 2400) {
  const T = hour / 24 * dl, q = loosed(f, T, dl, _l0), n = loosed(f, T + 0.25, dl, _l1), vx = (n.x - q.x) * 4, vz = (n.z - q.z) * 4;
  out.x = q.x; out.z = q.z; out.yaw = q.pace ? Math.atan2(-vx, -vz) : q.yaw;
  /* the first keeps the round's own pace; the rest go as fast as their places do, and by how far they are from them, and so do not stop and start */
  out.pace = !q.pace ? 0 : f.looseN ? Math.hypot(vx, vz) * (0.5 + 0.4 * Math.min(4, Math.hypot(f.pos.x - q.x, f.pos.z - q.z))) : q.pace;
  return out;
}
/* a pack as the rows its foes are made from: each stands `ROAM.ring` about the pack's middle, the first at its head */
export function packRows(region) {
  const T = [];
  (PACKS[region] || []).forEach((p, pi) => {
    const who = p.who || Array.from({ length: p.n }, () => p.kind), phase = (pi * 0.37) % ROAM.every;
    who.forEach((kind, i) => { const loose = kind === 'wolf' && !p.at && !p.stay && p.route.length > 1, a = i * 2.4 + pi, r = i ? (loose ? LOOSE.ring : ROAM.ring) : 0; T.push({ id: 'pack:' + p.id + ':' + i, kind, zone: region, x: p.route[0][0] + Math.cos(a) * r, z: p.route[0][1] + Math.sin(a) * r, route: p.route, phase, slot: [Math.cos(a) * r, Math.sin(a) * r], at: loose ? looseAt : p.at, strays: loose ? LOOSE.strays : undefined /* a pack whose place is its own to say (world/woodden.js; Session 3522) */, lead: !i, stay: !i && !!p.stay /* the first keeps its post and does not wander (the lookout's archer; Session 3402) */, antlers: kind === 'deer' && !i }); });
  });
  return T;
}
// the hall inside the gate has its own ground: x across (-13..13), z from 0 at the door down to -260
export const HALL = { w: 26, len: 262, wardenZ: -214, sigilZ: -252, doorZ: -4 };
/* The wolves' den (backlog 3.6; Session 3321): a cave in a hump of limestone behind where the Greywood's pack lies, after
   OG-121's limestone caves of the Gatelands. A passage some 2 m high and 3 m wide runs 8 m in from its mouth and opens
   into a chamber about 10 m across and 4 m under the rock, where the pack sleeps. Its middle line, from the mouth inward:
   [x, z off the den's site, half width at the floor, height over the floor]. The rock is built in world/build.js (`den`),
   its floor is the land's, and the ground over it is kept bare in the masks (world/land.js). Sizes are first guesses */
export const DEN = { rings: [[1.0, -21, 1.8, 2.7], [1.3, -23, 1.55, 2.55], [1.8, -25, 1.5, 2.5], [2.0, -27, 1.65, 2.6], [1.6, -29, 2.9, 3.1],
  [0.8, -31, 4.2, 3.7], [0.2, -33.5, 4.9, 4.1], [0.0, -36, 4.6, 3.9], [0.3, -38, 3.4, 3.1], [0.8, -39.6, 1.9, 2.3]], thick: 2.6 };
/* the den's middle line in the world, every half metre: x, z, the way in (tx, tz), half width, height, distance from the mouth */
export function denLine() {
  const R = DEN.rings, P = (i) => R[Math.max(0, Math.min(R.length - 1, i))], o = [];
  for (let i = 0; i < R.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    for (let k = 0; k < n; k++) { const t = k / n, f = (j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
      o.push({ x: SITES.den.x + f(0), z: SITES.den.z + f(1), w: b[2] + (c[2] - b[2]) * t, h: b[3] + (c[3] - b[3]) * t }); }
  }
  const L = R[R.length - 1]; o.push({ x: SITES.den.x + L[0], z: SITES.den.z + L[1], w: L[2], h: L[3] });
  let s = 0; o.forEach((q, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; if (i) s += Math.hypot(q.x - o[i - 1].x, q.z - o[i - 1].z); q.s = s; });
  return o;
}
/* The tors: the granite of the vale's rises come through the grass in stacks of weathered slabs, each a climb of a jump
   and a pull a stack, wound round a core whose top holds a chest. The first is the crypt hill's (Session 3290). His word
   on it (17 Dec 2026): "Actually looks great, just adding commentary that i'd love more stuff like this to be dotted
   around the landscape". So four more stand on rises of the vale floor, away from the roads, the river and the houses,
   found by their height over the ground 45 m round (Session 3302). Each is the first one's shape: `skip` leaves out its
   lowest stacks and sinks the rest by a stack's height each (so a lesser tor is the top of the greater, and the same
   climb), `mirror` winds it the other way, and `yaw` turns it. On a slope the tops are measured from the ground at the
   first stack's foot (`foot`), not the centre's, so the first pull is a pull; each yaw is the one, of those tried, that
   leaves every later stack farthest over the ground beneath it, so none is taken from the grass. [x, z (local: + east, + south), half width, half depth,
   top over the centre's ground]. Where they stand and how tall are first guesses; what their chests hold is the rule’s (game/loot.js) */
export const TOR_SHAPE = {
  stacks: [[0, -4.4, 1.8, 1.5, 1.7], [3.3, -3.1, 1.6, 1.6, 3.4], [4.2, 0.2, 1.5, 1.8, 5.1], [3.2, 3.4, 1.7, 1.5, 6.8], [-0.2, 4.5, 1.8, 1.5, 8.4]],
  core: [-0.4, 0, 3.1, 3.3, 9.8], step: 1.7,
};
export const TORS = [
  { id: 'tor', x: -10, z: 603, yaw: 0.35, skip: 0, seed: 97 },
  { id: 'tor-knoll', x: 88, z: 104, yaw: 6.2, skip: 2, mirror: true, foot: true, seed: 211 },
  { id: 'tor-rise', x: 8, z: -64, yaw: 1.6, skip: 1, foot: true, seed: 307 },
  { id: 'tor-east', x: 344, z: 0, yaw: 2.4, skip: 1, foot: true, seed: 401 },
  { id: 'tor-river', x: -128, z: -272, yaw: 1.8, skip: 2, mirror: true, foot: true, seed: 503 },
];
/* a tor's stacks and core in its own frame, with `skip` and `mirror` taken; a point of that frame in the world; and the
   foot of its first stack, outside it, with the stack's middle to face */
export function torParts(t) {
  const k = t.skip || 0, m = t.mirror ? -1 : 1, d = k * TOR_SHAPE.step, f = ([x, z, hx, hz, top]) => [x * m, z, hx, hz, +(top - d).toFixed(2)];
  return { stacks: TOR_SHAPE.stacks.slice(k).map(f), core: f(TOR_SHAPE.core), m };
}
export function torWorld(t, lx, lz) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); return [t.x + lx * c + lz * s, t.z - lx * s + lz * c]; }
export function torFoot(t) {
  const [lx, lz, hx, hz] = torParts(t).stacks[0], n = Math.hypot(lx, lz), r = Math.max(hx, hz) + 2.2;
  return { at: torWorld(t, lx + (lx / n) * r, lz + (lz / n) * r), face: torWorld(t, lx, lz) };
}
/* The broken walk on the crypt hill's east brow (Session 3392; backlog 2.7, "routes at ... the crypt hill that pay: a
   chest, a view, a short cut"): what is left of the crypt's own precinct, a wall-walk that ran along the brow to a gate
   tower, in the crypt's stone. It is the first climb a new character meets, and wants only the jump and the pull onto a
   ledge. In its own frame (`yaw` turns it as a body is turned; x across it, + east; z along it, + south, so the way up
   goes toward -z), each step is [x, z, half width, half depth, top over the ground at the foot of the first]: two
   broken stair blocks (`a`, `b`), a fallen column lying from `b` up to a pier (`d`), a pull onto the walk (`e`), a
   span that has fallen out of it (the gap between `e` and `f`), and two pulls (`g`, `h`) onto the stub of the tower,
   whose top looks north over the hill's fall to Ashenmoor. A chest is on it; off its north side is a drop of some
   eight metres toward the road, which a roll takes whole. It stands 30 m and more east of the crypt and behind one who
   comes out of its door. Where it stands and every height are first guesses; what the chest holds is the rule’s (game/loot.js) */
export const CLIMB = {
  id: 'climb', x: 38, z: 578, yaw: -0.2,
  steps: { a: [0, 14, 2.5, 2.0, 0.9], b: [0.2, 10.2, 2.2, 1.8, 3.0], d: [-0.2, 0, 1.8, 1.7, 3.9], e: [0, -3.2, 1.8, 1.5, 5.6], f: [0.1, -8.6, 1.7, 1.7, 5.4], g: [-0.1, -11.8, 1.9, 1.5, 7.1], h: [0, -16.1, 2.7, 2.8, 8.8] },
  /* the fallen column: its axis from one end to the other, [x, z, the height of its top], and its radius */
  column: { from: [0.55, 11.1, 3.9], to: [-0.35, 1.0, 4.8], r: 0.48 },
  chest: [0.2, -17.4], reach: 2,
  foot: [0, 18.3],   /* where the jump-in stands, facing the first block */
};
export function climbWorld(lx, lz, C = CLIMB) { const c = Math.cos(C.yaw), s = Math.sin(C.yaw); return [C.x + lx * c + lz * s, C.z - lx * s + lz * c]; }
/* The hamlet at the river's mouth (Session 3362; backlog 1.14, his word of 21 Dec 2026: "a small harbor town with a
   few boats, and some boats moving around that area", and the same evening, "Start with the hamlet"): four cottages of
   `HOUSES` (`at: 'hamlet'`), shut, no smoke and no lamp until people live in them; a net shed; a jetty of timber on piles
   running east into the bay; two boats tied at its head and two drawn up on the shore (world/hamlet.js). It stood first on
   the bay's south shore, with no road; Session 3366 moved it to the river's south bank where the river meets the bay, and
   the farm road, which ended on that bank, now runs on into it (his note of 22 Dec 2026: "I expected it to be at the point
   where the river meets the lake/ocean, and that road next to the river terminates"). Every place and size here is a first
   guess. Its name, its people and their words wait for the writers */
export const HAMLET = {
  x: 290, z: 350, shed: { x: 296, z: 367, yaw: -1.5 },
  /* the jetty in its own frame, as a boat's: its foot at (x, z) on the shore, running `len` out along its -z, turned by
     `yaw` as a body is (-π/2: east, into the bay); `jettyAt` turns a point of that frame into the world's */
  jetty: { x: 299, z: 351, yaw: -Math.PI / 2, len: 44, hw: 1.3, top: 1.35, head: { hx: 6.5, hz: 2.4 } },
  /* boats in their own frame: `len` long, bow to -z; `yaw` turns them as a body is turned. A moored one is placed in the
     jetty's frame (`x` across it, `z` along it, `yaw` from its line); a beached one in the world's */
  moored: [{ x: -8.4, z: -38, yaw: 0.06, len: 7.6, band: 0x3d5656 }, { x: 8.6, z: -39, yaw: -0.05, len: 8.4, band: 0x7a3a26 }],
  beached: [{ x: 307, z: 340, yaw: -1.3, len: 6.4, band: 0x5a5a3a }, { x: 286, z: 346, yaw: 0.35, len: 7, band: 0x3d5656, over: true }],
};
export function jettyAt(lx, lz) { const J = HAMLET.jetty, c = Math.cos(J.yaw), s = Math.sin(J.yaw); return [J.x + lx * c + lz * s, J.z - lx * s + lz * c]; }
/* boats that go about the bay (Session 3362), on rounds read off the hour as the packs' are: out at `out[0]`, back at
   `out[1]`, `laps` times round their loop between, lying at anchor at its first point the rest of the day. Drawn only:
   nothing aboard, nothing saved. Each loop is kept 1.5 m deep and more (world/hamlet.js) */
/* (they lie well to either side of the jetty's end, and neither round goes by it: your ship is tied up there; Session 3863) */
export const BOATS = [
  { id: 'boat:0', len: 8, band: 0x7a3a26, out: [6, 19], laps: 3, route: [[346, 316], [420, 292], [520, 258], [640, 300], [700, 410], [610, 430], [540, 340], [440, 268]] },
  { id: 'boat:1', len: 9, band: 0x3d5656, out: [5.5, 18.5], laps: 2, route: [[354, 392], [460, 440], [600, 485], [760, 470], [880, 380], [760, 330], [520, 400]] },
];
/* The tall ruin (Session 3354; backlog 2.5, his words of 21 Dec 2026: "a large stone tower ruin that was in the Vale, and
   requires a big climbing / parkour effort to get to the top, with the Glide stone being placed at the very top", and
   "Make it a new ruin"). It stands on the bay's north shore, so that the first glide goes out over the water. A
   twelve-sided shaft `ap` metres from its middle to each face, whose roof is `top` over the ground at its middle: more
   than the great jump's 80 m over any ground near it, so a leap from the ground does not top it. Round its outside
   winds what is left of a stair, a ledge `deep` metres out from each face, piece by piece (`tallRoute`); a crown
   overhangs the shaft from `crown` up, broken away over the three faces the stair ends on (`breach`). Face k looks
   out along (cos kπ/6, sin kπ/6) in x and z, so face 0 looks east and the faces go round to the south. Where it stands,
   how tall and every height of the climb are first guesses */
export const TALL = { id: 'tall', x: 716, z: 130, ap: 7, deep: 2.0, top: 88.5, crown: 84, over: 8.5, breach: [10, 11, 0], still: 45 /* the great jump is not to be had this near its middle (STILLS, actors/player.js; his B on #2808) */ };
/* The hilltop shrine (Session 3381; backlog 1.14): a stepped platform of old masonry on the open ground at the foot of the
   north wall, in the vale's empty north-east, with a ring of standing stones on its top and a chest among them. Four
   tiers, each `rise` over the last (a jump and a pull); what is left of its stair is a flight up the first on its south
   face and a stub against the second. `tiers` are each one's half width and half depth; `ring` the stones' ellipse on the
   top. By night two Wraiths keep its foot (`haunt`: where, in its frame; `night`: from which hour to which), and by day
   nobody does (world/shrine.js). Its frame is a tor's: + x east, + z south, turned by `yaw`. Every number a first guess */
export const SHRINE = { id: 'shrine', x: 622, z: -408, yaw: 0.3, rise: 1.75, tiers: [[12, 10.8], [10, 9], [8, 7.2], [6, 5.4]], ring: [4.9, 4.35, 9],
  reach: 2, haunt: [[-5.5, 18], [6, 20.5]], night: [21, 5] };
export function shrineAt(lx, lz) { const c = Math.cos(SHRINE.yaw), s = Math.sin(SHRINE.yaw); return [SHRINE.x + lx * c + lz * s, SHRINE.z - lx * s + lz * c]; }
/* The barrow (Session 3389; backlog 1.14): an old burial mound on the open shelf over the bay's south shore, `r` to its
   kerb and `h` high, its door in the side it faces (`yaw`, as a body's: east, to the morning). The doorway's face stands
   `face` from the middle, at the back of a forecourt that opens `splay` either side of the door's line; behind it a
   passage (`pass`: half width, height) to one chamber (`room`: half width, from `z0` to `z1` along the door's line,
   height). Its frame is a tor's: + x east, + z south, turned by `yaw`; the door looks along -z. `dead` and `wraiths` are
   who keeps it, in that frame with a turn each: the Uncleared in the chamber, and the Wraiths outside from `night`'s
   first hour to its second (world/barrow.js). Every number a first guess */
export const BARROW = { id: 'barrow', x: 540, z: 685, yaw: -Math.PI / 2, r: 15, h: 5.4, face: 9.2, splay: Math.PI / 15, pass: { hw: 1.0, h: 2.15 }, room: { hw: 2.7, z0: -1.6, z1: 4.2, h: 3.1 },
  chest: [0, 2.3], reach: 2, dead: [[-1.5, 0.4, 0.25], [1.4, 1.7, -0.3]], wraiths: [[8, -21, 0.4], [-19, -7, 1.2]], night: [21, 5] };
export function barrowAt(lx, lz) { const c = Math.cos(BARROW.yaw), s = Math.sin(BARROW.yaw); return [BARROW.x + lx * c + lz * s, BARROW.z - lx * s + lz * c]; }
/* the climb, a piece to each face from the ground to the roof: `k` the face, `kind`, `ys` and `ye` its height at the
   corner it is come onto from and the one it leaves by (over the ground at the middle). S, a flight of five steps; L, a
   landing before a door; P, a ledge a jump and a pull over the last; C, one stone standing out in the middle of a face
   whose ledge has gone, a jump onto it and a jump off; B, a flight whose middle two steps have fallen, a jump across and
   a pull. It grows harder as it goes up. The rises are scaled so that the last before the breach is at `under`, below
   the crown with a body's height to spare; three pieces then climb the breach, and a pull from the last is onto the roof */
export function tallRoute(T = TALL) {
  const turns = ['SSSLSSSLSSPS', 'SPSCSSLBSPSS', 'BSCSPSLBCSPS', 'PBCSSPLBCPSB', 'PBCSPCLBPCSB', 'PBCSPCLBPCSB'];
  const RISE = { S: 2, L: 0, P: 1.8, C: 0.5, B: 2 }, under = 81.6, codes = [];
  let y = 0;
  for (const t of turns) for (const c of t) { if (y + RISE[c] > under + 0.4) break; codes.push(c); y += RISE[c]; }
  const f = under / y, n = codes.length + 3, k0 = (((TALL.breach[0] - codes.length) % 12) + 12) % 12, out = [];
  y = 0;
  codes.forEach((c, i) => { const r = RISE[c] * f, ys = c === 'P' || c === 'C' ? y + r : y; out.push({ k: (k0 + i) % 12, kind: c, ys, ye: y + r }); y += r; });
  const fin = [['S', 1.75], ['P', 1.75], ['P', 1.75]];
  fin.forEach(([c, r], i) => { out.push({ k: TALL.breach[i], kind: c, ys: c === 'P' ? y + r : y, ye: y + r }); y += r; });
  out.n = n; return out;
}
/* a point in the tower's frame, face k's: `a` out from the middle, `t` along the face the way the climb goes */
export function tallAt(k, a, t, T = TALL) { const th = k * Math.PI / 6, c = Math.cos(th), s = Math.sin(th); return [T.x + c * a - s * t, T.z + s * a + c * t]; }
