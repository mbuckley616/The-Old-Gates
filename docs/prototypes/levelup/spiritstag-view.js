// The spirit stag (the concept artist, 4 Dec 2026; backlog L12, "Animals by the hour"; OG-142, OG-040): spiritstag.js's stag in a clearing
// of a Gatelands oak wood under a half moon, a little after midnight in late September, a Gatelander at the clearing's edge. ?mode=pale|sheen|drawn (A a white hart, B a faint sheen, C as drawn, a stag of light),
// &cam=wide|close|scale|far (or x,y,z,tx,ty,tz), &nopeople.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, rnd, fbm, texPair, makeRenderer, makeComposer, skyDome, treeKit, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { spiritStag, SS_MODES } from './spiritstag.js';

const MODE = SS_MODES[Q.get('mode')] ? Q.get('mode') : 'sheen', CAM = Q.get('cam') || 'wide';
// the moon: a near-full moon 54° up over the viewer's left shoulder, cool; the sky near black with the horizon a little lighter
const MOON = new THREE.Vector3(-.55, .95, .45).normalize();
const R = makeRenderer(1.45), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(CAM === 'close' ? 38 : 48, W / H, .05, 30000);
scene.fog = new THREE.FogExp2(new THREE.Color(.05, .065, .11), .01);
const moon = new THREE.DirectionalLight(new THREE.Color(.62, .72, 1), 1.0); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0003; moon.shadow.normalBias = .03;
moon.position.copy(MOON).multiplyScalar(60).add(new THREE.Vector3(0, 0, -8)); moon.target.position.set(0, 0, -8); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 }); moon.shadow.camera.updateProjectionMatrix();
scene.add(moon, moon.target, new THREE.HemisphereLight(new THREE.Color(.12, .16, .3), new THREE.Color(.04, .04, .045), .6));
skyDome(scene, new THREE.Vector3(-.3, .55, -.78).normalize(), { zen: [.01, .015, .045], mid: [.025, .04, .09], hor: [.06, .08, .14], glow: [.4, .5, .7], glowK: .08, k: .8 });

// ── the clearing: an oval of turf 26 m by 20 m, the stag's side of it a little higher; bracken and leaf litter under the trees ──
const groundH = (x, z) => { const d = Math.hypot(x / 13, (z + 9) / 10); return .35 * fbm(x * .06, z * .06, 3) + Math.max(0, d - 1) * .6 + (z < -9 ? (-9 - z) * .02 : 0); };
const gt = texPair(512, (x, y) => { const n = fbm(x * 24, y * 24, 4) * .5 + .5, m = fbm(x * 5 + 7, y * 5, 3) * .5 + .5, leaf = m > .58 ? 1 : 0, v = .24 + .14 * n; return leaf ? [n, v * 1.0, v * .74, v * .46] : [n, v * .62, v * 1.0, v * .42]; }, 1.6);
gt.map.repeat.set(36, 36); gt.normalMap.repeat.set(36, 36);
{ const g = new THREE.PlaneGeometry(180, 180, 150, 150); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, groundH(P.getX(i), P.getZ(i))); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: gt.map, normalMap: gt.normalMap, roughness: .96 })); m.receiveShadow = true; scene.add(m); }
// the wood round it: oaks and ash (the kit's two kinds), thick past the clearing's edge
{ const T = treeKit(MOON), list = []; reseed(41);
  for (let i = 0; i < 120; i++) { const a = rnd() * Math.PI * 2, d = 1 + rnd() * 2.6, x = Math.cos(a) * 13 * d, z = -9 + Math.sin(a) * 10 * d;
    if (Math.hypot(x / 13, (z + 9) / 10) < 1.15) continue; if (Math.hypot(x + .6, z - .4) < 11) continue; list.push([x, groundH(x, z), z, .85 + rnd() * .5, rnd() * 6, new THREE.Color(.72, .8, .6)]); }
  T.plant(scene, list); STATS.treesPlanted = list.length; }
// bracken and low growth in the clearing's margin: simple fronds, instanced
{ const fr = new THREE.PlaneGeometry(.22, .7, 1, 3); fr.translate(0, .35, 0); const p = fr.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / .7; p.setZ(i, t * t * .25); }
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.1, .15, .06), side: THREE.DoubleSide, roughness: .9 }); const N = 900, im = new THREE.InstancedMesh(fr, m, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); reseed(77); let k = 0;
  for (let i = 0; i < 4000 && k < N; i++) { const x = (rnd() - .5) * 60, z = -9 + (rnd() - .5) * 50, d = Math.hypot(x / 13, (z + 9) / 10); if (d < .8 + rnd() * .35 || d > 2) continue; if (z > 0 && Math.abs(x) < 4) continue;
    e.set(-.2 + rnd() * .3, rnd() * 6.3, 0); q.setFromEuler(e); const s = .7 + rnd() * .7; M.compose(new THREE.Vector3(x, groundH(x, z), z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(k++, M); }
  im.count = k; im.receiveShadow = true; scene.add(im); }

// ── the stag: 14 m off across the clearing, broadside, head turned toward the viewer ──
const STAG = [1.2, -14], st = spiritStag({ mode: MODE }); st.group.position.set(STAG[0], groundH(STAG[0], STAG[1]), STAG[1]); st.group.rotation.y = -Math.PI / 2 + .25; scene.add(st.group);
st.group.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
// the head turned to look: the neck's last bone and the head yawed toward the viewer
{ const C = st.C, nb = C.byName['neck' + (C.B.chains.neck.length - 1)], hb = C.byName.head; if (nb) nb.rotateY(.35); if (hb) hb.rotateY(.25); }
// ── the views ──
const sy = groundH(...STAG);
const V = { wide: [-.6, 1.62, .4, .8, 1.3 + sy, -14], close: [-4.6, 1.7 + sy, -8.2, .8, 1.6 + sy, -14], scale: [-.6, 1.45 + sy, -6.4, -.2, 1.25 + sy, -13.8],
  far: [-2, 2.2, 8, 1, 1.2, -14] }[CAM] || [-.6, 1.62, .4, .8, 1.3, -14];
cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix();
Object.assign(STATS, { mode: MODE, cam: CAM, stagHideTris: st.hideTris, stagTris: st.tris, stagDraws: st.draws, stagHeight: st.height, withers: st.withers, stagLen: st.len, antlerSpan: st.antler, lit: !!st.light });
const comp = makeComposer(R, scene, cam, { bloom: MODE === 'drawn' ? .6 : .42, bloomT: .55, bloomR: .55, sat: .95, vig: .38, cool: [.9, .97, 1.12], warm: [1.0, 1.0, 1.0] });
R.info.autoReset = !STILL;
// the people: a Gatelander at the clearing's near edge, stopped, looking; in the scale view one stands 3 m off the stag's shoulder
const spots = CAM === 'scale' ? [[-1.9, -13.1, 1.75]] : [[-2.1, -2.6, Math.PI - .12]];
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  spots.forEach((s, i) => { const G = rollGenome('spiritstag:' + CAM + ':' + i, { people: 'gatelander', g: 0 }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G); p.root.position.set(s[0], p.root.position.y + groundH(s[0], s[1]), s[1]); p.root.rotation.y = s[2]; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push(+statureOf(G).toFixed(3)); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  comp.render(); R.info.reset(); const t0 = performance.now(); run(comp, cam, { tick: t => { if (!STILL) st.tick(t * .001); } }); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
