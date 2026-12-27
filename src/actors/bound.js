/* global THREE */
// Bound in a web (Session 3463), and pinned under a spider (Session 3496: `bracedPose`, below), after Michael's verdict on the spiders of Session 3449, 23 Dec 2026: "Mechanically
// sound, but the ragdoll causes the player model to go limp and flop around, which isn't what should happen - the mesh
// should be rigid and thrashing while the player is clicking, and the webbing around the player should be attached to
// the player - there's a lot of overlapping / the webbing does not move with the player / the player moves too much
// while it's on them."
/* Two things, and no rule of play in either: the rules of being bound are actors/taken.js's (`bind`, `pull`, `loose`)
   and the spider's (actors/spider.js).
   `boundPose` is how a bound body is drawn (actors/anim.js calls it in place of the limp body, while one that is held
   carries a `bound` meter): one piece, the arms down at the sides and the legs together, standing where it is hung or
   toppled onto its back where it is dragged (`lay`, which the taker sets on the state, 0 upright to 1 lying; `face`,
   the way it is turned when upright). It does not swing. Each press that works the binding (`bound.last`, `bound.n`)
   is a strain against it that is seen: the trunk wrenched to one side and then the other, the back arched, the head
   thrown back, the shoulders forced out against the turns, a kick of both legs together; harder as the meter nears
   full, and over in a third of a second.
   `Wrap` is the webbing itself: three shells and their turns of thicker silk, made to the body's own measure and
   hung on the bones they bind (the chest's on the chest, the waist's on the spine, the legs' on the hips), so that
   they move exactly as those move and never beside them. The arms are inside it. It swells with each strain, thins
   as the meter fills, and its stays (lines from the chest to points the taker names: the bark it is tied to) stretch
   with every strain and part when it breaks. */
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { damp, dampAngle, clamp, TAU } from '../core/util.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _h = new V3(), _o = new V3(), _a = new V3(), _b = new V3(), _c = new V3();
/* how a strain goes: `secs` it lasts, how much of one is there with the meter empty (`least`) */
export const STRAIN = { secs: 0.34, least: 0.4, twist: 0.55, arch: 0.3, head: 0.5, kick: 0.22, swell: 0.1, sway: 0.16 };
/* 0..1 and a signed swing, of the strain a press began: both fall away over STRAIN.secs */
export function strainOf(b) {
  if (!b) return [0, 0];
  const t = G.t - b.last; if (t < 0 || t > STRAIN.secs) return [0, 0];
  const u = t / STRAIN.secs, env = Math.sin(Math.min(1, u * 3.2) * Math.PI / 2) * (1 - u) * (1 - u) * 2.2, a = Math.min(1, env) * (STRAIN.least + (1 - STRAIN.least) * b.v);
  return [a, a * (b.n % 2 ? 1 : -1)];
}
/* the body of one bound and held, drawn: `an` an animator of a person (actors/anim.js), `s` what it was told this frame */
export function boundPose(an, dt, s) {
  const d = s.limp, b = an.b, root = an.root, rest = an.rig.rest, sc = an.scale || 1, bd = d.bound, [A, S] = strainOf(bd);
  /* every bone as it was made: upright, arms straight down the sides, legs together. Then the strain */
  for (const k in b) { const bn = b[k]; if (bn && bn.isBone) bn.quaternion.identity(); }
  b.hips.position.copy(rest.hips);
  const w = Math.sin((G.t - (bd ? bd.last : 0)) * 41) * A, br = Math.sin(an.t * 2.1) * 0.012;
  b.spine.rotation.set(-STRAIN.arch * A + br, S * STRAIN.twist + w * 0.06, S * 0.07);
  b.chest.rotation.set(-STRAIN.arch * 0.6 * A, S * STRAIN.twist * 0.7, -S * 0.09);
  b.neck.rotation.set(-STRAIN.head * 0.5 * A, -S * 0.3, 0); b.head.rotation.set(-STRAIN.head * 0.5 * A + Math.sin(an.t * 1.3) * 0.03, -S * 0.25 + Math.sin(an.t * 0.7) * 0.06, S * 0.1);
  /* the shoulders forced out against the turns, a hand's breadth, and the forearms with them */
  b.armR.rotation.z = 0.1 * A; b.armL.rotation.z = -0.1 * A; b.foreR.rotation.x = b.foreL.rotation.x = -0.12 * A;
  b.thighR.rotation.x = b.thighL.rotation.x = -STRAIN.kick * A + w * 0.05; b.shinR.rotation.x = b.shinL.rotation.x = STRAIN.kick * 1.6 * A;
  b.footR.rotation.x = b.footL.rotation.x = 0.5;   /* the feet hang, toes down */
  /* how it is turned: toppled onto its back where it is dragged, its head to what drags it; upright where it is hung */
  const by = d.by, pin = d.pin;
  d.layK = damp(d.layK === undefined ? (d.lay || 0) : d.layK, d.lay || 0, 5, dt);
  if (by && by.pos) { _h.set(by.pos.x - pin.x, 0, by.pos.z - pin.z); if (_h.lengthSq() < 0.04) _h.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)); _h.normalize(); } else _h.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
  const lieYaw = Math.atan2(_h.x, _h.z), want = d.layK > 0.5 || d.face === undefined ? lieYaw : d.face;
  d.yawK = d.yawK === undefined ? want : dampAngle(d.yawK, want, 6, dt);
  /* tipped back by a quarter turn about the axis across its shoulders, after it is turned to face away from the pull */
  _qy.setFromAxisAngle(UP, d.yawK); _q.setFromAxisAngle(_a.set(1, 0, 0), d.layK * Math.PI / 2 * 0.96);
  root.quaternion.copy(_qy).multiply(_q);
  /* and the whole of it wrenched about the point it hangs by, as one piece */
  root.quaternion.multiply(_q.setFromEuler(_e.set(-A * STRAIN.sway * 0.5, 0, S * STRAIN.sway)));
  /* what was in the hands is under the silk, and so is the cloak (the body's owner hides that: `an.bound`) */
  for (const it of [an.item, an.shield, an.case, an.strap]) if (it) it.visible = false; an.bound = true;
  /* hung by the chest: the root is put where that leaves the chest on the pin, and the whole of it shudders a little with a strain */
  _o.set(0, rest.chest.y * sc, 0).applyQuaternion(root.quaternion);
  root.position.set(pin.x - _o.x + w * 0.02, pin.y - _o.y, pin.z - _o.z + S * 0.015);
  root.updateMatrixWorld(true);
}
/* Pinned under a spider (Session 3496; his words on the web hold for every hold a spider has: "the mesh should be rigid
   and thrashing while the player is clicking"): on their back where they fell, shoulders off the ground, both arms up
   against what is over them and the knees drawn up, and never still: they heave from side to side and shove, harder
   for a third of a second at each press of the attack (`down.shove`, set by the body's owner). The root stays the
   fight's own (turned about one axis); it is the hips that are laid back, so getting up blends from it bone by bone
   as it does from the limp body. Limp is for the dead. */
