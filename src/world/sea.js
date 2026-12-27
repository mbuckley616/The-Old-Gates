/* global THREE */
// The sea as a place of its own, in grey (Session 3789; backlog stage 7; docs/regions/the-sea.md): the water between the islands, the islands on the
// horizon in a rough copy of their own land, and the seven places out in it as grey blocks. A region like the others to
// everything that asks (`REGIONS.sea`), but one put on the list only by a link that sails (`openSea`): the ordinary game has none of it.
//   It is twelve kilometres across, and a picture shakes when it is drawn far from the middle of its numbers. So the sea has no fixed middle:
// `SEA.origin` is moved to where the ship is as she goes (game/crossing.js), and everything here stands in the world by its place less that.
//   The rough islands are drawn from a region too while a ship sails by it, all but the square that region draws for itself: so the
// headland seen from the bay is the headland seen from the sea, and stands where it stood.
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { clamp, fbm, lerp, smooth } from '../core/util.js';
import { Zone, Zones, landZone } from './collide.js';
import { Deck } from './deck.js';
import { REGIONS } from './regions.js';
import { Swell } from './swell.js';
import { Mesher } from './kit.js';
import { BED, HARBOURS, ISLES, SMALL, THINGS, WAYS, landAt } from './seachart.js';
import { buildLight, rockAt } from './lighthouse.js';   /* the first of the seven that is built (Session 3814) */
import { Light } from './lighthouse-live.js';
import { iceAt, into } from './seaice.js'; import { Ice } from './seaice-live.js';   /* the blue ice (Session 3819) */

export const SEA = {
  id: 'sea', name: 'The Open Sea', origin: [0, 0], late: true, ways: [], roads: {}, fields: [], places: { arrive: { x: 0, z: 0 } }, river: null, holes: [], high: 1e4, tier: () => 1, get names() { return Light.pinned ? [[0, 0, 62, Light.lit ? 'The Lighthouse' : 'The Dark Lighthouse']] : Ice.pinned ? [[0, 0, 100, 'The Blue Ice']] : []; }, foes: [], packs: [], haze: 0.96,
  swell: Swell.at /* how high the water stands (world/swell.js; Session 3805) */,
  raw: () => BED, forest: () => 0, paint() {}, flora: { town: () => 1e9, scree: () => 0, autumn: () => 0, swept: () => true },
};
/* the ground under a place in the world: the lighthouse's own rock, or the rough islands' */
function rough(wx, wz) {
  { const x = wx - THINGS.light.x, z = wz - THINGS.light.z; if (x > -49 && x < 49 && z > -49 && z < 49) return rockAt(x, z); }
  { const x = wx - THINGS.ice.x, z = wz - THINGS.ice.z; if (x * x + z * z < 24000) return iceAt(...into(x, z)); }
  for (const s of ISLES) {
    const H = s.H, u = (wx - s.x0) / s.cell, v = (wz - s.z0) / s.cell, i = Math.floor(u), j = Math.floor(v); if (!H || i < 0 || j < 0 || i >= s.nx - 1 || j >= s.nz - 1) continue;
    const a = u - i, b = v - j, k = j * s.nx + i; return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + s.nx], H[k + s.nx + 1], a), b);
  }
  return BED;
}

