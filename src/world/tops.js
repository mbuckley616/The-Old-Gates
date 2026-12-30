/* What is drawn over the land is stood on as it is drawn (Session 4076, on the Mark; Session 4085, everywhere. Michael, 29 Dec 2026: "The crenellations / rim on the top has weird collision. I tried to
   climb on top of it before jumping off and gliding, and i phased straight through"). A place lays the floors one is meant to walk on, and a rim, a coping, a ledge or a roof beside them was solid from the
   side and held nobody from above. So once all of a region is built, every face that looks up and stands well over the land is asked whether anything holds a body on it, and one that nothing holds is made a
   floor of its own shape, at its own height. What a place has laid itself is found held, and left as it is: a new place need do nothing.
   They are kept by the square, `TILE` metres to a side: some hundred thousand faces are a few thousand floors so, each answering with the highest face that is not over the feet that ask. They are `high`
   floors (world/collide.js): they hold feet that are on them, and nothing under them is changed by them. Not for what moves, hangs, burns, is leaves or is a far copy: by the mesh's name, in `NOT` and in a
   region's own `not`. A mesh that is hidden holds nobody (a town burned, one mended), but one that is `:near` is hidden only by the distance, and holds.
   What goes anywhere (a deck, a place in the sea) has it in its own numbers: `frame`, what they are in the world, and `land`, the ground there in the same.
   `not`: a pattern of names more. `skip(x, y, z, name)`: a face there is left alone (a place that is meant to be shut) */
import * as Land from './land.js';
import { insidePrism } from './collide.js';

const OVER = 1.2, UP = 0.35, LEAST = 0.03, HELD = 0.3, LIP = 0.02, TILE = 4, ROOM = 1.7, BESIDE = 0.7 /* (as far as a pull carries a body on to what it takes: MANTLE.probe, actors/player.js) */, EDGE = 2;
export const NOT = /snow$|slide|cracks|water|\bsea$|sea:isle|sea:far|sea:ring|foam|smoke|glow|flame|fire|spark|lamp|dressing|trim|masts|wake|folk|oar|flag|banner|cloth|rag|sail|hull|roll|ship|boat|rope|chain|wheel|hoist|reel|lift|cage|tub|drum|crank|load|leaf|hang|balls|point|grass|flora|\btree|pine|far$|life|paving|:crowns?$|:hedges|:ivy|:vines|:cedars|:roses|:crops|:lavender|:plants|:greens?\b|:yew|:coals|:olive|:orange|:fig|:plane:|:cypress|thorn$|:ring$|:arm$|:raft|:barge|:hammer$|^nests|^lid$/i;

