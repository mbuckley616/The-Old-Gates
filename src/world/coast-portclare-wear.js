/* Portclare gone to seed (Session 3723): what is laid over the kit's houses, because the kit builds them all well kept. A
   third of them show it: plaster off the wall, windows boarded over, a shutter hanging by one hinge, a hole in the tiles or a
   patch of tar over one, weeds at the door and the foot of the wall. The row on the inner quay, by the ship, is kept up:
   beside it one sees what the rest used to be. Drawn only: nothing here is stood on or stops anyone */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { C, B, WD } from './coast-portclare-stone.js';

/* the ground under a place on a house, over the house's own floor */
const ground = (h, [x, , z]) => heightAt(h.x + x * h.cs + z * h.sn, h.z - x * h.sn + z * h.cs) - h.F;
const KEPT = (h) => h.x > 424 && h.z > 690 && h.z < 752;
const BARE = [0xb09a7a, 0xbba684, 0xa5906f], PLANK = [0x7d7160, 0x6a5e4e, 0x8a7d69], WEED = [0x5d7038, 0x6b7b3c, 0x7f8a48];
/* a tuft of weeds at a place in the frame that is set, both its faces lit alike */
const weed = (T, R, x, y, z, s) => { T.ink(WEED[Math.floor(R() * 3)], 6, 0.25); for (let i = 0; i < 4; i++) { const a = R() * 6.283, l = s * R.range(0.6, 1.2), dx = Math.cos(a), dz = Math.sin(a); T.tri([x - dz * 0.05, y, z + dx * 0.05], [x + dz * 0.05, y, z - dx * 0.05], [x + dx * l * 0.5, y + l, z + dz * l * 0.5], 0.6, 0.6, 1.1); } };

