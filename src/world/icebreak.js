/* global THREE */
// The hall of the blue ice as it is broken (Session 3840; actors/icebound.js is what breaks it, render/icewall.js how the ice itself shows it, world/seaice.js the hall).
//   A few places in its walls can be broken through (`SPOTS`), each once. What was wall is then a hole, for good: some let in the day and some the sea, so
// the hall is lighter, wetter and louder as the fight goes on. Two of the four pillars can be brought down, once each (`FALLS`). The clear ice in the middle can be broken too, last of all.
//   Everything here is in the ice's own numbers, hangs on the ice, and is made when a fight there begins and put away with it. What one walks on is not changed by a
// metre: a hole's lip is over one's head, a pillar's foot stands, and broken ice is stood on as ice is.
import { G, say } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { FALLS, ICE_U, NH, brokenMat, jag } from '../render/icewall.js';
import { HALL, PILLARS, floorOf, hollow, iceAt, out } from './seaice.js';
import { damp, lerp, rng, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, D = Math.PI / 180, _a = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3();
/* where it breaks through: the bearing from the hall's middle (0 the chest's end, 90 the way in), what comes in by it, how wide. The last is where it comes out whole */
export const SPOTS = [[128, 'sea', 2.7], [152, 'day', 2.8], [181, 'day', 3.0], [216, 'sea', 2.8], [238, 'day', 2.9], [287, 'sea', 2.6], [323, 'day', 2.7], [303.5, 'day', 7.4]].map(([b, lets, r]) => ({ b, lets, r }));
export const LAST = 7;
/* how far the wall is from the hall's middle on a bearing (degrees), three metres over the floor */
const RAD = []; export function wallAt(b) {
  if (!RAD.length) for (let i = 0; i < 72; i++) { const c = Math.cos(i * 5 * D), s = Math.sin(i * 5 * D), y = 8; let r = 20; while (r < 60 && (hollow(c * r, y, HALL.z + s * r) > 0 || PILLARS.some(([x, z]) => Math.hypot(x - c * r, z - HALL.z - s * r) < 5 && r < 33))) r += 0.5; RAD.push(i * 5 >= 80 && i * 5 <= 105 ? 27 : Math.min(r, 43)); }
  b = ((b % 360) + 360) % 360 / 5; const i = Math.floor(b), k = b - i; return lerp(RAD[i % 72], RAD[(i + 1) % 72], k);
}
export const bearing = (x, z) => { const b = Math.atan2(z - HALL.z, x) / D; return b < 0 ? b + 360 : b; };
const holes = () => SPOTS.map((q, i) => { const c = Math.cos(q.b * D), s = Math.sin(q.b * D), r = wallAt(q.b), x = c * r, z = HALL.z + s * r, f = floorOf(c * (r - 2.5), HALL.z + s * (r - 2.5)); return { i, ...q, x, z, y: f + q.r * 1.0 + (i === LAST ? 0.3 : 0.55), nx: -c, nz: -s, floor: f, open: false, lite: 0, shut: 0 }; });

export const Break = {
  on: false, holes: [], group: null, chunks: [], spears: [], fallen: [0, 0], pool: 0, marks: 0, dim: 0, dimTo: 0, spray: 0,
  /* a fight in the hall is about to begin: everything that can be broken is made, whole */
  start(group) {
    if (this.on) this.stop(); this.on = true; for (const v of [...ICE_U.uCrk.value, ...ICE_U.uMark.value]) v.set(0, 0, 0, 0); this.holes = holes(); this.group = new THREE.Group(); this.group.name = 'ice:broken'; group.add(this.group); this.fallen = [0, 0]; this.pool = this.dim = this.dimTo = 0; this.marks = 0; this.chunks = []; this.spears = [];
    const g = this.make(), m = new THREE.Mesh(g, brokenMat()); m.name = 'ice:holes'; m.frustumCulled = false; m.receiveShadow = false; this.group.add(m); this.water = new THREE.Mesh(spills(this.holes), spillMat()); this.water.name = 'ice:spills'; this.water.frustumCulled = false; this.water.renderOrder = 2; this.group.add(this.water);
    const cg = lump(), cm = chunkMat(); this.bits = new THREE.InstancedMesh(cg, cm, 150); this.bits.name = 'ice:chunks'; this.bits.frustumCulled = false; this.bits.castShadow = true; this.bits.count = 0; this.group.add(this.bits); const sg = new THREE.ConeGeometry(0.42, 4.2, 6, 4); { const P = sg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = (y < -2 ? 0.3 : 1) * 0.8 + 0.35 * Math.abs(Math.sin(y * 2.3 + P.getX(i) * 9)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } sg.rotateX(Math.PI); sg.translate(0, 2.1, 0); sg.computeVertexNormals(); }
    this.needles = new THREE.InstancedMesh(sg, cm, 12); this.needles.name = 'ice:spears'; this.needles.frustumCulled = false; this.needles.castShadow = true; this.needles.count = 0; this.group.add(this.needles); this.wire();
  },
  stop() {
    if (!this.on) return; this.on = false; if (this.group) { this.group.parent?.remove(this.group); this.group.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); } this.group = null;
    const U = ICE_U; U.uFight.value = U.uPool.value = U.uDim.value = 0; for (const v of [...U.uHole.value, ...U.uCrk.value, ...U.uMark.value]) v.set(0, 0, 0, 0); U.uLite.value.fill(0); U.uOpen.value.fill(0); U.uFall.value.set(0, 0); U.uMid.value.set(0, 0, 0, 0); this.holes = []; this.chunks = []; this.spears = [];
  },
  wire() { const U = ICE_U; this.holes.forEach((h, i) => { U.uHole.value[i].set(h.x, h.y, h.z, h.open ? h.r : 0); U.uOpen.value[i] = h.open ? 1 : 0; }); U.uFall.value.set(this.fallen[0], this.fallen[1]); U.uOpen.value[NH] = this.fallen[0]; U.uOpen.value[NH + 1] = this.fallen[1]; },
  /* lines run out over the ice from a place on it. `i`: which of three; n: the way that face looks; `R` nothing puts it away */
  crack(i, x, y, z, nx, ny, nz, R) { ICE_U.uCrk.value[i].set(x, y, z, R); ICE_U.uCrn.value[i].set(nx, ny, nz); },
  /* the wall gives there, inward: how big the first piece of it is, and `quiet` where it is made so and nobody sees it break */
  open(i, quiet) {
    const h = this.holes[i]; if (!h || h.open) return; h.open = true; h.lite = quiet ? 1 : 0; this.wire(); if (quiet) return; const n = i === LAST ? 60 : 24;
    for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * h.r, u = Math.cos(a) * r, v = Math.sin(a) * r, sp = (i === LAST ? 13 : 9) * (0.4 + Math.random() * 0.8), sd = (Math.random() - 0.5) * 7; this.chunk(h.x - h.nz * u + h.nx, h.y + v, h.z + h.nx * u + h.nz, h.nx * sp - h.nz * sd, 1 + Math.random() * 4, h.nz * sp + h.nx * sd, (i === LAST ? 0.95 : 0.6) * (0.25 + Math.random() ** 2)); }
    this.dust(h.x + h.nx, h.y, h.z + h.nz, h.r, i === LAST ? 70 : 34);
  },
  /* a pillar goes: its foot and its head stay, and what was between them comes down */
  topple(i, quiet) {
    if (this.fallen[i]) return false; this.fallen[i] = 1; this.wire(); if (quiet) return true; const [x, z] = FALLS.at[i];
    for (let k = 0; k < 46; k++) { const y = lerp(FALLS.low, FALLS.high, Math.random()), a = Math.random() * 6.283, r = 1.5; this.chunk(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * (1 + Math.random() * 4), Math.random() * 2, Math.sin(a) * (1 + Math.random() * 4), 0.35 + 0.9 * Math.random() ** 2); }
    this.dust(x, 8, z, 3, 60); this.say('ib_fall', x, 9, z, 1); return true;
  },
  /* the floor closed again over where something came up through it */
  scar(x, z, r) { const U = ICE_U.uMark.value[this.marks++ % 4]; U.set(x, 0, z, r); },
  say(k, x, y, z, v = 1) { const [X, Z] = out(x, z); say(k, _a.set(X, y, Z), v); },
  dust(x, y, z, r, n) { if (!G.fx) return; const [X, Z] = out(x, z); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.random() * r; G.fx.soft.emit(X + Math.cos(a) * q, y + (Math.random() - 0.5) * r, Z + Math.sin(a) * q, (Math.random() - 0.5) * 5, Math.random() * 2.5, (Math.random() - 0.5) * 5, 0.9 + Math.random() * 1.3, 0.35 + Math.random() * 0.5, 0.40, 0.52, 0.60, 0.26, 0.6, 1.2, 1.4); } },
  chunk(x, y, z, vx, vy, vz, s) { if (this.chunks.length >= 150) this.chunks.shift(); this.chunks.push({ x, y, z, vx, vy, vz, s: s * 0.72, a: Math.random() * 6, b: Math.random() * 6, wa: (Math.random() - 0.5) * 9, wb: (Math.random() - 0.5) * 9, t: 0, still: false, life: 9 + Math.random() * 8 }); },
  /* the vault lets one go over (x, z): it hangs, shaking and shedding, for `wait` seconds, and is down `land` later. `hit(x, z)` is told */
  spear(x, z, wait, hit) { if (this.spears.length >= 12) this.spears.shift(); const y = Math.max(16, Math.min(34, 34 - Math.hypot(x, z - HALL.z) * 0.35)); this.spears.push({ x, z, y, y0: y, f: iceAt(x, z), t: 0, wait, hit, a: Math.random() * 6, k: 0.85 + Math.random() * 0.4 }); },
  update(dt, k) {
    if (!this.on) return; const U = ICE_U; U.uFight.value = k; this.dim = damp(this.dim, this.dimTo, 1.5, dt); U.uDim.value = this.dim; U.uPool.value = damp(U.uPool.value, this.pool, 7, dt);
    let spray = 0; this.holes.forEach((h, i) => { h.lite = damp(h.lite, h.open ? 1 - h.shut : 0, h.shut > 0.5 ? 9 : 3.5, dt); U.uLite.value[i] = h.lite * (h.lets === 'sea' ? 0.5 : 1); if (h.open && h.lets === 'sea') spray++; });
    /* the sea beats in by its holes, with the swell */
    if ((this.spray -= dt) <= 0 && spray && G.fx) { this.spray = 0.12; for (const h of this.holes) if (h.open && h.lets === 'sea' && h.lite > 0.3) { const g = 0.5 + 0.5 * Math.sin(G.t * 1.1 + h.b), [X, Z] = out(h.x + h.nx * 1.4, h.z + h.nz * 1.4), [vx, vz] = out(h.nx * (2 + g * 3), h.nz * (2 + g * 3)); for (let i = 0; i < 2; i++) G.fx.soft.emit(X + (Math.random() - 0.5) * 2, h.floor + 0.3 + Math.random() * 1.5, Z + (Math.random() - 0.5) * 2, vx + Math.random() - 0.5, 1.5 + g * 2, vz + Math.random() - 0.5, 0.8, 0.3, 0.6, 0.72, 0.78, 0.25 + 0.2 * g, 6, 0.6, 1); if (Math.random() < 0.02 && g > 0.7) this.say('step_water', h.x, h.floor, h.z, 1); } }
    this.water.material.userData.uT.value += dt;
    let n = 0; for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i]; c.t += dt; if (c.t > c.life) { this.chunks.splice(i, 1); continue; }
      if (!c.still) { c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.wa * dt; c.b += c.wb * dt; const g = floorOf(c.x, c.z), f = g + c.s * 0.35; if (c.y < f && c.vy < 0) { c.y = f; if (c.vy < -5 && c.s > 0.5 && Math.random() < 0.3) this.say('ice_knock', c.x, c.y, c.z, 0.6); c.vy *= -0.28; c.vx *= 0.55; c.vz *= 0.55; c.wa *= 0.4; c.wb *= 0.4; if (Math.abs(c.vy) < 0.7) c.still = true; } if (hollow(c.x, c.y + 0.4, c.z) < 0) { c.vx *= -0.3; c.vz *= -0.3; } }
      const s = c.s * smooth(c.life, c.life - 1.5, c.t); if (n < 150) this.bits.setMatrixAt(n++, _m.compose(_a.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(c.a, c.b, 0)), _s.setScalar(Math.max(s, 0.001))));
    } this.bits.count = n; this.bits.instanceMatrix.needsUpdate = true;
    n = 0; for (let i = this.spears.length - 1; i >= 0; i--) {
      const q = this.spears[i]; q.t += dt; let shake = 0;
      if (q.t < q.wait) { shake = 0.08 * sat(q.t / q.wait); if (G.fx && Math.random() < dt * 40) { const [X, Z] = out(q.x, q.z); G.fx.soft.emit(X + (Math.random() - 0.5) * 1.4, Math.min(q.y, q.f + 9 * Math.random() + 1), Z + (Math.random() - 0.5) * 1.4, 0, -3 - Math.random() * 3, 0, 0.7, 0.06, 0.5, 0.62, 0.7, 0.7, 5, 0, 0); } }
      else if (!q.down) { const u = q.t - q.wait; q.y = q.y0 - 24 * u * u; if (q.y <= q.f) { q.y = q.f - 0.35; q.down = q.t; this.say('ib_spear', q.x, q.f, q.z, 1); this.dust(q.x, q.f + 0.4, q.z, 0.8, 10); for (let k = 0; k < 13; k++) { const a = Math.random() * 6.283; this.chunk(q.x, q.f + 0.5 + Math.random() * 2.5, q.z, Math.cos(a) * 4, 1 + Math.random() * 3, Math.sin(a) * 4, 0.08 + Math.random() * 0.2); } if (q.hit) q.hit(q.x, q.z); } }
      else if (q.t - q.down > 7) { this.spears.splice(i, 1); continue; }
      const s = q.k * (q.down ? smooth(7, 6.2, q.t - q.down) : 1); if (n < 12) this.needles.setMatrixAt(n++, _m.compose(_a.set(q.x + shake * Math.sin(q.t * 60), q.y, q.z), _q.setFromEuler(_e.set(q.down ? 0.12 * Math.sin(q.a) : 0, q.a, q.down ? 0.12 * Math.cos(q.a) : 0)), _s.set(s * (q.down ? 1.15 : 1), s * (q.down ? 0.34 : 1), s * (q.down ? 1.15 : 1))));
    } this.needles.count = n; this.needles.instanceMatrix.needsUpdate = true;
  },
  /* ---------------- its shapes ---------------- */
  make() {
    const P = [], H = [], A = [], I = [], R = rng('ice:break'), put = (x, y, z, h, d) => { P.push(x, y, z); H.push(h); A.push(d); return P.length / 3 - 1; };
    for (const h of this.holes) {
      /* what one sees in by: ragged rings that begin on the wall just as it is cut (`jag`, the same sum), and go in toward the day or the sea */
      const n = 30, deep = h.i === LAST ? 17 : 10, K = 7, rows = [], tx = -h.nz, tz = h.nx;
      for (let k = 0; k <= K; k++) { const u = k / K, row = []; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, w = a > Math.PI ? a - 6.2832 : a, r = h.r * jag(w, h.i) * (k ? lerp(1.02, 0.8, u) + 0.16 * (R() - 0.5) : 1.03), U = Math.cos(a) * r, V = Math.sin(a) * r; let al = 0.4 - deep * u ** 1.1 + (k ? (R() - 0.5) * 0.8 : 0);
        if (!k) { let q = 5; while (q > -5 && hollow(h.x + tx * U + h.nx * q, h.y + V, h.z + tz * U + h.nz * q) > 0.1) q -= 0.25; al = q + 0.35; } row.push(put(h.x + tx * U + h.nx * al, h.y + V + (k ? u * 1.5 : 0), h.z + tz * U + h.nz * al, h.i, 1 - u)); } rows.push(row); }
      for (let k = 0; k < K; k++) for (let j = 0; j < n; j++) { const a = rows[k][j], b = rows[k][(j + 1) % n], c = rows[k + 1][j], d = rows[k + 1][(j + 1) % n]; I.push(a, b, c, b, d, c); }
      const m = put(h.x - h.nx * deep, h.y + 1.5, h.z - h.nz * deep, h.i, 0); for (let j = 0; j < n; j++) I.push(rows[K][j], rows[K][(j + 1) % n], m);
      /* blades of ice left standing in the edge of it, and what fell at its foot */
      const nb = h.i === LAST ? 26 : 13; for (let j = 0; j < nb; j++) { const a = R() * 6.2832, w = a > Math.PI ? a - 6.2832 : a, r = h.r * jag(w, h.i) + 0.2, U = Math.cos(a) * r, V = Math.sin(a) * r, l = h.r * (0.14 + 0.24 * R()), k = 0.16 + 0.2 * R(); spike(put, I, h.x + tx * U - h.nx * 0.4, h.y + V, h.z + tz * U - h.nz * 0.4, -tx * Math.cos(a) * l + h.nx * l * 0.6, -Math.sin(a) * l, -tz * Math.cos(a) * l + h.nz * l * 0.6, k, h.i, R); }
      const nr = h.i === LAST ? 34 : 12; for (let j = 0; j < nr; j++) { const U = (R() - 0.5) * 2.4 * h.r, q = 0.2 + R() ** 2 * 3.4, s = (0.16 + 0.34 * R() ** 2) * (h.i === LAST ? 1.35 : 1), x = h.x + tx * U + h.nx * q, z = h.z + tz * U + h.nz * q, f = floorOf(x, z); if (hollow(x, f + 1, z) < 0) continue; rock(put, I, x, f + s * 0.25, z, s, h.i, R); }
    }
    FALLS.at.forEach(([x, z], i) => { const id = NH + i; for (let j = 0; j < 26; j++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 1.9, y = FALLS.low - 1.9 - r * 0.45; spike(put, I, x + Math.cos(a) * r, y, z + Math.sin(a) * r, (R() - 0.5) * 0.9, 1.3 + R() * 2.4 * (1 - r / 5), (R() - 0.5) * 0.9, 0.5 + R() * 0.5, id, R); } for (let j = 0; j < 12; j++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 0.8; spike(put, I, x + Math.cos(a) * r, FALLS.high + 1.2, z + Math.sin(a) * r, (R() - 0.5) * 0.8, -2.2 - R() * 3, (R() - 0.5) * 0.8, 0.28 + R() * 0.25, id, R); }
      for (let j = 0; j < 20; j++) { const a = R() * 6.2832, r = 4.6 + R() * 4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, f = floorOf(px, pz), s = 0.18 + 0.36 * R() ** 2; if (hollow(px, f + 1, pz) > 0) rock(put, I, px, f + s * 0.25, pz, s, id, R); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); const q = g.toNonIndexed(); g.dispose(); q.computeVertexNormals(); return q;
  },
};
const _e = new THREE.Euler();
/* a blade of ice, and a lump of it, each of a few flat faces */
function spike(put, I, x, y, z, dx, dy, dz, w, h, R) { const l = Math.hypot(dx, dy, dz) || 1, a = _s.set(dx / l, dy / l, dz / l), u = new V3(Math.abs(a.y) > 0.8 ? 1 : 0, Math.abs(a.y) > 0.8 ? 0 : 1, 0).cross(a).normalize(), v = new V3().crossVectors(a, u), t = put(x + dx, y + dy, z + dz, h, -1), b = []; for (let i = 0; i < 5; i++) { const q = i / 5 * 6.2832 + R() * 0.7, r = w * (0.7 + 0.6 * R()), c = Math.cos(q) * r, s = Math.sin(q) * r; b.push(put(x + u.x * c + v.x * s, y + u.y * c + v.y * s, z + u.z * c + v.z * s, h, -1)); } for (let i = 0; i < 5; i++) I.push(b[i], b[(i + 1) % 5], t); }
const ICO = new THREE.IcosahedronGeometry(1, 0), IP = ICO.attributes.position;
function rock(put, I, x, y, z, s, h, R) { const a = R() * 6, c = Math.cos(a), n = Math.sin(a), kx = 0.7 + R() * 0.7, ky = 0.5 + R() * 0.5, kz = 0.7 + R() * 0.7; for (let i = 0; i < IP.count; i++) { const X = IP.getX(i) * kx * s, Y = IP.getY(i) * ky * s, Z = IP.getZ(i) * kz * s; I.push(put(x + X * c + Z * n, y + Y, z - X * n + Z * c, h, -1)); } }
function lump() { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.72 + 0.4 * Math.abs(Math.sin(x * 5 + y * 3) * Math.cos(z * 4 + x)); P.setXYZ(i, x * k, y * k * 0.7, z * k); } g.computeVertexNormals(); return g; }
const chunkMat = () => lambert({ color: 0x6f94a6, side: THREE.FrontSide }, { key: 'ice:chunk', uniforms: { uThru: ICE_U.uThru, uOver: ICE_U.uOver }, fpars: 'uniform vec3 uThru; uniform vec3 uOver;', flight: '{ vec3 V_ = normalize(vViewPosition); float r_ = pow(max(1.0 - abs(dot(normal, V_)), 0.0), 2.0); outgoingLight += (uThru * vec3(0.03, 0.11, 0.16) + uOver * vec3(0.04, 0.12, 0.17)) * (0.4 + 1.3 * r_); }' });
/* the sea that runs in: down from a hole's lip, and out over the floor in a tongue */
function spills(hs) {
  const P = [], T = [], I = []; for (const h of hs) { if (h.lets !== 'sea') continue; const n = 14, m = 7, b = P.length / 3, lip = h.y - h.r * 0.72; for (let k = 0; k <= n; k++) { const u = k / n, al = k < 4 ? -1.6 + k * 0.7 : 0.5 + (k - 4) * 0.62, w = k < 5 ? h.r * 0.42 : lerp(h.r * 0.45, h.r * 1.25, (k - 5) / (n - 5)); for (let j = 0; j <= m; j++) { const v = (j / m - 0.5) * 2, x = h.x - h.nz * v * w + h.nx * al, z = h.z + h.nx * v * w + h.nz * al, f = iceAt(x, z) > 9 ? h.floor : iceAt(x, z), y = k < 3 ? lip + 0.1 : k < 5 ? lerp(lip, f, (k - 2) / 3) : f + 0.05; P.push(x, y, z); T.push(v, u, hs.indexOf(h)); } } for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = b + k * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function spillMat() {
  const uT = { value: 0 }, m = lambert({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'ice:spill', uniforms: { ...ICE_U, uT }, vpars: `attribute vec3 aW; uniform float uOpen[${NH + 2}]; varying vec3 vW; varying float vOn;`, vmain: 'vW = aW; vOn = uOpen[int(aW.z + 0.5)]; if (vOn < 0.01) transformed = vec3(0.0, -60.0, 0.0);',
    fpars: 'varying vec3 vW; varying float vOn; uniform float uT; uniform sampler2D noiseTex; uniform vec3 uThru; uniform vec3 uOver;', fcolor: 'if (vOn < 0.01) discard; float n_ = texture2D(noiseTex, vec2(vW.x * 0.35 + vW.z * 0.3, vW.y * 1.1 - uT * 0.42)).r * 0.6 + texture2D(noiseTex, vec2(vW.x * 0.9, vW.y * 2.6 - uT * 0.9)).g * 0.4; float e_ = (1.0 - smoothstep(0.55, 1.0, abs(vW.x) + (n_ - 0.5) * 0.9)) * (1.0 - smoothstep(0.55, 1.0, vW.y + (n_ - 0.5) * 0.8)); float f_ = smoothstep(0.52, 0.66, n_) * (1.0 - 0.5 * smoothstep(0.4, 1.0, vW.y)); diffuseColor = vec4(mix(vec3(0.03, 0.10, 0.13), vec3(0.5, 0.62, 0.66), f_), e_ * mix(0.5, 0.92, f_));',
    flight: '{ outgoingLight += diffuseColor.rgb * (uThru * 0.5 + uOver * 0.8); }' });
  m.userData.uT = uT; return m;
}
