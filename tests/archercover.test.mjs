// Session 2845 — foes and bosses B (Michael's B on #2204, docs/design/foes-and-bosses.md), 2 of 7: archers in cover. An archer
// shoots from 8–20 m, stands behind the nearest solid within 8 m that breaks your line, steps out for a 0.7 s draw and goes back
// after it looses; within 6 m it backs off, and after 3 s draws a knife and takes a melee turn (archerStep, js/74-strikes.js).
// Driven by the game's own loop at fixed 1/60 ticks in open ground outside Dunmore, by day, with a 1.2 m post set down as cover.
// Session 2867: below ground the same for the Phantom, the Wraith and the Fire Elemental, behind a gate's piers (section 4).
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
  window._open = () => { const t = WORLD.siteAnywhere('dunmore');
    for (let a = 0; a < 96; a++) { const b = (a % 16) * Math.PI / 8, r = 140 + Math.floor(a / 16) * 30, x = t.x + Math.sin(b) * r, z = t.z + Math.cos(b) * r; let ok = true;
      for (let i = -24; i <= 24 && ok; i++) for (let j = -24; j <= 24; j++) if (solidAt(x + i * .5, z + j * .5)) { ok = false; break; }
      for (let i = -2; i <= 30 && ok; i += 2) for (let j = -6; j <= 6; j += 3) if (worldH(x + i, z + j) < .5) { ok = false; break; } /* dry land to 30 m east: a foe cannot step into the sea */
      if (ok) return { x, z }; } return null; };
});

// 1. an archer 14 m off with a post 1.5 m from it toward you: it hides, steps out to draw, looses on a clear line, goes back
const cov = await page.evaluate(() => { forceTime(12); _clear(); const o = _open(); if (!o) return { none: true };
  px = o.x; pz = o.z; yaw = 0; const ax = o.x + 14, az = o.z;
  const post = { cx: ax - 1.6, cz: az, rx: .6, rz: .6 }; STATIC_SOL.push(post);
  const e = _spawn('Bandit Archer', ax + 3, az + 2); e.alert = true;
  let hid = 0, waited = 0, drawAt = null; const draws = [], looses = []; let lastL = null, clearAtLoose = 0, firstHide = null; const pose = [];
  _drive((n) => { PHP = 1e6; dead = false; blocking = false;
    const t = playClockS; const clear = archerClear(e.x, e.z, PLAYER_TARGET, solidAt);
    if (e._draw != null && drawAt == null) drawAt = t; if (e._draw == null && drawAt != null) { draws.push(drawAt); drawAt = null; }
    if (e._loosedAt != null && e._loosedAt !== lastL) { lastL = e._loosedAt; looses.push(t); if (clear) clearAtLoose++; }
    if (n > 240 && e._draw == null && e._arcOut == null) { waited++; if (!clear) hid++; }
    if (!clear && firstHide == null) firstHide = t;
    if (e._draw != null && e._draw < .12) { const P = e.limbs.person, B = P.B, top = P.root.parent; top.updateMatrixWorld(true); const V = () => new THREE.Vector3();
      const sh = B.shL.getWorldPosition(V()), wl = B.wrL.getWorldPosition(V()).sub(sh).setY(0).normalize(), to = V().set(px - e.x, 0, pz - e.z).normalize();
      const W = P.weapon; const ax = P._bowAx.clone().applyQuaternion(W.getWorldQuaternion(new THREE.Quaternion()));
      pose.push({ aim: +wl.dot(to).toFixed(3), up: +Math.abs(ax.y).toFixed(3), cheek: +B.wrR.getWorldPosition(V()).distanceTo(B.head.getWorldPosition(V())).toFixed(2), elBack: +B.elR.getWorldPosition(V()).sub(B.wrR.getWorldPosition(V())).dot(to).toFixed(3) * -1 }); }
    return false; }, 900);
  const out = { hid, waited, looses: looses.length, clearAtLoose, firstHide: firstHide == null ? null : +(firstHide - 0).toFixed(2), knife: !!e._knife, pose: pose.slice(-6),
    d: +Math.hypot(e.x - px, e.z - pz).toFixed(2), cov: e._cov && e._cov.p ? { x: +(e._cov.p.x - ax).toFixed(2), z: +(e._cov.p.z - az).toFixed(2) } : null };
  // the draw: from its start to the loosing
  out.drawGaps = looses.map(l => { const s = draws.filter(d => d <= l + 1e-6).pop(); return s == null ? null : +(l - s).toFixed(2); });
  _drop(e); STATIC_SOL.splice(STATIC_SOL.indexOf(post), 1); return out; });
