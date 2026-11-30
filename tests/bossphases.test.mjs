// Session 2861 — the phase machine (foes and bosses B, session 6; docs/design/foes-and-bosses-build.md, *The phase machine*). A boss's
// phase is read from its health at 100 / 60 / 30%. Crossing down into one (two at once is one crossing) it rears 1.2 s beyond any
// stagger, then strikes a 4 m ring for its heavy blow, rolled through or stepped out of; then it stands open 1.5 s, starting nothing and
// taking posture ×2. Its tells are ×0.9 a phase, never under 0.45 s. The bar's ticks stand at 60 and 30. On a lair's master (the
// masterslam suite's lair), first by bossPhaseTick on a stepped play clock, then through the game's own loop at fixed 1/60 ticks.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();

await page.evaluate(() => { level = 6;
  const p = Object.assign({}, PORTALS[0], { theme: 'deep', seed: 4021, size: 'medium', interior: 'cave', zone: 'world', tutorial: false, lair: { place: 'Test', boss: 'Troll King' } }); goToDungeon(p); });
for (let k = 0; k < 40 && !(await page.evaluate(() => activeZoneId === 'dungeon' && scene === dScene && !!window._lairBoss)); k++) await page.waitForTimeout(500);
await page.waitForTimeout(1000);

await page.evaluate(() => { window._stage = (d, frac) => { const e = window._lairBoss; currentFloor = e.floor || 1;
  ENEMIES.forEach(x => { if (x !== e) { x.dead = true; if (x.mesh) x.mesh.visible = false; } });
  e.disguised = false; e.dormant = false; if (!window._home) window._home = { x: e.x, z: e.z }; e.x = window._home.x; e.z = window._home.z; /* where the lair put it: the charge moves it */ px = e.x + d; pz = e.z; jumpY = e.floor === 2 ? FLOOR2_Y : 0; PHP = 9999; dead = false; ROLL = null; blocking = false; staggered.length = 0;
  e.alert = true; e.dead = false; e.hp = Math.round(e.maxHp * (frac == null ? 1 : frac)); e.telegraphT = 0; e.atkCd = 0; e._slamT = 0; e._slamCd = 99;
  e._phase = null; e._rearUntil = 0; e._openUntil = 0; e._rears = 0; e._rearLast = null; if (typeof e.posture !== 'number') initPosture(e); e.posture = e.maxPosture; return e; };
  // step the play clock by 1/60 and tick the machine alone, n times; hook(t, e) before each
  window._step = (n, hook) => { const e = window._lairBoss; let held = 0; for (let t = 0; t < n; t++) { if (hook) hook(t, e); playClockS += 1 / 60; if (bossPhaseTick(e, performance.now())) held++; } return held; };
});

// 1. the phase by health, and a reload's phase taken without a rear
const ph = await page.evaluate(() => { const e = window._stage(9); const at = f => { e.hp = e.maxHp * f; return bossPhaseOf(e); };
  const r = { p100: at(1), p61: at(.61), p60: at(.6), p31: at(.31), p30: at(.3), p5: at(.05) };
  e.hp = e.maxHp * .4; e._phase = null; window._step(2); r.reload = e._phase; r.reloadRears = e._rears || 0; r.phased = bossPhased(e); r.dragon = bossPhased({ dragon: true }); r.plain = bossPhased({ name: 'Bandit' }); return r; });
console.log(' phase', JSON.stringify(ph));
check('phase 1 above 60%, 2 at 60%, 3 at 30% of health', ph.p100 === 1 && ph.p61 === 1 && ph.p60 === 2 && ph.p31 === 2 && ph.p30 === 3 && ph.p5 === 3, ph);
check('a master and a dragon have phases, a Bandit none; a boss met at 40% (a reload) is in phase 2 with no rear', ph.phased && ph.dragon && !ph.plain && ph.reload === 2 && ph.reloadRears === 0, ph);

