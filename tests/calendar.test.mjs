// The calendar the world keeps (Session 497, Michael's C on DECISION #132, part B; docs/design/journal-and-calendar.md):
// a seven-day week with a day to each god, 28-day months, twelve months in four seasons, begun on the first day of the
// first autumn month (calDay; the names in CAL are the quest writer's since Session 549, the week opening on Hearthday, the years of the Peace). First rule on it: on its god's own day a shrine's boon
// lasts twice as long, two days; on any other day one, and the altar still answers once a day.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();

// 0. S3009 — the count and the clock read the same hour (abs % 1440 is the clock): a new game starts both at 6h, forceTime carries
// the count forward to the next minute of its hour, and a save whose count began at 0 while the clock began at 6h is carried on
const k = await page.evaluate(() => {
  const rd = () => ({ gtm: worldState.gameTimeMinutes, abs: worldState.gameTimeAbsMinutes });
  const fresh = rd(); const t0 = worldState.gameTimeAbsMinutes, g0 = worldState.gameTimeMinutes;
  worldState.gameTimeAbsMinutes = 1440; worldState.gameTimeMinutes = 0; forceTime(8); const at8 = rd(), wd8 = calDay().day.name, dawn = mountDawnAfter(at8.abs) - at8.abs;
  forceTime(5); const at5 = rd();
  worldState.gameTimeAbsMinutes = 3 * 1440 + 120; worldState.gameTimeMinutes = 480; const moved = clockAlign(), old = rd();
  worldState.gameTimeAbsMinutes = t0; worldState.gameTimeMinutes = g0; clockAlign();
  return { fresh, at8, wd8, dawn, at5, moved, old };
});
console.log(JSON.stringify(k));
check('a new game: the count reads the clock\'s hour', Math.abs(k.fresh.abs % 1440 - k.fresh.gtm) < 0.01, k.fresh);
check('forceTime(8) on Stoneday at midnight: the count is Stoneday 8h, and a bolted beast is home at the next 5h, 21 hours on', k.at8.abs === 1440 + 480 && k.wd8 === 'Stoneday' && k.dawn === 21 * 60, k);
check('forceTime(5) after 8h: the count goes on to the next morning, never back', k.at5.abs === 2 * 1440 + 300, k.at5);
check('a count six hours behind its clock (an old save) is carried forward to the clock\'s hour', k.moved === 360 && k.old.abs === 3 * 1440 + 480, k);

// 1. the arithmetic
const c = await page.evaluate(() => {
  const at = d => calDay(d * 1440 + 600);
  return { d0: at(0), d6: at(6), d7: at(7), d27: at(27), d28: at(28), d84: at(84), d335: at(335), d336: at(336), d167: at(167), d168: at(168), names: CAL.days.map(x => x.name), m0: CAL.monthNames[at(0).month], line: [gameDateLine(600), gameDateLine(600, null, 'date'), gameDateLine(13 * 1440 + 1300, null, 'short'), gameDateLine(13 * 1440 + 1300, null, 'time'), gameDateLine(168 * 1440, null, 'day'), gameDateLine(200 * 1440 + 30)], godsDay: [isGodsDay('teallach', 0), isGodsDay('teallach', 1440), isGodsDay('teallach', 7 * 1440 + 1439)] };
});
console.log(JSON.stringify(c).slice(0, 1200));
check('day one is the first of the week, the first of the month, in autumn, Hearthday, the 27th year', c.d0.weekday === 0 && c.d0.god === 'teallach' && c.d0.day.name === 'Hearthday' && c.d0.dom === 1 && c.d0.season === 'autumn' && c.m0 === 'Reaping' && c.d0.year === 27, c.d0);
check('seven days to the week, a god to each, the Guest\'s last; the eighth day is the first again', c.d6.god === 'guest' && c.d7.weekday === 0 && c.names.length === 7 && new Set(c.names).size === 7, { d6: c.d6, d7: c.d7 });
check('28 days to the month: a weekday keeps its dates (the 1st is always the first day)', c.d27.dom === 28 && c.d28.dom === 1 && c.d28.month === c.d0.month + 1 && c.d28.weekday === 0, { d27: c.d27, d28: c.d28 });
check('three months to a season, twelve to a year: 84 days on is winter; the year turns with the first month, 168 days on; 336 days on is the same date a year later', c.d84.season === 'winter' && c.d167.year === 27 && c.d168.year === 28 && c.d168.month === 0 && c.d168.season === 'spring' && c.d336.year === 28 && c.d336.month === c.d0.month && c.d336.dom === 1 && c.d336.weekday === 0, { d84: c.d84, d167: c.d167, d168: c.d168, d336: c.d336 });
check('the date line at its four lengths (docs/quest_drafts.md §4): full, date, short, time; the year turns with Thaw', JSON.stringify(c.line) === JSON.stringify(['Hearthday, the 1st of Reaping, in the 27th year of the Peace · 10:00 am', 'Hearthday, the 1st of Reaping, in the 27th year of the Peace', 'Guestday 14 Reaping · 9:40 pm', '9:40 pm', 'Hearthday, the 1st of Thaw', 'Skyday, the 5th of Lambing, in the 28th year of the Peace · 12:30 am']), c.line);
check('isGodsDay reads the whole day', JSON.stringify(c.godsDay) === '[true,false,true]', c.godsDay);

