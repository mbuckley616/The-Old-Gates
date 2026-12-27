/* The Gilded Coast, piece 23: the city's own guards, standing and walking (Session 3737). What a piece is and what its row may hold:
   the head of world/coast-parts.js. Its ground: none, they walk over all of it. What they wear and carry is coast-guards-kit.js.

   They are not the Crown's watch. White and red with old gilt and plumes at the palace, a red sash and a stave on the quays, and at
   Portclare's gate one bored man. No name, no line of talk, and no law: they stand, look at whoever passes, nod, step out of a
   horse's way (game/makeway.js, which asks `Patrol.posts` and the rounds) and fight what attacks the city (actors/crown.js).

   THE STANDING WATCH (`WATCH`), a man a row: where he stands, the way he faces, by day, by night ('t': with a lantern).
   THE CHANGING OF THE GUARD (`drill`): four men stand before the palace's gate, two and two, and at `HOURS` four others march out of it in
   two close files to a drum, behind an officer; they halt, ground their partisans with one sound, salute, and stand out beside the old
   four; the officer turns about and goes back between them, and the old four fall in behind him. A minute. Where each of them is, is a
   sum of the hour and nothing else, so nothing is saved and a clock moved by hand leaves it right.
   THE WALKING WATCH: rounds of world/patrol.js: a pair on the Avenue by day, one man by night with a lantern on the terrace over the
   canals, one on the palace's roofs. Every number a first guess */
import { G } from '../game/ctx.js';
import './coast-ways.js';   /* the places one may ask the way to (Session 3787), on a line of its own */
import { heldItem } from '../actors/rig.js';
import { Sound } from '../core/audio.js';
import { Zones } from './collide.js';
import { addRound, Patrol, PATROL } from './patrol.js';
import { zPost } from './coast-guards-places.js';
import { guardLook, body, deck, bearing, items, sling, COURT, Distant, SEEN, FAR, SPARK } from './coast-guards-kit.js';
import { damp, dampAngle, angDelta, smooth, lerp } from '../core/util.js';

const { WATCH, X0, GATE_Z } = zPost, PI = Math.PI;   /* a body faces (-sin yaw, -cos yaw): 0 is north */
export const SHIFT = { day: 6.4, night: 19 };
const isDay = (h) => h >= SHIFT.day && h < SHIFT.night;

/* ---------------- the changing of the guard ----------------
   All of it is one sum of the seconds since the hour struck. `V`, how fast they march; `BEAT`, seconds to a step (actors/anim.js walks at
   that by itself at that speed), and to a stroke of the drum. Two ranks of two, 1.2 m apart, the officer and the drummer 2 m before them */
export const HOURS = [9, 12, 15, 18];
const V = 1.65, BEAT = (0.92 - 0.047 * V) / 2, R0 = GATE_Z - 34, GAP = 1.2, LEAD = 2, POST = 4.4, STAND = 3.2, FILE = 0.6, DOOR_Z = -334.5, DOOR_X = 8.7;
const rank = (r) => R0 + GAP * r, W1 = DOOR_X - FILE;
const H = (W1 + DOOR_Z - (R0 - LEAD)) / V;                   /* they halt, all at once */
const T_DOWN = H + 0.5, T_UP = H + 1.1, T_LOW = H + 3.8, T_OUT = H + 4.4, T_IN = T_OUT + (STAND - FILE) / 1.5, T_ABOUT = H + 5.2, T_LEAD = H + 5.8;
const CORNER = rank(1) + 2.6, T_OLD = T_LEAD + (CORNER - (R0 - LEAD) + LEAD - 2.6 - (POST - FILE)) / V, T_WIDE = T_OLD + 2.2, T_LAST = T_WIDE + 1.7;
export const LASTS = T_LEAD + (DOOR_Z - (R0 - LEAD) + W1 + LEAD + GAP) / V;   /* seconds; an hour of the day is a hundred */
/* what is heard of it: a stroke to a step while they march, and the poles, put down together. [seconds, what] */
const SCORE = []; for (const [a, b] of [[0, H], [T_LEAD, LASTS]]) for (let k = Math.ceil(a / BEAT - 0.01); k * BEAT < b - 0.05; k++) { const n = k % 8; SCORE.push([k * BEAT, n === 7 ? 'guard_ruff' : n % 2 && n !== 5 ? 'guard_tap' : 'guard_drum']); }
for (const t of [T_DOWN, T_LOW, T_LAST]) SCORE.push([t, 'guard_ground']); SCORE.sort((a, b) => a[0] - b[0]);
/* a way made of straight pieces, walked at V: where one is `a` metres along it, or nothing before it begins and after it ends */
const way = (P, a) => { if (a < 0) return null; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (a <= l) return [lerp(P[i - 1][0], P[i][0], a / l), lerp(P[i - 1][1], P[i][1], a / l), Math.atan2(P[i - 1][0] - P[i][0], P[i - 1][1] - P[i][1])]; a -= l; } return null; };
const since = (hour) => { let n = 0, t = 1e9; for (const h of HOURS) if (hour >= h) { n++; t = (hour - h) * 100; } return [n, t]; };
/* the ten: 0 to 3 are one guard, 4 to 7 the other, 8 the officer, 9 the drummer. Where one of them is at an hour, or nothing where he is
   within. An even number of changes a day, so the same four have the night */
