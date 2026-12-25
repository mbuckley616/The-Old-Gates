/* global THREE */
/* Ironhaven, piece 1: the house kit (docs/regions/ironhaven.md, "in what order"; Session 3539).
   A city of 260 houses cannot be built a house at a time, as the game's towns were. This is what the districts are
   built from instead. THE FILE IS FROZEN ONCE IT LANDS: pieces 5 to 8 call it and none of them changes it. What
   follows is the contract.

   ---- what a district's piece does ----
     import { layDistrict, watch } from './ironhaven-kit.js';
     const D = layDistrict({ id: 'lowtown', look: 'grey', bounds: PLAN.districts.lowTown.box, streets: [...], keep: [...] });
     D.add(g, zone);          // its two meshes into the region's group, and what is solid into the region's zone
     watch(g, [D]);           // near where the player is, far everywhere else, every frame, by itself
   That is all. Two draw calls a district at most while it is all near or all far (one, in fact: the other mesh is
   hidden), and a few more while the player stands at its edge and part of it is near.

   ---- layDistrict(def) ----
     id       its name: names the meshes and seeds every roll, so the same district is laid every time
     look     'grey' (dark stone, slate, iron: the working town) or 'pale' (pale dressed stone and red tile: the
              Crown's street). A street may have its own
     bounds   [x0, x1, z0, z1], or `poly`: [[x, z], ...] in order: no plot crosses it
     streets  the rows. Each { pts: [[x, z], ...], wide (the street's width, wall to wall: 8), sides ('both', 'left'
              or 'right' of the way its points run), look, storeys ([2, 4]: least and most), shops (0.2: the share of
              houses with a shop front), jetty (0.5: the share of grey houses whose upper floors stand out), width
              ([5.5, 9]: a plot's frontage), depth ([8, 11.5]), set ([0, 0.4]: how far a front stands back from the
              street's edge), gap (0.07: how often an alley is left between two houses), roofs ({ side, front, hip,
              mansard }: weights) }. Plots are laid end to end along each side of each stretch, every house facing
              the street; neighbours share a wall. A plot that would cross the bounds, a kept place, another street
              or a house already laid is not laid, and the row carries on past it
     keep     places to leave empty for great buildings, squares and yards: [x0, x1, z0, z1], { x, z, r } or { poly }
     ok       (x, z) => true where a house's corner may stand, if the three above do not say it
     ground   (x, z) => the ground's height (default: `cityY`, the city's own slope). A house's floor is set at the
              higher end of its front, with a plinth down into the ground under the rest and steps down to the street
              at its door, so a row on a slope steps
     block    56: the grain of the switch, in metres. Houses are grouped in squares of this size and each group is
              near or far together
   It returns a District:
     id, houses (each a sheet: x, z, yaw, w, d, n storeys, F its floor, E its eaves over the floor, top, look, roof...),
     near, far          the two meshes: every house of the district in each, merged
     tris               { near, far }: triangles in each; bytes: what the two hold in memory
     add(g, zone)       put it in the world; remove() takes it out again, meshes and solids
     solid(zone)        only what is solid (add calls it): a box to each house's eaves, three under its roof, its
                        stacks and dormers; and two floors for the whole district, which answer with the roof, the
                        stack's cap or the door's steps under a body. A roof holds whoever lands on it
     update(x, z)       THE SWITCH: call it with where the player stands; cheap (a distance to each group, and
                        nothing more unless one changed). A group within `SWITCH.near` metres is drawn near, and
                        goes far again beyond `SWITCH.far`. `watch` calls it for you
     show('near' | 'far' | 'auto')   holds the whole district at one finish, for a picture or a count
     roofAt(x, z)       the height of whatever of the district is under a place, or -Infinity

   ---- one house, if a piece wants one by itself (an inn's neighbour, a house on a corner) ----
     house(spec, place) -> a sheet; spec { w, d, storeys, roof, look, shop, jetty, chimney, party: { left, right }, seed },
     place { x, z, yaw, floor, low, ground }. The front faces (sin yaw, cos yaw). `standAlone([sheets], id)` makes a
     District of sheets a piece has placed by hand, with everything above.

   What it costs, measured (Session 3539's entry has the table): about 1,050 triangles a house near and 30 far.
   `PLAN`, `cityY` and the rest are `./ironhaven.js`'s, which imports nothing of this */
