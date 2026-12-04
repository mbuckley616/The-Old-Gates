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
  return { skirt, slung, hb: !!by, pelvis: p && p.y, knees: kl && kr ? +Math.hypot(kl.x - kr.x, kl.z - kr.z).toFixed(3) : null, ride: !!(R && R.rig.ride), want: +(RIDE.back + RIDE.pad).toFixed(3) }; });
console.log(JSON.stringify({ seat }));
check('third person, mounted: your body sits the saddle (its pelvis within 6 cm of the horse\'s back and the pad), the knees apart round the barrel', seat.hb && seat.ride && Math.abs(seat.pelvis - seat.want) < .06 && seat.knees > .7, seat);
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
// S2990 — the stable and the whistle: an inn sells its island's beasts (the Gatelands' horse at 250), one at a time, and it waits by the
// door; G within reach (150 m for a green beast) brings it at a canter to 2 m off; farther, nothing hears
const buy = await page.evaluate(() => { delete worldState.mount; mountDrop(); const house = { name: 'Test Inn', exitX: px + 5, exitZ: pz, exitYaw: 0 };
  const T = mountTopics(house)[0]; const out = { resp: T.response, opts: T.follow.map(f => f.label) };
  gold = 100; out.poor = T.follow[0].fn(); out.poorRec = !!worldState.mount; out.gold0 = gold;
  gold = 300; out.paid = T.follow[0].fn(); out.gold1 = gold; const R = worldState.mount; out.rec = R && { kind: R.kind, dx: +(R.x - house.exitX).toFixed(2), dz: +(R.z - house.exitZ).toFixed(2), km: R.km };
  out.again = T.response; out.againOpts = T.follow.length; return out; });
console.log(JSON.stringify(buy));
check('an inn in the Gatelands sells a Gatelands horse at 250 gold; short of it nothing is sold; bought, it stands 2 m beside the door, and one is enough', buy.resp === "There's a Gatelands horse at 250 gold in the stable, if your road's long enough to want one." && buy.opts[0] === 'The Gatelands horse. 250 gold.' && /^250 gold, and you've 100\. A beast is bought/.test(buy.poor) && !buy.poorRec && buy.gold0 === 100 && /yours, and the road's the shorter for it\. It's waiting at the door/.test(buy.paid) && buy.gold1 === 50 && buy.rec && buy.rec.kind === 'gatelands' && buy.rec.dx === 2 && buy.rec.dz === 0 && /^You've a Gatelands horse at the door already/.test(buy.again) && buy.againOpts === 0, buy);
// S3001 — the stable speaks by the keeper's people (Finding 58): a Markman's stable joins its two beasts with 'or'
const ppl = await page.evaluate(() => ({ mark: MOUNT_LINES.markman.stable('a Fjord horse at 220 gold or a Reindeer at 180 gold'), aur: MOUNT_LINES.aurennais.poor(120, 40), old: MOUNT_LINES.oldblood.not, none: !!MOUNT_LINES.nobody }));
check('the stable\'s lines by people: Markman, Aurennais, Old Blood', ppl.mark === 'Stable\'s got a Fjord horse at 220 gold or a Reindeer at 180 gold.' && ppl.aur === 'The price is 120 gold, Master, and your purse holds 40. The house regrets it cannot write the difference.' && ppl.old === 'Then not.' && !ppl.none, ppl);
const far = await page.evaluate(y => { const R = worldState.mount; R.x = px - Math.sin(y) * 200; R.z = pz - Math.cos(y) * 200; return { ok: mountWhistle(), call: !!MOUNT.call }; }, set.yaw);
await page.evaluate(() => { const R = worldState.mount; let y = 0; for (let a = 0; a < 32; a++) { y = a * Math.PI / 16; let ok = true;
  for (let s = .5; s <= 20; s += .5) if (currentZoneSolid(px - Math.sin(y) * s, pz - Math.cos(y) * s, activeTerrainH(px - Math.sin(y) * s, pz - Math.cos(y) * s))) { ok = false; break; } if (ok) break; }
  R.x = px - Math.sin(y) * 16; R.z = pz - Math.cos(y) * 16; });