// 2. one blow from full to 25%: one rear, to phase 3; it holds 1.2 s beyond a stagger, then the ring strikes you 2 m off
const rear = await page.evaluate(() => { const e = window._stage(2); window._step(1); e.hp = Math.round(e.maxHp * .25);
  const x0 = e.x, z0 = e.z; let stag = 0, ringOn = 0, ringR = 0, rearT = 0, struckAt = -1;
  window._step(1); const phase = e._phase, rears = e._rears;
  for (let t = 0; t < 80; t++) { if (t === 20) staggered.push({ e, t: 2 }); playClockS += 1 / 60; bossPhaseTick(e, performance.now());
    if (isStaggered(e)) stag++; if (bossRearing(e)) rearT++; if (e._slamRing && e._slamRing.visible) { ringOn++; ringR = +(e._slamRing.geometry.parameters.radius * e._slamRing.scale.x).toFixed(2); }
    if (struckAt < 0 && e._rearLast != null) struckAt = t; }
  const want = foeBlow(e) * 2; /* the heavy's ×2, rolled again here, so a range is read */
  return { phase, rears, rearsAfter: e._rears, stag, rearT, ringOn, ringR, struckAt, hit: e._rearLast, dmg: 9999 - PHP, moved: Math.hypot(e.x - x0, e.z - z0), want }; });
console.log(' rear', JSON.stringify(rear));
check('100% to 25% in one blow: phase 3, one rear', rear.phase === 3 && rear.rears === 1 && rear.rearsAfter === 1, rear);
check('the rear lasts 1.2 s, and a stagger pushed into it never takes', Math.abs(rear.rearT - 71) <= 2 && rear.stag === 0, rear);
check('a 4 m ring shows through the rear', rear.ringOn >= 68 && rear.ringR === 4, rear);
check('the ring strikes you 2 m off for the master\'s heavy blow', typeof rear.hit === 'number' && rear.hit > 0 && rear.dmg === rear.hit, rear);

// 3. stepped out (5 m) or rolled through, the ring takes nothing
const miss = await page.evaluate(() => { const out = {};
  let e = window._stage(5); window._step(1); e.hp = Math.round(e.maxHp * .5); window._step(80); out.clear = e._rearLast; out.clearDmg = 9999 - PHP;
  e = window._stage(2); window._step(1); e.hp = Math.round(e.maxHp * .5);
  window._step(80, (t, f) => { if (f._rearUntil > 0 && f._rearUntil - playClockS < 1 / 30 && f._rearUntil - playClockS > 0) { const n = performance.now() / 1000; ROLL = { t0: n - .15, dur: .45, dist: 0, i0: .08, i1: .30, dx: 0, dz: 0, done: 0, heavy: false, fwd: 1 }; } });
  ROLL = null; out.rolled = e._rearLast; out.rolledDmg = 9999 - PHP; return out; });
console.log(' miss', JSON.stringify(miss));
check('out of the ring at 5 m, or mid-roll, the ring takes nothing', miss.clear === 'clear' && miss.clearDmg === 0 && miss.rolled === 'rolled' && miss.rolledDmg === 0, miss);

// 4. open 1.5 s after the rear: posture ×2, then ×1
const open = await page.evaluate(() => { const e = window._stage(9); window._step(1); e.hp = Math.round(e.maxHp * .5); window._step(75);
  const inOpen = bossOpen(e); const p0 = e.posture; applyPostureDamage(e, 5, playClockS); const drainOpen = +(p0 - e.posture).toFixed(2);
  let openT = 0; while (bossOpen(e) && openT < 200) { playClockS += 1 / 60; bossPhaseTick(e, performance.now()); openT++; }
  const p1 = e.posture; applyPostureDamage(e, 5, playClockS); const drainAfter = +(p1 - e.posture).toFixed(2); e.posture = e.maxPosture;
  return { inOpen, drainOpen, drainAfter, openS: +(openT / 60 + 1 / 60).toFixed(2) }; });
console.log(' open', JSON.stringify(open));
check('standing open after its rear, a blow takes twice the posture; after it, once', open.inOpen && open.drainOpen === 10 && open.drainAfter === 5, open);
check('the opening lasts 1.5 s', Math.abs(open.openS - 1.5) < .05, open);

