/* Ironhaven, piece 7 (Session 3552): the Hammers' two great buildings; `ironhaven-hammers.js` is the piece and the only
   file that calls this one.
   - THE FURNACE AND THE GREAT STACK (`works`). A stone house 44 m by 28 with four great arches in its front, crow-stepped
     gables and a louvred lantern along its ridge; out of the middle of its front stands the Stack: a square tower of
     dark stone and brick with the furnace's mouth at its foot, and over it a round shaft banded with iron to a flared
     crown 44 m up. The crown's rim is stood on, and an iron grate closes the mouth inside it. Iron runs out of the
     furnace in a channel across the platform to the casting beds.
   - THE ARMORY (`armory`). A keep of a workshop: an open forge front of three arches walked into, three hearths
     burning at the back of it, a storey of tall barred windows over that, two eight-sided towers with slate spires
     and in the middle a gable with its sign: a hammer over an anvil. A sign is a picture, never words.
   Both are SHELLS: doors shut, windows lit after dark, nothing inside. Each is drawn twice from one description, fine
   and plain (`fine`), and made solid once. A building's own frame: x along its front, +z out of it, y up from its floor. */
import { SURF } from './kit.js';
import { INK, coals, frame, pitched, pipe, beam, rod } from './ironhaven-hammers-kit.js';

const E2 = [-1, 1];
/* two hammers crossed on an iron round: the works' mark; and the Armory's hammer over an anvil. In the plane z */
function sign(K, kind, x, y, z, R) {
  const { M, Q, fan, ring } = K;
  M.ink(INK.iron2, SURF.plain, 0.03); fan(x, y, R, z, 1, 20, false); M.ink(INK.gold, SURF.plain, 0.03); ring(x, y, R, R * 1.1, z + 0.03, 1, 20, false); ring(x, y, R * 0.86, R * 0.9, z + 0.03, 1, 20, false);
  const zz = z + 0.06, P = (u, v, a, ox = 0, oy = 0) => [x + (ox + u * Math.cos(a) - v * Math.sin(a)) * R, y + (oy + u * Math.sin(a) + v * Math.cos(a)) * R, zz];
  const bar = (u0, u1, w0, w1, a, ox, oy) => Q(P(u0, -w0, a, ox, oy), P(u1, -w1, a, ox, oy), P(u1, w1, a, ox, oy), P(u0, w0, a, ox, oy), [0, 0, 1]);
  if (kind === 'hammers') for (const a of [Math.PI / 2 - 0.7, Math.PI / 2 + 0.7]) { bar(-0.72, 0.42, 0.045, 0.045, a); bar(0.36, 0.66, 0.24, 0.24, a); }
  else { /* the anvil, its horn to the left; the hammer raised over it */
    bar(-0.62, 0.42, 0.1, 0.1, 0, 0, -0.16); Q(P(-0.62, -0.1, 0, 0, -0.16), P(-0.62, 0.1, 0, 0, -0.16), P(-0.8, 0.09, 0, 0, -0.16), P(-0.8, 0.05, 0, 0, -0.16), [0, 0, 1]); bar(-0.2, 0.2, 0.13, 0.13, 0, 0, -0.36); bar(-0.4, 0.4, 0.09, 0.09, 0, 0, -0.55);
    bar(-0.55, 0.1, 0.045, 0.045, 0.5, 0.42, 0.42); bar(-0.72, -0.5, 0.2, 0.2, 0.5, 0.42, 0.42); }
}
/* iron bars over a round-headed opening */
function grille(K, x, r, y0, sp, z, n, cross = []) {
  const { M, B } = K; M.ink(INK.iron, SURF.plain, 0.02);
  for (let i = 1; i < n; i++) { const u = -r + 2 * r * i / n; B(x + u - 0.05, x + u + 0.05, y0, sp + Math.sqrt(Math.max(0, r * r - u * u)), z - 0.05, z + 0.05, 1, 3); }
  for (const y of cross) B(x - r, x + r, y - 0.07, y + 0.07, z - 0.03, z + 0.09, 1);
}
/* a tall window, its head round, behind bars; lit after dark or dark */
function lancet(K, x, y0, w, h, z, on, fine) {
  const { M, Q, B, fan, ring } = K, r = w / 2, sp = y0 + h - r;
  M.ink(on ? INK.glow : 0x1b2026, on ? SURF.window : SURF.plain, 0.03); Q([x - r, y0, z + 0.04], [x + r, y0, z + 0.04], [x + r, sp, z + 0.04], [x - r, sp, z + 0.04], [0, 0, 1]); fan(x, sp, r, z + 0.04, 1, fine ? 8 : 3);
  if (!fine) return;
  M.ink(INK.trim, SURF.slab, 0.04); for (const e of E2) B(x + e * (r + 0.13) - 0.13, x + e * (r + 0.13) + 0.13, y0 - 0.1, sp, z, z + 0.24, 1, 2); ring(x, sp, r, r + 0.26, z + 0.24, 1, 8); B(x - r - 0.4, x + r + 0.4, y0 - 0.32, y0 - 0.08, z, z + 0.36, 1);
  M.ink(INK.iron, SURF.plain, 0.02); const n = Math.max(2, Math.round(w / 0.5)); for (let i = 1; i < n; i++) { const u = -r + w * i / n; B(x + u - 0.03, x + u + 0.03, y0, sp + Math.sqrt(r * r - u * u), z + 0.05, z + 0.12, 1, 3); }
  for (let y = y0 + 0.9; y < sp + 0.2; y += 0.95) B(x - r, x + r, y - 0.035, y + 0.035, z + 0.05, z + 0.14, 1);
}
/* louvres down both long sides of a lantern: a glow behind them after dark */
export function lantern(K, x0, x1, zc, hw, y0, y1, fine, ink = INK.board2) {
  const { M, B, Q } = K, roof = 0.36 * hw + 0.3;
  M.ink(fine ? INK.glow : ink, fine ? SURF.window : SURF.wood, 0.05); B(x0 + 0.1, x1 - 0.1, y0 - 0.6, y1, zc - hw + (fine ? 0.3 : 0), zc + hw - (fine ? 0.3 : 0), 0.9, 3);
  if (!fine) { M.ink(INK.glow, SURF.window, 0.03); const h = (y1 - y0) * 0.16; for (const e of E2) for (let i = 0; i < 5; i++) if ((i * 7 + Math.round(x0 * 3)) % 4) { const y = y0 + (y1 - y0) * 0.35, a = x0 + (x1 - x0) * (i + 0.18) / 5, b = x0 + (x1 - x0) * (i + 0.82) / 5; Q([a, y, zc + e * (hw + 0.05)], [b, y, zc + e * (hw + 0.05)], [b, y + h * 1.6, zc + e * (hw + 0.05)], [a, y + h * 1.6, zc + e * (hw + 0.05)], [0, 0, e]); } }
  if (fine) {
    const n = Math.max(2, Math.round((x1 - x0) / 2.6)), sl = Math.max(3, Math.round((y1 - y0) / 0.48));
    M.ink(ink, SURF.wood, 0.1); for (const e of E2) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; B(x - 0.13, x + 0.13, y0 - 0.5, y1, zc + e * hw - 0.13, zc + e * hw + 0.13, 0.9, 3); }
    for (const e of E2) for (let k = 0; k < sl; k++) { const y = y0 + (y1 - y0) * (k + 0.15) / sl, h = (y1 - y0) / sl * 0.72; Q([x0, y, zc + e * (hw + 0.16)], [x1, y, zc + e * (hw + 0.16)], [x1, y + h, zc + e * (hw - 0.14)], [x0, y + h, zc + e * (hw - 0.14)], [0, 0.4, e], 0.75, 0.75, 1, 1); }
    for (const [x, d] of [[x0, -1], [x1, 1]]) { M.ink(ink, SURF.wood, 0.1); Q([x, y0 - 0.5, zc - hw], [x, y0 - 0.5, zc + hw], [x, y1, zc + hw], [x, y1, zc - hw], [d, 0, 0], 0.8, 0.8, 1, 1); }
  }
  M.ink(INK.slate, SURF.wood, 0.08); M.roof((x0 + x1) / 2, y1, zc, (x1 - x0) / 2 + 0.35, hw + 0.45, roof, 0, undefined, 0.14); if (fine) { M.ink(ink, SURF.wood, 0.05); Q([x0 - 0.35, y1 - 0.02, zc - hw - 0.45], [x1 + 0.35, y1 - 0.02, zc - hw - 0.45], [x1 + 0.35, y1 - 0.02, zc + hw + 0.45], [x0 - 0.35, y1 - 0.02, zc + hw + 0.45], [0, -1, 0], 0.5, 0.5, 0.5, 0.5); }
  K.solid(x0, x1, y0 - 0.8, y1 + 0.05, zc - hw, zc + hw); K.solid(x0, x1, y1, y1 + roof * 0.7, zc - hw * 0.5, zc + hw * 0.5);
  K.top('high', x0 - 0.35, x1 + 0.35, zc - hw - 0.45, zc + hw + 0.45, (x, z) => y1 + roof * (1 - Math.abs(z - zc) / (hw + 0.45)));
}
/* a square stack through a roof, its cap flared; returns where its smoke leaves */
export function stackUp(K, x, z, h0, h1, w, fine, ink = INK.brick) {
  const { M, B } = K; M.ink(ink, SURF.stone, 0.08); B(x - w, x + w, h0, h1 - 0.5, z - w, z + w, 0.8, 2);
  if (fine) { M.ink(INK.iron, SURF.plain, 0.03); for (let y = h1 - 2.2; y > h0 + 1.5; y -= 2.6) B(x - w - 0.05, x + w + 0.05, y, y + 0.16, z - w - 0.05, z + w + 0.05, 1); M.ink(INK.trim, SURF.slab, 0.05); B(x - w - 0.15, x + w + 0.15, h1 - 0.9, h1 - 0.5, z - w - 0.15, z + w + 0.15, 0.9); }
  M.ink(INK.trim, SURF.slab, 0.05); B(x - w - 0.28, x + w + 0.28, h1 - 0.5, h1, z - w - 0.28, z + w + 0.28, 0.85); M.ink(INK.dark, SURF.plain, 0.02); B(x - w * 0.6, x + w * 0.6, h1, h1 + 0.03, z - w * 0.6, z + w * 0.6, 1, 2);
  K.solid(x - w, x + w, h0, h1, z - w, z + w); K.top('high', x - w - 0.28, x + w + 0.28, z - w - 0.28, z + w + 0.28, h1);
  const q = K.W(x, z); return { x: q[0], y: K.y + h1 + 0.1, z: q[1] };
}

