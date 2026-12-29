// The music, rendered to files and measured (Session 3450): what tools/look.mjs is to the eye, for a builder who cannot
// hear. Each piece is played through the game's own sound graph (core/audio.js: its buses, its halls, its compressor)
// on an offline context in headless Chromium, as the game would ask for it: the open air's music, then the fight
// (the piece's opening and its body), its lift, the fight's end (the piece's ending), and the open air again.
//
//   node tools/music.mjs                    the five battle pieces and, to set them against, the open air's music
//                                           and the old battle music; a table of levels, and a .wav of each
//   node tools/music.mjs --only=duel,dread  some of them
//   node tools/music.mjs --coded            on the stand-in orchestra, as if the recorded notes never came
//   node tools/music.mjs --only=coast-day-a --staves=17,18    only those staves of a Gilded Coast piece (`--but=17,18`: all the others), to
//                                           measure a tune against what is under it (Session 3794)
//   node tools/music.mjs --out=tests/out/music   where the .wav files go (tests/out is not committed)
//
// Not a suite: it checks nothing and never runs in CI. What it prints for each: the peak (dBFS; over −1 is too near
// clipping), the level (RMS of the whole and of the loudest 0.4 s), how the level is shared between the bass, the
// middle and the top, and the largest step between two samples in the seconds around each seam (a click shows as a
// step far above its neighbours): where the body comes round, where the lift comes on, and where the ending begins.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve, root } from './serve.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s === '--' + k || s.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const out = path.resolve(root, arg('out', path.join('tests', 'out', 'music'))), coded = !!arg('coded', false), only = arg('only', '') ? String(arg('only')).split(',') : null;
fs.mkdirSync(out, { recursive: true });
const { PIECES } = await import('../src/core/battle-scores.js');
const { WOOD } = await import('../src/core/wood-scores.js');   /* the Deepwood's three (Session 3494): `--only=wood-road,wood-open,wood-deep`, and each with `-night`; `wood-walk` is a walk through all three with a fight in it */

