// The game's own voices as they are now, one to a file, for the page that sets them beside others (Session 3906; index.html?voices).
//
//   node tools/voices-now.mjs <folder>     about ten seconds; writes <folder>/<name>.wav, mono, dry, 44100
//
// Each is played through the game's own graph (core/audio.js) on an offline context in headless Chromium, as tools/sounds.mjs does it, with the echo of a place left out.
// `tools/voices.py` then brings them to one loudness with the other two ways and makes the small files of sounds/voices/.
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';

/* [the file, the sound, its length]: `one:` is a single person of the crowd's code (core/chatter.js), which is where talk and laughter are made today */
const WANT = [['hurt', 'hurt', 0.8], ['swing', 'swing_light', 0.6], ['shout', 'bellow', 1.9], ['gasp', 'gasp', 1.9], ['chuckle', 'one:merry', 3.4], ['grumble', 'one:talk', 1.7],
  ['wolf', 'wolf_growl', 1.3], ['bear', 'bear_roar', 2.6], ['troll', 'boss_roar', 2.8], ['dead', 'undead_groan', 2.4], ['death', 'death', 2.0], ['call', 'fog_call', 3.0]];
const out = path.resolve(process.argv[2] || 'tests/tmp/voices-now'), SR = 44100; fs.mkdirSync(out, { recursive: true });

const RENDER = async ({ want, sr }) => {
  const W = globalThis, total = want.reduce((s, q) => s + q[2] + 1.5, 0.5), off = new OfflineAudioContext(1, Math.ceil(total * sr), sr); Object.defineProperty(off, 'state', { get: () => 'running' }); W.AudioContext = W.webkitAudioContext = function () { return off; };
  off.createWaveShaper = () => off.createGain(); off.createConvolver = () => { const g = off.createGain(); g.gain.value = 0; return g; };
  let seed = 1; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const [A, { Sound }, { Chatter }] = await Promise.all([import('/src/soundsall.js'), import('/src/core/audio.js'), import('/src/core/chatter.js')]); await A.layAll(); Sound.init(); Chatter.offline = true; Sound.setVolume({ master: 1, sfx: 1 });
  const at = [], cuts = []; let t = 0.25;
  for (const [name, snd, len] of want) {
    const t0 = t; cuts.push([name, t0, len]);
    if (snd.startsWith('one:')) { const m = snd.slice(4), how = { half: 9, room: 0.02, laugh: m === 'merry' ? 1.2 : 0 }, who = [{ id: 'a' + m, x: 0.2, y: 0, z: -1.2, v: 0, rate: 1, manner: m, vol: 1, on: true, loud: 1, speaking: true }];
      for (let k = 0; k < len / 0.05; k++) at.push([t0 + k * 0.05, () => { Sound.chat(who, how); Sound.update(0.05); }]); at.push([t0 + len, () => { A.stopAll(); Sound.update(0.05); }]); }
    else at.push([t0, () => { seed = [...snd].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7); Sound.play(snd, { vol: 1 }); }]);
    t += len + 1.5;
  }
  at.sort((a, b) => a[0] - b[0]); let i = 0; const next = () => { if (i >= at.length) return; const u = Math.floor(at[i][0] * sr / 128); off.suspend(u * 128 / sr).then(() => { while (i < at.length && Math.floor(at[i][0] * sr / 128) <= u) at[i++][1](); next(); off.resume(); }); }; next();
  const x = (await off.startRendering()).getChannelData(0), o = {};
  for (const [name, t0, len] of cuts) { const s = x.subarray(Math.floor((t0 - 0.02) * sr), Math.floor((t0 + len) * sr)); let pk = 1e-6; for (const v of s) pk = Math.max(pk, Math.abs(v)); let b = ''; for (const v of s) { const n = Math.round(v / pk * 30000) & 0xffff; b += String.fromCharCode(n & 255, n >> 8); } o[name] = [btoa(b), pk]; }
  return o;
};

const server = await serve(0), { chromium } = await import('playwright'), exe = '/opt/pw-browsers/chromium', browser = await chromium.launch(fs.existsSync(chromium.executablePath()) || !fs.existsSync(exe) ? {} : { executablePath: exe });
try {
  const page = await browser.newPage(), base = `http://127.0.0.1:${server.address().port}/`; page.on('pageerror', (e) => console.log('  page: ' + e.message)); await page.route(/\/sounds\/|favicon/, (r) => r.abort()); await page.goto(base + 'ui.css');
  const got = await page.evaluate(RENDER, { want: WANT, sr: SR });
  for (const [name, [b64, pk]] of Object.entries(got)) {
    const d = Buffer.from(b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
    fs.writeFileSync(path.join(out, name + '.wav'), Buffer.concat([h, d])); console.log(name.padEnd(9), (d.length / 2 / SR).toFixed(2) + ' s', 'peak ' + pk.toFixed(3) + (pk < 1e-3 ? '  SILENT' : ''));
  }
} finally { await browser.close(); server.close(); }
