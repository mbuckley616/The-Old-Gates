/* global THREE */
/* The Gilded Coast, piece 10: the ships' people (Session 3750). Who they are is coast-ships-crew-plan.js.
     WHERE THEY ARE   in their ship's own space, all of them, bodies and planted feet alike: a crew is stepped with its ship laid level
                      at the origin and drawn where she is. So they have nothing to be carried by and nothing to slide on, whatever
                      she does. The trader's men stand on the quay too, and there she is a ship at her berth that rocks an inch
     WHAT THEY DO     a round of so many seconds, read off the hour (a hundred seconds each), as the ship's own is. Nothing is saved
     YOU              whoever you walk into steps aside, a line of men waits for you to be out of its way, a drawn blade beside them makes
                      them start. Nobody is an enemy or can be hit
   Loaded after the region is built, as its townsfolk are (coast-folk.js): a person is an actor. `G.shipfolk.on = false` puts them away */
import { G } from '../game/ctx.js';
import { HumanAnim } from '../actors/anim.js';
import { World } from './collide.js';
import { clamp, damp, dampAngle, lerp, rng, sat, smooth, TAU } from '../core/util.js';
import { dressed, FarFolk, inks, lookOf, newLook, thing } from './ironhaven-folk-body.js';
import { POSE, CARRY } from './ironhaven-folk-crowd.js';
import { lookName } from './coast-folk-body.js';
import { SEATED } from './ironhaven-folk-crowd.js';
import { CREWS, NET } from './coast-ships-crew-plan.js';
import { Climb } from './coast-ships-climb.js';

const NEAR = 46, KEEP = 52, FAR = 260, SEEN = 110, MOST = [4, 8, 12], RUNG = 0.95;
const V = () => new THREE.Vector3(), _p = V(), _l = V(), _v = V(), ID = new THREE.Matrix4();
const within = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b), netting = (h) => NET.some((q) => within(h, q));
const facing = (dx, dz) => Math.atan2(-dx, -dz);

