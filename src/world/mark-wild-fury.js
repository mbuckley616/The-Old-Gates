/* global THREE */
/* The captain of the ring once he has the great axe (Session 4107; the Mark, piece 14; mark-wild-axe.js has the axe's own blows, mark-wild-ring.js the ring and the man). Michael, 29 Dec 2026: "He actually
   feels less threatening after getting the two handed axe. He should be charging more aggressively and doing more consecutive chain attacks, like 3-5 in a row." He was: he struck once or twice, stood,
   circled, and stood. Now he HUNTS, and what he swings he does not put down.
   THE HUNT. He never waits off. Out of reach he comes at a dead run with the axe laid back over his shoulder, and the run ends in the blow (`CHARGE`). Between one chain and the next is a breath or two
   (`FURY.wait`), shorter than he takes with the hand axe, and through it he is still walking you down. Whoever only backs away has the shields behind them in two seconds.
   THE CHAINS are three swings, or four, and five once he is under a third of his health and the ring is roaring. The weight of the axe takes him from each into the next: a swing begins as the last one left him,
   his feet go toward you all the while, and to where you are going. Four things begin them, and each begins some of three and some of four, so the first swing says how it is to be met and not how many follow:
     from the low sweep     back, and down      or round he goes, back, and down        or back, across, round, and then off a shield (five)
     from the high slant    back, and down      or back, across, and round
     from the charge        back, and down      or the butt of the haft, across, round   or the butt, across, back, and down (five)
     from the hook, for one behind a shield     the butt, across, round
   EACH IS ANSWERED BY ITSELF: the low one is jumped; what comes straight down is stepped aside from, no guard holds it; the rest are rolled, guarded, or turned, and one turned (a parry) ends the chain.
   No two land within half a second. The first swing never comes from behind you unannounced: he shouts, and waits on it (`FURY.shout`).
   WHAT IT PAYS. A blow stolen in the middle does not stop him, and nor does having slipped the first two. The opening is at the END: the axe is in the ice, or he has swung himself out and hangs on the haft,
   and the longer the chain the longer it lasts (`FURY.spent`); what is landed by hand then does more. If the last blow got you there is no opening. Whoever takes one swing and stays is struck harder by the next (`FURY.more`).
   Another captain may have `Chain` (`next`, `stride`, `more`) with moves of his own: it asks nothing of the axe. First guesses, every number */
import { G, say } from '../game/ctx.js';
import { AXE, LEFT, REST, STUCK, down, end } from './mark-wild-axe.js';
import { clamp, dampAngle, rng } from '../core/util.js';

/* `wait`: seconds between chains. `run`: metres a second at the charge (you walk at 4.9 and sprint at 7.3). `cut`: one who goes faster than `fast` round the ring he now and then (`again`: seconds) runs to meet, straight across it to where they will be, and not after. `far`: beyond this he charges. `third`: from this part of his health there are fives, `long`: how often four, and five,
   before that and after. `more`: what a swing does to one who has taken none of this chain, one, two. `spent`: how fast he gets over a chain of three, four, five */
export const FURY = { wait: [0.12, 0.42], run: 8.8, far: 2.8, go: 3.1, most: 2.4, third: 0.34, long: [[0.5, 0], [0.34, 0.46]], more: [1, 1.2, 1.4], spent: { 3: 1.12, 4: 0.9, 5: 0.74 }, soft: 1.4, shout: 0.5, quit: 9, step: 0.12, length: 1.05 /* of air he keeps for the axe */, press: 1.9, hook: 0.55, cut: { fast: 5.6, again: 11, late: 0.5 } };

