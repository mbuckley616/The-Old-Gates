// The sound of a room, rendered and measured, for a builder who cannot hear (Session 3621). Beside tools/ironsounds.mjs, which plays one
// sound at a time, this plays the game: it opens a jump-in, steps the whole of it, and renders what the player would hear through the game's
// own sound graph (core/audio.js) on an offline context in headless Chromium.
//
//   node tools/roomsounds.mjs                      every place of PLACES: a table
//   node tools/roomsounds.mjs --only=inn,furnace   some of them (any row whose name holds the word)
//   node tools/roomsounds.mjs --counts             the voices alone, for 0 to 60 people sitting round you in a room
//   node tools/roomsounds.mjs --dir=../main        the same of another checkout, for a before
//   … --secs=16 --pages=3 --out=tests/out/rooms    how long is heard, how many at once, where the .wav files go (not committed)
//
// Not a suite: it checks nothing and never runs in CI. In dBFS: the peak, the level (RMS), its loudest 0.4 s; then the shares under
// 150 Hz, to 500, to 2000 and over; then the shape of talk: how many times a second the voices' band (300 to 2500 Hz) rises and falls as a
// syllable does, and how much of the time it is silent (12 dB under its own loud parts). And the milliseconds a frame spent on voices.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve, root } from './serve.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const out = path.resolve(root, arg('out', path.join('tests', 'out', 'rooms'))), only = arg('only', '').split(',').filter(Boolean), secs = +arg('secs', 12), counts = process.argv.includes('--counts'); fs.mkdirSync(out, { recursive: true });
/* [name, jump-in, more: at [x, z, yaw, y], hour, solo (the voices alone), music (the music too: every other row is without it), first: run once as the sound begins, each: at every step, with the time] */
const FIGHT = "const S = G.sound; if (k % 9 === 0) S.play('swing_light', { vol: 1 }); if (k % 18 === 4) S.play('hit_metal', { vol: 1 }); if (k % 18 === 13) S.play('hit_flesh', { vol: 1 }); if (k % 40 === 20) S.play('parry', { vol: 1 });";
const PLACES = [
  ['capital inn, evening', 'ironhaven-inn-evening'], ['capital inn and its music', 'ironhaven-inn-evening', { music: 1 }], ['capital inn, voices alone', 'ironhaven-inn-evening', { solo: 1 }], ['capital inn, its door outside', 'ironhaven-inn-door', { hour: 19.4 }],
  ['barracks at dinner', 'ironhaven-barracks-mess'], ['barracks asleep', 'ironhaven-barracks', { hour: 2 }], ['library', 'ironhaven-library'], ['chapel', 'ironhaven-chapel'], ['castle hall', 'ironhaven-hall'],
  ['smithy', 'ironhaven-smithy', { hour: 10 }], ['lake gate, wheel', 'ironhaven-lakegate-inside'], ['furnace floor', 'ironhaven-furnace'], ['furnace walkway', 'ironhaven-furnace-top'], ['furnace from the street', 'ironhaven-hammers'], ['furnace, at its street door', 'ironhaven-hammers', { at: [-182.4, -255.5, 0] }],
  ['capital market', 'ironhaven-people'], ['capital street', 'ironhaven-kingsway'], ['village market', 'market'], ['village inn, evening', 'inn-evening'], ['village at dusk', 'village-dusk'], ['wick inn', 'hearthwick-music-inn', { hour: 20.5 }],
  ['furnace + battle music + a fight', 'ironhaven-furnace', { music: 1, first: "G.sound.demo('battle');", each: FIGHT }], ['inn + battle music + a fight', 'ironhaven-inn-evening', { music: 1, first: "G.sound.demo('battle');", each: FIGHT }], ['battle music + a fight alone', 'ironhaven-inn-evening', { hour: 4, music: 1, first: "G.sound.demo('battle');", each: FIGHT }],
].filter(([n]) => !only.length || only.some((o) => n.includes(o)));

