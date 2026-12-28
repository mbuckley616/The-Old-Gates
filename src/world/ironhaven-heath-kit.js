/* global THREE */
/* What the heath's places are drawn and made solid with (Session 3571): the outside pieces' own tools
   (ironhaven-outside-kit.js) and four of this piece's. Only `ironhaven-heath*.js` reads this. The region's own frame,
   metres, north -z */
import { drain } from '../core/util.js';
import { SURF } from './kit.js';
import { heightAt } from './land.js';
import { ring, mass, floorIn, grow } from './ironhaven-outside-kit.js';

/* a place's own frame: `W(u, w)` is where a point `u` to its right and `w` behind its front stands. A place's front
   looks down its own -z, as a chest's and a body's does */
export function frame(x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), W = (u, w) => [x + u * c + w * s, z - u * s + w * c]; W.yaw = yaw; W.back = (px, pz) => { const dx = px - x, dz = pz - z; return [dx * c - dz * s, dx * s + dz * c]; }; return W; }

export const RED = [0x9a7058, 0x8b644f, 0xa67c62, 0x80594a], GREY = [0x807b70, 0x8b8578, 0x747065, 0x6a665d];   /* the country's iron rock, and field stone */
const RGB = (h, k = 1) => new THREE.Color(h).multiplyScalar(k).toArray();
/* A broken rock (rebuilt in Session 3571 on the reader's note that the first ones read as stacked crates): an outline
   longer one way than the other and turned any way, narrowing and leaning as it rises, every corner at a height of its
   own, each face broken across into two, and a top that is one tilted plane. It is solid to what is drawn, course by
   course, and its top is stood on at the tilt it has. `r` is its half length, `h` how far it stands over `y0`; it goes
   on down under the ground, so that it sits in the land and not on it. `lean`: how far its head stands off its foot; `foot`: how
   far it goes down, where something is hollow under it */
export function lump(M, zone, R, x, z, r, y0, h, o = {}) {
  const tone = R.pick(o.ink || RED), turn = R.range(0, 6.283), c = Math.cos(turn), s = Math.sin(turn), la = R.range(0, 6.283), lean = (o.lean === undefined ? R.range(0.05, 0.22) : o.lean) * Math.min(h, r * 1.6);
  const out = ring(R, 0, 0, r * R.range(0.95, 1.12), r * R.range(0.6, 0.86), o.n || 7, 0.17).map(([a, b]) => [a * c - b * s, a * s + b * c]);
  const levels = h > 2.2 ? [0, R.range(0.26, 0.36), R.range(0.55, 0.68), R.range(0.82, 0.9), 1] : [0, R.range(0.38, 0.55), R.range(0.78, 0.88), 1], tx = R.range(-0.3, 0.3), tz = R.range(-0.3, 0.3), head = R.range(0.56, 0.74), up = (dx, dz) => y0 + h + Math.max(-h * 0.35, Math.min(h * 0.2, dx * tx + dz * tz));
  const put = (t, i) => { const last = i === levels.length - 1, k = last ? head : 1.06 - 0.26 * t * t, ox = Math.cos(la) * lean * t, oz = Math.sin(la) * lean * t;
    return out.map(([a, b]) => { const q = k * (last || !i ? 1 : R.range(0.93, 1.06)), px = a * q + ox, pz = b * q + oz; return [x + px, last ? up(px, pz) : i ? Math.min(y0 + h * (t + R.range(-0.08, 0.08)), up(px, pz) - h * 0.03) : y0 - (o.foot === undefined ? 0.9 : o.foot), z + pz]; }); };
  const L = levels.map(put), n = out.length, mean = (i) => L[i].map((q, j) => [(q[0] + L[i + 1][j][0]) / 2, (q[2] + L[i + 1][j][2]) / 2]);
  for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) {
    const A = L[i][j], B = L[i][(j + 1) % n], C = L[i + 1][(j + 1) % n], D = L[i + 1][j], ka = i ? 0.9 : 0.62, kb = i ? 1 : 0.9; M.ink(tone, SURF.plaster, 0.2);
    if (R.chance(0.5)) M.tri(B, A, D, ka, ka, kb).tri(B, D, C, ka, kb, kb); else M.tri(B, A, C, ka, ka, kb).tri(A, D, C, ka, kb, kb);
  }
  const T = L[L.length - 1], mid = [x + Math.cos(la) * lean, 0, z + Math.sin(la) * lean]; mid[1] = up(mid[0] - x, mid[2] - z) + Math.min(0.12, h * 0.05);
  for (let j = 0; j < n; j++) M.ink(tone, SURF.plaster, 0.08).tri(mid, T[(j + 1) % n], T[j], 1.06, 1.03, 1.03);
  if (zone && o.solid !== false) {
    for (let i = 0; i < L.length - 1; i++) { const y1 = y0 + h * levels[i + 1]; if (i < L.length - 2) zone.prism(mean(i), i ? y0 + h * levels[i] - 0.05 : y0 - (o.foot === undefined ? 3 : o.foot), y1); else zone.prism(mean(i), y0 + h * levels[i] - 0.05, y0 + h * 0.97 - 0.4); }
    const f = floorIn(zone, grow(T.map((q) => [q[0], q[2]]), 0.12), 0); f.y = (lx, lz) => up(f.x + lx - x, f.z + lz - z); f.high = !!o.high;
  }
  return out;
}
/* stones the size of a fist to a stool, lying about where `at(i)` puts them ([x, y, z]), sunk in it, turned and tipped any
   way; too low to stop anybody */