const RIGHT = [0.48, 0.98, -0.08, 0.84, 0.04, 0.46, -0.96, 0.10, 0.15];   /* where a blow from the left leaves the axe */
const HAFT = [0.22, 1.20, -0.20, 0.20, 0.74, 0.60, 0.00, 0.06, 0.06];   /* and where the butt does */
const L = { two: true, grip: -0.22, sfx: 'swing_heavy', stop: 0.08, armor: true, slip: true, post: 1.3 };
const LOW = { ...AXE.REAP, ...L, dmg: 0.95, big: false, link: 1.0, lunge: [0.34, 0.94, 3.2] };
const SLANT = { ...L, name: 'cp_slant', dur: 1.6, hit: [0.8, 0.98], link: 1.04, dmg: 0.95, lunge: [0.34, 0.94, 3.2], tell: 0.8, range: 3.2, keys: [[0, ...REST],
  [0.36, 0.44, 1.52, 0.16, 0.40, 0.62, 0.68, -0.90, -0.06, 0.06], [0.70, 0.46, 1.66, 0.20, 0.36, 0.62, 0.70, -1.06, -0.12, 0.06], [0.80, 0.40, 1.52, -0.30, 0.30, 0.56, -0.77, -0.40, 0.10, 0.10], [0.88, 0.08, 1.18, -0.60, -0.30, -0.16, -0.94, 0.22, 0.24, 0.14],
  [0.95, -0.28, 0.98, -0.38, -0.86, -0.20, -0.46, 0.74, 0.24, 0.16], [1.04, ...LEFT], end(1.6)] };
/* the charge: `held`, where the run is; from there the swing is told as long as any other is */
const CHARGE = { ...L, name: 'cp_charge', dur: 1.75, held: 0.36, hit: [0.8, 0.98], link: 1.04, dmg: 1.15, post: 1.8, lunge: [0.12, 0.94, 6.6], tell: 0.8, range: 30, voice: 1, keys: [[0, ...REST],
  [0.26, 0.40, 1.34, 0.12, 0.52, 0.34, 0.78, -0.70, 0.22, 0.10], [0.40, 0.40, 1.34, 0.12, 0.52, 0.34, 0.78, -0.70, 0.22, 0.10], [0.70, 0.50, 1.32, 0.22, 0.78, 0.16, 0.60, -1.16, 0.02, 0.12], [0.80, 0.52, 1.28, -0.26, 0.84, 0.04, -0.54, -0.50, 0.14, 0.14],
  [0.87, 0.10, 1.18, -0.62, -0.06, -0.04, -1.00, 0.20, 0.22, 0.16], [0.95, -0.34, 1.12, -0.40, -0.90, -0.02, -0.42, 0.82, 0.20, 0.14], [1.04, ...LEFT], end(1.75)] };
const BACK = { ...L, name: 'cp_backswing', dur: 1.4, hit: [0.6, 0.78], link: 0.84, dmg: 0.85, lunge: [0.08, 0.72, 4.2], tell: 0.6, range: 3.2, keys: [[0, ...LEFT],
  [0.24, -0.46, 1.12, 0.10, -0.78, 0.14, 0.61, 1.14, 0.02, 0.12], [0.49, -0.48, 1.18, 0.16, -0.74, 0.16, 0.65, 1.24, -0.02, 0.13], [0.60, -0.42, 1.18, -0.30, -0.84, 0.02, -0.54, 0.50, 0.10, 0.14], [0.67, 0.02, 1.14, -0.62, 0.06, -0.04, -1.00, -0.12, 0.18, 0.15],
  [0.75, 0.42, 1.08, -0.38, 0.90, 0.00, -0.43, -0.74, 0.18, 0.14], [0.84, ...RIGHT], [1.0, ...RIGHT], end(1.4)] };
const ACROSS = (from) => ({ ...L, name: 'cp_across', dur: 1.4, hit: [0.6, 0.78], link: 0.84, dmg: 0.85, lunge: [0.08, 0.72, 4.2], tell: 0.6, range: 3.2, keys: [[0, ...from],
  [0.24, 0.48, 1.12, 0.14, 0.78, 0.14, 0.61, -1.06, 0.02, 0.12], [0.49, 0.50, 1.18, 0.20, 0.76, 0.14, 0.63, -1.18, -0.02, 0.13], [0.60, 0.50, 1.18, -0.28, 0.84, 0.02, -0.54, -0.46, 0.10, 0.14], [0.67, 0.10, 1.14, -0.62, -0.06, -0.04, -1.00, 0.18, 0.18, 0.15],
  [0.75, -0.34, 1.08, -0.38, -0.90, 0.00, -0.43, 0.80, 0.18, 0.14], [0.84, ...LEFT], [1.0, ...LEFT], end(1.4)] });