const server = await serve(0, path.resolve(root, arg('dir', '.'))), base = `http://127.0.0.1:${server.address().port}/`, exe = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(fs.existsSync(chromium.executablePath()) || !fs.existsSync(exe) ? {} : { executablePath: exe }) });
/* the browser's part of it: a context that renders `secs`, and is stopped at every step for the game to go on by as much */
const RENDER = async ({ secs, step, lead }) => {
  const W = globalThis, off = W.__off, sr = off.sampleRate; let k = 0; const rest = () => new Promise((d) => setTimeout(d, 0));
  const next = () => { const t = (k + 1) * step; if (t >= secs + lead - step) return; off.suspend(t).then(async () => { k++; try { W.__each(k); } catch (e) { console.error('step', e.message); } if (k % 4 === 0) await rest(); next(); off.resume(); }); }; W.__each(0); next();
  const b = await off.startRendering(), from = Math.floor(lead * sr), L = b.getChannelData(0).subarray(from), R = b.getChannelData(1).subarray(from), pcm = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[2 * i] = L[i]; pcm[2 * i + 1] = R[i]; }
  const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s);
};
const OFF = ({ secs, sr }) => { const o = globalThis.__off = new OfflineAudioContext(2, Math.floor(sr * secs), sr); Object.defineProperty(o, 'state', { get: () => 'running' }); globalThis.AudioContext = function () { return o; }; };

const db = (x) => (x > 0 ? 20 * Math.log10(x) : -120), SR = 44100;
function measure(name, b64) {
  const buf = Buffer.from(b64, 'base64'), f = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), n = f.length / 2, pcm = Buffer.alloc(n * 4), h = Buffer.alloc(44); for (let i = 0; i < 2 * n; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f[i])) * 32767), 2 * i);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); fs.writeFileSync(path.join(out, name.replace(/[^a-z0-9]+/gi, '-') + '.wav'), Buffer.concat([h, pcm]));
  /* four bands, each side of a two-pole split; the voices' band's envelope a hundredth of a second at a time */
  let peak = 0, sum = 0; const P = [0, 0, 0, 0], cut = [150, 500, 2000].map((c) => 1 - Math.exp(-2 * Math.PI * c / SR)), a = [0, 0, 0], b = [0, 0, 0], env = [], W = 441, ring = []; let e = 0, w = 0, loud = 0;
  for (let i = 0; i < n; i++) { const l = f[2 * i], r = f[2 * i + 1], m = (l + r) / 2; peak = Math.max(peak, Math.abs(l), Math.abs(r)); sum += (l * l + r * r) / 2; for (let j = 0; j < 3; j++) { a[j] += cut[j] * (m - a[j]); b[j] += cut[j] * (a[j] - b[j]); } P[0] += b[0] ** 2; P[1] += (b[1] - b[0]) ** 2; P[2] += (b[2] - b[1]) ** 2; P[3] += (m - b[2]) ** 2; e += (b[2] - b[1]) ** 2; w += (l * l + r * r) / 2; if (i % W === W - 1) { env.push(Math.sqrt(e / W)); e = 0; ring.push(w); w = 0; if (ring.length > 40) ring.shift(); if (ring.length === 40) loud = Math.max(loud, ring.reduce((p, q) => p + q, 0) / (40 * W)); } }
  const sm = env.map((_, i) => { let s = 0, c = 0; for (let j = -3; j <= 3; j++) if (env[i + j] !== undefined) { s += env[i + j]; c++; } return s / c; }), top = [...sm].sort((p, q) => q - p)[Math.floor(sm.length * 0.1)] || 1e-9; let rises = 0, low = Infinity, high = 0, up = true, quiet = 0;
  for (const v of sm) { if (v < top * 0.25) quiet++; if (up) { if (v > high) high = v; if (v < high * 0.75) { if (high > top * 0.25) rises++; up = false; low = v; } } else { if (v < low) low = v; if (v > low * 1.33) { up = true; high = v; } } }
  const all = P.reduce((p, q) => p + q, 0) || 1; return { peak: db(peak), rms: db(Math.sqrt(sum / n)), loud: db(Math.sqrt(loud)), bands: P.map((x) => Math.round(100 * x / all)), rate: rises / (n / SR) / Math.max(0.05, 1 - quiet / sm.length), quiet: quiet / sm.length };
}
const line = (name, m, more = '') => name.padEnd(34) + [m.peak, m.rms, m.loud].map((x) => x.toFixed(1).padStart(8)).join('') + '  ' + m.bands.map((x) => (x + '%').padStart(5)).join('') + m.rate.toFixed(1).padStart(8) + (Math.round(100 * m.quiet) + '%').padStart(8) + '  ' + more;