import { G } from '../game/ctx.js';
import { setFlag, flag } from '../game/state.js';
import { SURF } from './kit.js';
import * as Land from './land.js';
import { U } from '../render/shared.js';
import { PLAN, cityY } from './ironhaven.js';
import { Buf, plan, near, far, solids, farMaterial, nearMaterial, stream, hashStr, mix32, bytesOf, LOOKS, ROOFS } from './ironhaven-kit-house.js';

export { LOOKS, ROOFS };
export const SWITCH = { near: 70, far: 95 };   /* a group of houses within `near` metres of the player is drawn in full; it is a box again beyond `far` */
const STREET = { wide: 8, sides: 'both', storeys: [2, 4], shops: 0.2, jetty: 0.5, width: [5.5, 9], depth: [8, 11.5], set: [0, 0.4], gap: 0.07 };
const ROOF_W = { grey: { side: 0.5, front: 0.4, hip: 0.1, mansard: 0 }, pale: { side: 0.5, front: 0.12, hip: 0.08, mansard: 0.3 } };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------- one house ---------------- */
export function house(spec, place) { return plan(spec, place); }

/* ---------------- the rule that lays a district out ---------------- */
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
/* the corners of a plot, and whether two plots overlap (their sides are never parallel to the axes, so: separating axes) */
const corners = (p) => { const X = [p.cs, -p.sn], Z = [p.sn, p.cs], a = p.w / 2, b = p.d / 2; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [p.x + X[0] * u + Z[0] * v, p.z + X[1] * u + Z[1] * v]); };
function overlap(A, B, slack = 0.06) {
  for (const P of [A, B]) for (const ax of [[P.cs, -P.sn], [P.sn, P.cs]]) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const c of A.c) { const v = c[0] * ax[0] + c[1] * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const c of B.c) { const v = c[0] * ax[0] + c[1] * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 < b0 + slack || b1 < a0 + slack) return false;
  }
  return true;
}
const rollRoof = (W, r) => { let t = 0; for (const k of ROOFS) t += W[k] || 0; let v = r * t; for (const k of ROOFS) { v -= W[k] || 0; if (v <= 0) return k; } return 'side'; };

