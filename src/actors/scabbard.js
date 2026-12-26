/* global THREE */
// What a weapon is carried in (Session 3688). A blade hung bare at the belt and lay on the back by nothing. Now a one-handed
// blade has a scabbard, a two-hander a hanger across the back (a strap, a throat it lies in and a pocket for its point), an
// axe, a mace or a wand an open loop at the belt, and whoever carries a bow a quiver at the right hip with arrows in it.
//   A carrier is one mesh, hung on the bone the weapon rides on (actors/anim.js, `_carry`), and it lies in the weapon's own
// frame: along -Z from the grip at its origin, the flat of the blade to X (gear.js). So a sheathed blade is in its scabbard
// whatever either does, and the scabbard stays, and sways (actors/hang.js), while the weapon is out. It is cut to the weapon:
// the blade's own shape is measured a step at a time from its point up, and no step is narrower than what must pass it.
//   The look alone: nothing here is read by a blow, a reach or a draw. The dead carry theirs in the hand.
import { lambert, RIM } from '../render/shared.js';
import { sat } from '../core/util.js';

/* leather, its metal and a finer line, by the weapon's kind; anything not named has plain hide and iron. First guesses */
const PLAIN = [0x3f2a1a, 0x6d727a, 0x2a1c12];
const IRONS = [0x46301e, 0x868b93, 0x2a1c12], STEELS = [0x5a2a1e, 0xb8c0ca, 0xb8923e], ROGUES = [0x4a3a28, 0x4c4a48, 0x6a5236], CROWNS = [0x4c1512, 0x98a2ae, 0xb8923c];
const DRESS = {
  rusty: [0x453a30, 0x5a4030, 0x34281e], rustsword: [0x453a30, 0x5a4030, 0x34281e], oldbow: [0x5c5040, 0x5a4e40, 0x3c3226], wornbow: [0x5c5040, 0x5a4e40, 0x3c3226],
  sword: IRONS, ironsword: IRONS, dagger: IRONS, greatsword: IRONS, ironaxe: IRONS, ironwand: IRONS, yewbow: [0x5a3420, 0x868b93, 0x3a2016], huntbow: [0x5a3e24, 0x6d727a, 0x35231a], bow: [0x5a3e24, 0x6d727a, 0x35231a],
  steelsword: STEELS, steeldagger: STEELS, steelgreat: STEELS, steelaxe: STEELS, steelmace: STEELS, steelwand: STEELS, warbow: [0x3a2016, 0xb8c0ca, 0x1e130d],
  longsword: [0x1e1a1a, 0x8a6a30, 0x8a6a30], duelblade: [0x1c1a1e, 0x26282e, 0xc09a48], crownsword: CROWNS, crownlong: CROWNS,
  takensword: [0x3c2420, 0x6a6a68, 0x4a3a28], roguesword: ROGUES, roguefalchion: ROGUES, rogueknife: ROGUES, rogueaxe: ROGUES, roguewedge: ROGUES, roguebow: [0x3a2c20, 0x4c4a48, 0x6a5236], chiefaxe: [0x3a2418, 0x4a4e55, 0xc09a3c], greataxe: [0x3a2418, 0x4a4e55, 0xc09a3c],
};
/* metres from the eye past which none is drawn; the arrows a quiver shows at the most, and how many where nobody counts them */
export const CASE = { far: 30, arrows: 6, some: 5 };
const EDGE = /^(rusty|rustsword|longsword|duelblade|crownlong|dagger|steeldagger|rogueknife|roguefalchion|greatsword|steelgreat|[a-z]*sword)$/, LOOP = /^(axe|mace|hammer|[a-z]*(axe|wedge|mace))$/;
/* what a held thing is carried in: 'scabbard', 'hanger', 'back' (a two-hander with no blade), 'loop', 'quiver', or nothing */
export function carriedIn(item) {
  const u = item && item.userData; if (!u || !u.kind) return null;
  if (u.bow) return 'quiver'; if (u.wand) return 'loop'; if (u.staff) return null;
  if (EDGE.test(u.kind)) return u.great ? 'hanger' : 'scabbard';
  return LOOP.test(u.kind) ? (u.great ? 'back' : 'loop') : null;
}

