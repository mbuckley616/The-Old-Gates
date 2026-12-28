/* global THREE */
/* The Wind gate's hall, as it is cut (Session 3831). Michael, 27 Dec 2026: "The Wind Gate should be updated to look more ornate /
   interesting on the inside ... It should look VERY ornate, but also oddly alien / otherworldly with the glowing 'code' script."

   world/oldgate.js builds the hall: its rock, its floors, what is solid, who is in it. This is everything it is cut into, and it is raised the
   first time anybody goes in (`raise` there), so a start neither waits for this file nor draws it. One thought runs through all of it: AIR GOING
   ROUND SOMETHING. The lines on the floor are the true lines of a wind that comes in under the ledge and goes to the hall's end, parting
   round the foot of every pier; the ribs go up the walls, split and split again, and over the vault, parting round the three openings in it as
   the lines below part round the piers. And what the air holds up does not fall: rings of blocks that do not touch, a tower hung by nothing
   from the vault, spires with a clean gap in them.
     world/gatecut.js     the stone, the moulding and the writing
   What hangs in the open and could be flown into is solid as it is drawn (`hung`): the rings turn about their own middles, so what
   is solid stands still. Nothing else here is solid, nor stands further off a face than the hall's own solids do. */
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { glowMesher, glowMesh } from './glow.js';
import { CARVED, CELLS, OLDGATE, gateRoom, ornateWith } from './oldgate.js';
import { CODE_U, CUT, FLOW, SKY, Code, bead, rod, sweep, windStone } from './gatecut.js';

