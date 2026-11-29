// The rare specimens and the field guide's plates (concept artist, 29 Nov 2026; backlog L8, OG-097): specimens.js's kit, four ways.
// ?view=guide (default) &level=a|b|c &isle=gatelands|mark|aurenne &all=1: the guide open at the island's rare page in the approved book
//   (#116 A) over the inn. As a player meets it: the first of the three picked, the second seen shut, the third still to find (&all=1:
//   all nine picked). A the game's words; B a plate in ink and wash; C OG-097 as drawn, the plate in colour in its place at its hour.
// ?view=plates&level=b|c: the nine plates on one sheet, open, each with its bud.
// ?view=field&kind=<key>: the specimen open and shut side by side in its own ground at its own hour, from a crouch (1.1 m), a 1.8 m
//   post and a person of its island beside it. &far=40 stands the eye 40 m off (the design's "an orchid you came for at night reads at 40 m").
// ?view=scale: the nine open in a row and their buds before them, side on, by the post and three people.
// Serve docs/prototypes/ (the books kit's CSS and backdrop are read from ../books and ../ui).
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, rnd, reseed, fbm, makeRenderer, makeComposer, buildTextures, skyDome, treeKit, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { SPECS, byIsle, specimen, platePicture, guideSpread, GUIDE_CSS, glowLevel, WHEN } from './specimens.js';

const VIEW = Q.get('view') || 'guide', LEVEL = ['a', 'b', 'c'].includes(Q.get('level')) ? Q.get('level') : 'b', ISL = Q.get('isle') || 'gatelands';
const PEOPLE = { gatelands: 'gatelander', mark: 'markman', aurenne: 'aurennais' };

