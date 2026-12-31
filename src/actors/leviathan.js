/* global THREE */
// The Sky Leviathan (Session 3671): the Wind gate's keeper as Michael chose it (26 Dec 2026, DECISION #3184), a fight on
// its test links only (`leviathan`, `leviathan-foot`; the world's flag `leviathan`). Its body is leviathan-body.js, its
// sounds leviathan-sounds.js. It wants nothing of you: it is a thing of the wind, and this is its hall.
//
// The ground is the railed apron before the keeper's ground (`GROUND`): 32 m by 24 m of level stone with the whole hall
// open round three sides of it. The keeper's ground itself is 26 m wide under a low roof, and it could not turn there.
//
// It has the whole of the hall (Session 3709; Michael, 27 Dec 2026, having fought it: "It should move a good bit faster and
// travel further around the area. Also, if it knocks you off or if you get blown out of the way / off the platform, it
// should pursue you ... if it's being hit by ranged attacks a good bit, it should prioritize diving at you"). It goes about
// you wide and fast, and every third time away: down the hall, under the bridges, out of sight, and back (`round`). How it
// finds its way is the foot of this file. Every coming-in is one line past or through you (`e.pass`), wherever you stand:
//   DIVE   stops short, folds its sails, rattles from head to tail, and goes straight through where you stand. Step or
//          roll off the line. Then it is slow, and its sails go by at a sword's height.
//   TAIL   passes at arm's length, draws its tail away from you with a crackle, and lashes it back at head height: roll,
//          crouch away or guard. Its sails go by before it.
//   GUST   hangs before you, takes its breath, and blows you off the stone; or lets its breath go, and draws you off it, under itself. Sprint
//          against it, across it, or get the spire between you. All of it is leviathan-wind.js (Session 3968). It drifts on over you after.
//   GLIDE  swims by, low and slow, and does nothing, unless it is struck three times: then it shrugs, and throws you off.
//   BALL   where there is no room to pass, or nothing else will reach: it hangs where it can see you, draws its breath, and
//          throws a ball of wind. Roll, guard, or get behind something: it bursts on stone, a stride wide.
//   RUSH   back from a run, low over your head at its full pace. It does nothing.
//   CALL   (once it has been down) climbs and sings, and for some seconds the wind goes across the apron, and up, for
//          whoever can glide.
// In the air you are chased: left alone for `air.wait` seconds, then by turns a STOOP, at where you will be if you go on as you
// are (it hits one who flies straight or hangs still, and one who is turning is not there), and a ball that bursts under you and
// sends the air up, to be ridden. It never strikes twice running before you have come down or been given that. One who has the
// glide may be thrown over a rail (`over`) and has their hands back as they go; nobody else can be. The fight is over when you
// are dead or have been out of the hall for eleven seconds (`gone`: on your feet, past either of its doorways), and for nothing else.
// Shot at, it comes: what it has lately taken from afar is counted (`sting`), and past a measure it screams, leaves what it was
// about and dives at whoever did it, its mouth wide before you for as long as its warning lasts, and what goes into it is a telling blow, the best an archer has.
// Six sails. A sail has its own health; two of them gone and it falls (`fall`) along the stone nearest you that will take it, and lies there with
// its skull and the light in its ribs open, which is when it is really hurt; but it answers you from there, whichever side of it you are on
// (leviathan-body.js; Session 3793), and before it falls it is seen to be about to. It rises quicker. After the third fall it has
// no sail left, swims at your own height, and is brought down by whatever strikes it.
//
// What keeps it fair: none of its blows can put one who cannot glide over a rail (`keep`); its wind can, and one who cannot fly is given back by the air below, for a
// price (`borne`, leviathan-wind.js), and nobody who sprints against it is moved; round the apron the air rises for as long as it fights, so one who leaps off and can glide comes back up.
// Rolls are off a stream keyed by its id, a count and the day. All times are the game's own. Every number is a first guess
// but where the entry says it was measured.
import { G } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { LIFTS } from '../game/lifts.js';
import { Zones } from '../world/collide.js';
import { S } from '../game/state.js';
import { clamp, damp, dampAngle, angDelta, lerp, rng, sat, smooth, TAU } from '../core/util.js';
import { throwDown } from './clearing.js';
import { loose } from './taken.js';
import { cry } from './leviathan-sounds.js';
import { GALE, blows, borne, brace, reset as calmWind, seen, which } from './leviathan-wind.js';
import { Apron } from '../world/gateapron.js';
import { comesApart } from '../fx/unmake.js';
import { StoneField } from './stonefield.js';
import { Body, Floor, GR, NODES, SAILS, STEP, bounce, follow, laid, layDown, lying as fightDown, pain, reeling, smart, spine, still, thick, throes } from './leviathan-body.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3();
export const GROUND = { x0: -16, x1: 16, z0: -196, z1: -172, y: 0 };
export const LV = {
  hp: 1400, sail: 57, bone: 0.72, web: 0.55, low: 0.35, falls: 3, down: [10.5, 10.5, 10] /* (8, 7.5 and 7 until it bit back; Session 3793) */, more: 0.13 /* of its health, struck low, brings it down again */, lowDown: 8.5, quick: 0.13,
  lap: { x: 0, z: -166, r: [19, 26], y: [6, 13], v: 17, arc: [0.55, 1.1] }, run: { v: 24, every: 3 /* rounds from one long run to the next */, legs: [1, 2], by: 0.55 /* how likely it is to come back low over your head */ }, bend: 60 /* how hard it can turn: metres a second a second */,
  come: { v: 18, last: 6 }, again: 0.28 /* for each fall it has had, how likely it is to turn and come in again at once */,
  dive: { from: 18, tell: 1.15, v: 24, acc: 70, track: 6, lock: 5.6, r: 1.15, slow: 5.6 }, tail: { off: 3.2, h: 2.15, at: -5.8, tell: 1.0, swing: 0.34, v: 4.5, reach: 5.2 },
  gust: { at: 11.5, h: 3.9, tell: GALE.tell, secs: GALE.secs, stone: 0.4 } /* (its wind itself: leviathan-wind.js) */, glide: { off: 2.3, h: 2.35, v: 4.4, hits: 3 }, rush: { h: 3.9, from: 24, v: 26 }, shrug: { tell: 0.75, r: 3.1 },
  call: { sing: 1.7, secs: 7, push: 4.3 /* (2.3 until Session 3968) */, every: 42 }, rise: { tell: 1.15, r: 3.3 }, gone: 11 /* seconds with you out of its hall, and it lets you go */,
  /* one who is in the air: how long it leaves them after they leave the stone, how long between one thing and the next; a stoop's warning, its pace and how near is a hit */
  air: { wait: 2.2, gap: 3.2, v: [13, 27], tell: 1.0, stoop: 21, r: 1.75 }, ball: { tell: 1.0, v: 20, r: 1.15, burst: 2.3, from: 12 }, gout: { r: 9, rise: 17, tall: 38, secs: 5.5 } /* the air it blows up under a glider */,
  over: { fling: 9, up: 8.6, mp: 24 } /* thrown over a rail, for one who has the glide and this much to glide on */,
  sting: { at: 20, ebb: 0.8, v: 25, gap: 14 /* seconds, from one such dive to the next */, harm: 2.5 /* what that dive does, against any other: at 1, one who stood still and only clicked with a bow, a staff or a wand beat it 13 times of 15, and at this 2 of 20; one who gets out of its way loses nothing (Session 3884) */ } /* so much taken from afar and it comes for whoever did it; what it forgets of it in a second */,
};
const DIVE = { name: 'lv_dive', dmg: 1.9, post: 3, big: true, parry: false, stop: 0.12 }, TAIL = { name: 'lv_tail', dmg: 1.35, post: 2.2, big: true, parry: false, stop: 0.09 }, GUST = { name: 'lv_gust', dmg: 0.75, post: 1, unblockable: true, parry: false, stop: 0.04 }, SHRUG = { name: 'lv_shrug', dmg: 1.1, post: 2, big: true, unblockable: true, parry: false, stop: 0.08 }, RISE = { name: 'lv_rise', dmg: 0.8, post: 2, big: true, unblockable: true, parry: false, stop: 0.06 };
const STUNG = () => ({ ...DIVE, dmg: DIVE.dmg * LV.sting.harm });
const STOOP = { name: 'lv_stoop', dmg: 1.05, post: 1, unblockable: true, parry: false, stop: 0.1 }, BALL = { name: 'lv_ball', dmg: 1.1, post: 2, big: true, parry: false, stop: 0.08 };
const OVER = { fling: 6, up: 4.2, lie: 0.5, rise: 0.8 }, AWAY = { fling: 5, up: 3.8, lie: 0.4, rise: 0.75 };
/* its row in KINDS (actors/foes.js) */
export const LEVIATHAN = { hp: LV.hp, power: 28, posture: 1e9, armor: 0.7, poise: 1, radius: 0.5, height: 2, mass: 60, walk: 4, run: 8, fight: 6, turn: 3, sight: 60, leash: 200, keep: 4, gap: [1, 2], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'lv_end', bloodless: true, metal: false, name: 'The Sky Leviathan', unique: true, loot: [['ember', 1, 5]], gold: [0, 0], think: null };
export const LEVIATHAN_ROW = { id: 'leviathan:0', kind: 'leviathan', zone: 'gate', x: 0, z: -176, y: 0, yaw: 0 };

// ---- where it may go
const inside = (x, z, pad = 0) => x > GROUND.x0 + pad && x < GROUND.x1 - pad && z > GROUND.z0 + pad && z < GROUND.z1 - pad;
const onGround = (o) => (inside(o.pos.x, o.pos.z, -0.6) || (Math.abs(o.pos.x) < 13 && o.pos.z < -196 && o.pos.z > -199)) && o.pos.y > -1.5 && o.pos.y < 9;
/* how low its middle line may be there: clear of the stone, and over the rail and what is beyond it */
const least = (x, z) => { const d = Math.min(x - GROUND.x0, GROUND.x1 - x, GROUND.z1 - z); return lerp(2.45, 1.25, smooth(0.9, 3.2, d)); };
/* the hall, all of it: every stair, bridge and tower, its floor, and the ledge. Past the doors, or in one of the rooms off it, is out of it */
const inHall = (o) => Math.abs(o.pos.x) < 52.5 && o.pos.z > -199 && o.pos.z < -56 && o.pos.y > -48;
/* out of it: on your feet well inside the keeper's ground, or well up the passage. Its two doorways are not out, nor is anywhere in the air */
const gone = (o) => !!o.grounded && !inHall(o) && (o.pos.z < -207 || (o.pos.z > -44 && o.pos.y < 30));
const under = (x, y, z) => Zones.gate.groundAt(x, z, y + 0.4);
const base = (o) => (o.grounded ? o.pos.y : under(o.pos.x, o.pos.y, o.pos.z));
/* in the air, and not for a jump's length */
const aloft = (o) => { if (o.grounded || o.dead) return false; const h = o.pos.y - base(o); return h > 3.5 || (o.gliding && h > 1.5); };
/* whether there is level stone all round, enough to be blown along */
const broad = (o) => { const y = base(o); if (Math.abs(y) < 1 && inside(o.pos.x, o.pos.z, -0.6)) return true; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = o.pos.x + Math.cos(a) * 5.5, z = o.pos.z + Math.sin(a) * 5.5; if (Math.abs(under(x, y + 1, z) - y) > 1.2) return false; } return true; };
/* as low as it may be over a place and no lower than y: over the rail and the stone, and up a stair as the stair goes. null where it cannot be at all */
function lowest(x, y, z, gy, r) {
  if (Math.abs(gy) < 1 && Math.abs(x) < 19 && z < GROUND.z1 + 16) { const q = Math.max(y, least(x, z)); if (clear(x, q, z, r)) return q; }
  const g = Zones.gate.ground(x, z); if (g > y - 1.25 && g < gy + 11) y = g + 1.25;
  for (let k = 0; k < 9; k++) { if (clear(x, y, z, r) && clear(x, y - 0.6, z, 0.3)) return y; y += 0.4; } return null;
}

// ---- the line it swims. Its head is moved; everything behind follows where the head has been
function lay(e, x, y, z, dx, dz) { e.head.set(x, y, z); e.trail.length = 0; for (let i = 150; i >= 0; i--) e.trail.push(x - dx * i * 0.15, y, z - dz * i * 0.15); e.dir.set(dx, 0, dz); }
function moveTo(e, x, y, z) {
  const T = e.trail, n = T.length, lx = T[n - 3], ly = T[n - 2], lz = T[n - 1], dx = x - lx, dy = y - ly, dz = z - lz, l = Math.hypot(dx, dy, dz); const k = Math.floor(l / 0.15);
  for (let i = 1; i <= k; i++) { const u = i * 0.15 / l; T.push(lx + dx * u, ly + dy * u, lz + dz * u); } if (T.length > 3 * 150) T.splice(0, T.length - 3 * 130);
  if (l > 0.02) { _a.set(x - e.head.x, y - e.head.y, z - e.head.z); if (_a.lengthSq() > 1e-7) e.dir.lerp(_a.normalize(), 0.5).normalize(); } e.head.set(x, y, z);
}
/* a point so far behind the head */
function behind(e, d, o) { const T = e.trail; let ax = e.head.x, ay = e.head.y, az = e.head.z; for (let i = T.length - 3; i >= 0; i -= 3) { const dx = T[i] - ax, dy = T[i + 1] - ay, dz = T[i + 2] - az, l = Math.hypot(dx, dy, dz); if (l >= d) { const u = l > 1e-6 ? d / l : 0; return o.set(ax + dx * u, ay + dy * u, az + dz * u); } d -= l; ax = T[i]; ay = T[i + 1]; az = T[i + 2]; } return o.set(ax, ay, az); }
/* a smooth way from where it is through these points, as a table of them a quarter metre apart */
function way(e, pts) {
  const c = new THREE.CatmullRomCurve3([behind(e, 3, new V3()), e.head.clone(), ...pts.map((p) => new V3(...p))], false, 'centripetal'), N = pts.length + 1, n = N * 26, out = [e.head.clone()]; let last = out[0], got = 0;
  for (let i = 1; i <= n; i++) { const q = c.getPoint(lerp(1 / N, 1, i / n)), l = q.distanceTo(last); let from = last; got += l; while (got >= 0.25) { got -= 0.25; out.push(q.clone().lerp(from, l > 0 ? got / l : 0)); } last = q; } out.push(last.clone()); return out;
}
const wayClear = (w, r = 0.7) => { for (let i = 0; i < w.length; i += 5) { const q = w[i]; if (!roomy(q.x, q.y, q.z, r)) return false; } return true; };
/* how sharp the sharpest turn of a way is, in its first `l` metres: the most it goes round in three of them */
const sharp = (w, l = 30) => { let m = 0; for (let i = 0, n = Math.min(w.length - 13, l * 4); i < n; i += 2) { _a.subVectors(w[i + 4], w[i]); _b.subVectors(w[i + 12], w[i + 8]); if (_a.lengthSq() > 1e-4 && _b.lengthSq() > 1e-4) m = Math.max(m, _a.angleTo(_b)); } return m; };
/* and that with the turn it sets out by: how far round its head is asked to go at once, which no two pieces of the way itself can say. One that went back the way it had come counted as straight, and it went through its own neck (Session 3928) */
const turns = (e, w, l) => { _a.subVectors(w[Math.min(3, w.length - 1)], w[0]); const out = _a.lengthSq() > 1e-6 ? _a.angleTo(e.dir) : 0; return Math.max(out, sharp(w, l)); };   /* (`sharp` writes over _a) */
/* hurt, it comes about in a wide turn and not on the spot: nothing first, or a turn to its left or its right, or straight on a little (Session 3834) */
const abouts = (e) => { const h = e.head, l = Math.hypot(e.dir.x, e.dir.z) || 1, x = e.dir.x / l, z = e.dir.z / l, at = (a, b) => [h.x + x * a - z * b, h.y - 0.05 * a, h.z + z * a + x * b]; return [[], [at(4, 0)], ...[1, -1].flatMap((s) => [[at(3, 0.6 * s), at(6, 4.5 * s)], [at(3, 0.4 * s), at(6.5, 4.5 * s), at(3, 9 * s)]])]; };
/* a way with no corner in it tighter than its body could follow (`R` metres): one that has such a corner is swum as one that long would
   swim it, coming round toward the line until it lies on it again; the rest, and any other way, is left as it was. null: no room to */
