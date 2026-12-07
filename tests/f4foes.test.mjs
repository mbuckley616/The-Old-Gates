// Card F4 (Session 1201): on the new look the human foes wear the builder's bodies, as the townsfolk have since Session 1195.
// A line of the nine kinds of FOE_DRESS that are people (and a Wraith, which is not: the risen dead have their own suite since Session 1404, f4dead, and the Ash Wight is in it since Session 1409) ahead of you in the open world: each is
// built on the builder's 163-bone skeleton over its 17-bone driver, its genome rolled from its foe id (keyFoe, the co-op rule's
// place and index) and dressed from its kind; its weapon stays the game's, in the builder's fist; its tell lights what it holds (S2092); and
// killed, its corpse is darkened with the garments' shaders kept. Pictures: docs/prototypes/f4/f4-foes.jpg and f4-foes-near.jpg.
// Session 1898: parried perfectly, a human foe takes the deflect (Michael's A on #1192); f4-deflect.jpg.
import { boot, check, ROOT } from './lib/game.mjs';
import fs from 'fs'; import path from 'path';
const OUT = path.join(ROOT, 'docs', 'prototypes', 'f4'); fs.mkdirSync(OUT, { recursive: true });

const KINDS = ['Bandit', 'Bandit Archer', 'Highwayman', 'Deserter', 'Cultist', 'Rogue Mage', 'Pirate', 'Bandit Captain', 'Shieldbearer', 'Wraith'];
const g = await boot({ look: 'new' }); const { page } = g;
await g.intoWorld();

const made = await page.evaluate((KINDS) => { forceTime(12);
  { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  // a clear line 9 m ahead, 1.6 m apart across it
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), sx = -fz, sz = fx;
  const clear = (x, z) => { for (let dx = -2; dx <= 2; dx += .5) for (let dz = -2; dz <= 2; dz += .5) if (WORLD.solidAt(x + dx, z + dz)) return false; return true; };
  let d = 9; for (; d < 60; d += 3) { let ok = true; for (let i = 0; i < KINDS.length; i++) if (!clear(px + fx * d + sx * (i - 4.5) * 1.6, pz + fz * d + sz * (i - 4.5) * 1.6)) { ok = false; break; } if (ok) break; }
  window._F = KINDS.map((n, i) => { const x = px + fx * d + sx * (i - 4.5) * 1.6, z = pz + fz * d + sz * (i - 4.5) * 1.6;
    // the Shieldbearer is the dungeon's (56-dungeon-build.js builds it with buildFoe and keys it): built the same way here, its driver the
    // torso as the dungeon sets it (S2092: the tell is read from it)
    if (n === 'Shieldbearer') { const rig = buildFoe(n, x, z), grp = new THREE.Group(); grp.add(rig.root); grp.position.set(x, WORLD.worldH(x, z), z); grp.rotation.y = Math.atan2(px - x, pz - z); WORLD.scene.add(grp);
      const e = keyFoe({ x, z, mesh: grp, dead: false, name: n, limbs: { person: rig, torso: rig.mesh } }, 'f4test:' + i); rig.e = e;
      /* S2912 — and its tower on the left shoulder bone, its guard up, as the dungeon gives it (56-dungeon-build.js) */
      e.limbs.armL = rig.B.shL; attachShieldProp(grp, e.limbs, 1, 'tower'); e.limbs.shieldArmUpZ = -.5; e.limbs.shieldArm.rotation.z = -.5; e.shieldUp = true; return { n, e, rig }; }
    const e = keyFoe(buildZoneEnemy(WORLD.scene, [], x, z, n, null), 'f4test:' + i); e.mesh.position.set(x, WORLD.worldH(x, z), z); e.mesh.rotation.y = Math.atan2(px - x, pz - z); e.combatYaw = e.mesh.rotation.y;
    e.locked = false; e.mesh.visible = true; if (!e.mesh.parent) WORLD.scene.add(e.mesh); const rig = e.limbs && e.limbs.person; if (rig) rig.e = e; return { n, e, rig }; });
  // S1224: named, before any body is built, each foe has its genome and its driver's two copies are in its colours: of the driver's
  // vertices, the share in the genome's skin (within .02 a channel) and in the old genome's skin, near and far, against the share of
  // the old skin in a bake of the old colours (`before`: the face and hands, a few per cent, less under a hood or a helm)
  const share = (geo, c) => { const a = geo.attributes.color.array; let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - c.r) < .02 && Math.abs(a[i + 1] - c.g) < .02 && Math.abs(a[i + 2] - c.b) < .02) n++; return +(n / (a.length / 3)).toFixed(3); };
  // S1468: the driver's two bakes wait in HB_TINTQ, a frame's 4 ms at a time (tickPeople's hbTintDrain); taken here as the frames would
  window._tintQ = { queued: HB_TINTQ.length, frames: 0 }; while (HB_TINTQ.length && _tintQ.frames < 60) { hbTintDrain(4); _tintQ.frames++; }
  // S1487: a foe is built with its far copy only; the near one is baked when the driver is seen near (personHi), in the genome's colours
  window._lazy = { owed: _F.filter(f => f.rig).every(f => !f.rig.geoHi && f.rig.geoLo && f.rig.mesh.geometry === f.rig.geoLo) };
  _F.forEach(f => f.rig && HB_RIGS.has(f.rig) && personHi(f.rig));
  window._tint = _F.filter(f => f.rig && HB_RIGS.has(f.rig)).map(({ n, e, rig }) => { const G = rig.hbG, t = G && G.skin ? new THREE.Color(G.skin[0], G.skin[1], G.skin[2]) : null, old = new THREE.Color(rig.g.skin);
    return { n, key: G ? [...HB_GENOMES].find(([, x]) => x === G)?.[0] : null, want: 'foe:' + e.id, built: !!rig.hb, hi: t && share(rig.geoHi, t), lo: t && rig.geoLo && share(rig.geoLo, t), oldHi: share(rig.geoHi, old), before: (() => { const b = personBake(rig.g, 1), v = share(b.geo, old); b.geo.dispose(); return v; })(), same: !!t && t.equals(old) }; });
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.updateMatrixWorld(true);
  const want = () => _F.filter(f => f.rig && HB_RIGS.has(f.rig) && (!f.rig.hb || f.rig.hb.cold) && !f.rig.hbFail).length;
  // S2715: a built body warming its shaders one program a frame (no parallel compile, as here) is warmed before the next body's build starts:
  // no job is begun while a body within HBODY.near is still cold, and each warms in a few frames of being built
  const coldNear = () => _F.filter(f => f.rig && f.rig.hb && Array.isArray(f.rig.hb.cold) && Math.hypot(CAM.position.x - f.e.mesh.position.x, CAM.position.z - f.e.mesh.position.z) < HBODY.near);
  const W = { par: !!HBODY.par, started: 0, startedCold: 0, warmTicks: [] }, bornAt = new Map();
  let k = 0; const t0 = performance.now(); HBODY.last = -1e9; while (want() && k++ < 1500) { const j0 = HBODY.job && HBODY.job.rig, c0 = coldNear().length;
    tickPeople(1 / 60, 2e5 + k * (HBODY.gap + 1)); const j1 = HBODY.job && HBODY.job.rig; if (j1 && j1 !== j0) { W.started++; if (c0) W.startedCold++; }
    for (const f of _F) if (f.rig && f.rig.hb) { if (!bornAt.has(f.rig)) bornAt.set(f.rig, k); else if (!f.rig.hb.cold && !f.warmed) { f.warmed = true; W.warmTicks.push(k - bornAt.get(f.rig)); } } }
  window._warm = { ...W, par: !!HBODY.par };
  return { d, ticks: k, left: want(), ms: Math.round(performance.now() - t0) }; }, KINDS);
{ const W = await page.evaluate(() => _warm); console.log('  warm:', JSON.stringify(W));
  check(`a built foe within 16 m warms its shaders before the next body's build begins (${W.started} builds begun, ${W.startedCold} with a near body cold; warmed in ${W.warmTicks.join(', ')} ticks)`,
    W.par || (W.started >= 8 && W.startedCold === 0 && W.warmTicks.length >= 8 && Math.max(...W.warmTicks) <= 30), W); }
