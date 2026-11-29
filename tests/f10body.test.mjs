// Card F10 (Session 1246): the player's own body from the builder's genome, in the new look. The creator writes the genome
// (worldState.look.hb, the character row), third person wears the builder's body over the 17-bone driver (F4's hbAttach and
// hbPose), the same body after a save and a reload, its bones moving through a walk, a swing and a roll over fixed ticks, and
// what the player wears and holds on it. Pictures in docs/prototypes/f10/.
import { boot, check, ROOT } from './lib/game.mjs';
import fs from 'fs'; import path from 'path';
const OUT = path.join(ROOT, 'docs', 'prototypes', 'f10'); fs.mkdirSync(OUT, { recursive: true });
const g = await boot(); const { page } = g;
page.on('pageerror', e => console.log('  pageerror:', (e.stack || e.message).slice(0, 500)));

// ── the creator: a tall woman of the Markmen, her face rolled from her seed ──
await page.click('#sb'); await page.waitForTimeout(1500);
const pick = (label) => page.evaluate((label) => { const b = [...document.querySelectorAll('#cc-look-rows button')].find(x => x.textContent === label); if (b) b.click(); return !!b; }, label);
await page.evaluate(() => { const b = [...document.querySelectorAll('#cc-people-grid button')].find(x => /mark/i.test(x.textContent)); if (b) b.click(); });
await page.waitForTimeout(500);
// S2804 (#2185 B): the Height row is a stepper in metres, 1 cm a step, inside the people's range; stepped to its top
// S2815: the row starts at the seed's stature, not the middle: stepped first to the foot of the range, then counted up to its top
const tallest = () => page.evaluate(() => { for (let k = 0; k < 40; k++) { const b = [...document.querySelectorAll('#cc-look-rows .cc-height button')].find(x => x.textContent === '\u2039'); if (!b || b.disabled) break; b.click(); }
  const foot = (document.querySelector('#cc-look-rows .cc-height-m') || {}).textContent; let n = 0; for (;;) { const b = [...document.querySelectorAll('#cc-look-rows .cc-height button')].find(x => x.textContent === '\u203a'); if (!b || b.disabled || n > 40) break; b.click(); n++; }
  const m = document.querySelector('#cc-look-rows .cc-height-m'); return { foot, steps: n, shown: m && m.textContent, range: m && m.nextSibling && m.nextSibling.nextSibling && m.nextSibling.nextSibling.textContent }; });
// S2806: the build is five silhouettes, run past the people's range; Middling (muscle .61, weight .55) is the nearest to the Strong of before (.70, .64); Strong is now 1 and 1 (S2816: back to Strong, the glass's reach steadied in 54-thirdperson.js)
const rows = { woman: await pick('Woman'), tall: await tallest(), strong: await pick('Strong') };
const cc = await page.evaluate(() => { const R = CCL.rig, H = R && R.rig.hb, L = window._ccLook;
  return { people: window._ccPeople, body: L.body, tall: L.tall, hb: !!H, bones: H && H.P.skeleton.bones.length, driverHidden: H && !R.rig.mesh.visible,
    g: L.hb && L.hb.sliders.g, body: H && +HB.statureOf(R.rig.hbG).toFixed(3), hbPeople: L.hb && L.hb.people, st: H && +H.st.toFixed(3), beardRow: [...document.querySelectorAll('#cc-look-rows span')].some(s => s.textContent === 'Beard') }; });
check('the creator offers the body, the height in metres (a Markish woman 1.72–1.84, stepped from 1.72 to 1.84 m in 12) and the build (Strong) on the new look', rows.woman && rows.tall.shown === '1.84 m' && rows.tall.range === '1.72–1.84' && rows.tall.foot === '1.72 m' && rows.tall.steps === 12 && rows.strong, rows);
check('the creator\'s figure is the builder\'s body (163 bones) over a hidden driver, and the look carries its genome', cc.hb && cc.bones === 163 && cc.driverHidden && cc.g === 0 && cc.hbPeople === cc.people, cc);
check('a tall Markish woman\'s body is at the top of her people\'s range (1.72 to 1.84 m, crown to sole), and there is no beard row', cc.body > 1.82 && cc.body < 1.85 && !cc.beardRow, cc);
fs.writeFileSync(path.join(OUT, 'f10-creator.png'), await page.locator('#cc-look-cv').screenshot());
// S2804: five steps down shows 1.79 m and builds a body of 1.79 m crown to sole; a change of people keeps the share of the range
{ const down = await page.evaluate(() => { for (let i = 0; i < 5; i++) [...document.querySelectorAll('#cc-look-rows .cc-height button')].find(x => x.textContent === '\u2039').click();
    return document.querySelector('#cc-look-rows .cc-height-m').textContent; });
  await page.waitForTimeout(3000);
  const st = await page.evaluate(() => { const R = CCL.rig; return { tall: window._ccLook.tall, body: R && R.rig.hbG ? +HB.statureOf(R.rig.hbG).toFixed(3) : null }; });
  check('the Height stepper five steps down reads 1.79 m and the figure is 1.79 m tall (within 6 mm)', down === '1.79 m' && st.body != null && Math.abs(st.body - 1.79) < .006, { down, ...st });
  await tallest(); await page.waitForTimeout(1500); }
// S2805 (#2185 B): each people's button shows you as that people would make you, at one scale, with the height under it
{ await page.waitForFunction(() => [...document.querySelectorAll('#cc-people-grid button')].every(b => b.dataset.stature), null, { timeout: 120000 }).catch(() => {});
  const pp = await page.evaluate(() => { const o = {}; for (const b of document.querySelectorAll('#cc-people-grid button')) { const c = b.querySelector('canvas.cc-pp'); let ink = 0;
      if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) ink++; }
      o[b.dataset.pp] = { ms: +b.dataset.ms, st: +b.dataset.stature, shown: (b.querySelector('.cc-pp-m') || {}).textContent, ink: +(ink / (c ? c.width * c.height : 1)).toFixed(3) }; }
    const R = CCL.rig; o.you = R && R.rig.hbG ? +HB.statureOf(R.rig.hbG).toFixed(3) : null; o.people = window._ccPeople; o.gen = CC_PP.gen; o.fresh = Object.fromEntries(Object.keys(CC_PP.keys).map(k => [k, CC_PP.keys[k] === ccPeopleKey(window._ccLook, k)])); return o; });
  const four = ['gatelander', 'markman', 'aurennais', 'oldblood'];
  check('the four peoples\' buttons each show you drawn as that people (a body covering 3–40% of its picture) with your height under it', four.every(k => pp[k] && pp[k].st > 1.3 && pp[k].shown === pp[k].st.toFixed(2) + ' m' && pp[k].ink > .03 && pp[k].ink < .4), pp);
  check('at the top of each range, a Markish woman 1.84 m (the figure\'s own), a Gatelander 1.72, an Aurennaise 1.74, an Old Blood woman 1.56 (within 1 cm)', Math.abs(pp.markman.st - pp.you) < .01 && Math.abs(pp.markman.st - 1.84) < .01 && Math.abs(pp.gatelander.st - 1.72) < .01 && Math.abs(pp.aurennais.st - 1.74) < .01 && Math.abs(pp.oldblood.st - 1.56) < .01, pp);
  fs.writeFileSync(path.join(OUT, 'f10-peoples.png'), await page.locator('#cc-people-grid').screenshot()); }
