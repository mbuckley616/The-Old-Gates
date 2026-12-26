// Two ways the dead fight (Session 3643; Michael's A on DECISION #3148, 26 Dec 2026). About one in four of the gates'
// soldiers is a SHIELD SOLDIER and about one in four of the graves' dead RISES ONCE; `deadWay` (actors/dead.js) says
// which, by the row's id. The burnt of the Crypt of Embers have neither. Same health and damage as their kind.
//
// THE SHIELD SOLDIER uses the guard the outlaws' shields and the Duelist already have (`shielded`, `block`, the guard
// branch of `strike`): nothing new decides a blow. What is its own: the shield is up all the way in, not only while it
// waits its turn (`wall`, one line of actors/foes.js); it turns slowly (`WALL.turn`), so one who runs round it gets
// behind the shield; a heavy blow beats the guard down at once (`braced`) and it stands open, as any guard
// broken does (2.6 s now, whatever is done to it: `broke`); a plain blow turned checks the one who swung; and an arrow turned stays in the shield (`catches`,
// game/shots.js). It lowers the shield to strike, as every shield does: `block` is off while it has a blow in hand.
//
// THE ONE THAT RISES: beaten the first time it does not die. It falls apart where it stood (its own bones, let go of
// each other: no other mesh), lies for `RISE.stir` seconds, stirs and rattles, and from `RISE.up` draws together and
// stands at half its health, once. Lying, it is not dead: one blow on the heap ends it, and only then does it pay,
// drop what it carried and count as dead to anything that asks (`death`, `S.w.dead`). Nothing of a heap is saved: one
// left lying is up again when its place is come back to.
import { G, say } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { deadWay } from './dead.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';

/* the shield: `turn` in the units of a kind's own (the plain dead turn at 4.5); `near` how far off it is already up;
   `give` how much of a plain blow's weight reaches its balance; `check` how hard the one who swung is thrown back */
export const WALL = { turn: 2.4, near: 16, give: 1, open: 2.6, check: 3.2, keep: 5 };   /* `open`: how long it stands open, its guard broken */
/* the riser, in seconds from the fall: the bones are down by `fall`, begin to stir at `stir`, draw together from `up`
   and it stands, and can be struck as a standing thing again, at `stand`. `hp`: how much of its health it rises with */
export const RISE = { fall: 0.5, safe: 1.2, stir: 2.2, up: 3.9, stand: 4.9, hp: 0.5, throw: 2.2, drag: 4 };   /* `safe`: until it lies still a blow passes through it, unheard */

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();

function wall(f) {
  f.wall = true; f.shielded = true; f.turn = WALL.turn; f.caught = [];
  /* a guard's balance: a heavy blow takes all of it, a plain one a little */
  f.braced = (def, n) => (def.big ? f.postMax : n * WALL.give);
  /* an arrow the shield turned stays in it: on the arm that bears it, to be had back when it falls */
  f.catches = (s) => {
    if (!s.m || !f.block || s.def.dart || s.def.burst) return false;
    f.rig.bones.foreL.attach(s.m); f.caught.push(s.m); f.arrows = (f.arrows || 0) + 1;
    while (f.caught.length > WALL.keep) { const m = f.caught.shift(); if (m.parent) m.parent.remove(m); }
    say('arrow_stick', f.pos, 0.8); return true;
  };
  const proto = Object.getPrototypeOf(f), strip = () => { for (const m of f.caught) if (m.parent) m.parent.remove(m); f.caught.length = 0; };
  f.onDie = (from, kx, kz) => { strip(); proto.onDie.call(f, from, kx, kz); };
  /* its guard broken, the shield stays down for `open` seconds whatever is done to it: a hit ends a stagger (as on any
     enemy), and without this the shield was up again a third of a second after the first blow got in */
  f.onStagger = (dur) => { f.broke = G.t + WALL.open; proto.onStagger.call(f, dur); };
  f.dispose = () => { strip(); proto.dispose.call(f); };
}

/* how the bones lie: every bone a turn of its own off a stream, the trunk laid flat, the limbs folded, and the head, the
   arms and the legs let go of what held them (a bone's place is moved, and what is skinned to it goes with it) */
