// Riding (Session 2989; Michael's A on #2371, docs/design/riding.md), the page's first slice: the mounted mode and its gaits. E mounts
// the beast you face within 2.5 m in 0.6 s and dismounts in 0.4 s; W and S step through stand, walk 1.7, trot 4.0 and canter 7.5 m/s;
// Shift at a canter gallops at the kind's speed (a Gatelands horse 12) on the beast's bar, 100 drained at 8 a second; the eye at 2.5 m;
// no roll, no jump, no swing from the saddle; the km ridden counts; the beast is the character's (SS_CHAR_WS).
// Driven through the game's own loop; speeds read per frame against the frame's own dt, so the runner's frame rate does not matter.
import { boot, check } from './lib/game.mjs';
const g = await boot({ dpr: .5 }); const { page } = g; /* half the pixels: the suite reads rules, not the picture */
await g.intoWorld();
const stop = g.keepAlive();
// the shard's runners draw a frame in seconds on software GL, so the suite waits on conditions, never on a count of frames
// what holds the player's step (the loop's early return, 90-main.js): a quest's popup on a slow runner can open mid-suite and freeze a
// mount's 0.6 s, as it should; held() names it and clear() closes the popups a test may meet, as g.hide() does
const held = () => page.evaluate(() => { const q = document.getElementById('quest-popup'); return { qpop: !!(q && q.style.display === 'flex'), dlgOpen, luOpen, hubOpen, invOpen, shopOpen, lootOpen, nbOpen, intro: _introFadeActive, book: isBookOpen() }; });
const clear = async () => { await g.hide(); await page.evaluate(() => { const q = document.getElementById('quest-popup'); if (q && q.style.display === 'flex' && typeof closeQuestUpdatePopup === 'function') closeQuestUpdatePopup(); }); };
const until = (fn, ms = 120000) => page.waitForFunction(fn, null, { timeout: ms, polling: 100 }).catch(() => {});
// a heading with 120 m of open ground ahead, and the beast given 2 m to the right of it
// S2991: on firm open ground outside any town's pad and off the roads (a pad is a walk, a road the Gatelands horse's +10%), clear weather
const set = await page.evaluate(() => {
  const wx = WORLD.wx; wx.type = 'clear'; wx.next = 'clear'; wx.k = 1; wx.cover = 0;
  const firm = (x, z) => { const G = mountGroundAt('gatelands', x, z); return G.m === 1 && !G.pad; };
  let best = null, at = null;
  for (let r = 0; r <= 400 && best == null; r += 20) for (let k = 0; k < (r ? 16 : 1) && best == null; k++) { const ox = px + Math.cos(k / 16 * 6.283) * r, oz = pz + Math.sin(k / 16 * 6.283) * r;
    for (let a = 0; a < 16 && best == null; a++) { const y = a * Math.PI / 8, fx = -Math.sin(y), fz = -Math.cos(y); let ok = true;
      for (let s = 0; s <= 120 && ok; s += 2) { const x = ox + fx * s, z = oz + fz * s; if (currentZoneSolid(x, z)) ok = false; else if (s <= 60 && (!firm(x, z) || Math.atan2(Math.abs(activeTerrainH(x + fx * 2, z + fz * 2) - activeTerrainH(x, z)), 2) > .5)) ok = false; }
      if (ok) { best = y; at = { x: ox, z: oz }; } } }
  if (at) { px = at.x; pz = at.z; jumpY = activeTerrainH(px, pz); }
  yaw = best == null ? 0 : best; const R = mountGive('gatelands');
  window._mdt = []; const o = mountAfter; window._mAfterOrig = o;
  mountAfter = function (dt, x0, z0, want) { const r = o.apply(this, arguments); window._mdist = (window._mdist || 0) + (MOUNT.on ? Math.hypot(px - x0, pz - z0) : 0); if (MOUNT.on) window._mdt.push({ dt, d: Math.hypot(px - x0, pz - z0), gait: MOUNT.gait, gallop: MOUNT.gallop, stam: MOUNT.stam }); return r; };
  return { yaw, open: best != null, R: { ...R } };
});
// face it and press E
await page.evaluate(() => { const R = worldState.mount; yaw = Math.atan2(-(R.x - px), -(R.z - pz)); });
await clear(); await g.frames(2);
const up = await page.evaluate(() => ({ prompt: mountPrompt(), took: mountInteract(), tr: MOUNT.tr }));
await until(() => MOUNT.on && _eyeHeightCur > 2.47);
const on = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, at: Math.hypot(px - R.x, pz - R.z), eye: +_eyeHeightCur.toFixed(2), body: !!(MOUNT.g && MOUNT.g.parent === WORLD.scene && MOUNT.rig), hcKey: MOUNT.rig && MOUNT.rig.hcKey,
  roll: startRoll(performance.now() / 1000, {}), prompt: mountPrompt(), row: document.getElementById('mntrow').style.display }; });
