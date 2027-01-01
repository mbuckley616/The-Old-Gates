// A conversation the writers' room has drafted, played as it stands in its file (Session 3431).
// The drafts are trees in docs/story/talk/, the files the control room's Dialog tab shows. This module reads one and
// hands the game's talk (Talk.play, game/quests.js) a tree made of it. No line of talk is written here, and none is in
// the game's own table: every word that is said is fetched from the draft, so a change of his to a draft's wording is
// what the link plays the next time, with nothing to copy. What is here is only what a file cannot hold: what each
// `when` of a draft means in the game (WHEN), what a choice makes the meeting remember (picked), and the two things a
// line leaves open in square brackets (your name, and how many times you have died).
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';

/* What a meeting knows, and what it remembers. Nothing of it is saved: these are drafts on a link.
   asked: the voice asked you what you wanted on the first morning.  want: what you told it (one of the opening's ids),
   or what you have told him tonight, late.  gates: you broke a gate.  deaths: how often you have died.
   ash: you have thrown the village at him.  justAsh: and he has only now answered it.  got: 'yes', 'no', 'else' or
   'late'.  now: what you want instead ('answer', 'book', 'alone', or one of the four).  late: he asked you tonight.
   watch: he may watch (true), he keeps away (false), not yet asked (null).  silent: you gave him no answer.
   page: he left you a page at the table.  from: the node the last choice was made in (what is told as a node is
   come to can turn on where you have come from; Session 3445). */
export const meeting = (o = {}) => ({ asked: !!o.want, want: o.want || '', gates: o.gates !== false, deaths: o.deaths | 0, ash: false, justAsh: false, from: '', got: null, now: null, late: false, watch: null, silent: false, page: false });

const wanted = (k) => (M) => M.want === k, other = (k) => (M) => M.want !== k, T = () => true;
/* every `when` the two drafts use, word for word, and what it asks. One that is not here is told to the console,
   kept in `unknown`, and taken as true (the `jumps` suite checks that there are none) */
export const WHEN = {
  '': T,
  'Before he speaks: what you see': T,
  '(his own line, from the old meeting)': T,
  'You were never asked (you skipped the opening)': (M) => !M.asked,
  'You were never asked': (M) => !M.asked,
  'You were asked at the opening': (M) => M.asked,
  'You were asked what you wanted': (M) => M.asked,
  'You broke neither gate': (M) => !M.gates,
  'You have just told him he burned Ashenmoor, and you were never asked (you skipped the opening)': (M) => M.justAsh && !M.asked,
  'You have just told him he burned Ashenmoor': (M) => M.justAsh,
  'You have not said this yet': (M) => !M.ash,
  'You said you wanted breakfast': wanted('breakfast'),
  'You said you wanted to go home': wanted('home'),
  'You said you wanted to pay a debt': wanted('debt'),
  'You said you wanted to know who put you here': wanted('who'),
  'You said something other than to go home': other('home'),
  'You said something other than to pay a debt': other('debt'),
  'You said something other than to know who put you here': other('who'),
  'You said something other than breakfast': other('breakfast'),
  'You said you want him to answer for Ashenmoor': (M) => M.now === 'answer',
  'You said you want to know what’s in the book': (M) => M.now === 'book',
  'You said you want him to leave you alone': (M) => M.now === 'alone',
  'You now want to see him answer for Ashenmoor': (M) => M.now === 'answer',
  'You now want breakfast': (M) => M.now === 'breakfast',
  'You were never asked, and you have just said breakfast': (M) => M.late && M.want === 'breakfast',
  'You were never asked, and you have just told him what you want': (M) => M.late,
  'You just said breakfast': (M) => M.late && M.want === 'breakfast',
  'You have never died': (M) => M.deaths === 0,
  'You have died exactly once': (M) => M.deaths === 1,
  'You have died at least once': (M) => M.deaths >= 1,
  'You have died at least twice': (M) => M.deaths >= 2,
  'You said nothing': (M) => M.silent,
  /* where you have just come from: what he is told to do as a node is come to turns on it (Session 3445) */
  'You have just said yes': (M) => M.from === 'yes',
  'You have just said no': (M) => M.from === 'no',
  'He has just written down a new want': (M) => M.from === 'new' || M.from === 'writ',
  'You have just told him what you want, late': (M) => M.from === 'noted',
};
export const unknown = [];
const holds = (when, M) => { const f = WHEN[when || '']; if (f) return f(M); if (!unknown.includes(when)) { unknown.push(when); console.warn('a draft’s `when` that nothing here knows: ' + when); } return true; };

