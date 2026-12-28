/* global THREE */
// The Crown's soldiers as a side that fights (Session 3515). Michael, 24 Dec 2026, after playing Thorngate by night
// and seeing outlaws come up the road at it: "The Crown's men and any hostile people or creatures should fight each
// other. They should be 'allied' with the player on any encounters."
//
// A post keeps its soldiers as it always did: bodies of its own that stand, nod and say nothing (Thorngate's four,
// world/thorngate.js; La Porte Grise's eight, world/portegrise.js; the three plain guards of the vale's camp at the
// gate, actors/folk.js). This file stands a fighting body in for one of them when there is something to fight, and
// hands the place back when it is over. A post tells this file of itself once (`crownPost`): where it is, the ways
// through its walls, and its stations, each of which says where its soldier stands at this hour (`where()`), and
// hides or shows its own body when told (`show(on)`).
//
// The fighting body is the one who fights beside you turned to a post (actors/ally.js: a foe's body and mind on the
// side `'ally'`, never `'player'`, kept out of `G.foes`): the same closing, waiting, winding up and guarding. What is
// its own is here: whom it goes for, the door it leaves a room by, how far it will go, and what falling is.
//
//   who is fought     whatever a post's watch can see: anything fighting within `sight` of the post's middle, and
//                     any of the kinds in `HOSTILE` that comes within it, fighting or not. Game, the bear on its
//                     round, a chest that is not one: left alone until they fight somebody.
//   whom an enemy     whoever hurt it last (three seconds after your blow, six after a soldier's, as with one who
//   goes for          walks beside you: `MARK`, actors/foes.js); with no such blow the nearest of you and the
//                     soldiers, kept until another is 2.5 m nearer. `targetOf(e)` asks `G.crownMark`, set here.
//   whose blows land  a soldier's on what fights, an enemy's on you and on soldiers (game/combat.js, `targets`).
//                     Nothing of yours lands on a soldier and nothing of theirs on you: you are not in each other's
//                     lists at all. That is what it was before this session too, when they were bodies and folk.
//   how far           no further than `leash` from the place they stand, and the watch sees no further than `sight` (and `keepOn` more for one it has seen).
//   falling           a soldier who falls lies where he fell and is written into the world's row as every unique
//                     thing that dies is (`S.w.dead`, by the id `crown:<post>:<station>:<day>`, the day counted
//                     from six in the morning): his place at the post is empty until the next morning, and then he
//                     is there. A soldier takes nothing: what an enemy carried lies where it fell (actors/foes.js).
//
// With no soldier afield `G.crown` is empty and every fight is what it was, to the letter: the two places that read
// it (`targetOf`, `targets`) ask only whether it is empty. Rolls: a soldier's turns come off his own stream, by his
// id and the day, as a foe's do. Every number is a first guess.
import { G, shown } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Foe, MARK } from './foes.js';
import { Ally } from './ally.js';
import { LOOKS } from './folk.js';
import { Zones } from '../world/collide.js';
import { damp, clamp, angDelta } from '../core/util.js';
import { GRISE, at as griseAt } from '../world/portegrise.js';

/* `sight`: how far from its middle a post's watch sees. `leash`: how far from his place a soldier goes. `near`, `far`:
   soldiers take the field only with you within `near` of the post, and are stood down past `far` (nothing fights out
   of your sight: an enemy 120 m from you does not move). `quiet`: seconds of nothing to fight before a soldier back at
   his place is his post's own body again. `mend`: of his health a second, out of a fight. `pace`: his blows' rate */
