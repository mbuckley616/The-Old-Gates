/* global THREE */
/* Ironhaven's townsfolk as they go about (Session 3566). One controller among `G.actors` steps them all.
   Where each is comes off the hour (`Citizen.at`: the leg of the day they are on, and how many metres along it), as it does for
   Hearthwick's seven, so nothing of them is saved. Two things are laid over that and die away: `late`, the metres they are behind
   for having waited, and `ox, oz`, how far they have stepped aside. Neither lasts, so the day is the same whoever watches.
   Three ways to be seen, by the distance from the eye: a body within `NEAR`, the far figure to `FAR` (`FarFolk`,
   ironhaven-folk-body.js, one instanced mesh for all), and beyond that nothing. A body is made the first time one is wanted, one a
   frame, and the far figure stands for them until it is ready. Indoors is the only place anyone is put away: a door is a dark opening
   that they walk into, and they are gone behind it */
import { G } from '../game/ctx.js';
import { heldItem } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { heightAt } from './land.js';
import { angDelta, clamp, damp, dampAngle, rng, sat, smooth, TAU } from '../core/util.js';
import { WAYS, PLACES, PEOPLE, DECKS } from './ironhaven-folk-plan.js';
import { net, route, along, ease } from './ironhaven-folk-ways.js';
import { dressed, FarFolk, inks, lookOf, thing } from './ironhaven-folk-body.js';

export const CROWD = { near: 44, keep: 50, make: 80, far: 300, most: [12, 20, 30], pace: 1.25, slow: 0.85, r: 0.27, start: 7, land: 6 };
const HOUR = 100;   /* seconds to an hour of the game's day (render/sky.js) */
const _v = new THREE.Vector3(), _o = {}, _q = { x: 0, z: 0 };
const faceTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* ---------------- what the hands do ----------------
   In the body's own frame (actors/anim.js): `P.rh`, `P.lh` where a hand is, `P.rw`, `P.lw` how much it is asked for */
