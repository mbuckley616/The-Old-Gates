// The Faolchú on the shape kit (Session 211, Michael's answer on Session 201's prototype: "great as is"): the Dire Wolf's
// skinned body hunched, two pairs of clawed arms from a red seam down its spine, orange sigil-script on its flanks,
// at the old box's size; the seam still takes the phases' colour and the death burst still finds the sigils.
import { boot, check } from './lib/game.mjs';
import fs from 'fs';
const g = await boot(); const { page } = g;
await g.intoWorld();
fs.mkdirSync('tests/out', { recursive: true });

const r = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw); const x = px + fx * 12, z = pz + fz * 12;
  const out = {}; const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(x, WORLD.worldH(x, z), z); WORLD.scene.add(G); window._F = { G, limbs };
  const w = limbs.wolf; out.skinned = !!(w && w.mesh.isSkinnedMesh); out.torso = limbs.torso === (w && w.mesh); out.inRigs = WOLF_RIGS.has(w);
  out.sigils = limbs.sigilMeshes.length; out.arms = !!(limbs.backArmL && limbs.backArmR); out.onBones = limbs.sigilMeshes.every(m => m.parent && (m.parent.isBone || m.parent.parent));
  const e = { x, z, dead: false, alert: true }; w.e = e; let t = 4e5; for (let k = 0; k < 30; k++) tickCreatures(1 / 60, t += 16.7);
  const plain = buildWolf('Dire Wolf', 1), PG = new THREE.Group(); PG.add(plain.root); PG.position.set(x + 4, WORLD.worldH(x, z), z); WORLD.scene.add(PG); plain.e = { x: x + 4, z, dead: false }; plain.t0 = w.t0; // S233 — the same breathing phase: each rig's random t0 moved the neck ±.04 and made the comparison flaky
  for (let k = 0; k < 30; k++) tickCreatures(1 / 60, t += 16.7); out.hunch = +(w.B.neck.rotation.x - plain.B.neck.rotation.x).toFixed(2); WORLD.scene.remove(PG);
  G.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(w.mesh); out.tall = +(bb.max.y - bb.min.y).toFixed(2); out.long = +(bb.max.z - bb.min.z).toFixed(2);
  // it strides by its own position
  for (let k = 0; k < 120; k++) { e.x += 3 / 60; G.position.x = e.x; tickCreatures(1 / 60, t += 16.7); } out.moving = +(w.w.trot + w.w.gallop).toFixed(2);
  // the phases recolour the seam; the death burst reads the sigils' positions
  limbs.sigilTrace.color.setRGB(1, .85, .6); out.recolour = limbs.sigilMeshes[0].material.color.g > .8;
  try { spawnFaolchuDeathBurst({ limbs, mesh: G, x: e.x, z: e.z }, WORLD.scene); out.burst = true; } catch (err) { out.burst = String(err); }
  const L = buildFaolchuMesh({ ...BOSSES.Faolchu, scale: 1.1 }); out.lesser = !!L.limbs.wolf; L.g.parent && L.g.parent.remove(L.g);
  return out; });
check('the Faolchú is the dire wolf\'s skinned body, in the rig set, its own material lit by the wind-up', r.skinned && r.torso && r.inRigs, r);
check('two pairs of arms, and a seam and sigils hung on the bones, unlit', r.arms && r.sigils >= 20 && r.onBones, r);
check('hunched: the neck carried .35 lower than a dire wolf\'s in the same pose', Math.abs(r.hunch - .35) < .02, r);
check('about the old box\'s size (its ears topped out near 1.7; about 3 from nose to tail)', r.tall > 1.5 && r.tall < 2.1 && r.long > 2.5 && r.long < 4, r);
check('it strides by its own position', r.moving > .9, r);
check('the phases still recolour the seam and the death burst still finds the sigils; the lesser ones build too', r.recolour && r.burst === true && r.lesser, r);

