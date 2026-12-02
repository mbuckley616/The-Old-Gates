// Card F3, the land in the new look (Sessions 1180–1184, js/89-world-land.js): booted on three.js 0.170, the world's chunks are
// shaded by the land's own material, which paints fields, hedgerows, rock and the woods from afar over groundColor's vertex
// colour; every chunk carries a per-vertex mask that keeps the fields off roads and out of site stamps; the sky is a gradient
// dome that follows the clock; the world's frame is tone-mapped (ACES) and graded, and rooms are not. The console stays clean
// (a shader that fails to compile says so there). Draw calls at Dunmore at noon are logged against v2-scope.md §5's budget (docs/qa/budget.md does not exist yet).
import { boot, check } from './lib/game.mjs';
const g = await boot({ look: 'new' }); const { page } = g;
await g.intoWorld();
await g.settle('dunmore');
await page.evaluate(() => forceTime(12));
await g.spin(null, 60); await g.frames(3);

const m = await page.evaluate(() => {
  const ch = [...WORLD.scene.children].filter(o => o.isGroup && o.children[0] && o.children[0].isMesh && o.children[0].geometry.attributes.aMask);
  const terr = ch.map(o => o.children[0]);
  const prog = REN.info.programs.find(p => p.cacheKey && p.cacheKey.includes('og-land-terrain'));
  // roads and stamps: no field on any vertex inside a road's half-width or a stamp's core
  let onRoad = 0, roadField = 0, inStamp = 0, stampField = 0, field = 0, verts = 0;
  for (const t of terr) { const pa = t.geometry.attributes.position, mk = t.geometry.attributes.aMask;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + t.position.x, z = pa.getZ(i) + t.position.z; verts++;
      const ri = roadInfo(x, z), st = stampAt(x, z), f = mk.getZ(i); if (f > .05) field++;
      if (ri && ri.d < ROAD_HALF) { onRoad++; if (f > 0) roadField++; }
      if (st) { inStamp++; if (f > 0 || mk.getX(i) !== 1) stampField++; } } }
  return { on: LAND.on, chunks: ch.length, allLand: terr.every(t => t.material === LAND.mat), prog: !!prog, oldDome: skyDome.visible, dome: !!(LAND.sky && LAND.sky.parent === WORLD.scene && LAND.sky.visible),
    verts, field, onRoad, roadField, inStamp, stampField };
});
check('the new look\'s chunks are drawn by the land material, its program compiled', m.on && m.chunks >= 20 && m.allLand && m.prog, m);
check('fields are laid on the open country and never on a road or in a site\'s stamp', m.field > 0 && m.onRoad > 0 && m.roadField === 0 && m.inStamp > 0 && m.stampField === 0, m);
check('the gradient dome replaces the old sky dome', m.dome && !m.oldDome, m);

// the sky follows the clock: zenith brightest at noon, a warm horizon at dawn and at the golden hour (17.5; on the game's clock the
// sun is down by 18.5, so 20h is already night), dark at midnight. In clear weather: an overcast greys the zenith toward .5 by
// design, and the first run of this suite drew a sky that had clouded over (midnight's zenith .131 here, .185 on CI)
const sky = {};
for (const h of [6, 12, 17.5, 20, 0]) {
  sky[h] = await page.evaluate(h => { forceTime(h); const wx = WORLD.wx; wx.type = wx.next = 'clear'; wx.k = 1; for (let i = 0; i < 240; i++) WORLD.tick(1 / 60, performance.now()); const U = LAND.skyMat.uniforms;
    const L = c => +(.2126 * c.r + .7152 * c.g + .0722 * c.b).toFixed(3);
    return { zen: L(U.uZen.value), hor: L(U.uHor.value), warm: +(U.uHor.value.r / Math.max(.01, U.uHor.value.b)).toFixed(2), sunY: +U.uSun.value.y.toFixed(2) }; }, h);
}
check('the sky follows forceTime: noon\'s zenith brighter than 17.5h\'s, 17.5h\'s than midnight\'s, and 20h and midnight are night', sky[12].zen > sky[17.5].zen && sky[17.5].zen > sky[0].zen && sky[0].zen < .12 && sky[20].zen < .12, sky);
check('the sun rides the dome: up at noon, down at midnight', sky[12].sunY > .9 && sky[0].sunY < -.9, sky);
check('the horizon warms at sunrise and at the golden hour and is cooler at noon', sky[6].warm > sky[12].warm && sky[17.5].warm > sky[12].warm, sky);