const ROUND = { ...AXE.CARRY, ...L, dmg: 1, post: 1.6, lunge: [0.1, 0.8, 2.9] };
/* the round that is the last: it has him with it, and he does not catch it */
const OUT = { ...ROUND, name: 'cp_out', slip: false, dmg: 1.25, post: 2.2, big: true, link: undefined, dur: 1.2, outs: 1.06, keys: [...AXE.CARRY.keys.slice(0, -1), [1.2, ...LEFT]] };
const JAB = { ...AXE.BUTT, ...L, name: 'cp_butt', dur: 1.2, hit: [0.54, 0.68], link: 0.86, dmg: 0.5, post: 1.2, lunge: [0.14, 0.62, 2.0], tell: 0.54, sfx: 'swing_light', keys: [[0, ...LEFT], [0.16, 0.00, 1.24, 0.10, -0.20, 0.50, 0.84, 0.30, 0.00, 0.12], ...AXE.BUTT.keys.slice(2, 6).map((k) => [k[0] + 0.14, ...k.slice(1)]), [0.86, ...HAFT], end(1.2)] };
const HOOK = { ...AXE.HOOK, armor: true, slip: true, link: 1.2 };
const JAB_IN = { ...AXE.BUTT, armor: true, slip: true };
/* down: `heavy`, so it hangs overhead longer than it looks to (Foe.begin): whoever rolls on the beat of the others has rolled too soon */
const DOWN = (from, lift) => ({ ...L, name: 'cp_fall', slip: false, dur: 1.36, hit: [1.0, 1.12], dmg: 1.6, post: 2.6, lunge: [0.84, 1.06, 2.6], tell: 1, range: 4.2, big: true, heavy: true, parry: false, stop: 0.12, hush: true, sticks: 1.14, keys: [[0, ...from], [0.32, ...lift], [0.62, 0.12, 1.86, 0.18, 0.02, 0.56, 0.83, -0.10, -0.20, 0.00], ...down(0.88), [1.36, ...STUCK]] });
const DOWN_R = DOWN(RIGHT, [0.34, 1.46, 0.10, 0.44, 0.62, 0.65, -0.62, -0.04, 0.08]), DOWN_L = DOWN(LEFT, [-0.20, 1.46, 0.10, -0.44, 0.62, 0.65, 0.56, -0.04, 0.08]);
/* what a round costs him: hung on the haft, his breath gone */
const HUNG = [-0.06, 0.80, -0.50, -0.28, -0.82, -0.50, 0.34, 0.54, 0.24];
export const SPENT = { two: true, grip: -0.22, name: 'cp_spent', noHit: true, stuck: true, dur: 2.5, hit: [99, 99], free: 1.95, keys: [[0, ...LEFT], [0.3, ...HUNG], [0.62, -0.06, 0.86, -0.48, -0.28, -0.82, -0.50, 0.30, 0.42, 0.18], [0.96, ...HUNG], [1.28, -0.06, 0.86, -0.48, -0.28, -0.82, -0.50, 0.30, 0.42, 0.18], [1.6, ...HUNG], [1.95, ...HUNG], end(2.5)] };
const AC_R = ACROSS(RIGHT), AC_H = ACROSS(HAFT);
export const SWINGS = { LOW, SLANT, CHARGE, BACK, AC_R, AC_H, ROUND, OUT, JAB, HOOK, JAB_IN, DOWN_R, DOWN_L, SPENT };
/* by what begins them, and how many. LEAP: he runs to the ring for it (mark-wild-ring.js, `m.man`) */
const LEAP = AXE.VAULT;
export const CHAINS = {
  low: { 3: [LOW, BACK, DOWN_R], 4: [LOW, ROUND, BACK, DOWN_R], 5: [LOW, BACK, AC_R, ROUND, LEAP] },
  slant: { 3: [SLANT, BACK, DOWN_R], 4: [SLANT, BACK, AC_R, OUT] },
  charge: { 3: [CHARGE, BACK, DOWN_R], 4: [CHARGE, JAB, AC_H, OUT], 5: [CHARGE, JAB, AC_H, BACK, DOWN_R] },
  hook: { 4: [HOOK, JAB_IN, AC_H, OUT] },
};

