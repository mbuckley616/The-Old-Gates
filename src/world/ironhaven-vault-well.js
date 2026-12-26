/* The Vault of the Tide, V3 (Session 3655; docs/regions/ironhaven-dungeons.md, rooms 6 to 8): the hall of pillars, the well with its
   ledge, the high gallery and the far landing, in black marble, pale marble, bronze and nacre. This file is the piece's row and the
   well; the rest of it:

     ironhaven-vault-nacre.js       the stone, the nacre, the builder, the salmon
     ironhaven-vault-pillarhall.js  the passage and the hall of pillars
     ironhaven-vault-gallery.js     the gallery and the landing
     ironhaven-vault-lamplight.js   the light its lamps throw, in the table every material asks

   THE WELL. A run of salmon goes up it in two winding shoals, small at the foot and longer than a man at the top. In the dark they
   are hardly there. Strike the bell and one ring of light climbs the shaft to its top, so that you see once how far it is; and then the
   water comes, and wakes each fish as it is about to reach it. So the ride begins in the dark, lit a few metres at a time by what
   you are passing, and ends under the lake's own round of day.

   THE LEDGE half way up keeps the water out: writing round its doorway holds it there like a pane (`held`). Step off onto it and the
   water goes on without you; step back into it and it bears you up to where it stands. With the water out one drops from it into the
   pool, which is deep enough. The zone's own answers about water are asked through this file for that one small room, and no other. */
import { G } from '../game/ctx.js';
import { T } from './ironhaven-vault-plan.js';
import { ID, ringTide } from './ironhaven-vault-tide.js';
import { K, NACRE, Carver, salmon } from './ironhaven-vault-nacre.js';
import { pillarHall, DOOR } from './ironhaven-vault-pillarhall.js';
import { gallery, pier } from './ironhaven-vault-gallery.js';
import { lights, shine } from './ironhaven-vault-lamplight.js';
import { mimicRows, lairSolid } from '../game/mimics.js';
import { S } from '../game/state.js';
import { rng, clamp, damp } from '../core/util.js';
import { U, HEAD, FOG } from '../render/shared.js';
import { VAULT_U } from './ironhaven-vault-stone.js';

const PI = Math.PI, TAU = PI * 2, { FLOOR } = T, W = T.well, N = T.niche, V = T.gallery, near = (a, b) => Math.abs(((a - b + PI) % TAU + TAU) % TAU - PI);
/* what the round wall is open to at an angle (0 north, a quarter turn east) and a height: 'door' (the hall of pillars), 'ledge', 'mouth' (the gallery) or nothing */
const EAST = Math.asin(T.well.door / W.r), SOUTH = Math.asin(2.5 / W.r), NORTH = Math.asin(3.5 / W.r), DOORY = DOOR, arc = (x) => W.z + Math.sqrt(W.r ** 2 - (x - W.x) ** 2);
const holes = [[PI / 2, EAST, FLOOR, DOORY], [PI, SOUTH, N.y, N.y + N.high], [0, NORTH, V.low - 0.02, 67]];
const open = (a, y, more = 0) => holes.some(([m, w, lo, hi]) => near(a, m) < w + more / W.r && y > lo - more && y < hi + more);
const at = (a, y, o = 0) => [W.x + (W.r - o) * Math.sin(a), y, W.z - (W.r - o) * Math.cos(a)];