/* ---------------- the furnace and the Great Stack ----------------
   S: { x, z: the middle of the house's front; y: the platform; } `out` gathers smokes, glows and fires */
export const WK = { hw: 22, D: 28, wall: 16, rise: 10, sb: 6.5, base: 20, top: 44, r0: 5.3, r1: 3.7, rim: 5.1, mouth: 3.0, arch: [[-17.4, 2.2], [-10.9, 2.2], [10.9, 2.2], [17.4, 2.2]], loft: 3.2 };
export function works(M, zone, tops, S, fine, out) {
  const K = frame(M, zone, tops, S.x, S.y, S.z), { Q, T, B, arch, ring, fan } = K, L = WK, hw = L.hw, D = L.D, H = L.wall, seg = fine ? 10 : 4;
  const roofY = (z) => H + L.rise * (1 - Math.abs(z + D / 2) / (D / 2));

  /* ---- the house: its four walls ---- */
  const open = L.arch.map(([x, r], i) => ({ x, r, sp: 5.4, y0: 0 }));
  M.ink(INK.stone, SURF.stone, 0.06);
  K.face(-hw, -L.sb, -3, 9.4, 0, 1, open.slice(0, 2).map((o) => ({ ...o })), 1.6, seg); K.face(L.sb, hw, -3, 9.4, 0, 1, open.slice(2), 1.6, seg);
  M.ink(INK.stone2, SURF.stone, 0.06); for (const e of E2) { const a = Math.min(e * L.sb, e * hw), b = Math.max(e * L.sb, e * hw); Q([a, 9.4, 0], [b, 9.4, 0], [b, H, 0], [a, H, 0], [0, 0, 1], 0.95, 0.95, 1, 1); }
  Q([-hw, -3, -D], [hw, -3, -D], [hw, H, -D], [-hw, H, -D], [0, 0, -1], 0.8, 0.8, 1, 1);
  for (const e of E2) { Q([e * hw, -3, -D], [e * hw, -3, 0], [e * hw, H, 0], [e * hw, H, -D], [e, 0, 0], 0.8, 0.8, 1, 1); T([e * hw, H, -D], [e * hw, H, 0], [e * hw, H + L.rise, -D / 2], [e, 0, 0]); }
  open.forEach((o, i) => {
    const hot = i === 1 || i === 2, z = -1.6;
    if (hot) {   /* a hearth's mouth: fire low in the back of the arch, its light up the brick */
      M.ink(0x3a1a0c, SURF.window, 0.03); Q([o.x - o.r, 0, z], [o.x + o.r, 0, z], [o.x + o.r, o.sp, z], [o.x - o.r, o.sp, z], [0, 0, 1], 1, 1, 0.5, 0.5); fan(o.x, o.sp, o.r, z, 1, seg);
      M.ink(INK.brick2, SURF.stone, 0.08); B(o.x - 1.7, o.x + 1.7, 0, 2.7, z, z + 0.7, 0.8, 2); M.ink(0x4a1e0a, SURF.window, 0.03); B(o.x - 1.05, o.x + 1.05, 0.7, 1.9, z + 0.7, z + 0.73, 1, 2); coals(K, out, o.x - 1.05, o.x + 1.05, z + 1.0, z + 0.74, 0.66, 1.25, 0.9); M.ink(INK.iron, SURF.plain, 0.02); if (fine) { B(o.x - 1.35, o.x + 1.35, 1.95, 2.2, z + 0.66, z + 0.95); B(o.x - 1.35, o.x + 1.35, 0.4, 0.65, z + 0.66, z + 1.05); for (const e of E2) B(o.x + e * 1.2 - 0.12, o.x + e * 1.2 + 0.12, 0.4, 2.2, z + 0.66, z + 0.95); for (const u of [-0.5, 0, 0.5]) B(o.x + u - 0.04, o.x + u + 0.04, 0.6, 2, z + 0.74, z + 0.82); }
      if (out) { const w = K.W(o.x, z + 1.1); out.glows.push({ x: w[0], y: S.y + 1.6, z: w[1], s: 9, k: 0.55, day: 0.6 }); }
    } else {     /* shut doors of oak and iron, a barred light over them */
      M.ink(INK.board2, SURF.wood, 0.1); Q([o.x - o.r, 0, z], [o.x + o.r, 0, z], [o.x + o.r, o.sp, z], [o.x - o.r, o.sp, z], [0, 0, 1], 0.7, 0.7, 1, 1); M.ink(INK.glow, SURF.window, 0.03); fan(o.x, o.sp, o.r, z, 1, seg);
      if (fine) { M.ink(INK.iron, SURF.plain, 0.02); for (const y of [0.8, 2.7, 4.6]) B(o.x - o.r, o.x + o.r, y, y + 0.2, z, z + 0.07); B(o.x - 0.05, o.x + 0.05, 0, o.sp, z, z + 0.09); grille(K, o.x, o.r, o.sp, o.sp, z + 0.12, 6, [o.sp]); }
      if (i === 0) { /* the one that is used: a wicket in the great leaf, set open on the fire's light, a lantern by it (Session 3584; the room is ironhaven-rooms-furnace.js) */
        M.ink(0x4a2410, SURF.window, 0.03); Q([o.x - 0.65, 0.05, z + 0.1], [o.x + 0.65, 0.05, z + 0.1], [o.x + 0.65, 2.45, z + 0.1], [o.x - 0.65, 2.45, z + 0.1], [0, 0, 1], 1, 1, 0.55, 0.55); M.ink(INK.iron, SURF.plain, 0.02); for (const e of E2) B(o.x + e * 0.71 - 0.07, o.x + e * 0.71 + 0.07, 0, 2.55, z, z + 0.16); B(o.x - 0.78, o.x + 0.78, 2.45, 2.6, z, z + 0.16);
        M.ink(INK.board2, SURF.wood, 0.1); Q([o.x - 0.65, 0.05, z + 0.12], [o.x - 1.02, 0.05, z + 1.18], [o.x - 1.02, 2.45, z + 1.18], [o.x - 0.65, 2.45, z + 0.12], [1, 0, 0], 0.8, 0.8, 1, 1); Q([o.x - 0.71, 0.05, z + 0.12], [o.x - 1.08, 0.05, z + 1.18], [o.x - 1.08, 2.45, z + 1.18], [o.x - 0.71, 2.45, z + 0.12], [-1, 0, 0], 0.7, 0.7, 0.8, 0.8); Q([o.x - 1.02, 0.05, z + 1.18], [o.x - 1.08, 0.05, z + 1.18], [o.x - 1.08, 2.45, z + 1.18], [o.x - 1.02, 2.45, z + 1.18], [0, 0, 1]);
        if (out) { const w = K.W(o.x, z + 1.0); out.glows.push({ x: w[0], y: S.y + 1.5, z: w[1], s: 4, k: 0.5, day: 0.5 }); } }
    }
    if (fine) { M.ink(INK.brick, SURF.stone, 0.08); ring(o.x, o.sp, o.r, o.r + 0.62, 0.1, 1, seg); M.ink(INK.trim, SURF.slab, 0.04); B(o.x - 0.34, o.x + 0.34, o.sp + o.r - 0.05, o.sp + o.r + 0.95, 0, 0.3); for (const e of E2) B(o.x + e * (o.r + 0.31) - 0.4, o.x + e * (o.r + 0.31) + 0.4, o.sp - 0.35, o.sp, 0, 0.22); }
    K.solid(o.x - o.r, o.x + o.r, o.sp + o.r * 0.55, H, -1.6, 0);
  });
  /* solid: the bulk behind the arches, and the piers between them */
  K.solid(-hw, hw, -3, H, -D, -1.6);
  { const cuts = [-hw, ...open.flatMap((o) => [o.x - o.r, o.x + o.r]), hw]; for (let i = 0; i < cuts.length; i += 2) K.solid(cuts[i], cuts[i + 1], -3, H, -1.6, 0); }
  /* buttresses between the arches and at the corners, stepped, with a sloped cap; a corbelled course under the eaves */
  for (const x of [-21.2, -14.15, -7.6, 7.6, 14.15, 21.2]) { const w = Math.abs(x) > 20 ? 0.95 : 0.75; M.ink(INK.base, SURF.stone, 0.05); B(x - w, x + w, -3, 7.6, 0, 1.0, 0.8, 2); K.solid(x - w, x + w, -3, 7.6, 0, 1.0); if (fine) { Q([x - w, 7.6, 1.0], [x + w, 7.6, 1.0], [x + w, 8.8, 0.5], [x - w, 8.8, 0.5], [0, 1, 1]); } B(x - w * 0.8, x + w * 0.8, 7.6, 13.2, 0, 0.5, 0.95); K.top('high', x - w, x + w, 0, 1.0, 7.6); }
  M.ink(INK.trim, SURF.slab, 0.05);
  for (const e of E2) { const a = Math.min(e * L.sb, e * hw), b = Math.max(e * L.sb, e * hw); B(a, b, 9.4, 9.8, 0, 0.3); B(a - (e < 0 ? 0.3 : 0), b + (e > 0 ? 0.3 : 0), H - 0.7, H - 0.15, 0, 0.6); if (fine) for (let x = a + 0.6; x < b; x += 1.25) B(x - 0.2, x + 0.2, H - 1.3, H - 0.7, 0, 0.45, 0.85); }
  if (fine) { B(-hw, hw, H - 0.7, H - 0.15, -D - 0.6, -D); for (const e of E2) B(Math.min(e * hw, e * (hw + 0.3)), Math.max(e * hw, e * (hw + 0.3)), 9.4, 9.8, -D, 0); }
  /* the storey over the arches: tall barred windows, two to a bay */
  for (const x of [-18.9, -16, -12.4, -9.5, 9.5, 12.4, 16, 18.9]) lancet(K, x, 10.4, 1.3, 3.6, 0, true, fine);
  /* the gables: crow-stepped, a round window in each, shut doors below; the same windows down the back */
  for (const e of E2) {
    const G = frame(M, zone, tops, ...(() => { const w = K.W(e * hw, -D / 2); return [w[0], S.y, w[1]]; })(), e * Math.PI / 2), st = 7;
    for (let i = 0; i < st; i++) { const w0 = (D / 2 + 0.3) * (1 - i / st), w1 = (D / 2 + 0.3) * (1 - (i + 1) / st), y1 = H + L.rise * (i + 1) / st + 0.7; M.ink(INK.stone, SURF.stone, 0.06); for (const s of E2) { G.B(Math.min(s * w1, s * w0), Math.max(s * w1, s * w0), H - (i ? 0.5 : 1.2), y1, -0.55, 0.35, 0.95, fine ? 0 : 2); if (fine) { M.ink(INK.trim, SURF.slab, 0.05); G.B(Math.min(s * w1, s * w0) - 0.06, Math.max(s * w1, s * w0) + 0.06, y1, y1 + 0.16, -0.62, 0.45); M.ink(INK.stone, SURF.stone, 0.06); } G.solid(Math.min(s * w1, s * w0), Math.max(s * w1, s * w0), H - 1.2, y1 + 0.16, -0.55, 0.35); G.top('high', Math.min(s * w1, s * w0), Math.max(s * w1, s * w0), -0.55, 0.4, y1 + 0.16); } }
    M.ink(INK.glow, SURF.window, 0.03); G.fan(0, H + 2.2, 2.1, 0.4, 1, fine ? 16 : 8, false);
    if (fine) { M.ink(INK.brick, SURF.stone, 0.06); G.ring(0, H + 2.2, 2.1, 2.75, 0.45, 1, 16, false); M.ink(INK.iron, SURF.plain, 0.02); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; beam(M, [-Math.cos(a) * 2.1, H + 2.2 - Math.sin(a) * 2.1, 0.46], [Math.cos(a) * 2.1, H + 2.2 + Math.sin(a) * 2.1, 0.46], 0.1, 0.1); } }
    for (const x of [-9.5, -5, 0, 5, 9.5]) lancet(G, x, 9.6, 1.5, 4.4, 0, x !== 0, fine);
    M.ink(INK.board2, SURF.wood, 0.1); G.B(-2.4, 2.4, 0, 5.4, 0, 0.12, 0.7); if (fine) { M.ink(INK.iron, SURF.plain, 0.02); for (const y of [0.7, 2.6, 4.5]) G.B(-2.4, 2.4, y, y + 0.2, 0.12, 0.18); G.B(-0.05, 0.05, 0, 5.4, 0.12, 0.2); M.ink(INK.trim, SURF.slab, 0.05); G.B(-3, 3, 5.4, 6.1, 0, 0.3); for (const s of E2) G.B(s * 2.7 - 0.3, s * 2.7 + 0.3, 0, 5.4, 0, 0.24); }
    for (const x of [-13.2, -7.2, 7.2, 13.2]) { M.ink(INK.base, SURF.stone, 0.05); G.B(x - 0.75, x + 0.75, -3, 8.2, 0, 0.9, 0.8); G.solid(x - 0.75, x + 0.75, -3, 8.2, 0, 0.9); G.top('high', x - 0.75, x + 0.75, 0, 0.9, 8.2); }
    K.on();
  }
  { const G = frame(M, zone, tops, S.x, S.y, S.z - D, Math.PI); for (const x of [-18, -14, -10, 10, 14, 18]) lancet(G, x, 9.2, 1.5, 4.6, 0, (x / 2) % 2 !== 0, fine); K.on(); }
  /* the roof: slate in courses, iron hips, and the lantern in two lengths either side of the loft */
  { const n = fine ? 14 : 1, zr = -D / 2, o = 0.7, yl = H - o * L.rise / (D / 2);
    for (let i = 0; i < n; i++) { const a = -hw + 0.5 + (2 * hw - 1) * i / n, b = -hw + 0.5 + (2 * hw - 1) * (i + 1) / n; for (const e of E2) { const ze = zr + e * (D / 2 + o), zm = zr + e * D / 4, ym = H + L.rise / 2; M.ink(i % 2 ? INK.slate : INK.slate2, SURF.wood, 0.1); Q([a, yl, ze], [b, yl, ze], [b, ym, zm], [a, ym, zm], [0, 1, e], 0.85, 0.85, 0.95, 0.95); Q([a, ym, zm], [b, ym, zm], [b, H + L.rise, zr], [a, H + L.rise, zr], [0, 1, e], 0.95, 0.95, 1, 1); if (fine && i) { M.ink(INK.iron2, SURF.plain, 0.04); beam(M, [a, yl + 0.05, ze], [a, H + L.rise + 0.05, zr], 0.18, 0.14, { skip: 2 }); } } }
    pitched(K, -hw + 0.4, hw - 0.4, zr, D / 2, H, L.rise, o);
    lantern(K, -19.5, -4.6, zr, 2.0, H + L.rise - 1.2, H + L.rise + 2.2, fine); lantern(K, 4.6, 19.5, zr, 2.0, H + L.rise - 1.2, H + L.rise + 2.2, fine);
    /* the loft the ore goes in by: a gabled house on the back slope, its mouth open to the gallery */
    const w = L.loft, zf = -22.4, f = S.loft - S.y, yt = f + 4.6; M.ink(INK.board3, SURF.wood, 0.12);
    for (const e of E2) { Q([e * w, 17, zf], [e * w, 17, zr], [e * w, yt, zr], [e * w, yt, zf], [e, 0, 0], 0.8, 0.8, 1, 1); B(Math.min(e * 1.7, e * w), Math.max(e * 1.7, e * w), 17, yt, zf, zf + 0.3, 0.85, 3); K.solid(Math.min(e * 1.7, e * w), Math.max(e * 1.7, e * w), 17, yt, zf, zr); }
    B(-1.7, 1.7, f + 3.4, yt, zf, zf + 0.3, 1); T([-w, yt, zf], [w, yt, zf], [0, yt + 2.4, zf], [0, 0, -1]); K.solid(-1.7, 1.7, f + 3.4, yt, zf, zr); K.solid(-1.7, 1.7, 17, yt, zf + 3, zr);
    M.ink(0x3a1a0c, SURF.window, 0.03); Q([-1.7, f, zf + 2.95], [1.7, f, zf + 2.95], [1.7, f + 3.4, zf + 2.95], [-1.7, f + 3.4, zf + 2.95], [0, 0, -1], 1, 1, 0.5, 0.5); M.ink(INK.board2, SURF.wood, 0.1); for (const e of E2) Q([e * 1.7, f, zf], [e * 1.7, f, zf + 3], [e * 1.7, f + 3.4, zf + 3], [e * 1.7, f + 3.4, zf], [-e, 0, 0], 0.7, 0.5, 0.5, 0.7);
    M.ink(INK.sheet, SURF.wood, 0.1); const ry = (x) => yt + 2.4 * (1 - Math.abs(x) / w); for (const e of E2) Q([e * (w + 0.4), ry(w + 0.4), zf - 0.6], [e * (w + 0.4), ry(w + 0.4), zr + 0.4], [0, yt + 2.4, zr + 0.4], [0, yt + 2.4, zf - 0.6], [e, 1, 0], 0.85, 0.85, 1, 1); T([-w, yt, zr], [w, yt, zr], [0, yt + 2.4, zr], [0, 0, 1]); Q([-w, 17, zr], [w, 17, zr], [w, yt, zr], [-w, yt, zr], [0, 0, 1]);
    K.top('high', -w - 0.4, w + 0.4, zf - 0.6, zr + 0.4, (x) => ry(x)); K.solid(-w * 0.55, w * 0.55, yt, yt + 1, zf, zr);
    if (out) { const q = K.W(0, zf + 1.4); out.glows.push({ x: q[0], y: S.loft + 1.6, z: q[1] - 1.6, s: 8, k: 0.5 }); }
  }
  /* four lesser stacks along the back */
  for (const [x, h] of [[-18, 31], [-9.6, 33.5], [9.6, 33.5], [18, 31]]) { const s = stackUp(K, x, -23.2, 17, h, 1.05, fine); if (out) out.smokes.push({ ...s, k: 0.35, tall: 40, wide: 3.4, dark: 0.7 }); }

  /* ---- the Stack: its foot, a square tower standing out of the front ---- */
  const b = L.sb, by = L.base, z1 = b, AR = { r: 3.0, sp: 5.6 };
  M.ink(INK.stone2, SURF.stone, 0.06); K.face(-b, b, -3, 11, z1, 1, [{ x: 0, r: AR.r + 0.9, sp: AR.sp, y0: 0 }], 0.8, fine ? 14 : 6); M.ink(INK.brick2, SURF.stone, 0.06); Q([-b, 11, z1], [b, 11, z1], [b, by, z1], [-b, by, z1], [0, 0, 1], 0.9, 0.9, 1, 1);
  for (const e of E2) { M.ink(INK.stone2, SURF.stone, 0.06); Q([e * b, -3, 0], [e * b, -3, z1], [e * b, 11, z1], [e * b, 11, 0], [e, 0, 0], 0.8, 0.8, 1, 1); M.ink(INK.brick2, SURF.stone, 0.06); Q([e * b, 11, -b], [e * b, 11, z1], [e * b, by, z1], [e * b, by, -b], [e, 0, 0]); }
  Q([-b, H, -b], [b, H, -b], [b, by, -b], [-b, by, -b], [0, 0, -1]);
  /* the furnace's mouth: a second arch inside the first, and the fire behind an iron grille */
  M.ink(INK.brick, SURF.stone, 0.08); K.face(-AR.r - 0.9, AR.r + 0.9, 0, AR.sp + AR.r + 1, z1 - 0.8, 1, [{ x: 0, r: AR.r, sp: AR.sp, y0: 0 }], 1.5, fine ? 14 : 6);
  { const zb = z1 - 2.3; M.ink(0x4a1e0a, SURF.window, 0.03); fan(0, AR.sp, AR.r, zb, 1, fine ? 14 : 6); Q([-AR.r, 0.2, zb], [AR.r, 0.2, zb], [AR.r, AR.sp, zb], [-AR.r, AR.sp, zb], [0, 0, 1], 1, 1, 0.8, 0.8);
    coals(K, out, -AR.r, AR.r, zb + 2.1, zb + 0.05, 0.03, 1.6, 1); if (fine) grille(K, 0, AR.r, 0.3, AR.sp, z1 - 1.7, 9, [1.2, 3.4, AR.sp]);
    if (out) { const w = K.W(0, z1 + 0.6); out.glows.push({ x: w[0], y: S.y + 3, z: w[1], s: 20, k: 0.9, pool: 9, day: 0.6 }); out.glows.push({ x: S.x, y: S.y, z: S.z + 31.4, s: 16, k: 0.75, flat: true }); out.fires.push({ x: w[0], y: S.y + 0.5, z: w[1] - 1.5, r: 0.9, forge: true }); } }
  K.solid(-b, b, -3, by, -b, z1 - 2.3); for (const e of E2) { K.solid(Math.min(e * AR.r, e * b), Math.max(e * AR.r, e * b), -3, by, z1 - 2.3, z1 - 0.8); K.solid(Math.min(e * (AR.r + 0.9), e * b), Math.max(e * (AR.r + 0.9), e * b), -3, by, z1 - 0.8, z1); } K.solid(-AR.r - 0.9, AR.r + 0.9, AR.sp + 1.9, by, z1 - 2.3, z1);
  if (fine) { M.ink(INK.trim, SURF.slab, 0.04); ring(0, AR.sp, AR.r + 0.9, AR.r + 1.6, z1 + 0.12, 1, 14); B(-0.5, 0.5, AR.sp + AR.r + 0.8, AR.sp + AR.r + 2.1, z1, z1 + 0.4); for (const e of E2) { B(e * (AR.r + 1.25) - 0.5, e * (AR.r + 1.25) + 0.5, AR.sp - 0.45, AR.sp, z1, z1 + 0.3); } }
  /* corner buttresses in three stages, iron bands round the tower, the mark over the arch */
  for (const e of E2) for (const zc of [z1 - 0.7]) { M.ink(INK.stone, SURF.stone, 0.05); let y = -3; for (const [h, o] of [[8.5, 0.95], [14.5, 0.6], [by - 0.6, 0.3]]) { const x0 = e * (b - 1.3), x1 = e * (b + o); B(Math.min(x0, x1), Math.max(x0, x1), y, h, zc - 0.9, z1 + o, 0.9, 2); K.solid(Math.min(x0, x1), Math.max(x0, x1), y, h, zc - 0.9, z1 + o); K.top('high', Math.min(x0, x1), Math.max(x0, x1), zc - 0.9, z1 + o, h); if (fine) { M.ink(INK.trim, SURF.slab, 0.05); B(Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, h - 0.3, h, zc - 0.98, z1 + o + 0.08); M.ink(INK.stone, SURF.stone, 0.05); } y = h; } }
  M.ink(INK.iron2, SURF.plain, 0.04); for (const y of [11, 17.6]) B(-b - 0.08, b + 0.08, y, y + 0.4, -b - 0.08, z1 + 0.08, 1);
  if (fine) for (const y of [11, 17.6]) for (let x = -5.2; x <= 5.21; x += 1.3) B(x - 0.1, x + 0.1, y + 0.1, y + 0.3, z1 + 0.08, z1 + 0.17);
  sign(K, 'hammers', 0, 14.45, z1 + 0.12, 2.2);
  M.ink(INK.trim, SURF.slab, 0.05); B(-b - 0.45, b + 0.45, by - 0.6, by, -b - 0.45, z1 + 0.45, 0.85); K.solid(-b - 0.45, b + 0.45, by - 0.6, by, -b - 0.45, z1 + 0.45); K.top('high', -b - 0.45, b + 0.45, -b - 0.45, z1 + 0.45, by);

  /* ---- the shaft ---- */
  { const n = fine ? 20 : 10, y0 = by, yS = 23.4, yC = 39.2, yR = 41.6, yT = L.top;
    M.ink(INK.stone, SURF.stone, 0.06).drum(0, y0, 0, 6.2, L.r0, yS - y0, n, false, 0.9);
    const st = 4, rr = (y) => L.r0 + (L.r1 - L.r0) * (y - yS) / (yC - yS); for (let i = 0; i < st; i++) { const a = yS + (yC - yS) * i / st, c = yS + (yC - yS) * (i + 1) / st; M.ink(i % 2 ? INK.brick2 : INK.brick, SURF.stone, 0.06).drum(0, a, 0, rr(a), rr(c), c - a, n, false, 1); M.ink(INK.iron2, SURF.plain, 0.04).drum(0, a - 0.05, 0, rr(a) + 0.12, rr(a) + 0.1, 0.5, n, true, 1); K.round(0, 0, rr(a), a - 0.1, c); }
    K.round(0, 0, 6.0, y0, yS); K.round(0, 0, L.rim - 0.4, yC, yR); 
    M.ink(INK.stone, SURF.stone, 0.05).drum(0, yC, 0, L.r1 + 0.1, L.rim, yR - yC, n, false, 0.8); M.ink(INK.trim, SURF.slab, 0.05).drum(0, yR, 0, L.rim + 0.12, L.rim + 0.12, 0.35, n, true, 0.9); M.ink(INK.stone2, SURF.stone, 0.06).drum(0, yR + 0.35, 0, L.rim, L.rim, yT - yR - 0.35, n, false, 0.95);
    if (fine) { M.ink(INK.base, SURF.stone, 0.04); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); beam(M, [c * (L.r1 + 0.05), yC - 0.9, s * (L.r1 + 0.05)], [c * (L.rim + 0.05), yR - 0.1, s * (L.rim + 0.05)], 0.5, 0.6); } }
    /* the rim: a walk of stone round the mouth, the mouth's iron grate a metre and a half down, the fire under it */
    const m = L.mouth, P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], down = 1.4;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; M.ink(INK.trim, SURF.slab, 0.06); Q(P(a, m, yT), P(c, m, yT), P(c, L.rim, yT), P(a, L.rim, yT), [0, 1, 0]); M.ink(0x2a1a14, SURF.stone, 0.05); Q(P(a, m, yT), P(c, m, yT), P(c, m, yT - down - 0.6), P(a, m, yT - down - 0.6), [-Math.cos((a + c) / 2), 0, -Math.sin((a + c) / 2)], 0.8, 0.8, 0.4, 0.4); M.ink(0x6a2410, SURF.window, 0.1); T(P(a, m, yT - down - 0.5), P(c, m, yT - down - 0.5), [0, yT - down - 0.5, 0], [0, 1, 0]); }
    coals(K, out, -m * 0.75, m * 0.75, m * 0.75, -m * 0.75, yT - down - 0.42, yT - down - 0.42, 0.8);
    if (fine) { M.ink(INK.iron, SURF.plain, 0.02); for (let u = -2.7; u <= 2.71; u += 0.45) { const h = Math.sqrt(Math.max(0, m * m - u * u)); B(u - 0.08, u + 0.08, yT - down - 0.12, yT - down, -h, h); } B(-m, m, yT - down - 0.2, yT - down - 0.05, -0.12, 0.12); }
    if (tops) { const w = K.W(0, 0), T0 = S.y + yT; tops.put('high', w[0], w[1], L.rim + 0.05, L.rim + 0.05, 0, (x, z) => { const d = Math.hypot(x, z); return d > L.rim + 0.05 ? -Infinity : d < m ? T0 - down : T0; });
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, r = (m + L.rim) / 2, ww = K.W(Math.cos(a) * r, Math.sin(a) * r); zone.box(ww[0], ww[1], (L.rim - m) / 2, L.rim * Math.PI / 12, -a, S.y + yR, S.y + yT); } }
    /* iron stays from its shoulder to the house's corners, and two blast pipes from the roof into it */
    if (fine) { M.ink(INK.iron, SURF.plain, 0.03); for (const e of E2) { rod(M, [e * 3.6, 36, -2], [e * 20.5, H + 1.5, -1.2], 0.09); rod(M, [e * 3.4, 36, -3], [e * 20.5, H + L.rise + 0.6, -D / 2], 0.09); rod(M, [e * 2.6, 36, -3.6], [e * 18, 30, -23.2], 0.07); } }
    for (const e of E2) { const pts = [[e * 13.6, 18, -8], [e * 13.6, 23.4, -8], [e * 12.7, 25.6, -7], [e * 10.6, 26.8, -5.2], [e * 4.4, 27.4, -1.2]]; M.ink(INK.rust, SURF.plain, 0.08); pipe(M, pts, 0.8, fine ? 8 : 4); if (fine) { M.ink(INK.iron2, SURF.plain, 0.03); M.drum(e * 13.6, 21.4, -8, 0.95, 0.95, 0.3, 8, true); M.drum(e * 13.6, 18.4, -8, 1.1, 1.0, 0.5, 8, true); }
      K.round(e * 13.6, -8, 0.8, 17, 24); for (const t of [0.1, 0.35, 0.6, 0.85]) { const x = e * (13 + (4.6 - 13) * t), z = -7.2 + 6 * t; const q = Math.abs(x), y = q > 10.6 ? 25.6 + 1.2 * (12.7 - q) / 2.1 : 26.8 + 0.6 * (10.6 - q) / 6.2; K.round(x, z, 0.75, y - 0.7, y + 0.7); K.top('way', x - 1.05, x + 1.05, z - 0.7, z + 0.7, y + 0.75); } }
    if (out) { const w = K.W(0, 0); out.smokes.push({ x: w[0], y: S.y + yT - 0.6, z: w[1], k: 0.5, tall: 150, wide: 17, dark: 1, hot: 1 }); out.glows.push({ x: w[0], y: S.y + yT + 1.4, z: w[1], s: 34, k: 1.5 }); }
  }
  M.at(0, 0, 0, 0);
}

