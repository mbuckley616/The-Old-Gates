// index.html?sounds (Session 3864): every sound in the game, each on a button, to listen to without playing; and beside each a way to say that it is not right.
// Nearly all of them are worked out in code by sessions that cannot hear, so his ear is the only one there is, and until now it met a bad one by chance.
//
// It is a page of its own, listen.html, and the world is not loaded: `?sounds` on the game's address goes there. What there is comes from the code itself
// (soundsall.js), what each is called from soundlist.js; one with no name yet is listed first, as itself. What he marks is kept in this browser under a key
// of its own, which is no part of any save, until he clears it; one button makes it text to paste to Claude.
import { Sound } from './core/audio.js';
import { layAll, readyParts, kindOf, begin, stopAll } from './soundsall.js';
import { sets, GROUPS, MUTE } from './soundlist.js';
import { readyPiece } from './core/elementpiece.js';

const KEY = 'theoldgates.sounds', NEW = 'New: nobody has heard these';
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let kept = { marks: {}, vol: 0.8 }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* no store: the marks last as long as the page */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* the same */ } };

const rows = new Map();   /* name → { row, set, el, btn, rep, bad, note, kind } */
let on = null, t0 = 0, tick = null, again = 0, repeat = false, queue = [], last = 0;
const now = h('div', 'now', 'Nothing is playing'), copyBtn = h('button', 'copy', ''), out = h('textarea', 'out'), stopBtn = h('button', 'stop', 'Stop');

/* a context may begin only in a press, and a phone takes a moment over it */
async function awake() { Sound.init(); for (let i = 0; i < 40 && !Sound.ready; i++) { await new Promise((d) => setTimeout(d, 25)); if (i === 10) Sound.init(); } return Sound.ready; }
const paint = () => { for (const [n, r] of rows) { const is = n === on; r.el.classList.toggle('is-on', is); r.btn.setAttribute('aria-pressed', is); if (r.rep) { r.rep.classList.toggle('is-on', is && repeat); r.rep.setAttribute('aria-pressed', is && repeat); } } now.textContent = on ? (repeat ? 'Repeating: ' : 'Playing: ') + rows.get(on).row.label : 'Nothing is playing'; stopBtn.disabled = !on; };
function stop(keepQueue) { if (!keepQueue) queue = []; on = null; tick = null; again = 0; repeat = false; stopAll(); paint(); }
async function play(name, rep = false, keepQueue = false) {
  stop(keepQueue); if (!await awake()) { now.textContent = 'This browser gave no sound. Try tapping again.'; return; }
  if (/^stone_(reveal|gift|light)_/.test(name)) await readyPiece(name.split('_')[2]);   /* the piece itself, not what is sung until it is there */
  if (name === 'seal_gather') await readyPiece('wind', ['great']);   /* (and the long one, at a great gate) */
  const r = rows.get(name); on = name; repeat = rep; t0 = performance.now(); Sound.setVolume({ master: kept.vol, sfx: 0.9, ambience: 0.8, music: 0 });
  tick = begin(name, r.row.vol); again = tick ? 0 : t0 + (Sound.lasts(name) + (rep ? 0.35 : 0.25)) * 1000; paint();
}
setInterval(() => {
  const t = performance.now(), dt = Math.min(0.25, (t - last) / 1000); last = t; if (!Sound.ready) return;
  if (tick) { tick((t - t0) / 1000); if (queue.length && t - t0 > 5000) next(); }
  else if (on && t > again) { if (repeat) { again = t + (Sound.lasts(on) + 0.35) * 1000; begin(on, rows.get(on).row.vol); } else if (queue.length) next(); else { on = null; paint(); } }
  Sound.update(dt);
}, 30);
const next = () => { const n = queue.shift(); if (n) { play(n, false, true); rows.get(n).el.scrollIntoView({ block: 'nearest' }); } };

const marked = () => Object.keys(kept.marks).filter((n) => rows.has(n));
function words() {
  const L = marked(); if (!L.length) return '';
  return 'Sounds in The Old Gates that are not right:\n' + L.map((n) => { const r = rows.get(n), t = (kept.marks[n] || '').trim(); return `- ${r.set}: ${r.row.label} [${n}]${t ? '. ' + t : ''}`; }).join('\n');
}
function told() { const n = marked().length; copyBtn.textContent = n ? `Copy my notes (${n})` : 'Copy my notes'; copyBtn.disabled = !n; if (!out.hidden) out.value = words(); for (const b of document.querySelectorAll('[data-count]')) { const k = b.names.filter((q) => q in kept.marks).length; b.textContent = b.names.length + (k ? ` · ${k} not right` : ''); } }
async function copy() {
  const t = words(); out.value = t; out.hidden = false; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* he can copy it himself: it is on the page */ } }
  copyBtn.textContent = ok ? 'Copied. Paste it to Claude' : 'Copy the text below'; setTimeout(told, 2500);
}