console.log('  built:', JSON.stringify(made));
const tint = await page.evaluate(() => _tint);
console.log('  tint:', JSON.stringify(tint));
const tintQ = await page.evaluate(() => _tintQ); console.log('  tint queue:', JSON.stringify(tintQ));
check('the drivers\' colours wait for the frames after the naming, and are all taken within a few', tintQ.queued >= 8 && tintQ.frames <= 24, tintQ);
const lazy = await page.evaluate(() => _lazy);
check('built, a foe carries its far copy alone; the near one waits until it is seen near (S1487)', lazy.owed, lazy);
check('named, each human foe has its genome before its body is built, keyed by its foe id', tint.length === 9 && tint.every(t => t.key === t.want && !t.built), tint.filter(t => t.key !== t.want || t.built));
check('and its driver, near and far, is in the genome\'s skin, not the old genome\'s', tint.every(t => t.before > .004 && t.hi >= .9 * t.before && t.lo > .004 && (t.same || t.oldHi < .5 * t.before)), tint.map(t => [t.n, t.before, t.hi, t.lo, t.oldHi]));

const who = await page.evaluate(() => _F.map(({ n, e, rig }) => { const H = rig && rig.hb, names = new Set(); if (H) H.root.traverse(o => { if (o.isMesh || o.isGroup) names.add(o.name); });
  return { n, id: e.id, hb: !!H, fail: !!(rig && rig.hbFail), key: rig && rig.hbG ? [...HB_GENOMES].find(([, G]) => G === rig.hbG)?.[0] : null, bones: H ? H.P.skeleton.bones.length : 0,
    hood: names.has('hoodUp'), mail: [...names].some(x => /^mail/.test(x)), helm: [...names].some(x => /helm/i.test(x)), robe: [...names].some(x => /robe|cord/.test(x)), coat: names.has('coat'), tabard: names.has('tabard'),
    spear: names.has('spear'), gear: rig && rig.g.gear, weapon: !!(rig && rig.weapon) }; }));
