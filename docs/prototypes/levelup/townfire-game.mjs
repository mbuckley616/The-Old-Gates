// node docs/prototypes/levelup/townfire-game.mjs x '<options>' (the look builder, Session 3074): the shot list's town-night view (Dunmore's square, 23h, High)
// with townfire.js's props laid in it through the game's own three.js; one JPEG an option in tests/tmp/fire-<name>.jpg. Options: {name: {basket:
// [[dx,dz]] from the square's centre, bk: its light, pix: [[u,v]] pixels of a 1280x720 frame where a torch goes on the wall the ray meets}}.
import { boot, ROOT } from '../../../tests/lib/game.mjs';
import fs from 'fs'; import path from 'path';
const src = fs.readFileSync(path.join(ROOT, 'docs/prototypes/levelup/townfire.js'), 'utf8').replace(/^export /gm, '');
const MODE = process.argv[2] || 'list';
const g = await boot(); const { page } = g; page.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await g.intoWorld();
await page.evaluate(() => { SETTINGS.quality = 2; SETTINGS.qualityProbed = true; try { qualityApply(); } catch (e) {} });
const at = await page.evaluate(() => { const t = WORLD.siteAnywhere('dunmore'); return { ax: t.x, az: t.z, cx: t.x, cz: t.z + 30, lx: t.x, lz: t.z - 40 }; });
await page.evaluate(([x, z]) => { px = x; pz = z; }, [at.cx, at.cz]);
await g.cells();
const info = await page.evaluate(() => { for (let k = 0; k < 900 && (JOBS.length || [...LOADED.values()].some(L => L.pending)); k++) { tickCells(1); const t0 = performance.now(); while (JOBS.length && performance.now() - t0 < 1500) runJobs(); }
  for (const ch of chunks.values()) if (ch.terrain) recolourChunk(ch);
  const S = SETTLE.get('dunmore') || [...SETTLE.values()].find(s => s.site && s.site.id === 'dunmore'); const t = WORLD.siteAnywhere('dunmore');
  return { keys: S ? Object.keys(S).slice(0, 60) : null, site: [t.x, t.z, t.pad], houses: S && S.houses ? S.houses.map(h => [h.type, Math.round(h.x - t.x), Math.round(h.z - t.z), h.exitX != null ? Math.round(h.exitX - t.x) : null, h.exitZ != null ? Math.round(h.exitZ - t.z) : null]).filter(h => Math.abs(h[1]) < 40 && h[2] < 30 && h[2] > -60) : null }; });
console.log(JSON.stringify(info));
const shoot = async (opt, name) => {
  const r = await page.evaluate(([at, opt, src]) => {
    const TF = (new Function(src + '; return { fireBasket, wallTorch, FIRE };'))();
    const t = WORLD.siteAnywhere('dunmore'), S = SETTLE.get('dunmore');
    if (window.__probeG) { scene.remove(window.__probeG); unregLights('fireprobe'); }
    const G = new THREE.Group(); G.name = 'fireprobe'; scene.add(G); window.__probeG = G; let tris = 0, lights = 0;
    const putB = (x, z) => { const b = TF.fireBasket(THREE, { seed: 3 }); b.g.position.set(x, worldH(x, z), z); G.add(b.g); tris += b.tris; const L = regLight(0xff7a2a, opt.bk || 5, 12, 'fireprobe'); L.position.set(x, worldH(x, z) + 1.5, z); lights++; };
    const putT = (x, z, ry) => { const w = TF.wallTorch(THREE); w.g.position.set(x, worldH(x, z), z); w.g.rotation.y = ry; G.add(w.g); tris += w.tris; const f = w.flame.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); const L = regLight(0xff7a2a, opt.tk || 3, 7, 'fireprobe'); L.position.set(x + f.x, worldH(x, z) + f.y, z + f.z); lights++; };
    if (opt.basket) for (const [dx, dz] of opt.basket) putB(t.x + dx, t.z + dz);
    if (opt.auto) { const H = (S.houses || []).filter(h => h.exitX != null && Math.hypot(h.exitX - t.x, h.exitZ - t.z) < (opt.auto)); window.__dbg = H.map(h => [h.type, Math.round(h.exitX - t.x), Math.round(h.exitZ - t.z)]);
      for (const h of H) { const dx = h.exitX - h.x, dz = h.exitZ - h.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; const ry = Math.atan2(ux, uz), sx = uz, sz = -ux; for (const s of [-1, 1]) putT(h.exitX - ux * .9 + sx * s * .95, h.exitZ - uz * .9 + sz * s * .95, ry); } }
    if (opt.pix) { const cy0 = worldH(at.cx, at.cz) + 1.65; CAM.position.set(at.cx, cy0, at.cz); CAM.lookAt(at.lx, worldH(at.lx, at.lz) + 3, at.lz); CAM.updateMatrixWorld(true); scene.updateMatrixWorld(true);
      const rc = new THREE.Raycaster(); window.__dbg = [];
      for (const [u, v] of opt.pix) { rc.setFromCamera(new THREE.Vector2(u / 640 - 1, 1 - v / 360), CAM); const hit = rc.intersectObjects(scene.children, true).find(h => h.face && h.object.visible && !h.object.isPoints && h.object.name !== 'fireprobe');
        if (!hit) { window.__dbg.push('miss'); continue; } const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); n.y = 0; n.normalize();
        window.__dbg.push([Math.round(hit.point.x - t.x), Math.round(hit.point.z - t.z), +n.x.toFixed(2), +n.z.toFixed(2), hit.object.name]); putT(hit.point.x + n.x * .02, hit.point.z + n.z * .02, Math.atan2(n.x, n.z)); } }
    if (opt.torches) for (const [x, z, ry] of opt.torches) putT(t.x + x, t.z + z, ry);
    forceTime(23); try { devWeather('clear'); } catch (e) {} const wx = WORLD.wx; wx.type = 'clear'; wx.next = 'clear'; wx.k = 1;
    const cy = worldH(at.cx, at.cz) + 1.65, ly = worldH(at.lx, at.lz) + 3;
    for (let i = 0; i < 90; i++) { CAM.position.set(at.cx, cy, at.cz); CAM.lookAt(at.lx, ly, at.lz); CAM.updateMatrixWorld(true); WORLD.tick(1 / 60, performance.now()); }
    try { applyDayNightLighting(performance.now() / 1000); } catch (e) {}
    WORLD.tick(1 / 60, performance.now()); CAM.position.set(at.cx, cy, at.cz); CAM.lookAt(at.lx, ly, at.lz); CAM.updateMatrixWorld(true);
    REN.render(scene, CAM);
    return { url: REN.domElement.toDataURL('image/jpeg', .9), calls: REN.info.render.calls, tris: REN.info.render.triangles, propTris: tris, lights, dbg: window.__dbg, nh: (S.houses||[]).length, inn: S.innDoor && [S.innDoor.x - t.x, S.innDoor.z - t.z] };
  }, [at, opt, src]);
  fs.writeFileSync(path.join(ROOT, 'tests/tmp', 'fire-' + name + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(name, r.calls, 'draws', (r.tris / 1e6).toFixed(2), 'M', 'props', r.propTris, 'lights', r.lights, JSON.stringify([r.nh, r.inn, r.dbg]));
};
const OPTS = JSON.parse(process.argv[3] || '{}');
for (const [name, opt] of Object.entries(OPTS)) await shoot(opt, name);
await g.close(); process.exit(0);
