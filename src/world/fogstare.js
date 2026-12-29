/* global THREE */
// They stare (Session 3952; Michael, 28 Dec 2026: "I also think it would be frightening if when they first started spawning, they did not move. They just stare at you as their numbers grow.
// after 15-30 seconds, they should start to pursue you").
//   From the lid of the last chest (world/fogtie.js) until they start: one after another they are there, on the planks, the rails, a stair, the boom, hanging on a mast, and on the ships about,
// where the eye was not at that moment. Nobody is seen to come. Nobody moves or makes a sound; the ships' own noises go too, little by little (`hush`). Their heads and eyes follow you.
// Their bodies do not, while you look; look away and back, and they have turned.
//   Then all of them at once. When is a number between fifteen and thirty, another each time, and nothing shows it. Lay a hand on one, strike one, or make to leave (over the rail, or off the ship)
// and the nearest few start there and then: the rest look on.
//   Forty bodies: near you they are people, further off the one far figure that stands for all (`Few`).
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { FarFolk, inks, lookOf, newLook } from './ironhaven-folk-body.js';
import { clamp, dampAngle, rng } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _m = new THREE.Matrix4();
/* First guesses. `secs`: from the lid until they start; `first` and `every`: seconds to the first, and from one to the next; `near`, `far`: metres off you, the first of them and the last; `apart`: from one another;
   `touch`: how near is a hand laid on one; `gone`: seconds they still wait once you have left that ship; `few`: how many start with it, and `round`: from how far; `most`: of them in all, on the ships and in the water */
export const STARE = { secs: [16, 29], first: 1.6, every: [1.9, 2.9], near: [8, 3], far: 13, apart: 1.35, touch: 0.95, gone: 5, few: 4, round: 12, most: 36 };

/* is that place out of the picture: behind the eye or past its edges, by a body's width and more; or lost in the fog */
export function unseen(x, y, z, wide = 0.9, thick = 34) {
  const c = G.camera; _a.set(x, y + 1, z); const d = _a.distanceTo(c.position); if (d > thick) return true; _a.applyMatrix4(_m.copy(c.matrixWorld).invert()); const f = -_a.z; if (f < 0.2) return true;
  const h = Math.tan(c.fov * Math.PI / 360), w = h * c.aspect; return Math.abs(_a.x) - wide > f * w || Math.abs(_a.y) - 1.4 > f * h;
}

/* ---- the places there are to stand on a deck, in her own space, by sort. Made once a ship, from her own map (world/deckway.js), her rails and her masts */
function places(q) {
  if (q.spots) return q.spots; const W = q.d.way; if (!W.ready) { W.work(9); if (!W.ready) return null; } const b = q.d.body, o = { plank: [], rail: [], mast: [], high: [] };
  for (let i = 0; i < W.X.length; i++) if ((W.C[i] * 7 + (W.C[i] / W.nx | 0)) % 5 === 0) o.plank.push([W.X[i], W.Y[i], W.Z[i]]);
  for (const f of b.floors) { if (!f.high || typeof f.y === 'function' && Math.min(f.hx, f.hz) < 0.3 && f.hx < 2) continue; if (Math.min(f.hx, f.hz) <= 0.16 && f.hx > 0.25) { o.rail.push([f.x, f.y, f.z]); continue; } if (f.hx > 2) for (let u = 0.3; u < 0.72; u += 0.12) { const x = f.x + f.hx * (u * 2 - 1) * f.c, z = f.z - f.hx * (u * 2 - 1) * f.s, y = typeof f.y === 'function' ? f.y(f.hx * (u * 2 - 1), 0) : f.y; o.high.push([x, y, z]); } }
  const met = new Set(); for (const l of b.grid.values()) for (const it of l) if (it.t === 0 && it.soft && it.y1 - it.y0 > 5 && it.r < 0.45 && !met.has(it)) { met.add(it); for (let k = 0; k < 6; k++) o.mast.push([it.x, it.y0 + 0.5 + 1.7 + 0.5 * (k % 3), it.z, k / 6 * 6.283, it.r]); }
  return (q.spots = o);
}

