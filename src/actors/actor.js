/* global THREE */
// Anything with a body that can strike and be struck: where it stands, how it moves over the land, the move it is in.
import { G, say } from '../game/ctx.js';
import { Zones, CELL, insidePrism } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { clamp, damp } from '../core/util.js';

const V3 = THREE.Vector3;
const _p = new V3();
export const yawTo = (ax, az, bx, bz) => Math.atan2(-(bx - ax), -(bz - az));
/* How long a blow turned by a perfect parry leaves its owner open to the answer (Michael's B of 10 Dec 2026, "The
   riposte at once"; the length is the old rule's, which his answer on the deflect quoted). Until then the answer
   waited for the footing to break, which took a second parry */
export const OPEN = 0.8;

/* The land's rule for a body (Zones, `land`). WALK: the steepest rise walked up, a metre in a metre. A face steeper than
   that, about the feet (`pace`) and over a longer `reach`, is slid down: `SLIDE.acc` m/s² to `SLIDE.max` m/s, on top of whatever the legs do. A first
   guess, both. Only where the land is one unbroken surface (the vale): in the crypt a wall is a step in the ground. */
export const WALK = 1.35, SLIDE = { acc: 14, max: 7, pace: 0.5, reach: 1.25 };
export function landAt(z, x, zz, feet) {
  let g = z.ground(x, zz);
  if (g <= feet + 0.6) return g;
  for (const p of z.pits) { if (p.top !== undefined && feet >= p.top) continue; const dx = x - p.x, dz = zz - p.z; if (Math.abs(dx) > p.r || Math.abs(dz) > p.r) continue; if (Math.abs(dx * p.c - dz * p.s) <= p.hx && Math.abs(dx * p.s + dz * p.c) <= p.hz) g = p.y; }
  return g;
}
/* whether one with its feet there is in a pocket under the land (a pit with a `top`: the cave behind the Deepwood's
   fall, world/fallscave.js; Session 3387). The land over a pocket is thirty metres of rock, and its slope is no wall to
   one inside: such a body is held by the pocket's own walls, and may leave only onto land that lies about its feet */
function under(z, x, zz, feet) {
  for (const p of z.pits) { if (p.top === undefined || feet >= p.top) continue; const dx = x - p.x, dz = zz - p.z; if (Math.abs(dx) > p.r || Math.abs(dz) > p.r) continue; if (Math.abs(dx * p.c - dz * p.s) <= p.hx && Math.abs(dx * p.s + dz * p.c) <= p.hz) return true; }
  return false;
}
/* What is over a head (Session 3357): the underside of the lowest solid thing whose underside lies from `lo` to `hi` over
   the point, or Infinity. A floor counts (a stair, a ledge, a storey: its underside is taken `HEAD.slab` under its top,
   since a floor has no thickness of its own), and a thing that stands off the ground (a ledge's stone, a ceiling, a
   lintel), and a room's roof. Only the body's middle is asked: beside a ledge's edge nothing is overhead, and the ledge
   holds the shoulder off as it did (collide.js, `resolve`), which is what a pull onto it begins from. Until this a body
   going up went through all of these and came down standing on the highest: a great jump from beside the tall ruin's
   wall rose through its stair and landed 70 m up (Session 3354). `HEAD.thud`: the speed over which a head is heard to
   meet it; a first guess. */