function rounded(e, w, R = 3.4, girth = e.state === 'fall' ? 0.7 : 1.15) {
  /* (the girth is room for its ribs, not its skull alone; one that falls takes what room there is) */
  _a.subVectors(w[Math.min(3, w.length - 1)], w[0]); if (w.length < 16 || ((_a.lengthSq() < 1e-6 || _a.angleTo(e.dir) < 0.9) && sharp(w, 1e9) < 1.5)) return w;
  const d = e.dir.clone().normalize(), p = w[0].clone(), out = [p.clone()], x = new V3(), t = new V3(), most = 0.25 / R; let i = 0;
  for (let n = 0; n < 1200; n++) {
    let b = 1e9, bi = i; for (let k = i; k <= Math.min(w.length - 1, i + 14); k++) { const q = w[k].distanceToSquared(p); if (q < b) { b = q; bi = k; } } i = Math.max(i, bi); if (i >= w.length - 9) { if (b > 1) return null; for (let k = i + 1; k < w.length; k++) out.push(w[k]); return out; }
    t.subVectors(w[Math.min(w.length - 1, i + 9)], p); const l = t.length(); if (l > 1e-4) t.divideScalar(l); else t.copy(d); const g = d.angleTo(t); if (g > 1e-4) { x.crossVectors(d, t); if (x.lengthSq() < 1e-6) x.set(0, 1, 0); d.applyAxisAngle(x.normalize(), Math.min(g, most)); } p.addScaledVector(d, 0.25); if (!roomy(p.x, p.y, p.z, girth)) return null; out.push(p.clone());
  }
  return null;
}
const swim = (e, w, straight_ = false) => { e.way = eased((!straight_ && rounded(e, w)) || w); e.s = 0; };
/* a way by these points through the whole hall: round whatever stands between one and the next. It sets out the way it is going. `strict`: a point that is a long way round is left out */
function fly(e, pts, strict) {
  const out = [], h = e.head; let p = h.clone(); for (const l of [7, 4]) { const q = new V3(h.x + e.dir.x * l, h.y + e.dir.y * l * 0.6, h.z + e.dir.z * l); if (straight(h, q, 0.9)) { out.push(q); p = q; break; } }
  for (const t of pts) { const q = room(t); if (!q || q.distanceTo(p) < 1.5) continue; const r = route(p, q); if (!r) continue; if (strict) { let l = 0, a = p; for (const c of r) { l += a.distanceTo(c); a = c; } if (l > 12 + 1.4 * p.distanceTo(q)) continue; } out.push(...r); p = q; }
  /* no way to any of it: on a little if there is room, and if not, back to the nearest open place, however far it has got out. (It only ever went on, until
     Session 3834, and where it had come up to a wall it went on through it and out of its hall for good) */
  if (!out.length) { const q = h.clone().addScaledVector(e.dir, 1), n = straight(h, q) && near(h) >= 0 ? -1 : near(h, NZ); out.push(n < 0 ? q : new V3(xOf(n), yOf(n), zOf(n))); }
  /* (the way was found clear in straight lines, and the curve through its corners may not be: then it is swum as it was found, its corners rounded where there is room) */
  const w = way(e, out.map((q) => [q.x, q.y, q.z])); if (wayClear(w, 0.9)) return swim(e, w);
  const line = [h.clone()]; let a = line[0]; for (const b of out) { const l = a.distanceTo(b), n = Math.max(1, Math.round(l / 0.25)); for (let i = 1; i <= n; i++) line.push(a.clone().lerp(b, i / n)); a = b; }
  for (const [R, g] of [[3.4, 1.15], [2.4, 1.15], [3.4, 0.9], [2.4, 0.9], [1.7, 0.9]]) { const v = rounded(e, line, R, g); if (v && v !== line) return swim(e, v, true); }
  /* no room to round it: whichever of these is least in the stone, the curve or one held to the line by points close along it */
  const cost = (v) => { let n = 0; for (let i = 0; i < v.length; i += 2) if (!roomy(v[i].x, v[i].y, v[i].z, 1)) n++; return n; }; let best = w, least_ = cost(w);
  for (const gap of [16, 8]) { const v = way(e, line.filter((q, i) => i && (i % gap === 0 || i === line.length - 1)).map((q) => [q.x, q.y, q.z])), c = cost(v); if (c < least_) { best = v; least_ = c; } } swim(e, best, true);
}
/* as fast as the turn before it can be taken */
function held(e, v) { const w = e.way; if (!w) return v; const i = Math.min(Math.floor(e.s), w.length - 1), a = w[Math.min(i + 6, w.length - 1)], b = w[Math.min(i + 22, w.length - 1)], c = w[Math.min(i + 38, w.length - 1)]; _a.subVectors(b, a); _b.subVectors(c, b); if (_a.lengthSq() < 1 || _b.lengthSq() < 1) return v; const th = _a.angleTo(_b); return th < 0.05 ? v : Math.min(v, Math.max(7, Math.sqrt(LV.bend * 4 / th))); }
/* along the way it has, at the pace it has; true when it has come to its end */
function along(e, dt) { const w = e.way; if (!w) return true; e.s += e.v * dt / 0.25; const i = Math.min(Math.floor(e.s), w.length - 1), q = w[i], r = w[Math.min(i + 1, w.length - 1)], u = e.s - i; moveTo(e, lerp(q.x, r.x, sat(u)), lerp(q.y, r.y, sat(u)), lerp(q.z, r.z, sat(u))); if (e.s < w.length - 1) return false; e.way = null; return true; }

// ---- what it does
const quick = (f) => 1 + LV.quick * Math.min(3, f.lv.falls);
const roll = (f, k) => rng(k + ':' + f.id + ':' + (++f.lv.n) + ':' + S.w.day);
const sails = (e) => e.sail.reduce((n, h) => n + (h > 0 ? 1 : 0), 0);
const to = (e, k) => { e.state = k; e.t = 0; e.did = false; e.said = false; };
/* what follows a coming-in: a round; or, the angrier it is, another, with no round between, but never three */
function after(f, tg) { const e = f.lv; if (e.falls && !e.again && tg && inHall(tg) && !aloft(tg) && roll(f, 'again')() < LV.again * Math.min(3, e.falls)) { e.again = true; choose(f, tg); if (e.state !== 'round') return; } e.again = false; round(f, tg); }
/* where its long runs go: the ends of the hall high and low, under the great viaduct, round the spire, over the hung bridge and under it, up into the vault */
const FAR = [[0, 22, -76], [8, 2, -94], [28, -30, -122], [-30, -36, -134], [-10, -30, -112], [2, -32, -160], [30, 34, -118], [-8, 40, -130], [-25, 12, -132], [-25, 44, -126], [34, 6, -168], [-6, 52, -92], [30, -34, -80], [-14, 26, -96]].map((q) => new V3(...q));
/* a round: from where it is, about where you are, the way it is already going, wide. And every so often a run: away down the hall, out of sight, and back */
function round(f, tg = G.player) {
  const e = f.lv, C = LV.lap, R = roll(f, 'round'), on = tg && inHall(tg) ? tg : null, gy = on ? base(on) : 0, home = !on || Math.abs(gy) < 1.5 && inside(on.pos.x, on.pos.z, -1), cx = home ? C.x : lerp(on.pos.x, 0, 0.35), cz = home ? C.z : lerp(on.pos.z, -128, 0.3);
  e.laps++; e.pass = null; const pts = [];
  if (e.laps % LV.run.every === 2 && f.ai === 'fight') {
    const seen = FAR.filter((q) => q.distanceTo(e.head) > 34), n = R.pick(LV.run.legs); let at = e.head; for (let i = 0; i < n; i++) { const c = seen.filter((q) => !pts.includes(q) && q.distanceTo(at) > 26); if (!c.length) break; at = R.pick(c); pts.push(at); }
    if (pts.length) { fly(e, pts); e.from = e.head.clone(); return to(e, 'run'); }
  }
  const a0 = Math.atan2(e.head.z - cz, e.head.x - cx), s = -Math.sin(a0) * e.dir.x + Math.cos(a0) * e.dir.z >= 0 ? 1 : -1, arc = R.range(...C.arc) * (e.rest ? 1 : 0.8), h = gy + R.range(...C.y) - (6 - sails(e)) * 0.4, rr = R.range(...C.r);
  for (let u = 0.45; u <= arc + 0.45; u += 0.45) { const a = a0 + s * u; pts.push(new V3(clamp(cx + Math.cos(a) * rr, -46, 46), clamp(h + 2.5 * Math.sin(u * 2 + e.n), -42, 56), clamp(cz + Math.sin(a) * rr, -190, -62))); }
  fly(e, pts, true); to(e, 'round');
}
/* the height of a coming-in at `D` metres before its mark (less than nothing: past it), over the stone you stand on */
const drop = (P, D) => P.gy + (D > 0 ? lerp(P.h, P.y0, smooth(1.5, P.from * 0.85, D)) : lerp(P.h, P.y1, smooth(-P.stay, -P.stay - 11, D)));
/* how far past you a coming-in must be able to go, and how far it goes if it can */
const PAST = { dive: [-7.5, -15], glide: [-8.5, -16], tail: [-13, -19], gust: [-8.5, -15], rush: [-7.5, -15] };
/* where a coming-in would start from: of the ways through the mark the nearest to hand that is clear from end to end,
   and before one's eyes rather than behind them */
function comeIn(f, tg, k, sting = false) {
  const e = f.lv, M = LV[k], off = M.off || 0, from = k === 'gust' ? M.at + 3 : k === 'dive' ? LV.dive.from + 1 : k === 'rush' ? M.from : 12, R = roll(f, 'way'), yaw = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, list = [], live = (s) => e.sail.reduce((n, h, i) => n + (h > 0 && (i < 3) === (s < 0) ? 1 : 0), 0);   /* it goes by with a side toward you that has something left to strike */
  const gy = base(tg), home = Math.abs(gy) < 1 && inside(tg.pos.x, tg.pos.z, -0.6), px = home ? clamp(tg.pos.x, GROUND.x0 + 1, GROUND.x1 - 1) : tg.pos.x, pz = home ? clamp(tg.pos.z, GROUND.z0 + 1.5, GROUND.z1 - 1) : tg.pos.z, [must, most] = PAST[k], top = off ? gy + M.h + 1.1 : 1e9;
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU, dx = Math.cos(a), dz = Math.sin(a), P = { k, dx, dz, gy, h: M.h || 1.45, y0: k === 'gust' ? 4.6 : k === 'rush' ? 8 : 6.2, y1: k === 'rush' ? 11 : 6.4, stay: k === 'gust' ? 3 : k === 'dive' ? 5 : k === 'rush' ? 3 : 7, from, off: 0, want: off, D: from, u: 0, end: most, sting };
    let ok = true, L = true, Q = true;
    for (let D = from; D > -13 && ok; D -= 1.5) {
      const x = px - dx * D, z = pz - dz * D, y = drop(P, D), r = D > 0 ? 0.75 : 0.5; if (D > 6 || !off) ok = lowest(x, y, z, gy, r) !== null; else { const low = (s) => { const q = lowest(x - dz * off * s, y, z + dx * off * s, gy, 0.7); return q !== null && (Math.abs(D) > 3.5 || q <= top); }; if (L && !low(1)) L = false; if (Q && !low(-1)) Q = false; ok = L || Q; }
      if (!ok && D < must) { ok = true; P.end = D + 1.5; if (off && !L && !Q) L = Q = true; break; }   /* it has gone far enough by, and turns away before what is there */
    }
    if (!ok) continue; P.side = L && Q ? (live(1) === live(-1) ? (R() < 0.5 ? 1 : -1) : live(1) > live(-1) ? 1 : -1) : L ? 1 : -1;
    const sx = px - dx * from, sz = pz - dz * from, vx = sx - e.head.x, vz = sz - e.head.z, l = Math.hypot(vx, vz) || 1, look = Math.abs(angDelta(yaw, Math.atan2(-(sx - tg.pos.x), -(sz - tg.pos.z))));
    const turn = 2 - (vx / l * e.dir.x + vz / l * e.dir.z) - (vx / l * dx + vz / l * dz); list.push([l / 14 + turn * 1.1 + look * (sting ? 1.6 : 0.8) + (l < 5 ? 3 : 0) + (off && sails(e) && !live(P.side) ? 2.5 : 0) + R() * 0.8, P, sx, sz]);
  }
  list.sort((p, q) => p[0] - q[0]); let far = null;
  for (let i = 0; i < Math.min(6, list.length); i++) {
    const [, P, sx, sz] = list[i], y = lowest(sx, gy + P.y0, sz, gy, 0.75); if (y === null) continue; const S0 = new V3(sx, y, sz), pts = []; for (const b of [9, 5]) { const q = new V3(sx - P.dx * b, y + b * 0.16, sz - P.dz * b); if (clear(q.x, q.y, q.z, 1) && straight(q, S0, 0.7)) { pts.push(q); break; } } pts.push(S0);
    fly(e, pts); if (e.way[e.way.length - 1].distanceTo(S0) > 2.5) continue; if (e.way.length * 0.25 > 16 + 1.4 * S0.distanceTo(e.head)) { if (!far || e.way.length < far[0].length) far = [e.way, P]; continue; } e.pass = P; to(e, 'near'); return true;
  }
  if (far) { swim(e, far[0]); e.pass = far[1]; to(e, 'near'); return true; }
  return false;
}
/* along that line: the mark is followed sideways until it is nearly there, and then is wherever it was */
function ride(f, tg, dt) {
  const e = f.lv, P = e.pass, lx = -P.dz, lz = P.dx; if (!P.set) { const m = tg || { pos: { x: e.head.x + P.dx * P.from, z: e.head.z + P.dz * P.from } }; P.mx = m.pos.x; P.mz = m.pos.z; P.D = (P.mx - e.head.x) * P.dx + (P.mz - e.head.z) * P.dz; P.set = true; P.lat = (e.head.x - P.mx) * lx + (e.head.z - P.mz) * lz; }
  const lock = P.k === 'dive' ? LV.dive.lock : 2.5; if (tg && P.D > lock && inHall(tg) && !aloft(tg)) { const D0 = P.D, g = base(tg); if (Math.abs(g - P.gy) < 7) { P.gy = damp(P.gy, g, 7, dt); P.mx = tg.pos.x; P.mz = tg.pos.z; P.D = Math.max((P.mx - e.head.x) * P.dx + (P.mz - e.head.z) * P.dz, Math.min(D0, lock)); P.lat = (e.head.x - P.mx) * lx + (e.head.z - P.mz) * lz; } }
  const step = e.v * dt; P.D -= step; const w = P.side * P.want - P.lat, m = (P.k === 'dive' ? LV.dive.track * (P.D > lock ? 1 : 0) : Math.max(2.5, e.v * 0.6)) * dt, s = clamp(w, -m, m); P.lat += s;
  const x = e.head.x + P.dx * step + lx * s, z = e.head.z + P.dz * step + lz * s, q = drop(P, P.D), y = lowest(x, q, z, P.gy, 0.5) ?? q; if (P.D < -6 && P.end < P.D && !clear(e.head.x + P.dx * 3, y, e.head.z + P.dz * 3, 0.6)) P.end = P.D; moveTo(e, x, e.head.y + clamp(y - e.head.y, -11 * dt - step * 0.7, 9 * dt + step * 0.7), z);
}
const pace = (e, v, dt, a = 12) => { e.v += clamp(v - e.v, -a * dt, a * dt); };

