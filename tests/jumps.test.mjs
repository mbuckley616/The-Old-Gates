// The jump-ins still work: the list, one jump from its address, a death that begins the jump again, what is in the places they
// open on, and the player's own save left exactly as it was. That every one of them opens where it says is `links`, a suite of
// its own since Session 3744 (it was five and a half of this one's thirteen minutes).
// What is asked from the opening on is `moments`, the other half of this suite since Session 3936: together they ran out of the time a suite is given.
import { open, suite } from './lib/kit.mjs';

const t = suite('jumps'), game = await open(), page = game.page;
/* a slow runner takes over Playwright's 30 s to load the game again (Session 3336: jumps' `goto` and smoke's `reload`, red on two runs in a day and green on the re-run) */
page.setDefaultNavigationTimeout(120000);
const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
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
    for (const s of G.fog.ships) { const u = s.row.ups[0]; if (!u) continue; const w = s.d.world(u.x + u.e * 1.3, -1, u.z).clone(), q = s.d.world(u.in, 0, u.z).clone(); p.pos.set(w.x, -1.1, w.z); p.vel.set(0, 0, 0); p.grounded = false; G.run(10, 1 / 30); to(q.x, q.z, 0, 0.9, 18) /* (the highest is twelve seconds up since Session 3955) */; G.run(30, 1 / 30); const on = G.fog.on(p.pos); if (!on || on.row !== s.row) o.nets.push(s.row.id); }
    for (const f of ['ship', 'sea', 'fog:plank']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); o.after = !!G.music; return o;
  });
  t.check('the eleven ships in the fog are walked in to the chest and back by another way, on foot, dry and unhurt; the plank behind goes; and a net brings a swimmer up onto each', !fog.stuck.length && fog.dry && fog.hurt <= 0 && fog.ask === 'Open the chest' && fog.gone && fog.home && !fog.nets.length && !fog.after, JSON.stringify(fog));

  /* and it wants your ship too (Session 3851; world/fogtie.js): the last chest gives the axe once; the crews come and throw their lines, and while one is on her she goes nowhere; a save made on their net, on the
     deck of the last ship or aboard your own is taken up on a floor; let go eight times over, nothing is lost and she is cut loose still; and once she is clear it is over for good */
  const crews = await page.evaluate(async () => {
    const { continueGame } = await import('/src/game/play.js'), { equip } = await import('/src/game/state.js'), p = G.player, T = G.fog.tie, o = { saves: [] }, held = () => G.S.c.inv.filter((q) => q[0] === 'cast_off').length, { Grip } = await import('/src/world/foggrab.js'); Grip.off = true; /* (what their hands do is the next check's) */ G.jump('sea-fog-last'); G.run(60, 1 / 30); p.pos.set(-1.2, 2.7, -5.3); G.run(6, 1 / 30); o.ask = G.prompt && G.prompt.label; o.calm = !T.phase && !G.foes.some((f) => /^fog:/.test(f.id)); G.tap('interact'); G.run(60, 1 / 30); G.Drops.gather(); o.axe = held();
    for (let i = 0; i < 120 && T.count() < 1; i++) { p.hp = p.hpMax; G.run(15, 1 / 30); } o.first = +T.t.toFixed(0); o.men = T.men.length; const s = G.sail, x = s.x, z = s.z; s.set = 2; G.run(60, 1 / 30); o.held = Math.hypot(s.x - x, s.z - z) < 0.1 && !G.crossing.made().length; s.set = 0;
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
    const lid = () => { G.jump('sea-fog-last'); G.run(40, 1 / 30); p.pos.set(-1.2, 2.7, -5.3); G.run(6, 1 / 30); G.tap('interact'); G.run(75, 1 / 30); T.gaze.t = 99; /* (how long they only look at you is the next check's) */ }, until = (fn, secs, hz = 30) => { let i = 0; for (; i < secs * hz && !fn(); i++) G.run(1, 1 / hz); return i / hz; }, reach = () => T.men.find((f) => f.hands === 'reach');
    for (const hz of [30, 144]) { lid(); until(reach, 40); o.bare = !reach().anim.handR && !reach().edge.length; { /* the warning before the reach that takes hold: one of a crowd may be in another's way, and miss (Session 3952) */ let w = Grip.who, n = 0; for (let i = 0; i < 40 * hz && !Grip.at; i++) { G.run(1, 1 / hz); n++; if (!Grip.at && Grip.who !== w) { w = Grip.who; n = 0; } } o.warn.push(Grip.at ? +(n / hz).toFixed(2) : 99); } Grip.next = 1e9; let t = 0, q = 0; for (; t < 6 && Grip.men.length; t += 1 / hz) { if ((q += 6 / hz) >= 1) { q -= 1; G.tap('attack'); } G.run(1, 1 / hz); } o.free.push(+t.toFixed(2)); o.loose = !p.down && !p.pose && !p.clutch && p.hp === p.hpMax && G.t < Grip.next; }
    lid(); until(reach, 40); { const f = reach(); G.run(6, 1 / 30); f.hp -= 1; until(() => f.hands !== 'reach', 1); o.broken = !Grip.at && !p.down; } until(() => Grip.at === 'deck', 40); for (const f of [...Grip.men]) { f.hp = 0; f.die ? f.die(p) : (f.dead = true); } G.run(3, 1 / 30); o.dead = !Grip.at && !p.down && !p.pose;
    until(() => Grip.at === 'water', 60); G.run(20, 1 / 30); o.under = p.mode === 'dive' && p.pos.y < -1.5; o.unsaved = !G.Save.write(); o.drowned = +until(() => p.dead, 60).toFixed(0); o.deep = p.pos.y < -15; G.run(3, 1 / 30); o.after = !Grip.at && !p.clutch;
    G.jump('sea-fog-deep-power'); G.run(30, 1 / 30); o.three = Grip.men.length; G.hold('jump', true); o.up = +until(() => p.mode !== 'dive', 12).toFixed(1); G.run(4, 1 / 30); G.hold('jump', false); o.shaken = !Grip.at && p.pos.y > -1.3;
    lid(); Grip.off = true; T.riseT = 1e9; const c = T.rise(T.under(), p.pos, 'fog:sea:check'); until(() => c.hands === 'climb', 20); G.run(15, 1 / 30); o.climbs = c.hands === 'climb' && c.pos.y > -1.6; c.hp -= 1; G.run(3, 1 / 30); o.back = c.hands; const e = T.rise(T.under(), p.pos, 'fog:sea:check2'); until(() => !e.hands, 30); G.run(10, 1 / 30); o.aboard = e.pos.y > 1 && (e.hands === 'crawl' /* on his way over whatever is between you (Session 3952) */ || (e.grounded && !e.adrift)); void near; void GRAB;
    Grip.off = false; for (const f of ['ship', 'sea', 'dive', 'fog:away', 'fog:axe']) G.S.w.flags[f] = undefined; G.S.w.taken['chest:sea-fog-last'] = undefined; G.run(2, 1 / 30); G.jump('warden'); G.run(4, 1 / 30); o.gone = !G.diving && !G.fogHeld /* (and her ropes do not hold a ship that is elsewhere) */; return o;
  });
  t.check('the crews in the fog take hold with empty hands: warned of, broken by a blow, shaken off in one to two seconds at any frame rate, let go when he who holds is gone; else the rail, the deep with no save in it, and drowned; the power throws them all off; and they climb out of the water, or are knocked back in', hands.bare && hands.warn.every((w) => w > 0.4 && w < 1) && hands.free.every((q) => q >= 1 && q <= 2) && Math.abs(hands.free[0] - hands.free[1]) < 0.25 && hands.loose && hands.broken && hands.dead && hands.under && hands.unsaved && hands.drowned > 14 && hands.drowned < 40 && hands.deep && hands.after && hands.three === 3 && hands.up < 5 && hands.shaken && hands.climbs && (hands.back === 'drop' || hands.back === 'sink') && hands.aboard && hands.gone, JSON.stringify(hands));

  /* and before they come, they stare (Session 3952; world/fogstare.js): one after another and never where the eye is, nobody moving, for fifteen seconds to thirty, and then all of them; a hand on one, and the nearest come and the rest look on.
     On every ship the haul goes the whole way over what stands there without a catch (world/fogcrawl.js); and in the water they come up round you, near and not on you, to a number and no more */
  const stare = await page.evaluate(async () => {
    const { Grip, sides } = await import('/src/world/foggrab.js'), { unseen, STARE } = await import('/src/world/fogstare.js'), { mine } = await import('/src/world/fogcrew.js'), p = G.player, T = G.fog.tie, v = () => p.pos.clone(), o = { seen: 0, moved: 0, wrong: [], hauls: 0 }, on = (f) => f.on.deck.local(f.pos, v());
    G.jump('sea-fog-stare'); Grip.off = true; G.run(2, 1 / 30); const at = new Map(); let k = 0; for (; k < 30 * 40 && T.gaze.on; k++) { G.cam.yaw += 0.04 * Math.sin(k / 50); G.run(1, 1 / 30); if (!T.gaze.on) break; for (const f of T.men) { const q = on(f), a = at.get(f.id); if (!a) { at.set(f.id, q); if (!unseen(f.pos.x, f.pos.y, f.pos.z, 0)) o.seen++; } else if (a.distanceTo(q) > 0.02 || f.hands !== 'stare') o.moved++; } } o.secs = +(k / 30).toFixed(1); o.men = at.size; G.run(30, 1 / 30); o.go = T.men.every((f) => f.hands !== 'stare');
    G.jump('sea-fog-stare'); G.run(240, 1 / 30); const f = T.men.filter((q) => !q.cling).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; f.hp -= 1; G.run(2, 1 / 30); o.woke = f.hands !== 'stare'; o.rest = T.gaze.on && T.men.filter((q) => q.hands === 'stare').length > 2 && T.men.filter((q) => q.hands !== 'stare').length <= STARE.few + 1;
    /* over the rail, from two places on each of them */
    T.gaze.end(); T.clear(); T.riseT = 1e9; Grip.off = false; const P0 = mine(G.sail.ship); for (const [id, P] of [...G.fog.ships.map((q) => { T.stands('fog:none:' + q.row.id, { q, kind: 'plank', x: 0, y: 1, z: 0 }); return [q.row.id, q.P]; }), ['mine', P0]]) { const W = P.deck.way; W.work(9999); T.clear(); for (const u of [0.3, 0.7]) { let i = Math.floor(W.X.length * u); while (W.Y[i] < 0.5 && i < W.X.length - 1) i++; p.mode = 'move'; p.down = null; p.act = null; p.hp = p.hpMax = 1e5; P.deck.world(W.X[i], W.Y[i], W.Z[i], p.pos); p.vel.set(0, 0, 0); p.grounded = true; G.run(2, 1 / 30); if (!sides(P, p.pos).length) { o.wrong.push(id + ' no rail'); continue; }
      const m = T.join(G.foes.find((q) => q.id === 'x') || (T.phase = 'on', T.rise(P, p.pos, 'fog:over:' + id + u))); m.hands = ''; m.pos.copy(p.pos); m.pos.x += 0.6; m.on = P; Grip.next = 0; p.upT = -9; p.wet = 0; o.hauls++; if (!Grip.lay(m, p)) { o.wrong.push(id + ' no hold'); continue; } let n = 0, slow = 0, l = v(); for (; n < 900 && Grip.at === 'deck'; n++) { G.run(1, 1 / 30); if (n > 36 && Grip.at === 'deck' && l.distanceTo(p.pos) < 0.012) slow++; l = v(); } for (let j = 0; j < 90 && Grip.at === 'over'; j++) G.run(1, 1 / 30); if (Grip.at !== 'water' || slow > 2) o.wrong.push([id, u, Grip.at || 'loose', n, slow].join(' ')); Grip.drop(); if (p.mode === 'dive') { G.diving.hold = null; G.diving.surface(p); } T.clear(); } }
    /* and on to another's deck (Session 3991): they leap a gap and stand on the planks beyond it; go down into your own hold by her door and not through her side; and take you off a net, into the water */
    { T.clear(); T.riseT = 1e9; Grip.off = true; const { hop } = await import('/src/world/fogcrawl.js'), { Zones } = await import('/src/world/collide.js'), man = (P, x, y, z, id) => { const m = P === P0 ? T.rise(P, p.pos, id) : T.stands(id, { q: G.fog.ships.find((e) => e.P === P), kind: 'plank', x, y, z }); m.hands = ''; m.way = null; P.deck.world(x, y, z, m.pos); m.on = P; m.grounded = true; m.rank = 0; m.vel.set(0, 0, 0); return m; }, put = (P, x, y, z) => { p.mode = 'move'; p.down = null; p.act = null; P.deck.world(x, y, z, p.pos); p.vel.set(0, 0, 0); p.grounded = true; }; o.leaps = 0; o.landed = 0;
      for (const [a, b] of [['tub', 'long'], ['long', 'carrack'], ['galley', 'lugger'], ['lighter', 'hulk'], ['tub', 'great']]) { const A = G.fog.ship(a).P, B = G.fog.ship(b).P, W = A.deck.way, X = B.deck.way, q = v(), r = v(); W.work(9999); X.work(9999); let hit = null; for (let i = 0; i < W.X.length && !hit; i += 9) for (let j = 4; j < X.X.length && !hit; j += 41) if (hop(A.deck.world(W.X[i], W.Y[i], W.Z[i], q), B.deck.world(X.X[j], X.Y[j], X.Z[j], r))) hit = [i, j]; if (!hit) continue; T.clear(); put(B, X.X[hit[1]], X.Y[hit[1]], X.Z[hit[1]]); G.run(1, 1 / 30); const m = man(A, W.X[hit[0]], W.Y[hit[0]], W.Z[hit[0]], 'fog:hop:' + a); let n = 0, up = false; for (; n < 150; n++) { G.run(1, 1 / 30); if (m.crk === 'leap' && m.hands === 'crawl') up = true; else if (up) break; } if (!up) continue; o.leaps++; /* as his feet come down: a sixth of a second later he may be off on the next leap, for the tub lies between the long ship and the carrack (Session 4035) */ if (m.pos.y > 0.4 && Math.abs(Zones.sea.groundAt(m.pos.x, m.pos.z, m.pos.y + 0.2 /* (an upper floor answers only feet that are near it) */) - m.pos.y) < 0.3) o.landed++; else o.wrong.push('leap ' + a + ' ' + b); }
      T.clear(); put(P0, 1, -0.8, 2.4); G.run(2, 1 / 30); { const m = man(P0, 1.5, 2.1, -1, 'fog:hold'); let door = false, n = 0; for (; n < 450; n++) { G.run(1, 1 / 30); const l = on(m); if (Math.abs(l.x) < 0.5 && Math.abs(l.z - 5.4) < 0.4 && l.y < 2.3) door = true; if (l.y < -0.3) break; } o.hold = door && n < 450; }
      Grip.off = false; const s = G.fog.ship('tub'), u = s.row.ups[0]; T.clear(); put(s.P, u.x + u.e * 0.8, -1.2, u.z); G.run(2, 1 / 30); man(s.P, u.in - u.e * 1.2, s.d.body.groundAt(u.in, u.z, u.top + 0.3), u.z + 0.5, 'fog:net'); Grip.next = 0; p.upT = -9; const was = Grip.count.off || 0; G.fog.climb({ s, u }); for (let n = 0; n < 300 && Grip.at !== 'water'; n++) G.run(1, 1 / 30); o.net = (Grip.count.off || 0) === was + 1 && Grip.at === 'water' && p.mode === 'dive'; for (let n = 0; n < 90 && Grip.at; n++) { if (n % 5 === 0) G.tap('attack'); G.run(1, 1 / 30); } o.loose = !Grip.at; Grip.drop(); if (p.mode === 'dive') { G.diving.hold = null; G.diving.surface(p); } T.clear(); }
    /* the water */
    G.jump('sea-fog-stare'); Grip.off = true; G.run(30, 1 / 30); p.pos.set(p.pos.x, -0.9, p.pos.z - 9); p.vel.set(0, 0, 0); const met = new Set(); let near = 99, most = 0; for (let i = 0; i < 30 * 100; i++) { G.run(1, 1 / 30); most = Math.max(most, T.alive()); if (i < 1200) for (const q of T.men) if (/^fog:deep:/.test(q.id) && !met.has(q.id)) { met.add(q.id); near = Math.min(near, q.pos.distanceTo(p.pos)); } if (i === 1199) o.deep = met.size; } o.near = +near.toFixed(1); o.most = most; o.cap = STARE.most;
    Grip.off = false; for (const f2 of ['ship', 'sea', 'dive', 'fog:away', 'fog:axe']) G.S.w.flags[f2] = undefined; G.S.w.taken['chest:sea-fog-last'] = undefined; G.run(2, 1 / 30); G.jump('warden'); G.run(4, 1 / 30); return o;
  });
  t.check('the crews in the fog stare before they come: one after another where the eye is not, none of them moving, for fifteen to thirty seconds, then all; struck, the nearest come alone; they take you over the rail of all twelve ships without a catch; they leap from deck to deck and come down on it, go into your hold by its door, and take you off a net; and in the water they come up near you, not on you, to a number and no more', !stare.seen && !stare.moved && stare.secs >= 14 && stare.secs <= 30 && stare.men > 8 && stare.go && stare.woke && stare.rest && stare.hauls === 24 && !stare.wrong.length && stare.leaps > 1 && stare.landed === stare.leaps && stare.hold && stare.net && stare.loose && stare.deep > 9 && stare.near >= 3 && stare.most <= stare.cap + 4 /* (those of the lines are over the count) */, JSON.stringify(stare));

  /* the last rope off her calls no more of them and takes none away (Session 4075; world/fogcast.js): those aboard come on and take you from the wheel, those beside you leap, none goes while you see him or in the moment, and it is over when nobody is left aboard. And one in the water is not carried along by her */
  const cast = await page.evaluate(async () => {
    const { Grip } = await import('/src/world/foggrab.js'), { away } = await import('/src/world/fogcast.js'), p = G.player, T = G.fog.tie, s = G.sail, D = s.ship.deck, o = { seen: 0, late: 0, held: 0, leaps: 0 }; G.jump('sea-fog-castoff'); const F = G.S.w.flags; G.run(20, 1 / 30); o.ask = G.prompt && G.prompt.label; o.aboard = T.men.filter((f) => f.on.id === 'mine').length;
    for (const l of T.lines) if (l.st === 'on') T.cut(l); G.run(1, 1 / 30); const met = new Set(T.men.map((f) => f.id)); o.left = T.men.filter((f) => f.on.id === 'mine').length; p.mode = 'move'; p.act = null; D.world(0, 4.35, 9.1, p.pos); p.vel.set(0, 0, 0); G.run(2, 1 / 30); s.take(); let at = false, i = 0;
    for (; i < 30 * 70 && !F['fog:away']; i++) { p.hp = p.hpMax; s.set = 2; if (Grip.at && !at) o.held++; at = !!Grip.at; if (at && i % 5 === 0) G.tap('attack'); if (!at && !s.helm && p.mode === 'move' && p.deck === D && !p.act && !T.boarders().some((f) => f.pos.distanceTo(p.pos) < 6)) { D.world(0, 4.35, 9.1, p.pos); s.take(); }
      if (!at && i % 23 === 0) { const f = T.boarders().find((q) => q.hands !== 'hold' && q.hands !== 'crawl' && q.pos.distanceTo(p.pos) < 3); if (f && o.held) { f.hp = 0; f.dead = true; } }
      const was = T.men.slice(), hid = was.map((f) => f.dead || away(f)); G.run(1, 1 / 30); if (!F['fog:away']) was.forEach((f, k) => { if (!T.men.includes(f) && !hid[k] && !away(f) && !(f.lost > 5)) o.seen++; }); for (const f of T.men) { if (!met.has(f.id)) { met.add(f.id); o.late++; } if (f.crk === 'leap' && f.to && f.to.P.deck === D && !f.lp) { f.lp = 1; o.leaps++; } } }
    o.over = !!F['fog:away']; o.secs = Math.round(i / 30); o.phase = T.phase; G.run(600, 1 / 30); o.gone = !T.men.length; for (const f2 of ['ship', 'sea', 'dive', 'fog:away', 'fog:axe', 'fog:off']) F[f2] = undefined; G.S.w.taken['chest:sea-fog-last'] = undefined; G.run(2, 1 / 30); G.jump('warden'); G.run(4, 1 / 30); return o;
  });
  t.check('casting off with the crews aboard: nobody more is called and nobody is taken away in sight; they leap after you and take you from the wheel; and it is over when none is left aboard', cast.ask === 'Cut the line' && cast.aboard === 3 && cast.left === 3 && !cast.late && !cast.seen && cast.held > 0 && cast.leaps > 0 && cast.over && cast.secs > 8 && !cast.phase && cast.gone, JSON.stringify(cast));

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
    const was = G.noDraw; G.noDraw = true; const { restNow } = await import('/src/game/play.js'), { S } = await import('/src/game/state.js'), { berthAt, Gangway } = await import('/src/world/gangway.js'), { across } = await import('/tools/plankway.js'), c = G.crossing, W = (n) => G.run(n, 1 / 30), out = {}, off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const go = (f) => { G.hold('forward', true); for (let i = 0; i < 200; i++) { const [x, z] = f(), p = G.player, dx = x - p.pos.x, dz = z - p.pos.z; if (Math.hypot(dx, dz) < 0.35) break; G.cam.yaw = Math.atan2(-dx, -dz); W(1); } G.hold('forward', false); W(4); };
    const walk = (e = -1) => { const s = G.sail, D = s.ship.deck, v = new THREE.Vector3(), on = (x, z) => () => { const q = D.world(x, 2.1, z, v); return [q.x, q.z]; }, foot = Gangway.d.world(0, 0, Gangway.len - 0.3).clone(), ashore = [G.player.pos.x, G.player.pos.z], clear = !across(Gangway.d.world(0, 0, Gangway.len).clone(), Gangway.d.world(0, 0, -Gangway.len).clone()).length; let wet = 0; go(() => [foot.x, foot.z]); wet += G.player.wet; go(on(3.4 * e, 0)); go(on(1.6 * e, 0)); const up = G.player.deck === D; go(on(3.4 * e, 0)); go(() => [foot.x, foot.z]); go(() => ashore); return [up, G.player.deck === null, wet + G.player.wet < 0.01, off([G.player.pos.x, G.player.pos.z], ashore) < 0.6].join() + (clear ? '' : ', something in the way'); };
    for (const id of ['redmouth', 'portclare']) { if (id === 'redmouth') G.jump('ship-quay'); else c.skip(id); W(140); const p = G.player, a = c.at(); out[id] = [G.zone, Gangway.at, p.wet, p.deck === null, off(a, berthAt(id)) < 0.1, walk()].join(); }
    restNow(S.w.restAt); W(20); out.stays = off(c.at(), berthAt('portclare')) < 0.1;
    /* nothing has the wheel but you (Session 3943): bow on, too far off, or too fast, nothing is offered and nothing takes her. Close along the quay with her other side to, a press ties her up where she is, a few metres
       at the most from where you put her; a save made there is taken up tied there; and with the wheel hard over as she leaves she touches nothing (Session 3874) */
    { const s = G.sail, p = G.player, q0 = [s.x, s.z, s.yaw], n = Math.sin(q0[2]), k = Math.cos(q0[2]), at = (side, turn, v) => { Gangway.free() /* cast off, as making sail does: else the world has her tied here still */; Gangway.end(); s.x = q0[0] + side * k; s.z = q0[1] - side * n; s.yaw = q0[2] + turn; s.v = v; s.set = 0; s.spin = s.rud = s.off = 0; s.place(true); if (!s.helm) { s.ship.deck.world(0, 2.15, 3, p.pos); p.deck = s.ship.deck; p.deckK = 1; W(6); s.take(); } W(20); const r = Gangway.offer(s); return !!r; };
      const { Save } = await import('/src/game/save.js'), { continueGame } = await import('/src/game/play.js');
      out.none = [at(4, Math.PI + 0.9, 0), at(20, Math.PI, 0), at(4, Math.PI, 4), !!Gangway.at].join(); const yes = at(11, Math.PI + 0.12, 0.1) && at(3.6, Math.PI + 0.18, 0.3), a = c.at(); W(90); const still = !Gangway.at && off(c.at(), a) < 1; const b = c.at(), y = s.yaw; W(2); const near = Gangway.near(s); out.anchor = [near && near.id, near && near.now]; const ask = G.prompt && G.prompt.label; G.tap('interact'); W(120);
      out.anchor.push(Gangway.near(s)); out.drawn = [off(c.at(), b), Math.abs(Math.sin(s.yaw - y)), Gangway.len * 2]; const lay = c.at(); Save.write(); G.run(5, 1 / 30); continueGame(); W(90); out.saved = [Gangway.at, off(c.at(), lay) < 0.2, G.player.wet < 0.1].join(); if (s.helm) s.letGo();
      s.ship.deck.world(0, 2.15, 3, p.pos); p.deck = s.ship.deck; p.deckK = 1; W(6); { const v = new THREE.Vector3(), rz = Gangway.tied.p.rail[2], go2 = (x, z) => go(() => { const w = s.ship.deck.world(x, 2.1, z, v); return [w.x, w.z]; }); go2(1.2, rz); go2(3.4, rz); for (const e of [-0.3, 1.6]) { const f = Gangway.d.world(0, 0, Gangway.len + e).clone(); go(() => [f.x, f.z]); } } out.byhand = [yes, still, ask, Gangway.at, p.deck === null, p.wet, walk(1)].join();
      const said = []; G.on('note', (m) => said.push(m)); s.ship.deck.world(0, 2.15, 3, G.player.pos); G.player.deck = s.ship.deck; G.player.deckK = 1; W(6); s.take(); W(10); G.tap('forward'); W(4); G.tap('forward'); G.hold('left', true); W(330); G.hold('left', false); out.off = !said.some((m) => /touched|struck/.test(m)) && !Gangway.at && s.v > 4; { at(60, Math.PI, 0); const m = Gangway.near(s); out.far = !!m && !m.now; at(140, Math.PI, 0); out.gone = !Gangway.near(s); } s.letGo(); }
    { const q = G.player, d = G.sail.ship.deck; d.world(0, 2.15, 3, q.pos); q.vel.set(0, 0, 0); q.deck = d; q.deckK = 1; W(6); } c.skip('aurenne'); W(140); const far = c.at(); out.aboard = G.player.deck === G.sail.ship.deck && !Gangway.at; restNow('ship'); W(20); out.bed = off(c.at(), far) < 0.5;
    G.jump('sea-fog-first'); W(60); const p = G.player, D = G.sail.ship.deck; out.leap = [25.4, 25.8, 26.2].map((x) => { p.act = null; p.mode = 'move'; p.pos.set(x, 2.2, 17.6); p.vel.set(0, 0, 0); W(6); G.hold('forward', true); for (let i = 0; i < 70; i++) { G.cam.yaw = -Math.PI / 2; if (i === 4) G.tap('jump'); W(1); } G.hold('forward', false); return p.deck === D && p.wet < 0.1; }).join();
    G.noDraw = was; return out;
  });
  t.check('a harbour chosen on the chart is woken in on its quay, with your ship tied up beside it and a plank to walk aboard by and back; one with no quay leaves you aboard; a rest beside her or in her own bed never moves her; nothing steers her but you, and brought close along it she is tied up on a press, where she is and either way about, is found so in a save, and leaves touching nothing; an anchor tells of the place from a hundred metres, says when she may be tied up, and is gone once she is (Session 3987); and one who jumps at her side catches her rail', quay.redmouth === 'vale,redmouth,0,true,true,true,true,true,true' && quay.portclare === 'coast,portclare,0,true,true,true,true,true,true' && quay.stays && quay.none === 'false,false,false,false' && quay.byhand === 'true,true,Tie up,portclare,true,0,true,true,true,true' && quay.drawn[0] < 3.8 && quay.drawn[1] < 0.15 && quay.far && quay.gone && quay.anchor.join() === 'portclare,true,' && quay.saved === 'portclare,true,true' && quay.off && quay.aboard && quay.bed && quay.leap === 'true,true,true', JSON.stringify(quay));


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
    { const D = S.dead; S.rang = -1e9; S.ring(); G.run(1500, 1 / 30); o.lured = D.lure.stood; o.awake = D.lure.holds() && D.gathered(); D.lure.still(); G.run(900, 1 / 30); o.home = !D.lure.on && D.gathered(); }   /* those in the water and those in the streets come to the tower's foot, by their own swimming, and the stone does not sleep for it (Sessions 3919 and 3969) */
    at3(STONE.x + 1.3, STONE.y + 0.05, STONE.z + 0.9); o.stone = G.prompt && G.prompt.label; G.tap('interact'); G.run(20, 1 / 60); o.gift = (G.S.c.moves || []).join(); for (let i = 0; i < 60 && p.rapt; i++) G.run(10, 1 / 60);   /* (its moment holds him) */ s.set = 0; s.v = 0; (await import('/src/world/gangway.js')).Gangway.free(); put(T.CAMP.u - T.CAMP.ledge + 1.6, T.CAMP.v, T.CAMP.quay); [s.x, s.z] = T.at(T.CAMP.u - T.CAMP.ledge - 7.4, T.CAMP.v + 1); s.v = 0; G.run(20, 1 / 60); o.tie = G.prompt && G.prompt.label; G.tap('interact'); G.run(60, 1 / 30); o.held = S.tied;
    G.jump('sea-town-square'); G.run(5, 1 / 30); for (const w of [[52, -1, -10.5], [59.2, -4.6, -13], [59.2, -8, -13.2], [61.2, -10.9, -13.4], [61.8, -11.4, -10.2, false, 2]]) if (!go(...w)) break; const b = G.diving.breath; G.run(60, 1 / 60); o.air = b < 25 && G.diving.breath > b + 3 && p.mode === 'move'; go(61.6, -12.7, -11.8); go(60.4, -12.75, -10.86); go(59.4, -12.6, -10.55); go(59.4, -10.4, -10.55); o.dry = p.grounded && p.pos.y - T.AIR.level;
    go(59.4, -12.6, -10.55); go(60.5, -12.75, -10.86); go(62.2, -12, -12.1); G.cam.pitch = 1; G.tap('walk'); G.run(20, 1 / 60); o.down = p.mode; for (const f of ['ship', 'sea', 'dive']) G.S.w.flags[f] = undefined; G.run(2, 1 / 30); return o;
  });
  t.check('the drowned town: its tower is climbed out of the sea with no power, unhurt; its bell is answered, and the dead of the town swim to the tower for it; the ship is tied up by hand at Orla’s rock; the stone at the top gives skating; and the dry room under the sea gives breath, a floor and a way back down', !town.stuck.length && town.high > 25 && town.hurt <= 0 && town.tied && town.ask === 'Ring the bell' && town.rings > 3 && town.lured >= 8 && town.awake && town.home && town.stone === 'Touch the stone' && town.gift === 'uisce:sprint' && town.tie === 'Tie up the ship' && town.held && town.air && town.dry > 0 && town.down === 'dive', JSON.stringify(town));

  /* its long rope (Session 4066): taken by hand off the stage at its top, slid down to the sea, climbed again and stepped off on the stage, all with no dark; the dead in the water do not reach one who has climbed
     off them; the push that climbed it does not walk him off again; and one who lets go high up lands in deep water unhurt */
  const line = await page.evaluate(async () => {
    const was = G.noDraw; G.noDraw = true; G.jump('sea-town-rope'); G.run(20, 1 / 60); const p = G.player, C = G.seatown.lines[1], o = { from: p.pos.y, dark: 0 }, run = (n, on = () => true) => { for (let i = 0; i < n && on(); i++) { G.run(1, 1 / 60); if (G.post.final.uniforms.uFade.value > 0.02) o.dark++; } }, rides = () => p.mode === 'ride';
    run(120, () => G.post.final.uniforms.uFade.value > 0.02); o.dark = 0; o.ask = G.prompt && G.prompt.label; G.tap('interact'); run(30); G.hold('back', true); G.hold('sprint', true); run(1200, rides); G.hold('back', false); G.hold('sprint', false); run(60); o.low = p.pos.y; o.again = G.prompt && G.prompt.label; G.seatown.dead.rouse();
    G.tap('interact'); G.hold('forward', true); G.hold('sprint', true); run(1200, () => rides() && p.pos.y < 2.5 || p.pos.y < 0); const up = p.hp; run(3600, rides); run(90); G.hold('forward', false); G.hold('sprint', false); run(20); o.top = p.pos.y; o.hurt = up - p.hp; C.take(C.over); G.hold('back', true); run(150); G.hold('back', false); G.tap('jump'); run(240); o.fell = p.pos.y; o.unhurt = p.hp >= up - 1; o.errs = G.errs.length; G.noDraw = was; return o;
  });
  t.check('the drowned town: its long rope is taken by hand at the top, slid down to the sea and climbed again to the stage, with no dark and out of the reach of the dead; the push that climbed it does not walk one off the edge, and one who lets go near the top falls in deep water unhurt', line.ask === 'Climb down the rope' && line.from > 25 && line.low < 0 && line.again === 'Climb the rope' && line.top > 25 && !line.dark && line.hurt <= 0 && line.fell < 0 && line.unhurt && !line.errs, JSON.stringify(line));

  /* round it, on it and before it (Session 3944): no gap in its rocks takes a hull and some take a swimmer; every roof is walked up out of the sea, and the dead leave one alone who stands
     there; the bell brings the dead of the town to its foot, each of them one that can be locked on to, and none of them after you while it sounds; Orla's bowl is one a day, and her bunk is a place to wake with the ship at the ledge */
  const about = await page.evaluate(async () => {
    const Z = G.Zones.sea, p = G.player, dt = 1 / 30, { count, setFlag } = await import('/src/game/state.js'), { respawn } = await import('/src/game/play.js'), was = G.noDraw, o = {}, at = (u, v) => [u * 0.6 - v * 0.8, u * 0.8 + v * 0.6], run = async (n) => { for (let i = 0; i < n; i++) { G.run(10, dt); await 0; } }; G.noDraw = true;
    G.jump('sea-town-roofs'); G.run(5, dt);
    { const W = 600, H = 480, bad = new Uint8Array(W * H), wide = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [x, z] = at(-90 + i / 2, -105 + j / 2); if (!Z.blocked(x, 0.4, z, 0.1)) continue; for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const q = (j + b) * W + i + a, d = Math.hypot(a, b) / 2; if (q < 0 || q >= W * H || d > 3.6) continue; wide[q] = 1; if (d <= 0.5) bad[q] = 1; } }
      const inside = (B) => { const K = new Uint8Array(W * H), st = [0]; K[0] = 1; while (st.length) { const k = st.pop(), i = k % W; for (const d of [1, -1, W, -W]) { const q = k + d; if (q < 0 || q >= W * H || K[q] || B[q] || Math.abs((q % W) - i) > 1) continue; K[q] = 1; st.push(q); } } return [[30, 0], [60, 85], [-30, 20], [100, -40]].map(([u, v]) => K[Math.round((v + 105) * 2) * W + Math.round((u + 90) * 2)]).join(''); }; o.hull = inside(wide); o.body = inside(bad); }
    const R = G.seaRoofs.ROOFS; o.roofs = R.length; o.off = []; R.forEach((r, i) => { let best = 9; for (const e of [-1, 1]) for (const a of [0, -0.45, 0.45]) { if (best < 0.7) break; const S = r.at(a * r.ha, e * (r.hb + 1.1)), T = r.at(a * r.ha, 0); if (Z.blocked(S[0], -0.6, S[2], 0.4)) continue; p.pos.set(S[0], -1.25, S[2]); p.vel.set(0, 0, 0); G.run(5, dt); G.cam.yaw = Math.atan2(S[0] - T[0], S[2] - T[2]); G.hold('forward', true); for (let k = 0; k < 160 && Math.hypot(p.pos.x - T[0], p.pos.z - T[2]) > 0.4; k++) G.run(1, dt); G.hold('forward', false); G.run(10, dt); if (p.grounded && !(p.wet > 0.1)) best = Math.min(best, r.ridge - p.pos.y); } if (best > 0.7) o.off.push(i); });
    { const r = R[0], T = r.at(0, 0.2); setFlag('town:up'); p.pos.set(T[0], T[1] + 0.05, T[2]); p.vel.set(0, 0, 0); const hp = (p.hp = p.hpMax); G.run(900, dt); o.up = G.seatown.dead.up; o.hurt = hp - p.hp; }
    { const f = G.seaRoofs.Roofs.at[0]; p.pos.set(f[0], f[1] + 0.6, f[2] + 0.5); G.run(3, dt); o.found = G.seaRoofs.Roofs.bits[0].b.visible; }
    G.jump('sea-town-bell'); G.run(200, dt); G.tap('interact'); G.run(1200, dt); const D = G.seatown.dead; o.all = D.list.length; o.stood = D.lure.stood; o.real = D.list.filter((b) => b.up > 0.5 && b.foe && G.foes.includes(b.foe)).length; { const y = p.pos.y; G.hold('forward', true); G.run(90, dt); G.hold('forward', false); o.edge = +(y - p.pos.y).toFixed(1); }
    G.jump('orla-chair'); G.run(5, dt); const N = G.sitters.talk('orla').nodes, had = count('orla_soup'); N.back[2](); N.back[2](); o.bowl = count('orla_soup') - had; G.S.w.day++; N.back[2](); o.next = count('orla_soup') - had; N.climb[2](); N.climb[1].find((q) => q[3])[3](); await run(20); o.lies = p.mode; o.rests = G.S.w.restAt;
    p.mode = 'move'; G.crossing.leap(900, 900); await run(2); respawn(); await run(30); const s = G.sail; o.wakes = G.prompt && G.prompt.label; o.ship = Math.round(Math.hypot(s.x - p.pos.x, s.z - p.pos.z)); G.noDraw = was; return o;
  });
  t.check('the drowned town: no ship gets in through its rocks and a swimmer does; every roof is climbed out of the water, and the dead do not touch one who stands on it; the bell brings eight or more of the dead to the tower, every one an enemy to be fought, and nobody walks off it; Orla’s soup is one bowl a day, and one who slept in her bunk wakes by it with the ship at her rock', about.hull === '0000' && about.body === '1111' && about.roofs > 20 && !about.off.length && about.up && about.hurt <= 0 && about.found && about.all <= 14 && about.stood >= 8 && about.real >= about.stood && about.edge < 0.5 && about.bowl === 1 && about.next === 2 && about.lies === 'rest' && about.rests === 'sea-orla' && about.wakes === 'Sleep' && about.ship < 30, JSON.stringify(about));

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

  /* boarding (Session 3938; Michael, 28 Dec 2026: "they were teleporting around", "stuck in their little slivers of the boat"): from her deck to yours, and home again when they are
     beaten, nobody goes further in a step than a man can, against the deck he is on; a knee-high bench stops nobody; and from anywhere on either deck there is a way to anywhere else */
  const over = await page.evaluate(() => {
    G.noDraw = true; G.jump('sea-raid-deck'); G.run(3, 1 / 30); const R = G.raid, p = G.player, o = { fast: 0, came: 0, gap: 0 }, last = new Map(), F = 45, sides = new Set();
    const run = (secs, end) => { for (let i = 0; i < secs * F && !(end && end()); i++) { p.hp = p.hpMax; G.step(1 / F); for (const f of R.men) { if (f.gone || f.dead || !f.deck) { last.delete(f); continue; } const l = f.deck.local(f.pos, f.pos.clone()), q = last.get(f); last.set(f, { D: f.deck, l }); if (!q || q.D !== f.deck || f.act || f.mode !== 'move') continue; const v = Math.hypot(l.x - q.l.x, Math.max(0, l.y - q.l.y), l.z - q.l.z) * F; if (v > o.fast) { o.fast = +v.toFixed(2); o.who = [f.id, f.cross ? f.cross.at : 'walk', i / F, l.x, l.y, l.z].map((e) => (typeof e === 'number' ? +e.toFixed(1) : e)).join(' '); } } } };
    const aboard = (S) => R.men.filter((f) => !f.dead && !f.gone && f.on === S && !f.cross), near = (S) => aboard(S).filter((f) => f.dist(p) < 3.4);
    run(34, () => near(R.mine).length > 2); o.came = near(R.mine).length;
    /* the ways of both decks: every place on the largest of each that is not a thing's top */
    o.lost = [R.mine, R.hers].map((S) => { const W = S.deck.way; while (!W.work(99)); const from = W.node(S === R.mine ? 1.8 : -1.5, S.floor(-5), -6), low = S.floor(0) - 0.1; let n = 0; for (let i = 0; i < W.X.length; i += 23) { if (W.Y[i] < low || W.Y[i] - S.floor(W.Z[i]) > 0.3) continue; const P = W.path(from, i); if (i !== from && (!P || P[P.length - 1] !== i)) n++; } return n; });
    R.give(); run(20, () => !aboard(R.mine).length && !R.men.some((f) => !f.dead && f.cross)); o.left = aboard(R.mine).length; o.home = R.men.filter((f) => !f.dead && f.on === R.hers).length;
    const D = R.hers.deck; D.world(0.4, 0.82, 6.6, p.pos); p.vel.set(0, 0, 0); p.deck = D; p.deckK = 1; p.grounded = true; let z = 0, slow = 99; G.hold('forward', true); for (let i = 0; i < 70; i++) { G.cam.yaw = p.yaw = D.yaw; p.hp = p.hpMax; G.step(1 / F); const l = D.local(p.pos, p.pos.clone()); if (i > 20) slow = Math.min(slow, (z - l.z) * F); z = l.z; } G.hold('forward', false); o.slow = +slow.toFixed(2); o.at = +z.toFixed(1); return o;
  });
  t.check('boarding: three raiders reach you, and nobody goes further in a step than a man can; beaten, they climb home; every place on both decks can be come to; and a bench does not stop you', over.came > 2 && over.fast < 9.5 && over.lost.every((n) => !n) && over.left === 0 && over.slow > 1.5, JSON.stringify(over));

  /* beaten by raiders (Session 3972; Michael, 28 Dec 2026: "will ask you to yield and give up your gold"): yielding costs the third that was named and the trade goods, nothing else, and you are at
     your own wheel, let be for a week; and a no gets you up with health for one blow, and the next one kills */
  const beaten = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), S = G.S, p = G.player, o = {}, run = (secs, end) => { for (let i = 0; i < secs * 30 && !(end && end()); i++) G.step(1 / 30); }, pick = (n) => { Talk.pick(n); run(0.3); };
    G.noDraw = true; G.jump('raid-yield'); const kept = S.c.inv.filter((q) => !['spice', 'wine'].includes(q[0])).length; run(12, () => Talk.id); o.who = Talk.id; o.gold = S.c.gold; pick(0); pick(0); run(20, () => G.raid.phase === 'away'); run(2);
    o.left = S.c.gold; o.goods = S.c.inv.some((q) => ['spice', 'wine'].includes(q[0])); o.kept = S.c.inv.length === kept; o.helm = G.sail.helm; o.free = !p.rapt && !p.dead; o.spared = G.raid.spared();
    G.jump('raid-refuse'); run(8, () => G.raid.refused); run(1); o.hp = p.hp; o.stands = p.mode === 'move' && !p.rapt; run(30, () => p.dead); o.dead = p.dead; 
    /* who leads them is of the ship and the day (Session 4001); the quiet one kills; and raiders who have given up take up their axes when one of them is struck, for good, and not for a blow begun before */
    const { captainOf } = await import('/src/world/raidcaptains.js'), who = (d) => captainOf({ id: 'raider:' + d }, d).id, all = new Set(Array.from({ length: 60 }, (_, d) => who(d))); o.five = all.size === 5 && who(7) === who(7);
    G.jump('raid-quiet'); run(12, () => Talk.id); pick(2); run(8, () => p.dead); o.quiet = p.dead;
    const strike = (wait) => { G.jump('raid-surrender'); run(6, () => G.raid.phase === 'yield'); run(wait); const f = G.raid.alive().sort((a, b) => a.dist(p) - b.dist(p))[0]; p.pos.set(f.pos.x - Math.sin(f.yaw) * 1.3, f.pos.y, f.pos.z - Math.cos(f.yaw) * 1.3); p.yaw = G.cam.yaw = f.yaw + Math.PI; p.vel.set(0, 0, 0); G.tap('attack'); run(0.1); if (!wait) G.raid.gaveT = G.t; run(1.1); return f.hp < f.hpMax && G.raid.broken && G.raid.phase === 'lashed' && G.raid.alive().every((e) => e.team === 'foe'); };
    o.early = strike(0); o.struck = strike(2); return o;
  });
  t.check('beaten by raiders at sea: yielding costs a third of the coin and the trade goods and nothing else, and you wake at your own wheel; refusing gets you up with one blow left in you, and that blow kills; the captain is the same after a reload; and raiders with their hands up fight again if one is struck', beaten.who === 'raid:captain' && beaten.gold === 240 && beaten.left === 160 && !beaten.goods && beaten.kept && beaten.helm && beaten.free && beaten.spared && beaten.hp > 0 && beaten.hp < 8 && beaten.stands && beaten.dead && beaten.five && beaten.quiet && !beaten.early && beaten.struck, JSON.stringify(beaten));

  /* the island that breathes (Session 3854): what is gathered on it is had by one who is off it in time, and only the magic sprint is; the sea takes that and nothing else from one who
     runs from the very first sign; nobody is hurt or turned; it is gone for the day; and tomorrow it lies somewhere else */
  const isle = await page.evaluate(async () => {
    G.noDraw = true; const L = await import('/src/world/seaisle.js'), I = G.isle, p = G.player, o = {}, bag = () => ['ebb_rose', 'saltlamp', 'yarrow'].map((k) => (G.S.c.inv.find((q) => q[0] === k) || [0, 0])[1]).join();
    const race = (id, first) => { G.jump(id); G.run(5, 1 / 30); const q = L.PLANTS.find((r) => r.x === 13), r = { had: bag() }; I.clock = 1e9; p.pos.copy(I.deck.world(q.x, q.y + 0.1, q.z + 0.6, p.pos.clone())); p.vel.set(0, 0, 0); G.run(70, 1 / 30); r.ask = G.prompt && G.prompt.label; G.tap('interact'); G.run(5, 1 / 30); r.hand = I.hand.length; r.not = bag() === r.had; const hp = p.hp; I.clock = -30; I.phase = 0; let on = true;
      for (let i = 0; i < 60 * 30 && !(I.state === 'gone' && I.t > 1); i++) { if ((first ? I.state === 'warn' && I.t > 2.5 : I.state === 'going' && I.t > 1) || !on) { on = false; const a = I.deck.world(0, 0, -260, p.pos.clone()), l = I.deck.local(p.pos, p.pos.clone()), y = G.cam.yaw = Math.atan2(-(a.x - p.pos.x), -(a.z - p.pos.z)); G.hold('forward', true); G.hold('sprint', true); if (l.z < -201 && p.grounded) G.tap('jump'); G.step(1 / 30); r.turned = Math.max(r.turned || 0, Math.abs(G.cam.yaw - y)); } else G.step(1 / 30); }
      G.hold('forward', false); G.hold('sprint', false); r.has = bag(); r.hurt = hp - p.hp; r.gone = G.S.w.taken['sea:isle'] === (G.S.w.day || 1) && I.state === 'gone'; return r; };
    o.swift = race('sea-island-dive', false); o.foot = race('sea-island-dive-plain', true); /* and a ship: sailed straight at the low end she is stopped well short of the shore and nobody is hurt; bow on to the strand by the high end she grounds and is taken by nobody, and laid along it she is tied up on a press, with a plank out (Sessions 3918 and 3943) */
    { const s = G.sail, { Gangway } = await import('/src/world/gangway.js'), at = (id, x, z, tx, tz, v, set, secs) => { G.jump(id); G.run(4, 1 / 30); if (!s.helm) s.take(); I.clock = 1e9; const w = I.deck.world(x, 0, z, p.pos.clone()); s.x = w.x; s.z = w.z; s.yaw = I.yaw + Math.atan2(x - tx, z - tz); s.v = v; s.set = set; s.spin = s.rud = 0; s.place(true); p.pos.copy(s.ship.deck.world(0, 4.3, 9.1, p.pos.clone())); let m = 1e9; for (let i = 0; i < secs * 30 && !Gangway.at; i++) { G.step(1 / 30); const l = I.deck.local(s.ship.deck.world(0, 0, -14, p.pos.clone()), p.pos.clone()); m = Math.min(m, L.outside(l.x, l.z)); } return { off: +m.toFixed(1), tied: Gangway.at, sails: s.set, hurt: p.hpMax - p.hp, aboard: p.deck === s.ship.deck }; };
      o.low = at('sea-island', 30, 330, 0, 180, 12, 2, 25); o.bow = at('sea-island', 80, -146, 45, -148, 3, 0, 20); at('sea-island', 60, -148, 59, -168, 0.5, 0, 3); o.ask = G.prompt && G.prompt.label; G.tap('interact'); G.run(120, 1 / 30); o.strand = { tied: Gangway.at, hurt: p.hpMax - p.hp }; }
    o.near = 1e9; for (let d = 2; d < 40; d++) { const a = L.placeOf(d - 1, 7, I.open), b = L.placeOf(d, 7, I.open); o.near = Math.min(o.near, a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0); } G.S.w.flags.ship = undefined; G.S.w.flags.sea = undefined; return o;
  });
  { const a = isle.swift, b = isle.foot; t.check('the island that breathes: what is gathered on it is kept by the magic sprint and lost, alone and without hurt, by one who runs at the first sign; it is gone for the day and lies half a mile off tomorrow', [a, b].every((r) => r.ask === 'Gather the ebb-rose' && r.hand === 1 && r.not && r.hurt <= 0 && r.turned < 1e-6 && r.gone) && a.has !== a.had && b.has === b.had && isle.near >= 900, JSON.stringify(isle)); }
  t.check('the island that breathes has one landing: a ship is stopped twelve metres and more off its low end, unhurt and with her sails in, tied up on a press when she is laid along the strand by its high end, and never by herself', !isle.bow.tied && isle.ask === 'Tie up' && isle.low.off > 12 && !isle.low.tied && !isle.low.sails && isle.low.hurt <= 0 && isle.low.aboard && isle.strand.tied === 'isle' && isle.strand.hurt <= 0, JSON.stringify([isle.low, isle.bow, isle.ask, isle.strand]));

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

  /* a trader alongside (Session 3910): her plank bears you over and back, she stays while you are aboard and is nowhere in a save, her master talks, and sells; no thing she gives more for sells at a profit but the goods of game/wares.js, so many of each; and your own sail sends her off (Sessions 3910 and 3937) */
  const market = await page.evaluate(async () => {
    G.noDraw = true; await G.jump('sea-market'); for (let i = 0; i < 200 && !(G.seamarket && G.seamarket.d); i++) { G.run(3, 1 / 30); await new Promise((r) => setTimeout(r, 50)); } const M = G.seamarket, p = G.player, o = {}, v = p.pos.clone(); if (!M.d) return { none: M && M.st };
    const T = (await import('/src/game/seatrader.js')).Trader, P = await import('/src/game/state.js'), b = M.q.b, g = M.gate(b), walk = (x, z, d = b.deck) => { for (let i = 0; i < 400; i++) { d.world(x, 0, z, v); G.cam.yaw = Math.atan2(-(v.x - p.pos.x), -(v.z - p.pos.z)); if (Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 0.35) break; G.hold('forward', true); G.step(1 / 30); } G.hold('forward', false); G.run(8, 1 / 30); };
    walk(-M.side * M.end * g.x * 0.5, g.z); o.aboard = p.deck === b.deck; walk(b.master.x + 0.9, b.master.z - 0.3); G.run(1800, 1 / 30); o.stays = M.st === 'moored' && p.deck === b.deck; o.sells = G.prompt && G.prompt.label; o.save = (G.crossing.aboard() || []).length; const h = T.stock(M.q); o.hold = h.sells.length; const Ws = await import('/src/game/wares.js'), SH = (await import('/src/game/quests.js')).SHOPS; o.loop = Object.keys(P.ITEMS).filter((k) => !Ws.WARES[k] && T.gives(k) > P.price(k, true) && T.gives(k) >= P.ITEMS[k].value * 1.05);
    G.tap('interact'); G.run(4, 1 / 30); const Tk = (await import('/src/game/quests.js')).Talk; o.talk = Tk.view && Tk.view.options.length; Tk.close(); G.run(60, 1 / 30);
    /* the goods: bought anywhere and sold where they are wanted they pay, less each time and only so many; and no town that wants one sells it */
    o.goods = []; const town = (q) => (/^(raft|coast|court|port|south)-/.test(q) ? 'coast' : q.split('-')[0]); for (const k in Ws.WARES) { if (!/^(misc|food)$/.test(P.ITEMS[k].type)) o.goods.push(k + ' is no goods'); for (const s of [...Ws.WARES[k].shops, ...Ws.WARES[k].sea.map((q) => 'sea:' + q)]) { const L = []; for (let i = 0; i < Ws.WANT.most; i++) { L.push(Ws.fetches(s, k)); Ws.sold(s, k); } if (!(L[0] > P.price(k) * 1.4 && L[0] <= P.price(k) * 2 && L.every((v, i) => v >= P.price(k) && (!i || v <= L[i - 1])) && !Ws.fetches(s, k))) o.goods.push(k + ' ' + s + ' ' + L); if (!s.startsWith('sea:')) { if (!SH[s]) o.goods.push('no shop ' + s); for (const q in SH) if (town(q) === town(s) && SH[q].includes(k)) o.goods.push(k + ' is sold at ' + q); } } } P.S.w.trade = {};
    walk(-M.side * M.end * g.x * 0.5, g.z); walk(M.side * 1.2, 0, G.sail.ship.deck); o.back = p.deck === G.sail.ship.deck; G.sail.set = 1; G.run(30, 1 / 30); o.off = !M.d && !G.tradeHeld; G.sail.set = 0;
    /* nothing drawn stands in the way over the plank: either people's ship, on either side of you, lying either way about (his note, 28 Dec 2026: it went through the rope) */
    const { across } = await import('/tools/plankway.js'), SS = G.seaships; o.rope = []; for (const people of ['aurenne', 'gate']) for (const side of [1, -1]) for (const yaw of [0, Math.PI]) { SS.clear(); const q = SS.put('trader', side * 11, 0, { yaw, v: 0, way: 'north', state: 'heave', people }); SS.draw(0); M.now(q); G.run(10, 1 / 30); const h = M.len, a = M.d.world(0, 0, h - 0.06, v.clone()), z = M.d.world(0, 0, 0.06 - h, v.clone()), hit = across(a, z); if (hit.length) o.rope.push([people, side, yaw > 0, ...hit].join(' ')); }
    /* and up her side out of the water: a guest on a trader, who takes in her sails; put back over the side of a raider, unhurt */
    o.swim = []; for (const id of ['trader:gate', 'raider:mark']) { const [kind, people] = id.split(':'); SS.clear(); const q = SS.put(kind, 46, 0, { yaw: 0, v: 0, way: kind === 'raider' ? 'prowl0' : 'north', state: kind === 'raider' ? 'show' : 'heave', people }); q.lies = true; SS.draw(0); const w = q.b.lines.find((l) => l.kind === 'aboard' && l.a[0] < 0), hp = p.hp; q.b.deck.world(w.a[0] - 4, 0, w.a[2], p.pos); p.pos.y = -1.1; p.vel.set(0, 0, 0); p.deck = null; p.deckK = 0; G.run(6, 1 / 30); let up = 0; for (let i = 0; i < 160 && !up; i++) { q.b.deck.world(w.a[0], 0, w.a[2], v); G.cam.yaw = Math.atan2(-(v.x - p.pos.x), -(v.z - p.pos.z)); G.hold('forward', true); G.step(1 / 30); up = p.mode === 'mantle'; } G.hold('forward', false); for (let i = 0; i < 420 && p.mode === 'mantle'; i++) G.run(1, 1 / 30); /* (as long as the climb is: Session 3955) */ G.run(20, 1 / 30); const on = p.deck === q.b.deck; G.run(210, 1 / 30); o.swim.push(on + ' ' + (p.deck === q.b.deck ? 'stays' : p.wet > 0.8 ? 'wet' : 'lost') + ' ' + (p.hp - hp)); }
    SS.clear(); return o;
  });
  t.check('a trader alongside: her plank bears you over and back, she stays while you are aboard, a save made there puts you on your own deck, her master talks and sells, nothing but the few goods wanted somewhere sells at a profit, those only so many times, and your own sail draws the plank in; no rope stands in the plank’s way; and one can climb a ship out of the water, to stay on a trader and be thrown off a raider', market.aboard && market.back && market.stays && market.sells === 'Talk to the master' && market.talk === 4 && !market.goods.length && !market.rope.length && market.swim.join() === 'true stays 0,true wet 0' && market.save === 4 && market.hold > 6 && !market.loop.length && market.off, JSON.stringify(market));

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
    const dead = []; for (const id in G.sitters.PEOPLE) { const t = G.sitters.PEOPLE[id]; for (const n in t.nodes) { const o = t.nodes[n][1]; if (!o.length || (!o.some((q, i) => { const W = t.words.nodes[n].opts.map((r) => r[2]), w = W[i]; return !w || (w.startsWith('you have not ') && W.includes(w.replace('you have not ', 'you have '))) || (w.includes(' is not ') && W.includes(w.replace(' is not ', ' is '))) /* (or two, of which one always holds) */; }) && n !== 'still')) dead.push(id + ':' + n); for (const q of o) if (q[1] && typeof q[1] !== 'function' && !t.nodes[q[1]]) dead.push(id + ':' + n + '>' + q[1]); } }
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
  /* the great book is one one turns the pages of (Sessions 3922 and 3951; ui/openbook.js): it opens at its title and turns to its last page and no further, Bartle is asked of the torn page only by one who has seen it, it is had in plain letters, and shut, gives his talk back; and a book out of the pack opens in its writer's hand */
  const reg = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), { startTalk } = await import('/src/game/play.js'), { ITEMS } = await import('/src/game/state.js'), was = G.noDraw, e0 = G.errs.length, out = [], P = G.Panels, key = (code) => { for (const w of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(w, { code })); } /* (and up again, or the player walks left through every check after this one) */, at = () => P.current + ' ' + (P.written && P.written.i); G.noDraw = true;
    G.jump('ironhaven-register'); G.run(60, 1 / 30); out.push(G.prompt && G.prompt.label); G.tap('interact'); G.run(4, 1 / 30); out.push(at()); const { sat } = await import('/src/game/sitters.js'); out.push(!!sat('bartle:torn')); for (let i = 0; i < 9; i++) key('ArrowRight'); out.push(at(), !!sat('bartle:torn')); const plain = P.settings.plain; key('Enter'); out.push(P.written.plain !== plain); key('Enter'); out.push(P.written.plain === plain); P.close();
    startTalk('bartle', G.folk.find((f) => f.id === 'bartle')); Talk.go('book'); G.run(4, 1 / 30); const i = Talk.view.options.findIndex((o) => o.includes('You read it')); Talk.pick(i); G.run(12, 1 / 30); out.push(at()); P.close(); G.run(12, 1 / 30); out.push(Talk.nid, Talk.view.options.some((o) => o.includes('torn out'))); Talk.close(); P.open('book', ITEMS.book_oswin); out.push(P.written.name === ITEMS.book_oswin.name); P.close();
    G.noDraw = was; return { out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('the great book opens at its title and turns to its last page, in plain letters too, and Bartle is asked of the torn page once it is seen', reg.out === 'Read the great book book 0 false book 6 true true true book 0 read true true' && !reg.errs.length, JSON.stringify(reg));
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
  /* the stranger at the Wind gate's seal (Session 3932; game/varek-gate-words.js): his words are the page's to the letter, starts and answers and where each leads */
  const strange = {}; for (const [id, file] of [['gaoth', 'gate'], ['uisce', 'gate-water'], ['cloch', 'gate-stone']]) strange[id] = await page.evaluate(async ([id, file]) => { const d = await (await fetch(`/docs/story/talk/draft-varek-${file}.json`)).json(), W = G.sitters.PEOPLE['stranger-' + id].words, off = [], w = (s) => (s === 'New' ? '' : s || ''), say = (v) => (v || []).map((q) => (Array.isArray(q) ? q : [w(q.when), q.text]).join('=')).join('|'), n = Object.keys(d.nodes);
    for (const k of new Set([...n, ...Object.keys(W.nodes)])) { const a = d.nodes[k], b = W.nodes[k]; if (!a || !b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => [o.label, o.to || '', w(o.when)].join('>')).join('|') !== b.opts.map((o) => [o[0], o[1] || '', w(o[2])].join('>')).join('|')) off.push(k); } if (d.starts.map((s) => s.when + '>' + s.to).join('|') !== W.starts.map((s) => s.join('>')).join('|')) off.push('starts'); return { n: n.length, off }; }, [id, file]);
  t.check('the stranger at each great gate’s seal, wind’s, water’s and stone’s, says what his page says', Object.values(strange).every((s) => s.n > 20 && !s.off.length), JSON.stringify(strange));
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
    /* and Session 3983: black from the fire and in burned clothes until two days are gone, the clock put on (a rest) or you away; washed then, and for good */
    const black = () => Object.values(W.T.folk).filter((f) => f.id.split('_').length === 2 && f.rig.person.look.fire).length, soot = []; G.jump('wick-after-sold'); G.run(40, 1 / 30); soot.push(black()); back(); soot.push(black()); G.S.w.day += 2; G.run(40, 1 / 30); soot.push(black()); back(); soot.push(black()); G.S.w.day += 5; back(); soot.push(black()); out.push('soot' + soot.join(''));
    G.jump('wick-after-never'); G.run(40, 1 / 30); out.push(look(), back());
    G.noDraw = was; return { off, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('after Ashenmoor the four are at Hearthwick by what Wat was told, a step a visit, with the page’s words', !four.off.length && four.out === 'yard,nobody,12 yard,nobody,12 road,barnaby_kept+mira_kept+nessa_kept+tom_kept,12 gone,nobody,4 gone,nobody,4 here,barnaby_sold+mira_sold+nessa_sold+tom_sold,3 here,barnaby_sold+mira_sold+nessa_sold+tom_sold,3 nessa_dead+-1+barnaby_dead+-1+mira_dead+-1+tom_dead+-1 here,barnaby_again+mira_again+nessa_again+tom_again,3 0>1 soot44000 ,nobody,12 ,nobody,12' && !four.errs.length, JSON.stringify(four));
  /* Dunstan and the quiet rider (Session 3940; world/dunstan.js, world/wickrider.js): the page's words to the letter; which line each opens on by what has been done; the tongs under their cloth, out, and on the wall; and the
     rider here a week after the answer, for one visit if the mare was sold and every day if she was kept */
  const smith = await page.evaluate(async () => {
    const { Talk } = await import('/src/game/quests.js'), was = G.noDraw, e0 = G.errs.length, out = [], off = []; G.noDraw = true; const say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|');
    for (const [id, file] of [['dunstan', 'dunstan'], ['wickrider', 'rider']]) { const D = await (await fetch(`/docs/story/talk/draft-wick-${file}.json`)).json(), W = G.sitters.PEOPLE[id].words; if (Object.keys(W.nodes).join() !== Object.keys(D.nodes).join()) off.push(id); for (const n in D.nodes) { const a = D.nodes[n], b = W.nodes[n]; if (!b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label + o.to).join('|') !== b.opts.map((o) => o[0] + o[1]).join('|')) off.push(id + ':' + n); } }
    const pick = (s) => { const i = Talk.view.options.findIndex((o) => o.includes(s)); if (i < 0) out.push('no ' + s); else Talk.pick(i); }, open = (id, f) => { Talk.close(); G.run(4, 1 / 30); Talk.open(id, f); return Talk.nid; }, D = G.dunstan.T, back = () => { Talk.close(); G.go(100, 60); G.run(20, 1 / 30); G.go(356, 380.5); G.run(20, 1 / 30); };
    G.jump('wick-smith'); G.run(30, 1 / 30); out.push(D.lies, open('dunstan', D.folk)); G.run(70, 1 / 30); out.push(D.lies); pick('from Ashenmoor'); pick('He’s well'); if (Talk.view.options.some((o) => o.includes('tongs back'))) out.push('tongs?'); pick('under the cloth'); pick('good to me'); pick('Farewell'); out.push(open('dunstan', D.folk), Talk.view.options.length); Talk.close();
    /* and Session 4052 (Michael's note): the cloth asked of first, he says who Bram is before anybody says *him*; and one who asked nothing is told of no rivet */
    G.jump('wick-smith'); G.run(30, 1 / 30); open('dunstan', D.folk); pick('under the cloth'); if (!Talk.view.text.includes('Bram, the smith at Ashenmoor. He taught me')) out.push('who?'); G.jump('wick-smith'); G.run(30, 1 / 30); open('dunstan', D.folk); pick('Farewell'); open('dunstan', D.folk); if (Talk.view.text.includes('rivet') || Talk.view.options.length !== 3) out.push('rivet?'); Talk.close();
    G.jump('wick-smith-told'); G.run(30, 1 / 30); out.push(D.lies, G.sitters.PEOPLE.oda.root(), open('dunstan', D.folk)); pick('Bram’s hammer'); pick('say nothing'); /* (a rein of them in each fist, shut and open; Session 3948) */ for (const n of [66, 30]) { G.run(n, 1 / 30); D.tongs.updateMatrixWorld(true); ['R', 'L'].forEach((k, i) => { const v = D.tongs.children[i].worldToLocal(G.dunstan.fist(k, new THREE.Vector3())); if (Math.abs(Math.abs(v.x) - 0.04) > 0.015 || Math.abs(v.y) > 0.02 || v.z < 0.1 || v.z > 0.29) out.push('loose' + k + v.toArray().map((q) => q.toFixed(3))); }); } out.push(Talk.nid, G.sitters.PEOPLE.oda.root()); pick('good tongs'); Talk.close(); G.run(4, 1 / 30); out.push(D.lies); back(); out.push(D.lies, open('dunstan', D.folk)); Talk.close();
    const R = () => [G.S.w.wick.rider, G.wickrider.folk && G.wickrider.folk.rig.root.visible ? open('wickrider', G.wickrider.folk) : 'away', G.sitters.PEOPLE.wat.root()].join(',');
    G.jump('wick-rider-sold'); G.run(30, 1 / 30); out.push(R()); Talk.close(); out.push(G.sitters.PEOPLE.oda.root()); back(); out.push(R()); G.jump('wick-rider-kept'); G.run(30, 1 / 30); out.push(R(), open('wat', G.wat.folk)); G.S.w.day++; back(); out.push(R()); Talk.close();
    G.noDraw = was; return { off, out: out.join(' '), errs: G.errs.slice(e0).map(String) };
  });
  t.check('Dunstan and the quiet rider say the page’s words, each by what has been done; his tongs are covered, out, and on the wall', !smith.off.length && smith.out === 'bare first cloth any 1 bare burned told dead rider bare wall after come,stallsold,ridersold rider gone,away,coins come,stallkept,riderkept riderkept come,again,morning' && !smith.errs.length, JSON.stringify(smith));
  /* the rest of Hearthwick (Session 3962; world/sorcha.js, aoife.js, hild.js, godric.js, ninth.js, wicklanterns.js): the page's words to the letter; Tag Nine from its first hook to its end, and what her eldest does about it;
     and how each of the four opens, and what stands in the town, sold and kept */
  const wicked = await page.evaluate(async () => {
    const { Talk, stage } = await import('/src/game/quests.js'), { breadAt } = await import('/src/game/wick.js'), was = G.noDraw, e0 = G.errs.length, out = [], off = []; G.noDraw = true;
    for (const [id, file] of [['sorcha', 'sorcha'], ['aoife', 'aoife'], ['hild', 'hild'], ['godric', 'godric'], ['ninth', 'nine']]) { const D = await (await fetch(`/docs/story/talk/draft-wick-${file}.json`)).json(), W = G.sitters.PEOPLE[id].words, say = (v) => (v || []).map((q) => (Array.isArray(q) ? q[1] : q.text)).join('|'); if (Object.keys(W.nodes).join() !== Object.keys(D.nodes).join() || W.starts.map((q) => q.join()).join('|') !== D.starts.map((q) => q.when + ',' + q.to).join('|')) off.push(id); for (const n in D.nodes) { const a = D.nodes[n], b = W.nodes[n]; if (!b || say(a.say) !== say(b.say) || say(a.tell) !== say(b.tell) || a.opts.map((o) => o.label + o.to).join('|') !== b.opts.map((o) => o[0] + o[1]).join('|')) off.push(id + ':' + n); } }
    const step = (n = 30) => G.run(n, 1 / 30), S = () => G.S, open = (id) => { Talk.close(); step(4); Talk.open(id, G[id === 'oda' ? 'sorcha' : id].T.folk); return Talk.nid; }, pick = (s) => { const i = Talk.view.options.findIndex((o) => o.includes(s)); if (i < 0) out.push('no ' + s); else Talk.pick(i); };
    /* Tag Nine, from Sorcha to Oda to the tower, and back to Sorcha; then Aoife, and the morning after */
    G.jump('wick-sorcha'); step(); out.push(open('sorcha')); pick('no name'); pick('in it?'); pick('find out'); open('oda'); pick('number nine'); const gold = S().c.gold; pick('pay her'); out.push(stage('tag_nine'), gold - S().c.gold); Talk.close();
    out.push(open('ninth')); pick('Who are you'); pick('number nine'); pick('tell them'); pick('I won’t'); out.push(stage('tag_nine'), S().c.inv.some((q) => q[0] === 'half_tag_nine') ? 'half' : 'none'); out.push(open('sorcha')); pick('leave something'); pick('I don’t know'); pick('haven’t anything'); pick('Farewell'); out.push(open('sorcha')); pick('whose nine is'); pick('miller’s child'); out.push(Talk.nid, stage('tag_nine'), S().c.inv.some((q) => q[0] === 'half_tag_nine') ? 'half' : 'none');
    out.push(open('aoife')); pick('up the tower'); pick('A little'); pick('Half of one'); pick('asked me not'); Talk.close(); out.push(G.sitters.sat('aoife:went') || 'waits', open('aoife')); Talk.close(); G.go(100, 60); step(4); out.push(G.sitters.sat('aoife:went') || 'waits'); S().w.day += 2; step(6); G.go(306, 424); step(); out.push(G.sitters.sat('aoife:went'), open('aoife'), G.ninth.T.vis ? 'seen' : 'nobody'); Talk.close(); step(2);
    /* the town two ways: how each opens, and what stands */
    const look = () => [open('sorcha'), open('aoife'), open('hild'), open('godric'), G.sorcha.T.show, G.hild.state(), G.godric.T.coats.visible ? 'coats' : 'bare', G.wicklanterns.LAMPS.filter((l) => l.f.visible).length].join();
    G.jump('wick-hild'); step(); out.push(look()); Talk.close(); G.jump('wick-aoife-home'); step(); out.push(open('aoife')); pick('her eldest'); out.push(Talk.nid, G.ninth.T.vis ? 'seen' : 'nobody'); Talk.close(); G.jump('wick-lanterns'); step(); out.push(look());
    G.jump('wick-godric'); step(); out.push(open('godric')); pick('Whose boots'); pick('Let me see'); await new Promise((r) => setTimeout(r, 50)); out.push(G.Panels.current || 'no shop'); G.Panels.close(); Talk.close();
    G.noDraw = was; return { out: out.join(' '), off, errs: G.errs.slice(e0).map(String) };
  });
  t.check('Sorcha, Aoife, Hild, Godric and the miller’s child say the page’s words, each by what has been done; number nine is asked after, found and told of; the coats hang when the horses are sold, and nine lanterns are lit when they are kept', !wicked.off.length && !wicked.errs.length && wicked.out === 'first 20 10 first 30 half any any floury 100 none first waits first waits gone gone nobody ridersold,mended,ridersold,ridersold,sell,down,coats,0 home child seen kept,stopped,kept,kept,keep,none,bare,9 sold shop', JSON.stringify(wicked));
  /* the street (Session 3980; world/wickstreet.js): who is out at noon by the town, a stall that sells, two who meet and nod, and lights that are lit by whoever goes round and put out by him */
  const street = await page.evaluate(async () => {
    const was = G.noDraw, e0 = G.errs.length, out = {}; G.noDraw = true; const go = (id) => { G.jump(id); G.run(10, 1 / 30); }; go('wick-noon'); for (let i = 0; i < 100 && !G.wickstreet.crowd; i++) { await new Promise((r) => setTimeout(r, 100)); G.run(1, 1 / 30); }
    const W = G.wickstreet, C = W.crowd, at = (h) => { G.sky.hour = G.S.w.hour = h; G.run(3, 1 / 30); }, about = () => C.people.filter((c) => !c.hide).length, sills = () => G.wicklanterns.LAMPS.filter((l) => l.f.visible).length, posts = () => W.made.was.filter(Boolean).length;
    out.lost = C.people.flatMap((c) => c.legs.filter((g) => C.way(c, g).lost).map((g) => c.name + ' to ' + g.to)); at(11.8); out.shop = G.sellers.selling().map((s) => s[0]).includes('wick-stall-coats'); out.coat = C.trier.there; out.sold = about(); out.day = posts(); const n = C.nods || 0; G.run(1500, 1 / 30); out.nods = (C.nods || 0) - n;
    at(17.75); const some = posts(); at(21); out.sellDusk = some > 0 && some < 7 && posts() === 7; out.late = about(); at(3); out.night = about(); at(7.7); out.dawn = posts();
    go('wick-dusk'); out.none = C.trier.hide; at(16); const s0 = sills(); at(17.2); const s1 = sills(); at(18.4); out.keepDusk = s0 === 0 && s1 > 0 && s1 < 9 && sills() === 9; at(7.9); out.keepDawn = sills(); out.errs = G.errs.slice(e0); G.noDraw = was; return out;
  });
  t.check('Hearthwick’s street: people out at noon, a stall that sells, a coat tried on only where they are sold, two who meet nod, two outdoors late, and one man lights the lamps or the nine lanterns and puts them out', !street.lost.length && !street.errs.length && street.shop && street.coat && street.none && street.sold >= 6 && street.day === 0 && street.nods > 0 && street.sellDusk && street.late === 2 && street.night === 0 && street.dawn === 0 && street.keepDusk && street.keepDawn === 0, JSON.stringify(street));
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
