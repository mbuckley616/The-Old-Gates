/* global THREE */
/* The captain of the ring's great axe (Session 4081; the Mark, piece 14; mark-wild-ring.js is the ring and the man). Michael, 29 Dec 2026: "The ring of shields was cool, but the two-handed axe
   attacks / animations were a bit sloppy, and could probably be a bit more creative." There were two axes, one to a hand, worked with a sword's motions. There is one now, as long as he is to the
   chest, and every blow is made for it: the feet, the hips and the back go before the hands, and what a blow leaves the axe doing the next one takes up. Each is told from the others by where the axe
   is before it moves:
     the reap    he sinks and the axe goes back LOW behind his right hip: round at the shins. Jump, or be out of it
     the carry   it does not stop there. He goes round with it, his back to you for a moment, and it comes in again from the same side at the CHEST. Guard it, turn it, or step in behind the reap
     the hook    the head goes up and over, OUT past you, and is drawn back: a raised shield is dragged down by its rim, and the butt of the haft is in your chest after it. Give ground, or go to the side
     the fall    straight UP, both arms, his whole back in it, and the ring stops its beating while it hangs there. No guard holds it. If it finds no one it is in the ice to the eye, and he wrenches at it
                 for two seconds: that is when he is to be hurt
     the vault   he runs AWAY from you, at the shields; one of them drops to a knee, he goes up off its shield and comes down where you stand, and that is the fall again
     the whirl   for one who stands on him and only swings: two turns with the axe at arm's length (actors/clearing.js)
   Since Session 4107 he swings them in chains of three to five, some with their own beginnings: mark-wild-fury.js, whose LOW is the reap here and whose ROUND is the carry.
   Keys are as in game/moves.js: when, where the hand is, where the head is from it, and the twist, lean and crouch of the body. `round`: from when to when, and how many times, the body goes about */
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { clearBlow } from '../actors/clearing.js';
import { clamp, damp, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _v = new V3(), NEVER = [99, 99];
export const REST = [0.26, 1.02, -0.30, -0.10, 0.80, -0.60, 0, 0, 0.03];
export const end = (t) => [t, ...REST];
export const LEFT = [-0.38, 0.95, -0.10, -0.80, 0.02, 0.46, 0.98, 0.10, 0.16];   /* where a blow from the right leaves it, and where the next takes it up */
export const STUCK = [0.08, 0.62, -0.72, 0, -0.60, -0.80, 0.04, 0.5, 0.34];
const two = { two: true, grip: -0.22, sfx: 'swing_heavy', stop: 0.09 };
export const REAP = { ...two, name: 'cp_reap', low: 0.45, dur: 1.5, hit: [0.76, 0.96], link: 1.0, dmg: 1.05, post: 1.4, lunge: [0.66, 0.94, 1.7], tell: 0.76, range: 3.1, big: true, parry: false, keys: [[0, ...REST],
  [0.36, 0.44, 1.10, 0.20, 0.66, 0.24, 0.70, -1.00, 0.08, 0.16], [0.64, 0.50, 0.84, 0.18, 0.82, -0.04, 0.57, -1.16, 0.28, 0.36], [0.76, 0.48, 0.68, -0.18, 0.88, -0.30, -0.36, -0.60, 0.36, 0.44], [0.84, 0.14, 0.64, -0.50, 0.02, -0.34, -0.94, 0.12, 0.40, 0.44],
  [0.92, -0.28, 0.67, -0.36, -0.88, -0.28, -0.38, 0.76, 0.34, 0.38], [1.00, -0.40, 0.82, -0.10, -0.84, -0.12, 0.50, 1.04, 0.20, 0.26], [1.14, ...LEFT], end(1.5)] };
export const CARRY = { ...two, name: 'cp_carry', dur: 1.55, hit: [0.68, 0.88], link: 0.94, dmg: 1.2, post: 1.6, lunge: [0.3, 0.8, 2.1], tell: 0.68, range: 3.2, round: [0.02, 0.62, 1], keys: [[0, ...LEFT],
  [0.22, -0.06, 1.14, -0.46, -0.30, 0.14, -0.94, 0.16, 0.02, 0.10], [0.46, 0.46, 1.30, 0.06, 0.80, 0.26, 0.52, -0.96, -0.06, 0.08], [0.60, 0.54, 1.32, 0.04, 0.90, 0.10, 0.40, -1.02, 0.00, 0.10], [0.70, 0.48, 1.26, -0.32, 0.80, 0.02, -0.60, -0.40, 0.10, 0.12],
  [0.77, 0.10, 1.18, -0.62, -0.10, -0.02, -1.00, 0.22, 0.17, 0.14], [0.84, -0.32, 1.14, -0.40, -0.90, 0.00, -0.44, 0.80, 0.17, 0.13], [0.94, -0.42, 1.08, -0.08, -0.86, 0.04, 0.48, 1.06, 0.12, 0.13], [1.08, ...LEFT], end(1.55)] };
/* the hook: laid out over whatever is before him, and drawn home. `at` to `till`: when it drops on; `r`, `wide`: how far out and to the side it takes hold; then `pull` until */
export const HOOK = { ...two, name: 'cp_hook', noHit: true, dur: 1.75, hit: [0.82, 0.94], pull: 1.12, face: [0.66, 0.84], dmg: 0.6, post: 0.8, lunge: [0.72, 0.86, 0.9], tell: 0.82, range: 3.5, minRange: 0.9, r: 3.25, wide: 0.75, big: true, parry: false, keys: [[0, ...REST],
  [0.34, 0.36, 1.40, 0.08, 0.30, 0.94, 0.16, -0.50, -0.08, 0.04], [0.64, 0.32, 1.62, 0.10, 0.12, 0.96, 0.24, -0.62, -0.18, 0.00], [0.76, 0.14, 1.70, -0.52, 0.02, 0.30, -0.95, 0.08, 0.16, 0.06], [0.84, 0.10, 1.50, -0.66, 0.00, -0.14, -0.99, 0.14, 0.30, 0.16],
  [0.94, 0.12, 1.36, -0.50, 0.00, -0.22, -0.97, 0.04, 0.16, 0.20], [1.12, 0.26, 1.02, -0.02, -0.06, -0.12, -0.99, -0.52, -0.14, 0.26], [1.34, 0.26, 1.02, -0.04, -0.08, 0.10, -0.98, -0.46, -0.08, 0.18], end(1.75)] };
export const BUTT = { ...two, name: 'cp_butt', noHit: true, dur: 1.15, hit: [0.4, 0.54], link: 0.8, dmg: 0.55, post: 1.4, lunge: [0.28, 0.46, 1.1], tell: 0.4, range: 2.4, r: 1.9, wide: 0.6, big: true, sfx: 'swing_light', keys: [[0, 0.26, 1.02, -0.02, -0.06, -0.12, -0.99, -0.52, -0.14, 0.26],
  [0.18, 0.30, 1.34, 0.10, 0.36, 0.72, 0.58, -0.66, -0.08, 0.12], [0.32, 0.28, 1.36, 0.12, 0.34, 0.50, 0.80, -0.70, -0.08, 0.12], [0.42, 0.14, 1.32, -0.42, 0.20, 0.30, 0.93, 0.34, 0.24, 0.14], [0.54, 0.12, 1.30, -0.46, 0.18, 0.30, 0.94, 0.42, 0.26, 0.15], [0.78, 0.22, 1.20, -0.20, 0.20, 0.74, 0.60, 0.00, 0.06, 0.06], end(1.15)] };
export const down = (t) => [[t, 0.10, 1.86, 0.16, 0.00, 0.42, 0.91, -0.02, -0.22, -0.02], [t + 0.1, 0.10, 1.84, -0.24, 0.00, 0.92, -0.38, 0.00, 0.06, 0.05], [t + 0.17, 0.09, 1.20, -0.70, 0.00, -0.12, -0.99, 0.04, 0.38, 0.22], [t + 0.23, ...STUCK]];
export const FALL = { ...two, name: 'cp_fall', dur: 1.4, hit: [1.06, 1.18], dmg: 1.9, post: 2.6, lunge: [0.92, 1.12, 2.3], tell: 1.06, range: 4.2, big: true, heavy: true, parry: false, stop: 0.12, hush: true, sticks: 1.2, keys: [[0, ...REST],
  [0.34, 0.30, 1.30, 0.12, 0.26, 0.60, 0.76, -0.60, -0.02, 0.14], [0.66, 0.12, 1.86, 0.18, 0.02, 0.56, 0.83, -0.10, -0.20, 0.00], ...down(0.94), [1.4, ...STUCK]] };
/* and what it costs him: three pulls at it, his back to the work, and out it comes. `free`: when */
export const WRENCH = { ...two, name: 'cp_wrench', noHit: true, stuck: true, dur: 2.45, hit: NEVER, free: 1.95, keys: [[0, ...STUCK], [0.28, 0.08, 0.66, -0.66, 0, -0.66, -0.75, -0.10, 0.36, 0.40], [0.50, 0.12, 0.86, -0.50, 0.10, -0.80, -0.60, -0.42, -0.10, 0.30], [0.72, ...STUCK], [0.98, 0.02, 0.86, -0.50, -0.10, -0.80, -0.60, 0.46, -0.10, 0.30],
  [1.24, ...STUCK], [1.52, 0.08, 0.60, -0.64, 0, -0.62, -0.78, 0.00, 0.44, 0.46], [1.90, 0.08, 0.86, -0.52, 0, -0.78, -0.62, 0.00, -0.16, 0.34], [2.02, 0.16, 1.22, -0.26, 0.06, 0.10, -0.99, -0.22, -0.26, 0.10], end(2.45)] };
/* the vault: up off the shield (`up`), over, and down (`land`): `high` metres at the top, and as far as `most` along the ground, to where you will be `lead` seconds on */
export const VAULT = { ...two, name: 'cp_vault', noHit: true, armor: true, dur: 1.55, hit: [1.12, 1.2], up: 0.3, land: 1.12, high: 2.3, most: 10.5, short: 1.5, face: [1.03, 1.13], lead: 0.3, r: 1.05, dmg: 2, post: 2.6, tell: 1.1, big: true, heavy: true, parry: false, stop: 0.14, hush: true, sticks: 1.3, voice: 1, keys: [[0, ...REST],
  [0.16, 0.34, 0.96, 0.02, 0.44, 0.10, 0.88, -0.60, 0.30, 0.44], [0.32, 0.30, 1.30, 0.10, 0.30, 0.36, 0.88, -0.50, 0.00, 0.02], [0.58, 0.12, 1.88, 0.16, 0.00, 0.50, 0.86, 0.00, -0.26, -0.02], ...down(0.96), [1.55, ...STUCK]] };
export const WHIRL = { ...two, name: 'cp_whirl', noHit: true, armor: true, dur: 2.1, hit: [0.98, 1.06], round: [0.7, 1.5, 2], face: [0.72, 0.86], dmg: 1.35, post: 0, tell: 0.98, range: 3.2, r: 3.1, big: true, heavy: true, unblockable: true, parry: false, stop: 0.14, voice: 0.9, guard: { name: 'cp_whirl', dmg: 0.7, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 }, reel: 1, keys: [[0, ...REST],
  [0.42, 0.48, 1.14, 0.30, 0.74, 0.08, 0.66, -1.18, 0.02, 0.20], [0.70, 0.48, 1.12, 0.32, 0.74, 0.06, 0.68, -1.24, 0.04, 0.26], [0.86, 0.50, 1.14, -0.34, 0.76, 0.00, -0.65, -0.44, 0.06, 0.14], [1.00, 0.36, 1.14, -0.58, 0.40, 0.00, -0.92, -0.08, 0.02, 0.12], [1.36, 0.34, 1.12, -0.58, 0.36, 0.02, -0.93, 0.00, 0.02, 0.13],
  [1.50, -0.20, 1.06, -0.48, -0.74, -0.04, -0.66, 0.66, 0.12, 0.15], [1.62, ...LEFT], end(2.1)] };
/* the axe comes to him: the shield and the hand axe go, and one of the ring throws him the other over their heads. `at`: they go; `from` to `caught`: it is in the air */
export const TAKES = { name: 'cp_takes', noHit: true, armor: true, hit: NEVER, dur: 1.9, at: 0.34, from: 0.62, caught: 1.2, voice: 1, keys: [[0, 0.30, 1.00, -0.24, 0, 0.5, -0.86, 0, 0, 0], [0.24, 0.10, 1.20, -0.40, -0.70, 0.40, -0.50, 0.60, 0.05, 0.05], [0.42, 0.62, 1.20, -0.10, 0.80, 0.10, -0.50, -0.50, 0, 0.02], [0.80, 0.42, 1.66, -0.10, 0, 0.98, -0.18, -0.30, -0.08, 0], [1.16, 0.40, 1.78, -0.08, 0, 1, 0.05, -0.30, -0.12, 0], [1.30, 0.42, 1.50, -0.10, 0.10, 0.92, 0.30, -0.42, -0.02, 0.12], [1.52, ...REST], end(1.9)] };
export const AXE = { REAP, CARRY, HOOK, BUTT, FALL, WRENCH, VAULT, WHIRL, TAKES };

const PULL = 1.35, REEL = 0.85, THROW = { fling: 5, up: 3, lie: 0.5, rise: 1 };
const before = (f, o, d) => { const x = o.pos.x - f.pos.x, z = o.pos.z - f.pos.z, al = x * f.fx + z * f.fz, ac = Math.abs(z * f.fx - x * f.fz); return !o.dead && o.zone === f.zone && al > 0.2 && al < d.r + o.radius && ac < d.wide + o.radius && Math.abs(o.pos.y - f.pos.y) < 1.6; };
/* whether somebody has a guard up toward him */
const guarded = (f, o) => o.block && !o.iframe && o.fx * f.fx + o.fz * f.fz < -0.15;
const DRAG = { name: 'cp_hook', dmg: 0.2, post: 0, big: true, unblockable: true, parry: false, stop: 0.08, shove: 0.1 }, NICK = { ...HOOK, shove: 0.1 };
function hook(f, a, m) {
  a.hold = null; if (a.t > 0.74) f.turn = 0.8;
  if (!a.o && !a.done && a.t >= HOOK.hit[0] && a.t <= HOOK.hit[1]) for (const o of targets(f)) {
    if (!before(f, o, HOOK)) continue; const g = guarded(f, o), how = strike(f, o, g ? DRAG : NICK, a, _v.set(o.pos.x, o.pos.y + 1.3, o.pos.z).clone()); if (how !== 'hit') { if (how !== 'dodge') a.done = true; continue; }
    a.done = true; a.o = o; if (o.dead) return; say(g ? 'mw_catch' : 'hit_flesh', o.pos, 1); if (o.mode !== 'stagger') o.onStagger(g ? REEL + 0.3 : REEL); if (g) o.anim?.flinch?.(-f.fx, -f.fz, 1.8); break;
  }
  /* it comes home, and you with it */
  const o = a.o; if (o && !o.dead && !o.down && a.t < HOOK.pull && f.dist(o) > PULL) { const v = 7.2; o.vel.x = -f.fx * v; o.vel.z = -f.fz * v; } else if (o && !a.fed && a.t >= HOOK.pull) { a.fed = true; if (!o.dead && !o.down && f.dist(o) < BUTT.range + 0.5) { m.seq.length = 0; if (!m.chain) m.next = BUTT; } }
}
function butt(f, a) { a.hold = null; if (a.t < a.def.hit[0] || a.t > a.def.hit[1]) return; for (const o of targets(f)) if (!a.hit.has(o) && before(f, o, BUTT)) { const how = strike(f, o, a.def, a, _v.set(o.pos.x, o.pos.y + 1.2, o.pos.z).clone()); if (how !== 'dodge') a.hit.add(o); } }
function whirl(f, a) { a.hold = null; if (a.did || a.t < WHIRL.hit[0]) return; a.did = true; G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, WHIRL.r, 0xdfe6ee, 0.35); clearBlow(f, a, f.pos.x, f.pos.z, WHIRL.r, WHIRL, { fling: 7, up: 4.5, lie: 0.7, rise: 1.1 }); }
const chips = (f, n) => { if (!G.fx) return; const x = f.pos.x + f.fx * 1.75, z = f.pos.z + f.fz * 1.75; G.fx.dust(_v.set(x, f.pos.y, z), 5); if (G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 0.6 + Math.random() * 2.4; G.fx.soft.emit(x, f.pos.y + 0.1, z, Math.cos(a) * v, 1.2 + Math.random() * 2.8, Math.sin(a) * v, 0.7 + Math.random() * 0.5, 0.05 + Math.random() * 0.09, 0.8, 0.92, 1, 0.8, 7, 0.6, 0.1); } };
function lands(f, a) { a.sunk = true; say('mw_stick', f.pos, 1); chips(f, 34); const d = f.dist(G.player); if (d < 18) G.cam?.shake(0.4 * (1 - d / 18)); }
function vault(f, a, dt, tg) {
  const d = VAULT; a.hold = null; f.turn = a.t < d.up ? 9 : 0; f.vel.x = f.vel.z = 0; if (a.t < d.up) return;
  if (a.sp === undefined) { let x = f.fx, z = f.fz, L = 4; if (tg && !tg.dead) { x = tg.pos.x + tg.vel.x * d.lead - f.pos.x; z = tg.pos.z + tg.vel.z * d.lead - f.pos.z; const l = Math.hypot(x, z) || 1; x /= l; z /= l; L = clamp(l - d.short, 1.5, d.most); } a.lx = x; a.lz = z; a.sp = L / (d.land - d.up); f.yaw = Math.atan2(-x, -z); say('swing_heavy', f.pos, 1); }
  if (a.t < d.land) { f.vel.x = a.lx * a.sp; f.vel.z = a.lz * a.sp; const u = (a.t - d.up) / (d.land - d.up); f.aloft = 4 * d.high * u * (1 - u) + 0.45 * (1 - u); return; }
  f.aloft = 0; if (a.did) return; a.did = true; clearBlow(f, a, f.pos.x + f.fx * 1.6, f.pos.z + f.fz * 1.6, d.r, d, THROW, f.pos.x, f.pos.z);
}
/* each frame of a blow of his. `m`: his mind (mark-wild-ring.js), whose `next` is a blow that must follow */
export function acting(f, a, dt, tg, m) {
  const d = a.def; if (d.name === 'cp_hook') hook(f, a, m); else if (d.name === 'cp_butt') butt(f, a); else if (d === WHIRL) whirl(f, a); else if (d === VAULT) vault(f, a, dt, tg);
  else if (d === WRENCH) { f.turn = 0; if (!a.let && a.t >= WRENCH.free) { a.let = true; chips(f, 20); say('mw_wrench', f.pos, 1); } else if ((a.tugs || 0) < 2 && a.t > [0.36, 0.86][a.tugs || 0]) { a.tugs = (a.tugs || 0) + 1; say('mw_tug', f.pos, 0.9); } }
  if (d.sticks && !a.sunk && a.t >= d.sticks) { lands(f, a); if (!a.took) m.next = WRENCH; /* got nobody: rolled through, guarded or stepped out of, it is in the ice */ }
}
/* the whole of him goes round: how far, as it is drawn now. Broken off in the middle, it comes home by the shorter way */
export function turned(f, dt) { const a = f.act, r = a && a.def.round, m = f.cp; if (r && a.t < r[1]) m.about = TAU * r[2] * smooth(r[0], r[1], a.t); else if (m.about) { m.about -= TAU * Math.round(m.about / TAU); m.about = damp(m.about, 0, 14, dt); if (Math.abs(m.about) < 0.01) m.about = 0; } return m.about || 0; }
/* a blow that is not tried by its blade (`noHit`) still goes edge first: for the drawing alone it is one that is swung, in the window `face` (actors/facefirst.js) */
export function edged(a) { if (!a || !a.def.face) return a; if (!a.drawn) a.drawn = Object.create(a, { def: { value: { ...a.def, noHit: false, hit: a.def.face } } }); return a.drawn; }
