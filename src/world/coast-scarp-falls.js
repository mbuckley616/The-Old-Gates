/* global THREE */
/* The falls of the Gilded Coast (Session 3702): the upper river goes over the scarp's edge, 82 m to a pool on a ledge, and
   over the ledge's lip, 83 m more, to the gorge the lower river begins in. The land under them is `FALLS` in coast-plan.js.
   Behind the upper water the cliff's foot is dry, and there is a room cut in the rock with one wide arch, so that the
   country is seen from it through the falling river. One comes to it on foot by the path along the face, or by glider.
   Every number is a first guess */
import { rng, smooth } from '../core/util.js';
import * as Land from './land.js';
import * as P from './coast-plan.js';
import { Mesher, SURF } from './kit.js';
import { fallsMaterial } from './cascade.js';
import { under } from './under.js';
import { gloomVolume } from '../render/gloom.js';
import { GLOWS } from './cavedark.js';
import { U, lambert } from '../render/shared.js';
import { ICE } from './coast-scarp-ice.js';

const F = P.FALLS, UPW = P.UP;
/* one fall toward +x: from [x0, y0], leaving at `v0` metres a second and dropping free to `y1`, `w` wide at the lip */
function fall(B, o) {
  const G9 = 9.8, R = rng('coast-falls:' + o.id), land = Math.sqrt(2 * (o.y0 - o.y1) / G9);
  for (let k = 0; k < 7; k++) {
    const sheet = k === 0, off = sheet ? 0 : (k - 3.5) / 2.6 + R.range(-0.08, 0.08), ph = R.range(0, 6.28), v1 = o.v0 * (sheet ? 1 : R.range(0.92, 1.1)), u0 = R.range(0, 400);
    let run = 0, py = null, px = null, n = 0, tau = -5 / v1;
    while (true) {
      const x = o.x0 + v1 * tau, y = o.y0 - 0.5 * G9 * Math.max(0, tau) ** 2, fell = o.y0 - y, w = o.w + Math.min(fell, 80) * 0.04;
      const cz = F.z + off * w * 0.5 + (sheet ? 0 : Math.sin(fell * 0.07 + ph) * 0.8 + Math.sin(fell * 0.23 + ph * 3) * 0.3);
      const half = (sheet ? 0.5 : R.range(0.14, 0.2) * (0.8 + 0.5 * Math.sin(fell * 0.1 + ph * 2) ** 2)) * w;
      if (py !== null) run += Math.hypot(x - px, y - py); py = y; px = x;
      const xo = x + (sheet ? 0 : 0.16 + 0.07 * k), st = Math.min(G9 * Math.max(0, tau) / v1 / 2.5, 1) * 0.999 + k * 4, kc = Math.abs(tau) < 0.25 ? 0.6 : 0;
      B.pos.push(xo, y, cz + half, xo + 0.1, y, cz, xo, y, cz - half); B.uv.push(k, run + u0, k + 0.5, run + u0, k + 1, run + u0); B.steep.push(st, st, st); B.kick.push(kc, kc, kc);
      if (n > 0) { const b = B.pos.length / 3 - 3, a = b - 3; B.idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
      if (y <= o.y1 + 0.05) break;
      tau += 1.6 / Math.max(G9 * Math.max(0, tau), v1); n++;
    }
  }
  /* the foam where it lands */
  const cx = o.x0 + o.v0 * land + 1, c = B.pos.length / 3, RINGS = 6, SEG = 26, rx = o.foam[0], rz = o.foam[1], base = o.y1 + 0.06;
  const at = (x, z) => Math.max(Land.heightAt(x, z), base);
  B.pos.push(cx, at(cx, F.z), F.z); B.uv.push(0, 0); B.steep.push(36); B.kick.push(0);
  for (let i = 1; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const a = j / SEG * Math.PI * 2, r = i / RINGS, x = cx + Math.cos(a) * rx * r * (Math.cos(a) > 0 ? 1 : 0.55), z = F.z + Math.sin(a) * rz * r;
    B.pos.push(x, at(x, z), z); B.uv.push(j / SEG * 3, r); B.steep.push(36); B.kick.push(0);
    if (j > 0) { const p = c + 1 + (i - 1) * (SEG + 1) + j; if (i === 1) B.idx.push(c, p, p - 1); else { const q = p - (SEG + 1); B.idx.push(q - 1, p, p - 1, q - 1, q, p); } }
  }
  return cx;
}
/* the mist that stands at the foot of each, for the eye that is far off: the particles near by are drawn only within a
   hundred and fifty metres. Sheets that turn to face whoever looks, gone by the time one is close */
let MIST = null;
function mist(list) {
  const pos = [], uv = [], mid = [], seed = [], idx = [], R = rng('coast-falls-mist');
  for (const [x, y, w, h] of list) for (let i = 0; i < 4; i++) { const c = [x + R.range(-4, 5), y + h * R.range(0.24, 0.42), F.z + R.range(-0.4, 0.4) * w], n = pos.length / 3, W = w * R.range(0.8, 1.15), T = h * R.range(0.7, 1.1), q = R(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...c); mid.push(a * W, b * T); uv.push(a, b); seed.push(q); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); geo.setAttribute('aOff', new THREE.Float32BufferAttribute(mid, 2)); geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-545, 45, F.z), 110);
  MIST = MIST || lambert({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, {
    key: 'falls-mist', vpars: 'attribute vec2 aOff; attribute float aSeed; varying float vSeed; varying vec2 vMuv; varying float vFar;',
    vmain: 'vMuv = uv; vSeed = aSeed; { vec3 e = normalize(vec3(cameraPosition.x - position.x, 0.0, cameraPosition.z - position.z)); transformed += vec3(e.z, 0.0, -e.x) * aOff.x + vec3(0.0, aOff.y, 0.0); vFar = smoothstep(70.0, 220.0, distance(cameraPosition, position)); }',
    fpars: 'uniform sampler2D noiseTex; varying float vSeed; varying vec2 vMuv; varying float vFar;',
    fcolor: `{ float n = texture2D(noiseTex, vec2(vMuv.x * 0.21 + vSeed, vMuv.y * 0.17 - uTime * 0.012)).r, r = length(vMuv); diffuseColor.rgb = vec3(0.62, 0.68, 0.72);
      diffuseColor.a = vFar * smoothstep(1.0, 0.15, r + (n - 0.5) * 1.1) * 0.17; }`,
  });
  const m = new THREE.Mesh(geo, MIST); m.name = 'coast:scarp:mist'; m.renderOrder = 3; m.matrixAutoUpdate = false; return m;
}
export function buildFalls(g) {
  const B = { pos: [], uv: [], steep: [], kick: [], idx: [] }, smokes = [], pool = UPW.ledge.y;
  const a = fall(B, { id: 'upper', x0: F.lip - 1, y0: UPW.river + 0.12, y1: pool, v0: 4, w: 20, foam: [10, 15] });
  const b = fall(B, { id: 'lower', x0: F.edge + 0.6, y0: pool + 0.12, y1: 0, v0: 3.4, w: 13.5, foam: [16, 14] });
  const geo = new THREE.BufferGeometry(), f = (n, k) => new THREE.Float32BufferAttribute(n, k);
  geo.setAttribute('position', f(B.pos, 3)); geo.setAttribute('uv', f(B.uv, 2)); geo.setAttribute('aSteep', f(B.steep, 1)); geo.setAttribute('aKick', f(B.kick, 1)); geo.setIndex(B.idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, fallsMaterial()); m.name = 'coast:scarp:falls'; m.renderOrder = 2; m.matrixAutoUpdate = false; g.add(m);
  g.add(mist([[a + 3, pool, 20, 21], [b + 3, 0, 25, 30]]));
  for (const [x, y] of [[a, pool], [b, 0]]) for (const q of [[0, 0, 3, 3], [1, -5, 2, 2.4], [1, 5, 2, 2.4], [6, 0, 1.6, 3.4]]) smokes.push({ x: x + q[0], y: y + 0.8, z: F.z + q[1], k: q[2], s: q[3], mist: true });
  return smokes;
}

