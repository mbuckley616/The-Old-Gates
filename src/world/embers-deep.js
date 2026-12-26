/* global THREE */
/* The Crypt of Embers, its third piece (Session 3641): rooms 6 and 7, THE DRIPPING ROOM AND THE LONG DARK.
   6 the dripping room: water falls from the roof in lines and kills a torch in under a second; a way of dry flags winds between
     them. Two hearths, and so two rooms of the dungeon's side by side: the first stands where the water finds it and burns for
     `WET.burn` seconds; the last, by the way on, is dry. Once the last one burns the first one keeps too.
   7 the long dark: no hearth. Whoever is put down there gets up again. Its far door is heavy: it is leant on for `PUSH.take`
     seconds, and a blow breaks that, so the hall asks for the eight seconds one of them lies. The door is this piece's. Pushed,
     it stands open until you are through and shuts behind you; while the ring is not built (`shut: 'ring'`) it takes you back
     to the last fire instead, as the straight stair will
   Every number is a first guess */
import { RoomMesher, wall, headAt, SURF } from './ironhaven-rooms-light.js';
import { ID, E, ROOMSOF, isShut } from './embers.js';
import { INK, frame, arch, niche, binding, boulder, hearth, put, rib, noise, ready } from './embers-fire.js';
import { way, drawWay } from './embers-way.js';
import { flames } from './ironhaven-rooms-furnace-fire.js';
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { U } from '../render/shared.js';

const PI = Math.PI;
export const WET = { burn: 20, warn: 6, k: 2.2, r: 1.2 };
export const PUSH = { take: 5, stir: 0.7 };
export const W6 = { x0: 46, x1: 67, seam: 58.4, z0: -41, z1: -55, y: -18, low: 0.16, spring: 3, rise: 3, hearth: { x: 53.4, z: -49.6, y: -17.0, r: 0.6 }, last: { x: 63.6, z: -43.6, y: -17.0, r: 0.72 },
  dry: [[50.4, -40.5], [50.4, -45.8], [52.2, -47.9], [55.2, -48.2], [57.4, -52.2], [60.2, -52], [60.6, -46.2], [62.4, -45], [64.6, -45.6], [64.8, -49.5], [67.5, -51]] };
