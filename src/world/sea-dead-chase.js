/* The chase (Session 3969). Michael, 28 Dec 2026, of the race home over the drowned town as it was: "It's too scripted. I kept trying to see what would happen if I stopped skating, and if I tried
   to swim it. Also, it felt like there were way too many drowned skeletons, and they spawned too aggressively, and just sat still. I'd rather have ones that can just about catch you at a sprint
   while swimming, but are totally outclassed if you skate. I also want someone to feel a bit of panic if their magic starts to run low and they realize they may not make it. The drowned should
   only chase you a bit further past the jagged rocks, but should turn back after 25 meters or so."
     So nothing comes up at a place because you have come to it. Each of them (world/sea-dead.js has the list) lies somewhere, wakes there, and from then on is a swimmer with a place, a
   heading and a speed, and one wish. What it wishes for is read off what you do, and every way there is of going home has an answer of its own:
     you skate      it heads for where you will be, not where you are, and is left behind: four metres a second against your seventeen. It lunges if you pass close, and has nothing to show for it
     you stand still on the ice      they come up round you from more than one side, their hands come up over the ice at your ankles, and it goes: `tell` seconds of it. Then you are swimming
     you swim       the nearest are at your heels, a little faster than you at a sprint; what happens when they come up with you is the fight in the water (sea-dead-fight.js, drowner.js), `most` at once
                    and one hold at a time, done at a swimmer's pace (`Shoal.haste`)
     you climb out, on a roof, a rock, the tower      they gather round it as near as they can come, and stand in the water looking up. Your breath and your magic come back. Low down at its edge, within their reach, one has you by the ankle (`ankle`, sea-dead.js; Session 4073)
     you are past the rocks      each goes on `turn` metres outside them and no farther: slows, stands, looks after you, and sinks. It lies down where it lay, and is there if you come back
     the bell is rung      all of that is over, and there are many more of them: sea-dead-lure.js
   HOW MANY. No more than `most` at once. Those about the tower's foot are up already; those in the streets come up out of the dark one after another, `after` seconds apart. One you have killed is dead for
   `beaten` seconds, and longer if you are by. THE COST is the ordinary cost of skating, and nothing here holds it, gives it back or takes more of it (game/schools.js, `ice`): what the last third of it is
   like is there too (`thin`).
   Nothing here is saved, and nothing here decides anything by a frame: a place is a place. Rolls that are only for the look are `R`. First guesses, measured in the devlog */
import { G, say } from '../game/ctx.js';
import { rng, clamp, damp, dampAngle, angDelta, lerp, smooth, sat } from '../core/util.js';
import { FAR } from '../actors/dead.js';
import { Zones } from './collide.js';
import { Swell } from './swell.js';
import { ANKLE, NONE, WET, dry, place, pose, ring, skating, spray } from './sea-dead.js';
import { swim } from './sea-dead-lure.js';
import { Waters } from './sea-dead-way.js';
import { Under } from '../fx/underwater.js';

export const CHASE = { swim: 4.15, odd: 0.16 /* no two quite as fast */, turn: 25, spread: 1.7, apart: 1.7, fight: 6.5, slow: 5 /* skating slower than this, you can be reached */, reach: 1.9, tell: 0.9, stand: 3, sink: 0.4, rest: 5, lunge: 3.2, trip: 1.8, wake: 11, rise: 3, later: 6, most: 11, after: 2.5, beaten: 300 };
const R = rng('sea:dead:chase'), TAU = Math.PI * 2, _v = new THREE.Vector3(), _w = new THREE.Vector3();
const free = (x, z, r = 0.45) => { const Z = Zones.sea; return !Z.blocked(x, -0.3, z, r) && !Z.blocked(x, -1, z, r); };

const clear = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.4); for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };

/* one of them begins: from where it lies, seen to come up */
export function rouse(b, D, deep = 0) { b.hunt = { hd: b.yaw, v: 0, back: 0, hand: b.i % 2 ? 1 : -1, look: 0, seat: null, seatT: 0, lay: 0, px: b.x, pz: b.z, stuck: 0, gone: 0, lie: 0, ph: R() * 9 }; b.want = 1; b.wait = 0; b.pace = 1.1; if (deep) { b.up = 1; b.deep = deep; b.hunt.from = deep; } }
/* and is as it was */
export function calm(b) { const h = b.hunt; b.hunt = null; b.lie = 0; if (h) b.rig.root.rotation.set(0, b.yaw, 0); }