export function drill(i, hour, out = {}) {
  const [n, t] = since(hour), sx = i & 1 ? 1 : -1, X = (d) => X0 + sx * d, over = t >= LASTS; Object.assign(out, { present: 0, carry: 0, yaw: 0, march: false, beat: null });
  const put = (q) => { if (!q) return null; out.x = q[0]; out.z = q[1]; out.yaw = q[2] || 0; return out; }, marching = (q) => { out.carry = 1; out.march = true; if (i === 9) out.beat = t / BEAT; return put(q); };
  const saluting = smooth(T_UP, T_UP + 0.6, t) - smooth(T_LOW - 0.6, T_LOW, t);
  if (i >= 8) {
    if (over) return null; const z = R0 - LEAD, home = [[X(FILE), z], [X(FILE), DOOR_Z], [X(DOOR_X), DOOR_Z]];
    if (t < H) return marching(way(home.slice().reverse(), V * t)); if (t >= T_LEAD) return marching(way(home, V * (t - T_LEAD)));
    if (i === 8) out.present = saluting; return put([X(FILE), z, sx * PI * smooth(T_ABOUT, T_ABOUT + 0.5, t)]);
  }
  const on = (i >> 2) === (n & 1), z = rank((i >> 1) & 1), r = (i >> 1) & 1;
  if (over) return on ? put([X(POST), z]) : null;
  if (on) {   /* he who comes */
    if (t < H) return marching(way([[X(DOOR_X), DOOR_Z], [X(FILE), DOOR_Z], [X(FILE), z]], V * t - LEAD - GAP * r));
    out.present = saluting; out.carry = 1 - smooth(T_DOWN - 0.22, T_DOWN, t) + smooth(T_OUT - 0.2, T_OUT, t) - smooth(T_LAST - 0.22, T_LAST, t);
    const a = smooth(T_OUT, T_IN, t), b = smooth(T_WIDE, T_WIDE + 1.1, t), side = a > 0.03 && a < 0.94 || b > 0.05 && b < 0.9; return put([X(lerp(lerp(FILE, STAND, a), POST, b)), z, side ? -sx * PI / 2 : 0]);
  }
  /* he who goes: back out of his place, in behind the officer, and away */
  if (t >= T_OLD) return marching(way([[X(POST), R0], [X(POST), CORNER], [X(FILE), CORNER], [X(FILE), DOOR_Z], [X(DOOR_X), DOOR_Z]], V * (t - T_OLD) + GAP * r));
  out.present = saluting; out.carry = smooth(T_OLD - 0.3, T_OLD, t); return put([X(POST), z]);
}
/* the drum and the poles: near by, from where they are; further off flat and faint, to `HEARD` metres */
const HEARD = 330;
let heard = -1;
function sound(hour, p) {
  const [, t] = since(hour); if (t > LASTS) { heard = -1; return; } const was = heard; heard = t; if (was < 0 || t < was || t - was > 0.4) return;
  for (const [at, what] of SCORE) if (at > was && at <= t) { const q = drill(9, hour, _r) || { x: X0, z: DOOR_Z }, d = Math.hypot(p.pos.x - q.x, p.pos.z - q.z); if (d < 45) Sound.play(what, { at: { x: q.x, y: 37, z: q.z }, vol: 1.4 }); else if (d < HEARD && what !== 'guard_ground') Sound.play(what + '_far', { vol: 0.34 * (1 - (d - 45) / (HEARD - 45)) ** 1.6 }); }
}

