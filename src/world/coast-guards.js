/* The Gilded Coast, piece 23: the city's own guards, standing and walking (Session 3737). What a piece is and what its row may hold:
   the head of world/coast-parts.js. Its ground: none, they walk over all of it. What they wear and carry is coast-guards-kit.js.

   They are not the Crown's watch. White and red with old gilt and plumes at the palace, a red sash and a stave on the quays, and at
   Portclare's gate one bored man. No name, no line of talk, and no law: they stand, look at whoever passes, nod, step out of a
   horse's way (game/makeway.js, which asks `Patrol.posts` and the rounds) and fight what attacks the city (actors/crown.js).

   THE STANDING WATCH (`WATCH`), a man a row: where he stands, the way he faces, by day, by night ('t': with a lantern).
   THE CHANGING OF THE GUARD (`drill`): four men stand before the palace's gate, and at `HOURS` four others march out of it two by two,
   halt beside them, salute, take their places, and the old four march in: eight men, forty seconds. Where each of the eight is, is a
   sum of the hour and nothing else, so nothing is saved and a clock moved by hand leaves it right.
   THE WALKING WATCH: rounds of world/patrol.js: a pair on the Avenue by day, one man by night with a lantern on the terrace over the
   canals, one on the palace's roofs. Every number a first guess */
import { G } from '../game/ctx.js';
import { heldItem } from '../actors/rig.js';
import { Zones } from './collide.js';
import { addRound, Patrol, PATROL } from './patrol.js';
import { zPost } from './coast-guards-places.js';
import { guardLook, body, deck, bearing, items, Distant, SEEN, FAR, SPARK } from './coast-guards-kit.js';
import { dampAngle, angDelta, smooth, lerp } from '../core/util.js';

const { WATCH, X0, GATE_Z } = zPost, PI = Math.PI;   /* a body faces (-sin yaw, -cos yaw): 0 is north */
export const SHIFT = { day: 6.4, night: 19 };
const isDay = (h) => h >= SHIFT.day && h < SHIFT.night;

/* ---------------- the changing of the guard ---------------- */
export const HOURS = [9, 12, 15, 18];
const PACE = 1.65, RUN = 26, IN = RUN / PACE, TURN = 1.2, SALUTE = 3, SWAP = 4.2;
const T1 = IN, T2 = T1 + TURN, T3 = T2 + SALUTE, T4 = T3 + SWAP, T5 = T4 + TURN;
export const LASTS = T5 + IN;   /* seconds; an hour of the day is a hundred */
const RANK = [GATE_Z - 8.5, GATE_Z - 15], OUT = 5.6, FILE = 0.8;
/* the eight: 0 to 3 are one guard, 4 to 7 the other. Where one of them is at an hour, or nothing where he is within. An even number of
   changes a day, so the same four have the night */
export function drill(i, hour, out = {}) {
  let n = 0, t = 1e9; for (const h of HOURS) if (hour >= h) { n++; t = (hour - h) * 100; }
  const guard = i >> 2, sx = i & 1 ? 1 : -1, z = RANK[(i >> 1) & 1], on = guard === (n & 1); out.present = 0; out.yaw = 0; out.march = false;
  if (t >= LASTS) { if (!on) return null; out.x = X0 + sx * OUT; out.z = z; return out; }
  if (on) {   /* he who comes */
    if (t < T1) { out.x = X0 + sx * FILE; out.z = z + RUN - PACE * t; out.march = true; return out; }
    const u = smooth(T3, T4, t); out.x = X0 + sx * lerp(FILE, OUT, u); out.z = z - 0.55 * Math.sin(u * PI);
    out.yaw = -sx * (PI / 2) * (smooth(T1, T2, t) - smooth(T4, T5, t));
  } else {     /* he who goes */
    if (t >= T5) { out.x = X0 + sx * FILE; out.z = z + PACE * (t - T5); out.yaw = PI * sx; out.march = true; return out; }
    const u = smooth(T3, T4, t); out.x = X0 + sx * lerp(OUT, FILE, u); out.z = z + 0.55 * Math.sin(u * PI);
    out.yaw = sx * (PI / 2) * (smooth(T1, T2, t) + smooth(T4, T5, t));
  }
  out.present = smooth(T2, T2 + 0.6, t) - smooth(T3 - 0.6, T3, t); return out;
}

