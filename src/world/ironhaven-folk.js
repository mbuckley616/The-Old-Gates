/* Ironhaven, the townsfolk: ninety-eight, unnamed, each with a home, a trade and a day (Session 3566; laid out empty by Session 3580).
   His A on question 4 of docs/regions/ironhaven.md, 24 Dec 2026: about sixty who walk about and nod but say nothing.
   This file is the piece's row. Who they are and where they go is `ironhaven-folk-plan.js`; the streets joined up and the ways over
   them, `-ways.js`; their bodies, `-body.js`; and what steps them, `-crowd.js`, loaded after the city is built, because a person is an
   actor and the land's modules are read before the actors'. Nobody here can be hurt, says a word or is saved: where each is comes off the
   hour. `G.ironfolk` is the crowd; `G.ironfolk.on = false` puts them all away, for a check or a clock */
import { G } from '../game/ctx.js';

export const FOLK = {
  id: 'folk', order: 13,
  build(g, zone) {
    const made = { crowd: null, ready: null };
    made.ready = Promise.resolve().then(() => import('./ironhaven-folk-crowd.js')).then((m) => { made.crowd = G.ironfolk = new m.Townsfolk(G.builtOf.ironhaven, zone); G.actors.push(made.crowd); }).catch((e) => { console.error('ironhaven folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });
    return made;
  },
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-people': { name: 'Ironhaven’s market, with its people', what: 'Mid-morning in the market of Low Town, the working town inside the city’s great gate, with the people who live there about their day: stallholders behind their counters, people buying, two old ones sitting on the steps of the market cross, porters, a child with its mother. There are ninety-eight townsfolk in the whole city, each with a house, a trade and a day of their own. They nod as you pass, let you by, and start if you draw a sword beside them. None of them speaks or can be hurt.',
        hour: 9.75, zone: 'ironhaven', say: 'Walk through the market, then follow somebody home.', at: facing(-76, -113.5, -76, -130), setup },
      'ironhaven-evening': { name: 'Ironhaven’s inn, at dusk', what: 'Dusk in the street before the inn in Low Town. The day’s work is over: people are walking in from the quays and the forges, some stand talking at the inn’s door with the lamps lit, and one by one they go in or go home. Wait an hour or two and the street is all but empty.',
        hour: 17.7, zone: 'ironhaven', say: 'Stand and watch the street.', at: facing(46.5, -94.2, 62, -98), setup },
    };
  },
};
