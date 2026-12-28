/* global THREE */
// The right blow seen and heard (Session 3928; game/weakness.js says which it is): stone and bone and ice crack and throw chips, a beast bleeds, and goes on bleeding for a moment, a small
// flier's light is knocked out of it, magic runs over a man's steel, and tears at what has no body. `strike` calls it over the blow's own spark and sound, by way of `G.struck`, so that a start
// need not wait for it. It is only the look: what the blow took is counted already, and every roll here is for show.
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import './struck-sounds.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a, V3 = THREE.Vector3, _a = new V3();
const CHIP = { stone: 0x77736a, bone: 0xc9bd98, ice: 0xbfe2f4 }, BLOOD = [0.13, 0.004, 0.004], PALE = [1.3, 1.8, 2.8];
const SOUND = { stone: ['giant_crack', 0.9], ice: ['ic_crack', 1], bone: ['right_bone', 0.8], beast: ['right_beast', 0.8], wing: ['right_wing', 0.9] };
export const seen = {};   /* counted by what was seen, for a check */

/* the chips: shards of one shape in one draw, thrown, turning, lying a moment where they fall; there is nothing of it while none are about */
const N = 72, live = []; let shards = null, turn = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _c = new THREE.Color();
function make() {
  const g = new THREE.TetrahedronGeometry(1).toNonIndexed(); g.scale(1, 0.55, 0.75); g.computeVertexNormals();
  shards = new THREE.InstancedMesh(g, lambert({ color: 0xffffff }), N); shards.name = 'struck'; shards.frustumCulled = false; shards.count = N; shards.visible = false; _m.makeScale(0, 0, 0); for (let i = 0; i < N; i++) { shards.setMatrixAt(i, _m); shards.setColorAt(i, _c); } G.scene.add(shards);
}
function chips(p, col, n, kx, kz, puff) {
  if (!shards) make(); const S = G.fx.soft, W = G.fx.glow; _c.set(col); const { r, g, b } = _c;
  for (let i = 0; i < n; i++) {
    const at = turn++ % N, k = 0.7 + Math.random() * 0.55; for (let q = live.length - 1; q >= 0; q--) if (live[q].i === at) live.splice(q, 1);
    live.push({ i: at, p: new V3(p.x + rnd(0.08), p.y + rnd(0.1), p.z + rnd(0.08)), v: new V3(-kx * 2.4 + rnd(2.4), 1.2 + Math.random() * 3, -kz * 2.4 + rnd(2.4)), ax: new V3(rnd(), rnd(), rnd()).normalize(), a: rnd(3), w: rnd(16), s: 0.025 + Math.random() ** 2 * 0.06, t: 0.9 + Math.random() * 0.6, y: p.y - 3 });
    shards.setColorAt(at, _c.setRGB(r * k, g * k, b * k));
  }
  const y = Zones[G.zone].groundAt(p.x - kx, p.z - kz, p.y + 0.2); for (const q of live.slice(-n)) q.y = y + 0.03; shards.instanceColor.needsUpdate = true; shards.visible = true;
  for (let i = 0; i < puff; i++) S.emit(p.x + rnd(0.12), p.y + rnd(0.12), p.z + rnd(0.12), -kx * 0.8 + rnd(0.8), 0.2 + Math.random() * 0.6, -kz * 0.8 + rnd(0.8), 0.5 + Math.random() * 0.4, 0.12, r * 0.7, g * 0.7, b * 0.7, 0.28, 0.6, 2.4, 0.9);
  for (let i = 0; i < 10; i++) W.emit(p.x, p.y, p.z, -kx * 3 + rnd(4), rnd(3) + 1.5, -kz * 3 + rnd(4), 0.22, 0.03, 2.4, 1.9, 1.2, 1, 10, 1.2);
}
function fall(dt) {
  if (!live.length) return; for (let i = live.length - 1; i >= 0; i--) {
    const q = live[i]; q.t -= dt; if (q.t <= 0) { live.splice(i, 1); shards.setMatrixAt(q.i, _m.makeScale(0, 0, 0)); continue; }
    q.v.y -= 13 * dt; q.p.addScaledVector(q.v, dt); q.a += q.w * dt; if (q.p.y < q.y) { q.p.y = q.y; q.v.set(q.v.x * 0.35, Math.abs(q.v.y) > 1 ? -q.v.y * 0.3 : 0, q.v.z * 0.35); q.w *= 0.4; }
    shards.setMatrixAt(q.i, _m.compose(q.p, _q.setFromAxisAngle(q.ax, q.a), _s.setScalar(q.s * Math.min(1, q.t * 5))));
  }
  shards.instanceMatrix.needsUpdate = true; shards.visible = live.length > 0;
}
/* out of the cut, back toward whoever made it and to either side, where it is seen and not lost in the body */
function bleed(p, n, kx, kz, sp) {
  const S = G.fx.soft; for (let i = 0; i < n; i++) { const k = 0.6 + Math.random() * 0.7, f = Math.random(), sd = rnd(2.2) * f; S.emit(p.x - kx * 0.12 + rnd(0.05), p.y + rnd(0.08), p.z - kz * 0.12 + rnd(0.05), (-kx * (0.6 + 2 * f) - kz * sd + rnd(0.4)) * sp, (0.4 + Math.random() * 2.6) * sp, (-kz * (0.6 + 2 * f) + kx * sd + rnd(0.4)) * sp, 0.45 + Math.random() * 0.45, 0.025 + Math.random() ** 2 * 0.07, BLOOD[0] * k, BLOOD[1], BLOOD[2], 1, 11, 0.4); }
}
/* a point somewhere on the outside of a body */
const on = (f, o) => { const a = Math.random() * 6.283, r = f.radius * 0.85; return o.set(f.pos.x + Math.cos(a) * r, f.pos.y + f.height * (0.2 + 0.7 * Math.random()), f.pos.z + Math.sin(a) * r); };
function arcs(f, c, n, up) { const W = G.fx.glow; for (let i = 0; i < n; i++) { on(f, _a); W.emit(_a.x, _a.y, _a.z, rnd(0.6), up + rnd(0.5), rnd(0.6), 0.16 + Math.random() * 0.2, 0.035 + Math.random() * 0.045, c[0], c[1], c[2], 1, 0, 1); } }

