// The Veilwood (Session 3120; Michael's C on #2481, OG-099's tenth panel as drawn, at dusk; backlog L5): the kit's PKIT.wonders.veilwood
// in one wood of the Gatelands. Its place is the seed's, the same asked twice, clear of the pads and the other Gatelands wonders, in a wood;
// within 1.6 km the dell is laid by one stamp of a height (the pad level, 4 m under the land), no scatter stands in the ring or on the track,
// one tree in five round it stands dead, the chapel's walls are solid with its west door open, and the wisps and the window's light show
// from dusk to dawn only; 2.5 km off it is dropped. Then its jump, veilwood-chapel, is booted here (jumpslook leaves it to this suite).
// Its own suite: wonders runs near 900 s already.
import { boot, check, localBuild } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const vw = await page.evaluate(() => { const a = wonderVeilSite(); WONDERS.veilwood.site = undefined; const t0 = performance.now(), b = wonderVeilSite(), ms = Math.round(performance.now() - t0);
  if (!b) return { none: true }; const sites = [...CELLS.values()].flatMap(c => c.sites), near = sites.reduce((m, t) => Math.min(m, Math.hypot(t.x - b.x, t.z - b.z) - (t.pad || 0)), 1e9);
  const ws = [wonderRingSite(), wonderLoughSite(), wonderSpiresSite(), wonderIslesSite(), wonderAqueductsSite(), wonderStormSite(), wonderRidgeSite(), wonderFensSite()].filter(Boolean), wonder = Math.min(...ws.map(w => Math.hypot(w.x - b.x, w.z - b.z)));
  return { ...b, ms, same: JSON.stringify(a) === JSON.stringify(b), nation: nationKeyOf(...cellOf(b.x, b.z)), near: Math.round(near), wonder: Math.round(wonder) }; });
console.log(JSON.stringify(vw));
check(`the Veilwood's place is the Gatelands', in a wood (density ${vw.dens}), ${vw.relief} m of relief, the same asked twice (${vw.ms} ms); ${vw.near} m past the nearest pad, ${vw.wonder} m from the nearest Gatelands wonder`,
  !vw.none && vw.nation === 'gatelands' && vw.same && vw.dens >= .4 && vw.relief <= 22 && vw.near >= 420 && vw.wonder >= 1200, vw);
const at = await page.evaluate((s) => { const L = wonderVeilLand(s), [x, z] = wonderToWorld(s, L.view[0], L.view[1]); return { x, z }; }, vw);
await page.evaluate(({ x, z }) => goToZone('world', x, z, 0, 'x'), at);
await page.waitForFunction(([x, z]) => document.getElementById('fd').style.opacity === '0' && activeZoneId === 'world' && Math.hypot(px - x, pz - z) < 50, [at.x, at.z], { timeout: 180000 });
await g.cells(); await g.hide();
const W = await page.evaluate(() => { forceTime(13); WONDERS._t = 0; tickWonders(); const S = WONDERS.veilwood, W = S.W, st = S.site, L = S.land; if (!W) return { none: true };
  stream(px, pz, true); /* the chunks built before the stamp were dropped: build them again over the dell */
  const m = new THREE.Matrix4(), v = new THREE.Vector3(); let inRing = 0, onTrack = 0, live = 0, dead = 0;
  for (const ch of chunks.values()) for (const o of ch.group.children) { if (!o.isInstancedMesh || !o.userData.scatter) continue;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); const [lx, lz] = L.toL(v.x, v.z), d = Math.hypot(lx, lz); if (d < L.ring - 1) inRing++; if (L.trackD(lx, lz, 3) < 1.2) onTrack++; } }
  for (const ch of chunks.values()) for (const t of (ch.trees || [])) { const d = Math.hypot(t.x - st.x, t.z - st.z), [lx, lz] = L.toL(t.x, t.z); if (d < L.ring - 1) inRing++; if (L.trackD(lx, lz, 3) < 1.2) onTrack++; if (d > 40 && d < 220) { if (t.sp === 'dead') dead++; else live++; } }
  const [cx, cz] = wonderToWorld(st, 0, 0), [ex, ez] = wonderToWorld(st, 60, 0), dell = +(meshH(ex, ez) - meshH(cx, cz)).toFixed(2), pad = +(meshH(cx, cz) - S.padY).toFixed(2);
  const C = W.chapel, wallIn = solidAt(...wonderToWorld(st, 0, C.zN)), wallS = solidAt(...wonderToWorld(st, 3, C.zS)), door = !solidAt(...wonderToWorld(st, C.x0 - .2, 0)) && !solidAt(...wonderToWorld(st, C.x0 + 1.2, 0)), nave = !solidAt(...wonderToWorld(st, 0, 0));
  return { tris: W.tris, draws: W.draws, ring: W.trees.ring, counts: W.counts, mist: W.mist, sol: S.sol.length, inRing, onTrack, live, dead, dell, pad, wallIn, wallS, door, nave,
    night: S._night, wisps: W.group.getObjectByName('veilwood night').visible, light: S.light ? S.light.intensity : null, inScene: W.group.parent === sc }; });
