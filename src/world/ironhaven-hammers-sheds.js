/* Ironhaven, piece 7 (Session 3552): the Hammers' sheds, the plank bridges between their roofs, and the ore trestle
   inside the wall. Only `ironhaven-hammers.js` calls this.
   A shed is one description drawn twice (fine near to, plain far off) and made solid once: a stone plinth, posts and
   dark boards, a wide roof of slate and rusted sheet with a louvred lantern along its ridge that glows after dark, and
   at each end a forge standing open, great doors, or boards. The trestle carries on Session 3544's
   (`ironhaven-outside-works.js`) at its width and its fall and in its timberwork, drawn here again because that
   module's parts are its own. */
import { SURF } from './kit.js';
import { heightAt } from './land.js';
import { cityY } from './ironhaven.js';
import { rng } from '../core/util.js';
import { INK, frame, pitched, beam, rod } from './ironhaven-hammers-kit.js';
import { lantern, stackUp } from './ironhaven-hammers-works.js';

const E2 = [-1, 1];
/* the height of a shed's roof at a place, for what is laid on it; and its turn */
export const shedY = (s) => { const F = s.F === undefined ? cityY(s.x, s.z) + 0.1 : s.F; return F; };
export const roofAt = (s, x, z) => { const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), lz = (x - s.x) * n + (z - s.z) * c; return shedY(s) + s.e + s.r * (1 - Math.abs(lz) / (s.W / 2)); };

/* S: { id, x, z, yaw (its ridge runs along its own x), L, W, e: eaves, r: rise, ends: [at -x, at +x] of 'forge', 'doors',
   'boards'; lan: a lantern (true), stacks: [[x, z, height over the ridge]], stone: walls of stone and not of boards } */