export const CROWN = { sight: 45, leash: 60, near: 115, far: 140, quiet: 2.5, mend: 0.05, pace: 1, hp: 46, power: 5.5, keep: 2.5, reach: 50, keepOn: 12 };
/* the kinds a soldier goes for on sight. Anything else is fought once it is fighting somebody */
const HOSTILE = new Set(['bandit', 'archer', 'chief', 'wolf', 'alpha', 'boar', 'dead', 'wraith', 'spider']);
const hostile = (f, zone) => !f.dead && shown(f) && f.zone === zone && f.team === 'foe' && !f.k.prey && (f.ai === 'fight' || (HOSTILE.has(f.type) && f.ai !== 'flee'));
/* the day a soldier's fall is counted on: from six in the morning to the next */
const morning = () => (S.w.day || 1) - ((G.sky ? G.sky.hour : S.w.hour || 12) < 6 ? 1 : 0);
const idOf = (post, st) => 'crown:' + post.id + ':' + st.id + ':' + morning();

const POSTS = [];
/* a post: { id, zone, x, z, rooms, stations }. `rooms` are its walls as rectangles, the inmost first, each with the
   doors through it ({ x, z, nx, nz, w }: a point in the opening, the way out, half its width). A station is
   { id, look, scale, weapon, shield, where(), show(on) }; `where()` gives { x, z, yaw, hold } or nothing, `hold` for
   one who keeps a place he cannot come down from in a hurry (a wall's top): he is the watch, and stays */
export function crownPost(def) { const i = POSTS.findIndex((q) => q.id === def.id); def.alarm = []; def.quiet = 99; if (i >= 0) { standDown(POSTS[i]); POSTS[i] = def; } else POSTS.push(def); return def; }

/* the way from one point to another through a post's walls: the next place to make for, or nothing where the way is
   straight. Out of the room one is in before into the one the other is in */
const _w = { x: 0, z: 0 };
const within = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
function wayTo(rooms, fx, fz, tx, tz) {
  if (!rooms) return null;
  for (const r of rooms) {
    const a = within(r, fx, fz); if (a === within(r, tx, tz)) continue;
    let door = null, best = 1e9; for (const d of r.doors) { const l = Math.hypot(fx - d.x, fz - d.z) + Math.hypot(tx - d.x, tz - d.z); if (l < best) { best = l; door = d; } }
    const s = ((fx - door.x) * door.nx + (fz - door.z) * door.nz) * (a ? 1 : -1), lat = Math.abs((fx - door.x) * door.nz - (fz - door.z) * door.nx), k = a ? 1 : -1;
    /* square up before the opening, then through it */
    const through = lat <= Math.max(0.2, door.w - 0.45) || s > 0.3, m = through ? 1.7 : -1.1;
    _w.x = door.x + door.nx * m * k; _w.z = door.z + door.nz * m * k; return _w;
  }
  return null;
}

