/* global THREE */
/* The Crypt of Embers, its fourth piece (Session 3644): rooms 8 to 10, THE RING OF STONES, THE OLDEST STONE, THE STRAIGHT STAIR.
   8 the ring: a black round hall under a dome, and one shaft of grey day at its far side, down through the chimney's grate. What
     looks like a heap of its stones before that light is the stone giant (actors/colossus.js), set here by the row it is given:
     its light is an ember's, and is seen and struck only while one of the ring's four hearths burns. A hearth is a room of the
     dungeon's (a quarter of the ring each), so where it burns the one who lies there stays down. Whatever the giant brings
     down beside a hearth puts it out and breaks the dead there; and when nobody is near it, it goes to put one out (`HUNT`).
     Beaten, the four take, one after another, and the way to 9 comes open. Not beaten, they are cold whenever its room is made again
   9 the oldest stone: one stone, its writing cut across by newer strokes. Nothing says what they are
   10 the straight stair: up under the ash hall to the grille in the last fire's floor, which is pushed up from under, once
   Every number is a first guess */
import { RoomMesher, headAt, SURF, DAY, light as bake } from './ironhaven-rooms-light.js';
import { ID, RISE, ROOMSOF } from './embers.js';
import { INK, frame, arch, binding, boulder, hearth, ready } from './embers-fire.js';
import { flames } from './ironhaven-rooms-furnace-fire.js';
import { Heave } from './embers-push.js';
import { gloomVolume } from '../render/gloom.js';
import { G, say } from '../game/ctx.js';
import { S, count, flag, give, setFlag } from '../game/state.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const R8 = { x: 67.4, z: 0, r: 23, y: -34, spring: 7.5, rise: 12.5, n: 48, day: { x: 50.4, z: 0, r: 4, y: -14 }, fire: 9.6, bowl: 0.8, reach: 13, stones: 20.7, giant: { x: 57.6, z: 0 } };
const Y = R8.y, way9 = { x: 0, y: Y, w: 2.6, h: 3.5, rise: 1.0 }, inDoor = { x: 0, y: Y, w: 2.6, h: 3.9, rise: 1.0 };
export const R9 = { x0: 30, x1: 43, z0: 6.5, z1: 16.5, spring: 3.1, rise: 2.9, pass: { x1: 47.8, z: 11.5 }, stone: { x: 32.6, z: 11.5 }, chest: { x: 36.6, z: 15.5 } };
/* the stair's line, from its foot to its head: a flight, a landing, a flight, a landing, and the steep last one that leaves
   headroom under the hall */
export const R10 = { z0: 3.1, z1: 5.2, line: [[41.3, -34], [25.7, -21], [24, -21], [8.6, -8], [6.9, -8], [-1.1, 0]], end: 43, link: [41.3, 43], h: 2.75, rise: 0.8 };
const stairY = (x) => { const L = R10.line; if (x >= L[0][0]) return L[0][1]; for (let i = 0; i + 1 < L.length; i++) if (x >= L[i + 1][0]) return L[i][1] + (L[i + 1][1] - L[i][1]) * (L[i][0] - x) / (L[i][0] - L[i + 1][0]); return 0; };
const mz = (R10.z0 + R10.z1) / 2, hz = (R10.z1 - R10.z0) / 2, W10 = { x: mz, y: 0, w: hz * 2, h: R10.h, rise: R10.rise }, stairTop = (x, z) => (x <= 1.1 ? 0 : Math.min(-0.14, stairY(x) + headAt(W10, z)));
const dist = (x, z) => Math.hypot(x - R8.x, z - R8.z), dome = (r) => Y + R8.spring + R8.rise * Math.sqrt(Math.max(0, 1 - (Math.min(r, R8.r) / R8.r) ** 2)), offDay = (x, z) => Math.hypot(x - R8.day.x, z - R8.day.z);
const midz = (R9.z0 + R9.z1) / 2, vault9 = (z) => Y + R9.spring + R9.rise * Math.sqrt(Math.max(0, 1 - ((z - midz) / 5) ** 2));
function where(x, z, pad) {
  if (dist(x, z) <= R8.r + pad && !(x > R8.x + R8.r)) return 8; if (x > R9.x1 && x < R9.pass.x1 && Math.abs(z - R9.pass.z) <= 1.3 + pad) return 'pass';
  if (x >= R9.x0 - pad && x <= R9.x1 + pad && z >= R9.z0 - pad && z <= R9.z1 + pad) return 9; if (x >= R10.link[0] - pad && x <= R10.link[1] + pad && z >= R10.z1 && z < R9.z0) return 'link';
  return x >= -1.1 && x <= R10.end + pad && z >= R10.z0 - pad && z <= R10.z1 + pad ? 10 : null;
}
function floor(x, z, pad = 0) { const w = where(x, z, pad); return w === null ? null : w === 10 ? stairY(x) : Y; }
function roof(x, z, pad = 0) { const w = where(x, z, pad); return w === 8 ? (offDay(x, z) < R8.day.r - 0.4 ? R8.day.y - 0.2 : dome(dist(x, z))) : w === 'pass' ? headAt({ ...way9, x: R9.pass.z }, z) : w === 9 ? vault9(clamp(z, R9.z0 + 0.05, R9.z1 - 0.05)) : w === 'link' ? Y + 2.8 : x <= 1.1 ? 5 : stairTop(x, clamp(z, R10.z0, R10.z1)); }

/* the four quarters: which way each lies from the middle. The ids are kept in a save */
const QUARTERS = [['ring-se', 1, 1], ['ring-sw', -1, 1], ['ring-nw', -1, -1], ['ring-ne', 1, -1]], IDS = QUARTERS.map((q) => q[0]);
const rooms = QUARTERS.map(([id, sx, sz], i) => ({ id, box: [sx > 0 ? R8.x : R8.x - 24, sx > 0 ? R8.x + 24 : R8.x, sz > 0 ? 0 : -24, sz > 0 ? 24 : 0], tall: [-37, -14.2], sees: [...IDS, 'oldest'], hearth: { x: R8.x + sx * R8.fire, z: sz * R8.fire, y: Y + 1.02, r: R8.bowl, foot: Y, reach: R8.reach },
  dead: [{ x: R8.x + sx * (i % 2 ? 15 : 13.6), z: sz * (i % 2 ? 6.4 : 14.8), y: Y, yaw: Math.atan2(sx, sz), heap: 5, sight: 7.5 }] }));
