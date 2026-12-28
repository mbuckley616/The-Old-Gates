// Is what is drawn what is solid? (Session 3427; his notes of 23 Dec 2026 on the rock off the jetty and the rocks in the
// broad water: "you can phase through the rock", "do not appear to have any collision / have odd collision".)
//
//   node tools/solid.mjs                   every thing in THINGS
//   node tools/solid.mjs skerry mere       those
//   node tools/solid.mjs skerry --maps     and a map of each level, to read where
//   node tools/solid.mjs --table           one line a thing: the audit's table (Session 3489)
//   node tools/solid.mjs mill --runs --just   the runs alone (below)
//   node tools/solid.mjs --only=coast-  those whose names begin so (the sea's: --only=sea-)
//   node tools/solid.mjs --at=vale,411,336,12   a place given outright: zone (or a jump-in's id), x, z, radius; several with ; between
//
// For a thing given by its place and size, a body of the player's own size is tried against it four ways, and each is
// compared with what is drawn there (the triangles of everything built within its ring, and the land):
//   the scan   a body stood at every half metre of the ring, at every level: is its middle inside something drawn that
//              does not stop it (THROUGH), or stopped where nothing is drawn (UNSEEN)?
//   the walks  a body carried at it from eight sides at three heights, by the game's own step (Actor.physics): how far
//              into what is drawn it got, or how far short of it it was stopped
//   the drops  a body let fall onto it on a grid: does it come to rest on air (AIR), inside what is drawn (SUNK), or
//              thrown aside from where it came down (SHOVED: a top that is solid and has no footing)?
//   the swims  a body swum at it from sixteen sides, where there is water: the same two measures as the walks
// The scan asks every place, reachable or not: inside a mound whose skin is a floor it reports THROUGH where no body can
// come, and a solid's last hand over a floor as UNSEEN. The walks, the swims and the drops are bodies that got there.
// It is a tool, not a suite: it finds, and a person reads what it found. A thin thing (a rope, a tuft, a pennant) is
// drawn and not solid by intent, and a floor's edge is square where its rock is not, so small numbers are noise: the
// worst of each kind is listed with where it is, and the maps show the shape of it.
import { open } from '../tests/lib/kit.mjs';

/* the things: a jump-in that loads the region, then the place (a module's export, x and z, or `fwd` metres ahead of
   where the jump-in stands you), and the ring's radius */
