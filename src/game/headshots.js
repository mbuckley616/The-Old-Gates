/* global THREE */
// Where an enemy's head is, and whether a shot is in it (Session 3956; Michael, 28 Dec 2026: "Headshots should do more damage"). What a headshot is worth is in
// game/weakness.js (`HEAD`), and this is only the finding of it. Late (game/late-all.js), and asked for as `G.heads`: without it a shot is what it always was.
//
// A HEAD IS WHERE IT IS DRAWN. No kind has a height written down for it: the corners of its body that hang from the bone `head` (and the jaw) are gathered once, as a box in that
// bone's own space, and the box goes wherever the bone does: low before a wolf, down with a bear that has reared, back with a gargoyle on the wing. Its trunk is
// gathered in the same way, and a head behind the trunk is not reached through it: a wolf shot from behind has been shot in the back.
// A new enemy with a bone called `head` needs nothing here. One that has none, or should have none, is a row of `NONE`, with the reason.
import { G } from './ctx.js';

const V3 = THREE.Vector3, _m = new THREE.Matrix4(), _o = new V3(), _d = new V3(), _v = new V3(), _w = new V3(), _q = new V3();
/* `pad`: how much more than what is drawn counts, metres; `cut`: the share of corners left out at each end, so that a horn, an ear or a crest does not make a box of air;
   `past`: how far beyond where it was struck a shot is followed through a body;
   `behind`: how far before the head the trunk must be met to hide it (a chin sunk between the shoulders is a head still) */
export const FIND = { pad: 0.05, cut: 0.1, past: 1.2, behind: 0.4 };
export const NONE = {
  wisp: 'a light', 'gate-fire': 'a light', 'gate-water': 'a light', 'gate-stone': 'a light', 'gate-shadow': 'a light', 'gate-light': 'a light',
  mimic: 'a chest', spider: 'its head and its body are one', colossus: 'a stone like the rest of it: its light is the place', hulk: 'its soft body is the place', icebound: 'its skull is the place already',
};
const TRUNK = new Set(['hips', 'spine', 'chest', 'loin', 'mid', 'core', 'inner', 'cage', 'body']), SKULL = new Set(['head', 'jaw']);

/* the boxes of one body: { bone, lo, hi } for the head and for each part of the trunk */
const boxed = (pts, bone) => {
  const lo = new V3(), hi = new V3(); for (const k of ['x', 'y', 'z']) { const a = pts.map((p) => p[k]).sort((x, y) => x - y), n = a.length - 1; lo[k] = a[Math.floor(n * FIND.cut)]; hi[k] = a[Math.ceil(n * (1 - FIND.cut))]; } return { bone, lo, hi };
};
const shapes = new WeakMap();   /* by the geometry: a kind's shape is shared by all of its bodies */
function gather(mesh) {
  let s = shapes.get(mesh.geometry); if (s) return s; const g = mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, B = mesh.skeleton.bones, at = {};
  const jaw = B.findIndex((b) => b.name === 'jaw'), head = B.findIndex((b) => b.name === 'head');
  for (let i = 0; i < P.count; i++) {
    let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = W.getComponent(i, k); if (q > w) { w = q; b = I.getComponent(i, k); } } if (w < 0.5) continue; if (b === jaw && head >= 0) b = head;
    const n = B[b].name; if (!SKULL.has(n) && !TRUNK.has(n)) continue; (at[b] || (at[b] = [])).push(_v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(mesh.skeleton.boneInverses[b]).clone());
  }
  s = Object.entries(at).filter(([, p]) => p.length > 11).map(([b, p]) => ({ i: +b, head: SKULL.has(B[b].name), ...boxed(p) })); shapes.set(g, s); return s;
}
const made = new WeakMap();
function bodyOf(f) {
  const root = f.rig && f.rig.root; if (!root) return null; const was = made.get(f); if (was && was.root === root && was.anim === f.anim) return was;
  const q = { root, anim: f.anim, heads: [], trunk: [] };
  root.traverse((o) => {
    if (o.isSkinnedMesh) for (const s of gather(o)) (s.head ? q.heads : q.trunk).push({ mesh: o, bone: o.skeleton.bones[s.i], lo: s.lo, hi: s.hi });
    /* a mask or a helm made by itself and hung on the head */
    else if (o.isMesh && o.parent && o.parent.isBone && o.parent.name === 'head' && o.geometry.attributes.position.count > 11) { o.updateMatrix(); const P = o.geometry.attributes.position, pts = []; for (let i = 0; i < P.count; i++) pts.push(new V3().fromBufferAttribute(P, i).applyMatrix4(o.matrix)); q.heads.push({ mesh: o, bone: o.parent, ...boxed(pts, o.parent) }); }
  });
  made.set(f, q); return q;
}
/* is this mesh one that is drawn now? (the water-horse is two bodies, and one of them is put away; a body has more than one for near and far) */
const shown = (o, root) => { for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return false; return true; };