/* what goes on for a moment after: `kind`, on whom, how long is left, and where on the body it was struck */
const after = [];
G.struck = (f, T, magic, pt, kx, kz, big) => {
  const as = magic ? 'magic' : T.as, FX = G.fx; seen[as] = (seen[as] || 0) + 1; if (magic) say('right_magic', pt, 0.8); else if (SOUND[as]) say(SOUND[as][0], pt, SOUND[as][1]);
  if (!FX) return; const m = big ? 1.5 : 1;
  /* a blade is counted where it is inside the body: what flies is let go on the outside of it, on the side it was struck from. A body of parts has said its place exactly */
  if (!f.swept && !f.within) { const out = f.radius * 1.05 + (pt.x - f.pos.x) * kx + (pt.z - f.pos.z) * kz; pt = pt.clone(); if (out > 0) { pt.x -= kx * out; pt.z -= kz * out; } }
  if (magic) { const c = T.as === 'mail' ? PALE : [1.7, 2.2, 2.1]; FX.burst(pt, c, Math.round(16 * m), 4, 0.045); arcs(f, c, 34, T.as === 'mail' ? 0 : 1.6); }
  else if (CHIP[as]) chips(pt, T.chip || CHIP[as], Math.round((as === 'bone' ? 14 : 22) * m), kx, kz, as === 'bone' ? 3 : 7);
  else if (as === 'beast') bleed(pt, Math.round(46 * m), kx, kz, 1);
  else if (as === 'wing') { const W = FX.glow; for (let i = 0; i < 26 * m; i++) { const u = Math.random(); W.emit(pt.x + rnd(0.2), pt.y + rnd(0.2), pt.z + rnd(0.2), kx * (2 + 9 * u) + rnd(1.2), rnd(1.2), kz * (2 + 9 * u) + rnd(1.2), 0.25 + Math.random() * 0.3, 0.08, 1.7, 1.8, 1.9, 1, 0, 3); } W.emit(pt.x, pt.y, pt.z, 0, 0, 0, 0.12, 1.3, 1.6, 1.7, 1.8, 0.8); }
  if (magic || as === 'beast') { if (after.length > 11) after.shift(); after.push({ f, as, T, left: magic ? 0.5 : 1.8, acc: 0, x: pt.x - f.pos.x, y: pt.y - f.pos.y, z: pt.z - f.pos.z, yaw: f.yaw }); }
};
export const Struck = {
  update(dt) {
    fall(dt);
    for (let i = after.length - 1; i >= 0; i--) {
      const q = after[i], f = q.f; q.left -= dt; if (q.left <= 0 || f.gone || f.zone !== G.zone || !G.fx) { after.splice(i, 1); continue; }
      q.acc += dt * (q.as === 'magic' ? 130 : 16 * Math.min(1, q.left)); const n = Math.floor(q.acc); if (n < 1) continue; q.acc -= n;
      if (q.as === 'magic') { arcs(f, q.T.as === 'mail' ? PALE : [1.7, 2.2, 2.1], n, q.T.as === 'mail' ? 0 : 1.6); continue; }
      const a = f.yaw - q.yaw, c = Math.cos(a), s = Math.sin(a); _a.set(f.pos.x + q.x * c + q.z * s, f.pos.y + q.y, f.pos.z - q.x * s + q.z * c); bleed(_a, n, 0, 0, 0.3);   /* it drips from where it was cut, as the body turns */
    }
  },
};