export const W7 = { x0: 91.4, x1: 99.4, z0: -34, z1: 2, y: -34, spring: 2.5, rise: 2.5, door: { x0: 90.4, hz: 1.3, h: 3.9, rise: 1.0 }, piers: [-28, -21, -14, -7] };
const DOWN = way({ o: [W6.x1, -51], ax: [1, 0], len: 28, y0: W6.y, y1: W7.y, n: 52, hz: 2, h: 2.9, rise: 0.95 }), FOOT = way({ o: [95, -51], ax: [1, 0], len: 4.4, y0: W7.y, y1: W7.y, hz: 2, h: 2.9, rise: 0.95 }), PASS = way({ o: [97.2, -49], ax: [0, 1], len: 15, y0: W7.y, y1: W7.y, hz: 1.5, h: 2.7, rise: 0.95 });
const mid = (W6.z0 + W6.z1) / 2, vault6 = (z) => W6.y + W6.spring + W6.rise * Math.sqrt(Math.max(0, 1 - ((z - mid) / 7) ** 2)), cx = (W7.x0 + W7.x1) / 2, vault7 = (x) => W7.y + W7.spring + W7.rise * Math.sqrt(Math.max(0, 1 - ((x - cx) / 4) ** 2));
const toDry = (x, z) => { let m = 99; const D = W6.dry; for (let i = 0; i + 1 < D.length; i++) { const [ax, az] = D[i], bx = D[i + 1][0] - ax, bz = D[i + 1][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))); m = Math.min(m, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return m; };
const in6 = (x, z, pad) => x >= W6.x0 - pad && x < W6.x1 && z <= W6.z0 + (x > 48.4 && x < 52.4 ? 0 : pad) && z >= W6.z1 - pad, in7 = (x, z, pad) => x >= W7.x0 - (Math.abs(z) < 1.3 ? 0 : pad) && x <= W7.x1 + pad && z >= W7.z0 && z <= W7.z1 + pad, inDoor = (x, z, pad) => x >= W7.door.x0 && x < W7.x0 && Math.abs(z) <= W7.door.hz + pad;
/* its ground: dry flags, and everywhere else a hand lower, under water */
const bed = (x, z) => { const d = toDry(x, z), k = Math.min(1, Math.max(0, (d - 0.95) / 0.3)); return W6.y - W6.low * k; };
const DW = { x: 0, y: W7.y, w: 2.6, h: 3.9, rise: 1.0 };
function floor(x, z, pad = 0) { if (in6(x, z, pad)) return bed(x, z); if (DOWN.within(x, z, pad)) return DOWN.floor(x, z); if (FOOT.within(x, z, pad)) return W7.y; if (PASS.within(x, z, pad) || in7(x, z, pad) || inDoor(x, z, pad)) return W7.y; return null; }
function roof(x, z) { if (in6(x, z, 1)) return vault6(z); if (DOWN.within(x, z, 1)) return DOWN.roof(x, z); if (FOOT.within(x, z, 1)) return FOOT.roof(x, z); if (z < W7.z0) return PASS.roof(x, z); return inDoor(x, z, 1) ? headAt(DW, z) : vault7(x); }
/* where the water falls: a staggered grid of lines, and none within a stride of the dry way or on a hearth */
const FALLS = []; { let row = 0; for (let z = W6.z1 + 0.9; z < W6.z0 - 0.5; z += 1.75, row++) for (let x = W6.x0 + 0.9 + (row % 2) * 1.05; x < W6.x1 - 0.5; x += 2.1) { const nx = x + 0.5 * (noise(x, z) - 0.5), nz = z + 0.5 * (noise(z, x) - 0.5); if (toDry(nx, nz) > WET.r + 0.75 && Math.hypot(nx - W6.last.x, nz - W6.last.z) > 2.2) FALLS.push([nx, nz]); } FALLS.push([W6.hearth.x - 0.7, W6.hearth.z - 1.15]); }