// Session 1181: grass and wildflowers, streamed with the chunks. Out in the open country west of Dunmore, the chunks in the quality
// level's ring of the player's own grow instanced blades (a chunk a frame), none on a road, in a stamp or under the sea; the three
// levels change the counts, the sun's shadow map and the clouds, which are one instanced mesh, one draw call.
const field = await page.evaluate(() => { const t = WORLD.siteAnywhere('dunmore'); let best = null;
  for (let r = 60; r < 400 && !best; r += 20) for (let a = 0; a < 24; a++) { const x = t.x + Math.cos(a / 24 * 6.283) * r, z = t.z + Math.sin(a / 24 * 6.283) * r; const ri = roadInfo(x, z);
    if (stampAt(x, z) || (ri && ri.d < 20) || worldH(x, z) < 6) continue; best = { x: Math.round(x), z: Math.round(z) }; break; }
  px = best.x; pz = best.z; forceTime(11); for (let i = 0; i < 240; i++) WORLD.tick(1 / 60, performance.now()); return best; });
const grass = () => page.evaluate(() => { const cx = Math.floor(px / CHUNK), cz = Math.floor(pz / CHUNK), Q = landQ(); let chunksG = 0, blades = 0, flowers = 0, most = 0, ringN = 0, bad = 0, checked = 0;
  const M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const ch of chunks.values()) { const inRing = Math.abs(ch.cx - cx) <= Q.ring && Math.abs(ch.cz - cz) <= Q.ring; if (inRing) ringN++; const G = ch.landGrass; if (!G) continue; chunksG++;
    blades += G.grass.count; most = Math.max(most, G.grass.count); flowers += G.flowers ? G.flowers.count : 0;
    for (let i = 0; i < G.grass.count; i += 13) { G.grass.getMatrixAt(i, M); v.setFromMatrixPosition(M); const x = v.x + ch.cx * CHUNK, z = v.z + ch.cz * CHUNK; checked++;
      const ri = roadInfo(x, z), st = stampAt(x, z), tf = st && landTurfFor(st, ch.cx * CHUNK, ch.cz * CHUNK); if ((ri && ri.d < ROAD_HALF) || (st && !(tf && landTurfOk(tf, x, z))) || v.y < SEA_Y) bad++; } }
  const f0 = LAND_BLOOM.frames; REN.render(scene, CAM); const bloom = LAND_BLOOM.frames - f0, calls = REN.info.render.calls;
  return { level: Q.name, cap: Q.grass, chunksG, ringN, blades, most, flowers, bad, checked, shadow: sun.shadow.mapSize.x, puffs: LAND.clouds ? LAND.clouds.count : 0, cloudMeshes: LAND.clouds ? 1 : 0, bloom, calls,
    row: settingRows().some(r => r.k === 'quality'),
    knobs: { px: REN.getPixelRatio(), dpr: devicePixelRatio, box: sun.shadow.camera.right, people: [HBODY.near, HBODY.mid], creatures: [HC_BODY.near, HC_BODY.mid], houses: [HOUSE_LOD.near, HOUSE_LOD.far], herbs: [HERB_LOD.far, HERB_LOD.shadow], lights: LPOOL_N },
    world: (() => { const w = JSON.stringify([...chunks.values()].map(c => [c.cx + ',' + c.cz, c.sol.length, c.herbs.length, c.enemies.length]).sort()) + '|' + ZONES.world.herbs.length + '|' + ZONES.world.enemies.length;
      let h = 5381; for (let i = 0; i < w.length; i++) h = (h * 33 + w.charCodeAt(i)) >>> 0; return chunks.size + ' chunks, ' + ZONES.world.herbs.length + ' herbs, ' + ZONES.world.enemies.length + ' foes, #' + h.toString(16); })() }; });
