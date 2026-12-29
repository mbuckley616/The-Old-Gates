// Hearthwick's street (Session 3980): the numbers its people and its things share. Who, where and when; every one a first guess.
// A person is [their house, what they look like (`LOOKS`, world/ironhaven-folk-body.js), their day, more]; a day is [the hour they are to be there, the place, what they do].
//   `only`   the towns they are in, of 'before', 'sell' and 'keep' (game/wick.js); without it, all three
//   `loaded` what they carry is on them only on the way to these; back again their hands are empty
//   `round`  who goes round with the light: his stops are put in as the town is known (wickstreet-crowd.js)
export const STALL = { x: 342.5, z: 395.6, yaw: 0.12 };
const at = (lx, lz) => { const s = Math.sin(STALL.yaw), c = Math.cos(STALL.yaw); return { x: STALL.x + lx * c + lz * s, z: STALL.z - lx * s + lz * c }; }, pt = (q) => [q.x, q.z];
/* the coat at the end of Godric's rail (world/godric.js leaves it off): where it hangs, and who takes it down */
export const RAIL = { ...at(1.26, 0.45), up: 1.95, yaw: STALL.yaw };
/* the washing lines, by the two houses west of the brook, and the fence with a gate before the nearer: the lane goes through it */
export const LINES = [[279, 359.4, 285.4, 361.2], [258.6, 351.6, 264.6, 354.4]];
export const FENCE = { z: 356.8, xs: [[269.6, 272.5], [274.9, 280.8]], hang: 274.9 };