console.log('  foes:', JSON.stringify(who.map(w => [w.n, w.key, w.hood, w.mail, w.helm, w.robe, w.coat, w.tabard])));
const people = who.filter(w => w.n !== 'Wraith');
// S2041 — the two in a long cloak (the Cultist, the Rogue Mage) carry the hem's four bones over it, 167
const LONG = ['Cultist', 'Rogue Mage'];
check('the nine human foes wear the builder\'s body on its 163-bone skeleton (167 with the hem\'s bones under a long cloak), keyed by their foe id', people.every(w => w.hb && w.bones === (LONG.includes(w.n) ? 167 : 163) && w.key === 'foe:' + w.id), people.map(w => [w.n, w.bones, w.key === 'foe:' + w.id]));
check('the Wraith keeps its own body (the ghosts are not on the builder\'s yet)', !who.find(w => w.n === 'Wraith').hb && made.left === 0, who.find(w => w.n === 'Wraith'));
const by = Object.fromEntries(who.map(w => [w.n, w]));
check('each dressed as its kind: hooded bandits and cultists, mail and helm on the deserter, the captain and the shieldbearer, a coat on the highwayman, a tabard on the shieldbearer, the builder\'s own spear only on one that carries a spear (a Deserter one time in two, S1464)',
  by.Bandit.hood && by['Bandit Archer'].hood && by.Cultist.hood && by['Rogue Mage'].hood && by.Deserter.mail && by.Deserter.helm && by['Bandit Captain'].mail && by.Shieldbearer.mail && by.Shieldbearer.tabard && by.Highwayman.coat && people.every(w => w.spear === (w.gear === 'spear')), by);

// the same foe is the same body: the genome comes from the id alone
const same = await page.evaluate(() => _F.filter(f => f.rig && f.rig.hb).every(f => { const k = JSON.stringify(HB.toSaved(f.rig.hbG)); const r = { ...f.rig, hbG: null }; return JSON.stringify(HB.toSaved(hbFoeGenome(r))) === k; }));
check('a foe\'s genome is the same rolled again from its id', same);

// S2857 — the Captain's round shield (attachShieldProp hangs it on the driver's left shoulder, hidden under the builder's body) is carried
// on the builder's own left fist in its own guard: the forearm across the chest, the shield's face to the front, upright, at the chest
const shield = await page.evaluate(() => { const f = _F.find(f => f.n === 'Bandit Captain'), rig = f.rig, e = f.e, sp = e.limbs.shieldProp; if (!rig || !rig.hb || !sp) return null;
  tickPeople(1 / 60, performance.now()); rig.root.parent.updateMatrixWorld(true); const V = () => new THREE.Vector3(), P = rig.hb.P.byName;
  const c = sp.getWorldPosition(V()), wr = P['wrist.L'].getWorldPosition(V()), hd = P.head.getWorldPosition(V()), gy = e.mesh.position.y;
  const fw = V().set(0, 0, 1).transformDirection(rig.root.matrixWorld).setY(0).normalize(), face = V().set(0, 0, 1).transformDirection(sp.matrixWorld), up = V().set(0, 1, 0).transformDirection(sp.matrixWorld);
  const sh = P['upperarm01.L'].getWorldPosition(V()), el = P['lowerarm01.L'].getWorldPosition(V());
  // S2901: the rim's top against the eyes (the head's two eye spheres), so the guard leaves the face's upper half to be seen
  const eyes = []; P.head.traverse(o => { if (o.isMesh && o.parent === P.head && o.geometry.type === 'SphereGeometry') eyes.push(o.getWorldPosition(V()).y); });
  const rim = new THREE.Box3().setFromObject(sp).max.y, eyeY = eyes.length ? eyes.reduce((x, y) => x + y, 0) / eyes.length : null;
  return { eyeClear: eyeY == null ? null : +(eyeY - rim).toFixed(3), up: e.shieldUp, carried: sp.parent === rig.hb.root, toWrist: +c.distanceTo(wr).toFixed(3), arm: +(sh.distanceTo(el) + el.distanceTo(wr)).toFixed(3), face: +face.dot(fw).toFixed(3), upright: +up.y.toFixed(3),
    h: +((c.y - gy) / (hd.y - gy)).toFixed(3), fore: +((wr.y - el.y) / el.distanceTo(wr)).toFixed(3), ahead: +V().subVectors(c, hd).dot(fw).toFixed(3) }; });
console.log('  shield:', JSON.stringify(shield));
check(`the Captain's shield is in the builder's group, on its left fist (${shield && shield.toWrist} m from the wrist, under 0.25 of the arm), its face to the front (over 0.9, ${shield && shield.face}) and upright (${shield && shield.upright}), at the chest (${shield && shield.h} of the head's height), the forearm across it (its rise under 0.6: ${shield && shield.fore}), its rim under the eyes (by ${shield && shield.eyeClear} m, S2901)`,
  !!shield && shield.up && shield.carried && shield.toWrist < .25 * shield.arm && shield.face > .9 && shield.upright > .95 && shield.h > .6 && shield.h < .92 && Math.abs(shield.fore) < .6 && shield.ahead > .1 && shield.eyeClear > .04, shield);

// the game's weapon stays in the builder's fist
// a body's arm, shoulder to elbow to wrist on the builder's own bones (S2532): the hands' reach scales with it, and the foes measured here
// are whoever loaded first, so a length is checked against the arm it was measured on
await page.evaluate(() => { window.hbArmLen = (rig, sd) => { const p = j => rig.hb.map.find(([k]) => k === j + sd)[1].getWorldPosition(new THREE.Vector3());
  const s = p('sh'), e = p('el'), w = p('wr'); return s.distanceTo(e) + e.distanceTo(w); }; });
const fist = await page.evaluate(() => _F.filter(f => f.rig && f.rig.hb && f.rig.weapon).map(f => { const rig = f.rig, v = new THREE.Vector3(), w = new THREE.Vector3();
  rig.root.updateMatrixWorld(true); rig.weapon.getWorldPosition(v); const b = rig.hb.map.find(([j]) => j === (rig.hb.held.find(h => h.o === rig.weapon).sd === 'L' ? 'wrL' : 'wrR'))[1]; b.getWorldPosition(w);
  const d = v.distanceTo(w), sd = b === rig.hb.map.find(([k]) => k === 'wrL')[1] ? 'L' : 'R';
  return [f.n, +d.toFixed(3), rig.weapon.parent === rig.hb.root, +hbArmLen(rig, sd).toFixed(3)]; }));
