// The Eldertree Vale (the concept artist, 6 Dec 2026; backlog L5, OG-099): eldertree.js's vale, its arch and its standing stone.
// ?mode=old|elder|drawn (A an old wood, B the elders at the oldest real size with one riding the arch, C as drawn: beyond nature, shafts and motes),
// &cam=wide|arch|stone|scale|far (or x,y,z,tx,ty,tz), &nopeople. Two Gatelanders walk the path toward the arch, one stands by the stone, one under an elder.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, makeRenderer, makeComposer, buildTextures, skyDome, clouds, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { eldertree, ET_MODES, SUNDIR } from './eldertree.js';

const MODE = ET_MODES[Q.get('mode')] ? Q.get('mode') : 'elder', CAM = Q.get('cam') || 'wide', DRAWN = MODE === 'drawn';
// a summer afternoon, the sun beyond the stone; C's air is thicker and gold
const L = DRAWN
  ? { sunC: [1, .84, .58], sunI: 3.6, sky: { zen: [.16, .3, .56], mid: [.5, .6, .72], hor: [.92, .84, .66] }, hemi: [[.66, .7, .58], [.22, .2, .1], 1.0], fog: [.62, .6, .44, .0075], exp: .95 }
  : { sunC: [1, .9, .72], sunI: 3.3, sky: { zen: [.14, .3, .58], mid: [.4, .56, .78], hor: [.8, .84, .8] }, hemi: [[.6, .7, .72], [.2, .22, .12], 1.0], fog: [.5, .57, .5, .0048], exp: .9 };
const R = makeRenderer(L.exp), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, W / H, .05, 30000); buildTextures();
scene.fog = new THREE.FogExp2(new THREE.Color(...L.fog.slice(0, 3)), L.fog[3] * (CAM === 'far' ? .35 : 1));
const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunC), L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0003; sun.shadow.normalBias = .05;
scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...L.hemi[0]), new THREE.Color(...L.hemi[1]), L.hemi[2]));
skyDome(scene, SUNDIR, L.sky); reseed(13); clouds(scene, SUNDIR, { n: 12, d0: 1600, dw: 4000, y0: 400 });
function sunBox(cx, cy, cz, half) { sun.position.copy(SUNDIR).multiplyScalar(300).add(new THREE.Vector3(cx, cy, cz)); sun.target.position.set(cx, cy, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }

const w = eldertree({ mode: MODE }); scene.add(w.group);
const V = w.view[CAM] || w.view.wide; cam.fov = CAM === 'far' ? 40 : CAM === 'scale' ? 56 : 54; cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix(); const half = { far: 220, wide: 80 }[CAM] || 55; const look = new THREE.Vector3(V[3], V[4], V[5]).lerp(cam.position, .4); sunBox(look.x, look.y, look.z, half);
Object.assign(STATS, { mode: MODE, valeTris: w.tris, valeDraws: w.draws, elders: w.elders, oaks: w.oaks, counts: w.counts, shafts: w.shafts, motes: w.motes, arch: w.arch, stone: w.stone });
const comp = makeComposer(R, scene, cam, { bloom: DRAWN ? .45 : .22, bloomT: DRAWN ? .78 : .9, bloomR: .55, sat: DRAWN ? 1.08 : 1.04, vig: .34, warm: DRAWN ? [1.1, 1.0, .84] : undefined });
R.info.autoReset = !STILL;
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  [['walk1', 0], ['walk2', 1], ['stone', 1], ['elder', 0]].forEach(([k, g]) => { const s = w.stand[k];
    const G = rollGenome('eldertree:' + k, { people: 'gatelander', g }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G); p.root.position.set(s.x, p.root.position.y + w.ground(s.x, s.z), s.z); p.root.rotation.y = s.ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push({ at: k, height: +statureOf(G).toFixed(3) }); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  R.info.reset(); const t0 = performance.now(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
