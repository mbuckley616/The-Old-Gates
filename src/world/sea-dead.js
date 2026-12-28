/* global THREE */
/* The drowned dead round a tower that stands out of the open sea (Session 3825). They were made for the spire in Ironhaven's lake (Session 3809);
   Michael, 27 Dec 2026, having played that: "I kind of envisioned this being out on the ocean". Here they are on the swell, and any place may have them.
   Those that are up and near you are enemies, and can be struck, driven off and killed, on the water and under it: how one of them fights is world/sea-dead-fight.js
   (Session 3920; until then none of them was in `G.foes`). In THE RUN they are not: then they are what is in the water.

   HOW A PLACE HAS THEM. Once, as it is made:
     this.dead = SeaDead.lay({ id, at, n, ring, first, top, run, strays })
       id      the place's own name: the world's flags are `<id>:quiet` (they are gone for good) and `<id>:up` (all are up already: for a link)
       at      { x, z }: its middle in the WORLD's numbers. They come only while the loaded numbers begin there (game/crossing.js, `pin`)
       n       how many of them; ring, [from, to] metres off the middle where they wait
       first, top   heights over the sea: none for one who has been no higher than the first, all of them by nearly the second
       run     metres off the middle where they let go, if you have gone home no other way
       strays  [[x, z], ...] off the middle: a few on the swim in, one at each. It comes up as you swim near, is slow, keeps within `STRAY.leash` of
               its own place, and never takes the last of you
       host    [[x, z], ...] off the middle: a crowd of them that comes up with the others and stands in the water, for a way that is meant to be seen shut
               from above (one draw for all of one body). They touch only one who is on the run: a hand each time, and your pace, never the last of you
       home    { x, z, r }: dry ground off the middle that ends the run, as the ship's deck does
   It hands back { gathered(), woke(), up, mode, list }: `when` and `then` of a stone (game/earned.js). `Crossing.update` steps it: nothing to tick.

   THE CLIMB. The first come up when you pass `first`, and more the higher you go, heads and hands out of the water, looking up. They cannot climb.
   THE WATER. Go in among them and they come about you, and one or two at a time swim in, reach, and take hold (sea-dead-fight.js). Close under the
   tower they never take the last fifth of you: a fall costs you the climb, not the game. Out in the open they can.
   While a stone's moment holds you (`p.rapt`, fx/awaken.js) nothing here may touch you, and the run has not begun.
   THE RUN, from the stone until you are aboard, or far enough. They break the water on either hand, just out of reach, and where you have just been: never in
   front of you, never a wall. One who keeps on is not touched. One who slows is reached, and loses a little and most of their pace. They leave you a tenth.
   And then they sink, and the world remembers it. Which comes up where is cosmetic, and rolled from a stream of its own (`R`). First guesses all */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { theirs } from '../game/challenge.js';
import { hasMove } from '../game/earned.js';
import { rng, clamp, dampAngle, lerp, smooth } from '../core/util.js';
import { buildDead, FAR } from '../actors/dead.js';
import { Zones } from './collide.js';
import { REGIONS } from './regions.js';
import { Swell } from './swell.js';
import { U } from '../render/shared.js';
import { Shoal, delist, fresh } from './sea-dead-fight.js';   /* how one of them fights (Session 3920) */

export const CROWD = { near: 12, swim: 2.4, leash: 5, every: 1.15, harm: 0.07 };
export const HANDS = { reach: 1.35, every: 0.95, harm: 0.09, swim: 3.0, wall: 20, near: 0.2 }, RUN = { safe: 10 /* at this pace none of these can lay hold of you */, side: 0.13, near: 2.3, wide: 7, harm: 0.07, slow: 0.4, leaves: 0.1, grace: 2.2 }, STRAY = { near: 24, swim: 1.35, leash: 11, harm: 0.06 };
const TAU = Math.PI * 2, _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), R = rng('sea:dead');
const places = [], NONE = { on: false, near: 0, harm: 0, leaves: 1 }, WET = { on: true, rises: true, near: 600, harm: HANDS.harm, leaves: 0 }, WETNEAR = { ...WET, leaves: HANDS.near };

