// The times of an old stone's two moments (fx/awaken.js, which hands them on; core/stonesounds.js and core/chant.js keep time with them). It imports nothing,
// so that the page of sounds (index.html?sounds; Session 3864) can play a stone without the world.
export const LASTS = { reveal: 3.7, gift: 3.9 }, HOLD = 2.95, BEAT = { reveal: 2.2, gift: 2.4 };
/* the gift of a stone, slower where it counts (Session 3848; Michael, 28 Dec 2026: "make the 'downloading' of the power just a bit longer"). Everything below is
   written in the moment's own time, as it first was. Between `from` and `to` seconds, while the light runs back out of the land and into you, that time goes slower,
   in `steps` even pulls and not in one (core/chant.js ticks with them): the hand is on the stone 4.7 seconds in all, and it is over at 5.6.
   A gate's light (`lightInto`) keeps the old length where one may walk in it, as in the Wind gate's hall, whose own scene is cut to it;
   water's gate holds you as a stone does, and has the longer one (`long`; Session 3874) */
export const SLOW = { from: 1.6, to: 4.1, of: 0.8, steps: 5 };
export const LATE = SLOW.to - SLOW.from - SLOW.of;
