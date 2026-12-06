// Cargo by the crate (Session 390; Michael's B on #88, built as A first). A harbour's factor sells his island's four goods
// at ×0.6 of their worth and buys any good (his own ×0.6, another island's ×1.4) less a tenth; a crate sold drops that
// quay's price 4%, a crate bought raises it 4%, and the gap closes by 30% a day. The Compact tithes a sale a tenth. With
// your ship at the harbour the crates go into her hold (40 / 60 / 90 by class, +25 a hold tier), else on your back.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const stop = g.keepAlive();

// Session 3070: the cargo's year moves grain and beef at the Gatelands' quays in Reaping, the month a game starts in, so the
// prices below are read in Thaw (day 168), which the year leaves alone, and the year has its own block at the end.
await page.evaluate(() => { window.THAW = 168 * 1440; });

// one port of each island
const ports = await page.evaluate(() => { const out = {}; const s = WORLD.siteAnywhere('dunmore');
  for (const p of WORLD.allPorts().sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))) { const n = WORLD.cargoNation(p); if (!out[n]) out[n] = p.id; }
  return out; });
check('a harbour on each island', ports.gatelands && ports.mark && ports.aurenne, ports);

const prices = await page.evaluate((ports) => { worldState.cargoMkt = {}; const t0 = worldState.gameTimeAbsMinutes; worldState.gameTimeAbsMinutes = THAW + t0 % 1440; try { const S = id => WORLD.siteAnywhere(id); const G = S(ports.gatelands), M = S(ports.mark), A = S(ports.aurenne);
  return { grainAskHome: WORLD.cargoAsk(G, 'grain'), ironAskMark: WORLD.cargoAsk(M, 'iron'), ironBidHome: WORLD.cargoBid(M, 'iron').net, ironBidGates: WORLD.cargoBid(G, 'iron'),
    grainBidAur: WORLD.cargoBid(A, 'grain'), grainBidMark: WORLD.cargoBid(M, 'grain') }; } finally { worldState.gameTimeAbsMinutes = t0; } }, ports);
console.log(JSON.stringify(prices));
check('at home a good is ×0.6 (grain 12, iron 24 in the Mark)', prices.grainAskHome === 12 && prices.ironAskMark === 24, prices);
check('abroad it is bought at ×1.4 less a tenth (iron in the Gatelands 50; grain in the Mark 25)', prices.ironBidGates.net === 50 && prices.ironBidGates.tithe === 0 && prices.grainBidMark.net === 25, prices);
check('the Compact tithes a sale a tenth (grain in Aurenne 25, tithe 3, paid 22)', prices.grainBidAur.raw === 25 && prices.grainBidAur.tithe === 3 && prices.grainBidAur.net === 22, prices);
check('at home the factor buys below his asking price, so a crate bought and sold at one quay loses', prices.ironBidHome < prices.ironAskMark, prices);

// a run on foot: silver from the Mark to the Gatelands
const run = await page.evaluate((ports) => { worldState.cargoMkt = {}; worldState.ship = null; const S = id => WORLD.siteAnywhere(id); const G = S(ports.gatelands), M = S(ports.mark);
  for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i].type === 'cargo') BAG.splice(i, 1);
  gold = 1000; const out = { asks: [], bids: [] };
  for (let i = 0; i < 3; i++) { out.asks.push(WORLD.cargoAsk(M, 'silver')); out.buyMsg = WORLD.cargoBuy(M, 'silver'); }
  out.spent = 1000 - gold; const it = BAG.find(b => b.type === 'cargo' && b.cargo === 'silver'); out.inBag = it ? it.qty : 0; out.weight = it ? itemWeight(it) : 0;
  out.notSold = WORLD.cargoBuy(G, 'silver');
  const g0 = gold; for (let i = 0; i < 3; i++) { out.bids.push(WORLD.cargoBid(G, 'silver').net); out.sellMsg = WORLD.cargoSell(G, 'silver'); }
  out.earned = gold - g0; out.left = BAG.some(b => b.type === 'cargo');
  out.after = WORLD.cargoBid(G, 'silver').net;
  worldState.gameTimeAbsMinutes = (worldState.gameTimeAbsMinutes || 0) + 1440; out.day1 = WORLD.cargoBid(G, 'silver').net;
  worldState.gameTimeAbsMinutes += 1440 * 9; out.day10 = WORLD.cargoBid(G, 'silver').net;
  return out; }, ports);
