// The crew (Session 3953; docs/story/the-crew.md): each of the three errands at Portclare can be done to its end, and ends with somebody aboard; whoever is aboard has a place she carries
// them in, and a way to it; supper is one talk a night; and a passenger and a companion told to wait have a place in her too, the passenger until she is tied up where they are going.
import { open, suite } from './lib/kit.mjs';
const t = suite('crew'), game = await open({ width: 640, height: 360 }), page = game.page, errs = []; page.on('pageerror', (e) => errs.push(String(e)));
const begin = async (id) => {
  errs.push(...await page.evaluate(() => (window.G && G.errs) || []).catch(() => [])); await page.goto(game.url + '?jump=' + id); await page.waitForFunction((id) => window.G && G.jumped === id && G.started && G.control && G.crewmates && G.crewAshore && G.sail && G.sail.on, id, { timeout: 120000 });
  await page.evaluate(async () => {
    G.testing = true; G.noDraw = true; G.hud.drawMini = () => {}; window.T = (await import('/src/game/quests.js')).Talk; window.St = await import('/src/game/state.js'); window.run = (s) => { for (let i = 0; i < s; i++) G.run(30, 1 / 30); }; window.say = []; G.on('note', (n) => window.say.push(n));
    window.go = (x, z, y = 3.52) => { const p = G.player; p.pos.set(x, y, z); p.vel.set(0, 0, 0); G.run(16, 1 / 30); }; window.use = () => { const l = G.prompt && G.prompt.label; G.tap('interact'); G.run(8, 1 / 30); return l; };
    window.talk = (...want) => { const out = []; for (const w of want) { if (!T.id) { out.push('shut'); break; } const i = T.view.options.indexOf(w); if (i < 0) { out.push('no ' + w); break; } out.push(T.nid); T.pick(i); G.run(4, 1 / 30); } return out.join(' '); };
  });
};
try {
  await begin('crew-round');
  const round = await page.evaluate(async () => {
    const s = G.sail, C = G.crew, out = []; run(2); out.push(C.tiedAt(), C.round()); const { ROUND } = await import('/src/world/crew-ashore.js'); s.set = 1; const by = ([x, z]) => { s.x = x - 12; s.z = z - 8; s.v = 4; s.hitAt = 0; G.run(6, 1 / 30); };
    by(ROUND[1]); out.push(C.round()); by(ROUND[0]); by(ROUND[1]); out.push(C.round()); s.hitAt = G.t; G.run(3, 1 / 30); out.push(C.round()); ROUND.forEach(by); out.push(C.round(), !!St.S.w.flags['crew:home']);
    [s.x, s.z, s.yaw] = [613.2, 755.5, -0.227]; s.v = s.spin = 0; s.set = 0; run(3); out.push(!!St.S.w.flags['crew:home']); s.letGo(); run(9); const f = G.crewmates.F.gervase, d = s.ship.deck, p = G.player; d.world(f.l.x + 0.9, f.l.y + 0.02, f.l.z + 0.3, p.pos); p.deck = d; p.vel.set(0, 0, 0); G.run(60, 1 / 30); out.push(use()); talk('There’s a bunk, if you want it.', 'It’s yours.', '(You leave.)'); out.push(C.hers('gervase')); return out.join(',');
  });
  t.check('Gervase’s round: the floats in their order, a scrape begins it again, and it ends with her tied up', round === 'portclare,1,1,3,1,5,false,true,Talk to Gervase,true', round);

  /* the quest from the launch, the word at the wheel, the page, and what her carpenter is for (Session 4055) */
  await begin('crew-empty');
  const word = await page.evaluate(async () => {
    const { Gangway } = await import('/src/world/gangway.js');
    const out = [], P = G.Panels, key = (code) => { for (const k of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(k, { code })); }, f = St.S.w.flags, wheel = () => { const l = use(); return [l, P.current, G.sail.helm].join('/'); }; run(1);
    out.push(G.questmarks.marks().filter((m) => m.name === 'Four Bunks').map((m) => m.words).sort().join('/')); out.push(wheel()); key('Enter'); G.run(30, 1 / 30); out.push(P.current, G.sail.helm, !!f['crew:sailed']);
    out.push(wheel()); key('ArrowRight'); key('Enter'); G.run(30, 1 / 30); out.push(P.current, G.sail.helm); G.sail.letGo(); run(4); out.push(G.sail.helm, G.prompt && G.prompt.label, wheel()); G.sail.letGo(); run(1);
    const at = [G.sail.x, G.sail.z]; Gangway.free(); G.sail.x += 420; G.run(3, 1 / 30); out.push(!!f['crew:sailed']); [G.sail.x, G.sail.z] = at; return out.join(',');
  });
  t.check('with bunks empty the wheel is asked for twice: not yet, or sail anyway, and that is said again only when she has been away; and all three have a mark', word === 'Gervase/Sera/The cook,Take the wheel/bunks/false,,false,false,Take the wheel/bunks/false,,true,false,Take the wheel,Take the wheel//true,false', word);
  await begin('crew-page');
  const pageSeen = await page.evaluate(() => {
    const out = [use(), G.Panels.current, G.Panels.journal.state.ch], rows = [...document.querySelectorAll('.pn-cbunk .pn-nm')].map((e) => e.textContent); G.Panels.close(); G.run(5, 1 / 30);
    const w = St.S.w; w.flags.hull = true; w.hull = { hp: 46, holes: [{ s: 1, z: -6.2, k: 1 }, { s: -1, z: -6.95, k: 2 }] }; G.sail.trim(0); run(75); out.push(w.hull.holes.length, G.crewmates.F.gervase.place() !== undefined && !G.crewmends.st.hole); delete w.flags.hull; return out.concat(rows).join(',');
  });
  t.check('the list by the bunks opens the book at the crew, a name to a bunk; and Gervase shuts every hole in her by himself', pageSeen === 'Read the crew list,journal,crew,0,true,Gervase,An empty bunk,Idir,The last bunk', pageSeen);

  await begin('crew-lesson');
  const first = await page.evaluate(async () => {
    const { Gangway } = await import('/src/world/gangway.js'), { setFlag, flag } = await import('/src/game/state.js'), { signOn } = await import('/src/game/crew.js'), s = G.sail, L = G.lesson, run = (n) => { for (let i = 0; i < n * 3; i++) G.run(10, 1 / 30); }, out = [], shown = [];
    /* the third to say yes brings it on, and a crew made whole before this was written is not taught */
    setFlag('crew:lesson', false); run(1); out.push(L.at); setFlag('crew:idir', false); signOn('idir'); out.push(L.at); run(3); out.push(L.line);
    s.trim(1); run(3); s.x = 800; s.z = 652; s.yaw = -1.08; s.v = 8;
    for (let i = 0; i < 330; i++) { G.run(10, 1 / 30); if (L.line && !shown.includes(L.line)) shown.push(L.line); if (L.t > 2) { if (L.line === 'full') s.trim(2); if (L.line === 'chart') { G.Panels.open('map'); G.Panels.close(); } if (L.line === 'wheel') s.letGo(); } }
    out.push(shown.join(' '), L.line, L.at > 0);
    /* and one press ends it for good */
    setFlag('crew:lesson', L.LINES.findIndex((q) => q.id === 'supper') + 1); L.t = 0; run(4); const was = L.line; dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab' })); G.run(2, 1 / 30); dispatchEvent(new KeyboardEvent('keyup', { code: 'Tab' })); run(1); out.push(was, L.line, !!flag('crew:lesson'));
    return out.join();
  });
  t.check('the first day out: it comes with the third of them, one line after another as each is done, and one press ends it', first === '-1,0,cast,full wind chart wheel supper,,true,supper,,false', first);
  /* one place for words, one at a time, by weight; and nothing at the foot of the screen lies over anything else (Session 4096) */
  await begin('crew-lesson');
  const words = await page.evaluate(async () => {
    const W = G.words, H = G.hud, out = [], seen = []; G.on('words', (a, b) => seen.push(b)); G.hud.root.style.opacity = 1; const box = () => (W.el.classList.contains('on') ? W.el.children[0].textContent + ':' + W.el.children[1].textContent.slice(1, -1) : '-');
    G.run(90, 1 / 30); const l = box(); out.push(l.split(':')[0]); W.say('Sera', 'A sail.', 'call'); W.say('Renaud', 'Come home.', 'word'); G.run(60, 1 / 30); out.push(box() === l); G.run(150, 1 / 30); G.lesson.over(); G.run(30, 1 / 30); out.push(box()); G.run(200, 1 / 30); out.push(seen.join('/'));
    W.say('Sera', 'One.', 'call'); W.say('Sera', 'Two.', 'call'); G.run(20, 1 / 30); out.push(box()); G.emit('shout', 'Mildred', 'Sera', 'Left!', 2); G.run(5, 1 / 30); out.push(box()); G.run(240, 1 / 30); out.push(box());
    W.teach({ who: 'Gervase', say: 'Let go of the wheel. She’ll go on as you’ve set her, and you can walk about.', key: 'E' }); for (const t of ['Saved', 'She has touched. Her sails are in.', 'The harbour master has written her name in his book of ships']) G.emit('note', t); G.run(3, 1 / 30); H.boss.classList.add('on'); H.prompt.classList.add('on');
    const r = ['.words.on', '.boss.on', '.prompt.on', '.ship-sail', '.notes', '.track', '.vitals', '.compass'].map((q) => [q, H.root.querySelector(q).getBoundingClientRect()]).filter((q) => q[1].width), bad = []; r.forEach(([a, x], i) => r.slice(i + 1).forEach(([b, y]) => { if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) bad.push(a + b); })); H.boss.classList.remove('on'); W.teach(null); return [...out, r.length, bad.join(' ')].join();
  });
  t.check('one place for words: the lesson over the crew, who wait and are let go when stale; a shout over both; and at the wheel nothing lies over anything', words === 'Gervase,true,Renaud:Come home.,Come home.,Sera:One.,-,-,8,', words);
  const once = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), { startTalk } = await import('/src/game/play.js'), out = []; for (const id of ['gervase', 'sera', 'idir']) { const f = G.crewmates.F[id], l = []; for (let i = 0; i < 10 && G.crewQuiet.left(id); i++) { startTalk(f.id, f); l.push(G.hud.full); Talk.close(); G.run(5, 1 / 30); } out.push(l.length === new Set(l).size && l.length < 7 && l.length > 3, f.mute === true); } return out.join();
  });
  t.check('each of the crew says a thing once, and then there is nothing to press until she is somewhere else, but for the cook, who can be asked for another supper', once === 'true,true,true,true,true,false', once);
  await begin('crew-watch');
  const watch = await page.evaluate(() => {
    const M = G.crewmates, w = G.crewAshore.w, out = []; run(2); out.push(use()); G.run(6, 1 / 30); talk('Sera. You’re alive.', 'What are you guarding?', 'When did you last sleep?', 'Let me stand your watch.', 'One night. I’ll wake you at dawn.', '(You take the watch.)');
    const until = (f, n = 40) => { for (let i = 0; i < n && !f(); i++) run(1); return !!f(); }; out.push(until(() => w.step === 'lamp' && !w.lit)); go(597.2, 759.6); out.push(use()); out.push(until(() => w.step === 'renaud')); go(596.6, 769); until(() => M.F.renaud && Math.abs(M.F.renaud.pos.x - 594) < 0.4 && !M.F.renaud.busy()); go(595.1, 767.4); out.push(use());
    until(() => w.step === 'finn' && M.F.finn && M.F.finn.zone === 'coast' && !M.F.finn.busy() && M.F.finn.pos.x > 597); go(596.6, 766.2); out.push(use()); talk('She is.', 'From here. Quietly.', 'Bed, Finn.', 'Then go back to your window.'); out.push(until(() => St.S.w.flags['crew:watch']), G.sky.hour > 5.9 && G.sky.hour < 6.5); run(2); go(598.2, 767.6); out.push(use()); talk('Nothing.', 'There’s a bunk on my ship, if you want it.', 'No. Only a stair.', 'You are.', 'Come aboard.'); out.push(G.crew.hers('sera')); return out.join(',');
  });
  t.check('Sera’s watch: a lamp, the harbour master and Finn, and then it is morning', watch === 'Talk to Sera,true,Light the lamp again,true,Turn him round,Talk to Finn,true,true,Talk to Sera,true', watch);

  await begin('crew-soups');
  const soup = await page.evaluate(async () => {
    const { fire } = await import('/src/world/crew-ashore.js'), out = []; run(2); out.push(use()); G.run(6, 1 / 30); talk('What are you cooking?', 'I’ll try them.', '(You pick up the spoon.)'); const all = () => { for (const x of [-0.8, 0, 0.8]) { go(...fire(x, -0.85)); out.push(use()); run(4); out.push(T.nid); talk('(You put the spoon down.)'); } go(...fire(0, -1.1)); use(); G.run(6, 1 / 30); };
    all(); talk('The first.', 'Let me try again.'); out.push(G.crew.tasted()); all(); talk('The second.', 'Then why did you put salt in?', 'There’s a stove on my ship.', 'Not at all.', 'There’s a table.', 'Come aboard.'); out.push(G.crew.hers('idir')); return out.join(',');
  });
  const three = 'Taste the first soup,one,Taste the second soup,two,Taste the third soup,three'; t.check('Idir’s soups: three to taste, a wrong answer costs tasting them again, and the second is the bad one', soup === `Talk to Idir,${three},false,${three},true`, soup);

  await begin('ship-supper');
  const sup = await page.evaluate(() => {
    const M = G.crewmates, d = G.sail.ship.deck, p = G.player, out = []; St.setMeal('fish'); run(4); d.world(0.55, -0.78, -3.0, p.pos); p.deck = d; p.vel.set(0, 0, 0); G.run(16, 1 / 30); p.hp = 20; const st = p.stamMax, back = p.regenK; out.push(use()); run(3); out.push(T.id); /* one answer, and then you eat: a question you have asked is still there beside it (Session 4165) */ let asked = '', kept = null; for (let i = 0; i < 9 && T.id; i++) { const o = [...T.view.options]; if (asked) { kept = o.includes(asked) === asked.includes('?') && o[o.length - 1] === '(You eat.)'; T.pick(o.length - 1); } else { if (o[0] !== '…') asked = o[0]; T.pick(0); } G.run(4, 1 / 30); } out.push(kept); run(1); M.getUp(); G.run(20, 1 / 30); out.push(p.mode, M.prompt() && M.prompt().label, St.S.w.flags['crew:suppers']); const more = () => (p.stamMax / st).toFixed(2) + ' ' + (p.regenK / back).toFixed(2); out.push(p.hp === p.hpMax, more(), document.querySelector('.fed.on') ? 'Well fed' : 'none', St.setFed(3));
    St.S.w.day++; run(2); out.push(more(), !!document.querySelector('.fed.on')); return out.join(',');
  });
  t.check('supper: your chair, one talk, no second that night; it mends you, and you are well fed until the next day’s', sup === 'Sit down to supper,crew_supper,true,move,Sit at the table,1,true,1.16 1.16,Well fed,false,1.00 1.00,false', sup);
  /* what is for supper (Session 4105): chosen on the page by the keys or of the cook himself, not while the table is laid; each is a bar of its own for a day; and a supper from before there were three is as it was */
  await begin('crew-meals');
  const meals = await page.evaluate(async () => {
    const { startTalk } = await import('/src/game/play.js'), K = G.meals, P = G.Panels, p = G.player, out = [], key = (...l) => { for (const code of l) for (const k of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(k, { code })); }, bars = () => [p.hpMax, p.stamMax, p.mpMax].join('/'), on = () => (document.querySelector('.pn-cmeal.is-on') || { dataset: {} }).dataset.meal || 'none';
    G.crewpage.open('idir'); out.push(on(), !!K.next()); key('Enter', 'ArrowDown', 'ArrowDown', 'Enter'); out.push(on(), St.S.w.meal); P.close(); const f = G.crewmates.F.idir; for (let i = 0; i < 9 && G.crewQuiet.left('idir'); i++) { startTalk(f.id, f); T.close(); G.run(4, 1 / 30); }
    startTalk(f.id, f); out.push(T.nid); T.pick(0); out.push(T.nid, K.next()); T.close(); run(4); out.push(G.sky.hour > 19, K.ask('fish'), K.next()); const was = bars(); for (const m of ['stew', 'fish', 'soup', null]) { St.S.c.fed = null; St.recalc(); St.setFed(3, m); out.push(m + ' ' + bars()); } St.S.c.fed = null; St.recalc(); out.push(bars() === was, G.crewmates.T.laid[Object.keys(G.crewmates.T.laid)[0]].visible); return out.join(',');
  });
  t.check('three suppers: chosen by the keys or of the cook, not once the table is laid, and each makes one bar longer for a day', /^none,true,soup,soup,menu,stew,stew,true,false,stew,stew 151\/110\/100,fish 130\/128\/100,soup 130\/110\/132,null 130\/128\/100,true,true$/.test(meals), meals);
  await begin('ship-supper'); await page.evaluate(() => { St.setMeal('fish'); St.setFlag('crew:suppers', 1); run(2); });
  /* the word goes round (Session 4054): the pointer is let go for the answers, which a mouse can click; one speaks, with their mouth and their hand, and nobody else moves theirs; and the view is given back */
  const turnOf = await page.evaluate(() => {
    const M = G.crewmates, d = G.sail.ship.deck, p = G.player, V = THREE.Vector3, had = G.Input.release; window.freed = 0; G.Input.release = function () { window.freed++; return had.call(this); }; St.S.w.day++; G.sky.hour = 19.1; run(2); d.world(0.55, -0.78, -3.0, p.pos); p.deck = d; p.vel.set(0, 0, 0); G.run(16, 1 / 30); window.yaw0 = G.cam.yaw - d.yaw; use(); for (let i = 0; i < 90 && !T.id; i++) G.run(1, 1 / 30); G.run(8, 1 / 30);
    /* over so many frames: only the one whose line it is has a mouth and a hand at work, and the rest look at them */
    window.hands = (n) => { const F = M.F, k3 = ['gervase', 'sera', 'idir'], him = k3.find((k) => F[k] === T.npc); let ok = true; for (let i = 0; i < n; i++) { G.run(1, 1 / 30); for (const k of k3) { const c = F[k].c, me = k === him; if (c.doing !== 'supper' || F[k].rig.talking !== me || (me ? c.act < 0.5 : c.act > 0.05 || c.bite > 0 || F[k].heeds !== T.npc)) ok = false; } } return [ok, him]; };
    T.pick(0); /* (what is for supper) */ G.run(18, 1 / 30); T.pick(0); G.run(18, 1 / 30); return [T.id, window.freed > 0, T.view.options.length, hands(12)].join(',');
  });
  await page.waitForTimeout(400); { const b = await page.locator('.t-opt').first().boundingBox(); await page.mouse.click(b.x + 20, b.y + b.height / 2); }
  const back = await page.evaluate(() => { const out = [T.nid]; for (let i = 0; i < 9 && T.id; i++) { T.pick(0); G.run(40, 1 / 30); } run(6); out.push(T.id, Math.abs(G.cam.yaw - G.sail.ship.deck.yaw - window.yaw0) < 0.02, G.cam.narrow || 0, G.cam.most || 0, ['gervase', 'sera', 'idir'].every((k) => !G.crewmates.F[k].heeds && !G.crewmates.F[k].mood)); G.crewmates.getUp(); run(1); return out.join(','); });
  t.check('at table one speaks and the others keep still, a mouse can click the answers, and the view is given back', turnOf === 'crew_supper,true,1,true,idir' && back === 's2,,true,0,0,true', turnOf + ' | ' + back);
  const ride = await page.evaluate(async () => {
    const C = G.crew, M = G.crewmates, d = G.sail.ship.deck, p = G.player, out = [], l = (f) => d.local(f.pos, new THREE.Vector3()), { Nav } = await import('/src/actors/shipmate.js'); const was = l(M.F.sera); G.sail.yaw += 0.6; run(1); out.push(l(M.F.sera).distanceTo(was) < 1e-6);
    /* every place they go to has a way to it from the deck */
    const at = [...Object.values(M.G_), ...Object.values(M.S_), ...Object.values(M.I_), ...Object.values(M.P.bed), ...Object.values(M.P.chair), ...Object.values(M.GUEST)]; const lost = at.filter((q) => !Nav.way({ x: 0.4, y: 2.1, z: 3.2 }, { x: q.x, y: d.body.groundAt(q.x, q.z, q.y + 0.2), z: q.z })).length; out.push(Nav.of === d, lost);
    /* in a talk the view stays aboard with you, however she goes */
    { const { startTalk } = await import('/src/game/play.js'), f = M.F.sera; d.world(l(f).x, l(f).y, l(f).z + 1.2, p.pos); p.deck = d; p.vel.set(0, 0, 0); G.run(4, 1 / 30); startTalk('sera_crew', f); G.run(20, 1 / 30); const v = () => d.local(G.cam.cut.pos, new THREE.Vector3()), a = v(); for (let i = 0; i < 20; i++) { G.sail.x += 1; G.sail.yaw += 0.02; G.run(1, 1 / 30); } out.push(v().distanceTo(a) < 0.05); T.close(); run(2); }
    C.rider('ada', { name: 'Ada', look: 'nadira' }); C.takeAboard('ada', 'portclare'); run(2); out.push(C.aboard().length, M.F['rider:ada'].place() === M.P.chair.guest); C.setDown('ada', 'portclare'); run(1); out.push(C.riding().length, M.F['rider:ada'].rig.root.visible);
    G.beside('soldier'); run(2); const a = G.ally, put = (x, y, z, b) => { d.world(x, y, z, b.pos); b.vel.set(0, 0, 0); b.deck = d; b.deckK = 1; }; put(1.2, 2.12, 3.4, a); put(0.2, 2.12, 3.2, p); run(2); a.bid(p); run(1); out.push(C.allyWaits()); put(0.6, 1.52, 8, p); run(3); G.sail.yaw += 0.4; run(1); const q = l(a); out.push(!!a.waiting, Math.hypot(q.x, q.z + 6.62) < 0.3); G.beside(null); return out.join(',');
  });
  t.check('she carries them where they stand, each place has a way to it, and a passenger and a companion have a place', ride === 'true,true,0,true,4,true,0,false,true,true,true', ride);
  /* THE RULE: nobody is at a place who is not in it, however they came there (Session 4069). Each walks to the table as raiders come alongside, from wherever the hour has them, on a fast machine
     and a slow one, and back again; and one who has been put on the deck over their own chair is not left there */
  const placed = await page.evaluate(async () => {
    const M = G.crewmates, { strayed } = await import('/src/actors/shipmate.js'), k3 = ['gervase', 'sera', 'idir'], F = k3.map((k) => M.F[k]), bad = [], hour = G.sky.hour, at = [G.raid.on, G.raid.phase]; let walked = 0;
    const go = (hz, n) => { for (let i = 0; i < n * hz; i++) for (const f of F) { f.sits(1 / hz, 3); if (f.busy()) walked++; } }, look = (tag) => { for (const f of F) if (!f.aboard || !f.place() || strayed(f.l, f.place()) || f.astray) bad.push([tag, f.id, ...f.l.toArray().map((v) => v.toFixed(1))].join(' ')); };
    /* once to where each is in a raid now (world/crewfight.js; Session 4068), and then to the table, which is what went wrong */
    const B = G.beside_crew, own = B.place, table = (id) => (G.raid.on && M.P.chair[id]) || undefined;
    for (const h of [10.1, 8.2, 10.1, 16.4]) { G.sky.hour = h; G.raid.on = false; M.settle(); go(30, 0.2); look('set ' + h); for (const hz of [144, 30]) { G.raid.on = true; G.raid.phase = 'fight'; go(hz, 50); look('below ' + h + ' at ' + hz); G.raid.on = false; go(hz, 50); look('back ' + h + ' at ' + hz); } B.place = table; }
    G.raid.on = true; go(30, 50); const f = M.F.idir; f.l.y = 2.1; f.sits(1 / 30, 3); const mended = f.place() === M.P.chair.idir && !strayed(f.l, f.place()); B.place = own; [G.raid.on, G.raid.phase] = at; G.sky.hour = hour; M.settle(); run(1); return [bad.length, walked > 9000, mended, ...bad.slice(0, 6)].join(',');
  });
  t.check('nobody is at the table, or at any place, who is not there: walked below and back at two speeds, and put right if they stray', placed === '0,true,true', placed);
  const thrown = [...errs, ...await page.evaluate(() => G.errs)]; t.check('nothing was thrown', !thrown.length, thrown.slice(0, 3).join(' | '));
} catch (e) { t.fail(e); } finally { await game.close(); }
t.done();
