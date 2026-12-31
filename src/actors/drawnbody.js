/* global THREE */
// A great creature’s body as it is drawn, for a blade (Session 4082). Every enemy is a circle about its middle to a blow (game/combat.js, `sweep`), which is
// right for a man and a wolf. A gargoyle’s wing, a spider’s leg, a troll’s arm and a bear’s flank stand out beyond it, and a blade that was seen to go into one
// did nothing; and round a thin thing of ice there was half a metre of air that could be hit. So for the kinds named here the skin itself is asked. It is read
// once for each shape: what each bone carries is cut into pieces no longer than `CELL`, and each piece is a box laid along it, kept in the bone’s own space, so
// that it goes where the bone goes and nothing is worked out again.
//
// `Skin.at(f, x, y, z, pad)`: is a place within `pad` of its skin. `Skin.near(f, from, yaw, out)`: the nearest of it to one who stands at `from` and looks along `yaw`.
// A creature that answers for itself (`swept`) names its own parts first and asks this last, for whatever it has no name for.
import { G } from '../game/ctx.js';
import { nextInSpareTime } from '../core/idle.js';

const CELL = 0.55, LEAST = 6, V3 = THREE.Vector3;
/* who is asked by the skin. A new creature that is no man's shape and no wolf's is added here, and that is all */
export const KINDS_DRAWN = new Set(['bear', 'whitebear', 'troll', 'snowtroll', 'gargoyle', 'spider', 'stalker', 'ice', 'ember', 'sentinel', 'mimic', 'faolchu', 'icebound', 'leviathan', 'colossus']);
const MADE = new WeakMap(), _v = new V3(), _w = new V3(), _m = new THREE.Matrix4();