const setQ = q => page.evaluate(q => { const row = settingRows().find(r => r.k === 'quality'); settingSet(row, q); for (let i = 0; i < 30; i++) WORLD.tick(1 / 60, performance.now()); }, q);
const mid = await grass();
check('grass grows in every chunk of the middle level\'s ring, within its count, with wildflowers among it', mid.level === 'Middle' && mid.chunksG === mid.ringN && mid.ringN >= 4 && mid.blades > 2000 && mid.most <= mid.cap && mid.flowers > 0, { field, ...mid });
check('no blade stands on a road, in a site\'s stamp (but a dressed town\'s open turf, Session 2942) or under the sea', mid.checked > 100 && mid.bad === 0, mid);
check('the clouds are one instanced mesh of puffs (one draw call), and the settings sheet has the Quality row', mid.cloudMeshes === 1 && mid.puffs > 200 && mid.row, mid);
await setQ(2); const hi = await grass();
await setQ(0); const lo = await grass();
await setQ(1); const back = await grass();
check('the three levels change what the land spends: grass, the shadow map and the clouds (Low keeps 6 heaps, Session 1341)', lo.blades === 0 && lo.cloudMeshes === 1 && lo.puffs > 0 && lo.puffs < mid.puffs && lo.shadow === 1024 && mid.shadow === 2048 && hi.shadow === 4096 && hi.blades > mid.blades * 1.5 && hi.puffs > mid.puffs, { lo, mid, hi });
// Session 1341: one table, QUALITY (10-player.js), holds every drawing knob (docs/design/streaming-and-quality-build.md); each level's
// numbers are what the game holds once the row is moved, Middle's are today's, and the world itself (chunks, their solids, herbs
// and foes) is the same at every level: quality changes what is drawn, never what exists
const K = (px, box, people, creatures, houses, herbs) => ({ px, box, people, creatures, houses, herbs, lights: 24 });
const want = [K(1, 45, [6, 28], [8, 28], [50, 60], [70, 30]), K(1.5, 70, [16, 42], [12, 40], [70, 80], [100, 45]), K(2, 100, [24, 60], [18, 56], [100, 110], [140, 60])];
const knobsOk = (r, w) => r.knobs.px === Math.min(r.knobs.dpr, w.px) && r.knobs.box === w.box && ['people', 'creatures', 'houses', 'herbs'].every(k => r.knobs[k].join() === w[k].join()) && r.knobs.lights === w.lights;
check('every knob of each level is its row of the table (pixel ratio, shadow box, people, creatures, houses, herbs), and Middle is as before', knobsOk(lo, want[0]) && knobsOk(mid, want[1]) && knobsOk(hi, want[2]) && knobsOk(back, want[1]), { lo: lo.knobs, mid: mid.knobs, hi: hi.knobs, back: back.knobs });
check('the world is the same at Low, Middle and High: every chunk with its solids, herbs and foes', lo.world === mid.world && hi.world === mid.world && back.world === mid.world, { lo: lo.world, mid: mid.world, hi: hi.world, back: back.world });
// Session 1352: the first-run probe (the sheet's `qualityprobe`). The suites run under a webdriver, so the world's entry never
// started it; forced here with every frame time held. 40 ms gives Low and one message; 16 ms leaves Middle, says nothing and marks it
// probed; once probed, or with the row moved first, it never runs; the level and the mark are in og.settings, never in a save.
const probe = await page.evaluate(() => {
  const run = ms => { SETTINGS.quality = 1; SETTINGS.qualityProbed = false; qualityApply(); MSGEL.textContent = ''; const started = qualityProbe({ force: true, ms });
    let n = 0; while (QPROBE.on && n < 1200) { WORLD.tick(1 / 60, performance.now()); n++; }
    return { started, n, result: QPROBE.result, median: QPROBE.median, kept: QPROBE.ft.length, level: SETTINGS.quality, probed: SETTINGS.qualityProbed, msg: MSGEL.textContent,
      stored: JSON.parse(localStorage.getItem('og.settings') || '{}'), px: REN.getPixelRatio(), people: HBODY.near }; };
  const unforced = qualityProbe(), slow = run(40), fast = run(16);
  const again = qualityProbe({ force: true });
  SETTINGS.qualityProbed = false; const row = settingRows().find(r => r.k === 'quality'); settingSet(row, 1); const moved = { probed: SETTINGS.qualityProbed, started: qualityProbe({ force: true }) };
  const inSave = typeof ssSplitPayload === 'function' ? JSON.stringify(worldState).includes('qualityProbed') : false;
  return { unforced, slow, fast, again, moved, inSave }; });