export const BRACE = { secs: 0.3, hips: 0.2 };
export function bracedPose(an, dt, s) {
  const d = s.limp, b = an.b, root = an.root, t = an.t, sh = d.shove === undefined ? 9 : G.t - d.shove, K = sh >= 0 && sh < BRACE.secs ? Math.sin((1 - sh / BRACE.secs) * Math.PI / 2) : 0;
  for (const k in b) { const bn = b[k]; if (bn && bn.isBone) bn.quaternion.identity(); }
  root.position.set(s.x, s.y, s.z); root.rotation.set(0, s.yaw, 0);
  const w1 = Math.sin(t * 8.3) * 0.6 + Math.sin(t * 13.1 + 1) * 0.4, w2 = Math.sin(t * 6.7 + 2) * 0.6 + Math.sin(t * 11.3) * 0.4, amp = 0.55 + 0.45 * K;
  b.hips.position.set(w1 * 0.03 * amp, BRACE.hips + 0.04 * K, 0.12);
  b.hips.rotation.set(Math.PI / 2 - 0.08, 0, w1 * 0.16 * amp);
  b.spine.rotation.set(-0.2 - 0.12 * K, w2 * 0.2 * amp, 0); b.chest.rotation.set(-0.16 - 0.1 * K, w2 * 0.16 * amp, -w1 * 0.08);
  b.neck.rotation.set(-0.3, -w2 * 0.25 * amp, 0); b.head.rotation.set(-0.25, -w1 * 0.3 * amp, w2 * 0.1);
  /* the arms up and out against it, pushing by turns; both together at a shove */
  const pr = 0.5 + 0.5 * Math.sin(t * 7.1), pl = 1 - pr, ext = (p) => Math.max(K, p * 0.6);
  b.armR.rotation.set(1.35 + 0.25 * ext(pr), 0, 0.28 + w1 * 0.06); b.foreR.rotation.set(1.1 - 0.9 * ext(pr), 0, 0);
  b.armL.rotation.set(1.35 + 0.25 * ext(pl), 0, -0.28 + w1 * 0.06); b.foreL.rotation.set(1.1 - 0.9 * ext(pl), 0, 0);
  b.handR.rotation.x = b.handL.rotation.x = -0.6;
  /* the knees up, the heels driving at the ground by turns */
  const kr = 0.5 + 0.5 * Math.sin(t * 5.3 + 1), kl = 1 - kr;
  b.thighR.rotation.set(0.95 + 0.35 * kr * amp, 0, 0.14); b.shinR.rotation.set(-1.5 + 0.5 * kr * amp, 0, 0);
  b.thighL.rotation.set(0.95 + 0.35 * kl * amp, 0, -0.14); b.shinL.rotation.set(-1.5 + 0.5 * kl * amp, 0, 0);
  root.updateMatrixWorld(true);
}
/* leaving it: the body's root is the fight's own again (actors/anim.js turns it about one axis only) */
export function unbound(an, s) { an.root.rotation.set(0, s.yaw, 0); an.started = false; an.bound = false; for (const it of [an.item, an.shield, an.case, an.strap]) if (it) it.visible = true; }

