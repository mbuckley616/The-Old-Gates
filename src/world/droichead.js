// Droichead's bridge, built again (Session 3425; first built in Session 3393; backlog 4.2, the map's place 5).
/* The page: "The bridge is too well made for the village, nobody remembers who built it, and its keystones carry marks
   like the gates' writing." His word on the first one (23 Dec 2026): "Bridge is too small. The river goes from quite
   wide to very narrow where the bridge is, and the bridge sits low. The bridge should be much longer, and go from side
   to side without dropping along the riverbank. The river ideally is much wider in this area, so there is an incentive
   to use it rather than swim. The marks on it also do not glow, and frankly it just looks like a regular stone bridge
   for the most part. We need it to be a bit more elaborate, and potentially a brighter white, almost like marble."

   So, three things, all here:
   - THE RIVER (`REACH`). From the foot of the broad water (world/mere.js) An Dearg stays broad, through a waist, past
     the bridge and a hundred metres on down the stream: ninety metres and more from bank to bank and over a swimmer's
     head. The broad water's own rule cuts it (`mereAt` is the greater of the two), so the bed, the banks, the paint and
     the water's ribbon are made as they are there.
   - THE BRIDGE (`BRIDGE`). A hundred and twenty-eight metres, level, `deck` metres over the water from the top of one
     bank to the top of the other, square across the stream. Nine round arches, the middle one the greater, on eight
     piers that stand in the water with a cutwater up the stream and down it. It is the old builders' work and is
     drawn in the Old Gate's own grammar (the art direction's key frame 5, OG-037: "concentric stone rings", "a narrow,
     dark slit entrance", "simple repeated sigils lit amber", "amber light, not magic"): every arch is rings within
     rings; at each end the road goes in under a gate arch of three such rings, tall and narrow; over the middle arch
     four standing stones flank the deck with the gates' writing cut down them; and on every keystone, every post of
     the parapet and both gates a sigil is cut and lit amber, a ring with a stroke through it or a stroke with bars.
     The stone is white, dressed in great courses, its mouldings smooth.
   - THE ROAD (`CROSSING`, `bridgeLand`). The road's line is brought onto the bridge's (world/deepwood.js takes its
     points from here), and the ground at each end is graded to the deck's own height and on along the road until it
     meets the land as it lay: a fill at the bank's top, a cutting up the north side's hill.
   Solid: the deck is a floor, the parapets are walls a jump clears (it is a fall of eleven metres into deep water,
   which costs nothing), the piers, their cutwaters and the abutments stand in the way of a swimmer, and the gates'
   legs and heads are solid. The hamlet, its three buildings and the ferryman are not here yet. Every number is a
   first guess */
import { smooth, lerp } from '../core/util.js';
import { SURF } from './kit.js';

/* the broad reach, by x as the broad water is: where it begins to widen out of the waist, is full, begins to close
   and is the river again */
export const REACH = { from: -200, full: -150, ebb: 20, to: 85 };
export const reachAt = (x) => smooth(REACH.from, REACH.full, x) * smooth(REACH.to, REACH.ebb, x);

const TURN = 20 * Math.PI / 180;   // its line lies this far west of north: square to the stream where it crosses
/* its middle and the way it runs (`ax`, `az`: north along it); half its length; the deck's height over the water; half
   its width between the faces. The arches: `big` and `small` are radii, `pier` a pier's thickness, `abut` how long each
   abutment is; `springBig` and `spring` are where each kind of arch springs from, over the water. The parapet's height.
   The road off each end: straight on for `run`, then to `far` (the south end's, the north's), level for `pad` and then
   rising `rise` in all; the graded way is `gw` to each side and comes back to the land over `gs` more */
export const BRIDGE = { x: -60, z: -197, ax: -Math.sin(TURN), az: -Math.cos(TURN), hl: 64, deck: 11.6, hw: 3.4,
  big: 7, small: 5, pier: 2.5, abut: 7, springBig: 3.6, spring: 5.4, wall: 1.0, bed: 4.6,
  run: 30, pad: 10, gw: 4.6, gs: 11, far: [[0, -89], [-111, -307]], rise: [-3.2, 16.5] };
