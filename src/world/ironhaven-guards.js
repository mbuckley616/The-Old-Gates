/* global THREE */
/* Ironhaven, the Crown’s men on the causeway, at the gates and on the wall (Session 3561; laid out empty by Session 3580).
   Michael, 25 Dec 2026, on the finished city: "Looks terrific! I think we need guards on the causeway / at the gates".
   The row's keys are told in `world/ironhaven.js` over `PARTS`. What they wear and carry is `ironhaven-guards-kit.js`.

   THE STANDING WATCH (`WATCH`), post by post, each man a row: where he stands, which way he faces, whether he is there by
   day and by night, and whether his is a torch by night. A pair at the causeway's south foot, a pair at the half-way
   towers, the rank of six before the Lake Gate, the West Gate's three, a pair inside each of the two shut gates, four at
   the foot of the Long Stair, a pair at the Keep's door and a pair before Aldred's statue.
   THE WALKING WATCH: rounds of `world/patrol.js` (`addRound`), so a man who walks here meets a player as a patrol on the
   road does. A pair goes abreast and in step from the King's Square down the King's Way, through the Lake Gate, over the
   causeway to its foot, and back, twice a day; on the wall one man walks each beat between towers, and by night two more
   walk the south wall, so that there is a torch on it wherever you look up.
   All of it is read off the hour and nothing is saved, but for a man who has fallen, as at any post. The watch changes at
   `SHIFT`'s two hours: more before the gates by day, more on the wall by night. A place is filled or left while nobody is
   near enough to see it done.
   They are soldiers of `actors/crown.js`: each post and each round tells it of itself, and what attacks them is fought, but
   for the men on the wall and on the stair, who keep their places. They look at whoever passes, and nod; one of whom a
   line of the road patrols' is true says it (`says`; `PATROL_WHEN`, game/quests.js), and the rest have nothing to say.
   Bodies within `SEEN` metres, small plain figures in one mesh beyond. Every number a first guess */
import { G } from '../game/ctx.js';
import { heldItem } from '../actors/rig.js';
import { Zones } from './collide.js';
import { PLAN, streetY } from './ironhaven.js';
import { topY, GATES } from './ironhaven-wall.js';
import { addRound, Patrol, PATROL, speaks } from './patrol.js';
import './ironhaven-ways.js';   /* the places one may ask the way to (Session 3787), on a line of its own */
import { guardLook, body, cloak, hang, bearing, items, crownShield, Distant, SEEN, FAR, SPARK } from './ironhaven-guards-kit.js';
import { rng, dampAngle, angDelta } from '../core/util.js';

const S_ = Math.PI, N_ = 0;   /* a body faces (-sin yaw, -cos yaw): south, and north */
export const SHIFT = { day: 6.4, night: 19 };
const isDay = (h) => h >= SHIFT.day && h < SHIFT.night;
/* about how high the way is at a place: the causeway's deck, the quay, or the street (a floor is found from there, under any arch) */
const about = (x, z) => (z > -50 ? PLAN.causeway.y + 0.1 : z > -98 ? PLAN.lakeGate.y + 0.1 : streetY(z) + 0.15);