/* ---------------- one who stands (and the eight, who move) ---------------- */
const _v = new THREE.Vector3(), _q = {}, _r = {};
class Sentry {
  constructor(p, row, group) {
    const [id, x, z, yaw, day, night] = row; Object.assign(this, guardLook(p.kind, p.id + ':' + id));
    Object.assign(this, { post: p, id: p.id + ':' + id, short: id, x, z, home: yaw, yaw, day: !!day, night: !!night, torch: night === 't', group, on: null, away: false, near: false, nodT: -9, lit: null, rig: null, present: 0, idle: p.kind === 'port', y: null });
    this.pos = new THREE.Vector3(x, 0, z); this.st = { x, y: 0, z, yaw, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: true, block: false, action: null, gesture: null, look: null };
    this.fire = { x: 0, y: 0, z: 0, r: 0.2, zone: 'coast', torch: true };
  }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  hide() { if (this.rig) this.rig.root.visible = false; this.near = false; this.douse(); }
  /* a fighting body stands in for him while there is something to fight, dressed as he is */
  show(on, sol, st) { this.away = !on; if (!on && st.sol && st.sol !== this.sol) { this.sol = st.sol; arm(st.sol, this); } if (on) this.sol = null; }
  floor() { return Zones.coast.groundAt(this.x, this.z, (this.post.y ?? 36) + 1); }
  update(dt, hour, p, leapt, far) {
    let vx = 0, vz = 0;
    if (this.post.drill) {
      const i = +this.short, q = drill(i, hour, _q); this.on = !!q; if (!q) { this.hide(); this.y = null; return; }
      if (dt > 0) { const e = drill(i, hour + 0.0005, _r); if (e) { vx = (e.x - q.x) / 0.05; vz = (e.z - q.z) / 0.05; } }
      this.x = q.x; this.z = q.z; this.home = q.yaw; this.present = q.present; this.march = q.march; this.y = this.floor();
    } else if (this.y === null) this.y = this.floor();
    this.pos.set(this.x, this.y, this.z);
    const dx = p.pos.x - this.x, dz = p.pos.z - this.z, d = Math.hypot(dx, dz);
    if (!this.post.drill) { const due = isDay(hour) ? this.day : this.night; if (this.on !== due && (this.on === null || leapt || d > 75)) this.on = due; }
    if (!this.on || this.away || d > FAR) { this.hide(); return; }
    const dark = hour >= PATROL.dusk || hour < PATROL.dawn, lit = this.torch && dark;
    const wait = !this.rig && !leapt && Guards.made > 0; if (!this.rig && d <= SEEN && !wait) Guards.made++;   /* bodies are made one a frame */
    if (d > SEEN || wait) { this.hide(); far.add(this.x, this.y, this.z, this.home, this.scale, lit); return; }
    if (!this.rig) body(this, this.group);
    if (lit !== this.lit) { this.lit = lit; this.anim.hold(...items(this.kind, lit)); }
    const level = Math.abs(p.pos.y - this.y) < 2.5 && !p.dead, busy = this.post.drill && (this.present > 0 || Math.hypot(vx, vz) > 0.1), close = d < 3.6 && level && !busy;
    if (close && !this.near && !this.idle) this.nodT = G.t + 0.25; this.near = close;
    /* he keeps his front and turns his head; stood before, he turns to face you by as much as a man at his post may */
    const off = angDelta(this.home, Math.atan2(-dx, -dz)), want = close ? this.home + Math.max(-0.7, Math.min(0.7, off)) : this.home;
    this.yaw = dt > 0 && !this.post.drill ? dampAngle(this.yaw, want, 2.6, dt) : dt > 0 && close ? dampAngle(this.yaw, want, 2.6, dt) : dt > 0 && !busy ? dampAngle(this.yaw, want, 9, dt) : want;
    if (d < 0.75 && d > 1e-3 && level && p.mode !== 'roll') { const k = (0.75 - d) / d; _v.set(p.pos.x + dx * k, p.pos.y, p.pos.z + dz * k); if (!Zones.coast.resolve(_v, 0.3, p.pos.y, 1.8)) { p.pos.x = _v.x; p.pos.z = _v.z; } }   /* a body is not walked through */
    const s = this.st; s.x = this.x; s.y = this.y; s.z = this.z; s.yaw = this.yaw; s.vx = vx; s.vz = vz; s.gesture = bearing(this); s.look = d < 9 && level && !busy && Math.abs(off) < 2.2 && !(this.idle && !close && !(this.watch > 0.1)) ? p.headPos(_v) : null;
    /* those who march are in step with the first of them */
    if (this.march) { if (Guards.step === null) Guards.step = this.anim.phase; else { const a = Guards.step - this.anim.phase; this.anim.phase += a - Math.round(a); } }
    this.rig.root.visible = true; this.anim.update(dt, s);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_v)) { this.fire.x = _v.x; this.fire.y = _v.y; this.fire.z = _v.z; if (d > SPARK) far.spark(_v); if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}
