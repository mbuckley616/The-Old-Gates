// The control room's Dialog tab: every conversation the game holds, as documents the page can draw.
//
//   node tools/control-room/talk.mjs                 prints them as JSON, one key a document path (talk/<id>, meta/talk)
//   node tools/control-room/talk.mjs --dir <folder>  writes each as a file there, talk.<id>.json and meta.talk.json,
//                                                    for db_write_files (op set, the document's version from a read)
//
// The game keeps talk as trees (TALK in src/game/quests.js): a line, the choices under it, where each choice leads, and
// small functions that say when a line or a choice is offered and what it does. The page cannot run those, and Michael
// should not have to read them, so each is put into plain words here: "after you broke the ring", "You get: Forge
// hammer". A rule this file cannot put into words is printed to stderr and shown as "in some cases" or "Something else
// changes": add it to the tables below. It opens the game in headless Chromium, as the suites do, and only reads.
import fs from 'node:fs';
import { open } from '../../tests/lib/kit.mjs';
import { ACT, WHEN, DOES } from './act-talk.mjs';   /* the first act's, put into words by hand */

// ---- reading a small expression: strings, templates, +, ?: and brackets. Anything else is kept as code
const OPEN = '([{', CLOSE = ')]}';
// calls fn(i, ch) for every character that is not inside a string, a template or a bracket; fn returns true to stop
function scan(e, fn) {
  let depth = 0;
  for (let i = 0; i < e.length; i++) {
    const c = e[i];
    if (c === '\'' || c === '"') { for (i++; i < e.length && e[i] !== c; i++) if (e[i] === '\\') i++; continue; }
    if (c === '`') { let d = 0; for (i++; i < e.length && (e[i] !== '`' || d); i++) { if (e[i] === '\\') i++; else if (e[i] === '$' && e[i + 1] === '{') { d++; i++; } else if (e[i] === '}' && d) d--; } continue; }
    if (OPEN.includes(c)) { depth++; continue; }
    if (CLOSE.includes(c)) { depth--; continue; }
    if (!depth && fn(i, c)) return i;
  }
  return -1;
}
const wrapped = (e) => { if (e[0] !== '(') return false; let d = 0, end = -1; for (let i = 0; i < e.length; i++) { const c = e[i]; if (c === '\'' || c === '"' || c === '`') { const q = c; for (i++; i < e.length && e[i] !== q; i++) if (e[i] === '\\') i++; continue; } if (c === '(') d++; else if (c === ')') { d--; if (!d) { end = i; break; } } } return end === e.length - 1; };
const lit = (s) => new Function('return ' + s)();   // a string literal of the game's own source, as the string it is
function parse(src) {
  let e = src.trim();
  while (wrapped(e)) e = e.slice(1, -1).trim();
  const q = scan(e, (i, c) => c === '?' && e[i + 1] !== '.' && e[i + 1] !== '?' && e[i - 1] !== '?');
  if (q >= 0) {
    let n = 0; const rest = e.slice(q + 1);
    const c = scan(rest, (i, ch) => { if (ch === '?' && rest[i + 1] !== '.' && rest[i + 1] !== '?') n++; else if (ch === ':') { if (!n) return true; n--; } return false; });
    if (c >= 0) return { if: e.slice(0, q).trim(), a: parse(rest.slice(0, c)), b: parse(rest.slice(c + 1)) };
  }
  const cuts = []; scan(e, (i, c) => { if (c === '+') cuts.push(i); return false; });
  if (cuts.length) { const parts = []; let at = 0; for (const c of [...cuts, e.length]) { parts.push(e.slice(at, c)); at = c + 1; } return { cat: parts.map(parse) }; }
  if ((e[0] === '\'' || e[0] === '"') && e[e.length - 1] === e[0]) return { s: lit(e) };
  if (e[0] === '`' && e[e.length - 1] === '`') {
    const parts = [], body = e.slice(1, -1); let at = 0;
    for (let i = 0; i < body.length; i++) {
      if (body[i] === '\\') { i++; continue; }
      if (body[i] === '$' && body[i + 1] === '{') { let d = 1, j = i + 2; for (; j < body.length && d; j++) { if (body[j] === '{') d++; else if (body[j] === '}') d--; } parts.push({ s: lit('`' + body.slice(at, i) + '`') }, parse(body.slice(i + 2, j - 1))); at = j; i = j - 1; }
    }
    parts.push({ s: lit('`' + body.slice(at) + '`') });
    return { cat: parts };
  }
  return { code: e };
}
// the body of an arrow function's source: an expression, or the statements between its braces
const body = (fn) => { const b = fn.slice(fn.indexOf('=>') + 2).trim(); return b[0] === '{' ? { stmts: b.slice(1, -1) } : { expr: b }; };

