// The six gods' row of seven in Aurenne's dress at the Church of the Weaver on the new look (Session 1329; card F6, Michael's B on DECISION
// #464, OG-113). Cut from kitgods.test.mjs in Session 3020 (whole, the suite ran past run.mjs's 900 s on a slow runner); no check changed.
// An Aurennais town's, port's or city's Church of the Weaver has a yard of 4.5 m on its left (the
// tower on its right), and the row stands along it in Aurenne's dress facing the nave: flat steles under cupolas, the Guest's bricked up,
// an iron railing with its gate before the middle niche, a walk of 1.2 m between the railing and the church. The kneeling place before
// each basin is open ground inside the railing, the gate is open, and the railing, its piers and the tithe box are solids.
// Writes docs/prototypes/kit-gods-aurenne.png (through the gate) and kit-gods-aurenne-walk.png (along the walk).
import fs from 'fs';
import { boot, check } from './lib/game.mjs';

const g = await boot({ look: 'new' }); const { page } = g; await g.intoWorld();
// Aurenne (Session 1329): every town, port and city of the first cells planned, then two settled for the solids and the pictures
// Session 2046: the two are settled first, the game's own way (the site's job, once its cells and its pad's stamp are in), and only then
// are the others laid by hand for the counts. Laid by hand before its cells loaded, c7_1_s7's row took the ground under it before the
// pad flattened it (its rise 8.19 m, its niches stepped −0.10 to +0.03), and stood 0.10 to 0.23 m above the pad once settled: red twice in
// the weekly run of 8 Nov. Settled first it stands at 8.30 m, every niche 0.02 m over its ground.
const AU_SITES = () => { anchoredPlaces(); return [...CELLS.values()].filter(c => c.type !== 'sea' && nationKeyOf(c.i, c.j) === 'aurenne').flatMap(c => c.sites).filter(s => ['town', 'port', 'city'].includes(s.kind) && s.pad > 0).slice(0, 14); };
const AU0 = await page.evaluate(`(${AU_SITES})().map(s => ({ id: s.id, kind: s.kind }))`);
// Session 3020: a town on terraces (S2793) whose band leaves no 4.5 m beside its church keeps the 1.5 m yard and no row, by the generator's
// rule; Qarara (c7_1_s1, the first port) is one, its climbing road through where the yard would be. The port settled is the first with its row.
const auIds = [AU0.find(r => r.kind === 'town').id];
for (const r of AU0.filter(r => r.kind === 'port').slice(0, 4)) { await g.settle(r.id); if (await page.evaluate(id => !!WORLD.settle.get(id).gods, r.id)) { auIds.push(r.id); break; } }
check(`an Aurennais port with its row among the first four (${auIds[1]})`, auIds.length === 2, auIds);
for (const id of auIds) { await g.settle(id);
  const q = await page.evaluate(id => { const S = WORLD.settle.get(id), G = S.gods, fx = Math.sin(G.ry), fz = Math.cos(G.ry), ax = Math.cos(G.ry), az = -Math.sin(G.ry), at = (u, v) => [G.x + u * ax + v * fx, G.z + u * az + v * fz], so = (u, v) => WORLD.solidAt(...at(u, v)), L = G.rail;
    const P = S.plots.find(p => p.type === 'church'), ch = S.houses.find(h => h.type === 'church' && h.kit), toNave = ((P.lot.x - G.x) * fx + (P.lot.z - G.z) * fz) / Math.hypot(P.lot.x - G.x, P.lot.z - G.z);
    let walk = null; for (let d = 0; d < 4; d += .02) if (so(0, L.z + L.t + d)) { walk = +(d + .3).toFixed(2); break; }
    const walkAlong = [-5, -2.5, 0, 2.5, 5].every(u => !so(u, L.z + L.t + .6));
    return { walk, walkAlong, toNave: +toNave.toFixed(2), gate: [L.z + L.t + .4, L.z, L.z - L.t - .1, 1.1].map(v => so(0, v)), rail: [-3, -1.2, 1.2, 3].map(u => so(u, L.z)), tithe: so(.98, 1.6),
      kneel: G.niches.filter(n => n.basin).map(n => [WORLD.solidAt(n.basin.x, n.basin.z), WORLD.solidAt(n.pray.x, n.pray.z)]), ground: G.niches.map(n => +(worldH(n.x, n.z) - G.y - n.dy).toFixed(3)), door: !WORLD.solidAt(ch.exitX, ch.exitZ) }; }, id);
  check(`${id}: the row faces the nave (${q.toNave}), the walk inside its railing is ${q.walk} m to the church's solid and open its whole length; the church's door still clear`, q.toNave > .9 && q.walk >= 1.15 && q.walk < 1.6 && q.walkAlong && q.door, q);
  check(`${id}: the gate is open from the walk to An Chloch's kneeling place, the railing either side of it and the tithe box are solid`, q.gate.every(v => !v) && q.rail.every(v => v) && q.tithe, q);
  check(`${id}: every basin is solid and the place before it open; each niche on its own ground within 8 cm`, q.kneel.every(([b, k]) => b && !k) && q.ground.every(v => Math.abs(v) < .08), q); }
