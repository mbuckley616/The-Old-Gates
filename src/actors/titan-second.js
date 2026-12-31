/* global THREE */
// The giant's fight, its second part (Session 4036): out of the floor, and on his hands. The page is docs/devlog/4036.md; how he goes is titan-walk.js; the first part, and all that the two share, is titan-fight.js, which hands it over as `K`.
//   One face is out and is behind him, its arms dragging. The two that are left have a front hand and a back one each. While he strikes with one he stands on three, and a wrist folded brings all of him down.
//   His steps are blows. The shoulder over the next hand drops and dust runs from its palm before it lifts.
//     STAMP  (the sharp one)  the hand hangs over you and follows, as the palm did.     RAKE (the sharp one)  it comes down behind you, and he drags it home: to the side.
//     POUND  (the worn one)   two fists, a ring from each, and the second is stuck.
//     HARK   (the blind one)  he stops, and listens through all four hands. Every wrist is lit. Struck, or hearing you run, he stamps where he heard it.
//     DROP   on one who is under him: he heaves up, and lets go.      CHARGE  at one far off: he rears, and comes. Out of his line.
import { G } from '../game/ctx.js';
import { A3, ARMS, HERE, Him, LIT } from './titan.js';
import * as Walk from './titan-walk.js';
import { angDelta, clamp, damp, lerp, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, W = Walk.W, _a = new V3(), _b = new V3(), _p = new V3(), _d = new V3(), UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0);
export const T2 = {
  need: 130, near: 26, far: 80, reach: [26, 71], half: 1.0, gap: [0.7, 1.4],
  rise: { hands: 1.6, tear: 3.6, out: 8 }, stamp: { up: 25, tell: 2.4, heard: 1.4, lock: 1.02 /* how long before it falls it stops following: measured, by one who sees it a quarter of a second late and runs */, fall: 0.26, lies: 4.4, follow: 13, lead: 0.4 }, rake: { tell: 1.7, past: 13, fall: 0.25, wait: 0.75, secs: 1.0, lies: 3.2 },
  pound: { first: 2.35, second: 4.2, lock: 1.2, fall: 0.24, stuck: 5.6 }, hark: { secs: 9, heard: 0.5 }, drop: { tell: 2.25, fall: 0.3, r: 16, lies: 3.6 }, charge: { tell: 1.9, lock: 0.7, secs: 2.3, v: 17, pace: 1.9, wide: 12, lies: 5.4 }, down: { fall: 1.2, lies: 12, up: 2.4 },
};
export function second(K) {
  const { HANDS, chest, heads, TF, send, turned, hear, world, place, on, boom, lands, under, ringFrom, mark, next, R, browAt, headAt, lean, hurl, wound, polar, bear } = K;
  const no = { unblockable: true, parry: false, big: true, heavy: true }, STEP = { ...no, name: 'ti_step', dmg: 0.95, post: 2, stop: 0.1 }, STAMP = { ...no, name: 'ti_stamp', dmg: 1.45, post: 3, stop: 0.14 }, RAKE = { ...no, name: 'ti_rake', dmg: 1.2, post: 3, stop: 0.12 }, POUND = { ...no, name: 'ti_pound', dmg: 1.6, post: 3, stop: 0.16 }, BELLY = { ...no, name: 'ti_drop', dmg: 1.6, post: 3, stop: 0.16 }, RUN = { ...no, name: 'ti_run', dmg: 1.4, post: 3, stop: 0.14 };
  const KNOCK = { fling: 9, up: 5, lie: 0.7, rise: 0.9 }, hand = (k) => W.hands.find((h) => h.k === k), front = (i) => W.hands.find((h) => h.front && ARMS[h.k].i === i).k, bounds = Walk.free;
  const take = (k) => { const h = hand(k); h.own = true; h.up = false; HANDS[k].weight = false; HANDS[k].lit = 0; };
  /* a hand given back to the walk: it is where it lies, and is the next to be lifted */
  const give = (k) => { const h = hand(k), H = HANDS[k]; if (!h || !h.own) return; h.own = false; h.P.copy(H.now.P); h.P.y -= 2.1; h.dir = Math.atan2(h.P.x - W.x, h.P.z - W.z); W.beat = Math.ceil(W.beat / 4) * 4 + h.i - 0.35; };
  /* where on the floor he can put a hand, for one who is there: before him, and not under his own chest */
  const aim = (P, out) => { const x = P.x - W.x, z = P.z - W.z, l = clamp(Math.hypot(x, z), ...T2.reach), b = W.dir + clamp(angDelta(W.dir, Math.atan2(x, z)), -T2.half, T2.half); return bounds(out.set(W.x + Math.sin(b) * l, P.y, W.z + Math.cos(b) * l)); };
  const floorY = (P) => Walk.floorAt(P.x, P.z), way = (P, out) => out.set(P.x - W.x, 0, P.z - W.z).normalize(), reachOut = (P) => { W.tilt = 0.5 + 0.3 * smooth(42, 70, Math.hypot(P.x - W.x, P.z - W.z)); };
  const lies = (k, lit = 1) => { HANDS[k].lit = lit; HANDS[k].weight = true; };

  const ACTS = {
    /* four hands on what he broke, and he pulls. The stone of his waist gives, not he: the writing along it goes out, and it breaks as rock does */
    rise(f, e, a, dt, at) {
      const T = T2.rise, gone = e.out.indexOf(true), dir = gone * A3 + Math.PI;
      if (at(0)) { W.sunk = 0; Walk.begin(gone, 0, 0, dir); W.on = false; W.y = 20; for (const h of W.hands) { send(h.k, _a.copy(h.P).setY(h.P.y + 2.1), _b.set(Math.sin(h.dir), 0, Math.cos(h.dir)), DOWN, T.hands - 0.1 * h.i, { curl: 0.1, arc: 10 }); } hear('giant_lift', world(_a.set(0, 50, 0), _b), 1.5, 0.3); }
      if (a.t < T.tear) K.leanTo({ x: Math.sin(dir) * Walk.GO.tilt, z: Math.cos(dir) * Walk.GO.tilt, tw: 0 }, 1.7); for (const h of W.hands) if (at(T.hands - 0.1 * h.i)) boom(HANDS[h.k].now.P, 0.7);
      const u = sat((a.t - T.hands) / (T.tear - T.hands)); LIT.uBreak.value = smooth(0.1, 1, u); if (a.t < T.tear) { e.shiver = 0.1 + 1.2 * u * u; if (at(2)) hear('giant_hum', world(_a.set(0, 40, 0), _b), 1.4, 0.32); if (at(2.4) || at(3)) hear('giant_crack', world(_a.set(0, 24, 0), _b), 1.4, 0.45); dust(20 * u * dt * 60 * 0.3, 0, 23, 0, 19); }
      if (at(T.tear)) { e.shiver = 0; W.on = true; W.y = 20; W.dipV = -4; e.awake = true; for (const n of ['giant_burst', 'giant_crack', 'giant_fall']) hear(n, world(_a.set(0, 24, 0), _b), 1.8, 0.4); G.cam.shake(0.95); dust(160, 0, 22, 0, 20); for (let i = 0; i < 11; i++) { const r = R(e, f, 'chip' + i), b = i / 11 * Math.PI * 2 + r(), q = 52 + 26 * r(); hurl(e, polar(19, b, 22, new V3()), polar(q, b, 0, new V3()), true); } }
      if (a.t > T.tear) { W.sunk = smooth(T.tear, T.tear + 3.4, a.t); W.want = dir; W.fast = 9; W.stand = false; if (at(T.tear + 1.2) || at(T.tear + 2.6)) { hear('giant_slam', world(_a.set(0, 6, 0), _b), 1.3, 0.4); G.cam.shake(0.5); dust(60, 0, 10, 0, 44); } }
      if (a.t > T.out) { W.sunk = 1; for (let k = 0; k < 6; k++) { HANDS[k].took = 0; HANDS[k].need = T2.need; } e.got = e.out.map((o) => (o ? -1 : 0)); return done(f, e); }
    },
    stamp(f, e, a, dt, at, P) {
      const T = T2.stamp, k = a.k, h = HANDS[k], blind = a.face === 2, tell = a.quick ? T.heard : T.tell, lock = T.lock; if (at(0)) { take(k); a.P = aim(blind ? e.heardAt : P, new V3()); send(k, _a.copy(a.P).setY(floorY(a.P) + T.up), way(a.P, new V3()), DOWN, tell * 0.62, { curl: 0.1, arc: 5 }); hear('giant_lift', world(h.now.P, _a), 1.1, 0.34); }
      if (a.t < tell - lock) { const Q = aim(blind ? e.heardAt : _b.copy(P).addScaledVector(G.player.vel, T.lead).setY(P.y), new V3()); _a.subVectors(Q, a.P).setY(0); const l = _a.length(); if (l > 1e-3) a.P.addScaledVector(_a, Math.min(l, T.follow * dt * (a.t < 1 ? 2.5 : 1)) / l); a.g = floorY(a.P); h.to.P.set(a.P.x, a.g + T.up, a.P.z); turned(way(a.P, _d), DOWN, h.to.q); reachOut(a.P); }
      if (at(tell - lock)) { hear('giant_hum', world(h.now.P, _a), 0.8, 0.5); mark(a.P, a.g, 5.6, lock + T.fall); } if (at(tell)) send(k, _a.set(a.P.x, a.g + 2.1, a.P.z), null, null, T.fall, { hard: true });
      if (at(tell + T.fall)) { boom(h.now.P, 1); under(f, k, STAMP); W.dipV -= 8; lies(k); } if (a.t > tell + T.fall + T.lies + (blind ? 1.2 : 0)) return done(f, e);
    },
    /* it comes down behind you: that is the sign, and then he drags it home */
    rake(f, e, a, dt, at, P) {
      const T = T2.rake, k = a.k, h = HANDS[k], end = T.tell + T.fall + T.wait; if (at(0)) { take(k); a.P = new V3(); hear('giant_lift', world(h.now.P, _a), 1.1, 0.38); send(k, _a.copy(h.now.P).setY(34), null, null, T.tell * 0.7, { curl: 0.5, arc: 4 }); }
      if (a.t < T.tell - 0.4) { aim(P, a.P); way(a.P, _d); a.P.addScaledVector(_d, T.past); const l = Math.hypot(a.P.x - W.x, a.P.z - W.z); if (l > 76) { a.P.x = W.x + (a.P.x - W.x) * 76 / l; a.P.z = W.z + (a.P.z - W.z) * 76 / l; } bounds(a.P); a.g = floorY(a.P); h.to.P.set(a.P.x, a.g + 30, a.P.z); turned(_d, DOWN, h.to.q); reachOut(a.P); }
      if (at(T.tell)) { send(k, _a.copy(a.P).setY(a.g + 2.6), null, null, T.fall, { hard: true }); a.way = way(a.P, new V3()); a.l = Math.hypot(a.P.x - W.x, a.P.z - W.z); for (let u = 0; u <= 1; u += 0.2) mark(_a.copy(a.P).addScaledVector(a.way, -u * (a.l - 28)), a.g, 5.5, T.fall + T.wait + T.secs * u); }
      if (at(T.tell + T.fall)) { boom(h.now.P, 0.8); under(f, k, RAKE); hear('giant_drag', world(h.now.P, _a), 1.5, 0.42); }
      if (a.t > end && a.t < end + T.secs) { const u = (a.t - end) / T.secs, v = u * u * (3 - 2 * u); _p.copy(a.P).addScaledVector(a.way, -v * (a.l - 28)); _p.y = damp(h.now.P.y - 2.6, floorY(_p), 9, dt) + 2.6; h.t = h.dur; h.from.P.copy(_p); h.to.P.copy(_p); if (at(end + 0.05)) hear('giant_drag', world(h.now.P, _a), 1.8, 0.55); W.tilt = lerp(W.tilt, 0.5, 2 * dt); const p = G.player; if (!a.hit && !on(p) && !p.dead && !p.down) { place(p, _d); const y = _d.y, x = _d.x - _p.x, z = _d.z - _p.z, along = x * a.way.x + z * a.way.z, side = x * a.way.z - z * a.way.x; if (Math.abs(side) < 4.9 && along > -7 && along < 10 && y < _p.y + 1.6) { a.hit = true; lands(f, p, RAKE, KNOCK, -a.way.x + a.way.z * Math.sign(side) * 1.4, -a.way.z - a.way.x * Math.sign(side) * 1.4, h.now.P); } } dust(4, _p.x, _p.y - 1, _p.z, 5); }
      if (at(end + T.secs)) lies(k); if (a.t > end + T.secs + T.lies) return done(f, e);
    },
    pound(f, e, a, dt, at, P) {
      const T = T2.pound, S = [a.k, a.k2]; if (at(0)) { a.L = [P.clone(), P.clone()]; a.g = [0, 0]; take(S[0]); hear('giant_lift', world(HANDS[S[0]].now.P, _a), 1.3, 0.3); } if (at(T.first - 0.35)) take(S[1]);
      [T.first, T.second].forEach((L, j) => { const k = S[j], h = HANDS[k], from = j ? T.first - 0.35 : 0; if (a.t < from) return; if (at(from)) { send(k, _a.copy(h.now.P).setY(46), null, DOWN, 1, { curl: 1.75, arc: 2 }); } if (a.t < L - T.lock) { aim(P, a.L[j]); a.g[j] = floorY(a.L[j]); h.to.P.set(lerp(W.x, a.L[j].x, 0.75), 46, lerp(W.z, a.L[j].z, 0.75)); turned(way(a.L[j], _d), DOWN, h.to.q); reachOut(a.L[j]); }
        if (at(L - T.lock)) { mark(a.L[j], a.g[j], 5, T.lock + T.fall); hear('giant_hum', world(h.now.P, _a), 0.9, 0.42 + 0.1 * j); } if (at(L)) send(k, _a.copy(a.L[j]).setY(a.g[j] + (j ? 0.9 : 2.6)), null, null, T.fall, { hard: true, curl: 1.75 });
        if (at(L + T.fall)) { boom(h.now.P, 1.15); under(f, k, POUND, true); ringFrom(f, h.now.P, 26); W.dipV -= 9; if (j) { lies(k); hear('giant_crack', world(h.now.P, _a), 1.4, 0.5); } else { HANDS[k].weight = true; } } });
      const end = T.second + T.fall + T.stuck; if (a.t > end - 1) e.shake = S[1]; if (a.t > end) return done(f, e);
    },
    /* all four hands listen */
    hark(f, e, a, dt, at, P) {
      if (at(0)) { e.noise = 0; e.listens = true; a.took = W.hands.reduce((n, h) => n + HANDS[h.k].took, 0); hear('giant_hum', world(_a.set(W.x, 50, W.z), _b), 0.7, 0.3); W.tilt = 0.62; } if (a.t > 0.5) for (const h of W.hands) { lies(h.k); HANDS[h.k].from.curl = HANDS[h.k].to.curl = 0.1 + 0.5 * sat(e.noise / T2.hark.heard) * (0.6 + 0.4 * Math.sin(a.t * 17 + h.i)); }
      if (W.hands.reduce((n, h) => n + HANDS[h.k].took, 0) > a.took + 1) { e.heardAt.copy(P); e.noise = 9; } if (e.noise > T2.hark.heard) { const b = angDelta(W.dir, Math.atan2(e.heardAt.x - W.x, e.heardAt.z - W.z)), l = Math.hypot(e.heardAt.x - W.x, e.heardAt.z - W.z); e.pats = (e.pats || 0) + 1; for (const h of W.hands) { HANDS[h.k].lit = 0; HANDS[h.k].weight = false; } e.listens = false;
        if (l < T2.near) return next(e, 'drop', { face: 2 }); if (Math.abs(b) > T2.half + 0.25) { e.cool = 0.1; W.want = W.dir + b; return done(f, e, 0.5); } return next(e, 'stamp', { k: pick(b), face: 2, quick: true }); }
      if (a.t > T2.hark.secs) { e.heardAt.copy(P); return done(f, e); }
    },
    /* on one who is under him */
    drop(f, e, a, dt, at) {
      const T = T2.drop, p = G.player; if (at(0)) { hear('giant_lift', world(_a.set(W.x, 20, W.z), _b), 1.5, 0.36); a.c = new V3(W.x + Math.sin(W.dir) * 15, 0, W.z + Math.cos(W.dir) * 15); mark(a.c, 0, T.r, T.tell + T.fall); } if (a.t < T.tell) { W.heave = 3.4 * smooth(0, 0.8, a.t); W.tilt = 0.36; e.shiver = 0.5 * a.t / T.tell; dust(3, a.c.x, 14, a.c.z, 16); } else { W.heave = damp(W.heave, a.t < T.tell + T.fall + T.lies ? -8 : 0, a.t < T.tell + T.fall + 0.3 ? 14 : 2, dt); W.tilt = 0.62; e.shiver = 0; }
      if (at(T.tell + T.fall)) { boom(_p.copy(a.c).setY(2), 1.3, 1.8); ringFrom(f, _p.copy(a.c), 38); place(p, _d); if (!on(p) && Math.hypot(_d.x - a.c.x, _d.z - a.c.z) < T.r - 4) { lands(f, p, BELLY, KNOCK, _d.x - a.c.x || 1, _d.z - a.c.z, a.c); } for (const h of W.hands) lies(h.k); } if (a.t > T.tell + T.fall + T.lies) return done(f, e);
    },
    charge(f, e, a, dt, at, P) {
      const T = T2.charge, F = W.hands.filter((h) => h.front).map((h) => h.k), p = G.player; if (at(0)) { for (const k of F) { take(k); send(k, HANDS[k].now.P, null, null, 1, {}); } hear('giant_wake', world(_a.set(W.x, 55, W.z), _b), 1.6, 0.45); a.b = W.dir; }
      if (a.t < T.tell) { if (a.t < T.tell - T.lock) { a.b = Math.atan2(P.x - W.x, P.z - W.z); W.want = a.b; W.spin = true; } W.tilt = lerp(0.5, 0.12, smooth(0, 1, a.t)); for (const k of F) { const s = hand(k).s; HANDS[k].to.P.set(W.x + Math.sin(W.dir) * 40 + Math.cos(W.dir) * s * 17, 40 + 3 * Math.sin(a.t * 9 + s), W.z + Math.cos(W.dir) * 40 - Math.sin(W.dir) * s * 17); turned(_d.set(Math.sin(W.dir), 0.5, Math.cos(W.dir)), DOWN, HANDS[k].to.q); } }
      if (at(T.tell - T.lock)) for (let i = 1; i < 6; i++) mark(_a.set(W.x + Math.sin(a.b) * i * 16, 0, W.z + Math.cos(a.b) * i * 16), 0, 12, T.lock + i * 0.4);
      if (at(T.tell)) { W.spin = false; W.want = a.b; W.tilt = 0.6; for (const k of F) { const s = hand(k).s; send(k, _a.set(W.x + Math.sin(a.b) * 48 + Math.cos(a.b) * s * 14, 2.1, W.z + Math.cos(a.b) * 48 - Math.sin(a.b) * s * 14), _b.set(Math.sin(a.b), 0, Math.cos(a.b)), DOWN, 0.28, { hard: true, curl: 0.1 }); } }
      if (at(T.tell + 0.28)) { for (const k of F) { boom(HANDS[k].now.P, 0.8); under(f, k, RUN); give(k); } W.stand = false; W.fast = T.v; W.v = T.v * 0.6; W.pace = T.pace; }
      if (a.t > T.tell + 0.28 && !a.end) { W.want = a.b; place(p, _d); if (!a.hit && !on(p) && !p.dead && !p.down && _d.y < W.y + 4) { const x = _d.x - W.x, z = _d.z - W.z, al = x * Math.sin(W.dir) + z * Math.cos(W.dir), sd = x * Math.cos(W.dir) - z * Math.sin(W.dir); if (Math.abs(sd) < T.wide && al > -8 && al < 24) { a.hit = true; const q = Math.sign(sd) || 1; lands(f, p, RUN, KNOCK, Math.sin(W.dir) + Math.cos(W.dir) * q, Math.cos(W.dir) - Math.sin(W.dir) * q, _p.set(W.x, 5, W.z)); } } dust(5, W.x, 2, W.z, 13); if (W.stopped || a.t > T.tell + 0.28 + T.secs) { a.end = a.t; W.stand = true; W.fast = 0; W.pace = 1; } }
      if (a.end && !a.stuck && Walk.still()) { a.stuck = a.t; W.dipV -= 10; for (const k of F) { boom(HANDS[k].now.P, 0.7); lies(k); } } if (a.stuck && a.t > a.stuck + T.lies) return done(f, e);
    },
    /* a wrist has gone, and all of him with it: on his cheek, before whoever did it */
    down2(f, e, a, dt, at, P) {
      const T = T2.down, k = a.k, i = a.face; if (at(0)) { e.folds++; hear('giant_crack', world(HANDS[k].now.P, _a), 1.8, 0.35); hear('giant_hum', _a, 1.2, 0.35); const off = clamp(angDelta(W.dir, Math.atan2(P.x - W.x, P.z - W.z)), -0.45, 0.45); a.b = open(W.dir + off); a.side = angDelta(a.b, Math.atan2(P.x - W.x, P.z - W.z)) >= 0 ? 1 : -1; a.D = lying(a.b, i, a.side);
        for (const h of W.hands) { take(h.k); const b = a.b + h.s * (h.front ? 0.95 : 1.9), q = bounds(new V3(W.x + Math.sin(b) * (h.front ? 50 : 36), 0, W.z + Math.cos(b) * (h.front ? 50 : 36))); q.y = floorY(q) + 2.2; send(h.k, q, way(q, _d), h.k === k ? UP : DOWN, h.k === k ? 0.7 : T.fall, { curl: h.k === k ? 0.9 : 0.2, arc: 2 }); } }
      if (a.t < T.fall + T.lies) { W.lay = { a: a.D.a, b: a.b, y: a.D.y }; heads.wantR = a.side * K.CHEEK; heads.want = a.D.nod; heads.wantB = a.b; heads.rate = 4; const L = angDelta(i * A3 + chest.tw, a.b); Him.look += angDelta(Him.look, L) * (1 - Math.exp(-5 * dt)); }
      if (at(T.fall)) { browAt(i, 0, _p); boom(_p.clone().setY(1), 1.4, 1.6); hear('giant_fall', world(_p, _a), 1.4, 0.4); ringFrom(f, _p.setY(0), 14); const p = G.player; place(p, _d); if (!on(p) && Math.hypot(_d.x - _p.x, _d.z - _p.z) < 9) lands(f, p, STEP, KNOCK, _d.x - W.x, _d.z - W.z, _p.clone()); }
      e.brow[i] = a.t > T.fall && a.t < T.fall + T.lies + 0.4 ? 1 : 0; if (a.t > T.fall + T.lies - 1.4) e.shiver = 0.2; if (at(T.fall + T.lies)) { e.shiver = 0; W.lay = null; heads.want = heads.wantR = 0; heads.rate = 1.6; hear('giant_lift', world(browAt(i, 0, _p), _a), 1.4, 0.3); for (const h of W.hands) { Walk.home(h.s, h.front, _a, 0); _a.y = floorY(_a) + 2.1; send(h.k, _a, _b.set(Math.sin(W.dir), 0, Math.cos(W.dir)), DOWN, T.up - 0.3 - 0.1 * h.i, { curl: 0.1, arc: 5 }); } }
      if (a.t > T.fall + T.lies + T.up) return done(f, e);
    },
    /* the second face: he comes down on the two hands he has left. (What comes after is titan-third.js) */
    dark2(f, e, a, dt, at) {
      const i = a.face; if (at(0)) { e.out[i] = true; e.brow[i] = 0; e.glided = true; G.player.softFall = true; W.lay = null; heads.want = heads.wantR = 0; hear('giant_wake', world(browAt(i, 0, _p), _a), 1.6, 0.4); hear('giant_crack', _a, 1.8, 0.3); G.cam.shake(0.8); for (const h of W.hands) take(h.k); }
      e.shiver = a.t < 3 ? 0.7 * (1 - a.t / 3) : 0; LIT.uAlive.value[i] = lerp(1, 0.02, sat(a.t / 2.5)); const down = smooth(1, 2.4, a.t); W.heave = -9 * down; W.tilt = lerp(0.5, 1.05, down);
      if (at(1)) for (const h of W.hands) { const mine = ARMS[h.k].i === i, b = W.dir + h.s * (h.front ? 0.55 : 1.7) * (mine ? 1.35 : 1), q = bounds(new V3(W.x + Math.sin(b) * (h.front ? 56 : 38), 0, W.z + Math.cos(b) * (h.front ? 56 : 38))); q.y = floorY(q) + 2.1; send(h.k, q, way(q, _d), mine ? UP : DOWN, 1.4, { curl: mine ? 0.7 : 0.15, arc: 3, hard: true }); HANDS[h.k].lit = 0; }
      if (at(2.4)) { boom(_p.set(W.x, 2, W.z), 1.3, 1.8); for (const h of W.hands) HANDS[h.k].weight = false; } if (a.t > 3.4) { for (let j = 0; j < 3; j++) e.brow[j] = 0; e.stage = 3; e.shiver = 0; return next(e, 'sink', { face: e.out.indexOf(false) }); }
    },
  };
  function dust(n, x, y, z, r) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = r * (0.7 + 0.4 * Math.random()); world(_a.set(x + Math.cos(a) * q, y + Math.random() * 3, z + Math.sin(a) * q), _a); G.fx.soft.emit(_a.x, _a.y, _a.z, Math.cos(a) * 4, -1 - Math.random() * 3, Math.sin(a) * 4, 2.2 + Math.random() * 1.8, 2.6 + Math.random() * 2.4, 0.2, 0.19, 0.185, 0.2, 0.5, 1.6, 2.4); } }
  /* the way to fall, near to `b`, that lays his brow on open floor: not on his own ruin, a wall or a weight */
  function open(b) { let best = b, bd = 1e9; for (let i = 0; i < 13; i++) { const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.15, x = W.x + Math.sin(b + d) * 57, z = W.z + Math.cos(b + d) * 57, q = Walk.free(_d.set(x, 0, z)), h = Math.max(...[-7, 0, 7].map((s) => Walk.floorAt(x + Math.cos(b + d) * s, z - Math.sin(b + d) * s))), c = h * 1.2 + Math.hypot(q.x - x, q.z - z) * 0.8 + Math.abs(d) * 4; if (c < bd) { bd = c; best = b + d; } } return best; }
  /* how far over, that his brow's low end is a blade's reach over the floor */
  function lying(b, i, side) { const look = angDelta(i * A3, b), M = new M4(), C = new M4(), v = new V3(), y = 11; let best = null, bd = 1e9; for (let a = 1.1; a < 2.05; a += 0.02) { const x = Math.sin(b) * a, z = Math.cos(b) * a, nod = 0.12 - 0.35 * a; lean(x, z, 0, C); C.elements[12] += W.x; C.elements[13] += y - 20; C.elements[14] += W.z; headAt(C, x, z, nod, b, side * K.CHEEK, look, M); let l = 1e9; for (const X of [-6, 0, 6]) { browAt(i, X, v, M); l = Math.min(l, v.y - Walk.floorAt(v.x, v.z)); } const q = Math.abs(l - 2.4); if (q < bd) { bd = q; best = { a, nod, y }; } } return best; }
  function done(f, e, cool) { e.last = e.act ? e.act.name : ''; e.act = null; e.shake = -1; e.hot = 0; e.listens = false; e.shiver = 0; for (let j = 0; j < 3; j++) e.brow[j] = 0; for (const h of W.hands) { HANDS[h.k].lit = 0; HANDS[h.k].weight = false; give(h.k); } Object.assign(W, { stand: false, spin: false, pace: 1, tilt: 0.5, heave: 0, lay: null }); heads.want = heads.wantR = 0; e.cool = cool ?? R(e, f, 'gap').range(...T2.gap); return true; }
  /* which front hand, for one who is off to a side by `off` */
  const pick = (off) => W.hands.find((h) => h.front && h.s === (off >= 0 ? 1 : -1)).k;
  function choose(f, e, P, n) {
    const x = P.x - W.x, z = P.z - W.z, l = Math.hypot(x, z), off = angDelta(W.dir, Math.atan2(x, z)), i = e.face, q = R(e, f, 'which')(); if (K.Eyes.choose(f, e, P, n)) return; if (n) { if (deadArm(n)) return; if (e.onT > TF.slap.after) { if (!K.Grip.on && e.last !== 'shrug' && q < 0.45) return next(e, 'shrug', { face: i }); const k = pick(off); if (!n.endsWith(ARMS[k].n)) { if (K.rests(e)) { e.cool = 0.3; return; } return next(e, 'slap', { k, face: i }); } return next(e, 'shrug', { face: i }); } e.cool = 0.3; return; }
    if (l > T2.near && Math.abs(off) < 0.9 && e.last !== 'cast' && K.out(P) > 7) return next(e, 'cast', { k: pick(off), face: i }); if (l < T2.near && e.last !== 'drop') return next(e, 'drop', { face: i }); if (i === 2 && e.noise < 0.3 && e.last !== 'hark') return next(e, 'hark', { face: 2 }); if ((l > T2.far || q < 0.16 && l > 46) && e.last !== 'charge' && Math.abs(off) < 0.5 && i !== 2 && room(W.dir + off) > 26) return next(e, 'charge', { face: i });
    if (Math.abs(off) > T2.half || l > T2.far) { e.cool = 0.25; return; } if (i === 1) return next(e, 'pound', { k: pick(off), k2: pick(-off || -1), face: 1 }); return next(e, i === 0 && e.last !== 'rake' && q > 0.6 && l > 34 ? 'rake' : 'stamp', { k: pick(off), face: i });
  }
  /* how far he can run that way */
  const room = (b) => { const [bx, bz] = Walk.ROOM.body, s = Math.sin(b), c = Math.cos(b); return Math.min(Math.abs(s) < 0.01 ? 99 : (Math.sign(s) * bx - W.x) / s, Math.abs(c) < 0.01 ? 99 : (Math.sign(c) * bz - W.z) / c); };
  const deadArm = (n) => W.dead.some((d) => n.endsWith(ARMS[d.k].n));
  /* where he goes between blows: to have you before his hands. The blind one, to where it last heard you */
  function go(dt, f, e, P) {
    const Q = e.face === 2 ? e.heardAt : P, x = Q.x - W.x, z = Q.z - W.z, l = Math.hypot(x, z); if (!e.act) { W.want = Math.atan2(x, z); W.stand = false; W.fast = e.over || e.onHim ? 0 : l > 60 ? Walk.GO.v : l < 40 ? -4 : 1.5; if (e.over) W.stand = true; } else if (!['rise', 'charge'].includes(e.act.name)) { W.stand = true; W.fast = 0; }
    /* (a wrist he walks on is lit a little, while it is down) */ if (!e.act) for (const h of W.hands) { const H = HANDS[h.k]; H.weight = !h.up && !e.over; H.lit = H.weight ? 0.4 * (h.k === W.nx ? 1 - W.say : 1) /* it goes dark as his weight leaves it: that one is next */ : 0; }
    Walk.go(dt, HANDS, chest, turned, DOWN, (what, h) => { const N = HANDS[h.k].now.P; if (what === 'tell') { dust(14, N.x, N.y, N.z, 5); hear('giant_drag', world(N, _a), 0.5, 0.6); } else if (what === 'lift') { hear('giant_lift', world(N, _a), 0.6, 0.5); dust(10, N.x, N.y - 1, N.z, 5); } else { _p.copy(h.P).setY(h.P.y + 2); boom(_p, 0.42); HANDS[h.k].now.P.copy(_p); if (!e.over) under(f, h.k, STEP); } }, Walk.ROOM.body);
  }
  return { ACTS, choose, go, done, still: () => Walk.still() };
}
