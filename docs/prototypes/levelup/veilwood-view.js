// The Veilwood (the concept artist, 5 Dec 2026; backlog L5, OG-099): veilwood.js's wood and its chapel.
// ?mode=old|wrong|drawn (A an old wood and nothing more, B the dead ring leaning from the chapel with mist in the dell, C as drawn at dusk),
// &cam=wide|track|ruin|scale|far (or x,y,z,tx,ty,tz), &nopeople. Gatelanders stand on the track, at the chapel's door and by the cross, for the scale.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, makeRenderer, makeComposer, buildTextures, skyDome, clouds, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { veilwood, VW_MODES } from './veilwood.js';

const MODE = VW_MODES[Q.get('mode')] ? Q.get('mode') : 'wrong', CAM = Q.get('cam') || 'wide', DUSK = MODE === 'drawn';
// A and B: a September afternoon, the sun low through the crowns, a green-grey haze; C: dusk, cold, a blue-green haze
const L = DUSK
  ? { sun: [-.7, .1, .45], sunC: [.75, .7, .78], sunI: .9, sky: { zen: [.06, .1, .2], mid: [.18, .26, .36], hor: [.42, .46, .5], glow: [.6, .45, .4] }, hemi: [[.36, .48, .56], [.08, .1, .09], .75], fog: [.2, .27, .29, .014], exp: 1.05 }
  : { sun: [-.62, .32, .52], sunC: [1, .86, .66], sunI: 3.2, sky: { zen: [.14, .28, .56], mid: [.38, .54, .78], hor: [.78, .82, .82] }, hemi: [[.6, .7, .76], [.2, .22, .12], 1.0], fog: [.46, .52, .48, .0062], exp: .9 };
const R = makeRenderer(L.exp), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, W / H, .05, 30000); buildTextures();
const SUN = new THREE.Vector3(...L.sun).normalize();
scene.fog = new THREE.FogExp2(new THREE.Color(...L.fog.slice(0, 3)), L.fog[3] * ((Q.get('cam') || 'wide') === 'far' ? .4 : 1)); /* from over the crowns the haze is the air's, not the wood's */
const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunC), L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0003; sun.shadow.normalBias = .05;
scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...L.hemi[0]), new THREE.Color(...L.hemi[1]), L.hemi[2]));
skyDome(scene, SUN, L.sky); reseed(11); if (!DUSK) clouds(scene, SUN, { n: 12, d0: 1600, dw: 4000, y0: 400 });
function sunBox(cx, cy, cz, half) { sun.position.copy(SUN).multiplyScalar(300).add(new THREE.Vector3(cx, cy, cz)); sun.target.position.set(cx, cy, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 800 }); sun.shadow.camera.updateProjectionMatrix(); }

const w = veilwood({ mode: MODE }); scene.add(w.group);
const V = w.view[CAM] || w.view.wide; cam.fov = CAM === 'ruin' || CAM === 'track' ? 60 : CAM === 'far' ? 40 : 52; cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix(); const half = { far: 220, wide: 90, track: 90 }[CAM] || 45; const look = new THREE.Vector3(V[3], V[4], V[5]).lerp(cam.position, CAM === 'far' ? .3 : .4); sunBox(look.x, look.y, look.z, half);
Object.assign(STATS, { mode: MODE, woodTris: w.tris, woodDraws: w.draws, trees: w.trees, ring: w.ring, mist: w.mist, lights: w.lights, counts: w.counts, chapel: w.chapel });
const comp = makeComposer(R, scene, cam, { bloom: DUSK ? .5 : .2, bloomT: DUSK ? .7 : .9, bloomR: .5, sat: DUSK ? .82 : 1.02, vig: DUSK ? .42 : .3 });
R.info.autoReset = !STILL;
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  [['track', 0], ['door', 1], ['cross', 0]].forEach(([k, g]) => { const s = w.stand[k];
    const G = rollGenome('veilwood:' + k, { people: 'gatelander', g }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G); p.root.position.set(s.x, p.root.position.y + w.ground(s.x, s.z), s.z); p.root.rotation.y = s.ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push({ at: k, height: +statureOf(G).toFixed(3) }); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  R.info.reset(); const t0 = performance.now(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
