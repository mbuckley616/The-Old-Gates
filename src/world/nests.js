/* global THREE */
// The spiders' nests of the Deepwood (Session 3449). Michael, 23 Dec 2026: "Seeing a large spider web with a few animal
// carcasses / human bodies webbed up on them should make you want to run in the opposite direction."
/* Four of them, deep in the close wood and far from the road, every pack's round, every camp and every jump-in but
   their own (found by a script, thrown away, as the most level ground with four great trees or more within sixteen
   metres that is 130 m from the road, 85 m from a pack's round and 90 m from another jump-in's standing ground).
   A nest is where it is by what grows there: its place here is a point, and when the wood has been grown it takes
   the pair of great trees nearest that point that stand ten to twenty-six metres apart and strings its great web
   between them, and lesser ones between their neighbours. So a nest is never left hanging in the air by a tree
   that another session's change has moved. In the great web hang what it has caught: deer, a boar, and two or three
   the size of a person. The trunks are wound with silk, lines run off to the trees about, the ground under it is
   strewn with bones, and round it lie sheets of old web that hold the feet (`MIRE`): a walker in one goes at under
   half their pace, which is where a spider wants them. Nothing here is solid: a web is walked through.
   One to three spiders keep each (actors/spider.js): one on the ground under the web, the others head-down on the
   trunks to either side of the way in, which is how the ambush from above is met. They are rows of this file's own
   (`spiderRows`, which actors/foes.js adds to the Deepwood's table), not of the region's `foes`: the great trees keep
   off everyone in that list (world/greatwood.js), and a spider lives on one. They stand at their nests by day and by
   night, and are back when the wood's other keepers are (a rest). The west nest, the largest, holds a chest.
   Every number is a first guess. */
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { trunkAt, footOf, greatsNear } from './trunks.js';
import { rng, TAU, lerp, clamp } from '../core/util.js';
import { sayP } from '../actors/spider-sounds.js';

/* `face`: the way a nest is come at, as a heading (the jump-in of the largest stands that way from it); `n`: how many
   keep it; `chest`: whether one is under it */
export const NESTS = [
  { id: 'west', x: -388.6, z: -457.7, face: -2.91, n: 3, chest: true, stand: 30 },
  { id: 'mid', x: 210.7, z: -461.9, face: 0.9, n: 2 },
  { id: 'east', x: 642.7, z: -769, face: -2.33, n: 2 },
  { id: 'far', x: -720.8, z: -848.1, face: -0.24, n: 1 },
];
/* how slowly one walks in old web, and how far a nest's sheets of it lie from its middle */
export const MIRE = { pace: 0.42, far: 15 };
const WEB = { gap: [10, 26], low: 2.7, high: 15, sag: 0.9 };
const dirOf = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];

/* Each nest as it stands in the wood that has been grown: its two trees, the web's ends on their bark, its middle.
   Worked out again when the wood is grown again (the list of great trees is a new one each time), and the same each
   time, since the wood is */