// 5. tells ×0.9 a phase, floored at 0.45 s
const tells = await page.evaluate(() => { const e = window._stage(9); const at = f => { e.hp = e.maxHp * f; e._phase = bossPhaseOf(e); return telegraphDuration(e); };
  const t1 = at(1), t2 = at(.5), t3 = at(.2); const fake = { master: true, maxHp: 10, hp: 1, _phase: 3, name: 'Slime', baseType: 'Slime' };
  return { t1, t2, t3, r2: +(t2 / t1).toFixed(3), r3: +(t3 / t1).toFixed(3), floor: telegraphDuration(fake), min: TELL_MIN }; });
console.log(' tells', JSON.stringify(tells));
check('a master\'s tell is ×0.9 in phase 2 and ×0.81 in phase 3 (or 0.45 s, whichever is longer)', tells.r2 === .9 && (tells.r3 === .81 || tells.t3 === tells.min), tells);
check('never under 0.45 s', tells.floor >= tells.min, tells);

// 6. through the game's own loop: you stand at 1.5 m and strike it from 100% to 50%. It holds still and starts no blow or slam through
// the rear and the opening, then winds up again
const live = await page.evaluate(() => { const e = window._stage(1.5); e.atkCd = 99; invOpen = false;
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(), tellIn = 0, slamIn = 0, busy = 0, tellAfter = -1, moved = 0, x0 = null, z0 = null, busyEnd = -1, slamAt = -1; /* where it stood when the rear began */
  try { for (let n = 0; n < 360; n++) { PHP = 9999; dead = false; px = e.x + 1.5; pz = e.z; if (n === 5) { e.hp = Math.round(e.maxHp * .5); e.atkCd = 0; e._slamCd = 0; }
      t += 1000 / 60; loop(t);
      if (bossBusy(e)) { if (x0 == null) { x0 = e.x; z0 = e.z; } busy++; if (e.telegraphT > 0) tellIn++; if (e._slamT > 0) slamIn++; moved = Math.max(moved, Math.hypot(e.x - x0, e.z - z0)); }
      else { if (n > 10 && busyEnd < 0) busyEnd = n; if (n > 10 && tellAfter < 0 && (e.telegraphT > 0 || e._slamT > 0)) tellAfter = n; if (n > 10 && slamAt < 0 && e._slamT > 0) slamAt = n; } } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  return { busy, tellIn, slamIn, moved: +moved.toFixed(3), tellAfter, slamWait: slamAt > 0 ? +((slamAt - busyEnd) / 60).toFixed(2) : null, phase: e._phase, rears: e._rears }; });
console.log(' live', JSON.stringify(live));
check('in the loop: one rear and an opening, 2.7 s, with no tell or slam begun and the master standing still', live.rears === 1 && live.phase === 2 && Math.abs(live.busy - 162) <= 3 && live.tellIn === 0 && live.slamIn === 0 && live.moved < .01, live);
check('after them it fights again', live.tellAfter > 0, live);
check('its first slam comes 2 s after the opening ends (Session 2862)', live.slamWait != null && Math.abs(live.slamWait - 2) <= .05, live);

// 8. Session 2862 — the breath (the master stands in for a dragon: the flag, its body taken as built). No breath in phase 1. From
// phase 2 the hit is decided on the play clock, the same with a dropped 150 ms frame; the next breath comes off the foe's stream. In
// phase 3 the cone sweeps 90° over 1.2 s, so you 40° off the line it drew on are burned, once; in phase 2 you are not.
const br = await page.evaluate(() => { const e = window._stage(9); e.dragon = true; e._dragonBuilt = true; e.hp = e.maxHp; e._phase = 1; e._breathT = 0; e._breath = null;
  const out = {}; for (let k = 0; k < 120; k++) { playClockS += 1 / 60; tickDragons(1 / 60); } out.p1 = e._breaths || 0;
  // one breath at a phase, you 5 m off, moved `off` radians round it once the draw has started; `drop` ticks one 150 ms frame mid-way
  const one = (phase, off, drop) => { e.hp = Math.round(e.maxHp * (phase === 3 ? .2 : .5)); e._phase = phase; e._breath = null; e._breathLast = null;
    px = e.x; pz = e.z + 5; PHP = 9999; dead = false; blocking = false; ROLL = null;
    const R = Math.random, keepRng = e.rng; e.rng = () => .5; Math.random = () => 0; try { dragonBreath(e); } finally { Math.random = R; e.rng = keepRng; } const next = e._breathT; /* the foe's stream pinned at .5, Math.random at 0: the delay is the stream's */
    px = e.x + Math.sin(off) * 5; pz = e.z + Math.cos(off) * 5; let n = 0, frames = 0;
    while (e._breath && n++ < 400) { const dt = (drop && n === 60) ? .15 : 1 / 60; playClockS += dt; tickDragonBreath(e); frames++; }
    return { last: e._breathLast, dmg: 9999 - PHP, next: +next.toFixed(3), frames }; };
  out.p2 = one(2, 0, false); out.p2drop = one(2, 0, true); out.p2off = one(2, .7, false);
  out.p3off = one(3, .7, false); out.p3offDrop = one(3, .7, true); out.p3far = one(3, 1.4, false);
  e.dragon = false; e._breath = null; e.hp = e.maxHp; return out; });
console.log(' breath', JSON.stringify(br));
check('in phase 1 there is no breath (two seconds, its timer spent)', br.p1 === 0, br);
check('from phase 2 the breath burns you on its line, the same with a dropped 150 ms frame', typeof br.p2.last === 'number' && br.p2.dmg > 0 && typeof br.p2drop.last === 'number' && br.p2drop.dmg === br.p2.dmg, br);
check('the next breath comes off the foe\'s own stream (at .5, 6.5 s of 5.5–7.5), not Math.random', [br.p2, br.p2drop, br.p3off].every(o => o.next === 6.5), br);
check('phase 2: 40° off its line, the fire misses', br.p2off.last === 'miss' && br.p2off.dmg === 0, br);
check('phase 3: the breath sweeps 90° over 1.2 s and burns you 40° off its line once, a dropped frame or not; 80° off it misses', br.p3off.dmg > 0 && br.p3offDrop.dmg === br.p3off.dmg && br.p3off.frames >= 125 && br.p3far.last === 'miss', br);

// 9. Session 2864 — the master's charge, phase 3: a 0.9 s tell with an 8 m × 1.2 m strip, crossed in 0.6 s, heavy ×1.3 once to you in
// the strip; stepped off or rolled, nothing; a solid stops it and stuns it 1.5 s. Never in phase 2, never within 3 s of a slam.
const ch = await page.evaluate(() => { const out = {};
  // an open line from the master: 9 m with no solid; and a wall: a line that meets one between 3 and 7 m
  const e0 = window._stage(9); const clearTo = (a) => { for (let d = .1; d <= 9; d += .1) if (dBlk(e0.x + Math.sin(a) * d, e0.z + Math.cos(a) * d)) return d; return 99; };
  let open = null, wall = null; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, c = clearTo(a); if (open == null && c > 9) open = a; if (wall == null && c > 3 && c < 7) wall = { a, at: +c.toFixed(1) }; }
  out.open = open; out.wall = wall; if (open == null) return out;
  const run = (opt) => { const e = window._stage(9, .2); e._phase = 3; e._slamCd = 99; e._chargeCd = 0; e._charge = null; e._chargeEnd = -99; e._slamAt = -99; e._chargeLast = null; e.atkCd = 0;
    if (opt.phase) { e.hp = Math.round(e.maxHp * .5); e._phase = opt.phase; } if (opt.slamCd != null) e._slamCd = opt.slamCd;
    const a = opt.a ?? open, r = opt.r ?? 5; px = e.x + Math.sin(a) * r; pz = e.z + Math.cos(a) * r; const x0 = e.x, z0 = e.z;
    let tell = 0, run = 0, lineW = 0, lineL = 0, started = false, frames = 0;
    for (let t = 0; t < 240; t++) { const dt = (opt.drop && t === 70) ? .15 : 1 / 60; playClockS += dt; frames++;
      if (opt.step && e._charge && playClockS - e._charge.t0 > .5) { px = e.x + Math.sin(a + Math.PI / 2) * 2.5; pz = e.z + Math.cos(a + Math.PI / 2) * 2.5; }
      if (opt.roll && e._charge && !opt._rolled && playClockS - e._charge.t0 >= .9 + .6 * (r - 1.2) / 8) { const n = performance.now() / 1000; ROLL = { t0: n - .15, dur: .45, dist: 0, i0: .08, i1: .30, dx: 0, dz: 0, done: 0, heavy: false, fwd: 1 }; opt._rolled = true; }
      const held = tickMasterCharge(e, dt, Math.hypot(px - e.x, pz - e.z), performance.now()); if (e._charge) started = true;
      if (held && e._charge && playClockS - e._charge.t0 < .9) { tell++; if (e._chargeLine && e._chargeLine.visible) { const G = e._chargeLine.geometry; G.computeBoundingBox(); const sz = G.boundingBox.getSize(new THREE.Vector3()); lineL = +sz.z.toFixed(2); lineW = +sz.x.toFixed(2); } }
      else if (held) run++;
      if (started && !e._charge) break; }
    ROLL = null; const res = { started, tell, run, lineL, lineW, last: e._chargeLast, dmg: 9999 - PHP, went: +Math.hypot(e.x - x0, e.z - z0).toFixed(2), stun: isStaggered(e) ? +staggered.find(q => q.e === e).t.toFixed(2) : 0, next: e._chargeCd };
    staggered.length = 0; return res; };
  out.hit = run({}); out.hitDrop = run({ drop: true }); out.step = run({ step: true }); out.roll = run({ roll: true });
  if (wall) out.wall = Object.assign(wall, run({ a: wall.a, r: 1.2 + 0 }));
  out.p2 = run({ phase: 2 }); out.slamNear = run({ slamCd: 2 });
  const e = window._stage(9); e.hp = e.maxHp; e._phase = null; return out; });