/* one who fights is dressed as the man he stands in for, and has a sword or his stave in hand */
function arm(sol, m) { if (!sol || !sol.rig) return; deck(sol.rig, m.kind, m.look); sol.anim.hold(heldItem(m.kind === 'palace' ? 'steelsword' : 'ironsword'), null); }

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
  round('canals', [[484, 34], [484, 232]], -PI / 2, -PI / 2, [man('quay', 'canal', true)], { level: () => 22, when: (h) => !isDay(h) }),
  round('roofs', [[443.6, -316], [443.6, -24]], 0, PI, [man('palace', 'roof', true)], { level: () => 64, hold: true }),
];

/* ---------------- the whole watch ---------------- */
export const Guards = {
  zone: 'coast', men: [], far: null, hour: undefined, made: 0, step: null,
  update(dt, hour, p) {
    if (!p || G.opening) return; const leapt = this.hour === undefined || Math.abs(hour - this.hour) > 0.25; this.hour = hour;
    this.far.begin(); this.made = 0; this.step = null;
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
  Guards.men = WATCH.flatMap((p) => p.men.map((r) => new Sentry(p, r, g))); Guards.far = new Distant(56, g);
  for (const p of WATCH) {
    const men = Guards.men.filter((m) => m.post === p), n = men.length, list = men.map((m) => { const st = { id: m.short, look: m.look, scale: m.scale, weapon: 'sword', shield: false, hp: PATROL.hp, power: PATROL.power,
      where: () => (G.patrolOff || !m.on || m.y === null ? null : { x: m.x, z: m.z, yaw: m.home, y: m.y, hold: p.hold }), show: (on, sol) => m.show(on, sol, st) }; return st; });
    if (G.crownPost) G.crownPost({ id: 'coast-' + p.id, zone: 'coast', x: p.at ? p.at[0] : men.reduce((s, m) => s + m.x, 0) / n, z: p.at ? p.at[1] : men.reduce((s, m) => s + m.z, 0) / n, rooms: null, stations: () => list });
  }
  if (!Patrol.posts.includes(Guards)) Patrol.posts.push(Guards);
}
export const GUARDS = { id: 'guards', order: 23, replaces: [], build,
  jumps: (kit) => ({
    'coast-guard': { name: 'The Gilded Coast: the changing of the guard', what: 'in the Great Court, before the palace’s gate, as the guard is about to change: eight men, less than a minute', hour: 11.93, zone: 'coast', say: 'Wait, and watch the gate.', at: kit.facing(418, -377, 430, -358), y: 36, setup() { kit.glider(200); } },
    'coast-watch': { name: 'The Gilded Coast: the quays’ guard', what: 'on the river’s quay below the city, in the evening, by two of the men who keep it', hour: 18.4, zone: 'coast', say: 'Walk past them.', at: kit.facing(zPost.QUAY[0] - 2, zPost.QUAY[1] + 5, ...zPost.QUAY), y: 3.2, setup() { kit.glider(200); } },
  }),
};
