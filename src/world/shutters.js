/* global THREE */
/* A SHOP SHUT (Session 3588; backlog 3.3, "shops that shut"). When a shopkeeper of Ashenmoor leaves their counter it is closed
   up behind them, and opened when they are back: boards stand along Mira's counter and the lamp by her door is out, a cloth
   is over the goods on Barnaby's stall, the flaps of Corwin's wagon are laced, his crates under a sheet and his lamp out,
   and Bram's forge fire is out under its ash. `Shutters.set(id, shut, now)` is called each frame by that person's own day
   (actors/folk-day.js), so what is seen is what their hour says; nothing is saved. One mesh a shop, drawn only while it is
   shut. The numbers are those of `house`, `village` and `farm` in world/build.js: a shop rebuilt there moves here too */
import { G } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { HOUSES, SITES } from './layout.js';
import { heightAt } from './land.js';
import { clamp, smooth } from '../core/util.js';

const BOARD = 0x5e4129, DARK = 0x33251a, SACK = 0x8d7f62, CANVAS = 0xc9bf9f, ROPE = 0x5a4a30, BASE = 0.42;
/* a sheet over a heap: its top, higher here and there by what is under it, and its skirts. `lumps` along x */
function sheet(M, x0, x1, z0, z1, top, foot, lumps, hex) {
  M.ink(hex, SURF.cloth, 0.05); const n = lumps.length - 1, X = (i) => x0 + (x1 - x0) * i / n, zm = (z0 + z1) / 2, Y = (i) => top + lumps[i];
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), ya = Y(i), yb = Y(i + 1), e = 0.05;
    M.quad([a, ya - 0.06, z1], [b, yb - 0.06, z1], [b, yb, zm], [a, ya, zm]).quad([a, ya, zm], [b, yb, zm], [b, yb - 0.06, z0], [a, ya - 0.06, z0]);
    M.quad([a, foot + 0.04 * (i % 2), z1 + e], [b, foot + 0.04 * ((i + 1) % 2), z1 + e], [b, yb - 0.06, z1], [a, ya - 0.06, z1], 0.8, 0.8, 1, 1).quad([b, foot + 0.04 * ((i + 1) % 2), z0 - e], [a, foot + 0.04 * (i % 2), z0 - e], [a, ya - 0.06, z0], [b, yb - 0.06, z0], 0.8, 0.8, 1, 1);
  }
  for (const [x, i, s] of [[x0, 0, -1], [x1, n, 1]]) { const p = [x + s * 0.05, foot, z0], q = [x + s * 0.05, foot, z1], r = [x, Y(i) - 0.06, z1], t = [x, Y(i) - 0.06, z0], m = [x, Y(i), zm]; if (s > 0) { M.quad(q, p, t, r, 0.8, 0.8, 1, 1).tri(r, t, m); } else { M.quad(p, q, r, t, 0.8, 0.8, 1, 1).tri(t, r, m); } }
}
/* the nearest of the lamps to a place: its glow is taken out of the list while it is out */
const lampBy = (x, z) => { let b = null, bd = 4; for (const l of G.fx.lamps) { const d = Math.hypot(l.x - x, l.z - z); if ((l.zone || 'vale') === 'vale' && d < bd) { bd = d; b = l; } } return b; };
const MAKE = {
  mira() {
    const h = HOUSES.find((q) => q.id === 'mira'), M = new Mesher(41), w = h.w / 2, d = h.d / 2, x = -w * 0.55, z = -d - 0.64, y0 = BASE + 0.9, y1 = BASE + 2.06;
    /* six boards stood along the counter's edge, two battens across them, and one at each end */
    for (let i = 0; i < 6; i++) M.ink(i % 2 ? BOARD : 0x674a30, SURF.wood, 0.08).box(x - 0.8 + i * 0.32, (y0 + y1) / 2 - 0.01 * (i % 3), z - 0.006 * (i % 2), 0.168, (y1 - y0) / 2, 0.02);
    for (const s of [-1, 1]) M.ink(BOARD, SURF.wood).box(x + s * 0.96, (y0 + y1) / 2, z + 0.31, 0.02, (y1 - y0) / 2, 0.31);
    M.ink(DARK, SURF.wood).box(x, y0 + 0.26, z - 0.035, 0.95, 0.045, 0.018).box(x, y1 - 0.24, z - 0.035, 0.95, 0.045, 0.018); M.ink(0x3a3a3e).box(x, y0 + 0.56, z - 0.045, 0.05, 0.07, 0.02);
    /* and her window's two shutters to, with the line of the banked fire between them (Session 3770) */
    { const wx = w * 0.62; for (const s of [-1, 1]) { M.ink(BOARD, SURF.wood, 0.06).box(wx + s * 0.225, BASE + 1.4, -d - 0.115, 0.215, 0.45, 0.018); for (const v of [-0.27, 0.27]) M.ink(DARK, SURF.wood).box(wx + s * 0.225, BASE + 1.4 + v, -d - 0.14, 0.19, 0.035, 0.012); } }
    const f = G.built.fronts.mira, c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = (f.at[0] - h.x) * c - (f.at[1] - h.z) * s, lx = dx + 0.92, lz = -d - 0.16; M.ink(0x1c1a18, SURF.wood).box(lx, BASE + 1.85, lz, 0.075, 0.095, 0.075);
    return { M, x: h.x, z: h.z, yaw: h.yaw, foot: y0, lamp: lampBy(h.x + lx * c + lz * s, h.z - lx * s + lz * c) };
  },
  barnaby() { const s = SITES.stall, M = new Mesher(43); sheet(M, -1.74, 1.74, -1.3, -0.5, 1.2, 0.62, [0.0, 0.06, 0.02, 0.09, 0.03, 0.05, 0.08, 0.01], SACK); M.ink(ROPE).box(-0.9, 0.94, -1.36, 0.02, 0.32, 0.012).box(0.85, 0.94, -1.36, 0.02, 0.32, 0.012); return { M, x: s.x, z: s.z, yaw: s.yaw, foot: 0.6 }; },
  corwin() {
    const s = SITES.wagon, M = new Mesher(47), c = Math.cos(s.yaw), n = Math.sin(s.yaw), hoop = 7;
    /* a flap across each end of the tilt, laced down the middle */
    for (const e of [-1, 1]) { const X = e * 1.62, P = (i) => { const a = i / hoop * Math.PI; return [X, 1.55 + 1.03 * Math.sin(a), 0.84 * Math.cos(a)]; }, m = [X + e * 0.03, 1.5, 0]; M.ink(CANVAS, SURF.cloth, 0.05); for (let i = 0; i < hoop; i++) { const a = P(i), b = P(i + 1); if (e > 0) M.tri(m, b, a); else M.tri(m, a, b); } M.ink(ROPE).box(X + e * 0.03, 2.02, 0, 0.012, 0.5, 0.02); for (let i = 0; i < 4; i++) M.box(X + e * 0.035, 1.7 + i * 0.22, 0, 0.012, 0.012, 0.07); }
    sheet(M, -1.05, 0.98, 1.68, 2.78, 0.86, 0.12, [0.06, 0.1, 0.02, -0.08, -0.05], 0x7d6f56);
    const q = [s.x + 1.6 * c + 2.6 * n, s.z - 1.6 * n + 2.6 * c], l = lampBy(q[0], q[1]); if (l) { const dx = l.x - s.x, dz = l.z - s.z; M.ink(0x1c1a18).box(dx * c - dz * n, l.y - heightAt(s.x, s.z), dx * n + dz * c, 0.1, 0.13, 0.1); }
    return { M, x: s.x, z: s.z, yaw: s.yaw, foot: 0.1, lamp: l };
  },
  bram() {
    const h = HOUSES.find((q) => q.id === 'forge'), M = new Mesher(53), w = h.w / 2, d = h.d / 2; M.ink(0x3a3634, SURF.stone, 0.12).box(w - 1.6, 1.045, -d - 1.1, 0.71, 0.045, 0.51); M.ink(0x4d4844, 0, 0.12); for (const [x, z, r] of [[-1.9, -1.2, 0.3], [-1.35, -1.0, 0.26], [-1.6, -0.95, 0.2]]) M.drum(w + x, 1.06, -d + z, r, r * 0.35, 0.09, 8);
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), lx = w - 1.6, lz = -d - 1.1, fx = h.x + lx * c + lz * s, fz = h.z - lx * s + lz * c; return { M, x: h.x, z: h.z, yaw: h.yaw, foot: 1.0, fire: G.fx.fires.find((f) => f.forge && Math.hypot(f.x - fx, f.z - fz) < 2) };
  },
};
const MADE = {};
function out(list, thing, gone) { if (!thing) return; const i = list.indexOf(thing); if (gone && i >= 0) list.splice(i, 1); else if (!gone && i < 0) list.push(thing); }
export const Shutters = {
  has: (id) => !!MAKE[id],
  /* `now`: as it stands (a reload, a rest, a jump-in); otherwise over a second and a half, as a hand would do it */
  set(id, shut, now, dt = 0) {
    if (G.burned) { shut = false; now = true; }
    let s = MADE[id]; if (!s) { if (!shut) return; const o = MAKE[id](); s = MADE[id] = { ...o, k: 0, mesh: o.M.mesh('shut:' + id) }; s.M = null; s.mesh.position.set(o.x, heightAt(o.x, o.z), o.z); s.mesh.rotation.y = o.yaw; G.scene.add(s.mesh); }
    s.k = now ? +shut : clamp(s.k + (shut ? dt : -dt) / 1.5, 0, 1); const e = smooth(0, 1, s.k), y = heightAt(s.x, s.z);
    s.mesh.visible = s.k > 0.01 && G.zone === 'vale' && Math.hypot(s.x - G.player.pos.x, s.z - G.player.pos.z) < 160; s.mesh.scale.y = Math.max(0.02, e); s.mesh.position.y = y + s.foot * (1 - s.mesh.scale.y);   /* rising from its foot */
    if (s.mesh.visible) s.mesh.updateMatrix();
    out(G.fx.lamps, s.lamp, s.k > 0.5); out(G.fx.fires, s.fire, s.k > 0.5);
  },
};