const near = await page.evaluate(() => ({ ok: mountWhistle(), call: !!MOUNT.call }));
await page.evaluate(() => { const R = worldState.mount; for (let i = 0; i < 600 && MOUNT.call; i++) mountCome(R, 1 / 60); }); /* its own step at 1/60, as the loop calls it */
const came = await page.evaluate(() => { const R = worldState.mount; return { d: +Math.hypot(R.x - px, R.z - pz).toFixed(2), call: !!MOUNT.call, lost: MOUNT.lost || 0, hit: currentZoneSolid(R.x, R.z, activeTerrainH(R.x, R.z)) }; });
console.log(JSON.stringify({ far, near, came }));
check('G at 200 m: a green beast does not hear; at 16 m it comes on at a canter and stops 2 m off', !far.ok && !far.call && near.ok && near.call && !came.call && Math.abs(came.d - 2) < .1, { far, near, came });
// S3009 — whistled, it meets a wall: it stops where it is and the line says so; come the whole way, nothing is said (S3015: walled in on
// every side, no way is found and it gives up where it stands)
const wall = await page.evaluate(() => { const R = worldState.mount, keep = currentZoneSolid, sm = window.showMsg, x0 = R.x, z0 = R.z; let msg = ''; const l0 = MOUNT.lost || 0;
  R.x = px + 10; R.z = pz; MOUNT.call = true; window.showMsg = t => { msg = t; }; currentZoneSolid = () => true;
  try { for (let i = 0; i < 30 && MOUNT.call; i++) mountCome(R, 1 / 60); } finally { currentZoneSolid = keep; window.showMsg = sm; }
  const out = { call: !!MOUNT.call, msg, d: +Math.hypot(R.x - px, R.z - pz).toFixed(2), lost: (MOUNT.lost || 0) - l0 }; R.x = x0; R.z = z0; return out; });
console.log(JSON.stringify(wall));
check('whistled into a wall it stops 10 m off and says it cannot find a way to you; come the whole way it says nothing', !wall.call && wall.d === 10 && /cannot find a way to you/.test(wall.msg) && wall.lost === 1 && !(came.lost), { wall, came });
// S3015 — the whistle finds a way: a wall between, it comes round the end and stops 2 m off, never standing in it; and the same round a
// real house in the world (the nearest standing solid with clear ground 3 m off either side and the straight line between through it)
const round = await page.evaluate(() => { const R = worldState.mount, x0 = R.x, z0 = R.z, l0 = MOUNT.lost || 0;
  const wallAt = (x, z) => Math.abs(x - (px + 5)) < .6 && Math.abs(z - pz) < 10.3; let inWall = 0, n = 0, out = {};
  const wall = { cx: px + 5, cz: pz, rx: .3, rz: 10 }; STATIC_SOL.push(wall); /* a solid of the world's own list, 0.6 by 20 m with the step's margin */
  try { R.x = px + 10; R.z = pz; out.ok = mountWhistle(); out.legs = MOUNT.path && MOUNT.path.length;
    for (; n < 1200 && MOUNT.call; n++) { mountCome(R, 1 / 60); if (wallAt(R.x, R.z)) inWall++; } } finally { STATIC_SOL.splice(STATIC_SOL.indexOf(wall), 1); }
  out.n = n; out.inWall = inWall; out.call = !!MOUNT.call; out.d = +Math.hypot(R.x - px, R.z - pz).toFixed(2); out.lost = (MOUNT.lost || 0) - l0; R.x = x0; R.z = z0; return out; });
