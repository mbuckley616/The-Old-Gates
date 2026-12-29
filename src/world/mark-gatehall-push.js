/* global THREE */
/* One who pushes a stone (Session 4033): both hands flat on it at the height of the chest, the body leaned into them, for as long as it goes. The look only: what moves the stone is the piece that has it.
     Lean.step(dt, player, face)   once a step. `face`: a place on the face pushed at, x and z at its middle and y at its foot, `nx`, `nz` out of it, `half` its breadth and `top` its height; or null
   The arms are the animator's own (`pose`, actors/player.js), sent to two places on the stone; after it, the hands are turned flat to the face (`settle`), as a palm laid on an old stone is (fx/palm.js) */
import { G } from '../game/ctx.js';
import { Palm } from '../fx/palm.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, _r = new V3(), _l = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new THREE.Matrix4(), _q = new QT(), _i = new QT(), sat = (v) => Math.min(1, Math.max(0, v));
const WIDE = 0.2 /* a hand out from the middle */, HIGH = 1.16, L = { k: 0, on: false, face: null, keep: 0.05 };
const wrist = (p, side, out) => {
  const f = L.face, tx = -f.nz, tz = f.nx, sc = p.scale || 1, along = (p.pos.x - f.x) * tx + (p.pos.z - f.z) * tz, most = f.half - 0.12, u = Math.min(most, Math.max(-most, along + side * WIDE * sc)), off = L.keep + (1 - L.k) * 0.12;
  return out.set(f.x + tx * u + f.nx * off, Math.min(p.pos.y + HIGH * sc, f.top - 0.24), f.z + tz * u + f.nz * off);
};
/* which way across the face is the player's right: they face against its normal */
const RIGHT = -1;
function pose(P) {
  const p = G.player, k = L.k; if (!L.face || k <= 0) return; const root = p.anim.root; wrist(p, RIGHT, _r); wrist(p, -RIGHT, _l); root.worldToLocal(_r); root.worldToLocal(_l);
  P.rw = k; P.rd.set(0, 0.75, -0.66); P.rh.copy(_r); P.lw = k; P.lh.copy(_l); P.lean = 0.3 * k; P.crouch = 0.07 * k; P.head = -0.16 * k; if (p.rig.curl) p.rig.curl.Rx = p.rig.curl.Lx = k > 0.4 ? 0 : undefined;
}
function flat(rig) {
  const k = L.k, f = L.face; if (!f || k <= 0) return; rig.root.updateMatrixWorld(true);
  for (const [b, s] of [[rig.bones.handR, 1], [rig.bones.handL, -1]]) { if (!b) continue; const c = Math.cos(0.19), n = Math.sin(0.19); _x.set(f.nx * c, n, f.nz * c).multiplyScalar(s); _y.set(f.nx * n, -c, f.nz * n); _z.crossVectors(_x, _y); _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); b.parent.getWorldQuaternion(_i).invert(); _i.multiply(_q); b.quaternion.slerp(_i, sat(k * 1.4)); }
}
export const Lean = {
  get k() { return L.k; },
  step(dt, p, face) {
    if (face && !L.on) { if (p.pose || p.settle) return; L.on = true; p.pose = pose; p.settle = flat; if (p.armed) { p.armed = false; p.keepOut = false; } const C = Palm.cells(p.rig); L.keep = Math.max(...C.map((q) => q[2])) + 0.004; }
    if (face) L.face = face; if (!L.on) return; L.k = sat(L.k + (face ? dt / 0.28 : -dt / 0.22));
    if (L.k <= 0 || p.dead || p.mode !== 'move') { L.on = false; L.k = 0; if (p.pose === pose) p.pose = null; if (p.settle === flat) p.settle = null; if (p.rig.curl) p.rig.curl.Rx = p.rig.curl.Lx = undefined; }
  },
};