/* a run: what is asked of the sound and when, as play.js asks it (every half second), and the seams to look at */
const runs = [];
for (const [id, P] of Object.entries(PIECES)) {
  const b = 60 / P.bpm, intro = P.intro.beats * b, body = P.body.beats * b, t0 = 3, lapAt = t0 + 0.1 + intro + body, liftAt = lapAt + 2 * P.bar * b, endAsk = lapAt + body * 0.75, secs = endAsk + P.end.beats * b + 9;
  runs.push({ id, secs, script: [[0, 'music', 'vale'], [t0, 'music', id], [liftAt, 'lift', true], [endAsk, 'music', 'vale']], seams: { 'begins': t0 + 0.1, 'comes round': lapAt, 'lift': liftAt + P.bar * b, 'ending': endAsk + 0.5 }, fight: [t0 + 0.1 + intro, endAsk] });
}
{ /* the giant's by the parts of his fight (Session 4050): `--only=giant-2,giant-3,giant-blows`; the last has a hand come down every seven seconds, a drum and nothing else on it */
  const P = PIECES.giant, b = 60 / P.bpm, t0 = 0.1 + P.intro.beats * b, lap = P.body.beats * b;
  for (const n of [2, 3]) runs.push({ id: 'giant-' + n, secs: t0 + lap + 22, script: [[0, 'grow', n], [0, 'music', 'giant'], [t0 + lap, 'lift', true], [t0 + lap + 14, 'music', 'vale']], seams: { 'comes round': t0 + lap }, fight: [t0, t0 + lap] });
  runs.push({ id: 'giant-blows', secs: 60, script: [[0, 'music', 'giant'], ...[12, 19, 26, 33, 40].map((t) => [t, 'dip', 0.88])], seams: {}, fight: [t0, 59] });
}
for (const [id, P] of Object.entries(WOOD)) {
  const lap = P.beats * 60 / P.bpm, t0 = 0.2;
  runs.push({ id, secs: lap + 14, script: [[0, 'music', id]], seams: { 'comes round': t0 + lap }, fight: [1, lap + 1] });
  runs.push({ id: id + '-night', secs: lap + 6, hour: [1, 1], script: [[0, 'music', id]], seams: {}, fight: [1, lap + 1] });
}
{ /* Hearthwick's four (Session 3523): `--only=wick-day,wick-eve,wick-inn,wick-late`; `wick-walk` is the road into the town, the evening, in at the inn's door and out, and late */
  const { TOWNS } = await import('../src/core/town-scores.js');
  for (const [id, P] of Object.entries(TOWNS)) { const lap = P.beats * 60 / P.bpm; runs.push({ id, secs: lap + 14, script: [[0, 'music', id]], seams: { 'comes round': 0.2 + lap }, fight: [1, lap + 1] }); }
  runs.push({ id: 'wick-walk', secs: 96, script: [[0, 'music', 'wood-road'], [16, 'music', 'wick-day'], [40, 'music', 'wick-eve'], [56, 'music', 'wick-inn'], [68, 'music', 'wick-eve'], [78, 'music', 'wick-late'], [92, 'music', 'none', true]], seams: { 'road to town': 16, 'evening': 40, 'in at the door': 56, 'out again': 68, 'late': 78 }, fight: [1, 92] });
}
{ /* Ironhaven's three (Session 3570): `--only=iron-seen,iron-seen-night,iron-day,iron-night`; `iron-walk` is the causeway, in at the gate, out again, nightfall, a fight and a death. `iron-day-2` and the rest are the later times round, whose players differ */
  const { IRON } = await import('../src/core/iron-scores.js');
  for (const [id, P] of Object.entries(IRON)) for (let n = 0; n < P.cycle; n++) { const lap = P.beats * 60 / P.bpm, id2 = id + (n ? '-' + (n + 1) : ''); runs.push({ id: id2, lap: n, secs: lap + 14, script: [[0, 'music', id]], seams: { 'comes round': 0.2 + lap }, fight: [1, lap + 1] }); }
  { const P = IRON['iron-seen'], lap = P.beats * 60 / P.bpm; runs.push({ id: 'iron-seen-night', secs: lap + 6, hour: [1, 1], script: [[0, 'music', 'iron-seen']], seams: {}, fight: [1, lap + 1] }); }
  runs.push({ id: 'iron-walk', secs: 112, script: [[0, 'music', 'iron-seen'], [30, 'music', 'iron-day'], [52, 'music', 'iron-seen'], [64, 'music', 'iron-night'], [80, 'music', 'skirmish'], [90, 'music', 'iron-day'], [106, 'music', 'none', true]], seams: { 'in at the gate': 30, 'out again': 52, 'night': 64, 'a fight': 80, 'back': 96, 'death': 106 }, fight: [1, 106] });
}
{ /* the Vault of the Tide's two (Session 3649): `--only=vault-still,vault-still-2,vault-drain`; `vault-walk` is the hall, the bell at 20 s, and the hall again when the water has gone. `--time` prints the level every three seconds */
  const { VAULT } = await import('../src/core/vault-scores.js'), S = VAULT['vault-still'], D = VAULT['vault-drain'], lap = S.beats * 60 / S.bpm, len = D.beats * 60 / D.bpm;
  for (let n = 0; n < S.cycle; n++) runs.push({ id: 'vault-still' + (n ? '-' + (n + 1) : ''), lap: n, secs: lap + 10, script: [[0, 'music', 'vault-still']], seams: { 'comes round': 0.2 + lap }, fight: [1, lap + 1] });
  runs.push({ id: 'vault-drain', secs: len + 6, script: [[0, 'music', 'vault-drain']], seams: { 'its end': len }, fight: [0, len] });
  runs.push({ id: 'vault-walk', secs: 20 + len + 22, script: [[0, 'music', 'vault-still'], [20, 'music', 'vault-drain'], [20 + len, 'music', 'vault-still']], seams: { 'the bell': 20, 'the last of it': 20 + len }, fight: [1, 20 + len + 20] });
}
{ /* the Mark's four (Session 4045): `--only=mark-snow,mark-day,mark-day-2,mark-night,mark-night-2,mark-keep` (and `mark-day-old`, `mark-night-old`, the first of each; Session 4087); `mark-walk` is the open snow, the city, the keep, the city, dusk, a fight, the city again, the snow and a death */
  const { MARKS } = await import('../src/core/mark-scores.js');
  for (const [id, P] of Object.entries(MARKS)) for (let n = 0; n < P.cycle; n++) { const lap = P.beats * 60 / P.bpm; runs.push({ id: id + (n ? '-' + (n + 1) : ''), lap: n, secs: lap + 14, script: [[0, 'music', id]], seams: { 'comes round': 0.2 + lap }, fight: [1, lap + 1] }); }
  { const P = MARKS['mark-hum'], lap = P.beats * 60 / P.bpm; for (const n of [1, 2, 3]) runs.push({ id: 'mark-hum-face' + n, secs: lap + 6, script: [[0, 'grown', ['mark-hum', n]], [0, 'music', 'mark-hum']], seams: {}, fight: [1, lap] }); }   /* with so many of his faces awake (Session 4050) */
  runs.push({ id: 'mark-walk', secs: 132, script: [[0, 'music', 'mark-snow'], [24, 'music', 'mark-day'], [46, 'music', 'mark-keep'], [64, 'music', 'mark-day'], [78, 'music', 'mark-night'], [94, 'music', 'skirmish'], [104, 'music', 'mark-night'], [116, 'music', 'mark-snow'], [128, 'music', 'none', true]], seams: { 'into the city': 24, 'the keep': 46, 'out of it': 64, 'dusk': 78, 'a fight': 94, 'back': 104, 'out on the snow': 116, 'a death': 128 }, fight: [1, 127] });
}
{ /* the Gilded Coast's four (Session 3733): `--only=coast-day,coast-day-2,coast-day-3,coast-night,coast-port,coast-lip`; `coast-walk` is the lip, the open air, the city, dusk, a fight, the port and a death */
  const { COASTS } = await import('../src/core/coast-scores.js');
  for (const [id, P] of Object.entries(COASTS)) for (let n = 0; n < P.cycle; n++) { const lap = P.beats * 60 / P.bpm; runs.push({ id: id + (n ? '-' + (n + 1) : ''), lap: n, secs: lap + 14, script: [[0, 'music', id]], seams: { 'comes round': 0.2 + lap }, fight: [1, lap + 1] }); }
  { /* the capital's and the cliff's written again (Session 3794): `--only=coast-day-a,coast-day-a-2,coast-day-b,coast-night-a,coast-lip-a,coast-lip-b`; a cliff's is cued, as at the edge. `coast-edge` is the quiet, the edge at 14 s, a fight in the middle of it, and the quiet again */
    const { GRAND } = await import('../src/core/coast-grand.js');
    for (const [id, P] of Object.entries(GRAND)) for (let n = 0; n < P.cycle; n++) { const b = 60 / P.bpm, lap = P.beats * b; runs.push({ id: id + (n ? '-' + (n + 1) : ''), lap: n, secs: lap + (P.back ? 24 : 14), script: [...(P.back ? [[0, 'cue', id]] : []), [0, 'music', id]], seams: { 'comes round': 0.2 + lap, ...(P.back ? { settles: 0.2 + P.back * b } : {}) }, fight: [1, P.back ? P.back * b : lap] }); }
    runs.push({ id: 'coast-edge', secs: 96, script: [[0, 'music', 'coast-lip-a'], [14, 'cue', 'coast-lip-a'], [44, 'music', 'skirmish'], [56, 'music', 'coast-lip-a']], seams: { 'the edge': 14, 'a fight': 44, 'back': 57 }, fight: [1, 95] });
  }
  runs.push({ id: 'coast-walk', secs: 112, script: [[0, 'music', 'coast-lip'], [22, 'music', 'vale'], [34, 'music', 'coast-day-a'], [56, 'music', 'coast-night-a'], [74, 'music', 'skirmish'], [84, 'music', 'coast-port'], [106, 'music', 'none', true]], seams: { 'into the city': 34, 'dusk': 56, 'a fight': 74, 'the port': 84, 'a death': 106 }, fight: [1, 105] });
}
runs.push({ id: 'wood-walk', secs: 110, script: [[0, 'music', 'wood-road'], [24, 'music', 'wood-open'], [50, 'music', 'wood-deep'], [72, 'music', 'skirmish'], [84, 'music', 'wood-deep'], [100, 'music', 'none', true]], seams: { 'road to wood': 24, 'wood to deep': 50, 'a fight': 72, 'back': 90, 'death': 100 }, fight: [1, 100] });
runs.push({ id: 'ref-vale', secs: 40, script: [[0, 'music', 'vale']], seams: {}, fight: [4, 40] });
runs.push({ id: 'ref-old-combat', secs: 40, script: [[0, 'music', 'vale'], [3, 'music', 'combat'], [32, 'music', 'vale']], seams: {}, fight: [5, 32] });
runs.push({ id: 'ref-old-boss', secs: 40, script: [[0, 'music', 'gate'], [3, 'music', 'boss'], [32, 'music', 'gate']], seams: {}, fight: [5, 32] });

