/* global THREE */
// A person, modelled (Session 3536): the same skeleton as rig.js's and the same bone names, so anim.js, the cloak and
// what is held work on it as they are, and one skinned mesh drawn in one call. Where rig.js sweeps a dozen ringed tubes,
// this lofts each part of the body from sections with a shape of their own, gives every corner its bones by where it
// stands (so a shoulder, an elbow, a hip and a knee bend across a span and not at a ring), and builds a head from
// horizontal slices of a skull with the face laid on it as relief: brow, sockets, a nose, lips, a jaw. Eyes are balls
// under lids, the hands have a thumb and fingers, the hair is a shaped shell with a hairline.
//
// buildFigure(spec, { level }): spec is rig.js's (the colours, hairStyle, beard, bulk, shoulders, and what is worn);
// level is 'A', 'B', 'C' or 'far' (LEVELS, below). It returns what buildHuman returns, and `tick(dt, s)`, which is the
// life no animation asks for: the eyes blink and look, the mouth opens when `rig.say` is raised, the fingers close on
// what is in the hand and hang open when it is empty.
//
// Bones added to rig.js's nineteen (FIGURE_BONES): jaw, eyeR, eyeL, lids (the upper lids, both on one hinge), and for
// each hand finA, finB, finC (the four fingers as one curl of three joints) and thumb. Nothing in anim.js names them,
// so every animation plays as it did; they are kept off `rig.bones` and are in `rig.more`.
import { HUMAN_BONES, makeSkeleton, bodyMaterial } from './rig.js';
import { makeGaze, gazeTick } from './gaze.js';   /* what the eyes look at and how they get there (Session 3617), on a line of its own */
import { halfway } from './figure-lay.js';   /* the shoulder that clothes lie on (Session 4139) */
import { shape, LEVELS, LID, THUMB, MCP, PIP, DIP, FZ } from './figure-shape.js';   /* the surface: a file of its own since Session 3778 */
export * from './figure-shape.js';

/* THE SHOULDER THAT CLOTHES LIE ON (Session 4139). A plate or a cape shared between the chest and the arm sank into the shoulder when the arm went up: half of one turn and half of another make a smaller thing, not a
   thing half turned. `capR` and `capL` stand where the arms' joints do and lie half way between how the arm hangs and where it now points, and no further than a plate can (`halfway`, figure-lay.js). They ask the arm beside them each time they are worked out, so nothing has to move them, whoever's bones they hang among (`dress`, people.js) */
const _hd = new THREE.Vector3(), _hr = new THREE.Vector3(0, -1, 0);
function half() {
  const n = 'arm' + this.name[3]; let a = this.beside; if (!a || a.parent !== this.parent) a = this.beside = this.parent ? this.parent.children.find((b) => b.name === n) : null;
  if (a) { _hd.set(0, -1, 0).applyQuaternion(a.quaternion); this.quaternion.setFromUnitVectors(_hr, _hd.fromArray(halfway(_hd.x, _hd.y, _hd.z, this.name[3] === 'R' ? 1 : -1))); this.position.copy(a.position); }
  this.matrix.compose(this.position, this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true;
}

const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
export function buildFigure(spec = {}, o = {}) {
  const Q = LEVELS[o.level] || LEVELS.B, t0 = performance.now();
  const made = o.geo ? null : shape(spec, Q), geo = o.geo || made.M.geometry(), { s, defs } = o.geo ? o.geo.userData.figure : made;
  const skel = makeSkeleton(defs), mesh = new THREE.SkinnedMesh(geo, bodyMaterial()); skel.bones.capR.updateMatrix = skel.bones.capL.updateMatrix = half;
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh);
  const bones = {}, more = {}; for (const d of defs) (HUMAN_BONES.some((h) => h[0] === d[0]) ? bones : more)[d[0]] = skel.bones[d[0]];
  const rig = { root, mesh, bones, more, list: skel.list.filter((b) => bones[b.name]), rest: skel.rest, defs, spec: s, level: Q.id, tris: geo.index.count / 3, ms: 0, say: 0, blink: 0, gaze: [0, 0], curl: { R: 0.25, L: 0.25 } };
  /* a far body for the same bones: drawn in place of this one beyond `far` metres from the eye */
  if (o.far) {
    const fm = new THREE.SkinnedMesh(o.farGeo || shape(spec, LEVELS.far).M.geometry(), mesh.material);
    fm.bind(mesh.skeleton, mesh.bindMatrix); fm.castShadow = true; fm.receiveShadow = true; fm.frustumCulled = false; fm.visible = false; root.add(fm);
    rig.farMesh = fm; rig.farAt = o.far === true ? 30 : o.far; rig.farTris = fm.geometry.index.count / 3;
  }
  life(rig, o.r || Math.random);
  rig.ms = performance.now() - t0;
  return rig;
}

/* What no animation asks for. tick(dt, s): s.look, a point in the world its owner wants looked at (or nothing); s.eye,
   where the one looking at the figure stands (for the far body); and what actors/gaze.js reads of `s`, at its head */