/* a ring on the water, and what is thrown up */
function ring(x, z, r = 0.8, n = 12) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = Swell.at(x, z) + 0.05; for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, v = r * 1.5; s.emit(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, Math.cos(a) * v, 0, Math.sin(a) * v, 0.9, 0.05, 0.8, 0.86, 0.88, 0.4, 0, 1.6, 0.06); } }
function spray(x, z, n = 10, up = 3) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = Swell.at(x, z); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 0.4 + Math.random() * 1.2; s.emit(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, Math.cos(a) * v, up * (0.4 + Math.random() * 0.6), Math.sin(a) * v, 0.6 + Math.random() * 0.4, 0.09, 0.82, 0.88, 0.9, 0.5, 9, 0.6, 0.1); } }
/* one who stands on something out of the water, a roof or a rock: they do not come up after them (Session 3944) */
const dry = (p) => p.grounded && !p.icy && !(p.wet > 0.1) && p.pos.y > Swell.at(p.pos.x, p.pos.z) + 0.3;
const turn = (b, x, y, z) => b.quaternion.setFromEuler(_e.set(x, y, z));
/* the look of one: treading water, its head thrown back at whoever is over it, its arms up out of it */
export function pose(b, dt, p, mad) {
  const B = b.rig.bones, t = (b.ph += dt * (mad ? 1.9 : 1) * b.k), dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), y = b.y + 1.5, el = clamp(Math.atan2(p.y + 1.2 - y, Math.max(0.6, d)), -0.2, 1.25);
  b.yaw = dampAngle(b.yaw, Math.atan2(-dx, -dz), 3.5, dt);
  const tip = b.tip || 0, rear = b.rear || 0, grab = b.grab || 0, high = clamp(0.55 + el * 0.4, 0.4, 1), reach = mad ? 0.5 : 0.24, a = Math.sin(t * 1.7), c = Math.sin(t * 1.3 + 2);
  turn(B.hips, -0.12 - tip + 0.05 * a, 0.12 * c, 0.05 * a); turn(B.spine, -0.1 * el + 0.06 * c, 0, 0.05 * c); turn(B.chest, 0.12 * el + 0.3 * rear, 0.14 * a * (1 - rear), 0);
  turn(B.neck, 0.35 * el + 0.4 * tip, 0, 0.1 * c); turn(B.head, 0.5 * el + 0.35 * tip + 0.06 * a, 0.1 * c, 0.16 * Math.sin(t * 0.6)); turn(b.rig.more.jaw, -0.3 - 0.2 * Math.max(0, a), 0, 0);
  /* the one arm and the other, never together: one claws higher as the other falls back */
  for (const [s, k] of [['R', a], ['L', -a]]) { const sd = s === 'R' ? 1 : -1; const up = lerp(1.35 + high * 1.25 + reach * k, 3.3, rear); turn(B['arm' + s], lerp(up, 1.5 + 0.6 * tip, grab), 0, sd * lerp(0.22 + 0.12 * c, 0.5, rear) * (1 - 1.2 * grab)); turn(B['fore' + s], lerp(0.35 - 0.3 * k, 0.75, rear) * (1 - 0.6 * grab), 0, 0); turn(B['hand' + s], -0.35 - 0.3 * k, 0, 0); if (b.lift > 0.01) { const u = b.lift; B['arm' + s].quaternion.slerp(_q.setFromEuler(_e.set(3.05 - 0.05 * k - 0.15 * grab, 0, sd * (0.12 - 0.2 * grab))), u); B['fore' + s].quaternion.slerp(_q.setFromEuler(_e.set(0.12, 0, 0)), u); } /* a drowner: both straight up over its head (world/drowner.js; Session 3945) */ }
  for (const s of ['R', 'L']) { turn(B['thigh' + s], 0.2 + 0.3 * (s === 'R' ? a : -a), 0, 0); turn(B['shin' + s], -0.5, 0, 0); }
}
function place(b, run, dt) {
  const r = b.rig.root, on = b.up > 0.01; r.visible = on; if (!on) return; const y = Swell.at(b.x, b.z);
  b.base = lerp(y - 3.3, y - 1.18 - b.low + (run ? 0.42 : 0) + 0.06 * Math.sin(b.ph * 1.1) + 0.3 * (b.rear || 0), smooth(0, 1, b.up)); b.y = b.base - (b.deep || 0); if (b.foe) b.foe.pos.y = b.y; r.position.set(b.x, b.y, b.z); r.rotation.y = b.yaw;
  G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position); if (off < 30 && !(b.deep > 0.9) && Math.random() < dt * 7) ring(b.x, b.z, 0.32, 5);   /* the water broken round it */
  const far = off > FAR + (b.far ? -1.5 : 1.5); if (far !== b.far) { b.far = far; b.rig.farMesh.visible = far; b.rig.mesh.visible = !far; }
}
const surface = (b, x, z, wait, pace, stay) => { b.x = x; b.z = z; b.up = 0; b.want = 1; b.wait = wait; b.pace = pace; b.stay = stay; };

