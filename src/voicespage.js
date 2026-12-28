// index.html?voices (Session 3906): the voices of people and creatures three ways, side by side, for Michael to choose by ear. His note on ?sounds, 28 Dec 2026:
// what comes from a throat "sound[s] very 8-bit", and might a few recorded noises go before a line of talk, as Zelda does it?
//
// A page of its own, voices.html, and the world is not loaded. The sounds are the small files of sounds/voices/ (their CREDITS.md; tools/voices.mjs makes them), all
// at one loudness. Nothing here is in the game. Four parts: ten sounds, each A as it is now, B recorded, C worked out in code; three conversations of the game with a
// small sound before each line; a recorder for his own voice; and his choices as text to paste to Claude.
//
// THE RECORDER. The microphone is asked for when he presses record, and let go soon after. What he keeps lies in this browser's IndexedDB (`theoldgates.voices`) and
// nowhere else: nothing on this page sends anything. "Save them all" writes one .zip of .wav files, which he hands over himself.
const KEY = 'theoldgates.voices', DIR = 'sounds/voices/';
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const press = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
let kept = { pick: {}, talk: '', note: '' }; try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { /* no store: the choices last as long as the page */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* the same */ } told(); };

/* ---- what there is ---- */
export const WAYS = { a: 'As it is now', b: 'Recorded', c: 'New, in code' };
/* [the files' name, what it is, a word on what A is where the game has no such sound] */
export const SOUNDS = [
  ['hurt', 'A man, hurt'], ['effort', 'A man swinging a sword', 'Nobody makes a sound at a swing today. A is the blade alone.'], ['shout', 'A man’s shout'],
  ['gasp', 'A woman’s gasp', 'No woman gasps in the game. A is the breath you take as you come up from a dive.'], ['chuckle', 'A chuckle', 'No chuckle exists. A is one merry person in a tavern.'], ['grumble', 'A grumbled greeting', 'Nobody greets you aloud today. A is one person murmuring in a crowd.'],
  ['wolf', 'A wolf’s growl', 'B is a real dog and a wolf, slowed.'], ['bear', 'A bear’s roar', 'B is a real bear and a lion, slowed.'], ['troll', 'A troll', 'The troll borrows the Warden’s roar today. B is a man and a lion, slowed.'], ['dead', 'One of the dead, waking'],
];
/* the words are the game's own (src/game/quests.js; the smoke suite checks that they still are): [who, the sound before it, the line], and '' for you */
export const TALKS = [
  { who: 'Bram', what: 'the blacksmith', lines: [
    ['grumble', 'You came down off the crypt hill. Nobody comes down off the crypt hill. They get carried up it.'], ['', 'I woke up there. I don’t know how I came to it.'],
    ['chuckle', 'Then you know less than I do, and I know little enough. Edna will want a look at you. But not before I’ve had one.'], ['bram_sigh', 'I’ve asked the council thirty years to take that door seriously.'], ['bram_hmm', 'Five. Hm. You don’t look it.']] },
  { who: 'Mira', what: 'the apothecary', lines: [
    ['mira_hmm', 'You’re the one from the hill. You’re favouring the left knee and you’ve not slept properly — no, don’t answer, it wasn’t a question.'],
    ['mira_sigh', 'You tell me. I’m an apothecary; I notice things.'], ['mira_laugh', 'Six. And you pulled them with the root, which most don’t.']] },
  { who: 'Edna', what: 'the old woman of the council', lines: [
    ['edna_greet', 'Bram sent you? No. Then he hasn’t finished with you, and I’ll not have his leavings. Come back when he has.'],
    ['edna_sigh', 'So you’re the one from the hill. Sit down. My knees are bad and I will not say this twice.'], ['edna_laugh', 'Thirty years. I keep saying it. Go on — Corwin’s waiting, and I’ve a hip to rest.']] },
];
/* his own voice: [the file's name, what to do, how] */
export const PROMPTS = [
  ['hurt-1', 'Hurt, a little', 'Someone jabs you in the ribs. Short: “nh!”'], ['hurt-2', 'Hurt, badly', 'A hard blow. “Agh!”, with the breath knocked out after it.'], ['death', 'The last breath', 'A groan that runs out of air. Two seconds.'],
  ['effort-1', 'A quick swing', 'Teeth shut, a short “hup”.'], ['effort-2', 'A heavy swing', 'Like lifting a full crate: “hrrgh!”'], ['jump', 'A jump', 'A small “hff” through the nose.'], ['land', 'A hard landing', '“Oof.” Let the ground push it out of you.'],
  ['shout', 'A shout', '“Hoy!”, to someone across a field. Hold the phone further off.'], ['breath', 'Out of breath', 'Three tired breaths through the mouth.'], ['greet', 'A greeting', 'A nod you can hear: “mm.” Lips shut, falling.'], ['think', 'Thinking', '“Hmmm”, slowly, not quite sure.'],
  ['no', 'Not pleased', 'A grumble, low in the throat. No words.'], ['laugh', 'A chuckle', 'Two or three short ones, mouth nearly shut. Think of something funny.'], ['sigh', 'A sigh', 'Long day. In, then all of it out.'], ['surprise', 'Surprise', 'A quick breath in: “hah!”'], ['monster', 'A monster', 'As low and rough as you can. We slow it down: it becomes a troll.'],
];

