/* global THREE */
// The Standing Stones (Session 3483; the map's place 8, docs/regions/deepwood-road.md; backlog 4.4). The canon
// (docs/lore_canon.md): "deep in Deepwood Forest. A circle of tall standing stones older than the forest itself: the
// trees grew around them rather than through them. Touching the central stone restores a small amount of mana. Locals
// call them the Watchers. Nobody goes there at night." And the map: "No path goes there: off the road there is more
// than on it, and this is the wood's reward for leaving the road."
//
// What stands: thirteen places on a ring forty metres across, in the deepest of the close wood, on the most level
// ground within eighty metres of the map's point (three metres of fall across it; the land is as it lies). Eleven
// stones stand, seven to ten metres tall, slabs with their broad faces to the middle; three of them lean; one has
// broken at the knee and lies outward from its stump, grown over. A fourteenth, taller, stands in the middle. The
// gates' writing is worn into the faces that look inward, in what patches are left of it. Nothing small grows inside
// the ring and no great tree stands in it, so its ground is the one place in the deep wood that sees the sky; the great
// trees stand close round it, and the roots of the two nearest have run out to a stone each and taken hold.
//
// By day: shafts of the sun come down through the gap in the crowns, and motes hang in them.
// By night: a cold light lies low on the stones and on the ground between them, and the wood's own sound falls away
// as you come in (the open air's beds are held under: core/audio.js, `duck`). Both grow the longer you stay. Nothing
// attacks and nothing is new: it is only a place you would rather not stand in.
// The canon's rule: within `WELL.r` of the middle stone magicka comes back `WELL.k` times as fast (actors/player.js
// reads `p.well`), with a pale glow at the stone's foot and motes drawn from it to you while it fills.
//
// The Deepwood's definition is told of all this by one call (`standingStones`, at the foot of world/deepwood.js), as
// the lesser gate is. Everything a body can touch is solid as drawn, and a stone's top is stood on by whoever gets
// there. A chest stands inside the ring by the fallen stone's stump. Every number is a first guess.
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { greatsNear, trunkAt, footOf } from './trunks.js';
import { rng, smooth, lerp, fbm, distToPath } from '../core/util.js';

const TAU = Math.PI * 2;
/* `x`, `z`: the ring's middle. `R`: its radius. `n`: the places on it. `tall`: how tall a ring stone is, least and
   most; `mid`: the middle stone. `fallen`: which place's stone lies, and `lean`: which lean, and how far (radians,
   [toward the middle, along the ring]). `open`: no great tree stands nearer the middle than this, and `round`: from
   there out to here they stand as thick as the wood allows */
export const CIRCLE = { x: -520, z: -690, R: 20, n: 13, turn: 0.21, tall: [7, 10], mid: 13.5, fallen: 9, lean: { 2: [-0.11, 0.03], 6: [0.05, -0.1], 11: [0.13, 0.02] }, open: 27, round: 40, name: 'The Standing Stones' };
mapMark('deepwood', CIRCLE.name, CIRCLE.x, CIRCLE.z, 'stones', { side: 'n', at: 'among the Standing Stones', near: 50 });   /* on the Deepwood's map (world/mapmarks.js; Session 3492) */
/* THE CANON'S RULE, AND A GUESS: within `r` metres of the middle stone magicka comes back `k` times as fast */
export const WELL = { r: 3.2, k: 2 };
/* by night: how much of the open air's sound is held under inside the ring, on coming in and after `stay` seconds
   there; and how much the cold light grows over the same while */
export const NIGHT = { quiet: [0.7, 0.96], light: [1, 1.9], stay: 22, in: [CIRCLE.R + 6, CIRCLE.R - 5] };
/* the far glimpse from the road (the task's "one far glimpse of the tallest stone through the trees"): a lane of
   sight, not a path. From `from`, a point on the road 250 m north-east of Thorngate where it climbs out of the bend,
   to the middle stone, 470 m west, no tree or bush stands within a wedge about the straight line: `near` metres
   either side of it at the road, so that the stone shows for a dozen strides of walking and not for one, and `far` at
   the ring; and no great tree's trunk within `great` more (their crowns close over it: the line runs under them). The ground is as it was, and nothing is painted on it */
export const GLIMPSE = { from: [-58, -601], near: 7, far: 2.6, great: 2.5 };

const C = CIRCLE;
const GREYS = [0x77736a, 0x817c70, 0x6e6a62, 0x868175, 0x7a756b], PALE = 0xa09c8e, MOSS = [0x3f4f24, 0x46562a, 0x384821], LICHEN = 0x7f7c66, TURF = 0x40552a;
const BARK = [0x4e3f2e, 0x564432, 0x473a2b];

/* where each stone stands and what shape it is: worked out once, off a stream of its own, and the same always. `ya` is
   a stone's own turn: its broad inner face looks along (-sin ya, -cos ya), as a body's front does. `w`, `d`: half its
   width along the ring and half its depth; `h` its height; `lean` [toward the middle, along the ring] */