const server = await serve(0), base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -120).toFixed(1).padStart(6);
console.log((coded ? 'the stand-in orchestra' : 'the recorded orchestra') + '\n' + 'piece'.padEnd(16) + '  peak  level loudest   bass    mid    top   L/R   seams (largest step, dB; the run of the fight’s is the first)');
for (const run of runs) {
  run.staves = arg('staves', ''); run.but = arg('but', '');
  if (only && !only.includes(run.id)) continue;
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('  page error:', e.message)); page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('  ' + m.text()); });
  await page.goto(base + '/ui.css');
  const res = await page.evaluate(async ({ run, coded }) => {
    const sr = 44100, off = new OfflineAudioContext(2, Math.floor(sr * run.secs), sr), step = 0.05;
    Object.defineProperty(off, 'state', { get: () => 'running' });
    globalThis.AudioContext = function () { return off; };
    if (coded) { const f = globalThis.fetch; globalThis.fetch = (u, ...a) => (String(u).includes('/sounds/orchestra/') ? Promise.reject(new Error('not served')) : f(u, ...a)); }
    const { Sound } = await import('/src/core/audio.js'), O = await import('/src/core/orchestra.js');
    await O.record(off).done; await O.record(off, 'winds').done; if (/^coast/.test(run.id)) { const C = await import('/src/core/coast-scores.js'), W = await import('/src/core/wood.js'); W.Wood.add(C.COASTS); const G = (await import('/src/core/coast-grand.js')).GRAND; if (run.staves || run.but) { const l = String(run.staves || run.but).split(',').map(Number); for (const P of Object.values(G)) P.staves = P.staves.filter((_, i) => l.includes(i) === !!run.staves); } W.Wood.add(G); await O.record(off, 'coast').done; await O.record(off, 'big').done; var cue = W.Wood.cue; } if (/^mark/.test(run.id)) { const W = await import('/src/core/wood.js'), M = (await import('/src/core/mark-scores.js')).MARKS; if (run.staves || run.but) { const l = String(run.staves || run.but).split(',').map(Number); for (const P of Object.values(M)) P.staves = P.staves.filter((_, i) => l.includes(i) === !!run.staves); } W.Wood.add(M); await O.record(off, 'town').done; await O.record(off, 'big').done; }
    Sound.init(); Sound.setVolume({ master: 0.8, music: 0.6, sfx: 0.9, ambience: 0.8 }); Sound.hour(...(run.hour || [11, 0])); if (run.lap) { const W = await import('/src/core/wood.js'); W.Wood.round(run.script[0][2], run.lap); }
    const B = (await import('/src/core/battle.js')).Battle, Wd = (await import('/src/core/wood.js')).Wood; if (/^giant/.test(run.id)) await O.record(off, 'big').done;
    let last = null, since = 9, at = 0; const states = [];
    const tick = (t) => {
      for (; at < run.script.length && run.script[at][0] <= t + 1e-6; at++) { const [, m, a, cut] = run.script[at]; if (m === 'music') { last = a; since = 9; if (cut) { Sound.music(a, true); last = null; } } else if (m === 'cue') cue(a); else if (m === 'grow') B[m](a); else if (m === 'grown') Wd.grow(...a); else Sound[m](a); }
      if ((since += step) >= 0.5 && last) { since = 0; Sound.music(last); }
      Sound.update(step); const b = Sound.battle(), w = Sound.wood(); const s = (b.piece || '-') + ':' + (b.part || '-') + (b.lift && b.part === 'body' ? '+' : '') + (/^(wood|wick|iron|vault|coast|mark)/.test(run.id) ? ' [' + Object.entries(w.pieces).filter(([, p]) => p.on || p.waiting).map(([k, p]) => k.slice(5) + (p.waiting ? '?' : '') + '@' + Math.floor(p.beat) + '/' + p.lap).join(' ') + ']' : ''); if (!states.length || states[states.length - 1][1] !== s) states.push([+t.toFixed(2), s]);
    };
    let k = 1; const next = () => { const t = k * step; if (t >= run.secs - step) return; off.suspend(t).then(() => { tick(t); k++; next(); off.resume(); }); };
    tick(0); next();
    const buf = await off.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    const u8 = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return { sr, b64: btoa(s), states, recorded: Sound.battle().recorded };
  }, { run, coded });
  await page.close();
  const pcm = Buffer.from(res.b64, 'base64'), n = pcm.length / 4, sr = res.sr, head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(sr, 24); head.writeUInt32LE(sr * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(out, run.id + (coded ? '-coded' : '') + '.wav'), Buffer.concat([head, pcm]));
  const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = pcm.readInt16LE(i * 4) / 32768; R[i] = pcm.readInt16LE(i * 4 + 2) / 32768; }
  const a = Math.floor(run.fight[0] * sr), z = Math.min(n, Math.floor(run.fight[1] * sr)); let peak = 0, sum = 0, sl = 0, sr2 = 0, lo = 0, mid = 0, hi = 0, l1 = 0, l2 = 0, loud = 0, w = 0, wn = 0; const W = Math.floor(sr * 0.4);
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  for (let i = a; i < z; i++) {
    const m = (L[i] + R[i]) / 2; sum += m * m; sl += L[i] * L[i]; sr2 += R[i] * R[i];
    l1 += 0.0285 * (m - l1); l2 += 0.25 * (m - l2);           /* one-pole splits near 200 Hz and 2 kHz */
    lo += l1 * l1; mid += (l2 - l1) ** 2; hi += (m - l2) ** 2;
    w += m * m; if (++wn >= W) { loud = Math.max(loud, w / wn); w = 0; wn = 0; }
  }
  const N = z - a, rms = Math.sqrt(sum / N);
  const stepAt = (t) => { let big = 0; const from = Math.max(1, Math.floor((t - 0.6) * sr)), to = Math.min(n, Math.floor((t + 0.6) * sr)); for (let i = from; i < to; i++) big = Math.max(big, Math.abs(L[i] - L[i - 1])); return big; };
  let run0 = 0; for (let i = a + 1; i < z; i++) run0 = Math.max(run0, Math.abs(L[i] - L[i - 1]));
  console.log(run.id.padEnd(16) + db(peak) + db(rms) + db(Math.sqrt(loud)) + ' ' + db(Math.sqrt(lo / N)) + db(Math.sqrt(mid / N)) + db(Math.sqrt(hi / N)) + ' ' + (10 * Math.log10(sl / sr2)).toFixed(1).padStart(5) + '   ' + db(run0) + ' |' + Object.entries(run.seams).map(([k, t]) => ` ${k}${db(stepAt(t))}`).join(','));
  if (arg('time', false)) { const w = 3 * sr, o = []; for (let i = 0; i + w <= n; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += ((L[j] + R[j]) / 2) ** 2; o.push(db(Math.sqrt(e / w)).trim()); } console.log('  every 3 s: ' + o.join(' ')); }
  if (run.id === 'vault-walk' || run.id === 'coast-walk' || run.id === 'mark-walk' || run.id === 'coast-edge' || run.id === 'wood-walk' || run.id === 'wick-walk' || run.id === 'iron-walk') console.log('  ' + res.states.filter(([, s], i, a) => !i || s.replace(/@\d+/g, '') !== a[i - 1][1].replace(/@\d+/g, '')).map(([t, s]) => `${t}s ${s}`).join('  →  '));
  if (PIECES[run.id]) console.log('  ' + res.states.map(([t, s]) => `${t}s ${s}`).join('  →  ') + (res.recorded ? '' : '  (stand-in)'));
}
await browser.close(); server.close();