// ---- what its blows do to you
/* the way a body is thrown. One who has the glide, and what it takes to use it, may go over the rail (`LV.over`) and is let go
   there with the use of their hands; nobody else does: the throw is turned to where there is stone to come down on, and
   they are held to it while they are in the air (`keep`) */
const canSave = (o) => !!o.canGlide && o.mp > LV.over.mp && o.hp > o.hpMax * 0.22;
function flung(f, o, kx, kz, T, over) {
  const y = base(o), drops = (dx, dz, d, by) => under(o.pos.x + dx * d, y + 1, o.pos.z + dz * d) < y - by, e = f.lv;
  /* near an edge the blow finds it: the way it throws is turned as far as it must be, within reason, to where there is nothing underfoot */
  if (over && canSave(o)) for (const r of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) { const a = Math.atan2(kz, kx) + r, x = Math.cos(a), z = Math.sin(a); if (!drops(x, z, 5, 7) || !clear(o.pos.x + x * 2.5, y + 1.9, o.pos.z + z * 2.5, 0.4) || !clear(o.pos.x + x * 5, y + 1.9, o.pos.z + z * 5, 0.4)) continue; throwDown(o, f, x, z, { ...T, ...LV.over }); e.held = null; e.over = o; e.nextAir = G.t + LV.air.wait + 1.2; return; }
  const a0 = Math.atan2(kz, kx); for (const r of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI]) { const x = Math.cos(a0 + r), z = Math.sin(a0 + r); if (drops(x, z, 2.5, 1.8) || drops(x, z, 5, 3.4) || !clear(o.pos.x + x * 2, y + 1, o.pos.z + z * 2, 0.4)) continue; kx = x; kz = z; break; }
  throwDown(o, f, kx, kz, T); e.held = o; e.heldAt = { x: o.pos.x, y: o.pos.y, z: o.pos.z };
}
function hits(f, o, def, x, y, z, fx, fz, T, over = false) { const a = { n: ++f.swingN, charge: 1 }, r = strike(f, o, def, a, _d.set(x, y, z).clone(), fx, fz); if (r === 'hit' && !o.dead && T) { const kx = o.pos.x - fx, kz = o.pos.z - fz, l = Math.hypot(kx, kz) || 1; flung(f, o, kx / l, kz / l, T, over); } return r; }
function keep(f) {
  const e = f.lv, v = e.over; if (v) { if (!v.down || v.dead) e.over = null; else if (v.down.phase === 'thrown' && under(v.pos.x, v.pos.y, v.pos.z) < v.pos.y - 5) { const { x, y, z } = v.vel; loose(v, f); v.vel.set(x, y, z); v.softFall = false; v.airT = 0.3; e.over = null; } }
  const o = e.held; if (!o) return; if (!o.down || o.dead) { e.held = null; return; } const p = o.pos, q = e.heldAt; if (under(p.x, p.y, p.z) < p.y - 3) { p.x = q.x; p.z = q.z; if (p.y < q.y) p.y = q.y; } else { q.x = p.x; q.y = Math.min(q.y, p.y); q.z = p.z; }
}
/* whom it can reach */
const marks = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone && !(f.lv.bo && o === G.player)) /* (nor one the air has hold of) */;
const nearest = (f, o, from = 0, till = NODES - 1) => { let b = 1e9, at = 0; for (let j = from; j <= till; j++) { const q = f.lv.body.p[j], d = Math.hypot(q.x - o.pos.x, q.z - o.pos.z) - thick(j * STEP); if (d < b) { b = d; at = j; } } return [b, at]; };
function burst(f, def, r) { const e = f.lv; G.cam?.shake(0.35); for (const o of marks(f)) { const [d, j] = nearest(f, o, 0, 13), q = e.body.p[j]; if (d < r && Math.abs(q.y - o.pos.y - 1) < 3.2) hits(f, o, def, o.pos.x, o.pos.y + 1, o.pos.z, q.x, q.z, AWAY); } if (G.fx && !G.noDraw) for (let j = 0; j < 14; j += 2) { const q = e.body.p[j]; G.fx.burst(q, [0.5, 0.9, 1.5], 7, 7, 0.08); } }

// ---- the wind: asked by game/play.js each frame, as the wisps' is (actors/wisp.js), for as long as it fights
const out = { x: 0, z: 0 }; let master = null, was;
function wind(p, dt) {
  const f = master, e = f && f.lv; out.x = out.z = 0; if (!e || f.dead || f.ai !== 'fight' || p.dead) return null;
  const up = borne(e, p, GROUND, RIM, dt, f); if (p.down) return null; if (up) { brace(e, p, dt); return up; }
  if (e.windT > 0 && onGround(p) && p.grounded) { const v = LV.call.push * sat(e.windT) * (p.block ? 0.5 : 1); out.x += Math.cos(e.windA) * v; out.z += Math.sin(e.windA) * v; }
  /* the hall breathes out of the keeper's ground while it is awake: you are carried back to the apron, not shut out of it */
  if (p.pos.z < -197 && p.pos.z > -262 && Math.abs(p.pos.x) < 14) out.z += 4.6 * sat((-197 - p.pos.z) / 2);
  const v = blows(e, p, dt, out); brace(e, p, dt); return v;
}
const _way = { x: 0, z: 0.9 };   /* out over the hall, as its wind goes */
const RIM = [[23, -185], [22, -168], [8, -163], [-8, -163], [-22, -168]];
function wake(f) { if (master === f) return; forget(); const Z = Zones.gate; was = Z.air; Z.air = wind; master = f; f.lv.rim = RIM.map(([x, z], i) => { const l = { id: 'leviathan:rim:' + i, zone: 'gate', room: true, air: true, x, z, r: 8, base: -44, tall: 62, rise: 15, core: 0.8, hold: 30 }; LIFTS.push(l); return l; }); }
function hush(f) { const e = f.lv; calmWind(e); for (const l of [...(e.rim || []), ...(e.up ? [e.up] : []), ...(e.gout ? [e.gout] : [])]) { const i = LIFTS.indexOf(l); if (i >= 0) LIFTS.splice(i, 1); } e.rim = e.up = e.gout = null; e.balls.length = 0; if (master === f) { Zones.gate.air = was; was = undefined; master = null; } }
function windUp(f, on) { const e = f.lv; if (on && !e.up) { e.up = { id: 'leviathan:up', zone: 'gate', room: true, air: true, x: 0, z: -180, r: 13, base: -4, tall: 17, rise: 13, core: 0.85, hold: 20 }; LIFTS.push(e.up); } else if (!on && e.up) { const i = LIFTS.indexOf(e.up); if (i >= 0) LIFTS.splice(i, 1); e.up = null; } }

