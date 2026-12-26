// Ironhaven's sounds, rendered to files and measured (Session 3568): what tools/music.mjs is to the music, for a builder
// who cannot hear. Each is played through the game's own sound graph (core/audio.js) on an offline context in headless
// Chromium, at the loudness and the distance the city plays it at, beside what it must sit under or over: the vale's wind
// and river, a step on stone, a blow landing.
//
//   node tools/ironsounds.mjs                     the table, and a .wav of each
//   node tools/ironsounds.mjs --only=bell,forge   some of them (any row whose name holds the word)
//   node tools/ironsounds.mjs --out=tests/out/iron   where the .wav files go (tests/out is not committed)
//
// Not a suite: it checks nothing and never runs in CI. For each: the peak (dBFS), the level (RMS) of the whole and of its
// loudest 0.4 s, and its shares under 200 Hz, from there to 2 kHz, and over it.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve, root } from './serve.mjs';

const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const out = path.resolve(root, arg('out', path.join('tests', 'out', 'iron'))), only = arg('only', '').split(',').filter(Boolean); fs.mkdirSync(out, { recursive: true });
/* [row, seconds, { bed: the ambience's mix, iron: the parts of the city's bed, play: [name, vol, metres off] }] */
const rows = [
  ['ref wind (clear day)', 12, { bed: { wind: 0.35 } }], ['ref river at its bank', 12, { bed: { river: 1 } }], ['ref step on stone', 1, { play: ['step_stone', 0.5, 0] }], ['ref swing', 1, { play: ['swing_light', 1, 0] }], ['ref blow on flesh', 1, { play: ['hit_flesh', 1, 0] }], ['ref blow on metal', 1, { play: ['hit_metal', 1, 0] }],
  ...['forge', 'lap', 'flame', 'high'].map((k) => ['bed ' + k + ', full', 14, { bed: { iron: 1 }, iron: { [k]: 1 } }]),
  /* the hammer and the bells by their own law of distance (`CARRY`, world/ironhaven-alive.js), two metres from the ear */
  ...[[8, 'iron_hammer', 0.5, 42, 760], [60, 'iron_hammer', 0.5, 42, 760], [300, 'iron_hammer_far', 0.9, 42, 760], [560, 'iron_hammer_far', 0.9, 42, 760], [40, 'iron_bell', 0.42, 140, 900], [350, 'iron_bell', 0.42, 140, 900], [40, 'iron_bell_dusk', 0.45, 140, 900], [350, 'iron_bell_dusk', 0.45, 140, 900], [30, 'drill_call', 0.8, 26, 210], [30, 'drill_clash', 0.45, 26, 210], [30, 'iron_tip', 0.42, 24, 170]].map(([d, n, v, h, e]) => [`${n} at ${d} m`, n.includes('bell') ? 8 : 3, { play: [n, v / (1 + (d / h) ** 1.25) * (1 - (d / e) ** 2), 2] }]),
  ...[['iron_anvil', 0.72, 12], ['iron_bellows', 0.36, 6], ['gull', 1.5, 30], ['rope_creak', 0.7, 6], ['timber_groan', 0.7, 6], ['iron_pawl', 1.3, 8], ['iron_tub', 0.33, 10],
    ['furnace_hammer', 1.45, 10], ['furnace_blast', 1.35, 8], ['furnace_pour', 1.2, 8], ['furnace_quench', 0.95, 8], ['works_chain', 0.75, 8], ['works_beat', 0.75, 8], ['smith_blow', 0.9, 4], ['grind_stone', 0.75, 4], ['gate_clank', 0.95, 8]].map(([n, v, d]) => [`${n} at ${d} m`, 3, { play: [n, v, d] }]),
].filter(([n]) => !only.length || only.some((o) => n.includes(o)));

const server = await serve(0), base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), res = new Map();
async function render(row) {
  const [name, secs, what] = row, page = await browser.newPage(); page.on('pageerror', (e) => console.log('  page error:', e.message)); page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('  ' + name + ': ' + m.text()); });
  await page.goto(base + '/ui.css');
  const r = await page.evaluate(async ({ secs, what }) => {
    const sr = 44100, lead = what.bed ? 6 : 0.1, off = new OfflineAudioContext(2, Math.floor(sr * (secs + lead)), sr), step = 0.05; Object.defineProperty(off, 'state', { get: () => 'running' }); globalThis.AudioContext = function () { return off; };
    const { Sound } = await import('/src/core/audio.js'), I = await import('/src/core/ironsounds.js'); Sound.init(); Sound.setVolume({ master: 0.8, music: 0.6, sfx: 0.9, ambience: 0.8 }); Sound.listener(0, 0, 0, 0);
    const tick = (k) => { if (what.bed) { if (what.iron) I.tuneIron(what.iron); Sound.ambience(what.bed); } else if (k === 1) { const [n, vol, d] = what.play; if (!Sound.has(n)) throw new Error('no sound ' + n); Sound.play(n, d ? { vol, at: { x: 0, y: 0, z: -d } } : { vol }); } Sound.update(step); };
    let k = 1; const next = () => { const t = k * step; if (t >= secs + lead - step) return; off.suspend(t).then(() => { tick(k); k++; next(); off.resume(); }); }; tick(0); next();
    const b = await off.startRendering(), from = Math.floor(lead * sr), L = b.getChannelData(0).subarray(from), R = b.getChannelData(1).subarray(from), pcm = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s);
  }, { secs, what });
  await page.close();
  const pcm = Buffer.from(r, 'base64'), n = pcm.length / 4, sr = 44100, h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(out, name.replace(/[^a-z0-9]+/gi, '-') + '.wav'), Buffer.concat([h, pcm]));
  let peak = 0, sum = 0, lo = 0, mid = 0, hi = 0, l1 = 0, l2 = 0, w = 0, loud = 0; const W = Math.floor(sr * 0.05), ring = [];
  for (let i = 0; i < n; i++) { const a = pcm.readInt16LE(4 * i) / 32768, b = pcm.readInt16LE(4 * i + 2) / 32768, m = (a + b) / 2; peak = Math.max(peak, Math.abs(a), Math.abs(b)); sum += m * m; l1 += 0.0285 * (m - l1); l2 += 0.25 * (m - l2); lo += l1 * l1; mid += (l2 - l1) ** 2; hi += (m - l2) ** 2; w += m * m; if (i % W === W - 1) { ring.push(w); w = 0; if (ring.length > 8) ring.shift(); loud = Math.max(loud, ring.reduce((p, q) => p + q, 0) / (8 * W)); } }
  const db = (x) => (x > 0 ? 20 * Math.log10(x) : -120).toFixed(1).padStart(7), all = lo + mid + hi || 1, pc = (x) => (Math.round(100 * x / all) + '%').padStart(6);
  res.set(name, name.padEnd(28) + db(peak) + db(Math.sqrt(sum / n)) + db(Math.sqrt(loud)) + ' ' + pc(lo) + pc(mid) + pc(hi));
}
const queue = [...rows]; await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await render(queue.shift()); }));
console.log('sound'.padEnd(28) + '   peak  level loudest    low   mid  high'); for (const [n] of rows) console.log(res.get(n));
await browser.close(); server.close();