// ---- into plain words
const unknown = new Set();
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const FLAGS = { torn: 'after you broke the ring', sealed: 'after you locked the ring', corwin_lied: 'after you lied to Corwin about his box', corwin_trust: 'after you gave Corwin his box back', finn_tip: 'after Finn told you about the box', flask4: 'after Mira bettered your flask' };
/* when a soldier of the Crown's patrol says each of his lines (PATROL_WHEN in src/game/quests.js; Session 3532) */
const PATROL = { fought: 'just after a fight they helped you in', rain: 'in rain', bridge: 'on a bridge', night: 'at night', outlaws: 'on the forest road below Greywatch', gate: 'by the camp at the gate', town: 'near a town', bed: 'after two in the afternoon', wood: 'in the Deepwood' };
const REMEMBER = { corwin_lied: 'Corwin remembers that you lied to him', corwin_trust: 'Corwin remembers it kindly', finn_tip: 'You now know of the box behind the waterfall', flask4: 'Your flask holds one more drink' };
/* what stands for a value of the breaker's (Session 4103) */
const HOLES = { LEVEL: '[the level]', 'gold(ANOTHER)': '[400 gold]', 'gold(PRICE[last])': '[its price]', 'named(last)': '[the piece]', 't[0].name': '[the captain]', 'a(last)[0].toUpperCase()': '[A piece]', 'a(last).slice(1)': '' };
let acting = false;   /* while the first act's lines are being put into words */
function words(K) {
  const job = (q) => '“' + ((K.quests[q] || {}).name || q) + '”', obj = (q, n) => ((K.quests[q] || {}).stages || {})[n] || '', item = (id) => K.items[id] || id;
  const at = (q, n, lead) => (obj(q, n) ? `${lead} the step “${obj(q, n)}” of the job ${job(q)}` : `${lead} a step of the job ${job(q)}`);
  const atom = (a) => {
    let m;
    if (acting) for (const [re, w] of WHEN) if ((m = re.exec(a))) return typeof w === 'function' ? w(m) : w;
    if ((m = /^!S\.c\.met\.\w+$/.exec(a))) return 'the first time you speak';
    if ((m = /^S\.c\.met\.\w+$/.exec(a))) return 'once you have met';
    if ((m = /^q\('(\w+)'\) === 0$/.exec(a))) return `before you take the job ${job(m[1])}`;
    if ((m = /^q\('(\w+)'\) === (\d+)$/.exec(a))) return +m[2] >= 100 ? `after the job ${job(m[1])} is finished` : at(m[1], m[2], 'at');
    if ((m = /^q\('(\w+)'\) >= (\d+)$/.exec(a))) return at(m[1], m[2], 'from') + ' on';
    if ((m = /^q\('(\w+)'\) > 0$/.exec(a))) return `once the job ${job(m[1])} is under way`;
    if ((m = /^q\('(\w+)'\) < 100$/.exec(a))) return `before the job ${job(m[1])} is finished`;
    if ((m = /^q\('(\w+)'\) < (\d+)$/.exec(a))) return at(m[1], m[2], 'before');
    if ((m = /^count\('(\w+)'\)(?: >= (\d+))?$/.exec(a))) return `carrying ${item(m[1])}${m[2] > 1 ? ' ×' + m[2] : ''}`;
    if ((m = /^flag\('(\w+)'\)$/.exec(a))) return FLAGS[m[1]] || `once the game remembers “${m[1]}”`;
    if ((m = /^S\.c\.gold < (\d+)$/.exec(a))) return `with fewer than ${m[1]} coins`;
    if ((m = /^S\.c\.gold >= (\d+)$/.exec(a))) return `with ${m[1]} coins or more`;
    if ((m = /^S\.w\.sigil === '(seal|tear)'$/.exec(a))) return m[1] === 'seal' ? 'after you locked the ring' : 'after you broke the ring';
    if ((m = /^S\.c\.quests\.(\w+)\.n$/.exec(a))) return 'once you have made a start on it';
    if ((m = /^patrol\('(\w+)'\)$/.exec(a)) && PATROL[m[1]]) return PATROL[m[1]];   /* a patrol soldier's line (PATROL_WHEN, src/game/quests.js; Session 3532) */
    if (/^!G\.selling \|\| G\.selling\(id\)$/.test(a)) return 'at their own counter';   /* not of an evening at the inn (actors/folk-day.js; Session 3588) */
    if (a === '!paid(\'vale-room\')') return 'while you do not rent a room there';
    if (/^liftJob\(\) === 'given'$/.test(a)) return 'after you gave the wreck’s rope to the lift, before you take it up';
    if (a === 'inAct') return 'in a new game'; if (a === '!inAct') return 'in a game begun before 28 December';   /* the ring gives another thing on each road (Session 3933) */
    if (a === '!!townHere()') return '';   /* the way is told only in a town, and that is where they are (game/askway.js; Session 3787) */
    /* the island's mine (world/mark-mine-folk.js; Session 4053), and Edna's errand to Oswin (game/act-one-talk.js; Session 4058) */
    if (a === 'S.c.level >= LEVEL') return 'at the level adamant asks for, or over'; if (a === 'S.c.level < LEVEL') return 'under the level adamant asks for'; if (a === 'last') return 'once she has made you something'; if (a === 'leave()') return 'when the captains have given you leave to use the weight';
    if (a === 'sent()') return 'if Edna has asked you to see to him'; if (a === '!sent()') return 'if Edna has not asked you to see to him'; if (a === '!!S.c.met.edna_oswin') return 'once Edna has asked you to see to him';
    /* who stands by the old stones: the great gate's, and the Mark's (world/mark-stones-folk.js; Session 4101) */
    const STONES = { 'refused()': 'without the captains’ leave, or under the level' /* (the mine’s breaker; Session 4092) */, 'awake()': 'once the old stone has woken', 'dug()': 'when the hut is dug out', 'walls()': 'once you have the gift of the wall', 'cracks()': 'once you can crack the ice', 'afloat()': 'once their little boat is loose', 'home()': 'when the ship lies in the harbour', 'S.c.swift': 'once you have touched the stone that gives the run' }; if (STONES[a]) return STONES[a];
    /* a captain's token, its shard, and who stands in the ring (world/mark-mine-folk.js, mark-captains.js; Session 4103) */
    const RING = { 'may()': 'with a captain’s token', '!may()': 'without a captain’s token', '!refused()': 'with a captain’s token, at the level adamant asks for, or over', '!may() || S.c.level < LEVEL': 'without a captain’s token, or under the level', 'C.anyLeft()': 'while any captain is left to beat', 'C.broke()': 'when your shard broke',
      '!count(SHARD)': 'with no shard', '(C.heard() || may() || C.beaten().length > 0)': 'once you know about the ring', 'C.owed()': 'with a token you have not shown at the weight', 'many(last)': 'for gauntlets or greaves', 'C.tokens().length': 'with a token already shown at the weight' }; if (RING[a]) return RING[a];
    for (const [re, w] of WHEN) if ((m = re.exec(a))) return typeof w === 'function' ? w(m) : w;   /* the game's own trees: the words written out in act-talk.mjs */
    unknown.add('when: ' + a); return 'in some cases';
  };
  const when = (src) => src.replace(/(!!?)\(G\.act && G\.act\.on\)/g, (m, n) => (n === '!!' ? 'inAct' : '!inAct')).split('&&').map((a) => atom(a.trim())).filter(Boolean).join(', and ');
  // a tree of ?: over strings, as the versions of one line: [{ when, text }]. What is joined with + is one text, a
  // part that comes and goes shown in square brackets with its reason
  const hole = (code) => (/\.bed\b/.test(code) ? '[where they sleep tonight]' : /S\.c\.name/.test(code) ? (/toUpperCase/.test(code) ? '[YOUR NAME]' : '[your name]') : /\.n\b/.test(code) ? '[how many so far]' : HOLES[code.trim()] || '[…]');
  const inline = (t) => (t.s !== undefined ? t.s : t.code !== undefined ? hole(t.code) : t.cat ? t.cat.map(inline).join('') : (() => { const a = inline(t.a), b = inline(t.b); return (a ? `[${cap(when(t.if))}: ${a.trim()}] ` : '') + (b ? `[Otherwise: ${b.trim()}] ` : ''); })());
  const versions = (t, conds = []) => (t.if !== undefined && !t.cat ? [...versions(t.a, [...conds, when(t.if)]), ...versions(t.b, [...conds, null])] : [{ when: conds.filter(Boolean).join(', and '), text: inline(t), last: conds.length > 0 && conds[conds.length - 1] === null }]);
  const label = (x) => (x.last ? (x.when ? x.when + ', otherwise' : 'any other time') : x.when);
  /* a line that changes with what is in your hand (src/game/act-one-talk.js): a table of four, asked by `inHand` */
  const HAND = /^\((\{[\s\S]*\})\)\[inHand\(\)\]$/;
  const byHand = (v) => { const m = HAND.exec(body(v.fn).expr || ''); return m && Object.entries(new Function('return ' + m[1])()).map(([h, text]) => ({ when: `fighting with the ${h}`, text })); };
  const say = (v) => (v && v.ways ? v.ways : v && v.fn && byHand(v)) || (typeof v === 'string' ? [{ when: '', text: v }] : versions(parse(body(v.fn).expr || '\'\'')).map((x) => ({ when: label(x), text: x.text })));
  const one = (st) => {
    let s = st.trim(), once = ''; if (!s) return null;
    if (s.startsWith('if')) { const p = s.indexOf('('); let d = 0, j = p; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && !--d) break; } s = s.slice(j + 1).trim(); once = ' (the first time only)'; }
    let m;
    if ((m = /^Steps\.(\w+)(?:\(\))?$/.exec(s)) && DOES[m[1]]) return DOES[m[1]];
    if ((m = /^Steps\.(\w+)\('(\w+)'\)$/.exec(s)) && DOES[m[1] + '_' + m[2]]) return DOES[m[1] + '_' + m[2]];
    if (/^(heard\('[\w:]+'\)|saw\('\w+'\))$/.test(s)) return null;   /* only that it was said */
    if (s === 'give_()') return 'The bars go up, and you may go in';
    if ((m = /^setStage\('(\w+)', (.+)\)$/.exec(s))) {
      const q = m[1], n = /^\d+$/.test(m[2]) ? +m[2] : null, first = Math.min(...Object.keys((K.quests[q] || {}).stages || { 0: 1 }).map(Number).filter((x) => x > 0));
      if (n === null) return `Moves the job ${job(q)} on`;
      if (n >= 100) return `Finishes the job ${job(q)}`;
      return (n === first ? `Starts the job ${job(q)}` : `Moves the job ${job(q)} on`) + (obj(q, n) ? `: ${obj(q, n)}` : '');
    }
    if ((m = /^give\('(\w+)'(?:, (\d+))?\)$/.exec(s))) return `You get: ${item(m[1])}${m[2] > 1 ? ' ×' + m[2] : ''}${once}`;
    if ((m = /^take\('(\w+)'(?:, (\d+))?\)$/.exec(s))) return `You hand over: ${item(m[1])}${m[2] > 1 ? ' ×' + m[2] : ''}`;
    if ((m = /^earn\((\d+)\)$/.exec(s))) return `You get ${m[1]} coins`;
    if ((m = /^pay\((\d+)\)$/.exec(s))) return `You pay ${m[1]} coins`;
    if ((m = /^setFlag\('(\w+)'\)$/.exec(s))) return REMEMBER[m[1]] || `The game remembers “${m[1]}”`;
    if ((m = /^gain\('(\w+)', \d+\)$/.exec(s))) return `Your ${cap(m[1])} skill grows`;
    if ((m = /^note\((.+), '\w+'\)$/.exec(s))) return `Written in your journal: “${inline(parse(m[1]))}”`;
    if (/^G\.emit\('shop'/.test(s)) return 'Opens the shop';
    if (/^G\.emit\('rest'/.test(s)) return 'You rest';
    if (/^G\.emit\('ending'/.test(s)) return 'The ending plays';
    if ((m = /^chooseSigil\('(seal|tear)'\)$/.exec(s))) return m[1] === 'seal' ? 'Locks the ring' : 'Breaks the ring';
    if (/^liftCarry\(\)$/.test(s)) return 'You carry the lift’s line, to tie on at the top of the old road';
    if (/^liftPaid\(\)$/.test(s)) return 'The hamlet pays you: 60 coins and Hide Gauntlets (once, when the line is tied and you are back down)';
    if (/p\.hp = p\.hpMax/.test(s)) return 'Heals you';
    if (/p\.stam = p\.stamMax/.test(s)) return 'Restores your stamina';
    if (/\.flasks = /.test(s)) return 'Refills your flasks';
    if (/^(const p = G\.player|recalc\(\)|G\.fx\??\.heal\(p\)|say\('heal'\))$/.test(s)) return null;
    if (/^rentPage\('[\w-]+'\)$/.test(s)) return 'Opens the page for renting the room';
    if (s === 'C.hear()') return 'You now know about the ring of shields';
    if (Object.hasOwn(DOES, s)) return DOES[s];
    unknown.add('does: ' + s); return 'Something else changes';
  };
  const does = (fn) => { if (!fn) return []; const b = body(fn), src = b.stmts !== undefined ? b.stmts : b.expr, out = []; let at = 0; const cut = []; scan(src, (i, c) => { if (c === ';') cut.push(i); return false; }); for (const c of [...cut, src.length]) { for (const w of [one(src.slice(at, c))].flat()) if (w && !out.includes(w)) out.push(w); at = c + 1; } return out; };
  const starts = (fn) => versions(parse(body(fn).expr || '\'\'')).map((x) => ({ when: label(x), to: x.text }));
  return { when, say, does, starts };
}

// ---- the game's own data, read from the page
async function read() {
  const game = await open({ width: 800, height: 600 });
  try {
    await game.page.goto(game.url);
    await game.page.waitForFunction(() => window.G && window.G.step, null, { timeout: 180000 });
    return await game.page.evaluate(async () => {
      const Q = await import('./src/game/quests.js'), L = await import('./src/world/layout.js'), St = await import('./src/game/state.js');
      const f = (v) => (typeof v === 'function' ? { fn: v.toString() } : v), src = (v) => (v ? v.toString() : null);
      const talk = {};
      for (const id in Q.TALK) { if (id.startsWith('raid:')) continue;   /* (these are asked below, with a price) */
        const t = Q.TALK[id], who = (L.FOLK && (L.FOLK[id] || L.FOLK[id + '1'])) || {};   // the camp's guards share one conversation
        talk[id] = { name: who.name || t.name || id, title: who.title || t.title || '', root: t.root.toString(), nodes: {} };
        for (const n in t.nodes) { const x = t.nodes[n]; talk[id].nodes[n] = { text: f(x[0]), enter: src(x[2]), opts: (x[1] || []).map((o) => ({ label: f(o[0]), to: f(o[1]), when: src(o[2]), does: src(o[3]) })) }; }
      }
      const quests = {}; for (const q in Q.QUESTS) { quests[q] = { name: Q.QUESTS[q].name, stages: {} }; for (const s in Q.QUESTS[q].stages) quests[q].stages[s] = Q.QUESTS[q].stages[s].obj || ''; }
      const items = {}; for (const i in St.ITEMS) items[i] = St.ITEMS[i].name || i;
      const O = await import('./src/game/opening.js');
      const b = document.getElementById('build');
      /* the first act's trees (src/game/act-one-talk.js), read with the act begun: whose they are is `ACT` in act-talk.mjs */
      G.noDraw = true; G.jump('act-one'); for (let i = 0; i < 600 && !(G.S.w.flags && G.S.w.flags.act); i++) { G.run(1, 1 / 30); await new Promise((r) => setTimeout(r, 20)); }
      const A = await import('./src/game/act-one-talk.js'), { Steps } = await import('./src/game/act-one.js'), { NELL_TALK, Widow } = await import('./src/game/widow.js') /* the fire on the tower, beside the act (Session 4168) */, step = new Map([...Object.entries(Steps), ...Object.entries(Widow)].map(([k, v]) => [v, k]));
      const run = (v) => (v ? step.has(v) ? `() => Steps.${step.get(v)}()` : v.toString().replace(/Two\.|Widow\./, 'Steps.') : null), flags = G.S.w.flags, act = {};
      /* a line worked out by a function is given its words as they come out too, for one whose source cannot be read */
      const line = (v) => { if (typeof v !== 'function') return v; const say = () => { try { return String(v()); } catch (e) { return ''; } }, now = say(), had = flags.torn; flags.torn = true; const torn = say(); flags.torn = had; return { fn: v.toString(), now, torn: torn === now ? '' : torn }; };
      const trees = { bram: A.talkFor('bram').nodes, edna: A.talkFor('edna').nodes, corwin: A.talkFor('corwin').nodes, street: A.STREET, thurstan: A.TALKS.thurstan.nodes, ronan: A.TALKS.captain.nodes, after: A.TALKS.oswin.nodes, brynn: A.TALKS.brynn.nodes, caldric: (await import('./src/game/act-two-talk.js')).CALDRIC.nodes, nell: NELL_TALK.nodes };
      for (const id in trees) { act[id] = {}; for (const n in trees[id]) { const x = trees[id][n]; act[id][n] = { text: line(x[0]), enter: run(x[2]), seen: x[3] ? line(x[3]) : null, opts: (x[1] || []).map((o) => ({ label: line(o[0]), to: f(o[1]), when: src(o[2]), does: run(o[3]) })) }; } }
      /* the man at the toll (src/game/toll-talk.js; Session 3899): his talk is made with the wood he stands in, so it is asked here of a stand-in that writes down what each answer does */
      const { tollTalk } = await import('./src/game/toll-talk.js'), did = [], has = {}, Tt = tollTalk({ is: (k) => has[k], set: () => {}, act: (k) => did.push(k), how: (k) => did.push('how:' + k) }), purse = (n) => { G.S.c.gold = n; };
      const seen = (fn) => { if (!fn) return []; did.length = 0; purse(500); fn(); const d = G.S.c.gold - 500; return [...(d ? ['gold:' + d] : []), ...did]; }, toll = {};
      for (const n in Tt.nodes) { const x = Tt.nodes[n]; toll[n] = { say: x[0], tell: x[3] || '', does: seen(x[2]), opts: x[1].map((o) => { let when = ''; if (o[2]) { purse(0); if (o[2]()) when = 'none'; else { let k = 1; for (purse(k); k < 99 && !o[2](); purse(k)) k++; when = String(k); } } return { label: o[0], to: typeof o[1] === 'function' ? o[1]() : o[1] || null, when, does: seen(o[3]) }; }) }; }
      /* the raiders who have beaten you (src/game/raid-talk.js; Session 3972): asked of a stand-in in the same way, with a price as it is on a purse of ninety */
      const { quote, raidTalk } = await import('./src/game/raid-talk.js'), dids = [], Rt = raidTalk({ price: (key) => quote(key, 90, [], () => ''), begs: () => false, back: () => 30, act: (k) => dids.push(k) }), raid = {};
      const what = (fn) => { if (!fn) return []; dids.length = 0; fn(); return [...dids]; }, said = (v) => String(typeof v === 'function' ? v() : v);
      for (const id in Rt) { raid[id] = { name: Rt[id].name, title: Rt[id].title, nodes: {} }; for (const n in Rt[id].nodes) { const x = Rt[id].nodes[n]; raid[id].nodes[n] = { say: said(x[0]), tell: x[3] || '', does: what(x[2]), opts: x[1].map((o) => ({ label: said(o[0]), to: o[1] || null, does: what(o[3]) })) }; } }
      return { talk, act, toll, raid, quests, items, opening: { says: O.SAYS, wants: O.WANTS }, build: b ? b.textContent.replace(/^build\s+/, '') : '' };
    });
  } finally { await game.close(); }
}

const K = await read(), W = words(K), now = new Date().toISOString(), docs = {};
let lines = 0, choices = 0, order = 0;
/* talks that work a line out from the day and the hour, which no reading of the source puts into words: such a line is as its draft page has it (Session 4103) */
const WRITTEN = { mark_breaker: 'draft-mark-breaker', mark_winch: 'draft-mark-winch', mark_captain: 'draft-mark-captain' }, pages = {};
const page = (id) => (pages[id] = pages[id] || JSON.parse(fs.readFileSync(new URL(`../../docs/story/talk/${WRITTEN[id]}.json`, import.meta.url), 'utf8')));
const written = (id, n) => { const d = page(id); return d.nodes[n] && d.nodes[n].say; };
for (const id in K.talk) {
  const t = K.talk[id], nodes = {};
  for (const n in t.nodes) {
    const x = t.nodes[n]; let say = W.say(x.text); if (WRITTEN[id] && say.some((v) => !v.text || v.text.includes('[…]'))) say = written(id, n) || say;
    const opts = (x.opts.length ? x.opts : [{ label: 'Farewell.', to: null, when: null, does: null }]).map((o) => {
      const label = W.say(o.label).map((v) => v.text).join(' / '), to = o.to && o.to.fn ? null : o.to || null;
      return { label, to, when: o.when ? W.when(body(o.when).expr || '') : '', does: W.does(o.does) };
    });
    nodes[n] = { say, does: W.does(x.enter), opts };
    lines += say.length; choices += opts.length;
  }
  docs['talk/' + id] = { name: t.name, title: t.title, kind: 'game', order: order++, build: K.build, at: now, src: 'src/game/quests.js', starts: WRITTEN[id] && W.starts(t.root).some((v) => !t.nodes[v.to]) ? page(id).starts : W.starts(t.root), nodes };
}
// The first act's: the same trees, spoken instead of the ordinary ones while it runs. Only what can be come to from the lines
// that open a talk is shown (Corwin's holds his ordinary lines as well), and the answers in brackets are things you do.
acting = true;
{
  let at = 0;
  for (const id in ACT) {
    const t = ACT[id], tree = K.act[id], nodes = {}, todo = t.starts.map(([to]) => to);
    if (!tree) { console.error('the act has no talk called ' + id); continue; }
    /* its words: put into plain ones as any other's, and where the source cannot be read, as they came out */
    const text = (v) => { if (!v || !v.fn) return W.say(v || ''); if (v.torn) return [{ when: 'After you took from the ring', text: v.torn }, { when: 'any other time', text: v.now }]; const w = W.say(v); return w.some((x) => !x.text || x.text.includes('[…]')) ? [{ when: '', text: v.now }] : w; };
    while (todo.length) {
      const n = todo.shift(); if (nodes[n]) continue; const x = tree[n]; if (!x) { console.error(`the act: ${id} has no line called ${n}`); continue; }
      const say = text(x.text), opts = x.opts.map((o) => {
        const label = text(o.label).map((v) => v.text).join(' / '), to = o.to && o.to.fn ? null : o.to || null;
        if (to) todo.push(to);
        return { label, to, when: o.when ? W.when(body(o.when).expr || '') : '', does: W.does(o.does), act: label[0] === '(' };
      });
      nodes[n] = { ...(x.seen ? { tell: text(x.seen) } : {}), say, does: W.does(x.enter), opts };
      lines += say.length; choices += opts.length;
    }
    docs['talk/act-' + id] = { name: t.name, title: t.title, kind: 'game', order: 60 + at++, build: K.build, at: now, src: t.src || 'src/game/act-one-talk.js', starts: t.starts.map(([to, when]) => ({ to, when })), nodes };
    for (const n in tree) if (!nodes[n] && id !== 'corwin') console.error(`the act: nothing leads to ${id}'s line ${n}`);
  }
}
acting = false;
// The opening is not a conversation the game keeps as a tree: one voice says its lines (SAYS and WANTS in
// src/game/opening.js), and what you do between them (type a name, take a weapon, say what you want) moves it on. It is
// laid out as one all the same, so that its words can be read and changed in the same place.
{
  const o = K.opening, act = (label, to) => [{ label, to, when: '', does: [], act: true }], one = (...lines) => [{ when: '', text: lines.join('\n\n') }];
  const nodes = {
    hello: { say: one(...o.says.hello, o.says.name), does: [], opts: act('(You type your name)', 'named') },
    named: { say: one('[your name]…', ...o.says.named, o.says.laid), does: [], opts: act('(The four weapons rise out of the glass on their stands. You take one, and the others fade away)', 'chose') },
    chose: { say: one(...o.says.chose), does: [], opts: act('(A brief pause)', 'want') },
    want: { say: one(o.says.want), does: [], opts: o.wants.map(([id, label]) => ({ label, to: 'want_' + id, when: '', does: ['The game remembers your answer'] })) },
    go: { say: one(o.says.go), does: [], opts: act('(You step off the glass and wake in the crypt)', null) },
  };
  for (const [id, , reply] of o.wants) nodes['want_' + id] = { say: one(reply), does: [], opts: act('(A brief pause)', 'go') };
  docs['talk/opening'] = { name: 'The voice on the glass', title: 'The opening, before the crypt', kind: 'game', order: -1, build: K.build, at: now, src: 'src/game/opening.js', starts: [{ when: '', to: 'hello' }], nodes };
  for (const n of Object.values(nodes)) { lines += n.say.length; choices += n.opts.length; }
  order++;
}
// Telling the way (src/game/askway.js; Session 3787) is worked out where you stand, from a table of places and streets, so
// the game's own trees hold no list to read here. Its wordings are written out by hand, one of each, with what changes
// in square brackets: when that file's words change, change these with them.
{
  const TOWNS = ['in Ashenmoor and Hearthwick', 'in Thorngate and Ironhaven', 'on the Gilded Coast'], by = (...t) => t.map((text, i) => ({ when: TOWNS[i], text }));
  const how = [
    ['close by', 'North a few steps, and you’re at [the inn].', 'North a few steps, and there’s [the inn].', 'Just to the north: that is [the inn].'],
    ['one street away', 'Follow [the main road] south, and it’s on your right.', 'North along [the King’s Way], and it’s on your left.', 'Go east on [the Avenue], and it’s on your left.'],
    ['two streets away', 'Follow [the main road] south, then right into [the west road], and it’s on your left.', 'North along [the King’s Way], then left into [Hammer Lane], and it’s on your right.', 'Go east on [the Avenue], then right into [the street], and it’s at the end of it.'],
    ['with no street to follow', 'West of here, [behind the inn], [a minute’s walk].', 'West from here, [in the Close], [two minutes’ walk].', 'It lies west of here, [down by the water], [a minute’s walk].'],
  ];
  const opt = (label, to, when = '') => ({ label, to, when, does: [] }), ask = by('Where are you going?', 'Where do you want?', 'Where do you want to go?');
  const list = (leave) => ({ say: ask, does: [], opts: [{ ...opt('[A place in this town: the inn, the smithy, the market …]', 'told'), does: ['The place is marked on your compass and your map'] }, leave] });
  const told = (back) => ({ say: how.flatMap(([where, ...t]) => t.map((text, i) => ({ when: `${where}, ${TOWNS[i]}`, text }))), does: [], opts: [opt('Where else?', back), opt('Thank you.', null)] });
  const put = (id, more) => { const d = docs['talk/' + id]; if (!d) return; for (const n of Object.values(d.nodes)) { lines -= n.say.length; choices -= n.opts.length; } Object.assign(d.nodes, more); for (const n of Object.values(d.nodes)) { lines += n.say.length; choices += n.opts.length; } };
  put('way', { hub: { say: by('Do you need something?', 'What is it?', 'Can I help you?'), does: [], opts: [opt('I’m looking for a place.', 'list'), opt('Nothing.', null)] }, list: list(opt('Nothing.', null)), told: told('list') });
  const inn = [{ ...opt('A bed for the night. ([12] gold)', null, 'where the inn lets one'), does: ['You pay and rest there; with too little gold they say so'] }, opt('I’m looking for a place.', 'list'), opt('Nothing.', null)];
  put('innkeeper', { hub: { say: by('Come in out of the road. What do you need?', 'Evening or morning, there’s a bed here. What do you need?', 'Welcome. What can I do for you?'), does: [], opts: inn },
    poor: { say: [{ when: '', text: 'It’s [12] gold for the night. Come back when you have it.' }], does: [], opts: inn.slice(1) }, list: list(opt('Something else.', 'hub')), told: told('list') });
  for (const u of [...unknown]) if (/w\.(voice|kind) |when: !N$/.test(u)) unknown.delete(u);   /* written out above */
  for (const id of ['sera', 'nessa']) put(id, { list: list(opt('Something else.', 'hub')), told: told('list') });
}
// The four who wait by the old stones (Session 3830), and Hearthwick's (Session 3901), speak from words alone, src/game/sitters-words.js and wick-words.js, whose conditions are in
// plain words already. What an answer does is not kept there: it is taken from the page Michael passed (docs/story/talk/draft-<sitter or wick>-<who>.json), whose lines those words
// were copied from. More of them is one more entry here.
for (const [src, set, first, WHO] of [
  ['src/game/sitters-words.js', 'sitter', 80, [['HODGE', 'hodge', 'Hodge', 'The ring fort in the vale, after the Wind gate'], ['BARTLE', 'bartle', 'Bartle', 'The mages’ tower in Ironhaven'], ['WEN', 'wen', 'Wen', 'Low Town in Ironhaven'], ['ORLA', 'orla', 'Orla', 'A rock at sea, before the drowned town']]],
  ['src/game/wick-words.js', 'wick', 86, [['WAT', 'wat', 'Wat, the stablemaster', 'The stable yard at Hearthwick'], ['ODA', 'oda', 'Oda, who keeps the inn', 'The inn at Hearthwick']]],
  ['src/game/wick-smith-words.js', 'wick', 88, [['DUNSTAN', 'dunstan', 'Dunstan, the smith', 'The smithy on the road at Hearthwick. Bram taught him'], ['RIDER', 'rider', 'The quiet rider', 'Wat’s stable, a week after you chose for the horses']]],
  ['src/game/wick-after-words.js', 'wick', 96, [['NESSA', 'nessa', 'Nessa, after the fire', 'Hearthwick, once Ashenmoor has burned', 'after'], ['BARNABY', 'barnaby', 'Barnaby, after the fire', 'Hearthwick, once Ashenmoor has burned', 'after'], ['MIRA', 'mira', 'Mira, after the fire', 'Hearthwick, once Ashenmoor has burned', 'after'], ['TOM', 'tom', 'Tom, after the fire', 'Hearthwick, once Ashenmoor has burned', 'after']]],
  ['src/game/wick-folk-words.js', 'wick', 91, [['SORCHA', 'sorcha', 'Sorcha, the inn’s girl', 'The inn at Hearthwick, by the wall of tags'], ['AOIFE', 'aoife', 'Aoife, the miller', 'The mill at Hearthwick'], ['HILD', 'hild', 'Hild, mason and gravekeeper', 'The graveyard at Hearthwick'], ['GODRIC', 'godric', 'Godric, the trader', 'The counter by the road at Hearthwick'], ['NINTH', 'nine', 'The miller’s child', 'The top of the ruined tower at Greywatch, then home']]],
  ['src/game/ship-words.js', 'ship', 100, [['THURSTAN', 'thurstan', 'Thurstan, who offers you a ship', 'The Herald’s Office in Ironhaven, in the second act'], ['RENAUD', 'renaud', 'Renaud, the harbour master', 'The harbour office at Portclare'], ['GERVASE', 'gervase', 'Gervase, who was her carpenter', 'The bench outside the harbour office at Portclare'], ['THIBAULT', 'thibault', 'Thibault, the garrison', 'The top of the old fort’s tower at Portclare']]],
  ['src/game/varek-gate-words.js', 'varek', 79, [['VAREK_WIND', 'gate', 'Varek, at the Wind gate', 'As the great gate of wind gives its power, whichever way you chose']]],
  ['src/game/varek-water-words.js', 'varek', 79.1, [['VAREK_WATER', 'gate-water', 'Varek, at water’s gate', 'As water’s great gate gives its power, whichever way you chose']]],
  ['src/game/varek-stone-words.js', 'varek', 79.2, [['VAREK_STONE', 'gate-stone', 'Varek, at the gate of stone', 'As the gate of stone gives its power, whichever way you chose']]],
]) {
  const root = new URL('../../', import.meta.url), words = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(new URL(src, root), 'utf8')));
  let at = 0;
  for (const [key, id, name, title, page] of WHO) {   /* `page`: the draft they share with others, if it is not their own */
    const t = words[key], was = JSON.parse(fs.readFileSync(new URL(`docs/story/talk/draft-${set}-${page || id}.json`, root), 'utf8')).nodes, nodes = {}, rows = (v) => (v || []).map(([when, text]) => ({ when, text }));
    for (const n in t.nodes) {
      const x = t.nodes[n], w = was[n] || { does: [], opts: [] }, say = rows(x.say), opts = (x.opts || []).map(([label, to, when]) => { const o = w.opts.find((q) => q.label === label && q.to === (to || null)) || {}; return { label, to: to || null, when: when || '', does: o.does || [], act: label[0] === '(' }; });
      nodes[n] = { ...(x.tell ? { tell: rows(x.tell) } : {}), say, does: w.does || [], opts }; lines += say.length; choices += opts.length;
    }
    docs[`talk/${set}-${id}`] = { name, title, kind: 'game', order: first + at++, build: K.build, at: now, src, starts: t.starts.map(([when, to]) => ({ when, to })), nodes }; order++;
  }
}
// The man at the toll (Session 3899): what each answer was seen to do, and when he begins with what, in plain words.
{
  const HOW = { paid: 'you paid', kept: 'you kept his secret', partner: 'you bought a share', friend: 'you told him about the box', thief: 'you had his gold and would not say so', caught: 'you sent him home', refused: 'you would not pay', owes: 'you kept the gold he gave you', drawn: 'you drew on him' };
  const DID = { clink: '', open: 'He carries the pole aside', run: 'He runs off', look: '', halves: 'He shares out what fell from the box', gave: '' }, does = (l) => l.map((k) => (k.startsWith('gold:') ? (+k.slice(5) < 0 ? `You pay ${-k.slice(5)} gold` : `You get ${k.slice(5)} gold`) : k.startsWith('how:') ? 'He remembers: ' + HOW[k.slice(4)] : k in DID ? DID[k] : (console.error('the toll: ' + k), k))).filter(Boolean);
  const when = (w) => (w === '' ? '' : w === 'none' ? 'you have no gold' : `you have ${w} gold`), nodes = {};
  for (const n in K.toll) { const x = K.toll[n], opts = x.opts.map((o) => ({ label: o.label, to: o.to, when: when(o.when), does: does(o.does), act: false })); nodes[n] = { ...(x.tell ? { tell: [{ when: '', text: x.tell }] } : {}), say: [{ when: '', text: x.say }], does: does(x.does), opts }; lines++; choices += opts.length; }
  const box = nodes.made.opts.find((o) => o.label === 'That box has no back.'); box.to = 'grass'; box.when = 'you have not taken what fell from it'; nodes.made.opts.splice(nodes.made.opts.indexOf(box) + 1, 0, { ...box, to: 'gone', when: 'you have taken what fell from it' }); choices++;
  docs['talk/toll'] = { name: 'The Toll Officer', title: 'The toll in the field, on the Deepwood’s road. He stops you himself', kind: 'game', order: 90, build: K.build, at: now, src: 'src/game/toll-talk.js',
    starts: [{ when: 'The first time: he stops you', to: 'halt' }, { when: 'You left before it was settled', to: 'still' }, { when: 'The same day, after you paid', to: 'again' }, { when: 'The same day, after you would not pay', to: 'sulk' }, { when: 'The same day, any other way', to: 'quiet' }, ...Object.keys(HOW).map((h) => ({ when: 'The next day: ' + HOW[h], to: 'n_' + h }))], nodes }; order++;
}
// The same man further up the road, counting people (Session 3958): his words read out of src/world/roadside-count.js as it stands.
{
  const src = 'src/world/roadside-count.js', text = fs.readFileSync(new URL('../../' + src, import.meta.url), 'utf8'), head = 'export const COUNT = {', i = text.indexOf(head); if (i < 0) throw new Error('no COUNT in ' + src);
  const T = new Function('S', 'pay', 'return {' + text.slice(i + head.length, text.indexOf('\n};', i)) + '\n}')({ c: { gold: 0 } }, () => {}), nodes = {};
  for (const n in T) { const [say, opts, , tell] = T[n]; nodes[n] = { ...(tell ? { tell: [{ when: '', text: tell }] } : {}), say: [{ when: '', text: say }], does: [], opts: opts.map(([label, to, has, act]) => ({ label, to, when: has ? 'you have 1 gold' : '', does: act ? ['You pay 1 gold'] : [], act: false })) }; lines++; choices += opts.length; }
  docs['talk/toll-count'] = { name: 'The Crown’s Counter', title: 'The toll officer again, a couple of days later, further up the Deepwood’s road. He stops you himself', kind: 'game', order: 90.5, build: K.build, at: now, src,
    starts: [{ when: 'He stops you', to: 'halt' }, { when: 'You speak to him again', to: 'again' }], nodes }; order++;
}
// The six who may speak when raiders have beaten you at sea: five captains, one to a ship, and the mate (Sessions 3972 and 4001).
{
  const ENDS = { yield: 'You hand over what was asked, and they go home', third: 'You hand over a third, and they go home', kill: 'She kills you', all: 'He takes the little there is', let: 'They let you off', refuse: 'You get up and fight on, one blow from death', paid: 'He pays you, and they go home', spared: 'They go home for nothing' }; let at = 0;
  const WHERE = { captain: 'Raiders have beaten you at sea. The captain who does it as a trade (13 ships in 40)', greedy: 'Raiders have beaten you at sea. The captain who wants half (9 ships in 40)', old: 'Raiders have beaten you at sea. The captain who was let go himself (6 ships in 40)', new: 'Raiders have beaten you at sea. The captain whose first time it is (7 ships in 40)', quiet: 'Raiders have beaten you at sea. The captain who kills you (5 ships in 40; half the time she says nothing first)', mate: 'Raiders have beaten you at sea, and their captain is dead' };
  for (const id in K.raid) {
    const T = K.raid[id], who = id.split(':')[1], nodes = {}, starts = { ask: 'You are down, and he asks', poor: 'You are down, with next to nothing on you', beg: 'You said no, and won' }; for (const n in starts) if (!T.nodes[n]) delete starts[n];
    for (const n in T.nodes) { const x = T.nodes[n], end = (l) => l.map((k) => ENDS[k] || (console.error('the raiders: ' + k), k)); nodes[n] = { ...(x.tell ? { tell: [{ when: '', text: x.tell }] } : {}), say: [{ when: '', text: x.say }], does: end(x.does), opts: x.opts.map((o) => ({ label: o.label, to: o.to, when: '', does: end(o.does), act: false })) }; lines++; choices += x.opts.length; }
    docs['talk/raid-' + who] = { name: T.name, title: WHERE[who], kind: 'game', order: 105 + at++, build: K.build, at: now, src: 'src/game/raid-talk.js', starts: Object.entries(starts).map(([to, when]) => ({ when, to })), nodes }; order++;
  }
}
// Your ship's crew (Session 3953): every word of src/game/crew-words.js as it stands. At supper more than one speaks, so a night is one text with who says what; what is called out is one line a place.
{
  const src = 'src/game/crew-words.js', W = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(new URL('../../' + src, import.meta.url), 'utf8'))), WHO = { gervase: 'Gervase', sera: 'Sera', idir: 'Idir' };
  const rows = (v) => (typeof v === 'string' ? [{ when: '', text: v }] : (v || []).map(([when, text]) => ({ when, text }))), put = (id, name, title, at, starts, nodes, from = src) => { docs['talk/crew-' + id] = { name, title, kind: 'game', order: 110 + at, build: K.build, at: now, src: from, starts: starts.map(([when, to]) => ({ when, to })), nodes }; order++; for (const n in nodes) { lines += nodes[n].say.length; choices += nodes[n].opts.length; } };
  const tree = (t) => Object.fromEntries(Object.entries(t).map(([n, x]) => [n, { ...(x.tell ? { tell: rows(x.tell) } : {}), say: rows(x.say), does: [], opts: (x.opts || []).map(([label, to, when]) => ({ label, to: to || null, when: when || '', does: [], act: label[0] === '(' })) }]));
  put('gervase-home', 'Gervase, on his bench', 'Portclare, once your ship floats. He asks to be taken round the harbour', 0, [['Your ship is in the water', 'home'], ['You said not today', 'again'], ['He is on his way to her', 'hat']], tree(W.GERVASE_HOME));
  for (const [key, id, name, title, at] of [['GERVASE', 'gervase', 'Gervase, aboard', 'Your ship: on his round of the harbour, and as one of the crew', 1], ['SERA', 'sera', 'Sera, on the quay and aboard', 'Portclare by night, once Ashenmoor has burned; then your ship', 2], ['IDIR', 'idir', 'Idir and his three soups', 'Portclare; then your ship’s stove', 3], ['FINN', 'finn', 'Finn, on the quay', 'Portclare, when you dock', 4]]) put(id, name, title, at, W[key].starts, tree(W[key].nodes));
  const nights = {}; W.SUPPERS.forEach((q) => { nights[q.id] = { say: [{ when: '', text: q.say.map(([w, t]) => WHO[w] + ': ' + t).join('\n') }], does: [], opts: (q.opts || []).map(([label, , ], i) => ({ label, to: q.id + '-' + (i + 1), when: '', does: [], act: false })) }; (q.opts || []).forEach(([, w, t], i) => { nights[q.id + '-' + (i + 1)] = { say: [{ when: '', text: WHO[w] + ': ' + t }], does: [], opts: [] }; }); });
  put('suppers', 'Supper aboard', 'Your ship, from seven to half past eight. One of these a night, by who is at the table', 5, W.SUPPERS.map((q) => [q.needs.map((w) => WHO[w]).join(', ') + (q.needs.length > 1 ? ' at the table' : ' alone with you'), q.id]), nights);
  const said = {}, begin = []; for (const [n, v] of Object.entries(W.SAID)) { const l = typeof v === 'string' ? ['Sera: ' + v] : typeof v[0] === 'string' ? [v[0] + ': ' + v[1]] : v.map(([w, t]) => w + ': ' + t); said[n] = { say: l.map((text, i) => ({ when: l.length > 1 ? 'number ' + (i + 1) : '', text })), does: [], opts: [] }; begin.push([({ start: 'You set off with Gervase', floats: 'Round each float', scrape: 'You scrape her side', scrapeHome: 'You scrape her on the way home', near: 'Coming in', renaud: 'Renaud, to himself' })[n] || 'Sera sees: ' + n, n]); }
  put('said', 'Called out aboard', 'Your ship. Said without your stopping to hear it; {way} is ahead, or off to one side', 6, begin, said);
  /* the two who want the last bunk, and the night of the raid (Session 4029): src/game/crew-raid-words.js, in the same four shapes */
  const src2 = 'src/game/crew-raid-words.js', R = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(new URL('../../' + src2, import.meta.url), 'utf8'))); Object.assign(WHO, { mildred: 'Mildred', wilf: 'Wilf' });
  put('mildred', 'Mildred, who tried to steal your ship', 'Portclare on the night of the raid; then your ship, if you give her the last bunk', 7, R.MILDRED.starts, tree(R.MILDRED.nodes), src2);
  put('wilf', 'Wilf, tied to her mast', 'Portclare on the night of the raid; then your ship, or his stall on the quay', 8, R.WILF.starts, tree(R.WILF.nodes), src2);
  const meals = {}, tables = [R.FOUR, ...R.AFTER]; for (const q of tables) { meals[q.id] = { say: [{ when: '', text: q.say.map(([w, t]) => WHO[w] + ': ' + t).join('\n') }], does: [], opts: (q.opts || []).map(([label], i) => ({ label, to: q.id + '-' + (i + 1), when: '', does: [], act: false })) }; (q.opts || []).forEach(([, w, t], i) => { meals[q.id + '-' + (i + 1)] = { say: [{ when: '', text: WHO[w] + ': ' + t }], does: [], opts: [] }; }); }
  put('raid-suppers', 'Supper after the raid', 'Your ship. First with both of them at the table, then with the one you kept', 9, tables.map((q) => [q.needs ? q.needs.map((w) => WHO[w]).join(', ') + ' at the table' : 'All six, before you choose', q.id]), meals, src2);
  const one = (t, when = '') => ({ when, text: t }), calls = {}, from = []; for (const [n, v] of Object.entries(R.CRIES)) { calls[n] = { say: [one(typeof v === 'string' ? v : v[0] + ': ' + v[1])], does: [], opts: [] }; from.push([{ warn: 'The day before', boat: 'They come', rail: 'They are over the rail', wilf: 'From their boat', hurt: 'Sera is hit', lost: 'You lost' }[n] || n, n]); }
  const more = (id, when, say) => { calls[id] = { say, does: [], opts: [] }; from.push([when, id]); };
  more('calls', 'Raiders at sea, with Mildred aboard', Object.entries(R.CALLS).map(([k, x]) => one('Mildred: ' + x, { new: 'the new captain', old: 'the old captain', trade: 'the big captain with the axe', greedy: 'the greedy captain', quiet: 'the quiet captain' }[k] || k)));
  for (const [w, x] of Object.entries(R.FOUGHT)) more('fought-' + w, WHO[w] + ', when raiders have come aboard', Object.entries(x).map(([k, s]) => one(s, { won: 'once they have given up', sore: 'the same, after being knocked down', quay: 'at Portclare, once they have given up', down: 'as she is knocked down', pot: 'during the fight', hides: 'as they come' }[k] || k)));
  more('hides', 'Mildred comes, with Wilf aboard', [one('Wilf: ' + R.HIDES)]); more('news', 'A trader at Wilf’s supper has news', Object.values(R.NEWS).map(([name, t]) => one(t, name)));
  more('guests', 'The two traders who come', R.GUESTS.map((g, i) => one(g.hi + '\n' + g.bye, 'number ' + (i + 1))));
  put('raid-said', 'Called out on the night of the raid', 'Your ship, at Portclare and at sea. Said without your stopping to hear it', 10, from, calls, src2);
}
// The masters of the trading ships (Session 3937): one short tree each, four of them, their words read out of src/game/seamasters.js as it stands. What a ship says of her own way is in square brackets.
{
  const src = 'src/game/seamasters.js', text = fs.readFileSync(new URL('../../' + src, import.meta.url), 'utf8'), lit = (from) => { const i = text.indexOf(from); if (i < 0) throw new Error('no ' + from + ' in ' + src); return new Function('return {' + text.slice(i + from.length, text.indexOf('\n};', i)) + '\n}')(); };
  const WHO = lit('const WHO = {'), SIGHTS = lit('export const SIGHTS = {'), one = (t) => [{ when: '', text: t }], o = (label, to, does = [], when = '') => ({ label, to, when, does, act: false });
  const tree = docs['talk/seamaster']; if (tree) { for (const n of Object.values(tree.nodes)) { lines -= n.say.length; choices -= n.opts.length; } delete docs['talk/seamaster']; order--; }   /* the game's own tree is one for all four: written out below instead */
  for (const u of [...unknown]) if (/sight\(\)|chartMark|when: $/.test(u)) unknown.delete(u);
  const PEOPLE = { aurenne: 'A trader of Aurenne', gate: 'A trader of the Coast' }; let at = 0;
  for (const people in WHO) WHO[people].forEach((m, i) => {
    const hub = () => [o('Where have you come from, and where are you bound?', 'way'), o('Is there anything out here worth seeing?', 'sight'), o('Farewell.', 'bye')];
    const nodes = {
      hub: { say: one(m.hello), does: [], opts: hub() }, more: { say: one(m.again), does: [], opts: hub() },
      way: { say: one(`${m.from} [the Coast], ${m.bound} [Aurenne]. ${m.want} [what is short there]. ${m.pay}`), does: [], opts: [o('Something else.', 'more')] },
      sight: { say: [...Object.values(SIGHTS).map((t) => ({ when: 'the nearest place you have not found', text: t })), { when: 'nothing near is left to find', text: m.none }], does: [], opts: [o('Would you mark it on my chart?', 'mark'), o('Something else.', 'more')] },
      mark: { say: one(m.mark), does: ['It is drawn on your chart'], opts: [o('Thank you.', 'more')] }, bye: { say: one(m.bye), does: [], opts: [] },
    };
    for (const n of Object.values(nodes)) { lines += n.say.length; choices += n.opts.length; }
    docs[`talk/master-${people}-${i + 1}`] = { name: `A ship’s master, ${i + 1} of ${WHO[people].length}`, title: PEOPLE[people] + ', met at sea', kind: 'game', order: 92 + at++, build: K.build, at: now, src, starts: [{ when: '', to: 'hub' }], nodes }; order++;
  });
}
docs['meta/talk'] = { at: now, build: K.build, people: order, lines, choices };
for (const u of unknown) console.error('not put into words: ' + u);
const out = process.argv.indexOf('--dir');
/* and which lines bring the list back: those that lead nowhere on, once a question has been on offer before them (`offered`, src/game/quests.js; Session 4165). Not where a price is paid, nor where his last word is the last (`ends`) */
for (const d of Object.values(docs)) {
  if (d.kind !== 'game' || !d.nodes || !Object.values(d.nodes).some((n) => (n.opts || []).some((o) => o.to))) continue;   /* (what is only called out has no list) */
  const N = d.nodes, ends = /raid-talk|toll-talk|varek-/.test(d.src || ''), after = new Set(), todo = Object.keys(N).filter((n) => (N[n].opts || []).some((o) => o.to && String(o.label).includes('?')));
  while (todo.length) for (const o of N[todo.pop()].opts || []) if (o.to && N[o.to] && !after.has(o.to)) { after.add(o.to); todo.push(o.to); }
  for (const n in N) if (!(N[n].opts || []).some((o) => o.to)) N[n].back = !ends && after.has(n) && !(N[n].does || []).some((w) => /^You pay/.test(w));
}
if (out > 0) { const dir = process.argv[out + 1]; fs.mkdirSync(dir, { recursive: true }); for (const [path, data] of Object.entries(docs)) fs.writeFileSync(`${dir}/${path.replace('/', '.')}.json`, JSON.stringify(data)); console.log(Object.keys(docs).length + ' documents in ' + dir); }
else console.log(JSON.stringify(docs, null, 1));