check('each kit weapon is held in the builder\'s fist (the bow in the left), within 0.27 of its arm (14 cm on the longest) of its wrist, carried in the builder\'s group (the driver\'s is hidden)', fist.length >= 6 && fist.every(([, d, shown, arm]) => d < .27 * arm && shown), fist);

// Session 3121: a sword is carried lowered until its foe wakes (FOE_SWORD_REST), as the townsfolk's since S2366: asleep in its camp a Bandit held
// the blade plumb by its head. Its top no higher than the wrist's 0.15 m (the pommel), and the blade forward of the fist; woken (e.alert), plumb
// again within 1.5 s, its top 0.6 m and more over the wrist. The foes are left awake, as every later check found them before
const rest = await page.evaluate(() => { const W = _F.filter(f => f.rig && f.rig.hb && f.rig.weapon && f.rig.g.wpn === 'sword'); let t = 7e5;
  const tick = n => { for (let i = 0; i < n; i++) tickPeople(1 / 60, t += 17); };
  const read = f => { const rig = f.rig, top = rig.root.parent || rig.root; top.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(rig.weapon), c = b.getCenter(new THREE.Vector3());
    const wr = rig.hb.map.find(([j]) => j === 'wrR')[1].getWorldPosition(new THREE.Vector3()), inv = new THREE.Matrix4().copy(rig.root.matrixWorld).invert();
    const fw = c.clone().applyMatrix4(inv).z - wr.clone().applyMatrix4(inv).z; return { top: +(b.max.y - wr.y).toFixed(2), ahead: +(fw * rig.root.getWorldScale(new THREE.Vector3()).z).toFixed(2), k: +(rig._srK || 0).toFixed(2) }; };
  W.forEach(f => { f.e.alert = false; }); tick(90); const a = W.map(f => [f.n, read(f)]);
  W.forEach(f => { f.e.alert = true; }); tick(90); const b = W.map(f => [f.n, read(f)]); return { a, b }; });
console.log('  rest:', JSON.stringify(rest));
check(`a sword is carried lowered until its foe wakes: its top ${rest.a.map(([n, r]) => r.top).join(', ')} m over the wrist and the blade forward of the fist (${rest.a.map(([n, r]) => r.ahead).join(', ')} m); woken, plumb within 1.5 s (${rest.b.map(([n, r]) => r.top).join(', ')} m)`,
  rest.a.length >= 2 && rest.a.every(([, r]) => r.top < .15 && r.ahead > .15 && r.k === 1) && rest.b.every(([, r]) => r.top > .6 && r.k < .01), rest);