const POSE = {
  talk(P, t, c) { const on = Math.sin(G.t * 0.4 + c.pair) * c.turn > -0.25; if (!on) { if (c.i % 3) POSE.arms(P, t); else P.head = -0.06; return; } const k = Math.sin(t * 2.1) * 0.5 + 0.5, k2 = Math.sin(t * 1.3 + 1) * 0.5 + 0.5; P.rw = 0.8; P.rh.set(0.3 - k2 * 0.06, 1.02 + k * 0.14, -0.3 - k * 0.05); P.rd.set(0, 0.3, -1); P.twist = Math.sin(t * 0.7) * 0.06; },
  arms(P) { P.rw = 1; P.lw = 1; P.rh.set(-0.1, 1.2, -0.2); P.lh.set(0.1, 1.17, -0.21); P.rd.set(-1, 0.1, 0); },
  look(P, t) { const k = smooth(0.35, 0.9, Math.sin(t * 0.45)); P.rw = k; P.rh.set(0.2, 1.02, -0.2 - 0.26 * k); P.rd.set(0, -0.1, -1); P.lean = 0.06 + 0.12 * k; P.head = -0.22; },
  hang(P, t) { const k = 0.5 - 0.5 * Math.cos(t * 0.7); P.rw = P.lw = 1; const y = 1.0 + 0.62 * k; P.rh.set(0.26, y, -0.34); P.lh.set(-0.26, y, -0.34); P.rd.set(0, 0.3, -1); P.lean = 0.22 * (1 - k); P.head = -0.25 + 0.4 * k; },
  /* a box taken up off the ground, turned with, and set down */
  lift(P, t, c) {
    const u = (t * 0.16) % 1, down = 1 - smooth(0.08, 0.26, u) + smooth(0.72, 0.9, u), tw = (smooth(0.3, 0.45, u) - smooth(0.93, 1, u)) * 0.5; P.rw = P.lw = 1; const y = 1.02 - 0.62 * down, z = -0.36 - 0.1 * down;
    P.rh.set(0.25, y, z); P.lh.set(-0.25, y, z); P.rd.set(0, 0, -1); P.crouch = 0.75 * down; P.lean = 0.12 + 0.42 * down; P.twist = tw; P.head = -0.3 * down;
    if (c.box) { const a = tw * 0.8; c.box.position.set(-Math.sin(a) * 0.42, y - 0.02, -Math.cos(a) * 0.46 - 0.06 * down); c.box.rotation.y = a; }
  },
  start(P) { P.rw = P.lw = 1; P.rh.set(0.2, 1.3, -0.34); P.lh.set(-0.2, 1.26, -0.32); P.rd.set(0, 1, -0.2); P.lean = -0.12; P.crouch = 0.12; },
};
/* and what they carry, laid over it: the hand that holds, and where the thing hangs */
const CARRY = {
  basket: { at: [0.33, 0.67, -0.13], set: [0.5, 0, -0.12], hand(P) { P.rw = 1; P.rh.set(0.16, 1.08, -0.29); P.rd.set(-0.6, 0.1, -0.8); } },
  sack: { at: [0.17, 1.27, 0.25], rot: [0.12, 0, 0.12], set: [0.55, 0.29, -0.1], hand(P) { P.rw = 1; P.rh.set(0.19, 1.46, -0.12); P.rd.set(0, 0.5, 0.85); P.lean += 0.12; } },
  yoke: { at: [0, 1.5, 0.075], hand(P) { P.rw = P.lw = 1; P.rh.set(0.5, 1.13, -0.04); P.lh.set(-0.5, 1.13, -0.04); P.rd.set(0, 1, -0.2); P.lean += 0.06; } },
  book: { at: [-0.2, 1.1, -0.12], rot: [0.25, 0.5, 0], hand(P) { P.lw = 1; P.lh.set(-0.17, 1.03, -0.21); } },
  stick: { at: [0.31, 0, -0.26], hand(P) { P.rw = 1; P.rh.set(0.31, 0.9, -0.24); P.rd.set(0, 0, -1); P.lean += 0.07; } },
  lantern: { at: [-0.31, 1.0, -0.3], hand(P) { P.lw = 1; P.lh.set(-0.31, 1.03, -0.27); } },
};
const BUSY = new Set(['scrub', 'hoe', 'hammer', 'hang', 'lift', 'sit', 'pray']);

class Citizen {
  constructor(i, [home, look, day, more = {}]) {
    this.i = i; this.id = 'iron:' + i; this.home = home; this.name = look; this.o = more; this.day = day; this.R = rng('iron:walk:' + i);
    this.look = lookOf(this.id, look); this.ink = inks(this.look); this.pace = (more.old ? CROWD.slow : CROWD.pace * (0.94 + this.R() * 0.12)) * (more.child ? 0.98 : 1); this.side = 0.35 + this.R() * 0.5;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.late = 0; this.ox = 0; this.oz = 0; this.gone = 0; this.phase = this.R() * TAU; this.stride = 0; this.fresh = true; this.near = false; this.there = false; this.hide = true; this.scared = 0; this.calm = 0; this.nod = 0; this.pair = 0; this.turn = i % 2 ? 1 : -1; this.vx = 0; this.vz = 0;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null, fall: 0 };
  }
}

