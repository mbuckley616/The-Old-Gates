// index.html?voices (Session 3935): the recorded voices of the game, every take of each in a row, for Michael to hear whether they belong together. He chose recordings on this page's
// first form (Session 3906), and wrote that some "sound too different from one another": so he marks those that do, and copies the list to Claude.
//
// A page of its own, voices.html, and the world is not loaded. What it plays is the game's own table (core/voicetable.js; sounds/voices/, whose CREDITS.md says who made them),
// all at one loudness; in the game each moment has a loudness of its own. At the foot, a recorder for his own voice.
//
// THE RECORDER. The microphone is asked for when he presses record, and let go soon after. What he keeps lies in this browser's IndexedDB (`theoldgates.voices`) and
// nowhere else: nothing on this page sends anything. "Save them all" writes one .zip of .wav files, which he hands over himself.
import { MOMENTS, NEW, VOICES, files, isNew, urlOf } from './core/voicetable.js';
const KEY = 'theoldgates.voices', MARKS = 'theoldgates.voices.marks';
/* a mark he made on a take that has been replaced is not a mark on the new one: `heard` is the list of new ones his marks were made under */
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const press = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
let kept = { odd: {}, good: {}, note: '' }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(MARKS) || '{}') }; } catch (e) { /* no store: the marks last as long as the page */ }
if (kept.heard !== NEW.join()) { for (const f of Object.keys(kept.odd)) if (isNew(f)) delete kept.odd[f]; for (const v in VOICES) if (files(v).some(isNew)) delete kept.good[v]; kept.heard = NEW.join(); }
const keep = () => { try { localStorage.setItem(MARKS, JSON.stringify(kept)); } catch (e) { /* the same */ } told(); };

/* his own voice: [the file's name, what to do, how] */
export const PROMPTS = [
  ['hurt-1', 'Hurt, a little', 'Someone jabs you in the ribs. Short: “nh!”'], ['hurt-2', 'Hurt, badly', 'A hard blow. “Agh!”, with the breath knocked out after it.'], ['death', 'The last breath', 'A groan that runs out of air. Two seconds.'],
  ['effort-1', 'A quick swing', 'Teeth shut, a short “hup”.'], ['effort-2', 'A heavy swing', 'Like lifting a full crate: “hrrgh!”'], ['jump', 'A jump', 'A small “hff” through the nose.'], ['land', 'A hard landing', '“Oof.” Let the ground push it out of you.'],
  ['shout', 'A shout', '“Hoy!”, to someone across a field. Hold the phone further off.'], ['breath', 'Out of breath', 'Three tired breaths through the mouth.'], ['greet', 'A greeting', 'A nod you can hear: “mm.” Lips shut, falling.'], ['think', 'Thinking', '“Hmmm”, slowly, not quite sure.'],
  ['no', 'Not pleased', 'A grumble, low in the throat. No words.'], ['laugh', 'A chuckle', 'Two or three short ones, mouth nearly shut. Think of something funny.'], ['sigh', 'A sigh', 'Long day. In, then all of it out.'], ['surprise', 'Surprise', 'A quick breath in: “hah!”'], ['monster', 'A monster', 'As low and rough as you can. We slow it down: it becomes a troll.'],
];

/* ---- playing ---- */
const bytes = new Map(), player = new Audio(); let lit = null, line = null;
function dark() { if (lit) { lit.classList.remove('is-on'); lit = null; } }
function begin(src, btn) { player.pause(); dark(); player.src = bytes.get(src) || src; lit = btn; btn?.classList.add('is-on'); player.play().catch((e) => { if (e.name !== 'AbortError') { hush(); say('This browser gave no sound. Try tapping again.'); } }); }
function play(src, btn) { const again = lit === btn && !player.paused; hush(); if (!again) begin(src, btn); }
/* a voice's takes one after another, a breath between */
function row(list, btn) { const again = line && line.btn === btn; hush(); if (again) return; line = { list, i: -1, btn, wait: 0 }; btn.classList.add('is-on'); btn.textContent = 'Stop'; on(); }
function on() { const l = line; if (!l) return; if (++l.i >= l.list.length) { hush(); return; } const [src, b, what] = l.list[l.i]; say(what); begin(src, b); }
function hush() { player.pause(); dark(); if (line) { clearTimeout(line.wait); line.btn.classList.remove('is-on'); line.btn.textContent = line.btn.dataset.says; line = null; } }
const ROW = 'Play them all in a row';
player.onended = () => { dark(); if (line) line.wait = setTimeout(on, 280); }; document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); rec?.stop(); letGo(); } });
/* fetched ahead, so that a tap is answered at once; a tap before then plays the file itself */
const ahead = async (l) => { for (let i = 0; i < l.length; i += 8) await Promise.all(l.slice(i, i + 8).map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.blob(); }).then((b) => bytes.set(u, URL.createObjectURL(b))).catch(() => { /* played from its address */ }))); };

