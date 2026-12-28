// The jump-ins still work: the list, one jump from its address, a death that begins the jump again, what is in the places they
// open on, and the player's own save left exactly as it was. That every one of them opens where it says is `links`, a suite of
// its own since Session 3744 (it was five and a half of this one's thirteen minutes).
import { open, suite } from './lib/kit.mjs';

const t = suite('jumps'), game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
const ARMS_OUT = -12;   /* centimetres: how far inside his padded chest an elbow or a wrist of the Outlaw Chief's may be in a move (Session 3537; -20 to -27 before it) */
try {
  await game.title();
  // a save of the player's own, to prove that no jump reads or writes it
  await page.evaluate((m) => { localStorage.setItem('og2.save.c', m[0]); localStorage.setItem('og2.save.w', m[1]); }, MINE);

  await page.goto(game.url + '?jumps');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps', null, { timeout: 120000 });
  const list = await page.evaluate(() => ({ ids: G.jumps, links: [...document.querySelectorAll('.pn-jump')].map((a) => a.getAttribute('href')), started: G.started }));
  t.check('?jumps lists every jump-in as a link', !list.started && list.ids.length >= 10 && list.links.length === list.ids.length && list.ids.every((id) => list.links.some((l) => l.endsWith('?jump=' + id))), JSON.stringify(list.links));

  await page.goto(game.url + '?jump=nowhere');
  await page.waitForFunction(() => window.G && G.Panels && G.Panels.current === 'jumps', null, { timeout: 120000 });
  const lost = await page.evaluate(() => ({ said: document.querySelector('.pn-jumps .pn-tlost').textContent, started: G.started }));
  t.check('an unknown jump shows the list and says so', !lost.started && /nowhere/.test(lost.said), JSON.stringify(lost));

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

  /* a moving deck carries who stands on it (world/deck.js; Session 3698): through a turn at full sail the player, given no
     key, stays on the plank they stood on; and with the flag gone nothing of the ship is left in the vale */
  const deck = await page.evaluate(() => {
    G.jump('ship-deck'); G.S.w.shipGuests = true; const s = G.sail, p = G.player, at = () => p.pos.clone().applyMatrix4(s.ship.deck.inv); s.trim(2); s.lash = 1; G.run(60, 1 / 30);
    const a = at(), yaw = s.yaw; G.run(300, 1 / 30); const b = at(), o = { slid: +Math.hypot(a.x - b.x, a.z - b.z).toFixed(3), v: +s.v.toFixed(1), turned: +Math.abs(s.yaw - yaw).toFixed(2), on: p.grounded };
    G.S.w.flags.ship = undefined; G.run(2, 1 / 30); return { ...o, gone: !s.on && !s.ship.root.parent && !p.deck };
  });
  t.check('the test ship under way and turning carries the player on the plank they stand on, and leaves nothing behind when she goes', deck.on && deck.slid < 0.05 && deck.v > 8 && deck.turned > 0.8 && deck.gone, JSON.stringify(deck));
  /* leaving the sea for a coast (Session 3789): on her deck, running for the bow, the change of country is one step like any other, and the coast is there */
  const sea = await page.evaluate(() => {
    G.jump('sea-arrive'); const s = G.sail, C = G.crossing, p = G.player, at = () => p.pos.clone().applyMatrix4(s.ship.deck.inv); s.trim(2); G.run(2, 1 / 30); s.letGo(); G.run(5, 1 / 30);
    C.shift(2300 - C.at()[0], 0); C.seat();
    /* two enemies aboard with them, who come at them through it all (Session 3802) */
    const D = s.ship.deck, v3 = () => p.pos.clone(), on = (f) => f.pos.clone().applyMatrix4(D.inv), men = G.muster([-1.4, 1.4].map((x, i) => { const q = v3(); D.world(x, 3, -7, q); return { id: 'seacheck:' + i, kind: 'bandit', zone: 'sea', x: q.x, y: q.y, z: q.z, yaw: s.yaw + Math.PI }; }));
    p.hp = p.hpMax = 1e6; for (const f of men) { f.homeDeck = f.deck = D; f.deckK = 1; f.aggro(true); }
    let n = 0, was = null; while (G.zone === 'sea' && n++ < 1500) { was = { at: at(), w: C.at(), yaw: s.yaw, v: s.v, hour: G.sky.hour, men: men.map(on), hp: men.map((f) => f.hp) }; G.step(1 / 30); } const now = at();
    const crew = men.map((f, i) => [G.foes.filter((q) => q === f).length, G.actors.filter((q) => q === f).length, f.zone, f.deck === D, on(f).distanceTo(was.men[i]) < 0.4, f.hp === was.hp[i]].join()), hp0 = p.hp;
    const o = { n, zone: G.zone, slid: now.distanceTo(was.at), ship: Math.hypot(C.at()[0] - was.w[0], C.at()[1] - was.w[1]) - was.v / 30, turn: s.yaw - was.yaw, v: s.v - was.v, hour: G.sky.hour - was.hour, m: C.m, deck: p.deck === s.ship.deck, built: !!G.builtOf.coast, crew };
    G.run(240, 1 / 30); o.fight = [hp0 - p.hp > 5, men.every((f) => f.deck === D && !f.dead && Math.abs(on(f).x) < 5)].join();
    G.S.w.flags.ship = undefined; G.S.w.flags.sea = undefined; G.run(2, 1 / 30); return { ...o, gone: !s.on && !C.on };
  });
  t.check('a ship sails out of the sea and into the Coast with the player on her deck where they stood, her way and her heading unbroken', sea.zone === 'coast' && sea.deck && sea.slid < 0.2 && Math.abs(sea.ship) < 0.05 && sea.turn === 0 && Math.abs(sea.v) < 0.05 && Math.abs(sea.hour) < 0.01 && sea.m > 0.9 && sea.built && sea.gone, JSON.stringify(sea));
  t.check('two enemies aboard go through the change with her, each once, where they stood and as hurt as they were, and fight on in the Coast', sea.crew.join(' ') === '1,1,coast,true,true,true 1,1,coast,true,true,true' && sea.fight === 'true,true', JSON.stringify([sea.crew, sea.fight]));

  /* the swell of the open sea (Session 3805): she rides it and nothing on her deck slides, a jump comes down on its plank, a swimmer is as high as the water is, the view is never
     turned or tilted by it, and every other water is flat */
  const swell = await page.evaluate(async () => {
    const { Swell } = await import('/src/world/swell.js'), { waterAt } = await import('/src/world/land.js'); G.jump('sea-rough'); G.S.w.shipGuests = true; const s = G.sail, p = G.player, D = s.ship.deck, v = p.pos.clone(), at = () => p.pos.clone().applyMatrix4(D.inv), put = (x, y, z) => { D.world(x, y, z, v); p.pos.copy(v); p.vel.set(0, 0, 0); G.run(20, 1 / 30); };
    G.run(10, 1 / 30); s.letGo(); put(1.6, 2.2, -2); let a = at(), lo = 9, hi = -9, lean = 0, off = 0; const see = [G.cam.yaw - s.yaw, G.cam.pitch], hp = p.hp;
    for (let i = 0; i < 600; i++) { G.step(1 / 30); lo = Math.min(lo, s.y); hi = Math.max(hi, s.y); lean = Math.max(lean, Math.abs(s.pitch), Math.abs(s.roll)); if (p.deck !== D || !p.grounded) off++; }
    const o = { slid: at().distanceTo(a), rise: hi - lo, lean, off, view: Math.abs(G.cam.yaw - s.yaw - see[0]) + Math.abs(G.cam.pitch - see[1]) }; a = at(); G.tap('jump'); G.run(45, 1 / 30); o.jump = at().distanceTo(a);
    D.world(9, 0, 3.4, v); p.pos.copy(v); let wet = 0, tl = 9, th = -9; for (let i = 0; i < 300; i++) { G.step(1 / 30); if (i > 30) { wet = Math.max(wet, Math.abs(p.pos.y + 1.25 - Swell.at(p.pos.x, p.pos.z))); tl = Math.min(tl, p.pos.y); th = Math.max(th, p.pos.y); } }
    o.wet = wet; o.bob = th - tl; o.hurt = hp - p.hp; G.S.w.flags.ship = undefined; G.S.w.flags.sea = undefined; G.jump('ship-shore'); G.run(2, 1 / 30); o.flat = waterAt(600, 400) === 0 && Swell.k === 0 && !G.water.mesh.material.defines.ROUGH; G.S.w.flags.ship = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the open sea in a stiff wind lifts and leans the ship (never past 9 degrees) and carries whoever is on her deck or in the water, sliding, hurting and turning nobody; the vale’s water is flat', swell.slid < 0.02 && swell.off === 0 && swell.rise > 1.5 && swell.lean < 0.157 && swell.view < 1e-6 && swell.jump < 0.2 && swell.wet < 0.1 && swell.bob > 0.8 && swell.hurt === 0 && swell.flat, JSON.stringify(swell));

  /* the dark lighthouse (Session 3814): climbed from its quay to its lamp by somebody with no power, on foot and by jumps, unhurt; lit by hand, for good; and leapt from into the sea */
  /* every storey of the lighthouse, by the triangles it is drawn with, four spots to the metre: where a floor is drawn a body is held (Session 3824: a quarter
     of two of its floors held nobody, and a climber who walked one line up it never found out) */
  const storeys = await page.evaluate(async () => {
    G.jump('sea-light-foot'); G.run(5, 1 / 30); const { Zones } = await import('/src/world/collide.js'), Z = Zones.sea, m = G.Seas.things.find((q) => q.id === 'light').m.geometry, P = m.attributes.position, I = m.index, S = 0.25, o = {};
    for (const y of [9.03, 16, 19.7, 26, 31, 36.5]) { const seen = new Set(), bare = []; let n = 0;
      for (let i = 0, N = I ? I.count : P.count; i < N; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => { const q = I ? I.getX(i + k) : i + k; return [P.getX(q), P.getY(q), P.getZ(q)]; }); if (Math.abs(a[1] - y) > 0.05 || Math.abs(b[1] - y) > 0.05 || Math.abs(c[1] - y) > 0.05 || Math.hypot(a[0], a[2]) > 11) continue;
        const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2], det = ux * vz - uz * vx; if (det > -1e-4) continue;
        for (let u = Math.ceil(Math.min(a[0], b[0], c[0]) / S); u * S <= Math.max(a[0], b[0], c[0]); u++) for (let w = Math.ceil(Math.min(a[2], b[2], c[2]) / S); w * S <= Math.max(a[2], b[2], c[2]); w++) { const x = u * S, z = w * S, s = ((x - a[0]) * vz - (z - a[2]) * vx) / det, t = (ux * (z - a[2]) - uz * (x - a[0])) / det; if (s < 0 || t < 0 || s + t > 1 || seen.has(u + ',' + w)) continue; seen.add(u + ',' + w); const q = { x, z }; Z.resolve(q, 0.12, y + 0.03, 1.7); if (Math.hypot(q.x - x, q.z - z) > 0.01) continue; n++; if (Z.groundAt(x, z, y + 0.1) < y - 0.2) bare.push([x, z]); } }
      o[y] = [n, bare.length, bare.slice(0, 3)]; }
    for (const f of ['ship', 'sea']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the lighthouse holds a body wherever a floor of it is drawn, on all six storeys', Object.values(storeys).every(([n, bare]) => n > 40 && !bare), JSON.stringify(storeys));
  const light = await page.evaluate(async () => {
    const { WAY, outer } = await import('/src/world/lighthouse.js'), D = Math.PI / 180; G.jump('sea-light-foot'); G.run(5, 1 / 30); const p = G.player, o = { stuck: [], hurt: 0 }; p.pos.set(24.7, 2.05, 24.7); p.vel.set(0, 0, 0); G.run(5, 1 / 60);
    for (const [a, r, y, leap] of WAY) { const R = r || outer(y) + 0.75, x = Math.cos(a * D) * R, z = Math.sin(a * D) * R, sx = p.pos.x, sz = p.pos.z; let ok = false, up = false; G.hold('forward', true);
      for (let i = 0; i < 480 && !ok; i++) { const dx = x - p.pos.x, dz = z - p.pos.z; if (Math.hypot(dx, dz) < 0.45 && (!y || Math.abs(p.pos.y - y) < 0.6) && p.grounded) { ok = true; break; } G.cam.yaw = Math.atan2(-dx, -dz); if (leap && !up && p.grounded && Math.hypot(p.pos.x - sx, p.pos.z - sz) > 0.35) { G.tap('jump'); up = true; } G.step(1 / 60); }
      G.hold('forward', false); if (!ok) { o.stuck.push(a + ':' + p.pos.toArray().map((v) => v.toFixed(1))); break; } }
    o.high = p.pos.y; o.hurt = p.hpMax - p.hp; const hp = p.hp;
    G.cam.yaw = Math.atan2(-Math.cos(160 * D), -Math.sin(160 * D)); G.hold('forward', true); G.run(200, 1 / 60); G.hold('forward', false); o.leap = p.pos.y < 1.5 && p.hp === hp && !p.dead;
    p.pos.set(0, 36.55, 2.1); p.vel.set(0, 0, 0); G.run(60, 1 / 60); o.dark = !G.light.lit; o.ask = G.prompt && G.prompt.label; G.tap('interact'); G.run(180, 1 / 60); o.lit = !!G.S.w.flags['lit:light'] && G.control && G.light.k > 0; G.run(60, 1 / 60); o.once = !(G.prompt && G.prompt.label === 'Light the lamp');
    G.sail.x += 500; G.crossing.home(); o.ship = Math.hypot(G.sail.x, G.sail.z); for (const f of ['ship', 'sea', 'lit:light']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the lighthouse at sea is climbed from its quay to its lamp on foot and by jumps, unhurt; the lamp is lit once by hand and for good; the leap from the top is into deep water; and the ship is brought to whoever wakes there', !light.stuck.length && light.high > 36 && light.hurt <= 0 && light.leap && light.dark && light.ask === 'Light the lamp' && light.lit && light.once && light.ship < 60, JSON.stringify(light));
  /* the blue ice (Session 3819): from the ship's deck to the far wall of its hall and up to its chest, by somebody with no power; and it moves, with the ship and whoever is in it */
  const blue = await page.evaluate(async () => {
    const m = await import('/src/world/seaice.js'); G.jump('sea-ice-hall'); G.run(5, 1 / 30); const p = G.player, s = G.sail, o = { stuck: [] }; p.pos.copy(s.ship.deck.world(0, 2.3, 1, p.pos.clone())); p.vel.set(0, 0, 0); G.run(30, 1 / 60); o.aboard = p.deck === s.ship.deck;
    for (const [lx, lz, leap] of [[2, 68, 2.7], [-8, 62], [-8, 56], [-10, 44], [-13, 36], [-6, 28], [3, 22], [6, 13], [4, 5], [-3, -34], [-3, -41], [0, -26], [20, -12], [28, -12.5], [34.9, -13.4]]) { const [x, z] = m.out(lx, lz), sx = p.pos.x, sz = p.pos.z; let ok = false, up = false; G.hold('forward', true);
      for (let i = 0; i < 600 && !ok; i++) { const dx = x - p.pos.x, dz = z - p.pos.z; if (Math.hypot(dx, dz) < 0.5 && p.grounded) { ok = true; break; } G.cam.yaw = Math.atan2(-dx, -dz); if (leap && !up && p.grounded && Math.hypot(p.pos.x - sx, p.pos.z - sz) > leap) { G.tap('jump'); up = true; } G.step(1 / 60); }
      G.hold('forward', false); if (!ok) { o.stuck.push([lx, lz, ...m.into(p.pos.x, p.pos.z), p.pos.y].map((v) => +v.toFixed(1))); break; } }
    G.run(80, 1 / 60); o.ask = G.prompt && G.prompt.label; o.hurt = p.hpMax - p.hp; o.under = G.under;
    const at = G.Seas.region.origin.slice(), was = [p.pos.x, p.pos.z, s.x, s.z]; G.run(300, 1 / 30); const now = G.Seas.region.origin; o.went = Math.hypot(now[0] - at[0], now[1] - at[1]); o.still = Math.max(...[p.pos.x, p.pos.z, s.x, s.z].map((v, i) => Math.abs(v - was[i]))); for (const f of ['ship', 'sea']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the blue ice is walked into from a ship, to the far wall of its hall and up to its chest, with no power and unhurt; and it goes on its way with the ship beside it', blue.aboard && !blue.stuck.length && blue.ask === 'Open the chest' && blue.hurt <= 0 && blue.under === 'sea-ice' && blue.went > 1 && blue.went < 10 && blue.still < 0.5, JSON.stringify(blue));

  /* the fog that stays (Session 3817): its eleven ships walked by somebody with no power, in to the chest and back to their own by the other way, unhurt and dry; the plank behind them gone; and out of the water by a net on each ship that has one */
  const fog = await page.evaluate(() => {
    G.jump('sea-fog-first'); G.run(90, 1 / 30); const p = G.player, o = { stuck: [], wet: 0, hurt: 0, nets: [] };
    const to = (x, z, leap, r = 0.45, secs = 9) => { let up = false; G.hold('forward', true); for (let i = 0; i < secs * 30; i++) { const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz); if (d < r && p.mode === 'move' && p.grounded) break; G.cam.yaw = Math.atan2(-dx, -dz); if (leap && !up && p.grounded && d < leap) { G.tap('jump'); up = true; } G.run(1, 1 / 30); o.wet = Math.max(o.wet, p.wet); } G.hold('forward', false); G.run(6, 1 / 30); return Math.hypot(x - p.pos.x, z - p.pos.z) < r + 0.6; };
    const go = (l) => { for (const [n, x, z, leap] of l) if (!to(x, z, leap)) { o.stuck.push(n + ':' + p.pos.toArray().map((v) => v.toFixed(1))); return; } };
    go([['1', 20.6, 17], ['2', 16.4, 16.9], ['net', 13.8, 19], ['3', 10, 19], ['mast0', 10.6, 17.3], ['mast', 8.6, 17.1], ['5', -8.4, 17.1], ['plank', -9.8, 13.2], ['6', -18.6, 13.2], ['6b', -19.4, 11], ['6c', -19.6, 5], ['bridge', -21.4, -1.6], ['7', -16.9, -15.2], ['7a', -15.5, -18.8], ['7b', -13, -19.6], ['7c', -15.6, -25.2], ['7d', -16.7, -25.6], ['7e', -16.7, -29.4], ['7f', -13.6, -30.6], ['yard', -13.2, -29.9, 3], ['yard2', -6, -29.9], ['8', -4.6, -31.6], ['gap', -2.8, -34.6], ['9', 4.4, -34.6], ['9b', 5, -30], ['sling', 7.6, -25], ['10', 17.6, -25], ['10b', 18, -14], ['port', 16.9, -4.5], ['11', 12.6, -4.5], ['11b', 7, -6.4], ['11c', 2, -6.4], ['11d', -1.4, -5.4]]);
    G.run(30, 1 / 30); o.ask = G.prompt && G.prompt.label; o.gone = !!G.S.w.flags['fog:plank'] && !G.fog.plank.d.on;
    if (!o.stuck.length) go([['11e', 2, -6.4], ['11f', 6.6, -5.6], ['boom0', 8.2, -5.6], ['boom', 8.2, -2.6, 2.4], ['boom2', 8.2, 11.6], ['3b', 8.2, 13.6], ['3c', 8.6, 14.6], ['3d', 9.9, 18], ['2b', 15, 19, 4.8] /* (her rail stands where it is drawn, a hand further in: Session 3874) */, ['2c', 16.4, 16.9], ['1b', 21.2, 16.9], ['1c', 25.6, 17.6], ['own', 31.5, 17.6, 5.7]]);
    o.home = p.deck === G.sail.ship.deck; o.dry = o.wet < 0.3; o.hurt = p.hpMax - p.hp;
    for (const s of G.fog.ships) { const u = s.row.ups[0]; if (!u) continue; const w = s.d.world(u.x + u.e * 1.3, -1, u.z).clone(), q = s.d.world(u.in, 0, u.z).clone(); p.pos.set(w.x, -1.1, w.z); p.vel.set(0, 0, 0); p.grounded = false; G.run(10, 1 / 30); to(q.x, q.z, 0, 0.9, 7); G.run(30, 1 / 30); const on = G.fog.on(p.pos); if (!on || on.row !== s.row) o.nets.push(s.row.id); }
    for (const f of ['ship', 'sea', 'fog:plank']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); o.after = !!G.music; return o;
  });
  t.check('the eleven ships in the fog are walked in to the chest and back by another way, on foot, dry and unhurt; the plank behind goes; and a net brings a swimmer up onto each', !fog.stuck.length && fog.dry && fog.hurt <= 0 && fog.ask === 'Open the chest' && fog.gone && fog.home && !fog.nets.length && !fog.after, JSON.stringify(fog));

  /* and it wants your ship too (Session 3851; world/fogtie.js): the last chest gives the axe once; the crews come and throw their lines, and while one is on her she goes nowhere; a save made on their net, on the
     deck of the last ship or aboard your own is taken up on a floor; let go eight times over, nothing is lost and she is cut loose still; and once she is clear it is over for good */
  const crews = await page.evaluate(async () => {
    const { continueGame } = await import('/src/game/play.js'), { equip } = await import('/src/game/state.js'), p = G.player, T = G.fog.tie, o = { saves: [] }, held = () => G.S.c.inv.filter((q) => q[0] === 'cast_off').length, { Grip } = await import('/src/world/foggrab.js'); Grip.off = true; /* (what their hands do is the next check's) */ G.jump('sea-fog-last'); G.run(60, 1 / 30); p.pos.set(-1.2, 2.7, -5.3); G.run(6, 1 / 30); o.ask = G.prompt && G.prompt.label; o.calm = !T.phase && !G.foes.some((f) => /^fog:/.test(f.id)); G.tap('interact'); G.run(60, 1 / 30); G.Drops.gather(); o.axe = held();
    for (let i = 0; i < 60 && T.count() < 1; i++) { p.hp = p.hpMax; G.run(15, 1 / 30); } o.first = +T.t.toFixed(0); o.men = T.men.length; const s = G.sail, x = s.x, z = s.z; s.set = 2; G.run(60, 1 / 30); o.held = Math.hypot(s.x - x, s.z - z) < 0.1 && !G.crossing.made().length; s.set = 0;
    for (const at of [[21.4, 5.3, 5.3], [0, 2.7, -5.6], [30, 2.2, 17]]) { p.act = null; p.mode = 'move'; p.hp = p.hpMax; p.pos.set(...at); p.vel.set(0, 0, 0); G.run(8, 1 / 30); G.Save.write(); continueGame(); G.run(75, 1 / 30); o.saves.push(p.grounded && p.wet < 0.1 && Math.hypot(p.pos.x - at[0], p.pos.z - at[2]) < 2.5 && G.sail.on); }
    o.three = T.count(); for (let i = 0; i < 200 && T.phase !== 'bound'; i++) { p.hp = p.hpMax; G.run(15, 1 / 30); } o.bound = T.phase; G.run(30, 1 / 30); o.free = !p.rapt && p.grounded && p.deck === G.sail.ship.deck && T.count() === 8 && !G.foes.some((f) => f.ai === 'fight'); equip('cast_off'); for (const l of T.lines) T.cut(l); o.loose = (G.run(5, 1 / 30), !G.fogHeld);
    /* (she lies a good way off, he is aboard, and that is all it asks) */ const d = G.sail; d.x = 31.7; d.z = -78; d.place(true); d.ship.deck.world(0, 2.2, 0, p.pos); p.vel.set(0, 0, 0); G.run(4, 1 / 30); o.away = !!G.S.w.flags['fog:away']; o.links = G.fog.links.filter((l) => !l.d.on).map((l) => l.q.id).join(); G.Save.write(); continueGame(); G.run(60, 1 / 30); o.again = T.phase; o.still = held(); o.shut = !!G.S.w.taken['chest:sea-fog-last']; o.needle = Object.values((await import('/src/game/treasures.js')).LEFT).flat().filter((id) => !G.chests.some((c) => c.def.id === id)).join(); /* (what the needle seeks is a chest there is) */
    for (const f of ['ship', 'sea', 'fog:away', 'fog:axe']) G.S.w.flags[f] = undefined; G.S.w.taken['chest:sea-fog-last'] = undefined; Grip.off = false; G.run(2, 1 / 30); return o;
  });
  t.check('the last ship in the fog gives its axe once; the crews tie your ship and she is held; saves made in the middle of it are taken up on a floor; too slow loses nothing; and cut loose and away, it is over for good', crews.ask === 'Open the chest' && crews.calm && crews.axe === 1 && crews.first >= 9 && crews.men > 8 && crews.held && crews.saves.every(Boolean) && crews.three === 3 && crews.bound === 'bound' && crews.free && crews.loose && crews.away && crews.links === '' && !crews.again && crews.still === 1 && crews.shut && crews.needle === '', JSON.stringify(crews));

  /* and how they take you (Session 3904; world/foggrab.js): with empty hands, half a second's warning first; six presses a second are loose of one of them in one to two seconds, at thirty steps a second and at a hundred and forty four; struck as he
     reaches, he does not; let go at once when he is gone; not a press, and it is the rail, the water, no save made there, and drowned; the power throws you out of it, and all of them off; and one struck as he climbs falls back */
  const hands = await page.evaluate(async () => {
    const { Grip, GRAB } = await import('/src/world/foggrab.js'), p = G.player, T = G.fog.tie, o = { free: [], warn: [] }, near = (f) => Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z);
    const lid = () => { G.jump('sea-fog-last'); G.run(40, 1 / 30); p.pos.set(-1.2, 2.7, -5.3); G.run(6, 1 / 30); G.tap('interact'); G.run(75, 1 / 30); }, until = (fn, secs, hz = 30) => { let i = 0; for (; i < secs * hz && !fn(); i++) G.run(1, 1 / hz); return i / hz; }, reach = () => T.men.find((f) => f.hands === 'reach');
    for (const hz of [30, 144]) { lid(); until(reach, 40); o.bare = !reach().anim.handR && !reach().edge.length; o.warn.push(+until(() => Grip.at, 3, hz).toFixed(2)); Grip.next = 1e9; let t = 0, q = 0; for (; t < 6 && Grip.men.length; t += 1 / hz) { if ((q += 6 / hz) >= 1) { q -= 1; G.tap('attack'); } G.run(1, 1 / hz); } o.free.push(+t.toFixed(2)); o.loose = !p.down && !p.pose && !p.clutch && p.hp === p.hpMax && G.t < Grip.next; }
    lid(); until(reach, 40); { const f = reach(); G.run(6, 1 / 30); f.hp -= 1; until(() => f.hands !== 'reach', 1); o.broken = !Grip.at && !p.down; } until(() => Grip.at === 'deck', 40); for (const f of [...Grip.men]) { f.hp = 0; f.die ? f.die(p) : (f.dead = true); } G.run(3, 1 / 30); o.dead = !Grip.at && !p.down && !p.pose;
    until(() => Grip.at === 'water', 60); G.run(20, 1 / 30); o.under = p.mode === 'dive' && p.pos.y < -1.5; o.unsaved = !G.Save.write(); o.drowned = +until(() => p.dead, 60).toFixed(0); o.deep = p.pos.y < -15; G.run(3, 1 / 30); o.after = !Grip.at && !p.clutch;
    G.jump('sea-fog-deep-power'); G.run(30, 1 / 30); o.three = Grip.men.length; G.hold('jump', true); o.up = +until(() => p.mode !== 'dive', 12).toFixed(1); G.run(4, 1 / 30); G.hold('jump', false); o.shaken = !Grip.at && p.pos.y > -1.3;
    lid(); Grip.off = true; T.riseT = 1e9; const c = T.rise(T.under(), p.pos, 'fog:sea:check'); until(() => c.hands === 'climb', 20); G.run(15, 1 / 30); o.climbs = c.hands === 'climb' && c.pos.y > -1.6; c.hp -= 1; G.run(3, 1 / 30); o.back = c.hands; const e = T.rise(T.under(), p.pos, 'fog:sea:check2'); until(() => !e.hands, 30); G.run(10, 1 / 30); o.aboard = e.grounded && e.pos.y > 1 && !e.adrift; void near; void GRAB;
    Grip.off = false; for (const f of ['ship', 'sea', 'dive', 'fog:away', 'fog:axe']) G.S.w.flags[f] = undefined; G.S.w.taken['chest:sea-fog-last'] = undefined; G.run(2, 1 / 30); G.jump('warden'); G.run(4, 1 / 30); o.gone = !G.diving && !G.fogHeld /* (and her ropes do not hold a ship that is elsewhere) */; return o;
  });
  t.check('the crews in the fog take hold with empty hands: warned of, broken by a blow, shaken off in one to two seconds at any frame rate, let go when he who holds is gone; else the rail, the deep with no save in it, and drowned; the power throws them all off; and they climb out of the water, or are knocked back in', hands.bare && hands.warn.every((w) => w > 0.4 && w < 1) && hands.free.every((q) => q >= 1 && q <= 2) && Math.abs(hands.free[0] - hands.free[1]) < 0.25 && hands.loose && hands.broken && hands.dead && hands.under && hands.unsaved && hands.drowned > 14 && hands.drowned < 40 && hands.deep && hands.after && hands.three === 3 && hands.up < 5 && hands.shaken && hands.climbs && (hands.back === 'drop' || hands.back === 'sink') && hands.aboard && hands.gone, JSON.stringify(hands));

  /* the rooms under your ship's decks (Session 3861): walked down into from her wheel with no fade, stood still in a high sea at 30 and at 144 steps a second, run and
     rolled against from inside, and slept in while she sails */
  const below = await page.evaluate(async () => {
    const was = G.noDraw; G.jump('ship-home'); G.noDraw = true; G.sail.trim(2); G.run(120, 1 / 60); G.tap('interact'); G.run(40, 1 / 60); const p = G.player, s = G.sail, D = s.ship.deck, v = p.pos.clone(), at = () => D.local(p.pos, v), o = { stuck: '', dark: 0 }, TAU = Math.PI * 2;
    const go = (x, z) => { let n = 0; G.hold('forward', true); while (n++ < 300) { const l = at(), dx = x - l.x, dz = z - l.z; if (Math.hypot(dx, dz) < 0.3) break; G.cam.yaw = D.yaw + Math.atan2(-dx, -dz); G.run(1, 1 / 30); o.dark = Math.max(o.dark, G.post.final.uniforms.uFade ? G.post.final.uniforms.uFade.value : 0); } G.hold('forward', false); G.run(6, 1 / 30); if (n > 299 && !o.stuck) o.stuck = [x, z, at().toArray().map((q) => q.toFixed(2))].join(' '); };
    const put = (x, y, z) => { D.world(x, y + 0.02, z, p.pos); p.vel.set(0, 0, 0); p.deck = D; p.deckK = 1; p.grounded = true; p.act = null; G.run(3, 1 / 30); };
    for (const [x, z] of [[2.6, 7.5], [2.6, 5.6], [2.6, 1.9], [0, 2.9], [0, 6.6], [0, 8.6], [-0.9, 9.9]]) go(x, z); o.cabin = at().y; for (const [x, z] of [[0, 8.6], [0.9, 8], [2, 8], [2, 4.2], [1.2, 3.6], [0.9, 1], [0.9, -0.9], [0.6, -8.4]]) go(x, z); o.hold = at().y; o.in = G.Below.has(p);
    /* still */
    G.jump('ship-cabin-night'); G.noDraw = true; G.run(10, 1 / 30); o.still = []; for (const hz of [30, 144]) for (const q of [[0.2, 1.5, 12.6], [0.6, -0.8, -6]]) { put(...q); const a = at().clone(), e = G.cam.yaw - D.yaw, pit = G.cam.pitch; let far = 0, turn = 0, wet = 0; for (let i = 0; i < 2 * hz; i++) { G.run(1, 1 / hz); far = Math.max(far, at().distanceTo(a)); turn = Math.max(turn, Math.abs(G.cam.yaw - D.yaw - e), Math.abs(G.cam.pitch - pit)); wet = Math.max(wet, p.wet); } o.still.push([far, turn, wet]); }
    /* thrown at her sides */
    o.out = []; for (const q of [[0, 1.5, 7], [-1.2, 1.5, 10.6], [1.7, -0.8, 0.6], [0.9, -0.8, 1], [0.6, -0.8, -8.3]]) for (let k = 0; k < 8; k++) { put(...q); G.hold('sprint', true); G.hold('forward', true); for (let i = 0; i < 36; i++) { G.cam.yaw = D.yaw + (k + 0.44) / 8 * TAU; G.run(1, 1 / 30); if (i === 5) G.tap('jump'); if (i === 18) G.tap('dodge'); } G.hold('forward', false); G.hold('sprint', false); G.run(12, 1 / 30); const l = at(); if (p.deck !== D || p.wet > 0 || l.y < -0.9 || Math.abs(l.x) > 3.7) o.out.push([q, k, l.toArray().map((n) => n.toFixed(1))].join(' ')); }
    /* run at her bow, jumping: nobody goes through where her sides meet; and from the locker there one can stand and go over */
    o.bow = []; for (const x of [-0.9, 0, 0.9]) for (const k of [-2, -1, 1, 2]) for (const j of [5, 14]) { put(x, 3.1, -11); G.hold('sprint', true); G.hold('forward', true); let top = 0; for (let i = 0; i < 60; i++) { G.cam.yaw = D.yaw + k * 0.3; G.run(1, 1 / 30); if (i === j || i === j + 30) G.tap('jump'); const l = at(); top = Math.max(top, l.y); if (l.z < -14.3 && top < 5) { o.bow.push([x, k, j, l.toArray().map((n) => n.toFixed(1))].join(' ')); break; } } G.hold('forward', false); G.hold('sprint', false); }
    put(1.95, 3.9, -10.6); G.run(30, 1 / 30); o.locker = at().y; G.hold('forward', true); for (let i = 0; i < 80 && p.deck === D; i++) { G.cam.yaw = D.yaw - Math.PI / 2; G.run(1, 1 / 30); if (i % 25 === 2) G.tap('jump'); } G.hold('forward', false); o.over = p.deck !== D; s.set = 0; s.v = 0;
    /* asleep, and she sails on */
    s.set = 2; s.v = 14; put(1.5, 1.5, 10.2); o.ask = G.prompt && G.prompt.label; if (G.prompt) G.prompt.go(); await new Promise((r) => setTimeout(r, 0)); G.run(120, 1 / 30); const a = at().clone(), w = G.crossing.at(), c = D.local(G.camera.position, v.clone()); G.run(90, 1 / 30); const w2 = G.crossing.at(); o.bed = [G.rest.on, G.S.w.restAt, p.mode].join(); o.lay = at().distanceTo(a); o.eye = D.local(G.camera.position, v.clone()).distanceTo(c); o.went = Math.hypot(w2[0] - w[0], w2[1] - w[1]);
    G.rest.leave(); G.run(70, 1 / 30); o.up = p.grounded && p.deck === D;
    /* saved below, sailed on from, and taken up again: in the same place in her, and dry */
    const { Save } = await import('/src/game/save.js'), { continueGame } = await import('/src/game/play.js'); o.load = []; for (const q of [[0.2, 1.5, 12.4], [1.3, -0.8, 3.2], [2, 0.33, 6.1]]) { s.set = 2; s.v = 14; put(...q); const b = at().clone(); Save.write(); G.run(150, 1 / 30); continueGame(); G.run(20, 1 / 30); o.load.push([at().distanceTo(b), p.wet, p.deck === D]); }
    o.errs = G.errs.length; for (const f of ['ship', 'sea']) G.S.w.flags[f] = undefined; G.S.w.restAt = 'crypt'; G.run(2, 1 / 30); o.gone = !G.Below.on; G.noDraw = was; return o;
  });
  t.check('the rooms under the ship’s decks are walked down into from her wheel with no fade, stood in without sliding or turning at 30 and at 144 steps a second, and not left through her sides', !below.stuck && below.dark < 0.01 && below.in && Math.abs(below.cabin - 1.5) < 0.05 && Math.abs(below.hold + 0.8) < 0.05 && below.still.every((q) => q[0] < 0.05 && q[1] < 0.001 && q[2] === 0) && !below.out.length, JSON.stringify(below));
  t.check('the ship’s bow holds one who runs and jumps at it, and is got over from the locker at her side', !below.bow.length && Math.abs(below.locker - 3.9) < 0.05 && below.over, JSON.stringify([below.bow, below.locker, below.over]));
  t.check('a save made in her rooms, sailed on from and taken up again, wakes its owner in the same place in her and never in the sea', below.load.length === 3 && below.load.every((q) => q[0] < 0.1 && q[1] === 0 && q[2]), JSON.stringify(below.load));
  t.check('one asleep in her bunk is carried with her, and the view with them', below.ask === 'Sleep' && below.bed === 'true,ship,rest' && below.lay < 0.02 && below.eye < 0.05 && below.went > 20 && below.up && below.gone, JSON.stringify(below));
  /* she lies at a quay and you wake on it (Session 3863; world/gangway.js), the plank is walked both ways, her rail is caught by one who jumps at her side, and what a rest does to her */
  const quay = await page.evaluate(async () => {
    const was = G.noDraw; G.noDraw = true; const { restNow } = await import('/src/game/play.js'), { S } = await import('/src/game/state.js'), { berthAt, Gangway } = await import('/src/world/gangway.js'), c = G.crossing, W = (n) => G.run(n, 1 / 30), out = {}, off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const go = (f) => { G.hold('forward', true); for (let i = 0; i < 200; i++) { const [x, z] = f(), p = G.player, dx = x - p.pos.x, dz = z - p.pos.z; if (Math.hypot(dx, dz) < 0.35) break; G.cam.yaw = Math.atan2(-dx, -dz); W(1); } G.hold('forward', false); W(4); };
    const walk = (e = -1) => { const s = G.sail, D = s.ship.deck, v = new THREE.Vector3(), on = (x, z) => () => { const q = D.world(x, 2.1, z, v); return [q.x, q.z]; }, foot = Gangway.d.world(0, 0, Gangway.len - 0.3).clone(), ashore = [G.player.pos.x, G.player.pos.z]; let wet = 0; go(() => [foot.x, foot.z]); wet += G.player.wet; go(on(3.4 * e, 2.2)); go(on(1.2 * e, 2.2)); const up = G.player.deck === D; go(on(3.4 * e, 2.2)); go(() => [foot.x, foot.z]); go(() => ashore); return [up, G.player.deck === null, wet + G.player.wet < 0.01, off([G.player.pos.x, G.player.pos.z], ashore) < 0.6].join(); };
    for (const id of ['redmouth', 'portclare']) { if (id === 'redmouth') G.jump('ship-quay'); else c.skip(id); W(140); const p = G.player, a = c.at(); out[id] = [G.zone, Gangway.at, p.wet, p.deck === null, off(a, berthAt(id)) < 0.1, walk()].join(); }
    restNow(S.w.restAt); W(20); out.stays = off(c.at(), berthAt('portclare')) < 0.1;
    /* steered in by hand and slowly, the other way about, she lies to and puts out her plank; and with the wheel hard over as she leaves she touches nothing (Session 3874) */
    { const s = G.sail, yaw = s.yaw, n = Math.sin(yaw), k = Math.cos(yaw); s.x += 6 * k - 10 * n; s.z -= 6 * n + 10 * k; s.yaw = yaw + Math.PI + 0.5; s.v = 1; Gangway.held = null; let t = 0; W(2); const gone = !Gangway.at; while (!Gangway.at && t++ < 900) W(1); W(60); out.byhand = [gone, Gangway.at, walk(1)].join();
      const said = []; G.on('note', (m) => said.push(m)); s.ship.deck.world(0, 2.15, 3, G.player.pos); G.player.deck = s.ship.deck; G.player.deckK = 1; W(6); s.take(); W(10); G.tap('forward'); W(4); G.tap('forward'); G.hold('left', true); W(180); G.hold('left', false); out.off = !said.some((m) => /touched|struck/.test(m)) && !Gangway.at && s.v > 4; s.letGo(); }
    { const q = G.player, d = G.sail.ship.deck; d.world(0, 2.15, 3, q.pos); q.vel.set(0, 0, 0); q.deck = d; q.deckK = 1; W(6); } c.skip('aurenne'); W(140); const far = c.at(); out.aboard = G.player.deck === G.sail.ship.deck && !Gangway.at; restNow('ship'); W(20); out.bed = off(c.at(), far) < 0.5;
    G.jump('sea-fog-first'); W(60); const p = G.player, D = G.sail.ship.deck; out.leap = [25.4, 25.8, 26.2].map((x) => { p.act = null; p.mode = 'move'; p.pos.set(x, 2.2, 17.6); p.vel.set(0, 0, 0); W(6); G.hold('forward', true); for (let i = 0; i < 70; i++) { G.cam.yaw = -Math.PI / 2; if (i === 4) G.tap('jump'); W(1); } G.hold('forward', false); return p.deck === D && p.wet < 0.1; }).join();
    G.noDraw = was; return out;
  });
  t.check('a harbour chosen on the chart is woken in on its quay, with your ship tied up beside it and a plank to walk aboard by and back; one with no quay leaves you aboard; a rest beside her or in her own bed never moves her; brought in by hand she ties up either way about, and leaves touching nothing; and one who jumps at her side catches her rail', quay.redmouth === 'vale,redmouth,0,true,true,true,true,true,true' && quay.portclare === 'coast,portclare,0,true,true,true,true,true,true' && quay.stays && quay.byhand === 'true,portclare,true,true,true,true' && quay.off && quay.aboard && quay.bed && quay.leap === 'true,true,true', JSON.stringify(quay));


  /* the drowned town (Session 3818): its tower is climbed out of the sea with no power, unhurt; its bell is answered from below; the ship is tied up by hand at the flat rock; the stone at the top gives skating;
     and one room under the water holds air: the breath comes back there, its floor is walked, and it is left by diving */
  const town = await page.evaluate(async () => {
    const T = await import('/src/world/seatown.js'); const { SPIRE, STONE } = await import('/src/world/seaspire.js'); G.jump('sea-town-climb'); G.run(5, 1 / 30); const p = G.player, S = G.seatown, s = G.sail, o = { stuck: [] }, hp = p.hp;
    const put = (u, v, y) => { const [x, z] = T.at(u, v); p.mode = 'move'; p.pos.set(x, y, z); p.vel.set(0, 0, 0); G.run(10, 1 / 60); };
    const go = (u, v, y, leap, near = 0.8) => { const [x, z] = T.at(u, v); let up = false, ok = false; G.hold('forward', true); for (let i = 0; i < 660 && !ok; i++) { const dx = x - p.pos.x, dz = z - p.pos.z, h = Math.hypot(dx, dz), dy = y - p.pos.y; if (p.mode === 'dive' ? Math.hypot(h, dy - 0.95) < 0.7 : h < 0.4 && Math.abs(dy) < near && (p.grounded || p.pos.y < p.waterY - 1)) { ok = true; break; }
      G.cam.yaw = Math.atan2(-dx, -dz); G.cam.pitch = p.mode === 'dive' ? -Math.atan2(dy - 0.95, Math.max(h, 0.1)) : 0; if (leap && !up && p.grounded && h < 3) { G.tap('jump'); up = true; } G.step(1 / 60); } G.hold('forward', false); if (!ok) o.stuck.push([u, v, y].join() + ' at ' + p.pos.toArray().map((q) => q.toFixed(1))); return ok; };
    o.tied = S.tied; put(-7.7, 9.6, -1.2); for (const w of T.WAY) if (!go(...w)) break; o.high = p.pos.y; o.hurt = hp - p.hp; const at3 = (x, y, z) => { p.pos.set(x, y, z); p.vel.set(0, 0, 0); G.run(30, 1 / 60); };
    at3(SPIRE.bell[0], SPIRE.bell[1] - 3.9, SPIRE.bell[2]); o.ask = G.prompt && G.prompt.label; G.tap('interact'); G.run(660, 1 / 60); o.rings = S.struck; /* three strokes, and the first of the three that answer */
    for (let i = 0; i < 60 && !S.dead.gathered() && !S.dead.lure.holds(); i++) G.run(10, 1 / 60);   /* (it sleeps until they have: Session 3825) */
    { const D = S.dead, off = () => [...D.list, ...(D.host || [])].filter((b) => Math.hypot(b.x, b.z) < 25).length; for (let i = 0; i < 40 && D.list.length < 26; i++) G.run(10, 1 / 60); S.rang = -1e9; S.ring(); G.run(840, 1 / 30); o.lured = off(); o.awake = D.lure.holds(); D.lure.at = -1e9; G.run(900, 1 / 30); o.home = !D.lure.on && off() >= 20; }   /* they go to the bell that answers, and the stone does not sleep for it; and come back (Session 3919) */
    at3(STONE.x + 1.3, STONE.y + 0.05, STONE.z + 0.9); o.stone = G.prompt && G.prompt.label; G.tap('interact'); G.run(20, 1 / 60); o.gift = (G.S.c.moves || []).join(); for (let i = 0; i < 60 && p.rapt; i++) G.run(10, 1 / 60);   /* (its moment holds him) */ s.set = 0; s.v = 0; S.tied = false; put(T.CAMP.u - T.CAMP.ledge + 1.6, T.CAMP.v, T.CAMP.quay); [s.x, s.z] = T.at(T.CAMP.u - T.CAMP.ledge - 6, T.CAMP.v + 1); s.v = 0; G.run(20, 1 / 60); o.tie = G.prompt && G.prompt.label; G.tap('interact'); G.run(60, 1 / 30); o.held = S.tied;
    G.jump('sea-town-square'); G.run(5, 1 / 30); for (const w of [[52, -1, -10.5], [59.2, -4.6, -13], [59.2, -8, -13.2], [61.2, -10.9, -13.4], [61.8, -11.4, -10.2, false, 2]]) if (!go(...w)) break; const b = G.diving.breath; G.run(60, 1 / 60); o.air = b < 25 && G.diving.breath > b + 3 && p.mode === 'move'; go(61.6, -12.7, -11.8); go(60.4, -12.75, -10.86); go(59.4, -12.6, -10.55); go(59.4, -10.4, -10.55); o.dry = p.grounded && p.pos.y - T.AIR.level;
    go(59.4, -12.6, -10.55); go(60.5, -12.75, -10.86); go(62.2, -12, -12.1); G.cam.pitch = 1; G.tap('walk'); G.run(20, 1 / 60); o.down = p.mode; for (const f of ['ship', 'sea', 'dive']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the drowned town: its tower is climbed out of the sea with no power, unhurt; its bell is answered, and the dead in the water go to the one that answers and come back; the ship is tied up by hand at Orla’s rock; the stone at the top gives skating; and the dry room under the sea gives breath, a floor and a way back down', !town.stuck.length && town.high > 25 && town.hurt <= 0 && town.tied && town.ask === 'Ring the bell' && town.rings > 3 && town.lured === 0 && town.awake && town.home && town.stone === 'Touch the stone' && town.gift === 'uisce:sprint' && town.tie === 'Tie up the ship' && town.held && town.air && town.dry > 0 && town.down === 'dive', JSON.stringify(town));

  /* the five rings (Session 3837): off the first rock and straight on, a glider with the least magicka there is goes through all five in one flight, the great air stands from
     then on and is had to its court and its chest; and one who comes down after three has lost nothing but the three */
  const rings = await page.evaluate(async () => {
    G.noDraw = true; const F = await import('/src/world/fiverings.js'); G.jump('sea-rings-top'); G.run(10, 1 / 30); const p = G.player, R = G.fiverings, o = { lit: 0 }, aim = (x, z) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); };
    p.mp = p.mpMax = 40; const hp = p.hp, fly = (n, secs) => { G.hold('forward', true); let up = false; for (let i = 0; i < secs * 30 && R.lit.filter(Boolean).length < n; i++) { const k = R.lit.filter(Boolean).length, u = F.back(p.pos.x, p.pos.z)[0], q = F.RINGS[Math.max(k, u < -165 ? 0 : 1)]; aim(...F.at(q.u + 6, q.v)); if (!up && u > -170) { up = true; G.tap('jump'); G.hold('jump', true); } G.step(1 / 30); } };
    const start = p.pos.clone(); fly(3, 40); o.three = R.lit.filter(Boolean).length; G.run(60, 1 / 30) /* (past the rock) */; G.hold('jump', false); G.hold('forward', false); G.run(260, 1 / 30); o.dark = R.lit.filter(Boolean).length; o.wet = p.wet > 0.5; const x0 = F.back(p.pos.x, p.pos.z)[0]; G.run(300, 1 / 30); o.home = x0 - F.back(p.pos.x, p.pos.z)[0]; o.shut = !R.open;
    p.pos.copy(start); p.vel.set(0, 0, 0); p.wet = 0; p.mp = 40; G.run(20, 1 / 30); fly(5, 60); o.open = R.open; const [x, z] = F.at(F.GREAT.u, F.GREAT.v); for (let i = 0; i < 900 && p.pos.y < F.COURT.y + 5; i++) { if (Math.hypot(p.pos.x - x, p.pos.z - z) > 8) aim(x, z); else G.cam.yaw += 1 / 30; G.step(1 / 30); } o.high = p.pos.y;
    G.hold('jump', false); G.hold('forward', false); p.pos.set(...(([a, b]) => [a, F.COURT.y + 0.05, b])(F.at(F.COURT.u + 1.8, F.COURT.v))); p.vel.set(0, 0, 0); G.run(60, 1 / 30); o.chest = G.prompt && G.prompt.label; o.floor = p.pos.y - F.COURT.y; o.hurt = hp - p.hp; for (const f of ['ship', 'sea', 'rings:open']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the five rings: all five are flown through in one glide on forty magicka, and then the great air lifts to the court and its chest; a flight that ends after three is dark again, hurts nobody, and the sea carries the swimmer back', rings.three === 3 && rings.dark === 0 && rings.wet && rings.home > 25 && rings.shut && rings.open && rings.high > 112 && rings.chest === 'Open the chest' && Math.abs(rings.floor) < 0.1 && rings.hurt <= 0, JSON.stringify(rings));

  /* the island that breathes (Session 3854): what is gathered on it is had by one who is off it in time, and only the magic sprint is; the sea takes that and nothing else from one who
     runs from the very first sign; nobody is hurt or turned; it is gone for the day; and tomorrow it lies somewhere else */
  const isle = await page.evaluate(async () => {
    G.noDraw = true; const L = await import('/src/world/seaisle.js'), I = G.isle, p = G.player, o = {}, bag = () => ['ebb_rose', 'saltlamp', 'yarrow'].map((k) => (G.S.c.inv.find((q) => q[0] === k) || [0, 0])[1]).join();
    const race = (id, first) => { G.jump(id); G.run(5, 1 / 30); const q = L.PLANTS.find((r) => r.x === 13), r = { had: bag() }; I.clock = 1e9; p.pos.copy(I.deck.world(q.x, q.y + 0.1, q.z + 0.6, p.pos.clone())); p.vel.set(0, 0, 0); G.run(70, 1 / 30); r.ask = G.prompt && G.prompt.label; G.tap('interact'); G.run(5, 1 / 30); r.hand = I.hand.length; r.not = bag() === r.had; const hp = p.hp; I.clock = -30; I.phase = 0; let on = true;
      for (let i = 0; i < 60 * 30 && !(I.state === 'gone' && I.t > 1); i++) { if ((first ? I.state === 'warn' && I.t > 2.5 : I.state === 'going' && I.t > 1) || !on) { on = false; const a = I.deck.world(0, 0, -260, p.pos.clone()), l = I.deck.local(p.pos, p.pos.clone()), y = G.cam.yaw = Math.atan2(-(a.x - p.pos.x), -(a.z - p.pos.z)); G.hold('forward', true); G.hold('sprint', true); if (l.z < -201 && p.grounded) G.tap('jump'); G.step(1 / 30); r.turned = Math.max(r.turned || 0, Math.abs(G.cam.yaw - y)); } else G.step(1 / 30); }
      G.hold('forward', false); G.hold('sprint', false); r.has = bag(); r.hurt = hp - p.hp; r.gone = G.S.w.taken['sea:isle'] === (G.S.w.day || 1) && I.state === 'gone'; return r; };
    o.swift = race('sea-island-dive', false); o.foot = race('sea-island-dive-plain', true); /* and a ship: sailed straight at the low end she is stopped well short of the shore and nobody is hurt; bow on to the strand by the high end she is brought round and tied up, with a plank out (Session 3918) */
    { const s = G.sail, { Gangway } = await import('/src/world/gangway.js'), at = (id, x, z, tx, tz, v, set, secs) => { G.jump(id); G.run(4, 1 / 30); if (!s.helm) s.take(); I.clock = 1e9; const w = I.deck.world(x, 0, z, p.pos.clone()); s.x = w.x; s.z = w.z; s.yaw = I.yaw + Math.atan2(x - tx, z - tz); s.v = v; s.set = set; s.spin = s.rud = 0; s.place(true); p.pos.copy(s.ship.deck.world(0, 4.3, 9.1, p.pos.clone())); let m = 1e9; for (let i = 0; i < secs * 30 && !Gangway.at; i++) { G.step(1 / 30); const l = I.deck.local(s.ship.deck.world(0, 0, -14, p.pos.clone()), p.pos.clone()); m = Math.min(m, L.outside(l.x, l.z)); } return { off: +m.toFixed(1), tied: Gangway.at, sails: s.set, hurt: p.hpMax - p.hp, aboard: p.deck === s.ship.deck }; };
      o.low = at('sea-island', 30, 330, 0, 180, 12, 2, 25); o.strand = at('sea-island', 80, -146, 45, -148, 3, 0, 45); }
    o.near = 1e9; for (let d = 2; d < 40; d++) { const a = L.placeOf(d - 1, 7, I.open), b = L.placeOf(d, 7, I.open); o.near = Math.min(o.near, a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0); } G.S.w.flags.ship = undefined; G.S.w.flags.sea = undefined; return o;
  });
  { const a = isle.swift, b = isle.foot; t.check('the island that breathes: what is gathered on it is kept by the magic sprint and lost, alone and without hurt, by one who runs at the first sign; it is gone for the day and lies half a mile off tomorrow', [a, b].every((r) => r.ask === 'Gather the ebb-rose' && r.hand === 1 && r.not && r.hurt <= 0 && r.turned < 1e-6 && r.gone) && a.has !== a.had && b.has === b.had && isle.near >= 900, JSON.stringify(isle)); }
  t.check('the island that breathes has one landing: a ship is stopped twelve metres and more off its low end, unhurt and with her sails in, and tied up at the strand by its high end', isle.low.off > 12 && !isle.low.tied && !isle.low.sails && isle.low.hurt <= 0 && isle.low.aboard && isle.strand.tied === 'isle' && isle.strand.hurt <= 0, JSON.stringify([isle.low, isle.strand]));

  /* the other ships at sea (Session 3862), steered by their own numbers and drawn nowhere: one who holds on before the wind is caught by the raider and held a while, one who turns across it
     is given up; and through a day of the sea, with a ship that makes for whoever is nearest, no hull goes through another and none runs onto the land */
  const ships = await page.evaluate(async () => {
    const H = await import('/src/world/seaships-helm.js'), C = await import('/src/world/seaships-course.js'), W = C.WIND, down = Math.atan2(-W[0], -W[1]), dt = 0.1, o = { least: 1e9, ground: -1e9 };
    const sail = (y, want, dt, lee) => { const d = Math.atan2(Math.sin(want - y.yaw), Math.cos(want - y.yaw)), c = -Math.sin(y.yaw) * W[0] - Math.cos(y.yaw) * W[1], top = (c > 0 ? 14 + 2 * c : 14 + 4 * c) * lee; y.spin += (Math.max(-0.155, Math.min(0.155, d * 2)) - y.spin) * dt; y.v += (top - y.v) * 0.3 * dt; const n = { ...y, x: y.x - Math.sin(y.yaw) * y.v * dt, z: y.z - Math.cos(y.yaw) * y.v * dt, yaw: y.yaw + y.spin * dt }; return n; };
    const ship = (r, s) => { const q = { id: r.id, kind: r.kind, W: C.way(r.way), state: 'way', since: 0, v: 5, spin: 0, s }; q.W.at(s, q); q.want = q.head = q.yaw; return q; }, set = (y, n) => Object.assign(y, n);
    const chase = (turn) => { const you = { x: 6000, z: 500, yaw: down, v: 14, spin: 0, aboard: true }, q = ship({ id: 'r', kind: 'raider', way: 'prowl0' }, 0), said = []; q.x = 6000 + Math.sin(down) * 330; q.z = 500 + Math.cos(down) * 330; q.yaw = q.head = down; const w = { now: 0, you, ships: [q], wind: W, rough: 0, ground: () => -24, lee: 1 }; for (; w.now < 260; w.now += dt) { w.lee = 1; H.minds(q, dt, w, (e) => said.push(e)); H.steer(q, dt, w); set(you, sail(you, down + (turn && w.now > 20 ? 1.57 : 0), dt, w.lee)); } return said.join(); };
    o.straight = chase(false); o.across = chase(true);
    const runs = C.outAt(3, 9, 0, 2400).map((r) => ship(r, r.s)), you = { x: 2360, z: -3900, yaw: 0, v: 10, spin: 0, aboard: true }, w = { now: 0, you, ships: runs, wind: W, rough: 0.3, ground: (x, z) => G.Seas.rough(x, z), lee: 1 }; o.out = runs.length;
    for (let i = 0; i < 9000; i++, w.now += dt) { w.lee = 1; for (const q of runs) { H.minds(q, dt, w, () => {}); H.steer(q, dt, w); } const t = runs.slice().sort((a, b) => Math.hypot(a.x - you.x, a.z - you.z) - Math.hypot(b.x - you.x, b.z - you.z))[0], n = sail(you, Math.atan2(-(t.x - you.x), -(t.z - you.z)), dt, w.lee); if (H.gap(n, H.YOU, t, C.PACES[t.kind]) > 0.35 || H.gap(n, H.YOU, t, C.PACES[t.kind]) > H.gap(you, H.YOU, t, C.PACES[t.kind])) set(you, n); else you.v *= 0.5;
      for (const q of runs) { o.least = Math.min(o.least, H.gap(q, C.PACES[q.kind], you, H.YOU), ...runs.filter((e) => e !== q).map((e) => H.gap(q, C.PACES[q.kind], e, C.PACES[e.kind]))); if (i % 20 === 0) o.ground = Math.max(o.ground, w.ground(q.x, q.z)); } }
    /* and a trader stops for one who steers for her and takes in sail beside her, and holds on for one who goes by at a distance (Session 3910) */
    const meet = (stop) => { const q = ship({ id: 't', kind: 'trader', way: 'south' }, 1500), said = [], f = [-Math.sin(q.yaw), -Math.cos(q.yaw)], side = stop ? 0 : 150, you = { x: q.x + f[0] * 480 - f[1] * side, z: q.z + f[1] * 480 + f[0] * side, yaw: q.yaw + Math.PI, v: 12, spin: 0, aboard: true }; q.people = 'gate'; q.v = 8; const w = { now: 0, you, ships: [q], wind: W, rough: 0, ground: () => -24, lee: 1 };
      for (; w.now < 60; w.now += dt) { H.minds(q, dt, w, (e) => said.push(e)); H.steer(q, dt, w); if (stop && Math.hypot(q.x - you.x, q.z - you.z) < 90) you.v = Math.max(0, you.v - 2 * dt); you.x -= Math.sin(you.yaw) * you.v * dt; you.z -= Math.cos(you.yaw) * you.v * dt; } return said.filter((e) => e !== 'hail').join() + (q.v < 0.8 ? ',still' : ',sails'); };
    o.meet = meet(true); o.pass = meet(false);
    return o;
  });
  t.check('the other ships at sea: the raider catches one who runs before the wind and is lost by one who turns across it; a trader stops for one who steers for her, and not for one who goes by; and in nine hours with a ship that makes for them all, no hull goes through another and none runs onto the land', ships.straight === 'hunts,caught,taken' && ships.across === 'hunts,outrun' && ships.meet === 'heaves,waits,still' && ships.pass === ',sails' && ships.out > 1 && ships.least > 0 && ships.ground < -4, JSON.stringify(ships));

  /* a trader alongside (Session 3910): her plank bears you over and back, she stays while you are aboard and is nowhere in a save, her master sells and no thing she gives more for sells at a profit; and your own sail sends her off */
  const market = await page.evaluate(async () => {
    G.noDraw = true; await G.jump('sea-market'); for (let i = 0; i < 200 && !(G.seamarket && G.seamarket.d); i++) { G.run(3, 1 / 30); await new Promise((r) => setTimeout(r, 50)); } const M = G.seamarket, p = G.player, o = {}, v = p.pos.clone(); if (!M.d) return { none: M && M.st };
    const T = (await import('/src/game/seatrader.js')).Trader, P = await import('/src/game/state.js'), b = M.q.b, g = M.gate(b), walk = (x, z, d = b.deck) => { for (let i = 0; i < 400; i++) { d.world(x, 0, z, v); G.cam.yaw = Math.atan2(-(v.x - p.pos.x), -(v.z - p.pos.z)); if (Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 0.35) break; G.hold('forward', true); G.step(1 / 30); } G.hold('forward', false); G.run(8, 1 / 30); };
    walk(-M.side * M.end * g.x * 0.5, g.z); o.aboard = p.deck === b.deck; walk(b.master.x + 0.9, b.master.z - 0.3); G.run(1800, 1 / 30); o.stays = M.st === 'moored' && p.deck === b.deck; o.sells = G.prompt && G.prompt.label; o.save = (G.crossing.aboard() || []).length; const h = T.stock(M.q); o.hold = h.sells.length; o.loop = Object.keys(P.ITEMS).filter((k) => T.gives(k) > P.price(k, true) && T.gives(k) >= P.ITEMS[k].value * 1.05);
    walk(-M.side * M.end * g.x * 0.5, g.z); walk(M.side * 1.2, 2.2, G.sail.ship.deck); o.back = p.deck === G.sail.ship.deck; G.sail.set = 1; G.run(30, 1 / 30); o.off = !M.d && !G.tradeHeld; G.sail.set = 0; return o;
  });
  t.check('a trader alongside: her plank bears you over and back, she stays while you are aboard, a save made there puts you on your own deck, her master sells, nothing she gives more for sells at a profit, and your own sail draws the plank in', market.aboard && market.back && market.stays && market.sells === 'See what is for sale' && market.save === 4 && market.hold > 6 && !market.loop.length && market.off, JSON.stringify(market));

  /* the Coast, built above: three rules of his walk through it (27 Dec 2026; Session 3795). No tree a piece has planted stands on a road's paving or its bare
     earth; paving overhead is a ceiling only where it is laid (it stopped every great jump from a quay); and birds that sit go up from whoever comes, cry, and
     are back on their perches after a while (render/perched.js) */
  const walk = await page.evaluate(async () => {
    const was = G.noDraw; G.noDraw = true; G.jump('coast-ships-leap'); G.run(4, 1 / 30); const [CP, A, B] = await Promise.all(['world/coast-plan.js', 'actors/actor.js', 'render/perched.js'].map((f) => import('/src/' + f)));
    const Z = G.Zones.coast, p = G.player, out = { trees: 0, road: [], spots: 0, low: [], leap: A.ceilAt(Z, p.pos.x, p.pos.z, p.pos.y + 1.7, p.pos.y + 60) === Infinity }, W = [[CP.ZIG, 2.9], ...Object.values(CP.ROADS).map((P) => [P, 1.8])];
    /* (by their trunks, which are there however far off the eye is: slim, round, and taller than a man) */
    const all = new Set(); for (const L of Z.grid.values()) for (const t of L) if (t.t === 0 && !t.dead && t.r < 0.8 && t.y1 - t.y0 > 2) all.add(t); for (const t of all) { out.trees++; for (const [L, w] of W) if (CP.seg(t.x, t.z, L) < w && t.y1 > Z.ground(t.x, t.z) + 1.5 && t.y0 < Z.ground(t.x, t.z) + 0.5 && G.Land.maskAt(t.x, t.z, 0) > 0.3) out.road.push([Math.round(t.x), Math.round(t.z)].join()); }
    const laid = Z.floors.filter((f) => f.in); for (let x = -980; x < 1000; x += 29) for (let z = -980; z < 1000; z += 29) { const y = Z.groundAt(x, z, 1e3), c = A.ceilAt(Z, x, z, y + 1.7, y + 60); out.spots++; if (c < Infinity) for (const f of laid) { const dx = x - f.x, dz = z - f.z, a = dx * f.c - dz * f.s, b = dx * f.s + dz * f.c; if (Math.abs(a) <= f.hx && Math.abs(b) <= f.hz && !f.in(a, b) && Math.abs((typeof f.y === 'function' ? f.y(a, b) : f.y) - 0.15 - c) < 1e-6) out.low.push([x, z].join()); } }
    const f = B.flocksOf('coast').find((q) => q.kind === 'gull'), b = f.birds[f.birds.length - 1], by = (d, s) => { for (let i = 0; i < s * 30; i++) { p.pos.set(b.hx + d, b.hy, b.hz); p.vel.set(0, 0, 0); G.step(1 / 30); } return f.birds.filter((q) => q.mode === 'sit').length === f.birds.length ? 'all sit' : f.birds.every((q) => q.mode === 'up') ? 'all up' : 'some'; };
    out.birds = [by(f.near + 14, 1), by(2, 1.5), by(f.near + 14, 60)].join(', '); out.floors = laid.length; G.noDraw = was; return out;
  });
  t.check('on the Coast no planted tree stands on a road, no paving is a ceiling where it is not laid, and a flock that sits goes up when it is come near and settles again', walk.road.length === 0 && walk.trees > 0 && walk.floors > 0 && walk.leap && walk.low.length === 0 && walk.birds === 'all sit, all up, all sit', JSON.stringify(walk));

  /* a blow's step stops at a drop (BRINK, actors/player.js; Session 3507): on the watchtower's top a tap of attack and
     then of heavy leaves you on it, where it walked you off, eleven metres and 35 health; walking off still falls */
  const brink = await page.evaluate(() => {
    const was = G.noDraw, go = (press) => { G.jump('tower-top'); G.noDraw = true; G.run(45, 1 / 30); const p = G.player, y0 = p.pos.y; let low = y0; press(); for (let i = 0; i < 200; i++) { G.run(1, 1 / 60); low = Math.min(low, p.pos.y); } return +(y0 - low).toFixed(1); };
    const blows = go(() => { G.tap('attack'); G.run(25, 1 / 60); G.tap('heavy'); }), walk = go(() => { G.hold('forward', true); G.run(120, 1 / 60); G.hold('forward', false); });
    G.noDraw = was; return { blows, walk };
  });
  t.check('a blow at the top of the watchtower does not step off it, and a walk still does', brink.blows < 0.5 && brink.walk > 5, JSON.stringify(brink));

  /* the level and its five attributes (Session 3457), on its jump-in: a rest takes the two levels earned and the leaf
     comes up by itself with four points, over a game that goes on; nothing is changed until Confirm, which places what
     was chosen and no more; a blow shuts it with the rest still owed; and an attribute is the smaller part of a blow
     and locks nothing out (a bow with no Finesse shoots as its skill says) */
  const lvlDrew = await page.evaluate(() => { const was = G.noDraw; G.jump('levelup'); G.noDraw = true; G.run(60, 1 / 30); G.emit('rest', 'crypt'); return was; });
  const lvl = await page.evaluate(async (was) => {
    const St = await import('/src/game/state.js'), A = await import('/src/game/attrs.js'), c = G.S.c, p = G.player, L = G.levelUp, o = {}; G.run(120, 1 / 30);
    /* (since Session 3459 a rest is sat down to and the leaf is opened from its menu's row, Level up; a blow with it open stands you up) */
    o.row = G.rest.on && !L.shown; G.rest.rows().rows.find((r) => r.id === 'level').act(); G.run(4, 1 / 30);
    /* (a key goes down and comes up: one left down is a hand on the stick in every check after this) */
    const k = (code) => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
    o.up = [c.level, c.points, L.shown, G.paused, G.control, G.Panels.current].join(' ');
    const t0 = G.t, hp0 = p.hpMax, pw0 = p.power; G.run(30, 1 / 30); o.goesOn = G.t > t0 + 0.9;
    k('ArrowRight'); k('ArrowDown'); k('ArrowDown'); k('ArrowRight'); o.chosen = [L.state.left, c.points, p.hpMax === hp0, document.querySelectorAll('.lv-get').length > 1].join(' ');
    k('ArrowDown'); k('ArrowDown'); k('ArrowDown'); k('Enter');
    o.placed = [c.attrs.vig, c.attrs.might, c.points, p.hpMax - hp0, +(p.power / pw0).toFixed(3), L.shown].join(' ');
    p.hp -= 5; G.run(3, 1 / 30); o.struck = [L.shown, c.points, G.control, !!G.cam.cut].join(' '); o.rose = !G.rest.on && p.mode !== 'rest'; G.run(3, 1 / 30); o.free = !G.levelling;
    St.equip('hunting_bow'); o.bow = Math.abs(p.power - St.ITEMS.hunting_bow.dmg * St.harmK(St.skill('bow'))) < 1e-9;
    o.most = [A.harmOf(10), A.harmOf(18), A.harmOf(20), A.harmOf(99)].map((v) => +v.toFixed(2)).join(' '); o.refused = St.placePoints({ vig: 3 }) === false && c.points === 2;
    /* Vigour is health and nothing else: a drink of the flask heals what it healed. Will brings magicka back 3% a point faster, to ten points (his words on the card; Session 3462) */
    o.drink = p.drinkBase === hp0 && p.hpMax === hp0 + 10; St.placePoints({ will: 2 }); o.will = [+p.mpAttr.toFixed(2), +A.regenOf(10).toFixed(2), +A.regenOf(50).toFixed(2)].join(' ');
    o.errs = G.errs.length; G.noDraw = was; return o;
  }, lvlDrew);
  t.check('a rest takes the levels earned and opens the level’s leaf over a game that goes on; Confirm places what was chosen, a blow shuts it, and an attribute is the smaller part of a blow', lvl.row && lvl.up === '5 4 true false false ' && lvl.goesOn && lvl.chosen === '2 4 true true'
    && lvl.placed === '1 1 2 10 1.02 true' && lvl.struck === 'false 2 true false' && lvl.rose && lvl.free && lvl.bow && lvl.most === '1.2 1.28 1.3 1.3' && lvl.refused && lvl.drink && lvl.will === '1.06 1.3 1.3' && !lvl.errs, JSON.stringify(lvl));

  /* healing (docs/design/healing.md; Session 3447) and the pickup that refills the flask (his A on #3181; Session 3673), on
     their jump-in: the flask is the pack's first row; a Healing Draught touched fills one empty drink with nothing in the
     pack, in a fight too, and with the flask full it stays lying; the three outlaws leave one between them whoever falls
     first; one met alone keeps its kind's own chance, and nobody sells one. Food gives nothing while the pack is open, its
     whole over ten seconds after, and a blow ends it */
  const heal = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), { SHOPS } = await import('/src/game/quests.js'), { draughtChance } = await import('/src/actors/foes.js'), o = {}, notes = [], was = G.noDraw; G.on('note', (n) => notes.push(n));
    G.jump('flask'); G.noDraw = true; G.run(60, 1 / 30);
    const p = G.player, men = G.foes.filter((f) => f.id.startsWith('flask:')), lies = () => G.S.w.drops.filter((q) => q.id === 'draught').map((q) => q.k + 'x' + q.n), hp0 = p.hp;
    o.start = [p.hp < p.hpMax * 0.5, p.flaskMax - p.flasks, St.count('draught'), lies().join(), men.length, men.every((f) => f.ai !== 'fight' && f.dist(p) > 18)].join(' ');
    const row = (id) => { const r = [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent && e.dataset.id === id).pop(); if (r) r.click(); G.run(3, 1 / 60); return [...document.querySelectorAll('.pn-stats > *')].filter((e) => e.offsetParent).map((e) => e.textContent).join('|'); };
    const press = () => { const b = [...document.querySelectorAll('.pn-acts button')].filter((e) => e.offsetParent)[0]; if (b) b.click(); G.run(3, 1 / 60); };
    St.give('boar_meat', 1, true); G.Panels.open('inventory'); G.run(4, 1 / 60);
    o.first = [...document.querySelectorAll('.pn-row')].filter((e) => e.offsetParent)[0].dataset.id; o.flask = row('flask');
    row('boar_meat'); press(); G.run(120, 1 / 60); o.shut = [St.count('boar_meat'), p.hp === hp0, !!p.mend].join(' ');
    G.Panels.close(); G.run(300, 1 / 60); o.half = Math.round(p.hp - hp0) + ' ' + document.querySelector('.bar.hp').classList.contains('mending'); G.run(330, 1 / 60); o.whole = Math.round(p.hp - hp0) + ' ' + !p.mend;
    St.give('boar_meat', 1, true); p.hp = 40; St.useItem('boar_meat'); G.run(60, 1 / 60); const h1 = p.hp; p.hp -= 5; G.run(120, 1 / 60); o.blow = [h1 > 42, p.hp === h1 - 5, !p.mend, notes.includes('The mending stops.')].join(' ');
    /* walked onto with a man fighting you: one drink of the flask, its measure marked on the screen, and nothing in the pack */
    const lying = (k) => G.S.w.drops.find((q) => q.k === k), onto = (d, n = 45) => { G.go(d.x, d.z, 0); G.run(n, 1 / 30); }, m = men[0]; m.ai = 'fight'; m.cool = 99; const hp1 = p.hp; onto(lying('jump:flask'), 26);
    o.fills = [G.enemyNear(), p.flasks, p.hp <= hp1, !!lying('jump:flask'), St.count('draught'), document.querySelectorAll('.flasks i.poured').length].join(' ');
    /* the three fall, each way round: one is left between them, and it fills the last empty drink */
    const { spawnFoes } = await import('/src/actors/foes.js'); o.group = [];
    for (const way of [[2, 0, 1], [1, 2, 0], [0, 1, 2]]) { spawnFoes(); for (const q of [...G.S.w.drops]) if (q.k.startsWith('foe:')) G.Drops.forget(q.k); const T = G.foes.filter((f) => f.id.startsWith('flask:')); for (const i of way) { T[i].hp = 0; T[i].onDie(p, 0, 0); G.run(4, 1 / 30); } o.group.push(lies().filter((k) => k.startsWith('foe:')).length); }
    { const T = G.foes.filter((f) => f.id.startsWith('flask:')); for (const f of T) f.gave = false; const c = draughtChance(T[0], 0.12); for (const f of T) f.fellT = undefined; o.odds = [draughtChance(T[0], 0.12) === 0.12, +c.toFixed(2)].join(); }
    G.run(70, 1 / 30); onto(G.S.w.drops.find((q) => q.id === 'draught' && q.k.startsWith('foe:'))); o.last = p.flasks + ' ' + lies().join();
    /* full: the third stays, and says so once; a drink spent, it fills that one. Two in one row fill what is empty and leave the rest */
    onto(lying('jump:flask-full')); G.run(60, 1 / 30); o.full = [p.flasks, !!lying('jump:flask-full'), notes.filter((n) => n === 'Your flask is full.').length].join(' ');
    p.flasks--; G.run(45, 1 / 30); o.spent = [p.flasks, !!lying('jump:flask-full')].join(' ');
    p.flasks--; St.drop({ k: 'jump:two', id: 'draught', n: 2, x: p.pos.x, y: p.pos.y, z: p.pos.z, zone: 'vale', day: G.S.w.day }); G.Drops.sync(); G.run(60, 1 / 30); o.part = [p.flasks, lies().join(), St.count('draught')].join(' ');
    const sells = () => SHOPS.mira.join(), q0 = G.S.c.quests.moonwort; o.shops = [['bram', 'barnaby', 'mira', 'corwin'].every((id) => SHOPS[id].length > 2) && Object.values(SHOPS).every((l) => l.length > 0 && !l.includes('draught')), sells().includes('moonwort')]; G.S.c.quests.moonwort = { s: 100, n: 0 }; o.shops.push(sells().includes('moonwort')); if (q0) G.S.c.quests.moonwort = q0; else delete G.S.c.quests.moonwort; o.shops = o.shops.join();
    o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('healing: the flask heads the pack with its drinks and what one gives; a Healing Draught touched fills one empty drink in the middle of a fight and is never carried, stays lying by a full flask and is sold by nobody; three outlaws leave one between them whoever falls first; food gives nothing while the pack is open, its 26 over ten seconds after, and a blow ends it',
    heal.start === 'true 2 0 jump:flaskx1,jump:flask-fullx1 3 true' && heal.first === 'flask' && heal.flask === 'Drinks1 of 3|A drink restores55 health|Its drinks arePlain|Drunk withR'
    && heal.shut === '0 true true' && heal.half === '13 true' && heal.whole === '26 true' && heal.blow === 'true true true true' && heal.fills === 'true 2 true false 0 1' && heal.group.join() === '1,1,1' && heal.odds === 'true,0.62'
    && heal.last === '3 jump:flask-fullx1' && heal.full === '3 true 1' && heal.spent === '3 false' && heal.part === '3 jump:twox1 0' && heal.shops === 'true,false,true' && heal.errs === 0, JSON.stringify(heal));

  /* healing's second step (game/brew.js, ui/potions.js; Sessions 3458 and 3461), on its two jump-ins: the flask's row
     opens the page at a rest; an effect chosen there is in the drinks you carry at once and its ingredients are used
     once, however often it is taken off and put back, and not again by the rest that follows; the rest after that uses
     them again; below Alchemy 50
     a second effect is refused, at 55 two go into one drink and a third is refused; there is no tonic; lacking what
     an effect needs it is left out, and the screen says so once */
  const brew = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), Br = await import('/src/game/brew.js'), o = {}, notes = [], was = G.noDraw; G.on('note', (n) => notes.push(n));
    G.jump('potions'); G.noDraw = true; G.run(30, 1 / 30);
    let p = G.player, c = G.S.c; const vis = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent), key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); G.run(2, 1 / 60); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
    const rest = async () => { G.emit('rest', 'crypt'); await new Promise((r) => setTimeout(r, 0)); G.run(200, 1 / 30); if (G.rest && G.rest.on) { G.rest.leave(); G.run(30, 1 / 30); } /* a rest is a place you stay in until you leave it (game/rest.js; Session 3459) */ };
    const bag = () => ['yarrow', 'moonwort', 'bluecap'].map((k) => St.count(k)).join();
    o.start = [p.flaskMax - p.flasks, c.brew.length, c.brewed.length, !!G.restNear(), St.count('old_staff'), Br.slots(), bag()].join(' ');
    o.tonic = String(!!St.ITEMS.tonic) + ' ' + St.ITEMS.yarrow.type;   /* the Stamina Tonic is gone, and yarrow is a herb (Session 3495) */
    G.Panels.open('inventory'); G.run(4, 1 / 60); vis('.pn-row')[0].click(); G.run(3, 1 / 60); const b = vis('.pn-acts button')[0]; o.button = b.textContent + ' ' + !b.disabled; b.click(); G.run(4, 1 / 60);
    const a0 = c.skills.alchemy.join();
    o.page = G.Panels.current + ' ' + vis('.pn-potrow').length; const go = () => vis('.pn-potgo')[0], uses = () => vis('.pn-potuses')[0].textContent || vis('.pn-potholds')[0].textContent;
    /* a tick is a mark only (Session 3470): nothing is used and nothing changes until Confirm, which is dimmed while there is nothing to change */
    o.dim = go().classList.contains('is-off'); key('ArrowDown'); key('Enter'); o.ticked = [c.brewed.length, bag(), !go().classList.contains('is-off'), uses()].join(' ');
    key('KeyC'); o.chose = [c.brew, c.brewed, bag(), p.flasks, c.skills.alchemy.join() !== a0, uses().startsWith('Done. Your flask now gives: heals 55 health, stamina refills 50% faster for 30 seconds.')].join(' ');
    /* a way out by a click (Session 3472): Back while a tick waits, Done once it is brewed, and the click shuts the page */
    o.out = vis('.pn-potout')[0].textContent; vis('.pn-potrow')[1].click(); G.run(2, 1 / 60); o.out += ' | ' + vis('.pn-potout')[0].textContent; vis('.pn-potrow')[1].click(); G.run(2, 1 / 60);
    key('ArrowDown'); key('Enter'); o.second = [c.brewed, bag(), vis('.pn-pottell')[0].textContent].join(' ');
    key('ArrowUp'); key('Enter'); key('KeyC'); key('Enter'); key('KeyC'); o.again = [c.brewed, bag()].join(' ');
    vis('.pn-potout')[0].click(); G.run(4, 1 / 60); o.shut = String(G.Panels.current);
    /* what stops a double charge is in the save (Session 3467), and a herb picked is a little practice */
    { const a = c.skills.alchemy.join(); G.emit('picked', 'moonwort'); o.kept = [c.brewPaid, c.brewFresh, c.skills.alchemy.join() !== a].join(' '); }
    await rest(); o.rested = [c.brewed, p.flasks === p.flaskMax, bag()].join(' '); await rest(); o.rested += ' ' + bag();
    const fill = (n) => { const a = p.stam; p.stamT = G.t - 5; G.run(n, 1 / 60); return p.stam - a; };
    p.hp = 40; p.stam = 0; const slow = fill(30); G.tap('flask'); G.run(90, 1 / 60); p.stam = 0; const fast = fill(30);
    o.long = [Math.round(fast / slow * 10) / 10, Object.keys(p.boosts || {}).join(), G.hud.boost.textContent.startsWith('Stamina refills 50% faster · 2'), G.hud.flasks.className, p.hp > 60].join(' '); G.run(60 * 31, 1 / 60); o.over = Object.keys(p.boosts || {}).join();
    St.take('yarrow', St.count('yarrow')); notes.length = 0; await rest(); o.lack = [c.brew, c.brewed.length, notes.filter((n) => n.startsWith('You lack 1 Yarrow')).length].join(' ');
    /* Alchemy 55: two effects in one drink */
    G.jump('alchemy'); G.noDraw = true; G.run(30, 1 / 30); p = G.player; c = G.S.c;
    o.two = [Br.slots(), Br.costLine(['stam_now', 'mp_fast']), Br.brewNow(['stam_now', 'mp_fast']), c.brewed, bag(), Br.brewNow(['stam_now', 'mp_fast', 'mp_now']), Br.tintOf(), Br.shortLine()].join(' | ');
    p.stam = 5; p.stamT = G.t + 9; p.mp = 2; p.mpT = G.t; p.hp = 20; const h0 = p.hp; G.tap('flask'); G.run(90, 1 / 60);
    o.drank = [Math.round(p.stam), Object.keys(p.boosts || {}).join(), p.hp - h0 > p.hpMax * 0.5 + 2 /* more than a plain drink's half */, Br.healK() > 1.09, G.hud.flasks.className].join(' ');
    await rest(); o.rest2 = [c.brewed, bag()].join(' ');
    o.menu = G.restOptions.filter((q) => q.id === 'potions').map((q) => q.label).join(); o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('the flask’s page: opened from the flask’s row at a rest; an effect chosen is in the drinks carried at once and paid for once however often it is put back, and not again by the rest that follows; the rest after pays again; one effect below Alchemy 50 and two at 55 in one drink, healing a little more; a tonic is not drunk; lacking what it needs an effect is left out and it is said once',
    brew.start === '2 0 0 true 1 1 4,8,6' && brew.tonic === 'false herb' && brew.button === 'Modify potions true' && brew.page === 'potions 4' && brew.dim === true && brew.ticked === '0 4,8,6 true Confirming uses 1 Yarrow, 2 Moonwort.' && brew.chose === 'stam_fast stam_fast 3,6,6 1 true true'
    && brew.second === 'stam_fast 3,6,6 Your flask takes one effect: untick the other first. A second at Alchemy 50.' && brew.out === 'Done (Esc) | Back (Esc)' && brew.again === 'stam_fast 3,6,6' && brew.shut === 'null' && brew.kept === 'stam_fast stam_fast true'
    && brew.rested === 'stam_fast true 3,6,6 2,4,6' && brew.long === '1.5 stam true flasks st true' && brew.over === '' && brew.lack === 'stam_fast 0 1'
    && brew.two === '2 | 1 Yarrow, 1 Bluecap, 2 Moonwort |  | stam_now,mp_fast | 5,8,7 | Your flask takes 2 effects. Another at Alchemy 75. | both | Heals, restores 60 stamina, magicka refills twice as fast' && brew.drank === '65 mp true true flasks both' && brew.rest2 === 'stam_now,mp_fast 5,8,7'
    && brew.menu === 'Modify potions' && brew.errs === 0, JSON.stringify(brew));
  /* the three herbs (world/herbs.js; Session 3495), on their jump-in: yarrow stands in the vale's four patches and
     bluecap in its two, each on the land; the moonwort is where it was; at the jump-in all three are within fifty
     metres; a plant picked gives its own herb and is gone, and the Deepwood has yarrow of its own */
  const herbs = await page.evaluate(async () => {
    const St = await import('/src/game/state.js'), H = await import('/src/world/herbs.js'), o = {}, was = G.noDraw;
    G.jump('herbs'); G.noDraw = true; G.run(40, 1 / 30); const p = G.player, rows = G.built.herbs, of = (k) => rows.filter((h) => (h.kind || 'moonwort') === k);
    o.n = ['moonwort', 'yarrow', 'bluecap'].map((k) => of(k).length).join(); o.want = H.PATCHES.vale.reduce((n, q) => n + q.n, 0) === of('yarrow').length + of('bluecap').length;
    o.on = rows.filter((h) => h.kind).every((h) => Math.abs(G.Land.heightAt(h.x, h.z) - h.y) < 0.01 && h.y > 0.5);
    o.near = ['moonwort', 'yarrow', 'bluecap'].map((k) => of(k).some((h) => Math.hypot(h.x - p.pos.x, h.z - p.pos.z) < 50)).join(); o.stood = !p.steep;
    const pick = (k) => { const h = of(k).sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[0], n = St.count(k); G.go(h.x + 0.7, h.z + 0.5, 0); G.run(70, 1 / 30); const label = G.prompt && (G.prompt.label || G.prompt); G.tap('interact'); G.run(8, 1 / 30); return [label, St.count(k) - n, G.S.w.taken['herb:' + h.id] !== undefined].join(' '); };
    o.yarrow = pick('yarrow'); o.bluecap = pick('bluecap'); o.moonwort = pick('moonwort');
    o.wood = H.PATCHES.deepwood.map((q) => q.kind + q.n).join(); o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('the three herbs: yarrow in four places of the vale and bluecap in two, each on the land, the moonwort where it was; all three near the jump-in; each picked gives its own herb and is taken; the Deepwood has yarrow',
    herbs.n === '21,15,6' && herbs.want && herbs.on && herbs.near === 'true,true,true' && herbs.stood && herbs.yarrow === 'Gather yarrow 1 true' && herbs.bluecap === 'Gather bluecap 1 true' && herbs.moonwort === 'Gather moonwort 1 true'
    && herbs.wood === 'yarrow4' && herbs.errs === 0, JSON.stringify(herbs));

  /* the quilled stalker (actors/stalker.js; Session 3406): made on its jump-in and nowhere else; before one who only
     stands it gathers and leaps, the leap lands, and it is blown where it comes down. Nothing is drawn while it is fought */
  const stalk = await page.evaluate(() => {
    G.jump('bridge'); G.run(10, 1 / 30); const none = !G.foes.some((f) => f.type === 'stalker'), e0 = G.errs.length;
    G.jump('stalker'); const was = G.noDraw; G.noDraw = true; G.run(20, 1 / 30);
    const f = G.foes.find((x) => x.id === 'stalker:0'), p = G.player; if (!f) { G.noDraw = was; return { none, made: false }; }
    const hp = p.hp; let leapt = false, blown = false;
    for (let i = 0; i < 60 * 40 && !(leapt && blown) && !p.dead; i++) { G.step(1 / 60); if (f.act && f.act.def.name === 'pounce') leapt = true; if (leapt && !f.act && f.sk && f.sk.mode === 'winded') blown = true; }
    G.noDraw = was;
    return { none, made: true, leapt, blown, hurt: p.hp < hp, errs: G.errs.length - e0 };
  });
  t.check('the quilled stalker is made on its jump-in alone, leaps at one who stands, lands the leap and is blown where it comes down', stalk.none && stalk.made && stalk.leapt && stalk.blown && stalk.hurt && !stalk.errs, JSON.stringify(stalk));

  /* Hodge, the first of the four by the old stones (Session 3830; game/sitters.js): every answer in his talk leads somewhere (`still` has one answer for each of two opposite states, and is opened in both); the rein before the stone
     and the stone after it carry the errand to its end; the letter is given once; and what he says once is said once */
  const hodge = await page.evaluate(async () => {
    const { Talk, stage } = await import('/src/game/quests.js'), { S, setFlag, count } = await import('/src/game/state.js'), was = G.noDraw, e0 = G.errs.length; G.noDraw = true;
    const dead = []; for (const id in G.sitters.PEOPLE) { const t = G.sitters.PEOPLE[id]; for (const n in t.nodes) { const o = t.nodes[n][1]; if (!o.length || (!o.some((q, i) => { const W = t.words.nodes[n].opts.map((r) => r[2]), w = W[i]; return !w || (w.startsWith('you have not ') && W.includes(w.replace('you have not ', 'you have '))) /* (or two, of which one always holds) */; }) && n !== 'still')) dead.push(id + ':' + n); for (const q of o) if (q[1] && typeof q[1] !== 'function' && !t.nodes[q[1]]) dead.push(id + ':' + n + '>' + q[1]); } }
    const open = () => { Talk.close(); Talk.open('hodge', G.hodge.T.folk); if (!Talk.view.options.length) dead.push('none at ' + Talk.nid); return Talk.nid; }, pick = (s) => Talk.pick(Talk.view.options.findIndex((o) => o.includes(s))), out = [];
    G.jump('hodge'); G.run(30, 1 / 30); out.push(open()); pick('No'); pick('Not today'); out.push(open()); pick('bread'); out.push(count('bread')); pick('catch her'); pick('Farewell'); out.push(stage('post_is_late'), open()); Talk.close();
    G.jump('hodge-rein'); G.run(300, 1 / 30) /* the stone uncovered */; const m = G.hodge.T.hare, p = G.player; for (let i = 0; i < 90 && m.dist(p) > 2.6; i++) { const dx = m.pos.x - p.pos.x, dz = m.pos.z - p.pos.z, l = Math.hypot(dx, dz); G.go(p.pos.x + dx / l * 0.15, p.pos.z + dz / l * 0.15, 0); G.run(1, 1 / 30); } G.run(10, 1 / 30); const rein = G.prompt && G.prompt.label; G.tap('interact'); G.run(80, 1 / 30); out.push(stage('post_is_late'), open()); pick('letters'); pick('breath');
    Talk.close(); G.go(-902.5, -317.3, 1.1); G.run(40, 1 / 30); out.push(G.prompt && G.prompt.label); G.tap('interact'); G.run(400, 1 / 30); out.push(!!S.c.swift, open()); pick('ran'); pick('warm'); pick('others'); const mark = !!S.c.sit['told:tower']; pick('look'); pick('gets it'); out.push(stage('post_is_late'), count('orla_letter'), open());
    setFlag('orla', 'told'); out.push(open(), open()); Talk.close(); /* and where Orla had gone home before he spoke of her: no letter, and his errand is done all the same */ G.jump('hodge-after'); G.run(30, 1 / 30); setFlag('orla', 'told'); out.push(open()); pick('warm'); pick('others'); pick('Thirty'); out.push(stage('post_is_late'), count('orla_letter'), String(Talk.id)); Talk.close(); G.noDraw = was; return { dead, rein, mark, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Hodge’s talk goes on from every line, and his errand runs from the first word to the letter by the rein and the stone', !hodge.dead.length && hodge.rein === 'Take the rein' && hodge.mark && hodge.out === 'first still 1 10 still 20 caught Touch the stone true woke 100 1 after fireout after woke 100 0 null' && !hodge.errs.length, JSON.stringify(hodge));
  /* Bartle and Wen, in Ironhaven (Session 3830): his errand begins once and gives its things once; she asks; and what became of Orla, told or not, ends both
     errands and is each person's to speak of */
  const guild = await page.evaluate(async () => {
    const { Talk, stage, setStage } = await import('/src/game/quests.js'), { count, setFlag } = await import('/src/game/state.js'), was = G.noDraw, e0 = G.errs.length, N = G.sitters, out = []; G.noDraw = true;
    const pick = (s) => { Talk.pick(Talk.view.options.findIndex((o) => o.includes(s))); G.run(4, 1 / 30); }, near = () => { G.tap('interact'); G.run(60, 1 / 30); return Talk.nid; };
    G.jump('ironhaven-bartle-back'); G.run(90, 1 / 30); out.push(near(), stage('everyones_out')); Talk.close();
    N.sit('orla:brought'); setFlag('orla', 'told'); out.push(N.PEOPLE.bartle.root()); setFlag('orla', 'soup'); out.push(N.PEOPLE.bartle.root()); const spare = () => { N.PEOPLE.bartle.nodes.take[2](); return count('wool_blanket'); }, b0 = count('wool_blanket'); out.push(spare() - b0, spare() - b0);
    setFlag('orla', null); delete G.S.c.quests.everyones_out; const n = count('orla_oil'); N.PEOPLE.bartle.nodes.carry[2](); N.PEOPLE.bartle.nodes.carry[2](); out.push(count('orla_oil') - n, stage('everyones_out'));
    G.jump('ironhaven-wen'); G.run(40, 1 / 30); out.push(near()); pick('your mother'); pick('What do you want'); pick('ask her'); out.push(stage('one_more_winter')); Talk.close(); out.push(N.PEOPLE.wen.root()); setStage('one_more_winter', 40); setFlag('orla', 'soup'); out.push(N.PEOPLE.wen.root()); N.PEOPLE.wen.nodes.gone[2](); out.push(stage('one_more_winter')); setFlag('orla', 'told'); out.push(N.PEOPLE.wen.root());
    G.noDraw = was; return { out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Bartle gives his things once and has his answer; Wen asks, and hears of her mother by what was said to her', guild.out === 'back 100 one more 1 1 1 10 first 10 back gone 100 boots' && !guild.errs.length, JSON.stringify(guild));
  /* the register is a book one turns the pages of (Session 3922; ui/openbook.js): it opens at its last page, turns back to its first and no further, is had in plain letters, and shut, gives Bartle's talk back; and a book out of the pack opens in its writer's hand */
  const reg = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), { startTalk } = await import('/src/game/play.js'), { ITEMS } = await import('/src/game/state.js'), was = G.noDraw, e0 = G.errs.length, out = [], P = G.Panels, key = (code) => { for (const w of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(w, { code })); } /* (and up again, or the player walks left through every check after this one) */, at = () => P.current + ' ' + (P.written && P.written.i); G.noDraw = true;
    G.jump('ironhaven-register'); G.run(60, 1 / 30); out.push(G.prompt && G.prompt.label); G.tap('interact'); G.run(4, 1 / 30); out.push(at()); for (let i = 0; i < 5; i++) key('ArrowLeft'); out.push(at()); const plain = P.settings.plain; key('Enter'); out.push(P.written.plain !== plain); key('Enter'); out.push(P.written.plain === plain); P.close();
    startTalk('bartle', G.folk.find((f) => f.id === 'bartle')); Talk.go('book'); G.run(4, 1 / 30); const i = Talk.view.options.findIndex((o) => o.includes('You read it')); Talk.pick(i); G.run(12, 1 / 30); out.push(at()); P.close(); G.run(12, 1 / 30); out.push(Talk.nid); Talk.close(); P.open('book', ITEMS.book_oswin); out.push(P.written.name === ITEMS.book_oswin.name); P.close();
    G.noDraw = was; return { out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('the register opens as a book: at its last page, back to its first, in plain letters, and Bartle’s talk goes on from it', reg.out === 'Read the register book 3 book 0 true true book 3 read true' && !reg.errs.length, JSON.stringify(reg));
  /* Orla (Session 3830; world/orla.js): the stone in the sea sleeps until the bottom of the Vault is reached, and she hears of it cold; woken, she is asleep; soup is given, the map marked and
     nothing told, and the next visit has a second chair; told, she goes to see and comes back, and is gone by the next */
  const orla = await page.evaluate(async () => {
    const { Talk, stage } = await import('/src/game/quests.js'), { setFlag, flag, count } = await import('/src/game/state.js'), was = G.noDraw, e0 = G.errs.length, N = G.sitters, out = []; G.noDraw = true;
    const pick = (s) => { Talk.pick(Talk.view.options.findIndex((o) => o.includes(s))); G.run(4, 1 / 30); }, near = () => { G.run(4, 1 / 30); G.tap('interact'); G.run(40, 1 / 30); return Talk.nid; }, touch = () => { G.seatown.stone.touch(); G.run(4, 1 / 30); }, again = () => { const w = G.S.w; G.orla.V.w = null; G.run(3, 1 / 30); return w; };
    G.jump('orla'); G.run(60, 1 / 30); { const K = G.orla.CAMP, p = G.player, [x, z] = G.orla.L(0.2, 0.2); /* it begins under sail, well off (Session 3919); and her home stands over the worst sea there is */ if (!(Math.hypot(p.pos.x - K.x, p.pos.z - K.z) > 90 && p.deck && K.y > 5)) out.push('not at sea'); G.sail.letGo(); G.sail.set = 0; G.seatown.moor(); p.pos.set(x, K.y + 0.05, z); p.vel.set(0, 0, 0); p.yaw = G.cam.yaw = G.orla.YAW - 2.285; G.run(30, 1 / 30); } out.push(near()); pick('In front'); pick('Wen says'); out.push(stage('one_more_winter')); Talk.close(); touch(); out.push(stage('one_more_winter'), near()); Talk.close(); out.push(near()); Talk.close();
    setFlag('vault_deep'); setFlag('town:quiet'); /* (its dead are done with: it waits for them too, sea-dead.js) */ touch(); out.push(N.sat('orla:woke'), stage('one_more_winter')); G.run(300, 1 / 30); out.push(near()); Talk.close(); out.push(!!flag('orla'), near()); pick('hold out'); pick('eat the soup'); out.push(stage('one_more_winter'), N.sat('orla:marked'), !!N.sat('told:fountain')); Talk.close(); again(); out.push(near(), count('orla_letter')) /* never handed over: first, now */; Talk.close(); out.push(near(), G.orla.P.chair2.visible); Talk.close(); again(); out.push(near(), G.orla.P.boatTar.visible); Talk.close();
    G.jump('orla-asleep'); G.run(60, 1 / 30); near(); pick('It woke'); pick('Not long'); G.run(400, 1 / 30); pick('sorry'); pick('wait'); G.run(60, 1 / 30); pick('leave her'); G.run(20, 1 / 30); out.push(flag('orla'), N.sat('orla:tin'), G.prompt ? 1 : 0); again(); out.push(G.orla.P.tent.visible, G.orla.P.chair.visible, G.prompt && G.prompt.label);
    G.noDraw = was; return { out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Orla: the stone cold and then woken, soup or the truth, and what is on her rock after each', orla.out === 'first 20 25 cold back true 30 asleep false asleep 40 fountain true letter 0 chair true tar true told true 0 false true Look at the fire' && !orla.errs.length, JSON.stringify(orla));
  /* Hearthwick's choice (Session 3901; game/wick.js, world/wat.js, world/oda.js): Wat's and Oda's words are the page's to the letter; his question must be heard before it is answered, and is answered once; the town
     turns by the answer (the horses, the grey, the gate, the wheel, the bread); the three for sale are in their stalls whichever; Oda leads on to the inn's own page */
  const wick = await page.evaluate(async () => {
    const { Talk, stage } = await import('/src/game/quests.js'), { tellWat, town, turnNow, breadAt } = await import('/src/game/wick.js'), { MILL } = await import('/src/world/hearthwick.js'), was = G.noDraw, e0 = G.errs.length, out = [], off = []; G.noDraw = true;
    for (const id of ['wat', 'oda']) { const d = await (await fetch(`/docs/story/talk/draft-wick-${id}.json`)).json(), W = G.sitters.PEOPLE[id].words, say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|'); for (const n in d.nodes) { const a = d.nodes[n], b = W.nodes[n]; if (!b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label).join('|') !== b.opts.map((o) => o[0]).join('|')) off.push(id + ':' + n); } }
    const pick = (s) => { const i = Talk.view.options.findIndex((o) => o.includes(s)); if (i < 0) out.push('no ' + s); else Talk.pick(i); }, open = (id, f) => { Talk.close(); Talk.open(id, f); return Talk.nid; }, seen = (id) => G.horses.list.filter((q) => q.id.startsWith(id) && q.root.visible).length;
    const look = () => { G.run(20, 1 / 30); return [town(), seen('wick:horse:') - seen('wick:horse:rail'), seen('wick:field:'), seen('wick:grey'), MILL.turning ? 'turns' : 'still', breadAt('bread')].join(','); };
    G.jump('wick-stable'); G.run(30, 1 / 30); const f = G.wat.folk; out.push(look(), open('wat', f)); pick('Farewell'); out.push(open('wat', f)); pick('Whose'); pick('come back'); pick('How long'); pick('not coming'); out.push(Talk.nid, stage('till_theyre_back')); Talk.close(); out.push(open('wat', f)); Talk.close();
    out.push(tellWat('keep'), tellWat('sell'), G.S.w.wick.said, G.S.w.wick.day, town()); turnNow(); out.push(town()); G.S.w.day += 2; turnNow(); out.push(look());
    out.push(open('oda', null)); pick('A bed for the night'); out.push(Talk.nid); Talk.close();
    G.jump('wick-sold'); out.push(look(), open('wat', f)); Talk.close(); out.push(stage('till_theyre_back')); G.jump('wick-kept'); out.push(look(), open('wat', f)); Talk.close();
    G.noDraw = was; return { off, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Wat is answered once and only when he has asked, the town turns by the answer, and he and Oda say the page’s words', !wick.off.length && wick.out === 'before,9,3,1,still,1.5 first first ask 10 still true false keep 1 before before keep,9,3,0,still,2.25 kept hub sell,3,0,1,turns,0.5 sold 100 keep,9,3,0,still,2.25 kept' && !wick.errs.length, JSON.stringify(wick));
  /* Hearthwick after Ashenmoor (Session 3929; world/wickafter.js, docs/story/after-ashenmoor.md): the four's words are the page's to the letter; one step a visit (never while you stand there), by what Wat was told: made ready, then the four, who stay
     if he sold and are met once if he kept; and nobody at all if he was never answered */
  const four = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), was = G.noDraw, e0 = G.errs.length, out = [], off = []; G.noDraw = true; const W = G.wickafter, D = await (await fetch('/docs/story/talk/draft-wick-after.json')).json(), say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|'), found = new Set();
    for (const n of ['nessa', 'barnaby', 'mira', 'tom']) for (const end of ['', '_road']) { const w = G.sitters.PEOPLE['wick_' + n + end].words; for (const k in w.nodes) { const a = D.nodes[k], b = w.nodes[k]; found.add(k); if (!a || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label).join('|') !== b.opts.map((o) => o[0]).join('|')) off.push(k); } }
    for (const k in D.nodes) if (!found.has(k)) off.push('no ' + k);
    const look = () => [W.T.mode, Object.keys(W.T.folk).filter((id) => W.T.folk[id].rig.root.visible).map((id) => { Talk.open(id, W.T.folk[id]); const n = Talk.nid; Talk.close(); return n; }).sort().join('+') || 'nobody', G.horses.list.filter((h) => /horse:\d|field/.test(h.id) && h.root.visible).length].join(','), back = () => { G.go(100, 60); G.run(30, 1 / 30); G.go(356, 380.5); G.run(40, 1 / 30); return look(); };
    G.jump('wick-after-ready'); G.run(40, 1 / 30); out.push(look()); G.run(60, 1 / 30); out.push(look(), back(), back(), back());
    G.jump('wick-after-sold'); G.run(40, 1 / 30); out.push(look(), back());
    /* and Session 3948: each is told once that the thing in the square is dead, and says something else from the next visit; Tom starts as a horse stamps */
    const dead = () => Talk.view.options.findIndex((o) => o.includes('is dead. I killed it')), told = []; for (const n of ['nessa', 'barnaby', 'mira', 'tom']) { const f = W.T.folk['wick_' + n]; Talk.open(f.id, f); Talk.pick(dead()); told.push(Talk.nid); Talk.close(); Talk.open(f.id, f); told.push(dead()); Talk.close(); }
    out.push(told.join('+'), back()); const h = G.horses.list.filter((q) => q.root.visible).sort((a, b) => Math.hypot(a.pos.x - 370, a.pos.z - 362) - Math.hypot(b.pos.x - 370, b.pos.z - 362))[0]; G.go(364, 362); G.run(150, 1 / 30); const j0 = W.jolt(); h.anim.stampT = 0; G.run(12, 1 / 30); out.push(j0 + '>' + W.jolt());
    G.jump('wick-after-never'); G.run(40, 1 / 30); out.push(look(), back());
    G.noDraw = was; return { off, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('after Ashenmoor the four are at Hearthwick by what Wat was told, a step a visit, with the page’s words', !four.off.length && four.out === 'yard,nobody,12 yard,nobody,12 road,barnaby_kept+mira_kept+nessa_kept+tom_kept,12 gone,nobody,4 gone,nobody,4 here,barnaby_sold+mira_sold+nessa_sold+tom_sold,3 here,barnaby_sold+mira_sold+nessa_sold+tom_sold,3 nessa_dead+-1+barnaby_dead+-1+mira_dead+-1+tom_dead+-1 here,barnaby_again+mira_again+nessa_again+tom_again,3 0>1 ,nobody,12 ,nobody,12' && !four.errs.length, JSON.stringify(four));
  /* Dunstan and the quiet rider (Session 3940; world/dunstan.js, world/wickrider.js): the page's words to the letter; which line each opens on by what has been done; the tongs under their cloth, out, and on the wall; and the
     rider here a week after the answer, for one visit if the mare was sold and every day if she was kept */
  const smith = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), was = G.noDraw, e0 = G.errs.length, out = [], off = []; G.noDraw = true; const say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|');
    for (const [id, file] of [['dunstan', 'dunstan'], ['wickrider', 'rider']]) { const D = await (await fetch(`/docs/story/talk/draft-wick-${file}.json`)).json(), W = G.sitters.PEOPLE[id].words; if (Object.keys(W.nodes).join() !== Object.keys(D.nodes).join()) off.push(id); for (const n in D.nodes) { const a = D.nodes[n], b = W.nodes[n]; if (!b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label + o.to).join('|') !== b.opts.map((o) => o[0] + o[1]).join('|')) off.push(id + ':' + n); } }
    const pick = (s) => { const i = Talk.view.options.findIndex((o) => o.includes(s)); if (i < 0) out.push('no ' + s); else Talk.pick(i); }, open = (id, f) => { Talk.close(); G.run(4, 1 / 30); Talk.open(id, f); return Talk.nid; }, D = G.dunstan.T, back = () => { Talk.close(); G.go(100, 60); G.run(20, 1 / 30); G.go(356, 380.5); G.run(20, 1 / 30); };
    G.jump('wick-smith'); G.run(30, 1 / 30); out.push(D.lies, open('dunstan', D.folk)); G.run(70, 1 / 30); out.push(D.lies); pick('from Ashenmoor'); pick('He’s well'); if (Talk.view.options.some((o) => o.includes('tongs back'))) out.push('tongs?'); pick('under the cloth'); pick('good to me'); pick('Farewell'); out.push(open('dunstan', D.folk), Talk.view.options.length); Talk.close();
    G.jump('wick-smith-told'); G.run(30, 1 / 30); out.push(D.lies, G.sitters.PEOPLE.oda.root(), open('dunstan', D.folk)); pick('Bram’s hammer'); pick('say nothing'); out.push(Talk.nid, G.sitters.PEOPLE.oda.root()); pick('good tongs'); Talk.close(); G.run(4, 1 / 30); out.push(D.lies); back(); out.push(D.lies, open('dunstan', D.folk)); Talk.close();
    const R = () => [G.S.w.wick.rider, G.wickrider.folk && G.wickrider.folk.rig.root.visible ? open('wickrider', G.wickrider.folk) : 'away', G.sitters.PEOPLE.wat.root()].join(',');
    G.jump('wick-rider-sold'); G.run(30, 1 / 30); out.push(R()); Talk.close(); out.push(G.sitters.PEOPLE.oda.root()); back(); out.push(R()); G.jump('wick-rider-kept'); G.run(30, 1 / 30); out.push(R(), open('wat', G.wat.folk)); G.S.w.day++; back(); out.push(R()); Talk.close();
    G.noDraw = was; return { off, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Dunstan and the quiet rider say the page’s words, each by what has been done; his tongs are covered, out, and on the wall', !smith.off.length && smith.out === 'bare first cloth any 1 bare burned told dead rider bare wall after come,stallsold,ridersold rider gone,away,coins come,stallkept,riderkept riderkept come,again,morning' && !smith.errs.length, JSON.stringify(smith));
  /* the blows that clear a player off the bear and the stalker (Session 3491; actors/clearing.js): each, begun at one
     who stands in its face, strikes them, throws them down and lets them up again; the bear's rolled through and the
     stalker's jumped cost nothing */
  const clr = await page.evaluate(async () => {
    const { BEAR_MOVES } = await import('/src/actors/bear.js'), { STALKER_MOVES } = await import('/src/actors/stalker.js'), was = G.noDraw, e0 = G.errs.length, out = {};
    const go = (jump, kind, mv, answer) => {
      G.jump(jump); G.noDraw = true; G.run(20, 1 / 30); const f = G.foes.find((x) => x.type === kind), p = G.player; if (!f) return { made: false };
      G.go(f.pos.x - Math.sin(f.yaw) * 2.2, f.pos.z - Math.cos(f.yaw) * 2.2, f.yaw + Math.PI); f.ai = 'fight'; f.mode = 'move'; f.act = null; f.vel.set(0, 0, 0);
      const hp = p.hp, a = f.startMove(mv); a.rate = 1; let thrown = false, down = 0, up = -1, asked = false;
      for (let i = 0; i < 60 * 8 && up < 0 && !p.dead; i++) {
        if (answer && !asked && a.t >= mv.hit[0] - 0.14) { asked = true; G.tap(answer); }
        G.step(1 / 60); if (f.act === a && a.t < mv.hit[0]) { f.yaw = f.yawTo(p); continue; }
        if (p.down) { down += 1 / 60; if (p.down.phase === 'thrown') thrown = true; } else if (thrown || f.act !== a) up = i;
      }
      return { made: true, lost: Math.round(hp - p.hp), thrown, down: +down.toFixed(1), up: up >= 0 && !p.dead && p.mode !== 'down' };
    };
    out.bear = go('bear', 'bear', BEAR_MOVES.CRASH); out.bearRoll = go('bear', 'bear', BEAR_MOVES.CRASH, 'dodge');
    out.stalk = go('stalker', 'stalker', STALKER_MOVES.COIL); out.stalkJump = go('stalker', 'stalker', STALKER_MOVES.COIL, 'jump');
    out.errs = G.errs.length - e0; G.noDraw = was; return out;
  });
  { const hit = (r) => r.made && r.thrown && r.lost > 10 && r.down > 1.5 && r.down < 5 && r.up, miss = (r) => r.made && !r.thrown && r.lost === 0;
    t.check('the bear’s and the stalker’s clearing blows strike one who stands in their face, throw them down and let them up; the bear’s rolled through and the stalker’s jumped cost nothing', hit(clr.bear) && hit(clr.stalk) && miss(clr.bearRoll) && miss(clr.stalkJump) && !clr.errs, JSON.stringify(clr)); }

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
    G.jump('sea-ice-hall'); G.run(5, 1 / 30); const out = { none: !of() }; out.under = []; for (const id of ['sea-ice-out', 'sea-ice-arms', 'sea-ice-fight']) { G.jump(id); G.run(5, 1 / 30); out.under.push(+G.player.pos.y.toFixed(1)); } /* (in the hall, and not up on the mountain over it: Session 3846) */ const f = of(), p = G.player, e = f && f.ib; out.made = !!f; if (!f) { G.noDraw = was; return out; }
    G.go(...sea(-12, -31), 0); const go = (n, till) => { for (let i = 0; i < n * 60 && !till(); i++) { p.hp = p.hpMax; G.step(1 / 60); } }; go(14, () => e.blows.some((b) => b.k === 'wall' && b.down)); const b = e.blows[0]; out.k = b && b.k; if (!b) { G.noDraw = was; return out; } out.hole = Break.holes[b.i].open;
    go(4, () => p.mode === 'move'); const L = f.anim.b.line[b.arm][7]; f.within(...sea(L.x, L.z).toSpliced(1, 0, L.y)); out.soft = f.armor; const [X, Z] = sea(b.H.x + 1.3, b.H.z + 0.6), [HX, HZ] = sea(b.H.x, b.H.z); G.go(X, Z, 0); const h0 = f.hp; let thrown = false; go(6, () => { G.cam.yaw = p.yaw = Math.atan2(-(HX - p.pos.x), -(HZ - p.pos.z)); if (!p.act && p.mode === 'move') G.tap('attack'); if (p.mode === 'down') thrown = true; return thrown || b.gone; }); out.hurt = Math.round(h0 - f.hp); out.thrown = thrown;
    f.hp = 1; out.kept = f.hp > f.hpMax * 0.3; G.go(...sea(-6, 0), 0); go(30, () => e.stage === 3); out.whole = e.stage === 3 && e.body && Break.holes[7].open; f.hp = Math.min(f.hp, 50); out.may = f.hp === 50;
    G.jump('sea-ice-hall'); G.run(5, 1 / 30); out.left = !of() && !Break.on && ICE_U.uFight.value === 0 && !G.boss; out.errs = G.errs.length - e0; G.noDraw = was; return out;
  });
  t.check('the thing in the ice: on its links alone, each of which begins in the hall; its arm comes through the wall and leaves a hole, is hurt while it is stuck, and throws whoever stays; it comes out whole at the end, and leaves nothing behind', deep.none && deep.under.every((y) => y < 8) && deep.made && deep.k === 'wall' && deep.hole && deep.soft < 0.35 && deep.hurt > 8 && deep.thrown && deep.kept && deep.whole && deep.may && deep.left && !deep.errs, JSON.stringify(deep));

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
    return { faults: Sc.faults(), pieces: Sc.PIECE_KEYS.join(), rule: [f(['wolf', 'wolf'], 'vale'), f(['bear'], 'vale'), f(['duelist'], 'vale'), f(['dead'], 'gate'), f(['bandit', 'bandit', 'archer', 'chief'], 'vale'), f(['warden'], 'gate', 'warden'), f(['dead'], 'crypt')].join() };
  });
  t.check('the battle music: its written pieces are there with nothing out of place in any, and a wolf pack, a bear, the Duelist, the gate’s hall, a band of four and the Warden are each given theirs', !war.faults.length && ['skirmish', 'beast', 'duel', 'battle', 'dread', 'chase'].every((k) => war.pieces.split(',').includes(k)) && war.rule === 'skirmish,beast,duel,battle,battle,dread,skirmish', JSON.stringify(war));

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
    deep.loaded = Wake.t > 1e8; waken(); const walk = (n) => { G.cam.yaw = -Math.PI / 2; G.hold('forward', true); for (let i = 0; i < n * 30 && !Wake.g; i++) G.step(1 / 30); G.hold('forward', false); }; walk(6); deep.shut = !Wake.g && k.pos.x < 46 && !G.S.w.flags.water_answered; G.run(14 * 30, 1 / 30); G.go(39, 25, -Math.PI / 2); k.pos.y = T.deep.y; walk(8); deep.in_ = !!Wake.g && !!G.S.w.flags.water_answered && says.join() === 'water'; for (let i = 0; i < 6 * 30; i++) G.step(1 / 30); deep.free = !Wake.g && !k.rapt; let under = 0; for (let i = 0; i < 82 * 30; i++) { G.step(1 / 30); if (k.waterY - k.pos.y > 2.4) under++; } deep.read = deep.loaded && deep.shut && deep.in_ && deep.free; deep.under = under; deep.up = k.pos.y > 56 && Math.hypot(k.pos.x, k.pos.z + 58) < 16; deep.hurt = Math.round(k.hpMax - k.hp); deep.in = V.isIn();
    return { deep, ledge, door, faults: S.faults(), off: Math.abs(D.beats * 60 / D.bpm - T.SECS) < 1e-6, n, held, plates: P.plates().length };
  });
  t.check('the Vault of the Tide: two written pieces with nothing out of place, the drain’s exactly as long as the drain; and the arches of its wall hold one who stands in them and walks at the back; its last pool goes to a hand of water, and the great gate there wakes when the creature falls, stands open to whoever comes later, gives its light to one who walks into it, and the tide lifts them from its floor to the quay unhurt and never under; and one who swims off the ride at the ledge in its well is left dry there behind its flood door as the water goes on up, let out by the valve into the water and by the wheel without it', vault.ledge && Object.keys(vault.door).length === 6 && Object.values(vault.door).every(Boolean) && vault.deep.low < 0.3 && vault.deep.read && vault.deep.up && vault.deep.under === 0 && vault.deep.hurt === 0 && vault.deep.in && !vault.faults.length && vault.off && vault.n > 6 && vault.held === vault.n, JSON.stringify(vault));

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
    const read = () => ({ spell: G.S.c.spell, corrupt: G.S.w.corrupt, walking: G.foes.filter((f) => f.id.startsWith('torn:')).length, stage: G.S.c.quests.strange_markings.s, brand: G.S.c.equip.weapon });
    G.jump('torn'); G.run(10, 1 / 30); const torn = read(); G.jump('sealed'); G.run(10, 1 / 30); const sealed = read();
    return { torn, sealed };
  });
  t.check('the two vales after the ring differ as the choice does', ends.torn.spell === 'caor' && ends.torn.corrupt === 3 && ends.torn.walking === 4 && ends.torn.stage === 30
    && ends.sealed.spell === 'slan' && ends.sealed.corrupt === 0 && ends.sealed.walking === 0 && ends.sealed.brand === 'warden_brand', JSON.stringify(ends));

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
    const D = await import('/src/actors/duelist.js'), { S } = await import('/src/game/state.js'), { spawnFoes } = await import('/src/actors/foes.js'), was = G.noDraw, out = {}, men = () => G.foes.filter((f) => f.id.startsWith('tiltyard:'));
    G.jump('tiltyard-bout'); G.noDraw = true; G.run(30, 1 / 60); const p = G.player; let t = 0, next = 0;
    for (; t < 90 && !p.dead && men().some((f) => !f.dead); t += 1 / 60) {
      const f = men().filter((o) => !o.dead && !o.waits).sort((a, b) => p.dist(a) - p.dist(b))[0]; let fwd = false;
      if (f) { G.cam.yaw = p.yawTo(f); if (p.dist(f) > 2) fwd = true; else if (t >= next) { next = t + 0.2; G.tap('attack'); } }
      G.hold('forward', fwd); G.step(1 / 60);
    }
    G.hold('forward', false); out.click = p.dead && !men()[2].dead ? 'loses' : 'wins with ' + Math.round(p.hp);
    G.jump('tiltyard-bout'); G.noDraw = true; S.w.day = D.duelDay('tiltyard'); spawnFoes(); G.run(30, 1 / 30); const q = G.foes.find((f) => f.id === 'duel:tiltyard:' + S.w.day), all = () => men().map((f) => (f.dead ? 'dead' : f.ai)).join() + '|' + (q && q.ai);
    out.calm = all(); men()[2].hp -= 1; G.run(3, 1 / 30); out.broken = all(); for (const f of men()) f.onDie(G.player, 0, 0);
    let n = 0; while (!q.bowing && n++ < 900) G.step(1 / 60); out.bows = q.bowing && n > 180; out.errs = G.errs.length;
    G.jump('crypt'); G.noDraw = true; G.run(30, 1 / 30); G.noDraw = was; return out;
  });
  t.check('one who only clicks loses the bouts at the tiltyard; and on its day a Duelist looks on, takes no side, and bows for the last of them',
    last.click === 'loses' && last.calm === 'idle,idle,idle|idle' && last.broken === 'fight,fight,fight|idle' && last.bows && !last.errs, JSON.stringify(last));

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
    press('ArrowRight'); press('ArrowDown'); press('ArrowRight'); press('ArrowRight'); O.choose('tint', 'grey'); O.choose('beard', 'full'); document.querySelectorAll('.op-row')[4].querySelectorAll('.op-arrow')[1].click();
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
    op.look === 'look,false,true,true,true false false {"skin":"tan","hair":"tail","tint":"grey","beard":"full","build":"broad"} 13081206,short,2759700,,, 11566938,tail,8749952,8749952,true,1.12 turned 0,0,false,false,2'
    && op.glass === 'hello,true,true,,0,false' && op.rim && op.stand === 0.76 && op.seen === 'inspect,false,true,true,The bow, inspect,false,true,true,The staff, glass,true,false,false,The staff, true' && op.took === 'picked worn_bow sword,staff,wand false []' && op.asked === 'name [] Maren… glass [sword,bow,staff,wand] want That may be a first go' && op.woke === 'false,Maren,bow,breakfast tan/tail/grey/full/broad 11566938,tail,8749952,8749952,true,1.12,worn_bow,true,20,crypt 0 false,true,true,false,true,true'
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
    'nave:bound',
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
      G.jump('ride-wood'); G.run(30, 1 / 30); const w = R.mount; r.wood = !!w && w.dist(p) < 3; if (w) { G.tap('interact'); G.run(200, 1 / 60); for (let i = 0; i < 4; i++) { G.tap('forward'); G.run(270, 1 / 60); } r.woodV = +w.v.toFixed(1); r.woodCap = w.cap; }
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
      G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.lies = [H.stage, H.m.act, !!S.c.swift].join(); r.light.push(lit()); G.go(-904, -316.4, 0); G.run(20, 1 / 60); r.ask = G.prompt && G.prompt.label; G.tap('interact'); for (let i = 0; i < 500 && H.stage === 'lying'; i++) G.run(1, 1 / 60); G.run(150, 1 / 60); r.woke = [H.stage, !!S.c.swift, G.Zones.vale.blocked(-874.4, 47.9, -320)].join(); r.ran = H.m.dist(p) > 25; r.light.push(lit());
      p.pos.copy(H.m.pos); p.pos.x += 1.4; G.run(90, 1 / 60); r.had = [H.stage, H.m.state].join(); G.run(90, 1 / 60); r.light.push(lit()); r.light = r.light.join(' '); G.go(H.m.pos.x + 1.4, H.m.pos.z, 0); G.run(20, 1 / 60); r.up = G.prompt && G.prompt.label; G.jump('rath'); G.run(30, 1 / 30); const gone = !H.m && !R.all.length && !G.Zones.vale.blocked(-867.2, G.Zones.vale.groundAt(-867.2, -330.2, 60) + 1, -330.2) && !S.c.swift; G.jump('hare-chase'); G.run(30, 1 / 30); G.go(-904, -316.4, 0); G.run(2, 1 / 60); const lamp = () => H.made.awake(); r.first = [H.stage, !!S.c.swift, lamp(), G.prompt ? G.prompt.label : ''].join(); G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); r.dark = [lamp()]; G.go(-816, -318, 0); G.run(60, 1 / 60); r.dark = [...r.dark, lamp(), H.stage].join(); G.jump('rath'); G.run(30, 1 / 30); r.gone = gone && !(G.prompt && /stone/.test(G.prompt.label));
      /* and where she is somebody's (`G.sitters`), her rein is taken and she is not ridden */
      const sat = G.sitters; let rein = 0; G.on('hareRein', () => { rein++; }); G.sitters = { ...sat, hare: () => null, hers: () => true }; G.jump('hare-stone'); G.run(60, 1 / 30); G.run(330, 1 / 60); G.go(H.m.pos.x + 1.6, H.m.pos.z, 0); G.run(20, 1 / 60); r.rein = [G.prompt && G.prompt.label]; G.tap('interact'); G.run(20, 1 / 60); r.rein = [...r.rein, H.stage, rein, G.prompt ? G.prompt.label : ''].join(); G.sitters = sat; G.jump('rath'); G.run(30, 1 / 30); }
    G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('a horse: three in the paddock in three coats and none an enemy; a minute alone and none is over the fence and some have moved; the fence stops a walker and the gate lets one in; a drawn weapon moves one off and a walker is put off its flank; a walk is four beats, a trot two, a canter three; the nine coats stand saddled at the rail on their own jump-in and not on the other; under 8,000 triangles each',
    horse.zone === 'deepwood' && horse.level && horse.n === 3 && horse.coats === 'chestnut,dapple grey,bay' && horse.seen === 3 && horse.row0 === 0 && horse.foes === 0 && horse.tris < 8000 && horse.out === 0 && horse.went >= 1 && horse.fence && horse.gate && horse.shy && horse.push > 0.6 && horse.beats === '4,2,3'
    && horse.row === 9 && horse.rowCoats && horse.rowLevel && horse.rowNear >= 4 && horse.rowNear <= 12 && horse.errs === 0, JSON.stringify(horse));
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
    /* those about the tower itself, who come up out of the water by themselves: one takes hold; and at the bell that answers (Session 3919) it lets go, is nobody's to fight while it is away, and comes back to be fought */
    { G.jump('swim-fight'); G.run(10, 1 / 60); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h), stay = () => { p.pos.set(h[0] * k, -1.25, h[1] * k); p.hp = p.hpMax; d.peak = 1; }; let i = 0; stay(); while (i++ < 1200 && !d.shoal.holder) { d.peak = 1; p.hp = p.hpMax; G.step(1 / 60); } const b = d.shoal.holder; out.tower = !!b;
      if (b) { b.foe.hp = 40; p.target = b.foe; d.lure.call(60, 60); G.run(3, 1 / 60); out.bell = !d.shoal.holder && !p.target && !b.foe; for (i = 0; i < 60 * 30; i++) { if (i % 60 === 0) stay(); G.step(1 / 30); if (d.shoal.holder || G.foes.some((q) => q.kind === 'drowned')) out.bell = false; } for (i = 0; i < 90 * 30 && !b.foe; i++) { if (i % 60 === 0) stay(); G.step(1 / 30); } out.back = !!b.foe && b.foe.hp === 40 && !b.ear; } }
    /* and where the stone's gift is had already and they come after you: fallen in among them, it is the same fight (his note of 28 Dec 2026 was written there) */
    { G.jump('orla-asleep'); const d = D(), h = d.homeOf(3), k = 24 / Math.hypot(...h); p.pos.set(h[0] * k, -1.25, h[1] * k); G.run(3, 1 / 60); let i = 0; while (i++ < 1200 && !d.shoal.holder) { p.hp = p.hpMax; G.step(1 / 60); } const b = d.shoal.holder; out.chased = false; if (b) { const h0 = b.foe.hp; face(b); G.tap('attack'); for (i = 0; i < 60 && b.st === 'hold'; i++) G.step(1 / 60); out.chased = d.mode === 'run' && b.st !== 'hold' && b.foe.hp < h0; } }
    out.top = fight('swim-fight', 'attack'); out.below = fight('dive-fight', 'attack'); out.staff = fight('dive-fight-staff', 'attack', 10) /* (from where a staff is used) */;
    /* a guard turns it, on the water; and a kick away as it falls on you is out of its reach under it */
    G.jump('swim-fight'); G.run(10, 1 / 60); let hp = p.hp; for (let i = 0; i < 900; i++) { face(D().away[0]); G.hold('block', true); G.step(1 / 60); } G.hold('block', false); out.guard = p.hp === hp;
    G.jump('dive-fight'); G.run(10, 1 / 60); hp = p.hp; let kicks = 0; for (let i = 0; i < 900; i++) { const r = D().away.find((b) => b.st === 'reach' && b.sT > 0.6); if (r && !G.waterfight.act) { face(r); G.tap('dodge'); kicks++; } G.diving.breath = 30; G.step(1 / 60); } out.kick = kicks > 1 && p.hp === hp && p.mode === 'dive';
    /* a thrust costs breath below; with no weapon-swing of the land's left running on either side of the water */
    G.jump('dive-fight'); G.run(10, 1 / 60); const b0 = G.diving.breath; G.tap('attack'); G.run(4, 1 / 60); out.breath = b0 - G.diving.breath > 0.9 && !p.act;
    G.jump('hamlet'); p.armed = false; p.combatT = -99; /* (nothing left drawn for whoever comes after: the whistle takes the other hand) */ G.run(20, 1 / 30); out.gone = !G.foes.some((q) => q.kind === 'drowned') && !G.actors.some((q) => q.kind === 'drowned'); G.noDraw = was; G.hud.drawMini = mini; out.errs = G.errs.length; return out;
  });
  { const ok = (o, m) => o.mode === m && o.held && o.loosed && o.mine === m && o.killed && o.sunk; t.check('a fight in the water: on it, under it, and under it with a staff, one of the drowned takes hold, lets go when it is struck, can be killed, sinks and leaves nothing; those about the drowned tower come up and take hold as well, and at the sound of the bell let go, are not to be fought, and come back; a guard on the water turns it, a kick away under it is out of reach of it; a thrust costs breath below; and away from the sea none of them is left',
    ok(wet.top, 'move') && ok(wet.below, 'dive') && ok(wet.staff, 'dive') && wet.tower && wet.chased && wet.bell && wet.back && wet.guard && wet.kick && wet.breath && wet.gone && !wet.errs, JSON.stringify(wet)); }
  { const r = horse.hare; t.check('a giant hare, on her two links only: up; over the old fold at a bound, which is taller than a man; asked a new way at speed she is round in a third of a second and away again; down; called, she comes over the field’s wall; beside a horse on the other; and she and the fold are gone from any other link',
    r.ask === 'Mount' && r.on && r.fold && r.over && r.jink && r.back && r.down && r.came < 4 && r.two === 2 && r.gone, JSON.stringify(r)); }
  { const r = horse.hunt; t.check('the chase of the giant hare, on its two links only: run at for ten seconds she is never within six metres and is on one of the rings; a gate is shut by hand and is solid; the stones turned, one that stood is down and its fellow up; she is light while she is loose, a hare once she has lain down by the stone, light again as she is off and a hare when she is had; cornered she lies still and is not to be mounted; the stone gives the magic sprint, throws every gate open and she is off; within a stride she stops and may be ridden; while she is loose the stone is dark and asks for nothing, and it is dark again if she is let go; and the fort on its own link has no hare, no hurdle and no sprint; and where she is somebody’s her rein is taken, and she is not to be mounted',
    r.start === 'loose,false,' && r.kept && r.light === '1,false,true 0,true,false 1,false,true 0,true,false' && r.ditch && r.gate === 'Shut the gate' && r.shut === 'Open the gate' && r.solid && r.slabs === 'false,true true,false' && r.turn === 'Turn the stones' && r.rein === 'Take the rein,kept,1,' && r.lies === 'lying,flat,false' && r.ask === 'Touch the stone' && r.woke === 'free,true,false' && r.ran && r.had === 'had,stand' && r.up === 'Mount' && r.first === 'loose,false,false,' && r.dark === 'true,false,loose' && r.gone, JSON.stringify(r)); }
  { const r = horse.ride;
    t.check('riding, on its two links only: no horse to get up on at the stable; on `ride` one stands by you that is in no list an enemy reads; up, and the paces are a walk, a trot and a canter; the gallop spends its wind; a blow at a gallop throws you and it runs on and stands; a whistle brings it; the rail stops it and a jump clears it; down again beside it; in the old wood it goes no faster than a walk; and a link begun again from the saddle leaves you on your feet; forward held goes up to a canter by itself, the jump is a metre and a half, getting down on a slope moves the body by no jump and leaves it upright and square, and three horses stand on `ride-pick` whose five numbers all differ, each named in its prompt',
      r.none && r.there && r.ask === 'Mount' && r.on && r.bar && r.pace.split(',').every((v, i) => Math.abs(v - [1.7, 4, 8.4][i]) < 0.9) && r.gallop > 12 && r.wind < 0.9 && r.thrown && r.ran >= 12 && r.ran <= 30 && r.up && r.came < 4 && r.again && r.stopped && r.cleared && r.down && r.wood && r.woodCap === 1 && r.woodV < 2.2 && r.fresh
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
    gate2.path === 'deepwood,deepwood,true' && gate2.door === 'Enter the lesser gate' && gate2.inside && gate2.foes === '9 ember,gargoyle,sentinel' && gate2.stood && gate2.chests === 5 /* two lesser boxes more, Session 3444 */ && gate2.shut && gate2.open && gate2.jumps === 'true,true,true' && gate2.errs === 0, JSON.stringify(gate2));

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
    on = false; G.noDraw = was; out.errs = G.errs.length; return out;
  });
  t.check('a blow made off a jump is held up and comes down as the feet land; so is one made off a sprinting jump, the held blow carried onto its mark (Session 3373); a second press in the air is not a second blow; a bow in the air and a sword on the ground do what they did',
    air.fall === 'light3_fall light3_fall same landing' && air.leap === 'heavy_leap heavy_leap same landing' && air.bow === 'snap' && air.ground === 'light1' && air.errs === 0, JSON.stringify(air));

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
    for (const z of ['deepwood', 'ironhaven', ...ROWS.map((r) => r.id), 'vale']) { showZone(z); await new Promise((r) => setTimeout(r, 0)); const l = G.chestRoom(); n = Math.max(n, l.length); for (const q of l) if (q.room < 1.5) low[q.id] = q.room; }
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

  /* the drowned of the tower at sea (world/sea-dead.js, world/seatown-lane.js; Session 3825): its stone is asleep until they have gathered, and gives the skate once. They stand thick on the straight way to
     the ship; the way home is the street between the roofs. Kept up, it costs nothing, from the bridge's end to her deck, and then they never come again. The links of the lake's spire open it here */
  const spire = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; out.link = G.jump('spire-stone') && G.zone === 'sea'; const { W, SPIRE } = await import('/src/world/seaspire.js'), { at } = await import('/src/world/seatown.js'), { HOME } = await import('/src/world/seatown-lane.js');
    const p = G.player, T = G.seatown, D = T.dead, s = G.sail, has = () => (G.S.c.moves || []).includes('uisce:sprint'); T.stone.touch(); out.cold = !has(); for (let i = 0; i < 60 && !D.gathered(); i++) G.run(10, 1 / 60); out.up = D.gathered(); T.stone.touch(); out.given = has(); let t = 0; while (t < 8 && D.mode !== 'woken') { G.run(6, 1 / 60); t += 0.1; }
    const go = (x, z) => { G.cam.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); G.run(2, 1 / 60); }, to = (c, r, most) => { for (let i = 0; i < most * 30 && Math.hypot(c[0] - p.pos.x, c[1] - p.pos.z) > r; i++) go(...c); }, b = SPIRE.end; G.hold('forward', true); for (const [u, w] of [[1, -4.1], [3.3, -4], [4.6, 1.5]]) { const c = W(u, 26, w); to([c[0], c[2]], 0.6, 4); }
    G.hold('sprint', true); const hp = p.hp; t = 0; while (t < 8 && p.pos.y > b[1] - 3) { go(b[0] + SPIRE.out[0] * 6, b[2] + SPIRE.out[1] * 6); t += 1 / 30; } for (const w of HOME) to(at(...w), 5, 5); t = 0; while (t < 25 && !G.S.w.flags['town:quiet'] && !p.dead) { go(s.x, s.z); t += 1 / 30; if (D.mode === 'run') out.ran = true; }
    G.hold('forward', false); G.hold('sprint', false); out.last = Math.round(t); out.lost = Math.round(hp - p.hp); out.home = p.deck === s.ship.deck || p.pos.y > 1; out.dry = p.wet < 0.2; G.run(300, 1 / 60); out.gone = D.up === 0 && D.host.every((h) => !h.up); G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('the drowned tower at sea: the stone sleeps until the dead have gathered, then gives the skate; the way home between the roofs, kept up, costs nothing and ends at the ship; and they are gone for good', spire.link && spire.cold && spire.up && spire.given && spire.ran && spire.lost <= 10 && spire.home && spire.dry && spire.gone, JSON.stringify(spire));

  /* skating on the open sea (game/schools.js, `surf`; Session 3825): on the water exactly as it is drawn, whatever the step; faster than her sails; the view left alone; and aboard her dry */
  const surf = await page.evaluate(async () => {
    const was = G.noDraw, mini = G.hud.drawMini, out = {}; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('sea-skate'); const { Swell } = await import('/src/world/swell.js'), p = G.player, s = G.sail, d = s.ship.deck, v = p.pos.clone();
    G.run(30, 1 / 60); G.hold('forward', true); G.hold('sprint', true);
    for (const hz of [30, 144]) { G.cam.yaw = 0.5; const tilt = G.cam.pitch, r = out[hz] = { off: 0, fast: 0, slow: 99, mean: 0 }; let n = 0; G.run(hz * 3, 1 / hz); for (let i = 0; i < hz * 14; i++) { G.step(1 / hz); const q = Math.hypot(p.vel.x, p.vel.z); if (p.grounded) r.off = Math.max(r.off, Math.abs(p.pos.y - Swell.at(p.pos.x, p.pos.z) - 0.03)); r.fast = Math.max(r.fast, q); r.slow = Math.min(r.slow, q); r.mean += q; n++; } r.mean /= n; r.view = Math.abs(G.cam.yaw - 0.5) + Math.abs(G.cam.pitch - tilt); for (const k in r) r[k] = +r[k].toFixed(3); }
    G.schools.icy(false); d.world(-60, 0, 0, v); p.pos.set(v.x, Swell.at(v.x, v.z) + 0.1, v.z); p.vel.set(0, 0, 0); p.wet = 0; p.mp = p.mpMax; let t = 0, wet = 0; for (; t < 12 && !(p.deck === d && p.grounded); t += 1 / 60) { d.world(0, 0, 0, v); G.cam.yaw = Math.atan2(-(v.x - p.pos.x), -(v.z - p.pos.z)); G.step(1 / 60); wet = Math.max(wet, p.wet); }
    G.hold('forward', false); G.hold('sprint', false); out.aboard = p.deck === d; out.wet = +wet.toFixed(2); out.whole = p.hp === p.hpMax; G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('skating at sea: on the swell to a hand at 30 and at 144 steps a second, slower up it and faster down, the view untouched, and a leap aboard her dry', [30, 144].every((k) => surf[k].off < 0.05 && surf[k].mean > 14.5 && surf[k].fast - surf[k].slow > 2 && surf[k].view < 0.001) && surf.aboard && surf.wet < 0.2 && surf.whole, JSON.stringify(surf));

  /* the small things on the long roads (world/roadside.js; Session 3870): four of the eleven, each of which gives something: it is given once, and not for the wrong thing done */
  const roads = await page.evaluate(async () => {
    const was = G.noDraw, off = G.patrolOff, out = {}, P = G.player, F = (k) => G.S.w.flags['rs:' + k]; G.noDraw = true; G.patrolOff = true;
    const press = (at, dx) => { G.go(at[0] + dx, at[1], 0); G.run(12, 1 / 30); const l = G.prompt && G.prompt.label; G.tap('interact'); G.run(75, 1 / 30); return l || ''; }, { Talk } = await import('/src/game/quests.js'), mini = G.hud.drawMini; G.hud.drawMini = () => {};
    /* the toll (world/roadside-toll.js, game/waylay.js; Session 3899): he stops one who walks up the road, once, after a warning and with the view left alone; paid, he has the pole out of the way; the heap is had once */
    G.jump('road-toll'); G.run(20, 1 / 30); const T = G.roadside.things.toll, up = () => { let warned = 0; G.hold('forward', true); for (let i = 0; i < 300 && !G.talking; i++) { G.cam.yaw = Math.atan2(-(T.q.x - P.pos.x), -(T.q.z - P.pos.z)); G.run(1, 1 / 30); if (T.stop.called()) warned++; } G.hold('forward', false); return warned; };
    out.shut = !T.solid.dead; out.warned = up(); const cam = G.cam.yaw; G.run(20, 1 / 30); out.stopped = Talk.id === 'toll' && !G.cam.cut && G.cam.yaw === cam; let g = G.S.c.gold; Talk.pick(0); Talk.close(); out.paid = G.S.c.gold - g; G.run(240, 1 / 30); out.up = T.open() && T.solid.dead;
    const [bx, bz] = T.at([0, -14]); G.go(bx, bz, 0); up(); out.once = !G.talking; g = G.S.c.gold; out.takes = press(T.heap, 0.7); out.took = G.S.c.gold - g; out.again = press(T.heap, 0.7); if (Talk.id) Talk.close();
    /* the purse (world/roadside-purse.js; the same): nobody is there to be seen or locked on to; the log takes one off their feet, and leaves one who has a single point of health with it; then the two come */
    G.jump('road-purse'); G.run(20, 1 / 30); const U = G.roadside.things.purse, two = () => G.foes.filter((f) => f.id.startsWith('rs:purse:')), [ux, uz] = U.at(2.4, -0.4); G.go(ux, uz, 0); G.run(15, 1 / 30); out.none = !two().length && U.hidden(); P.hp = 1; G.tap('interact'); for (let i = 0; i < 40; i++) { G.run(1, 1 / 30); out.thrown = out.thrown || !!P.down; } out.alive = !P.dead && P.hp >= 1; P.hp = P.hpMax; G.run(20, 1 / 30); out.two = two().filter((f) => f.ai === 'fight').length; G.hud.drawMini = mini;
    G.jump('road-lamps'); G.run(20, 1 / 30); const L = G.roadside.things.lamps, a = L.list[0]; out.hang = press([a.hx, a.hz], 0.8); out.light = press([a.hx, a.hz], 0.8); G.run(240, 1 / 30); out.lamps = L.list.filter((q) => q.on).length; out.box = !!F('lamps:paid');
    G.jump('road-wheels'); G.run(20, 1 / 30); const W = G.roadside.things.wheels, pass = (v) => { const n = W.list.length, A = W.list[0], B = W.list[n - 1], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d; for (let s = -10; s < d + 10; s += v / 30) { G.go(A.x + ux * s, A.z + uz * s, 0); P.vel.set(ux * v, 0, uz * v); G.run(1, 1 / 30); } G.run(30, 1 / 30); return !!F('wheels'); };
    out.walked = pass(7.3); G.run(300, 1 / 30); out.ran = pass(17); G.patrolOff = off; G.noDraw = was; return out;
  });
  t.check('the things on the long roads: the man at the toll stops one on the road once, with a warning and the view left alone, and one coin has his pole moved; the heap behind his box is had once; the purse’s log throws and never kills, and the two who hung it are seen by nobody until then; the fallen lamp hung and turned up lights all nine and opens the lampman’s box; the little windmills open for the wind’s run and not for a sprint', roads.shut && roads.warned > 25 && roads.stopped && roads.paid === -1 && roads.up && roads.once && /coins/.test(roads.takes) && roads.took > 5 && !/coins/.test(roads.again) && roads.none && roads.thrown && roads.alive && roads.two === 2 && /Hang/.test(roads.hang) && /flame/.test(roads.light) && roads.lamps === 9 && roads.box && !roads.walked && roads.ran, JSON.stringify(roads));

  /* the six met by walking (world/roadside-odd.js, -snail.js, -quiet.js; Session 3900): what each asks for, done, and each leaving the player with their body and their hands their own again */
  const met = await page.evaluate(() => {
    const was = G.noDraw, off = G.patrolOff, out = {}, P = G.player, T = (k) => G.roadside.things[k].st, F = (k) => G.S.w.flags['rs:' + k], free = () => P.mode === 'move' && !P.rapt && !P.down && !P.pose; G.noDraw = true; G.patrolOff = true;
    G.jump('road-game'); G.run(10, 1 / 30); G.go(-69, 77, 0.6); G.run(110, 1 / 30); G.tap('interact'); G.run(120, 1 / 30); const hp = P.hp; out.game = [T('game').mode, T('game').hits > 0]; G.tap('interact'); G.run(20, 1 / 30); out.game.push(!!P.down, P.hp === hp); G.run(400, 1 / 30); out.game.push(!!F('game'), free());
    G.jump('road-bench'); G.go(-384.7, 72.4, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(40, 1 / 30); out.bench = [P.mode, T('bench').you]; G.hold('forward', true); G.run(20, 1 / 30); G.hold('forward', false); G.run(40, 1 / 30); out.bench.push(free()); G.sky.hour = 18.6; G.run(5, 1 / 30); out.bench.push(T('bench').left.visible);
    G.jump('road-names'); G.run(10, 1 / 30); const s = T('names').slates[2]; G.go(s.px, s.pz, 0); G.run(12, 1 / 30); G.tap('interact'); G.run(180, 1 / 30); out.names = [!!F('names:n2'), s.own, free()]; const q = T('names').slates[1]; G.go(q.px, q.pz, 0); G.run(12, 1 / 30); out.names.push(G.prompt ? G.prompt.label : '');
    G.jump('road-bells'); const seen = new Set(); for (let i = 0; i < 400 && !seen.has('goes'); i++) { G.run(6, 1 / 30); seen.add(T('bells').mode); } out.bells = [...seen];
    G.jump('road-snail'); G.run(20, 1 / 30); const N = T('snail'), u = N.u; G.run(30, 1 / 30); out.snail = [N.u - u]; for (const h of N.heaps) { G.go(h.x, h.z, 0); P.vel.x = 2; G.run(1, 1 / 30); } G.run(240, 1 / 30); out.snail.push(N.u - u);
    G.patrolOff = off; G.noDraw = was; return out;
  });
  t.check('the six met by walking: the bucket, the sticks that cost nothing and the falling down; a seat taken and left, and the bread put down; one name a day, written and kept; the bells that come, stop by one who is still and go on; the snail that waits for the salt and then does not', met.game.join() === 'fight,true,true,true,true,true' && met.bench.join() === 'rest,1,true,true' && met.names[0] && met.names[1] === 1 && met.names[2] && /more chalk/.test(met.names[3]) && ['comes', 'by', 'goes'].every((m) => met.bells.includes(m)) && met.snail[0] === 0 && met.snail[1] > 1, JSON.stringify(met));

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
    const was = G.noDraw, mini = G.hud.drawMini; G.noDraw = true; G.hud.drawMini = () => {}; G.jump('climb-look'); G.run(20, 1 / 60); const { Look } = await import('/src/game/climblook.js'), p = G.player, out = {}, v = new THREE.Vector3();
    const ends = () => { const B = p.anim.b; p.anim.root.updateWorldMatrix(true, true); return ['handR', 'handL', 'footR', 'footL'].map((k) => B[k].getWorldPosition(v).toArray()); }, let0 = () => { G.hold('forward', false); G.hold('back', false); G.run(40, 1 / 60); };
    for (const id of ['ladder', 'rope', 'side']) {
      const w = Look.ways.find((q) => q.id === id); p.pos.set(w.foot[0] + 0.3, Look.y0, w.foot[1]); p.vel.set(0, 0, 0); G.cam.yaw = p.yaw = Math.PI / 2; G.hold('forward', true); G.run(50, 1 / 60); const o = (out[id] = { on: Look.on === w, held: 9, pairs: 0, turns: 0, nan: 0 }); let a = ends(), last = '', y = p.pos.y;
      for (let i = 0; i < 90; i++) { G.run(1, 1 / 60); const b = ends(), m = b.map((q, k) => Math.hypot(q[0] - a[k][0], q[1] - a[k][1], q[2] - a[k][2]) > 0.012); if (b.flat().some((q) => !Number.isFinite(q))) o.nan++; o.held = Math.min(o.held, m.filter((q) => !q).length); const now = m[0] && !m[1] ? 'R' : m[1] && !m[0] ? 'L' : ''; if (now && now !== last) { o.turns++; last = now; } if (now && (now === 'R' ? m[2] : m[3])) o.pairs++; a = b; }
      o.pace = (p.pos.y - y) / 1.5; G.hold('forward', false); G.run(30, 1 / 60); y = p.pos.y; G.run(60, 1 / 60); o.still = Math.abs(p.pos.y - y); o.hangs = p.mode === 'ride'; G.hold('back', true); G.run(30, 1 / 60); o.down = (p.pos.y - y) / 0.5; G.hold('back', false); G.hold('forward', true); for (let i = 0; i < 400 && !(p.mode === 'move' && p.pos.y > Look.top - 0.1); i++) G.run(1, 1 / 60); let0(); o.top = p.grounded && Math.abs(p.pos.y - Look.top) < 0.05;
    }
    { const w = Look.ways[0]; p.pos.set(w.foot[0] + 0.3, Look.y0, w.foot[1]); G.cam.yaw = p.yaw = Math.PI / 2; G.hold('forward', true); G.run(90, 1 / 60); const y = p.pos.y; G.hold('forward', false); G.tap('jump'); G.run(80, 1 / 60); out.off = Look.on === null && p.mode === 'move' && p.pos.y < y - 0.5; }
    G.jump('lock-three'); G.run(5, 1 / 60); out.gone = !G.scene.getObjectByName('climb-look') && !Look.ways.length; G.noDraw = was; G.hud.drawMini = mini; return out;
  });
  t.check('a body climbs: on a ladder and on a ship’s side a hand goes with the other side’s foot, turn about, and what holds does not slide; on a rope the hands take turns; one who stops hangs still, down is down, the top is stood on, and a jump lets go', ['ladder', 'rope', 'side'].every((k) => { const c = climbs[k]; return c.on && !c.nan && c.turns >= 3 && c.still < 1e-6 && c.hangs && c.down < -1 && Math.abs(c.pace - 1.9) < 0.05 && c.top && (k === 'rope' ? c.held >= 1 : c.held === 2 && c.pairs === 0); }) && climbs.off && climbs.gone, JSON.stringify(climbs));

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
    G.jump('gate-cast-water'); G.run(20, 1 / 30); G.foes.forEach((f) => { f.dead = true; }); let h = p.hp; G.tap('spell'); G.run(90, 1 / 30); o.heals = p.hp - h; G.go(600, 612, 0); G.run(5, 1 / 30); h = p.hp; G.run(30, 1 / 30); o.out = p.hp - h; G.jump('companion'); G.run(20, 1 / 30); o.gone = !C.live && !Y() && !(G.S.c.spell in { still: 1, spring: 1 }) && !G.foes.some((f) => f.id.startsWith('gatecast:')); G.noDraw = was; G.hud.drawMini = mini; return o;
  });
  t.check('a gate’s cast: still air holds the arrows in flight and lets them go at a second press, and is then to be waited for; the spring heals one who stands in it and not one who has left it; and no other link has either', casts.hung > 0 && casts.paid && casts.let && casts.waits && casts.yard && casts.heals > 5 && casts.out < 0.5 && casts.gone, JSON.stringify(casts));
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

  const errs = await page.evaluate(() => G.errs);
  t.check('nothing was thrown', errs.length === 0 && w.errs.length === 0, errs.concat(w.errs).join(' | ').slice(0, 400));
} catch (e) {
  t.fail(e);
} finally {
  await game.close();
}
t.done();
