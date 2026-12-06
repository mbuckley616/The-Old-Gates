// Session 2843 — foes and bosses B (Michael's B on #2204, docs/design/foes-and-bosses.md), the turns. Four Bandits round you
// used to be four tells at once. Now at most 2 melee foes hold a turn on one target (the tell, the blow's recovery and 0.6 s
// after), the rest hold a ring 3.5–5 m off, the turn passes to whoever waited longest, a foe you strike takes a free turn, and
// no more than 2 archers shoot, 0.8 s apart. Session 2851: a Captain guards an archer (min(4 m, half the way) out on its line
// to you, fighting only within 2 m), four wolves keep one and only one at your back as you turn, and every tell from outside your
// view is cued. Driven by the game's own loop at fixed 1/60 ticks, outside Dunmore, by day.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
await g.settle('dunmore');
await page.evaluate(() => { window._drive = (step, max) => {
  const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(), n = 0;
  try { for (; n < max; n++) { if (step(n)) break; t += 1000 / 60; loop(t); } }
  finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; }
  return n; };
  window._spawn = (kind, x, z, tier) => { const e = unlockFoe(buildZoneEnemy(WORLD.scene, [], x, z, kind, null, tier != null ? { tier } : undefined)); ZONES.world.enemies.push(e); return e; };
  window._drop = (e) => { e.dead = true; WORLD.scene.remove(e.mesh); const L = ZONES.world.enemies; L.splice(L.indexOf(e), 1); };
  window._clear = () => { for (const e of ZONES.world.enemies.slice()) if (!e.dead && !e.isBoss) _drop(e); };
  // an open spot: no solid within 9 m of it
  window._open = () => { const t = WORLD.siteAnywhere('dunmore');
    for (let a = 0; a < 40; a++) { const x = t.x + 150 + (a % 8) * 23, z = t.z + 150 + Math.floor(a / 8) * 23; let ok = true;
      for (let i = -12; i <= 12 && ok; i++) for (let j = -12; j <= 12; j++) if (currentZoneSolid(x + i * .5, z + j * .5)) { ok = false; break; }
      if (ok) return { x, z }; } return null; };
  window._ring = (kind, n, r, tier) => { const out = []; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + .3; const e = _spawn(kind, px + Math.sin(a) * r, pz + Math.cos(a) * r, tier); e.alert = true; out.push(e); } return out; };
});

// 1. four Bandits at 2.5 m, ten seconds, at tier 3 (two turns; tiers 1–2 hold one, 1b)
const melee = await page.evaluate((cap) => { forceTime(12); _clear(); const o = _open(); if (!o) return { none: true };
  px = o.x; pz = o.z; yaw = 0; const keep = FOE_TURNS.melee; FOE_TURNS.melee = cap;
  const P = _ring('Bandit', 4, 2.5, 3); let maxTell = 0, maxHeld = 0; const took = new Set(); const ringD = []; let tells = 0;
  _drive((n) => { PHP = 1e6; dead = false; blocking = false;
    const tl = P.filter(e => e.telegraphT > 0).length, hd = P.filter(e => foeTurnHeld(e)).length;
    maxTell = Math.max(maxTell, tl); maxHeld = Math.max(maxHeld, hd); P.forEach((e, i) => { if (e.telegraphT > 0) took.add(i); });
    if (n > 180 && n % 10 === 0) for (const e of P) if (!foeTurnHeld(e) && !(e.telegraphT > 0) && e._askAt != null && playClockS - e._askAt < .05 && !foeTurnOpen(e, ZE)) ringD.push(Math.hypot(e.x - px, e.z - pz));
    return false; }, 600);
  FOE_TURNS.melee = keep; const nDead = P.filter(e => e.dead).length; P.forEach(_drop);
  const inRing = ringD.filter(d => d >= 3.3 && d <= 5.3).length;
  return { maxTell, maxHeld, took: took.size, ringN: ringD.length, inRing, ringMin: ringD.length ? +Math.min(...ringD).toFixed(2) : null, ringMax: ringD.length ? +Math.max(...ringD).toFixed(2) : null, dead: nDead }; }, 2);