// the photograph: a bandit for scale beside the Faolchú, from the side
const shot = await page.evaluate(() => { forceTime(12); const cv = REN.domElement, sc = WORLD.scene; const bx = px + 300, bz = pz, y = WORLD.worldH(bx, bz) + 60;
  const cam = new THREE.PerspectiveCamera(30, cv.width / cv.height, .05, 100);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshLambertMaterial({ color: 0x4a4038 })); floor.rotation.x = -Math.PI / 2; floor.position.set(bx, y, bz); sc.add(floor);
  const man = buildFoe('Bandit', 1, 2); PEOPLE_RIGS.delete(man); man.root.position.set(bx - 2.6, y, bz); man.root.rotation.y = .4; sc.add(man.root); pwApply(man, pwIdle(1, { holds: man.holds, gear: man.g.gear }));
  const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(bx + .6, y, bz); G.rotation.y = Math.PI / 2 + .45; sc.add(G);
  limbs.wolf.e = { x: G.position.x, z: G.position.z, dead: false }; let t = 5e5; for (let k = 0; k < 20; k++) tickCreatures(1 / 60, t += 16.7);
  cam.position.set(bx, y + 1.8, bz + 8.5); cam.lookAt(bx, y + .8, bz); sc.updateMatrixWorld(true); REN.render(sc, cam);
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0);
  sc.remove(man.root); sc.remove(G); sc.remove(floor); return o.toDataURL(); });
fs.writeFileSync('tests/out/faolchu.png', Buffer.from(shot.split(',')[1], 'base64'));

// Session 1342 (card F4): on the new look the creature kit's own Faolchú dresses it, driven by the same rig. Its two pairs of arms come
// from the seam, the seam takes the phases' colour, and the kit's body is not hunched twice (the plan has its own arch)
const kit = await page.evaluate(() => { forceTime(12); { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), x = px + fx * 9, z = pz + fz * 9;
  const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(x, WORLD.worldH(x, z), z); WORLD.scene.add(G);
  const w = limbs.wolf, e = { x, z, dead: false, alert: true, id: 'f4faol:0' }; w.e = e;
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.updateMatrixWorld(true);
  let k = 0, t = 9e5; HBODY.last = -1e9; while (!w.hc && !w.hcFail && k++ < 100) tickCreatures(1 / 60, t += HBODY.gap + 1);
  const H = w.hc; if (!H) return { ok: hcOk(w), fail: !!w.hcFail };
  G.updateMatrixWorld(true); const a = H.C.byName.spine0.getWorldPosition(new THREE.Vector3()), b = w.B.hips.getWorldPosition(new THREE.Vector3());
  const neck = w.B.neck.rotation.x; hcPose(w); const kept = Math.abs(w.B.neck.rotation.x - neck) < 1e-6;
  limbs.sigilTrace.color.setRGB(1, .85, .6); tickCreatures(1 / 60, t += 17); const flare = H.glow.map(u => u.value.toArray().map(v => +v.toFixed(2)));
  limbs.sigilTrace.color.setRGB(1, .1, .04); tickCreatures(1 / 60, t += 17);
  const L = buildFaolchuMesh({ ...BOSSES.Faolchu, scale: 1.1 }); const lesser = hcOk(L.limbs.wolf);
  WORLD.scene.remove(G); tickCreatures(1 / 60, t += 17);
  return { plan: H.C.g.plan, bones: H.C.bones.length, tris: H.C.stats.tris, ms: Math.round(HC_BODY.ms / Math.max(1, HC_BODY.n)), map: H.map.length, unhunch: H.unhunch, kept,
    arms: Object.keys(H.C.byName).filter(n => /^arm\d[LR]_0$/.test(n)).length, hips: +a.distanceTo(b).toFixed(3), glow: H.glow.length, flare, lesser, dropped: !w.hc }; });
console.log('  kit:', JSON.stringify(kit));
check(`new look: the kit's own Faolchú dresses it (${kit.bones} bones, ${kit.tris} triangles), its hips at the driver's (${kit.hips} m), all ${kit.map} joints copied`,
  kit.plan === 'game:Faolchú' && kit.bones > 40 && kit.map === 24 && kit.hips < .03, kit);
check('its two pairs of arms come out of its back; the driver keeps its hunch while the kit, arched by its plan, is not hunched again',
  kit.arms === 4 && kit.unhunch && kit.kept, kit);
check(`the phases recolour the kit's seam (the flare: ${JSON.stringify(kit.flare)}); the lesser Faolchú is dressed too; and gone from the scene, it is dropped`,
  kit.glow === 1 && Math.abs(kit.flare[0][1] - 2.72) < .02 && kit.lesser && kit.dropped, kit);