console.log(JSON.stringify(run));
check('three chests of silver in the Mark cost 57, 59, 62: each bought raises the price 4%', run.asks.join() === '57,59,62' && run.spent === 178 && run.inBag === 3 && run.weight === 24, run);
check('a factor sells only his own island’s goods', /not sold here/.test(run.notSold), run);
check('in the Gatelands they sell for 120, 115, 111: each sold drops the price 4%', run.bids.join() === '120,115,111' && run.earned === 346 && !run.left, run);
check('the run pays: 346 for 178', run.earned - run.spent === 168, run);
check('the price comes back: 106 after the sales, 110 a day later, 120 after ten', run.after === 106 && run.day1 === 110 && run.day10 === 120, run);

// the ship's hold, and what a counter makes of a crate
const hold = await page.evaluate((ports) => { worldState.cargoMkt = {}; const M = WORLD.siteAnywhere(ports.mark); const out = {};
  const keepMesh = WORLD.ship.mesh, kx = WORLD.ship.x, kz = WORLD.ship.z; worldState.ship = { cls: 'sloop', cargo: 0 };
  WORLD.ship.mesh = WORLD.ship.mesh || new THREE.Group(); WORLD.ship.x = M.x + 60; WORLD.ship.z = M.z;
  for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i].type === 'cargo') BAG.splice(i, 1);
  gold = 5000; out.cap = WORLD.holdCap();
  for (let i = 0; i < 6; i++) WORLD.cargoBuy(M, 'iron');
  out.hold = { ...worldState.ship.hold }; out.used = WORLD.holdUsed(); const b = BAG.find(x => x.type === 'cargo'); out.bag = b ? b.qty : 0;
  out.board = WORLD.cargoBoard(M);
  worldState.ship.cargo = 2; out.cap2 = WORLD.holdCap(); worldState.ship.cls = 'galleon'; out.capG = WORLD.holdCap();
  const g0 = gold; out.sell = WORLD.cargoSell(M, 'iron'); out.fromHold = worldState.ship.hold.iron;
  WORLD.ship.x = M.x + 400; out.away = WORLD.cargoBoard(M); out.sellAway = WORLD.cargoSell(M, 'iron'); out.holdAway = worldState.ship.hold.iron;
  out.sellRows = WORLD.cargoRows(M).map(r => r.label);
  // a shop counter refuses a crate
  const i = BAG.findIndex(x => x.type === 'cargo'); const g1 = gold; out.counterPrice = counterSellPrice(BAG[i]);
  if (i >= 0) { BAG[i].qty = 1; sellItem(i, out.counterPrice); } out.counterGold = gold - g1; out.counterMsg = document.getElementById('msg').textContent;
  WORLD.ship.mesh = keepMesh; WORLD.ship.x = kx; WORLD.ship.z = kz; worldState.ship = null;
  for (let k = BAG.length - 1; k >= 0; k--) if (BAG[k].type === 'cargo') BAG.splice(k, 1);
  return out; }, ports);
console.log(JSON.stringify(hold));
check('a sloop’s hold is 40: four crates of iron go aboard, the fifth and sixth on your back', hold.cap === 40 && hold.hold.iron === 4 && hold.used === 40 && hold.bag === 2, hold);
check('the board names the hold (40 of 40)', /hold: 40 of 40/.test(hold.board), hold.board);
check('two hold tiers make 90, a galleon with them 140', hold.cap2 === 90 && hold.capG === 140, hold);
check('with her at the harbour a sale comes out of the hold', hold.fromHold === 3, hold);
check('with her away the board says so and a sale comes off your back', /not at this harbour/.test(hold.away) && hold.holdAway === 3 && /Sold a crate of iron/.test(hold.sellAway), hold);
check('a shop counter takes no crate', hold.counterPrice === 0 && hold.counterGold === 0 && /factor/.test(hold.counterMsg), hold);

