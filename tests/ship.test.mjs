// The One Tag (Session 3931; docs/story/the-ship.md): the quest that gives you your ship can be walked from Renaud's tag to her berth, with no power, a part found before one is told
// of it counting; what the four say is the page's own words; her name is letters and nothing else wherever it is kept.
import { open, suite } from './lib/kit.mjs';
const t = suite('ship'), game = await open({ width: 640, height: 360 }), page = game.page, errs = []; page.on('pageerror', (e) => errs.push(String(e)));
try {
  await page.goto(game.url + '?jump=coast-one-tag-yard'); await page.waitForFunction(() => window.G && G.jumped === 'coast-one-tag-yard' && G.started && G.region === 'coast' && G.oneTag && G.tagfolk && G.launch, null, { timeout: 120000 });
  await page.evaluate(async () => {
    G.testing = true; G.noDraw = true; G.hud.drawMini = () => {}; window.Q = await import('/src/game/quests.js'); window.St = await import('/src/game/state.js');
    window.go = (x, z, y) => { G.go(x, z, 0); if (y !== undefined) G.player.pos.y = y; G.run(40, 1 / 30); }; window.use = () => { G.tap('interact'); G.run(6, 1 / 30); }; window.label = () => G.prompt && G.prompt.label;
    /* through a talk: the answers named, then each not given yet, then the last */
    window.talk = (...want) => { const did = new Set(), out = []; for (let i = 0; i < 24 && Q.Talk.id; i++) { const L = Q.Talk.view.options; out.push(Q.Talk.nid); let k = L.findIndex((s) => want.some((w) => s.includes(w)) && !did.has(s)); if (k < 0) k = L.findIndex((s) => !did.has(s)); if (k < 0) k = L.length - 1; did.add(L[k]); Q.Talk.pick(k); G.run(3, 1 / 30); } G.run(80, 1 / 30); return out.join(' '); };
  });
  const off = await page.evaluate(async () => {
    const off = [], say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|');
    for (const [id, file] of [['ship_thurstan', 'thurstan'], ['renaud', 'renaud'], ['gervase', 'gervase'], ['thibault', 'thibault']]) {
      const d = await (await fetch(`/docs/story/talk/draft-ship-${file}.json`)).json(), W = G.sitters.PEOPLE[id].words;
      for (const n in d.nodes) { const a = d.nodes[n], b = W.nodes[n]; if (!b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label).join('|') !== b.opts.map((o) => o[0]).join('|')) off.push(id + ':' + n); }
    }
    return off;
  });
  t.check('Thurstan, Renaud, Gervase and Thibault say the page’s words', !off.length, off.join(', '));
  const names = await page.evaluate(() => ['Grey Heron', '  <b>Wren</b> ', 'Mary-Ann’s', "Bram's Own", '1234', 'Árd na Gaoithe', 'A name that is a great deal too long for her', '', null].map((n) => G.oneTag.cleanName(n)));
  t.check('a name is letters, spaces, a hyphen and an apostrophe, twenty at the most', names.join('|') === 'Grey Heron|bWrenb|Mary-Ann’s|Bram’s Own||Árd na Gaoithe|A name that is a gre||', names.join('|'));
  const walk = await page.evaluate(() => {
    const T = G.oneTag, S = St.S, st = () => Q.stage('one_tag'), out = []; T.cut('mast');   /* found before anybody spoke of it */
    go(550.5, 829); out.push(label()); use(); talk(); out.push(st());
    out.push(label()); use(); talk(); out.push(T.fitted('mast'));
    go(310.6, 650, 36.5); out.push(label()); use(); talk('sail', 'Gervase needs it'); out.push(T.loose('sails')); T.cut('rudder');
    for (let i = 0; i < 2; i++) { go(550.5, 829); use(); talk(); } out.push(T.whole(), st());
    go(400, 700); go(589.5, 838.5); out.push(label()); use(); talk('The Patience'); out.push(T.shipName()); return out.join(',');
  });
  t.check('the tag, three parts in any order, and her name', walk === 'Talk to Gervase,20,Talk to Gervase,true,Talk to Thibault,true,true,30,Talk to Gervase,Patience', walk);
  const down = await page.evaluate(() => {
    const S = St.S, p = G.player, out = []; G.sky.hour = 15; window.said = []; window.cups = [0, 0]; G.on('words', (who) => said.push(who)); go(576.7, 841.2); out.push(label()); use(); G.run(120, 1 / 30); out.push(G.sky.hour > 18.3 && G.sky.hour < 20 ? 'evening' : G.sky.hour, G.tagfolk.F.town.length > 8);
    p.yaw = G.cam.yaw = 0; G.hold('attack', true); for (let i = 0; i < 60 && !G.launch.st.on; i++) G.run(1, 1 / 30); G.hold('attack', false); out.push(G.launch.st.on); let far = 0; for (let i = 0; i < 32; i++) { G.run(30, 1 / 30); far = Math.max(far, G.launch.st.s); if (G.launch.cheering()) for (const f of G.tagfolk.F.town) { const m = f.c.props.mug; if (m) { cups[0]++; if (m.visible) cups[1]++; } } }
    out.push(far > 90, Q.stage('one_tag'), S.w.flags.ship, G.sail.on && Math.hypot(G.sail.x - 613.2, G.sail.z - 755.5) < 3, p.hp > 0); out.push(Q.stage('four_bunks')); go(613, 762); out.push(label()); return out.join(',');
  });
  t.check('high water, one heavy blow, and she is yours at the arm’s end, and her crew is asked for by itself', down === 'Wait for high water,evening,true,true,true,100,helm,true,true,10,Climb aboard', down);
  /* Renaud is talked to and calls nothing out (Session 4131). Here the post has gone with no word to him: she is launched all the same, and what he has to say of her berth and her crew is still the next step */
  const seen = await page.evaluate(() => { const f = G.tagfolk.F.harbour, o = [said.filter((w) => /Renaud|harbour/i.test(w)).length, G.crew.next()]; go(f.pos.x - 1.2, f.pos.z + 0.5); o.push(label()); use(); o.push(talk('What do I need now?', '(You leave.)').split(' ').slice(0, 2).join(' ')); o.push(G.crew.next(), ...cups); return o; });
  t.check('Renaud calls nothing out, and is talked to after a blow he was not asked about; and whoever raises a cup has one (4124)', seen.slice(0, 5).join() === '0,renaud,Talk to Renaud,tied bunks,gervase' && seen[5] > 20 && seen[6] === seen[5], seen.join(','));
  /* the evening in its order: him, the post, him, Gervase; every question with a way back; left in the middle of either talk; and told in his office, another day */
  const evening = await page.evaluate(() => {
    const out = [], S = St.S, obj = (q) => (Q.QUESTS[q].stages[Q.stage(q)] || {}).obj || '', him = () => { const f = G.tagfolk.F.harbour; go(f.pos.x - 1.2, f.pos.z + 0.5); use(); return Q.Talk.id + ':' + Q.Talk.nid; }, off = () => { Q.Talk.close(); G.run(10, 1 / 30); }, pick = (w) => { Q.Talk.pick(Q.Talk.view.options.findIndex((s) => s.includes(w))); G.run(3, 1 / 30); return Q.Talk.id ? Q.Talk.nid : 'out'; };
    window.begin = () => { G.jump('coast-launch'); for (let i = 0; i < 40 && !(G.jumped === 'coast-launch' && G.zone === 'coast' && G.control); i++) G.run(5, 1 / 30); G.run(30, 1 / 30); }; begin();
    const mark = () => { const g = G.questmarks.goals().find((q) => q.quest === 'one_tag' || q.quest === 'four_bunks'); return g ? g.words : '-'; };
    out.push(obj('one_tag').startsWith('Talk to Renaud'), mark(), him()); off(); out.push(/knock out the last post/.test(obj('one_tag')), mark(), him()); for (const w of ['Remind me', 'Why has everybody', 'the man with the pot']) out.push(pick(w), pick('another question')); out.push(pick('(You go'));
    const n = said.length, post = G.launch.foot(); /* a held blow from a little to one side: its charge ends at the post, and does not run past it */ go(post.x + 0.3, post.z + 1.9); G.player.yaw = G.cam.yaw = Math.atan2(0.3, 1.9); G.hold('attack', true); for (let i = 0; i < 60 && !G.launch.st.on; i++) G.run(1, 1 / 30); G.hold('attack', false); out.push(G.launch.st.on); G.run(60, 1 / 30); out.push(G.tagfolk.F.harbour.mute, mark()); for (let i = 0; i < 40 && Q.stage('four_bunks') !== 10; i++) G.run(30, 1 / 30); out.push(obj('four_bunks').startsWith('Talk to Renaud, the harbour master, on the sand'), mark(), him()); off(); out.push(G.crew.next());
    /* the next day he is in his office, and has it still to say */
    G.S.w.day++; G.sky.hour = 11; G.run(30, 1 / 30); out.push(/in his office/.test(obj('four_bunks')), G.sitters.PEOPLE.renaud.root(), mark()); go(443.9, 777); G.player.pos.y = 2.75; G.run(10, 1 / 30); use(); for (let i = 0; i < 60 && !(G.zone === 'coast-harbour-office' && G.control); i++) G.run(5, 1 / 30); G.run(10, 1 / 30); G.player.pos.set(1.6, 0, 1.6); G.run(10, 1 / 30); out.push(label()); use(); out.push(Q.Talk.nid, pick('What do I need'), /on the bench outside/.test(Q.Talk.view.text || Q.Talk.view.say || document.querySelector('.talk').textContent)); for (const w of ['Who is Sera', 'another', 'Who is the cook', 'another', 'Remind me', 'another']) out.push(pick(w)); off(); out.push(G.crew.next(), G.sitters.PEOPLE.renaud.root(), said.length - n);
    /* a save of the old order, launched and with her crew asked for: it is not sent back to him */
    S.c.sit = {}; out.push(G.crew.next(), G.sitters.PEOPLE.renaud.root()); return out.join(',');
  });
  t.check('the launch is Renaud, the post, Renaud, Gervase, each marked; his answers lead back; one who walks off has it still to hear', evening === 'true,Renaud,renaud:sand,true,The last post,renaud:again,me,again,crowd,again,pot,again,out,true,true,The last post,true,Renaud,renaud:tied,renaud,true,tied,Renaud,Talk to Renaud,tied,bunks,true,sera,more,fire,more,me,more,gervase,empty,0,gervase,empty', evening);
  /* a name of one's own, typed on the page; and a link opened far from where Gervase last stood finds him by the stern */
  const typed = await page.evaluate(async () => { G.jump('coast-ship-name'); for (let i = 0; i < 40 && !(G.jumped === 'coast-ship-name' && G.control); i++) G.run(5, 1 / 30); G.run(40, 1 / 30); const out = [label()]; use(); talk('another'); await new Promise((r) => setTimeout(r, 60)); const f = document.querySelector('.pn-make input[aria-label="Her name"]'); if (f) { f.value = '<i>Sea-Wren</i> 3'; f.dispatchEvent(new Event('input')); [...f.closest('.pn-make').querySelectorAll('button')].find((b) => b.textContent === 'Paint it').click(); } await new Promise((r) => setTimeout(r, 60)); G.run(10, 1 / 30); out.push(!!f, G.oneTag.shipName()); talk(); return out.join(','); });
  t.check('she may be given a name of your own', typed === 'Talk to Gervase,true,iSea-Wreni', typed);
  /* a save made while she is moving is taken up with her at her berth */
  const cutShort = await page.evaluate(async () => { G.jump('coast-launch'); for (let i = 0; i < 40 && !(G.jumped === 'coast-launch' && G.zone === 'coast' && G.control); i++) G.run(5, 1 / 30); G.run(30, 1 / 30); const was = G.launch.strike(); G.run(40, 1 / 30); St.S.w = JSON.parse(JSON.stringify(St.S.w)); G.run(20, 1 / 30); const o = [was, St.S.w.flags.ship, Q.stage('one_tag'), G.launch.st.on]; G.run(120, 1 / 30); return [...o, Q.stage('four_bunks'), G.crew.next()].join(','); });
  t.check('left in the middle of it, she is still launched', cutShort === 'true,helm,100,false,10,renaud', cutShort);
  /* what she can take (Session 3973): a rock at speed holes her and never sinks a sound ship, sand hardly marks her, boards shut the hole and the pumps bring her to half, the shipwright makes her whole; the errand of a hole begins with it and ends with her whole; nobody loses her who has not been told twice; and with no ship none of it is there */
  const hull = await page.evaluate(() => { const H = G.hull, out = [], open = (id) => { G.jump(id); for (let i = 0; i < 60 && !(G.jumped === id && G.control && G.sail.on); i++) G.run(5, 1 / 30); G.run(30, 1 / 30); }, s = G.sail, hit = (rock) => H.struck({ x: s.fz, z: -s.fx, fast: 14, rock });
    open('ship-hull-hole'); H.whole(); hit(true); const one = H.hp; out.push(one > 50 && one < 80, H.holes().length); H.whole(); H.hurt(90, { side: 1 }); out.push(H.hp >= 6, H.holes()[0].s); const n = H.holes().length; H.nail(0); H.nail(0); out.push(H.nail(0), H.holes().length === n - 1); G.run(600, 1 / 30); out.push(H.hp); H.whole(); hit(true); out.push(Q.stage('mend_ship')); for (let i = 0; i < 2; i++) { H.row.hp = 20; if (i) H.row.told = 1; H.hurt(38, { side: 1 }); out.push(H.sink.going > 0); } H.hurt(38, { side: 1 }); out.push(H.sink.going > 0);
    open('ship-hull-mend'); go(343, 349.4); out.push(label()); use(); G.run(150, 1 / 30); out.push(H.hp, St.S.c.gold); out.push(Q.stage('mend_ship')); St.setFlag('ship', false); H.struck.call(H, { x: 1, z: 0, fast: 14, rock: true }); out.push(H.has, H.pace); return out.join(','); });
  t.check('her hull: a rock, a hole, three boards, the pumps, the shipwright', hull === 'true,1,true,1,true,true,50,10,false,false,true,Have your ship mended (50 gold),100,70,0,false,1', hull);
  /* and when she is gone (Sessions 3973 and 4059; world/sinking.js, game/raise-ship.js): the minute, the boat ashore at Portclare, the errand; the boatman out to her and back, the first trip free; her goods had by diving for them and by nothing else;
     and the harbour master at his desk, who raises her for gold, and whose divers keep a third of what is still there */
  const lost = await page.evaluate(() => { const H = G.hull, K = H.sink, out = [], at = (id) => { G.jump(id); for (let i = 0; i < 60 && !(G.jumped === id && G.control); i++) G.run(5, 1 / 30); G.run(20, 1 / 30); }, wine = () => (St.S.c.inv.find((q) => q[0] === 'wine') || [0, 0])[1], lies = () => { const [x, z] = G.crossing.at(), [X, Z] = K.lies(); return Math.hypot(X - x, Z - z) < 1; }, p = () => G.player;
    at('ship-hull-sink'); Object.assign(St.S.w.hull, { going: 0, hp: 20, told: 2 }); H.hurt(40, { side: 1, z: 0 }); out.push(K.going > 55, wine()); K.leave(); G.run(150, 1 / 30); out.push(G.zone, wine(), lies(), K.where('sera').zone, Q.stage('raise_ship'));
    go(601, 762); p().pos.y = 3.52; G.run(10, 1 / 30); out.push(label()); use(); G.run(100, 1 / 30); out.push(p().deck === G.sail.ship.deck); K.rowed(false); G.run(100, 1 / 30); out.push(p().pos.y > 3 && Math.hypot(p().pos.x - 601, p().pos.z - 757) < 6, K.fare());
    const c = K.pile.position; p().deck = null; p().deckK = 0; p().pos.set(c.x, -1.25, c.z); G.run(10, 1 / 30); out.push(label() === 'Take back your goods' /* (not from the top of the water) */); G.hold('walk', true); G.run(100, 1 / 30); G.hold('walk', false); out.push(label()); use(); out.push(wine(), K.goods());
    const desk = () => { go(443.9, 777); p().pos.y = 2.75; G.run(10, 1 / 30); use(); for (let i = 0; i < 60 && !(G.zone === 'coast-harbour-office' && G.control); i++) G.run(5, 1 / 30); G.run(10, 1 / 30); p().pos.set(1.6, 0, 1.6); G.run(10, 1 / 30); };
    at('ship-hull-raise'); desk(); out.push(label()); use(); talk('Raise her. (', 'Raise her now'); for (let i = 0; i < 60 && St.S.w.wreck; i++) G.run(5, 1 / 30); G.run(60, 1 / 30); out.push(St.S.w.wreck, H.hp, St.S.c.gold, wine(), Q.stage('raise_ship'), St.S.w.flags.tied, G.errs.length); return out.map(String).join(','); });
  t.check('she sinks, is come to by boat, gives back what was in her, and is raised', lost === 'true,4,coast,0,true,coast,10,Be rowed out to your ship (free),true,true,5,false,Take back your goods,4,0,Talk to Renaud,null,100,80,3,100,portclare,0', lost);
  /* the loading page (Session 3961; src/ui/loading.js), here because this is the shortest suite: up for a slow load and not for a quick one, there until the reader sends it away, not in its first moments, and not lost to a load that breaks (Session 3992) */
  const load = await page.evaluate(async () => {
    const L = G.loading, { LINES, choose } = await import('/src/ui/loadlines.js'), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), n0 = L.shows, was = G.zone, out = [], n = G.errs.length; L.force = true;
    const wait = async (ok, ms = 20000) => { const t = performance.now(); while (!ok()) { if (performance.now() - t > ms) return false; await sleep(30); } return true; }, go = (ms, fn) => L.during(was, fn, { wait: (f) => setTimeout(f, ms), ready: ms === 0 });
    let did = 0; go(1500, () => did++); out.push(await wait(() => L.up), did, L.held); await wait(() => did); const up = L.up, key = () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); }; key(); await sleep(200); out.push(up, L.held && !L.ready /* a press too soon does nothing */, await wait(() => L.ready)); await sleep(400); out.push(L.held /* it waits */); key(); out.push(await wait(() => !L.held), did);
    go(0, () => did++); await sleep(400); await wait(() => !L.held); out.push(L.shows - n0, did);
    go(1500, () => { throw new Error('a load that breaks'); }); out.push(await wait(() => L.up), await wait(() => L.ready)); key(); out.push(await wait(() => !L.held)); L.force = false; G.errs.length = n;
    const bad = LINES.filter((l) => l.say.split(' ').length > 30 || /\d/.test(l.say) || LINES.some((k) => k !== l && k.id === l.id)).map((l) => l.id), last = []; for (let i = 0; i < 80; i++) { const l = choose({ zone: 'vale', region: 'vale', lately: last, roll: (i * 0.37) % 1 }); if (l.id === last[0]) bad.push('twice: ' + l.id); last.unshift(l.id); }
    return out.join(',') + '|' + bad.join(' ');
  });
  t.check('the loading page is up for a slow load, not for a quick one, waits for a press when the game is ready, and goes on it; its lines are short, without numbers and never the same twice running', load === 'true,0,true,true,true,true,true,true,1,1,2,true,true,true|', load);
  const thrown = [...errs, ...await page.evaluate(() => G.errs)]; t.check('nothing was thrown', !thrown.length, thrown.slice(0, 3).join(' | '));
} catch (e) { t.fail(e); } finally { await game.close(); }
t.done();
