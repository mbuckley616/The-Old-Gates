// Card F4 (Session 1202): on the new look the Wolf, the Snow Wolf and the Dire Wolf wear the creature kit's body (creatures.js, as
// vendor/creatures.builder.js), driven by their old 24-bone rig as the townsfolk's builder bodies are by theirs. A line of the three
// and an Ash Hound (its own plan since Session 1274) ahead of you in the open world: each wolf on the kit's skeleton, its genome rolled from its
// foe id (`wolf:<id>`); its hips at its driver's height; three levels by distance (the hide and fur near, the hide and its ears, the driver
// far); a run that moves the kit's bones with its paws by the driver's; the tell's glow on the kit's hide; and killed, a corpse
// darkened with its shaders kept that falls with its driver. Pictures: docs/prototypes/f4/f4-wolves.jpg, f4-wolves-near.jpg and (S2210) f4-wolves-tell.jpg.
import { boot, check, ROOT } from './lib/game.mjs';
import fs from 'fs'; import path from 'path';
const OUT = path.join(ROOT, 'docs', 'prototypes', 'f4'); fs.mkdirSync(OUT, { recursive: true });

const KINDS = ['Wolf', 'Snow Wolf', 'Dire Wolf', 'Ash Hound'];
const g = await boot({ look: 'new' }); const { page } = g;
await g.intoWorld();

const made = await page.evaluate((KINDS) => { forceTime(12);
  { const t1 = performance.now(); while (JOBS.length && performance.now() - t1 < 20000) runJobs(); }
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), sx = -fz, sz = fx;
  const clear = (x, z) => { for (let dx = -2.5; dx <= 2.5; dx += .5) for (let dz = -2.5; dz <= 2.5; dz += .5) if (WORLD.solidAt(x + dx, z + dz)) return false; return true; };
  let d = 8; for (; d < 60; d += 3) { let ok = true; for (let i = 0; i < KINDS.length; i++) if (!clear(px + fx * d + sx * (i - 1.5) * 2.6, pz + fz * d + sz * (i - 1.5) * 2.6)) { ok = false; break; } if (ok) break; }
  window._W = KINDS.map((n, i) => { const x = px + fx * d + sx * (i - 1.5) * 2.6, z = pz + fz * d + sz * (i - 1.5) * 2.6;
    const e = keyFoe(buildZoneEnemy(WORLD.scene, [], x, z, n, null), 'f4wolf:' + i); e.mesh.position.set(x, WORLD.worldH(x, z), z); e.mesh.rotation.y = Math.atan2(px - x, pz - z) + Math.PI / 2;
    e.combatYaw = e.mesh.rotation.y; e.locked = false; e.mesh.visible = true; if (!e.mesh.parent) WORLD.scene.add(e.mesh); const rig = e.limbs && e.limbs.wolf; if (rig) rig.e = e; return { n, e, rig }; });
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.updateMatrixWorld(true);
  const want = () => _W.filter(f => f.rig && hcOk(f.rig) && !f.rig.hc && !f.rig.hcFail).length;
  let k = 0; const t0 = performance.now(); HBODY.last = -1e9; HC_BODY.worst = 0; HC_BODY.frames = 0; const n0 = HC_BODY.n; while (want() && k++ < 100) tickCreatures(1 / 60, 2e5 + k * (HBODY.gap + 1));
  return { d, ticks: k, left: want(), ms: Math.round(performance.now() - t0), each: Math.round(HC_BODY.ms / Math.max(1, HC_BODY.n)), bodies: HC_BODY.n - n0, frames: HC_BODY.frames, worst: Math.round(HC_BODY.worst) }; }, KINDS);
console.log('  built:', JSON.stringify(made));

const who = await page.evaluate(() => _W.map(({ n, e, rig }) => { const H = rig.hc;
  return { n, id: e.id, hc: !!H, fail: !!rig.hcFail, plan: H ? H.C.g.plan : null, seed: H ? H.C.g.seed : null, want: H ? HC.hashKey('wolf:' + e.id) : null, bones: H ? H.C.bones.length : 0,
    meshes: H ? H.C.meshes.length : 0, fur: H ? H.fur.length : 0, tris: H ? H.C.stats.tris : 0, coat: H ? H.C.plan.palette.coat.map(v => +v.toFixed(2)) : null }; }));
