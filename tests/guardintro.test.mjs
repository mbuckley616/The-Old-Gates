// A guard's fine and his yield do not open with *My name is …* (Session 734; the critic's s572 run). The stranger's introduction
// topic was offered first to a man halting you over a fine, or offering you the cells, above *Pay the fine* and *The cells.*
// Those three dialogues carry `noIntro`; the same guard, spoken to in the street, still lets you give your name.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld(); await g.settle('dunmore');
const r = await page.evaluate(() => {
  const S = WORLD.settle.get('dunmore'); const site = S.site; forceTime(11);
  const n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard');
  if (!n) return { none: true };
  metNPCs.delete(n.def.name);
  const C = worldState.crime || (worldState.crime = {}); C[site.id] = { bounty: 50, debt: 2, last: dayNow() }; const c = C[site.id];
  const labels = () => [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim());
  const out = {};
  confront(n, S, c); out.halt = labels(); try { closeDialog(); } catch (e) {}
  confrontIndoor({ npc: n }, S, c); out.indoor = labels(); try { closeDialog(); } catch (e) {}
  offerYield(S, c); out.yield = labels(); try { closeDialog(); } catch (e) {}
  openDialog(n.def); out.street = labels(); try { closeDialog(); } catch (e) {}
  out.name = n.def.name; return out; });
console.log(JSON.stringify(r));
check('a guard in Dunmore', !r.none, r);
const intro = l => l.some(x => /My name is/.test(x));
check('the halt over a fine: *Pay the fine* first, no introduction', !intro(r.halt) && /^1?\.?\s*Pay the fine/.test(r.halt[0].replace(/^\d+\.\s*/, '')), r.halt);
check('the halt indoors: *Pay the fine* first, no introduction', !intro(r.indoor) && /Pay the fine/.test(r.indoor[0]), r.indoor);
// S2227 (Michael's B on #1540): Dunmore is the Crown's, and the Crown's court offers the stocks after the yield, not the cells
check('the yield: *Pay double* first, *The stocks* offered (the Crown\'s court), no introduction', !intro(r.yield) && /Pay double/.test(r.yield[0]) && r.yield.some(x => /The stocks \(\d h\)\./.test(x)), r.yield);
check('the same guard spoken to in the street still lets you give your name', intro(r.street), r.street);
// S2227 (Michael's B on #1540, the Crown's court): goods stolen in Dunmore handed back at the halt take their worth off the fine and the
// points' 25 stays; goods of another town are kept; an hour in the stocks for every 50 gold, from 1 to 6
const rs = await page.evaluate(() => { const S = WORLD.settle.get('dunmore'), id = S.site.id, c = { bounty: 110, debt: 2, last: dayNow() };
  /* S2968 — the cloak is worn: goods stolen and put on are handed back as the bag's are */
  const back0 = EQ.back; EQ.back = { name: 'Wool Cloak', type: 'equip', slot: 'back', buyPrice: 40, qty: 1, stolen: true, stolenAt: id };
  BAG.push({ name: 'A tin locket', type: 'misc', buyPrice: 20, qty: 1, stolen: true, stolenAt: id }, { name: 'A bone comb', type: 'misc', buyPrice: 15, qty: 1, stolen: true, stolenAt: 'elsewhere' });
  const lbl = restitutionTopic(S, c, () => {}, false).map(t => t.label); const fell = restitute(S, c), left = c.bounty, kept = BAG.filter(b => b.stolen).map(b => b.name), worn = !!EQ.back; EQ.back = back0;
  for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i].stolen) BAG.splice(i, 1);
  return { court: courtOf(S), lbl, fell, left, kept, worn, hours: [0, 50, 51, 180, 400].map(b => stocksHours({ bounty: b })) }; });
check(`Dunmore's court is the Crown's: “${rs.lbl[0]}”, the fine 110 → ${rs.left} (the goods' ${rs.fell}), another town's comb kept, the worn cloak handed back (S2968); the stocks ${rs.hours} h`,
  rs.court === 'gatelands' && rs.lbl[0] === 'Hand back the goods (the fine falls to 50 gold)' && rs.fell === 60 && rs.left === 50 && rs.kept.join() === 'A bone comb' && !rs.worn && rs.hours.join() === '1,1,2,4,6', rs);