// Session 1347: the kit's four arms, which the driver has none of, are posed from its wind-up and strike (hcArms): the fore pair's elbows
// draw back through the wind-up, then rake down and ahead of their rest in the strike; the hind pair's shoulders swing forward a beat after the fore's; at rest after
const arm = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), x = px + fx * 9, z = pz + fz * 9;
  const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(x, WORLD.worldH(x, z), z); WORLD.scene.add(G);
  const w = limbs.wolf, e = { x, z, dead: false, alert: true, id: 'f4faol:1' }; w.e = e;
  let k = 0, t = 8e5; HBODY.last = -1e9; while (!w.hc && !w.hcFail && k++ < 400) { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 2000) runJobs(); tickCreatures(1 / 60, t += HBODY.gap + 1); } /* S2921 — the build's jobs run, as the rear's check does (red on main at s2232: none in 100 ticks) */
  if (!w.hc) return { none: true };
  const by = w.hc.C.byName, at = n => { G.updateMatrixWorld(true); return w.root.worldToLocal(by[n].getWorldPosition(new THREE.Vector3())); };
  const tick = () => tickCreatures(1 / 60, t += 17), snap = () => ({ f: at('arm0L_3'), h: at('arm1L_3'), fs: by.arm0L_0.rotation.x, hs: by.arm1L_0.rotation.x });
  for (let i = 0; i < 30; i++) tick(); const r0 = snap();
  for (let i = 0; i < 30; i++) { e._wind = Math.min(1, i / 20); tick(); } const r1 = snap(); e._wind = 0;
  let fLow = 9, fAt = -1, hAt = -1, fMax = -9, i = 0;
  for (let L = .3; L > -.01; L -= .02, i++) { e._lunge = Math.max(0, L); tick(); const s = snap(); if (s.f.y < fLow) fLow = s.f.y; if (fAt < 0 && s.fs > 0) fAt = i; if (hAt < 0 && s.hs > 0) hAt = i; fMax = Math.max(fMax, s.f.z); }
  e._lunge = null; tick(); const r2 = snap(); WORLD.scene.remove(G); tick();
  const f = v => +v.toFixed(3);
  return { back: f(r0.f.z - r1.f.z), rake: f(r0.f.y - fLow), ahead: f(fMax - r0.f.z), fAt, hAt, home: f(Math.max(r2.f.distanceTo(r0.f), r2.h.distanceTo(r0.h))) }; });
console.log('  arms:', JSON.stringify(arm));
check(`the kit's arms wind up (the hand ${arm.back} back) and rake (${arm.rake} below rest, ${arm.ahead} ahead), the hind pair later (forward at step ${arm.hAt}, the fore at ${arm.fAt}), and come home`,
  arm.back > .05 && arm.rake > .05 && arm.ahead >= 0 && arm.fAt >= 0 && arm.hAt > arm.fAt && arm.home < .01, arm);
