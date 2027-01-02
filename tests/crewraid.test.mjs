// The raid at the quay and the last bunk (Session 3999; docs/story/the-crew.md, parts 4 to 6): it comes by itself at night and once a night, driven off by dying or leaving it comes
// again and nothing of it is left behind, their captain cannot be killed, and it ends with one of the two in the bunk and the other gone ashore.
import { open, suite } from './lib/kit.mjs';
const t = suite('crewraid'), game = await open({ width: 640, height: 360 }), page = game.page, errs = []; page.on('pageerror', (e) => errs.push(String(e)));
const begin = async (id) => {
  errs.push(...await page.evaluate(() => (window.G && G.errs) || []).catch(() => [])); await page.goto(game.url + '?jump=' + id); await page.waitForFunction((id) => window.G && G.jumped === id && G.started && G.control && G.quayraid && G.sail && G.sail.on, id, { timeout: 120000 });
  await page.evaluate(async () => {
    G.testing = true; G.noDraw = true; G.hud.drawMini = () => {}; window.T = (await import('/src/game/quests.js')).Talk; window.St = await import('/src/game/state.js'); window.run = (s) => { for (let i = 0; i < s; i++) G.run(30, 1 / 30); }; window.D = G.sail.ship.deck; window.V = () => new THREE.Vector3();
    window.put = (d, x, y, z) => { const p = G.player; d.world(x, y, z, p.pos); p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; G.run(70, 1 / 30); }; window.use = () => { const l = G.prompt && G.prompt.label; if (G.prompt && G.prompt.go) G.prompt.go(); else G.tap('interact'); run(1); return l; };
    window.talk = (...want) => { for (const w of want) { if (!T.id) return 'shut'; const i = T.view.options.indexOf(w); if (i < 0) return 'no ' + w; T.pick(i); G.run(4, 1 / 30); } return T.id ? 'open' : 'done'; };
    window.left = () => [G.foes.filter((f) => /^raid/.test(f.id)).length, G.crown.length, G.actors.filter((a) => a.id === 'crew:sera:fight').length, G.fx.fires.filter((f) => G.quayraid.B.fires.hers && f === G.quayraid.B.fires.hers.f).length].join(' ');
  });
};
try {
  await begin('crew-raid');
  const night = await page.evaluate(() => {
    const q = G.quayraid, w = St.S.w, p = G.player, out = []; q.end(); delete w.flags['crew:warned']; G.sky.hour = 15; run(9); out.push(!!w.flags['crew:warned'], q.on); G.sky.hour = 22; run(5); out.push(q.on);
    run(3); p.deck = null; p.deckK = 0; p.pos.set(535, G.Zones.coast.groundAt(535, 690, 8), 690); run(1); out.push(q.on, left()); put(D, 0.4, 2.12, -1.6); q.B.wait = 0; run(4); out.push(q.on); w.day++; G.sky.hour = 22; run(5); out.push(q.on);
    q.t = 99; run(2); out.push(q.phase); p.dead = true; run(1); p.dead = false; p.hp = p.hpMax; run(1); out.push(q.on, left());
    /* asleep below, you are woken for it */ w.day++; q.B.wait = 0; q.B.next = 0; G.sky.hour = 20; run(1); G.rest.begin('ship'); run(4); G.rest.passTo(7); for (let i = 0; i < 40 && !q.on; i++) G.run(6, 1 / 30); out.push(q.on, G.sky.hour > 21.4 && G.sky.hour < 23.5); run(3); out.push(G.rest.on, p.mode); return out.join(',');
  });
  t.check('Sera warns you, they come that night and not twice in one, wake you if you sleep, and leave nothing behind', night === 'true,false,true,false,0 0 0 0,false,true,lashed,false,0 0 0 0,true,true,false,move', night);

  await begin('crew-beaten');
  const end = await page.evaluate(() => {
    const q = G.quayraid, w = St.S.w, out = []; for (let i = 0; i < 30 && q.phase !== 'yield'; i++) G.run(20, 1 / 30); run(2); const c = q.captain(); c.hp = 0; c.onDie(); out.push(c.dead, c.hp > 0, G.boss === c);
    put(D, 0.5, 2.12, -1.6); out.push(use(), T.nid, talk('Why my ship?', 'Send your crew home.', '(You go and look.)')); while (T.id) { T.pick(T.view.options.length - 1); G.run(4, 1 / 30); }
    const b = q.q.b.deck; put(b, 0.2, b.body.groundAt(0.2, -2.6, 1.6), -2.6); out.push(use()); for (let i = 0; T.id && i < 6; i++) { T.pick(0); G.run(4, 1 / 30); } run(5); out.push(q.on, left(), !!w.flags['crew:raid'], G.sky.hour > 7 && G.sky.hour < 9, G.player.deck === D, G.crew.staying('mildred') && G.crew.staying('wilf'), St.S.c.quests.last_bunk.s); return out.join(',');
  });
  t.check('their captain cannot be killed; she and the man on her boat are heard, and it is morning', end === 'false,true,false,Talk to Mildred,beaten,done,Untie him,false,0 0 0 0,true,true,true,true,40', end);

  await begin('crew-six');
  const six = await page.evaluate(() => {
    const M = G.crewmates, out = []; run(5); out.push(['gervase', 'sera', 'idir', 'mildred', 'wilf'].filter((id) => M.F[id] && M.F[id].aboard).length, new Set(['gervase', 'sera', 'idir', 'mildred', 'wilf'].map((id) => { const q = M.F[id].place(); return q.x + ' ' + q.z; })).size); put(D, 0.55, -0.78, -3.0); out.push(use()); run(3); out.push(T.id);
    for (let i = 0; i < 5; i++) { T.pick(0); G.run(4, 1 / 30); } out.push(talk('Why should it be you, Mildred?', 'Why should it be you, Wilf?', '(You eat.)')); run(1); out.push(!!St.S.w.flags['crew:six'], St.S.c.quests.last_bunk.s); return out.join(',');
  });
  t.check('all of you eat at one table, a chair each, and hear them both, before either can be chosen', six === '5,5,Sit down to supper,crew_supper,done,true,50', six);

  t.check('Mildred has hung her wolf up to eat', await page.evaluate(() => { G.sky.hour = 19.2; St.S.c.quests.last_bunk.s = 40; run(3); return G.crewmates.F.mildred.bare(); }));
  const pick = async (id, other) => { await begin('crew-choice'); return page.evaluate(([id, other]) => {
    const F = G.crewmates.F, out = []; run(3); const l = D.local(F[id].pos, V()); put(D, l.x * 0.35, 2.55, l.z - 0.4); out.push(use()); T.pick(T.view.options.indexOf('The bunk is yours.')); G.run(4, 1 / 30); T.pick(0); G.run(4, 1 / 30); T.close(); run(5);
    out.push(G.crew.fourth(), G.crew.hands().length, G.crew.staying(other), St.S.c.quests.last_bunk.s, !!(F[other] && F[other].zone === 'coast')); G.sky.hour = 23; run(1); out.push(F[id].place() === G.crewmates.P.bed.fourth); St.S.w.day++; G.sky.hour = 10; run(3); out.push(!!(F.wilf && F.wilf.zone === 'coast' && !F.wilf.aboard)); return out.join(',');
  }, [id, other]); };
  const m = await pick('mildred', 'wilf'), w = await pick('wilf', 'mildred');
  t.check('Mildred has the bunk for good, and Wilf a stall on the quay the next day', m === 'Talk to Mildred,mildred,4,false,100,false,true,true', m); t.check('or Wilf has it, and Mildred is gone', w === 'Talk to Wilf,wilf,4,false,100,false,true,false', w);
  /* what each of them promises in their talk (Session 3999, the second piece) */
  const news = await page.evaluate(async () => {
    const M = G.crewmates, w = St.S.w, out = []; put(D, 0.4, 2.12, 3.2); w.flags['crew:wilf'] = true; w.chart = {}; G.sky.hour = 19; run(5); out.push(M.visit.on, M.F['guest' + M.visit.n].place() === M.P.chair.guest); put(D, 0.55, -0.78, -3.0); out.push(use()); run(3); const id = M.visit.id; for (let i = 0; i < 2; i++) { T.pick(0); G.run(4, 1 / 30); } out.push(talk('Can you show me where?', '(You eat.)')); run(1); out.push(!!w.chart[id], w.chart[id] && w.chart[id][0]); M.getUp(); put(D, 0.4, 2.12, 3.2); w.day++; G.sky.hour = 17; run(1); St.S.c.fed = null; G.sky.hour = 19; run(4); out.push(M.visit.on); return out.join(',');
  });
  t.check('a trader comes to Wilf’s supper and marks a place on your chart, and not again the next night', news === 'true,true,Sit down to supper,done,true,1,false', news);
  await begin('raid-mildred');
  /* (he had it and missed it, a small note among three others: his note of 29 Dec 2026; Session 4068. And then there was too much of it: one call, from her to you, and nothing between her and them; Session 4123) */
  const hail = await page.evaluate(() => { const said = []; let iron = 0; G.on('shout', (a, b, w) => said.push([a, b, w, G.t])); for (let i = 0; i < 60 && G.raid.phase !== 'lashed'; i++) { G.run(30, 1 / 30); G.player.hp = G.player.hpMax; if (!iron && G.raid.phase === 'hook') iron = G.t; } const c = said[0] || []; return [G.raid.phase, said.length, c[0], c[1], /raiders/.test(c[2]) && /fair fight/.test(c[2]) && /captain with the axe/.test(c[2]), iron - c[3] >= 30].join(','); });
  t.check('Mildred calls out what kind of raiders they are and who leads them, thirty seconds before their harpoon; nobody on their ship says a word to her, nor she to them', hail === 'lashed,1,Mildred,you,true,true', hail);
  const kinds = await page.evaluate(async () => { const { CALLS } = await import('/src/game/crew-raid-words.js'), { CAPTAINS } = await import('/src/world/raidcaptains.js'), { strengthOf } = await import('/src/world/raidcrew.js'), says = { weak: /a weak crew/, fair: /a fair fight/, deadly: /very dangerous/ }, L = Object.values(CAPTAINS).filter((c) => c.often), k = (id, n) => { const [hp, blow, gap] = strengthOf(CAPTAINS[id], n); return hp * blow / gap; };
    return [L.length, L.every((c) => says[c.kind].test(CALLS[c.id])), new Set(L.map((c) => CALLS[c.id])).size, [1, 2].every((n) => k('new', n) < k('trade', n) && k('trade', n) < k('quiet', n)), strengthOf(CAPTAINS.quiet, 0) === null && strengthOf(CAPTAINS.mildred, 1) === null].join(','); });
  t.check('she has a call for each of the five captains, and it is true: a weak crew is weaker than a fair one, and that than a very dangerous one', kinds === '5,true,5,true,true', kinds);
  /* the crew beside you (Session 4068) */
  await begin('raid-crew');
  const beside = await page.evaluate(() => {
    const B = G.beside_crew, R = G.raid, p = G.player, out = [], said = []; let given = null; G.on('shout', (a, b, w) => said.push(a)); const asked = [], keep = (s, end) => { for (let i = 0; i < s * 30 && !(end && end()); i++) { p.hp = p.hpMax; G.step(1 / 30); } }; keep(1); out.push(B.hands.map((h) => h.who1).join('+'), G.crown.length); let hurt = 0; G.on('hit', (a) => { if (B.hands.includes(a)) hurt++; }); keep(16); out.push(hurt > 0, said.filter((q) => q === 'Idir').length);
    const [a, b] = B.hands; a.hp = 0; a.onDie(R.men[0], 0, 0); keep(0.2); const cry = said[said.length - 1]; out.push(a.sat, a.dead, G.crown.includes(a), !R.men.some((f) => !f.dead && f.mark === a && f.act), cry); D.world(-9, -1.2, -3, b.pos); b.deck = null; b.wet = 1; keep(0.5); const l = D.local(b.pos, V()); out.push(b.dead, l.y > 1.9 && Math.abs(l.x) < 3.4);
    said.length = 0; for (let i = 0; i < 40 && !R.men.some((f) => f.captain && f.on === R.mine && !f.cross); i++) { keep(1); for (const f of R.men) if (!f.captain && !f.dead && !f.gone && f.on === R.mine && !f.cross) { f.hp = 0; f.onDie(p, 0, 0); } } const c = R.men.find((f) => f.captain); out.push(c.dead); c.hp = 0; c.onDie(p, 0, 0); keep(1); const up = R.alive(), W = window.T; out.push(R.phase, a.sat); given = [up.length >= 4, up.some((f) => f.on === R.mine || f.cross), up.every((f) => f.team === 'beaten' && f.job === 'beaten' && !f.act)]; keep(20, () => W.id); asked.push(W.id, W.nid, c.dead, c.knee && c.knee.kind, up.length === R.alive().length); talk('And what about you?', 'Go home, all of you.', 'Go.'); keep(26); asked.push(c.dead, c.on === R.hers, !!(c.knee && c.knee.kind === 'stood'), St.S.w.flags['raid:captain:' + c.cap.id], !!W.id); out.push(said.filter((q) => q === 'Sera' || q === 'Mildred').length, B.hands.length, G.crown.length, G.actors.filter((x) => /:fight$/.test(x.id)).length, ['sera', 'mildred'].every((id) => { const f = G.crewmates.F[id]; return f.aboard && f.rig.root.visible && !f.busy() && f.l.y > 1.9; })); given.push(R.phase, R.alive().every((f) => f.on === R.hers)); return [out.join(','), given.join(','), asked.join(',')];
  });
  t.check('Sera and Mildred fight beside you and Idir throws his pot once; one knocked down sits out of it, one overboard is back, nobody dies, their captain is left to you, and they go home and say nothing about having won (Session 4145)', beside[0] === 'sera+mildred,2,true,1,true,false,false,true,Sera,false,true,false,yield,false,0,0,0,0,true', beside[0]);
  t.check('with your crew beside you, their captain is beaten with men still standing, and those give up and, once their captain is answered, go back to their own ship', beside[1] === 'true,true,true,yield,true', beside[1]);
  t.check('a captain who is beaten is alive and on one knee, and asks; told to go home, they all do, on their feet, and it is kept', beside[2] === 'raid:down,crew,false,knee,true,false,true,true,spared,false', beside[2]);
  /* the other answer, with nobody left but the captain; who a raider turns on; and where it is all said (Session 4145) */
  await begin('raid-surrender');
  const end2 = await page.evaluate(() => {
    const R = G.raid, p = G.player, W = window.T, out = [], keep = (s, end) => { for (let i = 0; i < s * 30 && !(end && end()); i++) { p.hp = p.hpMax; G.step(1 / 30); } }; keep(9, () => R.phase === 'yield'); const c = R.men.find((f) => f.captain); for (const f of R.men) if (f !== c && !f.dead && !f.gone) { f.iframe = false; f.hp = 0; f.onDie(p, 0, 0); } keep(9, () => W.id);
    out.push(W.nid, c.iframe); const o = W.view.options.join('/'); talk('I’ll make it quick.'); out.push(c.dead, W.view.options.includes('No. Get up, and go home.')); talk('(You strike, once.)'); keep(6); out.push(o, c.dead, c.hp <= 0, R.broken, R.phase, p.rapt, St.S.w.flags['raid:captain:trade']); return out.join(',');
  });
  t.check('asked for, a quick death is one blow, and yours; nobody takes up an axe over it, and it is kept', end2 === 'alone,true,false,true,Why did you come after my ship?/Go home./I’ll make it quick.,true,true,false,yield,false,dead', end2);
  await begin('raid-crew');
  const aim = await page.evaluate(() => {
    const B = G.beside_crew, R = G.raid, p = G.player, keep = (s, end) => { for (let i = 0; i < s * 30 && !(end && end()); i++) { p.hp = p.hpMax; G.step(1 / 30); } }, out = []; keep(25, () => R.men.some((f) => !f.dead && f.on === R.mine && !f.cross && f.ai === 'fight')); const f = R.men.find((q) => !q.dead && q.on === R.mine && !q.cross && q.ai === 'fight'), h = B.hands[0], m = () => { f.act = null; return G.crownMark(f, p, null); };
    f.pos.copy(p.pos); f.pos.z += 1.2; G.emit('hit', p, f, 1, {}); out.push(m() === p); G.t += 9; G.emit('hit', h, f, 1, {}); out.push(m() === h); G.emit('hit', p, f, 1, {}); out.push(m() === h); G.t += 9; G.emit('hit', p, f, 1, {}); out.push(m() === p);
    R.note('One line.'); G.step(1 / 30); keep(6, () => [...document.querySelectorAll('.foot .words.on p')].some((e) => e.textContent === 'One line.')); const on = [...document.querySelectorAll('.words.on')]; out.push(on.length, on.every((e) => e.closest('.foot')), document.querySelectorAll('.shout').length, [...document.querySelectorAll('.notes *')].some((e) => /One line/.test(e.textContent))); return out.join(',');
  });
  t.check('a raider turns on whoever is hitting him, and keeps to the one he has while both are; and what a raid tells you is one line at the foot of the screen, and no note', aim === 'true,true,true,true,1,true,0,false', aim);
  await begin('raid-rematch');
  const second = await page.evaluate(() => {
    const R = G.raid; run(9); const c = R.men.find((f) => f.captain), out = [c.name, c.cap.id]; c.hp = 1; c.onDie(G.player, 0, 0); out.push(c.dead, R.phase); run(1); for (let i = 0; i < 12 && !T.id; i++) { const p = G.player; p.pos.set(c.pos.x + 1.4, c.pos.y + 0.05, c.pos.z); p.deck = c.deck; p.vel.set(0, 0, 0); run(1); }
    out.push(T.id); T.pick(2); G.run(6, 1 / 30); T.pick(0); G.run(6, 1 / 30); run(1); out.push(!!St.flag('crew:rematch')); return out.join(',');
  });
  t.check('Mildred comes back at sea if Wilf has the bunk, cannot be killed, and it is settled once', second === 'Mildred,mildred,false,yield,raid:mildred,true', second);
  /* she reads one who only swings (Session 4061): the third of the same blow is turned and answered; and she has her wolf */
  await begin('raid-rematch');
  const reads = await page.evaluate(() => {
    const R = G.raid, p = G.player; for (let i = 0; i < 40 && R.phase !== 'lashed'; i++) run(1); const c = R.men.find((f) => f.captain), D = G.sail.ship.deck, away = R.update, foes = G.foes, all = G.actors; G.foes = [c]; G.actors = [c, p]; R.update = () => {};
    Object.assign(c, { on: R.mine, job: 'over', cross: null, ai: 'fight', deck: D }); put(D, 0.4, D.body.groundAt(0.5, -2.5, 2.4), -3.4); D.world(-0.4, D.body.groundAt(-0.4, -1.4, 2.4), -1.4, c.pos); let turned = 0, answered = 0; G.on('blocked', (t) => { if (t === c) turned++; }); G.on('hit', (a, t, d, df) => { if (t === p && df.name === 'mi_answer') answered++; });
    for (let i = 0; i < 720; i++) { p.hp = p.hpMax; c.hp = c.hpMax; const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); G.cam.yaw = Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z); G.hold('forward', d > 1.9); if (d <= 1.9 && i % 9 === 0) G.tap('attack'); G.step(1 / 60); }
    G.hold('forward', false); G.foes = foes; G.actors = all; R.update = away; let wolf = false; c.rig.root.traverse((o) => { if (o.name === 'wolf:mildred') wolf = o.visible && o.pelt; }); return [turned > 1, answered > 0, wolf, turned, answered].join(',');
  });
  t.check('she turns the blows of one who only swings, and answers them, in her wolf', reads.startsWith('true,true,true'), reads);
  const thrown = [...errs, ...await page.evaluate(() => G.errs)]; t.check('nothing was thrown', !thrown.length, thrown.slice(0, 3).join(' | '));
} catch (e) { t.fail(e); } finally { await game.close(); }
t.done();