// Session 2092 (Michael's B on #1278, the weapon's edge carries it): at the tell's height the builder's body keeps its own colours and
// what the foe holds is lit, gold for a light blow and red for a heavy one: a blade's two edges, an axe's or a spear's head round its
// outline, a blunt head or a staff's top in a skin; an unarmed foe's right hand carries the glare. All of it goes out with the tell
const tell = await page.evaluate(() => _F.filter(f => f.rig && f.rig.hb).map(f => { const rig = f.rig, mats = () => [...rig.hb.full, rig.hb.mid].filter(o => o && o.visible).map(o => o.material);
  const lit = () => mats().filter(m => m.emissive && m.emissive.getHex() !== 0).length;
  const out = { n: f.n, kind: rig.weapon ? rig.weapon.userData.wpn : null };
  for (const heavy of [false, true]) { f.e._heavy = heavy; f.e.telegraphMax = .9; telegraphPulse(f.e, 1); tickPeople(1 / 60, 6e5); const D = rig.hb.tellD;
    out[heavy ? 'heavy' : 'light'] = { body: lit(), shown: !!(D && D.g.visible && D.g.parent), look: D && D.look, glare: D ? +D.glare.material.opacity.toFixed(2) : 0,
      col: D ? (D.mat || D.glare.material).color.toArray().map(v => +v.toFixed(2)) : null, tris: D ? (() => { let t = 0; D.g.traverse(o => { if (o.isMesh) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return t; })() : 0 }; }
  telegraphReset(f.e); f.e._heavy = false; tickPeople(1 / 60, 6e5 + 17); out.off = { body: lit(), shown: !!(rig.hb.tellD && rig.hb.tellD.g.visible) }; return out; }));
console.log('  tell:', JSON.stringify(tell.map(t => [t.n, t.kind, t.light.look, t.light.tris, t.light.col, t.heavy.col])));
check('at the tell\'s height no builder body lights up; what each foe holds does (its edge, its head or its hand)', tell.length === 9 && tell.every(t => t.light.body === 0 && t.heavy.body === 0 && t.light.shown && t.heavy.shown && t.light.glare > .5), tell.filter(t => t.light.body || !t.light.shown));
check('a blade\'s tell is its two edges, a light blow gold and a heavy one red', tell.filter(t => ['sword', 'cutlass', 'longsword', 'dagger', 'claymore', 'axe', 'spear'].includes(t.kind)).every(t => t.light.look === 'edge' && t.light.tris > 40 && t.light.col[1] > .5 && t.heavy.col[1] < .2) && tell.some(t => t.light.look === 'edge'), tell.map(t => [t.n, t.kind, t.light.look, t.light.col, t.heavy.col]));
check('and goes out with the tell', tell.every(t => !t.off.shown && t.off.body === 0), tell.map(t => [t.n, t.off]));
const shotT = await page.evaluate(() => { const f = _F.find(x => x.n === 'Bandit'), e = f.e, m = e.mesh.position; e._heavy = true; e.telegraphMax = .9; e.mesh.lookAt(px, m.y, pz); telegraphPulse(e, 1); tickPeople(1 / 60, 7e5);
  const cv = REN.domElement, cam = new THREE.PerspectiveCamera(40, cv.width / cv.height, .05, 60), d = new THREE.Vector3(px - m.x, 0, pz - m.z).normalize(), s = new THREE.Vector3(-d.z, 0, d.x);
  cam.position.set(m.x + d.x * 3 + s.x * 1.2, m.y + 1.4, m.z + d.z * 3 + s.z * 1.2); cam.lookAt(m.x, m.y + 1, m.z);
  WORLD.scene.updateMatrixWorld(true); REN.render(WORLD.scene, cam); const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0);
  telegraphReset(e); e._heavy = false; tickPeople(1 / 60, 7e5 + 17); return o.toDataURL('image/jpeg', .85); });
fs.writeFileSync(path.join(OUT, 'f4-tell.jpg'), Buffer.from(shotT.split(',')[1], 'base64'));

// S2912 — the Shieldbearer's tower on the same guard (S2857 never pictured it): held by its upper part, so its rim stands under the eyes and its
// foot at the knee (it was set by its middle: the rim 0.10 m over the eyes, the whole head hidden from in front)
const tower = await page.evaluate(() => { const f = _F.find(f => f.n === 'Shieldbearer'), rig = f.rig, e = f.e, sp = e.limbs.shieldProp; if (!rig || !rig.hb || !sp) return null;
  tickPeople(1 / 60, performance.now()); rig.root.parent.updateMatrixWorld(true); const V = () => new THREE.Vector3(), P = rig.hb.P.byName, gy = e.mesh.position.y;
  const eyes = []; P.head.traverse(o => { if (o.isMesh && o.parent === P.head && o.geometry.type === 'SphereGeometry') eyes.push(o.getWorldPosition(V()).y); });
  const b = new THREE.Box3().setFromObject(sp), eyeY = eyes.length ? eyes.reduce((x, y) => x + y, 0) / eyes.length : null, kn = P['lowerleg01.L'].getWorldPosition(V()).y;
  const fw = V().set(0, 0, 1).transformDirection(rig.root.matrixWorld).setY(0).normalize();
  return { kit: sp.userData.kit, carried: sp.parent === rig.hb.root, eyeClear: eyeY == null ? null : +(eyeY - b.max.y).toFixed(3), foot: +(b.min.y - kn).toFixed(3), tall: +(b.max.y - b.min.y).toFixed(2),
    face: +V().set(0, 0, 1).transformDirection(sp.matrixWorld).dot(fw).toFixed(3), up: +((b.max.y + b.min.y) / 2 - gy).toFixed(2) }; });
console.log('  tower:', JSON.stringify(tower));
check(`the Shieldbearer's tower is on its builder's fist in the guard, its face to the front (${tower && tower.face}), its rim under the eyes (by ${tower && tower.eyeClear} m) and its foot by the knee (${tower && tower.foot} m from it)`,
  !!tower && tower.kit === 'tower' && tower.carried && tower.face > .9 && tower.eyeClear > .04 && Math.abs(tower.foot) < .12, tower);

// Session 1898 (Michael's A on #1192, the deflect): parried perfectly, a human foe's weapon arm is flung out wide and low, its shield arm
// thrown open and its trunk rocked back, through the zone's own tick, and the builder's body follows; by .9 s it is its own again
const dfl = await page.evaluate(() => { const f = _F[0], e = f.e, rig = f.rig, B = rig.B, D = FOE_DEFLECT.j, keep = ZE, sp = e.spd, cd = e.atkCd;
  const hand = () => { rig.root.parent.updateMatrixWorld(true); const h = rig.hb.map.find(([j]) => j === 'wrR')[1].getWorldPosition(new THREE.Vector3()); return h; };
  const tick = () => { ZE = [e]; try { tickPeople(1 / 60, performance.now()); tickZoneEnemies(1 / 60, performance.now(), WORLD.scene); } finally { ZE = keep; } };
  e.spd = 0; e.atkCd = 1e9; if (typeof e.posture !== 'number') initPosture(e); tick(); const h0 = hand(), r0 = ['shR', 'shL', 'spine'].map(j => B[j].rotation.toArray().slice(0, 3));
  blocking = true; lastBlockAttemptG = playClockS - .05; lastBlockAttemptT = performance.now() / 1000 - .05; executeStrike(e, 10, performance.now()); blocking = false;
  const stag = isStaggered(e); e._ripAt = performance.now() / 1000 - .25; tick();
  const k = foeDeflectK(e), r1 = ['shR', 'shL', 'spine'].map(j => B[j].rotation.toArray().slice(0, 3)), h1 = hand();
  const hL = rig.hb.map.find(([j]) => j === 'wrL')[1].getWorldPosition(new THREE.Vector3()), feet = rig.root.parent.position.y, P0 = rig.root.parent.position;
  const off = (r, j) => Math.max(...r.map((v, i) => Math.abs(v - D[j][i])));
  window._DF = { e, rig };
  const out = { stag, k: +k.toFixed(2), at: ['shR', 'shL', 'spine'].map((j, i) => +off(r1[i], j).toFixed(3)), rest: ['shR', 'shL', 'spine'].map((j, i) => +off(r0[i], j).toFixed(3)), hand: +h1.distanceTo(h0).toFixed(2), handDrop: +(h0.y - h1.y).toFixed(2), wpnY: +(h1.y - feet).toFixed(2), offY: +(hL.y - feet).toFixed(2), arm: +hbArmLen(rig, 'R').toFixed(3), wpnOut: +Math.hypot(h1.x - P0.x, h1.z - P0.z).toFixed(2), offOut: +Math.hypot(hL.x - P0.x, hL.z - P0.z).toFixed(2) };
  e._ripAt = performance.now() / 1000 - .95; tick(); out.after = +foeDeflectK(e).toFixed(2); out.back = +Math.abs(B.shR.rotation.z - r0[0][2]).toFixed(3);
  out.env = [0, .05, .1, .3, .45, .675, .9].map(t => { e._ripAt = performance.now() / 1000 - t; return +foeDeflectK(e).toFixed(2); });
  e._ripAt = performance.now() / 1000 - .3; tick(); e.spd = sp; return out; });
console.log('  deflect:', JSON.stringify(dfl));
const FOE_DL = await page.evaluate(() => ({ spineY: FOE_DEFLECT.j.spine[1] }));
check(`parried perfectly, a ${'Bandit'}'s driver takes the deflect through the zone's tick: its weapon arm, shield arm and spine within ${Math.max(...dfl.at)} of the pose (from ${Math.min(...dfl.rest)} at rest), the builder's weapon hand thrown ${dfl.hand} m`,
  dfl.stag && dfl.k > .9 && dfl.at.every(v => v < .1) && dfl.rest.every(v => v > .3) && dfl.hand > .2, dfl);
// Session 1928 (the critic, 6 Nov: "a shrug", the arms out level and mirrored): the two sides differ, the weapon hand flung at least
// 25 cm further from the body's axis than the off hand (S2532: 0.45 of the arm, which is 23 cm on a 0.52 m arm; the foe measured is whoever loaded first), which is dropped in by the hip, and the trunk turned away from the blade
check(`the deflect is not mirrored: the weapon hand ${dfl.wpnOut} m out from the body's axis, the off hand ${dfl.offOut} m, at least 0.45 of the arm (${dfl.arm} m) apart (${dfl.wpnY} and ${dfl.offY} m up), the spine turned ${FOE_DL.spineY}`, dfl.wpnOut - dfl.offOut > .45 * dfl.arm && FOE_DL.spineY < -.2, dfl);
check(`the deflect comes in by .1 s, holds to .45 and is gone by .9 (${dfl.env.join(', ')}); after it the arm is its own again`, dfl.env[0] === 0 && dfl.env[2] === 1 && dfl.env[4] === 1 && dfl.env[5] > 0 && dfl.env[5] < 1 && dfl.env[6] === 0 && dfl.after === 0 && dfl.back < .1, dfl);
const shotD = await page.evaluate(() => { const { e } = _DF; parryFlashEnd(e); e._ripAt = performance.now() / 1000 - .3; ZE.includes(e) || 0; tickPeople(1 / 60, performance.now()); e.mesh.lookAt(px, e.mesh.position.y, pz); foeDeflect(e);
  const m = e.mesh.position, cv = REN.domElement, cam = new THREE.PerspectiveCamera(40, cv.width / cv.height, .05, 60), d = new THREE.Vector3(px - m.x, 0, pz - m.z).normalize(), s = new THREE.Vector3(-d.z, 0, d.x);
  cam.position.set(m.x + d.x * 3 + s.x * 1.5, m.y + 1.3, m.z + d.z * 3 + s.z * 1.5); cam.lookAt(m.x, m.y + .95, m.z);
  WORLD.scene.updateMatrixWorld(true); REN.render(WORLD.scene, cam); const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0); return o.toDataURL('image/jpeg', .85); });