function wellWall(C) {
  /* the wall, cut round its three doors: the angles of their sides and a fine enough step between, and the heights of their sills and heads */
  const as = []; { const cuts = [...holes.flatMap(([m, w]) => [m - w, m + w])].map((a) => ((a % TAU) + TAU) % TAU).sort((p, q) => p - q); cuts.forEach((a, i) => { const b = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + TAU, n = Math.max(1, Math.round((b - a) / (TAU / 40))); for (let k = 0; k < n; k++) as.push([a + (b - a) * k / n, a + (b - a) * (k + 1) / n]); }); }
  const ys = [W.low, FLOOR, DOORY, 21, N.y, N.y + N.high, 45, V.low - 0.02, 61, 67, W.top];
  for (const [a, b] of as) for (let j = 0; j < ys.length - 1; j++) { const y0 = ys[j], y1 = ys[j + 1], m = (a + b) / 2; if (open(m, (y0 + y1) / 2)) continue; C.of(K.DARK, 1).lay(1, Math.ceil((y1 - y0) / 6), (u, v) => at(a + (b - a) * u, y0 + (y1 - y0) * v)); }
  /* bands of running waves, one to each storey, flush but for a finger: nobody can stand on them and nobody could think so */
  for (const y of [14.6, 21.4, 28.0, 37.6, 44.4, 51.2]) for (const [a, b] of as) { const m = (a + b) / 2; if (open(m, y + 0.45, 0.1)) continue; const n = 14 / TAU; C.of(K.WAVE).lay(1, 1, (u, v) => at(a + (b - a) * u, y + 0.9 * v, 0.05), (u, v) => [1, (a + (b - a) * u) * n, v]); for (const e of [0, 0.9]) C.of(K.PALE).lay(1, 1, (u, v) => at(a + (b - a) * u, y + e + (e ? 0.16 * v : -0.16 * v), 0.07)); }
  /* round each door a frame of the pale marble. The ledge's has an arch of its own (`doorway`) */
  for (const [m, w, lo, hi] of holes) { if (m === PI) continue; const f = 0.42, e = f / W.r, put = (a0, a1, y0, y1) => C.of(K.PALE).lay(Math.max(1, Math.round(Math.abs(a1 - a0) * 7)), 1, (u, v) => at(a0 + (a1 - a0) * u, y0 + (y1 - y0) * v, 0.07)); for (const s of [-1, 1]) put(m + s * w, m + s * (w + e), lo, hi + f); put(m - w, m + w, hi, hi + f); }
}
/* the ledge's doorway: an arch on two jambs, in the curve of the shaft: a pale order, a bead of bronze, the writing that holds the water off, and a pale order outside it */
function doorway(C) {
  const cx = (N.x0 + N.x1) / 2, spr = N.y + 3.5, y0 = N.y, P = (x, y, o) => [x, y, arc(x) - o], order = (kind, r0, r1, o0, o1 = o0, n = 0) => { C.of(kind).lay(22, 1, (u, v) => { const g = u * PI, q = r0 + (r1 - r0) * v; return P(cx - Math.cos(g) * q, spr + Math.sin(g) * q, o0 + (o1 - o0) * v); }, (u, v) => [1, n + u * r0 * 3.4, v]); for (const s of [-1, 1]) C.lay(1, 3, (u, v) => P(cx + s * (r0 + (r1 - r0) * u), y0 + (spr - y0) * v, o0 + (o1 - o0) * u), (u, v) => [1, s * 9 + v * 11, u]); };
  /* the wall between the arch and the square it was cut from; the arch's own thickness, going in */
  C.of(K.DARK, 1).lay(22, 1, (u, v) => { const x = cx - Math.cos(u * PI) * 2.5; return P(x, v ? N.y + N.high + 0.02 : spr + Math.sin(u * PI) * 2.5, 0); });
  order(K.PALE, 2.38, 2.62, 0.06); order(K.PALE, 2.38, 2.38, 0.06, -0.55); order(K.BRONZE, 2.62, 2.7, 0.06, 0.1); order(K.SCRIPT, 2.7, 3.02, 0.05); order(K.BRONZE, 3.02, 3.1, 0.1, 0.06); order(K.PALE, 3.1, 3.3, 0.06); order(K.PALE, 3.3, 3.34, 0.06, 0);
  for (const s of [-1, 1]) { C.of(K.PALE).lay(1, 1, (u, v) => P(cx + s * (2.34 + 1.06 * u), y0 + 0.34 * v, 0.1)); C.lay(1, 1, (u, v) => P(cx + s * (2.34 + 1.06 * u), spr - 0.16 + 0.32 * v, 0.1)); } C.of(K.PALE).lay(12, 1, (u, v) => P(cx - 3.4 + 6.8 * u, y0 - 0.4 + 0.4 * v, 0.07));
}
function run(C, from, to) {
  /* the run: two shoals winding up round the shaft, and the lines of the current they swim in */
  const R = rng('vault:run'), rise = 0.118, pitch = Math.atan2(1, rise * W.r), clear = (a, y, l) => { for (let i = -2; i <= 2; i++) if (open(a + i * l * 0.22 / W.r, y + i * l * 0.32, 0.55)) return false; return true; };
  for (let h = 0; h < 2; h++) {
    const a0 = 1.95 + h * PI, wind = (y) => a0 + (y - 5) * rise; let y = 5.6;
    while (y < 66.4) { const k = clamp((y - 5) / 58, 0, 1), long = 0.62 + 1.35 * k + (R() - 0.5) * 0.24, rows = 2 + (R() < 0.45 ? 1 : 0); for (let i = 0; i < rows; i++) { const off = (i - (rows - 1) / 2) * long * (0.62 + R() * 0.22), a = wind(y) + off / W.r, yy = y - off * 0.55 + (R() - 0.5) * 0.4; if (yy < 5 || yy > 66.6 || !clear(a, yy, long)) continue; const bend = 0.045 + R() * 0.03, lit = 0.85 + R() * 0.3, lean = (R() - 0.5) * 0.42; if (yy < from || yy >= to) continue; salmon(C, (u, v, o) => at(a + u / W.r, v, o), 0, yy, long, pitch + lean, bend, lit); } y += long * (0.92 + R() * 0.25); }
    for (const off of [-1.7, -0.55, 0.6, 1.75]) { const n = 46; let run = null; for (let i = 0; i <= n; i++) { const yy = 4.6 + 62 * i / n, a = wind(yy) + (off + 0.35 * Math.sin(yy * 0.42 + off * 3)) / W.r, ok = !open(a, yy, 0.6) && yy >= from && yy < to + 1.4; if (ok && run) { const [b, y0] = run; for (let q = 0; q < 2; q++) { const s0 = q / 2, s1 = (q + 1) / 2, A = (s, w) => { const g = b + (a - b) * s, z = y0 + (yy - y0) * s; return at(g + w / W.r, z, 0.035); }, w = 0.028 + 0.022 * Math.sin(yy * 0.9 + off); C.of(K.LINE).quad(A(s0, -w), A(s0, w), A(s1, w), A(s1, -w)); } } run = ok ? [a, yy] : null; } }
  }
}
function foot(C, Z) {
  /* its bottom, the dry floor at its foot with the bell on it, and the slope up out of the water */
  const n = 40, sx = W.shelf, dz = Math.sqrt(W.r ** 2 - (sx - W.x) ** 2); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; C.of(K.DARK).tri(at(b, W.low), at(a, W.low), [W.x, W.low, W.z], 0.8); }
  C.of(K.FLOOR).quad([sx, FLOOR, W.z + dz + 0.4], [T.pillars.x0, FLOOR, W.z + dz + 0.4], [T.pillars.x0, FLOOR, W.z - dz - 0.4], [sx, FLOOR, W.z - dz - 0.4]); C.of(K.DARK, 1).quad([sx, W.low, W.z + dz], [sx, W.low, W.z - dz], [sx, FLOOR, W.z - dz], [sx, FLOOR, W.z + dz], 0.6, 0.6, 1, 1);
  const [r0, r1] = W.ramp; for (const [z0, z1] of [[W.z - dz, r0], [r1, W.z + dz]]) C.of(K.PALE).quad([sx + 0.02, FLOOR + 0.02, z0], [sx + 0.02, FLOOR + 0.02, z1], [sx + 0.42, FLOOR + 0.02, z1], [sx + 0.42, FLOOR + 0.02, z0]);
  C.of(K.PALE); for (let i = 0; i < 12; i++) { const x1 = sx - W.run * i / 12, x0 = sx - W.run * (i + 1) / 12, y = FLOOR + (W.toe - FLOOR) * (i + 0.25) / 12; C.box((x0 + x1) / 2, (y + W.low) / 2, (r0 + r1) / 2, (x1 - x0) / 2 + 0.005, (y - W.low) / 2, (r1 - r0) / 2, 0, 0.7); }
  /* the frame of the second bell: two pillars of the pale marble, collared, and a beam of bronze */
  const b = T.bells.find((q) => q.id === 'well'), w = b.r * 1.75, top = b.y + b.hang + b.r * 0.95; for (const e of [-1, 1]) { const z = b.z + e * w; C.of(K.BRONZE).box(b.x, FLOOR + 0.14, z, 0.36, 0.14, 0.32); C.of(K.PALE).turned(b.x, z, FLOOR + 0.28, [[0.25, 0, 0.7], [0.2, 0.1], [0.18, 1.5], [0.2, top - FLOOR - 0.35], [0.3, top - FLOOR - 0.12]], 12); C.of(K.BRONZE).turned(b.x, z, FLOOR + 1.1, [[0.18, 0], [0.23, 0.03], [0.23, 0.13], [0.18, 0.16]], 12); Z.box(b.x, z, 0.3, 0.28, 0, FLOOR - 1, top + 0.4); }
  C.of(K.BRONZE).box(b.x, top + 0.5, b.z, 0.24, 0.24, w + 0.55, 0, 0.8, true); C.of(K.WAVE).quad([b.x - 0.25, top + 0.32, b.z + w + 0.5], [b.x - 0.25, top + 0.32, b.z - w - 0.5], [b.x - 0.25, top + 0.68, b.z - w - 0.5], [b.x - 0.25, top + 0.68, b.z + w + 0.5], 1, 1, 1, 1, [0, 0, 7, 1]).quad([b.x + 0.25, top + 0.32, b.z - w - 0.5], [b.x + 0.25, top + 0.32, b.z + w + 0.5], [b.x + 0.25, top + 0.68, b.z + w + 0.5], [b.x + 0.25, top + 0.68, b.z - w - 0.5], 1, 1, 1, 1, [0, 0, 7, 1]); Z.box(b.x, b.z, 0.3, w + 0.5, 0, top + 0.3, top + 0.75);
  /* its roof: a round of the lake, ringed with bronze */
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b2 = (i + 1) / n * TAU, c = (g, r, y) => [W.x + r * Math.sin(g), y, W.z - r * Math.cos(g)]; C.of(K.TILE).quad(c(a, W.r + 0.9, W.top), c(b2, W.r + 0.9, W.top), c(b2, W.eye, W.top), c(a, W.eye, W.top), 1, 1, 1, 1, [i * 0.8, 0, i * 0.8 + 0.8, 0.9]); C.of(K.BRONZE).quad(c(a, W.eye, W.top - 0.06), c(b2, W.eye, W.top - 0.06), c(b2, W.eye + 0.24, W.top - 0.06), c(a, W.eye + 0.24, W.top - 0.06)).quad(c(a, W.eye, W.top - 0.06), c(b2, W.eye, W.top - 0.06), c(b2, W.eye, W.top + 1), c(a, W.eye, W.top + 1)); }
}
function ledge(C, Z, out) {
  /* the room behind the ledge: small, dry since it was made, and its lamp has never gone out */
  const z0 = W.z + Math.sqrt(W.r ** 2 - 2.5 ** 2) , y0 = N.y, y1 = N.y + N.high, cx = (N.x0 + N.x1) / 2, spr = y0 + 3.5; C.of(K.FLOOR).lay(10, 1, (u, v) => { const x = N.x0 + 5 * u, a = arc(x); return [x, y0, a + (N.z1 - a) * v]; });
  for (const [x, s] of [[N.x0, 1], [N.x1, -1]]) { C.of(K.DARK, 1).quad([x, y0, z0], [x, y0, N.z1], [x, spr, N.z1], [x, spr, z0]); C.of(K.WAVE).quad([x + s * 0.03, spr - 0.55, z0], [x + s * 0.03, spr - 0.55, N.z1], [x + s * 0.03, spr, N.z1], [x + s * 0.03, spr, z0], 1, 1, 1, 1, [0, 0, 10, 1]); }
  C.of(K.TILE).lay(12, 1, (u, v) => { const x = cx - Math.cos(u * PI) * 2.5, a = arc(x); return [x, spr + Math.sin(u * PI) * 2.5, a + (N.z1 - a) * v]; }, (u, v) => [1, u * 7.8, v * (N.z1 - z0)]); C.of(K.DARK, 1).quad([N.x0, y0, N.z1], [N.x1, y0, N.z1], [N.x1, y1, N.z1], [N.x0, y1, N.z1]);
  /* a great shell of nacre on its back wall, over the chest */
  for (let i = 0; i < 13; i++) { const g0 = PI * (0.04 + 0.92 * i / 13), g1 = PI * (0.04 + 0.92 * (i + 1) / 13), g = (g0 + g1) / 2, P = (a, r, o) => [cx - Math.cos(a) * r, y0 + 2.35 + Math.sin(a) * r * 1.12, N.z1 - o]; C.of(K.NACRE).lay(4, 5, (u, v) => { const r = 0.14 + 1.62 * v; return P(g0 + (g1 - g0) * u, r + 0.09 * v * Math.sin(u * PI), 0.04 + (0.05 + 0.16 * v) * Math.sin(u * PI) + 0.12 * Math.sin(v * PI * 0.9)); }, (u, v) => [0.55 + 0.5 * Math.sin(u * PI), -1, v * 1.3]); }
  C.of(K.BRONZE).box(cx, y0 + 2.28, N.z1 - 0.14, 0.42, 0.09, 0.14, 0, 0.8, true);
  /* its sill */
  C.of(K.PALE).lay(10, 1, (u, v) => { const x = N.x0 + 5 * u; return [x, y0 + 0.012, arc(x) + 0.42 * v]; });
  out.lamp([N.x0 + 0.55, y0, N.z1 - 2.6], true, 1.55, 8);
  /* and one hung in its roof just inside the door, so that it is seen from far down to be a room with somebody's light in it */
  { const x = cx, z = arc(cx) + 1.5, y = y1 - 1.75; C.of(K.BRONZE).turned(x, z, y, [[0, -0.12], [0.16, -0.02], [0.2, 0.02]], 12).turned(x, z, y, [[0.2, 0.5], [0.2, 0.55], [0.05, 0.74], [0.025, 0.8], [0.025, 1.75]], 12); C.of(K.WARM).turned(x, z, y, [[0.17, 0.02], [0.24, 0.16], [0.24, 0.36], [0.17, 0.5]], 14); Z.circle(x, z, 0.25, y - 0.15, y1 + 1); lights.push({ x, y: y + 0.2, z, warm: true, power: 15 }); } out.chests.push({ id: 'vault:ledge', x: cx, z: N.z1 - 1.25, yaw: 0, tier: 3, reach: 2, up: 0 });
}
/* the water that stands in the ledge's doorway and comes no further */
function pane() {
  const n = 12, p = [], ix = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) { const a = PI - SOUTH + 2 * SOUTH * i / n, q = at(a, j ? N.y + N.high : N.y, -0.02); p.push(...q); } for (let i = 0; i < n; i++) ix.push(i, i + 1, i + n + 2, i, i + n + 2, i + n + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U }, transparent: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${HEAD}\n${FOG}\nuniform sampler2D noiseTex; uniform float uTide; uniform vec4 uEye; varying vec3 vW; void main(){ if (vW.y > uTide) discard; vec2 q = vec2(vW.x, vW.y); float a = texture2D(noiseTex, q * 0.09 + uTime * vec2(0.006, 0.015)).r, b = texture2D(noiseTex, q * 0.17 - uTime * vec2(0.012, 0.004)).g, c = pow(max(1.0 - abs(a - b) * 1.6, 0.0), 4.0), ed = min(min(vW.x + 16.0, -11.0 - vW.x), min(vW.y - 30.0, 36.0 - vW.y)), rim = exp(-max(ed, 0.0) * 2.2);
      vec3 col = vec3(0.006, 0.026, 0.030) + vec3(0.03, 0.085, 0.08) * c * (0.4 + 0.6 * rim) + vec3(0.10, 0.34, 0.28) * rim * (0.5 + 0.5 * a) + vec3(0.25, 0.4, 0.37) * exp(-max(uTide - vW.y, 0.0) * 6.0); gl_FragColor = vec4(applyFog(col, vW), 0.9); }` }));
  m.name = 'vault:water-held'; m.renderOrder = 3; m.matrixAutoUpdate = false; return m;
}
const inLedge = (x, z) => z > W.z && Math.hypot(x - W.x, z - W.z) > W.r - 0.02 && x >= N.x0 && x <= N.x1 && z <= N.z1;

let bronze = null, held = null, far = [], giant = null;
/* the bell itself, with a band of waves cast round it */
const theBell = () => {
  if (bronze) return bronze; const C = new Carver(), R = 0.62; C.of(K.BRONZE).turned(0, 0, 0, [[1.1 * R, -1.95 * R, 0.8], [1.02 * R, -1.82 * R], [0.84 * R, -1.4 * R], [0.7 * R, -0.85 * R], [0.62 * R, -0.42 * R], [0.42 * R, -0.16 * R], [0.05, -0.08 * R]], 24); C.of(K.WAVE).turned(0, 0, 0, [[0.86 * R + 0.012, -1.42 * R], [0.715 * R + 0.012, -0.9 * R]], 24, 9, 1); C.of(K.BRONZE).turned(0, 0, 0, [[0.02, -2.2 * R], [0.16 * R, -2.05 * R], [0.13 * R, -1.8 * R], [0.05 * R, -1.6 * R], [0.05 * R, -0.3 * R]], 8).box(0, 0.08, 0, 0.09, 0.24, 0.13);
  bronze = C.mesh('bronze:well', true); bronze.matrixAutoUpdate = true; return bronze;
};
function build(k) {
  const Z = k.zone, out = { chests: [], glows: [], spots: [], lamp: null }, L = new Carver(), add = (C, name, where, cast) => { const m = C.mesh(name, cast); k.group.add(m); far.push([m, where]); return m; }; far = []; giant = null;
  /* a standing lamp: a round of glass in a cage of bronze, sealed, on a stem. The cold ones burn under water; the warm are oil, and stand where no water comes */
  out.lamp = ([x, y, z], warm = false, tall = 1.55, power) => { L.of(K.BRONZE).turned(x, z, y, [[0.25, 0, 0.7], [0.25, 0.07], [0.09, 0.16], [0.055, 0.3], [0.055, tall - 0.12], [0.17, tall], [0.17, tall + 0.04]], 10); L.of(warm ? K.WARM : K.LAMP).turned(x, z, y + tall + 0.04, [[0.05, 0], [0.135, 0.07], [0.165, 0.18], [0.135, 0.29], [0.05, 0.36]], 10); L.of(K.BRONZE).turned(x, z, y + tall + 0.38, [[0.17, 0], [0.12, 0.05], [0.03, 0.13], [0.0, 0.2]], 8); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; L.box(x + 0.18 * Math.sin(a), y + tall + 0.21, z + 0.18 * Math.cos(a), 0.012, 0.2, 0.012, a); } Z.circle(x, z, 0.24, y - (y < 58 ? 60 : 1), y + tall + 0.5); lights.push({ x, y: y + tall + 0.22, z, warm, ...(power ? { power } : null) }); };
  { const C = new Carver(); wellWall(C); C.round(W.x, W.z); run(C, 0, 15); foot(C, Z); ledge(C, Z, out); doorway(C); add(C, 'well', (p) => p.z > 60 || p.y > 58); }
  { const C = new Carver(); run(C, 15, 99); add(C, 'run', (p) => (p.z > 74 && p.x < 0) || p.y > 50);   /* what of the run is over the door's head, and seen only from the well, or near it */ }
  { const C = new Carver(); pillarHall(k, C, out); add(C, 'pillars', (p) => p.z > 20 && p.y < 20); }
  { const C = new Carver(), D = new Carver(); gallery(k, C, out); add(C, 'gallery', (p) => p.y > 44 || Math.hypot(p.x - W.x, p.z - W.z) < W.r /* (its doorway is seen from the foot of the shaft, a small black hole in the wall while it was hidden) */); pier(k, D); add(D, 'pier', (p) => p.z < 66 || p.y > 40); }
  add(L, 'nacre-lamps', (p) => p.z > 20 || p.y > 50);
  /* the ledge's own dry air: no water is there for a body, and none is drawn on its floor (the sheet's last two faces) */
  held = pane(); k.group.add(held); { const water = Z.water, top = Z.tide.top, sheet = k.group.getObjectByName('vault:water'); Z.water = (x, z, b, dt) => (inLedge(x, z) ? -1e9 : water(x, z, b, dt)); Z.tide.top = (x, z) => (inLedge(x, z) ? -1e9 : top(x, z)); if (sheet) sheet.userData.all -= 6; }
  lairSolid('vault-pillars'); delete out.lamp; return out;
}
/* each frame: how awake the run is, where the bell's ring has got to, the lamps, and what can be seen from here at all */
let wake = 0, pulse = -1;
function wet(L, was, dt) {
  const up = L > was + 1e-5; wake = damp(wake, up ? 1 : L < was - 1e-5 ? 0.42 : L > 5 ? 0.3 : 0.16, 0.8, dt); NACRE.uWake.value = wake; held.visible = L > N.y;
  if (pulse >= 0) { pulse += dt; const y = 3 + 25 * pulse; NACRE.uPulse.value.set(y, clamp((74 - y) / 10, 0, 1)); if (y > 76) pulse = -1; }
  const c = G.camera.position; for (const [m, where] of far) m.visible = where(c); giant ||= G.scene.getObjectByName('vault:giant'); if (giant) giant.castShadow = c.z < 68 && c.z > -84;   /* the giant's shadow falls in the great hall, and is not seen from in here: sixty thousand triangles drawn twice */
  shine(L, wake, pulse >= 0 ? 3 + 25 * pulse : -99, dt);
}
const foes = [{ id: 'vault:p:0', kind: 'dead', x: -2.6, z: 94.6, y: FLOOR, yaw: -0.9, sinks: true, stay: true }, { id: 'vault:p:1', kind: 'dead', x: -3.6, z: 103.6, y: FLOOR, yaw: -1.3, sinks: true, stay: true }];
const still = (into) => { S.w.tide = { in: into, at: -1e9 }; };
export const WELL = {
  id: 'well', replaces: ['pillars', 'well', 'gallery', 'pier'], build, wet,
  get bells() { return [{ id: 'well', mesh: theBell() }]; },
  strikes: (bell, coming) => { if (coming) pulse = 0; },
  get foes() { return [...foes, ...mimicRows('ironhaven').filter((r) => r.zone === ID).map((r) => ({ ...r, sinks: true }))]; },
  jumps: (kit) => ({
    'ironhaven-vault-pillars': { name: 'The Vault of the Tide: the hall of pillars', what: 'just inside the hall of pillars under the lake, the water out: low, dark and wet, with two of the drowned dead in it and a fallen pillar across the way. The salmon on the walls swim toward the second bell, at the foot of the well', hour: 12, zone: ID, say: 'Find the second bell.', at: [11.3, 74.5, PI], y: FLOOR, setup() { kit.blooded(); still(false); } },
    'ironhaven-vault-rise': { name: 'The Vault of the Tide: the water rises in the well', what: 'in the well with its bell just struck: the water is coming in under you and carries you 58 metres up in the dark. Half way there is a ledge with a lamp and a chest on your south side: swim to it as it passes, and the water goes on without you', hour: 12, zone: ID, say: 'Let it carry you. Watch for the ledge.', at: [-11.6, 105.4, PI / 2], y: FLOOR, setup() { kit.blooded(); still(false); }, open() { ringTide(); pulse = 0; } },
    'ironhaven-vault-gallery': { name: 'The Vault of the Tide: the high gallery', what: 'at the top of the well, on the steps out of the water. Two of the dead keep the gallery, and past them is a gate to lift the bar of and the stair to the high bridge', hour: 12, zone: ID, say: 'The bridge is past the gallery.', at: [-13.5, 95.6, 0], y: 58.8, setup() { kit.blooded(); still(true); } },
  }),
};