let laidFor = null, laid = [];
export function layout() {
  const greats = G.flora && G.flora.greats; if (!greats || !greats.length) return [];
  if (laidFor === greats) return laid;
  laidFor = greats; laid = [];
  for (const N of NESTS) {
    const near = greatsNear(N.x, N.z, 30); let best = null, score = 1e9;
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const a = near[i], b = near[j], gap = Math.hypot(a.x - b.x, a.z - b.z); if (gap < WEB.gap[0] || gap > WEB.gap[1]) continue;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, f = dirOf(N.face), ux = (b.x - a.x) / gap, uz = (b.z - a.z) / gap;
      /* near the nest's point, about sixteen metres wide, square to the way in, and nothing standing in the web */
      let s = Math.hypot(mx - N.x, mz - N.z) + Math.abs(gap - 16) * 0.5 + Math.abs(ux * f[0] + uz * f[1]) * 9;
      for (const c of near) if (c !== a && c !== b) { const t = (c.x - a.x) * ux + (c.z - a.z) * uz, off = Math.abs((c.x - a.x) * uz - (c.z - a.z) * ux); if (t > 1 && t < gap - 1 && off < c.r + 0.8) s += 40; }
      if (s < score) { score = s; best = [a, b]; }
    }
    if (!best) continue;
    let [A, B] = best; const f = dirOf(N.face);
    /* A is on the left of one who comes in, so the two sides are told apart the same way every time */
    { const ux = B.x - A.x, uz = B.z - A.z; if (ux * f[1] - uz * f[0] < 0) [A, B] = [B, A]; }
    const gap = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / gap, uz = (B.z - A.z) / gap, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
    /* the web's own front: the side of it the way in is on */
    let nx = -uz, nz = ux; if (nx * f[0] + nz * f[1] < 0) { nx = -nx; nz = -nz; }
    const others = near.filter((c) => c !== A && c !== B && Math.hypot(c.x - mx, c.z - mz) < 24);
    laid.push({ N, A, B, gap, ux, uz, nx, nz, mx, mz, y: heightAt(mx, mz), others });
  }
  return laid;
}
/* the spiders that keep the nests, as rows of the Deepwood's table (actors/foes.js): ids of place and index */
export function spiderRows(region) {
  if (region !== 'deepwood') return [];
  const T = [];
  for (const L of layout()) {
    const { N, A, B, nx, nz, ux, uz } = L, out = Math.atan2(nz, nx);
    /* the first on the left tree, on the side the way in passes; the second on the ground under the web, turned to
       the way in; the third on the right tree */
    const perch = (g, side) => { const ang = Math.atan2(nz * 0.8 - uz * side * 0.6, nx * 0.8 - ux * side * 0.6), c = trunkAt(g, footOf(g) + 1, {}); return { x: c.x + Math.cos(ang) * (c.r + 0.6), z: c.z + Math.sin(ang) * (c.r + 0.6), perch: ang }; };
    const rows = [perch(A, -1), { x: L.mx + nx * 2.2, z: L.mz + nz * 2.2, yaw: Math.atan2(-nx, -nz) }, perch(B, 1)];
    void out;
    for (let i = 0; i < Math.min(N.n, rows.length); i++) T.push({ id: 'nest:' + N.id + ':' + i, kind: 'spider', zone: 'deepwood', ...rows[i] });
  }
  return T;
}

