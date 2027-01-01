// The four who sit by the old stones, or used to: the rules of them (Session 3830; docs/story/the-sitters.md and the-sitters-lines.md,
// approved by Michael, 27 Dec 2026). The words are game/sitters-words.js and no other place; who and what stands in the world is a file to a person
// (world/hodge.js), which comes to a table here through `sitter(...)`.
//   a talk        opens at the last of its `starts` that holds. What each condition MEANS is that person's `when`, keyed by the page's own words
//                 for it: one with no meaning written is an error as the game starts, never a line nobody hears.
//   `does`        what a node does as it is come to, `picks` what an answer does as it is given ('node: answer')
//   remembered    `S.c.sit`, one flat table, changed by `sit(k, v)` and nothing else: what was said to whom, and what each has been given
//   on the maps   a stone is on a map only once somebody has told you of it: `told(id)`, a row of `STONES`
// Nobody has to be met. The first act does not wait on any of this.
import { G } from './ctx.js';
import { S, give, take, count } from './state.js';
import { QUESTS, stage } from './quests.js';
import { MARKS } from '../world/layout.js';
import { REGIONS } from '../world/regions.js';

/* what is remembered of the four, by a flat name ('hodge:begun') */
export const sat = (k) => (S.c.sit || {})[k];
export function sit(k, v = true) { (S.c.sit || (S.c.sit = {}))[k] = v; }

/* the places somebody may tell you of. `at` is asked each time: a place still being built answers null and is not drawn */
export const STONES = {
  tower: { name: 'The Stone in the Sea', region: 'sea', at: () => MARKS.sitter_tower || null },
  camp: { name: 'Orla’s Camp', region: 'sea', at: () => MARKS.sitter_orla || null },
  fountain: { name: 'The Dry Fountain', region: 'coast', at: () => MARKS.sitter_fountain || null },
  falls: { name: 'Behind the Great Falls', region: 'coast', at: () => MARKS.sitter_falls || null },
};
export const told = (id) => sit('told:' + id);

/* ---- the talk */
const PEOPLE = {};
/* `words` is one of game/sitters-words.js; `when`, `does` and `picks` as above; `root` the names of the starts are the words' own */
export function sitter(id, { words, when, does = {}, picks = {} }) {
  const asks = (w, to) => { if (!w) return true; const f = when[w]; if (!f) throw new Error('sitters: ' + id + ' has no meaning for "' + w + '"'); return !!f(to); };
  /* every condition of the page has its meaning, and every meaning is of the page */
  const used = new Set(words.starts.map((s) => s[0])), N = words.nodes;
  for (const n in N) { for (const [w] of [...(N[n].tell || []), ...N[n].say]) used.add(w); for (const o of N[n].opts) if (o[2]) used.add(o[2]); }
  used.delete(''); for (const w of used) if (!when[w]) throw new Error('sitters: ' + id + ' has no meaning for "' + w + '"'); for (const w in when) if (!used.has(w)) throw new Error('sitters: ' + id + ' means "' + w + '", which nobody says');
  for (const n in does) if (!N[n]) throw new Error('sitters: ' + id + ' has no node ' + n);
  const last = (rows) => { let t = ''; for (const [w, s] of rows) if (asks(w)) t = s; return t; };
  const nodes = {};
  for (const n in N) {
    /* the words are chosen before the node does what it does, and stay as they were chosen: a thing given in a node does not change its own line */
    let say = '', tell = '';
    nodes[n] = [() => say, N[n].opts.map((o, i) => [o[0], o[1], o[2] ? () => asks(o[2], o[1]) : null /* (what the answer leads to: one condition, "you have not asked", is shared by several; Session 3901) */, picks[n + ': ' + i] || null]),
      () => { say = last(N[n].say); tell = (N[n].tell || []).filter(([w]) => asks(w)).map((r) => r[1]).join(' '); const wait = does[n] ? does[n]() : 0; return typeof wait === 'number' ? wait : 0; }, () => tell];
  }
  /* a start is `asks`ed from the last to the first: "the later in its list does" */
  const root = () => { for (let i = words.starts.length - 1; i > 0; i--) if (asks(words.starts[i][0])) return words.starts[i][1]; return words.starts[0][1]; };
  return (PEOPLE[id] = { id, root, nodes, words });
}

/* ---- the quests: exactly the page's words (its section 6). A stage's `obj` may be nothing: then no tracker is shown */
export function sitterQuest(id, q) { QUESTS[id] = q; }

/* ---- a stone that is on the map since somebody spoke of it: what a region's sheet and the small map draw over their ink (ui/panels.js, ui/hud.js) */
const marks = (region) => Object.keys(STONES).filter((k) => STONES[k].region === region && sat('told:' + k)).map((k) => { const at = STONES[k].at(); return at && { name: STONES[k].name, x: at.x, z: at.z }; }).filter(Boolean);

/* where the compass points for a mark of theirs (named 'sitter_…', with its `zone` and, if it is behind a door, its `room`): the place itself, or the
   way out of this region toward it, or nowhere (false) where no road goes there: an errand out at sea waits, and does not nag */
function gateTo(from, to) {
  const seen = new Set([from]), Q = (REGIONS[from].ways || []).map((w) => [w, w]);
  while (Q.length) { const [w, first] = Q.shift(); if (seen.has(w.to)) continue; seen.add(w.to); if (w.to === to) { const H = 1010, e = first.edge; return e === 'w' ? { x: -H, z: first.at } : e === 'e' ? { x: H, z: first.at } : e === 'n' ? { x: first.at, z: -H } : { x: first.at, z: H }; } for (const n of (REGIONS[w.to] && REGIONS[w.to].ways) || []) Q.push([n, first]); }
  return false;
}
function toward(key, m) {
  if (!/^sitter_/.test(key)) return null; const zone = m.zone || 'vale'; if (m.room && G.zone === m.room) return false;
  if (G.zone === zone) return m; if (!REGIONS[G.zone]) return null; return gateTo(G.zone, zone);
}

G.sitters = { toward, talk: (id) => PEOPLE[id] || null, marks, sat, sit, told, PEOPLE };
export const has = (id, n = 1) => count(id) >= n;
export { give, take, stage };