/* a place in a gate's own frame (`world/ironhaven-wall.js`: +z out, x along the wall) */
const atGate = (g, x, z, turn = 0) => { const yaw = Math.atan2(g.out[0], g.out[1]), c = Math.cos(yaw), s = Math.sin(yaw); return [g.at.x + x * c + z * s, g.at.z - x * s + z * c, yaw + turn]; };
const W = GATES.west, R = GATES.royal, M = GATES.mine, inside = (g, x) => atGate(g, x, g.back - 1.6, 0), outside = (g, x) => atGate(g, x, g.front + 1.5, Math.PI);
/* the posts. A man: [his id, x, z, yaw, by day, by night ('t': with a torch), and his height where it is not the way's] */
const post = (id, title, says, place, men, hold) => ({ id, title, says, place, men, hold });
export const WATCH = [
  post('foot', 'On watch', ['fought', 'bridge'], 'bridge', [['w', -5.9, 324.5, S_, 1, 't'], ['e', 5.9, 324.5, S_, 1, 't']]),
  post('half', 'On watch', ['fought', 'bridge'], 'bridge', [['w', -4.5, 131.6, S_ - 0.35, 1, 't'], ['e', 4.5, 131.6, S_ + 0.35, 1, 't']]),
  /* a gap at z -66, where the townsfolk's way along the quays crosses the road */
  post('lake', 'On watch', ['fought', 'town'], 'town', [
    ['1w', -4.2, -57.8, S_ + 1.15, 1, 't'], ['1e', 4.2, -57.8, S_ - 1.15, 1, 't'], ['2w', -4.2, -61.6, S_ + 1.15, 1, 0], ['2e', 4.2, -61.6, S_ - 1.15, 1, 0], ['3w', -4.2, -70.6, S_ + 1.15, 1, 't'], ['3e', 4.2, -70.6, S_ - 1.15, 1, 't']]),
  post('west', 'On watch', ['fought', 'town'], 'town', [['n', ...outside(W, -4.6), 1, 't'], ['s', ...outside(W, 4.6), 1, 't'], ['in', ...inside(W, 4.4), 1, 0]]),
  post('royal', 'On watch', ['fought'], null, [['a', ...inside(R, -6), 1, 't'], ['b', ...inside(R, 6), 1, 0]]),
  post('mine', 'On watch', ['fought'], null, [['a', ...inside(M, -3.6), 1, 't'], ['b', ...inside(M, 3.6), 1, 0]]),
  post('stair', 'On watch', ['fought'], null, [['w', -11.4, -375.6, S_, 1, 't'], ['e', 11.4, -375.6, S_, 1, 't']]),
  post('landing', 'On watch', ['fought'], null, [['w', -6.6, -390.6, S_, 1, 0, 250.5], ['e', 6.6, -390.6, S_, 1, 0, 250.5]], true),
  post('keep', 'On watch', ['fought'], null, [['w', -3.3, -434.2, S_, 1, 't', PLAN.crag.top], ['e', 3.3, -434.2, S_, 1, 't', PLAN.crag.top]]),
  post('statue', 'On watch', ['fought'], null, [['w', -5.9, -352.6, S_, 1, 0], ['e', 5.9, -352.6, S_, 1, 0]]),
];

/* ---------------- one who stands ---------------- */
const _v = new THREE.Vector3();
class Sentry {
  constructor(p, row, group) {
    const [id, x, z, yaw, day, night, y] = row, g = guardLook(p.id + ':' + id);
    Object.assign(this, { post: p, id: p.id + ':' + id, short: id, x, z, home: yaw, yaw, day: !!day, night: !!night, torch: night === 't', about: y, look: g.look, scale: g.scale, group, y: null, on: null, away: false, near: false, nodT: -9, lit: null, rig: null });
    /* what the talk and its conditions ask of one who can be talked to (game/quests.js) */
    this.pos = new THREE.Vector3(x, 0, z); this.talkId = 'patrol'; this.name = 'A soldier of the Crown'; this.title = p.title; this.says = p.says; this.place = p.place; this.region = 'ironhaven'; this.foughtT = -99;
    this.st = { x, y: 0, z, yaw, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: true, block: false, action: null, gesture: null, look: null };
    this.fire = { x: 0, y: 0, z: 0, r: 0.4, zone: 'ironhaven', torch: true };
  }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  hide() { if (this.rig) { this.rig.root.visible = this.cape.mesh.visible = false; } this.near = false; this.douse(); }
  /* a fighting body stands in for him while there is something to fight (actors/crown.js), with his own shield on its arm */
  show(on, sol, st) { this.away = !on; if (!on && st.sol && st.sol !== this.sol) { this.sol = st.sol; this.sol.anim.hold(heldItem('crownsword'), crownShield()); } if (on) { this.sol = null; if (sol) this.foughtT = G.t; } }
  update(dt, hour, p, leapt, far) {
    if (this.y === null) { this.y = Zones.ironhaven.groundAt(this.x, this.z, (this.about === undefined ? about(this.x, this.z) : this.about) + 0.6); this.pos.y = this.y; }
    const d = Math.hypot(p.pos.x - this.x, p.pos.z - this.z), day = isDay(hour), due = day ? this.day : this.night;
    if (this.on !== due && (this.on === null || leapt || d > 75)) this.on = due;
    if (!this.on || this.away || d > FAR) { this.hide(); return; }
    const dark = hour >= PATROL.dusk || hour < PATROL.dawn, lit = this.torch && dark;
    /* a body is made when it is first wanted, and one a frame: a rank come within sight at once is not made in one */
    const wait = !this.rig && !leapt && Guards.made > 0; if (!this.rig && d <= SEEN && !wait) Guards.made++;
    if (d > SEEN || wait) { this.hide(); far.add(this.x, this.y, this.z, this.home, this.scale, lit); return; }
    if (!this.rig) body(this, this.group);
    if (lit !== this.lit) { this.lit = lit; const it = items(lit); this.anim.hold(it[0], it[1]); }
    const level = Math.abs(p.pos.y - this.y) < 2.5 && !p.dead, close = d < 3.6 && level;
    if (close && !this.near) this.nodT = G.t + 0.25; this.near = close;
    /* he keeps his front and turns his head; spoken to, or stood before, he turns to face you by as much as a man at his post may */
    const to = Math.atan2(-(p.pos.x - this.x), -(p.pos.z - this.z)), off = angDelta(this.home, to), want = close ? this.home + Math.max(-0.7, Math.min(0.7, off)) : this.home;
    this.yaw = dt > 0 ? dampAngle(this.yaw, want, 2.6, dt) : want;
    /* a body is not walked through */
    if (d < 0.75 && d > 1e-3 && level && p.mode !== 'roll') { const k = (0.75 - d) / d; _v.set(p.pos.x + (p.pos.x - this.x) * k, p.pos.y, p.pos.z + (p.pos.z - this.z) * k); if (!Zones.ironhaven.resolve(_v, 0.3, p.pos.y, 1.8)) { p.pos.x = _v.x; p.pos.z = _v.z; } }
    const s = this.st; s.y = this.y; s.yaw = this.yaw; s.gesture = bearing(this); s.look = d < 9 && level && Math.abs(off) < 2.2 ? p.headPos(_v) : null;
    this.rig.root.visible = true; this.anim.update(dt, s); hang(this, dt, d, false);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_v)) { this.fire.x = _v.x; this.fire.y = _v.y; this.fire.z = _v.z; if (d > SPARK) far.spark(_v); if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}