console.log(' cover', JSON.stringify(cov));
check(`behind a post it hides between shots (${cov.hid} of ${cov.waited} waiting ticks out of your line)`, !cov.none && cov.cov && cov.waited > 60 && cov.hid >= cov.waited * .8, cov);
// S2853 — the draw's pose (foeBowPose, js/32-people.js): at full draw the bow arm points at you, the bow stands upright and the right hand is at the cheek
// S2902: the bow canted FOE_BOW.cant off plumb (0.3 rad: |up| 0.955), and the drawing elbow behind the string hand, away from you
{ const P = cov.pose || [], w = (f) => P.length ? Math.min(...P.map(f)) : 0, hi = (f) => P.length ? Math.max(...P.map(f)) : 1, c = await g.page.evaluate(() => FOE_BOW.cant);
  check(`at full draw the bow arm is on you (cos ${w(p => p.aim)}), the bow canted ${c} rad (|up| ${w(p => p.up)}–${hi(p => p.up)}), the string hand by the head (${P.length ? Math.max(...P.map(p => p.cheek)) : '–'}) and the elbow behind it (${w(p => p.elBack)} m)`,
    P.length >= 3 && w(p => p.aim) > .97 && w(p => p.up) > Math.cos(c + .08) && hi(p => p.up) < Math.cos(c - .08) && Math.max(...P.map(p => p.cheek)) < .3 && w(p => p.elBack) > .03, P.slice(0, 4)); }
check(`it steps out and looses on a clear line (${cov.looses} loosings in 15 s, ${cov.clearAtLoose} clear), each after a 0.7 s draw (${cov.drawGaps})`, cov.looses >= 3 && cov.clearAtLoose === cov.looses && cov.drawGaps.every(x => x != null && x >= .68 && x <= 2.3), cov);

// 2. open ground, no cover: it keeps 8–20 m and shoots
const open = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z;
  const e = _spawn('Bandit Archer', o.x + 25, o.z); e.alert = true; let n0 = 0, lastL = null; const ds = [];
  _drive((n) => { PHP = 1e6; dead = false; if (n > 300) ds.push(Math.hypot(e.x - px, e.z - pz)); if (e._loosedAt != null && e._loosedAt !== lastL) { lastL = e._loosedAt; n0++; } return false; }, 720);
  const r = { looses: n0, dMin: +Math.min(...ds).toFixed(2), dMax: +Math.max(...ds).toFixed(2), cover: !!(e._cov && e._cov.p) }; _drop(e); return r; });
console.log(' open', JSON.stringify(open));
check(`with no cover it closes from 25 m to 8–20 m and shoots (${open.looses} loosings; ${open.dMin}–${open.dMax} m)`, open.looses >= 2 && open.dMin >= 7.9 && open.dMax <= 20.1 && !open.cover, open);

// 3. you close to 4 m and stay on it: it backs off for 3 s, then the knife, and a melee tell; past 10 m the bow again
const knife = await page.evaluate(() => { _clear(); const o = _open(); px = o.x; pz = o.z;
  const e = _spawn('Bandit Archer', o.x + 4, o.z); e.alert = true; let knifeAt = null, tellAt = null, backed = 0, x0 = e.x; const t0 = playClockS;
  _drive((n) => { PHP = 1e6; dead = false; blocking = false;
    const dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz) || 1; if (knifeAt == null) { px = e.x - dx / d * 4; pz = e.z - dz / d * 4; }
    if (e._knife && knifeAt == null) { knifeAt = playClockS - t0; backed = +Math.hypot(e.x - x0, e.z - o.z).toFixed(2); }
    if (knifeAt != null && e.telegraphT > 0 && tellAt == null) tellAt = playClockS - t0;
    return tellAt != null; }, 600);
  const melee = foeTurnMelee(e), alert = e.alert;
  px = e.x - 14; pz = e.z; _drive(() => { PHP = 1e6; dead = false; return false; }, 30);
  const r = { knifeAt: knifeAt == null ? null : +knifeAt.toFixed(2), tellAt: tellAt == null ? null : +tellAt.toFixed(2), backed, melee, alert, after: !!e._knife, agg: !!e._agg };
  _drop(e); return r; });
