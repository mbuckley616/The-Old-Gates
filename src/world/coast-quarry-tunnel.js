/* The barge tunnel (Session 3727): from the quarry's lowest corner to the river, a zone of its own, `coast-tunnel`. The magic sprint
   alone goes through it, and this is the whole of the rule:

   Three lengths (`RUN`), each 64 m from the head of one slip to the head of the next, the middle 48 of them under a roof with
   no air under it. Each stands full. A wheel at either end drains it (`T.drain`), it lies empty until `T.back`, and then
   the water comes in again from the wheel's own end at `T.pace` metres a second. A runner does 7.3 and the wind 18. The clock is
   the wheel's and not the runner's, so one who only turns it and stands there sees the water take the length back, and
   faster than they could have gone. Nobody drowns: one the water reaches under the roof is carried back to the landing they set out
   from, and loses a part of their health, never the last of it. Between the lengths are dry landings, where magicka comes back
   faster; each has a wheel both ways, so whoever got in can get out.

   Nothing of a length is saved: a load finds it full, and one saved in the middle of it is carried out to the nearer landing.
   What is saved is the door on the river, barred until it is opened from within (`OPEN`) */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { KIT } from '../core/audio.js';
import { fadeTo } from '../game/play.js';
import { Mesher, SURF } from './kit.js';
import { Zone } from './collide.js';
import { rng, lerp, clamp, smooth, TAU } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { stoneMesh, quarryStone } from './coast-quarry-stone.js';
import { WHITE } from './coast-quarry-pit.js';
import { beam } from './coast-quarry-works.js';
import { STILLS } from '../actors/player.js';
import { DOOR, MOUTH, F } from './coast-quarry-plan.js';
import { pair, ring } from './coast-quarry-door.js';

export const ID = 'coast-tunnel', OPEN = 'coast:tunnel:open';
export const RUN = [[-18, -82], [-94, -158], [-170, -234]], SLIP = 8, LONG = 64, FLOOR = -4.4, FULL = -0.7, CROWN = -0.55, HW = 2.5, LW = 6, HIGH = 6.4;
export const LOW = 2.3, ARCH = [11.5, 16.5, 21.5, 26.5, 32, 37.5, 42.5, 47.5, 52.5];
export const T = { drain: 2.4, back: 4.2, pace: 18.5, lose: 0.12, trickle: 5 };
/* a length by itself: when its wheel was turned (of `clock`) and from which end (1: the quarry's) */
export const runs = RUN.map(() => ({ at: -1e9, dir: 1 })); let clock = 0;
const lenOf = (z) => RUN.findIndex(([a, b]) => z <= a && z >= b), alongOf = (i, z) => RUN[i][0] - z;
export const roofed = (z) => { const i = lenOf(z); if (i < 0) return false; const s = alongOf(i, z); return s > SLIP && s < LONG - SLIP; };
export function level(i, s) {
  const r = runs[i], t = clock - r.at; if (t > 12) return FULL; if (t < T.drain) return lerp(FULL, FLOOR - 0.4, smooth(0, T.drain, t));
  const u = r.dir > 0 ? s : LONG - s, f = (t - T.back) * T.pace; return u > f ? FLOOR - 0.4 : Math.min(FULL, FLOOR + 0.9 + (f - u) * 0.45);
}
export function turn(i, dir) { const r = runs[i]; if (clock - r.at < 11) return false; r.at = clock; r.dir = dir; return true; }
/* the ground of it: slips, floors, and the stairs at its two ends */
export function ground(x, z) {
  if (z > -4) return clamp((z + 4) / 12, 0, 1) * 8; if (z < -250) return clamp((-250 - z) / 10, 0, 1) * 5;
  const i = lenOf(z); if (i < 0 || Math.abs(x) > HW) return 0; const s = alongOf(i, z), e = Math.min(s, LONG - s); return FLOOR * clamp(e / SLIP, 0, 1);
}
const roofAt = (x, z) => (z > -4 ? ground(0, z) + 4.4 : z < -250 ? ground(0, z) + 4.4 : roofed(z) ? CROWN : HIGH);

/* no great jump in here: there is no sky to jump into, and a head into this roof at a leap's speed kills */
if (!STILLS.some((q) => q.id === ID)) STILLS.push({ id: ID, zone: ID, x: 0, z: -126, r: 160 });

/* The view is the hand's, and no arch may move it (Session 3684): what the camera asks passes through them, and one that stands between the
   eye and you is not drawn (`quarryStone(true)`) */
const arches = [];
function eyeRay(...a) { for (const q of arches) q.dead = true; const d = Zone.prototype.ray.apply(this, a); for (const q of arches) q.dead = false; return d; }