// S391 — prices that follow the world (B)
const world = await page.evaluate((ports) => { worldState.cargoMkt = {}; const t0 = worldState.gameTimeAbsMinutes; worldState.gameTimeAbsMinutes = THAW + t0 % 1440; try { const G = WORLD.siteAnywhere(ports.gatelands), A = WORLD.siteAnywhere(ports.aurenne); const out = {};
  const st = worldState.towns[G.id]; const keepFlags = { ...st.flags }, keepWar = worldState.war;
  const row = () => ({ grain: WORLD.cargoAsk(G, 'grain'), wool: WORLD.cargoAsk(G, 'wool'), ironBid: WORLD.cargoBid(G, 'iron').net, horse: WORLD.cargoAsk(G, 'horse'), ironAur: WORLD.cargoBid(A, 'iron').net, silverBid: WORLD.cargoBid(G, 'silver').net });
  out.calm = row();
  st.flags.sacked = worldState.gameTimeAbsMinutes || 1; out.sacked = row(); out.sackedBoard = WORLD.cargoBoard(G); delete st.flags.sacked;
  st.flags.occupied = worldState.gameTimeAbsMinutes || 1; out.occupied = row(); delete st.flags.occupied;
  worldState.war = { a: 'gatelands', b: 'mark', day: 0, resolved: 0, broken: 0, lost: 0 }; out.war = row(); out.warBoard = WORLD.cargoBoard(G); worldState.war = keepWar;
  const pir = { kind: 'pirate', x: G.x + 300, z: G.z, dead: false }; WORLD.others.push(pir); out.blockaded = WORLD.cargoBlockaded(G); out.blockade = row(); out.blockBoard = WORLD.cargoBoard(G);
  pir.x = G.x + 900; out.far = WORLD.cargoBlockaded(G); WORLD.others.splice(WORLD.others.indexOf(pir), 1);
  st.flags = keepFlags; out.after = row();
  // a horse goes only in a hold
  worldState.ship = null; gold = 1000; out.horseNoShip = WORLD.cargoBuy(G, 'horse'); out.horseGold = gold;
  return out; } finally { worldState.gameTimeAbsMinutes = t0; } }, ports);
console.log(JSON.stringify(world));
check('in calm a Gatelands port asks 12 for grain and 66 for a horse, and pays 50 for iron and 120 for silver', world.calm.grain === 12 && world.calm.horse === 66 && world.calm.ironBid === 50 && world.calm.silverBid === 120, world.calm);
check('sacked, it asks half again for grain (18) and pays it for iron (76); wool and silver unchanged; the board says why', world.sacked.grain === 18 && world.sacked.ironBid === 76 && world.sacked.wool === world.calm.wool && world.sacked.silverBid === 120 && /hard used/.test(world.sackedBoard), world);
check('occupied, the same', world.occupied.grain === 18 && world.occupied.ironBid === 76, world.occupied);
check('a war of the Gatelands and the Mark puts iron (66) and horses (86) up 30% there, not in Aurenne (45); the board says so', world.war.ironBid === 66 && world.war.horse === 86 && world.war.ironAur === world.calm.ironAur && world.war.grain === 12 && /The war/.test(world.warBoard), world);
check('black sails 300 units off double the premium on goods from abroad (silver 120 → 154, iron 50 → 65), not on home goods', world.blockaded && world.blockade.silverBid === 154 && world.blockade.ironBid === 65 && world.blockade.grain === 12 && /Black sails/.test(world.blockBoard), world);
check('at 900 units they are no blockade, and with the world calm again the prices are back', !world.far && JSON.stringify(world.after) === JSON.stringify(world.calm), world);
check('a horse is not sold to a rider without a ship', /goes in a ship/.test(world.horseNoShip) && world.horseGold === 1000, world);

// the save keeps the market
const sv = await page.evaluate((ports) => { worldState.cargoMkt = {}; const G = WORLD.siteAnywhere(ports.gatelands); gold = 500; WORLD.cargoBuy(G, 'wool'); WORLD.cargoBuy(G, 'wool');
  const ask = WORLD.cargoAsk(G, 'wool'); const d = JSON.parse(ssStringify(_buildSavePayload())); worldState.cargoMkt = {}; const cleared = WORLD.cargoAsk(G, 'wool');
  _applyLoadData(d); return { ask, cleared, loaded: WORLD.cargoAsk(G, 'wool') }; }, ports);
check('the save keeps each quay’s prices', sv.ask === 19 && sv.cleared === 18 && sv.loaded === 19, sv);

