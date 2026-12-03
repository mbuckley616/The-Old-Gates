// The Wildbloom Fens (the concept artist, 3 Dec 2026; backlog L5, OG-099): fens.js's fen on a Gatelands summer afternoon.
// ?mode=togher|boardwalk|drawn (A planks on the peat, B a boardwalk on posts, C as drawn: the way forks and sinks, the art's flowers and mist),
// &cam=wide|way|flowers|scale|far|fork (or x,y,z,tx,ty,tz), &nopeople. Gatelanders stand on the way, at the bench and in the margin, for the scale.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, makeRenderer, makeComposer, buildTextures, skyDome, clouds, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { fens, FN_MODES } from './fens.js';

const MODE = FN_MODES[Q.get('mode')] ? Q.get('mode') : 'boardwalk', CAM = Q.get('cam') || 'wide';
// late July, mid-afternoon: soft warm sun, a damp haze (air.js's Gatelands B)
const L = { sun: [-.5, .42, .6], sunC: [1, .9, .76], sunI: 2.9, sky: { zen: [.14, .3, .6], mid: [.4, .57, .82], hor: [.82, .85, .88] }, hemi: [[.62, .72, .86], [.28, .3, .18], 1.2], fog: [.78, .82, .85, MODE === 'drawn' ? .0034 : .0024] };
const R = makeRenderer(.86), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .05, 30000); buildTextures();
const SUN = new THREE.Vector3(...L.sun).normalize();
scene.fog = new THREE.FogExp2(new THREE.Color(...L.fog.slice(0, 3)), L.fog[3]);
const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunC), L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0003; sun.shadow.normalBias = .04;
scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...L.hemi[0]), new THREE.Color(...L.hemi[1]), L.hemi[2]));
skyDome(scene, SUN, L.sky); reseed(7); clouds(scene, SUN, { n: 16, d0: 1600, dw: 5000, y0: 380 });
function sunBox(cx, cy, cz, half) { sun.position.copy(SUN).multiplyScalar(400).add(new THREE.Vector3(cx, cy, cz)); sun.target.position.set(cx, cy, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 1000 }); sun.shadow.camera.updateProjectionMatrix(); }

const w = fens({ mode: MODE }); scene.add(w.group);
// the water mirrors the sky: a PMREM of the dome, as gates.js's Uisce
{ const sk = new THREE.Scene(), dome = skyDome(sk, SUN, L.sky); if (dome) dome.scale.setScalar(1 / 400); const pm = new THREE.PMREMGenerator(R); w.water.envMap = pm.fromScene(sk, 0, .1, 200).texture; w.water.needsUpdate = true; }
const V = w.view[CAM] || w.view.wide; cam.fov = CAM === 'flowers' || CAM === 'scale' ? 55 : CAM === 'far' ? 42 : 50; cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix(); const half = { wide: 140, far: 260, fork: 80 }[CAM] || 40; const look = new THREE.Vector3(V[3], V[4], V[5]).lerp(cam.position, CAM === 'wide' || CAM === 'far' ? .7 : .4); sunBox(look.x, 0, look.z, half);
Object.assign(STATS, { mode: MODE, fenTris: w.tris, fenDraws: w.draws, flowers: w.flowers, counts: w.counts, way: w.way, trees: w.group.userData.trees });
const comp = makeComposer(R, scene, cam, { bloom: .22, bloomT: .9, bloomR: .5, sat: MODE === 'drawn' ? 1.14 : 1.06, vig: .26 });
R.info.autoReset = !STILL;
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  [['way', 0], ['bench', 1], ['margin', 0]].forEach(([k, g]) => { const s = w.stand[k]; if (k === 'bench' && MODE === 'togher') return;
    const G = rollGenome('fens:' + k, { people: 'gatelander', g }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G), y = s.y ?? Math.max(-.25, w.ground(s.x, s.z)); p.root.position.set(s.x, p.root.position.y + y, s.z); p.root.rotation.y = s.ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push({ at: k, height: +statureOf(G).toFixed(3) }); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  R.info.reset(); const t0 = performance.now(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
