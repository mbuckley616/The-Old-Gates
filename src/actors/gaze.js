/* global THREE */
// What a person is looking at, and how eyes, lids and a head get there (Session 3617). Michael, 25 Dec 2026, of the new
// faces: "Eyes look dead ... Right now, eyes look like everyone is on anti depressants." Everyone was ticked with
// nothing to look at, so the eyes slid about nothing. Here each new body (actors/figure.js) has one thing it looks at.
//
// TWO HALVES.
// `think(g)` chooses an interest, a few times a second at most and each person on a clock of their own: you, when you
// come near and into view (a glance in passing, longer when you stop, steady when you speak to them); the one they
// stand talking with; their own hands at work; someone walking by; a noise; somewhere about the place; and away, as
// people look away every few seconds in talk. An enemy looks at whoever it means to strike and never away; a guard
// sweeps the street; you look at a locked enemy, at who speaks to you, at what is offered, else where the camera looks.
// `gazeTick(g, dt, s)` moves the body, every frame: the eyes JUMP (a twentieth to a tenth of a second) and then hold,
// with small jumps between the points of a face; the two turn in on what is near; the head follows late and part of
// the way, the chest a little for the largest turns, and the eyes turn back as the head arrives so the look stays put;
// the upper lid rides with the eye; blinks come unevenly and often with a large turn.
//
// WHO CALLS: actors/figure.js's `life()` makes one `g` a body and its `rig.tick(dt, s)` calls gazeTick. Of `s`:
//   s.look   a point in the world its owner wants looked at. The player's is held (a locked enemy); anyone else's is a
//            wish, looked at most of the time and never without a break
//   s.owner  the actor whose body this is, where there is one (what its hands do, whether it fights)
//   s.thing  an object of the scene its owner says it is watching (a bird)
//   s.role   'guard' for one who keeps watch
//   s.far    past FACE metres from the eye: the head turns and the eyes are left
//   s.page   the inventory's figure: it looks out of the page at s.eye (the page's own camera), about, and once at
//            what was just put on (s.glance)
// Nothing here decides an outcome of play, and every roll is a stream of the body's own (never Math.random's, never a
// seeded stream of the game's). Past FACE (12 m) only heads turn; past HEAD (30 m) nobody is ticked at all.
import { G, shown } from '../game/ctx.js';
import { makeMood, moodTick, moodPull, setMood, baseMood, feel, MOODS, MOOD_NAMES, TUNE as MOODTUNE } from './mood.js';
import { temperOf } from './mood-wire.js';
import { talkViewTick } from '../game/talkview.js';   /* the view on the one spoken to, moved once a frame after the heads have (Session 3658) */

export const FACE = 12, HEAD = 30;
/* how far an eye turns in its socket (radians): outward and inward the same, less up than down */
export const REACH = { yaw: 0.52, up: 0.3, down: 0.36 };
export const TUNE = {
  linen: 12,          /* how far off one in their linen is looked at, once (Session 4095) */
  near: 0.35,          /* nothing is looked at nearer than this (metres): the eyes would cross */
  jump: [0.05, 0.1],   /* how long a jump of the eyes takes, the smallest and the largest */
  headAt: 0.26,        /* the head stirs when the eyes would be turned further than this */
  headLate: [0.07, 0.2], headRate: 9,
  neck: 1.2,           /* the head's turn from the chest, the animation's and this file's together */
  you: 7.5, stop: 3.6, pass: 7, pair: 2.4, noise: 18,
  awake: 0,            /* a lift of the upper lid from where it is drawn. It was 0.09 while the lid was drawn half way down the iris; Session 3616 drew it at 23 degrees, clear of the pupil, and this went to nothing */
  lidUp: 0.105,        /* the lid lifts with a look up past this (about six degrees), and comes down with a look down by `lidDown` of the angle */
  lidDown: 0.75,
  browUp: 0.0032, browDown: 0.0026,   /* how far the brows rise with interest and sink in a frown (metres) */
  crowd: 0.34,         /* of those you are near, how many may look at you at once (and never fewer than two may) */
};

