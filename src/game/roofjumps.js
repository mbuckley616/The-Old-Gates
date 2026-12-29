// Three high places that nobody could stand on until Session 4085 (world/tops.js): each with the glide and the great jump, so that one can go up, come down on something else and see that it holds.
import { S } from './state.js';

const flier = (seasoned) => () => { seasoned(); S.c.leap = S.c.glide = S.c.swift = true; S.c.bonus.mp = 160; };
export const roofJumps = ({ facing, seasoned }) => ({
  'roof-inn': { name: 'Roofs: on top of Ashenmoor’s inn', hour: 11, at: facing(-61.2, 175.5, -110, 178), y: 18.43, pitch: 0.2,
    what: 'A clear morning on the ridge of the inn’s roof, in the middle of the village. Walk along it and down its side, jump, and glide to the round tower or to any other roof: every one of them holds you now, where you were pushed off by nothing you could see',
    say: 'Every roof here holds you. Jump to another.', setup: flier(seasoned) },
  'roof-gate': { name: 'Roofs: on top of the Old Gate', hour: 11, at: [60, -440, Math.PI], y: 121.9, pitch: 0.24,
    what: 'A clear morning on top of the Old Gate’s front, over a hundred metres above its road, looking out over the whole vale. It had no top before, and two deep pits behind it. Walk back over it to the cliff, then run off the front and glide',
    say: 'The gate has a top now. Run off the front and glide.', setup: flier(seasoned) },
  'roof-town': { name: 'Roofs: a chimney in Ironhaven', zone: 'ironhaven', hour: 11, at: facing(75.9, -108.1, 40, -90), y: 243.32, pitch: 0.2,
    what: 'A clear morning on top of a chimney in Ironhaven, over the roofs just inside the city wall. Jump to the roofs, to the wall’s stone teeth and the tops of its towers: all of them hold you now',
    say: 'Jump to any roof, tower or wall top. They all hold.', setup: flier(seasoned) },
});
