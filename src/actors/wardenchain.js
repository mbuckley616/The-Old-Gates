/* global THREE */
// The Warden's chains (Session 3807). Michael, 27 Dec 2026: "You can still do a lot of damage by just aimlessly walking at
// him and attacking. He needs some multi-attacks where he chains 2-3 swings together that can really punish."
//
// Three chains, told apart by how the club is taken back for the first swing, and by their beat. A breath and the drag of the
// club over stone (`boss_breath`) is heard as any of them begins, and before nothing else he does.
//   the mill    the club back at his RIGHT, level: three wide level swings, right, left, right, on an even beat of 0.8 s
//   the log     the club dropped low at his LEFT: one rising swing that carries it up over his head, where it is HELD, and
//               then comes straight down. The second lands 1.4 s after the first, not 0.8: whoever rolls on the mill's beat
//               has rolled too soon
//   the march   the club up over his right shoulder: two slanting blows, each with a stride after you, and then the whole
//               length of him behind the point. To walk backwards from it is to be reached by it: go round, or through
// Every swing is a blow of its own (`strike`): it is rolled, guarded or turned by itself, and none is told in under 0.42 s.
// Turned (a parry), the chain is over. A swing that lands does not throw you, so whoever is struck can still roll or guard
// the next (you are back in your own hands 0.2 s after a blow, and the next is 0.7 s off or more); but whoever took one and
// stayed is struck harder by the next (`WC.more`; the log's own `more`), and the last of a chain throws as his single blows do.
// So a swing slipped past the first costs little, and a whole one taken costs 40 to 58 in a hundred of a health bar at the
// vale's level, 60 to 87 to one who swings back into it, and never all of a full one.
// THE OPENING: the last swing, if it got nobody, leaves him bent over his club until `rest` (about two seconds), and it is worth
// what a parry is: your next quick blow is the answer (the riposte: three blows' harm, for no breath), and he is not shaken out
// of it by that, so what breath you have goes in after it, each blow by hand worth 1.35 (`WC.soft`). The answer is what
// makes it worth waiting for to one who rolls: three rolls spend all of a player's breath, and without it the opening came
// when there was nothing left to strike with (measured: 112 seconds to beat him by rolling alone, where it had been 47).
// WHEN: he is asked as he chooses a blow (`pickMove`, actors/foes.js). With his mark close, or having struck him by hand a
// moment ago, it is a chain by a seeded roll (`WC.share`: the first half of the fight, and the second; `WC.pressed`: hurried by
// three blows nobody earned, actors/clearing.js, it nearly always is); otherwise a single blow as it always was. Never the same
// chain twice running. One who shoots is given single blows, as before, until they have stood at arm's length and put three
// shots into him: then it is the march, since they back off to shoot, and their opening has no answer in it. (With chains for any shot loosed close in, a bow beat
// him a fifth sooner than it had: he stands still for a chain, and an archer needs no opening.)
// It is the Warden's alone, by his kind: the captain who has his row of numbers in the first act (world/act-gate.js) fights
// as he did. Co-op rules: rolls by his id and his count of blows, the mark is the one `targetOf` gave, all on the game's clock.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { rng, clamp } from '../core/util.js';
import { pressed } from './clearing.js';

const SWING = { sfx: 'swing_heavy', stop: 0.1, two: true, armor: true, post: 2.0 };
const LINK = { ...SWING, slip: true };   /* `slip`: missing with this one does not leave him open (actors/clearing.js): the chain goes on */
const LAST = { ...SWING, big: true, post: 3.0, stop: 0.14, fell: 1.2, gapK: 0.4, last: true };
/* keys as in game/moves.js: when, the hand, the way the club points, twist, lean, crouch. Each swing of a chain begins as the
   one before it is left at its `link`, so the club never stops on its way back. `rest`: how the last one leaves him */
const GUARD = [0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], at = (t, q) => [t, ...q];
const L_BACK = [-0.40, 1.02, -0.08, -0.86, 0.00, 0.50, 1.04, 0.14, 0.12], R_BACK = [0.54, 1.04, -0.04, 0.84, 0.00, 0.54, -0.92, 0.12, 0.12];
const OVER = [0.34, 1.72, -0.02, 0.42, 0.86, 0.30, -0.50, -0.08, 0.02], L_LOW = [-0.34, 0.90, -0.14, -0.80, -0.42, 0.10, 0.86, 0.20, 0.14], R_LOW = [0.46, 0.92, -0.08, 0.76, -0.36, 0.20, -0.80, 0.20, 0.14];

