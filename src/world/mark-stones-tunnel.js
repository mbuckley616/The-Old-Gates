/* global THREE */
/* The first miners' tunnel, and the charge (Session 4046; the Mark's piece 15, stone's places: docs/regions/the-mark.md, "Stone's moves").

   SEEN      from anywhere on the ledges: green light that comes and goes in the chinks of a fall of rock, on the gallery's west side. Before it, on a sledge with its ropes broken, lies what
             they tried to open it with: a piece of the gate of stone
   ONCE      the stone gives the charge. The fall is before you, and it goes
   IN EARNEST the tunnel is straight, and blocked three times more. As the second fall goes, the roof begins to come down behind you, a little faster than a charge (`ROOF.pace` against
             `CLOCH.run.speed`), from `ROOF.lead` metres behind. Whoever stops is thrown back out of it, bruised and never killed, and what came down has shut it again
   FOR GOOD  `mark:stones:tunnel`: what was loose is down, and the way stands open. At its end is where the first miners were shut in, and a door on the hill that they had not quite reached

   A fall is a mesh and a box, broken by a body that is charging (`runK`, game/stoneway.js) and by nothing else. Nothing is saved but the end of it */
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { earnStone } from '../game/earned.js';
import { theirs } from '../game/challenge.js';
import { fadeTo } from '../game/play.js';
import { CLOCH, Stone } from '../game/stoneway.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { RoomMesher, finish } from './ironhaven-rooms-light.js';
import { adamant, crystal, deeprock, swell, worn } from './mark-mine-crystal.js';
import { GREEN, bar, crag, lump, rock, seen } from './mark-mine-hall.js';
import * as P from './mark-mine-plan.js';
import { AWAKE } from './mark-stones-plan.js';

const { ID, GALLERY: Y, TUN, SHUT } = P, V3 = THREE.Vector3, _a = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _e = new THREE.Euler();
export const OPEN = 'mark:stones:tunnel', ROOF = { pace: 12, lead: 6, hurt: 0.15 };
const isOpen = () => !!flag(OPEN), RAM = { x: -28.4, z: -12.6, yaw: Math.PI / 2 - 0.62 };
export const DOOR = { x: -94, z: 488.6, y: 60, yaw: Math.PI };
const frac = (v) => v - Math.floor(v), hash = (a, b = 0, c = 0) => frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453), WOOD = [0x4a3f34, 0x3e342b, 0x544738];