console.log(JSON.stringify({ set, up, on }));
check('E facing the beast within 2.5 m mounts it, the prompt naming it', set.open && up.took && up.tr === 'up' && /Gatelands horse — Press 'E' to mount/.test(up.prompt), { set, up });
check('mounted: you sit where it stood, the eye at 2.5 m, its body in the world keyed mount:<charId>, the beast\'s bar shown, no roll', on.on && on.at < .01 && Math.abs(on.eye - 2.5) < .05 && on.body && /^mount:/.test(on.hcKey) && on.roll === false && on.row === '' && /E to dismount/.test(on.prompt), on);
// S2992 — your own body astride (the bodies builder): in third person the builder's body sits the saddle, its pelvis on the horse's back
// (1.45 m at its build of 1.6) plus RIDE.pad, the knees out round the barrel; on main it stood in the horse, the pelvis at a standing 1.03
await page.evaluate(() => { thirdPerson = true; });
await g.frames(12);
/* S3002 — the skirt is seated once the horse's kit body is built and you have sat three full frames: on a slow runner that comes after 12 frames (CI, #2408), so wait on it */
await until(() => { const H = TP.rig && TP.rig.rig.hb; return !!(H && H.rideSkirt); }, 240000);
/* S3011 — your own beast's reins (the bodies builder): one strap of five spans from the bit's rings to the hands as they are drawn this frame
   (the palms in third person, the fists in first, carried to the world), or laid along the neck onto its crest with nobody up; on main no
   rein was drawn. Read from the strap's own points (the middle of each end's pair), so no frames of their own: the suite's frames lay it */
const reinsRd = () => page.evaluate(() => { const m = TP_REINS.m, G = MOUNT.g, B = MOUNT.rig; if (!m || !G || !B) return { m: !!m };
  const pa = m.geometry.attributes.position, n = RIDE_TACK.n, a = new THREE.Vector3(), b = new THREE.Vector3(); G.updateMatrixWorld(true);
  const at = k => a.fromBufferAttribute(pa, k).add(b.fromBufferAttribute(pa, k + 1)).multiplyScalar(.5).applyMatrix4(G.matrixWorld).clone();
  const end = k => at(2 * (k * (n + 1) + n)), ends = [at(0), end(1), end(2), end(4)], L = new THREE.Vector3(), R = new THREE.Vector3(); reinsBit(B, L, R);
  const want = [new THREE.Vector3(), new THREE.Vector3()], w = tpRideW(); let how = 'crest';
  if (w >= 1 && thirdPerson) { const pl = kidPalm(TP.rig.rig, 'L'), pr = kidPalm(TP.rig.rig, 'R'); if (pl && pr) { want[0].copy(pl.p); want[1].copy(pr.p); how = 'palms'; } }
  else if (w >= 1) { tpReinsFist(vmSword.userData.fistL, want[0]); tpReinsFist(vmSword, want[1]); how = 'fists'; }
  else { tpReinsSpot(B, 0, 1, want[0]); tpReinsSpot(B, 0, -1, want[1]); }
  const cm = v => +(v * 100).toFixed(1);
  return { m: true, vis: m.visible, under: m.parent === G, how, bit: cm(Math.max(ends[0].distanceTo(L), ends[3].distanceTo(R))), hands: cm(Math.max(ends[1].distanceTo(want[0]), ends[2].distanceTo(want[1]))),
    back: cm(L.distanceTo(ends[1])), tris: m.geometry.index.count / 3 }; });