/* ---- a chain, whoever swings it ---- */
export class Chain {
  constructor(k, list) { this.k = k; this.list = list; this.i = 0; this.on = new Map(); }
  get n() { return this.list.length; }
  /* what the swing in hand is worth to one who took those before it */
  more(tgt, T) { return T[Math.min(T.length - 1, this.on.get(tgt) || 0)]; }
  /* the step of a swing, measured as it begins, and to where its mark will be */
  stride(f, a, tg, step) {
    const L = a.def.lunge; if (a.strode || !L || !tg || a.t < L[0]) return; a.strode = true;
    const t = (L[1] - a.t) / (a.rate || 1), d = f.dist(tg), left = (L[1] - a.t) / (L[1] - L[0]) /* of its stretch, what is still to come */, away = Math.max(0, ((tg.pos.x - f.pos.x) * tg.vel.x + (tg.pos.z - f.pos.z) * tg.vel.z) / (d || 1)), most = L[2] * f.scale * left;
    a.lungeK = clamp((d + away * t * 0.8 - tg.radius - f.radius - FURY.length) / most, step / most, 1);
  }
  /* the next swing, if it is time and there is one: null, or the move */
  next(a) { const nx = this.list[this.i + 1]; if (!nx || a.def !== this.list[this.i] || a.t < a.def.link) return null; if (a.took) for (const q of a.took) this.on.set(q, (this.on.get(q) || 0) + 1); this.i++; return nx; }
}
G.on('hit', (att, tgt, dmg, def) => { if (att && att.cp && att.cp.chain && att.act && (att.act.def === def || def.name === att.act.def.name)) (att.act.took || (att.act.took = [])).push(tgt); });

/* what any of them may have written on the man as he is made (`attach`) */
export function wield(f) {
  const was = f.dmgMod; f.dmgMod = (tgt, def, a) => { const k = was ? was(tgt, def, a) : 1, c = f.cp.chain; return c ? Math.min(k, 1.5) * c.more(tgt, FURY.more) : k; };
}
const begin = (f, m, k, list, tg, d) => { if (!f.token()) return false; m.chain = new Chain(k, list); m.tag = k + list.length; m.first = k; f.begin(list[0], tg, d); if (list[0].voice) say('bellow', f.pos, list[0].voice); return true; };
/* he is behind you as he would begin: he shouts, once, and gives you the time to turn */
const behind = (f, tg, d) => (tg.fx * (f.pos.x - tg.pos.x) + tg.fz * (f.pos.z - tg.pos.z)) / (d || 1) < -0.25;

/* where one who runs round the ring will be in `t` seconds: on round it, at the pace they have now */
function round(g, tg, t) { const x = tg.pos.x - g.x, z = tg.pos.z - g.z, w = (x * tg.vel.z - z * tg.vel.x) / Math.max(4, x * x + z * z) * t, c = Math.cos(w), s = Math.sin(w); return [g.x + x * c - z * s, g.z + x * s + z * c]; }
/* and in how many he can be there to meet them */
function meets(g, f, tg) { for (let t = 0.1; t < 2.4; t += 0.05) { const [x, z] = round(g, tg, t); if (Math.hypot(x - f.pos.x, z - f.pos.z) - f.radius - FURY.length <= FURY.run * t) return t; } return 0; }
const face = (f, [x, z], dt) => { f.turn = 0; f.yaw = dampAngle(f.yaw, Math.atan2(-(x - f.pos.x), -(z - f.pos.z)), 9, dt); };