let TALK = null; G.on('talkOpen', (t) => { TALK = t; });
let targetOf = null, asked = false;
const AUTO = [];
const _eu = new THREE.Euler(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = (g) => { let x = g.rs; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; g.rs = x >>> 0; return g.rs / 4294967296; };
const span = (g, a, b) => a + (b - a) * rnd(g);
const qeq = (a, b) => a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
/* a turn about y and then a nod about x, written straight into a quaternion */
function yawPitch(q, y, p) { const sy = Math.sin(y * 0.5), cy = Math.cos(y * 0.5), sp = Math.sin(p * 0.5), cp = Math.cos(p * 0.5); q.x = cy * sp; q.y = sy * cp; q.z = -sy * sp; q.w = cy * cp; return q; }

export function makeGaze(rig, r, lid = { up: 23, lo: 27 }) {
  const m = rig.more, e = m.eyeR.position;
  const g = {
    shut: -(lid.up + lid.lo) * Math.PI / 180,   /* a full blink: the upper lid's edge down on the lower's (figure.js's LID) */
    rig, rs: ((r() * 4294967295) >>> 0) || 88675123, t: r() * 5, listed: false, at: -9,
    ex: Math.abs(e.x), ey: e.y, ez: e.z,
    /* the interest: its kind, and what is looked at: a bone (and how far over it), a point, or a way from the head's own front */
    kind: 'none', on: false, bone: null, up: 0, pt: new THREE.Vector3(), has: false, face: false, held: false, dx: 0, dy: 0,
    until: 0, next: 0, breakAt: 4, back: null, role: '', owner: null,
    fix: new THREE.Vector3(), ox: 0, oy: 0, fixAt: 0, jump: true,
    gx: 0, gy: 0, verg: 0, ax: 0, ay: 0, ex0: 0, ey0: 0, st: 1, sd: 0.06, left: 0, dist: 9,
    hy: 0, hp: 0, vy: 0, vp: 0, ty: 0, tp: 0, hmove: false, hdel: 0, cy: 0, Ay: 0, Ap: 0, skip: 0,
    bN: new THREE.Quaternion(), bH: new THREE.Quaternion(), bC: new THREE.Quaternion(), wN: new THREE.Quaternion(9, 9, 9, 9), wH: new THREE.Quaternion(9, 9, 9, 9), wC: new THREE.Quaternion(9, 9, 9, 9),
    blinkAt: 0.8 + r() * 3, bt: -1, twice: false, bl: 0, wide: 0, narrow: 0, narrowTo: 0, lid: 0, wasFar: false,
    px: 0, pz: 0, py: 0, fx: 0, fz: -1, sp: 0, lx: 0, lz: 0, lt: -1, seen: false, youAt: 0, passAt: 0, sweep: 0, sweepD: 1, ev: null, evAt: 0, evFor: 0, saw: 0,
    /* the brows: how far up (metres; down is a frown) and how tipped, where they are and where they are going */
    brow: m.brow || null, by0: m.brow ? m.brow.position.y : 0, browU: 0, browT: 0, buTo: 0, btTo: 0, browHold: 0, browAt: 3 + r() * 6, wasWide: 0, bw: 9,
    cloak: !!(rig.spec && (rig.spec.cloak || rig.spec.mantle || rig.spec.cowl)),
    mood: makeMood(rig, r), mw: 9, arms: [['armR', 1], ['armL', -1], ['foreR', 0], ['foreL', 0]].map(([k, sg]) => ({ b: rig.bones[k], sg, base: new THREE.Quaternion(), wrote: new THREE.Quaternion(9, 9, 9, 9) })),   /* the expression held (actors/mood.js; Session 3646) */
  };
  return g;
}

/* ---- what is looked at ------------------------------------------------------------------------------------------------ */
function drop(g) { g.bone = null; g.has = false; g.face = false; g.held = false; g.up = 0; }
function toBone(g, kind, bone, up, face) { if (g.bone !== bone || g.kind !== kind) g.jump = true; drop(g); g.kind = kind; g.bone = bone; g.up = up; g.face = !!face; g.fixAt = 0; }
function toPoint(g, kind, x, y, z) { drop(g); g.kind = kind; g.pt.set(x, y, z); g.has = true; g.jump = true; g.fixAt = 0; }
function toWay(g, kind, dx, dy) { drop(g); g.kind = kind; g.dx = dx; g.dy = dy; g.jump = true; }
const headOf = (a) => (a && a.rig && a.rig.bones && a.rig.bones.head) || null;
/* where an actor's face is: its head's bone and the eyes' height over it; or the body itself for what has no such head */
function toActor(g, kind, a) { const h = headOf(a); if (h) toBone(g, kind, h, 0.115 * (a.scale || 1), true); else { toBone(g, kind, a.rig ? a.rig.root : null, (a.height || 1.7) * 0.9, false); if (!g.bone) toPoint(g, kind, a.pos.x, a.pos.y + (a.height || 1.7) * 0.9, a.pos.z); } }
/* is (x, z) before this body, within `half` radians of the way it faces */
function before(g, x, z, half) { const dx = x - g.px, dz = z - g.pz, d = Math.hypot(dx, dz) || 1; return (dx * g.fx + dz * g.fz) / d > Math.cos(half); }

/* who is about: counted a few times a second, whoever asks first */
const CENSUS = { at: -9, near: 0, onYou: 0, still: 0, px: 0, pz: 0, fight: null };
function census() {
  if (!listening) listen();
  const p = G.player, now = G.t; if (Math.abs(now - CENSUS.at) < 0.25) return; const dt = Math.min(1, Math.abs(now - CENSUS.at)); CENSUS.at = now;
  let near = 0, on = 0;
  for (let i = AUTO.length - 1; i >= 0; i--) {
    const o = AUTO[i]; if (Math.abs(now - o.at) > 4) { o.listed = false; AUTO[i] = AUTO[AUTO.length - 1]; AUTO.pop(); continue; }
    if (o.role !== 'folk' || !p) continue;
    if (Math.hypot(o.px - p.pos.x, o.pz - p.pos.z) < TUNE.you) { near++; if (o.kind === 'you') on++; }
  }
  CENSUS.near = near; CENSUS.onYou = on;
  if (p) { const mv = Math.hypot(p.pos.x - CENSUS.px, p.pos.z - CENSUS.pz); CENSUS.still = mv < 0.12 ? CENSUS.still + dt : 0; CENSUS.px = p.pos.x; CENSUS.pz = p.pos.z; }
  let f = null; for (const o of G.foes) if (!o.dead && o.zone === G.zone && o.ai === 'fight' && shown(o)) { f = o; break; }
  CENSUS.fight = f;
}

/* a noise at a place: whoever of the peaceful is within `r` of it looks, each a moment later than the last */
export function heard(x, y, z, r = TUNE.noise, bone = null) {
  for (const g of AUTO) { if (g.role !== 'folk' && g.role !== 'guard') continue; const d = Math.hypot(g.px - x, g.pz - z); if (d > r || d < 0.4) continue; g.ev = bone; g.pt.set(x, y, z); g.evAt = g.t + 0.12 + rnd(g) * 0.5; g.evFor = 1.2 + rnd(g) * 2.2; g.next = Math.min(g.next, g.evAt); }
}
/* What is loud enough to turn a head (Session 3629): the sound's name, and how far off it is looked for (metres).
   `from` marks one that is played close by the ear on the side it comes from (a great bell: world/ironhaven-alive.js),
   which is looked for a long way off along that line. Every sound in the game is played by G.sound.play, so that one
   door is listened at, wrapped the first time anyone is about: nobody who plays a sound has to say so */
export const LOUD = { bell: { r: 34 }, iron_bell: { r: 400, from: 1 }, iron_bell_dusk: { r: 400, from: 1 }, horn: { r: 45 }, gate_note: { r: 400, from: 1 } /* (the great gate stirring; Session 3799) */, door: { r: 9 }, chest: { r: 6 }, ic_break: { r: 16 }, ic_shatter: { r: 22 }, bellow: { r: 20 }, deny: { r: 5 } };
let listening = false, lastLoud = -9;
function loud(name, o) {
  const L = LOUD[name]; if (!L || !AUTO.length || Math.abs(G.t - lastLoud) < 0.3) return; lastLoud = G.t;
  const p = G.player, at = o && o.at, c = G.camera && G.camera.position;
  if (at && L.from && c) { const dx = at.x - c.x, dy = at.y - c.y, dz = at.z - c.z, d = Math.hypot(dx, dy, dz) || 1; heard(c.x + dx / d * 150, c.y + dy / d * 150 + 10, c.z + dz / d * 150, L.r, null); }
  else if (at) heard(at.x, at.y + 1, at.z, L.r, null);
  else if (p) heard(p.pos.x, p.pos.y + 1.5, p.pos.z, L.r, null);
}
function listen() { const S = G.sound; if (listening || !S || !S.play) return; listening = true; const play = S.play; S.play = function (name, o) { loud(name, o); return play.call(this, name, o); }; }
G.on('stagger', (a) => { if (a && a.pos) heard(a.pos.x, a.pos.y + 1.4, a.pos.z, TUNE.noise, headOf(a)); });
G.on('felled', (a) => { if (a && a.pos) heard(a.pos.x, a.pos.y + 0.5, a.pos.z, TUNE.noise, null); });
G.on('band', (name, up) => { const p = G.player; if (up && p) heard(p.pos.x, p.pos.y + 1.5, p.pos.z, 30, null); });

/* a look away and back, as people do: for `secs`, off to one side and a little down from where the look was */
function away(g, secs) { g.back = g.kind; const s = rnd(g) < 0.5 ? -1 : 1; g.dx = clamp(g.Ay + s * span(g, 0.28, 0.5), -0.9, 0.9); g.dy = g.Ap - span(g, 0.02, 0.14); g.bone = null; g.has = false; g.face = false; g.kind = 'away'; g.jump = true; g.until = g.t + secs; g.next = g.until; }
function somewhere(g) {
  const walking = g.sp > 0.5;
  if (walking) { const side = rnd(g) < 0.3; toWay(g, 'ahead', side ? span(g, -0.7, 0.7) : span(g, -0.08, 0.08), side ? span(g, -0.12, 0.05) : -0.07); g.until = g.t + (side ? span(g, 0.5, 1.2) : span(g, 1.5, 4)); }
  else { const u = rnd(g) - rnd(g); toWay(g, 'place', u * 0.95, span(g, -0.26, 0.12)); g.until = g.t + span(g, 1.1, 3.4); }
  g.next = g.until;
}
function someoneBy(g, p) {
  let best = null, bd = TUNE.pass;
  for (const o of AUTO) { if (o === g || o.sp < 0.6 || Math.abs(o.at - G.t) > 0.3) continue; const d = Math.hypot(o.px - g.px, o.pz - g.pz); if (d < bd && d > 0.8 && before(g, o.px, o.pz, 1.4)) { bd = d; best = o; } }
  if (best) return best.rig.bones.head;
  if (p && !p.dead && Math.hypot(p.vel.x, p.vel.z) > 0.6) { const d = Math.hypot(p.pos.x - g.px, p.pos.z - g.pz); if (d < 14 && d > TUNE.you && before(g, p.pos.x, p.pos.z, 1.3)) return headOf(p); }
  return null;
}
function partner(g) {
  if (g.sp > 0.3) return null; let best = null, bd = TUNE.pair;
  for (const o of AUTO) { if (o === g || o.sp > 0.3 || o.role === 'you' || Math.abs(o.at - G.t) > 0.3) continue; const d = Math.hypot(o.px - g.px, o.pz - g.pz); if (d < bd && d > 0.5 && before(g, o.px, o.pz, 0.9) && before(o, g.px, g.pz, 0.9)) { bd = d; best = o; } }
  return best;
}
const IDLE = { talk: 1, arms: 1, pray: 1, warm: 1, mantle: 1, wave: 1, nod: 1 };
const working = (st) => { const ge = st && st.gesture; if (!ge) return false; return typeof ge !== 'string' || !IDLE[ge]; };

function thinkFolk(g, s) {
  const p = G.player, o = g.owner, t = g.t, pd = p ? Math.hypot(p.pos.x - g.px, p.pos.z - g.pz) : 1e9, pOk = p && !p.dead && p.rig && Math.abs(p.pos.y - g.py) < 4;
  /* back from a look away */
  if (g.kind === 'away' && t < g.until && !(pOk && !g.seen && pd < TUNE.stop)) { g.next = g.until; return; }
  const was = g.kind === 'away' ? g.back : g.kind;
  /* one who has been told whom to attend to (`owner.heeds`: at the ship's table, world/crew-table.js; Session 4054): them, whoever speaks, with a look away now and then */
  if (o && o.heeds && headOf(o.heeds)) {
    const to = headOf(o.heeds); if (was === 'heed' && g.kind !== 'away' && g.bone === to && t > g.breakAt) { const secs = span(g, 0.5, 1.1); g.breakAt = t + secs + span(g, 3.5, 7); return away(g, secs); }
    if (was !== 'heed' || g.bone !== to) g.breakAt = t + span(g, 3, 6); toActor(g, 'heed', o.heeds); g.next = t + 0.2; return;
  }
  /* spoken to: steadily at your face, and away now and then */
  if (G.talking && TALK && TALK.id && o && TALK.npc === o && pOk) {
    if (was === 'speak' && g.kind !== 'away' && t > g.breakAt) { const secs = span(g, 0.9, 2.2); g.breakAt = t + secs + span(g, 2, 4.5); return away(g, secs); }   /* (about two thirds of a talk is spent on your face) */
    if (was !== 'speak') { g.breakAt = t + span(g, 2, 4.5); g.wide = 1; }
    toActor(g, 'speak', p); g.next = t + 0.3; return;
  }
  /* a noise */
  if (g.evAt && t >= g.evAt) { if (t < g.evAt + g.evFor) { if (g.kind !== 'noise') { g.wide = 1; if (g.ev) toBone(g, 'noise', g.ev, 0.1, false); else { drop(g); g.has = true; g.kind = 'noise'; g.jump = true; } } g.next = g.evAt + g.evFor; return; } g.evAt = 0; g.ev = null; }
  /* a fight in sight is watched, with looks away to see who else has seen it */
  const f = CENSUS.fight; if (f && Math.hypot(f.pos.x - g.px, f.pos.z - g.pz) < TUNE.noise && before(g, f.pos.x, f.pos.z, 1.5)) { if (was === 'fight' && g.kind !== 'away' && t > g.breakAt) { g.breakAt = t + span(g, 2, 5); return away(g, span(g, 0.3, 0.7)); } if (was !== 'fight') g.breakAt = t + span(g, 1.5, 4); toActor(g, 'fight', f); g.next = t + 0.4; return; }
  /* someone else is being spoken to close by: watch the two of them, now one and now the other */
  if (G.talking && TALK && TALK.id && TALK.npc && TALK.npc !== o && pOk && pd < TUNE.you && before(g, p.pos.x, p.pos.z, 1.5)) { if (t >= g.until || (was !== 'listen')) { const n = headOf(TALK.npc); if (n && rnd(g) < 0.55) toBone(g, 'listen', n, 0.115, true); else toActor(g, 'listen', p); g.kind = 'listen'; g.until = t + span(g, 1.2, 3.2); } g.next = g.until; return; }
  /* one who goes by in their linen, where nobody else is: a look from each, once, and no more is made of it (Session 4095) */
  if (p && !p.inLinen) g.linen = 0;
  else if (pOk && !g.linen && !(g.rig.spec && g.rig.spec.linen) && pd < TUNE.linen && before(g, p.pos.x, p.pos.z, 1.7)) { g.linen = 1; g.seen = true; g.wide = 1; toActor(g, 'you', p); g.until = t + span(g, 1.4, 2.6); g.youAt = g.until + span(g, 4, 8); g.next = Math.min(g.until, t + 0.4); return; }
  /* you. One whose owner turns to you (s.look) looks at you most of the time; anyone else glances as you come by, looks
     longer when you stop close, and only so many of a crowd at once */
  const wish = !!s.look, seenNow = pOk && (wish || (pd < TUNE.you && before(g, p.pos.x, p.pos.z, 1.75)));
  if (seenNow) {
    const stopped = pd < TUNE.stop && CENSUS.still > 0.8, first = !g.seen; g.seen = true;
    if (was === 'you' && g.kind === 'you' && t < g.until) { g.next = Math.min(g.until, t + 0.4); return; }
    if (was === 'you' && g.kind === 'you') { /* the look is over: to something else, and (if you are still here) back in a while. One you only stand by looks at you a third of the time, not more */ g.youAt = t + (wish || stopped ? span(g, 3, 6.5) : span(g, 2.6, 6.5)); }
    else if ((first || t >= g.youAt) && (wish || stopped || CENSUS.onYou < Math.max(2, Math.ceil(CENSUS.near * TUNE.crowd)))) {
      if (first && !g.saw) { g.saw = 1; g.youAt = t + span(g, 0.08, pd < TUNE.stop ? 0.3 : 0.7); g.next = g.youAt; return; }   /* (not all in the same instant) */
      const fresh = first || g.saw; g.saw = 0; toActor(g, 'you', p); CENSUS.onYou++; if (fresh || rnd(g) < 0.3) g.wide = 1;
      g.until = t + (wish || stopped ? span(g, 1.2, 2.8) : span(g, 0.8, 1.7)); g.next = Math.min(g.until, t + 0.4); return;
    }
  } else if (pd > TUNE.you + 2) { g.seen = false; g.saw = 0; }
  /* something its owner says it is watching (s.thing, an object of the scene): most of the time, and away */
  if (s.thing) {
    if (was === 'thing' && g.kind !== 'away' && t > g.breakAt) { g.breakAt = t + span(g, 3, 7); return away(g, span(g, 0.4, 1)); }
    if (was !== 'thing') g.breakAt = t + span(g, 2.5, 6);
    toBone(g, 'thing', s.thing, 0, false); g.next = t + 0.25; return;
  }
  /* the one they stand talking with: most of the time, and away */
  const mate = partner(g);
  if (mate) {
    if (was === 'pair' && g.kind !== 'away' && t > g.breakAt) { g.breakAt = t + span(g, 2, 4.8); return away(g, span(g, 0.4, 1.1)); }
    if (was !== 'pair') g.breakAt = t + span(g, 1.5, 4);
    toBone(g, 'pair', mate.rig.bones.head, 0.115, true); g.next = t + 0.3; return;
  }
  /* their hands, at work; and up from it now and then */
  if (o && working(o.st)) {
    if (was === 'work' && g.kind === 'work' && t > g.breakAt) { g.breakAt = t + span(g, 4, 9); const by = someoneBy(g, p); if (by) { toBone(g, 'passer', by, 0.115, true); g.until = t + span(g, 0.7, 1.5); g.next = g.until; return; } toWay(g, 'place', span(g, -0.6, 0.6), span(g, 0, 0.25)); g.until = t + span(g, 0.6, 1.3); g.next = g.until; return; }
    if (t < g.until && g.kind !== 'work') { g.next = g.until; return; }
    if (was !== 'work') g.breakAt = t + span(g, 3, 7);
    toBone(g, 'work', o.st.gesture === 'hammer' ? g.rig.bones.handL : g.rig.bones.handR, -0.06, false); g.next = t + 0.5; return;
  }
  if (t < g.until && (g.kind === 'passer' || g.kind === 'place' || g.kind === 'ahead')) { g.next = g.until; return; }
  /* someone walking by */
  if (t >= g.passAt) { const by = someoneBy(g, p); if (by && rnd(g) < 0.7) { toBone(g, 'passer', by, 0.115, true); g.until = t + span(g, 0.8, 2.2); g.passAt = g.until + span(g, 1.5, 5); g.next = g.until; return; } g.passAt = t + 0.6; }
  somewhere(g);
}
/* a guard looks along the street, a stretch at a time, and at you for as long as you are close */
function thinkGuard(g, s) {
  const p = G.player, t = g.t, pd = p ? Math.hypot(p.pos.x - g.px, p.pos.z - g.pz) : 1e9;
  if (g.evAt && t >= g.evAt) { if (t < g.evAt + g.evFor) { if (g.kind !== 'noise') { if (g.ev) toBone(g, 'noise', g.ev, 0.1, false); else { drop(g); g.has = true; g.kind = 'noise'; g.jump = true; } } g.next = g.evAt + g.evFor; return; } g.evAt = 0; }
  const f = CENSUS.fight; if (f && Math.hypot(f.pos.x - g.px, f.pos.z - g.pz) < 25) { toActor(g, 'fight', f); g.next = t + 0.4; return; }
  if (p && !p.dead && p.rig && (s.look || (pd < 9 && before(g, p.pos.x, p.pos.z, 1.6)))) {
    /* (a guard's look at you is a wary one: after the first notice the lids narrow and the brows come down a little) */
    if (g.kind === 'you' && t < g.until) { g.narrowTo = Math.max(g.narrowTo, 0.5); g.next = Math.min(g.until, t + 0.4); return; }
    if (g.kind !== 'you' && t >= g.youAt) { toActor(g, 'you', p); g.wide = 1; g.until = t + (pd < 3.5 ? span(g, 1.5, 3) : span(g, 1.2, 2.4)); g.youAt = g.until + span(g, 2.5, 5); g.next = Math.min(g.until, t + 0.4); return; }
  }
  if (g.sweep > 0.85) g.sweepD = -1; else if (g.sweep < -0.85) g.sweepD = 1;
  g.sweep += g.sweepD * span(g, 0.3, 0.5); toWay(g, 'sweep', g.sweep, span(g, -0.1, 0.02)); g.until = t + span(g, 1, 1.9); g.next = g.until;
}
/* an enemy: whoever it is going for, and never away. One that has nobody to go for looks about as anyone does */
function thinkFoe(g, s) {
  const o = g.owner, t = g.t;
  if (!targetOf && !asked) { asked = true; import('./foes.js').then((m) => { targetOf = m.targetOf; }); }
  { const a = (targetOf ? targetOf(o) : null) || G.player; if (a && !a.dead) { if (g.kind !== 'mark') g.wide = 1; toActor(g, 'mark', a); g.held = true; g.narrowTo = 0.6; g.next = t + 0.3; return; } }
  if (t < g.until && (g.kind === 'place' || g.kind === 'ahead')) { g.next = g.until; return; }
  somewhere(g);
}
/* you: a locked enemy (s.look, held), who speaks to you, what is offered, else where the camera looks; and a glance at who is near */
function thinkYou(g, s) {
  const p = G.player, t = g.t;
  if (s.look) { if (g.kind !== 'mark') { drop(g); g.kind = 'mark'; g.jump = true; g.wide = 0.6; } g.next = t + 0.2; return; }
  if (G.talking && TALK && TALK.id && TALK.npc) {
    if (g.kind === 'away' && t < g.until) { g.next = g.until; return; }
    if (g.kind === 'speak' && t > g.breakAt) { g.breakAt = t + span(g, 4, 8); return away(g, span(g, 0.3, 0.7)); }
    if (g.kind !== 'speak' && g.back !== 'speak') g.breakAt = t + span(g, 3, 6);
    toActor(g, 'speak', TALK.npc); g.back = null; g.next = t + 0.3; return;
  }
  if (t < g.until && g.kind === 'near') { g.next = g.until; return; }
  const it = G.prompt;
  if (it && (it.npc || it.c)) { if (it.npc) toActor(g, 'offer', it.npc); else if (g.kind !== 'offer') toPoint(g, 'offer', it.c.group.position.x, it.c.group.position.y + 0.5, it.c.group.position.z); g.next = t + 0.4; return; }
  /* a glance at whoever is close and before you */
  if (t >= g.passAt) {
    g.passAt = t + span(g, 3, 7); let best = null, bd = 5;
    for (const o of AUTO) { if (o === g || Math.abs(o.at - G.t) > 0.3) continue; const d = Math.hypot(o.px - g.px, o.pz - g.pz); if (d < bd && d > 0.5 && before(g, o.px, o.pz, 1.3)) { bd = d; best = o; } }
    if (best) { toBone(g, 'near', best.rig.bones.head, 0.115, true); g.until = t + span(g, 0.6, 1.4); g.next = g.until; return; }
  }
  /* where the camera looks, if that is before you */
  const c = G.cam && G.cam.c;
  if (c && p && p.mode !== 'roll' && !p.act) {
    c.getWorldDirection(_v);
    if (_v.x * g.fx + _v.z * g.fz > -0.2) { if (g.kind !== 'view') { g.jump = true; drop(g); g.kind = 'view'; } g.next = t + 0.25; return; }
  }
  if (g.kind !== 'front') toWay(g, 'front', 0, -0.03); g.next = t + 0.3;
}
/* the inventory's figure: out of the page at you, and away */
function thinkPage(g, s) {
  const t = g.t;
  /* a thing just put on (s.glance: a bone's name, or 'body'): one look at it */
  if (s.glance) { const b = g.rig.bones[s.glance]; if (b) toBone(g, 'put', b, -0.05, false); else toWay(g, 'put', 0, -0.32); s.glance = null; g.until = t + span(g, 0.8, 1.3); g.next = g.until; return; }
  if ((g.kind === 'away' || g.kind === 'put' || g.kind === 'place') && t < g.until) { g.next = g.until; return; }
  if (g.kind === 'you' && t > g.breakAt) { g.breakAt = t + span(g, 3, 6.5); if (rnd(g) < 0.5) return away(g, span(g, 0.6, 1.4)); toWay(g, 'place', span(g, -0.5, 0.5), span(g, -0.15, 0.08)); g.until = t + span(g, 1.2, 2.6); g.next = g.until; return; }
  if (g.kind !== 'you') { g.kind = 'you'; drop(g); g.jump = true; if (!g.breakAt || g.breakAt < t) g.breakAt = t + span(g, 2.5, 5); }
  g.next = t + 0.3;
}

function think(g, s) {
  const root = g.rig.root, e = root.matrixWorld.elements, t = g.t;
  /* where it stands, which way it faces and how fast it goes */
  const x = e[12], z = e[14]; g.py = e[13];
  if (g.lt >= 0 && t > g.lt) { const k = 1 / (t - g.lt); g.sp = Math.hypot(x - g.lx, z - g.lz) * k; } g.lx = x; g.lz = z; g.lt = t; g.px = x; g.pz = z;
  const fl = Math.hypot(e[8], e[10]) || 1; g.fx = -e[8] / fl; g.fz = -e[10] / fl;
  const o = s.owner || null; g.owner = o;
  const p = G.player;
  const hot = !!o && o.ai !== undefined && !o.dead && o.ai !== 'idle' && o.ai !== 'home';
  g.role = s.page ? 'page' : p && p.rig === g.rig ? 'you' : hot ? 'foe' : s.role || (g.rig.spec && g.rig.spec.surcoat && g.rig.spec.helm ? 'guard' : 'folk');
  census();
  /* squinting into a low sun */
  const sun = G.sky && G.sky.sunDir; let nt = 0;
  if (sun && sun.y > 0.02 && sun.y < 0.42 && !(G.sky.interior)) { const f = (sun.x * g.fx + sun.z * g.fz) / (Math.hypot(sun.x, sun.z) || 1); if (f > 0.35) nt = clamp((f - 0.35) * 1.6, 0, 0.7) * clamp((0.42 - sun.y) / 0.2, 0, 1); }
  g.narrowTo = nt;
  if (g.role === 'you') thinkYou(g, s); else if (g.role === 'page') thinkPage(g, s); else if (g.role === 'foe') thinkFoe(g, s); else if (g.role === 'guard') thinkGuard(g, s); else thinkFolk(g, s);
  g.mood.temper = temperOf(g, s);
  if (!(g.next > t)) g.next = t + 0.25;
  if (g.next > t + 4) g.next = t + 4;
}

/* ---- how the body gets there ------------------------------------------------------------------------------------------ */
export function gazeTick(g, dt, s) {
  const rig = g.rig, m = rig.more, b = rig.bones;
  /* the dead: shut, and still */
  if (rig.shut) { if (g.lid !== g.shut) { g.lid = g.shut; m.lids.quaternion.set(Math.sin(g.shut * 0.5), 0, 0, Math.cos(g.shut * 0.5)); } return; }
  if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
  talkViewTick(dt);
  g.t += dt; g.at = G.t; if (!g.listed && !s.page) { g.listed = true; AUTO.push(g); }   /* (the page's figure stands in a scene of its own: nobody sees it) */
  if (dt > 0 && g.t >= g.next) think(g, s);   /* (not on the tick of no time a body is made with: nobody owns it yet) */
  const far = !!s.far, n = b.neck, h = b.head, mine = G.player && G.player.rig === rig;
  /* the expression: what it adds to the head's carriage is added here, and the eyes stay on what they look at */
  const mv = g.mood.v; moodPull(g.mood, mine ? G.player : g.owner); moodTick(g.mood, dt, far); const hk = mine ? 0.35 : 1 /* (your own head is the camera's business: a little only) */, my = mv.hy * hk, mhp = mv.hp * hk, mnp = mv.np * hk, mhr = mv.hr * hk, mp = mhp + mnp, body = g.cloak || mine ? 0 : 1, mcp = mv.cp * body, mcy = (mv.cy + mv.ct * clamp(g.Ay, -0.7, 0.7)) * body, mcr = mv.cr * body;
  /* its arms: added to the animation's, for one who is not fighting and holds nothing up */
  { const o = g.owner, on = body && Math.abs(mv.ao) + Math.abs(mv.af) + Math.abs(mv.fb) > 1e-3 && !(o && (o.ai !== undefined || o.action));
    for (const A of g.arms) {
      if (!qeq(A.b.quaternion, A.wrote)) A.base.copy(A.b.quaternion);
      if (on) { if (A.sg) _q.setFromEuler(_eu.set(mv.af, 0, mv.ao * A.sg, 'XYZ')); else _q.set(Math.sin(mv.fb * 0.5), 0, 0, Math.cos(mv.fb * 0.5)); if (A.sg) A.b.quaternion.multiplyQuaternions(_q, A.base); else A.b.quaternion.multiplyQuaternions(A.base, _q); A.wrote.copy(A.b.quaternion); }
      else if (A.wrote.w !== 9) { A.b.quaternion.copy(A.base); A.wrote.set(9, 9, 9, 9); }
    } }
  /* what the animation left in the neck, the head and the chest this frame (or last, if it did not run) */
  if (!qeq(n.quaternion, g.wN)) g.bN.copy(n.quaternion);
  if (!qeq(h.quaternion, g.wH)) g.bH.copy(h.quaternion);
  const chest = n.parent, twist = Math.abs(g.cy) > 1e-3 || Math.abs(mcp) + Math.abs(mcy) + Math.abs(mcr) > 1e-3;
  if (!qeq(chest.quaternion, g.wC)) g.bC.copy(chest.quaternion);

  /* the thing itself, as a point of the world */
  let has = false, held = g.held, face = g.face;
  if (g.role === 'page' && g.kind === 'you') { if (s.eye) { _t.copy(s.eye); has = true; } }
  else if (mine && s.look) { _t.copy(s.look); _t.y += 0.1; has = true; face = true; held = true; }
  else if (g.kind === 'view') { const c = G.cam && G.cam.c; if (c) { c.getWorldDirection(_v); const e = h.matrixWorld.elements; _t.set(e[12] + _v.x * 14, e[13] + 0.1 + _v.y * 14, e[14] + _v.z * 14); has = true; } }
  else if (g.bone) { const e = g.bone.matrixWorld.elements; _t.set(e[12], e[13] + g.up, e[14]); has = true; }
  else if (g.has) { _t.copy(g.pt); has = true; }

  /* the head's own turn is added to the animation's, in the neck and the head; and the chest's, where it has one */
  if (twist) { _q.setFromEuler(_eu.set(-mcp, g.cy + mcy, mcr, 'YXZ')); chest.quaternion.multiplyQuaternions(g.bC, _q); g.wC.copy(chest.quaternion); _m1.compose(chest.position, chest.quaternion, _one); _m3.multiplyMatrices(chest.parent.matrixWorld, _m1); }
  else if (g.wC.w !== 9) { chest.quaternion.copy(g.bC); g.wC.set(9, 9, 9, 9); }
  const turned = Math.abs(g.hy) + Math.abs(g.hp) + Math.abs(my) + Math.abs(mhp) + Math.abs(mnp) + Math.abs(mhr) > 1e-4;
  if (turned) { yawPitch(_q, g.hy * 0.4, g.hp * 0.4 + mnp); n.quaternion.multiplyQuaternions(g.bN, _q); g.wN.copy(n.quaternion); yawPitch(_q, g.hy * 0.6 + my, g.hp * 0.6 + mhp); h.quaternion.multiplyQuaternions(g.bH, _q); if (mhr) { _q.set(0, 0, Math.sin(mhr * 0.5), Math.cos(mhr * 0.5)); h.quaternion.multiply(_q); } g.wH.copy(h.quaternion); }
  else if (g.wN.w !== 9) { n.quaternion.copy(g.bN); h.quaternion.copy(g.bH); g.wN.set(9, 9, 9, 9); g.wH.set(9, 9, 9, 9); }

  /* where the thing lies from the head as it now is: across (yaw) and up (pitch), measured from between the eyes */
  let yaw = 0, pitch = 0, dist = 9, baseYaw = 0;
  if (has) {
    if (far && (g.skip = (g.skip + 1) & 3) !== 0) { yaw = g.Ay - g.hy - my; pitch = g.Ap - g.hp - mp; dist = g.dist; }
    else {
      _m1.compose(n.position, n.quaternion, _one); _m2.multiplyMatrices(twist ? _m3 : chest.matrixWorld, _m1); _m1.compose(h.position, h.quaternion, _one); _m3.multiplyMatrices(_m2, _m1);
      /* the points of a face, or a small shift on anything else: a new one every so often, each a small jump */
      if (!far) {
        if (g.t >= g.fixAt) {
          if (face) { const k = rnd(g); g.ox = k < 0.4 ? -0.031 : k < 0.8 ? 0.031 : 0; g.oy = k < 0.8 ? 0 : -0.065; g.fixAt = g.t + (held ? span(g, 0.5, 1.6) : span(g, 0.3, 1.1)); }
          else { g.ox = span(g, -0.012, 0.012); g.oy = span(g, -0.01, 0.01); g.fixAt = g.t + span(g, 0.4, 1.3); }
          g.jump = true;
        }
        const e = _m3.elements, dx = _t.x - e[12], dz = _t.z - e[14], dl = Math.hypot(dx, dz) || 1; _t.x += (-dz / dl) * g.ox; _t.z += (dx / dl) * g.ox; _t.y += g.oy;
      }
      g.fix.copy(_t);
      _v.copy(_t).applyMatrix4(_m2.copy(_m3).invert()); _v.y -= g.ey; _v.z -= g.ez;
      const l = Math.hypot(_v.x, _v.z); dist = Math.hypot(l, _v.y); yaw = Math.atan2(-_v.x, -_v.z); pitch = Math.atan2(_v.y, l || 1e-6);
      g.Ay = yaw + g.hy + my; g.Ap = pitch + g.hp + mp; g.dist = dist;
    }
    /* what is behind cannot be looked at: the look goes to the front until whoever chooses has chosen again */
    if (Math.abs(g.Ay) > 2.2) { has = false; g.dx = 0; g.dy = 0; g.next = Math.min(g.next, g.t + 0.2); }
  }
  if (!has) { g.Ay = g.dx + rig.gaze[0]; g.Ap = g.dy + rig.gaze[1]; yaw = g.Ay - g.hy - my; pitch = g.Ap - g.hp - mp; dist = 9; }

  g.on = has;
  /* the head: left alone for a small turn, late for a larger one and then most of the way; never further round than a neck goes */
  baseYaw = 2 * (Math.atan2(g.bN.y, g.bN.w) + Math.atan2(g.bH.y, g.bH.w));
  /* (a look away is the eyes' alone unless it is a long way) */
  const stir = g.kind === 'away' ? 0.46 : TUNE.headAt;
  if (!g.hmove && (Math.abs(yaw) > stir || Math.abs(pitch) > stir * 0.8)) { g.hmove = true; g.hdel = span(g, TUNE.headLate[0], TUNE.headLate[1]); }
  if (g.hmove) {
    if (g.hdel > 0) g.hdel -= dt;
    else {
      const a = Math.abs(g.Ay), share = held || g.kind === 'speak' ? 0.86 : 0.5 + 0.28 * clamp((a - 0.4) / 0.8, 0, 1);
      g.ty = clamp(g.Ay * share, Math.max(-0.95, -TUNE.neck - baseYaw), Math.min(0.95, TUNE.neck - baseYaw)); g.tp = clamp(g.Ap * (held ? 0.7 : 0.45 + 0.3 * clamp((Math.abs(g.Ap) - 0.3) / 0.5, 0, 1)), -0.6, 0.45);
      if (far) { g.ty = clamp(g.Ay * 0.9, Math.max(-0.95, -TUNE.neck - baseYaw), Math.min(0.95, TUNE.neck - baseYaw)); g.tp = clamp(g.Ap * 0.8, -0.6, 0.45); }
      /* a spring with no bounce in it */
      const w = TUNE.headRate, ay = w * w * (g.ty - g.hy) - 2 * w * g.vy, ap = w * w * (g.tp - g.hp) - 2 * w * g.vp;
      g.vy += ay * dt; g.vp += ap * dt; g.hy += g.vy * dt; g.hp += g.vp * dt;
      if (Math.abs(g.ty - g.hy) < 0.012 && Math.abs(g.tp - g.hp) < 0.012 && Math.abs(g.vy) < 0.05 && Math.abs(g.vp) < 0.05 && Math.abs(g.Ay - g.hy) < TUNE.headAt) { g.hmove = false; g.vy = 0; g.vp = 0; if (Math.abs(g.hy) < 0.013 && Math.abs(g.hp) < 0.013) { g.hy = 0; g.hp = 0; } }
    }
  }
  /* the chest, a little, for the largest turns (not under a cloak, which hangs from where the animation left the shoulders) */
  const whole = g.Ay + baseYaw, ct = g.cloak || far || mine ? 0 : clamp((Math.abs(whole) - 0.95) * 0.35, 0, 0.14) * Math.sign(whole);
  g.cy += (ct - g.cy) * Math.min(1, dt * 3.5); if (Math.abs(g.cy) < 1e-3 && ct === 0) g.cy = 0;

  if (far) { if (!g.wasFar) { g.wasFar = true; m.eyeR.quaternion.set(0, 0, 0, 1); m.eyeL.quaternion.set(0, 0, 0, 1); m.lids.quaternion.set(0, 0, 0, 1); if (g.brow) { g.brow.position.y = g.by0; g.brow.quaternion.set(0, 0, 0, 1); g.browU = g.browT = 0; g.bw = 9; } g.gx = g.gy = 0; g.lid = 0; g.bt = -1; g.jump = true; } return; }
  g.wasFar = false;

  /* the eyes: at the thing, within what an eye can turn. A new thing is a jump: the eye is carried from where it was
     to where it is going in a twentieth to a tenth of a second, and after that it is simply ON the thing, so it follows
     what moves and turns back as the head comes round */
  const ax = clamp(yaw, -REACH.yaw, REACH.yaw), ay = clamp(pitch, -REACH.down, REACH.up);
  g.left = has ? Math.hypot(yaw - ax, pitch - ay) : 0;
  if (g.jump) {
    g.jump = false; g.ex0 = g.gx - ax; g.ey0 = g.gy - ay; const amp = Math.hypot(g.ex0, g.ey0);
    g.sd = clamp(0.045 + 0.09 * amp, TUNE.jump[0], TUNE.jump[1]); g.st = 0;
    if (amp > 0.3 && g.bt < 0 && rnd(g) < 0.4) g.bt = 0;   /* a blink with a large turn of the look */
    if (amp < 0.004) g.st = 1;
  }
  let k = 0; if (g.st < g.sd) { g.st += dt; const u = Math.min(1, g.st / g.sd); k = 1 - u * u * (3 - 2 * u); }
  g.gx = ax + g.ex0 * k; g.gy = ay + g.ey0 * k; g.ax = ax; g.ay = ay;
  /* the two turn in on what is near */
  const verg = has ? Math.atan2(g.ex, Math.max(dist, TUNE.near)) * Math.cos(g.gx) : 0; g.verg = verg;
  yawPitch(m.eyeR.quaternion, g.gx + (m.eyeR.position.x > 0 ? verg : -verg), g.gy);
  yawPitch(m.eyeL.quaternion, g.gx + (m.eyeL.position.x > 0 ? verg : -verg), g.gy);

  /* the lids: a blink now and then, quick down and slower up, sometimes two together; fewer when something holds the
     look and more in talk. Between blinks the upper lid rides with the eye, a little wide for half a second when
     something takes the notice, a little narrow in a fight or against a low sun */
  g.blinkAt -= dt;
  if (g.blinkAt < 0 && g.bt < 0) { g.bt = 0; g.twice = rnd(g) < 0.16; }
  let bl = rig.blink || 0;
  if (g.bt >= 0) {
    if (g.bt === 0) g.blinkAt = held ? span(g, 4, 9) : g.kind === 'speak' || g.kind === 'pair' || rig.talking ? span(g, 1.6, 4.2) : g.wide > 0.3 ? span(g, 3.5, 7) : span(g, 2.6, 7);
    g.bt += dt; bl = Math.max(bl, g.bt < 0.06 ? g.bt / 0.06 : 1 - (g.bt - 0.06) / 0.14);
    if (g.bt > 0.2) { g.bt = -1; if (g.twice) { g.twice = false; g.blinkAt = 0.09; } }
  }
  if (g.wide > 0) g.wide = g.owner && g.owner.bearing ? 0 : Math.max(0, g.wide - dt * 2);   /* (nothing makes the eyes of one with a `bearing` start; Session 3919) */
  g.narrow += (g.narrowTo - g.narrow) * Math.min(1, dt * 4);
  const open = TUNE.awake - (rig.spec && rig.spec.lids || 0) /* (lids that hang a hair lower at rest: the player's; Session 4102) */ + (g.gy > TUNE.lidUp ? g.gy - TUNE.lidUp : g.gy < 0 ? TUNE.lidDown * g.gy : 0) + 0.075 * Math.min(1, g.wide * 2) * clamp(1 + g.gy / 0.3, 0, 1) - 0.085 * g.narrow + mv.lid, lid = open + (g.shut - open) * clamp(bl, 0, 1);
  g.bl = bl;
  /* the brows: a few millimetres. Up when something takes the notice (as the lids widen) and now and then while
     listening in talk, one a little higher than the other some of the time; drawn down at their inner ends on an
     enemy and against a low sun; still otherwise */
  if (g.brow) {
    if (g.wide > 0.5 && g.wasWide <= 0.5) { g.browHold = span(g, 0.5, 1.1); g.btTo = rnd(g) < 0.3 ? span(g, -0.05, 0.05) : 0; }
    g.wasWide = g.wide;
    if ((g.kind === 'speak' || g.kind === 'pair' || g.kind === 'listen') && (g.browAt -= dt) < 0) { g.browAt = span(g, 4, 10); g.browHold = span(g, 0.5, 1); g.btTo = rnd(g) < 0.4 ? span(g, -0.06, 0.06) : 0; }
    if (g.browHold > 0) { g.browHold -= dt; if (g.browHold <= 0) g.btTo = 0; }
    g.buTo = g.browHold > 0 ? TUNE.browUp : -TUNE.browDown * Math.min(1, g.narrow / 0.6);
    const kb = Math.min(1, dt * 11); g.browU += (g.buTo - g.browU) * kb; g.browT += (g.btTo - g.browT) * kb;
    const w = g.browU + g.browT * 7 + mv.bu;   /* (one number that changes when either does) */
    if (Math.abs(w - g.bw) > 2e-5) { g.bw = w; g.brow.position.y = g.by0 + g.browU + mv.bu; g.brow.quaternion.set(0, 0, Math.sin(g.browT * 0.5), Math.cos(g.browT * 0.5)); }
  }
  if (lid !== g.lid) { g.lid = lid; m.lids.quaternion.set(Math.sin(lid * 0.5), 0, 0, Math.cos(lid * 0.5)); }
}

export const Gaze = { AUTO, CENSUS, TUNE, REACH, FACE, HEAD, LOUD, heard, tick: gazeTick };
G.gaze = Gaze;
G.mood = { MOODS, NAMES: MOOD_NAMES, TUNE: MOODTUNE, set: setMood, base: baseMood, feel };