const house = await page.evaluate(() => { const R = worldState.mount, x0 = R.x, z0 = R.z, p0 = { x: px, z: pz, y: jumpY }, l0 = MOUNT.lost || 0, sol = (x, z) => mountSolidAt(x, z);
  const cand = STATIC_SOL.filter(s => s.rx >= 2.5 && s.rz >= 2.5 && s.rx <= 12 && s.rz <= 12).sort((a, b) => Math.hypot(a.cx - px, a.cz - pz) - Math.hypot(b.cx - px, b.cz - pz));
  let pick = null; for (const s of cand.slice(0, 200)) { for (const ax of ['x', 'z']) { const o = (ax === 'x' ? s.rx : s.rz) + 3, A = { x: s.cx + (ax === 'x' ? o : 0), z: s.cz + (ax === 'z' ? o : 0) }, B = { x: s.cx - (ax === 'x' ? o : 0), z: s.cz - (ax === 'z' ? o : 0) };
      if (!sol(A.x, A.z) && !sol(B.x, B.z) && !mountLineClear(A.x, A.z, B.x, B.z)) { pick = { s, A, B }; break; } } if (pick) break; }
  if (!pick) return { found: false, cands: cand.length };
  px = pick.A.x; pz = pick.A.z; R.x = pick.B.x; R.z = pick.B.z; let hit = 0, n = 0; const t0 = performance.now(); const ok = mountWhistle(); const ms = performance.now() - t0, legs = MOUNT.path && MOUNT.path.length, opened = MOUNT.pathOpened;
  for (; n < 3000 && MOUNT.call; n++) { mountCome(R, 1 / 60); if (sol(R.x, R.z)) hit++; }
  const out = { found: true, at: { x: Math.round(pick.s.cx), z: Math.round(pick.s.cz), rx: +pick.s.rx.toFixed(1), rz: +pick.s.rz.toFixed(1) }, ok, legs, opened, ms: Math.round(ms), n, hit, call: !!MOUNT.call, d: +Math.hypot(R.x - px, R.z - pz).toFixed(2), lost: (MOUNT.lost || 0) - l0 };
  px = p0.x; pz = p0.z; jumpY = p0.y; R.x = x0; R.z = z0; MOUNT.call = false; return out; });
console.log(JSON.stringify({ round, house }));
check('whistled with a wall between, it comes round the wall\'s end and stops 2 m off, never in the wall, and says nothing', round.ok && round.legs > 1 && round.inWall === 0 && !round.call && Math.abs(round.d - 2) < .1 && round.lost === 0, round);
check('whistled from behind a house, it finds its way round and stops within 3 m, never in a solid, the way found in under 100 ms', house.found && house.ok && house.legs > 1 && house.hit === 0 && !house.call && house.d <= 3 && house.lost === 0 && house.ms < 100, house);
// S3016 — the saddlebag: the kind's bag (a Gatelands horse +40) to what you can carry, in the saddle or with it within 20 m, as the ship's hold
const bag = await page.evaluate(() => { const R = worldState.mount, x0 = R.x, z0 = R.z, on0 = MOUNT.on, out = {}; const at = d => { R.x = px + d; R.z = pz; return maxCarry(); };
  delete R.away; out.none = (() => { const k = R.kind; R.kind = 'nope'; const c = maxCarry(); R.kind = k; return c; })();
  out.near = at(2) - out.none; out.edge = at(19) - out.none; out.far = at(30) - out.none; MOUNT.on = true; out.ridden = at(0) - out.none; MOUNT.on = on0;
  R.x = px + 2; R.away = 1; out.away = maxCarry() - out.none; delete R.away; R.aboard = true; out.aboard = maxCarry() - out.none; delete R.aboard;
  const k = R.kind; R.kind = 'camel'; out.camel = maxCarry() - out.none; R.kind = k; R.x = x0; R.z = z0; return out; });