/* where round one who has climbed out it can come to: outward along its own bearing till it is in open water */
function seat(b, h, p, low) {
  if (h.seat && G.t < h.seatT && Math.hypot(h.sx - p.pos.x, h.sz - p.pos.z) < 1.5) return h.seat; h.seatT = G.t + 1.2 + R() * 0.6; h.sx = p.pos.x; h.sz = p.pos.z;
  const a = b.i * 2.39996; for (let r = low ? 0.8 : 2.4 + (b.i % 3) * 1.1; r < 22; r += 0.6) { const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; if (free(x, z, 0.7) && free(x + Math.cos(a) * 0.6, z + Math.sin(a) * 0.6, 0.5)) return (h.seat = [x, z]); } return (h.seat = [b.x, b.z]);
}
/* a way that is open, as near the one wanted as there is; round a house on the hand it has begun on */
function steer(b, h, want) {
  const ok = (a, l) => free(b.x - Math.sin(a) * l, b.z - Math.cos(a) * l, 0.5); if (ok(want, 1.4) && ok(want, 3.2)) return want;
  for (const k of [0.4, 0.8, 1.2, 1.6, 2.1]) for (const s of [h.hand, -h.hand]) if (ok(want + s * k, 1.4) && (k > 1.2 || ok(want + s * k, 2.6))) { h.hand = s; return want + s * k; } return want + h.hand * 2.6;
}
/* moved: round the corner of what it meets, on the hand it is going. One that has been pushed into something is let out of it, by the nearest way */
const BENDS = [0, 0.5, -0.5, 1, -1, 1.45, -1.45, 1.9, -1.9, 2.4];
function move(b, h, vx, vz, dt) {
  const l = Math.hypot(vx, vz), m = Math.max(l, 1.2) * dt; if (!free(b.x, b.z)) { for (let r = 0.3; r < 4; r += 0.3) for (let k = 0; k < 8; k++) { const t = k / 8 * TAU; if (free(b.x + Math.cos(t) * r, b.z + Math.sin(t) * r)) { b.x += Math.cos(t) * m; b.z += Math.sin(t) * m; return; } } return; }
  if (l < 0.02) return; const a = Math.atan2(vz, vx); for (const k of BENDS) { const t = a + k * h.hand, x = b.x + Math.cos(t) * l * dt, z = b.z + Math.sin(t) * l * dt; if (free(x, z)) { b.x = x; b.z = z; return; } }
}

/* drawn: along the water when it swims, upright when it is slow or at you */
function draw(b, dt, at, mad) {
  const h = b.hunt, r = b.rig.root; h.lie = damp(h.lie, h.v > 1.6 && b.st === 'wait' || b.st === 'come' && h.v > 3 ? 1 : 0, 4, dt); if (h.lie < 0.02) h.lie = 0; b.lie = h.lie;
  if (h.lie > 0.25) { place(b, true, dt); swim(b, h, dt); b.yaw = dampAngle(b.yaw, h.hd, 7, dt); } else { const w = b.yaw; pose(b, dt, at, mad); if (h.lie > 0.05) b.yaw = w; place(b, true, dt); }
  if (!r.visible) return; const y = Swell.at(b.x, b.z); r.rotation.order = 'YXZ'; r.rotation.set(-lerp(b.lean || 0, 1.42, h.lie), b.yaw, 0.12 * h.lie * Math.sin(h.ph)); if (h.lie) r.position.y = lerp(b.y, lerp(y - 3.3, y - 0.62 - b.low * 0.6, smooth(0, 1, b.up)) - (b.deep || 0), h.lie);
  /* its wake: what it is seen by from the side, and from far off */
  if (G.noDraw || !G.fx || b.deep > 0.8 || b.up < 0.4) return; G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position); if (off > 200 || Math.random() > dt * (b.many || 1) * (h.v > 2 ? (off > 40 ? 12 : 16) : off > 25 ? 4 : 2)) return; const e = -1.3 * h.lie, wx = b.x + Math.sin(b.yaw) * e, wz = b.z + Math.cos(b.yaw) * e;
  for (let i = 0; i < 3; i++) G.fx.soft.emit(wx + (Math.random() - 0.5) * 0.8, y + 0.06, wz + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, i ? 0 : 0.8 * h.lie, (Math.random() - 0.5) * 0.6, off > 40 ? 2.2 : 1.4, off > 40 ? (h.v > 2 ? 0.26 : 0.17) : 0.13, 0.9, 0.96, 0.98, off > 40 ? 0.75 : 0.5, i ? 0 : 5, 1.2, off > 40 ? 0.2 : 0.12);
  if (h.v > 2 && Math.random() < 0.18) spray(b.x - Math.sin(b.yaw), b.z - Math.cos(b.yaw), 5, off > 40 ? 3.4 : 2.2);   /* an arm coming over */
}

