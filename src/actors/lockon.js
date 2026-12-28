/* global THREE */
// What is locked on, and how it is changed (Session 3857; Michael, 28 Dec 2026: "Should some bosses or larger creatures have multiple lock-on
// options? Also, do we have a button to switch between locked on targets?"). The lock itself is as it was: `lock` takes the nearest before the view
// (`pickTarget`, actors/player.js) or lets go. This is what happens while it holds: a quick flick of the mouse or the right stick to one side, or the
// key `next`, goes to the next enemy on that side of the picture, or to the next PART of one that has parts. Asked for as `G.lock`; late (game/late-all.js).
//
// AN ENEMY WITH PARTS gives itself `f.parts`, a list made once, one row for each part that is worth choosing:
//     { id, what, at(out) }    `what` is a word for whoever reads the code: it is never shown.
//                              `at` puts where the part is now in `out` (the world's numbers) and says true if it can be struck now, false if
//                              not just now (it is covered, or out of reach), and null if it is gone for good
// and, where it has a middle that is a choice beside them, `f.whole(out)`. Then wherever it works out what it is marked by (its `aimAt`) it asks
// `G.lock.chosen(f, out)` first: the row the hand has chosen, with `out` filled, or null, and then it does as it always did. So the first lock is
// the enemy's own, and what is chosen is what a blow, an arrow, a spell and the mark all go to, because they all read `aimAt`.
// Few should have any: only where which part is struck changes the fight, and more than one can be struck at a time.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Flick } from '../core/flick.js';
import { Zones } from '../world/collide.js';
import { S, knowLock } from '../game/state.js';
import { sat } from '../core/util.js';

/* `far`: how far off one may be chosen; `unmet`: and one that is not fighting you (`quiet`, below); `wide`: how far to the side of what is locked (radians); `same`: two nearer
   each other in the picture than this are not one beside the other; `keep`: seconds a chosen part may be out of reach and still be come back to; `calm`: seconds in
   which the hand's turn comes back to it after a change, so that the view goes over without being thrown past; `hold`: the part of a fast stroke
   the view takes while it may yet be a flick (once it is as fast as `quick`: no slow drag ever feels it), `back`: how fast it is given the rest; `hint`: when the small sign shows: so long
   after the lock, for so long, never sooner again, and `known` is how much of it is enough for good (a showing is one, a change of one's own three) */
export const LOCK = { far: 30, unmet: 14, wide: 1.5, parts: 1.9, same: 0.012, keep: 2.5, calm: 0.35, hold: 0.3, quick: 3200, back: 6, near: 6, hint: { after: 0.7, secs: 1.9, every: 25, known: 12 } };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), flick = new Flick();
const hides = (f) => f.ai !== 'fight' && (f.k?.unique || f.unique || f.type === 'mimic' || f.type === 'gargoyle');   /* asleep, or passing for a thing: the lock never tells on it */
const met = (f) => f.ai === 'fight';
/* is it in sight: from your eyes to its middle or its head, stopping short of its own body */
function seen(p, f) {
  const Z = Zones[p.zone], y = p.pos.y + 1.5; if (!Z) return false;
  for (const at of [f.centre(_a), f.headPos ? f.headPos(_b) : _a]) { const dx = at.x - p.pos.x, dy = at.y - y, dz = at.z - p.pos.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.max(0, l - f.radius - 0.3) / l; if (Z.sight(p.pos.x, y, p.pos.z, p.pos.x + dx * k, y + dy * k, p.pos.z + dz * k)) return true; }
  return false;
}
/* where a point stands across the picture, from the eye: radians to the right of the middle, behind counted too */
const across = (cam, q) => { const x = q.x - cam.pos.x, z = q.z - cam.pos.z, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); return Math.atan2(x * c - z * s, -x * s - z * c); };
const may = (p, f) => !f.dead && !f.gone && f.zone === p.zone && !hides(f) && f.ai !== 'flee';