console.log(JSON.stringify({ bag }));
check('the saddlebag: +40 to your carry with your Gatelands horse beside you, at 19 m and in the saddle; none at 30 m, bolted or in a hold; a camel\'s +100', bag.near === 40 && bag.edge === 40 && bag.far === 0 && bag.ridden === 40 && bag.away === 0 && bag.aboard === 0 && bag.camel === 100, bag);
// S2991 — the ground: a road +10% for the Gatelands horse only, mud −30%, deep snow −40% but not for the reindeer, a town's pad at a walk;
// past its slope it stops (the camel 30°, the mule 42°); fast travel mounted costs half the minutes and brings the beast under you
const gr = await page.evaluate(() => { const out = {}; const wx = WORLD.wx, keep = { type: wx.type, cover: wx.cover };
  let road = null, soil = null; for (let r = 4; r < 400 && !(road && soil); r += 3) for (let a = 0; a < 24; a++) { const x = px + Math.cos(a / 24 * 6.283) * r, z = pz + Math.sin(a / 24 * 6.283) * r;
    const ri = roadInfo(x, z), on = ri && ri.d < ROAD_HALF; if (on && !road) road = { x, z }; if (!on && !soil && !stampAt(x, z) && slopeNormalY(x, z) > .8 && worldH(x, z) > 5 && !CLIMATE.sand[specBiome(x, z)] && !SITES.some(t => Math.hypot(x - t.x, z - t.z) < (t.pad || 0))) soil = { x, z }; }
  out.found = { road: !!road, soil: !!soil };
  if (road) { out.roadH = mountGroundAt('gatelands', road.x, road.z).m; out.roadM = mountGroundAt('mule', road.x, road.z).m; }
  if (soil) { wx.type = 'rain'; wx.cover = 0; out.mud = mountGroundAt('gatelands', soil.x, soil.z); wx.type = 'clear'; wx.cover = .95; out.deepH = mountGroundAt('gatelands', soil.x, soil.z).m; out.deepR = mountGroundAt('reindeer', soil.x, soil.z).m; }
  wx.type = keep.type; wx.cover = keep.cover;
  const town = SITES.find(t => MOUNT_GROUND.padKinds[t.kind] && t.pad); out.pad = town ? mountGroundAt('gatelands', town.x, town.z).pad : null;
  const keepH = activeTerrainH, x0 = px; activeTerrainH = (x, z) => (x - x0) * .7; /* a 35° rise toward +x */
  const facing = () => { yaw = -Math.PI / 2; return [-Math.sin(yaw), -Math.cos(yaw)]; }; const [fx, fz] = facing();
  out.steepCamel = mountSteep('camel', fx, fz); out.steepMule = mountSteep('mule', fx, fz); activeTerrainH = keepH; return out; });
console.log(JSON.stringify(gr));
check('a road speeds the Gatelands horse 10% and not the mule; mud takes 30% off; deep snow 40%, not for the reindeer; a town\'s pad is a walk', gr.found.road && gr.found.soil && gr.roadH === 1.1 && gr.roadM === 1 && gr.mud.m === .7 && gr.mud.why === 'mud' && gr.deepH === .6 && gr.deepR === 1 && gr.pad === true, gr);
check('a 35° rise stops the camel (30°) and not the mule (42°)', gr.steepCamel === true && gr.steepMule === false, gr);
// S3009 — in a town's pad Shift at a canter takes no gallop and spends none of the bar; the gait reads Walk, as it moves
const pg = await page.evaluate(() => { const R = worldState.mount, x0 = px, z0 = pz, t = SITES.find(t => MOUNT_GROUND.padKinds[t.kind] && t.pad && Math.hypot(t.x - px, t.z - pz) < 1500) || SITES.find(t => MOUNT_GROUND.padKinds[t.kind] && t.pad);
  px = t.x + 3; pz = t.z + 3; MOUNT.on = true; MOUNT.tr = null; MOUNT.shyT = 0; MOUNT.gait = 3; MOUNT.gallop = false; MOUNT.shiftHeld = false; MOUNT.stam = 100; K['ShiftLeft'] = true;
  let vmax = 0, gal = false; for (let i = 0; i < 60; i++) { const st = mountStep(1 / 60); if (st) vmax = Math.max(vmax, st.v); gal = gal || MOUNT.gallop; }
  const out = { site: t.name, gal, stam: +MOUNT.stam.toFixed(2), vmax: +vmax.toFixed(2), word: mountGaitWord(), pad: MOUNT.pad };
  K['ShiftLeft'] = false; MOUNT.on = false; MOUNT.gait = 0; MOUNT.pad = false; px = x0; pz = z0; return out; });
