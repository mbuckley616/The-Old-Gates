// The giant spiders heard (Session 3490; Michael's round of 24 Dec 2026, through the parent session): "the dry tick and
// scuttle of many legs on bark and on the forest floor (heard above you before you see one: the warning to look up), a
// hiss before the leap, the wet snap of the web shot and the creak of silk under strain while you struggle, the bite,
// the venom's pulse in your ears while it runs, and a nest heard from twenty metres as a faint, constant rustle. Quiet
// and close, under the music; nothing that would be heard as comic."
/* Synthesised as every sound of the game's is, with the kit core/audio.js hands out (`KIT`). The sounds are defined as
   this module loads; who plays them is whoever knows the moment: actors/spider.js (legs, hiss, spit, bite),
   game/venom.js (the pulse), world/nests.js (the rustle, the creak of a hung body that shifts), and the creak of the
   silk comes off the bus here, at every press that works a binding (`pulled`, actors/taken.js). Nothing here decides
   anything: a sound's own small rolls are `Math.random`. */
import { G } from '../game/ctx.js';
import { KIT } from '../core/audio.js';

const { def, tone, hiss, trem, filt, j } = KIT;
const R = Math.random;
/* played at a pitch, which game/ctx.js's `say` does not carry */
export const sayP = (name, at, vol = 1, pitch = 1) => { if (G.sound) G.sound.play(name, at ? { at, vol, pitch } : { vol, pitch }); };
const say = sayP;
/* one leg set down: a dry tick, of chitin on bark */
const tick = (v, t, p, vol) => { hiss(v, t, { ft: 'highpass', f: 2500 * p * j(), q: 2.5, dur: 0.012, a: 0.001, vol }); tone(v, t, { type: 'triangle', f: 1700 * p * j(), to: 800 * p, dur: 0.012, a: 0.001, vol: vol * 0.3 }); };
def('spider_tick', 0.05, 0.1, (v, t, p) => tick(v, t, p, 0.3));
/* many of them, never in time: a scuttle */
def('spider_scuttle', 0.55, 0.12, (v, t, p) => { const n = 9 + Math.floor(R() * 5); let u = 0; for (let i = 0; i < n; i++) { tick(v, t + u, p * (0.9 + R() * 0.25), 0.16 + R() * 0.16); u += 0.02 + R() * 0.055; } });
/* before the leap and before the web: air through the jaws, thin and dry, and the feet shifting under it */
def('spider_hiss', 0.6, 0.1, (v, t, p) => {
  hiss(v, t, { f: 4300 * p * j(), to: 2700 * p, q: 1.8, dur: 0.5, a: 0.08, hump: 1, vol: 0.3 });
  hiss(v, t, { ft: 'highpass', f: 6000, q: 0.6, dur: 0.4, a: 0.1, hump: 1, vol: 0.07 });
  for (let i = 0; i < 4; i++) tick(v, t + 0.05 + i * 0.07 + R() * 0.03, p, 0.12);
});
/* the web shot: a wet snap as it leaves, and the line singing out after it */
def('web_spit', 0.4, 0.1, (v, t, p) => {
  tone(v, t, { f: 520 * p, to: 130, dur: 0.06, a: 0.002, vol: 0.4 });
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 1700 * p, q: 1.2, dur: 0.09, a: 0.002, vol: 0.5 });
  hiss(v, t + 0.004, { ft: 'highpass', f: 3600, q: 1, dur: 0.025, a: 0.001, vol: 0.3 });
  hiss(v, t + 0.04, { f: 2400 * p, to: 5200 * p, q: 6, dur: 0.26, a: 0.02, hump: 1, vol: 0.1 });
});
/* silk under strain: a short creak, tighter the nearer it is to parting (the pitch it is played at) */
def('silk_creak', 0.4, 0.08, (v, t, p) => {
  const am = trem(v, t, 0.34, 31 * p * j(), 0.8, filt(v, 'bandpass', 950 * p * j(), 3));
  tone(v, t, { type: 'sawtooth', f: 210 * p, to: 290 * p, dur: 0.3, a: 0.03, hump: 1, vol: 0.32, dest: am });
  hiss(v, t, { f: 3100 * p, q: 4, dur: 0.2, a: 0.04, hump: 1, vol: 0.06 });
}, true);
/* the bite: the jaws closing through what they have, short, close and wet */
def('spider_bite', 0.32, 0.08, (v, t, p) => {
  tick(v, t, p * 0.7, 0.4); tick(v, t + 0.018, p * 0.6, 0.3);
  hiss(v, t + 0.01, { buf: 'pink', f: 850 * p * j(), q: 1.1, dur: 0.07, a: 0.002, vol: 0.6 });
  tone(v, t + 0.015, { f: 190 * p, to: 70, dur: 0.13, a: 0.004, vol: 0.4 });
  hiss(v, t + 0.07, { buf: 'pink', ft: 'lowpass', f: 1300, q: 2, dur: 0.16, a: 0.02, hump: 1, vol: 0.2 });
});
/* venom: your own pulse, heard from inside. Two soft beats, and nowhere in the world */
def('venom_pulse', 0.5, 0, (v, t, p) => {
  tone(v, t, { f: 64 * p, to: 40, dur: 0.13, a: 0.012, vol: 0.5 }); tone(v, t + 0.19, { f: 56 * p, to: 38, dur: 0.11, a: 0.012, vol: 0.34 });
  hiss(v, t, { buf: 'brown', ft: 'lowpass', f: 160, q: 0.7, dur: 0.3, a: 0.05, hump: 1, vol: 0.16 });
}, true);
/* a nest, from a way off: old silk and what moves in it. Played over itself, it is constant */
def('nest_rustle', 1.1, 0.15, (v, t, p) => {
  hiss(v, t, { ft: 'highpass', f: 3300 * p * j(), q: 0.5, dur: 1.05, a: 0.4, hump: 1, vol: 0.085 });
  hiss(v, t, { f: 1500 * j(), q: 0.8, dur: 0.9, a: 0.35, hump: 1, vol: 0.04 });
  const n = Math.floor(R() * 4); for (let i = 0; i < n; i++) tick(v, t + R() * 0.9, p * (1 + R() * 0.3), 0.045);
});
/* one of the hung bodies turns on its line */
def('nest_creak', 1.0, 0.18, (v, t, p) => {
  const am = trem(v, t, 0.9, 15 * j(), 0.85, filt(v, 'bandpass', 620 * p * j(), 2.5));
  tone(v, t, { type: 'sawtooth', f: 118 * p, to: 96 * p, dur: 0.85, a: 0.2, hump: 1, vol: 0.3, dest: am });
});

/* the creak of the silk at each press that strains it, higher as the meter fills */
G.on('pulled', (o, by, v) => { if (o && o.pos) say('silk_creak', o.pos, 0.55 + 0.25 * v, 0.85 + 0.5 * v); });

/* the legs of one spider, by how it is moving: `f.sp.legT` is its own count-down. Perched and still, with someone
   within `HEAR.warn` of its tree, it shifts now and then: the warning to look up */
export const HEAR = { warn: 24, shift: [2.2, 4.6], step: 0.11 };
export function legs(f, dt, moving, speed) {
  const g = f.sp; g.legT = (g.legT === undefined ? R() * 2 : g.legT) - dt;
  if (g.legT > 0) return;
  if (moving) { say('spider_tick', f.pos, 0.5 + Math.min(0.4, speed * 0.05), 0.9 + R() * 0.3); g.legT = Math.max(0.045, HEAR.step / Math.max(0.6, speed * 0.28)) * (0.7 + R() * 0.6); return; }
  const p = G.player, near = p && !p.dead && Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < HEAR.warn;
  if (near) say('spider_scuttle', f.pos, 0.8);
  g.legT = HEAR.shift[0] + R() * (HEAR.shift[1] - HEAR.shift[0]);
}
