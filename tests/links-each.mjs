// Every jump-in opens: each one of the list, run after the last, stands the player where its row says, alive, on their feet and at
// its hour. Every request for Michael's eyes is one of these links. Nothing else is in it, because it grows with every place built: the rest
// of what is asked of the jump-ins is `jumps` and `moments`.
// Three suites run it, side by side (Session 4018), each with the links that are its own (`part`): `links`, the two cities and any region
// to come; `links-wild`, the wood, the sea, the gate and the crypt; `links-vale`. As one it took 870 of the 900 seconds a suite is
// given, and a slow machine had it killed and begun again. When one of them nears ten minutes, part it again.
// The links of another region come first, on a page that began in one of them: the vale is raised only when somebody goes there
// (Session 3669), and five links that began in Ironhaven did not start at all while this suite, which began in the vale, was green
// (Session 3766).
import { open, suite } from './lib/kit.mjs';

const MINE = ['{"mark":"character"}', '{"mark":"world"}'];
/* whose link it is: every one is somebody's, and only one's. The great cities and any region to come; the wood, the sea, and what is under
   the vale's ground; the vale itself */
const part = (zone, region) => region === 'vale' ? (zone === 'vale' ? 'vale' : 'wild') : region === 'deepwood' ? 'wild' : 'far';

