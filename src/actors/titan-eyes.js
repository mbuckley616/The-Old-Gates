/* global THREE */
// The giant's eyes, and his own hand (Session 4086; Michael, 29 Dec 2026: "I would think flying to his face there would be access to the eyes … or possibly hitting his face could prompt his hand to
// slap the face hard, which could catch you if you don't move, but also do damage to himself"). The rest of his fight is titan-fight.js, which hands over what the two share as `K`.
//   THE EYES    two to a face, each as big as a man. Whoever comes to a face finds them, by whatever way. They shut only as his hand is coming, and while he lies on his cheek. The blind one's are two lit
//               seams, until one is struck.
//   ONE LIGHT   one thing of his glows at a time (`pick`), slowly in and out, and hums: an eye, his brow, or the wrist nearest you. It is what a lock goes to, and the rest of him is stone.
//   THE SCOOP   an open hand comes along the floor and takes you up to his face. The first thing he does, always; and every third thing after it.
//   THE SMACK   struck three times, a face shuts its eyes and his hand goes up beside it. Away before it falls and he has struck himself: a great piece of his bar, his face cracked, and his brow open.
//               The sharp one uses one hand, the worn one both his fists, and the blind one feels for you first: it knows where you moved, and where you struck.
import { G } from '../game/ctx.js';
import { A3, ARMS, Grip, HERE, Him, LIT } from './titan.js';
import * as Walk from './titan-walk.js';
import { angDelta, clamp, damp, lerp, rng, sat, smooth, TAU } from '../core/util.js';
import { flag, setFlag } from '../game/state.js';