/* ---------------- the islands on the horizon ---------------- */
const uHole = { value: new THREE.Vector4(0, 0, 0, 0) };   /* the loaded region's square, in the world, sunk out of sight: its middle, its half, and 1 or 0 */
const GREEN = [0.078, 0.105, 0.036], ROCK = [0.2, 0.185, 0.16], SAND = [0.32, 0.28, 0.19], WOOD = [0.04, 0.062, 0.028], SNOW = [0.62, 0.66, 0.72];
let mat = null;
function isleMesh(s) {
  const n = s.nx * s.nz, P = new Float32Array(n * 3), C = new Float32Array(n * 3), I = [];
  for (let j = 0, k = 0; j < s.nz; j++) for (let i = 0; i < s.nx; i++, k++) {
    const x = s.x0 + i * s.cell, z = s.z0 + j * s.cell, h = s.H[k], g = (a, b) => s.H[Math.min(s.nz - 1, Math.max(0, b)) * s.nx + Math.min(s.nx - 1, Math.max(0, a))], sl = Math.hypot(g(i + 1, j) - g(i - 1, j), g(i, j + 1) - g(i, j - 1)) / (2 * s.cell);
    P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z; const w = smooth(0.02, 0.14, fbm(x * 0.004, z * 0.004, 3, 5)), r = Math.max(smooth(0.34, 0.6, sl), smooth(230, 330, h) * 0.8), sn = smooth(330, 420, h) * (1 - smooth(0.6, 1, sl)), sa = smooth(5, 1.5, h);
    for (let c = 0; c < 3; c++) { let v = lerp(GREEN[c], WOOD[c], w); v = lerp(v, SAND[c], sa); v = lerp(v, ROCK[c], r); C[k * 3 + c] = lerp(v, SNOW[c], sn); }
  }
  for (let j = 0; j < s.nz - 1; j++) for (let i = 0; i < s.nx - 1; i++) { const a = j * s.nx + i, b = a + 1, c = a + s.nx, d = c + 1; if (Math.max(s.H[a], s.H[b], s.H[c], s.H[d]) > -5) I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  /* (it is sunk under the loaded region's square as the land's own far backdrop is under its own: render/terrain.js) */
  if (!mat) mat = lambert({ vertexColors: true }, { key: 'sea:isle', uniforms: { uHole }, vpars: 'uniform vec4 uHole;', vmain: 'if (uHole.w > 0.5) { float in_ = uHole.z - max(abs(position.x - uHole.x), abs(position.z - uHole.y)); if (in_ > 0.0) transformed.y -= 320.0 * min(1.0, in_ / 60.0); }' });
  const m = new THREE.Mesh(g, mat); m.name = 'sea:isle:' + s.id; return m;
}

/* ---------------- what stands out in it, in grey ---------------- */
const GREY = 0x8b8a84, DARK = 0x5f5e5a, PALE = 0xa9a79d, HULL = 0x6b665d, SAIL = 0xb9b6aa;
/* each is built about its own middle at the water's height: `M` draws, `Z` is what is solid of it. `r`: how far it reaches */
const block = (M, Z, x, y, z, hx, hy, hz, yaw = 0, ink = GREY) => { M.ink(ink).box(x, y, z, hx, hy, hz, yaw); Z.box(x, z, hx, hz, yaw, y - hy, y + hy); Z.floor(x, z, hx, hz, yaw, y + hy); };
const pillar = (M, Z, x, z, r0, r1, y0, y1, ink = GREY) => { M.ink(ink).drum(x, y0, z, r0, r1, y1 - y0, 12); const q = Math.min(r0, r1); Z.circle(x, z, (r0 + r1) / 2, y0, y1); for (let i = 0; i < 3; i++) Z.floor(x, z, q * 0.94, q * 0.34, i * Math.PI / 3, y1); };
function hull(M, Z, x, y, z, yaw, k = 1, sails = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  block(M, Z, x, y + 0.2 * k, z, 3.4 * k, 2.2 * k, 10 * k, yaw, HULL); { const [a, b] = at(0, -11.6 * k); block(M, Z, a, y + 0.7 * k, b, 2 * k, 1.9 * k, 2.4 * k, yaw, HULL); } { const [a, b] = at(0, 7.4 * k); block(M, Z, a, y + 3 * k, b, 3.2 * k, 1.2 * k, 3.4 * k, yaw, DARK); }
  for (const [b, h] of [[-5, 17], [3, 21]]) { const [a, d] = at(0, b * k); pillar(M, Z, a, d, 0.3 * k, 0.2 * k, y, y + h * k, DARK); if (sails) for (const [lo, hi, w] of [[0.24, 0.6, 6], [0.62, 0.92, 4.6]]) { M.ink(SAIL).box(a, y + (lo + hi) / 2 * h * k, d, w * k, (hi - lo) / 2 * h * k, 0.12, yaw); } }
}
const BUILD = {
  light: buildLight,
  perch(M, Z) { pillar(M, Z, 0, 0, 30, 20, -26, 12); pillar(M, Z, 0, 0, 20, 12, 12, 34); pillar(M, Z, 0, 0, 12, 15, 34, 40); hull(M, Z, 0, 41.6, 0, 0.7, 1.15); return 36; },
  town(M, Z) { for (const [x, z, w, d, y, a] of [[-40, 22, 7, 5, -0.6, 0.2], [-22, -6, 6, 4.4, 0.4, 0.3], [20, 14, 8, 5, -1.1, 0.1], [38, -20, 6, 5, 0.2, 0.5], [-8, 44, 9, 5, -0.4, 0], [12, -44, 7, 5, -0.8, 0.4], [60, 18, 6, 4, 0.1, 0.2], [-66, -20, 7, 5, -1.3, 0.6]]) { block(M, Z, x, y - 7, z, w, 6, d, a); M.ink(DARK).roof(x, y - 1, z, w + 0.6, d + 0.5, 3.4, a); Z.box(x, z, w * 0.9, d * 0.4, a, y - 1, y + 1.6); } block(M, Z, 0, -4, 0, 4, 22, 4, 0.2, PALE); M.ink(DARK).drum(0, 18, 0, 5.4, 0, 8, 4); block(M, Z, 0, -5, 15, 6, 5.6, 11, 0.2); return 92; },
  rings(M, Z) { for (let i = 0; i < 5; i++) { const x = (i - 2) * 92, z = Math.sin(i * 1.9) * 26, y = 44 - i * 6; pillar(M, Z, x, z, 17, 9, -26, y - 13); const n = 20, R = 11; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832; M.ink(PALE); const q = (t, r, w) => [x + w, y + Math.sin(t) * r, z + Math.cos(t) * r]; const A = [q(a, R - 1.3, -1.2), q(a, R + 1.3, -1.2), q(b, R + 1.3, -1.2), q(b, R - 1.3, -1.2)], B = A.map((p) => [p[0] + 2.4, p[1], p[2]]); M.quad(A[0], A[1], A[2], A[3]); M.quad(B[3], B[2], B[1], B[0]); M.quad(A[1], B[1], B[2], A[2]); M.quad(A[3], B[3], B[0], A[0]); const m = (a + b) / 2; Z.box(x, z + Math.cos(m) * R, 1.2, Math.max(1.3 * Math.abs(Math.cos(m)), 1.8 * Math.abs(Math.sin(m))), 0, y + Math.sin(m) * R - 1.5, y + Math.sin(m) * R + 1.5); } } return 215; },
  back(M, Z) { const R = 62; for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5; M.ink(k ? GREY : DARK).drum(0, a * 11 - 6, 0, R * Math.sqrt(1 - a * a) , R * Math.sqrt(Math.max(0.02, 1 - b * b)), 11 / 5, 22); } for (let k = 1; k <= 5; k++) { const r = R * Math.sqrt(Math.max(0.02, 1 - (k / 5) ** 2)); for (let i = 0; i < 4; i++) Z.floor(0, 0, r * 0.92, r * 0.38, i * Math.PI / 4, k * 2.2 - 6); } Z.circle(0, 0, R * 0.95, -40, -3.8); return 66; },
  ice: () => 200,   /* its own meshes (world/seaice-live.js; Session 3819) */
  arch(M, Z) { pillar(M, Z, -17, 0, 13, 7, -26, 24); pillar(M, Z, 17, 4, 11, 6, -26, 26); block(M, Z, 0, 27.4, 2, 23, 4.6, 6, -0.12); return 46; },
  stacks(M, Z) { for (const [x, z, r, h] of [[0, 0, 9, 27], [24, 14, 6, 16], [-20, 20, 5, 11], [36, -8, 4, 7]]) pillar(M, Z, x, z, r, r * 0.55, -26, h); return 52; },
  whale(M, Z) { M.ink(DARK); for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1) / 4; M.drum(0, a * 2.2 - 0.6, 0, 4.6 * Math.sqrt(1 - a * a * 0.95), 4.6 * Math.sqrt(1 - b * b * 0.95), 0.55, 12); } Z.circle(0, 0, 3.8, -4, 1.2); return 8; },
  aurenne(M, Z) { port(M, Z, 1); return 170; }, slige(M, Z) { port(M, Z, 2); return 170; }, redmouth: null,
};
/* a harbour in grey: a mole with a light at its end, a quay, and a town of blocks behind it */
function port(M, Z, seed) { const e = seed === 1 ? 1 : -1; block(M, Z, 60 * e, -8, -60, 78, 10.4, 5, 0, PALE); pillar(M, Z, -14 * e, -60, 4.4, 3.2, 2.4, 17, DARK); block(M, Z, 138 * e, -8, 0, 9, 10.6, 66, 0, PALE); for (let i = 0; i < 26; i++) { const x = 154 + (i % 5) * 16 + Math.sin(i * 7.1) * 3, z = -62 + Math.floor(i / 5) * 24 + Math.sin(i * 3.3) * 4, h = 5 + (i * 37 % 7); block(M, Z, x * e, h - 4, z, 5.4, h + 4, 7.6, Math.sin(i) * 0.12); M.ink(DARK).roof(x * e, 2 * h, z, 6, 8, 4, Math.sin(i) * 0.12); } pillar(M, Z, 196 * e, -4, 6, 6, -4, 44, PALE); M.ink(DARK).drum(196 * e, 44, -4, 7.4, 0, 12, 8); }
/* the two cities that are seen from far out before they are there: their towers and walls, on the rough copy's own ground. [x, z, half wide, high, half deep] in the world */
const FARTOWNS = { vale: [[430, 250, 6, 8, 5], [444, 274, 5, 7, 6], [410, 236, 5, 7, 5]], coast: [[1410, -2353, 26, 34, 60], [1408, -2670, 12, 62, 12], [1340, -2660, 90, 13, 60], [1300, -2560, 70, 12, 40], [1330, -2030, 80, 13, 80], [1420, -2060, 12, 40, 12], [1390, -1480, 60, 12, 80], [1440, -1500, 7, 34, 7], [1500, -1560, 16, 17, 14]] };

