/* The drowned as enemies (Session 3920). Michael, 28 Dec 2026: "The drowned men attack you, but you have no way of retaliating against them". Until then nothing of
   theirs was in `G.foes`; now each that is up and near is: a body with health that a blade, an arrow and a dart find by the game's own rules (`enlist`), while what it
   does goes on being told by its place (world/sea-dead.js), which steps it. Nothing here is saved: one that is dead is dead until you have left the place.

   THEY NEVER STRIKE (Session 4073). Michael, 29 Dec 2026: "They shouldn't attack, they should only grab onto you. They can either grab you at chest height to slow you down, or from the legs to pull you
   down", and "they should be able to grab you even if you're sprint swimming, provided you're in arms reach". So nothing of theirs takes health: what kills is the water. No more than `most` come at once, the
   second `gap` seconds after the first; the rest wait about you in a wide ring.
     come    it swims at you, slower than you can swim, and round to your side or your back
     reach   high out of the water, both arms opened wide, with a groan: `tell` seconds of it. This is what is read
     grab    and closes on you. Only a kick away, a blow, or a guard raised to it on the water keeps it off: to swim on does not, once it is that near
     hold    its arms are round your chest. You go on, slower for each that has you (`slow`, up to `arms` of them), and can strike: a blow that lands on one looses it, a kick away the last that came,
             and one alone lets go of itself after `keep`
     AT ANY PACE: whoever swims by one within `arm` metres is in its reach, and it takes hold at once. So a line is steered between them, or it ends in somebody's arms
     (and about one in three is a drowner: it takes you by the legs, from below, and down. world/drowner.js; Session 3945)
     hurt    struck, it is driven back, and out of its turn. Badly hurt it goes under and away, once, and comes up again where it waits
     dead    it goes slowly down, and is gone. It leaves nothing: the sea has had whatever it carried, so nothing you would want is ever on the bottom
   They do not follow a diver deeper than `deep` under the top: the streets of the drowned town are not theirs. All of it first guesses */
import { G, say } from '../game/ctx.js';
import { KINDS } from '../actors/foes.js';
import { PARRY_WINDOW } from '../game/combat.js';
import { Under } from '../fx/underwater.js';
import { rng, clamp, damp, lerp, angDelta } from '../core/util.js';
import { Zones } from './collide.js';
import { HEAT } from './sea-dead-heat.js';
import { Drag, PULL, pulls, room, stalks } from './drowner.js';
import { skating } from './sea-dead.js';

export const FIGHT = { hp: 46, most: 2, gap: 1.4, ring: [3.8, 5.6], swim: 1.7, haste: 2.6, come: 2.35, near: 1.8, tell: 0.85, grab: 0.45, fling: 4.5 /* faster than you, whatever you swim at */, slack: 0.95, arm: 1.5, moving: 1.2, keep: 7, arms: 4, slow: [9, 1.7, 1.2, 0.85, 0.6], rest: [1.6, 3], low: 0.35, away: 6, deep: 9, fade: 7 };
const V3 = THREE.Vector3, _a = new V3(), _g = new V3(), _c = new V3(), R = rng('sea:dead:fight');

