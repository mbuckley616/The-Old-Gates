/* global THREE */
// The four small things on the Gilded Coast's roads (Session 3866; world/roadside.js).
//   the kite         caught on the iron at the top of an old gate pier, its tail hanging. The great jump gets one there. Pulled free it goes up, and flies from the
//                    pier over the road from then on. What its owner had tied in the tail for weight is whoever's got it down
//   the shadow       a pole, and three stones about it with lids. The pole's shadow lies on one in the morning, on one at noon and on one in the afternoon, and the
//                    lid of a stone that is in it lifts. In no sun there is no shadow
//   the horse        two dozen white boards on poles, about a field, at every height, that are nothing at all; and by the road a flat stone with two feet cut in it.
//                    From the stone, looking back, they are a horse
//   the signpost     at the fork, with a tower, a ship and a sheaf on its three arms, pointing at a hedge, a field and the wrong town. Somebody is pleased, next day
import { G, say } from '../game/ctx.js';
import { S, earn, give } from '../game/state.js';
import { fillChest } from '../game/loot.js';
import { SURF } from './kit.js';
import { GLOWS } from './cavedark.js';
import { angDelta, sat } from '../core/util.js';
import { near, night, road, stretch } from './roadside.js';

const K_SIDE = -1;   /* which side of the road behind you the field of the horse is */
const WOOD = 0x6e5b43, PALE = 0xcfc6b0, IRON = 0x35373b, WHITE = 0xe9e4d6;

