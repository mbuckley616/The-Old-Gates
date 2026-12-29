// Her carpenter at a hole in her side (Session 4055; his note of 29 Dec 2026 on the crew): the word at the wheel says that without Gervase nobody but you can mend her at sea, so with him somebody can.
// While she is holed and he is of the crew he leaves what he is at, goes below and nails boards over it, a board in `EACH` seconds, one hole after another; the hole you are working on yourself is
// yours, and he takes the next. It is what you do there and no more (`Hull.nail`, world/hull.js), and with no hole in her he is where he always is. Not while raiders are at her side: then he is with
// the others at the table (world/crew-aboard.js). Asked for by `where` in world/sinking.js. Nothing of it is saved: a board that is on stays on, which is the hull's to keep.
import { G } from '../game/ctx.js';
import { hers } from '../game/crew.js';
import { S } from '../game/state.js';
import { SMALL, lifted, swing } from '../actors/hammering.js';
import { wide } from './ship.js';
import { LF, SKIN } from './ship-below.js';

export const EACH = 11;
const st = { hole: null, place: null, t: 0, told: null };
const raided = () => !!(G.quayraid && G.quayraid.on) || !!(G.raid && G.raid.on && G.raid.phase !== 'hunt' && G.raid.phase !== 'away');
const H = () => G.hull, open = () => (H() && H().has && !H().sink.down ? H().holes() : []);
/* stood before it, as near as you stand, three blows and a rest at the height of the board that is going on */
const HY = 1.08, CLOSE = 0.7, UPRIGHT = [-0.85, 1, 0.05], IN = [0, 0, -1], _at = [0.06, HY, -CLOSE + 0.05];
const nails = (P, t, c) => {
  const u = (t * 0.95) % 4, k = (c.beat = u < 3 ? u % 1 : -1), up = (c.lift = k < 0 ? 0.12 : lifted(k)), n = st.hole ? st.hole.k : 0; _at[1] = (HY + [-0.2, 0.2, 0][n % 3]) / c.sc; swing(P, SMALL, _at, IN, UPRIGHT, up, 0.24, 1.0); P.crouch = 0.05; P.lean = 0.42 - 0.08 * up; P.head = k < 0 ? -0.1 : 0.1;
  P.lw = 1; P.lh.set(-0.26, _at[1] + 0.02, -CLOSE + 0.13); if (k < 0) P.tilt = 0.25;
};
const at = (q) => ({ ship: true, x: q.s * (wide(q.z, LF + HY) - SKIN - CLOSE), y: LF, z: q.z, yaw: -q.s * Math.PI / 2, does: nails, turns: false, hits: true, hole: q });
function pick() {
  const m = G.crewmates && G.crewmates.F.gervase; if (!m || !hers('gervase') || raided()) return null; const all = open(), yours = H() && H().work && H().work.q;
  if (st.hole && all.includes(st.hole) && st.hole !== yours) return st.hole; return all.find((q) => q !== yours) || null;
}
/* where he is wanted, or nothing: he is wherever he would be */
const where = () => { const q = pick(); if (q !== st.hole) { st.hole = q; st.place = q ? at(q) : null; st.t = 0; } return st.place || (G.lesson && G.lesson.stands() && hers('gervase') && !raided() ? G.crewmates.G_.wheel : undefined) /* (the first day out: game/firstday.js) */; };
function tick(dt) {
  /* the length of timber he has before him on deck stays on deck */
  { const f = G.crewmates && G.crewmates.F.gervase; if (f && f.c.nail) f.c.nail.scale.setScalar(f.place() && f.place().hole ? 1e-4 : 1); }
  if (!G.started || !S.w) return; if (!st.hole) { if (!open().length) st.told = null; return; } const f = G.crewmates && G.crewmates.F.gervase, i = open().indexOf(st.hole); if (i < 0 || !f || f.place() !== st.place || f.busy()) return;
  if (st.told !== S.w) { st.told = S.w; if (!H().work) G.emit('note', 'Gervase is below, putting boards on her.'); }
  if ((st.t += dt) >= EACH) { st.t = 0; H().nail(i); }
}
G.actors.push({ id: 'crew:mends', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
G.crewmends = { at: where, st, EACH };