/* ---- his marks, as text ---- */
const copyBtn = press('copy', '', copy), out = h('textarea', 'out'), now = h('div', 'now', 'Tap a number to hear it'), say = (t) => { now.textContent = t; };
const nameOf = (f) => { const [, m, n] = f.split('-'); return `${MOMENTS[m].toLowerCase()} ${n}`; };
export function words() {
  const L = []; for (const v in VOICES) { const odd = files(v).filter((f) => kept.odd[f]); if (odd.length) L.push(`- ${VOICES[v].name}: does not belong: ${odd.map((f) => `${nameOf(f)} (${f})`).join(', ')}`); else if (kept.good[v]) L.push(`- ${VOICES[v].name}: all belong together`); }
  if (kept.note.trim()) L.push('- ' + kept.note.trim()); return L.length ? 'The recorded voices in The Old Gates:\n' + L.join('\n') : '';
}
function told() { const n = Object.values(kept.odd).filter(Boolean).length; copyBtn.textContent = n ? `Copy my list (${n} marked)` : 'Copy my list'; copyBtn.disabled = !words(); if (!out.hidden) out.value = words(); }
async function copy() { const t = words(); out.value = t; out.hidden = false; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* he can copy it by hand */ } } out.hidden = ok; copyBtn.textContent = ok ? 'Copied. Paste it to Claude' : 'Copy the text below'; setTimeout(told, 2500); }

/* ---- a voice ---- */
const fresh = [];   /* the new ones, in the order of the page */
function voicePart(v) {
  const V = VOICES[v], el = h('section', 'sound'), list = []; el.dataset.voice = v; el.append(h('h3', null, V.name)); const all = press('all', ROW, () => row(list, all)); all.dataset.says = ROW; el.append(all);
  const good = press('good', '', () => { if (kept.good[v]) delete kept.good[v]; else kept.good[v] = 1; keep(); show(); }), marks = [], show = () => { const any = files(v).some((f) => kept.odd[f]); good.hidden = any; good.textContent = kept.good[v] ? 'You said: they belong together' : 'They belong together'; good.setAttribute('aria-pressed', !!kept.good[v]); for (const [f, b, c] of marks) { b.setAttribute('aria-pressed', !!kept.odd[f]); b.textContent = kept.odd[f] ? 'Odd one' : 'Mark'; c.classList.toggle('is-odd', !!kept.odd[f]); } };
  for (const m in V.takes) {
    if (!files(v, [m]).length) continue; el.append(h('p', 'moment', MOMENTS[m])); const g = h('div', 'takes');
    files(v, [m]).forEach((f) => { const c = h('div', 'way' + (isNew(f) ? ' is-new' : '')), what = `${V.name}: ${nameOf(f)}`, p = press('hear', f.split('-')[2], () => { play(urlOf(f), p); say(what); }), b = press('pick', '', () => { if (kept.odd[f]) delete kept.odd[f]; else { kept.odd[f] = 1; delete kept.good[v]; } keep(); show(); }); p.setAttribute('aria-label', 'Hear ' + what); b.setAttribute('aria-label', 'Does not belong: ' + what); marks.push([f, b, c]); list.push([urlOf(f), p, what]); if (isNew(f)) { p.append(h('span', 'new', 'new')); fresh.push([urlOf(f), p, what]); } c.append(p, b); g.append(c); });
    el.append(g);
  }
  el.append(good); show(); return el;
}