export const THINGS = {
  skerry: { jump: 'skerry', mod: 'world/harbour.js', key: 'SKERRY', r: 15 },
  mere: { jump: 'mere', mod: 'world/mere.js', key: 'MERE.rock', r: 12 },
  shrine: { jump: 'shrine', mod: 'world/layout.js', key: 'SHRINE', r: 16 },
  wreck: { jump: 'wreck', mod: 'world/wreck.js', key: 'WRECK', r: 22 },
  aqueduct: { jump: 'aqueduct', mod: 'world/aqueduct.js', key: 'AQUEDUCT', r: 30 },
  barrow: { jump: 'barrow', mod: 'world/layout.js', key: 'BARROW', r: 16 },
  hollow: { jump: 'hollow', mod: 'world/hollow.js', key: 'HOLLOW', r: 18 },
  'crypt-climb': { jump: 'crypt-climb', mod: 'world/layout.js', key: 'CLIMB', r: 16 },
  stack: { jump: 'updraft-vale', mod: 'world/updraft.js', key: 'STACK', r: 22, top: 8 },
  'stack-foot': { jump: 'updraft-vale', mod: 'world/updraft.js', key: 'STACK', r: 24, cap: 5 },
  spur: { jump: 'updraft-wood', mod: 'world/updraft.js', key: 'SPUR', r: 16 },
  crag: { jump: 'updraft-wood', mod: 'world/updraft.js', key: 'CRAG', r: 15 },
  stones: { jump: 'stones', fwd: 14, r: 16 },
  'stones-crag': { jump: 'stones', mod: 'world/stones.js', key: 'LINE.crag', r: 12 },
  'shelf-climb': { jump: 'shelf-climb', fwd: 8, r: 18 },
  lookout: { jump: 'lookout', mod: 'world/lookout.js', key: 'LOOKOUT', r: 14, high: 2.2 },
  'wood-camp': { jump: 'wood-camp', mod: 'world/woodcamps.js', key: 'CAMPS.lookout', r: 14 },
  'wood-wallow': { jump: 'wood-wallow', mod: 'world/woodcamps.js', key: 'CAMPS.wallow', r: 12 },
  'wood-den': { jump: 'wood-den', mod: 'world/woodcamps.js', key: 'CAMPS.den', r: 14 },
  hodge: { jump: 'hodge-camp', mod: 'world/harefort.js', key: 'TENT', r: 11 },
  hermit: { jump: 'hermit', mod: 'world/hermitage.js', key: 'HERMITAGE', r: 18 },
  /* taught in Session 3489: a place given outright (`x`, `z`), an export that is a function (`args`), so far along a
     thing's own axis (`s`, with its `ax` and `az`), and for a place under a roof `under`: the height the tool looks
     down from, so that it finds what is stood on and not the roof */
  den: { jump: 'den', mod: 'world/layout.js', key: 'SITES.den', r: 16 },
  farmstead: { jump: 'farmstead', mod: 'world/farmstead.js', key: 'FARMSTEAD', r: 30, high: 2.2 },
  mill: { jump: 'mill', mod: 'world/mill.js', key: 'MILL', r: 15, high: 2.2 },
  tall: { jump: 'tall-foot', mod: 'world/layout.js', key: 'TALL', r: 13 },
  watchtower: { jump: 'watchtower', mod: 'world/layout.js', key: 'SITES.ruin', r: 18 },
  mast: { jump: 'skerry', mod: 'world/harbour.js', key: 'mastAt', args: [], r: 7 },
  hamlet: { jump: 'hamlet', x: 292, z: 352, r: 44, high: 2.2 },
  /* the roofs of the vale, one ring a house (Session 3520): `high` counts what becomes of one who lands on each */
  'roof-forge': { jump: 'hamlet', x: -15, z: 126, r: 9, high: 2.2 },
  'roof-inn': { jump: 'hamlet', x: -61, z: 177, r: 10, high: 2.2 },
  'roof-edna': { jump: 'hamlet', x: -80, z: 141, r: 8, high: 2.2 },
  'roof-mira': { jump: 'hamlet', x: -29, z: 187, r: 8, high: 2.2 },
  'roof-c1': { jump: 'hamlet', x: -41, z: 105, r: 8, high: 2.2 },
  'roof-c2': { jump: 'hamlet', x: -106, z: 141, r: 8, high: 2.2 },
  'roof-c3': { jump: 'hamlet', x: -63, z: 215, r: 8, high: 2.2 },
  'roof-c4': { jump: 'hamlet', x: -27, z: 223, r: 8, high: 2.2 },
  'roof-c5': { jump: 'hamlet', x: 1, z: 165, r: 8, high: 2.2 },
  'roof-c6': { jump: 'hamlet', x: -141, z: 173, r: 8, high: 2.2 },
  'roof-farm': { jump: 'hamlet', x: 101, z: 243, r: 9, high: 2.2 },
  'roof-barn': { jump: 'hamlet', x: 124, z: 264, r: 10, high: 2.2 },
  'roof-hamlet-1': { jump: 'hamlet', x: 279, z: 333, r: 7, high: 2.2 },
  'roof-hamlet-2': { jump: 'hamlet', x: 308, z: 325, r: 7, high: 2.2 },
  'roof-hamlet-3': { jump: 'hamlet', x: 277, z: 364, r: 8, high: 2.2 },
  'roof-hamlet-4': { jump: 'hamlet', x: 289, z: 386, r: 7, high: 2.2 },
  'roof-oratory': { jump: 'hamlet', x: -104, z: 184, r: 9, high: 2.2 },
  'roof-tower': { jump: 'hamlet', x: -117, z: 176, r: 6, high: 2.2 },
  'roof-camp': { jump: 'hamlet', x: 60, z: -392, r: 16, high: 1.5 },
  'hamlet-jetty': { jump: 'hamlet', fwd: 0, r: 30 },
  'road-foot': { jump: 'old-road', mod: 'world/oldroad.js', key: 'roadAt', args: [4, 0], r: 16 },
  'road-head': { jump: 'old-road-top', mod: 'world/oldroad.js', key: 'roadAt', args: [34, 0], r: 14, top: 14 },
  'road-slabs': { jump: 'old-road-top', mod: 'world/oldroad.js', key: 'roadAt', args: [78, 0], r: 16, top: 14 },
  'road-pasture': { jump: 'old-road-top', mod: 'world/oldroad.js', key: 'roadAt', args: [136, 0], r: 28, top: 16 },
  'vale-cave': { jump: 'falls-beach', fwd: 0, r: 16 },
  'gods-shrine': { jump: 'gods-shrine', fwd: 24, r: 22 },
  'bridge-south': { jump: 'deepwood', mod: 'world/droichead.js', key: 'BRIDGE', s: -44, r: 24 },
  'bridge-mid': { jump: 'deepwood', mod: 'world/droichead.js', key: 'BRIDGE', s: 0, r: 24 },
  'bridge-north': { jump: 'deepwood', mod: 'world/droichead.js', key: 'BRIDGE', s: 44, r: 24 },
  'falls-cave': { jump: 'deepwood', x: 247, z: -31.5, r: 12 },
  'gate2-ruin': { jump: 'gate2', mod: 'world/gate2ruin.js', key: 'RUIN', r: 20 },
  'nest-west': { jump: 'spider-nest', mod: 'world/nests.js', key: 'NESTS.0', r: 18 },
  'nest-mid': { jump: 'spider-nest', mod: 'world/nests.js', key: 'NESTS.1', r: 18 },
  'nest-east': { jump: 'spider-nest', mod: 'world/nests.js', key: 'NESTS.2', r: 18 },
  'nest-far': { jump: 'spider-nest', mod: 'world/nests.js', key: 'NESTS.3', r: 18 },
  /* built since (Session 3520) */
  thorngate: { jump: 'thorngate', mod: 'world/thorngate.js', key: 'THORN', r: 26, high: 2.2 },
  'porte-grise': { jump: 'porte-grise', mod: 'world/portegrise.js', key: 'GRISE', r: 44, high: 2.2 },
  'standing-stones': { jump: 'standing-stones', mod: 'world/circle.js', key: 'CIRCLE', r: 27 },
  paddock: { jump: 'horse', mod: 'world/paddock.js', key: 'PADDOCK', r: 26 },
  'lift-foot': { jump: 'redmouth-lift', mod: 'world/redmouth.js', key: 'LIFT.stage', r: 11 },
  'lift-top': { jump: 'redmouth-lift', mod: 'world/oldroad.js', key: 'roadAt', args: [131.7, 7.6], r: 10, top: 12 },
  'big-boat': { jump: 'redmouth', mod: 'world/redmouth.js', key: 'BIG', r: 13 },
  'woodcut': { jump: 'woodcut', mod: 'world/woodcut.js', key: 'WOODCUT.clear', r: 25, high: 1.5 },
  'woodcut-oak': { jump: 'woodcut', mod: 'world/woodcut.js', key: 'WOODCUT.oak', r: 15 },
  'woodcut-stack': { jump: 'woodcut', mod: 'world/woodcut.js', key: 'WOODCUT.stack', r: 9 },
  'woodcut-low': { jump: 'woodcut', mod: 'world/woodcut.js', key: 'WOODCUT.low', r: 7 },
  quarry: { jump: 'quarry', mod: 'world/quarry.js', key: 'at', args: [16, 0], r: 38 },
  'quarry-hut': { jump: 'quarry', mod: 'world/quarry.js', key: 'at', args: [-5, 17], r: 8, high: 1.8 },
  'wayshrine-passfoot': { jump: 'wood-wayshrine', x: 728, z: 387, r: 6 },
  'wayshrine-meadow': { jump: 'wood-wayshrine', x: 462, z: 214, r: 6 },
  'wayshrine-scarp': { jump: 'wood-wayshrine', x: 60, z: -44, r: 6 },
  'wayshrine-droichead': { jump: 'wood-wayshrine', x: -28, z: -120, r: 6 },
  greywatch: { jump: 'greywatch', mod: 'world/greywatch.js', key: 'GREY', r: 34, high: 1.6 },
  'wick-yard': { jump: 'hearthwick-dusk', x: 356, z: 375, r: 32, high: 2.2 },
  'wick-west': { jump: 'hearthwick', x: 300, z: 380, r: 34, high: 2.2 },
  'wick-mill': { jump: 'hearthwick', x: 297, z: 424, r: 18, high: 2.2 },
  'wick-east': { jump: 'hearthwick', x: 412, z: 376, r: 30, high: 2.2 },
  'wick-far-west': { jump: 'hearthwick', x: 242, z: 380, r: 30, high: 2.2 },
  'wick-north': { jump: 'hearthwick', x: 335, z: 314, r: 30, high: 2.2 },
  'wick-south': { jump: 'hearthwick', x: 352, z: 440, r: 30, high: 2.2 },
  /* the Old Gate's hall, a length of the way at a time */
  'hall-ledge': { jump: 'gate-ledge', thick: 3, x: 0, z: -64, r: 17, under: 30 },
  'hall-downA': { jump: 'gate-ledge', thick: 3, x: -32, z: -60, r: 16, under: 30 },
  'hall-downB': { jump: 'gate-ledge', thick: 3, x: -48, z: -78, r: 16, under: 20 },
  'hall-downC': { jump: 'gate-ledge', thick: 3, x: -48, z: -112, r: 16, under: 0 },
  'hall-floor': { jump: 'gate-floor', thick: 3, x: 0, z: -130, r: 34, under: -20 },
  'hall-climbA': { jump: 'gate-floor', thick: 3, x: 34, z: -191, r: 16, under: 0 },
  'hall-climbB': { jump: 'gate-floor', thick: 3, x: 48, z: -170, r: 18, under: 20 },
  'hall-climbC': { jump: 'gate-floor', thick: 3, x: 48, z: -131, r: 18, under: 40 },
  'hall-towerE': { jump: 'gate-bridge', thick: 3, x: 44, z: -100, r: 16, under: 45 },
  'hall-viaductE': { jump: 'gate-bridge', thick: 3, x: 22, z: -103, r: 16, under: 45, top: 50 },
  'hall-viaductW': { jump: 'gate-bridge', thick: 3, x: -6, z: -103, r: 16, under: 45, top: 50 },
  'hall-spire': { jump: 'gate-bridge', thick: 3, x: -31, z: -103, r: 16, under: 60, top: 60 },
  'hall-bridge': { jump: 'gate-bridge', thick: 3, x: -25, z: -128, r: 20, under: 60, top: 60 },
  'hall-towerNW': { jump: 'gate-bridge', thick: 3, x: -38, z: -154, r: 18, under: 60, top: 60 },
  'hall-stairW': { jump: 'gate-bridge', thick: 3, x: -48, z: -176, r: 16, under: 50, top: 60 },
  'hall-stairN': { jump: 'gate-bridge', thick: 3, x: -26, z: -190, r: 16, under: 40, top: 60 },
  'hall-apron': { jump: 'gate-bridge', thick: 3, x: 0, z: -184, r: 17, under: 30, top: 50 },
  'hall-pier': { jump: 'gate-bridge', thick: 3, x: 19, z: -145, r: 10, under: 40, top: 40 },
  /* the hidden place in the south wall (world/gatesecret.js; Session 3521): its two landings and its chamber */
  'hall-arch': { jump: 'gate-secret-top', thick: 3, x: 19.5, z: -61, r: 7, under: 60, top: 12 },
  'hall-sill': { jump: 'gate-secret-top', thick: 3, x: 36.5, z: -58, r: 9, under: 58, top: 12 },
  'hall-secret': { jump: 'gate-secret-top', thick: 3, x: 38.5, z: -47, r: 10, under: 54, top: 8 },
  /* the Vault of the Tide (Session 3630); `drain`: with its water let out, or a body let fall floats on it and is called a body on air */
  'vault-quay': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: 0, z: -58, r: 14, under: 72, top: 24 },
  'vault-landing': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: -6, z: -58, r: 13, under: 80, top: 24 },
  'vault-bridge': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: 0, z: 14, r: 13, under: 86, top: 20 },
  'vault-giant': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: 0, z: -17, r: 17, under: 72 },
  'vault-hands': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: 0, z: -17, r: 17, under: 86, top: 28 },
  'vault-steps': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: -7, z: 54, r: 14, under: 72, top: 30 },
  'vault-floor': { drain: 1, jump: 'ironhaven-vault-bridge', thick: 3, x: -5, z: 39, r: 16, under: 20 },
  'vault-pillars': { drain: 1, jump: 'ironhaven-vault-well', thick: 3, x: 8, z: 94, r: 17, under: 12 },
  'vault-well': { drain: 1, jump: 'ironhaven-vault-well', thick: 3, x: -13.5, z: 105.5, r: 8, under: 12 },
  'vault-heart': { drain: 1, jump: 'vault-gate-b', thick: 3, x: 49, z: 25, r: 19, under: 24, top: 30 },
  'vault-ledge': { drain: 1, jump: 'ironhaven-vault-well', thick: 3, x: -13.5, z: 112, r: 8, under: 35, top: 12 },
  /* its round wall, foot to roof, at eight places round it (Session 3649) */
  'vault-wall-e': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: 62, z: 8, r: 12, under: 24 },
  'vault-wall-se': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: 45, z: 45, r: 12, under: 24 },
  'vault-wall-sw': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: -46, z: 44, r: 12, under: 24 },
  'vault-wall-w': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: -64, z: 4, r: 12, under: 24 },
  'vault-wall-e-top': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: 62, z: 8, r: 12, under: 79, top: 26 },
  'vault-wall-w-mid': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: -64, z: 4, r: 12, under: 54, top: 30 },
  'vault-wall-w-top': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: -64, z: 4, r: 12, under: 79, top: 26 },
  'vault-wall-nw-top': { drain: 1, jump: 'ironhaven-vault', thick: 3, x: -50, z: -41, r: 12, under: 79, top: 26 },
  'vault-gallery': { drain: 1, jump: 'ironhaven-vault-well', thick: 3, x: -13.5, z: 88, r: 14, under: 65, top: 14 },
  lair: { jump: 'troll-lair', mod: 'world/lair.js', key: 'LAIR', dx: -20, r: 36 },   /* the troll's spur, from its forecourt to the mountain behind it (Session 3443) */
  /* the country round Ironhaven (Session 3571) */
  'ih-eyrie': { jump: 'ironhaven-eyrie', mod: 'world/ironhaven-heath-reach.js', key: 'EYRIE', r: 15 },
  'ih-lamp': { jump: 'ironhaven-heath', mod: 'world/ironhaven-heath-reach.js', key: 'LAMP', r: 11 },
  'ih-camp': { jump: 'ironhaven-heath', mod: 'world/ironhaven-heath-reach.js', key: 'LAMP.camp', r: 14, high: 1.5 },
  'ih-pier': { jump: 'ironhaven-tideway', x: 400, z: 33, r: 12 },
  'ih-pier-head': { jump: 'ironhaven-tideway', mod: 'world/ironhaven-heath-reach.js', key: 'PIER.head', r: 13 },
  'ih-drift': { jump: 'ironhaven-drift', x: -586, z: -574, r: 14 },
  'ih-boat': { jump: 'ironhaven-drift', mod: 'world/ironhaven-heath-finds.js', key: 'BOAT', r: 7 },
  'ih-shieling': { jump: 'ironhaven-drift', mod: 'world/ironhaven-heath-finds.js', key: 'SHIELING', r: 17 },
  'ih-hide': { jump: 'ironhaven-drift', mod: 'world/ironhaven-heath-finds.js', key: 'HIDE', r: 6 },
  'ih-cairn': { jump: 'ironhaven-drift', mod: 'world/ironhaven-heath-finds.js', key: 'CAIRN', r: 5 },
  /* the Gilded Coast (Session 3748). `go`: the player is stood beside the place first, or its far shapes are what is up */
  'coast-arch': { jump: 'coast', go: 1, x: 112, z: -410, r: 22 },
  'coast-avenue': { jump: 'coast', go: 1, x: 200, z: -410, r: 22 },
  'coast-avenue-end': { jump: 'coast', go: 1, x: 330, z: -410, r: 22 },
  'coast-court': { jump: 'coast', go: 1, x: 430, z: -402, r: 24 },
  'coast-gate-n': { jump: 'coast', go: 1, x: 430, z: -336, r: 26 },
  'coast-outer-n': { jump: 'coast', go: 1, x: 430, z: -288, r: 24 },
  'coast-pavilion-n': { jump: 'coast', go: 1, x: 430, z: -259, r: 22 },
  'coast-gallery-n': { jump: 'coast', go: 1, x: 430, z: -226, r: 24 },
  'coast-heart': { jump: 'coast', go: 1, x: 430, z: -165, r: 28 },
  'coast-gallery-s': { jump: 'coast', go: 1, x: 430, z: -105, r: 24 },
  'coast-pavilion-s': { jump: 'coast', go: 1, x: 430, z: -71, r: 22 },
  'coast-outer-s': { jump: 'coast', go: 1, x: 430, z: -41, r: 24 },
  'coast-gate-s': { jump: 'coast', go: 1, x: 430, z: 6, r: 26 },
  'coast-arches-n': { jump: 'coast', go: 1, x: 430, z: -288, r: 24, under: 30 },
  'coast-arches-s': { jump: 'coast', go: 1, x: 430, z: -105, r: 24, under: 30 },
  'coast-stair-grand': { jump: 'coast', go: 1, x: 345, z: -328, r: 24 },
  'coast-stair-broken': { jump: 'coast', go: 1, x: 152, z: -299, r: 24 },
  'coast-stair-crooked': { jump: 'coast', go: 1, x: 248, z: -318, r: 20 },
  'coast-stair-rock': { jump: 'coast', go: 1, x: 191, z: -313, r: 14 },
  'coast-stair-long': { jump: 'coast', go: 1, x: 269, z: -10, r: 28 },
  'coast-stair-tower': { jump: 'coast', go: 1, x: 339, z: 3, r: 14 },
  'coast-rafts-w': { jump: 'coast', go: 1, x: 408, z: -290, r: 20 },
  'coast-rafts-e': { jump: 'coast', go: 1, x: 452, z: -290, r: 20 },
  'coast-rafts-s': { jump: 'coast', go: 1, x: 430, z: -272, r: 20 },
  'coast-church-w': { jump: 'coast', go: 1, x: 334, z: 134, r: 24 },
  'coast-church-e': { jump: 'coast', go: 1, x: 380, z: 134, r: 24 },
  'coast-church-tower': { jump: 'coast', go: 1, x: 410, z: 134, r: 20 },
  'coast-aisle-bridge': { jump: 'coast', go: 1, x: 336, z: 111, r: 14 },
  'coast-old-west': { jump: 'coast', go: 1, x: 262, z: 90, r: 24 },
  'coast-old-north': { jump: 'coast', go: 1, x: 310, z: 45, r: 24 },
  'coast-old-fountain': { jump: 'coast', go: 1, x: 350, z: 60, r: 24 },
  'coast-old-mid': { jump: 'coast', go: 1, x: 300, z: 180, r: 24 },
  'coast-old-south': { jump: 'coast', go: 1, x: 385, z: 200, r: 24 },
  'coast-old-east': { jump: 'coast', go: 1, x: 440, z: 100, r: 24 },
  'coast-old-terraces': { jump: 'coast', go: 1, x: 400, z: 85, r: 24 },
  'coast-old-corner': { jump: 'coast', go: 1, x: 440, z: 235, r: 24 },
  'coast-bluff': { jump: 'coast', go: 1, x: 478, z: 137, r: 16 },
  'coast-basins-nw': { jump: 'coast', go: 1, x: 540, z: 40, r: 22 },
  'coast-basins-ne': { jump: 'coast', go: 1, x: 620, z: 40, r: 22 },
  'coast-basins-bridge-w': { jump: 'coast', go: 1, x: 540, z: 62, r: 14 },
  'coast-basins-bridge-m': { jump: 'coast', go: 1, x: 580, z: 136, r: 14 },
  'coast-basins-bridge-e': { jump: 'coast', go: 1, x: 624, z: 210, r: 14 },
  'coast-basins-mid': { jump: 'coast', go: 1, x: 580, z: 99, r: 22 },
  'coast-basins-s': { jump: 'coast', go: 1, x: 580, z: 230, r: 22 },
  'coast-basins-ramp': { jump: 'coast', go: 1, x: 500, z: 25, r: 22 },
  'coast-gardens-top': { jump: 'coast', go: 1, x: 505, z: -402, r: 24 },
  'coast-gardens-mid': { jump: 'coast', go: 1, x: 560, z: -402, r: 24 },
  'coast-gardens-low': { jump: 'coast', go: 1, x: 620, z: -402, r: 24 },
  'coast-gardens-quay': { jump: 'coast', go: 1, x: 650, z: -380, r: 16 },
  'coast-hill-villas': { jump: 'coast', go: 1, x: 262, z: -510, r: 24 },
  'coast-hill-steps': { jump: 'coast', go: 1, x: 415, z: -500, r: 24 },
  'coast-hill-east': { jump: 'coast', go: 1, x: 480, z: -560, r: 24 },
  'coast-hill-lanes': { jump: 'coast', go: 1, x: 540, z: -600, r: 24 },
  'coast-mages': { jump: 'coast', go: 1, x: 330, z: -616, r: 24 },
  'coast-mages-dial': { jump: 'coast', go: 1, x: 485, z: -638, r: 14 },
  'coast-bridge-n': { jump: 'coast', go: 1, x: -140, z: -140, r: 24 },
  'coast-bridge-s': { jump: 'coast', go: 1, x: -140, z: -20, r: 24 },
  'coast-isle': { jump: 'coast', go: 1, x: -22, z: -140, r: 24 },
  'coast-isle-stones': { jump: 'coast', go: 1, x: -48, z: -140, r: 12 },
  'coast-headland': { jump: 'coast', go: 1, x: 690, z: -885, r: 26 },
  'coast-headland-foot': { jump: 'coast', go: 1, x: 690, z: -850, r: 22 },
  'coast-needle': { jump: 'coast', go: 1, x: 846, z: -800, r: 26 },
  'coast-wreck': { jump: 'coast', go: 1, x: 780, z: 460, r: 26 },
  'coast-wreck-tide': { jump: 'coast', go: 1, x: 800, z: 500, r: 26 },
  'coast-fort': { jump: 'coast', go: 1, x: 313, z: 656, r: 26 },
  'coast-port-gate': { jump: 'coast', go: 1, x: 340, z: 603, r: 16 },
  'coast-port-town': { jump: 'coast', go: 1, x: 380, z: 660, r: 24 },
  'coast-port-north': { jump: 'coast', go: 1, x: 440, z: 640, r: 24 },
  'coast-port-quay': { jump: 'coast', go: 1, x: 470, z: 690, r: 22 },
  'coast-port-south': { jump: 'coast', go: 1, x: 400, z: 770, r: 24 },
  'coast-port-east': { jump: 'coast', go: 1, x: 480, z: 780, r: 24 },
  'coast-port-mouth-n': { jump: 'coast', go: 1, x: 602, z: 692, r: 16 },
  'coast-port-mouth-s': { jump: 'coast', go: 1, x: 602, z: 748, r: 16 },
  'coast-trader': { jump: 'coast', go: 1, x: 476, z: 748, r: 20 },
  'coast-smack': { jump: 'coast', go: 1, x: 510, z: 672, r: 10 },
  'coast-barge': { jump: 'coast', go: 1, x: -296, z: -68, r: 14 },
  'coast-patrol': { jump: 'coast', go: 1, x: 771, z: -338, r: 24 },
  'coast-quarry-w': { jump: 'coast', go: 1, x: -585, z: 390, r: 24 },
  'coast-quarry-mid': { jump: 'coast', go: 1, x: -545, z: 350, r: 24 },
  'coast-quarry-e': { jump: 'coast', go: 1, x: -505, z: 420, r: 24 },
  'coast-quarry-foot': { jump: 'coast', go: 1, x: -497, z: 358, r: 20 },
  'coast-tunnel': { jump: 'coast', go: 1, x: -372, z: 27, r: 14 },
  'coast-hollow-tower': { jump: 'coast', go: 1, x: -399, z: 712, r: 14 },
  'coast-mill-n': { jump: 'coast', go: 1, x: -60, z: -650, r: 16 },
  'coast-mill-ne': { jump: 'coast', go: 1, x: 40, z: -690, r: 16 },
  'coast-mill-e': { jump: 'coast', go: 1, x: 139, z: -730, r: 16 },
  'coast-mill-s': { jump: 'coast', go: 1, x: 170, z: 470, r: 16 },
  'coast-mill-w': { jump: 'coast', go: 1, x: -230, z: 430, r: 16 },
  'coast-farm-n': { jump: 'coast', go: 1, x: -210, z: -590, r: 20 },
  'coast-chapel': { jump: 'coast', go: 1, x: -62, z: 266, r: 14 },
  'coast-plain-well': { jump: 'coast', go: 1, x: 104, z: 445, r: 16 },
  'coast-milestone-gate': { jump: 'coast', go: 1, x: -133, z: -490, r: 14 },
  'coast-falls-ledge': { jump: 'coast', go: 1, x: -563, z: -75, r: 24 },
  'coast-scarp-road': { jump: 'coast', go: 1, x: -664, z: -456, r: 20 },
  'coast-shrine-down': { jump: 'coast', go: 1, x: -662, z: -412, r: 10 },
  /* the sea's places (Session 3856): each built about its own middle, so x and z are off that. `sunk`: a place under the water */
  'sea-light': { jump: 'sea-light-foot', x: 0, z: 0, r: 20 },
  'sea-light-rock': { jump: 'sea-light-foot', x: -14, z: -16, r: 22 },
  'sea-light-quay': { jump: 'sea-light-foot', x: 22, z: 18, r: 16 },
  'sea-town-tower': { jump: 'sea-town-top', x: -2, z: 1, r: 13 },
  'sea-town-square': { jump: 'sea-town-square', x: 30, z: 9, r: 16, sunk: true },
  'sea-town-lane': { jump: 'sea-town-square', x: 44, z: 24, r: 15, sunk: true },
  'sea-town-customs': { jump: 'sea-town-square', x: 34, z: 65, r: 13, sunk: true },
  'sea-town-rocks': { jump: 'sea-town-rock', x: -178, z: 131, r: 12 },
  'sea-isle': { jump: 'sea-island-ashore', x: 56, z: 0, r: 22 },
  'sea-isle-pool': { jump: 'sea-island-ashore', x: 4, z: 46, r: 20 },
  'sea-perch-foot': { jump: 'sea-perch-foot', x: 0, z: 0, r: 22, cap: 12 },
  'sea-perch-deck': { jump: 'sea-perch-deck', x: 0, z: -2, r: 18, top: 14 },
  'sea-rings-foot': { jump: 'sea-rings-foot', x: 146, z: 124, r: 16 },
  'sea-ring': { jump: 'sea-rings-top', x: 133, z: 104, r: 20 },
  'sea-ice': { jump: 'sea-ice-hall', x: 0, z: 0, r: 20 },
  'sea-ice-lee': { jump: 'sea-ice-hall', x: 14, z: 60, r: 18 },
  'sea-fog-first': { jump: 'sea-fog-first', x: 20, z: 14, r: 16 },
  'sea-fog-last': { jump: 'sea-fog-last', x: 0, z: -4, r: 18 },
};

