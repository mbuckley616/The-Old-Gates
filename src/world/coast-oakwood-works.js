/* global THREE */
/* What is in the oak wood besides its trees (Session 3728): the stream and its pool, the fallen trunks, the charcoal
   burners' two clearings (one at work, one cold), the pigs' wallows, and the bear's bed under the roots of the greatest
   trunk. Nobody is in the clearing: whoever burns there is away. Every number is a first guess */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { WaterWork } from './coast-gardens-water.js';
import { skin } from './coast-oakwood-trees.js';
import { rockMaterial } from '../render/flora.js';
import { mergeGeos } from '../render/shared.js';
import { shelter } from './shelter.js';
import { COURSE, POOL, LOGS, BURN, OLDBURN, WALLOWS, DEN } from './coast-oakwood-plan.js';
import { rng, lerp, fbm, TAU } from '../core/util.js';

const H = (x, z) => Land.heightAt(x, z);
function water(g) {
  const W = new WaterWork(), C = COURSE, side = (i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; }, q = (i, s) => { const [dx, dz] = side(i), c = C[i], fall = i ? (C[i - 1].y - c.y) : 0; return [c.x - dz * 2.5 * s, c.y, c.z + dx * 2.5 * s, [0, Math.min(0.5, fall * 3), 0], [dx * 1.1, dz * 1.1], [0, 0]]; };
  for (let i = 1; i < C.length - 2; i++) W.quad(q(i - 1, -1), q(i - 1, 1), q(i, 1), q(i, -1));
  W.round(POOL.x, POOL.z, POOL.r + 1.5, POOL.y, 0.02); for (const w of WALLOWS) W.round(w.x, w.z, w.r * 0.55, H(w.x, w.z) + 0.16, 0);
  g.add(W.mesh('coast:oakwood:water'));
}
/* the trunks that lie: a skin along its line, its roots a torn plate at one end, its limbs broken to stubs; walked on along its top */
function logs(g, zone) {
  const parts = [], R = rng('coast:oakwood:logs'), V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const l of LOGS) {
    const [ax, az] = l.a, [bx, bz] = l.b, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, ya = H(ax, az) + l.r[0] * 0.72, yb = H(bx, bz) + l.r[1] * 0.7, yaw = Math.atan2(-dz, dx), n = 8, at = (t) => V(lerp(ax, bx, t), lerp(ya, yb, t), lerp(az, bz, t)), rad = (t) => lerp(l.r[0], l.r[1], t);
    parts.push(skin(Array.from({ length: n + 1 }, (_, i) => ({ p: at(i / n), r: rad(i / n) * (i === 0 ? 1.12 : 1) })), 11, { ph: R() * 6, moss: 1 }), skin([{ p: at(1), r: rad(1) }, { p: at(1).add(V(dx * 0.25, 0, dz * 0.25)), r: 0.02 }], 11, { moss: 0 }), skin([{ p: at(0).add(V(-dx * 0.1, 0, -dz * 0.1)), r: 0.02 }, { p: at(0), r: rad(0) * 1.15 }], 11, { moss: 0 }));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * 0.4, u = [-dz * Math.cos(a), Math.sin(a), dx * Math.cos(a)], len = l.r[0] * (1.3 + R() * 1.1), p = at(0), b = (k, o) => p.clone().add(V(u[0] * k - dx * o, u[1] * k, u[2] * k - dz * o)); if (u[1] < -0.55) continue; parts.push(skin([{ p: b(l.r[0] * 0.5, 0), r: l.r[0] * 0.34 }, { p: b(len * 0.75, 0.25), r: l.r[0] * 0.18 }, { p: b(len, 0.5 + R() * 0.4), r: 0.04 }], 5, { moss: 0.5 })); }
    for (let i = 0; i < 4; i++) { const t = 0.35 + i * 0.17, a = (i % 2 ? 0.55 : 2.5) + R() * 0.3, u = V(-dz * Math.cos(a), Math.sin(a), dx * Math.cos(a)), p = at(t), k = 0.9 + R() * 1.1; parts.push(skin([{ p, r: rad(t) * 0.42 }, { p: p.clone().addScaledVector(u, rad(t) + k * 0.6), r: rad(t) * 0.3 }, { p: p.clone().addScaledVector(u, rad(t) + k).add(V(dx * 0.4, 0, dz * 0.4)), r: rad(t) * 0.18 }], 6, { moss: 0.5 })); }
    zone.floor((ax + bx) / 2, (az + bz) / 2, L / 2, l.r[1] * 0.72, yaw, (u) => { const t = u / L + 0.5; return lerp(ya, yb, t) + rad(t) * 0.95; });
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(t); zone.box(p.x, p.z, L / n / 2, rad(t) * 0.85, yaw, p.y - rad(t), p.y + rad(t) * 0.9 - 0.4); }
    zone.box(ax - dx * 0.25, az - dz * 0.25, 0.4, l.r[0] * 1.3, yaw, ya - 2, ya + l.r[0] * 1.5);
  }
  const m = new THREE.Mesh(mergeGeos(parts), rockMaterial()); m.name = 'coast:oakwood:logs'; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m);
}
/* the mounds' smoke: thin and grey, going up as high as the crowns and all of it blown one way. Drawn only, a few puffs a second */
const VENTS = [];
export function smokeTick(dt) {
  const S = !G.noDraw && G.fx && G.fx.soft, c = G.camera.position; if (!S || (c.x - BURN.x) ** 2 + (c.z - BURN.z) ** 2 > 260 * 260) return; const w = () => Math.random() - 0.5;
  for (const [x, y, z, k] of VENTS) if (Math.random() < dt * (k === 1 ? 5 : 1.6)) { const g = 0.3 + 0.08 * Math.random(); S.emit(x + w() * 0.5 * k, y, z + w() * 0.5 * k, 0.55 + w() * 0.25, 1.15 + 0.4 * Math.random(), 0.3 + w() * 0.2, (7 + 3 * Math.random()) * (0.45 + 0.55 * k), 0.32 * (0.6 + 0.4 * k), g, g, g * 1.04, 0.15 * (0.55 + 0.45 * k), -0.01, 0.02, 0.3); }
}
function burners(M, R, zone, out) {
  VENTS.length = 0;
  const wood = (x, z, y, yaw, n, hx, hex) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.24 + (r % 2) * 0.12, w = 0.1 + R() * 0.025; M.at(x + u * s, y + 0.12 + r * 0.205, z + u * c, yaw); M.ink(R.pick(hex), SURF.wood, 0.2).log(0, 0, 0, w, hx + R.range(-0.08, 0.08), 6); } for (const e of [-1, 1]) for (const f of [-1, 1]) { const u = e * (n * 0.12 + 0.12); M.at(x + u * s + f * hx * 0.7 * c, y + 0.8, z + u * c - f * hx * 0.7 * s, 0).ink(0x5d4a33, SURF.wood).box(0, 0, 0, 0.05, 0.8, 0.05); } zone.box(x, z, hx, n * 0.12 + 0.15, yaw, y - 1, y + 1.3); };
  const LOGC = [0x8a7050, 0x7c6446, 0x94795a, 0x6f5a40], CHAR = [0x1f1c19, 0x2a2622, 0x191715];
  /* a stack of wood under turf and ash, burning slowly within: a low dome in eight turns of sods */
  const clamp = (x, z, y, r, h, on) => { for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, f = (t) => r * Math.sqrt(Math.max(0, 1 - t * t * 0.97)), S = 16; M.at(x, y, z, 0); for (let i = 0; i < S; i++) { const a = i / S * TAU, b = (i + 1) / S * TAU, j = (an, t) => { const w = f(t) * (1 + 0.07 * fbm(Math.cos(an) * 2 + x, t * 3 + Math.sin(an) * 2, 2, 4)); return [Math.cos(an) * w, h * t - 0.1, Math.sin(an) * w]; }; M.ink(R() < 0.3 ? 0x3f3a2c : R() < 0.5 ? 0x332d26 : 0x4a4436, SURF.thatch, 0.3).quad(j(b, t0), j(a, t0), j(a, t1), j(b, t1), 0.8, 0.8, 1, 1); } }
    M.at(x, y + h - 0.12, z, 0).ink(0x1a1715, SURF.plain).drum(0, -0.04, 0, r * 0.2, r * 0.14, 0.08, 10); zone.circle(x, z, r * 0.93, y - 1, y + h * 0.3); zone.circle(x, z, r * 0.7, y - 1, y + h * 0.6); zone.floor(x, z, r, r, 0, (u, v) => { const q = (u * u + v * v) / (r * r); return q > 0.95 ? -1e9 : y - 0.1 + h * Math.sqrt((1 - q) / 0.97); });
    if (on) { VENTS.push([x, y + h, z, 1]); for (let i = 0; i < 4; i++) { const a = i * 1.7; VENTS.push([x + Math.cos(a) * r * 0.75, y + h * 0.6, z + Math.sin(a) * r * 0.75, 0.35]); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; M.at(x + Math.cos(a) * r * 0.93, y + 0.34, z + Math.sin(a) * r * 0.93, 0).ink(0xff8a30, SURF.ember).box(0, 0, 0, 0.07, 0.07, 0.07); } } };
  { const B = BURN, y = B.y; clamp(B.x - 5, B.z - 3, y, 3.3, 2.5, true); clamp(B.x + 5.5, B.z - 7, y, 2.7, 2.1, true);
    /* one half built: its billets stood on end round a pole */
    { const x = B.x + 3, z = B.z + 6; for (let k = 0; k < 3; k++) for (let i = 0; i < 12 + k * 7; i++) { const a = i / (12 + k * 7) * TAU, r = 0.5 + k * 0.5; if (k === 2 && a > 2.2 && a < 4.3) continue; const lean = 0.18; M.ink(R.pick(LOGC), SURF.wood, 0.2); const p = [x + Math.cos(a) * (r + lean), y, z + Math.sin(a) * (r + lean)], w = 0.1; M.at(p[0], y, p[2], -a); M.quad([-lean, 1.15, -w], [w - lean, 1.15, w], [w * 1.4, 0, w], [w * 1.4, 0, -w]).quad([w - lean, 1.15, -w], [w * 1.4, 0, -w], [w * 1.4, 0, w], [w - lean, 1.15, w]).box(-lean * 0.5, 0.57, 0, w * 0.9, 0.57, w * 0.8); } M.at(x, y + 1, z, 0).ink(0x5d4a33, SURF.wood).box(0, 0, 0, 0.05, 1.2, 0.05); zone.circle(x, z, 1.75, y - 1, y + 1.1); }
    wood(B.x - 11, B.z + 5, y, 0.5, 9, 1.1, LOGC); wood(B.x - 8.4, B.z + 8.8, y, 0.5, 7, 1.1, LOGC); wood(B.x + 11.4, B.z + 1.5, y, 1.5, 8, 1.0, LOGC);
    /* the hut: poles leant to a point and turfed, its door to the fires */
    { const x = B.x - 1, z = B.z + 11.4, S = 14, r = 2.5, h = 3.5, a0 = -Math.PI / 2 - 0.1; M.at(x, y, z, 0); for (let i = 0; i < S; i++) { const a = a0 + (i + 0.5) / S * TAU, b = a + TAU / S, way = i === S - 1; for (let k = 0; k < 4; k++) { if (way && k < 2) continue; const t0 = k / 4, t1 = (k + 1) / 4, q = (an, t) => [Math.cos(an) * r * (1 - t * 0.95), h * t, Math.sin(an) * r * (1 - t * 0.95)]; M.ink(R.pick([0x56602f, 0x4a5229, 0x625d38, 0x54492f]), SURF.thatch, 0.25).quad(q(b, t0), q(a, t0), q(a, t1), q(b, t1), 0.75, 0.75, 1, 1).ink(0x4a3c2a, SURF.wood).quad(q(a, t0), q(b, t0), q(b, t1), q(a, t1), 0.5, 0.5, 0.45, 0.45); }
        M.ink(0x6a553a, SURF.wood); { const q = (t, o) => [Math.cos(a) * (r * (1 - t * 0.95) + o), h * t, Math.sin(a) * (r * (1 - t * 0.95) + o)], s = [-Math.sin(a) * 0.05, Math.cos(a) * 0.05], p = q(0, 0.1), e = q(1.12, 0.1); M.quad([p[0] + s[0], p[1], p[2] + s[1]], [p[0] - s[0], p[1], p[2] - s[1]], [e[0] - s[0], e[1], e[2] - s[1]], [e[0] + s[0], e[1], e[2] + s[1]]); } if (!way) { const m = a + TAU / S / 2; zone.box(x + Math.cos(m) * (r - 0.35), z + Math.sin(m) * (r - 0.35), 0.35, 0.56, -m, y - 1, y + 1.9); } }
      M.ink(0x8a7a4c, SURF.thatch, 0.2).box(0.9, 0.12, 0.5, 0.5, 0.12, 0.95, 0.4); shelter({ id: 'coast:oakwood:hut', zone: 'coast', kind: 'thatch', x, z, yaw: 0, hx: 1.6, hz: 1.6, top: y + 2, rise: 1.4 });
      out.chests.push({ id: 'coast:oakwood:burners', zone: 'coast', x: x - 0.55, z: z + 1.05, yaw: 0.2, reach: 1 }); }
    { M.at(B.x + 0.5, y, B.z + 1.5, 0.3).ink(0x7a6244, SURF.wood).drum(0, 0, 0, 0.36, 0.33, 0.55, 9); M.ink(0x7d8386, SURF.plain).box(0.1, 0.72, 0, 0.11, 0.07, 0.02).ink(0x8f7550, SURF.wood).box(-0.18, 0.9, 0, 0.3, 0.025, 0.025); zone.circle(B.x + 0.5, B.z + 1.5, 0.36, y - 1, y + 0.55); } }
  /* the cold one by the road: a black ring, a heap of coal in its middle never carted, and the stump of a stack */
  { const B = OLDBURN, y = B.y; for (let i = 0; i < 70; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 3.4, s = R.range(0.08, 0.2), t = 1 - r / 3.4; M.at(B.x + Math.cos(a) * r, y + s * 0.5 + t * 0.75, B.z + Math.sin(a) * r, R() * 6); M.ink(R.pick(CHAR), SURF.wood, 0.3).log(0, 0, 0, s, R.range(0.15, 0.5), 6); } M.at(B.x, y, B.z, 0).ink(0x201d1a, SURF.plain, 0.2).drum(0, -0.1, 0, 3.5, 0.3, 0.95, 16); zone.circle(B.x, B.z, 1.9, y - 1, y + 0.45); wood(B.x + 6.5, B.z + 4, y, 1.1, 8, 1.1, LOGC); wood(B.x - 6, B.z - 4.5, y, 2.4, 5, 1.1, [0x6a5f4e, 0x5f5546]); }
}
function den(M, R, out) {   /* bracken trodden to a bed in the hole the great roots left, bones about it */
  const x = -207.2, z = 956.4; M.at(x, H(x, z), z, 0.4).ink(0x7a6238, SURF.thatch, 0.3).drum(0, -0.12, 0, 2.1, 1.7, 0.26, 12); for (let i = 0; i < 11; i++) { const a = R() * TAU, r = R.range(1.6, 4.4), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; M.at(X, H(X, Z) + 0.05, Z, R() * 6).ink(0xcfc6ae, SURF.plain, 0.1).log(0, 0, 0, 0.035, R.range(0.12, 0.3), 5); }
  out.chests.push({ id: 'coast:oakwood:den', zone: 'coast', x: x - 0.4, z: z + 1.0, yaw: 0.6, up: 0.14, reach: 2 }); void DEN;
}
function stones(M, R, zone) {
  const lay = (x, z, r, y) => { M.at(x, y, z, R() * 6).ink(R.pick([0x8a8472, 0x7c7666, 0x948d79]), SURF.block, 0.15).drum(0, -r * 0.4, 0, r, r * 0.72, r * 0.85, 7); if (r > 0.45) zone.circle(x, z, r * 0.9, y - 1, y + r * 0.45); };
  for (let i = 2; i < COURSE.length - 3; i++) { if (R() > 0.42) continue; const c = COURSE[i], n = COURSE[i + 1], l = Math.hypot(n.x - c.x, n.z - c.z) || 1, s = R() < 0.5 ? -1 : 1, d = R.range(0.6, 2.7), x = c.x - (n.z - c.z) / l * d * s, z = c.z + (n.x - c.x) / l * d * s; lay(x, z, R.range(0.16, 0.5), Math.max(H(x, z), c.y - 0.15)); }
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = POOL.r + R.range(-1.6, 1.4), x = POOL.x + Math.cos(a) * r, z = POOL.z + Math.sin(a) * r; lay(x, z, R.range(0.25, 0.95), H(x, z)); }
  { const c = COURSE[0]; for (let i = 0; i < 12; i++) { const a = 2.2 + i / 12 * 3.6, x = c.x + Math.cos(a) * 1.9, z = c.z + Math.sin(a) * 1.9; lay(x, z, R.range(0.4, 0.8), Math.max(H(x, z), c.y)); } }
}
export function* buildWorks(g, zone, out) {
  const M = new Mesher(3731), R = rng('coast:oakwood:works'); water(g); logs(g, zone); yield; burners(M, R, zone, out); yield; den(M, R, out); stones(M, R, zone); yield; M.at(0, 0, 0, 0); g.add(M.mesh('coast:oakwood:works'));
}