if (VIEW === 'guide' || VIEW === 'plates') {
  document.head.insertAdjacentHTML('beforeend', `<style>${GUIDE_CSS}
    #bg{position:fixed;inset:0;background:#000 url(${window.GUIDE_BG || '../books/backdrop-inn.png'}) center/cover}#bg::after{content:"";position:absolute;inset:0;backdrop-filter:blur(3px) brightness(.38) sepia(.35)}
    #layer{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0}
    .sheet9{position:absolute;left:26px;top:20px;width:1228px;height:680px;padding:18px 26px}
    .sheet9 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 22px}
    .sheet9 .isle{font:18px var(--display);color:var(--rubric);text-align:center;letter-spacing:.04em;border-bottom:1px solid rgba(122,31,16,.3);padding-bottom:2px}
    .cell{position:relative;height:188px}.cell img.o{position:absolute;left:0;top:0;width:${LEVEL === 'c' ? 300 : 260}px;height:${LEVEL === 'c' ? 150 : 170}px;object-fit:contain}
    .cell img.b{position:absolute;right:0;top:44px;width:96px;height:80px;object-fit:contain}.cell .bl{position:absolute;right:0;top:124px;width:96px;text-align:center;font:italic 11px var(--fell);color:var(--ink-faint)}
    .cell .cap{position:absolute;left:0;right:0;bottom:2px;font:15px var(--display);color:var(--ink);letter-spacing:.02em}.cell .cap i{font:italic 13px var(--fell);color:var(--ink-soft);letter-spacing:0;margin-left:6px}
    .cell .bar{position:absolute;left:4px;top:${LEVEL === 'c' ? 140 : 160}px;height:4px;border:1px solid var(--ink-soft);border-top:0;background:linear-gradient(90deg,var(--ink-soft) 50%,transparent 50%)}
  </style>`);
  const DEFS = window.BOOK_DEFS || await fetch('../books/defs.html').then(r => r.text()).catch(() => ''); document.body.insertAdjacentHTML('afterbegin', DEFS);
  document.body.insertAdjacentHTML('beforeend', '<div id="bg"></div><div id="layer"></div>');
  const layer = document.getElementById('layer'), fit = () => { layer.style.transform = `scale(${innerWidth / 1280})`; }; fit(); addEventListener('resize', fit);
  await document.fonts.ready; const t0 = performance.now();
  if (VIEW === 'guide') {
    const ks = byIsle(ISL), known = {}, picks = {};
    if (Q.has('all')) for (const k of Object.keys(SPECS)) { known[k] = 'picked'; picks[k] = 3; picks[k + ':cat'] = 1; }
    else { known[ks[0]] = 'picked'; known[ks[1]] = 'shut'; picks[ks[0]] = 2; picks[ks[0] + ':exp'] = 1; picks[ks[0] + ':cat'] = 1;
      for (const isl of ['gatelands', 'mark', 'aurenne']) if (isl !== ISL) known[byIsle(isl)[0]] = 'picked'; }
    layer.innerHTML = guideSpread(ISL, LEVEL, known, picks) + `<div class="turn hudtxt"><span><b class="key">A</b>Turn back</span><span style="font:italic 16px var(--fell);color:#e6d4a8">Pages 7–8 of 12</span><span>Turn on<b class="key">D</b></span><span style="margin-left:24px"><b class="key">E</b>Close</span></div>`;
    STATS.known = known;
  } else {
    // the nine on one sheet: open in their style, the bud in ink beside each
    const isles = ['gatelands', 'mark', 'aurenne'], cells = [], plates = [];
    for (let r = 0; r < 3; r++) for (const isl of isles) { const k = byIsle(isl)[r], D = SPECS[k], P = LEVEL === 'c' ? platePicture(k, 'open', 'colour', 600, 300) : platePicture(k, 'open', 'ink', 520, 340), B = platePicture(k, 'bud', 'ink', 192, 160);
      plates.push({ key: k, tris: P.tris, budTris: B.tris, draws: P.draws, top: P.top, spread: P.spread, ms: P.ms });
      const barW = P.barPx * (LEVEL === 'c' ? 300 / 600 : 260 / 520);
      cells.push(`<div class="cell"><img class="o" src="${P.url}"><div class="bar" style="width:${barW.toFixed(1)}px"></div><img class="b" src="${B.url}"><div class="bl">shut</div><div class="cap">${D.name}<i>${WHEN[D.open].replace('It opens ', '').replace(/\.$/, '')}</i></div></div>`); }
    layer.innerHTML = `<div class="parch sheet9"><div class="grid">${isles.map(i => `<div class="isle">${({ gatelands: 'The Gatelands', mark: 'The Mark', aurenne: 'Aurenne' })[i]}</div>`).join('')}${cells.join('')}</div>
      <div style="position:absolute;left:30px;bottom:12px;font:italic 13px var(--fell);color:var(--ink-soft)">Each bar under a plate is 10 cm. ${LEVEL === 'c' ? 'In colour, in its place, at the hour it opens.' : 'In ink and wash, from the life.'}</div></div>`;
    STATS.plates = plates;
  }
  STATS.ms = Math.round(performance.now() - t0); STATS.view = VIEW; STATS.level = LEVEL; STATS.isle = ISL;
  await new Promise(r => setTimeout(r, 200)); window.__done = true;
} else {
  // ── the 3D views ──
  const R = makeRenderer(.84), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, W / H, .02, 30000); buildTextures();
  const KIND = Q.get('kind') || 'moonfenorchid', D = SPECS[KIND], isl = VIEW === 'scale' ? 'gatelands' : D.island;
  // the hour's air: each condition's sky, sun or moon, and how bright the self-lit parts burn
  const AIR = { dusk: { sun: [-.7, .06, -.7], sunC: [1, .62, .42], sunI: 1.4, sky: { zen: [.16, .16, .36], mid: [.6, .4, .42], hor: [.98, .64, .4] }, hemi: [[.5, .44, .6], [.2, .16, .12], .5], fog: [.5, .4, .42, .02], glow: 1.1 },
    clearNight: { sun: [.4, .5, -.7], sunC: [.6, .7, 1], sunI: .9, sky: { zen: [.015, .025, .07], mid: [.04, .07, .16], hor: [.1, .14, .26], glow: [.5, .6, .9], glowK: .2 }, hemi: [[.22, .28, .48], [.05, .05, .07], .8], fog: [.06, .08, .14, .01], glow: 1.3 },
    rain: { sun: [-.4, .7, -.5], sunC: [.75, .78, .82], sunI: .7, sky: { zen: [.28, .3, .33], mid: [.42, .44, .47], hor: [.55, .57, .58] }, hemi: [[.5, .53, .56], [.2, .21, .2], .9], fog: [.5, .52, .54, .03], glow: .9 },
    snow: { sun: [-.5, .3, -.7], sunC: [.92, .94, 1], sunI: 1.4, sky: { zen: [.42, .48, .58], mid: [.68, .72, .78], hor: [.85, .87, .9] }, hemi: [[.75, .8, .9], [.55, .58, .62], 1.2], fog: [.82, .85, .9, .02], glow: .35 },
    dawn: { sun: [.7, .08, -.7], sunC: [1, .72, .55], sunI: 1.8, sky: { zen: [.2, .26, .46], mid: [.7, .55, .6], hor: [1, .78, .6] }, hemi: [[.6, .55, .7], [.2, .18, .16], .7], fog: [.7, .6, .6, .015], glow: .6 },
    noonClear: { sun: [-.25, .9, -.35], sunC: [1, .97, .9], sunI: 3.6, sky: { zen: [.14, .32, .66], mid: [.4, .6, .86], hor: [.86, .86, .84] }, hemi: [[.7, .76, .86], [.46, .38, .26], 1.25], fog: [.86, .84, .8, .006], glow: .3 },
    afterStorm: { sun: [-.6, .35, -.6], sunC: [1, .9, .75], sunI: 2.4, sky: { zen: [.2, .26, .4], mid: [.45, .52, .62], hor: [.85, .8, .7] }, hemi: [[.55, .6, .7], [.25, .24, .22], .9], fog: [.6, .62, .65, .012], glow: .5 },
    dry: { sun: [-.4, .75, -.4], sunC: [1, .96, .88], sunI: 3.4, sky: { zen: [.18, .38, .7], mid: [.45, .64, .88], hor: [.88, .88, .86] }, hemi: [[.7, .76, .86], [.5, .44, .34], 1.2], fog: [.86, .86, .84, .006], glow: .3 } };
  const A = VIEW === 'scale' ? AIR.noonClear : AIR[D.open], SUN = new THREE.Vector3(...A.sun).normalize(); glowLevel(A.glow);
  scene.fog = new THREE.FogExp2(new THREE.Color(...A.fog.slice(0, 3)), A.fog[3] * (Q.get('far') ? .35 : 1));
  const sun = new THREE.DirectionalLight(new THREE.Color(...A.sunC), A.sunI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .005;
  scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...A.hemi[0]), new THREE.Color(...A.hemi[1]), A.hemi[2])); skyDome(scene, SUN, A.sky);
  const sunBox = (cx, cz, half) => { sun.position.copy(SUN).multiplyScalar(30).add(new THREE.Vector3(cx, 0, cz)); sun.target.position.set(cx, 0, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: .5, far: 90 }); sun.shadow.camera.updateProjectionMatrix(); };
  // the ground by the specimen's place
  const GR = { litter: [[.24, .19, .11], [.16, .2, .09]], fen: [[.14, .18, .1], [.2, .22, .12]], bank: [[.18, .24, .1], [.22, .2, .12]], snow: [[.86, .88, .92], [.78, .82, .88]], needles: [[.24, .17, .1], [.18, .14, .09]],
    scree: [[.34, .34, .35], [.26, .26, .28]], dune: [[.74, .58, .38], [.66, .5, .32]], shore: [[.72, .64, .5], [.6, .56, .48]] };
  const g0 = VIEW === 'scale' ? GR.dune : GR[D.ground], gh = (x, z) => VIEW === 'scale' ? 0 : fbm(x * .06 + 3, z * .06 + 7, 3) * .5 - .25 - (D.ground === 'fen' ? .05 : 0);
  { const S = 200, N = 200, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, gh(x, z)); const t = Math.min(1, Math.max(0, fbm(x * .5, z * .5, 3) + .5)); col.set(g0[0].map((v, j) => v + (g0[1][j] - v) * t), i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; scene.add(m); }
  const post = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: 0x3a3028 }), w = new THREE.MeshStandardMaterial({ color: 0xe8e0c8 });
    post.add(new THREE.Mesh(new THREE.BoxGeometry(.03, 1.8, .03).translate(0, .9, 0), m)); for (let i = 1; i <= 18; i++) post.add(new THREE.Mesh(new THREE.BoxGeometry(i % 5 ? .05 : .09, .006, .036).translate(0, i * .1, 0), i % 5 ? m : w)); scene.add(post); }
  function label(text, sub, x, y, z, w = .6) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const k = c.getContext('2d');
    k.fillStyle = 'rgba(20,16,12,.85)'; k.beginPath(); k.roundRect(4, 4, 504, 120, 18); k.fill(); k.fillStyle = '#f3ead6'; k.font = '600 50px Georgia, serif'; k.textAlign = 'center'; k.fillText(text, 256, 60);
    k.fillStyle = '#c8b898'; k.font = 'italic 30px Georgia, serif'; k.fillText(sub, 256, 102); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(w, w / 4, 1); s.position.set(x, y, z); s.renderOrder = 9; scene.add(s); }
  const ITEMS = STATS.items = [], people = [];
  const put = (k, state, x, z, ry = 0) => { const o = specimen(k, state); o.group.position.set(x, gh(x, z), z); o.group.rotation.y = ry; scene.add(o.group); ITEMS.push({ key: k, state, tris: o.tris, draws: o.draws, top: o.top, spread: o.spread }); return o; };
  if (VIEW === 'field') {
    const far = +(Q.get('far') || 0);
    // its place: water for the orchid's pool and the reed's bank, the sea for the salt; the place's own trees behind
    if (D.ground === 'fen' || D.ground === 'bank' || D.ground === 'shore') { const w = new THREE.Mesh((D.ground === 'shore' ? new THREE.PlaneGeometry(400, 160) : new THREE.CircleGeometry(2.6, 40)).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: D.ground === 'shore' ? 0x3a6a78 : 0x1a2a30, roughness: .06, metalness: .4 }));
      w.position.set(D.ground === 'shore' ? 0 : -1.2, -.12, D.ground === 'shore' ? -90 : -3.2); scene.add(w); }
    const o = put(KIND, 'open', .18, 0, .4), b = put(KIND, 'bud', -.32 - o.spread * .3, .1, 1.1);
    // a patch is 2 to 4 plants (specCell): two more open ones behind
    put(KIND, 'open', .9, -1.1, 2.2); put(KIND, 'bud', -1.0, -1.6, .2);
    if (['forest', 'autumn'].some(b => (D.biomes || []).includes(b)) || D.ground === 'needles') { const T = treeKit(SUN), L = []; reseed(31); for (let i = 0; i < 30; i++) { const a = (rnd() - .5) * 3, d = 5 + rnd() * 30, x = Math.sin(a) * d, z = -Math.cos(a) * d; L.push([x, gh(x, z), z, .45 + rnd() * .4, rnd() * 6, new THREE.Color(D.ground === 'needles' ? .45 : .8, D.ground === 'needles' ? .6 : .85, .55).multiplyScalar(.8 + rnd() * .3), rnd() < .6 ? 0 : 1]); }
      T.plant(scene, L); }
    post.position.set(-1.25, gh(-1.25, -1.2), -1.2); people.push([1.7, -2.6, -.6, PEOPLE[D.island], 'field:' + KIND]);
    const dz = Math.max(1.3, o.top * 2.2 + .9); label(D.name, WHEN[D.open].replace('It opens ', 'opens ').replace(/\.$/, ''), .0, Math.max(o.top, .12) + .1 + dz * .08, .05, dz * .3);
    if (far) { cam.fov = 30; cam.position.set(1.2, gh(1.2, far) + 1.65, far); cam.lookAt(0, .3, 0); }
    else { cam.fov = 46; const d = Math.max(1.3, o.top * 2.2 + .9); cam.position.set(.35, gh(.35, d) + 1.1, d); cam.lookAt(-.1, Math.max(.12, o.top * .5), -.3); }
    sunBox(0, -1, 6); STATS.place = D.ground; STATS.hour = D.open;
  } else {
    // scale: the nine open in a row, their buds before them, labelled with their heights
    let x = 0; const keys = Object.keys(SPECS);
    for (const k of keys) { const o = specimen(k, 'open'); x += Math.max(.3, o.spread * .55); o.group.position.set(x, 0, 0); scene.add(o.group); ITEMS.push({ key: k, state: 'open', tris: o.tris, draws: o.draws, top: o.top, spread: o.spread });
      const b = put(k, 'bud', x, .45); label(SPECS[k].name, o.top.toFixed(2) + ' m open · ' + b.top.toFixed(2) + ' m shut', x, Math.max(o.top, .25) + .14 + (ITEMS.length % 4 === 2 ? .26 : 0), 0, .56); x += Math.max(.3, o.spread * .55); }
    post.position.set(-.4, 0, 0); people.push([x + .45, .1, -.3, 'gatelander', 'scale:g'], [x + 1.1, .1, -.3, 'markman', 'scale:m'], [x + 1.75, .1, -.3, 'aurennais', 'scale:a']);
    const mid = (x + 1.9 - .6) / 2, half = (x + 2.5) / 2; cam.fov = 30; const hf = Math.atan(Math.tan(cam.fov * Math.PI / 360) * W / H); cam.position.set(mid, 1.05, half / Math.tan(hf) + 1); cam.lookAt(mid, .85, 0); sunBox(mid, 0, half + 2);
  }
  if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
  cam.updateProjectionMatrix(); STATS.view = VIEW; STATS.kind = KIND; STATS.specTris = ITEMS.reduce((a, o) => a + o.tris, 0);
  const comp = makeComposer(R, scene, cam, { bloom: A.glow > 1 ? .34 : .2, bloomT: .82, sat: 1.04, vig: .26 }); R.info.autoReset = !STILL;
  (Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
    for (const [x, z, ry, kind, seed] of people) { const G = rollGenome(seed, { people: kind, g: /:a|aurenne/.test(seed) ? 1 : 0 }); G.dress = { ...G.dress, shield: false, spear: false };
      const p = makePerson(G); p.root.position.set(x, p.root.position.y + gh(x, z), z); p.root.rotation.y = ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      STATS.people.push({ kind, height: +statureOf(G).toFixed(3) }); }
  }).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => { R.info.reset(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; });
}
