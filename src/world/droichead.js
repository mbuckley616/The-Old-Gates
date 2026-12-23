// Droichead's bridge (Session 3393; backlog 4.2, the map's place 5: "the old bridge over An Dearg").
/* The page: "The bridge is too well made for the village, nobody remembers who built it, and its keystones carry marks
   like the gates' writing." So it is not the vale's bridge, a village's work of rough arches all alike: three round
   arches of dressed stone in the Old Gate's own courses, the middle one the greater, on two piers that stand in the
   water with cutwaters up and down the stream, a deck that rises a little to its middle, wide enough for a cart, a
   parapet with a coping, and a keystone standing proud over each arch with marks cut in it (cut, and dark: nothing
   on it glows). It stands where the road meets An Dearg, on the road's own line: its ends are found by walking the
   road out of the water each way to where the ground is `over` metres above the river. The hamlet, its three
   buildings and the ferryman are not here yet. Solid: the deck is a floor, the parapets are walls a jump clears, the
   piers stand in the water, and the arches are waded under. Every number is a first guess */
import { heightAt } from './land.js';
import { SURF } from './kit.js';

export const BRIDGE = { over: 3.9, hw: 2.7, hump: 1.1, big: 3.2, small: 2.2, pier: 1.3, spring: 0.5, wall: 0.95 };
let B = null;
/* where it is: found once, from the road's line and the river's level (`deargAt`, world/deepwood.js) */
export function bridgeAt(road, deargAt) {
  if (B) return B;
  // the road's lowest point near the water, then out each way to the ends
  let i0 = 0, e = 1e9; road.forEach((p, i) => { const d = deargAt(p.x, p.z).e; if (d < e) { e = d; i0 = i; } });
  const level = deargAt(road[i0].x, road[i0].z).level, want = level + BRIDGE.over;
  const end = (dir) => { let i = i0; while (i > 0 && i < road.length - 1 && heightAt(road[i].x, road[i].z) < want) i += dir; const a = road[i - dir], b = road[i], ha = heightAt(a.x, a.z), hb = heightAt(b.x, b.z), k = (want - ha) / (hb - ha || 1); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
  const s = end(-1), n = end(1), len = Math.hypot(n.x - s.x, n.z - s.z), ax = (n.x - s.x) / len, az = (n.z - s.z) / len;
  const b = { x: (s.x + n.x) / 2, z: (s.z + n.z) / 2, hl: len / 2, ax, az, yaw: Math.atan2(-az, ax), level, s, n };
  b.at = (lx, lz) => [b.x + lx * ax - lz * az, b.z + lx * az + lz * ax];   // along it (north of its middle) and across
  // where the water's middle lies along it: the arches stand about that, not about the bridge's own middle
  let lr = 0; e = 1e9; for (let lx = -b.hl; lx <= b.hl; lx += 0.25) { const q = b.at(lx, 0), d = deargAt(q[0], q[1]).e; if (d < e) { e = d; lr = lx; } }
  b.mid = lr; b.y0 = heightAt(s.x, s.z) + 0.06; b.y1 = heightAt(n.x, n.z) + 0.06;
  b.top = (lx) => { const t = (lx + b.hl) / (2 * b.hl); return b.y0 + (b.y1 - b.y0) * t + Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * BRIDGE.hump; };
  return (B = b);
}

export function buildBridge(M, zone, road, deargAt) {
  const b = bridgeAt(road, deargAt), K = BRIDGE, hw = K.hw, ys = b.level + K.spring, top = b.top;
  /* the three arches, each [its middle along the bridge, its radius], and the two piers between them */
  const off = K.big + K.pier + K.small, arches = [[b.mid - off, K.small], [b.mid, K.big], [b.mid + off, K.small]], piers = [b.mid - K.big - K.pier / 2, b.mid + K.big + K.pier / 2];
  const land = (lx) => Math.min(...[-hw, 0, hw].map((lz) => { const q = b.at(lx, lz); return heightAt(q[0], q[1]); }));
  /* the underside at a place along it: an arch's soffit, or solid (the abutments and the piers) down into the ground */
  const under = (lx) => { for (const [c, r] of arches) if (Math.abs(lx - c) < r) return ys + Math.sqrt(r * r - (lx - c) * (lx - c)); return Math.min(land(lx), b.level) - 1.5; };
  // where it is cut along its length: finely round each arch, by the metre elsewhere
  const cuts = [-b.hl - 1.2, b.hl + 1.2];
  for (const [c, r] of arches) for (let i = 0; i <= 12; i++) cuts.push(c - Math.cos(Math.PI * i / 12) * r);
  for (let x = -b.hl; x <= b.hl; x += 1) if (!arches.some(([c, r]) => Math.abs(x - c) < r + 0.3)) cuts.push(x);
  cuts.sort((p, q) => p - q);
  const C = { pale: 0xa29d90, mid: 0x969184, dark: 0x858074, cope: 0xaeaa9d, deck: [0x8f8a7e, 0x858074], soot: 0x5d594f, cut: 0x2a2722 };
  M.at(b.x, 0, b.z, b.yaw);
  const eps = 1e-4;
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], d = cuts[i + 1]; if (d - a < 0.02) continue;
    const ta = top(a), td = top(d), ua = Math.min(under(a + eps), ta - 0.3), ud = Math.min(under(d - eps), td - 0.3), m = (a + d) / 2, tm = (ta + td) / 2;
    // the deck, its setts in bands
    M.ink(C.deck[i % 2], SURF.stone, 0.1).quad([a, ta, hw], [d, td, hw], [d, td, -hw], [a, ta, -hw]);
    // the faces up and down the stream, and what is seen from under
    M.ink(C.mid, SURF.carved, 0.08).quad([d, td, hw], [a, ta, hw], [a, ua, hw], [d, ud, hw], 1, 1, 0.8, 0.8).quad([a, ta, -hw], [d, td, -hw], [d, ud, -hw], [a, ua, -hw], 1, 1, 0.8, 0.8);
    M.ink(C.soot, SURF.stone, 0.1).quad([a, ua, hw], [a, ua, -hw], [d, ud, -hw], [d, ud, hw], 0.6, 0.6, 0.6, 0.6);
    // the parapet and its coping, and a string course under it at the deck's own height
    for (const sz of [-1, 1]) {
      M.ink(C.pale, SURF.carved, 0.08).box(m, tm + K.wall / 2 - 0.05, sz * (hw - 0.17), (d - a) / 2 + 0.01, K.wall / 2 + 0.05, 0.17);
      M.ink(C.cope, SURF.stone, 0.06).box(m, tm + K.wall + 0.06, sz * (hw - 0.17), (d - a) / 2 + 0.01, 0.07, 0.24);
      M.ink(C.cope, SURF.stone, 0.06).box(m, tm - 0.12, sz * (hw + 0.05), (d - a) / 2 + 0.01, 0.09, 0.09);
    }
  }
  // the piers' sides inside the arches, from the springing down into the bed, and the abutments' the same
  for (const [c, r] of arches) for (const sd of [-1, 1]) {
    const x = c + sd * r, lo = Math.min(land(x), b.level) - 1.5;
    const p = [[x, ys, hw], [x, ys, -hw], [x, lo, -hw], [x, lo, hw]]; if (sd < 0) p.reverse();
    M.ink(C.dark, SURF.carved, 0.08).quad(p[0], p[1], p[2], p[3], 0.75, 0.75, 0.6, 0.6);
  }
  /* each pier: a cutwater up the stream and down it, pointed, capped with a slope back to the face; over it a pilaster
     up the face to the parapet, and a block on the coping */
  for (const px of piers) {
    const hp = K.pier / 2 + 0.25, lo = b.level - 2, capY = ys + 1.5, nose = 1.7;
    for (const sz of [-1, 1]) {
      const z0 = sz * hw, zn = sz * (hw + nose), L = [px - hp, z0], Rr = [px + hp, z0], N = [px, zn];
      const side = (p, q) => { const pts = [[p[0], capY, p[1]], [q[0], capY, q[1]], [q[0], lo, q[1]], [p[0], lo, p[1]]]; M.quad(pts[0], pts[1], pts[2], pts[3], 1, 1, 0.65, 0.65); };
      M.ink(C.mid, SURF.carved, 0.08);
      if (sz > 0) { side(N, L); side(Rr, N); } else { side(L, N); side(N, Rr); }
      // the cap: up from the nose and the two shoulders to a point on the face
      const apex = [px, capY + 1.3, z0], l3 = [L[0], capY, L[1]], r3 = [Rr[0], capY, Rr[1]], n3 = [N[0], capY, N[1]];
      M.ink(C.cope, SURF.stone, 0.06);
      if (sz > 0) { M.tri(l3, n3, apex).tri(n3, r3, apex); } else { M.tri(n3, l3, apex).tri(r3, n3, apex); }
      // the pilaster and its block
      const t = top(px);
      M.ink(C.pale, SURF.carved, 0.08).box(px, (capY + 1.0 + t + K.wall) / 2, sz * (hw + 0.1), 0.42, (t + K.wall - capY - 1.0) / 2, 0.12);
      M.ink(C.cope, SURF.stone, 0.06).box(px, t + K.wall + 0.24, sz * (hw - 0.17), 0.46, 0.14, 0.3).box(px, t + K.wall + 0.45, sz * (hw - 0.17), 0.3, 0.08, 0.2);
    }
    zone.box(...b.at(px, 0), hp, hw + 0.1, b.yaw, lo, top(px) - 0.2);
    for (const sz of [-1, 1]) zone.circle(...b.at(px, sz * (hw + nose * 0.4)), hp * 0.7, lo, capY);
  }
  /* each arch: a ring of voussoirs standing a little proud of the face, and the keystone prouder, with its marks */
  for (const [c, r] of arches) for (const sz of [-1, 1]) {
    const n = r > 3 ? 14 : 10, w = 0.42, z = sz * (hw + 0.05);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, P = (a, rr) => [c - Math.cos(a) * rr, ys + Math.sin(a) * rr, z];
      const q = [P(a0, r), P(a1, r), P(a1, r + w), P(a0, r + w)]; if (sz < 0) q.reverse();
      M.ink(i % 2 ? C.pale : C.cope, SURF.stone, 0.08).quad(q[0], q[1], q[2], q[3]);
    }
    const ky = ys + r + 0.28, kz = sz * (hw + 0.13);
    M.ink(C.cope, SURF.stone, 0.05).box(c, ky, kz, 0.3, 0.42, 0.13);
    // the marks: a stroke down one side and bars off it, as the gates' writing is made
    const mz = sz * (hw + 0.27), marks = r > 3 ? [[-0.11, 0, 0.032, 0.3], [0.0, 0.24, 0.1, 0.028], [0.03, 0.05, 0.13, 0.028], [-0.03, -0.14, 0.07, 0.028], [0.15, -0.14, 0.03, 0.1]] : [[-0.1, 0, 0.032, 0.28], [0.01, 0.2, 0.1, 0.028], [0.04, -0.02, 0.13, 0.028], [0.14, -0.17, 0.03, 0.09]];
    M.ink(C.cut, SURF.plain, 0.02); for (const [mx, my, hx, hy] of marks) M.box(c + mx * sz, ky + my, mz, hx, hy, 0.012);
  }
  // what holds a body: the deck, and a parapet either side that a jump clears
  zone.floor(b.x, b.z, b.hl + 1.2, hw, b.yaw, (lx) => top(Math.max(-b.hl, Math.min(b.hl, lx))));
  for (const sz of [-1, 1]) for (let k = 0, n = 6, x0 = -b.hl - 1.2, w = (2 * b.hl + 2.4) / n; k < n; k++) {
    const u = x0 + k * w, v = u + w, p = b.at(u, sz * (hw - 0.17)), q = b.at(v, sz * (hw - 0.17)), lo = Math.min(top(u), top(v)), hi = Math.max(top(u), top(v), top((u + v) / 2));
    zone.wall(p[0], p[1], q[0], q[1], 0.34, lo - 0.5, hi + K.wall);
  }
  return b;
}