export function layDistrict(def) {
  const ground = def.ground || cityY, base = hashStr('ironhaven:' + def.id), plots = [], grid = new Map(), CELL = 24;
  const streets = (def.streets || []).map((s) => ({ ...STREET, look: def.look || 'grey', ...s }));
  const keeps = def.keep || [];
  const inside = (x, z) => {
    if (def.bounds && (x < def.bounds[0] || x > def.bounds[1] || z < def.bounds[2] || z > def.bounds[3])) return false;
    if (def.poly && !inPoly(x, z, def.poly)) return false;
    if (def.ok && !def.ok(x, z)) return false;
    for (const k of keeps) { if (Array.isArray(k)) { if (x > k[0] && x < k[1] && z > k[2] && z < k[3]) return false; } else if (k.poly) { if (inPoly(x, z, k.poly)) return false; } else if (Math.hypot(x - k.x, z - k.z) < k.r) return false; }
    return true;
  };
  const fits = (p, own, seg) => {
    const C = p.c, pts = [...C, [p.x, p.z]]; for (let i = 0; i < 4; i++) pts.push([(C[i][0] + C[(i + 1) % 4][0]) / 2, (C[i][1] + C[(i + 1) % 4][1]) / 2]);
    for (const q of pts) if (!inside(q[0], q[1])) return false;
    for (const s of streets) for (let i = 0; i < s.pts.length - 1; i++) { if (s === own && i === seg) continue; const lim = s.wide / 2 - 0.2; for (const q of pts) if (segDist(q[0], q[1], s.pts[i], s.pts[i + 1]) < lim) return false; }
    const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
    for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const a = grid.get(i + ',' + j); if (a) for (const o of a) if (overlap(p, o)) return false; }
    let lo = 1e9, hi = -1e9; for (const q of pts) { const y = ground(q[0], q[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > 4) return false;   /* no house on a rock face */
    p.low = lo; return true;
  };
  const put = (p) => { const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(p); plots.push(p); };

  streets.forEach((s, si) => {
    for (const side of s.sides === 'both' ? [-1, 1] : [s.sides === 'left' ? -1 : 1]) for (let seg = 0; seg < s.pts.length - 1; seg++) {
      const A = s.pts[seg], B = s.pts[seg + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len;
      const nx = side * -tz, nz = side * tx, yaw = Math.atan2(-nx, -nz), cs = Math.cos(yaw), sn = Math.sin(yaw);   /* the house looks back at the street */
      const r = stream(mix32(base, si * 131 + seg * 7 + (side > 0 ? 1 : 0)));
      let at = 0, idx = 0, prev = null, run = lerp(s.storeys[0], s.storeys[1], r());
      while (at < len - s.width[0] + 0.01) {
        let w = lerp(s.width[0], s.width[1], r()); const left = len - at; if (left - w < s.width[0]) w = left <= s.width[1] + 1.5 ? left : left / 2; w = Math.round(w * 20) / 20;
        const d = Math.round(lerp(s.depth[0], s.depth[1], r()) * 10) / 10, set = Math.round(lerp(s.set[0], s.set[1], r() < 0.5 ? 0 : r()) * 20) / 20;
        const off = s.wide / 2 + set + d / 2, p = { x: A[0] + tx * (at + w / 2) + nx * off, z: A[1] + tz * (at + w / 2) + nz * off, yaw, cs, sn, w, d, set, street: si, seg, side, i: idx };
        p.c = corners(p);
        if (!fits(p, s, seg)) { at += 2; prev = null; continue; }
        /* the house's own rolls come off a stream of its own: what its neighbours are does not change it */
        const hr = stream(mix32(base, mix32(si * 131 + seg * 7 + (side > 0 ? 1 : 0), idx + 1))), look = s.look;
        run = lerp(run, lerp(s.storeys[0], s.storeys[1], hr()), 0.7); p.storeys = Math.max(s.storeys[0], Math.min(s.storeys[1], Math.round(run + (hr() - 0.5) * 1.2)));
        p.look = look; p.roof = rollRoof(s.roofs || ROOF_W[look], hr()); p.shop = hr() < s.shops; p.jetty = hr() < s.jetty; p.seed = mix32(base, mix32(si * 977 + seg * 31 + (side > 0 ? 5 : 3), idx * 2654435761));
        p.prev = prev; if (prev) prev.next = p; put(p); prev = p; idx++; at += w;
        if (r() < s.gap) { at += 1.4 + r() * 1.4; prev = null; }
      }
    }
  });
  /* each plot's floor, then its sheet; then what each shows of its side walls over and behind its neighbour */
  const houses = plots.map((p) => {
    const fl = [p.c[2], p.c[3]].map((q) => ground(q[0], q[1])), fm = ground((p.c[2][0] + p.c[3][0]) / 2, (p.c[2][1] + p.c[3][1]) / 2);
    const floor = Math.max(fl[0], fl[1], fm) + (p.look === 'pale' ? 0.34 : 0.12);
    /* on the left of a street its houses' own x runs with the street, on the right against it */
    const L = p.side < 0 ? p.prev : p.next, R = p.side < 0 ? p.next : p.prev;
    const h = plan({ w: p.w, d: p.d, storeys: p.storeys, roof: p.roof, look: p.look, shop: p.shop, jetty: p.jetty, party: { left: !!L, right: !!R }, seed: p.seed }, { x: p.x, z: p.z, yaw: p.yaw, floor, low: p.low, ground });
    h.plot = p; p.h = h; h.id = def.id + ':' + p.street + ':' + p.seg + (p.side < 0 ? 'l' : 'r') + ':' + p.i; return h;
  });
  for (const h of houses) {
    const p = h.plot, cover = (o) => { const oh = o.h, zf = h.zf - (o.set - p.set); return { top: oh.F + oh.E - h.F, z0: zf - o.d, z1: zf + oh.j }; };
    const L = p.side < 0 ? p.prev : p.next, R = p.side < 0 ? p.next : p.prev; if (L) h.pl = cover(L); if (R) h.pr = cover(R);
  }
  return standAlone(houses, def.id, def.block);
}

/* ---------------- a district of sheets: its meshes, its solids, its switch ---------------- */
export function standAlone(houses, id, block = 56) {
  // groups, for the switch: squares of `block` metres, each a run of both meshes
  const key = (h) => Math.floor(h.x / block) + ',' + Math.floor(h.z / block), by = new Map();
  for (const h of houses) { const k = key(h); if (!by.has(k)) by.set(k, []); by.get(k).push(h); }
  const N = new Buf(false, 1 << 15), Fb = new Buf(true, 1 << 11), blocks = [];
  houses = [];
  for (const list of by.values()) {
    const b = { n0: N.mark(), f0: Fb.mark(), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, near: false, houses: list.length };
    for (const h of list) { near(N, h); far(Fb, h); const rad = Math.hypot(h.w, h.d) / 2; b.x0 = Math.min(b.x0, h.x - rad); b.x1 = Math.max(b.x1, h.x + rad); b.z0 = Math.min(b.z0, h.z - rad); b.z1 = Math.max(b.z1, h.z + rad); houses.push(h); }
    b.n1 = N.mark(); b.f1 = Fb.mark(); blocks.push(b);
  }
  const D = { id, houses, blocks, tris: { near: N.ni / 3, far: Fb.ni / 3 }, mode: 'auto', zone: null, handles: null };
  const mesh = (B, mat, name) => { const m = new THREE.Mesh(B.geometry(), [mat]); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; };
  D.near = mesh(N, nearMaterial(), 'ironhaven:' + id + ':near'); D.near.castShadow = true;
  D.far = mesh(Fb, farMaterial(), 'ironhaven:' + id + ':far');
  D.bytes = bytesOf(D.near.geometry) + bytesOf(D.far.geometry);
  D.box = blocks.reduce((a, b) => [Math.min(a[0], b.x0), Math.max(a[1], b.x1), Math.min(a[2], b.z0), Math.max(a[3], b.z1)], [1e9, -1e9, 1e9, -1e9]);

  /* the switch. Each mesh draws the runs of its groups that are in its finish: neighbouring runs as one */
  const apply = () => {
    for (const [m, want, a, z] of [[D.near, true, 'n0', 'n1'], [D.far, false, 'f0', 'f1']]) {
      const g = m.geometry; g.clearGroups(); let s = -1, e = -1;
      for (const b of blocks) { if (b.near !== want || b[z] === b[a]) continue; if (b[a] === e) e = b[z]; else { if (e > s) g.addGroup(s, e - s, 0); s = b[a]; e = b[z]; } }
      if (e > s) g.addGroup(s, e - s, 0); m.visible = g.groups.length > 0;
    }
  };
  D.update = (x, z) => {
    if (D.mode !== 'auto') return;
    let ch = false; const n2 = SWITCH.near * SWITCH.near, f2 = SWITCH.far * SWITCH.far;
    for (const b of blocks) { const dx = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0, d2 = dx * dx + dz * dz, want = d2 < (b.near ? f2 : n2); if (want !== b.near) { b.near = want; ch = true; } }
    if (ch) apply();
  };
  D.show = (mode) => { D.mode = mode; if (mode === 'auto') { const p = G.player && G.player.pos; if (p) D.update(p.x, p.z); return D; } for (const b of blocks) b.near = mode === 'near'; apply(); return D; };
  apply();

  /* what is solid: boxes in the zone's own grid, and two floors over the whole district that answer from a grid of
     their own. A roof, a stack's cap and a dormer are one floor and the doors' steps another, because a floor
     answers with one height at a place and a step lies under an eave */
  const TC = 8, hash = [new Map(), new Map()];
  for (const h of houses) {
    const S = (h.solid = solids(h));
    for (const t of S.tops) { t.h = h; const wx = h.x + t.lx * h.cs + t.lz * h.sn, wz = h.z - t.lx * h.sn + t.lz * h.cs, rad = Math.hypot(t.hx, t.hz), M = hash[t.low ? 1 : 0];
      for (let j = Math.floor((wz - rad) / TC); j <= Math.floor((wz + rad) / TC); j++) for (let i = Math.floor((wx - rad) / TC); i <= Math.floor((wx + rad) / TC); i++) { const k = i + ',' + j; let a = M.get(k); if (!a) M.set(k, (a = [])); a.push(t); } }
  }
  const topAt = (M, x, z) => {
    const a = M.get(Math.floor(x / TC) + ',' + Math.floor(z / TC)); if (!a) return -Infinity; let y = -Infinity;
    for (const t of a) { const h = t.h, dx = x - h.x, dz = z - h.z, lx = dx * h.cs - dz * h.sn, lz = dx * h.sn + dz * h.cs; if (Math.abs(lx - t.lx) > t.hx || Math.abs(lz - t.lz) > t.hz) continue; const v = t.y(lx, lz); if (v > y) y = v; }
    return y;
  };
  D.roofAt = (x, z) => topAt(hash[0], x, z);
  D.solid = (zone) => {
    if (D.handles) return D; const H = (D.handles = { zone, its: [], floors: [] });
    for (const h of houses) for (const b of h.solid.boxes) H.its.push(zone.box(h.x + b[0] * h.cs + b[1] * h.sn, h.z - b[0] * h.sn + b[1] * h.cs, b[2], b[3], h.yaw, b[4], b[5]));
    const cx = (D.box[0] + D.box[1]) / 2, cz = (D.box[2] + D.box[3]) / 2, hx = (D.box[1] - D.box[0]) / 2 + 2, hz = (D.box[3] - D.box[2]) / 2 + 2;
    for (const M of hash) { let lx0 = NaN, lz0 = NaN, y0 = 0; const at = (lx, lz) => { if (lx !== lx0 || lz !== lz0) { lx0 = lx; lz0 = lz; y0 = topAt(M, cx + lx, cz + lz); } return y0; }; const f = zone.floor(cx, cz, hx, hz, 0, at); f.in = (lx, lz) => at(lx, lz) > -Infinity; H.floors.push(f); }
    return D;
  };
  D.add = (g, zone) => { g.add(D.near, D.far); D.group = g; if (zone) D.solid(zone); return D; };
  D.remove = () => {
    if (D.group) { D.group.remove(D.near, D.far); D.group = null; }
    const H = D.handles; if (H) { for (const it of H.its) H.zone.remove(it); for (const f of H.floors) { const i = H.zone.floors.indexOf(f); if (i >= 0) H.zone.floors.splice(i, 1); } D.handles = null; }
    return D;
  };
  D.dispose = () => { D.remove(); D.near.geometry.dispose(); D.far.geometry.dispose(); };
  return D;
}

/* ---------------- the switch, kept by itself ----------------
   `watch(g, districts)` hangs one empty thing in the region's group that asks, as each frame is drawn, where the
   player is, and tells each district. It returns the list it keeps: push a district onto it later and it is watched
   too. Nothing is asked while another region is the one loaded */
export function watch(g, districts = [], region = 'ironhaven') {
  const o = new THREE.Object3D(); o.name = 'ironhaven:kit:watch'; o.districts = districts; o.each = null;
  o.updateMatrixWorld = () => { if (G.region !== region) return; if (o.each) o.each(); const p = G.player && G.player.pos; if (p) for (const d of o.districts) d.update(p.x, p.z); };
  g.add(o); return o;
}

/* ---------------- no grass in a street ----------------
   The land's own paint (world/ironhaven.js, `paint`) is where a street's bare ground belongs, and is not a piece's to
   edit. Until a district's streets are painted there, `bareStreets([{ pts, wide }, ...])` strokes them onto the loaded
   land's mask as bare, stony ground, so that no grass grows through paving laid on them. The mask is made again each
   time the region is loaded: call this again on the bus's 'region'. It returns what puts the ground back */
export function bareStreets(list) {
  const c = Land.maskCanvas, tex = U.maskA.value; if (!c || !tex || G.region !== 'ironhaven') return () => {};
  const g = c.getContext('2d'), k = Land.MASK_N / Land.SIZE, X = (v) => (v + Land.HALF) * k;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const s of list) for (const q of s.pts) { const m = s.wide / 2 + 4; x0 = Math.min(x0, q[0] - m); x1 = Math.max(x1, q[0] + m); z0 = Math.min(z0, q[1] - m); z1 = Math.max(z1, q[1] + m); }
  const px = Math.max(0, Math.floor(X(x0))), pz = Math.max(0, Math.floor(X(z0))), pw = Math.min(Land.MASK_N, Math.ceil(X(x1))) - px, ph = Math.min(Land.MASK_N, Math.ceil(X(z1))) - pz; if (pw <= 0 || ph <= 0) return () => {};
  const was = g.getImageData(px, pz, pw, ph);
  g.save(); g.filter = 'blur(1.2px)'; g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = '#00c800';
  for (const s of list) { g.lineWidth = s.wide * k; g.beginPath(); s.pts.forEach((q, i) => (i ? g.lineTo(X(q[0]), X(q[1])) : g.moveTo(X(q[0]), X(q[1])))); g.stroke(); }
  g.restore(); tex.needsUpdate = true;
  return () => { if (Land.maskCanvas === c && G.region === 'ironhaven') { g.putImageData(was, px, pz); tex.needsUpdate = true; } };
}

/* ---------------- the sample street ----------------
   Not the city: a street to judge the kit by, about twenty houses of each look facing each other up the slope in Low
   Town's east half. It stands only while the world's flag `ironkit` is set, which the two jump-ins below set and
   nothing else does (as riding's `ride`), so the districts' ground is empty for the pieces that build them */
export const SAMPLE = { a: [34, -108], b: [146, -186], wide: 9, id: 'sample' };
function sampleStreet() {
  const S = SAMPLE, row = { pts: [S.a, S.b], wide: S.wide, shops: 0.3 };
  const D = layDistrict({ id: S.id, streets: [{ ...row, sides: 'left', look: 'grey', storeys: [2, 4] }, { ...row, sides: 'right', look: 'pale', storeys: [3, 4], set: [0, 0], gap: 0.03, shops: 0.2 }], block: 48 });
  /* its paving: setts between two kerbs, laid on the slope. The King's Way's own paving is piece 5's */
  const B = new Buf(false, 1 << 10), len = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), tx = (S.b[0] - S.a[0]) / len, tz = (S.b[1] - S.a[1]) / len, n = Math.ceil((len + 16) / 4), hw = S.wide / 2 + 0.5;
  B.at({ x: 0, F: 0, z: 0, cs: 1, sn: 0, seed: 3539 });
  const P = (i, o) => { const s = -8 + (len + 16) * i / n, x = S.a[0] + tx * s - tz * o, z = S.a[1] + tz * s + tx * o; return [x, cityY(x, z) + 0.07 + (Math.abs(o) < hw - 0.7 ? 0.04 * (1 - Math.abs(o) / hw) : 0.11), z]; };
  const cuts = [-hw, -hw + 0.7, 0, hw - 0.7, hw];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const kerb = k === 0 || k === 3; B.ink(kerb ? 0x8a8a86 : 0x6f6e6a, kerb ? SURF.slab : SURF.stone, 0.05); const a = P(i, cuts[k]), b = P(i, cuts[k + 1]), c = P(i + 1, cuts[k + 1]), d = P(i + 1, cuts[k]); B.quad(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); }
  const m = new THREE.Mesh(B.geometry(), nearMaterial()); m.name = 'ironhaven:sample:paving'; m.matrixAutoUpdate = false; m.receiveShadow = true;
  D.paving = m; return D;
}
const kitState = { g: null, zone: null, sample: null, watch: null, bared: null };
/* stands the sample street or takes it away, by the flag. Asked when the region is built or loaded, when a flag
   changes, when a jump-in's banner comes up, and as each frame is drawn: cheap when nothing has changed */