let LIST = null;
export function stones() {
  if (LIST) return LIST;
  const R = rng('standing-stones'), out = [];
  for (let i = 0; i < C.n; i++) {
    const a = (i + R.range(-0.14, 0.14)) / C.n * TAU + C.turn, r = C.R + R.range(-0.6, 0.6);
    const s = { i, a, x: C.x + Math.sin(a) * r, z: C.z + Math.cos(a) * r, ya: a + R.range(-0.22, 0.22), w: R.range(1.2, 1.75), d: R.range(0.55, 0.8), h: R.range(C.tall[0], C.tall[1]), lean: [R.range(-0.025, 0.025), R.range(-0.025, 0.025)], ph: R.range(0, TAU), tw: R.range(-0.16, 0.16), slant: R.range(0.35, 1) * (R() < 0.5 ? -1 : 1), cut: R.range(0.25, 0.7), sh0: R.range(0.58, 0.84), hue: Math.floor(R() * GREYS.length) };
    if (C.lean[i]) s.lean = C.lean[i];
    if (i === C.fallen) { s.stump = true; s.full = s.h; s.h = 1.7; s.slant = 0.9; s.cut = 0.3; s.sh0 = 0.3; }
    out.push(s);
  }
  out.push({ i: 'mid', mid: true, a: 0, x: C.x, z: C.z, ya: 0.5, w: 1.0, d: 0.82, h: C.mid, lean: [0.012, -0.018], ph: 1.3, tw: 0.2, slant: 0.45, cut: 0.62, sh0: 0.8, hue: 2 });
  return (LIST = out);
}
/* the stone that lies: from its stump outward, a little askew. Its middle, its whole length as it is drawn (`len`,
   of which the first `butt` is what stood in the ground), its half width and half depth, its turn */
export function lying() {
  const s = stones()[C.fallen], yaw = s.ya + 0.24, tall = s.full - 1.6, butt = -TS[0] * tall, len = tall + butt, off = 1.0 + len / 2;
  return { s, yaw, len, tall, butt, x: s.x + Math.sin(yaw) * off, z: s.z + Math.cos(yaw) * off, hw: s.w * 0.92, hd: s.d };
}
/* the chest: inside the ring before the fallen stone's stump, facing the middle, where one who has come in stands */
export function chestAt() {
  const s = stones()[C.fallen], r = C.R - 5.2, a = s.a - 0.13;
  return { x: C.x + Math.sin(a) * r, z: C.z + Math.cos(a) * r, yaw: a };
}
/* where the jump-ins stand: at the ring's edge in the gap between two stones on its north-west, the middle stone ahead */
export function standAt() {
  const L = stones(), a = (L[7].a + L[8].a) / 2, r = C.R + 4.5, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r;
  return [x, z, Math.atan2(-(C.x - x), -(C.z - z))];
}

const far = (x, z) => Math.abs(x - C.x) > 60 || Math.abs(z - C.z) > 60;
/* metres from the nearest stone's foot (the lying one counted along its length), or a great way */
function stoneDist(x, z) {
  let m = 1e9; for (const s of stones()) m = Math.min(m, Math.hypot(x - s.x, z - s.z));
  const F = lying(), dx = x - F.x, dz = z - F.z, t = Math.max(-F.len / 2, Math.min(F.len / 2, dx * Math.sin(F.yaw) + dz * Math.cos(F.yaw)));
  return Math.min(m, Math.hypot(dx - Math.sin(F.yaw) * t, dz - Math.cos(F.yaw) * t));
}
/* the lane of sight from the road: how far a place is outside its wedge (under 0 inside it), or a great way */
const LANE = [{ x: GLIMPSE.from[0], z: GLIMPSE.from[1], t: 0 }, { x: C.x, z: C.z, t: 1 }];
function laneOut(x, z) {
  if (x > GLIMPSE.from[0] + 24 || x < C.x - 12 || z < C.z - 24 || z > GLIMPSE.from[1] + 24) return 1e9;
  const [d, t] = distToPath(LANE, x, z);
  return d - lerp(GLIMPSE.near, GLIMPSE.far, t);
}
/* 0..1: where the wood's small trees and bushes may grow. None inside the ring, none in a stone, none on the lane */
export function ringClear(x, z) {
  let k = smooth(0, 2, laneOut(x, z));
  if (far(x, z)) return k;
  k *= smooth(C.R + 0.5, C.R + 3.5, Math.hypot(x - C.x, z - C.z));
  return k * smooth(2.4, 3.6, stoneDist(x, z));
}
/* how likely a great tree is (world/greatwood.js gives `g`): none in the ring, in a stone or by the chest; and round
   the ring, where the wood would have had any at all, as thick as it grows */
export function ringGreat(g, x, z) {
  if (g <= 0) return 0;
  g *= smooth(GLIMPSE.great, GLIMPSE.great + 5, laneOut(x, z));
  if (far(x, z)) return g;
  const d = Math.hypot(x - C.x, z - C.z), ch = chestAt();
  if (d < C.open || stoneDist(x, z) < 4.6 || Math.hypot(x - ch.x, z - ch.z) < 7.5) return 0;
  return d < C.round ? Math.max(g, 0.97) : g;
}