fs.writeFileSync(path.join(OUT, 'f4-deflect.jpg'), Buffer.from(shotD.split(',')[1], 'base64'));
await page.evaluate(() => { const { e } = _DF; e._ripAt = null; e._ripUntil = null; staggered = staggered.filter(s => s.e !== e); parryFlashEnd(e); });

// the picture: the line from 4 m, then each kind killed
await page.evaluate(() => { const f = _F[4].e; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); px = f.x - fx * 6; pz = f.z - fz * 6; pitch = -.05; });
for (let i = 0; i < 8; i++) { await page.evaluate(() => tickPeople(1 / 60, performance.now())); await g.frames(1); }
// S1468: the line's first frame on software GL is 60–90 s here, on main and on this branch alike, and went past the library's 120 s on CI twice
await page.screenshot({ path: path.join(OUT, 'f4-foes.jpg'), timeout: 240000 });
await page.evaluate(() => { const f = _F[0].e; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); px = f.x - fx * 2.6 + fz * .8; pz = f.z - fz * 2.6 - fx * .8; pitch = -.1; });
for (let i = 0; i < 6; i++) { await page.evaluate(() => tickPeople(1 / 60, performance.now())); await g.frames(1); }
await page.screenshot({ path: path.join(OUT, 'f4-foes-near.jpg'), timeout: 240000 });

