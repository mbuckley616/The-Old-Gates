/* What is sold at Hearthwick (Session 3798; game/sellers.js says what a row holds). One trader, Godric, at the counter by the road (world/godric.js; Session 3962): casks,
   crates and a bolt of cloth on it. `talked`: his shop is asked for in his talk. The horses are sold by their own notice (game/horses.js) */
import { G } from '../game/ctx.js';
import { addSellers } from '../game/sellers.js';
import { breadAt } from '../game/wick.js';

addSellers('hearthwick', [
  { id: 'wick-trader', name: 'Godric', title: 'Trader', talked: true, sells: ['arrows', 'torch', 'rope', 'lamp_oil', 'lockpick', 'cloth', 'check_cloak', 'bread', 'apple'], asks: breadAt },   /* takes anything; and what bread costs is by the mill's wheel (game/wick.js; Session 3901) */
], (add) => { const f = G.godric && G.godric.atCounter(); if (f) add('wick-trader', f.pos, 2.9); });
