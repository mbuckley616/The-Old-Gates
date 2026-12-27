/* The Gilded Coast, piece 12, the plain: where everything on it is (Session 3724). Numbers only: nothing here asks the
   land its height. Metres, [x, z], north -z. What the plain is drawn from (its crops, hedges, trees, paint and solids)
   is all worked out of the tables here, so the picture from the cliff and the hedge one walks into are the same field.
   Every number is a first guess and every name a draft */
import { rng, lerp, sat, spline } from '../core/util.js';
import { ROADS, MILLS, HAMLETS, FIELDS, seg, polyD, riverD, NORTH, SOUTH, PORT } from './coast-plan.js';

/* ---------------- the crops ----------------
   `k`: how often, against the others. `tall` metres. What each looks like is in coast-plain-crops.js, by the same number */
export const CROP = { none: 0, wheat: 1, barley: 2, green: 3, flax: 4, plough: 5, stubble: 6, lavender: 7, meadow: 8, beans: 9 };
export const TALL = [0, 0.95, 0.8, 0.55, 0.6, 0.07, 0.1, 0.55, 0.12, 0.65];
const MIX = [['wheat', 7.4], ['barley', 3.4], ['green', 1.9], ['plough', 1.5], ['stubble', 1.5], ['beans', 1.3], ['meadow', 1.2]];

/* ---------------- the fields ----------------
   Each block of ploughland lies between two lines: `a`, along a road or a track, and `b`, the far side. It is cut into
   strips that run from one to the other, about `w` wide, bowed a little as an ox-plough leaves them. `edge`: what stands
   along `a` ('wall', 'hedge' or nothing); the other three sides are hedged unless `open`. `only`: one kind of ground */
export const BLOCKS = [
  /* north of the river, both sides of the King's road */
  { id: 'c1', a: [[-311, -518], [-213, -456], [-145, -435]], b: [[-318, -302], [-236, -296], [-164, -302]], w: 21, edge: 'wall' },
  { id: 'c2', a: [[-316, -286], [-236, -281], [-168, -287]], b: [[-306, -158], [-236, -140], [-184, -178]], w: 20, edge: '' },
  { id: 'c3', a: [[-112, -416], [-30, -407], [60, -399], [98, -399]], b: [[-130, -302], [-56, -292], [40, -302], [98, -304]], w: 22, edge: 'wall' },
  { id: 'c4', a: [[-128, -286], [-56, -276], [20, -286]], b: [[-108, -214], [-44, -250], [16, -266]], only: 'meadow', w: 60, edge: '', open: true },
  { id: 'd0', a: [[-322, -568], [-256, -524]], b: [[-318, -690], [-246, -690]], only: 'orchard', w: 40, edge: 'hedge' },
  { id: 'd2', a: [[-240, -534], [-190, -532], [-136, -540]], b: [[-232, -690], [-180, -696], [-118, -690]], w: 19, edge: '' },
  { id: 'd3', a: [[-146, -455], [-90, -438]], b: [[-128, -528], [-54, -528]], w: 18, edge: 'wall' },
  { id: 'd4', a: [[-42, -436], [12, -487], [70, -543]], b: [[96, -425], [99, -472], [122, -524]], w: 17, edge: 'hedge' },
  { id: 'd5', a: [[-104, -592], [-50, -612], [22, -608]], b: [[-106, -738], [-40, -742], [20, -744]], only: 'meadow', w: 60, edge: '', open: true },
  { id: 'd7', a: [[62, -590], [140, -668], [200, -718]], b: [[44, -660], [90, -706], [140, -744]], w: 18, edge: 'hedge' },
  /* south of it: the water meadows, then the long fields down to the oak wood */
  { id: 'e1', a: [[26, -24], [90, 0], [150, 26], [212, 64]], b: [[26, -50], [90, -56], [150, -54], [212, -44]], w: 23, edge: '', mix: ['meadow', 'beans', 'green', 'meadow', 'barley'], open: true },
  { id: 'e2', a: [[-122, 36], [-40, 21], [24, 9], [82, 28]], b: [[-118, 166], [-40, 162], [12, 162], [78, 172]], w: 22, edge: 'wall' },
  { id: 'e3', a: [[98, 34], [150, 59], [212, 97]], b: [[94, 175], [150, 184], [210, 192]], w: 19, edge: 'wall' },
  { id: 'e4', a: [[-114, 184], [-36, 181], [12, 181], [76, 191]], b: [[-104, 320], [-36, 366], [4, 392], [52, 410]], w: 21, edge: '' },
  { id: 'e5', a: [[94, 194], [150, 203], [212, 212]], b: [[92, 394], [150, 398], [212, 402]], w: 20, edge: '' },
  { id: 'e6', a: [[78, 470], [130, 490], [178, 509]], b: [[82, 598], [130, 604], [178, 610]], w: 17, edge: 'hedge' },
  { id: 'e7', a: [[208, 518], [229, 521]], b: [[200, 700], [229, 700]], w: 14, edge: 'hedge' },
  { id: 'e8', a: [[74, 616], [130, 621], [176, 628]], b: [[72, 718], [104, 720], [134, 716]], w: 17, edge: '' },
  { id: 'e9', a: [[-156, 42], [-250, 79], [-312, 148]], b: [[-160, 206], [-236, 216], [-316, 240]], w: 21, edge: 'wall' },
  { id: 'e11', a: [[-138, 348], [-62, 397], [10, 446]], b: [[-150, 458], [-70, 462], [-18, 464]], w: 20, edge: 'hedge' },
  { id: 'e12', a: [[-318, 396], [-240, 372], [-158, 354]], b: [[-318, 460], [-250, 462], [-168, 460]], w: 19, edge: '' },
];
export const VINES = [   /* the first two on the slopes at the scarp's foot, the last behind the press-house hamlet */
  { id: 'v0', poly: [[-418, -470], [-342, -482], [-334, -332], [-410, -322]], yaw: 0.08 }, { id: 'v1', poly: [[-420, 60], [-342, 100], [-380, 190], [-440, 170]], yaw: 0.5 },
  { id: 'v3', poly: [[-318, 262], [-226, 246], [-222, 352], [-318, 376]], yaw: 0.05 },
];
/* the ground between the cliff's foot and the ploughland (its box came to this piece with Session 3702 done): pastures
   walled and grazed, and an orchard in terraces on the slope down to the river */