/* ---------------- one who stands (and the eight, who move) ---------------- */
const _v = new THREE.Vector3(), _q = {}, _r = {};
class Sentry {
  constructor(p, row, group) {
    const [id, x, z, yaw, day, night] = row; Object.assign(this, guardLook(p.drill && +id > 7 ? (id === '8' ? 'officer' : 'drummer') : p.kind, p.id + ':' + id));
    Object.assign(this, { post: p, id: p.id + ':' + id, short: id, x, z, home: yaw, yaw, day: !!day, night: !!night, torch: night === 't', group, on: null, away: false, near: false, nodT: -9, lit: null, rig: null, present: 0, idle: p.kind === 'port', y: null });
    this.pos = new THREE.Vector3(x, 0, z); this.st = { x, y: 0, z, yaw, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: true, block: false, action: null, gesture: null, look: null };
    this.fire = { x: 0, y: 0, z: 0, r: 0.2, zone: 'coast', torch: true };
  }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  hide() { if (this.rig) this.rig.root.visible = false; this.near = false; this.douse(); }
  /* a fighting body stands in for him while there is something to fight, dressed as he is */
  show(on, sol, st) { this.away = !on; if (!on && st.sol && st.sol !== this.sol) { this.sol = st.sol; arm(st.sol, this); } if (on) this.sol = null; }
  /* one who marches and finds you in his way goes round you, on whichever side leaves his fellow room; the officer looks at you as he comes */
  round(dt, p) {
    const fx = -Math.sin(this.home), fz = -Math.cos(this.home), ex = p.pos.x - this.x, ez = p.pos.z - this.z, a = ex * fx + ez * fz, o = -ex * fz + ez * fx, out = Math.sign((this.x - X0) * -fz) || 1, r = o * out;   /* a, ahead; r, how far you are to his outer side */
    let want = 0; this.meets = false; if (this.march && Math.abs(p.pos.y - this.y) < 2.5 && !p.dead) { this.meets = a > -0.5 && a < 6 && Math.abs(o) < 2.2; if (a > -0.9 && a < 2.6 && Math.abs(r) < 0.95) want = out * (r > 0.35 ? r - 0.95 : r + 0.95); }
    this.aside = dt > 0 ? damp(this.aside || 0, want, 4.5, dt) : this.aside || 0; if (Math.abs(this.aside) > 0.002) { this.x += -fz * this.aside; this.z += fx * this.aside; }
  }
  floor() { return Zones.coast.groundAt(this.x, this.z, (this.post.y ?? 36) + 1); }
  update(dt, hour, p, leapt, far) {
    let vx = 0, vz = 0;
    if (this.post.drill) {
      const i = +this.short, q = drill(i, hour, _q); this.on = !!q; if (!q) { this.hide(); this.y = null; return; }
      if (dt > 0) { const e = drill(i, hour + 0.0002, _r); if (e) { vx = (e.x - q.x) / 0.02; vz = (e.z - q.z) / 0.02; } }
      this.x = q.x; this.z = q.z; this.home = q.yaw; this.present = q.present; this.carry = q.carry; this.beat = q.beat; this.march = q.march; this.y = this.floor();
    } else if (this.y === null) this.y = this.floor();
    if (this.post.drill) this.round(dt, p);
    this.pos.set(this.x, this.y, this.z);
    const dx = p.pos.x - this.x, dz = p.pos.z - this.z, d = Math.hypot(dx, dz);
    if (!this.post.drill) { const due = isDay(hour) ? this.day : this.night; if (this.on !== due && (this.on === null || leapt || d > 75)) this.on = due; }
    if (!this.on || this.away || d > FAR) { this.hide(); return; }
    const dark = hour >= PATROL.dusk || hour < PATROL.dawn, lit = this.torch && dark;
    const wait = !this.rig && !leapt && Guards.made > 0; if (!this.rig && d <= SEEN && !wait) Guards.made++;   /* bodies are made one a frame */
    if (d > SEEN || wait) { this.hide(); far.add(this.x, this.y, this.z, this.home, this.scale, lit); return; }
    if (!this.rig) { body(this, this.group); if (this.kind === 'drummer') sling(this); }
    if (lit !== this.lit) { this.lit = lit; this.anim.hold(...items(this.kind, lit)); }
    const level = Math.abs(p.pos.y - this.y) < 2.5 && !p.dead, busy = this.post.drill && since(hour)[1] < LASTS, close = d < 3.6 && level && !busy;
    if (close && !this.near && !this.idle) this.nodT = G.t + 0.25; this.near = close;
    /* he keeps his front and turns his head; stood before, he turns to face you by as much as a man at his post may */
    const off = angDelta(this.home, Math.atan2(-dx, -dz)), want = close ? this.home + Math.max(-0.7, Math.min(0.7, off)) : this.home;
    this.yaw = dt > 0 && !leapt ? dampAngle(this.yaw, want, busy ? 11 : 2.6, dt) : want;
    if (d < 0.75 && d > 1e-3 && level && p.mode !== 'roll') { const k = (0.75 - d) / d; _v.set(p.pos.x + dx * k, p.pos.y, p.pos.z + dz * k); if (!Zones.coast.resolve(_v, 0.3, p.pos.y, 1.8)) { p.pos.x = _v.x; p.pos.z = _v.z; } }   /* a body is not walked through */
    const s = this.st; s.x = this.x; s.y = this.y; s.z = this.z; s.yaw = this.yaw; s.vx = vx; s.vz = vz; s.gesture = bearing(this); s.look = this.kind === 'officer' && this.meets && d > 0.4 ? p.headPos(_v) : d < 9 && level && !busy && Math.abs(off) < 2.2 && !(this.idle && !close && !(this.watch > 0.1)) ? p.headPos(_v) : null;
    if (this.march) this.anim.phase = ((since(hour)[1] - dt) / (2 * BEAT) + 10) % 1;   /* all in step, and the drum with them */
    this.rig.root.visible = true; this.anim.update(dt, s);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_v)) { this.fire.x = _v.x; this.fire.y = _v.y; this.fire.z = _v.z; if (d > SPARK) far.spark(_v); if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}
