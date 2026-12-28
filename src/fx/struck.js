/* global THREE */
// The right blow seen and heard (Session 3928; game/weakness.js says which it is): stone and bone and ice crack and throw chips, a beast bleeds, and goes on bleeding for a moment, a small
// flier's light is knocked out of it, magic runs over a man's steel, and tears at what has no body. `strike` calls it over the blow's own spark and sound, by way of `G.struck`, so that a start
// need not wait for it. It is only the look: what the blow took is counted already, and every roll here is for show.
import { G, say } from '../game/ctx.js';
import './struck-sounds.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a, V3 = THREE.Vector3, _a = new V3();
const CHIP = { stone: [0.5, 0.48, 0.44], bone: [0.86, 0.8, 0.64], ice: [0.72, 0.88, 0.98] }, BLOOD = [0.34, 0.012, 0.012], PALE = [1.5, 1.9, 2.8];
const SOUND = { stone: ['giant_crack', 0.9], ice: ['ic_crack', 1], bone: ['right_bone', 0.8], beast: ['right_beast', 0.8], wing: ['right_wing', 0.9] };
export const seen = {};   /* counted by what was seen, for a check */

function chips(p, c, n, kx, kz, dust) {
  const S = G.fx.soft, W = G.fx.glow;
  for (let i = 0; i < n; i++) { const k = 0.55 + Math.random() * 0.6, big = Math.random() < 0.3; S.emit(p.x + rnd(0.1), p.y + rnd(0.12), p.z + rnd(0.1), -kx * 2.2 + rnd(3), 1.4 + Math.random() * 3.4, -kz * 2.2 + rnd(3), 0.6 + Math.random() * 0.5, big ? 0.13 : 0.06, c[0] * k, c[1] * k, c[2] * k, 1, 13, 0.4); }
  for (let i = 0; i < dust; i++) S.emit(p.x + rnd(0.15), p.y + rnd(0.15), p.z + rnd(0.15), rnd(1), 0.3 + Math.random() * 0.7, rnd(1), 0.6 + Math.random() * 0.4, 0.2, c[0], c[1], c[2], 0.4, 0.6, 2.4, 0.8);
  for (let i = 0; i < 6; i++) W.emit(p.x, p.y, p.z, rnd(5), rnd(4) + 1, rnd(5), 0.2, 0.05, 2.4, 2, 1.4, 1, 10, 1.4); W.emit(p.x, p.y, p.z, 0, 0, 0, 0.1, 0.9, 1.8, 1.6, 1.3, 0.7);
}
function bleed(p, n, kx, kz, sp) {
  const S = G.fx.soft;
  for (let i = 0; i < n; i++) { const k = 0.7 + Math.random() * 0.6, f = Math.random(); S.emit(p.x + rnd(0.06), p.y + rnd(0.1), p.z + rnd(0.06), (kx * (1 + 3 * f) + rnd(1.5)) * sp, (0.6 + Math.random() * 2.6) * sp, (kz * (1 + 3 * f) + rnd(1.5)) * sp, 0.5 + Math.random() * 0.45, 0.05 + Math.random() * 0.07, BLOOD[0] * k, BLOOD[1], BLOOD[2], 1, 12, 0.5); }
}
/* a point somewhere on the outside of a body */
const on = (f, o) => { const a = Math.random() * 6.283, r = f.radius * 0.85; return o.set(f.pos.x + Math.cos(a) * r, f.pos.y + f.height * (0.2 + 0.7 * Math.random()), f.pos.z + Math.sin(a) * r); };
function arcs(f, c, n, up) { const W = G.fx.glow; for (let i = 0; i < n; i++) { on(f, _a); W.emit(_a.x, _a.y, _a.z, rnd(0.6), up + rnd(0.5), rnd(0.6), 0.16 + Math.random() * 0.2, 0.06 + Math.random() * 0.07, c[0], c[1], c[2], 1, 0, 1); } }

/* what goes on for a moment after: `kind`, on whom, how long is left, and where on the body it was struck */
const after = [];
G.struck = (f, T, magic, pt, kx, kz, big) => {
  const as = magic ? 'magic' : T.as, FX = G.fx; seen[as] = (seen[as] || 0) + 1; if (magic) say('right_magic', pt, 0.8); else if (SOUND[as]) say(SOUND[as][0], pt, SOUND[as][1]);
  if (!FX) return; const m = big ? 1.5 : 1;
  if (magic) { const c = T.as === 'mail' ? PALE : [1.7, 2.2, 2.1]; FX.burst(pt, c, Math.round(14 * m), 4, 0.07); arcs(f, c, 16, T.as === 'mail' ? 0 : 1.6); }
  else if (CHIP[as]) chips(pt, T.chip || CHIP[as], Math.round((as === 'bone' ? 14 : 20) * m), kx, kz, as === 'bone' ? 4 : 8);
  else if (as === 'beast') bleed(pt, Math.round(26 * m), kx, kz, 1);
  else if (as === 'wing') { const W = FX.glow; for (let i = 0; i < 26 * m; i++) { const u = Math.random(); W.emit(pt.x + rnd(0.2), pt.y + rnd(0.2), pt.z + rnd(0.2), kx * (2 + 9 * u) + rnd(1.2), rnd(1.2), kz * (2 + 9 * u) + rnd(1.2), 0.25 + Math.random() * 0.3, 0.08, 1.7, 1.8, 1.9, 1, 0, 3); } W.emit(pt.x, pt.y, pt.z, 0, 0, 0, 0.12, 1.3, 1.6, 1.7, 1.8, 0.8); }
  if (magic || as === 'beast') { if (after.length > 11) after.shift(); after.push({ f, as, T, left: magic ? 0.5 : 1.8, acc: 0, x: pt.x - f.pos.x, y: pt.y - f.pos.y, z: pt.z - f.pos.z, yaw: f.yaw }); }
};
export const Struck = {
  update(dt) {
    for (let i = after.length - 1; i >= 0; i--) {
      const q = after[i], f = q.f; q.left -= dt; if (q.left <= 0 || f.gone || f.zone !== G.zone || !G.fx) { after.splice(i, 1); continue; }
      q.acc += dt * (q.as === 'magic' ? 50 : 16 * Math.min(1, q.left)); const n = Math.floor(q.acc); if (n < 1) continue; q.acc -= n;
      if (q.as === 'magic') { arcs(f, q.T.as === 'mail' ? PALE : [1.7, 2.2, 2.1], n, q.T.as === 'mail' ? 0 : 1.6); continue; }
      const a = f.yaw - q.yaw, c = Math.cos(a), s = Math.sin(a); _a.set(f.pos.x + q.x * c + q.z * s, f.pos.y + q.y, f.pos.z - q.x * s + q.z * c); bleed(_a, n, 0, 0, 0.3);   /* it drips from where it was cut, as the body turns */
    }
  },
};