const _c = new THREE.Color(), HOLE = 0x0d0906;
class Cut {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, hex) { this.pos.push(...a, ...b, ...c); _c.set(hex); for (let i = 0; i < 3; i++) this.col.push(_c.r, _c.g, _c.b); }
  /* a box between two corners */
  box(x0, x1, y0, y1, z0, z1, hex) {
    const P = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { this.tri(P(a), P(b), P(c), hex); this.tri(P(a), P(c), P(d), hex); }
  }
  /* a sleeve down -Z through stations [z, up, down, half its thickness]: six-sided, flat on both faces. `top`, `foot`: what shuts it */
  sleeve(R, hex, top, foot) {
    const sec = ([z, u, d, t]) => [[0, u, z], [t, u * 0.62, z], [t, d * 0.62, z], [0, d, z], [-t, d * 0.62, z], [-t, u * 0.62, z]], n = 6;
    for (let j = 1; j < R.length; j++) { const A = sec(R[j - 1]), B = sec(R[j]); for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.tri(A[i], A[k], B[i], hex); this.tri(A[k], B[k], B[i], hex); } }
    const T = sec(R[0]), F = sec(R[R.length - 1]);
    for (let i = 1; i < n - 1; i++) { if (top !== undefined) this.tri(T[0], T[i + 1], T[i], top); if (foot !== undefined) this.tri(F[0], F[i], F[i + 1], foot); }
  }
  /* three sides of a square round a haft, open to the outside (`s`: which way out is along X), so a head can leave by it */
  hook(z0, z1, u, d, t, s, hex) { const w = 0.007, i = -s; this.box(Math.min(i * t, i * (t + w)), Math.max(i * t, i * (t + w)), d - w, u + w, z1, z0, hex); for (const [a, b] of [[u, u + w], [d - w, d]]) this.box(-t - 0.002, t + 0.002, a, b, z1, z0, hex); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}

/* how far a weapon reaches up, down and to the side of its own line between two heights: every edge of every triangle, cut there */
function reach(g, za, zb) {
  const p = g.attributes.position, o = [0, 0, 0], V = (i) => [p.getX(i), p.getY(i), p.getZ(i)], take = (v) => { o[0] = Math.max(o[0], v[1]); o[1] = Math.min(o[1], v[1]); o[2] = Math.max(o[2], Math.abs(v[0])); };
  for (let i = 0; i < p.count; i += 3) for (let j = 0; j < 3; j++) {
    const a = V(i + j), b = V(i + (j + 1) % 3); if (a[2] <= za && a[2] >= zb) take(a);
    for (const z of [za, zb]) if ((a[2] - z) * (b[2] - z) < 0) { const k = (z - a[2]) / (b[2] - a[2]); take(a.map((v, n) => v + (b[n] - v) * k)); }
  }
  return o;
}
/* where a blade comes out of its hilt: under the last thing too thick or too broad to be blade */
function neck(g, len) { let z = -0.08; const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > -len * 0.4 && (Math.abs(p.getX(i)) > 0.0105 || Math.abs(p.getY(i)) > 0.05)) z = Math.min(z, p.getZ(i)); return z - 0.012; }

function blade(g, len, z0, wall, n) {
  const R = []; let u = 0.006, d = -0.006, t = 0.002; const foot = -len - 0.012;
  for (let i = n; i >= 0; i--) { const z = z0 + (foot - z0) * i / n, up = z0 + (foot - z0) * Math.max(0, i - 0.5) / n, q = reach(g, Math.min(z0, up), z); u = Math.max(u, q[0]); d = Math.min(d, q[1]); t = Math.max(t, q[2]); R.unshift([z, u + wall, d - wall, t + wall]); }
  return R;
}
const wide = (r, k) => [r[0], r[1] + k, r[2] - k, r[3] + k];
/* a station of a sleeve at any height between its own */
const at = (R, z) => { let i = 1; while (i < R.length - 1 && R[i][0] > z) i++; const A = R[i - 1], B = R[i], k = sat((A[0] - z) / (A[0] - B[0])); return A.map((v, n) => (n ? v + (B[n] - v) * k : z)); };
const band = (M, R, z0, z1, k, hex) => M.sleeve([wide(at(R, z0), k), wide(at(R, z1), k)], hex, hex, hex);
/* the tongue it hangs from the belt by, on the side of the leg */
const tongue = (M, z0, z1, x, hex, stud) => { M.box(x, x + 0.006, -0.017, 0.017, z1, z0, hex); M.box(x - 0.002, x + 0.012, -0.021, 0.021, z0 - 0.012, z0 + 0.012, hex); M.box(x - 0.004, x + 0.001, -0.007, 0.007, z0 - 0.007, z0 + 0.007, stud); };

