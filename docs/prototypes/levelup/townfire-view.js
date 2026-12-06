// The two fire props of townfire.js by moonlight (the look builder, Session 3074): a patch of cobbles before a rendered wall with a
// door and a lit window, the fire basket 3 m out from it and the torch beside the door, people's height marked by a 1.75 m post.
// ?cam=pair (both, from 7 m), basket, torch (close).
import * as THREE from 'three';
import { Q, W, H, STILL, STATS, makeRenderer, makeComposer, buildTextures, mat, worldUV, skyDome, run, reseed } from './common.js';
import { FIRE, fireBasket, wallTorch } from './townfire.js';

const CAM = Q.get('cam') || 'pair', R = makeRenderer(1.1), scene = new THREE.Scene(); buildTextures(); reseed(11);
scene.fog = new THREE.FogExp2(new THREE.Color(.03, .04, .08), .02);
skyDome(scene, new THREE.Vector3(-.3, .5, -.8).normalize(), { zen: [.01, .015, .05], mid: [.03, .04, .1], hor: [.06, .07, .14], glow: [.05, .06, .12] });
const moon = new THREE.DirectionalLight(new THREE.Color(.55, .65, 1), .5); moon.position.set(-10, 20, 12); moon.castShadow = true; scene.add(moon);
scene.add(new THREE.HemisphereLight(new THREE.Color(.12, .15, .3), new THREE.Color(.04, .04, .05), .4));
const box = (w, h, d, m, x, y, z, uv = .5) => { const g = new THREE.BoxGeometry(w, h, d); worldUV(g, uv); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
box(40, .1, 30, mat('flag', { ns: .6, color: 0x9a9488 }), 0, -.05, 5);
box(14, 6, .6, mat('plaster', { ns: .4, color: 0xe8e0d0 }), 0, 3, -.3);
box(1.1, 2.1, .1, new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: .8 }), 0, 1.05, .02);
const win = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .56, .2).multiplyScalar(1.4) })); win.position.set(-3, 1.8, .03); scene.add(win);
box(.08, 1.75, .08, new THREE.MeshStandardMaterial({ color: 0x777777 }), 5.2, .875, 2.5);
const B = fireBasket(THREE, { seed: 3 }); B.g.position.set(2.6, 0, 3.2); scene.add(B.g);
const T = wallTorch(THREE); T.g.position.set(-.85, 0, 0); scene.add(T.g);
const LB = new THREE.PointLight(0xff7a2a, 9, 12, 1.2); LB.position.copy(B.flame).add(B.g.position); LB.castShadow = true; scene.add(LB);
const LT = new THREE.PointLight(0xff7a2a, 4, 7, 1.2); LT.position.copy(T.flame).add(T.g.position); scene.add(LT);
const cam = new THREE.PerspectiveCamera(45, W / H, .05, 500);
const CAMS = { pair: [[1.5, 1.65, 10], [1, 1.3, 0]], basket: [[3.6, 1.6, 5.6], [2.6, 1.05, 3.2]], torch: [[.3, 1.9, 1.9], [-.85, 2.1, .1]] };
const c = CAMS[CAM] || CAMS.pair; cam.position.set(...c[0]); cam.lookAt(...c[1]);
const comp = makeComposer(R, scene, cam, { bloom: .5, bloomR: .45, bloomT: .75, sat: 1.05, vig: .3 });
R.info.autoReset = !STILL;
Object.assign(STATS, { basketTris: B.tris, torchTris: T.tris, FIRE, basketBox: new THREE.Box3().setFromObject(B.g.children[0]).getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)), torchFlame: T.flame.toArray().map(v => +v.toFixed(3)) });
R.info.reset(); run(comp, cam); STATS.tris = R.info.render.triangles; STATS.calls = R.info.render.calls;