rooms.push({ id: 'oldest', box: [29, 47.4, 5.2, 17.5], tall: [-37, -24], sees: [...IDS, 'straight'] }, { id: 'straight', box: [-1.1, 43.6, 3, 5.3], tall: [-37, -0.7], sees: ['oldest', 'last'] });

/* ---------------- what the giant asks of this place (actors/colossus.js, `arena`) ---------------- */
/* how long a fire is let burn before the giant minds it; how long its light still shows after the last has gone out; and how
   near to a hearth's middle the middle of a blow has to be */
export const BURN = { kept: 32, glow: 8, near: 2.7 };
/* the ring's dead lie this much longer (seconds) before they begin to stir than any others here: with the giant on its feet, one more on you every eight seconds left no time to draw a bow */
export const LIE = 16;
let K0 = null, seenT = -1, any = false, lastLit = -99; const since = {}; const lit = (id) => !!K0 && K0.lit(ROOMSOF[id]), giant = () => G.foes.find((f) => f.id === 'embers:giant'), beaten = () => !!S.w.dead['embers:giant'];
const BLACK = { wall: 0x4a494b, deep: 0x3a3a3d, floor: 0x55534f, trim: 0x64615c };
const ARENA = {
  x: R8.x, z: R8.z, round: true, half: 17.5, walk: 14.5, keepIn: 18.5, rest: 12, black: true, hue: [2.4, 0.78, 0.14], slab: 0x2f2e2d,
  lit() { if (seenT !== G.t) { seenT = G.t; if (IDS.some(lit)) lastLit = G.t; any = G.t - lastLit < BURN.glow; } return any; },
  fires: () => IDS.filter((id) => lit(id) && G.t - (since[id] ?? G.t) > BURN.kept).map((id) => ROOMSOF[id].hearth),
  hit(x, z, r, f) {
    for (const id of IDS) { const h = ROOMSOF[id].hearth; if (lit(id) && Math.hypot(h.x - x, h.z - z) < BURN.near) { K0.douse(ROOMSOF[id]); G.cam?.shake(0.2); } }
    for (const q of G.foes) if (q.ember && !q.dead && IDS.includes(q.ember.room.id) && Math.hypot(q.pos.x - x, q.pos.z - z) < r) { const dx = q.pos.x - x, dz = q.pos.z - z, l = Math.hypot(dx, dz) || 1; q.hp = 0; q.onDie(f, dx / l, dz / l); }
  },
};

/* the day through the grate on every corner of a mesh: a pool under it with a soft edge, and what the pool gives back to the room */
function day(M, a) {
  const P = M.p, N = M.n, D = R8.day; for (let i = 0; i < P.length / 3; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], o = offDay(x, z); let v = 0;
    if (y < D.y) v += (1 - sm(3.2, 6.6 + (dome(dist(x, z)) - y) * 0.04, o)) * (Math.max(0, ny) * 0.95 + 0.16) * (y > -20 ? 1.4 : 1);
    const dx = D.x - x, dy = Y + 0.6 - y, dz = D.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1; v += 7.5 * (0.3 + 0.7 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) / (34 + d2);
    a[i * 2 + 1] += v;
  }
  return a;
}
const lay = (M, name, room, L, kit, sky) => { let a = bake(M, L); if (sky) a = day(M, a); const m = M.mesh(name); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(room); m.castShadow = false; m.receiveShadow = true; m.updateMatrix(); return m; };