/* ---------------- those who walk ---------------- */
const man = (id, torch) => ({ ...guardLook(id), torch, items, armed: true, pose: bearing, after(w, dt) { if (!w.cape) { w.rig.mesh.frustumCulled = true; cloak(w, group); } hang(w, dt, 0, true); } });
let group = null;
/* a day of there and back along a line, as many times as fit, the halts at each end sharing what is left over; `lead`, how much of the
   first halt is over at midnight (0 to 1) */
function rounds(P, faceA, faceB, lead, least = 0.08) {
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const go = len / (PATROL.pace * 100), n = Math.max(1, Math.floor(24 / (2 * (go + least)))), wait = (24 - 2 * n * go) / (2 * n), back = P.slice().reverse(), out = [{ go: [P[0]] }, { wait: wait * (1 - lead), yaw: faceA }];
  for (let i = 0; i < n; i++) { out.push({ go: P }, { wait, yaw: faceB }, { go: back }, { wait: i === n - 1 ? wait * lead : wait, yaw: faceA }); }
  return out;
}
/* a beat on the wall from one corner of `PLAN.wall` toward the next: `a` and `b` metres in from each, by the outer parapet, and in to the
   middle of the walk at each tower between (their doors are 2.6 m wide) */
function beat(i, a, b, towers) {
  const w = PLAN.wall, A = w[i], B = w[(i + 1) % w.length], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, P = [];
  let nx = -uz, nz = ux; if ((A[0] + dx / 2) * nx + (A[1] + dz / 2 + 300) * nz < 0) { nx = -nx; nz = -nz; }
  const at = (t, o) => P.push([A[0] + ux * t + nx * o, A[1] + uz * t + nz * o]);
  at(a, 0); at(a + 2, 1.35); for (let k = 1; k <= towers; k++) { const t = L * k / (towers + 1); at(t - 8.5, 1.35); at(t - 6.6, 0); at(t + 6.6, 0); at(t + 8.5, 1.35); } at(L - b - 2, 1.35); at(L - b, 0);
  return { P, out: Math.atan2(-nx, -nz) };
}
const wall = (id, i, a, b, towers, lead, flip, when) => { const q = beat(i, a, b, towers), P = flip ? q.P.reverse() : q.P;
  addRound('iron-wall-' + id, { zone: 'ironhaven', steps: rounds(P, q.out, q.out, lead), men: [man('wall:' + id, true)], right: 0, level: (x, z) => topY(z), hold: true, seen: SEEN, when, says: ['fought'], title: 'On the wall' }); };