function make(kind, how, g, len, n) {
  const M = new Cut(), [hide, metal, line] = DRESS[kind] || PLAIN;
  if (how === 'scabbard') {
    const z0 = neck(g, len), R = blade(g, len, z0, 0.0045, len > 0.6 ? 5 : 3), foot = R[R.length - 1][0], L = z0 - foot;
    M.sleeve(R, hide, HOLE, metal);
    /* the mouth, two bands it hangs by, and the shoe on its point */
    band(M, R, z0 + 0.002, z0 - 0.034, 0.0025, metal); M.sleeve([wide(at(R, z0 + 0.0025), -0.002), wide(at(R, z0 + 0.0025), -0.002)], HOLE, HOLE);
    band(M, R, z0 - 0.05, z0 - 0.056, 0.002, line); if (len > 0.6) band(M, R, z0 - L * 0.32, z0 - L * 0.32 - 0.016, 0.003, line);
    const s = Math.min(0.11, L * 0.2); M.sleeve([wide(at(R, foot + s), 0.002), wide(at(R, foot + s * 0.4), 0.0025), wide(at(R, foot), 0.0015), [foot - 0.012, 0.005, -0.005, 0.005]], metal, metal, metal);
    tongue(M, -0.012, z0 - 0.09, R[0][3] + 0.003, hide, metal);
  } else if (how === 'hanger' || how === 'back') {
    /* out from the back is +X: the strap is under the weapon, and the throat is open away from the back */
    const edged = how === 'hanger', z0 = edged ? neck(g, len) - 0.03 : -0.16, end = edged ? -len - 0.01 : -len * 0.66, q = reach(g, z0, z0 - 0.06), x = -Math.max(0.012, q[2]) - 0.007;
    M.box(x - 0.007, x, -0.024, 0.024, end + 0.02, z0 + 0.05, hide); for (const y of [-0.021, 0.017]) M.box(x, x + 0.0015, y, y + 0.004, end + 0.1, z0 + 0.04, line);
    M.hook(z0, z0 - 0.055, q[0] + 0.004, q[1] - 0.004, -x, 1, hide); M.hook(z0 - 0.02, z0 - 0.034, q[0] + 0.0055, q[1] - 0.0055, -x + 0.001, 1, metal);
    if (edged) {
      const R = blade(g, len, -len * 0.79, 0.005, 3), foot = R[R.length - 1][0];
      M.sleeve(R, hide, HOLE, metal); band(M, R, R[0][0] + 0.002, R[0][0] - 0.03, 0.0025, metal); M.sleeve([wide(at(R, R[0][0] + 0.0025), -0.002), wide(at(R, R[0][0] + 0.0025), -0.002)], HOLE, HOLE);
      M.sleeve([wide(at(R, foot + 0.11), 0.002), wide(at(R, foot + 0.04), 0.0025), wide(at(R, foot), 0.0015), [foot - 0.014, 0.005, -0.005, 0.005]], metal, metal, metal);
    } else { const b = reach(g, end + 0.09, end + 0.04); M.hook(end + 0.09, end + 0.04, b[0] + 0.004, b[1] - 0.004, -x, 1, hide); }
  } else if (how === 'loop') {
    /* (its open side is away from the leg) */
    const z0 = -0.085, q = reach(g, z0, z0 - 0.045), t = q[2] + 0.004;
    M.hook(z0, z0 - 0.045, q[0] + 0.004, q[1] - 0.004, t, -1, hide); M.hook(z0 - 0.016, z0 - 0.028, q[0] + 0.0055, q[1] - 0.0055, t + 0.001, -1, metal);
    for (const y of [q[0] + 0.004, q[1] - 0.011]) M.box(-t, t * 0.4, y, y + 0.007, z0 - 0.002, 0.02, hide);   /* two thongs to the belt, either side of the haft */
    tongue(M, 0.0, z0 - 0.075, t + 0.006, hide, metal);
  } else if (how === 'quiver') {
    const r = 0.043, foot = -0.5, ring = (z, k) => [z, r * 1.25 * k, -r * 1.25 * k, r * 0.86 * k];
    M.sleeve([ring(0.02, 1.06), ring(-0.2, 0.98), ring(foot, 0.76)], hide, HOLE, metal); M.sleeve([ring(0.026, 1.14), ring(-0.012, 1.13)], line, HOLE, line);
    M.sleeve([ring(-0.2, 1.05), ring(-0.222, 1.04)], line, line, line); M.sleeve([ring(foot + 0.05, 0.86), ring(foot - 0.004, 0.82)], metal, metal, metal);
    tongue(M, 0.01, -0.21, -r * 0.86 - 0.012, line, metal);
    /* the arrows: what stands out of it, each a little its own way. The colours are rig.js's (`ARROW`) */
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 0.5, k = i ? 0.55 : 0, x = Math.cos(a) * r * 0.62 * k, y = Math.sin(a) * r * k, h = 0.215 + 0.02 * Math.sin(i * 5.1), ox = x * 1.5, oy = y * 1.5;
      const S = (z, dx, dy) => { const u = z / 0.22; return [x + (ox - x) * u + dx, y + (oy - y) * u + dy, z]; }, w = 0.0055;
      const D = [[w, 0], [-w / 2, w * 0.87], [-w / 2, -w * 0.87]]; for (let j = 0; j < 3; j++) { const p = D[j], q = D[(j + 1) % 3], A = S(0, ...p), B = S(0, ...q), C = S(h, ...q), E = S(h, ...p); M.tri(A, B, C, 0x4a3422); M.tri(A, C, E, 0x4a3422); }
      /* three vanes, seen from both sides */
      for (let j = 0; j < 3; j++) { const b = a + j * 2.094, c = Math.cos(b) * 0.021, s = Math.sin(b) * 0.021, A = S(h - 0.115, 0, 0), B = S(h - 0.1, c, s), C = S(h - 0.022, c, s), E = S(h - 0.012, 0, 0); M.tri(A, B, C, 0x8a2620); M.tri(A, C, E, 0x8a2620); M.tri(A, C, B, 0x8a2620); M.tri(A, E, C, 0x8a2620); }
      M.box(x * 1.48 - 0.007, x * 1.48 + 0.007, y * 1.48 - 0.007, y * 1.48 + 0.007, h - 0.004, h + 0.008, 0x191715);
    }
  }
  return M.done();
}