// 2. a shrine on its god's day and on another
const id = await page.evaluate(() => { let best = null, bd = 1e9; for (const c of CELLS.values()) for (const s of c.sites) if (s.kind === 'shrine' && godOf(s).boon) { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s.id; } } return best; });
check('a shrine to try', !!id, id);
await g.settle(id); await page.evaluate((id) => { const t = WORLD.siteAnywhere(id); px = t.x; pz = t.z + 3; }, id); await page.waitForTimeout(3000);
const r = await page.evaluate(() => {
  const S = [...SETTLE.values()].find(S => S.site.kind === 'shrine' && S.altar && S.god && S.god.boon);
  if (!S) return { none: [...SETTLE.values()].map(S => [S.site.kind, !!S.altar, S.god && S.god.key]) };
  const god = S.god, idx = CAL.days.findIndex(d => d.god === god.key);
  const pray = (dayN) => { worldState.gameTimeAbsMinutes = dayN * 1440 + 600; worldState.gameTimeMinutes = 600; px = S.altar.x + 1; pz = S.altar.z; ACTIVE_BUFFS.length = 0;
    let msg = ''; const sm = window.showMsg; window.showMsg = (t) => { msg = t; }; try { shrineInteract(); } finally { window.showMsg = sm; }
    const b = ACTIVE_BUFFS.find(b => b.label === god.boon.label); return { msg, rem: b ? b.remaining : null }; };
  delete (worldState.shrines || {})[S.site.id];
  const own = pray(14 + idx);
  const again = pray(14 + idx);
  delete worldState.shrines[S.site.id];
  const other = pray(14 + (idx + 1) % 7);
  return { site: S.site.name, god: god.en, dayName: CAL.days[idx].name, own, again, other };
});
console.log(JSON.stringify(r));
check('on its god\'s own day the boon lasts two days, and it says so', r && r.own.rem === 3600 && r.own.msg.startsWith(`It is ${r.dayName}. You are restored`) && /two days/.test(r.own.msg), r);
check('prayed again the same day, the altar is quiet', r && /The altar is quiet/.test(r.again.msg), r && r.again);
check('on another day the boon lasts one, as before', r && r.other.rem === 1800 && /until tomorrow/.test(r.other.msg), r && r.other);
// Session 3071 — seasons in play B (Michael's B on #2448): the garden's year (a bed sown in spring or summer ready in 5 days, autumn 7,
// winter 10; Aurenne's 5 all year; kept on the bed, so a bed sown before keeps 5) and the inn's meal ×1.25 in Wolfmonth and Lean.
await g.settle('dunmore');
const yr = await page.evaluate(() => { const t0 = worldState.gameTimeAbsMinutes, noon = t0 % 1440; const at = n => n * 1440 + noon; const out = {};
  const S = WORLD.settle.get('dunmore');
  const h = S.houses.find(x => x.type === 'home'); const isle = houseIsle(h); const keepOwn = h.ownedByPlayer; h.ownedByPlayer = true;
  /* an Aurenne house: a stand-in at an Aurennais port, which houseIsle reads */ const aur = WORLD.allPorts().find(p => WORLD.cargoNation(p) === 'aurenne');
  const ha = { siteId: aur && aur.id, doorX: aur && aur.x, doorZ: aur && aur.z };
  out.isle = isle; out.aurIsle = houseIsle(ha);
  out.days = [0, 84, 168, 252].map(n => [calDay(at(n)).season, gardenDaysFor(h, at(n)), gardenDaysFor(ha, at(n))]);
  /* sow a bed in Leaffall, gather it in Culling: 7 days, not 5 */
  const r = homeFitRec(h); const fitted = r.fit.includes('garden'); if (!fitted) r.fit.push('garden'); const own = homeMine(h);
  const L = gardenBeds(h); const keep0 = L[0]; L[0] = null; bagAdd(secondItem('oats', 1));
  worldState.gameTimeAbsMinutes = at(52); const sown = gardenPlant(h, 0, 'second', 'oats'); out.sown = { done: sown.done, why: sown.why, d: L[0] && L[0].d, left: L[0] && gardenLeft(L[0]) };
  worldState.gameTimeAbsMinutes = at(57); out.at5 = gardenReady(L[0]); worldState.gameTimeAbsMinutes = at(59); out.at7 = gardenReady(L[0]);
  out.old = gardenDays({ at: 0 }); L[0] = keep0; h.ownedByPlayer = keepOwn; bagTake(b => b.second === 'oats', 9); if (!fitted) homeUnfit(h, 'garden');
  /* the inn's meal */
  const keepH = currentHouse; const stew = SHOP_STOCK.inn.find(i => i.name === 'Hot Stew'), pot = SHOP_STOCK.inn.find(i => i.name === 'Health Potion');
  currentHouse = { type: 'inn', name: 'Test Inn', siteId: S.id || S.def && S.def.id };
  const row = n => { worldState.gameTimeAbsMinutes = at(n); return [CAL.monthNames[calDay().month], shopCost(stew), shopCost(pot), innLeanMul(stew)]; };
  out.inn = [row(0), row(112), row(140), row(168)];
  currentHouse = { type: 'misc', name: 'Test Shop', siteId: S.id || S.def && S.def.id }; worldState.gameTimeAbsMinutes = at(112); out.shop = shopCost(stew);
  currentHouse = keepH; worldState.gameTimeAbsMinutes = t0; out.own = own; return out; });