console.log(JSON.stringify(W));
check(`within 1.6 km it stands: ${W.tris} triangles in ${W.draws} draws, ${W.ring} dead trees in the ring, ${W.mist} mist cards`, !W.none && W.inScene && W.draws <= 16 && W.tris < 900000 && W.ring >= 20 && W.mist > 300, W);
check(`the dell: the pad is laid at its level (${W.pad} m off it) and stands ${W.dell} m under the land 60 m off`, Math.abs(W.pad) < .3 && W.dell > 2, W);
check(`no scatter stands in the ring (${W.inRing}) or on the track (${W.onTrack}); round it ${W.dead} of ${W.dead + W.live} trees stand dead`, W.inRing === 0 && W.onTrack === 0 && W.dead > 0 && W.dead / (W.dead + W.live) > .12 && W.dead / (W.dead + W.live) < .35, W);
check(`the chapel's walls are solid (${W.sol} solids) and its west door and nave are open`, W.wallIn && W.wallS && W.door && W.nave, W);
check('at 13h the wisps and the window are dark', W.night === false && !W.wisps && W.light === 0, W);
const dusk = await page.evaluate(() => { forceTime(19.5); WONDERS._t = 0; tickWonders(); const S = WONDERS.veilwood; return { night: S._night, wisps: S.W.group.getObjectByName('veilwood night').visible, light: S.light.intensity }; });
check(`at 19h30 the wisps show and the window's light burns (${dusk.light})`, dusk.night && dusk.wisps && dusk.light > 0, dusk);
// S3123: the wisps drift: the world's tick carries the clock to their shader's one uniform
const drift = await page.evaluate(() => { const W = WONDERS.veilwood.W, wm = W.group.getObjectByName('veilwood night').children.find(m => m.userData.key === 'wisps'); W.tick(4.5, true); const a = wm.userData.wispT.value; W.tick(12, true); return { a, b: wm.userData.wispT.value, hasAttr: !!wm.geometry.attributes.aC && !!wm.geometry.attributes.aW }; });
check(`the wisps drift: their clock follows the world's tick (${drift.a} then ${drift.b} s), each wisp carried round its own middle`, drift.a === 4.5 && drift.b === 12 && drift.hasAttr, drift);
const drop = await page.evaluate(() => { const S = WONDERS.veilwood; px = S.site.x + 2500; pz = S.site.z; WONDERS._t = 0; tickWonders(); return { gone: !S.W, sol: STATIC_SOL.filter(q => q.cell === 'wonder:veilwood').length, light: LSRC.filter(l => l.owner === 'wonder:veilwood').length }; });
check('2.5 km off it is dropped, its solids and its light with it', drop.gone && drop.sol === 0 && drop.light === 0, drop);
// the jump: veilwood-chapel, booted by its link
const errs0 = g.errs.length, t0 = Date.now();
await page.goto('file://' + localBuild() + '?jump=veilwood-chapel');
await page.waitForFunction(() => typeof JUMP !== 'undefined' && JUMP.ready, null, { polling: 250, timeout: 240000 }).catch(() => {});
const j = await page.evaluate(() => { const J = JUMPS['veilwood-chapel'], P = jumpPlace(J), st = WONDERS.veilwood.site;
  return { ready: JUMP.ready, world: lid === 'overworld' && activeZoneId === 'world', off: +Math.hypot(px - P.x, pz - P.z).toFixed(1), chapel: st ? Math.round(Math.hypot(px - st.x, pz - st.z)) : null, hour: +(worldState.gameTimeMinutes / 60).toFixed(2), night: !!(WONDERS.veilwood && WONDERS.veilwood._night), store: SS.db ? SS.db.name : (SS.fallback ? 'fallback' : null) }; });
check(`veilwood-chapel: reaches the track ${j.off} m from its spot, ${j.chapel} m from the chapel (${Math.round((Date.now() - t0) / 1000)} s here), at ${j.hour}h, dusk with the wisps lit (S3141), on the jump's own store`, j.ready && j.world && j.off < 25 && j.chapel > 30 && j.chapel < 70 && Math.abs(j.hour - 18.5) < .3 && j.night && j.store !== 'the_old_gates', j);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