// ---- its mind
const fresh = () => ({ state: 'idle', t: 0, did: false, said: false, n: 0, laps: 0, v: 5, rest: 0, last: null, falls: 0, lowAt: 0, sail: new Array(SAILS).fill(LV.sail), torn: new Array(SAILS).fill(0), pass: null, way: null, s: 0, blow: 0, pressed: 0, felt: 0, windT: 0, windA: 0, callT: 0, away: 0, inPass: 0, shrugT: 0, bend: 0, u0: 0, part: 'bone', partT: -1, pick: -1, pickT: -9, hx: 0, hy: 0, hz: 0, held: null, over: null, al: false, offT: -9, landT: -9, nextAir: 0, airK: 'stoop', airHit: false, plan: 0, balls: [], gout: null, goutT: 0, sting: 0, stung: false, stungT: -99, strip: null, fallS: 1, lie: still(), push: Array.from({ length: NODES }, () => new V3()), ga: null, nextGa: undefined, lastGap: 0, gaCount: 0, laid: -9, wince: null, lurch: 0, thudT: -9, slid: true, nearD: 1e9, passT: -9, farT: 0, ranFar: false });
const open = (f) => { const s = f.lv.state; return s === 'down' || (s === 'fall' && f.lv.landed); };
/* it has come for whoever was shooting at it, and hangs before them with its mouth wide: its skull is laid bare for so long */
const gaping = (f) => { const e = f.lv, P = e.pass; return e.state === 'dive' && !e.did && !!P && P.sting; };
const spent = (f) => f.lv.falls >= LV.falls || !sails(f.lv);   /* no sail left: it swims low */
const busy = (e) => ['reel', 'fall', 'down', 'rise'].includes(e.state);
function choose(f, tg) {
  const e = f.lv, R = roll(f, 'pick'); if (!tg || (!inHall(tg) && (gone(tg) || aloft(tg)))) return round(f, tg); if (!inHall(tg)) { e.stung = false; e.sting = 0; return spit(f, tg); } if (aloft(tg)) return hunt(f);
  const low = spent(f), home = onGround(tg), wide = home || broad(tg);
  if (e.stung) { e.stung = false; e.sting = 0; e.inPass = 0; if (comeIn(f, tg, 'dive', true)) { e.last = 'dive'; e.firstDive = true; cry('lv_wrath', e.head, 1); return; } return spit(f, tg); }
  const bag = low ? ['dive', 'glide', 'tail', 'glide'] : home ? ['dive', 'glide', 'tail', 'gust', 'dive'] : wide ? ['dive', 'glide', 'tail', 'gust', 'ball', 'dive'] : ['dive', 'glide', 'ball', 'tail', 'dive']; let k = e.n < 3 && !e.falls ? 'glide' : !e.firstDive ? 'dive' : home && !low && !e.firstGust ? 'gust' /* its wind is met in every fight (Session 3968) */ : R.pick(bag.filter((q) => q !== e.last));
  if (!low && home && e.falls && G.t - e.callT > LV.call.every) k = 'call';
  if (k === 'call') { e.callT = G.t; e.last = k; swim(e, way(e, (() => { const C = { x: 0, z: -176 }, a0 = Math.atan2(e.head.z - C.z, e.head.x - C.x), s = -Math.sin(a0) * e.dir.x + Math.cos(a0) * e.dir.z >= 0 ? 1 : -1; return [0.5, 1, 1.5, 2].map((u) => [C.x + Math.cos(a0 + s * u) * 13, 7 + u * 3.2, C.z + Math.sin(a0 + s * u) * 13]); })())); return to(e, 'call'); }
  e.inPass = 0; if (k === 'ball') { e.last = k; return spit(f, tg); }
  /* whatever will go where you stand: there is no corner of its hall it cannot reach you in, one way or another */
  for (const q of [k, ...(k === 'dive' ? ['glide'] : ['dive', 'glide'])]) if (comeIn(f, tg, q)) { e.last = q; if (q === 'dive') e.firstDive = true; if (q === 'gust') e.firstGust = true; return; }
  return spit(f, tg);
}
/* a ball of wind: it takes up a place from which it can see you, draws its breath, and lets go */
function spit(f, tg) {
  const e = f.lv, B = LV.ball, tx = tg.pos.x, ty = tg.pos.y + 1.1, tz = tg.pos.z; let best = null;
  for (const r of [B.from, B.from - 4, B.from + 6]) for (const h of [3.5, 7, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r, y = ty + h; if (!clear(x, y, z, 1) || !Zones.gate.sight(x, y, z, tx, ty, tz)) continue; const vx = x - e.head.x, vz = z - e.head.z, l = Math.hypot(vx, y - e.head.y, vz) || 1, c = l + 8 * (1 - (vx * e.dir.x + vz * e.dir.z) / l) + 6 * (1 + (vx * (x - tx) + vz * (z - tz)) / (l * r)); if (!best || c < best[0]) best = [c, x, y, z]; }
  if (!best) return round(f, tg); fly(e, [new V3(best[1], best[2], best[3])]); e.pass = null; to(e, 'aim');
}
/* off after one who is in the air */
function hunt(f) { const e = f.lv; e.pass = null; e.blow = 0; e.bend = 0; e.u0 = 0; e.ox = undefined; if (e.up) { windUp(f, false); e.windT = 0; } e.plan = 0; to(e, 'chase'); }
/* a place in the air near one who flies: beside and over them, or, about to stoop, out ahead */
function beside(e, tg, ahead) { const v = tg.vel, l = Math.hypot(v.x, v.z), fx = l > 2 ? v.x / l : tg.fx, fz = l > 2 ? v.z / l : tg.fz, s = (e.head.x - tg.pos.x) * -fz + (e.head.z - tg.pos.z) * fx >= 0 ? 1 : -1; return ahead ? new V3(tg.pos.x + fx * 15 - fz * s * 7, tg.pos.y + 4, tg.pos.z + fz * 15 + fx * s * 7) : new V3(tg.pos.x + v.x * 0.9 - fz * s * 10, tg.pos.y + clamp(v.y, -12, 6) * 0.6 + 4.5, tg.pos.z + v.z * 0.9 + fx * s * 10); }
function gout(f, x, y, z) { const e = f.lv, C = LV.gout; ungout(f); e.gout = { id: 'leviathan:gout', zone: 'gate', room: true, air: true, x, z, r: C.r, base: y - 12, tall: C.tall, rise: C.rise, core: 0.8, hold: 18 }; e.goutT = C.secs; LIFTS.push(e.gout); }
function ungout(f) { const e = f.lv; if (!e.gout) return; const i = LIFTS.indexOf(e.gout); if (i >= 0) LIFTS.splice(i, 1); e.gout = null; }
function loose1(f, tg, air) {
  const e = f.lv, h = e.body.nose, v = LV.ball.v, t = tg.pos.distanceTo(h) / v; _a.copy(tg.pos); if (air) _a.addScaledVector(tg.vel, Math.min(t, 1.4)).setY(Math.max(_a.y - 3, -44)); else _a.y += 0.9; _a.sub(h); const l = _a.length() || 1;
  e.balls.push({ p: h.clone(), d: _a.clone().multiplyScalar(1 / l), left: air ? l : 46, air, to: tg }); cry('lv_gust', h, 0.9);
}
/* what it has let go: straight on until it meets somebody or stone; under a glider it opens, and the air there goes up */
function balls(f, dt) {
  const e = f.lv; if (e.gout && (e.goutT -= dt) <= 0) ungout(f);
  for (let i = e.balls.length - 1; i >= 0; i--) {
    const b = e.balls[i], step = LV.ball.v * dt; b.p.addScaledVector(b.d, step); b.left -= step; let end = b.left <= 0, met = null;
    if (!b.air) { for (const o of marks(f)) if (Math.hypot(o.pos.x - b.p.x, o.pos.z - b.p.z) < LV.ball.r + o.radius && b.p.y > o.pos.y - 0.6 && b.p.y < o.pos.y + o.height + 0.6) { met = o; hits(f, o, BALL, b.p.x, b.p.y, b.p.z, b.p.x - b.d.x * 3, b.p.z - b.d.z * 3, AWAY); end = true; }
      if (!end && !clear(b.p.x, b.p.y, b.p.z, 0.2)) { end = true; for (const o of marks(f)) if (o !== met && Math.hypot(o.pos.x - b.p.x, o.pos.y + 1 - b.p.y, o.pos.z - b.p.z) < LV.ball.burst) hits(f, o, BALL, b.p.x, b.p.y, b.p.z, b.p.x - b.d.x * 3, b.p.z - b.d.z * 3, AWAY); } }
    if (end) { e.balls.splice(i, 1); if (b.air && !f.dead) gout(f, b.p.x, b.p.y, b.p.z); cry('lv_lash', b.p, 0.8); if (G.fx && !G.noDraw) { G.fx.burst(b.p, [0.5, 0.9, 1.5], 22, 8, 0.08); for (let k = 0; k < 40; k++) G.fx.soft.emit(b.p.x, b.p.y, b.p.z, (Math.random() - 0.5) * 14, (Math.random() - 0.3) * 9, (Math.random() - 0.5) * 14, 0.8, 0.12, 0.86, 0.9, 0.95, 0.6, 0, 1); } }
  }
}
/* level enough stone near you to come down on, 21 m of it in a line: a stair will do. null if there is none */
function strip(f, tg, gy = base(tg)) {
  const e = f.lv; let best = null;
  for (let i = 0; i < 24; i++) for (const side of [0, 3, -3, 6, -6]) for (const on of [0, 6, -5]) {
    const a = i / 24 * TAU, dx = Math.cos(a), dz = Math.sin(a), mx = tg.pos.x - dz * side + dx * on, mz = tg.pos.z + dx * side + dz * on; let y = under(mx, gy + 1.2, mz), ok = Math.abs(y - gy) < 2.5; const pts = [];
    for (const way of [1, -1]) { let q = y; for (let D = 0; D <= (way > 0 ? 8 : 13) && ok; D += 1) { const x = mx + dx * D * way, z = mz + dz * D * way, g = under(x, q + 1, z); if (Math.abs(g - q) > 0.95 || !clear(x, g + 1.3, z, 0.7)) ok = false; q = g; if (D % 4 === 0) way > 0 ? pts.push([x, g + 0.95, z]) : D && pts.unshift([x, g + 0.95, z]); } }
    if (!ok) continue; const s = pts[0], sx = s[0] - dx * 7, sz = s[2] - dz * 7; if (!clear(sx, s[1] + 4.5, sz, 0.8) || !clear(sx + dx * 3.5, s[1] + 2.4, sz + dz * 3.5, 0.5)) continue;
    const c = Math.hypot(sx - e.head.x, s[1] - e.head.y, sz - e.head.z) * 0.4 + Math.abs(on) * 0.6 + (side ? 0 : 3) + (Math.abs(side) > 4 ? 2 : 0) + Math.abs(pts[pts.length - 1][1] - s[1]) * 0.5; if (!best || c < best[0]) best = [c, pts, dx, dz];
  }
  return best;
}
/* where it comes down for one who stands where nothing that long could lie: the nearest of these */
const BEDS = [[-41.7, 12, -103], [8, 12, -103], [-37, 26, -153], [-14, -46, -142], [24, -46, -100], [0, 0, -63], [0, 0, -184]];
const bed = (f, tg) => { const y = base(tg), l = BEDS.map((q) => [Math.hypot(q[0] - tg.pos.x, (q[1] - y) * 1.5, q[2] - tg.pos.z), q]).sort((a, b) => a[0] - b[0]); for (const [, q] of l) { if (q === BEDS[6]) return null; const t = strip(f, { pos: { x: q[0], y: q[1], z: q[2] } }, q[1]); if (t) return t; } return null; };
/* it can hold itself up no longer. On the apron: round to one end of it, over the rail, and down along it. Anywhere else, down along the stone nearest you that will take it */
function fall(f, tg = G.player) {
  const e = f.lv; e.pass = null; e.blow = 0; e.bend = 0; e.u0 = 0; e.balls.length = 0; e.stung = false; e.sting = 0; windUp(f, false); e.windT = Math.min(e.windT, 0.5); let best = null; const t = tg && inHall(tg) && !onGround(tg) && !aloft(tg) ? strip(f, tg) || bed(f, tg) : null;
  if (t) { const [, pts, dx, dz] = t, s = pts[0]; let bw = null; for (const a of abouts(e)) { const v = a.map((q) => new V3(...q)); if (v.some((q) => !clear(q.x, q.y, q.z, 0.9))) continue; fly(e, [...v, new V3(s[0] - dx * 7, s[1] + 4.5, s[2] - dz * 7)]); const c = e.way.length + 160 * Math.max(0, turns(e, e.way, 60) - 1.1); if (!bw || c < bw[0]) bw = [c, e.way]; } swim(e, bw[1]); const w = e.way, tail = new THREE.CatmullRomCurve3([w[Math.max(0, w.length - 14)], w[w.length - 1], ...pts.map((q) => new V3(...q))], false, 'centripetal').getSpacedPoints(160), from = tail.findIndex((q) => q.distanceTo(w[w.length - 1]) < 0.4); let last = w[w.length - 1]; for (const q of tail.slice(Math.max(0, from))) while (q.distanceTo(last) >= 0.25) { last = last.clone().lerp(q, 0.25 / q.distanceTo(last)); w.push(last); } e.strip = { x: tg.pos.x, y: s[1] - 0.95, z: tg.pos.z, dx, dz, mid: pts[Math.floor(pts.length / 2)] }; e.fallS = 1; }
  else {
    e.strip = null; const far = Math.hypot(e.head.x, e.head.z + 184) > 30; if (far) { let b = null; for (const a of abouts(e)) { const v = a.map((q) => new V3(...q)); if (v.some((q) => !clear(q.x, q.y, q.z, 0.9))) continue; fly(e, [...v, new V3(0, 9, -156)]); const c = e.way.length + 160 * Math.max(0, turns(e, e.way, 60) - 1.1); if (!b || c < b[0]) b = [c, e.way]; } swim(e, b[1]); } const w0 = far ? e.way : null, h0 = e.head.clone(), d0 = e.dir.clone();
    if (w0) { /* from the end of that way, as if it were there */ const l = w0[w0.length - 1], k = w0[Math.max(0, w0.length - 6)]; e.head.copy(l); e.dir.subVectors(l, k).normalize(); }
    for (const s of [1, -1]) for (const z of [-186, -183]) for (const wide of [0, 6]) for (const ab of w0 ? [[]] : abouts(e)) { const w = way(w0 ? { head: e.head, trail: w0.slice(-20).flatMap((q) => [q.x, q.y, q.z]) } : e, [...ab, ...(wide ? [[-s * 15, 6, z + 9]] : []), [-s * 20.5, 5.2, z + 2.5], [-s * 15.5, 3.1, z], [-s * 9, 1.15, z], [s * 6.5, 0.95, z]]), c = w.length + (wayClear(w, 0.4) ? 0 : 400) + (s * e.dir.x < 0 ? 40 : 0) + 160 * Math.max(0, turns(e, w, 60) - 1.1); if (!best || c < best[0]) best = [c, w, s]; }
    if (w0) { e.head.copy(h0); e.dir.copy(d0); } swim(e, w0 ? [...w0, ...best[1].slice(1)] : best[1]); e.fallS = best[2];
  }
  e.landed = false; e.v = Math.max(e.v, 8); e.falls++; to(e, 'fall'); cry('lv_moan', e.head, 1);
}
/* its last sail that could be spared is gone, or it has been hurt enough: it is seen to be hurt, and drops, before it falls (leviathan-body.js) */
function reel(f) {
  const e = f.lv; e.pass = null; e.blow = 0; e.bend = 0; e.u0 = 0; e.ox = undefined; e.shrugT = 0; e.stung = false; e.balls.length = 0; e.way = null; windUp(f, false); e.windT = Math.min(e.windT, 0.5);
  const l = e.wince && e.wince.size >= 0.5 && G.t - e.wince.at < 0.5 ? e.wince : { side: roll(f, 'side')() < 0.5 ? 1 : -1, i: -1, at_: 5 }; smart(e, l.side, l.at_, 1.2, { big: true, i: l.i }); e.fallTo = l.side; e.lurch = 0; to(e, 'reel'); cry('lv_pain', e.head, 1); G.cam?.shake(0.3 * sat(1.5 - e.head.distanceTo(G.player.pos) / 30));
}
const LENT = { hits: (...a) => hits(...a), marks: (f) => marks(f), roll: (f, k) => roll(f, k), clear, under, moveTo };
const COLD = [0.4, 0.8, 1.5], lying = (e) => (e.strip ? under(e.head.x, e.head.y, e.head.z) : 0);
/* down onto the stone and along it to a stop; true once it lies still */
function settle(e, dt, k) {
  const left = e.way ? (e.way.length - e.s) * 0.25 : 0; pace(e, left > 30 ? held(e, 18) : Math.min(13, Math.sqrt(Math.max(0.3, left) * 2 * k)), dt, 26); if (!e.landed && left < 17 && e.head.y < lying(e) + 1.7) { e.landed = true; e.thudT = G.t; e.slid = false; cry('lv_crash', e.body.p[4], 1); G.cam?.shake(0.72 * sat(1.45 - e.head.distanceTo(G.player.pos) / 34)); e.floor.thud(e, under); grit(e, 60); }
  if (e.landed) { grit(e, dt * 60 * e.v / 8); if (!e.slid && G.t - e.thudT > 0.55) { e.slid = true; if (e.v > 3) cry('lv_slide', e.head, sat(e.v / 9)); } } if (!along(e, dt)) return false; e.landed = true; return true;
}
export function mind(f, dt, tg) {
  const e = f.lv; e.t += dt; if (e.windT > 0) { e.windT -= dt; e.windA += dt * 0.35; if (e.windT <= 0) windUp(f, false); }
  if (f.ai !== 'fight') { if (e.state !== 'idle') { round(f); e.state = 'idle'; } pace(e, held(e, 9), dt); if (along(e, dt)) { round(f); e.state = 'idle'; } f.act = null; if (tg && inHall(tg) && e.t > 0.9) f.aggro(true); f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.2 * dt); return true; }
  G.boss = f; wake(f); f.act = null; f.mode = open(f) ? 'stagger' : 'move'; f.mt = 1; keep(f); balls(f, dt);
  /* the fight is over when you are dead or out of its hall, and not before */
  if (tg && gone(tg)) { e.away += dt; if (e.away > LV.gone) { f.reset(); return true; } } else if (tg && inHall(tg)) e.away = 0;
  const q = quick(f), P = e.pass, air = !!tg && aloft(tg);
  if (e.state === 'idle') { cry('lv_song', e.head, 1); e.rest = 0; e.laps = 2; round(f, tg); e.callT = G.t; }
  if (air && !e.al) { e.al = true; e.offT = G.t; e.airHit = false; e.airK = 'stoop'; e.nextAir = Math.max(e.nextAir, G.t + LV.air.wait); } else if (!air && e.al && (!tg || tg.grounded)) { e.al = false; e.landT = G.t; }
  if (air && inHall(tg) && G.t - e.offT > 0.5 && (['round', 'run', 'near', 'aim', 'call', 'tail', 'gust', 'glide', 'rush'].includes(e.state) || (e.state === 'dive' && (!e.did || e.pass.D < -4)))) { if (e.state === 'near' || e.state === 'aim') cry('lv_moan', e.head, 0.6); hunt(f); }
  /* shot at, and shot at: it leaves whatever it was about and comes for them */
  e.sting = Math.max(0, e.sting - LV.sting.ebb * dt); if (e.sting > LV.sting.at && G.t - e.stungT > LV.sting.gap && !e.stung && !busy(e) && !(e.state === 'dive' && !e.did) && !(P && P.sting)) { e.stung = true; cry('lv_wrath', e.head, 1); }
  if (e.stung && tg && inHall(tg) && !air && (['round', 'run', 'rush', 'aim'].includes(e.state) || (e.state === 'near' && P.k !== 'dive'))) { choose(f, tg); return true; }
  if (e.state === 'round') { pace(e, held(e, LV.lap.v * Math.min(q, 1.25) * (0.75 + 0.25 * sails(e) / SAILS)), dt, 22); if (along(e, dt)) { e.rest = 0; choose(f, tg); } }
  else if (e.state === 'run') { pace(e, held(e, LV.run.v * Math.min(q, 1.2) * (0.8 + 0.2 * sails(e) / SAILS)), dt, 22); if (along(e, dt)) { e.rest = 0; if (!tg || !inHall(tg) || roll(f, 'by')() > LV.run.by || !comeIn(f, tg, 'rush')) choose(f, tg); } }
  else if (e.state === 'near') {
    const left = e.way ? (e.way.length - e.s) * 0.25 : 0, end = P.k === 'dive' ? 1.6 : P.k === 'rush' ? LV.rush.v : P.k === 'gust' ? 4 : LV.come.last + 2; pace(e, Math.min(held(e, (P.sting ? LV.sting.v : P.k === 'rush' ? 22 : LV.come.v) * Math.min(q, 1.25)), Math.sqrt(end * end + 2 * 24 * left)), dt, 30);
    if (along(e, dt)) { to(e, P.k); if (tg) { const D = (tg.pos.x - e.head.x) * P.dx + (tg.pos.z - e.head.z) * P.dz, lat = Math.abs((tg.pos.x - e.head.x) * -P.dz + (tg.pos.z - e.head.z) * P.dx); if ((D < P.from * 0.55 || D > P.from * 1.7 || lat > 7 || Math.abs(base(tg) - P.gy) > 5) && (e.tries = (e.tries || 0) + 1) < 3) { e.stung = P.sting; choose(f, tg); } else e.tries = 0; } }
  } else if (e.state === 'rush') { /* low over you at its full pace, and gone: it does nothing, but you feel it go by */
    pace(e, LV.rush.v, dt, 20); const D0 = P.D ?? 9; ride(f, tg, dt); if (D0 > 9 && P.D <= 9) cry('lv_dive', e.head, 1); if (D0 > 0 && P.D <= 0 && tg && !air) { G.cam?.shake(0.45); if (tg.grounded && !tg.down) { tg.vel.x += P.dx * 3; tg.vel.z += P.dz * 3; } } if (P.D < P.end) after(f, tg);
  } else if (e.state === 'dive') {
    const T = LV.dive.tell / (P.sting ? 1 : q) /* one who shot it is always given the same time, long enough to draw */; if (!e.said) { e.said = true; cry('lv_draw', e.head, 1); if (P.sting) { e.sting = 0; e.stungT = G.t; } }
    if (e.t < T) pace(e, 0.9, dt, 34); else { if (!e.did) { e.did = true; cry('lv_dive', e.head, 1); e.hit = new Set(); } pace(e, P.D > -2.5 ? LV.dive.v * q : P.D > -13 ? LV.dive.slow : 8, dt, P.D > -2.5 ? LV.dive.acc : 60); }
    ride(f, tg, dt); if (e.did && e.v > 9) for (const o of marks(f)) { if (e.hit.has(o)) continue; const h = e.body.nose; const d = Math.min(Math.hypot(o.pos.x - h.x, o.pos.z - h.z), Math.hypot(o.pos.x - e.head.x, o.pos.z - e.head.z)); if (d < LV.dive.r && o.pos.y < e.head.y + 0.9 && o.pos.y + o.height > e.head.y - 0.95) { e.hit.add(o); hits(f, o, P.sting ? STUNG() : DIVE, o.pos.x, o.pos.y + 1.1, o.pos.z, o.pos.x - P.dx * 2 - (o.pos.x - e.head.x) * 0.5, o.pos.z - P.dz * 2 - (o.pos.z - e.head.z) * 0.5, OVER, true); } }
    if (P.D < P.end) after(f, tg);
  } else if (e.state === 'tail') {
    const T = LV.tail, sd = -P.side; pace(e, P.D > 3 ? 8 : P.D > -14 ? T.v : 12, dt, 18); ride(f, tg, dt);
    if (P.D < T.at && !e.u0) { e.u0 = G.t; cry('lv_coil', e.body.p[16], 1); }
    if (e.u0) { const u = (G.t - e.u0) * q; e.bend = u < T.tell ? -0.55 * smooth(0, T.tell * 0.7, u) * sd : u < T.tell + T.swing ? lerp(-0.55, 1, smooth(0, 1, (u - T.tell) / T.swing)) * sd : e.bend;
      if (u >= T.tell && !e.did) { e.did = true; e.hit = new Set(); cry('lv_lash', e.body.p[17], 1); }
      if (e.did && u < T.tell + T.swing + 0.08) for (const o of marks(f)) { if (e.hit.has(o)) continue; for (let j = 11; j < NODES; j++) { const w = e.body.p[j]; if (Math.hypot(w.x - o.pos.x, w.z - o.pos.z) < 0.5 + o.radius + thick(j * STEP) && w.y > o.pos.y + 0.2 && w.y < o.pos.y + o.height + 0.5) { e.hit.add(o); hits(f, o, TAIL, w.x, w.y, w.z, o.pos.x + P.dz * sd * 2, o.pos.z - P.dx * sd * 2, AWAY, true); break; } } }
      if (u > T.tell + T.swing + 0.5) e.bend = damp(e.bend, 0, 3, dt); }
    if (P.D < P.end && (!e.u0 || (G.t - e.u0) * q > T.tell + T.swing + 0.3)) { e.u0 = 0; e.bend = 0; after(f, tg); }
  } else if (e.state === 'gust') {
    const T = LV.gust, tl = Math.max(GALE.least, T.tell / q); if (!e.said) { e.said = true; e.way1 = tg ? which(tg, P.dx, P.dz, roll(f, 'wind')()) : 1; cry(e.way1 > 0 ? 'lv_fill' : 'lv_empty', e.head, 1); P.want = 0; }
    if (e.t < tl) pace(e, 0.7, dt, 20); else if (e.t < tl + T.secs) { pace(e, 0.4, dt, 14); const h = e.body.head; if (!e.did) { e.did = true; e.pressed = 0; e.paid = false; e.ox = undefined; e.gale = { way: e.way1, x: h.x, y: h.y, z: h.z, dx: P.dx, dz: P.dz, t: 0 }; if (tg && Math.abs(base(tg)) < 1) Apron.breath(e.gale, e.falls, GALE.front, tg); cry(e.way1 > 0 ? 'lv_gust' : 'lv_inhale', e.head, 1); G.cam?.shake(0.3); } else e.gale.t += dt; e.blow = smooth(0, 0.25, e.t - tl) * (1 - smooth(T.secs - 0.35, T.secs, e.t - tl));
      /* blown against stone that will not let you by (a rail with nothing beyond it does) */
      const o = tg, W = e.gale; if (o && e.felt > 0.6 && !o.down && o.grounded && o.mode !== 'roll') { const vx = (o.pos.x - (e.ox ?? o.pos.x)) / Math.max(dt, 1e-3), vz = (o.pos.z - (e.oz ?? o.pos.z)) / Math.max(dt, 1e-3), ux = W.dx * W.way, uz = W.dz * W.way, own = o.vel.x * ux + o.vel.z * uz; if (e.ox !== undefined && own > -2 && vx * ux + vz * uz < 0.8 && Zones.gate.blocked(o.pos.x + ux * (o.radius + 0.3), o.pos.y + 1.5, o.pos.z + uz * (o.radius + 0.3), 0.15)) e.pressed += dt; if (e.pressed > T.stone && !e.paid) { e.paid = true; hits(f, o, GUST, o.pos.x, o.pos.y + 1, o.pos.z, o.pos.x - ux * 3, o.pos.z - uz * 3, null); } } if (o) { e.ox = o.pos.x; e.oz = o.pos.z; }
    } else { e.blow = 0; e.gale = null; P.want = LV.glide.off; P.h = LV.glide.h; pace(e, P.D > 5 ? 11 : P.D > -11 ? LV.glide.v : 14, dt, 18); }
    ride(f, tg, dt); if (P.D < P.end) { e.ox = undefined; e.blow = 0; after(f, tg); }
  } else if (e.state === 'glide') { pace(e, P.D > 4 ? 10 : P.D > -11 ? LV.glide.v * (0.85 + 0.15 * q) : 14, dt, 16); ride(f, tg, dt); if (P.D < P.end) after(f, tg); }
  else if (e.state === 'aim') { const left = e.way ? (e.way.length - e.s) * 0.25 : 0; pace(e, Math.min(held(e, LV.come.v), Math.sqrt(9 + 48 * left)), dt, 30); if (along(e, dt)) { if (tg && !air && !gone(tg) && tg.pos.distanceTo(e.head) < 26) { to(e, 'ball'); e.pass = null; } else choose(f, tg); } }
  else if (e.state === 'ball') { /* it hangs where it is, turning to you as a snake does, and lets go */
    const T = LV.ball.tell / q; if (!e.said) { e.said = true; cry('lv_fill', e.head, 1); } if (tg) { const l = tg.pos.distanceTo(e.head) || 1; pace(e, 0.8, dt, 24); _a.set((tg.pos.x - e.head.x) / l, clamp((tg.pos.y + 1 - e.head.y) / l, -0.5, 0.5), (tg.pos.z - e.head.z) / l); const st = e.v * dt; if (clear(e.head.x + _a.x, e.head.y + _a.y, e.head.z + _a.z, 0.6)) moveTo(e, e.head.x + _a.x * st, e.head.y + _a.y * st, e.head.z + _a.z * st); e.dir.lerp(_a, 1 - Math.exp(-5 * dt)).normalize(); }
    if (e.t > T && !e.did) { e.did = true; if (tg) loose1(f, tg, air); } if (e.t > T + 0.45) { if (air) { e.nextAir = G.t + LV.air.gap; e.airHit = false; e.airK = 'stoop'; hunt(f); } else after(f, tg); }
  } else if (e.state === 'chase' || e.state === 'stoop') {
    const A = LV.air, st = e.state === 'stoop', d = tg ? tg.pos.distanceTo(e.head) : 0;
    if (!tg || !inHall(tg) || (!air && G.t - e.landT > 0.7)) { if (!(st && e.did)) { round(f, tg); return true; } }
    if (st && e.did) { /* down the line it chose, whatever you have done since */
      pace(e, A.stoop * q, dt, 70); const end = along(e, dt); for (const o of marks(f)) if (!e.hit.has(o) && !o.grounded) { const h = e.body.nose, y = o.pos.y + 0.9; if (Math.min(Math.hypot(o.pos.x - h.x, y - h.y, o.pos.z - h.z), Math.hypot(o.pos.x - e.head.x, y - e.head.y, o.pos.z - e.head.z)) < A.r) { e.hit.add(o); e.airHit = true; hits(f, o, STOOP, o.pos.x, y, o.pos.z, o.pos.x - e.dir.x * 2, o.pos.z - e.dir.z * 2, null); G.fx?.burst(e.body.nose, COLD, 16, 6, 0.08); } }
      if (end) { e.nextAir = G.t + A.gap; e.airK = 'ball'; hunt(f); }
      return true;
    }
    if (tg && (e.t > e.plan || !e.way)) { e.plan = e.t + (st ? 0.35 : 0.5); fly(e, [beside(e, tg, st)]); }
    pace(e, held(e, clamp(d * 1.3, ...A.v)), dt, 34); if (along(e, dt)) e.plan = 0;
    if (!air) return true;
    if (!st && G.t > e.nextAir && d < 26) { if (e.airK === 'stoop' && !e.airHit) { to(e, 'stoop'); e.plan = 0; cry('lv_draw', e.head, 1); } else if (Zones.gate.sight(e.head.x, e.head.y, e.head.z, tg.pos.x, tg.pos.y + 1, tg.pos.z)) { to(e, 'ball'); } }
    else if (st && e.t > A.tell) { /* where you will be if you go on as you are */
      const t = clamp(d / A.stoop + 0.1, 0.45, 1.3), p = new V3(tg.pos.x + tg.vel.x * t, tg.pos.y + 0.9 + (tg.gliding ? tg.vel.y * t : Math.max(-20, tg.vel.y * t - 12 * t * t)), tg.pos.z + tg.vel.z * t), u = p.clone().sub(e.head).normalize(); if (d > 30 || !straight(e.head, p, 0.7)) { e.nextAir = G.t + 1; e.airK = 'ball'; return hunt(f), true; }
      const on = p.clone(); for (let l = 2; l <= 14; l += 2) { const z = p.clone().addScaledVector(u, l); if (!clear(z.x, z.y, z.z, 0.9)) break; on.copy(z); } const w = []; for (let l = 0, L = on.distanceTo(e.head); l <= L; l += 0.25) w.push(e.head.clone().addScaledVector(u, l)); swim(e, w, true); e.did = true; e.hit = new Set(); cry('lv_dive', e.head, 1);
    }
  } else if (e.state === 'call') {
    pace(e, 6, dt, 14); if (!e.said) { e.said = true; cry('lv_song', e.head, 1); } if (e.t > LV.call.sing && !e.did) { e.did = true; e.windT = LV.call.secs; e.windA = tg ? Math.atan2(-184 - tg.pos.z, -tg.pos.x) : 0; windUp(f, true); cry('lv_gust', e.head, 0.8); }
    if (along(e, dt)) { e.rest = 1; round(f, tg); }
  } else if (e.state === 'fall') { if (settle(e, dt, 6.5)) { to(e, 'down'); e.v = 0; e.lowAt = f.hp; } }
  else if (e.state === 'reel') { if (reeling(f, dt, LENT)) fall(f, tg); }
  else if (e.state === 'down') {
    const left = (spent(f) && e.falls > LV.falls ? LV.lowDown : LV.down[Math.min(e.falls, 3) - 1]) - e.t, about = fightDown(f, dt, tg && inHall(tg) ? tg : null, left, q, LENT);
    if (left < 0 && !about) { e.ga = null; e.nextGa = undefined; e.lie = still(); to(e, 'rise'); cry('lv_rise', e.body.p[4], 1); e.lowAt = f.hp; }
  } else if (e.state === 'rise') {
    const T = LV.rise.tell; if (e.t > T && !e.did) { e.did = true; burst(f, RISE, LV.rise.r); Apron.stage(e.falls, e.head); /* (and its sails throw off more of the railing) */ cry('lv_lash', e.head, 1); const s = e.fallS, h = e.head, S_ = e.strip; if (S_) fly(e, [new V3(h.x + S_.dx * 4, h.y + 3, h.z + S_.dz * 4), new V3(h.x + S_.dx * 9, h.y + 8, h.z + S_.dz * 9)]); else swim(e, way(e, [[h.x + s * 4, 3.4, h.z + 0.6], [h.x + s * 9, 5.6, h.z + 3.5], [h.x + s * 11, 6.6, h.z + 10], [h.x + s * 6, 6.6, h.z + 18]])); }
    if (e.did) { pace(e, 12, dt, 20); if (along(e, dt)) { e.rest = 1; round(f, tg); } }
  }
  /* struck again and again as it goes by, it shrugs: a light runs down it, its sails close, and they open */
  if (e.shrugT) { const u = G.t - e.shrugT; if (open(f) || busy(e)) e.shrugT = 0; else if (u > LV.shrug.tell) { e.shrugT = 0; e.inPass = 0; burst(f, SHRUG, LV.shrug.r); cry('lv_lash', e.body.p[4], 1); e.shrugged = G.t; } }
  /* two more sails gone, or enough taken from it with none left */
  if (!busy(e)) { if (6 - sails(e) >= 2 * (e.falls + 1)) reel(f); else if (!sails(e) && f.hp < e.lowAt - f.hpMax * LV.more) reel(f); }
  /* what is felt of it as it goes by, near and at a pace, whatever it is about: the air shaken (a shake, and nothing turned) */
  if (tg) { const d = e.head.distanceTo(tg.pos); if (d > e.nearD && e.nearD < 9.5 && e.v > 7 && !busy(e) && G.t - e.passT > 1.4) { const k = sat(1.25 - e.nearD / 11) * sat(e.v / 20); e.passT = G.t; cry('lv_pass', e.body.p[4], 0.5 + 0.5 * k); if (e.state !== 'rush') G.cam?.shake(0.34 * k); } e.nearD = d; }
  /* off down the hall and out of sight, it is heard */
  if (e.state !== 'run') e.ranFar = false; else if (!e.ranFar && e.t > 1.4) { e.ranFar = true; cry('lv_far', e.head, 1); }
  return true;
}
LEVIATHAN.think = mind;
function grit(e, n) { if (!G.fx || G.noDraw) return; for (n = Math.floor(n + Math.random()); n > 0; n--) { const q = e.body.p[Math.floor(Math.random() * 12)]; if (q.y < under(q.x, q.y, q.z) + 2) G.fx.soft.emit(q.x + (Math.random() - 0.5) * 2, under(q.x, q.y, q.z) + 0.15, q.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4, 1 + Math.random() * 2, (Math.random() - 0.5) * 4, 1.1, 0.25, 0.5, 0.5, 0.52, 0.55, 1.5, 2, 1.1); } }