export class Townsfolk {
  constructor(B, zone) {
    this.zone = zone; this.id = 'iron:folk'; this.team = 'folk'; this.act = null; this.dead = true;   /* one of `G.actors`, and nothing to fight, to lock on to or to push */
    this.pos = new THREE.Vector3(0, -999, 0); this.on = true; this.hour = -1; this.t = 0; this.frame = 0; this.shown = 0; this.bodies = 0;
    this.doors = this.findDoors({ l: B.lowtown.district, k: B.kingsway.district, h: B.hammers.district, g: B.garrison.districts[0], c: B.garrison.districts[1] });
    this.people = PEOPLE.map((row, i) => new Citizen(i, row)); for (const c of this.people) if (c.o.with) c.lead = this.people.find((q) => q !== c && q.home === c.o.with);
    this.at = {}; const outer = {};
    for (const c of this.people) { const d = this.doors[c.home]; if (!d) throw new Error('no house ' + c.home); this.at['home:' + c.home] = d; }
    for (const c of this.people) for (const [, to] of c.day) if (to !== 'home') { if (!PLACES[to]) throw new Error('no place ' + to); this.at[to] = { id: to, ...PLACES[to] }; }
    for (const id in this.at) { const a = this.at[id], v = a.via; a.id = id; if (a.to) a.yaw = faceTo(a.x, a.z, a.to[0], a.to[1]); outer[id] = v && v.length ? v[v.length - 1] : [a.x, a.z]; }
    this.net = net(WAYS, outer);
    for (const c of this.people) { const D = c.day; c.legs = D.map((d, k) => ({ due: d[0], at: d[0], from: this.key(c, D[(k + D.length - 1) % D.length][1]), to: this.key(c, d[1]), does: d[2] || null, r: null })); }
    this.times();
    this.root = new THREE.Group(); this.root.name = 'ironhaven:folk'; G.scene.add(this.root); this.far = new FarFolk(this.people.length + 4); this.root.add(this.far.mesh);
    this.ajar = Array.from({ length: 6 }, () => this.makeAjar()); this.lamp = null;
  }
  /* a day's hours are when they are looked for at each place, so they leave as long before it as the walk takes; and nobody leaves
     a place before they have been at it a while */
  times() {
    for (const c of this.people) { const L = c.legs; let was = -9; for (const g of L) { const t = this.way(c, g).total / c.pace / HOUR; g.at = Math.max(g.due - t, was); was = g.at + t + 0.35; } if (L.length) c.over = was - 0.35 - 24 - L[0].at; }
  }
  key(c, to) { return to === 'home' ? 'home:' + c.home : to; }
  way(c, g) { return g.r || (g.r = route(this.net, this.at[g.from], this.at[g.to], c.side)); }