export class Gaze {
  constructor(tie) { this.tie = tie; this.on = false; this.t = 0; this.n = 0; this.k = 0; this.ran = 0; this.R = rng('fog:stare'); }
  /* `seen`: how often it has been begun before, so that no two are of one length */
  begin(n) { this.R = rng('fog:stare:' + n); const [a, b] = STARE.secs; this.on = true; this.t = 0; this.until = a + (b - a) * this.R(); this.next = STARE.first; this.n = 0; this.home = null; this.k = 0; }
  end() { this.on = false; this.k = 0; }
  /* how much of the ships' own sound is gone (world/fogbank.js) */
  get hush() { return this.on ? this.k : 0; }
  update(dt) {
    const T = this.tie, p = G.player; this.t += dt; this.k = clamp(this.t / 14, 0, 0.94); if (p.dead) return;
    const at = T.under(); if (!this.home) this.home = at; for (const q of T.fog.ships) if (!q.d.far(p.pos.x, p.pos.z)) places(q);
    /* one more. (One who never looks away is given a moment, and then it is somewhere the fog hides) */
    if ((this.next -= dt) <= 0 && T.alive() < STARE.most) { const f = this.come(p, this.t / this.until); if (f) { this.n++; this.next = STARE.every[0] + (STARE.every[1] - STARE.every[0]) * this.R(); } else this.next = 0.25; }
    /* what starts the nearest of them before the rest: a hand on one, a blow, the rail, the way off her */
    let who = null; for (const f of T.men) if (f.hands === 'stare') { if (f.hp < f.hpMax) who = f; else { const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); if (d < STARE.touch && Math.abs(f.pos.y - p.pos.y) < 1.2) who = f; } }
    const l = this.home && this.home.deck.local(p.pos, _b), off = l ? this.home.out(l.x, l.z) : 0, leaves = off > -0.35 || (at && at !== this.home) || p.wet > 0.6 || p.mode === 'dive';
    if (who) this.few(who.pos); if (leaves && !this.left) { this.left = true; this.few(p.pos); } /* off that ship and on another's planks, and they do not wait so long; on your own, they do not wait */ if (at && at !== this.home) { this.home = at; this.until = Math.min(this.until, this.t + (at.id === 'mine' ? 0 : STARE.gone)); } if (!leaves) this.left = false;
    if (this.t >= this.until) this.all();
  }
  few(q) { let n = 0; for (const [d, f] of this.tie.men.filter((m) => m.hands === 'stare').map((m) => [m.pos.distanceTo(q), m]).sort((a, b) => a[0] - b[0])) { if (n >= STARE.few || d > STARE.round) break; start(f); n++; } this.ran += n; }
  all() { for (const f of this.tie.men) start(f); this.end(); this.tie.starts(); }
  /* where the next of them is: of six that would do, the one nearest you while they are few, any later */
  come(p, u) {
    const T = this.tie, R = this.R, at = T.under(); if (!at) return null; const sort = ['plank', 'plank', 'rail', 'plank', 'mast', 'plank', 'rail', 'high'][this.n % 8], min = STARE.near[0] + (STARE.near[1] - STARE.near[0]) * clamp(u * 1.2, 0, 1), here = T.fog.ships.filter((q) => !q.d.far(p.pos.x, p.pos.z) && places(q)); let best = null;
    const own = here.find((q) => q.P === at || q.d === at.deck), near = here.filter((q) => q !== own);
    for (let i = 0; i < 90; i++) {
      const q = own && (i < 60 ? this.n % 5 !== 3 : true) ? own : near[Math.floor(R() * near.length)] || own; if (!q) return null; const kind = i < 40 ? sort : i % 2 ? 'plank' : 'rail', L = q.spots[kind]; if (!L.length) { R(); continue; } const s = L[Math.floor(R() * L.length)];
      let x = s[0], z = s[2]; if (kind === 'mast') { x += Math.sin(s[3]) * (s[4] + 0.26); z += Math.cos(s[3]) * (s[4] + 0.26); } const w = q.d.world(x, s[1], z, _b), d = Math.hypot(w.x - p.pos.x, w.z - p.pos.z); if (d < min || d > (q === own ? STARE.far : 17) || Math.abs(w.y - p.pos.y) > 9 || !unseen(w.x, w.y, w.z)) continue;
      if (T.men.some((m) => !m.gone && Math.hypot(m.pos.x - w.x, m.pos.z - w.z) < STARE.apart && Math.abs(m.pos.y - w.y) < 1.5)) continue; if (kind !== 'mast' && Zones.sea.blocked(w.x, w.y + 1.1, w.z, 0.2)) continue; best = { q, kind, s, x, y: s[1], z }; break;
    }
    if (!best) return null; return T.stands('fog:watch:' + T.told + ':' + this.n, best);
  }
}
export function start(f) { if (f.hands !== 'stare') return; f.hands = ''; f.cool = 0.3 + (f.stareN % 5) * 0.25; f.work = f.after || null; f.after = null; f.rig.shut = false; f.crT = 0; f.home.x = f.pos.x; f.home.z = f.pos.z; f.homeY = f.pos.y; f.deckK = 1; f.homeDeck = f.deck = f.on.deck; if (f.cling) { f.cling = null; f.slide = true; } }

