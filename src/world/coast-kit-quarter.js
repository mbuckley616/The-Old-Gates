/* global THREE */
/* The Gilded Coast's house kit, the quarter (Session 3703): the rule that lays its streets, and the thing that draws them
   near where the player is and far everywhere else. `world/coast-kit.js` is the contract; only it imports this file.
   After Ironhaven's (world/ironhaven-kit.js), with these differences: a side or a back that looks onto a street is a front;
   a villa's plot holds its garden; and what is near is drawn a block at a time as the player comes to it, and let go again
   behind them, so 600 houses cost the start of the region nothing but their far shapes */
import { drain } from '../core/util.js';
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { Pen, wallMaterial, farMaterial } from './coast-kit-mat.js';
import { plan, near, far, solids, ROOFS, LOOKS } from './coast-kit-house.js';
import { stream, hashStr, mix32, bytesOf } from './ironhaven-kit-house.js';

/* metres. A block of houses is drawn in full within `near` of the player and is a far shape again beyond `far`; its full
   shape is begun, a house at a time, within `make`, and let go beyond `drop` */
export const SWITCH = { near: 70, far: 95, make: 130, drop: 230 };
const lerp = (a, b, t) => a + (b - a) * t;

/* the registers: what a street of each is when nothing else is said. `mix`: which of the looks a house of it wears */
export const REGISTERS = {
  avenue: { looks: () => 'avenue', wide: 20, storeys: [4, 5], width: [8.5, 13], depth: [11, 14], set: [0, 0], gap: 0.02, shops: 0.7, stairs: 0, arcade: 'wide', yard: 0, wash: 0 },
  hill: { looks: () => 'hill', wide: 8, storeys: [2, 3], width: [12, 17], depth: [9, 12], set: [0, 0], gap: 0, shops: 0, stairs: 0, arcade: 0, yard: [2.6, 4.2], wash: 0 },
  old: { looks: () => 'old', wide: 4.5, storeys: [2, 4], width: [5, 7.5], depth: [7, 9.5], set: [0, 0.45], gap: 0.06, shops: 0.22, stairs: 0.3, arcade: 0, yard: 0, wash: 0.4 },
  basins: { looks: (r, s) => (r < s.stores ? 'store' : 'sailor'), stores: 0.6, wide: 9, storeys: [3, 4], width: [7, 10], depth: [9, 12], set: [0, 0.2], gap: 0.05, shops: 0.25, stairs: 0.12, arcade: 0, yard: 0, wash: 0.1 },
  port: { looks: (r, s) => (r < s.stores ? 'store' : 'sailor'), stores: 0.18, wide: 6, storeys: [2, 3], width: [5.5, 8], depth: [7, 10], set: [0, 0.3], gap: 0.08, shops: 0.25, stairs: 0.25, arcade: 0, yard: 0, wash: 0.25 },
  farm: { looks: () => 'farm', wide: 6, storeys: [1, 2], width: [9, 13], depth: [7, 9], set: [0, 1], gap: 0.8, shops: 0, stairs: 0.3, arcade: 0, yard: 0, wash: 0 },
};
const UP = { avenue: 0.42, hill: 0.36, old: 0.14, store: 0.3, sailor: 0.18, farm: 0.14 };   /* how far a floor lies over the highest ground at its front */

const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
function overlap(A, B, slack = 0.06) {
  for (const P of [A, B]) for (const ax of [[P.cs, -P.sn], [P.sn, P.cs]]) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const c of A.c) { const v = c[0] * ax[0] + c[1] * ax[1]; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const c of B.c) { const v = c[0] * ax[0] + c[1] * ax[1]; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 < b0 + slack || b1 < a0 + slack) return false;
  }
  return true;
}
const rollRoof = (W, r) => { const w = { ...W, flat: (W.flat || 0) + (W.mansard || 0) }; let t = 0; for (const k of ROOFS) t += w[k] || 0; let v = r * t; for (const k of ROOFS) { v -= w[k] || 0; if (v <= 0) return k; } return 'side'; };

