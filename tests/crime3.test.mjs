// The crime system, part 3 (Session 157): a guard stops you over a fine, draws if you refuse, takes a yield; killing one; striking townsfolk.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); await g.settle('dunmore');
const stop = g.keepAlive();

// stand in the open with a guard beside you and a fine on your head
const setup = `const S = WORLD.settle.get('dunmore'); const site = S.site; forceTime(12); px = site.x; pz = site.z + 18; jumpY = 0;
  const gd = WORLD.guardsOf(S)[0]; gd.g.visible = true; gd._retreated = false; gd._drawn = false; gd.sched = { type: 'guard', a: { x: px + 2.5, z: pz }, b: { x: px + 2.5, z: pz } }; gd.g.position.set(px + 2.5, WORLD.worldH(px + 2.5, pz), pz);
  worldState.crime = { dunmore: { bounty: 25, debt: 1, last: 0 } }; window._gd = gd; window._S = S;`;
const halt = await page.evaluate((setup) => { eval(setup); WORLD.tickCrime(1 / 60, performance.now());
  return { open: dlgOpen, name: dlgNPC && dlgNPC.name, guard: window._gd.def.name, greet: dlgNPC && dlgNPC.greeting[0], labels: dlgNPC ? dlgNPC.topics.map(t => t.label) : [] }; }, setup);
check('a guard within sight stops you: pay, or he draws', halt.open && halt.name === halt.guard && /fine of 25 gold/.test(halt.greet) && halt.labels[0] === 'Pay the fine (25 gold)' && /not pay/.test(halt.labels[1]), halt);

const refuse = await page.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); const line = dlgNPC.topics[1].fn(); await wait(300);
  const e = ZONES.world.enemies.find(x => x._guard && !x.dead); return { line, drawn: !!e, name: e && e.name, hp: e && e.hp, alert: e && e.alert, hidden: !window._gd.g.visible, dlg: dlgOpen }; });
check('refuse, and the guard draws: an enemy stands in for him and he leaves the street', /sword/.test(refuse.line) && refuse.drawn && refuse.name === 'Town Guard' && refuse.hp >= 48 && refuse.alert && refuse.hidden && !refuse.dlg, refuse);

