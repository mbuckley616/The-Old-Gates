// The other half of `jumps`, from the opening on: what is in the places the jump-ins open on, and the player's own save left exactly
// as it was. A suite of its own since Session 3936: the two together had reached the fifteen minutes a suite is given, and every pull
// request waits for the slowest. A new check goes in whichever is the shorter, beside others of its kind.
// Who and what lives in the wild, and the places out there, are `moments-wild` since Session 4080.
import { open, suite } from './lib/kit.mjs';

const t = suite('moments'), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000);   /* (as `jumps` does, and why) */
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
try {
  await game.title();
  // a save of the player's own, to prove that no jump reads or writes it
  await page.evaluate((m) => { localStorage.setItem('og2.save.c', m[0]); localStorage.setItem('og2.save.w', m[1]); }, MINE);
  await page.goto(game.url + '?jump=warden');
  await page.waitForFunction(() => window.G && G.step && G.started && G.sound, null, { timeout: 120000 });
  const w = await page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; G.run(60, 1 / 30); return { errs: G.errs }; });
  t.check('a link opens past the title and nothing is thrown', w.errs.length === 0, w.errs.join(' | '));

  /* the opening (Session 3272; docs/story/the-opening.md): the glass holds you and its rim does until you have been asked;
     one of the four things is taken, a name written and a want chosen; stepping off is a new game by the crypt made of
     those three, with the glass taken down behind it */
  const op = await page.evaluate(async () => {
    const { GLASS } = await import('/src/game/opening.js'), O = G.Opening, p = G.player, out = {}, key = (code, to = window) => to.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    const floors = G.Zones.vale.floors.length;
    G.jump('opening'); G.run(120, 1 / 30);
    /* the look first (Session 3282; his A of 16 Dec 2026): chosen on your own body from before it, by key, by name and
       by a click, with nothing in your hands and your feet held; an id no row has changes nothing; and done, the view
       comes round behind you and the glass goes on as it did */
    const spec = () => ['skin', 'hairStyle', 'hair', 'beard', 'beardFull', 'bulk'].map((k) => G.player.look[k]).join(), plain = spec();
    out.look = [O.stage, G.control, !!G.mouseFree, Math.abs(Math.cos(G.cam.yaw) + 1) < 0.01, document.querySelector('.op-look').classList.contains('on')].join();
    /* (a key that goes down here comes up again: one left down would walk you off once your feet were given back) */
    const press = (code) => { key(code); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
    /* who one is, first (Session 4102): a people brings the looks usual there, and none of them over one that has been set by hand; and a man of the Gatelands again is who he was */
    const L = () => { const l = G.S.c.look; return [l.sex, l.people, l.skin, l.hair, l.tint, l.beard, l.voice].join('/') + '/' + (p.look.tall || 1); }; O.choose('people', 'mark'); out.born = L(); press('ArrowRight'); G.run(1, 1 / 30); out.born += ' ' + L() + ' ' + document.querySelector('.op-told').textContent.split('.')[0]; O.choose('tint', 'red'); O.choose('people', 'coast'); out.born += ' ' + L(); O.choose('tint', 'dark'); O.choose('sex', 'man'); O.choose('people', 'gate'); out.born += ' ' + (spec() === plain) + ' ' + p.scale;
    press('ArrowDown'); press('ArrowDown'); press('ArrowRight'); press('ArrowDown'); press('ArrowRight'); press('ArrowRight'); O.choose('tint', 'grey'); O.choose('beard', 'full'); O.choose('voice', 'woman'); document.querySelectorAll('.op-row')[7].querySelectorAll('.op-arrow')[1].click();
    out.look += ' ' + [O.choose('skin', 'green'), O.choose('nose', 'long'), JSON.stringify(G.S.c.look), plain, spec()].join(' ');
    press('Enter'); out.look += ' ' + O.stage; G.run(80, 1 / 30); out.look += ' ' + [G.cam.yaw, G.cam.narrow, !!G.mouseFree, document.querySelector('.op-look').classList.contains('on'), G.fx.fires.filter((f) => f.ring && f.zone === 'vale').length].join();
    out.glass = [O.stage, p.grounded, p.pos.y - G.Land.heightAt(p.pos.x, p.pos.z) > 60, G.S.c.equip.weapon, G.hud.root.style.opacity, G.sky.dome.visible].join();
    p.pos.x += 30; G.run(4, 1 / 30); out.rim = Math.hypot(p.pos.x - GLASS.x, p.pos.z - GLASS.z) < GLASS.r && p.grounded;
    /* his order and his words of 22 Dec 2026 (Session 3368): the name is asked first, with nothing on the glass yet; he says it back; and the four come out of the glass as he asks which was laid on you */
    const until = (stage) => { for (let i = 0; i < 90 && O.stage !== stage; i++) G.run(10, 1 / 30); return O.stage; };
    out.asked = until('name') + ' [' + O.hung + ']'; const f = document.querySelector('.op-field'); f.value = ' Maren '; key('Enter', f); G.run(60, 1 / 30); out.asked += ' ' + O.said + ' ' + until('glass'); G.run(80, 1 / 30); out.asked += ' [' + O.hung + ']';
    /* the bow hangs over a stand of marble (Session 3285), which is stone: put on it, a body is moved off it, and is still near enough to take what it holds */
    const [bx, bz] = O.where('bow'); p.pos.set(bx + 0.05, p.pos.y, bz + 0.1); G.run(10, 1 / 30); out.stand = +Math.hypot(p.pos.x - bx, p.pos.z - bz).toFixed(2);
    /* it is looked at before it is taken (Session 3292; his note of 17 Dec 2026): the key brings its words up beside it with your feet held and your
       body not drawn, the one beside it can be looked at from there, it can be left, and taken it is in your hand; the other three thin and are gone */
    const card = document.querySelector('.op-card'), seen = () => [O.stage, G.control, !!p.hidden, card.classList.contains('on'), card.querySelector('h3').textContent, G.S.c.equip.weapon].join();
    G.tap('interact'); G.run(12, 1 / 30); out.seen = seen(); G.tap('right'); G.run(12, 1 / 30); out.seen += ' ' + seen(); G.tap('dodge'); G.run(4, 1 / 30); out.seen += ' ' + seen() + ' ' + (p.mode === 'move');
    p.pos.set(bx + 0.05, p.pos.y, bz + 0.1); G.run(6, 1 / 30); G.tap('interact'); G.run(12, 1 / 30); G.tap('interact'); G.run(4, 1 / 30); out.took = O.stage + ' ' + G.S.c.equip.weapon + ' ' + O.hung + ' ' + !!p.hidden;
    /* what he says of choosing, then what you want, and his answer to it before the last thing he tells you */
    out.asked += ' ' + until('want'); out.took += ' [' + O.hung + ']'; G.run(10, 1 / 30); key('Digit4'); G.run(90, 1 / 30); out.asked += ' ' + O.said.slice(0, 19) + ' ' + until('go');
    p.pos.set(GLASS.x, p.pos.y, GLASS.z - GLASS.r - 0.8); G.run(90, 1 / 30);
    const c = G.S.c;
    /* (stepping off is waking inside the crypt, Session 3279: with what was laid on you, no loaf and no coin) */
    out.woke = [!!G.opening, c.name, c.laid, c.want + ' ' + Object.values(c.look).join('/') + ' ' + spec(), c.equip.weapon, c.majors.includes('bow'), (c.inv.find((q) => q[0] === 'arrow') || [])[1], G.zone + ' ' + c.gold + ' ' + c.inv.some((q) => q[0] === 'bread'), p.grounded, !p.dead, G.sky.dome.visible, G.Zones.vale.floors.length === floors, document.querySelector('.intro').classList.contains('on')].join();
    /* one line, the bow's, with nothing asking for a key; and it goes by itself (4 s after it has arrived) */
    const I = document.querySelector('.intro'); out.line = [...I.querySelectorAll('p')].map((x) => x.textContent).join('|') + (I.querySelector('small') ? ' key' : '');
    /* (it stands on black for seven seconds once it has arrived, Session 3372: a key held from the step off the glass, or one you walk with, does not take it down; then the eyes open) */
    G.run(100, 1 / 30); out.held = G.control; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', repeat: true, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true })); press('KeyD'); G.run(120, 1 / 30); out.stood = I.classList.contains('on') && !I.classList.contains('out') && G.post.final.uniforms.uFade.value === 1;
    G.run(80, 1 / 30); out.eyes = [G.control, G.cinematic, I.classList.contains('out'), G.post.final.uniforms.uFade.value < 1].join(); G.run(340, 1 / 30); out.gone = G.control && G.hud.root.style.opacity === '1' && !p.hidden;
    /* dying in the game the glass began is the game's dying: you wake by the slab, and the glass does not come again */
    p.pos.set(0, 3, -33); p.hp = 1; p.onDie(null, 0, 0); G.run(150, 1 / 30); const b = document.querySelector('.pn-death .pn-link'); if (b) b.click(); G.run(120, 1 / 30);
    out.died = [G.zone, !!G.opening, p.dead, Math.hypot(p.pos.x - 1.15, p.pos.z - 0.2) < 1].join();
    /* and held, the key skips the glass and the crypt both: the hill, with what the chest holds */
    G.jump('opening'); G.run(120, 1 / 30); O.choose('hair', 'bald'); G.hold('lock', true); G.run(60, 1 / 30); G.hold('lock', false); G.run(60, 1 / 30); const k = G.S.c;
    out.skipped = [G.zone + ' ' + k.look.hair + ' ' + k.look.skin + ' ' + p.look.hairStyle + ' ' + !!G.mouseFree, Math.hypot(p.pos.x - 6, p.pos.z - 540) < 30, k.gold, k.inv.filter((q) => /bread|cap/.test(q[0])).map((q) => q.join('')).join('+'), document.querySelector('.intro').classList.contains('on')].join();
    return out;
  });
  t.check('the opening: a look is chosen on your own body and kept, the glass and its rim hold you, a name is asked first and said back, the four come out of the glass when he asks, a thing is looked at over its stand, which a body cannot stand in, and left or taken, the rest thinning away, a want is written and answered, and stepping off is a new game made of them that wakes inside the crypt on one line that goes by itself; dying there wakes you by the slab; and skipping the glass skips the crypt',
    op.born === 'man/mark/pale/tail/ash/full/man/1.06 woman/mark/pale/long/ash/none/woman/1.03 Markwoman woman/coast/olive/long/red/none/woman/0.965 true 1' && op.look === 'look,false,true,true,true false false {"sex":"man","people":"gate","skin":"tan","hair":"tail","tint":"grey","beard":"full","voice":"woman","build":"broad"} 13081206,short,2759700,,, 11566938,tail,8749952,8749952,true,1.12 turned 0,0,false,false,2'
    && op.glass === 'hello,true,true,,0,false' && op.rim && op.stand === 0.76 && op.seen === 'inspect,false,true,true,The bow, inspect,false,true,true,The staff, glass,true,false,false,The staff, true' && op.took === 'picked worn_bow sword,staff,wand false []' && op.asked === 'name [] Maren… glass [sword,bow,staff,wand] want That may be a first go' && op.woke === 'false,Maren,bow,breakfast man/gate/tan/tail/grey/full/woman/broad 11566938,tail,8749952,8749952,true,1.12,worn_bow,true,20,crypt 0 false,true,true,false,true,true'
    && op.line === 'Stone under your back. A bow laid at your side with its arrows, the way they lay a hunter’s.' && op.held === false && op.stood === true && op.eyes === 'false,true,true,true' && op.gone === true
    && op.died === 'crypt,false,false,true' && op.skipped === 'vale bald fair bald false,true,12,bread2+leather_cap1,true', JSON.stringify(op));

  /* Varek's first meeting, the writers' two drafts on a stage (game/feast.js, story/draft.js; Session 3431): every line and
     every choice of both drafts is reached by somebody, and no `when` of theirs goes unread; he walks down, sits and the
     talk waits for him; draft A's page counts your deaths where you wake; in B he stands there if you let him and not
     if you do not; and the stage is gone when another jump begins */
  const feast = await page.evaluate(async () => {
    const D = await import('/src/story/draft.js'), { Talk } = await import('/src/game/quests.js'), out = { missed: [], paths: 0 }, was = G.noDraw; G.noDraw = true;
    for (const id of ['varek-a', 'varek-b']) {
      const d = await D.loadDraft(id), seen = new Set();
      const go = (setup, path) => {
        const M = D.meeting(setup), t = D.treeOf(d, M); let nid = t.root();
        for (let step = 0; step < 40; step++) {
          const n = t.nodes[nid], text = n[0](), opts = n[1].filter((o) => o[2]());
          seen.add(nid + ':' + d.nodes[nid].say.findIndex((s) => D.filled(s.text, M) === text)); for (const o of opts) seen.add(nid + '>' + o[0]);
          /* what a node tells (Session 3445): told in the panel's italics, and never offered as a choice */
          const tell = n[3] ? n[3]() : ''; if (tell) (d.nodes[nid].tell || []).forEach((s, i) => { if (D.filled(s.text, M) === tell) seen.add(nid + '~' + i); });
          if (step >= path.length) return opts.length;
          const o = opts[path[step]]; o[3](); nid = o[1]; if (!nid) return 0;
        }
        return 0;
      };
      for (const want of ['breakfast', 'home', 'debt', 'who', '']) for (const deaths of [0, 1, 7]) for (const gates of [true, false]) {
        const todo = [[]]; while (todo.length) { const path = todo.pop(), k = go({ want, deaths, gates }, path); out.paths++; for (let i = 0; i < k; i++) todo.push([...path, i]); }
      }
      for (const nid in d.nodes) { d.nodes[nid].say.forEach((s, i) => { if (!seen.has(nid + ':' + i)) out.missed.push(id + ' ' + nid + ' says ' + i); }); for (const o of d.nodes[nid].opts) { if (!seen.has(nid + '>' + o.label)) out.missed.push(id + ' ' + nid + ' > ' + o.label.slice(0, 30)); if (/^\((?:He|She|They|Your companion)\b/.test(o.label)) out.missed.push(id + ' ' + nid + ' offers a telling as a choice'); }
        (d.nodes[nid].tell || []).forEach((s, i) => { if (!seen.has(nid + '~' + i)) out.missed.push(id + ' ' + nid + ' tells ' + i); });
        /* and whatever a node tells of him is played by the scene (feast.js, `SHOWS`), but for the two that open on the table before he has come */
        if ((d.nodes[nid].tell || []).length && nid !== 'arrive' && nid !== 'down' && !(G.Feast.SHOWS[id] || {})[nid]) out.missed.push(id + ' ' + nid + ' is told and not shown'); }
    }
    out.unknown = D.unknown.join('; ');
    G.jump('bridge'); G.run(10, 1 / 30); const floors = G.Zones.vale.floors.length, e0 = G.errs.length, Fe = G.Feast, p = G.player, v = () => Fe.stage.varek;
    const sit = async (id) => { G.jump(id); await Fe.ready; G.run(110, 1 / 30); };
    /* (a choice is taken when what the node shows has been seen: the talk holds its words and its answers until then) */
    const through = (pick = () => 0) => { for (let i = 0; i < 400 && Talk.view; i++) { if (Talk.view.until > G.t) G.run(15, 1 / 30); else { Talk.pick(pick()); G.run(10, 1 / 30); } } G.run(330, 1 / 30); };
    await sit('varek-a');
    out.open = [Fe.state.at, Talk.view && Talk.view.name, Talk.view && Talk.view.options.length, v().at, p.pose !== null, G.control].join();
    /* the cloak hangs from the seated shoulders, not from where a standing body's were (Session 3465) */
    { const c = new THREE.Vector3(); p.rig.bones.chest.getWorldPosition(c); let top = -1e9; for (let i = 1; i < p.cape.p.length; i += 3) top = Math.max(top, p.cape.p[i]); out.cloak = top - c.y < 0.3 && top - c.y > 0.05; }
    Talk.pick(0); G.run(20, 1 / 30); G.hud.update(0.03); out.down = [Fe.state.at, v().at, v().rig.root.visible, v().st.y > Fe.stage.top + 3, G.hud.talk.classList.contains('held'), /steps off the edge/.test(Talk.view.tell), Talk.view.until > G.t, G.music].join();
    G.run(520, 1 / 30); out.sat = [Fe.state.at, v().at, Math.hypot(v().st.x - p.pos.x, v().st.z - p.pos.z).toFixed(1), Talk.view.name, G.hud.talk.classList.contains('on'), /^Good morning, Wanderer\./.test(Talk.view.text), Fe.state.hush > 0.95, G.post.hush.k > 0.95].join();
    through(); out.over = [Fe.state.at, v().at, Fe.state.M.got, Fe.state.M.page, document.querySelector('.feast').classList.contains('panel'), G.mouseFree, Fe.state.seen.join(' '), Fe.state.hush < 0.05, G.music || ''].join();
    Fe.read(Fe.state.M.deaths); out.first = Fe.state.page.text; Fe.shut();
    Fe.wake(); G.run(90, 1 / 30); Fe.read(Fe.state.M.deaths); out.woke = [Fe.state.at, G.control, Math.hypot(p.pos.x - 15.6, p.pos.z - 550.6) < 3, Fe.stage.sheet.visible, v().rig.root.visible, Fe.state.page.text].join(); Fe.shut();
    Fe.wake(); G.run(90, 1 / 30); Fe.read(Fe.state.M.deaths); out.again = Fe.state.page.text; Fe.shut();
    Fe.back(); G.run(60, 1 / 30); out.back = [Fe.state.at, Math.hypot(p.pos.x - Fe.FEAST.x, p.pos.z - Fe.FEAST.z) < 2, Fe.state.M.deaths].join();
    await sit('varek-b'); Talk.pick(0); G.run(540, 1 / 30); through();
    out.shown = Fe.state.seen.join(' ');
    Fe.wake(); G.run(90, 1 / 30); out.watched = [Fe.state.M.watch, v().at, v().rig.root.visible, Math.hypot(v().st.x - p.pos.x, v().st.z - p.pos.z) < 13, Fe.stage.sheet.visible].join();
    /* he watches, strikes your name out, shuts the book and is gone, and the world comes back; and at once if you go at him */
    { const hp = p.hp; let n = 0; G.run(30, 1 / 30); const watching = [Fe.state.phase, Fe.state.hush > 0.95].join(); while (v().at !== 'gone' && n++ < 600) G.run(1, 1 / 30); const took = n / 30; G.run(120, 1 / 30);
      Fe.wake(); G.run(70, 1 / 30); G.go(v().st.x + 3, v().st.z); n = 0; while (v().at !== 'gone' && n++ < 600) G.run(1, 1 / 30);
      out.struck = [watching, took > 2 && took < 7, v().rig.root.visible, n / 30 < 1.6, p.hp === hp].join(); G.run(120, 1 / 30); out.struck += ',' + (Fe.state.hush < 0.05); }
    Fe.back(); G.run(60, 1 / 30); Fe.begin({ want: '', deaths: 0, gates: false }); G.run(110, 1 / 30); Talk.pick(0); G.run(540, 1 / 30);
    out.late = /^Wanderer\. Don’t get up\.\n\nYou had the hammer/.test(Talk.view.text);
    through(() => Math.max(0, Talk.opts.findIndex((o) => o[1] === 'away')));
    Fe.wake(); G.run(90, 1 / 30); out.away = [Fe.state.M.watch, Fe.state.M.late, Fe.state.M.deaths, v().rig.root.visible, Fe.stage.sheet.visible].join();
    G.jump('bridge'); G.run(10, 1 / 30);
    out.gone = [!!G.feast, Fe.stage.g.visible, G.Zones.vale.floors.length - floors, p.pose || null, G.cinematic, G.mouseFree, G.errs.length - e0].join();
    G.noDraw = was; return out;
  });
  t.check('Varek at the feast: every line, telling and choice of both drafts can be reached, no telling is a choice and each is played; the world falls away to the two of you while he is there; the talk waits while he walks down the air and sits; A’s page counts the deaths where you wake; B’s Varek stands there if you let him, strikes your name out and goes (at once if you go at him), and not if you do not; and the stage goes when another jump begins',
    feast.missed.length === 0 && feast.unknown === '' && feast.cloak && feast.open === 'talk,,1,away,true,false' && feast.down === 'arrive,down,true,true,true,true,true,list' && feast.sat === 'talk,sit,1.6,Varek,true,true,true,true'
    && feast.over === 'after,gone,yes,true,true,true,sits sky q count leave goes,true,' && feast.shown === 'sky want list watch then leave goes' && feast.struck === 'watch,true,true,false,true,true,true' && feast.first === '7. Got breakfast. Came back anyway.' && feast.woke === 'wake,true,true,true,false,8. Got breakfast. Came back anyway.' && feast.again === '9. Got breakfast. Came back anyway.'
    && feast.back === 'after,true,9' && feast.watched === 'true,near,true,true,true' && feast.late && feast.away === 'false,false,1,false,false' && feast.gone === 'false,false,0,,false,false,0', JSON.stringify(feast));

  /* the crypt (Session 3275; docs/story/the-crypt.md): its rooms can be walked from the stair's foot to the door with
     one jump at the gap and one at the ledge, once what is shut is open (Session 3785: the check after the fight's is of that); nobody stands in its rock; and the door is pushed open onto the hill */
  const cr = await page.evaluate(async () => {
    /* you rise through your own eyes (Session 3293): the view is your head's and your body is not drawn until you stand, and then it is given back */
    G.jump('crypt-slab'); G.run(150, 1 / 30); const p = G.player, rising = [G.control, !!p.hidden, !!G.cam.cut, G.camera.position.y < 1.2].join(); G.run(190, 1 / 30); const out = { woke: [G.zone, G.control, !G.cinematic, p.grounded].join() + ' ' + rising + ' ' + [!!p.hidden, !!G.cam.cut].join() };
    /* the walk is of the rooms: the dead are down for it, and what is shut stands open */
    const { spawnFoes } = await import('/src/actors/foes.js');
    G.jump('crypt-stair'); for (let i = 0; i < 7; i++) G.S.w.dead['crypt:' + i] = true; G.S.w.flags.crypt_grille = G.S.w.flags.crypt_shrine = true; spawnFoes(); G.run(60, 1 / 30); G.cam.yaw = 0; p.yaw = 0; G.hold('forward', true); let rock = 0;
    for (let i = 0; i < 2200 && p.pos.z > -127.6; i++) {
      G.cam.yaw = p.pos.z < -50 && p.pos.z > -53.5 ? Math.atan2(p.pos.x - 3.4, 2) : p.pos.z < -71 && p.pos.z > -77 ? Math.atan2(p.pos.x - 1.7, 2) : Math.atan2(p.pos.x, 3);   /* down the middle, round the low wall by its east end and round the wayshrine */
      if (p.grounded && ((p.pos.z < -13.0 && p.pos.z > -13.4) || (p.pos.z < -18.2 && p.pos.z > -18.7 && p.pos.y < 1.5))) G.tap('jump');
      G.run(1, 1 / 30); if (G.Zones.crypt.groundAt(p.pos.x, p.pos.z, 1e9) > 30) rock++;
    }
    G.hold('forward', false); G.run(70, 1 / 30);
    out.door = [Math.round(p.pos.y), p.pos.z < -127, G.prompt && G.prompt.label, rock, p.hp === p.hpMax].join();
    G.tap('interact'); G.run(220, 1 / 30);
    out.hill = [G.zone, Math.round(p.pos.x), Math.round(p.pos.z), G.control, !!G.S.w.flags.crypt_left, G.sky.dome.visible, G.crypt.group.visible].join();
    /* what is in it (Session 3276): the chest's gifts, the box's torch and the box nothing points at; and the one line at
       the foot of the screen, which is there when a thing is wanted and gone when it is done */
    const { equip } = await import('/src/game/state.js'), T = () => (G.hud.tutor.classList.contains('on') ? G.hud.tutor.textContent : '-'), has = () => G.S.c.inv.filter((q) => /cap|bread|torch|yarrow/.test(q[0])).map((q) => q.join('')).join() + ' ' + G.S.c.gold;
    const open = (x, y, z) => { p.pos.set(x, y, z); G.run(70, 1 / 30); const l = G.prompt && G.prompt.label; G.tap('interact'); G.run(12, 1 / 30); return l; };
    G.jump('crypt-slab'); G.run(340, 1 / 30); out.lines = [T()]; for (let i = 0; i < 20; i++) { G.cam.yaw += 0.08; G.run(1, 1 / 30); } out.lines.push(T());
    /* what a chest holds is thrown out and lies there (Session 3294; his note of 17 Dec 2026): none of it is yours until you
       walk to it, the line at the foot of the screen says so, it is the world's meanwhile (the ground is made again
       from the world's row, as a load makes it), and near it, it comes to you. `walk` goes to each thing lying in turn */
    const lies = () => G.S.w.drops.map((d) => d.id + d.n).join(), walk = () => { for (const d of [...G.S.w.drops]) { p.pos.set(d.x, d.y, d.z); G.run(50, 1 / 30); } G.run(20, 1 / 30); };
    G.jump('crypt-offering'); G.run(40, 1 / 30); out.things = [has(), open(2.3, 3, -33)];
    p.pos.set(-2.4, 3, -31.6); G.run(70, 1 / 30); out.fell = [lies(), has(), T(), G.Drops.live.length].join(' | '); G.Drops.sync(); out.fell += ' | ' + G.Drops.live.length + ' ' + G.Drops.live.every((e) => e.d.zone === 'crypt');
    walk(); out.things.push(has(), T());
    equip('leather_cap'); G.run(4, 1 / 30); out.things.push(T(), open(-2.4, 3, -31.6)); walk(); out.things.push(open(7.6, 3.6, -57.3)); walk(); out.things.push(has());
    /* and each chest is the kind its best thing makes it (Session 3295), hollow under a lid that lifts */
    out.kinds = G.chests.filter((c) => ['vale', 'gate', 'crypt'].includes(c.zone)).map((c) => c.def.id + ':' + c.def.kind).sort().join();   /* the vale's and its rooms': another region's are made when it is first loaded, which this page may have done */
    return out;
  });
  t.check('the crypt: you wake on the slab through your own eyes and stand by it with the game in your hands, its rooms are walked from the stair to the door, and the door opens onto the hill',
    cr.woke === 'crypt,true,true,true false,true,true,true false,false' && cr.door === '6,true,Push the door open,0,true' && cr.hill === 'vale,6,540,true,true,true,false', JSON.stringify(cr));
  /* every chest of the vale and its rooms, and the kind its best thing makes it. One chest a line, in alphabetical order:
     a new chest is added in its alphabetical place, so that two sessions edit different lines */
  const KINDS = [
    'aqueduct:gilt',
    'barn:bound',
    'barrow:bound',
    'boulders:bound',
    'caravan:bound',
    'chapel:bound',
    'cliffstair:gilt',
    'climb:bound',
    'columns:bound',
    'crannog:reliquary',
    'crypt-box:plain',
    'crypt-gifts:bound',
    'crypt-ledge:bound',
    'crypt-niche:plain',
    'crypt:plain',
    'den:bound',
    'dovecote:bound',
    'engine:bound',
    'falls:plain',
    'farmstead:bound',
    'gate-behind:plain',
    'gate-floor:bound',
    'gate-perch:bound',
    'gate-pier:gilt',
    'gate-secret:gilt',
    'gate-spur:gilt',
    'gate-vault:gilt',
    'gate-well:plain',
    'hermit:plain',
    'hollow:bound',
    'huntlodge:bound',
    'jetty:bound',
    'keepworks:bound',
    'ledge:bound',
    'loft:bound',
    'mast:bound',
    'mill:bound',
    'minehead:bound',
    'nave:gilt',
    'netshed:plain',
    'oldoak:reliquary',
    'quarry:bound',
    'rath:bound',
    'roof:bound',
    'roundtower:bound',
    'ruin:reliquary',
    'shrine:bound',
    'sinkhole:bound',
    'skerry:bound',
    'stack:gilt',
    'stones:bound',
    'theatre:bound',
    'tiltyard:bound',
    'tor-east:bound',
    'tor-knoll:bound',
    'tor-rise:bound',
    'tor-river:bound',
    'tor:bound',
    'whale:bound',
    'woodcut:bound',   /* (it holds a cloak since Session 3640) */
    'wreck-top:gilt',
    'wreck:bound',
  ].join(',');
  t.check('the crypt: a line at the foot of the screen names the key for what is wanted and goes when it is done; what the chest, the box and the hidden box hold is thrown out, lies on the floor as the world’s, and is yours when you walk to it; and each chest in the game is the kind its best thing makes it',
    cr.lines.join('|') === 'MouseLook around|W A S DWalk' && cr.things.join('|') === ' 0|Open the chest|leather_cap1,bread2 12|IOpen your pack and put the cap on|-|Open the box|Open the box|leather_cap1,bread2,torch1,yarrow2 24'
    && cr.fell === 'crypt_key1,leather_cap1,bread2,gold5,gold5,gold1,gold1 |  0 | W A S DWalk to what fell out to pick it up | 7 | 7 true'
    && cr.kinds === KINDS, JSON.stringify([cr.lines, cr.things, cr.fell, cr.kinds]));

  /* the fight (Session 3278): the first of the dead is beyond the low wall and walks round it; when it is down, and
     down for good, the other two are let in and come looking */
  const fi = await page.evaluate(() => {
    G.jump('crypt-hall'); G.run(30, 1 / 30); const p = G.player, f = G.foes.find((x) => x.id === 'crypt:0'), T = () => (G.hud.tutor.classList.contains('on') ? G.hud.tutor.textContent : '-'), out = {};
    out.first = [G.foes.filter((x) => x.zone === 'crypt' && x.pos.z > -70).length, f.hpMax, f.power, f.pos.z < -52].join();
    p.pos.set(0, 3.6, -46.5); G.cam.yaw = 0; let balked = false, i = 0, far = '';
    for (; i < 900 && f.dist(p) > 2.6; i++) { G.run(1, 1 / 30); if (!far && f.ai === 'fight' && f.dist(p) < 8) { G.run(1, 1 / 30); far = Math.round(f.dist(p)) + ' ' + T(); } balked = balked || f.balked || f.ai === 'return'; }
    out.round = [i < 900, balked, f.pos.z > -52, far, T(), !!p.target, p.hp === p.hpMax].join();
    const b = G.bot('crypt:0', 60, 0.7); G.noDraw = true; G.run(100, 1 / 30);
    out.next = [b.foeDead, !!G.S.w.dead['crypt:0'], G.foes.filter((x) => /^crypt:[12]$/.test(x.id) && x.ai === 'fight').length].join();
    return out;
  });
  t.check('the crypt’s fight: one of the dead, at half health and half harm, walks round the low wall to you, and you are told to lock on while it comes and, locked on or not, to strike when it is at hand; when it is down the other two come',
    fi.first === '1,31,5.5,true' && fi.round === 'true,false,true,8 TabLock on,Left clickStrike,false,true' && fi.next === 'true,true,2', JSON.stringify(fi));

  /* with a bow the first shots are free, and the line that says how to shoot comes while they are (Session 3882) */
  const fb = await page.evaluate(() => {
    G.jump('crypt-hall-bow'); G.run(30, 1 / 30); const p = G.player, f = G.foes.find((x) => x.id === 'crypt:0'); p.pos.set(0, 3.6, -46.5); G.cam.yaw = 0;
    for (let i = 0; i < 300 && f.dist(p) > 8.5; i++) G.run(1, 1 / 30); G.run(1, 1 / 30); return Math.round(f.dist(p)) + ' ' + G.hud.tutor.textContent;
  });
  t.check('the crypt’s fight with a bow: told how to draw and let go while the enemy is still eight metres off', /^8 Hold left clickDraw/.test(fb), fb);

  /* the crypt cannot be left without a chest opened and a rest taken (Session 3785; his word, 27 Dec 2026). The grille and the
     stone door each hold a body that runs at them; the key is in the chest, opens the one and is gone; the rest opens the other
     and is where you wake if you fall beyond it; and the way out gives back the hill's wayshrine */
  const shut = await page.evaluate(async () => {
    const p = G.player, was = G.noDraw, out = {}, wait = () => new Promise((r) => setTimeout(r, 0)), has = () => G.S.c.inv.some((q) => q[0] === 'crypt_key'); G.noDraw = true;
    const T = () => (G.hud.tutor.classList.contains('on') ? G.hud.tutor.textContent : '-'), run = (x, z, n = 90) => { G.cam.yaw = p.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); G.hold('forward', true); for (let i = 0; i < n; i++) { G.cam.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); if (i % 15 === 5) G.tap('jump'); G.run(1, 1 / 30); } G.hold('forward', false); G.run(8, 1 / 30); };
    G.jump('crypt-chest'); G.run(40, 1 / 30); out.told = T(); run(0, -45); const at = p.pos.z; out.grille = [at > -37.3, G.prompt && G.prompt.label].join(); G.tap('interact'); G.run(6, 1 / 30); out.locked = !!G.S.w.flags.crypt_grille;
    p.pos.set(2.3, 3, -33); G.run(10, 1 / 30); G.tap('interact'); G.run(70, 1 / 30); G.Drops.gather(); G.run(4, 1 / 30); out.key = [has(), T()].join();
    p.pos.set(0, 3, -36); G.run(10, 1 / 30); out.offer = G.prompt && G.prompt.label; G.tap('interact'); G.run(90, 1 / 30); out.open = [!!G.S.w.flags.crypt_grille, has()].join(); run(0, -45, 60); out.through = p.pos.z < -39;
    G.jump('crypt-rest'); G.run(40, 1 / 30); const hurt = [Math.round(p.hp), p.flasks].join(); p.pos.set(0, 3.6, -78.4); G.run(4, 1 / 30); out.rest = T(); run(0, -86); out.slab = p.pos.z > -80.4;
    p.pos.set(0, 3.6, -73.2); G.run(10, 1 / 30); out.light = G.prompt && G.prompt.label; G.tap('interact'); G.run(4, 1 / 30); await wait(); G.run(150, 1 / 30); out.rested = [hurt, p.hp === p.hpMax, p.flasks === p.flaskMax, G.rest.on, G.S.w.restAt, !!G.S.w.flags.crypt_shrine, G.rest.options().some((o) => o.id === 'time' || o.id === 'travel')].join(); G.rest.leave(); G.run(30, 1 / 30);
    p.pos.set(0, 3.6, -78.4); run(0, -86, 40); out.past = p.pos.z < -80.6; p.sneak = false;
    p.pos.set(0, 3.6, -105); p.hp = 0; p.onDie(null); /* (asked for before the death's page opens at 2.8 s: left open, it hides every later check's prompts) */ for (let i = 0; i < 300 && (p.dead || !G.control); i++) { G.run(1, 1 / 30); if (i === 60) G.emit('respawn'); await wait(); } out.woke = [G.zone, p.dead, Math.round(p.pos.x), Math.round(p.pos.z), p.hp === p.hpMax, !!G.S.w.dead['crypt:0'], !!G.panelOpen].join();
    /* the two at prayer: crouched behind each nobody stirs, and upright they rise */
    G.jump('crypt-quiet'); G.run(20, 1 / 30); const up = () => G.foes.filter((f) => /^crypt:[34]$/.test(f.id) && f.ai === 'fight').length; p.sneak = true;
    for (const [x, z] of [[2.2, -86], [2.2, -93.5], [0, -95], [-2.2, -96.2], [-2.2, -99.5]]) { let n = 0; while (Math.hypot(p.pos.x - x, p.pos.z - z) > 0.4 && n++ < 400) { G.cam.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); G.hold('forward', true); G.run(1, 1 / 30); } } G.hold('forward', false); out.quiet = [p.sneak, up(), Math.round(p.pos.z)].join(); p.sneak = false; p.pos.set(0, 3.6, -90); G.run(40, 1 / 30); out.loud = up();
    G.jump('crypt-door'); G.run(20, 1 / 30); p.pos.set(0, 6, -127.4); G.run(10, 1 / 30); G.tap('interact'); G.run(220, 1 / 30); out.hill = [G.zone, G.S.w.restAt].join(); out.errs = G.errs.length; G.noDraw = was; return out;
  });
  t.check('the crypt is not left without a chest and a rest: the grille holds you and says it is locked, its key is in the chest and is used up; the stone door holds you until you have rested, healed and with a full flask; one who falls past it wakes at the shrine; two at prayer are crept past or roused; and the way out gives back the hill’s wayshrine',
    shut.told === 'The way on is locked. Look in the chest' && shut.grille === 'true,Try the grille' && !shut.locked && /^true/.test(shut.key) && !/locked/.test(shut.key) && shut.offer === 'Unlock the grille' && shut.open === 'true,false' && shut.through
    && /^ERest here/.test(shut.rest) && shut.slab && shut.light === 'Light the wayshrine' && shut.rested === '42,1,true,true,true,shrine:first,true,false' && shut.past && shut.woke === 'crypt,false,0,-73,true,true,false' && shut.quiet === 'true,0,-99' && shut.loud > 0 && shut.hill === 'vale,crypt' && shut.errs === 0, JSON.stringify(shut));

  /* what a chest holds, by rule (Session 3396; backlog 1.14, "loot by tier in a chest"): one whose place wrote no fill
     is filled from its tier and how hard it is to reach, off a stream of its own id. Asked with both regions' chests
     made: the Deepwood is gone to first, for nothing before this need have been there (Session 4080) */
  const fills = await page.evaluate(async () => {
    { const { showZone } = await import('/src/game/play.js'); showZone('deepwood'); showZone('vale'); }
    const { LOOT, gradeOf, fillChest, holdTreasure } = await import('/src/game/loot.js'), { ITEMS } = await import('/src/game/state.js'), out = {};
    const by = (id) => G.chests.find((c) => c.def.id === id).def, worth = (d) => (d.gold || 0) + (d.loot || []).reduce((v, q) => v + ITEMS[q[0]].value * q[1], 0), said = (d) => d.gold + ' ' + d.loot.map((q) => q.join('')).sort().join();
    const ruled = G.chests.map((c) => c.def).filter((d) => d.reach !== undefined);
    /* a lock is one step of reach (Session 3398), and the outlaws' three are locked (Session 3432; his A on #2848) */
    const { LOCKS } = await import('/src/game/play.js'), locked = (d) => !!(d.lock || LOCKS[d.id]), eff = (d) => Math.min(3, d.reach + (locked(d) ? 1 : 0)); out.locks = ruled.filter(locked).map((d) => d.id + ':' + (d.lock || LOCKS[d.id])).sort().join();
    out.n = ruled.length; out.zones = [...new Set(G.chests.map((c) => c.zone))].sort().join();
    out.purse = ruled.filter((d) => { const g = gradeOf(d.tier, eff(d)), k = d.small ? LOOT.box : 1; return !(d.gold >= Math.floor((LOOT.lo[0] + LOOT.lo[1] * g) * k) && d.gold <= Math.ceil((LOOT.hi[0] + LOOT.hi[1] * g) * k) && d.loot.length && d.loot.every((q) => ITEMS[q[0]])); }).map((d) => d.id).join();
    /* a chest's fill is its own (the follow-up to Session 3396): the rule asked for the chest alone answers what it holds, whatever else has been made */
    out.own = ruled.filter((d) => said(d) !== said(d.treasure ? holdTreasure({ id: d.id }) /* (the eight that hold a treasure are filled by hand, and as surely; Session 3859) */ : fillChest({ id: d.id, tier: d.tier, reach: d.reach, small: d.small }, locked(d)))).map((d) => d.id).join();
    out.road = ruled.filter((d) => d.reach === 0 && d.loot.some((q) => /weapon|shield|head|body|hands|legs|charm/.test(ITEMS[q[0]].type))).length;
    const geared = (d) => !!d.treasure /* (one of the eight is a cloak; Session 3859) */ || d.loot.some((q) => /weapon|shield|head|body|hands|legs|charm/.test(ITEMS[q[0]].type)); out.climbs = ruled.filter((d) => d.reach >= 2 && !geared(d)).length;
    out.ends = [by('crypt').tier, by('crypt').reach, by('crypt').kind, worth(by('crypt')) < 60, by('dw-mere-rock').tier, by('dw-mere-rock').reach, by('dw-mere-rock').kind === 'reliquary', worth(by('dw-mere-rock')) > 3 * worth(by('crypt')), worth(by('dw-cave')) > worth(by('dw-road')), worth(by('tor')) > worth(by('crypt'))].join();
    out.hand = [said(by('crypt-gifts')), said(by('crypt-box')), said(by('crypt-niche')), said(by('ruin'))].join(' | ');
    /* the two jump-ins stand at the rule's two ends, each before its chest; and one opened is opened for good: a
       second asking of the rule gives what the first did, and an opened chest is offered to nobody */
    const before = (id) => { G.jump(id); G.run(90, 1 / 30); return G.prompt && G.prompt.type === 'chest' ? G.prompt.c.def.id : '-'; };
    out.jumps = [before('loot-tiers'), before('loot-tiers-top')].join(); const was = said(by('dw-mere-rock'));
    G.tap('interact'); G.run(40, 1 / 30); out.thrown = G.S.w.drops.length > 2 && !!G.S.w.taken['chest:dw-mere-rock']; G.player.pos.x += 0.01; G.run(90, 1 / 30); out.again = !G.prompt && said(by('dw-mere-rock')) === was; out.errs = G.errs.length;
    return out;
  });
  t.check('a chest’s fill follows its place: every chest no place filled by hand holds a purse of its tier and reach and things the game has, a lock counting as a step of reach and the outlaws’ three chests locked, each one’s fill is read from that chest alone, none beside a road holds gear and every one up a climb, behind a fight or reached by a power alone does, the hard ones are worth more than the easy and the best over three times the least; the crypt’s and the quest’s keep what was written for them; the two jump-ins stand before the least and the best, and one opened gives nothing twice',
    fills.n >= 34 && fills.climbs === 0 && ['crypt', 'deepwood', 'gate', 'gate2', 'vale'].every((z) => fills.zones.split(',').includes(z)) /* the lesser gate's three (Session 3437); these five are among them, and a region's first chest breaks nothing (Session 3580) */ && fills.purse === '' && ['dw-mere-camp:2', 'farmstead:1', 'loft:2'].every((k) => fills.locks.split(',').includes(k)) /* the three named, among however many are locked: Greywatch's strongbox is a fourth (Session 3481) */ && fills.own === '' && fills.road === 0 && fills.ends === '1,0,plain,true,2,3,true,true,true,true'
    && fills.hand === '12 bread2,crypt_key1,leather_cap1 | undefined torch1 | 12 blue_cloak1,yarrow2 | 34 strongbox1' /* (the first cloak is in the crypt's last box; Session 3640) */ && fills.jumps === 'crypt,dw-mere-rock' && fills.thrown && fills.again && fills.errs === 0, JSON.stringify(fills));

  // The ladder of metals (Session 3950; docs/design/metals.md): nothing is found over your level, whatever the place or the luck, and what would have
  // been is the best you may have, never nothing; a chest opened twice gives the same; and what a place would give without the rule is not changed by it.
  const metals = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), L = await import('/src/game/loot.js'), M = await import('/src/game/metals.js'), out = {}, was = St.S.c.level, box = [];
    for (let i = 0; i < 240; i++) box.push({ id: 'try:' + i, tier: 1 + i % 3, reach: (i >> 2) % 4 });
    const raw = box.map((d) => L.fillChest(d, false)), steps = (at) => { St.S.c.level = at; return box.flatMap((d, i) => { const f = L.fillNow(d, false), n = (q) => q.loot.reduce((s, v) => s + v[1], 0); if (n(f) !== n(raw[i]) || JSON.stringify(f) !== JSON.stringify(L.fillNow(d, false))) out.lost = d.id; return f.loot.map(([id]) => M.stepOf(id)).filter(Boolean).map((q) => q[1]); }); };
    out.top = [1, 2, 4, 5, 9, 10, 17, 18, 40].map((n) => Math.max(...steps(n))).join();
    St.S.c.level = 4; out.foes = [...Array(600).keys()].map((i) => L.carriedBy({ id: 'try:' + i, type: 'dead', grade: 4, team: 'foe', zone: 'vale' }, 1)).filter(Boolean); out.foe = out.foes.length > 90 && out.foes.length < 270 && out.foes.every((id) => M.stepOf(id)[1] <= 1); out.foes = out.foes.length;
    out.crypt = L.carriedBy({ id: 'try:1', type: 'dead', grade: 5, team: 'foe', zone: 'crypt' }, 1); out.held = L.foundAs('warden_brand', 'x', 9);
    out.rows = Object.values(M.LINES).flat().filter((id) => !St.ITEMS[id]).join() || 'all'; out.rare = M.STEPS.every((s, i) => i < 3 || Object.values(M.LINES).every((l) => !l[i] || St.rarity(l[i]) === s.rare));
    out.better = Object.entries(M.LINES).filter(([k, l]) => !k.startsWith('light') && l.some((id, i) => { const a = St.ITEMS[l[i - 1]], b = St.ITEMS[id], v = (q) => (q.dmg || 0) + (q.armor || 0) + (q.guard ? 1 - q.guard : 0); return i && (v(b) < v(a) || (/staff|wand/.test(k) ? v(b) !== v(a) : v(b) === v(a) && !(a.heavy && !b.heavy) /* (mithril's helm stops what steel's does, and weighs nothing) */)); })).map(([k]) => k).join() || 'each';
    St.S.c.level = was; const got = []; for (const n of [4, 5, 10]) { G.jump('metal-chest-' + n); G.run(60, 1 / 30); G.hold('forward', true); G.run(20, 1 / 30); G.hold('forward', false); G.run(20, 1 / 30); G.tap('interact'); G.run(60, 1 / 30); got.push(St.S.w.drops.map((d) => M.stepOf(d.id)).filter(Boolean).map((q) => q[1]).join('')); } out.chest = got.join(); out.errs = G.errs.slice(); return out;
  });
  t.check('no metal is found over your level, in a chest or on an enemy: the best you may have comes in its place, the same each time; each step is better than the last, but a staff’s and a wand’s harm, and the one chest gives iron at level 4, steel at 5 and mithril at 10',
    metals.top === '0,1,1,2,2,3,3,4,4' && !metals.lost && metals.foe && metals.crypt === null && metals.held === 'warden_brand' && metals.rows === 'all' && metals.rare && metals.better === 'each' && metals.chest === '111,222,333' && !metals.errs.length, JSON.stringify(metals));

  /* the eight treasures (Session 3859): each lies in one chest and no other, one opened before they were made gives its owner the treasure and nothing twice, and each does its one thing */
  const prize = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, dt = 1 / 30, out = {}; G.noDraw = true; G.hud.drawMini = () => {};
    const St = await import('/src/game/state.js'), { TREASURE, treasureLeft } = await import('/src/game/loot.js'), { Shots } = await import('/src/game/shots.js'), ids = Object.values(TREASURE).map((q) => q[0]).sort();
    G.jump('sea-perch-chest'); G.run(20, dt);
    out.once = ids.length === new Set(ids).size && ids.join() === Object.keys(St.ITEMS).filter((id) => St.ITEMS[id].treasure).sort().join() && ids.every((id) => G.chests.filter((c) => (c.def.loot || []).some((q) => q[0] === id)).every((c) => TREASURE[c.def.id] && TREASURE[c.def.id][0] === id));
    out.held = G.chests.filter((c) => TREASURE[c.def.id] && !(c.def.treasure === TREASURE[c.def.id][0] && c.def.loot[0][0] === c.def.treasure)).map((c) => c.def.id).join();
    /* a save from before: the chest is open and its iron gone. It is shut again, and holds the treasure alone */
    const c = G.chests.find((q) => q.def.id === 'sea-perch'), T = G.S.w.taken, key = 'chest:sea-perch', lies = () => G.S.w.drops.map((d) => d.id).sort().join(); T[key] = 1; delete T[key + ':treasure']; (await import('/src/game/play.js')).showZone('sea'); G.run(20, dt);
    G.tap('interact'); G.run(30, dt); out.old = lies() === 'captains_needle' && !!T[key + ':treasure'] && !treasureLeft(c.def, T); G.S.w.drops.length = 0; G.Drops.sync(); G.run(60, dt); G.player.pos.x += 0.01; G.run(30, dt); out.shut = !G.prompt || G.prompt.type !== 'chest';
    /* a new one gives the whole of it */
    delete T[key]; delete T[key + ':treasure']; G.jump('sea-perch-chest'); G.run(20, dt); G.tap('interact'); G.run(40, dt); out.fresh = G.S.w.drops.filter((d) => d.id === 'captains_needle').length + ',' + G.S.w.drops.filter((d) => d.id === 'ember').length;
    St.give('captains_needle', 1, true); St.equip('captains_needle'); G.run(930, dt); const b = G.treasures.bearing(G.player); out.needle = !!b && b.id !== 'perch' && St.blowsLeft('captains_needle') < 60;
    G.jump('treasures'); G.run(20, dt); const p = G.player; for (const id of ids) if (!St.count(id)) St.give(id, 1, true);
    /* the bow's arrow is back in the quiver, and is lost like any other when the bow is cold */
    const shoot = () => { G.tap('attack'); let low = 99; for (let i = 0; i < 150; i++) { G.run(1, dt); low = Math.min(low, St.count('arrow')); } return [low, St.count('arrow')].join('-'); }, n = St.count('arrow');
    St.equip('swallow_bow'); G.run(15, dt); p.stam = 3; G.hold('attack', true); G.run(20, dt); G.hold('attack', false); out.tireless = p.mode === 'attack' && p.stam >= 3; G.run(150, dt); p.stam = p.stamMax; out.bow = shoot() === `${n - 1}-${n}`; G.S.c.warm.swallow_bow = 0; St.recalc(); out.bowCold = shoot() === `${n - 1}-${n - 1}`;
    /* the shield sends back what it guards, with the harm it came with, and only while it is warm */
    St.equip('iron_sword'); St.equip('still_shield'); G.run(15, dt); const f = { team: 'foe', power: 15, zone: G.zone, scale: 1, swingN: 0, onParried() {}, pos: new THREE.Vector3(p.pos.x + p.fx * 12, p.pos.y, p.pos.z + p.fz * 12), fx: -p.fx, fz: -p.fz, centre(v) { return v.set(this.pos.x, this.pos.y + 1, this.pos.z); } };
    const sent = () => { p.stam = 60; p.stamT = G.t; G.hold('block', true); G.run(20, dt); const had = p.stam; const a = new THREE.Vector3(f.pos.x, f.pos.y + 1.2, f.pos.z); Shots.loose(f, a, Shots.aim(a, new THREE.Vector3(p.pos.x, p.pos.y + 1.1, p.pos.z), 30, new THREE.Vector3()), { name: 'check', shot: true, dmg: 1 }, 1); let s = null; for (let i = 0; i < 40 && !s; i++) { G.run(1, 1 / 60); s = Shots.flying.find((q) => q.att === p); } G.hold('block', false); out.breath = s ? p.stam >= had : out.breath; G.run(50, dt); return s ? Math.round(s.def.dmg * p.power) : 0; };
    out.shield = sent(); G.S.c.warm.still_shield = 0; St.recalc(); G.run(2, dt); out.shieldCold = sent();
    /* the cloak: how fast one sinks under it, warm and cold */
    const sink = (w) => { G.S.c.warm.rings_cloak = w; St.recalc(); G.go(152, -78, 0); p.pos.y += 60; p.vel.set(0, 0, 0); p.mp = p.mpMax; G.hold('jump', true); G.hold('forward', true); G.run(20, dt); const y = p.pos.y; G.run(60, dt); const g = p.gliding; G.hold('jump', false); G.hold('forward', false); const v = (y - p.pos.y) / 2; G.go(152, -78, 0); p.vel.set(0, 0, 0); G.run(10, dt); return g ? v : 0; };
    St.equip('rings_cloak'); const w = sink(45), k = sink(0); out.cloak = w > 0 && w < k * 0.6 && w > k * 0.4;
    /* the gloves: the same ledge, sooner and for nothing; and no higher a one */
    const pull = () => { G.go(152, -78, 0); G.run(4, dt); const s = p.stam = 40; p.mantle({ x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z - 1 }, 0); let i = 0; const cost = s - p.stam; while (p.mode === 'mantle' && i < 90) { G.run(1, 1 / 60); i++; } return [i, cost]; };
    const bare = pull(); St.equip('crag_gloves'); G.run(2, dt); const horn = pull(); out.gloves = bare[1] > 0 && horn[1] === 0 && horn[0] < bare[0] * 0.8;
    /* and a ledge gone past at any speed is caught, at a slow frame as at a quick one, by the gloves alone */
    { const Z = (await import('/src/world/collide.js')).Zones.vale, b = { x: 152, z: -83 }, y0 = Z.groundAt(152, -83, 1e3); const rock = [Z.box(152, -83, 3, 3, 0, y0 - 2, y0 + 29.9), Z.floor(152, -83, 3, 3, 0, y0 + 30)]; const drop = (h) => { p.block = false; p.act = null; p.mode = 'move'; p.pos.set(152, y0 + 33, -79.5); p.yaw = G.cam.yaw = 0; p.vel.set(0, -24, 0); p.grounded = false; p.airT = 1; p.hp = p.hpMax; p.mp = 0; G.hold('forward', true); let got = false; for (let i = 0; i < 120 * (1 / 30) / h && !got && p.pos.y > y0 + 26; i++) { G.run(1, h); got = p.mode === 'mantle'; } G.hold('forward', false); if (!got) { G.go(152, -78, 0); p.vel.set(0, 0, 0); } G.run(40, dt); return got; }; const q = [drop(1 / 60), drop(1 / 20)]; G.S.c.equip.hands = null; St.recalc(true); G.run(2, dt); q.push(drop(1 / 60)); out.caught = q.join(); St.equip('crag_gloves'); rock[0].dead = true; rock[1].y = -1e9; }
    /* the boots: over the bay, a hard swim */
    const swim = () => { G.go(sea[0], sea[1], sea[2]); p.pos.y = 0; p.vel.set(0, 0, 0); G.run(30, dt); p.stam = 50; G.hold('forward', true); G.hold('sprint', true); G.run(30, dt); const x = p.pos.x, z = p.pos.z, s = p.stam; G.run(30, dt); const o = [p.afloat, Math.hypot(p.pos.x - x, p.pos.z - z), s - p.stam]; G.hold('forward', false); G.hold('sprint', false); return o; };
    let sea = null; for (let x = -900; x < 900 && !sea; x += 40) for (let z = -900; z < 900 && !sea; z += 40) { let deep = true; for (let q = -30; q <= 30; q += 10) for (let r = -30; r <= 30; r += 10) if (G.Land.heightAt(x + q, z + r) > -4) deep = false; if (deep) sea = [x, z, 0]; }
    const wet = swim(); St.equip('otter_boots'); G.run(2, dt); const otter = swim(); out.boots = wet[0] && otter[0] && otter[1] > wet[1] * 1.35 && otter[2] <= 0 && wet[2] > 0; out.swam = [wet, otter].map((q) => q.map((v) => +(+v).toFixed(1)).join()).join(' ');
    /* the lantern is lit in the dark and burns down; and the circlet is only worth a great deal */
    G.jump('treasures-night'); G.run(750, dt); out.lamp = G.treasures.lamp.r > 0.3 && St.blowsLeft('keepers_lantern') < 75; out.gold = St.ITEMS.dawn_circlet.value >= 2.5 * Math.max(...ids.filter((id) => id !== 'dawn_circlet').map((id) => St.ITEMS[id].value)) && !St.ITEMS.dawn_circlet.armor;
    /* the ladder of rarity (Session 3909): the treasures at its top and worth more than twice the best a shop has; nothing a shop sells is there, an errand's thing is on none of it, and every step holds some and none of them half */
    { const { SHOPS } = await import('/src/game/quests.js'), shop = [...new Set(Object.values(SHOPS).flatMap((l) => [...l]))], all = Object.keys(St.ITEMS), n = [0, 1, 2, 3].map((r) => all.filter((id) => St.ITEMS[id].type !== 'quest' && St.rarity(id) === r).length), dear = Math.max(...shop.map((id) => St.ITEMS[id].value)); out.steps = n.join();
      out.ladder = ids.every((id) => St.rarity(id) === 3 && St.ITEMS[id].value > 2 * dear) && shop.every((id) => St.rarity(id) < 3) && St.rarity('redmouth_rope') === 0 && n.every((k) => k > 0 && k < all.length / 2); }
    G.jump('rare-pack'); G.run(90, dt); G.Panels.update(dt); { const rows = [...document.querySelectorAll('.pn-row')].filter((r) => r.offsetParent && r.dataset.id !== 'flask'), of = (r) => +((/is-r(\d)/.exec(r.className) || [0, 0])[1]); out.pack = G.Panels.current === 'inventory' && rows.length >= 40 && rows.every((r) => of(r) === St.rarity(r.dataset.id) && !!r.querySelector('.pn-rk') === of(r) > 0) && rows.filter((r) => of(r) === 3).length === 5; } G.Panels.close();
    G.hud.drawMini = mini; G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the eight treasures lie in one chest each and in no other; one opened before they were made is shut again with the treasure alone in it, once; and each does its one thing while it is warm: the needle, the bow’s arrow, the shield’s answer, the slow glide, the quick climb, the hard swim, the light; the circlet does nothing and is worth the most',
    prize.once && prize.held === '' && prize.old && prize.shut && prize.fresh === '1,1' && prize.needle && prize.bow && prize.bowCold && prize.shield === 15 && prize.shieldCold === 0 && prize.tireless && prize.breath && prize.caught === 'true,true,false' && prize.ladder && prize.pack && prize.cloak && prize.gloves && prize.boots && prize.lamp && prize.gold && prize.errs === 0, JSON.stringify(prize));

  /* every thing a pool can give is a thing the game has whole (Session 3591): its row, a value, a kind there is a place
     for on the body, and something to be seen: a shape with triangles in it for the hand, a look for what is worn */
  const pooled = await page.evaluate(async () => {
    const { LOOT } = await import('/src/game/loot.js'), { ITEMS, slotOf, shapeOf } = await import('/src/game/state.js'), { heldItem } = await import('/src/actors/rig.js'), { handOf } = await import('/src/game/moves.js');
    const ids = [...new Set([1, 2, 3].flatMap((k) => LOOT.pools[k].map((q) => q[0])))], bad = [];
    for (const id of ids) {
      const it = ITEMS[id]; if (!it) { bad.push(id + ': no row'); continue; }
      if (!(it.value > 0)) bad.push(id + ': no value'); if (!slotOf(it)) bad.push(id + ': no kind');
      if (/weapon|shield/.test(it.type)) { if (!(heldItem(shapeOf(it)).geometry.attributes.position.count > 30)) bad.push(id + ': no shape'); if (it.type === 'weapon' && !(handOf(it) && it.dmg > 0)) bad.push(id + ': no hand'); }
      else if (it.type !== 'charm' && !(it.look && Object.keys(it.look).length)) bad.push(id + ': no look');
    }
    return { n: ids.length, bad: bad.join() };
  });
  t.check('every thing a chest’s pools can give has its row, a value, a kind that is worn or held, and a shape in the hand or a look on the body',
    pooled.n > 20 && pooled.bad === '', JSON.stringify(pooled));

  /* rising air (Session 3360; his answer of 8 Dec: a glide never climbs on its own, and lift comes from the world): one
     who glides into the column and turns at its middle is carried up, a glide beside it sinks, and one who only jumps
     in it is not lifted */
  const lift = await page.evaluate(() => {
    const p = G.player, dt = 1 / 60, was = G.noDraw, L = G.Lifts.list[0], out = {}; G.noDraw = true;
    const fly = (dx, turn) => {
      G.jump('lift'); G.run(10, dt); if (dx) G.go(p.pos.x + dx, p.pos.z, 0); G.run(10, dt); const y0 = p.pos.y;
      G.hold('forward', true); G.run(96, dt); G.tap('jump'); G.run(14, dt); G.hold('jump', true);
      for (let i = 0; i < 480; i++) { if (turn && Math.hypot(p.pos.x - L.x, p.pos.z - L.z) < 4) { G.hold('left', turn !== 'still'); G.hold('forward', turn !== 'still'); } if (p.grounded) G.hold('forward', false); G.run(1, dt); }
      for (const a of ['jump', 'left', 'forward']) G.hold(a, false);
      return Math.round(p.pos.y - y0);
    };
    out.zone = (G.jump('lift'), G.zone); out.turned = fly(0, true); out.spent = Math.round(p.mpMax - p.mp); out.beside = fly(L.r + 30, false); out.still = fly(0, 'still'); /* and one who stops in it goes up where they are (Session 3664) */
    G.jump('lift'); G.go(L.x, L.z, 0); G.run(20, dt); const y0 = p.pos.y; G.tap('jump'); let top = 0; for (let i = 0; i < 80; i++) { G.run(1, dt); top = Math.max(top, p.pos.y - y0); } out.jumped = +top.toFixed(1);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('rising air carries up a glider who turns in it, at a glide’s own cost, and nobody else: a glide beside it sinks and a jump in it is a jump',
    lift.zone === 'deepwood' && lift.turned > 25 /* 35 m in these eight seconds in a column 18 m across its radius (Session 3365); it was over 45 in one of 24 */ && lift.spent > 30 && lift.spent < 50 && lift.beside < 2 && lift.still > 25 && lift.jumped > 0.8 && lift.jumped < 1.6 && lift.errs === 0, JSON.stringify(lift));

  /* where the rising air stands and what it takes you to (Session 3395; world/updraft.js). Each route is flown from its
     jump-in on the pool a character with the powers has: run at the column, jump, glide, hold a turn at its middle,
     leave when high enough and fly at the crown. In the vale the great jump from the nearest sand, with a glide after
     it, comes in under the stack's rim; in the Deepwood a glide from the brow behind the crag comes in under its top,
     and the second column is not entered from the slope under it */
  const draft = await page.evaluate(() => {
    const p = G.player, dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    const yawTo = (x, z) => Math.atan2(-(x - p.pos.x), -(z - p.pos.z)), far = (o) => Math.hypot(p.pos.x - o.x, p.pos.z - o.z), up = () => ['forward', 'left', 'jump'].forEach((k) => G.hold(k, false));
    const ride = (col, T, leave, near = 11) => {   /* `near`: how far from the column's middle the jump is made */
      let turning = false, left = false;
      G.cam.yaw = p.yaw = yawTo(col.x, col.z); G.hold('forward', true);
      for (let i = 0; i < 600 && far(col) > near && p.wet < 0.3; i++) { G.cam.yaw = yawTo(col.x, col.z); G.run(1, dt); }
      G.tap('jump'); G.run(14, dt); G.hold('jump', true);   /* a turn is forward held with a side since Session 3677: a side alone is a drift */
      for (let i = 0; i < 4200 && !p.grounded && p.mp > 0; i++) { if (!turning && far(col) < 4) { turning = true; G.hold('left', true); } if (p.pos.y >= leave) { left = true; break; } G.run(1, dt); }
      G.hold('left', false); if (!left) { up(); return false; }
      G.hold('forward', true);
      for (let i = 0; i < 2400; i++) {
        G.cam.yaw = yawTo(T.x, T.z); const d = far(T), over = p.pos.y - T.top;
        G.hold('jump', !(over > 5.4 + 0.13 * Math.max(0, d - 3) && p.vel.y > -5));   /* too high for the glide's slope: drop a little, and be caught */
        if (d < 4.5 && over < 8) { G.hold('jump', false); G.hold('forward', false); }
        G.run(1, dt); if (p.grounded || p.wet > 0.5) break;
      }
      up(); G.run(40, dt); return p.grounded && Math.abs(p.pos.y - T.top) < 0.3 && far(T) < T.r;
    };
    const leap = (x, z, T) => {   /* a full great jump from (x, z) at T and a glide from its top: the height on reaching T's rim */
      G.go(x, z, 0); G.run(60, dt); p.mp = p.mpMax; G.cam.yaw = p.yaw = yawTo(T.x, T.z); G.hold('jump', true); G.run(106, dt); G.hold('forward', true); G.run(4, dt); G.hold('jump', false); G.run(2, dt);
      let at = null; for (let i = 0; i < 3600; i++) { G.cam.yaw = yawTo(T.x, T.z); if (p.vel.y <= 0) G.hold('jump', true); G.run(1, dt); if (far(T) <= (T.reach || T.r) + 1 /* the rock is solid to its outline since Session 3427, and stops a glider there */) { at = p.pos.y; break; } if (p.grounded || p.wet > 0.5) break; }
      up(); G.run(30, dt); return at === null ? -1 : Math.round(at);
    };
    const start = () => [G.zone, p.grounded && !p.steep && p.wet < 0.05, G.S.c.leap && G.S.c.glide, p.mpMax, Math.round(G.sky.hour * 10) / 10].join();
    // the vale: the sea stack
    G.jump('updraft-vale'); G.run(30, dt); const sea = G.Lifts.list.find((l) => l.id === 'vale-stack'), T = G.built.stack;
    out.vale = start() + ',' + Math.round(far(sea)); out.stack = ride(sea, T, T.top + 21); out.left = Math.round(p.mp);
    out.chest = G.chests.filter((c) => c.def.id === 'stack').map((c) => [c.def.kind, Math.round(c.group.position.y), Math.hypot(c.group.position.x - T.x, c.group.position.z - T.z) < T.r].join()).join();
    G.jump('updraft-vale'); G.run(30, dt); out.short = leap(724, 610, T); out.top = T.top;
    // the Deepwood: the column at the scarp's foot, the spur, the second column, the crag
    G.jump('updraft-wood'); G.run(30, dt); const c1 = G.Lifts.list.find((l) => l.id === 'dw-scarp'), c2 = G.Lifts.list.find((l) => l.id === 'dw-spur'), R = G.builtOf.deepwood.updraft;
    out.wood = start() + ',' + Math.round(far(c1)); out.spur = ride(c1, R.spur, R.spur.top + 8.7);
    out.crag = out.spur && ride(c2, R.crag, R.crag.top + 10.5, far(c2) - R.spur.r * 0.6);   /* off the spur's west side, from well inside its rim */ out.had = Math.round(p.mp);
    out.box = G.chests.filter((c) => c.def.id === 'dw-crag').map((c) => [c.def.kind, Math.round(c.group.position.y), Math.hypot(c.group.position.x - R.crag.x, c.group.position.z - R.crag.z) < R.crag.r].join()).join();
    // with the glide alone: from the brow behind the crag, and from the slope under the second column
    G.jump('lift'); G.run(30, dt); G.go(R.crag.x, -64, 0); G.run(60, dt); G.cam.yaw = p.yaw = yawTo(R.crag.x, R.crag.z); G.hold('forward', true); G.run(60, dt); G.tap('jump'); G.run(14, dt); G.hold('jump', true);
    out.brow = -1; for (let i = 0; i < 1200; i++) { G.run(1, dt); if (far(R.crag) <= (R.crag.reach || R.crag.r) + 1) { out.brow = Math.round(p.pos.y); break; } if (p.grounded) break; } up(); out.over = R.crag.top;
    G.go(c2.x, c2.z - 12, 0); G.run(60, dt); p.mp = p.mpMax; const y0 = p.pos.y; G.tap('jump'); G.run(14, dt); G.hold('jump', true); let rose = 0; for (let i = 0; i < 240; i++) { G.run(1, dt); rose = Math.max(rose, p.pos.y - y0); } up(); out.under = +rose.toFixed(1);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('rising air has places: from the spit a glider circles up and lands on the sea stack by its chest, which a great jump and a glide from the sand come in under; in the Deepwood, column to spur to column to the crag and its chest, which a glide from the brow comes in under',
    draft.vale === 'vale,true,true,200,9.5,30' && draft.stack && draft.left > 30 && draft.chest === 'gilt,81,true' && draft.short > 50 && draft.short < draft.top - 5
    && draft.wood === 'deepwood,true,true,200,9.5,30' && draft.spur && draft.crag && draft.had > 40 && draft.box === 'gilt,126,true' /* its fill is the rule's, and which of the three it comes out as moves as other chests are added */ && draft.brow > 100 && draft.brow < draft.over - 5 && draft.under < 1.6 && draft.errs === 0, JSON.stringify(draft));

  /* the old road over the bay (Session 3421; world/oldroad.js; his A of 23 Dec 2026): from the stump a full great jump
     lands on the road and cannot pass the slabs; the slabs fall by the stones' rule, so the wind's run crosses them and a
     plain sprint ends in the bay, unhurt and swimming; the milestone gives the glide to one who has the other two and
     to nobody else; and the slabs come back */
  const road = await page.evaluate(async () => {
    const O = await import('./src/world/oldroad.js'), p = G.player, I = G.Input, dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    const B = G.builtOf.vale.oldroad, A = O.ROAD, yaw = O.ROAD_YAW, face = () => { G.cam.yaw = p.yaw = yaw; };
    const along = () => { const dx = p.pos.x - A.x, dz = p.pos.z - A.z; return -(dx * Math.sin(yaw) + dz * Math.cos(yaw)); };
    const up = () => { for (const a of ['forward', 'sprint', 'jump']) I.sim(a, false); };
    G.jump('old-road'); G.run(45, 1 / 30); out.shore = [G.zone, p.grounded && !p.steep && p.wet < 0.05, !!(G.S.c.swift && G.S.c.leap && G.S.c.glide)].join();
    /* to the foot of the steps (the jump-in stands to one side of them, to see the road), up them, and the leap, thrown
       forward from the first */
    G.go(...O.roadAt(-18, 0), yaw); G.run(20, dt); face(); I.sim('forward', true); for (let i = 0; i < 900 && along() < -0.5; i++) { face(); G.run(1, dt); } I.sim('forward', false); G.run(20, dt); out.stump = +p.pos.y.toFixed(1);
    p.mp = p.mpMax; I.sim('jump', true); G.run(104, dt); I.sim('forward', true); G.run(6, dt); I.sim('jump', false);
    for (let i = 0; i < 900; i++) { face(); G.run(1, dt); if (p.grounded && i > 30 || p.wet > 0.5) break; } up(); out.leap = [Math.round(p.pos.y), along() > A.land[0] && along() < A.field[0] - 20, p.hp === p.hpMax].join();
    /* across the slabs, with the wind and without it */
    const cross = (wind) => { G.jump('old-road-top'); G.run(45, 1 / 30); B.run.reset(); G.S.c.swift = wind; p.canSwift = wind; p.mp = p.mpMax; I.sim('forward', true); I.sim('sprint', true); let n = 0; for (; n < 1500; n++) { face(); G.run(1, dt); if (along() > A.field[0] + 4 && p.grounded || p.wet > 0.5 || p.dead) break; } up(); return [Math.round(p.pos.y), p.wet > 0.5, p.dead, p.hp === p.hpMax].join(); };
    out.top = (G.jump('old-road-top'), G.run(45, 1 / 30), [p.grounded && !p.steep, Math.round(p.pos.y), !G.S.c.glide].join());
    out.plain = cross(false); out.wind = cross(true); out.fell = B.run.piers.filter((q) => B.run.topAt(q.i, G.t + 6) < 1).length;
    /* the milestone, cold and then warm */
    const ms = (await import('./src/game/play.js')).spotOf('milestone'); G.S.c.leap = false; ms.act(ms); const cold = !G.S.c.glide; G.S.c.leap = true; ms.act(ms); out.stone = [cold, G.S.c.glide === true, p.canGlide].join();
    for (let i = 0; i < 40 && B.run.cycle; i++) G.run(60, dt); out.back = B.run.piers.every((q) => B.run.topAt(q.i, G.t) === A.top) && !B.run.cycle;
    /* its goats (Session 3452; actors/goat.js): four on the pasture; a blow made from a crouch lands, and one killed leaves
       its meat on the turf; run at for ten seconds they bolt, and none leaves the turf or the deck's height */
    G.jump('old-road-top'); G.run(30, 1 / 30); const gs = G.foes.filter((f) => f.type === 'goat'), P = O.PASTURE, g = gs[1]; let held = true, ran = 0;
    for (let k = 0; k < 6 && !g.dead; k++) { const a = g.yaw + Math.PI / 2, x = g.pos.x + Math.sin(a) * 1.5, z = g.pos.z + Math.cos(a) * 1.5; G.go(x, z, 0); p.pos.y = A.top; p.vel.set(0, 0, 0); p.sneak = true; G.cam.yaw = p.yaw = Math.atan2(-(g.pos.x - x), -(g.pos.z - z)); G.tap('attack'); G.run(50, dt); }
    G.run(60, dt); const lying = G.S.w.drops.filter((d) => d.id === 'goat_meat').length; G.Drops.gather(); G.run(10, dt); p.sneak = false;
    I.sim('forward', true); I.sim('sprint', true);
    for (let i = 0; i < 600; i++) { const b = gs[0]; G.cam.yaw = p.yaw = Math.atan2(-(b.pos.x - p.pos.x), -(b.pos.z - p.pos.z)); G.run(1, dt); ran = Math.max(ran, gs.filter((f) => f.ai === 'flee').length); for (const f of gs) { const [s, v] = O.roadOf(f.pos.x, f.pos.z); if (s < P.s0 - 1.3 || s > P.s1 + 0.6 || Math.abs(v) > P.hv + 0.6 || Math.abs(f.pos.y - A.top) > 0.3) held = false; } }
    up(); out.goats = [gs.length, g.dead, lying, G.S.c.inv.some((q) => q[0] === 'goat_meat'), ran >= 2, held].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the old road: a great jump from the stump lands on it short of the pasture, the wind’s run crosses the falling slabs and a plain sprint ends in the bay unhurt, the milestone gives the glide only to one with the other two, and the slabs come back; its four goats are game: a blow lands, one killed leaves its meat, and run at they bolt and stay on the pasture (Session 3452)',
    road.shore === 'vale,true,true' && road.stump > 4 && road.leap === '58,true,true' && road.top === 'true,58,true' && road.plain === '-1,true,false,true' && road.wind === '58,false,false,true'
    && road.fell === 13 && road.stone === 'true,true,true' && road.back && road.goats === '4,true,1,true,true,true' && road.errs === 0, JSON.stringify(road));

  /* the blows made in the air (Session 3370; his note of 21 Dec 2026: "jumping + attack as well as sprint jumping +
     attack should be separate animations/attacks"): off a jump the weapon is held up and comes down as the feet do; off
     a sprinting jump the blow is thrown in flight; one a jump; a bow shoots in the air as it did */
  const air = await page.evaluate(() => {
    const dt = 1 / 60, was = G.noDraw, out = {}, hits = []; let on = true; G.noDraw = true;
    G.on('hit', (att, tgt, dmg, def) => { if (on && att === G.player) hits.push(def.name); });
    const go = (jump, run, far) => {
      G.jump(jump); G.run(20, dt); const p = G.player, f = G.foes.find((o) => !o.dead && o.zone === p.zone); hits.length = 0;
      for (const o of G.foes) if (o !== f) o.dead = true; f.update = () => {}; f.hpMax = f.hp = 9999; f.postMax = 1e9;
      const x = p.pos.x, z = p.pos.z; G.go(x, z, 0); f.pos.set(x, G.Land.heightAt(x, z - far), z - far); f.vel.set(0, 0, 0);
      if (run) { G.hold('sprint', true); G.hold('forward', true); let n = 0; while (p.dist(f) > 4.6 && n++ < 400) G.run(1, dt); }
      G.tap('jump'); G.run(run ? 5 : 9, dt); G.tap('attack'); const a = p.act, r = [a && a.def.name]; let land = -1, struck = -1, again = '';
      for (let i = 0; i < 80; i++) { G.run(1, dt); if (land < 0 && p.grounded) land = i; if (struck < 0 && hits.length) struck = i; if (i === 6) { G.tap('attack'); again = p.act === a ? 'same' : 'new'; } }
      G.hold('sprint', false); G.hold('forward', false); r.push(hits[0] || 'none', again, struck < 0 ? 'missed' : struck < land ? 'in the air' : struck - land <= 6 ? 'landing' : 'late'); return r.join(' ');
    };
    out.fall = go('bridge', false, 1.9); out.leap = go('bridge', true, 14); out.bow = go('archer', false, 6).split(' ')[0];
    G.jump('bridge'); G.run(20, dt); G.tap('attack'); out.ground = G.player.act && G.player.act.def.name; G.run(60, dt);
    /* what has its weight at the end of a haft comes down from over the head too (his note, 29 Dec 2026, of the hammer's; Session 4077): how high its head is as it is held, over the feet, and as it ends */
    { G.jump('swing-heavy'); G.run(60, dt); const p = G.player, a = new p.pos.constructor(), b = a.clone(); for (const o of G.foes) o.pos.x += 60; G.tap('jump'); G.run(9, dt); G.tap('attack'); const A = () => p.act; let hi = 0, lo = 9; for (let i = 0; i < 90; i++) { G.run(1, dt); if (!A() || !p.anim.blade(a, b)) break; const h = b.y - p.pos.y; if (A().t < A().def.fall + 0.01) hi = h; else if (p.grounded) lo = Math.min(lo, h); } out.hammer = [hi > 1.9, lo < 0.35]; out.hammerAt = [+hi.toFixed(2), +lo.toFixed(2)]; }
    on = false; G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('a blow made off a jump is held up and comes down as the feet land; so is one made off a sprinting jump, the held blow carried onto its mark (Session 3373); a second press in the air is not a second blow; a bow in the air and a sword on the ground do what they did',
    air.fall === 'light3_fall light3_fall same landing' && air.leap === 'heavy_leap heavy_leap same landing' && air.bow === 'snap' && air.ground === 'light1' && air.hammer.join() === 'true,true' && air.errs === 0, JSON.stringify(air));

  const rows = await page.evaluate(() => { const wrote = G.Save.write(); return { wrote, mine: [localStorage.getItem('og2.save.c'), localStorage.getItem('og2.save.w')], jump: !!localStorage.getItem('og2.jump.c') && !!localStorage.getItem('og2.jump.w') }; });
  t.check('a jump saves to rows of its own and the player’s save is untouched', rows.wrote && rows.jump && rows.mine[0] === MINE[0] && rows.mine[1] === MINE[1], JSON.stringify(rows));

  /* a hearth of the Crypt of Embers, lit and put out again (Session 3624): lit, one struck down there is laid for good; put out,
     the world has a cold room and nobody laid, a save says so, and the light goes back and both stand again, one with a body
     still there and one laid on another day. Lit before the dark has reached them, they stay laid */
  const hearth = await page.evaluate(async () => {
    const { Embers } = await import('/src/game/embers.js'), { ROOMSOF } = await import('/src/world/embers.js'), was = G.noDraw, r = ROOMSOF.ash, key = 'hearth:embers:ash', out = {}; G.noDraw = true;
    G.jump('ironhaven-embers-ash'); G.go(0, -3, 0); G.run(5); const w = () => G.S.w, one = (n) => G.foes.find((f) => f.id === 'embers:ash:' + n), laid = () => [0, 1].filter((n) => w().dead['embers:ash:' + n]).length;
    Embers.light(r); G.run(360); for (const n of [0, 1]) { const f = one(n); f.hp = 1; f.onDie(G.player, 1, 0); } G.run(600); out.lit = w().flags[key] === true && laid() === 2 && one(0).dead && one(1).dead;
    G.foes.splice(G.foes.indexOf(one(1)), 1)[0].dispose(); Embers.douse(r); G.run(2); Embers.light(r); G.run(300); out.again = laid() === 2 && !one(1) && one(0).dead;
    out.once = Embers.douse(r) && !Embers.douse(r) && laid() === 0; G.Save.write(); const row = JSON.parse(localStorage.getItem('og2.jump.w')); out.saved = !!row && !row.flags[key] && !row.dead['embers:ash:0'];
    G.run(700); out.up = r.front < 0 && !!one(1) && !one(0).dead && !one(1).dead; out.always = !Embers.douse(Object.values(ROOMSOF).find((q) => q.hearth && q.hearth.always)); G.noDraw = was; return out;
  });
  t.check('a hearth put out is cold in the world and in the save, and its dead stand again, even one laid on another day; lit again in time they stay laid; one that always burns is never put out', Object.values(hearth).every((v) => v === true), JSON.stringify(hearth));

  /* the ring of stones (Session 3644): the giant's light can be struck only while one of its fires burns, what it brings down beside
     one puts it out, and beaten it lights them all, opens the way on, and is not there again */
  const hall = await page.evaluate(async () => {
    const { Embers } = await import('/src/game/embers.js'), { ROOMSOF } = await import('/src/world/embers.js'), was = G.noDraw, out = {}, ids = ['ring-se', 'ring-sw', 'ring-nw', 'ring-ne'], lit = () => ids.filter((id) => Embers.isLit(ROOMSOF[id])).length; G.noDraw = true;
    G.jump('ironhaven-embers-ring'); G.run(10); const f = G.foes.find((q) => q.id === 'embers:giant'), h = ROOMSOF['ring-se'].hearth; out.cold = !!f && !f.ar.lit() && lit() === 0;
    Embers.light(ROOMSOF['ring-se']); G.run(2); out.shows = f.ar.lit(); f.ar.hit(h.x + 6, h.z, 3, f); out.wide = lit() === 1; f.ar.hit(h.x + 1, h.z, 3, f); out.out = lit() === 0; G.run(540); out.dark = !f.ar.lit();
    f.hp = 0; f.onDie(G.player, 1, 0); G.run(600); out.all = lit() === 4; out.kept = G.S.w.dead['embers:giant'] === true; G.jump('ironhaven-embers-oldest'); G.run(5); out.gone = !G.foes.some((q) => q.id === 'embers:giant' && !q.dead); G.noDraw = was; return out;
  });
  t.check('the giant of the ring is struck only by firelight, puts out the fire it strikes beside, and stays beaten', Object.values(hall).every((v) => v === true), JSON.stringify(hall));

  /* the way to it (Session 3659): the long dark's far door is solid until it is pushed, stays where it is let go, opens, and is
     open still when the place is made again; and the hall's one fire lays its dead */
  const push = await page.evaluate(async () => {
    const { Embers } = await import('/src/game/embers.js'), { ROOMSOF } = await import('/src/world/embers.js'), was = G.noDraw, out = {}, key = (a, on) => G.Input.sim(a, on); G.noDraw = true;
    const come = () => { G.run(10); G.control = true; for (const f of G.foes) if (f.ember) { f.pos.x = 97; f.pos.z = -31; f.sight = 0; } G.go(94.4, -2.6, Math.PI * 0.75); G.player.pos.y = -34; G.cam.yaw = Math.PI * 0.75; }, on = (secs) => { key('forward', true); G.run(secs * 60); key('forward', false); };
    G.jump('ironhaven-embers-dark'); come(); on(2); out.solid = G.player.pos.x > 93; key('interact', true); G.run(100); key('interact', false); const k = G.held ? G.held.k : 0; G.run(120); key('interact', true); G.run(3); out.kept = k > 0.1 && k < 0.9 && G.held.k >= k; out.hands = !!G.player.pose;
    G.run(420); key('interact', false); G.run(80); out.open = G.S.w.flags['embers:door'] === true && !G.player.pose; G.emit('foes'); G.run(3); on(2); out.through = G.player.pos.x < 92.5;
    Embers.light(ROOMSOF.dark); G.run(400); const f = G.foes.find((q) => q.id === 'embers:dark:2'); f.hp = 0; f.onDie(G.player, 1, 0); G.run(700); out.laid = f.dead; G.noDraw = was; return out;
  });
  t.check('the long dark’s door is solid, is pushed with a held key, stays where it is let go and opens for good; its fire lays its dead', Object.values(push).every((v) => v === true), JSON.stringify(push));

  /* every chest in the game has room before it to stand in and see into it (Session 3583; his note, 25 Dec 2026: "some of the
     chests do not face the player and instead face a wall"). It keeps itself: a new chest is asked as the rest are */
  const cramped = await page.evaluate(async () => {
    const { showZone } = await import('/src/game/play.js'), { ROWS } = await import('/src/world/ironhaven-rooms.js'), was = G.noDraw, low = {}; let n = 0; G.noDraw = true;
    for (const z of ['deepwood', 'ironhaven', ...ROWS.map((r) => r.id), 'vale']) { showZone(z); await new Promise((r) => setTimeout(r, 0)); if (z === 'iron-vault') { G.S.w.dead['vault:ice'] = true; G.run(200, 1 / 30); } /* its last chest stands behind ice until its creature is beaten */ const l = G.chestRoom(); n = Math.max(n, l.length); for (const q of l) if (q.room < 1.5) low[q.id] = q.room; }
    G.noDraw = was; return { n, low };
  });
  t.check('every chest has a metre and a half of clear floor before it', cramped.n > 40 && Object.keys(cramped.low).length === 0, JSON.stringify(cramped));

  /* glowing metal burns the foot on it (world/hotground.js; Session 3685): it hops one off onto cool ground, burns one who
     stays and never the last fifth, an enemy the same, and it kills nobody */
  const heat = await page.evaluate(async () => {
    const H = await import('/src/world/hotground.js'), was = G.noDraw, out = {}; G.noDraw = true;
    const on = (Z, o) => !!H.hotAt(Z, o.pos.x, o.pos.y, o.pos.z), set = (o, x, y, z) => { o.pos.set(x, y, z); o.vel.set(0, 0, 0); o.grounded = true; o.hp = o.hpMax; };
    for (const [id, x, z, y] of [['ironhaven-hammers', -165, -253, 239.11], ['ironhaven-furnace', 0, -15, -0.4]]) {
      G.jump(id); G.run(20, 1 / 60); const p = G.player, Z = G.Zones[G.zone], r = (out[id] = {}); set(p, x, y, z); r.was = on(Z, p); G.run(60, 1 / 60); r.off = !on(Z, p) && p.grounded && p.hp === p.hpMax;
      const clear = Z.clearAt; Z.clearAt = () => false; G.run(200, 1 / 60); set(p, x, y, z); G.run(120, 1 / 60); r.lost = p.hpMax - p.hp; p.hp = p.hpMax * 0.25; G.run(600, 1 / 60); r.left = +(p.hp / p.hpMax).toFixed(3); r.alive = !p.dead;
      if (id === 'ironhaven-hammers') { const f = G.foes.find((q) => q.zone === G.zone && !q.dead), up = f.update; f.update = () => {}; set(f, x, y, z); G.run(2400, 1 / 60) /* (it has the third grade's health: half a minute of it) */; r.foe = [+(f.hp / f.hpMax).toFixed(2), f.dead].join(); f.update = up; }
      Z.clearAt = clear;
    }
    G.noDraw = was; return out;
  });
  t.check('glowing metal hops one off it onto cool ground, burns one who stays and leaves a fifth, an enemy the same', ['ironhaven-hammers', 'ironhaven-furnace'].every((k) => { const r = heat[k]; return r.was && r.off && r.lost >= 5 && r.lost <= 12 && r.left === 0.2 && r.alive; }) && heat['ironhaven-hammers'].foe === '0.2,false', JSON.stringify(heat));

  /* who has not shown itself is told of by nothing (`shown`, game/ctx.js), and the horse of ice is a pool till it is stepped in (world/ironhaven-vault-hunter.js; Session 3967; his note, 28 Dec 2026:
     "showing it's difficult rating is a giveaway that there is a monster waiting there"). The first half keeps itself: any kind with a `hid` in these places is asked */
  const hidden = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = { told: [], kinds: {} }; G.noDraw = true; G.hud.drawMini = () => {}; const { shown } = await import('/src/game/ctx.js'), N = await import('/src/world/ironhaven-vault-hunter.js'), p = G.player;
    const face = (f, x, z) => { p.pos.set(x, f.pos.y + 0.05, z); p.vel.set(0, 0, 0); p.yaw = G.cam.yaw = Math.atan2(-(f.pos.x - x), -(f.pos.z - z)); }, tells = (f) => [G.grades.looked(f) && 'marks', p.pickTarget() === f && 'lock', p.assist(p.yaw, 6) === f && 'lean', G.boss === f && 'bar'].filter(Boolean);
    for (const id of ['spider-nest', 'gargoyle', 'faolchu', 'colossus', 'coast-road-shadow', 'ironhaven-vault-deep']) { G.jump(id); G.run(3, 1 / 60); for (const f of G.foes) if (!f.dead && f.zone === G.zone && (f.hid || f.k.hid) && !shown(f) && !out.kinds[f.type + ':' + id]) { out.kinds[f.type + ':' + id] = 1; for (const [x, z] of [[0, 5], [5, 0], [0, -5], [-5, 0]]) { p.target = null; f.lookT = -9; face(f, f.pos.x + x, f.pos.z + z); out.told.push(...tells(f).map((t) => f.type + ' ' + t)); } } }
    const come = (stop) => { G.jump('ironhaven-vault-deep'); G.run(20, 1 / 60); const f = N.boss(); for (let i = 0; i < 1500 && !stop(f); i++) { G.cam.yaw = Math.atan2(-(N.LAIR.x - p.pos.x), -(N.LAIR.z - p.pos.z)); G.hold('forward', true); G.step(1 / 60); } G.hold('forward', false); return f; }, ice = out.ice = {};
    let f = come(() => N.h.form !== 'pool'); ice.trod = N.h.form === 'rise' && p.dist(f) > 3.5; const hp = p.hp, yaw = G.cam.yaw; let t = 0, seen = false, hurt = false; while (N.h.form === 'rise' && t < 6) { if (shown(f) || tells(f).length) seen = true; const h0 = f.hp; if (!f.iframe) hurt = true; G.step(1 / 60); if (f.hp !== h0) hurt = true; t += 1 / 60; }
    ice.moment = t > 2 && t < 3.3; ice.quiet = !seen && !hurt && p.hp === hp && Math.abs(G.cam.yaw - yaw) < 0.02; G.run(20, 1 / 60); ice.fights = f.ai === 'fight' && shown(f) && !f.gone && !f.iframe && p.pickTarget() === f;
    /* one who climbs out of its reach is let alone: it goes back to water, and its pool home; and whole again, however it was put back */
    f.hp -= 60; p.hp = p.hpMax; for (let i = 0; i < 60 * 14 && N.h.form !== 'pool'; i++) { p.pos.set(7.2, -13, 25); p.vel.set(0, 0, 0); p.hp = p.hpMax; G.step(1 / 60); } G.run(120, 1 / 60); ice.back = N.h.form === 'pool' && f.gone && f.hp === f.hpMax && !shown(f);
    f.reset(); ice.reset = N.h.form === 'pool' && f.gone && Math.hypot(f.pos.x - N.LAIR.x, f.pos.z - N.LAIR.z) < 0.1;
    /* a blow struck into the pool from beside it wakes it */
    f = come((q) => p.dist(q) < 3.4); ice.beside = N.h.form === 'pool'; for (let i = 0; i < 150 && N.h.form === 'pool'; i++) { p.yaw = G.cam.yaw = Math.atan2(-(N.LAIR.x - p.pos.x), -(N.LAIR.z - p.pos.z)); if (i % 30 === 0) G.tap('attack'); G.step(1 / 60); } ice.struck = N.h.form === 'rise';
    G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('an enemy that has not shown itself is told of by nothing: no marks, no lock, no lean of a swing, no bar; and the horse of ice is a pool until it is stepped in or struck, rises in under three seconds in which nobody is hurt, and is a pool again when it is left or put back', hidden.told.length === 0 && Object.keys(hidden.kinds).length >= 7 && Object.values(hidden.ice).every(Boolean), JSON.stringify(hidden));

  /* the drowned of the tower at sea (world/sea-dead.js, world/seatown-lane.js; Session 3825): its stone is asleep until they have gathered, and gives the skate once. Then all of them
     come after you, each from where it lies (world/sea-dead-chase.js; Session 3969). Skated straight, it costs no health and most of an ordinary bar of magic, and nothing takes one aboard: her ladder does. Let go of the key and the ice is gone; run dry and one swims, held key or not. One who stands still on the ice is reached;
     one who has got away past the rocks is followed no farther than a little way; and it is the same when one comes back, with fewer. The links of the lake's spire open it here */
  const spire = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; out.link = G.jump('spire-stone') && G.zone === 'sea'; const { W, SPIRE } = await import('/src/world/seaspire.js'), { at } = await import('/src/world/seatown.js'), { outside } = await import('/src/world/seatown-ring.js');
    const p = G.player, T = G.seatown, D = T.dead, s = G.sail, has = () => (G.S.c.moves || []).includes('uisce:sprint'); T.stone.touch(); out.cold = !has(); for (let i = 0; i < 60 && !D.gathered(); i++) G.run(10, 1 / 60); out.up = D.gathered(); T.stone.touch(); out.given = has(); let t = 0; while (t < 8 && D.mode !== 'woken') { G.run(6, 1 / 60); t += 0.1; }
    const go = (x, z) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.run(2, 1 / 60); }, to = (c, r, most) => { for (let i = 0; i < most * 30 && Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z) > r; i++) go(...c); }, b = SPIRE.end; G.hold('forward', true); for (const [u, w] of [[1, -4.1], [3.3, -4], [4.6, 1.5]]) { const c = W(u, 26, w); to([c[0], c[2]], 0.6, 4); }
    G.hold('sprint', true); const hp = p.hp; t = 0; while (t < 8 && p.pos.y > b[1] - 3) { go(b[0] + SPIRE.out[0] * 6, b[2] + SPIRE.out[1] * 6); t += 1 / 30; } t = 0; const L = p.pos.clone(), LZ = (await import('/src/world/ship.js')).SHIP.ladder; while (t < 40 && !G.S.w.flags['town:quiet'] && !p.dead) { s.ship.deck.world(s.ship.deck.local(p.pos, L).x < 0 ? -4.2 : 4.2, 0, LZ, L); Math.hypot(L.x - p.pos.x, L.z - p.pos.z) < 2.2 ? go(s.x, s.z) : go(L.x, L.z); if (p.mode === 'dive') G.hold('jump', true); else G.hold('jump', false); if (G.prompt && G.prompt.label === 'Climb aboard') G.tap('interact'); t += 1 / 30; if (D.mode === 'run') { out.ran = true; out.awake = Math.max(out.awake || 0, D.hunting || 0); out.left = p.mp / p.mpMax; } }
    G.hold('forward', false); G.hold('sprint', false); out.last = Math.round(t); out.lost = Math.round(hp - p.hp); out.home = p.deck === s.ship.deck || p.pos.y > 1; out.dry = p.wet < 0.2; G.run(300, 1 / 60); out.gone = D.up === 0;
    /* followed so far and no farther; stood still, taken; and come back to */
    { let i; const E = () => G.seatown.dead, put = (u, v, y) => { const c = at(u, v); p.pos.set(c[0], y, c[1]); p.vel.set(0, 0, 0); }; G.jump('sea-town-low'); G.run(300, 1 / 60); put(-9, 160, -1.25); out.far = -99; for (i = 0; i < 100; i++) { G.run(30, 1 / 30); for (const b of E().list) if (b.up > 0.3) out.far = Math.max(out.far, Math.round(outside(b.x, b.z))); if (i > 20 && !E().list.some((b) => b.up > 0.1)) break; } out.turned = !E().list.some((b) => b.up > 0.1) && p.hp === p.hpMax;
      G.jump('sea-town-low'); G.run(600, 1 / 60); p.mp = p.mpMax; put(-2, 74, 0.1); G.hold('sprint', true); G.hold('forward', true); G.run(6, 1 / 60); G.hold('forward', false); out.stood = p.icy; for (i = 0; i < 900 && p.icy; i++) { p.mp = p.mpMax; G.run(1, 1 / 60); } G.hold('sprint', false); out.broke = i > 45 && i < 900 && p.hp === p.hpMax; /* (the ice goes, and nothing else is lost) */
      G.jump('sea-town-low'); G.run(150, 1 / 60); p.mp = p.mpMax; put(-9, 150, 0.1); G.hold('sprint', true); G.hold('forward', true); G.run(30, 1 / 60); out.on = p.icy; G.hold('sprint', false); G.run(45, 1 / 60); out.off = !p.icy; G.hold('sprint', true); G.run(20, 1 / 60); out.again = p.icy; G.cam.yaw += Math.PI / 2; for (i = 0; i < 1500 && p.icy; i++) G.run(1, 1 / 60); out.secs = +(i / 60).toFixed(1); let ice = 0; for (i = 0; i < 300; i++) { G.run(1, 1 / 60); if (p.icy) ice++; } out.swam = !ice && p.wet > 0.5; G.hold('sprint', false); G.hold('forward', false); out.lent = Math.round(p.mpMax);
      G.jump('sea-town-again'); G.run(30, 1 / 60); out.idle = E().mode !== 'run'; put(0, 70, -1.25); G.run(300, 1 / 60); out.back = E().mode + E().hunting; }
    G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('the drowned tower at sea: the stone sleeps until the dead have gathered, then gives the skate; the way home, skated, costs no health and most of the magic, with no more than eleven of them after one, and ends at the ship, by her ladder; the ice is there while the key is held and not after, and gone when the magic is, on an ordinary bar; they turn back a little past the rocks, break the ice under one who stands on it, and are six when one comes back', spire.link && spire.cold && spire.up && spire.given && spire.ran && spire.lost <= 10 && spire.home && spire.dry && spire.gone && spire.awake >= 6 && spire.awake <= 11 && spire.left > 0 && spire.left < 0.5 && spire.on && spire.off && spire.again && spire.lent === 40 && spire.secs > 5 && spire.secs < 12 && spire.swam && spire.far >= 15 && spire.far <= 32 && spire.turned && spire.stood && spire.broke && spire.idle && spire.back === 'run6', JSON.stringify(spire));

  /* skating on the open sea (game/schools.js, `surf`; Session 3825): on the water exactly as it is drawn, whatever the step; faster than her sails; the view left alone; at an ordinary price; and she is come alongside of, not thrown aboard */
  const surf = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('sea-skate'); const { Swell } = await import('/src/world/swell.js'), p = G.player, s = G.sail, d = s.ship.deck, v = p.pos.clone();
    G.run(30, 1 / 60); G.hold('forward', true); G.hold('sprint', true);
    for (const hz of [30, 144]) { G.cam.yaw = 0.5; const tilt = G.cam.pitch, r = out[hz] = { off: 0, fast: 0, slow: 99, mean: 0 }; let n = 0; G.run(hz * 3, 1 / hz); for (let i = 0; i < hz * 14; i++) { p.mp = p.mpMax; G.step(1 / hz); const q = Math.hypot(p.vel.x, p.vel.z); if (p.grounded) r.off = Math.max(r.off, Math.abs(p.pos.y - Swell.at(p.pos.x, p.pos.z) - 0.03)); r.fast = Math.max(r.fast, q); r.slow = Math.min(r.slow, q); r.mean += q; n++; } r.mean /= n; r.view = Math.abs(G.cam.yaw - 0.5) + Math.abs(G.cam.pitch - tilt); for (const k in r) r[k] = +r[k].toFixed(3); }
    G.schools.icy(false); G.hold('sprint', false); G.run(2, 1 / 60); G.hold('sprint', true); d.world(-60, 0, 0, v); p.pos.set(v.x, Swell.at(v.x, v.z) + 0.1, v.z); p.vel.set(0, 0, 0); p.wet = 0; p.mp = p.mpMax; let t = 0; const m0 = p.mp; for (; t < 8; t += 1 / 60) { d.world(0, 0, 0, v); G.cam.yaw = Math.atan2(-(v.x - p.pos.x), -(v.z - p.pos.z)); G.step(1 / 60); if (t < 4) out.cost = +((m0 - p.mp) / Math.max(t, 0.01)).toFixed(1); }
    G.hold('forward', false); G.hold('sprint', false); out.aboard = p.deck === d; out.whole = p.hp === p.hpMax; G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('skating at sea: on the swell to a hand at 30 and at 144 steps a second, slower up it and faster down, the view untouched, at the lake\u2019s price or near it, and nothing throws one aboard her', [30, 144].every((k) => surf[k].off < 0.05 && surf[k].mean > 14.5 && surf[k].fast - surf[k].slow > 2 && surf[k].view < 0.001) && !surf.aboard && surf.cost > 1.8 /* (over four seconds, so by the wave one begins on: 2.4 where the link begins since Session 4097; and a Gatelander's magicka comes back a tenth faster since 4102) */ && surf.cost < 7 && surf.whole, JSON.stringify(surf));

  /* the small things on the long roads (world/roadside.js; Session 3870): four of the eleven, each of which gives something: it is given once, and not for the wrong thing done */
  const roads = await page.evaluate(async () => {
    const was = G.noDraw, off = G.patrolOff, out = {}, P = G.player, F = (k) => G.S.w.flags['rs:' + k]; G.noDraw = true; G.patrolOff = true;
    const press = (at, dx) => { G.go(at[0] + dx, at[1], 0); G.run(12, 1 / 30); const l = G.prompt && G.prompt.label; G.tap('interact'); G.run(75, 1 / 30); return l || ''; }, { Talk } = await import('/src/game/quests.js'), mini = G.hud.drawMini; G.hud.drawMini = () => {};
    /* the toll (world/roadside-toll.js, game/waylay.js; Session 3899): he stops one who walks up the road, once, after a warning and with the view left alone; paid, he has the pole out of the way; the heap is had once */
    G.jump('road-toll'); G.run(20, 1 / 30); const T = G.roadside.things.toll, up = () => { let warned = 0; G.hold('forward', true); for (let i = 0; i < 300 && !G.talking; i++) { G.cam.yaw = Math.atan2(-(T.q.x - P.pos.x), -(T.q.z - P.pos.z)); G.run(1, 1 / 30); if (T.stop.called()) warned++; } G.hold('forward', false); return warned; };
    out.shut = !T.solid.dead; out.warned = up(); const cam = G.cam.yaw; G.run(20, 1 / 30); out.stopped = Talk.id === 'toll' && !G.cam.cut && G.cam.yaw === cam; let g = G.S.c.gold; Talk.pick(0); Talk.close(); out.paid = G.S.c.gold - g; G.run(240, 1 / 30); out.up = T.open() && T.solid.dead;
    const [bx, bz] = T.at([0, -14]); G.go(bx, bz, 0); up(); out.once = !G.talking; g = G.S.c.gold; out.takes = press(T.heap, 0.7); out.took = G.S.c.gold - g; out.again = press(T.heap, 0.7); if (Talk.id) Talk.close();
    /* the purse (world/roadside-purse.js; the same): nobody is there to be seen or locked on to; the log takes one off their feet, and leaves one who has a single point of health with it; then the two come */
    G.jump('road-purse'); G.run(20, 1 / 30); const U = G.roadside.things.purse, two = () => G.foes.filter((f) => f.id.startsWith('rs:purse:')), [ux, uz] = U.at(0.9, -0.4); G.go(ux, uz, 0); G.run(15, 1 / 30); out.none = !two().length && U.hidden(); P.hp = 1; G.tap('interact'); for (let i = 0; i < 40; i++) { G.run(1, 1 / 30); out.thrown = out.thrown || !!P.down; } out.alive = !P.dead && P.hp >= 1; P.hp = P.hpMax; G.run(20, 1 / 30); out.two = two().filter((f) => f.ai === 'fight').length;
    /* and it goes on swinging: one of them stood under it is taken down by it too, and gets up again however little is left of him (Session 3958) */
    { const [ox, oz] = U.at(0.6, 0), f = two()[0]; f.hp = 1; for (let i = 0; i < 150 && !U.tally().some((q) => q.id === f.id); i++) { P.hp = P.hpMax; f.pos.x = ox; f.pos.z = oz; G.run(1, 1 / 30); } out.bowled = !!f.bowled && !f.dead; G.run(90, 1 / 30); out.risen = !f.bowled && !f.dead; } G.hud.drawMini = mini;
    /* and the man at the toll on another day (world/roadside-count.js; the same): further up the road and not at his pole, and he stops one there, that once */
    G.jump('road-count'); G.run(20, 1 / 30); const N = G.roadside.things.count; out.counting = N.on() && T.want() === 'away'; { const [cx, cz] = N.at(0, -4), hail = () => { G.go(cx, cz, 0); for (let i = 0; i < 90 && !G.talking; i++) G.run(1, 1 / 30); return Talk.id === 'count'; }; out.counted = hail(); Talk.close(); G.run(30, 1 / 30); out.recount = hail(); G.S.w.day++; out.back = !N.on() && T.want() === 'post'; }
    G.jump('road-lamps'); G.run(20, 1 / 30); const L = G.roadside.things.lamps, a = L.list[0]; out.hang = press([a.hx, a.hz], 0.8); out.light = press([a.hx, a.hz], 0.8); G.run(240, 1 / 30); out.lamps = L.list.filter((q) => q.on).length; out.box = !!F('lamps:paid');
    G.jump('road-wheels'); G.run(20, 1 / 30); const W = G.roadside.things.wheels, pass = (v) => { const n = W.list.length, A = W.list[0], B = W.list[n - 1], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d; for (let s = -10; s < d + 10; s += v / 30) { G.go(A.x + ux * s, A.z + uz * s, 0); P.vel.set(ux * v, 0, uz * v); G.run(1, 1 / 30); } G.run(30, 1 / 30); return !!F('wheels'); };
    out.walked = pass(7.3); G.run(300, 1 / 30); out.ran = pass(17); G.patrolOff = off; G.noDraw = was; return out;
  });
  t.check('the things on the long roads: the man at the toll stops one on the road once, with a warning and the view left alone, and one coin has his pole moved; the heap behind his box is had once; the purse’s log throws and never kills, and the two who hung it are seen by nobody until then, and are knocked down by it as it swings on; the man at the toll is met once more, counting; the fallen lamp hung and turned up lights all nine and opens the lampman’s box; the little windmills open for the wind’s run and not for a sprint', roads.shut && roads.warned > 25 && roads.stopped && roads.paid === -1 && roads.up && roads.once && /coins/.test(roads.takes) && roads.took > 5 && !/coins/.test(roads.again) && roads.none && roads.thrown && roads.alive && roads.two === 2 && roads.bowled && roads.risen && roads.counting && roads.counted && !roads.recount && roads.back && /Hang/.test(roads.hang) && /flame/.test(roads.light) && roads.lamps === 9 && roads.box && !roads.walked && roads.ran, JSON.stringify(roads));

  /* the six met by walking (world/roadside-odd.js, -snail.js, -quiet.js; Session 3900): what each asks for, done, and each leaving the player with their body and their hands their own again */
  const met = await page.evaluate(() => {
    const was = G.noDraw, off = G.patrolOff, out = {}, P = G.player, T = (k) => G.roadside.things[k].st, F = (k) => G.S.w.flags['rs:' + k], free = () => P.mode === 'move' && !P.rapt && !P.down && !P.pose; G.noDraw = true; G.patrolOff = true;
    G.jump('road-game'); G.run(10, 1 / 30); G.go(-69, 77, 0.6); G.run(110, 1 / 30); G.tap('interact'); G.run(120, 1 / 30); const hp = P.hp; out.game = [T('game').mode, T('game').hits > 0]; { const was_ = T('game').kids.map((w) => [w.ux, w.uz]); let m = 0; for (let i = 0; i < 90; i++) { G.run(1, 1 / 60); T('game').kids.forEach((w, k) => { m = Math.max(m, Math.hypot(w.ux - was_[k][0], w.uz - was_[k][1])); was_[k] = [w.ux, w.uz]; }); } out.jolt = m; } G.tap('interact'); G.run(20, 1 / 30); out.game.push(!!P.down, P.hp === hp); G.run(400, 1 / 30); out.game.push(!!F('game'), free());
    G.jump('road-bench'); G.go(-384.7, 72.4, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(40, 1 / 30); out.bench = [P.mode, T('bench').you]; G.hold('forward', true); G.run(20, 1 / 30); G.hold('forward', false); G.run(40, 1 / 30); out.bench.push(free()); G.sky.hour = 18.6; G.run(5, 1 / 30); out.bench.push(T('bench').left.visible);
    G.jump('road-names'); G.run(10, 1 / 30); const s = T('names').slates[2]; G.go(s.px, s.pz, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(180, 1 / 30); out.names = [!!F('names:n2'), s.own, free()]; const q = T('names').slates[1]; G.go(q.px, q.pz, 0); G.run(12, 1 / 30); out.names.push(G.prompt ? G.prompt.label : '');
    G.jump('road-bells-night'); const seen = new Set(); for (let i = 0; i < 400 && !seen.has('goes'); i++) { G.run(6, 1 / 30); seen.add(T('bells').mode); } out.bells = [...seen]; { G.sky.hour = 11; const st = T('bells'), b = st.bells[2], n = st.answered; G.go(b.x, b.z, 0); P.vel.x = 2; G.run(1, 1 / 30); P.vel.x = 2; G.run(1, 1 / 30); const at = st.answered - n; G.run(60, 1 / 30); out.answer = [at, st.answered - n];
      /* and the way they lead (Session 3998): each that answers is within sight, the last lies off the cord, what was left there is given once a world and never again */
      const e0 = st.ended, far = []; const touch = (b) => { const f = { x: P.pos.x, z: P.pos.z }; far.push(Math.hypot(b.x - f.x, b.z - f.z)); G.go(b.x, b.z, 0); P.vel.x = 2; G.run(1, 1 / 30); P.vel.x = 2; G.run(1, 1 / 30); }; const lead = () => { let k = 0; while (st.want && k++ < 8) touch(st.want); return k; };
      const steps = lead(), left = () => Object.values(G.S.w.drops).filter((d) => d.k.startsWith('rs:bells')).length + G.S.c.inv.filter((q) => q[0].endsWith('_charm')).length; G.run(20, 1 / 30); const one = left(); G.run(1400, 1 / 30); touch(st.bells[2]); lead(); G.run(20, 1 / 30); out.led = [steps, Math.max(...far.slice(0, steps)) < 21, st.ended - e0, one >= 1, left() <= one]; }
    G.jump('road-owl'); G.run(20, 1 / 30); { const o = T('owl'); out.owl = [o.mode]; G.go(o.x + 0.6, o.z + 0.5, 0); G.run(30, 1 / 30); out.owl.push(o.mode); }
    G.jump('road-snail'); G.run(20, 1 / 30); const N = T('snail'), u = N.u; G.run(30, 1 / 30); out.snail = [N.u - u]; for (const h of N.heaps) { G.go(h.x, h.z, 0); P.vel.x = 2; G.run(1, 1 / 30); } G.run(240, 1 / 30); out.snail.push(N.u - u);
    G.patrolOff = off; G.noDraw = was; return out;
  });
  t.check('the six met by walking: the bucket, the sticks that cost nothing and the falling down, and children who run without a jolt; a seat taken and left, and the bread put down; one name a day, written and kept; the bells that come, stop by one who is still and go on, and one that is brushed by day answered a moment after by another, and by another, until the last, over what was left there once; the owl gone when it is come too near; the snail that waits for the salt and then does not', met.game.join() === 'fight,true,true,true,true,true' && met.bench.join() === 'rest,1,true,true' && met.names[0] && met.names[1] === 1 && met.names[2] && /more chalk/.test(met.names[3]) && met.jolt < 0.4 && ['comes', 'by', 'goes'].every((m) => met.bells.includes(m)) && met.answer[0] === 0 && met.answer[1] === 1 && met.led[0] >= 4 && met.led[1] && met.led[2] === 2 && met.led[3] && met.led[4] && met.owl.join() === 'sits,off' && met.snail[0] === 0 && met.snail[1] > 1, JSON.stringify(met));

  /* the uncleared on the vale's roads (world/roadside-night.js; Session 4180) and the two finds (world/roadside-foes.js): who is out by night, that none is by day, that one put down stays down that night and no longer,
     that nobody is made on top of one who wakes on the road, that one whose hour comes near you climbs out of its hole, and that first light puts them under */
  const walkers = await page.evaluate(async () => {
    const was = G.noDraw, off = G.patrolOff, out = {}, P = G.player, { spawnFoes } = await import('/src/actors/foes.js'), { WALKS, WALK } = await import('/src/world/roadside-night.js'); G.noDraw = true; G.patrolOff = true;
    G.jump('roads-night'); G.run(20, 1 / 30); const at = (h) => { G.sky.hour = h; G.S.w.hour = h; }, up = (k = '') => G.foes.filter((f) => f.id.startsWith('rs:dead:' + k) && !f.dead), all = WALKS.reduce((n, w) => n + w.n, 0);
    out.night = up().length === all; out.slow = up().every((f) => f.ai === 'idle'); at(12); G.run(400, 1 / 30); out.noon = up().length;
    at(23); G.go(-30, 122, 0); spawnFoes(); const f = up('hill')[0], was_ = f.id; G.go(f.pos.x + 2, f.pos.z, 0); spawnFoes(); G.run(1, 1 / 30); out.clear = up().every((q) => q.dist(P) >= WALK.load - 1); G.go(-30, 122, 0); G.run(20, 1 / 30); const g = up('hill')[0]; out.back = !!g && g.id === was_;
    g.hp = 0; g.onDie(P, 1, 0); G.run(4, 1 / 30); spawnFoes(); out.down = !up('hill').length; G.S.w.day++; spawnFoes(); out.next = up('hill').length === 1;
    const w = WALKS.find((q) => q.id === 'hill'); at(w.up - 0.02); G.go(w.grave.x + 26, w.grave.z, 0); spawnFoes(); G.run(40, 1 / 30); out.before = up('hill').length; G.run(60, 1 / 30); const r = up('hill')[0]; out.rises = !!r && r.sink > 0.5 && Math.hypot(r.pos.x - w.grave.x, r.pos.z - w.grave.z) < 2; G.run(240, 1 / 30); out.stands = !!r && r.sink === 0;
    at(WALK.down - 0.01); G.run(260, 1 / 30); out.gone = up().length; out.lamps = G.fx.lamps.filter((l) => l.walker).length;
    at(12); const H = G.roadside.things.hat.T, F = (k) => G.S.w.flags['rs:' + k]; G.go(H.x + 9, H.z, 0); for (let i = 0; i < 500 && H.n < 4; i++) { G.cam.yaw = Math.atan2(-(H.x - P.pos.x), -(H.z - P.pos.z)); G.hold('forward', true); G.run(1, 1 / 30); } G.hold('forward', false); out.hops = H.n; G.run(40, 1 / 30); G.go(H.x + 0.8, H.z, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(20, 1 / 30); out.hat = F('hat') === true && !H.hat.visible;
    const [sx, sz] = G.roadside.things.spade.at; G.go(sx, sz + 1.2, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(20, 1 / 30); out.dug = F('spade') === true; G.patrolOff = off; G.noDraw = was; return out;
  });
  t.check('the Uncleared walk the vale’s roads at night and are gone by day: every one of them out at ten, nobody made on top of one who wakes there, one put down stays down until the next night, one climbs out of its hole at its hour, and first light takes them all and their lights with them; the hat runs four times and is caught, and the hole is dug once', walkers.night && walkers.slow && walkers.noon === 0 && walkers.clear && walkers.back && walkers.down && walkers.next && walkers.before === 0 && walkers.rises && walkers.stands && walkers.gone === 0 && walkers.lamps === 0 && walkers.hops === 4 && walkers.hat && walkers.dug, JSON.stringify(walkers));

  /* where one is at sea (game/crossing.js, `keep`, `back`, `leap`; Session 3860): with the ship left at the drowned town the lighthouse is whole for one who comes to it alone; and a save made there, taken up
     after she has gone a crossing further, wakes them on the same stone with her where she lay and what they had left lying still there */
  const kept = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('sea-town-rock'); G.run(20, 1 / 30); const { SEA } = await import('/src/world/sea.js'), { Save } = await import('/src/game/save.js'), { continueGame } = await import('/src/game/play.js'), { Drops } = await import('/src/game/drops.js');
    const p = G.player, s = G.sail, O = SEA.origin, at = () => [p.pos.x + O[0], p.pos.y, p.pos.z + O[1], s.x + O[0], s.z + O[1]], bread = () => { const e = Drops.live.find((q) => q.d.id === 'bread'); return e ? [e.d.x + O[0], e.d.z + O[1]] : [0, 0]; }, off = (a, b) => Math.max(...a.map((q, i) => Math.abs(q - b[i])));
    const { THINGS } = await import('/src/world/seachart.js'); p.pos.set(THINGS.light.x - O[0], 36.6, THINGS.light.z + 3.1 - O[1]); p.vel.set(0, 0, 0); G.run(30, 1 / 30); out.light = G.chests.some((c) => c.def.id === 'sea-light' && c.group.visible); out.stands = p.grounded && p.pos.y > 36; Drops.spill('sea:check', p.pos.x, p.pos.y, p.pos.z + 5, 'sea', { loot: [['bread', 1]] }); const a = at(), b = bread(), mine = Save.make(); out.wrote = !!mine;
    G.crossing.skip('aurenne'); G.run(120, 1 / 30); out.gone = Math.hypot(at()[3] - a[3], at()[4] - a[4]); out.lies = off(bread(), b); /* (the save made there, and not one the game has written by itself since: it does every 75 seconds, and once did just here; Session 3851) */ continueGame(Save.keep(mine, true)); G.run(60, 1 / 30); out.back = off(at(), a); out.still = off(bread(), b); Save.drop(mine); Drops.gather(0); for (const f of ['ship', 'sea', 'dive']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('at sea by oneself: the lighthouse is whole with the ship left at the town; and a save made there and taken up after a crossing wakes one where they stood, the ship where she lay and the loot where it fell', kept.light && kept.stands && kept.wrote && kept.gone > 1000 && kept.lies < 0.1 && kept.back < 1 && kept.still < 0.1, JSON.stringify(kept));

  /* how a body runs (actors/stride.js, on the link `run-sprint`; Session 4094): the knee comes up, the foot lands near under him, one that is down does not slide, and which way he runs changes nothing but the look */
  const runsNow = await page.evaluate(async () => {
      const was = G.noDraw, mini = G.hud.drawMini; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('run-sprint'); G.run(20, 1 / 60); const { RUN } = await import('/src/actors/stride.js'), p = G.player, v = new THREE.Vector3(), at = (k) => v.setFromMatrixPosition(p.anim.b[k].matrixWorld), out = {}, own = RUN.way;
      for (const w of ['old', own]) {
        RUN.way = w; p.mode = 'move'; p.vel.set(0, 0, 0); G.go(40, 175, 0); G.cam.yaw = 0; G.run(40, 1 / 60); G.cam.yaw = 0; G.hold('forward', true); G.hold('sprint', true); G.run(70, 1 / 60); const o = out[w === 'old' ? 'old' : 'now'] = { knee: 0, slide: 0, land: [] }, feet = [null, null]; let down = [true, true];
        for (let i = 0; i < 150; i++) { if (i === 75) G.cam.yaw = 1.6; if (i === 110) G.cam.yaw = 4.7; G.run(1, 1 / 60); p.anim.root.updateMatrixWorld(true); if (i < 75) o.knee = Math.max(o.knee, at('shinR').y - p.pos.y);
          p.anim.feet.forEach((f, j) => { const on = f.sw < 0, a = at(j ? 'footL' : 'footR').clone(); if (on && feet[j] && f.pitch > -0.05 && feet[j].p > -0.05) o.slide = Math.max(o.slide, Math.hypot(a.x - feet[j].a.x, a.z - feet[j].a.z)); if (on && !down[j] && i < 75) o.land.push(-(a.z - p.pos.z)); down[j] = on; feet[j] = on ? { a, p: f.pitch } : null; }); }
        G.hold('forward', false); G.hold('sprint', false); G.run(20, 1 / 60); o.at = [p.pos.x, p.pos.z, p.stam]; }
      /* and the charge of a held blow is run on the same legs (Session 4167): the knee, and how far the ball of a foot that is down goes over the ground, from the first step of it to the end of the blow */
      { const c = out.charge = { knee: 0, slide: 0, ran: 0 }, from = [null, null]; p.mode = 'move'; p.vel.set(0, 0, 0); p.stam = p.stamMax; G.go(40, 175, 0); G.cam.yaw = 0; G.run(30, 1 / 60); const z = p.pos.z; G.hold('attack', true);
        for (let i = 0; i < 130; i++) { G.cam.yaw = 0; G.run(1, 1 / 60); const a = p.act, on = !!a && !!a.def.rush && a.held > 0; if (!on) continue; if (!a.released) { c.ran = z - p.pos.z; c.knee = Math.max(c.knee, at('shinR').y - p.pos.y); } else G.hold('attack', false); p.anim.root.updateMatrixWorld(true);
          p.anim.feet.forEach((f, j) => { if (f.sw >= 0) { from[j] = null; return; } v.set(0, -0.085, -0.165).applyMatrix4(p.anim.b[j ? 'footL' : 'footR'].matrixWorld); if (from[j]) c.slide = Math.max(c.slide, Math.hypot(v.x - from[j].x, v.z - from[j].z)); else from[j] = v.clone(); }); } G.hold('attack', false); G.run(40, 1 / 60); }
      RUN.way = own; G.jump('lock-three'); G.run(5, 1 / 60); out.gone = !G.scene.getObjectByName('run-look'); G.noDraw = was; G.hud.drawMini = mini; return out; });
  t.check('a body runs: the knee drives up, a foot lands near under it, one that is down does not slide through two hard turns, and it goes as far and tires as much as by the old way of running; and the charge of a held blow is run on the same legs', runsNow.charge.ran > 6.5 && runsNow.charge.knee > 0.78 && runsNow.charge.slide < 0.03 && runsNow.now.knee > runsNow.old.knee + 0.05 && Math.max(...runsNow.now.land) < 0.3 && runsNow.now.slide < 0.03 && runsNow.now.at.every((n, i) => Math.abs(n - runsNow.old.at[i]) < 1e-6) && runsNow.gone, JSON.stringify(runsNow));

  /* how a body climbs (actors/climb.js, on the link `climb-look`; Session 3905): what holds does not slide, a hand goes with the other side's foot, a stop is a stop, and the way back is down */
  const climbs = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('climb-look'); G.run(20, 1 / 60); const { Look } = await import('/src/game/climblook.js'), { PACES } = await import('/src/actors/climb.js'), p = G.player, out = {}, v = new THREE.Vector3();
    const ends = () => { const B = p.anim.b; p.anim.root.updateWorldMatrix(true, true); return ['handR', 'handL', 'footR', 'footL'].map((k) => B[k].getWorldPosition(v).toArray()); }, let0 = () => { G.hold('forward', false); G.hold('back', false); G.run(40, 1 / 60); };
    for (const id of ['ladder', 'rope', 'side']) {
      const w = Look.ways.find((q) => q.id === id); p.pos.set(w.foot[0] + 0.3, Look.y0, w.foot[1]); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = Math.PI / 2; G.hold('forward', true); G.run(50, 1 / 60); const o = (out[id] = { on: Look.on === w, held: 9, pairs: 0, turns: 0, nan: 0 }); let a = ends(), last = '', y = p.pos.y;
      for (let i = 0; i < 180; i++) { G.run(1, 1 / 60); const b = ends(), m = b.map((q, k) => Math.hypot(q[0] - a[k][0], q[1] - a[k][1], q[2] - a[k][2]) > 0.012); if (b.flat().some((q) => !Number.isFinite(q))) o.nan++; o.held = Math.min(o.held, m.filter((q) => !q).length); const now = m[0] && !m[1] ? 'R' : m[1] && !m[0] ? 'L' : ''; if (now && now !== last) { o.turns++; last = now; } if (now && (now === 'R' ? m[2] : m[3])) o.pairs++; a = b; }
      o.pace = (p.pos.y - y) / 3 / PACES[w.way.kind].up; G.hold('forward', false); G.run(30, 1 / 60); y = p.pos.y; G.run(60, 1 / 60); o.still = Math.abs(p.pos.y - y); o.hangs = p.mode === 'ride'; G.hold('back', true); G.run(30, 1 / 60); o.down = (p.pos.y - y) / 0.5 / PACES[w.way.kind].down; G.hold('back', false); G.hold('forward', true); for (let i = 0; i < 900 && !(p.mode === 'move' && p.pos.y > Look.top - 0.1); i++) G.run(1, 1 / 60); let0(); o.top = p.grounded && Math.abs(p.pos.y - Look.top) < 0.05;
    }
    /* the rope (world/ropes.js; Session 3955): it moves by itself, and little; from its top one is set down to one side of it, the side they push; and it is not walked through */
    { const w = Look.ways.find((q) => q.id === 'rope'), R = w.rope, r = (out.hung = { side: [] }), far = () => Math.hypot(R.at(R.foot[1])[0] - R.foot[0], R.at(R.foot[1])[1] - R.foot[2]), post = [R.top[0], R.top[2]]; G.go(p.pos.x, p.pos.z + 3, 0); p.pos.y = Look.top; let lo = 9, hi = 0; G.run(1800, 1 / 60); for (let i = 0; i < 600; i++) { G.run(1, 1 / 60); const f = far(); lo = Math.min(lo, f); hi = Math.max(hi, f); } r.sway = [+lo.toFixed(3), +hi.toFixed(3)];
      for (const s of ['left', 'right']) { p.pos.set(w.foot[0] + 0.3, Look.y0, w.foot[1]); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = Math.PI / 2; G.hold('forward', true); let near = 9; for (let i = 0; i < 1300 && !(p.mode === 'move' && p.pos.y > Look.top - 0.1); i++) { if (i === 200) G.hold(s, true); G.run(1, 1 / 60); } for (let i = 0; i < 30; i++) { G.run(1, 1 / 60); near = Math.min(near, Math.hypot(p.pos.x - post[0], p.pos.z - post[1])); } G.hold(s, false); let0(); r.side.push([+(p.pos.z - post[1]).toFixed(2), +near.toFixed(2), p.grounded && Math.abs(p.pos.y - Look.top) < 0.05]); }
      p.pos.set(post[0] - 1.6, Look.y0, post[1]); Look.wait = 1e9; const [x0, z0] = [R.foot[0], R.foot[2]]; p.pos.set(x0 + 0.02, Look.y0, z0 + 1.4); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = 0; let least = 9; G.hold('forward', true); for (let i = 0; i < 60; i++) { G.run(1, 1 / 60); least = Math.min(least, Math.hypot(p.pos.x - x0, p.pos.z - z0)); } r.shut = least; r.past = p.pos.z - z0; G.hold('forward', false); Look.wait = 0; }
    { const w = Look.ways[0]; p.pos.set(w.foot[0] + 0.3, Look.y0, w.foot[1]); G.cam.yaw = p.yaw = Math.PI / 2; G.hold('forward', true); G.run(90, 1 / 60); const y = p.pos.y; G.hold('forward', false); G.tap('jump'); G.run(80, 1 / 60); out.off = Look.on === null && p.mode === 'move' && p.pos.y < y - 0.5; }
    /* a hand is shut round the rope and not laid beside it (Session 4007): the rope goes through the hole its fingers make, thumb up, the wrist near straight; one holds before the other lets go, and a hold does not slip */
    { const w = Look.ways.find((q) => q.id === 'rope'), h = (out.grip = { off: 0, bend: 0, slip: 0, bare: 0, up: 0, n: 0 }), V = () => p.pos.clone(), A = [V(), V(), V(), V(), V(), V()], hold = [null, null];
      for (const act of ['forward', 'back']) {
        Look.wait = 0; p.pos.set(w.foot[0], Look.y0 + 2.4, w.foot[1]); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = Math.PI / 2; Look.take(w, 2.4); G.run(50, 1 / 60); G.hold(act, true); hold[0] = hold[1] = null;
        for (let t = 0; t < 150; t++) {
          G.run(1, 1 / 60); const c = p.anim.rig.curl, m = p.anim.b; let shut = 0;
          ['R', 'L'].forEach((s, i) => {
            if (!(c[s + 'x'] > 0.52)) { hold[i] = null; return; } shut++; const e = m['hand' + s].matrixWorld.elements, f = m['fore' + s].matrixWorld.elements, sg = i ? 1 : -1, [at, x, y, z, u] = A;
            at.set(e[12], e[13], e[14]); x.set(e[0], e[1], e[2]).normalize(); y.set(-e[4], -e[5], -e[6]).normalize(); z.set(e[8], e[9], e[10]); u.set(e[12] - f[12], e[13] - f[13], e[14] - f[14]).normalize(); at.addScaledVector(y, 0.084).addScaledVector(x, sg * 0.0175);
            const q = Look.rope.at(at.y); h.off = Math.max(h.off, Math.hypot(at.x - q[0], at.z - q[1])); h.bend = Math.max(h.bend, u.angleTo(y) * 57.3); h.up += z.y < 0 ? 1 : 0; h.n++; if (hold[i] === null) hold[i] = at.y; h.slip = Math.max(h.slip, Math.abs(at.y - hold[i]));
          }); if (!shut) h.bare++;
        } G.hold(act, false); Look.off(); G.run(90, 1 / 60); } h.off = +h.off.toFixed(4); h.bend = Math.round(h.bend); h.slip = +h.slip.toFixed(4); }
    /* down with sprint held (Session 3986): a slide on the rope and the ladder, that gathers, brakes to a climb when it is let go of, ends softly, is stopped over somebody's head and never hurts; battens are only climbed down quicker */
    for (const id of ['rope', 'ladder', 'side']) {
      const w = Look.ways.find((q) => q.id === id), r = (out['slide_' + id] = { hurt: 0 }), get = (h) => { Look.wait = 0; p.pos.set(w.foot[0], Look.y0 + h, w.foot[1]); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = Math.PI / 2; Look.take(w, h); G.run(40, 1 / 60); }, hp = p.hp, down = (on) => { G.hold('back', on); G.hold('sprint', on); };
      get(4.6); down(true); let y = p.pos.y, most = 0, last = 0, t = 0; for (; t < 600 && p.hung; t++) { G.run(1, 1 / 60); const v = (y - p.pos.y) * 60; if (p.hung) { if (t === 12) r.early = +v.toFixed(2); most = Math.max(most, v); last = v; } y = p.pos.y; } r.most = +most.toFixed(2); r.last = +last.toFixed(2); r.secs = +(t / 60).toFixed(2); r.knees = +(p.anim.landK || 0).toFixed(2); G.run(20, 1 / 60); r.foot = p.grounded && Math.abs(p.pos.y - Look.y0) < 0.3; down(false); G.run(40, 1 / 60);
      get(4.6); down(true); G.run(40, 1 / 60); G.hold('sprint', false); G.run(30, 1 / 60); y = p.pos.y; G.run(30, 1 / 60); r.brake = +((y - p.pos.y) * 2).toFixed(2); r.on = !!p.hung; down(false); Look.off(); G.run(60, 1 / 60);
      get(4.6); down(true); G.run(30, 1 / 60); p.mode = 'move'; p.vel.set(2, 0, 0); G.run(1, 1 / 60); r.off = !p.hung && !w.way.slip && !Look.on && p.vel.x > 0.5 && !(w.rope && w.rope.load); down(false); Look.off(); G.run(80, 1 / 60);   /* something has them off it half way */
      if (id !== 'side') { const f = { pos: p.pos.clone().set(w.foot[0], Look.y0, w.foot[1]), zone: 'vale', radius: 0.4 }; get(4.2); G.folk.push(f); down(true); G.run(300, 1 / 60); r.over = +(p.pos.y - Look.y0).toFixed(2); down(false); G.folk.pop(); Look.off(); G.run(60, 1 / 60); } r.hurt = hp - p.hp;
    }
    G.jump('lock-three'); G.run(5, 1 / 60); out.gone = !G.scene.getObjectByName('climb-look') && !Look.ways.length; G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('a body climbs: on a ladder and on a ship’s side a hand goes with the other side’s foot, turn about, and what holds does not slide; on a rope the hands take turns; one who stops hangs still, down is down, the top is stood on, and a jump lets go', ['ladder', 'rope', 'side'].every((k) => { const c = climbs[k]; return c.on && !c.nan && c.turns >= 3 && c.turns < 9 && c.still < 1e-6 && c.hangs && Math.abs(c.down + 1) < 0.05 && Math.abs(c.pace - 1) < 0.05 && c.top && (k === 'rope' ? c.held >= 1 : c.held === 2 && c.pairs === 0); }) && climbs.off && climbs.gone && climbs.grip.n > 300 && climbs.grip.up === climbs.grip.n && climbs.grip.off < 0.012 && climbs.grip.bend < 55 && climbs.grip.slip < 0.02 && !climbs.grip.bare && ['rope', 'ladder'].every((id) => { const q = climbs['slide_' + id]; return q.early < q.most * 0.7 && q.most > 2.5 && q.last < 1.6 && q.knees > 0.3 && q.foot && q.on && q.off && q.brake < 1 && q.hurt === 0 && q.over > 1.7 && q.over < 1.95; }) && climbs.slide_side.most < 1.4 && climbs.slide_side.foot && !climbs.slide_side.hurt && climbs.hung.sway[1] > 0.02 && climbs.hung.sway[1] < 0.2 && climbs.hung.sway[1] - climbs.hung.sway[0] > 0.01 && climbs.hung.side[0][0] > 0.3 && climbs.hung.side[1][0] < -0.3 && climbs.hung.side.every((q) => q[1] > 0.3 && q[2]) && climbs.hung.shut > 0.25 && climbs.hung.past < -0.3, JSON.stringify(climbs));

  /* the chart, and a coast come to without the ship (Session 3858) */
  const chart = await page.evaluate(async () => {
    G.jump('sea-skate'); const was = G.noDraw; G.noDraw = true; const { REGIONS } = await import('/src/world/regions.js'), { THINGS } = await import('/src/world/seachart.js'), { S } = await import('/src/game/state.js'), { restNow } = await import('/src/game/play.js');
    const p = G.player, c = G.crossing, o = () => REGIONS[G.region].origin, at = (x, z, y = 0.2) => { p.pos.set(x - o()[0], y, z - o()[1]); p.vel.set(0, 0, 0); G.run(40, 1 / 30); }, row = () => { const q = {}; for (const k in S.w.chart || {}) q[k] = S.w.chart[k][0]; return q; }, out = {};
    const L = THINGS.light; at(L.x, L.z + 1950); out.far = row().light || 0; at(L.x + 1380, L.z); out.near = row().light || 0; at(L.x + 5.6, L.z + 11.2, 9.2); out.stood = row().light || 0; at(THINGS.back.x + 240, THINGS.back.z); out.isle = 'back' in row(); out.sheet = G.seachart.sheet().width;
    at(2350, -1500); const lay = c.at(); G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 900 && G.zone === 'sea'; i++) { const dx = 1800 - p.pos.x - o()[0], dz = -1475 - p.pos.z - o()[1]; G.cam.yaw = Math.atan2(-dx, -dz); p.mp = p.mpMax; G.run(1, 1 / 30); } G.hold('forward', false); G.hold('sprint', false);
    out.coast = G.zone; out.left = Math.hypot(c.at()[0] - lay[0], c.at()[1] - lay[1]); restNow(S.w.restAt); G.run(30, 1 / 30); const berth = (await import('/src/world/gangway.js')).berthAt('portclare') /* (the quay itself, where she lay 200 m off it before Session 3863) */; out.quay = Math.hypot(c.at()[0] - berth[0], c.at()[1] - berth[1]); G.noDraw = was; return out;
  });
  t.check('the chart of the sea draws a place when it is seen from near and names it when it is stood on, and never the island that moves; a coast is there for one who skates in to it, the ship stays where she was left, and a rest there brings her to the quay', chart.far === 0 && chart.near === 1 && chart.stood === 2 && !chart.isle && chart.sheet > 500 && chart.coast === 'coast' && chart.left < 5 && chart.quay < 5, JSON.stringify(chart));

  /* what a great gate gives to cast (game/gatecast.js; Session 3912): on its two links, and nothing of it anywhere else */
  const casts = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, o = {}; G.noDraw = true; G.hud.drawMini = () => {}; const { Shots } = await import('/src/game/shots.js'), C = G.gatecast, p = G.player, Y = () => G.scene.getObjectByName('gatecast-yard').visible;
    G.jump('gate-cast-wind'); G.run(20, 1 / 30); G.foes.forEach((f) => { if (f.id === 'gatecast:s') f.dead = true; }); p.hp = p.hpMax = 9999; G.go(600, 588, 0); for (let i = 0; i < 400 && !Shots.flying.length; i++) G.run(1, 1 / 30); G.tap('spell'); G.run(90, 1 / 30); const hung = () => Shots.flying.filter((s) => s.hung).length; o.hung = hung(); o.paid = p.mpMax - p.mp > 15; G.tap('spell'); G.run(1, 1 / 30); o.let = !C.live && !hung(); G.run(20, 1 / 30); G.tap('spell'); G.run(30, 1 / 30); o.waits = !C.live && C.left('still') > 15; o.yard = Y();
    G.jump('gate-cast-water'); G.run(20, 1 / 30); G.foes.forEach((f) => { f.dead = true; }); let h = p.hp; G.tap('spell'); G.run(90, 1 / 30); o.heals = p.hp - h; G.go(600, 612, 0); G.run(5, 1 / 30); h = p.hp; G.run(30, 1 / 30); o.out = p.hp - h;
    { const { HOUSE: H } = await import('/src/world/gatecast-yard.js'), m = H.half + H.wall; C.clear(); G.go(H.x + 0.4, H.z, 0); p.pos.y = H.y; C.begin('spring', p); const s = C.live.pool; o.walls = [[0, 0], [m + 1, 0], [-m - 0.6, 0]].map(([x, z]) => +(s.at(H.x + x, H.z + z) !== null)).join(''); C.clear(); }   /* out at the door, and not through the wall (Session 4006) */
    G.jump('companion'); G.run(20, 1 / 30); o.gone = !C.live && !Y() && !(G.S.c.spell in { still: 1, spring: 1 }) && !G.foes.some((f) => f.id.startsWith('gatecast:')); G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  /* and they grow with Arcana, and with two of them a number says which is on F (Session 3933) */
  const grown = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, C = G.gatecast, { CASTS } = await import('/src/game/gatecast.js'), o = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('gate-spells'); G.run(20, 1 / 30); const p = G.player, f = G.foes.filter((x) => x.id.startsWith('gatecast:')); f.slice(1).forEach((x) => { x.dead = true; });
    const better = (a, b) => b.wait <= a.wait && b.secs >= a.secs && b.r >= a.r && b.heal >= a.heal; o.up = Object.keys(CASTS).every((id) => ['mend', 'take'].every((how) => [25, 50, 75, 100].every((lv) => { const a = C.stats(id, lv - 1, how), b = C.stats(id, lv, how); return better(a, b) && JSON.stringify(a) !== JSON.stringify(b) && CASTS[id].steps.some((q) => q[0] === lv); })));
    o.under = [15, 100].every((lv) => { const q = C.stats('spring', lv, 'mend'); return q.heal * q.secs < 0.5; });   /* one drink of the flask is half your health, and at once */
    for (const k of ['school1', 'school2', 'school4']) G.hold(k, false); /* (the opening's check, above, puts the 4 down to answer with and never lets it up) */
    G.tap('school2'); G.run(2, 1 / 30); o.two = G.S.c.spell; G.tap('school4'); G.run(2, 1 / 30); o.four = G.S.c.spell; G.tap('school1'); G.run(2, 1 / 30); o.one = G.S.c.spell;
    /* at 75 an enemy in the spring is slow; at 100 it is ice, until a blow breaks it, which does half again as much, and it is called to you once; nobody of theirs is healed by it, and each has its own step back a little after (Session 3982) */
    const { Cold } = await import('/src/game/cold.js'), { strike } = await import('/src/game/combat.js'), hit = (n) => { const h = f[0].hp; strike(p, f[0], { name: 'x', dmg: 1, post: 0 }, { n, charge: 1 }, f[0].centre(p.pos.clone())); return h - f[0].hp; };
    G.S.c.skills.arcana = [75, 0]; G.emit('skills'); G.tap('school2'); G.run(2, 1 / 30); G.go(600, 604, 0); let ran = 0; const mind = (f[0].update = (dt) => { ran += dt; }); f[0].pos.set(601.2, p.pos.y, 604); f[0].hp = f[0].hpMax - 40; const hurt = f[0].hp; G.tap('spell'); G.run(130, 1 / 30); ran = 0; G.run(30, 1 / 30); o.slow = +ran.toFixed(2); C.end(); C.clear(); o.own = f[0].update === mind; G.emit('resting');
    G.S.c.skills.arcana = [100, 0]; G.emit('skills'); p.mp = p.mpMax; G.tap('spell'); G.run(80, 1 / 30); ran = 0; G.run(15, 1 / 30); o.ice = Cold.solid(f[0]) && ran === 0; o.same = f[0].hp === hurt; f[0].hp = f[0].hpMax = 9999; const iced = hit(900001); o.broke = !Cold.solid(f[0]); o.more = +(iced / hit(900001)).toFixed(2);
    p.pos.x += 14; G.run(2, 1 / 30); G.tap('spell'); G.run(3, 1 / 30); o.came = C.live && Math.abs(C.live.x - p.pos.x) < 1; C.end(); o.wait = C.left('spring'); G.run(150, 1 / 30); o.free = f[0].update === mind; G.emit('resting'); o.rested = C.left('spring'); f[1].dead = false; f[1].pos.set(601.5, p.pos.y, 604); delete f[0].update; C.begin('still', p); o.down = !!f[1].bowled; C.clear();
    /* the spring is wider at every step, both ways; from 50 it takes an arrow shot into it from outside, and not before (Session 4006) */
    o.wider = ['mend', 'take'].every((how) => [25, 50, 75, 100].every((lv) => C.stats('spring', lv, how).r > C.stats('spring', lv - 1, how).r)); f[1].bowled = null; f[1].dead = false; f[1].update = () => {}; const { Shots } = await import('/src/game/shots.js');
    const shot = (lv) => { Shots.clear(); G.S.c.skills.arcana = [lv, 0]; G.emit('skills'); G.go(600, 604, 0); p.hp = p.hpMax = 9999; f[1].pos.set(600, p.pos.y, 588); C.begin('spring', p); G.run(20, 1 / 30); const from = f[1].centre(p.pos.clone()), was1 = p.onHurt; let n = 0; p.onHurt = function (...a) { n++; return was1.apply(this, a); }; Shots.loose(f[1], from, Shots.aim(from, p.centre(p.pos.clone()), 30, p.pos.clone()), { name: 'x', dmg: 1, post: 0 }); G.run(40, 1 / 30); C.clear(); delete p.onHurt; return n ? 'hit' : Shots.stuck.length ? 'fell' : 'lost'; }; o.shot = [shot(25), shot(50)].join(); Shots.clear();
    /* at 100 its edge is a wall of ice to an enemy and to nobody else, and what it has frozen it holds until it is over (Session 4065) */
    { const [a, b] = f.filter((q) => q.type === 'bandit'), put = (q, x, z) => { q.pos.set(x, p.pos.y, z); q.vel.set(0, 0, 0); q.balk = 0; }, far = (q) => Math.hypot(q.pos.x - 600, q.pos.z - 604); C.clear(); G.S.c.skills.arcana = [100, 0]; G.emit('skills'); G.go(600, 604, 0); G.run(3, 1 / 30); p.hp = p.hpMax = 99999; delete b.update; delete a.update; for (const q of [a, b]) { q.dead = false; q.mode = 'move'; q.hp = q.hpMax = 9999; q.aggro(true); }
      put(a, 602.5, 604); put(b, 600, 588); C.begin('spring', p); G.run(60, 1 / 30); let near = 99, idle = 0, most = 0, held = true; for (let i = 0; i < 150; i++) { const x = b.pos.x, z = b.pos.z; G.run(1, 1 / 30); near = Math.min(near, far(b)); idle = Math.hypot(b.pos.x - x, b.pos.z - z) < 0.01 ? idle + 1 : 0; most = Math.max(most, idle); held = held && Cold.solid(a); }
      o.out = near > 11 && most < 60; o.held = held; b.pos.set(600, p.pos.y, 592.3); G.go(600, 594.2, 0); o.struck = strike(b, p, { name: 'x', dmg: 1, post: 0 }, { n: 900100, charge: 1 }, p.pos.clone()); b.pos.set(600, p.pos.y, 588); G.cam.yaw = Math.PI / 2; p.pos.set(592, p.pos.y, 604); G.hold('forward', true); for (let i = 0; i < 90 && far(p) < 13; i++) G.run(1, 1 / 30); G.hold('forward', false); o.through = far(p) > 12.5;
      C.end(); G.run(12, 1 / 30); o.lets = Cold.solid(a); G.run(63, 1 / 30); o.loose = !Cold.solid(a); C.clear(); }
    G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('a gate’s spell grows at each of its four steps in Arcana and never beyond one drink of the flask; its number puts it on F; the spring heals no enemy, slows one that stands in it, and at the last step freezes it until a blow breaks the ice and does half as much again; it lets go of it, and comes when it is called; it is wider at every step, takes an arrow from outside at the second and not before; still air’s blast then throws one down; a rest ends the wait; at the last step its edge is ice no enemy comes in by and no blow of theirs crosses, which you walk through, and what it froze it holds until it is over', grown.out && grown.held && grown.struck === 'none' && grown.through && grown.lets && grown.loose && grown.up && grown.under && grown.two === 'spring' && grown.four === 'still' && grown.one === 'still' && grown.slow > 0.3 && grown.slow < 0.42 && grown.own && grown.ice && grown.same && grown.broke && grown.more > 1.4 && grown.more < 1.6 && grown.down && grown.wider && grown.shot === 'hit,fell' && grown.came && grown.free && grown.wait > 15 && grown.rested === 0, JSON.stringify(grown));
  /* stone's ring is thrown down by F again, at any Arcana, mended or taken (Session 4202; game/ringcast.js) */
  const thrown = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, C = G.gatecast, o = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('gate-cast-stone'); G.run(20, 1 / 30); const p = G.player, f = G.foes.filter((x) => /^gatecast:r[0-3]$/.test(x.id)), { CASTS } = await import('/src/game/gatecast.js'); G.foes.forEach((x) => { if (!f.includes(x)) x.dead = true; }); const mate = G.beside('soldier') && G.ally;
    /* two at the stones, one shut in, one far off; your fellow beside one of the two; and a stone that is asked to hold something up */
    const AT = [[0, -4.8], [4.8, 0], [0.6, -2], [0, -13]], once = (lv, how) => {
      C.clear(); G.emit('resting'); G.gateGives('cloch', how); G.S.c.skills.arcana = [lv, 0]; G.emit('skills'); G.go(600, 604, 0); p.hp = p.hpMax = 9999; p.mp = p.mpMax; f.forEach((x, i) => { delete x.update; x.bowled = null; x.mode = 'move'; x.hp = x.hpMax = 9999; x.update = () => {}; x.pos.set(600 + AT[i][0], p.pos.y, 604 + AT[i][1]); }); C.begin('ring', p); C.live.x = 600; C.live.z = 604;
      if (mate) { mate.hp = mate.hpMax; mate.update = () => {}; mate.pos.set(600 + 3.6, p.pos.y, 604 + 3.6); } G.run(24, 1 / 30); const gate = () => G.ringcast.stands('vale', 596, 604, 0.5) !== null, harm = () => f.map((x) => Math.round(x.hpMax - x.hp)), mine = mate ? mate.hp : 0, n = []; for (let i = 0; i < 3; i++) { gate(); G.run(1, 1 / 30); }
      G.tap('spell'); G.run(36, 1 / 30); const held = gate(), h1 = harm(), down = f.slice(0, 3).every((x) => x.bowled); let again = false; for (let i = 0; i < 90 && C.live; i++) { G.run(1, 1 / 30); if (C.live && C.live.fell === null) again = true; } if (C.live) { G.tap('spell'); G.run(45, 1 / 30); }
      n.push(h1[0] > 0 && h1[1] > 0 && h1[2] > 0 && h1[2] < h1[0] / 2 && h1[3] === 0, down, held, again, harm()[3] === 0 && p.hp === p.hpMax && (!mate || mate.hp === mine), !C.live); return n.map(Number).join(''); };
    o.all = [[10, 'mend'], [50, 'mend'], [50, 'take'], [100, 'mend'], [100, 'take']].map(([lv, how]) => once(lv, how)).join(); o.more = [25, 50].every((lv) => C.stats('ring', lv).hurt > C.stats('ring', lv - 1).hurt); o.says = CASTS.ring.line.length > 0 && !!mate; C.clear(); G.beside(); if (mate) delete mate.update; G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('the Ring’s key again throws the stones down, from the first of Arcana, mended or taken: on everyone at the stones, hard, and lightly on one shut in; not on one far off, nor on you or whoever fights beside you; a stone that holds something up stays; and at the last step they get up again and are thrown once more', thrown.all === '111011,111011,111011,111111,111111' && thrown.more && thrown.says, JSON.stringify(thrown));
  t.check('a gate’s cast: still air holds the arrows in flight and lets them go at a second press, and is then to be waited for; the spring heals one who stands in it and not one who has left it, and goes out at a door and not through a wall; and no other link has either', casts.hung > 0 && casts.paid && casts.let && casts.waits && casts.yard && casts.heals > 5 && casts.out < 0.5 && casts.walls === '110' && casts.gone, JSON.stringify(casts));
  /* the ice under a skater is one thing wherever it is (fx/skateice.js; Session 4079): on the bay it lies just over the water, on the grass on the ground, and it is gone a few seconds after */
  const oneIce = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, o = {}, p = G.player, C = G.schoolsOf; G.noDraw = true; G.hud.drawMini = () => {}; const { SkateIce: I } = await import('/src/fx/skateice.js'); G.jump('school-water'); G.run(20, 1 / 30);
    const go = (n) => { C.icy(true); G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < n; i++) { p.mp = p.mpMax; G.run(1, 1 / 30); } }, stop = () => { G.hold('forward', false); G.hold('sprint', false); C.icy(false); };
    go(30); o.land = I.mesh.visible && I.marks.length > 8 && I.marks.every((q) => !q.wet && Math.abs(q.y - G.Land.heightAt(q.x, q.z)) < 0.4); stop(); G.run(120, 1 / 30); o.gone = !I.mesh.visible && !I.marks.length;
    G.go(96, 0, 0.4); G.cam.yaw = 0.4; p.pos.y = 0; G.run(3, 1 / 30); go(30); o.water = I.mesh.visible && I.marks.length > 8 && I.marks.every((q) => q.wet && q.y > 0.02 && q.y < 0.08); stop(); G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('the ice under a skater is the same strip on the bay and on the grass, lies on what is under it, and is gone soon after', oneIce.land && oneIce.gone && oneIce.water, JSON.stringify(oneIce));
  /* the giant crab of the wreck (Session 3965): it is still there when it has killed you, and whole again when you wake; and what is broken of it stays broken */
  const crab = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, p = G.player, o = {}; G.noDraw = true; G.hud.drawMini = () => {}; const M = await import('/src/world/coast-wreck-crab.js'), of = () => G.foes.find((f) => f.id === 'coast:wreck:crab');
    G.jump('coast-wreck'); G.run(20, 1 / 30); let f = of(), e = f.wk; e.lit = true; for (let i = 0; i < 300 && !e.awake; i++) { p.hp = p.hpMax; G.step(1 / 30); } const quiet = (n) => { for (let i = 0; i < n; i++) { e.cool = 9; p.hp = p.hpMax; G.step(1 / 30); } };
    const hit = (part) => { e.mv = null; e.part = part; e.partT = G.t; f.hp -= 4; f.onHurt(p, { big: true }, 0, 0); }, off = (part, gone) => { for (let i = 0; i < 40 && !gone(); i++) hit(part); };
    off('leg1', () => e.gone[1]); quiet(700); o.stays = e.gone[1] && f.anim.feet[1].gone && f.parts[1].at(p.pos.clone()) === null; for (const i of [0, 2, 3]) off('leg' + i, () => e.gone[i]); quiet(60); o.over = e.mv && e.mv.k === 'tip' && e.side === 1; quiet(900); o.up = e.tip === 0 && e.prop === 1;
    off('claw0', () => e.torn[0]); quiet(1500); o.down = e.mv && e.mv.k === 'tip';
    /* down, nothing hurts but what is seen to strike (Session 4000): in the hatch, only as one of its three lands; and out on the sand past the gangway, or against the planks, nothing at all */
    { const stand = (l, z, n) => { const c = Math.cos(e.hy), k = Math.sin(e.hy), x = e.side * (1.6 + l), r = { hurt: 0, blind: 0 }; for (let i = 0; i < n; i++) { if (i % 40 === 0) G.go(f.pos.x + x * c + z * k, f.pos.z - x * k + z * c, 0); p.hp = p.hpMax; G.step(1 / 30); if (p.hp < p.hpMax) { r.hurt++; const q = e.mv.st; if (!q || q.t < q.at - 0.25 || q.t > q.at + 0.4) r.blind++; } } return r; };
      const a = stand(4.6, 7, 600), b = stand(13, 7, 300), d = stand(-6.5, 9, 300); o.seen = a.hurt > 1 && !a.blind && !b.hurt && !d.hurt; if (!o.seen) o.what = JSON.stringify([a, b, d]); }
    /* and a sword reaches the soft of it: the blow steps to its skin and bends down to it (Session 4067). It is given the time to stand: none of its three is begun */
    { const c = Math.cos(e.hy), k = Math.sin(e.hy), x = e.side * 4.8; let n = 0; const H = f.onHurt; for (let i = 0; i < 6; i++) { f.hp = Math.max(f.hp, 400); let got = false; f.onHurt = (...q) => { got = got || e.part === 'soft'; H(...q); }; G.go(f.pos.x + x * c + 7 * k, f.pos.z - x * k + 7 * c, 0); for (let j = 0; j < 100; j++) { p.hp = p.hpMax; p.stam = 100; e.mv.st = null; e.mv.thr = e.mv.t + 9; const m = f.aimAt, d = Math.hypot(m.x - p.pos.x, m.z - p.pos.z); G.cam.yaw = Math.atan2(p.pos.x - m.x, p.pos.z - m.z); G.hold('forward', d > 1.6); if (j === 45) G.tap('attack'); G.step(1 / 60); } G.hold('forward', false); if (got) n++; } f.onHurt = H; o.reach = n >= 5; if (!o.reach) o.what = 'reached ' + n; }
    p.hp = 0; p.onDie(f, 0, 0); G.run(60, 1 / 30); o.here = p.dead && of() === f && e.awake && f.rig.root.visible && f.rig.root.parent !== null && f.pos.y > -2; G.emit('respawn'); G.run(60, 1 / 30); f = of(); e = f.wk; o.back = !p.dead && !!f && f.hp === f.hpMax && !e.awake && f.rig.root.visible && !e.gone.some(Boolean) && !e.torn.some(Boolean) && G.foes.filter((q) => q.id === f.id).length === 1;
    G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('the giant crab: a broken leg stays broken, with four of a side it is over, it gets up on its claw and with that broken it stays down, and hurts there only with what is seen to strike, and a sword reaches the soft of it; it is there when it has killed you and whole when you wake', Object.values(crab).length === 8 && Object.values(crab).every(Boolean), JSON.stringify(crab));

  /* the slip beside a place on the chart (world/seaplaces.js, ui/mapslip.js; Session 3907): nothing not yet stood on is named, danger is told against who one is now, and each place's own flags say when it is done */
  const slips = await page.evaluate(async () => {
    const was = G.noDraw, out = {}; G.noDraw = true; G.jump('sea-chart-places'); G.run(10, 1 / 30); G.openChart();
    const { PLACES } = await import('/src/world/seaplaces.js'), of = (id) => G.seachart.spots().find((q) => q.id === id).slip(), names = Object.values(PLACES).flatMap((q) => [q.name, q.lit]).filter(Boolean);
    out.told = ['fog', 'ice', 'perch'].every((id) => { const d = of(id), w = d.title + d.text; return d.danger && d.text && !names.some((n) => w.includes(n.replace(/^The /, ''))); }); out.isle = !G.seachart.spots().some((q) => q.id === 'back');
    out.states = ['light', 'town', 'rings'].map((id) => of(id).state).join(); out.none = of('perch').danger.n; const p = G.player, a = G.seachart.danger('ice').n, k = [p.power, p.hpMax]; p.power *= 6; p.hpMax *= 6; out.eases = a > G.seachart.danger('ice').n; [p.power, p.hpMax] = k;
    const w = G.S.w, c = G.S.c, open = (...l) => { for (const id of l) { w.taken['chest:' + id] = true; w.taken['chest:' + id + ':treasure'] = true; } }; w.chart = {}; for (const id in PLACES) w.chart[id] = [2, 0, 0]; open('sea-perch', 'sea-rings', 'sea-town', 'sea-fog-last', 'sea:ice'); c.moves = [...(c.moves || []), 'uisce:sprint'];
    out.left = Object.keys(PLACES).filter((id) => of(id).state !== 'done').join(); w.flags['fog:away'] = true; w.dead['icebound:0'] = true; out.after = Object.keys(PLACES).filter((id) => of(id).state !== 'done').join();
    const seen = []; for (let i = 0; i < 10; i++) { dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); const s = document.querySelector('.pn-slip'); seen.push(s && !s.hidden ? s.querySelector('h3').textContent : ''); } out.keys = new Set(seen).size; G.Panels.close(); G.noDraw = was; return out;
  });
  t.check('a slip beside each place on the chart: what is only heard of is not named, its danger is less for a stronger character, each place is done by its own flags, and Enter goes from one to the next', slips.told && slips.isle && slips.states === 'done,left,left' && slips.none === 0 && slips.eases && slips.left === 'fog,ice' && slips.after === '' && slips.keys === 10, JSON.stringify(slips));

  /* the cold (Session 3988; game/coldland.js): what is worn decides how fast, the clock and never the frame counts it, a menu and a talk stop it, a fire ends it, no cold on land kills and the sea does whatever is worn; and a game with no cold in it is what it was */
  const cold = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, o = {}; G.noDraw = true; G.hud.drawMini = () => {}; const { CAMP } = await import('/src/world/coldcamp.js'), C = G.cold, bare = () => { for (const s of ['body', 'cloak', 'head', 'hands', 'legs']) G.S.c.equip[s] = null; };
    G.jump('tor-top'); G.run(60, 1 / 30); o.none = !C.on && G.S.c.cold === 0 && !C.rule();
    G.jump('cold-snow'); G.run(10, 1 / 30); let p = G.player, c = G.S.c; const run = (n, dt) => { c.cold = 0; const h = G.sky.hour; G.go(-890, -884, 0); G.run(n, dt); G.sky.hour = h; return c.cold; };
    const thin = run(600, 1 / 30); o.clock = Math.abs(run(1200, 1 / 60) - thin) < 0.05; bare(); const rags = run(600, 1 / 30); c.equip.cloak = 'fur_cloak'; c.equip.body = 'studded_coat'; const furs = run(600, 1 / 30); o.worn = rags > thin && thin > furs * 2; bare();
    c.cold = 60; G.paused = true; G.run(60, 1 / 30); G.paused = false; G.talking = true; G.run(60, 1 / 30); G.talking = false; o.still = c.cold === 60;
    c.cold = 100; p.hp = p.hpMax; G.run(1500, 1 / 30); o.land = !p.dead && Math.abs(p.hp - p.hpMax * 0.6) < 0.5 && p.coldK < 0.5; p.stam = 0; const top = c.coldHeld; G.go(CAMP.a[0] + 1.5, CAMP.a[1] - 1.4, 0); G.run(750, 1 / 30); o.fire = c.cold === 0 && top > 40 && p.hp > p.hpMax - 0.5 && p.coldK === 1;
    /* a plunge into ice goes to shivering and no further and harms nobody; fifteen seconds of a hot bath leave a day of a fifth less cold, which a second bath does not add to (Session 4089) */
    { G.jump('cold-snow'); G.run(10, 1 / 30); p = G.player; c = G.S.c; const q = run(300, 1 / 30), at = C.bathAt; C.bathAt = () => 'ice'; G.run(360, 1 / 30); const ice = c.cold, hp = p.hp === p.hpMax; C.bathAt = () => 'hot'; G.run(420, 1 / 30); const early = !!c.warmed; G.run(90, 1 / 30); const one = c.warmed && c.warmed.until; G.run(480, 1 / 30); C.bathAt = at; const day = c.warmed.until - (G.S.w.day * 24 + G.S.w.hour), w = run(300, 1 / 30) / q; c.warmed = null; o.bath = ice > 50 && ice < 75 && hp && !early && !!one && c.cold >= 0 && Math.abs(day - 24) < 0.2 && Math.abs(w - 0.8) < 0.02; o.bathed = [ice, hp, early, day, w].join(); }
    G.jump('cold-sea'); G.run(20, 1 / 30); p = G.player; c = G.S.c; const yaw = p.yaw; G.hold('forward', true); let n = 0; for (; n < 90 && !C.sea; n++) G.run(2, 1 / 30); G.run(20, 1 / 30); G.hold('forward', false); o.in = C.sea > 0; let secs = C.sea; for (; secs < 60 && !p.dead; secs += 1 / 30) G.run(1, 1 / 30); o.sea = Math.abs(secs - 30) < 1.5;
    /* and in, and out of it again by the way one went in, and up to the fire, on foot and alive */
    G.jump('cold-sea'); G.run(20, 1 / 30); p = G.player; c = G.S.c; G.hold('forward', true); for (let i = 0; i < 90 && !C.sea; i++) G.run(2, 1 / 30); G.run(60, 1 / 30); const f = () => G.fx.fires.find((q) => q.zone === 'sea' && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 90); const { out } = await import('/src/world/seaice.js'); o.wet = 0;
    for (const q of [out(-34, 60.4), out(-21, 57.6), out(-5, 54.8), out(0, 54.3)]) for (let i = 0; i < 400 && Math.hypot(q[0] - p.pos.x, q[1] - p.pos.z) > 1.3; i++) { G.cam.yaw = Math.atan2(-(q[0] - p.pos.x), -(q[1] - p.pos.z)); G.run(1, 1 / 30); o.wet = Math.max(o.wet, c.cold); }
    G.hold('forward', false); G.run(800, 1 / 30); o.out = !p.dead && !!f() && c.cold === 0 && o.wet > 10 && o.wet < 90; /* 18 to 25, by where the swell is as one goes in (Session 4018) */ o.wet = +o.wet.toFixed(1); o.yaw = Number.isFinite(yaw); o.secs = +secs.toFixed(1); G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('the cold: slower in warm clothes, by the clock and not the frame, still in a menu and a talk, gone at a fire, never a death on land, half a minute in the sea whatever is worn, and time to climb out and reach the fire; an ice bath to shivering and no further, a hot one a fifth less cold for a day and never more', cold.bath && cold.none && cold.clock && cold.worn && cold.still && cold.land && cold.fire && cold.in && cold.sea && cold.out, JSON.stringify(cold));

  // the unfinished keep's outlaws come up the scaffold after whoever is on it, as far as the gap, and the man at the crane knows of nobody under him; the cliff stair's four each hold their own stretch, whoever shouts (Session 4038; world/fieldkeep.js)
  const held = await page.evaluate(async () => {
    const { keepAt, keepBase, KEEPWORKS } = await import('/src/world/keepworks.js'), { stairPlan } = await import('/src/world/cliffstair.js'), was = G.noDraw, o = {}, p = () => G.player, men = (id) => G.foes.filter((f) => f.id.startsWith(id + ':')), ai = (id) => men(id).map((f) => f.ai).join(), to = (id, n) => { G.jump(id); G.noDraw = true; G.run(n, 1 / 30); };
    const stand = (x, z, y, n) => { let top = 0; for (let i = 0; i < n; i++) { p().hp = p().hpMax; p().pos.set(x, y, z); G.run(1, 1 / 30); top = Math.max(top, men('keepworks')[1].pos.y - keepBase()); } return top; };
    to('keepworks-chase', 5); { const [x, z] = keepAt(-7.1, -6.6); o.top = +stand(x, z, keepBase() + KEEPWORKS.walk.l1 + 0.02, 330).toFixed(1); } o.boss = men('keepworks')[3].ai; o.south = men('keepworks').slice(0, 2).every((f) => f.pos.z > KEEPWORKS.z - 3.6);
    const P = stairPlan(); to('cliffstair-held', 30); o.low = ai('cliffstair'); to('cliffstair-gap', 30); o.gap = ai('cliffstair'); stand(822, P.gallery.z + 0.6, P.gallery.y + 0.02, 30); o.over = ai('cliffstair');
    o.errs = G.errs.length; G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return o;
  });
  t.check('the unfinished keep’s outlaws follow one up the scaffold as far as its gap, and the man at the crane does not come down; on the cliff stair each man wakes for his own stretch alone',
    held.top > 2.5 && held.south && held.boss === 'idle' && held.low === 'fight,idle,idle,idle' && held.gap === 'idle,idle,idle,idle' && held.over === 'idle,fight,idle,idle' && !held.errs, JSON.stringify(held));
  // and the way past its fifth flight is open to a running jump: that flight is laid by the rock and the walkway under it is 2.65 m of plank, room to pass beside its rail, so the jump over the gallery’s gap goes on to the landing beyond (Session 4130; his note: the stair covered the only walkway)
  const leap = await page.evaluate(async () => {
    const { stairPlan, CLIFFSTAIR } = await import('/src/world/cliffstair.js'), was = G.noDraw, miss = [], p = () => G.player;
    G.jump('cliffstair-gap'); G.noDraw = true; G.run(30, 1 / 30);
    for (const f of G.foes.filter((x) => x.id.startsWith('cliffstair:'))) { f.release(); f.dispose(); G.foes.splice(G.foes.indexOf(f), 1); G.actors.splice(G.actors.indexOf(f), 1); }   /* what is asked here is the stair's, not the four who hold it: out of both lists, as `spawnFoes` does it, for one cut out of G.foes alone is still stepped from G.actors, and still strikes (Session 4159) */
    const g = stairPlan().gallery, far = CLIFFSTAIR.gap[1];
    for (const w of [0.3, 0.5, 0.7]) for (const d of [0.1, 0.3, 0.5]) {
      p().act = null; p().mode = 'move'; p().hp = p().hpMax; p().pos.set(far + 3, g.y + 0.02, g.z + w); p().vel.set(0, 0, 0); p().yaw = G.cam.yaw = Math.PI / 2; G.run(20, 1 / 60);
      let up = false; G.hold('forward', true);
      for (let i = 0; i < 300 && p().pos.y > g.y - 1 && p().pos.x > 820.2; i++) { G.cam.yaw = Math.PI / 2; if (!up && p().pos.x <= far + d) { G.tap('jump'); up = true; } G.run(1, 1 / 60); }
      G.hold('forward', false);
      if (!(p().pos.x <= 820.2 && p().pos.y > g.y - 0.5)) miss.push(`${w}/${d}: ${p().pos.x.toFixed(1)}, ${(p().pos.y - g.y).toFixed(1)}`);
    }
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return miss;
  });
  t.check('on the cliff stair a running jump clears the gallery’s gap and reaches the landing past the fifth flight, from nine places', !leap.length, leap.join('; '));
  // what has a face to it lands with its face: every blow of the axe's hand and the mace's, at the middle of its window (Session 4019; actors/facefirst.js)
  const faces = await page.evaluate(async () => {
    const { MOVES } = await import('/src/game/moves.js'), { equip, give } = await import('/src/game/state.js'), was = G.noDraw, p = G.player, V = THREE.Vector3, out = { n: 0, worst: 0, bad: [] }; G.jump('swing-heavy'); G.noDraw = true; G.run(30, 1 / 60);
    const axe = ['chop', 'hack', 'fell', 'cleave', 'hew', 'brain', 'fell_fall', 'cleave_leap'], mace = ['clout', 'swat', 'heave', 'smash', 'batter', 'upend', 'heave_fall', 'smash_leap'],
      round = ['reave', 'whirl', 'sunder', 'gyre', 'hale', 'lop', 'sunder_fall', 'gyre_leap'], down = ['drub', 'drub2', 'stave', 'quell', 'heft', 'fell2', 'stave_fall', 'quell_leap'];   /* (the great axe's and the maul's; Session 4078) */
    for (const [id, L] of [['wood_axe', axe], ['steel_mace', mace], ['forge_hammer', mace], ['iron_greataxe', round], ['steel_maul', down], ['steel_sword', ['light1', 'light2', 'light3', 'heavy']], ['steel_greatsword', ['mow', 'mowback', 'crown', 'reap']], ['steel_dagger', ['slit']]]) { give(id, 1, true); equip(id); G.run(50, 1 / 60);
      for (const m of L) { const d = MOVES[m], A = p.startMove(d), H = new V(), B = new V(), F = new V(), Z = new V(); p.mode = 'attack'; p.stam = 99; let q = 0, deg = null; while (A.t < d.hit[1] && q++ < 200) { G.run(1, 1 / 120); const it = p.anim.item; it.updateWorldMatrix(true, false); B.copy(H); H.set(0, 0, -it.userData.len * 0.86).applyMatrix4(it.matrixWorld); if (deg === null && A.t >= (d.hit[0] + d.hit[1]) / 2) { it.matrixWorld.extractBasis(it.userData.across ? F : Z, it.userData.across ? Z : F, B.clone()); const w = H.clone().sub(B); it.matrixWorld.extractBasis(new V(), new V(), Z); Z.normalize(); w.addScaledVector(Z, -w.dot(Z)); deg = Math.round(F.negate().normalize().angleTo(w) * 57.3); if (/sword|dagger|maul/.test(id)) deg = Math.min(deg, 180 - deg); /* (either edge) */ } }
        out.n++; out.worst = Math.max(out.worst, deg ?? 999); if (!(deg < 20)) out.bad.push(id + ' ' + m + ' ' + deg); p.act = null; p.mode = 'move'; G.run(24, 1 / 60); } }
    /* one blow linked to the next: the face does not jump round (Session 4034) */
    equip('steel_axe'); G.run(50, 1 / 60); out.snap = 0; { let y0 = null; const y = new V(), z = new V(), z0 = new V(); for (const m of ['chop', 'hack', 'fell', 'chop']) { const d = MOVES[m], A = p.startMove(d); p.mode = 'attack'; p.stam = 99; let q = 0; while (A.t < d.chain && q++ < 200) { G.run(1, 1 / 120); const it = p.anim.item; it.updateWorldMatrix(true, false); it.matrixWorld.extractBasis(new V(), y, z); y.normalize(); z.normalize(); if (y0 && (m !== 'chop' || A.n > 1) && z.angleTo(z0) < 0.35) out.snap = Math.max(out.snap, Math.round(y.angleTo(y0) * 57.3)); y0 = y0 || new V(); y0.copy(y); z0.copy(z); } } p.act = null; p.mode = 'move'; G.run(24, 1 / 60); }
    G.jump('forge'); G.noDraw = true; G.run(20, 1 / 60); G.go(-26, 134); G.run(60, 1 / 60); const b = G.folk.find((x) => x.id === 'bram'), I = b.errand.iron; const wait = (ok) => { for (let i = 0; i < 160 && !ok(); i++) G.run(15, 1 / 30); return ok(); }, mini = G.hud.drawMini; G.hud.drawMini = () => {}; /* (he may be on his way to the fire as this begins, if somebody stood by him) */
    out.iron = wait(() => !b.errand.away && I.visible && I.heat > 0.5 && b.st.gesture === 'hammer') && 'hammer'; out.fire = wait(() => b.errand.away); wait(() => !b.errand.away); G.hud.drawMini = mini; out.back = !b.errand.away && I.heat > 0.7 && Math.hypot(b.pos.x - b.home.x, b.pos.z - b.home.z) < 0.05; G.noDraw = was; return out;
  });
  t.check('an axe’s edge, a mace’s flange, a hammer’s face and a blade’s edge are what lands, and none of it jumps round between two blows; and Bram has a hot iron on his anvil, and takes it to his fire and back', faces.n === 49 && faces.snap < 45 && !faces.bad.length && faces.iron === 'hammer' && faces.fire && faces.back, JSON.stringify(faces));

  // a great axe's held blow goes round, and all three who stand about you have it once; a maul's is one enemy's, whom it throws, and the ground answers (Session 4078)
  const twoHands = await page.evaluate(async () => {
    const { MOVES } = await import('/src/game/moves.js'), was = G.noDraw, p = G.player, o = {}; const one = (id, sel) => { G.jump(id); G.noDraw = true; G.run(30, 1 / 60); const F = G.foes.filter((f) => f.id.startsWith('field:')), hits = {}; let thump = 0, thrown = 0; if (!o.heard) { o.heard = 1; G.on('hit', (a, f) => { if (a === p && o.on) o.on[f.id.slice(-1)] = (o.on[f.id.slice(-1)] || 0) + 1; }); G.on('thump', () => { o.thump = (o.thump || 0) + 1; }); } o.on = hits; void thump;
      F.forEach((f, i) => { const a = (i - 1) * sel; f.pos.x = p.pos.x - Math.sin(p.yaw + a) * 1.9; f.pos.z = p.pos.z - Math.cos(p.yaw + a) * 1.9; f.cool = 9; f.hp = f.hpMax = 900; }); const at = F.map((f) => [f.pos.x, f.pos.z]); p.startMove(MOVES[p.hand.held], { released: true, aimYaw: p.yaw }); p.mode = 'attack'; for (let i = 0; i < 100; i++) { /* (nobody walks off before the blow is there) */ if (p.act && p.act.t < p.act.def.hit[0]) F.forEach((f, k) => { f.pos.x = at[k][0]; f.pos.z = at[k][1]; f.act = null; }); G.run(1, 1 / 60); thrown = Math.max(thrown, F.filter((f) => f.bowled).length); } return { n: F.length, hits, thrown, by: p.hand.name }; };
    o.axe = one('fight-greataxe', 1.25); o.thump = 0; o.maul = one('fight-maul', 1.25); o.on = null; o.errs = G.errs.length; G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return o;
  });
  t.check('a great axe held goes all the way round, and three who stand about you are struck once each; a maul held comes down on one, throws them, and shakes the ground', Object.values(twoHands.axe.hits).join() === '1,1,1' && twoHands.axe.by === 'greataxe' && !twoHands.axe.thrown && twoHands.maul.by === 'maul' && twoHands.maul.thrown >= 1 && twoHands.thump === 1 && !twoHands.errs, JSON.stringify(twoHands));

  /* a blow that is seen to go in does something (Session 4082): a great creature's body answers a blade as it is drawn, at its wings and its legs too, and the air beside it does not */
  const skin = await page.evaluate(() => {
    const was = G.noDraw, V = THREE.Vector3, out = {}; for (const [id, kind] of [['bear', 'bear'], ['troll', 'troll'], ['gargoyle', 'gargoyle'], ['spider-nest', 'spider'], ['faolchu', 'faolchu']]) {
      G.jump(id); G.noDraw = true; G.run(30, 1 / 60); const f = G.foes.find((q) => q.type === kind && !q.dead && q.zone === G.player.zone), m = f && f.rig.mesh; if (!m) { out[id] = 'none'; continue; }
      f.rig.root.updateMatrixWorld(true); m.skeleton.update(); const v = new V(), N = m.geometry.attributes.position.count; let n = 0, no = 0, far = 0, wide = 0; for (let i = 0; i < N; i += Math.ceil(N / 400)) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); n++; if (!G.Skin.at(f, v.x, v.y, v.z, 0.15)) no++; const x = v.x - f.pos.x, z = v.z - f.pos.z, l = Math.hypot(x, z); if (l > far) far = l; if (l > f.radius + 0.2) wide++; }
      out[id] = [n > 100, no, wide > 0, G.Skin.at(f, f.pos.x + far + 1, f.pos.y + 1, f.pos.z, 0.42)].join(); }
    G.noDraw = was; return out;
  });
  t.check('a bear, a troll, a gargoyle, a spider and the Faolchú answer a blade wherever they are drawn, and nowhere that they are not', Object.values(skin).every((q) => q === 'true,0,true,false'), JSON.stringify(skin));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