// S2228 (Michael's B on #1540, the Mark's court): a fine in a town of the Mark is a claim, fought at the halt to a yield against the
// guard (tier 3, the bout's rules), 6:00 to noon only; asked later, the halt waits for 6:00. Won: void, half the favour back, the
// keepers serve you; lost: 1.5×, fought once; a blow after his yield is a guard's death. The Mark's half draws into a quarter buffer.
await page.evaluate(() => REN.setSize(320, 180, false));
const id = await page.evaluate(() => { anchoredPlaces(); const S = [...CELLS.values()].filter(c => c.type !== 'sea' && nationKeyOf(c.i, c.j) === 'mark').flatMap(c => c.sites); return (S.find(s => s.kind === 'town') || {}).id; });
check(`a Markish town (${id}) stands`, !!id && await g.settle(id));
const a = await page.evaluate(id => { const S = WORLD.settle.get(id), site = S.site; forceTime(14);
  const n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); if (!n) return { none: true };
  const C = worldState.crime || (worldState.crime = {}); const c = C[site.id] = { bounty: 100, debt: 4, last: dayNow() };
  const shop = S.houses.find(h => h.keeper && h.type !== 'home'); (worldState.refuse || (worldState.refuse = {}))[shop.id] = dayNow() + 5;
  const labels = () => [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim());
  confront(n, S, c); const late = labels(); const t = claimTopic(n, S, c)[0]; t.fn(); try { closeDialog(); } catch (e) {}
  const at = c.claimAt, waitH = (at - absMin()) / 60;
  px = n.g.position.x + 2; pz = n.g.position.z; CR.cool = 0; tickCrime(1 / 60, 0); const haltedEarly = dlgOpen; try { closeDialog(); } catch (e) {}
  forceTime(9); worldState.gameTimeAbsMinutes = at + 180; CR.cool = 0; tickCrime(1 / 60, 0); const halted = dlgOpen; const morning = labels(); try { closeDialog(); } catch (e) {}
  const fav0 = favor(site.id) ; claimStart(n, S, c); const B = WORLD.bout; return { court: courtOf(S), late, waitH, haltedEarly, halted, morning, bout: !!B && B.foe.name, guardHidden: !n.g.visible, fav0, shop: shop.id, hp: B && B.foe.maxHp }; }, id);
console.log(JSON.stringify(a));
check(`${id}'s court is the Mark's: after noon *${a.late.find(x => /claim/.test(x))}*, and the halt waits ${a.waitH.toFixed(1)} h`, a.court === 'mark' && a.late.some(x => /Fight the claim\. \(from 6:00\)/.test(x)) && a.waitH > 0 && a.waitH <= 24 && !a.haltedEarly, a);
check(`at 9:00 the guard halts you again, *${(a.morning.find(x => /claim/.test(x)) || '')}*; fought, he draws as ${a.bout} (${a.hp} health)`, a.halted && a.morning.some(x => /Fight the claim\. \(to a yield; lose, and it is 150 gold\)/.test(x)) && !!a.bout && a.guardHidden, a);
await page.evaluate(() => { const e = WORLD.bout.foe; e.hp = Math.floor(e.maxHp * .2); });
await g.spin(null, 300);
const w = await page.evaluate(([id, shop, fav0]) => { const c = worldState.crime[id], S = WORLD.settle.get(id); const n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard');
  return { bout: !!WORLD.bout, bounty: c.bounty, debt: c.debt, fav: favor(id) - fav0, refuse: worldState.refuse[shop] != null, guard: n.g.visible, foes: ZONES.world.enemies.filter(e => e._claim && !e.dead).length }; }, [id, a.shop, a.fav0]);
console.log(JSON.stringify(w));
check(`won: the claim void (${w.bounty}), the town +${w.fav} (debt 4 → ${w.debt}), the keeper serves you, the guard back at his post`, !w.bout && w.bounty === 0 && w.fav === 2 && w.debt === 2 && !w.refuse && w.guard && w.foes === 0, w);
const l = await page.evaluate(id => { const S = WORLD.settle.get(id), n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); const c = worldState.crime[id]; c.bounty = 80; forceTime(10);
  claimStart(n, S, c); const B = WORLD.bout; px = B.x + 6.5; pz = B.z; return !!B; }, id);
await g.spin(null, 5);
const lo = await page.evaluate(id => { const S = WORLD.settle.get(id), n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); const c = worldState.crime[id];
  return { bout: !!WORLD.bout, bounty: c.bounty, lost: c.claimLost, again: claimTopic(n, S, c).length, guard: n.g.visible }; }, id);
console.log(JSON.stringify(lo));
check(`lost over the rope: the claim stands at 1.5× (80 → ${lo.bounty}), and is not fought twice`, l && !lo.bout && lo.bounty === 120 && lo.lost && lo.again === 0 && lo.guard, lo);
await page.evaluate(id => { const S = WORLD.settle.get(id), n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); const c = worldState.crime[id]; c.bounty = 80; delete c.claimLost; forceTime(10);
  claimStart(n, S, c); const B = WORLD.bout; px = B.x; pz = B.z; }, id);