console.log('  wolves:', JSON.stringify(who));
const wolves = who.filter(w => w.n !== 'Ash Hound');
check(`the three wolves wear the kit's body on its own skeleton (${wolves.map(w => w.bones).join(', ')} bones), keyed by their foe id, built in ${made.each} ms each`, wolves.every(w => w.hc && w.bones > 20 && w.seed === w.want) && made.left === 0, wolves);
// S1484 — the kit's body is built a step at a time (hcBuildStep), at most HC_BODY.slice ms of a frame and always one step
check(`each body is built over several frames (${made.bodies} bodies in ${made.frames} frames), the longest ${made.worst} ms against ${made.each} ms a body`, made.bodies >= 3 && made.frames >= 3 * made.bodies && made.worst < made.each, made);
check('the Wolf and the Snow Wolf are the kit\'s grey wolf, the Dire Wolf its Ironwolf; the Snow Wolf pale and the Dire Wolf dark in their own coats',
  who[0].plan === 'wolf' && who[1].plan === 'game:Snow Wolf' && who[2].plan === 'game:Dire Wolf' && who[1].coat[0] > .8 && who[2].coat[0] < .3, who.map(w => [w.n, w.plan, w.coat]));
check('the Ash Hound wears the kit\'s own Ash Hound, keyed by its foe id (Session 1274)', who[3].hc && who[3].plan === 'ashhound' && who[3].seed === who[3].want, who[3]);

// the same wolf is the same body: the genome comes from the id alone
const same = await page.evaluate(() => _W.filter(f => f.rig.hc).every(f => JSON.stringify(HC.toSaved(HC.genome(hcPlan(f.n), 'wolf:' + f.e.id))) === JSON.stringify(HC.toSaved(f.rig.hc.C.g))));
check('a wolf\'s genome is the same rolled again from its id', same);

// its size: the kit's hips at the driver's, its back over them
const size = await page.evaluate(() => _W.filter(f => f.rig.hc).map(f => { const rig = f.rig; rig.root.parent.updateMatrixWorld(true);
  const a = rig.hc.C.byName.spine0.getWorldPosition(new THREE.Vector3()), b = rig.B.hips.getWorldPosition(new THREE.Vector3()), gy = WORLD.worldH(b.x, b.z);
  return [f.n, +(a.y - gy).toFixed(2), +(b.y - gy).toFixed(2), +a.distanceTo(b).toFixed(3)]; }));
check('each kit body stands at its driver\'s size: its hips within 3 cm of the driver\'s', size.every(([, , , d]) => d < .03), size);

