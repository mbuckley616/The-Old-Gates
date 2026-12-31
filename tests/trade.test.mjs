// One way to trade (Session 4090; src/game/trade.js): everybody who sells, buys or lets is traded with by the one key, before them; whoever talks as well has it at the
// foot of the talk's page, and the talk is as it was when the shop is shut; and nobody's answers open a shop. Everybody is every row of `addSellers`, of `ROWS`, every inn that lets a
// room and every stall of the market: a new trader is tried by being there, and one this suite cannot find is named.
import { open, suite } from './lib/kit.mjs';
const t = suite('trade'), g = await open({ width: 640, height: 360 }), page = g.page;
try {
  await page.goto(g.url + '?jump=wick-godric'); await page.waitForFunction(() => window.G && G.jumped && G.started && G.step, null, { timeout: 120000 });
  await page.evaluate(async () => {
    G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; G.patrolOff = true;
    const Q = await import('/src/game/quests.js'), { Trade } = await import('/src/game/trade.js'), { SELLERS } = await import('/src/game/sellers.js'), play = await import('/src/game/play.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const T = window.TR = { done: {}, bad: [], Talk: Q.Talk, ROWS: Trade.ROWS, SELLERS, wait, play };
    const key = () => { for (const w of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(w, { code: 'KeyG' })); };
    T.go = async (id) => { await G.jump(id); for (let i = 0; i < 80 && (G.jumped !== id && i < 20 || G.dark()); i++) { G.run(5, 1 / 30); await wait(20); } G.run(30, 1 / 30); G.foes.length && G.foes.forEach((f) => { if (f.ai === 'fight') f.ai = 'idle'; }); };
    /* stood at a place, the prompt is of one who trades, and the key opens `want`; then the same from their talk if they have one */
    T.trade = (name, want, talk) => {
      G.run(3, 1 / 30); const it = G.prompt, tr = it && it.trade; if (!tr) { T.bad.push(name + ': no trade before them (' + (it && it.label) + ')'); return false; }
      if (tr.why) { T.bad.push(name + ': ' + tr.why); return false; }
      const drawn = G.hud.prompt.querySelector('.pr-trade'); if (!drawn || !drawn.textContent.startsWith('G')) T.bad.push(name + ': not drawn');
      if (!!talk === !!tr.only) T.bad.push(name + (talk ? ': has a talk, and only trade is offered' : ': has no talk, and more is offered'));
      G.tap('trade'); G.run(2, 1 / 30); if (G.Panels.current !== want) { T.bad.push(name + ': opened ' + G.Panels.current); G.Panels.close(); return false; } G.Panels.close(); G.run(8, 1 / 30);
      if (tr.only) { G.tap('interact'); G.run(2, 1 / 30); if (G.Panels.current !== want) T.bad.push(name + ': the ordinary key opened ' + G.Panels.current); G.Panels.close(); G.run(8, 1 / 30); }
      if (talk) {
        G.tap('interact'); G.run(4, 1 / 30); const nid = T.Talk.nid, id = T.Talk.id, said = T.Talk.view && T.Talk.view.text, foot = G.hud.tTrade; if (!id) { T.bad.push(name + ': no talk'); return false; }
        if (!foot.textContent.startsWith('GTrade') && !/room/.test(foot.textContent)) T.bad.push(name + ': nothing at the foot of the page'); key(); G.run(2, 1 / 30); if (G.Panels.current !== want) T.bad.push(name + ': from the talk opened ' + G.Panels.current);
        G.Panels.close(); G.run(2, 1 / 30); if (T.Talk.id !== id || T.Talk.nid !== nid || T.Talk.view.text !== said || !G.hud.talk.classList.contains('on')) T.bad.push(name + ': the talk was not given back'); T.Talk.close(); G.run(8, 1 / 30);
      }
      T.done[name] = true; return true;
    };
    T.at = (x, z, y, out = 0) => { G.go(x, z + out, 0); const p = G.player; if (y !== undefined) { p.pos.y = y + 0.05; p.vel.set(0, 0, 0); } };
    /* a crowd is made in the time a frame leaves over (core/idle.js) */
    T.crowd = async () => { for (let i = 0; i < 60; i++) { G.run(4, 1 / 30); await wait(12); } };
    T.inn = async (zone, room) => { play.enterZone(zone); for (let i = 0; i < 60 && (G.zone !== zone || !G.control || G.dark()); i++) { G.run(4, 1 / 30); await wait(1); } let ok = false;
      for (const h of [11, 8, 19]) { G.sky.hour = h; G.run(90, 1 / 30); const c = G.roomfolk.people[0]; if (!c || c.gone) continue; for (const [dx, dz] of [[0, 1.8], [0, -1.8], [1.8, 0], [-1.8, 0], [0, 2.4], [2.4, 0], [-2.4, 0]]) { T.at(c.pos.x + dx, c.pos.z + dz, c.pos.y); G.run(3, 1 / 30); if (G.prompt && G.prompt.npc && G.askway.innOf(G.prompt.npc)) { ok = true; T.trade(room, 'rent', true); break; } } if (ok) break; } if (!ok) T.bad.push(room + ': no keeper at the desk'); };
    T.outdoors = () => { const seen = {}; for (const [id, pos] of G.sellers.selling()) if (!seen[id] && !T.done[id] && !SELLERS[id].talked) { seen[id] = 1; for (const o of [0, 1.2, -1.2, 2]) { T.at(pos.x, pos.z, pos.y, o); G.run(2, 1 / 30); if (G.prompt && G.prompt.s === SELLERS[id].spot) break; } if (G.prompt && G.prompt.s === SELLERS[id].spot) T.trade(id, 'shop', false); } };
    T.rooms = async (town) => {
      const by = {}; for (const id in SELLERS) { const r = SELLERS[id]; if (r.room && (town === 'coast') === !r.room.startsWith('iron')) (by[r.room] ||= []).push(id); }
      for (const room in by) { play.enterZone(room); for (let i = 0; i < 60 && (G.zone !== room || !G.control || G.dark()); i++) { G.run(4, 1 / 30); await wait(1); }
        for (const h of [11, 14.5, 9.5, 16.5]) { if (by[room].every((id) => T.done[id])) break; G.sky.hour = h; G.run(60, 1 / 30); for (const [id, pos] of G.sellers.selling()) if (by[room].includes(id) && !T.done[id]) { T.at(pos.x, pos.z, pos.y, 0); G.run(1, 1 / 30); if (G.prompt && G.prompt.s === SELLERS[id].spot) T.trade(id, 'shop', false); } } }
    };
    T.folk = (id, want, name = id) => { const f = G.folk.find((q) => q.talkId === id); if (!f) { T.bad.push(name + ': not there'); return; } for (const [dx, dz] of [[0, -1.6], [0, 1.6], [1.6, 0], [-1.6, 0], [0, -2.6], [2.4, 0]]) { T.at(f.pos.x + dx, f.pos.z + dz, f.pos.y); G.run(6, 1 / 30); if (G.prompt && G.prompt.npc === f) break; } T.trade(name, want, true); };
  });
  const step = (name, fn, arg) => page.evaluate(fn, arg).catch((e) => t.check(name + ' can be reached', false, e.message.slice(0, 300)));
  await step('Hearthwick', async () => { const T = TR; T.folk('godric', 'shop', 'wick-trader'); T.done.godric = T.done['wick-trader']; await T.go('wick-smith'); T.folk('dunstan', 'shop', 'wick-smith'); T.done.dunstan = T.done['wick-smith']; await T.go('horse-buy'); await T.crowd(); T.folk('wat', 'horse'); T.outdoors(); await T.go('wick-noon'); await T.crowd(); T.outdoors(); });
  await step('Ashenmoor', async () => { const T = TR; await T.go('market'); G.sky.hour = 11; await T.crowd(); for (const id of ['bram', 'mira', 'barnaby', 'corwin']) T.folk(id, 'shop'); T.folk('nessa', 'rent'); const M = (await import('/src/world/market.js')).Market; for (const s of M.spots) { T.at(s.x, s.z); G.run(4, 1 / 30); T.trade(s.id, 'shop', false); } T.stalls = M.spots.length; });
  await step('Ironhaven', async () => { const T = TR; await T.go('ironhaven-market'); await T.crowd(); T.outdoors(); G.sky.hour = 14; await T.crowd(); T.outdoors(); await T.rooms('iron'); await T.inn('iron-inn', 'iron-room'); });
  await step('the Coast', async () => { const T = TR; await T.go('coast-market'); G.sky.hour = 11; await T.crowd(); T.outdoors(); G.sky.hour = 15; await T.crowd(); T.outdoors(); await T.rooms('coast'); for (const [z, r] of [['coast-inn', 'coast-inn-room'], ['coast-hotel', 'coast-hotel-room'], ['coast-port-inn', 'coast-lodging']]) await T.inn(z, r); });
  await step('Wilf’s stall', async () => { const T = TR; await T.go('crew-stall'); await T.crowd(); G.sky.hour = 10; G.run(60, 1 / 30); T.folk('wilf_crew', 'shop', 'wilf-stall'); T.done.wilf_crew = T.done['wilf-stall']; });
  await step('the sea', async () => { const T = TR, M = () => G.seamarket; await T.go('sea-market'); for (let i = 0; i < 200 && !(M() && M().d); i++) { G.run(3, 1 / 30); await T.wait(30); } const b = M().q.b, p = G.player, v = p.pos.clone(); b.deck.world(b.master.x + 0.9, 0, b.master.z - 0.3, v); p.pos.set(v.x, b.deck.body.groundAt ? p.pos.y + 1 : p.pos.y, v.z); G.run(30, 1 / 30); T.trade('seamaster', 'shop', true); T.done['sea-' + b.people] = true; T.other = b.people; });
  await step('the Mark', async () => { const T = TR; await T.go('mark-mine-breaker'); G.S.c.level = 40; { const a = (await import('/src/world/mark-mine-folk.js')).askSpot(); T.at(a.x, a.z - 0.6, 0); } G.run(20, 1 / 30); const it = G.prompt, tr = it && it.trade; G.tap('trade'); G.run(3, 1 / 30); if (!tr || tr.why || T.Talk.id !== 'mark_breaker' || T.Talk.nid !== 'choose') T.bad.push('mark_breaker: ' + (it && it.label) + ' ' + JSON.stringify(tr) + ' ' + T.Talk.nid); else T.done.mark_breaker = true; T.Talk.close(); });
  const r = await page.evaluate(() => { const T = TR; if (T.other) T.done['sea-gate'] = T.done['sea-aurenne'] = true; /* (the two of them are one row, by whose the ship is) */ return { bad: T.bad, left: [...Object.keys(T.SELLERS), ...Object.keys(T.ROWS)].filter((k) => !T.done[k]), n: Object.keys(T.done).length, errs: G.errs.map(String).slice(0, 5) }; });
  t.check('everybody who trades is found by the suite', !r.left.length, r.left.join()); t.check('and trades by the one key, before them and in their talk, which is given back after', !r.bad.length, r.n + ' tried; ' + r.bad.join('; ')); t.check('nothing threw', !r.errs.length, r.errs.join(' | '));
  /* the mine's roof drops no stone on whoever is down in it (Session 4117; his note: they fell in the middle of a talk): a minute stood at its foot, where they fell, and neither the knock that warned of one nor the fall is heard */
  const roof = await page.evaluate(async () => { await TR.go('mark-mine-foot'); const was = G.sound.play; let n = 0; G.sound.play = function (name, o) { if (name === 'mm_knock' || name === 'mm_fall') n++; return was.call(this, name, o); }; G.run(1800, 1 / 30); G.sound.play = was; return n; });
  t.check('no stone falls in the mine on one who stands a minute at its foot', roof === 0, String(roof));
  /* the metalworker's third answer comes back to the other two, and the question of the blade is on her later list too (Session 4117; his note: that answer ended the talk, and the explanation could not be had again) */
  const her = await page.evaluate(async () => { const { Talk } = TR, o = {}; await TR.go('mark-mine-asks'); Talk.close(); delete G.S.c.met.mark_breaker; const a = (await import('/src/world/mark-mine-folk.js')).askSpot(); TR.at(a.x, a.z - 0.6, 0); G.run(20, 1 / 30); const open = () => { G.tap('interact'); G.run(30, 1 / 30); }, /* (by the key, as a player speaks to her: that is what marks her met) */ pick = (a) => { Talk.pick(Talk.view.options.indexOf(a)); G.run(30, 1 / 30); };
    open(); pick('I’ll mind my feet.'); o.back = Talk.id + ':' + Talk.nid + ': ' + Talk.view.text + ' ' + Talk.view.options.join(' / '); pick('What is that out there?'); o.then = Talk.nid; Talk.close();
    open(); const L = Talk.view.options, i = L.indexOf('What is that out there?'); o.later = Talk.nid === 'hub' && i >= 0 && L[i + 1] === 'What’s the old stone on the sledge?'; Talk.close(); return o; });
  t.check('the metalworker’s third answer leads back to the other two, and the blade can be asked of on a later visit', her.back === 'mark_breaker:mind: Mind your feet. What is that out there? / What do you make here? / That’s all.' && her.then === 'blade' && her.later, JSON.stringify(her));
  /* no answer of anybody's opens a shop; and one who will not trade says why, and opens nothing */
  const s = await page.evaluate(async () => { const T = TR, Q = await import('/src/game/quests.js'), out = []; for (const id in Q.TALK) for (const n in Q.TALK[id].nodes) for (const o of Q.TALK[id].nodes[n][1] || []) if (o[3] && /'shop'|Panels\.open/.test(String(o[3]))) out.push(id + ':' + n + ':' + o[0]);
    await T.go('wick-smith-told'); const D = G.folk.find((f) => f.talkId === 'dunstan'); T.at(D.pos.x, D.pos.z - 1.7, D.pos.y); G.run(6, 1 / 30); const tr = G.prompt && G.prompt.trade, why = tr && tr.why, grey = !!G.hud.prompt.querySelector('.pr-trade.is-off'); G.tap('trade'); G.run(3, 1 / 30); return { out, why, grey, shut: G.Panels.current === null && !T.Talk.id }; });
  t.check('no answer in a talk is the way to a shop', !s.out.length, s.out.join()); t.check('one who will not trade now says why, in grey, and opens nothing', !!s.why && s.grey && s.shut, JSON.stringify(s));
} catch (e) { t.fail(e); } finally { await g.close(); }
t.done();
