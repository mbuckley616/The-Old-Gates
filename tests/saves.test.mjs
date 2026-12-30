// A save keeps: both rows carry the number of their shape, a save from an older build is taken up, and a save this build
// cannot read is explained on the title and stays where it is. A new game is a character of its own beside whoever there is
// (Session 3598): yesterday's one save is the first character's, two characters are kept apart, and a write that fails leaves
// what was there.
import { open, suite } from './lib/kit.mjs';

const t = suite('saves'), game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
const ROWS = ['og2.save.c', 'og2.save.w', 'og2.save.kept.c', 'og2.save.kept.w'];
const plant = (rows) => page.evaluate(([keys, r]) => { for (const k of Object.keys(localStorage)) if (k.startsWith('og2.save')) localStorage.removeItem(k); keys.forEach((k, i) => { if (r[i] === null || r[i] === undefined) localStorage.removeItem(k); else localStorage.setItem(k, r[i]); }); }, [ROWS, rows]);
const stored = () => page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), ROWS);
// every row of the player's there is, and the rows of the one character that is not the first
const all = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('og2.save')).map((k) => [k, localStorage.getItem(k)])));
const other = async () => { const o = await all(), c = Object.keys(o).filter((k) => /^og2\.save\.k(?!ept\.)[0-9a-z]+\.c$/.test(k)); return c.length === 1 ? [o[c[0]], o[c[0].replace(/c$/, 'w')]] : [null, null, c.length]; };
// the title as it stands over whatever lies in the rows
const title = () => page.evaluate(() => {
  G.Panels.open('title');
  const lost = document.querySelector('.pn-title:not(.pn-jumps) .pn-tlost'), kept = document.querySelector('.pn-kept');
  const cont = [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue');
  return { said: lost.hidden ? '' : lost.textContent, cont: !cont.hidden, kept: kept.hidden ? '' : kept.textContent, who: cont.hidden ? '' : cont.dataset.who };
});
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// The first reload leaves a page still drawing its first frames, and on a runner's software GL it has taken 21 to over 30 s
// (the later ones 7 to 17). The kit's reload gives it Playwright's 30; this one gives it what the wait for the title has.
const reload = async () => { await page.reload({ timeout: 120000 }); await game.title(); };
try {
  await game.title();
  const v = await page.evaluate(() => G.Save.version);

  // ---- saves this build cannot read: each is explained, none is offered, none is touched
  const NEWER = ['{"v":99,"name":"From Tomorrow"}', '{"v":99,"day":4}', null, null];
  await plant(NEWER); const newer = await title();
  t.check('a save from a newer build is not offered, and the title says why', !newer.cont && /newer build/.test(newer.said) && /not been deleted/.test(newer.said) && newer.kept === 'Load' && same(await stored(), NEWER), JSON.stringify(newer));

  const DAMAGED = ['{"name":"Half a wor', '{"day":2}', null, null];
  await plant(DAMAGED); const damaged = await title();
  const HALF = ['{"name":"Alone"}', null, null, null];
  await plant(HALF); const half = await title();
  t.check('a damaged save and half a save each say what they are', !damaged.cont && /damaged/.test(damaged.said) && !half.cont && /Half/.test(half.said) && same(await stored(), HALF), JSON.stringify([damaged.said, half.said]));

  await plant([null, null, null, null]); const none = await title();
  t.check('with no save the title says nothing and offers none', !none.cont && !none.said && !none.kept, JSON.stringify(none));

  // ---- a new game beside a save that could not be read leaves it where it is, byte for byte
  await plant(NEWER);
  const begun = await page.evaluate(() => { G.Panels.open('title'); G.noDraw = true; document.querySelector('.pn-field').value = 'Second'; G.quick(); const s = G.Land.PLACES.spawn; G.go(s.x + 5, s.z - 16, 0); G.run(10, 1 / 30); const ok = G.Save.write(); return { ok, started: G.started, name: G.S.c.name, at: [Math.round(G.player.pos.x), Math.round(G.player.pos.z)] }; });
  const after = await stored(), mine = await other(), c1 = JSON.parse(mine[0] || '{}'), w1 = JSON.parse(mine[1] || '{}');
  t.check('a new game is a character of its own, and the unread save is untouched', begun.started && begun.ok && same(after, NEWER) && !!mine[0], JSON.stringify([...after, ...mine].map((s) => String(s || '').slice(0, 40))));
  t.check('a save carries the number of its shape in both rows', v.c >= 1 && v.w >= 1 && c1.v === v.c && w1.v === v.w && c1.name === 'Second', JSON.stringify({ v, c: c1.v, w: w1.v }));

  // ---- a save from an older build: the slice's rows had no number, held six skills (Evasion among them) and counted five
  // gains to a level (before Session 3165), and may name things this build no longer knows
  const oc = { ...c1, name: 'First', gold: 77 }, ow = { ...w1, day: 3 };
  delete oc.v; delete ow.v; delete ow.wrote; delete ow.challenge;   /* (and none before Session 3598 kept when it was written, or a challenge) */
  oc.skills = { blade: [22, 3], guard: [17, 0], evasion: [31, 5.5], athletics: [16, 1], arcana: [12, 0], speech: [15, 0] }; oc.ups = 3; delete oc.marks; delete oc.majors; delete oc.minors;
  oc.inv = [...oc.inv, ['relic_of_a_gone_build', 1]]; oc.equip = { ...oc.equip, charm: 'relic_of_a_gone_build' }; oc.quests = { ...oc.quests, a_gone_quest: { s: 10, n: 0 } };
  /* its journal, as every build before Session 3594 kept it: a day's number, an hour and the words */
  delete oc.seen; oc.journal = [{ day: 1, hour: 9.5, text: 'The first old entry.', quest: null }, { day: 2, hour: 14, text: 'The second.', quest: 'first_blood' }, { day: 3, hour: 8, text: 'The third.', quest: null }]; oc.met = { bram: true };
  const OLD = [JSON.stringify(oc), JSON.stringify(ow), null, null];
  await plant(OLD);
  await reload();
  const old = await title();
  const took = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true;
    [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue').click(); G.run(60, 1 / 30);
    const c = G.S.c, p = G.player;
    const out = { started: G.started, name: c.name, gold: c.gold, day: G.S.w.day, at: [Math.round(p.pos.x), Math.round(p.pos.z)], relic: c.inv.some((q) => q[0] === 'relic_of_a_gone_build'), charm: c.equip.charm, quest: 'a_gone_quest' in c.quests, sword: c.equip.weapon, errs: G.errs.slice(),
      step: G.S.w.challenge, live: G.Save.live, skills: JSON.parse(JSON.stringify(c.skills)), marks: c.marks, ups: 'ups' in c, majors: c.majors.length, minors: c.minors.length, laid: c.laid, grab: G.hud.grab.textContent, body: c.equip.body, bare: !c.equip.head && !c.equip.hands && !c.equip.legs, roll: p.rollCost };
    G.Panels.open('journal'); G.run(4, 1 / 30); G.Panels.close(); G.run(4, 1 / 30); out.wrote = G.Save.write(); out.errs2 = G.errs.slice(); return out;
  });
  const dated = await page.evaluate(async () => {
    const C = await import('/src/game/calendar.js'), J = await import('/src/game/journal.js');
    return { days: [1, 28, 29, 336, 337].map((d) => C.dateFull(d)), back: [1, 28, 29, 336, 337, 900].every((d) => { const q = C.dateOf(d); return C.dayOf(q.year, q.month, q.date) === d; }), old: J.days().filter((d) => d.day < 4).map((d) => C.dayName(d.day) + ': ' + d.rows.filter((r) => r.e && /old entry|second|third/.test(r.e.text)).map((r) => r.e.text).join(' ')), bram: J.index().some((r) => r.id === 'p:bram') };
  });
  t.check('a day has one date for good, and an old save’s entries stand under theirs', dated.back && dated.days.join('; ') === 'Hearthday, the 1st of Reaping, in the 27th year of the Peace; Guestday, the 28th of Reaping, in the 27th year of the Peace; Hearthday, the 1st of Leaffall, in the 27th year of the Peace; Guestday, the 28th of Highsun, in the 28th year of the Peace; Hearthday, the 1st of Reaping, in the 28th year of the Peace' && dated.old.join(' | ') === 'Beastday: The third. | Stoneday: The second. | Hearthday: The first old entry.' && dated.bram, JSON.stringify(dated));
  const lifted = (await stored()).slice(0, 2).map((s) => JSON.parse(s).v);
  t.check('a save from an older build is offered and taken up where it was left, in what it wore and with nothing on head, hands or legs', old.cont && !old.said && old.who === 'First, Beastday 3 Reaping' && took.live === '' && took.step === 2 && took.started && took.name === 'First' && took.gold === 77 && took.day === 3 && Math.abs(took.at[0] - begun.at[0]) < 3 && Math.abs(took.at[1] - begun.at[1]) < 3 && took.sword === 'rusty_sword' && took.laid === 'sword' && took.grab === 'Click to take up the sword' && took.body === 'travel_clothes' && took.bare && took.roll === 12.75, JSON.stringify(took));
  const k = took.skills || {};
  t.check('its six skills are carried into the book’s list, Evasion into Acrobatics', k.acrobatics && k.acrobatics[0] === 31 && k.acrobatics[1] === 5.5 && !('evasion' in k) && k.blade[0] === 22 && k.blade[1] === 3 && k.arcana[0] === 12
    && ['blunt', 'bow', 'hand', 'armour', 'alchemy', 'sneak'].every((id) => k[id] && k[id][0] === 10) && Object.keys(k).length === 12 /* Alchemy is the eleventh: Session 3461; Sneak the twelfth: 3605 */ && took.marks === 6 && !took.ups && took.majors === 5 && took.minors === 7, JSON.stringify({ skills: took.skills, marks: took.marks }));
  t.check('what this build no longer knows is left out, and the save is written in the new shape', !took.relic && took.charm === null && !took.quest && took.wrote && lifted[0] === v.c && lifted[1] === v.w && took.errs2.length === 0, JSON.stringify({ lifted, errs: took.errs2 }));

  // ---- two characters: a new game writes its own rows and none of the first's; the register shows both; each comes back as it was
  const FIRST = (await stored()).slice(0, 2);
  const second = await page.evaluate(() => { G.emit('newGame', 'Second'); G.run(4, 1 / 30); document.querySelector('.intro')?.click(); G.run(120, 1 / 30); return { ok: G.Save.write(), name: G.S.c.name }; });
  const two = await stored(), hers = await other();
  await page.evaluate(([c, w]) => { localStorage.setItem('og2.save.kept.c', c); localStorage.setItem('og2.save.kept.w', w); }, [FIRST[0].replace('"name":"First"', '"name":"Aside"'), FIRST[1]]);
  await reload();
  const both = await title();
  const back = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true; document.querySelector('.pn-kept').click(); const R = G.Panels.register, o = { open: G.Panels.current, who: [...document.querySelectorAll('.pn-rgman b')].map((e) => e.textContent).join(), first: R.state.name };
    [...document.querySelectorAll('.pn-rgman')].find((e) => e.textContent.startsWith('First')).click(); R.press('load'); G.run(60, 1 / 30);
    return { ...o, started: G.started, name: G.S.c.name, gold: G.S.c.gold, live: G.Save.live, errs: G.errs.length };
  });
  t.check('a new game leaves the first character’s rows as they were, and what a new game once set aside is one more character on the page of saves', second.ok && second.name === 'Second' && same(two.slice(0, 2), FIRST) && !!hers[0] && both.cont && both.who.startsWith('Second, ') && back.open === 'register' && back.first === 'Second' && back.who === 'Second,First,Aside', JSON.stringify({ both, back }));
  t.check('the first is taken up from it whole, and the second’s rows are as they were', back.started && back.name === 'First' && back.gold === 77 && back.live === '' && same((await other()).slice(0, 2), hers.slice(0, 2)) && !back.errs, JSON.stringify(back));

  // ---- a write that fails (the storage full; nothing allowed at all) says so, and leaves what was there; and a second window
  const failed = await page.evaluate(() => {
    const set = Storage.prototype.setItem, rows = () => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith('og2.save')).sort().map((k) => [k, localStorage.getItem(k)])), said = [], o = {};
    G.on('note', (s) => said.push(s)); G.Save.write(); const was = rows(); G.S.c.gold = 78;
    /* the world's row is the second of the two and will not go in: the first is put back */
    Storage.prototype.setItem = function (k, v) { if (/\.w$/.test(k) && v.length > 100) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
    o.full = [G.Save.write(), G.Save.make(''), rows() === was, /no room/.test(G.Save.trouble), said.filter((s) => /no room/.test(s)).length].join();
    Storage.prototype.setItem = () => { throw new DOMException('no', 'SecurityError'); }; o.shut = [G.Save.write(), rows() === was].join();
    Storage.prototype.setItem = set; o.after = [G.Save.write(), JSON.parse(localStorage.getItem('og2.save.c')).gold].join();
    /* and where another window has written the same character since, neither is written over */
    const w = JSON.parse(localStorage.getItem('og2.save.w')); w.day = 9; localStorage.setItem('og2.save.w', JSON.stringify(w)); o.two = [G.Save.write(), JSON.parse(localStorage.getItem('og2.save.w')).day, G.Save.live !== '', /another window/.test(said[said.length - 1])].join();
    return o;
  });
  t.check('a save that cannot be written says why, once, and leaves the last one whole, both rows of it; the next that can be is; and two windows on one character write over neither', failed.full === 'false,,true,true,1' && failed.shut === 'false,true' && failed.after === 'true,78' && failed.two === 'true,9,true,true', JSON.stringify(failed));

  // ---- the challenge (Michael's B on #208): the five steps, in the one place every blow goes through, and kept with the world
  const steps = await page.evaluate(async () => {
    const { strike } = await import('/src/game/combat.js'), C = await import('/src/game/challenge.js'), F = await import('/src/actors/foes.js'), o = [], p = G.player; F.spawnFoes(); const f = G.foes.find((q) => q.kind === 'wolf') || G.foes[0];
    /* (a blow teaches the hand that makes it, so each is made at the same strength; one is struck first so that none is from hiding) */
    const strong = p.power, hit = (a, b) => { a.power = 1; b.hp = 1e6; b.post = 0; b.iframe = 0; b.block = false; b.mode = 'move'; strike(a, b, { dmg: 400, post: 0, shot: true, word: true }, { n: 1 }, b.pos.clone()); return 1e6 - b.hp; };
    hit(p, f); for (let n = 0; n < 5; n++) { C.setChallenge(n); o.push([hit(p, f), hit(f, p)]); }
    G.Save.write(); const kept = JSON.parse(localStorage.getItem(G.Save.newest().key + '.w')).challenge; p.hp = p.hpMax; p.power = strong;
    /* and the two harms with no blow in them: venom in the blood, an enemy's; and what a lit school leaves on one, yours */
    const { Venom } = await import('/src/game/venom.js'), { Schools } = await import('/src/game/schools.js'), lone = [];
    for (let n = 0; n < 5; n++) { C.setChallenge(n); G.S.c.poison = 9; p.hp = 90; G.control = true; Venom.update(1); f.hp = 1e6; Schools.sear(f, 20); lone.push([+(90 - p.hp).toFixed(2), 1e6 - f.hp].join(':')); }
    G.S.c.poison = 0; C.setChallenge(2); p.hp = p.hpMax;
    return { yours: o.map((q) => +(q[0] / o[2][0]).toFixed(2)), theirs: o.map((q) => +(q[1] / o[2][1]).toFixed(2)), kept, lone: lone.join() };
  });
  t.check('the challenge’s five steps change what a blow takes, yours and theirs, by his numbers, and venom and a school’s burn with it, and the step is kept with the world', steps.yours.join() === '2,1.5,1,0.75,0.5' && steps.theirs.join() === '0.5,0.75,1,1.5,2' && steps.kept === 4 && steps.lone === '1:40,1.5:30,2:20,3:15,4:10', JSON.stringify(steps));

  /* who one can be (Session 4102): a save from before it is a man of the Gatelands, drawn as he was; each people has its one gift and no other, small; no blow, reach or health differs
     among the six; and nothing can be bought and sold back for more, at any Speech */
  const six = await page.evaluate(async () => {
    const { price, coldPace, PEOPLES, usualOf, setLooks, ITEMS, recalc } = await import('/src/game/state.js'), S = G.S, p = G.player, out = {}, was = JSON.stringify(S.c.look), sp = S.c.skills.speech[0];
    const row = () => { G.Save.write(); return G.Save.newest(); }, k = row(), c = JSON.parse(localStorage.getItem(k.key + '.c')); delete c.look.sex; delete c.look.people; localStorage.setItem(k.key + '.c', JSON.stringify(c)); G.Save.read(); out.tell = G.Save.unborn; recalc(true);
    const spec = JSON.stringify(p.look); out.old = [S.c.look.sex, S.c.look.people, p.scale, p.look.woman === undefined, p.look.mass === undefined].join(); setLooks({ sex: 'man', people: 'gate' }); recalc(true); out.same = JSON.stringify(p.look) === spec;
    out.six = {}; const flat = new Set(); out.loop = 0; for (const people in PEOPLES) for (const sex of ['man', 'woman']) { setLooks(usualOf(people, sex)); recalc(true); S.c.skills.speech[0] = 0; out.six[people + ':' + sex] = [+p.mpAttr.toFixed(3), coldPace(), +coldPace(0.2).toFixed(3), price('steel_sword'), price('steel_sword', true)].join(); flat.add([p.hpMax, p.stamMax, p.mpMax, p.power, p.reachK, p.armor, p.radius].join()); S.c.skills.speech[0] = 100; for (const id in ITEMS) if (ITEMS[id].value > 1 && price(id, true) > price(id)) out.loop++; }
    out.flat = flat.size; S.c.skills.speech[0] = sp; setLooks(JSON.parse(was)); recalc(true); G.Save.write(); G.Save.read(); out.tell += ',' + G.Save.unborn; return out;
  });
  t.check('who one can be: a save from before it is the man of the Gatelands he was, and is told of his gift once; each people has its one small gift; no blow, reach or health differs; and nothing sells for more than it costs', six.old === 'man,gate,1,true,true' && six.tell === 'true,false' && six.same && six.flat === 1 && six.loop === 0 && ['gate', 'mark', 'coast'].every((k) => six.six[k + ':man'] === six.six[k + ':woman']), JSON.stringify(six));

  // ---- a save that reads and then breaks the build: the title comes back and says so, and the rows are as they were
  const bad = { ...oc, inv: c1.inv, equip: c1.equip, quests: {}, skills: { blade: null } };
  const BROKEN = [JSON.stringify(bad), JSON.stringify(ow), null, null];
  await plant(BROKEN);
  await reload();
  await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue').click(); G.run(4, 1 / 30); });
  await page.waitForTimeout(1700);
  const broke = await page.evaluate(() => {
    G.run(4, 1 / 30);
    const lost = document.querySelector('.pn-title:not(.pn-jumps) .pn-tlost');
    return { panel: G.Panels.current, started: G.started, said: lost.hidden ? '' : lost.textContent, errs: G.errs.slice() };
  });
  t.check('a save that breaks the build as it loads is said to, and is left where it was', broke.panel === 'title' && !broke.started && /stumbled/.test(broke.said) && broke.errs.length === 1 && /stood up/.test(broke.errs[0]) && same(await stored(), BROKEN), JSON.stringify(broke).slice(0, 300));
  const anew = await page.evaluate(() => { G.errs.length = 0; G.quick(); return { started: G.started, hp: G.player.hp, errs: G.errs.slice() }; });
  t.check('and a new game still begins after it', anew.started && anew.hp === 100 && anew.errs.length === 0 && same(await stored(), BROKEN), JSON.stringify(anew));

  // ---- the character you make (backlog 1.1): what the sheet chose is what wakes, and what comes back from a save
  const who = () => { const c = G.S.c; return { name: c.name, laid: c.laid, majors: c.majors.join(), minors: c.minors.join(), weapon: c.equip.weapon, arcana: c.skills.arcana[0], speech: c.skills.speech[0], staff: c.inv.some((q) => q[0] === 'old_staff'), sword: c.inv.some((q) => q[0] === 'rusty_sword'), grab: G.hud.grab.textContent, head: c.equip.head, legs: c.equip.legs, hands: c.equip.hands || null, stops: +G.player.armor.toFixed(4), roll: +G.player.rollCost.toFixed(2), helm: G.player.look.helm, greaves: !!G.player.look.greaves }; };
  await plant([null, null, null, null]);   /* (the rows empty: the one made is the first character) */
  const made = await page.evaluate(async (who) => {
    /* what the bow's choice lays on you, read from a character made so and then left: the sheet makes the staff's below */
    const St = await import('/src/game/state.js'); St.newGame({ laid: 'bow', majors: St.majorsFor('bow') });
    const b = G.S.c, bow = { weapon: b.equip.weapon, arrows: St.count('arrow'), harm: St.ITEMS[b.equip.weapon].dmg, less: St.ITEMS[b.equip.weapon].dmg < St.ITEMS.hunting_bow.dmg, major: b.majors.includes('bow') && !b.majors.includes('blade') }; G.run(2, 1 / 30); bow.grab = G.hud.grab.textContent;
    /* and the wand's, the fourth thing (his A of 15 Dec 2026): the Old Wand, Arcana in Blade's place, and its own first words */
    St.newGame({ laid: 'wand', majors: St.majorsFor('wand') }); const w = G.S.c, wand = { weapon: w.equip.weapon, has: St.count('old_wand'), major: w.majors.includes('arcana') && !w.majors.includes('blade') }; G.run(2, 1 / 30); wand.grab = G.hud.grab.textContent;
    /* and what its waker writes first ("The healer's", his answer of 15 Dec 2026) */
    wand.woke = (await import('/src/game/quests.js')).QUESTS.out_of_dark.stages[10].log().includes('with a wand laid along my arm like a healer’s and no memory');
    /* (the sheet is no longer what New Game opens, his A of 16 Dec 2026: it is opened here by name, and the title's own way is the check below) */
    G.Panels.open('make'); const sheet = G.Panels.current;
    wand.rows = [...document.querySelectorAll('.pn-mlaid .pn-jname')].map((e) => e.textContent).join('|');
    document.querySelector('.pn-mlaid [data-id="staff"]').click();
    for (const k of ['speech', 'armour']) document.querySelector('.pn-mskills [data-id="' + k + '"]').click();
    document.querySelector('.pn-field').value = 'Made'; document.querySelector('.pn-make .pn-begin').click();
    G.run(4, 1 / 30); document.querySelector('.intro')?.click(); G.run(120, 1 / 30);
    /* a helm and greaves put on before the save is written (backlog 1.12): what is worn on head and legs is in the save */
    for (const id of ['kettle_hat', 'leather_greaves']) { St.give(id, 1, true); St.equip(id); }
    /* the rest (Session 3459; game/rest.js): a wayshrine rested at is found and lit; travel from it to an inn found puts you in its bed, for its price, later by the road's length; and the save is written with you abed */
    St.earn(10, true); const p = G.player, ch = G.built.chamber;
    /* a wayshrine of the world's (Session 3487; world/wayshrines.js): the old windmill's is dark until rested at, and then lit */
    const lamp = (id) => G.scene.getObjectByName('rest:shrine:' + id), way = { dark: !lamp('mill').visible }; G.rest.begin('shrine:mill'); G.run(30, 1 / 30);
    way.seated = G.rest.on && G.rest.id === 'shrine:mill' && p.restKind === 'sit' && Math.hypot(p.pos.x + 119, p.pos.z - 295) < 2; way.lit = lamp('mill').visible && !lamp('falls').visible; G.rest.stop(); G.run(10, 1 / 30);
    p.hp = 30; p.flasks = 0; G.rest.begin('crypt'); G.run(30, 1 / 30);
    const rest = { seated: G.rest.on && p.mode === 'rest' && p.restKind === 'sit', whole: p.hp === p.hpMax && p.flasks === p.flaskMax, lit: G.built.restLights.crypt.visible, nowhere: !G.rest.travelTo('inn') };
    St.foundRest('inn'); const h0 = G.sky.hour, g0 = G.S.c.gold; rest.went = G.rest.travelTo('inn'); G.run(60, 1 / 30);
    rest.abed = G.rest.on && G.rest.id === 'inn' && p.restKind === 'lie' && Math.hypot(p.pos.x - ch.bed.x, p.pos.z - ch.bed.z) < 1.3; rest.clock = +(G.sky.hour - h0).toFixed(2); rest.paid = g0 - G.S.c.gold; rest.well = (G.S.c.rested || {}).k;
    return { sheet, bow, wand, rest, way, started: G.started, wrote: G.Save.write(), errs: G.errs.slice(), ...new Function('return (' + who + ')()')() };
  }, String(who));
  await reload(); await title();
  const again = await page.evaluate(async (who) => {
    G.manual = true; G.testing = true; G.noDraw = true;
    [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue').click(); G.run(60, 1 / 30);
    const p = G.player, ch = G.built.chamber, c = G.S.c;
    const rest = { found: Object.keys(c.found).sort().join(), lit: G.built.restLights.crypt.visible, well: (c.rested || {}).k, wakes: G.S.w.restAt, afoot: !G.rest.on && p.mode === 'move' && G.control && Math.hypot(p.pos.x - ch.side.x, p.pos.z - ch.side.z) < 0.6 };
    const lamp = (id) => G.scene.getObjectByName('rest:shrine:' + id), way = { found: !!c.found['shrine:mill'], lit: lamp('mill').visible, dark: !lamp('falls').visible && !lamp('hamlet').visible };   /* (Session 3487) */
    const out = { started: G.started, rest, way, ...new Function('return (' + who + ')()')() };
    /* a save keeps its height (Session 3497): one saved upstairs is taken up upstairs, on the chamber's floor and falling nowhere; the same save with no height in it, as every save before this was, is taken up as it always was, on the floor below; and one who dies wakes beside the bed last rested in */
    { const P = await import('/src/game/play.js'), w = G.S.w, y = w.y, f = (v) => +v.toFixed(2);
      out.up = { kept: f(y), at: f(p.pos.y), side: f(ch.side.y), grounded: p.grounded };
      w.y = null; localStorage.setItem('og2.save.w', JSON.stringify(w)); P.continueGame(); G.run(20, 1 / 30); out.old = f(p.pos.y);
      w.y = y; localStorage.setItem('og2.save.w', JSON.stringify(w)); P.continueGame(); G.run(20, 1 / 30); out.back = f(p.pos.y);
      G.go(120, 20); G.run(5, 1 / 30); p.hp = 0; p.dead = true; p.deadT = 5; G.run(2, 1 / 30); P.respawn(); }
    return out;
  }, String(who));
  const woke = await page.evaluate(() => { const p = G.player, ch = G.built.chamber; G.run(150, 1 / 30); return { alive: !p.dead && G.control, beside: Math.hypot(p.pos.x - ch.side.x, p.pos.z - ch.side.z) < 0.3, y: +p.pos.y.toFixed(2), side: +ch.side.y.toFixed(2), kept: +(G.S.w.y ?? -99).toFixed(2), errs: G.errs.length }; });
  t.check('a save keeps its height: one saved upstairs at the inn is taken up on the chamber’s floor, standing; the same save with no height in it, as every save before this was, is taken up as it always was, on the floor below; and one who dies wakes beside the bed last rested in, at its height',
    Math.abs(again.up.kept - again.up.side) < 0.05 && Math.abs(again.up.at - again.up.side) < 0.05 && again.up.grounded && again.old < again.up.side - 2 && Math.abs(again.back - again.up.side) < 0.05
    && woke.alive && woke.beside && Math.abs(woke.y - woke.side) < 0.05 && Math.abs(woke.kept - woke.side) < 0.05 && !woke.errs, JSON.stringify({ up: again.up, old: again.old, back: again.back, woke }));
  /* the one beside you, told to wait (Session 3769; actors/ally.js): kept in the world's row, he is taken up from the save where he was left, stays there while you are a long way off, comes when he is told, and a rest brings one left waiting */
  const waits = await page.evaluate(async () => {
    const P = await import('/src/game/play.js'), St = await import('/src/game/state.js'), p = G.player, row = JSON.stringify([G.S.c.beside, G.S.w.waits]), s = G.Land.PLACES.spawn, out = { none: row === '[null,null]' && !G.ally };
    const ask = () => { const a = G.ally; G.go(a.pos.x + 1.4, a.pos.z + 0.6, 0); G.run(4, 1 / 30); p.yaw = p.yawTo(a); G.run(2, 1 / 30); return G.prompt && G.prompt.label; };
    G.go(s.x + 5, s.z - 16, 0); G.beside('soldier'); G.run(30, 1 / 30); out.first = ask(); G.tap('interact'); G.run(4, 1 / 30); const w = G.S.w.waits; out.told = !!w && w.who === 'soldier' && w.zone === 'vale';
    G.go(s.x + 65, s.z + 30, 0); G.run(20, 1 / 30); G.Save.write(); St.setWait(null); St.setBeside(null); G.run(2, 1 / 30); out.gone = !G.ally;
    P.continueGame(); G.run(60, 1 / 30); const a = G.ally, off = () => +Math.hypot(a.pos.x - w.x, a.pos.z - w.z).toFixed(1); out.still = !!a && !!a.waiting && off() < 1 && a.dist(p) > 40;
    out.then = ask(); G.tap('interact'); G.run(4, 1 / 30); G.hold('forward', true); G.run(150, 1 / 30); G.hold('forward', false); G.run(30, 1 / 30); out.came = G.S.w.waits === null && off() > 4 && a.dist(p) < 6;
    a.bid(p); G.go(s.x + 65, s.z + 30, 0); G.run(10, 1 / 30); out.left = a.dist(p) > 20; P.restNow('crypt'); G.run(60, 1 / 30); out.rest = G.S.w.waits === null && G.ally.zone === G.zone && G.ally.dist(p) < 12;
    St.setBeside(null); G.run(2, 1 / 30); out.errs = G.errs.length; return out;
  });
  t.check('one who walks beside you is told to wait and waits: he is where he was left when the save is taken up again, a long way off or not, comes when he is told to, and is with you again after a rest',
    waits.none && waits.first === 'Wait here' && waits.told && waits.gone && waits.still && waits.then === 'Come with me' && waits.came && waits.left && waits.rest && !waits.errs, JSON.stringify(waits));
  /* a move earned at a place of its own (Session 3809; game/earned.js): with none there is nothing of the schools in the game; the stone is cold until it may wake and then gives the move once; it and what was chosen for the action come back from the save */
  const moved = await page.evaluate(async () => {
    const { MOVES } = await import('/src/game/moves.js'), E = await import('/src/game/earned.js'), P = await import('/src/game/play.js'), St = await import('/src/game/state.js'), p = G.player, s = G.Land.PLACES.spawn, out = { none: !G.schools && G.S.c.moves.length === 0 }; let wake = false; St.learn('swift');
    G.go(s.x + 5, s.z - 16, 0); G.run(5, 1 / 30); const st = E.earnStone({ id: 'stone:test', zone: 'vale', x: p.pos.x, z: p.pos.z - 1.6, move: 'uisce:sprint', when: () => wake }); G.run(4, 1 / 30);
    out.cold = G.prompt && G.prompt.label === 'Touch the stone' && !st.touch() && !G.schools; wake = true; out.gave = st.touch() && !st.touch(); G.run(4, 1 / 30); const w = () => G.schools && G.schools.way('sprint');
    out.on = w(); out.basics = [p.castCost(MOVES.dart), p.tires(MOVES.dart)].join(); E.setMove('sprint', 'gaoth'); G.schools.renew(true); G.run(2, 1 / 30); out.wind = w() + p.canSwift; E.setMove('sprint', 'uisce'); out.not = E.setMove('dodge', 'uisce') || E.earnMove('uisce:swim');
    G.Save.write(); St.newGame(); St.recalc(); G.run(2, 1 / 30); out.gone = !G.schools; P.continueGame(); G.run(10, 1 / 30); out.back = [G.S.c.moves.join(), w(), !!G.S.c.swift, E.hasMove('uisce', 'sprint')].join(' '); out.errs = G.errs.length; return out;
  });
  t.check('a move is earned at its stone, cold until it may wake, and it and what was chosen for the action survive the save; with none earned there is nothing of the schools', moved.none && moved.cold && moved.gave && moved.on === 'uisce' && moved.basics === '0,9' && moved.wind === 'gaothtrue' && !moved.not && moved.gone && moved.back === 'uisce:sprint uisce true true' && !moved.errs, JSON.stringify(moved));
  t.check('a wayshrine of the vale’s is dark until rested at, and the one found is found and lit after a reload, the others still dark',
    made.way.dark && made.way.seated && made.way.lit && again.way.found && again.way.lit && again.way.dark, JSON.stringify({ made: made.way, again: again.way }));
  t.check('a wayshrine rested at is found and lit, and travel goes only to what is found: to the inn’s bed, for its price, later by the road’s length; what was found, the better rest and where you wake come back from the save, and one saved abed is taken up on their feet where they would have stood',
    made.rest.seated && made.rest.whole && made.rest.lit && made.rest.nowhere && made.rest.went && made.rest.abed && made.rest.clock > 0.3 && made.rest.clock < 0.5 && made.rest.paid === 5 && made.rest.well === 'bed'
    && again.rest.found === 'crypt,inn,shrine:mill' && again.rest.lit && again.rest.well === 'bed' && again.rest.wakes === 'inn' && again.rest.afoot, JSON.stringify({ made: made.rest, again: again.rest }));
  t.check('a character made on the sheet wakes with what was chosen, and comes back from a save as it was made, a helm and greaves put on still worn and still counted; the bow laid on you is the worn one, weaker than Bram’s, with twenty arrows; a wand is the fourth thing on the sheet and lays the Old Wand on you; the words that take the mouse name what was laid on you',
    made.wand.weapon === 'old_wand' && made.wand.has === 1 && made.wand.major && made.wand.grab === 'Click to take up the wand' && made.wand.woke && made.wand.rows === 'A sword|A bow and twenty arrows|An old staff|A wand'
    && made.bow.weapon === 'worn_bow' && made.bow.arrows === 20 && made.bow.less && made.bow.major && made.bow.grab === 'Click to take up the bow' && made.grab === 'Click to take up the staff' && made.sheet === 'make' && made.started && made.wrote && made.errs.length === 0 && made.name === 'Made' && made.laid === 'staff' && made.weapon === 'old_staff' && made.staff && !made.sword
    && made.majors === 'guard,athletics,acrobatics,armour,arcana' && made.minors === 'blade,blunt,bow,hand,sneak,alchemy,speech' && made.arcana === 15 && made.speech === 10
    && made.head === 'kettle_hat' && made.legs === 'leather_greaves' && made.hands === null && made.helm === 'kettle' && made.greaves && made.roll === 18.7
    && again.started && ['name', 'laid', 'majors', 'minors', 'weapon', 'arcana', 'speech', 'staff', 'sword', 'grab', 'head', 'legs', 'hands', 'stops', 'roll', 'helm', 'greaves'].every((k) => again[k] === made[k]), JSON.stringify({ made, again }));

  /* New Game is the glass (Session 3280; his A of 16 Dec 2026). The telling in the rows is not touched while the glass
     hangs, and is there beside it, untouched, when the one made there wakes: on the hill, for one who skipped */
  await reload(); await title();
  const glass = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true; const rows = () => [localStorage.getItem('og2.save.c'), localStorage.getItem('og2.save.w')].join('#'), was = rows(), p = G.player;
    [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'New Game').click(); G.run(120, 1 / 30);
    const out = { on: [G.Panels.current, G.started, !!G.opening, G.opening && G.opening.stage, p.pos.y - G.Land.heightAt(p.pos.x, p.pos.z) > 60, G.S.c.equip.weapon].join(), wrote: G.Save.write(), kept: rows() === was };
    G.hold('lock', true); G.run(60, 1 / 30); G.hold('lock', false); /* (the line on black stands seven seconds now, Session 3372) */ G.run(360, 1 / 30);
    out.woke = [!!G.opening, G.zone, G.control, G.S.c.name, G.S.c.equip.weapon, G.Save.write(), rows() === was, G.Save.register().length].join(); out.errs = G.errs.length;
    return out;
  });
  t.check('New Game begins on the glass with nothing in the hand, and the telling in the rows is untouched while it hangs; skipped, the one made there wakes on the hill, and the old telling is untouched beside it',
    glass.on === ',true,true,look,true,' && !glass.wrote && glass.kept && glass.woke === 'false,vale,true,Wanderer,rusty_sword,true,true,2' && glass.errs === 0, JSON.stringify(glass));

  /* One region is loaded at a time (backlog 4.1; Session 3331), and the way between two is walked (Session 3332): west
     out of the vale by its road's pass, and back, standing after it where you stood before it (Session 3333). The save's world row says which you stand in, and the telling is
     taken up there; a region's own buildings, chests and enemies are made when it is first loaded and are the only
     ones there (Session 3334); one who dies out there wakes where they last rested, in the vale; and the vale that is loaded
     again is the land it was, to the bit, with the same trees and nothing solid added */
  const LAND = `(() => { const fnv = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }, by = (f) => new Uint8Array(f.buffer, f.byteOffset, f.byteLength);
    return [fnv(by(G.Land.heightGrid())), fnv(G.Land.maskB), fnv(G.Land.maskCanvas.getContext('2d').getImageData(0, 0, 2048, 2048).data), G.flora.trees.length, G.flora.rockList.length, G.Zones[G.region].n].join(); })()`;
  const away = await page.evaluate(async (LAND) => {
    const p = G.player, out = { vale: eval(LAND) };
    const walk = (to, x, z, yaw) => { G.go(x, z, yaw); G.hold('forward', true); let n = 0, y = 0; while (G.region !== to && n++ < 600) { y = p.pos.y; G.run(1, 1 / 30); } const step = Math.abs(p.pos.y - y) < 0.6; G.run(75, 1 / 30); G.hold('forward', false); return [G.region, G.zone, Math.round(p.pos.x / 50), Math.round(p.pos.z / 50), G.control, p.grounded, step].join(); };
    out.west = walk('deepwood', -1000, 31, Math.PI / 2); out.east = walk('vale', 1000, 361, -Math.PI / 2); out.again = walk('deepwood', -1000, 31, Math.PI / 2);
    /* its places have their own names and its enemies its own tier (Session 3342) */
    G.go(-30, -200, 0); G.run(40, 1 / 30); out.named = [G.hud.lastPlace, G.foes.map((f) => f.tier).join('')].join(); out.rows = G.Land.region().foes.length;   /* the rows of its own table: the least there can be (Session 3483) */
    /* an edge that is no way: the wind off it holds a walker short of it (Session 3335) */
    G.go(600, 934, Math.PI); G.hold('forward', true); G.run(300, 1 / 30); G.hold('forward', false); out.edge = [p.pos.z > 960, p.pos.z < 990, !!p.blow].join();
    G.go(700, 393, 1); G.run(30, 1 / 30);
    out.there = [G.region, G.zone, p.grounded, Math.abs(p.pos.y - G.Land.heightAt(p.pos.x, p.pos.z)) < 0.2, G.built.group.visible, G.terrain.group.visible, G.foes.length > 0 && G.foes.every((f) => f.zone === 'deepwood' || f.zone === 'gate2' /* the lesser gate, the Deepwood's own room (Session 3437) */), G.builtOf.deepwood.group.visible, G.chests.filter((c) => c.zone === 'deepwood' && c.group.visible).length === G.builtOf.deepwood.chests.filter((d) => !d.zone).length /* every chest the region itself built, and no other: the count keeps itself when a place adds one (Session 3483) */, eval(LAND) !== out.vale].join();
    out.foes = G.foes.length; out.wrote = G.Save.write(); out.row = JSON.parse(localStorage.getItem(G.Save.newest().key + '.w')).zone; out.errs = G.errs.length;
    return out;
  }, LAND);
  await reload(); await title();
  const home = await page.evaluate(([LAND, FOES]) => {
    G.manual = true; G.testing = true; G.noDraw = true; const p = G.player, out = {};
    [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue').click(); G.run(60, 1 / 30);
    out.cont = [G.started, G.region, G.zone, Math.round(p.pos.x), Math.round(p.pos.z), p.grounded, G.built.group.visible, (G.foes.length === FOES) /* as many enemies as stood there when the save was made, however many that is (Session 3483: it was a count, 140, that every new enemy broke) */ + ':' + (G.chests.filter((c) => c.zone === 'deepwood').length === G.builtOf.deepwood.chests.filter((d) => !d.zone).length)].join();
    p.hp = 1; p.onDie(null, 0, 0); G.run(100, 1 / 30); document.querySelector('.pn-death .pn-link').click(); G.run(90, 1 / 30);
    out.woke = [p.dead, G.region, G.zone, G.built.group.visible, p.grounded, G.builtOf.deepwood.group.visible, G.foes.length > 10 && !G.foes.some((f) => f.zone === 'deepwood')].join(); out.vale = eval(LAND); out.errs = G.errs.length;
    return out;
  }, [LAND, away.foes]);
  t.check('the way between two regions is walked, out by the pass and back, and the ground is as high on the far side of it as on the near; the second region has its own enemies and chest and none of the vale’s; a place of its own is named and its enemies are of its own tier; at an edge with no way out the wind holds a walker short of it; a save made there is taken up there with them; one who dies there wakes in the vale; and the vale loaded again is the land it was, to the bit',
    away.west === 'deepwood,deepwood,20,7,true,true,true' && away.east === 'vale,vale,-20,1,true,true,true' && away.again === away.west && away.there === 'deepwood,deepwood,true,true,false,true,true,true,true,true' /* its chests are all there, however many it has built (Session 3483: it was a count, ten, that every new chest broke); the west nest's chest (Session 3449); before it, one more chest since the crag's (Session 3395), and the troll's hoard (Session 3436) */ && /^An Dearg,[23]+$/.test(away.named) && away.named.length - 9 >= away.rows && away.foes >= away.rows /* its enemies are all of its own tiers, 2 and 3, and there are at least the rows of its own table and its packs besides: not the string of every one of them, which every new enemy broke (Session 3483) */ && away.edge === 'true,true,true' && away.wrote && away.row === 'deepwood' && away.errs === 0
    && home.cont === 'true,deepwood,deepwood,700,393,true,false,true:true' /* (its chests all there, not a count of them: Session 3483) the eight spiders and their chest (Session 3449); before them, the troll and its hoard (Session 3436), and nine more bodies: the lesser gate's (Session 3437) */ && home.woke === 'false,vale,vale,true,true,false,true' && home.vale === away.vale && home.errs === 0, JSON.stringify({ away, home }));

  /* the map is of the region you are in, and its page turns to the others you have set foot in (Session 3492). Back in
     the vale after the walk above: the book holds the Deepwood's sheet too; turning to it draws it from the Deepwood's
     land while the vale is the one loaded, and the vale's land is the same to the bit afterwards; no arrow stands on a
     sheet you are not on; and where you have been is the character's, in the save */
  const maps = await page.evaluate(async (LAND) => {
    const o = { before: eval(LAND), been: G.S.c.been.join() }, q = (s) => document.querySelector(s), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (code) => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
    /* (the page keeps what it has inked: nothing has opened it since the reload) */
    
    const is = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await wait(50); return !!fn(); }, A = () => G.Panels.atlas, inked = (k) => A().sheets.some((s) => s.key === k && s.cvs.length), head = () => q('.pn-mapsp .pn-h').textContent;
    /* (the ink has nine milliseconds of each frame, and a machine that shows two frames a second took it nearly three minutes: the frames come as fast as they are asked for here; Session 4088) */
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 0);
    G.Panels.open('map'); await is(() => A() && inked('region:vale')); A().to('region', 'vale', true); await wait(80); o.first = [head(), q('.pn-you').hidden, inked('region:deepwood')].join();
    /* out to the island by a key, down to the Deepwood's name, and in: then out as far as it goes, where the world is one sheet and you are marked on it */
    key('Backspace'); await is(() => A().at === 'isle:home' && A().lit === null); o.isle = head() + ',' + q('.pn-you').hidden; for (let i = 0; i < 200 && A().lit !== 'region:deepwood'; i++) { key('ArrowDown'); await wait(50); }   /* (nothing is taken while the page is on its way) */
    key('Enter'); await is(() => A().at === 'region:deepwood' && inked('region:deepwood')); await wait(900); o.turned = [head(), q('.pn-you').hidden, inked('region:deepwood'), G.region].join();
    o.after = eval(LAND); A().to('world', 'world', true); await wait(80); o.world = head() + ',' + q('.pn-you').hidden; A().to('region', 'ironhaven', true); o.shut = A().at; A().to('town', 'ashenmoor', true); await is(() => inked('town:ashenmoor')); o.town = head(); A().to('region', 'vale', true); await wait(80); o.back = head() + ',' + q('.pn-you').hidden;
    /* a finger: its first tap tells of the village and its second goes in (a finger that lifts leaves the page too; Session 4005) */
    { const tap = () => { const m = q('.at-map').getBoundingClientRect(), [x, z] = A().spot('town:ashenmoor'), c = A().cam, at = { bubbles: true, pointerType: 'touch', pointerId: 9, button: 0, clientX: m.left + ((x - c.x) / c.span + 0.5) * m.width, clientY: m.top + ((z - c.z) / c.span + 0.5) * m.height }; for (const k of ['pointerdown', 'pointerup', 'pointerleave']) q('.at-map').dispatchEvent(new PointerEvent(k, { ...at, bubbles: k !== 'pointerleave' })); };
      await is(() => !A().busy); tap(); o.tap = A().lit + ',' + A().at; tap(); o.taps = A().at; await is(() => !A().busy); }
    window.requestAnimationFrame = raf; G.Panels.close(); G.Save.write(); o.saved = JSON.parse(localStorage.getItem(G.Save.newest().key + '.c')).been.join(); o.errs = G.errs.length;
    return o;
  }, LAND);
  t.check('the map is of the region you are in, goes out from it to the island and the world and in at a town or another region you have set foot in, and not at one you have not (Session 3976); a sheet drawn for a region that is not loaded leaves the loaded land as it was; where you have been is saved',
    maps.been === 'vale,deepwood' && maps.first === 'The Vale,false,false' && maps.isle === 'The Gatelands,false' && maps.turned === 'The Deepwood Road,true,true,vale' && maps.world === 'The World,false' && maps.shut === 'world:world' && maps.town === 'Ashenmoor' && maps.after === maps.before && maps.back === 'The Vale,false' && maps.tap === 'town:ashenmoor,region:vale' && maps.taps === 'town:ashenmoor' && maps.saved === 'vale,deepwood' && maps.errs === 0, JSON.stringify(maps));

  /* travel between regions (Session 3518; game/rest.js): from a wayshrine of the vale's to a bed found in the Deepwood,
     the list under each region's name; the save made on arriving is taken up in the Deepwood, on the bed's own floor;
     the maps mark what is found and nothing else; and the way back is the same act */
  await page.evaluate(async () => { const St = await import('/src/game/state.js'); G.noDraw = true; if (G.Panels.current) G.Panels.close(); St.foundRest('hearthwick'); St.foundRest('inn'); St.earn(20, true); G.emit('rest', 'crypt'); });
  const far = await page.evaluate(() => {
    G.run(60, 1 / 30); G.rest.turnTo('travel'); const m = G.rest.rows();
    return { seated: G.rest.on && G.rest.id === 'crypt', heads: m.rows.filter((r) => r.head).map((r) => r.label).join(), wood: m.rows.findIndex((r) => r.id === 'to:hearthwick') > m.rows.findIndex((r) => r.id === 'in:deepwood'), pins: m.rows.filter((r) => r.pin).map((r) => r.id).join(), hour: G.sky.hour + G.S.w.day * 24, went: G.rest.travelTo('hearthwick') };
  });
  const there = await page.evaluate(async () => {
    const B = await import('/src/world/beds.js'); G.run(120, 1 / 30); const p = G.player, w = JSON.parse(localStorage.getItem(G.Save.newest().key + '.w')), side = B.bedRoom('hearthwick').side;
    return { region: G.region, abed: G.rest.on && G.rest.id === 'hearthwick' && p.restKind === 'lie', hours: +(G.sky.hour + G.S.w.day * 24).toFixed(2), row: w.zone, kept: Math.abs(w.y - side.y) < 0.05 && Math.hypot(w.x - side.x, w.z - side.z) < 0.3, side: +side.y.toFixed(2), errs: G.errs.length };
  });
  await reload(); await title();
  await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; [...document.querySelectorAll('.pn-link')].find((x) => x.textContent === 'Continue').click(); G.run(60, 1 / 30); });
  const taken = await page.evaluate(() => {
    const p = G.player, ids = (r) => G.rest.marks(r).map((q) => q.id).sort().join();
    const out = { region: G.region, zone: G.zone, y: +p.pos.y.toFixed(2), grounded: p.grounded, afoot: p.mode === 'move' && G.control, wood: ids('deepwood'), vale: ids('vale'), unfound: !!G.rest.pointAt('deepwood', 462, 214) };
    G.emit('rest', 'hearthwick'); return out;
  });
  await page.evaluate(() => { G.run(120, 1 / 30); window.wentHome = G.rest.on && G.rest.travelTo('crypt'); });
  const homeAgain = await page.evaluate(() => { G.run(120, 1 / 30); const o = { went: window.wentHome, region: G.region, seated: G.rest.on && G.rest.id === 'crypt' && G.player.restKind === 'sit', row: JSON.parse(localStorage.getItem(G.Save.newest().key + '.w')).zone, errs: G.errs.length }; G.rest.leave(); G.run(60, 1 / 30); return o; });
  t.check('travel is between every rest point found, in whatever region, listed under each region’s name with the two ways out pinned: from the vale’s wayshrine to a bed found in the Deepwood takes hours, not an instant; the save made on arriving is taken up in the Deepwood on the bed’s own floor, standing; each map marks the points found and no other; and the way back seats you in the vale',
    far.seated && far.heads === 'The Vale,The Deepwood Road' && far.wood && far.pins === 'map,back,leave' /* (and the map, which lights the same places: Session 3976) */ && far.went && there.region === 'deepwood' && there.abed && there.hours - far.hour > 1 && there.hours - far.hour < 4 && there.row === 'deepwood' && there.kept && there.errs === 0
    && taken.region === 'deepwood' && taken.zone === 'deepwood' && Math.abs(taken.y - there.side) < 0.05 && taken.grounded && taken.afoot && taken.wood === 'hearthwick' && taken.vale === 'crypt,inn' && taken.unfound
    && homeAgain.went && homeAgain.region === 'vale' && homeAgain.seated && homeAgain.row === 'vale' && homeAgain.errs === 0, JSON.stringify({ far, there, taken, homeAgain }));

  /* Redmouth's rope (Session 3486; world/redmouth.js): that the rope was taken from the wreck, and what it was given to,
     are the world's: each is done once, the hamlet is drawn as the flag says, and both come back from a save */
  const red = await page.evaluate(async () => {
    const R = await import('/src/world/redmouth.js'), St = await import('/src/game/state.js'), rm = G.builtOf.vale.redmouth, boats = G.builtOf.vale.boats.list, W = () => G.S.w.flags;   /* a read makes the row anew */
    const seen = () => { G.run(2, 1 / 60); return [rm.state, rm.big.hull.visible, boats.includes(rm.big.row), rm.coil.mesh.visible].join(); };
    const out = { bare: seen() };
    out.took = [R.rig('lift'), R.takeRope(), St.count(R.ROPE), R.takeRope(), St.count(R.ROPE)].join();
    out.gave = [R.rig('lift'), St.count(R.ROPE), R.rig('boat'), St.flag(R.FLAG)].join(); out.lift = seen();
    /* given to the lift it is a job (Session 3524; game/liftjob.js): carried up, tied on, and paid for, each once */
    const Jb = await import('/src/game/liftjob.js'), g0 = G.S.c.gold;
    const stoodAt = [G.player.pos.x, G.player.pos.z]; G.go(294, 377); G.run(2, 1 / 60);   /* at the lift's foot: far from the top anchor the line is let go of */
    /* (Session 3535) tied at the top the line is in the hand, which is the coil still in the pack; let go, it is taken up again; made fast at the foot the lift works */
    out.job = [Jb.job(), Jb.tie(), Jb.fasten(), Jb.paid(), Jb.carry(), Jb.carry(), St.count(R.ROPE), Jb.job(), Jb.tie(), Jb.tie(), St.count(R.ROPE), Jb.job(), Jb.inHand(), Jb.takeUp(), Jb.drop(), Jb.inHand(), Jb.fasten(), Jb.takeUp(), Jb.takeUp(), Jb.inHand(), Jb.works(), Jb.send('top')].join(); G.run(2, 1 / 60); out.tied = [rm.job, rm.line.visible].join();
    out.wrote = G.Save.write(); delete W()[R.FLAG]; delete W()[R.TAKEN]; delete W()[R.JOB]; out.lost = seen();
    out.read = G.Save.read(); out.back = [St.flag(R.FLAG), St.flag(R.TAKEN), Jb.job(), Jb.inHand()].join(); out.again = seen(); out.held = [rm.job, rm.line.visible].join();
    out.paid = [Jb.paid(), Jb.fasten(), Jb.fasten(), St.count(R.ROPE), Jb.job(), Jb.works(), Jb.basketEnd(), Jb.send('top'), Jb.basketEnd(), Jb.send('top'), Jb.send('foot'), Jb.paid(), Jb.paid(), Jb.job(), G.S.c.gold - g0, St.count(Jb.PAY.thing) > 0].join(); G.run(2, 1 / 60); out.runs = [rm.job, rm.line.visible].join();
    /* the two states of Session 3524 that are gone are read as what they became */
    W()[R.JOB] = 'tied'; out.was = [Jb.job(), Jb.inHand()].join(); W()[R.JOB] = 'down'; out.was += ',' + [Jb.job(), Jb.works()].join();
    /* a world whose rope went to the lift before there was a job has no such flag: its lift runs */
    delete W()[R.JOB]; G.run(2, 1 / 60); out.old = [Jb.job(), rm.job, Jb.carry(), Jb.paid()].join();
    /* and the other state, which that save does not hold: set here by hand to see it drawn, then put away */
    G.go(stoodAt[0], stoodAt[1]); G.run(2, 1 / 60);
    W()[R.FLAG] = 'boat'; out.boat = seen(); out.never = [Jb.job(), Jb.carry()].join(); delete W()[R.FLAG]; delete W()[R.TAKEN]; out.end = seen(); G.Save.write(); out.errs = G.errs.length;
    return out;
  });
  t.check('Redmouth’s rope: it is taken from the wreck once and given once, to the lift or to the boat; the hamlet is drawn as the world’s flag says, with the boat on the shore or among the boats that sail; given to the lift it is a job, carried up, tied at the top, brought down in the hand, made fast at the foot and paid for, in that order and once each; a save made with the line in the hand is taken up with it there; and a lift rigged before there was a job runs',
    red.bare === ',true,false,true' && red.took === 'false,true,1,false,1' && red.gave === 'true,0,false,lift' && red.lift === 'lift,true,false,false' && red.wrote && red.lost === red.bare
    && red.read && red.back === 'lift,true,held,true' && red.job === 'given,false,false,false,true,false,1,carried,true,false,1,held,true,false,true,false,false,true,false,true,false,false' && red.tied === 'held,true' && red.held === 'held,true' && red.paid === 'false,true,false,0,fast,true,foot,true,top,false,true,true,false,done,60,true' && red.runs === 'done,false' && red.was === 'held,false,fast,true' && red.old === 'done,done,false,false' && red.never === ',false' && red.again === red.lift && red.boat === 'boat,false,true,false' && red.end === red.bare && red.errs === 0, JSON.stringify(red));

  /* a level became points in five attributes (Session 3457; the character's step 4 to 5): a save from before it keeps
     every bar it had, each choice already made is the matching point, and a point more is owed for each level taken
     and for each choice that was still owed. Level 6 with one choice owed: two of Health, one of Stamina, one of
     Magicka, and 20 magicka had from somewhere else */
  const pts = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), p = G.player; G.Save.write();
    const c = JSON.parse(localStorage.getItem(G.Save.newest().key + '.c'));
    c.v = 4; delete c.attrs; delete c.points; c.level = 6; c.pending = 1; c.bonus = { hp: 20, stam: 10, mp: 28 };
    /* the bars that save had, by the rule it was made under */
    const s0 = G.S.c; s0.attrs = { vig: 0, end: 0, might: 0, fin: 0, will: 0 }; s0.bonus = { ...c.bonus }; St.recalc(); const had = [p.hpMax, p.stamMax, p.mpMax].join();
    localStorage.setItem(G.Save.newest().key + '.c', JSON.stringify(c));
    const ok = G.Save.read(); St.recalc(); const s = G.S.c;
    return { ok, had, has: [p.hpMax, p.stamMax, p.mpMax].join(), attrs: [s.attrs.vig, s.attrs.end, s.attrs.might, s.attrs.fin, s.attrs.will].join(), points: s.points, pending: 'pending' in s, bonus: [s.bonus.hp, s.bonus.stam, s.bonus.mp].join(), wrote: G.Save.write() && JSON.parse(localStorage.getItem(G.Save.newest().key + '.c')).v === G.Save.version.c };
  });
  t.check('a save from before the five attributes keeps every bar it had, its choices are the matching points, and a point more is owed for each level', pts.ok && pts.has === pts.had && pts.attrs === '2,1,0,0,1' && pts.points === 6 && !pts.pending && pts.bonus === '0,2,20' && pts.wrote, JSON.stringify(pts));
  /* the flask of several effects and Alchemy (Session 3461; the character's step 5 to 6): what the flask was set to
     and held, one id each, become lists, 'plain' being none; and a character made before Alchemy has it as a minor */
  const alch = await page.evaluate(async () => {
    G.Save.write(); const c = JSON.parse(localStorage.getItem(G.Save.newest().key + '.c'));
    c.v = 5; c.brew = 'mp_fast'; c.brewed = 'plain'; delete c.skills.alchemy; delete c.skills.sneak; c.minors = c.minors.filter((k) => k !== 'alchemy' && k !== 'sneak');
    localStorage.setItem(G.Save.newest().key + '.c', JSON.stringify(c));
    const ok = G.Save.read(), s = G.S.c;
    return { ok, brew: JSON.stringify(s.brew), brewed: JSON.stringify(s.brewed), skill: (s.skills.alchemy || []).join(), minor: s.minors.includes('alchemy') && !s.majors.includes('alchemy'), sneak: (s.skills.sneak || []).join() + (s.minors.filter((k) => k === 'sneak').length === 1 ? ' minor' : ''), wrote: G.Save.write() && JSON.parse(localStorage.getItem(G.Save.newest().key + '.c')).v === G.Save.version.c };
  });
  t.check('a save from before the flask took several effects keeps what its flask was set to, as a list, and has Alchemy and Sneak as minor skills', alch.ok && alch.sneak === '10,0 minor' && alch.brew === '["mp_fast"]' && alch.brewed === '[]' && alch.skill === '10,0' && alch.minor && alch.wrote, JSON.stringify(alch));
  /* the Stamina Tonic became yarrow, a herb (Session 3495; the character's step 6 to 7 and the world's 1 to 2): tonics
     carried are yarrow one for one, beside any yarrow already held, and one lying on the ground is yarrow lying there */
  const herb = await page.evaluate(async () => {
    G.Save.write(); const c = JSON.parse(localStorage.getItem(G.Save.newest().key + '.c')), w = JSON.parse(localStorage.getItem(G.Save.newest().key + '.w'));
    c.v = 6; c.inv = c.inv.filter((q) => q[0] !== 'yarrow' && q[0] !== 'tonic'); c.inv.push(['tonic', 3], ['yarrow', 2]);
    w.v = 1; w.drops = [...(w.drops || []), { k: 'test:tonic:0', id: 'tonic', n: 1, x: w.x + 30, z: w.z, y: 0, zone: w.zone, day: w.day }];
    localStorage.setItem(G.Save.newest().key + '.c', JSON.stringify(c)); localStorage.setItem(G.Save.newest().key + '.w', JSON.stringify(w));
    const ok = G.Save.read(), s = G.S;
    return { ok, inv: s.c.inv.filter((q) => q[0] === 'yarrow' || q[0] === 'tonic').map((q) => q.join(':')).join(), drop: (s.w.drops.find((d) => d.k === 'test:tonic:0') || {}).id, v: [G.Save.version.c, G.Save.version.w].join(), wrote: G.Save.write() };
  });
  t.check('a save that holds Stamina Tonics has yarrow in their place, one for one, in the pack and lying on the ground', herb.ok && herb.inv === 'yarrow:5' && herb.drop === 'yarrow' && herb.v.split(',').every((n, i) => +n >= [7, 2][i]) /* (not the newest shape's own number: every later step broke that; Session 3640) */ && herb.wrote, JSON.stringify(herb));
  /* a Healing Draught is a pickup and never carried (Session 3673; the character's step 9 to 10 and the world's 2 to 3): those
     in the pack and in a rented room's chest are 18 gold each, once, and the rest of both is as it was; one lying on the
     ground lies there still. Read twice before it is written, it pays once */
  const drau = await page.evaluate(async () => {
    G.Save.write(); const k = G.Save.newest().key, c = JSON.parse(localStorage.getItem(k + '.c')), w = JSON.parse(localStorage.getItem(k + '.w'));
    c.v = 9; c.gold = 50; c.inv = c.inv.filter((q) => q[0] !== 'yarrow'); c.inv.push(['draught', 3], ['yarrow', 2]);
    w.v = 2; w.stores = { ...(w.stores || {}), 'iron-room': [['bread', 3], ['draught', 2]] }; w.drops = [...(w.drops || []), { k: 'test:draught:0', id: 'draught', n: 1, x: w.x + 30, z: w.z, y: 0, zone: w.zone, day: w.day }];
    localStorage.setItem(k + '.c', JSON.stringify(c)); localStorage.setItem(k + '.w', JSON.stringify(w));
    const ok = [G.Save.read(), G.Save.read()].every(Boolean), look = () => [G.S.c.gold, G.S.c.inv.filter((q) => q[0] === 'draught' || q[0] === 'yarrow').map((q) => q.join(':')).join(), JSON.stringify(G.S.w.stores['iron-room']), G.S.w.drops.filter((d) => d.k === 'test:draught:0').map((d) => d.id + d.n).join(), 'owed' in G.S.w].join(' ');
    const first = look(), wrote = G.Save.write(); G.Save.read(); const again = look(); delete G.S.w.stores['iron-room']; G.S.w.drops = G.S.w.drops.filter((d) => d.k !== 'test:draught:0'); G.Save.write(); return { ok, first, again, wrote };
  });
  t.check('a save that holds Healing Draughts has 18 gold for each, carried or kept in a rented room, paid once; one on the ground still lies there', drau.ok && drau.first === '140 yarrow:2 [["bread",3]] draught1 false' && drau.again === drau.first && drau.wrote, JSON.stringify(drau));
  /* a cloak is a thing worn (Session 3640; the character's step 8 to 9): a character saved before it wore the blue cloak
     as part of the body, and now carries it, worn, and has it on the back; a new character has none, and nothing on the back */
  /* the crypt grew three rooms between its hall and its last stair (Session 3785): an older save made in it is where it was, or on the
     same step of the stair 52 m further north, with nothing shut before it that it had no way to open */
  const deep = await page.evaluate(() => {
    const key = G.Save.newest().key, c0 = localStorage.getItem(key + '.c'), w0 = localStorage.getItem(key + '.w');
    const old = (z, y, dead) => { const c = JSON.parse(c0), w = JSON.parse(w0); c.v = 10; w.v = 3; w.zone = 'crypt'; w.x = 0; w.z = z; w.y = y; w.restAt = 'crypt'; w.flags = { kept_flag: 7 }; w.dead = dead; w.taken = { 'chest:crypt-gifts': true }; w.drops = [];
      localStorage.setItem(key + '.c', JSON.stringify(c)); localStorage.setItem(key + '.w', JSON.stringify(w)); const ok = G.Save.read(); if (ok) G.emit('continue'); G.run(10, 1 / 30); const p = G.player, s = G.S.w;
      return [ok, G.zone, Math.round(p.pos.z), +p.pos.y.toFixed(1), p.grounded, s.flags.kept_flag, !!s.flags.crypt_grille, !!s.flags.crypt_shrine, !!s.dead['crypt:0'], !!s.dead['crypt:6'], !!s.taken['chest:crypt-gifts'], s.v].join(); };
    const out = { room: old(-33, 3, {}), stair: old(-70, 4.8, { 'crypt:0': true }), door: old(-75.5, 6, { 'crypt:0': true }), errs: G.errs.length };
    localStorage.setItem(key + '.c', c0); localStorage.setItem(key + '.w', w0); G.Save.read(); G.emit('continue'); G.run(10, 1 / 30); return out;
  });
  t.check('a save made inside the old crypt is taken up in it, on its feet: in the first rooms where it stood, with the grille open; on the last stair or at the door on the same step of it; and nothing it had marked is lost',
    deep.room.startsWith('true,crypt,-33,3,true,7,true,false,false,false,true,') && deep.stair.startsWith('true,crypt,-122,4.8,true,7,true,true,true,true,true,') && deep.door.startsWith('true,crypt,-127,6,true,7,true,true,true,true,true,') && deep.errs === 0, JSON.stringify(deep));
  /* the lesser gate's last fight is the Warden since Session 3934: a world whose fire elemental was beaten there has its keeper down, and one where it was not has neither */
  const kept = await page.evaluate(() => {
    const key = G.Save.newest().key, w0 = localStorage.getItem(key + '.w'), old = (dead) => { const w = JSON.parse(w0); w.v = 4; w.dead = dead; localStorage.setItem(key + '.w', JSON.stringify(w)); const ok = G.Save.read(); return [ok, JSON.stringify(G.S.w.dead), G.S.w.v === G.Save.version.w].join(); };
    const out = { won: old({ 'gate2:ember': true, 'gate2:guardian': true }), not: old({ 'gate2:guardian': true }) }; localStorage.setItem(key + '.w', w0); G.Save.read(); return out;
  });
  t.check('an older save with the lesser gate’s fire elemental beaten finds its Warden down, and one without finds him there', kept.won === 'true,{"gate2:guardian":true,"gate2:warden":true},true' && kept.not === 'true,{"gate2:guardian":true},true', JSON.stringify(kept));
  /* the sea was made more than twice as wide in Session 4097 (the world's step 5 to 6): an older save made out on it is at the same place, or as far along the same crossing, in open water */
  const wide = await page.evaluate(async () => {
    const C = await import('/src/world/seachart.js'), key = G.Save.newest().key, w0 = localStorage.getItem(key + '.w'), T = C.THINGS;
    const old = (o) => { const w = JSON.parse(w0); w.v = 5; delete w.aboard; Object.assign(w, o); localStorage.setItem(key + '.w', JSON.stringify(w)); G.Save.read(); const q = G.S.w, r = (v) => Math.round(v); return { ship: [r(q.sea[2]), r(q.sea[3])], you: [r(q.sea[0] + q.x), r(q.sea[1] + q.z)], isle: !!q.onIsle, light: q.chart && q.chart.light, q }; };
    const by = (id, [x, z]) => [x - T[id].x, z - T[id].z].join(), at = (x, z, o = {}) => ({ zone: 'sea', x: 0, y: 0, z: 0, sea: [x, z, x, z, 0.5], ...o }), out = {};
    { const q = old(at(620, -5250, { x: 5, y: 9, z: 11, sea: [620, -5250, 1080, -3900, 1], chart: { light: [2, 620, -5250], town: 1 } })); out.light = [by('light', q.you), by('town', q.ship), q.light.join() === [2, T.light.x, T.light.z].join()].join(); }
    { const q = old(at(2420, -5000, { aboard: [0, 2, 0, 0] })), W = C.WAYS[0], L = C.lengthOf(W.pts); let best = 1e9, k = 0; for (let m = 0; m < L; m += 10) { const p = C.onWay(W.from, W.to, m), d = Math.hypot(p.x - q.ship[0], p.z - q.ship[1]); if (d < best) { best = d; k = m / L; } } out.lane = [q.ship.join() === q.you.join(), best < 111, k > 0.78 && k < 0.84].join(); }
    { const q = old(at(1500, -7600, { y: 2, x: 20, z: 5 })); out.isle = [q.isle, q.q.x, q.q.z].join(); }
    { const q = old({ zone: 'vale', sea: [0, 0, 560, 380, 1] }); out.home = q.ship.join(); }
    localStorage.setItem(key + '.w', w0); G.Save.read(); return out;
  });
  t.check('a save made at sea before it was made wide is where it was: at the lighthouse to the metre with the ship by herself at the drowned town, as far along the crossing, on the low green island, and in the home bay',
    wide.light === '5,11,0,80,true' && wide.lane === 'true,true,true' && wide.isle === 'true,20,5' && wide.home === '560,380', JSON.stringify(wide));
  const cloak = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'); G.Save.write(); const key = G.Save.newest().key, c = JSON.parse(localStorage.getItem(key + '.c'));
    c.v = 8; c.inv = c.inv.filter((q) => q[0] !== 'blue_cloak'); delete c.equip.cloak; localStorage.setItem(key + '.c', JSON.stringify(c));
    const ok = G.Save.read(), s = G.S; St.recalc(true) /* (as a load does: game/play.js) */; G.run(3, 1 / 30);
    const old = [ok, s.c.equip.cloak, s.c.inv.filter((q) => q[0] === 'blue_cloak').map((q) => q[1]).join(), !!G.player.cape, G.player.cape && G.player.cape.kind, G.Save.version.c >= 9].join();
    St.equip('blue_cloak'); G.run(2, 1 / 30); const off = [s.c.equip.cloak, !!G.player.cape].join(); St.equip('blue_cloak'); G.run(2, 1 / 30); const on = [s.c.equip.cloak, !!G.player.cape].join();
    St.newGame({}); St.recalc(true); G.run(3, 1 / 30); const fresh = [G.S.c.equip.cloak, G.S.c.inv.some((q) => q[0] === 'blue_cloak'), !!G.player.cape].join();
    G.Save.read(); St.recalc(true); G.run(2, 1 / 30);
    return { old, off, on, fresh, errs: G.errs.length };
  });
  t.check('a character saved before cloaks were things keeps the blue cloak, in the pack and worn; it comes off and goes on; a new character has none', cloak.old === 'true,blue_cloak,1,true,blue,true' && cloak.off === ',false' && cloak.on === 'blue_cloak,true' && cloak.fresh === ',false,false' && cloak.errs === 0, JSON.stringify(cloak));
  /* A zone keeps its floors by place (Session 3580; `Floors`, world/collide.js): what it answers is what looking through
     every one of them does, a floor that is moved is found where it went and nowhere else, and one taken out is gone */
  const laid = await page.evaluate(async () => {
    const { SEAM } = await import('/src/world/collide.js'), Z = G.Zones.vale, all = (x, z, feet) => { let g = Z.ground(x, z);
      for (const p of Z.pits) { if (p.top !== undefined && feet >= p.top) continue; const dx = x - p.x, dz = z - p.z; if (Math.abs(dx * p.c - dz * p.s) <= p.hx && Math.abs(dx * p.s + dz * p.c) <= p.hz) g = p.y; }
      for (const f of Z.floors) { const dx = x - f.x, dz = z - f.z, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (Math.abs(lx) > f.hx + SEAM || Math.abs(lz) > f.hz + SEAM || (f.in && !f.in(lx, lz, feet))) continue; const y = typeof f.y === 'function' ? f.y(lx, lz) : f.y; if (f.high && (feet < y - 0.1 || feet > y + 0.6)) continue; if (y > g && y <= feet + 0.65) g = y; } return g; };
    let s = 11, off = 0, on = 0; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, look = (n) => { for (let i = 0; i < n; i++) { const f = Z.floors[Math.floor(R() * Z.floors.length)], x = f.x + (R() * 2 - 1) * f.r, z = f.z + (R() * 2 - 1) * f.r, feet = R() < 0.3 ? 1e9 : (typeof f.y === 'number' ? f.y : 0) + R() * 6 - 3, a = all(x, z, feet); if (a !== Z.groundAt(x, z, feet)) off++; if (a !== Z.ground(x, z)) on++; } };
    look(1500); const n = Z.floors.length, f = Z.floor(0, 0, 2, 2, 0.4, 900), out = { laid: Z.groundAt(0, 0) };
    f.x = 40; f.z = -25; out.left = Z.groundAt(0, 0) < 900; out.went = Z.groundAt(40, -25); f.x = 41; out.again = Z.groundAt(42.5, -25); look(200);
    Z.floors.splice(Z.floors.indexOf(f), 1); out.gone = Z.groundAt(41, -25) < 900 && Z.floors.length === n; look(200);
    /* two laid edge to edge, by the numbers of the bell loft that let one who stood on the line between them fall (Session 3751) */
    const a = Z.floor(324.15, 0, 0.85, 2, 0, 900), b = Z.floor(328.85, 0, 3.85, 2, 0, 900); out.line = Z.groundAt(325, 0); out.past = Z.groundAt(323.29, 0) < 900 && Z.groundAt(332.71, 0) < 900; for (const q of [a, b]) Z.floors.splice(Z.floors.indexOf(q), 1);
    return { ...out, off, on };
  });
  t.check('a zone finds its floors by place: the ground it gives is what a look through every floor gives; one that moves is found where it went, twice over, and not where it was; one taken out holds nobody; one who stands on the line between two is held',
    laid.off === 0 && laid.on > 200 && laid.laid === 900 && laid.left && laid.went === 900 && laid.again === 900 && laid.gone && laid.line === 900 && laid.past, JSON.stringify(laid));
  /* a horse of your own (Session 3578): the character's, and where it stands the world's. Bought once, for its price and
     never twice; ridden or led off and left, it is yours and where you left it when the save is read again */
  const horse = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), H = await import('/src/game/horses.js'), p = G.player, s = G.S, was = G.noDraw; G.noDraw = true; if (G.zone !== 'vale') (await import('/src/game/play.js')).showZone('vale'); G.go(20, 200, 0); p.mode = 'move'; G.run(4, 1 / 30);
    const had = s.c.gold, out = { fresh: s.c.horse === null && !G.ride.mine }; s.c.gold = 0; St.earn(H.PRICE + 5, true); out.poor = !St.ownHorse('quick', H.PRICE + 6) && s.c.horse === null;
    out.bought = St.ownHorse('quick', H.PRICE) && s.c.gold === 5 && !St.ownHorse('plain', 0) && s.c.horse === 'quick';
    St.standHorse({ zone: 'vale', x: 24, y: G.Land.heightAt(24, 196), z: 196, yaw: 1 }); G.run(4, 1 / 30); const m = G.ride.mine; out.there = !!m && m.dist(p) < 8; if (m) { m.state = 'bolt'; m.to = [32, 188, 4]; G.run(120, 1 / 30); } const at = m && [m.pos.x, m.pos.z]; out.went = !!m && Math.hypot(at[0] - 24, at[1] - 196) > 3;
    G.Save.write(); St.standHorse({ zone: 'vale', x: 0, y: 0, z: 0, yaw: 0 }); s.c.horse = null; G.run(2, 1 / 30); out.gone = !G.ride.mine;
    out.read = G.Save.read(); St.recalc(); G.run(4, 1 / 30); const n = G.ride.mine; out.mine = G.S.c.horse === 'quick' && !!n && n.h === H.HORSES.quick; out.off = n && at ? +Math.hypot(n.pos.x - at[0], n.pos.z - at[1]).toFixed(2) : -1; out.stands = !!n && Math.abs(n.pos.y - G.Land.heightAt(n.pos.x, n.pos.z)) < 0.3;
    G.S.c.horse = null; G.S.w.horse = null; G.S.c.gold = had; G.run(2, 1 / 30); G.noDraw = was; return out;
  });
  t.check('a horse is bought once and for its price, and after a save is read again it is still yours and stands where you left it', horse.fresh && horse.poor && horse.bought && horse.there && horse.went && horse.gone && horse.read && horse.mine && horse.off >= 0 && horse.off < 0.5 && horse.stands, JSON.stringify(horse));
  /* a rented room's chest (Session 3599): what is put away is the world's, and is there after a save is read again and after the rent has run out; one more payment opens the door; and nothing worn, held or a quest's goes in */
  const room = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), D = await import('/src/game/lodging.js'), s = G.S, ID = 'iron-room', was = G.noDraw, day = s.w.day, inv = JSON.stringify(s.c.inv), eq = { ...s.c.equip }, gold = s.c.gold; G.noDraw = true; const out = {};
    s.c.gold = 0; out.poor = !D.payRent(ID, 1) && !D.paid(ID); St.earn(D.rentCost(ID, 3), true); out.paid = D.payRent(ID, 2) && D.paid(ID) && s.c.gold === D.rentCost(ID, 1);
    for (const [k, n] of [['wolf_pelt', 7], ['hunting_bow', 1], ['arrow', 9], ['strongbox', 1]]) St.give(k, n, true); const pelts = St.count('wolf_pelt'), bows = St.count('hunting_bow'); s.c.equip.weapon = 'hunting_bow';
    out.kept = D.stow(ID, 'hunting_bow', 99) === bows - 1 && D.stow(ID, 'arrow', 99) === 0 && D.stow(ID, 'strongbox', 1) === 0; s.c.equip.weapon = eq.weapon; out.put = D.stow(ID, 'wolf_pelt', Infinity) === pelts && St.count('wolf_pelt') === 0 && D.stow(ID, 'arrow', 4) === 4;
    const lies = JSON.stringify(D.kept(ID)); G.Save.write(); s.w.stores = {}; s.w.rents = {}; out.read = G.Save.read(); St.recalc(); out.same = JSON.stringify(D.kept(ID)) === lies && D.paid(ID);
    G.S.w.day += 40; out.lapsed = !D.paid(ID) && D.lapsed(ID) && JSON.stringify(D.kept(ID)) === lies; G.Save.write(); out.again = G.Save.read() && JSON.stringify(D.kept(ID)) === lies; out.opens = D.payRent(ID, 1) && D.paid(ID); out.back = D.fetch(ID, 'wolf_pelt', Infinity) === pelts && St.count('wolf_pelt') === pelts;
    /* and two rooms at once are two chests and two rents (Session 3603): what goes into one is in that one, through a save, and one room's rent runs out without the other's */
    { const A = 'vale-room', B = 'wick-room'; G.S.w.stores = {}; G.S.w.rents = {}; G.S.w.day = day; St.earn(D.rentCost(A, 1) + D.rentCost(B, 3), true); const both = D.payRent(A, 1) && D.payRent(B, 3), n = St.count('wolf_pelt');
      out.two = both && D.stow(A, 'wolf_pelt', 2) === 2 && D.stow(B, 'wolf_pelt', 3) === 3 && D.keptOf(A, 'wolf_pelt') === 2 && D.keptOf(B, 'wolf_pelt') === 3 && D.kept(ID).length === 0;
      G.Save.write(); out.apart = G.Save.read() && D.fetch(A, 'wolf_pelt', 9) === 2 && D.keptOf(B, 'wolf_pelt') === 3 && D.fetch(A, 'wolf_pelt', 1) === 0; St.recalc(); G.S.w.day += 8; out.eachRent = D.lapsed(A) && D.paid(B) && !D.paid(ID); out.whole = D.fetch(B, 'wolf_pelt', 9) === 3 && St.count('wolf_pelt') === n; }
    /* and your own ship's chests (Session 3861), which no rent shuts: one store under her name, kept through a save and whatever the day, and no other room's */
    { const n = St.count('wolf_pelt'); out.ship = !D.lapsed('ship') && D.stow('ship', 'wolf_pelt', 4) === 4; G.Save.write(); G.S.w.stores = {}; out.shipKept = G.Save.read() && D.keptOf('ship', 'wolf_pelt') === 4 && D.keptOf(ID, 'wolf_pelt') === 0; St.recalc(); G.S.w.day += 90; out.shipOpen = !D.lapsed('ship') && D.fetch('ship', 'wolf_pelt', 9) === 4 && St.count('wolf_pelt') === n; }
    G.S.w.stores = {}; G.S.w.rents = {}; G.S.w.day = day; G.S.c.inv = JSON.parse(inv); G.S.c.equip = eq; G.S.c.gold = gold; St.recalc(); G.run(2, 1 / 30); G.noDraw = was; return out;
  });
  t.check('what is put away in a rented room’s chest is there after a save is read again and after the rent has run out, one payment opens the door again, what is worn, held or a quest’s stays with you, two rooms rented at once are two chests and two rents, and your ship’s chests keep what is in them with no rent', Object.values(room).every((v) => v === true), JSON.stringify(room));
  /* the gates' spells (Session 3933; game/gatecast.js): an old save's word is kept until its great gate has answered, and then that gate's spell takes its place, as the ring was left; and the wait for one is the character's and comes back with the save */
  const casts = await page.evaluate(() => {
    const drew = G.noDraw; G.noDraw = true; G.quick('Wanderer', 'old'); const C = G.gatecast, o = {}, again = (secs) => { G.Save.write(); G.S.c.spell = 'none'; G.S.c.waits = {}; G.Save.read(); G.run(secs * 30, 1 / 30); return [G.S.c.spell, G.S.c.casts && G.S.c.casts.gaoth, G.S.c.casts && G.S.c.casts.uisce].join(); };
    G.S.c.spell = 'slan'; delete G.S.c.casts; delete G.S.c.waits; o.kept = again(1); o.said = G.hud.spell.textContent; G.S.w.sigil = 'tear'; o.torn = again(1); G.S.w.flags.water_answered = true; o.water = again(1);
    C.begin('spring', G.player); C.end(); o.wait = Math.round(C.left('spring')); again(1); o.waited = Math.round(C.left('spring')); o.errs = G.errs.length; G.noDraw = drew; return o;
  });
  t.check('a save that has the old healing word keeps it until its great gate has answered, is then given that gate’s spell as the ring was left, and water’s when water’s has; and the wait for a spell is saved', casts.kept.startsWith('slan') && /Slán/.test(casts.said) && casts.torn === 'still,take,' && casts.water === 'spring,take,mend' && casts.wait === 30 && casts.waited === 29 && casts.errs === 0, JSON.stringify(casts));

  /* However many regions there are (Session 3530: a third, Ironhaven's land; last in the suite, since it loads them all): each way of each is answered by a way
     back; in the strip two regions share their land is the same land, asked of each; a way that is shut takes nobody
     through and has the edge's wind across it; every region loads, with land you can stand on; and the vale loaded
     again after all of them is the land it was. Nothing here names a region or counts them */
  const joins = await page.evaluate(async (LAND) => {
    const { REGIONS, loadRegion, wayAt, edgeWind } = await import('/src/world/regions.js'), H = G.Land.HALF, out = { was: (loadRegion('vale'), eval(LAND)), ways: 0, lone: 0, n: 0, worst: 0, shut: 0, taken: 0, calm: 0, loaded: [], bad: [], road: [] };
    for (const id in REGIONS) for (const w of REGIONS[id].ways || []) {
      const A = REGIONS[id], B = REGIONS[w.to]; out.ways++; if (!B || !(B.ways || []).some((q) => q.to === id && !q.shut === !w.shut)) { out.lone++; continue; }
      const side = w.edge === 'w' || w.edge === 'e', sd = w.edge === 'w' || w.edge === 'n' ? -1 : 1;
      for (let a = -w.half; a <= w.half; a += 20) for (let d = 4; d <= 36; d += 8) {
        const x = side ? sd * (H - d) : w.at + a, z = side ? w.at + a : sd * (H - d);
        out.worst = Math.max(out.worst, Math.abs(A.raw(x, z) - B.raw(x + A.origin[0] - B.origin[0], z + A.origin[1] - B.origin[1]))); out.n++;
      }
    }
    for (const id in REGIONS) {
      G.Land.forget(); /* worked out again, not put back (Session 3587) */ loadRegion(id); const def = REGIONS[id], g = G.Land.heightGrid(); let ok = true; for (let i = 0; i < g.length; i += 97) if (!isFinite(g[i])) ok = false;
      if (!ok || G.region !== id || !(G.flora.trees.length >= 0)) out.bad.push(id); out.loaded.push(id);
      /* nothing the wild sows stands on a road of its region's: no tree, no bush, no strewn rock (his note, 27 Dec 2026; Session 3795) */
      { const R = Object.values(def.roads || {}).map((P) => P.map((q) => (Array.isArray(q) ? q : [q.x, q.z]))), hit = (x, z, r) => R.some((P) => { for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], u = P[i][0] - a, v = P[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); if (Math.hypot(x - a - t * u, z - b - t * v) < r) return true; } return false; });
        for (const k of G.flora.kinds) for (const t of k.list) if (hit(t.x, t.z, 1.6)) out.road.push([id, t.sp, Math.round(t.x), Math.round(t.z)].join()); for (const t of G.flora.rockList) if (hit(t.x, t.z, 1.6 + t.r * 0.5)) out.road.push([id, 'rock', Math.round(t.x), Math.round(t.z)].join()); }
      for (const w of def.ways || []) if (w.shut) {
        const side = w.edge === 'w' || w.edge === 'e', sd = w.edge === 'w' || w.edge === 'n' ? -1 : 1, x = side ? sd * (H - 10) : w.at, z = side ? w.at : sd * (H - 10), wind = { x: 0, z: 0 };
        out.shut++; if (wayAt(x, z)) out.taken++; if (edgeWind(x, z, wind) < 0.9) out.calm++;
      }
    }
    G.Land.forget(); loadRegion('vale'); out.all = out.loaded.length === Object.keys(REGIONS).length; out.vale = eval(LAND);
    /* a neighbour's land begun a row at a time while this one is loaded, and finished when it is wanted, is the land it is when worked out in one go; and this one's is not touched (Session 3587) */
    { const def = REGIONS[REGIONS.vale.ways[0].to], L = G.Land, mix = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = Math.imul(h ^ Math.round(a[i] * 1e4), 16777619); return h >>> 0; }, sum = () => L.look(def, () => mix(L.heightGrid()) + ',' + mix(L.maskB));
      L.forget(); const whole = sum(); L.forget(); const g = L.ahead(def); for (let i = 0; i < 1200; i++) g.next(); out.pieces = sum() === whole && eval(LAND) === out.vale; }
    out.errs = G.errs.length;
    return out;
  }, LAND);
  t.check('every region joins its neighbours: each way has its way back, the land in the strip two regions share is the same land asked of either, a shut way takes nobody through and the wind blows across it; every region loads; and the vale after all of them is the land it was; a neighbour’s land worked out in pieces ahead of time is the same land; and no tree, bush or rock of the wild’s stands on a road',
    joins.ways > 0 && joins.lone === 0 && joins.n > 0 && joins.worst < 1e-6 && joins.taken === 0 && joins.calm === 0 && joins.all && joins.bad.length === 0 && joins.road.length === 0 && joins.vale === joins.was && joins.pieces && joins.errs === 0, JSON.stringify(joins));

  /* the captains of the Mark (Session 4103): a token, its shard broken and bought again, and a day lost, are what they were after the rows are written and read; and one token is one piece, never two */
  const capt = await page.evaluate(async () => {
    const C = await import('/src/world/mark-captains.js'), st = await import('/src/game/state.js'), again = () => { st.S.c = JSON.parse(JSON.stringify(st.S.c)); }, o = [];
    G.quick(); st.S.w.day = 5; o.push(C.stands().id, C.heard()); C.win('osk'); C.win('osk'); again(); o.push(C.tokens().length, C.owed().id, st.count('token_osk')); C.strikeFor('osk'); again(); o.push(C.owed(), C.broke());
    C.breakIt(); again(); o.push(C.broke(), C.tokens().length); C.mended(); again(); o.push(C.broke()); o.push(C.spend('sword')); again(); o.push(C.spend('axe'), C.tokens().length, st.count('token_osk'));
    C.lose(); again(); o.push(C.lost()); st.S.w.day = 6; o.push(C.lost(), Object.keys(st.S.c.met).filter((k) => /^captain/.test(k)).length); return o;
  });
  t.check('a captain’s token, its shard and a day lost in the ring are kept by name, and a token makes one piece', JSON.stringify(capt) === JSON.stringify(['osk', false, 1, 'osk', 1, null, false, true, 1, false, true, false, 0, 0, true, false, 3]), JSON.stringify(capt));

  /* the burned village (Session 3687): one flag puts the ordinary one by, and without it everything of it is back as it was */
  const burned = await page.evaluate((LAND) => {
    const drew = G.noDraw; G.noDraw = true; G.quick('Wanderer', 'old') /* the flag by itself, and none of the first act's people (Session 3898) */; G.run(2, 1 / 30); const V = G.builtOf.vale, Z = G.Zones.vale, U = G.U, all = new Set(); for (const a of Z.grid.values()) for (const it of a) all.add(it); const first = [...all], floors = [...Z.floors], pts = []; for (let x = -160; x < 30; x += 3) for (let z = 90; z < 240; z += 3) pts.push([x, z]);
    const state = () => [first.map((it) => +!!it.dead).join(''), floors.map((f) => +!!(f.gone || f.in && !f.in(0, 0))).join(''), pts.map(([x, z]) => Z.groundAt(x, z, 60).toFixed(3)).join(), V.group.children.filter((m) => m.visible).map((m) => m.name).join(), ['fires', 'lamps', 'smokes'].map((k) => G.fx[k].filter((f) => f.zone === 'vale').length).join(), [...G.folk, ...G.town].map((f) => f.id + f.zone + !!f.mute + !!f.day).join(), U.uBurnK.value, U.uSmoke.value.w, !!G.patrolOff, !!G.burned, eval(LAND).split(",").slice(0, 5).join()];   /* (its last is the count of what is solid, and the burned walls are kept, dead, once they are made) */
    const a = state(); G.S.w.flags.burned = true; G.run(2, 1 / 30); const b = state(); G.S.w.flags.burned = false; G.run(2, 1 / 30); const c = state(); const live = new Set(); for (const s of Z.grid.values()) for (const it of s) if (!all.has(it) && !it.dead) live.add(it);
    G.noDraw = drew; return { back: a.map((v, i) => (v === c[i] ? '' : i)).join(''), swapped: a.filter((v, i) => v !== b[i]).length, land: a[10] === b[10], left: live.size, errs: G.errs.length };
  }, LAND);
  t.check('the burned village stands only while its flag is set: with it the houses, their floors, the lights and the people of the village are put by, and without it every one of them is back as it was, and the land is never touched',
    burned.back === '' && burned.swapped >= 8 && burned.land && burned.left === 0 && burned.errs === 0, JSON.stringify(burned));
  /* and one made at sea is taken up at sea in a page where nobody has sailed yet: it stood its owner in the vale, at the sea's numbers (Session 4110). The save is of the shape before the sea was made wide */
  await page.evaluate(() => { const key = G.Save.newest().key, w = JSON.parse(localStorage.getItem(key + '.w')); Object.assign(w, { v: 5, zone: 'sea', x: 0, y: 36.5, z: 3.1, yaw: 0, sea: [620, -5250, 652.9, -5217.1, 2.36], flags: { ship: 'helm', sea: true } }); delete w.aboard; delete w.restAt; localStorage.setItem(key + '.w', JSON.stringify(w)); });
  await reload();
  const sea = await page.evaluate(async () => {
    G.testing = true; if (G.Panels.current) G.Panels.close(); G.emit('continue'); for (let i = 0; i < 100 && !G.started; i++) await new Promise((r) => setTimeout(r, 50)); G.paused = false; G.noDraw = true; G.run(30, 1 / 30);
    const { THINGS } = await import('/src/world/seachart.js'), p = G.player, o = G.crossing.o; return { zone: G.zone, at: [o[0] - THINGS.light.x, o[1] - THINGS.light.z, Math.hypot(p.pos.x, p.pos.z - 3.1) < 1, Math.abs(p.pos.y - 36.5) < 0.6].join(), ship: G.crossing.on, errs: G.errs.length };
  });
  t.check('a save made at sea is taken up at sea in a page just opened: on the lighthouse’s gallery, with the ship there', sea.zone === 'sea' && sea.at === '0,0,true,true' && sea.ship && !sea.errs, JSON.stringify(sea));

} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