const MILL = [
  { ...LINK, name: 'wc_mill1', dmg: 0.75, dur: 1.75, hit: [0.84, 1.03], link: 1.12, tell: 0.84, lunge: [0.62, 0.92, 2.0], range: 5.2, keys: [at(0, GUARD),
    [0.34, 0.46, 1.20, 0.26, 0.66, 0.30, 0.69, -0.85, -0.02, 0.10], [0.76, 0.50, 1.16, 0.32, 0.66, 0.10, 0.75, -1.08, -0.02, 0.15],
    [0.86, 0.52, 1.06, -0.26, 0.84, -0.10, -0.55, -0.42, 0.12, 0.16], [0.93, 0.12, 0.98, -0.58, -0.06, -0.24, -0.97, 0.20, 0.22, 0.17],
    [1.00, -0.32, 0.98, -0.38, -0.90, -0.16, -0.42, 0.80, 0.22, 0.15], at(1.12, L_BACK), at(1.35, L_BACK), at(1.75, GUARD)] },
  { ...LINK, name: 'wc_mill2', dmg: 0.75, dur: 1.4, hit: [0.52, 0.71], link: 0.80, tell: 0.52, lunge: [0.32, 0.60, 1.7], range: 5.2, keys: [at(0, L_BACK),
    [0.30, -0.44, 1.14, 0.18, -0.70, 0.16, 0.70, 1.16, 0.02, 0.14], [0.44, -0.46, 1.14, 0.22, -0.66, 0.16, 0.74, 1.20, 0.02, 0.15],
    [0.54, -0.40, 1.04, -0.34, -0.86, -0.10, -0.50, 0.50, 0.12, 0.15], [0.61, 0.04, 0.98, -0.60, 0.06, -0.24, -0.97, -0.10, 0.20, 0.17],
    [0.68, 0.46, 0.98, -0.38, 0.90, -0.16, -0.42, -0.66, 0.20, 0.15], at(0.80, R_BACK), at(1.0, R_BACK), at(1.4, GUARD)] },
  { ...LAST, name: 'wc_mill3', dmg: 1.0, dur: 3.2, hit: [0.55, 0.75], rest: 2.7, tell: 0.55, lunge: [0.34, 0.62, 1.9], range: 5.2, keys: [at(0, R_BACK),
    [0.34, 0.50, 1.26, 0.34, 0.50, 0.40, 0.76, -1.20, -0.06, 0.12], [0.47, 0.50, 1.26, 0.36, 0.48, 0.40, 0.78, -1.26, -0.06, 0.13],
    [0.57, 0.52, 1.10, -0.28, 0.84, -0.02, -0.54, -0.45, 0.16, 0.18], [0.64, 0.10, 0.96, -0.62, -0.08, -0.30, -0.95, 0.30, 0.30, 0.22],
    [0.72, -0.38, 0.88, -0.38, -0.88, -0.30, -0.34, 0.95, 0.34, 0.24], [0.84, -0.42, 0.84, -0.12, -0.84, -0.46, 0.20, 1.15, 0.34, 0.26],
    [1.10, -0.34, 0.80, -0.26, -0.62, -0.72, -0.24, 0.80, 0.62, 0.40], [2.70, -0.32, 0.78, -0.28, -0.58, -0.74, -0.28, 0.70, 0.60, 0.38], at(3.2, GUARD)] },
];
const LOG = [
  { ...LINK, name: 'wc_log1', dmg: 1.0, dur: 1.7, hit: [0.84, 1.02], link: 1.16, tell: 0.84, lunge: [0.62, 0.90, 2.0], range: 5.2, keys: [at(0, GUARD),
    [0.36, -0.34, 0.92, -0.10, -0.72, -0.50, 0.34, 0.92, 0.20, 0.16], [0.76, -0.38, 0.90, 0.06, -0.66, -0.44, 0.60, 1.10, 0.22, 0.22],
    [0.86, -0.30, 0.88, -0.34, -0.70, -0.40, -0.58, 0.50, 0.24, 0.20], [0.93, 0.06, 0.98, -0.60, 0.00, -0.24, -0.97, 0.00, 0.18, 0.16],
    [1.01, 0.38, 1.26, -0.44, 0.66, 0.30, -0.66, -0.50, 0.06, 0.09], at(1.16, OVER), at(1.4, OVER), at(1.7, GUARD)] },
  { ...LAST, name: 'wc_log2', dmg: 1.4, more: [1, 2.5], dur: 3.75, hit: [1.11, 1.28], rest: 3.25, tell: 1.0, lunge: [0.86, 1.18, 2.4], range: 5.6, strikes: true, keys: [at(0, OVER),
    [0.30, 0.16, 1.90, 0.16, 0.06, 0.66, 0.75, -0.22, -0.14, 0.00], [1.00, 0.14, 1.94, 0.22, 0.04, 0.52, 0.85, -0.24, -0.20, -0.01],
    [1.13, 0.16, 1.84, -0.26, 0.00, 0.84, -0.54, 0.00, 0.05, 0.05], [1.20, 0.14, 1.36, -0.58, 0.00, -0.05, -1.00, 0.10, 0.30, 0.14],
    [1.27, 0.10, 0.84, -0.48, 0.00, -0.62, -0.78, 0.16, 0.44, 0.24], [1.50, 0.10, 0.80, -0.44, 0.00, -0.68, -0.73, 0.14, 0.60, 0.36],
    [3.25, 0.10, 0.80, -0.42, 0.00, -0.68, -0.73, 0.12, 0.58, 0.34], at(3.75, GUARD)] },
];
const MARCH = [
  { ...LINK, name: 'wc_march1', dmg: 0.75, dur: 1.6, hit: [0.80, 0.98], link: 1.06, tell: 0.80, lunge: [0.46, 0.86, 2.6], range: 5.2, chase: true, keys: [at(0, GUARD),
    [0.34, 0.44, 1.56, 0.14, 0.36, 0.66, 0.66, -0.62, -0.04, 0.04], [0.71, 0.46, 1.62, 0.20, 0.32, 0.56, 0.76, -0.78, -0.08, 0.05],
    [0.82, 0.38, 1.46, -0.34, 0.00, 0.50, -0.86, -0.15, 0.10, 0.08], [0.89, 0.06, 1.12, -0.58, -0.44, -0.22, -0.87, 0.35, 0.24, 0.14],
    [0.96, -0.26, 0.86, -0.34, -0.74, -0.54, -0.38, 0.66, 0.28, 0.18], at(1.06, L_LOW), at(1.25, L_LOW), at(1.6, GUARD)] },
  { ...LINK, name: 'wc_march2', dmg: 0.75, dur: 1.3, hit: [0.50, 0.68], link: 0.76, tell: 0.50, lunge: [0.16, 0.56, 3.0], range: 5.2, chase: true, keys: [at(0, L_LOW),
    [0.20, -0.44, 1.30, 0.10, -0.60, 0.30, 0.74, 1.00, 0.04, 0.08], [0.42, -0.36, 1.62, 0.16, -0.36, 0.60, 0.72, 0.85, -0.06, 0.05],
    [0.52, -0.28, 1.46, -0.34, -0.04, 0.50, -0.86, 0.25, 0.10, 0.08], [0.59, 0.04, 1.10, -0.60, 0.40, -0.22, -0.89, -0.25, 0.24, 0.14],
    [0.66, 0.36, 0.86, -0.36, 0.76, -0.54, -0.34, -0.60, 0.28, 0.18], at(0.76, R_LOW), at(0.95, R_LOW), at(1.3, GUARD)] },
  { ...LAST, name: 'wc_march3', dmg: 1.0, dur: 3.2, hit: [0.70, 0.90], rest: 2.75, tell: 0.70, lunge: [0.56, 0.86, 4.2], range: 7.5, chase: true, keys: [at(0, R_LOW),
    [0.28, 0.40, 1.08, 0.22, 0.10, 0.06, -1.00, -0.85, 0.12, 0.12], [0.60, 0.38, 1.06, 0.32, 0.00, 0.02, -1.00, -1.05, 0.14, 0.17],
    [0.73, 0.24, 1.00, -0.48, -0.05, -0.26, -0.96, 0.35, 0.36, 0.20], [0.86, 0.20, 0.94, -0.62, -0.05, -0.32, -0.94, 0.50, 0.46, 0.24],
    [1.12, 0.18, 0.82, -0.52, -0.04, -0.60, -0.80, 0.40, 0.62, 0.38], [2.75, 0.18, 0.80, -0.50, -0.04, -0.62, -0.78, 0.34, 0.60, 0.36], at(3.2, GUARD)] },
];
export const CHAINS = { mill: MILL, log: LOG, march: MARCH };
/* `near`: metres of air between them at which one stands close; `touched`: seconds since a blow by hand on him, and from how
   far. `share`: the part of his choices close in that are chains, in the first half of his health and the second. `more`: how
   many times harder a swing is for one who has taken none of this chain, one of it, two. `cap`: the most a trade (actors/clearing.js) adds to a swing of a chain: a whole
   chain on the chest is most of a health bar at the level the vale brings you here, and never all of a full one */