console.log(JSON.stringify(pg));
check('in a town\'s pad, Shift at a canter: no gallop, the bar unspent, held to the walk (1.7 m/s), and the gait reads Walk', !pg.gal && pg.stam === 100 && pg.vmax > 0 && pg.vmax <= 1.71 && pg.word === 'Walk', pg);
const heldBefore = await held(); await clear();
const re = await page.evaluate(() => { const R = worldState.mount; let a = 0; for (; a < 16; a++) { const x = R.x + Math.cos(a * Math.PI / 8) * 1.5, z = R.z + Math.sin(a * Math.PI / 8) * 1.5; if (!currentZoneSolid(x, z)) { px = x; pz = z; break; } }
  jumpY = activeTerrainH(px, pz); onGround = true; yaw = Math.atan2(-(R.x - px), -(R.z - pz));
  mountUnbuild(); /* as a purchase leaves it (mountBuy), before any frame has built its body */ const built0 = !!MOUNT.g; const near = mountNear(), took = mountInteract(); mountBuild(); /* S2991 — bought, its body not yet built: the build must not set you down */
  return { built0, near, took, trAfterBuild: MOUNT.tr, on: MOUNT.on, onGround, dead, lid, zone: activeZoneId, swim: WORLD.isSwimming() }; });
for (let i = 0; i < 60 && !(await page.evaluate(() => MOUNT.on)); i++) { await clear(); await page.waitForTimeout(2000); } /* a popup opened meanwhile is closed again */
const reOn = await page.evaluate(() => MOUNT.on);
check('E pressed before the bought beast\'s body is built: building it does not set you down (S2991; it reset the mount)', re.built0 === false && re.took && re.trAfterBuild === 'up', re); if (!reOn) console.log('  remount refused', JSON.stringify({ re, heldBefore, heldNow: await held(), t: await page.evaluate(() => MOUNT.t) }));
const ft0 = await page.evaluate(() => { WORLD.devUnlockAll(); const t = SITES.filter(t => t.kind === 'town' || t.kind === 'village').map(t => ({ t, d: Math.hypot(t.x - px, t.z - pz) })).filter(o => o.d > 300).sort((a, b) => a.d - b.d)[0];
  if (!t) return null; const a = WORLD.arrivalFor(t.t.id); const dist = Math.hypot(a.x - px, a.z - pz), m0 = worldState.gameTimeAbsMinutes; const ok = WORLD.fastTravel(t.t.id);
  return { id: t.t.id, ok, on: MOUNT.on, dist: Math.round(dist), mins: Math.round(worldState.gameTimeAbsMinutes - m0), half: Math.round(dist / 3.83 / 60 * 60 * .5), full: Math.round(dist / 3.83 / 60 * 60), ax: a.x, az: a.z }; });