/* ---- what the hands do, as in the towns' crowds ---- */
const over = (t, o) => { const f = (((t + o) % 1) + 1) % 1; return f < 0.62 ? smooth(0, 0.62, f) : 1 - smooth(0.62, 1, f); };
const DO = {
  /* both hands on the rim, a spoke given and taken back */
  helm(P, t) { const a = 0.3 * Math.sin(t * 0.55) + 0.12 * Math.sin(t * 1.3); P.rw = P.lw = 1; P.rh.set(0.46 * Math.cos(a), 1.06 - 0.46 * Math.sin(a), -0.5); P.lh.set(-0.46 * Math.cos(a), 1.06 + 0.46 * Math.sin(a), -0.5); P.rd.set(0, 0.6, -0.8); P.lean = 0.05; P.twist = -a * 0.15; P.head = 0.04; },
  tiller(P, t) { const k = Math.sin(t * 0.4) * 0.05; P.rw = 0; P.lw = 1; P.lh.set(-0.4 + k, 0.99, -0.12); P.rd.set(0, 0, -1); P.lean = 0; P.head = 0.24 + Math.sin(t * 0.23) * 0.05; },
  /* a hand over the eyes */
  shade(P, t) { const k = smooth(-0.2, 0.3, Math.sin(t * 0.21)); P.rw = k; P.rh.set(0.1, 1.72, -0.2); P.rd.set(-1, 0.1, -0.2); P.lw = 1; P.lh.set(-0.3, 1.12, 0.1); P.head = 0.05; P.twist = 0.45 * Math.sin(t * 0.17); },
  point(P, t, c) { const u = c.up || 0; P.rw = 1; P.rh.set(0.14, 1.46 + Math.sin(u) * 0.62, -Math.cos(u) * 0.62); P.rd.set(0, Math.sin(u), -Math.cos(u)); P.head = u * 0.4; P.lean = -0.05; },
  /* hand over hand on a rope that comes down from aloft */
  haul(P, t) { const a = over(t * 0.55, 0), b = over(t * 0.55, 0.5); P.rw = P.lw = 1; P.rh.set(0.06, 0.98 + 0.6 * a, -0.3); P.lh.set(-0.06, 0.98 + 0.6 * b, -0.3); P.rd.set(-0.6, 0.6, -0.4); P.lean = 0.1 - 0.08 * a; P.crouch = 0.12; P.head = 0.2; },
  furl(P, t) { const a = Math.sin(t * 1.9), b = Math.sin(t * 1.9 + 2); P.rw = P.lw = 1; P.rh.set(0.2, 1.12 + 0.1 * a, -0.34 - 0.08 * b); P.lh.set(-0.2, 1.12 + 0.1 * b, -0.34 - 0.08 * a); P.rd.set(-0.4, 0, -1); P.lean = 0.24; P.head = -0.25; },
  /* the net in over the side: down and out for it, up and back with it */
  net(P, t) { const k = over(t * 0.33, 0); P.rw = P.lw = 1; const y = 0.72 + 0.34 * k, z = -0.56 + 0.2 * k; P.rh.set(0.2, y, z); P.lh.set(-0.2, y + 0.03, z); P.rd.set(-0.2, 0, -1); P.lean = 0.46 - 0.36 * k; P.crouch = 0.22 * (1 - k); P.head = -0.3; },
  mend(P, t) { const k = Math.sin(t * 2.3); P.rw = P.lw = 1; P.lh.set(-0.1, 1.2, -0.32); P.rh.set(0.08 + 0.06 * k, 1.24 + 0.05 * Math.cos(t * 2.3), -0.34); P.rd.set(-0.8, 0.2, -0.4); P.head = -0.36; P.lean = 0.1; },
  /* a sack swung up, or let down */
  heave(P, t, c) { const k = c.u; P.rw = P.lw = 1; const y = 0.5 + 0.75 * k; P.rh.set(0.2, y, -0.4 + 0.1 * k); P.lh.set(-0.18, y, -0.4 + 0.1 * k); P.rd.set(0, 0, -1); P.lean = 0.5 * (1 - k); P.crouch = 0.5 * (1 - k); P.head = -0.25; },
};
/* on the rigging: a hand and the other side's foot together, a hold at a time (as you climb it: coast-ships-climb.js) */
const climbing = (c) => (P, A, e, h, hipsY) => {
  const k = c.ph / 2, q = (o) => { const f = (((k + o) % 1) + 1) % 1; return f < 0.5 ? lerp(-0.5, 0.5, smooth(0, 0.5, f)) : lerp(0.5, -0.5, (f - 0.5) * 2); }, a = q(0) * 0.5, b = q(0.5) * 0.5, z = -0.33;
  P.rw = P.lw = 1; P.rh.set(0.17, 1.5 + a, z); P.lh.set(-0.17, 1.5 + b, z); P.rd.set(0, 0.3, -1); P.lean = 0.06; P.crouch = 0; P.twist = a * 0.12; P.head = 0.18; A.f0.set(0.12, 0.3 + b, z + 0.1); A.f1.set(-0.12, 0.3 + a, z + 0.1); return hipsY - 0.05;
};