const made = new Map(); let mat = null;
const cut = (kind, how, g, len, n) => { const k = how === 'quiver' ? kind + ':' + n : kind + ':' + how; let c = made.get(k); if (!c) made.set(k, c = make(kind, how, g, len, n)); return c; };
/* the carrier for a held thing, or nothing */
export function carrierFor(item) {
  const how = carriedIn(item); if (!how) return null; const u = item.userData, n = how === 'quiver' ? CASE.some : 0;
  if (!mat) mat = lambert({ vertexColors: true }, { key: 'scabbard', fpars: '#define RIM_K 0.12', flight: RIM });
  const m = new THREE.Mesh(cut(u.kind, how, item.geometry, u.len || 0.8, n), mat); m.castShadow = true;
  m.userData = { carrier: how, of: u.kind, great: !!u.great, side: how === 'quiver' ? 1 : -1, len: how === 'quiver' ? 0.5 : u.len || 0.8, n, mouth: how === 'scabbard' ? neck(item.geometry, u.len || 0.8) : 0 };
  return m;
}
/* as many arrows in a quiver as there are to show */
export function fill(m, count) { const u = m.userData, n = Math.max(0, Math.min(CASE.arrows, count | 0)); if (u.n !== n) { u.n = n; m.geometry = cut(u.of, 'quiver', null, 0, n); } }
