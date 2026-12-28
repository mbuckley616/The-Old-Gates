// index.html?stones (Session 3915): what is heard as an old stone gives its power, one piece for each of the six elements (and three for fire), for Michael to judge by ear. His words of
// 28 Dec 2026 are at the head of core/elementpiece.js; tools/elementpieces.py writes the pieces.
//
// A page of its own, stones.html, and the world is not loaded. Each piece is played from its four layers (sounds/stones/<piece>-<layer>.mp3), which add up to the one file the
// game plays, begun on the same instant, so that any of them can be turned down, off or up while it goes on. What he sets is kept in this browser (`theoldgates.stones`), and one
// button makes it text to paste to Claude. Nothing on this page changes the game.
import { lead, fileOf } from './core/elementpiece.js';
const KEY = 'theoldgates.stones', LONG = 9.6;
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const press = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
let kept = { set: {}, says: {}, note: '' }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* no store: it lasts as long as the page */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* the same */ } told(); };

/* [the piece, its name, what each layer is]. The machine is the same one in all six */
export const LAYERS = [['element', 'The element'], ['instrument', 'The instrument'], ['voices', 'The voices'], ['machine', 'The machine']];
export const PIECES = [
  ['wind', 'Wind', ['a whirlwind, whips of air, dust', 'flute, recorders, clarinet, bassoon', 'a choir that breathes in and is blown out', 'light and airy']],
  ['water', 'Water', ['a river that becomes a waterfall', 'a harp, running', 'voices that slide into each other', 'rounder, with a wobble']],
  ['stone', 'Stone', ['rock breaking and grinding, roots snapping', 'frame drums and a tuba', 'men, one hard shout to a step', 'low and heavy']],
  /* fire, three ways (Session 3946): his "deeper/darker/more intense". The first is the pick, and the one the game plays; when he has chosen, the other two go */
  ['fire-crush', 'Fire 1: slow and crushing', ['blasts of flame, shut off with each stroke', 'one very low string, a drum, an anvil, and a lot of silence', 'men, low, held under the strokes', 'driven hard']],
  ['fire-drive', 'Fire 2: fast and driving', ['the same flame, in short bursts', 'the same string, choked, in fast threes', 'low shouts on the strong strokes', 'driven hard']],
  ['fire-engine', 'Fire 3: machine', ['the same flame, in time with it', 'no guitar: an electric growl that opens and shuts', 'low shouts on the strong strokes', 'driven hard']],
  ['shadow', 'Shadow', ['a deep rumble that never settles', 'plucked strings and piano that do not agree', 'voices sliding, mouths nearly shut', 'distorted and wavering']],
  ['light', 'Light', ['shimmer: glasses, chimes, small bells', 'an orchestra finding its A', 'the same A, sung in five octaves', 'thin and bright']],
];
export const STEPS = [['off', 'Off', 0], ['soft', 'Softer', 0.45], ['made', 'As made', 1], ['loud', 'Louder', 1.7]];
const level = (el, l) => STEPS.find(([k]) => k === (kept.set[el + '-' + l] || 'made'))[2];

/* ---- playing: four files begun together */
let ctx = null, on = null, turn = 0; const files = new Map(), rows = {};
const bytes = (n) => { let p = files.get(n); if (!p) { p = fetch(fileOf(n)).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }); files.set(n, p); p.catch(() => files.delete(n)); } return p; };
/* (a phone with its ringer off keeps a page like this silent unless it says it is playing music) */
function wake() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not asked of this one */ } } if (ctx.state !== 'running') ctx.resume(); return ctx; }
function stop() { turn++; if (!on) return; const o = on; on = null; o.all.gain.setTargetAtTime(0, ctx.currentTime, 0.04); for (const s of o.src) s.stop(ctx.currentTime + 0.3); show(); }
async function play(el) {
  const again = on && on.el === el; stop(); if (again) return; const c = wake(), me = turn; say('Getting ' + rows[el].name + '…');
  let B; try { B = await Promise.all(LAYERS.map(async ([l]) => c.decodeAudioData((await bytes(el + '-' + l)).slice(0)))); } catch (e) { if (me === turn) say('That one did not come. Try again.'); return; } if (me !== turn) return;
  const all = c.createGain(), t = c.currentTime + 0.08; all.gain.value = 0.8; all.connect(c.destination); const gains = {}, src = B.map((b, i) => { const l = LAYERS[i][0], s = c.createBufferSource(), g = gains[l] = c.createGain(); g.gain.value = level(el, l); s.buffer = b; s.connect(g); g.connect(all); s.start(t, lead(b) + 0.02); return s; });
  const o = on = { el, src, gains, all, t }; src[0].onended = () => { if (on === o) { on = null; show(); } }; show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
const now = h('div', 'now', 'Tap one to hear it'), say = (t) => { now.textContent = t; };
function show() { for (const [k, r] of Object.entries(rows)) { const is = on && on.el === k; r.el.classList.toggle('is-on', !!is); r.word.textContent = is ? 'Stop' : 'Hear ' + r.name; if (!is) r.bar.style.transform = 'scaleX(0)'; } say(on ? 'Playing: ' + rows[on.el].name : 'Tap one to hear it'); }
(function along() { if (on) rows[on.el].bar.style.transform = `scaleX(${Math.max(0, Math.min(1, (ctx.currentTime - on.t) / LONG))})`; requestAnimationFrame(along); })();

/* ---- what he set, as text */
const copyBtn = press('copy', 'Copy what I set', copy), out = h('textarea', 'out');
export function words() {
  const L = PIECES.map(([el, name]) => { const c = LAYERS.filter(([l]) => kept.set[el + '-' + l]).map(([l, t]) => t.toLowerCase() + ' ' + STEPS.find(([k]) => k === kept.set[el + '-' + l])[1].toLowerCase()), v = kept.says[el]; return c.length || v ? `- ${name}: ${[v === 'yes' ? 'good' : v === 'no' ? 'not right' : '', ...c].filter(Boolean).join(', ')}` : ''; }).filter(Boolean); if (kept.note.trim()) L.push('- ' + kept.note.trim());
  return L.length ? 'The old stones in The Old Gates, what I set:\n' + L.join('\n') : '';
}
function told() { copyBtn.textContent = 'Copy what I set'; copyBtn.disabled = !words(); if (!out.hidden) out.value = words(); }
async function copy() { const t = words(); out.value = t; out.hidden = false; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* he can copy it by hand */ } } out.hidden = ok; copyBtn.textContent = ok ? 'Copied. Paste it to Claude' : 'Copy the text below'; setTimeout(told, 2500); }