check('the probe never starts unforced under a webdriver; held at 40 ms it sets Low once, says so once, and marks it probed', !probe.unforced && probe.slow.started && probe.slow.result === 'low' && probe.slow.median === 40 && probe.slow.kept === 120 && probe.slow.level === 0 && probe.slow.people === 6 && probe.slow.probed && probe.slow.stored.qualityProbed === true && probe.slow.stored.quality === 0 && probe.slow.msg === 'Set to Low for this machine. Settings can change it.', probe.slow);
check('held at 16 ms it leaves Middle, says nothing and marks it probed; probed, or with the row moved first, it never runs again; nothing of it in the world state', probe.fast.started && probe.fast.result === 'kept' && probe.fast.level === 1 && probe.fast.probed && probe.fast.msg === '' && probe.fast.stored.qualityProbed === true && !probe.again && probe.moved.probed && !probe.moved.started && !probe.inSave, { fast: probe.fast, again: probe.again, moved: probe.moved, inSave: probe.inSave });
// Session 1184: a chunk whose ground changes after its grass grew (a stamp arriving flattens it, snow settles or melts) loses its
// grass and grows it again on the new ground: none left floating over a flattened pad, none standing on settled snow
const regrow = await page.evaluate(() => { const ch = [...chunks.values()].filter(c => c.landGrass).sort((a, b) => b.landGrass.grass.count - a.landGrass.grass.count)[0];
  const n0 = ch.landGrass.grass.count; const tick = () => { for (let i = 0; i < 12; i++) WORLD.tick(1 / 60, performance.now()); };
  refreshChunkTerrain(ch); const goneR = ch.landGrass === null; tick(); const n1 = ch.landGrass ? ch.landGrass.grass.count : -1;
  const keep = WORLD.wx.cover; WORLD.wx.cover = 1; recolourChunk(ch); const goneS = ch.landGrass === null; tick(); const nSnow = ch.landGrass ? ch.landGrass.grass.count : -1;
  WORLD.wx.cover = keep; recolourChunk(ch); tick(); const n2 = ch.landGrass ? ch.landGrass.grass.count : -1;
  return { n0, goneR, n1, goneS, nSnow, n2 }; });
check('new ground drops a chunk\'s grass and it grows again (the same blades); under settled snow far fewer; after the thaw all of it', regrow.goneR && regrow.n1 === regrow.n0 && regrow.goneS && regrow.nSnow >= 0 && regrow.nSnow < regrow.n0 * .3 && regrow.n2 === regrow.n0, regrow);
// Session 1183: bloom, the world's frame through a render target at Middle and High (a bright pass, the blur, the composite with
// ACES, the grade and the vignette), the direct path at Low; REN.info still counts the whole frame
check('bloom runs at Middle and High, not at Low, and the frame\'s draw calls are still counted whole', mid.bloom === 1 && hi.bloom === 1 && lo.bloom === 0 && mid.calls > 50, { lo: [lo.bloom, lo.calls], mid: [mid.bloom, mid.calls], hi: [hi.bloom, hi.calls] });
check('back at the middle level, the same grass grows again (a chunk\'s blades come from a stream seeded by the chunk)', back.blades === mid.blades && back.flowers === mid.flowers, { mid: mid.blades, back: back.blades });