/* ---- a stone, in the Mesher's own frame: its foot's middle at the origin, + x along the ring, - z toward the middle.
   A rough slab of ten sides, in bands: it narrows as it rises, turns a little, leans, swells and thins as weathered
   rock does, and ends in a shoulder cut aslant. Its skin's colour runs from corner to corner (grey, lichen, moss) */
const TS = [-0.16, 0, 0.05, 0.16, 0.3, 0.45, 0.6, 0.74, 0.86, 0.95, 1], NS = 10, LAST = TS.length - 1;
/* round the section: a slab with its corners worn off; side 0 is the inner face and side 5 the outer */
const SEC = Array.from({ length: NS }, (_, j) => { const th = (-108 + j * 36) * Math.PI / 180, c = Math.cos(th), n = Math.sin(th); return [Math.sign(c) * Math.abs(c) ** 0.55, Math.sign(n) * Math.abs(n) ** 0.55]; });
function ringOf(s, k) {
  const t = TS[k], u = Math.max(t, 0), sh = smooth(s.sh0, 1, u);
  const w = s.w * (1 + 0.12 * Math.exp(-u * 12)) * (1 - 0.2 * u ** 1.5) * (1 + 0.08 * Math.sin(u * 5 + s.ph)) * (1 - s.cut * sh ** 1.6);
  const d = s.d * (1 + 0.14 * Math.exp(-u * 12)) * (1 - 0.3 * u ** 1.3) * (1 + 0.1 * Math.sin(u * 4.1 + s.ph * 1.7)) * (1 - s.cut * 0.7 * sh ** 1.6);
  const tw = s.tw * u, c = Math.cos(tw), n = Math.sin(tw), y = t * s.h, ox = s.lean[1] * y + s.slant * s.w * 0.55 * sh, oz = -s.lean[0] * y;
  return SEC.map(([a, b], j) => {
    const rough = 1 + 0.11 * fbm(j * 1.31 + s.ph * 2, k * 0.83 + s.ph, 2, 97) * (j === 0 || j === 1 ? 0.35 : 1), px = a * w * rough, pz = b * d * rough;
    return [ox + px * c - pz * n, y + (k === LAST ? s.slant * a * 0.3 - 0.1 * Math.abs(b) : 0), oz + px * n + pz * c];
  });
}
function face(M, a, b, c, d, ref, ca, cb, cc, cd) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2], out = nx * mx + ny * my + nz * mz > 0;
  if (typeof ca === 'number' || ca === undefined) { const k = [ca ?? 1, cb ?? 1, cc ?? 1, cd ?? 1]; if (out) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(b, a, d, c, k[1], k[0], k[3], k[2]); }
  else if (out) M.quadRGB(a, b, c, d, ca, cb, cc, cd); else M.quadRGB(b, a, d, c, cb, ca, cd, cc);
}
const LIN = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, MIX = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const GREY_L = GREYS.map(LIN), MOSS_L = MOSS.map(LIN), LICHEN_L = LIN(LICHEN), PALE_L = LIN(PALE);
/* `over`: 0 for one that stands, 1 for the one that lies and is grown over. `script`: which faces carry the writing
   (-1 the inner, 1 the outer) */