/* ---------------- the rule that lays a quarter out ---------------- */
export const layQuarter = (def) => drain(quarterSteps(def));
export function* quarterSteps(def) {
  const ground = def.ground || ((x, z) => Land.heightAt(x, z)), base = hashStr('coast:' + def.id), plots = [], grid = new Map(), CELL = 24, keeps = def.keep || [];
  const streets = (def.streets || []).map((s) => { const look = REGISTERS[s.look || def.look] ? s.look || def.look : 'avenue'; return { sides: 'both', ...REGISTERS[look], ...s, look, reg: REGISTERS[look] }; });
  const inside = (x, z) => {
    if (def.bounds && (x < def.bounds[0] || x > def.bounds[1] || z < def.bounds[2] || z > def.bounds[3])) return false; if (def.poly && !inPoly(x, z, def.poly)) return false; if (def.ok && !def.ok(x, z)) return false;
    for (const k of keeps) { if (Array.isArray(k)) { if (x > k[0] && x < k[1] && z > k[2] && z < k[3]) return false; } else if (k.poly) { if (inPoly(x, z, k.poly)) return false; } else if (Math.hypot(x - k.x, z - k.z) < k.r) return false; } return true;
  };
  const onStreet = (x, z) => { for (const s of streets) for (let i = 0; i < s.pts.length - 1; i++) if (segDist(x, z, s.pts[i], s.pts[i + 1]) < s.wide / 2 + 0.3) return true; return def.open ? !!def.open(x, z) : false; };
  const fits = (p, own, seg) => {
    const C = p.c, pts = [...C, [p.x, p.z]]; for (let i = 0; i < 4; i++) pts.push([(C[i][0] + C[(i + 1) % 4][0]) / 2, (C[i][1] + C[(i + 1) % 4][1]) / 2]);
    for (const q of pts) if (!inside(q[0], q[1])) return false;
    for (const s of streets) for (let i = 0; i < s.pts.length - 1; i++) { if (s === own && i === seg) continue; const lim = s.wide / 2 - 0.2, a = s.pts[i], b = s.pts[i + 1]; if (Math.min(a[0], b[0]) - lim > p.x + p.rad || Math.max(a[0], b[0]) + lim < p.x - p.rad || Math.min(a[1], b[1]) - lim > p.z + p.rad || Math.max(a[1], b[1]) + lim < p.z - p.rad) continue; for (const q of pts) if (segDist(q[0], q[1], a, b) < lim) return false; }
    const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL); for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const a = grid.get(i + ',' + j); if (a) for (const o of a) if (overlap(p, o)) return false; }
    let lo = 1e9, hi = -1e9; for (const q of pts) { const y = ground(q[0], q[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > 4.5) return false;   /* no house on a rock face */
    p.low = lo; return true;
  };
  const put = (p) => { const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(p); plots.push(p); };

  for (const [si, s] of streets.entries()) {
    for (const side of s.sides === 'both' ? [-1, 1] : [s.sides === 'left' ? -1 : 1]) for (let seg = 0; seg < s.pts.length - 1; seg++) {
      const A = s.pts[seg], B = s.pts[seg + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len, nx = side * -tz, nz = side * tx, yaw = Math.atan2(-nx, -nz), cs = Math.cos(yaw), sn = Math.sin(yaw);
      yield; const r = stream(mix32(base, si * 131 + seg * 7 + (side > 0 ? 1 : 0))), arc = s.arcade === 'wide' ? s.wide >= 20 : s.arcade; let at = 0, idx = 0, prev = null, run = lerp(s.storeys[0], s.storeys[1], r()), roll = null;
      /* a plot is the house and, for a villa, its garden: `gl` and `gr` at its sides (as it looks out), `front` before it */
      const lot = (w, R) => {
        const y = s.yard, gl = y ? 1.0 + R.gl * 1.5 : 0, gr = y ? 1.0 + R.gr * 1.5 : 0, front = y ? lerp(y[0], y[1], R.f) : 0, hw = w - gl - gr, set = arc ? 0 : R.set, d = R.d, u = side < 0 ? at + gl + hw / 2 : at + gr + hw / 2, off = s.wide / 2 + set + front + d / 2;
        const p = { x: A[0] + tx * u + nx * off, z: A[1] + tz * u + nz * off, yaw, cs, sn, w: hw, d, set: set + front, gl, gr, front, street: si, seg, side, i: idx, lot: w, rad: Math.hypot(w, d + front) }, a = hw / 2, b = d / 2;
        p.c = [[-a - gl, -b], [a + gr, -b], [a + gr, b + front], [-a - gl, b + front]].map(([q, v]) => [p.x + cs * q + sn * v, p.z - sn * q + cs * v]); p.f = [[-a, b], [0, b], [a, b]].map(([q, v]) => [p.x + cs * q + sn * v, p.z - sn * q + cs * v]); return p;
      };
      let tried = 0; while (at < len - s.width[0] + 0.01) {
        if (++tried % 12 === 0) yield;
        if (!roll) roll = { w: r(), d: Math.round(lerp(s.depth[0], s.depth[1], r()) * 10) / 10, set: Math.round(lerp(s.set[0], s.set[1], r() < 0.5 ? 0 : r()) * 20) / 20, gl: r(), gr: r(), f: r(), gap: r(), alley: r() };
        const left = len - at; let w = lerp(s.width[0], s.width[1], roll.w); if (left - w < s.width[0]) w = left <= s.width[1] + 1.5 ? left : left / 2; w = Math.floor(w * 20) / 20;
        let p = null; for (const [ww, dd] of [[w, roll.d], [w, s.depth[0]], [Math.min(w, s.width[0]), s.depth[0]]]) { const q = lot(ww, { ...roll, d: dd }); if (fits(q, s, seg)) { p = q; break; } } if (!p) { at += 0.75; prev = null; continue; }
        const hr = stream(mix32(base, mix32(si * 131 + seg * 7 + (side > 0 ? 1 : 0), idx + 1))); run = lerp(run, lerp(s.storeys[0], s.storeys[1], hr()), 0.7); p.storeys = Math.max(s.storeys[0], Math.min(s.storeys[1], Math.round(run + (hr() - 0.5) * 1.2)));
        p.look = s.reg.looks(hr(), s); p.roof = rollRoof(s.roofs && !s.reg.keepRoofs ? s.roofs : LOOKS[p.look].roofs, hr()); p.shop = hr() < s.shops; p.stair = hr() < s.stairs; p.arcade = arc ? (arc === true ? true : hr() < arc) : false; p.wash = hr() < s.wash; p.seed = mix32(base, mix32(si * 977 + seg * 31 + (side > 0 ? 5 : 3), idx * 2654435761));
        p.prev = prev; if (prev) prev.next = p; put(p); prev = p; idx++; at += p.lot; if (roll.gap < s.gap && !p.arcade) { at += 1.4 + roll.alley * 1.4; prev = null; } roll = null;
      }
    }
  }
  /* each plot's floor, then its sheet, then who stands against whom */
  const houses = []; for (const p of plots) { if (!(houses.length & 15)) yield; houses.push(((p) => {
    const L = p.side < 0 ? p.prev : p.next, R = p.side < 0 ? p.next : p.prev, floor = Math.max(...p.f.map((q) => ground(q[0], q[1]))) + (p.arcade ? 0.16 : UP[p.look]), w = p.look === 'hill' || p.gl > 0, a = p.w / 2, b = p.d / 2, out = (q, v) => onStreet(p.x + p.cs * q + p.sn * v, p.z - p.sn * q + p.cs * v);
    const dress = { L: !L && out(-a - p.gl - 2.5, b - 2), R: !R && out(a + p.gr + 2.5, b - 2), B: out(0, -b - 2.5) };
    const h = plan({ w: p.w, d: p.d, storeys: p.storeys, roof: p.roof, look: p.look, shop: p.shop, stair: p.stair, arcade: p.arcade, dress, party: w ? {} : { left: L ? true : null, right: R ? true : null }, yard: p.front ? { front: p.front, left: p.gl, right: p.gr, wallL: true, wallR: !R, high: 1.9 } : null, seed: p.seed }, { x: p.x, z: p.z, yaw: p.yaw, floor, low: p.low, ground });
    h.plot = p; p.h = h; h.id = def.id + ':' + p.street + ':' + p.seg + (p.side < 0 ? 'l' : 'r') + ':' + p.i; return h;
  })(p)); }
  for (const h of houses) { const p = h.plot, L = p.side < 0 ? p.prev : p.next, R = p.side < 0 ? p.next : p.prev; if (h.pl) h.pl = { h: L.h, off: L.set - p.set }; if (h.pr) h.pr = { h: R.h, off: R.set - p.set }; }
  /* washing across a narrow street, from a house's window to one over the way, above anybody's head */
  for (const h of houses) { const p = h.plot; if (!p.wash || h.n < 2) continue; const s = streets[p.street], k = 1 + (h.seed & 1) % (h.n - 1), y = h.sy[k] + 1.6, x = ((h.seed >>> 4) % 100 / 100 - 0.5) * (h.w - 1.6), z = h.zf + h.zs[k]; if (y < 3.6 || s.wide > 8) continue;
    for (const o of houses) { if (o === h || Math.abs(o.x - h.x) + Math.abs(o.z - h.z) > 40) continue; const wx = h.x + x * h.cs + (h.zf + s.wide + 0.6) * h.sn, wz = h.z - x * h.sn + (h.zf + s.wide + 0.6) * h.cs, dx = wx - o.x, dz = wz - o.z, lx = dx * o.cs - dz * o.sn, lz = dx * o.sn + dz * o.cs; if (Math.abs(lx) > o.w / 2 - 0.4 || lz < 0 || lz > o.zf + 1 || o.cs * h.cs + o.sn * h.sn > -0.7) continue;
      let j = -1; for (let q = 1; q < o.n; q++) if (h.F + y > o.F + o.sy[q] + 0.5 && h.F + y < o.F + o.sy[q + 1] - 0.2) j = q; if (j < 0) continue; const oz = o.zf + o.zs[j], ex = o.x + lx * o.cs + oz * o.sn - h.x, ez = o.z - lx * o.sn + oz * o.cs - h.z; h.line = { x0: x, z0: z, y0: y, x1: ex * h.cs - ez * h.sn, z1: ex * h.sn + ez * h.cs, y1: y }; break; } }
  yield; return yield* standingSteps(houses, def.id, def.block);
}

/* ---------------- a quarter of sheets: its shapes, what is solid of it, its switch ---------------- */
export const standing = (houses, id, block) => drain(standingSteps(houses, id, block));
function* standingSteps(houses, id, block = 56) {
  const by = new Map(), blocks = [], Fb = new Pen(true, 1 << 13); for (const h of houses) { const k = Math.floor(h.x / block) + ',' + Math.floor(h.z / block); if (!by.has(k)) by.set(k, []); by.get(k).push(h); }
  for (const list of by.values()) { const b = { f0: Fb.mark(), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, near: false, houses: list.length, list, mesh: null, pen: null, done: 0 }; yield; for (const h of list) { far(Fb, h); const r = Math.hypot(h.w, h.d) / 2; b.x0 = Math.min(b.x0, h.x - r); b.x1 = Math.max(b.x1, h.x + r); b.z0 = Math.min(b.z0, h.z - r); b.z1 = Math.max(b.z1, h.z + r); } b.f1 = Fb.mark(); blocks.push(b); }
  yield; const D = { id, houses, blocks, tris: { near: 0, far: Fb.ni / 3 }, mode: 'auto', group: null, handles: null, lit: [] };
  D.near = new THREE.Group(); D.near.name = 'coast:kit:' + id + ':near'; D.near.matrixAutoUpdate = false; D.far = new THREE.Mesh(Fb.geometry(), [farMaterial()]); D.far.name = 'coast:kit:' + id + ':far'; D.far.matrixAutoUpdate = false; D.far.receiveShadow = true; D.bytes = bytesOf(D.far.geometry);
  D.box = blocks.reduce((a, b) => [Math.min(a[0], b.x0), Math.max(a[1], b.x1), Math.min(a[2], b.z0), Math.max(a[3], b.z1)], [1e9, -1e9, 1e9, -1e9]);
  for (const h of houses) if (h.lampAt) { const [x, y, z] = h.lampAt, lz = h.zf + z - 0.1; D.lit.push([h.x + x * h.cs + lz * h.sn, h.F + y - 0.35, h.z - x * h.sn + lz * h.cs, 1, 0.62, 0.28, h.great ? 11 : 8]); }

  /* one more house of a block's full shape; true once it is whole */
  const step = (b) => {
    if (b.mesh) return true; if (!b.pen) b.pen = new Pen(false, 1 << 15); if (b.done < b.list.length) near(b.pen, b.list[b.done++]); if (b.done < b.list.length) return false;
    const m = (b.mesh = new THREE.Mesh(b.pen.geometry(), wallMaterial())); b.tris = b.pen.ni / 3; b.pen = null; m.name = D.near.name; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.visible = b.near; m.geometry.computeBoundingSphere(); D.near.add(m); D.tris.near += b.tris; D.bytes += bytesOf(m.geometry); return true;
  };
  const drop = (b) => { if (b.mesh) { D.near.remove(b.mesh); D.tris.near -= b.tris; D.bytes -= bytesOf(b.mesh.geometry); b.mesh.geometry.dispose(); } b.mesh = b.pen = null; b.done = 0; };
  const apply = () => { const g = D.far.geometry; g.clearGroups(); let s = -1, e = -1; for (const b of blocks) { if (b.mesh) b.mesh.visible = b.near; if (b.near) continue; if (b.f0 === e) e = b.f1; else { if (e > s) g.addGroup(s, e - s, 0); s = b.f0; e = b.f1; } } if (e > s) g.addGroup(s, e - s, 0); D.far.visible = g.groups.length > 0; };
  D.update = (x, z, till = 0) => {
    if (D.mode !== 'auto') return; let ch = false, next = null, nd = SWITCH.make * SWITCH.make;
    for (const b of blocks) {
      const dx = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0, d2 = dx * dx + dz * dz, lim = b.near ? SWITCH.far : SWITCH.near, want = d2 < lim * lim;
      if (want !== b.near) { if (want) while (!step(b)); b.near = want; ch = true; } else if (!b.mesh && d2 < nd) { nd = d2; next = b; } else if ((b.mesh || b.pen) && d2 > SWITCH.drop * SWITCH.drop) drop(b);
    }
    if (next) do step(next); while (!next.mesh && performance.now() < till); if (ch) apply();
  };
  D.show = (mode) => { D.mode = mode; if (mode === 'auto') { const p = G.player && G.player.pos; if (p) D.update(p.x, p.z); return D; } for (const b of blocks) { b.near = mode === 'near'; if (b.near) while (!step(b)); } apply(); return D; };
  apply();

  /* what is solid: boxes in the zone's own grid, and a floor over the whole quarter for each layer of what one can stand on
     (`solids`, coast-kit-house.js), since a floor answers with one height at a place */
  const TC = 8, layers = [];
  yield; let done = 0; for (const h of houses) { if (!(++done & 31)) yield; const S = (h.solid = solids(h)); for (const t of S.tops) { t.h = h; const M = layers[t.k] || (layers[t.k] = new Map()), wx = h.x + t.lx * h.cs + t.lz * h.sn, wz = h.z - t.lx * h.sn + t.lz * h.cs, r = Math.hypot(t.hx, t.hz); for (let j = Math.floor((wz - r) / TC); j <= Math.floor((wz + r) / TC); j++) for (let i = Math.floor((wx - r) / TC); i <= Math.floor((wx + r) / TC); i++) { const k = i * 4096 + j; let a = M.get(k); if (!a) M.set(k, (a = [])); a.push(t); } } }
  const topAt = (M, x, z) => { const a = M.get(Math.floor(x / TC) * 4096 + Math.floor(z / TC)); if (!a) return -Infinity; let y = -Infinity; for (const t of a) { const h = t.h, dx = x - h.x, dz = z - h.z, lx = dx * h.cs - dz * h.sn, lz = dx * h.sn + dz * h.cs; if (Math.abs(lx - t.lx) > t.hx || Math.abs(lz - t.lz) > t.hz) continue; const v = t.y(lx, lz); if (v > y) y = v; } return y; };
  D.roofAt = (x, z) => (layers[0] ? topAt(layers[0], x, z) : -Infinity);
  D.solid = (zone) => {
    if (D.handles) return D; const H = (D.handles = { zone, its: [], floors: [] }); for (const h of houses) for (const b of h.solid.boxes) H.its.push(zone.box(h.x + b[0] * h.cs + b[1] * h.sn, h.z - b[0] * h.sn + b[1] * h.cs, b[2], b[3], h.yaw, b[4], b[5]));
    const cx = (D.box[0] + D.box[1]) / 2, cz = (D.box[2] + D.box[3]) / 2, hx = (D.box[1] - D.box[0]) / 2 + 3, hz = (D.box[3] - D.box[2]) / 2 + 3; for (const M of layers) { if (!M) continue; let a = NaN, b = NaN, y = 0; const at = (lx, lz) => { if (lx !== a || lz !== b) { a = lx; b = lz; y = topAt(M, cx + lx, cz + lz); } return y; }, f = zone.floor(cx, cz, hx, hz, 0, at); f.in = (lx, lz) => at(lx, lz) > -Infinity; H.floors.push(f); } return D;
  };
  D.add = (g, zone) => { g.add(D.near, D.far); D.group = g; if (zone) D.solid(zone); return D; };
  D.remove = () => { if (D.group) { D.group.remove(D.near, D.far); D.group = null; } const H = D.handles; if (H) { for (const it of H.its) H.zone.remove(it); for (const f of H.floors) { const i = H.zone.floors.indexOf(f); if (i >= 0) H.zone.floors.splice(i, 1); } D.handles = null; } return D; };
  D.dispose = () => { D.remove(); for (const b of blocks) drop(b); D.far.geometry.dispose(); };
  return D;
}

/* asked as each frame is drawn: where the player is, and each quarter told. What is being drawn ahead has two milliseconds */
export function watchQuarters(g, quarters) {
  const o = new THREE.Object3D(); o.name = 'coast:kit:watch'; o.quarters = quarters;
  o.updateMatrixWorld = () => { if (G.region !== 'coast') return; const p = G.player && G.player.pos; if (!p) return; const till = performance.now() + 2; for (const d of o.quarters) d.update(p.x, p.z, till); }; g.add(o); return o;
}