/* ---- playing ---- */
const bytes = new Map(), player = new Audio(); let lit = null;
const file = (n) => DIR + n + '.mp3';
function dark() { if (lit) { lit.classList.remove('is-on'); lit = null; } }
function play(src, btn) { const again = lit === btn && !player.paused; player.pause(); dark(); if (again) return; player.src = bytes.get(src) || src; lit = btn; btn?.classList.add('is-on'); player.play().catch((e) => { if (e.name !== 'AbortError') { dark(); say('This browser gave no sound. Try tapping again.'); } }); }
player.onended = dark; document.addEventListener('visibilitychange', () => { if (document.hidden) { player.pause(); dark(); rec?.stop(); letGo(); } });
/* fetched ahead, so that a tap is answered at once; a tap before then plays the file itself */
const ahead = (l) => Promise.all(l.map((n) => fetch(file(n)).then((r) => { if (!r.ok) throw new Error(n); return r.blob(); }).then((b) => bytes.set(file(n), URL.createObjectURL(b))).catch(() => { /* played from its address */ })));

/* ---- his choices, as text ---- */
const copyBtn = press('copy', '', copy), out = h('textarea', 'out'), now = h('div', 'now', 'Tap a letter to hear it'), say = (t) => { now.textContent = t; };
const TALKED = { b: 'Yes, the recorded ones', c: 'Yes, the ones in code', no: 'No, keep talk silent' };
export function words() {
  const L = SOUNDS.filter(([n]) => kept.pick[n]).map(([n, t]) => `- ${t}: ${kept.pick[n] === 'none' ? 'none of them' : kept.pick[n].toUpperCase() + ' (' + WAYS[kept.pick[n]].toLowerCase() + ')'}`); if (kept.talk) L.push('- Small sounds in talk: ' + TALKED[kept.talk]); if (kept.note.trim()) L.push('- ' + kept.note.trim());
  return L.length ? 'The voices in The Old Gates, my choices:\n' + L.join('\n') : '';
}
function told() { const n = SOUNDS.filter(([k]) => kept.pick[k]).length; copyBtn.textContent = n ? `Copy my choices (${n} of ${SOUNDS.length})` : 'Copy my choices'; copyBtn.disabled = !words(); if (!out.hidden) out.value = words(); }
async function copy() { const t = words(); out.value = t; out.hidden = false; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch (e2) { /* he can copy it by hand */ } } out.hidden = ok; copyBtn.textContent = ok ? 'Copied. Paste it to Claude' : 'Copy the text below'; setTimeout(told, 2500); }

/* ---- the ten ---- */
function soundRow([n, title, what]) {
  const el = h('section', 'sound'), ways = h('div', 'three'), picks = {}; el.dataset.sound = n; el.append(h('h3', null, title)); if (what) el.append(h('p', 'small', what));
  const show = () => { for (const [k, b] of Object.entries(picks)) { const is = kept.pick[n] === k; b.setAttribute('aria-pressed', is); if (k !== 'none') b.textContent = is ? 'Chosen' : 'Choose'; } };
  const choose = (k) => () => { if (kept.pick[n] === k) delete kept.pick[n]; else kept.pick[n] = k; keep(); show(); };
  for (const k of 'abc') { const c = h('div', 'way'), p = press('hear', k.toUpperCase(), () => play(file(`${k}-${n}`), p)); p.append(h('span', 'way-name', WAYS[k])); p.setAttribute('aria-label', `Hear ${title}: ${WAYS[k]}`); picks[k] = press('pick', 'Choose', choose(k)); picks[k].setAttribute('aria-label', `Choose ${k.toUpperCase()} for: ${title}`); c.append(p, picks[k]); ways.append(c); }
  picks.none = press('none', 'None of these', choose('none')); el.append(ways, picks.none); show(); return el;
}

