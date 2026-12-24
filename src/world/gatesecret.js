// Something hidden in the Wind gate (Session 3521; backlog 3.5, "a way that needs moving well, something hidden").
// Michael, of his powers: "I'm after adding some flavor of verticality and wanting the player to have something to do
// with their powers." The hall of the Old Gate (world/oldgate.js) has its way through and its wind (world/gatewind.js),
// and nothing a curious player finds by themselves. This is one place for them, found by reading the wind.
//
// Where: the wall behind you. The passage from the North Door comes out on a ledge in the hall's south wall and every
// step of the way from there leads north, away from it. High in that wall, east of the passage and 94 m over the
// floor, is a crack between two of the wall's ribs, a sill on corbels before it and a chamber behind it. From the way
// it is a dark line two metres wide in a wall a hundred wide, in the haze; nothing lights it and nothing names it.
//
// The clue is the wind. The third column of rising air (the vault's, over the broken end of the old way) is drawn off
// at its head: a thread of its dust leaves it eastward along the south wall, over a broken arch, and goes into the
// crack. The thread is seen from the great viaduct by one who looks up. Near the crack the hall's whistle is heard,
// thinner and higher than at the passage's mouth, and louder the nearer; inside, the wind is left behind.
//
// The way, each leg seen from the one before:
//   1  from the ring on the great viaduct, the span's air and then the vault's (their columns overlap), up past 52;
//   2  the broken arch: the stump of an arch that once sprang from the south wall, its top a floor at 52, three
//      metres outside the vault's air. A place to stand, and to let the magicka come back;
//   3  from the arch east along the wall, 14 m over nothing and 4 m down, to the sill at 48; and in at the crack.
// One who flies well leaves the vault at 54 or more and goes to the sill direct. One with the great jump needs no
// column: the arch stands half a metre east of the ledge's end, 52 m over it, and a great jump from the ledge reaches
// it. Neither the arch nor the sill has a wall on its open side: a fall from either is the hall's fall, 94 m, and the
// glide catches it.
// What is there: a chest (game/loot.js fills it, reach 3), the gate's writing cut in the back wall, worn and unlit
// (no word of it is written anywhere; a later session may make it teach), and from the sill the whole hall, end to end.
// Nothing on the way through the hall is changed. Its names (the broken arch, the sill) are plain drafts shown nowhere.
// The hall's numbers are oldgate.js's, written again here because that file reads this one. All first guesses.
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { under } from './under.js';

const FL = -46, ZS = -56, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* the broken arch (its top), the sill (its top), the crack and the chamber: x0, x1, z0, z1, and heights */
export const SECRET = {
  arch: { x0: 16.5, x1: 22.5, z0: -66, z1: ZS, y: 52 },
  sill: { x0: 37, x1: 43, z0: -60.5, z1: ZS, y: 48 },
  crack: { x0: 39, x1: 41.2, z0: ZS, z1: -53, y: 48, top: 52.2 },
  room: { x0: 31, x1: 46, z0: -53, z1: -41, y: 48, top: 54.5 },
  /* what is left of the gallery it was: a strip that goes round the west rib and along the wall to the sill. It is cut short
     of the hall's own chest on the floor under it (36, −59), which stands where it stood */
  walk: [{ x0: 29.6, x1: 35, z0: -60.4, z1: ZS, y: 48 }, { x0: 35, x1: 37, z0: -58.2, z1: ZS, y: 48 }],
  ribs: [32, 44.5],                    /* the two ribs of the south wall the sill lies between (oldgate.js draws them) */
};
const { arch: A, sill: B, crack: K, room: R, walk: W } = SECRET;
const IN = 0.6;   /* a landing's footing goes this far into the wall: one who sinks down the wall's face is over it (z = −56 to the bit was over nothing) */
const rect = (id, c, o) => ({ id, pts: [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]], y: c.y, top: c.top, lit: 'hall', ...o });
/* the two cells, which oldgate.js takes into its own before the hall: its wall is then drawn open where the crack is */
export const SECRET_CELLS = [
  rect('toSecret', K, { hex: 0x4a4c56, sh: [0.6, 0.4] }),
  rect('secret', R, { hex: 0x5c5d66, sh: [0.85, 0.5], name: 'A chamber in the south wall' }),
];
/* its chest: in the chamber's west end, facing the room (oldgate.js takes it into GATE_CHESTS) */
export const SECRET_CHESTS = [{ id: 'gate-secret', zone: 'gate', x: 33.2, z: -47, yaw: -Math.PI / 2, reach: 3 }];
/* where the jump-ins stand: on the great viaduct, from where the thread is seen by one who looks up and to the left;
   and in the chamber, the carving ahead */