// ---- how it is drawn: `anim`, as every body in the game has one
const ARCH = [-0.3, 0.14, 0.42, 0.4, 0.22, 0.06];
class Swim {
  constructor(f) { this.f = f; this.flap = new Array(SAILS).fill(0.4); this.fold = new Array(SAILS).fill(0); this.lag = new Array(SAILS).fill(0); this.tuck = new Array(SAILS).fill(0); this.gape = 0.1; this.turn = 0; this.nod = 0; this.bank = 0; this.lit = 0.5; this.now = new V3(); this.was = new V3(); this.line = {}; this.amp = 1; this.arch = 1; this.pose = { roll: (j) => this.bank * (1 - j / NODES * 0.7), flap: this.flap, fold: this.fold, lag: this.lag, turn: 0, nod: 0, gape: 0, t: 0 }; }
  /* struck, and nothing lost by it: a small shudder from there (`smart`) */
  flinch() { const e = this.f.lv, P = e.body.p; let j = 5, b = 1e9; _d.set(e.hx, e.hy, e.hz); for (let i = 0; i < NODES; i++) { const d = P[i].distanceToSquared(_d); if (d < b) { b = d; j = i; } } const k = P[Math.max(0, j - 1)], n = P[Math.min(NODES - 1, j + 1)]; smart(e, (e.hx - P[j].x) * (n.z - k.z) - (e.hz - P[j].z) * (n.x - k.x) >= 0 ? 1 : -1, j, 0.3); }
  head(o) { return o.copy(this.f.lv.body.head); }
  hand(s, o) { return o.copy(this.f.lv.body.heart); }
  update(dt) {
    const f = this.f, e = f.lv, B = e.body, t = G.t, dead = f.dead, down = open(f) || (dead && e.landed), P = e.pass, st = dead ? 'dead' : e.state;
    const K = this.pain = pain(e), w0 = e.wince, big = K > 0 && w0 && w0.big;
    /* the chain: where the head has been, with a slow wave down it that grows to the tail; and the tail's own lash */
    this.amp = damp(this.amp, down ? 0.12 : st === 'dive' && e.did ? 0.25 : st === 'gust' ? 0.7 : 1, 3, dt); this.wt = (this.wt || 0) + dt * (0.9 + e.v * 0.24);
    this.arch = damp(this.arch, down ? 0.25 : st === 'dive' && e.did ? 0.3 : (st === 'dive' || st === 'gust' || st === 'ball') && !e.did ? 1.25 : 1, 5, dt);
    const w1 = e.wince, T = w1 || (e.throe && e.throe.on) ? throes(e, down ? 0 : Math.min(e.head.y - under(e.head.x, e.head.y, e.head.z), B.p[8].y - under(B.p[8].x, B.p[8].y, B.p[8].z)) - 1.5, dt) : null;
    const rise = st === 'rise' && !e.did ? sat(e.t / LV.rise.tell) : 0;
    const line = follow(this.line, e.head, (j, o) => behind(e, j * STEP, o), dt);
    for (let j = 0; j < NODES; j++) {
      const q = B.p[j].copy(line[j]), k = j / (NODES - 1); if (T) { this.was.copy(j ? this.now : q); this.now.copy(q); } if (j === 0) _c.copy(e.dir); else { _c.subVectors(B.p[j - 1], q); if (_c.lengthSq() > 1e-8) _c.normalize(); } const lx = -_c.z, lz = _c.x, w = this.amp * (0.1 + 0.75 * k * k) * Math.sin(this.wt * 2.2 - j * 0.42);
      let b = 0; if (e.bend && P && j > 7) { const m = (j - 7) / 13; b = e.bend * LV.tail.reach * m * m * (1.5 - 0.5 * m); } if (b) { q.x += -P.dz * b; q.z += P.dx * b; q.y = lerp(q.y, P.gy + 1.5, Math.min(1, Math.abs(e.bend) * 1.4) * sat((j - 7) / 4) * (P.D < 0 ? 1 : 0)); }
      q.x += lx * w; q.z += lz * w; q.y += this.amp * 0.22 * k * Math.sin(this.wt * 1.3 - j * 0.3) + rise * 0.12 * Math.sin(t * 34 + j * 1.7);
      /* the neck arches: up from the shoulders, over, and down to a head carried low */
      if (j < 6) q.y += ARCH[j] * this.arch;
      if (T) { const dx = j ? this.was.x - this.now.x : e.dir.x, dz = j ? this.was.z - this.now.z : e.dir.z, l = Math.hypot(dx, dz) || 1; q.x -= dz / l * T.l[j]; q.z += dx / l * T.l[j]; q.y += T.h[j]; }   /* across the line it swims, as that was before anything was laid on it */
    }
    spine(B.p); this.shy = damp(this.shy || 0, dead || T || rise || ['idle', 'reel', 'fall', 'down', 'rise'].includes(st) ? 0 : 1, dead || st === 'fall' ? 12 : 4, dt); if (this.shy > 0.01) { giveWay(B.p, this.shy, dt); spine(B.p); }
    if (down || dead) for (let j = 0; j < NODES; j++) {
      const q = B.p[j]; if (down) q.y += bounce(e, j);
      if (down) q.y = Math.max(q.y, (e.strip ? under(q.x, q.y + 0.6, q.z) : 0) + 0.1 + thick(j * STEP) * 0.8); if (dead) q.y -= f.sink || 0;
    }
    if (st === 'down') layDown(e, under);
    /* it leans into its turns */
    _a.subVectors(B.p[0], B.p[3]); _b.subVectors(B.p[4], B.p[9]); const bend = (_a.x * _b.z - _a.z * _b.x) / ((Math.hypot(_a.x, _a.z) * Math.hypot(_b.x, _b.z)) || 1); let bank = clamp(bend * 0.9, -0.6, 0.6); if (down) bank = 0.16 * (e.fallS || 1); if (st === 'glide' || st === 'gust' || (st === 'tail' && !e.u0)) if (P && P.D < 5) bank = -P.side * 0.12; let br = 3; if (K) { bank = -w0.side * K * (big ? 0.5 + 0.3 * Math.sin(e.t * 7.5) : 0.7); br = 11; } if (st === 'down') { const u = t - e.thudT; bank += 0.34 * Math.exp(-2.4 * u) * Math.sin(u * 8) - e.lie.over * 0.95; br = 14; } this.bank = damp(this.bank, bank, br, dt);
    /* the skull looks where you are, as far as its neck lets it */
    const tg = !dead && f.ai === 'fight' && !down ? G.player : null; let tu = 0, no = down ? 0.05 + 0.22 * e.lie.lift : 0; if (tg) { const yaw = Math.atan2(-e.dir.x, -e.dir.z), dx = tg.pos.x - e.head.x, dz = tg.pos.z - e.head.z; tu = clamp(angDelta(yaw, Math.atan2(-dx, -dz)), -0.55, 0.55); no = clamp(Math.atan2(tg.pos.y + 1.4 - e.head.y, Math.hypot(dx, dz)), -0.5, 0.3); if (st === 'dive' && e.did) { tu *= 0.2; no *= 0.3; } } this.turn = damp(this.turn, tu, 4, dt); this.nod = damp(this.nod, no, 4, dt);
    const tell = (st === 'dive' && !e.did) || (st === 'ball' && !e.did) || (st === 'stoop' && !e.did) || st === 'call' || (st === 'gust' && !e.did); const ga = e.ga, jaw = ga && ga.k === 'bite' ? (ga.t < ga.tell ? 0.9 * smooth(0, ga.tell * 0.7, ga.t) : ga.t < ga.tell + ga.swing * 0.72 ? 0.95 : ga.out === 'miss' && ga.t > ga.tell + ga.swing + 0.3 ? 0.45 : 0.02) : ga ? 0.6 : 0; this.gape = damp(this.gape, dead ? 0.42 : big ? 0.95 : K ? 0.75 : st === 'down' && ga ? jaw : st === 'dive' ? (P && P.sting && !e.did ? 0.95 : 0.55) : tell ? 0.5 : e.blow ? 0.6 : down ? 0.18 + 0.1 * Math.sin(t * 3) : 0.02 + 0.02 * Math.sin(t * 1.3), ga || K ? 20 : 6, dt);
    /* the sails */
    for (let i = 0; i < SAILS; i++) {
      const sd = i < 3 ? 1 : -1, r = i % 3, near = P && P.side && Math.sign(P.side) === -sd; let fl = 0.34 + 0.3 * Math.sin(this.wt * 1.7 - r * 0.7), fo = 0, k = 4; const come = P && P.D < 8 && ['glide', 'tail', 'gust', 'dive'].includes(st) && !(st === 'dive' && P.D > -1) && !(st === 'gust' && e.t < GALE.tell + GALE.secs);
      if (come) { fl = (st === 'dive' ? -0.36 : near ? -0.34 : 0.3) + 0.1 * Math.sin(this.wt * 1.7 - r * 0.7); fo = 0.05; }
      if ((st === 'dive' && P.D > -1) || (st === 'stoop' && e.did)) { fo = 0.78; fl = 0.12; k = 7; } if ((st === 'near' || st === 'run' || st === 'rush' || st === 'chase' || st === 'round') && e.v > 13) { fo = 0.3; fl = 0.16 + 0.3 * Math.sin(this.wt * 1.1 - r * 0.7); } if (P && P.sting && (st === 'near' || (st === 'dive' && !e.did))) { fo = -0.15; fl = 0.6 + 0.16 * Math.sin(t * 22 - r); k = 10; } if (st === 'gust' && !e.did && e.way1 < 0) { fl = -0.55; fo = -0.1; k = 5; } else if ((st === 'gust' || st === 'ball') && !e.did) { fl = 0.95; fo = -0.3; k = 5; }   /* a push is told by its sails gone back and up, a pull by their coming down and forward */ if (e.blow) { fl = (e.way1 < 0 ? 0.55 : -0.1) + 0.55 * Math.sin(t * 9 - r * 0.5); fo = -0.3; k = 12; } if (e.shrugT) { fo = 0.85; fl = 0.3; k = 9; } if (e.shrugged && t - e.shrugged < 0.5) { fo = -0.3; fl = -0.3; k = 16; }
      if (down) { fl = (i < 3) === ((e.fallS || 1) > 0) ? 0.5 + 0.05 * Math.sin(t * 2 + r) : -0.2; fo = 0.25; k = 5; } if (rise) { fo = 0.7 * rise; fl = 0.4; } if (down && ga && ga.k === 'roll') { if (sd === ga.at) { fl = ga.t < ga.tell ? 0.95 : -0.42; k = ga.t < ga.tell ? 7 : 20; } else { fl = ga.t < ga.tell ? -0.1 : 0.7; } } if (down && t - e.thudT < 0.5) { fl = t - e.thudT < 0.14 ? 0.95 : -0.25; k = 22; }
      if (K) { if (sd === w0.side) { fl = 0.15 + 0.75 * Math.sin(t * 27 - r * 1.3) * K; fo = 0.3; k = 30; } else if (big) { const c = Math.sin(e.t * 7.4 - r * 0.4); fl = 0.25 + 0.75 * c; fo = c > 0 ? 0.05 : 0.5; k = 14; } }
      if (e.sail[i] <= 0 && !(K && sd === w0.side)) { fl = (down ? -0.1 : -0.55) + 0.12 * Math.sin(this.wt * 2.4 - r); fo = 0.55; }
      /* a sail that would go through stone is drawn in along it until that is past */
      const tk = this.tuck[i] = damp(this.tuck[i], this.shy * reach(B, i), 9, dt); if (tk > 0.02) { fo = lerp(fo, Math.max(fo, 0.95), tk); fl = lerp(fl, 0.3, tk * 0.6); k = Math.max(k, 12 * tk); }
      const o = this.flap[i]; this.flap[i] = damp(o, fl, k, dt); this.fold[i] = damp(this.fold[i], fo, k, dt); this.lag[i] = damp(this.lag[i], clamp((o - this.flap[i]) / Math.max(dt, 1e-3) * 0.1, -0.5, 0.5) + (down ? 0.05 : 0.12), 8, dt);
      e.torn[i] = damp(e.torn[i], e.sail[i] <= 0 ? 1 : 0, K && w0.i === i ? 1.5 : 3.5, dt); B.u.torn.value[i] = e.torn[i] > 0.96 ? 1 : e.torn[i]; B.u.sore.value[i] = e.sail[i] > 0 ? 1 - e.sail[i] / LV.sail : 0;
    }
    const L = dead ? 0 : K ? 0.5 + 1.5 * Math.abs(Math.sin(t * 19)) : laid(e) ? 2.5 + 0.4 * Math.sin(t * 14) : down ? 1.5 + 0.35 * Math.sin(t * 6) : P && P.sting && P.D > 0 ? 1.7 + 0.4 * Math.sin(t * 26) : tell || e.shrugT ? 1.35 : rise ? 1 + rise : f.ai === 'fight' ? 0.6 : 0.45; this.lit = damp(this.lit, L, dead ? 0.8 : 5, dt); B.u.lit.value = this.lit;
    const p = this.pose; p.turn = this.turn; p.nod = this.nod + this.arch * 0.5; p.gape = this.gape; p.t = t; p.gone = f.ending ? f.ending.u : 0; B.set(p); B.root.visible = f.rig.root.visible; f.pos.x = B.p[4].x; f.pos.z = B.p[4].z; f.pos.y = dead ? under(f.pos.x, B.p[4].y, f.pos.z) : B.p[4].y - 1.1; f.yaw = Math.atan2(-e.dir.x, -e.dir.z); f.rig.mesh.material.userData.flash.value = f.flash * 0.75; aim(f, dt); this.hum(dt);
    if (!G.noDraw && G.fx) { this.air(dt); e.floor.update(dt); }
  }
  /* what is always heard of it: a rumble, more the nearer it is, and rising as it comes at you */
  hum(dt) {
    const f = this.f, e = f.lv, c = G.cam && G.cam.pos; if (!G.sound || !c || f.dead || f.zone !== G.zone) return; const d = Math.min(c.distanceTo(e.body.head), c.distanceTo(e.body.heart)), v = dt > 0 ? (this.wasD ?? d) - d : 0; this.wasD = d; this.coming = damp(this.coming || 0, dt > 0 ? clamp(v / dt / 20, 0, 1) : 0, 5, dt);
    const near = 1 / (1 + (d / 15) ** 1.7), k = open(f) ? 0.12 * near : sat(this.coming * (0.35 + near)); G.sound.hold('lv_rumble', sat((f.ai === 'fight' ? 0.13 : 0.08) * sat(1.6 - d / 110) + (open(f) ? 0.5 : 0.72) * near + 0.3 * k), k);
  }
  /* what is seen of the wind it makes */
  air(dt) {
    const f = this.f, e = f.lv, S_ = G.fx.soft, n = (r) => { const q = r * dt; return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0); }, R = () => Math.random() - 0.5, h = e.body.head, P = e.pass;
    if (f.ai === 'fight' && !f.dead) seen(e, P, h, P ? P.gy : 0, dt);
    if (e.windT > 0) { const c = Math.cos(e.windA), s = Math.sin(e.windA); for (let i = n(190); i > 0; i--) S_.emit(R() * 32, 0.1 + Math.random() * 2.5, -184 + R() * 24, c * 8 + R(), 0.6 + Math.random(), s * 8 + R(), 1.1, 0.04 + Math.random() * 0.04, 0.84, 0.88, 0.94, 0.55, 0, 0.3); }
    if (f.ai === 'fight') for (let i = n(e.windT > 0 ? 80 : 26); i > 0; i--) { const [x, z] = RIM[Math.floor(Math.random() * 5)]; S_.emit(x + R() * 12, -4 + Math.random() * 7, z + R() * 9, R(), 6 + Math.random() * 5, R(), 1.5, 0.04 + Math.random() * 0.04, 0.84, 0.88, 0.94, 0.5, 0, 0.2); }
    for (const b of e.balls) for (let i = n(150); i > 0; i--) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u), r = 1.1; S_.emit(b.p.x + Math.cos(a) * s * r, b.p.y + u * r, b.p.z + Math.sin(a) * s * r, b.d.x * 14 - Math.sin(a) * 6, b.d.y * 14, b.d.z * 14 + Math.cos(a) * 6, 0.4, 0.09, 0.88, 0.93, 1, 0.75, 0, 0.5); if (i & 1) G.fx.glow.emit(b.p.x + R() * 0.7, b.p.y + R() * 0.7, b.p.z + R() * 0.7, b.d.x * 9, b.d.y * 9, b.d.z * 9, 0.25, 0.16, 0.35, 0.7, 1.2, 1); }
    if (e.gout) for (let i = n(150); i > 0; i--) { const a = Math.random() * TAU, r = e.gout.r * Math.sqrt(Math.random()), y = e.gout.base + Math.random() * e.gout.tall * 0.8; S_.emit(e.gout.x + Math.cos(a) * r, y, e.gout.z + Math.sin(a) * r, -Math.sin(a) * 4, 13, Math.cos(a) * 4, 0.9, 0.06 + Math.random() * 0.06, 0.88, 0.93, 1, 0.7, 0, 0.2); }
    if ((e.state === 'ball' || e.state === 'stoop') && !e.did) for (let i = n(80); i > 0; i--) { const x = h.x + R() * 6, y = h.y + R() * 5, z = h.z + R() * 6; S_.emit(x, y, z, (h.x - x) * 2.2, (h.y - y) * 2.2, (h.z - z) * 2.2, 0.45, 0.06, 0.88, 0.93, 1, 0.6, 0, 0.3); }
    if (e.v > 15) for (let i = n(e.v * 4); i > 0; i--) { const q = e.body.p[Math.floor(Math.random() * 16)]; S_.emit(q.x + R() * 2, q.y + R() * 2, q.z + R() * 2, e.dir.x * 3, e.dir.y * 3, e.dir.z * 3, 0.9, 0.05 + Math.random() * 0.04, 0.84, 0.88, 0.94, 0.45, 0, 0.4); }
    if (e.shrugT || (P && P.sting && P.D > 0) || (e.state === 'dive' && !e.did)) for (let i = n(90); i > 0; i--) { const q = e.body.p[Math.floor(Math.random() * 14)]; G.fx.glow.emit(q.x + R(), q.y + R(), q.z + R(), R() * 2, R() * 2, R() * 2, 0.3, 0.07, 0.4, 0.8, 1.5, 1); }
  }
}