const local = (x, z) => { const K = BRIDGE, dx = x - K.x, dz = z - K.z; return [dx * K.ax + dz * K.az, -dx * K.az + dz * K.ax]; };
const world = (lx, lz) => { const K = BRIDGE; return [K.x + lx * K.ax - lz * K.az, K.z + lx * K.az + lz * K.ax]; };
/* the road's own points here (world/deepwood.js, `ROAD`): the south end's far point, onto its line `run` before the
   south end, the two ends, `run` beyond the north one, and its far point */
export const CROSSING = (() => { const K = BRIDGE, P = [-K.hl - K.run, -K.hl, K.hl, K.hl + K.run].map((lx) => world(lx, 0).map((v) => Math.round(v * 10) / 10)); return [K.far[0], ...P, K.far[1]]; })();

/* The land at its ends (world/deepwood.js, `raw`): within reach of the way off an end, the ground is brought to the
   way's own height, the deck's for `pad` and then a steady rise to the land as it lay. Nothing under the bridge is
   moved: the bank there is the river's own, and the abutment stands on it */
let LV = null;
export function bridgeLand(h, x, z, deargAt) {
  const K = BRIDGE; if (Math.abs(x - K.x) > 150 || Math.abs(z - K.z) > 175) return h;
  const [lx, lz] = local(x, z), i = lx < 0 ? 0 : 1, sd = i ? 1 : -1, u = sd * lx; if (u < K.hl - 2) return h;
  if (LV === null) LV = deargAt(K.x, K.z).level;
  const F = local(...K.far[i]), legs = [[[K.hl, 0], [K.hl + K.run, 0]], [[K.hl + K.run, 0], [sd * F[0], F[1]]]];
  let d = 1e9, s = 0, len = 0;
  for (const [p, q] of legs) { const ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez), t = Math.min(1, Math.max(0, ((u - p[0]) * ex + (lz - p[1]) * ez) / (l * l))), dd = Math.hypot(u - p[0] - ex * t, lz - p[1] - ez * t); if (dd < d) { d = dd; s = len + t * l; } len += l; }
  if (d > K.gw + K.gs) return h;
  const w = smooth(K.gw + K.gs, K.gw, d) * smooth(len, len - 20, s) * smooth(K.hl - 2, K.hl + 0.5, u);
  return w > 0 ? lerp(h, LV + K.deck + K.rise[i] * Math.min(1, Math.max(0, (s - K.pad) / (len - K.pad))), w) : h;
}
/* 0..1, where trees may stand: none through the bridge or beside the way up to it */
export function bridgeClear(x, z) { const [lx, lz] = local(x, z); return 1 - smooth(BRIDGE.hl + 34, BRIDGE.hl + 18, Math.abs(lx)) * smooth(12, 8, Math.abs(lz)); }
/* the road's line in two, either side of the bridge: what is painted on the ground as a road */
export function offBridge(road) {
  const K = BRIDGE, on = (p) => { const [lx, lz] = local(p.x, p.z); return Math.abs(lx) < K.hl - 0.5 && Math.abs(lz) < 8; }, i = road.findIndex(on);
  if (i < 0) return [road]; let j = i; while (j < road.length && on(road[j])) j++;
  return [road.slice(0, i), road.slice(j)];
}

let B = null;
/* where it is, for whoever asks: its middle, `at(lx, lz)` (along it, north of its middle, and across), the water's
   level, the deck's height, where each arch and pier stands */
