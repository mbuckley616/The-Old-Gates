// node docs/prototypes/levelup/creatures.check.mjs [--shots] [--plans=a,b] [--q=gait=soar --tag=soar] [--sheet=NAME] (Session 772): builds every plan in creatures.js
// in the test Chromium and checks the kit's promises: each plan builds with no code of its own, its skin weights sum to
// one, every foot reaches its target through a whole stride of every gait, a gait's feet are down for its duty, and the
// genome is small. --shots also writes the line-up and one picture per plan (flesh and bones) as creatures-*.jpg.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(here, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(here) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, launch = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/opt/pw-browsers/chromium')) launch.executablePath = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(launch); let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!ok) fails++; };
{ const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(`http://localhost:${port}/creatures.html?view=one&still&w=640&h=360`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 300000 });
  const only = arg('plans');
  const r = await page.evaluate(async only => { const K = await import('./creatures.js'), out = {};
    for (const plan of Object.keys(K.PLANS)) { if (only && !only.split(',').includes(plan)) continue;
      const g = K.genome(plan, plan + ':check'), C = K.build(g), sw = C.meshes[0].geometry.attributes.skinWeight; let wErr = 0;
      for (let v = 0; v < sw.count; v++) wErr = Math.max(wErr, Math.abs(sw.getX(v) + sw.getY(v) + sw.getZ(v) + sw.getW(v) - 1));
      const gaits = {}; for (const gait of C.plan.gaits) { C.gait = gait; let worst = 0, down = 0, n = 0; const G = K.GAITS[gait];
        for (let i = 0; i < 48; i++) { worst = Math.max(worst, K.pose(C, i / 48)); C.rig.updateMatrixWorld(true);
          for (const L of C.B.legs) { const p = new C.rig.position.constructor(); L.bones[L.bones.length - 1].getWorldPosition(p); C.rig.worldToLocal(p); n++; if (p.y < .02 * L.hR) down++; } }
        gaits[gait] = { footErr: +worst.toFixed(4), down: n ? +(down / n).toFixed(2) : 1, duty: G.duty, speed: +K.speedOf(C).toFixed(2) }; }
      out[plan] = { bones: C.stats.bones, tris: C.stats.tris, legs: C.B.legs.length, ms: C.stats.ms, wErr: +wErr.toFixed(5), genomeBytes: JSON.stringify(g).length, gaits }; }
    return out; }, only);
  for (const [plan, s] of Object.entries(r)) { console.log(plan, JSON.stringify(s));
    check(`${plan}: builds from its parts (${s.bones} bones, ${s.tris} triangles, ${s.ms} ms)`, s.bones > 5 && s.tris > 500);
    check(`${plan}: every vertex's skin weights sum to one`, s.wErr < 1e-4, s.wErr);
    for (const [gait, q] of Object.entries(s.gaits)) { check(`${plan} ${gait}: every foot reaches its target through the stride (worst ${(q.footErr * 100).toFixed(1)} cm)`, q.footErr < .01, q.footErr);
      if (s.legs && q.duty < 1) check(`${plan} ${gait}: feet are down about the gait's duty (${q.down} of ${q.duty})`, Math.abs(q.down - q.duty) < .2, q); }
    check(`${plan}: the genome is a few hundred bytes (${s.genomeBytes})`, s.genomeBytes < 400); }
  // the common set (Session 843): OG-084's ten animals of all islands, each a plan, each from that sheet
  const common = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.COMMON || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  const stock = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.LIVESTOCK || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  // a glow of `base` alone (Session 3024, the concept artist's spirit stag): no `freq` or `w` once wrote NaN into every vertex's glow, and the
  // bloom smeared it black; now it is the even sheen asked for, on the back at `base` and half that under the belly
  { const sh = await page.evaluate(async () => { const K = await import('./creatures.js'), P = K.PLANS.crownstag, G0 = P.glow; P.glow = { color: [.6, .8, 1.2], base: .24 };
      let a; try { a = K.build(K.genome('crownstag', 'crownstag:check')).meshes[0].geometry.attributes.aGlow; } finally { P.glow = G0; }
      let bad = 0, lo = 1e9, hi = -1e9; for (let v = 0; v < a.count; v++) { const x = a.getX(v); if (!Number.isFinite(x)) bad++; else { lo = Math.min(lo, x); hi = Math.max(hi, x); } }
      return { n: a.count, bad, lo: +lo.toFixed(3), hi: +hi.toFixed(3) }; });
    check(`a glow of base alone (no freq): every vertex finite, an even sheen ${sh.lo}–${sh.hi} under its base .24`, sh.bad === 0 && sh.lo >= .11 && sh.hi <= .2401 && sh.hi > .23, sh); }
  // the spirit stag (Session 3051, Michael's C on #2430: a stag of light): the Crownstag's body and size, its whole hide lit, its antlers burning
  // with their own light, motes rising off every tine, a cool pale light (blue over red, never the Stag of Shadows' violet), and the pool's light
  // a spec for the place, not a light in the body
  { const ss = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), size = C => { C.root.updateMatrixWorld(true); const b = new THREE.Box3(); C.root.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingBox(); b.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return +b.max.y.toFixed(2); };
      const C = K.build(K.genome('spiritstag', 'spiritstag:check')), K0 = K.build(K.genome('crownstag', 'spiritstag:check')), a = C.meshes[0].geometry.attributes.aGlow;
      let lo = 1e9, bad = 0; for (let v = 0; v < a.count; v++) { const x = a.getX(v); if (!Number.isFinite(x)) bad++; else lo = Math.min(lo, x); }
      const ants = []; let lights = 0; C.root.traverse(o => { if (o.name === 'antler') ants.push(o.material.emissive.toArray().map(v => +v.toFixed(2))); if (o.isLight) lights++; });
      const gc = K.PLANS.spiritstag.glow.color;
      return { bad, lo: +lo.toFixed(2), ants, motes: C.mist ? C.mist.geometry.attributes.position.count : 0, tips: C.mist ? C.mist.userData.q.length : 0, lights, cool: gc[2] > gc[1] && gc[1] > gc[0], h: size(C), hk: size(K0), strange: K.STRANGE.includes('spiritstag') /* not one of OG-040's fourteen: a Crownstag seen rarely */, pool: !!K.SPIRIT_POOL }; });
    check(`the spirit stag: its hide lit all over (glow ${ss.lo} at the least, ${ss.bad} bad), its antlers lit (${JSON.stringify(ss.ants)}), ${ss.motes} motes off its tines, a cool light, the Crownstag's height (${ss.h} m, ${ss.hk}), no light in the body (${ss.lights}), the pool a spec`,
      ss.bad === 0 && ss.lo > .3 && ss.ants.length === 2 && ss.ants.every(e => e[2] > .5 && e[2] > e[0]) && ss.motes >= 20 && ss.cool && Math.abs(ss.h - ss.hk) < .15 && ss.lights === 0 && !ss.strange && ss.pool, ss); }
  // a bird's feathers are matte (Session 3051, S3047's note: from behind the owl's folded coverts read "as a ladder of light cards on its
  // back", the cards' .5 roughness catching the sky): every feathered bird's cards at .9 or more, a fish's fins still .5
  { const fr = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {}, feathered = [], other = [];
      for (const k of Object.keys(K.PLANS)) { if (!K.PLANS[k].parts.some(([n, o]) => n === 'wings' && o.feathers) && !['trout', 'riverjaw'].includes(k)) continue; const C = K.build(K.genome(k, k + ':check')), m = C.meshes.find(x => x.name === 'fins'); if (!m) continue;
        (K.PLANS[k].parts.some(([n, o]) => n === 'wings' && o.feathers) ? feathered : other).push([k, m.material.roughness]); }
      return { feathered, other }; });
    check(`a bird's feathers are matte: ${fr.feathered.length} feathered birds' cards at ${Math.min(...fr.feathered.map(x => x[1]))} or more; ${fr.other.map(x => x.join(' ')).join(', ')} unchanged`,
      fr.feathered.length >= 8 && fr.feathered.every(x => x[1] >= .9) && fr.other.every(x => x[1] === .5), fr); }
  // a sleek coat (Session 3058, the jump `animals`: the cow's red read speckled white at 6 to 25 m): the cow's and the horse's fur shells hold one
  // shade, the steps' mean (their shells' light steps at .2 of the full), and a pelt's (the wolf's) keep the full steps
  { const sk = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
      for (const k of ['cow', 'horse', 'ridinghorse', 'wolf']) { const C = K.build(K.genome(k, k + ':check')), m = C.meshes.find(x => /^fur\d/.test(x.name)); if (!m) { out[k] = null; continue; }
        const sh = { vertexShader: '#include <begin_vertex>', fragmentShader: 'vec4 diffuseColor = vec4( diffuse, opacity );', uniforms: {} }; m.material.onBeforeCompile(sh);
        const g = /mix\(vec3\(\.8\), vec3\([^;]*\), ([0-9.]+)\), keep\)/.exec(sh.fragmentShader); out[k] = { k: g ? +g[1] : null, key: m.material.customProgramCacheKey() }; }
      return out; });
    check(`a sleek coat: the cow's and the horses' fur shells at ${sk.cow && sk.cow.k} of the full light steps, the wolf's at ${sk.wolf && sk.wolf.k}, each its own program`,
      sk.cow && sk.cow.k === .2 && sk.horse && sk.horse.k === .2 && sk.ridinghorse && sk.ridinghorse.k === .2 && sk.wolf && sk.wolf.k === 1 && sk.cow.key !== sk.wolf.key, sk); }
  // the tawny owl (Session 3032): not the flier with another beak. Its face is two feather dishes on the head bone facing forward, each
  // eye seated in its own, no fur grown through them, and its hue's roll a third of the others' (a saturated brown turned 18° read red)
  { const ow = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), C = K.build(K.genome('owl', 'owl:check')); C.root.updateMatrixWorld(true);
      const H = C.B.headFrame, head = C.byName.head, discs = [], eyes = []; head.traverse(o => { if (o.name === 'disc') discs.push(o); else if (o.isMesh && o.material.isMeshPhysicalMaterial) eyes.push(o); });
      const out = discs.map(d => { const n = new THREE.Vector3(0, 1, 0).applyQuaternion(d.getWorldQuaternion(new THREE.Quaternion())), o = d.getWorldPosition(new THREE.Vector3()); d.geometry.computeBoundingSphere();
        const R = d.geometry.boundingSphere.radius, e = eyes.map(m => m.getWorldPosition(new THREE.Vector3())).sort((a, b) => a.distanceTo(o) - b.distanceTo(o))[0], rel = e.clone().sub(o), depth = rel.dot(n), off = rel.clone().addScaledVector(n, -depth).length();
        return { face: +(Math.acos(Math.min(1, n.dot(H.dir))) * 180 / Math.PI).toFixed(1), off: +(off / R).toFixed(2), depth: +(depth * 100).toFixed(2), e }; });
      const g = C.meshes[0].geometry, P = g.attributes.position, F = g.attributes.aFur; let n = 0, s = 0;
      for (let v = 0; v < P.count; v++) { const p = new THREE.Vector3(P.getX(v), P.getY(v), P.getZ(v)); if (out.some(d => d.e.distanceTo(p) < .015)) { n++; s += F.getX(v); } }
      let tint = 0; for (let i = 0; i < 40; i++) tint = Math.max(tint, Math.abs(K.genome('owl', 'owl:' + i).tint));
      return { discs: out.map(({ e, ...d }) => d), faceFur: +(s / Math.max(1, n)).toFixed(3), faceN: n, tint }; });
    check(`the owl's face: two feather dishes facing forward (${ow.discs.map(d => d.face).join(', ')}° off the head's way), each eye in its own (${ow.discs.map(d => d.off).join(', ')} of the dish off its axis), no fur through them (${ow.faceFur}, 1 without the face's flesh), its hue's roll held to ${ow.tint}`,
      ow.discs.length === 2 && ow.discs.every(d => d.face < 35 && d.off < .1 && d.depth > -1 && d.depth < 1.5) && ow.faceN > 20 && ow.faceFur < .35 && ow.tint <= .016, ow); }
  // the owl's face flush (Session 3042, the critic of 5 Dec: the dishes "stand forward of the head like a pair of goggles … The dishes need to
  // sit back into the head and meet in the middle"): the two dishes meet on the face's middle line and neither crosses it, neither has a
  // cup wall behind its rim, and at the outer edge a dish stands at most a little ahead of the furred head beside it (the ruff's fur).
  // Read at rest in the body's space: the hide's points with their fur's length out along their normals, the dishes' points in their bones'
  { const of = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), C = K.build(K.genome('owl', 'owl:check')); C.root.updateMatrixWorld(true);
      const H = C.B.headFrame, head = C.byName.head, discs = []; head.traverse(o => { if (o.name === 'disc') discs.push(o); });
      let hide = null; C.root.traverse(o => { if (o.name === 'hide') hide = o; }); const fl = K.PLANS.owl.fur.len, P = hide.geometry.attributes.position, N = hide.geometry.attributes.normal, F = hide.geometry.attributes.aFur;
      const hp = []; for (let v = 0; v < P.count; v++) { const p = new THREE.Vector3().fromBufferAttribute(P, v); hp.push(p.addScaledVector(new THREE.Vector3().fromBufferAttribute(N, v), fl * F.getX(v))); }
      const hb = C.B.by.head.p, mid = [], cross = [], back = [], stand = [];
      for (const d of discs) { d.updateMatrix(); const g = d.geometry, Q = g.attributes.position, pts = []; let ymin = 0; g.computeBoundingSphere(); const R = g.boundingSphere.radius;
        for (let i = 0; i < Q.count; i++) { ymin = Math.min(ymin, Q.getY(i)); pts.push(new THREE.Vector3().fromBufferAttribute(Q, i).applyMatrix4(d.matrix).add(hb)); }
        const sd = Math.sign(pts.reduce((s, p) => s + p.x, 0)), inner = Math.min(...pts.map(p => p.x * sd)); mid.push(+(inner * 1000).toFixed(1)); cross.push(inner < -.0005);
        back.push(+(-ymin / R).toFixed(2));
        const xs = pts.map(p => p.x * sd), xo = Math.max(...xs), outer = pts.filter(p => p.x * sd > xo - .006); let worst = -1;
        for (const p of outer) { const f = p.clone().sub(H.base).dot(H.dir), near = hp.filter(h => Math.abs(h.y - p.y) < .008 && Math.abs(h.x - p.x) < .015 && h.x * sd > 0);
          if (near.length) worst = Math.max(worst, f - Math.max(...near.map(h => h.clone().sub(H.base).dot(H.dir)))); }
        stand.push(+(worst * 100).toFixed(2)); }
      return { mid, cross, back, stand }; });
    check(`the owl's face flush: its dishes meet ${of.mid.join(', ')} mm from the middle line, crossing it: ${of.cross.some(Boolean)}, no cup wall (their backs ${of.back.join(', ')} of their radius), the outer edges ${of.stand.join(', ')} cm ahead of the furred head beside them`,
      of.mid.length === 2 && of.mid.every(m => Math.abs(m) < 1.5) && !of.cross.some(Boolean) && of.back.every(b => b < .3) && of.stand.every(s => s < .6), of); }
  // the greylag goose (Session 3036): its neck carried up standing and stretched out level ahead in flight (the plan's `neckFly`), the head
  // turned back so the bill points on the way; the bill blunt (the beak's `tip`), and the bird 0.6–0.75 m to its crown standing
  { const go = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), C = K.build(K.genome('goose', 'goose:check')), out = {};
      const w = n => C.byName[n].getWorldPosition(new THREE.Vector3()), neck0 = C.B.chains.neck[0];
      for (const gait of ['stand', 'soar']) { C.gait = gait; K.pose(C, .2); C.root.updateMatrixWorld(true);
        const a = w(neck0), h = w('head'), d = h.clone().sub(a), fwd = C.dir.clone().setY(0).normalize(), along = d.dot(fwd), bill = new THREE.Vector3(0, 1, 0);
        let b = null; C.byName.head.traverse(o => { if (o.isMesh && o.geometry.type === 'CylinderGeometry') b = o; });
        if (b) bill.applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()));
        out[gait] = { rise: +(Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180 / Math.PI).toFixed(1), ahead: along > 0, crown: +(h.y - C.root.position.y).toFixed(2), bill: +(Math.asin(Math.max(-1, Math.min(1, bill.y))) * 180 / Math.PI).toFixed(1), tip: b ? +(b.geometry.parameters.radiusTop / b.geometry.parameters.radiusBottom).toFixed(2) : 0 }; }
      return out; });
    check(`the goose's neck: up ${go.stand.rise}° standing (its crown ${go.stand.crown} m), out ${go.soar.rise}° in flight with its head ahead, the bill ${go.soar.bill}° off level aloft, blunt (its end ${go.stand.tip} of its base)`,
      go.stand.rise > 50 && go.soar.rise < 25 && go.soar.ahead && Math.abs(go.soar.bill) < 30 && go.stand.tip > .3 && go.stand.tip < .7 && go.stand.crown > .55 && go.stand.crown < .8, go); }
  // the goose's head (Session 3041, the critic of 5 Dec: "a traffic-cone cylinder stuck into a fur ball"): the forehead runs down into the
  // bill in a tone no fur grows from, so the hide round the bill's root is close to bare and reaches it; the bill a duller orange-pink, its
  // end a pale nail. Read at rest, in the body's own space (the hide's positions and the bones' rest places)
  { const gh = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), C = K.build(K.genome('goose', 'goose:check'));
      let b = null, hide = null; C.byName.head.traverse(o => { if (o.isMesh && o.geometry.type === 'CylinderGeometry') b = o; }); C.root.traverse(o => { if (o.name === 'hide') hide = o; });
      const base = C.B.by.head.p.clone().add(b.position), P = hide.geometry.attributes.position, F = hide.geometry.attributes.aFur, p = new THREE.Vector3();
      let near = 1, n = 0, fur = 0; for (let v = 0; v < P.count; v++) { p.fromBufferAttribute(P, v); const d = p.distanceTo(base); near = Math.min(near, d); if (d < .02) { n++; fur += F.getX(v); } }
      const hsl = {}; b.material.color.getHSL(hsl); const nail = b.children.find(o => o.name === 'nail');
      return { near: +near.toFixed(4), n, fur: +(fur / Math.max(1, n)).toFixed(2), sat: +hsl.s.toFixed(2), hue: Math.round(hsl.h * 360), nail: !!nail, nailAt: nail ? +(nail.position.y / b.geometry.parameters.height).toFixed(2) : 0 }; });
    check(`the goose's bill grows from its face: the hide ${gh.near} m from the bill's root, ${gh.n} hide points within 2 cm of it at fur ${gh.fur}; the bill orange-pink (hue ${gh.hue}°, saturation ${gh.sat}), a pale nail at its end (${gh.nailAt} along)`,
      gh.near < .025 && gh.n > 10 && gh.fur < .5 && gh.sat < .75 && gh.hue > 10 && gh.hue < 35 && gh.nail && gh.nailAt > .85, gh); }
  // the coats (Session 845): the cow pied, the badger's face white with its stripes, read off the vertex colours
  const coats = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    for (const plan of ['cow', 'badger']) { const C = K.build(K.genome(plan, plan + ':check')), col = C.meshes[0].geometry.attributes.color, n = col.count; let pale = 0, dark = 0;
      for (let v = 0; v < n; v++) { const l = .3 * col.getX(v) + .59 * col.getY(v) + .11 * col.getZ(v); if (l > .62) pale++; if (l < .1) dark++; } out[plan] = { n, pale: +(pale / n).toFixed(4), dark: +(dark / n).toFixed(3) }; }
    { const F = K.PLANS.badger.face; delete K.PLANS.badger.face; const col = K.build(K.genome('badger', 'badger:check')).meshes[0].geometry.attributes.color; K.PLANS.badger.face = F; let pale = 0;
      for (let v = 0; v < col.count; v++) if (.3 * col.getX(v) + .59 * col.getY(v) + .11 * col.getZ(v) > .62) pale++; out.badger.paleBare = +(pale / col.count).toFixed(4); }
    return out; });
  check(`the cow is pied (${(coats.cow.pale * 100).toFixed(0)}% of its hide pale)`, coats.cow.pale > .15 && coats.cow.pale < .6, coats.cow);
  check(`the badger's face is white with its stripes (${(coats.badger.pale * 100).toFixed(2)}% of its hide white with the mask, ${(coats.badger.paleBare * 100).toFixed(2)}% without it)`, coats.badger.pale > 3 * coats.badger.paleBare + .003 && coats.badger.pale < .2, coats.badger);
  const gl = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.GATELANDS || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`the Gatelands' fifteen: each a plan, from OG-009 or the common set (${gl.length})`, gl.length === 15 && gl.every(c => c.ok && /OG-0(09|84)/.test(c.src)), gl.filter(c => !c.ok || !/OG-0(09|84)/.test(c.src)));
  const mk = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.MARK || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`the Mark's fifteen: each a plan, from OG-031 (${mk.length})`, mk.length === 15 && mk.every(c => c.ok && /OG-031/.test(c.src)), mk.filter(c => !c.ok || !/OG-031/.test(c.src)));
  const au = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.AURENNE || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`Aurenne's fifteen: each a plan from OG-030 (${au.length})`, au.length === 15 && au.every(c => c.ok && /OG-030/.test(c.src)), au.filter(c => !c.ok || !/OG-030/.test(c.src)));
  // the strange beasts (Session 853): OG-040's fourteen, each a plan from that sheet
  const st = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.STRANGE || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`the strange beasts: fourteen, each a plan from OG-040 (${st.length})`, st.length === 14 && st.every(c => c.ok && /OG-040/.test(c.src)), st.filter(c => !c.ok || !/OG-040/.test(c.src)));
  // the corrupted (Session 919): OG-088's row, each a plan with its school and its familiar, and each a change of shape: its parts
  // differ from its familiar's, not only its palette, and its triangles by more than a tenth
  const cor = await page.evaluate(async () => { const K = await import('./creatures.js'), out = [];
    for (const k of K.CORRUPTED || []) { const P = K.PLANS[k], F = P && K.PLANS[P.from], tri = n => K.build(K.genome(n, n + ':check')).stats.tris;
      out.push({ k, ok: !!P && !!F, src: P?.src || '', school: P?.school, from: P?.from, parts: !!F && JSON.stringify(P.parts) !== JSON.stringify(F.parts), tris: P && tri(k), base: F && tri(P.from) }); } return out; });
  for (const c of cor) check(`${c.k}: a corrupted ${c.from} of ${c.school}, from OG-088; a change of shape (its parts differ from the ${c.from}'s; ${c.tris} triangles against ${c.base})`,
    c.ok && /OG-088/.test(c.src) && ['Tine', 'Uisce', 'Cloch', 'Scáth', 'Solas', 'Gaoth'].includes(c.school) && c.parts && Math.abs(c.tris - c.base) > .1 * c.base, c);
  check(`the corrupted: four schools' animals so far (${cor.map(c => c.k).join(', ')})`, cor.length === 5 && new Set(cor.map(c => c.school)).size === 4, cor.map(c => c.school));
  // the troll (Session 926): the kit's first upright walker with hands. It stands on one leg pair, a man and a half tall, and
  // through a whole stride of its walk its hands swing between its hips and the ground, never into it
  const tr = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    for (const k of K.TROLLS) { const C = K.build(K.genome(k, k + ':check')), P = new C.rig.position.constructor(), hands = C.bones.filter(b => /^arm0[LR]_/.test(b.name)).filter((b, i, a) => !b.children.some(c => a.includes(c)));
      C.gait = 'walk'; let lo = 1e9, hi = -1e9, top = 0, swing = 0;
      for (let i = 0; i < 48; i++) { K.pose(C, i / 48); C.rig.updateMatrixWorld(true); const z = [];
        for (const h of hands) { h.getWorldPosition(P); C.rig.worldToLocal(P); const y = P.y * C.S; lo = Math.min(lo, y); hi = Math.max(hi, y); z.push(P.z * C.S); }
        swing = Math.max(swing, Math.abs(z[0] - z[1])); }
      C.rig.updateMatrixWorld(true); C.byName.head.getWorldPosition(P); C.rig.worldToLocal(P); top = P.y * C.S;
      out[k] = { legs: C.B.legs.length, arms: C.B.arms.length, hands: hands.length, head: +top.toFixed(2), hip: +(C.legH * C.S).toFixed(2), lo: +lo.toFixed(2), hi: +hi.toFixed(2), swing: +swing.toFixed(2), tris: C.stats.tris }; }
    return out; });
  // OG-018's trolls by school (Session 927): one plan recoloured, so the same bones and the same build, a different hide
  const ts = await page.evaluate(async () => { const K = await import('./creatures.js'); return K.TROLLS.map(k => ({ k, school: K.PLANS[k].school || '', from: K.PLANS[k].from || '', src: K.PLANS[k].src })); });
  check(`the trolls by school: ${ts.map(t => t.k + (t.school ? ' (' + t.school + ')' : '')).join(', ')}; Tine, Uisce and Cloch, as canon §9a puts them`, ts.length === 4 && ['Tine', 'Uisce', 'Cloch'].every(sc => ts.some(t => t.school === sc)) && ts.filter(t => t.school).every(t => t.from === 'troll'), ts);
  // the slimes (Session 928): a clear hide, and everything they have swallowed inside it, through a whole stride of the crawl
  const sl = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    for (const k of K.SLIMES) { const C = K.build(K.genome(k, k + ':check')), hide = C.meshes[0]; hide.geometry.computeBoundingBox(); const box = hide.geometry.boundingBox.clone();
      const bits = []; C.rig.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.parent?.isBone) bits.push(o); }); C.gait = 'crawl'; let out_ = 0; const P = new C.rig.position.constructor();
      for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); for (const b of bits) { b.getWorldPosition(P); C.rig.worldToLocal(P); if (!box.containsPoint(P)) out_++; } }
      out[k] = { clear: hide.material.transparent ? +hide.material.opacity.toFixed(2) : 1, bits: bits.length, out: out_, tris: C.stats.tris, school: C.plan.school || '' }; }
    return out; });
  for (const [k, t] of Object.entries(sl)) check(`${k}: a clear body (opacity ${t.clear}) holding ${t.bits} swallowed things, every one inside it through the crawl (${t.out} out)${t.school ? '; ' + t.school + "'s" : ''}`, t.clear < 1 && t.bits >= 8 && t.out === 0, t);
  // the Winged Thing (Session 955, OG-018's Gaoth row): a Gaoth plan on four legs with two feathered wings, which in flight spread wider than half again its length
  const wt = await page.evaluate(async () => { const K = await import('./creatures.js'), C = K.build(K.genome('wingedthing', 'wingedthing:check')), T = await import('three'), span = () => { C.rig.updateMatrixWorld(true); const b = new T.Box3(); for (const m of C.meshes) if (m.name === 'fins') { m.geometry.computeBoundingBox(); } C.rig.traverse(o => { if (o.isBone && /^wing[LR]3$/.test(o.name)) b.expandByPoint(o.getWorldPosition(new T.Vector3())); }); return b.max.x - b.min.x; };
    C.gait = 'stand'; K.pose(C, 0); const folded = span(); C.gait = 'fly'; let open = 0; for (let i = 0; i < 12; i++) { K.pose(C, i / 12); open = Math.max(open, span()); }
    const body = C.len;
    return { school: C.plan.school, legs: C.B.legs.length, wings: C.B.wings.filter(w => w.feathered).length, folded: +folded.toFixed(2), open: +open.toFixed(2), body: +body.toFixed(2) }; });
  check(`wingedthing: Gaoth's griffin, ${wt.legs} legs and ${wt.wings} feathered wings, the wingtips ${wt.folded} m apart folded and up to ${wt.open} m in flight (its body ${wt.body} m long)`, wt.school === 'Gaoth' && wt.legs === 4 && wt.wings === 2 && wt.open > wt.body * 1.5 && wt.folded < wt.open * .6, wt);
  // a folded bird's wing (Session 974): every flight feather on a quill bone of its own, turned at rest to lie back along the body within
  // 25 degrees of its line (the arm alone carried them out to the side), and left as built when the wing is open
  const qu = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), out = {}, q = new T.Quaternion(), qr = new T.Quaternion(), v = new T.Vector3(), back = new T.Vector3(0, 0, -1);
    for (const k of Object.keys(K.PLANS)) { const C0 = K.build(K.genome(k, k + ':check')); if (!C0.B.wings.some(w => w.feathered)) continue;
      const rest = C0.plan.gaits.find(g => !K.GAITS[g].flap), fly = C0.plan.gaits.find(g => K.GAITS[g].flap), ws = C0.B.wings.filter(w => w.feathered);
      // the line is the body's own (Session 3072): straight back, turned K.STOW_BODY of the way to the line from the wing's spine bone to the
      // hindmost, in the rig's frame with the sway taken out; on a level bird within a few degrees of straight back, on the upright owl 30 down
      const lineOf = (C, W) => { const par = C.byName[W.arm[0]].parent, sp0 = C.byName[C.B.spineNames[0]], qp = par.getWorldQuaternion(new T.Quaternion()), qpi = qp.clone().invert();
        const d = sp0.getWorldPosition(new T.Vector3()).sub(par.getWorldPosition(new T.Vector3())).applyQuaternion(qpi); d.x = 0; d.normalize();
        const qs = new T.Quaternion().setFromUnitVectors(back, d).slerp(new T.Quaternion(), 1 - K.STOW_BODY); return back.clone().applyQuaternion(qs).applyQuaternion(qp).applyQuaternion(qr); };
      const worst = (C, stow) => { C.rig.updateMatrixWorld(true); C.rig.getWorldQuaternion(qr).invert(); let a = 0, n = 0, off = 0, eMax = 0, eSum = 0, tilt = 0;
        for (const W of ws) { const line = lineOf(C, W); tilt = Math.max(tilt, line.angleTo(back) * 180 / Math.PI); for (const f of W.quills) { const b = C.byName[f.name]; n++; if (!stow) { off = Math.max(off, b.quaternion.angleTo(new T.Quaternion())); b.quaternion.identity(); b.updateMatrixWorld(true); }
          v.copy(f.d).applyQuaternion(b.getWorldQuaternion(q).premultiply(qr)); a = Math.max(a, v.angleTo(line) * 180 / Math.PI);
          v.copy(f.n).applyQuaternion(q); const e = Math.asin(Math.min(1, Math.abs(v.y))) * 180 / Math.PI; eMax = Math.max(eMax, e); eSum += e; } }
        return { a: +a.toFixed(1), n, off, face: +eMax.toFixed(1), faceMean: +(eSum / n).toFixed(1), tilt: +tilt.toFixed(1) }; };
      const r = {}; if (rest) { C0.gait = rest; K.pose(C0, .2); r.stowed = worst(C0, true); K.pose(C0, .2); r.rigid = worst(C0, false); }
      if (fly) { C0.gait = fly; let off = 0; for (let i = 0; i < 6; i++) { K.pose(C0, i / 6); for (const W of ws) for (const f of W.quills) off = Math.max(off, C0.byName[f.name].quaternion.angleTo(new T.Quaternion())); } r.openOff = +off.toFixed(4); }
      // the primaries' fan at rest (Session 984): the least angle between neighbours' lines, the wing's ragged share
      if (rest) { C0.gait = rest; K.pose(C0, .2); C0.rig.updateMatrixWorld(true); C0.rig.getWorldQuaternion(qr).invert(); let step = 9;
        for (const W of ws) { const ps = W.quills.filter(f => f.kind === 'p').map(f => f.d.clone().applyQuaternion(C0.byName[f.name].getWorldQuaternion(q).premultiply(qr)));
          for (let i = 1; i < ps.length; i++) step = Math.min(step, ps[i].angleTo(ps[i - 1]) * 180 / Math.PI); } r.fan = { step: +step.toFixed(2), ragged: ws[0].ragged };
        // the two folded wings mirror each other: every feather's line and face, the left's against the right's reflected across the body,
        // in the frame of the spine bone they hang from (the body's own roll and sway through the stride are not the wings')
        let mir = 0; const [WL, WR] = ws, qs = C0.byName[WL.arm[0]].parent.getWorldQuaternion(new T.Quaternion()).invert(), rq = f => C0.byName[f.name].getWorldQuaternion(new T.Quaternion()).premultiply(qs);
        if (WR) WL.quills.forEach((f, i) => { const g = WR.quills[i], ql = rq(f), qrr = rq(g);
          for (const key of ['d', 'n']) { const a = f[key].clone().applyQuaternion(ql), b = g[key].clone().applyQuaternion(qrr); b.x = -b.x; mir = Math.max(mir, Math.min(a.angleTo(b), a.angleTo(b.negate())) * 180 / Math.PI); } });
        r.mirror = +mir.toFixed(3); }
      r.quills = ws.reduce((s, W) => s + W.quills.length, 0); r.tris = C0.stats.tris; out[k] = r; }
    return out; });
  for (const [k, r] of Object.entries(qu)) { if (r.stowed) { check(`${k}: its ${r.quills} folded flight feathers lie back along the body, the worst ${r.stowed.a} degrees off its line (${r.rigid.a} on the arm alone)`, r.quills >= 20 && r.stowed.a < 25 && r.stowed.a < r.rigid.a, r);
      // and rolled to lean down over the flank (Session 983): each card's face tipped no more than 62 degrees up from facing straight out,
      // so the folded wing shows its face from the side; flat on the back, as before the roll, the faces were tipped near 90
      // on an upright bird the line turns down its back (Session 3072: the owl's, stowed straight back, stood out behind it as a shelf of
      // slats, "a ladder of light cards"); a level bird's stays within a few degrees of straight back
      if (k === 'owl') check(`owl: upright, its folded feathers lie down its back, the line ${r.stowed.tilt} degrees under straight back`, r.stowed.tilt > 20 && r.stowed.tilt < 45, r.stowed);
      else if (['goose', 'raven', 'craghawk', 'gull'].includes(k)) check(`${k}: level, its folded feathers' line within ${r.stowed.tilt} degrees of straight back`, r.stowed.tilt < 8, r.stowed);
      check(`${k}: its folded feathers lean down over the flank, faces tipped at most ${r.stowed.face} degrees from facing out (${r.stowed.faceMean} on average)`, r.stowed.face < 62 && r.stowed.faceMean < 50, r.stowed); }
    if (r.mirror !== undefined) check(`${k}: its two folded wings mirror each other, every feather within ${r.mirror} degrees`, r.mirror < .5, r.mirror);
    if (r.fan) check(r.fan.ragged ? `${k}: its few primaries stand apart when folded, at least ${r.fan.step} degrees between neighbours` : `${k}: its folded primaries stack close (${r.fan.step} degrees between neighbours at least)`, r.fan.ragged ? r.fan.step >= 2.4 : r.fan.step < 2.4, r.fan);
    if (r.openOff !== undefined) check(`${k}: its feathers open as built in flight (turned at most ${r.openOff} rad)`, r.openOff < 1e-6, r); }
  // a folded wing against the flank (Session 3047, the critic of 5 Dec: from the front the owl's folded wings "stand off the body like arms
  // held out"): at rest, no point of a folded wing (its flesh and its feathers) stands further out than one and a half times the body's own
  // half-width (the trunk's flesh and fur, without the head, the neck, the legs or the tail). On main the owl's reached 2.4 times, the raven's 3
  { const fw = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), out = {}, v = new T.Vector3();
      for (const k of Object.keys(K.PLANS)) { const C = K.build(K.genome(k, k + ':check')); if (!C.B.wings.some(w => w.feathered)) continue; const rest = C.plan.gaits.find(g => !K.GAITS[g].flap); if (!rest) continue;
        C.gait = rest; K.pose(C, .2); C.root.updateMatrixWorld(true); const inv = C.rig.matrixWorld.clone().invert(); let body = 0, wing = 0;
        for (const m of C.meshes) { if (!['hide', 'fins', 'fur0'].includes(m.name)) continue; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
          for (let i = 0; i < g.attributes.position.count; i++) { let bi = si.getX(i), bw = sw.getX(i); for (const c of ['Y', 'Z', 'W']) if (sw['get' + c](i) > bw) { bw = sw['get' + c](i); bi = si['get' + c](i); }
            const nm = m.skeleton.bones[bi].name; if (/leg|foot|toe|tail|neck|head|jaw|beak|crest|ear/i.test(nm)) continue; m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
            if (nm.startsWith('wing')) wing = Math.max(wing, Math.abs(v.x)); else body = Math.max(body, Math.abs(v.x)); } }
        out[k] = { gait: rest, body: +body.toFixed(3), wing: +wing.toFixed(3), k: +(wing / body).toFixed(2) }; }
      return out; });
    for (const [k, r] of Object.entries(fw)) check(`${k}: its folded wings lie against its flank (${r.gait}): out ${r.wing} m at most beside a body ${r.body} m wide each side, ${r.k} of it`, r.k < 1.5, r); }
  // the gargoyles (Session 956, OG-018's Cloch and Gaoth rows): stone wings folded close down the back at rest (`wingRest`), every wing bone
  // behind the shoulder and inside a width less than its body's length, and spread wide when it flies
  const ga = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), out = {};
    for (const k of K.GARGOYLES) { const C = K.build(K.genome(k, k + ':check')), pts = () => { C.rig.updateMatrixWorld(true); const b = new T.Box3(); C.rig.traverse(o => { if (o.isBone && /^wing/.test(o.name)) b.expandByPoint(o.getWorldPosition(new T.Vector3())); }); return b; };
      C.gait = 'stand'; K.pose(C, 0); const rest = pts(), sh = C.byName.wingL0.getWorldPosition(new T.Vector3()), crown = C.byName.head.getWorldPosition(new T.Vector3()).y; C.gait = 'fly'; let open = 0; for (let i = 0; i < 12; i++) { K.pose(C, i / 12); const b = pts(); open = Math.max(open, b.max.x - b.min.x); }
      out[k] = { school: C.plan.school, wings: C.B.wings.length, rest: +(rest.max.x - rest.min.x).toFixed(2), top: +rest.max.y.toFixed(2), crown: +crown.toFixed(2), open: +open.toFixed(2), len: +C.len.toFixed(2), behind: +(sh.z - rest.max.z).toFixed(2), tris: C.stats.tris }; }
    return out; });
  for (const [k, t] of Object.entries(ga)) check(`${k}: a gargoyle of ${t.school}, its ${t.wings} stone wings folded ${t.rest} m across at rest (its body ${t.len} m long), behind its shoulders, and ${t.open} m in flight`, t.wings === 2 && t.rest < t.len && t.behind >= -.05 && t.open > t.rest * 2, t);
  // the Frost Thing's two options (Session 958, DECISION): both Uisce plans of clear ice with shards on them
  const fr = await page.evaluate(async () => { const K = await import('./creatures.js'); return K.FROST.map(k => { const C = K.build(K.genome(k, k + ':check')), h = C.meshes[0].material; let shards = 0; C.rig.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position.count >= 30 && o.material.flatShading) shards++; });
    return { k, school: C.plan.school, clear: h.transparent ? +h.opacity.toFixed(2) : 1, shards, tris: C.stats.tris }; }); });
  for (const t of fr) check(`${t.k}: a Frost Thing of Uisce in clear ice (opacity ${t.clear}) with ${t.shards} clusters of shards`, t.school === 'Uisce' && t.clear < 1 && t.shards >= 5, t);
  // the mist rises in the body's up, not the head's (Session 975): with the stag's neck nodding hard (1.2 rad), every phase's puffs still
  // leave their tines up and back within 10 degrees of the plan's rise and drift, where the head's own frame would tip them over
  const mu = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), C = K.build(K.genome('shadowstag', 'shadowstag:check')), m = C.mist, P = m.geometry.attributes.position, o = m.userData.o;
    C.plan = { ...C.plan, neckNod: 1.2 }; const want = new T.Vector3(0, o.rise, -o.drift).normalize(), qr = new T.Quaternion(), qm = new T.Quaternion(), qh = new T.Quaternion(); let worst = 0, tilt = 0;
    for (let i = 0; i < 12; i++) { K.pose(C, i / 12); C.rig.updateMatrixWorld(true); C.rig.getWorldQuaternion(qr).invert(); m.getWorldQuaternion(qm).premultiply(qr); C.byName.head.getWorldQuaternion(qh).premultiply(qr);
      tilt = Math.max(tilt, new T.Vector3(0, 1, 0).applyQuaternion(qh).angleTo(new T.Vector3(0, 1, 0)));
      const d = new T.Vector3(); m.userData.q.forEach((u, k) => d.add(new T.Vector3(P.getX(k), P.getY(k), P.getZ(k)).sub(u.t).applyQuaternion(qm)));
      worst = Math.max(worst, d.angleTo(want)); }
    return { worst: +(worst * 180 / Math.PI).toFixed(1), tilt: +(tilt * 180 / Math.PI).toFixed(1) }; });
  check(`shadowstag: its mist rises in the body's up, the puffs within ${mu.worst} degrees of up and back with the head tipped up to ${mu.tilt} degrees`, mu.worst < 10 && mu.tilt > 30, mu);
  // the stag of shadows' mist (Session 969, OG-088): puffs from every tine's tip, no shadow, rising through the stride and the same at the same phase
  const sm = await page.evaluate(async () => { const K = await import('./creatures.js'), C = K.build(K.genome('shadowstag', 'shadowstag:check')), m = C.mist, P = m.geometry.attributes.position, A = m.geometry.attributes.aAlpha;
    const snap = ph => { K.pose(C, ph); return Array.from(P.array); }, a = snap(.1), b = snap(.35), a2 = snap(.1); let moved = 0, same = 0, up = 0; for (let i = 0; i < a.length; i++) { moved = Math.max(moved, Math.abs(a[i] - b[i])); same = Math.max(same, Math.abs(a[i] - a2[i])); }
    const tips = m.userData.q.length / (m.userData.o.per); let amax = 0; for (let i = 0; i < A.count; i++) amax = Math.max(amax, A.getX(i));
    return { puffs: P.count, tips, onHead: m.parent === C.byName.head, shadow: m.castShadow, moved: +moved.toFixed(3), same, amax: +amax.toFixed(2), others: Object.keys(K.PLANS).filter(k => k !== 'shadowstag' && k !== 'spiritstag' && K.PLANS[k].parts.some(([, o]) => o.antlers?.mist)).length }; });
  check(`shadowstag: its antlers breathe a mist, ${sm.puffs} puffs from ${sm.tips} tines on the head bone, no shadow, moving ${sm.moved} m through the stride and the same at the same phase`,
    sm.onHead && !sm.shadow && sm.tips >= 10 && sm.moved > .05 && sm.same === 0 && sm.amax > 0 && sm.amax <= .2 && sm.others === 0, sm);
  // the griffin's hooked talons (Session 970): each forefoot claw bows off the line from its root to its tip (an arch), and its tip reaches
  // no lower than a straight claw's would
  const tl = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), C = K.build(K.genome('wingedthing', 'wingedthing:check')), out = [];
    for (const L of C.B.legs) { const foot = L.bones[L.bones.length - 1]; for (const m of foot.children) { if (!m.isMesh || m.geometry.type !== 'ConeGeometry') continue; const P = m.geometry.attributes.position, h = m.geometry.parameters.height, r = m.geometry.parameters.radius;
      let tip = null, tipY = 1e9; const v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (!tip || v.lengthSq() > tip.lengthSq()) tip = v.clone(); }
      const u = tip.clone().normalize(); let bow = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); bow = Math.max(bow, v.clone().sub(u.clone().multiplyScalar(v.dot(u))).length() - r); }
      out.push({ fore: L.at > 0, bow: +(bow / h).toFixed(2), reach: +(tip.length() / h).toFixed(2) }); } }
    return out; });
  const tf = tl.filter(t => t.fore);
  check(`wingedthing: ${tf.length} hooked talons on its forefeet, each bowed ${Math.min(...tf.map(t => t.bow))} to ${Math.max(...tf.map(t => t.bow))} of its length, its tip where a straight claw's is`, tf.length === 8 && tf.every(t => t.bow > .1 && Math.abs(t.reach - 1) < .02), tl);
  // the frozen man's face (Session 968, Michael's B): the skeleton's skull inside his head, the ice thinned over the face's front only, and
  // the skull wholly under the hide (no crown through the top of his head)
  const ff = await page.evaluate(async () => { const K = await import('./creatures.js'), C = K.build(K.genome('frostfolk', 'frostfolk:check')), h = C.meshes[0], a = h.geometry.attributes.aAlpha, P = h.geometry.attributes.position;
    C.rig.updateMatrixWorld(true); let sk = null; const T = await import('three'), box = new T.Box3();
    C.rig.traverse(o => { if (o.name === 'skull') { box.expandByObject(o); sk = true; } }); h.updateMatrixWorld(true);
    let lo = 1, thin = 0, over = -9; const v = new T.Vector3(); for (let i = 0; i < P.count; i++) { if (a) { lo = Math.min(lo, a.getX(i)); if (a.getX(i) < .9) thin++; }
      v.fromBufferAttribute(P, i).applyMatrix4(h.matrixWorld); if (v.x > box.min.x && v.x < box.max.x && v.z > box.min.z && v.z < box.max.z) over = Math.max(over, v.y); }
    return { skull: !!sk, tris: C.B.skull?.tris, face: a ? +(lo * C.plan.clear).toFixed(2) : null, thinShare: a ? +(thin / P.count).toFixed(3) : null, skullTop: +box.max.y.toFixed(3), hideTop: +over.toFixed(3) }; });
  check(`frostfolk: the skeleton's skull under the ice (${ff.tris} triangles), the face's ice at ${ff.face} over ${(ff.thinShare * 100).toFixed(1)}% of the hide, the skull's top ${ff.skullTop} under the hide's ${ff.hideTop}`,
    ff.skull && ff.face !== null && ff.face < .5 && ff.thinShare > .005 && ff.thinShare < .08 && ff.skullTop < ff.hideTop, ff);
  // skin wings let light through (Session 959): every opaque membrane wing gives back a share of its colour, no feathered or clear one does
  const wlt = await page.evaluate(async () => { const K = await import('./creatures.js'), out = { lit: [], plain: [] };
    for (const k of Object.keys(K.PLANS)) { const P = K.PLANS[k]; if (!(P.parts || []).some(([n]) => n === 'wings')) continue; const C = K.build(K.genome(k, k + ':wl'));
      for (const m of C.meshes) if (m.name === 'wing') { const membrane = !C.B.wings[0].feathered && !(P.wingOpacity < 1); (membrane === Object.hasOwn(m.material, 'onBeforeCompile') ? out.lit : out.plain).push(k + (membrane ? '' : ' (feathered or clear)') + (membrane === Object.hasOwn(m.material, 'onBeforeCompile') ? '' : ' WRONG')); } }
    return out; });
  check(`skin wings let light through: ${[...new Set(wlt.lit)].length} winged plans right, none wrong`, wlt.plain.length === 0 && wlt.lit.length > 0, { wrong: [...new Set(wlt.plain)], right: [...new Set(wlt.lit)] });
  // the griffin's talons (Session 960): an eagle's foot on each foreleg, three claws forward and a hind toe, a cat's three on each hind foot
  const tal = await page.evaluate(async () => { const K = await import('./creatures.js'), C = K.build(K.genome('wingedthing', 'wingedthing:check')), n = {};
    for (const L of C.B.legs) { const b = L.bones[L.bones.length - 1]; n[L.bones[0].name] = b.children.filter(o => o.isMesh).length; } return n; });
  const tv = Object.entries(tal), fore = tv.filter(([k]) => /^leg0/.test(k)).map(([, v]) => v), hind = tv.filter(([k]) => !/^leg0/.test(k)).map(([, v]) => v);
  check(`wingedthing: an eagle's talons on its forelegs (${fore.join(', ')} claws) and a cat's on its hind feet (${hind.join(', ')})`, fore.length === 2 && fore.every(v => v === 4) && hind.every(v => v === 3), tal);
  // the slimes' holes (Session 954, OG-041: "with holes through it"): a line down each hole's axis meets no hide, at rest or through a whole
  // crawl stride (each axis carried by its spine bone), while the same line moved two of the hole's radii toward the spine meets the body
  const ho = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), out = {};
    for (const k of K.SLIMES) { const C = K.build(K.genome(k, k + ':check')), hide = C.meshes[0], side = hide.material.side; hide.material.side = T.DoubleSide; C.gait = 'crawl'; K.pose(C, 0); C.rig.updateMatrixWorld(true);
      const H = (C.B.holes || []).map(h => { const M = C.byName[h.bone].matrixWorld.clone().invert(), w = p => C.rig.localToWorld(p.clone()); return { r: h.ra, c: w(h.c).applyMatrix4(M), e: w(h.c.clone().add(h.d)).applyMatrix4(M), up: w(h.c.clone().add(new T.Vector3(0, h.ra * 2.2 * (h.up > .4 ? -1 : 1), 0))).applyMatrix4(M), bone: C.byName[h.bone] }; });
      const rc = new T.Raycaster(); let through = 0, lines = 0, body = 0;
      for (let i = 0; i <= 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true);
        for (const h of H) { const c = h.c.clone().applyMatrix4(h.bone.matrixWorld), d = h.e.clone().applyMatrix4(h.bone.matrixWorld).sub(c).normalize(), u = h.up.clone().applyMatrix4(h.bone.matrixWorld);
          rc.set(c.clone().addScaledVector(d, -3), d); rc.far = 6; lines++; if (!rc.intersectObject(hide).length) through++;
          rc.set(u.clone().addScaledVector(d, -3), d); if (rc.intersectObject(hide).length) { body++; h.n = (h.n || 0) + 1; } } }
      hide.material.side = side; out[k] = { holes: H.length, lines, through, body, each: H.map(h => h.n || 0), tris: C.stats.tris }; }
    return out; });
  for (const [k, t] of Object.entries(ho)) check(`${k}: ${t.holes} holes clean through it, at rest and through the crawl (${t.through} of ${t.lines} lines clear, ${t.body} of ${t.lines} lines beside them in the body)`, t.holes >= 3 && t.through === t.lines && t.body === t.lines, t);
  for (const [k, t] of Object.entries(tr)) {
    check(`${k}: an upright biped with two arms (${t.legs} legs, ${t.arms} arms), its head ${t.head} m up`, t.legs === 2 && t.arms === 2 && t.hands === 2 && t.head > 2 && t.head < 3.4, t);
    check(`${k}: through its walk the hands swing between the hips and the ground (${t.lo} to ${t.hi} m, the hips at ${t.hip} m; ${t.swing} m apart at most)`, t.lo > .1 && t.hi < t.hip && t.swing > .15, t); }
  // the giant spider (Session 929, OG-041): thorns up every leg segment past the hip, and a clutch of egg sacs under the abdomen's tip
  // that hang clear of the ground and below the abdomen's line through a whole stride of every gait
  const sp = await page.evaluate(async () => { const K = await import('./creatures.js'), C = K.build(K.genome('spider', 'spider:check')), P = new C.rig.position.constructor(), Box = new (await import('three')).Box3();
    const thorns = [], eggs = []; C.rig.traverse(o => { if (o.name === 'thorns') thorns.push(o); if (o.name === 'eggs') eggs.push(o); });
    const segs = C.B.legs.reduce((n, L) => n + L.J.length - 2, 0), tailEnd = C.byName[C.B.tailBone]; let low = 1e9, above = 0, n = 0;
    for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); tailEnd.getWorldPosition(P); const ty = P.y;
      for (const e of eggs) { Box.setFromObject(e); low = Math.min(low, Box.min.y); n++; if ((Box.min.y + Box.max.y) / 2 > ty) above++; } } }
    const tt = thorns.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0), et = eggs.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0);
    return { thorns: C.B.thorns, thornTris: tt, eggTris: et, meshes: thorns.length, segs, sacs: C.B.eggs, eggMeshes: eggs.length, low: +low.toFixed(3), above, n, tris: C.stats.tris }; });
  check(`spider: thorns on every leg segment past the hip (${sp.thorns} thorns on ${sp.meshes} of ${sp.segs} segments)`, sp.meshes === sp.segs && sp.thorns >= 3 * sp.segs, sp);
  check(`spider: ${sp.sacs} egg sacs under its abdomen, clear of the ground (lowest ${sp.low} m) and below the abdomen's tip through every gait (${sp.above} of ${sp.n} above)`, sp.sacs >= 5 && sp.eggMeshes >= 1 && sp.low > .03 && sp.above === 0, sp);
  // the goblin (Session 933, OG-041): the troll's frame at half its height, and the kit's first gear: a spear in the right fist and a
  // hide shield on the left forearm, which swing with the arms and never touch the ground or pass into the body through any gait
  const gb = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.GOBLINS) { const C = K.build(K.genome(k, k + ':check')), P = new T.Vector3(), box = new T.Box3(), items = {}; C.rig.traverse(o => { if (o.name === 'spear' || o.name === 'shield') items[o.name] = o; });
      const hip = C.legH * C.S; let low = 1e9, top = 0, head = 0, sep = 1e9;
      // the harness (Session 944): each strap point against the skin point it was laid on, rest and posed
      const hide = C.meshes.find(m => m.name === 'hide'), fins = C.meshes.find(m => m.name === 'fins'), HL = C.B.harness?.laid || [], hv = new T.Vector3(), fv = new T.Vector3();
      const gap = () => HL.map(q => { hide.getVertexPosition(q.src, hv); fins.getVertexPosition(q.v, fv); return hv.distanceTo(fv); }), rest0 = HL.length && fins ? gap() : []; let rMin = 9, rMax = 0;
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true);
        if (rest0.length) gap().forEach((d, j) => { const r = d / rest0[j]; rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); });
        for (const o of Object.values(items)) { box.setFromObject(o); C.rig.localToWorld(P.set(0, 0, 0)); low = Math.min(low, box.min.y - C.root.position.y); }
        box.setFromObject(items.spear); top = Math.max(top, box.max.y - C.root.position.y); C.byName.head.getWorldPosition(P); head = Math.max(head, P.y - C.root.position.y);
        const sh = new T.Vector3(); items.shield.getWorldPosition(sh); const hp = new T.Vector3(); C.byName.spine0.getWorldPosition(hp); sep = Math.min(sep, Math.hypot(sh.x - hp.x, sh.z - hp.z)); } }
      out[k] = { gear: C.B.gear, head: +head.toFixed(2), hip: +hip.toFixed(2), low: +low.toFixed(3), top: +top.toFixed(2), sep: +sep.toFixed(2), legs: C.B.legs.length, arms: C.B.arms.length, tris: C.stats.tris, harness: C.B.harness && { straps: C.B.harness.straps, miss: C.B.harness.miss, pts: HL.length, rMin: +rMin.toFixed(2), rMax: +rMax.toFixed(2) } }; }
    return out; });
  // the cave troll's lashed-on armour (Session 945): straps laid on its skin, as the goblin's harness; the trolls built from it keep bare hides
  const ta = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of ['troll', 'stonetroll', 'tinetroll', 'uiscetroll']) { const C = K.build(K.genome(k, k + ':check')), hide = C.meshes.find(m => m.name === 'hide'), fins = C.meshes.find(m => m.name === 'fins'), HL = C.B.harness?.laid || [], hv = new T.Vector3(), fv = new T.Vector3();
      const gap = () => HL.map(q => { hide.getVertexPosition(q.src, hv); fins.getVertexPosition(q.v, fv); return hv.distanceTo(fv); }), rest0 = HL.length ? gap() : []; let rMin = 9, rMax = 0;
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); if (rest0.length) gap().forEach((d, j) => { const r = d / rest0[j]; rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); }); } }
      out[k] = C.B.harness ? { straps: C.B.harness.straps, miss: C.B.harness.miss, pts: HL.length, rMin: +rMin.toFixed(2), rMax: +rMax.toFixed(2) } : null; }
    return out; });
  check(`troll: lashed-on armour (OG-041): ${ta.troll?.straps} plates and lashings laid on its grown skin at ${ta.troll?.pts} points (${ta.troll?.miss} missed), each staying with the skin under it through every gait (its gap ${ta.troll?.rMin} to ${ta.troll?.rMax} of its rest)`, ta.troll && ta.troll.straps === 6 && ta.troll.miss === 0 && ta.troll.pts > 80 && ta.troll.rMin > .6 && ta.troll.rMax < 1.6, ta.troll);
  check('the trolls built from it (stone, Tine, Uisce) keep their bare hides', !ta.stonetroll && !ta.tinetroll && !ta.uiscetroll, ta);
  // the cave troll's maul (Session 1378, the game's troll's, S208): in its right fist through every gait, its head up out of the ground
  const tm = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), C = K.build(K.genome('troll', 'troll:check')), box = new T.Box3(), P = new T.Vector3(), Q = new T.Vector3();
    let m = null; C.rig.traverse(o => { if (o.name === 'maul') m = o; }); if (!m) return { gear: C.B.gear || [] }; let low = 1e9, grip = 0;
    for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); box.setFromObject(m); low = Math.min(low, box.min.y - C.root.position.y);
      C.byName.arm0R_2.getWorldPosition(P); C.byName.arm0R_3.getWorldPosition(Q); P.lerp(Q, .7); const a = m.localToWorld(new T.Vector3(0, 0, 0)), b = m.localToWorld(new T.Vector3(0, 1.05, 0)), l = new T.Line3(a, b), c = new T.Vector3(); l.closestPointToPoint(P, true, c); grip = Math.max(grip, c.distanceTo(P)); } }
    let tris = 0; m.traverse(o => { if (o.isMesh) tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; });
    const bare = ['stonetroll', 'tinetroll', 'uiscetroll'].filter(k => (K.build(K.genome(k, k + ':check')).B.gear || []).length);
    return { gear: C.B.gear, low: +low.toFixed(3), grip: +grip.toFixed(3), tris, bare }; });
  check(`troll: a maul in its right fist (${tm.tris} triangles), the haft through the fist (${tm.grip} m off it) and clear of the ground (lowest ${tm.low} m) through every gait; the trolls built from it hold nothing`, (tm.gear || []).join() === 'maul' && tm.grip < .01 && tm.low > .05 && tm.bare.length === 0, tm);
  for (const [k, t] of Object.entries(gb)) {
    check(`${k}: a scrap-leather harness (OG-041): ${t.harness?.straps} straps laid on the grown skin at ${t.harness?.pts} points (${t.harness?.miss} missed), each staying with the skin under it through every gait (its gap ${t.harness?.rMin} to ${t.harness?.rMax} of its rest)`, t.harness && t.harness.straps === 3 && t.harness.miss === 0 && t.harness.pts > 60 && t.harness.rMin > .6 && t.harness.rMax < 1.6, t.harness);
    check(`${k}: a crouched biped about a goblin's height (head ${t.head} m up; ${t.legs} legs, ${t.arms} arms)`, t.legs === 2 && t.arms === 2 && t.head > .8 && t.head < 1.4, t);
    check(`${k}: carries ${t.gear.join(' and ')}, clear of the ground through every gait (lowest ${t.low} m), the spear's point above its head (${t.top} m), the shield off its hip (${t.sep} m)`, t.gear.includes('spear') && t.gear.includes('shield') && t.low > .02 && t.top > t.head + .3 && t.sep > .2, t); }
  // the skeleton (Session 934, OG-041): the kit's first bare body, its capsules drawn as bones, with ribs and a pelvis; it stands a man's
  // height, and its sword and shield stay clear of the ground through every gait
  const sk = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.SKELETONS) { const C = K.build(K.genome(k, k + ':check')), P = new T.Vector3(), box = new T.Box3(), items = []; C.rig.traverse(o => { if (o.name === 'sword' || o.name === 'shield') items.push(o); });
      const flesh = K.build(K.genome('troll', 'troll:check')).stats.tris; let low = 1e9, head = 0;
      // the rags (Session 943): on the dry skeleton the sheets are its rags alone; how low they hang and how far any edge stretches as the thighs swing
      const fins = C.meshes.find(m => m.name === 'fins'), rest = fins && !C.plan.school ? fins.geometry.attributes.position : null, ix = rest && fins.geometry.index.array; let ragLow = 1e9, stretch = 0; const va = new T.Vector3(), vb = new T.Vector3();
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true);
        if (rest) { for (let v = 0; v < rest.count; v++) { fins.getVertexPosition(v, va); va.applyMatrix4(fins.matrixWorld); ragLow = Math.min(ragLow, va.y - C.root.position.y); }
          for (let t = 0; t < ix.length; t += 3) for (const [a, b] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]]]) { fins.getVertexPosition(a, va); fins.getVertexPosition(b, vb); const L0 = Math.hypot(rest.getX(a) - rest.getX(b), rest.getY(a) - rest.getY(b), rest.getZ(a) - rest.getZ(b)); if (L0 > .005) stretch = Math.max(stretch, va.distanceTo(vb) / L0); } }
        for (const o of items) { box.setFromObject(o); low = Math.min(low, box.min.y - C.root.position.y); } C.byName.head.getWorldPosition(P); head = Math.max(head, P.y - C.root.position.y); } }
      out[k] = { school: C.plan.school || '', from: C.plan.from || '', weed: C.meshes.some(m => m.name === 'fins'), bare: !!C.plan.bare, tris: C.stats.tris, troll: flesh, ribs: C.B.ribs, gear: C.B.gear, low: +low.toFixed(3), head: +head.toFixed(2), skull: C.B.skull || null, rags: C.B.rags || null, ragLow: rest ? +ragLow.toFixed(3) : null, stretch: +stretch.toFixed(2), skullMeshes: C.rig.children.length >= 0 && (() => { let n = 0; C.rig.traverse(o => { if (o.name === 'skull') n++; }); return n; })(), lit: (() => { let n = 0; C.rig.traverse(o => { if (o.isMesh && o.material?.clearcoat === 1) n++; }); return n; })() }; }
    return out; });
  for (const [k, t] of Object.entries(sk)) {
    check(`${k}: a bare body, bones and not a hide (${t.tris} triangles against the troll's ${t.troll}), ${t.ribs} ribs, its skull ${t.head} m up`, t.bare && t.tris < t.troll && t.ribs >= 10 && t.head > 1.4 && t.head < 1.85, t);
    check(`${k}: a modelled skull (Session 942): cranium, brow, cheekbones, face and sockets on the head bone and a mandible on the jaw (${t.skullMeshes} pieces, ${t.skull?.tris} triangles), ${t.skull?.teeth} teeth, its crown ${t.skull?.top} m over the neck`, t.skull && t.skullMeshes === 5 && t.skull.teeth === 20 && t.skull.tris > 2000 && t.skull.tris < 12000 && t.skull.top > .11 && t.skull.top < .17, t.skull);
    if (!t.school) check(`${k}: rags at the hips (OG-041): ${t.rags?.strips} torn strips on a cord, clear of the knees through every gait (lowest ${t.ragLow} m), no edge stretched past ${t.stretch} times its length as the thighs swing`, t.rags && t.rags.strips >= 6 && t.ragLow > .35 && t.stretch < 1.4, { rags: t.rags, ragLow: t.ragLow, stretch: t.stretch });
    check(`${k}: ${t.school ? 'its sockets lit (' + t.lit + ' eyes)' : 'its sockets empty and dark'}`, t.school ? t.lit === 2 : t.lit === 0, { lit: t.lit });
    if (t.school) check(`${k}: the ${t.from} of ${t.school}, weed-hung (OG-018)`, t.from === 'skeleton' && t.school === 'Uisce' && t.weed, t);
    check(`${k}: carries ${(t.gear || []).join(' and ')}, clear of the ground through every gait (lowest ${t.low} m)`, (t.gear || []).includes('sword') && t.gear.includes('shield') && t.low > .02, t); }
  // a failing gate's foes (Sessions 1168, 1169, 1174, 1176, 1178; OG-073, backlog L4): each the steady plan it grows from, with more limbs, its stone or bone
  // cracked and only the cracks lit in its school's colour. The extra hands swing on their own beat, held out from the body and off the
  // ground through every gait. Solas's skeleton: two more pairs of arms, bone spurs on its vertebrae, more ribs, its sword and shield still
  // in the first pair's hands. Gaoth's gargoyle: wings half again the Cloch gargoyle's, and a second pair of clawed arms. Uisce's slime has no limbs:
  // its "more" is three crests risen off its back, each rolling on its own beat, and more of the drowned in the jelly. Cloch's golem is
  // doubled: two heads and two pairs of arms on one rig
  const fl = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.FAILING || []) { const C = K.build(K.genome(k, k + ':check')), base = K.build(K.genome(C.plan.from, C.plan.from + ':check')), P = new T.Vector3(), inv = new T.Matrix4();
      const gl = C.meshes[0].geometry.attributes.aGlow, g0 = base.meshes[0].geometry.attributes.aGlow; let lit = 0, lit0 = 0; for (let v = 0; v < gl.count; v++) if (gl.getX(v) > .5) lit++; for (let v = 0; v < g0.count; v++) if (g0.getX(v) > .5) lit0++;
      const pairs0 = base.B.arms.length / 2, hands = C.B.arms.filter(A => +A.names[0][3] >= pairs0).map(A => A.names[3]); let low = 1e9, inX = 1e9; const items = [], box = new T.Box3(); C.rig.traverse(o => { if (o.name === 'sword' || o.name === 'shield') items.push(o); });
      let gearLow = 1e9; const beat = {}, first = C.B.arms.find(A => A.names[0].startsWith('arm0L'))?.names[3];
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert();
        for (const h of [...hands, first]) { if (!h) continue; C.byName[h].getWorldPosition(P).applyMatrix4(inv); if (h !== first) { low = Math.min(low, P.y); inX = Math.min(inX, Math.abs(P.x)); } if (gait === C.plan.gaits[0]) (beat[h] = beat[h] || []).push(P.z); }
        for (const o of items) { box.setFromObject(o); gearLow = Math.min(gearLow, box.min.y - C.root.position.y); } } }
      // each extra hand's fore-and-aft swing in its first gait (the walk, or a wraith's hover), and whether each extra pair swings out of step with the pair before it
      const sw = Object.fromEntries(hands.map(h => [h, +(Math.max(...beat[h]) - Math.min(...beat[h])).toFixed(3)])), peak = h => beat[h].indexOf(Math.max(...beat[h]));
      const lefts = [first, ...hands.filter(h => h.startsWith('arm') && h[4] === 'L')].filter(Boolean), offBeat = lefts.length > 1 && lefts.every((h, i) => !i || peak(h) !== peak(lefts[i - 1]));
      const spineO = C.plan.parts.find(([q]) => q === 'spine')[1], ribs = C.plan.parts.find(([q]) => q === 'ribs')?.[1], body = ribs ? ribs.w : Math.max(...spineO.r) * spineO.s[0];
      const span = pl => pl.parts.find(([q]) => q === 'wings')?.[1].span || 0;
      let spurs = 0; C.rig.traverse(o => { if (o.name === 'spur') spurs++; });
      // a jelly's crests (Session 1174): each tip's height over the steady body's top at rest, and its roll fore and aft in the crawl
      const crests = C.B.crests || [], top0 = (() => { const p = base.meshes[0].geometry.attributes.position; let m = -1e9; for (let v = 0; v < p.count; v++) m = Math.max(m, p.getY(v)); return m; })();
      const roll = {}; if (crests.length) { C.gait = C.plan.gaits[0]; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert();
        crests.forEach((Cr, q) => { C.byName[Cr.names[Cr.names.length - 1]].getWorldPosition(P).applyMatrix4(inv); (roll[q] = roll[q] || []).push(P.z); }); } }
      const crestUp = crests.map(Cr => +(Cr.tip.y - top0).toFixed(3)), crestRoll = Object.values(roll).map(z => +(Math.max(...z) - Math.min(...z)).toFixed(3)), crestPeaks = Object.values(roll).map(z => z.indexOf(Math.max(...z)));
      // a second pair of wings (Session 1191): how many pairs against the steady one's, how wide every wing bone spreads folded (stand) and
      // in flight, and the frame of each pair's left wrist's highest point in the fly, so the pairs beat out of step
      const pairsOf = X => new Set(X.B.wings.map(w => w.pair || 0)).size, wingW = (re = /^wing/) => { C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert(); let a = 1e9, b = -1e9; C.rig.traverse(o => { if (o.isBone && re.test(o.name)) { o.getWorldPosition(P).applyMatrix4(inv); a = Math.min(a, P.x); b = Math.max(b, P.x); } }); return b - a; };
      let wings = null; if (C.B.wings.length && !C.B.wings[0].feathered && C.plan.gaits.includes('fly') && C.plan.gaits.includes('stand')) { C.gait = 'stand'; K.pose(C, 0); const rest = wingW(), rest1 = wingW(/^wing[LR]/), rest2 = wingW(/^wing2/); C.gait = 'fly'; let open = 0; const up = {};
        for (let i = 0; i < 24; i++) { K.pose(C, i / 24); open = Math.max(open, wingW()); for (const W of C.B.wings) if (W.side > 0) { C.byName[W.arm[2]].getWorldPosition(P).applyMatrix4(inv); (up[W.pair || 0] = up[W.pair || 0] || []).push(P.y); } }
        wings = { pairs: pairsOf(C), basePairs: pairsOf(base), rest: +rest.toFixed(2), rest1: +rest1.toFixed(2), rest2: +rest2.toFixed(2), open: +open.toFixed(2), len: +C.len.toFixed(2), peaks: Object.values(up).map(y => y.indexOf(Math.max(...y))) }; }
      out[k] = { wings, name: C.plan.name, school: C.plan.school, condition: C.plan.condition, from: C.plan.from, src: C.plan.src, pairs: C.B.arms.length / 2, basePairs: pairs0, ribs: C.B.ribs, baseRibs: base.B.ribs,
        lit: +(lit / gl.count).toFixed(3), lit0, glow: C.plan.glow?.color, baseGlow: !!base.plan.glow, eyes: (() => { let n = 0; C.rig.traverse(o => { if (o.isMesh && o.material?.clearcoat === 1) n++; }); return n; })(),
        spurs, spurOff: C.B.spurs ? Math.max(...C.B.spurs.map(q => q.off / q.r)) : null, low: +low.toFixed(3), inX: +inX.toFixed(3), body: +body.toFixed(3), sw, offBeat, span: span(C.plan), baseSpan: span(base.plan), cloch: span(K.PLANS.gargoyle),
        crests: crests.length, baseCrests: (base.B.crests || []).length, crestUp, crestRoll, crestPeaks, rags: C.B.rags, baseRags: base.B.rags, gait0: C.plan.gaits[0], head: !!C.byName.head, heads: C.bones.filter(b => /^head\d*$/.test(b.name)).length, baseHeads: base.bones.filter(b => /^head\d*$/.test(b.name)).length, incl: C.B.bits.length, baseIncl: base.B.bits.length,
        frame: C.B.frame, skull: !!C.B.skull, clear: C.plan.clear, baseClear: base.plan.clear, litHot: +(gl.count && (() => { let n = 0; for (let v = 0; v < gl.count; v++) if (gl.getX(v) > .2) n++; return n / gl.count; })()).toFixed(3), litHot0: +(() => { let n = 0; for (let v = 0; v < g0.count; v++) if (g0.getX(v) > .2) n++; return n / g0.count; })().toFixed(3), stoneLit: (() => { let n = 0; C.rig.traverse(o => { if ((o.name === 'frame' || o.name === 'spur' || o.name === 'ribs' || o.name === 'skull') && o.material.emissive && o.material.emissive.getHex() !== 0 && o.material.color.r < .5) n++; }); return n; })(), gear: C.B.gear, gearLow: +gearLow.toFixed(3), tris: C.stats.tris, baseTris: base.stats.tris, bones: C.stats.bones, baseBones: base.stats.bones }; }
    return out; });
  const K_HOVER = await page.evaluate(async () => { const K = await import('./creatures.js'); return Object.fromEntries((K.FAILING || []).map(k => [k, K.PLANS[k].hover || 0])); }); // a floating foe clears the ground by its bob too
  const SCHOOL = { Solas: c => c[0] > 2 && c[1] > 1.6 && c[2] < c[1], Gaoth: c => c[2] > c[1] && c[1] > c[0] && c[0] > 1 && c[2] > 2, Uisce: c => c[0] < .6 && c[1] > 1.2 && c[2] > c[1] + .5, Cloch: c => c[2] > 2 && c[0] > 1 && c[1] < .8, Scáth: c => c[2] > 2.5 && c[0] > 1 && c[1] < .8, Tine: c => c[0] > 2.4 && c[1] < 1.2 && c[2] < .4 };
  for (const [k, t] of Object.entries(fl)) { console.log(k, JSON.stringify(t));
    check(`${k}: the ${t.from} of ${t.school} at a ${t.condition} gate, from OG-073`, t.from && t.condition === 'failing' && SCHOOL[t.school] && /OG-073/.test(t.src), t);
    if (t.pairs || t.basePairs) {
    check(`${k}: ${t.pairs} pairs of arms against the steady one's ${t.basePairs} (${t.bones} bones against ${t.baseBones}), the extra hands held out from the body (nearest ${(t.inX * 100).toFixed(1)} cm off the middle, the body ${(t.body * 100).toFixed(0)} cm) and off the ground (lowest ${t.low} m) through every gait`, t.pairs > t.basePairs && t.bones > t.baseBones && t.inX > t.body && t.low > .3, t);
    check(`${k}: each extra hand swings in the ${t.gait0} (${Object.values(t.sw).map(v => (v * 100).toFixed(0)).join(', ')} cm), each pair out of step with the one before`, Object.values(t.sw).every(v => v > .05) && t.offBeat, t.sw); }
    if (t.from !== 'fireelemental') check(`${k}: the cracks lit and nothing else, ${(t.lit * 100).toFixed(1)}% of the vertices, in ${t.school}'s colour (${t.glow}); the steady one lit nowhere (${t.lit0}); ${t.head ? 'its eyes lit (' + t.eyes + ' on ' + t.heads + ' heads)' : 'no head, no eyes'}`, t.lit > .03 && t.lit < .3 && !t.baseGlow && t.lit0 === 0 && t.eyes === 2 * t.heads, t);
    check(`${k}: ${t.tris} triangles against the steady one's ${t.baseTris}`, t.tris < 4 * t.baseTris, t);
    if (t.from === 'skeleton') {
      check(`${k}: ${t.spurs} bone spurs on the vertebrae (their bases within ${t.spurOff?.toFixed(2)} of the spine's radius), ${t.ribs} ribs against ${t.baseRibs}`, t.spurs >= 8 && t.spurOff < .4 && t.ribs > t.baseRibs, t);
      check(`${k}: still carries ${(t.gear || []).join(' and ')} in the first pair's hands, clear of the ground (lowest ${t.gearLow} m)`, (t.gear || []).includes('sword') && t.gear.includes('shield') && t.gearLow > .02, t); }
    if (t.from === 'slime') {
      check(`${k}: ${t.crests} crests against the steady one's ${t.baseCrests}, their tips ${t.crestUp.map(v => (v * 100).toFixed(0)).join(', ')} cm over the steady slime's top (in its units)`, t.crests >= 3 && t.baseCrests === 0 && t.crestUp.every(v => v > .15), t);
      check(`${k}: each crest rolls in the crawl (${t.crestRoll.map(v => (v * 100).toFixed(0)).join(', ')} cm at the tip), no two on the same beat (peaks at ${t.crestPeaks.join(', ')} of 24)`, t.crestRoll.every(v => v > .05) && new Set(t.crestPeaks).size === t.crestPeaks.length, t);
      check(`${k}: more of the drowned taken in, ${t.incl} things in the jelly against ${t.baseIncl}`, t.incl > t.baseIncl, t); }
    if (t.from === 'wraith') check(`${k}: more rags, ${t.rags?.strips} torn strips against the steady one's ${t.baseRags?.strips}, the lowest ${t.rags?.low} m off the ground at rest, more than its bob`, t.rags?.strips > t.baseRags?.strips && t.rags.low > .03 + (K_HOVER[k] || 0), t);
    // Tine's (Session 1186): a stone skeleton inside the flame, the body clearer than the steady one, the stone unlit, the flame hotter
    if (t.from === 'fireelemental') { check(`${k}: a stone skeleton inside its flame, ${t.frame?.pieces} hewn pieces on the spine, neck and arms, ${t.ribs} ribs, a stone skull, ${t.frame?.spurs} spurs breaking out; the body clearer (${t.clear} against ${t.baseClear ?? 1})`, t.frame?.pieces >= 15 && t.ribs >= 10 && t.skull && t.frame.spurs >= 6 && t.clear < (t.baseClear ?? 1), t);
      check(`${k}: the stone lit nowhere (${t.stoneLit}), the flame lit over ${(t.litHot * 100).toFixed(1)}% of the body against the steady one's ${(t.litHot0 * 100).toFixed(1)}%, its eyes lit in the skull (${t.eyes})`, t.stoneLit === 0 && t.litHot > t.litHot0 && t.eyes === 2, t); }
    if (t.from === 'golem') check(`${k}: doubled into a pair, ${t.heads} heads against ${t.baseHeads} and ${t.pairs} pairs of arms against ${t.basePairs}`, t.heads === 2 * t.baseHeads && t.pairs === 2 * t.basePairs, t);
    if (t.school === 'Gaoth') check(`${k}: ${t.wings?.pairs} pairs of stone wings against the steady one's ${t.wings?.basePairs}, the second folded ${t.wings?.rest2} m across at rest inside the first's ${t.wings?.rest1} (its body ${t.wings?.len} m long), all ${t.wings?.open} m in flight, the pairs beating out of step (wrists highest at ${t.wings?.peaks.join(' and ')} of 24)`, t.wings?.pairs === 2 && t.wings.basePairs === 1 && t.wings.rest2 < t.wings.len && t.wings.rest2 < t.wings.rest1 && t.wings.open > 2 * t.wings.rest && new Set(t.wings.peaks).size === 2, t.wings);
    if (t.school === 'Gaoth') check(`${k}: a wingspan of ${t.span} in the plan's units against Gaoth's steady ${t.baseSpan} and Cloch's ${t.cloch}, half again Cloch's`, Math.abs(t.span - 1.5 * t.cloch) < .01 && t.span > t.baseSpan, t); }
  check(`failing gates' foes: ${Object.keys(fl).join(', ')}`, Object.keys(fl).length >= 5, Object.keys(fl));
  // the golem (Session 1175; OG-018's mossy Cloch golem, the game's dressed stone since S209): every capsule of flesh drawn as one hewn block,
  // half again a man's height, moss on the stone, nothing lit but its two eyes, in rune-blue
  const gm = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.GOLEMS || []) { const C = K.build(K.genome(k, k + ':check')), g = C.meshes[0].geometry, col = g.attributes.color, gl = g.attributes.aGlow; C.gait = 'stand'; K.pose(C, 0); C.rig.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(C.meshes[0], true); let moss = 0, lit = 0; for (let v = 0; v < col.count; v++) { const r = col.getX(v), gg = col.getY(v), b = col.getZ(v); if (gg > r * 1.12 && gg > b * 1.25) moss++; if (gl.getX(v) > .01) lit++; }
      const eyes = []; C.rig.traverse(o => { if (o.isMesh && o.material?.clearcoat === 1) eyes.push(o.material.color.toArray()); });
      out[k] = { blocks: !!C.plan.bare?.blocks, pieces: C.B.flesh.length, tris: C.stats.tris, bones: C.stats.bones, h: +(box.max.y - box.min.y).toFixed(2), w: +(box.max.x - box.min.x).toFixed(2), moss: +(moss / col.count).toFixed(3), lit, eyes, school: C.plan.school, src: C.plan.src }; }
    return out; });
  for (const [k, t] of Object.entries(gm)) { console.log(k, JSON.stringify(t));
    check(`${k}: dressed stone, ${t.pieces} hewn blocks on ${t.bones} bones, ${t.tris} triangles`, t.blocks && t.pieces >= 15 && t.tris < 12000, t);
    check(`${k}: ${t.h} m tall and ${t.w} m across standing, half again a man`, t.h > 2.3 && t.h < 2.9 && t.w > .9, t);
    check(`${k}: moss on ${(t.moss * 100).toFixed(1)}% of the stone (OG-018's mossy golem of ${t.school})`, t.moss > .03 && t.moss < .4 && t.school === 'Cloch' && /OG-018/.test(t.src), t);
    check(`${k}: nothing lit but its ${t.eyes.length} eyes, in rune-blue`, t.lit === 0 && t.eyes.length === 2 && t.eyes.every(c => c[2] > c[0] * 1.5), t); }
  check(`the golems: ${Object.keys(gm).join(', ')}`, Object.keys(gm).length >= 1, Object.keys(gm));
  // the wraith (Session 1177; OG-018's Scáth wraith, the game's since S555, Michael's B on #158): no legs, floating clear of the ground through
  // its bob; no head under the hood, a black hollow there with two lit slits; arms longer than a man's, reaching ahead, with bone claws
  const wr = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.WRAITHS || []) { const C = K.build(K.genome(k, k + ':check')), inv = new T.Matrix4(), P = new T.Vector3(), box = new T.Box3(); let low = 1e9, reach = -1e9;
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert();
        for (const m of C.meshes) { box.setFromObject(m, true); low = Math.min(low, box.min.y - C.root.position.y); }
        const ch = C.byName[C.B.spineNames[C.B.spineNames.length - 1]].getWorldPosition(new T.Vector3()).applyMatrix4(inv);
        for (const A of C.B.arms) { C.byName[A.names[3]].getWorldPosition(P).applyMatrix4(inv); if (gait === 'stand') reach = Math.max(reach, P.z - ch.z); } } }
      let hood = null, slits = [], claws = 0, lit = 0; C.rig.traverse(o => { if (o.name === 'hood') hood = { black: o.material.color.getHex() === 0, onHead: o.parent === C.byName.head, facing: o.material.customProgramCacheKey?.() === 'hoodFacing' };
        if (o.isMesh && o.material?.clearcoat === 1) slits.push({ sx: +(o.scale.x / o.scale.y).toFixed(2), em: o.material.emissive.toArray().map(v => +v.toFixed(2)) }); if (o.isMesh && o.geometry.type === 'ConeGeometry') claws++; });
      const gl = C.meshes[0].geometry.attributes.aGlow; for (let v = 0; v < gl.count; v++) if (gl.getX(v) > .01) lit++;
      const arm = C.plan.parts.find(([q]) => q === 'arms')[1];
      out[k] = { legs: C.B.legs.length, low: +low.toFixed(3), hood, slits, claws, lit, reach: +(reach * C.S).toFixed(2), arm: +(arm.len * C.S).toFixed(2), rags: C.B.rags, school: C.plan.school, src: C.plan.src, tris: C.stats.tris, bones: C.stats.bones }; }
    return out; });
  for (const [k, t] of Object.entries(wr)) { console.log(k, JSON.stringify(t));
    check(`${k}: no legs, floating clear of the ground through its bob (lowest ${t.low} m, its hem torn into ${t.rags?.strips} tongues)`, t.legs === 0 && t.low > .03 && t.rags?.strips >= 12, t);
    check(`${k}: no head under its hood, a black hollow on the head bone, seen only through the hood's opening (Session 1187), with ${t.slits.length} slits of light in it, Scáth's violet`, t.hood?.black && t.hood.onHead && t.hood.facing && t.slits.length === 2 && t.slits.every(e => e.sx > 2 && e.em[2] > e.em[0] && e.em[0] > e.em[1] && e.em[2] > .5) && t.school === 'Scáth' && /OG-018/.test(t.src), t);
    check(`${k}: arms ${t.arm} m long (a man's are about 0.75), reaching ${t.reach} m ahead of its chest standing, ${t.claws} bone claws; nothing else lit (${t.lit})`, t.arm > .9 && t.reach > .4 && t.claws >= 6 && t.lit === 0, t); }
  check(`the wraiths: ${Object.keys(wr).join(', ')}`, Object.keys(wr).length >= 1, Object.keys(wr));
  // the phantom (Session 1428; OG-018's Scáth and Solas phantom, the game's since S212, Michael's B on #158: the wraith's claws and stance,
  // its face kept): no legs, floating; no hood but a face, two dull hollow sockets with a pale light in each and a hollow mouth; long hair
  // that stirs as it goes; clearer and a little smaller than the wraith; nothing lit but the eyes
  const ph = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    const tall = C => { C.gait = 'stand'; K.pose(C, 0); C.rig.updateMatrixWorld(true); const b = new T.Box3(); for (const m of C.meshes) b.union(new T.Box3().setFromObject(m, true)); return (b.max.y - b.min.y) / (C.S / (C.plan.scale || 1)); }; // at the size slider's one, so a seed's size does not decide it
    const W = K.build(K.genome('wraith', 'wraith:check')), wTall = tall(W);
    for (const k of K.PHANTOMS || []) { const C = K.build(K.genome(k, k + ':check')), box = new T.Box3(); let low = 1e9, hood = false, hollows = 0, lights = [], claws = 0, lit = 0;
      const hair = C.B.crests.map(Cr => ({ tip: C.byName[Cr.names[Cr.names.length - 1]], mn: 1e9, mx: -1e9 })), P = new T.Vector3(), inv = new T.Matrix4();
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert();
        for (const m of C.meshes) { box.setFromObject(m, true); low = Math.min(low, box.min.y - C.root.position.y); }
        if (gait === 'hover') for (const h of hair) { h.tip.getWorldPosition(P).applyMatrix4(inv); h.mn = Math.min(h.mn, P.y); h.mx = Math.max(h.mx, P.y); } } }
      C.byName.head.traverse(o => { if (o.name === 'hood') hood = true; if (o.isMesh && o.material?.clearcoat === 0 && o.material.roughness === 1 && o.material.color.r < .01) hollows++;
        if (o.isMesh && o.material?.clearcoat === 1 && o.material.emissive.b > .5) lights.push(o.material.emissive.toArray().map(v => +v.toFixed(2))); });
      C.rig.traverse(o => { if (o.isMesh && o.geometry.type === 'ConeGeometry') claws++; });
      const gl = C.meshes[0].geometry.attributes.aGlow; for (let v = 0; v < gl.count; v++) if (gl.getX(v) > .01) lit++;
      const arm = C.plan.parts.find(([q]) => q === 'arms')[1];
      out[k] = { legs: C.B.legs.length, low: +low.toFixed(3), rags: C.B.rags, hood, hollows, lights, hair: hair.length, stir: hair.map(h => +((h.mx - h.mn) * C.S).toFixed(3)), claws, lit, arm: +(arm.len * C.S).toFixed(2),
        clear: C.plan.clear, wClear: W.plan.clear, tall: +tall(C).toFixed(2), wTall: +wTall.toFixed(2), school: C.plan.school, src: C.plan.src, tris: C.stats.tris, bones: C.stats.bones }; }
    return out; });
  for (const [k, t] of Object.entries(ph)) { console.log(k, JSON.stringify(t));
    check(`${k}: no legs, floating clear of the ground through its bob (lowest ${t.low} m, its hem torn into ${t.rags?.strips} tongues)`, t.legs === 0 && t.low > .03 && t.rags?.strips >= 12, t);
    check(`${k}: its face kept, no hood: ${t.hollows} dull hollows (two sockets and a mouth) and ${t.lights.length} pale lights for eyes`, !t.hood && t.hollows === 3 && t.lights.length === 2 && t.lights.every(e => e[2] > e[0]), t);
    check(`${k}: ${t.hair} locks of hair, each tip stirring ${Math.min(...t.stir)}–${Math.max(...t.stir)} m through the hover`, t.hair >= 4 && t.stir.every(v => v > .01), t.stir);
    check(`${k}: the wraith's claws and reach (${t.claws} bone claws, arms ${t.arm} m); nothing lit but its eyes (${t.lit})`, t.claws >= 6 && t.arm > .85 && t.lit === 0, t);
    check(`${k}: fainter and smaller than the wraith (clear ${t.clear} against ${t.wClear}, ${t.tall} m tall against ${t.wTall} at one size), in ${t.school}, from OG-018`, t.clear < t.wClear - .1 && t.tall < t.wTall && /OG-018/.test(t.src), t); }
  check(`the phantoms: ${Object.keys(ph).join(', ')}`, Object.keys(ph).length >= 1, Object.keys(ph));
  // the fire elemental (Session 1185; OG-018's Tine row, the game's since S222, Michael's B on Session 214): no legs, floating clear of the
  // ground; a crust lit only in its cracks over a column of flame; tongues of flame grown from the body and a crown of them on the head,
  // licking at rest; arms of flame, lit claws, lit eyes
  const el = await page.evaluate(async () => { const T = await import('three'), K = await import('./creatures.js'), out = {};
    for (const k of K.ELEMENTALS || []) { const C = K.build(K.genome(k, k + ':check')), g = C.meshes[0].geometry, gl = g.attributes.aGlow, inv = new T.Matrix4(), box = new T.Box3(), P = new T.Vector3(); let low = 1e9, high = -1e9;
      for (const gait of C.plan.gaits) { C.gait = gait; for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); box.setFromObject(C.meshes[0], true); low = Math.min(low, box.min.y - C.root.position.y); high = Math.max(high, box.max.y - C.root.position.y); } }
      // how far each tongue's tip moves through a still cycle (the stand), and where the crown's tongues are rooted
      C.gait = 'stand'; const tips = C.B.crests.map(() => []); for (let i = 0; i < 24; i++) { K.pose(C, i / 24); C.rig.updateMatrixWorld(true); inv.copy(C.rig.matrixWorld).invert();
        C.B.crests.forEach((Cr, j) => tips[j].push(C.byName[Cr.names[Cr.names.length - 1]].getWorldPosition(new T.Vector3()).applyMatrix4(inv))); }
      const move = tips.map(t => Math.max(...t.map(a => Math.max(...t.map(b => a.distanceTo(b)))))) .map(v => v * C.S);
      const crown = C.B.crests.filter(Cr => C.byName[Cr.names[0]].parent === C.byName.head).length;
      const bi = Object.fromEntries(C.bones.map((b, i) => [b.name, i])), si = g.attributes.skinIndex, arm = new Set(C.B.arms.flatMap(A => A.names.map(n => bi[n]))), tg = new Set(C.B.crests.flatMap(Cr => Cr.names.slice(1).map(n => bi[n])));
      let core = 0, coreLit = 0, flame = 0, flameLit = 0, armN = 0, armLit = 0; const chest = bi[C.B.spineNames[C.B.spineNames.length - 1]];
      for (let v = 0; v < gl.count; v++) { const b = si.getX(v), lit = gl.getX(v) > .2; if (b === chest) { core++; if (lit) coreLit++; } if (tg.has(b)) { flame++; if (lit) flameLit++; } if (arm.has(b)) { armN++; if (lit) armLit++; } }
      let claws = 0, clawLit = 0, eyes = []; C.rig.traverse(o => { if (o.isMesh && o.geometry.type === 'ConeGeometry') { claws++; if (o.material.emissive.r > .5) clawLit++; } if (o.isMesh && o.material?.clearcoat === 1) eyes.push(o.material.emissive.toArray().map(v => +v.toFixed(2))); });
      out[k] = { legs: C.B.legs.length, low: +low.toFixed(3), h: +high.toFixed(2), tongues: C.B.crests.length, crown, move: move.map(v => +v.toFixed(3)), core: +(coreLit / core).toFixed(3), flame: +(flameLit / flame).toFixed(3), arms: +(armLit / armN).toFixed(3), claws, clawLit, eyes, glow: C.plan.glow.color, school: C.plan.school, src: C.plan.src, tris: C.stats.tris, bones: C.stats.bones }; }
    return out; });
  for (const [k, t] of Object.entries(el)) { console.log(k, JSON.stringify(t));
    check(`${k}: no legs, floating ${t.low} m clear of the ground through its bob, ${t.h} m to the crown's tips (a man's height)`, t.legs === 0 && t.low > .2 && t.h > 1.7 && t.h < 2.2, t);
    check(`${k}: ${t.tongues} tongues of flame, ${t.crown} of them a crown on the head, every tip licking ${Math.min(...t.move) * 100 | 0} cm or more at rest`, t.tongues >= 10 && t.crown >= 3 && Math.min(...t.move) > .02, t);
    check(`${k}: the crust lit only in its cracks (${(t.core * 100).toFixed(1)}% of the chest), the tongues past their roots ${(t.flame * 100).toFixed(0)}% and the arms ${(t.arms * 100).toFixed(0)}% flame, Tine's forge-orange`, t.core > .03 && t.core < .35 && t.flame > .8 && t.arms > .8 && t.glow[0] > t.glow[1] * 2 && t.glow[1] > t.glow[2] && t.school === 'Tine' && /OG-018/.test(t.src), t);
    check(`${k}: ${t.clawLit} of ${t.claws} claws lit, ${t.eyes.length} eyes lit yellow`, t.claws >= 6 && t.clawLit === t.claws && t.eyes.length === 2 && t.eyes.every(e => e[0] > .5 && e[1] > .3 && e[2] < e[1]), t); }
  check(`the elementals: ${Object.keys(el).join(', ')}`, Object.keys(el).length >= 1, Object.keys(el));
  // the sea (Session 854): OG-016's coast, open ocean and deep, with OG-084's seals and dolphins and OG-031's Shatterback, each a plan
  const sea = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.SEA || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`the sea: twenty-four animals, each a plan from OG-016, OG-084 or OG-031 (${sea.length})`, sea.length === 24 && sea.every(c => c.ok && /OG-0(16|84|31)/.test(c.src)), sea.filter(c => !c.ok || !/OG-0(16|84|31)/.test(c.src)));
  // beasts of burden (Session 855): OG-046's roads and OG-077's post hare, each a plan
  const bur = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.BURDEN || []).map(k => ({ k, ok: !!K.PLANS[k], src: K.PLANS[k]?.src || '' })); });
  check(`the beasts of burden: nine, each a plan from OG-046 or OG-077 (${bur.length})`, bur.length === 9 && bur.every(c => c.ok && /OG-0(46|77)/.test(c.src)), bur.filter(c => !c.ok || !/OG-0(46|77)/.test(c.src)));
  check(`the livestock: four animals, each a plan from the farm sheets (${stock.map(c => c.k).join(', ')})`, stock.length === 4 && stock.every(c => c.ok && /OG-0(23|35)/.test(c.src)), stock);
  // the common set and the livestock by island (Sessions 865, 866): each island's coat differs from the Gatelands' on the same bones, and the
  // island survives the saved genome
  const isl = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    const mean = C => { const col = C.meshes[0].geometry.attributes.color; let r = 0, g = 0, b = 0; for (let v = 0; v < col.count; v++) { r += col.getX(v); g += col.getY(v); b += col.getZ(v); } return [r / col.count, g / col.count, b / col.count]; };
    for (const plan of [...K.COMMON, ...K.LIVESTOCK]) { const base = K.build(K.genome(plan, plan + ':isle')), m0 = mean(base); out[plan] = { bones: base.stats.bones };
      for (const isle of ['mark', 'aurenne']) { const C = K.build(K.genome(plan, plan + ':isle', { island: isle })), m = mean(C);
        out[plan][isle] = { d: +Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]).toFixed(3), sameBones: C.stats.bones === base.stats.bones, recoloured: !!K.COATS[isle][plan] }; } }
    const g = K.genome('wolf', 'wolf:isle', { island: 'mark' }), back = K.fromSaved(JSON.parse(JSON.stringify(K.toSaved(g))));
    out.saved = { island: back.island, none: K.toSaved(K.genome('wolf', 'w')).island === undefined, bad: K.genome('wolf', 'w', { island: 'atlantis' }).island === undefined };
    return out; });
  for (const plan of await page.evaluate(async () => { const K = await import('./creatures.js'); return [...K.COMMON, ...K.LIVESTOCK]; })) for (const isle of ['mark', 'aurenne']) { const q = isl[plan][isle];
    check(`${plan} on ${isle === 'mark' ? 'the Mark' : 'Aurenne'}: ${q.recoloured ? 'a coat of its own' : 'the same coat'} on the same bones (mean colour moved ${q.d})`, q.sameBones && (q.recoloured ? q.d > .015 : q.d < .002), q); }
  // the Mark's horse (Session 1825, #1046 B): the fjord dun on every plan that takes the horse's coat, on the same bones; Aurenne's and
  // the mule keep their own
  const fj = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    const mean = C => { const col = C.meshes[0].geometry.attributes.color; let r = 0, g = 0, b = 0; for (let v = 0; v < col.count; v++) { r += col.getX(v); g += col.getY(v); b += col.getZ(v); } return [r / col.count, g / col.count, b / col.count]; };
    for (const plan of ['horse', 'draughthorse', 'mule']) { const base = K.build(K.genome(plan, plan + ':isle')), m0 = mean(base); out[plan] = {};
      for (const isle of ['mark', 'aurenne']) { const C = K.build(K.genome(plan, plan + ':isle', { island: isle })), m = mean(C);
        out[plan][isle] = { d: +Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]).toFixed(3), light: +((m[0] + m[1] + m[2]) / 3 - (m0[0] + m0[1] + m0[2]) / 3).toFixed(3), sameBones: C.stats.bones === base.stats.bones }; } }
    return out; });
  check(`the Mark's horses are dun (mean colour moved ${fj.horse.mark.d} and ${fj.draughthorse.mark.d}, lighter by ${fj.horse.mark.light}); Aurenne's (${fj.horse.aurenne.d}) and the Mark's mule (${fj.mule.mark.d}) keep their coats`,
    ['horse', 'draughthorse'].every(p => fj[p].mark.sameBones && fj[p].mark.d > .05 && fj[p].mark.light > .05 && fj[p].aurenne.d < .002) && fj.mule.mark.d < .002, fj);
  // the ox by island (Session 2173, L3, OG-046): the Mark's black and Aurenne's pale grey on the ox and the yoked ox, on the same bones; the yak keeps its own
  const oxi = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    const mean = C => { const col = C.meshes[0].geometry.attributes.color; let r = 0, g = 0, b = 0; for (let v = 0; v < col.count; v++) { r += col.getX(v); g += col.getY(v); b += col.getZ(v); } return [r / col.count, g / col.count, b / col.count]; };
    for (const plan of ['ox', 'yokedox', 'yak']) { const base = K.build(K.genome(plan, plan + ':isle')), m0 = mean(base); out[plan] = {};
      for (const isle of ['mark', 'aurenne']) { const C = K.build(K.genome(plan, plan + ':isle', { island: isle })), m = mean(C);
        out[plan][isle] = { d: +Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]).toFixed(3), light: +((m[0] + m[1] + m[2]) / 3 - (m0[0] + m0[1] + m0[2]) / 3).toFixed(3), sameBones: C.stats.bones === base.stats.bones, tris: C.stats.tris === base.stats.tris }; } }
    return out; });
  check(`the ox by island: the Mark's darker (${oxi.ox.mark.light}, yoked ${oxi.yokedox.mark.light}), Aurenne's paler (+${oxi.ox.aurenne.light}, yoked +${oxi.yokedox.aurenne.light}) on the same bones and triangles; the yak keeps its coat (${oxi.yak.mark.d}, ${oxi.yak.aurenne.d})`,
    ['ox', 'yokedox'].every(p => ['mark', 'aurenne'].every(i => oxi[p][i].sameBones && oxi[p][i].tris) && oxi[p].mark.light < -.03 && oxi[p].aurenne.light > .2) && oxi.yak.mark.d < .002 && oxi.yak.aurenne.d < .002, oxi);
  check(`a creature's island survives the saved genome, and a genome with none or an unknown one carries none`, isl.saved.island === 'mark' && isl.saved.none && isl.saved.bad, isl.saved);
  check(`the common set: ten animals, each a plan from OG-084 (${common.map(c => c.k).join(', ')})`, common.length === 10 && common.every(c => c.ok && c.src.includes('OG-084')), common.filter(c => !c.ok || !c.src.includes('OG-084')));
  // the hounds (Session 1107): OG-065's black wolfhound, a plan, standing taller at the withers than the grey wolf and its chest deeper than its loin
  const hounds = await page.evaluate(async () => { const K = await import('./creatures.js'); return (K.HOUNDS || []).map(k => { const C = K.build(K.genome(k, k + ':check')), W = K.build(K.genome('wolf', 'wolf:check'));
    const wither = C => { K.pose(C, 0); C.rig.updateMatrixWorld(true); const p = new C.rig.position.constructor(); let y = 0; for (const L of C.B.legs) { L.bones[0].getWorldPosition(p); y = Math.max(y, p.y); } return y; };
    const sp = K.PLANS[k].parts.find(p => p[0] === 'spine')[1]; return { k, ok: !!K.PLANS[k], src: K.PLANS[k].src, wither: +wither(C).toFixed(3), wolf: +wither(W).toFixed(3), chest: sp.r[2], loin: sp.r[1] }; }); });
  check(`the hounds: ${hounds.map(c => c.k).join(', ')} from OG-065, standing ${hounds.map(c => (c.wither * 100).toFixed(0)).join(', ')} cm at the top of the legs against the grey wolf's ${(hounds[0]?.wolf * 100).toFixed(0)}, the chest deeper than the loin`, hounds.length === 1 && hounds.every(c => c.ok && c.src.includes('OG-065') && c.wither > c.wolf * 1.08 && c.chest > c.loin * 1.4), hounds);
  // the Bog Crawler (Session 1336; Michael, 28 Sep: B, a giant water bug, six-legged): flat and oval, walking on four legs, the front pair
  // raptorial arms: the femur raised forward, the tibia reaching on forward and down from the knee to a hook ahead of the head (the old body's Λ)
  const bug = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'); return (K.CRAWLERS || []).map(k => { const C = K.build(K.genome(k, k + ':check')); K.pose(C, 0); C.root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(C.meshes[0]), sz = b.getSize(new THREE.Vector3()), at = n => C.B.by[n].p, A = C.B.arms.find(a => a.side > 0), H = C.B.headFrame, head = H.base.clone().addScaledVector(H.dir, H.len);
    const fem = at(A.names[1]).clone().sub(at(A.names[0])), tib = at(A.names[2]).clone().sub(at(A.names[1]));
    const hooks = C.B.bits.filter(x => x.bone === A.names[3]).length;
    return { k, src: K.PLANS[k].src, legs: C.B.legs.length, arms: C.B.arms.length, len: +sz.z.toFixed(2), wide: +sz.x.toFixed(2), flat: +(sz.y / sz.x).toFixed(2),
      kneeUp: +fem.y.toFixed(3), kneeFwd: +fem.z.toFixed(3), tibDown: +tib.y.toFixed(3), tibFwd: +tib.z.toFixed(3), handAhead: +(at(A.names[3]).z - head.z).toFixed(3), hooks }; }); });
  for (const c of bug) check(`${c.k}: six limbs (${c.legs} legs and ${c.arms} raptorial arms), ${c.len} m long and ${c.wide} m across with its legs, the body flat; the femur raised ${(c.kneeUp * 100).toFixed(0)} cm and ${(c.kneeFwd * 100).toFixed(0)} forward, the tibia ${(-c.tibDown * 100).toFixed(0)} cm down and ${(c.tibFwd * 100).toFixed(0)} on, its hook ${(c.handAhead * 100).toFixed(0)} cm ahead of the head`,
    /Michael, 28 Sep: B/.test(c.src) && c.legs === 4 && c.arms === 2 && c.kneeUp > .1 && c.kneeFwd > .08 && c.tibDown < -.05 && c.tibFwd > .05 && c.handAhead > 0 && c.hooks >= 1 && c.len > .8 && c.len < 1.6, c);
  // sitting (Session 1114): the hound sits by Garrick's chair. The forefeet stay where it stands, the body is pitched nose-up until
  // the haunch is on the ground (the lowest of the spine's, thighs' and shins' flesh 5 mm off it), the hind toes are down ahead of the hips,
  // nothing but the toe pads is under the ground (the same pads as standing), nothing else deeper than it stands (a snowshoe paw sinks a little), and the head is above the withers
  // every plan that sits (Session 1115: the wolves, the fox and the Hollowcat besides the hound), each held to the same
  const sitters = await page.evaluate(async () => { const K = await import('./creatures.js'); return Object.keys(K.PLANS).filter(k => K.PLANS[k].gaits.includes('sit')); });
  for (const sp of sitters.filter(k => !only || only.split(',').includes(k))) { const sit = await page.evaluate(async sp => { const K = await import('./creatures.js'), C = K.build(K.genome(sp, sp + ':check')), out = {};
    for (const gait of ['stand', 'sit', 'lie'].filter(g => C.plan.gaits.includes(g))) { C.gait = gait; const err = K.pose(C, 0); C.rig.updateMatrixWorld(true); const M = C.meshes[0], inv = C.rig.matrixWorld.clone().invert(), p = new C.rig.position.constructor(), si = M.geometry.attributes.skinIndex; M.skeleton.update();
      const body = new Set([...C.B.spineNames, ...C.B.legs.filter(L => L.at === 0).flatMap(L => L.names.slice(0, 2))]); let haunch = 1e9, rest = 1e9, pads = 0;
      for (let v = 0; v < M.geometry.attributes.position.count; v++) { M.getVertexPosition(v, p); p.applyMatrix4(M.matrixWorld).applyMatrix4(inv); const nm = C.bones[si.getX(v)].name; if (body.has(nm)) haunch = Math.min(haunch, p.y); if (/_3$/.test(nm)) { if (p.y < -.01) pads++; } else rest = Math.min(rest, p.y); }
      const at = b => { const q = new C.rig.position.constructor(); b.getWorldPosition(q); return C.rig.worldToLocal(q); }, feet = C.B.legs.map(L => at(L.bones[L.bones.length - 1]));
      out[gait] = { pitch: gait === "stand" ? 0 : +C.sitA.toFixed(3), err: +err.toFixed(4), haunch: +haunch.toFixed(4), rest: +rest.toFixed(4), pads, fore: feet.filter((f, i) => C.B.legs[i].at === 1).map(f => [+f.x.toFixed(3), +f.z.toFixed(3)]), hindZ: Math.min(...feet.filter((f, i) => C.B.legs[i].at === 0).map(f => f.z)), hipZ: Math.max(...C.B.legs.filter(L => L.at === 0).map(L => at(L.bones[0]).z)), head: +at(C.byName.head).y.toFixed(3), wither: +Math.max(...C.B.legs.filter(L => L.at === 1).map(L => at(L.bones[0]).y)).toFixed(3) }; }
    out.pitch = out.sit.pitch; out.tuck = C.plan.sitTuck;
    // the cats' tails wrapped (Session 1130): sitting again, each tail joint and every tail vertex past the first two bones against the
    // body's and thighs' flesh, binned by 1 cm of height and length (a vertex is inside if it is nearer the middle than the body's outside in its bin)
    if (C.plan.sitWrap) { C.gait = 'sit'; K.pose(C, 0); C.rig.updateMatrixWorld(true); const M = C.meshes[0], inv = C.rig.matrixWorld.clone().invert(), p = new C.rig.position.constructor(), si = M.geometry.attributes.skinIndex; M.skeleton.update();
      const t = C.B.chains.tail, J = t.map(n => { const q = new C.rig.position.constructor(); C.byName[n].getWorldPosition(q); return C.rig.worldToLocal(q); }), ti = new Set(t.slice(2).map(n => C.bones.indexOf(C.byName[n]))), body = new Set([...C.B.spineNames, ...C.B.legs.filter(L => L.at === 0).flatMap(L => L.names.slice(0, 2))].map(n => C.bones.indexOf(C.byName[n])));
      const xmax = new Map(), tv = [], key = q => Math.round(q.y * 100) + ',' + Math.round(q.z * 100);
      for (let v = 0; v < M.geometry.attributes.position.count; v++) { const b = si.getX(v); if (!body.has(b) && !ti.has(b)) continue; M.getVertexPosition(v, p); p.applyMatrix4(M.matrixWorld).applyMatrix4(inv); if (ti.has(b)) tv.push(p.clone()); else xmax.set(key(p), Math.max(xmax.get(key(p)) ?? 0, Math.abs(p.x))); }
      const d1 = J[J.length - 1].clone().sub(J[J.length - 2]), ang = d => Math.atan2(d.x, -d.z), ys = J.map(q => q.y);
      out.wrap = { turn: +ang(d1).toFixed(3), side: +Math.min(...J.slice(2).map(q => q.x)).toFixed(3), hipX: +Math.max(...C.B.legs.filter(L => L.at === 0).map(L => { const q = new C.rig.position.constructor(); L.bones[0].getWorldPosition(q); return C.rig.worldToLocal(q).x; })).toFixed(3),
        lift: +(Math.max(...ys) - Math.min(...ys)).toFixed(3), tipZ: +(J[J.length - 1].z - J[0].z).toFixed(3), inside: tv.filter(q => Math.abs(q.x) < (xmax.get(key(q)) ?? 0)).length, n: tv.length }; }
    return out; }, sp);
    const S = sit.sit, T = sit.stand; console.log('sit', sp, JSON.stringify(sit));
    check(`${sp} sits: pitched ${(-sit.pitch * 180 / Math.PI).toFixed(0)}° nose-up about the shoulders, the forefeet where it stands${sit.tuck ? ` drawn in to ${(sit.tuck * 100).toFixed(0)}% of its width (${(Math.abs(S.fore[0][0]) * 100).toFixed(1)} cm off the middle against ${(Math.abs(T.fore[0][0]) * 100).toFixed(1)})` : ''}, the haunch and shins ${(S.haunch * 1000).toFixed(1)} mm off the ground (${(T.haunch * 100).toFixed(0)} cm standing), the hind toes ${((S.hindZ - S.hipZ) * 100).toFixed(0)} cm ahead of the hips, nothing under the ground but the toe pads (${S.pads}, ${T.pads} standing; the rest's lowest ${(S.rest * 1000).toFixed(1)} mm, ${(T.rest * 1000).toFixed(1)} standing), the head ${(S.head * 100).toFixed(0)} cm up against the withers' ${(S.wither * 100).toFixed(0)}`,
      S.err < .01 && S.haunch > .003 && S.haunch < .008 && T.haunch > 10 * S.haunch && S.fore.every((f, i) => Math.abs(f[1] - T.fore[i][1]) < .002 && Math.abs(f[0] - T.fore[i][0] * (sit.tuck ?? 1)) < .002) && S.hindZ > S.hipZ && S.pads <= T.pads && S.rest > Math.min(T.rest, 0) - .001 && S.head > S.wither && sit.pitch < -.3 && sit.pitch > -1.3, sit);
    const Wr = sit.wrap; if (Wr) check(`${sp} sits with its tail wrapped: turned ${(Wr.turn * 180 / Math.PI).toFixed(0)}° from straight back by its last bone, out to its right (its last joints ${(Wr.side * 100).toFixed(1)} cm or more off the middle, the hips' ${(Wr.hipX * 100).toFixed(1)}) and ${(Wr.tipZ * 100).toFixed(1)} cm forward of its root, level (the joints within ${(Wr.lift * 100).toFixed(1)} cm of height), ${Wr.inside} of ${Wr.n} of its outer vertices inside the haunch`,
      Wr.turn > 2.5 && Wr.side > Wr.hipX && Wr.tipZ > 0 && Wr.lift < .04 && Wr.inside <= .02 * Wr.n, Wr);
    // lying (Session 1117, the wolfhound): lowered level, the forefeet laid forward of where it stands, the underside on the ground
    // (Session 1122: every sitter lies; the forefeet's reach ahead is a twentieth of the standing withers, not the hound's 5 cm)
    const Lr = sit.lie; if (Lr) check(`${sp} lies down: level (pitch ${Lr.pitch}), the withers lowered from ${(T.wither * 100).toFixed(0)} to ${(Lr.wither * 100).toFixed(0)} cm, the forefeet ${((Lr.fore[0][1] - T.fore[0][1]) * 100).toFixed(0)} cm ahead of where it stands, the hind toes ${((Lr.hindZ - Lr.hipZ) * 100).toFixed(0)} cm ahead of the hips, the belly and haunch ${(Lr.haunch * 1000).toFixed(1)} mm off the ground, nothing but the toe pads under it (${Lr.pads}, ${T.pads} standing; the rest's lowest ${(Lr.rest * 1000).toFixed(1)} mm), the head ${(Lr.head * 100).toFixed(0)} cm up`,
      Lr.err < .01 && Lr.pitch === 0 && Lr.wither < .6 * T.wither && Lr.fore.every((f, i) => f[1] > T.fore[i][1] + .05 * T.wither) && Lr.hindZ > Lr.hipZ && Lr.haunch > .003 && Lr.haunch < .05 && Lr.pads <= T.pads && Lr.rest > Math.min(T.rest, 0) - .001 && Lr.head > Lr.wither, Lr); }
  check(`sitting plans: ${sitters.join(', ')}`, sitters.includes('wolfhound') && sitters.length >= 5, sitters);
  // couched (Session 2686, the camel): lowered level, each foreleg folded under the chest, its wrist on the ground (within a tenth of the
  // leg's height) under the shoulder (within a fifth of the leg's height), its hoof folded back behind the wrist; the belly a hair off the ground; nothing under it
  const couchers = await page.evaluate(async () => { const K = await import('./creatures.js'); return Object.keys(K.PLANS).filter(k => K.PLANS[k].gaits.includes('couch')); });
  for (const sp of couchers.filter(k => !only || only.split(',').includes(k))) { const c = await page.evaluate(async sp => { const K = await import('./creatures.js'), C = K.build(K.genome(sp, sp + ':check')), out = {};
    for (const gait of ['stand', 'couch']) { C.gait = gait; const err = K.pose(C, 0); C.rig.updateMatrixWorld(true); const M = C.meshes[0], inv = C.rig.matrixWorld.clone().invert(), p = new C.rig.position.constructor(); M.skeleton.update();
      let low = 1e9; for (let v = 0; v < M.geometry.attributes.position.count; v++) { M.getVertexPosition(v, p); p.applyMatrix4(M.matrixWorld).applyMatrix4(inv); low = Math.min(low, p.y); }
      const at = b => { const q = new C.rig.position.constructor(); b.getWorldPosition(q); return C.rig.worldToLocal(q); }, fore = C.B.legs.filter(L => L.at === 1);
      out[gait] = { err: +err.toFixed(4), low: +low.toFixed(4), wither: +Math.max(...fore.map(L => at(L.bones[0]).y)).toFixed(3), hR: +fore[0].hR.toFixed(3),
        legs: fore.map(L => { const sh = at(L.bones[0]), wr = at(L.bones[2]), tip = at(L.bones[L.bones.length - 1]); return { wrY: +wr.y.toFixed(3), ahead: +(wr.z - sh.z).toFixed(3), back: +(wr.z - tip.z).toFixed(3) }; }) }; }
    return out; }, sp);
    const S = c.couch, T = c.stand; console.log('couch', sp, JSON.stringify(c));
    check(`${sp} couches: the withers lowered from ${(T.wither * 100).toFixed(0)} to ${(S.wither * 100).toFixed(0)} cm, its wrists on the ground (${S.legs.map(l => (l.wrY * 100).toFixed(1)).join(', ')} cm up) under the shoulders (${S.legs.map(l => (l.ahead * 100).toFixed(0)).join(', ')} cm ahead of them), the hooves folded ${S.legs.map(l => (l.back * 100).toFixed(0)).join(', ')} cm back behind them, its lowest flesh ${(S.low * 1000).toFixed(1)} mm (standing ${(T.low * 1000).toFixed(1)})`,
      S.err < .01 && S.wither < .6 * T.wither && S.legs.every(l => l.wrY < .1 * S.hR && Math.abs(l.ahead) < .2 * S.hR && l.back > .1 * S.hR) && S.low > Math.min(T.low, 0) - .02, c); }
  // the kneel (Session 2703): C.kneel from 0 (standing) to 1 (couched) under the gait 'couch'. The forequarters go down first: at the half the
  // shoulders are under half their standing height, on the knees, and the hips still stand; the withers and the hips only ever come down; the hooves and wrists stay on the
  // ground (the lowest joint of each leg within 2 cm of it, as low as the couch's or the stand's) and no flesh goes more than 2 cm under it;
  // at either end it meets the stand and the couch (within 1 cm)
  for (const sp of couchers.filter(k => !only || only.split(',').includes(k))) { const c = await page.evaluate(async sp => { const K = await import('./creatures.js'), C = K.build(K.genome(sp, sp + ':kneel')), rows = [];
    const at = b => { const q = new C.rig.position.constructor(); b.getWorldPosition(q); return C.rig.worldToLocal(q); }, fore = C.B.legs.filter(L => L.at === 1), hind = C.B.legs.filter(L => L.at !== 1);
    const M = C.meshes[0], p = new C.rig.position.constructor(), tc = C.B.chains.tail;
    const tailBelow = () => { if (!tc) return null; const a = at(C.byName[tc[0]]), b = at(C.byName[tc[tc.length - 1]]); return +(Math.atan2(a.y - b.y, Math.hypot(b.x - a.x, b.z - a.z)) * 180 / Math.PI).toFixed(1); };
    const read = () => { C.rig.updateMatrixWorld(true); M.skeleton.update(); const inv = C.rig.matrixWorld.clone().invert(); let low = 1e9; for (let v = 0; v < M.geometry.attributes.position.count; v += 3) { M.getVertexPosition(v, p); p.applyMatrix4(M.matrixWorld).applyMatrix4(inv); low = Math.min(low, p.y); }
      const legLow = L => Math.min(...L.bones.slice(1).map(b => at(b).y), at(L.bones[L.bones.length - 1]).y);
      return { wither: +Math.max(...fore.map(L => at(L.bones[0]).y)).toFixed(3), hip: +Math.max(...hind.map(L => at(L.bones[0]).y)).toFixed(3), low: +low.toFixed(3), feet: [...fore, ...hind].map(L => +legLow(L).toFixed(3)), hoofZ: +at(hind[0].bones[3]).z.toFixed(3), hockZ: +at(hind[0].bones[2]).z.toFixed(3), hipZ: +at(hind[0].bones[0]).z.toFixed(3), tail: tailBelow() }; };
    C.gait = 'stand'; C.kneel = undefined; K.pose(C, 0); const stand = read(); C.gait = 'couch'; K.pose(C, 0); const couch = read();
    for (let i = 0; i <= 20; i++) { C.kneel = i / 20; K.pose(C, 0); rows.push({ k: i / 20, ...read() }); }
    C.kneel = .001; K.pose(C, 0); const k0 = read(); C.kneel = .999; K.pose(C, 0); const k1 = read(); C.kneel = undefined;
    return { stand, couch, rows, k0, k1, hR: fore[0].hR }; }, sp);
    const R = c.rows, half = R[10], mono = key => R.every((r, i) => !i || r[key] <= R[i - 1][key] + .005), feetOk = R.every(r => r.feet.every((y, j) => y < Math.max(c.stand.feet[j], c.couch.feet[j]) + .02 && y > -.02)), lowOk = R.every(r => r.low > Math.min(c.stand.low, c.couch.low, 0) - .02);
    console.log('kneel', sp, JSON.stringify({ stand: c.stand, couch: c.couch, half, k0: c.k0, k1: c.k1 }));
    check(`${sp} kneels: forequarters first (at the half the withers ${(half.wither * 100).toFixed(0)} cm of ${(c.stand.wither * 100).toFixed(0)}, couched ${(c.couch.wither * 100).toFixed(0)}; the hips ${(half.hip * 100).toFixed(0)} of ${(c.stand.hip * 100).toFixed(0)}), only ever down, every hoof and wrist on the ground (worst ${(Math.max(...R.flatMap(r => r.feet)) * 100).toFixed(1)} cm), the lowest flesh ${(Math.min(...R.map(r => r.low)) * 100).toFixed(1)} cm, meeting the stand and the couch at its ends`,
      half.wither < .5 * c.stand.wither && Math.abs(half.hip - c.stand.hip) < .02 && mono('wither') && mono('hip') && feetOk && lowOk
      && Math.abs(c.k0.wither - c.stand.wither) < .01 && Math.abs(c.k0.hip - c.stand.hip) < .01 && Math.abs(c.k1.wither - c.couch.wither) < .01 && Math.abs(c.k1.hip - c.couch.hip) < .01, c);
    // Session 2706: it rests on its knees between the halves, the pose held (k 0.4 to 0.6: rows 8 to 12)
    { const P = R.slice(8, 13), dw = Math.max(...P.map(r => r.wither)) - Math.min(...P.map(r => r.wither)), dh = Math.max(...P.map(r => r.hip)) - Math.min(...P.map(r => r.hip));
      check(`${sp} rests on its knees between the halves: from 0.4 to 0.6 the withers move ${(dw * 100).toFixed(1)} cm and the hips ${(dh * 100).toFixed(1)} (withers ${(P[2].wither * 100).toFixed(0)}, hips ${(P[2].hip * 100).toFixed(0)} cm)`,
        dw < .01 && dh < .01 && P[2].wither < .5 * c.stand.wither && Math.abs(P[2].hip - c.stand.hip) < .02, P); }
    // Session 2711: the hind legs fold about planted hooves: from 0.6 to 0.75 (rows 12 to 15) the hind hoof moves under 2 cm while the hips come
    // down, the hock going back behind the hip (at 0.75 more than 25 cm behind it), and only then is the hoof drawn in to the couch's place
    { const P = R.slice(12, 16), dz = Math.max(...P.map(r => r.hoofZ)) - Math.min(...P.map(r => r.hoofZ)), back = R[15].hipZ - R[15].hockZ, drawn = R[20].hoofZ - R[15].hoofZ;
      check(`${sp} folds its hind legs about planted hooves: from 0.6 to 0.75 the hoof moves ${(dz * 100).toFixed(1)} cm while the hips come down ${((R[12].hip - R[15].hip) * 100).toFixed(0)} cm, the hock ${(back * 100).toFixed(0)} cm behind the hip at 0.75, then the hoof drawn ${(drawn * 100).toFixed(0)} cm forward under the belly`,
        dz < .02 && R[12].hip - R[15].hip > .2 && back > .25 && drawn > .3, R.map(r => ({ k: r.k, hoofZ: r.hoofZ, hockZ: r.hockZ, hip: r.hip }))); }
    // Session 2733 (the critic, 27 Nov: the tail stood out stiff at the raised hips' height, a second head): until the hind legs fold (k to
    // 0.6, rows 0 to 12) the tail hangs within 5° of its standing angle below level, and couched it lies near level as before
    if (c.stand.tail != null) { const P = R.slice(0, 13), worst = Math.max(...P.map(r => Math.abs(r.tail - c.stand.tail)));
      check(`${sp}'s tail hangs under the raised hips while it kneels: ${c.stand.tail}° below level standing, within ${worst.toFixed(1)}° of it to 0.6 (${R[10].tail}° at the half), ${R[20].tail}° couched`,
        worst < 5 && c.stand.tail > 45 && R[20].tail < 20, R.map(r => ({ k: r.k, tail: r.tail }))); } }
  check(`couching plans: ${couchers.join(', ')}`, couchers.includes('camel') && couchers.includes('packcamel'), couchers);
  // the collar sits on the neck (Session 1261, the heavier horse): the hide's cross-section in the collar's plane (within 2 cm of it), as a share
  // of the collar's ellipse, stays inside the leather's inner edge (0.8 of it: the torus's tube is a fifth), and fills most of it
  const collar = await page.evaluate(async () => { const K = await import('./creatures.js'), T = await import('three'), out = {};
    for (const k of ['draughthorse']) { const C = K.build(K.genome(k, k + ':check')), L = C.B.collar, P = C.meshes.find(m => m.name === 'hide').geometry.attributes.position, iq = L.q.clone().invert(), v = new T.Vector3(); let worst = 0;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(L.at).applyQuaternion(iq); if (Math.abs(v.z) > .02 || v.length() > L.lim) continue; v.fromBufferAttribute(P, i).sub(L.c).applyQuaternion(iq); worst = Math.max(worst, Math.hypot(v.x / L.rx, v.y / L.ry)); }
      out[k] = +worst.toFixed(3); } return out; });
  for (const [k, w] of Object.entries(collar)) check(`${k}: the collar sits round the neck, the hide in its plane reaching ${w} of its ring (under the leather's inner edge at 0.8, over 0.55)`, w < .8 && w > .55, w);
  // the bridle sits on the head (Session 2294, the road's rider's horse): every point of its straps stands over the hide's nearest point by
  // 0.3 to 3 cm (laid on it, not sunk in it nor floating off it), the rings stand at the mouth's corners (within 5 cm of the hide, a hand
  // apart), and it adds under 1,500 triangles
  const bridle = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    for (const k of ['ridinghorse', 'packcamel']) { const C = K.build(K.genome(k, k + ':check')), Bd = C.B.bridle, hide = C.meshes.find(m => m.name === 'hide').geometry.attributes.position, hp = [];
      const H = C.B.headFrame; for (let i = 0; i < hide.count; i++) { const x = hide.getX(i), y = hide.getY(i), z = hide.getZ(i); if ((x - H.base.x) ** 2 + (y - H.base.y) ** 2 + (z - H.base.z) ** 2 < (H.len * 1.3) ** 2) hp.push([x, y, z]); }
      const near = p => { let d = 1e9; for (const q of hp) d = Math.min(d, (p.x - q[0]) ** 2 + (p.y - q[1]) ** 2 + (p.z - q[2]) ** 2); return Math.sqrt(d); };
      const m = C.root.getObjectByName('bridle'), P = m.geometry.attributes.position, hb = m.parent, v = new hide.constructor(3, 3); let lo = 1e9, hi = 0; const T = await import('three'), w = new T.Vector3(), base = C.B.by.head.p;
      for (let i = 0; i < P.count; i++) { w.fromBufferAttribute(P, i).add(m.position).add(base); const d = near(w); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      out[k] = { lo: +(lo * 100).toFixed(2), hi: +(hi * 100).toFixed(2), rings: Bd.rings.map(r => +(near(r) * 100).toFixed(1)), apart: +(Bd.rings[0].distanceTo(Bd.rings[1]) * 100).toFixed(1), tris: Bd.tris, halter: !!Bd.halter }; } return out; });
  // the pack camel's halter (Session 2652): the same straps, and its one lead ring under the chin, within 6 cm of the hide
  for (const [k, b] of Object.entries(bridle)) check(b.halter ? `${k}: the halter lies on the head (its straps ${b.lo}–${b.hi} cm off the hide), the lead's ring under the chin (${b.rings[0]} cm from the hide), ${b.tris} triangles`
    : `${k}: the bridle lies on the head (its straps ${b.lo}–${b.hi} cm off the hide), the bit's rings at the mouth (${b.rings.join(', ')} cm from the hide, ${b.apart} cm apart), ${b.tris} triangles`,
    b.halter ? b.lo > .3 && b.hi < 3 && b.rings[0] < 6 && b.apart < .01 && b.tris < 1500 : b.lo > .3 && b.hi < 3 && b.rings.every(r => r < 5) && b.apart > 8 && b.apart < 22 && b.tris < 1500, b);
  // the saddle laid on the hide (Session 3021, the riding mule, reindeer and camel): every point of its blanket, seat and girth stands 0.5 to
  // 6 cm off the hide's nearest point past the fur (on it, not sunk nor floating), over the camel's hump too, in under 800 triangles
  const saddles = await page.evaluate(async () => { const K = await import('./creatures.js'), out = {};
    for (const k of ['ridingmule', 'ridingreindeer', 'ridingcamel']) { const C = K.build(K.genome(k, k + ':check')), S = C.B.saddle; if (!S) { out[k] = null; continue; }
      const hide = C.meshes.find(m => m.name === 'hide').geometry.attributes.position, box = S.pts.reduce((b, p) => [Math.min(b[0], p.z), Math.max(b[1], p.z)], [1e9, -1e9]), hp = [];
      for (let i = 0; i < hide.count; i++) { const z = hide.getZ(i); if (z > box[0] - .15 && z < box[1] + .15) hp.push([hide.getX(i), hide.getY(i), z]); }
      let lo = 1e9, hi = 0, top = -1e9; for (const p of S.pts) { let d = 1e9; for (const q of hp) d = Math.min(d, (p.x - q[0]) ** 2 + (p.y - q[1]) ** 2 + (p.z - q[2]) ** 2); d = Math.sqrt(d); lo = Math.min(lo, d); hi = Math.max(hi, d); top = Math.max(top, p.y); }
      out[k] = { lo: +(lo * 100).toFixed(2), hi: +(hi * 100).toFixed(2), fur: +((C.plan.fur?.len || 0) * 80).toFixed(1), top: +top.toFixed(3), tris: S.tris, ring: !!C.B.bridle, halter: !!(C.B.bridle && C.B.bridle.halter) }; } return out; });
  for (const [k, s] of Object.entries(saddles)) check(`${k}: the saddle lies on the hide (${s && s.lo}–${s && s.hi} cm off it, over ${s && s.fur} cm of fur), ${s && s.tris} triangles, and the reins have a ring to tie to${s && s.halter ? ' (the halter\'s)' : ''}`,
    !!s && s.lo > .5 && s.hi < 6 + s.fur && s.tris < 800 && s.ring, s);
  check('no page errors', errs.length === 0, errs.slice(0, 3)); await page.close(); }