// low on health, the offer to yield; the cells take the stolen goods and the night. S2227 (Michael's B on #1540): Dunmore is the Crown's,
// and its court offers the stocks in place of the cells: an hour a 50 gold of the fine, the goods taken, and you stand on its plaza
const cells = await page.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); thirdPerson = true; STOCKS_SIT.s = STOCKS_SIT.min = 600; BAG.push({ name: 'A tin locket', ico: '🎁', type: 'misc', weight: .1, qty: 1, stolen: true }); BAG.push({ name: 'Honest bread', ico: '🍞', type: 'misc', weight: .1, qty: 1 });
  PHP = Math.round(maxHP * .2); const abs0 = worldState.gameTimeAbsMinutes || 0; WORLD.tickCrime(1 / 60, performance.now());
  const offered = dlgOpen && /cells|stocks|prison|Yield/.test(dlgNPC.greeting[0]); const yielder = dlgNPC && dlgNPC.name; window._yieldName = yielder; const held = ZONES.world.enemies.filter(x => x._guard && !x.dead).every(x => !x.alert);
  const t = dlgNPC.topics.find(x => /stocks/i.test(x.label)); const hrs = +(/\((\d) h\)/.exec(t.label) || [])[1]; const line = t.fn();
  // the cells run inside a screen fade, which on a slow machine can take longer than any fixed pause: wait for the clock to move
  for (let k = 0; k < 240 && !stocksSeated() && (worldState.gameTimeAbsMinutes || 0) - abs0 < hrs * 60; k++) await wait(250); /* S2892 — the fade's own hours, not the clock's drift */
  /* S2892 — the fade ends with you sat in the stocks: on their bench, first person (third person was on), held there with W pressed, the
     eye low, facing the square; a jump past the hold's first moments stands you up a step before the boards, the view as it was. The hold
     is real time (4 s), and a software-GL frame here is about 2 s, so the suite lengthens it for its look and gives it back after */
  const frames = n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  const Ks = window._S.stocks, seat = { sat: stocksSeated(), tpOff: !thirdPerson }; window._K['KeyW'] = true; await frames(3);
  seat.atSeat = Ks ? +Math.hypot(px - Ks.seat.x, pz - Ks.seat.z).toFixed(2) : null; seat.stillSat = stocksSeated(); window._K['KeyW'] = false;
  seat.eye = +(CAM.position.y - activeTerrainH(px, pz)).toFixed(2); seat.facing = Ks ? +Math.cos(Math.atan2(-(window._S.site.x - px), -(window._S.site.z - pz)) - yaw).toFixed(3) : null;
  { const R0 = REN.render, cs0 = castSpell; let vm = 0, cast = 0; REN.render = function (sc, cm) { if (sc === VM_SCENE) vm++; return R0.apply(this, arguments); }; castSpell = () => { cast++; }; G.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true })); G.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true })); await frames(3); REN.render = R0; castSpell = cs0; seat.vmDrawn = vm; seat.cast = cast; seat.armed = !!(vmSword || vmShield); } /* S2949 — sat, the hands are in the boards: none drawn, no spell */
  STOCKS_SIT.min = 0; window._K['Space'] = true; for (let k = 0; k < 20 && stocksSeated(); k++) await frames(1); window._K['Space'] = false;
  seat.risen = !stocksSeated(); seat.tpBack = thirdPerson; thirdPerson = false; { const R0 = REN.render; let vm = 0; REN.render = function (sc, cm) { if (sc === VM_SCENE) vm++; return R0.apply(this, arguments); }; await frames(2); REN.render = R0; seat.vmAfter = vm; } STOCKS_SIT.s = 4; STOCKS_SIT.min = .8; await wait(300);
  const absAdv = (worldState.gameTimeAbsMinutes || 0) - abs0; const keep = window._S.houses.find(h => h.type === 'castle');
  const L = stocksLetGo(window._S), there = [L.x, L.z], K = window._S.stocks; /* S2238 — let go a step before the stocks' boards */
  const atStocks = K ? +Math.hypot(px - K.x, pz - K.z).toFixed(2) : null, facing = K ? +Math.cos(Math.atan2(-(window._S.site.x - px), -(window._S.site.z - pz)) - yaw).toFixed(3) : null;
  return { offered, yielder, guard: window._gd.def.name, held, line, hrs, hour: Math.floor(worldState.gameTimeMinutes / 60), absAdv: Math.round(absAdv), stolenGone: !BAG.some(i => i.stolen), breadKept: BAG.some(i => i.name === 'Honest bread'), bounty: WORLD.bountyAt('dunmore'), enemies: ZONES.world.enemies.filter(x => x._guard && !x.dead).length, guardBack: window._gd.g.visible, where: keep ? 'keep' : 'town centre (no keep)', atPlace: Math.hypot(px - there[0], pz - there[1]) < 1.5, atStocks, facing, hp: PHP / maxHP, seat }; });
check(`sat in the stocks after the fade: on the bench (${cells.seat.atSeat} m off its seat with W held), first person, the eye ${cells.seat.eye} m up, facing the square (${cells.seat.facing}); no hands drawn and no spell cast while sat; then let go, third person back`,
  cells.seat.sat && cells.seat.tpOff && cells.seat.atSeat != null && cells.seat.atSeat < .05 && cells.seat.stillSat && cells.seat.eye > .95 && cells.seat.eye < 1.3 && cells.seat.facing > .99 && cells.seat.risen && cells.seat.tpBack && cells.seat.vmDrawn === 0 && cells.seat.cast === 0 && (!cells.seat.armed || cells.seat.vmAfter > 0), cells.seat);
check(`let go a step before Dunmore's stocks (${cells.atStocks} m from them), facing the square's middle (${cells.facing})`, cells.atStocks != null && cells.atStocks > .8 && cells.atStocks < 1.3 && cells.facing > .99, cells);
check('the yield is offered by the guard who drew, by name (Session 171)', cells.yielder === cells.guard && cells.yielder !== 'The guard', { yielder: cells.yielder, guard: cells.guard });
check(`at low health he offers a yield; the guards hold while you talk; the stocks take ${cells.hrs} h, the stolen goods and the fine`, cells.offered && cells.held && cells.hrs >= 1 && cells.absAdv >= cells.hrs * 60 && cells.absAdv <= cells.hrs * 60 + 30 && cells.stolenGone && cells.breadKept && cells.bounty === 0 && cells.enemies === 0 && cells.guardBack && cells.atPlace && cells.hp >= .5, cells);
const yn = await page.evaluate(() => ({ offer: window._yieldName, guard: window._gd && window._gd.def && window._gd.def.name }));
check('the yield is offered by the guard who halted you, by name (Session 180)', yn.guard && yn.offer === yn.guard, yn);

