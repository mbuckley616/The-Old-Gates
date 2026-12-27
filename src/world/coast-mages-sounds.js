// The works in the mages' tower, heard (Session 3731): one slow turn every few seconds, all wood and weight. A peg takes the
// strain, the great wheel gives a tooth, and something heavy settles far down. From the court it comes through the wall, low
// and dull; in the shaft it is over one's head. Worked out in code with the kit core/audio.js hands out. First guesses, unheard.
import { KIT } from '../core/audio.js';
import { G } from '../game/ctx.js';
import { TOWER } from './coast-hill-court.js';

const { def, tone, hiss, j } = KIT;
const creak = (v, t, dur, f0, f1, vol) => { const n = Math.round(dur * 22); for (let i = 0; i < n; i++) { const u = i / n, f = f0 + (f1 - f0) * u; tone(v, t + dur * u + Math.random() * 0.014, { type: 'triangle', f: f * j(), to: f * 0.82, dur: 0.055, a: 0.002, vol: vol * (0.35 + 0.65 * Math.sin(u * 3.14)) }); } };
const knock = (v, t, f, vol) => { tone(v, t, { f: f * j(), to: f * 0.62, dur: 0.16, a: 0.002, vol }); tone(v, t, { type: 'triangle', f: f * 2.3 * j(), to: f * 1.7, dur: 0.06, a: 0.001, vol: vol * 0.35 }); };
def('mages_works_far', 2.4, 0.3, (v, t, p) => { creak(v, t, 0.9, 82 * p, 104 * p, 0.16); knock(v, t + 1.0, 118 * p, 0.62); knock(v, t + 1.22, 92 * p, 0.42); tone(v, t + 1.02, { f: 52 * p, to: 34 * p, dur: 0.9, a: 0.01, vol: 0.5 }); });
def('mages_works', 2.6, 0.45, (v, t, p) => { creak(v, t, 1.0, 120 * p, 168 * p, 0.24); knock(v, t + 1.05, 172 * p, 0.6); hiss(v, t + 1.05, { f: 900 * j(), q: 3, dur: 0.05, vol: 0.4 }); knock(v, t + 1.27, 128 * p, 0.45); tone(v, t + 1.07, { f: 58 * p, to: 38 * p, dur: 1.1, a: 0.01, vol: 0.5 }); for (let i = 0; i < 4; i++) hiss(v, t + 1.5 + i * 0.13, { f: 2300 * j(), q: 9, dur: 0.03, vol: 0.09 }); });

let wait = 1; const AT = { x: TOWER.x, y: TOWER.y + 5, z: TOWER.z };
/* once every five seconds or so, where it can be heard: called while the Coast is where one is */
export function heard(dt, p) {
  const inn = G.zone === 'coast-mages-tower', d = inn ? 0 : G.zone === 'coast' ? Math.hypot(p.pos.x - TOWER.x, p.pos.z - TOWER.z) : 1e9; if (d > 62) { wait = Math.min(wait, 1); return; }
  wait -= dt; if (wait > 0) return; wait = 4.6 + Math.random() * 0.8; if (!G.sound) return;
  if (inn) G.sound.play('mages_works', { at: { x: 0, y: p.pos.y + 5, z: 0 }, vol: 0.75 });
  else { const k = Math.max(0, d - 9) / (d || 1); /* from the wall that is nearest */ G.sound.play('mages_works_far', { at: { x: p.pos.x + (AT.x - p.pos.x) * k * 0.6, y: AT.y, z: p.pos.z + (AT.z - p.pos.z) * k * 0.6 }, vol: 0.9 }); }
}