// Session 1182: trees from leaf cards. The scatter decides every tree as before and the new look only draws it: build each loaded
// chunk's scatter again with the land off (the old look's meshes) and compare, species by species, every tree's matrix and colour,
// and the chunk's colliders and tree points. The leafy kinds and the conifers are the land's (one instanced mesh a species, a
// draw call each, as before); dead trees, scrub and mushrooms keep their old shapes.
const trees = await page.evaluate(() => {
  const out = { chunks: 0, land: 0, landMeshes: 0, kinds: {}, moved: 0, tint: 0, sol: 0, pts: 0, oldKinds: 0 };
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), c1 = new THREE.Color(), c2 = new THREE.Color();
  for (const ch of chunks.values()) { if (out.chunks >= 25) break; out.chunks++;
    const g = new THREE.Group(), sol = []; LAND.on = false; try { scatterChunk(ch.cx, ch.cz, g, sol); } finally { LAND.on = true; }
    const pts = _treePts.slice();
    const mine = {}; ch.group.children.forEach(o => { if (o.isInstancedMesh && o.userData.scatter) mine[o.userData.scatter] = o; });
    for (const o of g.children) { if (!o.isInstancedMesh || !o.userData.scatter) continue; const sp = o.userData.scatter, m = mine[sp];
      if (!LAND_TREE_KIT[sp]) continue; out.kinds[sp] = (out.kinds[sp] || 0) + o.count;
      if (!m || !m.userData.landTree || m.count !== o.count) { out.moved += o.count; continue; } out.landMeshes++; out.land += m.count;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); m.getMatrixAt(i, M2); for (let k = 0; k < 16; k++) if (Math.abs(M.elements[k] - M2.elements[k]) > 1e-4) { out.moved++; break; }
        o.getColorAt(i, c1); m.getColorAt(i, c2); if (sp !== 'snowpine' && (Math.abs(c1.r - c2.r) + Math.abs(c1.g - c2.g) + Math.abs(c1.b - c2.b)) > 1e-4) out.tint++; } }
    if (Object.values(mine).some(o => !o.userData.landTree && LAND_TREE_KIT[o.userData.scatter])) out.oldKinds++;
    // colliders: every one the scatter made for this chunk is in the chunk's own list (later stamps may have taken some away)
    for (const s of sol) if (!ch.sol.some(t => Math.abs(t.cx - s.cx) < 1e-6 && Math.abs(t.cz - s.cz) < 1e-6 && Math.abs(t.rx - s.rx) < 1e-6)) out.sol++;
    for (let i = 0; i < ch.treePts.length; i += 2) { let hit = false; for (let k = 0; k < pts.length; k += 2) if (pts[k] === ch.treePts[i] && pts[k + 1] === ch.treePts[i + 1]) { hit = true; break; } if (!hit) out.pts++; }
    g.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); }
  return out; });
check('every leafy tree and conifer stands where the old look puts it, at its size, turn and tint, drawn from leaf cards', trees.land > 50 && trees.moved === 0 && trees.tint === 0 && trees.oldKinds === 0, trees);
check('the trees keep their colliders and tree points', trees.sol === 0 && trees.pts === 0, trees);
// Session 1515: past the level's ring (QUALITY's `trees`: Low 1 chunk, Middle 2, High 4) a chunk's trees draw the far template,
// the same clumps in fewer cards, and they take every card again as you walk up to them
const ring = await page.evaluate(() => { const q0 = SETTINGS.quality, x0 = px, z0 = pz, out = {};
  const tick = () => { for (let i = 0; i < 3; i++) WORLD.tick(1 / 60, performance.now()); };
  const tris = o => o.geometry.index.count / 3; const cx = () => Math.floor(px / CHUNK), cz = () => Math.floor(pz / CHUNK);
  try { SETTINGS.quality = 0; tick();
    const all = [...chunks.values()].filter(ch => ch.group && ch.group.children.some(o => o.userData.landTree)), d = ch => Math.max(Math.abs(ch.cx - cx()), Math.abs(ch.cz - cz()));
    const far = all.find(ch => d(ch) >= 3), near = all.filter(ch => d(ch) <= 1);
    const fm = far && far.group.children.find(o => o.userData.landTree);
    out.nearFull = near.length > 0 && near.every(ch => ch.group.children.every(o => !o.userData.landTree || !o.userData.far));
    out.farLow = !!fm && fm.userData.far; out.cut = fm ? [tris(fm), tris(fm) && landTreeGeo(fm.userData.scatter, false).index.count / 3] : null;
    if (far) { px = far.cx * CHUNK + CHUNK / 2; pz = far.cz * CHUNK + CHUNK / 2; tick(); out.walkedUp = !fm.userData.far && tris(fm) === out.cut[1]; px = x0; pz = z0; tick(); out.back = fm.userData.far; }
    SETTINGS.quality = 2; tick(); out.highFull = [...chunks.values()].filter(ch => ch.group).filter(ch => d(ch) <= 4).every(ch => ch.group.children.every(o => !o.userData.landTree || !o.userData.far));
  } finally { SETTINGS.quality = q0; px = x0; pz = z0; tick(); }
  return out; });
check('at Low a tree three chunks off draws the far template, under half the triangles, and takes every card as you walk up; the near ring and High\'s four keep them all', ring.nearFull && ring.farLow && ring.cut && ring.cut[0] < ring.cut[1] * .5 && ring.walkedUp && ring.back && ring.highFull, ring);