await page.evaluate(() => { const e = WORLD.bout.foe; e.hp = Math.floor(e.maxHp * .2); });
await g.spin(null, 60);
const mu = await page.evaluate(id => { const B = WORLD.bout; const st = B && B.state; const e = B.foe; e.hp = e.hp - 5; _offenceS = playClockS + 1; return st; }, id);
await g.spin(null, 5);
const mr = await page.evaluate(id => ({ bout: !!WORLD.bout, shut: !!worldState.crime[id].shut, bounty: worldState.crime[id].bounty }), id);
console.log(mu, JSON.stringify(mr));
check(`a blow after the yield is a guard's death: the gates shut (${mr.bounty})`, mu === 'yielded' && !mr.bout && mr.shut, mr);
// S2229 (Michael's B on #1540, Aurenne's court): a fine booked in a town of Aurenne is on the Compact's one ledger for the island, so
// another Aurenne town's guard halts you for it; it grows 10% a game-week, never past double; after the yield, prison, a night a 100
// gold (1 to 3), the ledger cleared and the stolen goods taken.
const auIds = await page.evaluate(() => { anchoredPlaces(); const S = [...CELLS.values()].filter(c => c.type !== 'sea' && nationKeyOf(c.i, c.j) === 'aurenne').flatMap(c => c.sites); const T = S.filter(s => s.kind === 'town'); return T.slice(0, 2).map(s => s.id); });
check(`two towns of Aurenne (${auIds})`, auIds.length === 2 && await g.settle(auIds[0]));
// S2828 — a walled town whose streets' points step over the gate guards' band (c7_1_s7: 68 → 88 m and 72 → 90 m against 84 ± 4) had no
// guard at all, and S740's second man is spawned only beside a first; the post is now where the street crosses the ring
const gg = await page.evaluate(A => { const S = WORLD.settle.get(A), t = S.site; const G = S.npcs.filter(n => n.sched && n.sched.type === 'guard');
  return { id: A, walls: !!KIND_PLAN[t.kind].walls, n: G.length, r: G.map(n => Math.round(Math.hypot(n.sched.a.x - t.x, n.sched.a.z - t.z))) }; }, auIds[0]);
check(`${gg.id}, walled: two gate guards at ${gg.r.join(', ')} m from its middle`, !gg.walls || (gg.n === 2 && gg.r.every(d => d > 70 && d < 95)), gg);
const au_a = await page.evaluate(([A, B]) => { const S = WORLD.settle.get(A); forceTime(11);
  worldState.crime = { dunmore: { bounty: 40, debt: 1, last: dayNow() } }; BAG.splice(0, BAG.length, ...BAG.filter(b => !b.stolen));
  bookCrime(S.site, 'theft', 40); const L = fineRec(S); const town = worldState.crime[A].bounty;
  const r = { town, ledger: L.bounty, atB: bountyAt(B), dun: bountyAt('dunmore'), nat: (nationRecord('aurenne') || {}).name, court: courtOf(S), debt: worldState.crime[A].debt };
  const n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); px = n.g.position.x + 2; pz = n.g.position.z; CR.cool = 0; tickCrime(1 / 60, 0);
  r.halt = [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim()); try { closeDialog(); } catch (e) {}
  const d0 = worldState.gameTimeAbsMinutes; const wk = []; for (let k = 1; k <= 12; k++) { worldState.gameTimeAbsMinutes = d0 + k * 7 * 1440; tickCrimeDay(); wk.push(fineRec(S).bounty); } r.wk = wk;
  worldState.gameTimeAbsMinutes = d0 + 12 * 7 * 1440; worldState.gameTimeMinutes = 11 * 60;
  return r; }, auIds);
console.log(JSON.stringify(au_a));
check(`a theft in ${auIds[0]} (90) is on the Compact's ledger, not the town's (${au_a.town}), and ${auIds[1]}'s guard would halt you for ${au_a.atB}; Dunmore's 40 its own`, au_a.court === 'aurenne' && au_a.town === 0 && au_a.ledger === 90 && au_a.atB === 90 && au_a.dun === 40 && au_a.debt === 2 && au_a.nat === "the Compact's ledger", au_a);
check(`the guard halts you for the ledger: ${au_a.halt[0]}`, /Pay the fine \(90 gold\)/.test(au_a.halt[0]), au_a.halt);
check(`10% a week, capped at double: ${au_a.wk.join(' → ')}`, au_a.wk[0] === 99 && au_a.wk[1] === 109 && au_a.wk[3] === 132 && au_a.wk[11] === 180 && au_a.wk[7] === 180, au_a.wk);
const au_y = await page.evaluate(([A]) => { const S = WORLD.settle.get(A); const L = fineRec(S); L.bounty = 250; BAG.push({ name: 'A brass cup', type: 'misc', buyPrice: 10, qty: 1, stolen: true }); EQ.head = { name: 'Stolen helm', type: 'equip', slot: 'head', def: 2, buyPrice: 30, qty: 1, stolen: true }; /* S2968 — worn, and taken all the same */
  offerYield(S, L); const lbl = [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim()); try { closeDialog(); } catch (e) {}
  const t0 = worldState.gameTimeAbsMinutes, h0 = worldState.gameTimeMinutes; toPrison(S, L); return { lbl, t0, h0 }; }, auIds);
