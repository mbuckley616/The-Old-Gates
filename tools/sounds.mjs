// Every sound in the game, each played by itself and measured, for a builder who cannot hear (Session 3864). Beside tools/roomsounds.mjs, which renders a place as
// it is played, this takes the sounds one at a time, through the game's own graph (core/audio.js) on an offline context in headless Chromium. About a minute.
//
//   node tools/sounds.mjs                      every sound: what is wrong, then the sets with an outlier in them
//   node tools/sounds.mjs --all                and a line for every one of them
//   node tools/sounds.mjs --only=fog_,ib_      those whose name begins so, a line each
//   node tools/sounds.mjs --list               no browser: what is in the code and has no row on the page (src/soundlist.js), and what is played that nothing makes
//   … --dir=../main --json=out.json            another checkout (with this session in it), and the numbers to a file
//
// What there is comes from the code (src/soundsall.js), its set and how loud the game plays it from src/soundlist.js. A line, in dB:
//   loud    how loud as an ear weighs it: K-weighted, its loudest 0.4 s (LUFS). Ten more is twice as loud
//   peak    its highest sample, before the last bend in the graph: over -1.4 it is bent, over 0 it would be cut off square
//   secs    how long it lasts, dry, to 50 dB under its peak
//   l m h   where its weight lies: % under 250 Hz, to 2000, and over
//   begin   its first sample out of silence, % of its peak; end: what was sounding in the 3 ms before it stops, the same. A big one is a click
//   kind    how far it is from the middle of its set
//   over    how far it stands over the place it belongs to, in the octave where it stands highest. Under 0 it is not plainly heard
// Not a suite: it checks nothing and never runs in CI. Numbers find what is broken and never say what is good.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve, root } from './serve.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; }, has = (k) => process.argv.includes('--' + k);
const dir = path.resolve(root, arg('dir', '.')), only = arg('only', '').split(',').filter(Boolean), { sets, MUTE } = await import(pathToFileURL(path.join(dir, 'src/soundlist.js')));
const SETS = sets(), listed = SETS.flatMap((s) => s.rows.map((r) => ({ ...r, set: s.title })));

