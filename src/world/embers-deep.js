/* global THREE */
/* The Crypt of Embers, its third piece (Session 3641): rooms 6 and 7, THE DRIPPING ROOM AND THE LONG DARK.
   6 the dripping room: water falls from the roof in lines and kills a torch in under a second; a way of dry flags winds between
     them. Two hearths, and so two rooms of the dungeon's side by side: the first stands where the water finds it and burns for
     `WET.burn` seconds; the last, by the way on, is dry. Once the last one burns the first one keeps too.
   7 the long dark: its one hearth is at the far end, a rim of coals to run for, and until it burns whoever is put down there gets
     up again (Session 3659; his note of 26 Dec 2026: "annoying without a way to stop the skeletons from spawning"). The hall's
     last corner is cut across, so that the ring's door faces whoever comes down it: iron leaves in a pale frame, pushed open by shoves
     (embers-push.js). It stays where it is left, and once it is through it is open for good (`embers:door`).
     Session 3641 had drawn the wall whole across it, and nobody could have seen it
   Every number is a first guess */
import { RoomMesher, wall, headAt, SURF, light as bake } from './ironhaven-rooms-light.js';
import { ID, ROOMSOF } from './embers.js';
import { INK, frame, arch, niche, binding, boulder, hearth, put, rib, noise, ready } from './embers-fire.js';
import { way, drawWay } from './embers-way.js';
import { flames } from './ironhaven-rooms-furnace-fire.js';
import { Heave } from './embers-push.js';
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { U } from '../render/shared.js';

const PI = Math.PI, ROW = 1 / 2.8;
export const WET = { burn: 20, warn: 6, k: 2.2, r: 1.2 };
export const PUSH = { take: 5, swing: 1.05, open: 1.52 };   /* seconds of it, how far round the leaves are when they go on by themselves, and where they rest */
export const W6 = { x0: 46, x1: 67, seam: 58.4, z0: -41, z1: -55, y: -18, low: 0.16, spring: 3, rise: 3, hearth: { x: 53.4, z: -49.6, y: -17.0, r: 0.6 }, last: { x: 63.6, z: -43.6, y: -17.0, r: 0.72 },
  dry: [[50.4, -40.5], [50.4, -45.8], [52.2, -47.9], [55.2, -48.2], [57.4, -52.2], [60.2, -52], [60.6, -46.2], [62.4, -45], [64.6, -45.6], [64.8, -49.5], [67.5, -51]] };
export const W7 = { x0: 91.4, x1: 99.4, z0: -34, z1: 2, y: -34, spring: 2.5, rise: 2.5, door: { x0: 90.4, x: 93.25, z: -1.45, hz: 1.3, h: 3.2 }, hearth: { x: 97.3, z: -2.6, y: -33.0, r: 0.8, take: 2.1 }, piers: [-28, -21, -14, -7] };
const DOWN = way({ o: [W6.x1, -51], ax: [1, 0], len: 28, y0: W6.y, y1: W7.y, n: 52, hz: 2, h: 2.9, rise: 0.95 }), FOOT = way({ o: [95, -51], ax: [1, 0], len: 4.4, y0: W7.y, y1: W7.y, hz: 2, h: 2.9, rise: 0.95 }), PASS = way({ o: [97.2, -49], ax: [0, 1], len: 15, y0: W7.y, y1: W7.y, hz: 1.5, h: 2.7, rise: 0.95 });
const mid = (W6.z0 + W6.z1) / 2, vault6 = (z) => W6.y + W6.spring + W6.rise * Math.sqrt(Math.max(0, 1 - ((z - mid) / 7) ** 2)), cx = (W7.x0 + W7.x1) / 2, vault7 = (x) => W7.y + W7.spring + W7.rise * Math.sqrt(Math.max(0, 1 - ((x - cx) / 4) ** 2));
const toDry = (x, z) => { let m = 99; const D = W6.dry; for (let i = 0; i + 1 < D.length; i++) { const [ax, az] = D[i], bx = D[i + 1][0] - ax, bz = D[i + 1][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))); m = Math.min(m, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return m; };
const in6 = (x, z, pad) => x >= W6.x0 - pad && x < W6.x1 && z <= W6.z0 + (x > 48.4 && x < 52.4 ? 0 : pad) && z >= W6.z1 - pad, SQ = Math.SQRT1_2, D7 = W7.door, LEAF = D7.hz - 0.03, IN = -0.1, CUT = D7.x - D7.z, byDoor = (u, v) => [D7.x + SQ * (u + v), D7.z + SQ * (u - v)] /* a place by the door: across it, and out from it into the hall */, behind = (x, z) => x - z < CUT && z > -2.7,
  in7 = (x, z, pad) => x >= W7.x0 - (Math.abs(z) < 1.3 ? 0 : pad) && x <= W7.x1 + pad && z >= W7.z0 && z <= W7.z1 + pad, inDoor = (x, z, pad) => x >= W7.door.x0 && x < W7.x0 && Math.abs(z) <= W7.door.hz + pad;
