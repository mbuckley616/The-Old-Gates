// The sea's pictures, drawn in the game's own renderer (Session 3689; backlog stage 7). Paper, not the game: it opens the
// game, hands it an empty square of sea as one more region for as long as the page is open, stands the models of
// the-sea-blocks.mjs in it and draws. Nothing in src/ knows of it.
//   node docs/regions/the-sea-draw.mjs [helm|side|beside|...] [--out=tests/tmp] [--q=2]
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../../tests/lib/kit.mjs';
import { root } from '../../tools/serve.mjs';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
let only = process.argv.slice(2).filter((a) => !a.startsWith('--')), W = +arg('w', 1600), HH = +arg('h', 900);
/* eye and mark in the world, [x, y, z]; the ship lies at the origin, her bow to -z */
const VIEWS = {
  helm: { eye: [1.5, 7.9, 14.6], at: [-0.6, 6.2, -20], fov: 62, hour: 17.2, who: [0, 4.3, 9.4], yaw: 0 },
  away: { eye: [20, 11.5, 33], at: [-5, 9, -14], fov: 52, hour: 17.0, who: [0, 4.3, 9.4], yaw: 0 },
  dusk: { eye: [26, 3.2, 26], at: [-6, 7.5, -8], fov: 50, hour: 18.7, who: [0, 4.3, 9.4], yaw: 0, heel: 0.27, down: -1.3 },
};
const game = await open({ width: W, height: HH });
try {
  const { page, url } = game; page.on('pageerror', (e) => console.log('page error: ' + String(e.message).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') console.log('console: ' + m.text().slice(0, 400)); });
  await page.goto(url + '?jump=hamlet'); await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 100000 });
  const made = await page.evaluate(async (q) => {
    G.manual = true; G.testing = true; G.setQuality(q); G.noDraw = true;
    const B = await import('/docs/regions/the-sea-blocks.mjs'), R = await import('/src/world/regions.js'), Col = await import('/src/world/collide.js'), Lay = await import('/src/world/layout.js'), K = await import('/src/world/kit.js'), Pl = await import('/src/game/play.js'), U = await import('/src/core/util.js');
    const raw = () => -20, def = { id: 'opensea', name: 'The sea', origin: [40000, 0], ways: [], raw, river: null, roads: {}, fields: [], places: {}, forest: () => 0, holes: [], high: 0, foes: [], tier: () => 1, names: [], paint() {}, flora: { town: () => 0, swept: () => true, scree: () => 0, autumn: () => 0 },
      build(g) {
        const add = (n, fn) => { const m = new K.Mesher(9); fn(m); const o = m.mesh('sea:' + n); o.material = o.material.clone(); o.material.onBeforeCompile = new K.Mesher(1).mesh('x').material.onBeforeCompile; o.material.side = THREE.DoubleSide; g.add(o); return o; };
        window.SEA = { add, g, wake: add('wake', (m) => B.wake(m)), hurt: add('hurt', (m) => B.ship(m, 0, 0, 0, { bank: 0.3, torn: true })), own: add('own', (m) => B.ship(m, 0, 0, 0, { bank: 0.3 })), perch: add('perch', (m) => B.pillar(m, -150, -430, 40, 9, 4)), up: add('up', (m) => B.ship(m, 0, 0, 0, { sails: 0, band: 0x4d5a52 })), trader: add('trader', (m) => B.ship(m, 175, -520, 2.0, { band: 0x3d5656, bank: -0.3 })) };
        SEA.wake.castShadow = false; SEA.wake.material.transparent = true; SEA.wake.material.opacity = 0.55; SEA.hurt.matrixAutoUpdate = true; SEA.hurt.receiveShadow = false; SEA.own.receiveShadow = false; SEA.up.matrixAutoUpdate = true; SEA.up.position.set(-150, 41.2, -430); SEA.up.rotation.set(0.05, 1.1, 0.16, 'YXZ'); SEA.up.frustumCulled = false; SEA.own.matrixAutoUpdate = true;
        /* the far shore, 2.6 km off: a long low land with hills, a pale town at its foot */
        const far = new K.Mesher(5); far.at(0, 0, 0); const hy = (a) => 40 + 150 * Math.pow(Math.max(0, Math.sin((a + 0.55) * 2.7)), 1.4) * (0.7 + 0.5 * U.fbm(a * 5, 3, 4, 8)) + 26 * U.fbm(a * 22, 1, 3, 9); const pt = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];
        for (let i = 0; i < 160; i++) { const a = -0.42 + i * 0.0078, b = a + 0.0078, e = (q) => U.smooth(-0.42, -0.3, q) * U.smooth(0.83, 0.6, q), y0 = Math.max(0, hy(a) * e(a)), y1 = Math.max(0, hy(b) * e(b)); far.ink(0xc2a36c, 0, 0.05).quad(pt(a, 2600, -3), pt(b, 2600, -3), pt(b, 2900, y1 * 0.5), pt(a, 2900, y0 * 0.5)); far.ink(0xa98a5c, 0, 0.05).quad(pt(a, 2900, y0 * 0.5), pt(b, 2900, y1 * 0.5), pt(b, 3400, y1), pt(a, 3400, y0)); }
        const R0 = U.rng('port'); for (let i = 0; i < 90; i++) { const a = 0.13 + R0.range(-0.06, 0.06), r = 2590 + R0.range(0, 170), h = R0.range(7, 15), p = pt(a, r, 0); far.ink(R0() < 0.85 ? 0xf0e4c8 : 0xd8b98a, 1).box(p[0], h / 2 + (r - 2590) * 0.12, p[2], R0.range(5, 10), h / 2 + 2, 6); } { const p = pt(0.13, 2680, 0); far.ink(0xf4ead2, 1).drum(p[0], 8, p[2], 16, 15, 26, 14); far.ink(0x4f8a94, 0).drum(p[0], 34, p[2], 15, 2, 15, 14); far.ink(0xf4ead2, 1).drum(p[0] + 30, 8, p[2], 4, 3.4, 52, 8); }
        const o = far.mesh('sea:far'); o.frustumCulled = false; g.add(o); return {}; } };
    R.REGIONS.opensea = def; Col.landZone('opensea'); Lay.TIERS.opensea = def.tier; Lay.PACKS.opensea = []; const t0 = performance.now(); Pl.showZone('opensea'); return Math.round(performance.now() - t0);
  }, +arg('q', 2));
  console.log('the empty sea made in', made, 'ms');
  for (const id of only.length ? only : ['helm']) {
    const v = VIEWS[id]; if (!v) continue;
    const r = await page.evaluate((v) => {
      G.t = 20; G.sky.hour = v.hour; G.go(0, 9.4, v.yaw); G.noDraw = true; G.run(90, 1 / 60); const p = G.player, y0 = p.y, root = p.rig.root;
      G.cam.frame(new THREE.Vector3(...v.eye), new THREE.Vector3(...v.at), v.fov, 0.01); G.cam.cutK = 1; G.cam.fov = v.fov; G.cam.trauma = 0; G.run(40, 1 / 60); G.sky.hour = v.hour;
      G.scene.traverse((o) => { if (o.isPoints) o.visible = false; });
      const keep = root.updateMatrixWorld; root.updateMatrixWorld = function (f) { this.position.set(...v.who); keep.call(this, f); }; if (p.cape) p.cape.mesh.visible = false;
      SEA.own.rotation.set(0.012, 0, -0.05); SEA.own.visible = !v.down; SEA.hurt.visible = !!v.down; SEA.hurt.rotation.set(0.05, 0, v.heel || 0); SEA.hurt.position.y = v.down || 0; SEA.wake.visible = !v.down; G.noDraw = false; G.step(1e-4); G.noDraw = true; root.updateMatrixWorld = keep;
      const i = G.renderer.info.render; return { url: G.renderer.domElement.toDataURL('image/jpeg', 0.93), calls: i.calls, tris: i.triangles, errs: G.errs };
    }, v);
    fs.writeFileSync(path.resolve(root, arg('out', 'tests/tmp'), `the-sea-${id}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); console.log(id, r.calls, 'draws', r.tris.toLocaleString('en'), 'triangles', r.errs.length ? r.errs : '');
  }
} finally { await game.close(); }
process.exit(0);