export const SECRET_AT = { way: [8.5, -103, Math.PI], top: [40.1, -50.5, Math.PI] };
/* the thread: lines of dust for the hall's own mesh (fx/gatewind.js, through gatewind.js): out of the vault's head,
   over the arch, into the crack */
export const SECRET_FEEDS = [
  [[5, 49, -71], [A.x0 + 3, A.y + 2.4, -61.5], { n: 5, tight: 0.5 }],
  [[A.x0 + 3, A.y + 2.4, -61.5], [(K.x0 + K.x1) / 2, K.y + 2.2, ZS + 0.6], { n: 6, tight: 0.22 }],
];
const MOUTH = [(K.x0 + K.x1) / 2, K.y + 2, ZS];
/* the whistle through the crack, 0 to 1: nothing beyond 24 m of it (gatewind.js, which tells the bed) */
export const crackHeard = (x, y, z) => clamp(1 - Math.hypot(x - MOUTH[0], y - MOUTH[1], z - MOUTH[2]) / 24, 0, 1);
/* how much of the hall's wind is left inside: all of it in the crack, none of it seven metres in */
export function secretIn(x, y, z) {
  if (z <= ZS || z > R.z1 || x < R.x0 || x > R.x1 || y < K.y - 2) return 0;
  return clamp(1 - (z - ZS) / 7, 0, 1);
}
under({ id: 'gate-secret', zone: 'gate', kind: 'chamber', size: 14, box: [R.x0, R.x1, ZS, R.z1], at: (x, y, z) => (y > K.y - 2 && z > ZS ? { k: clamp((z - ZS) / 5, 0, 1) } : null) });

/* a sign of the gates' writing cut in a wall that faces north: a stroke and bars off it, dark as a cut is in shadow.
   Its own stream, so the wall is the same every time */
function signs(M, x0, x1, y, h, z, rnd) {
  const n = Math.floor((x1 - x0) / 0.62);
  for (let i = 0; i < n; i++) {
    if (rnd() < 0.2) continue;                                   /* worn away */
    const x = x0 + (i + 0.5) * (x1 - x0) / n, bars = 1 + Math.floor(rnd() * 3);
    M.box(x, y, z, 0.035, h * (0.5 - 0.1 * rnd()), 0.02, 0, 1);
    for (let b = 0; b < bars; b++) { const by = y + (rnd() - 0.5) * h * 0.8, side = rnd() < 0.5 ? -1 : 1, len = 0.08 + rnd() * 0.12; M.box(x + side * len, by, z, len, 0.03, 0.02, 0, 1); }
    if (rnd() < 0.25) M.box(x, y + h * 0.5 + 0.06, z, 0.05, 0.03, 0.02, 0, 1);
  }
}

let acc = 0;
/* called by oldgate.js as it builds, with the nave's own group: everything here that a body can touch is made solid
   as it is drawn */