/* which want an answer names, by a word of it that a rewording is likely to keep */
const KEYS = [['answer for ashenmoor', 'answer'], ['book', 'book'], ['alone', 'alone'], ['home', 'home'], ['debt', 'debt'], ['who put', 'who'], ['breakfast', 'breakfast']];
export const wantOf = (label) => { const l = label.toLowerCase(); for (const [w, k] of KEYS) if (l.includes(w)) return k; return null; };
const FOUR = ['home', 'debt', 'who', 'breakfast'];

/* what a choice makes the meeting remember: by where it was made and where it leads, never by its words */
export function picked(M, nid, o) {
  M.from = nid;
  M.justAsh = nid === 'cost' && !!o.next;
  if (o.to === 'ash') M.ash = true;
  if (o.to === 'yes') M.got = 'yes'; else if (o.to === 'no') M.got = 'no';
  const k = o.act || o.next ? null : wantOf(o.label);
  if (nid === 'else' && k) { M.now = k; M.got = 'else'; }
  else if (!M.asked && !M.late && FOUR.includes(k) && o.to !== 'ash') { M.want = k; M.late = true; M.got = 'late'; }
  if (nid === 'watch') { M.watch = o.to !== 'away'; M.silent = !!o.act; }
}

/* a count as he would say it: in words to twenty, in figures past that */
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
export function filled(text, M) {
  return text.replace(/\[your name\]/g, S.c.name || 'Wanderer').replace(/\[how many times you have died\]/g, (m, at) => { const w = WORDS[M.deaths] || String(M.deaths); return at === 0 || /[.!?]\s*$/.test(text.slice(0, at)) ? w[0].toUpperCase() + w.slice(1) : w; });
}

const kept = {};
/* the draft's file, fetched once. The path is the page's own: Pages serves the game under /The-Old-Gates/ */
export function loadDraft(id) { return kept[id] || (kept[id] = fetch('docs/story/talk/draft-' + id + '.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('the draft ' + id + ' could not be read: ' + r.status); return r.json(); })); }

/* The draft as a tree the game's talk plays. `on` is what the scene wants to hear of: on.enter(nid, node) as a node
   is come to (it may answer with the seconds that what is told there takes to show), on.pick(nid, o) once a choice has
   been remembered. The first `tell` of a node whose `when` holds is what is told, in italics and never as a choice. The first line of a node whose `when` holds is the
   one said; a choice is offered where its `when` holds */
export function treeOf(d, M, on = {}) {
  const nodes = {};
  for (const nid in d.nodes) {
    const n = d.nodes[nid];
    nodes[nid] = [
      () => filled((n.say.find((s) => holds(s.when, M)) || { text: '' }).text, M),
      n.opts.map((o) => [o.label, o.to, () => holds(o.when, M), () => { picked(M, nid, o); if (on.pick) on.pick(nid, o); }]),
      () => (on.enter ? on.enter(nid, n) : 0),
      /* what is told as the node is come to: the panel's italics, and what the scene shows (Session 3445) */
      () => told(n, M),
    ];
  }
  return { id: 'draft', name: '', title: '', still: true /* a scene, played as it is written: its lines move him about the table (Talk, game/quests.js; Session 4165) */, root: () => (d.starts.find((s) => holds(s.when, M)) || d.starts[0]).to, nodes };
}

/* what a node tells as it is come to (`tell`, rows as `say` has them), or nothing */
export const told = (n, M) => filled(((n.tell || []).find((s) => holds(s.when, M)) || { text: '' }).text, M);

/* Draft A's pages (its node `count` lists them among what it does, each between ‘ and ’): the line for what you told
   him, with the number of the death put in, or the number alone where the draft has no line for that answer yet */
export function pageOf(d, M, n) {
  let lines = []; for (const nid in d.nodes) for (const t of d.nodes[nid].does || []) { const m = t.match(/‘[^’]*\[number\][^’]*’/g); if (m && m.length > lines.length) lines = m.map((q) => q.slice(1, -1)); }
  const has = (...w) => lines.find((l) => w.every((q) => l.toLowerCase().includes(q)));
  const line = M.now === 'answer' ? has('ashenmoor') : M.now === 'book' ? has('book') : M.now === 'alone' ? has('alone')
    : M.now ? null : M.got === 'yes' && M.want === 'breakfast' ? has('breakfast') : M.got === 'no' && M.want === 'home' ? has('home') : null;
  return { text: line ? line.replace(/\[number\]/g, String(n)) : n + '.', drafted: !!line, lines: lines.length };
}
export const Draft = { WHEN, unknown, meeting, loadDraft, treeOf, pageOf, picked, filled, told };
G.Draft = Draft;