const V3 = THREE.Vector3, W = Walk.W, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _l = new V3(), _o = new V3(), _s = new V3(), _q = new V3(), UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0);
export const TE = {
  x: 3.64, y: 70.5, z: 15.5, half: [2.1, 1.5] /* an eye, in a face's own frame */, stung: [3, 3, 2] /* blows a face takes before his hand comes */, near: 13 /* nearer than this one strikes with all one has */, shuts: { after: 4, secs: 2.6 } /* struck from afar */,
  scoop: { every: 1, tell: 1.7, slide: 0.5, reach: 17, take: 5.6, lies: 3.2 }, look: 9, first: 15, warn: 1.3, lift: [1.5, 3.2, 21],
  smack: [{ tell: 1.85, lock: 0.8 /* how long before it falls it stops following: a roll, a leap, or a run along his arm */, fall: 0.2, self: 1, r: 4.8 }, { tell: 1.7, lock: 0.72, fall: 0.18, self: 1.45, r: 4.3, again: 1.15 }, { tell: 2.7, feel: 1.15, lock: 0.8, fall: 0.2, self: 1, r: 4.8 }], self: 370, hang: 7.5, nod: 0.5, idle: 12,
};
export function eyes(K) {
  const { HANDS, heads, chest, send, turned, hear, world, place, on, boom, next, wound, shed, browAt, browNear, inHand, floorOf, leanTo, need, wristAt, upright, mark } = K, done = (...a) => K.done(...a);
  /* a face's own frame, and back */
  const local = (i, x, y, z, out) => { const a = i * A3, c = Math.cos(a), s = Math.sin(a); return out.set(x * c + z * s, y, -x * s + z * c).applyMatrix4(heads.M); };
  const inv = new THREE.Matrix4(), faced = (i, q, out) => { out.copy(q).applyMatrix4(inv.copy(heads.M).invert()); const a = i * A3, c = Math.cos(a), s = Math.sin(a), x = out.x, z = out.z; return out.set(x * c - z * s, out.y, x * s + z * c); };
  const eyeAt = (i, s, out) => local(i, s * TE.x, TE.y, TE.z, out);
  /* how far a place is from the nearer eye of a face, and where on it that is */
  const near = (i, q, out) => { const l = faced(i, q, _l), s = l.x < 0 ? -1 : 1, x = clamp(l.x - s * TE.x, -TE.half[0], TE.half[0]), y = clamp(l.y - TE.y, -TE.half[1], TE.half[1]), d = Math.hypot(l.x - s * TE.x - x, l.y - TE.y - y, l.z > TE.z ? l.z - TE.z : Math.max(0, TE.z - 1.6 - l.z)); if (out) local(i, s * TE.x + x, TE.y + y, TE.z, out); return d; };
  /* the way a face looks, along the floor */
  const looks = (i, out) => { local(i, 0, TE.y, TE.z, _c); local(i, 0, TE.y, TE.z - 8, out); out.subVectors(_c, out).setY(0); return out.normalize(); };
  const UPS = new Set(['caught', 'smack', 'hang']), side = (i, k) => { _s.copy(ARMS[k].sh).applyMatrix4(chest.C); return faced(i, _s, _s).x >= 0 ? 1 : -1; };
  /* where a hand is held for whoever is in it to have a place of his face before them: `h` that place, their feet a metre and a bit under it */
  const before = (i, k, up, h, off, dur, a) => { looks(i, _o); const s = side(i, k); _a.copy(h).addScaledVector(_o, off); _a.x += _o.z * s; _a.z -= _o.x * s; _a.y -= 2.75; _d.set(-_o.z * s, 0, _o.x * s); const H = HANDS[k]; if (dur) send(k, _a, _d, up > 0 ? UP : DOWN, dur, { curl: up > 0 ? 0.22 : 0.05, arc: a || 0 }); else { H.to.P.copy(_a); turned(_d, up > 0 ? UP : DOWN, H.to.q); } };
  const own = (k) => { if (W.on) for (const h of W.hands) if (h.k === k) { h.own = true; h.up = false; } }, mine = (k) => { const n = on(G.player); return k >= 0 && (n === 'ha' + ARMS[k].n || n === 'fi' + ARMS[k].n); }, /* on that arm of his at all: his hand, or behind it */ aboard = (k) => { if (k < 0) return false; if (on(G.player)) return on(G.player).endsWith(ARMS[k].n); /* (or in the air over it, in a leap) */ if (G.player.grounded || G.player.gliding) return false; inHand(k, place(G.player, _a), _b); return Math.abs(_b.y) < 7 && Math.abs(_b.x) < 7 && _b.z > -9 && _b.z < 11; };
  /* the hands that can come to a face: its own two, or, once he walks, the two before him */
  const pair = (i) => (W.on ? W.hands.filter((h) => h.front).map((h) => h.k) : [i, i + 3]).filter((k) => !HANDS[k].dead);

  const E = {
    TE, UPS, local, near, eyeAt, glow: null, open: [0, 0, 0], shut: [0, 0, 0], hurt: [0, 0, 0], stung: [0, 0, 0], far: [0, 0, 0], wide: [0, 0, 0], lifts: 0, since: 0, dark: 0, light: null, sinceT: 0, hold: 0,
    begin() { Object.assign(this, { glow: null, open: [0, 0, 0], shut: [0, 0, 0], hurt: [0, 0, 0], stung: [0, 0, 0], far: [0, 0, 0], wide: [-99, -99, -99], lifts: 0, since: 0, dark: 0, sinceT: 0, hold: 0 }); this.build(); this.wipe(); },
    end() { this.shade(0); this.glow = null; if (G.cam) G.cam.wide = 0; if (this.mesh) this.mesh.visible = false; if (this.chips) this.chips.visible = false; },
    /* can it be struck now */
    can: (e, i) => e.awake && !e.over && !e.out[i] && Him.awake[i] && E.shut[i] <= G.t && !e.brow[i] /* (his brow open, his eyes are shut: one thing at a time) */ && !(e.act && e.act.face === i && (e.act.name === 'smack' && e.act.t > 1.25 /* (the blow that is already on its way still tells) */ || e.act.name.startsWith('down') || e.act.name.startsWith('dark'))),
    /* the one thing that glows */
    pick(e, P) {
      if (!e.awake || e.over) return this.glow = null; for (let i = 0; i < 3; i++) if (e.brow[i]) return this.glow = { what: 'brow', i }; const i = e.face, ok = this.can(e, i); local(i, 0, TE.y, TE.z, _a); const d = _a.distanceTo(P);
      if (d > 26 || !ok) { let k = -1, b = 1e9; for (let j = 0; j < 6; j++) if (HANDS[j].lit) { const l = HANDS[j].band.distanceTo(P) - (this.glow && this.glow.what === 'wrist' && this.glow.i === j ? 3 : 0); if (l < b) { b = l; k = j; } } if (k >= 0 && !on(G.player).startsWith('head')) return this.glow = { what: 'wrist', i: k }; }
      return this.glow = ok ? { what: 'eye', i } : null;
    },
    /* a blow has gone in at an eye */
    struck(f, i, lost, P, far) {
      f.ti.slapped = false;       const e = f.ti; this.hurt[i] = 1; this.wide[i] = G.t; e.shiver = Math.max(e.shiver, 0.5); this.jolt = 1; hear('giant_hum', P, 1.1, 0.74 + 0.05 * i); hear('giant_crack', P, 0.8, 0.9); this.throw_(P, looks(i, _o), 14);
      if (far) { if (++this.far[i] >= TE.shuts.after) { this.far[i] = 0; this.shut[i] = G.t + TE.shuts.secs; } } else { if (!(e.act && e.act.name === 'smack')) this.stung[i]++; /* (struck while his hand is on its way: that is the end of a round, not the beginning of the next) */ this.sinceT = 0; } void lost;
    },
    /* what he does next, if it is one of these */
    choose(f, e, P, n) {
      const i = e.face; if (n === 'head' || Grip.on && P.y > 60) { if (this.sinceT > TE.idle) { if (n !== 'head') return false; /* (one who hangs on an arm of his up here is shaken or slapped there, as anywhere on him) */ this.sinceT = 0; return e.slapped ? next(e, 'shrug', { face: i }) : this.smack(e, i, -1); } e.cool = 0.2; return true; } if (n) return false; const c = Walk.W.on ? _a.set(W.x, 0, W.z) : _a.set(0, 0, 0), l = Math.hypot(P.x - c.x, P.z - c.z), most = W.on ? W.two ? 92 : 86 : 100;
      if (this.lifts && this.since < TE.scoop.every || l > most || l < (W.on ? 24 : 38) || W.two && this.since < 2) { this.since++; return false; } if (W.on && Math.abs(angDelta(W.dir, Math.atan2(P.x - W.x, P.z - W.z))) > 1.1) return false;
      this.since = 0; const S = pair(i).sort((p, q) => HANDS[p].now.P.distanceToSquared(P) - HANDS[q].now.P.distanceToSquared(P)); return next(e, 'scoop', { k: S[0], face: i, first: !this.lifts });
    },
    smack(e, i, held) { this.stung[i] = 0; const S = pair(i).filter((k) => k !== held); if (!S.length) return false; const P = place(G.player, _q); S.sort((p, q) => HANDS[q].now.P.y - HANDS[p].now.P.y); const l = faced(i, P, _l), had = this.at || (this.at = new V3()); had.set(clamp(l.x, -6, 6), clamp(l.y + 1, 64, 78), 0); return next(e, 'smack', { k: S[0], face: i, held }); },
  };
  /* whoever is in his hand is kept in it: all the way up, and, once there, on the sides where a step would be a fall. Along his arm, by a jump or by a roll they may go */
  const _iq = new THREE.Quaternion(), keep = (p, k, up, full, free, i) => { looks(i, _o);
    if (p.dead || p.down || Grip.on) return; const h = HANDS[k]; inHand(k, place(p, _a), _b); if (!full && (p.gliding || p.mode === 'roll' || p.vel.y > 0.6 || _b.y * up > 4.5 || _b.y * up < -9 || _b.z < -2.4 || _b.z > 9 || Math.abs(_b.x) > 6)) return; if (full) _b.set(full.x, 0, full.z); let x = clamp(_b.x, -2.9, 2.75), z = clamp(_b.z, full ? -1.2 : -9, 3.2 /* (short of where its fingers begin) */); if (!full) { /* (never off it toward his face; as his other hand comes, off it any other way) */ if (free) z = _b.z; _c.set(-_o.x, 0, -_o.z).applyQuaternion(_iq.copy(h.now.q).invert()); if (free && _b.x * _c.x < 0) x = _b.x; } const slipped = !full && !free && !p.grounded && p.vel.y <= 0 && _b.y * up < 0.7 && _b.x < 4; /* (nobody slips down between his palm and his face: they are on it again) */ if (!full && !slipped && x === _b.x && z === _b.z) return; if (slipped) full = true;
    _b.set(x, up > 0 ? 1.45 : -1.45, z).applyQuaternion(h.now.q).add(h.now.P); world(_b, _b); if (full) { const B = Him.body, g = B.ground(_b.x, _b.z, _b.y + 1.2, -1e9); p.pos.set(_b.x, g > _b.y - 1.4 ? g : _b.y, _b.z); p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; p.stone = Him.no['ha' + ARMS[k].n]; if (p.gliding) p.gliding = false; } else { p.pos.x = _b.x; p.pos.z = _b.z; }
  };
  E.after = (dt, f, e, p) => {
    if (!e.awake || p.dead) return; const a = e.act; if (a && a.keep >= 0) { if (mine(a.keep) && !Grip.on) Grip.wait = Math.max(Grip.wait || 0, G.t + 0.25); /* (standing in his hand one does not take hold of its thumb) */ keep(p, a.keep, a.up, a.full, a.name === 'smack', a.face); } this_(dt, f, e, p);
  };
  /* one who comes at an eye through the air finds a hold before it */
  function this_(dt, f, e, p) { void f; if (Grip.on || on(p) || p.grounded || p.down || p.mode !== 'move' || G.t < Grip.wait || !E.glow || E.glow.what === 'wrist') return; place(p, _q); _q.y += 1.2; const i = E.glow.i, d = E.glow.what === 'eye' ? near(i, _q, _a) : browNear(i, _q, _a); if (d > 2.6) return; const B = Him.body, q = B.nearestTo(p.pos.x, p.pos.y + 1.1, p.pos.z, 3.4, (ny) => Grip.can(ny), _a); if (q && nameIs(q, 'head')) { Grip.take(p, q); E.caughtAir = (E.caughtAir || 0) + 1; } }
  const nameIs = (q, n) => Him.body.stones[Him.body.F[q.o + 18]].name === n;

  E.ACTS = {
    /* an open hand, along the floor, to where you are */
    scoop(f, e, a, dt, at, P) {
      const T = TE.scoop, k = a.k, h = HANDS[k], cx = W.on ? W.x : 0, cz = W.on ? W.z : 0; W.still = true; if (at(0)) { own(k); h.lit = 0; h.weight = false; a.P = P.clone(); a.keep = -1; a.up = 1; hear('giant_lift', world(h.now.P, _a), 0.9, 0.4); hear('giant_hum', world(h.now.P, _a), 0.9, 0.6); }
      const set = (back) => { const x = a.P.x - cx, z = a.P.z - cz, l = Math.hypot(x, z) || 1, m = clamp(l, 30, W.on ? W.two ? 82 : 74 : 86) - 1.6 - back; _d.set(x / l, 0, z / l); _a.set(cx + _d.x * m, 0, cz + _d.z * m); _a.y = (W.on ? Walk.floorAt(_a.x, _a.z) : a.g) + 1.3; };
      if (a.t < T.tell) { _b.subVectors(P, a.P).setY(0); const l = _b.length(); if (l > 1e-3) a.P.addScaledVector(_b, Math.min(l, 15 * dt) / l); a.g = floorOf(G.player); set(T.reach); if (at(0)) send(k, _a, _d, UP, T.tell * 0.85, { arc: 6, curl: 0.12 }); else { h.to.P.copy(_a); turned(_d, UP, h.to.q); } if (W.on) { if (!W.two) W.tilt = 0.5 + 0.3 * smooth(42, 70, Math.hypot(a.P.x - cx, a.P.z - cz)); } else leanTo(need(k, wristAt(k, _a, h.to.q, new V3())), 2.4); }
      if (at(T.tell)) { set(0); send(k, _a, _d, UP, T.slide, { curl: 0.12 }); if (!W.on) leanTo(need(k, wristAt(k, _a, h.to.q, new V3())), 4); hear('giant_drag', world(h.now.P, _a), 1.3, 0.6); G.cam.shake(0.25); }
      if (a.t > T.tell && a.t < T.tell + T.slide && G.fx && !G.noDraw) for (let j = 0; j < 4; j++) { world(h.now.P, _a); G.fx.soft.emit(_a.x + (Math.random() - 0.5) * 9, _a.y - 0.6, _a.z + (Math.random() - 0.5) * 9, 0, 1.5 + Math.random() * 2, 0, 1.3, 1, 0.34, 0.34, 0.35, 0.3, 0.4, 1.3, 1.4); }
      if (at(T.tell + T.slide)) { inHand(k, P, _b); const d = Math.hypot(Math.max(0, Math.abs(_b.x) - 2.5), Math.max(0, Math.abs(_b.z - 2) - 3.5)), p = G.player; if (!p.dead && (d < (a.first ? 19 : TE.scoop.take) && (a.first || P.y < h.now.P.y + 5))) return next(e, 'caught', { k, face: a.face, up: 1, first: a.first }); h.lit = 1; h.weight = true; }
      if (a.t > T.tell + T.slide) { if (mine(k)) a.on = (a.on || 0) + dt; if (a.on > 0.5) return next(e, 'caught', { k, face: a.face, up: 1 }); } if (a.t > T.tell + T.slide + T.lies) return done(f, e, k);
    },
    /* what is in his hand, lifted to his face. He looks at it. The eyes are before it */
    caught(f, e, a, dt, at, P) {
      const k = a.k, h = HANDS[k], i = a.face, p = G.player, up = a.up || (a.up = -1); W.still = true; if (at(0)) { own(k); h.lit = 0; h.weight = false; h.wide = true; E.lifts++; E.since = 0; e.last = 'caught'; if (!W.on) upright(1.5); else if (!W.two) W.tilt = 0.4; local(i, 0, TE.y, TE.z, _b); a.T = a.back ? 0.8 : clamp(h.now.P.distanceTo(_b) / TE.lift[2], TE.lift[0], TE.lift[1]); before(i, k, up, _b, 4.2, a.T, a.back ? 0 : 4); if (!a.back) { hear('giant_drag', world(h.now.P, _a), 1, 0.34); hear('giant_lift', _a, 1, 0.36); } a.from = p.pos.clone(); a.keep = -1; a.full = false; if (Grip.on) Grip.letGo(p); if (!a.back) { p.act = null; if (p.mode === 'roll' || p.mode === 'attack') p.mode = 'move'; } }
      else before(i, k, up, local(i, 0, TE.y, TE.z, _b), 4.2);
      const T = a.T, end = T + (a.first ? TE.first : TE.look);
      /* taken: drawn into the middle of the palm, and kept there till it stops */
      if (!a.back && a.t < T) { inHand(k, place(p, _b), _b); if (!a.spot) a.spot = new V3(clamp(_b.x, -1.2, 1.2), 0, clamp(_b.z, 0.4, 2)); _c.set(a.spot.x, up > 0 ? 1.45 : -1.45, a.spot.z).applyQuaternion(h.now.q).add(h.now.P); world(_c, _c); const u = smooth(0, 0.5, a.t); if (u < 1) { p.pos.lerpVectors(a.from, _c, u); p.pos.y += Math.sin(Math.PI * u) * 0.8; p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; } else { a.keep = k; a.full = a.spot; }
        /* (it has hold of you, and turns you to its face) */ if (!p.target) { looks(i, _o); const c = G.cam; c.yaw += angDelta(c.yaw, Math.atan2(_o.x, _o.z)) * (1 - Math.exp(-2.6 * dt)); c.pitch = damp(c.pitch, 0.06, 2, dt); } }
      else { a.keep = k; a.full = false; } if (at(T)) { hear('giant_hum', world(h.now.P, _a), 1.1, 0.42); h.wide = true; }
      if (E.stung[i] >= TE.stung[i]) return E.smack(e, i, aboard(k) ? k : -1);
      const is = aboard(k); if (a.t > T + 0.2 && !is) { if ((a.gone = (a.gone || 0) + dt) > 2.4 && !(Grip.on && on(p) === 'head')) return done(f, e, k); } else a.gone = 0;
      e.shake = a.t > end - TE.warn ? k : -1; if (at(end - TE.warn)) hear('giant_drag', world(h.now.P, _a), 1.2, 0.5); if (a.t > end - TE.warn) h.to.P.y += 0.22 * Math.sin(a.t * 40); if (at(end)) { if (is) shed(f, p, looks(i, _o).clone(), 0.1); return done(f, e, k); }
    },
    /* his own hand, at his own face */
    smack(f, e, a, dt, at, P) {
      const i = a.face, T = TE.smack[i], fist = i === 1, p = G.player, A = E.at, h = HANDS[a.k], L = a.n ? T.again : T.tell; W.still = true; if (a.held >= 0) { const H = HANDS[a.held]; H.wide = true; a.keep = a.held; a.up = a.up || 1; a.full = false; before(i, a.held, a.up, local(i, 0, TE.y, TE.z, _b), 4.2); }
      const s = side(i, a.k), put = (x, y, z, out) => local(i, x, y, z, out), palm = (out) => { /* its palm to his face, its fingers up and over */ local(i, 0, 0, 0, _c); local(i, -s * 0.45, 1, 0, out).sub(_c).normalize(); return out; }, toFace = () => { looks(i, _o); return _o.clone().negate(); };
      if (at(0)) { own(a.k); if (W.on && !W.two) W.tilt = 0.4; h.lit = 0; h.weight = false; h.wide = true; hear('giant_hum', world(put(0, 68, 18, _b), _b), 1.3, 0.55); hear('giant_lift', _b, 1.1, 0.5); send(a.k, put(A.x + s * 8.5, A.y + 5, 20, _b), palm(new V3()), toFace(), Math.min(0.95, L * 0.6), { curl: fist ? 1.75 : 0.1, arc: 0 }); a.p0 = P.clone(); }
      const l = faced(i, P, _l); l.y += 1;
      /* the sharp one and the worn one follow you. The blind one's fingers go over its face till they have found you, and know only of one who moves or strikes */
      if (a.t < L - T.lock) { const told = i !== 2 || a.t > 0.25 && (a.p0.distanceTo(P) > 0.05 || p.act || Grip.on); a.p0.copy(P); if (told) { const m = 1 - Math.exp(-7 * dt); A.x = lerp(A.x, clamp(l.x, -7, 7), m); A.y = lerp(A.y, clamp(l.y, 62, 80), m); } const feel = i === 2 ? smooth(0.4, 0.8, a.t) * (1 - smooth(T.feel, T.feel + 0.35, a.t)) : 0, u = smooth(0, 0.7, a.t);
        put(lerp(A.x + s * 8.5, A.x + s * 6 + 2 * Math.sin(a.t * 6), feel), A.y + lerp(5 + u, 1.5, feel), lerp(20 + 1.5 * u, 18.6, feel), _b); if (!at(0)) { h.to.P.copy(_b); turned(palm(_d), toFace(), h.to.q); h.to.curl = fist ? 1.75 : 0.1 + 0.5 * feel * (0.5 + 0.5 * Math.sin(a.t * 15)); } if (feel > 0.5 && Math.random() < dt * 6) hear('step_stone', world(_b, _b), 0.8, 0.45); }
      E.dark = Math.max(E.dark, smooth(0.15, L, a.t) * (i ? 0.3 : 1) /* (two of his faces are away from the light as it is) */); if (at(L - T.lock)) { hear('giant_drag', world(h.now.P, _b), 1.2, 0.7); mark(put(A.x, A.y, TE.z, _b), _b.y, 5, T.lock + T.fall); }
      if (at(L)) send(a.k, put(A.x, A.y - (fist ? 1 : 2.5), TE.z + (fist ? 2.6 : 1.7), _b), palm(new V3()), toFace(), T.fall, { hard: true });
      if (at(L + T.fall)) { const hit = !p.dead && !p.down && Math.hypot(l.x - A.x, l.y - A.y) < T.r && l.z < TE.z + 4.4 /* (back from his face is away from it too) */ && l.z > 6; put(A.x, A.y, TE.z, _b); boom(_b.clone(), 0.75, 0.8); E.throw_(_b, looks(i, _o), 34); E.crack(i, A.x, A.y); e.shiver = 1.4; E.jolt = 3; if (hit) { a.hit = true; e.slapped = true; if (!flag('giant:slap')) { setFlag('giant:slap'); G.hud.note('Get out from under his hand. He’ll hit himself.'); } e.swatted = (e.swatted || 0) + 1; shed(f, p, looks(i, _d).clone(), 0.22, true); }
        else { wound(f, i, TE.self * T.self * (fist ? 0.5 : 1), put(A.x, A.y, TE.z, _b)); e.owned = (e.owned || 0) + 1; a.own = true; hear('giant_wake', world(_b, _b), 1.6, 0.36); hear('giant_crack', _b, 1.8, 0.4); } }
      if (a.t > L + T.fall) { e.shiver = damp(e.shiver, 0, 2.4, dt); E.dark = damp(E.dark, 0, 5, dt); }
      if (a.t > L + T.fall + (fist && !a.n ? 0.15 : 0.7)) { E.dark = 0; if (fist && !a.n && !a.hit) { const o = pair(i).find((k) => k !== a.k && k !== a.held); return next(e, 'smack', { ...a, k: o ?? a.k, n: 1, own: a.own }); } if (!a.own) return done(f, e, a.k);
        /* he has struck himself. Whoever is still up there has his brow before them; to whoever has gone down, he comes down */
        if (!W.two && !(p.airT > 0.6 && !Grip.on) && (aboard(a.held) || on(p) === 'head')) return next(e, 'hang', { k: aboard(a.held) ? a.held : -1, face: i, up: a.up, let: a.k }); return next(e, W.on ? W.two ? 'down3' : 'down2' : 'down', { k: a.k, face: i, self: true }); }
    },
    /* his head hangs, and what is written over his brow is lit */
    hang(f, e, a, dt, at, P) {
      const i = a.face, k = a.k; W.still = true; if (at(0)) { K.letGo(a.let); if (W.on) own(a.let); hear('giant_hum', world(browAt(i, 0, _b), _b), 1.2, 0.34); } looks(i, _o); heads.want = a.t < TE.hang ? TE.nod : 0; heads.wantB = Math.atan2(_o.x, _o.z); if (at(0)) heads.nodB = heads.wantB; heads.rate = 2.6; e.brow[i] = a.t < TE.hang ? 1 : 0;
      if (k >= 0) { if (a.t < 1.6 && !Grip.on) Grip.wait = Math.max(Grip.wait || 0, G.t + 0.2); /* (nor does one take hold of the face as it comes down to them) */ a.keep = k; HANDS[k].wide = true; if (at(0)) { inHand(k, place(G.player, _a), _b); a.spot = new V3(clamp(_b.x, 1.2, 2.7), 0, clamp(_b.z, -0.5, 2.6)); a.from = G.player.pos.clone(); if (Grip.on) Grip.letGo(G.player); }
        /* (the hand brings them to it: for a second they are held in the middle of it) */ const p = G.player; a.full = a.t < 1.15 && !p.down ? a.spot : false; if (a.full && a.t < 0.35) { a.keep = -1; _c.set(a.spot.x, a.up > 0 ? 1.45 : -1.45, a.spot.z).applyQuaternion(HANDS[k].now.q).add(HANDS[k].now.P); world(_c, _c); p.pos.lerpVectors(a.from, _c, smooth(0, 0.35, a.t)); p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; if (p.mode === 'mantle' || p.mode === 'roll') p.mode = 'move'; }
        browAt(i, 0, _b); local(i, 0, TE.y, TE.z, _d); _b.lerp(_d, a.t < TE.hang ? 1 - smooth(0.2, 1.1, a.t) : smooth(TE.hang, TE.hang + 0.9, a.t)); before(i, k, a.up, _b.clone(), 4.4); }
      /* (one who has come off him while he hung there finds him come down after them) */
      if (a.t > 1 && a.t < TE.hang - 2 && !(e.browed > G.t - 1.5) && !on(G.player) && G.player.grounded && P.y < 22) { heads.want = 0; return next(e, W.on ? 'down2' : 'down', { k: k >= 0 ? k : a.let ?? pair(i)[0], face: i, self: true }); }
      if (a.t > TE.hang + 0.9) { heads.want = 0; if (k >= 0 && aboard(k)) return next(e, 'caught', { k, face: i, up: a.up, back: true }); return done(f, e, k); }
    },
  };

  // ---- what is seen and heard of it, once a step
  let beat = 0;
  E.tick = (dt, f, e, P) => {
    void f; if (e.awake && !e.over && !(e.act && /^(dark|rise|sink)/.test(e.act.name))) E.sinceT += on(G.player) === 'head' || Grip.on && place(G.player, _q).y > 60 ? dt : -Math.min(E.sinceT, dt * 2); for (let i = 0; i < 3; i++) if (e.act && e.act.name !== 'caught' && !E.UPS.has(e.act.name) && E.stung[i] >= TE.stung[i] && !/^(down|dark|rise|sink|last|mends|fell|taken)/.test(e.act.name) && e.act.t < 0.05) E.smack(e, i, -1);
    /* one who has got up on to a hand of his that is down is lifted by it */
    { const n = on(G.player), k = n.startsWith('ha') || n.startsWith('fi') ? ARMS.findIndex((A) => n.endsWith(A.n)) : -1; if (k >= 0 && !HANDS[k].dead && HANDS[k].weight && !e.over && !(e.act && /^(caught|smack|hang|scoop|down|dark|rise|sink)/.test(e.act.name)) && pair(e.face).includes(k)) { if ((E.hold += dt) > 0.8) { E.hold = 0; for (const h of HANDS) { h.lit = 0; h.weight = false; } e.listens = false; next(e, 'caught', { k, face: e.face, up: -1 }); } } else E.hold = 0; }
    if (!e.act && !e.over && E.stung[e.face] >= TE.stung[e.face]) E.smack(e, e.face, -1);
    { const a = e.act, n = !a || e.over ? 0 : a.name === 'smack' ? 12 : a.name === 'hang' ? 7.5 : a.name === 'caught' ? 7.5 : 0, w = G.cam.wide || 0; G.cam.wide = Math.abs(w - n) < 0.02 ? n : damp(w, n, 3, dt); }
    const g = E.pick(e, P), t = G.t, pulse = 0.5 - 0.5 * Math.cos(t * TAU / 1.7); if (Math.floor(t / 1.7) !== beat) { beat = Math.floor(t / 1.7); if (g) { const at = g.what === 'eye' ? local(g.i, 0, TE.y, TE.z, _a) : g.what === 'brow' ? browAt(g.i, 0, _a) : _a.copy(HANDS[g.i].band); if (at.distanceTo(P) < 45) hear('giant_light', world(at, _a), 0.32, 0.5); } }
    for (let i = 0; i < 3; i++) { const can = E.can(e, i), way = i === 2 ? (G.t - E.wide[i] < 7 ? 1 : 0.3) : i === 1 ? 0.72 : 1, lit = e.awake && !e.out[i] && Him.awake[i] && (!e.over || e.beaten); E.open[i] = damp(E.open[i], !lit ? 0 : can ? way : e.beaten && i === e.face ? 0.35 : 0, can ? 5 : 14, dt); E.hurt[i] = damp(E.hurt[i], 0, 5, dt); LIT.uBrow.value[i] = damp(LIT.uBrow.value[i], g && g.what === 'brow' && g.i === i ? 0.65 + 1.1 * pulse : 0, 7, dt); if (e.act && e.act.name === 'mends') continue; if (!e.beaten) LIT.uEye.value[i] = Math.min(LIT.uEye.value[i], Math.max(0, E.open[i] - 0.5) * 2.4); }
    for (let k = 0; k < 6; k++) LIT.uWrist.value[k] = damp(LIT.uWrist.value[k], g && g.what === 'wrist' && g.i === k ? 0.6 + 1.0 * pulse : 0, 7, dt);
    if (E.jolt > 0.01) { E.jolt = damp(E.jolt, 0, 7, dt); heads.nod -= E.jolt * dt * 0.35; } if (!(e.act && e.act.name === 'smack')) E.dark = damp(E.dark, 0, 5, dt); E.shade(E.dark); E.fly(dt); E.show(dt, e);
    if (E.mesh) { const m = E.mesh, u = E.U; m.visible = G.zone === HERE.zone && (e.awake && !e.over || e.beaten && !(e.gone > 0.9)); if (m.parent !== Him.mesh.parent && Him.mesh.parent) Him.mesh.parent.add(m, E.chips); E.chips.visible = m.visible; m.matrix.copy(Him.body.bones[Him.no.head].matrixWorld); m.matrixWorldNeedsUpdate = true;
      for (let i = 0; i < 3; i++) { const l = faced(i, P, _l), d = Math.hypot(l.x, l.y + 1.2 - TE.y, l.z - TE.z) || 1; u.uLook.value[i].lerp(_v2.set(clamp(l.x / d * 1.2, -0.5, 0.5), clamp((l.y + 1.2 - TE.y) / d * 1.2, -0.4, 0.4)), 1 - Math.exp(-5 * dt)); u.uOpen.value[i] = E.open[i]; const lit = g && g.what === 'eye' && g.i === i; u.uGlow.value[i] = damp(u.uGlow.value[i], (lit ? 0.75 + 0.9 * pulse : i === e.face ? 0.4 : 0.22) * (e.beaten ? 0.3 * (1 - (e.gone || 0)) : 1), 8, dt); u.uHurt.value[i] = E.hurt[i]; } }
  };
  const _v2 = new THREE.Vector2();
  /* the light goes, as his hand comes between you and it */
  E.shade = (k) => { const it = G.sky && G.sky.interior, L = E.light; if (L && (L.it !== it || k < 0.004)) { L.it.keyI = L.key; L.it.ambI = L.amb; E.light = null; } if (k >= 0.004 && it) { if (!E.light) E.light = { it, key: it.keyI, amb: it.ambI }; it.keyI = E.light.key * (1 - 0.42 * k); it.ambI = E.light.amb * (1 - 0.2 * k); } };

  // ---- the eyes as they are drawn: his own stone, there, lit; and what is thrown from it and broken in it
  const heads_ = () => Him.body.stones[Him.no.head].p;
  let skin = null; const faces = () => { if (skin) return skin; const P = heads_(); skin = [[], [], []]; for (let k = 0; k < P.length; k += 9) for (let i = 0; i < 3; i++) { const a = i * A3, c = Math.cos(a), s = Math.sin(a); let ok = true; const q = []; for (let j = 0; j < 9; j += 3) { const X = P[k + j] * c - P[k + j + 2] * s, Y = P[k + j + 1], Z = P[k + j] * s + P[k + j + 2] * c; if (Math.abs(X) > 11.5 || Y < 58 || Y > 86 || Z < 9) { ok = false; break; } q.push(X, Y, Z); } if (ok && (q[3] - q[0]) * (q[7] - q[1]) - (q[4] - q[1]) * (q[6] - q[0]) > 1e-6) skin[i].push(q); } return skin; };
  E.build = () => {
    if (E.mesh || !Him.body || G.headless) return; const pos = [], uv = [], id = []; faces().forEach((L, i) => { const a = i * A3, c = Math.cos(a), s = Math.sin(a); for (const q of L) for (const e of [-1, 1]) { const m = (q[0] + q[3] + q[6]) / 3 - e * TE.x, n = (q[1] + q[4] + q[7]) / 3 - TE.y; if (Math.abs(m) > 3 || Math.abs(n) > 2.7) continue; for (let j = 0; j < 9; j += 3) { const z = q[j + 2] + 0.07; pos.push(q[j] * c + z * s, q[j + 1], -q[j] * s + z * c); uv.push((q[j] - e * TE.x) / 2.3, (q[j + 1] - TE.y) / 1.75); id.push(i); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(id, 1)); g.boundingSphere = new THREE.Sphere(new V3(0, 70, 0), 24);
    E.U = { uOpen: { value: [0, 0, 0] }, uGlow: { value: [0, 0, 0] }, uHurt: { value: [0, 0, 0] }, uLook: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] } };
    const m = new THREE.ShaderMaterial({ uniforms: E.U, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float aI; varying vec2 vE; varying float vI; void main() { vE = uv; vI = aI; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`varying vec2 vE; varying float vI; uniform float uOpen[3]; uniform float uGlow[3]; uniform float uHurt[3]; uniform vec2 uLook[3];
        void main() { int i = int(vI + 0.5); float o = uOpen[i], k = uGlow[i], h = uHurt[i], w = 1.0 - vE.x * vE.x; if (w <= 0.0 || o < 0.03) discard; float lim = o * w, y = abs(vE.y), px = fwidth(vE.y) + 0.004; if (y > lim) discard;
          vec2 q = (vE - uLook[i] * vec2(1.0, o)) * vec2(1.3, 1.0); float r = length(q), a = atan(q.y, q.x), rays = 0.75 + 0.25 * sin(a * 23.0 + 3.0 * sin(a * 5.0)), iris = 1.0 - smoothstep(0.56, 0.62, r), pup = 1.0 - smoothstep(0.17, 0.23, length(q * vec2(1.7, 0.75))), rim = smoothstep(0.44, 0.58, r) * iris;
          float lid = lim - y, vn = abs(sin(vE.y * 9.0 + 2.6 * sin(vE.x * 5.0 + vE.y * 3.0)) + 0.35 * sin(vE.x * 17.0 + vE.y * 11.0)), vein = (1.0 - smoothstep(0.03, 0.13 + px * 6.0, vn)) * smoothstep(0.6, 0.72, r) * smoothstep(1.75, 0.7, r);
          float ball = 1.0 - 0.5 * dot(vE * vec2(0.85, 0.75), vE * vec2(0.85, 0.75)), up = smoothstep(0.55, 0.0, lim - vE.y);
          vec3 c = mix(vec3(0.62, 0.36, 0.15) * (0.55 - 0.24 * abs(vE.x)), mix(vec3(0.42, 0.13, 0.02), vec3(1.0, 0.52, 0.12), smoothstep(0.6, 0.2, r)) * (0.55 + 1.35 * rays * rays), iris); c = mix(c, vec3(0.95, 0.5, 0.13), vein * 0.8); c *= max(ball, 0.25) * (1.0 - 0.8 * rim) * (1.0 - 0.6 * up); c = mix(c, vec3(0.05, 0.015, 0.004), pup);
          vec2 hl = (q - vec2(-0.24, 0.27)) * vec2(1.0, 1.5); c += vec3(1.5, 1.35, 1.1) * (smoothstep(0.17, 0.08, length(hl)) + 0.35 * smoothstep(0.09, 0.04, length(q - vec2(0.24, -0.2)))) * step(0.3, o) / max(k * 1.9, 0.3); c *= k * 1.9; c += h * vec3(3.2, 2.2, 1.3); c *= 0.12 + 0.88 * smoothstep(0.0, 0.26, lid); gl_FragColor = vec4(max(c, vec3(0.0)), 1.0); }` });
    E.hands(); E.mesh = new THREE.Mesh(g, m); E.mesh.name = 'titan-eyes'; E.mesh.matrixAutoUpdate = false; E.mesh.frustumCulled = false; const cg = new THREE.TetrahedronGeometry(0.13, 0); E.chips = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: 0x6a7079, flatShading: true, side: THREE.DoubleSide }), 64); E.chips.frustumCulled = false; E.chips.name = 'titan-chips'; E.chips.count = 0;
  };
  /* HIS HANDS, IN THIS FIGHT. The hand that is about to come down on his own face is seen by its own light: gold in the cracks of it, and a rim to its fingers, brightest just before it falls (`uPalm`, a number a
     stone), and lights the face it is coming to (`uHandAt`). What of him stands between the eye and the player is let through round them (`uHole`, in metres; never what is under their feet). And the ends of his thumbs and fingers, cut square, are rounded */
  E.H = { uPalm: { value: new Float32Array(32) }, uHole: { value: 0 }, uWays: { value: 1 }, uHandAt: { value: new THREE.Vector4() } };
  E.hands = () => {
    const M = Him.mesh, m = M.material, was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + ':hands'; m.onBeforeCompile = (sh, r) => {
      was(sh, r); Object.assign(sh.uniforms, E.H);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPalm[32]; varying float vPalm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPalm = uPalm[int(skinIndex.x + 0.5)];');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPalm; uniform float uHole; uniform float uWays; uniform vec4 uHandAt;').replace('#include <color_fragment>', `if (uHole > 0.05 && vWPos.y > uPlayer.y + 0.3) { vec3 pv = (viewMatrix * vec4(uPlayer + vec3(0.0, 1.1, 0.0), 1.0)).xyz, fp = -vViewPosition; float t = dot(fp, pv) / dot(pv, pv); if (t > 0.0 && (1.0 - t) * length(pv) > 0.8) { float d = length(fp / t - pv), q = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (d < uHole * (0.8 + 0.3 * q)) discard; } }
        #include <color_fragment>`).replace('(1.0 - vWay) * 8.0', '(1.0 - vWay * uWays) * 8.0').replace('outgoingLight += kGlow;', `outgoingLight += kGlow; if (uHandAt.w > 0.01) { vec3 to_ = (viewMatrix * vec4(uHandAt.xyz, 1.0)).xyz + vViewPosition; float d2 = dot(to_, to_); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.66, 0.3) * uHandAt.w * max(dot(normal, to_ / sqrt(d2 + 0.01)) * 0.75 + 0.25, 0.0) / (1.0 + d2 / 40.0); } if (vPalm > 0.01) { vec3 an = abs(vRN); vec2 uv = an.y > 0.6 ? vRest.xz : (an.x > an.z ? vRest.zy : vRest.xy); uv += 1.6 * (texture2D(noiseTex, uv * 0.05).rg - 0.5); float a1 = abs(texture2D(noiseTex, uv * 0.034 + 0.2).r - 0.5), a2 = abs(texture2D(noiseTex, uv * 0.071 + 0.6).g - 0.5), w = 0.007 + 0.009 * vPalm, px = min(fwidth(a1), 0.02) + 0.002, vein_ = max(1.0 - smoothstep(w, w + px + 0.01, a1), 0.7 * (1.0 - smoothstep(w * 0.7, w * 0.7 + min(fwidth(a2), 0.02) + 0.01, a2))), soft_ = 1.0 - smoothstep(0.0, 0.11, a1);
          float rim_ = pow(max(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0), 2.6); outgoingLight += vPalm * (vec3(1.0, 0.62, 0.22) * (1.9 * vein_ + 0.1 * soft_) + vec3(0.95, 0.68, 0.38) * 0.6 * rim_); }`);
    }; m.needsUpdate = true;
    /* the rounded ends: a dome on each flat end, of the same stone, moved by the same bone */
    const P = [], N = [], K = [], S = []; ARMS.forEach((A, k) => { for (const w of ['ha', 'fi']) {
      const no = Him.no[w + A.n], q = Him.body.stones[no].p, T = []; for (let o = 0; o < q.length; o += 9) { const a = new V3(q[o], q[o + 1], q[o + 2]), b = new V3(q[o + 3], q[o + 4], q[o + 5]), c = new V3(q[o + 6], q[o + 7], q[o + 8]), n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length(), m2 = a.clone().add(b).add(c).divideScalar(3), out = m2.clone().sub(A.palm).setY(0), far = out.length(); if (area < 0.02 || far < (w === 'ha' ? 6.3 : 7.2)) continue; n.divideScalar(area); if (n.dot(out.normalize()) < 0.6) continue; T.push({ v: [a, b, c], n: n.multiplyScalar(area), g: T.length }); }
      const near = (x, y) => x.v.some((u) => y.v.some((v) => u.distanceTo(v) < 0.12)); for (let go = true; go;) { go = false; for (const x of T) for (const y of T) if (x.g !== y.g && near(x, y)) { const lo = Math.min(x.g, y.g), hi = Math.max(x.g, y.g); for (const z of T) if (z.g === hi) z.g = lo; go = true; } }
      for (const id of new Set(T.map((t) => t.g))) {
        const G2 = T.filter((t) => t.g === id), n = new V3(), c = new V3(), V = G2.flatMap((t) => t.v); for (const t of G2) n.add(t.n); if (n.length() < 0.5) continue; n.normalize(); for (const v of V) c.add(v); c.divideScalar(V.length); const u = new V3(0, 1, 0).addScaledVector(n, -n.y).normalize(), r = new V3().crossVectors(u, n), F = V.map((v) => { const d = v.clone().sub(c); return [d.dot(r), d.dot(u), d.dot(n)]; }), M2 = 18, edge = [];
        for (let j = 0; j < M2; j++) { const a = j / M2 * TAU, x = Math.cos(a), y = Math.sin(a); let best = 0; for (let i = 0; i < F.length; i++) for (let l = 0; l < F.length; l++) { const p = F[i], e = F[l], dx = e[0] - p[0], dy = e[1] - p[1], D = x * dy - y * dx; if (Math.abs(D) < 1e-6) continue; const s2 = (p[0] * dy - p[1] * dx) / D, t2 = (p[0] * y - p[1] * x) / D; if (t2 >= 0 && t2 <= 1 && s2 > best) best = s2; } edge.push(best); }
        const R = edge.reduce((a, b) => a + b, 0) / M2, base = F.reduce((a, b) => a + b[2], 0) / F.length, rings = [1, 0.94, 0.78, 0.5, 0].map((q2) => edge.map((e, j) => { const a = j / M2 * TAU, h = Math.sqrt(1 - q2 * q2); return [c.clone().addScaledVector(r, Math.cos(a) * e * q2).addScaledVector(u, Math.sin(a) * e * q2).addScaledVector(n, base - 0.1 + h * R * 0.75), r.clone().multiplyScalar(Math.cos(a) * q2).addScaledVector(u, Math.sin(a) * q2).addScaledVector(n, h * 1.2 + 0.1).normalize()]; }));
        for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < M2; j++) { const l = (j + 1) % M2, a = rings[i][j], b = rings[i][l], d = rings[i + 1][l], e = rings[i + 1][j]; for (const x of [a, b, d, a, d, e]) { P.push(x[0].x, x[0].y, x[0].z); N.push(x[1].x, x[1].y, x[1].z); K.push(0.85, 0.5, 0.2); S.push(no, 0, 0, 0); } }
      } } });
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('aK', f(K, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S, 4)); g.setAttribute('skinWeight', f(S.map((v, i) => i % 4 ? 0 : 1), 4));
    const c = E.caps = new THREE.SkinnedMesh(g, m); c.bind(M.skeleton, new THREE.Matrix4()); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.name = 'titan-tips'; M.add(c);
  };
  /* once a step: which hand is lit, and how wide the eye sees through him */
  E.show = (dt, e) => {
    const a = e.act, sm = a && a.name === 'smack' && !e.over, v = E.H.uPalm.value; ARMS.forEach((A, k) => { const T = TE.smack[a && a.face >= 0 ? a.face : 0], L = sm ? a.n ? T.again : T.tell : 1, to = sm && a.k === k ? a.t < L + T.fall ? 0.22 + 1.25 * smooth(L * 0.25, L, a.t) ** 2 : 0 : 0, n = Him.no['ha' + A.n], x = damp(v[n], to, to > v[n] ? 12 : 3.5, dt); v[n] = v[Him.no['fi' + A.n]] = x < 0.004 ? 0 : x; });
    { const o = E.H.uHandAt.value; if (sm) { world(HANDS[a.k].now.P, _s); o.set(_s.x, _s.y, _s.z, v[Him.no['ha' + ARMS[a.k].n]] * 1.8); } else if (a && a.name === 'caught' && !e.over) { /* (and his own eyes light the face they are in) */ world(local(a.face, 0, TE.y - 1, TE.z + 7, _s), _s); if (o.w < 0.02) o.set(_s.x, _s.y, _s.z, 0.02); else { o.x = _s.x; o.y = _s.y; o.z = _s.z; } o.w = damp(o.w, 0.6 * E.open[a.face] ** 0.5, 3, dt); } else o.w = damp(o.w, 0, 4, dt); }
    /* (the ways up him are out while one is before his face: one thing glows at a time, and it is the thing to hit) */ const there = !e.over && (sm || a && /^(caught|hang)$/.test(a.name)); E.H.uWays.value = damp(E.H.uWays.value, there ? 0 : 1, 3, dt); Him.seen = there;
    E.H.uHole.value = damp(E.H.uHole.value, sm ? 2.7 : a && /^(caught|hang)$/.test(a.name) ? 1.3 : 0, 6, dt);
  };
  const bits = []; let cracks = [];
  /* chips off him, at a place (his metres), out the way it looks */
  E.throw_ = (P, o, n) => { if (G.headless) return; world(P, _s); if (G.fx) { G.fx.burst(_s, [2.6, 1.7, 0.6], n * 2, 8, 0.16); if (!G.noDraw) for (let j = 0; j < n; j++) G.fx.soft.emit(_s.x, _s.y, _s.z, o.x * 4 + (Math.random() - 0.5) * 6, Math.random() * 3, o.z * 4 + (Math.random() - 0.5) * 6, 1.1, 0.8, 0.34, 0.34, 0.36, 0.3, 0.4, 1.2, 1.2); } for (let j = 0; j < n; j++) { if (bits.length >= 64) bits.shift(); bits.push({ p: _s.clone(), v: new V3(o.x * (3 + Math.random() * 6) + (Math.random() - 0.5) * 8, 1 + Math.random() * 6, o.z * (3 + Math.random() * 6) + (Math.random() - 0.5) * 8), r: Math.random() * 6, s: 0.35 + Math.random() * (n > 20 ? 1.6 : 0.7), t: 0 }); } };
  const _qt = new THREE.Quaternion(), _mm = new THREE.Matrix4(), _ax = new V3(0.5, 0.7, 0.5).normalize(); E.fly = (dt) => { if (!E.chips) return; for (let j = bits.length - 1; j >= 0; j--) { const b = bits[j]; b.t += dt; b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); if (b.t > 3.2 || b.p.y < HERE.floor) bits.splice(j, 1); } E.chips.count = bits.length; if (!bits.length) return; bits.forEach((b, j) => { _qt.setFromAxisAngle(_ax, b.r + b.t * 7); E.chips.setMatrixAt(j, _mm.compose(b.p, _qt, _s.set(b.s, b.s * 0.55, b.s * 1.3))); }); E.chips.instanceMatrix.needsUpdate = true; };
  E.wipe = () => { for (const c of cracks) { c.parent && c.parent.remove(c); c.geometry.dispose(); } cracks = []; };
  /* his face, broken where he struck it: lines out from there, laid on the stone as it is */
  let mats = null; E.crack = (i, x0, y0) => {
    if (!E.mesh) return; const L = faces()[i].filter((q) => Math.abs(q[0] - x0) < 9 && Math.abs(q[1] - y0) < 9), R = rng('crack:' + i + ':' + cracks.length), a0 = i * A3, c = Math.cos(a0), s = Math.sin(a0);
    const z = (x, y) => { let b = -1; for (const q of L) { const d = (q[4] - q[7]) * (q[0] - q[6]) + (q[6] - q[3]) * (q[1] - q[7]), u = ((q[4] - q[7]) * (x - q[6]) + (q[6] - q[3]) * (y - q[7])) / d, v = ((q[7] - q[1]) * (x - q[6]) + (q[0] - q[6]) * (y - q[7])) / d; if (u < 0 || v < 0 || u + v > 1) continue; b = Math.max(b, u * q[2] + v * q[5] + (1 - u - v) * q[8]); } return b; };
    const rib = [[], []]; for (let n = 0; n < 9; n++) { let a = n / 9 * TAU + R() * 0.5, x = x0, y = y0; const N = 5 + Math.floor(R() * 6); let last = null; for (let j = 0; j <= N; j++) { const zz = z(x, y); if (zz < 0) break; const k = 1 - j / (N + 0.5), nx = -Math.sin(a), ny = Math.cos(a), row = [0.3, 0.1].map((w, m) => [-1, 1].map((e) => { const X = x + nx * e * w * k, Y = y + ny * e * w * k, Z = zz + 0.1 + 0.03 * m; return [X * c + Z * s, Y, -X * s + Z * c]; })); if (last) row.forEach((r, m) => rib[m].push(...last[m][0], ...last[m][1], ...r[0], ...r[0], ...last[m][1], ...r[1])); last = row; a += (R() - 0.5) * 1.3; const st = 0.55 + R() * 0.35; x += Math.cos(a) * st; y += Math.sin(a) * st; } }
    mats = mats || [new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.36), side: THREE.DoubleSide })]; rib.forEach((r, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r, 3)); const q = new THREE.Mesh(g, mats[m]); q.frustumCulled = false; E.mesh.add(q); cracks.push(q); });
  };
  return E;
}