const AU = await page.evaluate(src => { const A = (0, eval)(src)();
  return A.map(site => { if (!WORLD.settle.get(site.id)) genSettlement(site); const S = WORLD.settle.get(site.id), P = (S.plots || []).find(p => p.type === 'church'), G = S.gods;
    const ch = S.houses.find(h => h.type === 'church' && h.kit);
    return { id: site.id, kind: site.kind, terr: !!site.terr, au: !!(ch && ch.kit.kind === 'aurchurch'), yard: P ? +(P.w - P.lot.w).toFixed(2) : null, gods: !!G, island: G && G.island, n: G ? G.niches.length : 0, basins: G ? G.niches.filter(n => n.basin).length : 0, guest: G && G.niches[6].god, tris: G && G.tris, draws: G && G.draws }; }); }, String(AU_SITES));
const auOk = AU.filter(r => r.au && r.gods && r.island === 'aurenne'), auTerr = AU.filter(r => r.au && !r.gods && r.terr && Math.abs(r.yard - 3) < 1e-6);
check(`every Aurennais town, port and city tried has the Church of the Weaver with the row in Aurenne's dress (${auOk.length} of ${AU.length}), or on terraces with no room for it the 1.5 m yard (${auTerr.map(r => r.id).join(', ') || 'none'})`, AU.length >= 8 && auOk.length + auTerr.length === AU.length && auOk.length >= AU.length / 2, AU.filter(r => !auOk.includes(r)));
check(`its yard is 1.5 + 4.5 m wider than the church (${[...new Set(auOk.map(r => r.yard))].join(', ')} m); seven niches, six basins, the Guest's last`, auOk.every(r => Math.abs(r.yard - 6) < 1e-6 && r.n === 7 && r.basins === 6 && r.guest === 'guest'), auOk);
check(`Aurenne's row is ${auOk[0] && auOk[0].tris} tris in ${auOk[0] && auOk[0].draws} materials (at most 15)`, auOk.every(r => r.draws <= 15 && r.tris > 10000 && r.tris < 40000), auOk.map(r => [r.tris, r.draws]));
await g.settle(auIds[0]);
// the pictures through the game's own frame (its land and its post): through the gate, and along the walk
{ const id = auIds[0]; for (const [name, view] of [['kit-gods-aurenne.png', 'gate'], ['kit-gods-aurenne-walk.png', 'walk']]) {
  await page.evaluate(([id, view]) => { forceTime(10); VM_SCENE.visible = false; const S = WORLD.settle.get(id), G = S.gods, fx = Math.sin(G.ry), fz = Math.cos(G.ry), ax = Math.cos(G.ry), az = -Math.sin(G.ry);
    const [u, v, tu, tv] = view === 'gate' ? [-1.6, 3.3, .4, 0] : [-7.5, 2.75, 2, 1.6]; px = G.x + u * ax + v * fx; pz = G.z + u * az + v * fz; py = WORLD.worldH(px, pz) + 1.65;
    const lx = G.x + tu * ax + tv * fx - px, lz = G.z + tu * az + tv * fz - pz; yaw = Math.atan2(-lx, -lz); pitch = view === 'gate' ? -.08 : 0; }, [id, view]);
  await g.frames(6);
  // S1450: drawn and copied in one evaluate, as the Gatelands pictures above are: REN.render on the world's scene is landRender's (the
  // land, the bloom and the grade), and no 120 s screenshot timer waits on the page's next paint (FLAKY in the weekly run of 25 Oct)
  const url = await page.evaluate(() => { CAM.updateMatrixWorld(true); REN.render(WORLD.scene, CAM); const cv = REN.domElement, o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0); return o.toDataURL('image/png'); });
  fs.writeFileSync(new URL('../docs/prototypes/' + name, import.meta.url), Buffer.from(url.split(',')[1], 'base64')); console.log(`  (picture: docs/prototypes/${name}, ${id})`); } }

check('no errors', g.errs.length === 0, g.errs);
await g.close();