export const HEAD = { slab: 0.15, thud: 2.5 };
export function ceilAt(z, x, zz, lo, hi) {
  let c = Infinity;
  if (z.roof) { const y = z.roof(x, zz); if (y >= lo) c = y; }
  for (let k = 0; k < 2; k++) for (const f of z.floorsBy(x, zz, k)) {
    const dx = x - f.x, dz = zz - f.z; if (Math.abs(dx) > f.r || Math.abs(dz) > f.r) continue;
    const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (Math.abs(lx) > f.hx || Math.abs(lz) > f.hz || f.gone || (f.in && !f.in(lx, lz)) /* a floor with an outline of its own is a ceiling inside it alone: the Coast's paving is one such, and was over every quay, court and roof lower than the streets (his note, 27 Dec 2026; Session 3795) */) continue;
    const y = (typeof f.y === 'function' ? f.y(lx, lz) : f.y) - HEAD.slab; if (y >= lo && y < c) c = y;
  }
  const a = z.grid.get(Math.floor(x / CELL) + ',' + Math.floor(zz / CELL));
  if (a) for (const it of a) {
    if (it.dead || it.cam || it.y0 < lo || it.y0 >= c) continue;
    const dx = x - it.x, dz = zz - it.z;
    if (it.t === 2) { if (insidePrism(it, x, zz)) c = it.y0; }
    else if (it.t === 0) { if (dx * dx + dz * dz < it.r * it.r) c = it.y0; }
    else if (Math.abs(dx * it.c - dz * it.s) < it.hx && Math.abs(dx * it.s + dz * it.c) < it.hz) c = it.y0;
  }
  if (z.rock) c = Math.min(c, z.rock.ceil(x, zz, lo, hi));   /* (world/searock.js; Session 3614) */
  if (z.decks) for (const d of z.decks) c = Math.min(c, d.ceil(x, zz, lo, hi));   /* (world/deck.js; Session 3698) */
  return c <= hi ? c : Infinity;
}
/* What a landing costs, one rule for you and for what fights you (his A on #3163, 26 Dec 2026: "Yes, the same as for you";
   Session 3693): nothing up to `free` metres a second, which is a drop of six metres, and `hurt` of health for each one
   over it. Twenty metres cost 86. No armour lessens it, and nor does the challenge: it is not a blow */
export const LANDING = { free: 17, hurt: 6 };
/* how fast a body rises and sinks underfoot aboard a ship, metres a second: over the edge of a step it was half a metre higher in one frame (Session 3938) */
const STAIRS = 6;
const STRIDE = 0.33;   /* the longest part of a step, in metres: under the radius of the smallest who runs so (`physics`) */
const KNEE = 0.2;   /* a part of a step in which a stair can rise near to what is stepped over (0.35, `Zone.resolve`) */
export const landing = (sp) => Math.max(0, sp - LANDING.free) * LANDING.hurt;
const FALL = { x: 0, z: 0 };
export function steepAt(z, x, zz, feet) {
  const h = SLIDE.pace, c = z.ground(x, zz);
  if (feet !== undefined && Math.abs(feet - c) > 0.3) return null; /* on a floor, a stair or a pit's bottom: not on the land */
  const gx = (z.ground(x + h, zz) - z.ground(x - h, zz)) / (2 * h), gz = (z.ground(x, zz + h) - z.ground(x, zz - h)) / (2 * h), m = Math.hypot(gx, gz);
  if (m <= WALK) return null;
  /* and over a longer reach too: a bank a jump clears is no face, and nor is the lip of a ledge with a wall over it */
  const w = SLIDE.reach; if (Math.hypot(z.ground(x + w, zz) - z.ground(x - w, zz), z.ground(x, zz + w) - z.ground(x, zz - w)) / (2 * w) <= WALK) return null;
  FALL.x = -gx / m; FALL.z = -gz / m; return FALL;
}