import { Wake } from './gateawake.js';   /* the hall's answer to its ring: its hung rings swing into line, once, and turn together after */
import { raiseEnds } from './gatepass.js';   /* the passage in, the keeper's ground and the hidden room */
const TAU = Math.PI * 2, FL = OLDGATE.floor, TOP = OLDGATE.top, CX = 52, ZS = -56, ZN = -196, V1 = 12, V3 = 26;
const PALE = 0x92938f, BONE = 0xa9a69c, MID = 0x7c7d80, DEEP = 0x474a52, WALL = 0x66686e;
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, frac = (v) => v - Math.floor(v), roll = (n) => frac(Math.sin(n * 127.1 + 3.7) * 43758.5453);
/* the vault: how high it is over a place. It springs from the walls' heads and is 17 m higher along its middle (a body is held under `TOP`, as ever) */
const vault = (x) => TOP + 17 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / CX), 2.6)), 0.7);
/* a face to work on: u along it, y up, d out of it */
const faceOf = (axis, at, out) => { const f = axis === 'z' ? (u, y, d = 0) => [u, y, at + out * d] : (u, y, d = 0) => [at + out * d, y, u]; f.n = axis === 'z' ? [0, 0, out] : [out, 0, 0]; return f; };
const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/* the lines of a wind over the plan: `base(x, z)` is the way it would go, and `round` what it parts about, [x, z, r] */
function stream(x, z, base, round, step, keep, most = 200) {
  const v = (px, pz) => { let [a, b] = base(px, pz); const A = a, B = b; for (const [cx, cz, r] of round) { const dx = px - cx, dz = pz - cz, d2 = Math.max(dx * dx + dz * dz, r * r * 0.9), k = r * r / d2, q = 2 * (A * dx + B * dz) / d2; a += k * (A - q * dx); b += k * (B - q * dz); } const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  const P = []; for (let i = 0; i < most; i++) { if (!keep(x, z)) { if (P.length) break; } else P.push([x, z]); const [a, b] = v(x, z), [c, d] = v(x + a * step / 2, z + b * step / 2); x += c * step; z += d * step; if (Math.abs(x) > 60 || z > ZS + 70 || z < ZN - 70) break; }
  return P;
}

/* a blind arch: how wide it is a share h of the way up its head. Three heads: a round one, a point, and one that turns outward again before it closes */
const HEADS = [(h) => Math.pow(Math.max(0, 1 - h * h), 0.42), (h) => Math.pow(Math.max(0, 1 - h), 0.62) * (1 + 0.35 * h * (1 - h)), (h) => (h < 0.62 ? Math.sqrt(Math.max(0, 1 - Math.pow(h / 0.74, 2) * 0.86)) : 0.627 * Math.pow(Math.max(0, (1 - h) / 0.38), 1.7) + 0.0)];
/* the arch itself, and what is cut in it: `F(u, y)` its face, `w` half its width, b its foot, sp where its head springs, y its top.
   how 0: bars that split and split again; 1: wheels of blocks that do not touch, one within another, over a harp; 2: a harp, whose strings gather; 3: left bare for the writing */
function blind(M, F, n, w, b, sp, y, head, how, tone, bold = 1) {
  const H = HEADS[head], hx = (q) => (q <= sp ? w : w * H((q - sp) / (y - sp))), N = 6, o = { tone: () => tone }, A = [F(-w, b), ...path(N, (t) => F(-hx(lerp(sp, y, Math.sin(t * Math.PI / 2))), lerp(sp, y, Math.sin(t * Math.PI / 2)))), ...path(N, (t) => F(hx(lerp(sp, y, Math.cos(t * Math.PI / 2))), lerp(sp, y, Math.cos(t * Math.PI / 2)))).slice(1), F(w, b)];
  sweep(M, A, n, [[-0.2, 0, 0.4], [-0.19, 0.2], [-0.08, 0.27], [0.0, 0.12, 0.4], [0.08, 0.17], [0.15, 0.13], [0.17, 0, 0.4]].map(([p, q, k]) => [p * bold, q, k]), PALE, o);
  const bar = [[-0.07, 0, 0.4], [-0.03, 0.13], [0.03, 0.13], [0.07, 0, 0.4]].map(([p, q, k]) => [p * bold, q, k]), line = (P) => { if (P.length > 1) sweep(M, P, n, bar, PALE, o); }, clip = (m, f) => { let run = []; for (let i = 0; i <= m; i++) { const [u, q] = f(i / m); if (Math.abs(u) < hx(q) && q >= b && q <= y) run.push(F(u, q)); else { line(run); run = []; } } line(run); };
  const ring = (cy, r, k, p) => { for (let i = 0; i < k; i++) { const a0 = (i + 0.09) / k * TAU + p, a1 = (i + 0.91) / k * TAU + p; sweep(M, path(3, (t) => { const a = lerp(a0, a1, t); return F(Math.cos(a) * r, cy + Math.sin(a) * r); }), n, [[-0.1, 0, 0.4], [-0.085, 0.15], [0.085, 0.15], [0.1, 0, 0.4]].map(([c, d, e]) => [c * bold, d, e]), BONE, { ...o, ends: true }); } };
  const harp = (y0, y1, k, tight) => { for (let i = 0; i < k; i++) { const u = ((i + 0.5) / k * 2 - 1) * w * 0.86; clip(12, (t) => [u * lerp(1, tight, sm(0.25, 1, t)), lerp(y0, y1, t)]); } };
  if (how === 0) { const g = w * 2 / 3, s0 = lerp(b, sp, 0.52), L = g * 1.7; for (const m of [-1, 1]) line([F(m * g / 2, b), F(m * g / 2, s0)]); for (const m of [-1.5, -0.5, 0.5, 1.5]) for (const d of [-1, 1]) clip(18, (t) => { const q = lerp(s0, y, t), v = (q - s0) / L, k = Math.floor(v), f = v - k, e = f - Math.sin(f * TAU) / TAU; return [m * g + d * g / 2 * (k % 2 ? 1 - e : e), q]; }); }
  else if (how === 1) { const r = Math.min(w * 0.72, (y - b) * 0.24), cy = sp + (y - sp) * 0.1 - r * 0.2; ring(cy, r, 7, 0.2); ring(cy, r * 0.62, 5, 0.9); ring(cy, r * 0.26, 3, 0); line(path(3, (t) => F(lerp(-w, w, t), cy - r - 0.35))); harp(b, cy - r - 0.35, 5, 1); }
  else if (how === 2) harp(b, y, 7, 0.06);
}

/* a corner in 20 bytes and not 44: which way it looks and its colour in a byte each */
function pack(g) {
  for (const [k, T, m] of [['normal', Int8Array, 127], ['color', Uint8Array, 255], ['aSurf', Int8Array, 0]]) { const a = g.attributes[k], s = a.array, w = k === 'aSurf' ? 2 : 4, n = a.count, q = new T(n * w), f = a.itemSize; for (let i = 0; i < n; i++) for (let j = 0; j < f; j++) { const v = s[i * f + j]; q[i * w + j] = m ? Math.round(Math.max(-1, Math.min(1, v)) * m) : v < 0 ? -1 : v; } g.setAttribute(k, new THREE.BufferAttribute(q, w, m > 0)); }
}

const BAY = -109.75, HALF = 4.9;   /* the bay the arcade goes up and over in: its middle, and half its width */
const COST = {};
function raise(group, hall) {
  const t0 = performance.now(), Z = Zones.gate, M = new Mesher(3831), W = glowMesher(3832), C = new Code(); M.at(0, 0, 0);
  const mark = (id) => { COST[id] = [Math.round(M._at / 33), Math.round(performance.now() - t0)]; };
  hall.material = windStone(); { const r = group.getObjectByName('gate:wind-rings'); if (r) r.material = windStone(); }

  // ---- the ribs up the walls: a cluster of shafts to 24 m over the ledge, and there it splits, and splits again
  const RIB = [[-1.5, 0, 0.5], [-1.5, 0.5], [-1.2, 0.55], [-1.12, 0.36, 0.45], [-0.98, 0.36, 0.45], [-0.9, 0.95], [-0.72, 1.05], [-0.62, 0.8, 0.5], [-0.56, 0.8, 0.5], [-0.5, 1.55], [0.5, 1.55], [0.56, 0.8, 0.5], [0.62, 0.8, 0.5], [0.72, 1.05], [0.9, 0.95], [0.98, 0.36, 0.45], [1.12, 0.36, 0.45], [1.2, 0.55], [1.5, 0.5], [1.5, 0, 0.5]];
  const LIMB = [[-1, 0, 0.45], [-0.8, 0.75, 0.8], [-0.42, 0.85], [-0.3, 1.5], [0.3, 1.5], [0.42, 0.85], [0.8, 0.75, 0.8], [1, 0, 0.45]];
  const shade = (y) => 0.62 + 0.38 * sm(FL, FL + 40, y);
  for (const [x, z, axis, s] of CARVED.ribs) {
    const F0 = faceOf(axis, axis === 'x' ? x : z, s), at0 = axis === 'x' ? z : x, F = (u, y, d) => F0(at0 + u, y, d);
    sweep(M, path(9, (t) => F(0, lerp(FL + 2, 25, t), 0)), F0.n, RIB, PALE, { tone: (t) => shade(lerp(FL, 25, t)) });
    M.ink(PALE, CUT, 0.06); const boxed = (y0, y1, hu, d) => { const p = F(0, (y0 + y1) / 2, d / 2); M.box(p[0], p[1], p[2], axis === 'x' ? d / 2 : hu, (y1 - y0) / 2, axis === 'x' ? hu : d / 2, 0, 0.75); };
    boxed(FL, FL + 1.5, 1.62, 1.7); boxed(FL + 1.5, FL + 1.9, 1.5, 1.6); for (const y of [-20, 2, 24.6]) { boxed(y, y + 0.32, 1.56, 1.62); boxed(y + 0.42, y + 0.6, 1.5, 1.58); }
    C.list((q, w) => F(-w * s * (axis === 'x' ? 1 : -1) * 0.4, 23.5 - q, 1.57), 0, 23.5 - FL - 4, 0.4, 0.3, 0.75, { step: 80 });
    for (const e of [-1, 1]) for (const [far, from] of [[1, 25], [0.48, 38]]) if (axis !== 'x' || Math.abs(z + e * 6.25 - BAY) > 1) sweep(M, path(16, (t) => { const y = lerp(from, TOP + 0.6, t); return F(e * (far === 1 ? 2.45 * sm(24, 47, y) + 2.6 * sm(44, 62, y) : 2.5 * sm(37, 62, y)), y, 0); }), F0.n, LIMB, PALE, { k: (t) => lerp(far === 1 ? 0.5 : 0.36, 0.26, t) });
    sweep(M, path(10, (t) => F(0, lerp(25, TOP + 0.6, t), 0)), F0.n, LIMB, PALE, { k: (t) => lerp(0.62, 0.28, t) });
  }
  mark('ribs');

  // ---- the vault over them: its shell, and two sets of ribs that cross, each going round the openings
  { const R = OLDGATE.shafts.map(([x, z, r]) => [x, z, r + 2.2]), inside = (x, z) => Math.abs(x) <= CX && z <= ZS && z >= ZN && !OLDGATE.shafts.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.5);
    const nx = 52, nz = 70, V = [], N = (x) => { const e = 0.2, g = (vault(Math.min(CX, x + e)) - vault(Math.max(-CX, x - e))) / (2 * e), l = Math.hypot(g, 1); return [g / l, -1 / l, 0]; }, col = new THREE.Color(WALL);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = -CX + i / nx * 2 * CX, z = ZS + (ZN - ZS) * j / nz, cut = false; for (const [a, b, r] of OLDGATE.shafts) { const d = Math.hypot(x - a, z - b), q = r + 0.4; if (d < q + 0.9) { cut = d < q; const k = q / Math.max(d, 0.01); x = a + (x - a) * k; z = b + (z - b) * k; } } V.push([x, vault(x), z, cut]); }
    const put = (p) => { const n = N(p[0]), k = 0.55 + 0.25 * sm(TOP, TOP + 14, p[1]); M.corner(p[0], p[1], p[2], n[0], n[1], n[2], col.r * k, col.g * k, col.b * k, SURF.stone, 0); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = V[j * (nx + 1) + i], b = V[j * (nx + 1) + i + 1], c = V[(j + 1) * (nx + 1) + i + 1], d = V[(j + 1) * (nx + 1) + i]; if (a[3] && b[3] && c[3] && d[3]) continue; for (const p of [a, c, b, a, d, c]) put(p); }
    for (const [z, o] of [[ZS, -1], [ZN, 1]]) { M.ink(WALL, SURF.stone, 0.05); for (let i = 0; i < 26; i++) { const x0 = -CX + i * 4, x1 = x0 + 4, q = [[x0, TOP, z], [x1, TOP, z], [x1, vault(x1), z], [x0, vault(x0), z]]; if (o > 0) M.quad(...q, 0.6, 0.6, 0.6, 0.6); else M.quad(q[1], q[0], q[3], q[2], 0.6, 0.6, 0.6, 0.6); } }
    const up = (P) => (i) => { const n = N(P[i][0]); return n; };
    for (const e of [-1, 1]) for (let q = 0; q < 52; q++) { const z0 = ZS + 58 - q * 5 - (e < 0 ? 0 : 0), P = stream(-CX, z0, () => [1, e * 0.56], R, 2.4, inside, 90).map(([x, z]) => [x, vault(x) + 0.05, z]); const main = q % 3 === 0; let run = []; const runs = [run]; for (const p of P) if (Math.abs(p[2] - BAY) < HALF + 0.6) { if (run.length) runs.push(run = []); } else run.push(p); for (const P of runs) if (P.length > 3) { sweep(M, P, up(P), LIMB, main ? BONE : PALE, { k: main ? 0.46 : 0.24 });
      if (main) { const S = P.map((p, i) => i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]) : 0); let s = 0; const L = S.map((d) => (s += d)); C.run((d, w) => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = Math.min(1, (d - L[i - 1]) / Math.max(0.01, L[i] - L[i - 1])), a = P[i - 1], b = P[i], ln = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [lerp(a[0], b[0], t) - (b[2] - a[2]) / ln * w * 0.14, lerp(a[1], b[1], t) - 0.72, lerp(a[2], b[2], t) + (b[0] - a[0]) / ln * w * 0.14]; }, 0, s, 0.14, 0.28, 0.9, { step: 2.4 }); } } }
    mark('vault'); }

  // ---- the openings: a shaft up through the rock over each, the sky at its head, rings turning in it, and a stair of blocks round it that is for nobody's legs
  const RINGS = [];
  OLDGATE.shafts.forEach(([x, z, r], k) => {
    const y0 = vault(x) - 1.6, H = 30, n = 36, P = (a, q, y) => [x + Math.cos(a) * q, y, z + Math.sin(a) * q], col = new THREE.Color(PALE);
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i / n * TAU, b = (i + 1) / n * TAU, h0 = y0 + H * j / 6, h1 = y0 + H * (j + 1) / 6, c = (t, q, y) => { const p = P(t, q, y), l = 0.6 + 0.9 * (y - y0) / H; M.corner(p[0], p[1], p[2], -Math.cos(t), 0, -Math.sin(t), col.r * l, col.g * l, col.b * l, SURF.stone, 0); }; c(a, r, h0); c(b, r, h1); c(b, r, h0); c(a, r, h0); c(a, r, h1); c(b, r, h1); }
    M.ink(0xffffff, SKY, 0); for (let i = 0; i < n; i++) M.tri(P(i / n * TAU, r, y0 + H), [x, y0 + H, z], P((i + 1) / n * TAU, r, y0 + H));
    for (const [q, y, w] of [[r + 0.5, y0 + 0.2, 1.1], [r + 1.9, y0 + 0.75, 0.5]]) sweep(M, path(48, (t) => P(t * TAU, q, y)).slice(0, 48), [0, -1, 0], [[-w, -0.6, 0.6], [-w, 0.2], [-w * 0.6, 0.35], [-w * 0.5, 0.15, 0.6], [w * 0.5, 0.15, 0.6], [w * 0.6, 0.35], [w, 0.2], [w, -0.6, 0.6]], BONE, { loop: true });
    C.run((s, w) => P(s / (r + 0.5), r + 0.5 + w * 0.48, y0 + 0.0), 0, TAU * (r + 0.5), 0.48, 0.48, 1.2, { step: 1 });
    for (let i = 0; i < 41; i++) { const a = i * 0.262 + k * 2, y = y0 + 1.6 + i * 0.66, q = r - 0.55; M.ink(BONE, CUT, 0.1).box(x + Math.cos(a) * q, y, z + Math.sin(a) * q, 0.55, 0.13, 0.42, -a, 0.6); }
    for (let i = 0; i < 3; i++) { const b = i / 3 * TAU + k; C.run((s, w) => { const a = b + s * 0.075, y = y0 + 1 + s * 0.8; return P(a, r - 0.05, y + w * 0.34); }, 0, 34, 0.34, 0.34, 1, { step: 0.9 }); }
    for (let i = 0; i < 3; i++) RINGS.push({ x, y: y0 + 7 + i * 7, z, R: r * [0.78, 0.6, 0.42][i], n: [17, 13, 11][i], w: 0.5, h: 0.5, tilt: [0.35, 0.8, 1.2][i], lean: i * 2 + k, turn: [0.11, -0.17, 0.24][i], high: true });
  });
  mark('openings');

  // ---- the windows of the two long walls: sky, and a screen of cut stone before it whose bars split as the ribs do
  { const hw0 = 3.3, y0 = 30, ys = 47, yt = 58.5, RR = (hw0 * hw0 + (yt - ys) ** 2) / (2 * hw0), half = (y) => (y <= ys ? hw0 : Math.max(0, Math.sqrt(Math.max(0, RR * RR - (y - ys) ** 2)) - (RR - hw0)));
    const BAR = [[-1, 0, 0.35], [-0.75, 0.8, 0.8], [0, 1.25], [0.75, 0.8, 0.8], [1, 0, 0.35]];
    for (const e of [-1, 1]) for (let b = 0; b < 10; b++) { const zc = -72.25 - b * 12.5, F0 = faceOf('x', e * CX, -e), F = (u, y, d) => F0(zc + u, y, d); if (b === 9 || Math.abs(zc - BAY) < 1) continue;
      M.ink(0xffffff, SKY, 0); for (let j = 0; j < 14; j++) { const a = lerp(y0, yt, j / 14), c = lerp(y0, yt, (j + 1) / 14), q = [F(-half(a), a, 0.05), F(half(a), a, 0.05), F(half(c), c, 0.05), F(-half(c), c, 0.05)]; if (e < 0) M.quad(q[1], q[0], q[3], q[2]); else M.quad(q[0], q[1], q[2], q[3]); }
      const edge = (o) => [...path(6, (t) => F(-half(y0) - o, lerp(y0 - 0.2, ys, t), 0)), ...path(12, (t) => { const y = lerp(ys, yt, t); return F(-half(y) - o * (1 - 0.0 * t), y + o * t * 1.6, 0); }).slice(1)], other = (P) => P.map((p) => [p[0], p[1], 2 * zc - p[2]]);
      for (const [o, k] of [[0.12, 0.3], [0.62, 0.2]]) { const A = edge(o); sweep(M, [...A, ...other(A).reverse().slice(1)], F0.n, BAR, BONE, { k }); }
      /* the bars lean, every one in both walls the same way, further the higher they go: as if a wind had set in the stone */
      const reach = 1.32, bars = [-1.98, -0.66, 0.66, 1.98, 3.3, 4.62, 5.94, 7.26, 8.58], blown = (y) => -0.0092 * (y - y0) ** 2, clip = (P) => { let run = []; const done = () => { if (run.length > 1) sweep(M, run, F0.n, BAR, PALE, { k: [0.12, 0.25] }); run = []; }; for (const [u, y] of P) if (Math.abs(u) < half(y) + 0.02) run.push(F(u, y, 0.05)); else done(); done(); };
      for (const m of bars) clip(path(14, (t) => { const y = lerp(y0, ys - 3, t); return [m + blown(y), y]; }));
      for (const m of [-3.3, ...bars, 9.9]) for (const d of [-1, 1]) clip(path(40, (t) => { const y = lerp(ys - 3, yt, t), q = (y - ys + 3) / 3.6, st = Math.floor(q), f = q - st, w = f - Math.sin(f * TAU) / TAU; return [m + blown(y) + d * reach * 0.5 * (st % 2 ? 1 - w : w), y]; }));
      clip(path(10, (t) => [lerp(-hw0, hw0, t), 37.4]));
      M.ink(BONE, CUT, 0.05); { const p = F(0, y0 - 0.35, 0.35); M.box(p[0], p[1], p[2], 0.4, 0.22, hw0 + 0.7, 0, 0.7); }
      if (b % 3 === 1) C.list((s, w) => F(-e * w * 2.5, y0 - 2 - s, 0.06), 0, 22, 2.5, 0.65, 0.8, { step: 30 }); }
    mark('windows'); }

  // ---- a tier of a tower: shafts at its corners, blind lancets, courses, and the writing down its faces. `r` its half width, turned by `yaw`
  const tier = (x, z, yaw, r, y0, y1, o = {}) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, y) => [x + a * c + b * s, y, z - a * s + b * c], rc = r - 0.32; Z.box(x, z, r + 0.06, r + 0.06, yaw, y0, y1); /* (solid to its corners) */ M.ink(o.hex || MID, SURF.stone, 0.06).box(x, (y0 + y1) / 2, z, rc, (y1 - y0) / 2, rc, yaw, 0.7);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { sweep(M, path(2, (t) => at(a * (r - 0.3), b * (r - 0.3), lerp(y0, y1, t))), [c, 0, -s], rod(0.3, 7), BONE, { closed: true, round: true }); for (const [p, q] of [[0.78, 0.12], [0.12, 0.78]]) sweep(M, path(2, (t) => at(a * (r - p), b * (r - q), lerp(y0, y1, t))), [c, 0, -s], rod(0.13, 5), PALE, { closed: true, round: true }); }
    const n = Math.max(1, Math.round((y1 - y0) / 8.5)), H = (y1 - y0) / n; M.ink(BONE, CUT, 0.05); for (let i = 0; i <= n; i++) { const y = Math.min(y1 - 0.2, Math.max(y0 + 0.2, y0 + H * i)); M.box(x, y, z, r + 0.05, 0.13, r + 0.05, yaw, 0.7).box(x, y + 0.26, z, r - 0.04, 0.07, r - 0.04, yaw, 0.8); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), F = (u, y, d) => at(ca * (rc + d) - sa * u, sa * (rc + d) + ca * u, y), nn = at(ca, sa, 0), nv = [nn[0] - x, 0, nn[2] - z], w = r - 1.0; if (o.quiet && (k & 1) === (o.quiet & 1)) continue; if (w < 0.35) { C.list((q, e) => F(-e * 0.4, y1 - 0.7 - q, 0.03), 0, y1 - y0 - 1.2, 0.4, 0.34, 1, { step: 60 }); continue; }
      for (let i = 0; i < n; i++) { const b0 = y0 + H * i + 0.5, b1 = b0 + H - 1.1, sp = b1 - w * 1.5; if (sp < b0 + 0.5) continue; const say = (i + k) % 3 === 0 || o.all; blind(M, (u, y) => F(u, y, 0), nv, w, b0, sp, b1, (i + k) % 3, say ? 3 : [0, 2, 1][(i * 2 + k) % 3], 1, 0.75);
        if (say) C.list((q, e) => F(-e * (w - 0.2), sp - 0.1 - q, 0.03), 0, sp - b0 - 0.2, w - 0.2, w > 1.4 ? 0.42 : 0.34, 1, { step: 60 }); } }
  };
  /* an open crown: the ribs of a point that has no stone in it, with the light it is there to hold */
  const crown = (x, z, r, y, h, yaw) => { for (let k = 0; k < 7; k++) { const a = yaw + k / 7 * TAU; sweep(M, path(8, (t) => { const q = r * Math.cos(t * Math.PI / 2) ** 0.7, b = a + t * 0.9; return [x + Math.cos(b) * q, y + h * t, z + Math.sin(b) * q]; }), [Math.cos(a), 0, Math.sin(a)], rod(0.13, 5), BONE, { closed: true, round: true, k: (t) => 1.2 - 0.8 * t }); } W.glow(1.1).drum(x, y + h * 0.3, z, 0.02, 0.24, 0.4, 6, false).drum(x, y + h * 0.3 + 0.4, z, 0.24, 0.02, 0.4, 6, false); };
  for (const [i, [x, z, h]] of CARVED.spires.entries()) {
    const y1 = FL + (h - FL) * 0.45, y2 = FL + (h - FL) * 0.8, gap = 1.1, g1 = lerp(FL, y1, 0.62 + 0.1 * (i % 3)), g2 = lerp(y1, y2, 0.55);
    M.ink(BONE, CUT, 0.06).box(x, FL + 0.5, z, 3.75, 0.5, 3.75, 0.3, 0.7).box(x, FL + 1.25, z, 3.55, 0.25, 3.55, 0.3, 0.8);
    tier(x, z, 0.3, 3.4, FL + 1.5, g1, { quiet: 2 + i % 2 }); tier(x, z, 0.3, 3.4, g1 + gap, y1, { quiet: 2 + i % 2 }); tier(x, z, 0.3, 2.5, y1, g2, { quiet: 2 + i % 2 }); tier(x, z, 0.3, 2.5, g2 + gap, y2, { quiet: 2 + i % 2 }); tier(x, z, 0.3, 1.5, y2, h); crown(x, z, 1.35, h, 6.4, 0.3);
    for (const g of [g1, g2]) { const r = g === g1 ? 2.9 : 2; W.glow(0.5).box(x, g + 0.03, z, r, 0.02, r, 0.3, 1).box(x, g + gap - 0.03, z, r, 0.02, r, 0.3, 1); }   /* (the gap is lit from both its faces) */
    for (let k = 0; k < 4; k++) { const a = 0.3 + Math.PI / 4 + k * Math.PI / 2, bx = x + Math.sin(a) * 4.7, bz = z + Math.cos(a) * 4.7; tier(bx, bz, 0.3, 0.7, FL, y1 - 4); crown(bx, bz, 0.6, y1 - 4, 2.6, 0.3); }
  }
  { const s = CARVED.core, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2; tier(cx, cz, 0, 4, V1, 43.2, { all: true }); M.ink(BONE, CUT, 0.05).box(cx, 43.6, cz, 4, 0.4, 4, 0, 0.7); tier(cx, cz, 0, 2.6, 44, 60); crown(cx, cz, 2.3, 60, 8, 0); Z.circle(cx, cz, 2.3, 60, 67); }
  mark('spires');
  // ---- the slender ones: three strands that go up round each other and never touch
  for (const [i, [x, z, h]] of CARVED.thin.entries()) { Z.circle(x, z, 1, h, h + 2);
    M.ink(BONE, CUT, 0.06).drum(x, FL, z, 1.75, 1.75, 0.5, 14, true).drum(x, FL + 0.5, z, 1.55, 1.3, 0.5, 14, true).drum(x, FL + 1, z, 1.35, 1.35, 0.2, 14, true);
    const e = i % 2 ? 1 : -1; for (let k = 0; k < 3; k++) sweep(M, path(72, (t) => { const a = k / 3 * TAU + e * t * TAU * 5.5, q = lerp(0.72, 0.34, t); return [x + Math.cos(a) * q, lerp(FL + 1, h + 2, t), z + Math.sin(a) * q]; }), [1, 0, 0], rod(0.44, 7), k ? PALE : BONE, { closed: true, round: true, k: (t) => (t > 0.94 ? (1 - t) / 0.06 : 1) * lerp(1, 0.5, t) + 0.02, tone: (t) => 0.6 + 0.4 * Math.min(1, t * 2.5) });
    for (const y of [-34, -20, -6, 8, 22, 36, 48]) sweep(M, path(14, (t) => [x + Math.cos(t * TAU) * lerp(1.2, 0.8, (y + 46) / 100), y, z + Math.sin(t * TAU) * lerp(1.2, 0.8, (y + 46) / 100)]).slice(0, 14), [0, 1, 0], rod(0.09, 5), BONE, { loop: true, closed: true, round: true });
  }
  mark('pillars');

  // ---- the piers of the bridges
  for (const [x, z, hx, hz, y1] of CARVED.piers) {
    const yb = FL + (y1 - FL) * 0.62; M.ink(MID, SURF.stone, 0.06).box(x, (FL + y1) / 2, z, hx - 0.12, (y1 - FL) / 2, hz - 0.12, 0, 0.7);
    M.ink(BONE, CUT, 0.06); for (const [y, h, o] of [[FL + 0.6, 0.6, 0.9], [FL + 1.4, 0.2, 0.82], [FL + 1.75, 0.15, 0.9], [FL + 2.15, 0.25, 0.75], [y1 - 0.2, 0.2, 0.5], [y1 - 0.6, 0.2, 0.36], [y1 - 1, 0.2, 0.22]]) M.box(x, y, z, hx + o, h, hz + o, 0, 0.75);
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [p, q, r, top] of [[0.12, 0.12, 0.42, y1 - 1], [0.62, 0.0, 0.24, yb], [0, 0.62, 0.24, yb], [0.72, 0.72, 0.2, yb - 4]]) { const px = x + a * (hx + p - 0.1), pz = z + b * (hz + q - 0.1); sweep(M, path(3, (t) => [px, lerp(FL + 2.3, top, t), pz]), [1, 0, 0], rod(r, 7), r > 0.3 ? BONE : PALE, { closed: true, round: true, tone: (t) => 0.7 + 0.3 * t }); if (top < y1 - 2) M.ink(BONE, CUT, 0.05).drum(px, top, pz, r + 0.06, 0.02, 1.5, 7, false); }
    for (const [axis, at, o, c, w] of [['x', x + hx, 1, z, hz], ['x', x - hx, -1, z, hz], ['z', z + hz, 1, x, hx], ['z', z - hz, -1, x, hx]]) { const F0 = faceOf(axis, at, o), F = (u, y, d) => F0(c + u, y, d - 0.12), e = (axis === 'x' ? -o : o), wl = w - 0.75; if (wl < 0.3) continue;
      const n = Math.max(1, Math.round((y1 - FL - 5) / 13)), H = (y1 - FL - 5) / n;
      for (let i = 0; i < n; i++) { const b0 = FL + 3 + H * i, b1 = b0 + H - 0.7, sp = b1 - Math.min(3.4, wl * 1.7); for (const [k, r] of [[1, 0.15], [0.86, 0.08]]) { const A = [F(-wl * k, b0, 0), F(-wl * k, sp, 0), ...path(7, (t) => F(-wl * k * Math.cos(t * Math.PI / 2) ** 0.8, sp + (b1 - sp - (1 - k) * 2) * Math.sin(t * Math.PI / 2), 0)).slice(1)], B = [...path(7, (t) => F(wl * k * Math.sin(t * Math.PI / 2) ** 0.8, sp + (b1 - sp - (1 - k) * 2) * Math.cos(t * Math.PI / 2), 0)).slice(1), F(wl * k, b0, 0)]; sweep(M, [...A, ...B], F0.n, bead(r, 0.24, 4), BONE); }
        C.list((s, q) => F(e * q * wl * 0.74, sp - 0.2 - s, 0.03), 0, sp - b0 - 0.4, wl * 0.74, wl > 1.5 ? 0.62 : 0.4, 1.1, { step: 60 }); } }
  }
  mark('piers');

  // ---- the great viaduct's arches: a moulding round each, a volute in each spandrel
  const volute = (F, n, u, y, R, dir, turns = 2.1, a0 = 0) => sweep(M, path(Math.round(18 * turns), (t) => { const a = a0 + dir * t * turns * TAU, q = R * Math.pow(1 - t * 0.93, 1.15); return F(u + Math.cos(a) * q, y + Math.sin(a) * q, 0); }), n, bead(0.16 * R, 0.2, 4), BONE, { k: (t) => [lerp(1, 0.3, t), 1] });
  for (const [a, b] of CARVED.arches) for (const [z, o] of [[-107, -1], [-99, 1]]) { const yu = V1 - 1.4, sp = b - a, ys = yu - 0.55 - sp * 0.866, F0 = faceOf('z', z, o), F = (u, y, d) => F0(u, y, d + (0.0)), R = sp + 0.42, mid = Math.acos(sp / 2 / R), side = (c, s) => path(12, (t) => F(c + s * Math.cos(t * mid) * R, ys + Math.sin(t * mid) * R, -0.02));
    for (const [c, s] of [[b, -1], [a, 1]]) for (let i = 0; i < 12; i += 2) { const p = side(c, s)[i], q = side(c, s)[i + 2]; Z.box((p[0] + q[0]) / 2, z + o * 0.1, Math.abs(p[0] - q[0]) / 2 + 0.4, 0.3, 0, Math.min(p[1], q[1]) - 0.2, Math.max(p[1], q[1]) + 0.3); }   /* (solid along its curve) */
    const A = side(b, -1), B = side(a, 1).reverse(); sweep(M, [...A, ...B.slice(1)], F0.n, [[-0.42, 0, 0.4], [-0.4, 0.16], [-0.22, 0.2], [-0.16, 0.06, 0.4], [0.02, 0.06, 0.4], [0.1, 0.26], [0.34, 0.26], [0.42, 0, 0.4]], BONE);
    for (const e of [-1, 1]) volute((u, y) => F(u, y, -0.24), F0.n, (a + b) / 2 + e * sp * 0.4, yu - 1.5, Math.min(1.2, sp * 0.11), e, 2.1, Math.PI / 2 + (e > 0 ? 0 : 0)); }
  for (const [z, o] of [[-107, -1], [-99, 1]]) C.run((s, w) => [-20 + (o > 0 ? s : 58 - s), V1 - 0.7 + w * 0.42, z + o * 0.03], 0, 58, 0.42, 0.42, 1.1, { step: 6 });

  // ---- the flanks of what stands in the hall: arches down them, tier under tier, and the writing in every third
  { const flat = (axis, at, o, u0, u1, y) => [axis, at, o, u0, u1, y, y], BOX = (x0, x1, z0, z1, y) => [flat('x', x0, -1, z0, z1, y), flat('x', x1, 1, z0, z1, y), flat('z', z0, -1, x0, x1, y), flat('z', z1, 1, x0, x1, y)];
    const L = [['z', -64, -1, -16, -44, 0, -16], ['x', -44, 1, -68, -92, -16, -30], ['x', -44, 1, -92, -98, -30, -30], ['x', -44, 1, -98, -124, -30, FL], ['z', -188, 1, 22, 44, FL, -31], ['x', 44, -1, -186, -154, -31, -10], ['x', 44, -1, -154, -148, -10, -10], ['x', 44, -1, -148, -116, -10, V1], ['x', 44, -1, -116, -110, V1, V1], ['x', -44, 1, -160, -188, V3, 12], ['z', -188, 1, -40, -16, 12, 0],
      flat('x', 38, -1, -110, -96, V1), flat('z', -96, 1, 38, 43, V1), ...BOX(43, 49, -83.8, -76, V1), ...BOX(14, 24, -150, -140, 10), ...BOX(-44, -20, -116, -92, V1), flat('z', -146, 1, -52, -22, V3), flat('x', -22, 1, -160, -146, V3), flat('z', -160, -1, -44, -22, V3), flat('z', -172, 1, -16, 16, 0), flat('x', -16, -1, -188, -172, 0), flat('x', 16, 1, -196, -172, 0), flat('z', -70, -1, -16, 16, 0), flat('x', 16, 1, -70, -56, 0)]; let num = 0;
    for (const [axis, at, o, u0, u1, ya, yb] of L) { const F0 = faceOf(axis, at, o), n = Math.max(1, Math.round(Math.abs(u1 - u0) / 3.7)), du = (u1 - u0) / n, w = Math.abs(du) * 0.4, e = axis === 'x' ? -o : o;
      for (let i = 0; i < n; i++) { const u = u0 + du * (i + 0.5), top = Math.min(ya + (yb - ya) * i / n, ya + (yb - ya) * (i + 1) / n) - 1.75;
        for (let k = 0, y = top; k < 9; k++) { const H = Math.min(k % 2 ? 7.2 : 9.6, y - FL - 0.4); if (H < 2.6) break;
          if (k > 1) { if (i === n >> 1 && k === 2 && H > 6) C.list((s, v) => F0(u + e * v * 1.5, y - 1 - s, 0.05), 0, Math.min(26, y - FL - 4), 1.5, 0.6, 1, { step: 60 }); break; }   /* two rows of it, and then the rock left alone */ const b0 = y - H, sp = y - Math.min(w * 1.8, H * 0.45); num++;
          M.ink(DEEP, SURF.stone, 0.05); const q = [F0(u - w, b0, 0.02), F0(u + w, b0, 0.02), F0(u + w, sp, 0.02), F0(u - w, sp, 0.02)]; if (axis === 'z' ? o > 0 : o < 0) M.quad(...q, 0.8, 0.8, 0.5, 0.5); else M.quad(q[1], q[0], q[3], q[2], 0.8, 0.8, 0.5, 0.5);
          const how = k === 0 ? (i % 4 === 1 ? 3 : 0) : k === 1 ? (i % 5 === 2 ? 2 : 1) : (i + k) % 3 === 0 ? 3 : 2; blind(M, (a, q) => F0(u + a, q), F0.n, w, b0, sp, y, k === 0 ? 1 : k % 2 ? 0 : 2, how, shade(y));
          if (how === 3) C.list((s, v) => F0(u + e * v * (w - 0.25), sp - 0.1 - s, 0.05), 0, sp - b0 - 0.2, w - 0.25, 0.44, 1, { step: 40 });
          if (ya === yb && !i) { sweep(M, [F0(u0, b0 - 0.36), F0(u1, b0 - 0.36)], F0.n, [[-0.3, 0, 0.4], [-0.28, 0.3], [-0.12, 0.42], [-0.04, 0.22, 0.6], [0.16, 0.22, 0.6], [0.22, 0.34], [0.3, 0, 0.4]], BONE, { tone: () => shade(b0) }); C.run((s, v) => F0(u0 + (e > 0 === u1 > u0 ? s : Math.abs(u1 - u0) - s) * Math.sign(u1 - u0), b0 - 0.3 + v * 0.1, 0.235), 0, Math.abs(u1 - u0), 0.1, 0.2, 1, { step: 60 }); }
          y = b0 - 0.7; } } }
    mark('flanks'); }

  // ---- the balustrades: a foot, a rail with the writing in it, and bars between that lean and cross as grass does
  for (const [ax, az, bx, bz, y0, y1] of CARVED.rails) {
    const len = Math.hypot(bx - ax, bz - az), al = Math.abs(bx - ax) > Math.abs(bz - az), F = (t, y, d) => [lerp(ax, bx, t) + (al ? 0 : d), lerp(y0, y1, t) + y, lerp(az, bz, t) + (al ? d : 0)], side = al ? [0, 0, 1] : [1, 0, 0], P = (y) => path(1, (t) => F(t, y, 0)), T = al ? Math.sign(bx - ax) : -Math.sign(bz - az);
    sweep(M, P(0), [0, 1, 0], [[-0.22, -0.4, 0.5], [-0.22, 0.12], [-0.13, 0.2], [0.13, 0.2], [0.22, 0.12], [0.22, -0.4, 0.5]], PALE, { ends: true }); sweep(M, P(0.62), [0, 1, 0], [[-0.09, 0, 0.5], [-0.12, 0.05, 0.3], [-0.12, 0.24, 0.3], [-0.24, 0.29, 0.8], [-0.24, 0.35], [-0.12, 0.41], [0.12, 0.41], [0.24, 0.35], [0.24, 0.29, 0.8], [0.12, 0.24, 0.3], [0.12, 0.05, 0.3], [0.09, 0, 0.5]], BONE, { ends: true, closed: true });
    for (const e of [-1, 1]) C.run((s, w) => F(e * T > 0 ? s / len : 1 - s / len, 0.765 + w * 0.085, e * 0.125), 0, len, 0.085, 0.17, 1.15, { step: 50 });
    const n = Math.max(2, Math.round(len / 0.62)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t0 = (i + 0.5) / n, w = e * 0.5 / n; sweep(M, path(5, (t) => F(Math.min(1, Math.max(0, t0 + w * Math.sin((t - 0.5) * Math.PI))), 0.16 + t * 0.5, e * 0.03)), side, [[-0.035, -0.03, 0.7], [-0.035, 0.03], [0.035, 0.03], [0.035, -0.03, 0.7]], PALE, { closed: true }); }
    if (y0 === y1) for (let i = 0, k = Math.max(1, Math.round(len / 3)); i <= k; i++) { const p = F(Math.min(1 - 0.3 / len, Math.max(0.3 / len, i / k)), 0, 0); M.ink(BONE, CUT, 0.05).box(p[0], p[1] + 0.5, p[2], 0.24, 0.62, 0.24, 0, 0.7).box(p[0], p[1] + 1.12, p[2], 0.29, 0.05, 0.29, 0, 0.8).drum(p[0], p[1] + 1.17, p[2], 0.16, 0.02, 0.32, 8, false); }
  }
  for (const [x, y, z] of CARVED.newels) { M.ink(BONE, CUT, 0.05).box(x, y + 0.1, z, 0.42, 0.32, 0.42, 0, 0.7).box(x, y + 0.95, z, 0.3, 0.75, 0.3, 0, 0.75).box(x, y + 1.76, z, 0.36, 0.07, 0.36, 0, 0.8).box(x, y + 1.95, z, 0.44, 0.09, 0.44, 0, 0.8); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) sweep(M, path(1, (t) => [x + a * 0.31, y + 0.42 + t * 1.27, z + b * 0.31]), [1, 0, 0], rod(0.07, 5), PALE, { closed: true, round: true }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) C.list((s, w) => [x + a * 0.315 - b * w * 0.2 * -1, y + 1.62 - s, z + b * 0.315 - a * w * 0.2], 0, 1.12, 0.2, 0.16, 1.2, { step: 9 }); }
  /* the lamps: a seed of the gate's light, held by two hoops and touching neither. Post and lamp are solid: whoever flies meets them (Session 3834's flights) */
  for (const [x, y, z] of CARVED.newels) Z.box(x, z, 0.36, 0.36, 0, y, y + 2.04); for (const [x, y, z] of CARVED.lamps) Z.circle(x, z, 0.26, y - 0.6, y + 0.8);
  for (const [x, y, z] of CARVED.lamps) { W.at(0, 0, 0); W.glow(1.5).drum(x, y + 0.3, z, 0.02, 0.12, 0.17, 6, false).drum(x, y + 0.47, z, 0.12, 0.02, 0.24, 6, false); for (const e of [[1, 0], [0, 1]]) sweep(M, path(12, (t) => [x + e[0] * Math.cos(t * TAU) * 0.25, y + 0.42 + Math.sin(t * TAU) * 0.36, z + e[1] * Math.cos(t * TAU) * 0.25]).slice(0, 12), [e[1], 0, e[0]], rod(0.035, 4), BONE, { loop: true, closed: true }); }
  mark('rails');

  // ---- the flights: every riser is a line of it, so a stair is read as it is climbed
  for (const c of CELLS) if (c.steps) { const s = c.steps, b = c.box, zd = s.along === 'z', yA = (u) => (zd ? c.y(0, u) : c.y(u, 0)), up = yA(s.to) > yA(s.from), hw = (zd ? b[1] - b[0] : b[3] - b[2]) / 2 - 0.7, mid = zd ? (b[0] + b[1]) / 2 : (b[2] + b[3]) / 2, seed = Math.round(Math.abs(s.from)) % 80;
    for (let i = 0; i < s.n; i++) { const u0 = lerp(s.from, s.to, i / s.n), u1 = lerp(s.from, s.to, (i + 1) / s.n), low = up ? u0 : u1, dy = Math.abs(yA(u1) - yA(u0)), y = Math.max(yA(u0), yA(u1)), o = up ? -Math.sign(s.to - s.from) : Math.sign(s.to - s.from), e = zd ? o : -o, size = dy * 0.86;
      C.list((q, w) => (zd ? [mid + e * w * hw, y - 0.03 - q, low + o * 0.012] : [low + o * 0.012, y - 0.03 - q, mid + e * w * hw]), 0, size, hw, size, 0.95, { step: 9, seed, from: (up ? s.n - i : i) * size });
      const a = zd ? [b[0], y + 0.0, low] : [low, y + 0.0, b[2]], d = zd ? [b[1], y + 0.0, low] : [low, y + 0.0, b[3]]; sweep(M, [a, d], [0, 1, 0], [[-0.05, -0.09, 0.6], [-0.05, 0.0], [0.05, 0.012], [0.05, -0.09, 0.6]], BONE); } }
  mark('stairs');

  // ---- the hall's floor: the wind's own lines, in at the south under the ledge, round every foot, and together to the end
  { const round = [...CARVED.spires.map(([x, z]) => [x, z, 6.6]), ...CARVED.thin.map(([x, z]) => [x, z, 2.6]), ...CARVED.piers.map(([x, z]) => [x, z, z < -100 ? 5 : 4.6]), [19, -145, 8.6], [31, -103, 0.1]], free = (x, z) => gateRoom(x, z) === 'hall' && !round.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 0.72);
    const base = (x, z) => { const k = sm(-100, -176, z), dx = -x, dz = -176 - z, l = Math.hypot(dx, dz) || 1; return [lerp(0.12 * Math.sin(z * 0.05), dx / l, k * 0.85), lerp(-1, dz / l, k * 0.85) - 0.05]; };
    const BIG = [[-0.62, 0, 0.5], [-0.56, 0.035], [-0.42, 0.04], [-0.36, 0.012, 0.16], [0.36, 0.012, 0.16], [0.42, 0.04], [0.56, 0.035], [0.62, 0, 0.5]], THIN = [[-0.14, 0, 0.5], [-0.08, 0.034], [0.08, 0.034], [0.14, 0, 0.5]];
    for (let i = 0; i < 58; i++) { const P = stream(-47 + i * 1.66, ZS - 2, base, round, 1.3, free, 130), big = i % 4 === 2; if (P.length < 7) continue; const Q = P.map(([x, z]) => [x, FL + 0.004, z]); sweep(M, Q, [0, 1, 0], big ? BIG : THIN, big ? BONE : PALE, { ends: true });
      if (big) C.run((s, w) => { const f = Math.min(Q.length - 1.001, s / 1.3), j = Math.floor(f), t = f - j, a = Q[j], b = Q[j + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; const c = Q[Math.max(0, j - 1)], d = Q[Math.min(Q.length - 1, j + 2)], tx = lerp(b[0] - c[0], d[0] - a[0], t), tz = lerp(b[2] - c[2], d[2] - a[2], t), tl = Math.hypot(tx, tz) || 1; void l; return [lerp(a[0], b[0], t) - tz / tl * w * 0.33, FL + 0.03, lerp(a[2], b[2], t) + tx / tl * w * 0.33]; }, 0, (Q.length - 1) * 1.3, 0.33, 0.33, 1.05, { step: 1.3 }); }
    mark('floor'); }

  // ---- the floors that stand up in it: a border with the writing in it, and a rose, whose arms go round and in and whose rings are of blocks that do not touch
  { const LOW = [[-0.5, 0, 0.45], [-0.44, 0.03], [-0.32, 0.034], [-0.27, 0.01, 0.16], [0.27, 0.01, 0.16], [0.32, 0.034], [0.44, 0.03], [0.5, 0, 0.45]], FINE = [[-0.12, 0, 0.45], [-0.07, 0.03], [0.07, 0.03], [0.12, 0, 0.45]], U = [0, 1, 0];
    const rose = (x, y, z, R, arms, turn) => { const P = (a, q) => [x + Math.cos(a) * q, y + 0.003, z + Math.sin(a) * q];
      for (const [k, q, n] of [[1, R, arms * 2 + 1], [0.8, R * 0.52, arms + 2], [0.6, R * 0.2, 5]]) for (let i = 0; i < n; i++) sweep(M, path(5, (t) => P((i + 0.04 + t * 0.92) / n * TAU, q)), U, LOW, i % 3 ? BONE : PALE, { k: [k, 1], ends: true });
      C.run((s, w) => P(s / R, R - w * 0.24), 0, TAU * R, 0.24, 0.24, 1.1, { step: 0.6 }); C.run((s, w) => P(s / (R * 0.52), R * 0.52 - w * 0.19), 0, TAU * R * 0.52, 0.19, 0.19, 1.3, { step: 0.5 });
      for (let i = 0; i < arms; i++) for (const [d, a] of [[0, 1], [0.05, 0.5]]) sweep(M, path(14, (t) => P(i / arms * TAU + d * TAU * (arms > 8 ? 0.55 : 1) + turn * t * 1.5, lerp(R - 0.52, R * 0.52 + 0.44, t))), U, FINE, i % 2 ? BONE : PALE, { k: (t) => [a * lerp(1.3, 0.45, t), 1] });
      for (let i = 0; i < 7; i++) sweep(M, path(8, (t) => P(i / 7 * TAU - turn * t * 1.2, lerp(R * 0.52 - 0.42, R * 0.2 + 0.32, t))), U, FINE, PALE); };
    for (const [x0, x1, z0, z1, y, arms] of [[-16, 16, -70, -56, 0, 11], [38, 52, -110, -96, V1, 9], [43, 49, -83.8, -76, V1, 7], [44, 52, -196, -186, -31, 7], [44, 52, -154, -148, -10, 5], [-44, -20, -116, -92, V1, 13], [-52, -22, -160, -146, V3, 11], [-52, -40, -196, -188, 12, 5], [-16, 16, -188, -172, 0, 13], [14, 24, -150, -140, 10, 9], [-52, -44, -68, -56, -16, 7], [-52, -44, -98, -92, -30, 5]]) {
      const i = 1.05, a = [[x0 + i, z0 + i], [x1 - i, z0 + i], [x1 - i, z1 - i], [x0 + i, z1 - i]]; for (let k = 0; k < 4; k++) { const [ax, az] = a[k], [bx, bz] = a[(k + 1) % 4], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; sweep(M, [[ax - dx * 0.5, y + 0.002, az - dz * 0.5], [bx + dx * 0.5, y + 0.002, bz + dz * 0.5]], U, LOW, BONE); C.run((s, w) => [ax + dx * s + dz * w * 0.24, y + 0.022, az + dz * s - dx * w * 0.24], 0, L, 0.24, 0.24, 1, { step: 40 }); }
      const R = Math.min(x1 - x0, z1 - z0) / 2 - 1.9; rose((x0 + x1) / 2, y, (z0 + z1) / 2, Math.min(R, 6), arms, arms % 4 === 1 ? 1 : -1); }
    mark('roses'); }

  // ---- an arcade that goes on. It stands on the west wall as others stand on a floor, and keeps its step: up the wall, over the vault and down the other
  Z.box(-CX + 0.95, BAY, 0.95, HALF, 0, -26, TOP); Z.box(CX - 0.95, BAY, 0.95, HALF, 0, 14, TOP);   /* solid up both walls as it is drawn: 8 m over the stair in the west, over a head on the east tower */
  { const pts = []; for (let y = -26; y < TOP; y += 1) pts.push([-CX, y]); for (let i = 0; i <= 120; i++) { const x = -CX + i / 120 * 2 * CX; pts.push([x, vault(x)]); } for (let y = TOP - 1; y > 14; y -= 1) pts.push([CX, y]);
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = at[at.length - 1], n = Math.floor(all / 6.2), P = (s) => { let i = 1; while (i < at.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / Math.max(0.001, at[i] - at[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; };
    const z0 = BAY - HALF, z1 = BAY + HALF;
    for (let i = 0; i < n; i++) { const s0 = all * i / n, s1 = all * (i + 1) / n, A = P(s0), B = P(s1), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L, nx = ty, ny = -tx, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, F = (u, h, d = 0) => [mx + tx * u + nx * d, my + ty * u + ny * d, z0 + h], N = [nx, ny, 0], w = L / 2;
      /* its back wall, dark; the arch before it, a stride out, on shafts of its own */
      M.ink(DEEP, CUT, 0.04).quad(F(-w, 0, 0.12), F(w, 0, 0.12), F(w, z1 - z0, 0.12), F(-w, z1 - z0, 0.12), 0.12, 0.12, 0.12, 0.12);
      const G2 = (u, h) => F(u, h, 1.35); blind(M, G2, N, w * 0.84, 0.9, 5.2, 9.1, 1, 3, 1, 2.6); blind(M, (u, h) => F(u, h, 0.75), N, w * 0.66, 0.9, 5.0, 8.1, 1, 3, 0.7, 2);
      { sweep(M, [F(-w, 0.9, 1.35), F(-w, 5.6, 1.35)], N, rod(0.42, 8), BONE, { closed: true, round: true }); for (const [h, q] of [[0.9, 0.66], [5.2, 0.62], [5.5, 0.76]]) sweep(M, [F(-w, h - 0.14, 1.35), F(-w, h + 0.14, 1.35)], N, rod(q, 7), BONE, { closed: true, ends: true }); sweep(M, [F(-w, 5.8, 1.35), F(-w, 5.8, 0.1)], [0, 0, 1], rod(0.16, 5), PALE, { closed: true }); }
      for (const [h, d, k] of [[0.45, 0.9, 0.45], [9.4, 0.8, 0.4]]) sweep(M, [F(-w, h, d - 0.75), F(w, h, d - 0.75)], N, [[-k, 0, 0.4], [-k, 1.3], [-k * 0.6, 1.5], [k * 0.6, 1.5], [k, 1.3], [k, 0, 0.4]], h < 1 ? BONE : PALE);
      if (i % 5 === 3) C.list((s, v) => { const p = G2(-v * (w * 0.62), 5.4 - s); return [p[0] - nx * 1.2, p[1] - ny * 1.2, p[2]]; }, 0, 4.3, w * 0.6, 0.5, 1.6, { step: 9 });
      if (i % 2) { const c = F(0, 1, 2.1); W.glow(1.5).box(c[0], c[1], c[2], 0.2, 0.2, 0.34, Math.PI / 4, 1); sweep(M, [F(0, 0.5, 0.8), F(0, 0.5, 2.1), F(0, 0.72, 2.1)], [tx, ty, 0], rod(0.05, 4), BONE, { closed: true }); } }
    C.run((s, v) => { const a = P(s), b = P(Math.min(all, s + 0.4)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[1] - a[1]) / l * 1.67, a[1] - (b[0] - a[0]) / l * 1.67, z0 + 0.45 + v * 0.24]; }, 0, all - 0.5, 0.24, 0.48, 1.2, { step: 2 }); mark('arcade'); }

  // ---- and a pier, the greatest of them, that stops four metres short of the floor. What is written down it goes on through the air to where it would have stood
  { /* (seven metres from where the descent lands, and four off the hung bridge) */ const x = -34.4, z = -134.4, R = 3.2, y0 = FL + 4, y1 = vault(x); for (const [a, b, q] of [[y0, -14, 0], [-14, 26, 1], [26, y1 - 0.5, 0]]) tier(x, z, 0, R, a, b, { quiet: 3, hex: DEEP }); Z.box(x, z, R + 0.05, R + 0.05, 0, y0, y1);
    M.ink(BONE, CUT, 0.05).box(x, y0 + 0.16, z, R + 0.35, 0.16, R + 0.35, 0, 0.6).box(x, FL + 0.03, z, R + 0.35, 0.03, R + 0.35, 0, 0.7);
    for (const [c, s] of [[1, 0], [-1, 0]]) { const F = (u, y) => [x + s * u, y, z + c * (R - 0.28) - 0 * u]; C.list((q, w) => [x + c * w * 2, 30 - q, F(0, 0)[2]], 0, 30 - FL - 0.2, 2, 0.8, 1.5, { step: 12 }); }
    for (const c of [1, -1]) C.list((q, w) => [x + c * (R - 0.28), 30 - q, z - c * w * 2], 0, 30 - FL - 0.2, 2, 0.8, 1.5, { step: 12 }); }

  // ---- what hangs. Solid as it is drawn
  RINGS.push({ x: -4, y: 40, z: -150, R: 8, n: 13, w: 0.9, h: 1.3, tilt: 0.32, lean: 0.4, turn: 0.07 }, { x: -4, y: 40, z: -150, R: 11.2, n: 19, w: 0.95, h: 1.5, tilt: 0.52, lean: 2.3, turn: -0.05 }, { x: -4, y: 40, z: -150, R: 14.8, n: 23, w: 1.05, h: 1.8, tilt: 0.2, lean: 4.4, turn: 0.035 },
    { x: 34, y: 34, z: -136, R: 5.4, n: 11, w: 0.7, h: 1, tilt: 0.3, lean: 1, turn: -0.09 }, { x: 34, y: 44, z: -136, R: 7.2, n: 17, w: 0.75, h: 1.1, tilt: 0.16, lean: 3, turn: 0.06 });
  const spin = [];
  for (const [k, q] of RINGS.entries()) {
    const m = new Mesher(4000 + k), c = new Code(), step = TAU / q.n, gap = 0.16 / q.R + 0.02, w = q.w, h = q.h;
    const PROF = [[-h, w * 0.7, 0.8], [-h * 0.78, w], [-h * 0.6, w], [-h * 0.52, w * 0.8, 0.45], [h * 0.52, w * 0.8, 0.45], [h * 0.6, w], [h * 0.78, w], [h, w * 0.7, 0.8], [h, -w * 0.7, 0.8], [h * 0.78, -w], [h * 0.6, -w], [h * 0.52, -w * 0.8, 0.45], [-h * 0.52, -w * 0.8, 0.45], [-h * 0.6, -w], [-h * 0.78, -w], [-h, -w * 0.7, 0.8]].map(([a, b, s]) => [a * 0.5, b * 0.5, s]);
    for (let i = 0; i < q.n; i++) { const a0 = i * step + gap, a1 = (i + 1) * step - gap, P = path(4, (t) => { const a = lerp(a0, a1, t); return [Math.cos(a) * q.R, 0, Math.sin(a) * q.R]; }); sweep(m, P, (j) => { const a = lerp(a0, a1, j / 4); return [Math.cos(a), 0, Math.sin(a)]; }, PROF, i % 5 === 3 ? PALE : BONE, { closed: true, ends: true });
      const rs = h * 0.24, len = (a1 - a0) * q.R; for (const e of [-1, 1]) c.run((s, v) => { const a = e > 0 ? a1 - s / q.R : a0 + s / q.R, r = q.R + e * (w * 0.4 + 0.015); return [Math.cos(a) * r, v * rs, Math.sin(a) * r]; }, 0.12, len - 0.12, rs, h > 0.8 ? rs : rs * 2, 1.5, { step: 0.9 }); }
    const s = m.mesh('gate:ring' + k); pack(s.geometry); s.material = windStone(); s.castShadow = false; s.add(c.mesh('gate:ring-code' + k)); s.matrixAutoUpdate = true; s.position.set(q.x, q.y, q.z); s.rotation.order = 'YXZ'; const inner = s; const tip = new THREE.Group(); tip.position.copy(s.position); tip.rotation.set(q.tilt * Math.cos(q.lean), 0, q.tilt * Math.sin(q.lean)); s.position.set(0, 0, 0); tip.add(inner); group.add(tip); spin.push([inner, q.turn, tip, tip.rotation.x, tip.rotation.z]);
    if (!q.high) { tip.updateMatrix(); const N = Math.ceil(TAU * q.R / 1.5), v = new THREE.Vector3(); for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU; v.set(Math.cos(a) * q.R, 0, Math.sin(a) * q.R).applyEuler(tip.rotation); const l = Math.tan(q.tilt) * 0.8; Z.box(q.x + v.x, q.z + v.z, 0.85, w * 0.5 + 0.12, Math.PI / 2 - Math.atan2(v.z, v.x), q.y + v.y - h / 2 - l * 0.5, q.y + v.y + h / 2 + l * 0.5); } }
  }
  /* towers that hang from the vault with nothing over their broken feet, and what came off them, still there */
  for (const [i, [x, z, y0, r]] of [[-38, -178, 43, 2.6], [22, -183, 46, 2.4], [-8, -126, 50, 2.2]].entries()) {
    const y1 = vault(x); tier(x, z, 0.5 * i, r, lerp(y0, y1, 0.4), y1 - 1); tier(x, z, 0.5 * i, r * 0.78, y0 + 2.5, lerp(y0, y1, 0.4) - 0.9); Z.circle(x, z, r * 1.2, lerp(y0, y1, 0.4), y1); Z.circle(x, z, r * 0.95, y0 + 0.4, lerp(y0, y1, 0.4));
    for (let k = 0; k < 7; k++) { const a = k * 2.4 + i, q = r * 0.5 * roll(k + i * 9), s = r * (0.2 + 0.2 * roll(k + 40)); M.ink(PALE, CUT, 0.1).box(x + Math.cos(a) * q, y0 + 2.5 - s - 0.2 - 0.25 * k * roll(k + 3), z + Math.sin(a) * q, s, s * 0.7, s * 0.8, a, 0.6); }
  }
  mark('hung');

  // ---- over the passage's mouth, the North Door's own rings, from within; and the ledge, the tower tops and the gratings
  { const F0 = faceOf('z', ZS, -1), cy = 9; for (const [k, r] of [8.6, 11.6, 14.8].entries()) { const n = [9, 13, 17][k]; for (let i = 0; i < n; i++) { const a0 = -0.35 + (Math.PI + 0.7) * i / n + 0.012, a1 = -0.35 + (Math.PI + 0.7) * (i + 1) / n - 0.012; sweep(M, path(4, (t) => { const a = lerp(a0, a1, t); return F0(Math.cos(a) * r, cy + Math.sin(a) * r, k * 0.1); }), F0.n, [[-1.1, 0, 0.5], [-1.05, 0.35], [-0.72, 0.42], [-0.62, 0.22, 0.5], [0.62, 0.22, 0.5], [0.72, 0.42], [1.05, 0.35], [1.1, 0, 0.5]], i % 4 === 2 ? PALE : BONE, { ends: true }); } C.run((s, w) => { const a = Math.PI + 0.33 - s / r, q = r + w * 0.56; return F0(Math.cos(a) * q, cy + Math.sin(a) * q, k * 0.1 + 0.25); }, 0, (Math.PI + 0.66) * r, 0.56, 0.56, 1.1, { step: 0.9 }); } }
  for (const [x, z, r] of [[28, -122, 3.1], [2, -101, 2.3], [0, -78, 2.7]]) { M.ink(0xffffff, SKY, 0).drum(x, FL, z, r, r, 0.034, 24, true); }   /* under each grating in the floor there is sky */
  { const c = OLDGATE.vaultDoor, f = faceOf('x', -CX, 1); for (const o of [2.5, 3.1]) sweep(M, [f(c.z - o, FL), f(c.z - o, FL + 4), ...path(8, (t) => f(c.z - o * Math.cos(t * Math.PI), FL + 4 + Math.sin(t * Math.PI) * o * 0.9)).slice(1), f(c.z + o, FL)], f.n, bead(0.2, 0.3, 4), BONE); C.run((s, w) => f(c.z + 2 - s, FL + 4.2 + w * 0.3, 0.05), 0, 4, 0.3, 0.3, 1.3); }

  // ---- the cloths that hang in it carry the same writing, line under line, and lean with a gust as they did
  { const old = []; group.traverse((m) => { if (m.name && m.name.startsWith('gate:cloth-glow')) old.push(m); });
    for (const m of old) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, wide = b.max.x - b.min.x > b.max.z - b.min.z, hw = (wide ? b.max.x : b.max.z) * 2.1, y0 = b.max.y + 3, y1 = b.min.y - 3, K = new Code(); for (const e of [-1, 1]) K.list((q, w) => (wide ? [e * w * hw, y0 - q, e * 0.045] : [e * 0.045, y0 - q, -e * w * hw]), 0, y0 - y1, hw, 0.56, 1, { step: 60, seed: 5 + old.indexOf(m) * 9 }); m.visible = false; m.parent.add(K.mesh(m.name + ':code')); } }

  raiseEnds(group, M, C); mark('ends');
  M.at(0, 0, 0); const cut = M.mesh('gate:ornate'); pack(cut.geometry); cut.material = windStone(); cut.castShadow = false; group.add(cut);
  const light = C.mesh('gate:code'); group.add(light); const lamps = glowMesh(W, 'gate:ornate-glow'); if (lamps) group.add(lamps); mark('meshes'); COST.tris = cut.geometry.attributes.position.count / 3; COST.code = light.geometry.index.count / 3; COST.ms = Math.round(performance.now() - t0);
  let was = null, going = 0; const seen = cut; seen.onBeforeRender = () => { const step = was === null ? 0 : Math.max(0, Math.min(0.1, G.t - was)), line = Wake.line; for (const q of spin) { const [s, k, tip, x, z] = q; q[5] = (q[5] === undefined ? k : q[5]) + ((Wake.awake ? 0.055 : k) - (q[5] === undefined ? k : q[5])) * Math.min(1, step * 0.8); s.rotation.y += q[5] * step; if (tip.rotation.x !== x * (1 - line) || tip.rotation.z !== z * (1 - line)) { tip.rotation.x = x * (1 - line); tip.rotation.z = z * (1 - line); } } const p = G.player; if (!p) return; const v = Math.min(1, Math.hypot(p.vel.x, p.vel.y, p.vel.z) / 14); if (was !== G.t) { going += (v - going) * 0.08; was = G.t; } CODE_U.uStirred.value = going; };
}
ornateWith(raise);
G.Ornate = { cost: COST };