/* ---- the code, read ---- */
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
const made = new Map(), played = new Map(), text = new Map(walk(path.join(dir, 'src')).filter((f) => !/soundlist\.js$/.test(f)).map((f) => [path.relative(dir, f), fs.readFileSync(f, 'utf8')]));
for (const [f, s] of text) {
  for (const m of s.matchAll(/\bdef\(\s*'(\w+)'\s*,/g)) made.set(m[1], [...(made.get(m[1]) || []), f]);
  for (const m of s.matchAll(/(?:\bsay|\bcry|[sS]ound\.play|\bsayP|snd\.play)\(\s*'(\w+)'\s*[,)]/g)) played.set(m[1], f);
}
const names = new Set(listed.map((r) => r.name)), noRow = [...made.keys()].filter((n) => !names.has(n) && !MUTE.includes(n)), twice = [...made].filter(([, l]) => l.length > 1);
const silentName = (n, all) => !all.has(n) && !['step'].includes(n);
console.log(`${made.size} sounds are written out in src/, ${listed.length} rows are on the page.`);
if (noRow.length) console.log('In the code, with no row on the page (src/soundlist.js): ' + noRow.map((n) => `${n} (${made.get(n)[0]})`).join(', '));
if (twice.length) console.log('Made twice, and only the later is ever heard: ' + twice.map(([n, l]) => `${n} (${l.join(', ')})`).join(', '));
{ const all = new Set([...made.keys(), ...names]), gone = [...played].filter(([n]) => silentName(n, all)); if (gone.length) console.log('Played, and nothing makes it: ' + gone.map(([n, f]) => `${n} (${f})`).join(', ')); }
{ const body = [...text].filter(([f]) => !/soundsall|soundspage/.test(f)).map(([, s]) => s).join('\n'), idle = [...made.keys()].filter((n) => (body.match(new RegExp(`['"\`]${n}['"\`]`, 'g')) || []).length < 2 && !/_far$/.test(n)); if (idle.length) console.log('Made, and nothing plays it by name: ' + idle.join(', ')); }
if (has('list')) process.exit(0);

/* ---- where each is heard: the beds it must stand over, as `Sound.ambience` takes them. By set, or by a name ---- */
const PLACES = { sea: ['coast:sea', 0.9, 'wind', 0.4], ship: ['hull', 0.7, 'wind', 0.4], quay: ['coast:lap', 0.9, 'wind', 0.2], open: ['wind', 0.4], rain: ['rain', 1], falls: ['falls', 0.7], hall: ['gale', 1], furnace: ['furnace', 1], cave: ['rock', 1], tomb: ['tomb', 1], embers: ['embers', 1], vault: ['tide', 0.6], fount: ['coast:fount', 1], town: ['crowd:talk', 1], city: ['iron:forge', 1], inn: ['crowd:merry', 1], mark: ['mark:snow', 0.7, 'mark:brash', 0.6], quiet: [] };
const WHERE = [[/^The Mark: the snowy city/, 'mark'], [/fog/, 'ship'], [/^Other ships|^Your ship/, 'ship'], [/harbor/, 'quay'], [/island|ship on the rock|great ice|lighthouse|drowned town|rings/, 'sea'], [/thing in the ice|ice cave/, 'cave'], [/Leviathan|spirits/, 'hall'], [/great gate of water|drowned dungeon/, 'cave'], [/furnace/, 'furnace'], [/burnt crypt/, 'embers'], [/fountain/, 'fount'], [/quarry/, 'cave'], [/Coeur de Vie|guard/, 'town'], [/bells and hammers/, 'city'], [/People indoors/, 'inn'], [/menus|Good news|Your pack|locks/, 'quiet'], [/crab/, 'sea'], [/Warden|dead|being of light/, 'tomb']];
const placeOf = (r) => (r.name === 'dipper' ? 'falls' : (WHERE.find(([q]) => q.test(r.set)) || [0, 'open'])[1]);

/* ---- the browser's part ---- */
const SR = 44100;
const RENDER = async ({ jobs, dry, sr }) => {
  const W = globalThis, rest = () => new Promise((d) => setTimeout(d, 0)), total = jobs.reduce((s, q) => s + q.slot, 0.5), off = new OfflineAudioContext(2, Math.ceil(total * sr), sr); Object.defineProperty(off, 'state', { get: () => 'running' }); W.AudioContext = function () { return off; };
  /* the last bend taken away, so that the peak is read before it; and in the dry pass, every echo with it */
  off.createWaveShaper = () => off.createGain(); const conv = off.createConvolver.bind(off); let nth = 0; off.createConvolver = () => { if (!dry && nth++ !== 1) return conv(); const g = off.createGain(); g.gain.value = 0; return g; };   /* (the second is the glass piano’s own room, seven seconds long, and nothing here plays in it) */
  let seed = 1; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const [A, { Sound }, { Chatter }] = await Promise.all([import('/src/soundsall.js'), import('/src/core/audio.js'), import('/src/core/chatter.js')]); await A.layAll(); await A.readyParts(); Sound.init(); Chatter.offline = true; Sound.setVolume({ master: 0.8, sfx: 0.9, ambience: 0.8, music: 0.6 });
  const kinds = {}, at = [], errs = [], warn = console.warn; console.warn = (...a) => { errs.push(a.map((x) => x?.message || x).join(' ')); };
  let t = 0.25; for (const q of jobs) {
    q.at = t; q.kind = q.names ? 'on' : A.kindOf(q.name); let run = null;
    at.push([t, () => { seed = [...(q.name || q.key)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7); try { if (q.piece) Sound.demo(q.piece); else if (q.names) { const L = []; for (let i = 0; i < q.names.length; i += 2) L.push([q.names[i], q.names[i + 1]]); run = L.map(([n, v]) => A.begin(n, v)); } else { const f = A.begin(q.name, q.vol); if (f) run = [f]; } } catch (e) { errs.push(q.name + ': ' + e.message); } }]);
    /* what goes on is stepped as the game steps it. (Two beds of the open air are one call to `ambience`: the last would win, so they are asked for one at a time) */
    if (q.kind === 'on') { const n = Math.floor((q.slot - 1.6) / 0.05); for (let i = 1; i <= n; i++) at.push([t + i * 0.05, () => { if (run) for (const f of run) f(i * 0.05); Sound.update(0.05); }]); at.push([t + q.slot - 1.5, () => { A.stopAll(); if (q.piece) Sound.demo(null); }]); for (let i = 1; i < 28; i++) at.push([t + q.slot - 1.5 + i * 0.05, () => Sound.update(0.05)]); }
    else at.push([t + Sound.lasts(q.name) + 0.14, () => Sound.update(0.016)]);
    t += q.slot;
  }
  at.sort((a, b) => a[0] - b[0]); let i = 0; const next = () => { if (i >= at.length) return; const u = Math.floor(at[i][0] * sr / 128); off.suspend(u * 128 / sr).then(async () => { while (i < at.length && Math.floor(at[i][0] * sr / 128) <= u) at[i++][1](); if (i % 40 === 0) await rest(); next(); off.resume(); }); }; next();
  const buf = await off.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)]; console.warn = warn;
  /* ---- measured ---- */
  const bq = (type, f, Q, gain = 0) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * Q), A2 = 10 ** (gain / 40), s = 2 * Math.sqrt(A2) * a; let b0, b1, b2, a0, a1, a2;
    if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; } else if (type === 'bp') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
    else { b0 = A2 * (A2 + 1 + (A2 - 1) * c + s); b1 = -2 * A2 * (A2 - 1 + (A2 + 1) * c); b2 = A2 * (A2 + 1 + (A2 - 1) * c - s); a0 = A2 + 1 - (A2 - 1) * c + s; a1 = 2 * (A2 - 1 - (A2 + 1) * c); a2 = A2 + 1 - (A2 - 1) * c - s; } return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]; };
  const run = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let p = 0, q = 0; for (let k = 0; k < x.length; k++) { const v = x[k], o = b0 * v + p; p = b1 * v - a1 * o + q; q = b2 * v - a2 * o; y[k] = o; } return y; };
  /* power, a hundredth of a second at a time; and its loudest 0.4 s, or the middle of what goes on */
  const H = Math.floor(sr / 100), pow = (xs) => { const n = Math.floor(xs[0].length / H), e = new Float64Array(n); for (const x of xs) for (let k = 0; k < n; k++) { let s = 0; for (let m = k * H; m < k * H + H; m++) s += x[m] * x[m]; e[k] += s / H; } return e; };
  const peak4 = (e, long) => { if (long) { let s = 0, c = 0; for (let k = 200; k < e.length - 160; k++) { s += e[k]; c++; } return s / Math.max(1, c); } let s = 0, m = 0; for (let k = 0; k < e.length; k++) { s += e[k]; if (k >= 40) s -= e[k - 40]; if (s > m) m = s; } return m / 40; };
  const res = []; for (const q of jobs) {
    const a = Math.floor((q.at - 0.01) * sr), b = Math.floor((q.at + q.slot - 0.02) * sr), x = ch.map((c) => c.subarray(a, b)), long = q.kind === 'on', r = { name: q.name, key: q.key, kind: q.kind }; let pk = 0, bad = 0;
    for (const c of x) for (let k = 0; k < c.length; k++) { const v = Math.abs(c[k]); if (v > pk) pk = v; else if (v !== v) bad++; } r.peak = pk; r.nan = bad;
    if (dry) {
      let first = -1, last = -1, tail = -1; const m = (k) => Math.max(Math.abs(x[0][k]), Math.abs(x[1][k])); for (let k = 0; k < x[0].length; k++) { const v = m(k); if (v > 1e-5 && first < 0) first = k; if (v > pk * 0.00316) last = k; if (v > 2e-5) tail = k; }
      r.secs = first < 0 ? 0 : (last - first) / sr; r.begin = first < 0 || !pk ? 0 : m(first) / pk; let s = 0; const w = Math.floor(sr * 0.003); for (let k = Math.max(0, tail - w); k < tail; k++) s += m(k) ** 2; r.end = pk ? Math.sqrt(s / w) / pk : 0; r.endAbs = r.end * pk;
    } else {
      r.loud = peak4(pow(x.map((c) => run(run(c, bq('hs', 1500, 0.707, 4)), bq('hp', 38, 0.5)))), long); r.oct = [63, 125, 250, 500, 1000, 2000, 4000, 8000].map((f) => peak4(pow(x.map((c) => run(c, bq('bp', f, 1.41)))), long));
    }
    res.push(r); if (res.length % 10 === 0) await rest();
  }
  return { res, errs };
};

