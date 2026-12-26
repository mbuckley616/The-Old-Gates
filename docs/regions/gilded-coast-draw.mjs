// The Gilded Coast's pictures, drawn in the game's own renderer (Session 3683; backlog 6.1). Paper, not the game: it opens
// the game, hands it this folder's land (gilded-coast-land.mjs) as one more region for as long as the page is open, stands
// the grey blocks on it (gilded-coast-blocks.mjs) and draws. Nothing in src/ knows of it.
//   node docs/regions/gilded-coast-draw.mjs [road|sea|...] [--out=docs/regions] [--q=2]
import fs from 'node:fs';
import path from 'node:path';
import { open } from '../../tests/lib/kit.mjs';
import { root } from '../../tools/serve.mjs';
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
/* eye and mark: [x, z, metres over the ground there (or over the sea)] */
const VIEWS = {
  road: { eye: [-631.5, -372, 3.6], at: [400, -215, -60], fov: 40, hour: 15.9, who: [-624.3, -372.8] },
  sea: { eye: [1000, -30, 7], at: [430, -165, 46], fov: 52, hour: 8.0 },
  court: { eye: [180, -414, 6], at: [430, -330, 24], fov: 58, hour: 16.4 },
  river: { eye: [120, -150, 5], at: [430, -165, 50], fov: 62, hour: 17 },
  port: { eye: [250, 560, 34], at: [500, 730, 0], fov: 52, hour: 10 },
  high: { eye: [-300, 500, 420], at: [300, -120, 0], fov: 56, hour: 15.5 },
};
const only = process.argv.slice(2).filter((a) => !a.startsWith('--')), W = +arg('w', 1600), HH = +arg('h', 900);
const game = await open({ width: W, height: HH });
try {
  const { page, url } = game; page.on('pageerror', (e) => console.log('page error: ' + String(e.message).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') console.log('console: ' + m.text().slice(0, 400)); });
  await page.goto(url + '?jump=ironhaven'); await page.waitForFunction(() => window.G && G.step && G.started, null, { timeout: 240000 });
  const made = await page.evaluate(async (q) => {
    G.manual = true; G.testing = true; G.setQuality(q); G.noDraw = true;
    const L = await import('/docs/regions/gilded-coast-land.mjs'), B = await import('/docs/regions/gilded-coast-blocks.mjs');
    const R = await import('/src/world/regions.js'), Land = await import('/src/world/land.js'), Col = await import('/src/world/collide.js'), Lay = await import('/src/world/layout.js'), K = await import('/src/world/kit.js'), Kit = await import('/src/world/ironhaven-kit.js'), Pl = await import('/src/game/play.js'), U = await import('/src/core/util.js');
    const iron = R.REGIONS.ironhaven, pts = (a) => a.map(([x, z]) => ({ x, z })), sm = U.smooth; let made = null;
    const raw = (x, z) => { const h = L.raw(x, z), j = sm(-760, -964, x); return j > 0 ? U.lerp(h, iron.raw(x + L.IRON[0], z + L.IRON[1], true), j * sm(1000, 860, z + 0) ) : h; };
    const def = { id: 'coast', name: 'The Gilded Coast', origin: L.ORIGIN, ways: [], raw, river: null, roads: Object.fromEntries(Object.entries(L.ROADS).map(([k, v]) => [k, U.spline(v, 3)])), fields: [], places: {}, forest: L.forest, holes: [], high: 30,
      lawn: { x: 430, z: -200, hx: 330, hz: 500 }, foes: [], tier: () => 4, names: [],
      paint(g, { X, Z, stroke, disc }) {
        const fill = (P, col) => { g.filter = 'blur(1.2px)'; g.fillStyle = col; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1])))); g.fill(); g.filter = 'none'; };
        /* a field's edge wanders and its corners are round, as a plough leaves them */
        const soft = (P) => { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let j = 0; j < n; j++) { const t = j / n, c = Math.min(t, 1 - t) * n * 6, k = 9 * Math.max(0, 1 - c / 22) ** 2, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, mx = P.reduce((s, p) => s + p[0], 0) / P.length - x, mz = P.reduce((s, p) => s + p[1], 0) / P.length - z, l = Math.hypot(mx, mz), w = k + U.fbm(x * 0.05, z * 0.05, 3, 71) * 11; Q.push([x + mx / l * w, z + mz / l * w]); } } return Q; };
        for (const P of L.FIELDS) fill(soft(P), '#0000ff'); for (const P of L.VINES) fill(P, '#500000');
        for (const k in L.ROADS) { stroke(pts(L.ROADS[k]), k === 'royale' || k === 'plain' ? 8 : 5, '#700000', 2); stroke(pts(L.ROADS[k]), k === 'royale' || k === 'plain' ? 5 : 2.6, '#900000', 0.8); } stroke(pts(L.ZIG), 8, '#700000', 1.5); stroke(pts(L.ZIG), 5, '#900000', 0.8);
        g.fillStyle = '#00b800'; const S = 2; for (let z = -700; z < 300; z += S) for (let x = 100; x < 680; x += S) { const n = z < -100; if (L.polyD(x, z, n ? L.NORTH : L.SOUTH) > 0) continue; const e = L.inland(x, z); if (n && z > -470 && z < -262 && e < 186 && x > 470) continue; if (n && z < -474 && U.fbm(x * 0.035, z * 0.035, 2, 77) > -0.06) continue; g.fillRect(X(x), Z(z), S, S); }
        for (let z = 600; z < 850; z += S) for (let x = 270; x < 560; x += S) if (L.polyD(x, z, L.PORT) < 2) g.fillRect(X(x), Z(z), S, S);
        disc(L.QUARRY.x, L.QUARRY.z, 70, '#00b000', 5);
        for (let z = 300; z < 620; z += S) for (let x = 440; x < 900; x += S) { const e = L.inland(x, z); if (e > -30 && e < 70 && L.polyD(x, z, L.PORT) > 4) { g.fillStyle = '#a00000'; g.fillRect(X(x), Z(z), S, S); } }
      },
      flora: { town: (x, z) => Math.max(0, Math.min(L.polyD(x, z, L.NORTH), L.polyD(x, z, L.SOUTH), L.polyD(x, z, L.PORT), L.riverD(x, z))), swept: (x, z) => L.polyD(x, z, L.NORTH) < 8 || L.polyD(x, z, L.SOUTH) < 8 || L.polyD(x, z, L.PORT) < 8 || L.riverD(x, z) < 4 || Land.slopeAt(x, z) > 0.95, scree: () => 0, autumn: () => 0.12 },
      build(g, zone) { made = B.buildCoast(g, zone, { Mesher: K.Mesher, SURF: K.SURF, layDistrict: Kit.layDistrict, watch: Kit.watch, ground: (x, z) => Land.heightAt(x, z) }); return {}; } };
    R.REGIONS.coast = def; Col.landZone('coast'); Lay.TIERS.coast = def.tier; Lay.PACKS.coast = Lay.PACKS.coast || [];
    G.player.gliding = false; const t0 = performance.now(); Pl.showZone('coast'); const ms = Math.round(performance.now() - t0);
    /* the join: how far this land's edge is from Ironhaven's own, along the road */
    const join = [-340, -320, -300, -280, -260].map((z) => +(L.raw(-1004, z) - iron.raw(-1004 + L.IRON[0], z + L.IRON[1], true)).toFixed(1));
    return { ms, join, ...made };
  }, +arg('q', 2));
  console.log(JSON.stringify(made));
  /* the city from straight above, for its plan: the sea laid as one flat sheet */
  if (only.includes('plan')) {
    const r = await page.evaluate(async () => {
      const S = await import('/src/render/shared.js'); G.t = 20; G.sky.hour = 14; G.go(400, -300); G.noDraw = true; G.run(60, 1 / 60);
      const w = 1680, h = 2520, cam = new THREE.OrthographicCamera(-350, 350, 525, -525, 1, 600); cam.up.set(0, 0, -1); cam.position.set(410, 400, -195); cam.lookAt(410, 0, -195);
      G.noDraw = false; G.step(1e-4); G.noDraw = true;
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: 0x5f97b4 })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.02; G.scene.add(sea);
      const R = G.renderer, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), fd = S.U.uFogDensity.value; S.U.uFogDensity.value = 0; S.U.uAir.value.x = 0;
      const hid = []; G.scene.traverse((o) => { if (o !== sea && o.visible && (o === G.sky.dome || o === G.grass.group || o === G.water.mesh || o.isPoints || o.isSprite || (o.material && !Array.isArray(o.material) && o.material.transparent))) { o.visible = false; hid.push(o); } });
      R.setRenderTarget(rt); R.clear(); R.render(G.scene, cam); const buf = new Uint16Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null);
      for (const o of hid) o.visible = true; G.scene.remove(sea); S.U.uFogDensity.value = fd;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), f = THREE.DataUtils.fromHalfFloat;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, b = (j * w + i) * 4; for (let q = 0; q < 3; q++) { const v = f(buf[a + q]) * 0.8, t = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); im.data[b + q] = 255 * Math.pow(Math.min(1, Math.max(0, t)), 1 / 2.2); } im.data[b + 3] = 255; }
      x.putImageData(im, 0, 0); return c.toDataURL('image/webp', 0.88);
    });
    fs.writeFileSync(path.resolve(root, arg('out', 'tests/tmp'), 'gilded-coast-above.webp'), Buffer.from(r.split(',')[1], 'base64')); console.log('plan');
  }
  /* the two cities from the side, at one scale: the built one from its lake, this one from up its river. Straight on,
     nothing nearer looking larger; cut off in front of the first house and behind the last. PNG with nothing behind */
  if (only.includes('side')) for (const [zone, o] of [['ironhaven', { c: [0, -64], dir: [0, -1], half: 262, far: 470, base: 215 }], ['coast', { c: [60, -196], dir: [1, 0], half: 512, far: 624, base: 0 }]]) {
    const r = await page.evaluate(async ([zone, o]) => {
      const Pl = await import('/src/game/play.js'), S = await import('/src/render/shared.js'); Pl.showZone(zone); G.t = 20; G.sky.hour = zone === 'coast' ? 16 : 11; G.go(o.c[0] + o.dir[0] * 200, o.c[1] + o.dir[1] * 200); G.noDraw = true; G.run(60, 1 / 60); G.player.rig.root.visible = false; if (G.player.cape) G.player.cape.mesh.visible = false; if (G.ironfolk) G.ironfolk.on = false;
      const k = 1.6 * 2, w = Math.round(o.half * 2 * k), h = Math.round(190 * k), cam = new THREE.OrthographicCamera(-o.half, o.half, 165, -25, 0.1, o.far); cam.position.set(o.c[0], o.base, o.c[1]); cam.lookAt(o.c[0] + o.dir[0], o.base, o.c[1] + o.dir[1]); cam.updateMatrixWorld();
      G.noDraw = false; G.step(1e-4); G.noDraw = true;
      const R = G.renderer, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); S.U.uFogDensity.value = 0; S.U.uAir.value.x = 0;
      const hid = []; for (const m of [G.sky.dome, G.grass.group, G.water.mesh]) if (m && m.visible) { m.visible = false; hid.push(m); }
      G.scene.traverse((o) => { if (o.visible && (o.isPoints || o.isSprite || /smoke|glow|flame|coals/i.test(o.name) || (o.material && !Array.isArray(o.material) && o.material.transparent))) { o.visible = false; hid.push(o); } });
      G.scene.traverse((o) => { if (o.name === 'ironhaven:hammers:root') o.autoUpdate = false; });   /* it would show its smoke again */
      const bg = G.scene.background; G.scene.background = null; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(G.scene, cam);
      const buf = new Uint16Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null); G.scene.background = bg; for (const m of hid) m.visible = true;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), f = THREE.DataUtils.fromHalfFloat;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, b = (j * w + i) * 4; for (let q = 0; q < 3; q++) { const v = f(buf[a + q]) * 0.85, t = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); im.data[b + q] = 255 * Math.pow(Math.min(1, Math.max(0, t)), 1 / 2.2); } im.data[b + 3] = Math.min(1, f(buf[a + 3])) * 255; }
      x.putImageData(im, 0, 0); return c.toDataURL('image/webp', 0.9);
    }, [zone, o]);
    fs.writeFileSync(path.resolve(root, arg('out', 'tests/tmp'), `gilded-coast-side-${zone}.webp`), Buffer.from(r.split(',')[1], 'base64')); console.log('side', zone);
  }
  if (only.includes('side')) await page.evaluate(async () => { (await import('/src/game/play.js')).showZone('coast'); });
  for (const id of only.length ? only.filter((k) => k !== 'side' && k !== 'plan') : ['road']) {
    const v = VIEWS[id] || JSON.parse(id), name = VIEWS[id] ? id : 'try';
    const r = await page.evaluate((v) => {
      const y = (a) => Math.max(G.Land.heightAt(a[0], a[1]), 0) + a[2], pos = new THREE.Vector3(v.eye[0], y(v.eye), v.eye[1]), at = new THREE.Vector3(v.at[0], v.at[2], v.at[1]), w = v.who || v.eye;
      G.t = 20; G.sky.hour = v.hour; G.go(w[0], w[1], Math.atan2(-(v.at[0] - w[0]), -(v.at[1] - w[1]))); G.player.rig.root.visible = !!v.who; if (G.player.cape) G.player.cape.mesh.visible = !!v.who;
      G.cam.frame(pos, at, v.fov, 0.01); G.cam.cutK = 1; G.cam.fov = v.fov; G.cam.trauma = 0; G.noDraw = true; G.run(120, 1 / 60); G.sky.hour = v.hour; { G.scene.traverse((o) => { if (o.isPoints) o.visible = false; }); } G.noDraw = false; G.step(1e-4); G.noDraw = true;
      const i = G.renderer.info.render; return { url: G.renderer.domElement.toDataURL('image/jpeg', 0.93), calls: i.calls, tris: i.triangles, y: pos.y, errs: G.errs };
    }, v);
    fs.writeFileSync(path.resolve(root, arg('out', 'tests/tmp'), `gilded-coast-${name}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(id, 'eye at', r.y.toFixed(0), 'm;', r.calls, 'draws;', r.tris.toLocaleString('en'), 'triangles', r.errs.length ? r.errs : '');
  }
} finally { await game.close(); }
process.exit(0);