await page.waitForFunction(t0 => worldState.gameTimeAbsMinutes - t0 > 60, au_y.t0, { timeout: 120000, polling: 250 }).catch(() => {}); /* S2617 — the clock moves in doFade's callback, which waits on the page's frames: wait for it, not 3 s */
const au_p = await page.evaluate(([A, t0]) => ({ d: (worldState.gameTimeAbsMinutes - t0) / 60, h: worldState.gameTimeMinutes / 60, led: fineRecAt(A).bounty, cup: BAG.some(b => b.name === 'A brass cup'), helm: !!(EQ.head && EQ.head.stolen), nat: nationRecord('aurenne') }), [auIds[0], au_y.t0]);
console.log(JSON.stringify(au_y), JSON.stringify(au_p));
check(`the yield offers *${au_y.lbl.find(x => /Prison/.test(x))}*; taken, ${au_p.d.toFixed(1)} h pass to 7:00, the ledger is clear and the stolen cup and the worn stolen helm taken`, au_y.lbl.some(x => /Prison \(3 nights\)\./.test(x)) && !au_y.lbl.some(x => /cells/.test(x)) && Math.abs(au_p.d - (20 + 48)) < 0.1 && Math.abs(au_p.h - 7) < .1 && au_p.led === 0 && !au_p.cup && !au_p.helm && !au_p.nat, au_p);
// S2230 (Michael's B on #1540, Aurenne's contract): at the halt the Factor's work (the town's own job) is set against the ledger, due
// in 5 days; the guards let you by while it runs unless the ledger grows; turned in, no gold and the ledger falls by its sum; lapsed, it stands.
const k = await page.evaluate(([A]) => { const S = WORLD.settle.get(A); forceTime(11); worldState.crime = {};
  bookCrime(S.site, 'theft', 70); const L = fineRec(S); const labels = () => [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim());
  const n = (S.npcs || []).find(x => x.def && x.def.role === 'Guard'); px = n.g.position.x + 2; pz = n.g.position.z;
  confront(n, S, L); const halt = labels(); try { closeDialog(); } catch (e) {}
  const g0 = gold; const q = contractTake(S, L); const r = { halt, ledger: L.bounty, title: q && q.title, active: !!qFind(q.id), days: (q.due - absMin()) / 1440, again: contractTopic(n, S, L).length };
  CR.cool = 0; tickCrime(1 / 60, 0); r.letBy = !dlgOpen; try { closeDialog(); } catch (e) {}
  bookCrime(S.site, 'lock', 0); fineRec(S); CR.cool = 0; tickCrime(1 / 60, 0); r.haltNew = dlgOpen; try { closeDialog(); } catch (e) {}
  qComplete(q); const paid = qTurnIn(q); r.paid = paid; r.gold = gold - g0; r.after = fineRec(S).bounty; r.turned = q.turnedIn;
  return r; }, auIds);
