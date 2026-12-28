/* global THREE */
// What Hearthwick's people have in common (Session 3962; world/sorcha.js, aoife.js, hild.js, godric.js, ninth.js): one who keeps the hours of a day and goes in at a
// door at the end of it, small things made of a few shapes, and a thing held between two hands. A thing held is laid at the hands after the body has been drawn, so
// it never leaves them, and the hands are put where its sides are, so they do not go through it.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Talk } from '../game/quests.js';
import { Ride } from '../game/ride.js';
import { sitting } from '../actors/sitting.js';
import { lambert, mergeGeos } from '../render/shared.js';
import { STALLS } from './hearthwick.js';
import { heightAt } from './land.js';

const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color();
export const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const floorAt = (x, z, up = 1.2) => G.Zones.deepwood.groundAt(x, z, heightAt(x, z) + up);
/* [geometry, colour] in one mesh */
export const thing = (parts, o = {}) => { const m = new THREE.Mesh(mergeGeos(parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = _c.set(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), lambert({ vertexColors: true, ...o })); m.castShadow = true; return m; };
export const box = (x, y, z, a = 0, b = 0, c = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(x, y, z).rotateZ(rz).rotateY(ry).translate(a, b, c);
export const drum = (r0, r1, h, a = 0, b = 0, c = 0, n = 12) => new THREE.CylinderGeometry(r1, r0, h, n).translate(a, b, c);
/* held between the two hands, turned as the body is: `up`, `fore` metres from the middle of them */
export function between(f, m, up = 0, fore = 0, turn = 0) { const b = f.rig.bones; b.handR.getWorldPosition(_a); b.handL.getWorldPosition(_b); m.position.copy(_a).add(_b).multiplyScalar(0.5); m.position.x -= Math.sin(f.yaw) * fore; m.position.z -= Math.cos(f.yaw) * fore; m.position.y += up; m.rotation.set(0, f.yaw + turn, 0); m.visible = f.rig.root.visible; }
export function inHand(f, m, bone, up = 0, turn = 0) { f.rig.bones[bone].getWorldPosition(m.position); m.position.y += up; m.rotation.set(0, f.yaw + turn, 0); m.visible = f.rig.root.visible; }
/* a point of the body's own frame (x right, −z before it), in the world */
export const about = (f, x, y, z, out = new THREE.Vector3()) => out.set(x, 0, z).applyAxisAngle(UP, f.yaw).add(f.pos).setY(f.pos.y + y);

/* `o`: name, title, start [x, z], where() answers a place of `sitting`; a place with `in` is indoors: walked to, and then they are gone from sight. `make(T)` builds what is
   theirs, once; `after(T, c)` each frame they are drawn or not; `away(T)` when nobody is near enough to see a thing changed */
export function resident(id, o) {
  const T = { id, folk: null, w: undefined, line: null, since: 0, g: null, near: 1e9 };
  const on = () => !!G.started && !G.opening && G.zone === 'deepwood' && STALLS.length > 8 && (!o.shown || o.shown());
  const add = (m) => { T.g.add(m); return m; };
  T.add = add; T.talks = () => Talk.id === id; T.e = () => G.t - T.since;
  function tick() {
    if (!G.started || G.opening || G.zone !== 'deepwood' || !G.builtOf || !G.builtOf.deepwood || STALLS.length < 9) return;
    if (!T.folk) {
      T.g = new THREE.Group(); T.g.name = 'hearthwick:' + id; (G.builtOf.deepwood.group || G.scene).add(T.g); if (o.make) o.make(T);
      const [x, z] = o.start; T.folk = sitting(id, { x, z, zone: 'deepwood', name: o.name, title: o.title || '', shown: on, where: () => (T.at = o.where(T)), during: (n, c, f) => { if (T.line !== n) { T.line = n; T.since = G.t; } return o.during ? o.during(n, T, f) : null; } });
      T.folk.after = (c) => { const f = T.folk; if (!T.talks()) T.line = null; if (T.at && T.at.in && Math.hypot(f.pos.x - T.at.x, f.pos.z - T.at.z) < 0.35) f.rig.root.visible = false; if (T.at && (T.at.in || T.at.mute)) f.mute = true; T.vis = f.rig.root.visible; if (o.after) o.after(T, c); };
    }
    const p = G.player.pos, d = Math.hypot(p.x - o.start[0], p.z - o.start[1]); T.near = d;
    if (T.w !== S.w) { T.w = S.w; if (o.away) o.away(T); T.folk.settle(); } else if (d > (o.sight || 60) && o.away) o.away(T);
    if (!on() || !T.folk.rig.root.visible) { T.vis = false; if (o.after) o.after(T, T.folk.c); }
  }
  const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
  G.on('wicktown', () => { if (T.folk) { if (o.away) o.away(T); T.folk.settle(); } });
  return T;
}