function heapOf(f) {
  const r = rng('deadheap:' + f.id), b = f.rig.bones, H = { q: {}, p: {} }, back = r() < 0.5 ? 1 : -1;
  for (const bone of f.rig.list) H.q[bone.name] = new THREE.Quaternion().setFromEuler(_e.set((r() - 0.5) * 1.1, (r() - 0.5) * 1.6, (r() - 0.5) * 1.1));
  const set = (n, x, y, z) => { if (b[n]) H.q[n] = new THREE.Quaternion().setFromEuler(_e.set(x, y, z)); };
  set('hips', back * 1.5, (r() - 0.5) * 1.2, 0); set('spine', back * 0.25, 0, (r() - 0.5) * 0.5); set('chest', back * 0.3, (r() - 0.5) * 0.5, 0);
  for (const S of ['L', 'R']) { const sx = S === 'L' ? -1 : 1; set('thigh' + S, -back * (0.5 + r() * 0.9), 0, sx * (0.3 + r() * 0.6)); set('shin' + S, back * (1.3 + r() * 1.1), 0, 0); set('arm' + S, (r() - 0.5) * 1.2, 0, sx * (0.9 + r() * 0.8)); set('fore' + S, -(0.4 + r() * 1.6), 0, 0); }
  /* let go: where each of these lies, off where it grew, in the body's own frame as it lies */
  for (const [n, d] of [['head', 0.26], ['armL', 0.16], ['armR', 0.16], ['thighL', 0.14], ['thighR', 0.14], ['shinL', 0.1], ['shinR', 0.1]]) { const a = r() * 6.283; H.p[n] = new THREE.Vector3(Math.cos(a) * d, (r() - 0.3) * 0.08, Math.sin(a) * d); }
  H.hipY = 0.17;
  return H;
}