// ---- what can be struck now, and what a blow touched
const M = new V3();
function aim(f, dt) {
  const e = f.lv, B = e.body, p = G.player; f.aimAt = f.aimAt || new V3(); if (!p) return; const at = (q) => Math.hypot(q.x - p.pos.x, q.z - p.pos.z) + 0.8 * Math.max(0, Math.abs(q.y - p.pos.y - 1.2) - 1);
  const h = G.lock && G.lock.chosen(f, M); if (h) { if (h.sail !== undefined) { e.pick = h.sail; e.pickT = G.t; } } /* the part the hand has chosen (`parts`, below) */
  else if (gaping(f)) M.copy(B.head); else if (open(f)) M.copy(at(B.head) < at(B.heart) ? B.head : B.heart);
  else if (!sails(e)) { let b = 1e9; for (let j = 1; j < 11; j++) { const d = at(B.p[j]); if (d < b) { b = d; M.copy(B.p[j]); } } }
  else { let b = 1e9, k = -1; for (let i = 0; i < SAILS; i++) if (e.sail[i] > 0) { const d = at(B.sailMid[i]) - (i === e.pick ? 0.9 : 0); if (d < b) { b = d; k = i; } } if (k !== e.pick && (G.t - e.pickT > 0.35 || !(e.sail[e.pick] > 0))) { e.pick = k; e.pickT = G.t; } M.copy(B.sailMid[e.pick >= 0 ? e.pick : 0]); }
  if (f.aimAt.distanceTo(M) > 12 || e.fresh !== true) { f.aimAt.copy(M); e.fresh = true; } else f.aimAt.lerp(M, 1 - Math.exp(-14 * dt));
}
const ab = new V3(), ac = new V3(), ap = new V3();
/* how far a point is from a sail's web, by its two triangles */
function triDist(p, a, b, c) {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a); const d1 = ab.dot(ap), d2 = ac.dot(ap), aa = ab.dot(ab), bb = ac.dot(ac), m = ab.dot(ac), det = aa * bb - m * m || 1e-6; let u = clamp((bb * d1 - m * d2) / det, 0, 1), v = clamp((aa * d2 - m * d1) / det, 0, 1); if (u + v > 1) { const s = u + v; u /= s; v /= s; }
  return ap.addScaledVector(ab, -u).addScaledVector(ac, -v).length();
}
/* what is there: 'sail0'.., 'open' (its skull or its light, laid bare), 'bone', or nothing */
function touch(f, p, pad) {
  const e = f.lv, B = e.body; if (p.distanceToSquared(B.p[7]) > 170) return null; const o = open(f);
  if (!o) for (let i = 0; i < SAILS; i++) if (e.sail[i] > 0) { const T = B.tri[i]; if (triDist(p, T[0], T[1], T[3]) < 0.24 + pad || triDist(p, T[1], T[2], T[3]) < 0.2 + pad) return 'sail' + i; }
  if (p.distanceTo(B.head) < 0.95 + pad || p.distanceTo(B.nose) < 0.42 + pad || p.distanceTo(B.p[0]) < 0.7 + pad) return o ? 'open' : gaping(f) ? 'gape' : 'bone';
  for (let j = 1; j < NODES; j++) if (p.distanceTo(B.p[j]) < thick(j * STEP) * 1.05 + 0.08 + pad) return o && j >= 2 && j <= 8 ? 'open' : 'bone'; return null;
}