console.log(JSON.stringify(k));
check(`the halt offers *${k.halt.find(x => /contract/.test(x))}*; taken on a ledger of ${k.ledger}, ${k.title}, due in ${k.days.toFixed(2)} days, the guards let you by`, k.halt.some(x => /A contract\. \(the Factor.s work, by /.test(x)) && k.ledger === 120 && k.active && Math.abs(k.days - 5) < .01 && k.again === 0 && k.letBy, k);
check(`a new wrong while it runs is halted for; done and turned in, no gold (${k.gold}) and the ledger 145 → ${k.after}`, k.haltNew && k.paid === 0 && k.gold === 0 && k.after === 25 && k.turned, k);
const lp = await page.evaluate(([A]) => { const S = WORLD.settle.get(A); worldState.crime = {}; bookCrime(S.site, 'theft', 30); const L = fineRec(S);
  const q = contractTake(S, L); const live0 = contractLive(L); worldState.gameTimeAbsMinutes += 6 * 1440; _datedAt = 0; tickDatedWork(); return { live0, lapsed: !!q.lapsed, live: contractLive(L), ledger: L.bounty, topic: contractTopic(null, S, L).length }; }, auIds);
console.log(JSON.stringify(lp));
check(`past the 5 days the work is taken back and the ledger (${lp.ledger}) stands; a new contract may be asked`, lp.live0 && lp.lapsed && !lp.live && lp.ledger === 80 && lp.topic === 1, lp);
const fd = await page.evaluate(([A]) => { const S = WORLD.settle.get(A); worldState.crime = {}; bookCrime(S.site, 'theft', 30); const L = fineRec(S); const g0 = gold;
  const q = contractTake(S, L); qComplete(q); const t = lordTopics(S.site).find(x => /done/.test(x.label)); const line = t && t.fn(); return { line, gold: gold - g0, ledger: fineRec(S).bounty }; }, auIds);
console.log(JSON.stringify(fd));
check(`turned in to the Factor: “${fd.line}”, no gold`, /contract is met.*ledger is clear/.test(fd.line || '') && fd.gold === 0 && fd.ledger === 0, fd);
// S2235 (Michael's B on #1540, the first new crime): poaching. A lord's chase is the Gatelands' wood within 600 m of a town or city
// with a lord (S2251, #1562 B); a deer, boar or hare killed there is theft (2 points and its worth) when seen by day, recorded when not; the lord's licence,
// 30 gold for three months, makes it lawful. A real deer, killed by the game's own kill, in the first chase found.
const pc = await page.evaluate(() => { let F = null;
  for (let j = 0; j < GRID && !F; j++) for (let i = 0; i < GRID && !F; i++) { const c = getCell(i, j); if (!c || !c.sites) continue;
    for (const t of c.sites) { if (F || !chaseLord(t)) continue;
      for (let k = 0; k < 400 && !F; k++) { const a = k * 2.399, d = 150 + (k % 9) * 50, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if ((chaseAt(x, z) || {}).id === t.id) F = { t, x, z }; } } }
  if (!F) return { none: true }; const { t, x, z } = F, W = witnessOf; witnessOf = () => ({ name: 'Eamon' }); forceTime(12);
  const kill = () => { const e = buildZoneEnemy(sc, STATIC_SOL, x, z, 'Deer', null, { tier: 1, key: 'poachtest' }); ZONES.world.enemies.push(e); killZoneEnemy(e, sc); return e; };
  const C = worldState.crime || (worldState.crime = {}); delete C[t.id]; const n0 = (worldState.crimes || []).length;
  kill(); const seen = (C[t.id] || {}).bounty || 0, rec = (worldState.crimes || []).slice(n0).map(c => c.kind).join();
  gold = 100; const T = lordTopics(t).find(q => /hunting licence/.test(q.label)); const line = T && T.fn();
  delete C[t.id]; kill(); const after = (C[t.id] || {}).bounty || 0; witnessOf = W;
  return { site: t.name, seen, rec, line, gold, after, far: !!chaseAt(t.x + 900, t.z + 900), x, z }; });
console.log(JSON.stringify(pc));
check(`poaching in the chase of ${pc.site}: a deer seen killed by day fines ${pc.seen} (50 and its 30); the lord's licence for 30 (“${pc.line}”), then none`,
  !pc.none && pc.seen === 80 && pc.rec === 'poach' && /is open to you until/.test(pc.line || '') && pc.gold === 70 && pc.after === 0, pc);
// S2254 (#1540 B: "a chase's witness is the lord's forester ... by day"): the forester walks a seeded beat through his lord's wood, read from
// the clock; a body stands only near you by day; he sees by the witness rule, ahead of him and not behind; a deer killed before him is booked
// with no other witness; at night he is gone.
const fo = await page.evaluate(() => { let t = null;
  for (let j = 0; j < GRID && !t; j++) for (let i = 0; i < GRID && !t; i++) { const c = getCell(i, j); if (!c || !c.sites) continue;
    for (const s of c.sites) if (!t && chaseLord(s) && foresterBeat(s)) t = s; }
  if (!t) return { none: true }; const B = foresterBeat(t), inChase = B.pts.filter(p => (chaseAt(p.x, p.z) || {}).id === t.id).length;
  /* noon first, then read the count: since S3009 the count's hour is the clock's, so a count set apart from the clock is carried on to the clock's hour (`clockAlign`), and the hour on below moves both (Session 3104) */
  forceTime(12); const m0 = worldState.gameTimeAbsMinutes;
  const P0 = foresterAt(t); _forBeat.delete(t.id); const P1 = foresterAt(t), same = Math.hypot(P0.x - P1.x, P0.z - P1.z) < 1e-6;
  const SP = [px, pz]; px = P0.x + 30; pz = P0.z; _forT = 0; tickForester(.1); const b = _forBody.get(t.id), body = !!(b && b.g.parent === sc), role = b && b.def.role,
    at = b ? Math.hypot(b.g.position.x - P0.x, b.g.position.z - P0.z) : -1;
  let ahead = null; for (let d = 3; d <= 8 && !ahead; d++) { const x = P0.x + Math.sin(P0.ry) * d, z = P0.z + Math.cos(P0.ry) * d; if (clearLine(x, z, P0.x, P0.z)) { px = x; pz = z; const w = foresterSees(); if (w) ahead = { d, w }; } }
  const AH = [px, pz]; px = P0.x - Math.sin(P0.ry) * 5; pz = P0.z - Math.cos(P0.ry) * 5; const behind = foresterSees();
  px = AH[0]; pz = AH[1]; const W = witnessOf; witnessOf = () => null; const C = worldState.crime || (worldState.crime = {}); delete C[t.id]; const L = worldState.licences; if (L) delete L[t.id];
  const e = buildZoneEnemy(sc, STATIC_SOL, P0.x, P0.z, 'Deer', null, { tier: 1, key: 'foresttest' }); ZONES.world.enemies.push(e); killZoneEnemy(e, sc);
  const booked = (C[t.id] || {}).bounty || 0; witnessOf = W; delete C[t.id];
  worldState.gameTimeAbsMinutes = m0 + 60; worldState.gameTimeMinutes = (m0 + 60) % 1440; tickForester(.1); const moved = Math.hypot(b.g.position.x - P0.x, b.g.position.z - P0.z), along = foresterAt(t);
  forceTime(0); tickForester(.1); const night = { body: _forBody.size, sees: !!foresterSees(), gone: !b.g.parent }; forceTime(12);
  px = P0.x + 2000; pz = P0.z; _forT = 0; tickForester(.1); const far = _forBody.has(t.id); px = SP[0]; pz = SP[1];
  return { site: t.name, n: B.pts.length, inChase, L: Math.round(B.L), name: B.name, same, body, role, at: +at.toFixed(3), ahead: ahead && ahead.d, by: ahead && ahead.w.name, behind: !!behind, booked, moved: Math.round(moved), toNext: Math.round(Math.hypot(along.x - b.g.position.x, along.z - b.g.position.z)), night, far }; });
console.log(JSON.stringify(fo));
check(`the forester of ${fo.site}, ${fo.name}, walks ${fo.n} points of his chase (${fo.L} m round) by the clock; seen ${fo.ahead} m ahead, not 5 m behind; a deer killed before him books ${fo.booked}; an hour on he has walked ${fo.moved} m; at night and 2 km off, no body`,
  !fo.none && fo.n >= 3 && fo.inChase === fo.n && fo.same && fo.body && fo.role === 'Forester' && fo.at < .01 && fo.ahead && fo.by === fo.name && !fo.behind && fo.booked === 80 &&
  fo.moved > 0 && fo.moved <= 72 && fo.toNext < .01 && fo.night.body === 0 && !fo.night.sees && fo.night.gone && !fo.far, fo);
// S2251 (Michael's B on #1562): a chase is any Gatelands town's or city's with a lord, keep or not; never a village's, a port's or a garrison's.
// Over every Gatelands site of the world's cells: the kinds that hold one, and a town with no keep whose lord sells the licence.
const ch = await page.evaluate(() => { const by = {}; let nokeep = null;
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const c = getCell(i, j); if (!c || !c.sites) continue;
    for (const t of c.sites) { if (nationAt(t.x, t.z) !== 'gatelands') continue; const k = t.kind, o = by[k] || (by[k] = { n: 0, chase: 0 }); o.n++;
      if (chaseLord(t)) { o.chase++; if (!nokeep && !(t.kind === 'city' && shopsFor(t, ['castle']).length)) nokeep = t; } } }
  const T = nokeep && lordTopics(nokeep).find(q => /hunting licence/.test(q.label));
  return { by, nokeep: nokeep && nokeep.name + ' (' + nokeep.kind + ')', topic: T && T.label }; });
