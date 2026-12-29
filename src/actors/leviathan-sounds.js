// The Sky Leviathan heard (Session 3671; made again with weight in Session 3793: Michael, 27 Dec 2026, "more of a rumble /
// more volume / more bass and lower pitch to the leviathan's sounds to make it more frightening"). Worked out in code with the
// kit core/audio.js hands out. actors/leviathan.js plays them, through `cry`; nothing here decides anything.
//
// Each has a body under it. The body is at 30 to 90 Hz, which a small speaker does not carry, so it is driven hard enough
// to throw overtones at 90 to 250 Hz, from which an ear makes out the low note that is not there. `throat` is its voice: two
// rough strings a hair apart and one an octave under, beaten by a growl, driven, and shut in by a mouth that opens and closes.
// `thump` is weight, `quake` is weight that goes on, `shudder` is air shaken. Nobody here has heard any of them.
import { KIT } from '../core/audio.js';
import { G } from '../game/ctx.js';

const { def, tone, hiss, trem, filt, j } = KIT, R = Math.random;
/* how each is sent: how loud, how far it carries (half at the first of these metres, nothing at the second), and how far the music
   and the air step back for it, and for how long */
const SENT = {
  lv_song: [0.8, 48, 260, 0.6, 2.6], lv_far: [0.8, 60, 320, 0.35, 2.2], lv_moan: [0.82, 36, 200, 0.45, 1.3], lv_draw: [0.82, 30, 180, 0.5, 0.9], lv_dive: [0.86, 26, 160, 0.55, 0.8], lv_pass: [1, 11, 60, 0.5, 0.6], lv_coil: [1, 24, 120, 0.4, 0.7], lv_lash: [1, 22, 110, 0.4, 0.3],
  lv_fill: [1, 26, 140, 0.4, 0.9], lv_gust: [1, 26, 140, 0.45, 1.3], lv_empty: [1, 26, 140, 0.4, 0.9], lv_inhale: [1, 26, 140, 0.5, 2.2], lv_web: [1, 22, 110, 0.2, 0.15], lv_tear: [1, 34, 180, 0.5, 0.9], lv_wince: [0.86, 36, 200, 0.5, 0.8], lv_pain: [0.86, 48, 260, 0.75, 2], lv_lurch: [1, 34, 180, 0.5, 0.3],
  lv_crash: [0.92, 40, 240, 0.8, 1.6], lv_slide: [1, 24, 120, 0.2, 0.8], lv_growl: [1.1, 24, 130, 0.5, 0.7], lv_bite: [0.9, 22, 120, 0.4, 0.3], lv_heave: [0.88, 26, 140, 0.4, 0.4], lv_heart: [1, 24, 120, 0.25, 0.2], lv_rise: [0.8, 36, 200, 0.55, 1], lv_end: [0.78, 60, 300, 0.8, 3.8], lv_wrath: [0.86, 60, 320, 0.75, 1.9],
};
/* one of them, from a place */
export function cry(name, at, vol = 1, ear = G.cam && G.cam.pos) {
  const S = G.sound; if (!S) return; const [v, half, end, dip, hold] = SENT[name]; S.play(name, { at, vol: v * vol, carry: [half, end] });
  if (S.dip && dip) { const c = ear || at, d = Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z), k = dip * vol / (1 + (d / half) ** 2); if (k > 0.08) S.dip(k, hold); }
}
export const LV_SOUNDS = Object.keys(SENT);

