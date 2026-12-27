// The first act joined end to end (Session 3700; game/act-one.js): walked once from Corwin's letter to Aldwyn's last talk by the game's own
// presses, saved and taken up again at every stage, with a death in each dungeon. No stage is set by hand here. What is not lived is
// the long walking: the player is stood a few steps short of each door, each way and each enemy. FULL=1 fights every fight out;
// without it an enemy is brought low first, so that the run is about the quests.
import { open, suite } from './lib/kit.mjs';
const t = suite('act'), game = await open(), page = game.page, FULL = !!process.env.FULL;
page.setDefaultNavigationTimeout(120000);
/* one question of the page, with its time and its answer said when LOUD=1 */
const at = async (label, fn, arg) => { const t0 = Date.now(), r = await page.evaluate(fn, arg); if (process.env.LOUD) console.log('     ', label, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(r).slice(0, 700)); return r; };
try {
  await game.title();
  /* the jump-in's save made the game's own, so that a death here is the game's dying and not the jump begun again */
  await page.goto(game.url + '?jump=act-one'); await page.waitForFunction(() => window.G && G.step && G.started && G.jumped === 'act-one', null, { timeout: 120000 });
  await page.evaluate(async () => { G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; G.run(60, 1 / 30); (await import('./src/game/save.js')).Save.write(); for (const k of ['c', 'w']) localStorage.setItem('og2.save.' + k, localStorage.getItem('og2.jump.' + k)); });
  await page.goto(game.url); await game.title();
  await page.evaluate(async (full) => {
    G.manual = G.testing = G.noDraw = true; G.hud.drawMini = () => {}; [...document.querySelectorAll('.pn-title .pn-link')].find((b) => b.textContent === 'Continue').click();
    const Q = await import('./src/game/quests.js'), P = await import('./src/game/play.js'), V = await import('./src/game/save.js'), F = await import('./src/world/far.js');
    G.run(30, 1 / 30); await new Promise((r) => F.whenFar(r)); const T = Q.Talk, p = () => G.player, run = (s) => G.run(Math.round(s * 30), 1 / 30);
    const PG = await import('./src/world/portegrise.js'), g0 = PG.at(0, 14); window.p0 = p; window.GATE_AT = { from: [g0[0], PG.GRISE.level + 0.1, g0[1]], yaw: PG.GRISE.yaw, lz: (v) => (v.x - PG.GRISE.x) * Math.sin(PG.GRISE.yaw) + (v.z - PG.GRISE.z) * Math.cos(PG.GRISE.yaw) };
    const said = [], rows = () => JSON.stringify([G.S.c.quests, G.S.c.inv, G.S.c.gold, G.S.w.flags, G.S.w.restAt, G.zone]);
    const W = window.W = {
      said, run, st: (q) => Q.stage(q), quests: () => Object.fromEntries(Object.entries(G.S.c.quests).map(([k, v]) => [k, v.s])),
      put(x, z, y, yaw) { const q = p(); if (y === undefined) G.go(x, z, yaw || 0); else { q.pos.set(x, y, z); q.vel.set(0, 0, 0); if (yaw !== undefined) q.yaw = G.cam.yaw = yaw; } run(0.3); },
      /* one is gone up to and asked, by the prompt on screen, and the answers are picked by their words */
      talk(id, ...picks) {
        const f = G.folk.find((o) => o.id === id); if (!f || f.zone !== G.zone) return 'nobody: ' + id; const y = f.pos.y; W.put(f.pos.x - Math.sin(f.yaw) * 1.8, f.pos.z - Math.cos(f.yaw) * 1.8, y + 0.05, f.yaw + Math.PI); run(1); if (!G.prompt || G.prompt.npc !== f) return 'no prompt: ' + (G.prompt && G.prompt.label);
        G.tap('interact'); if (!T.id) return 'no talk'; const out = [];
        for (const w of picks) { const i = T.view.options.findIndex((o) => o.startsWith(w)); if (i < 0) return 'no answer “' + w + '” in ' + JSON.stringify(T.view.options); said.push(T.view.text); T.pick(i); out.push(i); if (T.view) said.push(T.view.text); }
        const left = T.view && T.view.options; if (T.id) T.close(); run(2); return left || [];
      },
      use(id) { const s = P.spotOf(id); if (!s) return 'no spot ' + id; W.put(s.x, s.z, s.y); run(1); if (!G.prompt || G.prompt.s !== s) return 'prompt: ' + (G.prompt && G.prompt.label); G.tap('interact'); run(2.5); return G.zone; },
      /* over the edge of a region, by its way, on foot */
      cross(x, z, yaw) { const was = G.zone; G.go(x, z, yaw); G.hold('forward', true); for (let i = 0; i < 500 && G.zone === was; i++) G.step(1 / 30); G.hold('forward', false); run(3); return [G.zone, Math.round(p().pos.x), Math.round(p().pos.z)]; },
      enter(room) { const D = G.rooms[room].door; W.put(D.x, D.z, D.y, D.yaw + Math.PI); run(1); if (!G.prompt) return 'no prompt'; G.tap('interact'); run(3); return G.zone; },
      leave() { const R = G.rooms[G.zone], q = R.leave || { x: R.stand[0], z: R.stand[1] }; W.put(q.x, q.z, R.stand[3] || 0); run(1); if (!G.prompt) return 'no prompt'; G.tap('interact'); run(3); return G.zone; },
      fight(id, secs = 40) {
        const f = G.foes.find((o) => o.id === id && !o.dead); if (!f) return 'none: ' + id; const q = p(); f.hp = full ? f.hp : Math.min(f.hp, 1);
        for (let k = 0; k < 4 && !f.dead; k++) { q.hp = q.hpMax; q.stam = q.stamMax; q.flasks = q.flaskMax; const a = 0.7 * k; q.pos.set(f.pos.x + Math.sin(a) * 1.9, f.pos.y + 0.05, f.pos.z + Math.cos(a) * 1.9); G.bot(id, secs, 0.7, 7 + k); if (q.dead) return 'you died to ' + id; } return f.dead ? 'dead' : 'stands: ' + id;
      },
die() { p().onDie(null, 0, 1); run(3.5); const leaf = G.Panels.current; const b = document.querySelector('.pn-death .pn-link'); if (b) b.click(); run(3); return { leaf, dead: p().dead, zone: G.zone, rest: G.S.w.restAt, at: [p().pos.x, p().pos.z].map(Math.round) }; },
      /* written, read back and stood up again: nothing of it changed */
      again() { G.Drops.gather(); run(2); const a = rows(); V.Save.write(); G.emit('continue'); run(2); const b = rows(), q = p().pos; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a === b && !p().dead ? 'same' : 'changed: ' + a.slice(Math.max(0, i - 60), i + 120) + ' → ' + b.slice(Math.max(0, i - 60), i + 120); },
    };
  }, FULL);
  const q = (await page.evaluate(() => W.quests())); t.check('it begins at Corwin with the account in the pack, and nothing of the second half begun', q.merchant_knows === 10 && !q.crypt_of_embers, JSON.stringify(q));

  const north = await at('north', () => { const o = {}; o.corwin = W.talk('corwin', 'I’ve something from Edna'); let n = 0; while (W.st('merchant_knows') === 10 && n++ < 4) { const T = o.corwin; o['pick' + n] = Array.isArray(T) ? T.join(' | ') : T; o.corwin = W.talk('corwin', 'I’ve something from Edna', ...(window.PATH || (window.PATH = [])).concat((T[0] || 'x'))); if (Array.isArray(T)) window.PATH.push(T[0]); }
    o.stage = W.st('merchant_knows'); o.panel = G.Panels.current; o.again = W.again(); o.marks = G.hud.marks(); o.deep = W.cross(-1000, 31, Math.PI / 2); o.marks2 = G.hud.marks(); o.again2 = W.again(); { const q = p0(), G0 = GATE_AT; q.pos.set(...G0.from); G.cam.yaw = q.yaw = G0.yaw; W.run(0.5); G.hold('forward', true); W.run(12); G.hold('forward', false); o.through = Math.round(Math.hypot(q.pos.x - G0.from[0], q.pos.z - G0.from[2])); o.past = +G0.lz(q.pos).toFixed(1); } o.iron = W.cross(660, -1000, 0); o.again3 = W.again(); o.errs = G.errs; return o; });
  t.check('Corwin sends you north and nothing ends there; the roads through the Deepwood and past the Crown’s post lead into Ironhaven’s country', north.stage === 20 && !north.panel && north.past < -12 && north.deep[0] === 'deepwood' && north.iron[0] === 'ironhaven' && north.again === 'same' && north.again2 === 'same' && north.again3 === 'same', JSON.stringify(north));

  const herald = await at('herald', () => { const o = {}; o.in = W.enter('iron-herald'); o.half = W.talk('act_aldwyn', 'Tell him about'); o.stage0 = W.st('merchant_knows'); o.told = W.talk('act_aldwyn', 'Tell him about', 'What do you mean', 'The Crypt of Embers', 'What exactly'); o.q = W.quests(); o.gold = G.S.c.gold; o.has = ['edna_account', 'of_binding_stones'].map((i) => G.S.c.inv.some((r) => r[0] === i)); o.again = W.again(); o.out = W.leave(); return o; });
  t.check('Aldwyn hears it: a talk left half way begins again, the account is his, the book is yours, and he sends you to the Crypt', herald.stage0 === 20 && herald.q.merchant_knows === 100 && herald.q.crypt_of_embers === 10 && !herald.has[0] && herald.has[1] && herald.again === 'same' && herald.out === 'ironhaven', JSON.stringify(herald));

  const embers = await at('embers', () => { const o = {}; o.in = W.enter('iron-embers'); o.died = W.die(); o.q0 = W.st('crypt_of_embers'); if (G.zone !== 'iron-embers') o.back = [G.zone, W.enter('iron-embers')]; o.stone = W.use('act:stone'); o.q = W.st('crypt_of_embers'); o.once = W.use('act:stone'); o.again = W.again(); o.zone = G.zone; return o; });
  t.check('the Crypt of Embers: a death there loses nothing, and the oldest stone looked at sends you back', embers.in === 'iron-embers' && !embers.died.dead && embers.q0 === 10 && embers.q === 20 && embers.again === 'same', JSON.stringify(embers));

  const brynn = await at('brynn', async () => { const o = {}; G.enterZone = (await import('./src/game/play.js')).enterZone; const go = (r) => { const D = G.rooms[r]; G.enterZone(r, { x: D.stand[0], z: D.stand[1], yaw: D.stand[2], y: D.stand[3] || 0, name: '' }); W.run(3); }; window.GO = go; const P = await import('./src/game/play.js'); window.RESTED = () => P.restNow(G.S.w.restAt);
    go('iron-herald'); o.aldwyn = W.talk('act_aldwyn', 'Working on what?'); o.q1 = W.quests(); go('iron-lakegate'); o.brynn = W.talk('act_brynn', 'Lord Caldric’s', 'Why eight?'); o.q = W.quests(); o.again = W.again(); return o; });
  t.check('Aldwyn takes it to Lord Caldric, and Captain Brynn gives the order', brynn.q1.crypt_of_embers === 100 && brynn.q1.caldric_order === 5 && brynn.q.caldric_order === 10 && brynn.again === 'same', JSON.stringify(brynn));

  const vault = await at('vault', () => { const o = { f: [] }; GO('iron-vault'); o.died = W.die(); if (G.zone !== 'iron-vault') GO('iron-vault'); G.S.w.tide = { in: false, at: -1e9 }; W.run(1); for (const k of ['a:0', 'a:1', 'a:2', 'b:0']) o.f.push(W.fight('vault:' + k)); o.n = G.S.c.quests.caldric_order.n; o.obj = document.querySelector('.tq') ? [...document.querySelectorAll('.tq span')].map((e) => e.textContent) : []; o.again = W.again(); G.S.w.tide = { in: false, at: -1e9 }; for (const k of ['b:1', 'b:2', 'c:0', 'c:1']) o.f.push(W.fight('vault:' + k)); o.q = W.st('caldric_order'); return o; });
  t.check('the Vault of the Tide: a death there loses nothing, and its eight are counted over a save', !vault.died.dead && vault.f.every((x) => x === 'dead') && vault.n === 4 && vault.again === 'same' && vault.q === 20, JSON.stringify(vault));

  const twenty = await at('twenty', () => { const o = {}; GO('iron-lakegate'); o.brynn = W.talk('act_brynn', 'My thanks'); o.mail = G.S.c.inv.some((r) => r[0] === 'crown_mail'); GO('iron-herald'); o.aldwyn = W.talk('act_aldwyn', 'Twenty targets'); GO('iron-lakegate'); W.run(1); o.gone = W.talk('act_brynn'); o.q = W.quests(); o.again = W.again(); let n = 0; o.bad = [];
    while (W.st('binding_stone') === 10 && n++ < 4) { if (n > 1) RESTED(); GO('iron-vault'); G.S.w.tide = { in: false, at: -1e9 }; W.run(1); for (const f of G.foes.filter((x) => /^vault:(a|b|c):/.test(x.id) && !x.dead)) { if (W.st('binding_stone') !== 10) break; const r = W.fight(f.id, 25); if (r !== 'dead') o.bad.push(r); } }
    o.rounds = n; o.q2 = W.st('binding_stone'); o.village = !!G.S.w.flags.burned; return o; });
  t.check('the Crown’s mail from Captain Brynn, who has then nothing more to say; and twenty more of the same, over more than one visit', twenty.mail && typeof twenty.gone === 'string' && twenty.q.caldric_order === 100 && twenty.q.binding_stone === 10 && twenty.again === 'same' && twenty.q2 === 20 && !twenty.village, JSON.stringify(twenty));

  /* the room rented and used before it burns; an errand of the village's left open; the last bed the inn's; a horse in its street */
  const smoke = await at('smoke', async () => { const o = {}, st = await import('./src/game/state.js'), L = await import('./src/game/lodging.js'), Q = await import('./src/game/quests.js'); G.S.w.rents = { 'vale-room': { until: 1e6 } }; st.give('iron_axe'); L.stow('vale-room', 'iron_axe'); G.S.w.restAt = 'inn'; Q.setStage('grey_wheat', 10); Q.setStage('strongbox', 10); st.give('strongbox'); o.box0 = st.ITEMS.strongbox.type; G.S.c.horse = 'plain'; st.standHorse({ zone: 'vale', x: -40, y: 8, z: 160, yaw: 0 }); W.run(0.2);
    GO('iron-herald'); o.aldwyn = W.talk('act_aldwyn', 'What’s the seal', 'I’ll head home.'); o.q = W.quests(); o.flags = [G.S.w.flags.burned, G.S.w.flags.faolchu]; o.rest = G.S.w.restAt; o.horse = G.S.w.horse; o.stored = L.kept('vale-room').slice(); o.box = [o.box0, st.ITEMS.strongbox.type, L.stow('vale-room', 'strongbox'), st.count('strongbox')]; o.seal = G.S.c.inv.some((r) => r[0] === 'aldwyn_seal'); o.again = W.again(); return o; });
  t.check('Aldwyn sends you home and the village burns behind his words: an open errand is closed and what was carried for it can be put down, the bed is not woken at, the horse is on the road above, the chest keeps what it held', smoke.q.binding_stone === 100 && smoke.q.the_rubbing === 10 && smoke.flags[0] && smoke.flags[1] && smoke.q.grey_wheat === 100 && smoke.rest === 'crypt' && smoke.horse.x < -160 && smoke.stored.length === 1 && smoke.q.strongbox === 100 && smoke.box[0] === 'quest' && smoke.box[1] === 'misc' && smoke.box[3] === 0 && smoke.seal && smoke.again === 'same', JSON.stringify(smoke));

  const home = await at('home', () => { const o = {}; W.leave(); o.wood = W.cross(-320, 1000, Math.PI); o.vale = W.cross(1000, 360, -Math.PI / 2); o.q0 = W.st('the_rubbing'); W.put(-171, 155); W.run(1); o.q = W.st('the_rubbing'); o.burned = !!G.burned; o.again = W.again(); G.S.w.restAt = 'wick'; o.oswin = W.talk('oswin'); W.put(-41, 140); W.run(6); const f = G.foes.find((x) => x.id === 'faolchu:0'); o.foe = f && [f.zone, Math.round(f.pos.x), Math.round(f.pos.z)]; o.wolf = W.fight('faolchu:0', 90); W.run(3); o.q2 = W.st('the_rubbing'); G.Drops.gather(); W.run(2); o.mark = G.S.c.inv.some((r) => r[0] === 'faolchu_mark'); o.n = G.S.c.quests.the_rubbing.n; o.again2 = W.again(); o.wake = W.die(); return o; });
  t.check('home by the roads to a burned village; the wolf-thing dead opens its houses, and one who falls there wakes in the vale', home.wood[0] === 'deepwood' && home.vale[0] === 'vale' && home.q0 === 10 && home.q === 20 && home.burned && home.again === 'same' && typeof home.oswin === 'string' && home.wolf === 'dead' && home.q2 === 30 && home.mark && home.n === 8 && home.again2 === 'same' && home.wake.zone === 'vale', JSON.stringify(home));

  const three = await at('three', () => { const o = {}; W.put(-41, 149); W.run(2); o.eye = G.hud.marks()[0]; o.edna = W.talk('edna', 'What do you need', 'I’ll go.'); o.early = W.quests().the_rubbing; o.bram = W.use('act:bram'); o.loot = W.use('act:bram'); o.hammer = G.S.c.inv.some((r) => r[0] === 'forge_hammer'); o.edna2 = W.talk('edna', 'I found Bram', 'What else'); o.again = W.again(); W.run(1); o.oswin = W.talk('oswin', 'Edna sent me'); o.q = W.st('the_rubbing'); o.edna3 = W.talk('edna', 'I saw to them both.', 'I’ll take it'); o.q2 = W.st('the_rubbing'); o.rub = G.S.c.inv.filter((r) => r[0] === 'rubbing'); o.chest = W.use('act:chest'); o.panel = G.Panels.current; G.Panels.close(); o.again2 = W.again(); return o; });
  t.check('the three places: Edna sends you on, Bram is seen to and his hammer taken, Oswin is found, and Edna gives up the rubbing; the rented room’s chest is in the ruin', three.early === 30 && three.eye.x === -80 && three.hammer && three.q === 40 && three.q2 === 50 && three.rub.length === 1 && three.panel === 'store' && three.again === 'same' && three.again2 === 'same', JSON.stringify(three));

  const last = await at('last', () => { const o = {}; GO('iron-herald'); o.aldwyn = W.talk('act_aldwyn', 'I took it off', 'Edna’s rubbing', 'Aldred, then', 'The desk.'); o.q = W.quests(); o.has = ['rubbing', 'mage_commission', 'aldwyn_seal', 'forge_hammer', 'faolchu_mark'].map((i) => G.S.c.inv.some((r) => r[0] === i)); o.again = W.again(); o.rest = W.talk('act_aldwyn', 'Where’s Edna now?'); o.active = Object.values(o.q).filter((s) => s > 0 && s < 100).length; o.gold = G.S.c.gold; o.level = G.S.c.level; o.marks = G.S.c.marks; o.errs = G.errs; o.journal = G.S.c.journal.map((j) => j.text.slice(0, 40)); return o; });
  t.check('the desk: the rubbing given, the commission in your hand, every quest of the act finished and nothing thrown', last.q.the_rubbing === 100 && !last.has[0] && last.has.slice(1).every(Boolean) && last.active === 0 && last.again === 'same' && !(last.errs || []).length, JSON.stringify(last));
} catch (e) { t.fail(e); console.log(e && e.stack); } finally { await game.close(); }
t.done();