console.log(' melee', JSON.stringify(melee));
const before = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z; const keep = FOE_TURNS.melee; FOE_TURNS.melee = 99;
  const P = _ring('Bandit', 4, 2.5, 3); let maxTell = 0; _drive(() => { PHP = 1e6; dead = false; maxTell = Math.max(maxTell, P.filter(e => e.telegraphT > 0).length); return false; }, 600);
  FOE_TURNS.melee = keep; P.forEach(_drop); return maxTell; });
console.log(' with no cap, the most tells at once:', before);
check(`four Bandits round you: at most 2 tells at once (${melee.maxTell}; ${before} with no cap) and 2 turns held (${melee.maxHeld})`, !melee.none && melee.maxTell <= 2 && melee.maxHeld <= 2 && melee.maxHeld >= 1, melee);
check(`the turn passes: all four wound up inside ten seconds (${melee.took} of 4)`, melee.took === 4, melee);
check(`the ones waiting hold the ring 3.5–5 m off (${melee.inRing} of ${melee.ringN} samples in 3.3–5.3 m; ${melee.ringMin}–${melee.ringMax})`, melee.ringN >= 10 && melee.inRing >= melee.ringN * .85, melee);

// 1b. Session 3069 — Michael's A on #2452: at tiers 1–2 one blade holds a turn at a time. Four tier-2 Bandits, fifteen seconds.
const low = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z; yaw = 0;
  const P = _ring('Bandit', 4, 2.5, 2); let maxTell = 0, maxHeld = 0; const took = new Set();
  _drive(() => { PHP = 1e6; dead = false; blocking = false;
    maxTell = Math.max(maxTell, P.filter(e => e.telegraphT > 0).length); maxHeld = Math.max(maxHeld, P.filter(e => foeTurnHeld(e)).length);
    P.forEach((e, i) => { if (e.telegraphT > 0) took.add(i); }); return false; }, 900);
  const cap = [foeTurnCap(P[0]), foeTurnCap({ tier: 1 }), foeTurnCap({ tier: 3 })]; P.forEach(_drop); return { maxTell, maxHeld, took: took.size, cap }; });
console.log(' tier 2', JSON.stringify(low));
check(`four tier-2 Bandits round you: one tell and one turn at a time (${low.maxTell}, ${low.maxHeld}; caps at tiers 2, 1, 3: ${low.cap})`, low.maxTell === 1 && low.maxHeld === 1 && low.cap.join() === '1,1,2', low);
check(`and the turn still passes: ${low.took} of 4 wound up inside fifteen seconds`, low.took >= 3, low);

// 2. a foe you strike takes a free turn
const drawn = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z;
  const P = _ring('Bandit', 4, 2.5, 3); let held = -1, w = null;
  _drive(() => { PHP = 1e6; dead = false; const h = P.filter(e => foeTurnHeld(e)); if (h.length === 2) { w = P.find(e => !foeTurnHeld(e)); held = h.length; return true; } return false; }, 600);
  if (!w) { P.forEach(_drop); return { none: true }; }
  const shut = !foeTurnOpen(w, ZE); w.hp = w.maxHp * 10; w.maxHp *= 10; applyMeleeDamage(w, 1); const open = foeTurnOpen(w, ZE);
  /* S2876 — the free turn makes three for its turn; once it is spent the count falls back to two (it used to stay at three, each fighting on) */
  let three = 0, late = 0; P.forEach(e => { e.hp = e.maxHp = 1e5; }); { const x = P.find(e => e !== w && !foeTurnHeld(e)); if (x) { _drop(x); P.splice(P.indexOf(x), 1); } } /* three blades, none left waiting: the case that leaked */
  _drive((k) => { PHP = 1e6; dead = false; blocking = false; const h = P.filter(e => !e.dead && foeTurnHeld(e)).length; if (h > 2) { three++; if (k > 360) late++; } return false; }, 720);
  P.forEach(_drop); return { held, shut, open, three, late }; });