export function shed(M, zone, tops, S, fine, out) {
  const F = shedY(S), K = frame(M, zone, tops, S.x, F, S.z, S.yaw || 0), { Q, T, B } = K, R = rng('ironhaven:hammers:shed:' + S.id), hl = S.L / 2, hw = S.W / 2, e = S.e, top = e + S.r, D = -3.4;
  const wall = S.stone ? [INK.stone, SURF.slab] : [R.pick([INK.board, INK.board2, INK.board3]), SURF.wood];
  const ends = S.ends || ['doors', 'doors'], deep = 2.6, ow = Math.min(2.9, hw - 1.6), oh = Math.min(5.2, e - 0.9);
  const hot = ends.map((q) => q === 'forge'), x0 = -hl + (hot[0] ? deep : 0), x1 = hl - (hot[1] ? deep : 0);
  /* ---- the long sides ---- */
  for (const s of E2) {
    const z = s * hw; M.ink(INK.stone2, SURF.slab, 0.07); Q([-hl, D, z], [hl, D, z], [hl, 1.3, z], [-hl, 1.3, z], [0, 0, s], 0.75, 0.75, 1, 1);
    M.ink(wall[0], wall[1], 0.08); const n = fine ? Math.round(S.L / 4.4) : 1, w = S.L / n; for (let i = 0; i < n; i++) { M.ink(wall[0], wall[1], 0.22); Q([-hl + w * i, 1.3, z - s * 0.12], [-hl + w * (i + 1), 1.3, z - s * 0.12], [-hl + w * (i + 1), e, z - s * 0.12], [-hl + w * i, e, z - s * 0.12], [0, 0, s], 0.85, 0.85, 1, 1);
      const lit = R() < 0.62; if (fine) { const c = -hl + w * (i + 0.5), a = w / 2 - 0.55, y0 = e - 2.3, y1 = e - 0.75; M.ink(lit ? INK.glow : 0x1c2127, lit ? SURF.window : SURF.plain, 0.03); Q([c - a, y0, z - s * 0.05], [c + a, y0, z - s * 0.05], [c + a, y1, z - s * 0.05], [c - a, y1, z - s * 0.05], [0, 0, s]); M.ink(INK.iron, SURF.plain, 0.02); for (let k = 0; k <= 4; k++) { const x = c - a + 2 * a * k / 4; B(x - 0.04, x + 0.04, y0, y1, z - 0.04, z + 0.04, 1, 3); } B(c - a, c + a, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, z - 0.05, z + 0.05); B(c - a - 0.1, c + a + 0.1, y0 - 0.14, y0, z - 0.1, z + 0.14); } }
    if (!fine) { M.ink(INK.glow, SURF.window, 0.02); for (let i = 0; i < 5; i++) if (R() < 0.62) { const a = -hl + S.L * (i + 0.2) / 5, b = a + S.L * 0.11; Q([a, e - 1.9, z], [b, e - 1.9, z], [b, e - 1.0, z], [a, e - 1.0, z], [0, 0, s]); } continue; }
    M.ink(S.stone ? INK.base : INK.timber, S.stone ? SURF.slab : SURF.wood, 0.1); for (let i = 0; i <= n; i++) { const x = -hl + w * i, q = S.stone ? 0.5 : 0.24; B(x - q, x + q, S.stone ? D : 1.3, S.stone ? e - 1 : e, z - 0.2, z + (S.stone ? 0.4 : 0.14), 0.8, 2); }
    M.ink(INK.trim, SURF.slab, 0.05); B(-hl - 0.1, hl + 0.1, 1.2, 1.42, z - 0.15, z + 0.16); M.ink(INK.timber, SURF.wood, 0.1); B(-hl, hl, e - 0.4, e - 0.1, z - 0.2, z + 0.2);
  }
  /* ---- the two ends ---- */
  for (const s of E2) {
    const kind = ends[s < 0 ? 0 : 1], w = K.W(s * hl, 0), G = frame(M, zone, tops, w[0], F, w[1], (S.yaw || 0) + s * Math.PI / 2), g = (u) => e + S.r * (1 - Math.abs(u) / hw), o = kind === 'boards' ? 0 : ow, h = oh;
    const side = (a, b, y0, y1, ink, surf) => { M.ink(ink, surf, 0.1); G.Q([a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0], [0, 0, 1], 0.85, 0.85, 1, 1); };
    if (o) for (const q of E2) { const a = Math.min(q * o, q * hw), b = Math.max(q * o, q * hw); side(a, b, D, 1.3, INK.stone2, SURF.slab); side(a, b, 1.3, h, wall[0], wall[1]); } else { side(-hw, hw, D, 1.3, INK.stone2, SURF.slab); side(-hw, hw, 1.3, h, wall[0], wall[1]); }
    if (o) side(-o, o, D, 0, INK.stone2, SURF.slab); side(-hw, hw, h, e, wall[0], wall[1]); M.ink(wall[0], S.stone ? SURF.slab : SURF.wood, 0.1); G.T([-hw, e, 0], [hw, e, 0], [0, top, 0], [0, 0, 1]);
    if (kind === 'forge') {   /* open: brick at its back, a hearth on it with its hood, the light of it up the walls */
      M.ink(INK.brick2, SURF.stone, 0.08); G.Q([-o, 0, -deep], [o, 0, -deep], [o, h, -deep], [-o, h, -deep], [0, 0, 1], 1, 1, 0.5, 0.5); for (const q of E2) G.Q([q * o, 0, 0], [q * o, 0, -deep], [q * o, h, -deep], [q * o, h, 0], [-q, 0, 0], 0.7, 0.8, 0.4, 0.6); M.ink(INK.cinder, SURF.slab, 0.05); G.Q([-o, 0.04, -deep], [o, 0.04, -deep], [o, 0.04, 0.3], [-o, 0.04, 0.3], [0, 1, 0]); M.ink(INK.board2, SURF.wood, 0.05); G.Q([-o, h, -deep], [o, h, -deep], [o, h, 0], [-o, h, 0], [0, -1, 0], 0.5, 0.5, 0.7, 0.7);
      M.ink(0x3a1a0c, SURF.window, 0.03); G.Q([-1.5, 0.9, -deep + 0.05], [1.5, 0.9, -deep + 0.05], [1.5, 3, -deep + 0.05], [-1.5, 3, -deep + 0.05], [0, 0, 1], 1, 1, 0.4, 0.4); M.ink(INK.brick, SURF.stone, 0.1); G.B(-1.3, 1.3, 0, 0.9, -deep, -deep + 1.3, 0.8); M.ink(INK.ember, SURF.ember, 0); G.B(-0.95, 0.95, 0.9, 0.98, -deep + 0.2, -deep + 1.05, 1, 2); if (fine) { M.ink(0x2a1710, SURF.plaster, 0.1); for (const [u, v, q] of [[-0.7, 0.4, 0.24], [-0.25, 0.85, 0.22], [0.2, 0.36, 0.18], [0.5, 0.86, 0.26], [0.78, 0.4, 0.18]]) G.B(u - q, u + q, 0.9, 0.95 + q * 0.6, -deep + v - q * 0.8, -deep + v + q * 0.8); }
      if (fine) { M.ink(INK.iron2, SURF.plain, 0.05); G.Q([-1.5, 2.5, -deep + 1.5], [1.5, 2.5, -deep + 1.5], [0.5, 4.1, -deep + 0.6], [-0.5, 4.1, -deep + 0.6], [0, 0.4, 1], 0.8, 0.8, 1, 1); for (const q of E2) G.Q([q * 1.5, 2.5, -deep], [q * 1.5, 2.5, -deep + 1.5], [q * 0.5, 4.1, -deep + 0.6], [q * 0.5, 4.1, -deep], [q, 0.4, 0]); G.B(-0.5, 0.5, 4.1, h, -deep, -deep + 0.6); }
      G.solid(-1.3, 1.3, 0, 0.95, -deep, -deep + 1.3); G.top('low', -1.3, 1.3, -deep, -deep + 1.3, 0.95);
      if (out) { const p = G.W(0, -deep + 1.4); out.glows.push({ x: p[0], y: F + 1.7, z: p[1], s: 9, k: 0.6 }); out.fires.push({ x: G.W(0, -deep + 0.6)[0], y: F + 1.05, z: G.W(0, -deep + 0.6)[1], r: 0.55, forge: true }); }
      if (fine) for (const q of E2) { const a = q * (o + 0.15), b = q * Math.min(hw - 0.2, o * 2 + 0.1); M.ink(INK.board3, SURF.wood, 0.12); G.B(Math.min(a, b), Math.max(a, b), 0.15, h - 0.1, 0.12, 0.26, 0.85); M.ink(INK.iron, SURF.plain, 0.02); for (const y of [0.8, h - 0.9]) G.B(Math.min(a, b), Math.max(a, b), y, y + 0.16, 0.26, 0.3); beam(M, [a, 0.9, 0.29], [b, h - 0.8, 0.29], 0.14, 0.05); }
    } else if (kind === 'doors') {
      M.ink(INK.board3, SURF.wood, 0.12); G.Q([-o, 0, 0.06], [o, 0, 0.06], [o, h, 0.06], [-o, h, 0.06], [0, 0, 1], 0.75, 0.75, 1, 1); if (fine) { M.ink(INK.iron, SURF.plain, 0.02); G.B(-0.05, 0.05, 0, h, 0.06, 0.13); for (const y of [0.7, h / 2, h - 0.9]) G.B(-o + 0.1, o - 0.1, y, y + 0.18, 0.06, 0.12); for (const q of E2) beam(M, [q * 0.2, 0.9, 0.11], [q * (o - 0.2), h - 0.8, 0.11], 0.16, 0.06); }
    }
    if (o && fine) { M.ink(INK.timber, SURF.wood, 0.1); for (const q of E2) G.B(q * (o + 0.18) - 0.2, q * (o + 0.18) + 0.2, 0, h, -0.05, 0.18, 0.85); G.B(-hw + 0.1, hw - 0.1, h, h + 0.45, -0.05, 0.24); M.ink(INK.iron, SURF.plain, 0.02); G.B(-Math.min(hw - 0.2, o * 2), Math.min(hw - 0.2, o * 2), h + 0.1, h + 0.2, 0.24, 0.36); }
    if (fine) {   /* the frame in the gable, its vent, and the hoist's beam over the doors */
      M.ink(INK.timber, SURF.wood, 0.1); G.B(-hw, hw, e - 0.2, e + 0.15, -0.05, 0.16); for (const q of E2) { beam(M, [q * (hw + 0.5), g(hw + 0.5) - 0.12, 0.62], [0, top - 0.12, 0.62], 0.16, 0.42); beam(M, [q * hw * 0.55, e, 0.08], [q * 0.4, g(1.6), 0.08], 0.16, 0.28); G.B(q * (hw - 0.22) - 0.22, q * (hw - 0.22) + 0.22, 1.3, e, -0.05, 0.16, 0.85, 3); }
      const v = Math.min(1.6, hw * 0.3), y0 = e + 0.6, y1 = Math.min(g(v) - 0.3, e + 2.6); M.ink(INK.glow, SURF.window, 0.03); G.Q([-v, y0, 0.04], [v, y0, 0.04], [v, y1, 0.04], [-v, y1, 0.04], [0, 0, 1]); M.ink(INK.board2, SURF.wood, 0.1); for (let y = y0 + 0.1; y < y1; y += 0.42) G.Q([-v, y, 0.22], [v, y, 0.22], [v, y + 0.26, 0.05], [-v, y + 0.26, 0.05], [0, 0.4, 1], 0.75, 0.75, 1, 1);
      if (o) { M.ink(INK.timber, SURF.wood, 0.08); G.B(-0.16, 0.16, top - 1.5, top - 1.1, -0.2, 2.3); M.ink(INK.iron, SURF.plain, 0.02); G.B(-0.13, 0.13, top - 1.85, top - 1.5, 1.8, 2.06); G.B(-0.03, 0.03, h - 0.6, top - 1.8, 1.9, 1.96, 1, 3); G.B(-0.16, 0.16, h - 0.75, h - 0.6, 1.86, 2); }
    } else { M.ink(INK.glow, SURF.window, 0.03); G.Q([-1.2, e + 0.5, 0.05], [1.2, e + 0.5, 0.05], [1.2, e + 1.7, 0.05], [-1.2, e + 1.7, 0.05], [0, 0, 1]); }
    if (kind === 'forge') { for (const q of E2) G.solid(Math.min(q * o, q * hw), Math.max(q * o, q * hw), D, e, -deep, 0.1); G.solid(-o, o, h, e, -deep, 0.1); G.solid(-o, o, D, 0.02, -deep, 0.1); G.top('low', -o, o, -deep, 0.3, 0.04); }
    K.on();
  }
  K.solid(x0, x1, D, e, -hw, hw);
  /* ---- the roof: bays of slate and of rusted sheet, ribs of iron between ---- */
  { const n = fine ? Math.round(S.L / 2.3) : Math.round(S.L / 9), ov = 0.8, a0 = -hl - 0.65, w = (S.L + 1.3) / n, yl = e - ov * S.r / hw, th = 0.2;
    for (let i = 0; i < n; i++) for (const s of E2) { const a = a0 + w * i, b = a + w, u = R(); M.ink(u < (S.rust || 0.2) ? INK.sheet : u < 0.6 ? INK.slate : INK.slate2, SURF.wood, 0.16); const ze = s * (hw + ov); Q([a, yl, ze], [b, yl, ze], [b, top, 0], [a, top, 0], [0, 1, s], 0.82, 0.82, 1, 1);
      if (fine) { M.ink(INK.timber, SURF.wood, 0.1); Q([a, yl - th, ze], [b, yl - th, ze], [b, yl, ze], [a, yl, ze], [0, 0, s], 0.7, 0.7, 0.9, 0.9); Q([a, yl - th, ze], [b, yl - th, ze], [b, e - th, s * (hw - 0.1)], [a, e - th, s * (hw - 0.1)], [0, -1, 0], 0.5, 0.5, 0.5, 0.5); if (i) { M.ink(INK.iron2, SURF.plain, 0.05); beam(M, [a, yl + 0.03, ze], [a, top + 0.03, 0], 0.12, 0.1, { skip: 2 }); } } }
    M.ink(INK.iron2, SURF.plain, 0.04); if (fine) B(a0, a0 + w * n, top - 0.12, top + 0.1, -0.22, 0.22);
    pitched(K, a0, a0 + w * n, 0, hw, e, S.r, ov); }
  if (S.lan !== false) { const lw = Math.min(1.5, hw * 0.2), y = top - S.r * lw / hw; lantern(K, -hl + 2.6, hl - 2.6, 0, lw, y + 0.4, top + 1.7, fine); }
  for (const [x, z, h] of S.stacks || []) { const s = stackUp(K, x, z, e - 0.5, top + h, 0.8, fine); if (out) out.smokes.push({ ...s, k: 0.3, tall: 26, wide: 2.2, dark: 0.55 }); }
  M.at(0, 0, 0, 0);
}