// S2806 (#2185 B): the Build row is five silhouettes of your own body, slight to strong, run past the people's range and clamped to .05–1
{ await page.waitForFunction(() => { const bs = [...document.querySelectorAll('#cc-look-rows .cc-build button')]; return bs.length === 5 && bs.every(b => !b.dataset.stale); }, null, { timeout: 120000 }).catch(() => {});
  const sil = await page.evaluate(() => { const bs = [...document.querySelectorAll('#cc-look-rows .cc-build button')];
    return { names: bs.map(b => b.textContent), lit: bs.filter(b => b.style.border.includes('200, 168, 74')).map(b => b.textContent), stale: bs.filter(b => b.dataset.stale).length,
      cells: bs.map(b => { const c = b.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, red = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; if (d[i] > 100) red++; } return { area: n, red }; }),
      sil: CC_BUILDS.map(([v]) => { const S = CC_PP.sil[v]; return S && { v, st: +S.st.toFixed(3), ms: S.ms, muscle: +S.muscle.toFixed(3), weight: +S.weight.toFixed(3) }; }),
      range: HB.PEOPLES.markman.body.f, build: window._ccLook.build }; });
  const A = sil.cells.map(c => c.area), S = sil.sil;
  check('the Build row is five silhouettes, Slight, Lean, Middling, Broad, Strong, all drawn, Strong (chosen) in rubric and the rest in ink', sil.names.join() === 'Slight,Lean,Middling,Broad,Strong' && sil.stale === 0 && sil.lit.join() === 'Strong' && sil.cells[4].red > sil.cells[4].area * .9 && sil.cells.filter((c, i) => i !== 4).every(c => c.red === 0 && c.area > 200), sil);
  check('the silhouette grows from slight to strong (area +12% or more, each no smaller than the one before), at one height (within 1 cm)', S.every(Boolean) && A[4] > A[0] * 1.12 && A.every((a, i) => !i || a >= A[i - 1] * .99) && Math.max(...S.map(x => x.st)) - Math.min(...S.map(x => x.st)) < .01, { A, S });
  check('the ends run past the people\'s range of muscle and weight and are held to the builder\'s .05–1', S[0].muscle < sil.range.muscle[0] && S[0].weight < sil.range.weight[0] && S[4].muscle === 1 && S[4].weight > sil.range.weight[1] && S.every(x => x.muscle >= .05 && x.weight >= .05 && x.muscle <= 1 && x.weight <= 1), { S, range: sil.range });
  fs.writeFileSync(path.join(OUT, 'f10-builds.png'), await page.locator('#cc-look-rows .cc-build').screenshot()); }
// the crown braid and the plait over the shoulder (Session 1444), and shaved sides (Session 1447): the creator's Style row offers them on the new look and the figure wears them
{ const was = await page.evaluate(() => window._ccLook.style), st = {};
  for (const [label, want] of [['A crown braid', 'crown'], ['A plait over the shoulder', 'plait'], ['Shaved sides', 'shaved']]) { const ok = await pick(label); await page.waitForTimeout(3000);
    st[want] = await page.evaluate(() => { const R = CCL.rig; return { ok: true, look: window._ccLook.style, hair: R && R.rig.hbG && R.rig.hbG.hair.style, tris: R && R.rig.hb ? R.rig.hb.full.filter(m => m.name === 'hair').reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count / 3 : 0), 0) : 0 }; }); st[want].ok = ok; }
  await page.evaluate(w => { window._ccLook.style = w; }, was); await pick('Woman'); await page.waitForTimeout(1500);
  check('the creator offers the crown braid, the plait over the shoulder and shaved sides, and the figure wears each', ['crown', 'plait', 'shaved'].every(k => st[k].ok && st[k].look === k && st[k].hair === k && st[k].tris > 5000), st); }