/* its body and its mind, onto a foe just made (actors/foes.js, where bodies are picked) */
export function attachLeviathan(f) {
  const body = new Body(), floor = new Floor(body.root), e = f.lv = Object.assign(fresh(), { body, floor, head: new V3(), dir: new V3(0, 0, -1), trail: [], rim: null, up: null });
  f.rig = { root: body.root, mesh: body.mesh }; f.anim = new Swim(f); f.heavies = false; f.noPush = true; f.hpMax = f.hp = LV.hp; f.unique = true; f.farLock = 130;
  const begin = () => { lay(e, 14, 13, -176, 0, 1); f.pos.set(14, 12, -172); }; begin(); f.anim.update(1e-3);
  f.physics = (dt) => { if (!f.dead) return; if (e.state !== 'end') { e.state = 'end'; e.end = e.landed && e.falls ? 1 : 0; } if (e.way) settle(e, dt, 6.5); };
  f.onStagger = () => { f.post = 0; }; f.onParried = () => {};
  Object.defineProperty(f, 'armor', { get: () => { const k = e.partT === G.t ? e.part : open(f) ? 'open' : 'bone'; return k === 'open' || k === 'gape' ? 0 : k[0] === 's' ? LV.web : spent(f) ? LV.low : LV.bone; }, set() {}, configurable: true });
  f.centre = (o) => o.copy(f.aimAt || body.heart); f.headPos = (o) => o.copy(body.head);
  /* what can be chosen of it with it locked (actors/lockon.js; Session 3857): each sail while it flies, and its skull or its light while it lies. Its mouth, open before you, is nobody's to choose: the mark goes there by itself, and back */
  f.parts = [...Array.from({ length: SAILS }, (_, i) => ({ id: 'sail' + i, what: 'a sail', sail: i, at: (o) => (!(e.sail[i] > 0) ? null : open(f) || gaping(f) ? false : (o.copy(body.sailMid[i]), true)) })), ...['head', 'heart'].map((k) => ({ id: k, what: k === 'head' ? 'its skull' : 'the light in its ribs', at: (o) => open(f) && (o.copy(body[k]), true) }))];
  f.soft = () => (laid(e) && open(f) ? GR.more : 1);   /* stretched out after a miss, it takes more (asked in `strike`) */
  const felt = (k, p) => { e.part = k; e.partT = G.t; e.hx = p.x; e.hy = p.y; e.hz = p.z; if (gaping(f)) f.mode = k === 'gape' ? 'stagger' : 'move'; /* into its open mouth is a telling blow, as into one that reels, and nowhere else on it is */ };
  f.grazed = (p) => felt('bone', p);
  f.within = (x, y, z, pad = 0) => { _e.set(x, y, z); const k = touch(f, _e, pad); if (k) felt(k, _e); return !!k; };
  /* a blade goes for a sail, or for what is laid bare, before the bone it meets on the way */
  f.swept = (att, b0, t0, b1, t1, o) => { let best = null; for (let s = 1; s <= 3 && (!best || best === 'bone'); s++) for (let k = 0; k <= 7; k++) { const u = s / 3, w = k / 7 * 1.12; _a.lerpVectors(b0, b1, u); _b.lerpVectors(t0, t1, u); _a.lerp(_b, w); const q = touch(f, _a, 0.14); if (q && (!best || q !== 'bone')) { best = q; o.copy(_a); if (q !== 'bone') break; } } if (best) felt(best, o); return !!best; };
  f.shove = (p) => { if (e.state === 'dive' && e.v > 9) return; let px = 0, pz = 0; const push = (q, r, top) => { if (q.y - r > p.pos.y + p.height * 0.75 || q.y + top < p.pos.y + 0.2) return; const dx = p.pos.x + px - q.x, dz = p.pos.z + pz - q.z, l = Math.hypot(dx, dz), w = r + p.radius - l; if (w > 0) { const m = Math.min(w, 0.25); px += (l > 1e-3 ? dx / l : 1) * m; pz += (l > 1e-3 ? dz / l : 0) * m; } }; push(body.head, 0.75, 0.8); for (let j = 1; j < 14; j++) { const r = thick(j * STEP) * 0.85; if (r > 0.2) push(body.p[j], r, r); } const l = Math.hypot(px, pz); if (l > 0) { const k = Math.min(l, 0.3) / l; p.pos.x += px * k; p.pos.z += pz * k; } };
  /* the view of one who has it marked: turned by its body more than by the sail that is marked, tipped up to it, and not
     swung about as it goes over */
  f.eye = (cam, p, dt) => {
    const q = body.p[3]; _c.copy(q).lerp(f.aimAt, e.ga ? 0.3 : open(f) ? 0.8 : 0.35);   /* (and not whipped about with its head) */ if (!e.look || e.look.distanceTo(_c) > 14) e.look = _c.clone(); else e.look.lerp(_c, 1 - Math.exp(-9 * dt)); const dx = e.look.x - p.pos.x, dz = e.look.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d > 1) { const go = angDelta(cam.yaw, dampAngle(cam.yaw, Math.atan2(-dx, -dz), 4.6 * sat((d - 1) / 3), dt)); if (!p.gliding) cam.yaw += clamp(go, -3.4 * dt, 3.4 * dt); } if (p.gliding) return; const want = open(f) ? 0.2 : clamp(0.2 - Math.atan2(e.look.y - p.pos.y - 1.2, d + 5) * 0.75, -0.3, 0.22); cam.pitch = damp(cam.pitch, want, 3, dt); cam.eyeFar = damp(cam.eyeFar || 0, open(f) ? 1.6 : 2.6, 2.5, dt);
  };
  const hurt = f.onHurt.bind(f); let last = f.hp; f.onHurt = (from, def, kx, kz) => {
    const lost = Math.max(0, last - f.hp), m = f.mode, k = e.partT === G.t ? e.part : open(f) ? 'open' : 'bone'; hurt(from, def, kx, kz); f.act = null; f.mode = m === 'hurt' ? 'move' : m; f.vel.set(0, 0, 0); f.post = 0; body.u.hit.value.set(e.hx, e.hy, e.hz); last = f.hp;
    if (f.ai !== 'fight') f.aggro(true);
    if (k[0] === 's') { const i = +k.slice(4); e.sail[i] -= lost / (1 - LV.web); if (e.sail[i] <= 0) { e.sail[i] = 0; cry('lv_tear', body.sailMid[i], 1); smart(e, i < 3 ? 1 : -1, 3 + (i % 3) * 3, 1, { i }); if (6 - sails(e) < 2 * (e.falls + 1)) { cry('lv_wince', body.head, 1); G.cam?.shake(0.12); } G.fx?.burst(body.sailMid[i], COLD, 26, 5, 0.09); G.hitstop = Math.max(G.hitstop, 0.1); e.shrugT = 0; e.inPass = 0; } else cry('lv_web', body.sailMid[i], 1); } else if (k === 'open' || k === 'gape') cry('lv_heart', _a.set(e.hx, e.hy, e.hz), 1);
    if ((def.shot || def.spell || def.word || from && from.pos && from.pos.distanceTo(body.p[4]) > 13) && !open(f) && !busy(e) && !gaping(f)) e.sting += lost;
    if (!def.shot && !open(f) && e.state !== 'rise' && !e.shrugT && ++e.inPass >= LV.glide.hits) { e.shrugT = G.t; cry('lv_coil', body.p[4], 1); }
  };
  const tick = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { last = f.hp; tick(dt, s); };
  /* as it is just after its first fall, for the link that shows it (game/jumps.js): two sails gone, along the apron before whoever is there */
  e.fell = () => { f.aggro(true); e.sail[3] = e.sail[4] = 0; e.torn[3] = e.torn[4] = 1; lay(e, 4, 0.95, -184.5, 1, 0); e.falls = 1; e.fallS = 1; e.strip = null; e.way = null; e.v = 0; e.landed = true; e.thudT = G.t; e.lowAt = f.hp; to(e, 'down'); e.t = -1.5; e.wince = null; f.anim.update(1e-3); };
  /* and as it is in the last of its wind, for another: two falls behind it, two sails left, and hardly a length of the railing (Session 4003) */
  e.late = () => { f.aggro(true); for (const i of [0, 2, 3, 5]) { e.sail[i] = 0; e.torn[i] = 1; } e.falls = 2; f.hp = Math.round(f.hpMax * 0.45); last = e.lowAt = f.hp; e.n = 4; e.firstDive = true; e.firstGust = false; e.callT = G.t; Apron.stage(2, e.head, true); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { Apron.keep(); const d = open(f) || e.state === 'rise'; if (!d) fall(f); e.shrugT = 0; e.blow = 0; e.windT = 0; e.ga = null; e.wince = null; hush(f); if (e.strip) { const m = e.strip.mid; f.pos.set(m[0], m[1] - 0.95, m[2]); } else { f.pos.set(clamp(body.p[4].x, -12, 12), 0, clamp(body.p[4].z, -193, -176)); if (Math.hypot(f.pos.x - 8, f.pos.z + 178) < 3) f.pos.z = -183; } die(from, kx, kz); };
  /* from its tail to its skull, once it has come down; what it dropped is thrown out of the last of it, where it can be walked to (fx/unmake.js; Session 3968) */
  comesApart(f, { school: 'wind', along: [0, 0, -1], secs: 4.4, size: 3, wait: (t) => t > 0.9 && ((e.landed && G.t - e.thudT > 0.7) || t > 5.5), holds: () => (open(f) || e.state === 'rise' ? 5.4 : 8.6), way: () => _way });
  const reset = f.reset.bind(f); f.reset = () => { hush(f); Apron.mend(); if (G.boss === f) G.boss = null; const keepB = { body, floor, head: e.head, dir: e.dir, trail: e.trail }; reset(); Object.assign(e, fresh(), keepB, { rim: null, up: null }); begin(); last = f.hp; };
  const dispose = f.dispose.bind(f); f.dispose = () => { hush(f); field = undefined; if (G.boss === f) G.boss = null; dispose(); floor.dispose(); body.dispose(); };
}