/* ---- drawn ---- */
let bar = null; const wheels = []; let water = [], foam = 0, taken = false;
function build(g, zone) {
  const M = new Mesher(37280), A = new Mesher(37281), R = rng('coast:tunnel'), tone = () => WHITE[Math.floor(R() * 6)], out = { spots: [], glows: [], chests: [] }, WET = 0x908d7e;
  const two = (a, b, c, d, k0 = 1, k1 = 1) => M.quad(a, b, c, d, k0, k0, k1, k1);
  /* a wall along z at x, seen from the middle, dark to where the water stands */
  const wall = (x, z0, z1, y0, y1) => { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 4)), mid = FULL + 0.15, bands = y0 < mid && y1 > mid ? [[y0, mid, 1], [mid, y1, 0]] : [[y0, y1, y1 <= mid ? 1 : 0]]; for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n); for (const [ya, yb, wet] of bands) { M.ink(wet ? WET : tone(), SURF.stone, 0.06); x > 0 ? two([x, ya, b], [x, ya, a], [x, yb, a], [x, yb, b], 0.75) : two([x, ya, a], [x, ya, b], [x, yb, b], [x, yb, a], 0.75); } } };
  const flat = (x0, x1, za, zb, ya, yb, wet, dn) => { const n = Math.max(1, Math.round(Math.abs(zb - za) / 3)); for (let i = 0; i < n; i++) { const a = lerp(za, zb, i / n), b = lerp(za, zb, (i + 1) / n), p = lerp(ya, yb, i / n), q = lerp(ya, yb, (i + 1) / n); M.ink(wet ? (i % 2 ? WET : 0x86836f) : tone(), SURF.stone, 0.07); dn ? M.quad([x0, p, a], [x1, p, a], [x1, q, b], [x0, q, b], 0.7, 0.7, 0.7, 0.7) : M.quad([x0, p, a], [x1, p, a], [x1, q, b], [x0, q, b]); } };
  /* across: an arch from spring to crown, over half width w, between za and zb; with ribs */
  const vault = (w, sp, cr, za, zb, rib) => { const n = 10, p = (i, k = 1) => { const t = Math.PI * i / n; return [Math.cos(t) * w * k, sp + Math.sin(t) * (cr - sp) - (1 - k) * 2]; }, m = Math.max(1, Math.round(Math.abs(zb - za) / 4)); for (let j = 0; j < m; j++) { const a = lerp(za, zb, j / m), b = lerp(za, zb, (j + 1) / m); for (let i = 0; i < n; i++) { const [x0, y0] = p(i), [x1, y1] = p(i + 1); M.ink(cr < 0 ? WET : tone(), SURF.stone, 0.08); M.quad([x0, y0, b], [x0, y0, a], [x1, y1, a], [x1, y1, b], 0.8, 0.8, 0.8, 0.8); } }
    if (rib) for (let z = za - 4; z > zb + 1; z -= rib) for (let i = 0; i < n; i++) { const o = p(i), q = p(i + 1), o1 = p(i, 0.93), q1 = p(i + 1, 0.93), h = 0.35; M.ink(cr < 0 ? 0x85836f : 0xcfc7b4, SURF.stone, 0.05); M.quad([o1[0], o1[1], z - h], [o1[0], o1[1], z + h], [q1[0], q1[1], z + h], [q1[0], q1[1], z - h]); M.quad([o1[0], o1[1], z + h], [o[0], o[1], z + h], [q[0], q[1], z + h], [q1[0], q1[1], z + h]); M.quad([o[0], o[1], z - h], [o1[0], o1[1], z - h], [q1[0], q1[1], z - h], [q[0], q[1], z - h]); } };
  /* the wall over and round a length's mouth: an arch cut in a wall as wide as the landing; `s` 1 where it looks north */
  const head = (z, s) => { const n = 10, put = (a, b, c, d) => (s > 0 ? M.quad(a, b, c, d) : M.quad(b, a, d, c)); for (let i = 0; i < n; i++) { const t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n, x0 = Math.cos(t0) * HW, x1 = Math.cos(t1) * HW, y0 = -2.2 + Math.sin(t0) * (CROWN + 2.2), y1 = -2.2 + Math.sin(t1) * (CROWN + 2.2); M.ink(WET, SURF.stone, 0.06); put([x1, y1, z], [x0, y0, z], [x0, 0, z], [x1, 0, z]); } M.ink(tone(), SURF.stone, 0.05); put([-LW, 0, z], [LW, 0, z], [LW, 3.4, z], [-LW, 3.4, z]); M.ink(tone(), SURF.stone, 0.05); const m = 10; for (let i = 0; i < m; i++) { const x0 = lerp(-LW, LW, i / m), x1 = lerp(-LW, LW, (i + 1) / m), h = (x) => 3.4 + Math.sqrt(Math.max(0, 1 - (x / LW) ** 2)) * (HIGH + 0.3 - 3.4) + 0.8; put([x0, 3.4, z], [x1, 3.4, z], [x1, h(x1), z], [x0, h(x0), z]); }
    /* and its great keystones */ for (let i = 0; i < 9; i++) { const t = Math.PI * (i + 0.5) / 9; M.ink(i === 4 ? 0xf0eadb : tone(), SURF.stone, 0.05); beam(M, [Math.cos(t) * 2.55, -2.2 + Math.sin(t) * 1.75, z + s * 0.12], [Math.cos(t) * 3.2, -2.1 + Math.sin(t) * 2.7, z + s * 0.12], 0.32, i === 4 ? 0xf0eadb : tone(), SURF.stone); }
    zone.box(0, z - s * 0.6, LW, 0.6, 0, CROWN + 0.02, HIGH + 1); for (const e of [-1, 1]) zone.box(e * (HW + LW) / 2, z - s * 0.6, (LW - HW) / 2, 0.6, 0, FLOOR - 1, HIGH + 1); };
  /* the lengths */
  RUN.forEach(([a, b], i) => {
    const za = a - SLIP, zb = b + SLIP; flat(-HW, HW, a, za, 0, FLOOR, 1); flat(-HW, HW, za, zb, FLOOR, FLOOR, 1); flat(-HW, HW, zb, b, FLOOR, 0, 1);
    for (const e of [-1, 1]) { wall(e * HW, za, zb, FLOOR, -2.2); for (const [p, q] of [[a, za], [zb, b]]) { const n = 4; for (let j = 0; j < n; j++) { const s = lerp(p, q, j / n), t = lerp(p, q, (j + 1) / n); wall(e * HW, s, t, Math.min(ground(0, s), ground(0, t)), 0); } } zone.box(e * (HW + 1), (za + zb) / 2, 1, (za - zb) / 2, 0, FLOOR - 1, 9); }
    vault(HW, -2.2, CROWN, za, zb, 8); head(za, 1); head(zb, -1);
    /* the day at its two ends, as one sees it from within: the way to run */
    for (const [z, s] of [[a - 1.2, 1], [b + 1.2, -1]]) { const c = new THREE.CircleGeometry(2.6, 28); if (s > 0) c.rotateY(Math.PI); const m = new THREE.Mesh(c, rayMat(2)); m.position.set(0, -1.7, z); m.name = 'coast:tunnel:mouth'; g.add(m); const q = new THREE.CircleGeometry(1, 28); q.scale(2.5, 4.2, 1); q.rotateX(-Math.PI / 2 + s * Math.atan(FLOOR / -SLIP)); const n = new THREE.Mesh(q, rayMat(1)); n.position.set(0, FLOOR * 0.45 + 0.08, z + (s > 0 ? -2.4 : 2.4)); n.name = 'coast:tunnel:slip'; g.add(n); }
    /* low arches, `LOW` over the floor: a runner goes under them and does not notice. One who comes gliding, or hopping from glide to glide, meets the stone and
       drops into it */
    for (const u of ARCH) { const z = a - u, h = FLOOR + LOW, n = 8, y = (x) => h - 0.22 * (x / HW) ** 2; for (let k = 0; k < n; k++) { const x0 = lerp(-HW, HW, k / n), x1 = lerp(-HW, HW, (k + 1) / n), tp = -1.1, t = k % 2 ? 0x9d998a : 0x8b8778; A.ink(t, SURF.stone, 0.05);
        A.quad([x0, y(x0), z + 0.45], [x1, y(x1), z + 0.45], [x1, tp + 0.7, z + 0.45], [x0, tp + 0.7, z + 0.45]); A.quad([x1, y(x1), z - 0.45], [x0, y(x0), z - 0.45], [x0, tp + 0.7, z - 0.45], [x1, tp + 0.7, z - 0.45]); A.quad([x0, y(x0), z - 0.45], [x1, y(x1), z - 0.45], [x1, y(x1), z + 0.45], [x0, y(x0), z + 0.45], 0.7, 0.7, 0.7, 0.7); }
      for (const e of [-1, 1]) A.ink(0x8b8778, SURF.stone, 0.05).box(e * (HW - 0.12), (FLOOR + h - 0.2) / 2, z, 0.14, (h - 0.2 - FLOOR) / 2, 0.45, 0, 0.8); arches.push(zone.box(0, z, HW, 0.45, 0, h - 0.1, CROWN + 0.4)); }
    /* a gutter down its middle, and what the barges left */
    M.ink(0x35352f, SURF.plain, 0.05).box(0, FLOOR + 0.012, (za + zb) / 2, 0.16, 0.012, (za - zb) / 2, 0, 1); for (let j = 0; j < 14; j++) { const s = 0.08 + R() * 0.16; M.ink(j % 3 ? WET : 0x4a4336, SURF.stone, 0.1).at((R() < 0.5 ? -1 : 1) * (1.5 + R() * 0.8), FLOOR + s * 0.4, lerp(za, zb, R()), R() * 3).box(0, 0, 0, s * 1.4, s, s); } M.at(0, 0, 0);
    for (let e = -1; e <= 1; e += 2) for (let z = za - 3; z > zb; z -= 6) { M.ink(0x3a3733, SURF.plain, 0.05).box(e * (HW - 0.05), -2.7, z, 0.06, 0.12, 0.12); }
    /* its water */
    const n = 64, geo = new THREE.PlaneGeometry(HW * 2, LONG, 1, n); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (a + b) / 2); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 2 * 3).fill(1), 3));
    const w = new THREE.Mesh(geo, waterMat()); w.name = 'coast:tunnel:water:' + i; w.frustumCulled = false; g.add(w); water.push(w);
  });
  /* the landings and the two ends */
  const lands = [[-4, -26, 0], [-74, -102, 1], [-150, -178, 2], [-226, -250, 3]];
  for (const [a, b, k] of lands) {
    vault(LW, 3.4, HIGH + 0.3, a, b, 5.6); for (const e of [-1, 1]) { wall(e * LW, a, b, 0, 3.4); zone.box(e * (LW + 0.6), (a + b) / 2, 0.6, (a - b) / 2 + 1, 0, -1, 9); }
    const dry = [k === 0 ? -4 : RUN[k - 1][1], k === 3 ? -250 : RUN[k][0]]; flat(-HW, HW, dry[0], dry[1], 0, 0, 0); for (const e of [-1, 1]) flat(Math.min(e * HW, e * LW), Math.max(e * HW, e * LW), a, b, 0, 0, 0);
    /* the quays by the slips are solid to the bottom */
    for (const [p, q] of [[a, dry[0]], [dry[1], b]]) if (p - q > 1) for (const e of [-1, 1]) zone.box(e * (HW + LW) / 2, (p + q) / 2, (LW - HW) / 2, (p - q) / 2, 0, FLOOR - 1, -0.02);
    /* the day, down a shaft in the roof */
    const zc = (dry[0] + dry[1]) / 2, r = 1.7, n = 20; for (let i = 0; i < n; i++) { const p = (q, y) => [Math.cos(q) * r, y, zc + Math.sin(q) * r], t = i / n * TAU, u = (i + 1) / n * TAU; M.ink(0xe9e3d3, SURF.stone, 0.03); M.quad(p(u, HIGH - 0.35), p(t, HIGH - 0.35), p(t, HIGH + 4), p(u, HIGH + 4), 0.8, 0.8, 1, 1); const q = (o, e, y) => [Math.cos(o) * (r + e), y, zc + Math.sin(o) * (r + e)]; M.quad(q(t, 0, HIGH - 0.35), q(u, 0, HIGH - 0.35), q(u, 0.45, HIGH - 0.35), q(t, 0.45, HIGH - 0.35)); M.quad(q(t, 0.45, HIGH - 0.35), q(u, 0.45, HIGH - 0.35), q(u, 0.45, HIGH + 0.4), q(t, 0.45, HIGH + 0.4)); }
    out.glows.push({ x: 0, y: 4.4, z: zc, r: 0.2, reach: 40, color: [1.5, 1.72, 1.9], dark: 1 });
    const sky = new THREE.Mesh(new THREE.CircleGeometry(r, n), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); sky.rotation.x = Math.PI / 2; sky.position.set(0, HIGH - 0.1, zc); sky.name = 'coast:tunnel:day'; g.add(sky); skies.push(sky);
    /* the shaft itself, and the round of day it lays on the floor */
    const cone = new THREE.CylinderGeometry(r, r * 1.25, HIGH, 28, 1, true); cone.translate(0, HIGH / 2, 0); const ray = new THREE.Mesh(cone, rayMat(0)); ray.position.set(0, 0, zc); ray.name = 'coast:tunnel:ray'; g.add(ray); const spot = new THREE.CircleGeometry(r * 1.9, 32); spot.rotateX(-Math.PI / 2); const pt = new THREE.Mesh(spot, rayMat(1)); pt.position.set(0, 0.03, zc); pt.name = 'coast:tunnel:round'; g.add(pt);
  }
  /* stairs: down from the quarry, up to the river */
  const steps = (z0, z1, y1) => { const n = Math.round(y1 / 0.19), w = 2.4; for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), y = y1 * (i + 0.5) / n + y1 * 0.5 / n - 0.05; M.ink(tone(), SURF.stone, 0.05).box(0, y / 2 - 0.1, (a + b) / 2, w, y / 2 + 0.1, Math.abs(b - a) / 2, 0, 0.8); } const e = z1 + Math.sign(z1 - z0) * 5; M.ink(tone(), SURF.stone, 0.05).box(0, y1 / 2, (z1 + e) / 2, w, y1 / 2, 2.5, 0, 0.8);
    for (const s of [-1, 1]) { const c = [z0, z1, e], up = [0, y1, y1]; for (let i = 0; i < 2; i++) { M.ink(tone(), SURF.stone, 0.05); const x = s * w, A = [x, up[i] - 0.4, c[i]], B = [x, up[i + 1] - 0.4, c[i + 1]], C = [x, up[i + 1] + 4.4, c[i + 1]], D = [x, up[i] + 4.4, c[i]], f = (s > 0) === (c[1] < c[0]); f ? M.quad(B, A, D, C) : M.quad(A, B, C, D); } zone.box(s * (w + 0.5), (z0 + e) / 2, 0.5, Math.abs(e - z0) / 2, 0, -1, y1 + 5); }
    const up = (z) => (Math.abs(z - z0) < Math.abs(z1 - z0) ? y1 * Math.abs(z - z0) / Math.abs(z1 - z0) : y1) + 4.4; for (const [p, q] of [[z0, z1], [z1, e]]) { M.ink(tone(), SURF.stone, 0.05); const A = [-w, up(p), p], B = [w, up(p), p], C = [w, up(q), q], D = [-w, up(q), q]; q < p ? M.quad(B, A, D, C, 0.7, 0.7, 0.7, 0.7) : M.quad(A, B, C, D, 0.7, 0.7, 0.7, 0.7); }
    /* the wall the stairs go through, and the shut door at their head */
    const s = Math.sign(z1 - z0), P = (a, b, c, d) => (s > 0 ? M.quad(b, a, d, c) : M.quad(a, b, c, d)); M.ink(tone(), SURF.stone, 0.05); for (const v of [-1, 1]) { const x0 = Math.min(v * w, v * LW), x1 = Math.max(v * w, v * LW); P([x0, 0, z0], [x1, 0, z0], [x1, HIGH, z0], [x0, HIGH, z0]); zone.box((x0 + x1) / 2, z0 + s * 0.5, (x1 - x0) / 2, 0.5, 0, -1, 9); } P([-w, 4.4, z0], [w, 4.4, z0], [w, HIGH + 0.3, z0], [-w, HIGH + 0.3, z0]);
    M.ink(tone(), SURF.stone, 0.05); P([-w, y1, e], [w, y1, e], [w, y1 + 4.4, e], [-w, y1 + 4.4, e]); const o = { x: 0, y: y1, z: e - s * 0.14, s: -s, w: 1.75, sp: 2.2 }; pair(M, null, o, [0, 0]); ring(M, { ...o, s, z: e - s * 0.02, hex: tone });
    if (z1 < 0) { const N = new Mesher(37282); N.at(0, y1 + 1.55, e - s * 0.36).ink(0x5a4630, SURF.wood, 0.1).box(0, 0, 0, 1.95, 0.11, 0.09); for (const u of [-1.2, 1.2]) N.ink(0x45413b, SURF.plain, 0.05).box(u, -0.06, -s * 0.02, 0.07, 0.17, 0.13); bar = N.mesh('coast:tunnel:bar'); g.add(bar); }   /* the bar across the river's door, until it is lifted */ zone.box(0, e + s * 0.4, w, 0.45, 0, -1, y1 + 5); };
  steps(-4, 8, 8); steps(-250, -260, 5);
  /* the wheels */
  RUN.forEach(([a, b], i) => { for (const dir of [1, -1]) { const x = 3.7 * (dir > 0 ? 1 : -1), z = dir > 0 ? a + 0.6 : b - 0.6, W = new Mesher(37290 + i * 2 + dir), r = 0.85; M.at(x, 0, z).ink(tone(), SURF.stone, 0.05).box(0, 0.5, 0, 0.42, 0.5, 0.34); beam(M, [x, 0, z], [x, 1.5, z], 0.12, 0x4c3e2e); M.at(0, 0, 0);
    for (let k = 0; k < 10; k++) { const t = k / 10 * TAU, u = (k + 1) / 10 * TAU, p = (q, e) => [Math.cos(q) * r * e, Math.sin(q) * r * e, 0]; beam(W, p(t, 1), p(u, 1), 0.055, 0x6d5a42); if (k % 2 === 0) { beam(W, [0, 0, 0], p(t, 1.25), 0.04, 0x5a4a36); } } beam(W, [0, 0, -0.35], [0, 0, 0.2], 0.09, 0x3a3733, SURF.plain); const m = stoneMesh(W, 'coast:tunnel:wheel'), pv = new THREE.Group(); m.matrixAutoUpdate = true; pv.add(m); pv.position.set(x, 1.55, z + dir * 0.32); g.add(pv); wheels.push({ i, dir, pv, x, z }); zone.box(x, z, 0.45, 0.4, 0, -1, 1.6);
    out.spots.push({ id: `coast:tunnel:wheel:${i}:${dir > 0 ? 's' : 'n'}`, x, z: z + dir * 1.1, y: 0, r: 1.7, label: 'Turn the wheel', when: () => clock - runs[i].at > 11, act: () => { if (turn(i, dir)) heard('qt_wheel', { x, y: 1.5, z }); } }); } });
  /* what lies about: rope, a stack of stone that never left, planks */
  for (const [x, z, h] of [[-4.6, -8, 2], [4.7, -88, 1], [-4.6, -166, 2], [4.7, -238, 1], [-4.7, -241, 1]]) for (let j = 0; j < h; j++) { const w = 0.75 - j * 0.08; M.ink(tone(), SURF.stone, 0.05).at(x, j * 0.95, z, 0.08 * (j ? -1 : 1)).box(0, 0.47, 0, w, 0.47, 1.1); zone.box(x, z, w, 1.1, 0, j * 0.95 - (j ? 0 : 1), j * 0.95 + 0.9); zone.floor(x, z, w, 1.1, 0, j * 0.95 + 0.94); } M.at(0, 0, 0);
  const low = stoneMesh(A, 'coast:tunnel:arches'); low.material = quarryStone(true); low.castShadow = false; g.add(low);
  const shell = stoneMesh(M, 'coast:tunnel:shell'); shell.castShadow = false; g.add(shell);
  out.chests.push({ id: 'coast:tunnel:prize', x: 0, z: -245.5, yaw: Math.PI, reach: 3 }); return out;
}
const skies = []; let wm = null; const RAY = { uDay: { value: 1 } }, rays = [];
function rayMat(flat) { return rays[flat] || (rays[flat] = new THREE.ShaderMaterial({ uniforms: RAY, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: flat > 1 ? THREE.FrontSide : THREE.DoubleSide, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vU; varying float vH; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -m.xyz; vU = uv; vH = position.y; gl_Position = projectionMatrix * m; }',
  fragmentShader: flat ? 'uniform float uDay; varying vec2 vU; void main(){ float d = length(vU - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.28, 0.31, 0.33) * uDay * ' + (flat > 1 ? '0.8' : '1.0') + ' * smoothstep(1.0, 0.45, d), 1.0); }' : 'uniform float uDay; varying vec3 vN; varying vec3 vV; varying float vH; void main(){ float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.13, 0.15, 0.16) * uDay * e * e * (0.35 + 0.65 * clamp(vH / 6.4, 0.0, 1.0)), 1.0); }' })); }
