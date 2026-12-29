// The Mark's pictures, drawn in the game's own renderer (Session 3970). Paper, not the game: it opens the game, hands it this
// folder's land (the-mark-land.mjs) as one more region for as long as the page is open, stands the blocks on it
// (the-mark-blocks.mjs) and draws. Nothing in src/ knows of it. Snow is laid by the land's shader, changed on its way to the page.
//   node docs/regions/the-mark-draw.mjs [deck|city|...|section|inside] [--out=tests/tmp] [--w=1600 --h=900]
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../../tests/lib/kit.mjs';
import { root } from '../../tools/serve.mjs';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
/* eye and mark by the line: [metres in, metres left, height over the sea]; `at` true for plain x, z */
const VIEWS = {
  deck: { eye: [58, 8, 7.4], ship: [7.7, 0.4], at: [340, -118, 66], fov: 68, hour: 9.4, own: true },
  sail: { eye: [-60, 78, 20], at: [330, -170, 74], fov: 44, hour: 9.4, own: true },
  under: { eye: [310, -34, 9], at: [312, -150, 25], fov: 66, hour: 9.6 },
  city: { eye: [309, -188.5, 56.3], at: [303, -240, 84], fov: 80, hour: 9.8 },
  top: { eye: [303, -324, 114], at: [330, -60, 30], fov: 66, hour: 9.8 },
  loch: { eye: [610, 40, 14], at: [1500, 0, 150], fov: 56, hour: 9.6 },
  gate: { eye: [1240, 60, 20], at: [1500, 0, 106], fov: 66, hour: 9.8 },
  night: { eye: [170, 78, 16], at: [320, -200, 70], fov: 62, hour: 20.6 },
  port: { eye: [640, 860, 26], at: [500, 690, 6], fov: 50, hour: 14, plain: true },
  high: { eye: [1200, 1200, 760], at: [100, 0, 0], fov: 56, hour: 12, plain: true },
};
const only = process.argv.slice(2).filter((a) => !a.startsWith('--')), W = +arg('w', 1600), HH = +arg('h', 900);
const game = await open({ width: W, height: HH });
const snow = (t) => { const was = t; t = t.replace('float snow = smoothstep(330.0, 400.0, alt + n3 * 40.0) * smoothstep(0.62, 0.36, slope);', `float up_ = P.y + (n2 - 0.5) * 60.0, lie_ = 0.5 * n2 + 0.3 * n3 + 0.2 * n1;
  rock = dot(rock, vec3(0.34)) * vec3(0.5, 0.55, 0.64); c = mix(dot(c, vec3(0.34)) * mix(vec3(0.62, 0.5, 0.4), vec3(0.62, 0.66, 0.74), rockAmt) * 0.6, c, 0.12); c = mix(c, rock, rockAmt);
  float snow = smoothstep(0.62, 0.34, slope + (n3 - 0.5) * 0.2) * smoothstep(0.6, 0.42, lie_ - 0.0013 * up_ + 0.06) * smoothstep(1.5, 5.0, P.y);
  { vec2 rb = snowRib(P * 1.7, wz); float rr = rb.x * 0.62 + rb.y * 0.38; snow = max(snow, smoothstep(130.0, 260.0, up_)) * (1.0 - 0.92 * smoothstep(0.50, 0.57, rr + (slope - 0.33) * 0.62) * smoothstep(110.0, 220.0, P.y)); }`).replace('c = mix(c, vec3(0.5, 0.42, 0.28) * (0.75 + 0.35 * n4), shore', 'c = mix(c, vec3(0.05, 0.052, 0.058) * (0.75 + 0.35 * n4), shore'); if (t === was) throw new Error('the land\'s shader is not what it was'); return t; };