function stone(M, s, R, over = 0, script = [-1]) {
  const rings = TS.map((_, k) => ringOf(s, k)), top = rings[LAST];
  const mid = (k) => { const q = rings[k]; let x = 0, y = 0, z = 0; for (const p of q) { x += p[0] / NS; y += p[1] / NS; z += p[2] / NS; } return [x, y, z]; };
  /* a corner's colour: the stone's grey, two tones of it in drifts; lichen in pale patches higher up; moss low on the
     side away from the middle and creeping up it, and nearly all over one that lies; dark at the foot, where it is
     damp, and streaked down from the top */
  const tint = (k, j) => {
    const u = Math.max(TS[k], 0) * (s.stump ? 0.18 : 1), n = fbm(j * 0.9 + s.ph * 3, k * 0.7 + s.ph, 2, 91) * 0.5 + 0.5, n2 = fbm(j * 1.9 + s.ph, k * 1.6 + 7, 2, 93) * 0.5 + 0.5, outer = SEC[j % NS][1];
    let c = MIX(GREY_L[s.hue], GREY_L[(s.hue + 2) % GREY_L.length], smooth(0.35, 0.7, n)); if (s.mid) c = MIX(c, PALE_L, 0.7);
    c = MIX(c, LICHEN_L, smooth(0.52, 0.78, n2) * smooth(0.12, 0.4, u) * 0.75);
    const m = over ? smooth(0.38, 0.66, n) * 0.85 + (j % NS < 2 ? 0.2 : 0) : smooth(0.42, 0.1, u - 0.16 * outer - 0.22 * (n - 0.5)) * (0.45 + 0.55 * smooth(-0.6, 0.6, outer)) + smooth(0.9, 1, u) * 0.7;
    c = MIX(c, MOSS_L[(j + s.hue) % MOSS_L.length], Math.min(1, m) * 0.9);
    const k0 = (0.6 + 0.4 * smooth(0, 0.22, u)) * (0.9 + 0.16 * Math.sin(j * 2.2 + s.ph * 2) * (1 - u));
    return [c[0] * k0, c[1] * k0, c[2] * k0];
  };
  M.ink(0xffffff, SURF.plain, 0);
  for (let k = 0; k < LAST; k++) {
    const a = rings[k], b = rings[k + 1], ref = mid(k);
    for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; face(M, a[j], a[j1], b[j1], b[j], ref, tint(k, j), tint(k, j1), tint(k + 1, j1), tint(k + 1, j)); }
  }
  /* the top: moss and lichen on what faces the sky */
  { const c = mid(LAST); c[1] += 0.08; for (let j = 0; j < NS; j++) { M.ink(j % 3 ? MOSS[j % MOSS.length] : LICHEN, SURF.plain, 0.12); M.tri(top[j], c, top[(j + 1) % NS]); } }
  /* the gates' writing, worn: what is left of one column of it on a face, in patches, a little proud of the stone so
     that it is drawn over it. Each patch lies within one band, where the face is all but flat */
  for (const sd of script) {
    const j = sd < 0 ? 0 : 5, j1 = j + 1, hw = s.mid ? 0.3 : 0.21;
    for (const k of [3, 4, 5]) {
      if (R() < (over ? 0.6 : 0.3)) continue;
      const a = rings[k], b = rings[k + 1], y0 = a[j][1], y1 = b[j][1], lo = Math.max(1.0, y0 + R.range(0.08, 0.5)), hi = Math.min(y1 - R.range(0.1, 0.6), s.mid ? 6.4 : 4.9);
      if (hi - lo < 0.5) continue;
      const P = (side, y) => {
        const f = (y - y0) / (y1 - y0), ax = lerp(a[j][0], a[j1][0], 0.5), az = lerp(a[j][2], a[j1][2], 0.5), bx = lerp(b[j][0], b[j1][0], 0.5), bz = lerp(b[j][2], b[j1][2], 0.5);
        const ex = a[j1][0] - a[j][0], ez = a[j1][2] - a[j][2], el = Math.hypot(ex, ez) || 1;
        return [lerp(ax, bx, f) + ex / el * side * hw, y, lerp(az, bz, f) + ez / el * side * hw + sd * 0.045];
      };
      /* the cut's ground is drawn at six tenths of its colour (world/kit.js): handed the stone's own colour over that, the patch is no panel, only the strokes */
      const ca = tint(k, j), cb = tint(k + 1, j), cc = [0, 1, 2].map((q) => (ca[q] + cb[q]) / 2 / 0.6);
      M.ink(0xffffff, SURF.etched, 0); face(M, P(-1, lo), P(1, lo), P(1, hi), P(-1, hi), [0, (lo + hi) / 2, 0], cc, cc, cc, cc);
    }
  }
  return rings;
}
/* a stone's solids and its top, from its rings: a box to each band, measured in the band's own turned frame and a
   little inside its worn corners, and on top a floor to the outline of its head */
function solid(zone, s, y, rings) {
  const c = Math.cos(s.ya), n = Math.sin(s.ya), W = (lx, lz) => [s.x + lx * c + lz * n, s.z - lx * n + lz * c];
  for (let k = 1; k < LAST; k++) {
    const tw = s.tw * (Math.max(TS[k], 0) + TS[k + 1]) / 2, tc = Math.cos(tw), tn = Math.sin(tw);
    /* (each ring's own middle is taken first, so that a band of one that leans is as wide as the stone and no wider) */
    const span = (ring, i) => { const v = ring.map((p) => (i ? -p[0] * tn + p[2] * tc : p[0] * tc + p[2] * tn)); return [(Math.max(...v) + Math.min(...v)) / 2, (Math.max(...v) - Math.min(...v)) / 2]; };
    const ax = span(rings[k], 0), bx = span(rings[k + 1], 0), az = span(rings[k], 1), bz = span(rings[k + 1], 1);
    const mx = (ax[0] + bx[0]) / 2, mz = (az[0] + bz[0]) / 2, hx = (ax[1] + bx[1]) / 2 * 0.94, hz = (az[1] + bz[1]) / 2 * 0.92, [wx, wz] = W(mx * tc - mz * tn, mx * tn + mz * tc);
    zone.box(wx, wz, hx, hz, s.ya + tw, k === 1 ? y - 1.5 : y + rings[k][0][1], y + Math.min(...rings[k + 1].map((p) => p[1])) - (k === LAST - 1 ? 0.05 : 0));
  }
  const head = rings[LAST - 1], top = rings[LAST], hy = top.reduce((m, p) => m + p[1] / NS, 0);
  let mx = 0, mz = 0; for (const p of head) { mx += p[0] / NS; mz += p[2] / NS; }
  zone.prism(head.map((p, j) => W(lerp(mx, (p[0] + top[j][0]) / 2, 0.95), lerp(mz, (p[2] + top[j][2]) / 2, 0.95))), undefined, undefined, y + hy);
}