export function buildGateSecret(group) {
  const Z = Zones.gate, M = new Mesher(3521); M.at(0, 0, 0);
  const STONE = 0x4c505a, PALE = 0x8a8f9b, DARK = 0x2e3038;
  let seed = 3521; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const block = (x, y0, y1, z, hx, hz, hex = STONE, surf = SURF.stone, k = 0.6) => { M.ink(hex, surf, 0.1).box(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, 0, k); Z.box(x, z, hx, hz, 0, y0, y1); };

  // ---- the broken arch: courses stepped out from the wall, each further than the one under it, and a floor on top
  {
    const cx = (A.x0 + A.x1) / 2, hx = (A.x1 - A.x0) / 2, reach = ZS - A.z0, n = 6, h = 2.3;
    for (let i = 0; i < n; i++) {
      const out = reach * (1 - i / n) ** 1.25, y1 = A.y - 0.5 - i * h, w = hx * (1 - 0.06 * i);
      block(cx, y1 - h, y1, ZS - out / 2, w, out / 2, i % 2 ? 0x474b55 : STONE);
    }
    /* its top: a slab, paler, as a thing seen from above; broken off short at its end, two stones of it left lying */
    M.ink(PALE, SURF.slab, 0.08).box(cx, A.y - 0.25, (A.z0 + A.z1) / 2, hx, 0.25, (A.z1 - A.z0) / 2, 0, 0.9);
    Z.box(cx, (A.z0 + A.z1 + IN) / 2, hx, (A.z1 + IN - A.z0) / 2, 0, A.y - 0.5, A.y); Z.floor(cx, (A.z0 + A.z1 + IN) / 2, hx, (A.z1 + IN - A.z0) / 2, 0, A.y);
    block(A.x0 + 0.9, A.y, A.y + 0.7, A.z0 + 0.8, 0.8, 0.6, 0x565b66, SURF.stone, 0.9); Z.floor(A.x0 + 0.9, A.z0 + 0.8, 0.8, 0.6, 0, A.y + 0.7, true);
    block(A.x1 - 0.8, A.y, A.y + 0.45, A.z0 + 2.6, 0.6, 0.9, 0x565b66, SURF.stone, 0.9); Z.floor(A.x1 - 0.8, A.z0 + 2.6, 0.6, 0.9, 0, A.y + 0.45, true);
    /* the first stones of the arch itself, leaning out from the wall over the slab: what says it was an arch */
    for (const sx of [-1, 1]) { block(cx + sx * (hx - 0.45), A.y, A.y + 2.6, ZS - 0.6, 0.45, 0.6, STONE, SURF.stone, 0.9); block(cx + sx * (hx - 0.45), A.y + 2.6, A.y + 4.4, ZS - 0.95, 0.45, 0.95, STONE, SURF.stone, 0.95); }
  }
  // ---- the sill: a slab between two ribs, on three corbels; the ribs beside it are stone to one who lands against them
  {
    const cx = (B.x0 + B.x1) / 2, hx = (B.x1 - B.x0) / 2, cz = (B.z0 + B.z1) / 2, hz = (B.z1 - B.z0) / 2;
    M.ink(0x70757f, SURF.slab, 0.08).box(cx, B.y - 0.35, cz, hx, 0.35, hz, 0, 0.9);
    Z.box(cx, cz + IN / 2, hx, hz + IN / 2, 0, B.y - 0.7, B.y); Z.floor(cx, cz + IN / 2, hx, hz + IN / 2, 0, B.y);
    /* the strip west of it, thinner, on two small corbels, round the rib */
    for (const w of W) { const wx = (w.x0 + w.x1) / 2, whx = (w.x1 - w.x0) / 2, wz = (w.z0 + w.z1) / 2, whz = (w.z1 - w.z0) / 2;
      M.ink(0x666b75, SURF.slab, 0.08).box(wx, w.y - 0.25, wz, whx, 0.25, whz, 0, 0.9); Z.box(wx, wz + IN / 2, whx, whz + IN / 2, 0, w.y - 0.5, w.y); Z.floor(wx, wz + IN / 2, whx, whz + IN / 2, 0, w.y); }
    for (const x of [W[0].x0 + 0.5, W[0].x1 - 0.6]) { block(x, W[0].y - 1.5, W[0].y - 0.5, ZS - 1.1, 0.4, 1.1, STONE); block(x, W[0].y - 2.4, W[0].y - 1.5, ZS - 0.5, 0.34, 0.5, 0x474b55); }
    for (const x of [B.x0 + 1.4, cx, B.x1 - 1.4]) { block(x, B.y - 1.9, B.y - 0.7, ZS - 1.6, 0.55, 1.6, STONE); block(x, B.y - 3.1, B.y - 1.9, ZS - 0.9, 0.5, 0.9, 0x474b55); block(x, B.y - 4.1, B.y - 3.1, ZS - 0.4, 0.42, 0.4, STONE); }
    for (const x of SECRET.ribs) Z.box(x, ZS - 0.7, 1.5, 0.9, 0, B.y - 6, B.y + 9);
    /* what is left of its parapet: a stump at each end */
    block(B.x0 + 0.35, B.y, B.y + 0.9, B.z0 + 0.35, 0.35, 0.35, 0x565b66, SURF.slab, 0.9); block(B.x1 - 0.35, B.y, B.y + 0.55, B.z0 + 0.35, 0.35, 0.35, 0x565b66, SURF.slab, 0.9);
    /* the crack's edges: two leaning stones and a lintel, the wall's own colour, so it is a break and not a doorway */
    M.ink(DARK, SURF.stone, 0.1);
    block(K.x0 - 0.22, B.y, K.top + 0.3, ZS - 0.12, 0.22, 0.12, 0x3b3e47, SURF.stone, 0.9); block(K.x1 + 0.22, B.y, K.top + 0.3, ZS - 0.12, 0.22, 0.12, 0x3b3e47, SURF.stone, 0.9);
  }
  // ---- the chamber: pilasters in its corners, a bench under the carving, the carving, and a little fallen stone
  {
    const yb = R.y, yt = R.top, zb = R.z1, mx = (R.x0 + R.x1) / 2;
    for (const [x, z] of [[R.x0 + 0.3, R.z0 + 0.3], [R.x1 - 0.3, R.z0 + 0.3], [R.x0 + 0.3, zb - 0.3], [R.x1 - 0.3, zb - 0.3]]) { block(x, yb, yt, z, 0.3, 0.3, 0x50535c, SURF.stone, 0.8); M.ink(0x6c717c, SURF.slab, 0.05).box(x, yt - 0.25, z, 0.42, 0.25, 0.42, 0, 1); }
    block(mx, yb, yb + 0.5, zb - 0.55, 4.6, 0.55, 0x666a74, SURF.slab, 0.9); Z.floor(mx, zb - 0.55, 4.6, 0.55, 0, yb + 0.5, true);
    /* the carved wall: a field of paler stone, a border, a great wheel of streaming lines in its middle, and the
       writing in four rows either side of it. Relief, a few centimetres proud of the wall; no light of its own */
    const z = zb - 0.03, x0 = mx - 5.6, x1 = mx + 5.6, y0 = yb + 1.0, y1 = yt - 0.9, cy = (y0 + y1) / 2;
    M.ink(0x6b6f7a, SURF.slab, 0.05).box(mx, cy, z, (x1 - x0) / 2, (y1 - y0) / 2, 0.02, 0, 1);
    M.ink(0x858a96, SURF.slab, 0.04).box(mx, y1 + 0.09, z - 0.02, (x1 - x0) / 2 + 0.2, 0.09, 0.04, 0, 1).box(mx, y0 - 0.09, z - 0.02, (x1 - x0) / 2 + 0.2, 0.09, 0.04, 0, 1);
    for (const x of [x0 - 0.11, x1 + 0.11]) M.box(x, cy, z - 0.02, 0.09, (y1 - y0) / 2 + 0.18, 0.04, 0, 1);
    const Rw = (y1 - y0) / 2 - 0.25;
    for (let ring = 0; ring < 2; ring++) { const r = Rw * (ring ? 0.42 : 1), n = ring ? 14 : 28; for (let i = 0; i < n; i++) { if (rnd() < 0.1) continue; const a = (i + 0.5) / n * TAU; M.m.makeRotationZ(a + Math.PI / 2).setPosition(mx + Math.cos(a) * r, cy + Math.sin(a) * r, z - 0.04); M.ink(0x8a8f9b, SURF.slab, 0.04).box(0, 0, 0, r * Math.tan(Math.PI / n) * 1.05, 0.06, 0.03, 0, 1); } }
    for (let i = 0; i < 9; i++) {     /* nine lines that stream out from the hub and bend with the turn: wind, not spokes */
      for (let s = 0; s < 5; s++) { const r0 = Rw * (0.42 + 0.116 * s), r1 = Rw * (0.42 + 0.116 * (s + 1)), a0 = i / 9 * TAU + (r0 / Rw) * 0.9, a1 = i / 9 * TAU + (r1 / Rw) * 0.9, ax = Math.cos(a0) * r0, ay = Math.sin(a0) * r0, bx = Math.cos(a1) * r1, by = Math.sin(a1) * r1;
        if (rnd() < 0.12) continue; M.m.makeRotationZ(Math.atan2(by - ay, bx - ax)).setPosition(mx + (ax + bx) / 2, cy + (ay + by) / 2, z - 0.04); M.ink(0x7d828e, SURF.slab, 0.04).box(0, 0, 0, Math.hypot(bx - ax, by - ay) / 2 * 1.08, 0.035, 0.03, 0, 1); }
    }
    M.at(0, 0, 0);
    M.ink(0x17181d, SURF.plain, 0);
    for (let row = 0; row < 4; row++) { const y = y1 - 0.55 - row * 0.92; signs(M, x0 + 0.3, mx - Rw - 0.35, y, 0.6, z - 0.03, rnd); signs(M, mx + Rw + 0.35, x1 - 0.3, y, 0.6, z - 0.03, rnd); }
    /* fallen stone by the east wall: two blocks, each solid, each stood on */
    for (const [x, zz, s, yaw] of [[R.x1 - 1.6, R.z0 + 2.4, 0.7, 0.5], [R.x1 - 2.9, R.z0 + 1.3, 0.45, 1.3]]) { M.ink(0x4a4e58, SURF.stone, 0.12).box(x, yb + s * 0.4, zz, s, s * 0.4, s * 0.8, yaw, 0.7); Z.box(x, zz, s, s * 0.8, yaw, yb - 1, yb + s * 0.8); Z.floor(x, zz, s, s * 0.8, yaw, yb + s * 0.8, true); }
  }
  M.at(0, 0, 0);
  const mesh = M.mesh('gate:secret'); mesh.castShadow = false; group.add(mesh);
  return mesh;
}

/* grit drawn into the crack, for one near enough to see a speck (gatewind.js calls this each frame it draws) */
export function stirSecret(dt, cam, fx) {
  if (!fx || dt <= 0 || Math.hypot(cam.position.x - MOUTH[0], cam.position.y - MOUTH[1], cam.position.z - MOUTH[2]) > 45) return;
  acc = Math.min(acc + dt, 0.1);
  while (acc > 1 / 30) {
    acc -= 1 / 30;
    for (let k = 0; k < 2; k++) {
      const x = MOUTH[0] - 3 - Math.random() * 14, y = MOUTH[1] + 0.5 + (Math.random() - 0.3) * 3, z = ZS - 0.6 - Math.random() * 4.5, t = 1.3 + Math.random() * 0.8;
      fx.soft.emit(x, y, z, (MOUTH[0] - x) / t, (MOUTH[1] - y) / t, (ZS + 1 - z) / t, t, 0.03 + Math.random() * 0.03, 0.9, 0.92, 0.95, 0.5, 0, 0);
    }
  }
}
G.GateSecret = { SECRET, at: SECRET_AT, floor: FL };
