/* What is sold at Hearthwick (Session 3798; game/sellers.js says what a row holds). One trader, at the shuttered counter by the road: casks,
   crates and a bolt of cloth on it. The horses are sold by their own notice (game/horses.js) */
import { G } from '../game/ctx.js';
import { across, addSellers } from '../game/sellers.js';
import { breadAt } from '../game/wick.js';

addSellers('hearthwick', [
  { id: 'wick-trader', name: 'The Trader', title: 'Hearthwick', sells: ['arrows', 'torch', 'rope', 'lamp_oil', 'lockpick', 'cloth', 'check_cloak', 'bread', 'apple'], asks: breadAt },   /* takes anything; and what bread costs is by the mill's wheel (game/wick.js; Session 3901) */
], (add) => {
  if (G.zone !== 'deepwood' || !G.wick) return; const h = G.sky.hour;
  for (const w of G.wick) {
    if (w.inside) continue; const D = w.o.day; if (!w.trades) w.trades = D.some((d) => d[1] === 'trader') ? 1 : -1; if (w.trades < 0) continue;
    let k = D.length - 1; for (let j = 0; j < D.length; j++) if (D[j][0] <= h) k = j; if (D[k][1] === 'trader' && w.place(h).there) add('wick-trader', across(w), 2.9);
  }
});
