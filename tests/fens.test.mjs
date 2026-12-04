// The Wildbloom Fens (Session 3005; Michael's B on #2393, OG-099's fourth panel; backlog L5): the kit's PKIT.wonders.fens on low
// Gatelands ground. Its place is the seed's, the same asked twice, clear of the pads and the other Gatelands wonders; within 1.6 km the fen's
// islets and channels are laid under the world's water by one stamp of a height, the boardwalk is walked at its deck, no surf, shore rock
// or scatter stands in its core, the trees' trunks are solid; 2.5 km off it is dropped. Its own suite: wonders runs near 900 s already.
import { boot, check } from './lib/game.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
// Session 3005: the Wildbloom Fens (#2393 B) on low Gatelands ground: the fen's islets and channels laid by one stamp of a height under the
// world's water, the boardwalk walked at its deck, no surf, no shore rock and no scatter in its core; dropped 2.5 km off.
const fen = await page.evaluate(() => { const a = wonderFensSite(); WONDERS.fens.site = undefined; const t0 = performance.now(), b = wonderFensSite(), ms = Math.round(performance.now() - t0);
  if (!b) return { none: true }; const sites = [...CELLS.values()].flatMap(c => c.sites), near = sites.reduce((m, t) => Math.min(m, Math.hypot(t.x - b.x, t.z - b.z) - (t.pad || 0)), 1e9);
  const ws = [wonderRingSite(), wonderLoughSite(), wonderSpiresSite(), wonderIslesSite(), wonderAqueductsSite(), wonderStormSite(), wonderRidgeSite()].filter(Boolean), wonder = Math.min(...ws.map(w => Math.hypot(w.x - b.x, w.z - b.z)));
  return { ...b, ms, same: JSON.stringify(a) === JSON.stringify(b), nation: nationKeyOf(...cellOf(b.x, b.z)), near: Math.round(near), wonder: Math.round(wonder) }; });
console.log(JSON.stringify(fen));
check(`the Wildbloom Fens' place is the Gatelands', its ground ${fen.mean} m over the sea on the mean (${fen.spread} m from lowest to highest), the same asked twice (${fen.ms} ms); ${fen.near} m past the nearest pad, ${fen.wonder} m from the nearest Gatelands wonder`, !fen.none && fen.nation === 'gatelands' && fen.same && fen.mean < 10 && fen.near >= 420 && fen.wonder >= 1200, fen);
const fenAt = await page.evaluate((s) => { const [x, z] = wonderToWorld(s, 0, 175); return { x, z }; }, fen);
await page.evaluate(({ x, z }) => goToZone('world', x, z, 0, 'x'), fenAt);
await page.waitForFunction(([x, z]) => document.getElementById('fd').style.opacity === '0' && activeZoneId === 'world' && Math.hypot(px - x, pz - z) < 50, [fenAt.x, fenAt.z], { timeout: 180000 });
await g.cells(); await g.hide();
const fenW = await page.evaluate(() => { forceTime(13); WONDERS._t = 0; tickWonders(); const S = WONDERS.fens, W = S.W, st = S.site, L = S.land; if (!W) return { none: true };
  stream(px, pz, true); /* the chunks built before the stamp were dropped: build them again over the fen */
  let wet = 0, n = 0; for (let lx = -200; lx <= 200; lx += 20) for (let lz = -180; lz <= 180; lz += 20) { const [x, z] = wonderToWorld(st, lx, lz); n++; if (meshH(x, z) < SEA_Y) wet++; }
  const P = L.way[60], [wx, wz] = wonderToWorld(st, P[0], P[1]), [ox, oz] = wonderToWorld(st, P[0] + 5, P[1]);
  const m = new THREE.Matrix4(), v = new THREE.Vector3(); let under = 0, rocks = 0, surf = 0, core = 0;
  for (const ch of chunks.values()) { const [lx, lz] = L.toL(ch.cx * 64 + 32, ch.cz * 64 + 32); if (L.weight(lx, lz) < 1) continue; core++; if (ch.surf) surf++;
    for (const o of ch.group.children) { if (!o.isInstancedMesh || !o.userData.scatter) continue; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); if (L.weight(...L.toL(v.x, v.z)) >= .5) under++; } } }
  return { tris: W.tris, draws: W.draws, flowers: W.flowers, trees: W.trees.length, way: W.way, wet: +(wet / n).toFixed(2), onDeck: +(activeTerrainH(wx, wz) - SEA_Y).toFixed(2), offDeck: +(activeTerrainH(ox, oz) - SEA_Y).toFixed(2),
    core, under, surf, sol: S.sol.length, plats: S.plats.length, stamp: !!S.stamp && S.stamp.calm, inScene: W.group.parent === sc }; });
console.log(JSON.stringify(fenW));
check(`within 1.6 km it stands: ${fenW.tris} triangles in ${fenW.draws} draws, ${fenW.flowers} flowers, ${fenW.trees} alders and willows, a boardwalk ${fenW.way && fenW.way.len} m long`, !fenW.none && fenW.inScene && fenW.draws <= 14 && fenW.tris < 900000 && fenW.flowers > 1500 && fenW.trees > 50 && fenW.way.len > 300, fenW);
check(`the fen is ${Math.round(fenW.wet * 100)}% water and the rest islets; on the way you stand at its deck (${fenW.onDeck} m over the water), 5 m off it in the fen (${fenW.offDeck} m)`, fenW.wet > .2 && fenW.wet < .8 && fenW.onDeck > .5 && fenW.onDeck < 1 && fenW.offDeck < .5, fenW);
check(`in its core's ${fenW.core} chunks no scatter (${fenW.under}) and no surf (${fenW.surf}); the trees' trunks are solid (${fenW.sol})`, fenW.core > 4 && fenW.under === 0 && fenW.surf === 0 && fenW.sol === fenW.trees, fenW);
const fenDrop = await page.evaluate(() => { const S = WONDERS.fens; px = S.site.x + 2500; pz = S.site.z; WONDERS._t = 0; tickWonders(); return { gone: !S.W, sol: STATIC_SOL.filter(q => q.cell === 'wonder:fens').length, plats: ZONES.world.platforms.filter(p => p.wonder === 'fens').length }; });
check('2.5 km off it is dropped, its solids and its walk with it', fenDrop.gone && fenDrop.sol === 0 && fenDrop.plats === 0, fenDrop);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
