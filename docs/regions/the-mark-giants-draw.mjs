// The three giants of the-mark-giants.mjs, drawn in the game's own renderer at High (Session 3981). Paper, not the game: it opens the
// empty hall of the trial (`?jump=titan`), puts the drawn hall of stone's gate in its place, and stands each giant in it.
//   node docs/regions/the-mark-giants-draw.mjs [old|woman|three ...] [--out=tests/tmp] [--cell=1] [--w=1000 --h=1250] [--shots=whole,face]
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../../tests/lib/kit.mjs';
import { root } from '../../tools/serve.mjs';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; }, W = +arg('w', 1000), H = +arg('h', 1250), only = process.argv.slice(2).filter((a) => !a.startsWith('--')), out = path.resolve(root, arg('out', 'tests/tmp'));
const g = await open({ width: W, height: H }), page = g.page; page.setDefaultTimeout(400000); page.on('pageerror', (e) => console.log('ERR', String(e.message).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 900)); });
await page.goto(g.url + '?jump=titan'); await page.waitForFunction(() => window.G && G.started && G.zone === 'titan' && G.titan && G.titan.Him.body, null, { timeout: 240000 });
await page.evaluate(async (q) => {
  G.testing = G.manual = G.noDraw = true; G.setQuality(q); G.hud.drawMini = () => {}; const Gi = await import('/docs/regions/the-mark-giants.mjs'), B = await import('/docs/regions/the-mark-blocks.mjs'), K = await import('/src/world/kit.js'), P = Math.PI; window.GI = { Gi, made: {} };
  const room = G.rooms.titan, z = room.group; for (const c of [...z.children]) c.visible = false; G.titan.Him.update = () => {}; const hall = new THREE.Group(); z.add(hall);
  const m = new K.Mesher(5); B.inside(m, { with: true, bare: true }); m.at(0, 0, 0); m.ink(0x33343a, 0, 0.03).box(90, -3, 60, 250, 3, 57); for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) m.ink(0x3f4148, 8, 0.05).box(-30 + i * 18, 0.05, -50 + j * 20, 8.7, 0.12, 9.7); hall.add(m.mesh('mark:hall'));
  /* a wall's worth of the hall behind whoever looks, so that a view up is not into nothing */
  Object.assign(room.light, { amb: [0.42, 0.5, 0.64], ambI: 0.62, gnd: [0.2, 0.16, 0.12], fog: [0.07, 0.085, 0.115], fogD: 0.0019, key: [1.0, 0.93, 0.82], keyI: 3.0, dir: new THREE.Vector3(-0.36, 0.4, 0.84).normalize(), rim: [0.3, 0.36, 0.46] });
  for (const [x, y, zz, k, r] of [[44, 9, -18, 1300, 90], [140, 9, -14, 1300, 90], [6, 90, -30, 1500, 90], [92, 9, 58, 420, 70]]) { const l = new THREE.PointLight(0xffa24a, k, r, 1.7); l.position.set(x, y, zz); hall.add(l); }
  { const b = new K.Mesher(3); for (const [x, zz] of [[44, -18], [140, -14], [92, 46], [20, 30], [164, 30]]) { b.ink(0x2a2b2e, 0).drum(x, 0, zz, 1.4, 2.6, 4, 9); b.ink(0xff8a2a, 9, 0.05).drum(x, 4, zz, 2.2, 0, 5, 8, false); } hall.add(b.mesh('mark:fires')); }
  GI.hall = hall; GI.Mesher = K.Mesher;
}, +arg('q', 2));
const V = { /* eye and mark in the giant's own directions, metres */
  old: { whole: [[58, 47, 158], [1, 52, 4], 46], face: [[17, 70, 74], [1, 70.5, 30], 44] }, woman: { whole: [[26, 50, 172], [0, 57, 0], 46], face: [[14, 84, 50], [0.5, 86, 4], 46] },
  three: { whole: [[64, 60, 156], [0, 54, 0], 46], face: [[-7, 69, 53], [0, 70, 2], 48], face1: [[-7, 69, 53], [0, 70, 2], 48, -1], face2: [[-7, 65, 53], [0, 66.5, 2], 48, 1] } }, YAW = { old: 0.12, woman: -0.3, three: 0.1 };
for (const id of only.length ? only : ['old', 'woman', 'three']) {
  const t = Date.now(), n = await page.evaluate(({ id, cell, yaw }) => { for (const k in GI.made) GI.made[k].visible = false; const o = GI.made[id] = new THREE.Group(), b = GI.Gi.carve(id, { cell }); o.add(b); o.position.set(92, 0, -22); o.rotation.y = yaw;
    const m = new GI.Mesher(7), h = b.userData.hold, [hx, hz, cz] = { old: [47, 19, -3], woman: [42, 16, 6], three: [33, 33, 0] }[id], top = 126; m.ink(0x7c7f88, 15, 0.05).box(0, h + 3, cz, hx, 3, hz); m.ink(0x6c7078, 15, 0.05).box(0, (h + 6 + top) / 2, cz - 2, hx * 0.9, (top - h - 6) / 2 + 1, hz * 0.88); for (let i = -4; i <= 4; i++) m.ink(0x9a9ea8, 0, 0.05).box(i * hx * 0.2, (h + 6 + top) / 2, cz + hz * 0.88 - 1.2, 1.6, (top - h - 6) / 2, 1); o.add(m.mesh('mark:keel')); GI.hall.add(o); o.updateMatrixWorld(true); return b.geometry.index.count / 3; }, { id, cell: +arg('cell', 1), yaw: YAW[id] });
  console.log(id, Math.round(n), 'triangles', ((Date.now() - t) / 1000).toFixed(1) + ' s');
  for (const shot of arg('shots', 'whole,face,face1,face2').split(',').filter((k) => V[id][k])) {
    const url = await page.evaluate(({ v, id }) => { const o = GI.made[id], w = (a) => new THREE.Vector3(...a).applyMatrix4(o.matrixWorld), eye = w(v[0]), at = w(v[1]), was = o.rotation.y; o.rotation.y += (v[3] || 0) * Math.PI * 2 / 3; o.updateMatrixWorld(true); { const q = w([id === 'old' ? 4 : 27, 0, id === 'three' ? 84 : id === 'old' ? 78 : 62]); G.go(q.x, q.z, 0.3); G.player.pos.y = 0.2; } G.cam.frame(eye, at, v[2], 0.01); G.cam.cutK = 1; G.cam.fov = v[2]; G.noDraw = true; G.run(150, 1 / 60); G.cam.frame(eye, at, v[2], 0.01); G.run(2, 1 / 60); G.noDraw = false; G.step(1e-4); G.noDraw = true; o.rotation.y = was; o.updateMatrixWorld(true); return G.renderer.domElement.toDataURL('image/jpeg', 0.92); }, { v: V[id][shot], id });
    fs.writeFileSync(`${out}/giant-${id}-${shot}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
console.log('errs', JSON.stringify(await page.evaluate(() => G.errs)).slice(0, 500)); await g.close(); process.exit(0);