/* a plank bridge from one roof to another: planks on two stringers, a post and a rope rail each side */
export function bridge(M, zone, tops, a, b, wide = 1.7) {
  M.at(0, 0, 0, 0); const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, yaw = Math.atan2(-dz, dx), hw = wide / 2, R = rng('ironhaven:hammers:bridge:' + a[0].toFixed(0) + ':' + a[2].toFixed(0));
  const at = (t, s, dy) => [a[0] + dx * t + nx * s, a[1] + (b[1] - a[1]) * t + dy, a[2] + dz * t + nz * s];
  M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-hw * 0.7, hw * 0.7]) beam(M, at(0, s, -0.08), at(1, s, -0.08), 0.2, 0.3, { top: true });
  const n = Math.max(3, Math.round(L / 0.42)), w = L / n; for (let i = 0; i < n; i++) { const t0 = (i + 0.06) / n, t1 = (i + 0.94) / n, o = R.range(-0.09, 0.09); M.ink(R() < 0.3 ? INK.board3 : INK.plank, SURF.wood, 0.25); beam(M, at(t0, o, 0), at(t1, o, 0), wide, 0.08, { top: true }); } void w;
  const m = Math.max(1, Math.round(L / 3)); for (const s of [-hw, hw]) { M.ink(INK.timber, SURF.wood, 0.1); for (let i = 0; i <= m; i++) beam(M, at(i / m, s, -0.2), at(i / m, s, 1.05), 0.11, 0.11, { yaw }); for (let i = 0; i < m; i++) { M.ink(0x8a7a5c, SURF.cloth, 0.05); const p = at(i / m, s, 1), q = at((i + 1) / m, s, 1), c = at((i + 0.5) / m, s, 0.8); rod(M, p, c, 0.035); rod(M, c, q, 0.035); } }
  if (tops) { const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, my = (a[1] + b[1]) / 2, k = (b[1] - a[1]) / L; tops.put('high', mx, mz, L / 2 + 0.15, hw + 0.05, yaw, (lx) => my + k * Math.max(-L / 2, Math.min(L / 2, lx))); }
}

