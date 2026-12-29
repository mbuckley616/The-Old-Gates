/* global THREE */
// The giant on his hands (Session 4036): how he goes in the second part of his fight. The page is docs/devlog/4036.md, the fight actors/titan-fight.js, his body actors/titan.js.
// His arms are 47 m long and he is 45 from the waist to the shoulder: on his hands he clears the floor by a man's height or two, and could never lift the legs he left in it. So he tears loose at the
// waist, they go down in the pit he made, and he goes tilted forward on four hands, the two of the face that is out trailing behind.
//   `W` is where he is: the ball of his waist (x, y, z in his metres), which way he goes (`dir`), how fast (`v`). He is turned so that the dead face is behind him.
//   One hand is off the floor at a time (`GAIT`), and each comes down ahead of where it would be if he stood, by half of what he goes while it is down. Nothing here strikes anybody: that is the fight's.
import { ARMS, Him } from './titan.js';
import { angDelta, clamp, damp, lerp, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, A3 = Math.PI * 2 / 3, _a = new V3(), _f = new V3();
export const GO = { tilt: 0.5, high: 9.5 /* the ball of his waist over the floor */, beat: 0.86 /* seconds from one hand's coming down to the next's */, up: 0.8 /* how much of a beat a hand is in the air */, arc: 11, v: 6.5, turn: 0.42, front: [44, 14], back: [8, 26] /* where his hands stand from his waist: ahead, and to the side */, sink: 21, slabs: 7 };
/* where a hand of his may lie (its palm's middle, from where he knelt): inside the walls, and off what stands in his hall (world/mark-gatehall-plan.js): the three weights when they are down, and the fire where one wakes. x, z, how near */
export const ROOM = { x: 78, z: 86, off: [[70, 68, 21], [-70, 68, 21], [60, -75, 21], [-80, -70, 16]], body: [34, 42] };
export function free(P) { P.x = clamp(P.x, -ROOM.x, ROOM.x); P.z = clamp(P.z, -ROOM.z, ROOM.z); for (const [x, z, r] of ROOM.off) { let dx = P.x - x, dz = P.z - z, l = Math.hypot(dx, dz); if (l >= r) continue; if (l < 1) { dx = -x; dz = -z; l = Math.hypot(dx, dz); } P.x = x + dx / l * r; P.z = z + dz / l * r; } return P; }
export const W = { on: false, gone: 0, x: 0, y: 20, z: 0, dir: 0, v: 0, vw: 0, want: 0, beat: 0, n: 0, sunk: 0, dip: 0, dipV: 0, side: 0, sideV: 0, hands: [], dead: [], stand: false /* no hand is lifted */, spin: false /* he turns where he stands */, pace: 1, tilt: 0.5, heave: 0, lay: null /* he is down: { a, b, y } */, stopped: false };
/* every hand of his is on the floor */
export const still = () => !W.hands.some((h) => h.up);

/* the height of what he broke, at a place: the slabs and the ruin of his knees, as they lie now */
export function floorAt(x, z) {
  let best = 0; const B = Him.body; for (const [n, by] of [['floor', W.sunk * GO.slabs], ['hips', W.sunk * GO.sink]]) { const st = B.stones[Him.no[n]], P = st.p; for (const c of st.chunks) { if ((c.x - x) ** 2 + (c.z - z) ** 2 > c.r * c.r) continue; for (const i of c.list) {
    const ax = P[i], az = P[i + 2], bx = P[i + 3], bz = P[i + 5], cx = P[i + 6], cz = P[i + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * P[i + 1] + v * P[i + 4] + (1 - u - v) * P[i + 7] - by; if (y > best) best = y; } } }
  return best;
}
/* the four he has, as they come round: a front one, the back one across from it, the other front one, the other back one */
export function begin(gone, x, z, dir) {
  Object.assign(W, { on: true, gone, x, z, dir, y: GO.high, v: 0, vw: 0, want: dir, beat: 0, n: 0, dip: 0, dipV: 0, side: 0, sideV: 0, stand: false, spin: false, pace: 1, tilt: GO.tilt, heave: 0, lay: null, fast: undefined, begun: false, told: -1, tl: GO.tilt }); const ahead = gone * A3 + Math.PI;
  const L = ARMS.map((A, k) => ({ k, rel: angDelta(ahead, Math.atan2(A.sh.x, A.sh.z)), dead: A.i === gone })), live = L.filter((l) => !l.dead), fr = live.filter((l) => Math.abs(l.rel) < 1).sort((a, b) => a.rel - b.rel), bk = live.filter((l) => Math.abs(l.rel) >= 1).sort((a, b) => a.rel - b.rel);
  W.hands = [[fr[1], 1, true], [bk[0], -1, false], [fr[0], -1, true], [bk[1], 1, false]].map(([l, s, front], i) => ({ k: l.k, s, front, i, P: home(s, front, new V3(), 0), dir })); for (const h of W.hands) h.P.y = floorAt(h.P.x, h.P.z); W.dead = L.filter((l) => l.dead).map((l) => ({ k: l.k, s: Math.sign(l.rel), P: null })); return W;
}
/* where a hand stands, `ahead` seconds from now */
export function home(s, front, out, ahead) { const [f, r] = front ? GO.front : GO.back, d = W.dir + clamp(W.vw * ahead, -0.5, 0.5), x = W.x + Math.sin(W.dir) * W.v * ahead, z = W.z + Math.cos(W.dir) * W.v * ahead, S = Math.sin(d), C = Math.cos(d); return out.set(x + S * f + C * s * r, 0, z + C * f - S * s * r); }
/* no hand of his has been left behind by a turn, or by a blow */
export const settled = () => W.hands.every((h) => h.own || home(h.s, h.front, _a, 0).setY(0).distanceTo(_f.set(h.P.x, 0, h.P.z)) < 17 || h.held);
/* one step of it: where he is, then his hands. `on(what, hand)` is told as one lifts and as it comes down */
export function go(dt, HANDS, chest, turned, down, on, most) {
  const off = angDelta(W.dir, W.want), full = Math.cos(clamp(off, -1.4, 1.4)); W.vw = damp(W.vw, clamp(off * 1.1, -GO.turn, GO.turn), 2, dt); W.dir += W.vw * dt; if (W.stand && !W.spin) W.vw = damp(W.vw, 0, 6, dt); W.v = damp(W.v, W.stand ? 0 : (W.fast ?? GO.v) * Math.max(0, full), W.stand ? 5 : 1.4, dt); const moving = Math.abs(W.v) > 0.35 || Math.abs(W.vw) > 0.05 || !W.stand && !settled();
  /* he goes on in heaves: quickest as a hand has just taken his weight */
  const was = W.beat; const pace = GO.beat / W.pace; if (W.stand ? !still() : moving || !still()) W.beat += dt / pace; const u = W.beat % 1, n = Math.floor(W.beat) % 4, pull = 1 + 0.3 * Math.cos(u * Math.PI * 2 + 0.4); W.x += Math.sin(W.dir) * W.v * pull * dt; W.z += Math.cos(W.dir) * W.v * pull * dt; if (most) { const x = clamp(W.x, -most[0], most[0]), z = clamp(W.z, -most[1], most[1]); W.stopped = Math.hypot(x - W.x, z - W.z) > 1e-6; W.x = x; W.z = z; }
  const F = Math.floor(W.beat) !== Math.floor(was) || !W.begun; W.begun = true; let low = 0;
  for (const h of W.hands) {
    const H = HANDS[h.k], mine = h.i === n; if (h.own) { low += H.now.P.y > 14 ? 0 : H.now.P.y - 2.1; continue; } if (mine && F && moving && !W.stand) { h.from = h.P.clone(); h.fd = h.dir; h.up = true; on && on('lift', h); }
    if (h.up) { const e = sat(u / GO.up), stance = 3.2 * pace, left = (1 - e) * GO.up * pace; home(h.s, h.front, _a, left + stance / 2); free(_a); if (e < 0.4 || !h.to0) { h.to0 = true; h.to = (h.to || new V3()).copy(_a); h.to.y = floorAt(_a.x, _a.z); h.td = W.dir + h.s * (h.front ? 0.12 : 0.5); }
      const k = e * e * (3 - 2 * e), rise = Math.sin(Math.PI * Math.pow(e, 0.8)); h.P.lerpVectors(h.from, h.to, k); h.P.y += GO.arc * (h.front ? 1 : 0.7) * rise; h.dir = h.fd + angDelta(h.fd, h.td) * k; h.air = rise; if (e >= 1 || !mine) { h.P.copy(h.to); h.dir = h.td; h.up = false; h.to0 = false; h.air = 0; W.dipV -= h.front ? 7 : 4.5; W.sideV += h.s * 0.22; on && on('down', h); } }
    if (!h.up && W.sunk > 0 && W.sunk < 1) h.P.y = floorAt(h.P.x, h.P.z); low += h.P.y - (h.up ? GO.arc * (h.front ? 1 : 0.7) * h.air : 0);
    /* the hand hangs from the wrist as it goes, and is laid heel first */
    H.free = H.dead = false; H.t = H.dur = 1; H.arc = 0; const P = _a.copy(h.P).setY(h.P.y + 2.1); H.to.P.copy(P); H.from.P.copy(P); const q = h.air || 0; turned(_f.set(Math.sin(h.dir), -0.75 * q * (sat(u / GO.up) < 0.6 ? 1 : -0.3), Math.cos(h.dir)), _a.set(-Math.sin(h.dir) * 0.6 * q, -1, -Math.cos(h.dir) * 0.6 * q), H.to.q); H.from.q.copy(H.to.q); H.to.curl = H.from.curl = 0.1 + 0.75 * q;
  }
  /* his weight: it drops on to each hand as that lands, and comes back */
  W.dipV += (-W.dip * 60 - W.dipV * 9) * dt; W.dip += W.dipV * dt; W.sideV += (-W.side * 30 - W.sideV * 7) * dt; W.side += W.sideV * dt; const lift = W.hands.find((h) => h.up && !h.own), under = floorAt(W.x, W.z);
  /* the next to be lifted says so: the shoulder over it drops, and dust runs from its palm */ const nx = W.hands[(n + 1) % 4], say = !W.stand && moving && !nx.own ? smooth(0.32, 0.8, u) : 0; W.say = say; W.nx = nx.k; if (say > 0 && W.told !== Math.floor(W.beat)) { W.told = Math.floor(W.beat); on && on('tell', nx); }
  W.tl = damp(W.tl, W.tilt, 3, dt); W.y = damp(W.y, W.lay ? W.lay.y : Math.max(low / 4 * 0.9, under - 5) + GO.high + W.heave, W.lay ? 4 : W.heave < -1 ? 9 : 1.8, dt); if (!W.lay) { /* never so high that a hand he stands on is off the floor */ let far = 0; for (const h of W.hands) if (!h.up && !h.own) far = Math.max(far, HANDS[h.k].short); W.y = Math.max(W.y - Math.min(far, 4) * Math.min(1, 12 * dt), GO.high - 5 + Math.min(0, W.heave)); } chest.bx = W.x; chest.bz = W.z; chest.by = W.y + W.dip - 20; const tilt = W.tl + W.dip * 0.018 + say * (nx.front ? 0.06 : -0.045), roll = W.side + (lift ? -lift.s * 0.05 * lift.air : 0) + say * nx.s * 0.13;
  /* (toward the hands that hold him, away from the one in the air) */ chest.wx = Math.sin(W.dir) * tilt + Math.cos(W.dir) * roll; chest.wz = Math.cos(W.dir) * tilt - Math.sin(W.dir) * roll; chest.wt = chest.tw + angDelta(chest.tw, W.dir - W.gone * A3 - Math.PI); chest.rate = 5; if (W.lay) { chest.wx = Math.sin(W.lay.b) * W.lay.a; chest.wz = Math.cos(W.lay.b) * W.lay.a; chest.rate = 3.4; }
  /* the two that are done drag after him */
  for (const d of W.dead) { const H = HANDS[d.k], b = W.dir + Math.PI - d.s * 0.95; _a.set(W.x + Math.sin(b) * 17, 0, W.z + Math.cos(b) * 17); if (!d.P) d.P = H.now.P.clone().setY(H.now.P.y - 2); _f.subVectors(d.P, _a); _f.y = 0; const l = _f.length(); if (l > 5) d.P.addScaledVector(_f, (5 - l) / l); d.P.y = damp(d.P.y, floorAt(d.P.x, d.P.z), 6, dt); H.free = H.dead = false; H.lit = 0; H.t = H.dur = 1; H.arc = 0; H.to.P.copy(d.P).setY(d.P.y + 2); H.from.P.copy(H.to.P); turned(_f.set(Math.sin(b), 0, Math.cos(b)), down, H.to.q); H.from.q.copy(H.to.q); H.to.curl = H.from.curl = 0.6; }
}