/* ---- a round laid out in seconds ---- */
function lay(S, man, floor) {
  const L = []; let t = 0, x = 0, z = 0, y = 0, yaw = 0; const add = (secs, o) => { L.push({ t, secs, ...o }); t += secs; };
  for (const [kind, a, b, c, d] of man.round) {
    if (kind === 'stay') { if (c) { [x, z] = c; if (c[2] !== undefined) y = c[2]; } yaw = d; add(a, { stay: true, does: b, x, y, z, yaw }); }
    else if (kind === 'wait') add(Math.max(0.01, a - t), { stay: true, does: 'arms', x, y, z, yaw });
    else if (kind === 'walk') { for (const [X, Z] of a) { const l = Math.hypot(X - x, Z - z); if (l < 0.01) continue; const n = Math.ceil(l / 0.2), Y = [y]; for (let i = 1; i <= n; i++) { y = floor(lerp(x, X, i / n), lerp(z, Z, i / n), y); Y.push(y); } yaw = facing(X - x, Z - z); add(l / b, { x, z, X, Z, Y, yaw, v: b, load: c }); x = X; z = Z; } }
    else { const w = S.lines[a], f = w.face, g = (u) => [lerp(w.a[0], w.b[0], u) - f[0] * w.off, lerp(w.a[1], w.b[1], u) - 0.2, lerp(w.a[2], w.b[2], u) - f[2] * w.off], len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1], w.b[2] - w.a[2]), up = kind === 'up', foot = [w.a[0] + f[0] * 0.78, S.H.deckAt(w.a[2] / S.H.L), w.a[2]], low = g(0.02), top = g(0.97), Y = facing(f[0], f[2]);
      const P = up ? [[x, y, z], low, top, w.to] : [[x, y, z], top, low, foot]; for (let i = 0; i < 3; i++) add(i === 1 ? len * 0.95 / RUNG : 0.9, { a: P[i], b: P[i + 1], yaw: Y, climb: w, len: up ? len : -len, way: i }); [x, y, z] = P[3]; }
  }
  return { L, total: t };
}

class Hand {
  constructor(crew, i, o) {
    this.crew = crew; this.i = i; this.o = o; this.id = 'coast-ships:' + crew.name + ':' + i; this.look = lookOf(this.id, lookName(o.look)); this.ink = inks(this.look, newLook(this.id, this.look));
    this.x = this.y = this.z = this.yaw = 0; this.ox = this.oz = 0; this.late = 0; this.scared = 0; this.ph = 0; this.phase = i * 1.7; this.stride = 0; this.vx = this.vz = 0; this.in = null; this.d = 1e9; this.k = 0; this.wait = false; this.fresh = true;
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null, rest: null, fall: 0 };
    this.hands = (P, t) => { if (this.does) this.does(P, t, this); if (this.load) CARRY.sack.hand(P); if (this.lit) CARRY.lantern.hand(P); };
    this.sit = o.seat !== undefined ? { kind: 'sit', k: 1, h: o.seat, pose: (P, A, e, h, hy) => { const y = SEATED.chair(P, A, e, h, hy), d = y - 0.98; P.rh.y += d; P.lh.y += d; return y; } } : o.lie !== undefined ? { kind: 'lie', k: 1, h: o.lie } : null; this.rig = null; this.up = 0;
  }
  make(root) {
    const { rig } = dressed(this.id, lookName(this.o.look)); this.rig = rig; this.anim = new HumanAnim(rig, { scale: this.look.h, r: rng(this.id) }); rig.root.visible = false; root.add(rig.root);
    this.anim.onStep = (i, at) => { if (!G.sound || this.d > 13 || G.t - (G.shipfolk.stepT || 0) < 0.1) return; G.shipfolk.stepT = G.t; G.sound.play('step_wood', { at: _v.copy(at).applyMatrix4(this.crew.S.deck.m), vol: 0.2 }); };
    this.hang = { kind: 'climb', k: 1, h: 0, pose: climbing(this) };
    for (const kind of [this.crew.name === 'trader' && !this.o.lantern && 'sack', this.o.lantern && 'lantern']) if (kind) { const m = thing(kind), k = CARRY[kind]; m.position.set(...k.at); if (k.rot) m.rotation.set(...k.rot); m.visible = false; rig.root.add(m); this[kind] = m; }
  }
}

