// The cold of The Spring (Session 3982; game/gatecast.js). Michael, 28 Dec 2026: "maybe instead of healing enemies it rapidly freezes them?" An enemy who stands in
// it grows colder, and slower with it; at the last step of Arcana one who is cold through is frozen solid.
//   Cold.chill(f, dt, q)   it stands in the cold for `dt`. q: { cold: seconds until it is cold through, slow: how much of its pace is gone then, solid: whether it is then ice }. The ice is the spell's, `q` itself, and holds until
//                          it is over (his, 29 Dec 2026, Session 4065: "Enemies should continue to be frozen once they become frozen, while the spring is active")
//   Cold.over(q)           the spell is over: the ice lets go of each in a second or two, from the head down, a little apart
//   Cold.on(f)             how cold it is, 0 to 1; Cold.solid(f) true while it is ice
//   Cold.clear()           all of it gone at once: a rest, another telling
// What is cold stays so a while after it is out, and thaws. One who is ice does nothing until the ice lets go or a blow breaks it. ANY blow does, and nothing else; it frees that one, and that blow does half
// again as much (`BREAK`): so it is worth saving the heaviest for it, and worth leaving the others as they stand. One who has been ice is not ice again for `AFTER` seconds, only slow.
// What is too big for it (a boss, a bear, a troll: `BIG`) is slowed, less than others are, and never held.
// It needs nothing of the schools (game/schools.js), whose own ice sleeps unless a move of theirs is had: this is laid over an enemy's `update`, as the slow it takes the place of was.
import { G, say } from './ctx.js';
import { clamp } from '../core/util.js';
import { Frost } from '../fx/frostfx.js';

export const COLD = { keep: 1.2, thaw: 0.4, break: 1.5, after: 5, big: 0.6, reel: 0.5, melt: 1.1, apart: 0.9 };
const NEVER = new Set(['gate-water', 'ice', 'icebound']);   /* what is made of cold water already */
const list = new Map();
export const isBig = (f) => !!f.boss || (f.mass || 1) >= 3 || f.type === 'bear' || f.type === 'troll' || f.type === 'warden';

function lay(f, c) {
  /* `had` is whatever stepped it by a way of its own when the cold came; the prototype's `update` otherwise. Once let go this is only a way through to that, whoever still holds it */
  const had = Object.hasOwn(f, 'update') ? f.update : null, own = (dt) => (had || Object.getPrototypeOf(f).update).call(f, dt);
  c.had = had; c.fn = (dt) => {
    if (list.get(f) !== c || f.dead) return own(dt);
    if (!c.ice || f.zone !== G.zone) return own(dt * (1 - c.slow * c.k));
    f.vel.set(0, 0, 0); f.act = null; f.block = false; f.tickBody(dt);
  }; f.update = c.fn;
}
function off(f, c) { list.delete(f); if (f.update === c.fn) { if (c.had) f.update = c.had; else delete f.update; } melt(f, c); Frost.off(f); }
function freeze(f, c) {
  c.ice = 1; c.run = 0; c.k = 1; f.act = null; f.block = false; f.iframe = false; f.release?.(); f.vel.set(0, 0, 0); f.mode = 'move'; f.hpShown = G.t;
  const soft = Object.hasOwn(f, 'soft') ? f.soft : null; c.soft = soft; f.soft = c.softer = (def) => (soft ? soft(def) : 1) * (c.ice ? COLD.break : 1);
  Frost.freeze(f); say('ice_form', f.pos);
}
/* the ice is off it, however that came about */
function melt(f, c) { if (!c.softer) return; if (f.soft === c.softer) { if (c.soft) f.soft = c.soft; else delete f.soft; } c.softer = null; c.ice = 0; c.run = 0; c.after = G.t + COLD.after; }

export const Cold = {
  on: (f) => list.get(f)?.k || 0,
  solid: (f) => !!list.get(f)?.ice,
  chill(f, dt, q) {
    if (f.dead || f.gone || NEVER.has(f.type) || NEVER.has(f.kind)) return; let c = list.get(f); if (!c) { list.set(f, c = { k: 0, ice: 0, after: 0, at: 0, slow: 0, by: null, run: 0, all: 1, crack: 0 }); lay(f, c); }
    const big = isBig(f); c.at = G.t; c.slow = q.slow * (big ? COLD.big : 1); if (c.ice) return; const solid = q.solid && !big && G.t > c.after;
    c.k = Math.min(q.solid && !solid ? 0.85 : 1, c.k + dt / q.cold); c.by = q;
    /* heard as it climbs: twice, before the last of it */
    const n = c.k > 0.7 ? 2 : c.k > 0.3 ? 1 : 0; if (n > c.crack) say('ice_crack', f.pos, 0.5); c.crack = Math.max(c.crack, n);
    if (solid && c.k >= 1 && f.grounded !== false && !f.bowled) freeze(f, c);
  },
  update(dt) {
    if (!list.size) { Frost.update(dt); return; }
    for (const [f, c] of [...list]) {
      if (f.gone || f.zone !== G.zone) { off(f, c); continue; }
      if (f.dead) { if (c.ice) { Frost.shatter(f); say('ice_break', f.pos); } off(f, c); continue; }
      if (c.ice) { const was = Math.ceil(c.run / c.all * 4); if (c.run > 0 && (c.run -= dt) > 0) { if (Math.ceil(c.run / c.all * 4) !== was) say('ice_crack', f.pos, 0.6); } else if (c.run < 0 || (c.run === 0 && !c.by)) { melt(f, c); c.k = 0.6; Frost.thaw(f); say('ice_crack', f.pos, 0.9); f.mode = 'move'; f.cool = Math.max(f.cool || 0, 0.4); f.aggro?.(true); } }
      else if (G.t - c.at > COLD.keep) { c.k -= COLD.thaw * dt; c.crack = c.k < 0.25 ? 0 : c.crack; if (c.k <= 0) { off(f, c); continue; } }
      if (f.update !== c.fn && !f.bowled) lay(f, c);   /* something else has stepped it since, and is done */
      Frost.on(f, clamp(c.k, 0, 1), !!c.ice, c.run > 0 ? c.run / c.all : 1, dt);
    }
    Frost.update(dt);
  },
  over(q) { let i = 0; for (const c of list.values()) if (c.by === q) { c.by = null; if (c.ice && !(c.run > 0)) { c.all = c.run = COLD.melt + COLD.apart * ((i++ * 0.618 + 0.2) % 1); } } },
  clear() { for (const [f, c] of [...list]) off(f, c); Frost.clear(); },
};
/* a blow on one that is ice: it has done its half again (`soft`, asked in `strike`), the ice flies, and the one inside has its time back, and is cold still */
G.on('hit', (att, tgt) => { const c = list.get(tgt); if (!c || !c.ice) return; melt(tgt, c); c.k = 0.6; c.at = G.t; tgt.cool = Math.max(tgt.cool || 0, COLD.reel); Frost.shatter(tgt); say('ice_break', tgt.pos, 1.2); G.hitstop = Math.max(G.hitstop, 0.09); });
G.on('resting', () => Cold.clear());
