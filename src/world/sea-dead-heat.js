/* What draws the drowned to you, and what puts them off (Session 4010; Michael, 29 Dec 2026: "potentially 5-10 all pulling at you at once if you're not careful"). `Shoal.heat` (world/sea-dead-fight.js), 0 to 1:
   at 0 two may have hold of you at once, at 1 ten. Numbers are a second of each thing, but `thrash`, a blow begun; `hit`, one that lands; and `off`, one of them thrown off.
     more    to stay where you are, to bleed (under half your health), to strike at nothing, and to hang limp in their hands
     fewer   to swim on, to hit what you strike at, to struggle, to throw one off, to be out of the water. First guesses, measured in the devlog */
export const HEAT = { stay: 0.035, blood: 0.03, thrash: 0.05, hit: 0.09, held: -0.06, off: 0.1, limp: 0.13, cool: 0.1 };