/* ---------------- the parts ---------------- */
/* driven until it is rough: what goes in low comes out with its overtones. One curve a strength */
const curves = {};
function drive(v, k, dest) { const C = v.out.context, w = C.createWaveShaper(); if (!curves[k]) { const c = new Float32Array(1025), m = Math.tanh(k); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k) / m; curves[k] = c; } w.curve = curves[k]; w.connect(dest); return w; }
const at = (v, g, dest) => { const n = v.out.context.createGain(); n.gain.value = g; n.connect(dest); return n; };
/* one string along a path of pitches; up in `a`, level, away over the last of it */
function string(v, t, type, path, mul, dur, vol, dest, a = 0.12) {
  const C = v.out.context, o = C.createOscillator(), g = at(v, 0, dest), n = path.length - 1; o.type = type; o.frequency.setValueAtTime(path[0] * mul, t); for (let i = 1; i <= n; i++) o.frequency.exponentialRampToValueAtTime(path[i] * mul, t + dur * i / n);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(a, dur * 0.5)); g.gain.setValueAtTime(vol, t + dur * 0.62); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); o.start(t); o.stop(t + dur + 0.03); v.srcs.push(o);
}
/* its voice. `path` is what one hears it sing, 60 to 200 Hz; `mouth` how far it opens, in Hz; `rough` how hard it growls, 0 to 1; `air` the breath in it */
function throat(v, t, p, path, dur, vol, { mouth = [260, 620, 240], rough = 0.6, rate = 23, air = 0.3, a = 0.12, sub = 0.42 } = {}) {
  const C = v.out.context, lp = C.createBiquadFilter(), n = mouth.length - 1, q = path.map((f) => f * p); lp.type = 'lowpass'; lp.Q.value = 1.6; lp.frequency.setValueAtTime(mouth[0] * 1.45, t); for (let i = 1; i <= n; i++) lp.frequency.exponentialRampToValueAtTime(mouth[i] * 1.45, t + dur * i / n);
  const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 92; hp.Q.value = 0.6; lp.connect(hp); hp.connect(at(v, vol * 0.95, v.out));   /* (the clean note below has the bottom to itself) */
  const w = drive(v, 3, lp), am = trem(v, t, dur, rate * j(), rough, w, 'triangle');
  string(v, t, 'sawtooth', q, 1, dur, 0.34, am, a); string(v, t, 'sawtooth', q, 1.011, dur, 0.3, am, a); string(v, t, 'triangle', q, 0.5, dur, 0.3, am, a);
  /* the note under it, clean, and never lower than can be made */
  string(v, t, 'sine', q.map((f) => { let x = f * 0.5; while (x < 31) x *= 2; while (x > 84) x *= 0.5; return x; }), 1, dur, vol * sub, v.out, a);
  if (air) { hiss(v, t, { buf: 'pink', f: mouth[0] * 2.2, to: mouth[n] * 2.2, q: 0.9, dur, a: dur * 0.3, hump: 1, vol: vol * air }); }
}
/* a weight put down: it drops as it lands, and is driven so that it is heard on anything */
function thump(v, t, f, dur, vol, k = 2.6) { const lp = v.out.context.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(at(v, vol * 0.62, v.out)); tone(v, t, { f: f * 3.2, to: f * 1.5, dur, a: 0.004, vol: 0.9, dest: drive(v, k, lp) }); tone(v, t, { f: f * 1.5, to: Math.max(30, f * 0.75), dur: dur * 1.25, a: 0.004, vol: vol * 0.6 }); }
/* and one that goes on: stone and air at the bottom of what can be heard */
function quake(v, t, dur, vol, { f = 62, rate = 13, a = 0.1, hump = 0 } = {}) { const am = trem(v, t, dur, rate * j(), 0.55, v.out, 'triangle'); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: f * 1.5, to: f, q: 1.1, dur, a, hump, vol: vol * 1.5, dest: am }); const lp = filt(v, 'bandpass', 165, 0.8); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 420, to: 180, q: 0.6, dur, a, hump, vol: vol * 4.2, dest: drive(v, 2.2, lp) }); }
/* a great thing going through air: the sails' beat in it */
function shudder(v, t, dur, vol, rate, f0, f1) { const am = trem(v, t, dur, rate, 0.75, v.out, 'sine'); hiss(v, t, { buf: 'brown', ft: 'lowpass', f: f0, to: f1, q: 0.8, dur, a: dur * 0.45, hump: 1, vol: vol * 2.3, dest: am }); hiss(v, t, { buf: 'pink', f: f0 * 2.2, to: f1 * 2, q: 0.7, dur, a: dur * 0.45, hump: 1, vol: vol * 1.3, dest: am }); }
/* its bones closing up, one on the next: a knock with some wood in it, not a tick */
const rattle = (v, t, n, span, f0, f1, vol) => { for (let i = 0; i < n; i++) { const u = i / n, f = (f0 + (f1 - f0) * u) * j(), s = t + u * span + R() * 0.012; hiss(v, s, { f, q: 3.5, dur: 0.035, a: 0.001, vol: vol * (0.45 + 0.4 * u) }); tone(v, s, { type: 'triangle', f: 210 * j() * (0.8 + 0.4 * u), to: 95, dur: 0.075, a: 0.001, vol: vol * 0.75 }); } };

