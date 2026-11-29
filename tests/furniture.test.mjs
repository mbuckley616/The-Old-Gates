// The town's furniture and the POIs' structures in detail (Session 203, H.5, Michael's A): the well, the market stall,
// the tent, ruins and standing stones, each with its old self as the distant copy; the old ones keep the town's dice.
import { boot, check } from './lib/game.mjs';
import fs from 'fs';
const g = await boot(); const { page } = g;
await g.intoWorld();
fs.mkdirSync('tests/out', { recursive: true });
const r = await page.evaluate(() => { const out = {}; for (const k of ['well', 'stall', 'tent', 'ruin', 'stone']) { const F = WORLD.furnProto(k, 7); out[k] = { hi: F.hi.attributes.position.count / 3, lo: F.lo ? F.lo.attributes.position.count / 3 : 0 }; }
  // a ruin's detailed walls stand where the plain ones do: their footprints overlap
  const F = WORLD.furnProto('ruin', 11); F.hi.computeBoundingBox(); F.lo.computeBoundingBox(); const a = F.hi.boundingBox, b = F.lo.boundingBox;
  out.ruinOverlap = +((Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x)) / (b.max.x - b.min.x)).toFixed(2);
  return out; });
check('every piece builds in detail with a plain distant copy', Object.values(r).filter(x => x.hi).every(x => x.hi > 150 && x.lo > 0 && x.hi > x.lo * 2), r);
check('a ruin\'s detailed walls stand where its plain ones stand', r.ruinOverlap > .7, { overlap: r.ruinOverlap });
// a town's layout is unchanged: Dunmore's shops keep their names and doors (the stall and well dice as before)
await g.settle('dunmore');
const dm = await page.evaluate(() => { const S = WORLD.settlements.get('dunmore'); return { houses: S.houses.length, names: S.houses.filter(h => h.type && h.type !== 'home').map(h => h.name).sort() }; });
check('Dunmore keeps its shops (the same names as before this change)', dm.names.includes("Clodagh's Goods") && dm.names.includes("Lorcan's Forge"), dm);
// S2814 (#2149 B) — each island's own stall on the new look: the Mark's booth and Aurenne's awning, every kind of goods, one mesh each with a
// far copy; the Gatelands keep the striped stall
const isl = await page.evaluate(() => { const out = { kinds: [] }; const want = { mark: ['furs', 'fish', 'wool'], aurenne: ['spice', 'pots', 'cloth'] };
  for (const [n, f] of [['mark', markStallGeo], ['aurenne', aurenneStallGeo]]) for (const gd of want[n]) { for (let k = 0; k < 60; k++) { const q = f(PKIT.stream(n + k)); if (q.userData.goods !== gd) continue;
    q.computeBoundingBox(); out.kinds.push({ n, gd, tris: q.attributes.position.count / 3, lo: q.userData.lo ? q.userData.lo.attributes.position.count / 3 : 0, top: +q.boundingBox.max.y.toFixed(2), fin: [...q.attributes.position.array].every(Number.isFinite) }); break; } }
  const a = markStallGeo(PKIT.stream('same')), b = aurenneStallGeo(PKIT.stream('same')), a2 = markStallGeo(PKIT.stream('same')), b2 = aurenneStallGeo(PKIT.stream('same'));
  out.same = a.attributes.position.count === a2.attributes.position.count && b.attributes.position.count === b2.attributes.position.count;
  const S = WORLD.settlements.get('dunmore'); out.gatelands = islandStallGeo(S.site.x, S.site.z, PKIT.stream('x')); out.dunmore = (S._stallAt || []).map(q => q.island); return out; });
check('the Mark\'s booth and Aurenne\'s awning: all six kinds of goods, under 2,000 triangles, 2.5–4.2 m high, a far copy', isl.kinds.length === 6 && isl.kinds.every(k => k.fin && k.tris > 500 && k.tris < 2000 && k.lo > 0 && k.lo * 5 < k.tris && k.top > 2.5 && k.top < 4.2), isl.kinds);
check('an island\'s stall is the same from the same key', isl.same, isl.same);
check('the Gatelands keep the striped stall (Dunmore\'s square)', isl.gatelands === null && isl.dunmore.every(x => x === null), { dunmore: isl.dunmore });
const shot = await page.evaluate(() => { forceTime(12); const cv = REN.domElement, sc = WORLD.scene; const bx = px + 500, bz = pz, y = WORLD.worldH(bx, bz) + 90;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshLambertMaterial({ color: 0x6a7a48 })); floor.rotation.x = -Math.PI / 2; floor.position.set(bx, y, bz); sc.add(floor); const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); const ms = [];
  ['well', 'stall', 'tent', 'ruin', 'stone'].forEach((k, i) => { const F = WORLD.furnProto(k, 5 + i); const m = new THREE.Mesh(F.hi, mat); m.position.set(bx + (i - 2) * 7, y, bz); m.rotation.y = .4; sc.add(m); ms.push(m); });
  const cam = new THREE.PerspectiveCamera(40, cv.width / cv.height, .3, 400); cam.position.set(bx, y + 6, bz + 22); cam.lookAt(bx, y + 1.5, bz); sc.updateMatrixWorld(true); REN.render(sc, cam);
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0); ms.forEach(m => sc.remove(m)); sc.remove(floor); return o.toDataURL(); });
fs.writeFileSync('tests/out/furniture.png', Buffer.from(shot.split(',')[1], 'base64'));
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