console.log(' knife', JSON.stringify(knife));
check(`within 6 m it backs off (${knife.backed} m) and draws its knife after 3 s (${knife.knifeAt} s), then winds up a blow (${knife.tellAt} s) as a melee turn`, knife.knifeAt >= 2.9 && knife.knifeAt <= 3.4 && knife.backed > 5 && knife.tellAt != null && knife.melee && knife.alert, knife);
check('past 10 m it puts the knife away and goes back to the bow', !knife.after && knife.agg, knife);
// 4. S2867 — below ground: a gate's Phantom (seed 4021, Gaoth's) at its own place, you 14 m off on a clear line with a pier or a wall's
// end within 8 m of it. It hides behind it, steps out to loose its orb after the 0.7 s draw, and within 6 m backs off, then closes as a blade.
await page.evaluate(() => { window._prevDScene = typeof dScene !== 'undefined' ? dScene : null; });
await page.evaluate(() => { level = 6; goToDungeon(Object.assign({}, PORTALS[0], { theme: 'deep', seed: 4021, size: 'medium', interior: 'cave', zone: 'world', tutorial: false })); });
for (let k = 0; k < 40 && !(await page.evaluate(() => activeZoneId === 'dungeon' && scene === dScene && dScene !== window._prevDScene)); k++) await page.waitForTimeout(500);
await page.waitForTimeout(1500);
const dun = await page.evaluate(() => { const rs = ENEMIES.filter(e => !e.dead && e.ranged && e.floor === 1); const out = { n: rs.length };
  const free = (x, z) => !dSolid(x, z) && !dSolid(x + .4, z) && !dSolid(x - .4, z) && !dSolid(x, z + .4) && !dSolid(x, z - .4);
  let S = null;
  for (const f of rs) { if (S) break; const ex = f.homeX ?? f.x, ez = f.homeZ ?? f.z; if (!free(ex, ez)) continue;
    for (let i = 0; i < 48 && !S; i++) { const a = i * Math.PI / 24, x = ex + Math.sin(a) * 14, z = ez + Math.cos(a) * 14; if (!free(x, z) || !archerClear(ex, ez, { x, z }, dSolid)) continue;
      f.x = ex; f.z = ez; if (archerFindCover(f, { x, z }, dSolid, (cx, cz) => archerClear(cx, cz, { x: ex, z: ez }, dSolid))) S = { f, x, z, ex, ez }; } }
  if (!S) return out; const e = S.f; out.name = e.name;
  for (const x of ENEMIES) if (x !== e && !x.dead) { x.dead = true; x._tmp = true; }
  const stage = () => { e.x = S.ex; e.z = S.ez; px = S.x; pz = S.z; jumpY = 0; currentFloor = 1; e.alert = true; e._cov = null; e._draw = null; e._knife = false; e._shotT = 0; e.atkCd = 0; e.telegraphT = 0; e.fleeT = 0; e._fleeTriggered = true; };
  stage(); let hid = 0, waited = 0, drawAt = null, lastL = null; const ds = [], gaps = []; let orbs = 0;
  _drive((n) => { PHP = 1e6; dead = false; blocking = false; ROLL = null; const clear = archerClear(e.x, e.z, { x: px, z: pz }, dSolid);
    if (e._draw != null && drawAt == null) drawAt = playClockS;
    if (n > 240 && e._draw == null && e._arcOut == null) { waited++; if (!clear) hid++; }
    if (e._loosedAt != null && e._loosedAt !== lastL) { lastL = e._loosedAt; ds.push(+Math.hypot(e.x - px, e.z - pz).toFixed(1)); gaps.push(drawAt == null ? null : +(playClockS - drawAt).toFixed(2)); orbs += BALLS.filter(b => b.userData.isEnemyOrb && b.userData.life > Math.hypot(e.x - px, e.z - pz) / 5).length > 0 ? 1 : 0; }
    if (e._draw == null) drawAt = null; return false; }, 900);
  Object.assign(out, { hid, waited, ds, gaps, orbs });
  stage(); { const a = Math.atan2(S.ex - S.x, S.ez - S.z); for (let r = 4; r <= 4.5; r += .1) { const x = S.ex - Math.sin(a) * r, z = S.ez - Math.cos(a) * r; if (free(x, z)) { px = x; pz = z; break; } } }
  let knifeAt = null, tellAt = null, x0 = e.x, z0 = e.z, backed = 0; const t0 = playClockS;
  _drive(() => { PHP = 1e6; dead = false; blocking = false; ROLL = null; const dx = e.x - px, dz = e.z - pz, d = Math.hypot(dx, dz) || 1;
    if (knifeAt == null && d > 4.2) { const nx = e.x - dx / d * 4, nz = e.z - dz / d * 4; if (free(nx, nz)) { px = nx; pz = nz; } }
    if (e._knife && knifeAt == null) { knifeAt = +(playClockS - t0).toFixed(2); backed = +Math.hypot(e.x - x0, e.z - z0).toFixed(2); }
    if (knifeAt != null && e.telegraphT > 0 && tellAt == null) tellAt = +(playClockS - t0).toFixed(2); return tellAt != null; }, 600);
  Object.assign(out, { knifeAt, tellAt, backed });
  for (const x of ENEMIES) if (x._tmp) { x.dead = false; x._tmp = false; } return out; });
console.log(' gate', JSON.stringify(dun));
check(`below ground a ${dun.name} hides behind a pier or a wall's end between shots (${dun.hid} of ${dun.waited} waiting ticks out of your line)`, dun.n > 0 && dun.waited > 60 && dun.hid >= dun.waited * .8, dun);
check(`it steps out and looses its orb from 8–20 m (${dun.ds}), each after a 0.7 s draw (${dun.gaps}), and the orb reaches you (${dun.orbs})`, dun.ds && dun.ds.length >= 3 && dun.ds.every(d => d >= 8 && d <= 20) && dun.gaps.every(x => x != null && x >= .68 && x <= 2.3) && dun.orbs === dun.ds.length, dun);
check(`within 6 m it backs off (${dun.backed} m), closes as a blade after 3 s (${dun.knifeAt} s) and winds up a blow (${dun.tellAt} s)`, dun.knifeAt >= 2.9 && dun.knifeAt <= 3.4 && dun.tellAt != null, dun);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