/* ---------------- the Armory ---------------- */
export const AR = { hw: 16, D: 22, F: 0.45, up: 7.4, wall: 14.2, para: 15.4, rise: 8.5, deep: 6, arch: [-7.2, 0, 7.2], r: 2.6, sp: 3.9, tr: 3.0, ttop: 20 };
export function armory(M, zone, tops, S, fine, out) {
  const K = frame(M, zone, tops, S.x, S.y, S.z), { Q, T, B, ring, fan, arch } = K, L = AR, hw = L.hw, D = L.D, F = L.F, seg = fine ? 12 : 5, zb = -L.deep;
  /* the floor and its two steps */
  for (let k = 0; k < 2; k++) { const y = F * (k + 1) / 2, o = 1.4 - 0.7 * k; M.ink(k ? INK.trim : INK.stone, SURF.stone, 0.05); B(-12.6, 12.6, -0.6, y, -1, o, 0.9, 2); K.top('low', -12.6, 12.6, zb, o, y); } M.ink(INK.sett2, SURF.slab, 0.05); B(-12.9, 12.9, 0, F, zb, -1, 1, 2);
  /* the front's ground storey: three open arches */
  const open = L.arch.map((x) => ({ x, r: L.r, sp: L.sp, y0: 0 }));
  M.ink(INK.stone, SURF.stone, 0.06); K.face(-hw, hw, -0.8, L.up, 0, 1, open, 1.3, seg); if (fine) { M.ink(INK.stone2, SURF.stone, 0.05); K.face(-12.9, 12.9, 0, L.up, -1.3, -1, open, 0, seg, 0.7); }
  M.ink(INK.stone2, SURF.stone, 0.05); Q([-12.9, F, zb], [12.9, F, zb], [12.9, L.up, zb], [-12.9, L.up, zb], [0, 0, 1], 0.7, 0.7, 0.45, 0.45); for (const e of E2) Q([e * 12.9, F, zb], [e * 12.9, F, -1.3], [e * 12.9, L.up, -1.3], [e * 12.9, L.up, zb], [-e, 0, 0], 0.7, 0.7, 0.5, 0.5);
  M.ink(INK.board2, SURF.wood, 0.1); Q([-12.9, L.up - 0.2, zb], [12.9, L.up - 0.2, zb], [12.9, L.up - 0.2, -1.3], [-12.9, L.up - 0.2, -1.3], [0, -1, 0], 0.5, 0.5, 0.7, 0.7); if (fine) for (let x = -12; x <= 12; x += 2.4) B(x - 0.18, x + 0.18, L.up - 0.6, L.up - 0.2, zb, -1.3, 0.7);
  if (fine) for (const o of open) { M.ink(INK.brick, SURF.stone, 0.08); ring(o.x, o.sp, o.r, o.r + 0.6, 0.1, 1, seg); M.ink(INK.trim, SURF.slab, 0.04); B(o.x - 0.34, o.x + 0.34, o.sp + o.r - 0.05, o.sp + o.r + 0.85, 0, 0.3); for (const e of E2) { const x = o.x + e * (o.r + 0.5); B(x - 0.5, x + 0.5, o.sp - 0.35, o.sp, -1.4, 0.16); B(x - 0.5, x + 0.5, -0.3, F + 0.5, -1.35, 0.16); } }
  { const cuts = [-hw, ...open.flatMap((o) => [o.x - o.r, o.x + o.r]), hw]; for (let i = 0; i < cuts.length; i += 2) K.solid(cuts[i], cuts[i + 1], -1, L.up, -1.3, 0); for (const o of open) { for (const f of [0.55, 0.85]) for (const e of E2) K.solid(Math.min(o.x + e * o.r * f, o.x + e * o.r), Math.max(o.x + e * o.r * f, o.x + e * o.r), o.sp + o.r * Math.sqrt(1 - f * f), L.up, -1.3, 0); K.solid(o.x - o.r, o.x + o.r, o.sp + o.r, L.up, -1.3, 0); } }
  K.solid(-hw, -12.9, -1, L.up, -D, 0); K.solid(12.9, hw, -1, L.up, -D, 0); K.solid(-hw, hw, -1, L.up, -D, zb); K.solid(-hw, hw, L.up - 0.2, L.wall, -D, 0);
  /* the forge: three hearths under iron hoods, an anvil on its block before each, a trough, a rack of blades between */
  for (const x of L.arch) {
    M.ink(INK.brick, SURF.stone, 0.1); K.block(x - 1.5, x + 1.5, F, F + 0.95, zb, zb + 1.7, 'low', 0.8); coals(K, out, x - 1.25, x + 1.25, zb + 1.6, zb + 0.15, F + 0.97, F + 1.3, 0.9); M.ink(0x2a120a, SURF.window, 0.03); Q([x - 1.5, F + 0.95, zb + 0.05], [x + 1.5, F + 0.95, zb + 0.05], [x + 1.5, F + 2.6, zb + 0.05], [x - 1.5, F + 2.6, zb + 0.05], [0, 0, 1], 1, 1, 0.4, 0.4);
    if (!fine) continue;
    const y0 = F + 2.5, y1 = F + 4.2; M.ink(INK.iron2, SURF.plain, 0.05); Q([x - 1.7, y0, zb + 1.9], [x + 1.7, y0, zb + 1.9], [x + 0.6, y1, zb + 0.9], [x - 0.6, y1, zb + 0.9], [0, 0.4, 1], 0.85, 0.85, 1, 1); for (const e of E2) Q([x + e * 1.7, y0, zb], [x + e * 1.7, y0, zb + 1.9], [x + e * 0.6, y1, zb + 0.9], [x + e * 0.6, y1, zb], [e, 0.4, 0]); B(x - 1.75, x + 1.75, y0 - 0.2, y0, zb, zb + 1.95); B(x - 0.6, x + 0.6, y1, L.up - 0.2, zb, zb + 0.9); K.solid(x - 1.7, x + 1.7, y0 - 0.2, y0 + 0.8, zb, zb + 1.8);
    const ax = x + 0.3, az = -2.7; M.ink(INK.board, SURF.wood, 0.1).drum(ax, F, az, 0.42, 0.38, 0.5, 8); M.ink(INK.iron2, SURF.plain, 0.05); B(ax - 0.2, ax + 0.2, F + 0.5, F + 0.68, az - 0.16, az + 0.16); B(ax - 0.42, ax + 0.42, F + 0.68, F + 0.9, az - 0.17, az + 0.17); M.quad([ax - 0.42, F + 0.9, az + 0.12], [ax - 0.42, F + 0.9, az - 0.12], [ax - 0.42, F + 0.7, az - 0.12], [ax - 0.42, F + 0.7, az + 0.12]); beam(M, [ax - 0.42, F + 0.83, az], [ax - 0.85, F + 0.87, az], 0.13, 0.1); K.round(ax, az, 0.45, 0, F + 0.9); K.top('low', ax - 0.42, ax + 0.42, az - 0.35, az + 0.35, F + 0.9);
    if (out) { const w = K.W(x, zb + 1.5); out.glows.push({ x: w[0], y: S.y + F + 1.7, z: w[1] + 0.8, s: 9, k: 0.6, day: 0.6 }); out.fires.push({ x: w[0], y: S.y + F + 1.1, z: w[1] - 0.6, r: 0.6, forge: true }); }
  }
  if (fine) for (const x of [-3.6, 3.6, -11.4, 11.4]) { M.ink(INK.board, SURF.wood, 0.1); B(x - 1.1, x + 1.1, F + 0.55, F + 0.7, zb, zb + 0.4); B(x - 1.1, x + 1.1, F + 1.5, F + 1.62, zb, zb + 0.25); for (let i = 0; i < 6; i++) { const u = x - 0.95 + i * 0.38; M.ink(0x9aa0a6, SURF.plain, 0.06); beam(M, [u, F + 0.7, zb + 0.32], [u, F + 2.1 + (i % 3) * 0.14, zb + 0.18], 0.08, 0.03); M.ink(INK.board2, SURF.wood, 0.05); B(u - 0.13, u + 0.13, F + 0.92, F + 0.97, zb + 0.22, zb + 0.4); } M.ink(INK.iron, SURF.plain, 0.02).drum(x, F + 3.1, zb + 0.12, 0.02, 0.02, 0.01, 4); M.ink(x > 0 ? INK.crimson : INK.iron2, SURF.plain, 0.05); const c = 0.62; fan(x, F + 3.5, c, zb + 0.14, 1, 12, false); M.ink(0x9aa0a6, SURF.plain, 0.05); ring(x, F + 3.5, c, c + 0.09, zb + 0.16, 1, 12, false); fan(x, F + 3.5, 0.16, zb + 0.2, 1, 8, false); K.solid(x - 1.1, x + 1.1, F, F + 2, zb, zb + 0.4); }

  /* the upper storey, its back and its sides */
  M.ink(INK.stone, SURF.stone, 0.06); Q([-hw, L.up, 0], [hw, L.up, 0], [hw, L.wall, 0], [-hw, L.wall, 0], [0, 0, 1], 0.94, 0.94, 1, 1); Q([-hw, -1, -D], [hw, -1, -D], [hw, L.wall, -D], [-hw, L.wall, -D], [0, 0, -1], 0.8, 0.8, 1, 1); for (const e of E2) Q([e * hw, -1, -D], [e * hw, -1, 0], [e * hw, L.wall, 0], [e * hw, L.wall, -D], [e, 0, 0], 0.8, 0.8, 1, 1);
  M.ink(INK.trim, SURF.slab, 0.05); B(-hw - 0.2, hw + 0.2, L.up, L.up + 0.45, -D - 0.2, 0.35); B(-hw - 0.35, hw + 0.35, L.wall - 0.5, L.wall, -D - 0.35, 0.5);
  if (fine) for (let x = -12.4; x <= 12.41; x += 1.24) if (Math.abs(x) > 5.2) B(x - 0.2, x + 0.2, L.wall - 1.1, L.wall - 0.5, 0, 0.42, 0.85);
  for (const x of [-11, -8, 8, 11]) lancet(K, x, 8.7, 1.5, 4.1, 0, true, fine);
  for (const e of E2) { const w = K.W(e * hw, -D / 2), G = frame(M, zone, tops, w[0], S.y, w[1], e * Math.PI / 2); for (const x of [-7.5, -3.7, 0, 3.7]) { lancet(G, e > 0 ? x : -x, 8.7, 1.4, 4.1, 0, x !== 0, fine); if (fine) lancet(G, e > 0 ? x : -x, 2.2, 1.0, 2.6, 0, x === 0, fine); } K.on(); }
  { const G = frame(M, zone, tops, S.x, S.y, S.z - D, Math.PI); for (const x of [-12, -8, -4, 4, 8, 12]) lancet(G, x, 8.7, 1.4, 4.1, 0, x % 8 !== 0, fine); M.ink(INK.board2, SURF.wood, 0.1); G.B(-1.6, 1.6, 0, 3.6, 0, 0.12, 0.8); K.on(); }
  /* the parapet, notched, with its walk behind; the roof within it: hipped slate, iron along the ridge */
  M.ink(INK.stone2, SURF.stone, 0.05);
  const para = (x0, x1, z0, z1) => { B(x0, x1, L.wall, L.para - 0.55, z0, z1, 1, 2); K.solid(x0, x1, L.wall, L.para - 0.55, z0, z1); K.top('high', x0, x1, z0, z1, L.para - 0.55); if (fine) { const along = x1 - x0 > z1 - z0, a = along ? x0 : z0, n = Math.round(((along ? x1 - x0 : z1 - z0)) / 1.9), w = ((along ? x1 - x0 : z1 - z0)) / n; for (let i = 0; i < n; i++) { const p = a + w * (i + 0.22), q = a + w * (i + 0.78); if (along) B(p, q, L.para - 0.55, L.para + 0.15, z0, z1, 1, 2); else B(x0, x1, L.para - 0.55, L.para + 0.15, p, q, 1, 2); } } };
  para(-hw, -5.6, -0.6, 0.15); para(5.6, hw, -0.6, 0.15); para(-hw, hw, -D - 0.15, -D + 0.6); para(-hw - 0.15, -hw + 0.6, -D, 0); para(hw - 0.6, hw + 0.15, -D, 0);
  K.top('roof', -hw, hw, -D, 0, L.wall);
  { const x0 = hw - 1.9, z0 = -1.9, z1 = -D + 1.9, zm = (z0 + z1) / 2, hz = (z0 - z1) / 2, e = L.wall, y = e + L.rise, rx = x0 - hz * 0.75, n = fine ? 9 : 1;
    M.ink(INK.sett2, SURF.slab, 0.05); if (fine) Q([-hw, e + 0.02, 0], [hw, e + 0.02, 0], [hw, e + 0.02, -D], [-hw, e + 0.02, -D], [0, 1, 0]);
    for (const s of E2) for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; M.ink(i % 2 ? INK.slate : INK.slate2, SURF.wood, 0.1); Q([a * x0, e, zm + s * hz], [b * x0, e, zm + s * hz], [b * rx, y, zm], [a * rx, y, zm], [0, 1, s], 0.85, 0.85, 1, 1); }
    M.ink(INK.slate, SURF.wood, 0.08); for (const s of E2) T([s * x0, e, zm - hz], [s * x0, e, zm + hz], [s * rx, y, zm], [s, 1, 0]);
    const ry = (x, z) => e + L.rise * Math.min(1 - Math.abs(z - zm) / hz, (x0 - Math.abs(x)) / (x0 - rx)); K.top('roof', -x0, x0, z1, z0, (x, z) => Math.max(e, ry(x, z)));
    for (let i = 0; i < 5; i++) { const t = i / 5, w = x0 - (x0 - rx) * t, d = hz * (1 - t); K.solid(-w, w, e + L.rise * (t - 0.2), e + L.rise * t - 0.02, zm - d, zm + d); }
    if (fine) { M.ink(INK.iron, SURF.plain, 0.02); B(-rx, rx, y, y + 0.12, zm - 0.06, zm + 0.06); for (let x = -rx; x <= rx + 0.01; x += rx / 7) { beam(M, [x, y + 0.1, zm], [x, y + 1.1, zm], 0.07, 0.07); T([x - 0.18, y + 0.9, zm], [x + 0.18, y + 0.9, zm], [x, y + 1.5, zm], [0, 0, 1]); T([x - 0.18, y + 0.9, zm], [x + 0.18, y + 0.9, zm], [x, y + 1.5, zm], [0, 0, -1]); } B(-rx, rx, y + 0.55, y + 0.62, zm - 0.03, zm + 0.03); } }
  /* the middle: a front that stands forward and goes up to a stepped gable with the sign in it, over three windows */
  { const w = 5.6, z = 0.7, st = 5, g0 = L.wall, g1 = 21.5; M.ink(INK.stone, SURF.stone, 0.05); B(-w, w, L.up + 0.45, g0, -0.1, z, 0.95); K.solid(-w, w, L.up, g0, 0, z);
    for (let i = 0; i < st; i++) { const a = w * (1 - i / (st + 0.8)), y0 = g0 + (g1 - g0) * i / st, y1 = g0 + (g1 - g0) * (i + 1) / st; M.ink(INK.stone, SURF.stone, 0.05); B(-a, a, y0, y1, -1.0, z, 1, fine ? 0 : 2); if (fine) { M.ink(INK.trim, SURF.slab, 0.05); for (const e of E2) B(e * (a - 0.55) - 0.62, e * (a - 0.55) + 0.62, y1, y1 + 0.18, -1.1, z + 0.1); } K.solid(-a, a, y0, y1 + 0.18, -1, z); K.top('high', -a - 0.05, a + 0.05, -1, z, y1 + 0.18); }
    for (const x of [-2.7, 0, 2.7]) lancet(K, x, 8.7, 1.8, x ? 3.9 : 4.6, z, true, fine);
    if (fine) for (const e of E2) { M.ink(INK.trim, SURF.slab, 0.05); B(e * (w - 0.3) - 0.35, e * (w - 0.3) + 0.35, 5.8, g0, 0, z + 0.25); Q([e * (w - 0.3) - 0.35, 5.8, z + 0.25], [e * (w - 0.3) + 0.35, 5.8, z + 0.25], [e * (w - 0.3) + 0.35, 5.0, 0], [e * (w - 0.3) - 0.35, 5.0, 0], [0, -1, 0.5]); }
    M.ink(INK.trim, SURF.slab, 0.05); B(-w - 0.15, w + 0.15, L.up, L.up + 0.45, 0, z + 0.15); Q([-w, L.up, z], [w, L.up, z], [w, L.up, 0], [-w, L.up, 0], [0, -1, 0]); sign(K, 'anvil', 0, 16.6, z + 0.1, 2.0); }
  /* the two towers at the front's corners: eight-sided, a belt of windows, a corbelled head, a slate spire */
  for (const e of E2) { const x = e * hw, z = -0.6, r = L.tr, t = L.ttop, n = fine ? 12 : 8; M.ink(INK.stone2, SURF.stone, 0.06).drum(x, -1, z, r + 0.25, r + 0.05, 2.6, n, true, 0.8); M.ink(INK.stone, SURF.stone, 0.06).drum(x, 1.6, z, r, r, t - 3.4, n, false, 1); M.ink(INK.trim, SURF.slab, 0.05); for (const y of [L.up, L.wall - 0.4]) M.drum(x, y, z, r + 0.16, r + 0.16, 0.45, n, true, 0.9);
    M.ink(INK.stone2, SURF.stone, 0.05).drum(x, t - 1.8, z, r, r + 0.6, 1.0, n, false, 0.75).drum(x, t - 0.8, z, r + 0.6, r + 0.6, 0.8, n, true, 1); M.ink(INK.slate2, SURF.wood, 0.05).drum(x, t - 0.16, z, r + 0.55, r + 0.75, 0.16, n, false, 0.6); M.ink(INK.slate, SURF.wood, 0.1).drum(x, t, z, r + 0.75, 0.12, 8.6, n, false, 0.85); M.ink(INK.iron, SURF.plain, 0.03).drum(x, t + 8.4, z, 0.14, 0.03, 1.9, 5, false);
    K.round(x, z, r + 0.05, -1, t - 1.4); K.round(x, z, r + 0.5, t - 1.4, t + 1.6); K.round(x, z, r * 0.68, t + 1.6, t + 3.2); K.round(x, z, r * 0.36, t + 3.2, t + 5.6); if (tops) { const w = K.W(x, z), R = r + 0.75; tops.put('high', w[0], w[1], R, R, 0, (a, b) => { const d = Math.hypot(a, b); return d > R ? -Infinity : S.y + t + 8.6 * (1 - d / R); }); }
    for (let i = 0; i < 5; i++) { const a = (e > 0 ? 0 : Math.PI) + (i - 1) * Math.PI / 4 * (e > 0 ? 1 : -1), rr = r * (fine ? 0.98 : 0.95); for (const [y, h] of [[3, 1.8], [9.4, 2.4], [15.4, 1.9]]) { M.ink(INK.glow, SURF.window, 0.03); const c = Math.cos(a), s = Math.sin(a), px = x + c * rr, pz = z + s * rr; Q([px - s * 0.28 + c * 0.05, y, pz + c * 0.28 + s * 0.05], [px + s * 0.28 + c * 0.05, y, pz - c * 0.28 + s * 0.05], [px + s * 0.28 + c * 0.05, y + h, pz - c * 0.28 + s * 0.05], [px - s * 0.28 + c * 0.05, y + h, pz + c * 0.28 + s * 0.05], [c, 0, s]); } }
    /* the Crown's red, hung from an iron on each */
    if (fine) { const bz = z + r + 0.75; M.ink(INK.iron, SURF.plain, 0.02); B(x - 0.95, x + 0.95, 13.3, 13.42, bz - 0.05, bz + 0.05); B(x - 0.05, x + 0.05, 13.3, 13.42, z + r - 0.1, bz); M.ink(INK.crimson, SURF.cloth, 0.05); M.cloth([x - 0.85, 13.3, bz], [x + 0.85, 13.3, bz], [x + 0.85, 8.6, bz], [x - 0.85, 8.6, bz], 0.25); M.ink(INK.gold, SURF.cloth, 0.03); Q([x - 0.85, 12.9, bz + 0.03], [x + 0.85, 12.9, bz + 0.03], [x + 0.85, 12.6, bz + 0.03], [x - 0.85, 12.6, bz + 0.03], [0, 0, 1]); } }
  /* the forge's two great stacks behind */
  for (const x of [-9, 9]) { const s = stackUp(K, x, -16, L.wall, 29, 1.2, fine); if (out) out.smokes.push({ ...s, k: 0.35, tall: 42, wide: 3.6, dark: 0.8 }); }
  M.at(0, 0, 0, 0);
}