/* ---- the kite */
export const KITE = { x: -22.5, z: 511.2, high: 8.6, half: 0.78, up: [4.5, 9.5, -6.5] };
road({ id: 'kite', region: 'coast', at: [KITE.x, KITE.z], far: 200, build(K) {
  const A = KITE, y = K.y(A.x, A.z), top = y + A.high, M = K.M(41), q = stretch('coast', 'park', -9.2, 504.3, -35.6, 535.7), p0 = q.at(4), yaw = Math.atan2(p0.ux, p0.uz) + 0.06;
  /* a pier of a gate that has lost the other, dressed stone in courses, a cap, and the iron that held a lamp or a beast */
  M.at(A.x, y, A.z, yaw); for (let i = 0; i < 11; i++) { const w = A.half - (i % 2) * 0.035 - i * 0.004; M.ink(i % 3 ? 0xb8ab93 : 0xa89b84, SURF.block).box(0, i * 0.72 + 0.18, 0, w, 0.355, w); } M.ink(0xc6baa2, SURF.slab).box(0, 0.1, 0, 0.98, 0.4, 0.98).box(0, 7.98, 0, 0.92, 0.12, 0.92).box(0, A.high - 0.2, 0, 0.82, 0.2, 0.82).ink(IRON, SURF.plain).drum(0.5, A.high - 0.05, 0.5, 0.04, 0.015, 1.15, 6);
  K.Z.box(A.x, A.z, A.half, A.half, yaw, y - 2, top); K.Z.box(A.x, A.z, 0.98, 0.98, yaw, y - 2, y + 0.5); K.Z.floor(A.x, A.z, 0.82, 0.82, yaw, top); K.Z.floor(A.x, A.z, 0.98, 0.98, yaw, y + 0.5);
  { let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [dx, dz, w] of [[1.9, 0.9, 0.34], [-1.5, 1.6, 0.27], [0.9, -2.1, 0.3]]) { const x = A.x + dx, z = A.z + dz, gy = K.y(x, z); M.at(x, gy, z, R() * 3).ink(0xb0a38b, SURF.block).box(0, w * 0.55, 0, w * 1.3, w * 0.8, w); K.Z.circle(x, z, w * 1.05, gy - 1, gy + w * 1.35); } }
  K.still(M);
  const D = K.M(42), T = [0, 0.78, 0.02], B = [0, -1.0, 0.02], L = [-0.62, 0.22, -0.06], Rr = [0.62, 0.22, -0.06], O = [0, 0.22, 0.05]; D.at(0, 0, 0).ink(0xc23a2b, SURF.cloth);
  const both = (a, b, c) => D.tri(a, b, c).tri(a, c, b); both(T, L, O); D.ink(0xe0b23c, SURF.cloth); both(T, O, Rr); both(L, B, O); D.ink(0xc23a2b, SURF.cloth); both(O, B, Rr); D.ink(WOOD, SURF.wood).box(0, -0.11, 0.0, 0.012, 0.9, 0.012).box(0, 0.22, -0.02, 0.62, 0.012, 0.012);
  const kite = K.live(D, A.x, top, A.z, 0); kite.scale.setScalar(1.6); const hx = A.x + Math.cos(yaw) * 0.5 + Math.sin(yaw) * 0.5, hz = A.z - Math.sin(yaw) * 0.5 + Math.cos(yaw) * 0.5, bows = [...Array(7)].map((_, i) => { const t = K.M(43 + i); t.at(0, 0, 0).ink([0xe0b23c, 0xf0ead8, 0x2f6f8f][i % 3], SURF.cloth); for (const k of [-1, 1]) { t.tri([0, 0, 0], [k * 0.24, 0.12, 0], [k * 0.24, -0.12, 0]).tri([0, 0, 0], [k * 0.24, -0.12, 0], [k * 0.24, 0.12, 0]); } return K.live(t, 0, 0, 0); });
  const cord = (r, hex) => { const m = K.M(50); m.at(0, 0, 0).ink(hex, SURF.cloth).box(0, 0, 0.5, r, r, 0.5); return K.live(m, 0, 0, 0); }, line = cord(0.012, 0xd8d0b8), tail = bows.map(() => cord(0.007, 0xd8d0b8)), lay = (m, a, b) => { m.position.copy(a); m.lookAt(b); m.scale.z = a.distanceTo(b); };
  const v = () => new THREE.Vector3(), chain = bows.map(() => v()), at = v(), pole = v().set(hx, top + 0.95, hz), foot = v(); let k = 0;
  K.spot({ id: 'free', x: A.x, z: A.z, y: top, r: 1.5, label: 'Free the kite', when: () => !K.is(), act() {
    K.set(); K.say('ship_canvas', hx, top + 1, hz, 0.9); const f = fillChest({ id: K.id, tier: 3, reach: 2, small: true }); for (const [id, n] of f.loot) give(id, n); if (f.gold) earn(f.gold); } });
  return {
    kite,
    sync() { k = K.is() ? 1 : 0; chain.forEach((c, i) => c.set(hx, top + 0.5 - i * 0.45, hz)); },
    tick(dt) {
      const t = G.t, fl = K.is(); k += ((fl ? 1 : 0) - k) * Math.min(1, dt * 0.55); const U = A.up;
      at.set(hx + U[0] * k + Math.sin(t * 0.63) * 1.6 * k, top + 0.72 + U[1] * k + Math.sin(t * 0.9) * 0.7 * k + Math.sin(t * 2.1) * 0.03, hz + U[2] * k + Math.sin(t * 0.47 + 1) * 1.2 * k);
      kite.position.copy(at); const held = 1 - k; kite.rotation.set(-0.5 * k + 0.1 * held + Math.sin(t * 3.1) * 0.07, yaw + 2.6 * k + held * 0.7 + Math.sin(t * 1.4) * 0.14, 2.15 * held + Math.sin(t * 1.9) * (0.1 + 0.12 * k), 'YXZ');
      foot.set(0, -1.55, 0).applyEuler(kite.rotation).add(at); let p = foot;
      for (const [i, c] of chain.entries()) {   /* the tail: each bow hangs from the last, and the wind has it */
        c.y -= dt * (2.6 - 1.2 * k); c.x += dt * (0.5 + 1.6 * k) * (1 + Math.sin(t * 2.6 - i * 0.8)); c.z -= dt * (0.4 + 1.5 * k) * (1 + Math.cos(t * 2.2 - i * 0.7));
        if (!fl && c.y < top + 0.1) { const dx = c.x - A.x, dz = c.z - A.z, d = Math.max(Math.abs(dx), Math.abs(dz)); if (d < 0.98) { c.x = A.x + dx * 0.98 / (d || 1); c.z = A.z + dz * 0.98 / (d || 1); } }
        const d = c.distanceTo(p) || 1; c.sub(p).multiplyScalar(0.42 / d).add(p); bows[i].position.copy(c); bows[i].rotation.set(0, t * 0.7 + i, Math.sin(t * 5 - i) * 0.5); lay(tail[i], p, c); p = c;
      }
      if (k > 0.02) { line.visible = true; lay(line, pole, at); } else line.visible = false;
    },
  };
} });