/* ---------------- all of it, where it stands ---------------- */
const things = [], _v = new THREE.Vector3(); let root = null, isles = [], towns = {};
/* ships under sail on the ways, seen far off and passed: by the clock, out and back, `off` metres to one side */
const TRADERS = [{ way: 0, off: 130, at: 1.42 }, { way: 0, off: -260, at: 0.7 }, { way: 1, off: 130, at: 0.6 } /* (300 took her through the lighthouse: Session 3814) */, { way: 3, off: 420, at: 0.55 }, { way: 2, off: -300, at: 0.4 }], PACE = 9;
const along = (P, d, off, out) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === P.length - 1) { const t = d / l, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; out.x = a[0] + (b[0] - a[0]) * t - uz * off; out.z = a[1] + (b[1] - a[1]) * t + ux * off; out.yaw = Math.atan2(-ux, -uz); return out; } d -= l; } return out; };
function thing(id, x, z, build) {
  const M = new Mesher(3789 + things.length), d = new Deck('sea:' + id, 'sea', { out: () => 1e9, reach: 1, low: -1e6 }); d.reach = build(M, d.body) + 6; const m = M.mesh('sea:' + id); m.castShadow = m.receiveShadow = m.matrixAutoUpdate = true; root.add(m);
  const t = { id, x, z, y: 0, yaw: 0, m, d }; things.push(t); d.lay(); return t;
}
/* the islands' rough heights, a row at a time (core/idle.js) */
export function* roughLand() {
  const R = ['vale', 'deepwood', 'ironhaven', 'coast'].map((id) => REGIONS[id]);
  for (const s of ISLES) { if (s.H) continue; const H = new Float32Array(s.nx * s.nz); for (let j = 0; j < s.nz; j++) { for (let i = 0; i < s.nx; i++) H[j * s.nx + i] = landAt(s.x0 + i * s.cell, s.z0 + j * s.cell, s, R); yield; } s.H = H; }
}
export const Seas = {
  open: false, region: SEA, things, rough,
  /* put on the list of regions, and built: by a link that sails, once */
  build() {
    if (this.open) return; this.open = true; REGIONS.sea = SEA; const Z = landZone('sea'); Z.ground = (x, z) => rough(x + SEA.origin[0], z + SEA.origin[1]); Z.wide = 2e4;
    for (const _ of roughLand()); root = new THREE.Group(); root.name = 'sea'; G.scene.add(root); isles = ISLES.map(isleMesh); root.add(...isles);
    for (const id in FARTOWNS) { const M = new Mesher(37), [ox, oz] = REGIONS[id].origin; for (const [x, z, hx, h, hz] of FARTOWNS[id]) { const y = Math.max(0, rough(x, z)); M.ink(PALE).box(x - ox, y + h / 2 - 4, z - oz, hx, h / 2 + 4, hz); } const m = towns[id] = M.mesh('sea:far:' + id); m.userData.at = [ox, oz]; m.matrixAutoUpdate = true; root.add(m); }
    for (const id in THINGS) if (id !== 'fog') thing(id, THINGS[id].x, THINGS[id].z, BUILD[id]); Light.build(root, TRADERS.length); Ice.build(root);
    for (let i = 0; i < 11; i++) { const t = thing('fog' + i, THINGS.fog.x + (i - 5) * 8.6, THINGS.fog.z + Math.sin(i * 2.3) * 4, (M, Zn) => { hull(M, Zn, 0, 0.4 + (i % 3) * 0.25, 0, 0, 0.92); return 16; }); t.yaw = (i % 2 ? Math.PI : 0) + Math.sin(i) * 0.05; t.afloat = 0.45; }   /* each a hull of her own, that goes up and down with the sea (Session 3814) */
    thing('arch', SMALL.arch.x, SMALL.arch.z, BUILD.arch); thing('stacks', SMALL.stacks.x, SMALL.stacks.z, BUILD.stacks); for (let i = 0; i < 3; i++) thing('whale' + i, SMALL.whales.x + i * 19, SMALL.whales.z - i * 27, BUILD.whale).whale = i;
    thing('aurenne', HARBOURS.aurenne.x + 60, HARBOURS.aurenne.z + 60, BUILD.aurenne); thing('slige', HARBOURS.slige.x - 80, HARBOURS.slige.z + 60, BUILD.slige);
    TRADERS.forEach((q, i) => { const t = thing('trader' + i, 0, 0, (M, Zn) => { hull(M, Zn, 0, 0.4, 0, 0, 1, true); return 16; }); t.trade = q; });
  },
  /* the sea seen from the sea, or from a region whose shore a ship lies off (`region`, whose own square is then left out). Nobody sailing: nothing */
  show(zone) {
    if (!root) return; root.visible = !!zone; if (!zone) return; const R = zone === 'sea' ? null : REGIONS[zone];
    if (R) uHole.value.set(R.origin[0], R.origin[1], 1024, 1); else uHole.value.w = 0; for (const id in towns) towns[id].visible = id !== zone; this.settle();
  },
  /* where everything stands in the loaded numbers */
  settle() {
    const o = REGIONS[G.zone === 'sea' ? 'sea' : G.region].origin; for (const m of isles) m.position.set(-o[0], 0, -o[1]); for (const id in towns) { const a = towns[id].userData.at; towns[id].position.set(a[0] - o[0], 0, a[1] - o[1]); }
    { const q = things.find((e) => e.id === 'ice'); if (q) { q.x = THINGS.ice.x; q.z = THINGS.ice.z; } }
    for (const t of things) { t.d.set(t.x - o[0], t.y, t.z - o[1], t.yaw, 0, 0, true); t.m.position.copy(t.d.pos); t.m.rotation.y = t.yaw; }
  },
  update(t) {
    if (!root || !root.visible) return; const o = REGIONS[G.zone === 'sea' ? 'sea' : G.region].origin, eye = G.camera.position;
    for (const q of things) {
      if (q.trade) { const w = WAYS[q.trade.way].pts, L = q.len || (q.len = w.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - w[i][0], p[1] - w[i][1]), 0)), T = L / PACE, u = (q.trade.at + (t / T) * 1 + 2) % 2, f = u > 1; along(w, (f ? 2 - u : u) * L, q.trade.off, _v); q.x = _v.x; q.z = _v.z; q.yaw = _v.yaw + (f ? Math.PI : 0); }
      else if (q.whale !== undefined) q.y = -3.4 + 3.6 * Math.max(0, Math.sin(t * 0.42 + q.whale * 1.7));   /* up to breathe, and down */
      else if (q.id === 'back') q.y = -1.2 + 1.5 * Math.sin(t * 0.13); else if (!q.afloat) continue;
      const X = q.x - o[0], Z = q.z - o[1]; let up = 0, nod = 0;
      if ((q.trade || (q.afloat && Math.hypot(X - eye.x, Z - eye.z) < 900)) && Swell.k > 0) { const sx = Math.sin(q.yaw) * 9, sz = Math.cos(q.yaw) * 9, a = Swell.at(X - sx, Z - sz), b = Swell.at(X + sx, Z + sz); up = (a + b) / 2 * (q.afloat || 1); nod = clamp((a - b) / 18, -0.07, 0.07); }   /* a ship under sail rides the swell too */
      q.d.set(X, q.y + up, Z, q.yaw, nod, 0, true); q.m.position.copy(q.d.pos); q.m.rotation.set(nod, q.yaw, 0, 'YXZ');
    }
    const L = things.find((q) => q.id === 'light').m.position; Light.draw(this.was === undefined ? 0 : clamp(t - this.was, 0, 0.1), L.x, L.z, things.filter((q) => q.trade).map((q) => [q.m.position.x - L.x, q.m.position.y + 9, q.m.position.z - L.z])); this.was = t;
    for (const q of things) q.m.visible = Math.hypot(q.m.position.x - eye.x, q.m.position.z - eye.z) < 6500;
  },
};