function waterMat() { return wm || (wm = lambert({ vertexColors: true, color: 0x1d2a28, transparent: true, opacity: 0.93, side: THREE.DoubleSide, forceSinglePass: true /* the eye can be under it (Session 3784) */ }, { key: 'coast-tunnel-water', fpars: 'uniform sampler2D noiseTex;', fcolor: `{ vec2 p = vWPos.xz; float a = texture2D(noiseTex, p * 0.09 + vec2(0.0, uTime * 0.03)).r, b = texture2D(noiseTex, p * 0.31 - vec2(uTime * 0.02, 0.0)).g; diffuseColor.rgb *= 0.7 + 0.6 * a; vec3 v = normalize(cameraPosition - vWPos); diffuseColor.rgb += vec3(0.10, 0.125, 0.13) * (pow(1.0 - clamp(abs(v.y), 0.0, 1.0), 3.0) + smoothstep(0.55, 0.7, a * 0.5 + b * 0.5)); }` })); }

/* ---- heard ---- */
const heard = (name, at, vol = 1) => { if (G.sound) G.sound.play(name, at ? { at, vol } : { vol }); };
{ const { def, tone, hiss, j } = KIT;
  def('qt_wheel', 1.6, 0.4, (v, t, p) => { for (let i = 0; i < 9; i++) { tone(v, t + i * 0.12, { type: 'triangle', f: 210 * p * j(), to: 120 * p, dur: 0.07, a: 0.002, vol: 0.45 }); hiss(v, t + i * 0.12, { f: 1500 * j(), q: 3, dur: 0.04, a: 0.001, vol: 0.35 }); } });
  def('qt_plunge', 1.5, 0.5, (v, t, p) => { tone(v, t, { f: 95 * p, to: 34, dur: 0.5, a: 0.003, vol: 0.9 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 2600 * p, to: 320, q: 0.6, dur: 1.2, a: 0.004, vol: 1.1 }); });
  def('qt_drain', 2.8, 0.6, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 210 * p, q: 0.8, dur: 2.4, a: 0.2, vol: 0.9 }); for (let i = 0; i < 9; i++) tone(v, t + 1.3 + i * 0.12, { f: (150 + Math.random() * 160) * p, to: 90, dur: 0.1, a: 0.01, vol: 0.25 }); });
  def('qt_flood', 5.6, 0.8, (v, t, p) => { tone(v, t, { f: 52 * p, to: 40 * p, dur: 5, a: 0.5, vol: 0.7 }); hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 500 * p, to: 1500 * p, q: 0.6, dur: 5.2, a: 0.35, vol: 1.1 }); });
  def('qt_taken', 1.6, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1800 * p, to: 260, q: 0.7, dur: 1.4, a: 0.01, vol: 1.1 }); tone(v, t, { f: 80 * p, to: 38, dur: 0.6, a: 0.004, vol: 0.7 }); }); }

