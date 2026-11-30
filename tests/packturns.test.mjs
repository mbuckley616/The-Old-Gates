// Session 2839 — foes and bosses B (Michael's B on #2204, docs/design/foes-and-bosses.md), the turns. Four Bandits round you
// used to be four tells at once. Now at most 2 melee foes hold a turn on one target (the tell, the blow's recovery and 0.6 s
// after), the rest hold a ring 3.5–5 m off, the turn passes to whoever waited longest, a foe you strike takes a free turn, and
// no more than 2 archers shoot, 0.8 s apart. Driven by the game's own loop at fixed 1/60 ticks, outside Dunmore, by day.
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
  window._spawn = (kind, x, z) => { const e = unlockFoe(buildZoneEnemy(WORLD.scene, [], x, z, kind, null)); ZONES.world.enemies.push(e); return e; };
  window._drop = (e) => { e.dead = true; WORLD.scene.remove(e.mesh); const L = ZONES.world.enemies; L.splice(L.indexOf(e), 1); };
  window._clear = () => { for (const e of ZONES.world.enemies.slice()) if (!e.dead && !e.isBoss) _drop(e); };
  // an open spot: no solid within 9 m of it
  window._open = () => { const t = WORLD.siteAnywhere('dunmore');
    for (let a = 0; a < 40; a++) { const x = t.x + 150 + (a % 8) * 23, z = t.z + 150 + Math.floor(a / 8) * 23; let ok = true;
      for (let i = -12; i <= 12 && ok; i++) for (let j = -12; j <= 12; j++) if (currentZoneSolid(x + i * .5, z + j * .5)) { ok = false; break; }
      if (ok) return { x, z }; } return null; };
  window._ring = (kind, n, r) => { const out = []; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + .3; const e = _spawn(kind, px + Math.sin(a) * r, pz + Math.cos(a) * r); e.alert = true; out.push(e); } return out; };
});

// 1. four Bandits at 2.5 m, ten seconds
const melee = await page.evaluate((cap) => { forceTime(12); _clear(); const o = _open(); if (!o) return { none: true };
  px = o.x; pz = o.z; yaw = 0; const keep = FOE_TURNS.melee; FOE_TURNS.melee = cap;
  const P = _ring('Bandit', 4, 2.5); let maxTell = 0, maxHeld = 0; const took = new Set(); const ringD = []; let tells = 0;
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
  const P = _ring('Bandit', 4, 2.5); let maxTell = 0; _drive(() => { PHP = 1e6; dead = false; maxTell = Math.max(maxTell, P.filter(e => e.telegraphT > 0).length); return false; }, 600);
  FOE_TURNS.melee = keep; P.forEach(_drop); return maxTell; });
console.log(' with no cap, the most tells at once:', before);
check(`four Bandits round you: at most 2 tells at once (${melee.maxTell}; ${before} with no cap) and 2 turns held (${melee.maxHeld})`, !melee.none && melee.maxTell <= 2 && melee.maxHeld <= 2 && melee.maxHeld >= 1, melee);
check(`the turn passes: all four wound up inside ten seconds (${melee.took} of 4)`, melee.took === 4, melee);
check(`the ones waiting hold the ring 3.5–5 m off (${melee.inRing} of ${melee.ringN} samples in 3.3–5.3 m; ${melee.ringMin}–${melee.ringMax})`, melee.ringN >= 10 && melee.inRing >= melee.ringN * .85, melee);

// 2. a foe you strike takes a free turn
const drawn = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z;
  const P = _ring('Bandit', 4, 2.5); let held = -1, w = null;
  _drive(() => { PHP = 1e6; dead = false; const h = P.filter(e => foeTurnHeld(e)); if (h.length === 2) { w = P.find(e => !foeTurnHeld(e)); held = h.length; return true; } return false; }, 600);
  if (!w) { P.forEach(_drop); return { none: true }; }
  const shut = !foeTurnOpen(w, ZE); w.hp = w.maxHp * 10; w.maxHp *= 10; applyMeleeDamage(w, 1); const open = foeTurnOpen(w, ZE);
  P.forEach(_drop); return { held, shut, open }; });
console.log(' drawn', JSON.stringify(drawn));
check('with two turns held a third waits, and striking it gives it a turn at once', !drawn.none && drawn.shut && drawn.open, drawn);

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
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
