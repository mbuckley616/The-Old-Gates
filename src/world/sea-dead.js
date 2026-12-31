/* global THREE */
/* The drowned dead round a tower that stands out of the open sea (Session 3825). They were made for the spire in Ironhaven's lake (Session 3809);
   Michael, 27 Dec 2026, having played that: "I kind of envisioned this being out on the ocean". Here they are on the swell, and any place may have them.
   Those that are up and near you are enemies, and can be struck, driven off and killed, on the water and under it: how one of them fights is world/sea-dead-fight.js
   (Session 3920; until then none of them was in `G.foes`). In THE RUN they are too, once you are in the water with them or out of their reach.

   HOW A PLACE HAS THEM. Once, as it is made:
     this.dead = SeaDead.lay({ id, at, n, ring, first, top, run, strays })
       id      the place's own name: the world's flags are `<id>:quiet` (the race home has been run once) and `<id>:up` (all are up already: for a link)
       at      { x, z }: its middle in the WORLD's numbers. They come only while the loaded numbers begin there (game/crossing.js, `pin`)
       n       how many of them; ring, [from, to] metres off the middle where they wait
       first, top   heights over the sea: none for one who has been no higher than the first, all of them by nearly the second
       run     metres off the middle where they let go, if you have gone home no other way
       strays  [[x, z], ...] off the middle: a few on the swim in, one at each. It comes up as you swim near, is slow, keeps within `STRAY.leash` of
               its own place, and never takes the last of you
       lies    [[x, z], ...] off the middle: the last so many of the `n` lie at these, on the bottom, and not about its foot: they come up one after another once the run has begun,
               or all at once for the place's bell (sea-dead-lure.js)
       sleep   [[x, z], ...] a few more, on the bottom: one wakes when you go over it, on the run
       edge    (x, z) => metres outside the place's own bounds, less than nothing within them: they follow `CHASE.turn` beyond it
       home    { x, z, r }: dry ground off the middle that ends the run, as the ship's deck does
   It hands back { gathered(), woke(), up, mode, list }: `when` and `then` of a stone (game/earned.js). `Crossing.update` steps it: nothing to tick.

   THE CLIMB. The first come up when you pass `first`, and more the higher you go, heads and hands out of the water, looking up. They cannot climb.
   THE WATER. Go in among them and they come about you, and one or two at a time swim in and take hold: round the chest, which slows you, or by the legs, which drowns you (sea-dead-fight.js, drowner.js).
   Nothing of theirs is a blow, and no touch of theirs takes health (Session 4073).
   THE BELL calls them all, from everywhere, and they do not go again: `doomed` here, and world/sea-dead-lure.js.
   While a stone's moment holds you (`p.rapt`, fx/awaken.js) nothing here may touch you, and the run has not begun.
   THE RUN, from the stone until you are aboard, or far enough: all of them come after you, each from where it is. world/sea-dead-chase.js (Session 3969; until then
   they were put in the water beside you as you came by). It is remembered that it was done once. Come back, and fewer of them do the same.
   Which body lies where is cosmetic, and rolled from a stream of its own (`R`). First guesses all */
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { hasMove } from '../game/earned.js';
import { rng, clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';
import { buildDead, FAR } from '../actors/dead.js';
import { lambert } from '../render/shared.js';
import { Zones } from './collide.js';
import { REGIONS } from './regions.js';
import { Swell } from './swell.js';
import { Waters } from './sea-dead-way.js';
import { Shoal, delist, fresh } from './sea-dead-fight.js';   /* how one of them fights (Session 3920) */
import { swim } from './sea-dead-lure.js';
import { CHASE, calm, chase } from './sea-dead-chase.js';   /* and how they come after you (Session 3969) */

export const STRAY = { near: 24, swim: 1.35, leash: 11 };
export const ANKLE = { high: 0.95 /* over the water, and no higher */, reach: 1.75, loose: 2.3, keep: 4, slow: 1.5, draw: 16, again: 3.5 };
const TAU = Math.PI * 2, _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), R = rng('sea:dead');
export const NONE = { on: false, near: 0 }, WET = { on: true, rises: true, near: 600 }; const places = [];

