/* global THREE */
// The Faolchú where his text puts it: in the burned village's square (backlog 5.7; Session 3690; docs/lore_canon.md, "Named
// antibodies"; docs/quest_writing.md, Q7, objective 1). The fight is all in actors/faolchu.js and the place in world/burned.js; this is
// what joins them: where it waits, how it is found and how it comes. It stands where the world has both flags, `burned` and `faolchu`,
// which its two jump-ins alone set (game/burnedjumps.js). Asked by faolchu.js as its place; the burnt farm is the other.
//
// HOW IT IS FOUND, by where you are and not by a clock, so that whoever walks slowly sees as much as whoever runs:
// - it is heard from the road, breathing, behind what is left of the inn;
// - you come down between the houses and it has walked out by the inn's corner and stands across your way in the smoke, with the
//   low sun behind it: a wolf, near enough. Then the two arms go up off its back;
// - it is gone behind the inn again. It comes when you are in the square, over the fallen gable.
import { G, say } from '../game/ctx.js';
import { angDelta, damp, dampAngle, smooth } from '../core/util.js';

/* the square's middle (SQUARE, world/burned.js) and the places it goes to: behind the inn, before its corner, behind it again, and
   where it runs from to clear the gable (GABLE there, 1.45 m high at (-44.6, 169.2)) */
const MID = { x: -41, z: 152 }, HOME = [-52, 180.5], SHOW = [-52.2, 162.5], BACK = [-50.5, 181], RUN = [-46.4, 178.5];
const NEAR = { heard: 98, out: 74, seen: 40, shy: 21, came: 11.5, met: 6.5 };

export const SQUARE = {
  shelter: true,   /* what stands in the square stops the fire that comes down on it (`burning`, faolchu.js) */
  row: () => ({ id: 'faolchu:0', kind: 'faolchu', x: HOME[0], z: HOME[1], yaw: 0 }),
  /* `K`: what faolchu.js lends: rouse, leap, line. True when it has done its step */
  stir(f, dt, tg, d, K) {
    const e = f.fa, still = () => { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); }, far = (x, z) => Math.hypot(tg.pos.x - x, tg.pos.z - z);
    const to = (q, sp) => { const l = Math.hypot(q[0] - f.pos.x, q[1] - f.pos.z); if (l < 0.6) { still(); return true; } f.steer(q[0], q[1], Math.min(sp, 1.5 + l * 1.6), dt); return false; };
    const o = e.out || (e.out = { st: 0, t: 0 }), go = (st) => { o.st = st; o.t = 0; }; o.t += dt; e.show = 0;
    const mid = far(MID.x, MID.z), quick = e.late > 1; if (mid > NEAR.heard && !quick) { still(); return; }
    if (!e.spoke && !quick) { e.spoke = true; K.line('stir'); say('fa_growl', f.pos, 1); }
    if ((e.breath -= dt) < 0) { e.breath = 2.4 + Math.random(); say('fa_breath', f.pos, 1); }
    /* whoever walks up to it, or is in the square already, has it at once */
    if (d < NEAR.met) return this.come(f, tg.pos.x, tg.pos.z, 0.6, K);
    if (o.st < 4 && (quick ? o.t > 2.2 : mid < NEAR.came)) { go(4); say('fa_howl', f.pos, 1); }   /* heard a second and more before it lands */
    if (o.st === 0) { still(); if (far(...SHOW) < NEAR.out) go(1); }
    else if (o.st === 1) { if (to(SHOW, 3.4)) go(2); }
    else if (o.st === 2) { /* across the road, and it does not move until you are near enough to see it */
      still(); f.yaw = dampAngle(f.yaw, 0.35, 5, dt); const l = far(...SHOW); if (!o.up && l < NEAR.seen && o.t > 0.8) { o.up = o.t; say('fa_joints', f.pos, 1); }
      const u = o.up ? o.t - o.up : 0; e.show = smooth(0.1, 1.1, u) * (1 - smooth(2.6, 3.2, u)); if (u > 3 || l < NEAR.shy) { e.show = 0; say('fa_growl', f.pos, 1); go(3); } }
    else if (o.st === 3) { if (to(BACK, 7.4)) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 4, dt); if (o.t > 14 && d < 30) go(4); }   /* (nor does it wait for ever on one who stands about near it) */
    else if (to(RUN, 9) || o.t > 4) { /* down before you, never on you: this one is to be seen coming */
      const x = tg.pos.x + (RUN[0] - tg.pos.x) * 0.3, z = tg.pos.z + (RUN[1] - tg.pos.z) * 0.3; this.come(f, x, z < 163 ? z : 163, 1.15, K); }
  },
  /* the square is its ground: it goes round you by the inner side and does not leave the round itself, so whoever follows it is kept
     in the middle of things. One who has run right out of it is gone after */
  hold(f, tg, q) {
    const x = tg.pos.x - MID.x, z = tg.pos.z - MID.z, l = Math.hypot(x, z); if (l < 5 || l > 24) return;
    const a = angDelta(Math.atan2(f.pos.z - tg.pos.z, f.pos.x - tg.pos.x), Math.atan2(-z, -x)); if (Math.abs(a) > 0.5) f.fa.strafe = a > 0 ? 1 : -1;
    const u = q.x - MID.x, v = q.z - MID.z, r = Math.hypot(u, v); if (r > 11) { q.x = MID.x + u / r * 11; q.z = MID.z + v / r * 11; }
  },
  /* how far it will go: from the middle of the square, since it waits well to one side of it */
  lost: (f) => Math.hypot(f.pos.x - MID.x, f.pos.z - MID.z) > 110,
  come(f, x, z, T, K) { f.fa.show = 0; f.yaw = Math.atan2(-(x - f.pos.x), -(z - f.pos.z)); K.leap(f, x, z, T); if (T < 1) say('fa_howl', f.pos, 1); K.rouse(f); f.air.first = true; },
};