console.log(JSON.stringify(ch));
const chN = Object.values(ch.by).reduce((a, o) => a + o.chase, 0), lordN = ['town', 'city'].reduce((a, k) => a + ((ch.by[k] || {}).n || 0), 0);
check(`${chN} chases in the Gatelands, one for each of its ${lordN} towns and cities that stands; no village, port or garrison holds one; ${ch.nokeep}, keepless, sells *${ch.topic}*`,
  chN >= 3 && chN <= lordN && chN === ((ch.by.town || {}).chase || 0) + ((ch.by.city || {}).chase || 0) && /hunting licence/.test(ch.topic || ''), ch);
// S2241 (the page's "no trap"): the chase's edge on the local map, in the Crown's crimson. Every tinted square of the map's view is in the
// chase by chaseAt itself and every square chaseAt holds is tinted; the drawn map has crimson where the chase is; a view with no chase draws none.
// The view is centred on the chase's rim, 600 m from its city on the line through the chase's first spot, so both sides are in it
const ce = await page.evaluate(([x0, z0]) => { const P = [px, pz], R = 130, cell = Math.max(4, R / 14), n = Math.ceil(R * 2 / cell), T = chaseAt(x0, z0);
  const dd = Math.hypot(x0 - T.x, z0 - T.z), x = T.x + (x0 - T.x) / dd * 600, z = T.z + (z0 - T.z) / dd * 600; px = x; pz = z;
  const fills = [], ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() { this.st++; }, st: 0, fillRect(a, b) { fills.push([a, b]); } };
  const s = 1, toS = (X, Z) => [X - (px - R), Z - (pz - R)], k = chaseEdge(ctx, toS, px - R, pz - R, n, cell, s);
  let agree = 0, disagree = 0, held = 0; const tinted = new Set(fills.map(([a, b]) => Math.round(a / cell) + ',' + Math.round(b / cell)));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = px - R + (i + .5) * cell, Z = pz - R + (j + .5) * cell, inC = !!chaseAt(X, Z);
    if (inC) held++; if (inC === tinted.has(i + ',' + j)) agree++; else disagree++; }
  const cv = document.createElement('canvas'); cv.width = cv.height = 260; const c2 = cv.getContext('2d'); drawLocalMap(c2, 260, R, true);
  const D = c2.getImageData(0, 0, 260, 260).data; let red = 0; for (let i = 0; i < D.length; i += 4) if (Math.abs(D[i] - 184) < 6 && Math.abs(D[i + 1] - 50) < 6 && Math.abs(D[i + 2] - 58) < 6) red++;
  let fx = x + 5000, fz = z + 5000; /* S2251: with a chase by every lord's town, 5 km off may be another's; take the first view with no lord's town in reach */
  for (let d = 2000, q = 0; d <= 14000 && chaseCitiesNear(fx, fz, R).length; q++) { const a = q * .785; fx = x + Math.cos(a) * d; fz = z + Math.sin(a) * d; if (q % 8 === 7) d += 1000; }
  px = fx; pz = fz; const far = chaseEdge(ctx, toS, px - R, pz - R, n, cell, s), t0 = performance.now(); for (let r = 0; r < 20; r++) chaseEdge(ctx, toS, px - R, pz - R, n, cell, s);
  const msFar = (performance.now() - t0) / 20; px = x; pz = z; const t1 = performance.now(); for (let r = 0; r < 20; r++) chaseEdge(ctx, toS, px - R, pz - R, n, cell, s);
  const msNear = (performance.now() - t1) / 20; [px, pz] = P; return { k, n: n * n, held, agree, disagree, strokes: ctx.st, red, far, msFar: +msFar.toFixed(2), msNear: +msNear.toFixed(2) }; }, [pc.x, pc.z]);