/* a ring on the water, and what is thrown up */
export function ring(x, z, r = 0.8, n = 12) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = Swell.at(x, z) + 0.05; for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, v = r * 1.5; s.emit(x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2, Math.cos(a) * v, 0, Math.sin(a) * v, 0.9, 0.05, 0.8, 0.86, 0.88, 0.4, 0, 1.6, 0.06); } }
export function spray(x, z, n = 10, up = 3) { const s = G.fx && G.fx.soft; if (!s || G.noDraw) return; const y = Swell.at(x, z); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 0.4 + Math.random() * 1.2; s.emit(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, Math.cos(a) * v, up * (0.4 + Math.random() * 0.6), Math.sin(a) * v, 0.6 + Math.random() * 0.4, 0.09, 0.82, 0.88, 0.9, 0.5, 9, 0.6, 0.1); } }
/* one who stands on something out of the water, a roof or a rock: they do not come up after them (Session 3944) */
export const dry = (p) => p.grounded && !p.icy && !(p.wet > 0.1) && p.pos.y > Swell.at(p.pos.x, p.pos.z) + 0.3;
/* one who skates: on your own ice and going no slower than `CHASE.slow`, under which they can reach you. No hand takes hold of such a one (Session 4119) */
export const skating = (p) => p.icy && Math.hypot(p.vel.x, p.vel.z) >= CHASE.slow;
const KEPT = ['hips', 'spine', 'chest', 'neck', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'thighR', 'shinR', 'thighL', 'shinL'], was = KEPT.map(() => new THREE.Quaternion());
const REST = Object.fromEntries([['none', 0, 0, 0], ['armR', 0.1, 0, 0.09], ['armL', 0.1, 0, -0.09], ['foreR', 0.16, 0, 0], ['foreL', 0.16, 0, 0], ['spine', 0.05, 0, 0]].map(([k, x, y, z]) => [k, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]));
const turn = (b, x, y, z) => b.quaternion.setFromEuler(_e.set(x, y, z));
/* the look of one: treading water, its head thrown back at whoever is over it, its arms up out of it */
export function pose(b, dt, p, mad) {
  const B = b.rig.bones, t = (b.ph += dt * (mad ? 1.9 : 1) * b.k), dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), y = b.y + 1.5, el = clamp(Math.atan2(p.y + 1.2 - y, Math.max(0.6, d)), -0.2, 1.25);
  b.yaw = dampAngle(b.yaw, Math.atan2(-dx, -dz), 3.5, dt);
  const tip = b.tip || 0, wide = b.wide || 0, grab = b.grab || 0, high = clamp(0.55 + el * 0.4, 0.4, 1), reach = mad ? 0.5 : 0.24, a = Math.sin(t * 1.7), c = Math.sin(t * 1.3 + 2);
  turn(B.hips, -0.12 - tip + 0.05 * a, 0.12 * c, 0.05 * a); turn(B.spine, -0.1 * el + 0.06 * c, 0, 0.05 * c); turn(B.chest, 0.12 * el, 0.14 * a, 0);
  turn(B.neck, 0.35 * el + 0.4 * tip, 0, 0.1 * c); turn(B.head, 0.5 * el + 0.35 * tip + 0.06 * a, 0.1 * c, 0.16 * Math.sin(t * 0.6)); turn(b.rig.more.jaw, -0.3 - 0.2 * Math.max(0, a), 0, 0);
  /* the one arm and the other, never together: one claws higher as the other falls back */
  for (const [s, k] of [['R', a], ['L', -a]]) { const sd = s === 'R' ? 1 : -1; const up = lerp(1.35 + high * 1.25 + reach * k, 1.95 + 0.12 * k, wide); turn(B['arm' + s], lerp(up, 1.5 + 0.6 * tip, grab), 0, sd * lerp(0.22 + 0.12 * c, 1.15 /* opened as wide as a man's arms go: this is what is seen of one that means to take hold */, wide) * (1 - 1.2 * grab)); turn(B['fore' + s], lerp(0.35 - 0.3 * k, 0.2, wide) * (1 - 0.6 * grab), 0, 0); turn(B['hand' + s], -0.35 - 0.3 * k, 0, 0); if (b.lift > 0.01) { const u = b.lift; B['arm' + s].quaternion.slerp(_q.setFromEuler(_e.set(3.05 - 0.05 * k - 0.15 * grab, 0, sd * (0.12 - 0.2 * grab))), u); B['fore' + s].quaternion.slerp(_q.setFromEuler(_e.set(0.12, 0, 0)), u); } /* a drowner: both straight up over its head (world/drowner.js; Session 3945) */ }
  for (const s of ['R', 'L']) { turn(B['thigh' + s], 0.2 + 0.3 * (s === 'R' ? a : -a), 0, 0); turn(B['shin' + s], -0.5, 0, 0); }
  /* one that has come to the bell and waits: its arms down, its jaw shut, quite still, and only its eyes on you (sea-dead-lure.js) */
  const hush = b.hush || 0; if (hush > 0.01) { for (const k of KEPT) if (k !== 'neck' && k !== 'head') B[k].quaternion.slerp(REST[k] || REST.none, hush); B.neck.quaternion.slerp(_q.setFromEuler(_e.set(0.3 * el, 0, 0)), hush); B.head.quaternion.slerp(_q.setFromEuler(_e.set(0.5 * el, 0, b.hang)), hush); b.rig.more.jaw.quaternion.slerp(REST.none, hush); }
  /* it swims, laid along the way it goes (`lean`): as in the chase, and passed into by degrees */
  if (b.flat > 0.02) { const w = b.sw || (b.sw = { ph: b.ph, v: 3, lie: 1 }); KEPT.forEach((k, i) => was[i].copy(B[k].quaternion)); swim(b, w, dt); KEPT.forEach((k, i) => B[k].quaternion.copy(was[i].slerp(B[k].quaternion, b.flat))); }
}
export function place(b, run, dt) {
  const r = b.rig.root, on = b.up > 0.01; r.visible = on; if (!on) return; const y = Swell.at(b.x, b.z); b.rig.mesh.material.userData.top.value = y; b.top = y;
  b.base = lerp(y - 3.3, y - 1.18 - b.low + (run ? 0.42 : 0) + 0.06 * Math.sin(b.ph * 1.1) + 0.22 * (b.wide || 0) - 0.45 * (b.hush || 0) /* (its head and its shoulders, and no more) */, smooth(0, 1, b.up)); b.y = b.base - (b.deep || 0); if (b.foe) b.foe.pos.y = b.y; r.position.set(b.x, b.y + (b.flat || 0) * 0.65 * clamp(1 - (b.deep || 0), 0, 1), b.z); if (b.lean > 0.005 || b.leant) { b.leant = b.lean > 0.005; r.rotation.order = 'YXZ'; r.rotation.set(b.leant ? -b.lean : 0, b.yaw, 0); } else r.rotation.y = b.yaw;
  G.cam.c.getWorldPosition(_w); const off = _w.distanceTo(r.position); const wait = (b.hush || 0) > 0.5; if (off < (wait ? 85 : 30) && !(b.deep > 0.9) && Math.random() < dt * (wait ? 4 : 7)) ring(b.x, b.z, wait && off > 25 ? 0.75 : 0.32, wait && off > 25 ? 7 : 5);   /* the water broken round it */
  const far = off > FAR + (b.far ? -1.5 : 1.5); if (far !== b.far) { b.far = far; b.rig.farMesh.visible = far; b.rig.mesh.visible = !far; }
}