export async function links(name, mine, first) {
const t = suite(name), game = await open(), page = game.page;
page.setDefaultNavigationTimeout(120000);
try {
  await game.title();
  // a save of the player's own, to prove that no jump-in reads or writes it
  await page.evaluate((m) => { localStorage.setItem('og2.save.c', m[0]); localStorage.setItem('og2.save.w', m[1]); }, MINE);
  await page.goto(game.url + '?jump=' + first);
  await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 120000 });
  await page.evaluate(() => { G.manual = G.testing = G.noDraw = true; G.run(10, 1 / 30); });
  /* ten at a time, with a breath after each: all of them in one call left the browser no moment to let go of what the last one had
     made, and the page climbed to 9.4 GB, near all a runner has (Session 3747) */
  const all = [], known = await page.evaluate(async () => { const { JUMPS } = await import('/src/game/jumps.js'), { regionOf } = await import('/src/world/regions.js'), zone = (id) => JUMPS[id].zone || 'vale'; return { raised: !!G.built, all: G.jumps.map((id) => [id, zone(id), regionOf(zone(id))]) }; });
  const own = known.all.filter(([, z, r]) => part(z, r) === mine), last = ([, z]) => z === 'titan' /* (after his own hall's: the giant is made by whichever is opened first, and it was always his trial's; Session 4071) */, every = [...own.filter(([, , r]) => r !== 'vale'), ...own.filter(([, , r]) => r === 'vale')].sort((a, b) => last(a) - last(b)).map(([id]) => id);
  if (mine !== 'vale') t.check(`a link into another region starts by itself, with the vale not yet raised (${every.length} of the ${known.all.length} links are this suite's)`, !known.raised && every.length > 100, JSON.stringify([known.raised, every.length]));
  const thin = new Set();
  for (let at = 0; at < every.length; at += 10) { all.push(...await page.evaluate(async (ids) => {
    const { JUMPS } = await import('/src/game/jumps.js'), out = [];
    for (const id of ids) {
      let ok = false, threw; const j = JUMPS[id]; try { ok = G.jump(id); } catch (e) { threw = String(e.stack || e).slice(0, 200); }
      const y = G.player.pos.y, hp = G.player.hp; G.run(45, 1 / 30); const p = G.player, crowd = { coast: G.coastfolk, ironhaven: G.ironfolk }[G.zone]; if (crowd && !(window.stuckIn ||= {})[G.zone]) window.stuckIn[G.zone] = crowd.stuck();
      out.push({ id, ok, threw, fell: y - p.pos.y > 2 ? +(y - p.pos.y).toFixed(1) : 0, hurt: Math.round(hp - p.hp), started: G.started, dead: p.dead, zone: G.zone === (j.zone || 'vale'), near: Math.hypot(p.pos.x - j.at[0], p.pos.z - j.at[1]) < 4,
        giant: G.titan && G.titan.Him.body && G.zone === 'mark-gatehall' ? G.titan.Him.body.on && G.titan.Him.body.zone === G.zone : null,
        hour: j.zone ? true : Math.abs(G.sky.hour - j.hour) < 0.2, grounded: p.grounded || !!p.down /* a jump-in may begin in something's hold (spider-web; Session 3449) */ || p.mode === 'dive' /* or under water (dive-deep; Session 3614) */ });
      await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  }, every.slice(at, at + 10)));
  for (const n of await page.evaluate(async () => (await import('/tools/backs-page.js')).oneSided(G.scene))) thin.add(n); }
  const bad = all.filter((r) => !(r.ok && r.started && !r.dead && r.zone && r.near && r.hour && r.grounded));
  t.check(`all ${all.length} jumps stand the player where they say, alive, at their hour`, all.length >= 10 && all.length === every.length && bad.length === 0, JSON.stringify(bad));
  /* a start laid where there is no floor, or on the line between two (Session 3751: 8.5 m from the great church's bells down its stair) */
  const fell = all.filter((r) => r.fell && r.hurt > 0);
  t.check('not one of them drops the player from where it stood them to their hurt', fell.length === 0, JSON.stringify(fell.map((r) => [r.id, r.fell, r.hurt])));

  /* he was a floor and a wall in his trial's hall and in no other: one walked through his hand in the real one (Session 4071) */
  const giant = all.filter((r) => r.giant !== null && r.giant !== undefined); if (giant.length) t.check(`the giant is solid in the hall he stands in (${giant.length} links)`, giant.every((r) => r.giant), JSON.stringify(giant.filter((r) => !r.giant).map((r) => r.id)));
  /* and the climb of him (Session 4118): one who hangs on his arm was slapped every eight seconds in the last part and every eleven in the first, and one who stood on his waist waited 77 for the hand that lifts them to his face */
  if (giant.length) { const [slaps, taken] = await page.evaluate(async () => {
    const { Him, Grip } = await import('/src/actors/titan.js'), F = G.titanFight.Fight, V = THREE.Vector3, dt = 1 / 30, p = G.player, begin = (id) => { G.jump(id); G.run(2, dt); F.e.awake = true; F.f.ai = 'fight'; }, slaps = []; let t0, act, taken = null;
    begin('titan-fight-last'); for (let i = 0; i < 420 && (i < 30 || F.e.act && F.e.act.name === 'sink'); i++) { p.hp = p.hpMax; G.run(1, dt); } { /* the first steep place up that arm that a hand can hold */ const b = Him.no.fo1R, st = Him.body.stones[b], M = Him.body.bones[b].matrixWorld, L = [], v = new V(); for (let j = 0; j < st.p.length; j += 9) L.push(new V((st.p[j] + st.p[j + 3] + st.p[j + 6]) / 3, (st.p[j + 1] + st.p[j + 4] + st.p[j + 7]) / 3, (st.p[j + 2] + st.p[j + 5] + st.p[j + 8]) / 3).applyMatrix4(M)); L.sort((a, b) => a.y - b.y);
      for (let u = 0.15; u < 0.9 && !Grip.on; u += 0.03) { const s = L[Math.floor(L.length * u)]; p.mode = 'move'; p.act = null; p.pos.set(s.x, s.y - 1, s.z); p.vel.set(0, 0, 0); p.grounded = false; Grip.wait = 0; Him.body.gather(p.pos); const q = Him.body.nearestTo(s.x, s.y, s.z, 2, (ny) => Grip.can(ny), v); if (q) { Grip.take(p, q); G.run(2, dt); } } }
    t0 = G.t; act = null; for (let i = 0; i < 24 * 30; i++, G.run(1, dt)) { p.hp = p.hpMax; const a = F.e.act; if (a !== act && a && a.name === 'slap') slaps.push(+(G.t - t0).toFixed(1)); act = a; }
    begin('titan-fight'); Him.put('hips', [0, 26, 24], 0); t0 = G.t; for (let i = 0; i < 12 * 30 && taken === null; i++, G.run(1, dt)) { p.hp = p.hpMax; if (F.e.act && F.e.act.name === 'caught') taken = +(G.t - t0).toFixed(1); }
    return [slaps, taken];
  });
  t.check('one who hangs on the giant’s arm has fourteen seconds to climb in between two slaps', slaps.length > 1 && slaps.every((s, i) => !i || s - slaps[i - 1] >= 14), JSON.stringify(slaps));
  t.check('and one who stands on his waist is taken up to his face within ten', taken !== null && taken < 10, JSON.stringify(taken)); }

  /* a counter moved, a wall laid, a pile of logs, and somebody of the crowd is standing in it (Session 3797): "completely stuck inside of a white block" */
  if (mine === 'far') { const stuck = await page.evaluate(() => window.stuckIn || {});
  t.check('nobody of either city’s crowd has a place inside something solid (node tools/inside.mjs looks closer)', Object.keys(stuck).length === 2 && Object.values(stuck).every((l) => l.length === 0), JSON.stringify(stuck)); }
  /* His note, 27 Dec 2026: "a LOT of instances of meshes being invisible from one side" (Session 3784). What `lambert` makes is drawn from
     both sides; a material of another make is, unless its mesh is closed all round or it is in the short list with a reason (MEANT, tools/backs-page.js) */
  t.check('nothing built is a sheet that is seen through from behind', thin.size === 0, [...thin].slice(0, 12).join(' | ') + (thin.size ? ': give its material `side: THREE.DoubleSide`, or make it with `lambert` (render/shared.js)' : ''));
  /* the creature in the ice, not drawn for an hour (Session 4029) */
  { const two = await page.evaluate(async () => (await import('/src/render/shared.js')).TWICE); t.check('no material says a name again that every material has: its shader would not compile, and what wears it would not be drawn', two.length === 0, [...new Set(two)].slice(0, 12).join(' | ')); }

  /* The way out (Session 3786): the flooded cellar's stair could not be climbed, and this suite was green, because it stands a body at a door and
     goes no further. Of every room it has opened, everywhere a body can come to from the door is somewhere it can come back from, a nook behind a
     stair (a jump gets one out) allowed for. It is asked of the floors and walls (`tools/wayout.js`), and the cellar's stair is then walked, at low water,
     at half tide and at high. The two dungeons and the biggest halls are left out for their size: that file's `survey` does them too */
  const BIG = ['iron-embers', 'iron-vault', 'coast-church', 'coast-great-hall', 'coast-gallery', 'iron-keep', 'iron-supplies', 'iron-herald', 'iron-lakegate', 'coast-tunnel' /* (its water is a race against a wheel, and carries whoever loses it back) */], ways = []; if (mine === 'far') await page.evaluate(() => G.jump('coast-warehouse'));
  const rooms = await page.evaluate((big) => Object.keys(G.rooms || {}).filter((id) => G.rooms[id].out && G.rooms[id].stand && !big.includes(id)), BIG), t0 = Date.now();
  for (const id of rooms) ways.push(await page.evaluate(async (id) => {
    const W = await import('/tools/wayout.js'), bad = [], wet = id === 'coast-warehouse', p = G.player; let cells = 0;
    for (const h of wet ? [13, 16, 19] : [G.sky.hour]) {
      G.sky.hour = h; if (wet) G.run(5, 1 / 30); const S = W.survey(id, id === 'mark-gatehall' ? { most: 1500000 } /* (the hall of the gate of stone is 840,000 cells, and the survey used to stop at 250,000: eleven seconds, and it found four faults; Session 4033) */ : {}); cells = S.cells; if (!S.whole) bad.push('out through a wall'); for (const l of S.stuck) if (l.n > (l.wet ? 70 /* (what floats over a swimmer lets them out at its edge, and the survey does not know it) */ : 8)) bad.push({ h, stuck: l }); for (const l of S.leap) if (l.n > 150) bad.push({ h, leap: l });
      if (wet) { const low = S.list.filter((n) => n.d < 20000 && n.y < -3).sort((a, b) => b.d - a.d)[0]; if (!low) { bad.push({ h, cellar: 'nothing in it can walk or swim to the door' }); continue; } const r = await W.walk(S, low, { keep: () => { G.sky.hour = h; p.hp = p.hpMax; } }); if (r.short) bad.push({ h, walked: r }); }
    }
    return { id, cells, bad };
  }, id));
  const shut = ways.filter((r) => r.bad.length); if (rooms.length || mine === 'far') console.log(`  (the way out of ${ways.length} rooms: ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  if (rooms.length || mine === 'far') t.check(`whatever one can walk, fall or swim into in ${ways.length} rooms, one can get out of${mine === 'far' ? ", and the flooded cellar's stair is climbed at three states of the tide" : ''}`, (mine !== 'far' || (ways.length > 30 && ways.some((r) => r.id === 'coast-warehouse'))) && !shut.length, JSON.stringify(shut));

  const left = await page.evaluate(() => ({ c: localStorage.getItem('og2.save.c'), w: localStorage.getItem('og2.save.w'), errs: G.errs }));
  t.check('not one of them touched the player’s own save, and nothing was thrown', left.c === MINE[0] && left.w === MINE[1] && left.errs.length === 0, JSON.stringify(left).slice(0, 400));
} catch (e) { t.fail(e); console.log(e && e.stack); } finally { await game.close(); }
t.done();
}