/* ---- the stones and the shadow */
export const DIAL = { x: -146.5, z: 231.8, high: 2.5, floor: 0.6, wide: 4.5, hours: [8, 12, 16], near: 0.5, sees: 45 };
/* which way and how far a thing `h` high throws its shadow at an hour, as render/sky.js has the sun */
export function shade(hour, h) { const a = ((hour - 6) / 12) * Math.PI, y = Math.sin(a) * 1.15; return [-Math.cos(a) / y * h, -(Math.sin(a) * 0.62 + 0.12) / y * h]; }
road({ id: 'dial', region: 'coast', at: [DIAL.x, DIAL.z], build(K) {
  const A = DIAL, y = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => K.y(A.x + Math.cos(i * 0.785) * A.wide, A.z + Math.sin(i * 0.785) * A.wide))) + 0.5, M = K.M(51), cups = [];
  /* a round floor of pale flags to see a shadow on, a step up out of the grass */
  const ring = (r) => [...Array(20)].map((_, i) => [A.x + Math.cos(i / 20 * 6.2832) * r, A.z + Math.sin(i / 20 * 6.2832) * r]); M.at(A.x, y, A.z).ink(0xb9ae96, SURF.slab).drum(0, -1.8, 0, A.wide, A.wide, 1.8, 20).ink(0xa99e86, SURF.slab).drum(0, -1.8, 0, A.wide + 0.4, A.wide + 0.4, 1.5, 20); for (const [r, h] of [[A.wide, 0], [A.wide + 0.4, -0.3]]) { K.Z.prism(ring(r), y - 2, y + h); K.Z.prism(ring(r), y - 2, y + h, y + h); }
  M.at(A.x, y, A.z).ink(PALE, SURF.slab).drum(0, -0.6, 0, 0.42, 0.36, 0.85, 12).ink(0xe3dcc8, SURF.slab).drum(0, 0.25, 0, 0.17, 0.075, A.high - 0.25, 8).ink(0xc79b35, SURF.gilt).drum(0, A.high, 0, 0.0, 0.11, 0.11, 8).drum(0, A.high + 0.11, 0, 0.11, 0.0, 0.13, 8);
  K.Z.circle(A.x, A.z, 0.38, y - 1, y + 0.25); K.Z.circle(A.x, A.z, 0.17, y, y + A.high);
  for (const [i, h] of A.hours.entries()) {
    const [dx, dz] = shade(h, A.high), l = Math.hypot(dx, dz), r = Math.max(1.3, l - 0.3), x = A.x + dx / l * r, z = A.z + dz / l * r, cy = y, yaw = Math.atan2(dx, dz);
    M.at(x, cy, z, yaw).ink(PALE, SURF.slab).box(0, 0.05, -0.27, 0.36, 0.55, 0.07).box(0, 0.05, 0.27, 0.36, 0.55, 0.07).box(-0.29, 0.05, 0, 0.07, 0.55, 0.2).box(0.29, 0.05, 0, 0.07, 0.55, 0.2).ink(0x8d846f, SURF.stone).box(0, 0.1, 0, 0.24, 0.1, 0.22);
    /* cut in its face and gilt: the sun, low on one side, high, and low on the other */
    M.ink(0x9a8f78, SURF.plain).box(0, 0.33, -0.342, 0.22, 0.008, 0.004); { const sx = [0.13, 0, -0.13][i], sy = [0.4, 0.52, 0.4][i]; M.ink(0xc79b35, SURF.gilt).box(sx, sy, -0.343, 0.032, 0.032, 0.005).box(sx, sy, -0.344, 0.032, 0.032, 0.005, 0); for (const [rx, ry] of [[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]]) M.box(sx + rx, sy + ry, -0.343, rx ? 0.014 : 0.005, ry ? 0.014 : 0.005, 0.004); }
    K.Z.box(x, z, 0.38, 0.35, yaw, cy - 1, cy + 0.66);
    const Lm = K.M(52 + i); Lm.at(0, 0, 0).ink(0xdcd4bf, SURF.slab).box(0, 0.035, -0.36, 0.4, 0.04, 0.37); const lid = K.live(Lm, x + Math.sin(yaw) * 0.36, cy + 0.6, z + Math.cos(yaw) * 0.36, yaw);
    cups.push({ x, z, y: cy, lid, k: 0, i, open: () => K.is(i), h });
    K.spot({ id: 'cup' + i, x, z, y: cy, r: 1.7, label: 'Take what is in the stone', when: () => K.is(i) && !K.is('got' + i), act() { K.set('got' + i); K.pay(x + Math.sin(yaw) * 0.2, cy + 0.6, z + Math.cos(yaw) * 0.2, 1, { key: ':' + i, yaw: yaw + Math.PI, up: 0.2 }); } });
    K.spot({ id: 'shut' + i, x, z, y: cy, r: 1.5, label: 'Try the lid', when: () => !K.is(i), act() { G.emit('note', 'It will not lift. A sun is cut in the stone.'); say('deny'); } });
  }
  K.still(M);
  return {
    cups,
    sync() { for (const c of cups) c.k = K.is(c.i) ? 1 : 0; },
    tick(dt, d) {
      const s = G.sky.sunDir, W = G.weather && G.weather.now, sun = s.y > 0.12 && !night() && !(W && W.cloud > 0.7), len = sun ? Math.hypot(s.x, s.z) / s.y * A.high : 0, ux = -s.x / (Math.hypot(s.x, s.z) || 1), uz = -s.z / (Math.hypot(s.x, s.z) || 1);
      for (const c of cups) {
        if (!K.is(c.i) && sun && d < A.sees) { const dx = c.x - A.x, dz = c.z - A.z, on = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux); if (on > 0 && len > on - 0.45 && off < A.near) { K.set(c.i); K.say('stone_door', c.x, c.y + 0.6, c.z, 0.7); K.burst(c.x, c.y + 0.7, c.z, [1.7, 1.35, 0.6], 8, 1, 0.04); } }
        c.k += ((K.is(c.i) ? 1 : 0) - c.k) * Math.min(1, dt * 1.7); c.lid.rotation.x = c.k * 1.75;
      }
    },
  };
} });