/* the lap of foam round each neck: one draw for all of them, laid on the water as it stands (Session 4073) */
const _l = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _lp = new THREE.Vector3(), _ls = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0);
class Laps {
  constructor(n) {
    const g = new THREE.RingGeometry(0.1, 0.62, 28, 3); g.rotateX(-Math.PI / 2);
    const m = lambert({ color: 0xdfeaea, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'deadlap', vpars: 'varying vec3 vLap;', vmain: 'vLap = vec3(position.xz, instanceMatrix[3].x * 1.7 + instanceMatrix[3].z);', fpars: 'varying vec3 vLap;',
      ffinal: 'float lr_ = length(vLap.xy), la_ = atan(vLap.y, vLap.x + 1e-5), lw_ = 0.29 + 0.035 * sin(la_ * 2.0 + vLap.z + uTime * 0.7) + 0.015 * sin(la_ * 9.0 - vLap.z - uTime * 1.1); gl_FragColor.a = (1.0 - smoothstep(0.0, 0.1, abs(lr_ - lw_))) * smoothstep(-0.5, 0.9, sin(la_ * 3.0 + vLap.z * 3.0 + uTime * 0.4) + 0.5 * sin(la_ * 8.0 - vLap.z)) * 0.6;' });
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.name = 'sea:dead:laps'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.count = 0;
  }
  lay(lists) {
    let n = 0; for (const l of lists) for (const b of l) { if (n >= this.mesh.instanceMatrix.count || b.up < 0.6 || b.deep > 0.15 || b.flat > 0.5 || !b.rig.root.visible) continue;
      _l.compose(_lp.set(b.x, b.top + 0.05, b.z), _lq.setFromAxisAngle(UPWARD, b.yaw), _ls.set(1.15, 1, 0.85)); this.mesh.setMatrixAt(n++, _l); }
    this.mesh.count = n; this.mesh.visible = n > 0; if (n) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

class Drowned {
  constructor(o) { this.o = { n: 26, ring: [11, 18], first: 5, top: 15, run: 380, ...o }; this.list = []; this.group = null; this.had = 0; this.rolled = 0; this.shoal = new Shoal(this); this.still(); }
  get up() { let n = 0; for (const b of this.list) if (b.up > 0.6 && !b.dead) n++; return n; }
  get here() { if (G.zone !== 'sea' || !REGIONS.sea) return false; const o = REGIONS.sea.origin; return o[0] === this.o.at.x && o[1] === this.o.at.z; }
  still() { for (const b of [...this.list, ...(this.away || [])]) fresh(b, this); this.shoal.arms = []; this.shoal.doom = false; this.clasp = null; this.fell = false; if (this.away) for (const b of this.away.splice((this.o.strays || []).length)) b.rig.root.removeFromParent(); /* (those a link had put there) */ for (const b of this.list) { b.up = b.want = 0; b.rig.root.visible = false; b.x = b.home[0]; b.z = b.home[1]; b.wait = 0; } this.peak = 0; this.lure?.still(); this.mode = 'still'; this.few = false; for (const b of this.list) calm(b); this.lag = this.ran = this.side = this.cry = 0; for (const b of this.away || []) { b.up = b.want = 0; b.rig.root.visible = false; } }
  /* where each waits, round the foot: nowhere there is anything solid, nor a floor under the water it could be seen to stand on */
  homeOf(i) {
    const o = this.o; if (i >= this.count) return this.lure ? this.lure.from(i) : [0, 0]; const lies = (o.sleep || [])[i - o.n] || (o.lies || [])[i - o.n + (o.lies || []).length]; if (lies) { for (let k = 0; k < 40; k++) { const r = 0.45 * k, x = lies[0] + Math.cos(k * 2.4) * r, z = lies[1] + Math.sin(k * 2.4) * r; if (!Zones.sea.blocked(x, -0.6, z, 0.7)) return [x, z]; } return lies; }   /* in the streets of the place, away from the foot */
    const [r0, r1] = this.o.ring, Z = Zones.sea; let x = 0, z = 0;
    for (let k = 0; k < 24; k++) { const a = i * 2.39996 + k * 0.31, r = lerp(r0, r1, ((i * 7 + k) % 11) / 10); x = Math.cos(a) * r; z = Math.sin(a) * r; if (!Z.blocked(x, -0.6, z, 0.7) && Z.groundAt(x, z, 0.5) < -1.6) break; } return [x, z];
  }
  make() { const i = this.list.length, b = this.body(i, this.homeOf(i)); b.asleep = i >= this.o.n && i < this.count; b.called = i >= this.count; if (b.called) b.many = 0.35; /* (one of those only the bell brings; and `many`, less white water about each) */ this.list.push(b); }
  body(i, h) {
    if (!this.group) { this.group = new THREE.Group(); this.group.name = 'sea:dead:' + this.o.id; G.scene.add(this.group); this.laps = new Laps(160); this.group.add(this.laps.mesh); }
    const rig = buildDead({ fam: i % 3 === 2 ? 'grave' : 'gate', n: (i * 3 + (i >> 2)) % 4 }, { sea: true }); rig.mesh.renderOrder = rig.farMesh.renderOrder = 3; rig.mesh.castShadow = rig.farMesh.castShadow = false; rig.root.visible = false; this.group.add(rig.root);
    rig.mesh.material.userData.tint.value.setRGB(0.78, 0.98, 0.93);   /* long in the sea */
    return { i, rig, x: h[0], z: h[1], home: h, y: 0, base: 0, st: 'wait', sT: 0, rest: 0, deep: 0, tip: 0, wide: 0, hush: 0, hang: (R() - 0.5) * 0.3, grab: 0, vx: 0, vy: 0, vz: 0, hp: 0, dead: false, over: false, fled: false, foe: null, up: 0, want: 0, pace: 1, wait: 0, yaw: R() * TAU, ph: R() * 20, k: 0.7 + R() * 0.6, low: R() * 0.32, stay: 0, far: null };
  }
  quiet() { return !!flag(this.o.id + ':quiet'); }
  gathered() { let dead = 0; for (const b of this.list) if (b.dead && b.i < this.foot) dead++; /* (those you have killed do not hold the stone asleep) */ return this.quiet() || (this.peak >= 1 && this.up + dead >= this.foot * 0.7); }
  /* how many of them wait about the foot of it, and come up as you climb */
  get foot() { return this.o.n - (this.o.lies || []).length; }
  /* they are after you already: for a link */
  /* another world, begun or read in: none of them has stirred in it (it listened for a word nobody says; Session 3969). Asked first by whatever puts one of them somewhere, or the next step would put it back */
  fresh() { if (this.told !== S.w) { this.told = S.w; this.still(); } }
  rouse() { this.fresh(); this.peak = 1; this.mode = 'run'; this.few = false; this.ran = 0; }
  woke() { this.mode = 'woken'; this.ran = 0; say('undead_groan', G.player.pos, 1); }
  /* arms round you, or hands on your ankles. It is a hold and not a blow: nothing is taken (Session 4073) */
  grip(p, b) { if (p.mode === 'mantle') return; this.had = G.t; p.combatT = G.t; spray(b.x, b.z, 8, 2); say('undead_groan', p.pos, 0.7); say('fog_grab', p.pos, 0.6); G.cam?.shake(0.2); G.emit('gripped', p, b.foe); }
  /* HANDS AT THE ANKLE (Session 4073): one who stands low over the water, on a roof's edge or a rock, within reach of one that is up and beside it. It holds a foot and draws one in; a step away against it, a jump, a roll or a blow and it is off */
  ankle(dt, p) {
    const A = ANKLE, c = this.clasp, low = (c ? !this.afloat && !p.icy : this.dryT) /* (one it has is held until the sea has them) */ && p.mode === 'move' && !p.dead && !p.rapt && p.pos.y - Swell.at(p.pos.x, p.pos.z) < A.high;
    if (!c) { if (!low || G.t < (this.nextClasp || 0)) return; for (const b of this.list) if (b.hunt && !b.dead && b.foe && b.st === 'wait' && b.up > 0.9 && !(b.hush > 0.1) && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < A.reach) { this.clasp = { b, t: 0 }; this.grip(p, b); return; } return; }
    const x = c.b.x - p.pos.x, z = c.b.z - p.pos.z, l = Math.hypot(x, z) || 1, sp = Math.hypot(p.vel.x, p.vel.z); c.t += dt; if (!low || c.b.st !== 'wait' || c.b.dead || l > A.loose || c.t > A.keep) { this.clasp = null; this.nextClasp = G.t + A.again; c.b.grab = 0; return; }
    c.b.grab = damp(c.b.grab, 0.2, 9, dt); c.b.tip = damp(c.b.tip, 0.2, 9, dt); c.b.deep = damp(c.b.deep, -0.3, 7, dt); { const u = smooth(0, 0.35, c.t), B = c.b.rig.bones, w = Math.atan2(x, z); c.b.yaw = w; if (c.b.hunt) c.b.hunt.hd = w; c.b.rig.root.rotation.set(-0.62 * u, w, 0); for (const [n, e] of [['R', 1], ['L', -1]]) { turn(B['arm' + n], 1.7 * u, 0, e * 0.02); turn(B['fore' + n], 0.05, 0, 0); } } /* up out of the water over the edge, bent forward, both arms out along the slates to your feet */ if (sp > A.slow) { p.vel.x *= A.slow / sp; p.vel.z *= A.slow / sp; } p.vel.x += x / l * A.draw * dt; p.vel.z += z / l * A.draw * dt;
  }
  update(dt) {
    const p = G.player, o = this.o; if (!(dt > 0) || !p) return; this.fresh();
    if (!this.here || p.dead && this.mode === 'still') { if (this.mode !== 'still') this.still(); return; }
    if (p.dead) this.fell = true; else if (this.fell) { this.still(); return; }   /* (you have died of it, and woken: they are as they were) */
    const d = Math.hypot(p.pos.x, p.pos.z), high = p.pos.y - Swell.at(p.pos.x, p.pos.z), owned = hasMove('uisce', 'sprint'), under = p.mode === 'dive', swims = (p.wet > 0.7 || under) && !p.icy, aboard = !!p.deck && p.deck.id === 'ship';
    this.shoal.begin(this.away ? [...this.list, ...this.away] : this.list); this.stray(dt, p, d, swims); this.beaten(p);
    this.afloat = swims; this.dryT = dry(p); if (this.shoal.holder) this.iceless(p, this.shoal.doom ? 2 : 0.3);   /* (whoever has you by the arms or the legs has you off your ice, too) */
    if (this.lure && this.lure.on) { this.doomed(dt, p, d, aboard, owned, swims); return; }
    if (this.quiet()) { /* been done: some of them are still here */
      if (this.mode !== 'run' && o.edge && owned && !p.rapt && !aboard && o.edge(p.pos.x, p.pos.z) < 0 && high < 3 && !dry(p) && (p.icy || swims) && d < o.run) { this.mode = 'run'; this.few = true; this.ran = 0; for (const b of this.list) if (b.up <= 0) { fresh(b, this); b.x = b.home[0]; b.z = b.home[1]; } }
      if (this.mode === 'run') this.run(dt, p, d, aboard); else this.sink(dt, p); return; }
    if (d < 16 && !aboard && high > o.first) this.peak = Math.max(this.peak, clamp((high - o.first) / (o.top * 0.86 - o.first), 0.05, 1)); if (flag(o.id + ':up') || (owned && d < 40 && !aboard)) this.peak = 1;
    if (!owned && d > 60) this.peak = 0;
    if (this.peak <= 0) { if (this.mode !== 'still') { this.sink(dt, p); if (!this.up) this.still(); } return; }
    if (this.mode === 'still') this.mode = 'gather'; if (o.edge) { if (!this.waters) this.waters = new Waters(o.edge); this.waters.look(1); }   /* the water of the place, looked at while you climb (sea-dead-way.js) */
    const n = Math.max(2, Math.ceil(this.peak * o.n)); if (this.list.length < n) this.make();   /* (one a step: a body is a skeleton and a material) */
    /* away over the water with what the stone gave */
    if (this.mode !== 'run' && owned && !p.rapt && !aboard && d > 7 && high < 14 && (p.icy || swims || !p.grounded)) { this.mode = 'run'; this.few = false; this.ran = 0; }
    if (this.mode === 'run') { this.run(dt, p, d, aboard); return; }
    const Z = Zones.sea, how = { on: swims && d < 60, rises: true, near: under ? 24 : 80 };
    for (const b of this.list) {
      if (b.hunt) calm(b); if (b.over) continue; if (b.dead || (b.up > 0.5 && b.want && b.wait <= 0) || b.st === 'away') { if (this.shoal.mind(b, dt, p, how)) { if (b.over) continue; pose(b, b.dead ? dt * 0.25 : dt, p.pos, !b.dead && swims); place(b, false, dt); continue; } }
      const w = b.i < Math.min(n, this.foot); if (w && !b.want) { b.want = 1; b.pace = 0.5 + R() * 0.3; b.wait = R() * 1.6; ring(b.x, b.z, 0.8); }
      if (b.wait > 0) { b.wait -= dt; continue; } const was = b.up; b.up = clamp(b.up + dt * (b.want ? b.pace : -0.6), 0, 1); if (was < 0.35 && b.up >= 0.35) { spray(b.x, b.z, 8, 2.2); say('step_water', _v.set(b.x, 0, b.z), 0.5); }
      /* each goes back to where it waits, until it is up and you are in the water with it (sea-dead-fight.js) */
      const gx = b.home[0], gz = b.home[1], v = 0.8, ex = gx - b.x, ez = gz - b.z, e = Math.hypot(ex, ez); if (e > 0.15) { const m = Math.min(e, v * dt), nx = b.x + ex / e * m, nz = b.z + ez / e * m; if (!Z.blocked(nx, -0.3, nz, 0.35) && Z.groundAt(nx, nz, 0.3) < -1.4) { b.x = nx; b.z = nz; } }
      pose(b, dt, p.pos, this.mode === 'woken' || swims); place(b, false, dt); if (Math.random() < dt * 0.12) ring(b.x, b.z, 0.5, 6);
    }
    this.cry -= dt; if (this.cry <= 0 && this.up) { this.cry = 2.2 + Math.random() * 5 / (0.4 + this.peak); const b = this.list[Math.floor(Math.random() * this.list.length)]; say('undead_groan', _v.set(b.x, 0, b.z), 0.55 * (0.5 + this.peak / 2)); }
  }
  /* it is over: they are left behind. The world remembers that it was done once; whoever comes back is chased by the same rules, by `later` of them */
  end(p) { const was = this.few; this.mode = 'over'; this.few = false; this.shoal.haste = 0; for (const b of this.list) { calm(b); b.wide = 0; b.want = 0; b.wait = R() * 1.6; } if (was) return; setFlag(this.o.id + ':quiet'); setFlag(this.o.id + ':up', false); say('undead_groan', p.pos, 0.7); G.emit('save'); }
  /* THE RUN: sea-dead-chase.js. `few`: it has been done once, and you are back */
  run(dt, p, d, aboard) {
    const o = this.o, y = Swell.at(p.pos.x, p.pos.z); this.ran += dt; 
    const home = (aboard && p.grounded) || (o.home && p.grounded && p.pos.y > y + 1.2 && Math.hypot(p.pos.x - o.home.x, p.pos.z - o.home.z) < o.home.r) || d > o.run; if (home) { this.end(p); return; }
    if (this.list.length < this.count) this.make();
    this.hunting = chase(this, dt, p, (b) => (this.few ? b.i >= o.n - CHASE.later && b.i < o.n : (this.hunting || 0) < CHASE.most && (b.asleep || b.i < this.foot || this.ran > CHASE.after * (b.i - this.foot + 1)))); if (this.few && !this.hunting && this.ran > 3 && this.edge(p) > 12) this.end(p);
  }
  /* THE BELL HAS BEEN RUNG (world/sea-dead-lure.js). Whatever else was going on here is over: all of them come, stand about whatever you stand on, and wait; and from when you touch the water until you are out of it again, every one is after you */
  doomed(dt, p, d, aboard, owned, swims) {
    const o = this.o, L = this.lure, out = this.edge(p), y = Swell.at(p.pos.x, p.pos.z); if (this.mode === 'still' || this.mode === 'run') this.mode = 'gather'; this.peak = 1; if (d > o.run) { this.still(); return; }
    /* (the way home with what the stone gave is done all the same, by one who does it) */
    if (owned && !this.quiet() && !p.rapt && p.grounded && (aboard || (o.home && p.pos.y > y + 1.2 && Math.hypot(p.pos.x - o.home.x, p.pos.z - o.home.z) < o.home.r))) { setFlag(o.id + ':quiet'); setFlag(o.id + ':up', false); G.emit('save'); }
    if (!this.waters) this.waters = new Waters(o.edge); this.waters.look(4); if (this.list.length < this.count + L.crowd) this.make(); L.step(dt, p, !p.dead && !p.rapt && !aboard && out < 12 && (swims || p.icy || p.wet > 0.25), out); this.shoal.doom = L.loosed; this.hunting = chase(this, dt, p, () => true);
  }
  /* those you have killed stay dead a while, and lie again where they lay when you are not by */
  beaten(p) { for (const L of [this.list, this.away || []]) for (const b of L) { if (!b.over) { b.overT = 0; continue; } if (!b.overT) b.overT = G.t; if (G.t - b.overT > (this.lure && this.lure.on ? this.lure.again : CHASE.beaten) && ((this.lure && this.lure.on) || Math.hypot(b.home[0] - p.pos.x, b.home[1] - p.pos.z) > 45)) { calm(b); fresh(b, this); b.up = b.want = 0; b.x = b.home[0]; b.z = b.home[1]; } } }
  edge(p) { return this.o.edge ? this.o.edge(p.pos.x, p.pos.z) : 0; }
  /* how many there are of the place's own */
  get count() { return this.o.n + (this.o.sleep || []).length; }
  off(b) { delist(b, this); b.st = 'wait'; b.sT = 0; }
  /* no new ice under you for so long */
  iceless(p, secs) { p.iceOff = Math.max(p.iceOff || 0, G.t + secs); }
  /* they have broken the ice you stand on */
  crack(p, b) { this.iceless(p, 1.6); G.schoolsOf?.icy(false); spray(p.pos.x, p.pos.z, 30, 4.4); say('ice_crack', p.pos, 1.2); this.grip(p, b); p.vel.multiplyScalar(0.3); this.shoal.next = Math.min(this.shoal.next, G.t + 0.8); this.shoal.nextPull = Math.min(this.shoal.nextPull, G.t + 0.8); }
  /* the few on the way in */
  stray(dt, p, d, swims) {
    const o = this.o, W = o.strays; if (!W) return; if (!this.away) this.away = []; const L = this.away; if (d < 300 && L.length < W.length) { L.push(this.body(this.o.n + L.length, W[L.length])); return; }
    const mine = this.mode !== 'run' && !this.quiet() && !(this.lure && this.lure.on) /* (the bell's own crowd is enough) */, how = { on: swims && mine, near: STRAY.near };
    for (const b of L) {
      if (b.over) continue; if (b.dead || b.up > 0.5 || b.st === 'away') { if (this.shoal.mind(b, dt, p, how)) { if (b.over) continue; if (!b.dead && b.st === 'wait' && !(how.on && Math.hypot(p.pos.x - b.home[0], p.pos.z - b.home[1]) < STRAY.near)) b.up = Math.max(0, b.up - 0.4 * dt); pose(b, b.dead ? dt * 0.25 : dt, p.pos, !b.dead && how.on); place(b, false, dt); continue; } }
      const ox = p.pos.x - b.x, oz = p.pos.z - b.z, off = Math.hypot(ox, oz), hx = b.x - b.home[0], hz = b.z - b.home[1], on = mine && swims && Math.hypot(p.pos.x - b.home[0], p.pos.z - b.home[1]) < STRAY.near;
      if (on && !b.want) { b.want = 1; ring(b.x, b.z, 0.8); say('undead_groan', _v.set(b.x, 0, b.z), 0.5); } if (!on) b.want = 0; b.up = clamp(b.up + dt * (b.want ? 0.45 : -0.4), 0, 1); if (!b.up) { b.x = b.home[0]; b.z = b.home[1]; b.rig.root.visible = false; continue; }
      if (on && b.up > 0.5 && off > 0.8) { const m = STRAY.swim * dt, nx = b.x + ox / off * m, nz = b.z + oz / off * m; if (Math.hypot(nx - b.home[0], nz - b.home[1]) < STRAY.leash * (b.foe && b.foe.hp < b.foe.hpMax ? 2.2 /* (one that has been hurt comes farther for you) */ : 1) || nx * hx + nz * hz < b.x * hx + b.z * hz) { b.x = nx; b.z = nz; } }
      pose(b, dt, p.pos, on); place(b, false, dt);
    }
  }
  /* a stray put somewhere else, for a jump-in: up already, `deep` metres under the top (game/waterfightjumps.js; Session 3920) */
  station(i, x, z, deep = 0) { this.fresh(); const a = this.away || (this.away = []); const W = this.o.strays; while (a.length <= i) a.push(this.body(this.o.n + a.length, W[a.length] || [x, z])); if (!i) { for (const q of a.splice(Math.max(1, W.length))) { fresh(q, this); q.rig.root.removeFromParent(); } a.forEach((q, j) => { fresh(q, this); q.home = [...W[j]]; q.up = q.want = 0; }); } /* (the first sends the rest back to their own places) */ const b = a[i]; fresh(b, this); b.home = [x, z]; b.x = x; b.z = z; b.up = 1; b.want = 1; b.deep = deep; b.base = -1.35; b.y = b.base - deep; b.rest = 1.5 + i; return b; }
  /* they go down, each in its own time, looking after you */
  sink(dt, p) { for (const b of this.list) { if (b.hunt) calm(b); if (b.over) continue; if (b.foe && !b.dead) delist(b, this); if (b.up <= 0 && !b.rig.root.visible) continue; b.want = 0; if (b.wait > 0) b.wait -= dt; else { const was = b.up; b.up = Math.max(0, b.up - dt * 0.38); if (was > 0.3 && b.up <= 0.3) ring(b.x, b.z, 0.9); } pose(b, dt, p.pos, false); place(b, false, dt); } }
}
export const SeaDead = {
  places,
  lay(o) { const was = places.findIndex((q) => q.o.id === o.id), q = new Drowned(o); if (was >= 0) { places[was].still(); places[was] = q; } else places.push(q); return q; },
  update(dt) { for (const q of places) { q.update(dt); if (q.laps) q.laps.lay([q.list, q.away || []]); } },
};
G.SeaDead = SeaDead;