export class Shipfolk {
  constructor(MADE, props) {
    this.id = 'coast-ships:folk'; this.team = 'folk'; this.act = null; this.dead = true; this.pos = new THREE.Vector3(0, -999, 0);   /* one of `G.actors`, and nothing to fight, to lock on to or to push */
    this.on = true; this.hour = -1; this.armed = false; this.root = new THREE.Group(); this.root.name = 'coast:ships:folk'; G.scene.add(this.root); this.props = props; this.lamp = { x: 0, y: -999, z: 0, zone: 'coast', r: 6 }; this.lamped = false; this.shown = this.bodies = 0;
    this.crews = Object.keys(CREWS).map((name) => {
      const S = MADE[name], crew = { name, S, root: new THREE.Group() }; crew.root.matrixAutoUpdate = crew.root.matrixWorldAutoUpdate = false; this.root.add(crew.root);
      /* the floor, in her own space: hers, and past her side the pier's and the gangway's */
      crew.floor = (x, z, y) => { const h = S.deck.body.groundAt(x, z, y); if (name !== 'trader') return h > -1e8 ? h : y; S.deck.world(x, y, z, _v); const g = G.Zones.coast.groundAt(_v.x, _v.z, _v.y + 0.1) - S.deck.pos.y; return Math.max(h, x > 3.2 && g <= y + 0.65 ? g : -1e9); };
      crew.zone = { groundAt: (x, z, y) => crew.floor(x, z, y) };
      crew.men = CREWS[name].map((o, i) => { const h = new Hand(crew, i, o); h.round = lay(S, o, crew.floor); return h; }); return crew;
    });
    this.men = this.crews.flatMap((c) => c.men); this.far = new FarFolk(this.men.length); this.far.mesh.name = 'coast:ships:folk:far'; this.root.add(this.far.mesh);
  }
  /* where the second of the round puts one */
  place(c, hour) {
    const { L, total } = c.round, t = ((((hour * 100) % total) + (c.o.off || 0) - c.late) % total + total) % total; let i = c.at || 0; if (!(L[i] && L[i].t <= t && t < L[i].t + L[i].secs)) { i = L.length - 1; for (let j = 0; j < L.length; j++) if (t < L[j].t + L[j].secs) { i = j; break; } c.at = i; }
    const s = L[i], u = sat((t - s.t) / s.secs); c.seg = s; c.climb = null; c.load = !!s.load; let does = s.does;
    if (s.stay) { c.gx = s.x; c.gy = s.y; c.gz = s.z; c.face = s.yaw; c.u = 1; }
    else if (s.climb) { const e = s.way === 1 ? u : smooth(0, 1, u); c.gx = lerp(s.a[0], s.b[0], e); c.gy = lerp(s.a[1], s.b[1], e); c.gz = lerp(s.a[2], s.b[2], e); c.face = s.yaw; c.climb = s; c.ph = s.way === 1 ? s.len * u / s.climb.step : 0; does = null; }
    else { c.gx = lerp(s.x, s.X, u); c.gz = lerp(s.z, s.Z, u); const n = s.Y.length - 1, k = u * n, j = Math.min(n - 1, Math.floor(k)); c.gy = lerp(s.Y[j], s.Y[j + 1], k - j); c.face = s.yaw; does = null; }
    /* a sack lifted from the pile, and let down in the hold: on the shoulder from half way */
    if (does === 'heave') { const next = L[(i + 1) % L.length]; c.u = next.load ? u : 1 - u; if (c.u > 0.8) c.load = true; }
    return does;
  }
  mind(c, dt, p) {
    /* you, in her space */
    const S = c.crew.S, l = S.deck.local(p.pos, _l), lies = c.o.lie !== undefined, ex = l.x - c.x, ez = l.z - c.z - (lies ? clamp(l.z - c.z, -0.75, 0.75) : 0), d = Math.hypot(ex, ez), level = Math.abs(l.y - c.y) < 1.5 && !p.dead; let tx = 0, tz = 0; c.wait = false;
    if (c.scared > 0) c.scared -= dt; else if (this.drew && level && d < 6 && !c.climb && !lies) { c.scared = 1.6; const e = d || 1; c.sx = -ex / e * 0.35; c.sz = -ez / e * 0.35; }
    if (c.scared > 0 && c.seg.stay) { tx = c.sx || 0; tz = c.sz || 0; }
    if (c.climb) c.wait = Climb.on === c.climb.climb && Climb.ship === S;
    else if (!c.seg.stay) {
      const ux = -Math.sin(c.face), uz = -Math.cos(c.face), ahead = (x, z, far, wide) => { const a = x * ux + z * uz, s = x * -uz + z * ux; return a > 0 && a < far && Math.abs(s) < wide; };
      if (level && ahead(ex, ez, 1.5, 0.55)) c.wait = true;
      for (const o of c.crew.men) if (o !== c && !o.hide && Math.abs(o.y - c.y) < 1.2 && ahead(o.x - c.x, o.z - c.z, 0.95, 0.4) && (o.wait || o.seg.stay) && !(c.waited > 5)) c.wait = true;
    }
    c.waited = c.wait ? (c.waited || 0) + dt : Math.max(0, (c.waited || 0) - dt * 2);
    if (c.wait) c.late += dt; else if (c.late > 0) c.late = Math.max(0, c.late - dt * 0.12);
    /* up against them: you both give; one who lies, or has hold of the rigging, does not */
    c.ox = damp(c.ox, tx, c.scared > 0 ? 7 : 1.6, dt); c.oz = damp(c.oz, tz, c.scared > 0 ? 7 : 1.6, dt); const min = lies ? 0.55 : 0.64, fixed = lies || c.o.watch || c.climb;
    if (level && d < min && !(c.climb && c.climb.way === 1) && Climb.on === null) { const k = (min - d) / (d || 1), mine = fixed ? 0 : 0.65; c.ox -= ex * k * mine; c.oz -= ez * k * mine; S.deck.world(l.x + ex * k * (1 - mine), l.y, l.z + ez * k * (1 - mine), _v); p.pos.x = _v.x; p.pos.z = _v.z; }
    if (Math.abs(c.ox) + Math.abs(c.oz) > 0.003) { const m = Math.hypot(c.ox, c.oz); if (m > 1) { c.ox /= m; c.oz /= m; } const q = _v.set(c.gx + c.ox, c.gy, c.gz + c.oz); S.deck.body.resolve(q, 0.27, c.gy, 1.6); if (Math.hypot(q.x - c.gx, q.z - c.gz) < 1.4) { c.ox = q.x - c.gx; c.oz = q.z - c.gz; } } else c.ox = c.oz = 0;
  }
  update(dt) {
    const on = this.on && G.zone === 'coast' && G.region === 'coast'; this.root.visible = on; this.lamp.y = -999; if (!on) { this.hour = -1; return; }
    const p = G.player, eye = G.camera.position, hour = G.sky.hour, leap = this.hour < 0 || Math.abs(((hour - this.hour + 36) % 24) - 12) > 0.05; this.hour = hour; this.drew = p.armed && !this.armed; this.armed = p.armed; if (!this.lamped && G.fx && G.fx.lamps) { G.fx.lamps.push(this.lamp); this.lamped = true; }
    this.far.begin(); const row = []; let shown = 0;
    for (const crew of this.crews) {
      const S = crew.S, near = Math.hypot(S.x - eye.x, S.z - eye.z) - S.H.L; crew.on = near < FAR; crew.root.visible = crew.on; if (!crew.on) { for (const c of crew.men) { c.fresh = true; c.in = null; } continue; }
      for (const c of crew.men) {
        const want = !c.o.at || (c.o.at === 'net' ? netting(hour) : within(hour, c.o.at)); if (c.in === null || leap || near > SEEN) c.in = want; c.hide = !c.in; if (c.hide) { if (c.rig) c.rig.root.visible = false; c.fresh = true; continue; }
        if (leap) { c.late = 0; c.ox = c.oz = 0; c.fresh = true; } const bx = c.x, bz = c.z, does = this.place(c, hour); if (c.fresh) { c.x = c.gx; c.y = c.gy; c.z = c.gz; }
        if (near < 30 && !leap) this.mind(c, dt, p); c.x = c.gx + c.ox; c.y = c.gy; c.z = c.gz + c.oz;
        if (c.fresh || !(dt > 0)) c.vx = c.vz = 0; else { c.vx = (c.x - bx) / dt; c.vz = (c.z - bz) / dt; } const v = c.climb ? 0 : Math.hypot(c.vx, c.vz); c.phase = (c.phase + v * dt * TAU / 1.5) % TAU; c.stride = damp(c.stride, v > 0.2 ? 1 : 0, 8, dt);
        S.deck.world(c.x, c.y, c.z, _p); c.d = _p.distanceTo(eye); c.wx = _p.x; c.wy = _p.y; c.wz = _p.z;
        /* the lookout: one who flies is looked at and pointed out */
        let face = c.face, act = DO[does] || POSE[does] || null; c.mark = false;
        if (c.o.watch) { const l = S.deck.local(p.pos, _l), dx = l.x - c.x, dy = l.y + 1 - c.y - 1.5, dz = l.z - c.z, h = Math.hypot(dx, dz); if (p.gliding && h < 150 && !p.dead) { face = facing(dx, dz); act = DO.point; c.up = damp(c.up, clamp(Math.atan2(dy, h), -0.9, 1.2), 6, dt); c.mark = true; } }
        if (c.scared > 0) { act = POSE.start; const l = S.deck.local(p.pos, _l); if (!c.sit) face = facing(l.x - c.x, l.z - c.z); }
        c.does = act; c.yaw = c.fresh ? face : dampAngle(c.yaw, face, c.mark ? 5 : c.seg.stay ? 4 : 8, dt); c.fresh = false; shown++; row.push(c);
      }
    }
    row.sort((a, b) => a.d - b.d); const most = MOST[G.quality ?? 2]; let n = 0, made = false;
    for (const c of row) {
      const S = c.crew.S, was = c.rig && c.rig.root.visible; let body = n < most && c.d < (was ? KEEP : NEAR); if (body && !c.rig) { if (made) body = false; else { c.make(c.crew.root); made = true; } }
      if (body) { n++; this.body(c, dt, p, !was); continue; } if (c.rig) c.rig.root.visible = false; if (c.o.lie === undefined) this.far.put(c.wx, c.wy + (c.o.seat || 0), c.wz, c.yaw + S.deck.yaw, c.phase, c.stride, c.ink, c.o.seat !== undefined);
    }
    this.far.end(); this.shown = shown; this.bodies = n; this.thingsOut(hour, dt);
  }
  /* one whole body, stepped with the ship level at the origin, and laid where she is */
  body(c, dt, p, first) {
    const s = c.st, root = c.rig.root, M = c.crew.root.matrixWorld; root.visible = true; const night = c.o.lantern && (G.sky.night || 0) > 0.02; c.lit = !!night; if (c.sack) c.sack.visible = c.load; if (c.lantern) c.lantern.visible = c.lit;
    s.x = c.x; s.y = c.y; s.z = c.z; s.yaw = c.yaw; const v = Math.hypot(c.vx, c.vz), k = first || c.climb ? 0 : v > 2.4 ? 2.4 / v : 1; s.vx = c.vx * k; s.vz = c.vz * k; s.rest = c.climb ? c.hang : c.sit; s.gesture = c.does || c.load || c.lit ? c.hands : null; s.look = c.mark ? c.crew.S.deck.local(p.headPos(_v), _v) : null;
    const zone = World.zone; World.zone = c.crew.zone; M.copy(ID); try { c.anim.update(dt, s); } finally { World.zone = zone; }
    M.copy(c.crew.S.deck.m); root.updateMatrixWorld(true);
    if (c.lit) { c.crew.S.deck.world(c.x - Math.cos(c.yaw) * 0.31 - Math.sin(c.yaw) * 0.3, c.y + 0.8, c.z + Math.sin(c.yaw) * 0.31 - Math.cos(c.yaw) * 0.3, _v); this.lamp.x = _v.x; this.lamp.y = _v.y; this.lamp.z = _v.z; }
  }
  /* the net over the side, while there is somebody at it: in and out with their hands */
  thingsOut(hour, dt) { const N = this.props.net, c = this.crews.find((q) => q.name === 'off'), m = c.men[0]; N.visible = c.on && m.in === true; if (N.visible) { const t = (m.anim ? m.anim.t : 0) * 0.33, k = over(t, 0); N.position.set(0.06 * k, 0.12 * k, 0); } void dt; }
}