class Drowned {
  constructor(o) { this.o = { n: 26, ring: [11, 18], first: 5, top: 15, run: 380, ...o }; this.list = []; this.group = null; this.had = 0; this.rolled = 0; this.shoal = new Shoal(this); this.still(); }
  get up() { let n = 0; for (const b of this.list) if (b.up > 0.6 && !b.dead) n++; return n; }
  get here() { if (G.zone !== 'sea' || !REGIONS.sea) return false; const o = REGIONS.sea.origin; return o[0] === this.o.at.x && o[1] === this.o.at.z; }
  still() { for (const b of [...this.list, ...(this.away || [])]) fresh(b, this); this.shoal.holder = null; for (const b of this.list) { b.up = b.want = 0; b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.wait = 0; } this.peak = 0; for (const h of this.host || []) h.up = 0; for (const m of this.hosts || []) m.visible = false; this.mode = 'still'; this.lag = this.ran = this.side = this.cry = 0; for (const b of this.away || []) { b.up = b.want = 0; b.rig.root.visible = false; } }
  /* where each waits, round the foot: nowhere there is anything solid, nor a floor under the water it could be seen to stand on */
  homeOf(i) {
    const [r0, r1] = this.o.ring, Z = Zones.sea; let x = 0, z = 0;
    for (let k = 0; k < 24; k++) { const a = i * 2.39996 + k * 0.31, r = lerp(r0, r1, ((i * 7 + k) % 11) / 10); x = Math.cos(a) * r; z = Math.sin(a) * r; if (!Z.blocked(x, -0.6, z, 0.7) && Z.groundAt(x, z, 0.5) < -1.6) break; } return [x, z];
  }
  make() { const i = this.list.length; this.list.push(this.body(i, this.homeOf(i))); }
  body(i, h) {
    if (!this.group) { this.group = new THREE.Group(); this.group.name = 'sea:dead:' + this.o.id; G.scene.add(this.group); }
    const rig = buildDead({ fam: i % 3 === 2 ? 'grave' : 'gate', n: (i * 3 + (i >> 2)) % 4 }); rig.mesh.castShadow = rig.farMesh.castShadow = false; rig.root.visible = false; this.group.add(rig.root);
    rig.mesh.material.userData.tint.value.setRGB(0.78, 0.98, 0.93);   /* long in the sea */
    return { i, rig, x: h[0], z: h[1], home: h, y: 0, base: 0, st: 'wait', sT: 0, rest: 0, deep: 0, tip: 0, rear: 0, grab: 0, vx: 0, vy: 0, vz: 0, hp: 0, dead: false, over: false, fled: false, foe: null, up: 0, want: 0, pace: 1, wait: 0, yaw: R() * TAU, ph: R() * 20, k: 0.7 + R() * 0.6, low: R() * 0.32, stay: 0, far: null };
  }
  quiet() { return !!flag(this.o.id + ':quiet'); }
  gathered() { let dead = 0; for (const b of this.list) if (b.dead) dead++; /* (those you have killed do not hold the stone asleep) */ return this.quiet() || (this.peak >= 1 && this.up + dead >= this.o.n * 0.7); }
  woke() { this.mode = 'woken'; this.ran = 0; say('undead_groan', G.player.pos, 1); }
  /* a hand on you: a little of your health, and never more than it may */
  grip(p, share, leaves, b) {
    if (p.mode === 'mantle') return;   /* on her side already, and out of their hands: the climb is three times as long as it was (Session 3955) */
    const floor = p.hpMax * leaves, h = Math.min(p.hp - floor, p.hpMax * share * theirs()); this.had = G.t; spray(b.x, b.z, 12, 3.4); say('undead_groan', p.pos, 0.8); say('hurt', p.pos, 0.6); G.cam?.shake(0.3); if (h <= 0) return;
    p.hp -= h; p.flash = 1; G.emit('playerHurt'); if (p.hp <= 0) p.onDie(null, 0, 0);
  }
  update(dt) {
    const p = G.player, o = this.o; if (!(dt > 0) || !p) return; if (!this.here || p.dead && this.mode === 'still') { if (this.mode !== 'still') this.still(); return; }
    const d = Math.hypot(p.pos.x, p.pos.z), high = p.pos.y - Swell.at(p.pos.x, p.pos.z), owned = hasMove('uisce', 'sprint'), under = p.mode === 'dive', swims = (p.wet > 0.7 || under) && !p.icy, aboard = !!p.deck && p.deck.id === 'ship';
    this.shoal.begin(this.away ? [...this.list, ...this.away] : this.list); this.stray(dt, p, d, swims); this.crowd(dt, p);
    if (this.quiet()) { this.sink(dt, p); return; }
    if (d < 16 && !aboard && high > o.first) this.peak = Math.max(this.peak, clamp((high - o.first) / (o.top * 0.86 - o.first), 0.05, 1)); if (flag(o.id + ':up') || (owned && d < 40 && !aboard)) this.peak = 1;
    if (!owned && d > 60) this.peak = 0;
    if (this.peak <= 0) { if (this.mode !== 'still') { this.sink(dt, p); if (!this.up) this.still(); } return; }
    if (this.mode === 'still') this.mode = 'gather';
    const n = Math.max(2, Math.ceil(this.peak * o.n)); if (this.list.length < n) this.make();   /* (one a step: a body is a skeleton and a material) */
    /* away over the water with what the stone gave */
    if (this.mode !== 'run' && owned && !p.rapt && !aboard && d > 7 && high < 14 && (p.icy || swims || !p.grounded)) { this.mode = 'run'; this.ran = 0; }
    if (this.mode === 'run') { this.run(dt, p, d, aboard); return; }
    const Z = Zones.sea, how = { on: swims && d < 60, rises: true, near: under ? 24 : 80, harm: HANDS.harm, leaves: d < HANDS.wall ? HANDS.near : 0 };
    for (const b of this.list) {
      if (b.over) continue; if (b.dead || (b.up > 0.5 && b.want && b.wait <= 0) || b.st === 'away') { if (this.shoal.mind(b, dt, p, how)) { if (b.over) continue; pose(b, b.dead ? dt * 0.25 : dt, p.pos, !b.dead && swims); place(b, false, dt); continue; } }
      const w = b.i < n; if (w && !b.want) { b.want = 1; b.pace = 0.5 + R() * 0.3; b.wait = R() * 1.6; ring(b.x, b.z, 0.8); }
      if (b.wait > 0) { b.wait -= dt; continue; } const was = b.up; b.up = clamp(b.up + dt * (b.want ? b.pace : -0.6), 0, 1); if (was < 0.35 && b.up >= 0.35) { spray(b.x, b.z, 8, 2.2); say('step_water', _v.set(b.x, 0, b.z), 0.5); }
      /* each goes back to where it waits, until it is up and you are in the water with it (sea-dead-fight.js) */
      const gx = b.home[0], gz = b.home[1], v = 0.8, ex = gx - b.x, ez = gz - b.z, e = Math.hypot(ex, ez); if (e > 0.15) { const m = Math.min(e, v * dt), nx = b.x + ex / e * m, nz = b.z + ez / e * m; if (!Z.blocked(nx, -0.3, nz, 0.35) && Z.groundAt(nx, nz, 0.3) < -1.4) { b.x = nx; b.z = nz; } }
      pose(b, dt, p.pos, this.mode === 'woken' || swims); place(b, false, dt); if (Math.random() < dt * 0.12) ring(b.x, b.z, 0.5, 6);
    }
    this.cry -= dt; if (this.cry <= 0 && this.up) { this.cry = 2.2 + Math.random() * 5 / (0.4 + this.peak); const b = this.list[Math.floor(Math.random() * this.list.length)]; say('undead_groan', _v.set(b.x, 0, b.z), 0.55 * (0.5 + this.peak / 2)); }
  }
  /* it is over: they are left behind, and do not come again */
  end(p) { setFlag(this.o.id + ':quiet'); setFlag(this.o.id + ':up', false); this.mode = 'over'; for (const b of this.list) { b.want = 0; b.wait = R() * 1.6; } say('undead_groan', p.pos, 0.7); G.emit('save'); }
  run(dt, p, d, aboard) {
    const o = this.o;
    this.ran += dt; const sp = Math.hypot(p.vel.x, p.vel.z), fx = sp > 1 ? p.vel.x / sp : p.fx, fz = sp > 1 ? p.vel.z / sp : p.fz, low = p.pos.y < Swell.at(p.pos.x, p.pos.z) + 1.6 && !dry(p), Z = Zones.sea;
    if (!p.grounded && d > 6) p.softFall = true;
    if ((aboard && p.grounded) || (o.home && p.grounded && p.pos.y > Swell.at(p.pos.x, p.pos.z) + 1.2 && Math.hypot(p.pos.x - o.home.x, p.pos.z - o.home.z) < o.home.r) || d > this.o.run) { this.end(p); return; } if (this.list.length < this.o.n) this.make();
    const swims = (p.wet > 0.7 || p.mode === 'dive') && !p.icy; this.afloat = swims; this.lag = swims ? 1 : sp < RUN.safe && p.grounded ? (this.lag || 0) + dt : 0; /* (a turn or a landing is not a stop) */ this.side -= dt; if (p.icy) p.mp = p.mpMax;
    const clear = (x, z) => !Z.blocked(x, -0.3, z, 0.5);
    for (const b of this.list) {
      if (b.dead) { if (!b.over) { this.shoal.mind(b, dt, p, NONE); pose(b, dt * 0.25, p.pos, false); place(b, false, dt); } continue; }   /* (one you have killed does not come after you) */
      /* you have stopped skating and are in the water with them: now it is a fight, and by its rules (sea-dead-fight.js) */
      if (swims && ((b.want && b.wait <= 0 && b.up > 0.5) || b.st === 'away') && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < 30) { if (this.shoal.mind(b, dt, p, d > HANDS.wall ? WET : WETNEAR)) { if (!b.over) { pose(b, dt, p.pos, true); place(b, false, dt); } continue; } }
      b.deep = b.tip = b.rear = b.grab = 0; b.st = 'wait';
      const ox = b.x - p.pos.x, oz = b.z - p.pos.z, along = ox * fx + oz * fz, off = Math.hypot(ox, oz);
      if (low && b.wait <= 0 && (b.up < 0.05 || off > 30 || along < -8)) {   /* used again: at your side, or in your wake */
        const put = (f, s) => [p.pos.x + fx * f - fz * s, p.pos.z + fz * f + fx * s];
        if (b.i % 5 < 3) { if (sp > 5 && this.side <= 0) { this.side = RUN.side; const f = 5 + sp * 0.55 + R() * 8, r = R(), s = (R() < 0.5 ? -1 : 1) * lerp(RUN.near, RUN.wide, r * r), [x, z] = put(f, s); if (clear(x, z)) { surface(b, x, z, 0.12 + R() * 0.3, 5, 9); continue; } } }
        else { const back = lerp(1.6, 3.6, clamp(sp / 12, 0, 1)) + R() * 4, [x, z] = put(-back, R.range(-1, 1) * (1.2 + back * 0.5)); if (clear(x, z)) { surface(b, x, z, R() * 0.3, 5.5, 0.8 + R() * 0.8); continue; } }
      }
      if (b.wait > 0) { b.wait -= dt; if (b.wait > 0) { b.up = 0; place(b, true, dt); continue; } spray(b.x, b.z, 18, 4.6); say('step_water', _v.set(b.x, 0, b.z), 0.6); }
      if (b.want === 1 && b.up >= 1 && !swims && sp > 4) { b.stay -= dt; if (b.stay <= 0) b.want = 0; }
      b.up = clamp(b.up + dt * (b.want ? b.pace : -2.4), 0, 1);
      if ((swims || sp < 4) && low) { const a = b.i * 2.39996, tx = p.pos.x + Math.cos(a) * (0.95 + (b.i % 3) * 0.55) - b.x, tz = p.pos.z + Math.sin(a) * (0.95 + (b.i % 3) * 0.55) - b.z, l = Math.hypot(tx, tz), m = Math.min(l, 3.4 * dt); if (l > 0.05) { b.x += tx / l * m; b.z += tz / l * m; } /* all round, not on one spot */ }
      else if (b.stay < 2 && b.up > 0.3) { b.x += fx * 3.2 * dt; b.z += fz * 3.2 * dt; }   /* they throw themselves after you */
      if (b.up > 0.55 && low && this.lag > 0.7 && !swims && off < HANDS.reach && G.t - this.had > RUN.grace && this.ran > 1) { this.grip(p, RUN.harm, RUN.leaves, b); if (!p.dead) { p.vel.x *= RUN.slow; p.vel.z *= RUN.slow; } }
      pose(b, dt, p.pos, true); place(b, true, dt);
    }
    this.cry -= dt; if (this.cry <= 0) { this.cry = 0.7 + Math.random() * 0.8; say('undead_groan', _v.set(p.pos.x - fx * 5, p.pos.y, p.pos.z - fz * 5), 0.75); }
  }
  /* the few on the way in */
  stray(dt, p, d, swims) {
    const o = this.o, W = o.strays; if (!W) return; if (!this.away) this.away = []; const L = this.away; if (d < 300 && L.length < W.length) { L.push(this.body(this.o.n + L.length, W[L.length])); return; }
    const how = { on: swims && this.mode !== 'run' && !this.quiet(), near: STRAY.near, harm: STRAY.harm * 1.35, leaves: HANDS.near };
    for (const b of L) {
      if (b.over) continue; if (b.dead || b.up > 0.5 || b.st === 'away') { if (this.shoal.mind(b, dt, p, how)) { if (b.over) continue; if (!b.dead && b.st === 'wait' && !(how.on && Math.hypot(p.pos.x - b.home[0], p.pos.z - b.home[1]) < STRAY.near)) b.up = Math.max(0, b.up - 0.4 * dt); pose(b, b.dead ? dt * 0.25 : dt, p.pos, !b.dead && how.on); place(b, false, dt); continue; } }
      const ox = p.pos.x - b.x, oz = p.pos.z - b.z, off = Math.hypot(ox, oz), hx = b.x - b.home[0], hz = b.z - b.home[1], on = this.mode !== 'run' && !this.quiet() && swims && Math.hypot(p.pos.x - b.home[0], p.pos.z - b.home[1]) < STRAY.near;
      if (on && !b.want) { b.want = 1; ring(b.x, b.z, 0.8); say('undead_groan', _v.set(b.x, 0, b.z), 0.5); } if (!on) b.want = 0; b.up = clamp(b.up + dt * (b.want ? 0.45 : -0.4), 0, 1); if (!b.up) { b.x = b.home[0]; b.z = b.home[1]; b.rig.root.visible = false; continue; }
      if (on && b.up > 0.5 && off > 0.8) { const m = STRAY.swim * dt, nx = b.x + ox / off * m, nz = b.z + oz / off * m; if (Math.hypot(nx - b.home[0], nz - b.home[1]) < STRAY.leash || nx * hx + nz * hz < b.x * hx + b.z * hz) { b.x = nx; b.z = nz; } }
      pose(b, dt, p.pos, on); place(b, false, dt);
    }
  }
  /* a stray put somewhere else, for a jump-in: up already, `deep` metres under the top (game/waterfightjumps.js; Session 3920) */
  station(i, x, z, deep = 0) { const a = this.away || (this.away = []); while (a.length <= i) a.push(this.body(this.o.n + a.length, this.o.strays[a.length])); if (!i) a.forEach((q, j) => { fresh(q, this); q.home = [...this.o.strays[j]]; q.up = q.want = 0; }); /* (the first sends the rest back to their own places) */ const b = a[i]; fresh(b, this); b.home = [x, z]; b.x = x; b.z = z; b.up = 1; b.want = 1; b.deep = deep; b.base = -1.35; b.y = b.base - deep; b.rest = 1.5 + i; return b; }
  /* those who stand on the straight way. Three bodies, each held in one shape and drawn wherever one of them is; what moves is the whole of it, on the water */
  bodies() {
    const N = 3, L = this.host = this.o.host.filter(([x, z]) => !Zones.sea.blocked(x, -0.6, z, 0.7)) /* (none in a rock or a house. Asked now, with this place held still, and not as it is laid, when the sea's other places are solid all over it; Session 3944) */.map(([x, z], i) => ({ x, z, hx: x, hz: z, up: 0, at: R(), ph: R() * 20, yaw: 0, m: i % N, low: R() * 0.3 })), e = { x: 0, y: 9, z: -9 }; this.hosts = [];
    for (let n = 0; n < N; n++) {
      const b = this.body([0, 5, 7][n], [0, 0]), r = b.rig; b.yaw = 0; b.ph = 3 + n * 2.1; pose(b, 0, e, n === 1); r.root.position.set(0, 0, 0); r.root.rotation.y = 0; r.root.updateMatrixWorld(true); r.farMesh.skeleton.update();
      const g = r.farMesh.geometry.clone(), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { r.farMesh.getVertexPosition(i, v); P.setXYZ(i, v.x, v.y, v.z); } g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.computeVertexNormals();
      this.farTris = g.index ? g.index.count / 3 : P.count / 3; this.group.remove(r.root); const m = new THREE.InstancedMesh(g, r.farMesh.material, L.filter((q) => q.m === n).length); m.frustumCulled = false; m.name = 'sea:dead:host'; m.visible = false; this.group.add(m); this.hosts.push(m);
    }
    /* the water broken white round each: what they are counted by from the top of a tower */
    { const g = new THREE.PlaneGeometry(3, 3); g.rotateX(-Math.PI / 2); const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight, noiseTex: U.noiseTex }, vertexShader: 'varying vec2 vQ; varying vec2 vP; void main() { vQ = position.xz / 1.5; vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }',
      fragmentShader: 'uniform float uTime, uNight; uniform sampler2D noiseTex; varying vec2 vQ; varying vec2 vP; void main() { float d = min(length(vQ), 1.0), n = texture2D(noiseTex, vP * 0.33 + uTime * 0.03).r, k = texture2D(noiseTex, vP * 1.1 - uTime * 0.04).g; float a = smoothstep(0.42, 0.75, 0.55 * n + 0.35 * k + 0.4 * (1.0 - d)) * (1.0 - smoothstep(0.3, 1.0, d + 0.5 * (n - 0.5))); gl_FragColor = vec4(vec3(0.86, 0.94, 0.96) * mix(1.0, 0.2, uNight), a * 0.8); }' }), L.length); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; m.name = 'sea:dead:white'; this.group.add(m); this.white = m; this.hosts.push(m); }
  }
  crowd(dt, p) {
    if (!this.o.host || (this.peak <= 0 && !this.host)) return; if (!this.host) this.bodies(); const on = !this.quiet(), run = this.mode === 'run', low = p.pos.y < Swell.at(p.pos.x, p.pos.z) + 1.6 && !dry(p), k = [0, 0, 0]; let any = false, w = 0;
    for (const h of this.host) {
      h.up = clamp(h.up + dt * (on && this.peak > 0.12 + h.at * 0.75 ? 0.5 : -0.38), 0, 1); h.ph += dt; if (!h.up) { h.x = h.hx; h.z = h.hz; } else any = true;
      const dx = p.pos.x - h.x, dz = p.pos.z - h.z, off = Math.hypot(dx, dz); h.yaw = h.ear ? h.to : Math.atan2(-dx, -dz);
      if (run && on && low && !this.afloat /* (these are drawn many at once and cannot be struck: they leave a swimmer to those who can; Session 3920) */ && off < CROWD.near && off > 0.7) { const m = CROWD.swim * dt, nx = h.x + dx / off * m, nz = h.z + dz / off * m; if (Math.hypot(nx - h.hx, nz - h.hz) < CROWD.leash) { h.x = nx; h.z = nz; } }
      if (run && on && low && !this.afloat && h.up > 0.6 && !h.ear && off < HANDS.reach + 0.2 && G.t - this.had > CROWD.every && !p.rapt) { this.grip(p, CROWD.harm, RUN.leaves, h); if (!p.dead) { p.vel.x *= RUN.slow; p.vel.z *= RUN.slow; } }
      if (G.noDraw) continue; const y = Swell.at(h.x, h.z), M = this.hosts[h.m]; _q.setFromEuler(_e.set(0.1 * Math.sin(h.ph * 1.1) - 1.4 * (h.lie || 0) /* gone to the bell (world/sea-dead-lure.js; Session 3919) */, h.yaw + 0.25 * Math.sin(h.ph * 0.7), (h.ear ? h.sway : 0.14 * Math.sin(h.ph * 0.9 + 1)), 'YXZ')); _v.set(h.x, lerp(y - 3.3, y - (h.ear ? 0.78 : 1.12) - h.low * (h.ear ? 0.5 : 1) + 0.12 * Math.sin(h.ph * 1.6), smooth(0, 1, h.up)), h.z); M.setMatrixAt(k[h.m]++, _m.compose(_v, _q, _one)); _m.makeScale(h.up, 1, h.up); _m.setPosition(h.x, y + 0.06, h.z); this.white.setMatrixAt(w++, _m); if (h.up > 0.5 && off < 34 && Math.random() < dt * 2) ring(h.x, h.z, 0.4, 5);
    }
    for (const m of this.hosts) { m.visible = any; m.instanceMatrix.needsUpdate = true; }
  }
  /* they go down, each in its own time, looking after you */
  sink(dt, p) { for (const b of this.list) { if (b.over) continue; if (b.foe && !b.dead) delist(b, this); if (b.up <= 0 && !b.rig.root.visible) continue; b.want = 0; if (b.wait > 0) b.wait -= dt; else { const was = b.up; b.up = Math.max(0, b.up - dt * 0.38); if (was > 0.3 && b.up <= 0.3) ring(b.x, b.z, 0.9); } pose(b, dt, p.pos, false); place(b, false, dt); } }
}
export const SeaDead = {
  places,
  lay(o) { const was = places.findIndex((q) => q.o.id === o.id), q = new Drowned(o); if (was >= 0) { places[was].still(); places[was] = q; } else places.push(q); return q; },
  update(dt) { for (const q of places) { if (q.lure) q.lure.before(dt); q.update(dt); if (q.lure) q.lure.after(dt); } },
};
G.on('started', () => { for (const q of places) q.still(); });
G.SeaDead = SeaDead;