console.log(' year', JSON.stringify(yr));
check(`a bed's days by the season sown: ${yr.days.map(d => d[0] + ' ' + d[1]).join(', ')} at home (${yr.isle}); Aurenne (${yr.aurIsle}) ${yr.days.map(d => d[2]).join(', ')}`,
  yr.isle === 'gatelands' && yr.aurIsle === 'aurenne' && yr.days.map(d => d[0] + d[1] + d[2]).join() === 'autumn75,winter105,spring55,summer55', yr.days);
check(`oats sown in Leaffall keep 7 days (${yr.sown.d}, “${yr.sown.left}”): not ready at 5 in Culling, ready at 7; a bed saved before reads ${yr.old}`,
  yr.sown.done && yr.sown.d === 7 && yr.sown.left === '7 d' && !yr.at5 && yr.at7 && yr.old === 5, yr);
check(`the inn's meal is ×1.25 in Wolfmonth and Lean (Hot Stew ${yr.inn.map(r => r[0] + ' ' + r[1]).join(', ')}), not its potion (${yr.inn.map(r => r[2])}) and not at a shop (${yr.shop})`,
  yr.inn.map(r => r[3]).join() === '1,1.25,1.25,1' && yr.inn[1][1] > yr.inn[0][1] && yr.inn[2][1] === yr.inn[1][1] && yr.inn[3][1] === yr.inn[0][1] && new Set(yr.inn.map(r => r[2])).size === 1 && yr.shop === yr.inn[0][1] && yr.inn[1][0] === 'Wolfmonth' && yr.inn[2][0] === 'Lean', yr);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