/* one who fights is dressed as the man he stands in for, and has a sword or his stave in hand */
function arm(sol, m) { if (!sol || !sol.rig) return; deck(sol.rig, m.kind, m.look); sol.anim.hold(heldItem(COURT.includes(m.kind) ? 'steelsword' : 'ironsword'), null); }

/* ---------------- those who walk ---------------- */
/* a day of there and back along a line, as many times as fit, a halt at each end */
function rounds(P, faceA, faceB, least = 0.08) {
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const go = len / (PATROL.pace * 100), n = Math.max(1, Math.floor(24 / (2 * (go + least)))), wait = (24 - 2 * n * go) / (2 * n), back = P.slice().reverse(), out = [{ go: [P[0]] }];
  for (let i = 0; i < n; i++) out.push({ go: P }, { wait, yaw: faceB }, { go: back }, { wait: i === n - 1 ? Math.max(0, wait - 0.001) : wait, yaw: faceA }); return out;
}
const man = (kind, id, torch) => ({ ...guardLook(kind, id), torch, armed: true, items: (lit) => items(kind, lit), pose: bearing, after(w) { deck(w.rig, kind, w.look); w.rig.mesh.frustumCulled = true; } });
const round = (id, P, a, b, men, o) => { addRound('coast-' + id, { zone: 'coast', steps: rounds(P, a, b), men, right: 0, seen: SEEN, says: [], title: 'On watch', ...o }); return 'coast-' + id; };
export const COAST_ROUNDS = [
  round('avenue', [[118, -410], [398, -410]], PI / 2, -PI / 2, [man('palace', 'av:a'), man('palace', 'av:b')], { abreast: 1.2, right: 0.6, level: () => 36.1, when: isDay }),
  round('canals', [[485.7, 34], [485.7, 232]], -PI / 2, -PI / 2, [man('quay', 'canal', true)], { level: () => 22, when: (h) => !isDay(h) }),
  round('roofs', [[443.6, -316], [443.6, -24]], 0, PI, [man('palace', 'roof', true)], { level: () => 64, hold: true }),
];