// the post: the world's frame is tone-mapped and graded, and the renderer is left as it was after it
const post = await page.evaluate(() => { forceTime(12); for (let i = 0; i < 120; i++) WORLD.tick(1 / 60, performance.now());
  let during = null; const sc = WORLD.scene, ob = sc.onBeforeRender; sc.onBeforeRender = (...a) => { ob(...a); during = REN.toneMapping; };
  REN.render(scene, CAM); sc.onBeforeRender = ob;
  return { during, after: REN.toneMapping, aces: THREE.ACESFilmicToneMapping, graded: THREE.ShaderChunk.tonemapping_pars_fragment.includes('og-grade') && /ACESFilmicToneMapping[\s\S]*?return ogGrade/.test(THREE.ShaderChunk.tonemapping_pars_fragment) && !/NeutralToneMapping[^}]*ogGrade/.test(THREE.ShaderChunk.tonemapping_pars_fragment), calls: REN.info.render.calls, tris: REN.info.render.triangles }; });
check('the world renders with ACES and the grade, and the renderer goes back to no tone mapping after it', post.during === post.aces && post.after === 0 && post.graded, post);
// the shore by island (Session 2714): the Gatelands' grey-brown, the Mark's slate darker, Aurenne's the pale sand as before; the strand wet and darker
const shore = await page.evaluate(() => { const at = {}; for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const x = (i + .5) * WORLD.SIZE, z = (j + .5) * WORLD.SIZE, k = shoreIsleAt(x, z); if (!at[k]) at[k] = { x, z }; }
  const lum = (k, h) => { const p = at[k]; if (!p) return null; const c = shoreColor(p.x, p.z, h); return +(c.r * .299 + c.g * .587 + c.b * .114).toFixed(3); };
  return { isles: Object.keys(at), gl: lum('gatelands', 2.5), mk: lum('mark', 2.5), au: lum('aurenne', 2.5), glWet: lum('gatelands', .2), sand: +(SAND_C.r * .299 + SAND_C.g * .587 + SAND_C.b * .114).toFixed(3) }; });
check('the shore takes its island\'s colour: the Mark\'s darker than the Gatelands\', the Gatelands\' under Aurenne\'s pale sand, the waterline darker still', shore.gl != null && shore.mk != null && shore.au != null && shore.mk < shore.gl && shore.gl < shore.au - .1 && shore.glWet < shore.gl && Math.abs(shore.au - shore.sand) < .03, shore);

// the sea's bed by island (Session 2718): under the Gatelands' and the Mark's water the bed is dark within 2.6 m, Aurenne's stays pale sand
const bed = await page.evaluate(() => { const at = {}; for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const x = (i + .5) * WORLD.SIZE, z = (j + .5) * WORLD.SIZE, k = shoreIsleAt(x, z); if (!at[k]) at[k] = { x, z }; }
  const lum = (k, h) => { const p = at[k]; if (!p) return null; const c = groundColor(p.x, p.z, h, 1, new THREE.Color()); return +(c.r * .299 + c.g * .587 + c.b * .114).toFixed(3); };
  return { gl0: lum('gatelands', .2), gl3: lum('gatelands', -3), mk3: lum('mark', -3), au3: lum('aurenne', -3), au0: lum('aurenne', .2) }; });
const body = await page.evaluate(() => { const at = {}; for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const x = (i + .5) * WORLD.SIZE, z = (j + .5) * WORLD.SIZE, k = shoreIsleAt(x, z); if (!at[k]) at[k] = { x, z }; }
  const x0 = px, z0 = pz, m = new THREE.MeshLambertMaterial(), o = {};
  for (const k of ['gatelands', 'mark', 'aurenne']) { if (!at[k]) continue; px = at[k].x; pz = at[k].z; seaBody(m, 10); o[k] = m.color.getHexString(); }
  px = at.gatelands.x; pz = at.gatelands.z; seaBody(m, 1 / 60); o.eased = m.color.getHexString(); px = x0; pz = z0; o.live = water.material.color.getHexString(); return o; });
check('the sea\'s body by island (Session 2718): slate on the Gatelands and the Mark, Aurenne\'s deep turquoise, eased (not snapped) on a crossing', body.gatelands === '101c34' && body.mark === '101c34' && body.aurenne === '103c50' && body.eased !== '101c34' && body.eased !== '103c50', body);
check('the sea\'s bed: the Gatelands\' and the Mark\'s dark silt 3 m down, darker than their strand; Aurenne\'s pale sand still shows', bed.gl3 != null && bed.mk3 != null && bed.au3 != null && bed.gl3 < .2 && bed.mk3 < bed.gl3 + .02 && bed.gl3 < bed.gl0 * .6 && bed.au3 > bed.gl3 + .15, bed);