export const PASTURES = [
  { id: 'coast:plain:fold', poly: [[-486, -424], [-430, -432], [-426, -300], [-484, -312]] }, { id: 'coast:plain:upper', poly: [[-464, -738], [-392, -742], [-386, -650], [-452, -640]] },
  { id: 'coast:plain:water', poly: [[-418, -314], [-332, -322], [-328, -274], [-416, -268]] }, { id: 'coast:plain:south', poly: [[-396, 250], [-338, 184], [-326, 250], [-330, 380], [-406, 372], [-428, 302]] },
];
export const TERRACE = { poly: [[-452, -254], [-330, -264], [-322, -178], [-440, -168]], step: 1.6 };
export const HUT = { x: -438, z: -380, yaw: -2.36 };
/* the farms' own ways: carts, not coaches */
export const TRACKS = [
  { pts: [[-131, 176], [-40, 172], [14, 172], [86, 183], [150, 194], [222, 204]], w: 3 },
  { pts: [[200, 500], [193, 560], [189, 640], [184, 716], [180, 737]], w: 3.4 },
  { pts: [[-214, -466], [-206, -482], [-196, -499]], w: 3.4 }, { pts: [[-150, -447], [-152, -470], [-166, -496]], w: 3 },
  { pts: [[14, -515], [2, -540], [-8, -573]], w: 3.4 }, { pts: [[-8, -573], [-28, -610], [-54, -636], [-60, -642]], w: 2.6 },
  { pts: [[-60, -642], [-20, -668], [30, -684], [40, -681]], w: 2.4 }, { pts: [[40, -681], [82, -712], [130, -722], [140, -721]], w: 2.4 },
  { pts: [[76, 453], [82, 440], [92, 424]], w: 3.2 }, { pts: [[146, 480], [140, 456], [132, 428]], w: 3.2 }, { pts: [[160, 485], [167, 480]], w: 2.4 },
  { pts: [[-123, 296], [-138, 298], [-172, 298], [-206, 292]], w: 3.4 }, { pts: [[-206, 292], [-216, 293], [-221, 306], [-222, 330], [-226, 400], [-229, 421]], w: 2.6 },
  { pts: [[-94, 170], [-92, 214], [-86, 250], [-73, 262]], w: 1.6 },   /* trodden through the corn, to the chapel */
];
/* what stands among the fields, and how far they keep off it */
export const AT = { chapel: { x: -62, z: 266, yaw: 0.34 }, rick: { x: 150, z: 296, yaw: 2.5 }, crow: { x: -214, z: 150, yaw: 0.5 }, shrine: { x: -104, z: -452 },
  thresh: { x: -133, z: -490, r: 7.5 }, pond: { x: -52, z: -574, r: 9.5 }, well: { x: 110, z: 436, yaw: 0.17 }, press: { x: -188, z: 272, yaw: 0.06 }, dove: { x: 196, z: 752 } };