/* ---------------- built ---------------- */
const falls = [], strewn = [], flying = []; let rubble = null, thrown = null, chinks = null, stone = null;
/* the shape of it, cut across: from the floor on the one side over the roof to the floor on the other */
const RIB = [[-1.95, -0.1], [-2.2, 1.4], [-1.55, 2.85], [0, 3.4], [1.5, 2.9], [2.15, 1.45], [1.95, -0.1]];
const rib = (i, x) => { const q = RIB[i], w = 0.17 * (swell(x * 0.7 + i * 3.1, i * 1.7, 5) - 0.35); return [x + (hash(i, Math.round(x * 3), 9) - 0.5) * 0.5, Y + q[1] * (q[1] > 0 ? 1 + w * 0.7 : 1), TUN.z + q[0] * (1 + w)]; };
export function* build(g, zone, out) {
  const M = new RoomMesher(4146, 0), W = new RoomMesher(4147, 2.4), A = new RoomMesher(4148, 0), lamps = [];
  /* the tunnel, by lengths of two metres */
  const n = 28, X = (k) => lerp(TUN.x0 - 0.2, TUN.x1 - 0.3, k / n);
  for (let k = 0; k < n; k++) { const x0 = X(k), x1 = X(k + 1); for (let i = 0; i < 6; i++) crag(M, rib(i, x0), rib(i + 1, x0), rib(i + 1, x1), rib(i, x1), [0, i > 1 && i < 4 ? -1 : 0, i < 2 ? 1 : i > 3 ? -1 : 0]); for (const s of [-1, 0, 1]) { const f = (x, a) => [x, Y + 0.02 + 0.07 * (swell(x * 0.9, a + 7, 6) - 0.5), TUN.z + a * 0.7]; crag(M, f(x0, s * 2 - 1), f(x0, s * 2 + 1), f(x1, s * 2 + 1), f(x1, s * 2 - 1), [0, 1, 0]); } }
  /* the wall of the hollow round its mouth */
  { const R = [[-4, -0.4], [-4, 2.4], [-3, 5.4], [0, 5.6], [3, 5.4], [4, 2.4], [4, -0.4]]; for (let i = 0; i < 6; i++) { const a = rib(i, TUN.x0 - 0.2), b = rib(i + 1, TUN.x0 - 0.2), r = (q) => [TUN.x0 + 0.1 + 0.5 * hash(q[0], q[1]), Y + q[1], TUN.z + q[0]]; crag(M, a, b, r(R[i + 1]), r(R[i]), [1, 0, 0]); } }
  yield;
  /* their timber: a frame at the mouth, and one every six metres, of which some have given */
  const frame = (x, gone) => { for (const s of [-1, 1]) if (!(gone & (s < 0 ? 1 : 2))) bar(W, [x, Y - 0.2, TUN.z + s * 1.72], [x, Y + 2.86, TUN.z + s * 1.5], 0.13, WOOD[1]); if (gone < 3) bar(W, [x, Y + (gone & 1 ? 1.7 : 2.9), TUN.z - 1.75], [x, Y + (gone & 2 ? 1.9 : 2.9), TUN.z + 1.75], 0.15, WOOD[0]); };
  for (const s of [-1.8, 1.8]) bar(W, [-33.5, Y - 0.2, TUN.z + s], [-33.5, Y + 3.2, TUN.z + s], 0.24, 0x3e3226); bar(W, [-33.5, Y + 3.2, TUN.z - 2.4], [-33.5, Y + 3.0, TUN.z + 2.4], 0.27, 0x3e3226);
  [-40, -53.5, -56.5, -67, -71, -82.5, -86.5].forEach((x, i) => frame(x, [0, 1, 0, 2, 0, 1, 0][i])); for (let x = -36; x > TUN.x1; x -= 1.1) W.ink(WOOD[1], SURF.wood, 0.1).box(x, Y + 0.05, TUN.z, 0.1, 0.045, 0.62); 
  /* adamant in its walls: a splinter here and there by the mouth, and more and more of it */
  for (let i = 0; i < 46; i++) { const k = Math.sqrt((i + 0.6) / 46), x = lerp(-38, TUN.x1 + 1, k), s = i % 2 ? 1 : -1, y = 0.3 + 2 * hash(i, 1), big = (0.16 + 0.5 * hash(i, 2) ** 2) * (0.55 + 0.75 * k); crystal(A, null, { at: [x, Y + y, TUN.z + s * (2.2 - 0.18 * Math.abs(y - 1.4))], axis: [hash(i, 3) - 0.5, hash(i, 4) * 0.9 - 0.2, -s], h: big, r: big * 0.2, seed: 400 + i, n: 5 }); if (i % 4 === 0) lamps.push({ x, y: Y + y, z: TUN.z + s * 1.3, p: 2.4 + 6 * k, reach: 9 }); }
  yield;
  yield* room(M, W, A, zone, lamps, out); g.add(daylight); yield;
  /* each fall, a mesh of its own over a box of its own */
  TUN.falls.forEach((x, i) => {
    const F = new RoomMesher(4150 + i, 0), g0 = new THREE.Group(); let k = 0; for (const [u, h, r] of [[-1.25, 0.4, 0.8], [0, 0.45, 0.95], [1.25, 0.4, 0.85], [-0.75, 1.35, 0.72], [0.65, 1.45, 0.8], [-1.45, 2.05, 0.55], [0.05, 2.35, 0.66], [1.4, 2.25, 0.55]]) { lump(F, x + 0.25, Y + h, TUN.z + u, r, 340 + i * 20 + k, 0.05); lump(F, x - 0.75, Y + h * 0.95 + 0.15, TUN.z - u * 0.95, r * 1.02, 440 + i * 20 + k++, 0.05); }
    for (let q = 0; q < 5; q++) lump(F, x + 1.3 + hash(q, i, 60) * 1.1, Y + 0.08, TUN.z - 1.6 + hash(q, i, 61) * 3.2, 0.14 + hash(q, i, 62) * 0.18, 320 + i * 9 + q, 0.05); bar(F, [x + 0.9, Y + 0.1, TUN.z - 1.3], [x + 0.5, Y + 2.7, TUN.z + 0.9], 0.12, WOOD[i % 3]);
    const m = finish(F, 'mark:stones:fall', { lamps: i ? lamps : [{ x: -31, y: -20.6, z: -6, p: 18, reach: 16 }], panes: [], occ: [], base: [0.06, 0] }, i ? deeprock : rock); g0.add(m); g.add(g0); falls.push({ x, g: g0, box: zone.box(x - 0.25, TUN.z, 1.35, 2.3, 0, Y - 1, Y + 3.5), down: false });
  }); yield;
  /* the light in the chinks of the first, and the breath of it on the ground */
  { const o = [], q = []; const sliver = (u, h, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), x = TUN.falls[0] + 0.98 + 0.1 * hash(u, h); for (const [e, f] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const p = e * l, r = f * w; o.push(x, Y + h + p * s + r * c, TUN.z + u + p * c - r * s); q.push(e, f); } };
    [[-0.62, 0.95, 0.5, 0.42, 0.05], [0.63, 0.9, 2.5, 0.42, 0.055], [-0.05, 1.42, 1.5, 0.36, 0.05], [-1.15, 1.5, 1.1, 0.34, 0.05], [1.28, 1.52, 2.0, 0.36, 0.05], [-0.62, 2.08, 0.3, 0.36, 0.05], [0.66, 2.24, 2.8, 0.34, 0.05], [0.0, 2.95, 0.05, 0.5, 0.045]].forEach((v) => sliver(...v)); const I = []; for (let i = 0; i < o.length / 3; i += 4) I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); b.setAttribute('e', new THREE.Float32BufferAttribute(q, 2)); b.setIndex(I);
    chinks = new THREE.Mesh(b, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: 'attribute vec2 e; varying vec2 vE; void main(){ vE = e; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uK; varying vec2 vE; void main(){ float d = max(0.0, 1.0 - abs(vE.x) - abs(vE.y)); gl_FragColor = vec4(vec3(0.5, 2.6, 1.5) * uK * (0.25 + d) * smoothstep(0.0, 0.25, d), 1.0); }' })); chinks.name = 'mark:stones:chinks'; chinks.renderOrder = 6; falls[0].g.add(chinks); }
  /* what the roof lets go as it comes down: each to its own place along the sides, where it lies for good */
  { const r = rng('mark:stones:rubble'), geo = pebble(), N = 90; rubble = new THREE.InstancedMesh(geo, dull(), N); for (let i = 0; i < N; i++) { const s = r() < 0.5 ? -1 : 1, k = 0.16 + 0.34 * r() ** 2; strewn.push({ x: lerp(-40, TUN.x1 + 1.5, (i + r()) / N), z: TUN.z + s * (1.78 - 0.55 * r()), k, r: r() * 6.28, y: 3, v: 0, state: 0 }); } rubble.name = 'mark:stones:rubble'; rubble.frustumCulled = false; g.add(rubble);
    thrown = new THREE.InstancedMesh(geo, dull(), 48); thrown.name = 'mark:stones:thrown'; thrown.frustumCulled = false; g.add(thrown); for (let i = 0; i < 48; i++) flying.push({ on: false, p: new V3(), v: new V3(), k: 1, a: 0 }); }
  worn(M); yield; const L = { lamps, panes: [], occ: [], base: [0.05, 0] };
  for (const [m, name, mat] of [[M, 'rock', deeprock], [W, 'timber', deeprock], [A, 'adamant', adamant]]) { const q = finish(m, 'mark:stones:tunnel-' + name, mat === adamant ? { ...L, lamps: [...lamps, { x: -98, y: Y + 3, z: -6, p: 40, reach: 24 }], base: [0.25, 0] } : L, mat); q.castShadow = false; g.add(q); yield; }
  deeprock.userData.u.uLampCol.value.set(0.5, 1.15, 0.8); deeprock.userData.u.uSkyIn.value.set(0, 0, 0);
  /* what they used for a ram: the stone, roped on a sledge, and drawn back to one side out of the way of the run */
  { const S0 = new RoomMesher(4160, 2), c = Math.cos(RAM.yaw), s = Math.sin(RAM.yaw), at = (u, h, v) => [RAM.x + u * c + v * s, Y + h, RAM.z - u * s + v * c]; for (const v of [-0.62, 0.62]) { bar(S0, at(-2.5, 0.16, v), at(2.3, 0.16, v), 0.13, WOOD[2]); bar(S0, at(2.3, 0.16, v), at(3.0, 0.62, v), 0.11, WOOD[2]); } for (const u of [-2.1, -1.1, 0, 1.1, 2]) bar(S0, at(u, 0.34, -0.85), at(u, 0.34, 0.85), 0.09, WOOD[0]);
    for (const v of [-0.6, 0.6]) { let p = at(3.0, 0.5, v); for (let i = 1; i < 9; i++) { const q = at(3 + i * 0.42, 0.05, v * (1 + 0.35 * Math.sin(i * 1.4 + v)) + 0.25 * Math.sin(i * 0.9)); bar(S0, p, q, 0.035, 0x8a7a5e, SURF.plain); p = q; } }
    const m = finish(S0, 'mark:stones:sledge', { lamps: [{ x: -31, y: -20.6, z: -6, p: 18, reach: 16 }, { x: -14.2, y: -20.8, z: -8, p: 24, reach: 24 }], panes: [], occ: [], base: [0.1, 0] }, rock); g.add(m); zone.box(RAM.x, RAM.z, 2.6, 0.8, RAM.yaw, Y - 1, Y + 0.42); }
  stone = earnStone({ id: 'mark:stones:charge', zone: ID, x: RAM.x, z: RAM.z, y: Y + 0.36, yaw: RAM.yaw, move: 'cloch:sprint', form: 'small', grown: 0.25, r: 2.6, when: () => !!flag(AWAKE), then: () => G.emit('note', 'Run at the fall, from a way off') });
  put();
}
/* where they were shut in: a hole they went on making. Three graves of stones with a pick at the head of each; a coat on the fourth pick, which stands in the rock by the door */
function* room(M, W, A, zone, lamps, out) {
  const cx = (SHUT.x0 + SHUT.x1) / 2, cz = (SHUT.z0 + SHUT.z1) / 2, hx = (SHUT.x1 - SHUT.x0) / 2 + 0.25, hz = (SHUT.z1 - SHUT.z0) / 2 + 0.25, N = 32, R = 5;
  const p = (i, j) => { const a = (i % N) / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.abs(c) ** 6 + Math.abs(s) ** 6, 1 / 6), out_ = 1 + 0.045 * (swell((i % N) * 0.7, j * 1.3, 8) - 0.35), up = [-0.1, 1.5, 3.1, 4.5, 5.4][j], inn = [1, 1.03, 0.98, 0.8, 0.42][j]; return [cx + c * k * hx * inn * out_, Y + up + (j > 1 ? 0.5 * (swell(i % N, j, 11) - 0.5) : 0), cz + s * k * hz * inn * out_]; };
  for (let j = 0; j + 1 < R; j++) for (let i = 0; i < N; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1), mz = (a[2] + b[2]) / 2, mx = (a[0] + b[0]) / 2; if (mx > cx + hx * 0.8 && Math.abs(mz - TUN.z) < 1.6 && j < 2) continue; crag(M, a, b, c, d, [cx - mx, j > 2 ? -9 : 0, cz - mz]); } for (let i = 0; i < N; i++) { const a = p(i, R - 1), b = p(i + 1, R - 1), t = [cx, Y + SHUT.h, cz]; crag(M, a, b, t, t, [0, -1, 0]); }
  for (let x = SHUT.x0 - 0.5; x < SHUT.x1 + 0.2; x += 2.2) for (let z = SHUT.z0 - 0.5; z < SHUT.z1 + 0.4; z += 2.2) { const f = (a, b) => [a, Y + 0.02 + 0.06 * (swell(a, b, 6) - 0.5), b]; crag(M, f(x, z), f(x + 2.2, z), f(x + 2.2, z + 2.2), f(x, z + 2.2), [0, 1, 0]); }
  yield;
  /* the adamant they were shut in with, and dug round */
  [[-101.6, -10.6, 3.7, 0.62, [0.18, 1, 0.12]], [-102.7, -9.3, 2.5, 0.42, [-0.3, 1, 0.35]], [-100.2, -11.8, 2.3, 0.36, [0.5, 1, -0.05]], [-94.4, -1.0, 2.9, 0.46, [0.1, 1, -0.32]], [-95.7, -0.4, 1.7, 0.3, [-0.45, 1, -0.2]], [-93.2, -12.4, 1.6, 0.26, [0.2, 1, 0.5]], [-104.6, -2.2, 1.5, 0.25, [0.5, 1, -0.4]]].forEach(([x, z, h, r, axis], i) => { crystal(A, zone, { at: [x, Y - 0.15, z], axis, h, r, seed: 480 + i }); lamps.push({ x, y: Y + h * 0.6, z, p: 5 + h * 3.2, reach: 15 }); });
  for (let i = 0; i < 26; i++) { const a = hash(i, 71) * 6.28, x = cx + Math.cos(a) * hx * 0.95, z = cz + Math.sin(a) * hz * 0.95; if (x < SHUT.x0 + 2 && Math.abs(z + 6.5) < 2.6 || x > SHUT.x1 - 1.6 && Math.abs(z - TUN.z) < 2.6) continue; crystal(A, null, { at: [x, Y + 0.3 + 2.6 * hash(i, 72), z], axis: [-Math.cos(a), hash(i, 73) - 0.2, -Math.sin(a)], h: 0.3 + 0.7 * hash(i, 74), r: 0.09, seed: 500 + i, n: 5 }); }
  out.glows.push({ x: -101, y: Y + 1.6, z: -9.6, r: 0.5, reach: 13, dark: 0, color: [0.25, 0.8, 0.5] }, { x: -94.6, y: Y + 1.4, z: -1.6, r: 0.4, reach: 10, dark: 0, color: [0.22, 0.7, 0.45] });
  yield;
  for (const [i, x] of [[0, -97.2], [1, -99.4], [2, -101.6]]) { for (let k = 0; k < 15; k++) lump(M, x + (hash(k, i, 1) - 0.5) * 0.95, Y + 0.08 + 0.2 * (1 - Math.abs(k / 7 - 1)) * (k % 2), -2.9 + (k / 14 - 0.5) * 2.0, 0.17 + 0.1 * hash(k, i, 2), 520 + i * 20 + k, 0.05); zone.box(x, -2.9, 0.55, 1.1, 0, Y - 1, Y + 0.36); pick(W, [x, Y, -1.6], [0.05 - 0.05 * i, 1, 0.12], [1, 0, 0]); }
  /* the last pick, in the rock beside the door, with a coat hung on it; a lamp gone out; a roll of blankets */
  pick(W, [SHUT.x0 + 0.95, Y + 1.25, -9.3], [0.75, 0.32, 0.1], [0.3, 1, 0], 0.72); W.ink(0x3c3428, SURF.cloth, 0.1); for (const [y, a, b, d] of [[1.36, 0.24, 0.2, 0.12], [1.02, 0.3, 0.22, 0.11], [0.68, 0.33, 0.2, 0.09]]) W.box(SHUT.x0 + 1.18, Y + y, -9.24, d, b, a, 0.15); W.ink(0x33343a, SURF.plain, 0.05).drum(SHUT.x0 + 1.3, Y, -8.4, 0.11, 0.09, 0.2, 7); W.ink(0x5a4a38, SURF.cloth, 0.1).log(-94.6, Y + 0.17, -10.9, 0.18, 0.75, 7, 0.4);
  /* the door: what they had dug to, and the hill's own light in the cracks round it */
  const z = TUN.z, x = SHUT.x0 + 0.42; for (const s of [-1.05, 1.05]) bar(W, [x, Y - 0.1, z + s], [x, Y + 2.5, z + s], 0.16, WOOD[2]); bar(W, [x, Y + 2.5, z - 1.35], [x, Y + 2.5, z + 1.35], 0.18, WOOD[2]); M.ink(0x111113, SURF.plain, 0); seen(M, [x - 0.1, Y, z - 1], [x - 0.1, Y, z + 1], [x - 0.1, Y + 2.45, z + 1], [x - 0.1, Y + 2.45, z - 1], [1, 0, 0]);
  { const v = new Mesher(4161); v.ink(0xffffff, SURF.plain, 0); for (const [u, h, a, l] of [[-0.4, 1.2, 1.2, 0.95], [0.35, 1.5, 1.75, 0.8], [0.1, 0.5, 0.3, 0.55], [0.55, 0.8, 1.3, 0.5], [-0.75, 2.0, 0.6, 0.3]]) { const c = Math.cos(a) * l, s = Math.sin(a) * l, w = 0.035; v.quad([x - 0.06, Y + h - s, z + u - c - w], [x - 0.06, Y + h - s, z + u - c + w], [x - 0.06, Y + h + s, z + u + c + w], [x - 0.06, Y + h + s, z + u + c - w]); } const m = v.mesh('mark:stones:daylight'); m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 2.1), side: THREE.DoubleSide }); m.castShadow = false; daylight = m; }
  lamps.push({ x: x + 1.2, y: Y + 1.4, z, p: 6, reach: 9 });
}
let daylight = null;
function pick(M, at, axis, across, l = 1.0) { const q = Math.hypot(...axis), u = axis.map((v) => v / q), e = at.map((v, i) => v + u[i] * l); bar(M, at, e, 0.035, WOOD[2]); const c = Math.hypot(...across), n = across.map((v) => v / c * 0.36); bar(M, e.map((v, i) => v - n[i]), e.map((v, i) => v + n[i]), 0.04, 0x3a3a3e, SURF.plain); }
const pebble = () => { const g = new THREE.IcosahedronGeometry(1, 0), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = 0.72 + 0.5 * hash(x.toFixed(2) * 7, y.toFixed(2) * 5, z.toFixed(2) * 3); A.setXYZ(i, x * k, y * k * 0.72, z * k); } g.computeVertexNormals(); return g; };
let dull_ = null; const dull = () => dull_ || (dull_ = new THREE.MeshLambertMaterial({ color: 0x46474c, side: THREE.DoubleSide, flatShading: true }));

