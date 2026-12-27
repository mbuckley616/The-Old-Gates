/* global THREE */
// How the headland's arch is drawn and made solid (Session 3714): great blocks, each face a plate with its edges cut back; a
// wall of courses in which any block may be gone (`panel`); a rib of wedge stones bent to a circle on straight legs (`rib`);
// a block lying loose, tipped (`loose`). All of it is said in the arch's own frame, [w, v, u]: w toward the sea, v up from its
// foot, u along it to the south. `F` is that frame: { x, y, z, yaw }.
import { Mesher, SURF } from './kit.js';
import { rng, lerp } from '../core/util.js';

export const TONES = [0x8f9089, 0x84867f, 0x979891, 0x7d807a, 0x8b8a80, 0x92938d];
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), M4 = new THREE.Matrix4();
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const world = (F, w, u) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); return [F.x + w * c + u * s, F.z - w * s + u * c]; };
/* a solid and a floor in the frame: middle, half sizes, bottom and top */
export function solid(zone, F, w, u, hw, hu, v0, v1) { const [x, z] = world(F, w, u); zone.box(x, z, hw, hu, F.yaw, F.y + v0, F.y + v1); }
export function floor(zone, F, w, u, hw, hu, v) { const [x, z] = world(F, w, u); zone.floor(x, z, hw, hu, F.yaw, typeof v === 'number' ? F.y + v : (lx, lz) => F.y + v(lx, lz)); }

export class Great extends Mesher {
  constructor(seed, fine, F) {
    super(seed); this.fine = fine; this.F = F;
    this.surfAt = (v, s) => (s === SURF.block ? s + 0.4 * Math.min(1, Math.max(0, (F.y + 13 - v.y) / 16)) : s);   /* green at its foot, bare above */
    this.home();
  }
  home() { return this.at(this.F.x, this.F.y, this.F.z, this.F.yaw); }
  tone(i) { return this.ink(TONES[Math.abs(i) % TONES.length], SURF.block, 0.12); }
  plate(a, q, c, e, out, b = 0.12, d = 0.1, k = 1) {
    const ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { [q, e] = [e, q]; nx = -nx; ny = -ny; nz = -nz; }
    if (!this.fine) { this.quad(a, q, c, e, k, k, k, k); return; }
    const lu = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) || 1, lv = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]) || 1, s = Math.min(0.3, b / lu), t = Math.min(0.3, b / lv);
    const at = (i, j, h) => { const p = mix(mix(a, q, i), mix(e, c, i), j); return [p[0] + nx * h, p[1] + ny * h, p[2] + nz * h]; };
    const I = [at(s, t, d), at(1 - s, t, d), at(1 - s, 1 - t, d), at(s, 1 - t, d)], O = [a, q, c, e];
    this.quad(I[0], I[1], I[2], I[3], k, k, k, k); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(O[i], O[j], I[j], I[i], 0.5 * k, 0.5 * k, k, k); }
  }
  loose([w, v, u, hw, hv, hu, yaw, tx, tz], i) {
    this.tone(i); this.m.multiply(M4.compose(P.set(w, v, u), Q.setFromEuler(E.set(tx, yaw, tz)), ONE));
    const c = (a, b, d) => [a * hw, b * hv, d * hu];
    for (const s of [-1, 1]) { this.plate(c(s, -1, -1), c(s, -1, 1), c(s, 1, 1), c(s, 1, -1), [s, 0, 0]); this.plate(c(-1, -1, s), c(1, -1, s), c(1, 1, s), c(-1, 1, s), [0, 0, s]); this.plate(c(-1, s, -1), c(1, s, -1), c(1, s, 1), c(-1, s, 1), [0, s, 0], 0.12, 0.06, s < 0 ? 0.6 : 1); }
    this.home();
  }
}
/* a loose block's solid: its leaning top a floor, its body in slices each no higher than its lower edge */
export function looseSolid(zone, F, [w, v, u, hw, hv, hu, yaw, tx, tz]) {
  const [x, z] = world(F, w, u), Y = F.yaw + yaw, c = Math.cos(Y), s = Math.sin(Y), ox = -Math.sin(tz) * hv, oz = Math.sin(tx) * hv, cx = x + ox * c + oz * s, cz = z - ox * s + oz * c, tilt = Math.abs(tx) + Math.abs(tz);
  const top = F.y + v + hv / Math.max(0.5, Math.cos(tx) * Math.cos(tz)) + 0.06, H = (lx, lz) => top + Math.tan(tz) * (lx + ox) - Math.tan(tx) * (lz + oz);
  zone.floor(cx, cz, hw, hu, Y, H); const X = Math.abs(tz) * hw >= Math.abs(tx) * hu, n = tilt < 0.04 ? 1 : 6;
  /* a tall one leans away from under its top: its body goes down in steps, each where the stone is at that height */
  const legs = Math.max(1, Math.round(hv / 1.6)); for (let k = 0; k < legs; k++) for (let i = 0; i < (k === legs - 1 ? n : 1); i++) {
    const last = k === legs - 1, m = last ? n : 1, q = (i + 0.5) / m * 2 - 1, lx = X ? q * hw : 0, lz = X ? 0 : q * hu, v0 = -hv + 2 * hv * k / legs, v1 = -hv + 2 * hv * (k + 1) / legs, vm = (v0 + v1) / 2, dx = lx - Math.sin(tz) * vm, dz = lz + Math.sin(tx) * vm;
    const e = 1 / m, t = last ? Math.min(H(lx - (X ? e * hw : 0), lz - (X ? 0 : e * hu)), H(lx + (X ? e * hw : 0), lz + (X ? 0 : e * hu))) - 0.04 : F.y + v + v1; zone.box(x + dx * c + dz * s, z - dx * s + dz * c, X ? hw / m : hw, X ? hu : hu / m, Y, F.y + v + v0 - 0.1, t);
  }
}