function riser(f) {
  const proto = Object.getPrototypeOf(f), b = f.rig.bones, R = f.riser = { down: false, rose: false, ended: false, t: 0, heap: null, from: null, rest: {}, said: 0 };
  for (const bone of f.rig.list) R.rest[bone.name] = bone.position.clone();
  if (f.rig.more && f.rig.more.jaw) R.jaw = f.rig.more.jaw;
  const dust = (n, up) => { if (!G.fx || !G.fx.soft) return; for (let k = 0; k < n; k++) G.fx.soft.emit(f.pos.x + (Math.random() - 0.5) * 0.9, f.pos.y + 0.1 + Math.random() * 0.3, f.pos.z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.6, up * (0.3 + Math.random() * 0.6), (Math.random() - 0.5) * 0.6, 0.9 + Math.random(), 0.26, 0.5, 0.47, 0.4, 0.35, 0.25, 1.1, 0.3); };
  const stand = () => { R.down = false; R.rose = true; R.t = 0; f.iframe = false; f.hp = Math.max(1, Math.ceil(f.hpMax * RISE.hp)); f.mode = 'move'; f.mt = 0; f.post = 0; f.act = null; f.cool = 0.9; f.vel.set(0, 0, 0); for (const bone of f.rig.list) bone.position.copy(R.rest[bone.name]); f.anim.lastMode = null; };
  f.onDie = (from, kx, kz) => {
    if (R.down && R.t < RISE.safe) { f.hp = 1; return; }   /* (it cannot be: a blow goes through it until it lies still) */
    if (R.rose || R.down || f.riser !== R) { if (R.down) { R.ended = true; R.burst = 0; say('bones_fall', f.pos); dust(16, 1.6); } R.down = false; return proto.onDie.call(f, from, kx, kz); }
    /* the first time: it comes apart, and is not dead */
    R.down = true; R.t = 0; R.said = 0; R.heap = R.heap || heapOf(f); R.from = {}; for (const bone of f.rig.list) R.from[bone.name] = bone.quaternion.clone(); R.hip0 = b.hips.position.y;
    f.release(); f.hp = 1; f.act = null; f.block = false; f.mode = 'stagger'; f.mt = 99; f.post = 0; R.v0 = RISE.throw * RISE.drag * 1.09 /* (stepped, and stopped at a crawl, it falls a tenth short) */; f.vel.x = kx * R.v0; f.vel.z = kz * R.v0; R.went = 0; f.hpShown = G.t; f.iframe = true;
    say('bones_fall', f.pos); dust(20, 1);
  };
  f.update = (dt) => {
    if (!R.down) return proto.update.call(f, dt);
    const p = G.player, live = f.zone === G.zone && !f.gone && f.dist(p) < 120;
    /* left lying: it is up again, where it lay, when its place is come back to */
    if (!live) { stand(); f.ai = 'idle'; f.woke = true; return proto.update.call(f, dt); }
    /* until it has finished falling and lies still a blow passes through it with no sound of a hit, so that it is ended
       by one who looked and struck and not by the tail of the blows that felled it */
    f.iframe = R.t + dt < RISE.safe;
    f.rig.root.visible = true; R.t += dt; f.mode = 'stagger'; f.mt = 99; f.block = false; f.act = null; f.hpShown = G.t;
    /* thrown back along the blow that felled it, `throw` metres: the bones tumble and the heap's place goes with them, so
       that one who stands and swings is swinging at nothing and must walk to it. Short of a drop or of water they stop */
    { const v = Math.hypot(f.vel.x, f.vel.z);
      if (v > 0.2) { const z = Zones[f.zone], ax = f.pos.x + f.vel.x / v * 0.6, az = f.pos.z + f.vel.z / v * 0.6, g = z.groundAt(ax, az, f.pos.y + 0.6);
        if (g < f.pos.y - 0.7 || (z.open && waterAt(ax, az) > g + 0.15)) { f.vel.x = 0; f.vel.z = 0; }
        else { R.went += v * dt; f.yaw += v * 0.9 * dt; } }
      const k = Math.max(0, 1 - RISE.drag * dt); f.vel.x *= k; f.vel.z *= k; R.sp = Math.hypot(f.vel.x, f.vel.z) / R.v0; }
    f.physics(dt); f.tickBody(dt);
    /* it stirs: heard twice and more before it draws together, each rattle quicker on the last */
    if (R.t >= RISE.stir && R.t < RISE.up) { const n = 1 + Math.floor((R.t - RISE.stir) / 0.75); if (n > R.said) { R.said = n; say('bones_rattle', f.pos, 0.7 + 0.15 * n); dust(3, 0.6); } }
    if (R.t >= RISE.up && R.said < 99) { R.said = 99; say('bones_rise', f.pos); dust(10, 1.2); }
    f.pose(dt, null);
    if (R.t >= RISE.stand) { stand(); f.aggro(true); f.cool = 0.9; G.emit('risen', f); }
  };
  f.pose = (dt, tg) => {
    if (R.ended) {   /* struck as it lay: the heap is knocked wider, and lies */
      if (R.burst < 1) { R.burst = Math.min(1, R.burst + dt * 5); for (const n in R.heap.p) if (b[n]) b[n].position.copy(R.rest[n]).addScaledVector(R.heap.p[n], 1 + 0.9 * R.burst); }
      return;
    }
    if (!R.down) return proto.pose.call(f, dt, tg);
    const H = R.heap, t = R.t;
    f.rig.root.position.set(f.pos.x, f.pos.y, f.pos.z); f.rig.root.rotation.y = f.yaw;   /* the figure goes where the heap is thrown (the animator, which moves it, is not asked while it lies) */
    if (t >= RISE.up) {
      /* drawn together: the kind's own kneeling pose is what it gathers to, and it stands out of that as it always did */
      const k = Math.min(1, (t - RISE.up) / (RISE.stand - RISE.up)), e = k * k * (3 - 2 * k);
      for (const bone of f.rig.list) bone.position.copy(R.rest[bone.name]);
      f.mode = e < 0.7 ? 'stagger' : 'move'; proto.pose.call(f, dt, null); f.mode = 'stagger';
      for (const bone of f.rig.list) { const n = bone.name; _q.copy(bone.quaternion); bone.quaternion.copy(H.q[n]).slerp(_q, e); if (H.p[n]) bone.position.addScaledVector(H.p[n], 1 - e); }
      b.hips.position.y = H.hipY + (b.hips.position.y - H.hipY) * e;
      return;
    }
    const k = Math.min(1, t / RISE.fall), e = 1 - (1 - k) * (1 - k), stir = t < RISE.stir ? 0 : (t - RISE.stir) / (RISE.up - RISE.stir);
    for (const bone of f.rig.list) {
      const n = bone.name; bone.quaternion.copy(R.from[n]).slerp(H.q[n], e);
      /* stirring: each bone shivers, more as it comes on, and what was let go creeps a little way back */
      if (stir > 0) { const a = 0.05 + 0.16 * stir, w = G.t * (17 + 9 * stir) + n.length * 2.3; _q.setFromEuler(_e.set(a * Math.sin(w), a * Math.sin(w * 1.3 + 1), a * Math.sin(w * 0.8 + 2))); bone.quaternion.multiply(_q); }
      bone.position.copy(R.rest[n]); if (H.p[n]) bone.position.addScaledVector(H.p[n], e * (1 - 0.3 * stir));
    }
    b.hips.position.y = R.hip0 + (H.hipY - R.hip0) * e + 0.2 * (R.sp || 0) * Math.abs(Math.sin(R.went * 4.2)) /* it bounces as it tumbles */ + (stir > 0 ? 0.02 * stir * Math.abs(Math.sin(G.t * 21)) : 0);
    if (R.jaw) R.jaw.quaternion.setFromEuler(_e.set(-0.5 * (stir > 0 ? 0.5 + 0.5 * Math.sin(G.t * 23) : 1), 0, 0));
  };
}

/* a plain blow turned on a shield soldier's shield: heard as wood, and the one who swung is checked */
let heard = false;
function hear() {
  if (heard) return; heard = true;
  G.on('blocked', (tgt, att) => {
    if (!tgt || !tgt.wall) return; say('shield_turn', tgt.pos);
    if (att && att === G.player && att.vel) { const dx = att.pos.x - tgt.pos.x, dz = att.pos.z - tgt.pos.z, l = Math.hypot(dx, dz) || 1; att.vel.x += dx / l * WALL.check; att.vel.z += dz / l * WALL.check; if (att.anim && att.anim.flinch) att.anim.flinch(dx / l, dz / l, 0.5); }
  });
}

/* called for each of the dead as it is made (actors/foes.js), after its body and its bearing */
export function deadWays(f, o = {}) {
  const way = deadWay(o); f.way = way || null;
  if (way === 'wall') { wall(f); hear(); }
  else if (way === 'rise') riser(f);
}