/* a line through a box in a bone's space: how far along it goes in, or -1; `o` and `d` (a unit) in the world, `far` metres of it */
function through(b, o, d, far, pad) {
  _m.copy(b.bone.matrixWorld).invert(); _o.copy(o).applyMatrix4(_m); _w.copy(o).add(d).applyMatrix4(_m).sub(_o); const k = _w.length() || 1, p = pad * k; let a = 0, z = far;   /* (the bone may be scaled: `far` and the answer stay the world's metres) */
  for (const c of ['x', 'y', 'z']) { const lo = b.lo[c] - p, hi = b.hi[c] + p; if (Math.abs(_w[c]) < 1e-7) { if (_o[c] < lo || _o[c] > hi) return -1; continue; } let t0 = (lo - _o[c]) / _w[c], t1 = (hi - _o[c]) / _w[c]; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } a = Math.max(a, t0); z = Math.min(z, t1); if (a > z) return -1; }
  through.out = z; return a;
}
export const Heads = {
  of: bodyOf,
  has: (f) => !NONE[f.type] && !!f.rig && (!!f.lv || !!bodyOf(f)?.heads.length),
  /* where a line from `o` along `d` meets the head of `f`, if that is before its trunk: metres along it, with `Heads.out` where it leaves; or -1. The bones are read as they are posed now */
  line(f, o, d, far) {
    if (NONE[f.type] || f.dead || !f.rig) return -1;
    /* the Leviathan's skull is what its own blows are told by (actors/leviathan.js) */
    if (f.lv) { const h = f.lv.body.head, r = 1, t = _q.subVectors(h, o).dot(d), l2 = _q.lengthSq() - t * t; if (l2 > r * r || t < -r || t > far + r) return -1; const e = Math.sqrt(r * r - l2); this.out = t + e; return Math.max(0, t - e); }
    const B = bodyOf(f); if (!B || !B.heads.length) return -1;
    if (B.at !== G.t || G.noDraw) { B.at = G.t; B.root.updateMatrixWorld(true); }
    let at = -1; for (const b of B.heads) { if (!shown(b.mesh, B.root)) continue; const t = through(b, o, d, far, FIND.pad); if (t >= 0 && (at < 0 || t < at)) { at = t; this.out = through.out; } }
    if (at < 0) return -1; for (const b of B.trunk) { if (!shown(b.mesh, B.root)) continue; const t = through(b, o, d, far, 0); if (t >= 0 && t < at - FIND.behind) return -1; } return at;
  },
  /* a shot at `p` going by `v`, `h` seconds since it was last looked at: has it met the head of `f`? `inside`: it has met the body already, and is followed on into it. `out` is where */
  met(f, p, v, h, inside, out) {
    const sp = v.length() || 1, back = sp * h + (inside ? 0.3 : 0); _d.copy(v).multiplyScalar(1 / sp); const o = _w2.copy(p).addScaledVector(_d, -back), t = this.line(f, o, _d, back + (inside ? 2 * f.radius + FIND.past : 0)); if (t < 0) return false; out.copy(o).addScaledVector(_d, t); return true;
  },
};
const _w2 = new V3();
G.heads = Heads;