/* in the page: everything about one thing. `T`: { jump, mod, key, x, z, r, top, maps } */
async function probe(T) {
  const { Actor } = await import('./src/actors/actor.js'), Land = G.Land, out = { notes: [] };
  G.noDraw = true; if (G.hud) G.hud.drawMini = () => {};
  if (T.jump) { if (!G.jump(T.jump)) return { err: 'no jump-in called ' + T.jump }; G.run(40, 1 / 30); if (T.drain) { G.S.w.tide = { in: false, at: -1e9 }; G.run(4, 1 / 30); } }
  let cx = T.x, cz = T.z;
  if (T.fwd !== undefined) { const q = G.player; cx = q.pos.x - Math.sin(q.yaw) * T.fwd; cz = q.pos.z - Math.cos(q.yaw) * T.fwd; }   /* so far ahead of where the jump-in stands you */
  if (T.mod) { const m = await import('./src/' + T.mod); let o = m; for (const k of T.key.split('.')) o = o && o[k]; if (!o) return { err: T.mod + ' has no ' + T.key }; if (typeof o === 'function') { o = o(...(T.args || [])); if (Array.isArray(o)) o = { x: o[0], z: o[1] }; } cx = o.x + (T.dx || 0) + (T.s ? o.ax * T.s : 0); cz = o.z + (T.dz || 0) + (T.s ? o.az * T.s : 0); }
  if (T.go) { G.go(cx, cz, 0); G.run(20, 1 / 30); }
  const zone = G.Zones[G.zone], R = T.r, pl = G.player, rad = pl.radius, tall = pl.height, land = (x, z) => zone.ground(x, z), water = zone.open && !T.sunk ? Land.waterAt(cx, cz) : -1e9;   /* `sunk`: a place under the water, gone about by a diver: scanned from its floor up, and its walks and drops, which float, say nothing (Session 3856) */
  out.zone = G.zone; out.at = [cx, cz].map((v) => +v.toFixed(1)); out.water = +water.toFixed(2);
  /* move everyone off, so that no body pushes the probe's */
  for (const f of G.foes || []) if (Math.hypot(f.pos.x - cx, f.pos.z - cz) < R + 30) { f.dead = true; f.pos.x += 500; }
  pl.pos.set(cx + R + 40, 0, cz); pl.pos.y = zone.groundAt(pl.pos.x, pl.pos.z, 1e9);

  /* what is drawn: the triangles of every mesh that is shown and built (not the land, the water, what grows or what
     lives), in the world's frame, that touch the ring */
  const SKIP = /terrain|grass|flora|rivers|water|sky|rain|falls|glint|dipper|hares|fish|birds|cloud|chest|lid|door|window|^lift|^updraft|^fx|^drop|player|^rig|cape|shaft|cloth|wheel|haunts|^sea:town:(foam|weed|sheet|pane|drip|stain|fish)|:surf$|:foam|^sea:isle:(shoals|litter)|^dive:|^orla:(rain|drift)|puddles|:flame|:flag|:sails$|smoke|perched|^ship:/i;   /* and a shaft of light, hung cloth (Session 3489); at sea its sheets, what floats on them, the birds, and the ship you came in, which stands off (Session 3856) */
  const tris = [], names = {}, v = new THREE.Vector3(), box = new THREE.Box3();
  G.scene.updateMatrixWorld(true);
  G.scene.traverse((o) => {
    if (!o.isMesh || o === G.water?.mesh || o.isInstancedMesh || o.isSkinnedMesh || SKIP.test(o.name) || !o.geometry.attributes.position) return;
    for (let q = o; q; q = q.parent) if (!q.visible || SKIP.test(q.name) || q.isBone || q.isSkinnedMesh) return;   /* nor what a body carries */
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.max.x < cx - R || box.min.x > cx + R || box.max.z < cz - R || box.min.z > cz + R) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count; let got = 0;
    for (let i = 0; i < n; i += 3) {
      const t = [];
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); t.push(v.x, v.y, v.z); }
      if (Math.max(t[0], t[3], t[6]) < cx - R - 1 || Math.min(t[0], t[3], t[6]) > cx + R + 1 || Math.max(t[2], t[5], t[8]) < cz - R - 1 || Math.min(t[2], t[5], t[8]) > cz + R + 1) continue;
      if (Math.max(t[0], t[3], t[6]) - Math.min(t[0], t[3], t[6]) > 150 || Math.max(t[2], t[5], t[8]) - Math.min(t[2], t[5], t[8]) > 150) continue;   /* a sheet of sea or sky */
      const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], wx = t[6] - t[0], wy = t[7] - t[1], wz = t[8] - t[2];
      t.push(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx); t.push(o.name || '?'); tris.push(t); got++;
    }
    if (got) names[o.name || '?'] = (names[o.name || '?'] || 0) + got;
  });
  out.drawn = names;
  const cells = new Map(), key = (i, j) => i + ',' + j;
  tris.forEach((t, n) => { for (let i = Math.floor(Math.max(cx - R - 1, Math.min(t[0], t[3], t[6]))); i <= Math.floor(Math.min(cx + R + 1, Math.max(t[0], t[3], t[6]))); i++) for (let j = Math.floor(Math.max(cz - R - 1, Math.min(t[2], t[5], t[8]))); j <= Math.floor(Math.min(cz + R + 1, Math.max(t[2], t[5], t[8]))); j++) { const k = key(i, j); let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(n); } });
  /* a ray against one triangle: how far along, or Infinity */
  const hit = (t, ox, oy, oz, dx, dy, dz) => {
    const e1x = t[3] - t[0], e1y = t[4] - t[1], e1z = t[5] - t[2], e2x = t[6] - t[0], e2y = t[7] - t[1], e2z = t[8] - t[2];
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) return Infinity;
    const inv = 1 / det, tx = ox - t[0], ty = oy - t[1], tz = oz - t[2], u = (tx * px + ty * py + tz * pz) * inv; if (u < -1e-6 || u > 1 + 1e-6) return Infinity;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) * inv; if (w < -1e-6 || u + w > 1 + 1e-6) return Infinity;
    const d = (e2x * qx + e2y * qy + e2z * qz) * inv; return d > 1e-5 ? d : Infinity;
  };
  /* the nearest drawn thing straight up or straight down from a point: how far, and whether its face looks at the point */
  const vert = (x, y, z, dir) => { let best = Infinity, facing = false; const a = cells.get(key(Math.floor(x), Math.floor(z))); if (a) for (const n of a) { const t = tris[n], d = hit(t, x, y, z, 0, dir, 0); if (d < best) { best = d; facing = t[10] * dir < 0; } } return { d: best, facing }; };
  /* inside what is drawn: under the land, or with the back of a face over it (the underside of a top) */
  const THICK = T.thick || Infinity, inside = (x, y, z) => { if (y < land(x, z) - 0.02) return true; const u = vert(x, y, z, 1); return u.d < THICK && !u.facing; };   /* `thick`: under a roof, a deck drawn with no underside is not a rock that fills the hall below it */
  const deep = (x, y, z, m = 0.25) => inside(x, y, z) && inside(x + m, y, z) && inside(x - m, y, z) && inside(x, y, z + m) && inside(x, y, z - m);
  const near = (x, y, z, m = 0.35) => { const far = (x, y, z) => { if (y < land(x, z) - 0.02) return true; const u = vert(x, y, z, 1); return u.d < Infinity && !u.facing; }; return far(x, y, z) || far(x + m, y, z) || far(x - m, y, z) || far(x, y, z + m) || far(x, y, z - m); }, near0 = (x, y, z, m = 0.35) => inside(x, y, z) || inside(x + m, y, z) || inside(x - m, y, z) || inside(x, y, z + m) || inside(x, y, z - m);
  const SKY = T.under === undefined ? 1e4 : T.under, topAt = (x, z, from = SKY) => { const d = vert(x, from, z, -1); return Math.max(land(x, z), d.d < Infinity ? from - d.d : -1e9); };
  /* the nearest drawn thing along a level line from a point, by every triangle */
  const ahead = (x, y, z, dx, dz, max) => { let best = max; for (const t of tris) { const d = hit(t, x, y, z, dx, 0, dz); if (d < best) best = d; } for (let d = 0; d < best; d += 0.1) if (land(x + dx * d, z + dz * d) > y) { best = d; break; } return best; };
  /* what is solid to a body's middle there, feet at y: the rule of Zone.resolve, asked of the point */
  const solid = (x, z, feet) => {
    if (land(x, z) > feet + 0.6) return 'land';
    const a = zone.grid.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (a) for (const it of a) {
      if (it.dead || it.cam || it.y1 < feet + 0.35 || it.y0 > feet + tall) continue;
      const dx = x - it.x, dz = z - it.z;
      if (it.t === 2) { let d = -1e9; for (const q of it.e) d = Math.max(d, (x - q[0]) * q[2] + (z - q[1]) * q[3]); if (d < 0) return 'prism'; }
      else if (it.t === 0) { if (dx * dx + dz * dz < it.r * it.r) return 'circle'; } else if (Math.abs(dx * it.c - dz * it.s) < it.hx && Math.abs(dx * it.s + dz * it.c) < it.hz) return 'box';
    }
    const g = zone.groundAt(x, z, feet); if (g > feet + 0.02) return 'floor';   /* a floor within a step over the feet: one is stood up onto it */
    return null;
  };

  /* how high it stands: the highest thing drawn in the ring */
  let yTop = -1e9, yBot = 1e9;
  for (let x = cx - R; x <= cx + R; x += 0.5) for (let z = cz - R; z <= cz + R; z += 0.5) { if (Math.hypot(x - cx, z - cz) > R || land(x, z) >= SKY) continue; yTop = Math.max(yTop, topAt(x, z)); yBot = Math.min(yBot, land(x, z)); }
  const wet = water > yBot + 0.3, base = wet ? water - 1.25 : yBot; if (T.top) yBot = Math.max(yBot, yTop - T.top);   /* `top`: only its top so many metres; `cap`: only so many over its foot */
  if (T.cap) yTop = Math.min(yTop, (wet ? water : yBot) + T.cap);
  out.top = +yTop.toFixed(2); out.bed = +yBot.toFixed(2);
  const rel = (x, y, z) => [+(x - cx).toFixed(1), +(y - (wet ? water : 0)).toFixed(1), +(z - cz).toFixed(1)];

  /* the scan */
  if (T.runs !== 2) { const S = 0.5, levels = [], lo = Math.max(base, yBot); let through = 0, unseen = 0, both = 0; const worstT = [], worstU = [], maps = [];
    for (let y = lo; y <= yTop + 0.3; y += 0.5) levels.push(y);
    for (const y of levels) {
      const rows = [];
      for (let z = cz - R; z <= cz + R + 1e-6; z += S) { let row = '';
        for (let x = cx - R; x <= cx + R + 1e-6; x += S) {
          if (Math.hypot(x - cx, z - cz) > R || land(x, z) >= SKY) { row += ' '; continue; }
          const s = solid(x, z, y), isLand = land(x, z) > y + 0.6;
          const dIn = [0.5, 1.0, 1.5].some((h) => deep(x, y + h, z)), dNear = isLand || [0.36, 0.5, 1.0, 1.5].some((h) => near(x, y + h, z));   /* from 0.36: a thing that tops out 0.35 over the feet is the lowest that is a wall */
          if (dIn && !s) { through++; row += 'D'; if (worstT.length < 400) worstT.push(rel(x, y, z)); }
          else if (s && s !== 'floor' && s !== 'land' && !dNear) { unseen++; row += 'S'; if (worstU.length < 400) worstU.push(rel(x, y, z)); }
          else if (s || dIn) { both++; row += isLand ? ':' : '#'; } else row += '.';
        } rows.push(row); }
      if (T.maps) maps.push({ y: +(y - (wet ? water : 0)).toFixed(1), rows });
    }
    const pickN = (a, n = 8) => { const o = []; for (let i = 0; i < n && a.length; i++) o.push(a[Math.floor(i * a.length / n)]); return o; };
    out.scan = { cell: S, levels: levels.length, agree: both, through, unseen, throughAt: pickN(worstT), unseenAt: pickN(worstU) }; if (T.maps) out.maps = maps; }

  /* a body of the player's size, moved by the game's own step */
  const ghost = () => new Actor({ id: 'probe', x: cx, z: cz, zone: G.zone, radius: rad, height: tall }), dt = 1 / 60, SP = 3;
  /* the runs (`--runs`, Session 3748): from every place a body can stand, on the land or on anything drawn with room over it, a body is
     run eight ways by the game's own step. What counts is what a player would see: its middle going through the front of a face
     that is drawn (at the knee, the waist and the chest) and 0.3 m or more behind it where that face is as wide as a body (less is a graze: a pilaster, a post, a shutter), and a place it can leave by none of the eight, nor by a jump */
  if (T.runs) { const S = T.step || 1.5, cross = {}, caught = [], spots = [], links = [], fell = []; let n = 0, grazes = 0;
    const UP = (x, z) => { const o = [land(x, z)], a = cells.get(key(Math.floor(x), Math.floor(z))); if (a) for (const n of a) { const t = tris[n]; if (t[10] <= 0 || t[10] < 0.6 * Math.hypot(t[9], t[10], t[11])) continue; const d = hit(t, x, 1000, z, 0, -1, 0); if (d < Infinity) o.push(1000 - d); } return o.sort((p, q) => p - q).filter((y, i, a) => !i || y - a[i - 1] > 0.5); };
    const through = (x0, y, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 1e-6) return null; const seen = new Set([key(Math.floor(x0), Math.floor(z0)), key(Math.floor(x1), Math.floor(z1))]); for (const k of seen) { const a = cells.get(k); if (a) for (const n of a) { const t = tris[n], nl = Math.hypot(t[9], t[10], t[11]); if ((t[9] * dx + t[11] * dz) / L > -0.35 * nl) continue; const d = hit(t, x0, y, z0, dx / L, 0, dz / L); if (d <= L) return t; } } return null; };
    for (let z = cz - R; z <= cz + R; z += S) for (let x = cx - R; x <= cx + R; x += S) { if (Math.hypot(x - cx, z - cz) > R) continue;
      for (const y of UP(x, z)) { if (y < water - 1.2 || y < land(x, z) - 0.05 || solid(x, z, y + 0.05)) continue; const over = vert(x, y + 0.1, z, 1); if (over.d < 1.7 || (over.d < Infinity && !over.facing)) continue;
        const g = ghost(), p = g.pos; p.set(x, y + 0.1, z); g.grounded = false; for (let i = 0; i < 30; i++) g.physics(dt); if (Math.abs(p.y - y) > 0.6 || Math.hypot(p.x - x, p.z - z) > 0.4) continue; const s = [p.x, p.y, p.z]; spots.push(s); let best = 0;
        const from = spots.length - 1; links.push([]); for (let k = 0; k < 16; k++) { const jump = k > 7; const w = k * Math.PI / 4 + 0.2, dx = Math.cos(w), dz = Math.sin(w), q = ghost(); q.pos.set(...s); q.grounded = true; n++; if (jump) { q.vel.y = 7.7; q.grounded = false; }
          for (let i = 0; i < 50; i++) { const X = q.pos.x, Z = q.pos.z; q.vel.x = dx * 5; q.vel.z = dz * 5; q.physics(dt); if (Math.hypot(q.pos.x - cx, q.pos.z - cz) > R) { best = 9; links[from].out = true; break; } if (water > -1e8 && q.pos.y < water - 1.1) links[from].out = true; if (q.grounded && (i % 12 === 11 || i === 49)) links[from].push([q.pos.x, q.pos.y, q.pos.z]); if (q.pos.y < land(q.pos.x, q.pos.z) - 0.6 && q.pos.y < y - 3) { fell.push(s.map((v) => +v.toFixed(1))); break; }
            let t = null; for (const h of [0.55, 1.0, 1.4]) { const u = through(X, q.pos.y + h, Z, q.pos.x, q.pos.z); if (u) t = u; else { t = null; break; } } if (t && !/far$/.test(t[12])) { /* and how deep it gets: how far behind that face the middle goes before it is stopped */ const nl = Math.hypot(t[9], t[11]), px = q.pos.x, pz = q.pos.z, pt = [q.pos.x, q.pos.y, q.pos.z]; let deep = 0; for (let m = 0; m < 20; m++) { q.vel.x = dx * 5; q.vel.z = dz * 5; q.physics(dt); deep = Math.max(deep, ((px - q.pos.x) * t[9] + (pz - q.pos.z) * t[11]) / nl + 0.04); } const wide = [-0.3, 0.3].every((e) => through(X - dz * e - dx * 0.25, pt[1] + 1, Z + dx * e - dz * 0.25, px - dz * e + dx * 0.25, pz + dx * e + dz * 0.25)); if (deep < 0.3 || !wide) { grazes++; break; } q.pos.set(...pt); const c = (cross[t[12]] = cross[t[12]] || { n: 0, at: {} }), k2 = [Math.round(q.pos.x), Math.round(q.pos.y), Math.round(q.pos.z)].join(' '); c.n++; c.at[k2] = (c.at[k2] || 0) + 1; (c.eg = c.eg || {})[k2] = [deep.toFixed(1) + ' m in at', q.pos.x.toFixed(1), q.pos.y.toFixed(1), q.pos.z.toFixed(1), 'to ' + Math.round(w * 180 / Math.PI) % 360 + '°'].join(' '); break; } }
          best = Math.max(best, Math.hypot(q.pos.x - s[0], q.pos.z - s[2])); }
        if (best < 0.8) caught.push([...s.map((v) => +v.toFixed(1)), +best.toFixed(2)]); } }
    /* a pen: places from which no chain of runs and jumps comes to the ring's edge or to water, into which one can come from outside it */
    const G2 = new Map(); spots.forEach((q, i) => { const k = key(Math.floor(q[0] / 2), Math.floor(q[2] / 2)); let b = G2.get(k); if (!b) G2.set(k, (b = [])); b.push(i); });
    const nearest = ([x, y, z]) => { let b = -1, bd = 1.3; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of G2.get(key(Math.floor(x / 2) + i, Math.floor(z / 2) + j)) || []) { const q = spots[n]; if (Math.abs(q[1] - y) > 0.7) continue; const d = Math.hypot(q[0] - x, q[2] - z); if (d < bd) { bd = d; b = n; } } return b; };
    const to = links.map((l) => l.map(nearest).filter((n) => n >= 0)), back = spots.map(() => []); to.forEach((l, i) => l.forEach((n) => back[n].push(i)));
    const free = spots.map((_, i) => !!links[i].out), Q = []; free.forEach((f, i) => f && Q.push(i)); while (Q.length) for (const n of back[Q.pop()]) if (!free[n]) { free[n] = true; Q.push(n); }
    const pens = [], seen = new Set(); for (let i = 0; i < spots.length; i++) if (!free[i] && !seen.has(i)) { const pen = [], q = [i]; seen.add(i); while (q.length) { const n = q.pop(); pen.push(n); for (const m of [...to[n], ...back[n]]) if (!free[m] && !seen.has(m)) { seen.add(m); q.push(m); } } const ins = new Set(pen.flatMap((n) => back[n].filter((m) => free[m]))); const c = spots[pen[0]]; pens.push([...c.map((v) => +v.toFixed(1)), 'of ' + pen.length, 'from ' + ins.size]); }
    out.pens = pens.sort((a, b) => +b[4].slice(5) - +a[4].slice(5));
    for (const k in cross) cross[k].at = Object.entries(cross[k].at).sort((a, b) => b[1] - a[1]).slice(0, 14).map((e) => cross[k].eg[e[0]] + ' x' + e[1]);
    out.runs = { grazes, spots: spots.length, runs: n, cross, caught: caught.length, caughtAt: caught.slice(0, 20), pens: out.pens, fell }; if (T.runs === 2) return out; }

  const walk = (a, feet, swim) => {
    const g = ghost(), dx = -Math.cos(a), dz = -Math.sin(a), sx = cx - dx * (R + 1), sz = cz - dz * (R + 1), p = g.pos; p.set(sx, feet, sz);
    if (!swim && solid(sx, sz, feet)) return null;
    if (swim) { g.grounded = true; p.y = Math.max(zone.groundAt(sx, sz, 1e9), water - 1.25); if (p.y > water - 1) return null; }
    let inD = 0, deepest = 0, stall = 0, gone = 0, last = R + 1, cut = null, stood = false;
    const first = Math.min(...[0.4, 0.9, 1.5].map((h) => ahead(sx, p.y + h, sz, dx, dz, R + 1)));   /* how far off the first thing drawn is, on this line */
    for (let i = 0; i < 1400; i++) {
      if (!swim) { g.grounded = false; g.vel.y = 0; g.airT = 0; }
      g.vel.x = dx * SP; g.vel.z = dz * SP; const y0 = p.y; g.physics(dt);
      if (!swim) { if (p.y > y0 + 0.01) { stood = true; break; } p.y = y0; }   /* come onto a floor or the land's slope: it is stood on there, and no way in */
      const along = (p.x - sx) * dx + (p.z - sz) * dz, off = Math.abs((p.x - sx) * -dz + (p.z - sz) * dx), left = R + 1 - along;
      if ([0.5, 1.0, 1.5].some((h) => deep(p.x, p.y + h, p.z))) { inD += Math.max(0, last - left); deepest = Math.max(deepest, along - first); if (!cut) cut = rel(p.x, p.y, p.z); }
      if (last - left < SP * dt * 0.3) stall++; else stall = 0; last = left; gone = along;
      if (left <= 0.05 || stall > 25 || off > 2.5) break;
    }
    return { from: Math.round(a * 180 / Math.PI), feet: +(feet - (wet ? water : 0)).toFixed(1), first: +first.toFixed(2), stood, stopped: last <= 0.1 ? 'crossed' : +(gone + rad).toFixed(2), in: +inD.toFixed(2), ends: rel(p.x, p.y, p.z), cut };
  };
  { const hs = wet ? [water + 0.3, water + (yTop - water) * 0.4, water + (yTop - water) * 0.75] : [yBot + 0.1, yBot + (yTop - yBot) * 0.4, yBot + (yTop - yBot) * 0.75], rows = [];
    for (const h of hs) for (let i = 0; i < 8; i++) { const w = walk(i * Math.PI / 4 + 0.13, h, false); if (w) rows.push(w); }
    /* a walk is at fault where it went more than a body's width through what is drawn, or stopped well short of it */
    out.walks = rows.map((w) => ({ ...w, gap: w.stopped === 'crossed' ? null : +(w.first - w.stopped).toFixed(2) }));
    out.walkFaults = out.walks.filter((w) => w.in > 0.4 || (!w.stood && w.gap !== null && w.gap > 0.6)); }
  if (wet) { const rows = []; for (let i = 0; i < 16; i++) { const w = walk(i * Math.PI / 8 + 0.05, 0, true); if (w) rows.push({ ...w, gap: w.stopped === 'crossed' ? null : +(w.first - w.stopped).toFixed(2) }); }
    out.swims = rows; out.swimFaults = rows.filter((w) => w.in > 0.4 || (!w.stood && w.gap !== null && w.gap > 0.6)); }

  /* the drops */
  { const S = 0.5, rows = []; let air = 0, sunk = 0, shoved = 0, jitter = 0, n = 0; const at = { air: [], sunk: [], shoved: [], jitter: [] }, roof = { n: 0, held: 0, slid: 0, off: 0, through: 0, jitter: 0, at: [] };
    for (let z = cz - R; z <= cz + R + 1e-6; z += S) { let row = '';
      for (let x = cx - R; x <= cx + R + 1e-6; x += S) {
        if (Math.hypot(x - cx, z - cz) > R || land(x, z) >= SKY) { row += ' '; continue; }
        const t0 = topAt(x, z); if (t0 < (wet ? water + 0.15 : land(x, z) + 0.3)) { row += '.'; continue; }   /* only onto what stands */
        const g = ghost(), p = g.pos; p.set(x, t0 + 2.5, z); g.grounded = false; n++;
        for (let i = 0; i < 900 && !g.grounded; i++) g.physics(dt);
        for (let i = 0; i < 30; i++) g.physics(dt);
        /* does it lie still? (Session 3520) A second and it has not moved a hand: if it has, four seconds more for a long slide to end, and asked again, five times */
        const still = () => { const a = [p.x, p.y, p.z]; for (let i = 0; i < 60; i++) g.physics(dt); return Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) < 0.08; };
        let jit = !still(); for (let k = 0; jit && k < 5; k++) { for (let i = 0; i < 240; i++) g.physics(dt); jit = !still(); }   /* a slide down sixty metres of scarp takes ten seconds and does end */
        if (jit) { jitter++; at.jitter.push(rel(x, p.y, z)); }
        /* it stands by its edge, not its middle: something is drawn at its feet within half a metre (Session 3748; a ledge's lip is no fault) */
        const held = (p) => { for (let k = 0; k < 8; k++) for (const e of [0.25, 0.5]) { const x = p.x + Math.cos(k * Math.PI / 4) * e, z = p.z + Math.sin(k * Math.PI / 4) * e; if (Math.max(land(x, z), p.y + 0.4 - vert(x, p.y + 0.4, z, -1).d) > p.y - 0.35) return true; } return false; };
        const t1 = topAt(p.x, p.z), moved = Math.hypot(p.x - x, p.z - z), floorY = Math.max(t1, wet ? water - 1.25 : -1e9);
        if (p.y > floorY + 0.35 && !held(p)) { air++; row += 'A'; at.air.push([...rel(x, p.y, z), +(p.y - floorY).toFixed(2), 'rests', +(p.x - cx).toFixed(1), +(p.z - cz).toFixed(1)]); }
        else if (p.y < t1 - 0.5 && [0.5, 1.0, 1.5].some((h) => deep(p.x, p.y + h, p.z))) { sunk++; row += 'U'; at.sunk.push([...rel(x, p.y, z), +(t1 - p.y).toFixed(2), 'rests', +(p.x - cx).toFixed(1), +(p.z - cz).toFixed(1)]); }
        else if (moved > 0.45) { shoved++; row += jit ? 'J' : '>'; at.shoved.push([...rel(x, t0, z), +moved.toFixed(2)]); }
        else row += jit ? 'J' : '#';
        /* a roof (`high`: what stands so far over the land): one who lands on it is held where they landed, slides and stays up, is put off onto the ground, or goes through it where they landed (`at`: where, and how far they fell) */
        if (T.high && t0 >= land(x, z) + T.high) { const fell = t0 - p.y; roof.n++; if (jit) roof.jitter++; else if (moved <= 0.45 && fell > 0.8) { roof.through++; roof.at.push([+(x - cx).toFixed(1), +t0.toFixed(1), +(z - cz).toFixed(1), +fell.toFixed(1)]); } else if (moved <= 0.45) roof.held++; else if (p.y >= land(p.x, p.z) + T.high - 0.8) roof.slid++; else roof.off++; }
      } rows.push(row); }
    const pickN = (a, k = 8) => { const o = []; for (let i = 0; i < k && a.length; i++) o.push(a[Math.floor(i * a.length / k)]); return o; };
    out.drops = { n, air, sunk, shoved, jitter, jitterAt: pickN(at.jitter), roof: T.high ? roof : undefined, airAt: pickN(at.air), sunkAt: pickN(at.sunk), shovedAt: pickN(at.shoved) }; if (T.maps) out.dropMap = rows; }
  return out;
}