/* the ways: the road is put in from the land's own line (wickstreet-crowd.js) but for the ford, which is gone round by the bridge */
export const FORD = [290, 306];
export const WAYS = [
  ['the bridge', [[290, 376.1], [293.4, 371], [304.2, 371], [306, 374.5], [306, 381.6]], 0.6],
  ['to the west house', [[268.5, 365.5], [272, 358.5], [273.7, 356.8], [275.8, 354.9]], 0.6], ['to the far one', [[250, 353.5], [253.5, 347.6]], 0.6], ['to the third', [[266, 364], [262, 369.6]], 0.6],
  ['between them', [[269.5, 362.5], [276, 361.6], [282, 362.4]], 0.5],
  ['to the mill', [[331, 389.5], [326, 396.3], [313, 399], [307.5, 409], [305.5, 417]], 0.8], ['to the house by the trader', [[326, 396.3], [319.7, 398.6]], 0.5],
  ['the yard', [[356, 389], [356, 382.5], [356, 373]], 1.4], ['by the well', [[356, 373], [354, 366], [353.3, 361.4]], 0.6],
  ['before the inn', [[341.4, 388], [341.4, 380.2]], 0.8], ['along its front', [[331, 379.4], [345.8, 379.4]], 0.5],
  ['north side', [[392, 390.5], [392, 381.8]], 0.5], ['south side', [[392, 390.5], [391.4, 399.4]], 0.5], ['by the cross', [[353, 389.5], [346.4, 392.8], [338, 393.6]], 0.8],
];
const lane = at(2.3, -2.2);
export const PLACES = {
  stall: { ...at(-0.2, -0.12), yaw: STALL.yaw, ground: true, clear: 3, via: [pt(at(1.9, -0.1)), pt(lane)] }, buy: { ...at(-0.55, -2.0), yaw: STALL.yaw + Math.PI },
  coat: { ...at(1.86, 0.62), yaw: STALL.yaw - 0.25, clear: 1.4, via: [pt(lane)] },
  well: { x: 353.6, z: 361.2, to: [355.5, 361.5] }, counter: { x: 333.7, z: 396.2, to: [333.9, 398] },
  mill: { x: 304.4, z: 422.2, to: [302, 424], via: [[305.5, 418]] }, millback: { x: 305.6, z: 419.5, yaw: 0.6 },
  bridge: { x: 299.6, z: 370.62, yaw: 0, y: 'deck' }, line: { x: 280.6, z: 360.9, to: [280.2, 359.5] }, line2: { x: 261, z: 353.9, to: [261.5, 352.6] },
  ford: { x: 289.2, z: 374.4, to: [296, 374.6] }, wash4: { x: 264.6, z: 366.6, yaw: 2.2 },
  gate: { x: 275.75, z: 357.35, yaw: Math.PI / 2, via: [[274.2, 358.4]] },
  bench: { x: 347.0, z: 397.6, yaw: 0.4, seat: 0.475, clear: 0.8, via: [[346.55, 396.55]] },
  yarddoor: {}, yarddoor2: {},   /* by the inn's yard door, from the inn's own numbers */
};
const from = (a, b, every, legs) => { const L = []; for (let h = a; h < b; h += every) for (const [d, p, does] of legs) L.push([h + d, p, does]); return L; };
export const PEOPLE = [
  /* behind the stall by the cross, all day */
  ['c2', 'goodwife3', [[7.4, 'stall', 'wick_sell'], [17.4, 'home']], { tag: 'seller' }],
  /* water, on a yoke, from the well to the trader's counter and back */
  ['c3', 'porter2', [...from(7.6, 16.4, 1.1, [[0, 'well', 'look'], [0.55, 'counter', 'arms']]), [17.2, 'home']], { carry: 'yoke', dwell: 0.12 }],
  /* sacks to the inn: flour, when the mill turns; whatever the trader has, when it does not. Late, he is out of doors */
  ['c1', 'groom2', [...from(8.2, 16, 1.7, [[0, 'mill', 'lift'], [0.85, 'yarddoor', 'arms']]), [18.4, 'home'], [20.1, 'yarddoor2', 'talk'], [23.3, 'home']], { carry: 'sack', dwell: 0.15, only: ['sell'], loaded: ['yarddoor'] }],
  ['c1', 'groom2', [...from(8.2, 16, 1.4, [[0, 'counter', 'lift'], [0.7, 'yarddoor', 'arms']]), [18.4, 'home'], [20.1, 'yarddoor2', 'talk'], [23.3, 'home']], { carry: 'sack', dwell: 0.15, only: ['before'], loaded: ['yarddoor'] }],
  ['c1', 'groom2', [...from(8.2, 16, 1.4, [[0, 'counter', 'lift'], [0.7, 'yarddoor', 'arms']]), [18.4, 'home'], [20.4, 'bridge', 'wick_rail'], [23.1, 'home']], { carry: 'sack', dwell: 0.15, only: ['keep'], loaded: ['yarddoor'] }],
  /* a basket, from the far house to the stall at noon; the washing on her way out and back */
  ['c5', 'goodwife2', [[8.4, 'line2', 'hang'], [9.7, 'home'], [12, 'buy', 'look'], [13.7, 'home'], [17.2, 'line2', 'hang'], [17.9, 'home']], { carry: 'basket', dwell: 0.2 }],
  /* and water from the ford to the houses west of it */
  ['c4', 'washer2', [...from(8.1, 11, 1, [[0, 'line', 'hang'], [0.5, 'ford', 'look']]), ...from(11.2, 16.4, 1, [[0, 'ford', 'look'], [0.5, 'wash4', 'arms']]), [17.1, 'line', 'hang'], [18, 'home']], { carry: 'yoke', dwell: 0.14 }],
  ['c7', 'girl', [[8.8, 'gate', 'wick_gate'], [12.9, 'home'], [13.8, 'gate', 'wick_gate'], [17.3, 'home']], { child: true, tag: 'child' }],
  /* one of Godric's coats, held up against himself, and hung back */
  ['c6', 'townsman2', [[10.3, 'coat', 'wick_coat'], [15.4, 'home']], { only: ['sell'], tag: 'coat' }],
  /* who lights the lights, and has a dog. The rest of his day is a bench */
  ['c3', 'oldman2', [[11.2, 'bench', 'sit'], [15.6, 'home'], ['round'], [19.4, 'yarddoor', 'talk'], [23.2, 'home']], { round: ['before', 'sell'], carry: 'wick_pole', dwell: 0.03, quick: 1.3 }],
  ['c3', 'oldman2', [[11.2, 'bench', 'sit'], [15.6, 'home'], ['round'], [19.4, 'yarddoor', 'arms'], [23.2, 'home']], { round: ['keep'], carry: 'wick_pole', dwell: 0.03, quick: 1.3 }],
];
/* a door that is not a wall: [the house, its hours open] */
export const OPEN = [['c4', [[7.2, 8.6], [12, 13.4], [16.9, 17.7]]], ['c5', [[8.2, 9.8], [16.8, 18]]]];