function build(g, zone, kit) {
  const out = { fires: [], glows: [], spots: [] }, wet = ROOMSOF.wet, drip = ROOMSOF.drip, dark = ROOMSOF.dark, y = W6.y; build.kit = kit;
  /* ================ [6] the dripping room: two halves, a hearth's stone each ================ */
  const flags = (M, Q, a, b) => {
    const nx = Math.round((b - a) / 1.2), st = 14 / 12, yb = y - W6.low; for (let i = 0; i < nx; i++) for (let k = 0; k < 12; k++) { const x = a + (b - a) * i / nx, x1 = a + (b - a) * (i + 1) / nx, z = W6.z1 + k * st; M.ink((i * 3 + k * 5) % 7 < 3 ? 0x57585b : 0x4b4c50, SURF.slab, 0.1); Q([x, yb, z], [x1, yb, z], [x1, yb, z + st], [x, yb, z + st], [0, 1, 0]); }
    /* the dry way: worn flags in twos, laid along it, a hand over the water */
    const D = W6.dry; for (let i = 0; i + 1 < D.length; i++) { const [ax, az] = D[i], dx = D[i + 1][0] - ax, dz = D[i + 1][1] - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.02)), yaw = Math.atan2(-dz, dx); for (let k = 0; k < n; k++) for (const u of [-0.55, 0.55]) { const t = (k + 0.5) / n, x = ax + dx * t - dz / l * u, z = az + dz * t + dx / l * u; if (x < a || x > b || z > W6.z0 - 0.3 || x > W6.x1 - 0.4) continue; const h = 0.11 + 0.012 * M.rnd(); M.ink(k % 3 ? 0x979184 : 0x858075, SURF.plaster, 0.18).box(x, yb + h - 0.03, z, l / n / 2 - 0.03, h - 0.035, 0.5, yaw + (M.rnd() - 0.5) * 0.12, 0.7); } }
  };
  const zz = []; for (let i = 0; i <= 16; i++) zz.push(mid - Math.cos(i / 16 * PI) * 7);
  for (const [room, seed, a, b] of [[wet, 3644, W6.x0, W6.seam], [drip, 3645, W6.seam, W6.x1]]) {
    const M = new RoomMesher(seed, 1.15), Q = frame(M, [0, 0], [1, 0], [0, 1]).Q; flags(M, Q, a, b);
    const n = Math.round((b - a) / 2); M.ink(INK.deep, SURF.stone, 0.08); for (let i = 0; i < n; i++) for (let k = 0; k < 16; k++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; Q([p, vault6(zz[k]), zz[k]], [q, vault6(zz[k]), zz[k]], [q, vault6(zz[k + 1]), zz[k + 1]], [p, vault6(zz[k + 1]), zz[k + 1]], [0, -1, -(zz[k] + zz[k + 1] - 2 * mid) * 0.2]); }
    for (const s of [-1, 1]) { const z = mid + s * 7, K = frame(M, [0, z], [1, 0], [0, -s]), wins = [], way2 = s > 0 && room === wet ? { x: 50.4, y, w: 4, h: 2.9, rise: 0.95, deep: 0.3, open: true } : null; if (way2) wins.push(way2); for (let x = a + 1.6; x < b - 1; x += 2.35) if (!way2 || Math.abs(x - 50.4) > 3.2) for (const h of [0.6, 1.72]) wins.push({ x, y: y + h, w: 1.9, h: 0.72, rise: 0.3, deep: 0.7, open: true });
      wall(K, { u0: a, u1: b, lo: y - 0.3, top: y + W6.spring + 0.02, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); wins.forEach((w, i) => { if (w !== way2) niche(K, w, i); }); if (way2) arch(K, way2, y); }
    { const X = room === wet ? W6.x0 : W6.x1, s = room === wet ? 1 : -1, K = frame(M, [X, mid], [0, 1], [s, 0]), w = { x: -51 - mid, y, w: 4, h: 2.9, rise: 0.95, deep: 0.3, open: true }; wall(K, { u0: -7, u1: 7, lo: y - 0.3, top: (u) => vault6(mid + u) + 0.02, at: zz.slice(1, -1).map((v) => v - mid), wins: room === wet ? [] : [w], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); if (room !== wet) arch(K, w, y); }
    const RQ = (p, q, c, d, nn, ...k) => Q([p[0], p[1], p[2] + mid], [q[0], q[1], q[2] + mid], [c[0], c[1], c[2] + mid], [d[0], d[1], d[2] + mid], nn, ...k); for (const x of room === wet ? [W6.x0 + 0.4, 52.4 + 1.2, W6.seam - 0.31] : [62.6]) rib(M, RQ, (u) => vault6(mid + u), 7, x, 0.6, 0.3, 14, true);
    const h = room.hearth; M.at(0, y, 0); hearth(M, { x: h.x, z: h.z, r: h.r, y: h.y - y }, 0.45, true); for (const s of [-1, 1]) if (room === wet) binding(M, W6.seam - 0.31, mid + s * 6.55, 0.5, 0.45, 2.9, 0, [2, 5]); M.at(0, 0, 0); zone.circle(h.x, h.z, h.r + 0.2, y - 1, y + 1.1);
    if (room === wet) for (const s of [-1, 1]) zone.box(W6.seam - 0.31, mid + s * 6.55, 0.5, 0.45, 0, y - 1, y + 2.9);
    for (let i = 0; i < 9; i++) { const x = a + 1 + (b - a - 2) * M.rnd(), z = W6.z1 + 1 + 12 * M.rnd(); if (toDry(x, z) > 1.5) boulder(M, x, y - 0.1, z, 0.12 + 0.16 * M.rnd(), INK.wall); }
    const lamps = [{ x: h.x, y: h.y + 1.3, z: h.z, p: room === wet ? 6 : 8.5, reach: room === wet ? 13 : 20 }];
    if (room === drip) { drawWay(M, DOWN, kit, { dead: true, ribs: 4 }); for (const s of [2, 8, 14]) { const [x, z] = DOWN.to(s, 0); lamps.push({ x, y: DOWN.y(s) + 2.1, z, p: 1.15 - s * 0.045, reach: 9 }); } }
    g.add(put(M, ID + ':' + room.id, room, { lamps, panes: [], occ: [], base: [0.025, 0] }, kit));
    const fl = flames([[h.x, h.y - 0.02, h.z, 0.85, 1.3, 1], [h.x + 0.22, h.y - 0.02, h.z + 0.18, 0.55, 0.85, 0.9], [h.x - 0.22, h.y - 0.02, h.z - 0.12, 0.55, 0.95, 0.9]], ID + ':' + room.id + ':flames'); fl.visible = false; room.flames = fl; g.add(fl);
  }
  const lo = y - 3, hi = y + 9, H = (x0, z0, x1, z1) => kit.hold(x0, z0, x1, z1, 56, mid, lo, hi); H(W6.x0, W6.z0, W6.x0, W6.z1); H(W6.x0, W6.z1, W6.x1, W6.z1); H(W6.x0, W6.z0, 48.4, W6.z0); H(52.4, W6.z0, W6.x1, W6.z0); H(W6.x1, W6.z0, W6.x1, -49); H(W6.x1, -53, W6.x1, W6.z1);
  /* the water that stands on the low ground, and the lines of it that fall */
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(W6.x1 - W6.x0, 14), new THREE.MeshLambertMaterial({ color: 0x10161b, transparent: true, opacity: 0.42 })); w.rotation.x = -PI / 2; w.position.set((W6.x0 + W6.x1) / 2, y - 0.05, mid); w.name = ID + ':water'; w.renderOrder = 1; g.add(w);
    const P = [], A = [], I = []; FALLS.forEach(([x, z], i) => { const t = vault6(z); for (const [ox, oz, sp] of [[0, 0, 0], [0.42, 0.3, 1], [-0.36, 0.38, 2]]) { const n = P.length / 3, q = i * 1.7 + sp * 0.61; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + ox, v ? t : y - 0.05, z + oz); A.push(u, v, q); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); } });
    const G0 = new THREE.BufferGeometry(); G0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G0.setAttribute('aF', new THREE.Float32BufferAttribute(A, 3)); G0.setIndex(I); G0.computeBoundingSphere();
    const f = new THREE.Mesh(G0, build.rain = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uA: { value: new THREE.Vector4(0, 0, 0, 0) }, uB: { value: new THREE.Vector4(0, 0, 0, 0) }, uT: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: 'attribute vec3 aF; varying vec3 vF; varying vec3 vP; void main() { vF = aF; vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec3 p = position + r * aF.x * 0.03; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying vec3 vF; varying vec3 vP; uniform float uTime; uniform vec4 uA, uB, uT; float lit(vec4 l) { return l.w / (0.6 + dot(vP - l.xyz, vP - l.xyz) * 0.16); } void main() { float s = fract(vF.y * 2.3 + uTime * (1.5 + 0.3 * sin(vF.z * 7.0)) + vF.z), d = smoothstep(0.0, 0.7, s) * smoothstep(1.0, 0.93, s); vec3 c = vec3(0.030, 0.034, 0.040) + vec3(1.0, 0.62, 0.3) * (lit(uA) + lit(uB) + lit(uT)) * 0.55; gl_FragColor = vec4(c * d * (1.0 - abs(vF.x)), 1.0); }' })); f.name = ID + ':falls'; g.add(f); }
  /* ================ the foot of the stair, and [7] the long dark ================ */
  {
    const M = new RoomMesher(3646, 1.3), Y = W7.y; const Q = frame(M, [0, 0], [1, 0], [0, 1]).Q;
    M.ink(INK.floor, SURF.slab, 0.1); Q([95, Y, -53], [99.4, Y, -53], [99.4, Y, -49], [95, Y, -49], [0, 1, 0]);
    { const K = frame(M, [0, -53], [1, 0], [0, 1]); wall(K, { u0: 95, u1: 99.4, lo: Y - 0.1, top: Y + headAt(FOOT.w, 2), ink: [INK.wall, SURF.ruin, 0.1], solid: false }); const S = frame(M, [0, -49], [1, 0], [0, -1]), w = { x: 97.2, y: Y, w: 3, h: 1.92, flat: true, deep: 0.05, open: true }; wall(S, { u0: 95, u1: 99.4, lo: Y - 0.1, top: Y + headAt(FOOT.w, 2), wins: [w], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); const N = frame(M, [99.4, -51], [0, 1], [-1, 0]); wall(N, { u0: -2, u1: 2, lo: Y - 0.1, top: (u) => Y + headAt(FOOT.w, u), at: [-1.7, -1.2, 0, 1.2, 1.7], ink: [INK.wall, SURF.ruin, 0.1], solid: false });
      M.ink(INK.deep, SURF.stone, 0.08); const uu = []; for (let i = 0; i <= 10; i++) uu.push(-Math.cos(i / 10 * PI) * 2); for (let k = 0; k < 10; k++) Q([95, Y + headAt(FOOT.w, uu[k]), -51 + uu[k]], [99.4, Y + headAt(FOOT.w, uu[k]), -51 + uu[k]], [99.4, Y + headAt(FOOT.w, uu[k + 1]), -51 + uu[k + 1]], [95, Y + headAt(FOOT.w, uu[k + 1]), -51 + uu[k + 1]], [0, -1, -uu[k]]); }
    kit.hold(95, -53, 99.4, -53, 97, -51, Y - 2, Y + 5); kit.hold(99.4, -53, 99.4, -49, 97, -51, Y - 2, Y + 5); kit.hold(95, -49, 95.7, -49, 96, -51, Y - 2, Y + 5); kit.hold(98.7, -49, 99.4, -49, 98, -51, Y - 2, Y + 5);
    drawWay(M, PASS, kit, { ribs: 5 });
    /* the hall: a floor of worn slabs, a long vault, piers close to the walls with the dead between them */
    for (let x = W7.x0; x < W7.x1; x += 1) for (let z = W7.z0; z < W7.z1; z += 1.5) { M.ink(M.rnd() < 0.3 ? INK.deep : INK.floor, SURF.slab, 0.14); Q([x, Y, z], [x + 1, Y, z], [x + 1, Y, z + 1.5], [x, Y, z + 1.5], [0, 1, 0]); }
    const us = []; for (let i = 0; i <= 14; i++) us.push(-Math.cos(i / 14 * PI) * 4); M.ink(INK.deep, SURF.stone, 0.08); for (let z = W7.z0; z < W7.z1; z += 3) for (let k = 0; k < 14; k++) Q([cx + us[k], vault7(cx + us[k]), z], [cx + us[k + 1], vault7(cx + us[k + 1]), z], [cx + us[k + 1], vault7(cx + us[k + 1]), z + 3], [cx + us[k], vault7(cx + us[k]), z + 3], [-(us[k] + us[k + 1]) * 0.2, -1, 0]);
    for (const s of [-1, 1]) { const K = frame(M, [cx + s * 4, 0], [0, 1], [-s, 0]), wins = []; if (s < 0) wins.push({ ...DW, deep: 1, open: true }); for (let i = 0; i < 5; i++) { const z = -31 + i * 7 - (i === 4 ? 0.7 : 0); if (s < 0 && i === 4) continue; for (const u of i ? [-1.15, 1.15] : [0]) for (const h of [0.55, 1.62]) wins.push({ x: z + u, y: Y + h, w: 1.9, h: 0.72, rise: 0.3, deep: 0.7, open: true }); }
      const top = (u) => Y + (s < 0 && Math.abs(u) < 1.9 ? 4.2 : W7.spring) + 0.02; void top; wall(K, { u0: W7.z0, u1: W7.z1, lo: Y - 0.1, top: Y + W7.spring + 0.02, wins: wins.filter((w) => w.w !== 2.6), ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); wins.forEach((w, i) => { if (w.w !== 2.6) niche(K, w, i); }); }
    for (const [z, n] of [[W7.z0, 1], [W7.z1, -1]]) { const K = frame(M, [cx, z], [1, 0], [0, n]), w = { x: 97.2 - cx, y: Y, w: 3, h: 2.7, rise: 0.95, deep: 0.3, open: true }; wall(K, { u0: -4, u1: 4, lo: Y - 0.1, top: (u) => vault7(cx + u) + 0.02, at: us.slice(1, -1), wins: n > 0 ? [w] : [], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); if (n > 0) arch(K, w, Y); }
    const RZ = (p, q, c, d, nn, ...k) => { const T = (v) => [cx + v[2], v[1], v[0]]; Q(T(p), T(q), T(c), T(d), [nn[2], nn[1], nn[0]], ...k); };
    for (const z of W7.piers) { for (const s of [-1, 1]) { M.at(0, Y, 0); binding(M, cx + s * 3.6, z, 0.42, 0.46, 2.7, 0, [2, 5]); M.at(0, 0, 0); zone.box(cx + s * 3.6, z, 0.42, 0.46, 0, Y - 1, Y + 2.7); } rib(M, RZ, (u) => vault7(cx + u), 4, z, 0.6, 0.3, 14, true); }
    for (let i = 0; i < 22; i++) { const x = cx + (M.rnd() < 0.5 ? -1 : 1) * (2 + 1.6 * M.rnd()), z = -32 + 32 * M.rnd(); if (Math.abs(z) < 1.8 && x < cx) continue; if (i % 3) boulder(M, x, Y, z, 0.08 + 0.13 * M.rnd()); else M.ink(INK.bone, SURF.plain, 0.1).log(x, Y + 0.03, z, 0.022, 0.2, 5, M.rnd() * 6); }
    g.add(put(M, ID + ':dark', dark, GREY, kit, true));
    dark.u.uSkyIn.value.set(0.62, 0.72, 0.9);
    const h = (x0, z0, x1, z1, y1 = Y + 8, y0 = Y - 2) => kit.hold(x0, z0, x1, z1, cx, -16, y0, y1); h(W7.x0, W7.z0, W7.x0, -1.3); h(W7.x0, 1.3, W7.x0, W7.z1); h(W7.x0, -1.3, W7.x0, 1.3, Y + 8, Y + 3.8); h(W7.x1, W7.z0, W7.x1, W7.z1); h(W7.x0, W7.z1, W7.x1, W7.z1); h(W7.x0, W7.z0, 95.7, W7.z0); h(98.7, W7.z0, W7.x1, W7.z0); for (const s of [-1, 1]) kit.hold(90.4, s * 1.3, 91.4, s * 1.3, 91, 0, Y - 2, Y + 5);
  }
  /* the ring's door: two leaves of stone, and grey day in the crack between them */
  {
    const N = new RoomMesher(3647, 0), Y = W7.y; for (const s of [-1, 1]) { N.ink(INK.mono, SURF.block, 0.08).box(90.9, Y + 1.95, s * 0.67, 0.14, 1.95, 0.64); N.ink(INK.trim, SURF.block, 0.1); for (const h of [0.5, 1.5, 2.5]) N.box(91.05, Y + h, s * 0.67, 0.05, 0.09, 0.6); }
    const L = build.leaves = new THREE.Group(); L.add(put(N, ID + ':leaves', dark, GREY, kit, true)); L.name = ID + ':door'; g.add(L); build.box = zone.box(90.9, 0, 0.3, 1.3, 0, Y - 2, Y + 5);
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.4, 0.09), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.25, 1.5) })); crack.position.set(91.02, Y + 1.7, 0); L.add(crack); build.crack = crack;
    out.spots.push({ id: 'embers:push', x: 91.6, z: 0, y: Y, r: 1.7, door: true, label: 'Hold to push the door', when: () => !push && !build.box.dead, act: (s, play) => { const p = G.player; push = { t: 0, x: p.pos.x, z: p.pos.z, hp: p.hp, said: -1, play }; } });
  }
  out.glows.push({ x: 92.6, y: W7.y + 1.9, z: 0, r: 0.45, reach: 13, color: [0.5, 0.58, 0.7], dark: 1 });
  return out;
}
/* the day at the far door, which is all the hall promises: baked into its stone as grey light, so that it is there whatever fires are
   lit elsewhere, and falls far enough down the hall to be seen from the first step in (it was one of the three real lights) */