// striking a guard draws him; killing him shuts the gates and the Church hears; then guards draw on sight; the lord's fine opens the gates
const kill = await page.evaluate(async (setup) => { const wait = ms => new Promise(r => setTimeout(r, ms)); eval(setup); worldState.crime = {}; const f0 = WORLD.favor(window._S.site);
  const gd = window._gd; gd.g.position.set(px + 1.8, WORLD.worldH(px + 1.8, pz), pz); const fx = (gd.g.position.x - px), fz = (gd.g.position.z - pz), L = Math.hypot(fx, fz); const struck = WORLD.strikeNpc(fx / L, fz / L);
  const e = ZONES.world.enemies.find(x => x._guard && !x.dead); const afterStrike = { favor: WORLD.favor(window._S.site), bounty: WORLD.bountyAt('dunmore') };
  killZoneEnemy(e, scene); await wait(200); const c = worldState.crime.dunmore;
  const afterKill = { favor: WORLD.favor(window._S.site), bounty: c.bounty, shut: c.shut, church: (worldState.church && worldState.church.notes || []).length };
  // another guard, and the gates shut: he draws without a word
  const g2 = WORLD.guardsOf(window._S)[1]; g2.g.visible = true; g2._retreated = false; g2._drawn = false; g2.sched = { type: 'guard', a: { x: px + 2, z: pz }, b: { x: px + 2, z: pz } }; g2.g.position.set(px + 2, WORLD.worldH(px + 2, pz), pz);
  WORLD.tickCrime(1 / 60, performance.now() + 5000); const drew = ZONES.world.enemies.filter(x => x._guard && !x.dead).length === 1 && !dlgOpen;
  const ln = window._S.npcs.find(n => n.def && n.def._lord); const t = ln.def._extraFn().find(x => /Pay my fine/.test(x.label)); gold = 1000; const paid = t.fn();
  return { struck, drewOnStrike: !!e, f0, afterStrike, afterKill, drew, paid, shutAfter: worldState.crime.dunmore.shut, bountyAfter: WORLD.bountyAt('dunmore') }; }, setup);
check('a struck guard draws; killing him costs five favour, shuts the gates and the Church hears; shut, guards draw on sight; the lord\'s fine opens the gates', kill.struck && kill.drewOnStrike && kill.afterStrike.favor === kill.f0 - 3 && kill.afterStrike.bounty === 75 && kill.afterKill.favor === kill.f0 - 8 && kill.afterKill.bounty === 200 && kill.afterKill.shut && kill.afterKill.church === 1 && kill.drew && /Paid/.test(kill.paid) && kill.shutAfter === false && kill.bountyAfter === 0, kill);

// striking a townsperson: seen by its victim, who runs
const villager = await page.evaluate(() => { const S = window._S; worldState.crime = {}; const v = S.npcs.find(n => !(n.sched && /guard|watch/.test(n.sched.type)) && n.def && !n.def._lord); v.g.visible = true; v._retreated = false; v.g.position.set(px, WORLD.worldH(px, pz - 1.5), pz - 1.5);
  const f0 = WORLD.favor(S.site); const struck = WORLD.strikeNpc(0, -1); return { name: v.def.name, struck, favor: WORLD.favor(S.site) - f0, bounty: WORLD.bountyAt('dunmore'), scared: !!v._scared, assault: worldState.crimes.some(c => c.kind === 'assault') }; });
check('striking a townsperson is assault its victim sees: three favour, a 75-gold fine, and they run', villager.struck && villager.favor === -3 && villager.bounty === 75 && villager.scared && villager.assault, villager);
check('no page errors', g.errs.length === 0, g.errs);
stop(); await g.close();