/* ---------------- what it says ---------------- */
def('lv_song', 4.4, 0.7, (v, t, p) => { throat(v, t, p, [58, 88, 72, 118, 66, 52], 4.1, 0.62, { mouth: [170, 420, 260, 560, 200], rough: 0.4, rate: 11, a: 0.7, air: 0.35 }); quake(v, t + 0.2, 3.8, 0.24, { a: 1.6, hump: 1, rate: 6 }); });
/* the same from out of sight: only what comes round corners */
def('lv_far', 3.8, 1, (v, t, p) => { throat(v, t, p, [66, 98, 74, 50], 3.5, 0.6, { mouth: [150, 300, 150], rough: 0.35, rate: 8, a: 0.8, air: 0.12 }); quake(v, t, 3.5, 0.24, { a: 1.4, hump: 1, rate: 5 }); });
def('lv_moan', 2.3, 0.4, (v, t, p) => { throat(v, t, p, [112, 84, 58], 2.1, 0.6, { mouth: [520, 380, 170], rough: 0.6, rate: 19 }); });
/* the dive told: its bones closing up along its length, and a growl that climbs to where it lets go */
def('lv_draw', 1.3, 0.3, (v, t, p) => { rattle(v, t, 16, 0.9, 420, 1100, 0.3); throat(v, t, p, [52, 66, 118], 1.15, 0.7, { mouth: [150, 300, 900], rough: 0.8, rate: 27, a: 0.35 }); quake(v, t, 1.15, 0.26, { a: 0.95, rate: 15 }); });
def('lv_dive', 1.6, 0.25, (v, t, p) => { throat(v, t, p, [170, 205, 120, 74], 1.35, 0.62, { mouth: [900, 1300, 420, 200], rough: 0.7, rate: 31, a: 0.05, air: 0.6 }); shudder(v, t, 1.45, 0.6, 17, 120, 210); });
/* it goes by: what is felt of it in the chest */
def('lv_pass', 1.5, 0.2, (v, t, p) => { shudder(v, t, 1.4, 0.95, 13 * p, 95, 160); tone(v, t, { f: 46 * p, to: 34, dur: 1.2, a: 0.4, hump: 1, vol: 0.4 }); tone(v, t, { type: 'triangle', f: 118 * p, to: 82, dur: 1.1, a: 0.4, hump: 1, vol: 0.26 }); });
/* the tail drawn away: cracks running down it, a string wound up; and let go */
def('lv_coil', 1.1, 0.3, (v, t, p) => { rattle(v, t, 11, 0.8, 900, 360, 0.36); throat(v, t, p, [56, 74, 104], 0.98, 0.52, { mouth: [170, 260, 480], rough: 0.85, rate: 29, a: 0.3, air: 0.1 }); });
def('lv_lash', 0.8, 0.15, (v, t, p) => { hiss(v, t, { f: 260 * p, to: 1300 * p, q: 0.9, dur: 0.3, a: 0.09, hump: 1, vol: 0.8 }); shudder(v, t, 0.5, 0.5, 21, 110, 220); thump(v, t + 0.15, 58 * p, 0.42, 0.75); hiss(v, t + 0.16, { ft: 'highpass', f: 1900, q: 0.8, dur: 0.05, a: 0.001, vol: 0.4 }); });
/* the sails drawn back and filled: a breath the size of a house; and the wind they throw */
def('lv_fill', 1.3, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 640 * p, to: 170 * p, q: 1, dur: 1.15, a: 0.85, vol: 0.75 }); quake(v, t, 1.15, 0.36, { a: 0.95, rate: 18, f: 70 }); throat(v, t, p, [72, 60, 50], 1.1, 0.34, { mouth: [200, 260, 180], rough: 0.9, rate: 21, a: 0.7, air: 0 }); });
/* the breath let go first, high to low: the other way about from `lv_fill`, so that the two are told apart with the eyes shut. Then the long draw, rising (Session 3968) */
def('lv_empty', 1.7, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 900 * p, to: 300 * p, q: 1, dur: 1.5, a: 0.12, vol: 0.7 }); throat(v, t, p, [92, 70, 54], 1.4, 0.4, { mouth: [420, 260, 160], rough: 0.8, rate: 14, a: 0.1, air: 0 }); });
def('lv_inhale', 3, 0.3, (v, t, p) => { const am = trem(v, t, 2.8, 9 * j(), 0.4, filt(v, 'lowpass', 1600, 0.8)); hiss(v, t, { buf: 'pink', f: 190 * p, to: 620 * p, q: 0.7, dur: 2.7, a: 0.5, vol: 1.15, dest: am }); shudder(v, t, 2.7, 0.8, 9, 80, 190); });
def('lv_gust', 3, 0.3, (v, t, p) => { const am = trem(v, t, 2.8, 7.5 * j(), 0.35, filt(v, 'lowpass', 1000, 0.8)); hiss(v, t, { buf: 'pink', f: 380 * p, to: 210 * p, q: 0.6, dur: 2.7, a: 0.09, vol: 1.1, dest: am }); shudder(v, t, 2.7, 0.75, 11, 150, 90); thump(v, t, 52 * p, 0.6, 0.6); });
/* a length of the railing going: the crack, the grind of it over the edge, and stones after it; and one that only shifts (Session 4003) */
def('lv_rail', 2.4, 0.07, (v, t, p) => { hiss(v, t, { ft: 'highpass', f: 1500, q: 0.8, dur: 0.05, a: 0.001, vol: 0.8 }); thump(v, t, 74 * p, 0.35, 0.95, 3); quake(v, t + 0.04, 0.7, 0.5, { a: 0.02, rate: 26, f: 120 }); hiss(v, t + 0.05, { f: 520 * p, to: 240, q: 1.6, dur: 0.5, a: 0.04, vol: 0.6 }); rattle(v, t + 0.12, 12, 1.0, 1200, 420, 0.3); for (let i = 0; i < 6; i++) hiss(v, t + 0.7 + R() * 1.5, { f: 700 + R() * 1200, q: 4, dur: 0.035, a: 0.001, vol: 0.13 * R() + 0.04 }); });
def('lv_stone', 1, 0.1, (v, t, p) => { thump(v, t, 88 * p, 0.25, 0.6, 3); quake(v, t, 0.6, 0.35, { a: 0.03, rate: 30, f: 150 }); rattle(v, t + 0.05, 5, 0.4, 900, 500, 0.22); });
/* a sail struck, a sail lost */
def('lv_web', 0.5, 0.06, (v, t, p) => { hiss(v, t, { f: 1100 * p * j(), to: 460, q: 1, dur: 0.15, a: 0.002, vol: 0.45 }); for (let i = 0; i < 4; i++) hiss(v, t + i * 0.022 + R() * 0.01, { ft: 'highpass', f: 2300 + R() * 1500, q: 1, dur: 0.02, a: 0.001, vol: 0.22 }); thump(v, t, 74 * p, 0.24, 0.5); });
def('lv_tear', 1.1, 0.15, (v, t, p) => { for (let i = 0; i < 24; i++) hiss(v, t + i * 0.024 + R() * 0.012, { f: 700 + R() * 1900, q: 0.8, dur: 0.045, a: 0.001, vol: 0.55 * (1 - i / 32) }); thump(v, t, 64 * p, 0.5, 0.8); quake(v, t + 0.05, 0.8, 0.3, { a: 0.03, rate: 26 }); });
/* hurt: short, the first time; the second, from the bottom of it, breaking as it goes down */
def('lv_wince', 1.4, 0.35, (v, t, p) => { throat(v, t, p, [120, 176, 96, 64], 1.2, 0.62, { mouth: [500, 1300, 380, 180], rough: 0.75, rate: 33, a: 0.04, air: 0.5 }); });
def('lv_pain', 2.9, 0.55, (v, t, p) => { throat(v, t, p, [138, 212, 168, 190, 104, 70, 46], 2.6, 0.78, { mouth: [600, 1700, 900, 1300, 460, 220, 150], rough: 0.85, rate: 36, a: 0.03, air: 0.7 }); throat(v, t + 0.12, p, [92, 141, 112, 127, 69, 50], 2.3, 0.34, { mouth: [400, 1000, 500, 200], rough: 0.7, rate: 14, a: 0.1, air: 0.2, sub: 0.3 }); quake(v, t, 2.4, 0.28, { a: 0.2, rate: 17 }); });
/* and each time it catches itself, and drops */
def('lv_lurch', 0.8, 0.2, (v, t, p) => { thump(v, t, 50 * p, 0.45, 0.8); shudder(v, t, 0.65, 0.7, 19, 170, 90); rattle(v, t + 0.03, 5, 0.2, 700, 400, 0.24); });
/* down on the stone. The first blow, the rest of it coming down after, the hall answering, and its bones */
def('lv_crash', 3.6, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1500, to: 200, q: 0.6, dur: 0.22, a: 0.001, vol: 1.0 }); thump(v, t, 44 * p, 1.3, 1.25, 4); thump(v, t + 0.21, 52 * p, 0.6, 0.7); thump(v, t + 0.46, 40 * p, 0.9, 0.62); quake(v, t, 2.6, 0.62, { a: 0.01, rate: 10, f: 56 });
  rattle(v, t + 0.05, 30, 1.5, 1300, 380, 0.3); for (let i = 0; i < 9; i++) hiss(v, t + 0.5 + R() * 1.6, { f: 900 + R() * 1500, q: 4, dur: 0.03, a: 0.001, vol: 0.2 * R() + 0.06 });
});
def('lv_slide', 1.7, 0.2, (v, t, p) => { quake(v, t, 1.5, 0.42, { a: 0.1, rate: 24, f: 80 }); hiss(v, t, { buf: 'pink', f: 520 * p, to: 240, q: 0.8, dur: 1.4, a: 0.1, hump: 1, vol: 0.5 }); });
/* on the ground: the warning, the jaws, the weight of it thrown over */
def('lv_growl', 1.1, 0.2, (v, t, p) => { throat(v, t, p, [50, 58, 92], 0.95, 0.85, { mouth: [220, 380, 820], rough: 0.95, rate: 25, a: 0.08, air: 0.35 }); rattle(v, t + 0.05, 7, 0.55, 500, 800, 0.2); });
def('lv_bite', 0.9, 0.18, (v, t, p) => { throat(v, t, p, [118, 150, 70], 0.42, 0.55, { mouth: [900, 1200, 300], rough: 0.8, rate: 38, a: 0.02, air: 0.5 }); hiss(v, t + 0.16, { f: 1150 * p, q: 1.4, dur: 0.045, a: 0.001, vol: 0.95 }); hiss(v, t + 0.19, { f: 700 * p, q: 1.6, dur: 0.05, a: 0.001, vol: 0.7 }); thump(v, t + 0.16, 66 * p, 0.34, 0.9); });
def('lv_heave', 1.1, 0.25, (v, t, p) => { shudder(v, t, 0.6, 0.6, 16, 110, 200); thump(v, t + 0.2, 47 * p, 0.7, 1.0, 3.2); quake(v, t + 0.2, 0.8, 0.4, { a: 0.01, rate: 17 }); });
/* struck where it is open: the light in it rings, a long way under where it did */
def('lv_heart', 0.7, 0.08, (v, t, p) => { for (const [f, k] of [[147, 1], [220, 0.8], [331, 0.4], [587, 0.22]]) tone(v, t, { type: k > 0.7 ? 'triangle' : 'sine', f: f * p * j(), to: f * p * 0.86, dur: 0.5, a: 0.002, vol: 0.34 * k }); thump(v, t, 60 * p, 0.3, 0.55); hiss(v, t, { f: 700, q: 1, dur: 0.07, a: 0.001, vol: 0.4 }); });
def('lv_rise', 1.6, 0.35, (v, t, p) => { rattle(v, t, 20, 1.0, 340, 1200, 0.26); throat(v, t, p, [44, 62, 132], 1.35, 0.74, { mouth: [140, 340, 1000], rough: 0.8, rate: 22, a: 0.3 }); quake(v, t, 1.3, 0.34, { a: 0.9, rate: 12 }); });
def('lv_end', 5.6, 0.9, (v, t, p) => { throat(v, t, p, [150, 118, 136, 84, 62, 46, 40], 5, 0.72, { mouth: [900, 700, 900, 420, 240, 150], rough: 0.6, rate: 17, a: 0.08, air: 0.5 }); rattle(v, t + 2.3, 34, 2.4, 1000, 240, 0.26); quake(v, t, 5, 0.26, { a: 1.2, rate: 8, hump: 1 }); });
/* it has been shot at once too often: a scream, slow, that ends lower than anything it says */
def('lv_wrath', 2.8, 0.6, (v, t, p) => { throat(v, t, p, [96, 208, 226, 168, 88, 48], 2.45, 0.8, { mouth: [500, 1900, 2100, 1100, 380, 170], rough: 0.8, rate: 41, a: 0.05, air: 0.8 }); throat(v, t + 0.05, p, [64, 139, 151, 112, 59], 2.2, 0.36, { mouth: [300, 1100, 1200, 300], rough: 0.7, rate: 17, a: 0.1, air: 0, sub: 0.3 }); quake(v, t, 2.3, 0.32, { a: 0.3, rate: 14 }); });