/* what the game asks of an enemy's animator, of one that is posed by its place */
class Stood { constructor(b) { this.b = b.rig.bones; this.root = b.rig.root; this.item = null; } update() {} flinch() {} hand(s, o) { return o.setFromMatrixPosition((s > 0 ? this.b.handR : this.b.handL).matrixWorld); } head(o) { return o.setFromMatrixPosition(this.b.head.matrixWorld); } }
const NOBODY = () => {};
export const DROWNED = {
  ...KINDS.bandit, hp: FIGHT.hp, power: 8, posture: 34, armor: 0, moves: [], gold: [0, 0], loot: [], name: 'Drowned', bloodless: true, voice: null, cry: null, dies: 'undead_groan', shield: false,
  attach(f) {
    const b = f.row.body; f.rig = b.rig; f.anim = new Stood(b); f.radius = 0.4; f.height = 1.75; f.grounded = true;
    f.update = (dt) => { f.tickBody(dt); if (f.dead) f.deadT += dt; }; f.physics = () => {}; f.aggro = () => {}; f.reset = () => {}; f.dispose = () => { if (b.foe === f) b.foe = null; };
    f.onHurt = (from, def) => { f.flash = 1; f.hpShown = G.t; struck(b, from, def); };
    f.onStagger = () => { f.post = 0; f.flash = 1; f.mode = 'stagger'; f.hpShown = G.t; b.st = 'hurt'; b.sT = 1.7; say('stagger', f.pos); G.emit('stagger', f); };
    const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { b.dead = true; b.st = 'dead'; b.sT = 0; if (from && from.pos) shoved(b, from, 1.6); die(from, kx, kz); };
  },
};
/* pushed back along the line from whoever struck it, up and down with it too */
function shoved(b, from, v) { _a.set(b.x - from.pos.x, clamp(b.y - from.pos.y, -1, 1), b.z - from.pos.z); const l = _a.length() || 1; b.vx = _a.x / l * v; b.vy = _a.y / l * v; b.vz = _a.z / l * v; }
function struck(b, from, def) {
  const f = b.foe; if (!f || b.dead) return; if (from === G.player && b.shoal) b.shoal.heat = Math.max(0, b.shoal.heat - HEAT.hit); if (from && from.pos) shoved(b, from, def.big ? 5.2 : 2.6);
  if (f.mode === 'stagger') return; const low = f.hp < f.hpMax * FIGHT.low && !b.fled; b.st = low ? 'away' : 'hurt'; b.sT = low ? FIGHT.away : def.big ? 1 : 0.6; if (low) { b.fled = true; say('undead_groan', f.pos, 0.6); }
}
/* into the game's list of enemies, and out of it. The body is the place's own and stays so */
function enlist(b, D) { if (b.foe || !G.muster) return; const id = D.o.id + ':dead:' + b.i, [f] = G.muster([{ id, kind: 'drowned', own: DROWNED, body: b, zone: 'sea', x: b.x, y: b.y, z: b.z, yaw: b.yaw }]); if (!f) return; if (b.hp > 0) f.hp = b.hp; b.foe = f; b.shoal = D.shoal; }
export function delist(b, D) {
  const f = b.foe; Drag.drop(b); if (!f) return; b.hp = f.hp; b.foe = null; f.gone = true; for (const L of [G.foes, G.actors]) { const i = L.indexOf(f); if (i >= 0) L.splice(i, 1); }
  f.release(); if (G.player && G.player.target === f) G.player.target = null; if (D.group && b.rig.root.parent !== D.group) D.group.add(b.rig.root); b.rig.mesh.material.userData.flash.value = 0;
}
/* as it was before anybody came */
export function fresh(b, D) { delist(b, D); if (D.shoal) D.shoal.nextPull = D.shoal.next = D.shoal.heat = 0; b.st = 'wait'; b.sT = 0; b.rest = 0; b.deep = 0; b.tip = b.grab = 0; b.vx = b.vy = b.vz = 0; b.hp = b.fall = b.wide = b.hush = 0; b.low_ = false; b.dead = b.over = b.fled = false; b.pulls = undefined; b.lift = b.lean = b.flat = b.spent = 0; }

