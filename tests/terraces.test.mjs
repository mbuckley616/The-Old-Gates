// Towns on terraces (Session 2793, fable/terraced-towns; Michael's C on #2110): an Aurenne port stands on a stack of bands up the hill
// behind its quay (terrSpec, 80-world-terrain.js), its lots on the bands, its edges walled and taken by stairs (terrWalls, 83). This suite
// holds what would hurt to lose unnoticed: the stack is the same when asked again, every door opens on its own band and every door is
// reachable on foot from the quay, walking the ground the game walks (worldH) round every solid, a step never more than 0.45 m in 0.5 m.
import { boot, check } from './lib/game.mjs';
const id = 'c7_1_s1';
const g = await boot(); const { page } = g;
await g.intoWorld();
await page.evaluate(id => { const t = WORLD.siteAnywhere(id); WORLD.enter(t.x, t.z + 4); }, id);
check(`the Aurenne port ${id} stands`, await g.settle(id));
const r = await page.evaluate(id => {
  const S = WORLD.settlements.get(id), t = S.site, T = t.terr;
  if (!T) return { none: true };
  const again = terrSpec(t), same = JSON.stringify(again) === JSON.stringify(T);
  const doors = S.houses.filter(h => h.exitX != null).map(h => ({ id: h.id, type: h.type, d: +(worldH(h.doorX, h.doorZ) - worldH(h.exitX, h.exitZ)).toFixed(2), x: h.exitX, z: h.exitZ, band: terrBand(T, terrSV(T, h.doorX, h.doorZ)[0]) }));
  const R = t.pad + 10, st = .5, N = Math.ceil(2 * R / st), x0 = t.x - R, z0 = t.z - R;
  const H = new Float32Array(N * N), ok = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + i * st, z = z0 + j * st, k = j * N + i; H[k] = worldH(x, z); ok[k] = !solidAt(x, z) && H[k] > SEA_Y - .3 ? 1 : 0; }
  const cell = (x, z) => Math.round((z - z0) / st) * N + Math.round((x - x0) / st);
  const sd = shoreDir(t); let sx = t.quayStart.x - sd.dx * 8, sz = t.quayStart.z - sd.dz * 8, s0 = cell(sx, sz);
  for (let k = 0; k < 50 && !ok[s0]; k++) { sx -= sd.dx; sz -= sd.dz; s0 = cell(sx, sz); }
  const seen = new Uint8Array(N * N), Q = [s0]; seen[s0] = 1;
  while (Q.length) { const k = Q.pop(), i = k % N, j = (k / N) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const kk = jj * N + ii; if (seen[kk] || !ok[kk] || Math.abs(H[kk] - H[k]) > .45) continue; seen[kk] = 1; Q.push(kk); } }
  const inSol = (x, z) => [...WORLD.settlements.values()].flatMap(Q => Q.sol.filter(q => { const dx = x - q.cx, dz = z - q.cz, c = q.c == null ? 1 : q.c, s_ = q.s || 0; return Math.abs(dx * c - dz * s_) < q.rx + .3 && Math.abs(dx * s_ + dz * c) < q.rz + .3; }).map(q => (Q === S ? '' : Q.site.id + ':') + (q.bt || 'house')));
  const lost = doors.filter(d => { const c = cell(d.x, d.z), ci = c % N, cj = (c / N) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (seen[(cj + b) * N + ci + a]) return false; return true; });
  /* a door whose step-out point stands in a solid (a yard's wall, or a building of another site laid over the port: c7_1_s0, a site whose pad
     overlaps the port's, stands its smithy in front of one of c7_1_s1's homes) is not the stack's fault: named apart, and none may be a terrace's */
  const unreach = lost.filter(d => !inSol(d.x, d.z).length).map(d => d.id + ':' + d.type), walled = lost.filter(d => inSol(d.x, d.z).length).map(d => d.id + ':' + d.type + ' in ' + inSol(d.x, d.z).join('+'));
  const bands = [...new Set(doors.map(d => d.band))].sort();
  return { same, rise: T.rise, n: T.n, top: +(T.top - T.y0).toFixed(2), doors: doors.length, bands, step: doors.filter(d => Math.abs(d.d) > .6 && d.type !== 'church').map(d => d.id + ' ' + d.d), unreach, walled, walls: S.terr && S.terr.walls, stairs: S.terr && S.terr.stairs, tris: S.terr && S.terr.tris };
}, id);
console.log(JSON.stringify(r));
check('the port stands on terraces, the same stack when asked again', !r.none && r.same && r.n >= 3 && r.rise >= 3 && r.rise <= 4.4, r);
check('its doors open on three bands or more', r.bands && r.bands.length >= 3, r.bands);
check('its walls and stairs stand (under 40k triangles)', r.walls > 50 && r.stairs >= r.n && r.tris < 40000, r);
check('every door opens on its own ground (the church\'s steps aside)', r.step && r.step.length === 0, r.step);
check('every door is reachable on foot from the quay (but a step-out point in another building, named)', r.unreach && r.unreach.length === 0, r);
check('no step-out point stands in a terrace\'s wall', r.walled && !r.walled.some(w => /terrace/.test(w)), r.walled);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