// through the harbourmaster's own dialogue
const port = ports.mark; await g.settle(port);
const talk = await page.evaluate((port) => { worldState.cargoMkt = {}; worldState.ship = null; gold = 300; updateHUD(); forceTime(12); for (let i = 0; i < 300; i++) WORLD.tick(1 / 60, performance.now());
  const n = WORLD.settle.get(port).npcs.find(n => n.def.role === 'Harbourmaster'); if (!n) return null; window._n = n; n._scared = performance.now() + 1;
  window._place = () => { const dx = Math.sin(n.g.rotation.y), dz = Math.cos(n.g.rotation.y); px = n.g.position.x + dx * 1.3; pz = n.g.position.z + dz * 1.3; jumpY = n.g.position.y; yaw = Math.atan2(dx, dz); pitch = 0; }; _place(); return n.def.name; }, port);
check('the Mark harbour has a harbourmaster', !!talk, port);
await g.frames(2); await page.evaluate(() => _place());
await page.keyboard.press('e'); await g.frames(2);
const click = (re) => page.evaluate((src) => { const b = [...document.querySelectorAll('#dlg-choices > *')].find(x => new RegExp(src).test(x.textContent)); if (b) b.click(); return !!b; }, re);
const ch = await page.evaluate(() => [...document.querySelectorAll('#dlg-choices > *')].map(x => x.textContent.trim()));
const c1 = await click('Cargo'); await g.frames(1);
// S641 — the topic opens the factor's panel in place of the chat rows
const row = (k) => page.evaluate((k) => { const r = document.querySelector(`#cargo-rows tr[data-k="${k}"]`); return r ? [...r.children].slice(0, 4).map(td => td.textContent) : null; }, k);
const board = await page.evaluate(() => ({ open: cargoOpen, dlg: dlgOpen, notes: document.getElementById('cargo-notes').textContent, hold: document.getElementById('cargo-hold').textContent }));
board.iron = await row('iron');
const c2 = await page.evaluate(() => { const b = document.querySelector('#cargo-rows tr[data-k="silver"] button[data-a="buy"]'); if (b) b.click(); return !!b; }); await g.frames(1);
const bought = await page.evaluate(() => ({ gold, text: document.getElementById('cargo-said').textContent, sell: !document.querySelector('#cargo-rows tr[data-k="silver"] button[data-a="sell"]').disabled, bag: (BAG.find(b => b.cargo === 'silver') || {}).qty || 0 }));
bought.row = await row('silver');
console.log(talk, JSON.stringify(ch), JSON.stringify(board), JSON.stringify(bought));
check('the harbourmaster’s Cargo opens the factor’s board, iron asked at 24', c1 && board.open && !board.dlg && board.iron && board.iron[1] === '24', { ch, board });
check('buying there takes the gold, puts the chest in your bag, and the row now holds one to sell', c2 && bought.gold === 243 && bought.bag === 1 && /Bought a chest of silver for 57/.test(bought.text) && bought.sell && bought.row[3] === '1', bought);
await page.evaluate(() => { closeCargoPanel(); closeDialog(); for (let k = BAG.length - 1; k >= 0; k--) if (BAG[k].type === 'cargo') BAG.splice(k, 1); });