/* ---- each frame ---- */
function tick(p, dt) {
  if (!p || G.zone !== ID) return; const was = clock; clock += dt; if (bar) bar.visible = !flag(OPEN);
  runs.forEach((r, i) => { const t = clock - r.at, t0 = was - r.at, mid = { x: 0, y: -3, z: RUN[i][0] - (r.dir > 0 ? 4 : LONG - 4) }; if (t0 <= 0.25 && t > 0.25 && t < 1) heard('qt_drain', mid); if (t0 < T.back - 0.5 && t >= T.back - 0.5 && t < T.back) { heard('qt_flood', mid); if (lenOf(p.pos.z) === i) G.cam.shake(0.25); } });
  /* the water as it stands */
  if (!G.noDraw) { runs.forEach((r, i) => { const moving = clock - r.at < 13; if (!moving && water[i].done) return; water[i].done = !moving; const P = water[i].geometry.attributes.position, C = water[i].geometry.attributes.color, t = clock - r.at, f = (t - T.back) * T.pace; for (let k = 0; k < P.count; k++) { const s = alongOf(i, P.getZ(k)), y = level(i, s), u = r.dir > 0 ? s : LONG - s; P.setY(k, y); const w = t > T.back ? clamp(1 - Math.abs(f - u - 1.5) / 4, 0, 1) : 0; C.setXYZ(k, 1 + w * 9, 1 + w * 9.5, 1 + w * 9.5); } P.needsUpdate = C.needsUpdate = true;
      if (t > T.back && f < LONG && G.fx && (foam -= dt) <= 0) { foam = 0.03; const z = RUN[i][0] - (r.dir > 0 ? f : LONG - f), d = r.dir > 0 ? -1 : 1; for (let k = 0; k < 5; k++) G.fx.soft.emit((Math.random() - 0.5) * 4.6, Math.max(FLOOR, ground(0, z)) + 0.5 + Math.random() * 1.1, z, (Math.random() - 0.5) * 2, 0.8 + Math.random() * 2, d * (5 + Math.random() * 7), 0.7, 0.5, 0.5, 0.58, 0.58, 0.4, 2.4, 0.6, 1.2); } });
    for (const w of wheels) { const t = clock - runs[w.i].at; w.pv.rotation.z = t < 1.4 && runs[w.i].dir === w.dir ? -smooth(0, 1.4, t) * TAU * 0.6 : w.pv.rotation.z; }
    for (const s of skies) { const k = G.sky ? clamp(Math.sin((G.sky.hour - 6) / 12 * Math.PI) * 1.6, 0.03, 1) : 1; s.material.color.setRGB(1.5 * k, 1.7 * k, 1.9 * k); RAY.uDay.value = k; } }
  /* on the dry, what it cost comes back */
  const i = lenOf(p.pos.z); if (i < 0 && p.grounded && !p.dead && !(p.swift > 0) && p.mp < p.mpMax) p.mp = Math.min(p.mpMax, p.mp + T.trickle * dt);
  if (i >= 0 && !taken && !p.dead && roofed(p.pos.z) && level(i, alongOf(i, p.pos.z)) > p.pos.y + 0.75) carry(p, i);
}
/* the water has you: back to the landing you set out from, wet and a little worse for it */
function carry(p, i) {
  const r = runs[i], [a, b] = RUN[i], near = clock - r.at < 13 ? r.dir > 0 : alongOf(i, p.pos.z) < LONG / 2; taken = true; G.control = false; heard('qt_taken'); if (!G.noDraw) G.cam.shake(0.5);
  fadeTo(1, 0.45, () => { p.act = null; p.mode = 'move'; p.swift = 0; p.vel.set(0, 0, 0); p.pos.set(0, 0, near ? a + 3 : b - 3); p.yaw = near ? 0 : Math.PI; p.grounded = true; if (G.cam) { G.cam.yaw = p.yaw; G.cam.init = false; }
    p.hp = Math.max(Math.min(p.hp, p.hpMax * 0.1), p.hp - p.hpMax * T.lose); p.hpShown = G.t; G.emit('note', 'The water carried you back.'); fadeTo(0, 1, () => { taken = false; G.control = true; }); });
}

