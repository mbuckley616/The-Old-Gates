/* global THREE */
// A smith's iron (his note, 29 Dec 2026: "Bram should be hammering something on the anvil"; Session 4019). A bar held in tongs in the left hand: flat on the anvil under the hammer's face while it is struck, before
// them as it is carried, its end in the fire while it heats. It comes out of the fire yellow, is a dull red when it goes back, and is black at last if nobody heats it.
//   One of these is a smith's own: `prop('iron')` in a room (world/ironhaven-roomfolk-poses.js), `Irons` on a street (world/ironhaven-folk-crowd.js), and Bram's, who walks to his fire and back (`Errand`, below).
// It is drawn and nothing else: it has no floor, burns nobody (that is world/hotground.js, for what lies where a foot can come), and nothing about it is saved.
import { lambert, mergeGeos } from '../render/shared.js';
import { G } from '../game/ctx.js';
import { damp, dampAngle, sat, smooth } from '../core/util.js';
import { LANDS } from './hammering.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new QT(), _m = new THREE.Matrix4();
/* `thick`: the bar's height on the anvil, which is how much higher the hammer lands (`forging`, actors/hammering.js); `past`: how much of it lies beyond the blow; `long`, `reins`: of the bar and of the tongs */
export const IRON = { thick: 0.022, past: 0.075, long: 0.3, reins: 0.44, cools: 55, heats: 5 };
/* seven heats, black to yellow, shared by every smith there is: an iron wears the one it is at */
const HEATS = [[0.05, 0.035, 0.03], [0.16, 0.03, 0.012], [0.42, 0.05, 0.012], [0.85, 0.12, 0.02], [1.4, 0.27, 0.04], [2.0, 0.5, 0.08], [2.5, 0.85, 0.16]];
let geos = null, mats = null, dark = null;
function make() {
  const box = (x, y, z, px, py, pz, ry = 0) => new THREE.BoxGeometry(x, y, z).rotateY(ry).translate(px, py, pz), ink = (g, hex) => { const q = g.toNonIndexed(), n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; };
  const L = IRON.reins, t = IRON.thick, R = 0x3f4248, parts = [];
  /* the tongs: their mouth at the origin, shut on the bar, their reins back along +z to the fist and a hand beyond it */
  for (const e of [-1, 1]) parts.push(ink(box(0.011, 0.013, 0.09, e * 0.021, 0, -0.03), R), ink(box(0.012, 0.013, 0.07, e * 0.012, 0, 0.045, e * 0.3), R), ink(box(0.011, 0.012, L, -e * 0.012, 0, 0.07 + L / 2, -e * 0.02), R));
  parts.push(ink(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 8).translate(0, 0, 0.07), 0x8a8880));
  /* the bar: from the mouth forward along −z. Its near end is black, what is worked glows */
  const cool = IRON.long * 0.36, hot = IRON.long - cool;
  geos = { tongs: mergeGeos(parts), cold: ink(box(0.03, t, cool + 0.04, 0, 0, -cool / 2 + 0.02), 0x2a2220), hot: new THREE.BoxGeometry(0.034, t + 0.001, hot).translate(0, 0, -cool - hot / 2) };
  dark = lambert({ vertexColors: true }); mats = HEATS.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) }));
}
export class HotIron extends THREE.Group {
  constructor() {
    super(); if (!geos) make(); this.name = 'hot-iron'; this.heat = 1; this.tongs = new THREE.Mesh(geos.tongs, dark); this.bar = new THREE.Group(); this.hot = new THREE.Mesh(geos.hot, mats[6]); this.bar.add(new THREE.Mesh(geos.cold, dark), this.hot);
    this.tongs.castShadow = true; this.add(this.tongs, this.bar); this.t = null; this.was = null;
  }
  /* `how`: 'strike' on the anvil at `mark`, in the body's own measure; 'fire', 'dip' or 'bring' in the hand; 'lie' where it was left */
  lay(anim, how, mark) {
    const now = G.t, dt = this.t === null ? 0 : Math.min(1, Math.max(0, now - this.t)); this.t = now;
    this.heat = sat(this.heat + (how === 'fire' ? dt / IRON.heats : how === 'dip' ? -dt / 0.8 : -dt / IRON.cools)); this.hot.material = mats[Math.round(this.heat * 6)];
    this.grip(anim, how !== 'lie'); if (how === 'lie' || !anim) return;
    const root = anim.root, F = _a.set(0, -0.075, -0.005).applyMatrix4(anim.b.handL.matrixWorld);
    if (how === 'strike') {
      /* flat on the anvil, along the line from the fist; the tongs come down to its near end */
      const M = root.localToWorld(_b.set(mark[0], mark[1], mark[2])); M.y += IRON.thick / 2; _d.set(M.x - F.x, 0, M.z - F.z).normalize(); _c.copy(M).addScaledVector(_d, IRON.past - IRON.long);
      this.set(this.bar, _c, _d); _d.copy(_c).sub(F).normalize(); this.set(this.tongs, _c, _d);
      const k = (anim.t * 0.9) % 1, was = this.was; this.was = k; if (was !== null && was < LANDS && k >= LANDS && k - was < 0.3 && this.heat > 0.3 && G.fx && G.camera.position.distanceToSquared(M) < 500) { M.y += 0.02; G.fx.spark(M, 'block', Math.round(2 + 5 * this.heat)); }
    } else {
      this.was = null; _d.set(...(how === 'fire' ? [0.04, -0.45, -1] : how === 'dip' ? [0.05, -0.75, -1] : [0.12, -0.3, -1])).normalize().transformDirection(root.matrixWorld);
      _c.copy(F).addScaledVector(_d, IRON.reins * 0.78); this.set(this.bar, _c, _d); this.set(this.tongs, _c, _d);
    }
  }
  /* the fingers shut on the tongs, or let go */
  grip(anim, on) { const F = anim && (anim.rig.person && anim.rig.person.fig && anim.rig.person.fig.F || anim.rig); if (F && F.curl && this.shut !== on) { this.shut = on; F.curl.Lx = on ? 1 : undefined; } }
  /* a part put at a place in the world and turned to look along a way, whatever it hangs on */
  set(o, at, dir) {
    this.updateWorldMatrix(true, false); o.position.copy(at); this.worldToLocal(o.position); _m.copy(this.matrixWorld).invert(); _q.setFromRotationMatrix(_m.extractRotation(_m));
    /* level across, so that the bar lies on its flat */
    o.quaternion.setFromRotationMatrix(_m.lookAt(_b2.set(0, 0, 0), dir, UP)).premultiply(_q);
  }
  /* put down on the anvil and left */
  drop() { this.tongs.position.copy(this.bar.position); this.tongs.quaternion.copy(this.bar.quaternion); }
}
const _b2 = new V3(), UP = new V3(0, 1, 0);

