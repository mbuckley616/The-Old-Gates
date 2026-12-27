/* The Gilded Coast, piece 10: who is aboard the ships, and what each of them does (Session 3750). Read by coast-ships-crew.js, whose head
   says how. Nobody has a name or a line, and nobody can be hurt.
     look      a name of coast-folk-body.js            at     [from, to]: the hours they are there; none, always
     off       seconds they are ahead of the others who do the same round
     round     what they do, over and over: a list of
                 ['stay', secs, does, [x, z], yaw]     at a place (the first gives the floor's height too: [x, z, y])
                 ['walk', [[x, z], ...], speed, load]  from where they are, by these places. `load`: what is on the shoulder
                 ['up', line], ['down', line]          the rigging: a line of the ship's own (coast-ships-climb.js)
                 ['wait', until]                       where they are, until that second of the round
   All in the ship's own space, her bow to -z. The trader's men, who go ashore, are in it too: she only rocks */
const PI = Math.PI, W = PI / 2, E = -PI / 2, S = PI, N = 0;
export const LINES = 5, GAP = 2.7, LOAD = 80;   /* the trader's: how many men, the seconds between two, and a whole turn from the quay to the hold and back */

/* from the sacks on the pier, up the gangway, forward past the hatch and down her stair, to a place in the hold */
const IN = [[9.4, 1.6], [9.0, 0.55], [4.6, 0.55], [3.3, 0.5], [1.9, 0.3], [1.86, -5.0], [1.2, -5.7], [0, -5.7], [0, -4.6], [0, -0.75]];
const back = (P) => P.slice().reverse();
const drop = [[-1.5, 2.7], [1.45, 2.6], [-1.55, 1.7], [1.5, 1.55], [-1.5, 0.5]];
const carrier = (i) => { const p = drop[i], via = [[p[0] * 0.6, 0.35]]; return { look: ['docker1', 'docker2', 'sailor3', 'porter1', 'porter2'][i], at: [6.8, 18.2], round: [
  ['stay', 0.2 + i * GAP, 'arms', [10.6 + 0.1 * (i % 2), 2.0 + i * 0.85, 2.79], N + 0.4], ['walk', [[10.1, 1.9]], 1.1], ['stay', 1.6, 'heave', [10.1, 1.9], W * 0.2], ['walk', [...IN, ...via, p], 1.12, 'sack'], ['stay', 1.6, 'heave', p, p[0] > 0 ? E : W], ['wait', 42 + (LINES - 1 - i) * GAP], ['walk', [...via, ...back(IN), [10.0, 1.4], [10.6 + 0.1 * (i % 2), 2.0 + i * 0.85]], 1.3], ['wait', LOAD]] }; };

/* the Crown's hands: one goes up the main rigging on one side while the other is at the deck, and they change about */
const hand = (look, e, off) => ({ look, off, round: [
  ['stay', 17, 'scrub', [e * 1.35, 0.3, 1.9], e > 0 ? E : W], ['walk', [[e * 1.6, 2.2], [e * 2.05, 3.67]], 1.1], ['up', e > 0 ? 3 : 2], ['stay', 20, 'furl', null, e > 0 ? 0.35 : -0.35], ['down', e > 0 ? 3 : 2],
  ['walk', [[e * 1.55, 2.0], [e * 1.5, -5.6]], 1.1], ['stay', 15, 'haul', [e * 1.5, -5.6], N], ['walk', [[e * 1.4, 0.3]], 1.1]] });

export const CREWS = {
  patrol: [
    { look: 'sailor4', round: [['stay', 60, 'helm', [0, 11.24, 3.3], N]] },
    { look: 'sailor1', watch: true, round: [['stay', 60, 'shade', [0.36, -7.2, 12.6], N]] },
    hand('sailor2', 1, 0), hand('sailor5', -1, 49),
    { look: 'oldsailor2', lie: 0.34, round: [['stay', 60, 'sleep', [-1.62, -9.4, 1.9], S]] },
  ],
  trader: [
    ...Array.from({ length: LINES }, (_, i) => carrier(i)),
    { look: 'watchman', at: [19.2, 6.2], lantern: true, round: [['stay', 9, 'look', [3.6, 1.5, 3.2], E], ['walk', [[1.9, 0.6], [1.86, -5.4]], 0.8], ['stay', 6, null, [1.86, -5.4], N], ['walk', [[1.2, -5.8], [-1.2, -5.8], [-1.8, -5.0], [-1.8, 0.4]], 0.8], ['stay', 7, null, [-1.8, 0.4], W], ['walk', [[-1.6, 2.6], [1.2, 3.2], [3.6, 1.5]], 0.8]] },
  ],
  fisher: [{ look: 'angler1', at: [7.4, 19], seat: 0.43, round: [['stay', 60, 'mend', [0.35, -3.9, 0.75], S]] }],
  off: [['angler2', -1.05, 0], ['boatman2', 0.45, 1.1]].map(([look, z, off]) => ({ look, off, at: 'net', round: [['stay', 60, 'net', [-1.3, z, 0.75], W]] })),
  barge: [{ look: 'boatman1', round: [['stay', 60, 'tiller', [0.42, 9.75, 0.72], N]] }],
};
/* the fishing boat's net is over the side at dawn and again at dusk */
export const NET = [[4.8, 8.6], [16.8, 20.6]];