const steer = Foe.prototype.steer, think = Foe.prototype.update;
export class Soldier extends Ally {
  constructor(post, st, w) {
    const Z = Zones[post.zone];
    super({ id: idOf(post, st), who: 'crown', kind: 'soldier', look: st.look, weapon: st.weapon || 'sword', shield: !!st.shield, zone: post.zone, x: w.x, z: w.z, y: Z.groundAt(w.x, w.z, w.y === undefined ? 1e9 : w.y + 1.5), yaw: w.yaw, scale: st.scale || 1, hp: st.hp || CROWN.hp, power: st.power || CROWN.power /* a station may say its man is a harder one (world/patrol.js; Session 3516) */, unique: true });
    this.fort = post; this.stn = st; this.afield = true; this.via = null; this.rate = CROWN.pace; this.leash = CROWN.leash + 20 /* the watch's sight is what ends a chase: this is only the far stop */; this.sight = 30; this.name = ''; this.fresh = false; this.yaw = w.yaw; this.home.yaw = w.yaw;
  }
  /* whom he goes for: the nearest of what his post's watch has seen that is within his leash of his place, and the
     one he has until another is nearer by `keep` */
  markOf() {
    if (this.dead || !this.afield) return null;
    let best = null, bd = 1e9;
    for (const f of this.fort.alarm) {
      if (f.dead || f.gone) continue;
      const d = this.dist(f) - (f === this.foe ? CROWN.keep : 0); if (d < bd) { bd = d; best = f; }
    }
    return this.foe = best;
  }
  /* soldiers wait their turn as enemies do: two at a time on one mark (one who walks beside you waits on nobody) */
  token() { return Foe.prototype.token.call(this); }
  crowded() { return Foe.prototype.crowded.call(this); }
  steer(tx, tz, sp, dt, face) { const v = this.via; if (this.fort.moving && this.ai === 'return') sp = Math.max(sp, 4.4);   /* a patrol's men catch their round up at a trot (world/patrol.js) */ if (!v) return steer.call(this, tx, tz, sp, dt, face); steer.call(this, v.x, v.z, sp, dt, face); return Math.hypot(tx - this.pos.x, tz - this.pos.z); }
  /* a soldier who falls is dead as anything is, and the world remembers it until morning (actors/foes.js, `unique`) */
  onDie(from, kx, kz) { Foe.prototype.onDie.call(this, from, kx, kz); this.foe = null; const i = G.crown.indexOf(this); if (i >= 0) G.crown.splice(i, 1); }
  pose(dt, tg) { Foe.prototype.pose.call(this, dt, tg); }
  update(dt) {
    const p = G.player; if (!this.afield || !p || this.zone !== G.zone) { this.rig.root.visible = false; return; }
    if (this.dead) { think.call(this, dt); if (this.gone) { this.afield = false; this.rig.root.visible = false; } return; }
    const w = this.stn.where(); if (w && !w.hold) { this.home.x = w.x; this.home.z = w.z; this.home.yaw = w.yaw; }
    const tg = this.markOf();
    if (tg && this.ai !== 'fight') { this.off = false; this.aggro(true); }
    else if (!tg && this.ai === 'idle' && this.distHome() > 1.5) this.ai = 'return';
    const goal = tg && this.ai === 'fight' ? tg.pos : this.ai !== 'fight' ? this.home : null;
    this.via = goal ? wayTo(this.fort.rooms, this.pos.x, this.pos.z, goal.x, goal.z) : null;
    if (this.via && this.ai === 'fight' && !this.act && this.mode === 'move') {
      /* a wall between him and his mark: he goes round by the door, at a run, and strikes nothing on the way */
      this.rig.root.visible = true; this.release(); this.block = false; steer.call(this, this.via.x, this.via.z, this.k.run, dt, true); this.physics(dt); this.tickBody(dt); this.pose(dt, tg); return;
    }
    /* home again: the last steps and the turn to his station's facing are a walking body's, and only then is he the
       station's own body again. A foe come home is turned to its facing in one frame (actors/foes.js), and the body
       appeared up to 1.2 m from where he stopped and 2.3 rad round (Session 3532; measured at Thorngate and the camp) */
    if (tg) this.settled = false;
    else if (!this.fort.moving && !this.act && this.mode === 'move' && !this.via && (this.ai === 'return' || this.ai === 'idle') && this.distHome() < 1.6) {
      const l = this.distHome(); this.ai = 'idle'; this.off = false; this.rig.root.visible = true; this.block = false;
      if (l > 0.1) { this.settled = false; steer.call(this, this.home.x, this.home.z, Math.min(this.k.walk, 0.35 + l * 2.5), dt, true); }
      else { this.vel.x = damp(this.vel.x, 0, 12, dt); this.vel.z = damp(this.vel.z, 0, 12, dt); const a = angDelta(this.yaw, this.home.yaw); this.yaw += clamp(a, -3.2 * dt, 3.2 * dt); this.settled = Math.abs(a) < 0.05; }
      this.physics(dt); this.tickBody(dt); this.pose(dt, null); return;
    }
    const act = this.act; if (act && tg && act.def.lunge && !act.def.past && act.t < act.def.lunge[0]) this.reachFor(act, tg);
    think.call(this, dt);
    if (this.ai !== 'fight' && this.hp < this.hpMax) this.hp = Math.min(this.hpMax, this.hp + this.hpMax * CROWN.mend * dt);
  }
}

