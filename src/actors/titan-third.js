/* global THREE */
// The giant's fight, its third part and his two ends (Session 4036): one face, two hands, and he cannot lift himself any more. The page is docs/devlog/4036.md; what he shares with the other two is
// titan-fight.js, which hands it over as `K`. Where he is, is still `W` of titan-walk.js, with `W.two` set.
//   He lies along the floor and drags himself at you, his face over you. It is quick, it is all at the height of your eyes, and there is no way up him: he shakes off whoever tries.
//   He goes nowhere but by his blows.
//     REACH  a hand comes over and down where you are, and he pulls himself after it. The worn face does it three times, hand over hand.   CLAP  both hands laid wide, and shut: back, or in under his chin.
//     BUTT   at one before his face: his head goes up, and comes down.        HAUL  both hands far out, and all of him along the floor between them: aside.
//     FLOP   at one by his flank: a heave, and a ring through the floor.      LISTEN  the blind one, both wrists lit; it strikes where it heard you.
//   A wrist folded lays his face on the floor, as in the other parts. HAUL and BUTT lay it there by themselves.
//   Beaten, he lies still and waits. `mends`: the gate is mended, and he takes the mountain up again. `taken`: its power is taken, and what he held comes down over him where he lies.
import { G } from '../game/ctx.js';
import { A3, ARMS, Him, LIT, LOAD, TITAN } from './titan.js';
import * as Walk from './titan-walk.js';
import { angDelta, clamp, damp, lerp, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, W = Walk.W, _a = new V3(), _b = new V3(), _p = new V3(), _d = new V3(), UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0);
export const T3 = {
  need: 62, a: 1.46 /* how far over he lies */, y: 9 /* the ball of his waist over the floor */, bow: 0.42 /* his face, bent down to you */, turn: 0.85, home: [62, 27], reachL: [46, 79], half: 0.5, gap: [0.35, 0.8], face: 53 /* his face, from his waist */,
  sink: { down: 1.5, up: 3.4 }, reach: { tell: 1.45, again: 1.15, lock: 0.95, fall: 0.22, up: 24, pull: 0.8, by: 12, lies: 2.7, lead: 0.3, follow: 17 }, clap: { tell: 1.75, lock: 1.0, shut: 0.2, wide: 31, lies: 3.9 }, butt: { tell: 1.75, lock: 1.05, fall: 0.24, lies: 5.6, r: 10, near: 15 },
  haul: { tell: 1.7, lock: 0.95, secs: 1.25, by: 34, wide: 15, lies: 6 }, flop: { tell: 1.3, lies: 1.6 }, listen: { secs: 5, heard: 0.5 }, cast: { tell: 1.5, n: 3, every: 0.42, lies: 3.4 }, down: { fall: 0.7, lies: 9, up: 1.5 },
};
export function third(K) {
  const { HANDS, chest, heads, TF, send, turned, hear, world, place, on, boom, lands, under, ringFrom, mark, next, R, browAt, headAt, lean, CHEEK, Grip, hurl } = K;
  const no = { unblockable: true, parry: false, big: true, heavy: true }, REACH = { ...no, name: 'ti_reach', dmg: 1.3, post: 3, stop: 0.13 }, CLAP = { ...no, name: 'ti_clap', dmg: 1.45, post: 3, stop: 0.14 }, BUTT = { ...no, name: 'ti_butt', dmg: 1.5, post: 3, stop: 0.15 }, HAUL = { ...no, name: 'ti_haul', dmg: 1.5, post: 3, stop: 0.15 };
  const KNOCK = { fling: 9, up: 5, lie: 0.6, rise: 0.8 }, F2 = () => _d.set(Math.sin(W.dir), 0, Math.cos(W.dir)), hand = (s) => W.hands.find((h) => h.s === s).k;
  /* a place `f` metres ahead of his waist and `s` to the side */
  const ahead = (f, s, out, y = 0) => out.set(W.x + Math.sin(W.dir) * f + Math.cos(W.dir) * s, y, W.z + Math.cos(W.dir) * f - Math.sin(W.dir) * s), way = (P, out) => out.set(P.x - W.x, 0, P.z - W.z).normalize();
  const aim = (P, out) => { const x = P.x - W.x, z = P.z - W.z, l = clamp(Math.hypot(x, z), ...T3.reachL), b = W.dir + clamp(angDelta(W.dir, Math.atan2(x, z)), -T3.half, T3.half); return Walk.free(out.set(W.x + Math.sin(b) * l, 0, W.z + Math.cos(b) * l)); };
  const floorY = (P) => Walk.floorAt(P.x, P.z), lies = (k) => { HANDS[k].lit = 1; HANDS[k].weight = true; }, eyesOn = (e, P) => (e.face === 2 ? e.heardAt : P);
  /* laid on the floor where he keeps it when he is doing nothing */
  const plant = (h, dur, arc = 4) => { ahead(T3.home[0], h.s * T3.home[1], _a); Walk.free(_a); _a.y = floorY(_a) + 2.1; send(h.k, _a, F2(), DOWN, dur, { curl: 0.12, arc }); };
  /* he is drawn along the floor, by so many metres over so many seconds */
  const pull = (by, secs) => { W.pull = { by, secs, t: 0 }; };
  /* his head laid over on one cheek with the low end of his brow a blade's reach over the floor */
  function cheek(side) { const M = new M4(), C = new M4(), v = new V3(), i = W.live, look = chest.tw; let best = null, bd = 1e9; for (let a = 1.3; a < 1.8; a += 0.04) { const x = Math.sin(W.dir) * a, z = Math.cos(W.dir) * a; lean(x, z, chest.tw, C); C.elements[12] += W.x; C.elements[13] += T3.y - 20; C.elements[14] += W.z; for (let nod = -1.2; nod < 0.9; nod += 0.06) { headAt(C, x, z, nod, W.dir, side * CHEEK, look, M); let l = 1e9; for (const X of [-6, 0, 6]) { browAt(i, X, v, M); l = Math.min(l, v.y - Walk.floorAt(v.x, v.z)); } const q = Math.abs(l - 2.3) + Math.abs(a - T3.a) * 0.6 + Math.abs(nod + 0.35 * a - 0.12) * 0.8; if (q < bd) { bd = q; best = { a, nod }; } } } return best; }
  const layFace = (a, P) => { if (!a.side) a.side = angDelta(W.dir, Math.atan2(P.x - W.x, P.z - W.z)) >= 0 ? 1 : -1; heads.wantR = a.side * CHEEK; if (!a.lie || a.lie.y !== Math.round(W.x + W.z)) a.lie = { ...cheek(a.side), y: Math.round(W.x + W.z) }; heads.want = a.lie.nod; W.wa = a.lie.a; heads.rate = 7; W.still = W.flat = true; if (!a.off) { a.off = true; /* the arm that would lie across his face goes back along his side */ const h = W.hands.find((q) => q.s === a.side); ahead(26, a.side * 47, _a); Walk.free(_a); _a.y = floorY(_a) + 2.2; send(h.k, _a, F2(), h.k === a.k ? UP : DOWN, 0.55, { curl: 0.5, arc: 5 }); } };
  const dust = (n, x, y, z, r) => { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = r * Math.sqrt(Math.random()); world(_b.set(x + Math.cos(a) * q, y + Math.random() * 2, z + Math.sin(a) * q), _b); G.fx.soft.emit(_b.x, _b.y, _b.z, Math.cos(a) * 4, 0.5 + Math.random() * 2, Math.sin(a) * 4, 2 + Math.random() * 1.5, 2.4 + Math.random() * 2.2, 0.2, 0.19, 0.185, 0.2, 0.5, 1.6, 2.2); } };

  const ACTS = {
    /* the second face has gone, and he with it: down on his breast. The last of them lifts itself off the floor, and looks */
    sink(f, e, a, dt, at) {
      const T = T3.sink, i = a.face; if (at(0)) { W.two = true; W.live = i; W.dir = chest.tw + i * A3; W.want = W.dir; W.vw = 0; W.lay = null; W.a = Math.hypot(chest.x, chest.z); W.pull = null; W.heave = 0; W.stand = true;
        W.hands = ARMS.map((A, k) => ({ k, s: A.s, i: 0, own: false, up: false, P: new V3(), front: true })).filter((h) => ARMS[h.k].i === i); W.dead = ARMS.map((A, k) => ({ k, rel: angDelta(i * A3, Math.atan2(A.sh.x, A.sh.z)), P: null })).filter((d) => ARMS[d.k].i !== i);
        for (const h of W.hands) { HANDS[h.k].took = 0; HANDS[h.k].need = T3.need; plant(h, T.down, 8); } hear('giant_drag', world(_a.set(W.x, 20, W.z), _b), 1.5, 0.32); }
      e.shiver = a.t < T.down ? 0.4 : 0; heads.want = a.t < T.down + 0.5 ? 0.9 - 0.35 * T3.a : null; W.still = a.t < T.down + 0.5;
      if (at(T.down)) { boom(_p.copy(ahead(24, 0, _a, 2)), 1.3, 2); hear('giant_fall', _a, 1.4, 0.36); G.cam.shake(0.8); dust(90, _p.x, 1, _p.z, 30); } if (at(T.down + 0.9)) { hear('giant_wake', world(browAt(i, 0, _p), _a), 1.7, 0.36); hear('giant_hum', _a, 1.2, 0.3); } if (e.then && a.t > T.down + 0.6) return next(e, 'last', { face: i }); if (a.t > T.up) return done(f, e, 0.4);
    },
    reach(f, e, a, dt, at, P) {
      const T = T3.reach, k = a.k, h = HANDS[k], X = eyesOn(e, P), tell = a.n ? T.again : T.tell; if (at(0)) { a.P = aim(X, new V3()); h.lit = 0; h.weight = false; hear('giant_lift', world(h.now.P, _a), 1, 0.4 + 0.05 * (a.n || 0)); send(k, _a.copy(a.P).setY(floorY(a.P) + T.up), way(a.P, new V3()), DOWN, tell * 0.6, { curl: 0.1, arc: 7 }); }
      if (a.t < tell - T.lock) { const q = aim(_b.copy(X).addScaledVector(G.player.vel, e.face === 0 ? T.lead : 0).setY(0), _p); _a.subVectors(q, a.P).setY(0); const l = _a.length(); if (l > 1e-3) a.P.addScaledVector(_a, Math.min(l, T.follow * 2 * dt) / l); a.g = floorY(a.P); h.to.P.set(a.P.x, a.g + T.up, a.P.z); turned(way(a.P, _d), DOWN, h.to.q); } else W.still = true;
      if (at(tell - T.lock)) { hear('giant_hum', world(h.now.P, _a), 0.8, 0.55); mark(a.P, a.g, 5.6, T.lock + T.fall); } if (at(tell)) send(k, _a.set(a.P.x, a.g + 2.1, a.P.z), null, null, T.fall, { hard: true });
      if (at(tell + T.fall)) { boom(h.now.P, 0.95); under(f, k, REACH); W.dipV += 5; } if (at(tell + T.fall + 0.12)) { pull(clamp(Math.hypot(a.P.x - W.x, a.P.z - W.z) - 60, 3, T.by), T.pull); hear('giant_drag', world(ahead(30, 0, _p, 2), _a), 1.2, 0.5); }
      if (at(tell + T.fall + 0.55) && (a.n || 0) + 1 < (a.most || 1)) return next(e, 'reach', { ...a, P: null, n: (a.n || 0) + 1, k: hand(-ARMS[k].s) }); if (at(tell + T.fall + 0.55)) lies(k); if (a.t > tell + T.fall + T.lies) return done(f, e);
    },
    clap(f, e, a, dt, at, P) {
      const T = T3.clap, X = eyesOn(e, P); if (at(0)) { a.P = aim(X, new V3()); hear('giant_drag', world(ahead(60, 0, _p, 2), _a), 1.2, 0.42); for (const h of W.hands) HANDS[h.k].lit = 0; }
      const set = (w, dur, hard) => { for (const h of W.hands) { _a.copy(a.P); const c = Math.cos(a.b), s = Math.sin(a.b); _a.x += c * h.s * w; _a.z -= s * h.s * w; if (!hard) Walk.free(_a); _a.y = floorY(_a) + (hard ? 6.5 : 5.5); if (dur) send(h.k, _a, _b.set(s, 0, c), _d.set(-c * h.s, 0, s * h.s), dur, { curl: 0.15, arc: hard ? 0 : 6, hard }); else HANDS[h.k].to.P.copy(_a); } };
      if (a.t < T.tell - T.lock) { a.P.lerp(aim(X, _p), 1 - Math.exp(-6 * dt)); a.b = Math.atan2(a.P.x - W.x, a.P.z - W.z); set(T.wide, at(0) ? (T.tell - T.lock) * 0.9 : 0); } else W.still = true;
      if (at(T.tell - T.lock)) { hear('giant_hum', world(_b.copy(a.P).setY(5), _a), 0.9, 0.5); mark(a.P, floorY(a.P), 9, T.lock + T.shut); } if (at(T.tell)) set(4, T.shut, true);
      if (at(T.tell + T.shut)) { boom(_p.copy(a.P).setY(5), 1.1); hear('giant_crack', world(_p, _a), 1.4, 0.55); const p = G.player; place(p, _d); const x = _d.x - a.P.x, z = _d.z - a.P.z, al = x * Math.sin(a.b) + z * Math.cos(a.b), sd = x * Math.cos(a.b) - z * Math.sin(a.b); if (!on(p) && _d.y < 12 && Math.abs(al) < 6.5 && Math.abs(sd) < T.wide - 4) lands(f, p, CLAP, KNOCK, Math.sin(a.b), Math.cos(a.b), _p.clone()); for (const h of W.hands) lies(h.k); }
      if (a.t > T.tell + T.shut + T.lies) return done(f, e);
    },
    butt(f, e, a, dt, at, P) {
      const T = T3.butt, i = e.face; if (at(0)) { hear('giant_lift', world(browAt(i, 0, _p), _a), 1.3, 0.42); } if (a.t < T.tell) { heads.want = -0.35 * W.a - 0.55 * smooth(0, 0.9, a.t); heads.rate = 5; e.hot = sat(a.t / 0.8); if (a.t > T.tell - T.lock) W.still = true; } else layFace(a, P);
      if (at(T.tell - T.lock)) { ahead(T3.face + 5, 0, _p); a.c = _p.clone(); hear('giant_hum', world(_p, _a), 0.9, 0.5); mark(a.c, 0, T.r, T.lock + T.fall); } if (a.t > T.tell) heads.rate = 14;
      if (at(T.tell + T.fall)) { e.hot = 0; boom(_p.copy(a.c).setY(1), 1.2, 1.6); const p = G.player; place(p, _d); const x = _d.x - a.c.x, z = _d.z - a.c.z; if (!on(p) && Math.hypot(x, z) < T.r) lands(f, p, BUTT, KNOCK, x || 1, z, _p.clone()); ringFrom(f, _p.setY(0), 20); }
      e.brow[i] = a.t > T.tell + T.fall + 0.1 ? 1 : 0; if (a.t > T.tell + T.fall + T.lies) return done(f, e, 0.7);
    },
    haul(f, e, a, dt, at, P) {
      const T = T3.haul, i = e.face; if (at(0)) { hear('giant_wake', world(browAt(i, 0, _p), _a), 1.7, 0.42); for (const h of W.hands) { HANDS[h.k].lit = 0; ahead(74, h.s * 21, _a); Walk.free(_a); _a.y = floorY(_a) + 26; send(h.k, _a, F2(), DOWN, 0.7, { curl: 0.1, arc: 6 }); } }
      if (a.t < T.tell - T.lock) { for (const h of W.hands) { ahead(74, h.s * 21, _a); Walk.free(_a); HANDS[h.k].to.P.set(_a.x, floorY(_a) + 26, _a.z); } } else W.still = true;
      if (at(T.tell - T.lock)) { hear('giant_hum', world(ahead(60, 0, _p, 6), _a), 1, 0.45); for (let j = 0; j < 4; j++) mark(ahead(56 + j * 11, 0, _p), 0, 13, T.lock + 0.3 * j); for (const h of W.hands) { ahead(76, h.s * 21, _a); Walk.free(_a); _a.y = floorY(_a) + 2.1; send(h.k, _a, null, null, 0.4, { hard: true }); } } if (at(T.tell - T.lock + 0.4)) for (const h of W.hands) boom(HANDS[h.k].now.P, 0.6);
      if (at(T.tell)) { pull(T.by, T.secs); hear('giant_drag', world(ahead(40, 0, _p, 2), _a), 1.8, 0.36); hear('giant_burst', _a, 1, 0.5); } if (a.t > T.tell - 0.3 && a.t < T.tell + T.secs) { heads.want = 0.5 - 0.35 * W.a; }
      if (a.t > T.tell && a.t < T.tell + T.secs * 0.85) { ahead(T3.face, 0, _p); dust(5, _p.x, 1, _p.z, 14); const p = G.player; place(p, _d); const x = _d.x - W.x, z = _d.z - W.z, al = x * Math.sin(W.dir) + z * Math.cos(W.dir), sd = x * Math.cos(W.dir) - z * Math.sin(W.dir); if (!a.hit && !on(p) && !p.dead && !p.down && _d.y < 14 && Math.abs(sd) < T.wide && al > 10 && al < T3.face + 9) { a.hit = true; const q = Math.sign(sd) || 1; lands(f, p, HAUL, KNOCK, Math.sin(W.dir) + Math.cos(W.dir) * q * 1.6, Math.cos(W.dir) - Math.sin(W.dir) * q * 1.6, _p.setY(4)); } }
      if (a.t > T.tell + T.secs) { layFace(a, P); e.brow[i] = a.t > T.tell + T.secs + 0.4 ? 1 : 0; } if (at(T.tell + T.secs + 0.3)) { boom(browAt(i, 0, _p).setY(1), 0.9, 1.4); hear('giant_fall', world(_p, _a), 1.2, 0.45); } if (a.t > T.tell + T.secs + T.lies) return done(f, e, 0.7);
    },
    flop(f, e, a, dt, at) {
      const T = T3.flop; if (at(0)) hear('giant_lift', world(ahead(20, 0, _p, 10), _a), 1.4, 0.34); if (a.t < T.tell) { W.heave = 6 * smooth(0, 0.9, a.t); e.shiver = 0.5 * a.t / T.tell; } else { W.heave = -2; e.shiver = 0; } W.still = true;
      if (at(T.tell + 0.2)) { boom(ahead(20, 0, _p, 1), 1.3, 2.2); ringFrom(f, ahead(22, 0, _p), 52); G.cam.shake(0.7); } if (a.t > T.tell + 0.6) W.heave = 0; if (a.t > T.tell + T.lies) return done(f, e);
    },
    listen(f, e, a, dt, at, P) {
      if (at(0)) { e.noise = 0; e.listens = true; a.took = W.hands.reduce((n, h) => n + HANDS[h.k].took, 0); hear('giant_hum', world(browAt(2, 0, _p), _a), 0.7, 0.32); } W.still = true; heads.want = 0.62 - 0.35 * W.a; if (a.t > 0.4) for (const h of W.hands) { lies(h.k); HANDS[h.k].from.curl = HANDS[h.k].to.curl = 0.1 + 0.5 * sat(e.noise / T3.listen.heard) * (0.6 + 0.4 * Math.sin(a.t * 17 + h.s)); }
      const struck = W.hands.reduce((n, h) => n + HANDS[h.k].took, 0) > a.took + 1; if (struck) e.heardAt.copy(P); if (struck || e.noise > T3.listen.heard) { e.pats = (e.pats || 0) + 1; e.listens = false; for (const h of W.hands) { HANDS[h.k].lit = 0; HANDS[h.k].weight = false; } const o = where(e.heardAt); if (Math.abs(o.off) > 0.9) return done(f, e, 0.3); if (o.l < T3.face + 14) return next(e, 'butt', { face: 2 }); return next(e, 'reach', { k: hand(o.off >= 0 ? 1 : -1), face: 2, n: 1, most: 3 }); }
      if (a.t > T3.listen.secs) { e.heardAt.copy(P); return done(f, e, 0.2); }
    },
    /* at one where no hand of his can come: he rakes the floor up and throws it, three stones, each to where they will be. The hand he leans on to do it is lit */
    cast(f, e, a, dt, at, P) {
      const T = T3.cast, k = a.k, h = HANDS[k], X = eyesOn(e, P), b = Math.atan2(X.x - W.x, X.z - W.z), at0 = (r, y, o) => o.set(W.x + Math.sin(b) * r, y, W.z + Math.cos(b) * r); if (W.two) W.still = true; else for (const q of W.hands) if (q.k === k) q.own = true;
      if (at(0)) { const l = W.hands.find((q) => q.k !== k && (W.two || q.front)); if (l) lies(l.k); h.lit = 0; h.weight = false; hear('giant_drag', world(h.now.P, _a), 1.1, 0.55); at0(58, 0, _p); Walk.free(_p); send(k, _a.copy(_p).setY(floorY(_p) + 3), way(_p, new V3()), DOWN, 0.6, { curl: 1.1, arc: 4 }); } if (at(0.6)) { boom(h.now.P, 0.4); send(k, at0(48, 40, _a), way(X, new V3()), DOWN, T.tell - 0.75, { curl: 1 }); hear('giant_hum', world(_a, _b), 0.7, 0.6); }
      if (at(T.tell)) send(k, at0(60, 26, _a), way(X, new V3()), DOWN, 0.25, { curl: 0.1, hard: true });
      for (let j = 0; j < T.n; j++) if (at(T.tell + j * T.every)) { const v = G.player.vel, s = j === 1 ? 1.1 : 0; _p.copy(X); if (e.face !== 2) { _p.x += v.x * s; _p.z += v.z * s; } hurl(e, h.now.P, _p); mark(_p.clone(), Math.max(0, _p.y), TF.stone.r, TF.stone.fly); hear('giant_drag', world(h.now.P, _a), 0.9, 0.7 + 0.08 * j); }
      if (at(T.tell + 1.4)) { if (W.two) plant(W.hands.find((q) => q.k === k), 0.7); else { const q = W.hands.find((w) => w.k === k); send(k, _a.copy(q.P).setY(floorY(q.P) + 2.1), F2(), DOWN, 0.7, { curl: 0.1, arc: 4 }); } } if (a.t > T.tell + 1.4 + T.lies) return (W.two ? done : K.done2())(f, e);
    },
    /* a wrist gone, and nothing left to hold his face up */
    down3(f, e, a, dt, at, P) {
      const T = T3.down, i = a.face; if (at(0)) { e.folds++; W.pull = null; W.heave = 0; hear('giant_crack', world(HANDS[a.k].now.P, _a), 1.8, 0.38); hear('giant_hum', _a, 1.2, 0.35); for (const h of W.hands) if (h.k === a.k) { ahead(48, h.s * 44, _a); Walk.free(_a); send(h.k, _a.setY(floorY(_a) + 2.2), F2(), UP, 0.6, { curl: 0.9 }); } } if (a.t < T.fall + T.lies) layFace(a, P);
      if (at(T.fall)) { boom(browAt(i, 0, _p).setY(1), 1.2, 1.5); hear('giant_fall', world(_p, _a), 1.4, 0.42); } e.brow[i] = a.t > T.fall && a.t < T.fall + T.lies ? 1 : 0; if (a.t > T.fall + T.lies - 1.2) e.shiver = 0.2; if (at(T.fall + T.lies)) { e.shiver = 0; heads.wantR = 0; hear('giant_lift', world(browAt(i, 0, _p), _a), 1.4, 0.34); for (const h of W.hands) plant(h, T.up * 0.8); } if (a.t > T.fall + T.lies + T.up) return done(f, e, 0.5);
    },
    /* the last of him that fights. His eyes stay lit, low; he does not lift his head again. What comes next is asked at the seal */
    last(f, e, a, dt, at, P) {
      const i = a.face; if (at(0)) { e.over = true; e.beaten = true; W.pull = null; W.heave = 0; e.shiver = 0.6; f.ai = 'idle'; if (G.boss === f) G.boss = null; for (let j = 0; j < 3; j++) e.brow[j] = 0; e.rings.length = 0; for (let k = 0; k < 6; k++) { HANDS[k].lit = 0; HANDS[k].weight = false; } hear('giant_crack', world(browAt(i, 0, _p), _a), 1.8, 0.3); hear('giant_wake', _a, 1.5, 0.3); G.cam.shake(0.8); for (const h of W.hands) { ahead(66, h.s * 25, _a); Walk.free(_a); _a.y = floorY(_a) + 2.4; send(h.k, _a, F2(), UP, 1.8, { curl: 0.35, arc: 5 }); } }
      e.shiver = damp(e.shiver, 0, 1.2, dt); layFace(a, P); heads.rate = 2.4; if (at(1.4)) { boom(browAt(i, 0, _p).setY(1), 1.2, 1.7); hear('giant_fall', world(_p, _a), 1.5, 0.34); dust(60, _p.x, 1, _p.z, 14); G.emit('titanBeaten', f); } if (e.then && a.t > 4.5) return next(e, e.then, { face: i });
    },
    /* THE GATE IS MENDED, and he takes the mountain up again: he goes back the way he came to the knees he left, they come up out of the floor under him, the writing runs about his waist and in the two
       faces that were dark, and the rock comes down into six hands. `MEND` says when. After it he is as he was before anybody came */
    mends(f, e, a, dt, at) {
      const T = MEND, i = W.live; if (at(0)) { a.x = W.x; a.z = W.z; a.a = W.a; a.y = W.y; a.dir = W.dir; a.look = Him.look; W.two = 'mends'; W.pull = null; for (const s of ['giant_hum', 'giant_wake']) hear(s, world(browAt(i, 0, _p), _a), 1.4, 0.3); a.up = Him.up; a.tw = chest.tw - Math.round(chest.tw / (Math.PI * 2)) * Math.PI * 2; chest.tw = a.tw; }
      for (let j = 0; j < 3; j++) LIT.uAlive.value[j] = Math.max(LIT.uAlive.value[j], smooth(T.lit, T.lit + 2.5, a.t)); LIT.uBreak.value = 1 - smooth(T.joined, T.joined + 1.8, a.t); W.sunk = 1 - smooth(T.knees, T.joined, a.t);
      const back = smooth(T.back, T.joined, a.t), rise = smooth(T.rises, T.up, a.t); W.x = lerp(a.x, 0, back); W.z = lerp(a.z, 0, back); W.y = lerp(a.y, 20, smooth(T.back, T.joined, a.t)); W.a = lerp(a.a, 0, rise); chest.wx = Math.sin(W.dir) * W.a; chest.wz = Math.cos(W.dir) * W.a; chest.wt = lerp(a.tw, 0, rise); chest.rate = 4; Him.look = lerp(a.look, 0, rise); heads.wantR = 0; heads.want = 0; heads.rate = 1.3; e.gone = Math.min(e.gone || 0, 1 - smooth(T.lit, T.lit + 2, a.t)); e.shiver = a.t > T.knees && a.t < T.joined ? 0.35 : 0;
      if (at(T.back)) { hear('giant_drag', world(_p.set(W.x, 4, W.z), _a), 1.6, 0.32); for (const h of W.hands) send(h.k, _a.set(W.x * 0.4 + Math.sin(W.dir) * 40 + Math.cos(W.dir) * h.s * 26, 2.4, W.z * 0.4 + Math.cos(W.dir) * 40 - Math.sin(W.dir) * h.s * 26), F2(), DOWN, 2.6, { curl: 0.1, arc: 9 }); } if (at(T.knees)) { hear('giant_burst', world(_p.set(0, 4, 0), _a), 1.4, 0.36); G.cam.shake(0.6); } if (a.t > T.knees && a.t < T.joined) dust(3, 0, 4, 0, 40);
      if (at(T.joined)) { hear('giant_slam', world(_p.set(0, 20, 0), _a), 1.6, 0.34); hear('giant_light', _a, 1.4, 0.4); G.cam.shake(0.7); }
      for (let k = 0; k < 6; k++) { const at0 = T.hands + 0.35 * ((k * 2) % 6), A = ARMS[k]; if (at(at0)) { const h = HANDS[k]; send(k, A.palm, null, null, T.takes - at0, { curl: 0, arc: 0 }); h.to.q.setFromRotationMatrix(A.Y); h.to.P.y += 1.4; W.lifted = true; } } if (a.t > T.hands && a.up >= 0) Him.lift(lerp(a.up, 0, smooth(T.falls, T.takes + 0.5, a.t))); if (a.up < 0) { /* (it lies on him: he gets up with it on his back) */ Him.lift(lerp(a.up, 0, smooth(T.back, T.rises + 1.5, a.t))); } if (at(T.takes)) for (let k = 0; k < 6; k++) { const h = HANDS[k]; send(k, ARMS[k].palm, null, null, 0.5, {}); h.to.q.setFromRotationMatrix(ARMS[k].Y); }
      if (at(T.takes + 0.5)) { for (const n of ['giant_slam', 'giant_fall']) hear(n, world(_p.set(0, 98, 0), _a), 2, 0.3); G.cam.shake(0.95); dust(120, 0, 92, 0, 36); } if (a.t > T.takes + 0.5) e.shiver = 0.25 * Math.max(0, 1 - (a.t - T.takes) / 3);
      if (a.t > T.done) { K.held(); }
    },
    /* the power taken after all from one who has the mountain in his hands again: his knees give, and he goes down on his breast with it coming after him */
    fell(f, e, a, dt, at) {
      const i = a.face; if (at(0)) { for (const n of ['giant_crack', 'giant_wake']) hear(n, world(_p.set(0, 60, 0), _a), 1.8, 0.28); G.cam.shake(0.6); a.l = [...LIT.uAlive.value]; } e.shiver = 0.5; for (let j = 0; j < 3; j++) if (j !== i) LIT.uAlive.value[j] = lerp(a.l[j], 0.02, sat(a.t / 1.4)); LIT.uBreak.value = smooth(0, 1.6, a.t); W.sunk = smooth(0.8, 2.6, a.t);
      if (at(0.4)) for (const h of W.hands) { ahead(62, h.s * 27, _a); Walk.free(_a); send(h.k, _a.setY(2.4), F2(), DOWN, 1.9, { curl: 0.2, arc: 6 }); } if (at(2.4)) { boom(ahead(30, 0, _p, 2), 1.4, 2); hear('giant_fall', world(_p, _a), 1.6, 0.32); dust(110, _p.x, 1, _p.z, 30); } if (a.t > 3) return next(e, 'taken', { face: i });
    },
    /* ITS POWER IS TAKEN: all that was written in him goes out, the last eye with it, and the rock he held for an age comes down over him, and stops */
    taken(f, e, a, dt, at, P) {
      const T = TAKEN, i = W.live; layFace(a, P); heads.rate = 2; if (at(0)) { a.up = Him.up; a.l = LIT.uAlive.value[i]; a.b = LIT.uBreak.value; hear('giant_wake', world(browAt(i, 0, _p), _a), 1.8, 0.24); hear('giant_hum', _a, 1.4, 0.24); } const out = smooth(0.3, T.dark, a.t); LIT.uAlive.value[i] = a.l * (1 - out) * (a.t < T.dark && a.t > 0.6 ? 0.6 + 0.4 * Math.sin(a.t * 23) * Math.sin(a.t * 7.3) : 1); e.gone = out; e.shiver = a.t < T.dark ? 0.5 * (1 - out) : 0;
      const u = sat((a.t - T.falls) / (T.stops - T.falls)); if (at(T.falls)) { hear('giant_burst', world(_p.set(0, 150, 0), _a), 1.8, 0.28); G.cam.shake(0.5); } if (u > 0) { if (a.to === undefined) a.to = top() - 2.5 - TITAN.load; Him.lift(lerp(a.up, a.to, u * u)); if (u < 1) { G.cam.shake(0.12 + 0.3 * u); dust(4, 0, 4, 0, 70); } } if (at(T.stops)) { for (const n of ['giant_slam', 'giant_fall', 'giant_crack']) hear(n, world(_p.set(0, 60, 0), _a), 2, 0.24); G.cam.shake(1); dust(200, 0, 2, 0, 80); }
    },
  };
  /* how far out of any hand's reach that is: against a wall, or behind a weight */
  const out = (P) => { _p.copy(P).setY(0); Walk.free(_p); return Math.hypot(_p.x - P.x, _p.z - P.z); };
  /* the highest of him that is under the rock, as he lies */
  const top = () => { let y = 0; const B = Him.body; B.stones.forEach((s, i) => { if (s.name === 'floor') return; const m = B.bones[i].matrixWorld; for (let j = 0; j < s.p.length; j += 27) { _b.set(s.p[j], s.p[j + 1], s.p[j + 2]).applyMatrix4(m).applyMatrix4(Him.inv); if (Math.abs(_b.x) < LOAD && Math.abs(_b.z) < LOAD) y = Math.max(y, _b.y); } }); return y; };
  const where = (P) => { const x = P.x - W.x, z = P.z - W.z; return { l: Math.hypot(x, z), off: angDelta(W.dir, Math.atan2(x, z)) }; };
  function done(f, e, cool) { e.last = e.act ? e.act.name : ''; e.act = null; e.shake = -1; e.hot = 0; e.listens = false; e.shiver = 0; for (let j = 0; j < 3; j++) e.brow[j] = 0; W.heave = 0; W.pull = null; heads.wantR = 0; for (const h of W.hands) { h.own = false; HANDS[h.k].lit = 0; HANDS[h.k].weight = false; } e.cool = cool ?? R(e, f, 'gap').range(...T3.gap); return true; }
  function choose(f, e, P, n) {
    const i = e.face, q = R(e, f, 'which')(); if (K.Eyes.choose(f, e, P, n)) return; if (n) { if (W.dead.some((d) => n.endsWith(ARMS[d.k].n)) && e.onT < 4) return; if (e.onT > 2.2) { if (!Grip.on || e.last === 'slap' && G.t - (e.handT ?? -99) > TF.shrug.rest) return next(e, 'shrug', { face: i }); if (K.rests(e)) { e.cool = 0.25; return; } return next(e, 'slap', { k: hand(where(P).off >= 0 ? -1 : 1), face: i }); } e.cool = 0.25; return; }
    const X = eyesOn(e, P), { l, off } = where(X), near = where(P); if (Math.abs(off) < 0.9 && out(X) > 7 && (e.last !== 'cast' || q < 0.5)) return next(e, 'cast', { k: hand(off >= 0 ? 1 : -1), face: i }); if (near.l < T3.face - 4 && Math.abs(near.off) > 0.75 && e.last !== 'flop') return next(e, 'flop', { face: i }); if (i === 2 && e.last !== 'listen' && e.noise < 0.3) return next(e, 'listen', { face: 2 }); if (Math.abs(off) > T3.half + 0.12) { e.cool = 0.15; return; }
    if (l < T3.face + T3.butt.near && Math.abs(off) < 0.3 && e.last !== 'butt') return next(e, 'butt', { face: i }); if ((l > 92 || q < 0.24) && l > 66 && Math.abs(off) < 0.3 && e.last !== 'haul' && room() > 18) return next(e, 'haul', { face: i }); if (q > 0.62 && l < 80 && e.last !== 'clap') return next(e, 'clap', { face: i });
    return next(e, 'reach', { k: hand(off >= 0 ? 1 : -1), face: i, most: i === 1 ? 3 : 2 });
  }
  /* he is kept where his face, and he, are inside the walls and off what lies there */
  const inside = (v) => { const x = v.x, z = v.z; v.x = clamp(v.x, -72, 72); v.z = clamp(v.z, -82, 86); for (const [ox, oz, r] of Walk.ROOM.off) { const R0 = r + 6, dx = v.x - ox, dz = v.z - oz, l = Math.hypot(dx, dz); if (l < R0 && l > 0.1) { v.x = ox + dx / l * R0; v.z = oz + dz / l * R0; } } return Math.hypot(v.x - x, v.z - z); };
  const room = () => { for (let s = 4; s <= 40; s += 4) if (inside(ahead(T3.face + s, 0, _p)) > 1) return s - 4; return 40; };
  /* where he is, once a step */
  function go(dt, f, e, P) {
    if (W.two === 'mends') { chest.bx = W.x; chest.by = W.y - 20; chest.bz = W.z; limbs(dt, e); return; }
    const o = where(eyesOn(e, P)), hold = W.still || e.over || e.act && e.act.t < 0; W.vw = damp(W.vw, hold ? 0 : clamp(o.off * 2.2, -T3.turn, T3.turn), hold ? 9 : 4, dt); W.dir += W.vw * dt;
    if (W.pull) { const q = W.pull, u0 = sat(q.t / q.secs); q.t += dt; const u = sat(q.t / q.secs), k = (s) => s * s * (3 - 2 * s), d = q.by * (k(u) - k(u0)); W.x += Math.sin(W.dir) * d; W.z += Math.cos(W.dir) * d; if (u >= 1) W.pull = null; } else if (!e.act && !e.over) { /* too near to do anything: he pushes himself back */ if (o.l < T3.face + 2 && Math.abs(o.off) < 0.9) { W.x -= Math.sin(W.dir) * 7 * dt; W.z -= Math.cos(W.dir) * 7 * dt; } }
    { const v = ahead(T3.face, 0, new V3()), x = v.x, z = v.z; inside(v); const l = Math.hypot(v.x - x, v.z - z), m = l > 1e-6 ? Math.min(1, 30 * dt / l) : 0; W.x = clamp(W.x + (v.x - x) * m, -74, 74); W.z = clamp(W.z + (v.z - z) * m, -84, 88); }
    W.dipV = (W.dipV || 0) + (-W.dip * 50 - W.dipV * 8) * dt; W.dip += W.dipV * dt; W.a = damp(W.a, W.wa || T3.a, W.wa ? 6 : 2.6, dt); W.wa = 0; W.y = damp(W.y, T3.y + W.heave, W.heave < 0 ? 12 : 3.2, dt); chest.bx = W.x; chest.bz = W.z; chest.by = W.y + W.dip * 0.4 - 20; let roll = 0; for (const h of W.hands) if (HANDS[h.k].now.P.y > 12) roll -= h.s * 0.09; W.rl = damp(W.rl || 0, roll, 5, dt);
    chest.wx = Math.sin(W.dir) * W.a + Math.cos(W.dir) * W.rl; chest.wz = Math.cos(W.dir) * W.a - Math.sin(W.dir) * W.rl; chest.wt = chest.tw + angDelta(chest.tw, W.dir - W.live * A3); chest.rate = 6; heads.wantB = heads.nodB = W.dir;
    if (!e.over && !W.still && !(e.act && ['butt', 'haul', 'listen'].includes(e.act.name))) { heads.want = T3.bow - 0.35 * W.a; heads.rate = 3; heads.wantR = 0; }
    /* what he is not using he brings along with him, a hand at a time */
    if (!e.act && !e.over) { const up = W.hands.some((h) => HANDS[h.k].t < HANDS[h.k].dur); if (!up) { let far = 13, w = null; for (const h of W.hands) { ahead(T3.home[0], h.s * T3.home[1], _a); const N = HANDS[h.k].now.P, d = Math.hypot(N.x - _a.x, N.z - _a.z); if (d > far) { far = d; w = h; } } if (w) plant(w, 0.42, 5); } }
    if (W.flat) Him.look = damp(Him.look, 0, 8, dt); limbs(dt, e); W.still = W.flat = false;
  }
  /* the four that are done go after him: two along his flanks, two over his back */
  function limbs(dt, e) { if (W.lifted && W.two === 'mends') return; for (const d of W.dead) { const H = HANDS[d.k], s = Math.sign(d.rel) || 1, top = Math.abs(d.rel) > 2; ahead(top ? 6 : 14, s * (top ? 20 : 33), _p); if (!d.P) d.P = H.now.P.clone().setY(H.now.P.y - 2); const x = d.P.x - _p.x, z = d.P.z - _p.z, l = Math.hypot(x, z); if (l > 5) { const k = Math.min(1, (l - 5) / l, 26 * dt / l); d.P.x -= x * k; d.P.z -= z * k; } d.P.y = damp(d.P.y, floorY(d.P), 6, dt); H.free = H.dead = false; H.lit = 0; H.weight = false; H.t = H.dur = 1; H.arc = 0; H.to.P.copy(d.P).setY(d.P.y + 2); H.from.P.copy(H.to.P); turned(_d.set(-Math.sin(W.dir - s * 0.4), 0, -Math.cos(W.dir - s * 0.4)), DOWN, H.to.q); H.from.q.copy(H.to.q); H.to.curl = H.from.curl = 0.6; } void e; }
  return { ACTS, choose, go, done, out };
}
/* the two ends, in seconds from their beginning */
export const MEND = { lit: 0.6, back: 1.2, knees: 2.6, joined: 6.2, rises: 6.0, hands: 8.4, up: 11, falls: 8.4, takes: 13, done: 17 }, TAKEN = { dark: 3.4, falls: 4.2, stops: 9.5 };