// Dunmore at noon, from the street: v2-scope.md §5's budget line, logged
const d = await page.evaluate(() => { const t = WORLD.siteAnywhere('dunmore'); px = t.x; pz = t.z + 4; yaw = 0; pitch = 0; for (let i = 0; i < 30; i++) WORLD.tick(1 / 60, performance.now());
  CAM.position.set(px, worldH(px, pz) + 1.65, pz); CAM.rotation.set(0, 0, 0); CAM.updateMatrixWorld(true);
  const t0 = performance.now(); REN.render(scene, CAM); const ms = performance.now() - t0; return { calls: REN.info.render.calls, tris: REN.info.render.triangles, ms: Math.round(ms) }; });
console.log('  budget: Dunmore at noon, the new land:', JSON.stringify(d));
check('Dunmore at noon stays under the budget\'s 1,000 draw calls', d.calls > 50 && d.calls < 1000, d);

// a storm (Sessions 2839–2840, the critic's storm view against P10b): the dome's foot is the weather's fog colour, so the fogged land meets
// the sky with no seam, and clear weather leaves the foot off; at the weather's flash a bolt is drawn on the dome, and gone after 0.3 s
const storm = await page.evaluate(() => { const wx = WORLD.wx, keep = [wx.type, wx.next, wx.k];
  const set = w => { try { devWeather(w); } catch (e) {} wx.type = w; wx.next = w; wx.k = 1; WX.flash = 0; WX.flashT = 60; for (let i = 0; i < 240; i++) WORLD.tick(1 / 60, performance.now()); };
  set('clear'); const U = LAND.skyMat.uniforms, clear = { foot: U.uFoot.value.w, storm: U.uStorm.value };
  set('storm'); const fc = sc.fog.color, h = U.uHaze.value, st = { foot: U.uFoot.value.w, storm: U.uStorm.value, d: Math.max(Math.abs(fc.r - h.r), Math.abs(fc.g - h.g), Math.abs(fc.b - h.b)) };
  landBolt(); WX.flash = .12; landBolt(); const on = !!(_bolt && _bolt.visible && _bolt.parent === LAND.sky), tris = _bolt ? _bolt.geometry.index.count / 3 : 0;
  _bolt.userData.t0 -= 400; landBolt(); const off = !_bolt.visible;
  WX.flash = 0; wx.type = keep[0]; wx.next = keep[1]; wx.k = keep[2]; set(keep[0]);
  return { clear, st, on, off, tris }; });
check('under a storm the dome\'s foot is the fog\'s own colour, and clear weather leaves it off', storm.clear.foot === 0 && storm.clear.storm === 0 && storm.st.foot === 1 && storm.st.storm >= .99 && storm.st.d < .002, storm);
check('a storm\'s flash draws a bolt on the dome (44 triangles), gone 0.3 s later', storm.on && storm.off && storm.tris === 44, storm);

// the far sheet under a sea cliff (Session 2882): a far square spanning the brink stood up through the strand at the cliff's foot
const fc = await page.evaluate(() => {
  const t = WORLD.siteAnywhere('hearthwick'); let ax = t.x, az = t.z; for (let k = 0; k < 2000 && worldH(ax, az) > WORLD.SEA_Y; k++) ax -= 5;
  const out = { pts: 0, over: 0, worst: 0, cells: 0 }, rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), meshes = new Map();
  const farAt = (x, z) => { const c = cellOf(x, z), k = c.join(); let m = meshes.get(k); if (m === undefined) { const cl = getCell(c[0], c[1]); m = cl ? buildFarFor(cl) : null; if (m) { scene.remove(m); m.updateMatrixWorld(true); out.cells++; } meshes.set(k, m); }
    if (!m) return null; rc.set(new THREE.Vector3(x, 400, z), dn); const h = rc.intersectObject(m, false)[0]; return h ? h.point.y : null; };
  for (let z = az - 200; z <= az + 200; z += 4) for (let x = ax - 120; x <= ax + 200; x += 4) {
    const h = worldH(x, z); if (h < -1 || h > 7) continue; let top = -99;
    for (let a = 0; a < 8; a++) top = Math.max(top, worldH(x + Math.cos(a * .785) * 24, z + Math.sin(a * .785) * 24));
    if (top < h + 15) continue; const f = farAt(x, z); if (f == null) continue; out.pts++;
    if (f > h + .25) { out.over++; out.worst = Math.max(out.worst, +(f - h).toFixed(1)); } }
  for (const m of meshes.values()) if (m) m.geometry.dispose(); return out; });