/* each frame of a blow of his with the axe, after the blow has done what it does (`acting`, mark-wild-axe.js). `leap(m)`: a man of the ring to spring from, or null. `g`: the ring, for its middle */
export function swinging(f, a, dt, tg, m, leap, g) {
  const c = m.chain, d = a.def; if (!c) return;
  if (d === AXE.WRENCH || d === SPENT) return;
  if (d === CHARGE && !a.gone) {
    /* the run: held there, his feet going, till he is near enough for the blow to end on you */
    const gap = tg ? f.dist(tg) - tg.radius - f.radius : 0, L = d.lunge; a.lungeK = FURY.run * (L[1] - L[0]) / (L[2] * f.scale);
    if (a.cuts === undefined) { a.cuts = !!(g && tg && Math.hypot(tg.vel.x, tg.vel.z) > FURY.cut.fast && G.t - (m.cutT ?? -99) > FURY.cut.again); if (a.cuts) m.cutT = G.t; }
    const at = a.cuts && Math.hypot(tg.vel.x, tg.vel.z) > FURY.cut.fast ? meets(g, f, tg) : 0; if (at) face(f, round(g, tg, at), dt); else a.cuts = false;   /* they have stopped, or turned: he comes straight, as he always does */
    if (a.t < d.held) return;
    a.ran = (a.ran || 0) + dt; const off = tg ? Math.max(0, ((tg.pos.x - f.pos.x) * tg.vel.x + (tg.pos.z - f.pos.z) * tg.vel.z) / (f.dist(tg) || 1)) : 0;   /* and nearer yet, the faster you are going */
    if ((at ? at > FURY.cut.late : gap > Math.max(0.8, FURY.go - off * 0.3)) && a.ran < FURY.most) { a.rate = 1e-4; return; }
    a.gone = true; a.rate = f.rate;
  }
  if (d === CHARGE && a.cuts && a.t < d.hit[0] - 0.1) {   /* and the swing goes to the same place */
    const q = round(g, tg, (d.hit[0] - a.t) / (a.rate || 1)); face(f, q, dt); if (!a.strode) { a.strode = true; const L = d.lunge, most = L[2] * f.scale * (d.hit[0] - a.t) / (L[1] - L[0]); a.lungeK = clamp((Math.hypot(q[0] - f.pos.x, q[1] - f.pos.z) - f.radius - tg.radius - FURY.length) / most, 0.02, 1); }
  }
  c.stride(f, a, tg, FURY.step);
  if (d.outs && !a.out && a.t >= d.outs) { a.out = true; if (!a.took) m.next = SPENT; }
  if (!tg || tg.dead || tg.down || f.dist(tg) > FURY.quit) return;
  const nx = c.next(a); if (!nx) return;
  if (nx === LEAP) { const o = leap(m); f.release(); if (o) { f.act = null; m.man = o; m.runs = 0; return; } const T = c.list.slice(); T[c.i] = DOWN_L; c.list = T; f.token(); f.begin(DOWN_L, tg, f.dist(tg)); return; }
  f.begin(nx, tg, f.dist(tg));
}
/* `next` of his mind is about to begin: how long he is at it goes by how long the chain was */
export function costs(f, a, m) { const c = m.chain; if (c && (a.def === AXE.WRENCH || a.def === SPENT)) a.rate = f.rate * FURY.spent[c.n]; }

/* his mind with the axe, when no blow is in hand. True: he has been moved, and nobody else is to move him */
export function hunting(f, m, dt, tg, d, o) {
  const R = (w) => rng('fury:' + f.id + ':' + w + ':' + (m.n++)), reach = d - tg.radius, third = f.hp < f.hpMax * FURY.third ? 1 : 0;
  m.chain = null; if (m.rest === undefined) m.rest = R('wait').range(...FURY.wait);
  if (tg.down) { m.rest = Math.max(m.rest, 0.3); }
  const close = () => {   /* he walks you down: at a run while you are off, a step at a time when he is on you, and always at your face */
    const gap = reach - f.radius, sp = gap > 1.6 ? Math.min(FURY.run, 3 + gap * 1.6) : gap > 1 ? FURY.press : 0; f.steer(tg.pos.x, tg.pos.z, sp, dt); f.gaze = null; return true;
  };
  if (tg.down) return close();
  if (o.hurried || o.drinks) m.rest = 0;   /* struck and struck again, or a flask at your mouth: he waits for neither */
  m.rest -= dt; if (m.rest > 0) return close();
  if (behind(f, tg, d)) { if (m.warned === undefined) { m.warned = FURY.shout; say('bellow', f.pos, 1); } m.warned -= dt; if (m.warned > 0) return close(); }
  if (o.whirl()) { m.rest = m.warned = undefined; return false; }
  /* how many, and then what begins them: a five is begun by the low sweep or by the charge */
  const r = R('long')(), [four, five] = FURY.long[third], n = r < five ? 5 : r < five + four ? 4 : 3; let k;
  if (reach > FURY.far || (o.drinks && reach > 1.6)) k = 'charge'; else if (n < 5 && tg.block && m.first !== 'hook' && R('hook')() < FURY.hook) k = 'hook';
  else { const q = ['low', 'slant', 'low', 'charge'].filter((s) => CHAINS[s][n] && s + n !== m.tag && (n === 5 || s !== m.first) && (s !== 'charge' || reach > 1.9)); k = q.length ? R('first').pick(q) : 'charge'; }
  const T = CHAINS[k]; if (!begin(f, m, k, T[n] || T[4], tg, d)) return close(); m.rest = m.warned = undefined; return false;
}