const want = listed.filter((r) => !only.length || only.some((o) => r.name.startsWith(o))), server = await serve(0, dir), base = `http://127.0.0.1:${server.address().port}/`, { chromium } = await import('playwright'), exe = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(fs.existsSync(chromium.executablePath()) || !fs.existsSync(exe) ? {} : { executablePath: exe });
async function batch(jobs, dry) {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('  page: ' + e.message)); await page.route(/\/sounds\/(?!icebound)|favicon/, (r) => r.abort());
  try { await page.goto(base + 'ui.css'); return await page.evaluate(RENDER, { jobs, dry, sr: SR }); } finally { await page.close(); }
}
/* how long each lasts, and which go on */
const info = await (async () => { const p = await browser.newPage(); await p.goto(base + 'ui.css'); const r = await p.evaluate(async (names) => { const A = await import('/src/soundsall.js'), n = await A.layAll(), { Sound } = await import('/src/core/audio.js'); return { ...n, of: names.map((k) => [k, A.kindOf(k), Sound.lasts(k)]) }; }, want.map((r) => r.name)); await p.close(); return r; })();
const live = [...info.once, ...info.beds, ...info.held], gone = live.filter((n) => !MUTE.includes(n) && !listed.some((r) => r.name === n || r.name.startsWith(n + ':'))), none = info.of.filter((q) => !q[1]).map((q) => q[0]);
if (gone.length) console.log('In the audio as it runs, with no row on the page: ' + gone.join(', ')); if (none.length) console.log('A row on the page that nothing answers to: ' + none.join(', ')); if (info.twice.length) console.log('Two of one name as it runs: ' + info.twice.join(', '));
const lasts = new Map(info.of.map(([n, k, d]) => [n, [k, d]])), once = [], on = [];
for (const r of want) { const [k, d] = lasts.get(r.name); if (k === 'once') once.push({ name: r.name, vol: r.vol, slot: d + 0.8 }); else if (k) on.push({ name: r.name, vol: r.vol, slot: 7.5 }); }
const used = [...new Set(want.map(placeOf))].filter((k) => PLACES[k].length); for (const k of used) { const P = PLACES[k]; for (let i = 0; i < P.length; i += 2) on.push({ key: k + '/' + i, names: [P[i], P[i + 1]], slot: 7.5 }); }
if (!only.length) on.push({ key: 'music', piece: 'battle', names: [], slot: 16 });
const split = (list, secs) => { const o = []; let b = [], s = 0; for (const q of list) { b.push(q); s += q.slot; if (s > secs) { o.push(b); b = []; s = 0; } } if (b.length) o.push(b); return o; };
const work = [...split(on, 90).map((b) => [b, false]), ...split(once, 170).flatMap((b) => [[b, false], [b, true]])], got = new Map(), refs = new Map(), errs = new Set(); let w = 0;
await Promise.all(Array.from({ length: Math.min(+arg('pages', 3), work.length) }, async () => { while (w < work.length) { const [jobs, dry] = work[w++], r = await batch(jobs, dry); r.errs.forEach((e) => errs.add(e)); for (const q of r.res) if (q.key) refs.set(q.key, q); else got.set(q.name, dry ? { ...got.get(q.name), dryPeak: q.peak, secs: q.secs, begin: q.begin, end: q.end, endAbs: q.endAbs } : { ...got.get(q.name), ...q }); } }));
await browser.close(); server.close();