// Session 2877: the Faolchú and a world dragon rear, slam, stand winded in the open world as a lair's master does below (wgBossPose,
// S2866): the rules phase them (bossPhased) and set the clock, and the four-legged rig now takes the pose for them. Each staged on a held
// play clock, the rear set by the rules' own bossPhaseTick at 55% health, posed by tickCreatures for 30 frames; under the open sky the dragon
// rears 0.75 rad as the bear does (a lair's wyrm keeps 0.3)
const rear = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), out = {}, V = new THREE.Vector3();
  const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; invOpen = true; const C = playClockS;
  const stageAll = (nm, e, w, G) => { const y = b => +(b.getWorldPosition(V).y - G.position.y).toFixed(2);
    const stage = (set) => { e._rearUntil = 0; e._openUntil = 0; set(); let t = performance.now(), fl = 0; for (let i = 0; i < 30; i++) { const f0 = w.flap || 0; tickCreatures(1 / 60, t += 1000 / 60); fl = ((w.flap || 0) - f0 + Math.PI * 2) % (Math.PI * 2); }
      G.updateMatrixWorld(true); return { m: w._bpW ? w._bpW.m : null, K: +(w._bpK || 0).toFixed(2), head: y(w.B.head), fore: Math.min(y(w.B.pfL), y(w.B.pfR)), hind: [y(w.B.phL), y(w.B.phR)], wing: +(w.wing || 0).toFixed(2), pace: +(fl * 60).toFixed(1), droop: +(w.wDroop || 0).toFixed(2), tip: w.B.wingL ? +(w.B.wingL.localToWorld(new THREE.Vector3(.62, -.04, -.22)).y - G.position.y).toFixed(2) : null }; };
    const r = {}; r.phased = bossPhased(e);
    r.idle = stage(() => {});
    r.rear = stage(() => { e.hp = e.maxHp * .55; e._phase = 1; const pc = playClockS; bossPhaseTick(e, performance.now()); r.set = +(e._rearUntil - pc).toFixed(2); e._rearUntil = C + BOSS_PHASES.rear * .4; e._openUntil = 0; });
    r.slam = stage(() => { e._rearUntil = C + BOSS_PHASES.rear * .03; });
    r.open = stage(() => { e._openUntil = C + BOSS_PHASES.open * .6; });
    r.after = stage(() => {}); e._rearUntil = e._openUntil = 0; e.hp = e.maxHp; out[nm] = r; };
  try {
    { const x = px + fx * 14, z = pz + fz * 14; const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(x, WORLD.worldH(x, z), z); WORLD.scene.add(G);
      const e = { x, z, dead: false, alert: true, isBoss: true, bossId: 'faolchu', bossDef: BOSSES.Faolchu, hp: 100, maxHp: 100, name: 'Faolchú', telegraphT: 0, path: [] };
      limbs.wolf.e = e; stageAll('faolchu', e, limbs.wolf, G); WORLD.scene.remove(G); }
    { const x = px + fx * 40, z = pz + fz * 40; const e = buildZoneEnemy(WORLD.scene, [], x, z, 'Dragon');
      e.mesh.position.set(x, WORLD.worldH(x, z), z); stageAll('dragon', e, e.limbs.wolf, e.mesh); WORLD.scene.remove(e.mesh); if (e.el && e.el.parent) e.el.parent.remove(e.el); }
  } finally { window.requestAnimationFrame = raf; invOpen = false; }
  return out; });
console.log('  rear:', JSON.stringify(rear));
const RW = ['faolchu', 'dragon'].map(k => rear[k]);
check('Session 2877: the rules phase the Faolchú and a world dragon, and at 55% health set the rear\'s clock', RW.every(r => r.phased && r.set > 1), rear);
check('each takes the four-legged rear, the slam and the opening (weight over 0.9), and lets it go after', RW.every(r => r.rear.m === 'raise' && r.slam.m === 'slam' && r.open.m === 'open' && r.rear.K > .9 && r.slam.K > .9 && r.open.K > .9 && r.after.K < .05), rear);
check(`the Faolchú rears: its head up ${(rear.faolchu.rear.head - rear.faolchu.idle.head).toFixed(2)} m, its forepaws off the ground by ${(rear.faolchu.rear.fore - rear.faolchu.idle.fore).toFixed(2)} m, and hangs its head standing open`,
  rear.faolchu.rear.head > rear.faolchu.idle.head + .4 && rear.faolchu.rear.fore > rear.faolchu.idle.fore + .5 && rear.faolchu.open.head < rear.faolchu.idle.head, rear.faolchu);
check(`a world dragon rears under the open sky: its head up ${(rear.dragon.rear.head - rear.dragon.idle.head).toFixed(2)} m, its forefeet up ${(rear.dragon.rear.fore - rear.dragon.idle.fore).toFixed(2)} m`,
  rear.dragon.rear.head > rear.dragon.idle.head + 1 && rear.dragon.rear.fore > rear.dragon.idle.fore + 1, rear.dragon);
check('and the hind feet stay where they stood through the rear and the slam (within a tenth of the body\'s rise)', RW.every(r => ['rear', 'slam'].every(s => r[s].hind.every((h, i) => Math.abs(h - r.idle.hind[i]) <= .1 * (r.rear.head - r.idle.head) + .03))), RW.map(r => [r.idle.hind, r.rear.hind, r.slam.hind]));
// Session 2881: a dragon's wings in its rear (WG_WING_REAR): roused (alert) they beat at 6.5 rad/s; going up and in the slam they are spread
// and beat faster (the world's dragon staged here is not yet roused, so its idle wings are folded), standing winded they half fold and beat slowly, and after they are as roused again
const DW = rear.dragon;
check(`a world dragon's wings beat hard as it rears (${DW.idle.pace} → ${DW.rear.pace} rad/s, the slam ${DW.slam.pace}), spread (${DW.rear.wing}), and half fold, slow, standing open (${DW.open.wing}, ${DW.open.pace} rad/s)`,
  DW.rear.pace > DW.idle.pace * 1.6 && DW.slam.pace > DW.rear.pace && DW.rear.wing > .9 && DW.open.wing < .6 && DW.open.pace < DW.idle.pace * .5 && Math.abs(DW.after.pace - DW.idle.pace) < .5, DW);
