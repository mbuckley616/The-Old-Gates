// Her carpenter at a hole in her side (Session 4055; his note of 29 Dec 2026 on the crew): the word at the wheel says that without Gervase nobody but you can mend her at sea, so with him somebody can.
// While she is holed and he is of the crew he leaves what he is at, goes below and nails boards over it, a board in `EACH` seconds, one hole after another; the hole you are working on yourself is
// yours, and he takes the next. It is what you do there and no more (`Hull.nail`, world/hull.js), and with no hole in her he is where he always is. Not while raiders are at her side: then he is with
// the others at the table (world/crew-aboard.js). Asked for by `where` in world/sinking.js. Nothing of it is saved: a board that is on stays on, which is the hull's to keep.
import { G } from '../game/ctx.js';
import { hers } from '../game/crew.js';
import { S } from '../game/state.js';
import { wide } from './ship.js';
import { LF, SKIN } from './ship-below.js';

export const EACH = 11;
const st = { hole: null, place: null, t: 0, told: null };
const raided = () => !!(G.quayraid && G.quayraid.on) || !!(G.raid && G.raid.on && G.raid.phase !== 'hunt' && G.raid.phase !== 'away');
const H = () => G.hull, open = () => (H() && H().has && !H().sink.down ? H().holes() : []);
/* kneeling before it, near enough to reach the side */
const at = (q) => ({ ship: true, x: q.s * (wide(q.z, LF + 0.5) - SKIN - 0.78), y: LF, z: q.z, yaw: -q.s * Math.PI / 2, seat: 0.3, rest: 'kneel', does: G.crewmates.G_.hold.does, hits: true });
function pick() {
  const m = G.crewmates && G.crewmates.F.gervase; if (!m || !hers('gervase') || raided()) return null; const all = open(), yours = H() && H().work && H().work.q;
  if (st.hole && all.includes(st.hole) && st.hole !== yours) return st.hole; return all.find((q) => q !== yours) || null;
}
/* where he is wanted, or nothing: he is wherever he would be */
const where = () => { const q = pick(); if (q !== st.hole) { st.hole = q; st.place = q ? at(q) : null; st.t = 0; } return st.place || undefined; };
function tick(dt) {
  if (!G.started || !S.w) return; if (!st.hole) { if (!open().length) st.told = null; return; } const f = G.crewmates && G.crewmates.F.gervase, i = open().indexOf(st.hole); if (i < 0 || !f || f.place() !== st.place || f.busy()) return;
  if (st.told !== S.w) { st.told = S.w; if (!H().work) G.emit('note', 'Gervase is below, putting boards on her.'); }
  if ((st.t += dt) >= EACH) { st.t = 0; H().nail(i); }
}
G.actors.push({ id: 'crew:mends', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
G.crewmends = { at: where, st, EACH };
