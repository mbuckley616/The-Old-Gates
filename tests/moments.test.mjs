// The other half of `jumps`, from the opening on: what is in the places the jump-ins open on, and the player's own save left exactly
// as it was. A suite of its own since Session 3936: the two together had reached the fifteen minutes a suite is given, and every pull
// request waits for the slowest. A new check goes in whichever of the two is the shorter, beside others of its kind.
import { open, suite } from './lib/kit.mjs';

const t = suite('moments'), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000);   /* (as `jumps` does, and why) */
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
const ARMS_OUT = -12;   /* centimetres: how far inside his padded chest an elbow or a wrist of the Outlaw Chief's may be in a move (Session 3537; -20 to -27 before it) */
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
    press('ArrowRight'); press('ArrowDown'); press('ArrowRight'); press('ArrowRight'); O.choose('tint', 'grey'); O.choose('beard', 'full'); O.choose('voice', 'woman'); document.querySelectorAll('.op-row')[5].querySelectorAll('.op-arrow')[1].click();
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
    op.look === 'look,false,true,true,true false false {"skin":"tan","hair":"tail","tint":"grey","beard":"full","voice":"woman","build":"broad"} 13081206,short,2759700,,, 11566938,tail,8749952,8749952,true,1.12 turned 0,0,false,false,2'
    && op.glass === 'hello,true,true,,0,false' && op.rim && op.stand === 0.76 && op.seen === 'inspect,false,true,true,The bow, inspect,false,true,true,The staff, glass,true,false,false,The staff, true' && op.took === 'picked worn_bow sword,staff,wand false []' && op.asked === 'name [] Maren… glass [sword,bow,staff,wand] want That may be a first go' && op.woke === 'false,Maren,bow,breakfast tan/tail/grey/full/woman/broad 11566938,tail,8749952,8749952,true,1.12,worn_bow,true,20,crypt 0 false,true,true,false,true,true'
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

  /* the packs that roam (backlog 1.14; Session 3347): where the hour has them, in sight of one who comes near and moved on
     when nobody is; and the one that leads gives up all its kind can */
  const roam = await page.evaluate(async () => {
    const { roamAt, PACKS, ROAM } = await import('/src/world/layout.js'), { S } = await import('/src/game/state.js'), was = G.noDraw, p = G.player;
    G.jump('pack'); G.run(45, 1 / 30);
    const mine = G.foes.filter((f) => f.id.startsWith('pack:westmeadow:')), lead = mine[0], all = G.foes.filter((f) => f.route && f.id.startsWith('pack:') /* the bears walk rounds too (world/wild.js), and are no pack */);
    const out = { packs: PACKS.vale.length, bodies: all.length, wet: all.filter((f) => f.pos.y < 0.3).length, near: mine.map((f) => Math.round(f.dist(p))), idle: mine.every((f) => f.ai === 'idle'), every: 24 % ROAM.every };
    /* no round crosses anything built (Session 3413: the east shore's ran through the tall ruin, and wolves set down on that leg stood on its top) */
    out.built = PACKS.vale.filter((k) => k.route.some((a, i) => { const b = k.route[(i + 1) % k.route.length]; for (let u = 0; u <= 1; u += 0.02) { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; if (G.Zones.vale.groundAt(x, z, 1e9) > G.Land.heightAt(x, z) + 1) return true; } return false; })).map((k) => k.id).join();
    /* and none walks through another, on a leg and at rest (Session 3842) */
    { let m = 99; const at = [p.pos.x, p.pos.z]; for (const f of mine) f.sight = 0; for (let i = 0; i < 260; i++) { G.go(lead.pos.x + 45, lead.pos.z); G.run(8, 1 / 30); mine.forEach((f, n) => mine.slice(n + 1).forEach((o) => { m = Math.min(m, f.dist(o)); })); } out.apart = m > 1.5 || m; for (const f of mine) f.sight = f.k.sight; G.go(...at); }
    /* two hours on, from far off: put where the hour has them, with no walking */
    const at = [p.pos.x, p.pos.z]; G.go(at[0] + 300, at[1]); G.sky.hour += 2; G.run(3, 1 / 30);
    const q = roamAt(lead.route, G.sky.hour, lead.phase); out.moved = +Math.hypot(lead.pos.x - q.x, lead.pos.z - q.z).toFixed(1); out.far = Math.round(Math.hypot(q.x - (at[0] - 30), q.z - at[1]));
    /* and met there: stood by it, it is fought and falls, and its pelt lies where it fell (a wolf's is a chance; a leader's is sure) */
    G.go(lead.pos.x + 12, lead.pos.z); G.run(20, 1 / 30); const bot = G.bot(lead.id, 60, 0.8); G.noDraw = was; G.run(30, 1 / 30);
    out.dead = lead.dead; out.pelt = S.w.drops.some((d) => d.k.startsWith('foe:' + lead.id + ':') && d.id === 'wolf_pelt'); out.bot = bot; out.errs = G.errs.length;
    return out;
  });
  t.check('the packs that roam: nineteen in the vale on dry ground and none whose round crosses anything built, the west meadow’s wolves thirty metres off at rest in their jump, none walking through another, where the hour has them two hours on with nobody near, and the leader’s pelt on the ground when it falls',
    roam.packs === 19 && roam.bodies === 48 && roam.wet === 0 && roam.built === '' && roam.every === 0 && roam.near.every((d) => d >= 27 && d <= 34) && roam.idle && roam.apart === true && roam.moved < 1 && roam.far > 40 && roam.dead && roam.pelt && roam.errs === 0, JSON.stringify(roam));

  /* the bear and the stalker in the world (Session 3434; world/wild.js): a bear on its round does not come for one who
     keeps off, watches, warns and only then fights; beaten, its wood is empty for some days and then is not. The
     stalker is in the Deepwood by night only, and finds one who stands in its stretch */
  const wild = await page.evaluate(async () => {
    const W = await import('/src/world/wild.js'), { S } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), p = G.player, out = {}, sec = (s) => G.run(Math.round(s * 30), 1 / 30);
    G.jump('bear-wild'); sec(6); let f = G.foes.find((x) => x.id === 'wild:bear:highwood');
    const to = (d) => { const dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z, l = Math.hypot(dx, dz); G.go(f.pos.x + dx / l * d, f.pos.z + dz / l * d); };
    out.bears = G.foes.filter((x) => x.type === 'bear' && x.id.startsWith('wild:')).length; /* (the lodge's keeps its den: Session 3841) */ out.off = [f.ai, f.wild.st, Math.round(f.dist(p) / 10), !p.steep && p.grounded].join();
    out.built = W.BEARS.filter((k) => k.route.some((a, i) => { const b = k.route[(i + 1) % k.route.length]; for (let u = 0; u <= 1; u += 0.02) { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; if (G.Zones.vale.groundAt(x, z, 1e9) > G.Land.heightAt(x, z) + 1 || G.Land.heightAt(x, z) < 0.5) return true; } return false; })).map((k) => k.id).join();
    to(30); sec(1.5); out.watch = [f.ai, f.wild.st, !f.act].join(); to(18); sec(1); out.warn = [f.ai, f.wild.st, f.act && f.act.def.name].join();
    to(30); sec(9); out.kept = [f.ai, f.wild.st, f.hp === f.hpMax].join(); to(18); sec(6.5); out.came = f.ai;
    const d0 = S.w.day; f.hp = 0; f.onDie(p, 0, 0); sec(1); G.go(0, 150); spawnFoes(); sec(1); out.empty = G.foes.filter((x) => x.id === f.id).length; out.back = 0;
    for (let i = 1; i <= 4 && !out.back; i++) { S.w.day = d0 + i; sec(1.2); if (G.foes.some((x) => x.id === f.id && !x.dead)) out.back = i; }
    p.hp = p.hpMax; G.jump('stalker-night'); sec(1.5); f = G.foes.find((x) => x.type === 'stalker'); out.night = f ? [f.id === 'wild:stalker:' + W.huntAt(1).id, f.ai, Math.round(f.dist(p) / 10), !p.steep && p.grounded].join() : 'none';
    let n = 0; while (f && f.ai !== 'fight' && n++ < 600) G.run(1, 1 / 30); out.found = Math.round(n / 30);
    G.go(p.pos.x + 400, p.pos.z); G.sky.hour = 12; sec(60); out.day = G.foes.filter((x) => x.type === 'stalker').length; out.errs = G.errs.length;
    return out;
  });
  t.check('the bear and the stalker in the world: two bears in the vale on rounds that cross nothing built, one sixty metres off left alone, watching at thirty, roaring at eighteen, letting one who backs off be, and fighting one who stays; its wood empty when it falls and a bear there again within four days; the stalker in tonight’s stretch of the Deepwood, on one who stands there inside a quarter of a minute, and gone by day',
    wild.bears === 2 && wild.off === 'idle,calm,6,true' && wild.built === '' && wild.watch === 'idle,watch,true' && wild.warn === 'idle,warn,roar' && wild.kept === 'idle,watch,true' && wild.came === 'fight' && wild.empty === 0 && wild.back >= 2 && wild.back <= 4
    && wild.night === 'true,idle,5,true' && wild.found >= 8 && wild.found <= 14 && wild.day === 0 && wild.errs === 0, JSON.stringify(wild));
  /* the Duelists (Session 3423; actors/duelist.js): a kind met now and then. Nobody waits on the first day; a place's
     roll for a day is the same whenever it is asked; no two of a region wait within sight on any of a thousand days; in
     their jump one waits forty metres off on level dry ground and lets you pass; beaten, it leaves gold, a draught and
     a piece of gear, the world remembers it by place and day, and it is not back that day but another is on a later one */
  const duel = await page.evaluate(async () => {
    const D = await import('/src/actors/duelist.js'), { S } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), was = G.noDraw;
    const all = () => G.foes.filter((f) => String(f.id).startsWith('duel:')), o = { places: Object.values(D.DUELS).map((q) => q.length).join(), sight: 0, n: 0, regions: Object.keys(D.DUELS).length };   /* (by the region: a new one has places of its own; Session 3755) */
    for (let d = 1; d <= 1000; d++) for (const r in D.DUELS) { const w = D.DUELS[r].filter((q) => D.waits(q.id, d)); o.n += w.length; if (d === 1 && w.length) o.sight = -1; for (const a of w) for (const b of w) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < D.DUELING.apart) o.sight++; }
    o.same = JSON.stringify(D.duelRows('vale', 14)) === JSON.stringify(D.duelRows('vale', 14)) && JSON.stringify(D.duelRows('deepwood', 9)) === JSON.stringify(D.duelRows('deepwood', 9));
    G.jump('duelist-road'); G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = all()[0], day = S.w.day;
    o.met = [all().length, f && f.id === 'duel:wayside:' + day, f && f.name, f && Math.round(f.dist(p)), !p.steep, f && f.ai, f && f.unique, f && f.pos.y > 0.5].join();
    G.go(f.pos.x, f.pos.z - 38); G.run(90, 1 / 30); o.passed = f.ai;
    f.hp = 0; f.onDie(p, 0, 0); G.run(8, 1 / 30);
    const got = S.w.drops.filter((d) => d.k.startsWith('foe:' + f.id + ':')); o.left = [got.some((d) => d.id === 'gold'), got.some((d) => d.id === 'draught'), got.filter((d) => d.id !== 'gold' && d.id !== 'draught' && d.id !== 'duelist_clasp').length, got.some((d) => d.id === 'duelist_clasp')].join();
    o.dead = S.w.dead['duel:wayside:' + day] === true; spawnFoes(); o.back = all().length;
    S.w.day = D.duelDay('wayside', () => true, day + 1); spawnFoes(); o.later = all().some((q) => q.id === 'duel:wayside:' + S.w.day);
    /* its bow (Session 3650): begun within two seconds of its seeing you, harmless, and whatever strikes it then, from behind and unblockable as well, is turned and answered; once a fight */
    const { strike } = await import('/src/game/combat.js'), C = new THREE.Vector3(), e = () => G.foes.find((q) => q.id === 'duelist:0'); G.jump('duelist'); G.noDraw = true; G.run(30, 1 / 60);
    let q = e(), n = 0; const close = () => { G.go(q.pos.x + q.fx * 2.5, q.pos.z + q.fz * 2.5); n = 0; while (!q.bowing && n++ < 90) G.step(1 / 60); }; close(); const h0 = G.player.hp; n = 0; while (q.bowing && n++ < 400) G.step(1 / 60); o.bow = [n > 180 && n < 260, G.player.hp === h0].join(); G.run(60, 1 / 60); o.once = !q.bowing;
    q.reset(); G.run(2, 1 / 60); close(); G.player.pos.set(q.pos.x - q.fx * 1.6, q.pos.y, q.pos.z - q.fz * 1.6); const h1 = q.hp; o.turned = [q.bowing, strike(G.player, q, { dmg: 9, post: 9, crit: true, unblockable: true }, { n: 1, charge: 1 }, q.centre(C)), q.hp === h1, q.bowing].join(); n = 0; while (!(q.act && q.act.def.name === 'du_retort') && n++ < 120) G.step(1 / 60); o.answers = n < 120;
    o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('a Duelist bows before it fights, once and harmless, and a blow struck at it then is turned from any side and answered (Session 3650)', duel.bow === 'true,true' && duel.once && duel.turned === 'true,parry,true,false' && duel.answers, JSON.stringify(duel));
  t.check('the Duelists: three places or more in each region, nobody on the first day and never two in sight on a thousand, the same roll whenever it is asked; in their jump one waits forty metres off and lets you pass; beaten it leaves gold, a draught, one piece of gear and its clasp (Session 3433), is not back that day, and another waits on a later one',
    duel.places.split(',').every((n) => +n >= 3) && duel.sight === 0 && duel.n > 750 * duel.regions && duel.n < 1500 * duel.regions && duel.same && duel.met === '1,true,Duelist,40,true,idle,true,true' && duel.passed === 'idle' && duel.left === 'true,true,1,true' && duel.dead && duel.back === 0 && duel.later && duel.errs === 0, JSON.stringify(duel));

  /* the Deepwood's own (Session 3394): twelve, made only there; at four hours of the day nobody of them stands in water,
     on a face, inside a trunk or a rock, or within 60 m of where a traveller from the pass arrives; in their jump the
     wolves come on behind their alpha and have seen you inside half a minute; and the alpha gives up the tier's pelts */
  const wood = await page.evaluate(async () => {
    const { PACKS } = await import('/src/world/layout.js'), { steepAt } = await import('/src/actors/actor.js'), { S } = await import('/src/game/state.js'), { CAMPS } = await import('/src/world/woodcamps.js'), Land = G.Land, was = G.noDraw, p = G.player;
    G.jump('wood-pack'); G.run(3, 1 / 30);
    const Z = G.Zones.deepwood, mine = G.foes.filter((f) => f.id.startsWith('pack:greywood:')), lead = mine[0], all = () => G.foes.filter((f) => f.route && f.id.startsWith('pack:'));
    const inside = (f) => { for (let cz = Math.floor((f.pos.z - 4) / 8); cz <= Math.floor((f.pos.z + 4) / 8); cz++) for (let cx = Math.floor((f.pos.x - 4) / 8); cx <= Math.floor((f.pos.x + 4) / 8); cx++) for (const it of Z.grid.get(cx + ',' + cz) || []) if (it.t === 0 && Math.hypot(f.pos.x - it.x, f.pos.z - it.z) < it.r) return true; return false; };
    const out = { region: G.region, packs: PACKS.deepwood.length, vale: PACKS.vale.length, bodies: all().length, valeBodies: G.foes.filter((f) => f.zone !== 'deepwood' && f.zone !== 'gate2' /* the lesser gate is the Deepwood's own room (Session 3437) */).length, level: !p.steep, lead: [lead.type, lead.name, lead.tier, lead.unique].join(), near: mine.map((f) => Math.round(f.dist(p))), bad: [] };
    let t = 0; while (t < 30 && !mine.some((f) => f.ai !== 'idle')) { G.run(6, 1 / 30); t += 0.2; } out.seen = +t.toFixed(1);
    const here = [p.pos.x, p.pos.z];
    for (const hr of [2, 8.1, 13.3, 19.7]) { G.go(900, 900); G.sky.hour = hr; G.run(4, 1 / 30);
      for (const f of all()) { const x = f.pos.x, z = f.pos.z, h = Land.heightAt(x, z); if (h < Land.waterAt(x, z) + 0.3 || steepAt(Z, x, z) || (inside(f) && !f.stay /* the lookout's archer stands on its rock */) || Math.hypot(x - 800, z - 382) < 60 || Math.hypot(x - 1012, z - 360) < 150) out.bad.push(hr + ' ' + f.id); } }
    G.sky.hour = 8.1; G.run(4, 1 / 30); G.go(lead.pos.x + 40, lead.pos.z); G.run(2, 1 / 30); lead.hp = 0; lead.onDie(p, 0, 0); G.run(8, 1 / 30);
    out.pelts = S.w.drops.filter((d) => d.k.startsWith('foe:' + lead.id + ':') && d.id === 'wolf_pelt').reduce((n, d) => n + (d.n || 1), 0);
    /* the three that keep a place (Session 3402; world/woodcamps.js): in their jump the lookout's three are thirty metres off, the archer two
       metres up on the rock and still there five seconds on, nobody roused; the den's and the wallow's stand where they are built */
    G.jump('wood-camp'); G.run(3, 1 / 30); const up = (f) => +(f.pos.y - Land.heightAt(f.pos.x, f.pos.z)).toFixed(1), at = (id) => G.foes.filter((f) => f.id.startsWith('pack:' + id + ':'));
    const look = at('lookout'); out.camp = [!p.steep, look.map((f) => f.type).join(), look.every((f) => f.dist(p) > 26 && f.dist(p) < 34), up(look[0])].join(); G.run(150, 1 / 30); out.camp += ',' + [up(look[0]), look.every((f) => f.ai === 'idle'), look[0].tier].join();
    /* each has a jump-in of its own (Session 3416): on level ground, the three ahead and unroused five seconds on */
    out.kept = ['den', 'wallow'].map((id) => { G.jump('wood-' + id); G.run(150, 1 / 30); const c = CAMPS[id], F = at(id), home = id === 'den' ? F.filter((f) => f.asleep) : F /* the den's three are in it or out of it by the hour (Session 3522): by day two asleep inside, behind the bank */; if (p.steep || !F.every((f) => f.ai === 'idle') || !home.every((f) => f.dist(p) > 18 && f.dist(p) < 36)) return 'jump ' + id + ' ' + F.map((f) => f.ai + Math.round(f.dist(p))).join(); return F.map((f) => f.type).join('') + ':' + F[0].tier + ':' + home.every((f) => Math.hypot(f.pos.x - c.x, f.pos.z - c.z) < (id === 'den' ? 18 : 9)); }).join();
    /* the den by the hour (Session 3522; world/woodden.js): by day two of its three asleep inside and one out, by night one asleep and two out, the same three bodies; nobody roused by one who stands twenty metres off */
    { const tally = () => { const F = at('den'); return [F.filter((f) => f.asleep).length, F.filter((f) => !f.asleep && f.dist(p) > 60).length, F.every((f) => f.ai === 'idle')].join(); }; G.jump('wood-den'); G.run(150, 1 / 30); out.den = tally(); G.jump('wood-den-night'); G.run(150, 1 / 30); out.den += ' ' + tally(); }
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s packs: forty-seven of its own (twelve, and the thirty-five of Session 3402) and none of the vale’s, nobody in water, on a face, in a trunk, by where a traveller arrives or within 150 m of the pass at four hours of the day; the lookout’s archer keeps his rock, the den and the wallow are kept, and the den’s three are two asleep inside by day and one by night; in their jump three wolves come on from under forty metres behind an alpha and have seen you inside half a minute; the alpha is a wolf of the wood’s tier and gives up four pelts (three, and one for its grade)',
    wood.region === 'deepwood' && wood.packs === 47 && wood.vale === 19 && wood.bodies === 117 && wood.valeBodies === 0 && wood.level && wood.lead === 'alpha,Wolf,3,false' && wood.near.every((d) => d >= 30 && d <= 42) && wood.seen < 30 && wood.bad.length === 0 && wood.pelts === 4 && wood.camp === 'true,archer,bandit,bandit,true,2,2,true,2' && wood.kept === 'alphawolfwolf:3:true,boarboarboar:2:true' && wood.den === '2,1,true 1,2,true' && wood.errs === 0, JSON.stringify(wood));

  /* a horse (Session 3485; actors/horse.js, world/paddock.js): the paddock's three are no enemy's kind, keep inside
     their fence for a minute left alone, and the fence stops a walker while its gate lets one in; a drawn weapon
     moves one off, a body walked at one is put off it; a walk is four beats, a trot two and a canter three; and the
     nine at the rail stand only on their own jump-in, saddled, each in another coat */
  const horse = await page.evaluate(async () => {
    const { PADDOCK: P } = await import('/src/world/paddock.js'), { inShape, COAT_IDS } = await import('/src/actors/horse.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('horse'); G.run(20, 1 / 30);
    const H = G.horses.list.filter((h) => /^paddock:\d$/.test(h.id)), row = G.horses.list.filter((h) => h.id.startsWith('paddock:row:')), keep = { box: [P.x, P.z, P.hx, P.hz, 0] };
    const out = { zone: G.zone, level: !p.steep, n: H.length, coats: H.map((h) => h.rig.coat.name).join(), seen: H.filter((h) => h.root.visible).length, row0: row.filter((h) => h.root.visible).length, foes: G.foes.filter((f) => /horse|paddock/.test(f.id + f.type)).length, tris: Math.max(...G.horses.list.map((h) => h.rig.tris + h.rig.tackTris)) };
    G.go(P.x, P.z + 60); out.out = 0; out.went = 0; const at0 = H.map((h) => [h.pos.x, h.pos.z]);
    for (let i = 0; i < 60 * 20; i++) { G.run(1, 1 / 20); for (const h of H) if (!inShape(keep, h.pos.x, h.pos.z, 0.5)) out.out++; }
    out.went = H.filter((h, i) => Math.hypot(h.pos.x - at0[i][0], h.pos.z - at0[i][1]) > 1).length;
    const walk = (x, z, n = 150) => { G.go(x, z, 0); G.cam.yaw = 0; G.hold('forward', true); G.run(n, 1 / 30); G.hold('forward', false); G.run(2, 1 / 30); };
    const aside = () => { for (const h of H) { h.pos.x = P.x + 14; h.pos.z = P.z - 9; h.to = null; h.v = 0; } };
    aside(); walk(P.x + 8, P.z + P.hz + 4); out.fence = p.pos.z > P.z + P.hz;
    aside(); walk(P.x + P.gate, P.z + P.hz + 4); out.gate = p.pos.z < P.z + P.hz - 3;
    const h = H[0], put = (dx, dz, yaw) => { aside(); h.pos.x = p.pos.x + dx; h.pos.z = p.pos.z + dz; h.yaw = yaw; h.to = null; h.v = 0; h.mode = 'stand'; h.t = 99; h.seen = 99; h.shyT = -9; };
    G.go(P.x, P.z + 4, 0); put(3, 0, 0); G.run(10, 1 / 30); const d0 = h.dist(p); p.sheath(true); G.run(70, 1 / 30); out.shy = h.dist(p) - d0 > 1.2; p.sheath(false); G.run(4, 1 / 30);
    G.go(P.x, P.z + 4, 0); put(0, -3, Math.PI / 2); G.cam.yaw = 0; G.hold('forward', true); for (let i = 0; i < 90; i++) { h.to = null; h.t = 99; h.seen = 99; G.run(1, 1 / 30); } G.hold('forward', false); out.push = +(p.pos.z - h.pos.z).toFixed(1);
    const a = h.anim, log = [], step = a.onStep; a.onStep = (i) => log.push(a.t); out.beats = [];
    for (const [g, v] of [['walk', 1.6], ['trot', 3.6], ['canter', 6.6]]) { const s = { x: h.pos.x, y: h.pos.y, z: h.pos.z, yaw: 0, zone: 'deepwood', v, turn: 0 }; for (let i = 0; i < 360; i++) a.update(1 / 120, s); log.length = 0; const t0 = a.t; for (let i = 0; i < 600; i++) a.update(1 / 120, s);
      const stride = (a.t - t0) / (log.length / 4); let n = 1; for (let i = 1; i < 4; i++) if (log[i] - log[i - 1] > 0.04 * stride) n++; out.beats.push(n); }
    a.onStep = step; out.beats = out.beats.join();
    G.jump('horse-row'); G.run(20, 1 / 30); const r2 = G.horses.list.filter((q) => q.id.startsWith('paddock:row:'));
    out.row = r2.filter((q) => q.root.visible && q.tack).length; out.rowCoats = new Set(r2.map((q) => q.rig.coat.name)).size === COAT_IDS.length; out.rowLevel = !p.steep; out.rowNear = +Math.min(...r2.map((q) => q.dist(p))).toFixed(0);
    /* Hearthwick's stable (Sessions 3503 and 3901; world/wickstable.js): before Wat is answered every stall holds a horse, one of them saddled, one stands saddled at the rail and his own grey at the next; three are shut in the paddock; half a minute and each is still where it was put */
    G.jump('hearthwick-stable'); G.run(900, 1 / 30); { const { STALLS } = await import('/src/world/hearthwick.js'), W = G.horses.list.filter((q) => q.id.startsWith('wick:horse:')), st = W.filter((q) => q.id !== 'wick:horse:rail'), at = (id) => G.horses.list.filter((q) => q.id.startsWith(id) && q.root.visible).length;
      out.wick = { n: W.length, seen: W.filter((q) => q.root.visible).length, stalled: st.filter((q) => STALLS.some((k) => Math.hypot(k.x - q.pos.x, k.z - q.pos.z) < 1.4 && Math.abs(k.y - q.pos.y) < 0.2)).length, bare: st.filter((q) => !q.tack).length, coats: new Set(W.map((q) => q.rig.coat.name)).size, rail: W.filter((q) => q.tack && Math.hypot(q.pos.x - 350.25, q.pos.z - 363.5) < 1.5).length, field: at('wick:field:'), grey: at('wick:grey'), level: !p.steep }; }
    /* riding, on its two links only (Session 3517; game/ride.js): up, the paces, the gallop's wind, the rail refused and jumped, thrown at a gallop, the whistle, and the wood */
    { const R = G.ride, r = out.ride = { none: !R.mount && !(G.prompt && G.prompt.type === 'ride') }, { COURSE } = await import('/src/world/ridecourse.js'), { heightAt } = await import('/src/world/land.js');
      G.jump('ride'); G.run(30, 1 / 30); const m = R.mount; r.there = !!m && m.dist(p) < 3 && !G.foes.includes(m) && !G.actors.includes(m); r.ask = !!G.prompt && G.prompt.label;
      G.tap('interact'); G.run(200, 1 / 60); r.on = R.phase === 'on' && p.mode === 'ride' && Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) < 0.01; r.bar = !!document.querySelector('.ride-wind');
      const pace = []; for (let i = 0; i < 3; i++) { G.tap('forward'); G.run(300, 1 / 60); pace.push(+m.v.toFixed(1)); } r.pace = pace.join();
      G.hold('sprint', true); G.run(240, 1 / 60); r.gallop = +m.v.toFixed(1); r.wind = +m.wind.toFixed(2);
      const at = [m.pos.x, m.pos.z]; G.emit('hit', { id: 'test', team: 'foe', pos: p.pos.clone(), yaw: 0, kind: {} }, p, 0, {}); G.run(3, 1 / 60); G.hold('sprint', false); r.thrown = !R.phase && !!p.down;
      G.run(600, 1 / 60); r.ran = +Math.hypot(m.pos.x - at[0], m.pos.z - at[1]).toFixed(0); r.up = p.mode === 'move' && !p.dead;
      G.go(m.pos.x + 30, m.pos.z + 3, 0); G.run(30, 1 / 60); G.tap('spell'); G.run(600, 1 / 60); r.came = +m.dist(p).toFixed(1);
      /* the rail on the verge: it stops a horse that is not asked to jump, and a jump clears it */
      const o = COURSE.rail, put = () => { m.pos.set(o.x + 14, heightAt(o.x + 14, o.z), o.z); m.yaw = Math.PI / 2; m.v = 7.6; m.gear = 3; m.vel.set(0, 0, 0); m.grounded = true; };
      G.go(m.pos.x, m.pos.z + 1.6, 0); G.run(10, 1 / 60); G.tap('interact'); G.run(200, 1 / 60); r.again = R.phase === 'on';
      put(); G.run(240, 1 / 60); r.stopped = m.pos.x > o.x && m.v < 1;
      put(); for (let i = 0; i < 300 && m.pos.x > o.x + 3; i++) G.run(1, 1 / 60); G.tap('jump'); G.run(120, 1 / 60); r.cleared = m.pos.x < o.x - 2;
      G.hold('back', true); G.run(180, 1 / 60); G.hold('back', false); G.tap('interact'); G.run(90, 1 / 60); r.down = !R.phase && p.mode === 'move' && m.dist(p) > 0.6 && m.dist(p) < 2;
      G.jump('ride-wood'); G.run(30, 1 / 30); const w = R.mount; r.wood = !!w && w.dist(p) < 3; if (w) { G.tap('interact'); G.run(200, 1 / 60); for (let i = 0; i < 4; i++) { G.tap('forward'); G.run(270, 1 / 60); } r.woodV = +w.v.toFixed(1); let slow = 99, stop = 0; G.on('refused', () => { stop++; }); G.hold('forward', true); G.hold('sprint', true); G.run(90, 1 / 60); const wx = w.pos.x, wz = w.pos.z; for (let i = 0; i < 300; i++) { w.wind = 1; G.run(1, 1 / 60); slow = Math.min(slow, w.v); } G.hold('forward', false); G.hold('sprint', false); r.race = slow > 11 && !stop && Math.hypot(w.pos.x - wx, w.pos.z - wz) > 60 && G.Land.forestAt(w.pos.x, w.pos.z) > 0.55; r.slow = [slow.toFixed(1), stop, G.Land.forestAt(w.pos.x, w.pos.z).toFixed(2), w.pos.x | 0, w.pos.z | 0].join(); }
      /* and a link begun again from the saddle leaves you on your feet where it begins, the horse on its row */
      G.jump('ride'); G.run(10, 1 / 30); r.fresh = !R.phase && p.mode === 'move' && !p.riding && !!R.mount && R.mount.dist(p) < 3;
      /* the second pass (Session 3533): forward held goes up through the paces with no second press; the jump is a metre and a half; getting down across a slope leaves the body upright, square to the horse and able to walk; and `ride-pick` stands three whose five numbers differ, each named in its prompt */
      { const m2 = R.mount, q = new THREE.Quaternion(), up = new THREE.Vector3(), tilt = (o) => { o.getWorldQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); return Math.acos(Math.min(1, up.y)) * 180 / Math.PI; };
        G.tap('interact'); G.run(260, 1 / 60); G.hold('forward', true); G.run(300, 1 / 60); G.hold('forward', false); r.held = m2.gear === 3 && m2.v > 6.5;
        G.tap('jump'); let top = 0; for (let i = 0; i < 90; i++) { G.run(1, 1 / 60); top = Math.max(top, m2.pos.y - heightAt(m2.pos.x, m2.pos.z)); } r.rise = +top.toFixed(2);
        G.hold('back', true); G.run(180, 1 / 60); G.hold('back', false); m2.pos.set(304, heightAt(304, 379.5), 379.5); m2.yaw = 0; m2.v = 0; m2.gear = 0; G.run(60, 1 / 60); r.sloped = +tilt(p.rig.root).toFixed(0);
        let step = 0, pr = p.rig.root.getWorldPosition(new THREE.Vector3()); G.tap('interact'); for (let i = 0; i < 150; i++) { G.run(1, 1 / 60); const a = p.rig.root.getWorldPosition(new THREE.Vector3()); step = Math.max(step, a.distanceTo(pr)); pr = a; } r.step = +step.toFixed(3);
        r.upright = +tilt(p.rig.root).toFixed(2); r.square = Math.abs(Math.atan2(Math.sin(p.yaw - m2.yaw), Math.cos(p.yaw - m2.yaw))) < 0.01 && p.mode === 'move' && !R.phase;
        const x0 = p.pos.x, z0 = p.pos.z; G.hold('forward', true); G.run(40, 1 / 60); G.hold('forward', false); r.walks = Math.hypot(p.pos.x - x0, p.pos.z - z0) > 1; }
      G.jump('ride-pick'); G.run(30, 1 / 30); const { HORSES } = await import('/src/game/ride.js'), F = ['speed', 'accel', 'stamina', 'agility', 'jump'];
      r.pick = R.all.length; r.rows = Object.keys(HORSES).length === 3 && F.every((f) => new Set(Object.values(HORSES).map((h) => h[f])).size === 3); r.level = !p.steep;
      const g = R.all[0]; G.go(g.pos.x + Math.cos(g.yaw) * -1.3, g.pos.z + Math.sin(g.yaw) * 1.3, g.yaw); G.run(20, 1 / 60); r.named = !!G.prompt && G.prompt.label; }
    /* a giant hare, on her two links only (Session 3808; game/hares.js): up, over the field's wall and the old fold that is taller than a man; a jink; called over a wall; and put by with her fold when the link is left */
    { const R = G.ride, Z = G.Zones.vale, r = out.hare = {}, up = () => { G.jump('hare'); G.run(30, 1 / 30); const m = R.mount; G.go(m.pos.x + 1.6, m.pos.z + 0.6, Math.PI / 2); G.run(20, 1 / 60); r.ask = G.prompt && G.prompt.label; R.up(); G.run(230, 1 / 60); return m; }; const m = up(); r.on = R.phase === 'on' && m.root.visible; r.fold = Z.blocked(-222, 13.6, 254);
      { const { HORSES } = await import('/src/game/ride.js'); r.fast = m.pace[3] > 7.3 * 1.4 && Object.values(HORSES).every((h) => m.pace[4] > h.speed * 1.5) && m.pace[4] * m.h.stamina > 900; } /* faster at a lope than a man sprinting, and a kilometre at a run (Session 4004) */
      m.pos.set(-212, 13.6, 254); m.yaw = G.cam.yaw = Math.PI / 2; m.v = 12; m.gear = 3; G.hold('forward', true); G.hold('sprint', true); G.run(2, 1 / 60); G.tap('jump'); G.run(75, 1 / 60); r.over = m.pos.x < -224 && m.grounded && m.v > 12;
      const y0 = m.yaw; G.cam.yaw = m.yaw + 2; G.run(20, 1 / 60); r.jink = m.yaw - y0 > 1.8; G.run(20, 1 / 60); r.back = m.v > 14; G.hold('forward', false); G.hold('sprint', false); G.run(120, 1 / 60); R.askDown = true; G.run(120, 1 / 60); r.down = !R.phase && p.mode === 'move';
      G.go(-180, 262, 0); m.pos.set(-200, 15, 262); m.v = 0; G.run(10, 1 / 60); R.whistle(); G.run(300, 1 / 60); r.came = +m.dist(p).toFixed(1);
      G.jump('hare-horse'); G.run(30, 1 / 30); r.two = R.all.length; G.jump('hamlet'); G.run(30, 1 / 30); r.gone = !R.all.length && !Z.blocked(-222, 13.6, 254); }
    /* her chase, on its two links only (Sessions 3808 and 3827; game/harehunt.js): run at, she keeps away, round one of the rings; a gate shut stops her and you; of a pair of turning stones one goes down as the other comes up;
       cornered she lies still; the stone gives the sprint and opens everything; within a stride she stops and is ridden; and no other link has any of it */
    { const R = G.ride, r = out.hunt = {}, H = G.hareHunt, S = G.S; G.jump('hare-chase'); G.run(30, 1 / 30); let near = 99; const run = (n) => { for (let i = 0; i < n; i++) { G.cam.yaw = Math.atan2(p.pos.x - H.m.pos.x, p.pos.z - H.m.pos.z); G.run(1, 1 / 60); near = Math.min(near, H.m.dist(p)); } };
      r.start = [H.stage, !!S.c.swift, G.prompt ? G.prompt.label : ''].join(); const lit = () => [H.light.k, H.m.rig.mesh.visible, H.light.body.visible].join(); r.light = [lit()]; G.hold('forward', true); G.hold('sprint', true); run(600); G.hold('forward', false); G.hold('sprint', false); r.kept = near > 6; r.ditch = /^[onsw]/.test(H.at); r.off = Math.round(H.m.dist(p));
      G.go(-867, -327.8, 0); G.run(20, 1 / 60); r.gate = G.prompt && G.prompt.label; G.tap('interact'); G.run(10, 1 / 60); r.shut = G.prompt && G.prompt.label; r.solid = G.Zones.vale.blocked(-867.2, G.Zones.vale.groundAt(-867.2, -330.2, 60) + 1, -330.2);
      const slabs = () => [[-905.2, -290.7], [-917.3, -308.9]].map(([x, z]) => G.Zones.vale.blocked(x, G.Land.heightAt(x, z) + 1, z)).join(); r.slabs = slabs(); G.go(-902.9, -289, 0); G.run(20, 1 / 60); r.turn = G.prompt && G.prompt.label; G.tap('interact'); G.run(10, 1 / 60); r.slabs += ' ' + slabs();
      G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.lies = [H.stage, H.m.act, !!S.c.swift].join(); r.light.push(lit()); G.go(-904, -316.4, 0); G.run(20, 1 / 60); r.ask = G.prompt && G.prompt.label; G.tap('interact'); for (let i = 0; i < 500 && H.stage === 'lying'; i++) G.run(1, 1 / 60); G.run(300, 1 / 60) /* a second and three quarters of fright, and then she is off (Session 3964) */; r.woke = [H.stage, !!S.c.swift, G.Zones.vale.blocked(-874.4, 47.9, -320)].join(); r.ran = H.m.dist(p) > 25; r.light.push(lit());
      p.pos.copy(H.m.pos); p.pos.x += 1.4; G.run(90, 1 / 60); r.had = [H.stage, H.m.state].join(); G.run(90, 1 / 60); r.light.push(lit()); r.light = r.light.join(' '); G.go(H.m.pos.x + 1.4, H.m.pos.z, 0); G.run(20, 1 / 60); r.up = G.prompt && G.prompt.label; G.jump('rath'); G.run(30, 1 / 30); const gone = !H.m && !R.all.length && !G.Zones.vale.blocked(-867.2, G.Zones.vale.groundAt(-867.2, -330.2, 60) + 1, -330.2) && !S.c.swift; G.jump('hare-chase'); G.run(30, 1 / 30); G.go(-904, -316.4, 0); G.run(2, 1 / 60); const lamp = () => H.made.awake(); r.first = [H.stage, !!S.c.swift, lamp(), G.prompt ? G.prompt.label : ''].join(); G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.dark = [lamp()]; G.go(-816, -318, 0); G.run(60, 1 / 60); r.dark = [...r.dark, lamp(), H.stage].join(); G.jump('rath'); G.run(30, 1 / 30); r.gone = gone && !(G.prompt && /stone/.test(G.prompt.label));
      /* and where she is somebody's (`G.sitters`), her rein is taken and she is not ridden */
      const sat = G.sitters; let rein = 0; G.on('hareRein', () => { rein++; }); G.sitters = { ...sat, hare: () => null, hers: () => true }; G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); G.go(H.m.pos.x + 1.6, H.m.pos.z, 0); G.run(20, 1 / 60); r.rein = [G.prompt && G.prompt.label]; G.tap('interact'); G.run(20, 1 / 60); r.rein = [...r.rein, H.stage, rein, G.prompt ? G.prompt.label : ''].join(); G.sitters = sat; G.jump('rath'); G.run(30, 1 / 30); }
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('a horse: three in the paddock in three coats and none an enemy; a minute alone and none is over the fence and some have moved; the fence stops a walker and the gate lets one in; a drawn weapon moves one off and a walker is put off its flank; a walk is four beats, a trot two, a canter three; the nine coats stand saddled at the rail on their own jump-in and not on the other; under 8,000 triangles each',
    horse.zone === 'deepwood' && horse.level && horse.n === 3 && horse.coats === 'chestnut,dapple grey,bay' && horse.seen === 3 && horse.row0 === 0 && horse.foes === 0 && horse.tris < 8000 && horse.out === 0 && horse.went >= 1 && horse.fence && horse.gate && horse.shy && horse.push > 0.6 && horse.beats === '4,2,3'
    && horse.row === 9 && horse.rowCoats && horse.rowLevel && horse.rowNear >= 4 && horse.rowNear <= 12 && horse.errs === 0, JSON.stringify(horse));
  /* Hodge's hare once the stone has woken (Session 3964): she always goes, one who holds sprint has her in half a minute, she is ridden to him, and his first words are of what he saw */
  const back = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), was = G.noDraw, e0 = G.errs.length, p = G.player, H = G.hareHunt, r = {}, to = (q) => { G.cam.yaw = Math.atan2(p.pos.x - q.x, p.pos.z - q.z); }; G.noDraw = true; const pick = (s) => Talk.pick(Talk.view.options.findIndex((o) => o.includes(s)));
    G.jump('hodge-run'); G.run(3, 1 / 30); const t0 = G.t; let far = 0; G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 1500 && H.stage === 'free'; i++) { to(H.m.pos); G.run(1, 1 / 30); far = Math.max(far, H.m.dist(p)); } G.hold('sprint', false); G.hold('forward', false); r.secs = G.t - t0; r.far = far; r.had = H.stage; G.run(40, 1 / 30);
    G.hold('forward', true); for (let i = 0; i < 200 && !(G.prompt && G.prompt.label === 'Mount'); i++) { to(H.m.pos); G.run(1, 1 / 30); } G.hold('forward', false); G.tap('interact'); G.run(80, 1 / 30); r.up = p.mode;
    const F = G.hodge.T.folk; G.hold('forward', true); for (let i = 0; i < 700 && H.stage === 'had'; i++) { to(F.pos); G.run(1, 1 / 30); } G.hold('forward', false); G.run(80, 1 / 30); r.home = [H.stage, p.mode, G.prompt && G.prompt.label].join(); Talk.close(); Talk.open('hodge', F); r.says = [Talk.nid]; for (const w of ['I ran', 'She’s here', 'letters', 'warm']) { pick(w); r.says.push(Talk.nid); } r.says = r.says.join(' '); Talk.close(); G.noDraw = was; r.errs = G.errs.slice(e0).map(String); return r;
  });
  t.check('the hare runs once the stone wakes, is had inside half a minute, is ridden back to Hodge, and he speaks first of what he saw', back.had === 'had' && back.secs < 30 && back.far > 12 && back.up === 'ride' && back.home === 'kept,move,Talk to Hodge' && back.says === 'seen legs caught letters hand' && !back.errs.length, JSON.stringify(back));
  /* and borrowed when the errand is done (Session 3978): ridden from his camp, turned at the pass, and gone home by herself once left; your own horse's row is not touched */
  const lent = await page.evaluate(() => {
    const was = G.noDraw, e0 = G.errs.length, p = G.player, H = G.hareHunt, r = {}, to = (x, z) => { G.cam.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); }; G.noDraw = true; G.jump('hodge-borrow'); G.run(40, 1 / 30); const row = JSON.stringify(G.S.w.horse), home = [H.m.pos.x, H.m.pos.z];
    const up = () => { for (let i = 0; i < 120 && !(G.prompt && G.prompt.label === 'Ride Dorcas'); i++) { to(H.m.pos.x, H.m.pos.z); G.hold('forward', true); G.run(1, 1 / 30); } G.hold('forward', false); G.tap('interact'); G.run(90, 1 / 30); return p.mode; };
    r.up = up(); G.ride.off(); G.go(-900, 32, 0); H.put(-898.5, 32, 0); H.loan = 'out'; H.left = 0; G.run(10, 1 / 30); r.again = up(); G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 300; i++) { to(-1024, 30); G.run(1, 1 / 30); } G.hold('forward', false); G.hold('sprint', false); r.zone = G.zone; r.x = p.pos.x;
    G.ride.off(); G.go(p.pos.x + 60, 32, 0); for (let i = 0; i < 900 && H.loan; i++) G.run(1, 1 / 30); G.run(300, 1 / 30); r.home = Math.hypot(H.m.pos.x - home[0], H.m.pos.z - home[1]) < 3 && !H.loan; r.row = JSON.stringify(G.S.w.horse) === row; G.noDraw = was; r.errs = G.errs.slice(e0).map(String); return r;
  });
  t.check('Hodge’s hare is borrowed from his camp, will not go over the pass, and goes home when she is left', lent.up === 'ride' && lent.again === 'ride' && lent.zone === 'vale' && lent.x > -1005 && lent.home && lent.row && !lent.errs.length, JSON.stringify(lent));
  /* diving, on its three links only (Session 3614; game/diving.js) */
  const dive = await page.evaluate(async () => {
    const was = G.noDraw, p = G.player, out = {}; G.noDraw = true; const cap = () => [!!G.diving, !!G.Zones.vale.rock, G.chests.some((c) => String(c.def.id).startsWith('dive:'))].join();
    G.jump('dive'); G.run(30, 1 / 30); out.there = cap(); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); out.afloat = p.afloat; G.tap('walk'); G.run(120, 1 / 60); out.under = p.mode + (p.pos.y < -2) + (G.diving.breath < 28.5); out.save = !!G.Save.cannot() && G.Save.write() === false;
    G.diving.breath = 0; const hp = p.hp; G.run(120, 1 / 60); out.drown = Math.round(hp - p.hp); G.hold('jump', true); for (let i = 0; i < 600 && p.mode === 'dive'; i++) G.run(1, 1 / 60); G.hold('jump', false); G.run(150, 1 / 60); out.air = p.mode + (G.diving.breath === 30) + !p.dead;
    G.jump('dive-magic'); G.run(30, 1 / 30); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); G.tap('walk'); G.run(60, 1 / 60); const m = p.mp; G.cam.pitch = 0; G.hold('forward', true); G.hold('sprint', true); G.run(50, 1 / 60); out.sprint = p.vel.length() < 6 && p.mp >= m; G.hold('sprint', false);
    /* the power is on jump, with a way asked for (Session 3648); up through the top with it on is a leap, which costs no health; and jump alone only rises */
    const b2 = G.diving.breath, m2 = p.mp; G.hold('jump', true); G.run(50, 1 / 60); out.thrown = p.vel.length() > 11 && b2 - G.diving.breath < 0.05 && m2 - p.mp > 12;
    const leap = () => { G.hold('forward', false); G.hold('jump', false); if (p.mode !== 'dive') { p.pos.set(820, -1.25, 712); p.vel.set(0, 0, 0); G.run(20, 1 / 60); G.tap('walk'); } G.run(30, 1 / 60); p.pos.set(820, -8, 712); p.mp = p.mpMax; G.cam.pitch = -0.8; G.hold('forward', true); G.hold('jump', true); for (let i = 0; i < 200 && p.mode === 'dive'; i++) G.run(1, 1 / 60); };
    leap(); G.hold('forward', false); G.hold('jump', false); const h0 = p.hp; let top = -9; for (let i = 0; i < 200 && p.mode === 'move'; i++) { G.run(1, 1 / 60); top = Math.max(top, p.pos.y); } out.leap = top >= 3 && top <= 4.5 && p.mode === 'dive' && p.hp >= h0;
    leap(); let gl = false; for (let i = 0; i < 90 && !gl; i++) { G.run(1, 1 / 60); gl = p.gliding; } out.glide = gl && p.pos.y > 3; G.hold('forward', false); G.hold('jump', false); G.run(150, 1 / 60);
    p.pos.set(820, -1.25, 712); if (p.mode !== 'dive') { p.vel.set(0, 0, 0); G.run(20, 1 / 60); G.tap('walk'); G.run(40, 1 / 60); } p.pos.y = -5; p.vel.set(0, 0, 0); const m3 = p.mp; G.hold('jump', true); for (let i = 0; i < 400 && p.mode === 'dive'; i++) G.run(1, 1 / 60); G.hold('jump', false); out.rise = p.mode === 'move' && p.grounded && p.mp >= m3;
    G.jump('hamlet'); G.run(30, 1 / 30); out.gone = cap(); p.pos.set(820, -1.25, 712); G.run(20, 1 / 60); G.tap('walk'); G.tap('sneak'); G.run(60, 1 / 60); out.plain = p.mode + (p.pos.y === -1.25); out.walk = p.walk; p.walk = false;   /* there C still turns walking on, and it stays on for every check after this one */
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('diving, on its three links only: C puts you under, breath runs, and no save is made there; with none left health goes slowly, and the top gives it all back; sprint is only swimming faster; the power, on jump with a way asked for, throws you and uses magicka and no breath, and up through the top with it on you leap 3 to 4.5 m clear, can glide from there, and fall back in unhurt; jump alone only rises; on any other link there is no rock, no chest and no diving, and the sea holds you up as it did',
    dive.there === 'true,true,true' && dive.afloat && dive.under === 'divetruetrue' && dive.save && dive.drown >= 9 && dive.drown <= 13 && dive.air === 'movetruetrue' && dive.sprint && dive.thrown && dive.leap && dive.glide && dive.rise && dive.gone === 'false,false,false' && dive.plain === 'movetrue' && dive.walk && dive.errs === 0, JSON.stringify(dive));
  /* a fight in the water, on it and under it (Session 3920; game/waterfight.js, world/sea-dead-fight.js) */
  const wet = await page.evaluate(() => {
    const was = G.noDraw, mini = G.hud.drawMini, p = G.player, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; const D = () => G.seatown.dead, face = (b) => { const y = Math.atan2(-(b.x - p.pos.x), -(b.z - p.pos.z)); G.cam.yaw = y; if (p.mode !== 'dive') p.yaw = y; };
    /* left alone it takes hold; struck then, it lets go; and struck on, it dies, sinks and leaves nothing lying */
    const fight = (id, press, from = 2.4) => { G.jump(id); G.run(10, 1 / 60); const b = D().away[0], hp = p.hp, o = { mode: p.mode }; let i = 0; while (i++ < 900 && !D().shoal.holder) G.step(1 / 60); const h = D().shoal.holder; o.held = !!h && p.hp < hp; if (!h) return o; face(h); const f = h.foe, h0 = f.hp; G.tap('attack'); for (i = 0; i < 60 && h.st === 'hold'; i++) G.step(1 / 60); o.loosed = h.st !== 'hold' && f.hp < h0 && i < 45; o.mine = p.mode;
      for (i = 0; i < 2400 && !b.dead && !p.dead; i++) { if (id[0] === 'd') G.diving.breath = 30; if (!G.waterfight.act && b.foe && b.foe.dist(p) < from && i % 8 === 0) { face(b); if (id[0] === 'd') G.cam.pitch = Math.atan2(p.pos.y - b.y, Math.hypot(b.x - p.pos.x, b.z - p.pos.z)); G.tap(press); } G.step(1 / 60); } o.killed = b.dead && !p.dead; const y = b.y; G.run(600, 1 / 60); o.sunk = b.over && b.y < y - 0.5 && !(G.S.w.drops || []).length && !G.foes.some((q) => q.kind === 'drowned' && q.dead); return o; };
    /* those about the tower itself, who come up out of the water by themselves: one takes hold; and when the bell is rung (Session 3969) the rest go to it, and stay enemies; one who swims off is not come after while it sounds, and is again when it stops */
    { G.jump('swim-fight'); G.run(10, 1 / 60); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h), stay = () => { p.pos.set(h[0] * k, -1.25, h[1] * k); p.hp = p.hpMax; d.peak = 1; }; let i = 0; stay(); while (i++ < 1200 && !d.shoal.holder) { d.peak = 1; p.hp = p.hpMax; G.step(1 / 60); } const b = d.shoal.holder; out.tower = !!b;
      if (b) { d.lure.call(); G.jump('sea-town-low'); const q = D(); out.bell = !q.lure.on; q.lure.call(); G.run(1200, 1 / 30); out.bell = out.bell && q.lure.stood >= 8 && q.list.every((o) => !(o.up > 0.5) || !!o.foe || Math.hypot(o.x - p.pos.x, o.z - p.pos.z) > 78 /* (enlisted within 80 m: `Shoal.begin`) */); const c = [-55, 55]; p.pos.set(c[0], -1.25, c[1]); p.vel.set(0, 0, 0); G.run(600, 1 / 30); out.bell = out.bell && p.hp === p.hpMax && q.lure.stood >= 6; q.lure.still(); p.pos.set(c[0], -1.25, c[1]); let near = 99; for (i = 0; i < 1200 && near > 4; i++) { G.step(1 / 30); near = Math.min(near, ...q.list.map((o) => (o.up > 0.5 ? Math.hypot(o.x - p.pos.x, o.z - p.pos.z) : 99))); } out.back = near <= 4; } }
    /* and where the stone's gift is had already and they come after you: fallen in among them, it is the same fight (his note of 28 Dec 2026 was written there) */
    { G.jump('orla-asleep'); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h); p.pos.set(h[0] * k, -1.25, h[1] * k); G.run(3, 1 / 60); let i = 0; while (i++ < 3000 && !(d.shoal.holder && d.shoal.holder.st === 'hold')) { p.hp = p.hpMax; if (G.diving.hold && i % 12 === 0) G.tap('attack'); /* (a drowner had you first: out of that one's hands) */ G.step(1 / 60); } const b = i < 3000 ? d.shoal.holder : null; out.chased = false; if (b) { const h0 = b.foe.hp; face(b); G.tap('attack'); for (i = 0; i < 60 && b.st === 'hold'; i++) G.step(1 / 60); out.chased = d.mode === 'run' && b.st !== 'hold' && b.foe.hp < h0; } }
    out.top = fight('swim-fight', 'attack'); out.below = fight('dive-fight', 'attack'); out.staff = fight('dive-fight-staff', 'attack', 10) /* (from where a staff is used) */;
    /* a guard turns it, on the water; and a kick away as it falls on you is out of its reach under it */
    G.jump('swim-fight'); G.run(10, 1 / 60); let hp = p.hp; for (let i = 0; i < 900; i++) { face(D().away[0]); G.hold('block', true); G.step(1 / 60); } G.hold('block', false); out.guard = p.hp === hp;
    G.jump('dive-fight'); G.run(10, 1 / 60); hp = p.hp; let kicks = 0; for (let i = 0; i < 900; i++) { const r = D().away.find((b) => b.st === 'reach' && b.sT > 0.6); if (r && !G.waterfight.act) { face(r); G.tap('dodge'); kicks++; } G.diving.breath = 30; G.step(1 / 60); } out.kick = kicks > 1 && p.hp === hp && p.mode === 'dive';
    /* a thrust costs breath below; with no weapon-swing of the land's left running on either side of the water */
    G.jump('dive-fight'); G.run(10, 1 / 60); const b0 = G.diving.breath; G.tap('attack'); G.run(4, 1 / 60); out.breath = b0 - G.diving.breath > 0.9 && !p.act;
    /* a chain of two: the second another blow than the first, begun sooner, and the first again after it */
    out.chain = ['swim-fight', 'dive-fight'].map((id) => { G.jump(id); G.run(10, 1 / 60); D().away.forEach((b) => { b.rest = 99; }); const L = []; let a = null, t = 0; for (let i = 0; i < 200; i++) { if (i % 8 === 0) G.tap('attack'); G.step(1 / 60); t += 1 / 60; const q = G.waterfight.act; if (q && q !== a) { a = q; L.push([q.kind, t]); } } return L.slice(0, 4).map((q) => q[0]).join() === 'quick,second,quick,second' && L[1][1] - L[0][1] < L[2][1] - L[1][1]; }).join();
    /* one who pulls you under (Session 3945; world/drowner.js): `per` presses a second, or the button held down; how long it had you, and what came of it */
    const pull = (per) => { G.jump('drowned-one'); G.run(10, 1 / 60); const b = D().away[0], hp = p.hp; let i = 0, n = 0; while (i++ < 600 && !G.diving.hold) G.step(1 / 60); if (!G.diving.hold) return { held: 0 }; const y = p.pos.y, h = b.foe.hp, bar = !!p.clutch; for (i = 0; i < 900 && G.diving.hold; i++) { if (per === 'held') G.hold('attack', true); else if ((n += per / 60) >= 1) { n--; G.tap('attack'); } G.step(1 / 60); } G.hold('attack', false); return { held: i / 60, bar, harm: hp - p.hp, sank: y - p.pos.y, struck: b.foe.hp < h, off: b.st, free: !p.clutch && p.mode === 'dive' && p.vel.y > 1, air: G.diving.breath }; };
    { const slow = pull(0), five = pull(5), fast = pull(15), held = pull('held'); out.pull = [slow, five, fast, held].map((q) => +q.held.toFixed(1)); out.pulled = [slow, five, fast, held].every((q) => q.held && q.bar && q.harm === 0 && q.free && q.off !== 'clutch') && slow.sank > 4 && slow.air > 8 && slow.held < 8 && !slow.struck && five.struck && fast.struck && held.struck && five.held < 2 && Math.abs(fast.held - five.held) < 0.4 && held.held > five.held && held.held < 4; }
    G.jump('drowned-one'); for (let i = 0; i < 480; i++) { G.hold('forward', true); G.step(1 / 60); if (G.diving.hold) out.pulled = false; } G.hold('forward', false);   /* (one who swims on is missed) */
    /* and the rest come as well (Session 4010): one who does nothing has five and more on them, each at a place of its own; and pressing then takes them off one by one, the last to come first, and leaves one alive */
    { G.jump('drowned-pull'); G.run(10, 1 / 60); const on = () => D().away.filter((b) => b.st === 'clutch'); let i = 0, n = 0, wild = 0; const at = new Map(); while (i++ < 1800 && on().length < 5) { G.step(1 / 60); for (const b of D().away) { const q = at.get(b); if (q && b.st !== 'clutch') wild = Math.max(wild, Math.hypot(b.x - q[0], b.y - q[1], b.z - q[2]) * 60); at.set(b, [b.x, b.y, b.z]); } } const five = on(), last = five.length; let steps = true, had = last, k = 0; out.pile = [last, new Set(five.map((b) => b.place)).size === last, wild < 8];
      for (i = 0; i < 1200 && G.diving.hold && !p.dead; i++) { if ((k += 5.5 / 60) >= 1) { k--; G.tap('attack'); } G.step(1 / 60); n = on().length; if (n < had - 1) steps = false; had = n; } out.pile.push(steps, !p.dead && !G.diving.hold, i > 180); out.pile = out.pile.join(); }
    G.jump('hamlet'); p.armed = false; p.combatT = -99; /* (nothing left drawn for whoever comes after: the whistle takes the other hand) */ G.run(20, 1 / 30); out.gone = !G.foes.some((q) => q.kind === 'drowned') && !G.actors.some((q) => q.kind === 'drowned'); G.noDraw = was; G.hud.drawMini = mini; out.errs = G.errs.length; return out;
  });
  { const ok = (o, m) => o.mode === m && o.held && o.loosed && o.mine === m && o.killed && o.sunk; t.check('a fight in the water: on it, under it, and under it with a staff, one of the drowned takes hold, lets go when it is struck, can be killed, sinks and leaves nothing; those about the drowned tower come up and take hold as well, and go to the bell when it is rung, are enemies all the while, and are after you again when it stops; a guard on the water turns it, a kick away under it is out of reach of it; a thrust costs breath below; a second press is another blow than the first; one who comes from below pulls you under and down with no harm but the breath, lets go of itself in time, is struck and thrown off by presses at any ordinary pace, no sooner by faster ones, and by the button held; where there are others and one does nothing five and more of them have hold at once, each in a place of its own, swum to, and they are pressed off one by one; and away from the sea none of them is left',
    wet.chain === 'true,true' && wet.pulled && wet.pile === '5,true,true,true,true,true' && ok(wet.top, 'move') && ok(wet.below, 'dive') && ok(wet.staff, 'dive') && wet.tower && wet.chased && wet.bell && wet.back && wet.guard && wet.kick && wet.breath && wet.gone && !wet.errs, JSON.stringify(wet)); }
  { const r = horse.hare; t.check('a giant hare, on her two links only: up; over the old fold at a bound, which is taller than a man; asked a new way at speed she is round in a third of a second and away again; down; called, she comes over the field’s wall; beside a horse on the other; and she and the fold are gone from any other link',
    r.ask === 'Mount' && r.on && r.fold && r.fast && r.over && r.jink && r.back && r.down && r.came < 4 && r.two === 2 && r.gone, JSON.stringify(r)); }
  { const r = horse.hunt; t.check('the chase of the giant hare, on its two links only: run at for ten seconds she is never within six metres and is on one of the rings; a gate is shut by hand and is solid; the stones turned, one that stood is down and its fellow up; she is light while she is loose, a hare once she has lain down by the stone, light again as she is off and a hare when she is had; cornered she lies still and is not to be mounted; the stone gives the magic sprint, throws every gate open and she is off; within a stride she stops and may be ridden; while she is loose the stone is dark and asks for nothing, and it is dark again if she is let go; and the fort on its own link has no hare, no hurdle and no sprint; and where she is somebody’s her rein is taken, and she is not to be mounted',
    r.start === 'loose,false,' && r.kept && r.light === '1,false,true 0,true,false 1,false,true 0,true,false' && r.ditch && r.gate === 'Shut the gate' && r.shut === 'Open the gate' && r.solid && r.slabs === 'false,true true,false' && r.turn === 'Turn the stones' && r.rein === 'Take the rein,kept,1,' && r.lies === 'lying,flat,false' && r.ask === 'Touch the stone' && r.woke === 'free,true,false' && r.ran && r.had === 'had,stand' && r.up === 'Mount' && r.first === 'loose,false,false,' && r.dark === 'true,false,loose' && r.gone, JSON.stringify(r)); }
  { const r = horse.ride;
    t.check('riding, on its two links only: no horse to get up on at the stable; on `ride` one stands by you that is in no list an enemy reads; up, and the paces are a walk, a trot and a canter; the gallop spends its wind; a blow at a gallop throws you and it runs on and stands; a whistle brings it; the rail stops it and a jump clears it; down again beside it; through the old wood it gallops, never slowed or stopped by a trunk; and a link begun again from the saddle leaves you on your feet; forward held goes up to a canter by itself, the jump is a metre and a half, getting down on a slope moves the body by no jump and leaves it upright and square, and three horses stand on `ride-pick` whose five numbers all differ, each named in its prompt',
      r.none && r.there && r.ask === 'Mount' && r.on && r.bar && r.pace.split(',').every((v, i) => Math.abs(v - [1.7, 4, 8.4][i]) < 0.9) && r.gallop > 12 && r.wind < 0.9 && r.thrown && r.ran >= 12 && r.ran <= 30 && r.up && r.came < 4 && r.again && r.stopped && r.cleared && r.down && r.wood && r.race && r.fresh
      && r.held && r.rise > 1.4 && r.rise < 1.7 && r.sloped > 5 && r.step < 0.09 && r.upright < 0.01 && r.square && r.walks && r.pick === 3 && r.rows && r.level && r.named === 'Mount: Quick grey', JSON.stringify(r)); }
  /* two notes of his of 26 Dec 2026 (Session 3620): the hand goes to the mouth for the whistle; and one asleep upstairs at the inn is offered at their door and not through the floor */
  { const r = await page.evaluate(async () => {
      const dt = 1 / 30, p0 = () => G.player, out = {}, { asleep } = await import('/src/actors/folk-day.js'), { Zones } = await import('/src/world/collide.js');
      G.jump('horse-whistle'); G.noDraw = true; G.run(40, dt); G.tap('interact'); G.run(4, dt); out.tap = !!p0().pose; G.hold('interact', true); G.run(14, dt); const h = new THREE.Vector3(), m = new THREE.Vector3(); p0().rig.root.updateMatrixWorld(true); p0().anim.b.handR.getWorldPosition(h); p0().headPos(m); out.near = +h.distanceTo(m).toFixed(2); out.far = Math.round(G.ride.mine.dist(p0())); G.run(4, dt); G.hold('interact', false); G.run(60, dt); out.down = !p0().pose; out.came = G.ride.mine.dist(p0()) < out.far - 8;
      G.jump('village-night'); G.noDraw = true; G.run(5, dt); G.sky.hour = 2.5; G.run(5, dt); const f = G.folk.find((q) => q.id === 'corwin'), at = asleep(f), Z = Zones.vale, stand = (x, z, y) => { const p = p0(); p.pos.set(x, Z.groundAt(x, z, y + 0.6), z); p.vel.set(0, 0, 0); G.run(4, dt); return G.prompt && G.prompt.npc ? G.prompt.label : 'nobody'; };
      out.doors = at.length; out.over = stand(at[0].x, at[0].z, at[0].y); out.under = stand(at[0].x, at[0].z, at[0].y - 2.7); out.in = stand(-60, 176, at[0].y - 2.7); out.storey = +(at[0].y - p0().pos.y).toFixed(1); return out;
    });
    t.check('the whistle for a horse puts the hand to the mouth and takes it down again, and a tap of the key does not; by night Corwin, asleep in his room at the inn, is offered at his door upstairs and to nobody under it', !r.tap && r.near < 0.36 && r.down && r.came && r.doors === 1 && r.over === 'Corwin is asleep' && r.under === 'nobody' && r.in === 'nobody' && r.storey > 2, JSON.stringify(r)); }
  t.check('Hearthwick’s stable before Wat is answered: a horse in each of its nine stalls, all but one unsaddled, on the stalls’ floor, another saddled at the yard’s rail, three in the paddock and Wat’s grey, and half a minute on each is where it was put',
    horse.wick.n === 10 && horse.wick.seen === 10 && horse.wick.stalled === 9 && horse.wick.bare === 8 && horse.wick.coats >= 7 && horse.wick.rail === 1 && horse.wick.field === 3 && horse.wick.grey === 1 && horse.wick.level, JSON.stringify(horse.wick));
  /* the Standing Stones (Session 3483; world/circle.js): its jump-in stands level outside the ring with the middle stone
     ahead and no magicka; by the middle stone magicka comes back `WELL.k` times as fast as it does forty metres off;
     a stone stops one who walks at it and its head is stood on; the ring's own chest stands inside it, more than five
     metres from every great tree; and by night the cold light is lit and the wood's sound is held under inside the ring
     and given back outside it */
  const ring = await page.evaluate(async () => {
    const { CIRCLE: C, WELL, Circle, stones, chestAt } = await import('/src/world/circle.js'), { greatsNear } = await import('/src/world/trunks.js'), was = G.noDraw, Z = G.Zones.deepwood; G.noDraw = true;
    G.jump('standing-stones'); G.run(3, 1 / 30); const p = G.player, d0 = Math.hypot(p.pos.x - C.x, p.pos.z - C.z), out = { zone: G.zone, level: !p.steep, edge: d0 > C.R && d0 < C.R + 8, spent: p.mp < 3 };
    const fill = (x, z) => { G.go(x, z); p.mp = 0; G.run(60, 1 / 30); return p.mp; };
    out.gift = +(fill(C.x + 1.6, C.z + 1.2) / fill(C.x + 40, C.z - 4)).toFixed(2); out.k = WELL.k;
    const s = stones()[0], top = Z.groundAt(s.x, s.z, 1e9) - G.Land.heightAt(s.x, s.z); out.head = top > s.h - 0.6 && top < s.h + 0.3;
    G.go(s.x - Math.sin(s.a) * 5, s.z - Math.cos(s.a) * 5, s.a + Math.PI); G.cam.yaw = s.a + Math.PI; G.hold('forward', true); G.run(150, 1 / 60); G.hold('forward', false); out.stopped = Math.hypot(p.pos.x - C.x, p.pos.z - C.z) < C.R + 0.2;
    const ch = chestAt(), c = G.chests.find((q) => q.def.id === 'dw-stones'), g = greatsNear(ch.x, ch.z, 30)[0]; out.chest = !!c && c.zone === 'deepwood' && Math.hypot(ch.x - C.x, ch.z - C.z) < C.R; out.clear = !g || Math.hypot(g.x - ch.x, g.z - ch.z) - g.r > 5;
    out.open = greatsNear(C.x, C.z, C.R).length;
    G.jump('standing-stones-night'); G.run(3, 1 / 30); G.go(C.x + 6, C.z + 5); G.run(30, 1 / 30); out.cold = Circle.state.cold > 0.5; out.quiet = Circle.state.duck > 0.5;
    G.go(C.x + 70, C.z + 20); G.run(10, 1 / 30); out.given = Circle.state.duck === 0;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Standing Stones: the jump-in stands level at the ring’s edge with no magicka; by the middle stone it comes back twice as fast; a stone stops a walker and its head is stood on; the chest is inside the ring and clear of every great tree, and none stands in the ring; by night the cold light is lit and the wood is quiet inside the ring and heard again outside it',
    ring.zone === 'deepwood' && ring.level && ring.edge && ring.spent && Math.abs(ring.gift - ring.k) < 0.15 && ring.head && ring.stopped && ring.chest && ring.clear && ring.open === 0 && ring.cold && ring.quiet && ring.given && ring.errs === 0, JSON.stringify(ring));

  /* the hunters' lookout (Session 3403; world/lookout.js): its jump-in stands on level ground 25 m from the ladder; the
     archer who keeps it stands on the first stage, not on the grass; the hide's chest is eighteen metres up and a fine
     one, and the box across the gap is on its own stage; and the first of the way up is climbed with a jump and a pull
     alone, twice, through the game's own keys */
  const look = await page.evaluate(async () => {
    const { LOOKOUT: O } = await import('/src/world/lookout.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('lookout'); G.run(3, 1 / 30);
    const gy = G.Land.heightAt(O.x + O.foot[0], O.z + O.foot[1]), up = (y) => +(y - gy).toFixed(1), keep = G.foes.filter((f) => f.id.startsWith('dw-lookout:'));
    const out = { zone: G.zone, level: !p.steep, far: Math.round(Math.hypot(p.pos.x - O.x - O.foot[0], p.pos.z - O.z - O.foot[1])), powers: [p.canLeap, p.canGlide].join(), keep: keep.map((f) => f.type + ' ' + up(f.pos.y)).join(), chests: G.chests.filter((c) => /^dw-lookout/.test(c.def.id)).map((c) => c.def.kind + ' ' + up(c.group.position.y)).join() };
    for (const f of G.foes) f.sight = 0;
    let n = 0; const face = (lx, lz) => { G.cam.yaw = Math.atan2(-(O.x + lx - p.pos.x), -(O.z + lz - p.pos.z)); }, got = { mantled: 0 }; G.on('mantled', () => got.mantled++);
    G.hold('forward', true); while (n++ < 900 && Math.hypot(p.pos.x - O.x, p.pos.z - O.z - 5.2) > 0.3) { face(0, 5.2); G.run(1, 1 / 60); }
    for (const z of [3.4, 1.6]) { face(0, z); G.run(2, 1 / 60); G.tap('jump'); for (let i = 0; i < 110; i++) { face(0, z); G.run(1, 1 / 60); if (i > 20 && p.grounded && p.mode === 'move') break; } }
    G.hold('forward', false); G.run(10, 1 / 60); out.climbed = up(p.pos.y) + ' ' + got.mantled; G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the hunters’ lookout: its jump-in stands level 25 m from the ladder with the great jump and the glide; an archer keeps the first stage and an outlaw the ground; the hide’s chest is 18 m up and a fine one, the box on its own stage; and two jumps and two pulls reach the first stage',
    look.zone === 'deepwood' && look.level && look.far === 25 && look.powers === 'true,true' && /^archer 4\.6,bandit /.test(look.keep) && look.chests === 'gilt 18,gilt 7.7' && look.climbed === '4.6 2' && look.errs === 0, JSON.stringify(look));

  /* the Crown's soldiers fight (actors/crown.js; Session 3515): wolves at you by Thorngate bring its soldiers out as
     bodies that fight; you and they are in no list of each other's, and an enemy has both; one who falls is written
     down and his place is empty until the next morning; and when it is over nobody is left afield */
  const crown = await page.evaluate(async () => {
    const { targets } = await import('/src/game/combat.js'), { Garrison } = await import('/src/world/thorngate.js'), { S } = await import('/src/game/state.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('crown-help'); G.run(60, 1 / 30);
    const wolves = G.foes.filter((f) => f.id.startsWith('crownjump:')), s = G.crown[0], out = { zone: G.zone, wolves: wolves.length, afield: G.crown.length };
    out.lists = s ? [targets(p).includes(s), targets(s).includes(p), targets(wolves[0]).includes(s) && targets(wolves[0]).includes(p)].join() : 'nobody';
    if (s) { s.onDie(wolves[0], 0, 1); out.fell = !!S.w.dead[s.id] && !G.crown.includes(s); }
    let n = 0; while (n++ < 30 * 120 && wolves.some((f) => !f.dead)) { p.hp = p.hpMax; for (const c of G.crown) c.hp = c.hpMax; G.run(1, 1 / 30); }   /* (you and they are kept whole: left to its dice, the wolves won this fight one time in three, or took a second soldier; Session 3653) */
    out.dead = wolves.filter((f) => f.dead).length; G.run(30 * 35, 1 / 30);
    out.after = G.crown.length + ' ' + Garrison.list.filter((w) => w.away).length; S.w.day += 1; G.run(15, 1 / 30); out.morning = Garrison.list.filter((w) => w.away).length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Crown’s soldiers fight: three wolves at you by Thorngate bring its four out; your blows cannot land on them nor theirs on you, and a wolf’s can on both; one who falls is written down; the wolves die; then nobody is afield, one place at the post is empty, and it is filled the next morning', crown.zone === 'deepwood' && crown.wolves === 3 && crown.afield === 4 && crown.lists === 'false,false,true' && crown.fell && crown.dead === 3 && crown.after === '0 1' && crown.morning === 0 && !crown.errs, JSON.stringify(crown));

  /* the Crown's patrols (world/patrol.js; Sessions 3516 and 3532): each round fits its days; in the vale's jump-in two
     soldiers are on the road a dozen steps off; they come up, stop and face you, never at more than a jog or turning
     faster than a walking body, and you are not moved; the interact button gets one line and a farewell, and they hold
     while it is open and walk on after; in the Deepwood's you stand on the bridge's deck with them */
  const patrol = await page.evaluate(async () => {
    const { ROUNDS, Patrol, MEET } = await import('/src/world/patrol.js'), { Talk, PATROL_WHEN } = await import('/src/game/quests.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('patrol'); G.run(10, 1 / 30);
    const far = (pair) => Math.min(...pair.map((w) => Math.hypot(w.x - p.pos.x, w.z - p.pos.z)));
    let pair = Patrol.pairs.vale; const out = { over: ROUNDS.vale.over + ROUNDS.deepwood.over, zone: G.zone, seen: pair.map((w) => w.rig.root.visible).join(), off: Math.round(far(pair)), lines: Object.keys(PATROL_WHEN).length + 1 }, at = [p.pos.x, p.pos.z];
    let n = 0, fast = 0, turn = 0, last = null; const dt = 1 / 30;
    for (; n < 30 * 30 && !pair.some((w) => w.stay > 0); n++) { G.run(1, dt); const now = pair.map((w) => [w.x, w.z, w.yaw]); if (last) now.forEach((a, i) => { fast = Math.max(fast, Math.hypot(a[0] - last[i][0], a[1] - last[i][1]) / dt); turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(a[2] - last[i][2]), Math.cos(a[2] - last[i][2]))) / dt); }); last = now; }
    G.run(40, dt); out.secs = Math.round(n / 30); out.near = +far(pair).toFixed(1); out.moved = +Math.hypot(p.pos.x - at[0], p.pos.z - at[1]).toFixed(1); out.fast = +fast.toFixed(1); out.turn = +turn.toFixed(1); out.lim = [MEET.jog, MEET.turn].join();
    out.faced = pair.every((w) => Math.abs(Math.atan2(Math.sin(Math.atan2(-(p.pos.x - w.x), -(p.pos.z - w.z)) - w.yaw), Math.cos(Math.atan2(-(p.pos.x - w.x), -(p.pos.z - w.z)) - w.yaw))) < 0.2);
    out.prompt = G.prompt && G.prompt.label; G.tap('interact'); G.run(4, dt); out.says = Talk.view ? Talk.view.text : null; out.answers = Talk.view ? Talk.view.options.length : 0;
    const held = pair.map((w) => [w.x, w.z]); G.run(30 * 8, dt); out.held = pair.every((w, i) => Math.hypot(w.x - held[i][0], w.z - held[i][1]) < 0.05); Talk.close(); G.run(30 * 12, dt); out.on = +far(pair).toFixed(0) > 4;
    G.jump('wood-patrol'); G.run(10, 1 / 30); pair = Patrol.pairs.deepwood;
    out.wood = [G.zone, pair.map((w) => w.rig.root.visible).join(), Math.abs(p.pos.y - pair[0].y) < 0.6, Math.round(far(pair)) < 25].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Crown’s patrols: both rounds fit their days; on the vale’s road two soldiers are a dozen steps off, come up, stop and face you without a jolt and without moving you; one line of talk is theirs, they hold while it is open and walk on after; on Droichead’s bridge you stand on the deck with them', patrol.over === 0 && patrol.zone === 'vale' && patrol.seen === 'true,true' && patrol.off > 10 && patrol.off < 25 && patrol.secs < 15 && patrol.near < 3.3 && patrol.moved < 0.2 && patrol.fast <= 3.5 && patrol.turn <= 3.3 && patrol.faced && patrol.prompt === 'Talk to the soldier' && typeof patrol.says === 'string' && patrol.says.length > 10 && patrol.answers === 1 && patrol.held && patrol.on && patrol.lines === 10 && patrol.wood === 'deepwood,true,true,true,true' && !patrol.errs, JSON.stringify(patrol));

  /* the way, asked of a guard (game/askway.js; Session 3787): in every town that has a table each place stands where a body can, and has a sentence from
     where the town's others are; one is marked at a time, on the compass, and the mark goes when you come to it; nobody is asked in a fight */
  const ways = await page.evaluate(async () => {
    const A = G.askway, p = G.player, S = G.S, { Talk } = await import('./src/game/quests.js'), was = G.noDraw, bad = [], out = {}; G.noDraw = true;
    const tick = async (id) => { G.jump(id); G.run(10, 1 / 30); await new Promise((r) => setTimeout(r, 200)); G.run(40, 1 / 30); };
    for (const jump of ['patrol', 'hearthwick', 'coast-guard', 'ask-guard']) {
      await tick(jump);
      for (const t of Object.values(A.TOWNS)) if (t.region === G.region) for (const q of t.places) {
        const d = A.doorOf(q), v = d && { x: d.x, z: d.z }; if (!d) { bad.push(t.id + ':' + q.id + ' has no door'); continue; }
        if (!q.room && (G.Zones[t.region].resolve(v, 0.3, G.Zones[t.region].groundAt(d.x, d.z, 1000), 1.7) && Math.hypot(v.x - d.x, v.z - d.z) > 0.3)) bad.push(t.id + ':' + q.id + ' in a wall');
        for (const o of t.places) { const a = o !== q && A.doorOf(o); if (a && !/^[A-Z].*\.$/.test(A.sentence(t, q, { ...a, within: false })) || a && /undefined|NaN/.test(A.sentence(t, q, { ...a, within: false }))) bad.push(t.id + ':' + o.id + '>' + q.id); }
      }
    }
    const marks = () => G.hud.marks().length, n0 = marks(); out.prompt = G.prompt && G.prompt.label; G.cam.pitch = 0.3; G.run(5, 1 / 30); const had = [G.cam.yaw, G.cam.pitch]; G.tap('interact'); G.run(4, 1 / 30); out.first = Talk.view ? Talk.view.options.join('|') : ''; Talk.pick(0); G.run(40, 1 / 30); out.list = Talk.view ? Talk.view.options.length : 0;
    /* who speaks is the picture: the head near the middle and wholly over the page (game/talkview.js; Session 3806) */
    { const V = G.talkView.V, H = V.head.clone().project(G.camera), top = document.querySelector('.talk').getBoundingClientRect().top / innerHeight, half = 0.17 / (V.head.distanceTo(G.camera.position) * 2 * Math.tan(G.camera.fov * Math.PI / 360)); out.face = [H.x / 2 + 0.5, 0.5 - H.y / 2 + half, top].map((v) => +v.toFixed(2)); }
    Talk.pick(1); G.run(2, 1 / 30); const one = S.c.asked && S.c.asked.place; Talk.pick(0); Talk.pick(2); G.run(2, 1 / 30); out.one = !!one && S.c.asked.place !== one && marks() === n0 + 1; Talk.close(); out.back = Math.abs(G.cam.yaw - had[0]) < 1e-6 && G.cam.pitch === had[1];
    const m = A.asked(); G.go(m.x, m.z + 3); G.run(5, 1 / 30); out.gone = S.c.asked === null && marks() === n0; G.noDraw = was; out.bad = bad.join(' '); out.errs = G.errs.length; return out;
  });
  t.check('the way, asked of a guard: every place on every town’s list is one a body can stand at and has a sentence; the guard inside the Lake Gate asks first and then lists eight and an end, his face near the middle and over the page, and the view is given back as it was; the one asked for last is the one marked, and the mark goes at its door', !ways.bad && ways.prompt === 'Talk to the soldier' && ways.first === 'I’m looking for a place.|Nothing.' && ways.list === 9 && ways.face[0] > 0.4 && ways.face[0] < 0.6 && ways.face[1] < ways.face[2] && ways.back && ways.one && ways.gone && ways.errs === 0, JSON.stringify(ways));

  /* the stone in the ice (world/coast-scarp-ice-run.js; Session 3811): pressed far too soon it throws you and leaves you alive, however little was left; pressed as it
     comes it goes through you, and then the move is had, the way out is open and the creature is gone for good */
  const icy = await page.evaluate(async () => {
    const was = G.noDraw, out = {}, p = G.player; G.noDraw = true; G.jump('coast-ice-stone'); G.run(40, 1 / 30); const { IceRun: R } = await import('./src/world/coast-scarp-ice-run.js');
    for (let i = 0; i < 240 && !R.on; i++) { if (G.prompt) G.tap('interact'); G.run(1, 1 / 30); } out.touched = R.on; out.moves = G.S.c.moves.join();
    const run = (secs) => { let done = false; for (let i = 0; i < 300 && R.st === 'go'; i++) G.run(1); /* the last one is over */ const n = R.tries; for (let i = 0; i < 1500 && R.tries === n && R.st !== 'out'; i++) { const d = (p.pos.x - R.x - 1.55) / 13; if (!done && R.st === 'go' && R.dir > 0 && d < secs) { done = true; G.tap('dodge'); } else G.run(1); } };
    p.hp = 5; run(1.6); out.soon = [R.tries, p.hp > 0 && !p.dead]; out.shut = R.place.wall.visible; run(0.25); out.water = R.st; G.run(200, 1 / 30); out.gone = !!G.S.w.flags['coast:scarp:ice:gone'] && R.st === 'gone' && !R.place.wall.visible; p.pos.set(-588, 84.7, -86); G.run(4, 1 / 30); out.ice = p.slick > 0; G.jump('deepwood'); G.run(4, 1 / 30); out.feet = !p.slick; G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the stone in the ice: too soon and it throws you and you live, in time and it goes through you; then turning to water is yours, the wall of ice is down, the creature is gone, and the ice is not under your feet in another country', icy.touched && icy.moves === 'uisce:dodge' && icy.soon.join() === '1,true' && icy.shut && icy.water === 'out' && icy.gone && icy.ice && icy.feet && !icy.errs, JSON.stringify(icy));

  /* gone to water (fx/waterform.js; Session 3850): off the round tower and water before the ground, the fall takes nothing and you rise out of a puddle; and all that was kept
     from being drawn is given back, when it ends of itself and when a death cuts it short with a blow just gone through */
  const flown = await page.evaluate(async () => {
    const was = G.noDraw, out = {}, p = G.player; G.noDraw = true; const { Form } = await import('./src/fx/waterform.js'), { strike } = await import('./src/game/combat.js'); G.jump('water-fall'); G.run(60, 1 / 30);
    const held = () => { let n = 0; p.rig.root.traverse((o) => { if (o.isMesh && o.layers.mask === 0) n++; }); return n + (p.cape && p.cape.mesh.layers.mask === 0 ? 1 : 0); }, clean = () => !Form.on && !Form.put.size && !held() && !p.water;
    const y = p.pos.y, hp = p.hp; G.hold('forward'); for (let i = 0; i < 300 && p.pos.y > y - 11; i++) G.run(1); G.hold('forward', false); G.tap('dodge'); for (let i = 0; i < 120 && !Form.pud; i++) G.run(1); G.run(12); out.pud = !!Form.pud && held() > 1; out.drop = Math.round(y - p.pos.y); out.hurt = hp - p.hp; G.run(90); out.up = clean() && p.mode === 'move';
    p.mp = p.mpMax; G.tap('dodge'); G.run(8); const f = G.foes.find((e) => !e.dead && e !== p); out.how = strike(f, p, { name: 'check', dmg: 1, post: 0, stop: 0 }, { n: 1, charge: 1 }, p.centre(new THREE.Vector3())); G.run(14); out.burst = !!Form.hit && held() > 1; p.iframe = false; p.hp = 0; p.onDie(p, 0, 0); G.run(2); out.dead = p.dead && clean(); G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('gone to water: off the round tower the fall takes nothing, you are a puddle and stand again; a blow goes through and the shape bursts; and the body, the cloak and the weapon all come back, when it ends and when a death cuts it short', flown.pud && flown.drop > 14 && flown.hurt <= 0 && flown.up && flown.how === 'dodge' && flown.burst && flown.dead && !flown.errs, JSON.stringify(flown));

  /* everyone's body (actors/people.js; Session 3610): the game's own until the switch is thrown; on `people-fight` you
     and its three outlaws wear the new one, each on its own nineteen bones with its weapon still drawn in its hand; the
     next link that is not one of its four leaves nobody in it */
  const bodies = await page.evaluate(() => {
    const P = G.people.People, was = G.noDraw, worn = () => { let k = 0; G.scene.traverse((o) => { if (o.userData.person) k++; }); return k; }, out = {}; G.noDraw = true;
    out.all = G.people.EVERYONE; G.jump('band'); G.run(10, 1 / 30); out.off = [P.on, worn(), G.player.rig.level || null, P.count().far + P.count().near].join();
    G.jump('people-fight'); G.run(20, 1 / 30); const three = G.foes.filter((f) => /^peoplethree:/.test(f.id)), e = three.map((f) => P.all.find((q) => q.rig === f.rig));
    out.on = [P.on, G.player.rig.level, three.length, e.filter((q) => q && q.fig && q.isNear && !q.rig.mesh.layers.test(G.cam.c.layers) && q.near.skeleton.bones[4] === q.rig.bones.head).length, three.filter((f) => { let ok = false, n = f.anim.item; for (; n; n = n.parent) { if (!n.visible) return false; if (n.isScene) ok = true; } return ok; }).length].join();
    out.misfit = P.misfit;
    G.jump('band'); G.run(10, 1 / 30); out.after = [P.on, worn(), G.player.rig.level || null, P.count().far + P.count().near].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the new bodies are on their own links alone: off before, you and three outlaws in them on `people-fight`, each on the bones it had, and off after', (bodies.all ? /^true,\d+,B,[1-9]/.test(bodies.off) && /^true,\d+,B,[1-9]/.test(bodies.after) : bodies.off === 'false,0,,0' && bodies.after === 'false,0,,0') /* (what it asks is that a link wears what the switch says: nobody while `EVERYONE` is false, everybody once it is true; Session 3623) */ && bodies.on === 'true,B,3,3,3' && !bodies.errs, JSON.stringify(bodies));

  /* Ironhaven's townsfolk in the new body (Session 3612): on `people-town`, once the crowd is in, somebody of the crowd
     wears it with their own hat or apron laid into it (more corners than the bare figure of that look), still one mesh
     drawn; and the link after it leaves nobody in it */
  const townDrew = await page.evaluate(() => { const was = G.noDraw; G.noDraw = true; G.jump('people-town'); G.run(5, 1 / 30); return was; });
  await page.waitForFunction(() => !!G.ironfolk, null, { timeout: 60000 });
  const towns = await page.evaluate((was) => {
    const P = G.people.People, out = {}; G.run(200, 1 / 30);
    const own = P.all.filter((e) => e.o.over && e.fig), e = own[0];
    out.own = own.length; out.more = !!e && e.fig.far.geometry.attributes.position.count > G.people.buildFigure(e.look, { level: 'far' }).mesh.geometry.attributes.position.count;
    out.women = P.all.filter((q) => q.look.woman && q.fig).length; out.misfit = P.misfit;   /* (a woman's narrower shoulders are no misfit) */
    out.far = G.ironfolk.farNew === true && G.ironfolk.people.filter((c) => c.inkNew).length;   /* (the far figures take the new body's colours while it is on; Session 3626) */
    out.one = !!e && e.rig.root.children.filter((m) => m.isSkinnedMesh && m.visible && m.layers.test(G.cam.c.layers)).length === 1;
    G.jump('ironhaven-square'); G.run(10, 1 / 30); out.after = [P.on, P.count().far + P.count().near].join(); out.farOff = G.ironfolk.farNew; out.all = G.people.EVERYONE; G.noDraw = was; out.errs = G.errs.length; return out;
  }, townDrew);
  t.check('Ironhaven’s townsfolk wear the new body on `people-town` with their own hats and aprons laid into it, one mesh drawn each, women among them; off on the next link', towns.own >= 1 && towns.far >= 1 && /* (off on the next link, unless the switch for everyone is thrown; Session 3623) */ (towns.all ? towns.farOff === true && /^true,[1-9]/.test(towns.after) : towns.farOff === false && towns.after === 'false,0') && towns.women >= 1 && !towns.misfit && towns.more && towns.one && !towns.errs, JSON.stringify(towns));

  /* the chase over Ironhaven's roofs (Session 3652; game/chase.js): the figure runs, every stride of the written run is
     on something that holds a body (a roof rebuilt under it would leave it running on air), and nothing of it stays
     when the jump-in is left */
  const chase = await page.evaluate(() => {
    G.noDraw = true; G.jump('ironhaven-chase'); G.run(30, 1 / 60); const C = G.chase, Z = G.Zones.ironhaven, K = G.chaseKit, out = { wait: C && C.phase, floors: Z.floors.length };
    /* (one who only holds forward and sprint, eyes on the lantern, is still on the roofs four seconds on: the plank lies on that line) */
    { const p = G.player; p.canLeap = false; G.hold('forward', true); G.hold('sprint', true); for (let i = 0; i < 240; i++) { G.cam.yaw = Math.atan2(-(C.runner.s.x - p.pos.x), -(C.runner.s.z - p.pos.z)); G.run(1, 1 / 60); } G.hold('forward', false); G.hold('sprint', false); out.first = [C.falls, p.grounded && p.pos.y > 250, Math.round(C.behind) < 25].join(); }
    G.run(60 * 3, 1 / 60); out.run = C.phase; out.moved = +Math.hypot(C.runner.s.x - K.STAND.it[0], C.runner.s.z - K.STAND.it[2]).toFixed(1); out.music = G.music;
    /* (on its feet means a floor at its height under it, or within half a metre: a stride is written as the foot leaves a step's edge) */
    const on = (r) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => Math.abs(Z.groundAt(r[0] + a, r[2] + b, r[1] + 0.6) - r[1]) <= 0.4);
    let air = 0, n = 0; for (const R of [K.ROUTE, ...K.FORKS.map((f) => f.rows)]) for (const r of R) if (r[3] === 0) { n++; if (!on(r)) air++; }
    out.n = n; out.air = air;
    G.jump('ironhaven-kit'); G.run(10, 1 / 60); out.left = [!!G.chase, Z.floors.length < out.floors, !!G.scene.getObjectByName('chase:props'), G.music || null].join();
    out.errs = G.errs.length; return out;
  });
  t.check(`the chase over Ironhaven’s roofs: the figure waits, then runs; holding forward and sprint alone crosses the plank; every stride of its written run is on a roof, a prop or a stair; nothing stays when the link is left — ${JSON.stringify(chase)}`, chase.wait === 'wait' && chase.first === '0,true,true' && chase.run === 'run' && chase.moved > 8 && chase.n > 500 && chase.air === 0 && chase.left === 'false,true,false,' && !chase.errs);

  /* Greywatch, the fort (Session 3481; world/greywatch.js): its three jump-ins stand where they say, its own ten keep
     it and its own two chests are in it, and the tower is climbed to its roof with jumps and pulls and no power. It
     names what it counts: the ids that begin `greywatch` */
  const grey = await page.evaluate(async () => {
    const { greyAt, GREY, GREY_AT } = await import('/src/world/greywatch.js'), { lockOf } = await import('/src/game/play.js');
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch'); G.run(40, 1 / 30);
    const p = G.player, mine = G.foes.filter((f) => String(f.id).startsWith('greywatch:')), up = (y) => +(y - GREY.y).toFixed(1), gate = greyAt(0, 20);
    const out = { path: [G.zone, !p.steep, Math.round(Math.hypot(p.pos.x - gate[0], p.pos.z - gate[1])), p.canLeap || p.canGlide || false, mine.every((f) => f.ai === 'idle')].join() };
    out.who = mine.map((f) => f.type[0] + (f.pos.y > GREY.y + 4 ? '^' : '')).join(''); out.chief = (mine.find((f) => f.type === 'chieftain') || {}).name;
    out.chests = G.chests.filter((c) => /^greywatch/.test(c.def.id)).map((c) => c.def.id.slice(10) + ' ' + up(c.group.position.y) + ' ' + lockOf(c.def)).sort().join();
    G.jump('greywatch-yard'); G.run(10, 1 / 30); out.yard = [!p.steep, up(p.pos.y), G.foes.filter((f) => GREY_AT.outside.includes(f.id)).length].join();
    G.jump('greywatch-top'); G.run(30, 1 / 30); out.top = [up(p.pos.y), p.grounded, G.foes.filter((f) => String(f.id).startsWith('greywatch:')).length].join();
    /* the climb, from before the tower's door: each place in the tower's own frame (east, south of its middle) */
    const T = (tu, tw) => greyAt(tu, tw - 9), face = ([x, z]) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); }; let pulls = 0; G.on('mantled', () => pulls++);
    const walk = (tu, tw) => { const t = T(tu, tw); let n = 0; G.hold('forward', true); while (n++ < 400 && Math.hypot(p.pos.x - t[0], p.pos.z - t[1]) > 0.22) { face(t); G.run(1, 1 / 60); } G.hold('forward', false); G.run(8, 1 / 60); };
    const hop = (tu, tw) => { const t = T(tu, tw); face(t); G.run(2, 1 / 60); G.hold('forward', true); G.tap('jump'); for (let i = 0; i < 120; i++) { face(t); G.run(1, 1 / 60); if (i > 20 && p.grounded && p.mode === 'move') break; if (Math.hypot(p.pos.x - t[0], p.pos.z - t[1]) < 0.25) G.hold('forward', false); } G.hold('forward', false); G.run(10, 1 / 60); };
    const [x, z] = T(0, 6.5); p.pos.set(x, GREY.y, z); p.vel.set(0, 0, 0); G.run(20, 1 / 60); const hp = p.hp;
    for (const [k, a, b] of [['w', 0, 2.2], ['w', -0.9, 2.6], ['h', -2.3, 2.2], ['w', -2.5, 1.8], ['h', -2.65, 0.3], ['w', -2.65, -0.3], ['h', -2.65, -1.9], ['w', -2.5, -2.3], ['w', -1.2, -2.4], ['w', 2.4, -2.3],
      ['h', 2.65, -0.6], ['w', 2.65, -0.2], ['h', 2.65, 1.9], ['w', 2.45, 2.1], ['h', 0.9, 2.65], ['w', 0.65, 2.65], ['h', -0.8, 2.4], ['w', -2.6, 0.7], ['h', -2.65, -0.9], ['w', -2.5, -1.35], ['h', -1.5, -2.65], ['w', -0.8, -2.65],
      ['h', 1.2, -2.4], ['w', 2.6, 0.05], ['h', 2.65, 1.3], ['w', 2.45, 1.65], ['h', 1.2, 2.65], ['w', 0.6, 2.65], ['h', -1.5, 2.4]]) (k === 'w' ? walk : hop)(a, b);
    out.climbed = [up(p.pos.y), pulls, p.hp === hp].join(); G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('Greywatch: its path’s jump-in stands level 46 m from the gate with no power and nobody woken; two outlaws keep the path, two archers the wall and six the yard with their chief, who is nobody; the strongbox is locked and the other chest is on the tower’s roof; the yard’s jump-in stands in the arch with the path’s two down, the top’s on the roof with all ten down; and thirteen jumps, ten with a pull, climb the tower unhurt',
    grey.path === 'deepwood,true,46,false,true' && grey.who === 'baa^a^cbbbaa' && grey.chief === 'Outlaw Chief' && grey.chests === 'box 0 2,top 20 0' && grey.yard === 'true,0,0' && grey.top === '20,true,0' && grey.climbed === '20,10,true' && grey.errs === 0, JSON.stringify(grey));

  /* Greywatch is one band (Session 3510; actors/band.js): strike one of the two on the path and the horn is blown, all
     ten are in the fight within twelve seconds, and the chief and the yard's three blades are outside the ring, by the
     gate or the gap, twenty seconds on, while its two archers are up on the walk; a wall archer killed in one with
     nobody looking rouses nobody; and with the player 120 m gone the fort stands down */
  const band = await page.evaluate(async () => {
    const { GREY } = await import('/src/world/greywatch.js'), { BANDS } = await import('/src/actors/band.js');
    const was = G.noDraw; G.noDraw = true; const b = BANDS.greywatch, out = {}, p = G.player, mine = () => G.foes.filter((f) => f.band === 'greywatch');
    const off = (f) => Math.hypot(f.pos.x - GREY.x, f.pos.z - GREY.z), safe = (secs) => { for (let i = 0; i < secs * 4; i++) { p.hp = p.hpMax; G.run(15, 1 / 60); } };
    G.jump('greywatch'); G.run(30, 1 / 60); let horns = 0; G.on('band', (n, on) => { if (n === 'greywatch' && on) horns++; });
    for (const f of mine()) if (f.id !== 'greywatch:3' && f.pos.y < GREY.y + 2) { f.yaw += Math.PI; f.home.yaw += Math.PI; }
    G.run(3, 1 / 60); mine()[3].hp = 0; mine()[3].onDie(p, 0, 1); safe(4); out.silent = [b.roused, horns, mine().filter((f) => f.ai === 'fight').length].join();
    G.jump('greywatch'); G.run(30, 1 / 60); const e = mine()[0]; e.hp -= 5; e.aggro(false); safe(12);
    out.roused = [b.roused, horns, mine().length, mine().filter((f) => f.ai === 'fight').length].join();
    safe(20); out.came = [mine().filter((f) => f.type !== 'archer' && off(f) > GREY.R + 2).length, mine().filter((f) => f.type === 'archer' && f.posted && f.pos.y > GREY.y + 4.5).length].join();
    G.go(-144, -347, 0); safe(2); out.gone = [b.roused, mine().filter((f) => f.ai === 'fight').length].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('Greywatch is one band: a wall archer killed in one with every back turned rouses nobody; a sentry struck on the path has the horn blown and all ten in the fight within twelve seconds; twenty seconds on its chief and four blades are outside the ring and four archers are on the wall; and with the player 120 m gone the fort stands down',
    band.silent === 'false,0,0' && band.roused === 'true,1,10,10' && band.came === '5,4' && band.gone === 'false,0' && band.errs === 0, JSON.stringify(band));

  /* the Outlaw Chief (Session 3511; actors/chief.js): his jump-in stands in the arch with him alone in the fort; hurt
     to under six tenths he calls once, and two outlaws who were not there come to within eight metres of the player on
     their own feet; and he leaves his horn, every time */
  const chief = await page.evaluate(async () => {
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch-chief'); G.run(30, 1 / 60);
    const p = G.player, own = () => G.foes.filter((f) => f.band === 'greywatch' && !f.dead), f = own().find((x) => x.type === 'chieftain'), out = {};
    out.stands = [own().length, f && f.name, f && f.hpMax, !!(f && f.cape), f.dist(p) > 11 && f.dist(p) < 17].join();
    let calls = 0, made = 0; G.on('called', (c, n) => { calls++; made += n; });
    const safe = (secs) => { for (let i = 0; i < secs * 4; i++) { p.hp = p.hpMax; G.run(15, 1 / 60); } };
    f.hp = f.hpMax * 0.55; f.aggro(false); safe(8); const men = own().filter((x) => x !== f);
    out.called = [calls, made, men.length, men.every((x) => x.type === 'bandit' && x.ai === 'fight')].join();
    safe(14); out.came = men.filter((x) => x.dist(p) < 8).length; safe(20); out.once = calls;
    f.hp = 0; f.onDie(p, 0, 1); G.run(120, 1 / 60); out.left = G.S.w.drops.filter((d) => d.id === 'chief_horn').length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Outlaw Chief: his jump-in stands in the arch some 14 m from him with nobody else left in the fort; under six tenths of his health he calls once, two outlaws are made who were not there, and both are on the player within fourteen seconds; and he leaves his horn',
    chief.stands === '1,Outlaw Chief,420,true,true' && chief.called === '1,2,2,true' && chief.came === 2 && chief.once === 1 && chief.left === 1 && chief.errs === 0, JSON.stringify(chief));

  /* his arms (Session 3537; `clearArms`, actors/chief.js): through each of his six moves by name and a second of standing, the
     middle of each elbow and each wrist is measured against his own torso and head (`outside`: the chest as he is built, with
     5 cm before it for the pelt). Standing, none is inside at all; in a move none is more than `ARMS_OUT` inside, which is the
     right elbow at his collar as the back-hew lands, where the blade is left where the move puts it. Before the session the
     left wrist stood 11 cm inside as he stood and 20 to 27 in every move. The moves are named: a seventh is added here by hand */
  const arms = await page.evaluate(async () => {
    const { CHIEF_MOVES, outside } = await import('./src/actors/chief.js');
    const was = G.noDraw; G.noDraw = true; G.jump('greywatch-chief'); G.run(30, 1 / 60);
    const p = G.player, f = G.foes.find((x) => x.type === 'chieftain'), b = f.rig.bones, at = [f.pos.x, f.pos.y, f.pos.z], yaw = f.yaw, v = new THREE.Vector3(), out = {};
    const put = () => { f.ai = 'idle'; f.act = null; f.mode = 'move'; f.sight = 0; f.cm.sight = 0; f.pos.set(at[0], at[1], at[2]); f.yaw = yaw; f.vel.set(0, 0, 0); f.hp = f.hpMax; p.hp = p.hpMax; };
    const least = (m) => { for (const n of ['foreL', 'handL', 'foreR', 'handR']) m = Math.min(m, outside(f.rig, v.setFromMatrixPosition(b[n].matrixWorld), 0, false)); return m; };
    G.go(at[0] - 40, at[2] + 60, 0);
    for (const n of ['HEW', 'BACKHEW', 'SPLIT', 'RUSH', 'SWEEP', 'CALL']) {
      put(); f.cm.seq.length = 0; f.cm.wait = 99; f.cm.called = true; f.ai = 'fight'; const a = f.begin(CHIEF_MOVES[n], p, 7); let m = 9, i = 0;
      while (f.act === a && i++ < 400) { p.hp = p.hpMax; G.run(1, 1 / 60); m = least(m); }
      out[n] = Math.round(m * 100);
    }
    let m = 9; for (let i = 0; i < 60; i++) { put(); G.run(1, 1 / 60); if (i > 10) m = least(m); } out.stand = Math.round(m * 100);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Outlaw Chief: standing, no elbow or wrist of his is inside his own chest, pelt or head, and through his hew, back-hew, split, rush, sweep and call none is ever deep in it',
    ['HEW', 'BACKHEW', 'SPLIT', 'RUSH', 'SWEEP', 'CALL'].every((n) => arms[n] >= ARMS_OUT) && arms.stand >= 0 && arms.errs === 0, JSON.stringify(arms));

  /* enemies in groups (Session 3529; actors/band.js, `gangs`): the passage's two are one group and the floor's two and
     their Wraith another; rouse one of the pair and the other comes while the next group down the way stands where it
     was; and of a group no two begin a blow within `TURN` seconds of each other */
  const gang = await page.evaluate(async () => {
    const { TURN } = await import('/src/actors/foes.js'), { SOLO } = await import('/src/actors/band.js');
    const was = G.noDraw; G.noDraw = true; G.jump('gate-pair'); G.run(30, 1 / 60);
    const p = G.player, by = (id) => G.foes.find((f) => f.id === id), of = (id) => G.foes.filter((f) => f.band && f.band === by(id).band), out = {};
    out.groups = [of('hall:0').map((f) => f.id).join('+'), of('hall:3').map((f) => f.type[0]).sort().join(''), by('warden').band || 'none', G.foes.filter((f) => SOLO.has(f.type) && f.band && f.band.startsWith('gang:')).length].join();
    out.stands = Math.round(by('hall:0').dist(p));
    const begun = []; let last = null;
    by('hall:0').aggro(false);
    for (let i = 0; i < 20 * 60; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); for (const f of of('hall:0')) { if (f.act && f.act !== f.seenAct) { f.seenAct = f.act; if (last && last.f !== f) begun.push(G.t - last.t); last = { f, t: G.t }; } } if (i === 4 * 60) out.came = [of('hall:0').filter((f) => f.ai === 'fight').length, by('hall:2').ai, by('gate:way:0').ai].join(); }
    out.turns = begun.length > 3 && Math.min(...begun) >= TURN - 0.02; out.least = +Math.min(...begun).toFixed(2); out.n = begun.length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('enemies in groups: the passage’s two dead are one group and the floor’s two and their Wraith another, and the keeper is of none; the pair’s jump-in stands fourteen metres from them; rouse one and both are in the fight four seconds on while the two on the next landing stand idle; and in twenty seconds no two of the pair begin a blow within the turn’s 0.7 s of each other',
    gang.groups === 'hall:0+hall:1,ddw,none,0' && gang.stands >= 12 && gang.stands <= 17 && gang.came === '2,idle,idle' && gang.turns && gang.errs === 0, JSON.stringify(gang));

  /* the Wind gate's own guard (Session 3667): on its two links none of the dead and no Wraith is in the hall; a creeper is let
     by a sleeper that a runner wakes, one at a time; a wisp's gust lifts one who stands and is held by a guard; and off the
     links nothing of it is left: no wisp, no wind over the player, its stones put away */
  const wind = await page.evaluate(() => {
    const was = G.noDraw, out = {}, p = G.player, hall = () => G.foes.filter((f) => f.zone === 'gate'), sleeper = () => hall().find((f) => f.id === 'gate:garg:0'); G.noDraw = true;
    const by = (how) => { G.jump('gate-keepers'); G.run(3, 1 / 60); G.go(-45.4, -60.5, 0); p.pos.y = -16; p.sneak = how === 'creep'; G.cam.yaw = 0; G.hold('forward', true); G.hold('sprint', how === 'run'); for (let i = 0; i < 600 && p.pos.z > -74; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); } G.hold('forward', false); G.hold('sprint', false); return sleeper().gg.state === 'stone' && p.pos.z <= -74; };
    out.crept = by('creep'); out.ran = by('run'); out.awake = hall().filter((f) => f.type === 'gargoyle' && f.ai === 'fight').length; out.dead = hall().filter((f) => f.type === 'dead' || f.type === 'wraith').length;
    /* and none of the three sleeps with its body in a wall (Session 3679: the first one's plinth stood half in a rib of the hall's wall) */
    G.jump('gate-keepers'); G.run(3, 1 / 60); out.clear = hall().filter((f) => f.type === 'gargoyle').every((f) => { for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; if (G.Zones.gate.blocked(f.pos.x + Math.cos(a) * 0.9, f.pos.y + 1, f.pos.z + Math.sin(a) * 0.9, 0)) return false; } return true; });
    const gust = (guard) => {
      G.jump('wisp'); G.run(30, 1 / 60); G.go(20, -105.2, Math.PI / 2); p.pos.y = 12; p.twist = G.t + 99; const f = hall().find((x) => x.id === 'gate:wisp:one'); f.w.last = 'pull'; f.aggro(); let up = 0;
      for (let i = 0; i < 900 && f.w.state !== 'gust'; i++) { if (f.w.state === 'hover') f.w.last = 'pull'; if (guard && f.w.state === 'tell') { G.cam.yaw = p.yaw = Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)); G.hold('block', true); } G.run(1, 1 / 60); }
      for (let i = 0; i < 30; i++) { G.run(1, 1 / 60); up = Math.max(up, p.pos.y - 12); } G.hold('block', false); p.twist = 0; return [+(up > 0.5), f.w.state];
    };
    out.open = gust(false); out.guard = gust(true);
    G.jump('gate-ledge'); G.run(3, 1 / 60); out.left = hall().filter((f) => f.type === 'wisp' || f.type === 'gargoyle').length; out.air = !!G.Zones.gate.air; out.stones = G.scene.getObjectByName('gate:keepers').visible; out.hall = hall().filter((f) => f.type === 'dead').length > 0;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Wind gate’s own guard, on its links alone: no dead there; a sleeping gargoyle lets a creeper by and wakes to a runner, the only one awake, and none asleep in a wall; a wisp’s gust throws one who stands and is spent on a guard; and the ordinary hall has none of it',
    wind.clear && wind.crept && !wind.ran && wind.awake === 1 && wind.dead === 0 && wind.open[0] === 1 && wind.guard[0] === 0 && ['sink', 'spent'].includes(wind.guard[1]) && wind.left === 0 && !wind.air && !wind.stones && wind.hall && wind.errs === 0, JSON.stringify(wind));

  /* the Deepwood's great trees (Session 3426; world/greatwood.js, render/greattree.js): there are many, each thirty to
     forty-five metres tall and a metre and a half to three through; the jump-in stands level at the end of its ride
     under a closed roof, in a frame opened up for the shade and greener; a trunk stops a walker from four sides; and
     none stands by a jump-in, a chest, a standing enemy, a pack's round, the road or rising air */
  const great = await page.evaluate(async () => {
    const { JUMPS } = await import('/src/game/jumps.js'), { LIFTS } = await import('/src/game/lifts.js'), { PACKS } = await import('/src/world/layout.js'), { REGIONS } = await import('/src/world/regions.js'), was = G.noDraw, p = G.player; G.noDraw = true;
    G.jump('wood-giants'); G.run(40, 1 / 30);
    const F = G.flora, gs = F.greats, off = (x, z) => { let m = 1e9; for (const g of gs) m = Math.min(m, Math.hypot(g.x - x, g.z - z) - g.r); return m; };
    const trunks = F.trees.filter((t) => t.top && t.top - t.y > 5), tall = trunks.map((t) => (t.top - t.y) / 0.8), thick = trunks.map((t) => t.r * 2), tint = G.post.final.uniforms.uTint.value;
    const out = { zone: G.zone, level: !p.steep, n: gs.length, tall: [Math.min(...tall), Math.max(...tall)].map(Math.round).join(), thick: [Math.min(...thick), Math.max(...thick)].map((v) => v.toFixed(1)).join(), roof: +F.shadeAt(p.pos.x, p.pos.z).toFixed(2), dim: +Math.max(tint.r, tint.g, tint.b).toFixed(2), green: tint.g > tint.r && tint.g > tint.b };
    /* into the nearest trunk from four sides, through the game's own keys */
    const g = gs.reduce((a, b) => (Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < Math.hypot(b.x - p.pos.x, b.z - p.pos.z) ? a : b)), shaft = trunks.find((t) => t.x === g.x && t.z === g.z).r; out.stopped = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      G.go(g.x + dx * (g.r + 3), g.z + dz * (g.r + 3)); G.run(2, 1 / 60); G.hold('forward', true);
      for (let i = 0; i < 150; i++) { G.cam.yaw = Math.atan2(-(g.x - p.pos.x), -(g.z - p.pos.z)); G.run(1, 1 / 60); }
      G.hold('forward', false); G.run(2, 1 / 60); out.stopped.push(Math.hypot(p.pos.x - g.x, p.pos.z - g.z) >= shaft);
    }
    out.stopped = out.stopped.join();
    let jm = 1e9; for (const k in JUMPS) if (JUMPS[k].zone === 'deepwood') { G.jump(k); G.run(2, 1 / 30); jm = Math.min(jm, off(p.pos.x, p.pos.z)); }
    out.jumps = +jm.toFixed(1);
    out.chests = +Math.min(...G.chests.filter((c) => /^dw-/.test(c.def.id)).map((c) => off(c.group.position.x, c.group.position.z))).toFixed(1);
    out.keepers = +Math.min(...G.foes.filter((f) => f.zone === 'deepwood' && !f.route && !f.k.arboreal /* a kind that lives on the trunks (the spider; Session 3449) */).map((f) => off(f.pos.x, f.pos.z))).toFixed(1);
    let lm = 1e9; for (const q of PACKS.deepwood) { const R = q.route; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; for (let u = 0; u <= 1; u += 0.05) lm = Math.min(lm, off(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); } }
    out.rounds = +lm.toFixed(1);
    out.road = +Math.min(...REGIONS.deepwood.roads.main.map((q) => off(q.x, q.z))).toFixed(1);
    out.lifts = +Math.min(...LIFTS.filter((l) => l.zone === 'deepwood').map((l) => off(l.x, l.z) - l.r)).toFixed(0);
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s great trees: over 1,500 of them, 30 to 45 m tall and 1.5 to 3 m through; the jump-in stands level under a closed roof, the frame opened up for the shade and greener; a trunk stops a walker from four sides; none within 8 m of a jump-in, 5 m of a chest, a keeper or a pack’s round, 20 m of the road, or by rising air',
    great.zone === 'deepwood' && great.level && great.n > 1500 && /^(29|3\d),4[0-6]$/.test(great.tall) && /^1\.[5-9],(2\.\d|3\.[01])$/.test(great.thick) && great.roof > 0.8 && great.dim >= 1 && great.dim < 1.7 && great.green && great.stopped === 'true,true,true,true'
    && great.jumps >= 8 && great.chests >= 5 && great.keepers >= 5 && great.rounds >= 5 && great.road >= 20 && great.lifts >= 50 && great.errs === 0, JSON.stringify(great));

  /* the Deepwood's wildlife (Session 3493; world/woodlife.js, render/wildlife.js): in its jump-in a herd grazes ahead
     and a heron stands in the shallows; each goes when you come near, and none of it is an enemy; at dusk under the
     great trees the fireflies are out and the owl crosses, and they stop when what hunts is near; the vale's life is
     the vale's own again on the way back */
  const life = await page.evaluate(async () => {
    const { WILD } = await import('/src/render/wildlife.js'), was = G.noDraw, p = G.player, out = {}; G.noDraw = true;
    G.jump('wood-life'); G.run(3, 1 / 30);
    const L = G.life.now, W = L.wilds, herd = W.herds[0], hn = W.herons[0], far = (o) => Math.round(Math.hypot(o.x - p.pos.x, o.z - p.pos.z)), sec = (s) => G.run(Math.round(s * 30), 1 / 30);
    out.there = [G.life.now === G.life.of.deepwood, !p.steep, L.hares.length > 15, L.fish.length > 60, herd.deer.length, herd.mode, hn.mode, W.squirrels.length > 8, W.pigeons.length > 12].join();
    out.deer = herd.deer.map(far); out.heron = far(hn); out.foes = G.foes.length; out.mine = G.foes.filter((f) => /wildlife|woodlife/.test(String(f.id))).length;
    const at = (x, z) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); };
    /* walked at, the herd watches and then runs, and is well off ten seconds on; none of it is an enemy */
    G.hold('forward', true); let n = 0; while (n++ < 600 && herd.mode === 'calm') { at(herd.cx, herd.cz); G.run(1, 1 / 30); } out.watch = Math.min(...herd.deer.map(far));
    while (n++ < 900 && herd.mode !== 'flee') { at(herd.deer[0].x, herd.deer[0].z); G.run(1, 1 / 30); } out.bolt = Math.min(...herd.deer.map(far));
    for (let i = 0; i < 300; i++) { at(herd.deer[0].x, herd.deer[0].z); G.run(1, 1 / 30); } out.ran = Math.min(...herd.deer.map(far)); G.hold('forward', false);
    out.dry = herd.deer.every((d) => d.y > G.Land.waterAt(d.x, d.z)); out.same = G.foes.length === out.foes;
    /* a heron lifts off when you come near, and is up and away eight seconds on (the broad water's, which the herd's run has not put up) */
    const h2 = W.herons[1]; G.go(h2.hx + 9, h2.hz + 11); sec(1); out.lift = h2.mode; sec(8); out.flew = [far(h2) > 30, h2.y - h2.hy > 5].join();
    /* pigeons go up, and a squirrel goes up its tree and keeps it between you */
    const g = W.flights[0]; G.go(g.x + 9, g.z); sec(2); out.pigeons = g.mode + ' ' + (g.birds[0].y - G.Land.heightAt(g.birds[0].x, g.birds[0].z) > 3);
    const sq = W.squirrels[0]; G.go(sq.tx + 6, sq.tz); sec(3); const side = Math.cos(sq.a) * (p.pos.x - sq.tx) + Math.sin(sq.a) * (p.pos.z - sq.tz); out.squirrel = [sq.mode, sq.h > 3, side < 0].join();
    out.sounds = ['lark', 'swallow', 'crow_caw', 'raven_croak', 'woodpecker', 'pigeon_coo', 'pigeon_clap', 'heron_cry', 'squirrel_chit'].filter((s) => !G.sound.has(s)).join();
    /* dusk under the great trees: the fireflies are out and the owl crosses; and when what hunts is near, they stop */
    G.jump('wood-life-dusk'); sec(3); const D = G.life.now.wilds; out.dusk = [D.place, D.glow.visible, D.glowU.uShow.value > 0.2].join();
    n = 0; while (n++ < 600 && !D.owl.on) G.run(1, 1 / 30); out.owl = D.owl.on && n < 450;
    const T = D.T, hunters = T.hunters, reach = WILD.still; T.hunters = [...new Set(G.foes.map((f) => f.type))]; WILD.still = 1e5; sec(3); out.still = [G.still, D.glow.visible].join();
    T.hunters = hunters; WILD.still = reach; sec(9); out.after = [G.still, D.glow.visible].join();
    /* the heron's own jump-in (Session 3513): level on the bank, the heron stood 10 to 14 m off, and still stood five seconds on */
    G.jump('wood-life-heron'); sec(1); { const W2 = G.life.now.wilds, h0 = W2.herons[0], d0 = far(h0); sec(5); out.bank = [!p.steep, d0 >= 10 && d0 <= 14, h0.mode].join(); }
    G.jump('hares'); sec(1); out.vale = [G.life.now === G.life.of.vale, G.life.now.hares.length, G.life.now.birds.geometry.instanceCount, !!(G.life.now.wilds && (G.life.now.wilds.herds.length || G.life.now.wilds.herons.length || G.life.now.wilds.pigeons.length || G.life.now.wilds.owl)) /* none of the wood's: its farms' sheep are its own (Session 3586) */, G.life.of.deepwood.hareMesh.visible].join();
    G.noDraw = was; out.errs = G.errs.length;
    return out;
  });
  t.check('the Deepwood’s wildlife: its jump-in stands level with a herd of four grazing 30 to 50 m ahead and a heron in the shallows; the heron lifts off and is away; walked at, the herd watches, bolts and is 40 m and more off ten seconds on, dry, and no enemy is made of any of it; pigeons go up; a squirrel goes up its tree and round it; every call it makes is a sound the game has; at dusk under the great trees the fireflies are out and the owl crosses inside fifteen seconds, and with a hunter near the wood is still and dark until it has gone; and the vale’s thirty hares and fifty-three birds are the vale’s again',
    life.there === 'true,true,true,true,4,calm,stand,true,true' && life.deer.every((d) => d >= 30 && d <= 50) && life.heron >= 25 && life.heron <= 45 && life.mine === 0 && life.lift === 'fly' && life.flew === 'true,true'
    && life.watch <= 34 && life.bolt <= 20 && life.ran >= 40 && life.dry && life.same && life.pigeons === 'up true' && life.squirrel === 'up,true,true' && life.sounds === '' && life.dusk === 'deep,true,true' && life.owl === true
    && life.still === '1,false' && life.after === '0,true' && life.bank === 'true,true,stand' && life.vale === 'true,30,53,false,false' && life.errs === 0, JSON.stringify(life));

  /* the lesser gate (Session 3437; world/gate2.js, world/gate2ruin.js): the second dungeon, under the Greenmeadow in the
     Deepwood. Its jump-in stands on the path; the door in the rings is walked to and takes you in, onto floor; nine
     stand in it on its floors, three of them the kinds beaten once; its three chests are there; the way on from the
     court is shut while the gargoyle lives and open when it has fallen; and the other three jump-ins stand on floor */
  const gate2 = await page.evaluate(async () => {
    const { GATE2 } = await import('/src/world/gate2.js'), { RUIN } = await import('/src/world/gate2ruin.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.gate2; G.noDraw = true;
    const floor = () => G.zone === 'gate2' && Z.ground(p.pos.x, p.pos.z) < 40 && Math.abs(p.pos.y - Z.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5)) < 0.3;
    const west = (secs) => { G.cam.yaw = Math.PI / 2; G.hold('forward', true); G.run(secs * 60, 1 / 60); G.hold('forward', false); return +p.pos.x.toFixed(0); };
    G.jump('gate2'); G.run(3, 1 / 30); out.path = [G.zone, G.region, !p.steep].join();
    let n = 0; G.hold('forward', true); while (n++ < 2400 && !(G.prompt && G.prompt.label === 'Enter the lesser gate')) { G.cam.yaw = Math.atan2(-(RUIN.x - p.pos.x), -(RUIN.z - 12 - p.pos.z)); G.run(1, 1 / 60); } G.hold('forward', false);
    out.door = G.prompt ? G.prompt.label : '-'; G.tap('interact'); G.run(150, 1 / 30); out.inside = floor();
    const mine = G.foes.filter((f) => f.zone === 'gate2'); out.foes = mine.length + ' ' + mine.filter((f) => f.unique).map((f) => f.type).sort().join(); out.stood = mine.every((f) => Z.ground(f.pos.x, f.pos.z) < 40);
    out.chests = G.chests.filter((c) => c.zone === 'gate2').length;
    const g = mine.find((f) => f.id === GATE2.ids.gargoyle); p.pos.set(-16, GATE2.court.y, GATE2.court.z); G.run(2, 1 / 60); out.shut = west(3) > -21;
    g.onDie(p, 0, 0); G.run(30, 1 / 60); out.open = west(3) < -23 && G.S.w.dead[GATE2.ids.gargoyle] === true;
    out.jumps = ['gate2-in', 'gate2-guardian', 'gate2-boss'].map((id) => { G.jump(id); G.run(3, 1 / 30); return floor(); }).join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the lesser gate: its jump-in stands on the path in the Deepwood, the door in the rings is walked to and takes you in onto its floor; nine stand on its floors, three of them beaten once; its five chests are there; the way on from the court is shut while the gargoyle lives and open when it falls; and its other three jump-ins stand on floor',
    gate2.path === 'deepwood,deepwood,true' && gate2.door === 'Enter the lesser gate' && gate2.inside && gate2.foes === '9 gargoyle,sentinel,warden' && gate2.stood && gate2.chests === 5 /* two lesser boxes more, Session 3444 */ && gate2.shut && gate2.open && gate2.jumps === 'true,true,true' && gate2.errs === 0, JSON.stringify(gate2));

  /* the Warden in the last room of the lesser gate (Session 3934): an empty suit until one is by him; he is held inside its walls, and one who
     steps back into the doorway is fought there, one who goes back into the passage has him stand beside the doorway out of their sight, no better than they left him (Session 3971), and only half a minute of it has him go home and be whole, and come again when one is back in the room; his leap has all its height there, and a view locked on him keeps both of you in it all the way up and down (Session 3949); beaten, he is on the world's row and the slab over
     the way on is gone. And the fire elemental he took it from stands at its kiln off the Deepwood's road, looks at nobody on the road, and
     beaten its kiln goes out */
  const keeper = await page.evaluate(async () => {
    const { LEAP } = await import('/src/actors/wardenwind.js'), { inForge } = await import('/src/world/gate2.js'), was = G.noDraw, out = {}, p = G.player, e0 = G.errs.length; G.noDraw = true;
    G.jump('act-keeper'); G.run(20, 1 / 30); const f = G.foes.find((x) => x.id === 'gate2:warden'), hp = p.hpMax; out.waits = [f.ai, f.stance.near < 0.05].join();
    G.go(-30, 7.5, Math.PI); G.run(30, 1 / 30); out.woke = f.ai; p.hp = p.hpMax = 1e6; f.act = null; f.mode = 'move'; p.target = f; G.run(30, 1 / 60); f.act = null; f.begin(LEAP, p, f.dist(p)); let top = -9, kept = true, seen = 0, up = 0; const v = new THREE.Vector3(), in_ = (o) => { v.set(o.pos.x, o.pos.y + 1.5, o.pos.z).project(G.cam.c); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1.03 && v.z < 1; }; for (let i = 0; i < 300; i++) { G.step(1 / 60); top = Math.max(top, f.pos.y); kept = kept && inForge(f.pos.x, f.pos.z, f.radius); if (f.aloft) { up++; if (f.rig.root.visible && in_(f) && in_(p) && p.target === f) seen++; } } out.leap = Math.round(top + 9); out.seen = up > 60 && seen > up * 0.95; p.target = null; 
    f.hp = 200; for (let i = 0; i < 1800; i++) { p.pos.set(-30, -9, i < 240 ? -6.5 : -9); G.step(1 / 30); if (i === 239) out.near = f.ai; if (i === 840) out.aside = [f.ai, f.hp === 200, G.Zones.gate2.sight(f.pos.x, f.pos.y + 2, f.pos.z, p.pos.x, p.pos.y + 1.4, p.pos.z)].join(); kept = kept && inForge(f.pos.x, f.pos.z, f.radius); } out.kept = kept; out.whole = [f.ai, f.hp === f.hpMax]; G.go(-30, 7.5, Math.PI); G.run(30, 1 / 30); out.whole = [...out.whole, f.ai].join(); p.hpMax = hp; p.hp = hp;
    G.go(-30, 24, Math.PI); f.onDie(p, 0, 0); G.run(200, 1 / 30); out.down = G.S.w.dead['gate2:warden'] === true; G.go(-30, 29, Math.PI); G.hold('forward', true); G.run(60, 1 / 30); G.hold('forward', false); out.on = p.pos.z > 36;
    { G.go(-36, 31.8, -0.4); p.pos.y = -9; p.target = null; G.cam.snap(p); let last = null; out.eye = 0; G.hold('right', true); for (let i = 0; i < 200; i++) { G.cam.yaw = -0.4; G.cam.pitch = -0.12; G.step(1 / 60); const e = G.cam.at.clone().sub(G.cam.pos).normalize(); if (last && i > 5) out.eye = Math.max(out.eye, last.angleTo(e) * 57.3); last = e; } G.hold('right', false); out.eye = +out.eye.toFixed(2); }
    G.jump('kiln'); G.run(200, 1 / 30); const k = G.foes.find((x) => x.id === 'kiln:0'), lit = () => G.fx.fires.filter((q) => q.zone === 'deepwood').length, n = lit(); out.kiln = [k.type, k.ai, k.dist(p) > 80].join(); k.onDie(p, 0, 0); G.run(120, 1 / 30); out.cold = n - lit();
    G.noDraw = was; out.errs = G.errs.length - e0; return out;
  });
  t.check('the Warden keeps the lesser gate’s last room: empty until you are by him, his whole leap under its flue and in the view of one locked on him, never out of it, fighting on with one who steps back into the doorway, waiting out of sight for one in the passage and whole again only after half a minute of it, and the way on open when he falls; the view held still along its wall does not turn as you pass the doorway (Session 3971); and the fire elemental stands at its kiln, lets the road alone, and its fire goes out with it',
    keeper.waits === 'idle,true' && keeper.woke === 'fight' && keeper.leap === 10 && keeper.seen && keeper.kept && keeper.near === 'fight' && keeper.aside === 'fight,true,false' && keeper.whole === 'return,true,fight' && keeper.down && keeper.on && keeper.eye < 0.3 && keeper.kiln === 'ember,idle,true' && keeper.cold === 3 && !keeper.errs, JSON.stringify(keeper));

  /* La Porte Grise (Session 3484; world/portegrise.js): the Crown's post where the Deepwood road leaves for Ironhaven,
     its gate shut. Its jump-in stands level on the road; the road walked north ends at the portcullis, and a line says
     the gate is shut; the stone stair and the timber one are walked to the east tower's top, where the chest stands
     12.5 m up; eight soldiers keep it, who drill by day and warm their hands by night; its six braziers burn only from
     dusk; and every floor of the post lies south of where the north edge's wind begins (`GRISE.band`) */
  const grise = await page.evaluate(async () => {
    const P = await import('/src/world/portegrise.js'), { edgeWind } = await import('/src/world/regions.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.deepwood, B = P.GRISE.level; G.noDraw = true;
    const notes = [], hear = (s) => notes.push(s); G.on('note', hear);
    const loc = () => { const dx = p.pos.x - P.GRISE.x, dz = p.pos.z - P.GRISE.z, c = Math.cos(P.GRISE.yaw), s = Math.sin(P.GRISE.yaw); return [dx * c - dz * s, dx * s + dz * c, p.pos.y - B]; };
    const put = (lx, lz) => { const [x, z] = P.at(lx, lz); p.pos.set(x, Z.groundAt(x, z, B + 1), z); p.vel.set(0, 0, 0); };
    const to = (lx, lz, secs = 10) => { const [x, z] = P.at(lx, lz); G.hold('forward', true); for (let n = 0; n < secs * 60 && Math.hypot(x - p.pos.x, z - p.pos.z) > 0.35; n++) { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.step(1 / 60); } G.hold('forward', false); G.run(6, 1 / 60); return loc(); };
    const mine = (f) => f.zone === 'deepwood' && Math.hypot(f.x - P.GRISE.x, f.z - P.GRISE.z) < 70;
    G.jump('porte-grise'); G.run(3, 1 / 30); out.road = [G.zone, !p.steep, Math.round(loc()[1])].join();
    out.day = [G.fx.fires.filter(mine).length, G.grise.length, G.grise.filter((s) => s.pose === 'drill').length].join();
    put(0, 14); out.gate = +to(0, -6, 6)[1].toFixed(1); out.said = notes.includes(P.SHUT);
    put(15.5, 2.5); to(30.3, 2.5); to(30.3, -0.4); to(25.2, -0.4); to(25.2, 0.85); to(13.6, 0.85); { const q = to(10, -0.5); out.top = [Math.hypot(q[0] - 10, q[1] + 0.5) < 0.6, +q[2].toFixed(1)].join(); }
    const c = G.chests.find((q) => q.def.id === 'dw-grise'); out.chest = c ? +(c.group.position.y - B).toFixed(1) : -1;
    let north = 1e9; for (const f of Z.floors) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * f.hx, lz = b * f.hz, x = f.x + lx * f.c + lz * f.s, z = f.z - lx * f.s + lz * f.c; if (Math.hypot(f.x - P.GRISE.x, f.z - P.GRISE.z) < 60) north = Math.min(north, z); }
    const w = { x: 0, z: 0 }; out.clear = north - P.GRISE.band > 4 && edgeWind(...P.at(-46, -2), w) === 0 && edgeWind(...P.at(0, 4), w) === 0;
    G.jump('porte-grise-dusk'); G.run(8, 1 / 30); out.dusk = [G.zone, !p.steep, G.fx.fires.filter(mine).length, G.grise.filter((s) => s.pose === 'warm').length].join();
    G.off && G.off('note', hear); G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('La Porte Grise: its jump-in stands level on the road 72 m south of the gate; the road walked north ends at the portcullis and a line says the gate is shut; the two stairs are walked to the east tower’s top, 12.5 m up, where the chest is; eight soldiers keep it, three drilling by day and four at the braziers by night; its six braziers burn only from dusk; and all of it lies south of the north edge’s wind',
    grise.road === 'deepwood,true,72' && grise.day === '0,8,3' && grise.gate > 2.6 && grise.gate < 3.3 && grise.said && grise.top === 'true,12.5' && grise.chest === 12.5 && grise.clear && grise.dusk === 'deepwood,true,6,4' && grise.errs === 0, JSON.stringify(grise));

  /* the Old Gate's great hall (Session 3446; world/oldgate.js): its three jump-ins stand on the ledge, on the hung bridge
     and on the floor; the dead of the way through stand where the way passes, and this file's own dead and chests are
     there; a step off the ledge is a fall to the floor that kills; the short way is no floor until it is let down; the
     vault's door holds until it is picked */
  const oldgate = await page.evaluate(async () => {
    const { OLDGATE, GATE_FOES, GATE_CHESTS, gateRoom, syncOldGate } = await import('/src/world/oldgate.js'), { setFlag } = await import('/src/game/state.js'), was = G.noDraw, p = G.player, out = {}, Z = G.Zones.gate; G.noDraw = true;
    const walk = (yaw, secs) => { G.cam.yaw = yaw; G.hold('forward', true); G.run(secs * 60, 1 / 60); G.hold('forward', false); };
    const at = () => [G.zone, gateRoom(p.pos.x, p.pos.z), Math.round(p.pos.y)].join();
    G.jump('gate-ledge'); G.run(3, 1 / 30); out.ledge = at();
    out.way = ['hall:2', 'hall:3', 'hall:4', 'hall:5', 'hall:6', 'hall:7', 'hall:8', 'wraith:0', 'wraith:1'].map((id) => { const f = G.foes.find((q) => q.id === id); return f ? Math.round(f.pos.y) : 'gone'; }).join();
    out.foes = GATE_FOES.filter((r) => G.foes.some((q) => q.id === r.id) && gateRoom(r.x, r.z) && Math.abs(Z.ground(r.x, r.z) - r.y) < 0.01).length + ' of ' + GATE_FOES.length;
    out.chests = GATE_CHESTS.filter((r) => G.chests.some((c) => c.def.id === r.id && c.zone === 'gate') && gateRoom(r.x, r.z)).length + ' of ' + GATE_CHESTS.length;
    G.foes.length = 0; G.go(-9, -69, 0); G.run(2, 1 / 60); walk(0, 5); out.fell = at() + ',' + (p.hp <= 0);
    G.jump('gate-bridge'); G.run(3, 1 / 30); out.bridge = at();
    out.deck0 = Z.groundAt(0, -132, 0) < -40; setFlag(OLDGATE.flags.bridge); syncOldGate(false); out.deck1 = Math.round(Z.groundAt(0, -132, 0));
    G.jump('gate-floor'); G.run(3, 1 / 30); out.floor = at(); G.foes.length = 0;
    G.go(-49, OLDGATE.vaultDoor.z, Math.PI / 2); G.run(2, 1 / 60); walk(Math.PI / 2, 3); out.locked = p.pos.x > OLDGATE.vaultDoor.x; setFlag(OLDGATE.flags.vault); syncOldGate(false); walk(Math.PI / 2, 3); out.picked = gateRoom(p.pos.x, p.pos.z);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the Old Gate’s great hall: the three jump-ins stand on the ledge, on the hung bridge 25 m over it and on the floor 46 m under it; the dead and the Wraiths of the way through stand where it goes, down to the floor and up again; this file’s own dead and chests are there; a step off the ledge is a fall that kills; the short way is a floor once it is let down; the vault’s door holds until it is picked',
    oldgate.ledge === 'gate,ledge,0' && oldgate.way === '-16,-46,-31,12,26,26,0,-46,12' /* the spire's stands with the tower's since Session 3529 */ && /^(\d+) of \1$/.test(oldgate.foes) /* every row of GATE_FOES, however many */ && /^(\d+) of \1$/.test(oldgate.chests) /* every chest of GATE_CHESTS, however many (a place built in the hall adds one: Session 3521) */ && oldgate.fell === 'gate,hall,-46,true' && oldgate.bridge === 'gate,hall,25'
    && oldgate.deck0 && oldgate.deck1 === -5 && oldgate.floor === 'gate,hall,-46' && oldgate.locked && oldgate.picked === 'vault' && oldgate.errs === 0, JSON.stringify(oldgate));

  /* the gods' shrine (Session 3454; actors/gargoyle.js): its steps are walked up with no jump, a plinth is read as a
     line on the page, and the gargoyle on its gate sleeps through the visit */
  const gods = await page.evaluate(() => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true; G.jump('gods-shrine'); G.run(40, dt);
    const f = G.foes.find((x) => x.id === 'gargoyle:0'), out = { from: +(p.pos.y - 21.75).toFixed(1) }; let air = 0;
    G.cam.yaw = 0; G.hold('forward', true); for (let k = 0; k < 420 && p.pos.z > -138; k++) { G.run(1, dt); if (!p.grounded) air++; } G.hold('forward', false); out.top = +(p.pos.y - 21.75).toFixed(2); out.air = air;
    out.read = [[-11.8, -1.4, 0.35], [0, -6, 0]].map(([x, z, yaw]) => { G.go(852 + x + Math.sin(yaw) * 2.1, -148 + z + Math.cos(yaw) * 2.1); p.pos.y = 21.75; G.run(80, dt); const l = G.prompt && (G.prompt.label || G.prompt); G.tap('interact'); G.run(6, dt); const n = [...document.querySelectorAll('.note')].pop(); return l + ': ' + (n && n.textContent); }).join(' | ');
    out.asleep = f && f.gg.state; G.noDraw = was; return out;
  });
  t.check('the gods’ shrine: from the foot of its steps the top is walked to with no jump, the Sea’s plinth and the bare one are each read, and the gargoyle sleeps through it',
    gods.from < -2 && gods.top === 0 && gods.air === 0 && gods.read === 'Read the plaque: A statue of An Mhuir, the Sea, god of tides, ships and whales. | Read the plaque: There is no statue here. The plaque has been defaced.' && gods.asleep === 'stone', JSON.stringify(gods));

  /* water at a height (Session 3355; Actor.physics asks `waterAt`): the pool under the Deepwood's fall lies 45 m up, and
     is waded at its edge and swum in its middle as the vale's river is; a long fall into its deep end costs nothing */
  const pool = await page.evaluate(async () => {
    const Land = await import('/src/world/land.js'), p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('pool'); G.run(30, dt); const out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep, level: Land.waterAt(250, -24) };
    G.go(250, -14, 0); p.vel.set(0, 0, 0); G.cam.yaw = 0; G.run(20, dt); out.afloat = p.afloat; out.y = +p.pos.y.toFixed(2);
    G.hold('forward', true); G.run(30, dt); const z = p.pos.z; let lie = 0; for (let k = 0; k < 60; k++) { G.run(1, dt); if (p.st.mode === 'swim') lie++; } G.hold('forward', false); out.pace = +(z - p.pos.z).toFixed(1); out.lie = lie;
    G.go(250, -24, 0); G.run(5, dt); p.pos.y = out.level + 30; p.grounded = false; p.vel.set(0, 0, 0); p.airT = 0; const hp = p.hp; for (let k = 0; k < 600 && !p.grounded; k++) G.run(1, dt); G.run(5, dt); out.hurt = Math.round(hp - p.hp);
    const h = Land.region().heard; out.heard = [h(250, -20), h(800, 382)].map((o) => +o.falls.toFixed(1) + ':' + +o.river.toFixed(1)).join(' ');
    /* the camera keeps clear of a face that runs beside it (Session 3408): on the beach under the gorge's wall, where the
       jump-in first stood, the lens was 0.1 m off the rock. What is clear to each side of it, and where it would stand
       without the step aside */
    const { Zones } = await import('/src/world/collide.js'), c = G.cam, zone = Zones[p.zone];
    G.go(255.5, -2.5, 0.35); p.vel.set(0, 0, 0); c.init = false; for (let k = 0; k < 70; k++) { c.yaw = 0.35; c.pitch = 0.2; G.run(1, dt); }
    const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw), side = (x, z) => Math.min(zone.ray(x, c.pos.y, z, rx, 0, rz, 1, 0.05), zone.ray(x, c.pos.y, z, -rx, 0, -rz, 1, 0.05));
    out.cam = +side(c.pos.x + rx * c.shy, c.pos.z + rz * c.shy).toFixed(2) + ' ' + +side(c.pos.x, c.pos.z).toFixed(2);
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  const camSide = String(pool.cam).split(' ').map(Number);
  t.check('the pool under the Deepwood’s fall, 45 m up: its beach is dry, its middle is swum at 2.6 m/s, a thirty-metre fall into its deep end costs nothing, and the fall is heard there and not on the road; under the gorge’s wall the camera stands 0.35 m or more clear of the rock beside it, where its arm alone left it under 0.2',
    pool.zone === 'deepwood' && pool.dry && pool.level === 45 && pool.afloat && pool.y === 43.75 && pool.pace === 2.6 && pool.lie === 60 && pool.hurt === 0 && pool.heard === '1:0.5 0:0' && camSide[0] < 0.2 && camSide[1] >= 0.35 && pool.errs === 0, JSON.stringify(pool));

  /* a lock on a chest (2.3; Session 3398): the jump hangs one on the loft's chest. It is offered as his word, the page
     opens with the picks in the pack, a pick snapped there is gone from the pack and the chest stays shut, put down it
     is still locked; laid at its angle it opens, spends nothing, the chest gives up what it holds and the lock is
     remembered open. With no pick the page comes and nothing turns */
  const locked = await page.evaluate(async () => {
    const P = G.Panels, St = await import('/src/game/state.js'), Pl = await import('/src/game/play.js'), dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    G.jump('locked'); G.run(90, dt); const c = G.chests.find((x) => x.def.id === 'ruin'), errs = G.errs.length;
    out.label = G.prompt && G.prompt.label; out.tier = Pl.lockOf(c.def); out.had = St.count('lockpick');
    const lay = (to) => { const st = P.lock; let n = 0; while (Math.abs(st.a - to) > 0.7 && n++ < 400) { const d = to > st.a ? 'right' : 'left'; G.hold(d, true); G.run(1, dt); G.hold(d, false); } };
    const go = async (off, secs) => { G.run(90, dt); G.tap('interact'); G.run(3, dt); if (P.current !== 'lock') return 'no page'; const st = P.lock, n = st.picks; lay(st.s > 0 ? st.s - off : st.s + off); G.hold('interact', true); G.run(Math.round(secs * 60), dt); G.hold('interact', false); if (P.current === 'lock' && !st.open) P.close(); G.run(50, dt); await 0; return [n, St.count('lockpick'), c.open, !!St.S.w.flags['picked:chest:ruin'], P.current, G.paused].join(); };
    out.forced = await go(50, 1.6); out.still = G.prompt && G.prompt.label;
    St.take('lockpick', St.count('lockpick')); out.none = await go(0, 1); St.give('lockpick', 2, true);
    out.opened = await go(0, 1); G.run(120, dt); G.Drops.gather(); out.got = St.count('strongbox'); out.after = Pl.lockOf(c.def) + ':' + (G.prompt ? G.prompt.label : '');
    out.sold = (await import('/src/game/quests.js')).SHOPS.barnaby.includes('lockpick'); out.errs = G.errs.length - errs; G.noDraw = was; return out;
  });
  t.check('a locked chest: it is offered as “Pick the lock”, a pick snapped on its page is gone from the pack and the chest stays shut, with no pick nothing turns, and at its angle it opens for nothing, gives up what it holds and stays open',
    locked.label === 'Pick the lock' && locked.tier === 2 && locked.had === 5 && locked.forced === '5,4,false,false,,false' && locked.still === 'Pick the lock'
    && locked.none === '0,0,false,false,,false' && locked.opened === '2,2,true,true,,false' && locked.got === 1 && locked.after === '0:' && locked.sold && locked.errs === 0, JSON.stringify(locked));

  /* a mimic in the world (Session 3435; game/mimics.js): an extra chest in a cave or the nave, never one of the game's.
     Which places hold one is rolled off the world's number and is one or two of them, the same each time it is asked;
     the jump's world puts it in the wolves' den. Asleep it is offered as a chest is and harms nobody who stands beside
     it; opened it wakes where it stood; beaten it throws what it held and the world's row remembers it by place, so
     it is not there when everyone is back at their posts. The game's own chests are as many as they were */
  const lairs = await page.evaluate(async () => {
    const Mi = await import('/src/game/mimics.js'), St = await import('/src/game/state.js'), Fo = await import('/src/actors/foes.js'), dt = 1 / 60, was = G.noDraw, out = {}; G.noDraw = true;
    const all = Mi.HAUNTS.map((h) => h.id); let ok = true, ones = 0; for (let s = 0; s < 400; s++) { const m = Mi.mimicsIn(s); if (m.length < 1 || m.length > 2 || m.join() !== Mi.mimicsIn(s).join() || !m.every((id) => all.includes(id))) ok = false; if (m.length === 1) ones++; }
    out.roll = ok && ones > 120 && ones < 280; out.places = all.length;
    G.jump('mimic-wild'); G.run(120, dt); const errs = G.errs.length, p = G.player, n = G.chests.length, f = G.foes.find((x) => x.id === 'mimic:den'), den = G.chests.find((c) => c.def.id === 'den');
    out.world = Mi.mimicsIn(St.S.w.seed).join(); out.level = !p.steep; out.both = [f.lair, den.def].map((c) => Math.round(Math.hypot(c.x - p.pos.x, c.z - p.pos.z))).join();
    const before = (c) => G.go(c.x - Math.sin(c.yaw) * 1.3, c.z - Math.cos(c.yaw) * 1.3, c.yaw + Math.PI);
    before(f.lair); const hp = p.hp; G.run(900, dt); out.asleep = f.mm.asleep && p.hp === hp && !G.boss && G.foes.every((x) => x.ai !== 'fight'); out.offer = G.prompt && G.prompt.type + ':' + G.prompt.label;
    G.tap('interact'); G.run(20, dt); out.woke = !f.mm.asleep && f.zone === 'vale' && G.boss === f && !f.lair.g.visible;
    f.hp = 0; f.onDie(p, 0, 0); G.run(120, dt); out.lying = St.S.w.drops.length > 3 && St.S.w.drops.every((d) => d.zone === 'vale' && Math.hypot(d.x - f.pos.x, d.z - f.pos.z) < 6); G.Drops.gather(); out.left = St.S.w.drops.length;
    out.kept = St.S.w.dead['mimic:den'] === true; Fo.spawnFoes(); before(f.lair || Mi.hauntOf('den').at()); G.run(90, dt); out.gone = !G.foes.some((x) => x.id === 'mimic:den') && !G.prompt;
    out.chests = G.chests.length === n; out.errs = G.errs.length - errs; G.noDraw = was; return out;
  });
  t.check('a mimic in the world: one or two of its places hold one, by the world’s number; in the jump’s world it is in the wolves’ den, five metres from you as the den’s own chest is; it is offered as a chest and harms nobody who only stands by it; opened it wakes; beaten it throws what it held where it can be picked up, the world remembers it and it does not come back; and the game’s chests are as many as before',
    lairs.roll && lairs.places >= 4 && lairs.world === 'den' && lairs.level && lairs.both === '5,5' && lairs.asleep && lairs.offer === 'lair:Open the chest' && lairs.woke && lairs.lying && lairs.left === 0 && lairs.kept && lairs.gone && lairs.chests && lairs.errs === 0, JSON.stringify(lairs));
  /* the cave behind that fall (Session 3387): a pocket under the land (a pit with a `top`), so the rules it leans on are
     checked from both sides: one in the pool swims in through the mouth and walks to the chest, and is held by the
     cave's walls and roof; one on the shelf thirty metres over it stands on the land as before */
  const cave = await page.evaluate(async () => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('falls-cave'); G.run(30, dt); const out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep };
    const to = (tx, tz, max) => { for (let i = 0; i < max && Math.hypot(tx - p.pos.x, tz - p.pos.z) > 0.5; i++) { p.yaw = G.cam.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); G.hold('forward', true); G.run(1, dt); } G.hold('forward', false); };
    G.go(250, -24, 0); G.run(10, dt); to(250, -29.5, 400); out.swum = +p.pos.y.toFixed(2) + ':' + (p.pos.z < -29);
    to(250, -31, 400); to(248.6, -33.2, 400); to(246, -33.7, 400); to(244.4, -33.7, 300); G.run(80, dt);
    out.floor = +p.pos.y.toFixed(2); out.prompt = !!(G.prompt && G.prompt.type === 'chest' && G.prompt.c.def.id === 'dw-cave'); out.kind = G.chests.find((c) => c.def.id === 'dw-cave').def.kind;
    let top = 0; for (const yaw of [0, Math.PI / 2, Math.PI]) { p.yaw = G.cam.yaw = yaw; G.hold('forward', true); G.tap('jump'); for (let k = 0; k < 90; k++) { G.run(1, dt); top = Math.max(top, p.pos.y); } G.hold('forward', false); }
    out.held = top < 48 && Math.abs(p.pos.y - out.floor) < 0.05 && p.pos.x > 242 && p.pos.x < 247 && p.pos.z > -35.6 && p.pos.z < -31.5;
    G.go(248, -33, 0); G.run(10, dt); const shelf = p.pos.y; for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { p.yaw = G.cam.yaw = yaw; G.hold('forward', true); G.run(25, dt); G.hold('forward', false); }
    out.shelf = Math.abs(shelf - 75) < 0.3 && Math.abs(p.pos.y - 75) < 0.5;
    /* and walked off the shelf's edge, thirty metres into the pool, which is deep enough there to break the fall */
    G.go(253, -31, Math.PI); G.run(10, dt); p.hp = p.hpMax; p.yaw = G.cam.yaw = Math.PI; G.hold('forward', true); let air = 0; for (let k = 0; k < 900 && !(air > 20 && p.grounded); k++) { G.run(1, dt); if (!p.grounded) air++; } G.hold('forward', false); G.run(10, dt);
    out.dive = [air > 60, Math.round(p.hpMax - p.hp), +p.pos.y.toFixed(2), !p.dead].join();
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the cave behind the Deepwood’s fall: its beach is dry, the mouth is swum through, the floor comes up dry to a chest that is not a plain one, its walls and roof hold a jumper, the shelf over it is stood on as before, and a walk off the shelf’s edge is a fall into deep water that costs nothing',
    cave.zone === 'deepwood' && cave.dry && cave.swum === '43.75:true' && cave.floor === 45.45 && cave.prompt && cave.kind !== 'plain' /* (as the line says: a cloak made it a gilt one; Session 3640) */ && cave.held && cave.shelf && cave.dive === 'true,0,43.75,true' && cave.errs === 0, JSON.stringify(cave));

  /* Droichead's bridge and the climb to the shelf behind the fall (Session 3393; world/droichead.js, world/climb.js),
     by the game's own inputs: the bridge walked dry from bank to bank and jumped off; the climb's first
     two pulls, its gap cleared at a sprint and missed at a run, and its last ledges walked onto the shelf */
  const d93 = await page.evaluate(async () => {
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true; const out = {};
    const face = (tx, tz) => { p.yaw = G.cam.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); };
    const to = (tx, tz, max = 600, tol = 0.3) => { G.hold('forward', true); for (let i = 0; i < max && Math.hypot(tx - p.pos.x, tz - p.pos.z) > tol; i++) { face(tx, tz); G.run(1, dt); } G.hold('forward', false); G.run(6, dt); };
    const { bridgeAt } = await import('/src/world/droichead.js');
    G.jump('droichead'); G.run(30, dt); const b = bridgeAt(), mid = b.at(0, 0), far = b.at(b.hl + 5, 0), arch = b.at(b.mid, 0);
    out.stand = G.zone + ':' + (p.grounded && !p.steep);
    /* built again in Session 3425: 128 m and level, eleven metres over water too deep to wade. Walked to its middle, where the
       parapet holds a walker and a jump clears it into the river, unhurt and afloat; and walked from end to end */
    to(mid[0], mid[1], 2400); out.deck = +(p.pos.y - b.level).toFixed(1);
    { const side = b.at(0, 14), off = () => { const dx = p.pos.x - b.x, dz = p.pos.z - b.z; return -dx * b.az + dz * b.ax; }; to(side[0], side[1], 150); out.held = off() < 3.2 && p.grounded;
      G.hold('forward', true); for (let k = 0; k < 500 && !p.afloat; k++) { face(side[0], side[1]); if (k % 25 === 0 && p.grounded) G.tap('jump'); G.run(1, dt); } G.hold('forward', false); G.run(30, dt); out.under = p.afloat && off() > 3.5 && p.hp === p.hpMax; }
    let wide = 0; for (let lx = -b.hl; lx <= b.hl; lx += 1) { const q = b.at(lx, 20); if (G.Land.heightAt(q[0], q[1]) < b.level - 1.3) wide++; } out.roofed = wide;
    G.jump('droichead'); G.run(30, dt); to(far[0], far[1], 4000); out.over = Math.hypot(far[0] - p.pos.x, far[1] - p.pos.z) < 0.6 && p.wet === 0 && p.hp === p.hpMax;
    G.jump('shelf-climb'); G.run(30, dt); out.foot = G.zone + ':' + (p.grounded && !p.steep && p.wet < 0.05) + ':' + (!G.S.c.leap && !G.S.c.glide && !G.S.c.swift);
    const Z = G.Zones.deepwood, i0 = Z.floors.findIndex((f) => Math.abs(f.y - 46.4) < 0.01 && Math.abs(f.x - 261.3) < 1), F = (i) => Z.floors[i0 + i];
    const ends = (f) => { const c = [f.x + (250 - f.x) * 0.01, f.z + (-18 - f.z) * 0.01]; return [[c[0] - f.c * f.hx, c[1] + f.s * f.hx], [c[0] + f.c * f.hx, c[1] - f.s * f.hx]]; }, d2 = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]), mix = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
    let pulls = 0; G.on('mantled', () => pulls++);
    // onto the first ledge from before it, then the pull onto the second
    { const a = F(0), front = [a.x + (250 - a.x) * 0.09, a.z + (-18 - a.z) * 0.09]; to(front[0], front[1], 600, 0.15); G.hold('forward', true); face(a.x, a.z); G.run(3, dt); G.tap('jump'); for (let k = 0; k < 90 && !(p.grounded && Math.abs(p.pos.y - a.y) < 0.05); k++) { face(a.x, a.z); G.run(1, dt); } G.hold('forward', false); G.run(8, dt);
      const bb = F(1), ea = ends(a).sort((u, v) => d2(u, [bb.x, bb.z]) - d2(v, [bb.x, bb.z]))[0], st = mix(ea, [a.x, a.z], 0.42 / a.hx); to(st[0], st[1], 300, 0.12);
      G.hold('forward', true); face(bb.x, bb.z); G.run(2, dt); G.tap('jump'); for (let k = 0; k < 150 && !(p.grounded && p.mode === 'move' && Math.abs(p.pos.y - bb.y) < 0.05); k++) { face(bb.x, bb.z); G.run(1, dt); } G.hold('forward', false); G.run(8, dt);
      out.low = +(p.pos.y - 45).toFixed(1) + ':' + pulls; }
    // the gap: from the far end of the run, at a sprint and then at a run
    { const a = F(14), bb = F(15); let [o, e] = ends(a); if (d2(o, [bb.x, bb.z]) < d2(e, [bb.x, bb.z])) [o, e] = [e, o]; let [n, f] = ends(bb); if (d2(f, e) < d2(n, e)) [n, f] = [f, n];
      out.gap = +d2(e, n).toFixed(1);
      const leap = (sprint) => { const s = mix(o, e, 0.08), aim = mix(n, f, 0.4); p.pos.set(s[0], a.y, s[1]); p.vel.set(0, 0, 0); p.grounded = true; p.mode = 'move'; p.stam = p.stamMax; face(aim[0], aim[1]); G.run(10, dt);
        G.hold('forward', true); if (sprint) G.hold('sprint', true); for (let k = 0; k < 200 && p.grounded && ((e[0] - p.pos.x) * (e[0] - o[0]) + (e[1] - p.pos.z) * (e[1] - o[1])) / d2(o, e) > 0.3; k++) { face(aim[0], aim[1]); G.run(1, dt); }
        G.tap('jump'); for (let k = 0; k < 200 && !(p.grounded && p.mode === 'move' && k > 5); k++) { face(aim[0], aim[1]); G.run(1, dt); } G.hold('forward', false); G.hold('sprint', false); G.run(8, dt);
        return Math.abs(p.pos.y - bb.y) < 0.05 ? 'over' : p.pos.y < a.y - 2 && p.hp === p.hpMax ? 'caught below' : 'hurt'; };
      out.sprint = leap(true); out.run = leap(false); }
    // from the corner ledge along the back wall, over the doorstep and onto the shelf, to its chest
    { const c = F(22); p.pos.set(c.x, c.y, c.z); p.vel.set(0, 0, 0); p.grounded = true; p.mode = 'move'; G.run(10, dt);
      for (const i of [23, 24, 25]) to(F(i).x, F(i).z + 0.12, 300, 0.2); to(253.6, -28.9, 300); out.step = +(p.pos.y - 75).toFixed(2); to(253.4, -31.5, 300); to(247.6, -32.2, 400, 0.4); G.run(80, dt);
      out.shelf = (Math.abs(p.pos.y - 75) < 0.3) + ':' + !!(G.prompt && G.prompt.type === 'chest' && G.prompt.c.def.id === 'dw-falls'); }
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('Droichead’s bridge is walked over dry from end to end, eleven metres over An Dearg at its middle, where its parapet holds a walker and a jump over it is a fall into the river that costs nothing; beside it the river is over a swimmer’s depth for seventy metres and more; the climb’s foot is level and dry with no power on, its first two ledges are taken by their edges, its gap is cleared at a sprint and a run at it lands unhurt on the pass below, and its last ledges are walked along the back wall onto the shelf and its chest',
    d93.stand === 'deepwood:true' && d93.deck > 11.4 && d93.deck < 11.9 && d93.held && d93.over && d93.under && d93.roofed >= 70 && d93.foot === 'deepwood:true:true' && d93.low === '3.4:2' && d93.gap > 4.5 && d93.gap < 4.9
    && d93.sprint === 'over' && d93.run === 'caught below' && d93.step === 0.25 && d93.shelf === 'true:true' && d93.errs === 0, JSON.stringify(d93));

  /* the broad water (Session 3386; world/mere.js): An Dearg ninety metres across, swum; a stack in it that nothing swims
     up, a chest on its crown; a shelf on the far bank with the outlaws' camp and their chest */
  const mere = await page.evaluate(async () => {
    const Land = await import('/src/world/land.js'), { MERE } = await import('/src/world/mere.js'), p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('mere'); G.run(30, dt); const K = MERE.rock, lv = Land.waterAt(K.x - 30, K.z), out = { zone: G.zone, dry: p.wet < 0.05 && !p.steep && p.grounded && p.pos.y > lv + 0.5, powers: [G.S.c.swift, G.S.c.leap, G.S.c.glide].join() };
    let wide = 0; for (let z = K.z - 80; z < K.z + 80; z += 1) if (Land.heightAt(K.x - 30, z) < lv - 1.3) wide++; out.wide = wide;
    G.go(K.x, K.z + 25, 0); p.vel.set(0, 0, 0); G.cam.yaw = 0; G.run(20, dt); out.afloat = p.afloat;
    G.hold('forward', true); let top = -9; for (let k = 0; k < 900; k++) { G.run(1, dt); if (k % 30 === 0) G.tap('jump'); top = Math.max(top, p.pos.y - lv); } G.hold('forward', false); out.foot = top < 0.5 && Math.hypot(p.pos.x - K.x, p.pos.z - K.z) < K.r + 6;
    G.go(K.x - 1.5, K.z + 1.5, 0); G.run(30, dt); out.crown = p.grounded && !p.steep && Math.abs(p.pos.y - lv - K.top) < 0.4;
    out.chests = G.chests.filter((c) => /^dw-mere/.test(c.def.id)).map((c) => Math.round(c.group.position.y - lv)).join();
    out.camp = G.foes.filter((f) => /^dw-mere/.test(f.id) && !f.dead && f.pos.y > lv + 2).length;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the broad water: its jump-in stands dry on the near shore with the three powers; it is over a swimmer’s depth for sixty metres and more of its width; nothing swims up the stack; its crown is level ground seven metres up with a chest on it, and three outlaws and their chest are on the far bank’s shelf',
    mere.zone === 'deepwood' && mere.dry && mere.powers === 'true,true,true' && mere.wide >= 60 && mere.afloat && mere.foot && mere.crown && mere.chests === '7,3' && mere.camp === 3 && mere.errs === 0, JSON.stringify(mere));

  /* what a chest holds, by rule (Session 3396; backlog 1.14, "loot by tier in a chest"): one whose place wrote no fill
     is filled from its tier and how hard it is to reach, off a stream of its own id. Asked with both regions' chests
     made (the broad water's check, above, loaded the Deepwood) */
  const fills = await page.evaluate(async () => {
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
      G.jump('sea-town-low'); G.run(600, 1 / 60); p.mp = p.mpMax; put(-2, 74, 0.1); G.hold('sprint', true); G.hold('forward', true); G.run(6, 1 / 60); G.hold('forward', false); out.stood = p.icy; for (i = 0; i < 900 && p.icy; i++) { p.mp = p.mpMax; G.run(1, 1 / 60); } G.hold('sprint', false); out.broke = i > 60 && i < 900 && p.hp < p.hpMax;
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
  t.check('skating at sea: on the swell to a hand at 30 and at 144 steps a second, slower up it and faster down, the view untouched, at the lake\u2019s price or near it, and nothing throws one aboard her', [30, 144].every((k) => surf[k].off < 0.05 && surf[k].mean > 14.5 && surf[k].fast - surf[k].slow > 2 && surf[k].view < 0.001) && !surf.aboard && surf.cost > 2.5 && surf.cost < 7 && surf.whole, JSON.stringify(surf));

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

  /* where one is at sea (game/crossing.js, `keep`, `back`, `leap`; Session 3860): with the ship left at the drowned town the lighthouse is whole for one who comes to it alone; and a save made there, taken up
     after she has gone a crossing further, wakes them on the same stone with her where she lay and what they had left lying still there */
  const kept = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('sea-town-rock'); G.run(20, 1 / 30); const { SEA } = await import('/src/world/sea.js'), { Save } = await import('/src/game/save.js'), { continueGame } = await import('/src/game/play.js'), { Drops } = await import('/src/game/drops.js');
    const p = G.player, s = G.sail, O = SEA.origin, at = () => [p.pos.x + O[0], p.pos.y, p.pos.z + O[1], s.x + O[0], s.z + O[1]], bread = () => { const e = Drops.live.find((q) => q.d.id === 'bread'); return e ? [e.d.x + O[0], e.d.z + O[1]] : [0, 0]; }, off = (a, b) => Math.max(...a.map((q, i) => Math.abs(q - b[i])));
    p.pos.set(620 - O[0], 36.6, -5246.9 - O[1]); p.vel.set(0, 0, 0); G.run(30, 1 / 30); out.light = G.chests.some((c) => c.def.id === 'sea-light' && c.group.visible); out.stands = p.grounded && p.pos.y > 36; Drops.spill('sea:check', p.pos.x, p.pos.y, p.pos.z + 5, 'sea', { loot: [['bread', 1]] }); const a = at(), b = bread(), mine = Save.make(); out.wrote = !!mine;
    G.crossing.skip('aurenne'); G.run(120, 1 / 30); out.gone = Math.hypot(at()[3] - a[3], at()[4] - a[4]); out.lies = off(bread(), b); /* (the save made there, and not one the game has written by itself since: it does every 75 seconds, and once did just here; Session 3851) */ continueGame(Save.keep(mine, true)); G.run(60, 1 / 30); out.back = off(at(), a); out.still = off(bread(), b); Save.drop(mine); Drops.gather(0); for (const f of ['ship', 'sea', 'dive']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('at sea by oneself: the lighthouse is whole with the ship left at the town; and a save made there and taken up after a crossing wakes one where they stood, the ship where she lay and the loot where it fell', kept.light && kept.stands && kept.wrote && kept.gone > 1000 && kept.lies < 0.1 && kept.back < 1 && kept.still < 0.1, JSON.stringify(kept));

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
    at(620, -3300); out.far = row().light || 0; at(2000, -5250); out.near = row().light || 0; at(625.6, -5238.8, 9.2); out.stood = row().light || 0; at(THINGS.back.x + 240, THINGS.back.z); out.isle = 'back' in row(); out.sheet = G.seachart.sheet().width;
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
  t.check('a gate’s cast: still air holds the arrows in flight and lets them go at a second press, and is then to be waited for; the spring heals one who stands in it and not one who has left it, and goes out at a door and not through a wall; and no other link has either', casts.hung > 0 && casts.paid && casts.let && casts.waits && casts.yard && casts.heals > 5 && casts.out < 0.5 && casts.walls === '110' && casts.gone, JSON.stringify(casts));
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
    G.jump('cold-sea'); G.run(20, 1 / 30); p = G.player; c = G.S.c; const yaw = p.yaw; G.hold('forward', true); let n = 0; for (; n < 90 && !C.sea; n++) G.run(2, 1 / 30); G.run(20, 1 / 30); G.hold('forward', false); o.in = C.sea > 0; let secs = C.sea; for (; secs < 60 && !p.dead; secs += 1 / 30) G.run(1, 1 / 30); o.sea = Math.abs(secs - 30) < 1.5;
    /* and in, and out of it again by the way one went in, and up to the fire, on foot and alive */
    G.jump('cold-sea'); G.run(20, 1 / 30); p = G.player; c = G.S.c; G.hold('forward', true); for (let i = 0; i < 90 && !C.sea; i++) G.run(2, 1 / 30); G.run(60, 1 / 30); const f = () => G.fx.fires.find((q) => q.zone === 'sea' && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 90); const { out } = await import('/src/world/seaice.js'); o.wet = 0;
    for (const q of [out(-34, 60.4), out(-21, 57.6), out(-5, 54.8), out(0, 54.3)]) for (let i = 0; i < 400 && Math.hypot(q[0] - p.pos.x, q[1] - p.pos.z) > 1.3; i++) { G.cam.yaw = Math.atan2(-(q[0] - p.pos.x), -(q[1] - p.pos.z)); G.run(1, 1 / 30); o.wet = Math.max(o.wet, c.cold); }
    G.hold('forward', false); G.run(800, 1 / 30); o.out = !p.dead && !!f() && c.cold === 0 && o.wet > 10 && o.wet < 90; /* 18 to 25, by where the swell is as one goes in (Session 4018) */ o.wet = +o.wet.toFixed(1); o.yaw = Number.isFinite(yaw); o.secs = +secs.toFixed(1); G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('the cold: slower in warm clothes, by the clock and not the frame, still in a menu and a talk, gone at a fire, never a death on land, half a minute in the sea whatever is worn, and time to climb out and reach the fire', cold.none && cold.clock && cold.worn && cold.still && cold.land && cold.fire && cold.in && cold.sea && cold.out, JSON.stringify(cold));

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
    const was = G.noDraw, p = G.player, o = {}; const one = (id, sel) => { G.jump(id); G.noDraw = true; G.run(30, 1 / 60); const F = G.foes.filter((f) => f.id.startsWith('field:')), hits = {}; let thump = 0, thrown = 0; if (!o.heard) { o.heard = 1; G.on('hit', (a, f) => { if (a === p && o.on) o.on[f.id.slice(-1)] = (o.on[f.id.slice(-1)] || 0) + 1; }); G.on('thump', () => { o.thump = (o.thump || 0) + 1; }); } o.on = hits; void thump;
      F.forEach((f, i) => { const a = (i - 1) * sel; f.pos.x = p.pos.x - Math.sin(p.yaw + a) * 1.9; f.pos.z = p.pos.z - Math.cos(p.yaw + a) * 1.9; f.cool = 9; f.hp = f.hpMax = 900; }); G.hold('heavy', true); G.run(50, 1 / 60); G.hold('heavy', false); for (let i = 0; i < 90; i++) { G.run(1, 1 / 60); thrown = Math.max(thrown, F.filter((f) => f.pos.y > G.Land.heightAt(f.pos.x, f.pos.z) + 0.3).length); } return { n: F.length, hits, thrown, by: p.hand.name }; };
    o.axe = one('fight-greataxe', 1.25); o.thump = 0; o.maul = one('fight-maul', 1.25); o.on = null; o.errs = G.errs.length; G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return o;
  });
  t.check('a great axe held goes all the way round, and three who stand about you are struck once each; a maul held comes down on one, throws them, and shakes the ground', Object.values(twoHands.axe.hits).join() === '1,1,1' && twoHands.axe.by === 'greataxe' && !twoHands.axe.thrown && twoHands.maul.by === 'maul' && twoHands.maul.thrown >= 1 && twoHands.thump === 1 && !twoHands.errs, JSON.stringify(twoHands));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