export const WC = { near: 2.6, touched: 1.6, from: 3.6, share: [0.4, 0.6], pressed: 0.9, more: [1, 1.5, 4], cap: 1.5, soft: 1.35, quit: 9, step: 0.6 };

/* one with a bow, a staff or a wand in the hand, who will be backing off to use it: he marches after them */
export const shoots = (o) => { const m = o.hand && MOVES[o.hand.quick]; return !!(m && m.shot); };
/* asked as he chooses a blow: a chain's first swing, or nothing */
export function chainPick(f, d, tg) {
  if (f.type !== 'warden') return null;
  const gap = d - f.radius - tg.radius, p = f.parked;
  if (gap > WC.near && !(p && G.t - p.struck < WC.touched && gap < WC.from)) return null;
  const R = rng('chain:' + f.id + ':' + f.swingN), hard = !!(p && p.P && pressed(f, p.P)); if (shoots(tg) && !hard) return null;
  if (!R.chance(hard ? WC.pressed : WC.share[f.hp < f.hpMax * 0.5 ? 1 : 0])) return null;
  const k = shoots(tg) ? 'march' : R.pick(Object.keys(CHAINS).filter((q) => q !== f.lastChain)); return CHAINS[k][0];
}
const nameOf = (mv) => Object.keys(CHAINS).find((k) => CHAINS[k].includes(mv));
/* what a swing of a chain does beside its blow: worth more to one who took the last, and never more than CAP for a trade */
export function wire(f) {
  if (f.chained) return; f.chained = true; const was = f.dmgMod;
  f.dmgMod = (tgt, def, a) => { const k = was ? was(tgt, def, a) : 1; return a && a.string ? Math.min(k, WC.cap) * (def.more || WC.more)[a.string.on.get(tgt) || 0] : k; };
  f.soft = (def) => (spent(f) && !(def.shot || def.spell || def.word) ? WC.soft : 1);   /* what is landed by hand while he is bent over (game/combat.js) */
  /* the answer does not shake him out of it: he stays bent where he is until he has his breath */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => hurt(from, def.crit && spent(f) ? { ...def, crit: false } : def, kx, kz);
}
export const spent = (f) => !!(f.act && f.act.spent && f.act.t < f.act.def.rest);
/* each frame of a blow of his (`acting`, his row in KINDS) */
export function chainActing(f, a, dt, tg) {
  const df = a.def; if (f.type !== 'warden' || (!df.link && !df.last)) return;
  const p = f.parked;
  if (!a.string) { wire(f); const k = nameOf(df); a.string = { k, i: CHAINS[k].indexOf(df), on: new Map() }; if (!a.string.i) { f.lastChain = k; say('boss_breath', f.pos, 1); } }
  const s = a.string, next = CHAINS[s.k][s.i + 1]; a.next = !!next;
  /* the stride is measured as it begins, and the march's to where its mark is going: whoever backs off is followed. Never less
     than a short step (`WC.step`, metres): a swing of his is made with the feet, however near you stand */
  if (!a.strode && tg && a.t >= df.lunge[0]) {
    a.strode = true; const t = df.lunge[1] - a.t, d = f.dist(tg), away = df.chase ? Math.max(0, ((tg.pos.x - f.pos.x) * tg.vel.x + (tg.pos.z - f.pos.z) * tg.vel.z) / (d || 1)) : 0;
    a.lungeK = clamp((d + away * t - tg.radius - f.radius - 0.75 * f.scale) / (df.lunge[2] * f.scale), WC.step / (df.lunge[2] * f.scale), 1);
  }
  if (!a.trod && a.t >= df.lunge[1]) { a.trod = true; say('boss_step', f.pos, 0.9); G.fx?.dust(f.pos, 3); }
  if (df.strikes && !a.struckFloor && a.t >= df.hit[1] - 0.02) { a.struckFloor = true; const h = f.anim.hand(1, new THREE.Vector3()); h.set(h.x + f.fx * 1.6, f.pos.y, h.z + f.fz * 1.6); say('boss_slam', h, 0.8); G.fx?.dust(h, 12); if (tg && f.dist(tg) < 14) G.cam?.shake(0.35); }
  if (next) {
    if (a.t < df.link || !tg || tg.dead || tg.down || f.dist(tg) > WC.quit) return;
    const o = s.on; if (a.landed) for (const q of a.landed) o.set(q, (o.get(q) || 0) + 1);
    f.begin(next, tg, f.dist(tg)); f.act.string = { k: s.k, i: s.i + 1, on: o }; f.act.next = !!CHAINS[s.k][s.i + 2];
  } else if (!a.spent && a.t > df.hit[1] + 0.08 && !(p && p.fed)) { a.spent = true; const till = G.t + (df.rest - a.t) / (a.rate || 1); if (tg && !shoots(tg)) { f.openT = till; f.riposted = false; } if (p) { p.openT = till; p.knocks = 0; } }
}
/* who took a swing of a chain, kept on the swing until the next begins */
G.on('hit', (att, tgt, dmg, def) => { if (att && att.type === 'warden' && att.act && att.act.string && att.act.def === def) (att.act.landed || (att.act.landed = [])).push(tgt); });