export const Lock = {
  part: null, partT: 0, on: null, onT: 0, moveT: 9, hintT: 0, hintAt: -99, l: false, r: false, sidesT: 0, k: 0, clickT: 9, kept: 0, held: false, was: '',
  /* what the view takes of the hand's turn this frame (radians). Till a fast stroke is over nobody can say if it is a flick; with another to go to on
     that side the view takes a part of it, and the rest is given back at once if it was a drag. And for a moment after a change it takes less */
  turn(raw, dt) {
    if (!this.on || !G.player.target) { const k = this.kept; this.kept = 0; return raw + k; }
    if (this.held && flick.state === 'stroke' && flick.peak > LOCK.quick) { this.kept += raw * (1 - LOCK.hold); return raw * LOCK.hold; }
    const back = this.kept * (1 - Math.exp(-LOCK.back * dt)); this.kept -= back; return raw * sat(this.moveT / LOCK.calm) ** 2 + back;
  },
  /* the part the hand has chosen of an enemy that has parts, if it can be struck now, with `out` where it is */
  chosen(f, out = _c) {
    if (!this.part || !f.parts || !G.player || G.player.target !== f || this.on !== f) return null;
    const q = f.parts.find((x) => x.id === this.part), can = q ? q.at(out) : null; if (can) { this.partT = G.t; return q; }
    if (can === null || G.t - this.partT > LOCK.keep) this.part = null; return null;
  },
  /* everything there is to go to, but what is locked: { f, id, d }, `d` radians to the right of it (a minus: to the left) */
  round(p, cam) {
    const t = p.target, out = []; if (!t) return out; t.centre(_a); const a0 = across(cam, _a), put = (f, id, q, wide) => { let d = across(cam, q) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > LOCK.same && Math.abs(d) < wide) out.push({ f, id, d }); };
    if (t.parts) {
      /* the one that is marked: the hand's, or by itself the one its mark lies on */
      const all = [], m = _a.clone(); for (const q of t.parts) { const v = new V3(); if (q.at(v) === true) all.push({ id: q.id, v }); }
      if (t.whole) { all.push({ id: null, v: t.whole(new V3()) }); }
      let cur = this.chosen(t, _c) ? this.part : undefined; if (cur === undefined) { let b = 2.5; if (t.whole) cur = null; else for (const q of all) { const d = q.v.distanceTo(m); if (d < b) { b = d; cur = q.id; } } }
      for (const q of all) if (q.id !== cur) put(t, q.id, q.v, LOCK.parts);
    }
    /* while the one you have locked has not met you either, you are looking them over: any about as near as it will do */
    const quiet = met(t) ? LOCK.unmet : Math.max(LOCK.unmet, p.dist(t) + 4);
    for (const f of G.foes) { if (f === t || !may(p, f)) continue; const d = p.dist(f); if (d > (met(f) ? LOCK.far : quiet)) continue; const n = out.length; put(f, null, f.centre(_b), LOCK.wide); if (out.length > n && !seen(p, f)) out.length = n; }
    return out;
  },
  /* to the next on a side (1, the right); `turn`: past the last, round to the first */
  go(p, cam, side, turn) {
    const all = this.round(p, cam); let to = null; for (const q of all) if (q.d * side > 0 && (!to || q.d * side < to.d * side)) to = q;
    if (!to && turn) for (const q of all) if (!to || q.d * side < to.d * side) to = q; if (!to) return false;
    const was = p.target; p.target = to.f; this.on = to.f; this.part = to.id; this.partT = G.t; this.moveT = 0; this.kept = 0; this.sidesT = 0; p.armed = true; p.combatT = G.t;
    if (p.act && p.act.def.shot && !p.act.fired && p.act.aim === was) p.act.aim = to.f;   /* an arrow on the string goes to it too */
    say('ui_tick'); knowLock(3); G.emit('locked', to.f, to.id); return true;
  },
  /* what is locked has died: whoever is in the fight and nearest, before the view or close by, and in sight. Nobody who has not seen you from far off */
  after(p) {
    const cy = G.cam.yaw, fx = -Math.sin(cy), fz = -Math.cos(cy), can = [];
    for (const f of G.foes) { if (!may(p, f)) continue; const d = p.dist(f), dot = d > 0.01 ? ((f.pos.x - p.pos.x) * fx + (f.pos.z - p.pos.z) * fz) / Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) : 1; if (d > (met(f) ? p.lockReach(f) : LOCK.unmet) || dot < (d < LOCK.near && met(f) ? -0.5 : 0.2)) continue; can.push([d * (1.6 - dot) + (met(f) ? 0 : 100), f]); }
    can.sort((a, b) => a[0] - b[0]); for (const [, f] of can) if (seen(p, f)) { this.moveT = 0; return f; } return null;
  },
  /* once a frame, by the clock on the wall: a blow's stop does not slow a hand */
  update(dt, p, cam) {
    const t = p.target && !p.target.dead ? p.target : null, I = Input; this.moveT += dt; this.clickT = I.pressed('lock') ? 0 : this.clickT + dt;
    if (t !== this.on) { this.on = t; this.part = null; this.onT = 0; this.l = this.r = false; this.hintT = 0; } this.onT += dt;
    if (!t || !G.control || G.paused || G.talking || p.dead || p.rapt || cam.cut) { flick.clear(); this.held = false; this.k = 0; return; }
    /* a glider's mouse is a stick, and is left to fly by */
    const m = flick.mouse(dt, p.gliding ? 0 : I.lookX, p.gliding ? 0 : I.lookY, I.sens), s = flick.stick(dt, p.gliding ? 0 : I.padLook[0], p.gliding ? 0 : I.padLook[1]) || m;
    if (flick.state !== this.was) { this.was = flick.state; this.held = this.was === 'stroke' && this.round(p, cam).some((q) => q.d * flick.side > 0); }
    if (I.pressed('next')) this.go(p, cam, 1, true); else if (s && this.clickT > 0.2) this.go(p, cam, s, false);
    this.hint(dt, p, cam);
  },
  /* a very small sign beside the mark, on the side where there is another to go to: now and then, and no more once it is known */
  hint(dt, p, cam) {
    const H = LOCK.hint, on = this.hintT > 0; if (on) this.hintT -= dt; else if (this.onT > H.after && G.t - this.hintAt > H.every && S.c && (S.c.lockKnown || 0) < H.known && (this.sidesT -= dt) <= 0) { this.sidesT = 0.5; this.sides(p, cam); if (this.l || this.r) { this.hintT = H.secs; this.hintAt = G.t; knowLock(1); } }
    if (this.hintT > 0 && (this.sidesT -= dt) <= 0) { this.sidesT = 0.4; this.sides(p, cam); }
    this.k = this.hintT > 0 ? Math.min(1, this.hintT / 0.4, (H.secs - this.hintT) / 0.3) : 0;
  },
  sides(p, cam) { this.l = this.r = false; for (const q of this.round(p, cam)) if (q.d > 0) this.r = true; else this.l = true; },
};
G.lock = Lock;