export class Actor {
  constructor(o) {
    this.id = o.id; this.kind = o.kind || 'human'; this.team = o.team || 'folk'; this.name = o.name || ''; this.zone = o.zone || 'vale';
    this.pos = new V3(o.x, 0, o.z); this.pos.y = o.y !== undefined ? o.y : Zones[this.zone].groundAt(o.x, o.z, 1e9);
    this.vel = new V3(); this.yaw = o.yaw || 0; this.radius = o.radius || 0.36; this.height = o.height || 1.8; this.mass = o.mass || 1;
    this.hpMax = this.hp = o.hp || 50; this.postMax = o.posture || 40; this.post = 0; this.postT = -9;
    this.power = o.power || 10; this.armor = o.armor || 0; this.poise = o.poise || 0;
    this.mode = 'move'; this.u = 0; this.mt = 0; this.grounded = true; this.airT = 0; this.dead = false; this.iframe = false; this.block = false; this.parryT = -9; this.openT = -9; this.reelT = -9;
    this.armed = false; this.act = null; this.swingN = 0; this.flash = 0; this.wet = 0; this.waterY = 0; this.fallDir = 1; this.steep = false; this.scale = o.scale || 1; this.sink = 0; this.lift = 0;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 };
  }
  get fx() { return -Math.sin(this.yaw); }
  get fz() { return -Math.cos(this.yaw); }
  /* `aimAt`: the part of a thing many bodies wide that is being turned at (actors/colossus.js; Session 3593) */
  dist(o) { const q = o.aimAt || o.pos; return Math.hypot(q.x - this.pos.x, q.z - this.pos.z); }
  yawTo(o) { const q = o.aimAt || o.pos; return yawTo(this.pos.x, this.pos.z, q.x, q.z); }
  centre(out) { return out.set(this.pos.x, this.pos.y + this.height * 0.6, this.pos.z); }

  /* one step of the game. A long one is taken in parts, none longer than STRIDE: a body is put out of a wall by its nearest side, and the wind's run at thirty frames a second went
     so far in one step that the nearest side of a wall 0.4 m thick was the far one (Session 4060). Sixty frames a second at that pace is one part, as it was */
  physics(dt) {
    const b = this.blow, x = (this.vel.x + (b ? b.x : 0)) * dt, z = (this.vel.z + (b ? b.z : 0)) * dt, q = x * x + z * z; if (!(q > STRIDE * STRIDE)) return this.stepOn(dt);
    const n = Math.min(12, Math.ceil(Math.sqrt(q) / STRIDE)); for (let i = 0; i < n; i++) this.stepOn(dt / n);
  }
  stepOn(dt) {
    const z = Zones[this.zone], p = this.pos, ox = p.x, oz = p.z;
    /* a face too steep to walk up is not stood on either: a body on one slides down it, and has no footing to jump from
       (actors/player.js), so a cliff is a wall however often it is jumped at (Session 3312) */
    const fall = this.steep && this.grounded ? this.downhill : null; /* found as the last step ended, so the frame a body lands on a face it already has no footing */
    this.slip = fall ? Math.min(SLIDE.max, (this.slip || 0) + SLIDE.acc * dt) : 0;
    /* `blow`: a wind that carries the body, metres a second (the edge of a region; game/play.js, Session 3335) */
    const bl = this.blow, mx = this.vel.x * dt + (fall ? fall.x * this.slip * dt : 0) + (bl ? bl.x * dt : 0), mz = this.vel.z * dt + (fall ? fall.z * this.slip * dt : 0) + (bl ? bl.z * dt : 0), d = Math.hypot(mx, mz);
    if (d > 1e-6) {
      p.x += mx; p.z += mz;
      // the land may be too steep to climb: slide along it
      if (this.grounded && z.land && z.pits.length && (under(z, ox, oz, p.y) || under(z, p.x, p.z, p.y))) {
        const ok = (x, zz) => under(z, x, zz, p.y) || z.ground(x, zz) <= p.y + 0.6;
        if (!ok(p.x, p.z)) { if (ok(p.x, oz)) p.z = oz; else if (ok(ox, p.z)) p.x = ox; else { p.x = ox; p.z = oz; } }
      } else if (this.grounded && z.land) {
        /* one who stands on a floor well over the land (a ledge on a cliff's face, a bridge's deck: Session 3393) is not
           held by how the land lies far under the feet, only by land that stands over the knees, as in the air */
        const lim = WALK * d + 0.01, gl = z.ground(ox, oz), g0 = p.y - gl > 0.6 ? p.y + 0.6 - lim : gl;
        if (z.ground(p.x, p.z) > p.y && z.ground(p.x, p.z) - g0 > lim) { /* (and never by land that is still under the feet: a floor laid over ground that climbs to meet it; Session 4018) */
          if (z.ground(p.x, oz) - g0 <= lim) p.z = oz; else if (z.ground(ox, p.z) - g0 <= lim) p.x = ox; else { p.x = ox; p.z = oz; }
        }
      }
      // and in the air a rise taller than a step is a wall: a body cannot fly into a cliff and be stood on top of it
      if (!this.grounded && z.land) {
        const lim = p.y + 0.6; /* the land as it lies about the feet: in a pit (a cellar) that is the pit's floor, not the grass drawn overhead */
        if (landAt(z, p.x, p.z, p.y) > lim) { if (landAt(z, p.x, oz, p.y) <= lim) p.z = oz; else if (landAt(z, ox, p.z, p.y) <= lim) p.x = ox; else { p.x = ox; p.z = oz; } }
      }
    }
    /* what stands on the land (a cask, a boulder) never shoves a body into the rock: one who has come down inside it, off a
       jump, is let walk out of it instead (the cellar's casks stand against its walls) */
    const bx = p.x, bz = p.z;
    if (z.rime && this.team === 'foe') z.rime.hold(this, ox, oz, dt);   /* the ice at The Spring's edge: a wall to an enemy and to nobody else (game/rimewall.js; Session 4065) */
    /* what is solid under a stair is a wall to feet left at the step's beginning, and none to feet that have gone up with it (`walkAt`; Session 4060); asked first only of a part so long that it can matter, so never at a sprint at sixty frames */
    let g = this.grounded && d > KNEE ? z.walkAt(ox, oz, p.x, p.z, p.y) : null; z.resolve(p, this.radius, g !== null && z.gone && g > p.y ? g : p.y, this.height);
    if (z.land && (p.x !== bx || p.z !== bz) && landAt(z, p.x, p.z, p.y) > p.y + 0.6) { if (landAt(z, bx, bz, p.y) > p.y + 0.6) { p.x = ox; p.z = oz; } else { p.x = bx; p.z = bz; } }
    const E = z.wide || 1016; p.x = clamp(p.x, -E, E); p.z = clamp(p.z, -E, E);   /* `wide`: the sea open past the region's square, on the ship's test links alone (game/sail.js; Session 3698) */
    /* in a place cut out of rock (the crypt) a body shoved into a wall, by another body or a blow, is put back where it
       last stood clear: its ground there would be the rock's top, forty metres up */
    if (z.solid !== undefined) { if (z.ground(p.x, p.z) >= z.solid) { if (this.clearAt && this.clearAt.zone === z) { p.x = this.clearAt.x; p.z = this.clearAt.z; } } else { const c = this.clearAt || (this.clearAt = {}); c.x = p.x; c.z = p.z; c.zone = z; } }
    /* deep water bears a body up at the chest: nobody sinks, and nobody falls through it. The water's top is the sea's,
       y 0, or a river's or a pool's that lies at a height (`waterAt`, world/land.js; Session 3355: his note of 21 Dec
       on the pool under the scarp falls, "should be able to swim in the pool"); `waterY` is that level where the body is */
    let w = z.open ? waterAt(p.x, p.z, p.y) : z.water ? z.water(p.x, p.z, this, dt) : 0; if (z.decks && z.dry(p.x, p.y, p.z)) w = Math.min(w, p.y - 3); /* below in a ship (Session 3861) */ this.waterY = w;   /* a room with water of its own says where its top is (`water`; the lesser gate's quench, Session 3444) */
    if (g === null || p.x !== bx || p.z !== bz) g = this.grounded ? z.walkAt(ox, oz, p.x, p.z, p.y) : z.walkAt(ox, oz, p.x, p.z, p.y, Math.max(0, (24 * dt - this.vel.y) * dt), (this.vel.y - 24 * dt) * dt, true); const held = !this.grounded && z.held; if ((z.open || z.water) && g < w - 1.25) g = w - 1.25;
    if (this.grounded && this.deck && this.deckK === 1 && !this.glue && this.deck.soft) { g = this.deck.soft(this, g); if (g > p.y - 0.6) g = clamp(g, p.y - STAIRS * dt, p.y + STAIRS * dt); }   /* over a bench, not up against it (world/deck.js; Session 3938) */
    if (this.grounded) {
      if (g < p.y - 0.6) { this.grounded = false; this.airT = 0; } else { p.y = this.glue ? g : damp(p.y, g, 40, dt);   /* `glue`: on the open sea's ice, exactly at the water's top (game/schools.js; Session 3825) */
        if (Math.abs(p.y - g) < 0.002 || p.y < g) p.y = g; }
      this.vel.y = 0;
    }
    if (!this.grounded) {
      this.airT += dt; this.vel.y -= 24 * dt;
      if (this.vel.y < -6 && z.leafy && z.leaves(p.x, p.y, p.z)) this.vel.y = Math.min(-6, this.vel.y + 160 * dt);   /* leaves break a fall, and hold nobody (Session 4085) */
      // a glider's fall is braked to its sink, and held there (actors/player.js); in rising air (`lift`, game/lifts.js)
      // it is carried up at the air's own pace less that sink
      if (this.sink > 0 && this.vel.y < this.lift - this.sink) this.vel.y = Math.min(this.lift - this.sink, this.vel.y + 60 * dt);
      /* going up, a body is stopped under what is solid over its head, and falls from there (`ceilAt`). What its head
         is already in or over is not asked: it is risen through as it always was */
      if (this.vel.y > 0) { const top = p.y + this.height, c = ceilAt(z, p.x, p.z, top - 0.05, top + this.vel.y * dt); if (c < Infinity) { const sp = this.vel.y; p.y = Math.max(p.y, c - this.height); this.vel.y = 0; this.onBump(sp); } }
      p.y += this.vel.y * dt; if (held && p.y < g && this.vel.y > 0) p.y = g;   /* going up slower than the stair under it: borne up by it, not left inside it (Session 4060) */
      if (p.y <= g && this.vel.y <= 0) { const sp = -this.vel.y; p.y = g; this.grounded = true; this.vel.y = 0; this.onLand(sp); }
    }
    this.wet = (z.open || z.water) && p.y < w ? w - p.y : 0;
    if (this.wet > 1.25) { p.y = w - 1.25; this.wet = 1.25; }
    const f = this.grounded && z.land && z.solid === undefined && p.y > w + 0.05 && g - z.ground(p.x, p.z) < 0.02 /* (on the land itself: one whose footing is a floor, paving a hand over a bank it may be, is on no slope; Session 4029) */ ? steepAt(z, p.x, p.z, p.y) : null;
    this.steep = !!f; if (f) { const dn = this.downhill || (this.downhill = { x: 0, z: 0 }); dn.x = f.x; dn.z = f.z; }
  }
  onLand() {}
  onBump() {}

  startMove(def, o) {
    this.act = { def, t: 0, hit: new Set(), n: ++this.swingN, keys: def.keys, two: def.two, left: def.left, swing: false, charge: 1, held: 0, lungeK: 1, pb: new V3(), pt: new V3(), has: false, rate: 1, sfx: false };
    if (o) Object.assign(this.act, o);
    return this.act;
  }
  // advance the move in hand: its lunge, its sound. False once it has ended.
  runMove(dt) {
    const a = this.act, d = a.def;
    a.t += dt * a.rate;
    a.swing = !d.noHit && a.t > d.hit[0] - 0.05 && a.t < d.hit[1] + 0.06;
    let sp = 0;
    if (d.lunge && a.t >= d.lunge[0] && a.t < d.lunge[1]) sp = d.lunge[2] * a.lungeK * (this.reachK || this.scale) / (d.lunge[1] - d.lunge[0]);
    this.vel.x = damp(this.vel.x, this.fx * sp, 28, dt); this.vel.z = damp(this.vel.z, this.fz * sp, 28, dt);
    if (!d.noHit && !a.sfx && a.t >= d.hit[0] - 0.04) { a.sfx = true; say(d.sfx, this.pos); if (d.spin && G.thump) say('axe_round', this.pos); }
    if (d.thump && !a.thumped && a.t >= d.thump.t && this.grounded) { a.thumped = true; if (G.thump) G.thump(this, a, d.thump); }   /* a maul's head is down (game/thump.js; Session 4078) */
    if (a.t >= d.dur) { this.act = null; return false; }
    return true;
  }
  hitting() { const a = this.act; return a && !a.def.noHit && a.t >= a.def.hit[0] && a.t <= a.def.hit[1]; }

  // what a blow does to this body; the resolver in combat.js calls these
  onHurt(from, def, kx, kz) {
    if (this.anim && this.anim.flinch) this.anim.flinch(kx, kz, def.big ? 1.7 : 1);
    this.flash = 1;
    if (this.act && this.act.def.armor && !def.crit) return;
    if (this.poise > 0 && !def.big && !def.crit) return;
    this.act = null; this.block = false; this.mode = 'hurt'; this.mt = def.big ? 0.55 : 0.32;
    const k = (def.shove || (def.big ? 5.5 : 3)) / this.mass; /* `shove`: a push that says how fast it sends you (actors/cornered.js; Session 3666) */ this.vel.x = kx * k; this.vel.z = kz * k;
  }
  onStagger(dur = 2) { this.act = null; this.block = false; this.mode = 'stagger'; this.mt = dur; this.post = 0; this.flash = 1; say('stagger', this.pos); G.emit('stagger', this); }
  onParried(by) {
    this.act = null; this.post += this.postMax * 0.6; this.postT = G.t; this.openT = G.t + OPEN; this.riposted = false;
    /* and it is seen to be open: knocked back from the one who turned it, and (a body with hands, actors/anim.js) its
       weapon thrown wide for as long as the answer may be taken. `reelT` is the look of it only; `openT` is the rule */
    this.reelT = G.t + OPEN; if (by && this.anim && this.anim.flinch) { const dx = this.pos.x - by.pos.x, dz = this.pos.z - by.pos.z, l = Math.hypot(dx, dz) || 1; this.anim.flinch(dx / l, dz / l, 0.9); }
    if (this.post >= this.postMax) this.onStagger(2.4);
    else { this.mode = 'hurt'; this.mt = 0.95; if (this.anim && this.anim.flinch) this.anim.flinch(-this.fx, -this.fz, 2); this.vel.x = -this.fx * 3 / this.mass; this.vel.z = -this.fz * 3 / this.mass; }
  }
  onDie(from, kx, kz) {
    this.dead = true; this.mode = 'dead'; this.u = 0; this.act = null; this.block = false; this.iframe = false; this.hp = 0;
    this.fallDir = this.fx * kx + this.fz * kz < 0 ? 1 : -1;
    this.vel.x = kx * 2.5; this.vel.z = kz * 2.5;
    G.emit('death', this, from);
  }
  tickBody(dt) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7);
    if (this.rig && this.rig.mesh.material.userData.flash) this.rig.mesh.material.userData.flash.value = this.flash * 0.75;
    if (this.post > 0 && G.t - this.postT > 3 && this.mode !== 'stagger') this.post = Math.max(0, this.post - 14 * dt);
  }
  headPos(out) { if (this.anim && this.anim.head) return this.anim.head(out); return out.set(this.pos.x, this.pos.y + this.height * 0.92, this.pos.z); }
  dispose() { if (this.rig) { this.rig.root.parent?.remove(this.rig.root); this.rig.mesh.geometry.dispose(); this.rig.mesh.material.dispose(); this.rig.mesh.skeleton?.dispose(); /* (its bones are a texture of their own: one was left behind by every change of clothes; Session 3638) */ } }
}
export { _p };