/* a mark at an anvil's top, `top` metres over the floor, in the measure of a body `sc` times the common size: tall or short, they strike what is there */
const _on = [0, 0, 0];
export function onTop(mark, top, sc) { _on[0] = mark[0]; _on[1] = top ? top / (sc || 1) : mark[1]; _on[2] = mark[2]; return _on; }
/* the hands: at the fire, and with it carried */
export const atFire = (P, t) => { P.lw = 1; P.lh.set(-0.1, 1.28, -0.46 + 0.03 * Math.sin(t * 1.3)); P.rw = 0.9; P.rh.set(0.3, 0.88, -0.14); P.rd.set(0.05, -0.75, -0.66); P.lean = 0.14; P.head = -0.24; };
export const bringing = (P) => { P.lw = 1; P.lh.set(-0.24, 0.98, -0.36); P.head = -0.05; };
/* one hand holds it still on the anvil while he listens */
export const waiting = (mark) => (P) => { P.lw = 1; P.lh.set(mark[0] - 0.315, mark[1] + 0.16, mark[2] + 0.44); P.lean = 0.05; };

/* a smith on a street whose fire is behind them: turned to it for `at` of every `every` seconds. Their turn is by the clock, so that two at one street are not in step */
const TURNS = { every: 38, at: 8 };
export const Irons = {
  /* 0 at the anvil, 1 at the fire */
  turned(c) { return ((G.t + c.i * 7.3) % TURNS.every) > TURNS.every - TURNS.at; },
  step(c, mark) {
    if (!c.iron) { c.iron = new HotIron(); c.rig.root.add(c.iron); c.iron.heat = 0.4 + 0.6 * ((c.i * 0.37) % 1); }
    c.iron.visible = true; const there = !!c.st.gesture; c.iron.lay(c.anim, c.st.gesture === 'hammer' ? 'strike' : there ? 'fire' : 'bring', mark);
  },
};