const reinsTp = await reinsRd();
console.log(JSON.stringify({ reinsTp }));
check('third person, mounted: the reins run from the bit\'s rings to your palms (each end within 2 cm, the hands half a metre or more behind the bit)', reinsTp.m && reinsTp.vis && reinsTp.under && reinsTp.how === 'palms' && reinsTp.bit < 2 && reinsTp.hands < 2 && reinsTp.back > 50, reinsTp);
const seat = await page.evaluate(() => { const R = TP.rig, H = MOUNT.g, by = R && R.rig.hb && R.rig.hb.P.byName, v = new THREE.Vector3();
  const at = n => { const b = by && by[n]; if (!b) return null; b.getWorldPosition(v); return { y: +(v.y - H.position.y).toFixed(3), x: v.x, z: v.z }; };
  const p = at('pelvis.L'), kl = at('lowerleg01.L'), kr = at('lowerleg01.R'); thirdPerson = false;
  const H2 = R && R.rig.hb, skSig = () => { let t = 0; H2 && H2.P.root.traverse(o => { if (!o.isSkinnedMesh || !HB_RIDE_SKIRT.re.test(o.name)) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) t += pa.getY(i); }); return +t.toFixed(4); };
  const skirt = H2 && { seated: !!H2.rideSkirt, N: H2.rideSkirtN, kept: H2.rideKeep ? H2.rideKeep.length : 0, sig: skSig() };
  const slung = R && { w: EQ.weapon && EQ.weapon.name, inHand: !!R.weapon, sheathed: !!R.sheathed, worn: !!(R.hbSheath && R.hbSheath.parent), at: R.sheathAt || null, SHEATHED };
  /* S3142 — each knee's joint against the hide beside it: its distance from the beast's midline less the hide's half-width at its height and
     place along the body (the kit body's skinned points in the beast's frame, metres) */
  const Bk = MOUNT.rig, hide = []; Bk && Bk.hc && Bk.hc.C.root.traverse(o => { if (o.isMesh && o.name === 'hide') hide.push(o); });
  let gaps = null;
  if (hide.length && by) { Bk.root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(Bk.root.matrixWorld).invert(), sc = new THREE.Vector3().setFromMatrixScale(Bk.root.matrixWorld), q = new THREE.Vector3(), pts = [];
    for (let i = 0; i < hide[0].geometry.attributes.position.count; i++) { hide[0].getVertexPosition(i, q); q.applyMatrix4(inv); pts.push([q.x * sc.x, q.y * sc.y, q.z * sc.z]); }
    gaps = ['lowerleg01.L', 'lowerleg01.R'].map(n => { by[n].getWorldPosition(q); q.applyMatrix4(inv); const x = q.x * sc.x, y = q.y * sc.y, z = q.z * sc.z; let w = 0;
      for (const P of pts) if (Math.abs(P[2] - z) < .05 && Math.abs(P[1] - y) < .04) w = Math.max(w, Math.abs(P[0])); return +(Math.abs(x) - w).toFixed(3); }); }
  return { skirt, slung, hb: !!by, pelvis: p && p.y, knees: kl && kr ? +Math.hypot(kl.x - kr.x, kl.z - kr.z).toFixed(3) : null, gaps, ride: !!(R && R.rig.ride), want: +(RIDE.back + RIDE.pad).toFixed(3) }; });