stop();
// Session 3070 — seasons in play B (Michael's B on #2448), the cargo's year, read from the month: grain and salt beef ×0.75 at home in
// Reaping and Leaffall, ×1.35 everywhere in Wolfmonth and Lean; wool ×0.8 at home in Shearing; furs ×1.3 abroad in Culling and Longnight;
// salt fish ×0.85 at home in Highsun; it stacks with a sacking; the factor's board says which goods the month moves.
const yr = await page.evaluate((ports) => { worldState.cargoMkt = {}; const S = id => WORLD.siteAnywhere(id); const G = S(ports.gatelands), M = S(ports.mark), A = S(ports.aurenne);
  const t0 = worldState.gameTimeAbsMinutes, noon = t0 % 1440, D = 1440, at = (n) => { worldState.gameTimeAbsMinutes = n * D + noon; return calDay().month; }; const out = {};
  try {
    out.mThaw = at(168); out.thaw = { grainG: WORLD.cargoAsk(G, 'grain'), beefG: WORLD.cargoAsk(G, 'beef'), grainM: WORLD.cargoBid(M, 'grain').net, woolG: WORLD.cargoAsk(G, 'wool'), fursG: WORLD.cargoBid(G, 'furs').net, fursM: WORLD.cargoAsk(M, 'furs'), fishA: WORLD.cargoAsk(A, 'fish'), board: (openCargoPanel(G), document.getElementById('cargo-rows').textContent) }; closeCargoPanel();
    out.mReap = at(0); out.reap = { grainG: WORLD.cargoAsk(G, 'grain'), beefG: WORLD.cargoAsk(G, 'beef'), grainM: WORLD.cargoBid(M, 'grain').net, board: (openCargoPanel(G), document.getElementById('cargo-rows').textContent) }; closeCargoPanel();
    out.mLeaf = at(28 + 5); out.leaf = { grainG: WORLD.cargoAsk(G, 'grain') };
    out.mWolf = at(112); out.wolf = { grainG: WORLD.cargoAsk(G, 'grain'), grainM: WORLD.cargoBid(M, 'grain').net, beefA: WORLD.cargoBid(A, 'beef').raw, board: (openCargoPanel(M), document.getElementById('cargo-rows').textContent) }; closeCargoPanel();
    const st = worldState.towns[G.id], keep = { ...st.flags }; st.flags.sacked = worldState.gameTimeAbsMinutes; out.wolf.sackedG = WORLD.cargoAsk(G, 'grain'); st.flags = keep;
    out.mShear = at(252); out.shear = { woolG: WORLD.cargoAsk(G, 'wool'), woolM: WORLD.cargoBid(M, 'wool').net };
    out.mCull = at(56); out.cull = { fursG: WORLD.cargoBid(G, 'furs').net, fursM: WORLD.cargoAsk(M, 'furs') };
    out.mHigh = at(308); out.high = { fishA: WORLD.cargoAsk(A, 'fish'), fishG: WORLD.cargoBid(G, 'fish').net };
  } finally { worldState.gameTimeAbsMinutes = t0; worldState.cargoMkt = {}; }
  return out; }, ports);
console.log(JSON.stringify(yr));
check(`the months: day 0 Reaping, 33 Leaffall, 56 Culling, 112 Wolfmonth, 168 Thaw, 252 Shearing, 308 Highsun (${[yr.mReap, yr.mLeaf, yr.mCull, yr.mWolf, yr.mThaw, yr.mShear, yr.mHigh]})`, [yr.mReap, yr.mLeaf, yr.mCull, yr.mWolf, yr.mThaw, yr.mShear, yr.mHigh].join() === '6,7,8,10,0,3,5', yr);
check(`in Thaw nothing moves (grain 12, beef 17, wool 18 at home; the Mark pays 25 for grain; furs 76 abroad, 36 at home; fish 16) and the board names no season`, yr.thaw.grainG === 12 && yr.thaw.beefG === 17 && yr.thaw.woolG === 18 && yr.thaw.grainM === 25 && yr.thaw.fursG === 76 && yr.thaw.fursM === 36 && yr.thaw.fishA === 16 && !/harvest|lean months|shearing|cold months|high summer/.test(yr.thaw.board), yr.thaw);
check(`at the harvest grain and beef are ×0.75 at home (grain ${yr.reap.grainG}, beef ${yr.reap.beefG}; Leaffall ${yr.leaf.grainG}) and unchanged abroad (the Mark pays ${yr.reap.grainM}); the board says so`, yr.reap.grainG === 9 && yr.reap.beefG === 13 && yr.leaf.grainG === 9 && yr.reap.grainM === 25 && /Grain and Salt Beef: cheap at the harvest\./.test(yr.reap.board), yr.reap);
check(`in the lean months grain is ×1.35 everywhere (at home ${yr.wolf.grainG}, the Mark pays ${yr.wolf.grainM}, beef in Aurenne ${yr.wolf.beefA}); a sacked quay stacks (${yr.wolf.sackedG}); the Mark's board says so`, yr.wolf.grainG === 16 && yr.wolf.grainM === 34 && yr.wolf.beefA === 48 && yr.wolf.sackedG === 24 && /Grain and Salt Beef: dear in the lean months\./.test(yr.wolf.board), yr.wolf);
check(`wool ×0.8 at home in Shearing (${yr.shear.woolG}), not abroad (${yr.shear.woolM}); furs ×1.3 abroad in Culling (${yr.cull.fursG}), not at home (${yr.cull.fursM}); fish ×0.85 at home in Highsun (${yr.high.fishA}), not abroad (${yr.high.fishG})`, yr.shear.woolG === 14 && yr.shear.woolM === 38 && yr.cull.fursG === 98 && yr.cull.fursM === 36 && yr.high.fishA === 13 && yr.high.fishG === 32, yr);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
