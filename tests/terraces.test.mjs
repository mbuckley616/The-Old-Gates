// Towns on terraces (Sessions 2793 and 2797, fable/terraced-towns; Michael's C on #2110 and his B on #2180): a town stands on a stack of bands
// (terrSpec, 80-world-terrain.js), its lots on the bands, its edges walled and taken by stairs (terrWalls, 83). Every island's ports climb
// from their quays; a town on sloping ground climbs by it; a seeded share of the rest stand on a made hill. This suite holds what would hurt
// to lose unnoticed: the stack is the same when asked again, every door opens on its own band and every door is reachable on foot from the
// quay (a port) or the middle (a town), walking the ground the game walks (worldH) round every solid, a step never more than 0.45 m in 0.5 m.
// OG_TERR=id,id runs other sites.
import { boot, check } from './lib/game.mjs';
const SITES_ = (process.env.OG_TERR || 'c7_1_s1,c7_1_s7,c7_1_s14,c6_7_s6').split(',');
const g = await boot(); const { page } = g;
await g.intoWorld();
for (const id of SITES_) {
  await page.evaluate(id => { const t = WORLD.siteAnywhere(id); WORLD.enter(t.x, t.z + 4); }, id);
  check(`${id} stands`, await g.settle(id));
  const r = await page.evaluate(id => {
    const S = WORLD.settlements.get(id), t = S.site, T = t.terr;
    if (!T) return { none: true };
    const again = terrSpec(t), same = JSON.stringify(again) === JSON.stringify(T);
    const doors = S.houses.filter(h => h.exitX != null).map(h => ({ id: h.id, type: h.type, d: +(worldH(h.doorX, h.doorZ) - worldH(h.exitX, h.exitZ)).toFixed(2), x: h.exitX, z: h.exitZ, band: terrBand(T, terrSV(T, h.doorX, h.doorZ)[0]) }));
    const R = t.pad + 10, st = .5, N = Math.ceil(2 * R / st), x0 = t.x - R, z0 = t.z - R;
    const H = new Float32Array(N * N), ok = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + i * st, z = z0 + j * st, k = j * N + i; H[k] = worldH(x, z); ok[k] = !solidAt(x, z) && H[k] > SEA_Y - .3 ? 1 : 0; }
    const cell = (x, z) => Math.round((z - z0) / st) * N + Math.round((x - x0) / st);
    let s0;
    if (T.kind === 'port') { const sd = shoreDir(t); let sx = t.quayStart.x - sd.dx * 8, sz = t.quayStart.z - sd.dz * 8; s0 = cell(sx, sz); for (let k = 0; k < 50 && !ok[s0]; k++) { sx -= sd.dx; sz -= sd.dz; s0 = cell(sx, sz); } }
    else { s0 = cell(t.x, t.z); for (let k = 1; k < 60 && !ok[s0]; k++) { const a = k * 2.4, d = k * .6; s0 = cell(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); } }
    const seen = new Uint8Array(N * N), Q = [s0]; seen[s0] = 1;
    while (Q.length) { const k = Q.pop(), i = k % N, j = (k / N) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const kk = jj * N + ii; if (seen[kk] || !ok[kk] || Math.abs(H[kk] - H[k]) > .45) continue; seen[kk] = 1; Q.push(kk); } }
    const inSol = (x, z) => [...WORLD.settlements.values()].flatMap(Q => Q.sol.filter(q => { const dx = x - q.cx, dz = z - q.cz, c = q.c == null ? 1 : q.c, s_ = q.s || 0; return Math.abs(dx * c - dz * s_) < q.rx + .3 && Math.abs(dx * s_ + dz * c) < q.rz + .3; }).map(q => (Q === S ? '' : Q.site.id + ':') + (q.bt || 'house')));
    const lost = doors.filter(d => { const c = cell(d.x, d.z), ci = c % N, cj = (c / N) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (seen[(cj + b) * N + ci + a]) return false; return true; });
    /* a door whose step-out point stands in a solid (a yard's wall, or a building of another site laid over the port: c7_1_s0, a site whose pad
       overlaps the port's, stands its smithy in front of one of c7_1_s1's homes) is not the stack's fault: named apart, and none may be a terrace's */
    const unreach = lost.filter(d => !inSol(d.x, d.z).length).map(d => d.id + ':' + d.type), walled = lost.filter(d => inSol(d.x, d.z).length).map(d => d.id + ':' + d.type + ' in ' + inSol(d.x, d.z).join('+'));
    const bands = [...new Set(doors.map(d => d.band))].sort();
    return { kind: T.kind, same, rise: T.rise, n: T.n, top: +(T.top - T.y0).toFixed(2), doors: doors.length, bands, step: doors.filter(d => Math.abs(d.d) > .6 && d.type !== 'church').map(d => d.id + ' ' + d.d), unreach, walled, walls: S.terr && S.terr.walls, stairs: S.terr && S.terr.stairs, tris: S.terr && S.terr.tris };
  }, id);
  console.log(id, JSON.stringify(r));
  check(`${id} stands on terraces (${r.kind}), the same stack when asked again`, !r.none && r.same && r.n >= 1 && r.rise >= 1 && r.rise <= 5, r);
  check(`${id}: its doors open on two bands or more`, r.bands && r.bands.length >= 2, r.bands);
  check(`${id}: its walls and stairs stand (under 40k triangles)`, r.walls > 10 && r.stairs >= 1 && r.tris < 40000, r);
  check(`${id}: every door opens on its own ground (the church's steps aside)`, r.step && r.step.length === 0, r.step);
  check(`${id}: every door is reachable on foot (but a step-out point in another building, named)`, r.unreach && r.unreach.length === 0, r);
  check(`${id}: no step-out point stands in a terrace's wall`, r.walled && !r.walled.some(w => /terrace/.test(w)), r.walled);
  { /* S2810 — a stack over 3.5 m a band: the cart road climbs it by its switchback (terrRoute), graded, its bed walked at 1 in 8 or less */
    const w = await page.evaluate(id => { const t = WORLD.siteAnywhere(id), T = t.terr; let n = 0, fy = 0, g = 0, at = null;
      for (const rd of ROADS) { if (rd.def.a !== id && rd.def.b !== id) continue; n++; let any = false;
        const sw = rd.pts.some(p => p.fy != null), core = p => Math.hypot(p.x - t.x, p.z - t.z) < T.R - 3;
        for (let i = 0; i < rd.pts.length - 1; i++) { const a = rd.pts[i], b = rd.pts[i + 1]; if (sw ? (a.fy == null || b.fy == null) : !(core(a) && core(b))) continue; any = sw; const L = Math.hypot(b.x - a.x, b.z - a.z);
          for (let s = 0; s + 2 <= L; s += 1) { const x = a.x + (b.x - a.x) * s / L, z = a.z + (b.z - a.z) * s / L, x2 = x + (b.x - a.x) / L * 2, z2 = z + (b.z - a.z) / L * 2, q = Math.abs(worldH(x2, z2) - worldH(x, z)) / 2; if (q > g) { g = q; at = [+(x - t.x).toFixed(1), +(z - t.z).toFixed(1)]; } } }
        if (any) fy++; }
      return { rise: T.rise, roads: n, switchbacks: fy, grade: +g.toFixed(3), at }; }, id);
    console.log(id, 'switchback', JSON.stringify(w));
    check(`${id}: its cart roads climb the stack at 1 in 8 or gentler (by a switchback where the rise is over 3.5 m and one fits)`, w.grade <= .125 && (w.rise > 3.5 || w.switchbacks === 0), w);
    if (id !== 'c7_1_s14') check(`${id}: a switchback climbs it`, w.rise <= 3.5 || w.switchbacks >= 1, w); }
  if (id === 'c7_1_s1') { /* S2802 (#2110's B half): an Aurenne port's core rises, three storeys and belvederes */
    const k = await page.evaluate(id => { const H = WORLD.settlements.get(id).houses.map(h => h.kit && h.kit.o).filter(Boolean); return { three: H.filter(o => o.storeys === 3).length, belv: H.filter(o => o.belvedere).length }; }, id);
    check(`${id}: three storeys and belvederes at its core`, k.three >= 1 && k.belv >= 1, k);
    /* S3013 (Michael's C on #2418): it rises in towers too, merchants' towers on its upper bands, never two within 14 m, and its church's campanile */
    const t = await page.evaluate(id => { const S = WORLD.settlements.get(id), T = S.site.terr, hs = S.houses.filter(h => h.kit && h.kit.o && h.kit.o.tower), ch = S.houses.find(h => h.kit && h.kit.kind === 'aurchurch');
      const at = hs.map(h => { const x = h.doorX, z = h.doorZ; /* the door, on its own lot's band (S2797) */ return { x, z, band: terrBand(T, terrSV(T, x, z)[0]), h: h.kit.o.tower.h, head: h.kit.o.tower.head }; });
      let near = 1e9; for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) near = Math.min(near, Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z));
      return { n: at.length, at, near: +near.toFixed(1), towerK: ch && ch.kit.towerK }; }, id);
    check(`${id}: two merchants' towers or more above the waterfront, 18–30 m, their doors 10 m apart or more (the lots 14), and the church's campanile`, t.n >= 2 && t.at.every(a => a.band >= 1 && a.h >= 18 && a.h <= 30) && t.near >= 10 && t.towerK === 1.7, t);
    /* S3023 (#2418 C, its third part): and its harbour light on a 45 m mole off the quay, walked at the quay's height to the light's door, the base a solid, the fire lit only by night */
    const L = await page.evaluate(id => { const S = WORLD.settlements.get(id), H = S.harbourLight, sd = shoreDir(S.site); if (!H || H.none) return { none: true };
      const walk = []; for (let t = .5; t <= H.len - 9; t += 2) walk.push(+activeTerrainH(H.x + sd.dx * t, H.z + sd.dz * t).toFixed(2));
      const lamp = S.lamps.find(l => l.glass && l.glass.name === 'harbour fire'); forceTime(12); tickSettlements(0, true); const day = lamp && lamp.glass.visible; forceTime(22); tickSettlements(0, true); const night = lamp && lamp.glass.visible; forceTime(17.5);
      return { u: H.u, top: H.top, tris: H.tris, draws: H.draws, lo: Math.min(...walk), hi: Math.max(...walk), base: solidAt(H.x + sd.dx * (H.len - 4.5), H.z + sd.dz * (H.len - 4.5)), root: solidAt(H.x + sd.dx * 2, H.z + sd.dz * 2), day, night }; }, id);
    console.log(id, 'harbour light', JSON.stringify(L));
    check(`${id}: its harbour light stands 30–36 m on a mole walked at 1.1 m to its door (its base a solid, under 5,000 triangles), the fire lit by night alone`, !L.none && L.top >= 30 && L.top <= 36 && L.lo >= 1.05 && L.hi <= 1.6 && L.base && !L.root && L.tris < 5000 && L.night === true && L.day === false, L); }
}
const flat = await page.evaluate(() => ['dunmore'].map(id => { const t = WORLD.siteAnywhere(id); return t && terrSpec(t); }));
check('Dunmore stays on its pad', flat.every(x => !x), flat);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