/* a root: a tube along `pts` ([x, y, z] each, the world's), `r0` thick at its first point and `r1` at its last */
function root(M, pts, r0, r1, hex, mossHex) {
  const N = 5, ring = (i) => {
    const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], t = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    const side = new THREE.Vector3(t.z, 0, -t.x); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const up = new THREE.Vector3().crossVectors(side, t).normalize();
    const r = lerp(r0, r1, i / (pts.length - 1)), out = [];
    for (let j = 0; j < N; j++) { const a = j / N * TAU; out.push([p[0] + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r, p[1] + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r, p[2] + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r]); }
    return out;
  };
  let a = ring(0);
  for (let i = 1; i < pts.length; i++) {
    const b = ring(i), ref = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2, (pts[i][2] + pts[i - 1][2]) / 2];
    for (let j = 0; j < N; j++) { const j1 = (j + 1) % N; M.ink(j === 1 || j === 2 ? mossHex : hex, SURF.wood, 0.12); face(M, a[j], a[j1], b[j1], b[j], ref, 0.8, 0.8, 0.85, 0.85); }
    a = b;
  }
}

/* ---- the lights: one mesh, added over what is there. `aK` says which light a corner is of (0 the cold light of the
   night, 1 the middle stone's own), `aA` how much of it */
const LIGHT_V = 'attribute float aA; attribute float aK; varying float vA; varying float vK; void main() { vA = aA; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const LIGHT_F = 'uniform float uCold; uniform float uWell; uniform vec3 uColdC; uniform vec3 uWellC; varying float vA; varying float vK; void main() { float a = vA * vA; gl_FragColor = vec4(mix(uColdC * uCold, uWellC * uWell, step(0.5, vK)) * a, 1.0); }';
const SHAFT_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SHAFT_F = 'uniform float uK; varying vec2 vUv; void main() { float x = 1.0 - abs(vUv.x * 2.0 - 1.0); float a = x * x * (3.0 - 2.0 * x) * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.45, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * a * uK, 1.0); }';
/* the shafts: where each comes to ground, [metres east and south of the middle, half its width] */
const SHAFTS = [[-7, -4, 1.7], [3, -9, 1.2], [8, 2, 2.1], [-2, 6, 1.4], [-11, 5, 1.1], [5, 11, 1.5], [12, -8, 1.0]];
export const DAY = { shaft: 0.085, long: 27 };

let light = null, shafts = null, state = { stay: 0, duck: 0, well: 0, cold: 0, shaft: 0 }, midY = 0;
const _l = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Vector3(), _c = new THREE.Vector3();