// the levels: near, the hide and its fur; at 25 m, the hide alone; at 60 m, the driver
const lv = await page.evaluate(() => { const out = {}, f = _W[0], g0 = f.e.mesh, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const at = (dd, k) => { CAM.position.set(g0.position.x - fx * dd, g0.position.y + 1.65, g0.position.z - fz * dd); CAM.updateMatrixWorld(true); for (let i = 0; i < 3; i++) tickCreatures(1 / 60, 3e5 + k * 100 + i * 17);
    const H = f.rig.hc; let n = 0, tris = 0, fur = 0; if (H.W.visible) H.W.traverse(o => { if (o.isMesh && o.visible) { n++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    for (const m of H.fur) if (m.visible && H.W.visible) fur++; return { L: H.L, kit: n, driver: f.rig.mesh.visible, fur, of: H.fur.length, tris: Math.round(tris) }; };
  out.near = at(4, 1); out.thin = at(9, 5); out.mid = at(25, 2); out.far = at(60, 3); out.back = at(4, 4); return out; });
check(`three levels: near the hide and fur (${lv.near.kit} meshes), at 25 m the hide and its ears (${lv.mid.kit}), at 60 m the driver's own body`,
  lv.near.L === 0 && lv.near.kit >= 10 && !lv.near.driver && lv.mid.L === 1 && lv.mid.kit <= 3 && !lv.mid.driver && lv.far.L === 2 && lv.far.driver && lv.back.L === 0, lv);
// Session 1561: past 6 m the near level draws three of its fur shells (QA, S1558: a kit wolf near was ~250k triangles)
check(`near, all ${lv.near.of} fur shells to 6 m (${lv.near.tris} tris); at 9 m three (${lv.thin.tris} tris, ${(lv.thin.tris / lv.near.tris * 100).toFixed(0)}%); back at 4 m all again`,
  lv.near.fur === lv.near.of && lv.near.of >= 6 && lv.thin.L === 0 && lv.thin.fur === 3 && lv.thin.tris < lv.near.tris * .5 && lv.back.fur === lv.near.of, lv);

// a run: the wolf moved along the ground, its kit bones turn, and its paws stay by the driver's
const trot = await page.evaluate(() => { const f = _W[0], e = f.e, rig = f.rig, by = rig.hc.C.byName, mats = () => Array.from(rig.hc.C.skel.boneMatrices);
  const dx = Math.sin(e.mesh.rotation.y), dz = Math.cos(e.mesh.rotation.y), a = mats(); let worst = 0, gait = '';
  for (let i = 0; i < 40; i++) { e.x += dx * .05; e.z += dz * .05; e.mesh.position.set(e.x, WORLD.worldH(e.x, e.z), e.z); tickCreatures(1 / 60, 4e5 + i * 16.7); rig.hc.C.skel.update();
    if (i > 20) { rig.root.parent.updateMatrixWorld(true); for (const [d, k] of [['pfL', 'leg0L_3'], ['phR', 'leg1R_3']]) worst = Math.max(worst, rig.B[d].getWorldPosition(new THREE.Vector3()).distanceTo(by[k].getWorldPosition(new THREE.Vector3()))); } }
  const b = mats(); let moved = 0; for (let i = 0; i < a.length; i++) moved = Math.max(moved, Math.abs(a[i] - b[i]));
  return { moved: +moved.toFixed(3), worst: +worst.toFixed(3), hip: +wolfHipY(rig.k).toFixed(2), scale: +rig.root.scale.x.toFixed(2), w: Object.fromEntries(Object.entries(rig.w).map(([k, v]) => [k, +v.toFixed(2)])) }; });
check(`a run turns the kit's bones (by ${trot.moved}) and its paws keep within ${trot.worst} m of the driver's`, trot.moved > .02 && trot.worst < .25, trot);

// S2210 (Michael's B on #1522): at the tell's height a beast's hide and fur keep their own colours and its muzzle and jaw take the
// colour (the mask's uniform, uTell), gold for a light blow and red for a heavy one, with a glare in the mouth; out with the tell
const glow = await page.evaluate(() => { let t = 6e5; return _W.map(f => { const H = f.rig && f.rig.hc; if (!H) return { n: f.n, none: true };
  const lit = () => [...H.hide, ...H.fur].map(o => o.material).filter(m => m.emissive && m.emissive.getHex() !== 0).length, J = H.jaw;
  const now = () => ({ body: lit(), jaw: J ? J.u.value.toArray().map(x => +x.toFixed(2)) : null, glare: !!(J && J.glare.visible) });
  const out = { n: f.n, share: J ? +J.share.toFixed(4) : 0, attr: [...H.hide, ...H.fur].filter(o => o.geometry.attributes.aTell).length, of: H.hide.length + H.fur.length };
  f.e.telegraphMax = .9; for (const heavy of [false, true]) { f.e._heavy = heavy; telegraphPulse(f.e, 1); tickCreatures(1 / 60, t += 17); out[heavy ? 'heavy' : 'light'] = now(); }
  telegraphReset(f.e); f.e._heavy = false; tickCreatures(1 / 60, t += 17); out.off = now(); return out; }); });
console.log('  tell:', JSON.stringify(glow));
const jawOk = x => !x.none && x.share > .004 && x.share < .08 && x.attr >= 1 && x.light.body === 0 && x.heavy.body === 0 && x.light.glare && x.heavy.glare
  && x.light.jaw[0] > .3 && x.light.jaw[1] > .5 * x.light.jaw[0] && x.heavy.jaw[1] < .25 * x.heavy.jaw[0] && x.off.body === 0 && x.off.jaw[0] === 0 && !x.off.glare;
check(`at the tell's height each beast's hide stays dark and its muzzle and jaw take the colour (${glow.map(x => x.n + ' ' + (x.share * 100).toFixed(1) + '%').join(', ')} of the hide; gold, then red); out with the tell`,
  glow.every(jawOk), glow.filter(x => !jawOk(x)));

// the pictures: the line from 7 m, then the wolf from 3 m
await page.evaluate(() => { const a = _W[0].e, b = _W[3].e, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, fx = -Math.sin(yaw), fz = -Math.cos(yaw); px = mx - fx * 7; pz = mz - fz * 7; pitch = -.12; });
for (let i = 0; i < 8; i++) { await page.evaluate(() => tickCreatures(1 / 60, performance.now())); await g.frames(1); }
await page.screenshot({ path: path.join(OUT, 'f4-wolves.jpg') });
await page.evaluate(() => { const f = _W[1].e; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); px = f.x - fx * 3; pz = f.z - fz * 3; pitch = -.2; });
for (let i = 0; i < 6; i++) { await page.evaluate(() => tickCreatures(1 / 60, performance.now())); await g.frames(1); }
await page.screenshot({ path: path.join(OUT, 'f4-wolves-near.jpg') });
// S2210: the Snow Wolf at a heavy blow's tell from 3 m, its muzzle and jaw red (#1522 B)
await page.evaluate(() => { const e = _W[1].e; e.telegraphMax = .9; e._heavy = true; telegraphPulse(e, 1); tickCreatures(1 / 60, performance.now()); });
await g.frames(2); await page.screenshot({ path: path.join(OUT, 'f4-wolves-tell.jpg') });
await page.evaluate(() => { const e = _W[1].e; telegraphReset(e); e._heavy = false; tickCreatures(1 / 60, performance.now()); });

const dead = await page.evaluate(() => { const f = _W[2], rig = f.rig, before = []; rig.hc.W.traverse(o => { if (o.isMesh) before.push([o, o.material]); });
  f.e.hp = 0; killZoneEnemy(f.e, WORLD.scene, '');
  for (let i = 0; i < 120; i++) { tickPeople(1 / 60, 7e5 + i * 16.7); tickCreatures(1 / 60, 7e5 + i * 16.7); }
  rig.root.parent.updateMatrixWorld(true); const a = rig.hc.C.byName.spine0.getWorldPosition(new THREE.Vector3()), b = rig.B.hips.getWorldPosition(new THREE.Vector3());
  const shaded = before.filter(([o, m]) => m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile);
  return { cloned: before.filter(([o, m]) => o.material !== m).length, n: before.length, shaded: shaded.length, kept: shaded.filter(([o, m]) => o.material.onBeforeCompile === m.onBeforeCompile).length,
    darker: before.filter(([o, m]) => o.material !== m && o.material.color && o.material.color.r <= m.color.r * .36 + 1e-6).length, hips: +(a.y - WORLD.worldH(a.x, a.z)).toFixed(2), gap: +a.distanceTo(b).toFixed(3), dead: !!f.e.dead }; });
check('killed, the kit\'s body is darkened with its shaders kept, and lies with its driver', dead.dead && dead.cloned === dead.n && dead.shaded > 0 && dead.kept === dead.shaded && dead.darker === dead.n && dead.gap < .05, dead);
// S2869 — the beasts' elite mark (Michael's B on #2204: a scar; S2855's foeElitePack chooses it): three Wolves in a tier-3 pack, one the elite.
// Its kit body is built with the genome's scar: three bare stripes on one shoulder (the coat's fur parted there) and a line through the eye.
// The other two are plain, and the plain genome of the elite's id is unchanged
const elite = await page.evaluate(() => { const f0 = _W[0].e, L = [0, 1, 2].map(i => { const x = f0.mesh.position.x + 3 + i * 2.6, z = f0.mesh.position.z - 4;
    const e = keyFoe(buildZoneEnemy(WORLD.scene, [], x, z, 'Wolf', null), 'f4wolfelite:' + i); e.mesh.position.set(x, WORLD.worldH(x, z), z); e.mesh.visible = true; if (!e.mesh.parent) WORLD.scene.add(e.mesh);
    const rig = e.limbs && e.limbs.wolf; if (rig) rig.e = e; return e; });
  const E = foeElitePack(L, 'f4wolfelite', 3); let k = 0; const want = () => L.filter(e => e.limbs.wolf && !e.limbs.wolf.hc && !e.limbs.wolf.hcFail).length;
  while (want() && k++ < 200) tickCreatures(1 / 60, 9e5 + k * (HBODY.gap + 1));
  const fur = C => { const a = C.meshes[0].geometry.attributes.aFur; let n = 0; for (let v = 0; v < a.count; v++) if (a.getX(v) > .5) n++; return n; };
  const out = L.map(e => { const C = e.limbs.wolf.hc && e.limbs.wolf.hc.C; return { elite: !!e.elite, built: !!C, scar: C ? C.g.scar || null : null, fur: C ? fur(C) : 0, verts: C ? C.meshes[0].geometry.attributes.aFur.count : 0 }; });
  const ei = L.indexOf(E), plain = E ? HC.build(hcGenome(Object.assign({}, E.limbs.wolf, { e: Object.assign({}, E, { elite: false }) }))) : null;
  return { out, ei, left: want(), plainScar: plain ? plain.g.scar || null : 'x', plainFur: plain ? fur(plain) : 0, plainVerts: plain ? plain.meshes[0].geometry.attributes.aFur.count : 0 }; });
console.log('  elite:', JSON.stringify(elite));
{ const E = elite.out[elite.ei] || {}, others = elite.out.filter((o, i) => i !== elite.ei);
  check(`one of a tier-3 pack of three Wolves is the elite and its kit body is scarred (${E.scar}): ${elite.plainFur - E.fur} of ${E.verts} hide vertices bared of fur along the rake and the eye; the other two plain, and its id's plain genome unscarred`,
    elite.ei >= 0 && elite.left === 0 && (E.scar === 'L' || E.scar === 'R') && E.verts === elite.plainVerts && elite.plainFur - E.fur > 15 && elite.plainFur - E.fur < E.verts * .03
    && elite.plainScar === null && others.every(o => o.built && !o.elite && o.scar === null), elite); }
await page.evaluate(() => { REN.render(scene, CAM); });
check('no page errors', g.errs.length === 0, g.errs.slice(0, 3));
await g.close();