/* ---------------- the whole watch ---------------- */
export const Guards = {
  zone: 'coast', men: [], far: null, hour: undefined, made: 0,
  update(dt, hour, p) {
    if (!p || G.opening) return; const leapt = this.hour === undefined || Math.abs(hour - this.hour) > 0.25; this.hour = hour;
    this.far.begin(); this.made = 0; if (dt > 0) sound(hour, p);
    for (const m of this.men) m.update(dt, hour, p, leapt, this.far);
    for (const id of COAST_ROUNDS) for (const w of Patrol.pairs[id] || []) {
      const d = Math.hypot(p.pos.x - w.x, p.pos.z - w.z), dark = hour >= PATROL.dusk || hour < PATROL.dawn; if (w.out && w.seen && !w.away && d >= SEEN && d < FAR) this.far.add(w.x, w.y, w.z, w.yaw, w.scale, w.man.torch && dark);
      else if (w.lit && d > SPARK && w.rig.root.visible && w.anim.flame(_v)) this.far.spark(_v);
    }
    this.far.end();
  },
  talkers() { return []; },
};
function build(g) {
  import('./coast-roomfolk.js').catch((e) => { console.error('coast room folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });   /* who is in the rooms (Session 3749) */
  Guards.men = WATCH.flatMap((p) => p.men.map((r) => new Sentry(p, r, g))); Guards.far = new Distant(40, g);
  for (const p of WATCH) {
    const men = Guards.men.filter((m) => m.post === p), n = men.length, list = men.map((m) => { const st = { id: m.short, look: m.look, scale: m.scale, weapon: 'sword', shield: false, hp: PATROL.hp, power: PATROL.power,
      where: () => (G.patrolOff ? null : !m.on && m.away && p.drill ? { x: X0 + (+m.short & 1 ? 2.4 : -2.4), z: GATE_Z + 6 + 1.4 * (+m.short >> 1), yaw: Math.PI, y: 36 } /* (called out to a fight in the changing, and his guard has gone in since: he goes in by the gate) */ : !m.on || m.y === null ? null : { x: m.x, z: m.z, yaw: m.home, y: m.y, hold: p.hold }), show: (on, sol) => m.show(on, sol, st) }; return st; });
    if (G.crownPost) G.crownPost({ id: 'coast-' + p.id, zone: 'coast', x: p.at ? p.at[0] : men.reduce((s, m) => s + m.x, 0) / n, z: p.at ? p.at[1] : men.reduce((s, m) => s + m.z, 0) / n, rooms: null, stations: () => list });
  }
  if (!Patrol.posts.includes(Guards)) Patrol.posts.push(Guards);
}
export const GUARDS = { id: 'guards', order: 23, replaces: [], build,
  jumps: (kit) => ({
    'coast-guard': { name: 'The Gilded Coast: the changing of the guard', what: 'in the Great Court, before the palace’s gate, as the guard is about to change: an officer, a drummer and eight men, in about a minute. You are on the steps of the fountain', hour: 11.95, zone: 'coast', say: 'Wait. It begins at noon.', at: kit.facing(430, -398.7, 430, -387), y: 36.4, setup() { kit.glider(200); } },
    /* two of the rooms at the hour their people make them (`coast-roomfolk.js`; Session 3749) */
    'coast-inn-evening': { name: 'The Gilded Coast: the sailors’ inn, full', what: 'inside the inn on the canals at eight in the evening: a game of cards under the windows, men at supper, a girl with a tray, and an old sailor on his feet with a squeezebox. All the rooms on the Coast now have people in them at the hours they are used. They nod and let you by, and none of them speaks', hour: 20, zone: 'coast-inn', say: 'Walk among the tables.', at: [1.1, 0.3, 0.7], y: 0, setup() {} },
    'coast-fort-night': { name: 'Portclare: the last man in the fort', what: 'inside the old fort above the harbour, late at night. It had a garrison once. There is one old man left, in his chair, with one candle', hour: 23, zone: 'coast-fort', say: 'Go in quietly.', at: [0, 2.8, 0], y: 0, setup() {} },
    'coast-hotel-dinner': { name: 'The Gilded Coast: dinner at the grand inn', what: 'the dining room over the hall of the grand inn on the Avenue, at half past eight in the evening: three tables taken, and a footman going between them with a tray', hour: 20.5, zone: 'coast-hotel', say: 'Walk round the tables, then down to the hall.', at: [0.8, 3.9, 1.2], y: 4.45, setup() {} },
    'coast-poor-late': { name: 'The Gilded Coast: the bowl under the plate', what: 'the poor house at the blind alley, at a quarter to eleven at night. Eight live in its two rooms. The eldest boy is late in and at his supper, with his mother sitting by him; the rest are asleep upstairs', hour: 22.75, zone: 'coast-poor', say: 'Go up and see them asleep.', at: [-1.0, 1.2, 0.22], y: 0, setup() {} },
    'coast-watch': { name: 'The Gilded Coast: the quays’ guard', what: 'on the river’s quay below the city, in the evening, by two of the men who keep it', hour: 18.4, zone: 'coast', say: 'Walk past them.', at: kit.facing(359, -309, 354.6, -315.5), y: 3.2, setup() { kit.glider(200); } },
  }),
};