// ---- the webbing, on the body
const SILK = [0.84, 0.83, 0.76];
/* a shell about the body between two heights of a bone's own space: `rows` of [y, rx, rz], closed at neither end, with
   turns of thicker silk wound round it at a slant */
function shell(rows, turns, seed) {
  const seg = 14, pos = [], col = [], idx = [], nrm = [];
  let sd = seed; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  rows.forEach(([y, rx, rz], i) => { for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, k = 0.86 + 0.14 * Math.sin(y * 44 + a * 3 + seed) ** 2; pos.push(Math.cos(a) * rx, y, Math.sin(a) * rz); nrm.push(Math.cos(a), 0, Math.sin(a)); col.push(SILK[0] * k, SILK[1] * k, SILK[2] * k); } if (i) for (let j = 0; j < seg; j++) { const p = (i - 1) * (seg + 1) + j, q = i * (seg + 1) + j; idx.push(p, q, p + 1, p + 1, q, q + 1); } });
  /* the turns: flat ribbons a little proud of the shell, each a full round at its own slant */
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0], at = (y) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < y) i++; const A = rows[i], B = rows[i + 1], f = clamp((y - A[0]) / (B[0] - A[0] || 1), 0, 1); return [A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
  for (let t = 0; t < turns; t++) {
    const yc = y0 + (y1 - y0) * (t + 0.5) / turns, slant = (R() - 0.5) * 0.13, ph = R() * TAU, wide = 0.022 + R() * 0.02, base = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, y = clamp(yc + Math.sin(a + ph) * slant, y0, y1), [rx, rz] = at(y); for (const dy of [-wide, wide]) { pos.push(Math.cos(a) * (rx + 0.012), y + dy, Math.sin(a) * (rz + 0.012)); nrm.push(Math.cos(a), 0, Math.sin(a)); col.push(0.95, 0.94, 0.88); } }
    for (let j = 0; j < seg; j++) { const p = base + j * 2; idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
/* to a person's measure (actors/rig.js: shoulders 0.2 out at 1.435, hands 0.895, hips 0.98, knees 0.51), each in the
   space of the bone it hangs on: wide enough to take the arms in at the sides, and a hand clear of the body all round */
const PARTS = [
  /* shoulders to the bottom of the ribs, on the chest (1.27) */
  ['chest', [[-0.2, 0.3, 0.2], [-0.08, 0.315, 0.205], [0.06, 0.32, 0.2], [0.17, 0.3, 0.185], [0.25, 0.2, 0.15]], 4],
  /* the waist and the hands, on the spine (1.1) */
  ['spine', [[-0.3, 0.3, 0.19], [-0.16, 0.305, 0.2], [0, 0.3, 0.2], [0.1, 0.3, 0.2]], 3],
  /* the thighs to the ankles, on the hips (0.98): the legs are held together, and do not move in it */
  ['hips', [[-0.86, 0.13, 0.12], [-0.7, 0.16, 0.14], [-0.47, 0.18, 0.15], [-0.25, 0.24, 0.175], [-0.1, 0.29, 0.19]], 6],
];
export class Wrap {
  constructor(stays = 4) {
    this.mat = lambert({ vertexColors: true, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
    this.parts = PARTS.map(([bone, rows, turns], i) => { const m = new THREE.Mesh(shell(rows, turns, 11 + i * 7), this.mat); m.castShadow = true; m.frustumCulled = false; m.visible = false; return { bone, m }; });
    this.stays = []; const sg = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); this.stayMat = lambert({ color: 0xdcdacd });
    for (let i = 0; i < stays; i++) { const m = new THREE.Mesh(sg, this.stayMat); m.visible = false; m.frustumCulled = false; G.scene.add(m); this.stays.push(m); }
    this.rig = null; this.k = 0; this.held = [];
  }
  /* onto the bones of `o`'s body as it is now (a body is made again when what it wears changes) */
  on(o) {
    const rig = o && o.rig; if (!rig || !rig.bones || !rig.bones.chest) return false;
    if (this.rig !== rig) { this.off(); this.rig = rig; for (const p of this.parts) rig.bones[p.bone].add(p.m); }
    return true;
  }
  off() { for (const p of this.parts) { p.m.parent?.remove(p.m); p.m.visible = false; } for (const m of this.stays) m.visible = false; this.rig = null; this.held.length = 0; }
  /* each frame: `k` how much of it is on them (0 to 1: it is wound on and comes off), `bd` the meter, `anchors` the
     points its stays run to (or none) */
  update(o, k, bd, anchors) {
    if (k <= 0.02 || !this.on(o)) { if (this.rig) this.off(); return; }
    const [A] = strainOf(bd), v = bd ? bd.v : 0, sw = 1 + STRAIN.swell * A * (0.6 + 0.4 * v);
    for (const p of this.parts) { p.m.visible = true; p.m.scale.set(sw * (0.7 + 0.3 * k), 1, sw * (0.7 + 0.3 * k)); }
    this.mat.opacity = (0.5 + 0.46 * k) * (1 - 0.3 * v);
    /* the stays: from the chest's shell to where it is tied, thinner the further a strain draws them */
    const ch = _a.setFromMatrixPosition(this.rig.bones.chest.matrixWorld), n = anchors ? Math.min(anchors.length, this.stays.length) : 0;
    for (let i = 0; i < this.stays.length; i++) {
      const m = this.stays[i]; if (i >= n) { m.visible = false; continue; }
      const to = anchors[i], from = _b.copy(ch).addScaledVector(_c.subVectors(to, ch).setY(0).normalize(), 0.24); from.y += i < 2 ? 0.1 : -0.1;
      const l = from.distanceTo(to); if (l < 0.03) { m.visible = false; continue; }
      const r0 = this.held[i] || (this.held[i] = l), thin = clamp(r0 / l, 0.45, 1.2);
      m.visible = true; m.position.copy(from).lerp(to, 0.5); m.scale.set(0.008 * thin * (1 - 0.4 * v), l, 0.008 * thin * (1 - 0.4 * v)); m.quaternion.setFromUnitVectors(UP, _c.subVectors(to, from).multiplyScalar(1 / l));
    }
    this.k = k;
  }
  /* it breaks: the stays part where they are, with a puff of what they were */
  snap() {
    for (const m of this.stays) if (m.visible) { G.fx?.dust(m.position, 9); m.visible = false; }
    if (this.rig) { const c = _a.setFromMatrixPosition(this.rig.bones.chest.matrixWorld); G.fx?.dust(c, 26); c.y -= 0.6; G.fx?.dust(c, 18); }
    this.held.length = 0;
  }
  dispose() { this.off(); for (const p of this.parts) p.m.geometry.dispose(); this.mat.dispose(); for (const m of this.stays) m.parent?.remove(m); this.stays[0]?.geometry.dispose(); this.stayMat.dispose(); }
}