/* ---- the horse */
/* the drawing: strokes, x to the right and y up, about two across. It stands facing left, one forefoot lifted */
export const HORSE = [
  [-0.98, 0.34, -0.8, 0.56], [-0.8, 0.56, -0.6, 0.72], [-0.6, 0.72, -0.56, 0.9], [-0.56, 0.9, -0.48, 0.7], [-0.48, 0.7, -0.27, 0.5], [-0.27, 0.5, -0.12, 0.3],   // the nose, the brow, an ear, the mane
  [-0.12, 0.3, 0.2, 0.24], [0.2, 0.24, 0.5, 0.33], [0.5, 0.33, 0.7, 0.18], [0.66, 0.24, 0.92, 0.12], [0.92, 0.12, 1.0, -0.34],   // the back, the rump, the tail
  [0.7, 0.18, 0.66, -0.16], [0.66, -0.16, 0.8, -0.46], [0.8, -0.46, 0.7, -0.88], [0.5, -0.14, 0.46, -0.48], [0.46, -0.48, 0.38, -0.88],   // the hind legs
  [0.5, -0.14, 0.1, -0.24], [0.1, -0.24, -0.26, -0.16], [-0.18, -0.18, -0.16, -0.52], [-0.16, -0.52, -0.2, -0.88], [-0.36, -0.08, -0.6, -0.36], [-0.6, -0.36, -0.46, -0.62],   // the belly, the forelegs
  [-0.36, -0.08, -0.46, 0.16], [-0.46, 0.16, -0.68, 0.34], [-0.68, 0.34, -0.9, 0.22], [-0.9, 0.22, -0.98, 0.34],   // the breast, the throat, the jaw
];
/* `cam`: where the eye is behind one who stands on the stone and looks along `yaw` (Cam, actors/player.js), back and up; `wide`: radians to a unit; `lift`: where its middle is */
export const FIELD = { s: 352, off: 1.1, turn: 0.42, cam: [4.15, 2.245], wide: 0.19, lift: 0.065, from: 7, to: 16, eye: [-0.76, 0.42], stands: 1.0, aim: 0.13, holds: 0.7 };
road({ id: 'horse', region: 'coast', at: [470, -812], far: 130, build(K) {
  const A = FIELD, way = stretch('coast', 'north', 158.8, -661, 598, -849.4), q = way.at(A.s), x = q.x + q.rx * A.off * -1, z = q.z + q.rz * A.off * -1, y = K.y(x, z), back = Math.atan2(q.ux, q.uz), yaw = back + A.turn * K_SIDE, f = [-Math.sin(yaw), -Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)], M = K.M(61), W = K.M(63);
  const eye = [x - f[0] * A.cam[0], y + A.cam[1], z - f[1] * A.cam[0]], put = (u, v, D) => [eye[0] + f[0] * D + r[0] * u * A.wide * D, eye[1] + (v * A.wide + A.lift) * D, eye[2] + f[1] * D + r[1] * u * A.wide * D];
  M.at(x, y, z, yaw).ink(PALE, SURF.slab).box(0, -0.12, 0, 0.62, 0.2, 0.52).ink(0x6b6252, SURF.plain); for (const k of [-1, 1]) M.box(k * 0.15, 0.082, 0.02, 0.055, 0.004, 0.09).box(k * 0.16, 0.082, -0.1, 0.06, 0.004, 0.05); K.Z.box(x, z, 0.62, 0.52, yaw, y - 1, y + 0.08); K.Z.floor(x, z, 0.62, 0.52, yaw, y + 0.08);
  HORSE.forEach(([x0, y0, x1, y1], i) => {
    let D = A.from + (A.to - A.from) * ((i * 0.6180339 + 0.13) % 1), a, b, g; for (let n = 0; n < 30; n++) { a = put(x0, y0, D + A.cam[0]); b = put(x1, y1, D + A.cam[0]); g = K.y((a[0] + b[0]) / 2, (a[2] + b[2]) / 2); if (Math.min(a[1], b[1]) > g + 0.75) break; D = Math.max(3.5, D - 0.6); }
    const w = 0.0062 * (D + A.cam[0]), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * w, ny = dx / l * w, ex = dx / l * w * 0.5, ey = dy / l * w * 0.5, P = (p, su, sv, t) => [p[0] + r[0] * su + f[0] * t, p[1] + sv, p[2] + r[1] * su + f[1] * t], e = 0.02;
    W.at(0, 0, 0).ink(0xf6f2e6, SURF.plain, 0.02); const c = [P(a, -nx - ex, -ny - ey, 0), P(b, -nx + ex, -ny + ey, 0), P(b, nx + ex, ny + ey, 0), P(a, nx - ex, ny - ey, 0)], o = [P(a, -nx - ex, -ny - ey, e), P(b, -nx + ex, -ny + ey, e), P(b, nx + ex, ny + ey, e), P(a, nx - ex, ny - ey, e)];
    W.quad(c[0], c[1], c[2], c[3]).quad(o[1], o[0], o[3], o[2]); for (let j = 0; j < 4; j++) W.quad(c[(j + 1) % 4], c[j], o[j], o[(j + 1) % 4], 0.8, 0.8, 0.8, 0.8);
    const mx = (a[0] + b[0]) / 2 + f[0] * 0.06, mz = (a[2] + b[2]) / 2 + f[1] * 0.06, my = (a[1] + b[1]) / 2, gy = K.y(mx, mz); M.at(mx, gy, mz, i).ink(0xa39a72, SURF.wood).drum(0, -0.4, 0, 0.024, 0.018, my - gy + 0.4, 5); K.Z.circle(mx, mz, 0.05, gy - 1, my);
  });
  K.still(M); { const g = K.still(W, 'horse').geometry.attributes.normal; for (let i = 0; i < g.count; i++) g.setXYZ(i, 0, 1, 0); }   /* the boards are lit as the sky lights a thing laid flat, so that they are white from the stone whatever the hour */
  const D = 11, p = put(A.eye[0], A.eye[1], D + A.cam[0]), gy = K.y(p[0], p[2]), E = K.M(62); E.at(p[0], gy, p[2]).ink(0xa39a72, SURF.wood).drum(0, -0.4, 0, 0.026, 0.02, p[1] - gy + 0.34, 5); K.Z.circle(p[0], p[2], 0.05, gy - 1, p[1]); K.still(E);
  const dull = new THREE.MeshLambertMaterial({ color: 0x1f3a55, side: THREE.DoubleSide }), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 2.0, 3.0) }), ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), dull); ball.position.set(p[0], p[1], p[2]); K.group.add(ball);
  const glow = { zone: 'coast', x: p[0], y: p[1], z: p[2], glow: true, r: 0.35, reach: 12, color: [0.5, 0.75, 1], dim: 0 }; GLOWS.push(glow); let held = 0;
  return {
    x, z, yaw, eye,
    sync() { held = 0; },
    tick(dt) {
      const pl = G.player, done = K.is(), dark = night(); glow.dim = done && dark ? 1 : 0; ball.material = (done && dark) || held > 0.05 ? lit : dull;
      if (done) { held = Math.max(0, held - dt * 0.4); return; }
      const on = Math.hypot(pl.pos.x - x, pl.pos.z - z) < A.stands && Math.abs(angDelta(G.cam.yaw, yaw)) < A.aim * 1.6 && Math.abs(pl.vel.x) + Math.abs(pl.vel.z) < 1.2; held = on ? held + dt : Math.max(0, held - dt * 2);
      if (held > A.holds) { K.set(); held = 1.6; K.say('horse_whinny', p[0], p[1], p[2], 0.9); K.burst(p[0], p[1], p[2], [0.8, 1.4, 2.2], 22, 1.8, 0.06); K.pay(x, y + 0.2, z, 1, { yaw, up: 0.2 }); }
    },
  };
} });