export function* topSteps(g, zone, { not = null, skip = null, land = Land.heightAt, frame = null } = {}) {
  const holds = holder(zone), within = solids(zone), decks = zone.decks || [], plain = zone.rock || zone.roof ? () => false : (x, z) => { for (let i = 0; i < decks.length; i++) if (!decks[i].far(x, z)) return false; return true; } /* (no more to ask than those two know) */, all = [], q = new Float64Array(9), H = land, rel = new THREE.Matrix4(); let asks = 0, todo = 0, laid = 0, area = 0; const by = {};
  g.updateMatrixWorld(true);
  if (!frame) yield* leaves(g, zone);
  g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !NOT.test(m.name) && !(not && not.test(m.name)) && m.geometry.attributes.position?.array && !Array.isArray(m.material) && !m.material.transparent) all.push(m); });
  const T = [], clock = [performance.now()]; if (!frame) yield* capped(all, zone, g); clock.push(performance.now()); yield;
  for (const m of all) {
    const A = m.geometry.attributes.position.array, w = m.geometry.attributes.position.itemSize, I = m.geometry.index && m.geometry.index.array, N = I ? I.length : A.length / w, e = (frame ? rel.copy(frame).invert().multiply(m.matrixWorld) : m.matrixWorld).elements;
    const e0x = e[0], e1x = e[1], e2x = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], tx = e[12], ty = e[13], tz = e[14];
    for (let i = 0; i < N; i += 3) {
      if (++todo > 6000) { todo = 0; yield; }
      const j0 = w * (I ? I[i] : i), j1 = w * (I ? I[i + 1] : i + 1), j2 = w * (I ? I[i + 2] : i + 2);
      let x = A[j0], y = A[j0 + 1], z = A[j0 + 2]; const ax = e0x * x + e4 * y + e8 * z + tx, ay = e1x * x + e5 * y + e9 * z + ty, az = e2x * x + e6 * y + e10 * z + tz;
      x = A[j1]; y = A[j1 + 1]; z = A[j1 + 2]; const bx = e0x * x + e4 * y + e8 * z + tx, by1 = e1x * x + e5 * y + e9 * z + ty, bz = e2x * x + e6 * y + e10 * z + tz;
      x = A[j2]; y = A[j2 + 1]; z = A[j2 + 2]; const cx = e0x * x + e4 * y + e8 * z + tx, cy = e1x * x + e5 * y + e9 * z + ty, cz = e2x * x + e6 * y + e10 * z + tz;
      const ux = bx - ax, uy = by1 - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const down = ny < 0;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < LEAST * 2 || Math.abs(ny) < UP * l || (ay < OVER && by1 < OVER && cy < OVER)) continue;
      const mx = (ax + bx + cx) / 3, my = (ay + by1 + cy) / 3, mz = (az + bz + cz) / 3;
      q[0] = ax; q[1] = ay; q[2] = az; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; q[3] = cx; q[4] = cy; q[5] = cz; q[6] = bx; q[7] = by1; q[8] = bz; } else { q[3] = bx; q[4] = by1; q[5] = bz; q[6] = cx; q[7] = cy; q[8] = cz; }   /* (every material is drawn from both sides, and some tops are laid face down) */
      /* asked at places spread over it, one about every two metres along its longest side and across from it (a wide face is held in one part and not in another), a little in from its edges */
      let o = 0, far = 0; for (let k = 0; k < 9; k += 3) { const j = (k + 3) % 9, d = Math.hypot(q[j] - q[k], q[j + 1] - q[k + 1], q[j + 2] - q[k + 2]); if (d > far) { far = d; o = k; } }
      const o1 = (o + 3) % 9, o2 = (o + 6) % 9, wide = l / far, one = far < 0.9, KU = one ? 0 : Math.min(60, Math.ceil(far / 2)), KV = one ? 0 : Math.min(60, Math.max(1, Math.ceil(wide / 2))), e0 = one ? 1 / 3 : Math.min(0.12, 0.3 / far), at = down ? [] : null; let bare = false, edge = false, lay = false;   /* `at`: for one that looks down, every place where nothing holds, and no more than an edge's */
      for (let v = 0; v <= KV && !bare; v++) { const s2 = one ? 1 / 3 : Math.min(0.12, 0.3 / wide) + v / KV * (1 - Math.min(0.12, 0.3 / wide) - 2 * e0), run = 1 - s2 - 2 * e0, n = one ? 0 : Math.max(1, Math.ceil(KU * run)); for (let u = 0; u <= n && !bare; u++) {
        const s1 = e0 + (one ? 0 : run * u / n), s0 = 1 - s1 - s2; x = s0 * q[o] + s1 * q[o1] + s2 * q[o2]; y = s0 * q[o + 1] + s1 * q[o1 + 1] + s2 * q[o2 + 1]; z = s0 * q[o + 2] + s1 * q[o1 + 2] + s2 * q[o2 + 2]; if (y < OVER || y <= H(x, z) + OVER) continue; todo += 2; asks++; const by = holds(x, z, y), no = !by && !within(x, z, y + 0.5) && (plain(x, z) || (zone.groundAt(x, z, y + 0.05) < y - HELD && !zone.blocked(x, y + 0.5, z, 0))); if (by === EDGE) edge = true; if (!down) bare = no; else if (no || by === EDGE) { at.push(x, y, z); lay = lay || no; }
      } }
      lay = lay || bare; if (!(lay || edge) || (skip && skip(mx, my, mz, m.name))) continue;
      T.push([m, Float64Array.from(q), nx / ny, nz / ny, l / 2, at, !lay]);
    }
  }
  clock.push(performance.now()); yield;
  /* laid when all have been asked, or one would answer for the next that lies along it. Eleven numbers a face: its plane, its three sides as lines, and where it begins */
  const P = new Float64Array(T.length * 12), trim = new Uint8Array(T.length), bins = new Map(), own = [];
  for (let i = 0; i < T.length; i++) {
    const [m, t, sx, sz, ar, , edge] = T[i], o = i * 12, name = m.name; if (edge) trim[i] = 1; own.push(/:near$/.test(name) ? null : m); P[o] = -sx; P[o + 1] = -sz; P[o + 2] = t[1] + sx * t[0] + sz * t[2];
    for (let k = 0; k < 3; k++) { const c = k * 3, j = (c + 3) % 9, dx = t[j] - t[c], dz = t[j + 2] - t[c + 2], d = Math.hypot(dx, dz) || 1e-6; P[o + 3 + c] = dz / d; P[o + 4 + c] = -dx / d; P[o + 5 + c] = (dx * t[c + 2] - dz * t[c]) / d; }
    const c0 = Math.floor((Math.min(t[0], t[3], t[6]) - LIP) / TILE), c1 = Math.floor((Math.max(t[0], t[3], t[6]) + LIP) / TILE), d0 = Math.floor((Math.min(t[2], t[5], t[8]) - LIP) / TILE), d1 = Math.floor((Math.max(t[2], t[5], t[8]) + LIP) / TILE);
    for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) { const k = (d + 512) * 1024 + c + 512, b = bins.get(k); if (b) b.push(o); else bins.set(k, [o]); }
    area += ar; const s = by[name] || (by[name] = [0, 0]); s[0]++; s[1] += ar;
  }
  clock.push(performance.now()); yield;
  /* a face that looks down and has next over it, wherever it is bare and with no room for a body between, one that looks up is the underside of a thing, and is not laid: a joist's was a floor inside the
     ceiling, where the inn's camera met it, and one who pulled himself up by a stair's stub came to stand in the stone. (One with nothing over it, or with another that looks down, is a top drawn face down.) */
  const under = new Uint8Array(T.length), near = new Map(), spots = []; let unders = 0;
  for (let i = 0; i < T.length; i++) { const at = T[i][5]; if (at) for (let k = 0; k < at.length; k += 3) { const o = { i, x: at[k], y: at[k + 1], z: at[k + 2], up: ROOM, down: ROOM }, c = (Math.floor(o.z) + 2048) * 4096 + Math.floor(o.x) + 2048, l = near.get(c); spots.push(o); if (l) l.push(o); else near.set(c, [o]); } }
  if (spots.length) for (let i = 0; i < T.length; i++) {
    const t = T[i][1], down = !!T[i][5], q = i * 12, c0 = Math.floor(Math.min(t[0], t[3], t[6]) - LIP), c1 = Math.floor(Math.max(t[0], t[3], t[6]) + LIP), d0 = Math.floor(Math.min(t[2], t[5], t[8]) - LIP), d1 = Math.floor(Math.max(t[2], t[5], t[8]) + LIP);
    for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) { const l = near.get((d + 2048) * 4096 + c + 2048); if (++todo > 20000) { todo = 0; yield; } if (l) { todo += l.length; for (const o of l) {
      const h = P[q] * o.x + P[q + 1] * o.z + P[q + 2] - o.y; if (h > LIP && h < (down ? o.down : o.up) && P[q + 3] * o.x + P[q + 4] * o.z + P[q + 5] >= -LIP && P[q + 6] * o.x + P[q + 7] * o.z + P[q + 8] >= -LIP && P[q + 9] * o.x + P[q + 10] * o.z + P[q + 11] >= -LIP) { if (down) o.down = h; else o.up = h; }
    } } }
  }
  for (let i = 0; i < T.length; i++) if (T[i][5]) under[i] = 1;
  for (const o of spots) if (!(o.up < ROOM && o.up < o.down + LIP)) under[o.i] = 0;
  for (let i = 0; i < T.length; i++) unders += under[i];
  clock.push(performance.now()); yield;
  for (const [k, b] of bins) {
    const top = b.filter((o) => !under[o / 12]); if (!top.length) continue;
    square(zone, P, own, trim, g, ((k % 1024) - 512 + 0.5) * TILE, (Math.floor(k / 1024) - 512 + 0.5) * TILE, Int32Array.from(top)); laid++; if (++todo > 1500) { todo = 0; yield; }
  }
  clock.push(performance.now()); return (topSteps.last = { clock, laid, faces: T.length, unders, asks, area, by });   /* for a check */
}
/* whether a place is inside something solid, as `blocked` (collide.js) finds it, with the squares found by a number and not by a name */
function solids(zone) {
  const by = new Map(); let last = -1, a = null; return (x, z, y) => {
    const cx = Math.floor(x / 8), cz = Math.floor(z / 8), k = (cz + 512) * 1024 + cx + 512; if (k !== last) { last = k; a = by.get(k); if (a === undefined) by.set(k, a = zone.grid.get(cx + ',' + cz) || null); } if (!a) return false;
    for (const it of a) { if (it.dead || it.soft || y < it.y0 || y > it.y1) continue; const dx = x - it.x, dz = z - it.z;
      if (it.t === 0 ? dx * dx + dz * dz < it.r * it.r : it.t === 1 ? Math.abs(dx * it.c - dz * it.s) < it.hx && Math.abs(dx * it.s + dz * it.c) < it.hz : insidePrism(it, x, z)) return true; }
    return false;
  };
}
/* whether some floor of the zone's holds a place, by the rules of `groundAt` (collide.js), or stops a head just over it by those of `blocked`, left as soon as one does: most of what is asked is held, and `groundAt` looks through all of them for the highest. */
function holder(zone) {
  const by = new Map(); let last = -1, r = null; return (x, z, y) => {
    const cx = Math.floor(x / 8), cz = Math.floor(z / 8), k = (cz + 512) * 1024 + cx + 512;
    if (k !== last) { last = k; r = by.get(k); if (!r) { const X = (cx + 0.5) * 8, Z = (cz + 0.5) * 8; by.set(k, r = [...zone.floorsBy(x, z, 0), ...zone.floorsBy(x, z, 1)].filter((f) => { const dx = X - f.x, dz = Z - f.z; return Math.abs(dx * f.c - dz * f.s) < f.hx + 5.7 + BESIDE && Math.abs(dx * f.s + dz * f.c) < f.hz + 5.7 + BESIDE; })); } }
    for (let i = 0; i < r.length; i++) {
      const f = r[i], fy = f.y, flat = typeof fy !== 'function'; if (flat && (fy < y - HELD || fy > y + (f.high ? 0.8 : 1.35))) continue; const dx = x - f.x, dz = z - f.z, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
      const ox = Math.abs(lx) - f.hx, oz = Math.abs(lz) - f.hz;
      if (ox > 0 || oz > 0) {   /* beside it, and a little under it: the broken edge of that floor, or its trim. It is laid, and holds who lands on it; but an upper floor is not stepped up on to from there, and one who pulled himself up on
         to the edge stood under the floor he was going to, and slipped off (Greywatch's roof). So a pull passes it over for the floor, as it did before the edge was laid: `zone.pull`, which `ledge` sets (actors/player.js) */
        if (!f.high || ox > BESIDE || oz > BESIDE || (ox > 0 && oz > 0 && ox * ox + oz * oz > BESIDE * BESIDE)) continue; const ex = Math.max(-f.hx, Math.min(f.hx, lx)), ez = Math.max(-f.hz, Math.min(f.hz, lz)), h = flat ? fy : f.y(ex, ez); if (h > y + 0.1 && h <= y + 0.5 && (!f.in || f.in(ex, ez, h))) return EDGE; continue;
      }
      if (f.in && !f.in(lx, lz, y + 0.05)) continue; const h = flat ? fy : f.y(lx, lz); if (h >= y - HELD && h <= y + (f.high ? 0.8 : 1.35)) return true;   /* (one from 0.15 to 0.52 over it too: the face is then the underside of what the floor lies on, or is shut in under it. Until then a stair's stub in Greywatch was held at its top and again at its underside, and a pull took the lower) */
    }
    return false;
  };
}
/* A solid that was given no top is a column up to the sky: one who came down on the roof of a house was put off it by nothing they could see (the vale's houses, its oratory, the den, the gate:
   121 of them, and none in another region). Each is cut off at what is drawn over it: at the lowest of five places over a wide one, so that a pitched roof is stood on from its eaves up.
   One with nothing drawn over it is left as it was */