/* its ground: dry flags, and everywhere else a hand lower, under water */
const bed = (x, z) => { const d = toDry(x, z), k = Math.min(1, Math.max(0, (d - 0.95) / 0.3)); return W6.y - W6.low * k; };
function floor(x, z, pad = 0) { if (in6(x, z, pad)) return bed(x, z); if (DOWN.within(x, z, pad)) return DOWN.floor(x, z); if (FOOT.within(x, z, pad)) return W7.y; if (PASS.within(x, z, pad) || in7(x, z, pad) || inDoor(x, z, pad)) return W7.y; return null; }
function roof(x, z) { if (in6(x, z, 1)) return vault6(z); if (DOWN.within(x, z, 1)) return DOWN.roof(x, z); if (FOOT.within(x, z, 1)) return FOOT.roof(x, z); if (z < W7.z0) return PASS.roof(x, z); return behind(x, z) ? W7.y + D7.h : vault7(x); }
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
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(W6.x1 - W6.x0, 14), new THREE.MeshLambertMaterial({ color: 0x10161b, transparent: true, opacity: 0.42, side: THREE.DoubleSide, forceSinglePass: true })); w.rotation.x = -PI / 2; w.position.set((W6.x0 + W6.x1) / 2, y - 0.05, mid); w.name = ID + ':water'; w.renderOrder = 1; g.add(w);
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
    const us = []; for (let i = 0; i <= 14; i++) us.push(-Math.cos(i / 14 * PI) * 4); M.ink(INK.deep, SURF.stone, 0.08); const zs = []; for (let z = W7.z0; z < -4; z += 3) zs.push(z); zs.push(-4, -2.4, W7.z1); for (let i = 0; i + 1 < zs.length; i++) for (let k = 0; k < 14; k++) { const z = zs[i], z1 = zs[i + 1]; if (z === -2.4 && k < 3) continue; Q([cx + us[k], vault7(cx + us[k]), z], [cx + us[k + 1], vault7(cx + us[k + 1]), z], [cx + us[k + 1], vault7(cx + us[k + 1]), z1], [cx + us[k], vault7(cx + us[k]), z1], [-(us[k] + us[k + 1]) * 0.2, -1, 0]); }
    for (const s of [-1, 1]) { const K = frame(M, [cx + s * 4, 0], [0, 1], [-s, 0]), wins = []; for (let i = 0; i < 5; i++) { const z = -31 + i * 7 - (i === 4 ? 0.7 : 0); if (s < 0 && i === 4) continue; for (const u of i ? [-1.15, 1.15] : [0]) for (const h of [0.55, 1.62]) wins.push({ x: z + u, y: Y + h, w: 1.9, h: 0.72, rise: 0.3, deep: 0.7, open: true }); }
      wall(K, { u0: W7.z0, u1: s < 0 ? W7.x0 - CUT : W7.z1, lo: Y - 0.1, top: Y + W7.spring + 0.02, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); wins.forEach((w, i) => niche(K, w, i)); }
    for (const [z, n] of [[W7.z0, 1], [W7.z1, -1]]) { const K = frame(M, [cx, z], [1, 0], [0, n]), w = { x: 97.2 - cx, y: Y, w: 3, h: 2.7, rise: 0.95, deep: 0.3, open: true }; wall(K, { u0: n > 0 ? -4 : W7.z1 + CUT - cx, u1: 4, lo: Y - 0.1, top: (u) => vault7(cx + u) + 0.02, at: us.slice(1, -1), wins: n > 0 ? [w] : [], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); if (n > 0) arch(K, w, Y); }
    const RZ = (p, q, c, d, nn, ...k) => { const T = (v) => [cx + v[2], v[1], v[0]]; Q(T(p), T(q), T(c), T(d), [nn[2], nn[1], nn[0]], ...k); };
    for (const z of W7.piers) { for (const s of [-1, 1]) { M.at(0, Y, 0); binding(M, cx + s * 3.6, z, 0.42, 0.46, 2.7, 0, [2, 5]); M.at(0, 0, 0); zone.box(cx + s * 3.6, z, 0.42, 0.46, 0, Y - 1, Y + 2.7); } rib(M, RZ, (u) => vault7(cx + u), 4, z, 0.6, 0.3, 14, true); }
    for (let i = 0; i < 22; i++) { const x = cx + (M.rnd() < 0.5 ? -1 : 1) * (2 + 1.6 * M.rnd()), z = -32 + 32 * M.rnd(); if (z > -5) continue; if (i % 3) boulder(M, x, Y, z, 0.08 + 0.13 * M.rnd()); else M.ink(INK.bone, SURF.plain, 0.1).log(x, Y + 0.03, z, 0.022, 0.2, 5, M.rnd() * 6); }
    /* the corner cut across, and the door's frame standing out of it: pale stone, two written posts and a lintel */
    { const h = D7.h, u0 = (W7.x0 - D7.x) / SQ, u1 = (W7.z1 - D7.z) / SQ, K = frame(M, [D7.x, D7.z], [SQ, SQ], [SQ, -SQ]); wall(K, { u0, u1, lo: Y - 0.1, top: (u) => vault7(D7.x + SQ * u) + 0.02, at: [-2.3, -2, -1.6, 1.8, 2.6, 3.4, 4.2], wins: [{ x: 0, y: Y, w: 2.6, h, flat: true, deep: 0.3, open: true }], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false });
      M.at(D7.x, Y, D7.z, PI / 4); for (const s of [-1, 1]) { M.ink(INK.bone, SURF.block, 0.05).box(0.16, 0.16, s * 1.68, 0.4, 0.16, 0.38).box(0.12, 1.76, s * 1.62, 0.3, 1.44, 0.3); M.ink(INK.bone, SURF.etched, 0).box(0.13, 3.5 * ROW, s * 1.62, 0.305, ROW / 2, 0.305).box(0.13, 5.5 * ROW, s * 1.62, 0.305, ROW / 2, 0.305); zone.box(...byDoor(s * 1.66, 0.14), 0.36, 0.34, PI / 4, Y - 1, Y + h); }
      M.ink(INK.bone, SURF.block, 0.05).box(0.14, h + 0.24, 0, 0.36, 0.24, 2.0).box(0.17, h + 0.55, 0, 0.42, 0.07, 2.1); M.at(0, 0, 0);
      /* the way through behind it, to the ring's own opening */
      const L = [byDoor(-1.3, -0.3), [91.35, -1.55], [91.35, -D7.hz], [D7.x0, -D7.hz]], R = [byDoor(1.3, -0.3), byDoor(1.36, -1.45), [91.35, D7.hz], [D7.x0, D7.hz]], C = (p, y) => [p[0], y, p[1]];
      for (let i = 0; i < 3; i++) { M.ink(INK.wall, SURF.block, 0.1); for (const S of [L, R]) { const p = S[i], q = S[i + 1], nn = [92 - (p[0] + q[0]) / 2, 0, -0.2 - (p[1] + q[1]) / 2]; Q(C(p, Y), C(q, Y), C(q, Y + h), C(p, Y + h), nn, 0.7, 0.7); if (i < 2) kit.hold(...p, ...q, 92.2, -0.2, Y - 2, Y + 8); } M.ink(INK.deep, SURF.block, 0.1); Q(C(L[i], Y + h), C(R[i], Y + h), C(R[i + 1], Y + h), C(L[i + 1], Y + h), [0, -1, 0]); }
      M.ink(INK.deep, SURF.slab, 0.1); Q([D7.x0, Y + 0.004, -D7.hz], [W7.x0, Y + 0.004, -D7.hz], [W7.x0, Y + 0.004, D7.hz], [D7.x0, Y + 0.004, D7.hz], [0, 1, 0]);
      const mx = 97, mz = -6; kit.hold(...byDoor(u0, 0), ...byDoor(-1.3, 0), mx, mz, Y - 2, Y + 8); kit.hold(...byDoor(1.3, 0), ...byDoor(u1, 0), mx, mz, Y - 2, Y + 8); kit.hold(...byDoor(-1.3, 0), ...byDoor(1.3, 0), mx, mz, Y + h, Y + 8); }
    /* its hearth, with a rim one can make out from the far end */
    { const h = W7.hearth, r = h.r; M.at(0, Y, 0); hearth(M, { x: h.x, z: h.z, r, y: h.y - Y }, 0.5, true); M.ink(INK.bone, SURF.block, 0.03).drum(h.x, h.y - Y - 0.13, h.z, r * 1.24, r * 1.26, 0.2, 16, false); M.at(0, 0, 0); zone.circle(h.x, h.z, r + 0.2, Y - 1, Y + 1.1);
      const P = [], C = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI + 0.1 * noise(i, 2), l = 0.05 + 0.05 * noise(i, 5), k = 0.4 + 0.6 * noise(i, 9), q = (b, rr, y) => P.push(h.x + Math.cos(b) * rr, h.y + y, h.z + Math.sin(b) * rr); for (const [b, rr, y] of [[a - l, r * 1.275, -0.02], [a + l, r * 1.275, -0.02], [a + l, r * 1.275, 0.05], [a - l, r * 1.275, -0.02], [a + l, r * 1.275, 0.05], [a - l, r * 1.275, 0.05], [a - l, r * 1.275, 0.085], [a + l, r * 1.275, 0.085], [a + l, r * 1.0, 0.085], [a - l, r * 1.275, 0.085], [a + l, r * 1.0, 0.085], [a - l, r * 1.0, 0.085]]) { q(b, rr, y); C.push(1.9 * k, 0.4 * k, 0.05 * k); } }
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const c = build.coals = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); c.name = ID + ':dark:coals'; g.add(c);
      const q = build.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); q.scale.set(4.2, 2.3, 1); q.position.set(h.x, h.y + 0.25, h.z); q.name = ID + ':dark:glow'; g.add(q);
      const fl = flames([[h.x, h.y - 0.02, h.z, 0.95, 1.45, 1], [h.x + 0.24, h.y - 0.02, h.z + 0.2, 0.6, 0.95, 0.9], [h.x - 0.24, h.y - 0.02, h.z - 0.14, 0.6, 1.05, 0.9]], ID + ':dark:flames'); fl.visible = false; dark.flames = fl; g.add(fl); }
    g.add(both(M, ID + ':dark', dark, kit));
    dark.u.uSkyIn.value.set(0.62, 0.72, 0.9);
    const h = (x0, z0, x1, z1, y1 = Y + 8, y0 = Y - 2) => kit.hold(x0, z0, x1, z1, cx, -16, y0, y1); h(W7.x0, W7.z0, W7.x0, W7.x0 - CUT); h(W7.x1, W7.z0, W7.x1, W7.z1); h(W7.z1 + CUT, W7.z1, W7.x1, W7.z1); h(W7.x0, W7.z0, 95.7, W7.z0); h(98.7, W7.z0, W7.x1, W7.z0); for (const s of [-1, 1]) kit.hold(90.4, s * 1.3, 91.4, s * 1.3, 91, 0, Y - 2, Y + 5);
  }
  /* the ring's door: two leaves of iron, hung on the frame's own posts, that swing in through the wall; and what light there is
     beyond them, in the crack, under them, and laid out over the floor */
  {
    const D = D7, Y = W7.y, at = new THREE.Group(); at.position.set(D.x, Y, D.z); at.rotation.y = PI / 4; at.name = ID + ':door'; g.add(at); build.leaves = [];
    for (const s of [-1, 1]) { const N = new RoomMesher(3647 + s, 0), w = D.hz - 0.03, z = -s * w / 2; N.ink(INK.iron, SURF.plain, 0.06).box(0, 1.6, z, 0.07, 1.56, w / 2); N.ink(INK.rust, SURF.plain, 0.1); for (const y of [0.45, 1.6, 2.75]) N.box(0.08, y, z, 0.03, 0.1, w / 2); N.ink(0x55565c, SURF.plain, 0.1); for (const y of [0.45, 1.6, 2.75]) for (let i = 0; i < 4; i++) N.box(0.12, y, -s * (0.16 + i * 0.31), 0.02, 0.035, 0.035); N.ink(INK.trim, SURF.block, 0.05).box(0.1, 1.17, -s * (w - 0.2), 0.05, 0.34, 0.1);
      const n = N.p.length / 3, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const face = Math.max(0, N.n[i * 3]), y = N.p[i * 3 + 1]; a[i * 2] = 0.12 + 0.5 * face; a[i * 2 + 1] = 0.05 + (0.1 + 0.16 * face) * (1 - 0.2 * y / 3); }
      const m = N.mesh(ID + ':leaf'); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(dark); m.castShadow = false; m.matrixAutoUpdate = true; m.position.set(IN, 0, s * D.hz); at.add(m); build.leaves.push({ m, s, box: zone.box(D.x, D.z, 2, 2, 0, Y - 2, Y + 5) }); }
    build.box = zone.box(D.x, D.z, 2, 2, PI / 4, Y - 2, Y + 5);
    const lit = (geo, frag, name, order = 2) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uA: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float uK; uniform float uA; void main() { ' + frag + ' }' })); m.name = name; m.renderOrder = order; at.add(m); return m; };
    /* the light behind: it goes as the ring itself comes into view */
    const back = new THREE.PlaneGeometry(2 * D.hz, D.h); back.rotateY(PI / 2); back.translate(-1.5, D.h / 2, 0); build.back = lit(back, 'gl_FragColor = vec4(vec3(1.25, 1.5, 1.85) * uA * (0.75 + 0.25 * vU.y), 1.0);', ID + ':door:light');
    build.back.material.side = THREE.FrontSide;   /* (for the hall alone: from the ring it was a grey slab in the doorway) */
    /* on the floor before it: a blade from the crack that opens with the leaves, and a hem of it from under them */
    const fan = new THREE.PlaneGeometry(4.6, 7); fan.rotateX(-PI / 2); fan.translate(2.3, 0.02, 0); build.fan = lit(fan, 'float d = vU.x * 4.6, z = abs(vU.y - 0.5) * 7.0, w = 0.07 + uK + d * (0.14 + 0.45 * uK); float s = (1.0 - smoothstep(w * 0.55, w * 1.25 + 0.05, z)) * exp(-d * 0.55), h = (1.0 - smoothstep(1.05, 1.35, z)) * exp(-d * 7.0); gl_FragColor = vec4(vec3(0.42, 0.52, 0.66) * (s * (0.75 - 0.35 * uK) + h * 0.8) * uA * smoothstep(0.0, 0.05, 1.0 - vU.x), 1.0);', ID + ':door:fall');
    out.spots.push({ id: 'embers:push', x: byDoor(0, 0.8)[0], z: byDoor(0, 0.8)[1], y: Y, r: 1.4, door: true, label: 'Hold to push the door', when: () => !door.on && door.k < 1, act: (s, play) => door.begin(play) });
    setDoor();
  }
  out.glows.push({ x: byDoor(0, 0.8)[0], y: W7.y + 1.7, z: byDoor(0, 0.8)[1], r: 0.4, reach: 9, color: [0.42, 0.5, 0.62], dark: 1 });
  return out;
}
/* what comes round the door, baked into the stone as grey light, so that it is there whatever fires are lit elsewhere: on the frame, on
   the floor before it and on the rim of the hearth, and no further up the hall than that. The rest waits for the fire */