check('under the Gatelands\' sea cliffs the far sheet stays under the near strand (Session 2882: it stood up through it, a pale dome at the cliff\'s foot)', fc.pts > 50 && fc.over === 0, fc);

// Session 2942 (the critic, 2 Dec): a dressed town's open ground grows the near grass, kept short, and none on its square, its paths and their
// verges, its doorsteps or anything solid; Dunmore's green was flat vertex colour under the eye
const tw = await page.evaluate(() => { const S = WORLD.settle.get('dunmore'), t = S.site; px = t.x; pz = t.z + 30;
  for (let k = 0; k < 600 && !S.dress; k++) { WORLD.tick(1 / 60, performance.now()); tdrDrain(); }
  for (let k = 0; k < 120; k++) WORLD.tick(1 / 60, performance.now());
  const T = S.turf, M = new THREE.Matrix4(), v = new THREE.Vector3(), out = { dress: !!S.dress, turf: T && T.s.length, inPad: 0, square: 0, path: 0, solid: 0, hs: [] };
  for (const ch of chunks.values()) { const G = ch.landGrass; if (!G) continue;
    for (let i = 0; i < G.grass.count; i++) { G.grass.getMatrixAt(i, M); v.setFromMatrixPosition(M); const x = v.x + ch.cx * CHUNK, z = v.z + ch.cz * CHUNK;
      if (Math.hypot(x - t.x, z - t.z) > t.pad - 10) continue; out.inPad++; if (i % 7 === 0) out.hs.push(M.elements[5]);
      const inPlot = (S.plots || []).some(p => p.type !== 'market' && Math.abs((x - p.x) * Math.cos(p.ry) - (z - p.z) * Math.sin(p.ry)) < p.w / 2 && Math.abs((x - p.x) * Math.sin(p.ry) + (z - p.z) * Math.cos(p.ry)) < p.d / 2);
      if (!inPlot && Math.hypot(x - S.square.x, z - S.square.z) < S.square.r * .8) out.square++; if (solidAt(x, z)) out.solid++; if (!inPlot && groundPaved(x, z)) out.path++; } }
  out.hs.sort((a, b) => a - b); out.hMed = +(out.hs[out.hs.length >> 1] || 0).toFixed(3); delete out.hs; return out; });
check('Dunmore\'s open ground grows short grass once dressed, and no blade on its square, its setts or anything solid (a churchyard or an inn\'s plot the setts stop at is turf; Session 2942)', tw.dress && tw.turf > 0 && tw.inPad > 500 && tw.square === 0 && tw.path === 0 && tw.solid === 0 && tw.hMed < .3, tw);

// a room is tone-mapped too (Session 1257, the critic's s782: a lamp near a keeper clipped skin and cloth to white), and the
// renderer goes back to no tone mapping after it, for the hands
const room = await page.evaluate(() => { const S = WORLD.settle.get('dunmore'); const h = S.houses.find(x => x.type === 'inn') || S.houses[0]; px = h.exitX; pz = h.exitZ; goToInterior(h); return h.type; });
for (let k = 0; k < 40 && !(await page.evaluate(() => isInterior())); k++) await page.waitForTimeout(250);
const rm = await page.evaluate(() => { let tm = -1; const sc = scene, ob = sc.onBeforeRender; sc.onBeforeRender = (...a) => { ob && ob(...a); tm = REN.toneMapping; }; REN.render(scene, CAM); sc.onBeforeRender = ob;
  return { inside: isInterior(), tm, after: REN.toneMapping, neutral: THREE.NeutralToneMapping, ex: REN.toneMappingExposure }; });
check('indoors the frame is tone-mapped (the neutral curve, which keeps the firelight\'s hue), and the renderer goes back to no tone mapping after it', rm.inside && rm.tm === rm.neutral && rm.after === 0, { room, ...rm });

const errs = g.logs.filter(l => /error/i.test(l) && !/favicon|net::|Failed to load resource/.test(l));
check('no shader or page errors', g.errs.length === 0 && errs.length === 0, { errs: g.errs.slice(0, 3), logs: errs.slice(0, 3) });
await g.close();