// S2742: past PEOPLE_LOD.gear (90 m at Low, 130 Middle, 180 High) what a foe carries is off the eye's layer and its driver is not; back near, both are drawn
const gear = await page.evaluate(() => { const c0 = CAM.position.clone(), q0 = SETTINGS.quality, L = [];
  const held = () => _F.filter(f => f.rig && (f.rig.weapon || f.rig.shieldKit)).map(f => [f.rig, [f.rig.weapon, f.rig.shieldKit].filter(Boolean)]);
  const read = () => held().map(([rig, gs]) => ({ off: gs.every(w => { let ok = true; w.traverse(o => { if (o.isMesh && o.layers.test(CAM.layers)) ok = false; }); return ok; }), drv: rig.mesh.layers.test(CAM.layers) }));
  try { for (const [q, d] of [[0, 120], [2, 120], [2, 200]]) { SETTINGS.quality = q; const f = _F[0].e.mesh.position; CAM.position.set(f.x + d, c0.y, f.z); CAM.updateMatrixWorld(true);
      for (let i = 0; i < 3; i++) tickPeople(1 / 60, 8e5 + i * 16.7); const r = read(); L.push({ q, d, n: r.length, off: r.filter(x => x.off).length, drv: r.filter(x => x.drv).length }); }
    // S2746: a mesh taken up while already past the line is swept off the eye's layer within PEOPLE_LOD.gearSweep
    const w0 = held()[0][1][0], probe = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1)); w0.parent.add(probe);
    tickPeople(1 / 60, 8e5 + 300); const p0 = probe.layers.test(CAM.layers); tickPeople(1 / 60, 8e5 + 1300); const p1 = probe.layers.test(CAM.layers);
    w0.parent.remove(probe); probe.geometry.dispose(); L.push({ probe: true, at300: p0, at1300: p1 }); }
  finally { SETTINGS.quality = q0; CAM.position.copy(c0); CAM.updateMatrixWorld(true); }
  for (let i = 0; i < 3; i++) tickPeople(1 / 60, 8.1e5 + i * 16.7); const r = read(); L.push({ back: true, n: r.length, off: r.filter(x => x.off).length, drv: r.filter(x => x.drv).length });
  REN.render(scene, CAM); return L; });
console.log('  gear:', JSON.stringify(gear));
const probe = gear.find(x => x.probe), gearL = gear.filter(x => !x.probe);
check(`a far foe's weapon and shield leave the eye's layer past the quality's distance, its driver stays, and both come back near (${gearL.map(x => x.back ? 'near ' + x.off : x.d + ' m q' + x.q + ' ' + x.off + '/' + x.n).join(', ')})`,
  gearL[0].n >= 5 && gearL[0].off === gearL[0].n && gearL[1].off === 0 && gearL[2].off === gearL[2].n && gearL.every(x => x.drv === x.n) && gearL[3].off === 0, gear);
check(`a mesh a far foe takes up past the line leaves the eye's layer at the next sweep (seen at 0.3 s ${probe && probe.at300}, at 1.3 s ${probe && probe.at1300})`, !!probe && probe.at300 === true && probe.at1300 === false, probe);
const dead = await page.evaluate(() => { const f = _F[0], rig = f.rig, before = []; rig.hb.root.traverse(o => { if (o.isMesh) before.push([o, o.material]); });
  f.e.hp = 0; killZoneEnemy(f.e, WORLD.scene, '');
  for (let i = 0; i < 90; i++) tickPeople(1 / 60, 7e5 + i * 16.7);
  // fallen: the builder's head low over the ground and by the driver's
  rig.root.parent.updateMatrixWorld(true); const hb = rig.hb.map.find(([j]) => j === 'head')[1].getWorldPosition(new THREE.Vector3()), hd = rig.B.head.getWorldPosition(new THREE.Vector3());
  const shaded = before.filter(([o, m]) => m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile);
  return { cloned: before.filter(([o, m]) => o.material !== m).length, n: before.length, shaded: shaded.length, kept: shaded.filter(([o, m]) => o.material.onBeforeCompile === m.onBeforeCompile).length,
    darker: before.filter(([o, m]) => o.material !== m && o.material.color && o.material.color.r <= m.color.r * .36 + 1e-6).length, head: +(hb.y - WORLD.worldH(hb.x, hb.z)).toFixed(2), gap: +hb.distanceTo(hd).toFixed(2) }; });
check('killed, the builder\'s body is darkened with every garment\'s shader kept, and falls with its driver', dead.cloned === dead.n && dead.shaded > 0 && dead.kept === dead.shaded && dead.darker === dead.n && dead.head < .6 && dead.gap < .3, dead);
// S2893 (backlog I, the critic's s2204): a fallen foe's weapon lay on the driver's gear bone's turn, so a killed Captain's sword stood plumb
// out of the corpse, its tip 1.09 m over the ground. Killed, what it held lies down with its hand: its long axis at most 44° off level
// (the point let down to the ground from a propped hand) and nothing of it 0.45 m over the fallen wrist (the sword stood 0.84 over it)
const laid = await page.evaluate(() => { const out = [];
  for (const f of _F.filter(f => /^(Bandit|Bandit Captain)$/.test(f.n))) { const rig = f.rig; if (!f.e.dead) { f.e.hp = 0; killZoneEnemy(f.e, WORLD.scene, ''); }
    for (let i = 0; i < 240; i++) tickPeople(1 / 60, 7.2e5 + i * 16.7);
    const h = rig.hb && rig.hb.held.find(h => h.o === rig.weapon); if (!h || !h.ax) { out.push({ n: f.n, none: !h, ax: !!(h && h.ax) }); continue; }
    rig.root.parent.updateMatrixWorld(true); const o = h.o, a = h.ax.clone().applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())), bb = new THREE.Box3().setFromObject(o);
    out.push({ n: f.n, up: +Math.abs(a.y).toFixed(2), top: +(bb.max.y - rig.hb.P.byName['wrist.' + (h.sd || 'R')].getWorldPosition(new THREE.Vector3()).y).toFixed(2)}); }
  return out; });