// S2796 (Michael's B on #2185): on the new look the Style and Beard rows hold only what the builder draws, 12 styles and 5 beard lengths;
// a look saved with another name lights the entry drawn nearest it; a beard chosen survives a change of people
{ const rowBtns = (label) => page.evaluate((label) => { const r = [...document.querySelectorAll('#cc-look-rows > div')].find(d => d.firstChild && d.firstChild.textContent === label);
    return r ? [...r.querySelectorAll('button')].map(b => ({ t: b.textContent, on: /#c8a84a/.test(b.style.cssText) || b.style.border.includes('200, 168, 74') })) : null; }, label);
  await pick('Man'); await page.waitForTimeout(1500);
  const styles = await rowBtns('Style'), beards = await rowBtns('Beard');
  check('on the new look the Style row lists the 12 styles the builder draws and the Beard row its 5 lengths', styles && styles.length === 12 && beards && beards.length === 5 && !styles.some(b => /crest|Curly|afro|Thinning|Warrior/.test(b.t)) && beards.map(b => b.t).join() === 'None,Stubble,Trimmed,Full,Long', { styles: styles && styles.map(b => b.t), beards: beards && beards.map(b => b.t) });
  const near = await page.evaluate(() => { const L = window._ccLook, was = [L.style, L.beard]; L.style = 'mohawk'; L.beard = 'goatee'; ccLookRows();
    const lit = (label) => { const r = [...document.querySelectorAll('#cc-look-rows > div')].find(d => d.firstChild && d.firstChild.textContent === label); return r ? [...r.querySelectorAll('button')].filter(b => b.style.border.includes('200, 168, 74') || /#c8a84a/.test(b.style.cssText)).map(b => b.textContent) : null; };
    const o = { style: lit('Style'), beard: lit('Beard'), kept: [L.style, L.beard] }; L.style = was[0]; L.beard = was[1]; ccLookRows(); return o; });
  check('a look saved as a crest and a goatee keeps its names and lights Cropped and Trimmed, the lengths the builder draws nearest', near.style.join() === 'Cropped' && near.beard.join() === 'Trimmed' && near.kept.join() === 'mohawk,goatee', near);
  await pick('Stubble'); await page.waitForTimeout(1500);
  // through the people grid's own buttons (they set worldState.people too), then back to the people the suite chose
  const kept = await page.evaluate(() => { const bs = [...document.querySelectorAll('#cc-people-grid button')], was = window._ccPeople, i = bs.findIndex(b => b.style.background.includes('58, 42, 22') || b.style.background === '#3a2a16');
    const other = bs.find((b, j) => j !== i); other.click(); const o = { from: was, to: window._ccPeople, beard: window._ccLook.beard }; if (bs[i]) bs[i].click(); o.back = window._ccPeople; o.beardBack = window._ccLook.beard; return o; });
  check('a beard chosen survives a change of people and back (it became Full before)', kept.beard === 'stubble' && kept.beardBack === 'stubble' && kept.to !== kept.from && kept.back === kept.from, kept);
  await pick('Woman'); await page.waitForTimeout(1500); }

// ── into the world, third person ──
await page.evaluate(() => ccBegin()); await page.waitForTimeout(9000); await g.hide();
await page.evaluate(() => goToZone('world', 13100, 25450, 0, 'x')); await page.waitForTimeout(9000); await g.hide();
// the game's own loop driven a tick at a time (1/60 s), the render stubbed; the loop's clock (prevT) is cleared afterwards, so the
// next real frame takes the loop's longest step (0.05 s): left ahead of the page's frames (or set to performance.now(), which on
// software GL can be 18 s past the next frame's own timestamp) the next real frame reads a negative step
const drive = (fn, arg) => page.evaluate(([src, arg]) => { const raf = window.requestAnimationFrame, rr = REN.render; window.requestAnimationFrame = () => 0; REN.render = () => {};
  let t = performance.now(); prevT = t; const step = () => { t += 1000 / 60; loop(t); };
  // a quest's popup (it comes on a timer) pauses the loop: kept shut, as g.hide() does
  for (const id of ['intro-overlay', 'quest-popup']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } try { _introFadeActive = false; } catch (e) {}
  try { return (new Function('step', 'arg', src))(step, arg); } finally { window.requestAnimationFrame = raf; REN.render = rr; prevT = 0; } }, [fn.toString().replace(/^[^{]*{/, '').replace(/}$/, ''), arg]);
const body = () => drive(() => { thirdPerson = true; for (let i = 0; i < 4; i++) step(); const R = TP.rig, H = R.rig.hb;
  return { hb: !!H, bones: H && H.P.skeleton.bones.length, driverHidden: H && !R.rig.mesh.visible, full: H && H.full.every(m => m.visible), inScene: R.root.parent === scene,
    stature: H && +(H.st * H.root.scale.x * R.root.scale.x).toFixed(3), st: H && +H.st.toFixed(3), body: H && +HB.statureOf(R.rig.hbG).toFixed(3), meshes: H && H.full.length, saved: JSON.stringify(worldState.look.hb), built: JSON.stringify(R.hbSaved),
    tris: H && H.full.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), ms: Math.round(TP_HB.ms / Math.max(1, TP_HB.n)) }; });
const b1 = await body();
console.log('  body:', JSON.stringify({ ...b1, saved: b1.saved.length, built: b1.built.length }));
check('in third person the player is the builder\'s body (163 bones), the 17-bone driver hidden under it', b1.hb && b1.bones === 163 && b1.driverHidden && b1.full && b1.inScene, b1);
check('at the genome\'s own stature (within 1 cm), the one the creator showed', Math.abs(b1.stature - b1.st) < .01 && Math.abs(b1.st - cc.st) < .005, { b1: b1.stature, cc: cc.st });
check('the body is built from the genome the character row holds', b1.saved === b1.built && b1.saved.length > 100, { saved: b1.saved.slice(0, 120) });

// ── its bones move through a walk, a swing and a roll, over fixed ticks ──
const motion = await drive(() => { EQ.weapon = { name: 'Steel Sword', slot: 'weapon', weaponShape: 'sword', weight: 3 }; EQ.offhand = null; swingT = 0; _pendingStrike = null; for (let i = 0; i < 6; i++) step();
  const R = TP.rig, sk = R.rig.hb.P.skeleton, snap = () => { R.root.updateMatrixWorld(true); sk.update(); return Float32Array.from(sk.boneMatrices); };
  const diff = (a, b) => { let n = 0, w = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > 1e-4) n++; w = Math.max(w, d); } return { n, w: +w.toFixed(3) }; };
  const rest = snap(), out = {};
  // a walk: W held for 40 ticks, the game's own loop moving you
  K['KeyW'] = true; for (let i = 0; i < 40; i++) step(); out.walk = diff(rest, snap()); K['KeyW'] = false; for (let i = 0; i < 30; i++) step();
  // a swing
  const r2 = snap(); swingT = ANIM_PARAMS.swing.normalDur; _pendingStrike = { resolveFn: () => {}, isPow: false, fired: false }; let mid = null, k = 0;
  while (swingT > 0 && k++ < 120) { step(); if (!mid && TP.swMax > 0 && 1 - swingT / TP.swMax > .45) mid = snap(); } out.swing = mid ? diff(r2, mid) : null;
  // the sword's grip stays in the builder's right fist through it
  for (let i = 0; i < 10; i++) step();
  // a roll: the body tumbles head over heels (the root turns), the builder's group with it
  const tr = () => { const q = new THREE.Quaternion(); R.rig.hb.root.getWorldQuaternion(q); return q; };
  const q0 = tr(); let turned = 0; const rl = { p: 0 }; for (let i = 0; i <= 20; i++) { rl.p = i / 20; tpRollTumble(R, rl); tpHBPose(R); turned = Math.max(turned, 2 * Math.acos(Math.min(1, Math.abs(q0.dot(tr()))))); }
  out.roll = +turned.toFixed(2); for (let i = 0; i < 4; i++) step();
  return out; });
console.log('  motion:', JSON.stringify(motion));
check('walking 40 ticks, the builder\'s bones move with the stride', motion.walk.n > 300 && motion.walk.w > .05, motion.walk);
check('mid-swing the builder\'s bones are in the swing\'s pose', motion.swing && motion.swing.n > 150 && motion.swing.w > .1, motion.swing);
check('through a roll the body turns over (past 2.5 rad)', motion.roll > 2.5, motion.roll);

// ── what is worn and held: a cuirass, a sword, a shield and a cloak on the builder's body ──
const worn = await drive(() => { const mat = MATERIALS.find(m => m.name === 'Iron');
  EQ.chest = { name: 'Iron Cuirass', slot: 'chest', material: 'Iron', tier: mat.tier }; EQ.weapon = { name: 'Steel Sword', slot: 'weapon', weaponShape: 'sword', weight: 3 };
  EQ.offhand = { name: 'Kite Shield', slot: 'offhand', shieldType: 'shield', matCol: 0x8a6030 }; EQ.back = { name: 'Wool Cloak', slot: 'back', cloak: 'wool' };
  EQ.head = { name: 'Steel Helm', slot: 'head', material: 'Steel', tier: 4 };
  /* the sword drawn and kept so: five seconds at peace sheathe it, and since Session 2451 a sheathed sword is worn, not held */
  drawWeapon(); _lastSwingG = playClockS;
  for (let i = 0; i < 4; i++) step(); const R = TP.rig, H = R.rig.hb, names = new Set(); if (TP.sig !== tpSig()) return { names: ['not rebuilt'], held: [], dress: [] }; H.root.traverse(o => { if (o.isMesh && o.visible) names.add(o.name.replace(/\d+$/, '')); });
  R.root.updateMatrixWorld(true); const by = H.P.byName, sd = HBODY.swap ? 'L' : 'R', fist = new THREE.Vector3(); [2, 3, 4, 5].forEach(f => fist.add(by[`finger${f}-2.${sd}`].getWorldPosition(new THREE.Vector3()))); fist.multiplyScalar(.25);
  const held = R.hbHeld.map(h => { const v = new THREE.Vector3(); h.c.getWorldPosition(v); let n = 0; h.c.traverse(o => { if (o.isMesh && o.visible) n++; }); return { kit: h.o.userData.kit || null, meshes: n, inBuilder: h.c.parent === H.root, gap: +v.distanceTo(fist).toFixed(3) }; });
  return { names: [...names].sort(), held, dress: Object.keys(R.rig.hbG.dress).filter(k => R.rig.hbG.dress[k] && typeof R.rig.hbG.dress[k] === 'object'),
    helm: H.P.helm && H.P.helm.tier, helmFit: !!(H.P.tierFit && H.P.tierFit.h.group.parent === by.head), mid: !!H.mid }; });
console.log('  worn:', JSON.stringify(worn));
check('the cuirass is mail on the builder\'s body, the cloak its cloak', worn.names.includes('mail') && worn.names.some(n => /^cloak/.test(n)), worn.names);
check('a Steel helm is the builder\'s helm of its tier (helms.js), fitted to the player\'s head', worn.helm === 4 && worn.helmFit, { helm: worn.helm, fit: worn.helmFit });
// the heavy line's chest by its family (Session 1260): Wooden's lamellar the builder's scales, Bronze's muscle cuirass and Steel's plate its sheet metal
const fam = await drive(() => { const out = {}; for (const t of [1, 2, 3, 4, 10]) { const m = MATERIALS[t - 1]; EQ.chest = { name: m.name + ' Cuirass', slot: 'chest', material: m.name, tier: t };
    for (let i = 0; i < 4; i++) step(); const H = TP.rig.rig.hb, k = []; H.root.traverse(o => { if (o.isMesh && /^mail/.test(o.name)) k.push(o.material.customProgramCacheKey().replace(/[\[{].*$/, '').replace(/[-\d.,]+$/, '').replace(/:\w+(\+glow)?$/, '')); }); out[m.name] = [...new Set(k)].join('+'); }
  EQ.chest = { name: 'Iron Cuirass', slot: 'chest', material: 'Iron', tier: 3 }; for (let i = 0; i < 4; i++) step(); return out; });
console.log('  chest by family:', JSON.stringify(fam));
check('a Wooden chest is lamellar (the builder\'s scales), Bronze the muscle cuirass, Iron mail, Steel and Cosmic plate', fam.Wooden === 'scales' && fam.Bronze === 'muscle' && fam.Iron === 'mail' && fam.Steel === 'plate' && fam.Cosmic === 'plate', fam);
// gauntlets and greaves by family (Session 1263): Wooden's boards over leather gloves, Bronze's sheet, Iron's mail with cuisses, Steel's
// and Cosmic's plate with cuisses; each piece a shell of its own on the builder's body, read off its material
const gg = await drive(() => { const out = {}; for (const t of [1, 2, 3, 4, 10]) { const m = MATERIALS[t - 1];
    EQ.hands = { name: m.name + ' Gauntlets', slot: 'hands', material: m.name, tier: t }; EQ.legs = { name: m.name + ' Greaves', slot: 'legs', material: m.name, tier: t };
    for (let i = 0; i < 4; i++) step(); const H = TP.rig.rig.hb, k = {}; H.root.traverse(o => { if (o.isMesh && o.visible && /^(vambrace|gloves|greaves|cuisses)$/.test(o.name)) k[o.name] = o.material.customProgramCacheKey ? o.material.customProgramCacheKey().replace(/[\[{(].*$/, '').replace(/[-\d.,]+$/, '').replace(/:\w+(\+glow)?$/, '') : 'leather'; });
    out[m.name] = ['vambrace', 'gloves', 'greaves', 'cuisses'].map(n => k[n] || '-').join(' '); }
  EQ.hands = null; EQ.legs = null; for (let i = 0; i < 4; i++) step(); return out; });
console.log('  gauntlets and greaves:', JSON.stringify(gg));
check('gauntlets and greaves on the body by family: Wooden boards, Bronze sheet, Iron mail with cuisses, Steel and Cosmic plate with cuisses',
  /^scales \S*leather\S* scales -$/.test(gg.Wooden) && /^sheet \S*leather\S* sheet -$/.test(gg.Bronze) && gg.Iron === 'mail mail mail mail' && gg.Steel === 'sheet sheet sheet sheet' && gg.Cosmic === 'sheet sheet sheet sheet', gg);
// the tiers' signatures on plate (Session 1265): Mithril fluted to Cosmic inlaid, on the cuirass and the greaves, each with its glow
const sig = await drive(() => { const out = {}; for (const t of [4, 5, 6, 7, 8, 9, 10]) { const m = MATERIALS[t - 1];
    for (const [s, k] of [['chest', 'Cuirass'], ['legs', 'Greaves']]) EQ[s] = { name: m.name + ' ' + k, slot: s, material: m.name, tier: t };
    for (let i = 0; i < 4; i++) step(); const H = TP.rig.rig.hb, k = {}; H.root.traverse(o => { if (o.isMesh && o.visible && /^(mail|greaves)$/.test(o.name)) k[o.name] = o.material.customProgramCacheKey().replace(/[\[{(].*$/, ''); });
    out[m.name] = k.mail + ' ' + k.greaves; }
  EQ.chest = null; EQ.legs = null; for (let i = 0; i < 4; i++) step(); return out; });
console.log('  signatures:', JSON.stringify(sig));
check('plate carries its tier\'s signature and glow: Steel plain, Mithril fluted, Adamant heavy, Obsidian faceted, Draconic scaled, Demonic spiked, Cosmic inlaid',
  sig.Steel === 'plate sheet' && ['Mithril:fluted', 'Adamant:heavy', 'Obsidian:faceted', 'Draconic:scaled', 'Demonic:spiked', 'Cosmic:inlaid'].every(x => { const [n, k] = x.split(':'); return sig[n] === `plate:${k}+glow sheet:${k}+glow`; }), sig);
// the light line's hood (Session 1269): the builder's hood up with no cloak, and over a cloak that has none of its own
const hood = await drive(() => { const m = MATERIALS[2], out = {}, names = () => { const k = new Set(); TP.rig.rig.hb.root.traverse(o => { if (o.isMesh && o.visible && /^(hood|cloak)/.test(o.name)) k.add(o.name.replace(/\d+$/, '')); }); return [...k].sort().join(','); };
  EQ.back = null; EQ.head = { name: m.name + ' Hood', slot: 'head', material: m.name, tier: 3, line: 'light' }; for (let i = 0; i < 4; i++) step(); out.alone = names();
  EQ.back = { name: 'Wool Cloak', slot: 'back', cloak: 'wool' }; for (let i = 0; i < 4; i++) step(); out.cloak = names();
  EQ.back = null; EQ.head = { name: m.name + ' Cowl', slot: 'head', material: m.name, tier: 3, line: 'robe' }; for (let i = 0; i < 4; i++) step(); out.robe = names();
  out.robeCol = TP.rig.rig.hbG.dress.cowl && TP.rig.rig.hbG.dress.cowl.map(v => Math.round(v * 255)).join(',');
  EQ.head = null; EQ.back = null; for (let i = 0; i < 4; i++) step(); out.none = names(); return out; });
console.log('  light hood:', JSON.stringify(hood));
check('the light line\'s hood is the builder\'s hood up, alone and over a hoodless cloak; gone when taken off', /hoodUp/.test(hood.alone) && !/cloak/.test(hood.alone) && /cloak/.test(hood.cloak) && /hoodUp/.test(hood.cloak) && hood.none === '', hood);
check('the robe line\'s cowl is the same hood up in the robe\'s dye (Session 1271: Iron\'s 0x2e3e5e)', /hoodUp/.test(hood.robe) && hood.robeCol === '46,62,94', hood);
// a robe's raised hood takes its tier's dressing (Session 2109; helms.js's hoodDress, OG-052): Iron plain, Mithril and Obsidian a ring, Adamant antlers,
// Draconic the crescent, Demonic horns, Cosmic the halo; the light line's hood at the same tier stays plain
const hoodTier = await drive(() => { const out = {};
  EQ.back = null; for (const t of [3, 5, 6, 7, 8, 9, 10]) { const m = MATERIALS[t - 1]; EQ.head = { name: m.name + ' Cowl', slot: 'head', material: m.name, tier: t, line: 'robe' }; for (let i = 0; i < 4; i++) step();
    const P = TP.rig.rig.hb.P, d = P.hood && P.hood.dress; out[t] = d ? { tier: d.tier, tris: d.tris, draws: d.draws, onHead: !!(P.tierFit && P.tierFit.h.group.parent === P.byName.head) } : null; }
  const m = MATERIALS[9]; EQ.head = { name: m.name + ' Hood', slot: 'head', material: m.name, tier: 10, line: 'light' }; for (let i = 0; i < 4; i++) step();
  out.light = !!(TP.rig.rig.hb.P.hood && TP.rig.rig.hb.P.hood.dress); EQ.head = null; for (let i = 0; i < 4; i++) step(); return out; });
console.log('  robe hoods by tier:', JSON.stringify(hoodTier));
check('a robe\'s raised hood takes its tier\'s dressing on the head from Mithril up (antlers, crescent, horns, halo); Iron\'s and the light hood plain',
  hoodTier[3] === null && hoodTier.light === false && [5, 6, 7, 8, 9, 10].every(t => { const d = hoodTier[t]; return d && d.tier === t && d.tris > 0 && d.onHead; }), hoodTier);
// the bow's draw on the builder's fingers (Session 1270): the right fist opens into the archer's hook as the string comes back, the little
// finger left folded, and closes again when the arrow is loosed
const bow = await drive(() => { const out = {}; EQ.weapon = { name: 'Hunting Bow', slot: 'weapon', weaponShape: 'bow', weight: 2 }; EQ.offhand = null; for (let i = 0; i < 6; i++) step();
  const R = TP.rig, by = R.rig.hb.P.byName, sd = HBODY.swap ? 'L' : 'R', W = n => new THREE.Vector3().setFromMatrixPosition(by[n].matrixWorld);
  const open = () => { R.root.updateMatrixWorld(true); return { tip: +((W(`finger2-3.${sd}`).distanceTo(W(`metacarpal2.${sd}`)) + W(`finger3-3.${sd}`).distanceTo(W(`metacarpal3.${sd}`))) / 2).toFixed(4), pinky: +W(`finger5-3.${sd}`).distanceTo(W(`metacarpal4.${sd}`)).toFixed(4) }; };
  out.rest = open(); _bowDrawing = true; _bowDrawT = 0; for (let i = 0; i < 40; i++) step(); out.drawn = open();
  _bowDrawing = false; _bowDrawT = 0; for (let i = 0; i < 40; i++) step(); out.after = open(); EQ.weapon = null; for (let i = 0; i < 4; i++) step(); return out; });
console.log('  bow draw:', JSON.stringify(bow));
check('drawing a bow opens the right fist into the hook (the first fingers\' tips 2 cm further out), the little finger folded, and closes it after',
  bow.drawn.tip > bow.rest.tip + .02 && Math.abs(bow.drawn.pinky - bow.rest.pinky) < .002 && Math.abs(bow.after.tip - bow.rest.tip) < .002, bow);
// the pack on the back by island (Session 2217; Michael's B on #1504): the Gatelands' wicker creel, the Mark's birch frame, Aurenne's
// saddle-roll, built by people.js's buildBackpack on the chest bone with its two straps, 0 points of the body inside it; gone when sold
const packs = await drive(() => { const out = {}, look = () => { const P = TP.rig.rig.hb && TP.rig.rig.hb.P, b = P && P.root.getObjectByName('backpack'); let straps = 0; if (P) P.root.traverse(o => { if (o.name === 'packStrap' && o.visible) straps++; });
    return b ? { kind: b.userData.kind, bone: b.parent && b.parent.name, straps, inside: P.backpack && P.backpack.inside, arm: P.backpack && P.backpack.armInside, through: P.backpack && P.backpack.strap.worst } : null; };
  EQ.back = null; EQ.head = null; EQ.weapon = null; EQ.offhand = null; const keep = BAG.slice(); BAG.length = 0;
  for (const nk of ['gatelands', 'mark', 'aurenne']) { BAG.length = 0; BAG.push(packItem(nk)); for (let i = 0; i < 4; i++) step(); out[nk] = look(); }
  BAG.length = 0; for (let i = 0; i < 4; i++) step(); out.none = look(); BAG.push(...keep); for (let i = 0; i < 4; i++) step(); return out; });
console.log('  packs:', JSON.stringify(packs));
check('a pack in the bag is on your back by island (creel, frame, saddle-roll) on the chest bone, two straps, nothing of you inside it or through them; none without one',
  [['gatelands', 'creel'], ['mark', 'frame'], ['aurenne', 'roll']].every(([nk, k]) => { const p = packs[nk]; return p && p.kind === k && /^spine0[34]$/.test(p.bone) && p.straps === 2 && p.inside === 0 && p.arm === 0 && p.through <= 0; }) && packs.none === null, packs);
check('in third person the new body bakes no middle level (it is baked when first person asks)', worn.mid === false, { mid: worn.mid });
// the rod's cast (Session 2224; Michael's B on #1504): while a line is out (ROD.cast) the rod is in your hand in both views, held out
// over the water at 35°, its line from the tip's loop to a float on the cast's spot; when the cast ends it is lifted, then put away
const rod = await drive(() => { const out = {}; BAG.length = 0; BAG.push({ ...ROD_ITEM }); ROD.cast = null; ROD_FX.until = 0; const t = 50 * 1440 + 600; worldState.gameTimeAbsMinutes = t;
  const f = [-Math.sin(yaw), -Math.cos(yaw)], cast = () => { ROD.cast = { x: px, z: pz, wx: px + f[0] * 3, wz: pz + f[1] * 3, at: t, bite: t + 20, R: () => .5, key: 'test' }; };
  for (const fp of [false, true]) { thirdPerson = !fp; for (let i = 0; i < 3; i++) step(); cast(); step(); ROD_FX.t0 = performance.now() - 2000; for (let i = 0; i < 3; i++) step();
    const F = ROD_FX, ahead = (F.tip.x - px) * f[0] + (F.tip.z - pz) * f[1], a = F.line && F.line.geometry.attributes.position;
    const kit = fp ? vmSword && vmSword.userData.kit && vmSword.userData.kit.userData.kit : TP.rig.weapon && TP.rig.weapon.userData.kit;
    const held = !fp && TP.rig.hbHeld && TP.rig.hbHeld.find(h => h.o === TP.rig.weapon);
    out[fp ? 'fp' : 'tp'] = { kit, inBuilder: !fp ? !!(held && held.c.parent) : null, e: +F.e.toFixed(1), up: +(F.tip.y - jumpY).toFixed(2), ahead: +ahead.toFixed(2),
      float: F.bob && F.bob.parent === scene ? +Math.hypot(F.bob.position.x - ROD.cast.wx, F.bob.position.z - ROD.cast.wz).toFixed(3) : null, floatY: F.bob && +F.bob.position.y.toFixed(3),
      lineFromTip: a ? +Math.hypot(a.getX(0) - F.tip.x, a.getY(0) - F.tip.y, a.getZ(0) - F.tip.z).toFixed(3) : null };
    ROD.cast = null; step(); out[(fp ? 'fp' : 'tp') + 'Lift'] = workKind(); ROD_FX.until = performance.now() - 1; for (let i = 0; i < 3; i++) step();
    out[(fp ? 'fp' : 'tp') + 'After'] = workKind(); out[(fp ? 'fp' : 'tp') + 'Gone'] = !(ROD_FX.line && ROD_FX.line.parent); }
  thirdPerson = true; BAG.length = 0; for (let i = 0; i < 3; i++) step(); return out; });
console.log('  rod:', JSON.stringify(rod));
check('a line out puts the rod in your hand in both views (the builder\'s copy in third person), held out 35° with its tip 2–3.5 m up (4 in first person, carried from the view model\'s camera) and 2–3.2 m ahead; the line runs from the tip to a float on the cast\'s spot; ended, it is lifted, then put away',
  ['tp', 'fp'].every(k => { const r = rod[k]; return r && r.kit === 'rod' && r.e === 35 && r.up > 2 && r.up < (k === 'fp' ? 4 : 3.5) && r.ahead > 2 && r.ahead < 3.2 && r.float !== null && r.float < .01 && Math.abs(r.floatY) < .02 && r.lineFromTip < .01 && rod[k + 'Lift'] === 'rod' && rod[k + 'After'] === null && rod[k + 'Gone']; }) && rod.tp.inBuilder, rod);
// the net's cast (Session 2225; Michael's B on #1504): while the net is out (NET.on, from a deck: stubbed here) it is laid in a ring on the
// water, its cork floats on the surface and its curtain hanging under them, a rope from your hands to the first float, both arms out on
// it; when it ends it is pursed and lifted to your hands, then gone. The haul itself is kept off (its clock set far ahead)
const net = await drive(() => { const out = {}, _od = onDeck, keep = { mesh: SHIP.mesh, sailing: SHIP.sailing, speed: SHIP.speed }; BAG.length = 0; BAG.push({ ...NET_ITEM });
  onDeck = () => true; SHIP.mesh = SHIP.mesh || new THREE.Group(); SHIP.sailing = false; SHIP.speed = 1;
  try { thirdPerson = true; NET.on = null; NET_FX.until = 0; for (let i = 0; i < 3; i++) step();
    const f = [-Math.sin(yaw), -Math.cos(yaw)]; NET.on = { s: { cx: px + f[0] * 6, cz: pz + f[1] * 6, r: 4 }, t0: performance.now() + 1e7, x: px, z: pz }; step(); NET_FX.t0 = performance.now() - 5000; for (let i = 0; i < 3; i++) step();
    const F = NET_FX, R = TP.rig, sea = SEA_Y, cy = []; for (let c = 0; c < NET_CORKS; c++) { const m = new THREE.Matrix4(); F.corks.getMatrixAt(c, m); cy.push(new THREE.Vector3().setFromMatrixPosition(m)); }
    const a = F.mesh.geometry.attributes.position; let lo = 0; for (let i = 0; i < a.count; i++) lo = Math.min(lo, a.getY(i) - sea);
    const r = F.rope.geometry.attributes.position, by = R.rig.hb.P.byName, h = new THREE.Vector3().setFromMatrixPosition(by['wrist.L'].matrixWorld).add(new THREE.Vector3().setFromMatrixPosition(by['wrist.R'].matrixWorld)).multiplyScalar(.5);
    out.out = { inScene: F.mesh.parent === scene && F.corks.parent === scene && F.rope.parent === scene, corksOnWater: cy.every(p => Math.abs(p.y - sea) < .05), ring: +Math.hypot(F.ctr.x - px, F.ctr.z - pz).toFixed(2),
      spread: +Math.max(...cy.map(p => Math.hypot(p.x - F.ctr.x, p.z - F.ctr.z))).toFixed(2), deep: +(-lo).toFixed(2), ropeFromHands: +Math.hypot(r.getX(0) - h.x, r.getY(0) - h.y, r.getZ(0) - h.z).toFixed(3),
      ropeToCork: +Math.hypot(r.getX(r.count - 1) - cy[0].x, r.getZ(r.count - 1) - cy[0].z).toFixed(3), arms: +R.shL.rotation.x.toFixed(2), armsR: +R.shR.rotation.x.toFixed(2), bare: workKind() === 'net' && !R.weapon };
    NET.on = null; step(); NET_FX.end = performance.now() - 1000; step(); { const ps = Array.from({ length: NET_CORKS }, (_, c) => { const m = new THREE.Matrix4(); F.corks.getMatrixAt(c, m); return new THREE.Vector3().setFromMatrixPosition(m); }), mid = ps.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length);
      out.pursed = { on: netOut(), spread: +Math.max(...ps.map(p => Math.hypot(p.x - mid.x, p.z - mid.z))).toFixed(2), up: +(mid.y - sea).toFixed(2) }; }
    NET_FX.until = performance.now() - 1; for (let i = 0; i < 3; i++) step(); out.gone = !netOut() && !F.mesh.parent && !F.corks.parent && !F.rope.parent;
  } finally { onDeck = _od; Object.assign(SHIP, keep); NET.on = null; BAG.length = 0; } for (let i = 0; i < 3; i++) step(); return out; });
console.log('  net:', JSON.stringify(net));
check('a net out lies in a ring 3 m off you on the water, its floats on the surface and its curtain under them, a rope from your bare hands to the first float, both arms out on it; ended, it is pursed in and then gone',
  net.out && net.out.inScene && net.out.corksOnWater && Math.abs(net.out.ring - 3) < .01 && net.out.spread > 2 && net.out.spread < 2.5 && net.out.deep > 1.2 && net.out.ropeFromHands < .01 && net.out.ropeToCork < .01 && net.out.arms < -.5 && net.out.armsR < -.5 && net.out.bare && net.pursed.on && net.pursed.spread < 1.2 && net.gone, net);
// the spyglass raised (Session 2236; Michael's B on #1504): up, the kit's draw-tube is in your right fist and the builder's copy of it lies
// along the view with its eye cup at the eye, the right wrist by it and the left under the barrel; the third-person camera comes to the eye
// and the body, too close to see past, is hidden. Lowered, it is put away and the camera goes back. In first person the view model is
// hidden while it is up and shown again after. The raise runs on the wall clock (GLASS_MS), so its start is set back here
const glass = await drive(() => { const out = {}; BAG.length = 0; BAG.push({ ...GLASS_ITEM }); EQ.weapon = null; pitch = .1; const back = () => { GLASS_FX.t0 = performance.now() - 2 * GLASS_MS; GLASS_FX.until = 0; };
  try { thirdPerson = true; for (let i = 0; i < 3; i++) step(); out.camOut = +TP.dist.toFixed(2); glassRaise(); step(); back(); for (let i = 0; i < 3; i++) step();
    const R = TP.rig, H = R.rig.hb, h = R.hbHeld && R.hbHeld.find(x => x.o === R.weapon), E = GLASS_FX.eye, D = GLASS_FX.dir, piece = h && h.c.children[0].children[0];
    if (piece) { piece.updateMatrixWorld(true); const cup = new THREE.Vector3(0, -GLASS_EYE, 0).applyMatrix4(piece.matrixWorld), ax = new THREE.Vector3(0, 1, 0).applyQuaternion(piece.getWorldQuaternion(new THREE.Quaternion())), wr = n => new THREE.Vector3().setFromMatrixPosition(H.P.byName['wrist.' + n].matrixWorld).sub(E);
      out.up = { kit: R.weapon.userData.kit, cup: +cup.distanceTo(E).toFixed(3), axis: +ax.dot(D).toFixed(3), size: +piece.getWorldScale(new THREE.Vector3()).x.toFixed(3), wrR: +wr('R').length().toFixed(3), wrL: +wr('L').dot(D).toFixed(3), cam: +TP.dist.toFixed(3), hidden: !R.root.visible }; }
    glassDown(); step(); GLASS_FX.until = performance.now() - 1; for (let i = 0; i < 3; i++) step(); out.down = { kind: workKind(), cam: +TP.dist.toFixed(2), shown: TP.rig.root.visible };
    thirdPerson = false; for (let i = 0; i < 3; i++) step(); glassRaise(); back(); for (let i = 0; i < 3; i++) step(); out.fp = { vm: VM_SCENE.visible, kind: workKind() };
    glassDown(); step(); GLASS_FX.until = performance.now() - 1; for (let i = 0; i < 3; i++) step(); out.fpDown = { vm: VM_SCENE.visible, kind: workKind() };
  } finally { glassDown(); thirdPerson = true; pitch = 0; BAG.length = 0; } for (let i = 0; i < 3; i++) step(); return out; });
console.log('  glass:', JSON.stringify(glass));
check('the spyglass raised is in your right fist at its true size, its eye cup at the eye (within 1 cm) and its barrel along the view, the right wrist by the eye and the left under the barrel; the camera at the eye and the body hidden; lowered, put away with the camera back out; in first person the view model hidden while it is up',
  glass.up && glass.up.kit === 'glass' && glass.up.cup < .01 && glass.up.axis > .999 && Math.abs(glass.up.size - 1) < .01 && glass.up.wrR < .16 && glass.up.wrL > .3 && glass.up.wrL < .55 && glass.up.cam < .05 && glass.up.hidden
  && glass.down.kind === null && Math.abs(glass.down.cam - glass.camOut) < .3 && glass.down.shown && glass.fp.vm === false && glass.fp.kind === 'glass' && glass.fpDown.vm === true && glass.fpDown.kind === null, glass);
// the raise between (Session 2593): frame by frame on the wall clock, the glass rides in the right fist the whole way up (its distance
// from the wrist holds within 4 cm of the carry's), the right wrist only closes on the eye (no frame takes it more than 1 cm back out),
// and held up it stays put (within 5 mm over ten frames). Before, each frame's reach began on the last one's, and the passes overshot:
// the wrist swung 23 cm out and back mid-raise, the left 0.10 to 0.92 m off the barrel, and held up the glass sat 11 to 18 cm off the fist
const raise = await drive(() => { const out = { f: [] }; BAG.length = 0; BAG.push({ ...GLASS_ITEM }); EQ.weapon = null; pitch = .1;
  try { thirdPerson = true; for (let i = 0; i < 3; i++) step(); glassRaise(); step();
    const m = () => { const R = TP.rig, H = R.rig.hb, h = R.hbHeld && R.hbHeld.find(x => x.o === R.weapon), piece = h && h.c.children[0].children[0]; if (!piece) return null;
      piece.updateMatrixWorld(true); const c = new THREE.Vector3().setFromMatrixPosition(piece.matrixWorld), w = new THREE.Vector3().setFromMatrixPosition(H.P.byName['wrist.R'].matrixWorld);
      return { u: +GLASS_FX.u.toFixed(3), eye: +w.distanceTo(GLASS_FX.eye).toFixed(3), fist: +c.distanceTo(w).toFixed(3) }; };
    for (let i = 1; i <= 36; i++) { GLASS_FX.t0 = performance.now() - i / 36 * GLASS_MS; GLASS_FX.until = 0; step(); out.f.push(m()); }
    out.held = []; for (let i = 0; i < 10; i++) { GLASS_FX.t0 = performance.now() - 2 * GLASS_MS; step(); out.held.push(m()); }
  } finally { glassDown(); GLASS_FX.until = performance.now() - 1; pitch = 0; BAG.length = 0; } for (let i = 0; i < 3; i++) step(); return out; });
// S2820: the frames are read in the order of the raise's u. It runs on the wall clock (GLASS_MS 450 ms), and the frame's own time before the
// pose (on a first raise, the shaders compiling) put u back by up to 0.08 between frames (0.51, then 0.43): the wrist followed u exactly
// and read as backing out. In u's order a pose that truly backs out still does
{ const f = raise.f.filter(Boolean).sort((a, b) => a.u - b.u), fi = f.map(x => x.fist), back = Math.max(0, ...f.slice(1).map((x, i) => x.eye - f[i].eye)), h = raise.held.filter(Boolean), he = h.map(x => x.eye), hf = h.map(x => x.fist);
  const r = { frames: f.length, fist: [Math.min(...fi), Math.max(...fi)], back: +back.toFixed(3), from: f[0] && f[0].eye, to: f[f.length - 1] && f[f.length - 1].eye,
    held: [Math.min(...he), Math.max(...he)], heldFist: [Math.min(...hf), Math.max(...hf)] };
  console.log('  raise:', JSON.stringify(r));
  check('raising the spyglass, it rides in the right fist the whole way (within 4 cm of its carry), the right wrist only closes on the eye (no frame back out by more than 1 cm), and held up the hands stay put (within 5 mm over ten frames)',
    f.length === 36 && h.length === 10 && r.fist[1] - r.fist[0] < .04 && back < .01 && r.from > .5 && r.to < .16 && r.held[1] - r.held[0] < .005 && r.heldFist[1] - r.heldFist[0] < .005, r); }
const sword = worn.held.find(h => h.kit === 'sword'), shield = worn.held.find(h => h.kit === 'kite');
check('a copy of the sword is carried in the builder\'s group with its grip in the right fist (within 2 cm), the shield with it', sword && sword.inBuilder && sword.meshes > 0 && sword.gap < .02 && shield && shield.inBuilder && shield.meshes > 0, worn.held);

// pictures, at noon, in the game's own frames: the third-person camera swapped for one framed on the body (front three-quarters
// at rest and mid-swing, the cloak from behind), the overlays shut and the player kept alive; taken when F10_SHOTS is set (a few
// frames of the world on software GL take minutes, more than CI's shard can spare): F10_SHOTS=1 node tests/f10body.test.mjs
if (process.env.F10_SHOTS) {
  await page.evaluate(() => { forceTime(12); PHP = maxHP; dead = false; TP.deadT = 0; pitch = 0; window._tpCam0 = tpCamera; });
  const shot = async (name, ang, prep) => {
    await page.evaluate(([ang, prep]) => { PHP = maxHP; dead = false; for (const id of ['intro-overlay', 'quest-popup']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
      window.tpCamera = () => { const a = yaw + Math.PI + ang, cx = px + Math.sin(a) * 2.3, cz = pz + Math.cos(a) * 2.3; CAM.position.set(cx, jumpY + 1.55, cz); CAM.lookAt(px, jumpY + 1.05, pz); TP.near = 3.2; TP.dist = 3.2; };
      (new Function(prep))(); }, [ang, prep.toString().replace(/^[^{]*{/, '').replace(/}$/, '')]);
    await g.frames(3); await page.screenshot({ path: path.join(OUT, name) }); };
  await shot('f10-third-rest.png', .6, () => { swingT = 0; EQ.back = null; });
  await shot('f10-third-swing.png', .6, () => { swingT = ANIM_PARAMS.swing.normalDur * .62; _pendingStrike = null; });
  await shot('f10-cloak-back.png', Math.PI + .3, () => { swingT = 0; EQ.back = { name: 'Wool Cloak', slot: 'back', cloak: 'wool' }; });
  for (const nk of ['gatelands', 'mark', 'aurenne']) await shot(`f10-pack-${nk}.png`, Math.PI + .7, new Function(`swingT = 0; EQ.back = null; for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i] && BAG[i].tool === 'pack') BAG.splice(i, 1); BAG.push(packItem('${nk}'));`));
  await page.evaluate(() => { for (let i = BAG.length - 1; i >= 0; i--) if (BAG[i] && BAG[i].tool === 'pack') BAG.splice(i, 1); });
  await shot('f10-third-helm-steel.png', .6, () => { EQ.back = null; EQ.head = { name: 'Steel Helm', slot: 'head', material: 'Steel', tier: 4 }; });
  await shot('f10-third-helm-draconic.png', .6, () => { EQ.head = { name: 'Draconic Helm', slot: 'head', material: 'Draconic', tier: 8 }; });
  // the chest by its family (Session 1260); shot()'s prep is sent as source, so each names its tier itself
  await shot('f10-third-lamellar-wooden.png', .6, () => { EQ.head = null; EQ.chest = { name: MATERIALS[0].name + ' Cuirass', slot: 'chest', material: MATERIALS[0].name, tier: 1 }; });
  await shot('f10-third-muscle-bronze.png', .6, () => { EQ.chest = { name: MATERIALS[1].name + ' Cuirass', slot: 'chest', material: MATERIALS[1].name, tier: 2 }; });
  await shot('f10-third-plate-steel.png', .6, () => { EQ.chest = { name: MATERIALS[3].name + ' Cuirass', slot: 'chest', material: MATERIALS[3].name, tier: 4 }; });
  await shot('f10-third-plate-steel-back.png', Math.PI + .5, () => {});
  // gauntlets and greaves (Session 1263)
  for (const [t, n] of [[1, 'wooden'], [3, 'iron'], [4, 'steel']]) await shot(`f10-gauntlets-greaves-${n}.png`, .6, new Function(`const m = MATERIALS[${t - 1}]; for (const [s, k] of [['chest', 'Cuirass'], ['hands', 'Gauntlets'], ['legs', 'Greaves']]) EQ[s] = { name: m.name + ' ' + k, slot: s, material: m.name, tier: ${t} };`));
  await page.evaluate(() => { EQ.hands = null; EQ.legs = null; });
  await shot('f10-third-plate-cosmic.png', .6, () => { EQ.chest = { name: MATERIALS[9].name + ' Cuirass', slot: 'chest', material: MATERIALS[9].name, tier: 10 }; });
  await page.evaluate(() => { window.tpCamera = window._tpCam0; });
}

// ── the same body after a save and a reload ──
await page.evaluate(() => { EQ.chest = null; EQ.offhand = null; EQ.back = null; EQ.weapon = null; EQ.head = null; return saveToSlot(0).then(() => 1); });
g.errs.length = 0; await page.reload(); await page.waitForTimeout(5000);
await page.evaluate(() => document.getElementById('cb').click()); await page.waitForTimeout(12000); await g.hide();
const b2 = await body();
check('after a save and a reload the body is built from the same genome, at the same stature', b2.hb && b2.saved === b1.saved && b2.built === b1.saved && Math.abs(b2.stature - b1.stature) < .002, { b1: b1.stature, b2: b2.stature, same: b2.saved === b1.saved });
check('the player\'s body at its near level is lighter than a townsperson\'s (F4: up to 273,000 triangles), in under 40 meshes', b1.tris > 5000 && b1.tris < 120000 && b1.meshes < 40, { tris: b1.tris, meshes: b1.meshes, msBuild: b1.ms });
check('no page errors, and third person never threw (the loop catches it and warns once)', g.errs.length === 0 && !g.logs.some(l => /third person|F10:|F4:/.test(l)), { errs: g.errs, logs: g.logs.filter(l => /third person|F10:|F4:/.test(l)) });
await g.close();