await g.frames(2);
const ft = await page.evaluate(() => { const R = worldState.mount; return { on: MOUNT.on, d: +Math.hypot(R.x - px, R.z - pz).toFixed(2) }; });
console.log(JSON.stringify({ ft0, ft }));
check('fast travel in the saddle costs half the walk\'s minutes and you arrive mounted', ft0 && ft0.ok && ft0.on && ft0.mins === ft0.half && ft0.half < ft0.full && ft.on && ft.d < .01, { ft0, ft });
// S3000 — a blow in the saddle lands on the beast; a heavy one throws you (0.8 s) and lands on you; struck under 40% it throws you and bolts
// for its stable, out of sight, and stands there at dawn, where the ostler asks 15 gold for its care
const bl = await page.evaluate(() => { const R = worldState.mount, K = MOUNT_KINDS[R.kind], out = { hp0: R.health, max: K.hp };
  MOUNT.on = true; MOUNT.tr = null; px = R.x; pz = R.z; PHP = maxHP; const step = n => { for (let i = 0; i < n; i++) mountStep(1 / 60); };
  const foe = h => ({ name: 'Bandit', x: px + 1, z: pz, _heavy: h });
  const p0 = PHP; executeStrike(foe(false), 20, performance.now()); out.light = { hp: R.health, php: p0 - PHP, on: MOUNT.on };
  const p1 = PHP; executeStrike(foe(true), 20, performance.now()); out.heavy = { tr: MOUNT.tr, on: MOUNT.on, php: p1 - PHP, hp: R.health, riding: mountRiding() };
  step(60); out.landed = { tr: MOUNT.tr, on: MOUNT.on, d: +Math.hypot(px - R.x, pz - R.z).toFixed(2) };
  PHP = maxHP; MOUNT.on = true; MOUNT.tr = null; px = R.x; pz = R.z; R.health = 50; const p2 = PHP, m = worldState.gameTimeAbsMinutes;
  executeStrike(foe(false), 10, performance.now()); out.bolt = { tr: MOUNT.tr, on: MOUNT.on, php: p2 - PHP, hp: R.health, away: R.away, wait: R.away - m, owed: R.owed, flee: !!R.flee };
  step(60); for (let i = 0; i < 60 * 40 && R.flee; i++) mountAwayTick(R, 1 / 60);
  mountAfter(1 / 60, px, pz, 0); out.gone = { d: Math.round(Math.hypot(px - R.x, pz - R.z)), flee: !!R.flee, shown: !!(MOUNT.g && MOUNT.g.visible), whistle: mountWhistle(), near: mountNear() };
  const house = { name: R.home.name }; const T = mountTopics(house).find(t => /bolted/.test(t.label)); out.before = T && T.response;
  worldState.gameTimeAbsMinutes = R.away; mountAwayTick(R, 1 / 60); out.home = { away: !!R.away, d: +Math.hypot(R.x - R.home.x, R.z - R.home.z).toFixed(2) };
  px = R.x + 1.5; pz = R.z; yaw = Math.atan2(-(R.x - px), -(R.z - pz)); out.prompt = mountPrompt(); out.refused = mountInteract() && !MOUNT.tr;
  const T2 = mountTopics(house).find(t => /bolted/.test(t.label)); out.at = T2 && T2.response; gold = 10; out.poor = T2.follow[0].fn(); out.owedPoor = R.owed;
  gold = 20; out.paid = T2.follow[0].fn(); out.after = { hp: R.health, owed: R.owed, gold }; out.other = mountTopics({ name: 'Another Inn' }).length; return out; });
console.log(JSON.stringify(bl));
check('in the saddle a foe\'s blow lands on the beast (120 → 100), not on you', bl.light.hp === bl.max - 20 && bl.light.php === 0 && bl.light.on, bl);
check('a heavy blow throws you from the saddle and lands on you; you are down at its side in 0.8 s', bl.heavy.tr === 'thrown' && !bl.heavy.on && !bl.heavy.riding && bl.heavy.php > 0 && bl.heavy.hp === bl.light.hp && bl.landed.tr === null && !bl.landed.on && Math.abs(bl.landed.d - 1.2) < .05, bl);
check('struck under 40% it throws you and bolts (galloping off, then gone from sight), owed 15 gold of care at its stable by the next dawn; no whistle reaches it', bl.bolt.tr === 'thrown' && bl.bolt.php === 0 && bl.bolt.hp === 40 && bl.bolt.wait > 0 && bl.bolt.wait <= 1440 && (bl.bolt.away % 1440) === 300 && bl.bolt.owed === 15 && bl.bolt.flee && bl.gone.d > 5 && !bl.gone.flee && !bl.gone.shown && !bl.gone.whistle && !bl.gone.near && /Not in yet/.test(bl.before), bl);
check('at dawn it stands at its stable; the ostler there keeps it until 15 gold is paid, and paid its health is full', !bl.home.away && bl.home.d < .01 && /wants 15 gold for its care/.test(bl.prompt) && bl.refused && /15 gold/.test(bl.at) && /you have 10/.test(bl.poor) && bl.owedPoor === 15 && /fit to ride/.test(bl.paid) && bl.after.hp === bl.max && bl.after.owed === undefined && bl.after.gold === 5 && bl.other === 1, bl);
// S3009 — bought at an inn, its stable is that house by id: an inn of the same name elsewhere is not it
const byId = await page.evaluate(() => { const R = worldState.mount, h0 = R.home, o0 = R.owed; R.home = Object.assign({}, h0, { name: 'Bramble Hearth', id: 'g_dunmore_7' }); R.owed = 15;
  const has = h => mountTopics(h).some(t => /bolted/.test(t.label)); const out = { own: has({ id: 'g_dunmore_7', name: 'Bramble Hearth' }), twin: has({ id: 'g_colmans_3', name: 'Bramble Hearth' }) };
  R.home = h0; if (o0 == null) delete R.owed; else R.owed = o0; return out; });