async function place([name, jump, o = {}]) {
  const page = await browser.newPage({ viewport: { width: 200, height: 120 } }); page.on('pageerror', (e) => console.log('  ' + name + ': ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) console.log('  ' + name + ': ' + m.text()); });
  try {
    await page.goto(base, { timeout: 120000 }); await page.waitForFunction(() => window.G && G.step && G.Panels && G.Panels.current === 'title', null, { timeout: 120000 });
    await page.evaluate(async ({ jump, o }) => { const G = window.G, wait = (ms) => new Promise((d) => setTimeout(d, ms)); G.noDraw = true; G.quick(); G.noDraw = true; if (G.hud) G.hud.drawMini = () => {}; G.jump(jump); G.run(20, 0.05); if (o.hour !== undefined) { const { S } = await import('/src/game/state.js'); S.w.time = o.hour; G.sky.hour = o.hour; } if (o.at) G.go(...o.at); for (let i = 0; i < 12; i++) { G.run(8, 0.05); await wait(20); } if (o.at && o.at[3] !== undefined) G.player.pos.y = o.at[3]; }, { jump, o });
    await page.evaluate(OFF, { secs: secs + 3, sr: SR });
    await page.evaluate(async ({ o }) => {
      const G = window.G, S = G.sound; S.init(); S.setVolume({ master: 0.8, music: o.music ? 0.6 : 0, sfx: 0.9, ambience: 0.9 }); if (o.first) new Function('G', o.first)(G); const each = o.each ? new Function('G', 'k', o.each) : null, C = await import('/src/core/chatter.js').then((m) => m.Chatter, () => null); if (C) C.offline = true;
      if (o.solo) { S.play = () => {}; S.ambience = () => {}; S.music = () => {}; } G.run(4, 0.05); window.__ms = 0; window.__each = (k) => { G.step(0.05); if (each) each(k); if (k === 60 && C) window.__ms = C.state().ms; };
    }, { o });
    const b64 = await page.evaluate(RENDER, { secs, step: 0.05, lead: 3 }), st = await page.evaluate(() => { const G = window.G, c = G.sound.chatting ? G.sound.chatting() : null; return { errs: G.errs.slice(0, 3), zone: G.zone, hour: G.sky.hour, c: c && { n: c.n, nodes: c.nodes, said: c.said, ms: c.ms - window.__ms } }; });
    return line(name, measure(name, b64), st.c ? `${st.c.n} heard, ${st.c.nodes} nodes, ${st.c.said} said` : '') + (st.errs.length ? ' ERRORS ' + st.errs.join('; ') : '');
  } catch (e) { return name + ': ' + e.message.slice(0, 300); } finally { await page.close(); }
}
async function crowd(n) {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('  ' + e.message)); await page.goto(base + 'ui.css'); await page.evaluate(OFF, { secs: secs + 3, sr: SR });
  await page.evaluate(async (n) => {
    const { Sound } = await import('/src/core/audio.js'), { Chatter } = await import('/src/core/chatter.js'); Sound.init(); Sound.setVolume({ master: 0.8, music: 0.6, sfx: 0.9, ambience: 0.9 }); Sound.listener(0, 1.6, 0, 0); Chatter.offline = true;
    /* tables of three or four, the first two metres off and each further than the last, as a room fills; of each table one or two are speaking */
    const at = [...Array(n)].map((_, i) => { const t = Math.floor(i / 4), a = t * 2.4 + 0.5, d = 2.2 + Math.sqrt(t) * 2.2, b = (i % 4) * 1.57; return { id: 'c' + i, x: Math.cos(a) * d + Math.cos(b) * 0.7, y: 1.2, z: Math.sin(a) * d + Math.sin(b) * 0.7, v: i * 3 % 8, rate: 0.95 + (i * 7 % 10) / 90, manner: 'talk', vol: 0.85 }; });
    window.__each = (k) => { const now = Math.floor(k / 60); for (const [i, r] of at.entries()) { const t = Math.floor(i / 4), m = Math.min(4, n - t * 4), who = (now * 7 + t * 3) % m; r.on = m === 1 ? false : i % 4 === who || (m > 3 && i % 4 === (who + 2) % 4); } Sound.chat(at, { half: 9, room: 0.45, hall: 0.03, laugh: n > 5 ? 0.6 : 0 }); Sound.update(0.05); };
  }, n);
  const b64 = await page.evaluate(RENDER, { secs, step: 0.05, lead: 3 }); await page.close(); return line(n + ' in the room', measure('crowd-' + n, b64));
}
const queue = counts ? [0, 1, 2, 5, 10, 20, 30, 60] : [...PLACES]; console.log(''.padEnd(34) + '    peak   level loudest   <150 <500  <2k  >2k  rises/s  silent'); await Promise.all([...Array(+arg('pages', 3))].map(async () => { while (queue.length) { const r = queue.shift(); console.log(await (counts ? crowd(r) : place(r))); } })); await browser.close(); server.close();
