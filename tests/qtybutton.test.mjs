// The quantity prompt's typed-amount button (Session 409): it read "Buy" on a sale too (the concept artist, drawing the
// counter on the parchment, 1 Oct). It now names the side, as the prompt's title does, and a typed amount sells.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); await g.settle('dunmore');

await page.evaluate(() => { forceTime(13); const S = WORLD.settle.get('dunmore'); worldState.crime = {};
  const h = S.houses.find(x => x.type === 'potion' && x.keeper) || S.houses.find(x => /weapon|armor|potion|misc/.test(x.type) && x.keeper);
  px = h.exitX; pz = h.exitZ; goToInterior(h); });
await page.waitForTimeout(4500); await g.hide();

const r = await page.evaluate(() => { forceTime(13); openShop(); gold = 5000; renderShop();
  const go = () => document.getElementById('qty-custom-go').textContent, title = () => document.getElementById('qty-title').textContent;
  const out = { open: shopOpen };
  // buy: the first stock row that opens the prompt
  const rows = [...document.querySelectorAll('#sh-stock .sh-row')];
  for (const row of rows) { if (!row.onclick) continue; row.onclick(); if (document.getElementById('qty-modal').style.display === 'flex') { out.buy = { title: title(), go: go() }; closeQtyModal(); break; } }
  // sell: a stack of 20 draughts in the bag, its row, a typed 5
  const it = { name: 'Test Draught', ico: '🧪', type: 'potion', qty: 20, heal: 20, price: 30 };
  BAG.push(it); renderShop(); const i = BAG.indexOf(it);
  openQtyModal(it, 'sell', i); out.sell = { title: title(), go: go() };
  const g0 = gold; document.getElementById('qty-custom').value = '5'; document.getElementById('qty-custom-go').click();
  out.sold = { left: it.qty, inBag: BAG.includes(it), gained: gold - g0 };
  openQtyModal(it, 'buy', -1); out.buyAgain = go(); closeQtyModal();
  // S2970 — a stack sold through the prompt keeps the counter's rules, as one piece sold on a click does
  const sellN = (item, n) => { BAG.push(item); renderShop(); const j = BAG.indexOf(item); const q0 = item.qty, g0 = gold, st = { ...(worldState.stats || {}) };
    openQtyModal(item, 'sell', j); const unit = _qtyCtx.unitPrice; qtyPick(n);
    return { unit, gained: gold - g0, left: BAG.includes(item) ? item.qty : 0, sold: (worldState.stats.sold || 0) - (st.sold || 0), goldIn: (worldState.stats.goldIn || 0) - (st.goldIn || 0), q0 }; };
  out.arrows = sellN({ name: 'Test Arrow', ico: '➶', type: 'ammo', qty: 6, buyPrice: 2, weight: .05 }, 6);
  const bl = bladeLicensed, pt = priorsTown;
  try {
    bladeLicensed = () => true; out.tithe = sellN({ name: 'Tithe Draught', ico: '🧪', type: 'potion', qty: 10, heal: 20, buyPrice: 100 }, 10); bladeLicensed = bl;
    priorsTown = () => true; out.salvage = sellN({ name: 'Test Ingot', ico: '🧱', type: 'misc', ingot: 3, qty: 4, buyPrice: 40, sellMult: .3, weight: 1, salvage: true }, 2);
    out.salvage.church = ((worldState.church || {}).notes || []).some(x => x.kind === 'sacrilege' && x.item === 'Test Ingot');
  } finally { bladeLicensed = bl; priorsTown = pt; }
  out.statsSold = out.tithe.sold;
  return out; });
console.log(JSON.stringify(r));
check('the shop is open', r.open, r);
check('buying, the prompt and its typed-amount button say Buy', !!r.buy && /^Buy /.test(r.buy.title) && r.buy.go === 'Buy', r.buy);
check('selling, they say Sell (the button said Buy)', /^Sell /.test(r.sell.title) && r.sell.go === 'Sell', r.sell);
check('a typed 5 on the Sell button sells five', r.sold.left === 15 && r.sold.gained > 0, r.sold);
check('opened again to buy, it says Buy again', r.buyAgain === 'Buy', r.buyAgain);
check('a stack worth no coin a piece is not taken for nothing (six arrows were sold for 0)', r.arrows.unit === 0 && r.arrows.left === 6 && r.arrows.gained === 0, r.arrows);
check('ten sold at once count ten in the tally, and the gold in', r.tithe.sold === 10 && r.tithe.goldIn === r.tithe.unit * 10, r.tithe);
check('under the Gate-Blade’s licence the Crown takes its twentieth of a stack', r.tithe.unit > 0 && r.tithe.gained === r.tithe.unit * 10 - Math.round(r.tithe.unit * 10 / 20), r.tithe);
check('gate salvage sold by the stack in a Prior’s town is taken for the Church, not paid for', r.salvage.gained === 0 && r.salvage.left === 0 && r.salvage.church, r.salvage);
// S2982 — the Renown sheet's Gold acquired counts every coin in: gold taken from a container, a purse won, a stake's winnings
const t = await page.evaluate(() => { closeShop(); const st = worldState.stats || (worldState.stats = {}); const in0 = st.goldIn || 0, g0 = gold;
  const c = { items: [{ name: 'Gold Coins', ico: '🪙', type: 'gold', value: 17 }] }; currentLootContainer = c; takeLootItem(0); currentLootContainer = null;
  const loot = (worldState.stats.goldIn || 0) - in0;
  const in1 = worldState.stats.goldIn; payPurse(30); const purse = worldState.stats.goldIn - in1;
  const in2 = worldState.stats.goldIn; placeStake(10, 'test'); const back = settleStake(true, 2); const stake = worldState.stats.goldIn - in2;
  const in3 = worldState.stats.goldIn; placeStake(10, 'test'); settleStake(false); const lost = worldState.stats.goldIn - in3;
  return { loot, purse, stake, back, lost, net: gold - g0 }; });
console.log(JSON.stringify(t));
check('gold taken from a container, a purse and a stake’s winnings count in Gold acquired (none did)', t.loot === 17 && t.purse === 30 && t.stake === 10 && t.back === 20 && t.lost === 0 && t.net === 17 + 30 + 10 - 10, t);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