if (process.argv.includes('--shots')) {
  const shot = async (name, q, w = 1920, h = 1080) => { const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
    const t0 = Date.now(); await page.goto(`http://localhost:${port}/creatures.html?still&w=${w}&h=${h}&${q}`, { timeout: 900000 }); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 900000 });
    await page.evaluate(() => document.getElementById('note').style.display = 'none'); const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9));
    fs.writeFileSync(path.join(here, 'creatures-' + name + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); console.log('shot', name, ((Date.now() - t0) / 1000).toFixed(0) + 's', errs.slice(0, 3)); await page.close(); };
  const list = (arg('plans') || '').split(',').filter(Boolean);
  if (!list.length || process.argv.includes('--line')) await shot('line', 'view=line', 2400, 800);
  // --sheet=NAME (Session 853): the listed plans side by side on the ruled floor, as creatures-NAME.jpg
  const xq = arg('q') ? '&' + arg('q') : '', tag = arg('tag') ? '-' + arg('tag') : '';
  if (arg('sheet') && list.length) await shot(arg('sheet'), 'view=line&plans=' + list.join(',') + xq, 2400, 800);
  if (process.argv.includes('--sheet-only')) list.length = 0;
  for (const plan of list) { await shot(plan + tag, `view=one&plan=${plan}${xq}`, 1280, 720); if (process.argv.includes('--bones')) await shot(plan + tag + '-bones', `view=one&plan=${plan}&bones${xq}`, 1280, 720); }
}
// a bird perched (Session 3079, the owl's tree, the systems builder's S3078 note): on a branch whose top is the body's ground, each foot's toes
// curled down over its front and the claws' tips under its top, the body sunk onto its folded legs (its chest lower than standing), and no
// flesh but the feet's inside the branch (every hide vertex whose bone is not a leg's lies outside its round, by the vertex's own position)
{ const page = await browser.newPage({ viewport: { width: 320, height: 240 } }); await page.goto(`http://localhost:${port}/creatures.html?view=one&still&w=320&h=240`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 300000 });
  const r = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), out = {};
    for (const k of ['owl', 'raven', 'crow', 'craghawk']) { const C = K.build(K.genome(k, k + ':check')), M = C.meshes[0], inv = () => C.rig.matrixWorld.clone().invert();
      const chestY = () => { C.rig.updateMatrixWorld(true); const p = C.byName.spine2 || C.byName.spine1; return C.rig.worldToLocal(p.getWorldPosition(new THREE.Vector3())).y; };
      C.gait = 'stand'; K.pose(C, 0); const y0 = chestY(); C.gait = 'perch'; K.pose(C, 0); const y1 = chestY(); M.skeleton.update();
      const legB = new Set(C.B.legs.flatMap(L => L.names.map(n => C.bones.indexOf(C.byName[n])))), P = K.perchBranch(C, C.B.legs[0]), si = M.geometry.attributes.skinIndex, sw = M.geometry.attributes.skinWeight, v = new THREE.Vector3(), I = inv();
      let inside = 0, deep = 0; for (let i = 0; i < si.count; i++) { let best = 0, bi = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > best) { best = w; bi = si.getComponent(i, j); } } if (legB.has(bi)) continue;
        M.getVertexPosition(i, v); v.applyMatrix4(M.matrixWorld).applyMatrix4(I); const d = Math.hypot(v.y + P.r, v.z - P.z); if (d < P.r) { inside++; deep = Math.max(deep, P.r - d); } }
      const toes = C.B.legs.map(L => { const a = L.bones[L.bones.length - 1], m = L.J.length - 1; C.rig.updateMatrixWorld(true); const tip = C.rig.worldToLocal(a.localToWorld(L.J[m].clone().sub(L.J[m - 1]))); return { y: +(tip.y * C.S * 100).toFixed(1), z: +((tip.z - P.z) * C.S * 100).toFixed(1) }; });
      out[k] = { sink: +((y0 - y1) * C.S * 100).toFixed(1), inside, deep: +(deep * C.S * 1000).toFixed(1), toes, r: +(P.r * C.S * 100).toFixed(1) }; }
    return out; });
  for (const [k, q] of Object.entries(r)) check(`${k} perched on a ${q.r} cm branch: the chest ${q.sink} cm lower than standing, its toes' tips curled over the front (${q.toes.map(t => t.z + ' cm ahead, ' + t.y + ' cm').join('; ')}), no body flesh inside the branch (${q.inside} vertices, ${q.deep} mm)`,
    q.sink > 0 && q.toes.every(t => t.y < 0 && t.z > 0) && q.inside === 0, q);
  await page.close(); }