export function bridgeAt(deargAt) {
  if (B) return B; if (!deargAt) return null;
  const K = BRIDGE, level = deargAt(K.x, K.z).level;
  const arches = [[0, K.big, K.springBig]], piers = [];
  for (let k = 0, e = K.big; k < 4; k++) { const c = e + K.pier + K.small; for (const sd of [-1, 1]) { arches.push([sd * c, K.small, K.spring]); piers.push(sd * (e + K.pier / 2)); } e = c + K.small; }
  B = { x: K.x, z: K.z, hl: K.hl, ax: K.ax, az: K.az, yaw: Math.atan2(-K.az, K.ax), level, y: level + K.deck + 0.06, mid: 0, at: world, arches, piers, face: K.hl - K.abut, gate: K.hl - K.abut / 2 };
  B.top = () => B.y;
  return B;
}

const C = { face: 0xe8e4da, pier: 0xdfdbd1, fine: 0xece9e1, fine2: 0xe2ded5, flag: [0xd9d5cb, 0xcfcbc1], under: 0xb7b3a9, script: 0xcfc9bb, lit: 0xffb060 };

export function buildBridge(M, zone, road, deargAt) {
  const b = bridgeAt(deargAt), K = BRIDGE, hw = K.hw, D = K.deck + 0.06, lo = -K.bed, L = K.hl + 1.2, lv = b.level;
  M.at(b.x, lv, b.z, b.yaw);   // from here on, heights are over the water
  /* a face by its corners, turned to look the way `want` says */
  const Q = (a, c, d, e, want, ka = 1, kb = 1, kc = 1, kd = 1) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) M.quad(a, c, d, e, ka, kb, kc, kd); else M.quad(e, d, c, a, kd, kc, kb, ka);
  };
  /* a sigil, cut and lit: on a face across the bridge (`ax` 'z', at z, about x = u) or along it (`ax` 'x', at x, about
     z = u), `s` its size, looking the way `sd` says. Kind 0: a ring with a stroke down through it, the Old Gate's own.
     Kinds 1 to 3: a stroke with bars off it, as the gates' writing is made */
  const sigil = (ax, at, u0, v0, s, sd, kind) => {
    const P = (u, v) => (ax === 'z' ? [u0 + u * s * sd, v0 + v * s, at] : [at, v0 + v * s, u0 - u * s * sd]), want = ax === 'z' ? [0, 0, sd] : [sd, 0, 0];
    const bar = (u, v, hu, hv) => Q(P(u - hu, v - hv), P(u + hu, v - hv), P(u + hu, v + hv), P(u - hu, v + hv), want);
    M.ink(C.lit, SURF.gilt, 0);
    if (kind === 0) {
      for (let i = 0; i < 14; i++) { const a0 = i / 14 * 6.2832, a1 = (i + 1) / 14 * 6.2832; Q(P(Math.cos(a0) * 0.66, Math.sin(a0) * 0.66), P(Math.cos(a1) * 0.66, Math.sin(a1) * 0.66), P(Math.cos(a1), Math.sin(a1)), P(Math.cos(a0), Math.sin(a0)), want); }
      bar(0, 0, 0.13, 1.55);
    } else {
      bar(-0.42, 0, 0.12, 1.3);
      for (const [u, v, hu] of [[[0.05, 0.95, 0.4], [0.2, 0.2, 0.55], [-0.05, -0.75, 0.3]], [[0.15, 0.6, 0.5], [0.0, -0.1, 0.35], [0.3, -0.9, 0.12]], [[0.1, 1.0, 0.45], [0.25, -0.35, 0.6]]][kind - 1]) bar(u, v, hu, 0.11);
      if (kind === 2) bar(0.62, -0.5, 0.11, 0.42);
    }
  };

  /* THE ARCADE. Where it is cut along its length: finely round each arch, at each pier's and abutment's edges */
  const arches = b.arches, under = (lx) => { for (const [c, r, ys] of arches) if (Math.abs(lx - c) < r) return ys + Math.sqrt(r * r - (lx - c) * (lx - c)); return lo; };
  const cuts = [-L, L];
  for (const [c, r] of arches) { const n = r > 6 ? 20 : 16; for (let i = 0; i <= n; i++) cuts.push(c - Math.cos(Math.PI * i / n) * r); }
  cuts.sort((p, q) => p - q);
  const eps = 1e-4, zo = hw + 0.2;   // the soffit runs out under the arch rings, which stand proud of the face
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], d = cuts[i + 1]; if (d - a < 0.02) continue;
    const ua = Math.min(under(a + eps), D - 0.3), ud = Math.min(under(d - eps), D - 0.3), arch = ua > lo + 1 || ud > lo + 1, ka = arch ? 1 : 0.72;
    // the faces up and down the stream; a pier's and an abutment's go down into the bed, darker at the foot
    M.ink(arch ? C.face : C.pier, SURF.slab, 0.05);
    for (const sz of [-1, 1]) Q([a, D, sz * hw], [d, D, sz * hw], [d, ud, sz * hw], [a, ua, sz * hw], [0, 0, sz], 1, 1, ka, ka);
    // what is seen from under: the arch's barrel
    if (arch) { M.ink(C.under, SURF.slab, 0.06); Q([a, ua, zo], [a, ua, -zo], [d, ud, -zo], [d, ud, zo], [0, -1, 0], 0.8, 0.8, 0.8, 0.8); }
    /* the stone over each arch is solid, from the barrel up to the deck, cut as the faces are (Session 3520: only the
       piers were, and one who glided in under the deck at an arch's haunch went a metre or two into the stone) */
    if (arch && Math.max(ua, ud) < D - 0.35) zone.box(...b.at((a + d) / 2, 0), (d - a) / 2, hw + 0.1, b.yaw, lv + Math.max(ua, ud), lv + D - 0.2);
  }
  // each arch's jambs, from where it springs down into the bed
  M.ink(C.pier, SURF.slab, 0.05);
  for (const [c, r, ys] of arches) for (const sd of [-1, 1]) { const x = c + sd * r; Q([x, ys, zo], [x, ys, -zo], [x, lo, -zo], [x, lo, zo], [-sd, 0, 0], 0.85, 0.85, 0.6, 0.6); }
  /* each arch is rings within rings (the Old Gate's concentric rings): two orders of voussoirs standing proud of the
     face, the inner the prouder, an impost under them where they spring, and the keystone over all with its sigil */
  arches.forEach(([c, r, ys], k) => {
    const n = r > 6 ? 20 : 16, big = r > 6;
    for (const sz of [-1, 1]) {
      for (const [r0, r1, out, tone] of [[r, r + 0.5, 0.2, [C.fine, C.fine2]], [r + 0.5, r + 0.92, 0.1, [C.fine2, C.face]]]) {
        const z = sz * (hw + out);
        for (let i = 0; i < n; i++) {
          const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, P = (a, rr, zz = z) => [c - Math.cos(a) * rr, ys + Math.sin(a) * rr, zz];
          M.ink(tone[i % 2], SURF.plain, 0.04); Q(P(a0, r0), P(a1, r0), P(a1, r1), P(a0, r1), [0, 0, sz]);
          const am = (a0 + a1) / 2; M.ink(C.fine2, SURF.plain, 0.04); Q(P(a0, r1), P(a1, r1), P(a1, r1, sz * hw), P(a0, r1, sz * hw), [-Math.cos(am), Math.sin(am), 0], 0.9, 0.9, 0.9, 0.9);
        }
      }
      // the keystone, a block proud of the rings, and its sigil
      const ky = ys + r + (big ? 0.42 : 0.45), kh = big ? 0.62 : 0.55, kw = big ? 0.52 : 0.4;
      M.ink(C.fine, SURF.plain, 0.03).box(c, ky, sz * (hw + 0.26), kw, kh, 0.12);
      sigil('z', sz * (hw + 0.39), c, ky, big ? 0.3 : 0.24, sz, big ? 0 : 1 + (k + (sz > 0 ? 0 : 1)) % 3);
    }
    // the imposts: a smooth band round each jamb where the arch springs
    for (const sd of [-1, 1]) M.ink(C.fine, SURF.plain, 0.03).box(c + sd * (r + 0.1), ys - 0.14, 0, 0.22, 0.14, hw + 0.3);
  });
  /* each pier: a cutwater up the stream and down it, pointed, capped with a slope back to the face; over it a buttress
     in two orders up the face to the deck, and on the parapet over that a post with a lit mark, or, either side of the
     middle arch, a standing stone */
  const capY = K.spring + 0.9, nose = 2.6;
  b.piers.forEach((px, k) => {
    const hp = K.pier / 2, mid = Math.abs(px) < K.big + K.pier;
    for (const sz of [-1, 1]) {
      const z0 = sz * hw, Lp = [px - hp, z0], Rp = [px + hp, z0], N = [px, sz * (hw + nose)];
      M.ink(C.pier, SURF.slab, 0.05);
      for (const [p, q] of [[N, Lp], [Rp, N]]) Q([p[0], capY, p[1]], [q[0], capY, q[1]], [q[0], lo, q[1]], [p[0], lo, p[1]], [(p[0] + q[0]) / 2 - px, 0, sz], 1, 1, 0.6, 0.6);
      const apex = [px, capY + 1.7, z0];
      M.ink(C.fine2, SURF.plain, 0.04);
      for (const [p, q] of [[N, Lp], [Rp, N]]) { const a = [p[0], capY, p[1]], c = [q[0], capY, q[1]], n = [(p[0] + q[0]) / 2 - px, 1, sz]; const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [apex[0] - a[0], apex[1] - a[1], apex[2] - a[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (w[0] * n[0] + w[1] * n[1] + w[2] * n[2] >= 0) M.tri(a, c, apex); else M.tri(c, a, apex); }
      M.ink(C.fine, SURF.plain, 0.03).box(px, capY - 0.12, sz * (hw + 0.05), hp + 0.12, 0.12, 0.1);
      // the buttress, and its foot's moulding
      M.ink(C.face, SURF.slab, 0.05).box(px, (capY + 1.2 + D) / 2, sz * (hw + 0.14), 0.8, (D - capY - 1.2) / 2, 0.14);
      M.ink(C.fine2, SURF.plain, 0.04).box(px, (capY + 1.2 + D) / 2, sz * (hw + 0.34), 0.42, (D - capY - 1.2) / 2, 0.1);
      const pz = sz * (hw - 0.22);
      if (mid) {
        /* a standing stone: a plinth, a tall slab narrowing to a pointed head, the gates' writing cut down the face that
           looks on the deck and a sigil on the face that looks on the water */
        const top = D + 6.2, sx = 0.62, st = 0.32;
        M.ink(C.fine, SURF.plain, 0.03).box(px, D + 0.62, pz, sx + 0.16, 0.62, st + 0.14).box(px, D + 1.3, pz, sx + 0.08, 0.07, st + 0.08);
        M.ink(C.face, SURF.slab, 0.04).box(px, (D + 1.37 + top) / 2, pz, sx, (top - D - 1.37) / 2, st);
        M.ink(C.fine, SURF.plain, 0.03).box(px, top + 0.07, pz, sx + 0.07, 0.07, st + 0.07);
        for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { const a = [px + p[0] * sx, top + 0.14, pz + p[1] * st], c = [px + q[0] * sx, top + 0.14, pz + q[1] * st], ap = [px, top + 0.9, pz], n = [p[0] + q[0], 1, p[1] + q[1]]; const u = [c[0] - a[0], 0, c[2] - a[2]], v = [ap[0] - a[0], ap[1] - a[1], ap[2] - a[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (w[0] * n[0] + w[1] * n[1] + w[2] * n[2] >= 0) M.tri(a, c, ap); else M.tri(c, a, ap); }
        M.ink(C.script, SURF.etched, 0); Q([px - 0.38, D + 1.7, pz - sz * (st + 0.012)], [px + 0.38, D + 1.7, pz - sz * (st + 0.012)], [px + 0.38, top - 0.9, pz - sz * (st + 0.012)], [px - 0.38, top - 0.9, pz - sz * (st + 0.012)], [0, 0, -sz]);
        sigil('z', pz + sz * (st + 0.012), px, top - 1.05, 0.3, sz, 0);
        for (const e of [-1, 1]) sigil('x', px + e * (sx + 0.012), pz, top - 1.0, 0.17, e, 1 + (k + (e > 0 ? 1 : 0)) % 3);
        zone.box(...b.at(px, pz), sx + 0.1, st + 0.1, b.yaw, lv + D, lv + top + 0.9);
      } else {
        // a post on the parapet: a shaft, a cap, a pointed head, and a mark lit on the face that looks on the deck and on the one that looks out
        M.ink(C.fine2, SURF.plain, 0.04).box(px, D + 0.85, pz, 0.34, 0.85, 0.3);
        M.ink(C.fine, SURF.plain, 0.03).box(px, D + 1.76, pz, 0.4, 0.06, 0.36); M.drum(px, D + 1.82, pz, 0.36, 0, 0.5, 4, false);
        for (const e of [-1, 1]) sigil('z', pz + e * 0.312, px, D + 1.22, 0.15, e, 1 + (k + (e * sz > 0 ? 1 : 0)) % 3);
      }
    }
    zone.box(...b.at(px, 0), hp, hw + 0.1, b.yaw, lv + lo, lv + D - 0.2);
    for (const sz of [-1, 1]) for (const [f, rr] of [[0.3, hp * 0.8], [0.68, hp * 0.4]]) zone.circle(...b.at(px, sz * (hw + nose * f)), rr, lv + lo, lv + capY);
  });

  /* THE DECK: flags, a parapet either side with a coping, and a string course under it on the face */
  { const n = 16; for (let i = 0; i < n; i++) { const a = -L + (2 * L) * i / n, d = a + (2 * L) / n; M.ink(C.flag[i % 2], SURF.slab, 0.05); Q([a, D, hw], [d, D, hw], [d, D, -hw], [a, D, -hw], [0, 1, 0]); }
    for (const sz of [-1, 1]) for (let i = 0; i < n; i++) { const a = -L + (2 * L) * i / n, m = a + L / n;
      M.ink(C.face, SURF.slab, 0.04).box(m, D + K.wall / 2 - 0.05, sz * (hw - 0.22), L / n, K.wall / 2 + 0.05, 0.2);
      M.ink(C.fine, SURF.plain, 0.03).box(m, D + K.wall + 0.07, sz * (hw - 0.22), L / n, 0.08, 0.28).box(m, D - 0.2, sz * (hw + 0.08), L / n, 0.13, 0.1);
      const p = b.at(a, sz * (hw - 0.22)), q = b.at(a + 2 * L / n, sz * (hw - 0.22)); zone.wall(p[0], p[1], q[0], q[1], 0.4, lv + D - 0.5, lv + D + K.wall + 0.15);
    }
    /* the gates' writing along the parapet's inner face over the middle arch, between the standing stones */
    const e = K.big + K.pier / 2 - 0.7; M.ink(C.script, SURF.etched, 0);
    for (const sz of [-1, 1]) { const z = sz * (hw - 0.22 - 0.212); Q([-e, D + 0.3, z], [e, D + 0.3, z], [e, D + 0.84, z], [-e, D + 0.84, z], [0, 0, -sz]); }
  }
  zone.floor(b.x, b.z, L, hw, b.yaw, lv + D);

  /* THE ABUTMENTS AND THEIR GATES. Each end stands on a block broader than the bridge, into the bank; and on it the
     road goes in under a gate arch: three rings one within the next, each less deep than the one inside it, the
     opening tall and narrow, a sigil lit over its crown on both faces and the gates' writing down the inside of its legs */
  for (const sd of [-1, 1]) {
    const x0 = sd * b.face, x1 = sd * (K.hl + 0.6), xm = (x0 + x1) / 2, hx = Math.abs(x1 - x0) / 2, hz = hw + 0.55;
    M.ink(C.pier, SURF.slab, 0.05).box(xm, (lo + D - 0.32) / 2, 0, hx, (D - 0.32 - lo) / 2, hz, 0, 0.7);
    M.ink(C.fine, SURF.plain, 0.03).box(xm, D - 0.2, 0, hx + 0.1, 0.13, hz + 0.1, 0, 0.9);
    zone.box(...b.at(xm, 0), hx, hz, b.yaw, lv + lo, lv + D - 0.2);
    const gx = sd * b.gate, sp = D + 3.5, n = 14, orders = [[1.7, 2.4, 1.25, C.fine], [2.4, 3.05, 0.85, C.face], [3.05, 3.75, 0.5, C.fine2]];
    orders.forEach(([r0, r1, ht, ink], oi) => {
      M.ink(ink, oi === 1 ? SURF.slab : SURF.plain, 0.04);
      for (const sz of [-1, 1]) M.box(gx, (D + sp) / 2, sz * (r0 + r1) / 2, ht, (sp - D) / 2, (r1 - r0) / 2, 0, 0.9, 1);
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, am = (a0 + a1) / 2, P = (a, rr, x) => [x, sp + Math.sin(a) * rr, -Math.cos(a) * rr], out = [0, Math.sin(am), -Math.cos(am)];
        for (const e of [-1, 1]) Q(P(a0, r0, gx + e * ht), P(a1, r0, gx + e * ht), P(a1, r1, gx + e * ht), P(a0, r1, gx + e * ht), [e, 0, 0]);
        Q(P(a0, r1, gx - ht), P(a1, r1, gx - ht), P(a1, r1, gx + ht), P(a0, r1, gx + ht), out);
        if (oi === 0) Q(P(a0, r0, gx - ht), P(a1, r0, gx - ht), P(a1, r0, gx + ht), P(a0, r0, gx + ht), [0, -out[1], -out[2]], 0.75, 0.75, 0.75, 0.75);
      }
    });
    // an impost round each inner leg where the arch springs, and a plinth under all three
    for (const sz of [-1, 1]) { M.ink(C.fine, SURF.plain, 0.03).box(gx, sp - 0.1, sz * 2.05, 1.33, 0.1, 0.43).box(gx, D + 0.25, sz * 2.72, 1.4, 0.25, 1.1);
      zone.box(...b.at(gx, sz * 2.72), 1.25, 1.02, b.yaw, lv + D, lv + sp + 3.75); }
    zone.box(...b.at(gx, 0), 0.5, 3.75, b.yaw, lv + sp + 1.7, lv + sp + 3.75);
    // the keystone and its sigil, on the face the road comes to and the one it leaves by
    for (const e of [-1, 1]) { M.ink(C.fine, SURF.plain, 0.03).box(gx + e * 1.3, sp + 2.1, 0, 0.1, 0.62, 0.5); sigil('x', gx + e * 1.415, 0, sp + 2.1, 0.3, e, 0); }
    M.ink(C.script, SURF.etched, 0);
    for (const sz of [-1, 1]) { const z = sz * (1.7 - 0.012); Q([gx - 0.8, D + 0.7, z], [gx + 0.8, D + 0.7, z], [gx + 0.8, sp - 0.4, z], [gx - 0.8, sp - 0.4, z], [0, 0, -sz]); }
    // a post at each corner of the block, as the piers have
    for (const sz of [-1, 1]) for (const px of [x0 + sd * 0.4, x1 - sd * 0.4]) { const pz = sz * (hw - 0.22);
      M.ink(C.fine2, SURF.plain, 0.04).box(px, D + 0.85, pz, 0.34, 0.85, 0.3); M.ink(C.fine, SURF.plain, 0.03).box(px, D + 1.76, pz, 0.4, 0.06, 0.36); M.drum(px, D + 1.82, pz, 0.36, 0, 0.5, 4, false);
      sigil('z', pz + sz * 0.312, px, D + 1.22, 0.15, sz, 1 + (px > 0 ? 1 : 0) + (sz > 0 ? 1 : 0)); }
  }
  M.at(0, 0, 0, 0);
  return b;
}