try {
  const { page, url } = game; page.on('pageerror', (e) => console.log('page error: ' + String(e.message).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') console.log('console: ' + m.text().slice(0, 600)); });
  await page.route('**/src/render/terrain.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: snow(await a.text()) }); });
  await page.route('**/src/render/flora.js*', async (r) => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: t.replace("sp = k < 0.85 ? 'pine' : 'birch'", "sp = 'pine'").replace("sp = hash2(ix, iz, 5) < 0.7 ? 'oak' : 'birch'", "sp = 'pine'").replace('bush: [[0.09, 0.17, 0.04], [0.13, 0.19, 0.05], [0.07, 0.14, 0.05]]', 'bush: [[0.035, 0.05, 0.035], [0.05, 0.05, 0.035]]').replace('[[0.035, 0.095, 0.05], [0.045, 0.11, 0.05]]', '[[0.022, 0.05, 0.042], [0.03, 0.062, 0.05]]') }); });
  await page.goto(url + '?jump=hamlet'); await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 240000 });
  const made = await page.evaluate(async (q) => {
    G.manual = true; G.testing = true; G.setQuality(q); G.noDraw = true;
    const at = (p) => import(p), L = await at('/docs/regions/the-mark-land.mjs'), B = await at('/docs/regions/the-mark-blocks.mjs'), R = await at('/src/world/regions.js'), Col = await at('/src/world/collide.js'), Lay = await at('/src/world/layout.js'), K = await at('/src/world/kit.js'), Pl = await at('/src/game/play.js'), U = await at('/src/core/util.js'), Sky = await at('/src/render/sky.js');
    const pts = (a) => a.map(([x, z]) => ({ x, z }));
    /* its light: a low white sun, blue shade, a sky pale at the foot and never warm */
    const OWN = { 0.03: { zen: [0.05, 0.13, 0.34], hor: [0.62, 0.5, 0.48], away: [0.22, 0.32, 0.5], sun: [1, 0.66, 0.42], sunI: 2.4, amb: [0.38, 0.5, 0.8], cl: [0.9, 0.72, 0.66], cd: [0.18, 0.2, 0.28] }, 0.2: { zen: [0.07, 0.18, 0.42], hor: [0.62, 0.7, 0.8], away: [0.36, 0.48, 0.66], sun: [1, 0.86, 0.7], sunI: 3.1, amb: [0.42, 0.56, 0.86], cl: [0.98, 0.98, 1.0], cd: [0.3, 0.35, 0.45] }, 0.55: { zen: [0.08, 0.21, 0.48], hor: [0.58, 0.7, 0.84], away: [0.42, 0.55, 0.72], sun: [1, 0.94, 0.86], sunI: 3.3, amb: [0.46, 0.6, 0.9] }, 1: { zen: [0.08, 0.21, 0.5], hor: [0.58, 0.7, 0.84], sun: [1, 0.96, 0.9], sunI: 3.3, amb: [0.46, 0.6, 0.9] } };
    let out = null; const def = { id: 'mark', name: 'The Mark', origin: [40000, 0], ways: [], raw: L.raw, river: null, roads: Object.fromEntries(Object.entries(L.ROADS).map(([k, v]) => [k, U.spline(v, 3)])), fields: [], places: {}, forest: L.forest, holes: [], high: 100, foes: [], tier: () => 4, names: [],
      fair: { keys: Sky.DAY.map((k) => ({ ...k, ...OWN[k.e] })), fog: 0.62, bank: 0.5, sat: -0.1 },
      paint(g, { X, Z, stroke, disc }) { for (const k in L.ROADS) stroke(pts(L.ROADS[k]), 4, '#600000', 1.4); disc(L.MINE.x, L.MINE.z, 26, '#700000', 5); disc(L.PORT.x, L.PORT.z, 80, '#600000', 12); },
      flora: { town: (x, z) => Math.min(L.cityD(x, z), Math.abs(L.waterD(x, z)) + 6, Math.hypot(x - L.PORT.x, z - L.PORT.z) - 110), swept: () => true, scree: () => 0, autumn: () => 0, pines: () => true },
      build(g) { out = B.buildMark(g, { Mesher: K.Mesher }); window.MARK = { out, L, OWN: B.OWN }; return {}; } };
    R.REGIONS.mark = def; Col.landZone('mark'); Lay.TIERS.mark = def.tier; Lay.PACKS.mark = []; const t0 = performance.now(); Pl.showZone('mark');
    return { ms: Math.round(performance.now() - t0), halls: out.halls, hulls: out.hulls };
  }, +arg('q', 2));
  console.log(JSON.stringify(made));
  /* cut straight through and seen from straight on, nothing nearer looking larger: the city across its water, and the gate's inside */
  for (const id of only.filter((k) => /^(section|inside|empty)/.test(k))) {
    const r = await page.evaluate(async (id) => {
      const S = await import('/src/render/shared.js'), { L, out } = MARK, sec = id === 'section'; G.t = 20; G.sky.hour = sec ? 13 : 12; const c = sec ? L.on(300, -200) : [0, 0]; G.go(c[0], c[1]); G.noDraw = true; G.run(60, 1 / 60); G.noDraw = false; G.step(1e-4); G.noDraw = true;
      let hw, y0, y1, k, eye, to, far; if (sec) { hw = 270; y0 = -14; y1 = 226; k = 6; const e = L.on(299.5, -178); eye = [e[0], 0, e[1]]; to = [e[0] + L.DIR[0], 0, e[1] + L.DIR[1]]; far = 120; } else { hw = 100; y0 = 900; y1 = 1050; k = 9; const z = id === 'inside' ? -3000 : -1500; eye = [90, 0, z + 60]; to = [90, 0, z]; far = 140; const o = out.cut[id === 'inside' ? 0 : 1]; o.visible = true;
        if (id === 'inside') { const Gi = await import('/docs/regions/the-mark-giants.mjs'), K = await import('/src/world/kit.js'), b = Gi.carve('woman', { cell: 1.3 }), m = new K.Mesher(7), t = b.userData.hold; m.ink(0x7c7f88, 15, 0.05).box(0, (t + 126) / 2, 6, 42, (126 - t) / 2, 16); const u = new THREE.Group(); u.add(b, m.mesh('mark:keel')); u.position.set(92, 900, z - 24); u.rotation.y = -0.3; o.add(u); G.scene.updateMatrixWorld(true); } }
      const w = hw * 2 * k, h = (y1 - y0) * k, cam = sec ? new THREE.OrthographicCamera(-hw, hw, y1, y0, 0.1, far) : new THREE.PerspectiveCamera(36, w / h, 1, 900); if (sec) { cam.position.set(...eye); cam.lookAt(...to); } else { const z = eye[2] - 60; cam.position.set(60, 1000, z + 292); cam.lookAt(88, 979, z - 20); } cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
      const R = G.renderer, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); S.U.uFogDensity.value = 0; S.U.uAir.value.x = 0; const hid = [];
      G.scene.traverse((o) => { if (o.visible && o !== G.scene && (o === G.sky.dome || o === G.grass.group || o === G.water.mesh || o.isPoints || o.isSprite || o === G.player.rig.root || o.isLight && o.isPointLight)) { o.visible = false; hid.push(o); } });
      const extra = []; if (!sec) { const a = new THREE.DirectionalLight(0xcfdcff, 1.15); a.position.set(-60, 1160, eye[2] + 60); a.target.position.set(100, 950, eye[2] - 80); extra.push(a, a.target); for (const [x, y, z, k] of [[44, 908, -76, 2600], [140, 912, -74, 2600], [92, 935, -20, 1100], [6, 990, -80, 1700], [168, 925, -84, 3000]]) { const p = new THREE.PointLight(0xffa24a, k, 120, 1.6); p.position.set(x, y, eye[2] + z); extra.push(p); } for (const o of extra) G.scene.add(o); }
      R.setRenderTarget(rt); R.setClearColor(0x000000, 0); const bg = G.scene.background; G.scene.background = null; R.clear(); R.render(G.scene, cam); const buf = new Uint16Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null); G.scene.background = bg;
      for (const o of hid) o.visible = true; for (const o of extra) G.scene.remove(o); for (const o of out.cut) o.visible = false;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), f = THREE.DataUtils.fromHalfFloat;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, b = (j * w + i) * 4; for (let q = 0; q < 3; q++) { const v = f(buf[a + q]) * (sec ? 1.5 : 1.25), t = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); im.data[b + q] = 255 * Math.pow(Math.min(1, Math.max(0, t)), 1 / 2.2); } im.data[b + 3] = 255 * Math.min(1, f(buf[a + 3])); }
      x.putImageData(im, 0, 0); return cv.toDataURL('image/webp', 0.92);
    }, id);
    fs.writeFileSync(path.resolve(root, 'tests/tmp', `the-mark-${id}.webp`), Buffer.from(r.split(',')[1], 'base64')); console.log(id);
  }
  for (const id of only.filter((k) => VIEWS[k])) {
    const v = VIEWS[id]; const r = await page.evaluate((v) => {
      const { L, out } = MARK, pl = (a) => { const p = v.plain ? [a[0], a[1]] : L.on(a[0], a[1]); return new THREE.Vector3(p[0], v.plain ? Math.max(0, L.raw(p[0], p[1])) * (a[2] < 100 ? 1 : 0) + a[2] : a[2], p[1]); }, eye = pl(v.eye), at = pl(v.at), own = (a) => { const y = Math.atan2(-L.DIR[0], -L.DIR[1]) + MARK.OWN[2], f = [-Math.sin(y), -Math.cos(y)], o = L.on(MARK.OWN[0], MARK.OWN[1]); return [o[0] + f[0] * a[0] + f[1] * a[1], o[1] + f[1] * a[0] - f[0] * a[1]]; }, foot = L.on(v.plain ? 0 : v.eye[0], v.plain ? 0 : v.eye[1]);
      if (v.ship) { const q = own(v.ship); eye.set(q[0], v.eye[2], q[1]); } G.t = 20; G.sky.hour = v.hour; G.go(foot[0], foot[1], Math.atan2(-(at.x - eye.x), -(at.z - eye.z))); G.player.rig.root.visible = false; if (G.player.cape) G.player.cape.mesh.visible = false; out.own.visible = !!v.own;
      G.cam.frame(eye, at, v.fov, 0.01); G.cam.cutK = 1; G.cam.fov = v.fov; G.cam.trauma = 0; G.noDraw = true; G.run(150, 1 / 60); G.cam.frame(eye, at, v.fov, 0.01); G.run(2, 1 / 60); G.sky.hour = v.hour; G.scene.traverse((o) => { if (o.isPoints) o.visible = false; }); const root = G.player.rig.root; if (v.own) { const p = own([11.4, 0.4]); root.visible = true; const keep = root.updateMatrixWorld; root.updateMatrixWorld = function (f) { this.position.set(p[0], 3.1, p[1]); this.visible = true; keep.call(this, f); }; G.noDraw = false; G.step(1e-4); root.updateMatrixWorld = keep; } else { G.noDraw = false; G.step(1e-4); } G.noDraw = true;
      const i = G.renderer.info.render; return { url: G.renderer.domElement.toDataURL('image/jpeg', 0.93), calls: i.calls, tris: i.triangles, errs: G.errs };
    }, v);
    fs.writeFileSync(path.resolve(root, arg('out', 'tests/tmp'), `the-mark-${id}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); console.log(id, r.calls, 'draws', r.tris.toLocaleString('en'), 'triangles', r.errs.length ? r.errs : '');
  }
} finally { await game.close(); }
process.exit(0);
