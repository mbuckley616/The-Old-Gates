/* global THREE */
// The two small things on Ironhaven's old road, which goes round by the west and nobody now has a reason to take (Session 3870; world/roadside.js).
//   the bearers   a gate has fallen across the road between two broken walls. After dark four pale figures stand before it with a bier on their shoulders, and they
//                 cannot put it down to lift a gate. Lift it, by day or by night, and that night they go through, along the road and off it to a small ring of
//                 stones, set down what they carry, and are not there any more. Something flowers in the ring afterwards, and is lit after dark.
//                 They have no names, say nothing and do nothing to anybody. The way for the dead is an old thing here (docs/lore_canon.md)
//   the well      a stone cistern by the road, a stair up its side and bars over its mouth, and at the bottom, out of anybody's reach, a box. It is fed by the sky: the
//                 water stands as high as the last few hours of rain, and the box floats
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { SURF } from './kit.js';
import { GLOWS } from './cavedark.js';
import { U, lambert } from '../render/shared.js';
import { weatherAt } from '../render/weather.js';
import { sat } from '../core/util.js';
import { near, night, road, stretch } from './roadside.js';

const STONE = 0x6f6660, RED = 0x7a5a4c, WOOD = 0x5a4836, IRON = 0x35373b;

/* ---- the bearers */
export const BIER = { gate: [-406.7, 433.2], ring: [-458.4, 388.9], pace: 1.25, comes: 3.5, sees: 70, hears: 34, fades: 5 };
function paleOf(u) {   /* a body of thin light: brightest at its edge, gone before it reaches the ground */
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: { ...u, noiseTex: U.noiseTex, uTime: U.uTime }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: `uniform sampler2D noiseTex; uniform float uTime; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))), n = texture2D(noiseTex, vec2(vP.x + vP.z, vP.y * 0.6 - uTime * 0.03) * 0.5).r;
        float low = (vP.y < 1.4 ? smoothstep(0.02, 0.9, vP.y) : 1.0), a = uK * low * (0.16 + 0.55 * pow(max(f, 0.0), 1.7) + 0.4 * (n - 0.45)); if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.10, 0.15, 0.21), vec3(0.42, 0.56, 0.68), clamp(0.15 + pow(max(f, 0.0), 2.0) + 0.4 * (n - 0.45), 0.0, 1.0)), clamp(a, 0.0, 0.92)); }` });
}
road({ id: 'gate', region: 'ironhaven', at: BIER.gate, far: 130, build(K) {
  const way = stretch('ironhaven', 'old', -382, 444, -489, 392), q = way.at(27), yaw = Math.atan2(-q.rz, q.rx), M = K.M(21), at = (r, u) => [q.x + q.rx * r + q.ux * u, q.z + q.rz * r + q.uz * u];
  /* two posts and what is left of the walls that ran from them */
  for (const k of [-1, 1]) {
    const [x, z] = at(2.15 * k, 0), y = K.y(x, z); M.at(x, y, z, yaw).ink(STONE, SURF.block).box(0, 0.75, 0, 0.27, 1.15, 0.27).ink(RED, SURF.stone).box(0, 1.98, 0, 0.33, 0.09, 0.33); K.Z.box(x, z, 0.3, 0.3, yaw, y - 1, y + 2.07);
    for (let i = 0; i < 5; i++) { const [wx, wz] = at(k * (3.1 + i * 1.25), 0), h = [0.98, 0.86, 0.92, 0.5, 0.3][i], wy = K.y(wx, wz); M.at(wx, wy, wz, yaw + (i - 2) * 0.02).ink(i % 2 ? RED : STONE, SURF.stone).box(0, h / 2 - 0.3, 0, 0.64, h / 2 + 0.3, 0.28 - i * 0.01); K.Z.box(wx, wz, 0.64, 0.28, yaw, wy - 1, wy + h); }
  }
  /* the ring it is all for: seven stones, open toward the road */
  const [rx, rz] = BIER.ring, ry = K.y(rx, rz), end = way.at(way.len - 32), [ex, ez] = [end.x, end.z], open = Math.atan2(ez - rz, ex - rx);
  for (let i = 0; i < 7; i++) { const a = open + 0.62 + i * (Math.PI * 2 - 1.24) / 6, x = rx + Math.cos(a) * 2.7, z = rz + Math.sin(a) * 2.7, y = K.y(x, z), h = 0.75 + 0.3 * ((i * 5) % 3) / 2; M.at(x, y, z, -a).ink(STONE, SURF.ruin).box(0, h / 2 - 0.2, 0, 0.14, h / 2 + 0.2, 0.27); K.Z.box(x, z, 0.14, 0.27, -a, y - 1, y + h); }
  K.still(M);
  /* the gate: five bars and a brace. Down, it lies on the road with its hinge side against the post */
  const D = K.M(22), W = 3.7; D.at(0, 0, 0).ink(WOOD, SURF.wood); for (let i = 0; i < 5; i++) D.box(W / 2, 0.16 + i * 0.27, 0, W / 2, 0.05, 0.025); for (const x of [0.06, W / 2, W - 0.06]) D.box(x, 0.7, 0.035, 0.055, 0.68, 0.03); D.quad([0.1, 0.12, 0.07], [0.24, 0.12, 0.07], [W - 0.1, 1.24, 0.07], [W - 0.24, 1.24, 0.07]).ink(IRON, SURF.plain).box(0.1, 1.24, 0.05, 0.14, 0.025, 0.03).box(0.1, 0.16, 0.05, 0.14, 0.025, 0.03);
  const [gx, gz] = at(-1.86, 0), gate = K.live(D, gx, K.y(gx, gz), gz, yaw), tilt = Math.atan2(K.y(...at(1.8, -0.6)) - K.y(gx, gz), 3.66), /* it lies as the road leans */ mid = at(0, -0.62), block = K.Z.box(mid[0], mid[1], 1.85, 0.68, yaw, K.y(...mid) - 2, K.y(...mid) + 0.36); let k = 0; gate.rotation.order = 'YZX';
  /* what comes up in the ring: small white flowers, thick in the middle */
  const Fl = K.M(23), R = (i, m) => ((Math.sin(i * 91.7 + m * 37.1) * 43758.5453) % 1 + 1) % 1; for (let i = 0; i < 90; i++) { const a = R(i, 1) * 6.28, r = Math.sqrt(R(i, 2)) * 1.75, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.16 + 0.2 * R(i, 3), y = K.y(rx + x, rz + z) - ry; Fl.at(x, y, z, a * 3).ink(0x4c6b3a, SURF.plain).box(0, h / 2, 0, 0.006, h / 2, 0.006); Fl.ink(0xe8ecf4, SURF.plain); for (let j = 0; j < 5; j++) { const b = j / 5 * 6.28; Fl.tri([0, h, 0], [Math.cos(b + 0.45) * 0.045, h + 0.022, Math.sin(b + 0.45) * 0.045], [Math.cos(b - 0.45) * 0.045, h + 0.022, Math.sin(b - 0.45) * 0.045]); Fl.tri([0, h, 0], [Math.cos(b - 0.45) * 0.045, h + 0.022, Math.sin(b - 0.45) * 0.045], [Math.cos(b + 0.45) * 0.045, h + 0.022, Math.sin(b + 0.45) * 0.045]); } }
  const flowers = K.live(Fl, rx, ry, rz), glow = { zone: 'ironhaven', x: rx, y: ry + 0.3, z: rz, glow: true, r: 0.32, reach: 10, color: [0.55, 0.8, 1.0], dim: 0 }; GLOWS.push(glow);
  /* they: four in long hoods, and the bier, each a body of its own so that each goes at its own step */
  const uK = { value: 0 }, mat = paleOf({ uK }), man = () => {   /* one smooth turning of a long hood and a longer robe, and an arm up to the pole */
    const prof = [[0.4, 0], [0.33, 0.35], [0.26, 0.8], [0.235, 1.1], [0.25, 1.26], [0.2, 1.36], [0.115, 1.43], [0.15, 1.53], [0.16, 1.63], [0.12, 1.74], [0.05, 1.83], [0.0, 1.88]].map(([x, h]) => new THREE.Vector2(x, h)), g = new THREE.LatheGeometry(prof, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i), z = p.getZ(i), x = p.getX(i); if (h > 1.4) p.setZ(i, z - 0.05 + (h - 1.4) * 0.12); if (h < 1.0) { const w = 1 + 0.09 * Math.sin(Math.atan2(z, x) * 5) * (1 - h); p.setX(i, x * w); p.setZ(i, z * w); } } g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.42, 8), mat); arm.position.set(0.23, 1.32, -0.06); arm.rotation.set(0.1, 0, 0.12); m.add(arm); m.castShadow = arm.castShadow = false; K.group.add(m); return m; };
  const men = [[-0.52, -1.15], [0.52, -1.15], [-0.52, 1.15], [0.52, 1.15]].map(([x, z], i) => ({ m: man(), x, z, i })); men.forEach((b) => { if (b.x > 0) b.m.scale.x = -1; });
  const V = K.M(25); V.at(0, 0, 0).ink(0xffffff).box(-0.34, 1.5, 0, 0.03, 0.03, 1.65).box(0.34, 1.5, 0, 0.03, 0.03, 1.65).box(0, 1.52, 0, 0.36, 0.02, 1.0); for (let i = 0; i < 9; i++) { const z = -0.9 + i * 0.2, w = [0.13, 0.15, 0.24, 0.26, 0.24, 0.22, 0.2, 0.17, 0.15][i], w2 = [0.15, 0.24, 0.26, 0.24, 0.22, 0.2, 0.17, 0.15, 0.1][i]; for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI, b = (j + 1) / 6 * Math.PI, P = (t, r, zz) => [Math.cos(t) * r, 1.54 + Math.sin(t) * r * 0.85, zz]; V.quad(P(a, w, z), P(a, w2, z + 0.2), P(b, w2, z + 0.2), P(b, w, z)); } }
  const bier = K.live(V, 0, 0, 0, 0, mat), route = [], start = 20;   /* seven metres short of the gate */
  for (let s = start; s < way.len - 32; s += 2) { const p = way.at(s); route.push([p.x, p.z]); } { const [lx, lz] = route.at(-1), n = 12; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, c = [lx + end.ux * 9, lz + end.uz * 9]; route.push([u * u * lx + 2 * u * t * c[0] + t * t * rx, u * u * lz + 2 * u * t * c[1] + t * t * rz]); } }
  const cum = [0]; for (let i = 1; i < route.length; i++) cum.push(cum[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1])); const long = cum.at(-1), on = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = Math.max(0, Math.min(1, (s - cum[i - 1]) / (cum[i] - cum[i - 1]))); return [route[i - 1][0] + (route[i][0] - route[i - 1][0]) * t, route[i - 1][1] + (route[i][1] - route[i - 1][1]) * t]; };
  let s = 0, v = 0, set = 0, hum = 0, gone = 0; const clear = () => K.is(), st = { get s() { return s; }, long };
  const show = () => { const vis = uK.value > 0.01; for (const b of men) b.m.visible = vis; bier.visible = vis; };
  const pose = () => {
    const a = on(Math.max(0, s - 1.1)), b = on(Math.min(long, s + 1.1)), yw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), [cx, cz] = on(s), c = Math.cos(yw), sn = Math.sin(yw), down = set * 1.36; let hi = 0;
    for (const m of men) { const x = cx + m.x * c + m.z * sn, z = cz - m.x * sn + m.z * c, bob = v > 0.05 ? Math.abs(Math.sin(s * 2.3 + (m.i % 2) * 1.57)) * 0.035 : 0, y = K.y(x, z); m.m.position.set(x, y + bob, z); m.m.rotation.set(-set * (1 - Math.min(1, gone * 3)) * 0.28 * Math.sign(m.z || 1) * 0, yw, 0); hi += y / 4; }
    bier.position.set(cx, hi - down + (v > 0.05 ? Math.sin(s * 4.6) * 0.012 : 0), cz); bier.rotation.y = yw;
  };
  K.spot({ id: 'gate', x: q.x, z: q.z, y: K.y(q.x, q.z), r: 2.6, label: 'Lift the gate', when: () => !K.is(), act() { K.set(); K.say('timber_groan', q.x, K.y(q.x, q.z) + 1, q.z, 0.9); } });
  return {
    st, uK,
    sync() { k = K.is() ? 1 : 0; block.dead = !!K.is(); s = v = set = gone = 0; uK.value = 0; flowers.visible = !!K.is('done'); show(); },
    tick(dt, d) {
      k += ((clear() ? 1 : 0) - k) * Math.min(1, dt * 1.5); block.dead = k > 0.1; const lift = sat(k / 0.55), sw = sat((k - 0.45) / 0.5); gate.rotation.x = (1 - lift) * 1.45; gate.rotation.z = (1 - lift) * tilt; gate.rotation.y = yaw + sw * 1.5; gate.position.y = K.y(gx, gz) + 0.06 + lift * 0.04;
      const dark = night(), ok = dark && !K.is('done'), here = near(...on(s)), was = uK.value, gl = K.is('done') && dark ? 1 : 0; glow.dim += (gl - glow.dim) * Math.min(1, dt);
      if (!ok && !gone) { uK.value = Math.max(0, was - dt / 2); if (!uK.value) s = v = set = 0; show(); if (was > 0) pose(); return; }
      if (s > 0 && here > 100) { s = v = set = 0; uK.value = 0; }   /* left behind on their way, they are at the gate again */
      const go = clear() && k > 0.93 && (s > 0 || here < BIER.hears);
      if (!gone) uK.value += ((here < BIER.sees ? 1 : 0) - uK.value) * Math.min(1, dt / BIER.comes * 2);
      if (go && s < long) { v += (BIER.pace - v) * Math.min(1, dt); s = Math.min(long, s + v * dt); } else v = 0;
      if (uK.value > 0.2 && here < 45 && (hum -= dt) <= 0) { hum = 6.2; const [x, z] = on(s); K.say('road_bearers', x, K.y(x, z) + 1.5, z, 0.8); }
      if (s >= long) { set = Math.min(1, set + dt / 2.6); if (set >= 1) { if (!gone) { K.say('road_bearers', rx, ry + 1, rz, 1); } gone += dt / BIER.fades; uK.value = Math.max(0, 1 - gone); if (Math.random() < dt * 22) G.fx.glow.emit(rx + (Math.random() - 0.5) * 1.6, ry + 0.2 + Math.random() * 1.2, rz + (Math.random() - 0.5) * 2.4, 0, 0.5 + Math.random() * 0.5, 0, 2.2, 0.05, 0.6, 0.9, 1.2, 0.8, -0.05, 0.3);
        if (gone >= 1) { gone = 0; s = v = set = 0; uK.value = 0; K.set('done'); flowers.visible = true; K.pay(rx, ry + 0.1, rz, 1, { loot: [['ember', 3], ['moonwort', 2]], up: 0.2 }); } } }
      pose(); show();
    },
  };
} });