/* ---- the signpost */
export const SIGN = { x: 341.6, z: 512.4, arms: [['tower', 0.17], ['ship', Math.PI + 0.02], ['sheaf', Math.PI / 2 + 0.06]], wrong: 1 };
road({ id: 'sign', region: 'coast', at: [SIGN.x, SIGN.z], build(K) {
  const A = SIGN, y = K.y(A.x, A.z), M = K.M(71); M.at(A.x, y, A.z).ink(0x8f8676, SURF.stone).drum(0, -0.5, 0, 0.42, 0.34, 0.78, 9); for (let i = 0; i < 7; i++) { const a = i * 0.9; M.box(Math.cos(a) * 0.46, 0.06, Math.sin(a) * 0.46, 0.14, 0.12, 0.11, a); } K.Z.circle(A.x, A.z, 0.42, y - 1, y + 0.28); K.Z.circle(A.x, A.z, 0.1, y, y + 3.2); K.still(M);
  const P = K.M(72); P.at(0, 0, 0).ink(WOOD, SURF.wood).drum(0, 0, 0, 0.095, 0.075, 3.05, 8).ink(IRON, SURF.plain).drum(0, 2.98, 0, 0.1, 0.0, 0.2, 8).ink(WOOD, SURF.wood).box(0, 1.05, 0, 0.42, 0.035, 0.035);
  A.arms.forEach(([what, yaw], i) => {
    const h = 2.66 - i * 0.42, X = [-Math.sin(yaw), -Math.cos(yaw)], N = [X[1], -X[0]], at = (u, v, t) => [X[0] * u + N[0] * t, h + v, X[1] * u + N[1] * t], flat = (hex, pts, surf = SURF.plain) => { P.at(0, 0, 0).ink(hex, surf, 0.02); for (const t of [0.031, -0.031]) for (let j = 1; j < pts.length - 1; j++) { const a = at(...pts[0], t), b = at(...pts[j], t), c = at(...pts[j + 1], t); P.tri(a, b, c).tri(a, c, b); } };
    { const o = [[0.06, -0.15], [1.12, -0.15], [1.36, 0], [1.12, 0.15], [0.06, 0.15]]; P.ink(WHITE, SURF.wood); for (const s of [1, -1]) for (let j = 1; j < 4; j++) { const q = [o[0], o[j], o[j + 1]].map((v) => at(v[0], v[1], 0.025 * s)); P.tri(q[0], q[1], q[2]).tri(q[0], q[2], q[1]); } for (let j = 0; j < 5; j++) { const a = o[j], b = o[(j + 1) % 5]; P.quad(at(...a, 0.025), at(...b, 0.025), at(...b, -0.025), at(...a, -0.025)).quad(at(...b, 0.025), at(...a, 0.025), at(...a, -0.025), at(...b, -0.025)); } }
    const o = 0.66, ink = 0x26324a, r = (u0, v0, u1, v1, hex = ink) => flat(hex, [[o + u0, v0], [o + u1, v0], [o + u1, v1], [o + u0, v1]]);
    if (what === 'tower') { r(-0.09, -0.11, 0.09, 0.05); for (const k of [-0.09, -0.025, 0.04]) r(k, 0.05, k + 0.05, 0.1); r(-0.24, -0.11, -0.12, -0.02); r(0.12, -0.11, 0.24, -0.02); r(-0.025, -0.11, 0.025, -0.04, 0xc79b35); }
    if (what === 'ship') { flat(ink, [[o - 0.2, -0.04], [o - 0.13, -0.11], [o + 0.13, -0.11], [o + 0.2, -0.04]]); r(-0.008, -0.04, 0.008, 0.12); flat(0xa8332a, [[o + 0.02, 0.11], [o + 0.15, -0.02], [o + 0.02, -0.02]]); flat(0xa8332a, [[o - 0.02, 0.08], [o - 0.12, -0.02], [o - 0.02, -0.02]]); }
    if (what === 'sheaf') { for (const k of [-2, -1, 0, 1, 2]) { flat(0xb8862a, [[o + k * 0.018 - 0.008, -0.02], [o + k * 0.018 + 0.008, -0.02], [o + k * 0.06 + 0.02, 0.12], [o + k * 0.06 - 0.02, 0.12]]); flat(0xb8862a, [[o + k * 0.018 - 0.008, -0.02], [o + k * 0.018 + 0.008, -0.02], [o + k * 0.035 + 0.012, -0.12], [o + k * 0.035 - 0.012, -0.12]]); } r(-0.05, -0.035, 0.05, -0.005, 0xa8332a); }
  });
  const post = K.live(P, A.x, y + 0.2, A.z), B = K.M(73), bx = A.x + 0.95, bz = A.z + 0.35, by = K.y(bx, bz) + 0.85;   /* on a stump, up out of the grass */
  { const s = K.M(74); s.at(bx, by, bz).ink(0x7a6246, SURF.wood).drum(0, -1.4, 0, 0.36, 0.31, 1.4, 11); K.still(s); K.Z.circle(bx, bz, 0.33, by - 2, by); }
  B.at(0, 0, 0).ink(0x9a7440, SURF.thatch).drum(0, 0, 0, 0.21, 0.29, 0.24, 10, false).ink(0x7d5c30, SURF.wood).drum(0, 0.23, 0, 0.3, 0.3, 0.035, 10, false).ink(0xb7432f, SURF.cloth).drum(0, 0.17, 0, 0.27, 0.22, 0.1, 10).ink(0xc08a48, SURF.plain).box(-0.06, 0.31, 0.02, 0.15, 0.06, 0.075, 0.5); for (const [x, z] of [[0.13, 0.08], [0.1, -0.1], [-0.1, -0.13]]) B.ink(0xb02a22, SURF.plain).drum(x, 0.26, z, 0.035, 0.058, 0.05, 7).drum(x, 0.31, z, 0.058, 0.025, 0.05, 7); const basket = K.live(B, bx, by, bz, 0.4);
  let turn = A.wrong; const right = () => K.is(), n = () => K.is('turn') ?? A.wrong, ready = () => !!right() && S.w.day > K.is() && !K.is('got');
  K.spot({ id: 'turn', x: A.x, z: A.z, r: 2, label: 'Turn the signpost', when: () => !right(), act() { const t = (n() + 1) % 4; K.set('turn', t); K.say('timber_groan', A.x, y + 1, A.z, 0.7); if (t === 0) { K.set('', Math.max(1, S.w.day)); K.say('lock_open', A.x, y + 1, A.z, 1); G.emit('note', 'It drops into its socket and stays.'); } } });
  K.spot({ id: 'thanks', x: bx, z: bz, y: by - 0.8, r: 2, label: 'Take what was left for you', when: ready, act() { K.set('got'); basket.visible = false; give('bread', 2); give('apple', 4); earn(12); K.say('pickup', bx, by, bz, 0.8); } });
  const lean = () => { const k = Math.min(1, Math.abs(turn - 4 * Math.round(turn / 4))); post.rotation.set(0.1 * k, turn * Math.PI / 2, -0.07 * k); };
  return { post, sync() { turn = right() ? 0 : n(); basket.visible = ready(); lean(); }, tick(dt) { let d = (right() ? 0 : n()) - turn; if (d < -0.01) d += 4; turn = (turn + d * Math.min(1, dt * 3.4)) % 4; if (!d || Math.abs(d) < 0.001) turn = right() ? 0 : n(); lean(); basket.visible = ready(); } };
} });