const SQUARE_END = -294 /* short of the street that crosses at z -300 */, FOOT_END = 316;
addRound('iron-way', { zone: 'ironhaven', steps: rounds([[0, SQUARE_END], [0, FOOT_END]], S_, S_, 0.25), men: [man('way:a', false), man('way:b', true)], abreast: 1.2, right: 0.6 /* down the middle: the townsfolk keep to the right-hand side (world/ironhaven-folk-ways.js), and the Lake Gate's open leaves stand in to 2.9 m */, level: about, seen: SEEN, title: 'On watch',
  says: ['fought', 'bridge', 'night', 'road'], near: [['bridge', 0, 129, 184]] });
wall('se', 1, 22, 8, 2, 0.2, false); wall('sw', 0, 8, 22, 2, 0.6, false);
wall('se2', 1, 22, 8, 2, 0.2, true, (h) => !isDay(h)); wall('sw2', 0, 8, 22, 2, 0.6, true, (h) => !isDay(h));
wall('w', 11, 17, 8, 1, 0.4, false); wall('e', 3, 8, 22, 1, 0.7, false);
export const IRON_ROUNDS = ['iron-way', 'iron-wall-se', 'iron-wall-sw', 'iron-wall-se2', 'iron-wall-sw2', 'iron-wall-w', 'iron-wall-e'];

/* ---------------- the whole watch ---------------- */
export const Guards = {
  zone: 'ironhaven', men: [], far: null, hour: undefined, made: 0,
  update(dt, hour, p) {
    if (!p || G.opening) return; const leapt = this.hour === undefined || Math.abs(hour - this.hour) > 0.25; this.hour = hour;   /* the clock moved by itself: a jump-in, a rest, time passed */
    this.far.begin(); this.made = 0;
    for (const m of this.men) m.update(dt, hour, p, leapt, this.far);
    for (const id of IRON_ROUNDS) for (const w of Patrol.pairs[id] || []) {
      if (w.cape && !w.rig.root.visible) w.cape.mesh.visible = false;
      const d = Math.hypot(p.pos.x - w.x, p.pos.z - w.z); if (w.out && w.seen && !w.away && d >= SEEN && d < FAR) this.far.add(w.x, w.y, w.z, w.yaw, w.scale, w.man.torch && (hour >= PATROL.dusk || hour < PATROL.dawn));
      else if (w.lit && d > SPARK && w.rig.root.visible && w.anim.flame(_v)) this.far.spark(_v);
    }
    this.far.end();
  },
  talkers(p) { return this.men.filter((m) => m.on && !m.away && m.rig && m.rig.root.visible && Math.abs(p.pos.y - m.y) < 1.6 && speaks(m)); },
};
function build(g) {
  group = g;
  Guards.men = WATCH.flatMap((p) => p.men.map((r) => new Sentry(p, r, g))); Guards.far = new Distant(48, g);
  for (const p of WATCH) {
    const men = Guards.men.filter((m) => m.post === p), n = men.length, list = men.map((m) => { const st = { id: m.short, look: m.look, scale: m.scale, weapon: 'sword', shield: true, hp: PATROL.hp, power: PATROL.power,
      where: () => (G.patrolOff || !m.on || m.y === null ? null : { x: m.x, z: m.z, yaw: m.home, y: m.y, hold: p.hold }), show: (on, sol) => m.show(on, sol, st) }; return st; });
    if (G.crownPost) G.crownPost({ id: 'iron-' + p.id, zone: 'ironhaven', x: men.reduce((s, m) => s + m.x, 0) / n, z: men.reduce((s, m) => s + m.z, 0) / n, rooms: null, stations: () => list });
  }
  if (!Patrol.posts.includes(Guards)) Patrol.posts.push(Guards);
  return Guards;
}

const jumps = (kit) => { const setup = () => { kit.leaper(200); kit.S.c.glide = true; };
  return {
    'ironhaven-guards': { name: 'Ironhaven: the guards at the Lake Gate', what: 'On the causeway, a stone’s throw from the city’s gate, by day: walk in past the Crown’s soldiers', hour: 10, zone: 'ironhaven', say: 'Walk in through the gate.', at: [0, -26, 0], y: PLAN.causeway.y, setup },
    'ironhaven-watch': { name: 'Ironhaven: the night watch', what: 'The same gate by night: torches at the gate and on the wall', hour: 22.5, zone: 'ironhaven', say: 'Look up at the wall.', at: [0, -22, 0], y: PLAN.causeway.y, setup },
  };
};
export const GUARDS = { id: 'guards', order: 11, build, jumps };