const KEEP = [...MILLS.map(([x, z]) => ({ x, z, r: 13 })), { ...AT.chapel, r: 13 }, { ...AT.rick, r: 7 }, { ...AT.crow, r: 2.4 }, { ...AT.shrine, r: 7 }, { ...AT.thresh, r: 9.5 }, { ...AT.pond, r: 12.5 }, { ...AT.press, r: 9.5 }, { ...AT.dove, r: 5 }];
/* a road as the land has it: rounded through its corners */
export const curve = (pts, step) => spline(pts, step).map((p) => [p.x, p.z]);
export const RD = [...['plain', 'north', 'bridge', 'bank', 'farms', 'park']
  .map((k) => ({ pts: curve(ROADS[k], 9), w: k === 'plain' ? 8 : 5 })), ...TRACKS];
const bounds = RD.map((r) => [Math.min(...r.pts.map((p) => p[0])), Math.max(...r.pts.map((p) => p[0])), Math.min(...r.pts.map((p) => p[1])), Math.max(...r.pts.map((p) => p[1]))]);
/* metres from the nearest road's or track's edge */
export const roadD = (x, z) => { let d = 99; for (let i = 0; i < RD.length; i++) { const b = bounds[i]; if (x < b[0] - 30 || x > b[1] + 30 || z < b[2] - 30 || z > b[3] + 30) continue; d = Math.min(d, seg(x, z, RD[i].pts) - RD[i].w / 2); } return d; };
/* is it under `m`? The same answer without the distance: a piece of road is measured only where its own box, let out by as
   much, holds the place. Asked for each of half a million squares of corn, this was half a second of the Coast's load (Session 3745) */
const PIECES = RD.flatMap((r) => r.pts.slice(1).map((q, i) => { const p = r.pts[i]; return { two: [p, q], w: r.w / 2, x0: Math.min(p[0], q[0]) - r.w / 2 - 0.01, x1: Math.max(p[0], q[0]) + r.w / 2 + 0.01, z0: Math.min(p[1], q[1]) - r.w / 2 - 0.01, z1: Math.max(p[1], q[1]) + r.w / 2 + 0.01 }; }));
const SQ = 32, BY = new Map(), pieces = (x, z) => { const i = Math.floor(x / SQ), j = Math.floor(z / SQ), k = i * 4096 + j; let L = BY.get(k); if (!L) BY.set(k, (L = PIECES.filter((p) => p.x0 - WAYS <= (i + 1) * SQ && p.x1 + WAYS >= i * SQ && p.z0 - WAYS <= (j + 1) * SQ && p.z1 + WAYS >= j * SQ))); return L; }, WAYS = 20;
const onRoad = (x, z, m) => { if (m > WAYS) return roadD(x, z) < m; for (const p of pieces(x, z)) if (x >= p.x0 - m && x <= p.x1 + m && z >= p.z0 - m && z <= p.z1 + m && seg(x, z, p.two) - p.w < m) return true; return false; };
/* ground kept clear of crop, hedge and tree: a mill's yard, the chapel, a way */
export const kept = (x, z, m = 0) => KEEP.some((k) => { const dx = x - k.x, dz = z - k.z, r = k.r + m; return dx * dx + dz * dz < r * r * 1.000000001 && Math.hypot(dx, dz) < r; }) || onRoad(x, z, 0.7 + m) || HAMLETS.some(([a, b, n]) => Math.abs(x - a) < n * 6 + 12 + m && z > b - 24 - m && z < b + 34 + m);

/* a line walked by its length, `t` from 0 to 1 */
export function along(P) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = L[L.length - 1];
  return { len, at(t) { const d = sat(t) * len; let i = 1; while (i < P.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / (L[i] - L[i - 1]); return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]; } }; }
/* a block's own two directions: `s` from a (0) to b (1), `t` along them */
export function patch(B) { const a = along(B.a), b = along(B.b), bow = B.only ? 0 : 5.5 / a.len; return { a, b, at(s, t) { const q = t + bow * Math.sin(s * Math.PI * 2) * Math.min(1, 6 * t, 6 * (1 - t)), p = a.at(q), r = b.at(q); return [lerp(p[0], r[0], s), lerp(p[1], r[1], s)]; } }; }