console.log(' drawn', JSON.stringify(drawn));
check('with two turns held a third waits, and striking it gives it a turn at once', !drawn.none && drawn.shut && drawn.open, drawn);
check(`its free turn spent, no more than 2 turns are held again: 3 held in ${drawn.late} ticks of the last 6 s (${drawn.three} in all 12 s)`, !drawn.none && drawn.late === 0, drawn);

// 3. three archers at 10 m: 2 shooting, 0.8 s apart
const shots = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z;
  const P = _ring('Bandit Archer', 3, 10); const L = []; const last = P.map(() => null);
  _drive(() => { PHP = 1e6; dead = false; P.forEach((e, i) => { e.alert = true; if (e._loosedAt != null && e._loosedAt !== last[i]) { last[i] = e._loosedAt; L.push({ t: e._loosedAt, i }); } }); return false; }, 1200);
  P.forEach(_drop); L.sort((a, b) => a.t - b.t); let minGap = 99, maxIn3 = 0;
  for (let k = 1; k < L.length; k++) minGap = Math.min(minGap, L[k].t - L[k - 1].t);
  for (const a of L) maxIn3 = Math.max(maxIn3, new Set(L.filter(b => b.t > a.t - 3 && b.t <= a.t).map(b => b.i)).size);
  return { n: L.length, minGap: +minGap.toFixed(2), maxIn3, who: new Set(L.map(s => s.i)).size }; });
console.log(' shots', JSON.stringify(shots));
check(`three archers loose no two arrows within 0.8 s (${shots.n} loosings, closest ${shots.minGap} s) and no more than 2 shoot in 3 s (${shots.maxIn3})`, shots.n >= 4 && shots.minGap >= .79 && shots.maxIn3 <= 2, shots);

// 4. S2851 — a Captain guards an archer 14 m off: it stands on the archer's line to you, min(4 m, half the way) out, and fights only within 2 m
const guard = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z; yaw = 0;
  const C = _spawn('Bandit Captain', px + 2, pz - 8); /* 6.3 m from its archer, inside the 10 m */ C.alert = true; const A = _spawn('Bandit Archer', px, pz - 14); A.alert = true;
  let n = 0, near = 0, worst = 0, tells = 0, far = 0; const lineD = [], stance = [];
  _drive((k) => { PHP = 1e6; dead = false; blocking = false; A.hp = A.maxHp; C.hp = C.maxHp;
    if (C.telegraphT > 0 && Math.hypot(C.x - px, C.z - pz) > 2.05) far++;
    if (k > 240 && k % 6 === 0) { const sp = C._gs; if (!sp) { n++; worst = 99; return false; } n++; const dd = Math.hypot(C.x - sp.x, C.z - sp.z); worst = Math.max(worst, dd); if (dd <= 1) near++;
      const ax = px - A.x, az = pz - A.z, al = Math.hypot(ax, az) || 1; lineD.push(Math.abs((C.x - A.x) * az - (C.z - A.z) * ax) / al); }
    { const R = C.limbs.person; if (k > 240 && k % 6 === 0 && R && R._gdK > .95) { const B = R.B; R.root.parent.updateMatrixWorld(true); const V = () => new THREE.Vector3(), gy = foeY(C);
      const l = B.anL.getWorldPosition(V()), r = B.anR.getWorldPosition(V()), f = V().set(px - C.x, 0, pz - C.z).normalize();
      stance.push({ l: +(l.y - gy).toFixed(3), r: +(r.y - gy).toFixed(3), fwd: +l.clone().sub(r).dot(f).toFixed(2) }); } }
    return false; }, 900);
  const guarded = A._guardBy === C;
  // its guard broken: a plain blade for the 1.5 s stagger and 6 s after, then it guards again
  C._guardBroke = playClockS; const broke = foeGuardSpot(C, targetOf(C), ZE) == null;
  C._guardBroke = playClockS - 7.6; C._gsAt = null; const back = foeGuardSpot(C, targetOf(C), ZE) != null;
  // with you on its heels it takes its turn
  px = C.x + 1.4; pz = C.z; let tell = false; _drive(() => { PHP = 1e6; dead = false; blocking = false; if (C.telegraphT > 0) { tell = true; return true; } return false; }, 300);
  _drop(C); _drop(A);
  return { stance: stance.slice(-4), stanceN: stance.length, stanceOk: stance.every(p => p.l > 0 && p.r > 0 && p.l < .15 && p.r < .15 && Math.abs(p.l - p.r) < .03 && p.fwd > .25), n, near, worst: +worst.toFixed(2), far, guarded, broke, back, tell, lineMax: lineD.length ? +Math.max(...lineD).toFixed(2) : null }; });