export function stones(M, R, n, at, s0, s1, ink) {
  for (let i = 0; i < n; i++) {
    const p = at(i); if (!p) continue; const s = s0 + (s1 - s0) * R() * R(), a = R.range(0, 6.283), c = Math.cos(a), t = Math.sin(a), e = R.range(0.6, 1), hy = s * R.range(0.5, 0.8), b = R.range(-0.35, 0.35) * s;
    const V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => [u * s * R.range(0.75, 1.1), w * s * e * R.range(0.75, 1.1)]), P = (u, y, w) => [p[0] + u * c + w * t, p[1] + y, p[2] - u * t + w * c];
    const lo = V.map((q) => P(q[0], -s * 0.4, q[1])), hi = V.map((q, j) => P(q[0] * R.range(0.5, 0.75), hy * R.range(0.8, 1.1) + (j === 1 || j === 2 ? b : -b), q[1] * R.range(0.5, 0.75)));
    M.ink(R.pick(ink), SURF.plaster, 0.16); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; M.quad(lo[k], lo[j], hi[j], hi[k], 0.7, 0.7, 1, 1); } M.quad(hi[0], hi[3], hi[2], hi[1], 1.05, 1.05, 1.05, 1.05);
  }
}
/* a skin of ground over a stretch of a frame: `y(u, w)` its height, `col(u, w)` its colour, a step of `d`. Its corners are
   lit by the slope there, so that it is ground and not facets. Nothing is drawn where `keep` says no */