/* one who stands there: he is where he was put, on her deck and with her. (`f.spot`: in her space) */
export function stares(f, dt, p) {
  f.on.deck.world(f.spot[0], f.spot[1], f.spot[2], f.pos); f.vel.set(0, 0, 0); f.doing = f.cling ? null : STAND(f); f.ai = 'idle'; if (f.cling) { f.yaw = f.on.yaw + f.cling.yaw; return; }
  /* the body turns to you only where you do not see it turn */
  if (unseen(f.pos.x, f.pos.y, f.pos.z, 0.6)) { const w = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); f.yaw = dampAngle(f.yaw, w + (f.stareN % 3 - 1) * 0.22, 30, dt); }
}
/* the arms hang. The head is a little down, and the eyes come up from under it */
export const STAND = (f) => f.stood || (f.stood = (P) => { const k = f.stareN % 4; P.rw = P.lw = 0.85; P.rh.set(0.27, 0.8, -0.03); P.lh.set(-0.27, 0.8, -0.03); P.rd.set(0, -1, -0.1); P.lean = 0.03 * (k - 1); P.twist = 0.05 * (k - 1.5); });

/* ---- the far ones: whoever is on his feet a good way off is one figure of one mesh, and his own body is put by */
const INK = new Map(), inkOf = (id, look) => { let k = INK.get(id); if (!k) { const L = lookOf(id, look); INK.set(id, (k = inks(L, newLook(id, L)))); } return k; };
export class Few {
  constructor(root) { this.far = new FarFolk(STARE.most + 6); this.far.mesh.name = 'sea:fog:crowd'; root.add(this.far.mesh); this.t = 0; }
  update(dt, men) {
    const c = G.camera.position; this.far.begin(); this.t += dt; const near = [];
    for (const f of men) {
      if (f.gone) continue; const d = f.pos.distanceTo(c), feet = !f.dead && (!f.hands || f.hands === 'stare' && !f.cling || f.hands === 'crawl' && f.crk === 'flat'); f.eyeD = d; f.tiny = feet && !f.act && d > (f.tiny ? 13 : 15);
      if (d > (G.fog && G.fog.thick < 0.04 ? 110 : 52) /* (where it has opened they are seen from further; Session 4075) */) { f.rig.root.visible = false; continue; } if (!f.tiny) { near.push(f); continue; } f.rig.root.visible = false; const v = Math.hypot(f.vel.x, f.vel.z); f.farPh = (f.farPh || f.stareN || 0) + v * dt * 3.2; this.far.put(f.pos.x, f.pos.y, f.pos.z, f.yaw, f.farPh, clamp(v / 2.2, 0, 1), inkOf(f.lookId, 'fog:' + f.crew), false);
    }
    /* a face for the nearest, and the middle body for the rest of those about you */
    near.sort((a, b) => a.eyeD - b.eyeD); near.forEach((f, i) => { f.rig.detail = i < 5 || f.hands === 'hold' ? 2 : 1; }); this.far.end();
  }
}