/* Bram's own: his fire is five metres from his anvil, so he goes to it. `out(f, dt)` moves him and says what his hands do, or null while he is at the anvil; it goes only while nobody is near enough to be left standing */
const ERRAND = { works: 30, heats: 6.5, pace: 1.25, leave: 5 };
export class Errand {
  constructor(f, at, yaw) { this.f = f; this.at = at; this.yaw = yaw; this.t = 0; this.leg = 0; this.iron = new HotIron(); this.iron.visible = false; G.scene.add(this.iron); this.how = 'lie'; this.laid = false; }
  /* he is wanted: he stands where he is */
  get away() { return this.leg > 0; }
  out(dt, d) {
    const f = this.f; if (!this.leg) { this.t += dt; if (this.t < ERRAND.works || d < ERRAND.leave || f.day && f.day.soon(0.3)) return null; this.leg = 1; this.t = 0; }
    const T = this.leg === 3 ? f.home : { x: this.at[0], z: this.at[1], yaw: this.yaw }, dx = T.x - f.pos.x, dz = T.z - f.pos.z, l = Math.hypot(dx, dz); this.how = 'bring';
    if (this.leg !== 2 && l > 0.06) { f.yaw = dampAngle(f.yaw, l > 0.5 ? Math.atan2(-dx, -dz) : T.yaw, 6, dt); const v = Math.min(ERRAND.pace, l * 3 + 0.12); this.t += dt; f.vel.x = damp(f.vel.x, dx / l * v, 10, dt); f.vel.z = damp(f.vel.z, dz / l * v, 10, dt); if (this.t > 14) { f.pos.x = T.x; f.pos.z = T.z; } /* (stood in his way for so long that he is set down there) */ return bringing; }
    f.vel.x = f.vel.z = 0; f.yaw = dampAngle(f.yaw, T.yaw, 6, dt);
    if (this.leg === 1) { this.leg = 2; this.t = 0; } else if (this.leg === 3) { f.pos.x = T.x; f.pos.z = T.z; if (Math.cos(f.yaw - T.yaw) > 0.995) { this.leg = 0; this.t = 0; return null; } return bringing; }
    if (this.leg === 2) { this.t += dt; this.how = smooth(0.3, 0.9, this.t) > 0.5 ? 'fire' : 'bring'; if (this.t > ERRAND.heats) { this.leg = 3; this.t = 0; } return atFire; }
    return bringing;
  }
  draw(gesture) {
    const f = this.f, I = this.iron; I.visible = true; const how = this.leg ? this.how : gesture === 'hammer' || gesture && gesture !== 'talk' ? 'strike' : 'lie';
    if (how === 'strike') { this.laid = false; I.lay(f.anim, f.anim.b && f.st.gesture ? 'strike' : 'lie', f.mark); if (gesture !== 'hammer') I.was = null; } else if (how === 'lie') { if (!this.laid) { this.laid = true; I.drop(); } I.lay(f.anim, 'lie'); } else { this.laid = false; I.lay(f.anim, how); }
  }
  hide() { this.iron.grip(this.f.anim, false); this.iron.visible = false; this.leg = this.t = 0; }
}