function build(g, zone) {
  const M = new Mesher(3483), R = rng('standing-stones:build'), L = stones(), out = { chests: [], fires: [], spots: [] };
  const lp = [], la = [], lk = [], li = [];   /* the lights' corners */
  const lq = (a, b, c, d, aa, ab, ac, ad, k) => { const n = lp.length / 3; lp.push(...a, ...b, ...c, ...d); la.push(aa, ab, ac, ad); lk.push(k, k, k, k); li.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const s of L) {
    const y = heightAt(s.x, s.z) - 0.05; s.y = y;
    M.at(s.x, y, s.z, s.ya);
    const rings = stone(M, s, R, 0, s.mid ? [-1, 1] : s.stump ? [] : [-1]);
    solid(zone, s, y, rings);
    /* the cold light: a skirt round its foot, brightest at the ground and gone by two and a half metres; and round the
       middle stone, higher, its own */
    const c = Math.cos(s.ya), n = Math.sin(s.ya), W = (p, push) => { const l = Math.hypot(p[0], p[2]) || 1, px = p[0] * (1 + push / l), pz = p[2] * (1 + push / l); return [s.x + px * c + pz * n, y + p[1], s.z - px * n + pz * c]; };
    const band = (k0, k1, a0, a1, kind, push) => { const a = rings[k0], b = rings[k1]; for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS; lq(W(a[j], push), W(a[j1], push), W(b[j1], push), W(b[j], push), a0, a0, a1, a1, kind); } };
    if (!s.stump) { band(1, 2, 1, 0.88, 0, 0.02); band(2, 3, 0.88, 0.5, 0, 0.02); band(3, 4, 0.5, 0, 0, 0.02); }
    if (s.mid) { midY = y; band(1, 2, 1, 0.95, 1, 0.03); band(2, 3, 0.95, 0.7, 1, 0.03); band(3, 4, 0.7, 0.4, 1, 0.03); band(4, 5, 0.4, 0, 1, 0.03); }
  }
  /* ---- the one that lies: the same stone laid outward from its stump along the ground as it falls away, sunk a
     third into it and grown over */
  {
    const F = lying(), s = F.s, half = F.len / 2, sy = Math.sin(F.yaw), cy = Math.cos(F.yaw);
    const y0 = heightAt(F.x - sy * half, F.z - cy * half), y1 = heightAt(F.x + sy * half, F.z + cy * half), pitch = Math.atan2(y1 - y0, F.len), sunk = 0.28;
    const body = { ...s, h: F.tall, w: F.hw, d: F.hd, lean: [0, 0], stump: false, slant: 0.3, cut: 0.5, sh0: 0.7, tw: 0.05 };
    /* stood, the stone's height runs up y and its inner face looks along - z: turned a quarter about x, its height
       runs out along + z and its inner face looks at the sky */
    M.m.makeRotationY(F.yaw).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - pitch)).setPosition(F.x - sy * (half - F.butt), lerp(y0, y1, F.butt / F.len) + F.hd - sunk, F.z - cy * (half - F.butt));
    stone(M, body, R, 1, [-1]);
    const top = (lx, lz) => lerp(y0, y1, (lz + half) / F.len) + F.hd * 2 - sunk - 0.08;
    zone.box(F.x, F.z, F.hw * 0.92, half * 0.97, F.yaw, Math.min(y0, y1) - 1.5, Math.max(y0, y1) + F.hd * 2 - sunk - 0.1);
    zone.floor(F.x, F.z, F.hw * 0.92, half * 0.97, F.yaw, top);
    /* turf come up over its edges, and what broke off as it fell */
    M.at(0, 0, 0);
    for (let i = 0; i < 7; i++) { const t = R.range(-half, half), sd = R() < 0.5 ? -1 : 1, x = F.x + sy * t + cy * sd * (F.hw + 0.1), z = F.z + cy * t - sy * sd * (F.hw + 0.1), r = R.range(0.5, 0.95); M.ink(TURF, SURF.plain, 0.14).drum(x, heightAt(x, z) - 0.25, z, r, r * 0.35, R.range(0.5, 0.8), 6, true); }
    for (let i = 0; i < 5; i++) { const x = s.x + sy * R.range(0.6, 2.4) + R.range(-1.2, 1.2), z = s.z + cy * R.range(0.6, 2.4) + R.range(-1.2, 1.2), r = R.range(0.25, 0.5); M.ink(GREYS[i % GREYS.length], SURF.plain, 0.14).box(x, heightAt(x, z) + r * 0.3, z, r, r * 0.55, r * 0.8, R.range(0, 3), 0.7); }
  }
  /* ---- the roots: the two stones with a great tree nearest them. From each tree's foot three roots run over the
     ground to the stone and up its outer face, and one goes round its edge */
  M.at(0, 0, 0);
  const grips = L.filter((s) => !s.mid && !s.stump).map((s) => ({ s, g: greatsNear(s.x, s.z, 13)[0] })).filter((q) => q.g).sort((p, q) => Math.hypot(p.g.x - p.s.x, p.g.z - p.s.z) - Math.hypot(q.g.x - q.s.x, q.g.z - q.s.z));
  const taken = new Set(), gripped = [];
  for (const { s, g: tree } of grips) {
    if (gripped.length >= 2 || taken.has(tree)) continue; taken.add(tree); gripped.push(s.i);
    const fy = footOf(tree), tr = trunkAt(tree, fy + 0.7), dx = s.x - tr.x, dz = s.z - tr.z, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, c = Math.cos(s.ya), n = Math.sin(s.ya);
    const W = (lx, ly, lz) => [s.x + lx * c + lz * n, s.y + ly, s.z - lx * n + lz * c];
    for (let i = 0; i < 3; i++) {
      const sd = i - 1, hex = BARK[i % BARK.length], pts = [];
      /* out of the trunk's flare, down to the ground and along it, wandering */
      const a0 = Math.atan2(uz, ux) + sd * 0.5; pts.push([tr.x + Math.cos(a0) * tr.r * 0.8, fy + 1.0 - 0.2 * Math.abs(sd), tr.z + Math.sin(a0) * tr.r * 0.8]);
      const ex = s.w * 0.55 * sd + R.range(-0.2, 0.2), end = W(ex, 0, s.d * 1.12), steps = Math.max(4, Math.round(dl / 1.1));
      for (let q = 1; q < steps; q++) { const f = q / steps, wob = Math.sin(f * Math.PI) * (sd * 1.1 + 0.5 * Math.sin(f * 7 + i * 2)) + R.range(-0.2, 0.2); const x = lerp(pts[0][0], end[0], f) - uz * wob, z = lerp(pts[0][2], end[2], f) + ux * wob; pts.push([x, heightAt(x, z) + 0.02 + 0.13 * Math.sin(f * 11 + i * 2.1) + 0.5 * (1 - f) ** 3, z]); }
      /* and up the outer face of the stone; the middle one highest; an outer one turns round the stone's edge */
      const up = sd === 0 ? R.range(2.6, 3.4) : R.range(1.3, 2.1), rk = (y) => 1 - 0.1 * y / s.h;
      pts.push(W(ex, 0.25, s.d * 1.15), W(ex * 0.9, up * 0.5, s.d * rk(up * 0.5) + 0.13 - s.lean[0] * up * 0.5), sd === 0 ? W(ex + 0.25, up, s.d * rk(up) + 0.08 - s.lean[0] * up) : W(sd * (s.w * rk(up) * 0.98 + 0.1), up, s.d * 0.3 - s.lean[0] * up));
      root(M, pts, 0.42 - 0.07 * Math.abs(sd), 0.08, hex, MOSS[i % MOSS.length]);
    }
  }
  g.add(M.mesh('deepwood:standing-stones'));

  /* ---- the cold light on the ground: a sheet at the height of the grass, brightest at the stones' feet */
  {
    const RN = 9, SG = 40, r1 = C.R + 3.5, at = (i, j) => { const r = i / RN * r1, a = j / SG * TAU, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; return [x, heightAt(x, z) + 0.3, z]; };
    const al = (i) => { const r = i / RN * r1; return 0.8 * smooth(r1, C.R - 4, r); };
    for (let i = 0; i < RN; i++) for (let j = 0; j < SG; j++) lq(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), al(i) * 0.6, al(i + 1) * 0.6, al(i + 1) * 0.6, al(i) * 0.6, 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); geo.setAttribute('aA', new THREE.Float32BufferAttribute(la, 1)); geo.setAttribute('aK', new THREE.Float32BufferAttribute(lk, 1)); geo.setIndex(li);
    light = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uCold: { value: 0 }, uWell: { value: 0 }, uColdC: { value: new THREE.Vector3(0.02, 0.043, 0.075) }, uWellC: { value: new THREE.Vector3(0.16, 0.24, 0.36) } }, vertexShader: LIGHT_V, fragmentShader: LIGHT_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    light.name = 'deepwood:stones-glint';   /* (a name tools/solid.mjs passes over: it is light, and nothing to walk into) */ light.renderOrder = 6; light.frustumCulled = false; g.add(light);
  }
  /* ---- the shafts of the sun: a card each, stood along the sun's own line every frame and turned to whoever looks */
  {
    const n = SHAFTS.length, geo = new THREE.BufferGeometry(), uv = [], idx = [];
    for (let i = 0; i < n; i++) { uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    shafts = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, vertexShader: SHAFT_V, fragmentShader: SHAFT_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    shafts.name = 'deepwood:stones-skyshafts'; shafts.renderOrder = 7; shafts.frustumCulled = false; shafts.visible = false; g.add(shafts);
    shafts.userData.feet = SHAFTS.map(([dx, dz, w]) => [C.x + dx, heightAt(C.x + dx, C.z + dz), C.z + dz, w]);
  }
  const ch = chestAt(); out.chests.push({ id: 'dw-stones', x: ch.x, z: ch.z, yaw: ch.yaw, reach: 2 });
  Circle.built = { gripped, n: L.length };
  return out;
}