// ---- its way about the hall ----
// How the Sky Leviathan finds its way about the Old Gate's hall (Session 3709): from anywhere in it to anywhere in it, round
// the piers and the hanging stone, under the bridges and over them. The hall's air is cut into cubes of `C` metres, each
// one open or not (what is solid there is asked of the zone the first time a way comes to it, never all at once), and a
// way is the shortest through the open ones, then pulled straight wherever nothing stands between two of its points.
const C = 4, X0 = -50, Y0 = -43, Z0 = -194, NX = 26, NY = 27, NZ = 35, N = NX * NY * NZ;
const known = new Int8Array(N), cost = new Float32Array(N), from = new Int32Array(N), mark = new Uint32Array(N), shut = new Uint32Array(N); let turn = 0;
/* what stands in the hall can change (the bridge that is let down): asked afresh when it wakes */
function forget() { known.fill(0); if (field && standing().s === laid_) field.forget(); else field = undefined; }
function clear(x, y, z, r) { return !Zones.gate.blocked(x, y, z, r); }
/* room for a body this wide: what is built is asked at a girth, but the hall's own walls are ground that stands higher and are asked for only at a point, so they are felt for on every side */
const ROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
function roomy(x, y, z, r) { if (!clear(x, y, z, r)) return false; const Z = Zones.gate; for (const [a, b] of ROUND) if (y < Z.groundAt(x + a * r, z + b * r, y + 0.2) - 0.02) return false; return true; }
const at = (i, j, k) => i + NX * (j + NY * k), xOf = (n) => X0 + (n % NX) * C, yOf = (n) => Y0 + (Math.floor(n / NX) % NY) * C, zOf = (n) => Z0 + Math.floor(n / (NX * NY)) * C;
/* a cube is open if a body as thick as its ribs could be anywhere up or down the middle of it: no floor is thinner than the gaps */
function openAt(n) { let v = known[n]; if (!v) { const x = xOf(n), y = yOf(n), z = zOf(n); v = 1; for (const d of [-2, -1.2, -0.4, 0.4, 1.2, 2]) if (!roomy(x, y + d, z, 1.4)) { v = -1; break; } known[n] = v; } return v > 0; }
function straight(a, b, r = 1) { const l = a.distanceTo(b), n = Math.max(1, Math.ceil(l / 0.7)); for (let i = 1; i <= n; i++) { const u = i / n; if (!roomy(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, r)) return false; } return true; }
/* the open cube nearest a point, or -1 */
function near(p, far = 3) {
  const i = clamp(Math.round((p.x - X0) / C), 0, NX - 1), j = clamp(Math.round((p.y - Y0) / C), 0, NY - 1), k = clamp(Math.round((p.z - Z0) / C), 0, NZ - 1); let best = -1, bd = 1e9;
  for (let r = 0; r <= far && best < 0; r++) for (let c = Math.max(0, k - r); c <= Math.min(NZ - 1, k + r); c++) for (let b = Math.max(0, j - r); b <= Math.min(NY - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(NX - 1, i + r); a++) {
    if (Math.max(Math.abs(a - i), Math.abs(b - j), Math.abs(c - k)) !== r) continue; const n = at(a, b, c), d = (xOf(n) - p.x) ** 2 + (yOf(n) - p.y) ** 2 + (zOf(n) - p.z) ** 2; if (d < bd && openAt(n)) { bd = d; best = n; }
  }
  return best;
}
/* the nearest place to a point that it could be */
function room(p) { if (clear(p.x, p.y, p.z, 1.4)) return p; const n = near(p); return n < 0 ? null : new V3(xOf(n), yOf(n), zOf(n)); }
const heap = [], keys = [];
const push = (n, k) => { let i = heap.length; heap.push(n); keys.push(k); while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; } heap[i] = n; keys[i] = k; };
const pop = () => { const top = heap[0], n = heap.pop(), k = keys.pop(), l = heap.length; if (l) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= l) break; if (c + 1 < l && keys[c + 1] < keys[c]) c++; if (keys[c] >= k) break; heap[i] = heap[c]; keys[i] = keys[c]; i = c; } heap[i] = n; keys[i] = k; } return top; };
/* the points of a way from a to b, b the last of them and a not among them; null if there is none */
function route(a, b) {
  if (straight(a, b)) return [b.clone()]; const s = near(a), g = near(b); if (s < 0 || g < 0) return null;
  turn++; heap.length = keys.length = 0; const gx = g % NX, gy = Math.floor(g / NX) % NY, gz = Math.floor(g / (NX * NY)); let left = 9000, found = s === g;
  cost[s] = 0; mark[s] = turn; from[s] = -1; push(s, 0);
  while (heap.length && left-- > 0) {
    const n = pop(); if (shut[n] === turn) continue; shut[n] = turn; if (n === g) { found = true; break; } const i = n % NX, j = Math.floor(n / NX) % NY, k = Math.floor(n / (NX * NY));
    for (let c = -1; c <= 1; c++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      if (!u && !v && !c) continue; const p = i + u, q = j + v, w = k + c; if (p < 0 || q < 0 || w < 0 || p >= NX || q >= NY || w >= NZ) continue; const m = at(p, q, w); if (shut[m] === turn || !openAt(m)) continue;
      const d = cost[n] + Math.sqrt(u * u + v * v + c * c); if (mark[m] === turn && cost[m] <= d) continue; mark[m] = turn; cost[m] = d; from[m] = n; push(m, d + Math.hypot(p - gx, q - gy, w - gz));
    }
  }
  if (!found) return null; const back = []; for (let n = g; n >= 0; n = from[n]) back.push(new V3(xOf(n), yOf(n), zOf(n))); back.reverse(); back.push(b.clone());
  const out = []; let p = a, i = 0; while (i < back.length) { let j = Math.min(back.length - 1, i + 14); while (j > i && !straight(p, back[j])) j--; out.push(back[j]); p = back[j]; i = j + 1; } return out;
}

// ---- and the stone as it is drawn (Session 3856) ----
// The finder above knows what is solid, which is boxes and rounds; the hall's carving stands out of them, and its length swings
// inside the way its head took. So where any of it would touch stone it gives way there, and what is before and behind that gives a little with it.
// Where it goes, how fast and what it does are as they were: only the line it lies along bends.
let field, laid_ = ''; const push_ = Array.from({ length: NODES }, () => new V3()), sum_ = Array.from({ length: NODES }, () => new V3()), way_ = new V3(), WIDE = 3, GIVE = 24;   /* metres a second */
function standing() { const m = []; let main = false; G.scene.traverse((o) => { if (o.isMesh && /^(oldgate|hall|gate:(ornate|hung|short-up|vault-door|secret|wind-rings|ring\d+))$/.test(o.name)) { m.push(o); if (o.name === 'oldgate') main = true; } }); return { m, main, s: m.map((o) => { o.updateWorldMatrix(true, false); return o.uuid + o.matrixWorld.elements.join(); }).join() }; }
function stone() { if (field !== undefined) return field; const q = standing(); laid_ = q.s; return (field = q.main ? new StoneField(q.m, (x, y, z) => Zones.gate.blocked(x, y, z, 0), [-58, -47, -200, 58, 62, -44]) : null); }
/* a way out that is across the line, not along it: pushed back along itself a line only crumples where it goes in and where it comes out */
const _t1 = new V3();
function across(o, a, b) { _t1.subVectors(a, b); const l = _t1.length(); if (l < 1e-4) return o; _t1.divideScalar(l); o.addScaledVector(_t1, -o.dot(_t1)); const m = o.length(); return m > 0.05 ? o.multiplyScalar(1 / m) : o.set(0, 0, 0); }
/* the few lengths of a way that go through something solid, where no way round could be found, drawn aside until they do not */
function eased(w) {
  const n = w.length; if (n < 24) return w; const near_ = new Uint8Array(n); let any = false; for (let i = 0; i < n; i += 2) if (!clear(w[i].x, w[i].y, w[i].z, 0.7)) { any = true; near_.fill(1, Math.max(2, i - 16), Math.min(n - 2, i + 17)); } const F = any && stone(); if (!F) return w;
  const off = Array.from({ length: n }, () => new V3());
  for (let k = 0; k < 24; k++) {
    let hit = false; for (let i = 0; i < n; i++) { off[i].set(0, 0, 0); if (!near_[i]) continue; const d = F.far(w[i], way_), r = 1.1; if (d < r) { hit = true; off[i].copy(across(way_, w[Math.max(0, i - 3)], w[Math.min(n - 1, i + 3)])).multiplyScalar(Math.min(0.5, r - d)); } } if (!hit) break;
    /* spread along it, so that it bends and is not dented */
    for (let i = 2; i < n - 2; i++) { let b = 0, at_ = -1, bw = 0; for (let a = Math.max(2, i - 12); a <= Math.min(n - 3, i + 12); a++) { const c = 1 - Math.abs(a - i) / 13, m = off[a].lengthSq(); if (m && m * c * c > b) { b = m * c * c; at_ = a; bw = c; } } if (at_ >= 0) w[i].addScaledVector(off[at_], bw * Math.min(1, (i - 1) / 10)); }
  }
  return w;
}
const gave = new WeakMap(), sum1 = new V3();
function giveWay(P, k, dt) {
  const F = stone(); if (!F) return; let G_ = gave.get(P); if (!G_) gave.set(P, (G_ = P.map(() => new V3()))); const was = P.map((q) => q.clone());
  for (let i = 0; i < 6; i++) {
    let any = false; for (let j = 0; j < NODES; j++) { const r = thick(j * STEP) + 0.12, d = F.far(P[j], way_); across(way_, P[Math.max(0, j - 1)], P[Math.min(NODES - 1, j + 1)]); push_[j].copy(way_).multiplyScalar(d < r ? r - d : 0); if (d < r) any = true; sum_[j].set(0, 0, 0); } if (!any) break;
    /* a length that has something through it goes round it all on one side: the side most of it is nearest, or the side it was on */
    for (let j = 0; j < NODES; j++) { if (!push_[j].lengthSq()) continue; let e = j; sum1.set(0, 0, 0); while (e < NODES && (push_[e].lengthSq() || (e + 1 < NODES && push_[e + 1].lengthSq()))) { sum1.add(push_[e]).addScaledVector(G_[e], 0.7); e++; } const l = sum1.length(); if (l > 1e-3) { sum1.multiplyScalar(1 / l); for (let a = j; a < e; a++) if (push_[a].dot(sum1) < 0) push_[a].copy(sum1).multiplyScalar(push_[a].length()); } j = e; }
    /* each part as far as the most that is asked of it by itself or by what is near it on its length */
    for (let j = 0; j < NODES; j++) { let best = 0; for (let a = Math.max(0, j - WIDE); a <= Math.min(NODES - 1, j + WIDE); a++) { const w = 1 - Math.abs(a - j) / (WIDE + 1), l = push_[a].length() * w; if (l > best) { best = l; sum_[j].copy(push_[a]).multiplyScalar(w); } } }
    for (let j = 0; j < NODES; j++) P[j].addScaledVector(sum_[j], k);
  }
  /* and never faster than a body goes */
  for (let j = 0; j < NODES; j++) { way_.subVectors(P[j], was[j]).sub(G_[j]); const l = way_.length(), m = GIVE * dt; if (l > m) way_.multiplyScalar(m / l); G_[j].add(way_); P[j].copy(was[j]).add(G_[j]); }
}
/* how much a sail is in the way of stone, 0 to 1: at its middle and at its tip */
function reach(B, i) { const F = stone(); if (!F) return 0; const d = Math.min(F.far(B.sailMid[i]) - 0.2, F.far(B.tri[i][1]) + 0.1); return 1 - sat(d / 0.9); }