export const skin = (...a) => drain(skinSteps(...a));
export function* skinSteps(M, W, [u0, u1, w0, w1], d, y, col, keep = () => true) {
  const nu = Math.ceil((u1 - u0) / d), nw = Math.ceil((w1 - w0) / d), V = [], at = (i, j) => V[i * (nw + 1) + j];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { if (!j && i % 6 === 5) yield;
    const u = u0 + (u1 - u0) * i / nu, w = w0 + (w1 - w0) * j / nw, p = W(u, w), e = 0.25, a = y(u + e, w) - y(u - e, w), b = y(u, w + e) - y(u, w - e), q0 = W(0, 0), q = W(-a / (2 * e), -b / (2 * e)), l = Math.hypot(q[0] - q0[0], 1, q[1] - q0[1]);
    V.push({ u, w, p: [p[0], y(u, w), p[1]], n: [(q[0] - q0[0]) / l, 1 / l, (q[1] - q0[1]) / l], c: col(u, w) });
  }
  M.surf = SURF.plaster;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { if (!j && i % 6 === 5) yield;
    const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), e = at(i + 1, j); if (!keep((a.u + e.u) / 2, (a.w + b.w) / 2)) continue;
    const k = M.n.length; M.quadRGB(a.p, b.p, c.p, e.p, a.c, b.c, c.c, e.c); [a, b, c, a, c, e].forEach((v, m) => { for (let t = 0; t < 3; t++) M.n[k + m * 3 + t] = v.n[t]; });
  }
}
export { RGB };
/* a wall of field stones laid dry along `pts`, `h` high (a number, or the height by how far along), following the
   ground and broken where `gap(t)` says so: stones in courses, each stretch solid as high as it stands */
export function dryWall(M, zone, R, pts, h, o = {}) {
  const T = (o.thick || 0.55) / 2; let run = 0;
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, yaw = Math.atan2(-uz, ux), n = Math.max(1, Math.round(L / 0.95));
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) / n * L, x = a[0] + ux * c, z = a[1] + uz * c, t = run + c, hl = L / n / 2, full = (typeof h === 'function' ? h(t) : h) + R.range(-0.12, 0.1); if (full < 0.15) continue;
      const g = Math.min(heightAt(x - ux * hl, z - uz * hl), heightAt(x + ux * hl, z + uz * hl)), rows = Math.max(1, Math.round(full / 0.3)), rh = full / rows;
      for (let k = 0; k < rows; k++) { const two = (k + i) % 2 === 0, w = T * (1 - 0.16 * k / rows); M.ink(R.pick(o.ink || GREY), SURF.plaster, 0.2);
        if (two) M.box(x, g + (k + 0.5) * rh, z, hl + R.range(0.01, 0.06), rh * 0.52, w + R.range(-0.03, 0.05), yaw + R.range(-0.04, 0.04), k ? 0.8 : 0.62);
        else for (const e of [-1, 1]) { const m = c + e * hl * 0.5; M.box(a[0] + ux * m, g + (k + 0.5) * rh, a[1] + uz * m, hl * 0.5 + R.range(0, 0.04), rh * R.range(0.48, 0.55), w + R.range(-0.04, 0.05), yaw + R.range(-0.06, 0.06), k ? 0.8 : 0.62); } }
      M.ink(R.pick(o.ink || GREY), SURF.plaster, 0.2).box(x, g - 0.3, z, hl + 0.05, 0.32, T + 0.05, yaw, 0.5, 2);
      zone.box(x, z, hl + 0.02, T, yaw, g - 2, g + full); zone.floor(x, z, hl + 0.02, T, yaw, g + full, true);
    }
    run += L;
  }
}
/* a fire in a ring of stones, burning or long cold */
export function hearth(M, zone, x, z, lit) {
  const y = heightAt(x, z); M.ink(0x5a564e, SURF.stone);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; M.box(x + Math.cos(a) * 0.68, y + 0.09, z + Math.sin(a) * 0.68, 0.16, 0.13, 0.12, -a); }
  M.ink(lit ? 0x2a1a10 : 0x1d1b19, SURF.wood).log(x, y + 0.16, z, 0.07, 0.45, 6, 0.5).log(x, y + 0.2, z, 0.07, 0.45, 6, 2.1);
  if (lit) { M.ink(0xff8030, SURF.ember, 0).box(x, y + 0.1, z, 0.3, 0.06, 0.3, 0.4, 1); zone.circle(x, z, 0.6, y - 1, y + 0.5); return { x, y: y + 0.25, z, r: 1 }; }
  M.ink(0x2c2a28, SURF.plain, 0.2).drum(x, y - 0.05, z, 0.55, 0.4, 0.1, 9); return null;
}
