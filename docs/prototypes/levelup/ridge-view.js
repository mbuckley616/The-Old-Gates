// The Shattered Ridge (the concept artist, 2 Dec 2026; backlog L5, OG-099): ridge.js's ridge on a Gatelands afternoon.
// ?mode=worn|split|drawn (A weather's work, B split with one impossible element, C as drawn with the span),
// &cam=wide|track|gap|crest|far (or x,y,z,tx,ty,tz), &nopeople. Gatelanders stand on the track, at the hero's foot and on the pass, for the scale.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, makeRenderer, makeComposer, buildTextures, skyDome, clouds, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { ridge, RG_MODES } from './ridge.js';

const MODE = RG_MODES[Q.get('mode')] ? Q.get('mode') : 'split', CAM = Q.get('cam') || 'wide';
// the Gatelands' afternoon after air.js's B: soft, warm, a little haze
const L = { sun: [-.55, .36, .55], sunC: [1, .88, .72], sunI: 3.0, sky: { zen: [.12, .27, .58], mid: [.36, .54, .82], hor: [.8, .84, .88] }, hemi: [[.62, .72, .86], [.3, .3, .2], 1.15], fog: [.76, .8, .84, .0016] };
const R = makeRenderer(.86), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 30000); buildTextures();
const SUN = new THREE.Vector3(...L.sun).normalize();
scene.fog = new THREE.FogExp2(new THREE.Color(...L.fog.slice(0, 3)), L.fog[3]);
const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunC), L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0003; sun.shadow.normalBias = .05;
scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...L.hemi[0]), new THREE.Color(...L.hemi[1]), L.hemi[2]));
skyDome(scene, SUN, L.sky); reseed(5); clouds(scene, SUN, { n: 14, d0: 1800, dw: 5000, y0: 420 });
function sunBox(cx, cy, cz, half) { sun.position.copy(SUN).multiplyScalar(500).add(new THREE.Vector3(cx, cy, cz)); sun.target.position.set(cx, cy, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix(); }

const w = ridge({ mode: MODE }); scene.add(w.group);
const V = w.view[CAM] || w.view.wide; cam.fov = CAM === 'gap' || CAM === 'track' ? 58 : CAM === 'far' ? 40 : 50; cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix(); const half = { wide: 260, far: 420, crest: 160 }[CAM] || 90; sunBox(V[3], V[4], V[5], half);
Object.assign(STATS, { mode: MODE, ridgeTris: w.tris, ridgeDraws: w.draws, spires: w.spires, tallest: w.tallest, span: w.span, gap: w.gap, trees: w.group.userData.trees });
const comp = makeComposer(R, scene, cam, { bloom: .26, bloomT: .88, bloomR: .5, sat: 1.06, vig: .28 });
R.info.autoReset = !STILL;
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  [['track', 0], ['foot', 1], ['crest', 0]].forEach(([k, g], i) => { const G = rollGenome('ridge:' + k, { people: 'gatelander', g }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G), s = w.stand[k]; p.root.position.set(s.x, p.root.position.y + w.ground(s.x, s.z), s.z); p.root.rotation.y = s.ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push({ at: k, height: +statureOf(G).toFixed(3) }); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  R.info.reset(); const t0 = performance.now(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