/* all of them for one step. `D` is the place (world/sea-dead.js), `awake(b)` whether this one is of those that wake now. How many are up is handed back */
export function chase(D, dt0, p, awake) {
  const dt = dt0;
  const C = CHASE, L = D.list, sp = Math.hypot(p.vel.x, p.vel.z), swims = D.afloat, up = dry(p), high = p.pos.y - Swell.at(p.pos.x, p.pos.z), low = up && high < ANKLE.high, edge = D.o.edge || (() => -99), pOut = edge(p.pos.x, p.pos.z), pace = swims && sp > 1.2 ? Math.min(C.swim, sp + 0.6) : 0 /* what they swim at beside you: a little over your own, up to all they have */; let n = 0, near = 1e9, first = null;
  const WS = D.waters || (D.waters = new Waters(edge)), go = WS.ready; if (!go) WS.look(6); else if (G.t >= (D.wayT || 0) || G.t < (D.wayT || 0) - 1) { D.wayT = G.t + 0.35; WS.from(p.pos.x, p.pos.z); } const S = D.shoal; S.haste = pace; const wet = { ...WET, v: pace, on: pOut < C.turn + 4 }; if (!p.icy || sp > C.slow) D.still_ = 0; else D.still_ = (D.still_ || 0) + dt;
  const bell = D.lure && D.lure.on ? D.lure : null; D.turn_ = ((D.turn_ || 0) + 1) % 4;
  for (const b of L) {
    /* (of the bell's many tens, those that are still far off are seen to every other step, by twice as much) */
    const slow = S.doom && b.many && !b.dead && b.st === 'wait' && Math.hypot(p.pos.x - b.x, p.pos.z - b.z) > 16; if (slow && (b.i + D.turn_) % 2) { n++; continue; } const dt = slow ? dt0 * 2 : dt0;
    if (b.dead) { if (!b.over) { if (b.hunt) calm(b); S.mind(b, dt, p, NONE); pose(b, dt * 0.25, p.pos, false); place(b, false, dt); } continue; }   /* (one you have killed does not come after you) */
    let h = b.hunt;
    if (!h || h.gone) {
      if (!awake(b) || (h && G.t - h.gone < C.rest) || (pOut > 12 && !bell)) { if (b.up > 0) { b.want = 0; b.up = Math.max(0, b.up - C.sink * dt); pose(b, dt, p.pos, false); place(b, false, dt); } continue; }
      if (b.asleep && !bell) { if (Math.hypot(b.home[0] - p.pos.x, b.home[1] - p.pos.z) > C.wake || up || p.rapt) { if (b.up > 0) { b.up = 0; b.rig.root.visible = false; } continue; } b.x = b.home[0]; b.z = b.home[1]; rouse(b, D, Math.min(8, -Zones.sea.groundAt(b.x, b.z, -1) - 2)); say('undead_groan', _v.set(b.x, 0, b.z), 0.6); if (Under.built && !G.noDraw) for (let i = 0; i < 20; i++) Under.bubble(b.x + (Math.random() - 0.5), -4 - Math.random() * 3, b.z + (Math.random() - 0.5), 0.02 + Math.random() * 0.05, 0, 0.6, 0); }
      else rouse(b, D, b.up > 0 ? 0 : clamp(-Zones.sea.groundAt(b.x, b.z, -1) - 2, 0, 8)); h = b.hunt;
    }
    n++; const ox = p.pos.x - b.x, oz = p.pos.z - b.z, off = Math.hypot(ox, oz), over = edge(b.x, b.z), hears = !!bell && bell.hears(b); if (!hears && h.set) { h.set = false; h.seat = null; h.look = 0; spray(b.x, b.z, 5, 2); } if (hears && h.back && b.up > 0.3) { h.back = 0; b.want = 1; }
    const end = !hears && over > C.turn + (b.i % 5) * 0.8 - 1.6; if (end && !h.back && (b.st === 'come' || b.st === 'stalk')) S.loose(b);
    /* it has come to the bell, and stands. It costs next to nothing: it is moved by the swell and nothing else, and its look seen to one step in four */
    if (hears && h.set && b.up >= 1) { const s = bell.seat(b); if (s && Math.hypot(s[0] - b.x, s[1] - b.z) < 1.2) { h.v = 0; b.lean = b.flat = 0; b.tip = damp(b.tip, 0, 3, dt); b.grab = damp(b.grab, 0, 3, dt); b.wide = 0; if (h.lie < 0.3) b.hush = Math.min(1, b.hush + dt / 1.4); if (b.hush < 1 || h.lie > 0) draw(b, dt, p.pos, false); else { if (!G.noDraw && (b.i + D.turn_) % 4 === 0) pose(b, dt * 4, p.pos, false); else b.yaw = dampAngle(b.yaw, Math.atan2(b.x - p.pos.x, b.z - p.pos.z), 3.5, dt); place(b, true, dt * 0.3); } if (b.foe) S.put(b); continue; } h.set = false; } else if (b.hush) b.hush = Math.max(0, b.hush - dt / 0.5);
    /* 0. badly hurt: under, and off, and after you again when it comes up (until this was seen to here it stayed as it was, at your side, and no blow could find it) */
    if (b.st === 'away') { h.at = false; S.mind(b, dt, p, NONE); if (b.st !== 'away') b.up = Math.min(b.up, 0.4); draw(b, dt, p.pos, false); continue; }
    /* 1. in the water with it, and it has come up with you: the fight, at a swimmer's pace. And one that is hurt, held off or driven under sees that out */
    const busy = b.st !== 'wait'; if (!h.back && b.up > 0.5 && b.foe && ((busy && b.st !== 'wait') || (swims && !end && off < (h.at ? C.fight + 2 : C.fight)))) { const x = b.x, z = b.z; if (S.mind(b, dt, p, swims ? wet : up ? { ...NONE, near: 0 } : NONE)) { h.at = true; if (b.over) continue; const v = Math.hypot(b.x - x, b.z - z) / dt; h.v = damp(h.v, Math.min(v, 6), 6, dt); if (h.v > 0.5) h.hd = dampAngle(h.hd, Math.atan2(-(b.x - x), -(b.z - z)), 6, dt); draw(b, dt, p.pos, true); if (off < near) { near = off; first = b; } if (swims || b.st !== 'wait') continue; } }
    h.at = false; if (!(D.clasp && D.clasp.b === b)) { b.tip = damp(b.tip, 0, 5, dt); b.grab = damp(b.grab, 0, 9, dt); } b.wide = damp(b.wide || 0, 0, 6, dt); b.lift = 0;
    /* 2. far enough out: it stands, looks after you, and goes down */
    if (!h.back && end) { h.back = 1e-6; h.stay = C.stand + (b.i % 4) * 0.7; say('undead_groan', _v.set(b.x, 0, b.z), 0.6); }
    if (h.back) {
      h.back += dt; h.v = damp(h.v, 0, 1.6, dt); if (h.back > h.stay) { b.want = 0; b.up = Math.max(0, b.up - C.sink * dt); } move(b, h, -Math.sin(h.hd) * h.v, -Math.cos(h.hd) * h.v, dt); b.wide = 0;
      if (b.up <= 0) { calm(b); b.hunt = { gone: G.t }; b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.y = -9; if (b.foe) S.D.off(b); ring(b.x, b.z, 0.9); continue; } draw(b, dt, p.pos, false); if (b.foe) S.put(b); continue;
    }
    /* 3. up out of the deep */
    if (b.deep < 0 && !(D.clasp && D.clasp.b === b)) b.deep = Math.min(0, b.deep + dt); if (b.deep > 0) b.deep = Math.max(0, b.deep - (h.from ? C.rise : 1.5) * dt); if (h.from && b.deep <= 0) { h.from = 0; spray(b.x, b.z, 16, 4); say('step_water', _v.set(b.x, 0, b.z), 0.7); } const was = b.up; if (h.stuck <= 4) b.up = Math.min(1, b.up + b.pace * dt); if (was < 0.5 && b.up >= 0.5) { spray(b.x, b.z, 12, 3); say('step_water', _v.set(b.x, 0, b.z), 0.6); }
    /* 4. where it is going */
    let gx, gz, v = C.swim * (1 + C.odd * (((b.i * 0.618) % 1) - 0.45)), arrive = 0; const calmIce = p.icy && sp < C.slow && !up && !hears;
    if (hears) { const s = bell.seat(b); if (!s) { gx = b.x; gz = b.z; } else { [gx, gz] = s; if (Math.hypot(gx - b.x, gz - b.z) < 1) h.set = true; } arrive = 2.6; } else if (up || high > 3) { [gx, gz] = seat(b, h, p, low); arrive = 2.2; } else {
      const t = clamp(off / (sp + v), 0, 3.5), s = ((b.i % 5) - 2) * C.spread * Math.min(1, off / 14), k = off || 1; gx = p.pos.x + p.vel.x * t; gz = p.pos.z + p.vel.z * t;
      if (calmIce || (swims && off < 14)) { const a = b.i * 2.39996; if (off > 3) { gx += Math.cos(a) * 1.5; gz += Math.sin(a) * 1.5; } } gx += -oz / k * s; gz += ox / k * s;
    }
    const ex = gx - b.x, ez = gz - b.z, e = Math.hypot(ex, ez); if (arrive) v = Math.min(v, e * 1.4); if (calmIce && off < 0.7) v = 0; if (b.up < 0.5) v = 0;
    if ((h.look -= dt) <= 0) { h.look = 0.12 + R() * 0.08; if (e > 0.6) { const way = go && !WS.line(b.x, b.z, gx, gz) ? WS.toward(b.x, b.z, clear) : null; h.to = way === null ? steer(b, h, Math.atan2(-ex, -ez)) : way; h.way = way !== null; } if ((h.wait = (h.wait || 0) + 1) > 8) { h.wait = 0; if (v > 2 && Math.hypot(b.x - h.px, b.z - h.pz) < 1) { h.hand = -h.hand; h.stuck++; } else h.stuck = 0; h.px = b.x; h.pz = b.z; } }
    if (h.way) v = Math.max(v, 3); if (h.to !== undefined && e > 0.4) h.hd += clamp(angDelta(h.hd, h.to), -3.4 * dt, 3.4 * dt); h.v = damp(h.v, v, v > h.v ? 2.2 : 4, dt);
    /* one goes by within its reach at a skater's pace: it throws itself, and is too late */
    /* (after the bell, one who stands or creeps on the ice within its arms' reach is had by the ankles at once, and the ice with them; one who skates never is: Session 4119) */
    if (S.doom && p.icy && !skating(p) && off < C.trip && b.up > 0.9 && !p.rapt && !p.dead && G.t > (D.tripT || 0)) { D.tripT = G.t + 1; D.crack(p, b); }
    if (!hears && p.icy && sp > RUNS && off < C.lunge && G.t > (h.threw || 0)) { h.threw = G.t + 3; h.v = 6.5; h.hd = Math.atan2(-ox, -oz); spray(b.x, b.z, 18, 4.6); say('undead_groan', _v.set(b.x, 0, b.z), 0.9); say('step_water', _v.set(b.x, 0, b.z), 0.8); }
    let vx = -Math.sin(h.hd) * h.v, vz = -Math.cos(h.hd) * h.v; for (const q of L) if (q !== b && q.hunt && !q.hunt.gone && !q.dead && !q.hunt.set) { const x = b.x - q.x, z = b.z - q.z, l = Math.hypot(x, z); if (l < C.apart && l > 1e-3) { const m = (C.apart - l) * 1.6 / l; vx += x * m; vz += z * m; } } move(b, h, vx, vz, dt);
    /* (one that has got nowhere for six seconds, in some corner nobody has thought of, goes under and lies down again) */
    if (h.stuck > 4) { b.want = 0; b.up = Math.max(0, b.up - C.sink * 2 * dt); if (b.up <= 0) { calm(b); b.hunt = { gone: G.t }; b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.y = -9; if (b.foe) S.D.off(b); continue; } }
    /* 5. you stand on the ice, or creep on it, and it is there: under the ice, its hands up through it round your ankles, and then the ice goes. It strikes nothing (Session 4073) */
    const at = calmIce && b.up > 0.9 && off < C.reach && !p.rapt && !p.dead; h.lay = at ? h.lay + dt : Math.max(0, h.lay - dt); b.lift = at ? Math.min(1, h.lay / 0.4) : 0; if (calmIce && off < 3) b.deep = damp(b.deep, 1.05, 4, dt); if (at && h.lay - dt <= 0 && G.t > (h.told || 0) && (h.told = G.t + 3)) say('undead_groan', _v.set(b.x, 0, b.z), 1); if (at && h.lay > C.tell && D.still_ > 0.5) { D.crack(p, b); for (const q of L) if (q.hunt) q.hunt.lay = 0; }
    draw(b, dt, p.pos, true); if (b.foe) S.put(b); if (off < near) { near = off; first = b; }
  }
  D.nearest = near; D.ankle(dt, p);
  /* heard from where the nearest is, sooner the nearer */
  D.cry -= dt; if (D.cry <= 0 && first && n && !(bell && !bell.loosed) /* (they wait without a sound) */) { D.cry = lerp(0.9, 3, sat(near / 45)) * (0.7 + 0.6 * Math.random()); say('undead_groan', _v.set(first.x, 0, first.z), 0.85); if (near < 14 && first.hunt && first.hunt.v > 2) say('step_water', _v, 0.5); }
  return n;
}
const RUNS = 9;