const GREY = { lamps: [{ x: 92.5, y: W7.y + 2.6, z: -0.2, p: 5, reach: 22 }], panes: [], occ: [], base: [0, 0] };
let burnt = 0, push = null;
/* the far door leant on: as a torch is held to a hearth, and broken by the same things */
function lean(p, dt) {
  const L = build.leaves, set = (k) => { L.children[0].position.x = -0.12 * k; build.crack.scale.z = 1 + 3 * k; };
  if (build.box.dead && p.pos.x < 88.6) { build.box.dead = false; L.visible = true; say('hearth_out', p.pos, 0.6); G.cam.shake(0.25); }   /* through: it falls to behind you */
  if (!push) return; const moved = Math.hypot(p.pos.x - push.x, p.pos.z - push.z);
  if (p.dead || p.mode !== 'move' || p.act || p.hp < push.hp - 0.5 || moved > PUSH.stir || !Input.down('interact')) { push = null; set(0); return; }
  push.t += dt; p.yaw = Math.PI / 2; const k = push.t / PUSH.take, beat = Math.floor(push.t / 0.7); set(k); if (beat > push.said) { push.said = beat; say('step_stone', p.pos, 0.9); G.cam.shake(0.05); }
  if (Math.random() < dt * 20) G.fx.soft.emit(91.2, W7.y + 3.4, (Math.random() - 0.5) * 2.2, 0.1, -0.3, 0, 1.4, 0.1, 0.42, 0.41, 0.4, 0.4, 1, 0.2, 0.2);
  if (k < 1) return; const { play } = push; push = null; set(0); G.cam.shake(0.3); say('hearth_take', p.pos, 0.5);
  if (isShut('ring')) play.enterZone(ID, { x: E.fire.wake[0], z: E.fire.wake[1], yaw: E.fire.wake[2], y: 0, name: 'The last fire' }); else { build.box.dead = true; L.visible = false; }
}
export const DEEP = {
  id: 'deep', floor, roof, build,
  rooms: [
    { id: 'wet', box: [45, W6.seam, -56, -41], hearth: { ...W6.hearth, reach: 9.5 }, dead: [{ x: 48.2, z: -49.6, yaw: -PI / 2, y: W6.y, sight: 9 }] },
    { id: 'drip', box: [W6.seam, 95, -56, -41], hearth: { ...W6.last }, dead: [{ x: 62.6, z: -49, yaw: PI / 2, y: W6.y, sight: 9 }, { x: 58.9, z: -44, yaw: PI / 2, y: W6.y, sight: 9 }] },
    { id: 'dark', box: [90, 100.4, -53, 3], tall: [-36, -20], dead: [{ x: 93.6, z: -29.5, yaw: PI, y: W7.y, heap: 4.5 }, { x: 98.2, z: -25, yaw: PI, y: W7.y, heap: 4.5 }, { x: 94.2, z: -15.5, yaw: 0, y: W7.y, sight: 13 }, { x: 97.4, z: -9.5, yaw: 0, y: W7.y, sight: 13 }, { x: 94.6, z: -3.6, yaw: 0, y: W7.y, sight: 14 }] },
  ],
  drips: FALLS.map(([x, z]) => ({ x, z, r: WET.r, k: WET.k, y: [W6.y - 1, W6.y + 5] })),
  shut: [{ id: 'ring', hold: () => {} }],   /* (what is solid there is the door, above) */
  step: (x, z) => (in6(x, z, 0) && toDry(x, z) > 1.1 ? 'step_water' : null),
  plan: [[W6.x0, W6.z1, W6.x1, W6.z0], [67, -53, 99.4, -49], [95.7, -49, 98.7, -34], [W7.x0, W7.z0, W7.x1, W7.z1]],
  tick(p, dt) {
    const k = build.kit, w = ROOMSOF.wet, d = ROOMSOF.drip; if (!k) return; lean(p, dt); const last = k.lit(d);
    /* the first hearth: water finds it, and it burns for so long and no longer; the last one keeps them both */
    if (last && !k.lit(w) && d.front > 9) k.light(w);
    if (k.lit(w) && !last) { const was = burnt; burnt += dt; const t = WET.burn - burnt; if (was < WET.burn - WET.warn && burnt >= WET.burn - WET.warn) say('torch_gutter', p.pos, 0.9); if (t < WET.warn && Math.random() < dt * 16) G.fx.soft.emit(w.hearth.x, w.hearth.y + 0.3, w.hearth.z, (Math.random() - 0.5) * 0.6, 1.1, (Math.random() - 0.5) * 0.6, 1.3, 0.2, 0.4, 0.4, 0.42, 0.4, 0, 0.5, 0.4); if (w.flames) w.flames.position.y = -0.55 * Math.max(0, 1 - t / WET.warn); if (t <= 0) { burnt = 0; k.douse(w); } } else { burnt = 0; if (w.flames) w.flames.position.y = 0; }
    const R = build.rain && build.rain.uniforms; if (R) { const on = (q, u) => u.set(q.hearth.x, q.hearth.y + 0.5, q.hearth.z, k.lit(q) ? 1 : 0); on(w, R.uA.value); on(d, R.uB.value); const T = G.torch; R.uT.value.set(p.pos.x, p.pos.y + 1.6, p.pos.z, p.anim.torch && T && !T.out ? 0.5 * T.k : 0); }
    if (Math.abs(p.pos.y - W6.y) < 6) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const [x, z] = FALLS[Math.floor(Math.random() * FALLS.length)]; G.fx.soft.emit(x, W6.y, z, (Math.random() - 0.5) * 0.8, 0.8, (Math.random() - 0.5) * 0.8, 0.35, 0.05, 0.4, 0.42, 0.45, 0.4, 2.5, 0.2, 0); }
  },
  heard: (p) => ({ drip: 0, cave: Math.abs(p.pos.y - W6.y) < 5 && p.pos.z < -38 ? 0.8 : 0 }),
  jumps: ({ seasoned }) => {
    const row = (name, what, say, at, y, lit) => ({ name: 'The Crypt of Embers: ' + name, what, hour: 11.5, zone: ID, say, at, y, setup() { seasoned(); ready(lit); } });
    return {
      'ironhaven-embers-drip': row('the dripping room', 'Water falls from the roof of this room in lines and puts out a torch at once. A way of pale, dry stones winds between them. The first fire you come to stands in the wet and burns for only twenty seconds. The one by the far door stays lit, and then so does the first. Three of the dead stand in the water.', 'Keep to the pale stones. The first fire will not last: carry its flame to the second.', [50.4, -40, 0], -17.3, ['ash', 'stair']),
      'ironhaven-embers-dark': row('the long dark', 'A long hall under the ground with no fire in it. The five dead here cannot be put down for good, only passed. They come from both ends. The door at the far end is heavy: hold the key to push it, and a blow breaks your hold. Put them down first, and you have eight seconds. The door is as far as the dungeon goes for now, and brings you back to the first fire.', 'There is no fire here. Get to the far door and push it open.', [97.2, -37, PI], -34, ['ash', 'stair', 'wet', 'drip']),
    };
  },
};