function build(g, zone, kit) {
  K0 = kit; const out = { fires: [], glows: [], spots: [], chests: [] };
  /* one room lies under another here, and the first piece's two gave no height: without one, whoever is on the stair is taken to be in the hall over it */
  ROOMSOF.last.sees = [...(ROOMSOF.last.sees || []), 'straight']; ROOMSOF.last.tall = [-0.7, 14]; ROOMSOF.ash.tall = [-1, 14]; if (ROOMSOF.dark) ROOMSOF.dark.sees = [...(ROOMSOF.dark.sees || []), ...IDS]; if (ROOMSOF.chimney) ROOMSOF.chimney.sees = [...(ROOMSOF.chimney.sees || []), 'ring-sw', 'ring-nw'];
  /* ================ [8] the ring, a quarter at a time ================ */
  const st = TAU / R8.n, P = (r, a, y) => [R8.x + Math.cos(a) * r, y, R8.z + Math.sin(a) * r], out1 = R8.r / Math.cos(st / 2);
  QUARTERS.forEach(([id, sx, sz], q) => {
    const room = ROOMSOF[id], M = new RoomMesher(3650 + q, 1.6), Q = frame(M, [0, 0], [1, 0], [0, 1]).Q, a0 = q * PI / 2;
    /* its floor: rings of worn flags, a darker one where the giant's walk ends */
    for (let k = 0; k < 12; k++) { const r0 = k * R8.r / 12, r1 = (k + 1) * R8.r / 12, m = Math.max(1, Math.round((k + 0.5) * 1.35));
      for (let i = 0; i < m; i++) { const b0 = a0 + i / m * PI / 2, b1 = a0 + (i + 1) / m * PI / 2, j = 0.02 / Math.max(r0, 1), n = Math.max(1, Math.ceil((b1 - b0) / Math.min(PI / 24, 2.2 / r1) - 0.01)); M.ink(k === 9 ? BLACK.deep : M.rnd() < 0.2 ? BLACK.wall : BLACK.floor, SURF.slab, 0.18);
        for (let u = 0; u < n; u++) { const c0 = b0 + (b1 - b0) * u / n + (u ? 0 : j), c1 = b0 + (b1 - b0) * (u + 1) / n - (u === n - 1 ? j : 0); Q(P(r0 + 0.02, c0, Y), P(r1 - 0.02, c0, Y), P(r1 - 0.02, c1, Y), P(r0 + 0.02, c1, Y), [0, 1, 0]); } } }
    M.ink(INK.dark, SURF.plain, 0); for (let i = 0; i < 6; i++) Q([R8.x, Y - 0.04, 0], P(out1, a0 + i * PI / 12, Y - 0.04), P(out1, a0 + (i + 1) * PI / 12, Y - 0.04), [R8.x, Y - 0.04, 0], [0, 1, 0]);
    /* its wall, side by side, and the two doors in it */
    for (let k = q * 12; k < q * 12 + 12; k++) {
      const a = k * st, c = P(R8.r, a, 0), K = frame(M, [c[0], c[2]], [-Math.sin(a), Math.cos(a)], [-Math.cos(a), -Math.sin(a)]), h = R8.r * Math.tan(st / 2), w = k === 0 ? inDoor : k === 20 ? way9 : null, top = Y + R8.spring;
      for (let c0 = 0; c0 < 5; c0++) { const y0 = Y + c0 * 1.5, y1 = y0 + 1.5; M.ink(c0 % 2 ? BLACK.wall : BLACK.deep, SURF.block, 0.14); if (!w || y0 >= w.y + w.h - 0.01) K.Q([-h, y0, 0], [h, y0, 0], [h, y1, 0], [-h, y1, 0], [0, 0, 1], c0 ? 1 : 0.7, c0 ? 1 : 0.7); }
      if (w) { /* the stone about an opening, up to the course over it */
        const yt = Y + Math.ceil((w.h - 0.01) / 1.5) * 1.5, us = []; for (let i = 0; i <= 10; i++) us.push(-Math.cos(i / 10 * PI) * w.w / 2); M.ink(BLACK.wall, SURF.block, 0.1); for (const s of [-1, 1]) K.Q([s * h, Y, 0], [s * w.w / 2, Y, 0], [s * w.w / 2, yt, 0], [s * h, yt, 0], [0, 0, 1]); for (let i = 0; i < 10; i++) { const y0 = headAt(w, us[i]), y1 = headAt(w, us[i + 1]); K.Q([us[i], y0, 0], [us[i + 1], y1, 0], [us[i + 1], yt, 0], [us[i], yt, 0], [0, 0, 1]); K.Q([us[i], y0, 0], [us[i + 1], y1, 0], [us[i + 1], y1, -0.9], [us[i], y0, -0.9], [-(us[i] + us[i + 1]), -1, 0], 0.7, 0.7, 0.5, 0.5); } const hs = headAt(w, w.w / 2 - 1e-4); for (const s of [-1, 1]) K.Q([s * w.w / 2, Y, 0], [s * w.w / 2, Y, -0.9], [s * w.w / 2, hs, -0.9], [s * w.w / 2, hs, 0], [-s, 0, 0], 0.7, 0.5, 0.5, 0.8); arch(K, w, Y, 0.12, 0.42);
        const E = (u) => { const [x, z] = K.w(u, 0); return [x, z]; }; for (const s of [-1, 1]) { const p = E(s * w.w / 2), e = E(s * h); kit.hold(...p, ...e, R8.x, 0, Y - 2, Y + 12); } { const p = E(-h), e = E(h); kit.hold(...p, ...e, R8.x, 0, Y + w.h, Y + 12); }
      } else { const p = P(out1, a - st / 2, 0), e = P(out1, a + st / 2, 0); kit.hold(p[0], p[2], e[0], e[2], R8.x, 0, Y - 2, Y + 12); }
      M.ink(BLACK.trim, SURF.block, 0.08); K.B(-h, h, top - 0.3, top, 0, 0.24);
      /* the dome over this side, ring over ring, left open under the grate */
      for (let j = 0; j < 11; j++) { const r = (i) => R8.r * Math.cos(i / 11 * PI / 2), r0 = r(j), r1 = j === 10 ? 0.02 : r(j + 1), m = P((r0 + r1) / 2, a, 0); if (offDay(m[0], m[2]) < 4.0) continue; const C = (r, b, y) => { const p = P(r, b, y), o = offDay(p[0], p[2]); if (o < 4.4) { const k = 4.4 / (o || 1); p[0] = R8.day.x + (p[0] - R8.day.x) * k; p[2] = R8.day.z + (p[2] - R8.day.z) * k; } return p; };   /* (a corner that would hang in the shaft is put back to its edge) */ M.ink(j % 2 ? BLACK.deep : BLACK.wall, SURF.stone, 0.1); const y0 = dome(r0), y1 = dome(r1), f = 1 / Math.cos(st / 2); Q(C(r0 * f, a - st / 2, y0), C(r0 * f, a + st / 2, y0), C(r1 * f, a + st / 2, y1), C(r1 * f, a - st / 2, y1), [-Math.cos(a), -1.2, -Math.sin(a)]); }
    }
    /* three ribs to a quarter, and at the foot of each one of the stones */
    for (let i = 0; i < 3; i++) {
      const a = a0 + PI / 12 + i * PI / 6, tx = -Math.sin(a) * 0.4, tz = Math.cos(a) * 0.4, n = 12, at = (j) => { const u = j / n * PI / 2 * 0.985, r = R8.r * Math.cos(u) - 0.1; return P(r, a, dome(r)); };
      for (let j = 0; j < n; j++) { const b = at(j), e = at(j + 1); if (offDay((b[0] + e[0]) / 2, (b[2] + e[2]) / 2) < 5) continue; const D = 0.45, w = (p, s, d) => [p[0] + tx * s, p[1] - d, p[2] + tz * s]; M.ink(BLACK.trim, SURF.block, 0.12); Q(w(b, -1, D), w(b, 1, D), w(e, 1, D), w(e, -1, D), [-Math.cos(a), -1.5, -Math.sin(a)]); for (const s of [-1, 1]) Q(w(b, s, D), w(e, s, D), w(e, s, -0.1), w(b, s, -0.1), [tx * s, 0, tz * s], 0.8, 0.8, 0.6, 0.6); }
      const p = P(R8.stones, a, 0), hh = 4.6 + 1.3 * M.rnd(); M.at(p[0], Y, p[2], -a + (M.rnd() - 0.5) * 0.12); binding(M, 0, 0, 0.55, 0.95, hh, 0, [3, 4, 7, 10]); M.at(0, 0, 0); zone.box(p[0], p[2], 0.55, 0.95, -a, Y - 1, Y + hh);
      if (i !== 1) for (let k = 0; k < 4; k++) { const e = P(R8.stones - 0.6 + 1.6 * M.rnd(), a + (M.rnd() - 0.5) * 0.3, 0), rr = 0.14 + 0.2 * M.rnd(); boulder(M, e[0], Y + rr * 0.3, e[2], rr, BLACK.wall); }
    }
    const h = room.hearth; M.at(0, Y, 0); hearth(M, { x: h.x, z: h.z, r: h.r, y: h.y - Y }, 0.6, true); M.at(0, 0, 0); zone.circle(h.x, h.z, h.r + 0.2, Y - 1, Y + 1.1);
    const lamps = [{ x: h.x, y: h.y + 1.5, z: h.z, p: 11, reach: 20 }, { x: h.x + sx * 2, y: Y + 7, z: h.z + sz * 2, p: 4, reach: 14 }]; g.add(lay(M, ID + ':' + id, room, { lamps, panes: [], occ: [], base: [0.02, 0.012] }, kit, true));
    const fl = flames([[h.x, h.y - 0.02, h.z, 0.9, 1.45, 1], [h.x + 0.25, h.y - 0.02, h.z + 0.2, 0.6, 0.95, 0.9], [h.x - 0.25, h.y - 0.02, h.z - 0.14, 0.6, 1.05, 0.9]], ID + ':' + id + ':flames'); fl.visible = false; room.flames = fl; g.add(fl);
  });
  /* the throat under the grate, and the collar that carries it: seen from everywhere in the ring */
  { const M = new RoomMesher(3656, 0), Q = frame(M, [0, 0], [1, 0], [0, 1]).Q, D = R8.day, n = 28, p = (r, a, dy, flat) => { const x = D.x + Math.cos(a) * r, z = D.z + Math.sin(a) * r; return [x, flat ?? dome(dist(x, z)) + dy, z]; };
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, nn = [-Math.cos(m), 0, -Math.sin(m)]; M.ink(BLACK.wall, SURF.block, 0.14); Q(p(D.r, a, -0.35), p(D.r, b, -0.35), p(D.r, b, 0, D.y), p(D.r, a, 0, D.y), nn); M.ink(BLACK.trim, SURF.block, 0.12); Q(p(D.r, a, -0.35), p(D.r, b, -0.35), p(6.7, b, -0.25), p(6.7, a, -0.25), [0, -1, 0]); Q(p(6.7, a, -0.25), p(6.7, b, -0.25), p(6.7, b, 0.3), p(6.7, a, 0.3), [-nn[0], 0, -nn[2]]); }
    g.add(lay(M, ID + ':throat', ROOMSOF['ring-sw'], { lamps: [], panes: [], occ: [], base: [0.02, 0.05] }, kit, true)); }
  /* the day itself, over its bars; and the shaft of it, seen on the ash in the air: the far side of a drum, brightest through its middle, so that whatever stands before it is black against it */
  { const D = R8.day, sky = new THREE.Mesh(new THREE.CircleGeometry(D.r, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false })); sky.rotation.x = PI / 2; sky.position.set(D.x, D.y - 0.05, D.z); sky.name = ID + ':ring:day'; sky.updateMatrix(); g.add(sky); build.sky = sky.material.color;
    const B = new RoomMesher(3661, 0); B.ink(INK.iron, SURF.plain, 0.05); for (let i = -5; i <= 5; i++) { const h = Math.sqrt(D.r * D.r - (i * 0.68) ** 2); B.box(D.x + i * 0.68, D.y - 0.1, D.z, 0.05, 0.015, h); if (i % 2 === 0) B.box(D.x, D.y - 0.12, D.z + i * 0.68, h, 0.015, 0.05); } const bars = B.mesh(ID + ':ring:bars'); bars.geometry.setAttribute('aLamp', new THREE.BufferAttribute(new Float32Array(bars.geometry.attributes.position.count * 2).fill(0.03), 2)); bars.material = kit.stone(ROOMSOF['ring-sw']); bars.castShadow = false; bars.updateMatrix(); g.add(bars);
    const top = D.y - 0.4, h = top - Y, geo = new THREE.CylinderGeometry(D.r - 0.35, D.r - 0.1, h, 48, 1, true), u = { uC: { value: new THREE.Vector3() }, uT: { value: 0 } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'varying vec3 vN, vV; varying float vH, vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normal; vV = cameraPosition - w.xyz; vH = uv.y; vA = uv.x * 6.28318; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec3 vN, vV; varying float vH, vA; uniform vec3 uC; uniform float uT; void main(){ float k = abs(dot(normalize(vN.xz), normalize(vV.xz))); k = k * k * k; float s = 0.8 + 0.12 * sin(vA * 7.0 + uT * 0.11) + 0.1 * sin(vA * 17.0 - uT * 0.07); gl_FragColor = vec4(uC * k * s * (0.3 + 0.7 * vH) * smoothstep(0.0, 0.06, vH), 1.0); }' }));
    m.position.set(D.x, Y + h / 2, D.z); m.name = ID + ':ring:shaft'; m.renderOrder = 3; m.updateMatrix(); g.add(m); build.shaft = u; }
  if (!ROOMSOF.dark) kit.hold(R8.x + R8.r + 0.2, -1.4, R8.x + R8.r + 0.2, 1.4, R8.x, 0, Y - 2, Y + 6);
  out.glows.push(build.day = { x: R8.day.x, y: Y + 5, z: 0, r: 0.8, reach: 30, color: [0.7, 0.78, 0.9], dark: 1 });
  /* ================ [9] the oldest stone ================ */
  { const M = new RoomMesher(3657, 1.2), Q = frame(M, [0, 0], [1, 0], [0, 1]).Q, { x0, x1, z0, z1 } = R9, zz = []; for (let i = 0; i <= 12; i++) zz.push(midz - Math.cos(i / 12 * PI) * 5);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) { const a = x0 + (x1 - x0) * i / 9, b = x0 + (x1 - x0) * (i + 1) / 9, c = z0 + 10 * k / 7, d = z0 + 10 * (k + 1) / 7; M.ink(M.rnd() < 0.25 ? INK.deep : INK.floor, SURF.slab, 0.14); Q([a + 0.015, Y, c + 0.015], [b - 0.015, Y, c + 0.015], [b - 0.015, Y, d - 0.015], [a + 0.015, Y, d - 0.015], [0, 1, 0]); }
    M.ink(INK.dark, SURF.plain, 0); Q([x0, Y - 0.04, z0], [x1, Y - 0.04, z0], [x1, Y - 0.04, z1], [x0, Y - 0.04, z1], [0, 1, 0]);
    M.ink(INK.deep, SURF.stone, 0.08); for (let i = 0; i < 7; i++) for (let k = 0; k < 12; k++) { const a = x0 + (x1 - x0) * i / 7, b = x0 + (x1 - x0) * (i + 1) / 7; Q([a, vault9(zz[k]), zz[k]], [b, vault9(zz[k]), zz[k]], [b, vault9(zz[k + 1]), zz[k + 1]], [a, vault9(zz[k + 1]), zz[k + 1]], [0, -1, -(zz[k] + zz[k + 1] - 2 * midz) * 0.2]); }
    const link = { x0: R10.link[0], x1: R10.link[1] - 1e-3, h: 2.8 }, top = Y + R9.spring; M.ink(INK.wall, SURF.ruin, 0.1);
    Q([x0, Y, z1], [x1, Y, z1], [x1, top, z1], [x0, top, z1], [0, 0, -1], 0.7, 0.7); Q([x0, Y, z0], [link.x0, Y, z0], [link.x0, top, z0], [x0, top, z0], [0, 0, 1], 0.7, 0.7); Q([link.x1, Y, z0], [x1, Y, z0], [x1, top, z0], [link.x1, top, z0], [0, 0, 1], 0.7, 0.7); Q([link.x0, Y + link.h, z0], [link.x1, Y + link.h, z0], [link.x1, top, z0], [link.x0, top, z0], [0, 0, 1]);
    for (let k = 0; k < 12; k++) { const a = zz[k], b = zz[k + 1]; Q([x0, Y, a], [x0, Y, b], [x0, vault9(b), b], [x0, vault9(a), a], [1, 0, 0], 0.7, 0.7); }
    { const w = { ...way9, x: R9.pass.z }, cuts = [...zz, w.x - 1.3, w.x + 1.3]; for (let i = 1; i < 8; i++) cuts.push(w.x - Math.cos(i / 8 * PI) * 1.3); cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2; if (b - a < 1e-4) continue; const on = Math.abs(m - w.x) < 1.3; Q([x1, on ? headAt(w, a) : Y, a], [x1, on ? headAt(w, b) : Y, b], [x1, vault9(b), b], [x1, vault9(a), a], [-1, 0, 0]); if (on) Q([x1, headAt(w, a), a], [x1, headAt(w, b), b], [R9.pass.x1, headAt(w, b), b], [R9.pass.x1, headAt(w, a), a], [0, -1, w.x - m], 0.8, 0.8, 0.5, 0.5); }
      const hs = headAt(w, w.x + 1.2999); for (const s of [-1, 1]) Q([x1, Y, w.x + s * 1.3], [R9.pass.x1, Y, w.x + s * 1.3], [R9.pass.x1, hs, w.x + s * 1.3], [x1, hs, w.x + s * 1.3], [0, 0, -s], 0.7, 0.7); M.ink(INK.floor, SURF.slab, 0.1); Q([x1 - 0.02, Y, w.x - 1.3], [R9.pass.x1, Y, w.x - 1.3], [R9.pass.x1, Y, w.x + 1.3], [x1 - 0.02, Y, w.x + 1.3], [0, 1, 0]); }
    M.ink(INK.wall, SURF.ruin, 0.1); for (const [x, s] of [[link.x0, 1], [link.x1, -1]]) Q([x, Y, R10.z1], [x, Y, z0], [x, Y + link.h, z0], [x, Y + link.h, R10.z1], [s, 0, 0]); Q([link.x0, Y, R10.z1], [link.x1, Y, R10.z1], [link.x1, Y, z0], [link.x0, Y, z0], [0, 1, 0]); Q([link.x0, Y + link.h, R10.z1], [link.x1, Y + link.h, R10.z1], [link.x1, Y + link.h, z0], [link.x0, Y + link.h, z0], [0, -1, 0]);
    /* the stone, older and rougher than any in the ring, on a step of its own; and what has been done to it: new strokes cut over the old rows, pale as the inside of a stone is, their dust still at its foot */
    const s = R9.stone; M.ink(INK.trim, SURF.block, 0.1).box(s.x, Y + 0.09, s.z, 1.1, 0.09, 1.5); zone.floor(s.x, s.z, 1.1, 1.5, 0, Y + 0.18); M.at(s.x, Y + 0.18, s.z); binding(M, 0, 0, 0.42, 0.95, 3.7, 0, [2, 3, 5, 6, 8]); M.at(0, 0, 0); zone.box(s.x, s.z, 0.42, 0.95, 0, Y - 1, Y + 3.9);
    const face = (y) => s.x + 0.42 * (1 - 0.16 * y / 3.7) + 0.012, cut = (y0, z0_, y1, z1_, w) => { const l = Math.hypot(y1 - y0, z1_ - z0_) || 1, ny = (z1_ - z0_) / l * w, nz = -(y1 - y0) / l * w, C = (y, z) => [face(y), Y + 0.18 + y, s.z + z]; M.ink(0xf2ede0, SURF.plain, 0.05); Q(C(y0 - ny * 0.3, z0_ - nz * 0.3), C(y1 - ny, z1_ - nz), C(y1 + ny, z1_ + nz), C(y0 + ny * 0.3, z0_ + nz * 0.3), [1, 0, 0]); };
    for (const y of [0.88, 1.24, 1.98, 2.3]) for (let i = 0; i < 9; i++) { if (M.rnd() < 0.25) continue; const z = -0.68 + i * 0.17 + (M.rnd() - 0.5) * 0.06, t = i % 3; if (t === 0) cut(y - 0.17, z, y + 0.17, z + 0.03, 0.02); else if (t === 1) { cut(y - 0.15, z - 0.05, y + 0.02, z + 0.07, 0.018); cut(y + 0.16, z - 0.05, y + 0.02, z + 0.07, 0.018); } else cut(y - 0.05, z - 0.07, y + 0.08, z + 0.08, 0.022); } cut(0.75, -0.6, 2.55, 0.56, 0.026);
    M.ink(0xcfc9ba, SURF.plain, 0.1); for (let i = 0; i < 26; i++) { const x = s.x + 0.5 + 0.5 * M.rnd(), z = s.z - 0.8 + 1.6 * M.rnd(), r = 0.015 + 0.035 * M.rnd(); M.box(x, Y + 0.19, z, r, r * 0.6, r * 1.2, M.rnd() * 3); }
    kit.hold(x0, z0, x0, z1, 36, midz, Y - 2, Y + 8); kit.hold(x0, z1, x1, z1, 36, midz, Y - 2, Y + 8); kit.hold(x0, z0, link.x0, z0, 36, midz, Y - 2, Y + 8); kit.hold(link.x0, R10.z1, link.x0, z0, 42, 6, Y - 2, Y + 8); kit.hold(link.x1, R10.z1, link.x1, z0, 42, 6, Y - 2, Y + 8); for (const q of [-1, 1]) { kit.hold(x1, q > 0 ? z1 : z0, x1, R9.pass.z + q * 1.3, 36, midz, Y - 2, Y + 8); kit.hold(x1, R9.pass.z + q * 1.3, R9.pass.x1, R9.pass.z + q * 1.3, 45, R9.pass.z, Y - 2, Y + 8); }
    const a = bake(M, { lamps: [], panes: [], occ: [], base: [0, 0.1] }); for (let i = 0; i < a.length / 2; i++) { const dx = s.x + 2.6 - M.p[i * 3], dy = Y + 3.4 - M.p[i * 3 + 1], dz = s.z - M.p[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz; a[i * 2 + 1] += 1.6 * (0.3 + 0.7 * Math.max(0, (M.n[i * 3] * dx + M.n[i * 3 + 1] * dy + M.n[i * 3 + 2] * dz) / Math.sqrt(d2))) / (1.5 + d2); }
    const m = M.mesh(ID + ':oldest'); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(ROOMSOF.oldest); m.castShadow = false; m.receiveShadow = true; m.updateMatrix(); g.add(m);
    out.chests.push({ id: 'embers:oldest', x: R9.chest.x, z: R9.chest.z, yaw: 0, tier: 3, reach: 3 });
    /* the slab that stands in the way in while the giant does */
    const B = new RoomMesher(3658, 0); B.ink(BLACK.trim, SURF.block, 0.06).box(0, 1.8, 0, 0.3, 1.8, 1.36); B.ink(BLACK.wall, SURF.block, 0.06).box(0.3, 2.2, 0, 0.05, 0.9, 0.9); const bar = B.mesh(ID + ':bar'); bar.geometry.setAttribute('aLamp', new THREE.BufferAttribute(new Float32Array(bar.geometry.attributes.position.count * 2).fill(0.12), 2)); bar.material = kit.stone(ROOMSOF['ring-sw']); bar.matrixAutoUpdate = true; bar.position.set(46.6, Y, R9.pass.z); g.add(bar); build.bar = { m: bar, k: 0, box: zone.box(46.6, R9.pass.z, 0.32, 1.4, 0, Y - 1, Y + 5) };
  }
  /* ================ [10] the straight stair ================ */
  { const M = new RoomMesher(3659, 1.4), Q = frame(M, [0, 0], [1, 0], [0, 1]).Q, L = R10.line, us = [-1, -0.5, 0, 0.5, 1].map((u) => mz + u * hz), dip = (z) => 0.05 * (1 - ((z - mz) / hz) ** 2), ribs = [];
    for (let i = 0; i + 1 < L.length; i++) { const [xa, ya] = L[i], [xb, yb] = L[i + 1]; if (ya === yb) { M.ink(INK.trim, SURF.slab, 0.1); Q([xb, ya, R10.z0], [xa, ya, R10.z0], [xa, ya, R10.z1], [xb, ya, R10.z1], [0, 1, 0]); ribs.push((xa + xb) / 2); continue; }
      const n = Math.round((yb - ya) / 0.22), dx = (xa - xb) / n, dy = (yb - ya) / n; for (let k = 0; k < n; k++) { const x = xa - k * dx, y = ya + (k + 1) * dy; M.ink(k % 3 ? INK.floor : INK.trim, SURF.block, 0.12); for (let j = 0; j < 4; j++) { const a = us[j], b = us[j + 1], p = y - dip(a), q = y - dip(b); Q([x - dx, p, a], [x + 0.02, p, a], [x + 0.02, q, b], [x - dx, q, b], [0, 1, 0]); Q([x, y - dy - 0.06, a], [x, y - dy - 0.06, b], [x, q, b], [x, p, a], [1, 0, 0], 0.55, 0.55, 0.95, 0.95); } } }
    const xs = [-1.1, 1.1, 1.1001, 1.8, 3, 5, 6.9, 8.7]; for (let x = 11; x < 41; x += 2.2) xs.push(x); xs.push(24, 25.7, 41.3, R10.end); xs.sort((a, b) => a - b); const zc = []; for (let i = 0; i <= 8; i++) zc.push(mz - Math.cos(i / 8 * PI) * hz); const side = (x) => (x <= 1.1 ? -0.02 : Math.min(-0.14, stairY(x) + R10.h - R10.rise));
    for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 0.01) continue; M.ink(INK.wall, SURF.ruin, 0.1); for (const [z, n] of [[R10.z0, 1], [R10.z1, -1]]) { const parts = n < 0 && b > R10.link[0] ? [[a, Math.min(b, R10.link[0])]] : [[a, b]]; for (const [p, q] of parts) if (q - p > 0.01) Q([p, stairY(p) - 0.3, z], [q, stairY(q) - 0.3, z], [q, side(q + 1e-3 * (q <= 1.1 ? -1 : 0)), z], [p, side(p), z], [0, 0, n], 0.7, 0.7, 1, 1); }
      if (a >= 1.1) { M.ink(INK.deep, SURF.stone, 0.08); for (let k = 0; k < 8; k++) Q([a, stairTop(a + 1e-4, zc[k]), zc[k]], [b, stairTop(b, zc[k]), zc[k]], [b, stairTop(b, zc[k + 1]), zc[k + 1]], [a, stairTop(a + 1e-4, zc[k + 1]), zc[k + 1]], [0, -1, 0]); } }
    M.ink(INK.wall, SURF.ruin, 0.1); Q([R10.end, Y - 0.2, R10.z0], [R10.end, Y - 0.2, R10.z1], [R10.end, Y + 3, R10.z1], [R10.end, Y + 3, R10.z0], [-1, 0, 0]); Q([41.3, Y, R10.z0], [R10.end, Y, R10.z0], [R10.end, Y, R10.z1], [41.3, Y, R10.z1], [0, 1, 0]); Q([1.1, -0.14, R10.z0], [1.1, -0.14, R10.z1], [1.1, 0, R10.z1], [1.1, 0, R10.z0], [-1, 0, 0]); Q([R10.link[0], Y + 2.8, R10.z1], [R10.end, Y + 2.8, R10.z1], [R10.end, Y + 3, R10.z1], [R10.link[0], Y + 3, R10.z1], [0, 0, -1]); void ribs;
    const H = R10.link[0]; for (let x = -1.1; x < R10.end; x += 4.41) { const b = Math.min(R10.end, x + 4.41), lo = stairY(b) - 3, hi = x < 1.1 ? -0.15 : Math.min(-0.15, stairY(x) + 3.4); kit.hold(x, R10.z0, b, R10.z0, x, mz, lo, hi); if (x < H) kit.hold(x, R10.z1, Math.min(b, H), R10.z1, x, mz, lo, hi); } kit.hold(R10.end, R10.z0, R10.end, R10.z1, 40, mz, Y - 2, Y + 4); kit.hold(H, R10.z1, R10.end, R10.z1, 42, mz, Y + 2.8, Y + 4);
    const a = bake(M, { lamps: [], panes: [], occ: [], base: [0, 0.12] }); for (let i = 0; i < a.length / 2; i++) { const y = M.p[i * 3 + 1], x = M.p[i * 3]; a[i * 2 + 1] += 0.5 * Math.exp(-Math.hypot(x, y) / 5); } const m = M.mesh(ID + ':straight'); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(ROOMSOF.straight); m.castShadow = false; m.receiveShadow = true; m.updateMatrix(); g.add(m);
    /* the grille over its head: a floor to whoever is over it and a lid to whoever is under, until it has been pushed up */
    const B = new RoomMesher(3660, 0); B.ink(INK.iron, SURF.plain, 0.1); for (let i = 0; i < 9; i++) B.box(0.14 + i * 0.24, -0.03, 0, 0.028, 0.028, 1.1); B.ink(INK.rust, SURF.plain, 0.1); for (const z of [-0.99, -0.35, 0.35, 0.99]) B.box(1.1, -0.035, z, 1.16, 0.035, 0.05);
    const lid = B.mesh(ID + ':lid'); lid.geometry.setAttribute('aLamp', new THREE.BufferAttribute(new Float32Array(lid.geometry.attributes.position.count * 2).fill(0.5), 2)); lid.material = kit.stone(ROOMSOF.last); lid.matrixAutoUpdate = true; lid.position.set(-1.1, 0, mz); g.add(lid); build.lid = { m: lid, k: 0, y: zone.floor(0, mz, 1.1, hz, 0, 0), box: zone.box(-0.1, mz, 1.0, hz, 0, -4, -0.12) };
    out.spots.push({ id: 'embers:grille', x: 1.5, z: mz, y: stairY(1.5), r: 1.7, door: true, label: 'Hold to push up the grille', when: () => !flag('embers:grille') && !lift.on && G.player.pos.y < -1, act: (q, play) => lift.begin(play) });
  }
  return out;
}
/* its dark, and the oldest stone's: none under the grate, and the same everywhere else as the way down has (embers-chimney.js),
   whose volume lies over half the ring: two that differ would leave a line across the floor. Only two volumes are drawn at once,
   so this one is somewhere else altogether to whoever is not down here */