/* ---------------- the room behind the water ----------------
   a pocket under the land (world/collide.js, a `pit` with a `top`), as the caves behind the other two falls are */
export const ROOM = { x0: -589, x1: -579.4, z: F.z, hz: 4.6, y: F.ledge + 0.2, wall: 2.9, rise: 2.2, arch: 2.2, spring: 2.0, top: 93 };
const Q = ROOM, FRONT = -577.2;
/* the cliff's skin is taken away behind the front's masonry, a little wider than the arch */
export const roomHoles = () => [{ x: -579, z: Q.z, hx: 1.6, hz: Q.arch + 0.7, yaw: 0, top: Q.y + Q.spring + Q.arch + 0.6 }];
under({ id: 'coast-falls-room', zone: 'coast', kind: 'cave', size: 12, box: [Q.x0 - 1, Q.x1 + 1.5, Q.z - Q.hz - 1, Q.z + Q.hz + 1],
  at(x, y) { return y > Q.top || y < Q.y - 3 ? null : { k: smooth(Q.x1 + 1, Q.x1 - 2.5, x), keep: 'falls', kept: 0.75 }; } });

export function buildRoom(g, zone) {
  const M = new Mesher(3702), R = rng('coast-falls-room'), cx = (Q.x0 + Q.x1) / 2, hx = (Q.x1 - Q.x0) / 2, y = Q.y, WALL = 0x8d8472, ROCK = 0x6d675b;
  M.at(0, 0, 0, 0);
  M.ink(0x7f7868, SURF.slab, 0.06).box((Q.x0 + FRONT) / 2 + 0.2, y - 0.3, Q.z, (FRONT - Q.x0) / 2 + 0.4, 0.3, Q.hz + 0.2);
  /* the back wall, and the low door in it: the way on into the rock (coast-scarp-ice.js; Session 3811) */
  const D = ICE.door, zl = Q.z - Q.hz - 0.5, zr = Q.z + Q.hz + 0.5; M.ink(WALL, SURF.stone, 0.05);
  for (const [a, b] of [[zl, D.z - D.hw], [D.z + D.hw, zr]]) M.box(Q.x0 - 0.5, y + 2.6, (a + b) / 2, 0.5, 2.7, (b - a) / 2, 0, 0.7);
  M.box(Q.x0 - 0.5, y + (D.h + 5.3) / 2, D.z, 0.5, (5.3 - D.h) / 2, D.hw, 0, 0.7);
  M.ink(0xa49a84, SURF.block, 0.06).box(Q.x0 - 0.42, y + D.h + 0.16, D.z, 0.52, 0.2, D.hw + 0.34); for (const s of [-1, 1]) M.box(Q.x0 - 0.42, y + D.h / 2, D.z + s * (D.hw + 0.13), 0.5, D.h / 2, 0.16);
  M.ink(WALL, SURF.stone, 0.05); for (const s of [-1, 1]) M.box(cx, y + Q.wall / 2, Q.z + s * (Q.hz + 0.5), hx + 0.4, Q.wall / 2 + 0.05, 0.5, 0, 0.7);
  /* the vault, seen from under, and three ribs across it */
  const N = 12, vault = (k, r = 0) => { const a = Math.PI * k / N; return [y + Q.wall + Math.sin(a) * (Q.rise - r), Q.z - Math.cos(a) * (Q.hz - r)]; };
  for (let i = 0; i < 4; i++) for (let k = 0; k < N; k++) { const a = vault(k), b = vault(k + 1), xa = Q.x0 + hx * 2 * i / 4, xb = Q.x0 + hx * 2 * (i + 1) / 4; M.ink(WALL, SURF.stone, 0.08); M.quad([xa, a[0], a[1]], [xb, a[0], a[1]], [xb, b[0], b[1]], [xa, b[0], b[1]], 0.6, 0.9, 0.85, 0.5); }
  for (const x of [Q.x0 + 1.4, cx, Q.x1 - 1.4]) { M.ink(0xa49a84, SURF.block, 0.06); for (let k = 0; k < N; k++) { const p = vault(k, 0.02), q = vault(k + 1, 0.02), P2 = vault(k, 0.34), q2 = vault(k + 1, 0.34), l = x - 0.24, h = x + 0.24; M.quad([l, P2[0], P2[1]], [h, P2[0], P2[1]], [h, q2[0], q2[1]], [l, q2[0], q2[1]], 0.75, 0.75, 0.75, 0.75); M.quad([h, p[0], p[1]], [h, q[0], q[1]], [h, q2[0], q2[1]], [h, P2[0], P2[1]]); M.quad([l, q[0], q[1]], [l, p[0], p[1]], [l, P2[0], P2[1]], [l, q2[0], q2[1]]); } for (const s of [-1, 1]) M.box(x, y + Q.wall / 2, Q.z + s * (Q.hz - 0.12), 0.24, Q.wall / 2, 0.16).box(x, y + Q.wall, Q.z + s * (Q.hz - 0.16), 0.34, 0.12, 0.26); }
  /* the front: the wall the arch is cut in, both its faces and its reveal, set standing a stride out of the cliff */
  { const xa = FRONT, xb = Q.x1, a = Q.arch, sp = y + Q.spring, top = y + Q.wall + Q.rise + 0.2, S = 10, pt = (k) => { const t = Math.PI * k / S; return [sp + Math.sin(t) * a, Q.z - Math.cos(t) * a]; };
    M.ink(0xa49a84, SURF.stone, 0.05); for (const s of [-1, 1]) M.box((xa + xb) / 2, (y + sp) / 2, Q.z + s * (a + (Q.hz + 0.4 - a) / 2), (xa - xb) / 2, (sp - y) / 2, (Q.hz + 0.4 - a) / 2);
    for (let k = 0; k < S; k++) { const p = pt(k), q = pt(k + 1);
      M.quad([xa, p[0], p[1]], [xa, top, p[1]], [xa, top, q[1]], [xa, q[0], q[1]]); M.quad([xb, q[0], q[1]], [xb, top, q[1]], [xb, top, p[1]], [xb, p[0], p[1]]);
      M.quad([xa, p[0], p[1]], [xa, q[0], q[1]], [xb, q[0], q[1]], [xb, p[0], p[1]], 0.8, 0.8, 0.6, 0.6); }
    for (const s of [-1, 1]) M.box((xa + xb) / 2, (sp + top) / 2, Q.z + s * (a + (Q.hz + 0.4 - a) / 2), (xa - xb) / 2, (top - sp) / 2, (Q.hz + 0.4 - a) / 2); }
  { const x = FRONT + 0.05, S = 11; M.ink(0xb3a88f, SURF.block, 0.08); for (let k = 0; k < S; k++) { const g2 = 0.03, t = (n) => Math.PI * n / S, pt = (n, rr) => [x, y + Q.spring + Math.sin(t(n)) * rr, Q.z + Math.cos(t(n)) * rr], a = pt(k + g2, Q.arch), b = pt(k + g2, Q.arch + 0.55), c = pt(k + 1 - g2, Q.arch + 0.55), d = pt(k + 1 - g2, Q.arch); M.quad(a, d, c, b); }
    M.ink(0xa49a84, SURF.slab, 0.06).box(FRONT - 0.5, y + Q.wall + Q.rise + 0.3, Q.z, 0.75, 0.16, Q.hz + 0.65); for (const s of [-1, 1]) M.box(FRONT - 0.3, y + 1.2, Q.z + s * (Q.hz + 0.1), 0.6, 1.5, 0.5); }
  /* what is in it: a stone bench against the wall, a table worn hollow, a cold hearth, wood stacked dry, jars */
  M.ink(0x9b917c, SURF.block, 0.08).box(-582.9, y + 0.24, Q.z - 4.1, 1.2, 0.24, 0.3).box(-582.9, y + 0.52, Q.z - 4.1, 1.35, 0.06, 0.38);
  M.box(-583.6, y + 0.36, Q.z + 2.9, 0.7, 0.36, 0.34).box(-583.6, y + 0.77, Q.z + 2.9, 1.05, 0.07, 0.6);
  M.ink(0x4a443c, SURF.block, 0.15); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; M.at(-583.2 + Math.cos(a) * 0.55, y + 0.08, Q.z - 0.4 + Math.sin(a) * 0.55, a); M.box(0, 0, 0, 0.14, 0.13, 0.2); } M.at(0, 0, 0, 0); M.ink(0x2a2622, SURF.plain, 0.1).drum(-583.2, y, Q.z - 0.4, 0.48, 0.4, 0.05, 9);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { M.at(-588.2, y + 0.11 + r * 0.19, Q.z + 1.9 + i * 0.22 + r * 0.11, R.range(-0.04, 0.04)); M.ink(0x6a5239, SURF.wood, 0.2).box(0, 0, 0, 0.55, 0.095, 0.1); } M.at(0, 0, 0, 0);
  for (const [x, z, r, h, c] of [[-588.6, 3.9, 0.2, 0.5, 0x9a5f3c], [-587.2, 4.15, 0.16, 0.38, 0x8a5434], [-586.7, 4.0, 0.22, 0.56, 0xa56a45]]) M.ink(c, SURF.plain, 0.06).drum(x, y, Q.z + z, r * 0.6, r, h * 0.6, 10).drum(x, y + h * 0.6, Q.z + z, r, r * 0.45, h * 0.4, 10);
  /* loose rock at the arch's foot, on the shelf */
  for (let i = 0; i < 22; i++) { const s = R() < 0.5 ? -1 : 1, x = R.range(-577.4, -571), z = F.z + s * R.range(3.6, 24), r = R.range(0.12, 0.55), h = Land.heightAt(x, z); if (h > F.ledge + 1 || h < F.ledge - 0.6) continue; M.at(x, h - r * 0.2, z, R.range(0, 6.28)); M.ink(ROCK, SURF.block, 0.18).drum(0, 0, 0, r, r * 0.7, r * 0.8, 6); if (r > 0.42) zone.circle(x, z, r * 0.9, h - 1, h + r * 0.6); }
  M.at(0, 0, 0, 0); g.add(M.mesh('coast:scarp:room'));
  /* what holds a body */
  const under0 = y - 1.6, hz = Q.hz, xf = FRONT;
  zone.pit((Q.x0 + xf) / 2, Q.z, (xf - Q.x0) / 2, Q.arch, 0, under0).top = Q.top; for (const s of [-1, 1]) zone.pit(cx, Q.z + s * (Q.arch + hz) / 2, hx, (hz - Q.arch) / 2 + 0.05, 0, under0).top = Q.top;
  zone.floor((Q.x0 + xf) / 2, Q.z, (xf - Q.x0) / 2 + 0.4, hz + 0.2, 0, (lx, lz) => ((Q.x0 + xf) / 2 + lx > FRONT - 0.1 && Math.abs(lz) > Q.arch ? -1e9 : y));
  for (const [a, b] of [[Q.z - hz - 1.2, D.z - D.hw], [D.z + D.hw, Q.z + hz + 1.2]]) zone.box(Q.x0 - 0.5, (a + b) / 2, 0.5, (b - a) / 2, 0, under0, Q.top + 4); zone.box(Q.x0 - 0.5, D.z, 0.5, D.hw, 0, y + D.h, Q.top + 4); for (const s of [-1, 1]) { zone.box(cx, Q.z + s * (hz + 0.6), hx + 0.6, 0.6, 0, under0, Q.top + 4); zone.box((Q.x1 + FRONT) / 2, Q.z + s * (Q.arch + (hz + 0.4 - Q.arch) / 2), (FRONT - Q.x1) / 2, (hz + 0.4 - Q.arch) / 2, 0, under0, Q.top + 4); }
  zone.box(cx, Q.z, hx + 0.6, hz + 1.2, 0, y + Q.wall + Q.rise, Q.top + 4); for (const s of [-1, 1]) zone.box(cx, Q.z + s * (hz - 0.5), hx, 0.5, 0, y + Q.wall + 0.6, Q.top + 4);
  zone.box((Q.x1 + FRONT) / 2, Q.z, (FRONT - Q.x1) / 2, Q.arch, 0, y + Q.spring + Q.arch * 0.92, Q.top + 4);
  zone.box(-582.9, Q.z - 4.1, 1.35, 0.38, 0, y, y + 0.58); zone.box(-583.6, Q.z + 2.9, 1.05, 0.6, 0, y, y + 0.84); zone.box(-588.2, Q.z + 2.45, 0.6, 0.7, 0, y, y + 0.75);
  /* its dark, and the green day that comes in through the water */
  const deep = () => 0.62 + 0.38 * U.uNight.value;
  gloomVolume({ zone: zone.name, x: (Q.x0 + Q.x1) / 2, z: Q.z, hx: hx + 0.2, hz: hz + 0.2, top: Q.top, dark: deep, mouth: [Q.x1 + 0.6, Q.z], ramp: [0.4, 11] });
  GLOWS.push({ zone: zone.name, x: Q.x1 - 1.6, y: y + 1.6, z: Q.z, glow: true, dark: 1, reach: 16, get r() { const t = U.uTime.value; return 0.6 + 0.08 * Math.sin(t * 2.3) * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 5.1); }, get color() { const k = 1 - U.uNight.value; return [0.62 * k, 0.95 * k, 0.9 * k]; } });
  return { chests: [{ id: 'coast:scarp:falls', zone: 'coast', x: Q.x0 + 1.1, z: Q.z - 0.1, yaw: -Math.PI / 2, up: y - Land.heightAt(Q.x0 + 1.1, Q.z - 0.1), reach: 2 }] };
}
