// Nobody of your crew says a thing twice (Session 4096; Michael, 29 Dec 2026: "Gervase just keeps asking me how it's steering"). Each has three things of their own to say, one each time you speak to them,
// one more for the first time she lies at a quay, and one at the table each night; and when all that is said, one short line for wherever the ship is (`MORE`, game/crew-words.js), and then there is no
// prompt to talk to them until she is somewhere else, or it is another day. It is laid over the talk that game/crew.js and game/crew-raid.js give them, and changes none of it: somebody who has still to
// be answered (Mildred and Wilf, while they wait to hear) is spoken to as often as you like.
//   what is kept: `S.c.sit`, '<id>:said', a word for each: the last place and day their quay line, their table line and their line for the place were said
import { G } from './ctx.js';
import { S } from './state.js';
import { Talk } from './quests.js';
import { MORE } from './crew-words.js';
import { atSupper, hers, tiedAt } from './crew.js';
import { sat, sit } from './sitters.js';
import './crew-raid.js';

const OWN = 3, said = (id) => ({ quay: '', table: 0, more: '', n: 0, ...(sat(id + ':said') || {}) }), keep = (id, o) => sit(id + ':said', { ...said(id), ...o });
/* where she is, as one word: a new one is a reason to say something */
export function where() { const h = G.sky.hour; return (G.fogK || 0) > 0.4 ? 'fog' : h >= 20 || h < 5.5 ? 'night' : tiedAt() || 'sea'; }
const key = () => where() + ':' + S.w.day, pool = (id) => { const w = where(); return MORE[id][w] || (w === 'sea' ? MORE[id].sea : MORE[id].quay); };
/* which of their nodes they would begin with now, or null: all is said */
export function left(id) {
  const s = said(id); if (atSupper()) return s.table !== S.w.day ? 'table' : null; if (tiedAt() && s.quay !== tiedAt() + ':' + S.w.day) return 'quay';
  if ((Number(sat(id + ':days')) || 0) < OWN) return 'day'; return s.more !== key() ? 'more' : null;
}
const wired = new Set();
function wire(id) {
  const P = G.sitters.PEOPLE[id + '_crew']; if (!P) return; wired.add(id); const root = P.root, B = [['(You leave.)', null]]; let line = MORE[id].sea[0], cook = id === 'idir', M = cook ? [['What’s for supper?', 'menu'], ...B] : B;
  for (const n of ['quay', 'table']) { const was = P.nodes[n][2]; P.nodes[n][2] = () => { keep(id, n === 'quay' ? { quay: tiedAt() + ':' + S.w.day } : { table: S.w.day }); return was(); }; }
  P.words = { ...P.words, nodes: { ...P.words.nodes, more: { say: [['', line]], opts: M } } };
  P.nodes.more = [() => line, M, () => { const l = pool(id), s = said(id); line = l[s.n % l.length]; keep(id, { more: key(), n: s.n + 1 }); return 0; }, () => ''];
  /* (one of hers, and aboard: Wilf at his stall ashore is not) */
  P.root = () => (hers(id) ? left(id) || (cook ? 'menu' : 'more') : root());
}
/* nothing to say, no prompt. They still look at you as you come up */
function hush(id) { const f = G.crewmates && G.crewmates.F[id]; if (!f || f.quieted) return; f.quieted = true; const was = f.sits; f.sits = (dt, d) => { was(dt, d); if (hers(id) && !(id === 'idir' && !atSupper()) /* (the cook can always be asked for another supper: game/meals.js) */ && !(Talk.id && Talk.npc === f) && !left(id)) f.mute = true; }; }
G.actors.push({ id: 'crew:quiet', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: () => { if (!G.started || !S.w || !G.sitters) return; for (const id in MORE) { if (!wired.has(id)) wire(id); hush(id); } } });
G.crewQuiet = { left, where };