// Session 2885: standing winded the dragon's wings droop open to the ground (WG_WING_DROOP, rig.wDroop; the kit's fold to 1): the driver's
// wing tip (its first finger's end) hangs well below where it stood roused and going up, and lifts again after; the heave (±0.06 rad on the
// play clock) moves the winded tip by about 0.35 m, so the bounds are by share (0.33 m here, 0.67 on CI, of 1.35 roused)
check(`standing winded a world dragon's wings droop (${DW.open.droop}): the wing tip ${DW.idle.tip} m roused, ${DW.rear.tip} going up, ${DW.open.tip} winded, ${DW.after.tip} after`,
  DW.rear.droop === 0 && DW.open.droop > .7 && DW.open.tip < DW.idle.tip * .6 && DW.open.tip < DW.rear.tip - 1.5 && DW.after.droop < DW.open.droop * .5 && DW.after.tip > DW.open.tip + .3, DW);
// Session 2881: the kit Faolchú's four arms in the rear (hcArmsRear): the driver has no arms, so the rear left them at the gait's swing. Going up
// the fore pair is thrown up, held out to the side, the hind pair lifted; in the slam the fore claws come down; standing open they hang below their rest
const kitRear = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), x = px + fx * 9, z = pz + fz * 9, V = new THREE.Vector3();
  const { g: G, limbs } = buildFaolchuMesh(BOSSES.Faolchu); G.position.set(x, WORLD.worldH(x, z), z); WORLD.scene.add(G);
  const w = limbs.wolf, e = { x, z, dead: false, alert: true, isBoss: true, bossId: 'faolchu', bossDef: BOSSES.Faolchu, hp: 100, maxHp: 100, name: 'Faolchú', telegraphT: 0, path: [], id: 'f4faol:2' }; w.e = e;
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.updateMatrixWorld(true);
  let k = 0, t = 7e5; HBODY.last = -1e9; while (!w.hc && !w.hcFail && k++ < 400) { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 2000) runJobs(); tickCreatures(1 / 60, t += HBODY.gap + 1); }
  if (!w.hc) { WORLD.scene.remove(G); return { none: true, fail: !!w.hcFail, ok: hcOk(w), k }; }
  const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; invOpen = true; const C = playClockS, by = w.hc.C.byName;
  // in the trunk's own frame (the spine's first bone), so the rear's pitch of the whole body is not read as the arms' own lift
  const at = n => { G.updateMatrixWorld(true); const p = by.spine0.worldToLocal(by[n].getWorldPosition(V.clone())), q = by.spine0.worldToLocal(by[n.replace('_3', '_0')].getWorldPosition(V.clone())); return { up: +(p.y - q.y).toFixed(3), out: +Math.abs(p.x - q.x).toFixed(3) }; };
  const stage = set => { e._rearUntil = 0; e._openUntil = 0; set(); for (let i = 0; i < 30; i++) tickCreatures(1 / 60, t += 1000 / 60);
    return { m: w._bpW ? w._bpW.m : null, fL: at('arm0L_3'), fR: at('arm0R_3'), hL: at('arm1L_3'), hR: at('arm1R_3') }; };
  const r = {};
  try { r.idle = stage(() => {}); r.rear = stage(() => { e._rearUntil = C + BOSS_PHASES.rear * .4; }); r.slam = stage(() => { e._rearUntil = C + BOSS_PHASES.rear * .1; });
    r.open = stage(() => { e._openUntil = C + BOSS_PHASES.open * .4; }); r.after = stage(() => {}); }
  finally { window.requestAnimationFrame = raf; invOpen = false; e._rearUntil = e._openUntil = 0; WORLD.scene.remove(G); tickCreatures(1 / 60, t += 17); }
  return r; });