console.log('  laid:', JSON.stringify(laid));
check(`killed, a foe's weapon lies down with its hand, not standing out of the body (${laid.map(x => x.n + ' ' + x.up + ' of plumb, top ' + x.top + ' m over the wrist').join('; ')})`, laid.length === 2 && laid.every(x => x.up <= .72 && x.top < .45), laid);
await page.evaluate(() => { REN.render(scene, CAM); });
// S2859 — the elite's mark (Michael's B on #2204: a scar, a better weapon; the elites are S2855's foeElitePack): three Bandits in a tier-3 pack,
// built as the game builds them. The one chosen wears a scar, its hood thrown back, and its weapon made again gilt and bright; the other two
// are as they were, and the plain genome of the elite's id is unchanged
const elite = await page.evaluate(() => { const f0 = _F[0].e, L = [0, 1, 2].map(i => { const x = f0.mesh.position.x + 3 + i * 1.4, z = f0.mesh.position.z - 3;
    const e = keyFoe(buildZoneEnemy(WORLD.scene, [], x, z, 'Bandit', null), 'f4elite:' + i); e.mesh.position.set(x, WORLD.worldH(x, z), z); e.mesh.visible = true; if (!e.mesh.parent) WORLD.scene.add(e.mesh); return e; });
  const E = foeElitePack(L, 'f4elite', 3), olds = L.map(e => e.limbs.person.weapon);
  CAM.position.set(L[1].mesh.position.x, L[1].mesh.position.y + 1.65, L[1].mesh.position.z + 4); CAM.updateMatrixWorld(true);
  let k = 0; HBODY.last = -1e9; while (L.some(e => !e.limbs.person.hb || e.limbs.person.hb.cold) && k++ < 1500) tickPeople(1 / 60, 9e5 + k * (HBODY.gap + 1));
  return { k, chosen: !!E, out: L.map((e, i) => { const R = e.limbs.person, names = new Set(); if (R.hb) R.hb.root.traverse(o => names.add(o.name));
    return { elite: !!e.elite, built: !!R.hb, scar: R.hbG.scar || null, hood: R.hbG.dress.hood, hoodUp: names.has('hoodUp'), gilt: !!(R.weapon && R.weapon.userData.elite && R.weapon !== olds[i] && R.weapon.parent),
      plainHood: HB_GENOMES.get('foe:' + e.id).dress.hood, plainScar: HB_GENOMES.get('foe:' + e.id).scar || null }; }) }; });
console.log('  elite:', JSON.stringify(elite));
{ const E = elite.out.filter(o => o.elite), N = elite.out.filter(o => !o.elite);
  check(`one of a tier-3 pack of three is the elite, and it is marked: a scar (${E[0] && E[0].scar}), its hood down, its weapon gilt; the other two plain, and its id's own genome unchanged (hood ${E[0] && E[0].plainHood})`,
    elite.chosen && E.length === 1 && elite.out.every(o => o.built) && !!E[0].scar && E[0].hood === 'down' && !E[0].hoodUp && E[0].gilt && E[0].plainHood === 'up'
    && N.every(o => o.hood === 'up' && o.hoodUp && !o.gilt), elite); }
// S2916 — cowering (foes and bosses B: a broken pack's survivor below ground cowers, killable, no blow; e._cower, set by the rules). The
// Highwayman, alive and built: down on its haunches, its head bone under 0.7 of where it stands (0.63), the left hand clasped to the nape (within 0.3 m
// of the head), what it holds kept off the floor; and when e._cower is cleared it stands again as it was
const cower = await page.evaluate(() => { const f = _F.find(f => f.n === 'Highwayman'), rig = f.rig, e = f.e, B = rig.B, v = new THREE.Vector3(), y0 = e.mesh.position.y;
  const at = () => { rig.root.parent.updateMatrixWorld(true); const box = rig.weapon && rig.weapon.parent ? new THREE.Box3().setFromObject(rig.weapon) : null;
    return { head: +(B.head.getWorldPosition(v).y - y0).toFixed(3), wrL: +B.wrL.getWorldPosition(new THREE.Vector3()).distanceTo(B.head.getWorldPosition(v)).toFixed(3), wpn: box ? +(box.min.y - y0).toFixed(3) : null }; };
  const run = n => { for (let i = 0; i < n; i++) tickPeople(1 / 60, 1.1e6 + (window._ck = (window._ck || 0) + 1) * 16.7); };
  run(60); const stand = at(); e._cower = true; run(90); const low = at(), w = +rig.w.cower.toFixed(2); e._cower = false; run(90); const up = at();
  return { built: !!(rig.hb && !rig.hb.cold), stand, low, w, up }; });
console.log('  cower:', JSON.stringify(cower));
check(`a cowering foe is down, its hand at its nape, what it holds off the floor, and stands again after (head ${cower.stand.head} → ${cower.low.head} → ${cower.up.head} m; hand ${cower.low.wrL} m from the head; weapon's foot ${cower.low.wpn} m)`,
  cower.built && cower.w > .95 && cower.low.head < .7 * cower.stand.head && cower.low.wrL < .3 && (cower.low.wpn == null || cower.low.wpn > .02) && Math.abs(cower.up.head - cower.stand.head) < .03, cower);
check('no page errors', g.errs.length === 0, g.errs.slice(0, 3));
await g.close();