function rowOf(row, set) {
  const el = h('div', 'row'), line = h('div', 'line'), kind = kindOf(row.name), btn = h('button', 'play', row.label), bad = h('button', 'bad', 'Not right'), note = h('input', 'note'); el.dataset.sound = row.name;
  btn.type = bad.type = 'button'; btn.onclick = () => (on === row.name && (tick || repeat) ? stop() : play(row.name)); note.placeholder = 'What is wrong with it? (a few words)'; note.maxLength = 200; note.setAttribute('aria-label', 'What is wrong with: ' + row.label);
  const set_ = () => { const is = row.name in kept.marks; el.classList.toggle('is-bad', is); bad.setAttribute('aria-pressed', is); note.hidden = !is; note.value = kept.marks[row.name] || ''; };
  bad.onclick = () => { if (row.name in kept.marks) delete kept.marks[row.name]; else kept.marks[row.name] = ''; keep(); set_(); told(); if (!note.hidden) note.focus({ preventScroll: true }); };
  note.oninput = () => { kept.marks[row.name] = note.value; keep(); if (!out.hidden) out.value = words(); };
  line.append(btn); let rep = null;
  if (kind === 'once') { rep = h('button', 'rep', 'Repeat'); rep.type = 'button'; rep.onclick = () => (on === row.name && repeat ? stop() : play(row.name, true)); line.append(rep); }
  line.append(bad); el.append(line, note); set_(); rows.set(row.name, { row, set, el, btn, rep, kind }); return el;
}
function groupOf(title, list, open, what) {
  const d = h('details', 'group'), s = h('summary'), n = h('span', 'n'), names = list.flatMap((q) => q.rows.map((r) => r.name)); d.open = open; n.dataset.count = 1; n.names = names; s.append(h('span', 'gt', title), n); d.append(s); if (what) d.append(h('p', 'what', what));
  for (const q of list) {
    const b = h('section'), top = h('div', 'top'), all = h('button', 'all', 'Play all'); all.type = 'button'; all.onclick = () => { queue = q.rows.map((r) => r.name); next(); };
    top.append(h('h3', null, q.title), all); b.append(top); if (q.since) b.append(h('p', 'what', 'Made this month (Session ' + q.since + '). Heard by nobody yet.'));
    for (const r of q.rows) b.append(rowOf(r, q.title)); d.append(b);
  }
  return d;
}

export async function open(root) {
  await Promise.all([layAll(), readyParts()]);
  const n = Sound.names(), all = sets(), named = new Set(all.flatMap((s) => s.rows.map((r) => r.name.split(':')[0])).concat(all.flatMap((s) => s.rows.map((r) => r.name))));
  const bare = [...n.once, ...n.beds, ...n.held].filter((k) => !named.has(k) && !MUTE.includes(k)); if (bare.length) all.unshift({ group: '', since: 1, title: 'Not named yet', rows: bare.map((k) => ({ name: k, label: k.replace(/_/g, ' '), vol: 1 })) });
  const bar = h('div', 'bar'), vol = h('input'), lab = h('label', 'vol', 'Volume '); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.02; vol.value = kept.vol; vol.setAttribute('aria-label', 'Volume'); vol.oninput = () => { kept.vol = +vol.value; keep(); Sound.setVolume({ master: kept.vol }); }; lab.append(vol);
  stopBtn.type = copyBtn.type = 'button'; stopBtn.onclick = () => stop(); copyBtn.onclick = copy; out.readOnly = true; out.hidden = true; out.setAttribute('aria-label', 'Your notes'); const btns = h('div', 'btns'); btns.append(stopBtn, copyBtn, lab); bar.append(now, btns, out);
  const fresh = all.filter((s) => s.since), music = h('a', null, 'The music has a page of its own.'); music.href = './?music';
  const p = h('p', 'what', 'Every sound in the game. Tap one to hear it. If it is not right, say so beside it, then copy your notes and paste them to Claude. '); p.append(music);
  root.replaceChildren(h('h1', null, 'The sounds'), p, h('p', 'small', 'On an iPhone, turn silent mode off first. Some of these are very deep, so use headphones if you can. Your notes stay in this browser.'), bar);
  if (fresh.length) root.append(groupOf(NEW, fresh, true, 'All of this game’s sounds were made this month. These are the ones you have said nothing about, so start here.'));
  for (const g of GROUPS) { const list = all.filter((s) => !s.since && s.group === g); if (list.length) root.append(groupOf(g, list, false)); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) stop(); });
  told(); paint(); root.dataset.ready = rows.size; window.Listen = { rows, play, stop, words, Sound, get on() { return on; }, get repeating() { return repeat; } };   /* (for a check: tests/smoke.test.mjs) */
}
open(document.getElementById('sounds')).catch((e) => { document.getElementById('sounds').textContent = 'The page did not open: ' + e.message; throw e; });
