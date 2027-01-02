// The game still boots and its spine still works: a new game, a talk, a fight, the door, a save taken up again.
import fs from 'node:fs'; import path from 'node:path';
import { root } from '../tools/serve.mjs';
import { open, suite } from './lib/kit.mjs';
import { ELEMENTS } from '../src/core/elementpiece.js';
import { preloadCheck } from '../tools/preload.mjs';

const t = suite('smoke'), game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
try {
  await game.title();
  t.check('boots to the title', true);
  /* the front page asks for every module at once (Session 3587): a file it names that is gone fails; one it has not heard of is only fetched later, and is told of here */
  { const c = preloadCheck(); if (c.missing.length + c.idle.length) console.log(`note: the front page's list of modules lacks ${c.missing.length} and has ${c.idle.length} it no longer needs; node tools/preload.mjs writes it again`);
    t.check('every file the front page asks for ahead of time is there (if not: node tools/preload.mjs, and commit index.html)', c.ok, c.gone.join(' ')); }

  const tag = await page.evaluate(() => [...document.querySelectorAll('.pn-tfoot')].map((e) => e.textContent).join(' '));
  t.check('the title shows the build', /build s\d+/.test(tag), tag);

  const start = await page.evaluate(() => { G.noDraw = true; G.quick('Wanderer', 'old'); G.noDraw = false; const p = G.player; return { started: G.started, hp: p.hp, folk: G.folk.length, foes: G.foes.length, errs: G.errs }; });
  /* the Crown's patrol walks the road past the wolves this suite stands still and measures blows on, and would join in (world/patrol.js; Session 3516): here the two walk and do not draw. Their own check is in the `jumps` suite */
  await page.evaluate(() => { G.patrolOff = true; });
  t.check('a new game starts', start.started && start.hp === 100 && start.folk === 14 && start.foes >= 20, JSON.stringify(start));

  // the skills book (Session 3165): its list, harm by skill, and a level that rises earn and a rest takes; the curve
  // (Session 3166): the first levels cost 5 to 9 marks, and a quest finished pays some
  const book = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), c = G.S.c, p = G.player; G.noDraw = true;
    const out = { ids: Object.keys(c.skills).sort().join(' '), majors: c.majors.length, minors: c.minors.length, cost: [1, 2, 3, 4, 5, 6, 7, 8].map(St.levelCost) };
    const dmg = St.ITEMS[c.equip.weapon].dmg, was = c.skills.blade;
    out.harm = [0, 50, 100].map((lv) => { c.skills.blade = [lv, 0]; St.recalc(); return +(p.power / dmg).toFixed(3); });
    c.skills.blade = was; St.recalc();
    // what is worn stops its rating times 0.75 to 1.25 by Armour: a new character, at 10, is protected as it always was
    const arm = c.skills.armour; out.worn = [p.armor, ...[0, 100].map((lv) => { c.skills.armour = [lv, 0]; St.recalc(); return p.armor / St.ITEMS[c.equip.body].armor; })].map((v) => +v.toFixed(4)); out.armour = arm[0];
    c.skills.armour = arm; St.recalc();
    // four rises in a major are not the first level; a rise in a skill that is neither major nor minor counts for nothing; the fifth earns it
    // the same practice fills all of a major's bar and four fifths of a minor's (his answer of 10 Dec on what a major is)
    const bar = (id) => { const s = c.skills[id], was = s[1]; St.gain(id, 1); const d = s[1] - was; s[1] = was; return +d.toFixed(3); };
    out.learn = [bar('guard'), bar('armour')];
    const rise = (id) => { const s = c.skills[id]; St.gain(id, (St.need(s[0]) - s[1]) / (c.minors.includes(id) ? St.LEARN.minor : 1) + 1e-6); };
    for (let i = 0; i < 4; i++) rise('speech');
    out.four = { marks: c.marks, due: St.levelDue(), level: c.level };
    c.minors.splice(c.minors.indexOf('bow'), 1); rise('bow'); out.other = c.marks; c.minors.push('bow');
    rise('bow'); out.five = { marks: c.marks, due: St.levelDue(), level: c.level, points: c.points };
    /* (and the rest itself, Session 3459: hurt and with the flask empty as it is asked for) */
    p.hp = 30; p.flasks = 0; G.emit('rest', 'crypt');
    return out;
  });
  const rested = await page.evaluate(async () => {
    const Q = await import('/src/game/quests.js'), c = G.S.c; G.run(90, 1 / 30);
    const out = { level: c.level, marks: c.marks, points: c.points, speech: c.skills.speech[0], bow: c.skills.bow[0] };
    /* the rest is a place you are in (game/rest.js): seated at the wayshrine, whole, the flask full, saved, the menu beside you with the level's points to place on it; and on your feet again when you leave */
    { const p = G.player, w = JSON.parse(localStorage.getItem('og2.save.w') || '{}'), ids = G.rest.rows().rows.map((r) => r.id);
      out.rest = { on: G.rest.on && p.mode === 'rest' && p.restKind === 'sit' && p.restK === 1, whole: p.hp === p.hpMax && p.flasks === p.flaskMax, saved: w.restAt === 'crypt', found: c.found.crypt === true, menu: ['time', 'level', 'leave'].every((k) => ids.includes(k)), shown: !!document.querySelector('.rm.on'), still: !G.paused };
      /* (the level's leaf is opened from the rest's menu, which stands aside for it and comes back when it is shut, the body seated throughout; Sessions 3457 and 3459) */
      G.rest.rows().rows.find((r) => r.id === 'level').act(); G.run(4, 1 / 30);
      out.leaf = G.levelUp.shown && !G.paused && !G.control && !document.querySelector('.rm.on') && p.mode === 'rest';
      G.levelUp.close(); G.run(4, 1 / 30); out.rest.back = !G.levelUp.shown && G.rest.on && !!document.querySelector('.rm.on') && p.mode === 'rest' && !G.control;
      G.rest.leave(); G.run(30, 1 / 30); out.rest.up = !G.rest.on && p.mode === 'move' && G.control && p.restK === 0 && !document.querySelector('.rm.on'); }
    // a quest of the vale's own pays two marks, and a step of the story three
    out.put = !G.levelUp.shown && G.control && c.points === 2;
    Q.setStage('moonwort', 10); Q.setStage('moonwort', 100); out.side = c.marks; Q.setStage('out_of_dark', 100); out.story = c.marks;
    G.noDraw = false; return out;
  });
  t.check('the book lists its skills; harm is the weapon’s times 0.6 to 1.4 by skill, and what is worn stops its rating times 0.75 to 1.25', book.ids === 'acrobatics alchemy arcana armour athletics blade blunt bow guard hand sneak speech' /* Alchemy: Session 3461; Sneak: 3605 */ && book.majors === 5 && book.minors === 7 && book.harm.join() === '0.6,1,1.4' && book.armour === 10 && book.worn.join() === '0.05,0.75,1.25', JSON.stringify(book));
  t.check('rises among majors and minors earn a level, and a rest takes it; a major is learned a quarter faster than a minor', book.learn.join() === '1,0.8' && book.four.marks === 4 && !book.four.due && book.other === 4 && book.five.marks === 5 && book.five.due && book.five.level === 1 && book.five.points === 0
    && rested.level === 2 && rested.marks === 0 && rested.points === 2 && rested.leaf && rested.put, JSON.stringify({ book, rested }));
  t.check('a rest is sat down to: whole again, the flask full, saved and found without choosing it, the menu beside you and the game not paused; leaving stands you up', Object.values(rested.rest).every(Boolean), JSON.stringify(rested.rest));
  t.check('the first levels are cheap, and a quest finished pays toward the next', book.cost.join() === '5,6,7,8,9,13,13,14' && rested.side === 2 && rested.story === 5, JSON.stringify({ cost: book.cost, rested }));

  const talk = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'); G.noDraw = true;
    const f = G.folk.find((x) => x.id === 'bram'); G.go(f.pos.x - Math.sin(f.yaw) * 1.7, f.pos.z - Math.cos(f.yaw) * 1.7); G.run(12, 1 / 30);
    const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(6, 1 / 30);
    const St = await import('/src/game/state.js'), { handOf } = await import('/src/game/moves.js');
    const id = Talk.id, n = Talk.opts.length; Talk.pick(2); G.run(4, 1 / 30); Talk.pick(0); G.run(4, 1 / 30); const said = Talk.view.text; Talk.close(); G.run(20, 1 / 30);
    /* what he hands over with the errand (10 Dec): one forge hammer in the pack, weight, and what is in the hand left there */
    return { prompt, id, n, quest: G.S.c.quests.first_blood, hammer: St.count('smith_hammer'), harm: handOf(St.ITEMS.smith_hammer).harm, held: G.S.c.equip.weapon, why: /forge hammer/.test(said) && /North over the bridge/.test(said) };
  });
  t.check('Bram talks and gives First Blood, and with it his forge hammer and why: one in the pack, its harm is weight, and what you held is still in your hand',
    talk.prompt === 'Talk to Bram' && talk.id === 'bram' && talk.quest && talk.quest.s === 10 && talk.hammer === 1 && talk.harm === 'weight' && talk.held === 'rusty_sword' && talk.why, JSON.stringify(talk));
  /* what has been asked stays to be asked, plain among the bold; it is kept with the character; and a save from before it was kept opens a talk all the same (Michael, 1 Jan 2027; Session 4165) */
  const stays = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), f = G.folk.find((x) => x.id === 'finn'), fresh = () => [...G.hud.tOpts.children].map((b) => +b.classList.contains('is-new')).join(''), o = {}; delete G.S.c.picked;
    Talk.open('finn', f); const was = Talk.view.options.slice(0, 2), q = was.findIndex((x) => x.includes('?')); o.before = fresh(); Talk.pick(q); o.list = was.every((x) => Talk.view.options.includes(x)); o.after = fresh(); Talk.close();
    G.S.c.picked = JSON.parse(JSON.stringify(G.S.c.picked)); Talk.open('finn', f); o.again = fresh(); Talk.close(); G.run(4, 1 / 30); return o;
  });
  t.check('a question asked of Finn is still on his list, plain where the other answer is bold, and plain again the next time you speak; the farewell is never bold',
    stays.before === '110' && stays.list && stays.after.startsWith('10') && stays.again === '100', JSON.stringify(stays));

  // ---- the pad in talk and in the panels (his "as picked" of 10 Dec): its cross is the arrows, A is Enter, B is Esc
  const padp = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), p = G.player, I = G.Input, H = G.hud, S = G.Panels.settings, out = {};
    const fake = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i, n = 1) => { for (let k = 0; k < n; k++) { fake.buttons[i].pressed = true; fake.buttons[i].value = 1; G.run(2, 1 / 60); fake.buttons[i].pressed = false; fake.buttons[i].value = 0; G.run(2, 1 / 60); } };
    const A = 0, B = 1, X = 2, SEL = 8, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15, lit = () => (document.querySelector('.pn-pause .pn-link.is-on') || {}).textContent;
    /* the most the player rose over the half second after something was taken with A: a jump is 7.7 */
    const rose = () => { let top = 0; for (let i = 0; i < 30; i++) { G.run(1, 1 / 60); top = Math.max(top, p.vel.y); } return top; };
    navigator.getGamepads = () => [fake]; G.run(2, 1 / 60);
    /* beside Bram: X speaks and is not also a press on his first line; A ends the writing-out; the cross lights his last
       answer, the farewell, and A takes it */
    const fb = G.S.c.quests.first_blood, at = fb.s; fb.s = 100; /* the page of his with several answers: the one he was at has only the farewell, now that trade is no answer (Session 4090) */
    tap(X); G.run(6, 1 / 30); out.spoke = Talk.id; out.writing = H.typed < H.full.length; const n = H.nOpts;
    tap(A); out.written = H.tText.textContent === H.full && H.full.length > 20 && H.tOpts.classList.contains('show') && Talk.id === 'bram'; out.first = H.lit; tap(UP); out.last = H.lit === n - 1 && H.tOpts.children[n - 1].classList.contains('is-on');
    tap(A); out.left = Talk.id === null; out.afterTalk = rose();
    /* and E on the keys while his words are still arriving leaves them all there, with their answers, and not half said */
    G.tap('interact'); G.run(4, 1 / 60); const half = H.tText.textContent.length < H.full.length;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', bubbles: true })); G.run(4, 1 / 60);
    out.keys = half && Talk.id === 'bram' && H.tText.textContent === H.full && H.tOpts.classList.contains('show');
    /* and the keys' arrows move the light as the cross does: up from the first is the last, the farewell; Enter takes it, and one still held down from before does not (Session 3779) */
    const kd = (code, repeat) => { for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { code, repeat, bubbles: true })); }; H.lightTo(0); kd('ArrowUp', false); out.arrows = H.lit === H.nOpts - 1; kd('Enter', true); out.arrows = out.arrows && Talk.id === 'bram'; kd('Enter', false); out.arrows = out.arrows && Talk.id === null; Talk.close(); G.run(20, 1 / 30);
    fb.s = at;
    /* Start is the pause; down and A open the settings; up lights a row and left changes it; a lean that is held steps again */
    tap(START); out.pause = G.Panels.current + ':' + lit(); tap(DOWN); out.down = lit(); tap(A); out.settings = G.Panels.current;
    const fx = S.sfx; tap(UP); out.row = (document.querySelector('.pn-set label.is-on') || {}).textContent; tap(LEFT, 2); out.less = +(fx - S.sfx).toFixed(2);
    fake.axes[0] = 1; G.run(1, 1 / 60); const one = S.sfx; G.run(20, 1 / 60); const still = S.sfx; G.run(40, 1 / 60); fake.axes[0] = 0; G.run(2, 1 / 60); out.held = [+(one - (fx - 0.1)).toFixed(2), still === one, S.sfx > one].join();
    for (let k = 0; k < 30 && Math.abs(S.sfx - fx) > 0.001; k++) tap(S.sfx > fx ? LEFT : RIGHT); out.restored = Math.abs(S.sfx - fx) < 0.001;
    /* B is one step out, and out of the last the world wakes with no jump and no roll */
    tap(B); out.back = G.Panels.current; tap(B); out.shut = G.Panels.current === null && !G.paused; out.afterB = rose() + ':' + p.mode;
    tap(START); tap(A); out.resumed = G.Panels.current === null; out.afterA = rose();
    /* the pack by its own button, and its leaves by left and right */
    tap(SEL); out.pack = G.Panels.current; tap(RIGHT); out.leaf = G.Panels.current; tap(LEFT); out.leafBack = G.Panels.current; tap(B); out.closed = G.Panels.current === null;
    /* what a page says of the controls follows what was last used (his A of 15 Dec 2026): the pause's list is the pad's
       twenty-one rows (the spell chosen and the page of powers since Session 3933, trade since 4090) after a pad's button and the keys' after a key or the mouse, and so are the two lines that name a key,
       and the flask's mark and the word of power's line (his "Yes, Y and LT" of 15 Dec 2026) */
    const St = await import('/src/game/state.js'), was = St.S.c.points, word = St.S.c.spell; St.S.c.spell = 'slan';
    const marks = () => H.flasks.innerHTML.slice(0, 8) + ' ' + H.spell.textContent.split(' ')[0];
    const ctl = () => { G.Panels.open('pause'); G.run(2, 1 / 60); [...document.querySelectorAll('.pn-pause .pn-link')].find((e) => e.textContent === 'Controls').click(); G.run(2, 1 / 60); const d = [...document.querySelectorAll('.pn-controls dt')].map((e) => e.textContent); G.Panels.close(); G.run(6, 1 / 60); return I.pad + ' ' + d.length + ' ' + d[0] + ' ' + d[d.length - 1]; };
    St.S.c.points = 1; tap(UP); out.byPad = ctl(); out.padSays = H.prompt.innerHTML.slice(0, 8) + ' ' + H.lvl.textContent.slice(-6); out.padMarks = marks();
    /* and so does the book's foot; and the points owed are placed by a pad: A opens the level's leaf from the character's page and places nothing by itself (Session 3776) */
    tap(SEL); out.foot = document.querySelector('.pn-hint').textContent.includes('B closes'); tap(RIGHT); tap(A); out.owed = G.levelUp.shown + ' ' + G.levelUp.state.left; tap(B); G.run(6, 1 / 60); out.owed += ' ' + G.levelUp.shown + ' ' + G.control;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ' })); G.run(4, 1 / 60);
    out.byKey = ctl(); out.keySays = H.prompt.innerHTML.slice(0, 8) + ' ' + H.lvl.textContent.slice(-3); out.keyMarks = marks(); St.S.c.spell = word;
    tap(UP); const again = I.pad; window.dispatchEvent(new MouseEvent('mousedown')); out.byMouse = again && !I.pad; St.S.c.points = was;
    delete navigator.getGamepads; G.run(3, 1 / 60); I.usedPad = false; I.pad = false; out.errs = G.errs.slice(); return out;
  });
  t.check('a gamepad speaks, and moves every panel as the arrows and Enter do: X speaks, A or E brings all his words at once, the cross lights an answer and A takes it; Start, the cross, A and B walk the pause and the settings; a held lean repeats; the pack has a button; nothing taken in a panel is also a jump; the pause’s list of controls, the two lines that name a key, the flask’s mark and the word of power’s line are the pad’s after a pad’s button and the keys’ again after a key or the mouse',
    padp.spoke === 'bram' && padp.writing && padp.written && padp.first === 0 && padp.last && padp.left && padp.afterTalk < 1 && padp.keys
    && padp.pause === 'pause:Resume' && padp.down === 'Settings' && padp.settings === 'settings' && padp.row === 'Effects' && padp.less === 0.1 && padp.held === '0.05,true,true' && padp.restored
    && padp.back === 'pause' && padp.shut && padp.afterB === '0:move' && padp.resumed && padp.afterA < 1 && padp.pack === 'inventory' && padp.leaf === 'character' && padp.leafBack === 'inventory' && padp.closed
    && padp.arrows && padp.foot && padp.owed === 'true 1 false true' && padp.byPad === 'true 21 Left stick Menu' && padp.padSays === '<b>X</b> (View)' && padp.byKey === 'false 21 W A S D Esc' && padp.keySays === '<b>E</b> (K)' && padp.padMarks === '<b>Y</b> LT' && padp.keyMarks === '<b>R</b> F' && padp.byMouse && padp.errs.length === 0, JSON.stringify(padp));

  // the pack's row for a weapon's kind of harm and the mace's line (his A of 11 Dec 2026), and the shop's card, where the line of what a thing does was cut off at this size (the critic, 10 and 11 Dec)
  const told = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { SHOPS } = await import('/src/game/quests.js'), out = {};
    const rows = (id) => [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent && e.textContent.includes(St.ITEMS[id].name));
    const ids = ['iron_sword', 'iron_dagger', 'wood_axe', 'iron_mace', 'smith_hammer', 'old_staff'], lent = ids.filter((id) => !St.count(id)); for (const id of lent) St.give(id, 1, true);
    const hadTorch = St.count('torch'), offWas = St.S.c.equip.shield; if (!hadTorch) St.give('torch', 1, true); St.S.c.equip.shield = null;
    /* a rusty sword in the hand, for the numbers the others are measured against (Session 3234) */
    const hadRusty = St.count('rusty_sword'), wasW = St.S.c.equip.weapon, dmg = []; if (!hadRusty) St.give('rusty_sword', 1, true); St.S.c.equip.weapon = 'rusty_sword'; St.recalc(true);
    G.Panels.open('inventory'); G.run(2, 1 / 60);
    const under = []; out.harm = ids.map((id) => { rows(id).pop().click(); G.run(2, 1 / 60); const acts = [...document.querySelectorAll('.pn-acts')].find((e) => e.offsetParent); if (acts.getBoundingClientRect().bottom > acts.closest('.pn-detail').getBoundingClientRect().bottom + 1) under.push(id); const r = Object.fromEntries([...document.querySelectorAll('.pn-stats .pn-dv')].filter((e) => e.offsetParent).map((e) => [e.children[0].textContent, e.children[1].textContent])); dmg.push(r['Damage'].replace(/\s+/g, '')); return r['Harms by'] + (r['Handles as'] ? ' (' + r['Handles as'].split(':')[0] + ')' : ''); }).join(', ');
    out.under = under.join() || 'none';
    /* a torch is worn in the shield's place: in the hand its button offers to put it away (Session 3233) */
    const btn = () => [...document.querySelectorAll('.pn-acts .pn-btn')].find((e) => e.offsetParent), press = async () => { btn().click(); await new Promise((r) => setTimeout(r, 0)); G.run(2, 1 / 60); return btn().textContent.trim() + (St.S.c.equip.shield === 'torch' ? ' (held)' : ' (away)'); };
    /* the page draws itself again a moment after a thing changes (panels.js, poke), so each press is waited on */
    rows('torch').pop().click(); G.run(2, 1 / 60); out.torch = btn().textContent.trim() + ', ' + await press() + ', ' + await press();
    out.dmg = dmg.join(', '); St.S.c.equip.shield = offWas; St.S.c.equip.weapon = wasW; if (!hadTorch) St.take('torch', 1); if (!hadRusty) St.take('rusty_sword', 1); St.recalc(true);
    G.Panels.close(); G.run(2, 1 / 60); for (const id of lent) St.take(id, 1);
    /* he shows nobody a metal before the level at which it is found, and all he has to one who is past it (Session 3950) */
    const lv = St.S.c.level, shelf = (n) => { St.S.c.level = n; G.Panels.open('shop', 'bram'); G.run(2, 1 / 60); return [...document.querySelectorAll('.pn-shop .pn-list')[0].querySelectorAll('.pn-row')].map((e) => e.dataset.id); };
    const low = shelf(1), mid = shelf(4), up = shelf(5); out.shelf = !low.some((id) => /^(iron|steel)_/.test(id)) && low.includes('bronze_sword') && mid.includes('iron_shield') && !mid.includes('steel_sword') && up.length === SHOPS.bram.length;
    out.cut = SHOPS.bram.filter((id) => { const r = rows(id)[0]; if (!r) return true; r.click(); G.run(2, 1 / 60); const c = document.querySelector('.pn-card:not(.is-idle)'), m = c && c.querySelector('.pn-meta'), d = c && c.querySelector('.pn-desc');
      return !m || m.scrollWidth > m.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1 || d.scrollHeight > d.clientHeight + 1; }).join() || 'none';
    St.S.c.level = lv; G.Panels.close(); G.run(2, 1 / 60); out.shut = !G.Panels.current; out.errs = G.errs.slice(); return out;
  });
  t.check('the pack says what kind of harm a weapon does, a mace and the hammer handle as the axe’s line says, the button under a weapon’s rows is not hidden, a weapon is measured against the one in the hand only where the two harm alike, a torch in the hand offers to be put away, nothing of what a thing does is cut off in the shop’s card, and a smith shows iron from the second level and steel from the fifth',
    told.harm === 'an edge, a point (a dagger), an edge (an axe or a mace), weight (an axe or a mace), weight (an axe or a mace), the word' && told.under === 'none' && told.dmg === '17(+4), 17(+4), 16(+3), 15, 9, 15' && told.torch === 'Equip, Unequip (held), Equip (away)' && told.cut === 'none' && told.shelf && told.shut && told.errs.length === 0, JSON.stringify(told));

  // armour worn on the head, the hands and the legs (backlog 1.12; his two As of 11 Dec 2026: the seven pieces as picked, and
  // "Heavy costs stamina; the roll itself stays"). What each stops is a first guess: the sums here are those guesses
  const wear = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { SHOPS } = await import('/src/game/quests.js'), p = G.player, c = G.S.c, out = {};
    const iron = ['crown_mail', 'crown_helm', 'iron_gauntlets', 'iron_greaves'], hide = ['leather_jerkin', 'leather_cap', 'hide_gauntlets', 'leather_greaves'], seven = ['leather_cap', 'kettle_hat', 'crown_helm', 'hide_gauntlets', 'iron_gauntlets', 'leather_greaves', 'iron_greaves'];
    const was = { equip: { ...c.equip }, armour: c.skills.armour.slice(), x: p.pos.x, z: p.pos.z, yaw: p.yaw }, lent = [...new Set([...iron, ...hide, ...seven])].filter((id) => !St.count(id)); for (const id of lent) St.give(id, 1, true);
    c.skills.armour = [50, 0]; c.equip.shield = null; for (const s of St.WORN) c.equip[s] = null; St.recalc(true);
    /* one roll from the same spot: what it costs, how far it goes and how long it takes */
    const roll = (yaw = free) => { G.go(was.x, was.z, yaw); p.stam = p.stamMax; G.run(2, 1 / 60); const x = p.pos.x, z = p.pos.z, s0 = p.stam; p.roll(yaw); const cost = s0 - p.stam; let n = 0; while (p.mode === 'roll' && n < 90) { G.run(1, 1 / 60); n++; } return [+cost.toFixed(1), +Math.hypot(p.pos.x - x, p.pos.z - z).toFixed(2), n]; };
    /* whichever way is clear of the forge */
    let free = was.yaw; free = [Math.PI, Math.PI / 2, -Math.PI / 2, 0].map((d) => was.yaw + d).find((y) => roll(y)[1] > 3.5);
    const stops = () => +(p.armor * 100).toFixed(1), bare = roll();
    out.bare = stops() + ' in a hundred, a roll ' + bare[0];
    for (const id of hide) St.equip(id); const light = roll(); out.hide = stops() + ', a roll ' + light[0] + ', ' + ['helm', 'gauntlet', 'greaves'].map((k) => (p.look[k] ? k : 'no ' + k)).join(' ');
    for (const id of iron) St.equip(id); const heavy = roll(); out.iron = stops() + ', a roll ' + heavy[0] + ', ' + p.look.helm;
    out.same = bare[1] > 3.5 && light[1] === bare[1] && heavy[1] === bare[1] && light[2] === bare[2] && heavy[2] === bare[2]; out.far = [bare, light, heavy].map((r) => r[1] + ' m in ' + r[2]).join(', ');
    /* the mail and two pieces taken off again: the helm alone is one tenth, and what is taken off is off the body */
    St.equip('crown_mail'); St.equip('iron_gauntlets'); St.equip('iron_greaves'); out.helm = +(p.rollCost / bare[0]).toFixed(2) + ' ' + stops() + ' ' + [p.look.helm, p.look.gauntlet, p.look.greaves].map((v) => (v ? 'on' : 'off')).join(' ');
    /* the pack: seven places, none cut, and a heavy piece says what it costs */
    G.Panels.open('inventory'); G.run(2, 1 / 60);
    out.places = [...document.querySelectorAll('.pn-worn .pn-slot b')].map((e) => e.textContent).join(', ');
    out.cut = [...document.querySelectorAll('.pn-worn .pn-slot span')].filter((v) => v.scrollWidth > v.clientWidth + 1).map((v) => v.textContent).join() || 'none';
    const row = (id) => [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent && e.dataset.id === id).pop(), rows = () => [...document.querySelectorAll('.pn-stats .pn-dv')].filter((e) => e.offsetParent).map((e) => e.children[0].textContent + ' ' + e.children[1].textContent).join('; ');
    row('crown_helm').click(); G.run(2, 1 / 60); out.heavy = rows() + ' / ' + [...document.querySelectorAll('.pn-acts button')].filter((e) => e.offsetParent).map((e) => e.textContent).join();
    row('leather_cap').click(); G.run(2, 1 / 60); out.light = rows();
    G.Panels.close(); G.run(2, 1 / 60);
    out.sold = ['barnaby', 'bram', 'corwin'].map((k) => SHOPS[k].filter((id) => seven.includes(id)).join(' ')).join(' / '); out.words = seven.every((id) => St.ITEMS[id].desc && St.ITEMS[id].look && St.ITEMS[id].armor > 0);
    for (const s in was.equip) c.equip[s] = was.equip[s]; for (const s of St.WORN) if (!(s in was.equip)) c.equip[s] = null; for (const id of lent) St.take(id, 1); c.skills.armour = was.armour; St.recalc(true); G.go(was.x, was.z, was.yaw); p.stam = p.stamMax; G.run(2, 1 / 60);
    out.back = JSON.stringify(c.equip) === JSON.stringify({ ...c.equip, ...was.equip }); out.errs = G.errs.slice(); return out;
  });
  t.check('armour is worn in four places and what the pieces stop is added; the mail and each piece of iron add a tenth to what a roll costs and the roll goes as far and as fast; each piece is on the body and comes off it; the pack’s Worn list has seven places with no name cut, and a heavy piece says what it costs; the three who sell them do',
    wear.bare === '0 in a hundred, a roll 17' && wear.hide === '25.5, a roll 17, helm gauntlet greaves' && wear.iron === '50.5, a roll 23.8, nasal' && wear.same && wear.helm === '1.1 7 on off off'
    && wear.places === 'Weapon, Head, Off hand, Armour, Charm, Hands, Cloak, Legs' /* (the cloak's place is the eighth; Session 3640) */ && wear.cut === 'none' && wear.heavy === 'Armour 7%; On you 7% (Armour 50); Rolling costs +10% stamina; Worth 160 gold / Unequip' && wear.light === 'Armour 3%(−4%); On you 3% (Armour 50); Worth 30 gold'
    && wear.sold === 'leather_cap hide_gauntlets leather_greaves / kettle_hat iron_gauntlets iron_greaves / crown_helm' && wear.words && wear.back && wear.errs.length === 0, JSON.stringify(wear));

  // the pack's figure (his C of 14 Dec 2026 on showing a thing before it is worn, "Both"; ui/figure.js): you, on the page, in
  // what you wear and with the chosen thing on you or in your hand though it is not worn. Choosing changes nothing you
  // wear; it is drawn by the one renderer onto the page; the body is let go when the pack is shut
  const fig = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), c = G.S.c, p = G.player, out = {}, ids = ['apple', 'crown_mail', 'kettle_hat', 'iron_sword', 'iron_greatsword', 'round_shield', 'torch'], lent = ids.filter((id) => !St.count(id)); for (const id of lent) St.give(id, 1, true);
    const was = { ...c.equip }, mail = St.ITEMS.crown_mail.look.armour, mine = () => (St.ITEMS[c.equip.weapon] || {}).mesh || null;
    const row = (id) => [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent && e.dataset.id === id).pop();
    const see = (id) => { row(id).click(); G.run(3, 1 / 60); const f = G.Panels.figure; return [f.held === mine() ? 'yours' : f.held || 'none', f.off || 'none', f.armed ? 'out' : 'away', f.look.armour === mail ? 'mail' : 'plain', f.look.helm || 'bare'].join(' '); };
    c.equip.shield = null; c.equip.body = 'travel_clothes'; c.equip.head = null; St.recalc(true);
    G.Panels.open('inventory'); G.run(3, 1 / 60); const worn = JSON.stringify(c.equip);
    see('apple'); out.apple = [document.querySelector('.pn-with').classList.contains('is-alone') ? 'alone' : 'on you', G.Panels.stand.kind, G.Panels.stand.on].join(' '); see('travel_clothes'); out.back = document.querySelector('.pn-with').classList.contains('is-alone') ? 'alone' : 'on you'; out.asYouAre = JSON.stringify(G.Panels.figure.look) === JSON.stringify(p.look);
    out.mail = see('crown_mail'); out.hat = see('kettle_hat'); out.sword = see('iron_sword'); out.great = see('iron_greatsword'); out.shield = see('round_shield'); out.torch = see('torch');
    out.untouched = JSON.stringify(c.equip) === worn;
    /* with both hands full a shield is still shown, and the weapon left out so that it can be */
    St.equip('iron_greatsword'); G.run(3, 1 / 60); out.bothHands = see('round_shield');
    /* drawn: some of the page's picture is the figure and the rest is left clear for the paper */
    /* the figure's picture by itself, and waited on itself (Session 3405). Until then drawing was turned on for one step,
       which drew a frame of the world behind it, and the picture came when that frame had: about thirty seconds on the
       runner, against thirty allowed. No frame of the world is drawn here, and `G.noDraw` is left as it was found */
    const n0 = G.Panels.figure.drawn; out.shown = await Promise.race([G.Panels.picture('figure'), new Promise((r) => setTimeout(r, 120000, 'never'))]);
    const cv = document.querySelector('.pn-figure canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) ink++;
    out.drawn = G.Panels.figure.drawn - n0; out.refused = G.Panels.figure.refused; out.ink = +(ink / (d.length / 4)).toFixed(3); out.on = G.Panels.figure.on;
    G.Panels.close(); G.run(2, 1 / 60); out.off = G.Panels.figure.on;
    for (const k in c.equip) c.equip[k] = was[k] === undefined ? null : was[k]; for (const id of lent) St.take(id, 1); St.recalc(true); G.run(2, 1 / 60);
    out.errs = G.errs.slice(); return out;
  });
  t.check('the pack shows you in the chosen thing before it is worn: mail and a helm on you, a weapon out in your hand, a shield or a torch in the other, a thing with no place on you by itself on the same stand (Session 3622), and what you already wear as you are; choosing wears nothing; it is drawn on the page; the body goes when the pack shuts',
    fig.apple === 'alone apple true' && fig.back === 'on you' && fig.asYouAre && fig.mail === 'yours none away mail bare' && fig.hat === 'yours none away plain kettle' && fig.sword === 'ironsword none out plain bare' && fig.great === 'irongreat none out plain bare'
    && fig.shield === 'yours shield away plain bare' && fig.torch === 'yours torch away plain bare' && fig.untouched && fig.bothHands === 'none shield away plain bare' && fig.shown === true && fig.drawn === 1 && fig.ink > 0.03 && fig.ink < 0.6 && fig.on && !fig.off && fig.errs.length === 0, JSON.stringify(fig));

  /* everything comes off, and goes back on (Michael, 29 Dec 2026; Session 4095): down to the linen that is the body's own, which nobody young is ever drawn in */
  const bare = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { buildFigure } = await import('/src/actors/figure.js'), { lookOf } = await import('/src/world/ironhaven-folk-body.js'), c = G.S.c, p = G.player, out = {}, was = JSON.stringify(c.equip), inv = JSON.stringify(c.inv);
    const kit = { weapon: 'iron_sword', shield: 'round_shield', body: 'leather_jerkin', head: 'leather_cap', hands: 'hide_gauntlets', legs: 'leather_greaves', cloak: 'hide_cloak' };
    for (const k in c.equip) c.equip[k] = null; for (const k in kit) { St.give(kit[k], 1, true); c.equip[k] = kit[k]; } c.shed = null; St.recalc(true); const on = JSON.stringify(c.equip), full = p.armor;
    G.Panels.open('inventory'); G.run(2, 1 / 60); const press = (w) => { const b = [...document.querySelectorAll('.pn-allacts .pn-btn')].find((e) => e.textContent === w && e.offsetParent); if (b) b.click(); G.run(2, 1 / 60); return !!b; };
    out.back0 = press('Put it back on'); out.off = press('Take everything off'); out.left = Object.values(c.equip).filter(Boolean).length; out.armor = [full > 0, p.armor]; out.linen = p.inLinen && p.rig.spec.linen === true; out.foot = St.barefoot(); out.held = p.weapon; const big = () => !!document.querySelector('.pn-spread.is-bare'); out.large = [big()]; document.querySelector('.pn-list .pn-row').click(); G.run(2, 1 / 60); out.large.push(big()); /* the page is the figure's until something is chosen (Session 4111) */
    out.saved = JSON.stringify(JSON.parse(JSON.stringify(c)).shed) === JSON.stringify(c.shed); out.back = press('Put it back on'); out.same = JSON.stringify(c.equip) === on && p.armor === full && !p.inLinen && !St.barefoot(); out.none = St.canReclad();
    St.lay('weapon'); out.one = c.equip.weapon === null && c.equip.body === kit.body; G.Panels.close(); G.run(2, 1 / 60);
    /* one who sold a shed thing gets the rest */
    St.strip(); St.take('leather_cap', St.count('leather_cap')); St.reclad(); out.rest = c.equip.head === null && c.equip.body === kit.body;
    const look = (o) => buildFigure({ skin: 0xc79a76, tunic: 0x445566, hair: 0x221100, ...o }, { level: 'B' }), same = (o) => { const a = look(o), b = look({ ...o, linen: true }), r = a.tris === b.tris; a.dispose?.(); b.dispose?.(); return r; };
    out.young = [same({ child: true, kid: 9 }), same({ young: true })]; out.grown = !same({}) && !same({ woman: true });
    c.inv = JSON.parse(inv); Object.assign(c.equip, JSON.parse(was)); c.shed = null; St.recalc(true); G.run(2, 1 / 60); out.errs = G.errs.slice(); return out;
  });
  t.check('everything worn comes off in one press and goes back on in another, no armour is counted between, the feet are bare, and nobody young is drawn without their clothes whatever is asked (Session 4095)',
    !bare.back0 && bare.off && bare.left === 0 && bare.armor[0] && bare.armor[1] === 0 && bare.linen && bare.foot && !bare.held && bare.large.join() === 'true,false' && bare.saved && bare.back && bare.same && !bare.none && bare.one && bare.rest && bare.young.every(Boolean) && bare.grown && bare.errs.length === 0, JSON.stringify(bare));

  // the thing alone on the shop's card (his C of 14 Dec 2026, the shop's half; ui/figure.js, makeThing): what the hand would
  // hold, by itself, on the card of whichever page it was chosen on; and what is worn, taken off a body of yours that
  // wears it (rig.js, wornPiece), standing as it is worn; and anything else as actors/things.js draws it. It is a picture: nothing
  // is bought, sold or taken up by it.
  const alone = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { SHOPS } = await import('/src/game/quests.js'), out = {};
    const gold = St.S.c.gold, inv = JSON.stringify(St.S.c.inv), lent = !St.count('old_staff'); if (lent) St.give('old_staff', 1, true);
    const row = (sd, id) => [...document.querySelectorAll('.pn-shop .pn-list')[sd].querySelectorAll('.pn-row')].find((e) => e.dataset.id === id);
    const see = (sd, id) => { row(sd, id).click(); G.run(2, 1 / 60); const f = G.Panels.thing, c = document.querySelector('.pn-card:not(.is-idle)'), th = document.querySelector('.pn-shop .pn-thing');
      return [f.kind || 'none', f.on ? (f.leans ? 'leans' : 'upright') : 'off', th && th.offsetParent ? (c.contains(th) ? (c.closest('.pn-l') ? 'left' : 'right') : 'astray') : 'nowhere'].join(' '); };
    const lv = St.S.c.level; St.S.c.level = 5;   /* (all he has: Session 3950) */
    G.Panels.open('shop', 'bram'); G.run(2, 1 / 60);
    /* his list is longer than its page: it is marked at the foot while more lies below, and at the head once it is scrolled */
    const L0 = document.querySelectorAll('.pn-shop .pn-list')[0], fold = () => ['above', 'below'].filter((k) => L0.classList.contains('is-' + k)).join('+') || 'whole';
    out.fold = fold(); L0.scrollTop = 1e4; G.run(2, 1 / 60); out.fold += ',' + fold(); L0.scrollTop = 0; G.run(2, 1 / 60); out.fold += ',' + fold(); out.rows = L0.querySelectorAll('.pn-row').length;
    out.sword = see(0, 'iron_sword'); out.bow = see(0, 'hunting_bow'); out.arrows = see(0, 'arrows'); out.hat = see(0, 'kettle_hat'); out.mine = see(1, 'old_staff');
    const n0 = G.Panels.thing.drawn; out.shown = await Promise.race([G.Panels.picture('thing'), new Promise((r) => setTimeout(r, 120000, 'never'))]);   /* by itself, as the pack's figure is */
    const cv = document.querySelector('.pn-shop .pn-thing canvas') /* the pack has a stand of its own since Session 3622 */, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 200) ink++;
    out.drawn = G.Panels.thing.drawn - n0; out.refused = G.Panels.thing.refused; out.ink = +(ink / (px.length / 4)).toFixed(3);
    out.cut = SHOPS.bram.filter((id) => { row(0, id).click(); G.run(2, 1 / 60); const c = document.querySelector('.pn-card:not(.is-idle)'), m = c.querySelector('.pn-meta'), d = c.querySelector('.pn-desc');
      return m.scrollWidth > m.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1 || d.scrollHeight > d.clientHeight + 1; }).join() || 'none';
    G.Panels.close(); G.run(2, 1 / 60); G.Panels.open('shop', 'barnaby'); G.run(2, 1 / 60);
    out.shield = see(0, 'round_shield'); out.torch = see(0, 'torch'); out.bread = see(0, 'bread');
    out.jerkin = see(0, 'leather_jerkin'); out.cuffs = see(0, 'hide_gauntlets'); out.greaves = see(0, 'leather_greaves');
    const { wornPiece, buildHuman } = await import('/src/actors/rig.js'), Th = await import('/src/actors/things.js'), tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3, body = tris(buildHuman(G.player.base).mesh.geometry);
    out.none = Object.keys(St.ITEMS).filter((id) => St.WORN.includes(St.ITEMS[id].type)).filter((id) => { const m = St.ITEMS[id].type === 'cloak' ? Th.thing(id) /* (a cloak is no part of a body: it lies as the thing it is; Session 3640) */ : wornPiece({ ...G.player.base, ...St.ITEMS[id].look }, St.ITEMS[id].type), n = m ? tris(m.geometry) : 0; if (m) m.geometry.dispose(); return !(n > 20 && n < body); }).join() || 'none';
    /* a gauntlet covers the hand and greaves the foot (his A of 15 Dec 2026 and his note on it): the pair alone reaches
       down past the cuff to the fingers, and the greaves alone reach the ground */
    const low = (id) => { const m = wornPiece({ ...G.player.base, ...St.ITEMS[id].look }, St.ITEMS[id].type); m.geometry.computeBoundingBox(); const y = m.geometry.boundingBox.min.y; m.geometry.dispose(); return +y.toFixed(2); };
    out.hand = low('iron_gauntlets'); out.foot = low('leather_greaves');
    G.Panels.close(); G.run(2, 1 / 60); out.off = G.Panels.thing.on;
    St.S.c.level = lv; if (lent) St.take('old_staff', 1); out.same = St.S.c.gold === gold && JSON.stringify(St.S.c.inv) === inv; out.errs = G.errs.slice(); return out;
  });
  t.check('the shop’s card shows the chosen thing by itself: a sword and a bow lying along the card, a shield upright, the torch, and a thing of yours on your own page; a hat, a jerkin, gauntlets and greaves as things that lie on a counter (Session 3622); every worn thing has a piece off a body too, for the ground, the gauntlets with the hand in them and the greaves with the foot; arrows and a loaf are shown too (Session 3622); no card is cut; it is drawn on the page; nothing is bought or sold by it; it goes when the shop shuts; his list, longer than its page, is marked at the foot and then at the head',
    alone.fold === 'below,above,below' && alone.sword === 'ironsword leans left' && alone.bow === 'huntbow leans left' && alone.arrows === 'arrows leans left' && alone.hat === 'kettle_hat upright left' && alone.mine === 'staff leans right' && alone.shield === 'shield upright left' && alone.torch === 'torch leans left' && alone.bread === 'bread upright left' &&
    alone.jerkin === 'leather_jerkin upright left' && alone.cuffs === 'hide_gauntlets upright left' && alone.greaves === 'leather_greaves upright left' && alone.none === 'none' && alone.hand < 0.82 && alone.foot < 0.06 &&
    alone.shown === true && alone.drawn === 1 && alone.ink > 0.01 && alone.ink < 0.6 && alone.cut === 'none' && !alone.off && alone.same && alone.errs.length === 0, JSON.stringify(alone));

  // every thing in the game can be seen where it is chosen (Michael, 26 Dec 2026; Session 3622; actors/things.js): each row of
  // ITEMS, and whatever a shop or a stall sells or a creature leaves, has a shape with triangles in it and no broken corner,
  // no two of them the same; each is shown as the pack is walked down; and all of it is let go as the pack shuts. An item
  // added without a shape fails here by its name: add a row to THINGS, whose head says how.
  const seen = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { SHOPS } = await import('/src/game/quests.js'), { TROPHY } = await import('/src/game/loot.js'), { PITCHES } = await import('/src/world/market.js');
    const { seenAs, pose } = await import('/src/ui/figure.js'), { THINGS } = await import('/src/actors/things.js'), out = { bad: [], like: [] }, was = JSON.stringify(St.S.c.inv), prints = new Map(), base = G.player.base;
    out.strays = [...Object.values(TROPHY), ...PITCHES.flatMap((p) => [...(p.always || []), ...(p.some || [])]).map((q) => (Array.isArray(q) ? q[0] : q))].filter((id) => !St.ITEMS[id]).join() || 'none';
    out.sold = Object.values(SHOPS).flat().filter((id) => St.ITEMS[id] && !seenAs(id, base)).join() || 'none'; out.idle = Object.keys(THINGS).filter((id) => id !== 'flask' && !St.ITEMS[id]).join() || 'none';
    for (const id in St.ITEMS) { const w = seenAs(id, base); if (!w) { out.bad.push(id + ': no shape'); continue; }
      const q = pose(w), g = q.mesh && q.mesh.geometry, a = g && g.attributes.position.array, n = a ? (g.index ? g.index.count : a.length / 3) / 3 : 0;
      if (!(n > 20)) out.bad.push(id + ': ' + n + ' triangles'); else if (a.some((v) => !Number.isFinite(v)) || !(q.half > 0)) out.bad.push(id + ': a broken corner');
      if (w.thing && a) { const k = a.length + ':' + a.reduce((s, v, i) => s + v * (1 + i % 7), 0).toFixed(3); if (prints.has(k)) out.like.push(id + '=' + prints.get(k)); prints.set(k, id); } q.drop(); }
    for (const id in St.ITEMS) if (!St.count(id)) St.give(id, 1, true);
    G.Panels.open('inventory'); G.run(2, 1 / 60); out.blank = [];
    for (const e of document.querySelectorAll('.pn-row')) { if (!e.offsetParent) continue; const id = e.dataset.id; e.click(); G.run(1, 1 / 60); const lone = document.querySelector('.pn-with').classList.contains('is-alone'), f = lone ? G.Panels.stand : G.Panels.figure; if (!f.on || (lone && !f.kind)) out.blank.push(id); out.n = (out.n || 0) + 1; }
    out.all = out.n >= Object.keys(St.ITEMS).filter((id) => St.count(id)).length; G.Panels.close(); G.run(2, 1 / 60); out.off = G.Panels.stand.on || G.Panels.figure.on;
    const old = JSON.parse(was), had = (id) => old.reduce((k, q) => k + (q[0] === id ? q[1] : 0), 0); for (const id in St.ITEMS) { const d = St.count(id) - had(id); if (d > 0) St.take(id, d); } G.run(1, 1 / 60); out.same = St.S.c.inv.length === old.length;
    out.bad = out.bad.join() || 'none'; out.like = out.like.join() || 'none'; out.blank = out.blank.join() || 'none'; out.errs = G.errs.slice(); return out;
  });
  t.check('every item in the game has a shape to be shown by, and no two the same; so has whatever a shop or a stall sells or a creature leaves; walking down the pack shows each one, on you or by itself, and none is left blank; all of it goes when the pack shuts',
    seen.bad === 'none' && seen.like === 'none' && seen.strays === 'none' && seen.sold === 'none' && seen.idle === 'none' && seen.blank === 'none' && seen.all && !seen.off && seen.same && seen.errs.length === 0, JSON.stringify(seen));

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
  t.check('the buttons do what the hand’s row says', hand.steel === '{"quick":"light1","held":"heavy","moving":"thrust","fall":"light3_fall","leap":"heavy_leap","answer":"riposte","guard":0.8,"harm":"edge","name":"steel"}' /* `fall` and `leap`: the two blows made in the air, Session 3370; the leap is the held blow's since 3373 */
    && hand.first === 'steel light1 heavy thrust thrust 0.8' && hand.second === 'other light3 thrust light2 light2 0.4' && hand.back === 'steel', JSON.stringify(hand));

  // the bow (1.6): an arrow loosed is a blow where it lands and is spent, and with none the string is not drawn
  const bow = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { Shots } = await import('/src/game/shots.js'), p = G.player, f = G.foes.find((x) => x.id === 'road:0'), was = G.S.c.equip.weapon;
    const y = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); G.go(f.pos.x + Math.sin(y) * 12, f.pos.z + Math.cos(y) * 12, y);
    St.give('hunting_bow', 1, true); St.give('arrow', 3, true); St.equip('hunting_bow'); G.run(4, 1 / 60); G.cam.yaw = p.yawTo(f);
    /* pointed by hand at the sky, with the wolves looking elsewhere: a drawn arrow leaves on the line the camera is on, not above it (Session 3174) */
    const V = THREE.Vector3, near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight); for (const x of near) x.sight = 0;
    G.cam.pitch = -0.45; G.hold('attack', true); G.run(70, 1 / 60); G.hold('attack', false); let m = 0; while (!Shots.flying.length && m++ < 60) G.run(1, 1 / 60);
    const s = Shots.flying[0], line = G.cam.c.getWorldDirection(new V()), sent = { fast: s ? s.v.length() : 0, rise: s ? Math.asin(s.v.y / s.v.length()) - Math.asin(line.y) : 9 };
    Shots.clear(); p.act = null; p.mode = 'move'; G.cam.pitch = 0.2; near.forEach((x, i) => { x.sight = saw[i]; }); G.run(20, 1 / 60);
    /* locked, so the shot is at this wolf and not at its neighbour, wherever the two have wandered */
    p.target = f;
    const out = { row: p.hand.name, guard: p.blockRate, hp: f.hp, ...sent }; let n = 0;
    G.tap('attack'); out.move = p.act && p.act.def.name; while (f.hp === out.hp && n++ < 120) { G.run(1, 1 / 60); if (!out.snap && Shots.flying[0]) out.snap = Shots.flying[0].v.length(); }
    out.hurt = f.hp < out.hp; out.left = St.count('arrow'); out.inBody = f.arrows; out.learned = G.S.c.skills.bow[1] > 0 || G.S.c.skills.bow[0] > 5;
    St.take('arrow', out.left); p.act = null; p.mode = 'move'; G.run(20, 1 / 60); G.tap('attack'); out.none = !p.act;
    /* his note of 9 Dec (Session 3186): a tapped shot is made at a slow walk, never rooted. The least the feet go through one, a direction held */
    for (const x of near) x.sight = 0; p.target = null; St.give('arrow', 1, true); G.hold('left', true); G.run(40, 1 / 60); G.tap('attack'); out.walked = p.act && p.act.def.name; let least = 9, k = 0;
    while (p.act && p.act.def.name === 'snap' && k++ < 90) { if (p.act.t > 0.1) least = Math.min(least, Math.hypot(p.vel.x, p.vel.z)); G.run(1, 1 / 60); }
    G.hold('left', false); out.pace = +least.toFixed(1); St.take('arrow', St.count('arrow')); near.forEach((x, i) => { x.sight = saw[i]; });
    p.target = null; St.equip(was); Shots.clear(); p.act = null; p.mode = 'move'; out.back = p.hand.name; return out;
  });
  t.check('an arrow loosed is a blow where it lands, and is spent; pointed by hand it leaves on its line, a full draw far faster than a snap; a tapped shot is made at a walk', bow.row === 'bow' && bow.guard === 0.4 && bow.move === 'snap' && bow.hurt && bow.left === 1 && bow.inBody === 1
    && bow.learned && bow.none && bow.back === 'steel' && bow.fast > bow.snap * 1.6 && Math.abs(bow.rise) < 0.02 && bow.walked === 'snap' && bow.pace > 1.5 && bow.pace < 3, JSON.stringify(bow));
  /* his notes of 28 Dec 2026 (Session 3956): a tapped shot with no lock goes where the view points, past an enemy who stands beside the line; and one in the head, pointed by hand, does more */
  const top = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { Shots } = await import('/src/game/shots.js'), V = THREE.Vector3, p = G.player, f = G.foes.find((x) => x.id === 'road:0'), was = G.S.c.equip.weapon, up = f.update, hp = f.hp, max = f.hpMax, out = {};
    f.update = () => {}; f.mode = 'move'; f.act = null; f.block = false; f.vel.set(0, 0, 0); const y = p.yawTo(f); G.go(f.pos.x + Math.sin(y) * 10, f.pos.z + Math.cos(y) * 10, y); St.equip('hunting_bow'); St.give('arrow', 2, true); p.target = null; G.cam.yaw = p.yawTo(f) + 0.16; G.cam.pitch = 0.05; G.run(20, 1 / 60);
    G.tap('attack'); let n = 0; while (!Shots.flying.length && n++ < 60) G.run(1, 1 / 60); const s = Shots.flying[0], d = G.camera.getWorldDirection(new V()); let off = s ? Math.atan2(-s.v.x, -s.v.z) - Math.atan2(-d.x, -d.z) : 9; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); out.off = +off.toFixed(3); out.dot = G.hud.dot.classList.contains('on'); Shots.clear();
    f.rig.root.updateMatrixWorld(true); const at = (q) => { f.hp = f.hpMax = 1e6; f.headT = -9; const v = new V().subVectors(q, p.pos).setY(0).normalize().multiplyScalar(50); Shots.loose(p, q.clone().addScaledVector(v, -0.08), v, { name: 'draw', shot: true, byHand: true, skill: 'bow', dmg: 1, post: 0 }, 1); for (let i = 0; i < 20 && f.hp === 1e6; i++) Shots.update(1 / 60); Shots.clear(); return [+(1e6 - f.hp).toFixed(1), f.headT > 0]; };
    const h = f.headPos(new V()); out.head = at(h); out.body = at(new V(f.pos.x, f.pos.y + 0.45, f.pos.z));
    f.hp = hp; f.hpMax = max; f.update = up; St.take('arrow', St.count('arrow')); St.equip(was); p.act = null; p.mode = 'move'; G.run(5, 1 / 60); return out;
  });
  t.check('a bow with no lock shoots where the view points, and a shot in the head, pointed by hand, does more than one in the body', top.off < 0.06 && top.dot && top.head[1] && !top.body[1] && top.head[0] > top.body[0] * 1.25, JSON.stringify(top));

  // the staff (1.7): a dart is a blow where it lands and is paid in magicka (7 since Session 3329; it was 5), which comes back in seconds with a staff in
  // the hand; and a ward meets a blow for magicka and nothing else
  const staff = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { Shots } = await import('/src/game/shots.js'), { strike } = await import('/src/game/combat.js'), p = G.player, f = G.foes.find((x) => x.id === 'road:0'), was = G.S.c.equip.weapon;
    const y = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); G.go(f.pos.x + Math.sin(y) * 12, f.pos.z + Math.cos(y) * 12, y);
    St.give('old_staff', 1, true); St.equip('old_staff'); G.run(4, 1 / 60);
    /* cast at a walk, the wolves looking elsewhere and the darts sent the other way: the feet keep going, slower, and the second dart of a run is another motion (Session 3175) */
    const near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight), pace = () => Math.hypot(p.vel.x, p.vel.z); for (const x of near) x.sight = 0;
    G.cam.yaw = y + Math.PI; p.target = null; p.mp = p.mpMax; G.hold('left', true); G.run(30, 1 / 60); const ran = pace();
    G.tap('attack'); G.run(13, 1 / 60); G.tap('attack'); G.run(8, 1 / 60); const second = p.act && p.act.def.name, walked = pace();
    G.hold('left', false); Shots.clear(); p.act = null; p.mode = 'move'; near.forEach((x, i) => { x.sight = saw[i]; }); G.go(f.pos.x + Math.sin(y) * 12, f.pos.z + Math.cos(y) * 12, y); G.run(20, 1 / 60);
    G.cam.yaw = p.yawTo(f); p.target = f; p.mp = p.mpMax; p.stam = p.stamMax;
    const out = { row: p.hand.name, guard: p.blockRate, hp: f.hp, ran: +ran.toFixed(2), walked: +walked.toFixed(2), second }; let n = 0;
    G.tap('attack'); out.move = p.act && p.act.def.name; out.breath = Math.round(p.stamMax - p.stam); while (f.hp === out.hp && n++ < 120) G.run(1, 1 / 60);
    out.hurt = f.hp < out.hp; out.paid = +(p.mpMax - p.mp).toFixed(1);
    /* magicka comes back between two and three times as fast as with a sword, once a second has gone by */
    p.mp = 5; p.mpT = -9; G.run(120, 1 / 60); out.back2s = p.mp - 5; St.equip(was); p.mp = 5; G.run(120, 1 / 60); out.times = +(out.back2s / (p.mp - 5)).toFixed(2); St.equip('old_staff'); G.run(2, 1 / 60);
    p.mp = p.mpMax; p.stam = p.stamMax; p.hp = p.hpMax; p.yaw = p.yawTo(f); p.block = true; p.parryT = -9;
    out.ward = strike(f, p, { name: 'test', dmg: 1, post: 1 }, { n: 9001, charge: 1 }, p.centre(new THREE.Vector3()));
    out.wardPaid = p.mp === p.mpMax && p.hp === p.hpMax && p.stam < p.stamMax; p.block = false;
    /* attack held with enough for a dart and too little for the gathered cast (his note of 9 Dec, Session 3184): the dart goes as a dart, its motion never set back, and the bar is shaken once. And with no stamina for a dart, a button held down gathers all the same */
    let said = 0, set = 0, last = -1; const seen = []; G.on('nomp', () => { said++; }); p.target = null; p.act = null; p.mode = 'move'; G.cam.yaw = y + Math.PI; Shots.clear(); G.run(4, 1 / 60); p.mp = 8; p.mpT = G.t;
    G.hold('attack', true); for (let i = 0; i < 40; i++) { G.run(1, 1 / 60); const a = p.act; if (a) { if (!seen.includes(a.def.name)) { seen.push(a.def.name); last = -1; } if (a.t < last) set++; last = a.t; } } G.hold('attack', false);
    out.low = [seen.join('+'), set, said].join(); out.lowPaid = p.mp >= 8; p.act = null; p.mode = 'move'; Shots.clear(); p.mp = p.mpMax; p.stam = 0; p.stamT = G.t; G.hold('attack', true); G.run(24, 1 / 60); out.winded = p.act && p.act.def.name; G.hold('attack', false); G.run(60, 1 / 60); out.heldPaid = p.mp < p.mpMax - 8;
    p.target = null; St.equip(was); Shots.clear(); p.act = null; p.mode = 'move'; p.mp = p.mpMax; p.hp = p.hpMax; out.back = p.hand.name; return out;
  });
  t.check('a dart from the staff is a blow paid in stamina and no magicka, and so is its ward, and a gathered cast is paid in magicka; magicka comes back two to three times as fast as with a sword; it is cast at a walk, and the next dart of a run is another motion; held with too little for the gathered cast, the dart goes as a dart', staff.row === 'staff' && staff.guard === 1 && staff.move === 'dart' && staff.hurt && staff.paid === 0 && staff.breath === 9
    && staff.times >= 2 && staff.times <= 3 && staff.winded === 'gather' && staff.heldPaid && staff.ward === 'block' && staff.wardPaid && staff.back === 'steel' && staff.second === 'dart2' && staff.walked > 1.5 && staff.walked < staff.ran - 1.5 && staff.low === 'dart,0,1' && staff.lowPaid === true, JSON.stringify(staff));

  // the wand (1.7, Session 3178): the staff's word from one hand. Its dart leaves sooner and flies faster than the staff's and
  // does the same harm; held, it is one bolt and no burst; with no shield its guard is a ward, and with one the shield is the
  // guard. Either is paid in stamina with the magicka untouched (Session 3927)
  const wand = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { MOVES } = await import('/src/game/moves.js'), { Shots } = await import('/src/game/shots.js'), { strike } = await import('/src/game/combat.js'), p = G.player, f = G.foes.find((x) => x.id === 'road:1'), was = G.S.c.equip.weapon;
    const near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight); for (const x of near) x.sight = 0;
    const y = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); G.go(f.pos.x + Math.sin(y) * 12, f.pos.z + Math.cos(y) * 12, y); f.hp = f.hpMax;
    St.give('old_wand', 1, true); St.equip('old_wand'); G.run(20, 1 / 60); G.cam.yaw = p.yawTo(f); p.target = f; p.mp = p.mpMax; p.stam = p.stamMax;
    const out = { row: p.hand.name, two: !!p.hand.two, ward: p.ward, hp: f.hp, staff: [MOVES.dart.loose, MOVES.dart.speed, MOVES.dart.dmg, MOVES.dart.stam, MOVES.gather.dmg, MOVES.gather.mp].join() }; let n = 0;
    G.tap('attack'); out.move = p.act && p.act.def.name; out.like = [p.act.def.dmg, p.act.def.stam, MOVES.bolt.dmg, MOVES.bolt.mp].join(); while (!Shots.flying.length && n++ < 40) G.run(1, 1 / 60);
    out.leaves = +p.act.t.toFixed(2); out.breath = Math.round(p.stamMax - p.stam); out.fast = Shots.flying[0] ? Math.round(Shots.flying[0].v.length()) : 0; n = 0; while (f.hp === out.hp && n++ < 120) G.run(1, 1 / 60);
    out.hurt = f.hp < out.hp; out.paid = +(p.mpMax - p.mp).toFixed(1);
    /* held and let go: one bolt in the air, and nothing that bursts */
    Shots.clear(); p.act = null; p.mode = 'move'; p.mp = p.mpMax; G.run(20, 1 / 60); G.hold('attack', true); G.run(60, 1 / 60); out.held = p.act && p.act.def.name; G.hold('attack', false);
    n = 0; while (!Shots.flying.length && n++ < 40) G.run(1, 1 / 60); out.bolt = Shots.flying.length === 1 && Shots.flying[0].def.heavy && !Shots.flying[0].def.burst;
    Shots.clear(); p.act = null; p.mode = 'move'; G.run(20, 1 / 60);
    const guard = () => { p.mp = p.mpMax; p.stam = p.stamMax; p.hp = p.hpMax; p.yaw = p.yawTo(f); p.block = true; p.parryT = -9; const how = strike(f, p, { name: 'test', dmg: 1, post: 1 }, { n: 9100 + p.swingN++, charge: 1 }, p.centre(new THREE.Vector3())); p.block = false; return [how, p.mp < p.mpMax ? 'magicka' : '', p.stam < p.stamMax ? 'stamina' : ''].filter(Boolean).join(' '); };
    out.alone = guard(); St.give('round_shield', 1, true); St.equip('round_shield'); out.shield = [p.shield, p.ward, p.blockRate].join(); out.beside = guard();
    St.take('round_shield', 1); St.equip(was); near.forEach((x, i) => { x.sight = saw[i]; }); p.target = null; Shots.clear(); p.act = null; p.mode = 'move'; p.mp = p.mpMax; p.stam = p.stamMax; p.hp = p.hpMax; out.back = p.hand.name + ' ' + p.ward; return out;
  });
  t.check('a wand casts the staff’s word from one hand: a quicker, faster dart of the same harm, one bolt when held, and a shield beside it is the guard', wand.row === 'wand' && !wand.two && wand.ward === true && wand.move === 'flick' && wand.hurt
    && wand.staff === '0.2,30,0.6,9,1,14' && wand.like === '0.6,9,1,14' && wand.leaves < 0.19 && wand.fast === 45 && wand.paid === 0 && wand.breath === 9 && wand.held === 'bolt' && wand.bolt
    && wand.alone === 'block stamina' && wand.shield === 'true,false,1' && wand.beside === 'block stamina' && wand.back === 'steel false', JSON.stringify(wand));

  // a gamepad that is awake (his staff's second note, 9 Dec): each key and button lets go only of what it pressed. A pad
  // reads every button on every frame, and one read as up used to let go of the action whoever held it, so with a pad
  // awake and untouched a held mouse button was a tap and Shift, the guard and Space held nothing
  const pad = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { Shots } = await import('/src/game/shots.js'), p = G.player, I = G.Input, cv = document.querySelector('canvas'), was = G.S.c.equip.weapon, out = {};
    const near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight), f = near[0]; for (const x of near) x.sight = 0;
    const mouse = (b, d) => (d ? cv : window).dispatchEvent(new MouseEvent(d ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
    const key = (code, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true }));
    const fake = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    /* a browser calls a trigger pressed from about an eighth of its travel */
    const btn = (i, v) => { fake.buttons[i].value = v; fake.buttons[i].pressed = v > 30 / 255; };
    const lock = I.locked; let said = 0; G.on('nomp', () => { said++; }); I.locked = true; navigator.getGamepads = () => [fake];
    St.give('old_staff', 1, true); St.equip('old_staff'); p.target = null; G.cam.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)) + Math.PI; G.run(4, 1 / 60);
    /* something held for a little over a second: the moves it began, how often the bar was shaken, how long the game took it to be held */
    const hold = (mp, press, lets, each) => {
      p.act = null; p.mode = 'move'; Shots.clear(); G.run(24, 1 / 60); p.mp = mp; p.mpT = G.t; p.stam = p.stamMax; said = 0; const seen = []; let top = 0;
      press(); for (let i = 0; i < 70; i++) { if (each) each(i); G.run(1, 1 / 60); if (p.act && seen[seen.length - 1] !== p.act) seen.push(p.act); top = Math.max(top, p.atkHeld); }
      lets(); G.run(50, 1 / 60); return [seen.map((a) => a.def.name).join('+') || '-', said, top > 1].join();
    };
    out.mouse = hold(p.mpMax, () => mouse(0, true), () => mouse(0, false)); out.mouseLow = hold(8, () => mouse(0, true), () => mouse(0, false));
    out.rb = hold(8, () => btn(5, 1), () => btn(5, 0)); out.rt = hold(8, () => btn(7, 1), () => btn(7, 0));
    out.waver = hold(p.mpMax, () => {}, () => btn(7, 0), (i) => btn(7, i % 4 < 2 ? 0.14 : 0.1));
    p.act = null; p.mode = 'move'; Shots.clear(); p.mp = p.mpMax; G.run(20, 1 / 60);
    key('ShiftLeft', true); mouse(2, true); G.run(4, 1 / 60); out.holds = [I.down('sprint'), I.down('block'), p.block].join(); key('ShiftLeft', false); mouse(2, false); G.run(10, 1 / 60);
    key('Space', true); G.run(3, 1 / 60); out.jump = I.down('jump'); key('Space', false); G.run(80, 1 / 60);
    /* the pad holds RB: a mouse button pressed and let go beside it does not let the pad's hold go. And a pad that goes lets go */
    btn(5, 1); G.run(3, 1 / 60); mouse(0, true); mouse(0, false); out.beside = I.down('attack'); btn(5, 0); G.run(2, 1 / 60); out.letGo = !I.down('attack');
    btn(10, 1); G.run(2, 1 / 60); out.had = I.down('sprint'); navigator.getGamepads = () => []; G.run(2, 1 / 60); out.gone = !I.down('sprint');
    delete navigator.getGamepads; I.locked = lock; I.usedPad = false; I.pad = false; St.equip(was); near.forEach((x, i) => { x.sight = saw[i]; });
    p.target = null; Shots.clear(); p.act = null; p.mode = 'move'; p.mp = p.mpMax; p.stam = p.stamMax; p.hp = p.hpMax; G.run(20, 1 / 60); out.back = p.hand.name; return out;
  });
  t.check('with a gamepad awake a hold on the mouse or the keyboard is still a hold (the gathered cast, the sprint, the guard, the jump); a hold on the pad is one; a trigger wavering at its edge is one press; a pad that goes lets go',
    pad.mouse === 'dart+gather,0,true' && pad.mouseLow === 'dart,1,true' && pad.rb === 'dart,1,true' && pad.rt === '-,1,true' && pad.waver === 'gather,0,true' && pad.holds === 'true,true,true' && pad.jump === true
    && pad.beside === true && pad.letGo === true && pad.had === true && pad.gone === true && pad.back === 'steel', JSON.stringify(pad));

  // the torch (the wand's off hand, Session 3179): it goes where a shield goes, burns as one of the world's fires at the hand,
  // and guards nothing. A shield takes its place; both hands on a staff put it away
  const torch = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), p = G.player, wasS = G.S.c.equip.shield, wasW = G.S.c.equip.weapon, fires = () => G.fx.fires.filter((f) => f.torch);
    if (wasS) St.equip(wasS); G.run(3, 1 / 60); const bare = [p.blockRate, p.guardCost, +p.armor.toFixed(3)].join(), out = { bare: fires().length };
    St.give('torch', 1, true); St.equip('torch'); G.run(6, 1 / 60); const f = fires()[0];
    out.lit = fires().length; out.off = p.off; out.shield = p.shield; out.same = [p.blockRate, p.guardCost, +p.armor.toFixed(3)].join() === bare; out.slot = G.S.c.equip.shield;
    out.near = !!f && Math.hypot(f.x - p.pos.x, f.z - p.pos.z) < 0.8 && f.y - p.pos.y > 1.2 && f.y - p.pos.y < 2.1 && f.zone === G.zone;
    const hadStaff = St.count('old_staff'); if (!hadStaff) St.give('old_staff', 1, true); St.equip('old_staff'); G.run(3, 1 / 60); out.both = [p.off, fires().length].join(); St.equip(wasW); G.run(3, 1 / 60); out.again = fires().length;
    St.give('round_shield', 1, true); St.equip('round_shield'); G.run(3, 1 / 60); out.swap = [G.S.c.equip.shield, p.off, p.shield, fires().length].join();
    St.take('round_shield', 1); St.take('torch', 1); if (!hadStaff) St.take('old_staff', 1); if (wasS && G.S.c.equip.shield !== wasS) St.equip(wasS); G.run(3, 1 / 60); out.back = [G.S.c.equip.shield === wasS, fires().length].join(); return out;
  });
  t.check('a torch is held where a shield is: it burns at the hand, guards nothing, and gives way to a shield or to both hands', torch.bare === 0 && torch.lit === 1 && torch.off === 'torch' && torch.shield === false && torch.same && torch.slot === 'torch'
    && torch.near && torch.both === ',0' && torch.again === 1 && torch.swap === 'round_shield,shield,true,0' && torch.back === 'true,0', JSON.stringify(torch));

  // weapons by family (1.5, from Session 3180): a weapon's family is its row of the hand's table, with a chain, a held blow
  // and a reach of its own. The blow's step stops where the weapon's length puts you: closer with a dagger than a sword
  const fam = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { MOVES, HANDS } = await import('/src/game/moves.js'), p = G.player, f = G.foes.find((x) => x.id === 'road:1'), was = G.S.c.equip.weapon;
    const near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight); for (const x of near) x.sight = 0;
    /* the wolf stands still for it: its turns are stopped, and given back after */
    const turn = f.update; f.update = () => {}; f.act = null; f.block = false;
    const y = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z));
    const stand = (d) => { p.act = null; p.mode = 'move'; p.target = null; G.go(f.pos.x + Math.sin(y) * d, f.pos.z + Math.cos(y) * d, y); f.hp = f.hpMax; f.post = 0; f.mode = 'move'; p.stam = p.stamMax; p.hp = p.hpMax; G.run(8, 1 / 60); p.target = f; };
    /* one tap from 1.9 m: what the move is, whether it lands, and how far from the wolf's edge its step has left you */
    const blow = () => { stand(1.9); const hp = f.hp; G.tap('attack'); const name = p.act && p.act.def.name; let n = 0; while (p.act && n++ < 90) G.run(1, 1 / 60); return { name, hurt: f.hp < hp, gap: +(p.dist(f) - f.radius).toFixed(2) }; };
    /* the button held from rest, in reach of the wolf: the held blow follows whatever a frame's length, and the quick blow it began as never lands
       (his note of 10 Dec: the dagger's stab landed first and no held blow came, but at sixty frames a second exactly, which is all this had tried) */
    const held = () => { const got = [60, 30, 144].map((fps) => { stand(1.9); const hp = f.hp; G.hold('attack', true); G.run(Math.round(0.4 * fps), 1 / fps); const name = p.act && p.act.def.name, hurt = f.hp < hp; G.hold('attack', false); return name + (hurt ? ', a blow landed first' : ''); }); return got.every((n) => n === got[0]) ? got[0] : got.join(' / '); };
    const out = { steel: blow() }, row = (id) => { St.give(id, 1, true); St.equip(id); G.run(4, 1 / 60); const h = p.hand, o = { row: h.name, two: !!h.two, guard: h.guard, len: p.anim.item.userData.len, chain: [MOVES[h.quick].next, MOVES[MOVES[h.quick].next].next].join(), blow: blow(), held: held() }; St.equip(was); St.take(id, 1); return o; };
    out.dagger = row('iron_dagger'); out.axe = row('wood_axe'); out.mace = row('iron_mace'); out.great = row('iron_greatsword'); out.round = row('iron_greataxe'); out.maul = row('iron_maul');
    /* the mace's six are the axe's six number for number, with motions of their own (Session 3189) */
    out.same = [['chop', 'clout'], ['hack', 'swat'], ['fell', 'heave'], ['cleave', 'smash'], ['hew', 'batter'], ['brain', 'upend']].every(([a, b]) => ['dur', 'chain', 'stam', 'dmg', 'post', 'hit', 'lunge'].every((k) => String(MOVES[a][k]) === String(MOVES[b][k])) && String(MOVES[a].keys) !== String(MOVES[b].keys));
    /* a blow's step is measured as it begins (Session 3189): an axe wound a metre from a wolf that has backed off 1.2 m by the time it is let go */
    const far = () => { St.give('wood_axe', 1, true); St.equip('wood_axe'); G.run(4, 1 / 60); stand(1.0 + f.radius); f.hp = 1e6; const pm = f.postMax, wx = f.pos.x, wz = f.pos.z, wy = f.pos.y, x0 = p.pos.x, z0 = p.pos.z, hp = f.hp; f.postMax = 1e9; G.hold('attack', true); let n = 0, moved = false, name = '';
      while (n++ < 240) { G.run(1, 1 / 60); const a = p.act; if (!a) { if (n > 30) break; continue; } name = a.def.name; if (a.held > 0.3 && !moved) { moved = true; f.pos.x -= Math.sin(y) * 1.2; f.pos.z -= Math.cos(y) * 1.2; f.pos.y = p.pos.y; } if (a.held > 0.6) G.hold('attack', false); }
      const o = { name, hurt: f.hp < hp, stepped: +Math.hypot(p.pos.x - x0, p.pos.z - z0).toFixed(2) }; G.hold('attack', false); f.pos.x = wx; f.pos.z = wz; f.pos.y = wy; f.postMax = pm; f.hp = f.hpMax; f.post = 0; f.mode = 'move'; p.act = null; p.mode = 'move'; St.equip(was); St.take('wood_axe', 1); return o; };
    out.far = far();
    /* a wolf's head counts (Session 3189): head-on, an axe's chop from 2.9 m passes through its head and short of the circle its body is counted by */
    const head = (on) => { St.give('wood_axe', 1, true); St.equip('wood_axe'); G.run(4, 1 / 60); const yaw = f.yaw, nose = f.nose; f.yaw = y + Math.PI; if (!on) f.nose = 0; stand(2.9); p.target = null; const wy = f.pos.y; f.pos.y = p.pos.y; const hp = f.hp; p.attack('chop', y, false); let n = 0; while (p.act && n++ < 90) G.run(1, 1 / 60);
      const hurt = f.hp < hp; f.yaw = yaw; f.nose = nose; f.pos.y = wy; f.hp = f.hpMax; f.post = 0; f.mode = 'move'; p.act = null; p.mode = 'move'; St.equip(was); St.take('wood_axe', 1); return hurt; };
    out.head = [f.nose, head(true), head(false)];
    /* kinds of harm (his A of 10 Dec): one blow and one roll, as each weapon's kind in turn, on one of the Uncleared and on the wolf */
    const { strike, harmKind } = await import('/src/game/combat.js'), dead = G.foes.find((x) => x.type === 'dead'), pw = p.power;
    /* each blow is practice, and practice is power: the power is held where it stood, so that only the kind differs */
    const harm = (tgt, row) => { p.hand = HANDS[row] || HANDS.steel /* a spell is the word whatever is held (Session 3897) */; p.power = pw; const hp = tgt.hp = 1e6; strike(p, tgt, row === 'spell' ? { name: 'test', dmg: 3, post: 0, spell: true } : row === 'staff' ? { name: 'test', dmg: 3, post: 0, shot: true, word: true } : row === 'bow' ? { name: 'test', dmg: 3, post: 0, shot: true } : { name: 'test', dmg: 3, post: 0 }, { n: 9400, charge: 1 }, tgt.centre(new THREE.Vector3())); tgt.mode = 'move'; return hp - tgt.hp; };
    /* and the right blow for the look of it (his A of 28 Dec; Session 3928): a boar bleeds from a blade and says so, and nothing in the table takes less than it did but the Uncleared */
    const { FAMILY, KIND } = await import('/src/game/weakness.js'), boar = G.foes.find((x) => x.type === 'boar'), rows = (T) => Object.entries(T).flatMap(([k, r]) => typeof r === 'object' && k !== 'dead' && r !== FAMILY.dead ? ['edge', 'point', 'weight', 'arrow', 'word'].filter((b) => r[b] < 1).map((b) => k + '.' + b) : []);
    const keen = (r) => { boar.keenT = -9; const h = harm(boar, r); return [h, boar.keenT > 0]; }; out.right = { boar: boar ? ['steel', 'mace', 'bow', 'staff'].map(keen) : [], less: [...rows(FAMILY), ...rows(KIND)] }; if (boar) boar.reset();
    out.kinds = { dead: dead ? ['steel', 'axe', 'great', 'dagger', 'bow', 'mace', 'staff', 'spell'].map((r) => harm(dead, r)) : [], wolf: ['steel', 'dagger', 'mace', 'staff'].map((r) => harm(f, r)),
      names: [harmKind({ hand: HANDS.steel }, MOVES.light1), harmKind({ hand: HANDS.mace }, MOVES.clout), harmKind({ hand: HANDS.dagger }, MOVES.stab), harmKind({ hand: HANDS.bow }, MOVES.snap), harmKind({ hand: HANDS.staff }, MOVES.dart)].join() };
    St.recalc(); if (dead) dead.reset(); f.hp = f.hpMax; f.post = 0; f.mode = 'move';
    /* harm by the second (Session 3188): four runs of three taps, each pressed as soon as the last lets it begin, on a wolf that cannot fall or be staggered; from the first blow to the thirteenth (twelve since Session 3189, where six left the figure to the rolls) */
    const rate = (id) => { const learnt = JSON.stringify(St.S.c.skills); St.give(id, 1, true); St.equip(id); G.run(4, 1 / 60); stand(1.9); const pm = f.postMax; f.postMax = 1e9; f.hp = 1e6; let hp = f.hp, t1 = 0, sum = 0, n = 0, fr = 0;
      for (; fr < 1200 && n < 13; fr++) { const a = p.act; G.hold('attack', !a || (a.t >= a.def.chain + 0.012 && a.t < a.def.chain + 0.03)); p.stam = p.stamMax; G.run(1, 1 / 60); if (f.hp < hp) { n++; if (n === 1) t1 = fr; if (n < 13) sum += hp - f.hp; hp = f.hp; St.S.c.skills = JSON.parse(learnt); St.recalc(); /* the hand learns nothing here: each blow taught it, and the one measured last was flattered by all before it (Session 3941) */ } }
      G.hold('attack', false); f.postMax = pm; f.hp = f.hpMax; f.post = 0; f.mode = 'move'; p.act = null; p.mode = 'move'; St.equip(was); St.take(id, 1); return n < 13 ? 0 : +(sum / ((fr - t1) / 60)).toFixed(1); };
    out.rate = { sword: rate('iron_sword'), dagger: rate('iron_dagger'), great: rate('iron_greatsword') };
    /* the breath after a chain (END, game/moves.js; Session 4077): the attack pressed eight times a second, and when each blow began */
    const click = (secs, other) => { stand(9); p.owe = -9; p.links = 0; f.pos.x += 60; const at = [], t0 = G.t; let a = null; for (let i = 0; i < secs * 60; i++) { if (i % 8 === 0) G.tap('attack'); if (other) other(i); p.stam = p.stamMax; G.run(1, 1 / 60); if (p.act && p.act !== a) { a = p.act; at.push([a.def.name, G.t - t0]); } } f.pos.x -= 60; G.hold('back', false); G.run(80, 1 / 60); return at; };
    /* a held blow keeps the feet where they are until it is let go, and then takes its step (4077: a sword's slid seven metres, and a dagger's eighteen at thirty frames a second). The two-handers': a weapon in one hand charges (below) */
    { const slide = (id, fps) => { St.give(id, 1, true); St.equip(id); G.run(4, 1 / 60); stand(9); p.owe = -9; f.pos.x += 60; G.hold('attack', true); G.run(Math.round(0.5 * fps), 1 / fps); const a = p.pos.clone(); G.run(Math.round(0.5 * fps), 1 / fps); const b = p.pos.clone(), held = p.act && p.act.def.hold > 0; G.hold('attack', false); G.run(fps, 1 / fps); const r = [held, a.distanceTo(b) < 0.1, b.distanceTo(p.pos) > 1.2].join(); f.pos.x -= 60; St.equip(was); St.take(id, 1); return r; };
      out.feet = [[60, 'steel_greatsword'], [30, 'steel_greatsword'], [60, 'steel_maul'], [30, 'steel_maul']].map(([n, id]) => slide(id, n)).join(' ');
      /* but one of a weapon in one hand carries you forward, seven metres and no further however long it is held, and no nearer an enemy than the weapon's own distance (RUSH, game/moves.js; Sessions 4120 and 4143): how far it has gone by the
         moment before it lets itself go, how far in all with the button never let go, how far off an enemy four metres away it stops, and what the run of it cost in stamina: free, one who only holds the button won more */
      const charge = (id, fps) => { St.give(id, 1, true); St.equip(id); G.run(4, 1 / 60); stand(9); p.owe = -9; f.pos.x += 60; const from = p.pos.clone(); let gone = 0, had = 0, paid = 0; p.stam = p.stamMax; G.hold('attack', true); for (let i = 0; i < 2.8 * fps; i++) { G.run(1, 1 / fps); if (p.act && p.act.def.hold && !p.act.released) { gone = from.distanceTo(p.pos); had = had || p.stam; paid = had - p.stam; } } const all = from.distanceTo(p.pos); G.hold('attack', false); G.run(fps, 1 / fps); f.pos.x -= 60;
        stand(5); p.owe = -9; f.hp = 1e6; G.hold('attack', true); G.run(Math.round(1.1 * fps), 1 / fps); const gap = p.act && p.act.def.hold && !p.act.released ? p.dist(f) - f.radius : 0; G.hold('attack', false); G.run(fps, 1 / fps); f.hp = f.hpMax; f.post = 0; f.mode = 'move'; St.equip(was); St.take(id, 1); return [gone, all, gap, paid].map((v) => +v.toFixed(2)); };
      out.charge = [['steel_sword', 60], ['steel_sword', 30], ['steel_axe', 60], ['steel_mace', 60], ['steel_dagger', 60], ['steel_dagger', 30]].map((q) => charge(...q)); }
    /* the last stroke of a chain is held while its breath runs, and the weapon is not up again before a blow may begin (`stay`, actors/player.js; Session 4120): how far the point strays from where the stroke
       ended while a fifth to seven tenths of the breath has gone, how far it is from there as the breath ends, and how long that breath is */
    { const a = new THREE.Vector3(), b = new THREE.Vector3(), point = () => { p.anim.blade(a, b); const x = b.x - p.pos.x, z = b.z - p.pos.z; return new THREE.Vector3(x * p.fx + z * p.fz, b.y - p.pos.y, x * p.fz - z * p.fx); }; let n = 0, last = null, end = null, stray = 0, up = 0;
      stand(9); p.owe = -9; p.links = 0; f.pos.x += 60; for (let i = 0; i < 300 && !(last && last.paid && G.t >= p.owe - 0.02); i++) { if (i % 8 === 0 && n < 3) G.tap('attack'); p.stam = p.stamMax; G.run(1, 1 / 60); if (p.act && p.act !== last && n < 3) { last = p.act; n++; }
        if (n === 3 && !end && last.t >= last.def.keys[last.def.keys.length - 2][0]) end = point(); if (end) { const k = 1 - (p.owe - G.t) / p.rested, d = point().distanceTo(end); if (k > 0.2 && k < 0.7) stray = Math.max(stray, d); up = d; } }
      f.pos.x -= 60; G.run(80, 1 / 60); out.stay = [last && last.def.name, +stray.toFixed(2), +up.toFixed(2), +p.rested.toFixed(2)]; }
    { const L = click(2.6), R = click(2.6, (i) => { if (i === 70) G.tap('dodge'); }), q = (l) => l.slice(0, 4).map((x) => x[0]).join(), gap = (l) => +(l[3][1] - l[2][1]).toFixed(2); out.breath = [q(L), gap(L), q(R), gap(R)]; }
    /* one perfect parry opens the answer (his B of 10 Dec, "The riposte at once"): a tap so long after a blow is turned, and a second tap a tenth of a second on, the first blow thrown away */
    const { OPEN } = await import('/src/actors/actor.js');
    const turned = (wait, n) => { stand(1.9); f.hp = 1e6; p.yaw = p.yawTo(f); p.block = true; p.parryT = G.t; const how = strike(f, p, { name: 'test', dmg: 1, post: 1 }, { n, charge: 1 }, p.centre(new THREE.Vector3())); p.block = false; G.hitstop = 0;
      G.run(Math.round(wait * 60), 1 / 60); const seen = G.t < f.reelT ? 'open' : 'shut'; G.tap('attack'); const first = p.act && p.act.def.name; p.act = null; p.mode = 'move'; G.run(6, 1 / 60); G.tap('attack'); const again = p.act && p.act.def.name; p.act = null; p.mode = 'move'; f.hp = f.hpMax; f.post = 0; f.mode = 'move'; return [how, first, again, seen].join(' '); };
    out.parry = { open: OPEN, soon: turned(0.1, 9300), late: turned(OPEN - 0.15, 9301), gone: turned(OPEN + 0.1, 9302) };
    /* every hand's answer is a motion of its own (his verdict of 10 Dec on the sword's; the other four were owed from it): it is no other blow of the game with its times changed, and it lands on the foe it opened. The foe here is a wolf, so the four that would pass over its back are made low: the sword's too (his "Yes, on green" of 11 Dec) */
    const shape = (k) => String(MOVES[k].keys.map((q) => q.slice(1)));
    out.own = ['riposte', 'shiv', 'brain', 'upend', 'behead'].filter((a) => Object.keys(MOVES).some((k) => k !== a && shape(k) === shape(a))).join() || 'all';
    const answer = (id, n) => { St.give(id, 1, true); St.equip(id); G.run(4, 1 / 60); stand(1.9); f.hp = 1e6; const hp = f.hp; p.yaw = p.yawTo(f); p.block = true; p.parryT = G.t; strike(f, p, { name: 'test', dmg: 1, post: 1 }, { n, charge: 1 }, p.centre(new THREE.Vector3())); p.block = false; G.hitstop = 0; G.run(6, 1 / 60);
      G.tap('attack'); const name = p.act && p.act.def.name + (p.act.keys !== p.act.def.keys ? ' low' : ''); for (let i = 0; i < 80; i++) { G.hitstop = 0; G.run(1, 1 / 60); } const hurt = f.hp < hp; p.act = null; p.mode = 'move'; f.hp = f.hpMax; f.post = 0; f.mode = 'move'; St.equip(was); St.take(id, 1); return name + (hurt ? ' lands' : ' misses'); };
    out.answers = [answer('iron_sword', 9314), answer('iron_dagger', 9310), answer('wood_axe', 9311), answer('iron_mace', 9312), answer('iron_greatsword', 9313)].join(', ');
    stand(12); f.update = turn; f.cool = Math.max(f.cool || 0, 0.3); near.forEach((x, i) => { x.sight = saw[i]; }); p.target = null; p.act = null; p.mode = 'move'; out.back = p.hand.name; return out;
  });
  t.check('a weapon’s family is its row: the dagger’s cuts are its own and its step stops closer than a sword’s; an axe and a mace are one weight and one pace, each swung its own way, the axe wound round when held and the mace raised over the head; a greatsword takes both hands and its step stops furthest off; a button held from rest is the held blow for each, at any frame’s length', fam.steel.name === 'light1' && fam.steel.hurt && fam.dagger.row === 'dagger' && !fam.dagger.two && fam.dagger.guard === 0.5
    && fam.dagger.len < 0.5 && fam.dagger.chain === 'slit,gut' && fam.dagger.blow.name === 'stab' && fam.dagger.blow.hurt && fam.dagger.blow.gap < fam.steel.gap - 0.15 && fam.dagger.held === 'pounce'
    && fam.axe.row === 'axe' && fam.mace.row === 'mace' && fam.mace.guard === 0.7 && fam.mace.chain === 'swat,heave' && fam.mace.blow.name === 'clout' && fam.mace.blow.hurt && fam.mace.held === 'smash' && fam.same && !fam.axe.two && fam.axe.guard === 0.7 && fam.axe.chain === 'hack,fell' && fam.axe.blow.name === 'chop' && fam.axe.blow.hurt && fam.axe.held === 'cleave'
    && fam.great.row === 'great' && fam.great.two && fam.great.len === 1.5 && fam.great.chain === 'mowback,crown' && fam.great.blow.name === 'mow' && fam.great.blow.hurt && fam.great.blow.gap > fam.steel.gap + 0.15 && fam.great.held === 'reap' && /* the great axe and the maul (Session 4078) */ fam.round.row === 'greataxe' && fam.round.two && fam.round.chain === 'whirl,sunder' && fam.round.blow.name === 'reave' && fam.round.blow.hurt && fam.round.held === 'gyre' && fam.maul.row === 'maul' && fam.maul.two && fam.maul.chain === 'drub2,stave' && fam.maul.blow.name === 'drub' && fam.maul.blow.hurt && fam.maul.held === 'quell' && fam.back === 'steel', JSON.stringify(fam));

  t.check('every hand’s answer to a turned blow is a motion of its own, no other blow with its times changed, and lands on the foe it opened, made low at a wolf', fam.own === 'all' && fam.answers === 'riposte low lands, shiv low lands, brain lands, upend low lands, behead low lands', JSON.stringify([fam.own, fam.answers]));

  // his note on the axe and the mace (9 Dec, Session 3189): blows that looked as if they landed and did not
  t.check('a held blow steps to where its foe is when it is let go, and a blow seen to pass through a wolf’s head counts', fam.far.name === 'cleave' && fam.far.hurt && fam.far.stepped > 0.8
    && fam.head[0] > 0.9 && fam.head[1] === true && fam.head[2] === false, JSON.stringify([fam.far, fam.head]));

  // his B on what one perfect parry opens (10 Dec): the riposte at once. Until then it waited for the footing to break, a second parry
  t.check('one perfect parry opens the answer: once, and for less than a second, and the foe is seen to be open for as long', fam.parry.open >= 0.15 && fam.parry.soon === 'parry riposte light1 open' && fam.parry.late === 'parry riposte light1 open' && fam.parry.gone === 'parry light1 light1 shut', JSON.stringify(fam.parry));

  // his note of 29 Dec 2026: "a slight cooldown/buffer at the end of a combo chain ... It's pretty easy to spam attacks right now" (Session 4077)
  t.check('three blows and then a breath of about a second before the next, which a roll does not buy off', fam.breath[0] === 'light1,light2,light3,light1' && fam.breath[1] > 1.2 && fam.breath[1] < 1.5 && fam.breath[2] === fam.breath[0] && Math.abs(fam.breath[3] - fam.breath[1]) < 0.1, JSON.stringify(fam.breath));

  t.check('a two-hander’s held blow stands still until it is let go, and then takes its step, at sixty frames a second and at thirty', fam.feet === Array(4).fill('true,true,true').join(' '), fam.feet);
  // his notes of 29 Dec 2026: "it used to charge forward ... I preferred it better when it did", and of the pause, "just standing still ready to swing, but they are unable" (Session 4120)
  /* and of 31 Dec: "does not last long enough / cover enough ground, and it also only works for the sword" (Session 4143) */
  t.check('a sword, an axe, a mace and a dagger held carry you seven metres forward and no further, for twenty-one of stamina, a step more as it is let go, and stop at the weapon’s distance from an enemy, at sixty frames a second and at thirty', fam.charge.length === 6 && fam.charge.every(([gone, all, gap, paid]) => paid > 19.5 && paid < 22 && gone > 6.6 && gone < 8.1 /* (the dagger’s quick blow, which it grows out of, is 0.8 of it) */ && all > gone + 1.1 && all < 10.9 && gap > 0.4 && gap < 1.6), JSON.stringify(fam.charge));
  t.check('the last stroke of a chain is held for as long as no blow may begin, and the sword comes up as one may', fam.stay[0] === 'light3' && fam.stay[1] < 0.3 && fam.stay[2] > 0.5 && fam.stay[3] === 1, JSON.stringify(fam.stay));

  // his note on the dagger and his B on the two-hander (9 Dec, Session 3188): steel's families differ in harm as well as in handling
  t.check('by the second a dagger does less than a sword of the same iron, and a two-hander about a fifth more', fam.rate.sword > 0 && fam.rate.dagger > fam.rate.sword * 0.72 && fam.rate.dagger < fam.rate.sword * 0.95
    && fam.rate.great > fam.rate.sword * 1.08 && fam.rate.great < fam.rate.sword * 1.4, JSON.stringify(fam.rate));

  // his A on kinds of harm (10 Dec): four kinds, and only the Uncleared care
  const rb = fam.right.boar; t.check('a boar takes a quarter to a half more from a blade, and its bar says so; from a mace, an arrow and a staff what it always did; and no row of the table takes from a blow but the Uncleared’s', rb.length === 4 && rb[0][1] && rb.slice(1).every((v) => !v[1] && v[0] === rb[1][0]) && rb[0][0] / rb[1][0] > 1.2 && rb[0][0] / rb[1][0] < 1.5 && !fam.right.less.length, JSON.stringify(fam.right));
  const kd = fam.kinds.dead, kw = fam.kinds.wolf;
  t.check('the Uncleared take half from an edge or a point and half again as much from weight and the word, a spell said with a sword in hand among them; a wolf takes all alike', fam.kinds.names === 'edge,weight,point,point,word' && kd.length === 8 && kd.slice(0, 5).every((v) => v === kd[0]) && kd[5] === kd[6] && kd[7] === kd[6]
    && kd[5] / kd[0] > 2.7 && kd[5] / kd[0] < 3.3 && kw[0] > 0 && kw.every((v) => v === kw[0]) && kd[0] / kw[0] > 0.38 && kd[0] / kw[0] < 0.52, JSON.stringify(fam.kinds));

  // the sheath button (his #399, Session 3183): drawn by hand the weapon stays out until it is put away by hand; a blow
  // draws it as before, and then it goes back of itself when the fight is over
  const sheath = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), p = G.player, out = {}, calm = () => { p.act = null; p.mode = 'move'; p.target = null; p.combatT = -99; G.run(5, 1 / 60); };
    p.keepOut = false; calm(); out.rest = p.armed;
    G.tap('sheath'); out.drawn = [p.armed, p.keepOut].join(); calm(); out.stays = p.armed;
    G.tap('sheath'); out.away = [p.armed, p.keepOut].join();
    G.tap('attack'); out.blow = p.armed; calm(); out.after = p.armed;
    /* what the other hand holds is not put away with it: a torch stays in the hand, and alight */
    const was = G.S.c.equip.shield, v = new THREE.Vector3(); St.give('torch', 1, true); St.equip('torch'); G.run(4, 1 / 60); const a = p.anim;
    G.tap('sheath'); G.run(40, 1 / 60); G.tap('sheath'); G.run(60, 1 / 60);
    out.off = [p.armed, p.off, a.flame(v), !!a.torch && a.torch.parent === a.b.handL, !!a.item && a.item.parent === a.b.hips].join();
    St.take('torch', 1); if (was) St.equip(was); G.run(4, 1 / 60); return out;
  });
  t.check('the sheath button draws the weapon and keeps it out, and puts it away again; a blow draws it as before; a torch in the other hand stays out and alight', sheath.rest === false && sheath.drawn === 'true,true' && sheath.stays === true
    && sheath.away === 'false,false' && sheath.blow === true && sheath.after === false && sheath.off === 'false,torch,true,true,true', JSON.stringify(sheath));

  // his note on the draw (9 Dec, Session 3191): the weapon is seen to come out and to go back, at the hip and across the
  // back, with no jump from the one place to the other. far() is the farthest its grip moves in one frame, in the body's
  // own space; it was the whole way from hip to hand, half a metre and more. And a blow does not wait for any of it
  const drawn = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), p = G.player, out = { far: {}, blow: {} }, o = new THREE.Vector3(), l = new THREE.Vector3(), was = G.S.c.equip.weapon;
    /* the wolves by the road see nothing while it is measured, as for the families above */
    const near = G.foes.filter((x) => x.id.startsWith('road:')), saw = near.map((x) => x.sight); for (const x of near) x.sight = 0;
    const calm = (on) => { G.hold('attack', false); p.act = null; p.mode = 'move'; p.target = null; p.combatT = -99; p.armed = on; p.keepOut = on; p.stam = p.stamMax; G.run(80, 1 / 60); };
    let a = p.anim;
    const at = () => { a.item.updateWorldMatrix(true, false); o.setFromMatrixPosition(a.item.matrixWorld); a.root.worldToLocal(o); };
    const far = (frames, start) => { let m = 0; at(); l.copy(o); start(); for (let i = 0; i < frames; i++) { G.run(1, 1 / 60); at(); m = Math.max(m, o.distanceTo(l)); l.copy(o); } return +m.toFixed(3); };
    const hand = () => a.item.parent === (a.item.userData.bow ? a.b.handL : a.b.handR);
    for (const [name, id] of [['sword', was], ['dagger', 'iron_dagger'], ['great', 'iron_greatsword'], ['staff', 'old_staff'], ['bow', 'hunting_bow']]) {
      if (G.S.c.equip.weapon !== id) { St.give(id, 1, true); St.equip(id); }
      calm(false); a = p.anim; const away = !hand(), span = (at(), o.clone());
      /* a two-hander lies with its flat to the back (his note of 10 Dec): how nearly the blade's flat faces out behind the chest, 1 when it does */
      if (name === 'great') out.flat = +Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(a.item.quaternion).z).toFixed(3);
      const d = far(80, () => p.sheath(true)), inHand = hand() && a.draw === 1; span.sub(o);
      const s = far(100, () => p.sheath(false)), back = !hand() && a.draw === 0;
      /* out for a fight and left alone, it goes back of itself by the same road */
      calm(true); p.keepOut = false; const auto = far(100, () => {}), home = !hand() && !p.armed;
      out.far[name] = [d, s, auto, +span.length().toFixed(2), away && inHand && back && home];
      /* from the hip or the back, a blow: the weapon is in the fist before the blow can land */
      if (name === 'staff' || name === 'bow') continue;
      calm(false); G.tap('attack'); let n = 0; while (p.act && p.act.t < p.act.def.hit[0] && n++ < 60) G.run(1, 1 / 60);
      out.blow[name] = [p.act ? p.act.def.name : null, a.grip, a.turn, hand()];
    }
    calm(false); if (G.S.c.equip.weapon !== was) St.equip(was); for (const id of ['iron_dagger', 'iron_greatsword', 'old_staff', 'hunting_bow']) St.take(id, 1);
    near.forEach((x, i) => { x.sight = saw[i]; }); p.hp = p.hpMax; G.run(10, 1 / 60); return out;
  });
  t.check('a weapon is seen to come out and go back, at the hip and across the back, never jumping from the one to the other, and a blow does not wait for it; a two-hander lies with its flat to the back',
    drawn.flat > 0.98 && Object.values(drawn.far).length === 5 && Object.values(drawn.far).every((v) => v[0] < 0.2 && v[1] < 0.2 && v[2] < 0.2 && v[3] > 0.3 && v[4])
    && Object.values(drawn.blow).length === 3 && Object.values(drawn.blow).every((v) => v[0] && v[1] === 1 && v[2] === 1 && v[3]), JSON.stringify(drawn));

  // a foe's turns are its own (Session 3173): when it looks up, which way it circles, where it wanders, the breath its hands
  // follow. Spawned twice on one day it begins the same way twice, which is what lets tools/curve.mjs print the same table twice
  const turns = await page.evaluate(async () => {
    const { spawnFoes } = await import('/src/actors/foes.js');
    const first = () => { spawnFoes(); return G.foes.map((f) => [f.id, f.aiT, f.strafe, f.goalT, f.anim.phase, f.anim.t].join()).join(';'); };
    const a = first(), b = first(); return { n: G.foes.length, same: a === b, apart: new Set(G.foes.map((f) => f.goalT)).size };
  });
  t.check('a foe’s turns come off a stream of its own: spawned twice on one day, it begins alike', turns.n > 10 && turns.same && turns.apart === turns.n, JSON.stringify(turns));

  // enemies by place (the plan's 1.10, Session 3201): a foe is of the tier where it stands, and nothing of it is of your level
  const place = await page.evaluate(async () => {
    const { spawnFoes } = await import('/src/actors/foes.js'), { tierAt } = await import('/src/world/layout.js'), St = await import('/src/game/state.js'), c = G.S.c;
    const all = () => { spawnFoes(); return G.foes.map((f) => [f.id, f.tier, f.hpMax, f.power, f.armor || 0, f.postMax, f.sight, f.moves.map((m) => m.name + m.dmg).join()].join()).join(';'); };
    const was = JSON.stringify([c.level, c.skills]), mine = all(); c.level = 20; for (const k in c.skills) c.skills[k] = [80, 0]; St.recalc(); const grown = all();
    const back = JSON.parse(was); c.level = back[0]; for (const k in c.skills) c.skills[k] = back[1][k]; St.recalc(); spawnFoes();
    const tiers = {}; for (const f of G.foes) { const k = f.id.split(':')[0]; tiers[k] = tiers[k] === undefined || tiers[k] === f.tier ? f.tier : 'mixed'; }
    return { same: mine === grown, n: G.foes.length, tiers, below: tierAt('gate', 0, -100, 1), road: tierAt('vale', 130, -250), town: tierAt('vale', -40, 150) };
  });
  t.check('a foe is of the place it stands in and not of your level: the road’s wolves are tier 1, the Greywood’s, the watchtower’s and the North Door’s tier 2, a floor below the door 3; every foe is the same for a new character and for one of level 20 with every skill at 80',
    place.same && place.n > 20 && place.tiers.road === 1 && place.tiers.deer === 1 && place.tiers.den === 2 && place.tiers.alpha === 2 && place.tiers.ruin === 2 && place.tiers.hall === 2 && place.tiers.warden === 2 && place.below === 3 && place.road === 1 && place.town === 1, JSON.stringify(place));

  // foes that read (1.8; his A on #430, his B on #1278): one blow in four is heavy by a roll on the foe and the blow's
  // count, never two running. A heavy one is held a second and told red on the weapon's edge; an ordinary one gold. A
  // kind with no heavy blow of its own (a wolf) holds its ordinary one deeper
  const heavy = await page.evaluate(async () => {
    const { MOVES } = await import('/src/game/moves.js'), p = G.player, f = G.foes.find((x) => x.id === 'ruin:0'), w = G.foes.find((x) => x.id === 'road:0'), out = {};
    const band = G.foes.filter((x) => x.id.startsWith('ruin:') && x !== f), saw = band.map((x) => x.sight); for (const x of band) { x.sight = 0; x.goal = null; x.goalT = 99; }
    /* the roll alone, 400 blows of it at arm's length: the share, any two running, and which blows they are */
    const roll = (e) => { const n0 = e.swingN, names = new Set(); let h = 0, twice = 0, last = false;
      for (let n = 1; n <= 400; n++) { e.swingN = n; e.lastHeavy = last; e.last = null; const m = e.pickMove(1.6, p), hv = !!m.heavy; if (hv) { h++; if (last) twice++; } names.add(m.name + (hv ? '!' : '') + (m.of ? '+' : '')); last = hv; }
      e.swingN = n0; e.lastHeavy = false; e.last = null; return { share: h / 400, twice, names: [...names].sort().join() }; };
    out.outlaw = roll(f); out.wolf = roll(w);
    /* then one of each, begun and let land: how long from its start to the hit, and the colour it is told in */
    const cloud = G.fx.glow, seen = []; cloud.emit = function (x, y, z, vx, vy, vz, life, size, r, g) { if (life === 0.1) seen.push(r > g * 3 ? 'red' : 'gold'); return Object.getPrototypeOf(cloud).emit.apply(cloud, arguments); };
    const blow = (m) => { f.reset(); G.go(f.pos.x, f.pos.z + 1.6, 0); p.hp = p.hpMax; G.run(4, 1 / 60); f.aggro(); f.cool = 0; f.pickMove = () => m; seen.length = 0; let t = 0, n = 0;
      while (n++ < 300) { G.run(1, 1 / 60); const a = f.act; if (a) { t += 1 / 60; if (a.t >= a.def.hit[0]) break; } }
      delete f.pickMove; G.run(20, 1 / 60); p.hp = p.hpMax; p.stam = p.stamMax; if (p.mode !== 'move') { p.mode = 'move'; p.mt = 0; } return { secs: +t.toFixed(2), told: [...new Set(seen)].join(), motes: seen.length }; };
    out.plain = blow(MOVES.f_slash); out.held = blow(MOVES.f_chop);
    delete cloud.emit; f.reset(); band.forEach((x, i) => { x.sight = saw[i]; x.goalT = 1; }); return out;
  });
  t.check('one of a foe’s blows in four is heavy and never two running; a heavy one is held about a second and told red on the edge, an ordinary one gold; a wolf holds its bite',
    heavy.outlaw.share > 0.14 && heavy.outlaw.share < 0.26 && heavy.outlaw.twice === 0 && heavy.outlaw.names === 'f_back,f_chop!,f_slash' && heavy.wolf.share > 0.14 && heavy.wolf.share < 0.26 && heavy.wolf.twice === 0 && heavy.wolf.names === 'bite,bite!+'
    && heavy.plain.secs < 0.7 && heavy.plain.told === 'gold' && heavy.held.secs > 0.95 && heavy.held.secs < 1.25 && heavy.held.told === 'red' && heavy.plain.motes > 10 && heavy.held.motes > 10, JSON.stringify(heavy));

  // the boar's own fight (1.11; his A of 14 Dec 2026): close in its tusks hook, and from a way off it puts its head down and
  // runs. The run's line is set before it goes and is not changed: it hurts one who stands in it, passes one who rolls
  // aside, and ends beyond where its mark stood. Between the two it only closes
  const boar = await page.evaluate(async () => {
    const { Sound } = await import('/src/core/audio.js'), p = G.player, f = G.foes.find((x) => x.id === 'boar:0'), mate = G.foes.find((x) => x.id === 'boar:1'), out = {};
    const saw = mate.sight; mate.sight = 0; mate.goal = null; mate.goalT = 99;
    const pick = (d) => { f.swingN = 1; f.lastHeavy = true; f.last = null; const m = f.pickMove(d, p); return m ? m.name : 'none'; };
    out.picks = [pick(2), pick(3.6), pick(7)].join(); f.lastHeavy = false;
    out.voice = [f.k.voice, f.k.cry, f.k.dies, ...f.moves.map((m) => m.sfx)].map((n) => n + (Sound.has(n) ? '' : '?')).join();
    /* each blow thrown as the boar throws it, on open ground: the run from six metres, the hook from two */
    const X = f.home.x + 7.5, Z = f.home.z, C = f.moves.find((m) => m.name === 'charge'), H = f.moves.find((m) => m.name === 'hook');
    const blow = (mv, from, aside) => {
      f.reset(); f.ai = 'fight'; f.cool = 9; p.hp = p.hpMax; p.stam = p.stamMax; G.go(X + from, Z, 0); G.run(2, 1 / 60);
      f.pos.set(X, G.Land.heightAt(X, Z), Z); f.yaw = f.yawTo(p); p.yaw = p.yawTo(f); G.cam.yaw = p.yaw;
      const hp = p.hp, px = p.pos.x, a = f.begin(mv, p, f.dist(p)); let n = 0, yaw = null, bend = 0, top = 0, rolled = false;
      while (f.act === a && n++ < 400) {
        if (aside && !rolled && a.t >= mv.lunge[0]) { rolled = true; G.hold('left', true); G.tap('dodge'); }
        G.run(1, 1 / 60);
        if (a.t >= mv.lunge[0] && a.t < mv.lunge[1]) { if (yaw === null) yaw = f.yaw; bend = Math.max(bend, Math.abs(f.yaw - yaw)); top = Math.max(top, Math.hypot(f.vel.x, f.vel.z)); }
      }
      G.hold('left', false); G.run(20, 1 / 60);
      return { harm: +(hp - p.hp).toFixed(1), past: +(f.pos.x - px).toFixed(1), bend: +bend.toFixed(3), top: +top.toFixed(1) };
    };
    out.stood = blow(C, 6, false); out.aside = blow(C, 6, true); out.hook = blow(H, 2, false);
    f.reset(); mate.sight = saw; mate.goalT = 1; p.hp = p.hpMax; p.stam = p.stamMax; if (p.mode !== 'move') { p.mode = 'move'; p.mt = 0; } return out;
  });
  t.check('a boar hooks close in and from a way off runs a straight line: the run hurts one who stands in it, passes one who rolls aside, and ends past where its mark stood; it has a grunt and a squeal of its own',
    boar.picks === 'hook,none,charge' && boar.voice === 'boar_grunt,boar_grunt,boar_squeal,boar_grunt,boar_squeal' && boar.stood.harm > 4 && boar.stood.past > 1.5 && boar.stood.bend < 0.02 && boar.stood.top > 8
    && boar.aside.harm === 0 && boar.aside.past > 1.5 && boar.aside.bend < 0.02 && boar.hook.harm > 2 && boar.hook.harm < boar.stood.harm && boar.hook.past < 0, JSON.stringify(boar));

  // what a boar leaves (his A of 14 Dec 2026): its meat every time and a tusk one time in two, by the seeded roll of its
  // place and the day. One boar is killed on forty days running, by the game's own death
  const left = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), f = G.foes.find((x) => x.id === 'boar:1'), c = G.S.c, day = G.S.w.day, kills = c.kills, n = 40;
    /* (what it leaves lies by it until it is gone to, Session 3294: nothing is in the pack at its death, and `gather` goes to it) */
    const was = [St.count('boar_meat'), St.count('boar_tusk')], days = []; let lay = '';
    for (let d = 0; d < n; d++) { G.S.w.day = 200 + d; const t = St.count('boar_tusk'); f.dead = false; f.hp = 1; f.onDie(G.player, 0, 0); if (!d) lay = [St.count('boar_meat') - was[0], G.S.w.drops.filter((q) => q.k.startsWith('foe:boar:1:200:')).map((q) => q.id).sort().join()].join(' '); G.Drops.gather(); days.push(St.count('boar_tusk') - t); }
    const out = { meat: St.count('boar_meat') - was[0], tusk: St.count('boar_tusk') - was[1], most: Math.max(...days), n, heal: St.ITEMS.boar_meat.heal, worth: [St.ITEMS.boar_meat.value, St.ITEMS.boar_tusk.value].join(), kinds: [St.ITEMS.boar_meat.type, St.ITEMS.boar_tusk.type].join() };
    G.S.w.day = 200; f.dead = false; f.hp = 1; const t2 = St.count('boar_tusk'); f.onDie(G.player, 0, 0); G.Drops.gather(); out.same = St.count('boar_tusk') - t2 === days[0]; out.lay = lay; out.left = G.S.w.drops.length;
    St.take('boar_meat', St.count('boar_meat') - was[0]); St.take('boar_tusk', St.count('boar_tusk') - was[1]);
    G.S.w.day = day; c.kills = kills; f.dead = false; f.reset(); G.run(10, 1 / 60); out.up = !f.dead && f.hp === f.hpMax; return out;
  });
  t.check('a boar leaves its meat every time and a tusk about one time in two, the same on the same day, lying by it until it is gone to; the meat is food and the tusk a sundry',
    left.lay.startsWith('0 boar_meat') && left.meat === left.n && left.tusk > left.n * 0.3 && left.tusk < left.n * 0.7 && left.most === 1 && left.same && left.heal === 26 && left.worth === '6,15' && left.kinds === 'food,misc' && left.up, JSON.stringify(left));

  // an arrow coming the other way (1.6): the outlaws' archer looses one into the open, then one into a guard
  const shot = await page.evaluate(async () => {
    const { Shots } = await import('/src/game/shots.js'), { MOVES } = await import('/src/game/moves.js'), p = G.player, ar = G.foes.find((f) => f.type === 'archer');
    /* the outlaws stand where they are and see nothing while this runs. Left to its own turn the archer sidesteps, and
       beside the tower's wall an arrow forced out of it meets the wall, which tests nothing (it would not shoot from
       there in play). The arrow leaves from the height of a drawn bow, whatever its arms are doing */
    const band = G.foes.filter((f) => f.id.startsWith('ruin:')), saw = band.map((f) => f.sight); for (const f of band) { f.sight = 0; f.goal = null; f.goalT = 99; }
    G.go(ar.pos.x - 12, ar.pos.z, 0); p.yaw = p.yawTo(ar); G.cam.yaw = p.yaw; p.hp = p.hpMax; G.run(2, 1 / 60);
    const V = THREE.Vector3, fly = () => { let n = 0; const from = new V(ar.pos.x, ar.pos.y + 1.45, ar.pos.z), to = p.centre(new V()); Shots.clear(); Shots.loose(ar, from, Shots.aim(from, to, MOVES.f_shoot.speed, new V()), MOVES.f_shoot, 1); while (Shots.flying.length && n++ < 90) G.run(1, 1 / 60); };
    const out = { bow: !!ar.anim.item.userData.bow, hp: p.hp }; fly(); out.hurt = out.hp - p.hp; G.run(30, 1 / 60);
    G.hold('block'); G.run(8, 1 / 60); const hp = p.hp, st = p.stam; fly(); out.guarded = +(hp - p.hp).toFixed(1); out.paid = st - p.stam > 0; out.spent = Shots.stuck.length;
    G.hold('block', false); Shots.clear(); p.hp = p.hpMax; p.stam = p.stamMax; band.forEach((f, i) => { f.sight = saw[i]; f.goalT = 1; }); out.still = ar.ai === 'idle'; return out;
  });
  t.check('an arrow coming at you hurts, and a guard held stops it', shot.bow && shot.still && shot.hurt > 4 && shot.guarded < shot.hurt / 2 && shot.paid && shot.spent === 1, JSON.stringify(shot));

  const wolf = await page.evaluate(() => { const f = G.foes.find((x) => x.id === 'road:0'); G.go(f.pos.x + 3, f.pos.z + 3, 0); G.run(10, 1 / 60); return G.bot('road:0', 60); });
  t.check('a wolf can be fought and killed', wolf.foeDead && !wolf.pDead, JSON.stringify(wolf));

  /* a fall hurts, and a roll saves it (Session 3248; actors/player.js, FALL_FREE and ROLL_SAVE). Dropped onto open
     ground: five metres costs nothing and ten costs health; the dodge pressed a fifth of a second before the feet
     touch lands you in a roll and costs none; pressed half a second before it is spent, and a second press after it
     is spent too; with no stamina there is no roll and no saving; from forty metres the roll saves a part and not
     the whole. Health is held high for the drops, so nobody dies of the check */
  const fall = await page.evaluate(() => {
    G.noDraw = true; const p = G.player, dt = 1 / 60, out = {}; G.go(-40, 60, 0); G.run(30, dt); const x0 = p.pos.x, z0 = p.pos.z, g0 = p.pos.y;
    const drop = (h, presses, stam) => {
      p.hp = 100000; p.mode = 'move'; p.act = null; p.pos.set(x0, g0 + h, z0); p.vel.set(0, 0, 0); p.grounded = false; p.airT = 0; p.rollAsk = -1;
      const T = Math.sqrt(2 * h / 24); let t = 0, landed = -1, rolled = false;
      for (let i = 0; i < 400 && (landed < 0 || t < landed + 0.2); i++) {
        if (stam !== undefined) { p.stam = stam; p.stamT = G.t; } else if (landed < 0) p.stam = p.stamMax;
        for (const back of presses) { const at = T - back; if (at >= t - 1e-9 && at < t + dt - 1e-9) G.tap('dodge'); }
        G.run(1, dt); t += dt; if (landed < 0 && p.grounded) landed = t; if (p.mode === 'roll') rolled = true;
      }
      G.run(60, dt); return Math.round(100000 - p.hp) + (rolled ? ' rolled' : '');
    };
    out.low = drop(5, []); out.flat = drop(10, []); out.timed = drop(10, [0.2]); out.soon = drop(10, [0.5]); out.twice = drop(10, [0.6, 0.15]); out.tired = drop(10, [0.2], 0); out.high = drop(40, []); out.highRolled = drop(40, [0.2]);
    p.hp = p.hpMax; p.stam = p.stamMax; out.dead = p.dead; out.errs = G.errs.length; return out;
  });
  t.check('a fall of ten metres hurts and one of five does not; a roll asked for as you come down takes it whole, asked too soon it is spent, and asked again it is still spent; with no stamina there is no roll; from forty metres the roll saves a part',
    fall.low === '0' && parseInt(fall.flat) >= 25 && parseInt(fall.flat) <= 35 && fall.timed === '0 rolled' && fall.soon === fall.flat && fall.twice === fall.flat && fall.tired === fall.flat &&
    parseInt(fall.high) > 150 && / rolled$/.test(fall.highRolled) && parseInt(fall.highRolled) > 100 && parseInt(fall.highRolled) < parseInt(fall.high) - 40 && !fall.dead && fall.errs === 0, JSON.stringify(fall));

  /* mantling (Session 3249; actors/player.js, MANTLE). The vale has no ledge of the right height yet, so the check
     lays its own: a level platform four metres up, and on it a ledge of each height in turn, jumped at with forward
     held. One and a half metres is jumped onto as before; 2.2 m is taken by its edge, in half a second, for 8 of
     stamina; 2.8 m is out of reach; a wall between, or no stamina, and there is no going up. All of it is taken
     away again after. Then the one real ledge the vale has: the stump of the old watchtower's south wall, two metres
     over the grass, whose top is ground (world/build.js, `ruin`): walked at it is a wall, jumped at it is taken */
  const ledge = await page.evaluate(async () => {
    const { Zones } = await import('/src/world/collide.js'), Z = Zones.vale, p = G.player, dt = 1 / 60, out = {}; let n = 0; G.on('mantled', () => n++);
    G.noDraw = true; G.go(-40, 60, 0); G.run(20, dt); const x0 = p.pos.x, z0 = p.pos.z, g0 = p.pos.y + 4, base = Z.floor(x0, z0, 8, 8, 0, g0);
    const jumpAt = (H, o = {}) => {
      const f = Z.floor(x0, z0 - 4.2, 3, 3, 0, g0 + H), wall = o.wall ? Z.box(x0, z0 - 1.25, 3, 0.1, 0, g0, g0 + 6) : null;
      G.go(x0, z0, 0); p.pos.y = g0; p.grounded = true; p.mode = 'move'; p.vel.set(0, 0, 0); p.stam = o.stam ?? p.stamMax; p.stamT = o.stam !== undefined ? G.t + 99 : -9; G.run(20, dt); n = 0;
      const stam = p.stam; let frames = 0; G.hold('forward', true); G.run(4, dt); G.tap('jump'); G.run(3, dt);
      for (let i = 0; i < 120 && !p.grounded; i++) { G.run(1, dt); if (p.mode === 'mantle') frames++; }
      G.hold('forward', false); G.run(6, dt);
      const r = (Math.abs(p.pos.y - g0 - H) < 0.06 ? 'up' : 'down') + ' ' + n + ' ' + frames + ' ' + Math.round(stam - p.stam);
      Z.floors.splice(Z.floors.indexOf(f), 1); if (wall) Z.remove(wall); return r;
    };
    out.low = jumpAt(1.5); out.mid = jumpAt(2.2); out.high = jumpAt(2.8); out.wall = jumpAt(2.2, { wall: true }); out.tired = jumpAt(2.2, { stam: 3 });
    /* and what is over a head stops one going up (Session 3357): under a floor 2.6 m over the feet a jump rises 0.65 m and a
       great leap's speed no further, both come down where they began, and the same leap with nothing over it goes 30 m up */
    { let hit = 0; const lost = []; G.on('bumped', () => hit++);
      const rise = (vy, lid) => { const f = lid ? Z.floor(x0, z0, 3, 3, 0, g0 + 2.6) : null; G.go(x0, z0, 0); p.pos.y = g0; p.grounded = true; p.mode = 'move'; p.vel.set(0, 0, 0); p.stam = p.stamMax; p.hp = p.hpMax; G.run(20, dt); hit = 0;
        if (vy) { p.grounded = false; p.vel.y = vy; p.leaping = true; /* a leap's own fall does no harm */ } else G.tap('jump'); let top = 0; for (let i = 0; i < 400 && (i < 5 || !p.grounded); i++) { G.run(1, dt); top = Math.max(top, p.pos.y - g0); }
        if (f) Z.floors.splice(Z.floors.indexOf(f), 1); lost.push(Math.round(p.hpMax - p.hp), p.dead ? 'dead' : 'well'); if (p.dead) { p.revive(x0, z0, 0); G.control = true; } p.hp = p.hpMax; return top.toFixed(2) + ' ' + hit + ' ' + (Math.abs(p.pos.y - g0) < 0.06 ? 'down' : 'up'); };
      out.lid = rise(0, true); out.lidLeap = rise(38, true); out.open = rise(38, false); rise(21, true);
      /* and a knock at a leap's speed hurts as a fall at that speed does, and kills where a fall at that speed would (Session 3374; his answer of 23 Dec 2026, Session 3432: it left one of health) */
      out.knocks = lost.join(' '); }
    Z.floors.splice(Z.floors.indexOf(base), 1); G.go(x0, z0, 0); p.stam = p.stamMax; p.stamT = -9; G.run(30, dt); out.back = p.grounded && Math.abs(p.pos.y - (g0 - 4)) < 0.3;
    const { SITES } = await import('/src/world/layout.js'), s = SITES.ruin, c = Math.cos(0.3), sn = Math.sin(0.3), W = (lx, lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
    const stump = (jump) => {
      const q = W(-3.07, 6); G.go(q[0], q[1], 0.3); p.hp = p.hpMax; p.stam = p.stamMax; p.mode = 'move'; p.vel.set(0, 0, 0); G.run(20, dt); const y0 = p.pos.y, top = Z.groundAt(...W(-3.07, 4.6), y0 + 3); n = 0;
      G.hold('forward', true); G.run(4, dt); if (jump) G.tap('jump'); for (let i = 0; i < 80; i++) { G.run(1, dt); if (p.mode === 'mantle') G.hold('forward', false); } G.hold('forward', false); G.run(10, dt);
      return (top - y0 > 1.9 && top - y0 < 2.3 ? 'two metres' : (top - y0).toFixed(2)) + ' ' + n + ' ' + (Math.abs(p.pos.y - top) < 0.06 ? 'up' : 'down');
    };
    out.walked = stump(false); out.stump = stump(true); out.hpMax = p.hpMax; out.errs = G.errs.length; return out;
  });
  t.check('a ledge is taken by its edge: one and a half metres is jumped onto as before, 2.2 m is mantled in half a second for 8 of stamina, 2.8 m is out of reach, and a wall between or no stamina stops it; a floor over the head stops a jump and a great leap under it, and the leap’s knock hurts, and at its full speed kills; the stump of the old watchtower’s wall is a wall walked at and is taken when jumped at',
    ledge.low === 'up 0 0 0' && ledge.mid === 'up 1 30 8' && ledge.high === 'down 0 0 0' && ledge.wall === 'down 0 0 0' && /^down 0 0 /.test(ledge.tired) && ledge.back && ledge.walked === 'two metres 0 down' && ledge.stump === 'two metres 1 up' && ledge.lid === '0.65 1 down' && ledge.lidLeap === '0.65 1 down' && new RegExp(`^0 well ${ledge.hpMax} dead 0 well (1[7-9]|2[0-2]) well$`).test(ledge.knocks) /* a plain jump, a leap at 38 m/s, the same with nothing over it, and one at 21 m/s, which meets the floor at about 20 */ && parseFloat(ledge.open) > 29 && / 0 down$/.test(ledge.open) && ledge.errs === 0, JSON.stringify(ledge));

  /* a cliff is a wall (Session 3312; actors/actor.js, SLIDE). Under the north wall, away from every route: forward held and
     jump hammered for ten seconds gains no more than a jump or two (it was 38 m in twenty); one set down on the face
     slides off it, with no footing to jump from; and the track cut across the same wall is still walked */
  const cliff = await page.evaluate(async () => {
    const Land = await import('/src/world/land.js'), p = G.player, dt = 1 / 60, out = {}; G.noDraw = true;
    G.go(-10, -418, 0); p.hp = p.hpMax; p.stam = p.stamMax; p.mode = 'move'; G.run(10, dt); const y0 = p.pos.y; let top = y0; G.hold('forward', true);
    for (let i = 0; i < 600; i++) { if (i % 30 === 0) G.tap('jump'); G.run(1, dt); top = Math.max(top, p.pos.y); } G.hold('forward', false); out.gain = +(top - y0).toFixed(1);
    G.go(-10, -428, 0); G.run(2, dt); const f0 = p.pos.y; out.steep = p.steep; let n = 0; G.on('jumped', () => n++); G.tap('jump'); G.run(40, dt); out.jumps = n; out.slid = +(f0 - p.pos.y).toFixed(1);
    const tl = Land.trackLine(); G.go(tl[0].x, tl[0].z, 0); p.hp = p.hpMax; p.stam = p.stamMax; G.run(10, dt); let i = 1, st = 0; G.hold('forward', true);
    for (let f = 0; f < 3600 && i < tl.length; f++) { const q = tl[i], dx = q.x - p.pos.x, dz = q.z - p.pos.z; if (Math.hypot(dx, dz) < 1.6) { i++; st = 0; continue; } p.yaw = G.cam.yaw = Math.atan2(-dx, -dz); if (++st > 90 && st % 40 === 0) G.tap('jump'); G.run(1, dt); }
    G.hold('forward', false); out.track = i === tl.length; out.hp = p.hp === p.hpMax; out.errs = G.errs.length; return out;
  });
  t.check('a cliff is a wall: jump hammered at the north wall for ten seconds gains under five metres, one set on the face slides off it and is given no jump, and the track at the falls is still walked to its top unhurt',
    cliff.gain < 5 && cliff.steep === true && cliff.jumps === 0 && cliff.slid > 3 && cliff.track && cliff.hp && cliff.errs === 0, JSON.stringify(cliff));

  /* swimming (Session 3250; actors/player.js, SWIM). In An Dearg's deep channel, north of the bridge: afloat you swim
     at 2.6 m/s, and at 3.8 with the sprint held for 6 of stamina a second; there is no roll afloat; a fall of ten
     metres into the deep water costs nothing, and the same fall into the shallows beside it, or onto the bridge's
     deck over the water, costs what it costs on ground */
  const swim = await page.evaluate(async () => {
    const { Zones } = await import('/src/world/collide.js'), Land = await import('/src/world/land.js'), Z = Zones.vale, p = G.player, dt = 1 / 60, out = {}, R = Land.RIVER;
    G.noDraw = true; let i0 = 0; for (let i = 0; i < R.length; i++) if (Math.hypot(R[i].x - 53, R[i].z + 85) < Math.hypot(R[i0].x - 53, R[i0].z + 85)) i0 = i;
    const a = R[i0], b = R[i0 + 6], along = Math.atan2(-(b.x - a.x), -(b.z - a.z)), nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz);
    const fresh = () => { p.hp = p.hpMax; p.stam = p.stamMax; p.stamT = -9; p.mode = 'move'; p.act = null; p.vel.set(0, 0, 0); };
    const pace = (fast) => { G.go(a.x, a.z, along); fresh(); G.cam.yaw = along; G.run(20, dt); G.hold('forward', true); if (fast) G.hold('sprint', true); G.run(30, dt); const x = p.pos.x, z = p.pos.z, st = p.stam; let lie = 0; for (let k = 0; k < 60; k++) { G.run(1, dt); if (p.st.mode === 'swim') lie++; } const r = Math.hypot(p.pos.x - x, p.pos.z - z).toFixed(1) + ' ' + Math.round(st - p.stam) + ' ' + lie + ' ' + p.afloat; G.hold('forward', false); G.hold('sprint', false); return r; };
    out.swim = pace(false); out.fast = pace(true);
    G.go(a.x, a.z, along); fresh(); G.run(20, dt); G.hold('forward', true); G.run(20, dt); G.tap('dodge'); let rolled = false; for (let k = 0; k < 30; k++) { G.run(1, dt); if (p.mode === 'roll') rolled = true; } G.hold('forward', false); out.roll = rolled;
    const drop = (x, z, y) => { G.go(x, z, 0); fresh(); G.run(10, dt); p.pos.y = y + 10; p.grounded = false; p.vel.set(0, 0, 0); p.airT = 0; const hp = p.hp; for (let k = 0; k < 400 && !p.grounded; k++) G.run(1, dt); G.run(5, dt); return Math.round(hp - p.hp); };
    out.deep = drop(a.x, a.z, -1.25);
    let sh = null; for (let s = 0; s < 12 && !sh; s += 0.1) { const x = a.x + nx / nl * s, z = a.z + nz / nl * s, h = Z.ground(x, z); if (h > -1.9 && h < -1.4) sh = [x, z]; } out.shallows = sh ? drop(sh[0], sh[1], -1.25) : -1;
    const deck = Z.groundAt(112, 30, 50); out.deckUp = deck > 1; out.deck = drop(112, 30, deck); fresh(); out.errs = G.errs.length; return out;
  });
  t.check('afloat in An Dearg you swim at 2.6 m/s, and at 3.8 for 6 of stamina a second; there is no roll afloat; ten metres into deep water costs nothing, and into the shallows or onto the bridge’s deck it costs as ground does',
    swim.swim === '2.6 0 60 true' && swim.fast === '3.8 6 60 true' && swim.roll === false && swim.deep === 0 && swim.shallows >= 25 && swim.shallows <= 35 && swim.deckUp && swim.deck >= 25 && swim.deck <= 35 && swim.errs === 0, JSON.stringify(swim));

  // the last swing has to finish before the door's prompt shows: the scan waits for the player to be moving again
  const hall = await page.evaluate(() => {
    G.noDraw = true; const p = G.player; p.hp = p.hpMax;
    /* a Brand gone cold is carried in, in the pack: coming in through the door is what feeds it (backlog 1.13) */
    G.S.c.inv.push(['warden_brand', 1]); G.S.c.warm.warden_brand = 0;
    G.run(60, 1 / 30); G.go(60, -462, 0); G.run(30, 1 / 30); const prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(120, 1 / 30);
    const zone = G.zone, f = G.foes.find((x) => x.id === 'hall:0'), warm = G.S.c.warm.warden_brand; G.go(f.pos.x, f.pos.z + 6, 0); G.run(60, 1 / 60);
    const r = G.bot('hall:0', 60, 0.8);
    return { prompt, zone, dead: r.foeDead, n: G.S.c.quests.first_blood.n, warm };
  });
  t.check('the North Door opens on the nave, and the dead count; a Brand gone cold is warm again for coming in through it', hall.zone === 'gate' && hall.dead && hall.n === 1 && hall.warm === 60, JSON.stringify(hall));

  // the Wraith's own fight (1.11; the list he passed on 14 Dec 2026): it keeps its distance and throws the ember, and its
  // claws are for one who has closed with it. One Wraith is stood on the open floor inside the door, the rest of the
  // nave seeing nothing: what it picks by the gap, one ember at one who stands, one who runs aside and one behind a
  // guard, and the gap it makes for itself from too near and from too far
  const wraith = await page.evaluate(async () => {
    const { Sound } = await import('/src/core/audio.js'), { Shots } = await import('/src/game/shots.js');
    const p = G.player, f = G.foes.find((x) => x.id === 'wraith:0'), out = {}, home = f.home, at = [p.pos.x, p.pos.z], X = 0, Z = -32; const drew = G.noDraw; G.noDraw = true;
    const rest = G.foes.filter((x) => x !== f && !x.dead), saw = rest.map((x) => x.sight); for (const x of rest) x.sight = 0;
    f.home = { x: X, z: Z, yaw: 0 };
    const band = f.band; f.band = null;   /* it is tried alone: one of a group in a fight brings the group (Session 3529) */
    const pick = (d) => { f.swingN = 1; f.last = null; const m = f.pickMove(d, p); return m ? m.name.replace(/wr_(rake|claw)/, 'claws') : 'none'; };
    out.picks = [pick(2), pick(3.4), pick(10), pick(16)].join();
    const E = f.moves.find((m) => m.ember);
    out.voice = [f.k.voice, f.k.dies, E.wind, E.sfx].map((n) => n + (Sound.has(n) ? '' : '?')).join();
    const set = (d) => { Shots.clear(); f.reset(); f.ai = 'fight'; f.woke = true; f.cool = 9; p.hp = p.hpMax; p.stam = p.stamMax; G.go(X, Z + d, 0); p.yaw = p.yawTo(f); G.cam.yaw = p.yaw; f.yaw = f.yawTo(p); G.run(2, 1 / 60); };
    const thrown = (how) => {
      set(9); if (how === 'guard') { G.hold('block', true); G.run(10, 1 / 60); }
      const hp = p.hp, st = p.stam, a = f.begin(E, p, f.dist(p)); let n = 0, lit = false, flew = false;
      if (how === 'run') G.hold('left', true);
      while ((f.act === a || Shots.flying.length) && n++ < 400) { G.run(1, 1 / 60); if (Shots.flying.length) { flew = true; lit = lit || !!Shots.flying[0].def.dart; } }
      G.hold('left', false); G.hold('block', false); G.run(20, 1 / 60);
      return { harm: +(hp - p.hp).toFixed(1), paid: st - p.stam > 0, flew, lit, left: Shots.stuck.length };
    };
    out.stood = thrown('stand'); out.ran = thrown('run'); out.guarded = thrown('guard');
    const gap = (d, secs, most) => { set(d); let m = f.dist(p); for (let i = 0; i < secs * 60; i++) { f.cool = 9; G.run(1, 1 / 60); m = most ? Math.max(m, f.dist(p)) : Math.min(m, f.dist(p)); } return +m.toFixed(1); };
    out.near = gap(5, 4, true); out.far = gap(16, 5, false);
    f.home = home; f.reset(); f.band = band; Shots.clear(); rest.forEach((x, i) => { x.sight = saw[i]; }); p.hp = p.hpMax; p.stam = p.stamMax; if (p.mode !== 'move') { p.mode = 'move'; p.mt = 0; }
    G.go(at[0], at[1], 0); G.run(10, 1 / 60); out.back = f.ai === 'idle' && f.distHome() < 0.5; G.noDraw = drew; return out;
  });
  t.check('a Wraith throws an ember from a way off and claws only one who has closed with it: the ember hurts one who stands, misses one who runs aside, and a guard stops it; from too near it gives ground and from too far it comes on; it has a wail and a sigh of its own',
    wraith.picks === 'claws,none,wr_ember,none' && wraith.voice === 'wraith_wail,wraith_sigh,ember_gather,ember_throw' && wraith.stood.flew && wraith.stood.lit && wraith.stood.harm > 4 && wraith.stood.left === 0
    && wraith.ran.flew && wraith.ran.harm === 0 && wraith.guarded.harm < wraith.stood.harm / 2 && wraith.guarded.paid && wraith.near >= 7.5 && wraith.near < 10 && wraith.far <= 12.6 && wraith.far > 7 && wraith.back, JSON.stringify(wraith));

  // a foe that cannot come at its mark (1.8; the list he passed on 14 Dec 2026). The keeper, coming from its ground at
  // one who stands in the east aisle, wedges on a brazier and a pier fourteen metres short: it gives the fight up and
  // goes home whole, a shot from that place does not draw it back, and it comes again when its mark steps out
  const balk = await page.evaluate(async () => {
    const p = G.player, f = G.foes.find((x) => x.id === 'warden'), out = {}, at = [p.pos.x, p.pos.z], hp = p.hp; const drew = G.noDraw; G.noDraw = true;
    const rest = G.foes.filter((x) => x !== f && !x.dead), saw = rest.map((x) => x.sight); for (const x of rest) x.sight = 0;
    G.go(12.5, -185, 0); G.run(2, 1 / 60); f.aggro(); let n = 0;
    while (!f.off && n++ < 20 * 60) G.run(1, 1 / 60);
    out.off = f.off && f.ai === 'return'; out.secs = Math.round(n / 60); out.bar = !G.boss; out.gap = Math.round(f.dist(p));
    f.hp -= 100; f.onHurt(p, { shot: true }, 0, 0); G.run(120, 1 / 60); out.shot = f.ai + ' ' + (f.hp >= f.hpMax);
    G.run(8 * 60, 1 / 60); out.home = f.ai === 'return' && f.distHome() < 1.3;
    G.go(0, -186, 0); G.run(10, 1 / 60); out.again = f.ai; out.unhurt = p.hp >= hp;
    f.reset(); rest.forEach((x, i) => { x.sight = saw[i]; }); G.go(at[0], at[1], 0); G.run(10, 1 / 60); G.noDraw = drew; return out;
  });
  t.check('a foe that cannot come at its mark gives the fight up: the keeper, wedged, goes home whole; a shot from that place does not draw it back; it comes again when its mark steps out',
    balk.off && balk.secs >= 8 && balk.secs <= 16 && balk.bar && balk.gap >= 12 && balk.shot === 'return true' && balk.home && balk.again === 'fight' && balk.unhurt, JSON.stringify(balk));

  // the keeper's blows knock you down (his A on DECISION #2903, 23 Dec 2026; Session 3468), and by his note of 24 Dec
  // that is a throw (Session 3471): one that lands on the body launches a player back, limp; nothing lands on them in
  // the air or on the ground, the landing costs nothing, and they are up again in two or three seconds (his note of
  // 24 Dec on the throw, Session 3498: longer limp, slower up, and the swings throw further than the lunge); one taken on a
  // guard or rolled through does not
  const fell = await page.evaluate(async () => {
    const { strike } = await import('./src/game/combat.js'), { MOVES } = await import('./src/game/moves.js');
    const p = G.player, f = G.foes.find((x) => x.id === 'warden'), out = {}, at = [p.pos.x, p.pos.z], hp = p.hp; const drew = G.noDraw; G.noDraw = true;
    const rest = G.foes.filter((x) => x !== f && !x.dead), saw = rest.map((x) => x.sight), fs = f.sight; for (const x of rest) x.sight = 0; f.sight = 0;
    G.go(f.pos.x, f.pos.z + 3, 0); G.run(20, 1 / 60); p.hp = p.hpMax; p.stam = p.stamMax;
    const blow = () => strike(f, p, MOVES.w_slam, { n: ++f.swingN, charge: 1 }, p.pos.clone());
    out.moves = ['w_sweep', 'w_back', 'w_slam', 'w_charge'].every((k) => MOVES[k].fell) && f.moves.every((m) => m.fell);
    const gap = () => Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z), gap0 = gap();
    out.hit = blow(); out.down = p.mode + ' ' + (p.down && p.down.phase); const left = p.hp;
    G.run(14, 1 / 60); out.air = !p.grounded && p.pos.y > G.Zones.gate.groundAt(p.pos.x, p.pos.z, p.pos.y + 1) + 0.2; out.second = blow(); out.spared = p.hp === left;
    let n = 14, lay = false; while (p.down && n++ < 300) { G.run(1, 1 / 60); if (p.down && p.down.phase === 'lying') lay = true; } out.secs = +(n / 60).toFixed(2); out.up = p.mode; out.lay = lay; out.thrown = +(gap() - gap0).toFixed(1); out.free = p.hp === left;
    G.run(60, 1 / 60); p.stam = p.stamMax; p.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); p.fx = -Math.sin(p.yaw); p.fz = -Math.cos(p.yaw);
    p.block = true; p.parryT = -9; out.guarded = blow() + ' ' + !p.down; p.block = false;
    G.run(60, 1 / 60); p.iframe = true; out.rolled = blow() + ' ' + !p.down; p.iframe = false;
    /* and its lunge throws you less far than a swing does (his note of 24 Dec; Session 3498) */
    { G.go(f.pos.x, f.pos.z + 3, 0); G.run(60, 1 / 60); const g0 = gap(); strike(f, p, MOVES.w_charge, { n: ++f.swingN, charge: 1 }, p.pos.clone()); let m = 0; while (p.down && m++ < 300) G.run(1, 1 / 60); out.lunge = +(gap() - g0).toFixed(1); out.scales = ['w_sweep', 'w_back', 'w_slam'].every((k) => MOVES[k].fell > 1) && MOVES.w_charge.fell === true; }
    /* and the jump-in that shows a great jump's knock killing stands under a roof low enough to kill (the Old Gate's
       hall put one 66 m up over where it stood, and a full jump met that at a speed that only hurt; Session 3468) */
    { const A = await import('./src/actors/actor.js'), J = await import('./src/game/jumps.js'), q = J.JUMPS['leap-roof'].at; out.vault = Math.round(A.ceilAt(G.Zones.gate, q[0], q[1], 2, 400)); }
    p.hp = hp; f.sight = fs; f.reset(); rest.forEach((x, i) => { x.sight = saw[i]; }); G.go(at[0], at[1], 0); G.run(10, 1 / 60); G.noDraw = drew; out.errs = G.errs.length; return out;
  });
  t.check('the keeper’s blows knock you down: one that lands throws you back, limp, nothing lands on you in the air or lying, the landing is free, you are up in two or three seconds; a swing throws you further than the lunge; a guard or a roll keeps you standing',
    fell.moves && fell.hit === 'hit' && fell.down === 'down thrown' && fell.air && fell.second === 'dodge' && fell.spared && fell.lay && fell.thrown >= 2 && fell.thrown <= 9 && fell.free && fell.secs >= 1.9 && fell.secs <= 3.2 && fell.scales && fell.lunge >= 2 && fell.thrown >= fell.lunge + 0.5 && fell.up === 'move' && fell.guarded === 'block true' && fell.rolled === 'dodge true', JSON.stringify(fell));
  t.check('the great jump’s roof: its jump-in stands under a vault a full jump meets fast enough to kill', fell.vault > 20 && fell.vault < 45, String(fell.vault));

  // the dead hurry at one who has drawn on them from far off (1.8; the fifth of the five he passed on 15 Dec 2026): at a
  // mark twelve metres off with a shot on the string one of them comes at its hurrying pace; at one with none, at its run
  const hurry = await page.evaluate(async () => {
    const p = G.player, f = G.foes.find((x) => x.k.hurry && !x.dead && x.zone === G.zone), out = {}, at = [p.pos.x, p.pos.z]; const drew = G.noDraw; G.noDraw = true;
    if (!f) return { none: true };
    const rest = G.foes.filter((x) => x !== f && !x.dead), saw = rest.map((x) => x.sight); for (const x of rest) x.sight = 0;
    const pace = (draw) => {
      f.reset(); G.go(f.pos.x, f.pos.z - 12, 0); G.run(2, 1 / 60); p.update = (dt) => { Object.getPrototypeOf(p).update.call(p, dt); p.drawing = draw; }; f.aggro(); let top = 0;
      for (let i = 0; i < 120; i++) { G.run(1, 1 / 60); if (i >= 30) top = Math.max(top, Math.hypot(f.vel.x, f.vel.z)); }
      delete p.update; return +top.toFixed(2);
    };
    out.drawn = pace(true); out.plain = pace(false); out.run = f.k.run; out.hurry = f.k.hurry;
    f.reset(); rest.forEach((x, i) => { x.sight = saw[i]; }); G.go(at[0], at[1], 0); G.run(10, 1 / 60); G.noDraw = drew; return out;
  });
  t.check('the dead hurry at one who has drawn on them from far off, and come at their run at one who has not',
    !hurry.none && hurry.drawn > hurry.run + 0.5 && hurry.drawn <= hurry.hurry + 0.05 && hurry.plain <= hurry.run + 0.05, JSON.stringify(hurry));

  // sneaking (2.1; his "An eye at the foot of the crosshair" of 15 Dec 2026): one of the dead knows a body standing four
  // metres behind it at once, as it always did, and does not know one crouched and still there; crouched before it and
  // near, it is known in a second or two, and the eye goes from shut through half open to open. A blow by hand from
  // hiding does three times the harm of the same blow at one that knows (HIDDEN, game/combat.js; Session 3260)
  const sneak = await page.evaluate(async () => {
    const p = G.player, f = G.foes.find((x) => x.k.hurry && !x.dead && x.zone === G.zone), out = {}, at = [p.pos.x, p.pos.z]; const drew = G.noDraw; G.noDraw = true;
    if (!f) return { none: true };
    const rest = G.foes.filter((x) => x !== f && !x.dead), saw = rest.map((x) => x.sight), calm = rest.map((x) => x.ai === 'idle'); for (const x of rest) x.sight = 0;
    const eye = () => document.querySelector('.eye').className, known = () => f.ai === 'fight';
    const band = f.band; f.band = null;   /* it is tried alone: one of a group in a fight brings the group (Session 3529) */
    const stand = (ahead, crouch, secs) => {
      f.reset(); f.sight = 0; G.go(f.pos.x + f.fx * ahead, f.pos.z + f.fz * ahead, f.yaw); if (p.sneak !== crouch) G.tap('sneak'); G.run(2, 1 / 60); f.reset(); f.sight = f.k.sight;
      const seen = []; let t = -1; for (let i = 0; i < secs * 60 && t < 0; i++) { G.run(1, 1 / 60); const e = eye(); if (seen[seen.length - 1] !== e) seen.push(e); if (known()) t = +(i / 60).toFixed(1); }
      return { t, eye: seen.join(' > ') };
    };
    const blow = (crouch) => {
      f.reset(); f.sight = 0; G.go(f.pos.x - f.fx * 1.5, f.pos.z - f.fz * 1.5, f.yaw); if (p.sneak !== crouch) G.tap('sneak'); if (!p.armed) G.tap('sheath'); G.run(30, 1 / 60);
      f.reset(); f.sight = f.k.sight; G.go(f.pos.x - f.fx * 1.5, f.pos.z - f.fz * 1.5, f.yaw); G.run(crouch ? 2 : 18, 1 / 60); const knew = known(), hp = f.hp; G.tap('attack'); G.run(90, 1 / 60); return { knew, harm: hp - f.hp };
    };
    out.was = p.sneak; out.stood = stand(-4, false, 2); out.behind = stand(-4, true, 4); out.before = stand(2.5, true, 4); out.crouched = p.sneak;
    out.hidden = blow(true); out.plain = blow(false);
    /* the skill (Session 3605): it rises by a blow from hiding and not by a plain one, and at 100 one crouched is seen half as far */
    { const St = await import('/src/game/state.js'), sk = G.S.c.skills, was = sk.sneak, sum = () => sk.sneak[0] * 100 + sk.sneak[1];
      sk.sneak = [50, 0]; blow(true); const a = sum(); blow(false); out.skill = { hid: a > 5000, plain: sum() === a, far: [10, 100].map((lv) => { sk.sneak = [lv, 0]; St.recalc(); return p.hideK; }).join() }; sk.sneak = was; St.recalc(); }
    if (p.sneak) G.tap('sneak'); out.up = !p.sneak && eye() === 'eye';
    f.reset(); f.band = band; rest.forEach((x, i) => { x.sight = saw[i]; if (calm[i] && x.ai !== 'idle') x.reset(); }); G.go(at[0], at[1], 0); G.run(10, 1 / 60); G.noDraw = drew; return out;
  });
  t.check('sneaking: a foe does not know one crouched and still behind it, knows one crouched before it in a second or two, the eye under the crosshair says which, a blow from hiding does three times the harm, and Sneak rises by it and shortens how far one is seen',
    !sneak.none && !sneak.was && sneak.stood.t >= 0 && sneak.stood.t <= 0.5 && sneak.behind.t < 0 && sneak.behind.eye === 'eye on s0' && sneak.before.t > 0.4 && sneak.before.t <= 2.5
    && sneak.before.eye === 'eye on s0 > eye on s1 > eye on s2' && sneak.crouched && sneak.up
    && !sneak.hidden.knew && sneak.plain.knew && sneak.plain.harm > 0 && sneak.hidden.harm >= sneak.plain.harm * 2 && sneak.hidden.harm <= sneak.plain.harm * 4.5 && sneak.skill.hid && sneak.skill.plain && sneak.skill.far === '1,0.5', JSON.stringify(sneak));

  // the lock's own game (2.3; his "Skyrim's: find the angle" of 15 Dec 2026; ui/lock.js), reached by the dev call until a
  // thing in the vale is locked: laid at its angle and turned it opens and no pick is spent; forced far off it a pick
  // snaps, and the last one gone ends it; put down, it says so; the world wakes each time; and the same seconds of
  // forcing wear a pick the same in one long step as in many short ones
  const lockg = await page.evaluate(async () => {
    const P = G.Panels, L = await import('/src/ui/lock.js'), St = await import('/src/game/state.js'), out = {}, drew = G.noDraw, errs = G.errs.length; G.noDraw = true;
    const lay = (to) => { const st = P.lock; let n = 0; while (Math.abs(st.a - to) > 0.7 && n++ < 400) { const d = to > st.a ? 'right' : 'left'; G.hold(d, true); G.run(1, 1 / 60); G.hold(d, false); } };
    const play = async (picks, off, secs) => { let res = null; G.pick(2, picks, 'smoke:lock').then((x) => { res = x; }); G.run(2, 1 / 60); const st = P.lock; lay(st.s > 0 ? st.s - off : st.s + off); G.hold('interact', true); G.run(Math.round(secs * 60), 1 / 60); G.hold('interact', false); G.run(40, 1 / 60); await 0; return res; };
    out.opened = await play(2, 0, 1); out.after = [P.current, G.paused];
    out.forced = await play(1, 50, 2); out.gone = [P.current, G.paused];
    { let res = null; G.pick(2, 2, 'smoke:lock').then((x) => { res = x; }); G.run(2, 1 / 60); out.same = P.lock.s === L.sweetOf('smoke:lock', St.S.w.day); P.close(); G.run(2, 1 / 60); await 0; out.put = res; }
    const a = L.newLock('x', 2, 1, 1), b = L.newLock('x', 2, 1, 1); a.a = b.a = a.s > 0 ? a.s - 50 : a.s + 50; for (let i = 0; i < 60; i++) L.stepLock(a, 1 / 60, null, true); for (let i = 0; i < 4; i++) L.stepLock(b, 0.25, null, true);
    out.steps = [+a.wear.toFixed(3), +b.wear.toFixed(3)]; out.errs = G.errs.length - errs; G.noDraw = drew; return out;
  });
  t.check('the lock’s own game: at its angle it opens and spends no pick, forced far off a pick snaps and the last one ends it, put down it says so, and a long step wears as many short ones do',
    !!lockg.opened && lockg.opened.opened && lockg.opened.broke === 0 && lockg.after[0] === null && !lockg.after[1]
    && !!lockg.forced && !lockg.forced.opened && lockg.forced.broke === 1 && lockg.gone[0] === null && !lockg.gone[1]
    && lockg.same && !!lockg.put && !lockg.put.opened && lockg.put.broke === 0 && Math.abs(lockg.steps[0] - lockg.steps[1]) < 0.002 && lockg.steps[0] > 0.5 && lockg.errs === 0, JSON.stringify(lockg));

  // embers, and what they feed (1.13; his "All as picked" of 15 Dec 2026). Plain blows by the resolver itself, forty of
  // each at Blade 50: warm, the Brand does its 27 and the 6 over the longsword's 21 are the word's, of which the dead take
  // half as much again where they take half of an edge (and their mail a tenth of both); cold, it is the longsword
  const embers = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), C = await import('/src/game/combat.js');
    const p = G.player, c = St.S.c, B = 'warden_brand', out = {}, keep = JSON.stringify({ skills: c.skills, marks: c.marks, points: c.points, level: c.level }), wore = c.equip.weapon, had = St.count('ember');
    const dead = G.foes.find((x) => x.type === 'dead' && !x.dead), wolf = G.foes.find((x) => x.type === 'wolf' && !x.dead), notes = []; let hear = true; G.on('note', (t) => { if (hear) notes.push(t); });
    St.equip(B);
    const hit = (f, d) => { c.skills.blade = [50, 0]; St.recalc(); f.hp = 1e6; f.iframe = false; f.block = false; C.strike(p, f, { name: 'plain', dmg: 1, post: 0, ...d }, { n: ++p.swingN, charge: 1 }, f.pos.clone()); return 1e6 - f.hp; };
    const mean = (f, left) => { let s = 0; for (let i = 0; i < 40; i++) { c.warm[B] = left; s += hit(f); } return +(s / 40).toFixed(1); };
    out.harm = [mean(dead, 60), mean(dead, 0), mean(wolf, 60), mean(wolf, 0)];
    /* a blow that lands runs it down by one; what is cast, shot or spoken does not; the last one is said, once */
    c.warm[B] = 2; hit(wolf, { spell: true }); hit(wolf, { shot: true }); hit(wolf, { shot: true, word: true }); out.cast = St.blowsLeft(B);
    hit(wolf); out.one = St.blowsLeft(B) + ' ' + Math.round(p.power); hit(wolf); hit(wolf); out.spent = St.blowsLeft(B) + ' ' + Math.round(p.power) + ' ' + notes.filter((x) => x === 'The Brand has gone cold.').length;
    /* the pack says which it is, and an ember names what it feeds */
    const row = (id) => { G.Panels.open('inventory'); G.run(4, 1 / 60); const r = [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent && e.dataset.id === id).pop(); if (r) r.click(); G.run(4, 1 / 60); const b = [...document.querySelectorAll('.pn-acts button')].filter((e) => e.offsetParent)[0]; const s = [...document.querySelectorAll('.pn-stats > *')].filter((e) => e.offsetParent).map((e) => e.children[0].textContent + ' ' + e.children[1].textContent).join(', ') + ' / ' + (b ? b.textContent + (b.disabled ? ' (dead)' : '') : 'no button'); G.Panels.close(); G.run(2, 1 / 60); return s; };
    /* and how much is left shows: a bar under the flasks while it is in the hand, and a bar and the count on its page */
    const bar = () => { G.run(3, 1 / 60); const w = document.querySelector('.hud .warm'); return w.className + ' ' + w.querySelector('i').style.width; }; out.hud = bar();
    St.give('ember', 2, true); out.cold = row(B).split(', ').slice(0, 3).join(', '); out.ember = row('ember').split(' / ')[1];
    /* an ember gives back a third and is spent; a full Brand takes none; with no such thing carried it does nothing */
    out.fed = St.useItem('ember') + ' ' + St.blowsLeft(B) + ' ' + (St.count('ember') - had); out.hud += ', ' + bar(); c.warm[B] = 60; out.full = St.useItem('ember') + ' ' + (St.count('ember') - had) + ' ' + row('ember').split(' / ')[1];
    c.inv.splice(c.inv.findIndex((q) => q[0] === B), 1); c.equip.weapon = wore; out.hud += ', ' + bar(); out.none = St.useItem('ember') + ' ' + row('ember').split(' / ')[1]; c.inv.push([B, 1]);
    /* as it was, but for the Brand in the pack with thirteen blows left: the save below must bring that back */
    hear = false; St.take('ember', St.count('ember') - had); Object.assign(c, JSON.parse(keep)); c.warm[B] = 13; St.recalc(true);
    for (const f of [dead, wolf]) { f.hp = f.hpMax; f.post = 0; f.reset(); } p.hp = p.hpMax; G.run(10, 1 / 60);
    out.back = c.equip.weapon === wore && St.count('ember') === had; out.errs = G.errs.length; return out;
  });
  t.check('the Warden’s Brand is warm for sixty blows that land and then cold: warm, 27 of which 6 are the word’s, so the dead take 17.6 of it and a wolf 27; cold, the longsword’s 21, 9.5 and 21; a cast or a shot runs nothing down; its going cold is said once; the pack says which it is and how much is left, and a bar on the screen shows it while it is in the hand; an ember gives back a third and is spent, and a full Brand, or none, takes no ember',
    Math.abs(embers.harm[0] - 17.55) < 0.6 && Math.abs(embers.harm[1] - 9.45) < 0.4 && Math.abs(embers.harm[2] - 27) < 0.8 && Math.abs(embers.harm[3] - 21) < 0.7
    && embers.cast === 2 && embers.one === '1 27' && embers.spent === '0 21 1' && embers.cold === 'Damage 21, In your hand 21 (Blade 50), The script cold0 / 60' && embers.hud === 'warm on cold 0%, warm on 33.3%, warm 0%' && embers.ember === 'Feed the Brand'
    && embers.fed === 'true 20 1' && embers.full === 'false 1 Feed the Brand (dead)' && embers.none === 'false no button' && embers.back && embers.errs === 0, JSON.stringify(embers));

  await page.evaluate(() => { G.Save.write(); });
  await game.reload();
  const cont = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true;
    const b = [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue'); if (!b || b.hidden) return { button: false };
    b.click(); G.run(90, 1 / 30);
    return { button: true, started: G.started, zone: G.zone, n: G.S.c.quests.first_blood && G.S.c.quests.first_blood.n, warm: G.S.c.warm && G.S.c.warm.warden_brand, errs: G.errs };
  });
  t.check('a save is taken up again where it was left, and a Brand has the blows it had left', cont.button && cont.started && cont.zone === 'gate' && cont.n === 1 && cont.warm === 13, JSON.stringify(cont));

  /* a floor and a slope of its own, raised over nothing, and a body let fall on each (Session 3815: at twenty steps a second one in three went through a bridge) */
  const falls = await page.evaluate(async () => {
    const { Zone, Zones } = await import('./src/world/collide.js'), { Actor } = await import('./src/actors/actor.js'), out = [];
    const z = Zones['test:falls'] = new Zone('test:falls', () => 0); z.floor(0, 0, 3, 3, 0, 20, true); z.floor(20, 0, 3, 3, 0, (lx) => 20 + lx * 0.5, true);
    for (const x of [0, 20]) for (const hz of [60, 20, 12]) for (const from of [27.1, 31.7, 36.4]) { const a = new Actor({ id: 'test', x, z: 0, y: from, zone: 'test:falls' }); a.grounded = false; for (let n = 0; n < 400 && !a.grounded; n++) a.physics(1 / hz); if (Math.abs(a.pos.y - 20) > 0.5) out.push([x, hz, from, a.pos.y.toFixed(1)].join(' ')); }
    /* and a stair laid so, 6 m up between two landings over solid stone, holds one who runs or leaps on it at a sprint's pace and at the wind's, up and down, in long steps as in short; and
       nobody under its landing is lifted on to it (Session 4060: at thirty steps a second nobody could run up one) */
    { const s = Zones['test:falls'] = new Zone('test:falls', () => 0), at = (v) => 10 + Math.max(0, Math.min(6, (v + 5) * 0.6)); s.floor(-11, 0, 6, 2, 0, 10, true); s.floor(0, 0, 5, 2, 0, (lx) => 13 + lx * 0.6, true); s.floor(11, 0, 6, 2, 0, 16, true); for (let i = 0; i < 10; i++) s.box(-4.5 + i, 0, 0.5, 2, 0, at(-5 + i) - 1, at(-5 + i) - 0.05);
      for (const sp of [4.9, 7.3, 18]) for (const hz of [60, 30, 20]) for (const way of [1, -1]) for (const leap of [0, 1]) { const a = new Actor({ id: 'test', x: -9 * way, z: 0, y: way > 0 ? 10 : 16, zone: 'test:falls' }); let low = 9; for (let n = 0; n < 900 && a.pos.x * way < 9; n++) { if (leap && a.grounded && a.pos.x * way > -7) { a.vel.y = 6; a.grounded = false; } a.vel.x = sp * way; a.physics(1 / hz); low = Math.min(low, a.pos.y - at(a.pos.x)); } if (low < -0.35 || a.pos.x * way < 9) out.push(['stair', sp, hz, way > 0 ? 'up' : 'down', leap ? 'leaping' : 'running', a.pos.x.toFixed(1), low.toFixed(2)].join(' ')); }
      for (const hz of [60, 30, 20]) for (const y of [8.3, 9.2, 9.6]) { s.floors.splice(0); s.floor(0, 0, 9, 2, 0, 10, true); s.floor(0, 0, 9, 2, 0, y, false); const a = new Actor({ id: 'test', x: -8, z: 0, y, zone: 'test:falls' }); let up = 0; for (let n = 0; n < 60; n++) { a.vel.x = 7.3; if (a.pos.x > 8) a.pos.x = -8; a.physics(1 / hz); up = Math.max(up, a.pos.y - y); } if (up > 0.05) out.push(['under', y, hz, up.toFixed(2)].join(' ')); } }
    delete Zones['test:falls']; return out;
  });
  t.check('a raised floor holds one who falls on it, at sixty, twenty and twelve steps a second; and a raised stair one who runs or leaps on it, up and down, and nobody under its landing is lifted on to it', falls.length === 0, falls.join(' | '));

  /* the page of every sound (index.html?sounds, listen.html; Session 3864): it opens without the world, and whatever sound there is in the code is on it by a name a player
     would know (src/soundlist.js). What is new and has no row is named here, and so is a sound of a name another has taken, which is one that nobody will ever hear */
  { const made = new Map(), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.js')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bdef\(\s*'(\w+)'\s*,/g)) made.set(m[1], [...(made.get(m[1]) || []), e.name]); }); walk(path.join(root, 'src'));
    const p2 = await page.context().browser().newPage(), bad = [], got = []; p2.on('pageerror', (e) => bad.push(e.message)); p2.on('request', (r) => got.push(r.url()));
    await p2.goto(new URL('listen.html', page.url()).href); await p2.waitForSelector('#sounds[data-ready]', { timeout: 60000 });
    const o = await p2.evaluate(async () => { const { MUTE } = await import('./src/soundlist.js'), n = Listen.Sound.names(), rows = [...Listen.rows.values()], on = new Set([...Listen.rows.keys()].flatMap((k) => [k, k.split(':')[0]])); return { live: [...n.once, ...n.beds, ...n.held], twice: n.twice, bare: rows.filter((r) => r.set === 'Not named yet').map((r) => r.row.name), dead: rows.filter((r) => !r.kind).map((r) => r.row.name), on: [...on], mute: MUTE }; }); await p2.close();
    const off = [...made].filter(([n]) => !o.live.includes(n)).map(([n, f]) => n + ' (' + f[0] + ')'), twice = [...new Set([...o.twice, ...[...made].filter(([, f]) => f.length > 1).map(([n]) => n)])], world = got.filter((u) => /three|main\.js|\/land\.js/.test(u));
    t.check('the page of sounds opens without the world, and every sound in the code is on it and has a name: one that is not wants a line in src/soundlist.js, or its file one in src/soundsall.js', !off.length && !o.bare.length && !o.dead.length && !twice.length && !world.length && !bad.length && o.on.length > 400, JSON.stringify({ notLaid: off, noName: o.bare, nothingAnswers: o.dead, twice, world, bad })); }

  /* the game's recorded voices (Session 3935; core/voicelist.js), on their page (index.html?voices, voices.html): every take of the table is a file that opens and holds a sound, all are of one
     loudness to within a few decibels, no file is there that nothing plays, one tap plays one, and it asks for no microphone by itself */
  { const p3 = await page.context().browser().newPage(), bad = []; p3.on('pageerror', (e) => bad.push(e.message)); await p3.addInitScript(() => { window.asked = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { window.asked++; throw new Error('no'); }; });
    await p3.goto(new URL('voices.html', page.url()).href); await p3.waitForSelector('#voices[data-fetched]', { timeout: 60000 }); await p3.click('.sound .hear >> nth=0');
    const o = await p3.evaluate(async () => { const c = new OfflineAudioContext(1, 1, 32000), files = Object.keys(Voices.VOICES).flatMap((v) => Voices.files(v)), silent = [], loud = [], harsh = [];
      const on = document.querySelectorAll('.hear.is-on').length; await Promise.all(files.map(async (f) => { try { const b = await c.decodeAudioData(await (await fetch(Voices.urlOf(f))).arrayBuffer()), d = b.getChannelData(0); let m = 0, w = 0; for (let k = 0; k < d.length; k++) { w += d[k] * d[k]; if (k >= 12800) w -= d[k - 12800] ** 2; if (w > m) m = w; } const l = 10 * Math.log10(m / 12800 + 1e-12); if (l < -40 || b.duration < 0.1) silent.push(f); loud.push(l); if (/^(man|woman|outlaw2?)-(hurt|death)-/.test(f)) {   /* the rule of the voices (the head of core/voicetable.js; Session 3996) */
          const e = [], n = Math.round(b.sampleRate / 100); for (let k = 0; k + n <= d.length; k += n) { let q = 0; for (let j = k; j < k + n; j++) q += d[j] * d[j]; e.push(Math.sqrt(q / n)); } const top = Math.max(...e), held = e.filter((q) => q > top * 0.316).length / 100, heard = e.filter((q) => q > top * 0.03).length / 100; if (heard > 1.5 || held > 0.67) harsh.push(`${f} ${heard} ${held}`); } } catch (e) { silent.push(f); } }));
      return { asked: window.asked, on, files, silent, harsh, apart: Math.max(...loud) - Math.min(...loud) }; }); await p3.close();
    const spare = fs.readdirSync(path.join(root, 'sounds/voices')).filter((f) => f.endsWith('.mp3') && !o.files.includes(f.slice(0, -4)));
    t.check('the recorded voices: every take is there and holds a sound, all about as loud, none is left over, nobody’s cry of pain is long or held (a high T, never more), and their page plays one at a tap and asks for no microphone', !o.silent.length && !o.harsh.length && !spare.length && o.apart < 12 && o.on === 1 && !o.asked && !bad.length && o.files.length > 60, JSON.stringify({ silent: o.silent, harsh: o.harsh, spare, apart: +o.apart.toFixed(1), on: o.on, asked: o.asked, bad })); }

  /* and in the game a sound asked for by one who has a voice is a take of it, never the same twice running, and with the setting off it is the game's own again */
  { const o = await page.evaluate(async () => {
      const T = G.throats, snd = G.sound, p = G.player, keep = { ready: Object.getOwnPropertyDescriptor(snd, 'ready'), decode: snd.decode, utter: snd.utter }, was = G.settings.voices, told = []; T.got.clear();
      Object.defineProperty(snd, 'ready', { configurable: true, get: () => true }); snd.decode = async () => ({ duration: 0, sampleRate: 32000, getChannelData: () => new Float32Array(64).fill(0.1) }); snd.utter = (b, q) => { told.push(q); return () => {}; };
      const out = {}; try {
        G.settings.voices = true; const mine = T.voiceOf(p)[0]; await T.ready(mine); T.heard.length = 0; out.said = []; for (let i = 0; i < 8; i++) { out.said.push(T.answer('hurt', { at: p.pos })); await new Promise((r) => setTimeout(r, 40)); }
        out.takes = T.heard.map((h) => h.n); out.twice = out.takes.some((n, i) => i && n === out.takes[i - 1]); out.other = T.answer('ui_tick', {}); out.blade = T.answer('swing_heavy', { at: p.pos }); G.settings.voices = false; out.off = T.answer('hurt', { at: p.pos }); G.settings.voices = true; const { LEFT_OUT } = await import('/src/core/voicetable.js'); LEFT_OUT.push(mine + '-hurt'); await new Promise((r) => setTimeout(r, 40)); out.gone = T.answer('hurt', { at: p.pos }); out.still = T.answer('death', { at: p.pos }); LEFT_OUT.pop();
      } finally { G.settings.voices = was; snd.decode = keep.decode; snd.utter = keep.utter; if (keep.ready) Object.defineProperty(snd, 'ready', keep.ready); else delete snd.ready; T.got.clear(); T.heard.length = 0; }
      return out; });
    t.check('a recorded voice in the game: your cry is a take of your voice, never the same twice running; a blade is still a blade; and with Recorded voices off, or the take left out (LEFT_OUT, core/voicetable.js), it is the old sound', o.said.every(Boolean) && o.takes.length === 8 && !o.twice && !o.other && !o.blade && !o.off && !o.gone && o.still, JSON.stringify(o)); }

  /* the page of the old stones' music (index.html?stones, stones.html; Session 3915): it opens, a tap plays its four layers together, and every file of it and of the game's is there */
  { const p4 = await page.context().browser().newPage(), bad = []; p4.on('pageerror', (e) => bad.push(e.message)); await p4.goto(new URL('stones.html', page.url()).href); await p4.waitForSelector('#stones[data-ready]', { timeout: 60000 });
    await p4.click('[data-piece=fire-furnace] .hear'); const plays = await p4.waitForFunction(() => Stones.on && Stones.on.src.length === 4, null, { timeout: 30000 }).then(() => true, () => false), els = await p4.evaluate(() => Stones.PIECES.map((q) => q[0])); await p4.close();
    const gone = [...els.flatMap((e) => ['-element', '-instrument', '-voices', '-machine'].map((k) => e + k + '.mp3')), ...ELEMENTS.flatMap((e) => ['', '-wake', '-great'].map((k) => e + k + '.mp3'))].filter((f) => !fs.existsSync(path.join(root, 'sounds/stones', f)));
    t.check('the page of the old stones opens and plays, and every piece is there with its layers', plays && els.length === 6 && !gone.length && !bad.length, JSON.stringify({ plays, gone, bad })); }

  /* the marks of what one is asked to do (Session 3977): every stage of every quest points somewhere, or is named in NONE as one that does not; the one followed leads; and with the settings off the world is clean, the compass not */
  { const o = await page.evaluate(async () => {
      const Q = await import('./src/game/quests.js'), M = await import('./src/game/questmarks.js'), C = G.S.c, F = G.S.w.flags, p = G.player, keep = { q: C.quests, f: C.follow, act: F.act, hour: G.S.w.hour, set: [G.settings.quests, G.settings.doors], nd: G.noDraw }, out = { lost: [], idle: [], n: 0 }; G.noDraw = true;
      if (G.zone !== 'vale') (await import('./src/game/play.js')).showZone('vale'); G.go(-32.3, 162.2, 0); G.run(5, 1 / 30);
      const W = G.WorldMarks, shown = (c) => [...document.querySelectorAll(c)].filter((e) => +e.style.opacity > 0.05).length;
      try {
        for (const act of [false, true]) { if (act) F.act = true; else delete F.act;
          for (const q in Q.QUESTS) for (const s of Object.keys(Q.QUESTS[q].stages).map(Number)) { if (s >= 100) continue; C.quests = { [q]: { s, n: 0 } }; const g = M.goals().find((x) => x.quest === q), ok = !!g && Number.isFinite(g.x) && Number.isFinite(g.z) && !!g.words && (g.on !== 'area' || g.r > 0); out.n++;
            if (M.NONE[q + ':' + s]) { if (g) out.idle.push(q + ':' + s); } else if (!ok) out.lost.push(q + ':' + s); } }
        if (keep.act) F.act = true; else delete F.act;
        C.quests = { moonwort: { s: 20, n: 0 }, first_blood: { s: 20, n: 0 } }; delete C.follow; out.lead = M.marks().filter((m) => m.main).map((m) => m.quest).join(); M.follow('moonwort'); out.chosen = M.marks().filter((m) => m.main).map((m) => m.quest).join(); M.follow(null);
        G.sky.hour = G.S.w.hour = 10; G.foes.forEach((f) => { if (!f.dead && f.zone === 'vale' && Math.hypot(f.pos.x + 32, f.pos.z - 162) < 60) f.dead = true; }); G.go(-32.3, 162.2, 0); const b = G.folk.find((f) => f.id === 'bram'); G.cam.yaw = p.yaw = Math.atan2(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
        G.settings.quests = G.settings.doors = true; G.run(60, 1 / 30); out.on = shown('.wmark'); G.go(-29.5, 131, 0); G.cam.yaw = p.yaw = Math.atan2(p.pos.x - b.pos.x, p.pos.z - b.pos.z); G.run(60, 1 / 30); out.doors = W.doors.length;
        G.settings.quests = G.settings.doors = false; G.run(30, 1 / 30); out.off = shown('.wmark') + shown('.wsign') + W.doors.length; out.compass = G.hud.marks().length;
      } finally { C.quests = keep.q; if (keep.f) C.follow = keep.f; else delete C.follow; if (keep.act) F.act = true; else delete F.act; [G.settings.quests, G.settings.doors] = keep.set; G.noDraw = keep.nd; G.hud.trackDirty = true; }
      return out; });
    t.check('every stage of every quest has a mark or is named as having none, the followed one leads, and the two settings clear the world and leave the compass', o.n > 60 && !o.lost.length && !o.idle.length && o.lead === 'first_blood' && o.chosen === 'moonwort' && o.on > 0 && o.doors > 0 && o.off === 0 && o.compass === 2, JSON.stringify(o)); }

  /* who has work for you, and what has been found (Session 4144): no quest without somebody known to give it or a word on why nobody does; the mark is there, and gone with the taking; no chest of the vale that no mark of a find is near */
  { const o = await page.evaluate(async () => {
      const Q = await import('./src/game/quests.js'), M = await import('./src/game/questmarks.js'), J = await import('./src/game/journal.js'), A = await import('./src/game/act-one-talk.js') /* (which brings the quests of Ironhaven’s people with it) */, St = await import('./src/game/state.js'), S = St.S, F = S.w.flags, out = { nobody: [], dead: [], bare: [], idle: [] }, kept = JSON.stringify([S.c, F, S.w.sigil]), nd = G.noDraw; G.noDraw = true;
      const T = { ...Q.TALK, ...G.sitters.PEOPLE }, says = new Set(); delete T.board; for (const id in T) for (const n of Object.values(T[id].nodes)) for (const fn of [n[2], ...(n[1] || []).map((a) => a[3])]) for (const q of G.questmarks.begins(fn)) says.add(q);
      const rows = Object.entries(M.GIVES).flatMap(([id, L]) => L.map((r) => [id, ...r])); for (const q in Q.QUESTS) if (!says.has(q) && !M.ALONE[q] && !rows.some((r) => r[1] === q)) out.nobody.push(q); for (const q in M.ALONE) if (!Q.QUESTS[q]) out.idle.push(q);
      try {
        for (const [id, q, line] of rows) { F.act = true; delete F.burned; F.ship = true; S.c.quests = {}; S.w.sigil = null; const t = A.talkFor(id) || G.sitters.talk(id) || Q.TALK[id], n = t && t.nodes[line]; try { if (n && n[2]) n[2](); else if (n) for (const m of Object.values(t.nodes)) for (const a of m[1] || []) if (a[1] === line && a[3]) a[3](); /* (begun by the answer that leads to the line) */ } catch (e) { out.dead.push(line + ': ' + e.message); } if (!Q.stage(q)) out.dead.push(id + ' ' + line + ' does not begin ' + q); }
        S.c.quests = { out_of_dark: { s: 100, n: 0 } }; S.c.met = {}; delete F.ship; G.sky.hour = S.w.hour = 10.5; if (G.zone !== 'vale') (await import('./src/game/play.js')).showZone('vale'); G.foes.forEach((f) => { if (f.zone === 'vale') f.dead = true; }); G.go(-37, 196, 0); const face = G.folk.find((f) => f.id === 'mira').pos, p = G.player; G.cam.yaw = p.yaw = Math.atan2(p.pos.x - face.x, p.pos.z - face.z); G.settings.quests = true; G.run(75, 1 / 30);
        const who = () => M.offers(M.marks()).map((m) => m.words).join(), seal = () => G.WorldMarks.news.filter((r) => r.a > 0.3).length; out.who = who(); out.seal = seal(); out.bram = M.marks().some((m) => m.words === 'Bram' && m.story); Q.setStage('moonwort', 10); out.taken = who(); G.run(30, 1 / 30); out.gone = seal();
        const near = (x, z, L, r) => L.some((f) => Math.hypot(f[0] - x, f[1] - z) < (r || f[2])); for (const c of G.chests.filter((q) => q.zone === 'vale').map((q) => q.def)) if (!J.LEFT[c.id] && !near(c.x, c.z, J.FINDS.vale.map((f) => [f[2], f[3]]), 60) && !near(c.x, c.z, G.valeNames)) out.bare.push(c.id);
        S.c.seen.places = {}; S.w.taken = {}; out.none = J.finds('vale').length; J.lookAbout('vale', -400, 205); S.w.taken['chest:mill'] = 1; out.found = J.finds('vale').map((f) => f.kind).sort().join();
      } finally { const [c, f, sig] = JSON.parse(kept); for (const k in S.c) delete S.c[k]; Object.assign(S.c, c); for (const k in F) delete F[k]; Object.assign(F, f); S.w.sigil = sig; G.noDraw = nd; G.hud.trackDirty = true; }
      return out; });
    t.check('every quest has somebody whose mark says so, or a word on why not (GIVES and ALONE, game/questmarks.js); the mark goes with the taking', !o.nobody.length && !o.dead.length && !o.idle.length && o.who === 'Mira' && o.seal === 1 && o.bram && o.taken === '' && o.gone === 0, JSON.stringify(o));
    t.check('every place of the vale with a chest has a mark for the map once it is found, or is named as left out (FINDS and LEFT, game/journal.js), and a save from before knows one by its opened chest', !o.bare.length && o.none === 0 && o.found === 'field,mill', o.bare.join(' ') + ' ' + o.found); }

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && start.errs.length === 0, errs.concat(start.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