console.log(JSON.stringify(ce));
check(`the chase's edge on the map: ${ce.k} of ${ce.n} squares tinted, every one in the chase and none outside (${ce.disagree} wrong), ${ce.red} crimson pixels drawn; none in a view with no lord's town in reach`,
  ce.k > 0 && ce.k < ce.n && ce.k === ce.held && ce.disagree === 0 && ce.strokes >= 1 && ce.red > 20 && ce.far === 0, ce);
// S2245 (Michael's B on #1540, sacrilege): a piece taken in a gate is gate salvage (not in a fort); sold in an Aurenne town whose church
// stands, the row warns first, the sale is not made, the piece is taken, the ledger books 2 points' 50 and the Church has a note
const sm = await page.evaluate(() => { const z0 = activeZoneId, p0 = currentPortal, out = {};
  for (const [k, P] of [['gate', { seed: 77, theme: 'ruins', name: 'A gate' }], ['fort', { seed: 78, interior: 'fort_keep', name: 'A fort' }]]) {
    activeZoneId = 'dungeon'; currentPortal = P; const C = { items: [{ name: 'Iron Sword', type: 'equip', slot: 'weapon', atk: [3, 5], buyPrice: 40, qty: 1 }, { name: 'Health Potion', type: 'potion', heal: 30, qty: 3, buyPrice: 10 }], displayName: 'Chest' };
    openLoot(C); const n0 = BAG.length; takeAllLoot(); closeLoot(); out[k] = BAG.slice(n0).filter(b => b.salvage).map(b => b.name); BAG.splice(n0); }
  activeZoneId = z0; currentPortal = p0; return out; });
const prior = await page.evaluate(() => { const S = [...CELLS.values()].filter(c => c.type !== 'sea' && nationKeyOf(c.i, c.j) === 'aurenne').flatMap(c => c.sites); return S.filter(s => ['town', 'port', 'village'].includes(s.kind)).slice(0, 6).map(s => s.id); });
let sr = null;
for (const id of prior) { if (!(await g.settle(id))) continue;
  sr = await page.evaluate(id => { const S = WORLD.settle.get(id); if (!priorsTown(S.site)) return null; const h = S.houses.find(h => h.keeper && h.type !== 'home' && h.type !== 'church'); if (!h) return null;
    currentHouse = h; BAG.push({ name: 'Iron Sword', type: 'equip', slot: 'weapon', atk: [3, 5], buyPrice: 40, qty: 1, salvage: true }); const i = BAG.length - 1;
    openShop(); const row = [...document.querySelectorAll('#sh-bag .sh-row')].map(r => r.textContent).find(t => /Iron Sword/.test(t)) || '';
    const g0 = gold, l0 = (fineRecAt(id) || { bounty: 0 }).bounty, n0 = ((worldState.church || {}).notes || []).length;
    sellItem(i, counterSellPrice(BAG[i])); closeShop(); currentHouse = null;
    return { id, warned: /The Church calls this sacrilege/.test(row), paid: gold - g0, kept: BAG.some(b => b.salvage), fine: (fineRecAt(id) || { bounty: 0 }).bounty - l0, note: worldState.church.notes.slice(n0).map(x => x.kind).join() }; }, id);
  if (sr) break; }