// the hind toe (Session 3087): each perching bird has a hallux on each foot. Standing, its tip lies back of the ball on the ground (within a
// centimetre over it, not under it); perched, its tip is behind the branch's line and under its top, on the bark's round and not inside it
{ const page = await browser.newPage({ viewport: { width: 320, height: 240 } }); await page.goto(`http://localhost:${port}/creatures.html?view=one&still&w=320&h=240`); await page.waitForFunction(() => window.__done || window.__err, null, { timeout: 300000 });
  const r = await page.evaluate(async () => { const K = await import('./creatures.js'), THREE = await import('three'), out = {};
    for (const k of ['owl', 'raven', 'crow', 'craghawk']) { const C = K.build(K.genome(k, k + ':check')), cm = v => +(v * C.S * 100).toFixed(2);
      const tips = () => { C.rig.updateMatrixWorld(true); return C.B.legs.map(L => { const H = L.hallux, m = L.J.length - 1, t = C.rig.worldToLocal(H.obj.localToWorld(H.dir.clone().multiplyScalar(H.lt))), b = C.rig.worldToLocal(L.bones[m - 1].getWorldPosition(new THREE.Vector3())); return { t, b, H }; }); };
      if (!C.B.legs.every(L => L.hallux)) { out[k] = { missing: true }; continue; }
      C.gait = 'stand'; K.pose(C, 0); const st = tips().map(({ t, b }) => ({ y: cm(t.y), back: cm(b.z - t.z) }));
      C.gait = 'perch'; K.pose(C, 0); const P = K.perchBranch(C, C.B.legs[0]), pe = tips().map(({ t, H }) => ({ y: cm(t.y), behind: cm(P.z - t.z), off: cm(Math.hypot(t.y + P.r, t.z - P.z) - P.r) }));
      out[k] = { st, pe, len: cm(C.B.legs[0].hallux.lt) }; }
    return out; });
  for (const [k, q] of Object.entries(r)) check(`${k} has a hind toe (${q.len} cm): standing its tip ${q.st?.map(t => t.back + ' cm back, ' + t.y + ' cm up').join('; ')}; perched ${q.pe?.map(t => t.behind + ' cm behind the branch, ' + t.y + ' cm, ' + t.off + ' cm off the bark').join('; ')}`,
    !q.missing && q.st.every(t => t.back > 0 && t.y > -.3 && t.y < 1) && q.pe.every(t => t.behind > 0 && t.y < 0 && t.off > -.05), q);
  await page.close(); }
await browser.close(); srv.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