console.log(' guard', JSON.stringify(guard));
check(`a Captain guards its archer: within 1 m of its spot in ${guard.near} of ${guard.n} samples (≥ 90%), off the line by ${guard.lineMax} m at most, no tell from beyond 2 m (${guard.far})`, guard.n >= 20 && guard.near >= guard.n * .9 && guard.guarded && guard.far === 0, guard);
check(`at its spot it sets its feet, the left ${guard.stance.length ? guard.stance[0].fwd : '–'} m forward, both on the ground (S2854, foeGuardStance)`, guard.stanceN >= 5 && guard.stanceOk, guard.stance);
check('its guard broken it fights as a blade for 7.5 s, then guards again; within 2 m it takes its turn', guard.broke && guard.back && guard.tell, guard);

// 5. S2851 — four wolves: one works round to your back and follows you as you turn, never two behind you; every tell from outside your view is cued
const wolves = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z; yaw = 0;
  const P = _ring('Wolf', 4, 4.2); const prevT = P.map(() => 0); let maxBehind = 0, rawMax = 0, oneBehind = 0, samples = 0, starts = 0, offStarts = 0, offCued = 0, seenCuedUnseen = 0;
  const off = (e) => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz) || 1; return Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))); };
  _drive((k) => { PHP = 1e6; dead = false; blocking = false; P.forEach(e => { e.hp = e.maxHp; e.alert = true; });
    if (k > 600) yaw += 0.35 / 60; /* you turn at 0.35 rad/s for the last 10 s */
    P.forEach((e, i) => { if (e.telegraphT > prevT[i] + 1e-6) { starts++; const of = off(e); e._tellIn = Math.PI - of < FOE_ROLES.back; const cued = e._cueAt != null && Math.abs(e._cueAt - playClockS) < 1e-6;
        if (of > Math.PI / 4 + .02) { offStarts++; if (cued && e._cueUnseen) offCued++; } else if (of < Math.PI / 4 - .02 && cued && e._cueUnseen) seenCuedUnseen++; } prevT[i] = e.telegraphT; });
    if (k > 240 && k % 5 === 0) { samples++; const B = P.filter(e => Math.hypot(e.x - px, e.z - pz) < 6 && Math.abs(foeBackOff(e, targetOf(e))) < FOE_ROLES.back); const b = B.filter(e => !(e.telegraphT > 0) || e._tellIn).length; /* a blow begun outside the arc that you turn your back into is yours, not a flank */ maxBehind = Math.max(maxBehind, b); rawMax = Math.max(rawMax, B.length); if (b === 1) oneBehind++; }
    return false; }, 1200);
  P.forEach(_drop); return { samples, maxBehind, rawMax, oneBehind, starts, offStarts, offCued, seenCuedUnseen }; });
console.log(' wolves', JSON.stringify(wolves));
check(`four wolves: never two behind you (${wolves.maxBehind} at most; ${wolves.rawMax} with a blow you turned into), one there in ${wolves.oneBehind} of ${wolves.samples} samples as you turn`, wolves.samples > 100 && wolves.maxBehind <= 1 && wolves.oneBehind >= wolves.samples * .3, wolves);
check(`every tell from outside your view is cued (${wolves.offCued} of ${wolves.offStarts}; ${wolves.starts} tells), none in view (${wolves.seenCuedUnseen})`, wolves.offStarts >= 2 && wolves.offCued === wolves.offStarts && wolves.seenCuedUnseen === 0, wolves);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