const GREY = { lamps: [{ x: byDoor(0, 1.9)[0], y: W7.y + 2.2, z: byDoor(0, 1.9)[1], p: 1.7, reach: 9 }, { x: byDoor(0, 1.0)[0], y: W7.y + 0.8, z: byDoor(0, 1.0)[1], p: 0.6, reach: 6 }, { x: 96.4, y: W7.y + 3.4, z: -5.6, p: 0.9, reach: 6 }], panes: [], occ: [], base: [0, 0] };
/* and the hearth's own, with what the vault throws back up the hall for as far as the door you came in by */
const FIRE = { lamps: [{ x: W7.hearth.x, y: W7.hearth.y + 1.4, z: W7.hearth.z, p: 10, reach: 26 }, { x: cx, y: W7.y + 3.2, z: -13, p: 3, reach: 14 }, { x: cx, y: W7.y + 3.2, z: -23, p: 2.2, reach: 14 }, { x: cx, y: W7.y + 3, z: -31, p: 1.3, reach: 12 }], panes: [], occ: [], base: [0.02, 0] };
const dot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
function both(M, name, room, kit) { const a = bake(M, FIRE), d = bake(M, GREY); for (let i = 0; i < a.length; i += 2) a[i + 1] = d[i]; const m = M.mesh(name); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(room); m.castShadow = false; m.receiveShadow = true; m.updateMatrix(); return m; }
let burnt = 0, swing = 0;
/* the door leant on (embers-push.js). The hands are on the leaves for as long as those can be reached, and then on their edges */
const angle = () => door.k * PUSH.swing + (PUSH.open - PUSH.swing) * swing * swing * (3 - 2 * swing);
const grip = (k) => { const a = k * PUSH.swing, z = Math.max(0.27, D7.hz - LEAF * Math.cos(a)), l = (D7.hz - z) / Math.cos(a); return [IN - l * Math.sin(a) + 0.1, z]; };   /* (out from the door, and across it) */
const door = new Heave({
  take: PUSH.take, label: 'Hold to push the door', at: (k) => [...byDoor(0, grip(k)[0] + 0.56), PI * 0.75],
  hands(P, k, e) { const z = grip(k)[1], f = -0.56 - 0.02 * e; P.rw = P.lw = 1; P.rh.set(z, 1.24, f); P.lh.set(-z, 1.2, f); P.rd.set(0, 0.6, -0.8); P.lean = 0.2 + 0.3 * e; P.crouch = 0.1 + 0.12 * e; P.head = -0.28 * e; P.twist = 0.1 * Math.sin(G.t * 3.7) * e; },
  shove(k) { say('stone_push', G.player.pos, 0.9 + 0.1 * k); G.cam.shake(0.07); },
  done() { setFlag('embers:door'); say('hearth_out', G.player.pos, 0.5); say('stone_push', G.player.pos, 1); G.cam.shake(0.28); G.emit('save'); },
});
/* the leaves, what is solid of them, and the light, by how far it has been pushed */
function setDoor() {
  if (!build.leaves) return; const a = angle(), c = Math.cos(a), s = Math.sin(a);
  for (const q of build.leaves) { q.m.rotation.y = q.s * a; const b = q.box; [b.x, b.z] = byDoor(q.s * (D7.hz - LEAF / 2 * c), IN - LEAF / 2 * s); b.hx = 0.09; b.hz = LEAF / 2; b.c = Math.cos(PI / 4 + q.s * a); b.s = Math.sin(PI / 4 + q.s * a); }
  const gap = D7.hz - LEAF * c, b = build.box; [b.x, b.z] = byDoor(0, IN - LEAF * s - 0.1); b.hx = 0.2; b.hz = gap + 0.05; b.dead = gap > 0.6;
  const w = Math.min(1, a / PUSH.swing), sh = Math.max(0, 1 - w * 1.15); build.back.material.uniforms.uA.value = 0.12 * w * (1 - swing) + sh * sh; build.back.visible = swing < 1; build.fan.material.uniforms.uK.value = Math.min(1.2, gap); build.fan.material.uniforms.uA.value = 1 - 0.55 * swing;
}
function leaves(p, dt) {
  if (fresh) { fresh = false; leaves.set = false; door.stop(); door.k = swing = flag('embers:door') ? 1 : 0; }
  const was = angle(); door.tick(p, dt); if (door.k >= 1 && swing < 1) swing = Math.min(1, swing + dt / 0.9); if (angle() !== was || !leaves.set) { leaves.set = true; setDoor(); }
  if (angle() - was > 0.0005) for (let i = 0; i < 2; i++) if (Math.random() < dt * 45) { const [x, z] = byDoor((Math.random() - 0.5) * 2.4, -0.2 + 0.5 * Math.random()), up = Math.random() < 0.6; G.fx.soft.emit(x, W7.y + (up ? D7.h - 0.05 : 0.06), z, 0.25 * Math.random(), up ? -0.4 : 0.25, 0, 1.5, up ? 0.08 : 0.2, 0.42, 0.41, 0.4, 0.42, up ? 1.2 : 0, 0.3, 0.2); }
  ROOMSOF.dark.sees = angle() > 0.02 ? RINGS : []; if (build.coals) { const k = 0.75 + 0.25 * Math.sin(G.t * 1.7) * Math.sin(G.t * 0.63); const far = Math.min(1, Math.max(0, (G.camera.position.distanceTo(build.halo.position) - 4) / 10)); build.coals.material.color.setScalar(ROOMSOF.dark.front >= 0 ? 0.06 : k * (0.1 + 0.9 * far)); build.halo.visible = ROOMSOF.dark.front < 0 && far > 0; build.halo.material.color.setRGB(0.7 * k * far, 0.22 * k * far, 0.05 * k * far); }   /* (what is made to be seen from the far door is not a wall of orange at its own) */
}
const RINGS = ['ring-se', 'ring-sw', 'ring-nw', 'ring-ne']; let fresh = true; G.on('foes', (add) => { if (!add) fresh = true; });
export const DEEP = {
  id: 'deep', floor, roof, build,
  rooms: [
    { id: 'wet', box: [45, W6.seam, -56, -41], hearth: { ...W6.hearth, reach: 9.5 }, dead: [{ x: 48.2, z: -49.6, yaw: -PI / 2, y: W6.y, sight: 9 }] },
    { id: 'drip', box: [W6.seam, 95, -56, -41], hearth: { ...W6.last }, dead: [{ x: 62.6, z: -49, yaw: PI / 2, y: W6.y, sight: 9 }, { x: 58.9, z: -44, yaw: PI / 2, y: W6.y, sight: 9 }] },
    { id: 'dark', box: [90, 100.4, -53, 3], tall: [-36, -20], hearth: { ...W7.hearth }, dead: [{ x: 93.6, z: -29.5, yaw: PI, y: W7.y, heap: 4.5 }, { x: 98.2, z: -25, yaw: PI, y: W7.y, heap: 4.5 }, { x: 94.2, z: -15.5, yaw: 0, y: W7.y, sight: 13 }, { x: 95.3, z: -6.4, yaw: 0, y: W7.y, sight: 15 }, { x: 97.7, z: -4.9, yaw: 0, y: W7.y, sight: 16 }] },
  ],
  drips: FALLS.map(([x, z]) => ({ x, z, r: WET.r, k: WET.k, y: [W6.y - 1, W6.y + 5] })),
  step: (x, z) => (in6(x, z, 0) && toDry(x, z) > 1.1 ? 'step_water' : null),
  plan: [[W6.x0, W6.z1, W6.x1, W6.z0], [67, -53, 99.4, -49], [95.7, -49, 98.7, -34], [W7.x0, W7.z0, W7.x1, W7.z1]],
  tick(p, dt) {
    const k = build.kit, w = ROOMSOF.wet, d = ROOMSOF.drip; if (!k) return; leaves(p, dt); const last = k.lit(d);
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
      'ironhaven-embers-dark': row('the long dark', 'A long, dark hall. The one fire in it is cold, at the far end. Until you light it the five undead here get up again every time you put them down. Beside the fire is a heavy iron door in a pale frame, the way to the boss. Hold the key to push it. It stays where you leave it.', 'There is a cold fire at the far end. Get to it and light it, then push the door.', [97.2, -37, PI], -34, ['ash', 'stair', 'wet', 'drip']),
    };
  },
};