function sync() {
  const K = kitState; if (!K.g) return;
  const want = G.region === 'ironhaven' && !!flag('ironkit');
  if (want && !K.sample) { const t0 = performance.now(); K.sample = sampleStreet(); K.sample.ms = performance.now() - t0; }
  if (want && !K.sample.group) { K.sample.add(K.g, K.zone); K.g.add(K.sample.paving); K.watch.districts.push(K.sample); }
  else if (!want && K.sample && K.sample.group) { K.sample.remove(); K.g.remove(K.sample.paving); K.watch.districts.length = 0; if (K.bared) { K.bared(); K.bared = null; } }
  if (want && !K.bared) { const S = SAMPLE, len = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), tx = (S.b[0] - S.a[0]) / len * 8, tz = (S.b[1] - S.a[1]) / len * 8; K.bared = bareStreets([{ pts: [[S.a[0] - tx, S.a[1] - tz], [S.b[0] + tx, S.b[1] + tz]], wide: S.wide + 2.5 }]); }
}
G.on('region', () => { kitState.bared = null; sync(); });   /* the land's mask was made again: the street's bare ground with it */
for (const ev of ['flag', 'banner', 'built']) G.on(ev, () => sync());

export const KIT = {
  id: 'kit', order: 1, replaces: [],
  build(g, zone) { const K = kitState; K.g = g; K.zone = zone; K.watch = watch(g, []); K.watch.each = sync; sync(); return K; },
  jumps(kit) {
    const S = SAMPLE, len = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), tx = (S.b[0] - S.a[0]) / len, tz = (S.b[1] - S.a[1]) / len, C = PLAN.crag;
    const setup = () => { kit.leaper(200); kit.S.c.glide = true; setFlag('ironkit', 'street'); };
    return {
      'ironhaven-kit': { name: 'Ironhaven: a sample street', what: 'A street of about forty houses stood inside the city’s wall to judge how its houses will be made. It is not the city: no district is built yet. You stand at the low end of the street on a clear morning, looking up it. On your left is the old town’s look: dark stone, steep slate roofs, upper floors that stand out over the street, shutters, iron lamps and signs. On your right is the Crown’s look: pale stone, tall windows, red tile, balconies. No two houses should look the same. Nobody lives here and no door opens. You can leap onto the roofs and walk them.', hour: 9.5, zone: 'ironhaven',
        say: 'A sample street: the old town’s houses on the left, the Crown’s on the right. Jump onto a roof.',
        at: kit.facing(S.a[0] + tx * 10, S.a[1] + tz * 10, S.b[0], S.b[1]), setup },
      'ironhaven-kit-far': { name: 'Ironhaven: the sample street from the rock', what: 'The same sample street, seen from the top of the rock where the keep will stand, about three hundred metres off and seventy metres up. From here its houses are drawn the cheap way: plain walls and a roof each, with their windows painted on. Walk or glide toward it and each group of houses changes to its full finish as you come within about seventy metres. Does the far street read as houses, and do you see it change?', hour: 9.5, zone: 'ironhaven',
        say: 'The sample street from 300 m: its houses are drawn the cheap way from here.',
        at: kit.facing(C.x + 14, C.z + 36, (S.a[0] + S.b[0]) / 2, (S.a[1] + S.b[1]) / 2), setup },
    };
  },
};