/* ---------------- the strips ----------------
   { block, kind, s0, s1, t0, t1, wide, long, at(u, v) }: `u` along the strip, `v` across it, each 0 to 1 */
function cutUp() {
  const out = [];
  for (const B of BLOCKS) {
    if (B.only === 'orchard') continue;
    const P = patch(B), R = rng('coast:plain:' + B.id), long = (Math.hypot(P.a.at(0.5)[0] - P.b.at(0.5)[0], P.a.at(0.5)[1] - P.b.at(0.5)[1])), len = (P.a.len + P.b.len) / 2, n = Math.max(1, Math.round(len / B.w));
    const cut = [0]; for (let i = 0; i < n; i++) cut.push(cut[i] + 1 + R.range(-0.32, 0.45)); const end = cut[n]; let last = '';
    for (let i = 0; i < n; i++) {
      const t0 = cut[i] / end, t1 = cut[i + 1] / end, two = !B.only && long > 105 && R() < 0.5, m = two ? R.range(0.4, 0.62) : 1, parts = two ? [[0, m - 2 / long], [m + 2 / long, 1]] : [[0, 1]];
      for (const [s0, s1] of parts) {
        let kind = B.only; if (!kind) for (let g = 0; g < 6; g++) { if (B.mix) kind = R.pick(B.mix); else { let r = R() * MIX.reduce((s, q) => s + q[1], 0); kind = MIX[0][0]; for (const [k, w] of MIX) { r -= w; if (r <= 0) { kind = k; break; } } } if (kind !== last) break; }
        last = kind; const wide = (t1 - t0) * len, gap = 1.1 / len;
        out.push({ block: B.id, kind: CROP[kind], name: kind, s0, s1, t0: t0 + gap, t1: t1 - gap, wide, long: long * (s1 - s0), at: (u, v) => P.at(lerp(s0, s1, u), lerp(t0 + gap, t1 - gap, v)) });
      }
    }
  }
  /* along the road to the city it is standing corn, but for a strip in four, so that corn is what one walks between */
  { const road = ROADS.plain; let i = 0; for (const s of out) if (Math.min(...outline(s).map(([x, z]) => seg(x, z, road))) < 15 && i++ % 4 !== 3) { s.name = i % 3 ? 'wheat' : 'barley'; s.kind = CROP[s.name]; } }
  /* flax in flower is two narrow strips in the whole plain: more, and from the cliff they were taken for ponds */
  for (const id of ['c1', 'e3']) { const s = out.filter((q) => q.block === id && q.s1 === 1 && Math.min(...outline(q).map(([x, z]) => seg(x, z, ROADS.plain))) > 30).sort((a, b) => a.wide - b.wide)[0]; if (s) { s.kind = CROP.flax; s.name = 'flax'; } }
  /* the corn the chapel stands in, the stubble the hollow rick stands on and the field that needs its scarecrow are what they must be */
  for (const [q, k] of [[AT.chapel, 'wheat'], [AT.rick, 'stubble'], [AT.crow, 'barley']]) for (const s of out) if (polyD(q.x, q.z, outline(s)) < 11) { s.kind = CROP[k]; s.name = k; }
  return out;
}
export const outline = (s, n = 8) => s.ring || (s.ring = [...Array.from({ length: n + 1 }, (_, i) => s.at(i / n, 0)), ...Array.from({ length: n + 1 }, (_, i) => s.at(1 - i / n, 1))]);
export const STRIPS = cutUp();
export const ring = (B) => { const P = patch(B), n = 8; return [...Array.from({ length: n + 1 }, (_, i) => P.at(0, i / n)), ...Array.from({ length: n + 1 }, (_, i) => P.at(1, 1 - i / n))]; };

/* ---------------- the hedges and the walls ----------------
   [{ kind, pts }], a point every six metres or so; broken at ways, at what stands among the fields, and by a gate now and then */