const DOOR_OUT = { x: DOOR.x, z: DOOR.z + 2.2, y: F.y + 0.06, yaw: Math.PI };
export const TUNNEL = {
  id: ID, name: 'The Barge Tunnel', within: 'Within the barge tunnel', enter: 'Go in: the barge tunnel', exit: 'Go out to the quarry', street: 'The White Quarry',
  door: DOOR_OUT, stand: [0, 10.6, 0, 8], leave: { x: 0, z: 11.6, r: 1.8 }, air: 0.05, step: (x, z, y) => (y < -0.4 ? 'step_water' : 'step_stone'),
  zone(Z) { Z.ground = ground; Z.roof = roofAt; Z.ray = eyeRay; Z.water = (x, z) => { const i = lenOf(z); if (i < 0 || Math.abs(x) > HW + 0.3) return -99; const w = level(i, alongOf(i, z)); return w <= FLOOR ? -99 : w; }; },
  build, tick, light: { day: { amb: [0.5, 0.6, 0.66], ambI: 1.15, gnd: [0.16, 0.18, 0.17], fog: [0.018, 0.024, 0.027], fogD: 0.009, key: [0.8, 0.92, 1], keyI: 0.55, dir: [0.1, 0.98, 0.12], rim: [0.05, 0.06, 0.065], fill: 0.35 }, night: { amb: [0.4, 0.5, 0.6], ambI: 0.75, gnd: [0.1, 0.12, 0.13], fog: [0.008, 0.011, 0.015], fogD: 0.011, key: [0.5, 0.65, 0.9], keyI: 0.25, dir: [0.1, 0.98, 0.12], rim: [0.03, 0.04, 0.05], fill: 0.4 } },
  plan: [[-2.4, -4, 2.4, 13], [-LW, -26, LW, -4], [-HW, -74, HW, -26], [-LW, -102, LW, -74], [-HW, -150, HW, -102], [-LW, -178, LW, -150], [-HW, -226, HW, -178], [-LW, -250, LW, -226], [-2.4, -265, 2.4, -250]],
  doors() {
    const o = TUNNEL.door, out = { x: MOUTH.x, z: MOUTH.z - 2, y: MOUTH.y, yaw: 0 };
    return [
      { id: ID + ':in', zone: 'coast', x: o.x, z: o.z, y: o.y, r: 1.9, label: TUNNEL.enter, door: true, act: (q, play) => play.enterZone(ID, { x: 0, z: 10.6, yaw: 0, y: 8, name: TUNNEL.name }) },
      { id: ID + ':out', zone: ID, x: 0, z: 11.6, y: 8, r: 1.8, label: TUNNEL.exit, door: true, act: (q, play) => play.enterZone('coast', { ...o, name: TUNNEL.street }) },
      { id: ID + ':river-in', zone: 'coast', x: out.x, z: out.z, y: out.y, r: 2.2, label: 'Go in: the barge tunnel', door: true, act: (q, play) => { if (flag(OPEN)) return play.enterZone(ID, { x: 0, z: -262.8, yaw: Math.PI, y: 5, name: TUNNEL.name }); heard('deny'); G.emit('note', 'Barred from within.'); } },
      { id: ID + ':river-out', zone: ID, x: 0, z: -263.6, y: 5, r: 1.8, label: 'Lift the bar, and go out to the river', door: true, act: (q, play) => { setFlag(OPEN); play.enterZone('coast', { ...out, name: 'The river’s bank' }); } },
    ];
  },
};
/* for a check */
export const probe = { clock: () => clock, taken: () => taken, reset: () => { runs.forEach((r) => { r.at = -1e9; }); taken = false; } };