/* ---- what it comes to ---- */
const db = (x) => (x > 0 ? 10 * Math.log10(x) : -120), amp = (x) => (x > 0 ? 20 * Math.log10(x) : -120), median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const ground = Object.fromEntries(used.map((k) => { const o = Array(8).fill(1e-9); for (let i = 0; i < PLACES[k].length; i += 2) refs.get(k + '/' + i)?.oct.forEach((v, j) => { o[j] += v; }); return [k, o]; }));
const lines = [], out = []; for (const s of SETS) {
  const rows = s.rows.filter((r) => got.has(r.name)).map((r) => ({ ...r, set: s.title, m: got.get(r.name) })), mid = median(rows.filter((r) => !r.odd).map((r) => db(r.m.loud)));
  for (const r of rows) {
    const m = r.m, loud = db(m.loud), place = placeOf({ ...r, set: s.title }), long = m.kind === 'on', sum = m.oct.reduce((a, b) => a + b, 0) || 1, part = (a, b) => Math.round(100 * m.oct.slice(a, b).reduce((p, q) => p + q, 0) / sum), over = !long && ground[place] ? Math.max(...m.oct.map((v, j) => db(v) - db(ground[place][j]))) : null, kind = r.odd || rows.length < 2 ? null : loud - mid, wrong = [];
    if (m.nan) wrong.push('NOT A NUMBER'); if (loud < -62 || m.peak < 1e-4) wrong.push('SILENT'); if (amp(m.peak) > 0) wrong.push('CLIPS'); else if (amp(m.peak) > -1.4) wrong.push('bent');
    if (!long && m.begin > 0.08) wrong.push('begins with a click'); if (!long && m.end > 0.04 && m.endAbs > 0.0015) wrong.push('ends with a click'); if (kind !== null && kind > 12) wrong.push('far louder than its kind'); if (kind !== null && kind < -16) wrong.push('far quieter than its kind'); if (over !== null && over < 0) wrong.push('lost under ' + place);
    const q = { name: r.name, set: s.title, label: r.label, vol: r.vol, loud, peak: amp(m.peak), secs: long ? null : m.secs, bands: [part(0, 3), part(3, 6), part(6, 8)], begin: m.begin, end: m.end, kind, over, place, wrong }; out.push(q);
    const n = (x, d = 0) => (x === null || x === undefined ? '-' : x.toFixed(d)); lines.push([q, '  ' + r.name.padEnd(20) + n(loud, 1).padStart(6) + n(q.peak, 1).padStart(7) + (long ? 'on' : n(m.secs, 2)).padStart(6) + q.bands.map((x) => String(x).padStart(4)).join('') + n(long ? null : m.begin * 100).padStart(5) + n(long ? null : m.end * 100, 1).padStart(6) + n(kind).padStart(6) + n(over).padStart(5) + '  ' + wrong.join(', ')]);
  }
}
const head = '  sound                 loud   peak  secs   l   m   h begin   end  kind over'; let was = '';
console.log(`\n${out.length} measured, ${out.filter((q) => q.wrong.length).length} with something against them.\n` + head);
for (const [q, l] of lines) if (has('all') || only.length || q.wrong.length) { if (q.set !== was) console.log((was = q.set) + (only.length ? '' : ` (middle ${median(out.filter((o) => o.set === q.set).map((o) => o.loud)).toFixed(1)})`)); console.log(l); }
for (const [k, q] of refs) if (k === 'music') console.log(`\nbattle music: ${db(q.loud).toFixed(1)} LUFS`); if (used.length) console.log('places: ' + used.map((k) => k + ' ' + db(refs.get(k + '/0')?.loud || 0).toFixed(0)).join('  '));
if (errs.size) console.log('\nThe audio complained: ' + [...errs].join(' | ')); if (arg('json')) fs.writeFileSync(path.resolve(root, arg('json')), JSON.stringify(out));
