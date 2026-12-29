/* What is sold at Hearthwick (Session 3798; game/sellers.js says what a row holds). One trader, Godric, at the counter by the road (world/godric.js; Session 3962): casks,
   crates and a bolt of cloth on it. `talked`: his shop is asked for in his talk. The horses are sold by their own notice (game/horses.js) */
import { G } from '../game/ctx.js';
import { addSellers } from '../game/sellers.js';
import { breadAt, town } from '../game/wick.js';
import { across, TAKES } from '../game/sellers.js';
import { Rack } from './smithrack.js';

addSellers('hearthwick', [
  { id: 'wick-trader', name: 'Godric', title: 'Trader', talked: true, sells: ['arrows', 'torch', 'rope', 'lamp_oil', 'lockpick', 'cloth', 'check_cloak', 'bread', 'apple'], asks: breadAt },   /* takes anything; and what bread costs is by the mill's wheel (game/wick.js; Session 3901) */
  /* the smith (Session 4090; world/dunstan.js, and what hangs by the road is world/smithrack.js, which says what he has left) */
  { id: 'wick-smith', name: 'Dunstan', title: 'Smith', talked: true, sells: Rack.HAS, buys: TAKES.arms, asks: () => Rack.asks() },
  /* the stall by the market cross (Session 3980; world/wickstreet.js): roots and apples, and Godric's coats with them once the horses are sold */
  { id: 'wick-stall', name: 'Roots and Apples', title: 'At the Market Cross', look: 'roots and apples', sells: ['apple', 'turnips', 'onions'], buys: ['food', 'herb'] },
  { id: 'wick-stall-coats', name: 'Roots, Apples and Coats', title: 'At the Market Cross', look: 'roots, apples and coats', sells: ['apple', 'turnips', 'onions', 'striped_cloak', 'check_cloak'], buys: ['food', 'herb', 'cloak'] },
], (add) => { const f = G.godric && G.godric.atCounter(); if (f) add('wick-trader', f.pos, 2.9); const D = G.dunstan && G.dunstan.T.folk; if (D && G.zone === 'deepwood' && !G.dunstan.sells()) add('wick-smith', D.pos, 3.6); const S = G.wickstreet && G.wickstreet.crowd, c = S && S.on && G.zone === 'deepwood' ? S.seller : null; if (c && c.there && !c.hide && !(c.scared > 0)) add(town() === 'sell' ? 'wick-stall-coats' : 'wick-stall', across(c), 2.6); });