const args = process.argv.slice(2), maps = args.includes('--maps'), json = args.includes('--json'), table = args.includes('--table'), at = (args.find((a) => a.startsWith('--at=')) || '').slice(5), only = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const ids = args.filter((a) => !a.startsWith('--'));
const list = at ? at.split(';').map((a) => [at.includes(';') ? 'at ' + a : 'at', (([zone, x, z, r]) => ({ jump: zone === 'vale' ? null : zone, go: at.includes(';'), x: +x, z: +z, r: +r || 10 }))(a.split(','))]) : (ids.length ? ids : Object.keys(THINGS).filter((id) => id.startsWith(only))).map((id) => [id, THINGS[id]]);
if (list.some(([, t]) => !t)) { console.log('known: ' + Object.keys(THINGS).join(' ')); process.exit(1); }
if (process.argv[1] && process.argv[1].endsWith('solid.mjs')) {
  const game = await open(); let bad = 0;
  try {
    await game.title(); await game.page.evaluate(() => { G.noDraw = true; G.quick(); });
    if (table) console.log('thing           \tthrough\tunseen\twalks\tswims\tair\tsunk\tshoved\tjitter\tdrops');
    for (const [id, T] of list) {
      const r = await game.page.evaluate(probe, { ...T, maps, runs: args.includes('--runs') ? (args.includes('--just') ? 2 : 1) : 0 });
      if (json) { console.log(JSON.stringify({ id, ...r })); continue; }
      if (r.runs && !table) { const q = r.runs; console.log(`\n== ${id}: runs ${q.runs} from ${q.spots} places; ${q.grazes} grazes; caught in ${q.caught}` + (q.caught ? ': ' + q.caughtAt.map((p) => p.join(' ')).join(' | ') : '')); if (q.pens.length) console.log('       pens ' + q.pens.map((p) => p.join(' ')).join(' | ')); if (q.fell.length) console.log('       fell under the land from ' + q.fell.slice(0, 12).map((p) => p.join(' ')).join(' | ')); for (const [k, c] of Object.entries(q.cross)) console.log(`       through ${k} ${c.n}: ${c.at.join(' | ')}`); if (!r.scan) continue; }
      if (table) { console.log(r.err ? `${id}: ${r.err}` : [id.padEnd(16), r.scan.through, r.scan.unseen, r.walkFaults.length + '/' + r.walks.length, r.swims ? r.swimFaults.length + '/' + r.swims.length : '-', r.drops.air, r.drops.sunk, r.drops.shoved, r.drops.jitter, r.drops.n].join('\t') + (r.drops.roof ? '\troof: ' + JSON.stringify({ ...r.drops.roof, at: undefined }) : '')); continue; }
      if (r.err) { console.log(`\n== ${id}: ${r.err}`); bad++; continue; }
      const s = r.scan, d = r.drops, wf = r.walkFaults.length, sf = (r.swimFaults || []).length;
      console.log(`\n== ${id}  ${r.zone} (${r.at})  top ${r.top}, bed ${r.bed}, water ${r.water}  drawn: ${Object.entries(r.drawn).map(([k, n]) => k + ' ' + n).join(', ') || 'nothing built'}`);
      console.log(`scan   ${s.agree} cells agree; THROUGH (drawn, not solid) ${s.through}; UNSEEN (solid, not drawn) ${s.unseen}`);
      if (s.through) console.log('       through at ' + s.throughAt.map((p) => p.join(' ')).join(' | '));
      if (s.unseen) console.log('       unseen at  ' + s.unseenAt.map((p) => p.join(' ')).join(' | '));
      console.log(`walks  ${r.walks.length} made, ${wf} at fault` + (wf ? ':' : ''));
      for (const w of r.walkFaults) console.log(`       from ${w.from}° at ${w.feet} m: first drawn at ${w.first}, ` + (w.stopped === 'crossed' ? 'crossed the whole of it' : `stopped at ${w.stopped}`) + `, ${w.in} m inside what is drawn` + (w.cut ? ` (from ${w.cut.join(' ')})` : ''));
      if (r.swims) { console.log(`swims  ${r.swims.length} made, ${sf} at fault` + (sf ? ':' : '')); for (const w of r.swimFaults) console.log(`       from ${w.from}°: first drawn at ${w.first}, ` + (w.stopped === 'crossed' ? 'crossed the whole of it' : `stopped at ${w.stopped}`) + `, ${w.in} m inside what is drawn, ends ${w.ends.join(' ')}`); }
      console.log(`drops  ${d.n} made: AIR ${d.air}, SUNK ${d.sunk}, SHOVED ${d.shoved}, never still ${d.jitter}` + (d.roof ? `; on its roof ${d.roof.n}: held ${d.roof.held}, slid and stayed up ${d.roof.slid}, put off ${d.roof.off}, through ${d.roof.through}, never still ${d.roof.jitter}` : ''));
      if (d.jitter) console.log('       never still at ' + d.jitterAt.map((p) => p.join(' ')).join(' | '));
      if (d.air) console.log('       air at    ' + d.airAt.map((p) => p.join(' ')).join(' | '));
      if (d.sunk) console.log('       sunk at   ' + d.sunkAt.map((p) => p.join(' ')).join(' | '));
      if (d.shoved) console.log('       shoved at ' + d.shovedAt.map((p) => p.join(' ')).join(' | '));
      if (maps) { for (const m of r.maps) { console.log(`\n  level ${m.y} m  (# both, : land, D drawn and not solid, S solid and not drawn)`); for (const row of m.rows) if (/[#DS:]/.test(row)) console.log('  ' + row); }
        console.log('\n  drops  (# stood, A on air, U inside, > thrown aside)'); for (const row of r.dropMap) if (/[#AU>]/.test(row)) console.log('  ' + row); }
    }
  } catch (e) { console.log('failed: ' + ((e && e.stack) || e)); bad++; } finally { await game.close(); }
  process.exit(bad ? 1 : 0);
}
