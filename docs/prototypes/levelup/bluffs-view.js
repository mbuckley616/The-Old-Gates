// The Stormcoast Bluffs (the concept artist, 7 Dec 2026; backlog L5, OG-099's fifth panel, and P10b's Coastal Cliffs): bluffs.js's coast.
// ?mode=game|bluffs|drawn (A the coast as the game lays it, B the bluffs at a real coast's size, C as drawn), &cam=wide|arch|scale|wreck|far
// (or x,y,z,tx,ty,tz), &nopeople. Two Gatelanders walk the cliff path over the cove, one stands on the headland's brink, one at the ruin's gate.
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, reseed, makeRenderer, makeComposer, buildTextures, skyDome, clouds, run } from './common.js';
import { loadPack, makePerson, rollGenome, statureOf } from './people.js';
import { bluffs, BL_MODES, SUNDIR } from './bluffs.js';

const MODE = BL_MODES[Q.get('mode')] ? Q.get('mode') : 'bluffs', CAM = Q.get('cam') || 'wide', DRAWN = MODE === 'drawn';
// a late afternoon in summer, the sun low over the sea in the west; C's air is the panel's gold
const L = DRAWN
  ? { sunC: [1, .8, .56], sunI: 3.5, sky: { zen: [.14, .26, .52], mid: [.46, .54, .7], hor: [.98, .8, .6] }, hemi: [[.64, .68, .72], [.24, .2, .12], .95], fog: [.7, .64, .52, .0016], exp: .95 }
  : { sunC: [1, .9, .74], sunI: 3.3, sky: { zen: [.12, .28, .58], mid: [.38, .54, .78], hor: [.8, .84, .86] }, hemi: [[.6, .68, .78], [.2, .22, .14], 1.0], fog: [.62, .7, .78, .0011], exp: .9 };
const R = makeRenderer(L.exp), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .1, 30000); buildTextures();
scene.fog = new THREE.FogExp2(new THREE.Color(...L.fog.slice(0, 3)), L.fog[3] * (CAM === 'far' ? .5 : 1));
const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunC), L.sunI); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .08;
scene.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(...L.hemi[0]), new THREE.Color(...L.hemi[1]), L.hemi[2]));
skyDome(scene, SUNDIR, L.sky); reseed(17); clouds(scene, SUNDIR, { n: 16, d0: 1800, dw: 5000, y0: 420 });
function sunBox(cx, cy, cz, half) { sun.position.copy(SUNDIR).multiplyScalar(600).add(new THREE.Vector3(cx, cy, cz)); sun.target.position.set(cx, cy, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix(); }

const w = bluffs({ mode: MODE }); scene.add(w.group);
const V = w.view[CAM] || w.view.wide; cam.fov = { far: 40, scale: 58, wreck: 55 }[CAM] || 50; cam.position.set(V[0], V[1], V[2]); cam.lookAt(V[3], V[4], V[5]);
if (Q.get('cam') && Q.get('cam').includes(',')) { const c = Q.get('cam').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
cam.updateProjectionMatrix(); const half = { far: 420, wide: 260, arch: 140 }[CAM] || 120; const look = new THREE.Vector3(V[3], V[4], V[5]).lerp(cam.position, CAM === 'wide' || CAM === 'far' ? .25 : .4); sunBox(look.x, look.y, look.z, half);
Object.assign(STATS, { mode: MODE, coastTris: w.tris, coastDraws: w.draws, H: w.H, ruinPad: w.Hs, arch: w.arch, stacks: w.stacks, counts: w.counts, wreck: w.wreck, wreckBox: w.wreckBox });
const comp = makeComposer(R, scene, cam, { bloom: DRAWN ? .35 : .2, bloomT: DRAWN ? .82 : .9, bloomR: .55, sat: DRAWN ? 1.1 : 1.04, vig: .3, warm: DRAWN ? [1.08, 1.0, .86] : undefined });
R.info.autoReset = !STILL;
(Q.has('nopeople') ? Promise.reject('nopeople') : loadPack('mh/')).then(() => { STATS.people = [];
  [['path1', 0], ['path2', 1], ['brink', 0], ['gate', 1]].forEach(([k, g]) => { const s = w.stand[k];
    const G = rollGenome('bluffs:' + k, { people: 'gatelander', g }); G.dress = { ...G.dress, shield: false, spear: false };
    const p = makePerson(G); p.root.position.set(s.x, p.root.position.y + w.ground(s.x, s.z), s.z); p.root.rotation.y = s.ry; scene.add(p.root); p.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    STATS.people.push({ at: k, height: +statureOf(G).toFixed(3) }); });
}).catch(e => { if (e !== 'nopeople') { STATS.err = String(e); console.error(e); } }).finally(() => {
  R.info.reset(); const t0 = performance.now(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls; STATS.ms = Math.round(performance.now() - t0); });