console.log(' charge', JSON.stringify(ch));
const want = (o) => o && o.started;
check('phase 3, you 5 m off: a 0.9 s tell with an 8 m × 1.2 m strip on the floor', ch.open != null && want(ch.hit) && Math.abs(ch.hit.tell - 54) <= 1 && Math.abs(ch.hit.lineL - 8) < .05 && Math.abs(ch.hit.lineW - 1.2) < .05, ch);
check('it crosses the 8 m in 0.6 s and runs you down once; a dropped 150 ms frame mid-run does the same (its blow rolls on, so the number differs)', ch.hit.went === 8 && Math.abs(ch.hit.run - 36) <= 1 && typeof ch.hit.last === 'number' && ch.hit.dmg === ch.hit.last && ch.hitDrop.went === 8 && typeof ch.hitDrop.last === 'number' && ch.hitDrop.dmg === ch.hitDrop.last, ch);
check('stepped 2.5 m off the line, or rolled as it reaches you: nothing taken', ch.step.last === 'clear' && ch.step.dmg === 0 && ch.roll.last === 'rolled' && ch.roll.dmg === 0, ch);
check('a solid in its way stops it short and stuns it 1.5 s (you on that line were run down first)', !ch.wall || (ch.wall.started && ch.wall.went < ch.wall.at && ch.wall.went > ch.wall.at - .5 && ch.wall.stun >= 1.45), ch);
check('the next charge 12–15 s on (the stream\'s)', ch.hit.next >= 12 && ch.hit.next <= 15, ch);
check('never in phase 2, never with its slam under 3 s off', !ch.p2.started && !ch.slamNear.started, ch);

// 7. the bar's ticks
const bar = await page.evaluate(() => [...document.querySelectorAll('#bossHpFrame .bossHpTick')].map(d => d.style.left));
check('the boss bar\'s ticks stand at 30% and 60%', bar.length === 2 && bar.includes('30%') && bar.includes('60%'), bar);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