export const Circle = {
  built: null,
  get state() { return state; },
  /* how near the middle stone a place is, 0 to 1: whole within `WELL.r`, gone a metre and a half beyond */
  wellAt(x, z) { return smooth(WELL.r + 1.5, WELL.r, Math.hypot(x - C.x, z - C.z)); },
  /* every frame, wherever you are (main.js): `p` the player, or nothing while the game is not running; `night` 0 to 1 */
  update(dt, t, p, night) {
    const here = G.zone === 'deepwood' && !!light, pl = G.player;
    if (!here) { if (pl && pl.well) pl.well = 1; if (state.duck) { state.duck = 0; if (G.sound && G.sound.duck) G.sound.duck(0); } state.stay = 0; return; }
    const pos = pl.pos, d = Math.hypot(pos.x - C.x, pos.z - C.z), inside = smooth(NIGHT.in[0], NIGHT.in[1], d);
    /* the well: the middle stone gives magicka back faster to one who stands by it */
    const near = d < 12 ? this.wellAt(pos.x, pos.z) : 0, filling = near > 0 && pl.mp < pl.mpMax - 0.01 && !pl.dead;
    pl.well = 1 + (WELL.k - 1) * near;
    state.well += ((filling ? 1 : near > 0 ? 0.5 : 0.22) - state.well) * Math.min(1, dt * 2.5);
    if (p && filling && G.fx && Math.random() < dt * 14) {
      /* motes out of the stone, drawn to you */
      const a = Math.random() * TAU, y0 = midY + 0.4 + Math.random() * 3.2, sx = C.x + Math.cos(a) * 0.95, sz = C.z + Math.sin(a) * 0.95, life = 0.7 + Math.random() * 0.4;
      G.fx.glow.emit(sx, y0, sz, (pos.x - sx) / life, (pos.y + 1.1 - y0) / life, (pos.z - sz) / life, life, 0.05 + Math.random() * 0.04, 0.9, 1.3, 2.1, 0.9, 0, 0);
      if (Math.random() < 0.4) G.fx.glow.emit(pos.x + (Math.random() - 0.5) * 0.7, pos.y + 0.3 + Math.random() * 1.3, pos.z + (Math.random() - 0.5) * 0.7, 0, 0.5, 0, 0.6, 0.045, 0.9, 1.3, 2.1, 0.8, 0, 0);
    }
    /* the night: the longer you stay inside, the colder the light and the quieter the wood */
    state.stay = night > 0.5 && inside > 0.5 && p ? Math.min(1, state.stay + dt / NIGHT.stay) : Math.max(0, state.stay - dt / 6);
    const cold = night * lerp(NIGHT.light[0], NIGHT.light[1], state.stay) * (0.86 + 0.14 * Math.sin(t * 0.43) * Math.sin(t * 0.17 + 1));
    state.cold = cold; light.material.uniforms.uCold.value = cold; light.material.uniforms.uWell.value = state.well * (0.75 + 0.25 * Math.sin(t * 1.3)) * (0.55 + 0.45 * night);
    const duck = night * inside * lerp(NIGHT.quiet[0], NIGHT.quiet[1], state.stay);
    if (duck > 0.004 || state.duck) { state.duck = duck > 0.004 ? duck : 0; if (G.sound && G.sound.duck) G.sound.duck(state.duck); }
    /* the day: the shafts, along the sun's own line, and motes hung in them */
    const sun = G.sky && G.sky.sunDir, cloud = G.weather && G.weather.now ? Math.max(G.weather.now.cloud || 0, G.weather.now.rain || 0) : 0;
    const k = sun && d < 260 ? (1 - night) * smooth(0.2, 0.42, sun.y) * (1 - 0.85 * cloud) : 0;
    state.shaft = k; shafts.visible = k > 0.01;
    if (shafts.visible) {
      shafts.material.uniforms.uK.value = DAY.shaft * k;
      const P = shafts.geometry.attributes.position, cam = G.camera.position, len = Math.min(DAY.long / Math.max(sun.y, 0.2), 90);
      _l.copy(sun).normalize();
      shafts.userData.feet.forEach(([x, y, z, w], i) => {
        _m.set(x + _l.x * len * 0.5, y + _l.y * len * 0.5, z + _l.z * len * 0.5); _c.copy(cam).sub(_m); _s.crossVectors(_l, _c).normalize().multiplyScalar(w);
        const bx = x - _l.x * 1.5, by = y - _l.y * 1.5, bz = z - _l.z * 1.5, tx = x + _l.x * len, ty = y + _l.y * len, tz = z + _l.z * len;
        P.setXYZ(i * 4, bx - _s.x, by - _s.y, bz - _s.z); P.setXYZ(i * 4 + 1, bx + _s.x, by + _s.y, bz + _s.z); P.setXYZ(i * 4 + 2, tx + _s.x * 1.5, ty + _s.y * 1.5, tz + _s.z * 1.5); P.setXYZ(i * 4 + 3, tx - _s.x * 1.5, ty - _s.y * 1.5, tz - _s.z * 1.5);
      });
      P.needsUpdate = true;
      if (p && d < 60 && G.fx && Math.random() < dt * 9 * k) { const f = shafts.userData.feet[Math.floor(Math.random() * SHAFTS.length)], u = Math.random() * 9; G.fx.soft.emit(f[0] + _l.x * u + (Math.random() - 0.5) * f[3], f[1] + _l.y * u + 0.3, f[2] + _l.z * u + (Math.random() - 0.5) * f[3], 0, 0.015, 0, 6, 0.03, 1.7, 1.5, 1.0, 0.55, 0, 0); }
    }
  },
};

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js, as the lesser gate's): what is built, the
   bare earth at the stones' feet, the ring kept clear of trees, its name, and where the map's point truly is */
export function standingStones(def) {
  const build0 = def.build, paint0 = def.paint, forest0 = def.forest, great0 = def.flora.great;
  def.build = function* (g, zone) {
    const out = yield* build0(g, zone); yield; const mine = build(g, zone);
    /* its chest is put before the crag's, which is filled last (world/deepwood.js): a chest's fill is its own */
    out.chests = [...mine.chests, ...(out.chests || [])];
    return out;
  };
  def.paint = function* (g, T) {
    yield* paint0(g, T); yield;
    for (const s of stones()) T.disc(s.x, s.z, s.mid ? 3.4 : 2.3, '#004800', 2);
    const F = lying(); T.disc(F.x, F.z, 2.2, '#003000', 2);
  };
  def.forest = (x, z, h) => { const k = ringClear(x, z); return k > 0 ? forest0(x, z, h) * k : 0; };
  def.flora = { ...def.flora, great: (x, z) => ringGreat(great0(x, z), x, z) };
  def.names = [...(def.names || []), [C.x, C.z, 34, C.name]];
  def.places = { ...def.places, stones: { x: C.x, z: C.z } };
  return def;
}