const down = () => !!G.player && G.player.pos.y < -21 && G.player.pos.x < 92 && G.player.pos.z > -24;
gloomVolume({ zone: ID, get x() { return down() ? 45 : 1e5; }, z: 0, hx: 47, hz: 24.5, top: -13.4, dark: 0.965, mouth: [R8.day.x, R8.day.z], ramp: [2, 15] });

/* the grille over the last step: put up with both hands and the back, a step climbed for each shove, till it goes over by itself */
const LIFT = 0.55, under = (k) => 1.25 - k;
const lift = new Heave({
  take: 2.4, label: 'Hold to push up the grille', at: (k) => [under(k), (R10.z0 + R10.z1) / 2, PI / 2],
  hands(P, k, e) { const x = under(k), y = Math.min(2.0, (x + 0.85) * Math.tan(LIFT * k) - stairY(x) - 0.04); P.rw = P.lw = 1; P.rh.set(0.24, y, -0.25); P.lh.set(-0.24, y, -0.25); P.rd.set(0, 0.2, -1); P.lean = 0.06 + 0.1 * e; P.crouch = 0.16 * (1 - e); P.head = 0.35; },
  view: { pos: new THREE.Vector3(3.0, 1.75, 1.7), at: new THREE.Vector3(0.3, -0.25, 4.1), fov: 52 },   /* (behind you there is only the stair) */
  shove() { say('stone_push', G.player.pos, 0.7); G.cam?.shake(0.05); },
  done() { setFlag('embers:grille'); say('gate_clank', G.player.pos, 0.6); G.cam?.shake(0.2); G.emit('save'); },
});
let fresh = false, won = 0; G.on('foes', (add) => { if (add) return; fresh = true; won = 0; lastLit = -99; seenT = -1; });
export const RING = {
  id: 'ring', floor, roof, build, rooms, opens: ['ring', 'grille'],
  foes: () => [{ id: 'embers:giant', kind: 'colossus', zone: ID, x: R8.giant.x, z: R8.giant.z, y: Y, yaw: -PI / 2, arena: ARENA }],
  plan: [[R8.x - 23, -9, R8.x + 23, 9], [R8.x - 16.5, -16.5, R8.x + 16.5, 16.5], [R8.x - 9, -23, R8.x + 9, 23], [R9.x0, R9.z0, R9.x1, R9.z1], [R9.x1, 10.2, R9.pass.x1, 12.8]],
  tick(p, dt) {
    if (!K0) return; const f = giant(), k = 0.35 + 0.65 * DAY.k, set = (id, v) => ROOMSOF[id].u.uSkyIn.value.set(v * 0.92, v, v * 1.12); for (const id of IDS) set(id, 2.3 * k); build.sky.setRGB(1.5 * k, 1.62 * k, 1.8 * k); build.shaft.uC.value.set(0.15 * k, 0.165 * k, 0.19 * k); build.shaft.uT.value = G.t; set('oldest', 0.34); set('straight', 0.24); const D = build.day; D.color[0] = 0.62 * k; D.color[1] = 0.7 * k; D.color[2] = 0.82 * k;
    for (const id of IDS) if (!lit(id)) since[id] = null; else since[id] ??= G.t;
    if (f && !f.dead) for (const q of G.foes) if (q.dead && q.ember && !q.ember.still && q.ember.at > 0 && q.ember.at < RISE.lie && IDS.includes(q.ember.room.id)) q.ember.at -= dt * (1 - RISE.lie / (RISE.lie + LIE));
    /* made again with the giant whole: its hearths are cold, as they were found */
    if (fresh) { fresh = false; lift.stop(); lift.k = 0; if (f && !f.dead) for (const id of IDS) if (lit(id)) K0.douse(ROOMSOF[id]); }
    if (f && f.dead) { won += dt; IDS.forEach((id, i) => { if (won > 2.4 + i * 0.7 && !lit(id)) K0.light(ROOMSOF[id]); }); }
    const go = (q, on, sp) => { q.k = clamp(q.k + (on ? dt : -dt * 9) / sp, 0, 1); q.box.dead = on && q.k > 0.35; return q.k * q.k * (3 - 2 * q.k); };
    { const q = build.bar, on = beaten() && (!f || won > 5.4), was = q.k, u = go(q, on, 3.2); if (on && was === 0) say('giant_drag', q.m.position, 1); q.m.position.y = Y - 3.75 * u; q.m.visible = q.k < 1; }
    { const q = build.lid, on = !!flag('embers:grille'); lift.tick(p, dt); const u = go(q, on, 1.1), a = LIFT * lift.k; q.m.rotation.z = a + (1.95 - a) * u; q.y.y = on ? -99 : 0; if (!on) { q.box.x = under(lift.k) - 0.45 - 1.0; } }
    /* ash that comes down in the light, and nothing of the light itself */
    if (p.pos.y < -20 && p.pos.x > 40 && Math.random() < dt * 16) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 3.6; G.fx.soft.emit(R8.day.x + Math.cos(a) * r, Y + 3 + Math.random() * 12, Math.sin(a) * r, (Math.random() - 0.5) * 0.3, -0.7, (Math.random() - 0.5) * 0.3, 5, 0.035, 0.6 * k, 0.63 * k, 0.68 * k, 0.6, 0, 0.1, 0); }
  },
  heard: (p) => (p.pos.y < -28 && p.pos.x < 91 ? { cave: 0.7, shutwind: Math.max(0, 0.7 * (1 - offDay(p.pos.x, p.pos.z) / 26)) } : {}),
  jumps: ({ seasoned, S: s }) => {
    const row = (name, what, say_, at, y, setup) => ({ name: 'The Crypt of Embers: ' + name, what, hour: 11.5, zone: ID, say: say_, at, y, setup: () => { seasoned(); ready(['ash', 'stair', 'wet', 'drip'].filter((id) => ROOMSOF[id])); if (setup) setup(); const n = 90 - count('arrow'); if (n > 0) give('arrow', n); } });
    return {
      'ironhaven-embers-oldest': row('the oldest stone', 'The room behind the ring of stones, with the giant beaten. Nobody is here. One old stone stands in it, its writing cut across by newer, paler strokes. There is a chest. A stair in the corner goes up to the first fire.', 'It is quiet here. Look at the stone, then take the stair up.', [44.6, 11.5, PI / 2], Y, () => { s.w.dead['embers:giant'] = true; }),
      'ironhaven-embers-ring': row('the ring of stones', 'Just inside the door of a great black round room, a torch in your hand. The only light is grey day falling through a grate at the far side, forty metres off, on a heap of stones. The heap is the stone giant. The light that holds it up can only be seen and struck while one of the room’s four fires burns. It puts out any fire it stamps beside, and when you leave it alone it goes to them.', 'Light a fire: it shows you where to strike. Keep the giant away from it.', [88.6, 0, PI / 2], Y, () => { setFlag('embers:door'); /* you are past the iron door, so it has been pushed: shut, its light filled the view */ }),
      'ironhaven-embers-straight': row('the straight stair', 'At the foot of a long straight stair with the giant beaten. It climbs thirty-four metres, with two landings, to a grille over your head. Push it up and you are back at the first fire.', 'Climb, and push up the grille at the top.', [42.1, 6, 0], Y, () => { s.w.dead['embers:giant'] = true; }),
    };
  },
};