console.log(JSON.stringify({ seat }));
check('third person, mounted: your body sits the saddle (its pelvis within 6 cm of the horse\'s back and the pad), each knee close against the barrel (its joint 3 to 14 cm off the hide beside it, S3142; was 25 cm out)', seat.hb && seat.ride && Math.abs(seat.pelvis - seat.want) < .06 && seat.gaps && seat.gaps.every(d => d > .03 && d < .14), seat);
// S2994 — in the saddle the weapon is slung where the sheath wears it (the boot's Great Club across the back), not held up from the rein fist;
// the sheath's own state is not touched (on main the club stood up before the face from the right fist)
check('third person, mounted: the weapon is slung (worn where the sheath wears it, not in the hand), the sheath\'s state untouched', seat.slung && seat.slung.w && !seat.slung.inHand && seat.slung.sheathed && seat.slung.worn && seat.slung.SHEATHED === false, seat.slung);
// S2995 — your tunic's skirt seated on the saddle (the road rider's bake, S2300), kept to be undone: on main it hung into the saddle's blanket
check('third person, mounted: your tunic\'s skirt is seated on the saddle (laid on it), what it rewrote kept to undo', seat.skirt && seat.skirt.seated && seat.skirt.N && seat.skirt.N.laid > 0 && seat.skirt.kept > 0, seat.skirt);
// S3006 — first person in the saddle: the hand empty, the fists at the reins, as third person's (on main the club stood up the right of the frame)
const fpv = () => page.evaluate(() => ({ w: EQ.weapon && EQ.weapon.name, fists: !!(vmSword && vmSword.userData.fists), SHEATHED, rein: +FP_RIDE.k.toFixed(2) }));
/* no frames of its own: the view is rebuilt on the tick the saddle's state turns (fpRideTick), long since; CI's 900 s cap is near */
const fpUp = await fpv();
check('first person, mounted: the hand is empty at the reins (the fists, not the weapon), the sheath\'s state untouched', fpUp.w && fpUp.fists && fpUp.SHEATHED === false, fpUp);
/* S3017 — both fists: the left is buildShieldViewmodel's, and a call of it alone (fpHBCheck's rebuild, a glove changed) read the slung weapon
   in EQ.weapon and took the left fist away; on main only the right was drawn in the saddle once the hands were cut from the builder's body */
const fistL = await page.evaluate(() => { const has = () => { const f = vmSword && vmSword.userData.fistL; return !!(f && f.parent === VM_SCENE && f.visible && vmArmL && vmArmL.parent === VM_SCENE); };
  const a = has(); buildShieldViewmodel(); const b = has(); FP_HB.miss = null; fpHBCheck(); return { built: a, alone: b, check: has() }; });
check('first person, mounted: the left fist is at the reins beside the right, and stays when the off hand is rebuilt alone', fistL.built && fistL.alone && fistL.check, fistL);

// the gaits: a tap of W each, turned back to the open heading first
await page.evaluate(y => { yaw = y; }, set.yaw);
const tap = async (k) => { await page.evaluate(k => { K[k] = true; }, k); await g.frames(1); await page.evaluate(k => { K[k] = false; }, k); await g.frames(1); };
const speedAt = async (n) => { await page.evaluate(() => { window._mdt.length = 0; }); await g.frames(n);
  return page.evaluate(() => { const f = window._mdt.filter(e => e.dt > 0).map(e => e.d / e.dt).sort((a, b) => a - b); return { med: +(f[f.length >> 1] || 0).toFixed(2), n: f.length, gait: MOUNT.gait, gallop: MOUNT.gallop, stam: +MOUNT.stam.toFixed(1) }; }); };
await tap('KeyW'); const walk = await speedAt(4);
await tap('KeyW'); const trot = await speedAt(4);
await tap('KeyW'); const canter = await speedAt(4);
await page.evaluate(() => { K['ShiftLeft'] = true; window._mdt.length = 0; });
await g.frames(1);
const gal = await speedAt(6);
const drain = await page.evaluate(() => { const g = window._mdt.filter(e => e.gallop); let s = 0; for (const e of g) s += e.dt; return { dt: +s.toFixed(3), stam: +MOUNT.stam.toFixed(2) }; });
await page.evaluate(() => { K['ShiftLeft'] = false; K['Space'] = true; });
await g.frames(2);
const jump = await page.evaluate(() => { K['Space'] = false; return { onGround, gallop: MOUNT.gallop, gait: MOUNT.gait }; });
console.log(JSON.stringify({ walk, trot, canter, gal, drain, jump }));
check('W steps the gaits: walk 1.7, trot 4.0, canter 7.5 m/s', walk.gait === 1 && Math.abs(walk.med - 1.7) < .1 && trot.gait === 2 && Math.abs(trot.med - 4) < .15 && canter.gait === 3 && Math.abs(canter.med - 7.5) < .25, { walk, trot, canter });
check('Shift at a canter gallops a Gatelands horse at 12 m/s, its bar drained 8 a second', gal.gallop && Math.abs(gal.med - 12) < .4 && drain.stam < 100 && Math.abs((100 - drain.stam) - 8 * drain.dt) < 1.5, { gal, drain });
check('let go of Shift it canters again; Space does not jump from the saddle', !jump.gallop && jump.gait === 3 && jump.onGround, jump);