/* ---- his own voice ---- */
let rec = null, stream = null, lets = 0; const MOST = 6, takes = new Map(), ctxOf = () => (ctxOf.c ??= new (window.AudioContext || window.webkitAudioContext)());
function letGo() { clearTimeout(lets); for (const t of stream?.getTracks() || []) t.stop(); stream = null; }
const db = () => (db.p ??= new Promise((ok, no) => { const q = indexedDB.open(KEY, 1); q.onupgradeneeded = () => q.result.createObjectStore('takes'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
const store = async (mode, fn) => { try { const d = await db(); return await new Promise((ok, no) => { const t = d.transaction('takes', mode), r = fn(t.objectStore('takes')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); } catch (e) { say('This browser will not keep recordings after the page is closed. Save them before you leave.'); return null; } };
/* a recording as a plain .wav: one channel, 16 bits, the silence before and after it taken off */
export function wav(x, sr) {
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const edge = Math.max(0.004, pk * 0.03), m = Math.round(sr * 0.08); let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < edge) a++; while (b > a && Math.abs(x[b]) < edge) b--; const y = pk > 0.01 ? x.subarray(Math.max(0, a - m), Math.min(x.length, b + m * 3)) : x;
  const d = new DataView(new ArrayBuffer(44 + y.length * 2)), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); d.setUint32(4, 36 + y.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, y.length * 2, true);
  y.forEach((v, i) => d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true)); return { bytes: new Uint8Array(d.buffer), secs: y.length / sr, quiet: pk < 0.02 };
}
/* one .zip of them, nothing squeezed: the names go with the sounds, and every phone and computer opens it */
export function zip(list) {
  const T = zip.t ??= Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }, parts = [], dir = []; let at = 0;
  const head = (sig, size, set) => { const d = new DataView(new ArrayBuffer(size)); d.setUint32(0, sig, true); for (const [o, v, n] of set) (n === 4 ? d.setUint32(o, v, true) : d.setUint16(o, v, true)); return new Uint8Array(d.buffer); };
  for (const [name, b] of list) { const n = new TextEncoder().encode(name), c = crc(b), day = 0x5d9c; parts.push(head(0x04034b50, 30, [[4, 20, 2], [12, day, 2], [14, c, 4], [18, b.length, 4], [22, b.length, 4], [26, n.length, 2]]), n, b); dir.push(head(0x02014b50, 46, [[4, 20, 2], [6, 20, 2], [14, day, 2], [16, c, 4], [20, b.length, 4], [24, b.length, 4], [28, n.length, 2], [42, at, 4]]), n); at += 30 + n.length + b.length; }
  const size = dir.reduce((s, b) => s + b.length, 0); return new Blob([...parts, ...dir, head(0x06054b50, 22, [[8, list.length, 2], [10, list.length, 2], [12, size, 4], [16, at, 4]])], { type: 'application/zip' });
}
function ownPart() {
  const el = h('section'), save = press('save', 'Save them all as one file', saveAll), list = h('div'); el.id = 'own';
  el.append(h('h2', null, 'Your own voice'), h('p', 'what', 'Sixteen short sounds, about five minutes. Tap Record, make the sound, tap Stop. A quiet room and the phone a hand away is enough. Do as many as you like, in any order.'),
    h('p', 'what', 'Nothing is sent anywhere. The microphone is asked for only when you tap Record, and what you keep stays on this phone until you hand the file to Claude yourself.'));
  const good = (t) => (t?.kept ? t : t?.was || null);   /* the one he kept; a new try beside it does not take its place until he keeps that */
  const count = () => { const n = [...takes.values()].filter(good).length; save.textContent = n ? `Save them all as one file (${n})` : 'Save them all as one file'; save.disabled = !n; };
  function saveAll() { const l = PROMPTS.filter(([n]) => good(takes.get(n))).map(([n]) => [`old-gates-voices/${n}.wav`, good(takes.get(n)).bytes]), a = h('a'), u = URL.createObjectURL(zip(l)); a.href = u; a.download = 'old-gates-voices.zip'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); say('Saved as old-gates-voices.zip. Give that file to Claude.'); }
  for (const [n, title, how] of PROMPTS) {
    const row = h('div', 'own'), btns = h('div', 'btns'), state = h('span', 'state'), r = press('rec', 'Record', () => record()), hear = press('hear-own', 'Hear it', () => play(takes.get(n).url, hear)), yes = press('yes', 'Keep it', () => { const t = takes.get(n); t.kept = true; t.was = null; store('readwrite', (s) => s.put(takes.get(n).bytes, n)); paint(); }), gone = press('gone', 'Delete', () => { const t = takes.get(n); player.pause(); dark(); if (!t.kept && t.was) takes.set(n, t.was); else { takes.delete(n); store('readwrite', (s) => s.delete(n)); } paint(); });
    let busy = false, was = null; row.dataset.own = n;
    const put = (b, kept_, secs, quiet) => { takes.set(n, { bytes: b, url: URL.createObjectURL(new Blob([b], { type: 'audio/wav' })), kept: kept_, secs, quiet, was: good(takes.get(n)) }); };
    function paint() { const t = takes.get(n), live = busy && rec; r.textContent = live ? 'Stop' : busy ? 'One moment…' : t ? 'Do it again' : 'Record'; r.disabled = busy && !rec; r.classList.toggle('is-live', !!live); hear.hidden = !t || busy; yes.hidden = !t || busy || t.kept; gone.hidden = !t || busy; gone.textContent = t && !t.kept && t.was ? 'Keep the old one' : 'Delete'; state.textContent = live ? 'Listening. Make the sound, then tap Stop.' : !t || busy ? '' : t.quiet ? 'Very quiet. Hold the phone nearer?' : t.kept ? 'Kept' : `${t.secs.toFixed(1)} seconds`; row.classList.toggle('is-kept', !!t?.kept); count(); }
    async function record() {
      if (busy) { rec?.stop(); return; } if (rec) return; player.pause(); dark(); busy = true; paint(); clearTimeout(lets); const chunks = [];
      try {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('none');
        stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const m = new MediaRecorder(stream); m.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); }; const done = new Promise((ok) => { m.onstop = ok; }); m.start(); rec = { stop: () => { if (m.state !== 'inactive') m.stop(); } }; was = setTimeout(() => rec?.stop(), MOST * 1000); paint(); await done; clearTimeout(was); rec = null; paint();
        const a = await ctxOf().decodeAudioData(await new Blob(chunks, { type: m.mimeType }).arrayBuffer()), w = wav(a.getChannelData(0), a.sampleRate); put(w.bytes, false, w.secs, w.quiet); say(title + ': tap Hear it, then keep it or do it again.');
      } catch (e) { rec = null; say(e.name === 'NotAllowedError' ? 'The microphone was refused. Allow it for this site in the browser’s settings, then tap Record.' : e.message === 'none' ? 'This browser cannot record.' : 'That one did not record. Try again.'); }
      busy = false; lets = setTimeout(letGo, 20000); paint();
    }
    btns.append(r, hear, yes, gone); row.append(h('h3', null, title), h('p', 'small', how), btns, state); list.append(row); paint();
    store('readonly', (s) => s.get(n)).then((b) => { if (b && !takes.has(n)) { put(b, true, (b.length - 44) / 88200, false); paint(); } });
  }
  el.append(list, save, h('p', 'small', 'Only the ones you keep go in the file.')); return el;
}

