// The jump-ins still work: the list, one jump from its address, a death that begins the jump again, what is in the places they
// open on, and the player's own save left exactly as it was. That every one of them opens where it says is `links`, a suite of
// its own since Session 3744 (it was five and a half of this one's thirteen minutes).
// What is asked from the opening on is `moments`, the other half of this suite since Session 3936: together they ran out of the time a suite is given.
// And it is two itself since Session 4088: the sea and the towns are `jumps-sea`. A NEW PLACE belongs here if it has a fight in it, a sound, a cave or a way of moving, and there if it is
// at sea, on an island, in a town, or if what is asked of it is talk. (That a link opens is `links`, and that a chest has floor before it `moments`: both find a new one by themselves.)
import { open, suite } from './lib/kit.mjs';

const t = suite('jumps'), game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
try {
  await game.title();
  // a save of the player's own, to prove that no jump reads or writes it
  await page.evaluate((m) => { localStorage.setItem('og2.save.c', m[0]); localStorage.setItem('og2.save.w', m[1]); }, MINE);

  /* a page still drawing on software GL holds up the one that comes after it, a minute and more on GitHub's machines (Session 4088): it is stopped first. And from the moment the list is up
     (Session 4180): asked for after the list had been read, it let one more frame through, and that one held the next page up for 37 to 119 s of its 120, and twice for all of them */
  await page.evaluate(() => { G.noDraw = true; });
  await page.goto(game.url + '?jumps');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps' && (G.noDraw = true), null, { timeout: 120000 });
  const list = await page.evaluate(() => ({ ids: G.jumps, links: [...document.querySelectorAll('.pn-jump')].map((a) => a.getAttribute('href')), started: G.started }));
  t.check('?jumps lists every jump-in as a link', !list.started && list.ids.length >= 10 && list.links.length === list.ids.length && list.ids.every((id) => list.links.some((l) => l.endsWith('?jump=' + id))), JSON.stringify(list.links));

  await page.evaluate(() => { G.noDraw = true; });
  await page.goto(game.url + '?jump=nowhere');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps' && (G.noDraw = true), null, { timeout: 120000 });
  const lost = await page.evaluate(() => ({ said: document.querySelector('.pn-jumps .pn-tlost').textContent, started: G.started }));
  t.check('an unknown jump shows the list and says so', !lost.started && /nowhere/.test(lost.said), JSON.stringify(lost));

  await page.evaluate(() => { G.noDraw = true; });
  await page.goto(game.url + '?jump=warden');
  /* (and until the sound has arrived: main.js asks for it without waiting, and since the glass's piano, Session 3284, it comes later
     than the game does. A check that read it at once was flaky: the critic, 17 Dec 2026) */
  await page.waitForFunction(() => window.G && G.step && G.started && G.sound, null, { timeout: 120000 });
  const wispsBefore = await page.evaluate(() => performance.getEntriesByType('resource').some((e) => /gate-wisps/.test(e.name)));   /* asked before every jump-in is run, two of which fetch it (Session 3680) */
  const w = await page.evaluate(() => {
    G.manual = true; G.testing = true; G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = G.foes.find((x) => x.id === 'warden');
    return { panel: G.Panels.current, zone: G.zone, warden: f ? Math.round(f.dist(p)) : -1, hall: G.foes.filter((x) => x.id.startsWith('hall:')).length,
      weapon: G.S.c.equip.weapon, shield: G.S.c.equip.shield, stage: G.S.c.quests.strange_markings.s, journal: G.S.c.journal.length, full: p.hp === p.hpMax, errs: G.errs };
  });
  t.check('?jump=warden opens past the title, before the keeper, with a fit character', w.panel === null && w.zone === 'gate' && w.warden > 15 && w.warden < 40 && w.hall === 0
    && w.weapon === 'iron_sword' && w.shield === 'round_shield' && w.stage === 10 && w.journal >= 5 && w.full, JSON.stringify(w));

  const dead = await page.evaluate(() => {
    /* and the music (backlog 1.9): asked for by place while you live, broken off at your death and not asked for while
       you lie there, asked for again when you rise. No sound plays in a test, so what is asked of it is what is read */
    const snd = G.sound, was0 = Object.getOwnPropertyDescriptor(snd, 'ready'), music = snd.music, asked = [];
    Object.defineProperty(snd, 'ready', { get: () => true, configurable: true }); snd.music = function (m, cut) { asked.push(m + (cut ? '!' : '')); return music.call(snd, m, cut); };
    const p = G.player, at = [p.pos.x, p.pos.z]; G.go(3, -120, 0); G.run(34, 1 / 30); const alive = asked[asked.length - 1]; asked.length = 0;
    p.hp = 1; p.onDie(null, 0, 0); const broke = asked.join(); G.run(30, 1 / 30); const lying = [...new Set(asked)].join();
    /* one death screen (his verdict of 10 Dec): nothing is written over the fall, and the panel comes 2.8 s after it */
    const early = G.Panels.current, words = !!document.querySelector('.deadmsg'); G.run(60, 1 / 30); const screen = G.Panels.current;
    const was = p.dead; asked.length = 0; document.querySelector('.pn-death .pn-link').click(); G.run(90, 1 / 30); const risen = asked[asked.length - 1];
    snd.music = music; Object.defineProperty(snd, 'ready', was0);
    return { was, dead: p.dead, back: Math.hypot(p.pos.x - at[0], p.pos.z - at[1]) < 3, hp: p.hp === p.hpMax, zone: G.zone, alive, broke, lying, risen, early, words, screen, after: G.Panels.current };
  });
  t.check('dying in a jump begins it again; the music breaks off at the death and is taken up when you rise; one death screen, which comes after the fall and whose button brings you back', dead.was && !dead.dead && dead.back && dead.hp && dead.zone === 'gate' && !dead.early && !dead.words && dead.screen === 'death' && !dead.after
    && /^(gate|boss|battle|dread)$/.test(dead.alive) && dead.broke === 'none!' && dead.lying === 'none!,none' && /^(gate|boss|battle|dread)$/.test(dead.risen), JSON.stringify(dead));

  /* what a unique creature leaves (game/loot.js's TROPHY; Session 3433): every one of the nine has a thing of its own
     that a shop will buy and that says what it is for; and a bear put down by the game's own death leaves its pelt on
     the ground each time, which is in the pack once it is gone to */
  const own = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { TROPHY } = await import('/src/game/loot.js'), ids = Object.values(TROPHY);
    const rows = ids.every((id) => { const it = St.ITEMS[id]; return it && it.name && it.desc && it.type !== 'quest' && it.value >= 40 && St.price(id, true) > 0 && St.rarity(id) >= 2 && it.use && Object.keys(it.use).every((u) => u === 'alchemy' || u === 'crafting'); });
    G.jump('bear'); const was = G.noDraw; G.noDraw = true; G.run(20, 1 / 30);
    const f = G.foes.find((x) => x.type === 'bear'); if (!f) { G.noDraw = was; return { rows, made: false }; }
    const lay = []; for (let i = 0; i < 2; i++) { G.S.w.day += i; f.dead = false; f.hp = 1; f.onDie(G.player, 0, 0); lay.push(G.S.w.drops.filter((d) => d.id === TROPHY.bear).length); }
    const before = St.count(TROPHY.bear); G.run(90, 1 / 30); G.Drops.gather(); const got = St.count(TROPHY.bear) - before;
    G.noDraw = was; return { rows, made: true, n: ids.length, kinds: new Set(ids).size, lay: lay.join(), got, left: G.S.w.drops.filter((d) => d.id === TROPHY.bear).length, errs: G.errs.length };
  });
  t.check('each unique creature (nine of them, and whatever has come since) has a thing of its own to leave, and a bear leaves its pelt every time', own.rows && own.made && own.n >= 9 && own.kinds === own.n && own.lay === '1,2' && own.got === 2 && !own.left && !own.errs, JSON.stringify(own));

  /* the stone giant (actors/colossus.js; Session 3593): made on its jump-ins and nowhere else; its fist in the ground is a
     way up to its back that a run and nothing more takes, with its light in a sword's reach there; a blow on the light
     tells as one on its stone does not; it throws off whoever stays, onto its floor; and nothing of it is left after */
  const gnt = await page.evaluate(async () => {
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type === 'colossus'), e0 = G.errs.length, Z = G.Zones.vale, n0 = Z.floors.length, was = G.noDraw;
    G.jump('colossus'); G.noDraw = true; G.run(20, 1 / 30); const f = G.foes.find((x) => x.id === 'colossus:0'), p = G.player, out = { none, made: !!f }; if (!f) { G.noDraw = was; return out; }
    p.hp = p.hpMax = 9999; f.aggro(); for (let i = 0; i < 400 && (!f.co.awake || f.act); i++) G.step(1 / 60); out.woke = f.co.awake;
    const y = f.pos.y, put = (x, z) => { G.go(x, z, 0); p.pos.y = y; p.vel.set(0, 0, 0); }; for (const k of ['stamp', 'sweep', 'throw', 'scatter', 'fist']) f.co.cd[k] = k === 'fist' ? 0 : 1e9;
    put(f.pos.x, f.pos.z + 5.6); for (let i = 0; i < 400 && !f.act; i++) G.step(1 / 60); const a = f.act; out.move = a && a.def.name;
    while (f.act === a && a.t < 1.2) G.step(1 / 60); put(a.to.x + (a.to.x - f.pos.x) * 0.5, a.to.z + (a.to.z - f.pos.z) * 0.5); while (f.act === a && !f.co.way) G.step(1 / 60);
    let top = 0, near = 9; G.hold('sprint', true); G.hold('forward', true);
    while (f.act === a && f.co.way && near > 1.3) { const w = f.co.way.arm, lx = (p.pos.x - w.x) * w.c - (p.pos.z - w.z) * w.s, c = f.anim.core, up = p.pos.y - y > 3, tx = Math.min(w.hx - 0.3, lx + 2), x = up ? c.x : w.x + tx * w.c, z = up ? c.z : w.z - tx * w.s; G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.step(1 / 60); top = Math.max(top, p.pos.y - y); if (up) near = Math.hypot(c.x - p.pos.x, c.z - p.pos.z); }
    G.hold('sprint', false); G.hold('forward', false); out.top = +top.toFixed(1); out.near = near <= 1.3; const h0 = f.hp; G.tap('attack'); for (let i = 0; i < 40; i++) G.step(1 / 60); out.light = Math.round(h0 - f.hp);
    while (f.act === a) G.step(1 / 60); for (let i = 0; i < 150; i++) G.step(1 / 60); out.down = p.pos.y - y < 0.3 && p.pos.y - y > -0.05; f.within(f.rig.by.fist.pos.x, f.rig.by.fist.pos.y, f.rig.by.fist.pos.z); out.stone = f.armor;
    G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; out.left = Z.floors.length - n0; out.gone = !G.foes.some((x) => x.type === 'colossus'); out.errs = G.errs.length - e0; return out;
  });
  t.check('the stone giant: on its jump-ins alone; its fist in the ground is run up to its back, where a sword finds its light; it throws off whoever stays, and leaves no floor behind', gnt.none && gnt.woke && gnt.move === 'sg_fist' && gnt.top > 3 && gnt.near && gnt.light > 8 && gnt.down && gnt.stone === 0.8 && !gnt.left && gnt.gone && !gnt.errs, JSON.stringify(gnt));
  /* the lock moved from one to the next (actors/lockon.js; Session 3857): a quick stroke goes to the next on its side, a slow one nowhere, one behind a wall is passed
     over, and what the first press takes is what it always was, on three outlaws and on the ice horse, whose pieces may then be chosen and hold the arrow's way */
  const lock = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, e0 = G.errs.length, { Input } = await import('/src/core/input.js'), { Zones } = await import('/src/world/collide.js'); G.noDraw = true; G.hud.drawMini = () => {}; G.jump('lock-three'); G.run(20, 1 / 60); const p = G.player, id = () => (p.target ? p.target.id : null), out = {};
    const hand = (n, secs, fps = 60) => { let was = 0; for (let i = 1; i <= fps * 0.8; i++) { const u = Math.min(1, i / fps / secs), at = Math.round(n * u ** 3 * (10 - 15 * u + 6 * u * u)); Input.lookX += at - was; was = at; G.step(1 / fps); } return id(); };
    const near = p.pickTarget(); G.tap('lock'); out.first = near && id() === near.id && !G.lock.part; const start = id(); G.run(30, 1 / 60); /* (a hand that has just pressed the wheel is not flicking: 0.2 s) */ out.go = [start, hand(700, 0.12), hand(-700, 0.12, 30), hand(-700, 0.12, 144)]; out.slow = hand(1500, 0.9) === out.go[3];
    const [a, b] = [G.foes.find((f) => f.id === 'lock:left'), G.foes.find((f) => f.id === 'lock:middle')]; p.target = b; G.run(20, 1 / 60); const list = () => G.lock.round(p, G.cam).map((q) => q.f.id), Z = Zones[G.zone], sight = Z.sight; out.open = list().includes(a.id); Z.sight = function (x, y, z, X, Y, W) { return Math.hypot(X - a.pos.x, W - a.pos.z) > 2 && sight.call(this, x, y, z, X, Y, W); }; out.wall = !list().includes(a.id) && list().includes('lock:right') && hand(-700, 0.12) === b.id; delete Z.sight; if (Z.sight !== sight) Z.sight = sight;
    G.jump('ice'); G.run(20, 1 / 60); const f = G.foes.find((x) => x.ic); f.aggro(true); f.k = { ...f.k, think: () => true }; f.pos.set(p.pos.x, f.pos.y, p.pos.z - 9); f.yaw = Math.PI / 2; G.run(20, 1 / 60); if (p.target) G.tap('lock'); G.tap('lock'); G.run(2, 1 / 60); out.whole = p.target === f && !f.aimAt && !G.lock.part;
    G.tap('next'); G.run(30, 1 / 60); const q = G.lock.part && f.parts.find((k) => k.id === G.lock.part), at = p.pos.clone(); out.part = !!q && q.at(at) === true && !!f.aimAt && f.aimAt.distanceTo(at) < 0.4; if (q) f.ic.pc[+q.id.slice(5)] = 0; G.run(3, 1 / 60); out.gone = !G.lock.part && !f.aimAt && p.target === f;
    out.errs = G.errs.length - e0; G.hud.drawMini = mini; G.noDraw = was; return out;
  });
  t.check('locked on, a quick flick goes to the next enemy on that side, a slow drag and one behind a wall to nobody; the first press takes what it always took; and a piece chosen of the ice horse is what is aimed at, till it is gone', lock.first && lock.go.join() === 'lock:middle,lock:right,lock:middle,lock:left' && lock.slow && lock.open && lock.wall && lock.whole && lock.part && lock.gone && !lock.errs, JSON.stringify(lock));

  /* a staff and a wand are aimed by the player, and a lock wants a clear line (actors/sightline.js; Session 3896): with nobody locked a cast lands on what the middle of the
     screen is on; one hidden by a wall is never had by the lock, one whose head shows is and is struck there; out of sight he is let go of after a second and a half and not at
     once; and over the ring fort's dead, three metres down in the rock, there is nothing to lock and a cast goes where one looks */
  const aim = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, e0 = G.errs.length, St = await import('/src/game/state.js'), { Shots } = await import('/src/game/shots.js'), { AIM } = await import('/src/world/aimfield.js'), { aimPoint } = await import('/src/actors/sightline.js'), V = (...a) => new THREE.Vector3(...a); G.noDraw = true; G.hud.drawMini = () => {}; const p = G.player, out = { off: [] };
    let land = null; const cut = Shots.flying.splice; Shots.flying.splice = function (i, n) { land = this[i].p.clone(); return cut.call(this, i, n); };
    const look = (at) => { for (let i = 0; i < 30; i++) { const d = at.clone().sub(G.cam.c.position).normalize(), e = G.cam.c.getWorldDirection(V()); G.cam.yaw += Math.atan2(-d.x, -d.z) - Math.atan2(-e.x, -e.z); G.cam.pitch -= Math.asin(d.y) - Math.asin(e.y); G.run(1, 1 / 60); } };
    const cast = () => { p.act = null; p.mode = 'move'; p.mp = p.mpMax; Shots.clear(); land = null; let at = null; G.tap('attack'); for (let i = 0; i < 40 && !Shots.flying.length; i++) { at = aimPoint(V()); G.run(1, 1 / 60); } for (let i = 0; i < 200 && !land; i++) G.run(1, 1 / 60); return land ? +land.distanceTo(at).toFixed(2) : 99; };
    G.jump('aim-magic'); G.run(20, 1 / 60); const Z = G.Zones.vale; for (const w of ['iron_staff', 'iron_wand']) { St.equip(w); G.run(5, 1 / 60); for (const i of [0, 2, 4]) { const [x, z, up] = AIM.butts[i]; look(V(x, Z.ground(x, z) + up, z + 0.12)); out.off.push(cast()); } }
    const by = (id) => G.foes.find((f) => f.id === 'aim:' + id), h = by('hidden'), low = by('low'), at = (x, z, f) => { G.go(x, z); G.cam.yaw = p.yaw = p.yawTo(f); G.cam.init = false; p.target = null; G.run(3, 1 / 60); G.tap('lock'); G.run(2, 1 / 60); return p.target ? p.target.id.slice(4) : null; };
    for (const f of [h, low]) f.k = { ...f.k, think: () => true }; const [[tx, tz], [lx, lz]] = AIM.walls; low.zone = 'nowhere'; out.hidden = at(tx, tz + 7, h); low.zone = 'vale';
    out.low = at(lx, lz + 9, low); const hp = low.hp; cast(); out.struck = low.hp < hp;
    out.round = at(tx + 6, tz - 4, h); G.go(tx, tz + 6, 0); G.cam.init = false; G.run(50, 1 / 60); out.still = p.target === h; G.run(70, 1 / 60); out.gone = p.target !== h;
    G.jump('act-rath'); G.run(20, 1 / 60); if (!St.count('iron_staff')) St.give('iron_staff', 1, true); St.equip('iron_staff'); const d = G.foes.find((f) => f.id === 'rath:0'); G.go(d.pos.x, d.pos.z, 0); G.cam.init = false; G.cam.pitch = 0.05; G.run(20, 1 / 60); out.deep = +(p.pos.y - d.pos.y).toFixed(1); out.under = 0; for (let k = 0; k < 8; k++) { G.cam.yaw = k * Math.PI / 4; if (p.pickTarget()) out.under++; } p.target = null; G.run(10, 1 / 60); out.off.push(cast());
    if (Object.hasOwn(Shots.flying, 'splice')) delete Shots.flying.splice; Shots.clear(); p.target = null; out.errs = G.errs.length - e0; G.hud.drawMini = mini; G.noDraw = was; return out;
  });
  t.check('a staff’s and a wand’s casts land where the middle of the screen is, near, far and high; nobody behind a wall or under the ground can be locked, one whose head shows can and is struck, and one gone out of sight is let go of after a moment and not at once', aim.off.length === 7 && aim.off.every((d) => d < 0.6) && aim.hidden === null && aim.low === 'low' && aim.struck && aim.round === 'hidden' && aim.still && aim.gone && aim.deep > 2 && !aim.under && !aim.errs, JSON.stringify(aim));

  /* the thing in the ice (actors/icebound.js; Session 3840): on its links and nowhere else. By a wall an arm comes through it and leaves a hole; it is hurt while its
     hand is fast, and more than when it is not; whoever strikes on as it pulls is thrown; it cannot be killed through the wall, but comes out; and nothing is left of it after */
  const deep = await page.evaluate(async () => {
    const was = G.noDraw, e0 = G.errs.length, { Break } = await import('/src/world/icebreak.js'), { ICE_U } = await import('/src/render/icewall.js'); G.noDraw = true; const sea = (x, z) => [x * 0.6 + z * 0.8, -x * 0.8 + z * 0.6], of = () => G.foes.find((f) => f.id === 'icebound:0');
    G.jump('sea-ice-hall'); G.run(5, 1 / 30); const out = { none: !of() }; out.under = []; for (const id of ['sea-ice-out', 'sea-ice-jaws', 'sea-ice-arms', 'sea-ice-fight']) { G.jump(id); G.run(5, 1 / 30); out.under.push(+G.player.pos.y.toFixed(1)); } /* (in the hall, and not up on the mountain over it: Session 3846) */ const f = of(), p = G.player, e = f && f.ib; out.made = !!f; if (!f) { G.noDraw = was; return out; }
    G.go(...sea(-12, -31), 0); const go = (n, till) => { for (let i = 0; i < n * 60 && !till(); i++) { p.hp = p.hpMax; G.step(1 / 60); } }; go(14, () => e.blows.some((b) => b.k === 'wall' && b.down)); const b = e.blows[0]; out.k = b && b.k; if (!b) { G.noDraw = was; return out; } out.hole = Break.holes[b.i].open;
    go(4, () => p.mode === 'move'); const L = f.anim.b.line[b.arm][7]; f.within(...sea(L.x, L.z).toSpliced(1, 0, L.y)); out.soft = f.armor; const [X, Z] = sea(b.H.x + 1.3, b.H.z + 0.6), [HX, HZ] = sea(b.H.x, b.H.z); G.go(X, Z, 0); const h0 = f.hp; let thrown = false; go(6, () => { G.cam.yaw = p.yaw = Math.atan2(-(HX - p.pos.x), -(HZ - p.pos.z)); if (!p.act && p.mode === 'move') G.tap('attack'); if (p.mode === 'down') thrown = true; return thrown || b.gone; }); out.hurt = Math.round(h0 - f.hp); out.thrown = thrown;
    f.hp = 1; out.kept = f.hp > f.hpMax * 0.3; G.go(...sea(-6, 0), 0); go(30, () => e.stage === 3); out.whole = e.stage === 3 && e.body && Break.holes[7].open; f.hp = Math.min(f.hp, 50); out.may = f.hp === 50;
    /* its mouth (Session 3963): it bites whoever stands in it; and its great bite takes one who was whole, shakes them, throws them, and leaves them alive */
    G.jump('sea-ice-jaws'); G.run(30, 1 / 60); { const f = of(), e = f.ib, put = (r) => { const [X, Z] = sea(e.c.x + Math.cos(e.th) * r, e.c.z + Math.sin(e.th) * r); G.go(X, Z, 0); p.hp = p.hpMax; }; out.jaws = e.stage === 3; e.cool = 99; put(13); let bit = 0; for (let i = 0; i < 300 && !bit; i++) { G.step(1 / 60); if (e.bt && e.bt.shut) bit = e.bt.t; } out.bit = +bit.toFixed(2);
      for (let i = 0; i < 240 && (p.mode !== 'move' || e.bt); i++) { put(24); G.step(1 / 60); } put(15); e.bt = null; e.mv = { k: 'snap', t: 0, side: 1, aim: new THREE.Vector3(), hit: new Set(), end: 1e9, c0: e.c.clone() }; let held = 0, flung = false; for (let i = 0; i < 480; i++) { G.step(1 / 60); e.cool = 99; if (p.down && p.down.by === f && p.down.phase === 'held') held++; if (p.down && p.down.phase === 'thrown') flung = true; if (flung && p.mode === 'move') break; } out.held = +(held / 60).toFixed(1); out.flung = flung && p.mode === 'move'; out.lives = !p.dead && p.hp < p.hpMax * 0.4; for (let i = 0; i < 90 && G.t < p.upT + 0.1; i++) { e.cool = 99; e.bt = null; G.step(1 / 60); } /* one who has just got up cannot be struck for a moment, and the next check strikes them */ p.iframe = false; }
    G.jump('sea-ice-hall'); G.run(5, 1 / 30); out.left = !of() && !Break.on && ICE_U.uFight.value === 0 && !G.boss; out.errs = G.errs.length - e0; G.noDraw = was; return out;
  });
  t.check('the thing in the ice: on its links alone, each of which begins in the hall; its arm comes through the wall and leaves a hole, is hurt while it is stuck, and throws whoever stays; it comes out whole at the end, bites whoever stands in its mouth, and takes one up in its teeth, shakes them and throws them alive; and it leaves nothing behind', deep.none && deep.under.every((y) => y < 8) && deep.made && deep.k === 'wall' && deep.hole && deep.soft < 0.35 && deep.hurt > 8 && deep.thrown && deep.kept && deep.whole && deep.may && deep.jaws && deep.bit > 0.5 && deep.bit < 1.5 && deep.held > 1.8 && deep.flung && deep.lives && deep.left && !deep.errs, JSON.stringify(deep));

  /* how hard an enemy is (game/grades.js; Sessions 3852 and 3917). The same troll is met by a new character and a strong one, not a number of it changed, and only its
     marks change shade; the challenge goes on top; everything made to be fought has a grade; the first act's own numbers are not touched; a pack of the third grade is two; and a
     wolf of it, struck twice, springs aside. It counts nothing of a kind: what a region holds is the region's */
  const grd = await page.evaluate(async () => {
    const was = G.noDraw, e0 = G.errs.length, { shade, gradeOf, GRADES, WHERE } = await import('/src/game/grades.js'), { strike } = await import('/src/game/combat.js'), { S } = await import('/src/game/state.js'); G.noDraw = true; const of = (id) => G.foes.find((f) => f.id === id), out = {};
    G.jump('bridge'); G.run(3, 1 / 30); const w = of('road:0'); out.none = w.grade === 1 && w.hpMax === 30 && w.through === undefined && !w.giveback && G.foes.every((f) => f.team !== 'foe' || f.k.prey || f.grade > 0);
    out.named = [['farmstead:1', 'bandit'], ['pack:lowroad:1', 'archer'], ['embers:giant', 'colossus'], ['leviathan:0', 'leviathan']].map(([id, kind]) => { const q = S.c.quests; S.c.quests = {}; S.w.flags.act = true; const n = gradeOf({ id, kind }); delete S.w.flags.act; S.c.quests = q; return n; }).join('');
    out.thin = ['vale', 'coast'].map((r) => { const was = G.region; G.region = r; const n = G.grading.thin([0, 1, 2].map((i) => ({ id: 'pack:t:' + i, kind: 'wolf', band: 'gang:t' }))).length; G.region = was; return n; }).join('');
    out.table = Object.values(WHERE).every((t) => Object.values(t).every((n) => GRADES[n]));
    const met = (id) => { G.jump(id); G.run(3, 1 / 30); const f = of('grades:troll'); return [f.grade, f.hpMax, f.power, f.armor, shade(f)]; }; out.young = met('grade-new'); out.old = met('grade-strong');
    const f = of('grades:troll'), p = G.player, blow = (c) => { S.w.challenge = c; p.hp = p.hpMax; p.invul = 0; const h = p.hp; strike(f, p, { dmg: 1, post: 0 }, { hit: new Set() }, p.pos.clone()); return h - p.hp; }; const a = Array.from({ length: 12 }, () => blow(2)), b = Array.from({ length: 12 }, () => blow(4)); S.w.challenge = 2; const sum = (l) => l.reduce((x, y) => x + y, 0); out.over = +(sum(b) / sum(a)).toFixed(2);
    G.jump('grade-three'); G.run(3, 1 / 30); G.hud.update(1 / 60); out.marks = ['1', '3', '5'].map((n) => { const x = of('grades:' + n); return [x.grade, G.grades.looked(x), x.ai]; }); out.shown = [...document.querySelectorAll('.foebar.only')].filter((x) => x.style.opacity === '1').map((x) => x.querySelectorAll('.grade b').length).sort().join('');
    { G.jump('grade-three'); G.run(3, 1 / 30); const x = of('grades:1'); for (const y of [...G.foes]) if (y !== x) { y.release(); y.pos.x -= 400; y.ai = 'off'; } x.grade = undefined; x.row = { ...x.row, grade: 3 }; G.grading.put(x); x.aggro(true); G.go(x.pos.x + 1.6, x.pos.z, Math.PI / 2); const d0 = x.dist(p); for (let i = 0; i < 2; i++) { strike(p, x, { dmg: 0.1, post: 0 }, { hit: new Set() }, x.pos.clone()); if (!i) G.run(6, 1 / 60); } out.aside = x.act && x.act.def.name; let far = 0; for (let i = 0; i < 24; i++) { p.hp = p.hpMax; G.step(1 / 60); far = Math.max(far, x.dist(p)); } out.away = +(far - d0).toFixed(1); }
    G.jump('bridge'); G.run(3, 1 / 30); out.after = !G.foes.some((x) => x.id.startsWith('grades:')); out.errs = G.errs.length - e0; G.noDraw = was; return out;
  });
  t.check('enemies graded: every one of them, a vale wolf as it always was; the act’s own by name; three together are two where the common enemy is strong; a strong wolf struck twice springs aside; the same troll for a new character and a strong one, its marks red for one and amber for the other; the challenge on top; one, three and five marks seen before a fight', grd.none && grd.named === '2134' && grd.thin === '32' && grd.table && grd.aside === 'an_aside' && grd.away > 1.2 && grd.young.join() === '5,700,44,0.28,red' && grd.old.join() === '5,700,44,0.28,warm' && grd.over > 1.8 && grd.over < 2.2 && grd.marks.every((m, i) => m[0] === [1, 3, 5][i] && m[1] && m[2] === 'idle') && grd.shown === '135' && grd.after && !grd.errs, JSON.stringify(grd));

  /* a wisp for each of the other gates (actors/gate-wisps.js; Session 3680): fetched by their two links and by nothing else;
     each does what it is for, and what a strong blow, a turned back or a raised guard is the answer to is so answered */
  {
    const come = async (id) => { await page.evaluate((id) => { G.jump(id); G.noDraw = true; }, id); await page.waitForFunction(() => G.foes.some((f) => f.id === 'wisps:light'), null, { timeout: 30000 }); };
    await come('wisps');
    const o = await page.evaluate(async () => {
      const { stats, Veil } = await import('/src/actors/gate-wisps.js'), was = G.noDraw, e0 = G.errs.length, p = G.player, W = (k) => G.foes.find((f) => f.id === 'wisps:' + k), out = {}; G.noDraw = true; G.run(60, 1 / 60);
      const five = ['fire', 'water', 'stone', 'shadow', 'light'].map(W); out.five = five.filter(Boolean).length; out.asleep = five.every((f) => f.ai === 'idle');
      const off = five.map((f) => f.update), only = (f) => five.forEach((x, i) => { x.update = x === f ? off[i] : () => {}; });
      const begin = (f, st, d = 5) => { only(f); G.go(f.home.x, f.home.z + d, 0); p.hp = p.hpMax; p.target = null; f.pos.x = f.home.x; f.pos.z = f.home.z; f.ai = 'fight'; Object.assign(f.w, { state: st, st: 0, cool: 9 }); };
      let f = W('fire'); begin(f, 'about', 6); G.run(120, 1 / 60); out.burns = f.em.fires.length; begin(f, 'swell'); G.run(150, 1 / 60); out.ring = stats.ring;
      f = W('water'); begin(f, 'gather', 9); G.run(30, 1 / 60); f.onHurt(p, { dmg: 1, post: 1 }, 0, -1); out.light = f.w.state; f.onHurt(p, { dmg: 1, post: 1, big: true }, 0, -1); out.strong = f.w.state; f.onHurt(p, { dmg: 1, post: 1 }, 0, -1); out.broke = f.dead;
      f = W('stone'); begin(f, 'wind', 7); G.run(30, 1 / 60); out.shell = f.armor; for (let i = 0; i < 480 && f.w.state !== 'bare'; i++) G.run(1, 1 / 60); G.run(6, 1 / 60); out.bare = f.w.state === 'bare' && f.armor === 0; out.thrown = f.w.stones.every((s) => s.at !== 'round');
      f = W('shadow'); begin(f, 'breath', 4); G.run(40, 1 / 60); out.seen = f.w.state; const lamps = () => G.fx.fires.filter((q) => !q.torch && Math.hypot(q.x - f.home.x, q.z - f.home.z) < 6).length; out.lamps = lamps();
      const h0 = stats.cloak; begin(f, 'breath', 4); G.cam.yaw = p.yaw = Math.PI; for (let i = 0; i < 120 && f.w.state !== 'away'; i++) { G.cam.yaw = Math.PI; G.run(1, 1 / 60); } out.behind = stats.cloak - h0; f.onDie(p, 0, 1); G.run(5, 1 / 60); out.relit = lamps();
      f = W('light'); begin(f, 'draw', 7); for (let i = 0; i < 100; i++) { G.cam.yaw = Math.PI; G.run(1, 1 / 60); } out.away = Veil.white > G.t; begin(f, 'draw', 7); for (let i = 0; i < 100; i++) { G.cam.yaw = 0; G.run(1, 1 / 60); } out.white = Veil.white > G.t; G.run(150, 1 / 60); out.clears = Veil.white < G.t && !p.dead;
      out.errs = G.errs.slice(e0); G.noDraw = was; return out;
    });
    await come('wisps-dead');
    const d = await page.evaluate(() => {
      const was = G.noDraw, p = G.player, l = G.foes.find((f) => f.id === 'wisps:light'), a = G.foes.find((f) => f.id === 'wisps:dead:0'), b = G.foes.find((f) => f.id === 'wisps:dead:1'), out = {}; G.noDraw = true; b.update = () => {}; l.aggro(); a.hp = 0; a.onDie(p, 0, -1); G.go(a.pos.x - 3, a.pos.z + 5, 0);
      for (let i = 0; i < 600 && a.dead; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); } out.up = !a.dead && a.hp > 0 && a.hp < a.hpMax; a.hp = 0; a.onDie(p, 0, -1); for (let i = 0; i < 600 && l.w.state !== 'raise'; i++) { p.hp = p.hpMax; G.run(1, 1 / 60); } l.onHurt(p, { dmg: 1, post: 1 }, 0, -1); out.stopped = l.w.state === 'spent' && a.dead;
      G.jump('bridge'); G.run(10, 1 / 30); out.gone = !G.foes.some((f) => f.id.startsWith('wisps:')); G.noDraw = was; return out;
    });
    t.check(`the five gate wisps are made on their two links and fetched by nothing else (${o.five} made, fetched before ${wispsBefore}, errors ${o.errs.join(' | ') || 'none'})`, !wispsBefore && o.five === 5 && o.asleep && d.gone && !o.errs.length);
    t.check(`the fire one burns the ground behind it (${o.burns}) and spits its ring; the water one is frozen by a strong blow alone (${o.light}, ${o.strong}) and then breaks`, o.burns > 0 && o.ring === 1 && o.light === 'gather' && o.strong === 'ice' && o.broke);
    t.check(`the stone one is bare when its stones are thrown (armour ${o.shell} before)`, o.shell > 0.5 && o.bare && o.thrown);
    t.check(`the shadow one shrinks from a look (${o.seen}) and strikes a turned back (${o.behind}); the lamps it puts out are lit again when it dies (${o.lamps}, ${o.relit})`, o.seen === 'shy' && o.behind === 1 && o.lamps < 4 && o.relit === 4);
    t.check(`the light one whitens the view of one who looks at it and not of one who looks away, and it clears; it gets the dead up (${d.up}), and a blow stops that (${d.stopped})`, !o.away && o.white && o.clears && d.up && d.stopped);
  }

  /* the Sky Leviathan (actors/leviathan.js; Session 3671): made on its jump-ins and nowhere else; a sail struck is lost by
     itself, two of them gone bring it down onto the apron with what it is laid open, and it gets up; the air about the
     apron and the hall's wind are its own, and gone with it */
  const lev = await page.evaluate(async () => {
    const { strike } = await import('/src/game/combat.js');
    const mine = () => G.Lifts.list.filter((l) => l.id.startsWith('leviathan')).length, e0 = G.errs.length, was = G.noDraw;
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type === 'leviathan') && !mine(); G.jump('leviathan-foot'); G.noDraw = true; G.run(5, 1 / 30);
    const f = G.foes.find((x) => x.id === 'leviathan:0'), p = G.player, out = { none, made: !!f }; if (!f) { G.noDraw = was; return out; }
    const e = f.lv, till = (fn, n) => { for (let i = 0; i < n && !fn(); i++) G.step(1 / 60); return fn(); }, V = THREE.Vector3; p.hp = p.hpMax = 9999; out.woke = till(() => f.ai === 'fight' && e.state === 'round', 300); out.lifts = mine();
    /* a blade drawn through the middle of a sail, as a blow is */
    let n = 0; const cut = (at) => { const o = new V(); if (!f.swept(p, at.clone().add(new V(0, 0.4, 0)), at.clone().add(new V(0, -0.4, 0)), at, at, o)) return; const a = { n: ++n, charge: 1 }; strike(p, f, { dmg: 1, post: 1 }, a, o); };
    for (let k = 0; k < 2; k++) for (let i = 0; i < 24 && e.sail[k] > 0; i++) { e.inPass = 0; cut(e.body.sailMid[k]); G.step(1 / 60); } out.sails = e.sail.filter((h) => h > 0).length;
    /* seen to be hurt before it falls, and down it answers the side one is on (Session 3793) */
    out.reeled = till(() => e.state === 'reel', 30); out.down = till(() => e.state === 'down', 1000); G.run(10, 1 / 60); const q = e.body.head; out.lies = q.y < 2 && Math.abs(q.x) < 15 && q.z > -196 && q.z < -172; const h0 = f.hp; cut(q); out.open = f.armor; out.hurt = Math.round(h0 - f.hp);
    const sees = []; for (const j of [1, 7, 17]) { till(() => !e.ga && !p.down, 400); const b = e.body.p[j], c = e.body.p[j + 1], l = Math.hypot(b.x - c.x, b.z - c.z) || 1, m = j === 7 ? 2 : j === 1 ? 3 : 1.2; e.t = 1; e.nextGa = 1.05; p.vel.set(0, 0, 0); p.pos.set(b.x + (b.z - c.z) / l * m, 0, b.z - (b.x - c.x) / l * m); till(() => e.ga, 30); if (e.ga) sees.push(e.ga.k + (e.ga.tell >= 0.6)); } out.sees = sees.join(' ');
    out.up = till(() => e.state === 'round', 1300); out.fell = p.pos.y < -1;
    /* off its platform it is the same fight: it comes down after you, whatever it has lost still lost (Session 3709) */
    p.pos.set(-14, -46, -142); p.vel.set(0, 0, 0); const h1 = f.hp; let near = 1e9; till(() => { near = Math.min(near, e.head.distanceTo(p.pos)); return G.t - out.t0 > 25; }, (out.t0 = G.t, 1500)); out.after = Math.round(near); out.same = f.ai === 'fight' && f.hp <= h1 && e.sail.filter((h) => h > 0).length === 4; G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; out.left = mine(); out.air = !!G.Zones.gate.air; out.errs = G.errs.length - e0; return out;
  });
  t.check('the Sky Leviathan: on its jump-ins alone; its sails are lost one by one, two of them make it reel and bring it down onto the apron laid open, where it answers head, side and tail each in its own way, it gets up, it comes after one who is off its platform, and nothing of its wind is left behind', lev.none && lev.reeled && lev.sees === 'bitetrue rolltrue tailtrue' && lev.after < 16 && lev.same && lev.woke && lev.lifts > 0 && lev.sails === 4 && lev.down && lev.lies && lev.open === 0 && lev.hurt > 15 && lev.up && !lev.fell && !lev.left && !lev.air && !lev.errs, JSON.stringify(lev));

  /* an enemy's blow drawn on the ground before it lands (his note, 26 Dec 2026; Session 3633; `groundMarks`, game/ctx.js):
     off for one who has never touched the settings, seen when it is turned on, and the blow falls either way */
  const seen = await page.evaluate(() => {
    const was = G.noDraw, e0 = G.errs.length, row = G.Panels.settings, out = { asked: row.marks };
    for (const on of [false, true]) {
      G.jump('sentinel'); G.noDraw = true; G.run(20, 1 / 30); row.marks = on; G.emit('settings', row); const f = G.foes.find((x) => x.type === 'sentinel'), p = G.player; p.hp = p.hpMax = 9999; f.aggro();
      for (let i = 0; i < 60 * 30 && !f.sn.marks.length; i++) G.step(1 / 60); const m = f.sn.marks[0]; if (!m) return out; for (let i = 0; i < 20; i++) G.step(1 / 60); const drawn = m.g.visible, hp = p.hp;
      for (let i = 0; i < 180 && !m.done; i++) G.step(1 / 60); out[on ? 'on' : 'off'] = drawn + ' ' + m.g.visible + ' ' + (p.hp < hp);
    }
    row.marks = false; G.emit('settings', row); G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; out.errs = G.errs.length - e0; return out;
  });
  t.check('a blow that comes up from the floor is not drawn there before it lands unless the settings ask for it; it is seen as it burns, and it hurts, either way', seen.asked === false && seen.off === 'false true true' && seen.on === 'true true true' && !seen.errs, JSON.stringify(seen));

  /* the fire elemental (actors/ember.js; Session 3412): made on its jump-in and nowhere else; before one who only stands
     it lays fire on its floor and the fire burns; and when the fight is left none of that fire is anywhere, nor in the save */
  const emb = await page.evaluate(() => {
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type === 'ember'), e0 = G.errs.length;
    G.jump('ember'); const was = G.noDraw; G.noDraw = true; G.run(20, 1 / 30);
    const f = G.foes.find((x) => x.id === 'ember:0'), p = G.player; if (!f) { G.noDraw = was; return { none, made: false }; }
    const hp = p.hp; let laid = 0, ids = true; G.hold('forward', true); for (let i = 0; i < 60 * 8 && f.ai !== 'fight'; i++) G.step(1 / 60); G.hold('forward', false);
    for (let i = 0; i < 60 * 40 && !p.dead && !(laid && p.hp < hp); i++) { G.step(1 / 60); laid = Math.max(laid, f.em.fires.length); for (const q of f.em.fires) if (!String(q.id).startsWith('ember:0:fire:')) ids = false; }
    const hurt = p.hp < hp, saved = JSON.stringify(G.S ? G.S.w : {}).includes('ember:0:fire');
    G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was;
    return { none, made: true, laid, ids, hurt, saved, left: f.em.fires.length + f.em.shots.length + f.em.waves.length, gone: !G.foes.some((x) => x.type === 'ember'), errs: G.errs.length - e0 };
  });
  t.check('the fire elemental is made on its jump-in alone, lays fire that burns one who stands, and leaves none behind', emb.none && emb.made && emb.laid > 0 && emb.ids && emb.hurt && !emb.saved && emb.left === 0 && emb.gone && !emb.errs, JSON.stringify(emb));

  /* the Faolchú (actors/faolchu.js; Session 3681): made on its jump-ins and nowhere else; it keeps off for eight seconds and
     has come by thirteen; each third lost is another of its ways of fighting and one more lesser one out of its side; a hand
     on a raised shield puts it aside for a moment; and beaten, it leaves its Mark and nothing else of it stands */
  const fao = await page.evaluate(async () => {
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type.startsWith('faolchu')), e0 = G.errs.length;
    G.jump('faolchu'); const was = G.noDraw; G.noDraw = true; const F = (await import('/src/actors/faolchu.js')).Faolchu, f = G.foes.find((x) => x.id === 'faolchu:0'), p = G.player; if (!f) { G.noDraw = was; return { none, made: false }; }
    const on = (secs, fn) => { for (let i = 0; i < 60 * secs && !fn(); i++) { p.hp = p.hpMax; G.step(1 / 60); } return fn(); }, small = () => G.foes.filter((x) => x.type === 'faolchu-torn' && !x.dead).length;
    on(8, () => false); const quiet = f.ai !== 'fight', came = on(5, () => f.ai === 'fight');
    f.hp = f.hpMax * 0.6; const stands = on(12, () => f.fa.phase === 2 && f.fa.up && !f.act), one = small();
    G.hold('block', true); p.stam = p.stamMax || 100; const held = on(1, () => p.block); f.act = null; f.fa.gape = null; f.mode = 'move'; f.pos.x = p.pos.x + p.fx * 3; f.pos.z = p.pos.z + p.fz * 3; f.yaw = p.yaw + Math.PI; F.start(f, 'grasp'); const aside = on(1.2, () => p.guardOff > G.t && !p.block); G.hold('block', false);
    f.hp = f.hpMax * 0.3; const burns = on(12, () => f.fa.phase === 3 && !f.act && f.grounded), two = small();
    f.hp = 0; f.onDie(p, 0, 0); on(6, () => f.gone); const mark = G.S.w.drops.filter((d) => d.id === 'faolchu_mark').length, bare = f.gone && small() === 0;
    G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; return { none, made: true, quiet, came, stands, one, held, aside, burns, two, mark, bare, off: !G.foes.some((x) => x.type.startsWith('faolchu')), errs: G.errs.length - e0 };
  });
  t.check('the Faolchú is made on its jump-ins alone, comes when it should, has its three parts, and leaves its Mark and nothing else', fao.none && fao.made && fao.quiet && fao.came && fao.stands && fao.one === 1 && fao.held && fao.aside && fao.burns && fao.two === 2 && fao.mark === 1 && fao.bare && fao.off && !fao.errs, JSON.stringify(fao));
  /* and where his text has it, the burned village (actors/faolchu-square.js; Session 3690): it keeps off one who stays on the road, is
     upon whoever has come to the square, and with it dead the smoke is thinner */
  const sq = await page.evaluate(async () => {
    const e0 = G.errs.length, was = G.noDraw; G.jump('burned-wolf'); G.noDraw = true; const p = G.player, f = G.foes.find((x) => x.id === 'faolchu:0'), smoke = (await import('/src/render/shared.js')).U.uSmoke.value; if (!f) { G.noDraw = was; return { made: false }; }
    const on = (secs, fn) => { for (let i = 0; i < 60 * secs && !fn(); i++) { p.hp = p.hpMax; G.step(1 / 60); } return fn(); };
    on(12, () => false); const waits = f.ai !== 'fight', thick = smoke.w; G.go(-41, 150, 0); const came = on(9, () => f.ai === 'fight' && !f.air), near = Math.hypot(f.pos.x + 41, f.pos.z - 152) < 16;
    f.hp = 0; f.onDie(p, 0, 0); on(30, () => false); const out = { made: true, waits, came, near, gone: f.gone, clears: smoke.w < thick * 0.5 };
    G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; return { ...out, off: !G.foes.some((x) => x.type.startsWith('faolchu')) && !G.burned && smoke.w === 0, errs: G.errs.length - e0 };
  });
  t.check('the Faolchú waits in the burned village until you reach its square, and with it dead the smoke thins', sq.made && sq.waits && sq.came && sq.near && sq.gone && sq.clears && sq.off && !sq.errs, JSON.stringify(sq));
  /* the creature of ice (actors/ice.js; Session 3592): made on its jump-ins and nowhere else; a piece struck enough comes
     off and lies in shards; at half its health it is the other shape; the ice it leaves takes the feet of one who
     stands on it, and lets them go; and when the fight is left nothing of it lies anywhere, nor in the save */
  const ice = await page.evaluate(async () => {
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type === 'ice'), e0 = G.errs.length;
    G.jump('ice'); const was = G.noDraw; G.noDraw = true; G.run(20, 1 / 30);
    const f = G.foes.find((x) => x.id === 'ice:0'), p = G.player; if (!f) { G.noDraw = was; return { none, made: false }; }
    const bow = !!G.jumps.includes('ice-bow'); G.hold('forward', true); for (let i = 0; i < 60 * 8 && f.ai !== 'fight'; i++) G.step(1 / 60); G.hold('forward', false);
    let slid = false, broke = 0; for (let i = 0; i < 60 * 25 && !(slid && broke); i++) { p.hp = p.hpMax; if (!broke && f.mode === 'move' && !f.act) { const at = f.anim.probe(0, 0, p.pos.clone()), b = p.anim.blade; p.anim.blade = (u, v) => { u.copy(at); v.copy(at); return true; }; G.emit('hit', p, f, 60, { light: true }); p.anim.blade = b; broke = f.ic.heaps.length; } const q = f.ic.ice[0]; if (q && q.t > 0.4 && !p.down) { p.pos.x = q.x; p.pos.z = q.z; } G.step(1 / 60); if (p.slick > 0) slid = true; }
    const gone = f.ic.pc[0] <= 0; f.hp = f.hpMax * 0.45; for (let i = 0; i < 60 * 5 && !(f.ic.form === 'man' && !f.ic.gathering); i++) { p.hp = p.hpMax; G.step(1 / 60); }
    const man = f.ic.form === 'man' && !f.iframe, saved = JSON.stringify(G.S ? G.S.w : {}).includes('ice:0:'), floors = G.Zones.vale.floors.length;
    G.jump('bridge'); G.run(10, 1 / 30); G.noDraw = was; const e = f.ic;
    return { none, made: true, bow, broke, gone, slid, man, saved, let_go: !G.player.slick, left: e.heaps.length + e.ice.length + e.spines.length + e.marks.length + e.debris.length, floor: G.Zones.vale.floors.length === floors - 1, off: !G.foes.some((x) => x.type === 'ice'), errs: G.errs.length - e0 };
  });
  t.check('the creature of ice is made on its jump-ins alone, breaks, takes its second shape, and leaves nothing behind', ice.none && ice.made && ice.bow && ice.broke > 0 && ice.gone && ice.slid && ice.man && !ice.saved && ice.let_go && ice.left === 0 && ice.floor && ice.off && !ice.errs, JSON.stringify(ice));

  /* the camera with a wall at your back (Session 3235): in the inn, a step from the front wall and looking down the room,
     there is no arm to speak of: the body is drawn all the same, and seen through near the lens (Session 3665; until then it
     was held back from the picture), and the view is the hand's alone, in a fight and out of one: the heading and the pitch it set,
     from the arm's own place, with nothing turned or tilted by the wall (Session 3684). And low under the landing,
     looking up, the camera stays under the boards (it stood upstairs, 2.95 m over the floor, until this session).
     Beside the post by the inn's fire, where the critic stopped on 15 Dec, the arm comes to rest: there it ran from
     0.5 to 1.96 m twice a second and the body blinked with it (Session 3243) */
  const near = await page.evaluate(async () => {
    const L = await import('/src/world/layout.js'), h = L.HOUSES.find((q) => q.id === 'inn'), c = Math.cos(h.yaw), s = Math.sin(h.yaw), W = (x, z) => [h.x + x * c + z * s, h.z - x * s + z * c];
    G.jump('inn-room'); G.run(30, 1 / 60); const p = G.player, y = p.pos.y, noDraw = G.noDraw, out = {};
    const D = () => G.cam.pos.distanceTo(G.cam.piv);
    const stand = (lx, lz, yaw, pitch = 0.2) => { const w = W(lx, lz); p.pos.set(w[0], y, w[1]); p.vel.set(0, 0, 0); p.yaw = G.cam.yaw = yaw + h.yaw; G.cam.init = false; for (let i = 0; i < 90; i++) { G.cam.pitch = pitch; G.run(1, 1 / 60); } return D().toFixed(1) + (p.hidden ? ' held back' : ' drawn'); };
    const whole = () => { let n = 0, bad = 0; p.rig.root.traverse((o) => { if (o.isMesh || o.isLine) { n++; if (!o.material.colorWrite || !o.material.depthWrite) bad++; } }); return n > 1 && bad === 0; };
    /* how far the picture's own heading and pitch are from the hand's, in radians, over a second of standing at the wall and turning there */
    const V = new THREE.Vector3(), off = () => { let m = 0; for (let i = 0; i < 60; i++) { G.cam.yaw += 0.01; const yaw = G.cam.yaw, pitch = G.cam.pitch = 0.2 + i * 0.008; G.run(1, 1 / 60); G.cam.c.getWorldDirection(V); m = Math.max(m, Math.abs(Math.asin(V.y) + pitch), Math.abs(Math.sin(Math.atan2(-V.x, -V.z) - yaw)), Math.abs(G.cam.yaw - yaw), Math.abs(G.cam.pitch - pitch)); } return +m.toFixed(3); };
    out.wall = stand(-0.9, -3.4, Math.PI); out.through = +G.cam.near.toFixed(1); out.hand = off(); stand(-0.9, -3.4, Math.PI); G.noDraw = false; G.run(1, 1 / 60); G.noDraw = noDraw; out.whole = whole();
    p.combatT = G.t; out.fight = stand(-0.9, -3.4, Math.PI); p.combatT = -99;
    /* and between a hand's breadth and arm's length: at 1.2 to 1.5 m of arm your back was drawn whole across the picture (the critic, 28 Dec 2026; Session 3923). All that is yours is let through, and nothing of anybody else's */
    { const Z = G.Zones[G.zone], own = Object.prototype.hasOwnProperty.call(Z, 'ray'), ray = Z.ray, { U } = await import('/src/render/shared.js'); out.back = []; for (const arm of [0.8, 1.2, 1.5]) { Z.ray = () => arm + 0.3; stand(-0.9, -1.5, Math.PI / 2); out.back.push(+G.cam.veil.toFixed(2)); if (U.uYou.value.x < G.cam.off + 0.4) out.back.push('short'); } if (own) Z.ray = ray; else delete Z.ray;
      let mine = 0, other = 0; const yours = new Set(); for (const r of [p.rig.root, p.cape && p.cape.mesh]) if (r) r.traverse((o) => yours.add(o)); G.scene.traverse((o) => { if (o.material && o.material.own) { if (yours.has(o) !== !!o.material.own.value) other++; else if (yours.has(o)) mine++; } }); out.own = [mine > 1, other]; }
    stand(-3, 3.0, -Math.PI / 2, -0.3); out.under = +(G.cam.pos.y - y).toFixed(1);
    out.floor = stand(-0.9, -1.5, Math.PI / 2); out.open = G.cam.veil;
    p.pos.set(-60.6, y, 176.9); p.vel.set(0, 0, 0); G.cam.yaw = 2.84; G.cam.pitch = 0.16; G.cam.init = false; G.run(120, 1 / 60);
    let lo = 9, hi = 0, flips = 0, was = p.hidden; for (let i = 0; i < 120; i++) { G.run(1, 1 / 60); lo = Math.min(lo, D()); hi = Math.max(hi, D()); if (p.hidden !== was) { flips++; was = p.hidden; } }
    out.post = { moved: +(hi - lo).toFixed(2), flips, arm: +hi.toFixed(2) }; out.errs = G.errs.length;
    return out;
  });
  t.check('with a wall at your back the camera comes in and sees through you, in a fight and out of one, and looks exactly where the hand has it; out on the floor it is behind you again; your body is always drawn; under the inn’s landing the camera stays under it; beside the post by its fire the arm rests and the body does not blink',
    /^0\.[5-9] drawn$/.test(near.wall) && near.hand < 0.06 && /^0\.[5-9] drawn$/.test(near.fight) && near.through > 1 && near.back.length === 3 && near.back.every((k) => k > 0.6) && near.own[0] && near.own[1] === 0 && near.open === 0 && near.whole && near.under > 0.2 && near.under < 2 && /^[3-4]\.\d drawn$/.test(near.floor) && near.post.moved < 0.05 && near.post.flips === 0 && near.errs === 0, JSON.stringify(near));

  /* a room's own sound (Session 3237; his note of 14 Dec: "sound effects should be different indoors"). Deep in the inn
     the sound is told a room with its door shut, in the doorway a room with its door open, and a step outside it the
     open air. A step on the flags is on stone and on the landing on timber. No sound plays in a test, so what is asked
     of it is what is read */
  const heard = await page.evaluate(async () => {
    const L = await import('/src/world/layout.js'), h = L.HOUSES.find((q) => q.id === 'inn'), c = Math.cos(h.yaw), s = Math.sin(h.yaw), W = (x, z) => [h.x + x * c + z * s, h.z - x * s + z * c];
    G.jump('inn-room'); G.run(30, 1 / 60); const p = G.player, y = p.pos.y, snd = G.sound, was = Object.getOwnPropertyDescriptor(snd, 'ready'), indoors = snd.indoors, out = {}; let last = [];
    Object.defineProperty(snd, 'ready', { get: () => true, configurable: true }); snd.indoors = (room, open) => { last = [room, open < 0.05 ? 'shut' : open > 0.95 ? 'open' : 'ajar']; };
    const at = (lx, lz, up = 0) => { const w = W(lx, lz); p.pos.set(w[0], y + up, w[1]); p.vel.set(0, 0, 0); G.run(150, 1 / 60); return last.join(' ') + ', ' + G.surfaceAt(p.pos.x, p.pos.z).slice(5) + (L.roomAt(p.pos.x, p.pos.z) ? '' : ', no room'); };
    out.deep = at(2.5, 1.5); out.door = at(-1.95, -3.9); out.road = at(-1.95, -6.5); out.landing = at(-3, 3.0, 2.7); out.up = +(p.pos.y - y).toFixed(1);
    snd.indoors = indoors; Object.defineProperty(snd, 'ready', was); out.errs = G.errs.length;
    return out;
  });
  t.check('in the inn the sound is told a room, its door shut deep in it and open in the doorway, and outside it the open air; a step is on stone on its flags and on timber on its landing',
    heard.deep === '1 shut, stone' && heard.door === '1 open, stone' && /^0 shut, \w+, no room$/.test(heard.road) && heard.landing === '1 shut, wood' && heard.up > 2.5 && heard.errs === 0, JSON.stringify(heard));

  /* under a roof it does not rain (Session 3519; world/shelter.js). Two rooms by name, in heavy rain: the common room
     of Hearthwick's inn and Edna's cottage. The drops are counted where the rain's shader puts them: many in the room's
     space and none of them drawn, and still drawn in the street. And the mix is asked for the rain on the roof inside,
     in the roof's voice, and for none of it in the street */
  const dry = await page.evaluate(async () => {
    const S = await import('/src/world/shelter.js'), L = await import('/src/world/layout.js'), R = await import('/src/core/roofrain.js'), out = {};
    const snd = G.sound, was = Object.getOwnPropertyDescriptor(snd, 'ready'), amb = snd.ambience; let mix = {};
    Object.defineProperty(snd, 'ready', { get: () => true, configurable: true }); snd.ambience = (m) => { mix = m; };
    G.jump('rain-inn'); G.run(45, 1 / 30); const p = G.player, y = p.pos.y;
    out.rain = +G.weather.now.rain.toFixed(2);
    out.inn = S.Shelter.count((x, yy, z) => Math.abs(x - 340.8) < 5.6 && Math.abs(z - 372) < 4.9 && yy < y + 2.8);
    out.street = S.Shelter.count((x, yy, z) => Math.abs(x - 340) < 8 && z > 380 && z < 390);
    out.innMix = [+(mix.roof || 0).toFixed(2), +(mix.rain || 0).toFixed(2), R.roofLevels().kind, G.roof];
    p.pos.set(340, G.Land.heightAt(340, 386), 386); p.vel.set(0, 0, 0); G.run(45, 1 / 30); out.streetMix = [+(mix.roof || 0).toFixed(2), +(mix.rain || 0).toFixed(2), G.roof];
    G.jump('rain-porch'); G.run(45, 1 / 30); out.porchMix = [+(mix.roof || 0).toFixed(2), +(mix.rain || 0).toFixed(2), R.roofLevels().kind, G.roof];
    const h = L.HOUSES.find((q) => q.id === 'edna'), c = Math.cos(h.yaw), s = Math.sin(h.yaw), gy = G.Land.heightAt(h.x, h.z);
    G.go(h.x, h.z); G.run(20, 1 / 30);
    out.edna = S.Shelter.count((x, yy, z) => { const dx = x - h.x, dz = z - h.z; return Math.abs(dx * c - dz * s) < h.w / 2 - 0.3 && Math.abs(dx * s + dz * c) < h.d / 2 - 0.3 && yy < gy + 2.9; });
    out.ednaMix = [+(mix.roof || 0).toFixed(2), R.roofLevels().kind, G.roof];
    snd.ambience = amb; Object.defineProperty(snd, 'ready', was); out.errs = G.errs.length;
    return out;
  });
  t.check('under a roof it does not rain: in heavy rain no drop is drawn in the common room of Hearthwick’s inn or in Edna’s cottage, and it still falls in the street; inside, the rain is heard on the roof (tile there, thatch at Edna’s, boards under the forge’s porch) and less of the open air’s, and in the street none of it is on a roof',
    dry.rain > 0.8 && dry.inn.in > 20 && dry.inn.drawn === 0 && dry.street.drawn > 20 && dry.edna.in > 5 && dry.edna.drawn === 0
    && dry.innMix[0] > 0.7 && dry.innMix[1] < dry.streetMix[1] && dry.innMix[2] === 'slate' && dry.innMix[3] === 'wick-inn' && dry.streetMix[0] === 0 && dry.streetMix[2] === null
    && dry.porchMix[0] > 0.2 && dry.porchMix[2] === 'wood' && dry.porchMix[3] === 'forge-porch' && dry.ednaMix[0] > 0.7 && dry.ednaMix[1] === 'thatch' && dry.ednaMix[2] === 'house:edna' && dry.errs === 0, JSON.stringify(dry));

  /* under rock (Session 3404; world/under.js): a place that opts in is told to the sound by its kind and how far in you
     stand. At the back of the cave behind the scarp fall it is a cave, all the way in, with the fall kept; on the beach
     before the fall it is the open air. In the barrow's chamber it is a chamber, and on the turf over it the open air.
     No sound plays in a test, so what is asked of it is what is read */
  const rock = await page.evaluate(async () => {
    const snd = G.sound, was = Object.getOwnPropertyDescriptor(snd, 'ready'), under = snd.under, out = {}; let last = [];
    Object.defineProperty(snd, 'ready', { get: () => true, configurable: true }); snd.under = (kind, k, o) => { last = [kind, +k.toFixed(2), o ? o.keep : null]; };
    try {
      G.jump('falls-cave-in'); G.run(30, 1 / 60); const p = G.player; out.back = last.join(' ') + ', ' + G.under + ', ' + G.surfaceAt(p.pos.x, p.pos.z).slice(5);
      G.jump('falls-cave'); G.run(30, 1 / 60); out.beach = last.join(' ') + ', ' + G.under;
      G.jump('barrow'); G.run(10, 1 / 60);   /* first: the land answers for the region that is loaded */
      const U = await import('/src/world/under.js'), L = await import('/src/world/layout.js'), [x, z] = L.barrowAt(0, 1.5), y = G.Land.heightAt(x, z);
      const a = U.underAt('vale', x, y + 0.8, z), b = U.underAt('vale', x, y + 5.5, z);
      out.barrow = [a && a.kind, a && a.k, b && b.kind].join(' ');
    } finally { snd.under = under; Object.defineProperty(snd, 'ready', was); }
    out.errs = G.errs.length;
    return out;
  });
  t.check('under rock the sound is told the place: a cave, all the way in and the fall kept, at the back of the cave behind the scarp fall, where a step is on stone; the open air on the beach before it; a chamber in the barrow, and the open air on the turf over it',
    rock.back === 'cave 1 falls, falls-cave, stone' && rock.beach === ' 0 , null' && rock.barrow === 'chamber 1 ' && rock.errs === 0, JSON.stringify(rock));

  /* a place's own sound (Session 3245): what the game asks of the falls', the camp's and the gate's beds from where you
     stand, read off the mix it sends; and Bram's hammer, counted off what it asks the sound to play: a ring at each
     blow from ten metres, none while he has stopped to look at you. No sound plays in a test */
  const places = await page.evaluate(async () => {
    const L = await import('/src/world/layout.js'), snd = G.sound, was = Object.getOwnPropertyDescriptor(snd, 'ready'), keep = { ambience: snd.ambience, play: snd.play, music: snd.music, indoors: snd.indoors }, out = {}; let mix = {}, rings = 0;
    Object.defineProperty(snd, 'ready', { get: () => true, configurable: true }); snd.ambience = (m) => { mix = m; }; snd.play = (n) => { if (n === 'anvil') rings++; }; snd.music = () => {}; snd.indoors = () => {};
    G.jump('forge'); G.run(30, 1 / 60); const p = G.player, b = G.folk.find((f) => f.gesture === 'hammer');
    const at = (x, z) => { G.go(x, z, 0); p.vel.set(0, 0, 0); G.run(90, 1 / 60); return ['falls', 'camp', 'gate'].map((k) => mix[k].toFixed(2)).join(' '); };
    const count = (d) => { G.go(b.pos.x - d, b.pos.z, 0); p.vel.set(0, 0, 0); G.run(30, 1 / 60); rings = 0; G.run(600, 1 / 60); return rings; };
    out.ten = count(10); out.three = count(3);
    out.village = at(-40, 150); out.falls = at(-128, -420); out.camp = at(L.SITES.camp.x, L.SITES.camp.z); out.road = at(60, L.SITES.gate.z + 100); out.door = at(60, L.SITES.gate.z + 1);
    Object.assign(snd, keep); Object.defineProperty(snd, 'ready', was); out.errs = G.errs.length;
    return out;
  });
  const num = (s) => s.split(' ').map(Number), [fF, , fG] = num(places.falls), [cF, cC, cG] = num(places.camp), [, rC, rG] = num(places.road), [, , dG] = num(places.door);
  t.check('each place has its own sound: none of them in the village; the falls at their foot and no gate there; the camp’s canvas in the camp, with the gate’s hum under it; the hum alone a hundred metres down the road, and whole at the door; Bram’s anvil rings at each blow from ten metres and not while he looks at you',
    places.village === '0.00 0.00 0.00' && fF > 0.75 && fG === 0 && cF === 0 && cC === 1 && cG > 0.6 && cG < 0.85 && rC === 0 && rG > 0.3 && rG < 0.45 && dG > 0.95 && places.ten >= 8 && places.ten <= 10 && places.three === 0 && places.errs === 0, JSON.stringify(places));

  /* the voices of a room are its people's (Session 3621; core/chatter.js has the rule, game/voices.js who talks). Twice the people is
     three or four decibels more, and a great crowd is held; the village's inn of an evening is heard talking, from in it and through
     its wall; a fright silences it and it takes up again; and at four in the morning there is nobody to hear */
  const voices = await page.evaluate(async () => {
    const { loudness } = await import('/src/core/chatter.js'), { Voices } = await import('/src/game/voices.js'), { S } = await import('/src/game/state.js'), out = {};
    const crowd = (n) => loudness([...Array(n)].map((_, i) => ({ id: i, x: Math.cos(i) * 4, y: 0, z: Math.sin(i) * 4, vol: 0.9 })), { x: 0, y: 0, z: 0, yaw: 0 }, 9).total, db = (a, b) => +(20 * Math.log10(a / b)).toFixed(1);
    out.none = crowd(0); out.twice = [db(crowd(4), crowd(2)), db(crowd(10), crowd(5)), db(crowd(20), crowd(10))]; out.held = db(crowd(400), crowd(200));
    G.jump('inn-evening'); G.run(40, 0.05); const p = G.player, talk = () => Voices.now().rows.filter((r) => r.manner !== 'snore' && r.manner !== 'hum'), hush = () => { const r = talk(); return [Math.min(...r.map((q) => q.hush)), Math.max(...r.map((q) => q.hush))].map((v) => +v.toFixed(1)); };
    const inn = talk(); out.inn = inn.length; out.walls = inn.filter((r) => r.wall > 0).length; out.before = hush(); Voices.hush(p.pos.x, p.pos.z, 45, 4, 3); G.run(40, 0.05); out.struck = hush(); G.run(220, 0.05); out.after = hush();
    G.go(-49, 171, 0); G.run(10, 0.05); const road = talk().filter((r) => r.wall > 0.3); out.road = road.length;
    G.jump('inn-room'); S.w.time = G.sky.hour = 4; G.run(60, 0.05); out.late = talk().length; out.errs = G.errs.length; return out;
  });
  t.check('a room sounds as full as it is: nobody is silence, twice the people is 3 to 4 dB more and a great crowd is held; the village’s inn of an evening is heard, and through its wall from the road; a fright silences it and it takes up again; at four in the morning it is silent',
    voices.none === 0 && voices.twice.every((d) => d >= 2.9 && d <= 4.1) && Math.abs(voices.held) < 0.2 && voices.inn >= 5 && voices.walls === 0 && voices.before[1] === 0 && voices.struck[0] > 0.9 && voices.after[1] === 0 && voices.road >= 5 && voices.late === 0 && voices.errs === 0, JSON.stringify(voices));

  /* the cave behind the vale's falls (Session 3428; world/valecave.js): a pocket under the cliff, entered by water. From
     its jump-in on the pool's bank one swims through the fall, along the flooded passage and up onto the beach, where
     the chest `falls` stands and throws what it holds onto dry shingle; the rock holds a jumper in; and the cliff over
     it is the land it was */
  const vcave = await page.evaluate(async () => {
    const V = await import('./src/world/valecave.js'), Land = await import('./src/world/land.js');
    const p = G.player, dt = 1 / 60, was = G.noDraw; G.noDraw = true;
    G.jump('falls-swim'); G.run(30, dt); const out = { bank: G.zone === 'vale' && p.wet < 0.05 && !p.steep && !G.under };
    const to = (tx, tz, max) => { for (let i = 0; i < max && Math.hypot(tx - p.pos.x, tz - p.pos.z) > 0.6; i++) { p.yaw = G.cam.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); G.hold('forward', true); G.run(1, dt); } G.hold('forward', false); };
    to(-140, -416, 900); to(-140, -424, 400); const L = V.VCAVE.line; let swum = 0;
    for (const q of L.slice(0, -2)) { const z0 = p.pos.z, x0 = p.pos.x; to(q[0], q[1], 400); if (p.wet > 1.2) swum += Math.hypot(p.pos.x - x0, p.pos.z - z0); }
    to(-131.7, -447, 300); G.run(80, dt); out.swum = swum > 15; out.beach = +p.pos.y.toFixed(1); out.dry = p.wet === 0; out.heard = G.under;
    const c = G.chests.find((q) => q.def.id === 'falls'); out.prompt = !!(G.prompt && G.prompt.type === 'chest' && G.prompt.c === c);
    G.tap('interact'); G.run(240, dt); const lying = G.S.w.drops.filter((d) => Math.hypot(d.x - c.def.x, d.z - c.def.z) < 6);
    out.loot = lying.length > 0 && lying.every((d) => V.vcaveFloor(d.x, d.z) > 0.4 && V.vcaveAt(d.x, d.z).d < 3.2);
    let top = 0; for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { p.yaw = G.cam.yaw = yaw; G.hold('forward', true); G.tap('jump'); for (let k = 0; k < 90; k++) { G.run(1, dt); top = Math.max(top, p.pos.y); } G.hold('forward', false); }
    out.held = top < 5.5 && p.pos.y < 1 && V.vcaveAt(p.pos.x, p.pos.z).d < 4.2 && G.under === 'vale-falls-cave';
    G.jump('falls-beach'); G.run(30, dt); out.inside = G.under === 'vale-falls-cave' && Math.abs(p.pos.y - V.vcaveStand().y) < 0.05 && p.wet === 0;
    G.go(-140, -445, 0); G.run(20, dt); out.over = V.vcaveAt(p.pos.x, p.pos.z).d < 1.5 && Math.abs(p.pos.y - Land.heightAt(p.pos.x, p.pos.z)) < 0.3 && p.pos.y > 40 && !G.under;
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('the cave behind the vale’s falls: from its jump-in on the bank the fall is swum through and fifteen metres and more of flooded passage beyond it, the beach is dry, the chest there is the old one and throws what it holds onto the shingle, the rock holds a jumper in, and the cliff overhead is stood on as before',
    vcave.bank && vcave.swum && vcave.beach > 0.4 && vcave.beach < 0.8 && vcave.dry && vcave.heard === 'vale-falls-cave' && vcave.prompt && vcave.loot && vcave.held && vcave.inside && vcave.over && vcave.errs === 0, JSON.stringify(vcave));

  /* the battle music (Session 3450): the pieces as written (these six are among them, and a new one breaks nothing here; Session 3911) fit their bars and their instruments, and the rule gives
     each its fight, by the kinds named here */
  const war = await page.evaluate(async () => {
    const Sc = await import('/src/core/battle-scores.js'), W = await import('/src/game/war.js'), f = W.pieceFor;
    return { faults: Sc.faults(), pieces: Sc.PIECE_KEYS.join(), rule: [f(['wolf', 'wolf'], 'vale'), f(['bear'], 'vale'), f(['duelist'], 'vale'), f(['dead'], 'gate'), f(['bandit', 'bandit', 'archer', 'chief'], 'vale'), f(['warden'], 'gate', 'warden'), f(['dead'], 'crypt'), f(['titan'], 'titan', 'titan')].join() };
  });
  t.check('the battle music: its written pieces are there with nothing out of place in any, and a wolf pack, a bear, the Duelist, the gate’s hall, a band of four, the Warden and the giant are each given theirs', !war.faults.length && ['skirmish', 'beast', 'duel', 'battle', 'dread', 'chase'].every((k) => war.pieces.split(',').includes(k)) && war.rule === 'skirmish,beast,duel,battle,battle,dread,skirmish,giant', JSON.stringify(war));

  /* the Deepwood's music (Session 3494): its three pieces as written fit their bars and their instruments and each has
     the region's figure in it, each is thinner by night, and each of its own three jump-ins stands where its piece plays */
  const woodMusic = await page.evaluate(async () => {
    const W = await import('/src/core/wood-scores.js'), { DEEPWOOD } = await import('/src/world/deepwood.js'), { JUMPS } = await import('/src/game/jumps.js');
    const notes = (P, night) => W.rowsOf(P).filter((r) => W.plays(P, r[5], 0, night)).length;
    return { faults: W.faults(), pieces: W.WOOD_KEYS.join(), thin: W.WOOD_KEYS.map((k) => notes(W.WOOD[k], 1) < notes(W.WOOD[k], 0)).join(), long: W.WOOD_KEYS.map((k) => Math.round(W.WOOD[k].cycle * W.WOOD[k].beats * 60 / W.WOOD[k].bpm)).join(),
      at: ['wood-music-road', 'wood-music-wood', 'wood-music-deep'].map((id) => DEEPWOOD.music(JUMPS[id].at[0], JUMPS[id].at[1])).join() };
  });
  t.check('the Deepwood’s music: three written pieces with nothing out of place and the region’s four notes in each, each thinner by night and minutes long before it is the same again, and its three jump-ins stand on the road, in the open wood and under the great trees', !woodMusic.faults.length && woodMusic.pieces === 'wood-road,wood-open,wood-deep' && woodMusic.thin === 'true,true,true' && woodMusic.long.split(',').every((x) => +x >= 180) && woodMusic.at === 'wood-road,wood-open,wood-deep', JSON.stringify(woodMusic));
  /* Hearthwick's music (Session 3523): its four pieces as written, the two that are one tune heard from inside and
     outside keeping one clock, and the town's piece chosen by place and hour with an edge that is not a line */
  const townMusic = await page.evaluate(async () => {
    const T = await import('/src/core/town-scores.js'), M = await import('/src/game/townmusic.js'), H = await import('/src/world/hearthwick.js'), Land = await import('/src/world/land.js'), { JUMPS } = await import('/src/game/jumps.js');
    G.jump('hearthwick-music-inn'); G.run(10, 1 / 30); const p = G.player, I = H.AT.inn, names = Land.region().names;
    const out = { faults: T.faults(), pieces: T.TOWN_KEYS.join(), inn: Land.region().music(p.pos.x, p.pos.z), door: M.wickMood(I.door[0], I.door[1], I.F, 18.5, names), roof: M.wickMood(I.room[0], I.room[1], I.F + 6, 18.5, names) };
    out.hours = [12, 20, 23, 3].map((h) => M.wickMood(I.room[0], I.room[1], I.F, h, names)).join();
    const j = JUMPS['hearthwick-music'].at, at = (x) => M.wickMood(x, j[1], 43, 12, names) || Land.region().music(x, j[1]);
    M.wickMood(900, 0, 0, 12, names); out.walk = [j[0], 440, 420, 440, 470].map(at).join();
    return out;
  });
  t.check('Hearthwick’s music: four written pieces with nothing out of place; the road’s tune outside the town and the town’s inside it, changing further out on the way back than on the way in; the inn’s by evening inside the inn only; nearly nothing late', !townMusic.faults.length && townMusic.pieces === 'wick-day,wick-eve,wick-inn,wick-late' && townMusic.inn === 'wick-inn' && townMusic.door === 'wick-eve' && townMusic.roof === 'wick-eve' && townMusic.hours === 'wick-day,wick-inn,wick-late,wick-late' && townMusic.walk === 'wood-road,wood-road,wick-day,wick-day,wood-road', JSON.stringify(townMusic));

  /* Ironhaven's music (Session 3570): its three pieces as written, and the wall's edge, which is not a line */
  const ironMusic = await page.evaluate(async () => {
    const S = await import('/src/core/iron-scores.js'), M = await import('/src/game/ironmusic.js'), { IRONHAVEN } = await import('/src/world/ironhaven.js'), { JUMPS } = await import('/src/game/jumps.js'), { Sound } = await import('/src/core/audio.js');
    const b = JUMPS['ironhaven-music'].at, at = (z) => M.ironMood(0, z, 12);
    return { faults: S.faults(), brow: IRONHAVEN.music(b[0], b[1]), walk: [200, -78, -84, -95, -84, -70, -60].map(at).join(), hours: (at(-200), [12, 18.4, 18.6, 3, 6].map((h) => M.ironMood(0, -200, h)).join()), known: Object.keys(Sound.wood().pieces).filter((k) => /^iron/.test(k)).join() };
  });
  t.check('Ironhaven’s music: three written pieces with nothing out of place; the city seen from outside its wall and its tune within, changing further out on the way back than on the way in; the night’s after half past six', !ironMusic.faults.length && ironMusic.known === 'iron-seen,iron-day,iron-night' && ironMusic.brow === 'iron-seen' && ironMusic.walk === 'iron-seen,iron-seen,iron-seen,iron-day,iron-day,iron-day,iron-seen' && ironMusic.hours === 'iron-day,iron-day,iron-night,iron-night,iron-day', JSON.stringify(ironMusic));
  /* the Mark's (Session 4045): asked of the module alone, the region not raised */
  const markMusic = await page.evaluate(async () => {
    const S = await import('/src/core/mark-scores.js'), { SOUNDS, AIR } = await import('/src/world/mark-sounds.js'), P = await import('/src/world/mark-plan.js'), m = (s, w, h = 11) => SOUNDS.music(...P.on(s, w), h);
    const [x, z] = P.on(310, -140), [ox, oz] = P.on(700, -500), a = AIR.heardAt(x, 3, z, 11), o = AIR.heardAt(ox, 120, oz, 11);
    const { parse } = await import('/src/core/battle-scores.js'), high = (id) => Math.max(...S.MARKS[id].staves.filter((q) => !['gd', 'bd', 'tp', 'cw', 'roll'].includes(q[0])).flatMap((q) => parse(q[2]).rows.flatMap((r) => r[1]))), hard = ['mark-day', 'mark-night'].map((id) => [S.MARKS[id].bpm <= 60, high(id) <= 64, !S.MARKS[id].staves.some((q) => ['cp', 'hp', 'fid', 'vns', 'fl', 'tab'].includes(q[0]))]).flat().every(Boolean);
    return { hard, faults: S.faults(), walk: [m(306, 0), m(306, -80), m(306, -120), m(306, -300), m(306, -345), m(306, -320), m(306, -300), m(306, -70), m(306, -40)].join(), dark: [m(306, -200, 18.4), m(306, -200, 18.6), m(306, -370, 23), m(700, -500, 23)].join(), port: SOUNDS.music(P.PORT.x, P.PORT.z, 11), arch: [AIR.archK(x, 3, z) > 0.9, AIR.archK(x, 40, z)].join(), heard: a.fall > 0.5 && a.lap > 0.5 && a.snow < 0.2 && o.snow > 0.8 && !o.fall && !o.lap };
  });
  t.check('the Mark’s music: its written pieces with nothing out of place; the open snow’s outside its towns, the city’s within and in the port, the keep’s on its crag, each kept a little past the line; the night’s after half past six; the city’s two are slow and low, with nothing plucked in them; and under the arches the river is heard and the wind is not', markMusic.hard && !markMusic.faults.length && markMusic.walk === 'mark-snow,mark-snow,mark-day,mark-day,mark-keep,mark-keep,mark-day,mark-day,mark-snow' && markMusic.dark === 'mark-day,mark-night,mark-keep,mark-snow' && markMusic.port === 'mark-day' && markMusic.arch === 'true,0' && markMusic.heard, JSON.stringify(markMusic));

  /* indoors there, and the giant's music (Session 4050): asked of the modules, nobody in the hall */
  const markIn = await page.evaluate(async () => {
    const { AIRS, hallAt } = await import('/src/world/mark-sounds-in.js'), { MARKS } = await import('/src/core/mark-scores.js'), { SIGNS } = await import('/src/game/giantmusic.js'), { PIECES } = await import('/src/core/battle-scores.js'), { MARK_PARTS } = await import('/src/world/mark-parts.js');
    const ids = MARK_PARTS.flatMap((q) => (q.rooms || []).map((r) => r.id)), a = hallAt(0, 0, 60, 0), b = hallAt(0, 0, 60, 3), from = (l) => [...new Set(l.map((r) => (r[3] && r[3].from) || 0))].sort().join('');
    return { lost: Object.keys(AIRS).filter((k) => !ids.includes(k)), borne: a.bear > 0.5 && b.bear < 0.2 && b.vast === 1 && !b.chain, voices: from(MARKS['mark-hum'].staves), parts: from(PIECES.giant.body.staves), signs: ['palm', 'fists', 'slap'].every((k) => { const l = SIGNS[k](); return l.length && l.every(([u, v]) => v - u > 0.3 && v - u < 1.5); }) };
  });
  t.check('indoors on the Mark: every room given a bed is there; the gate’s hall is heard to carry its load until it does not; the hum has a voice for each of three faces and the giant’s piece something more for each part of his fight, and it knows when his hands fall', !markIn.lost.length && markIn.borne && markIn.voices === '0123' && markIn.parts === '023' && markIn.signs, JSON.stringify(markIn));

  /* the Vault of the Tide (Session 3649): its two pieces as written, the drain's as long as the drain; and its round wall's recesses,
     each a sill, a back and a head to one who stands in it, with the water never over the head of it while it is lifted out.
     And the ledge half way up its well (Session 3655): stepped off onto as the water passes, it is dry while the water goes on */
  const vault = await page.evaluate(async () => {
    const S = await import('/src/core/vault-scores.js'), P = await import('/src/world/ironhaven-vault-plan.js'), D = S.VAULT['vault-drain'], T = P.T;
    G.jump('ironhaven-vault'); G.run(20, 1 / 30); G.S.w.tide = { in: false, at: -1e9 }; const p = G.player; let n = 0, held = 0;
    for (const q of P.plates()) if (n < 6 || q.i % 6 === 0) { n++; p.hp = p.hpMax; p.vel.set(0, 0, 0); p.pos.set(q.x, q.y + 0.1, q.z); for (const out of [1, 0]) { G.cam.yaw = p.yaw = Math.atan2(-Math.sin(q.a), Math.cos(q.a)) + (out ? 0 : 0.8); G.hold('forward', true); G.run(20, 1 / 30); G.hold('forward', false); } const r = Math.hypot(p.pos.x, p.pos.z); if (Math.abs(p.pos.y - q.y) < 0.2 && r > T.R && r < T.R + T.inset) held++; }
    { const day = G.sky.dayLength || 2400; let s = 0; while (P.curve(s, true) < 26) s += 0.1; p.hp = p.hpMax; p.vel.set(0, 0, 0); p.pos.set(-13.5, 24.75, 105.5); G.S.w.tide = { in: true, at: (G.S.w.day || 0) * day + G.sky.hour / 24 * day - s }; G.cam.yaw = p.yaw = Math.PI; G.hold('forward', true); G.run(100, 1 / 30); G.hold('forward', false); G.run(170, 1 / 30); }
    /* …for its flood door has shut (Session 3678). The valve lets the room fill, the door swings, and one is borne up; the ebb empties it; and
       at the next flood it stands open again, and shuts before one who only rides by */
    const F = await import('/src/world/ironhaven-vault-flooddoor.js'), spotBy = (await import('/src/game/play.js')).spotOf, W0 = await import('/src/world/ironhaven-vault-tide.js'), top = () => G.Zones['iron-vault'].tide.top(-13.5, 105.5), door = {};
    const ledge = Math.abs(p.pos.y - T.niche.y) < 1 && !p.wet && top() > 33 && F.doorState().k === 1 && F.doorState().inside;
    { const run = (s) => { G.run(s * 30, 1 / 30); }, v = spotBy('vault:flood-valve'), w = spotBy('vault:flood-wheel'), still = (into) => { G.S.w.tide = { in: into, at: -1e9 }; }; door.valve = v.when() && !w.when(); v.act(); run(40); door.up = p.pos.y > 50 && p.hp === p.hpMax && !F.doorState().inside; W0.ringTide(); run(70); door.dry = F.doorState().k === 0 && !F.doorState().flood; p.pos.set(-13.5, 30, 115); p.vel.set(0, 0, 0); W0.ringTide(); run(70); door.kept = F.doorState().k === 1 && !p.wet;
      still(false); run(1); door.wheel = w.when() && !v.when() && F.doorState().k === 1; w.act(); run(6); door.open = F.doorState().k === 0; }
    /* the last pool, below the hall (Session 3656): with the great bell struck it goes to a hand of water; one who is on its floor when
       the water comes back is lifted out of it and set down by the quay unhurt, with the ride on or without it */
    const V = await import('/src/world/ironhaven-vault-tide.js'), Q = await import('/src/world/ironhaven-vault-deep.js'), deep = { low: Q.deepY() };
    G.jump('ironhaven-vault-home'); G.run(5, 1 / 30); G.S.w.flags.vault_deep = true; deep.low = +(Q.deepY() - T.deep.y).toFixed(2); deep.on = +(p.pos.y - T.deep.y).toFixed(1); const k = G.player; k.hp = k.hpMax;
    const { Wake, waken } = await import('/src/world/ironhaven-greatgate-wake.js'), says = []; const heard = (what) => says.push(what); G.on('gatelight', heard);
    /* the great gate there (Session 3833): a save made with the creature dead finds it open; one who has seen it fall sees it wake, and cannot go in until it has; and nobody is held once it has given */
    deep.loaded = Wake.t > 1e8; waken(); const walk = (n) => { G.cam.yaw = -Math.PI / 2; G.hold('forward', true); for (let i = 0; i < n * 30 && G.zone === 'iron-vault'; i++) G.step(1 / 30); G.hold('forward', false); G.run(75, 1 / 30); }; walk(6); deep.shut = G.zone === 'iron-vault' && k.pos.x < 46; G.run(14 * 30, 1 / 30); G.go(39, 25, -Math.PI / 2); k.pos.y = T.deep.y;
    /* through the water that stands in it is where it keeps its seal (Session 3960): one who comes out with nothing done is left on the pool's floor; one who holds the wedge to the end has the gate's power, and is carried home when they come out */
    const back = () => { G.go(0, 17, Math.PI); k.pos.y = 0; G.cam.yaw = Math.PI; G.hold('forward', true); for (let i = 0; i < 240 && G.zone === 'iron-heart'; i++) G.step(1 / 30); G.hold('forward', false); G.run(75, 1 / 30); };
    walk(8); const went = G.zone === 'iron-heart'; back(); deep.left = went && G.zone === 'iron-vault' && Math.abs(k.pos.y - T.deep.y) < 1 && !G.S.w.flags.water_answered && !G.S.w.tide.in && !says.length; G.go(39, 25, -Math.PI / 2); k.pos.y = T.deep.y; walk(8);
    G.go(0, -10.6, 0); k.pos.y = 0; G.run(15, 1 / 30); G.hold('interact', true); G.run(30, 1 / 30); G.hold('interact', false); G.run(20, 1 / 30); const early = !G.Sealing.scene && !(G.S.w.gates || {}).uisce; G.hold('interact', true); G.run(90, 1 / 30); const act = G.Sealing.scene; let secs = act ? act.t : 0; for (let i = 0; i < 1200 && G.Sealing.scene; i++) { if (i % 60 === 0) G.hold('interact', i % 120 === 0); G.step(1 / 30); if (G.Sealing.scene) secs = act.t; } G.hold('interact', false); deep.whole = secs > 27 && act.marks.has('he') && act.marks.has('turned'); /* (nobody can pass it over, whatever is held; and he is seen in it: Session 3994) */
    deep.in_ = early && G.zone === 'iron-heart' && G.S.w.gates.uisce === 'mend' && !!G.S.w.flags.water_answered && says.join() === 'water' && G.S.c.spell === 'spring' && G.S.c.casts.uisce === 'mend'; /* and he comes (Session 4083): the seal offers nothing until he is heard, he is before one who walks past, says his last line and is gone */ { const { Talk } = await import('/src/game/quests.js'), St = G.Stranger; G.run(5, 1 / 30); deep.he = [!!St.him, G.Sealing.offers().length]; G.go(1.4, -0.6, Math.PI); k.pos.y = 0; G.run(6, 1 / 30); deep.he.push(Talk.id, Talk.nid); for (let i = 0; Talk.id && i < 14; i++) { Talk.pick(0); G.run(4, 1 / 30); } G.run(120, 1 / 30); deep.he.push(!!St.him, !!(G.S.c.stranger.uisce || {}).done, G.Sealing.offers().length); deep.in_ = deep.in_ && deep.he.join() === 'true,0,stranger-uisce,m1,false,true,1'; } back(); deep.free = G.zone === 'iron-vault' && !k.rapt && G.S.w.tide.in; let under = 0; for (let i = 0; i < 82 * 30; i++) { G.step(1 / 30); if (k.waterY - k.pos.y > 2.4) under++; } deep.read = deep.loaded && deep.shut && deep.left && deep.whole && deep.in_ && deep.free; deep.under = under; deep.up = k.pos.y > 56 && Math.hypot(k.pos.x, k.pos.z + 58) < 16; deep.hurt = Math.round(k.hpMax - k.hp); deep.in = V.isIn();
    return { deep, ledge, door, faults: S.faults(), off: Math.abs(D.beats * 60 / D.bpm - T.SECS) < 1e-6, n, held, plates: P.plates().length };
  });
  t.check('the Vault of the Tide: two written pieces with nothing out of place, the drain’s exactly as long as the drain; and the arches of its wall hold one who stands in them and walks at the back; its last pool goes to a hand of water, and the great gate there wakes when the creature falls, stands open to whoever comes later, lets one who walks into its water through to its seal, gives its power to one who mends that and nothing to one who does not, and then the tide lifts them from its floor to the quay unhurt and never under; and one who swims off the ride at the ledge in its well is left dry there behind its flood door as the water goes on up, let out by the valve into the water and by the wheel without it', vault.ledge && Object.keys(vault.door).length === 6 && Object.values(vault.door).every(Boolean) && vault.deep.low < 0.3 && vault.deep.read && vault.deep.up && vault.deep.under === 0 && vault.deep.hurt === 0 && vault.deep.in && !vault.faults.length && vault.off && vault.n > 6 && vault.held === vault.n, JSON.stringify(vault));

  /* music by the hour (Session 3246): what the open air's music and the village's would play over a long stretch at an
     hour, counted with nothing sounded (Sound.audition). The music is made as it goes, so these are shares and means
     over twelve thousand steps, with room to spare: by night the vale has no whistle, no B natural (the sixth is
     flattened) and a harp well down; at dawn the whistle has far more of it than at noon. The village late has no
     tune and goes slower; in the evening it has more tune than by day. */
  const hours = await page.evaluate(async () => {
    const N = 12000, pc = (n) => ((n % 12) + 12) % 12, mean = (a) => a.reduce((s, r) => s + r[1], 0) / Math.max(a.length, 1), out = {};
    const vale = (h, night) => { const V = G.sound.audition('vale', N, h, night), harp = V.filter((r) => r[0] === 'harp' && r[1] > 52); return { whistle: V.filter((r) => r[0] === 'whistle').length, harp: +mean(harp).toFixed(1), bNat: V.filter((r) => pc(r[1]) === 11).length, n: V.length }; };
    const village = (h) => { const V = G.sound.audition('village', N, h, h > 18 || h < 6 ? 1 : 0); return { whistle: V.filter((r) => r[0] === 'whistle').length, slow: +(V.filter((r) => r[3] > 1).length / Math.max(V.length, 1)).toFixed(2), n: V.length }; };
    out.noon = vale(12, 0); out.night = vale(3, 1); out.dawn = vale(6.5, 0); out.day = village(12); out.eve = village(19.5); out.late = village(23);
    /* and the glass's is a piece someone wrote, played from its rows (Session 3284): the same notes every time, in
       order, the whole of it, and then again from its first */
    const { SCORES } = await import('/src/core/scores.js'), P = SCORES.gym2, lap = (P.beats + 9) * 4, A = G.sound.audition('glass', lap + 8, 6, 1), B = G.sound.audition('glass', lap + 8, 12, 0);
    out.glass = [A.slice(0, 4).map((r) => r.slice(0, 2).join('')).join(), A.filter((r) => r[2] < lap).length === P.notes.length, A.filter((r) => r[2] < lap).every((r, i) => r[1] === P.notes[i][1]), A.find((r) => r[2] >= lap)[1], JSON.stringify(A) === JSON.stringify(B)].join(' ');
    /* its recorded notes are files, and a missing one is not heard as missing: the made piano plays instead. So they are counted */
    const { RECORDED } = await import('/src/core/piano.js'); out.files = (await Promise.all(Object.values(RECORDED.notes).map((n) => fetch(new URL(RECORDED.from + n + '.mp3', new URL('src/core/piano.js', document.baseURI))).then((r) => r.ok && r.arrayBuffer().then((b) => b.byteLength > 20000), () => false)))).filter(Boolean).length;
    out.errs = G.errs.length;
    return out;
  });
  t.check('the music goes by the hour, and the glass’s is a written piece played whole and then again, with every recorded note of its piano there: by night the vale’s has no whistle, no B natural and its harp well down, and at dawn the whistle has far more of it than at noon; the village late has no tune and goes slower, and in the evening has more tune than by day',
    hours.noon.whistle > 50 && hours.noon.bNat > 50 && hours.night.whistle === 0 && hours.night.bNat === 0 && hours.night.n > 200 && hours.night.harp < hours.noon.harp - 5 && hours.dawn.whistle > hours.noon.whistle * 1.8 &&
    hours.day.whistle > 200 && hours.day.slow === 0 && hours.late.whistle === 0 && hours.late.slow === 1 && hours.late.n > 200 && hours.eve.whistle > hours.day.whistle * 1.2 && hours.glass === 'piano43,piano59,piano64,piano67 true true 43 true' && hours.files === 15 && hours.errs === 0, JSON.stringify(hours));

  /* a named foe's blows land (his note of 10 Dec 2026: the Warden's lunge and its backhand passed over your head, and
     had since the game began). Each blow of the vale's three named foes is begun as the foe begins it, from the near
     and from the far of its reach, at one standing still before it. Its weapon must meet the body: the slam's quake is
     left out */
  const lands = await page.evaluate(() => {
    const miss = []; let thrown = 0;
    for (const [jump, id] of [['warden', 'warden'], ['watchtower', 'ruin:chief'], ['greywood', 'alpha']]) {
      G.jump(jump); G.run(10, 1 / 30);
      const p = G.player, f = G.foes.find((x) => x.id === id), hx = f.pos.x, hz = f.pos.z;
      for (const x of G.foes) if (x !== f) { x.sight = 0; x.update = () => {}; x.pos.x += 80; }
      f.quake = () => {}; f.aggro(); G.run(60, 1 / 60);
      for (const mv of f.moves) for (const k of [0.2, 0.8]) {
        const lo = Math.max(0.6, (mv.minRange || 0) - f.radius - p.radius + 0.3), hi = Math.max(lo + 0.5, mv.range * 0.94 - f.radius - 0.2), d = lo + (hi - lo) * k + f.radius + p.radius;
        f.act = null; f.mode = 'move'; f.release(); f.pos.x = hx; f.pos.z = hz; f.vel.set(0, 0, 0); f.yaw = 0; f.cool = 99;
        p.act = null; p.mode = 'move'; G.go(hx + f.fx * d, hz + f.fz * d, 0); p.yaw = p.yawTo(f); G.run(4, 1 / 60); f.yaw = f.yawTo(p); f.pos.x = hx; f.pos.z = hz; p.hp = p.hpMax;
        const a = f.begin(mv, p, f.dist(p)); let n = 0;
        while (f.act === a && n++ < 400) { if (p.mode !== 'move') { p.mode = 'move'; p.act = null; } p.vel.x = 0; p.vel.z = 0; G.run(1, 1 / 60); }
        thrown++; if (p.hp >= p.hpMax) miss.push(f.name + ' ' + mv.name + ' from ' + (d - f.radius - p.radius).toFixed(1) + ' m');
      }
    }
    return { thrown, miss };
  });
  t.check('every blow of the Warden, the Toll-keeper and the Old Wolf, begun at one standing still in its reach, lands', lands.thrown >= 18 && lands.miss.length === 0, JSON.stringify(lands));

  const ends = await page.evaluate(() => {
    const read = () => ({ spell: G.S.c.spell + ':' + G.S.c.casts.gaoth, corrupt: G.S.w.corrupt, walking: G.foes.filter((f) => f.id.startsWith('torn:')).length, stage: G.S.c.quests.strange_markings.s, brand: G.S.c.equip.weapon });
    G.jump('torn'); G.run(10, 1 / 30); const torn = read(); G.jump('sealed'); G.run(10, 1 / 30); const sealed = read();
    return { torn, sealed };
  });
  t.check('the two vales after the ring differ as the choice does', ends.torn.spell === 'still:take' && ends.torn.corrupt === 3 && ends.torn.walking === 4 && ends.torn.stage === 30
    && ends.sealed.spell === 'still:mend' && ends.sealed.corrupt === 0 && ends.sealed.walking === 0 && ends.sealed.brand === 'warden_brand', JSON.stringify(ends));

  // the glide is a prototype that only a jump-in grants (Session 3156): it flies, it costs, and no ordinary game has it
  const fly = await page.evaluate(() => {
    const I = G.Input, p = G.player; G.jump('glide'); G.run(45, 1 / 30);
    const y0 = p.pos.y, z0 = p.pos.z; I.sim('forward', true); G.run(75, 1 / 60); I.sim('jump', true); G.run(240, 1 / 60);
    const mid = { gliding: p.gliding, pose: p.st.mode, vy: p.vel.y, speed: Math.hypot(p.vel.x, p.vel.z), mp: p.mp, far: p.pos.z - z0, rise: p.pos.y - y0 };
    /* with the sprint held: quicker, for more magicka, sinking no faster (his note of 21 Dec 2026; Session 3348) */
    I.sim('sprint', true); G.run(120, 1 / 60); const m0 = p.mp; G.run(60, 1 / 60); const quick = { gliding: p.gliding, speed: Math.hypot(p.vel.x, p.vel.z), burn: m0 - p.mp, vy: p.vel.y }; I.sim('sprint', false);
    I.sim('jump', false); G.run(20, 1 / 60); const go = { gliding: p.gliding, vy: p.vel.y };
    I.sim('forward', false); G.jump('crypt'); G.run(30, 1 / 30);
    return { mid, quick, go, plain: p.canGlide, errs: G.errs.length };
  });
  t.check('the glide bears a body forward on magicka, sinking slowly, goes quicker for more of it with the sprint held, and lets go when jump does', fly.quick.gliding && fly.quick.speed > 17.5 && fly.quick.speed < 19 && Math.abs(fly.quick.burn - 11.25) < 0.4 && Math.abs(fly.quick.vy + 1.5) < 0.2 && fly.mid.gliding && fly.mid.pose === 'glide' && Math.abs(fly.mid.vy + 1.5) < 0.2 && fly.mid.speed > 10
    && fly.mid.mp < 190 && fly.mid.far > 35 && fly.mid.rise < 1.5 && !fly.go.gliding && fly.go.vy < -4 && !fly.plain && fly.errs === 0, JSON.stringify(fly));

  // his 2B (8 Dec): the glide is feathered, not leaned on. Let go and you drop, hold again and you are caught, and
  // with the magicka gone nothing holds you up: the fall is whole, at a speed that hurts
  const fall = await page.evaluate(() => {
    const I = G.Input, p = G.player; G.jump('glide'); G.run(45, 1 / 30);
    I.sim('forward', true); G.run(75, 1 / 60); I.sim('jump', true); G.run(90, 1 / 60);
    I.sim('jump', false); G.run(45, 1 / 60); const drop = p.vel.y, kept = p.mp;
    I.sim('jump', true); G.run(60, 1 / 60); const caught = { gliding: p.gliding, vy: p.vel.y, mp: p.mp };
    p.mp = 1; G.run(90, 1 / 60); const dry = { gliding: p.gliding, vy: p.vel.y, mp: p.mp, grounded: p.grounded };
    I.sim('jump', false); I.sim('forward', false); G.jump('crypt'); G.run(30, 1 / 30);
    return { drop, kept, caught, dry };
  });
  t.check('a glider who lets go drops and is caught on holding again, and one whose magicka is spent falls whole', fall.drop < -15 && fall.caught.gliding && Math.abs(fall.caught.vy + 1.5) < 0.2
    && fall.caught.mp > fall.kept - 6 && !fall.dry.gliding && !fall.dry.grounded && fall.dry.vy < -17, JSON.stringify(fall));

  // his note of 9 Dec: left and right bank a glider, and the turn is held for as long as the key is. It was a heading to
  // turn to, so with forward held the body turned an eighth of the way round and then flew straight (Session 3176)
  const bank = await page.evaluate(() => {
    const I = G.Input, p = G.player, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); G.jump('glide'); G.run(45, 1 / 30);
    I.sim('forward', true); G.run(75, 1 / 60); I.sim('jump', true); G.run(60, 1 / 60);
    const y0 = p.yaw; I.sim('right', true); G.run(60, 1 / 60); const y1 = p.yaw; G.run(60, 1 / 60); const y2 = p.yaw, cam = off(p.yaw, G.cam.yaw);
    I.sim('right', false); G.run(60, 1 / 60); const y3 = p.yaw; G.run(30, 1 / 60); const after = off(p.yaw, y3), up = p.gliding; p.pos.y += 40;
    /* with no way asked for a glider stands in the air and sinks as gently, and flies again when one is (his note of 26 Dec 2026; Session 3664) */
    const pace = () => +Math.hypot(p.vel.x, p.vel.z).toFixed(2); I.sim('forward', false); G.run(170, 1 / 60); const a = p.pos.clone(); G.run(60, 1 / 60); const still = [p.gliding, +(a.y - p.pos.y).toFixed(2), +Math.hypot(p.pos.x - a.x, p.pos.z - a.z).toFixed(2)]; I.sim('forward', true); G.run(70, 1 / 60); still.push(pace());
    const out = { gliding: up && p.gliding, still, first: y0 - y1, second: y1 - y2, cam, carried: y2 - y3, after };
    I.sim('jump', false); I.sim('forward', false); G.jump('crypt'); G.run(30, 1 / 30); return out;
  });
  t.check('a glider banks for as long as left or right is held, the camera coming round with it, and flies straight on letting go; with no way asked for it stands in the air, sinking as gently, and flies on when one is', bank.gliding && bank.first > 0.8 && bank.second > 1.1
    && bank.cam < 0.1 && bank.carried > 0 && bank.carried < 0.4 && bank.after < 0.02
    && bank.still[0] && Math.abs(bank.still[1] - 1.5) < 0.1 && bank.still[2] < 0.3 && bank.still[3] > 9, JSON.stringify(bank));
  /* his note of 26 Dec 2026 on it (Session 3677): back or a side alone carries a floating glider that way, slower than flight, facing
     where it did; the chest goes ahead and the feet are left behind; back at full speed brakes first; a wall behind stops it whole */
  const drift = await page.evaluate(() => {
    const p = G.player, H = 1 / 60, hold = (...k) => ['forward', 'back', 'left', 'right'].forEach((x) => G.hold(x, k.includes(x))), out = {}; G.jump('glide'); G.run(45, 1 / 30);
    const at = (b) => { const v = p.rig.bones[b].getWorldPosition(new THREE.Vector3()).sub(p.pos), s = Math.sin(p.yaw), c = Math.cos(p.yaw); return [v.x * c - v.z * s, -v.x * s - v.z * c]; };
    const vel = () => { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); return [p.vel.x * c - p.vel.z * s, -p.vel.x * s - p.vel.z * c]; };
    hold('forward'); G.run(75, H); G.hold('jump', true); G.run(240, H); p.pos.y += 40; const y0 = p.yaw;
    const one = (k, i, sg) => { hold(k); G.run(100, H); const v = vel(), hd = at('chest'), ft = at('footR'), fl = at('footL'); return [p.gliding && Math.abs(v[i] * sg - 5.5) < 0.3 && Math.abs(v[1 - i]) < 0.4, hd[i] * sg > 0.08, (ft[i] + fl[i]) / 2 * sg < -0.2, Math.abs(p.yaw - y0) < 0.05, Math.abs(p.vel.y + 1.5) < 0.1].join(); };
    hold(); G.run(150, H); out.back = one('back', 1, -1); out.left = one('left', 0, -1); out.right = one('right', 0, 1);
    /* the sprint held goes faster that way too, for the magicka the flight's costs (his note of 27 Dec 2026; Session 3711) */
    out.fast = ['back', 'left'].map((k) => { p.pos.y += 40; hold(k); G.hold('sprint', true); G.run(100, H); const m = p.mp; G.run(30, H); const v = vel(); G.hold('sprint', false); return [Math.abs(k === 'back' ? v[1] + 7.7 : v[0] + 8.8) < 0.3, Math.abs(m - p.mp - 5.625) < 0.3].join(); }).join();
    hold(); G.run(90, H); const hangs = () => { const it = p.anim.item; return it.parent === p.rig.bones.hips ? new THREE.Vector3(0, 0, -1).applyQuaternion(it.quaternion).z : NaN; }, z0 = hangs();
    hold('forward'); G.run(150, H); out.sword = z0 > 0.3 && hangs() < z0 - 0.15;   /* the blade at the hip hangs, and in flight lies back along the leg (Session 3686) */
    hold('back'); G.run(20, H); const a = vel()[1]; G.run(100, H); out.brake = a > 4 && a < 11 && vel()[1] < -5;
    const T = G.built.stack; p.pos.set(T.x + T.r + 9, T.top - 12, T.z); p.vel.set(0, 0, 0); p.yaw = G.cam.yaw = -Math.PI / 2; p.mp = p.mpMax; hold(); G.run(60, H); hold('back'); G.run(170, H);
    const in_ = (b) => { const v = p.rig.bones[b].getWorldPosition(new THREE.Vector3()); return !!G.Zones.vale.blocked(v.x, v.y, v.z); };
    out.wall = [p.gliding, Math.hypot(p.pos.x - T.x, p.pos.z - T.z) > 2, p.gone < 3 /* along the rock's uneven side */, in_('head'), in_('chest')].join(); out.pace = +p.gone.toFixed(2);
    G.hold('jump', false); hold(); G.jump('crypt'); G.run(30, 1 / 30); return out;
  });
  t.check('a floating glider drifts back or to a side at about half the pace of flight, facing where it did, its chest ahead and its feet behind; with the sprint held it goes faster, for more magicka; back at full speed brakes first, a wall behind stops it, and the blade at the hip trails in flight', drift.fast === 'true,true,true,true' && drift.back === 'true,true,true,true,true' && drift.left === drift.back && drift.right === drift.back
    && drift.brake && drift.sword && drift.wall === 'true,true,true,false,false', JSON.stringify(drift));
  // the great jump is a prototype that only a jump-in grants (Session 3325; his words of 20 Dec 2026): a tap is the plain
  // jump, a hold draws magicka and the magicka is the height, the leap is steered, and its own fall does no harm (his A
  // on #2759, 20 Dec; the jump-in where it killed is gone, Session 3328)
  const leap = await page.evaluate(() => {
    const I = G.Input, p = G.player;
    const go = (hold, fwd) => { const y0 = p.pos.y, z0 = p.pos.z, mp0 = p.mp; I.sim('jump', true); G.run(hold, 1 / 60); const charge = p.charge; if (fwd) I.sim('forward', true); I.sim('jump', false); let top = 0, n = 0, lit = false; G.run(2, 1 / 60); lit = p.leaping; while (!p.grounded && n++ < 900) { G.run(1, 1 / 60); top = Math.max(top, p.pos.y - y0); } I.sim('forward', false); return { charge, top, lit, spent: mp0 - p.mp, far: z0 - p.pos.z, up: p.pos.y - y0, hurt: p.hpMax - p.hp, dead: p.dead }; };
    G.jump('leap'); G.run(45, 1 / 30); const level = !p.steep && p.grounded;
    const tap = go(5); G.run(60, 1 / 60); const half = go(58); G.run(60, 1 / 60); p.mp = p.mpMax; const full = go(150, true);
    /* where the great jump is not to be had (his B on #2808; STILLS, actors/player.js): at the tall ruin's foot a full hold
       is the plain jump and draws nothing, and a full leap thrown at the ruin from 60 m off goes out and comes down short of the stair, unhurt */
    G.jump('tall-foot'); G.run(45, 1 / 30); p.mp = p.mpMax; const still = go(150), T = G.stills[0];
    G.go(T.x - 60, T.z, -Math.PI / 2); G.run(30, 1 / 60); p.mp = p.mpMax; const thrown = go(150, true); thrown.end = Math.hypot(p.pos.x - T.x, p.pos.z - T.z); thrown.stood = p.grounded;
    G.jump('crypt'); G.run(30, 1 / 30);
    return { level, tap, half, full, still, thrown, gone: !G.jumps.includes('leap-bare'), plain: p.canLeap, errs: G.errs.length };
  });
  t.check('a tap is the plain jump, and a held one draws magicka and leaps by what it drew, to 80 m', leap.level && leap.tap.top > 1 && leap.tap.top < 1.5 && leap.tap.spent <= 0 && !leap.tap.lit
    && Math.abs(leap.half.charge - 40) < 2 && Math.abs(leap.half.top - 41) < 3 && leap.full.charge === 80 && Math.abs(leap.full.top - 81) < 2 && leap.full.lit, JSON.stringify(leap));
  t.check('a leap is steered in the air, its own fall does no harm, and no ordinary game has it', leap.full.far > 40 && leap.full.up > 40 && leap.full.hurt === 0 && leap.half.hurt === 0
    && leap.gone && leap.plain === false && leap.errs === 0, JSON.stringify(leap));
  t.check('by the tall ruin a held jump is the plain jump for no magicka, and a leap thrown at it from outside goes out and lands short of the stair, unhurt', leap.still.charge === 0 && leap.still.top > 1 && leap.still.top < 1.5 && leap.still.spent <= 0 && !leap.still.lit
    && leap.thrown.charge === 80 && leap.thrown.top > 70 && leap.thrown.end > 12 && leap.thrown.end < 45 && leap.thrown.stood && leap.thrown.hurt === 0 && !leap.thrown.dead, JSON.stringify({ still: leap.still, thrown: leap.thrown }));

  // the magic sprint, a prototype that only a jump-in grants (Session 3352; SWIFT in actors/player.js): held, the sprint
  // becomes a run at 18 m/s for 8 magicka a second, a pool run dry leaves a sprint, and an ordinary game has neither
  const swift = await page.evaluate(() => {
    const p = G.player, sp = () => Math.hypot(p.vel.x, p.vel.z);
    G.jump('sprint'); G.run(45, 1 / 30); const level = !p.steep && p.grounded, can = p.canSwift;
    G.hold('forward'); G.hold('sprint'); G.run(150, 1 / 60); const m = p.mp; G.run(60, 1 / 60); const full = { speed: sp(), burn: m - p.mp };
    p.mp = 4; G.run(120, 1 / 60); const dry = { speed: sp(), swift: p.swift };
    G.hold('forward', false); G.hold('sprint', false);
    G.jump('pass'); G.run(45, 1 / 30); const q = G.player, m2 = q.mp; G.hold('forward'); G.hold('sprint'); G.run(90, 1 / 60); const plain = { can: q.canSwift, speed: Math.hypot(q.vel.x, q.vel.z), spent: m2 - q.mp };
    G.hold('forward', false); G.hold('sprint', false);
    return { level, can, full, dry, plain, errs: G.errs.length };
  });
  t.check('the magic sprint runs at 18 m/s on magicka, is a sprint again when the pool is dry, and no ordinary game has it', swift.level && swift.can && Math.abs(swift.full.speed - 18) < 0.5 && Math.abs(swift.full.burn - 8) < 0.3
    && Math.abs(swift.dry.speed - 7.3) < 0.3 && swift.dry.swift === 0 && swift.plain.can === false && Math.abs(swift.plain.speed - 7.3) < 0.3 && swift.plain.spent <= 0 && swift.errs === 0, JSON.stringify(swift));
  /* the sinking stones (Session 3390; world/stones.js): from the jump-in, straight up the line with the sprint held. With
     the wind's run the crag is reached dry; with a sprint alone the stones go from under you; and they rise again */
  const stones = await page.evaluate(async () => {
    const { LINE } = await import('/src/world/stones.js'), st = G.builtOf.vale.stones;
    const go = (magic) => {
      G.jump('stones'); st.reset(); G.run(45, 1 / 30); const p = G.player; if (!magic) p.canSwift = false;
      const level = p.grounded && !p.steep; let last = -1, wet = false, top = false;
      G.hold('forward'); G.hold('sprint');
      for (let f = 0; f < 420; f++) { G.run(1, 1 / 60); last = Math.max(last, st.under(p)); if (p.wet > 0.5) wet = true; if (p.grounded && p.pos.y > 5.3 && Math.hypot(p.pos.x - LINE.crag.x, p.pos.z - LINE.crag.z) < 5) top = true; }
      G.hold('forward', false); G.hold('sprint', false);
      return { level, last, wet, top, down: st.piers.filter((q) => st.topAt(q.i, G.t) < q.water).length };
    };
    const magic = go(true), plain = go(false); G.go(LINE.start[0], LINE.start[1], LINE.start[2]); G.run(60 * 14, 1 / 60);
    return { magic, plain, n: st.piers.length, up: st.piers.every((q) => st.topAt(q.i, G.t) === q.top), idle: !st.cycle, chest: G.chests.some((c) => c.def.id === 'stones' && c.group.position.y > 5), errs: G.errs.length };
  });
  t.check('the sinking stones: the magic sprint crosses them dry to the crag and its chest, a sprint alone is in the river before the sixth, and they are all up again fourteen seconds on',
    stones.magic.level && stones.magic.top && !stones.magic.wet && stones.magic.last === stones.n - 1 && stones.magic.down === stones.n && !stones.plain.top && stones.plain.wet && stones.plain.last < 5
    && stones.up && stones.idle && stones.chest && stones.errs === 0, JSON.stringify(stones));

  // a jump-in to a fight stands you where the fight comes (Session 3328; the critic, 19 and 20 Dec: at the watchtower
  // nobody came in a minute): all five in the first frame, and one of them roused within five seconds of standing still
  const tower = await page.evaluate(() => {
    G.jump('watchtower'); G.run(10, 1 / 30); const p = G.player, fs = G.foes.filter((f) => f.id.startsWith('ruin:'));
    const ahead = fs.filter((f) => { const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z; return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / Math.hypot(dx, dz) > 0.8; }).length;
    const near = Math.min(...fs.map((f) => f.dist(p))); let t = 0; while (t < 5 && fs.every((f) => f.ai === 'idle')) { G.run(6, 1 / 30); t += 0.2; }
    const out = { n: fs.length, ahead, near: +near.toFixed(1), t: +t.toFixed(1), level: !p.steep, whole: p.hp === p.hpMax }; G.jump('crypt'); G.run(30, 1 / 30); return out;
  });
  t.check('the watchtower jump stands you before its five, and they have seen you within five seconds', tower.n === 5 && tower.ahead === 5 && tower.near > 10 && tower.t < 5 && tower.level, JSON.stringify(tower));

  // what keeps the hermit's garden and the old windmill (Session 3504; backlog 1.14): three boars among the beds, and at
  // the mill an archer who holds the gallery through a fight, with two outlaws at the foot. The jump-in to each opens
  // with nobody roused
  const keep = await page.evaluate(async () => {
    const M = await import('/src/world/mill.js'), was = G.noDraw, out = {}; G.noDraw = true;
    G.jump('hermit'); G.noDraw = true; G.run(60, 1 / 30); let fs = G.foes.filter((f) => f.id.startsWith('hermit:'));
    out.boars = [fs.length, fs.filter((f) => f.type === 'boar' && f.ai === 'idle').length, fs.filter((f) => f.lead).length].join();
    G.jump('mill'); G.noDraw = true; G.run(60, 1 / 30); const p = G.player, a = G.foes.find((f) => f.id === 'mill:0'); fs = G.foes.filter((f) => f.id.startsWith('mill:'));
    out.mill = [fs.length, fs.filter((f) => f.ai === 'idle').length, a.type, a.k.ranged ? 1 : 0].join(); const y0 = a.pos.y; out.up = +(y0 - G.Land.heightAt(a.pos.x, a.pos.z)).toFixed(1);
    /* walk out before the doors and stand there twelve seconds: he shoots from where he is */
    const [x, z] = M.millRound(0, 16); for (let i = 0; i < 600 && Math.hypot(x - p.pos.x, z - p.pos.z) > 1.5; i++) { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.hold('forward'); G.step(1 / 30); } G.hold('forward', false);
    G.run(360, 1 / 30); out.fight = a.ai; out.held = Math.abs(a.pos.y - y0) < 0.05 && Math.hypot(a.pos.x - a.home.x, a.pos.z - a.home.z) < 0.6; out.hurt = p.hp < p.hpMax; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the garden has its three boars and the windmill its three outlaws, nobody roused as either jump-in opens, and the archer shoots from the gallery without leaving it',
    keep.boars === '3,3,1' && keep.mill === '3,3,archer,1' && keep.up > 3.5 && keep.fight === 'fight' && keep.held && keep.hurt && !keep.errs, JSON.stringify(keep));

  // and what keeps the woodcutters' clearing and the old quarry (Session 3550; backlog 1.14): three wolves in the camp,
  // and in the quarry two archers who hold the first bench over one with a shield on the floor. Nobody roused as either opens
  const keep2 = await page.evaluate(() => {
    const was = G.noDraw, out = {}, land = (f) => G.Land.heightAt(f.pos.x, f.pos.z); G.noDraw = true;
    G.jump('woodcut'); G.noDraw = true; G.run(60, 1 / 30); let fs = G.foes.filter((f) => f.id.startsWith('woodcut:'));
    out.wolves = [fs.length, fs.filter((f) => f.type === 'wolf' && f.ai === 'idle').length, fs.filter((f) => f.lead).length].join();
    G.jump('quarry'); G.noDraw = true; G.run(60, 1 / 30); fs = G.foes.filter((f) => f.id.startsWith('quarry:')); const ar = fs.filter((f) => f.k.ranged), b = fs.find((f) => !f.k.ranged);
    out.quarry = [fs.length, fs.filter((f) => f.ai === 'idle').length, ar.length, ar.filter((f) => f.posted).length].join(); out.up = ar.map((f) => +(land(f) - land(b)).toFixed(1));
    /* walk onto the floor and stand twelve seconds: both shoot, and neither leaves the bench */
    const p = G.player, x = b.home.x + 8, z = b.home.z; for (let i = 0; i < 300 && Math.hypot(x - p.pos.x, z - p.pos.z) > 1.5; i++) { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.hold('forward'); G.step(1 / 30); } G.hold('forward', false);
    G.run(360, 1 / 30); out.fight = ar.map((f) => f.ai).join(); out.held = ar.every((f) => Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) < 0.6); out.hurt = p.hp < p.hpMax; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the clearing has its three wolves and the quarry its three outlaws, nobody roused as either jump-in opens, and the two archers shoot from the bench without leaving it',
    keep2.wolves === '3,3,1' && keep2.quarry === '3,3,2,2' && keep2.up.every((u) => u > 3.5) && keep2.fight === 'fight,fight' && keep2.held && keep2.hurt && !keep2.errs, JSON.stringify(keep2));

  // and what keeps four of the vale's newest places (Session 3565; world/valefour.js), by their own ids: the ring fort's
  // four dead down on its floor, the camp in the whale's ribs with its archer up on the spine, the sinkhole's three
  // wolves, the old oak's three boars. Nobody is roused as a jump-in opens, and the wolves stay down there under one who stands on the rim
  const keep3 = await page.evaluate(() => {
    const was = G.noDraw, out = {}, of = (id) => G.foes.filter((f) => f.id.startsWith(id + ':') && !f.dead), idle = (fs) => fs.filter((f) => f.ai === 'idle').length; G.noDraw = true;
    G.jump('rath'); G.noDraw = true; G.run(60, 1 / 30); let fs = of('rath'); out.rath = [fs.length, idle(fs), fs.filter((f) => f.pos.y < G.Land.heightAt(f.pos.x, f.pos.z) - 2).length].join();
    G.jump('whale-camp'); G.noDraw = true; G.run(60, 1 / 30); fs = of('whale'); const a = fs.find((f) => f.posted); out.whale = [fs.length, idle(fs)].join(); out.up = +(a.pos.y - G.Land.heightAt(a.pos.x, a.pos.z)).toFixed(1);
    G.jump('sinkhole'); G.noDraw = true; G.run(150, 1 / 30); fs = of('sinkhole'); out.pit = [fs.length, idle(fs), fs.filter((f) => f.pos.y < G.player.pos.y - 8).length].join(); G.jump('oldoak'); G.noDraw = true; G.run(150, 1 / 30); fs = of('oldoak'); out.oak = [fs.length, fs.filter((f) => f.asleep).length, fs.filter((f) => Math.abs(f.pos.y - G.Land.heightAt(f.pos.x, f.pos.z)) < 0.3).length].join(); out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the ring fort has its four dead under the ground, the whale its four outlaws with the archer up on the spine, the sinkhole its three wolves at the bottom, and the old oak its three boars asleep on the ground under it, nobody roused as the jump-ins open',
    keep3.rath === '4,4,4' && keep3.whale === '4,4' && keep3.up > 2 && keep3.pit === '3,3,3' && keep3.oak === '3,3,3' && !keep3.errs, JSON.stringify(keep3));

  // and who keeps the round tower and the old theatre (Session 3653; world/towerstage.js), by their own ids: three outlaws,
  // the one with a bow up in the breach, and five dead in the tiers; one crouched in the wing is not seen, one who stands on the stage is
  const keep4 = await page.evaluate(async () => {
    const { theatreAt, theatreBase } = await import('/src/world/theatre.js'), was = G.noDraw, out = {}, p = () => G.player, of = (id) => G.foes.filter((f) => f.id.startsWith(id + ':') && !f.dead), n = (fs, ai) => fs.filter((f) => f.ai === ai).length; G.noDraw = true;
    const put = (u, v, y) => { G.go(...theatreAt(u, v), 0); p().pos.y = theatreBase() + y; G.run(60, 1 / 30); };
    G.jump('roundtower'); G.noDraw = true; G.run(150, 1 / 30); let fs = of('roundtower'); const a = fs.find((f) => f.posted); out.tower = [fs.length, n(fs, 'idle')].join(); out.up = +(a.pos.y - G.Land.heightAt(a.pos.x, a.pos.z)).toFixed(1);
    /* come up on in his breach he does not stand and look (Session 3666): he has begun a blow at arm's length, and a knife is out */
    { const { TOWER, towerAt } = await import('/src/world/roundtower.js'); G.jump('roundtower-archer'); G.noDraw = true; G.run(60, 1 / 30); const b = of('roundtower')[0]; out.under = b.ai; const [x, z] = towerAt(TOWER.a0 + 0.1, 0.6); p().pos.set(x, b.pos.y, z); const hp = p().hp; G.run(120, 1 / 30); out.answer = [p().hp < hp, b.corner.st].join(); }
    G.jump('theatre-day'); G.noDraw = true; G.run(30, 1 / 30); out.day = of('theatre').length;
    G.jump('theatre'); G.noDraw = true; G.run(150, 1 / 30); fs = of('theatre'); out.house = [fs.length, n(fs, 'idle')].join();
    if (!p().sneak) G.tap('sneak'); put(1.5, -9, 0.5); out.crept = [p().sneak, n(of('theatre'), 'idle')].join(); G.tap('sneak'); put(-3.5, 0, 1.1); out.seen = n(of('theatre'), 'fight') > 0; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the round tower has its three outlaws, the archer up in the breach, and the old theatre its five dead in the tiers, who see one who stands on the stage and not one crouched in the wing; they are not there by day; and the archer, come up on, shoots once and draws a knife',
    keep4.day === 0 && keep4.under === 'idle' && keep4.answer === 'true,blade' && keep4.tower === '3,3' && keep4.up > 15 && keep4.house === '5,5' && keep4.crept === 'true,5' && keep4.seen && !keep4.errs, JSON.stringify(keep4));

  // the broken caravan's ambush (Session 3694; world/towerstage.js): nobody to be seen from the road or on the way down, and on the cart all three at once
  const amb = await page.evaluate(async () => {
    const { CARAVAN: C, caravanAt } = await import('/src/world/caravan.js'), was = G.noDraw, out = {}, p = () => G.player, of = () => G.foes.filter((f) => f.id.startsWith('caravan:') && !f.dead), Z = G.Zones.vale; G.noDraw = true;
    G.jump('caravan'); G.noDraw = true; G.run(150, 1 / 30); out.wait = of().map((f) => f.ai).join();
    out.seen = [C.from, [-3, -13], [-8, -9]].reduce((n, q) => { const [x, z] = caravanAt(...q), y = G.Land.heightAt(x, z) + 1.6; return n + of().filter((f) => Z.sight(x, y, z, f.pos.x, f.pos.y + 1.6, f.pos.z)).length; }, 0);
    const [x, z] = caravanAt(C.cart.at[0], C.cart.at[1]); p().pos.set(x, Z.groundAt(x, z, 1e9) + 0.05, z); G.run(60, 1 / 30); out.sprung = of().filter((f) => f.ai === 'fight').length;
    G.jump('caravan-top'); G.noDraw = true; G.run(5, 1 / 30); out.top = of().length; out.errs = G.errs.length; G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('three outlaws wait behind the broken caravan’s wagons: none is in sight from the road or on the way down to it, and all three come when one climbs into view',
    amb.wait === 'idle,idle,idle' && amb.seen === 0 && amb.sprung === 3 && amb.top === 0 && !amb.errs, JSON.stringify(amb));

  // the old mine head's outlaws come home when somebody climbs it, and have not seen them; the rockfall's wolves go by the way up and leave one on a block alone (Sessions 3742 and 3743; world/fieldkeep.js)
  const field = await page.evaluate(async () => {
    const { MINEHEAD: M, mineAt, mineY } = await import('/src/world/minehead.js'), { BOULDERS: B, bouldersAt, topOf } = await import('/src/world/boulders.js'), was = G.noDraw, out = {}, p = () => G.player, of = (id) => G.foes.filter((f) => f.id.startsWith(id + ':') && !f.dead), near = () => of('mine').filter((f) => Math.hypot(f.pos.x - M.x, f.pos.z - M.z) < 30).length; G.noDraw = true;
    G.jump('minehead'); G.noDraw = true; G.run(600, 1 / 30); out.out = [of('mine').length, near()].join();
    G.jump('minehead-home'); G.noDraw = true; G.run(10, 1 / 30); { /* on up to the deck, where they do not see one */ const [mx, mz] = mineAt(-2.4, 0.6); p().pos.set(mx, mineY() + 11.05, mz); } G.run(1350, 1 / 30); out.home = [near(), of('mine').filter((f) => f.ai === 'idle').length, p().hp === p().hpMax].join();
    G.jump('boulders'); G.noDraw = true; G.run(30, 1 / 30); let least = 99, close = 99; const [x, z] = bouldersAt(...B.way[0].at); for (let i = 0; i < 480; i++) { G.run(8, 1 / 30); const w = of('boulders'); least = Math.min(least, ...w.map((f) => Math.hypot(f.pos.x - x, f.pos.z - z))); w.forEach((f, n) => w.slice(n + 1).forEach((o) => { close = Math.min(close, f.dist(o)); })); } out.by = least < 9; out.apart = close > 1.7 || close; /* a wolf is that long: none walks through another (his note, 27 Dec 2026; Session 3792) */
    const b = B.way[2], [bx, bz] = bouldersAt(...b.at); { const w = of('boulders')[0]; p().pos.set(w.pos.x + 9, G.Land.heightAt(w.pos.x + 9, w.pos.z) + 0.05, w.pos.z); w.aggro(); } G.run(20, 1 / 30); out.up = of('boulders').some((f) => f.ai === 'fight'); p().pos.set(bx, topOf(b) + 0.05, bz); G.run(420, 1 / 30); out.left = of('boulders').map((f) => f.ai).join(); out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the old mine’s three outlaws are out until somebody is up on its works, then walk home without having seen them; the rockfall’s four wolves pass the way up, none through another, and let go of one who is up on a block',
    field.out === '3,0' && field.home === '3,3,true' && field.by && field.apart === true && field.up && field.left === 'idle,idle,idle,idle' && !field.errs, JSON.stringify(field));

  // the crannog's bow shoots along the causeway and its two others keep to the island; the barn's five do not look up; the lodge's bear is roused by one who falls in on it and not through its door (Session 3841; world/fieldkeep.js)
  const trio = await page.evaluate(async () => {
    const { crannogAt } = await import('/src/world/crannog.js'), { barnAt } = await import('/src/world/barn.js'), { lodgeAt, lodgeBase } = await import('/src/world/huntlodge.js'), was = G.noDraw, out = {}, p = () => G.player, ai = (id) => G.foes.filter((f) => f.id.startsWith(id + ':') && !f.dead).map((f) => f.ai).join(), to = (id, n) => { G.jump(id); G.noDraw = true; G.run(n, 1 / 30); }, put = ([x, z], y, n) => { p().pos.set(x, y, z); G.run(n, 1 / 30); };
    to('crannog', 60); out.shore = ai('crannog'); put(crannogAt(-27.6, 0), 1.2, 90); out.way = ai('crannog');
    to('barn-beam', 120); out.beam = ai('barn'); { const [x, z] = barnAt(-0.5, 3.6); put([x, z], G.Zones.vale.groundAt(x, z, p().pos.y - 4) + 0.05, 75); } out.floor = ai('barn');
    to('huntlodge-leap', 120); out.over = ai('huntlodge'); put(lodgeAt(1, 0.3), lodgeBase() + 0.05, 66); out.den = ai('huntlodge'); const hp = p().hp; put(lodgeAt(3.4, -9), G.Land.heightAt(...lodgeAt(3.4, -9)) + 0.05, 300); out.door = [ai('huntlodge') !== 'fight', p().hp === hp].join(); out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the crannog’s archer shoots at one on the causeway and its two others keep the island; the tithe barn’s five do not look up at one on the beams, and come at one on the floor; the lodge’s bear is roused by one who falls in on it, and does not come out after them',
    trio.shore === 'idle,idle,idle' && trio.way === 'fight,idle,idle' && trio.beam === 'idle,idle,idle,idle,idle' && trio.floor === 'fight,fight,fight,fight,fight' && trio.over === 'idle' && trio.den === 'fight' && trio.door === 'true,true' && !trio.errs, JSON.stringify(trio));

  // the old tiltyard's outlaws fight one at a time, the next coming round when one is down; and all at once when one who looks on is struck (Session 3875; world/fieldkeep.js)
  const bout = await page.evaluate(async () => {
    const was = G.noDraw, out = {}, men = () => G.foes.filter((f) => f.id.startsWith('tiltyard:')), ai = () => men().map((f) => (f.dead ? 'dead' : f.ai)).join(), to = () => { G.jump('tiltyard-bout'); G.noDraw = true; G.run(30, 1 / 30); };
    to(); out.calm = ai(); men()[0].aggro(); G.run(60, 1 / 30); out.one = ai(); G.player.hp = G.player.hpMax; men()[0].onDie(G.player, 0, 0); G.run(60, 1 / 30); out.rest = ai(); G.run(300, 1 / 30); out.next = ai();
    to(); men()[2].hp -= 1; G.run(3, 1 / 30); out.all = ai(); out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the old tiltyard’s outlaws fight one at a time and the next comes round when one is down; strike one who only looks on, and all of them come',
    bout.calm === 'idle,idle,idle' && bout.one === 'fight,idle,idle' && bout.rest === 'dead,idle,idle' && bout.next === 'dead,fight,idle' && bout.all === 'fight,fight,fight' && !bout.errs, JSON.stringify(bout));

  // the same three against one who walks up and only clicks, one bout after another: he loses. And on a Duelist's day it looks on with them, helps nobody, and has the last bout, bow and all (the critic, and his note, 28 Dec 2026; Session 3925)
  const last = await page.evaluate(async () => {
    const D = await import('/src/actors/duelist.js'), { S, give, equip, recalc } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), was = G.noDraw, out = {}, men = () => G.foes.filter((f) => f.id.startsWith('tiltyard:'));
    /* with the sword, and with a greatsword, whose last blow won him eight of ten when a chain a shield had turned was carried on (Session 4077) */
    for (const [as, arm, every] of [['click', null, 0.2], ['great', 'steel_greatsword', 0.3]]) {
    G.jump('tiltyard-bout'); G.noDraw = true; G.run(30, 1 / 60); const p = G.player; let t = 0, next = 0; if (arm) { give(arm, 1); equip(arm); recalc(true); G.run(3, 1 / 60); }
    for (; t < 90 && !p.dead && men().some((f) => !f.dead); t += 1 / 60) {
      const f = men().filter((o) => !o.dead && !o.waits).sort((a, b) => p.dist(a) - p.dist(b))[0]; let fwd = false;
      if (f) { G.cam.yaw = p.yawTo(f); if (p.dist(f) > 2) fwd = true; else if (t >= next) { next = t + every; G.tap('attack'); } }
      G.hold('forward', fwd); G.step(1 / 60);
    }
    G.hold('forward', false); out[as] = p.dead && !men()[2].dead ? 'loses' : 'wins with ' + Math.round(p.hp);
    }
    G.jump('tiltyard-bout'); G.noDraw = true; S.w.day = D.duelDay('tiltyard'); spawnFoes(); G.run(30, 1 / 30); const q = G.foes.find((f) => f.id === 'duel:tiltyard:' + S.w.day), all = () => men().map((f) => (f.dead ? 'dead' : f.ai)).join() + '|' + (q && q.ai);
    out.calm = all(); men()[2].hp -= 1; G.run(3, 1 / 30); out.broken = all(); for (const f of men()) f.onDie(G.player, 0, 0);
    let n = 0; while (!q.bowing && n++ < 900) G.step(1 / 60); out.bows = q.bowing && n > 180; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('one who only clicks loses the bouts at the tiltyard; and on its day a Duelist looks on, takes no side, and bows for the last of them',
    last.click === 'loses' && last.great === 'loses' && last.calm === 'idle,idle,idle|idle' && last.broken === 'fight,fight,fight|idle' && last.bows && !last.errs, JSON.stringify(last));

  // the sword court's three Duelists hold bouts as the tiltyard's outlaws do: one at a time, and all at once, with no bow, when one who waits is struck; and one who only clicks is beaten by the second at the latest (Session 4156; world/duelcourt.js)
  const school = await page.evaluate(() => {
    const was = G.noDraw, out = {}, men = () => G.foes.filter((f) => f.id.startsWith('duelcourt:')), ai = () => men().map((f) => (f.dead ? 'dead' : f.ai)).join(), to = (id) => { G.jump(id); G.noDraw = true; G.run(20, 1 / 30); };
    to('duelcourt'); out.calm = ai(); men()[0].aggro(); G.run(60, 1 / 30); out.one = ai(); out.bows = men()[0].bowing; men()[0].onDie(G.player, 0, 0); G.run(60, 1 / 30); out.rest = ai(); G.run(300, 1 / 30); out.next = ai();
    to('duelcourt'); men()[2].hp -= 1; G.run(3, 1 / 30); out.all = ai(); G.run(30, 1 / 30); out.still = ai() + men().some((f) => f.bowing);
    to('duelcourt-third'); out.third = men().map((f) => f.id + f.ai).join();
    to('duelcourt'); const p = G.player; let t = 0, next = 0;
    for (; t < 90 && !p.dead && !men()[1].dead; t += 1 / 60) {
      const f = men().find((o) => !o.dead), near = p.dist(f) < 2; G.cam.yaw = p.yawTo(f); if (near && t >= next) { next = t + 0.2; G.tap('attack'); } G.hold('forward', !near); G.step(1 / 60);
    }
    G.hold('forward', false); out.click = p.dead ? 'loses' : 'has beaten two'; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the sword court’s three Duelists fight one at a time, each with a bow; strike one who waits and all three come without one; and one who only clicks is beaten by the second at the latest',
    school.calm === 'idle,idle,idle' && school.one === 'fight,idle,idle' && school.bows && school.rest === 'dead,idle,idle' && school.next === 'dead,fight,idle' && school.all === 'fight,fight,fight' && school.still === 'fight,fight,fightfalse' && school.third === 'duelcourt:2idle' && school.click === 'loses' && !school.errs, JSON.stringify(school));

  // one who only clicks loses to the Warden and to the sentinel, by either way of clicking: swinging all the way in, or walking up first and then swinging (his A on #3105; Sessions 3613 and 3791)
  const clicks = await page.evaluate(() => {
    const was = G.noDraw, out = []; G.noDraw = true;
    for (const id of ['warden', 'sentinel']) for (const up of [false, true]) {
      G.jump(id); G.noDraw = true; G.run(100, 1 / 30); const p = G.player, f = G.foes.find((o) => o.type === id && !o.dead); let t = 0, next = 0;
      for (; t < 90 && !p.dead && !f.dead; t += 1 / 60) {
        const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, near = Math.hypot(dx, dz) - f.radius - p.radius < 1.2; G.cam.yaw = Math.atan2(-dx, -dz); G.hold('forward', !up || !near);
        if ((near || !up) && t >= next) { next = t + 0.2; G.tap('attack'); } else G.step(1 / 60);
      }
      G.hold('forward', false); out.push(id + (p.dead && !f.dead ? ' wins' : ' at ' + Math.round(f.hp)));
    }
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out.join();
  });
  t.check('one who only clicks loses to the Warden and to the sentinel, whether they swing all the way in or walk up first', clicks === 'warden wins,warden wins,sentinel wins,sentinel wins', clicks);

  // the Warden's chains (his note of 27 Dec 2026; Session 3807): whoever takes the first swing and stays takes every one, for a third of a health bar at the least and never a full one; the last got past leaves him open; the first act's captain has none
  const runs = await page.evaluate(async () => {
    const W = await import('./src/actors/wardenchain.js'), was = G.noDraw, out = {}; G.noDraw = true; G.jump('warden'); G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = G.foes.find((o) => o.id === 'warden'); f.aggro();
    for (const id in W.CHAINS) for (const past of [false, true]) {
      if (p.down) p.down = null; p.felled = false; p.mode = 'move'; p.act = null; p.hp = p.hpMax; f.act = null; f.mode = 'move'; f.release(); f.vel.set(0, 0, 0); f.yaw = Math.PI; G.go(f.pos.x, f.pos.z + 3.2, 0); G.run(3, 1 / 60);
      let n = 0, took = 0, last = null, hp = p.hp, open = false; f.begin(W.CHAINS[id][0], p, f.dist(p));
      while (f.act && n++ < 500) { f.cool = 99; if (past && f.act.def.last && f.act !== last) p.pos.z += 9; if (f.act !== last) { if (last && p.hp < hp) took++; hp = p.hp; last = f.act; } G.run(1, 1 / 60); open = open || W.spent(f); if (p.down) break; }
      if (p.hp < hp) took++; out[id + (past ? ' past' : '')] = [took === W.CHAINS[id].length, open, Math.round(100 * (1 - p.hp / p.hpMax))];
    }
    out.captain = W.chainPick({ ...f, type: 'act_warden' }, 1.5, p); G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('each of the Warden’s chains lands every swing on one who stays, for more than a third of a health bar and never all of a full one; its last swing got past leaves him open; the first act’s captain has none of them',
    ['mill', 'log', 'march'].every((k) => runs[k][0] && !runs[k][1] && runs[k][2] >= 34 && runs[k][2] < 95 && runs[k + ' past'][1]) && runs.captain === null, JSON.stringify(runs));

  // the wind that carries the Warden (Session 3921): each move at two frame rates ends in one place and out of what is solid, from a corner too; stood, the crossing and the leap land; stepped out of, they do no harm and leave him open; and he is himself again after it
  const gusts = await page.evaluate(async () => {
    const { SLIP, CROSS, LEAP } = await import('./src/actors/wardenwind.js'), was = G.noDraw, out = []; G.noDraw = true; G.jump('warden'); G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, f = G.foes.find((o) => o.id === 'warden'), Z = G.Zones.gate, z0 = f.home.z; f.aggro(); G.run(10, 1 / 60);
    const go = (def, me, him, past, dt) => {
      p.down = null; p.mode = 'move'; p.act = null; p.hp = p.hpMax; f.act = null; f.mode = 'move'; f.release(); f.iframe = f.aloft = false; f.vel.set(0, 0, 0); f.pos.set(him[0], Z.groundAt(him[0], z0 + him[1], 2), z0 + him[1]); G.go(me[0], z0 + me[1], 0); p.vel.set(0, 0, 0); f.yaw = f.yawTo(p);
      f.begin(def, p, f.dist(p)); const a = f.act, x = p.pos.x, z = p.pos.z; let n = 0, open = false; while (f.act === a && n++ < 700) { f.cool = 99; if (!p.down && a.t < (def.down || def.go[1]) + 0.1) { p.pos.x = past && a.t > (def.fix || 0) ? x - 9 : x; p.pos.z = z; } G.run(1, dt); open = open || !!a.spent; }
      const q = f.pos.clone(); return { x: q.x, z: q.z, hurt: p.hp < p.hpMax, open, ok: f.grounded && !f.iframe && !f.aloft && Math.abs(q.x) < 12.3 && q.z > -261.3 && !Z.resolve(q, f.radius * 0.95, f.pos.y + 0.5, f.height) };
    };
    for (const [def, me, him] of [[SLIP, [0, 3], [0, 0]], [SLIP, [11, -44], [12, -46]], [CROSS, [6, 9], [0, -3]], [CROSS, [12, -46], [2, -32]], [LEAP, [6, 8], [0, 0]], [LEAP, [12.3, -47], [0, -36]]]) {
      const a = go(def, me, him, false, 1 / 60), b = go(def, me, him, false, 1 / 20), corner = Math.abs(me[0]) > 10, c = def === SLIP || corner ? null : go(def, me, him, true, 1 / 60), same = def === SLIP ? true : Math.hypot(a.x - b.x, a.z - b.z) < 0.7;
      out.push([def.name + (corner ? ' corner' : ''), a.ok && b.ok, same, def === SLIP ? !a.hurt : corner || a.hurt, !c || (!c.hurt && c.open)].join(' '));
    }
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the Warden’s slip, crossing and leap each end on his own floor and out of the walls at any frame rate; the two that strike land on one who stands, and got out of leave him open', gusts.length === 6 && gusts.every((s) => !/false/.test(s)), gusts.join(' | '));

  // the Clearing Light's flare (Session 3821): one it burned is burned again, harder each time, three times at the most; got out of, it is spent; and in the first act, whose road goes through a room of one, it burns once as it did
  const fed = await page.evaluate(async () => {
    const { MOVES } = await import('./src/actors/sentinel.js'), was = G.noDraw, out = {}; G.noDraw = true;
    for (const how of ['stays', 'leaves', 'act']) {
      G.jump('sentinel'); G.noDraw = true; G.run(30, 1 / 30); const p = G.player, f = G.foes.find((o) => o.type === 'sentinel'), s = f.sn; p.hp = p.hpMax = 900; if (how === 'act') (G.S.w.flags = G.S.w.flags || {}).act = true;
      f.aggro(); f.act = null; G.go(f.pos.x, f.pos.z + 2, 0); G.run(2, 1 / 60); f.act = null; s.blinkT = s.beamT = s.brandT = 1e9; s.novaT = -9; f.cool = 0; f.aiT = 1; s.pressed = 0;
      let n = 0, hp = p.hp, last = null; const lost = [], names = [];
      while (n++ < 420 && names.length < 6) { p.pos.x = f.pos.x; p.pos.z = f.pos.z + (how === 'leaves' && names.length ? 7 : 2); G.step(1 / 60); if (f.act !== last) { last = f.act; if (last) names.push(last.def.name); else if (names.length) break; } if (p.hp < hp - 1) { lost.push(Math.round(hp - p.hp)); } hp = p.hp; }
      out[how] = [names.join(), lost]; delete G.S.w.flags.act;
    }
    out.at = MOVES.echo.at; G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the Clearing Light’s flare burns again, and harder, whoever it burned and who stayed, three times and no more; one who got out is not followed by it; and in the first act it burns once',
    fed.stays[0] === 'sn_nova,sn_echo,sn_echo' && fed.stays[1].length === 3 && fed.stays[1][2] > fed.stays[1][0] * 1.5 && fed.leaves[1].length === 0 && fed.leaves[0] === 'sn_nova' && fed.act[0] === 'sn_nova' && fed.at >= 0.8, JSON.stringify(fed));

  // a fall costs an enemy what it costs you, and none of them walks over an edge of itself (his A on #3163; Session 3693)
  const fell = await page.evaluate(async () => {
    const { TOWER, towerAt } = await import('/src/world/roundtower.js'), { MOVES } = await import('/src/game/moves.js'), { strike } = await import('/src/game/combat.js'), was = G.noDraw, out = {}, of = (i) => G.foes.find((f) => f.id === 'roundtower:' + i), p = () => G.player; G.noDraw = true;
    const drop = (b, h) => { b.hp = b.hpMax = 500; b.pos.y += h; b.grounded = false; b.airT = 0; b.vel.set(0, 0, 0); let low = 500; for (let i = 0; i < 100; i++) { G.step(1 / 60); low = Math.min(low, b.hp); } return Math.round(500 - low); };
    G.jump('roundtower'); G.noDraw = true; G.run(5, 1 / 60); out.short = drop(of(1), 5.8); out.long = drop(of(2), 12); G.foes.forEach((f) => { f.gone = true; }); out.yours = drop(p(), 12);
    /* the archer in his breach, struck out through it by a heavy blow that hardly cuts him */
    G.jump('roundtower'); G.noDraw = true; G.run(30, 1 / 30); let a = of(0); const [ix, iz] = towerAt(TOWER.a0 + 0.12, 0.5); strike(p(), a, { ...Object.values(MOVES).find((m) => m.big && m.hit), dmg: 0.05 }, { n: 1, charge: 1 }, a.pos.clone(), ix, iz); G.run(150, 1 / 60); out.archer = a.dead;
    /* and an outlaw set where he stood, roused at one in the meadow below: he keeps to the edge, and gives it up */
    G.jump('roundtower'); G.noDraw = true; G.run(5, 1 / 60); a = of(0); const f = of(1), y = a.pos.y; f.pos.copy(a.pos); f.home.x = a.pos.x; f.home.z = a.pos.z; f.homeY = y + 0.5; f.grounded = true; for (const q of G.foes) if (q !== f) q.gone = true; G.go(...towerAt(TOWER.a0 + 0.12, 8), 0); f.aggro(true);
    let low = 0; out.gave = 0; for (let i = 0; i < 900; i++) { p().hp = p().hpMax; G.step(1 / 60); low = Math.max(low, y - f.pos.y); if (!out.gave && f.ai === 'return') out.gave = +(i / 60).toFixed(1); } out.kept = low < 0.5; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('a fall costs an enemy what it costs you, nothing under six metres; the archer struck out of the round tower dies of it; and an outlaw up there does not step off after one below him, but gives the fight up',
    fell.short === 0 && fell.long > 30 && Math.abs(fell.long - fell.yours) <= 2 && fell.archer && fell.kept && fell.gave > 0 && !fell.errs, JSON.stringify(fell));

  // one who fights beside you (Session 3346; actors/ally.js): he is there in his jump and nowhere else, what fights you
  // goes for him, blows pass between them, and he is set beside you again when you have gone a long way off
  const mate = await page.evaluate(() => {
    G.jump('companion'); G.run(30, 1 / 30); const p = G.player, al = G.ally, out = { made: !!al, team: al && al.team, near: al ? +al.dist(p).toFixed(1) : -1, row: G.S.c.beside };
    if (!al) return out; let blows = 0, live = true; G.on('hit', (att, tgt) => { if (live && (att === al || tgt === al)) blows++; });
    G.hold('forward'); let n = 0; while (n < 600 && !G.foes.some((f) => f.ai === 'fight')) { G.run(10, 1 / 30); n += 10; } G.hold('forward', false);
    out.drawn = 0; for (let i = 0; i < 40 && !p.dead && !(blows && out.drawn); i++) { G.run(15, 1 / 30); out.drawn = Math.max(out.drawn, G.foes.filter((f) => !f.dead && f.ai === 'fight' && f.mark === al).length); }
    live = false; out.blows = blows; out.fought = al.ai === 'fight' || al.dead; out.alive = !p.dead;
    G.go(p.pos.x - 70, p.pos.z + 60, 0); G.run(4, 1 / 30); out.back = +al.dist(p).toFixed(1);
    G.jump('crypt'); G.run(30, 1 / 30); out.gone = G.ally === null && !G.actors.some((a) => a.team === 'ally') && G.S.c.beside === null; return out;
  });
  t.check('the companion’s jump has a soldier at your side and no other game has: what fights you goes for him, blows pass between them, and he is set beside you again when you are far off',
    mate.made && mate.team === 'ally' && mate.row === 'soldier' && mate.near < 6 && mate.drawn >= 1 && mate.blows >= 1 && mate.fought && mate.back < 12 && mate.gone, JSON.stringify(mate));

  // the towns' maps (Session 3975; ui/townmap.js): his note of 28 Dec 2026, "It's really hard to know what doors are actually portals". Asked of the doors the game itself opens, whichever they are by then
  const maps = await page.evaluate(async () => {
    const { allSpots } = await import('/src/game/play.js'), T = G.townMap, was = G.noDraw, out = { bad: [], signs: {} }; G.noDraw = true; const said = (s) => { try { return String(s.label); } catch (e) { return ''; } };
    for (const id of ['ashenmoor', 'hearthwick', 'ironhaven', 'coeur', 'portclare']) {
      G.jump('map-' + id); G.run(3, 1 / 30); const t = T.townBy(id), [x0, x1, z0, z1] = t.box, P = T.placesIn(id), inside = (q) => q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1;
      /* what opens: the game's own spots, and the doors of the houses one walks into, by the leaf that hangs there */
      const doors = allSpots().filter((s) => s.door && s.zone === t.region && inside(s) && !/^climb out/i.test(said(s))), leaves = id === 'ashenmoor' ? G.built.doors.filter((d) => d.id.indexOf(':') < 0 && inside(d)) : [], signs = P.filter((p) => !/^(stall|shrine|quay|person)$/.test(p.kind) && !p.let);
      for (const d of [...doors, ...leaves]) if (!signs.some((p) => Math.hypot(p.x - d.x, p.z - d.z) < (d.mesh ? 2.5 : 3.1))) out.bad.push(id + ': no sign at ' + d.id);
      if (id !== 'hearthwick') for (const p of signs) if (!/oratory/.test(p.id) && ![...doors, ...leaves].some((d) => Math.hypot(p.x - d.x, p.z - d.z) < 2.5)) out.bad.push(id + ': a sign and no door, ' + p.id);
      for (const p of P) if (!p.name || !T.SIGNS[p.kind] || /undefined|NaN/.test(p.name + p.line + p.x + p.z)) out.bad.push(id + ': ' + JSON.stringify(p)); out.signs[id] = signs.length;
      const c = T.townSheet(id, 400), d = c && c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let dark = 0, light = 0; for (let i = 0; d && i < d.length; i += 4) { if (d[i] < 110) dark++; else if (d[i] > 200) light++; } if (!d || dark < 60 || light < 4000) out.bad.push(id + ': its sheet is blank, ' + dark + ', ' + light);
    }
    G.jump('map-portclare'); G.run(3, 1 / 30); out.shut = T.placesIn('portclare').filter((p) => !p.open).map((p) => p.id).join(); G.jump('crypt'); G.run(10, 1 / 30); G.noDraw = was; return out;
  });
  t.check('the map of a town has a sign on every door there that opens and on no other, each with a name, and a locked one is shown as shut', !maps.bad.length && Object.values(maps.signs).every((n) => n > 1) && maps.shut === 'coast-shuthouse', JSON.stringify(maps).slice(0, 900));

  // his second note of 9 Dec (Session 3185): the mouse banks a glider as the keys do. The view pushed to one side is a
  // turn held for as long as it is left there. It was caught up by the body in a quarter of a second, and the bank ended
  const mouse = await page.evaluate(() => {
    const I = G.Input, p = G.player, d = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); G.jump('glide'); G.run(45, 1 / 30);
    I.sim('forward', true); G.run(75, 1 / 60); I.sim('jump', true); G.run(60, 1 / 60);
    let turned = 0, last = p.yaw; const step = (n, look) => { for (let i = 0; i < n; i++) { if (look) I.lookX = look; G.run(1, 1 / 60); turned += d(last, p.yaw); last = p.yaw; } };
    step(6, -35); step(60); const first = turned; step(60); const second = turned - first, view = d(p.yaw, G.cam.yaw);
    step(6, 35); step(45); const t0 = turned; step(45);
    const out = { gliding: p.gliding, first, second, view, after: turned - t0, back: Math.abs(d(p.yaw, G.cam.yaw)) };
    I.sim('jump', false); I.sim('forward', false); G.jump('crypt'); G.run(30, 1 / 30); return out;
  });
  t.check('a glider banks for as long as the view is held to one side with the mouse, and flies straight when it is brought back', mouse.gliding && mouse.first > 0.8 && mouse.second > 1.1
    && Math.abs(mouse.view - 0.5) < 0.05 && Math.abs(mouse.after) < 0.02 && mouse.back < 0.05, JSON.stringify(mouse));

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