// ---- silk, drawn: thin bands with their own see-through, all of a nest's in one mesh
class Silk {
  constructor() { this.p = []; this.c = []; this.n = []; this.i = []; }
  vert(v, a, k = 1, nrm) { this.p.push(v.x, v.y, v.z); this.c.push(0.84 * k, 0.84 * k, 0.78 * k, a); this.n.push(nrm.x, nrm.y, nrm.z); return this.p.length / 3 - 1; }
  /* a band from a to b, `w` wide, lying in the plane whose normal is `nrm` */
  band(a, b, w, alpha, nrm, k = 1) {
    const d = _d.copy(b).sub(a); if (d.lengthSq() < 1e-6) return; const s = _s.crossVectors(d, nrm).normalize().multiplyScalar(w / 2);
    const i0 = this.vert(_v.copy(a).add(s), alpha, k, nrm), i1 = this.vert(_v.copy(a).sub(s), alpha, k, nrm), i2 = this.vert(_v.copy(b).add(s), alpha, k, nrm), i3 = this.vert(_v.copy(b).sub(s), alpha, k, nrm);
    this.i.push(i0, i1, i2, i2, i1, i3);
  }
  /* a line seen from every side: two bands crossed */
  rope(a, b, w, alpha, k = 1) {
    const d = _d2.copy(b).sub(a).normalize(), n1 = _n1.set(0, 1, 0); if (Math.abs(d.y) > 0.9) n1.set(1, 0, 0);
    n1.addScaledVector(d, -n1.dot(d)).normalize(); const n2 = _n2.crossVectors(d, n1).normalize();
    this.band(a, b, w, alpha, n1.clone(), k); this.band(a, b, w, alpha, n2.clone(), k);
  }
  /* a rope that hangs: `sag` metres down at its middle */
  hang(a, b, w, alpha, sag, parts = 6, k = 1) { let last = a.clone(); for (let i = 1; i <= parts; i++) { const u = i / parts, q = a.clone().lerp(b, u); q.y -= sag * 4 * u * (1 - u); this.rope(last, q, w, alpha, k); last = q; } }
  tri(a, b, c, aa, ab, ac, nrm) { const i0 = this.vert(a, aa, 1, nrm), i1 = this.vert(b, ab, 1, nrm), i2 = this.vert(c, ac, 1, nrm); this.i.push(i0, i1, i2); }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, lambert({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.name = 'nests:silk'; m.renderOrder = 2; return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _d = V(), _d2 = V(), _s = V(), _v = V(), _n1 = V(), _n2 = V();

/* an orb web in the upright plane from point a to point b (both at the web's foot), `lo` to `hi` over them */
function orb(S, R, a, b, lo, hi, nrm, o = {}) {
  const W = Math.hypot(b.x - a.x, b.z - a.z), u = V((b.x - a.x) / W, 0, (b.z - a.z) / W), base = Math.min(a.y, b.y), H = hi - lo;
  const at = (s, y) => { const sag = WEB.sag * (o.sag || 1) * 4 * (s / W) * (1 - s / W) * ((y - lo) / H - 0.35); return V(a.x + u.x * s, base + y - sag, a.z + u.z * s); };
  const hub = [W * (0.44 + R() * 0.12), lo + H * (0.5 + R() * 0.1)], rad = o.rad || Math.max(14, Math.round(W * 1.25)), rings = o.rings || clamp(Math.round(Math.min(W, H) / 2 / 0.5), 6, 15);
  /* the frame: along the top and the foot, with the trunks its sides */
  const fw = o.frame || 0.075, corners = [at(0, lo), at(W, lo), at(W, hi), at(0, hi)];
  for (let i = 0; i < 4; i++) { const p = corners[i], q = corners[(i + 1) % 4], parts = i % 2 ? 3 : 8; let last = p; for (let k = 1; k <= parts; k++) { const uu = k / parts, s = i === 0 ? W * uu : i === 1 ? W : i === 2 ? W * (1 - uu) : 0, y = i === 0 ? lo : i === 1 ? lo + H * uu : i === 2 ? hi : hi - H * uu, c = k === parts ? q : at(s, y); S.rope(last, c, fw, 0.92); last = c; } }
  /* the spokes, each to where it meets the frame, and the turns of the spiral across them, torn in places */
  const ends = [], tear = R() * TAU, tearW = 0.35 + R() * 0.5;
  for (let i = 0; i < rad; i++) {
    const th = (i + R() * 0.3) / rad * TAU, cx = Math.cos(th), cy = Math.sin(th);
    const ts = cx > 0 ? (W - hub[0]) / cx : cx < 0 ? -hub[0] / cx : 1e9, ty = cy > 0 ? (hi - hub[1]) / cy : cy < 0 ? (lo - hub[1]) / cy : 1e9, t = Math.min(ts, ty);
    ends.push([hub[0] + cx * t, hub[1] + cy * t, th]);
    S.band(at(hub[0], hub[1]), at(ends[i][0], ends[i][1]), 0.04, 0.78, nrm);
  }
  const ringAt = (i, k) => { const e = ends[i], q = Math.pow(k / rings, 0.9) * 0.93; return at(lerp(hub[0], e[0], q), lerp(hub[1], e[1], q)); };
  for (let k = 1; k <= rings; k++) for (let i = 0; i < rad; i++) {
    const j = (i + 1) % rad, dth = Math.abs(((ends[i][2] - tear + Math.PI * 3) % TAU) - Math.PI);
    if (dth < tearW && k > rings * 0.45) continue; if (R() < 0.07) continue;
    const p = ringAt(i, k), q = ringAt(j, k), m = p.clone().lerp(q, 0.5).lerp(at(hub[0], hub[1]), 0.035);
    S.band(p, m, 0.03, 0.6, nrm); S.band(m, q, 0.03, 0.6, nrm);
  }
  /* the veil: what the whole web is from far off, a pale sheet thickest at its middle */
  const h = at(hub[0], hub[1]); for (let i = 0; i < rad; i++) { const e0 = ends[i], e1 = ends[(i + 1) % rad]; S.tri(h, at(e0[0], e0[1]), at(e1[0], e1[1]), o.veil || 0.26, 0.07, 0.07, nrm); }
  /* threads that have come away and hang */
  for (let i = 0; i < (o.rags || 9); i++) { const s = W * (0.08 + R() * 0.84), y = lo + H * R() * 0.5, p = at(s, y), q = p.clone(); q.y -= 0.6 + R() * 1.6; q.x += (R() - 0.5) * 0.3; S.rope(p, q, 0.022, 0.7); }
  return { at, W, H, hub, lo, hi };
}
/* silk wound round a trunk, from `lo` to `hi` over its foot */
function wind(S, R, g, lo, hi, turns) {
  const base = footOf(g); let last = null;
  for (let i = 0; i <= turns * 12; i++) { const u = i / (turns * 12), y = base + lerp(lo, hi, u) + Math.sin(u * 37) * 0.12, a = u * turns * TAU + R() * 0.05, c = trunkAt(g, y, {}), p = V(c.x + Math.cos(a) * (c.r + 0.05), y, c.z + Math.sin(a) * (c.r + 0.05)); if (last) S.band(last, p, 0.09 + R() * 0.08, 0.5 + R() * 0.25, V(Math.cos(a), 0, Math.sin(a))); last = p; }
}
/* a sheet of old web on the ground, lying on the land as it rises and falls */
function sheet(S, R, x, z, r) {
  const up = V(0, 1, 0), c = V(x, heightAt(x, z) + 0.07, z), n = 12, rim = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.8 + R() * 0.3), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; rim.push(V(px, heightAt(px, pz) + 0.07, pz)); }
  for (let i = 0; i < n; i++) { S.tri(c, rim[(i + 1) % n], rim[i], 0.5, 0.16, 0.16, up); S.band(c, rim[i], 0.06, 0.6, up); S.band(rim[i], rim[(i + 1) % n], 0.05, 0.5, up); if (i % 2) S.band(c.clone().lerp(rim[i], 0.55), c.clone().lerp(rim[(i + 1) % n], 0.55), 0.04, 0.5, up); }
}

// ---- what hangs in it
const SILK = [0xcfcabb, 0xbdb7a6, 0xd8d3c4], STAIN = 0x6e5544, BONE = 0xd4ccb4;
/* a wrapped shape hung by its top at (x, y, z): `prof` is its radius at heights down from the top, as [down, r] */
function wrapped(M, R, x, y, z, yaw, prof, o = {}) {
  M.at(x, y, z, yaw);
  for (let i = 0; i + 1 < prof.length; i++) {
    const [d0, r0] = prof[i], [d1, r1] = prof[i + 1];
    M.ink(o.stain && R() < o.stain ? STAIN : SILK[i % SILK.length], SURF.cloth, 0.1).drum((R() - 0.5) * 0.04, -d1, (R() - 0.5) * 0.04, r1, r0, d1 - d0, 9, i === 0 || i === prof.length - 2, 1);
  }
}
const PERSON = [[0, 0.05], [0.12, 0.17], [0.3, 0.19], [0.42, 0.14], [0.52, 0.27], [0.8, 0.3], [1.15, 0.26], [1.5, 0.21], [1.85, 0.15], [2.0, 0.07]];
const DEER = [[0, 0.07], [0.2, 0.2], [0.5, 0.36], [0.9, 0.5], [1.4, 0.54], [1.9, 0.46], [2.25, 0.3], [2.5, 0.2], [2.7, 0.08]];
const BOAR = [[0, 0.08], [0.18, 0.3], [0.5, 0.5], [0.95, 0.56], [1.35, 0.46], [1.6, 0.26], [1.72, 0.1]];
const SMALL = [[0, 0.04], [0.12, 0.14], [0.35, 0.2], [0.6, 0.15], [0.75, 0.05]];

function buildNest(g, zone, L, S, M) {
  const R = rng('nest:' + L.N.id), { A, B, ux, uz, nx, nz, others } = L, nrm = V(nx, 0, nz);
  /* the great web, from bark to bark */
  const ca = trunkAt(A, footOf(A) + 6, {}), cb = trunkAt(B, footOf(B) + 6, {}), a = V(ca.x + ux * ca.r * 0.9, L.y, ca.z + uz * ca.r * 0.9), b = V(cb.x - ux * cb.r * 0.9, L.y, cb.z - uz * cb.r * 0.9);
  const hi = Math.min(WEB.high, 5.5 + L.gap * 0.62), web = orb(S, R, a, b, WEB.low, hi, nrm, { veil: 0.3 });
  wind(S, R, A, 1.2, hi + 1.5, 5); wind(S, R, B, 1.2, hi + 1.5, 5);
  /* what it has caught: hung in the web on short lines, clear of the ground. Two or three the size of a person, deer, a boar */
  const hung = []; let shifts = null;
  const hang = (s, top, prof, more) => {
    const p = web.at(web.W * s, top), off = 0.34 * (R() < 0.5 ? 1 : -1); p.x += nx * off; p.z += nz * off;
    const tall = prof[prof.length - 1][0], drop = Math.max(0.3, Math.min(1.4, top - WEB.low - tall + 0.9) * R());
    S.rope(V(p.x, p.y + 0.9, p.z), V(p.x, p.y - drop, p.z), 0.05, 0.9); S.rope(V(p.x + ux * 0.7, p.y + 0.7, p.z + uz * 0.7), V(p.x, p.y - drop, p.z), 0.035, 0.8);
    /* one of them, the first with nothing sticking out of it, is a mesh of its own hung by its top: it shifts now and then (Session 3496) */
    const own = !more && !shifts ? new Mesher(3490) : null;
    wrapped(own || M, R, own ? 0 : p.x, own ? 0 : p.y - drop, own ? 0 : p.z, R() * TAU, prof, { stain: 0.14 }); hung.push([p.x, p.y - drop, p.z, tall]);
    if (own) { const m = own.mesh('nests:shifts:' + L.N.id); if (m) { m.position.set(p.x, p.y - drop, p.z); g.add(m); shifts = { m, t: -1, next: 3 + Math.random() * 6, ax: Math.random() * TAU, tall }; } }
    if (more) more(p.x, p.y - drop, p.z);
  };
  /* a hand and forearm that the wrapping did not take in; and a boot */
  const arm = (x, y, z) => { M.at(x, y, z, R() * TAU); M.ink(0xb39a82, SURF.cloth, 0.06).drum(0.27, -1.62, 0.05, 0.035, 0.05, 0.52, 6, true, 1).box(0.27, -1.68, 0.05, 0.04, 0.07, 0.025); };
  const boot = (x, y, z) => { M.at(x, y, z, R() * TAU); M.ink(0x3a2c20, SURF.cloth, 0.08).drum(0, -2.2, 0, 0.075, 0.085, 0.26, 7, true, 1).box(0, -2.24, -0.08, 0.06, 0.05, 0.13); };
  const hooves = (x, y, z) => { M.at(x, y, z, R() * TAU); M.ink(0x5a4632, SURF.cloth, 0.08); for (const sx of [-0.1, 0.1]) M.drum(sx, -3.2, 0.06, 0.03, 0.045, 0.6, 5, true, 1).box(sx, -3.24, 0.06, 0.04, 0.05, 0.05); M.ink(0xcdbf9f, SURF.stone, 0.05).box(0.1, 0.12, 0.2, 0.02, 0.26, 0.02, 0.5).box(-0.14, 0.1, 0.16, 0.02, 0.22, 0.02, -0.4); };
  const big = L.N.n >= 3, mid = (WEB.low + hi) / 2;
  hang(0.3, Math.min(hi - 1, WEB.low + 4.4), PERSON, arm);
  hang(0.62, Math.min(hi - 0.8, WEB.low + 5.6), DEER, hooves);
  hang(0.8, Math.min(hi - 2, WEB.low + 3.6), PERSON, boot);
  if (L.gap > 13) hang(0.46, Math.min(hi - 0.6, mid + 3.6), BOAR);
  if (big) { hang(0.16, Math.min(hi - 1.5, WEB.low + 6.6), PERSON); hang(0.9, Math.min(hi - 1, mid + 3), SMALL); }
  hang(0.52, Math.min(hi - 3, WEB.low + 2.9), SMALL); hang(0.7, Math.min(hi - 0.5, mid + 4.4), SMALL);
  /* lines off to the trees about, high up, and lesser webs between the neighbours */
  const topA = V(a.x, L.y + hi, a.z), topB = V(b.x, L.y + hi, b.z);
  let lesser = 0;
  for (const c of others.slice(0, 5)) {
    const from = Math.hypot(c.x - A.x, c.z - A.z) < Math.hypot(c.x - B.x, c.z - B.z) ? [A, topA] : [B, topB], yy = footOf(c) + 7 + R() * 7, cc = trunkAt(c, yy, {});
    S.hang(from[1], V(cc.x, yy, cc.z), 0.06, 0.85, 0.9 + R() * 1.2, 7);
    const d = Math.hypot(c.x - from[0].x, c.z - from[0].z);
    if (lesser < 2 && d > 6 && d < 17) {
      const dx = (c.x - from[0].x) / d, dz = (c.z - from[0].z) / d, c0 = trunkAt(from[0], footOf(from[0]) + 4, {}), c1 = trunkAt(c, footOf(c) + 4, {}), base = heightAt((c.x + from[0].x) / 2, (c.z + from[0].z) / 2);
      orb(S, R, V(c0.x + dx * c0.r, base, c0.z + dz * c0.r), V(c1.x - dx * c1.r, base, c1.z - dz * c1.r), 2.6, Math.min(10, 4.5 + d * 0.45), V(-dz, 0, dx), { veil: 0.2, rags: 5, frame: 0.06 });
      wind(S, R, c, 1.5, 8, 3); lesser++;
    }
  }
  /* long lines down to the ground before it, which is what is walked into first */
  for (let i = 0; i < 5; i++) { const s = web.W * (0.1 + i * 0.2), p = web.at(s, WEB.low + (hi - WEB.low) * (0.5 + R() * 0.4)), far = 5 + R() * 6, side = i % 2 ? 1 : -1, x = p.x + nx * far * side + ux * (R() - 0.5) * 4, z = p.z + nz * far * side + uz * (R() - 0.5) * 4; S.hang(p, V(x, heightAt(x, z) + 0.05, z), 0.035, 0.75, 0.5, 6); }
  /* the ground: sheets of old web that hold the feet, round the nest and on the way in; and bones */
  const mire = [], f = [-Math.sin(L.N.face), -Math.cos(L.N.face)];
  const lay = (x, z, r) => { if (greatsNear(x, z, r + 3).some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r * 0.4)) return; sheet(S, R, x, z, r); mire.push([x, z, r * 0.92]); };
  for (let i = 0; i < 7; i++) { const a2 = R() * TAU, d = 5 + R() * (MIRE.far - 5), x = L.mx + Math.cos(a2) * d, z = L.mz + Math.sin(a2) * d; lay(x, z, 1.9 + R() * 1.5); }
  lay(L.mx + f[0] * 9 + ux * 2.5, L.mz + f[1] * 9 + uz * 2.5, 2.6); lay(L.mx + f[0] * 13 - ux * 3, L.mz + f[1] * 13 - uz * 3, 2.3);
  for (let i = 0; i < 26; i++) {
    const a2 = R() * TAU, d = R() * 8, x = L.mx + Math.cos(a2) * d, z = L.mz + Math.sin(a2) * d, y = heightAt(x, z);
    M.at(x, y, z, R() * TAU); M.ink(BONE, SURF.stone, 0.1);
    if (i % 6 === 0) M.drum(0, 0, 0, 0.1, 0.085, 0.15, 7, true, 1).box(0, 0.05, -0.12, 0.06, 0.045, 0.06);   /* a skull, more or less */
    else if (i % 3 === 0) { for (let k = 0; k < 4; k++) M.box(k * 0.09 - 0.14, 0.09, 0, 0.012, 0.09, 0.012, 0, 1, 0).box(k * 0.09 - 0.14, 0.18, 0.05, 0.012, 0.012, 0.06); M.log(0, 0.03, 0, 0.03, 0.24, 5); }   /* ribs on a spine */
    else M.log(0, 0.035, 0, 0.028 + R() * 0.02, 0.16 + R() * 0.2, 5);
  }
  /* its chest: behind the web from the way in, turned to face one who has come through, clear of every trunk */
  let chest = null;
  if (L.N.chest) {
    for (let d = 4; d < 12 && !chest; d += 1) for (const sd of [0, 2, -2, 4, -4]) {
      const x = L.mx - nx * d + ux * sd, z = L.mz - nz * d + uz * sd; if (G.flora.greats.some((t) => Math.hypot(t.x - x, t.z - z) - t.r < 6)) continue;
      if (Math.abs(heightAt(x + 1, z) - heightAt(x - 1, z)) + Math.abs(heightAt(x, z + 1) - heightAt(x, z - 1)) > 0.5) continue;
      chest = { id: 'dw-nest', x, z, yaw: Math.atan2(-nx, -nz), reach: 2 }; break;
    }
  }
  return { mire, chest, hung, web, shifts };
}
/* what the Deepwood builds of them (world/deepwood.js, `build`): every nest's silk as one mesh and what hangs in them as another */
export function* buildNests(g, zone) {
  const S = new Silk(), M = new Mesher(3449), out = { mire: [], chests: [], nests: [] };
  for (const L of layout()) { yield; const n = buildNest(g, zone, L, S, M); out.mire.push(...n.mire); if (n.chest) out.chests.push(n.chest); out.nests.push({ id: L.N.id, x: L.mx, z: L.mz, ...n }); }
  if (S.i.length) g.add(S.mesh());
  const hung = M.mesh('nests:caught'); if (hung) g.add(hung);
  Nests.mire = out.mire; Nests.nests = out.nests;
  return out;
}
/* how a nest is heard: from how far, how often one of its bodies shifts (seconds), and how far it turns (radians) */
export const HEAR = { far: 34, shift: [7, 16], swing: 0.09 };
export const Nests = {
  mire: [], nests: [], rustleT: 0,
  /* each frame: is the player's foot in old web */
  update(dt, p) {
    if (!p) return;
    let k = 0;
    if (G.zone === 'deepwood' && p.grounded && !p.dead) for (const m of this.mire) { const dx = p.pos.x - m[0], dz = p.pos.z - m[1]; if (dx * dx + dz * dz < m[2] * m[2]) { k = MIRE.pace; break; } }
    p.mire = k;
    /* heard (Session 3496; actors/spider-sounds.js): a faint, constant rustle from HEAR.far off, and a hung body that turns a little on its line with a creak */
    if (G.zone !== 'deepwood' || dt <= 0) return;
    this.rustleT -= dt; const rustle = this.rustleT <= 0; if (rustle) this.rustleT = 0.5 + Math.random() * 0.2;
    for (const n of this.nests) {
      const far = Math.hypot(p.pos.x - n.x, p.pos.z - n.z), s = n.shifts;
      if (rustle && far < HEAR.far) sayP('nest_rustle', { x: n.x, y: p.pos.y + 3, z: n.z }, 0.9, 0.9 + Math.random() * 0.25);
      if (!s) continue;
      if (s.t >= 0) { s.t += dt; const a = HEAR.swing * Math.sin(s.t * 2.3) * Math.exp(-s.t * 0.9); s.m.rotation.set(Math.cos(s.ax) * a, s.m.rotation.y + a * 0.35 * dt, Math.sin(s.ax) * a); if (s.t > 5) { s.t = -1; s.m.rotation.x = s.m.rotation.z = 0; } }
      else if (far < HEAR.far && (s.next -= dt) <= 0) { s.t = 0; s.ax = Math.random() * TAU; s.next = HEAR.shift[0] + Math.random() * (HEAR.shift[1] - HEAR.shift[0]); sayP('nest_creak', s.m.position, 0.8, 0.85 + Math.random() * 0.3); }
    }
  },
};