function life(rig, r) {
  const m = rig.more, S = { jaw: 0, talk: 0, cR: 0.25, cL: 0.25, fR: 0, fL: 0, hR: 0, hL: 0 }, GZ = rig.gz = makeGaze(rig, r, LID);
  const PIPA = new THREE.Vector3(0, MCP.dy, FZ).normalize(), PIPB = new THREE.Vector3(0, PIP.dy, FZ).normalize(), PIPC = new THREE.Vector3(0, DIP.dy, FZ).normalize();
  const d = new THREE.Vector3(...THUMB.dir).normalize(), tAxis = { R: new THREE.Vector3(-0.92, -0.3, -0.25).normalize().cross(d).normalize().negate(), L: null };
  const over = (e) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(d.x * e, d.y, d.z), new THREE.Vector3(-0.8 * e, -0.54, -0.26).normalize()), tOver = { R: over(1), L: over(-1) };
  const lies = (e) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(d.x * e, d.y, d.z), new THREE.Vector3(-0.27 * e, -0.9, -0.34).normalize()), tLies = { R: lies(1), L: lies(-1) };   /* (an easy thumb hangs beside the forefinger) */
  tAxis.L = tAxis.R.clone(); tAxis.L.y *= -1; tAxis.L.z *= -1;
  const held = (b) => b.children.some((c) => c.isMesh || (c.isGroup && c.children.length));
  rig.tick = (dt, s = {}) => {
    /* the eyes, the lids and what the head adds of its own: actors/gaze.js (Session 3617) */
    gazeTick(GZ, dt, s);
    /* the jaw: as far open as `say`, and while `talking` it works by itself */
    if (rig.talking) S.talk += dt; const want = Math.max(rig.say, GZ.mood.v.jaw, rig.talking ? 0.36 * Math.abs(Math.sin(S.talk * 9)) * (0.6 + 0.4 * Math.sin(S.talk * 3.1)) : 0);
    S.jaw += (want - S.jaw) * Math.min(1, dt * 20); m.jaw.quaternion.setFromAxisAngle(_ax.set(1, 0, 0), -0.16 * S.jaw);
    /* the hands: closed on what they hold, and hung open a little when empty */
    for (const k of ['R', 'L']) {
      const want2 = rig.curl[k + 'x'] !== undefined ? rig.curl[k + 'x'] : held(rig.bones['hand' + k]) || (k === 'L' && held(rig.bones.foreL)) ? 1 : rig.curl[k] === 0.25 && rig.curl[k + 'e'] > 0 ? 0.25 + (rig.curl[k + 'c'] - 0.25) * rig.curl[k + 'e'] : rig.curl[k];
      /* an empty hand's fingers are not four of one: each is shut a little more than the one before it, from the first to the little one, and the thumb lies in beside them (Session 4204) */
      const fan = 'f' + k, h = 'h' + k; S[fan] += ((rig.curl[k + 'x'] === undefined && want2 < 0.9 ? rig.curl[k + 'e'] || 0 : 0) - S[fan]) * Math.min(1, dt * 14); S[h] += ((rig.curl[k + 'h'] || 0) - S[h]) * Math.min(1, dt * 14);
      const key = 'c' + k; S[key] += (want2 - S[key]) * Math.min(1, dt * 14); const c = S[key], sg = k === 'R' ? -1 : 1;
      m['finA' + k].quaternion.setFromAxisAngle(_ax.copy(PIPA), sg * 1.42 * c); m['finB' + k].quaternion.setFromAxisAngle(_ax.copy(PIPB), sg * 1.5 * c); m['finC' + k].quaternion.setFromAxisAngle(_ax.copy(PIPC), sg * 0.95 * c);
      if (S[fan] > 0.01) { const a = sg * S[fan] * Math.min(1, c * 4); m['finA' + k].quaternion.multiply(_q.setFromAxisAngle(_ax.set(0, 1, 0), 0.1 * a)); m['finB' + k].quaternion.multiply(_q.setFromAxisAngle(_ax, 0.16 * a)); m['finC' + k].quaternion.multiply(_q.setFromAxisAngle(_ax, 0.12 * a)); }
      m['thumb' + k].quaternion.setFromAxisAngle(tAxis[k], 0.95 * (rig.curl[k + 't'] ?? c + (S[h] - c) * S[fan])); if (S[fan] > 0.01) m['thumb' + k].quaternion.multiply(_q.identity().slerp(tLies[k], (0.75 + Math.min(0, S[h])) * S[fan])); const tc = 't' + k; S[tc] = (S[tc] || 0) + ((rig.curl[tc] || 0) - (S[tc] || 0)) * Math.min(1, dt * 14); if (S[tc] > 0.01) m['thumb' + k].quaternion.slerp(tOver[k], S[tc]);   /* (`Rt`, `Lt`: a thumb that lies along what the fingers go round; `tR`, `tL`: the thumb laid over what the hand is shut round, a rope or a rung; Session 4007) */
    }
    if (rig.farMesh && s.eye) { rig.root.getWorldPosition(_v); const far = _v.distanceTo(s.eye) > rig.farAt; rig.farMesh.visible = far; rig.mesh.visible = !far; }
  };
  rig.tick(0);
}