function bounded() {
  const out = [], run = (P0, P1, kind, R, at) => {
    const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) || 1, n = Math.max(1, Math.round(L / 6)); let cur = null, next = R.range(24, 50), d = 0;
    for (let i = 0; i <= n; i++) { const p = at(i / n), shut = kept(p[0], p[1], 1.2) || (d > next && d < next + 6); if (d > next + 6) next = d + R.range(38, 66); d += L / n; if (shut) { cur = null; continue; } if (!cur) out.push(cur = { kind, pts: [] }); cur.pts.push(p); }
  };
  for (const B of BLOCKS) {
    const P = patch(B), R = rng('coast:plain:hedge:' + B.id), off = 2.2 / Math.hypot(P.at(0, 0.5)[0] - P.at(1, 0.5)[0], P.at(0, 0.5)[1] - P.at(1, 0.5)[1]), o = 1.6 / P.a.len, line = (s) => (t) => { const a = P.at(0, t), b = P.at(1, t); return [lerp(a[0], b[0], s), lerp(a[1], b[1], s)]; }, end = (t) => (s) => { const a = P.at(s, Math.min(1, Math.max(0, t))), k = t < 0.5 ? P.at(s, 0.02) : P.at(s, 0.98), l = Math.hypot(a[0] - k[0], a[1] - k[1]) || 1; return [a[0] + (a[0] - k[0]) / l * 1.6, a[1] + (a[1] - k[1]) / l * 1.6]; };
    if (B.edge) run([0, 0], [P.a.len, 0], B.edge, R, line(-off)); if (B.open) continue;
    run([0, 0], [P.b.len, 0], 'hedge', R, line(1 + off)); const e0 = P.at(0, 0), e1 = P.at(1, 0), f0 = P.at(0, 1), f1 = P.at(1, 1); run(e0, e1, 'hedge', R, end(0)); run(f0, f1, 'hedge', R, end(1)); void o;
    /* and between some of its strips */
    for (const s of STRIPS) if (s.block === B.id && s.s0 === 0 && s.t0 > 0.05 && R() < 0.42) { const t = s.t0 - 1.1 / ((P.a.len + P.b.len) / 2); run(P.at(0, t), P.at(1, t), 'hedge', R, (u) => P.at(u, t)); }
  }
  /* the pastures under the cliff: a wall round each, with a way in on two of its sides */
  for (const p of PASTURES) for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), R = rng(p.id + i), at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; const g = i % 2 ? [0.5 - 2.6 / l, 0.5 + 2.6 / l] : null; const go = (t0, t1) => { const n = Math.max(1, Math.round((t1 - t0) * l / 6)), pts = []; for (let k = 0; k <= n; k++) { const q = at(lerp(t0, t1, k / n)), w = k && k < n ? R.range(-0.4, 0.4) : 0; pts.push([q[0] + w * (b[1] - a[1]) / l, q[1] - w * (b[0] - a[0]) / l]); } out.push({ kind: 'wall', pts }); }; if (g) { go(0, g[0]); go(g[1], 1); } else go(0, 1); }
  return out.filter((r) => r.pts.length > 1);
}
export const BOUNDS = bounded();

/* ---------------- the trees ----------------
   [x, z, kind, size, turn]: poplars along the road to the city, the orchards in rows, and one here and there in a hedge */