await tap('KeyS'); await tap('KeyS'); await tap('KeyS');
const stood = await page.evaluate(() => ({ gait: MOUNT.gait, km: worldState.mount.km, rode: window._mdist }));
const reinsFp = await reinsRd();
await page.evaluate(() => mountInteract());
await until(() => !MOUNT.on && !MOUNT.tr && _eyeHeightCur < 1.69);
const off = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, d: +Math.hypot(px - R.x, pz - R.z).toFixed(2), eye: +_eyeHeightCur.toFixed(2), vis: MOUNT.g && MOUNT.g.visible, row: document.getElementById('mntrow').style.display,
  charRow: SS_CHAR_WS.mount === 1 }; });
await page.evaluate(() => { mountAfter = window._mAfterOrig; });
console.log(JSON.stringify({ stood, off }));
check('S steps it back to a stand; every metre ridden counts into its km', stood.gait === 0 && stood.km > .005 && Math.abs(stood.km * 1000 - stood.rode) < .5, stood);
const reinsOff = await reinsRd();
console.log(JSON.stringify({ reinsFp, reinsOff }));
check('first person, mounted: the reins run from the bit\'s rings to the fists where they are drawn', reinsFp.m && reinsFp.vis && reinsFp.how === 'fists' && reinsFp.bit < 2 && reinsFp.hands < 2 && reinsFp.back > 30, reinsFp);
check('dismounted: the reins are left lying on the crest of the neck, still on the bit', reinsOff.m && reinsOff.vis && reinsOff.how === 'crest' && reinsOff.bit < 2 && reinsOff.hands < 2 && reinsOff.back > 30, reinsOff);
check('E dismounts: set down 1.2 m to its side, the eye back to a standing 1.65, the beast left standing there, the bar hidden', !off.on && Math.abs(off.d - 1.2) < .05 && Math.abs(off.eye - 1.65) < .05 && off.vis && off.row === 'none', off);
// S2994 — on the ground the drawn weapon is in the hand again
await page.evaluate(() => { thirdPerson = true; }); await g.frames(8);
const down = await page.evaluate(() => { const R = TP.rig, H = R && R.rig.hb; thirdPerson = false; let t = 0, root = false;
  H && H.P.root.traverse(o => { if (!o.isSkinnedMesh || !HB_RIDE_SKIRT.re.test(o.name)) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i += 7) t += pa.getY(i); const si = o.geometry.attributes.skinIndex; root = root || [0, 1, 2, 3].every(c => si.getComponent(0, c) === (c ? 0 : si.getComponent(0, 0))) && o.geometry.attributes.skinWeight.getComponent(0, 0) === 1 && si.getComponent(0, 0) === H.P.skeleton.bones.indexOf(H.P.byName.root); });
  return R && { w: EQ.weapon && EQ.weapon.name, inHand: !!R.weapon, sheathed: !!R.sheathed, skirt: H && { seated: !!H.rideSkirt, kept: !!H.rideKeep, sig: +t.toFixed(4), pinned: root } }; });
console.log(JSON.stringify({ down }));
check('dismounted, third person: the weapon slung for the ride is in the hand again', down && down.w && down.inHand && !down.sheathed, down);
const fpDown = await fpv();
check('dismounted, first person: the weapon is in the hand again', fpDown.w && !fpDown.fists, fpDown);
check('dismounted: the skirt let down again (its places and skin as they were, no longer pinned to the pelvis)', down && down.skirt && !down.skirt.seated && !down.skirt.kept && !down.skirt.pinned && seat.skirt && down.skirt.sig !== seat.skirt.sig, { down: down && down.skirt, seat: seat.skirt && seat.skirt.sig });
check('the beast is the character\'s (the character row of the save)', off.charRow, off);
stop();
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