/* ---------------- the ore trestle inside the wall ----------------
   A straight of it as the one outside is: from `a` to `b` ([x, y, z], the deck's top), with a leg at each of `legs`
   (a share of the way). Legs reach the land with their tiers on the levels the outside's stand on */
const WIDE = 4.4, TIER = 10;
export function straight(M, F, zone, tops, a, b, legs, opt = {}) {
  M.at(0, 0, 0, 0); F.at(0, 0, 0, 0); const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), d = [dx / L, dz / L], nx = -d[1], nz = d[0], yaw = Math.atan2(-d[1], d[0]), hw = WIDE / 2, off = (p, s, dy = 0) => [p[0] + nx * s, p[1] + dy, p[2] + nz * s], mix = (t) => [a[0] + dx * t, a[1] + (b[1] - a[1]) * t, a[2] + dz * t];
  M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-1.5, 1.5]) beam(M, off(a, s, -0.12), off(b, s, -0.12), 0.45, 0.62, { top: true });
  const seg = Math.max(1, Math.round(L / 7)); for (let i = 0; i < seg; i++) { M.ink(INK.plank, SURF.wood, 0.14); beam(M, mix(i / seg), mix((i + 1) / seg), WIDE, 0.12, { top: true, lo: 1 }); }
  M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-hw + 0.13, hw - 0.13]) beam(M, off(a, s, 0.2), off(b, s, 0.2), 0.24, 0.2, { top: true, skip: 2 });
  M.ink(0x5c3828, SURF.plain, 0.1); for (const s of [-0.6, 0.6]) beam(M, off(a, s, 0.13), off(b, s, 0.13), 0.09, 0.09, { top: true, skip: 2 });
  M.ink(INK.board, SURF.wood, 0.15); const n = Math.max(2, Math.round(L / 2.1)); for (let i = 0; i < n; i++) { const p = mix((i + 0.5) / n); M.box(p[0], p[1] + 0.02, p[2], 0.11, 0.035, 0.95, yaw, 1, 2); }
  F.ink(INK.plank, SURF.wood, 0.1); beam(F, a, b, WIDE, 0.75, { top: true, lo: 0.8 });
  /* stood on (and solid under: its thickness, so a jump from below meets it) */
  const m = mix(0.5), k = (b[1] - a[1]) / L; tops.put('way', m[0], m[2], L / 2 + 0.05, hw, yaw, (lx) => m[1] + k * Math.max(-L / 2, Math.min(L / 2, lx)));
  const st = Math.ceil(L / 4); for (let i = 0; i < st; i++) { const p = mix(i / st), q = mix((i + 1) / st); zone.wall(p[0], p[2], q[0], q[2], WIDE * 0.9, Math.min(p[1], q[1]) - 0.75, Math.min(p[1], q[1]) - 0.05); }
  const made = legs.map((t) => { const p = mix(t); return leg(M, F, zone, p[0], p[2], d, p[1], opt.a0 || 2.0); });
  for (let i = 1; i < made.length; i++) ties(M, zone, made[i - 1], made[i], i === 1 && opt.clear ? opt.clear : -1e9);
  return made;
}
/* one leg: tiers of two posts, each wider than the one over it, a cap on each level, iron crossed between */
export function leg(M, F, zone, x, z, d, deckY, a0 = 2.0) {
  const nx = -d[1], nz = d[0], yaw = Math.atan2(-d[1], d[0]), caps = []; let y = deckY - 0.75, k = 0, next = Math.floor((y - 2.5) / TIER) * TIER, aL = a0, gL = [0, 0]; const y00 = y;
  for (;;) {
    const a = a0 + 1.1 * k, P = E2.map((s) => [x + nx * a * s, z + nz * a * s]), g = P.map((p) => heightAt(p[0], p[1])), last = next <= Math.max(g[0], g[1]) + 2.5, w = k < 2 ? 0.5 : 0.62, y1 = y - 0.5, lo = P.map((p, i) => (last ? g[i] - 0.8 : next));
    M.ink(INK.timber, SURF.wood, 0.12); beam(M, [x - nx * (a + 0.5), y - 0.25, z - nz * (a + 0.5)], [x + nx * (a + 0.5), y - 0.25, z + nz * (a + 0.5)], 0.5, 0.5); zone.wall(x - nx * (a + 0.5), z - nz * (a + 0.5), x + nx * (a + 0.5), z + nz * (a + 0.5), 0.5, y - 0.5, y); caps.push({ y, a });
    P.forEach((p, i) => { if (lo[i] >= y1 - 0.3) return; M.ink(INK.timber, SURF.wood, 0.12).box(p[0], (lo[i] + y1) / 2, p[1], w / 2, (y1 - lo[i]) / 2, w / 2, yaw, 0.8, 3); zone.circle(p[0], p[1], w * 0.6, lo[i], y1); if (last) { M.ink(0x5b5754, SURF.stone, 0.1).box(p[0], g[i] + 0.1, p[1], 0.6, 0.55, 0.6, yaw, 0.8, 2); zone.circle(p[0], p[1], 0.7, g[i] - 2, g[i] + 0.65); } });
    const bot = Math.max(lo[0], lo[1]) + 0.4; if (y1 - bot > 3) { M.ink(INK.iron, SURF.plain, 0.05); rod(M, [P[0][0], y1 - 0.2, P[0][1]], [P[1][0], bot, P[1][1]], 0.07); rod(M, [P[1][0], y1 - 0.2, P[1][1]], [P[0][0], bot, P[0][1]], 0.07); }
    aL = a; gL = lo; if (last) break; y = next; next -= TIER; k++;
  }
  F.ink(INK.timber, SURF.wood, 0.1); for (const s of E2) beam(F, [x + nx * a0 * s, y00, z + nz * a0 * s], [x + nx * aL * s, gL[s < 0 ? 0 : 1], z + nz * aL * s], 0.7, 0.7, { skip: 3 });
  return { x, z, nx, nz, caps };
}
/* `low`: nothing tied under this height (the city wall's walk goes between the first two legs) */
function ties(M, zone, A, B, low) {
  for (const ca of A.caps.slice(1)) { const cb = B.caps.find((c) => c.y === ca.y && c !== B.caps[0]); if (!cb || ca.y < low) continue;
    for (const s of E2) { const p = [A.x + A.nx * ca.a * s, A.z + A.nz * ca.a * s], q = [B.x + B.nx * cb.a * s, B.z + B.nz * cb.a * s]; M.ink(INK.timber, SURF.wood, 0.12); beam(M, [p[0], ca.y - 0.25, p[1]], [q[0], ca.y - 0.25, q[1]], 0.4, 0.5); zone.wall(p[0], p[1], q[0], q[1], 0.4, ca.y - 0.5, ca.y); } }
}
/* a level floor of planks on a frame, [x0, x1, z0, z1] turned by `yaw` about (x, z) */
export function platform(M, F, zone, tops, x, y, z, hx, hz, yaw = 0) {
  M.at(0, 0, 0, 0); F.at(0, 0, 0, 0); const n = Math.round(hx / 0.6), c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < n; i++) { const u = -hx + 2 * hx * (i + 0.5) / n; M.ink(INK.plank, SURF.wood, 0.2).box(x + u * c, y - 0.06, z - u * s, hx / n - 0.02, 0.06, hz, yaw, 1); }
  M.ink(INK.timber, SURF.wood, 0.1).box(x, y - 0.45, z, hx - 0.2, 0.3, hz - 0.2, yaw, 0.8); F.ink(INK.plank, SURF.wood, 0.1).box(x, y - 0.4, z, hx, 0.4, hz, yaw, 0.8);
  tops.put('way', x, z, hx, hz, yaw, y); zone.box(x, z, hx, hz, yaw, y - 0.75, y - 0.05);
}
/* an ore tub on its rails */
export function tub(M, zone, x, y, z, yaw) {
  M.at(0, 0, 0, 0); M.ink(INK.board, SURF.wood, 0.12).box(x, y + 0.62, z, 0.85, 0.42, 0.6, yaw, 0.8); M.ink(INK.iron, SURF.plain, 0.05).box(x, y + 0.14, z, 0.7, 0.14, 0.45, yaw, 1); M.box(x, y + 1.0, z, 0.88, 0.05, 0.63, yaw, 1, 2); M.ink(INK.ore, SURF.plaster, 0.2).drum(x, y + 1.0, z, 0.5, 0.15, 0.28, 6, true, 0.9);
  zone.box(x, z, 0.85, 0.6, yaw, y - 0.1, y + 1.05);
}