function* capped(all, zone, g) {
  const tall = new Set(), near = new Map(); for (const a of zone.grid.values()) for (const s of a) if (s.y1 > 1e8 && !s.dead) tall.add(s); if (!tall.size) return;
  for (const s of tall) { s.over = []; const r = s.t === 1 ? 0 : s.r; for (const [i, j] of (s.r || s.hx) < 0.3 ? [[0, 0]] : [[0, 0], [0.97, 0.97], [-0.97, 0.97], [0.97, -0.97], [-0.97, -0.97]]) {
    const a = i * (r ? r * 0.7 : s.hx), b = j * (r ? r * 0.7 : s.hz), c = s.c ?? 1, n = s.s ?? 0, o = { x: s.x + a * c + b * n, z: s.z - a * n + b * c, y: -1e9 }; s.over.push(o); const k = Math.floor(o.z / 4) * 4096 + Math.floor(o.x / 4), l = near.get(k); if (l) l.push(o); else near.set(k, [o]); } }
  let todo = 0; const v = new Float64Array(9);
  for (const m of all) {
    if (!/:near$/.test(m.name) && !seen(m, g)) continue;   /* (what is not shown is over nothing) */
    const at = m.geometry.attributes.position, A = at.array, w = at.itemSize, I = m.geometry.index && m.geometry.index.array, N = I ? I.length : A.length / w, e = m.matrixWorld.elements;
    for (let i = 0; i < N; i += 3) {
      if (++todo > 20000) { todo = 0; yield; }
      for (let k = 0; k < 3; k++) { const j = w * (I ? I[i + k] : i + k), x = A[j], y = A[j + 1], z = A[j + 2]; v[3 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[3 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[3 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const area = (v[3] - v[0]) * (v[8] - v[2]) - (v[6] - v[0]) * (v[5] - v[2]); if (Math.abs(area) < 1e-4) continue;
      const c0 = Math.floor(Math.min(v[0], v[3], v[6]) / 4), c1 = Math.floor(Math.max(v[0], v[3], v[6]) / 4), d0 = Math.floor(Math.min(v[2], v[5], v[8]) / 4), d1 = Math.floor(Math.max(v[2], v[5], v[8]) / 4);
      for (let d = d0; d <= d1; d++) for (let c = c0; c <= c1; c++) { const l = near.get(d * 4096 + c); if (l) for (const o of l) {
        const p = ((o.x - v[0]) * (v[8] - v[2]) - (v[6] - v[0]) * (o.z - v[2])) / area, q = ((v[3] - v[0]) * (o.z - v[2]) - (o.x - v[0]) * (v[5] - v[2])) / area; if (p < 0 || q < 0 || p + q > 1) continue;
        o.y = Math.max(o.y, v[1] + p * (v[4] - v[1]) + q * (v[7] - v[1]));
      } }
    }
  }
  for (const s of tall) { const y = Math.min(...s.over.map((o) => (o.y > Land.heightAt(o.x, o.z) + 0.3 ? o.y : 1e9))); if (y < 1e8) s.y1 = Math.max(y, s.y0); delete s.over; }
}
/* Leaves hold nobody, but they break a fall (Session 4085): how low and how high they are drawn over each square metre, kept on the zone as `leafy`, and asked by `Zone.leaves` (collide.js) of one who is
   falling fast. Hedges and crowns a place has built; not what lies flat on a wall, and not the woods, which are drawn in many copies */
const LEAFY = /:hedges$|:crowns?$|:cedars$|:roses$|:greens?$|:yew$|:olive|:orange|:fig:|:plane:|:cypress$|:orchard$/i;
function* leaves(g, zone) {
  const by = zone.leafy || (zone.leafy = new Map()), all = [], v = new THREE.Vector3(); let todo = 0;
  g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && LEAFY.test(m.name) && m.geometry.attributes.position?.array) all.push(m); });
  for (const m of all) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) {
    if (++todo > 12000) { todo = 0; yield; }
    v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = Math.floor(v.z) * 8192 + Math.floor(v.x), r = by.get(k); if (!r) by.set(k, [v.y, v.y]); else if (v.y < r[0]) r[0] = v.y; else if (v.y > r[1]) r[1] = v.y;
  } }
}
const seen = (m, g) => { if (m && m.material.visible === false) return false; for (; m && m !== g; m = m.parent) if (!m.visible) return false; return true; };
/* one square of them */
function square(zone, P, own, trim, g, X, Z, L) {
  let top = 0; const f = zone.floor(X, Z, TILE / 2, TILE / 2, 0, () => top, true); f.drawn = true;   /* (for a check, which may take them out) */
  f.in = (lx, lz, feet = 1e9) => {   /* the height is kept for the `y` that is asked for next. With none at the feet or under them, the lowest over them: what refuses them is known by it (collide.js) */
    const x = X + lx, z = Z + lz; let low = -1e9, high = 1e9;
    for (let i = 0; i < L.length; i++) { const o = L[i], y = P[o] * x + P[o + 1] * z + P[o + 2]; if (y <= feet + 0.1 ? y > low : y < high) if (P[o + 3] * x + P[o + 4] * z + P[o + 5] >= -LIP && P[o + 6] * x + P[o + 7] * z + P[o + 8] >= -LIP && P[o + 9] * x + P[o + 10] * z + P[o + 11] >= -LIP && !(zone.pull && trim[o / 12]) && seen(own[o / 12], g)) { if (y <= feet + 0.1) low = y; else high = y; } }
    top = low > -1e8 ? low : high; return top < 1e8;
  };
}