export function* wear(T, D) {
  let worn = 0, n_ = 0; for (const h of D.houses) {
    if (!(++n_ & 7)) yield;
    const R = rng('coast:portclare:wear:' + h.id); if (KEPT(h) || h.taken === 'inn' || R() > 0.38) continue; worn++; h.worn = true;
    const a = h.w / 2, { n, sy } = h, store = h.look === 'store'; T.at(h.x, h.F, h.z, h.yaw);
    /* a place on one of its faces: `u` along it, `v` up, `o` out from it */
    const faces = [['F', h.nb, h.w, (u, v, o) => { let k = 0; while (k < n - 1 && v > sy[k + 1]) k++; return [u, v, h.zf + h.zs[k] + o]; }]];
    if (!h.pl) faces.push(['L', h.face.L.nb, h.d, (u, v, o) => [-a - o, v, u]]); if (!h.pr) faces.push(['R', h.face.R.nb, h.d, (u, v, o) => [a + o, v, -u]]); faces.push(['B', h.nb, h.w, (u, v, o) => [-u, v, h.zb - o]]);
    for (const [f, nb, W, at] of faces) {
      const bw = W / nb, F = h.face[f], ww = Math.min(bw * (store ? 0.34 : 0.44), 1.05), quad = (u0, u1, v0, v1, o, skew = 0) => T.quad(at(u0, v0, o), at(u1, v0 + skew, o), at(u1, v1 + skew, o), at(u0, v1, o));
      /* plaster gone: ragged, taller than wide, in the wall between the windows, and low down where the wet comes up */
      for (let i = 0; i <= nb; i++) for (let k = 0; k < n; k++) {
        if (R() > (k ? 0.45 : 0.65) || (f === 'F' && h.stair)) continue; const edge = i === 0 || i === nb, rx = Math.min((bw - ww) / 2 + (edge ? 0 : 0.1), 1.1) * R.range(0.65, 1), ry = R.range(0.5, 1.25), cu = -W / 2 + i * bw + (i === 0 ? rx * 0.75 : i === nb ? -rx * 0.75 : 0), lo = k ? sy[k] + 0.12 : 0.3, hi = sy[k + 1] - (k === n - 1 ? 0.5 : 0.12), cv = k ? lo + (hi - lo) * R.range(0.3, 0.75) : lo + ry * 0.6, m = 17, P = [];
        if (f === 'F' && k === 0 && (h.shop || Math.abs(cu - (-a + (h.di + 0.5) * h.bw)) < h.dw / 2 + rx)) continue; if (rx < 0.2) continue;
        for (let q = 0; q < m; q++) { const t = q / m * 6.283, r = R.range(0.5, 1) * (q % 2 ? 1 : 0.86); P.push(at(Math.max(-W / 2 + 0.02, Math.min(W / 2 - 0.02, cu + Math.cos(t) * rx * r)), Math.max(lo, Math.min(hi, cv + Math.sin(t) * ry * r)), 0.03)); }
        T.ink(BARE[Math.floor(R() * 3)], B, 0.12); const c = at(cu, cv, 0.03); for (let q = 0; q < m; q++) T.tri(c, P[q], P[(q + 1) % m], 1, 0.88, 0.88);
      }
      /* windows: some boarded, some with a shutter hanging */
      for (let k = 0; k < n; k++) for (let i = 0; i < nb; i++) {
        if (!(F.exist & h.bit(i, k)) || (f === 'F' && ((k === 0 && h.shop) || h.balc.some((b) => b.k === k) || (h.stair && k <= 1) || (store && i === (nb - 1) / 2)))) continue;
        const u = -W / 2 + (i + 0.5) * bw, sill = sy[k] + (k ? 0.85 : 1.1), arch = k === 0 && h.arch0 && F.full, head = Math.min(sy[k + 1] - (arch ? 0.45 + ww / 2 : 0.5), sill + 1.4), q = R();
        if (q < 0.3) { T.ink(C.black, 0, 0.05); quad(u - ww / 2, u + ww / 2, sill, head, 0.03); for (let p = 0; p < 4; p++) { const v = sill + (head - sill) * (p + 0.5) / 4 + R.range(-0.06, 0.06); T.ink(PLANK[Math.floor(R() * 3)], WD, 0.15); quad(u - ww / 2 - R.range(0.08, 0.22), u + ww / 2 + R.range(0.08, 0.22), v - 0.13, v + 0.12, 0.13 + p * 0.006, R.range(-0.1, 0.1)); } }
        else if (q < 0.42) { const s = R() < 0.5 ? -1 : 1, t = s * R.range(0.25, 0.5), c = Math.cos(t), z = Math.sin(t), hh = (head - sill) * 0.95, ax = u + s * (ww / 2 + 0.02), V = (x, y) => at(ax + s * (x * c) + y * z * 1, sill + hh * 0.12 - s * x * z * 1 - hh * 0.1 + y * c, 0.16); T.ink(PLANK[1], WD, 0.2).quad(V(0, 0), V(ww * 0.5, 0), V(ww * 0.5, hh), V(0, hh)); }
      }
      /* weeds along its foot */
      for (let q = 0; q < W * 1.3; q++) { const u = R.range(-W / 2, W / 2), p = at(u, 0, 0.16), g = ground(h, p); if (g > -2.5 && g < 0.4 && (f !== 'F' || Math.abs(u - h.stoop.x) > h.stoop.hx)) weed(T, R, p[0], g - 0.03, p[2], R.range(0.2, 0.6)); }
    }
    { const s = h.stoop; for (let i = 0; i < s.n; i++) for (const e of [-1, 1]) if (R() < 0.7) weed(T, R, s.x + e * s.hx * R.range(0.5, 0.9), -s.rise * i, h.zf + s.tread * (i + 0.9), R.range(0.15, 0.4)); }
    T.at(0, 0, 0, 0);
    /* its roof: a hole with the rafters showing, or a patch of tar held down with laths */
    if (h.roof !== 'side' && h.roof !== 'front') continue; const q = R(); if (q > 0.75) continue;
    const front = h.roof === 'front', s = R() < 0.5 ? -1 : 1, W = (x, z) => [h.x + x * h.cs + z * h.sn, h.z - x * h.sn + z * h.cs], cx = front ? s * a * 0.5 : R.range(-0.2, 0.2) * h.w, cz = front ? h.zc + R.range(-0.2, 0.2) * h.d : h.zc + s * h.dz * 0.5, on = (x, z, up) => { const [X, Z] = W(x, z); return [X, D.roofAt(X, Z) + up, Z]; };
    const hx = front ? a * 0.32 : 1.25, hz = front ? 1.25 : h.dz * 0.32; if (!Number.isFinite(on(cx, cz, 0)[1])) continue;
    if (q < 0.38) {
      const m = 12, P = [], O = []; for (let i = 0; i < m; i++) { const t = i / m * 6.283, r = R.range(0.7, 1); P.push(on(cx + Math.cos(t) * hx * r, cz + Math.sin(t) * hz * r, 0.07)); O.push(on(cx + Math.cos(t) * hx * (r + 0.16), cz + Math.sin(t) * hz * (r + 0.16), 0.05)); }
      const c = on(cx, cz, 0.07); for (let i = 0; i < m; i++) { const j = (i + 1) % m; T.ink(0x0f0d0b, 0, 0).tri(c, P[i], P[j]); T.ink(C.wood, WD, 0.25).quad(P[i], P[j], O[j], O[i], 0.7, 0.7, 0.9, 0.9); }
      T.ink(0x4b3d2e, WD, 0.15); for (const e of [-0.45, 0, 0.45]) { const A = front ? [cx - hx, cz + e * hz * 1.4] : [cx + e * hx * 1.4, cz - hz], Z = front ? [cx + hx * R.range(0.2, 1), cz + e * hz * 1.4] : [cx + e * hx * 1.4, cz + hz * R.range(0.2, 1)]; T.bar(on(...A, 0.08), on(...Z, 0.08), 0.05); }
    } else {
      T.ink(0x2a2724, 0, 0.12).quad(on(cx - hx, cz - hz, 0.08), on(cx + hx, cz - hz * 0.9, 0.08), on(cx + hx * 0.92, cz + hz, 0.08), on(cx - hx, cz + hz * 0.95, 0.08)); T.ink(PLANK[0], WD, 0.15); for (const e of [-0.75, 0, 0.75]) T.bar(front ? on(cx - hx * 1.05, cz + e * hz, 0.11) : on(cx + e * hx, cz - hz * 1.05, 0.11), front ? on(cx + hx * 1.05, cz + e * hz, 0.11) : on(cx + e * hx, cz + hz * 1.05, 0.11), 0.035);
    }
  }
  return worn;
}