function unfield(st) {
  const s = st.sol; if (!s) return;
  s.release(); s.dispose(); let i = G.actors.indexOf(s); if (i >= 0) G.actors.splice(i, 1); i = G.crown.indexOf(s); if (i >= 0) G.crown.splice(i, 1);
  st.sol = null;
}
function standDown(post) { for (const st of post.stations()) { unfield(st); st.show(!S.w.dead[idOf(post, st)]); } post.alarm.length = 0; post.quiet = 99; }
function field(post, st, w) {
  unfield(st);
  const s = st.sol = new Soldier(post, st, w); G.actors.push(s); G.crown.push(s); st.show(false);
}

/* whom an enemy goes for while a soldier is afield near it (`targetOf`, actors/foes.js): nothing (`undefined`) where no
   soldier is within `reach`, and then it is as it always was */
function crownMark(e, p, a) {
  let near = null, nd = 1e9;
  for (const s of G.crown) { if (s.dead || s.zone !== e.zone) continue; const d = e.dist(s); if (d < nd) { nd = d; near = s; } }
  if (!near || nd > CROWN.reach) return undefined;
  const dp = e.dist(p);
  /* not yet in a fight, it watches for whichever is nearer; and for you as it always did where that is you */
  if (e.ai !== 'fight') return nd < dp && nd < e.sight ? near : undefined;
  const h = e.hate; if (h && !h.dead && h.zone === e.zone && G.t - e.hateT < (h === p ? MARK.yours : MARK.his)) return e.mark = h;
  let best = p, bd = dp; if (nd < bd) { best = near; bd = nd; }
  if (a && !a.dead && a.zone === e.zone) { const da = e.dist(a) - MARK.draw; if (da < bd) { best = a; bd = da; } }
  const m = e.mark; if (m && m !== best && !m.dead && m.zone === e.zone && (m === p || m === a || G.crown.includes(m)) && e.dist(m) - MARK.keep <= bd) return m;
  return e.mark = best;
}

/* bodies do not share ground: a soldier is shouldered off whoever he stands in */
function shoulder(s, o, k) { const dx = s.pos.x - o.pos.x, dz = s.pos.z - o.pos.z, d = Math.hypot(dx, dz), rr = s.radius + o.radius + 0.1; if (d < rr && d > 0.01 && Math.abs(s.pos.y - o.pos.y) < 1.6) { s.pos.x += dx / d * (rr - d) * k; s.pos.z += dz / d * (rr - d) * k; } }