  /* every house's door as a place to go in at: the middle of its doorway, the step before it, and what its leaf is painted */
  findDoors(D) {
    const out = {};
    for (const k in D) { if (!D[k] || !D[k].houses) continue; D[k].houses.forEach((h, i) => {
      if (!h.stoop) return; const f = (lx, lz) => [h.x + lx * h.cs + lz * h.sn, h.z - lx * h.sn + lz * h.cs], s = h.stoop, a = f(s.x, h.zf - 0.95), b = f(s.x, h.zf), c = f(s.x, s.z1 + 0.55), m = f(s.x, h.zf - 0.17);
      out[k + i] = { x: a[0], z: a[1], y: h.F, hide: true, via: [b, c], yaw: h.yaw, leaf: { x: m[0], z: m[1], y: h.F, yaw: h.yaw, w: h.dw, h: h.dh - (h.pale ? 0.5 : 0), paint: h.cPaint } };
    }); }
    return out;
  }
  makeAjar() {
    const g = new THREE.Group(), dark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x040302, fog: false })), leaf = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x4a3a2a, side: THREE.DoubleSide }));
    leaf.position.z = 0.012; g.add(dark, leaf); g.visible = false; this.root.add(g); return { g, dark, leaf, d: null, k: 0, want: 0 };
  }
  /* a door that somebody near is going in or out of, standing open. The leaf is seen turning away from the street */
  openDoor(d, k) { let a = this.ajar.find((q) => q.d === d) || this.ajar.find((q) => !q.d); if (!a) return; if (a.d !== d) { a.d = d; a.k = 0; a.g.position.set(d.x, d.y, d.z); a.g.rotation.y = d.yaw; a.dark.scale.set(d.w, d.h, 1); a.leaf.position.x = -d.w / 2; if (d.paint) a.leaf.material.color.setRGB(d.paint[0], d.paint[1], d.paint[2]); } a.want = Math.max(a.want, k); }

  /* where the hour puts one: out into `_o` */
  place(c, hour) {
    const L = c.legs; if (!L.length) return null; let k = L.length - 1; for (let j = 0; j < L.length; j++) if (L[j].at <= hour) k = j;
    const g = L[k], r = this.way(c, g), A = this.at[g.from], B = this.at[g.to], m = ((hour - g.at + 24) % 24) * HOUR * c.pace - c.late, q = _o;
    q.leg = g; q.r = r; q.m = Math.max(0, m); q.A = A; q.B = B; q.there = m >= r.total; along(r, m, q); q.hide = (B.hide && m > r.total - 0.12) || (A.hide && m < 0.12) || r.lost; q.left = r.total - m; return q;
  }

  update(dt) {
    const on = this.on && G.zone === 'ironhaven' && G.region === 'ironhaven'; this.root.visible = on;
    if (!on) { if (this.lamp) this.lamp.y = -999; for (const c of this.people) this.stow(c); this.hour = -1; return; }
    const hour = G.sky.hour, dh = this.hour < 0 ? 9 : Math.abs(((hour - this.hour + 36) % 24) - 12), jump = dh > 0.05; this.hour = hour; this.frame++; this.t += dt;
    const p = G.player, eye = G.cam && G.cam.cut ? G.cam.cut.pos : p.pos, P = this.people, zone = this.zone, night = G.sky.night || 0; this.lit = 0;
    this.watch(dt, p);
    this.others = G.actors.filter((a) => a !== this && a !== p && !a.dead && a.pos && a.zone === 'ironhaven' && a.rig && a.rig.root && a.rig.root.visible && Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) < 60);
    /* where each is */
    for (const c of P) {
      const w = c.lead, q = this.place(w || c, hour); if (!q || (w && w.hide)) { c.hide = true; c.near = false; continue; }
      if (jump) { c.late = 0; c.ox = c.oz = 0; c.fresh = true; }
      const bx = c.gx, bz = c.gz; let x = q.x, z = q.z;
      /* one who goes with another: a stride behind and at their side, beside them where they stand, and drawn in to them at a door */
      if (w) { const s = 0.62 * Math.min(sat((q.left - 0.6) / 2.5), sat((q.m - 0.6) / 2.5)); let ex, ez; if (q.there && !q.B.hide) { const y = q.B.yaw || 0; ex = -Math.cos(y) * 0.72; ez = Math.sin(y) * 0.72; } else { ex = q.dz * s - q.dx * 0.3; ez = -q.dx * s - q.dz * 0.3; } const k = c.fresh ? 1 : 1 - Math.exp(-3 * dt); c.ex = (c.ex || 0) + (ex - (c.ex || 0)) * k; c.ez = (c.ez || 0) + (ez - (c.ez || 0)) * k; x += c.ex; z += c.ez; }
      c.gx = x; c.gz = z; c.hide = q.hide; c.there = q.there; c.does = q.there ? q.leg.does : null; c.spot = q.there ? q.B : null; c.dx = q.dx; c.dz = q.dz; c.left = q.left; c.m = q.m; c.leg = q.leg;
      if (c.fresh || c.hide) { c.vx = c.vz = 0; } else if (dt > 0) { c.vx = (x - bx) / dt; c.vz = (z - bz) / dt; }
      const v = Math.hypot(c.vx, c.vz); c.v = v; c.phase = (c.phase + v * dt * TAU / 1.5) % TAU; c.stride = damp(c.stride, v > 0.2 ? 1 : 0, 8, dt);
      c.d = Math.hypot(x - eye.x, z - eye.z);
      /* a door near the eye opens for them */
      if (c.d < 70 && !w) { const a = q.A.leaf && q.m < 3.2 && q.m > 0.01 ? q.A.leaf : q.B.leaf && q.left < 3.6 && q.left > -0.7 ? q.B.leaf : null; if (a) this.openDoor(a, 1); }
      if (c.late > 0 && !c.wait) c.late = Math.max(0, c.late - dt * 0.16);
    }
    this.mind(dt, p);
    /* a way is eased round what stands in it the first time it is wanted, the nearest first, a piece of one a frame */
    let want = null; for (const c of P) if (!c.hide && !c.lead) { const r = c.leg.r; if (!r.eased && (!want || c.d < want.d)) want = c; }
    if (want) { const g = want.leg, A = this.at[g.from]; ease(g.r, zone, this.stand(g.r.way[0][0], g.r.way[0][1], A), 0.3); }
    /* what they are seen as */
    const most = CROWD.most[G.quality ?? 2], row = P.filter((c) => !c.hide && c.d < CROWD.make).sort((a, b) => a.d - b.d); let made = 0, n = 0;
    for (const c of P) c.want = false;
    for (const c of row) { if (n >= most) break; if (!c.rig && !made) { this.make(c); made = 1; } if (c.d < (c.near ? CROWD.keep : CROWD.near) && c.rig) { c.want = true; n++; } }
    this.far.begin(); let shown = 0;
    for (const c of P) {
      if (c.hide) { this.stow(c); c.fresh = true; continue; }
      const x = c.gx + c.ox, z = c.gz + c.oz;
      if (c.fresh) { c.y = this.footing(c, x, z, null); c.ty = c.y; c.yaw = this.heading(c, x, z); }
      else if (c.want || c.d < 90 || (this.frame + c.i) % 8 === 0) c.ty = this.footing(c, x, z, c.y);
      c.y = c.fresh ? c.ty : damp(c.y, c.ty, 12, dt); c.pos.set(x, c.y, z);
      c.yaw = c.fresh ? c.yaw : dampAngle(c.yaw, this.heading(c, x, z), c.there ? 3 : 7, dt); c.fresh = false; shown++;
      if (c.o.lantern && night > 0.05) this.carryLamp(c);
      if (c.want) this.body(c, dt, p, night); else { this.stow(c); if (c.d < CROWD.far) this.far.put(x, c.y, z, c.yaw, c.phase, c.stride, c.ink, c.there && c.does === 'sit'); }
    }
    this.far.end(); this.shown = shown; this.bodies = n; if (this.lamp && !this.lit) this.lamp.y = -999;
    for (const a of this.ajar) { if (!a.d) continue; a.k = damp(a.k, a.want, a.want > a.k ? 5 : 3.5, dt); if (!a.want && a.k < 0.02) { a.d = null; a.g.visible = false; continue; } a.g.visible = true; const t = a.k * 1.35; a.leaf.scale.set(a.d.w * Math.max(0.04, Math.cos(t)), a.d.h, 1); a.leaf.material.color.multiplyScalar(1); a.want = 0; }
  }
  /* the floor under a place, for one who has not walked to it: a doorway's own, a deck's, or the land's and what lies just over it */
  stand(x, z, A) { if (A && A.y !== undefined) return A.y; for (const d of DECKS) if (x > d[0] && x < d[1] && z > d[2] && z < d[3]) return this.zone.groundAt(x, z, d[4]); return this.zone.groundAt(x, z, heightAt(x, z) + 1.4); }
  footing(c, x, z, y) { const g = c.leg, A = g && this.at[g.from], B = g && this.at[g.to], sill = c.lead ? null : A && A.y !== undefined && c.m < 1.15 ? A.y : B && B.y !== undefined && c.left < 1.15 ? B.y : null; if (sill !== null) return sill; if (y !== null) return this.zone.groundAt(x, z, y); return this.stand(x, z, c.m < 1.2 ? A : c.left < 1.2 ? B : null); }
  heading(c) { if (c.scared > 0 && c.from) return faceTo(c.gx, c.gz, c.from[0], c.from[1]); if (c.there) return c.spot.yaw || 0; if (c.wait && c.v < 0.05) return faceTo(c.gx, c.gz, G.player.pos.x, G.player.pos.z); return Math.atan2(-c.dx - c.sx * 0.5, -c.dz - c.sz * 0.5); }

  /* a weapon drawn beside them, or a leap landing: those near start and step back from it, once, and are not troubled again
     until it has been put away a while */
  watch(dt, p) {
    const drawn = p.armed && !this.armed, landed = this.leapt && !p.leaping && p.grounded; this.armed = p.armed; if (p.leaping) this.leapt = true; else if (p.grounded || landed) this.leapt = false;
    for (const c of this.people) {
      if (c.scared > 0) c.scared -= dt; if (c.calm > 0 && !p.armed) c.calm -= dt; if (c.hide || !(drawn || landed)) continue;
      const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); if (d > (landed ? CROWD.land : CROWD.start) || (drawn && !landed && c.calm > 0)) continue;
      c.scared = 1.5 + c.R() * 0.5; c.calm = 8; c.from = [p.pos.x, p.pos.z]; const e = d || 1; c.bx = (c.pos.x - p.pos.x) / e * 0.75; c.bz = (c.pos.z - p.pos.z) / e * 0.75;
    }
  }
  /* giving way. A walker waits for you to cross, goes round whoever stands in the way, keeps to the right of one coming, and
     falls in behind one going the same way slower. One who stands or works stays where they are */
  mind(dt, p) {
    const P = this.people, pv = Math.hypot(p.vel.x, p.vel.z), pd = !p.dead && p.mode !== 'roll';
    for (const c of P) {
      c.wait = false; c.sx = c.sx || 0; c.sz = c.sz || 0; if (c.hide) continue; let tx = 0, tz = 0; const near = c.d < 60;
      if (c.scared > 0.25) { tx = c.bx; tz = c.bz; if (!c.there) { c.wait = true; } }
      else if (near && !c.there) {
        const ux = c.dx, uz = c.dz, rx = -uz, rz = ux, x = c.gx, z = c.gz; let side = 0;
        const meet = (ox, oz, wide, gap, vx, vz) => { const ex = ox - x, ez = oz - z, a = ex * ux + ez * uz, s = ex * rx + ez * rz; if (a < -0.5 || a > gap || Math.abs(s) > wide) return; const along_ = vx * ux + vz * uz; if (along_ > 0.35) { if (a > 0.2 && a < 1.5 && along_ < c.pace) c.wait = true; return; } const go = (s > 0.12 && along_ > -0.3 ? -1 : 1) * 1; const need = go > 0 ? wide + s : s - wide; if (Math.abs(need) > Math.abs(side)) side = need * smooth(gap, gap * 0.5, a); };
        if (pd) {
          const ex = p.pos.x - x, ez = p.pos.z - z, a = ex * ux + ez * uz, s = ex * rx + ez * rz, across = p.vel.x * rx + p.vel.z * rz;
          if (pv > 0.6 && a > 0 && a < 3.4 && Math.abs(across) > pv * 0.55 && s * across < 0.2 && Math.abs(s) < 1 + pv * 1.1) c.wait = true;
          else meet(p.pos.x, p.pos.z, 0.95, 3, p.vel.x, p.vel.z);
        }
        for (const o of P) if (o !== c && !o.hide && o !== c.lead && o.lead !== c && Math.abs(o.gx - x) < 3 && Math.abs(o.gz - z) < 3) meet(o.pos.x, o.pos.z, 0.72, 2.6, o.vx, o.vz);
        for (const o of this.others) if (Math.abs(o.pos.x - x) < 3 && Math.abs(o.pos.z - z) < 3) meet(o.pos.x, o.pos.z, 0.8, 2.6, o.vel ? o.vel.x : 0, o.vel ? o.vel.z : 0);
        side = clamp(side, -1.1, 1.1) * sat((Math.min(c.left, c.m) - 0.8) / 1.6); tx = rx * side; tz = rz * side;
      }
      /* nobody waits for ever: after six seconds they go round */
      c.waited = c.wait ? (c.waited || 0) + dt : Math.max(0, (c.waited || 0) - dt * 2); if (c.waited > 6 && c.scared <= 0) c.wait = false;
      if (c.wait) (c.lead || c).late += dt * (c.lead || c).pace;
      const bx = c.ox, bz = c.oz; c.ox = damp(c.ox, tx, c.scared > 0 ? 7 : 2.6, dt); c.oz = damp(c.oz, tz, c.scared > 0 ? 7 : 2.6, dt); if (Math.abs(c.ox) + Math.abs(c.oz) < 0.002) c.ox = c.oz = 0;
      /* you, up against them */
      if (pd && near && Math.abs(p.pos.y - c.y) < 1.6) { const ex = p.pos.x - c.gx - c.ox, ez = p.pos.z - c.gz - c.oz, d = Math.hypot(ex, ez), min = 0.66; if (d < min) { const k = (min - d) / (d || 1), mine = c.there ? 0 : 0.6; c.ox -= ex * k * mine; c.oz -= ez * k * mine; p.pos.x += ex * k * (1 - mine); p.pos.z += ez * k * (1 - mine); } }
      if (c.ox || c.oz) { _q.x = c.gx + c.ox; _q.z = c.gz + c.oz; if (Math.min(c.left, c.m) > 0.8 || c.there) this.zone.resolve(_q, CROWD.r, c.y ?? heightAt(_q.x, _q.z), 1.6); if (Math.hypot(_q.x - c.gx, _q.z - c.gz) < 1.6) { c.ox = _q.x - c.gx; c.oz = _q.z - c.gz; } }
      const k = dt > 0 ? 1 / dt : 0; c.sx = damp(c.sx, clamp((c.ox - bx) * k, -1.5, 1.5), 10, dt); c.sz = damp(c.sz, clamp((c.oz - bz) * k, -1.5, 1.5), 10, dt);
    }
    /* two bodies that have come together all the same are eased apart */
    for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.hide || a.d > 60 || Math.min(a.left, a.m) < 1 && !a.there) continue; for (let j = i + 1; j < P.length; j++) { const b = P[j]; if (b.hide || (a.there && b.there)) continue; const ex = b.gx + b.ox - a.gx - a.ox, ez = b.gz + b.oz - a.gz - a.oz, d = Math.hypot(ex, ez); if (d >= 0.5) continue; const k = (0.5 - d) / (d || 1) * Math.min(1, dt * 8), s = a.there ? 0 : b.there ? 1 : 0.5; a.ox -= ex * k * s; a.oz -= ez * k * s; b.ox += ex * k * (1 - s); b.oz += ez * k * (1 - s); } }
  }

  make(c) {
    const { rig } = dressed(c.id, c.name); c.rig = rig; rig.mesh.frustumCulled = true; c.anim = new HumanAnim(rig, { scale: c.look.h, r: rng('iron:breath:' + c.i) }); if (c.o.tool) c.anim.hold(heldItem(c.o.tool), null);
    c.things = []; for (const kind of [c.o.carry, c.o.lantern && 'lantern']) if (kind) { const m = thing(kind), k = CARRY[kind]; m.position.set(...k.at); if (k.rot) m.rotation.set(...k.rot); rig.root.add(m); c.things.push({ kind, m, k }); }
    for (const [w, kind] of [['lift', 'box'], ['hang', 'cloth']]) if (c.day.some((d) => d[2] === w)) { const m = thing(kind); m.visible = false; rig.root.add(m); if (w === 'lift') c.box = m; else c.cloth = m; }
    c.hands = (P, t) => { const g = c.hand; if (g) g(P, t, c); for (const q of c.things) if (q.held) q.k.hand(P); };
    rig.root.visible = false; this.root.add(rig.root); return c;
  }
  stow(c) { c.near = false; if (c.rig && c.rig.root.visible) c.rig.root.visible = false; }
  carryLamp(c) { if (!this.lamp) { this.lamp = { x: 0, y: -999, z: 0, zone: 'ironhaven', r: 6 }; G.fx.lamps.push(this.lamp); } if (this.lit && c.d > this.lit) return; this.lit = c.d; this.lamp.x = c.pos.x - Math.cos(c.yaw) * 0.31 - Math.sin(c.yaw) * 0.3; this.lamp.z = c.pos.z + Math.sin(c.yaw) * 0.31 - Math.cos(c.yaw) * 0.3; this.lamp.y = c.pos.y + 0.8; }

  body(c, dt, p, night) {
    const s = c.st, root = c.rig.root, first = !root.visible; root.visible = true; c.near = true;
    let does = c.scared > 0 ? 'start' : c.does, sit = does === 'sit', look = null; const tool = does === 'hoe' || does === 'hammer', d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z);
    if (does === 'talk') { const q = this.people.find((o) => o !== c && o.there && !o.hide && Math.abs(o.pos.x - c.pos.x) < 2.3 && Math.abs(o.pos.z - c.pos.z) < 2.3 && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 2.3); if (!q) does = 'arms'; else { c.pair = Math.min(c.i, q.i); c.turn = c.i < q.i ? 1 : -1; look = _v.set(q.pos.x, q.y + 1.5 * q.look.h, q.pos.z); } }
    /* a nod in passing: they look round at you, and the head goes down and up once */
    const f = Math.abs(angDelta(c.yaw, faceTo(c.pos.x, c.pos.z, p.pos.x, p.pos.z))); if (d < 4.5 && !p.dead && f < 1.9) { if (c.nod === 0) c.nod = 0.001; c.nod += dt; look = p.headPos(_v); const k = c.nod < 1.1 ? Math.sin(sat((c.nod - 0.45) / 0.65) * Math.PI) : 0; look.y -= k * d * 0.32; } else if (d > 9) c.nod = 0;
    if (c.scared > 0) look = p.headPos(_v);
    let g = null; c.hand = null;
    if (POSE[does]) { c.hand = POSE[does]; } else if (does && !sit) g = does === 'hammer' || does === 'hoe' ? (c.anim.draw < 1 ? null : does) : does;
    const busy = BUSY.has(c.does) && c.there; for (const q of c.things) { const lamp = q.kind === 'lantern', stick = q.kind === 'stick'; q.held = lamp ? night > 0.02 : !busy || q.kind === 'yoke' || q.kind === 'book'; q.m.visible = lamp ? q.held : true; if (!lamp && !stick) { const a = q.held ? q.k.at : q.k.set || q.k.at; q.m.position.set(a[0], a[1], a[2]); if (q.k.rot) { if (q.held) q.m.rotation.set(...q.k.rot); else q.m.rotation.set(0, 0, 0); } } if (stick) { q.held = !sit; q.m.position.set(...(sit ? [0.42, 0.02, -0.2] : q.k.at)); } }
    if (c.box) c.box.visible = does === 'lift'; if (c.cloth) { c.cloth.visible = does === 'hang'; if (c.cloth.visible) { const h = c.anim.cur; c.cloth.position.set(0, (h.rh.y + h.lh.y) / 2 - 0.22, h.rh.z - 0.05); } }
    if (!g && (c.hand || c.things.some((q) => q.held))) g = c.hands;
    const vx = first ? 0 : c.vx + c.sx, vz = first ? 0 : c.vz + c.sz, v = Math.hypot(vx, vz), k = v > 2.4 ? 2.4 / v : 1;
    s.x = c.pos.x; s.y = c.pos.y; s.z = c.pos.z; s.yaw = c.yaw; s.vx = vx * k; s.vz = vz * k; s.armed = tool; s.gesture = g; s.look = look; s.rest = sit ? (c.sat || (c.sat = { kind: 'sit', k: 1, h: 0 })) : null;
    c.anim.update(dt, s);
  }
}