/* what is always there while it is: a rumble, asked for each frame by how near it is, and how fast it is coming (`k`) */
KIT.held('lv_rumble', { level: 0.62, wet: 0.35, fade: 0.22,
  build(root, L, { ctx, biq, gainTo, loopSrc, lfo, NOISE }) {
    const beat = gainTo(0.72, root), low = biq('lowpass', 74, 1.4, gainTo(2.1, beat)), w = ctx.createWaveShaper(), c = new Float32Array(513), mouth = biq('lowpass', 190, 1.2, gainTo(0.55, beat)); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 3); w.curve = c; w.connect(mouth);
    const s = [41, 41.6, 61.8].map((f, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(gainTo([0.4, 0.36, 0.2][i], w)); o.start(); return o; }), b = lfo(4.6, 0.26, beat.gain); L.mouth = mouth.frequency; L.pitch = s.map((o) => o.detune); L.beat = b.frequency;
    return [loopSrc(NOISE.brown, low, 0.8), loopSrc(NOISE.brown, gainTo(0.8, w), 0.6), ...s, b, lfo(0.37, 0.14, beat.gain)];
  },
  tone(L, k, now) { L.mouth.setTargetAtTime(170 + 330 * k * k, now, 0.12); for (const d of L.pitch) d.setTargetAtTime(700 * k, now, 0.15); L.beat.setTargetAtTime(4.6 + 9 * k, now, 0.15); } });