export class Shoal {
  constructor(D) { this.D = D; this.next = 0; this.busy = 0; this.arms = []; /* those who have you round the chest, in the order they came */ this.doom = false; /* the bell has been rung (sea-dead-lure.js) */ this.nextPull = 0; this.ask = { x: 0, y: 0, z: 0, v: 0, tip: 0, grab: 0, lift: 0, lean: 0, flat: 0 }; this.heat = 0; this.coming = []; this.act = null; this.beat = 0; }
  /* the one who has hold of you, if any has */
  get holder() { return this.arms[0] || (Drag.n && Drag.shoal === this ? Drag.b : null); }
  /* how many may have hold of you at once, by what you have drawn */
  get crowd() { return 2 + Math.floor(this.heat * 8.99); }
  get most() { return this.doom ? 7 : FIGHT.most + (this.heat > 0.67 ? 2 : this.heat > 0.34 ? 1 : 0); }
  /* what you do in the water, and whether it brings them (Session 4010): 0, one or two; 1, ten */
  draws(dt, p, near) {
    const H = HEAT, held = Drag.n && Drag.shoal === this, W = G.waterfight, sp = Math.hypot(p.vel.x, p.vel.y, p.vel.z), a = W && W.act; let v = 0; if (a && a !== this.act && a.kind !== 'burst' && a.kind !== 'drink' && near && !held) this.heat += H.thrash; this.act = a || null;
    if (held) v = G.t - Drag.last > PULL.idle ? H.limp : H.held; else if (!near || p.icy || !(p.wet > 0.7 || p.mode === 'dive')) v = -H.cool * 1.5; else { v = sp < 1.2 ? H.stay : sp > 2.4 ? -H.cool : 0; if (p.hp < p.hpMax * 0.5) v += H.blood; }
    this.heat = this.doom ? 1 : clamp(this.heat + v * dt, 0, 1);
  }
  /* once a step, before any of them */
  begin(all) {
    let n = 0; for (const b of all) if (b.st === 'come' || b.st === 'reach' || b.st === 'grab' || b.st === 'hold' || b.st === 'stalk' || b.st === 'rise') n++; this.busy = n; this.puller = all.find((b) => b.st === 'rise' || b.st === 'clutch') || null; this.due = false; /* a drowner whose turn it is goes before the others */ if (G.player && G.t > this.nextPull && room(G.player)) for (const b of all) if (b.st === 'wait' && b.foe && b.rest <= 0 && b.up > 0.9 && pulls(b) && b.foe.dist(G.player) < 7) this.due = true;
    this.coming = all.filter((b) => b.st === 'join'); this.arms = this.arms.filter((b) => b.st === 'hold' && !b.dead && b.foe); if (G.player) { const dt = clamp(G.t - this.beat, 0, 0.1); this.beat = G.t; this.draws(dt, G.player, all.some((b) => b.foe && !b.dead && b.st !== 'away' && b.foe.dist(G.player) < 16)); }
    const p = G.player; for (const b of all) { const near = !b.over && (b.st !== 'away' || b.foe) && b.up > 0.5 && Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < 80 /* (as far as an arrow is loosed from the wall of the tower at one that has come to its bell; Session 3969) */; if (near && !b.dead) enlist(b, this.D); else if (b.foe && (!near || b.over || (b.dead && b.foe.deadT > 2.5))) { delist(b, this.D); if (!b.dead && b.st !== 'away') { b.st = 'wait'; b.sT = 0; } /* (you were taken off elsewhere: it has let go) */ } }
  }
  loose(b, rest = FIGHT.rest) { b.st = 'wait'; b.rest = lerp(rest[0], rest[1], R()); }
  /* moved, unless something stands there. `y` is the height of its feet */
  /* (and along it, or down it, where it cannot go through: until Session 3969 one that met a rock stayed against it) */
  go(b, x, y, z) { const X = b.x, Z = b.z, D = b.deep; this.pass(b, x, y, z); if (b.x === X && b.z === Z && b.deep === D) { this.pass(b, X, y, Z); this.pass(b, x, b.base - b.deep, Z); if (b.x === X) this.pass(b, X, b.base - b.deep, z); } }
  pass(b, x, y, z) {
    const Z = Zones.sea, deep = clamp(b.base - y, 0, Math.max(FIGHT.deep + (pulls(b) || b.st === 'join' ? 5 : 0), b.deep)), h = b.base - deep;
    if (!Z.blocked(x, h + 1, z, 0.35) && !Z.blocked(x, h + 0.35, z, 0.3)) { const g = Z.groundAt(x, z, h + 0.6); if (g < h - 0.05) { b.x = x; b.z = z; b.deep = deep; } else if (g < b.base - 0.05 && g < h + 0.9) { b.x = x; b.z = z; b.deep = Math.max(0, b.base - g - 0.05); } }
  }
  /* you have come within its reach: by the legs if it is one who pulls and it is time, or else by the chest */
  snatch(b, p) { b.low_ = pulls(b) && room(p) && (b.st === 'stalk' || G.t > this.nextPull) && !G.diving.hold && !this.puller; b.st = 'grab'; b.sT = 0; if (b.low_) this.nextPull = G.t + 2; say('undead_groan', b.foe.pos, 0.8); }
  /* one of them, for one step. `o`: { on: you are its to go for, near: metres off its own place it will go }. False where its place still sees to it */
  mind(b, dt, p, o) {
    const F = FIGHT, f = b.foe, under = p.mode === 'dive', W = G.waterfight; if (b.st === undefined) fresh(b, this.D); if (b.over) return true; if (!f && !b.dead && b.st !== 'away') { b.deep = damp(b.deep, 0, 1, dt); return false; }
    if (f && !b.dead) { b.x = f.pos.x; b.z = f.pos.z; }   /* (it has been shouldered aside since: main.js, `apart`) */
    b.sT += b.st === 'hurt' || b.st === 'away' ? -dt : dt; b.rest = Math.max(0, b.rest - dt);
    if (b.dead) {
      /* down, on its back, slower and slower */
      b.up = 1; b.fall += dt; b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= Math.exp(-1.6 * dt); b.vz *= Math.exp(-1.6 * dt); const y = b.y - Math.min(0.85, b.fall * 0.5) * dt, g = Zones.sea.groundAt(b.x, b.z, b.y + 0.4); b.deep = Math.max(b.deep, b.base - Math.max(g + 0.15, y)); b.tip = damp(b.tip, -1.25, 0.9, dt); b.wide = damp(b.wide, 0, 2, dt); b.hush = 0; b.grab = damp(b.grab, 0.35, 1, dt);
      if (Math.random() < dt * 5 && b.fall < 4) Under.built && Under.bubble(b.x, b.y + 1.4, b.z, 0.01 + Math.random() * 0.03); if (b.fall > F.fade) { b.over = true; b.up = 0; b.rig.root.visible = false; } this.put(b); return true;
    }
    const cx = p.pos.x, cz = p.pos.z, hv = o.v || 0 /* the pace of one you are swimming hard from (sea-dead-chase.js) */, cy = under ? p.pos.y + 0.95 : (p.waterY || 0) - 0.2, my = b.y + 1.15, dx = cx - b.x, dy = cy - my, dz = cz - b.z, flat = Math.hypot(dx, dz), d = Math.hypot(dx, dy, dz), on = o.on && !p.dead && !p.rapt && Math.hypot(cx - b.home[0], cz - b.home[1]) < o.near && (!under || p.pos.y > -F.deep - 2.5);
    if (f) { f.ai = on && flat < 16 ? 'fight' : 'idle'; f.height = b.st === 'rise' || b.st === 'clutch' ? 2.25 : 1.75; /* (its arms are over its head) */ f.shove = b.st === 'clutch' || b.st === 'rise' || b.st === 'join' || b.st === 'stalk' ? NOBODY : null; /* (and it is not shouldered off the one it has by the legs) */ } if (f && f.mode === 'stagger' && b.st !== 'hurt') f.mode = 'move';
    if (b.st !== 'away' && (on || o.rises)) b.up = Math.min(1, b.up + dt * (b.pace || 0.5));   /* (it was put on the list half risen: the rest of the way up is seen to here) */
    let gx = b.x, gy = b.base, gz = b.z, v = 0, tip = under ? 0.25 : 0, wide = 0, grab = 0, lift = 0, lean = 0, flatly = 0; const swimAt = (sp) => { gx = cx; gz = cz; gy = b.y + dy; v = sp; };
    /* swum by within its reach, at whatever pace: it has you */
    const sp = Math.hypot(p.vel.x, p.vel.z); if (on && (b.st === 'wait' || b.st === 'come' || b.st === 'reach' || b.st === 'stalk') && b.rest <= 0 && b.up > 0.9 && flat < F.arm && Math.abs(dy) < 1.3 && sp > F.moving && !(b.spent > G.t) && this.arms.length < F.arms && !Drag.n && !(W && W.bursting(p))) this.snatch(b, p);
    if (b.st === 'wait') {
      if (!on) { gx = b.home[0]; gz = b.home[1]; v = 0.9; if (Math.hypot(gx - b.x, gz - b.z) > 3) { v = 1.6; flatly = 1; } }
      else {
        /* a place in the ring round you, drifting, each at a depth of its own under water */
        const a = Math.atan2(b.x - cx, b.z - cz) + (b.i % 2 ? 0.16 : -0.16), r = lerp(F.ring[0], F.ring[1], (b.i * 0.37) % 1); gx = cx + Math.sin(a) * r; gz = cz + Math.cos(a) * r; gy = under ? p.pos.y + ((b.i % 3) - 1) * 0.8 : b.base; v = hv || F.swim; if (Math.hypot(gx - b.x, gz - b.z) > 2.2) { v = Math.max(v, F.haste); flatly = 1; }
        /* one has you already: this one comes as well */
        if (Drag.open(this) && flat < PULL.near && !(b.spent > G.t) && b.up > 0.9) Drag.sets(b, this);
        else         if (!Drag.n && this.busy < this.most && G.t > this.next && b.rest <= 0 && b.up > 0.9 && d < 9) { const low = pulls(b) && room(p); if (low ? G.t > this.nextPull && !G.diving.hold : !this.due) { b.st = low ? 'stalk' : 'come'; b.sT = 0; this.busy++; this.next = G.t + F.gap; if (low) this.nextPull = G.t + 6; } }
      }
    } else if (stalks(b, dt, p, this, on, this.ask)) { ({ x: gx, y: gy, z: gz, v, tip, grab, lift, lean, flat: flatly } = this.ask); }
    else if (b.st === 'come') {
      if (!on || b.sT > (hv ? 14 : 9)) this.loose(b); else {
        /* round to a side of you, or your back: never in at the front, where you look */
        swimAt(hv ? hv + 0.1 : F.come); wide = 0.35; const face = Math.atan2(p.fz * dx - p.fx * dz, -(p.fx * dx + p.fz * dz)) /* how far off your front it is, and on which hand */, front = !hv && Math.abs(face) < 1; if (front && flat < 3.2) { const s = face < 0 ? -1 : 1, a = Math.atan2(p.fz, p.fx) + s * 1.7; gx = cx + Math.cos(a) * 1.7; gz = cz + Math.sin(a) * 1.7; }
        if (d < (hv ? 1.35 : F.near) && !front && G.t > (this.told || 0) && this.arms.length < F.arms && !this.puller) { b.st = 'reach'; b.sT = 0; this.told = G.t + 0.7; say('undead_groan', f.pos, 0.85); if (!under) say('step_water', f.pos, 0.6); } }
    } else if (b.st === 'reach') {
      swimAt(hv ? hv : 0.9); if (d < 1.1) v = 0; wide = 1; if (!on) this.loose(b); else if (d > F.near + 1) { b.st = 'come'; b.sT = 0; } else if (b.sT >= F.tell) { b.st = 'grab'; b.sT = 0; b.low_ = false; }
    } else if (b.st === 'grab') {
      /* it closes, as fast as you go and faster: for the chest, or from there down under you for the legs (`low_`) */
      const low = b.low_, ty = low ? p.pos.y - 1.5 - b.y : dy, l = Math.hypot(dx, ty, dz) || 1, go = Math.min(1, dt * F.fling / l); grab = 0.5; wide = low ? 0 : 0.5; lift = low ? 1 : 0; tip = low ? 0 : 0.45;
      this.go(b, b.x + dx * (flat > 0.6 ? go : 0) + p.vel.x * dt, b.y + ty * go, b.z + dz * (flat > 0.6 ? go : 0) + p.vel.z * dt);
      if (W && W.bursting(p)) { this.loose(b); b.rest = 1.1; }
      else if (Math.hypot(cx - b.x, cz - b.z) < F.slack && Math.abs(low ? p.pos.y - 1.5 - b.y : cy - b.y - 1.15) < 0.7) {
        const facing = (p.fx * -dx + p.fz * -dz) / (flat || 1) > 0.15;
        if (!under && !low && p.block && facing) {
          /* a guard: it closes on the shield. One raised as it came throws it open */
          const clean = G.t - p.parryT <= PARRY_WINDOW + (p.parryBonus || 0); shoved(b, p, clean ? 3 : 2); _c.set((b.x + cx) / 2, b.y + 1.3, (b.z + cz) / 2); G.fx?.spark(_c, clean ? 'parry' : 'block', 12); say(clean ? 'parry' : p.ward ? 'ward' : 'block', f.pos); if (clean) { f.onStagger(); G.emit('parry', p, f); } else { if (p.ward && !p.basics) { p.mp = Math.max(0, p.mp - 9); p.mpT = G.t; } else p.spend(14); b.st = 'hurt'; b.sT = 0.7; G.emit('blocked', p, f, 6); }
        } else if (low && !skating(p) && Drag.take(b, this, p)) { b.st = 'clutch'; b.sT = 0; this.arms = []; }
        else if (!skating(p) /* (one falling on a skater closes on nothing: Session 4119) */ && this.arms.length < F.arms && !Drag.n) { b.st = 'hold'; b.sT = 0; b.side = Math.atan2(b.x - cx, b.z - cz); this.arms.push(b); this.D.grip(p, b); if (W) W.jolt(p); }
        else this.loose(b);
      }
      if (b.st === 'grab' && b.sT > F.grab) { this.loose(b); b.rest = Math.max(b.rest, 1.1); }
    } else if (b.st === 'hold') {
      /* its arms are round you. It stays on the side it came from, a little round from the next, and you are slower for each */
      grab = 1; tip = under ? 0.35 : 0.2; const A = this.arms, me = A.indexOf(b), n = A.length; for (const q of A) if (q !== b) { const e = angDelta(q.side, b.side); if (Math.abs(e) < 1.3) b.side += (e < 0 || (e === 0 && me % 2) ? -1 : 1) * dt * 1.6; }
      b.x = damp(b.x, cx + Math.sin(b.side) * 0.62, 14, dt); b.z = damp(b.z, cz + Math.cos(b.side) * 0.62, 14, dt); b.deep = clamp(b.base - (cy - 1.15), 0, F.deep + 2);
      const top = F.slow[Math.min(n, F.slow.length - 1)]; if (sp > top) { p.vel.x *= top / sp; p.vel.z *= top / sp; } if (under) p.vel.y = clamp(p.vel.y, -top * 0.7, top * 0.7);
      const kick = W && W.bursting(p) && b.sT > 0.25 && W.act.n !== this.kicked && me === n - 1; if (kick) this.kicked = W.act.n;
      if (!on || kick || Drag.n || (b.sT > F.keep && n === 1 && !this.doom)) { this.arms = A.filter((q) => q !== b); if (Drag.n) { this.loose(b, [0, 0]); } else { shoved(b, p, 2.4); this.loose(b); b.st = 'hurt'; b.sT = 0.7; } }
    } else if (b.st === 'hurt') {
      tip = -0.35; this.go(b, b.x + b.vx * dt, b.y + b.vy * dt, b.z + b.vz * dt); const k = Math.exp(-3.4 * dt); b.vx *= k; b.vy *= k; b.vz *= k; if (b.sT <= 0) { f.mode = 'move'; this.loose(b, [0.5, 1.4]); }
    } else if (b.st === 'away') {
      /* driven off: under, and back to where it waits */
      const u = b.sT / F.away; b.up = clamp(b.up + dt * (u > 0.3 ? -1.1 : 0.7), 0, 1); tip = 0.9; gx = b.home[0]; gz = b.home[1]; v = 3; b.vx *= Math.exp(-3 * dt); b.x += b.vx * dt; if (b.sT <= 0) this.loose(b);
    }
    if (v) { const ex = gx - b.x, ey = gy - b.y, ez = gz - b.z, e = Math.hypot(ex, ey, ez); if (e > 0.12) { const m = Math.min(e, v * dt) / e; this.go(b, b.x + ex * m, b.y + ey * m, b.z + ez * m); } } else if (!under && b.st !== 'hold' && b.st !== 'grab' && b.st !== 'rise' && b.st !== 'clutch' && b.st !== 'join') b.deep = damp(b.deep, 0, 1.5, dt);
    b.tip = damp(b.tip, tip, 5, dt); b.hush = damp(b.hush || 0, 0, 5, dt); b.grab = damp(b.grab, grab, 14, dt); b.wide = damp(b.wide || 0, wide, 7, dt); b.lift = damp(b.lift || 0, lift, 9, dt); if (flatly && !lean) lean = Math.atan2(Math.hypot(gx - b.x, gz - b.z), gy - b.y); b.flat = damp(b.flat || 0, flatly, 5, dt); b.lean = damp(b.lean || 0, lean, 6, dt); this.put(b); return true;
  }
  put(b) { const f = b.foe; b.y = b.base - b.deep; if (f) { f.pos.set(b.x, b.y, b.z); f.yaw = b.yaw; f.vel.set(0, 0, 0); f.waterY = 0; } }
}