export const Crown = {
  posts: POSTS, t: 0,
  /* once a frame while the game runs: the watch looks five times a second, and soldiers take the field or leave it */
  update(dt) {
    const p = G.player; if (!p || G.opening) return;
    for (const s of G.crown) { if (s.dead) continue; for (const o of G.crown) if (o !== s && !o.dead) shoulder(s, o, 0.5); for (const f of G.foes) if (!f.dead && f.zone === s.zone && f.ai === 'fight') shoulder(s, f, 0.5); if (!p.dead && p.mode !== 'roll') shoulder(s, p, 1); }
    this.t -= dt; if (this.t > 0) return; this.t = 0.2;
    for (const post of POSTS) {
      const dP = post.zone === G.zone ? Math.hypot(p.pos.x - post.x, p.pos.z - post.z) : 1e9, sts = post.stations();
      if (dP > CROWN.far) { if (post.quiet < 99 || sts.some((st) => st.sol)) standDown(post); else for (const st of sts) st.show(!S.w.dead[idOf(post, st)]); continue; }
      /* seen at `sight`, and kept in sight for `keepOn` more: one who gives ground along the edge is not seen and lost by turns */
      const A = post.alarm, was = post.was || (post.was = new Set()); A.length = 0;
      /* a post that moves (a patrol) watches from where its soldiers are while they are afield: the hour walks its place on, and they do not leave a fight for that */
      let cx = post.x, cz = post.z; if (post.moving) { let n = 0, sx = 0, sz = 0; for (const st of sts) if (st.sol && !st.sol.dead) { sx += st.sol.pos.x; sz += st.sol.pos.z; n++; } if (n) { cx = sx / n; cz = sz / n; } }
      for (const f of G.foes) if (hostile(f, post.zone) && Math.hypot(f.pos.x - cx, f.pos.z - cz) < (post.moving && f.ai !== 'fight' && !was.has(f) ? Math.min(post.close, f.sight) : post.sight || CROWN.sight) /* a patrol's watch sees less far than a wall's, and men on the road draw only on what is fighting or has come onto the road at them (`close`): they do not hunt the roadside (world/patrol.js; Session 3516) */ + (was.has(f) ? CROWN.keepOn : 0) && (f.ai === 'fight' || f.dist(p) < 118)) A.push(f);
      was.clear(); for (const f of A) was.add(f);
      post.quiet = A.length ? 0 : post.quiet + 0.2;
      for (const st of sts) {
        const s = st.sol;
        if (s) {
          if (s.dead) { if (!s.afield) unfield(st); continue; }
          if (!A.length && post.quiet > CROWN.quiet && s.ai === 'idle' && (post.moving ? s.distHome() < 1.4 : s.settled) && !s.act) { unfield(st); st.show(true, s) /* who stood in for him, so that a body which walks can go on from where he stopped (world/patrol.js; Session 3532) */; }
          continue;
        }
        const fallen = !!S.w.dead[idOf(post, st)]; st.show(!fallen); if (fallen || !A.length || dP > CROWN.near || p.dead) continue;
        const w = st.where(); if (w && !w.hold) field(post, st, w);
      }
    }
  },
  /* everyone back at their posts (a rest, a death, a door): no fighting body is left standing */
  reset() { for (const post of POSTS) standDown(post); G.crown.length = 0; },
};

/* enemies made for a jump-in, at their places and gone at the next rest: rows as the foes' own table holds them */
export function muster(rows) { const out = []; for (const o of rows) { if (G.foes.some((f) => f.id === o.id)) continue; const f = new Foe(o); G.foes.push(f); G.actors.push(f); out.push(f); } return out; }

/* the vale's camp at the gate: its three plain guards (world/layout.js, `FOLK`: guard1 to guard3). Captain Ronan is a
   man with a name and things to say, and is left as he is */
const camp = { id: 'camp', zone: 'vale', x: 60, z: -404, rooms: null, list: null,
  stations() { return this.list || (this.list = ['guard1', 'guard2', 'guard3'].map((id) => { const body = () => G.folk.find((f) => f.id === id); return { id, look: LOOKS.guard, scale: 1, weapon: 'sword', where: () => { const b = body(); return b ? { x: b.home.x, z: b.home.z, yaw: b.home.yaw } : null; }, show: (on) => { const b = body(); if (b) b.away = !on; } }; })); } };

/* La Porte Grise's eight (world/portegrise.js; `G.grise`, made when the Deepwood is first built): the six on the ground
   fight from wherever the hour has them once they are there; the two on the towers are the watch, and stay */
const grise = { id: 'grise', zone: 'deepwood', x: GRISE.x, z: GRISE.z, rooms: null, list: null,
  stations() { if (!G.grise) return NONE; return this.list || (this.list = G.grise.map((b) => ({ id: 's' + b.i, look: b.look || LOOKS.guard, scale: b.scale, weapon: 'sword', shield: b.i < 4, where: () => { const q = b.place(G.sky.hour); if (!q.there) return null; const [x, z] = griseAt(q.x, q.z); return { x, z, yaw: q.yaw, hold: q.up > 0 }; }, show: (on) => { b.away = !on; } }))); } };
const NONE = [];

export function wireCrown() {
  G.crown = []; G.crownMark = crownMark; G.crownPost = crownPost; G.muster = muster;   /* a post's own module tells of itself through this: importing this file from the world would be a circle */
  crownPost(camp); crownPost(grise);
  G.on('foes', (add) => { if (!add) Crown.reset(); });
}
void THREE;
