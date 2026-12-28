// How the first files of sounds/voices/ were made (Session 3906): the same sound three ways, at one loudness, to choose from. He chose recordings; that page and its files are gone (Session 3935;
// tools/voiceset.py makes what is there now), and this is kept, with tools/voices-now.mjs and tools/throat.mjs, in case he goes back on it.
//
//   node tools/voices-now.mjs <now>                    first: a, the game's own voices as they are
//   node tools/voices.mjs <now> <recordings> [out]     a few seconds; writes a-, b- and c-<name>.mp3 to sounds/voices/, and says how each measures
//
// a  as it is now, from <now>.   b  recordings of real throats, cut, some slowed or laid over one another, as RECORDED says; who made each, and the leave they
// gave, is sounds/voices/CREDITS.md. <recordings> is a folder of the originals, each under the name written here.   c  worked out in code by tools/throat.mjs.
// Loudness is as an ear weighs it (K-weighted, the loudest 0.4 s); a set of three is brought to one level, and the tops of a short sharp one are rounded, never cut off.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './serve.mjs';
import { throat, VOICES, OUT as SR } from './throat.mjs';

const [NOW, REC, out = path.join(root, 'sounds/voices')] = process.argv.slice(2); if (!REC) { console.log('node tools/voices.mjs <now> <recordings> [out]'); process.exit(1); } fs.mkdirSync(out, { recursive: true });
/* [the file, from, to (seconds), how fast (0.8 is slower and lower), how loud, how late] */
const ADV = 'voice-clip-pack-male-adventurer-rpg__', CIC = 'voice-clip-packs-for-visual-novels-and-rpgs__', HAE = 'male-gruntyelling-sounds__', LAUGH = ['do-you-remember-laughter__ogalaughter_2.ogg', 5.2, 6.12];
const RECORDED = {
  hurt: [[ADV + 'hurt9.wav', 0, 1]], effort: [[ADV + 'attack2.wav', 0, 1]], shout: [[HAE + '3yell2.wav', 0, 2]], gasp: [[CIC + 'gasp1.wav', 0.03, 0.6]], chuckle: [LAUGH], grumble: [['greeting-sounds-by-emopreben__Greeting06.wav', 0, 1]],
  wolf: [['ss14__dog_snarl1.ogg', 0, 3, 0.86], ['antum__sounds_wolf_snarl.ogg', 0, 1.9, 0.94, 0.45]],
  bear: [['antum__sounds_bear_02.ogg', 0, 1.2, 0.72], ['antum__sounds_lion_bellow.ogg', 0, 1.5, 0.8, 0.6, 0.05]],
  troll: [['big-scary-troll-sounds__scrapped-troll-sounds.ogg', 1.6, 3.8, 0.86], ['antum__sounds_lion_bellow.ogg', 0, 1.5, 0.6, 0.6, 0.12]],
  dead: [['zombie-moans__darsycho__zombie-moans_0.ogg', 6.6, 8.75, 0.94]],
  bram_hmm: [['bd__human_mumble_03.mp3', 0, 1.9]], bram_sigh: [[HAE + '1yell11.wav', 0.64, 1.4]],
  mira_hmm: [[CIC + 'anime_eh.wav', 0, 0.6]], mira_laugh: [[CIC + 'small_single_laugh.wav', 0, 0.6]], mira_sigh: [[CIC + 'sigh2.wav', 0, 0.9]],
  edna_greet: [[CIC + 'annoyed_grumble.wav', 0, 1.1, 0.88]], edna_sigh: [[CIC + 'sigh1.wav', 0, 0.9, 0.86]], edna_laugh: [[CIC + 'small_single_laugh.wav', 0, 0.6, 0.86]],
};
const ff = (args, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, maxBuffer: 1 << 28 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const load = (f, from = 0, to = 60, rate = 1) => { const b = ff(['-ss', String(from), '-to', String(to), '-i', f, '-ac', '1', '-af', `aresample=${Math.round(SR / rate)}`, '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); };
const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
function mix(parts, dir) {
  const L = parts.map(([f, a, b, rate = 1, vol = 1, late = 0]) => { const x = load(path.join(dir, f), a, b, rate), k = vol / peak(x); return { x: x.map((v) => v * k), o: Math.round(late * SR) }; }), y = new Float32Array(Math.max(...L.map((l) => l.x.length + l.o)));
  for (const { x, o } of L) x.forEach((v, i) => { y[i + o] += v; }); return y;
}
/* the silence at each end taken off, and the ends brought to nothing */
function trim(x) { const p = peak(x) * 0.008; let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < p) a++; while (b > a && Math.abs(x[b]) < p) b--; a = Math.max(0, a - 200); b = Math.min(x.length, b + 900); const y = x.slice(a, b), n = y.length, up = 96, dn = Math.min(1900, n >> 2); for (let i = 0; i < up; i++) y[i] *= i / up; for (let i = 0; i < dn; i++) y[n - 1 - i] *= i / dn; return y; }
function loud(x) {
  const bq = (hp, f, Q, g) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), a = Math.sin(w) / (2 * Q); if (hp) return [(1 + c) / 2, -(1 + c), (1 + c) / 2, -2 * c, 1 - a].map((v) => v / (1 + a)); const A = 10 ** (g / 40), s = 2 * Math.sqrt(A) * a, d = A + 1 - (A - 1) * c + s; return [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s), 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s].map((v) => v / d); };
  let y = x; for (const [b0, b1, b2, a1, a2] of [bq(0, 1500, 0.707, 4), bq(1, 38, 0.5)]) { let p = 0, q = 0; y = y.map((v) => { const o = b0 * v + p; p = b1 * v - a1 * o + q; q = b2 * v - a2 * o; return o; }); }
  const W = Math.round(SR * 0.4); let s = 0, m = 0; for (let i = 0; i < y.length; i++) { s += y[i] ** 2; if (i >= W) s -= y[i - W] ** 2; m = Math.max(m, s); } return 10 * Math.log10(m / W);
}
let bytes = { a: 0, b: 0, c: 0 }; const names = new Set([...Object.keys(VOICES), ...Object.keys(RECORDED)]);
for (const n of names) {
  const was = path.join(NOW, (n === 'effort' ? 'swing' : n) + '.wav'), set = {}; if (fs.existsSync(was)) set.a = trim(load(was)); if (RECORDED[n]) set.b = trim(mix(RECORDED[n], REC)); if (VOICES[n]) set.c = trim(throat(VOICES[n]));
  const L = Object.fromEntries(Object.entries(set).map(([k, x]) => [k, loud(x)])), room = Object.entries(set).map(([k, x]) => L[k] - 20 * Math.log10(peak(x))), want = Math.min(-15.5, Math.max(-18, Math.min(...room) - 1.2));
  const says = []; for (const [k, x] of Object.entries(set)) { const g = 10 ** ((want - L[k]) / 20), y = x.map((v) => { const u = v * g, a = Math.abs(u); return a < 0.7 ? u : Math.sign(u) * (0.7 + 0.2 * Math.tanh((a - 0.7) / 0.2)); }), f = path.join(out, `${k}-${n}.mp3`); ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '72k', f], Buffer.from(y.buffer)); const z = fs.statSync(f).size; bytes[k] += z; says.push(`${k} ${(x.length / SR).toFixed(2)} s ${loud(load(f)).toFixed(1)} dB ${(z / 1024).toFixed(0)} KB`); }
  console.log(n.padEnd(11) + says.join('   '));
}
console.log('in all', Object.entries(bytes).map(([k, b]) => `${k} ${(b / 1024).toFixed(0)} KB`).join(', '));
