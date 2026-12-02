// A lair cavern's master is the lair's own beast (Session 706, Michael's A on DECISION #225). It was whichever foe stood
// deepest, renamed (the critic's s482: a 49-HP Slime called *Carrigowen — Cave Bear*). The deepest foe now gives up its place
// and is built again on the open world's body for the lair's kind, with that kind's numbers at the cavern's scale.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const KINDS = ['Marsh Hag', 'Frost Troll', 'Ash Wight', 'Cave Bear', 'Ogre'];
const rows = [];
for (const [k, kind] of KINDS.entries()) {
  await page.evaluate(([kind, k]) => { window._lairBoss = null; delete (worldState.masters || {})[5100 + k];
    const p = Object.assign({}, PORTALS[0], { theme: 'deep', seed: 5100 + k, size: 'medium', interior: 'cave', zone: 'world', tutorial: false, diff: 'hard', diffScale: DIFF_SCALE.hard, lair: { place: 'Testmoor', boss: kind } });
    goToDungeon(p); }, [kind, k]);
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(400); if (await page.evaluate(() => activeZoneId === 'dungeon' && !!window._lairBoss)) break; }
  await g.spin(null, 30);
  rows.push(await page.evaluate((kind) => { const e = window._lairBoss; if (!e) return { kind, none: true };
    const D = ZONE_FOE_DEF[kind], ds = DIFF_SCALE.hard, fm = 1; /* S1058 — floor 2's ×1.5 went: the floor steps by its tier's +1 alone (the enemies-by-place sheet) */
    const T = dungeonTier(currentPortal, e.floor || 1), LT = tierLevel(T); /* S1034 — the cavern's tier, not your level (#373 A) */
    const hp = Math.round(Math.max(1, Math.round(D.hp * ds.hp * fm * enemyHpScale(T))) * 3 * (1 + LT * .08));
    const dm = D.dmg / 15 * ds.dmg * fm * enemyDmgScale(T) * 1.6 * (1 + LT * .04);
    const rig = e.limbs && (e.limbs.person || e.limbs.wolf); const root = rig && rig.root;
    e.mesh.updateMatrixWorld(true);
    /* S1546 — the body alone: since the weapon kit the rig's tree holds what the fist carries (`gear` under the right wrist), and
       a whole-tree box measured the Ogre's raised greatclub (3.63–3.67 by the idle's sway) instead of the Ogre (3.45). The club's
       top is reported as `held`, not checked here. */
    const gearOf = o => { for (let q = o; q && q !== root; q = q.parent) if (/^(gear|weapon:)/.test(q.name || '')) return true; return false; };
    const boxOf = o => { if (o.isSkinnedMesh && o.computeBoundingBox) { o.computeBoundingBox(); return o.boundingBox.clone().applyMatrix4(o.matrixWorld); }
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); };
    /* S2545 — the ceiling is a height over the floor the master stands on, so it is its top over e.baseY that must clear it (and the
       ceiling at its own spot, D_CEIL, where the cavern has one), not the box's extent: the Frost Troll's hide dips 0.15 m
       under the floor (the Cave Bear's fur 0.25), and read top to bottom it was 3.57 in a 3.6 m cavern while its head stood at 3.42 */
    let b = null, held = null, low = null; if (root) { b = new THREE.Box3(); const h = new THREE.Box3();
      root.traverse(o => { if (!o.isMesh || !o.geometry) return; const bb = boxOf(o); (gearOf(o) ? h : b).union(bb); if (!gearOf(o) && (!low || bb.min.y < low[1])) low = [o.name || o.type, bb.min.y]; }); if (!h.isEmpty()) held = +(h.max.y - b.min.y).toFixed(2); }
    const fC = D_CEIL[e.floor || 1], ceiling = fC ? fC(e.x / DCELL, e.z / DCELL) : FLOOR_HEIGHT;
    const boxes = e.mesh.children.filter(c => c.isMesh && c.geometry && c.geometry.type === 'BoxGeometry').length;
    return { kind, name: e.name, baseType: e.baseType, person: !!e.limbs.person, wolf: !!e.limbs.wolf, rigOnMesh: !!root && root.parent === e.mesh, rigE: !!rig && rig.e === e,
      hp: e.maxHp, hpWant: hp, dmgMult: +e.dmgMult.toFixed(3), dmgWant: +dm.toFixed(3), resist: JSON.stringify(e.resist) === JSON.stringify(D.resist || {}), def: e.def === (D.def || 0),
      height: b ? +(b.max.y - b.min.y).toFixed(2) : null, top: b ? +(b.max.y - (e.baseY || 0)).toFixed(2) : null, low: low && [low[0], +(low[1] - (e.baseY || 0)).toFixed(2)], held, ceiling: +ceiling.toFixed(2), oldBoxes: boxes, master: !!e.master, boss: !!e.boss, posture: e.maxPosture, floor: e.floor || 1,
      hoard: (() => { const it = worldState.masters[currentPortal.seed].hoard.items[1]; const want = it.slot === 'weapon' ? MATERIALS.find(q => q.tier === it.tier) : armorReq(it.tier, armorTypeOf(it)); return { name: it.name, tier: it.tier, reqAttr: it.reqAttr, reqVal: it.reqVal, ok: !!it.reqAttr && it.reqAttr === want.reqAttr && it.reqVal === want.reqVal && it.reqVal > 0 }; })(),
      slimeless: !e.disguised && !e.dormant && !e.isWraith && !e.ranged, inScene: !!e.mesh.parent }; }, kind));
  // Session 2866 — its poses for the phase machine and the charge (foeBossPose, 32-people.js; wgBossPose, 34-creatures.js): each staged on a
  // held play clock and posed by the bodies' own ticks for 30 frames; the bones read over its floor, the ceiling at its spot
  Object.assign(rows[rows.length - 1], { pose: await page.evaluate(() => { const e = window._lairBoss; if (!e) return null; const rig = e.limbs.person || e.limbs.wolf, B = rig.B, V = new THREE.Vector3();
    ENEMIES.forEach(x => { if (x !== e && x.mesh) x.mesh.visible = false; }); const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; invOpen = true;
    const fC = D_CEIL[e.floor || 1], ceiling = fC ? fC(e.x / DCELL, e.z / DCELL) : FLOOR_HEIGHT, z0 = e.z, C = playClockS, out = {};
    const y = b => +(b.getWorldPosition(V).y - (e.baseY || 0)).toFixed(2), feet = e.limbs.person ? ['anL', 'anR'] : ['phL', 'phR'];
    const stage = (nm, set, run) => { e._rearUntil = 0; e._openUntil = 0; e._charge = null; e.z = z0; e.mesh.rotation.set(0, 0, 0); e.mesh.position.set(e.x, e.baseY, e.z); set(); let now = performance.now();
      for (let i = 0; i < 30; i++) { now += 1000 / 60; if (run) { e.z += 13.3 / 60; e.mesh.position.set(e.x, e.baseY, e.z); } tickPeople(1 / 60, now); tickCreatures(1 / 60, now); }
      e.mesh.updateMatrixWorld(true); out[nm] = { m: rig._bpW ? rig._bpW.m : null, K: +(rig._bpK || 0).toFixed(2), head: y(B.head), wr: Math.max(y(B.wrL), y(B.wrR)), wrLow: Math.min(y(B.wrL), y(B.wrR)), foot: feet.map(f => y(B[f])), run: !!(rig.run || rig.gallop), v: +(rig.v || 0).toFixed(1), held: heldOf(), lift: rig._brLift, hbWr: hbWr(), span: +Math.abs(B.wrL.getWorldPosition(V).x - B.wrR.getWorldPosition(new THREE.Vector3()).x).toFixed(2), fwd: +Math.min(...['L', 'R'].map(x => B['wr' + x].getWorldPosition(V).z - B['sh' + x].getWorldPosition(new THREE.Vector3()).z)).toFixed(2) }; };
    /* Session 2905 — the builder's own hands where its body shows (its arms are longer than the driver's), over its floor */
    const hbWr = () => { const H = rig.hb && rig.hb.map && Object.fromEntries(rig.hb.map); if (!H || !H.wrL) return null; if (rig.hb.root) rig.hb.root.updateMatrixWorld(true); return Math.max(y(H.wrL), y(H.wrR)); };
    /* Session 2898 — what the master holds: the gear bone's long axis in the foe's frame (it faces +z here), and the weapon's top and foot over its floor */
    const heldOf = () => { if (!rig.weapon || !B.gear) return null; const el = B.gear.matrixWorld.elements, n = Math.hypot(el[4], el[5], el[6]) || 1; const bx = new THREE.Box3().setFromObject(rig.weapon);
      return { dir: [el[4] / n, el[5] / n, el[6] / n].map(v => +v.toFixed(2)), top: +(bx.max.y - (e.baseY || 0)).toFixed(2), low: +(bx.min.y - (e.baseY || 0)).toFixed(2) }; };
    try { stage('idle', () => {}); stage('rear', () => { e._rearUntil = C + BOSS_PHASES.rear * .4; }); stage('slam', () => { e._rearUntil = C + BOSS_PHASES.rear * .03; });
      stage('open', () => { e._openUntil = C + BOSS_PHASES.open * .6; }); stage('tell', () => { e._charge = { t0: C - CHARGE.tell * .8, x0: e.x, z0: e.z, ux: 0, uz: 1, along: 0 }; });
      stage('run', () => { e._charge = { t0: C - 1, x0: e.x, z0: e.z, ux: 0, uz: 1, along: 0 }; }, true); stage('after', () => {});
      /* Session 2911 — the rear again under a roof 0.6 m lower, so that the V cannot fit and the low end is posed */
      const f0 = D_CEIL[e.floor || 1]; D_CEIL[e.floor || 1] = (x, z) => (f0 ? f0(x, z) : FLOOR_HEIGHT) - .6; out.lowRoof = +(ceiling - .6).toFixed(2);
      try { stage('low', () => { e._rearUntil = C + BOSS_PHASES.rear * .4; }); } finally { if (f0) D_CEIL[e.floor || 1] = f0; else delete D_CEIL[e.floor || 1]; } }
    finally { e.z = z0; e._rearUntil = 0; e._openUntil = 0; e._charge = null; window.requestAnimationFrame = raf; invOpen = false; }
    return { ...out, ceiling: +ceiling.toFixed(2), person: !!e.limbs.person }; }) });
}
console.log(JSON.stringify(rows));
check('a cavern was entered and its master found for each of the five kinds', rows.every(r => !r.none), rows);
check('the master is named for the lair\'s beast and is that beast', rows.every(r => r.name === `Testmoor — ${r.kind}` && r.baseType === r.kind && r.master && r.boss), rows.map(r => [r.name, r.baseType]));
check('on the open world\'s body: a person\'s rig for the Hag, the Troll, the Wight and the Ogre, the bear\'s for the Cave Bear', rows.every(r => r.rigOnMesh && r.rigE && (r.kind === 'Cave Bear' ? r.wolf && !r.person : r.person && !r.wolf)), rows.map(r => [r.kind, r.person, r.wolf, r.rigOnMesh]));
check('the deepest foe\'s old body is gone (no box parts left on the group)', rows.every(r => r.oldBoxes === 0 && r.inScene), rows.map(r => [r.kind, r.oldBoxes]));
check('its health is the kind\'s at the gate\'s difficulty and floor, then ×3 the master', rows.every(r => r.hp === r.hpWant), rows.map(r => [r.kind, r.hp, r.hpWant, r.floor]));
check('its blow is the kind\'s (dmgMult so the cavern\'s 15 lands the kind\'s blow), then ×1.6 the master', rows.every(r => Math.abs(r.dmgMult - r.dmgWant) < .002), rows.map(r => [r.kind, r.dmgMult, r.dmgWant]));
check('its armour and resistances are the kind\'s, and nothing of the slot\'s ambush or range is left', rows.every(r => r.resist && r.def && r.slimeless), rows);
check('it stands under the cavern\'s ceiling: its top over its floor clears the ceiling at its spot by 0.14 m', rows.every(r => r.height > .8 && r.top <= r.ceiling - .14), rows.map(r => [r.kind, r.top, r.ceiling, r.height, r.low, r.held]));
check('its posture is from its own health', rows.every(r => r.posture >= Math.round(r.hp * .5 * .9) || r.posture >= 18), rows.map(r => [r.kind, r.hp, r.posture]));
check('the hoard\'s sword or cuirass asks what its tier asks (Session 708: it was built with no requirement)', rows.every(r => r.hoard && r.hoard.ok), rows.map(r => r.hoard));
const P = rows.map(r => [r.kind, r.pose]); const pp = rows.filter(r => r.pose && r.pose.person).map(r => r.pose), wp = rows.filter(r => r.pose && !r.pose.person).map(r => r.pose);
const footHeld = o => ['rear', 'slam', 'open', 'tell'].every(s => o[s].foot.every((f, i) => Math.abs(f - o.idle.foot[i]) < .06));
check('Session 2866: each master takes its pose for the rear, the slam, the opening, the charge\'s tell and its run, and lets it go after', rows.every(r => r.pose && ['rear', 'slam', 'open', 'tell', 'run'].every(s => r.pose[s].K > .9) && r.pose.rear.m === 'raise' && r.pose.slam.m === 'slam' && r.pose.open.m === 'open' && r.pose.tell.m === 'tell' && r.pose.run.m === 'run' && r.pose.after.K < .05), P);
check('the two-legged rear their fists up (at least 0.5 m over where they hang), and in the slam bring them below where they hang; the head lowered for the charge', pp.length === 4 && pp.every(o => o.rear.wr > o.idle.wr + .5 && o.slam.wrLow < Math.min(o.idle.wr, o.idle.wrLow) && o.tell.head < o.idle.head - .15 && o.run.head < o.idle.head - .15), pp);
// Session 2905 — the critic's 1 Dec: from in front the rear differed from the idle by less than a hand. Where the cavern has room the arms go
// up over the head in a V (the lift fitted to the roof); the Ogre, whose builder body stands near it, keeps S2866's fists by the head
check('Session 2905: where the cavern has room (the Hag, the Wight, the Troll) the rear throws the fists over the head (by 0.15 m or more), and every hand, the builder\'s where it shows, stays 0.14 m under the roof', pp.length === 4 && pp.filter(o => o.rear.lift === 1 && o.rear.wr > o.rear.head + .15).length >= 3 && pp.every(o => typeof o.rear.lift === 'number' && Math.max(o.rear.wr, o.rear.hbWr || 0) <= o.ceiling - .14), pp.map(o => [o.rear.lift, o.rear.head, o.rear.wr, o.rear.hbWr, o.ceiling]));
// Session 2911 — the Ogre's rear from in front: with no room for the V its rear was S2866's fists by the head, the hands behind it (0.46 m) and the
// club cocked out of sight, so from in front it differed little from its idle. Where the V does not fit, its low end is now a spread: the arms
// thrown out wide and a little forward, the hands at the head's height, lifted toward the V as far as the roof allows
check('Session 2911: under a roof with no room for the V (0.6 m lower: the Troll and the Ogre) the master spreads its arms: the wrists 1.5 times as far apart as at rest, ahead of the shoulders, over where they hang by 0.5 m, and 0.14 m under that roof', pp.length === 4 && pp.filter(o => o.low && o.low.lift < 1).length >= 2 && pp.filter(o => o.low && o.low.lift < 1).every(o => o.low.span >= 1.5 * o.idle.span && o.low.fwd >= 0 && o.low.wrLow > o.idle.wr + .5 && Math.max(o.low.wr, o.low.head) <= o.lowRoof - .14), pp.map(o => o.low && [o.low.lift, o.idle.span, o.low.span, o.low.fwd, o.low.wrLow, o.idle.wr, o.lowRoof]));
check('the Cave Bear rears on its hind legs (its head 0.7 m higher, its forepaws off the floor by 1 m) and carries its head low to charge', wp.length === 1 && wp.every(o => o.rear.head > o.idle.head + .7 && o.rear.wrLow > o.idle.wrLow + 1 && o.tell.head < o.idle.head - .2 && o.run.head < o.idle.head - .2), wp);
check('through every pose the feet stay where they stood (within 6 cm), and the rear\'s head and fists clear the ceiling by 0.14 m', rows.every(r => r.pose && footHeld(r.pose) && Math.max(r.pose.rear.head, r.pose.rear.wr) <= r.pose.ceiling - .14), P);
check('the charge is run, not slid: 13.3 m/s reads as its run or gallop (tickPeople took more than 12 m/s for a jump)', rows.every(r => r.pose && r.pose.run.run && r.pose.run.v > 12), P);
const hp2 = pp.filter(o => o.idle.held);
check('Session 2898: a master\'s weapon follows its blow: cocked back as it rears, over and down onto the floor in front in the slam (not through it), trailed back for the charge, upright again after; under the roof throughout', hp2.length >= 1 && hp2.every(o => o.idle.held.dir[2] > -.2 && o.rear.held.dir[2] < -.4 && o.slam.held.dir[2] > .4 && o.slam.held.dir[1] < .1 && o.slam.held.low > -.12 && o.slam.held.low < .35 && o.tell.held.dir[2] < -.4 && o.after.held.dir[1] > .5 && ['rear', 'slam', 'open', 'tell'].every(s => o[s].held.top <= o.ceiling - .14)), hp2.map(o => ({ ceiling: o.ceiling, ...Object.fromEntries(['idle', 'rear', 'slam', 'open', 'tell', 'run', 'after'].map(s => [s, o[s].held])) })));
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