function piece([el, name, what]) {
  const box = h('section', 'piece'), hear = press('hear', '', () => play(el)), word = h('span', null, 'Hear ' + name), bar = h('i'), two = h('div', 'two'); box.dataset.piece = el; hear.append(word, bar); rows[el] = { el: box, word, bar, name }; box.append(h('h2', null, name), hear);
  LAYERS.forEach(([l, title], i) => {
    const row = h('div', 'layer'), set = h('div', 'set'), key = el + '-' + l, B = STEPS.map(([k, t]) => press('step', t, () => { if (k === 'made') delete kept.set[key]; else kept.set[key] = k; if (on && on.el === el) on.gains[l].gain.setTargetAtTime(level(el, l), ctx.currentTime, 0.03); mark(); keep(); })), mark = () => B.forEach((b, j) => b.setAttribute('aria-pressed', STEPS[j][0] === (kept.set[key] || 'made')));
    B.forEach((b, j) => b.setAttribute('aria-label', `${name}, ${title.toLowerCase()}: ${STEPS[j][1]}`)); set.append(...B); mark(); row.append(h('h3', null, title), h('div', 'small', what[i]), set); box.append(row);
  });
  const V = [['yes', 'Good'], ['no', 'Not right']].map(([k, t]) => press('says', t, () => { if (kept.says[el] === k) delete kept.says[el]; else kept.says[el] = k; mark(); keep(); })), mark = () => V.forEach((b, j) => b.setAttribute('aria-pressed', kept.says[el] === ['yes', 'no'][j])); V.forEach((b, j) => b.setAttribute('aria-label', name + ': ' + ['good', 'not right'][j])); mark(); two.append(...V); box.append(two); return box;
}
export function open(root) {
  const bar = h('div', 'bar'), btns = h('div', 'btns'), note = h('textarea', 'note'); out.readOnly = true; out.hidden = true; out.setAttribute('aria-label', 'What you set'); btns.append(press('stop', 'Stop', stop), copyBtn); bar.append(now, btns, out);
  note.placeholder = 'Anything else? (a few words)'; note.value = kept.note; note.maxLength = 600; note.setAttribute('aria-label', 'Anything else'); note.oninput = () => { kept.note = note.value; keep(); };
  const from = h('p', 'small', 'Whose recordings are in these: '), a = h('a', null, 'the credits'); a.href = 'https://github.com/mbuckley616/The-Old-Gates/blob/main/sounds/stones/CREDITS.md'; from.append(a, '.');
  root.replaceChildren(h('h1', null, 'As an old stone gives its power'), h('p', 'what', 'One piece for each element, and three to choose from for Fire. Tap one to hear it. Each has four layers: turn any of them off, down or up while it plays. When you are done, copy what you set and paste it to Claude.'), bar, ...PIECES.map(piece), note, from); told(); root.dataset.ready = '1'; window.Stones = { PIECES, LAYERS, words, get on() { return on; }, get ctx() { return ctx; } };
  /* fetched ahead, one piece after another, so that a tap is answered at once */
  (async () => { let n = 0; for (const [el] of PIECES) n += (await Promise.allSettled(LAYERS.map(([l]) => bytes(el + '-' + l)))).filter((r) => r.status === 'fulfilled').length; root.dataset.fetched = n; })();
}
open(document.getElementById('stones'));