check('its care is asked at its own inn and not at another of the same name', byId.own && !byId.twin, byId);
// S3002 — growth by km: the gallop bar lasts 12.5 s green, 18 steady (15 km), 25 seasoned (50 km); a green beast shies 1 s at one wolf
// within 15 m, a steady one at three, a seasoned one never
const gw = await page.evaluate(() => { const R = worldState.mount, out = { bar: {}, shy: {} }; const km0 = R.km;
  const ride = () => { MOUNT.on = true; MOUNT.tr = null; MOUNT.shyT = 0; MOUNT.shyLatch = false; px = R.x; pz = R.z; };
  for (const km of [0, 20, 60]) { ride(); R.km = km; MOUNT.gait = 3; MOUNT.gallop = true; MOUNT.shiftHeld = true; K['ShiftLeft'] = true; MOUNT.stam = 100;
    mountStep(1); out.bar[km] = +(100 - MOUNT.stam).toFixed(2); }
  K['ShiftLeft'] = false; MOUNT.gallop = false;
  const wolves = n => { const w = []; for (let i = 0; i < n; i++) w.push({ name: 'Wolf', x: px + 10, z: pz + i, hp: 10, _test: 1 }); ZE.push(...w); return w; };
  const clear = () => { for (let i = ZE.length - 1; i >= 0; i--) if (ZE[i]._test) ZE.splice(i, 1); };
  const run = (km, n) => { ride(); R.km = km; MOUNT.gait = 3; const s0 = MOUNT.shies || 0; wolves(n); const still = []; for (let i = 0; i < 90; i++) { const st = mountStep(1 / 60); still.push(st && st.v === 0 ? 1 : 0); } clear();
    return { shies: (MOUNT.shies || 0) - s0, stopped: still.reduce((a, b) => a + b, 0), after: still.slice(70).every(x => !x) }; };
  out.shy.green1 = run(0, 1); out.shy.steady1 = run(20, 1); out.shy.steady3 = run(20, 3); out.shy.seasoned3 = run(60, 3);
  R.km = km0; MOUNT.on = false; MOUNT.gait = 0; return out; });