console.log('  kit rear:', JSON.stringify(kitRear));
const KR = kitRear;
// Session 2921 (the critic's 1 Dec note): the fore pair is flung out wide rather than thrown up like a mantis's, so it fills more of the frame
check(`the kit Faolchú's fore arms are flung out wide as it rears: the claws ${KR.idle && KR.idle.fL.out} → ${KR.rear && KR.rear.fL.out} m out to the side (L), ${KR.idle && KR.idle.fR.out} → ${KR.rear && KR.rear.fR.out} (R), lifted from ${KR.idle && KR.idle.fL.up} to ${KR.rear && KR.rear.fL.up} m against the shoulder, not closed over the back; the hind pair lifted`,
  !KR.none && KR.rear.m === 'raise' && ['fL', 'fR'].every(a => KR.rear[a].out > KR.idle[a].out + .25 && KR.rear[a].up > KR.idle[a].up + .15) && ['hL', 'hR'].every(a => KR.rear[a].up > KR.idle[a].up + .03), KR);
check('they rake down in the slam, hang below their rest standing open, and come home after', !KR.none && KR.slam.m === 'slam' && KR.open.m === 'open'
  && ['fL', 'fR'].every(a => KR.slam[a].up < KR.rear[a].up - .1 && KR.open[a].up < KR.idle[a].up && Math.abs(KR.after[a].up - KR.idle[a].up) < .05), KR);
// Session 2936: the dragon's tail sweep posed (wgTailSweep, owed by S2935). A world dragon on the kit's body, you 3 m behind it and 1.5 m
// to its right (local +x): through the tell (e._sweep) its tail's tip coils to its left, away from you, and its head turns to look back
// at you; when the tell ends the tip whips across to your side within 0.3 s, then comes back to rest (within the idle sway's 0.8 m of the middle). Read in the dragon's own frame
const sweep = await page.evaluate(() => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), x = px + fx * 30, z = pz + fz * 30, V = new THREE.Vector3();
  const e = buildZoneEnemy(WORLD.scene, [], x, z, 'Dragon'); const G = e.mesh; G.position.set(x, WORLD.worldH(x, z), z); const w = e.limbs.wolf;
  w.e = e; e.alert = true; e.combatYaw = 0; G.rotation.set(0, 0, 0); e.id = e.id || 'f4drg:0';
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.updateMatrixWorld(true);
  let k = 0, t = 11e5; HBODY.last = -1e9; while (!w.hc && !w.hcFail && k++ < 400) { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 2000) runJobs(); tickCreatures(1 / 60, t += HBODY.gap + 1); }
  const T = { x: x + 1.5, z: z - 3, player: true }, tgt = window.targetOf, raf = window.requestAnimationFrame; window.targetOf = () => T; window.requestAnimationFrame = () => 0; invOpen = true;
  const tip = () => { G.updateMatrixWorld(true); const b = w.hc && w.hc.sway && w.hc.sway.length ? w.hc.sway[w.hc.sway.length - 1] : w.B.tail3; return +G.worldToLocal(b.getWorldPosition(V.clone())).x.toFixed(2); };
  const head = () => { G.updateMatrixWorld(true); return +G.worldToLocal(w.B.head.getWorldPosition(V.clone())).x.toFixed(2); };
  const step = n => { for (let i = 0; i < n; i++) { playClockS += 1 / 60; tickCreatures(1 / 60, t += 1000 / 60); } };
  const r = { kit: !!w.hc };
  try { step(10); r.idle = tip(); r.headIdle = head(); e._sweep = { t0: playClockS, tell: .7 }; step(42); r.coil = tip(); r.headCoil = head();
    e._sweep = null; e._sweepEnd = playClockS; step(18); r.whip = tip(); step(40); r.rest = tip(); }
  finally { window.targetOf = tgt; window.requestAnimationFrame = raf; invOpen = false; WORLD.scene.remove(G); if (e.el && e.el.parent) e.el.parent.remove(e.el); tickCreatures(1 / 60, t += 17); }
  return r; });
console.log('  sweep:', JSON.stringify(sweep));
check(`a world dragon's tail coils away from you through the sweep's tell (tip ${sweep.idle} → ${sweep.coil} m), whips across to your side (${sweep.whip}) and comes back to rest (${sweep.rest}); its head looks back at you (${sweep.headIdle} → ${sweep.headCoil})`,
  sweep.kit && sweep.coil < sweep.idle - 1.5 && sweep.whip > sweep.idle + 1.5 && Math.abs(sweep.rest) < .8 /* the idle tail sways ±0.4 m on its own */ && sweep.headCoil > sweep.headIdle + .1, sweep);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