function planted() {
  const out = [], R = rng('coast:plain:trees'), put = (x, z, kind, k) => out.push([x, z, kind, k, R() * 6.283]);
  { const road = along(curve(ROADS.plain, 3)), n = Math.floor(road.len / 11.5); for (let i = 1; i < n; i++) { const a = road.at(i / n), b = road.at((i + 0.05) / n), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (const s of [-1, 1]) { const x = a[0] - (b[1] - a[1]) / l * s * 8.4, z = a[1] + (b[0] - a[0]) / l * s * 8.4; if (x < 44 && roadD(x, z) > 2.2) put(x, z, 'poplar', R.range(0.84, 1.16)); } } put(56, -424.5, 'poplar', 1.14); put(56, -395.5, 'poplar', 1.1); }   /* none within 45 m of the arch, and the last pair stand wide, to frame it */
  /* two short lines of them where a lane leaves the farms' road, and round the last hamlet from the sea's wind */
  for (const [a, b, n] of [[[-149, 60], [-141, 176], 11], [[84, 182 - 6], [214, 198 - 5], 12], [[142, 754], [212, 758], 9], [[-134, -318], [-126, -412], 9]]) for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); if (roadD(x, z) > 1.4) put(x, z, 'poplar', R.range(0.7, 0.95)); }
  for (const B of BLOCKS) if (B.only === 'orchard') { const P = patch(B), long = Math.hypot(P.at(0, 0.5)[0] - P.at(1, 0.5)[0], P.at(0, 0.5)[1] - P.at(1, 0.5)[1]), n = Math.round(P.a.len / 7), m = Math.round(long / 7); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = P.at((j + 0.5) / m, (i + 0.5) / n); if (!kept(p[0], p[1], 2) && R() > 0.06) put(p[0] + R.range(-0.5, 0.5), p[1] + R.range(-0.5, 0.5), 'apple', R.range(0.4, 0.52)); } }
  /* small orchards behind the hamlets */
  for (const [x0, z0, nx, nz] of [[-232, -524, 4, 2], [-30, -604, 5, 2], [66, 396, 5, 2], [-178, 262, 7, 3], [146, 708, 5, 2]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + i * 7 + R.range(-0.6, 0.6), z = z0 + j * 6.5 + R.range(-0.6, 0.6); if (roadD(x, z) > 2 && !KEEP.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 2)) put(x, z, 'apple', R.range(0.38, 0.5)); }
  for (const h of BOUNDS) if (h.kind === 'hedge') for (let i = 1; i < h.pts.length - 1; i++) if (R() < 0.2) put(h.pts[i][0], h.pts[i][1], R() < 0.62 ? 'oak' : 'ash', R.range(0.62, 1.02));
  return out;
}
/* ---------------- the woods and the great trees ----------------
   What the land between the fields had none of, and the key frame (OG-077) is full of: copses of ten to thirty, thick in the middle and open at
   the edge, and one great oak by itself here and there. An eighth of them have turned gold. `t[6]`: turned. They keep off the fields, the ways,
   the yards, the pastures' beasts, the river, the towns, and every place `KEEPOFF` names (Session 3758) */
const COPSES = 74, ALONE = 96, KEEPOFF = [[-284, -662, 34], [-20, -712, 34], [-48, -262, 34], [-60, -380, 20], [96, -720, 26]];
function woods() {
  const out = [], R = rng('coast:plain:woods'), rings = [...BLOCKS.map((B) => ring(B)), ...VINES.map((v) => v.poly), TERRACE.poly], walled = PASTURES.map((p) => p.poly), has = [];
  const free = (x, z, m) => x > -455 && x < 236 && z > -755 && z < 640 && riverD(x, z) > 16 + m && !kept(x, z, 3 + m) && polyD(x, z, NORTH) > 34 + m && polyD(x, z, SOUTH) > 34 + m && polyD(x, z, PORT) > 40 + m && !KEEPOFF.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + m)
    && !rings.some((p) => polyD(x, z, p) < 3.5 + m) && !walled.some((p) => polyD(x, z, p) < 2 + m), put = (x, z, kind, k, gold) => { if (has.some((h) => Math.hypot(h[0] - x, h[1] - z) < 3.4 * (k + h[2]) / 1.6)) return; has.push([x, z, k]); out.push([x, z, kind, k, R() * 6.283, undefined, gold]); };
  let left = COPSES, tries = 0; while (left && tries++ < 4000) { const x = R.range(-450, 230), z = R.range(-750, 635); if (!free(x, z, 6) || out.some((t) => t.mid && Math.hypot(t.mid[0] - x, t.mid[1] - z) < 38)) continue; left--; const n = Math.round(R.range(9, 26)), r = 4 + Math.sqrt(n) * 3.1, yaw = R() * 3.14, birch = R() < 0.3, gold = R() < 0.3; const n0 = out.length;
    for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, u = Math.cos(a) * d * 1.45, v = Math.sin(a) * d * 0.72, X = x + u * Math.cos(yaw) - v * Math.sin(yaw), Z = z + u * Math.sin(yaw) + v * Math.cos(yaw); if (free(X, Z, 0)) put(X, Z, R() < (birch ? 0.75 : 0.15) ? 'ash' : 'oak', R.range(0.7, 1.05) * (1.22 - 0.45 * d / r), R() < (gold ? 0.4 : 0.07)); }
    if (out.length > n0) out[n0].mid = [x, z]; }
  left = ALONE; tries = 0; while (left && tries++ < 4000) { const x = R.range(-450, 230), z = R.range(-750, 635); if (!free(x, z, 2) || has.some((h) => Math.hypot(h[0] - x, h[1] - z) < 22)) continue; left--; put(x, z, R() < 0.8 ? 'oak' : 'ash', R.range(1.05, 1.5), R() < 0.14); }
  return out;
}
export const TREES = [...planted(), ...woods()];
export const OLD = FIELDS;