/* ---------------- what happens in it ---------------- */
const run = { on: false, x: 0, noise: 0, who: null, back: 0, wins: 0, caught: 0 };
export const Tunnel = { falls, run, get stone() { return stone; }, OPEN, ROOF, reset: () => shut(true) };
/* as the save has it */
function put() { run.who = S.w; run.on = false; const o = isOpen(); falls.forEach((f, i) => stand(f, !o && !(i === 0 && flag(OPEN + ':0')))); for (const q of strewn) { q.state = o ? 2 : 0; q.y = o ? 0 : 3; q.v = 0; } lay(); }
function stand(f, up) { f.down = !up; f.g.visible = up; f.box.dead = !up; }
/* the falls shut again, by what came down; never on top of one who is there */
function shut(all) { const x = G.player.pos.x; falls.forEach((f, i) => { if (all || i) if (Math.abs(x - f.x) > 2.4) stand(f, true); }); for (const q of strewn) { q.state = 0; q.y = 3; q.v = 0; } run.on = false; lay(); }
function lay() { strewn.forEach((q, i) => { const s = q.state ? q.k : 0.0001; _m.compose(_a.set(q.x, Y + q.y + q.k * 0.3, q.z), _q.setFromEuler(_e.set(q.r + q.y * 2, q.r * 3, 0)), _s.set(s, s, s)); rubble.setMatrixAt(i, _m); }); rubble.instanceMatrix.needsUpdate = true; }
const heard = (n, x, v = 1) => G.sound && G.sound.play(n, { x, y: Y + 1.5, z: TUN.z }, v), dust = (x, n, sp = 2) => { const F = G.fx; if (F) for (let i = 0; i < n; i++) F.soft.emit(x + (Math.random() - 0.5) * 2, Y + 0.2 + Math.random() * 2.6, TUN.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * sp, Math.random() * sp * 0.4, (Math.random() - 0.5) * sp, 1 + Math.random() * 1.1, 0.34, 0.36, 0.37, 0.37, 0.4, 0.05, 1.3, 1); };
/* one broken: it flies the way you were going */
function smash(i, p) {
  const f = falls[i], d = Math.sign(p.vel.x) || -1; stand(f, false); Stone.hitT = G.t; heard('mm_fall', f.x); G.sound?.play('rock_hit', { vol: 1.4, pitch: 0.7, at: p.pos }); G.cam?.shake(0.6); dust(f.x, 34, 5); let n = 0;
  for (const q of flying) { if (q.on || n > 21) continue; n++; q.on = true; q.k = 0.14 + 0.36 * Math.random() ** 1.6; q.a = Math.random() * 6; q.p.set(f.x + (Math.random() - 0.5) * 1.6, Y + 0.3 + Math.random() * 2.4, TUN.z + (Math.random() - 0.5) * 3); q.v.set(d * (5 + Math.random() * 11), 1 + Math.random() * 4.5, (q.p.z - TUN.z) * 1.6 + (Math.random() - 0.5) * 3); }
  G.emit('rammed', i); if (i === 1 && !run.on && !isOpen()) { run.on = true; run.x = p.pos.x + ROOF.lead; run.noise = 0; heard('mm_knock', p.pos.x + 4); }
}
export function tick(p, dt) {
  if (!falls.length) return; if (run.who !== S.w) put();
  /* the light in the chinks, slow, as if something breathed behind it */
  chinks.material.uniforms.uK.value = 0.55 + 0.45 * Math.sin(G.t * 0.8) * Math.sin(G.t * 0.31 + 1);
  if (!falls[0].down && G.fx && Math.random() < dt * 5 && Math.hypot(p.pos.x + 33, p.pos.z - TUN.z) < 45) G.fx.soft.emit(TUN.falls[0] + 1.2, Y + 0.4 + Math.random() * 2, TUN.z + (Math.random() - 0.5) * 2.6, 1.4 + Math.random(), 0.1, (Math.random() - 0.5) * 0.4, 1.8, 0.1, 0.4, 0.5, 0.45, 0.18, 0, 0.3, 0.8);
  /* somebody charging into one */
  const C = G.schools, sp = Math.hypot(p.vel.x, p.vel.z); if (C && C.charges && !p.dead && Stone.runK > 0.25 && sp > CLOCH.run.hit && Math.abs(p.pos.y - Y) < 1.5 && Math.abs(p.pos.z - TUN.z) < 2.4) falls.forEach((f, i) => { const d = f.x - p.pos.x; if (!f.down && d * p.vel.x > 0 && Math.abs(d) < 2.5) smash(i, p); });
  for (const q of flying) if (q.on) { q.v.y -= 20 * dt; q.p.addScaledVector(q.v, dt); q.a += dt * 7; if (q.p.y < Y + q.k * 0.4) { q.p.y = Y + q.k * 0.4; q.v.y *= -0.25; q.v.x *= 0.5; q.v.z *= 0.5; if (Math.abs(q.v.x) < 0.6) q.on = null; } if (Math.abs(q.p.z - TUN.z) > 1.8) { q.p.z = TUN.z + Math.sign(q.p.z - TUN.z) * 1.8; q.v.z *= -0.3; } } else if (q.on === null && (q.k -= dt * 0.25) <= 0.01) q.on = false;
  flying.forEach((q, i) => { const s = q.on === false ? 0.0001 : q.k; _m.compose(q.p, _q.setFromEuler(_e.set(q.a, q.a * 0.7, 0)), _s.set(s, s, s)); thrown.setMatrixAt(i, _m); }); thrown.instanceMatrix.needsUpdate = true;
  if (run.on) roof(p, dt);
  if (run.on || strewn.some((q) => q.state === 1)) { for (const q of strewn) { if (q.state === 0 && run.on && q.x > run.x) q.state = 1; if (q.state === 1) { q.v += 24 * dt; q.y -= q.v * dt; if (q.y <= 0) { q.y = 0; q.state = 2; } } } lay(); }
}
/* the roof, coming down after you */
function roof(p, dt) {
  run.x -= ROOF.pace * dt; dust(run.x + 1, Math.ceil(dt * 170), 3); run.noise -= dt; if (run.noise <= 0) { run.noise = 0.3; heard('mm_fall', run.x + 2, 0.9); G.cam?.shake(0.22); } const x = p.pos.x, inn = P.inTun(x, p.pos.z);
  if (inn && x > run.x - 0.2 && !run.back) { caught(p); return; }
  if (run.x > TUN.x1 + 0.5) return; run.on = false; heard('mm_fall', TUN.x1 + 2, 1.2); G.cam?.shake(0.6); dust(TUN.x1 + 1.5, 30, 4);
  if (P.inShut(x, p.pos.z) || x < TUN.x1 + 4) { run.wins++; falls.forEach((f) => stand(f, false)); for (const q of strewn) if (!q.state) q.state = 1; setFlag(OPEN); G.emit('note', 'The loose rock is down. The tunnel is open.'); G.emit('save'); } else shut(false);
}
function caught(p) {
  run.back = 1; run.caught++; run.on = false; G.control = false; p.hp = Math.max(1, p.hp - p.hpMax * ROOF.hurt * theirs()); G.emit('playerHurt'); say('hurt', p.pos); G.cam?.shake(0.7);
  fadeTo(1, 0.18, () => { run.back = 0; p.pos.set(-30.6, Y + 0.02, TUN.z); p.vel.set(0, 0, 0); p.yaw = Math.PI / 2; G.cam.snap(p); shut(false); stand(falls[0], false); G.control = true; dust(TUN.falls[1] + 3, 20, 3); G.emit('note', 'The roof came down on you. Do not stop.'); fadeTo(0, 0.7); });
}
/* the door on the hill, once the way to it is open */
export const doors = (out, name) => [
  { id: ID + ':dug-out', zone: ID, x: SHUT.x0 + 1.2, z: TUN.z, y: Y, r: 1.8, label: 'Break through to the hillside', door: true, when: isOpen, act: (q, play) => out(play, { x: DOOR.x, z: DOOR.z + 2, y: DOOR.y, yaw: DOOR.yaw }, 'The Mark') },
  { id: ID + ':dug-in', zone: 'mark', x: DOOR.x, z: DOOR.z + 0.7, y: DOOR.y, r: 1.8, label: 'Go in: the first miners’ tunnel', door: true, when: isOpen, act: (q, play) => play.enterZone(ID, { x: SHUT.x0 + 1.7, z: TUN.z, yaw: -Math.PI / 2, y: Y + 0.02, name }) },
];
void smooth; void clamp; void GREEN;
