// The game still boots and its spine still works: a new game, a talk, a fight, the door, a save taken up again.
import { open, suite } from './lib/kit.mjs';

const t = suite('smoke'), game = await open(), page = game.page;
try {
  await game.title();
  t.check('boots to the title', true);

  const tag = await page.evaluate(() => [...document.querySelectorAll('.pn-tfoot')].map((e) => e.textContent).join(' '));
  t.check('the title shows the build', /build s\d+/.test(tag), tag);

  const start = await page.evaluate(() => { G.noDraw = true; G.quick(); G.noDraw = false; const p = G.player; return { started: G.started, hp: p.hp, folk: G.folk.length, foes: G.foes.length, errs: G.errs }; });
  t.check('a new game starts', start.started && start.hp === 100 && start.folk === 14 && start.foes >= 20, JSON.stringify(start));

  // the skills book (Session 3165): its list, harm by skill, and a level that rises earn and a rest takes; the curve
  // (Session 3166): the first levels cost 5 to 9 marks, and a quest finished pays some
  const book = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), c = G.S.c, p = G.player; G.noDraw = true;
    const out = { ids: Object.keys(c.skills).sort().join(' '), majors: c.majors.length, minors: c.minors.length, cost: [1, 2, 3, 4, 5, 6, 7, 8].map(St.levelCost) };
    const dmg = St.ITEMS[c.equip.weapon].dmg, was = c.skills.blade;
    out.harm = [0, 50, 100].map((lv) => { c.skills.blade = [lv, 0]; St.recalc(); return +(p.power / dmg).toFixed(3); });
    c.skills.blade = was; St.recalc();
    // four rises in a major are not the first level; a rise in a skill that is neither major nor minor counts for nothing; the fifth earns it
    const rise = (id) => { const s = c.skills[id]; St.gain(id, St.need(s[0]) - s[1] + 1e-6); };
    for (let i = 0; i < 4; i++) rise('speech');
    out.four = { marks: c.marks, due: St.levelDue(), level: c.level };
    c.minors.splice(c.minors.indexOf('bow'), 1); rise('bow'); out.other = c.marks; c.minors.push('bow');
    rise('bow'); out.five = { marks: c.marks, due: St.levelDue(), level: c.level, pending: c.pending };
    G.emit('rest', 'crypt');
    return out;
  });
  const rested = await page.evaluate(async () => {
    const Q = await import('/src/game/quests.js'), c = G.S.c; G.run(90, 1 / 30);
    const out = { level: c.level, marks: c.marks, pending: c.pending, speech: c.skills.speech[0], bow: c.skills.bow[0] };
    // a quest of the vale's own pays two marks, and a step of the story three
    Q.setStage('moonwort', 10); Q.setStage('moonwort', 100); out.side = c.marks; Q.setStage('out_of_dark', 100); out.story = c.marks;
    G.noDraw = false; return out;
  });
  t.check('the book lists its skills, and harm is the weapon’s times 0.6 to 1.4 by skill', book.ids === 'acrobatics arcana armour athletics blade blunt bow guard hand speech' && book.majors === 5 && book.minors === 5 && book.harm.join() === '0.6,1,1.4', JSON.stringify(book));
  t.check('rises among majors and minors earn a level, and a rest takes it', book.four.marks === 4 && !book.four.due && book.other === 4 && book.five.marks === 5 && book.five.due && book.five.level === 1 && book.five.pending === 0
    && rested.level === 2 && rested.marks === 0 && rested.pending === 1, JSON.stringify({ book, rested }));
  t.check('the first levels are cheap, and a quest finished pays toward the next', book.cost.join() === '5,6,7,8,9,13,13,14' && rested.side === 2 && rested.story === 5, JSON.stringify({ cost: book.cost, rested }));

  const talk = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'); G.noDraw = true;
    const f = G.folk.find((x) => x.id === 'bram'); G.go(f.pos.x - Math.sin(f.yaw) * 1.7, f.pos.z - Math.cos(f.yaw) * 1.7); G.run(12, 1 / 30);
    const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(6, 1 / 30);
    const id = Talk.id, n = Talk.opts.length; Talk.pick(2); G.run(4, 1 / 30); Talk.pick(0); G.run(4, 1 / 30); Talk.close(); G.run(20, 1 / 30);
    return { prompt, id, n, quest: G.S.c.quests.first_blood };
  });
  t.check('Bram talks and gives First Blood', talk.prompt === 'Talk to Bram' && talk.id === 'bram' && talk.quest && talk.quest.s === 10, JSON.stringify(talk));

  // the hand's table (Session 3168): a button begins whatever the row of the thing in the hand names, and a bare weapon
  // stops the share of a blow its row says. Steel's row is the game as it was built. A second row, made here and taken
  // away again, proves the row is what is read: on a tap, on the heavy button, out of a sprint and out of a roll.
  const hand = await page.evaluate(async () => {
    const M = await import('/src/game/moves.js'), St = await import('/src/game/state.js'), p = G.player, w = St.ITEMS[G.S.c.equip.weapon];
    /* nothing is drawn here, and nothing after: the talk before this left the drawing off, and the fights that follow are
       stepped by the thousand. Turned back on, every one of those steps is a frame the reload at the end waits for */
    G.noDraw = true;
    const still = () => { for (const k of ['forward', 'sprint']) G.hold(k, false); p.act = null; p.mode = 'move'; p.stam = p.stamMax; G.run(30, 1 / 60); };
    const name = () => { const n = p.act && p.act.def.name; still(); return n; };
    const tap = (btn) => { G.tap(btn); return name(); };
    const sprint = () => { G.hold('forward'); G.hold('sprint'); G.run(50, 1 / 60); G.tap('attack'); return name(); };
    const roll = () => { G.hold('forward'); G.tap('dodge'); G.run(26, 1 / 60); G.tap('attack'); G.run(12, 1 / 60); return name(); };
    const all = () => { still(); G.cam.yaw += Math.PI; return [p.hand.name, tap('attack'), tap('heavy'), sprint(), roll(), p.blockRate].join(' '); };
    const out = { steel: JSON.stringify(M.HANDS.steel), first: all() };
    M.HANDS.other = { name: 'other', quick: 'light3', held: 'thrust', moving: 'light2', answer: 'heavy', guard: 0.4 }; w.hand = 'other'; St.recalc();
    out.second = all(); delete w.hand; delete M.HANDS.other; St.recalc(); out.back = p.hand.name; return out;
  });
  t.check('the buttons do what the hand’s row says', hand.steel === '{"quick":"light1","held":"heavy","moving":"thrust","answer":"riposte","guard":0.8,"name":"steel"}'
    && hand.first === 'steel light1 heavy thrust thrust 0.8' && hand.second === 'other light3 thrust light2 light2 0.4' && hand.back === 'steel', JSON.stringify(hand));

  const wolf = await page.evaluate(() => { const f = G.foes.find((x) => x.id === 'road:0'); G.go(f.pos.x + 3, f.pos.z + 3, 0); G.run(10, 1 / 60); return G.bot('road:0', 60); });
  t.check('a wolf can be fought and killed', wolf.foeDead && !wolf.pDead, JSON.stringify(wolf));

  // the last swing has to finish before the door's prompt shows: the scan waits for the player to be moving again
  const hall = await page.evaluate(() => {
    G.noDraw = true; const p = G.player; p.hp = p.hpMax;
    G.run(60, 1 / 30); G.go(60, -462, 0); G.run(30, 1 / 30); const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(120, 1 / 30);
    const zone = G.zone, f = G.foes.find((x) => x.id === 'hall:0'); G.go(f.pos.x, f.pos.z + 6, 0); G.run(60, 1 / 60);
    const r = G.bot('hall:0', 60, 0.8);
    return { prompt, zone, dead: r.foeDead, n: G.S.c.quests.first_blood.n };
  });
  t.check('the North Door opens on the nave, and the dead count', hall.zone === 'gate' && hall.dead && hall.n === 1, JSON.stringify(hall));

  await page.evaluate(() => { G.Save.write(); });
  await game.reload();
  const cont = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true;
    const b = [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue'); if (!b || b.hidden) return { button: false };
    b.click(); G.run(90, 1 / 30);
    return { button: true, started: G.started, zone: G.zone, n: G.S.c.quests.first_blood && G.S.c.quests.first_blood.n, errs: G.errs };
  });
  t.check('a save is taken up again where it was left', cont.button && cont.started && cont.zone === 'gate' && cont.n === 1, JSON.stringify(cont));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && start.errs.length === 0, errs.concat(start.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