console.log(JSON.stringify([sm, sr]));
check(`gate salvage: taken in a gate (${sm.gate}), not in a fort; sold in ${sr && sr.id}, a Prior's town, warned, not paid, taken, the ledger +${sr && sr.fine}, the Church's note`,
  sm.gate.join() === 'Iron Sword' && !sm.fort.length && !!sr && sr.warned && sr.paid === 0 && !sr.kept && sr.fine === 50 && sr.note === 'sacrilege', [sm, sr]);
// S2252 (Michael's A on #1570): a tithe-ship's hail in Aurenne's waters. Declared cargo is entered and kept; refused, she searches one time
// in four by her id's stream: found, every load is taken and the nearest Aurenne town books theft (50 on the ledger); passed, nothing. The
// hail names the search and offers both answers; closed with no answer, it is a refusal.
const tt = await page.evaluate(() => { let t = null;
  for (let j = 0; j < GRID && !t; j++) for (let i = 0; i < GRID && !t; i++) { const c = getCell(i, j); if (c && c.sites) t = c.sites.find(s => s.kind === 'port' && nationAt(s.x, s.z) === 'aurenne') || null; }
  if (!t) return { none: true };
  let sea = null; for (let k = 0; k < 64 && !sea; k++) { const a = k * .7, d = 120 + (k % 8) * 40, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (worldH(x, z) < -4 && aurCoastNear(x, z)) sea = [x, z]; }
  const load = () => { for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i].type === 'cargo') BAG.splice(i, 1); const it = cargoItem('salt'); it.qty = 3; BAG.push(it); };
  const salt = () => (BAG.find(b => b.type === 'cargo' && b.cargo === 'salt') || { qty: 0 }).qty;
  const ids = { found: null, passed: null }; for (let k = 0; k < 200 && !(ids.found && ids.passed); k++) { const id = 'tithe:t' + k, f = seededRng('tithe', id + ':search')() < TITHE_SEARCH; if (f && !ids.found) ids.found = id; if (!f && !ids.passed) ids.passed = id; }
  const ship = id => ({ id, x: t.x, z: t.z }), led = () => { const S = titheSite(t.x, t.z); return S ? (fineRecAt(S.id) || { bounty: 0 }).bounty : -1; };
  const out = { port: t.name, sea: !!sea, land: aurCoastNear(t.x, t.z) };
  load(); let o = ship('tithe:decl'); titheHail(o); out.labels = [...document.querySelectorAll('#dlg-choices > button')].map(b => b.textContent.trim());
  out.greet = document.getElementById('dlg-text') ? document.getElementById('dlg-text').textContent : ''; out.decl = titheAnswer(o, true); try { closeDialog(); } catch (e) {}
  out.declKept = salt(); out.declared = JSON.stringify((worldState.tithe || {}).declared && worldState.tithe.declared.goods);
  load(); o = ship(ids.passed); let l0 = led(); _titheAsk = o; out.pass = titheAnswer(o, false); out.passKept = salt(); out.passFine = led() - l0;
  load(); o = ship(ids.found); l0 = led(); const n0 = (worldState.crimes || []).length; titheHail(o); try { closeDialog(); } catch (e) {} _titheT = 0; tickTithe(1);
  out.foundKept = salt(); out.foundFine = led() - l0; out.rec = (worldState.crimes || []).slice(n0).map(c => c.kind).join(); out.asked = _titheAsk === null;
  return out; });
console.log(JSON.stringify(tt));
check(`the tithe-ship off ${tt.port}: Aurenne's water within 300 m of its shore (${tt.sea}); the hail offers *${(tt.labels || []).join('* / *')}*; declared, 3 salt kept and entered; refused and passed, kept and no fine; refused by closing the hail and found, taken, the ledger +${tt.foundFine}`,
  !tt.none && tt.sea && !tt.land && (tt.labels || []).some(l => /^\d+\. Declare the cargo/.test(l)) && tt.labels.some(l => /^\d+\. Refuse\.$/.test(l)) && tt.declKept === 3 && /"salt":3/.test(tt.declared)
  && tt.passKept === 3 && tt.passFine === 0 && tt.foundKept === 0 && tt.foundFine === 50 && tt.rec === 'smuggle' && tt.asked, tt);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