/* ---- talk ---- */
function talkPart() {
  const el = h('section'), sw = h('div', 'btns'), tabs = h('div', 'btns'), box = h('div', 'talk'), who = h('div', 'who'), text = h('p', 'line'), go = press('next', 'Begin', () => step()), ask = h('div', 'btns'); let way = 'b', T = TALKS[0], i = -1;
  el.id = 'talk'; el.append(h('h2', null, 'Small sounds in talk'), h('p', 'what', 'Yes, that is what Zelda does: a short sound for the mood, and the words in writing. Try it on three conversations from the game.'));
  const ways = [['b', 'Recorded'], ['c', 'New, in code'], ['', 'Silent, as now']].map(([k, t]) => { const b = press('way-of', t, () => { way = k; show(); sound(); }); b.k = k; return b; }), who_ = TALKS.map((t) => { const b = press('tab', t.who, () => { T = t; i = -1; show(); }); b.t = t; return b; });
  const sound = () => { const s = i >= 0 && T.lines[i][0]; player.pause(); dark(); if (s && way) play(file(`${way}-${s}`), null); };
  const show = () => { for (const b of ways) b.setAttribute('aria-pressed', b.k === way); for (const b of who_) b.setAttribute('aria-pressed', b.t === T); const l = T.lines[i]; who.textContent = l && !l[0] ? 'You' : `${T.who}, ${T.what}`; text.textContent = l ? l[1] : '…'; box.classList.toggle('is-you', !!l && !l[0]); go.textContent = i < 0 ? 'Begin' : i === T.lines.length - 1 ? 'Again' : 'Next line'; };
  function step() { i = i === T.lines.length - 1 ? 0 : i + 1; show(); sound(); }
  sw.append(...ways); tabs.append(...who_); box.append(who, text, go); show(); const picks = Object.entries(TALKED).map(([k, t]) => { const b = press('pick-talk', t, () => { kept.talk = kept.talk === k ? '' : k; keep(); mark(); }); b.k = k; return b; }), mark = () => { for (const b of picks) b.setAttribute('aria-pressed', kept.talk === b.k); }; ask.append(...picks); mark();
  el.append(sw, tabs, box, h('p', null, 'Do you want this in the game?'), ask); return el;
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
  const bar = h('div', 'bar'), btns = h('div', 'btns'), note = h('textarea', 'note'), stop = press('stop', 'Stop', () => { player.pause(); dark(); rec?.stop(); }); out.readOnly = true; out.hidden = true; out.setAttribute('aria-label', 'Your choices'); btns.append(stop, copyBtn); bar.append(now, btns, out);
  note.placeholder = 'Anything else? (a few words)'; note.value = kept.note; note.maxLength = 400; note.setAttribute('aria-label', 'Anything else'); note.oninput = () => { kept.note = note.value; keep(); };
  const what = h('p', 'what', 'Tap a letter to hear it, then choose the one you like. All three are equally loud. When you are done, copy your choices and paste them to Claude. None of this is in the game yet.'), ten = h('div'); ten.append(...SOUNDS.map(soundRow));
  const from = h('p', 'small', 'Who made the recordings: '), a = h('a', null, 'the credits'); a.href = 'https://github.com/mbuckley616/The-Old-Gates/blob/main/sounds/voices/CREDITS.md'; from.append(a, '.');
  root.replaceChildren(h('h1', null, 'Voices, three ways'), what, bar, ten, talkPart(), note, ownPart(), from); told(); root.dataset.ready = '1'; window.Voices = { SOUNDS, TALKS, PROMPTS, words, wav, zip, takes };
  ahead([...SOUNDS.flatMap(([n]) => ['a', 'b', 'c'].map((k) => `${k}-${n}`)), ...new Set(TALKS.flatMap((t) => t.lines.map((l) => l[0]).filter((n) => n && !SOUNDS.some((s) => s[0] === n)).flatMap((n) => ['b-' + n, 'c-' + n])))]).then(() => { root.dataset.fetched = bytes.size; });
}
open(document.getElementById('voices'));