/* ---- a wall in courses. `o`: { id, dir 'u' or 'w' (which way it runs), a, b (from, to), mid (where across it stands), t (half
   its thickness), ys (its courses' edges), len (a block's length), is(s, v0, v1): is there stone here } ---- */
export function panel(o) {
  const R = rng('coast:headland:' + o.id), rows = [];
  for (let c = 0; c < o.ys.length - 1; c++) { const v0 = o.ys[c], v1 = o.ys[c + 1], row = [], cut = []; let was = o.is(o.a + 0.05, v0, v1);
    for (let s = o.a + 0.1; s < o.b - 0.04; s += 0.1) { const now = o.is(s, v0, v1); if (now !== was) cut.push(s - 0.05); was = now; }
    const F = [o.a, ...cut, o.b]; for (let i = 1; i < F.length; i++) { const p0 = F[i - 1], p1 = F[i]; if (!o.is((p0 + p1) / 2, v0, v1)) continue; const n = Math.max(1, Math.round((p1 - p0) / o.len)), d = (p1 - p0) / n; let p = p0;
      for (let j = 1; j <= n; j++) { const q = j === n ? p1 : p0 + (j + (c % 2 ? 0.25 : -0.25) + R.range(-0.1, 0.1)) * d; row.push([p, q]); p = q; } }
    rows.push(row); }
  const there = (c, s) => { const r = rows[c]; if (!r) return false; for (const q of r) if (s >= q[0] && s <= q[1]) return true; return false; };
  const bare = (c, p, q) => { for (let i = 0; i < 5; i++) if (!there(c, p + (q - p) * (i + 0.5) / 5)) return true; return false; };
  const at = (s, v, side) => (o.dir === 'u' ? [o.mid + side * o.t, v, s] : [s, v, o.mid + side * o.t]), along = (k) => (o.dir === 'u' ? [0, 0, k] : [k, 0, 0]), across = (k) => (o.dir === 'u' ? [k, 0, 0] : [0, 0, k]);
  return {
    draw(M) {
      rows.forEach((row, c) => { const v0 = o.ys[c], v1 = o.ys[c + 1]; row.forEach(([p, q], i) => { const a = row[i - 1], b = row[i + 1], h = 0.05 + ((i * 7 + c * 5) % 5) * 0.03; M.tone(c * 5 + i * 3 + o.id.length);
        for (const s of [-1, 1]) if (!o.one || o.one === s) M.plate(at(p, v0, s), at(q, v0, s), at(q, v1, s), at(p, v1, s), across(s), 0.12, h);
        if (!a || p - a[1] > 0.05) M.plate(at(p, v0, -1), at(p, v0, 1), at(p, v1, 1), at(p, v1, -1), along(-1), 0.12, 0.05);
        if (!b || b[0] - q > 0.05) M.plate(at(q, v0, -1), at(q, v0, 1), at(q, v1, 1), at(q, v1, -1), along(1), 0.12, 0.05);
        if (bare(c + 1, p, q)) M.plate(at(p, v1, -1), at(q, v1, -1), at(q, v1, 1), at(p, v1, 1), [0, 1, 0], 0.12, 0.05);
        if (c && bare(c - 1, p, q)) M.plate(at(p, v0, -1), at(q, v0, -1), at(q, v0, 1), at(p, v0, 1), [0, -1, 0], 0.12, 0.03, 0.6); }); });
    },
    solid(zone, F) {
      const put = (fn, p, q, ...r) => (o.dir === 'u' ? fn(zone, F, o.mid, (p + q) / 2, o.t, (q - p) / 2, ...r) : fn(zone, F, (p + q) / 2, o.mid, (q - p) / 2, o.t, ...r)), runs = (L) => { const out = []; for (const [p, q] of L) { const e = out[out.length - 1]; if (e && p - e[1] < 0.02) e[1] = q; else out.push([p, q]); } return out; };
      /* the same run in course on course is one box */
      let open = []; rows.forEach((row, c) => { const now = runs(row), next = []; for (const [p, q] of now) { const e = open.find((x) => Math.abs(x.p - p) < 0.06 && Math.abs(x.q - q) < 0.06); if (e) { e.c = c; next.push(e); } else next.push({ p, q, from: c, c }); } for (const e of open) if (e.c < c) put(solid, e.p, e.q, o.ys[e.from], o.ys[e.c + 1] - 0.02); open = next;
        for (const [p, q] of runs(row.filter(([p, q]) => bare(c + 1, p, q)))) put(floor, p - 0.03, q + 0.03, o.ys[c + 1] + 0.05); });
      for (const e of open) put(solid, e.p, e.q, o.ys[e.from], o.ys[e.c + 1] - 0.02);
    },
  };
}