/* the axes a cloud of points lies along, the longest first: a few turns of Jacobi on its three by three */
function axes(P) {
  const n = P.length, c = [0, 0, 0]; for (const p of P) for (let i = 0; i < 3; i++) c[i] += p[i] / n;
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (const p of P) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += (p[i] - c[i]) * (p[j] - c[j]) / n;
  for (let r = 0; r < 12; r++) for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(A[i][j]) < 1e-12) continue; const q = 0.5 * Math.atan2(2 * A[i][j], A[i][i] - A[j][j]), k = Math.cos(q), s = Math.sin(q);
    for (let m = 0; m < 3; m++) { const a = A[m][i], b = A[m][j]; A[m][i] = k * a + s * b; A[m][j] = k * b - s * a; } for (let m = 0; m < 3; m++) { const a = A[i][m], b = A[j][m]; A[i][m] = k * a + s * b; A[j][m] = k * b - s * a; }
    for (let m = 0; m < 3; m++) { const a = E[m][i], b = E[m][j]; E[m][i] = k * a + s * b; E[m][j] = k * b - s * a; }
  }
  const o = [0, 1, 2].sort((a, b) => A[b][b] - A[a][a]); return { c, e: o.map((i) => [E[0][i], E[1][i], E[2][i]]) };
}
/* a cloud as boxes: cut across its length for as long as it is longer than a cell */
function boxes(P, bone, cell, out, deep = 0) {
  const { c, e } = axes(P), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], at = (p, i) => (p[0] - c[0]) * e[i][0] + (p[1] - c[1]) * e[i][1] + (p[2] - c[2]) * e[i][2];
  for (const p of P) for (let i = 0; i < 3; i++) { const t = at(p, i); if (t < lo[i]) lo[i] = t; if (t > hi[i]) hi[i] = t; }
  let w = 0; for (let i = 1; i < 3; i++) if (hi[i] - lo[i] > hi[w] - lo[w]) w = i;
  if (hi[w] - lo[w] > cell && deep < 6) { const m = (lo[w] + hi[w]) / 2, a = [], b = []; for (const p of P) (at(p, w) < m ? a : b).push(p); if (a.length >= LEAST && b.length >= LEAST) { boxes(a, bone, cell, out, deep + 1); boxes(b, bone, cell, out, deep + 1); return; } }
  const m = c.slice(), h = []; for (let i = 0; i < 3; i++) { const k = (lo[i] + hi[i]) / 2; for (let j = 0; j < 3; j++) m[j] += e[i][j] * k; h.push((hi[i] - lo[i]) / 2); } out.push({ bone, m, e, h });
}
/* in steps, so that it is done before the first blow in the time that frames leave over (`ahead`); a blow that comes sooner finishes it there */
const WORK = new WeakMap();
function* reading(mesh) {
  const g = mesh.geometry, sk = mesh.skeleton;
  const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, by = new Map(), n = P.count;
  for (let v = 0; v < n; v++) { if (v % 2000 === 1999) yield; let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = W.getComponent(v, k); if (q > w) { w = q; b = I.getComponent(v, k); } } _v.fromBufferAttribute(P, v).applyMatrix4(mesh.bindMatrix).applyMatrix4(sk.boneInverses[b]); let l = by.get(b); if (!l) by.set(b, l = []); l.push([_v.x, _v.y, _v.z]); }
  const s = mesh.getWorldScale(_w).x || 1; const made = []; made.ball = new Map();
  for (const [b, l] of by) { const c = [0, 0, 0]; let q = 0; for (const p of l) for (let i = 0; i < 3; i++) c[i] += p[i] / l.length; for (const p of l) q = Math.max(q, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])); made.ball.set(b, [...c, q * 1.2 + 0.02]); boxes(l, b, CELL / s, made); yield; }
  MADE.set(g, made);
}
function read(mesh) { const g = mesh.geometry; let m = MADE.get(g); if (m) return m; let w = WORK.get(g); if (!w) WORK.set(g, w = reading(mesh)); while (!w.next().done); return MADE.get(g); }
const meshOf = (f) => { const m = f.rig && f.rig.mesh; return m && m.isSkinnedMesh && m.visible ? m : null; };
/* each box's own way in from the world, once a frame: [box, the inverse of its bone] */
function posed(f) {
  const mesh = meshOf(f); if (!mesh) return null; const B = read(mesh), S = mesh.skeleton.bones; let q = f._drawn; if (!q || q.mesh !== mesh) q = f._drawn = { mesh, t: -1, inv: S.map(() => new THREE.Matrix4()), of: B, used: [...new Set(B.map((b) => b.bone))] };
  if (q.t !== G.t) { q.t = G.t; f.rig.root.updateMatrixWorld(true); for (const i of q.used) q.inv[i].copy(S[i].matrixWorld).invert(); q.scale = S[q.used[0]].matrixWorld.getMaxScaleOnAxis() || 1; }
  return q;
}
let next = 0;
export const Skin = {
  /* read ahead, once for each shape, for whoever of them is within sixty metres: asked twice a second (main.js) */
  ahead() { if (G.t < next && next - G.t < 1) return; next = G.t + 0.5; const p = G.player; if (!p) return; for (const f of G.foes) if (!f.dead && f.zone === p.zone && KINDS_DRAWN.has(f.type) && f.pos.distanceToSquared(p.pos) < 3600) { const m = meshOf(f); if (m && !MADE.has(m.geometry) && !WORK.has(m.geometry)) { const w = reading(m); WORK.set(m.geometry, w); nextInSpareTime(w); } } },
  of: (f) => KINDS_DRAWN.has(f.type) && !!meshOf(f),
  at(f, x, y, z, pad) {
    const o = f.aimAt || f.pos; if (Math.hypot(x - o.x, z - o.z) > 25 && Math.hypot(x - f.pos.x, z - f.pos.z) > 25) return false;
    const q = posed(f); if (!q) return false; let was = -1, off = false;
    for (const b of q.of) {
      if (b.bone !== was) { was = b.bone; _v.set(x, y, z).applyMatrix4(q.inv[was]); const c = q.of.ball.get(was), l = c[3] + pad / q.scale; off = (_v.x - c[0]) ** 2 + (_v.y - c[1]) ** 2 + (_v.z - c[2]) ** 2 > l * l; } if (off) continue;
      const dx = _v.x - b.m[0], dy = _v.y - b.m[1], dz = _v.z - b.m[2]; let s = 0; const r = pad / q.scale; for (let i = 0; i < 3 && s <= r * r; i++) { const e = b.e[i], t = Math.abs(dx * e[0] + dy * e[1] + dz * e[2]) - b.h[i]; if (t > 0) s += t * t; } if (s <= r * r) return true;
    }
    return false;
  },
  /* of the boxes that lie before one, the nearest: `from` is at the breast. Null when nothing of it is there. How far, over the ground */
  near(f, from, yaw, out) {
    const q = posed(f); if (!q) return null; let best = 1e9; const S = q.mesh.skeleton.bones;
    for (const b of q.of) {
      _m.copy(S[b.bone].matrixWorld); _v.copy(from).applyMatrix4(q.inv[b.bone]); const d = [_v.x - b.m[0], _v.y - b.m[1], _v.z - b.m[2]]; _w.set(b.m[0], b.m[1], b.m[2]);
      for (let i = 0; i < 3; i++) { const e = b.e[i], t = Math.max(-b.h[i], Math.min(b.h[i], d[0] * e[0] + d[1] * e[1] + d[2] * e[2])); _w.x += e[0] * t; _w.y += e[1] * t; _w.z += e[2] * t; }
      _w.applyMatrix4(_m); const x = _w.x - from.x, z = _w.z - from.z, l = Math.hypot(x, z), up = Math.max(0, Math.abs(_w.y - from.y) - 0.4);
      const ahead = -Math.sin(yaw) * x - Math.cos(yaw) * z, aside = Math.abs(Math.cos(yaw) * x - Math.sin(yaw) * z);
      if (l > 0.3 && (ahead <= 0 || aside > 0.45)) continue;   /* (what the blow goes along, and not a paw off to one side) */ const w = l + up * (up > 0.3 ? 6 : 1.5); if (w < best) { best = w; out.copy(_w); }
    }
    q.t = -1;   /* (asked before the bodies are posed for this frame, and the blade is asked after) */ return best < 1e9 ? Math.hypot(out.x - from.x, out.z - from.z) : null;
  },
};
G.Skin = Skin;