/* ---- the well that fills */
export const WELL = { x: -425.6, z: -230.6, r: 1.55, wall: 0.34, high: 2.45, steps: 6, hours: 6, full: 1.5, reach: 0.86 };
/* how full it is, 0 to 1: what has fallen in the last hours, the longest ago the most of it gone. Read off the day and the hour, so nothing of it is saved */
export function filled(day, hour) { let sum = 0; for (let i = 0; i < WELL.hours * 4; i++) { let h = hour - i / 4, d = day; if (h < 0) { h += 24; d--; } if (d < 1) break; sum += weatherAt(d, h).rain * 0.25 * (1 - i / (WELL.hours * 4)); } return sat(sum / WELL.full); }
road({ id: 'well', region: 'ironhaven', at: [WELL.x, WELL.z], build(K) {
  const A = WELL, y = K.y(A.x, A.z), M = K.M(31), n = 16, P = (r, a, h) => [A.x + Math.cos(a) * r, y + h, A.z + Math.sin(a) * r], way = stretch('ironhaven', 'old', -458, -198, -390, -246), q = way.at(way.len * 0.5), face = Math.atan2(q.z - A.z, q.x - A.x);
  const T = (i) => i / n * Math.PI * 2, R0 = A.r + 0.08, Ri = A.r - A.wall;
  for (let c = 0; c < 6; c++) { const h0 = c ? c * A.high / 6 : -1, h1 = (c + 1) * A.high / 6 - 0.015, r = R0 - (c % 2) * 0.03 - c * 0.008; for (let i = 0; i < n; i++) { const a = T(i + (c % 2) / 2), b = T(i + 1 + (c % 2) / 2); M.at(0, 0, 0).ink((i * 7 + c * 3) % 5 ? 0x7a6d63 : RED, SURF.stone); M.quad(P(r, b, h0), P(r, a, h0), P(r, a, h1), P(r, b, h1), 0.85, 0.85, 1, 1); } }
  for (let i = 0; i < n; i++) { const a = T(i), b = T(i + 1); M.ink(0x4a5046, SURF.stone).quad(P(Ri, a, 0.6), P(Ri, b, 0.6), P(Ri, b, A.high), P(Ri, a, A.high), 0.35, 0.35, 1, 1).ink(0x8a7d70, SURF.stone).quad(P(R0, b, A.high), P(R0, a, A.high), P(Ri, a, A.high), P(Ri, b, A.high)).quad(P(R0, b, A.high - 0.02), P(R0, a, A.high - 0.02), P(R0, a, A.high), P(R0, b, A.high)); M.ink(0x2c2a28, SURF.stone).tri(P(Ri, b, 0.72), P(Ri, a, 0.72), [A.x, y + 0.72, A.z]); }
  /* rain cut in it, falling into a line that rises: three drops, and under them the box, low, higher, at the top */
  for (let i = 0; i < 3; i++) { const a = face + 0.95 + i * 0.42, u = [-Math.sin(a), Math.cos(a)], c = (h, k, hh, w) => { const p = P(R0 + 0.006, a, h); M.at(p[0] + u[0] * k, p[1], p[2] + u[1] * k, -a).box(0, 0, 0, 0.012, hh, w); }; M.ink(0xb9ab98, SURF.plain); c(0.55 + i * 0.4, 0, 0.012, 0.19); c(0.66 + i * 0.4, 0, 0.055, 0.075); M.ink(0x3d566b, SURF.plain); for (const j of [-1, 0, 1]) c(1.95 - Math.abs(j) * 0.09, j * 0.11, 0.06, 0.012); }
  /* bars over the mouth, wide enough for an arm */
  M.at(A.x, y + A.high - 0.04, A.z, face).ink(IRON, SURF.plain); for (let i = -2; i <= 2; i++) { const w = Math.sqrt(Math.max(0, Ri * Ri - (i * 0.42) ** 2)) + 0.06; M.box(i * 0.42, 0, 0, 0.022, 0.022, w); } M.box(0, 0, 0, Ri, 0.018, 0.022);
  const ring = (r) => [...Array(n)].map((_, i) => [A.x + Math.cos(T(i)) * r, A.z + Math.sin(T(i)) * r]); K.Z.prism(ring(R0), y - 2, y + A.high, y + A.high);
  /* a stair of six up its side, from the road */
  for (let i = 0; i < A.steps; i++) { const r = R0 + 0.24 + (A.steps - 1 - i) * 0.46, h = (i + 1) * A.high / (A.steps + 0.9), x = A.x + Math.cos(face) * r, z = A.z + Math.sin(face) * r, gy = K.y(x, z); M.at(x, 0, z, -face).ink(i % 2 ? 0x81746a : 0x776a60, SURF.stone).box(0, (gy - 0.5 + y + h) / 2, 0, 0.24, (y + h - gy + 0.5) / 2, 0.55); K.Z.box(x, z, 0.24, 0.55, -face, gy - 2, y + h); K.Z.floor(x, z, 0.24, 0.55, -face, y + h); }
  K.still(M);
  const top = new THREE.Mesh(new THREE.CircleGeometry(Ri, 20), lambert({ color: 0x1b2b30 }, { key: 'rs:water', flight: 'outgoingLight = outgoingLight * 0.7 + uSkyColor * 0.05 + vec3(0.01, 0.018, 0.02);' })); top.rotation.x = -Math.PI / 2; K.group.add(top);
  const B = K.M(32); B.at(0, 0, 0).ink(0x6b4a2b, SURF.wood).box(0, 0, 0, 0.27, 0.13, 0.18).ink(0x7d5a35, SURF.wood).box(0, 0.15, 0, 0.29, 0.03, 0.2).ink(IRON, SURF.plain).box(-0.17, 0.02, 0, 0.02, 0.17, 0.205).box(0.17, 0.02, 0, 0.02, 0.17, 0.205); const box = K.live(B, A.x, y, A.z, 0.6); let lv = 0, look = 0, want = 0;
  K.spot({ id: 'reach', x: A.x, z: A.z, y: y + A.high, r: 1.6, label: 'Reach for the box', when: () => !K.is() && lv < A.reach, act() { G.emit('note', lv > 0.3 ? 'The water has lifted it. It is still an arm too far down.' : 'It is far out of reach, on wet stone.'); say('deny'); } });
  K.spot({ id: 'take', x: A.x, z: A.z, y: y + A.high, r: 1.6, label: 'Lift out the box', when: () => !K.is() && lv >= A.reach, act() { K.set(); box.visible = false; K.say('chest', A.x, y + A.high, A.z, 0.8); K.pay(A.x, y + A.high, A.z, 2, { up: 0.3 }); } });
  const place = () => { const h = 0.74 + lv * (A.high - 1.04); top.position.set(A.x, y + h, A.z); top.visible = lv > 0.02; box.position.set(A.x + Math.sin(G.t * 0.23) * 0.12 * lv, y + h + 0.1 + (lv > 0.05 ? Math.sin(G.t * 1.3) * 0.012 : 0.06), A.z + Math.cos(G.t * 0.19) * 0.12 * lv); box.rotation.y = 0.6 + lv * Math.sin(G.t * 0.11) * 0.7; };
  return {
    level: () => lv,
    sync() { box.visible = !K.is(); lv = want = filled(S.w.day, G.sky ? G.sky.hour : S.w.hour); look = 0; place(); },
    tick(dt) { if ((look -= dt) <= 0) { look = 1.5; want = filled(S.w.day, G.sky.hour); } lv += (want - lv) * Math.min(1, dt * (Math.abs(want - lv) > 0.3 ? 2 : 0.6)); place(); },
  };
} });