/* ---- a rib: half a ring on a straight leg, on one side (`s`, -1 north or 1 south). `r` its middle's radius, `t` half its
   thickness, `d` half its depth, `w` where across it stands, `c` the height its circle turns about, `end` how far up it goes
   (radians from level), `low` where its leg is drawn from ---- */
export function rib(o) {
  const R = rng('coast:headland:' + o.id), ri = o.r - o.t, ro = o.r + o.t, list = [], leg = Math.max(1, Math.round((o.c - o.low) / 2.7)), n = Math.max(2, Math.round(o.end * o.r / 2.7));
  for (let i = 0; i < leg; i++) list.push([0, 0, o.low + (o.c - o.low) * i / leg, o.low + (o.c - o.low) * (i + 1) / leg]); for (let i = 0; i < n; i++) list.push([o.end * i / n, o.end * (i + 1) / n]);
  const at = (a, r, v) => (v !== undefined ? [v, o.s * r] : [o.c + Math.sin(a) * r, o.s * Math.cos(a) * r]);
  return {
    draw(M) {
      list.forEach(([a0, a1, v0, v1], i) => { M.tone(i * 5 + o.id.length); const j = R.range(-0.13, 0.13), k = R.range(-0.12, 0.12), p = (v, a, r, s) => { const [y, u] = at(a, r + j, v); return [o.w + s * o.d + k, y, u]; }, m = v0 !== undefined ? 0 : (a0 + a1) / 2, up = [0, Math.sin(m), o.s * Math.cos(m)], al = [0, Math.cos(m), -o.s * Math.sin(m)];
        /* cut back along the middle of each face, so that a rib reads as three lines of stone and not as one */
        for (const s of [-1, 1]) { const rm0 = ri + o.t * 0.62, rm1 = ro - o.t * 0.62; for (const [x0, x1, d] of [[ri, rm0, 0.1], [rm0, rm1, -0.22], [rm1, ro, 0.1]]) { if (!M.fine && d < 0) { M.plate(p(v0, a0, x0, s), p(v0, a0, x1, s), p(v1, a1, x1, s), p(v1, a1, x0, s), [s, 0, 0], 0, 0, 0.7); continue; } if (d > 0) M.plate(p(v0, a0, x0, s), p(v0, a0, x1, s), p(v1, a1, x1, s), p(v1, a1, x0, s), [s, 0, 0], 0.12, d); else { const f = (q) => [q[0] + s * d, q[1], q[2]], A = p(v0, a0, x0, s), B = p(v0, a0, x1, s), C = p(v1, a1, x1, s), D = p(v1, a1, x0, s); M.plate(f(A), f(B), f(C), f(D), [s, 0, 0], 0.05, 0.02, 0.62); M.plate(A, D, f(D), f(A), up, 0, 0, 0.6); M.plate(B, C, f(C), f(B), up.map((q) => -q), 0, 0, 0.6); } } }
        M.plate(p(v0, a0, ro, -1), p(v0, a0, ro, 1), p(v1, a1, ro, 1), p(v1, a1, ro, -1), up, 0.12, 0.06); M.plate(p(v0, a0, ri, -1), p(v0, a0, ri, 1), p(v1, a1, ri, 1), p(v1, a1, ri, -1), up.map((q) => -q), 0.12, 0.05, 0.75);
        /* its two ends: no two stones stand quite in line, and without them the sky showed in the joints */
        const last = i === list.length - 1; M.plate(p(v1, a1, ri, -1), p(v1, a1, ri, 1), p(v1, a1, ro, 1), p(v1, a1, ro, -1), al, 0.14, last ? 0.12 : 0, last ? 1 : 0.4); if (i) M.plate(p(v0, a0, ri, -1), p(v0, a0, ri, 1), p(v0, a0, ro, 1), p(v0, a0, ro, -1), al.map((q) => -q), 0.14, 0, 0.4); });
    },
    solid(zone, F) {
      const tan = Math.tan(o.end), a0 = Math.cos(o.end) * ri, k = Math.ceil((ro - a0) / 0.7), h = (ro - a0) / k, top = (a) => Math.min(o.c + Math.sqrt(Math.max(0, ro * ro - a * a)), o.c + a * tan) + 0.05;
      for (let i = 0; i < k; i++) { const a = a0 + (i + 0.5) * h, lo = a + h / 2 < ri ? o.c + Math.sqrt(ri * ri - (a + h / 2) ** 2) : o.low, hi = Math.min(top(a - h / 2), top(Math.min(ro - 0.1, a + h / 2 + 0.45))); /* lower than the floor on it, by what a body's own width would meet as it climbs */ if (hi - lo > 0.15) solid(zone, F, o.w, o.s * a, o.d, h / 2, lo, hi); if (top(a) > lo) { const lean = a > ro * 0.83 ? 0.12 : 0;   /* where it is near sheer its floor is a hand lower, for the stones there stand a hand in or out */ floor(zone, F, o.w, o.s * a, o.d - 0.12, h / 2 + 0.02, (lx, lz) => top(Math.min(ro - 0.02, a + o.s * lz + lean))); } }
    },
  };
}
export const lay = (a, b, n, seed) => { const R = rng('coast:headland:c:' + seed), h = Array.from({ length: n }, () => R.range(0.84, 1.16)), s = h.reduce((p, q) => p + q, 0); let y = a; return h.map((v) => (y += v / s * (b - a))); };
void lerp;
