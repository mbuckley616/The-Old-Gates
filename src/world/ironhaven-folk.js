/* Ironhaven, the townsfolk: unnamed, each with a home, a trade and a day (Session 3566; laid out empty by Session 3580): ninety-nine laid
   by hand in the plan, and since Session 3768 some four hundred more who fill its streets (`ironhaven-folk-more.js`; `-city.js` steps them).
   His A on question 4 of docs/regions/ironhaven.md, 24 Dec 2026: about sixty who walk about and nod but say nothing.
   This file is the piece's row. Who they are and where they go is `ironhaven-folk-plan.js`; the streets joined up and the ways over
   them, `-ways.js`; their bodies, `-body.js`; and what steps them, `-crowd.js`, loaded after the city is built, because a person is an
   actor and the land's modules are read before the actors'. Nobody here can be hurt, says a word or is saved: where each is comes off the
   hour. `G.ironfolk` is the crowd; `G.ironfolk.on = false` puts them all away, for a check or a clock */
import { G } from '../game/ctx.js';
import { findDay } from '../render/weather.js';
import './ironhaven-sellers.js';   /* what the stalls and shops sell (Session 3798) */

export const FOLK = {
  id: 'folk', order: 13,
  build(g, zone) {
    const made = { crowd: null, ready: null }; let m = null, asked = false, done;
    /* made when the city stands, a step at a time (Session 3886); or, where its file has not come by then, as it comes, or as one arrives.
       It asks the land and what is solid where each of them may stand: never while another region is the one loaded */
    made.raise = function* () { asked = true; if (!m || made.crowd) return; const F = new m.Ironfolk(G.builtOf.ironhaven, zone, true); for (const _ of F.making) yield; made.crowd = G.ironfolk = F; G.actors.push(F); done(); };
    const now = () => { for (const _ of made.raise()); };
    made.ready = Promise.resolve().then(() => import('./ironhaven-folk-city.js')).then((c) => { m = c; const p = new Promise((ok) => { done = ok; }); if (asked) { if (G.region === 'ironhaven') now(); else G.on('region', (id) => { if (id === 'ironhaven') now(); }); } return p; }).catch((e) => { console.error('ironhaven folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });
    return made;
  },
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-people': { name: 'Ironhaven’s market, with its people', what: 'Mid-morning in the market of Low Town, the working town inside the city’s great gate, with the people who live there about their day: stallholders behind their counters, people buying, two old ones sitting on the steps of the market cross, porters, a child with its mother. Each of the townsfolk has a house, a trade and a day of their own. They nod as you pass, let you by, and start if you draw a sword beside them. None of them speaks or can be hurt.',
        hour: 9.75, zone: 'ironhaven', say: 'Walk through the market, then follow somebody home.', at: facing(-76, -113.5, -76, -130), setup },
      'ironhaven-evening': { name: 'Ironhaven’s inn, at dusk', what: 'Dusk in the street before the inn in Low Town. The day’s work is over: people are walking in from the quays and the forges, some stand talking at the inn’s door with the lamps lit, and one by one they go in or go home. Wait until eleven and the street is all but empty.',
        hour: 17.7, zone: 'ironhaven', say: 'Stand and watch the street.', at: facing(46.5, -94.2, 62, -98), setup },
      'ironhaven-noon': { name: 'Ironhaven’s great street, at midday', what: 'Just before one in the King’s Way, the great street that climbs from the city’s gate to the statue. Porters push barrows, clerks hurry by with papers, women carry baskets and trays, apprentices run errands, and people stand talking at the doors. Up at the top, on the steps round the square, they sit and eat.',
        hour: 12.6, zone: 'ironhaven', say: 'Walk up the street to the statue.', at: [0, -112, 0], setup },
      'ironhaven-nine': { name: 'Ironhaven’s great street, at nine in the evening', what: 'Nine in the evening in the King’s Way, with the lamps lit. Couples walk under them, a tavern is letting out, somebody is late with a barrow. By midnight only a few are left, each with a reason.',
        hour: 20.8, zone: 'ironhaven', say: 'Walk up the street under the lamps.', at: [0, -112, 0], setup },
      'ironhaven-wet': { name: 'Ironhaven’s great street, in the rain', what: 'Ten in the morning in the King’s Way, and raining. Far fewer are out than on a dry day; those who are walk fast with their cloaks held to, and some wait under cover for it to stop.',
        hour: 10, zone: 'ironhaven', say: 'Walk up the street in the rain.', at: [0, -112, 0], setup() { setup(); S.w.day = findDay('rain', 10); } },
    };
  },
};
