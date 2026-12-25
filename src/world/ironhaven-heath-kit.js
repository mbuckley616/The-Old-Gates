/* What the heath's places are drawn and made solid with (Session 3571): the outside pieces' own tools
   (ironhaven-outside-kit.js) and four of this piece's. Only `ironhaven-heath*.js` reads this. The region's own frame,
   metres, north -z */
import { SURF } from './kit.js';
import { heightAt } from './land.js';
import { ring, mass, floorIn, grow } from './ironhaven-outside-kit.js';

/* a place's own frame: `W(u, w)` is where a point `u` to its right and `w` behind its front stands. A place's front
   looks down its own -z, as a chest's and a body's does */
export function frame(x, z, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), W = (u, w) => [x + u * c + w * s, z - u * s + w * c]; W.yaw = yaw; W.back = (px, pz) => { const dx = px - x, dz = pz - z; return [dx * c - dz * s, dx * s + dz * c]; }; return W; }

export const RED = [0x9a7058, 0x8b644f, 0xa67c62, 0x80594a], GREY = [0x807b70, 0x8b8578, 0x747065, 0x6a665d];   /* the country's iron rock, and field stone */
/* a lump of rock, solid to its outline and stood on */
export function lump(M, zone, R, x, z, r, y0, h, o = {}) {
  /* two courses, the upper drawn in and set a little to one side, so that it is a broken rock and not a cut drum */
  const pts = ring(R, x, z, r * R.range(0.92, 1.1), r * R.range(0.78, 0.98), o.n || 8, 0.14), hi = h * R.range(0.52, 0.74), ox = R.range(-0.09, 0.09) * r, oz = R.range(-0.09, 0.09) * r, d = Math.min(r * 0.3, h * 0.32), up = grow(pts, -d).map((q) => [q[0] + ox, q[1] + oz]), ink = o.ink || RED, k = Math.floor(R() * ink.length), high = !!o.high;
  M.ink(ink[k], SURF.plaster, 0.18); mass(M, R, pts, y0 - 0.7, y0 + hi, { bands: h > 3 ? 3 : 1, foot: Math.min(0.45, h * 0.2), rough: Math.min(0.24, r * 0.12), cap: o.cap });
  M.ink(ink[(k + 1) % ink.length], SURF.plaster, 0.18); mass(M, R, up, y0 + hi - 0.05, y0 + h, { bands: 1, foot: d * 0.75, rough: 0, cap: o.cap });
  if (zone && o.solid !== false) { zone.prism(grow(pts, Math.min(0.2, h * 0.08)), y0 - 3, y0 + hi - 0.45); floorIn(zone, pts, y0 + hi).high = high; zone.prism(grow(up, d * 0.3), y0 + hi - 0.5, y0 + h - 0.45); floorIn(zone, up, y0 + h).high = high; }
  return pts;
}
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