export function open(root) {
  const bar = h('div', 'bar'), btns = h('div', 'btns'), note = h('textarea', 'note'), stop = press('stop', 'Stop', () => { hush(); rec?.stop(); }); out.readOnly = true; out.hidden = true; out.setAttribute('aria-label', 'Your list'); btns.append(stop, copyBtn); bar.append(now, btns, out);
  note.placeholder = 'Anything else? (a few words)'; note.value = kept.note; note.maxLength = 400; note.setAttribute('aria-label', 'Anything else'); note.oninput = () => { kept.note = note.value; keep(); };
  const what = h('p', 'what', 'Each box is one person or creature. Play its sounds in a row and listen: do they come from the same throat, in the same room? Mark the ones that do not belong, then copy your list and paste it to Claude. These are in the game now. On this page they are all equally loud; in the game a shout is louder than a swing.'), box = h('div');
  const from = h('p', 'small', 'Who made the recordings: '), a = h('a', null, 'the credits'); a.href = 'https://github.com/mbuckley616/The-Old-Gates/blob/main/sounds/voices/CREDITS.md'; from.append(a, '.');
  fresh.length = 0; const parts = Object.keys(VOICES).filter((v) => files(v).length).map(voicePart), says = `Play only the ${fresh.length} new ones`, only = press('all only', says, () => row(fresh, only)); only.dataset.says = says; only.hidden = !fresh.length; box.append(...parts);
  root.replaceChildren(h('h1', null, 'The recorded voices'), what, only, bar, box, note, ownPart(), from); told(); root.dataset.ready = '1'; window.Voices = { VOICES, files, urlOf, PROMPTS, words, wav, zip, takes };
  ahead(Object.keys(VOICES).flatMap((v) => files(v)).map(urlOf)).then(() => { root.dataset.fetched = bytes.size; });
}
open(document.getElementById('voices'));