console.log(JSON.stringify(gw));
check('the gallop bar by stage: 8 a second green, 100/18 steady, 4 seasoned', gw.bar[0] === 8 && gw.bar[20] === 5.56 && gw.bar[60] === 4, gw);
check('shying: a green beast at one wolf stops 1 s, once; steady not at one, at three; seasoned never', gw.shy.green1.shies === 1 && Math.abs(gw.shy.green1.stopped - 60) <= 1 && gw.shy.green1.after && gw.shy.steady1.shies === 0 && gw.shy.steady1.stopped === 0 && gw.shy.steady3.shies === 1 && gw.shy.seasoned3.shies === 0 && gw.shy.seasoned3.stopped === 0, gw);
// S3004 — the hold: a cog takes the beast into her hold as you take the helm (10 of her space), and it comes off with you ashore; a full hold
// leaves it ashore; a sloop cannot carry it, so at a port it waits in the stable, 2 gold a day begun, paid beside it; a ship sunk with it
// aboard sends it to its own stable by dawn (15 gold of care), as a bolt does
const hd = await page.evaluate(() => { const R = worldState.mount, out = {}; MOUNT.on = false; MOUNT.tr = null; MOUNT.call = false; delete R.away; delete R.owed; delete R.flee; R.health = MOUNT_KINDS[R.kind].hp;
  const ship0 = worldState.ship; worldState.ship = { cls: 'cog', hold: {}, dress: 'gatelands' }; spawnShip(px + 40, pz, 0); SHIP.sailing = false;
  R.x = px + 3; R.z = pz; onGround = true;
  out.cap = holdCap(); out.used0 = holdUsed(); out.said = mountShipSail(); out.aboard = !!R.aboard; out.used1 = holdUsed();
  out.near = mountNear(); out.whistle = mountWhistle();
  SHIP.sailing = true; mountAfter(1 / 60, px, pz, 0); out.sailing = !!R.aboard;
  SHIP.sailing = false; mountAfter(1 / 60, px, pz, 0); out.off = { aboard: !!R.aboard, d: +Math.hypot(R.x - px, R.z - pz).toFixed(2), used: holdUsed() };
  const k = Object.keys(CARGO_GOODS)[0]; worldState.ship.hold[k] = Math.ceil((holdCap() - 5) / CARGO_GOODS[k].w);
  out.full = mountShipSail(); out.fullAboard = !!R.aboard; worldState.ship.hold = {};
  worldState.ship.cls = 'sloop'; R.x = px + 3; R.z = pz; out.wild = mountShipSail(); out.wildKeep = !!R.keep;
  const port = SITES.filter(t => t.kind === 'port').sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
  const p0 = { x: px, z: pz }; px = port.x; pz = port.z; R.x = px + 3; R.z = pz; const m0 = worldState.gameTimeAbsMinutes;
  out.sloop = mountShipSail(); out.keep = R.keep && { name: R.keep.name, port: port.name, due: mountKeepDue(R) }; out.travel = (mountTravelled(px + 500, pz), !!R.keep);
  worldState.gameTimeAbsMinutes = m0 + 1440 * 1.5; out.due2 = mountKeepDue(R);
  px = R.x + 1.5; pz = R.z; yaw = Math.atan2(-(R.x - px), -(R.z - pz)); out.prompt = mountPrompt(); gold = 3; mountInteract(); out.poorKeep = !!R.keep;
  gold = 10; mountInteract(); out.paid = { keep: !!R.keep, gold, tr: MOUNT.tr }; px = p0.x; pz = p0.z; worldState.gameTimeAbsMinutes = m0;
  worldState.ship.cls = 'cog'; R.x = px + 3; R.z = pz; mountShipSail(); out.sinkAboard = !!R.aboard; shipSink(); out.sunk = { aboard: !!R.aboard, away: R.away > m0, owed: R.owed };
  delete R.away; delete R.owed; worldState.ship = ship0; return out; });
console.log(JSON.stringify(hd));
check('a cog takes the beast into her hold as you take the helm: 10 of her space, out of reach of the whistle, off with you at rest ashore', hd.aboard && /led into the hold/.test(hd.said) && hd.used1 - hd.used0 === 10 && !hd.near && hd.whistle === false && hd.sailing && !hd.off.aboard && hd.off.d <= 2.01 && hd.off.used === hd.used0, hd);
check('a full hold leaves it ashore; a sloop cannot carry it, and away from a port it stays where it stands', /No room/.test(hd.full) && !hd.fullAboard && hd.wild === '' && !hd.wildKeep, hd);
check('from a port a sloop leaves it in the port\'s stable, 2 gold a day begun, paid beside it; fast travel does not bring it', /stable at/.test(hd.sloop) && hd.keep && hd.keep.name === hd.keep.port && hd.keep.due === 2 && hd.travel && hd.due2 === 4 && /keep at the stable.*4 gold/.test(hd.prompt) && hd.poorKeep && !hd.paid.keep && hd.paid.gold === 6, hd);
check('a ship sunk with it aboard: it is at its own stable by dawn, 15 gold of care', hd.sinkAboard && !hd.sunk.aboard && hd.sunk.away && hd.sunk.owed === 15, hd);
stop();
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
