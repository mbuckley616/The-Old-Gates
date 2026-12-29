/* global THREE */
// The giant on his hands (Session 4036): how he goes in the second part of his fight. The page is docs/devlog/4036.md, the fight actors/titan-fight.js, his body actors/titan.js.
// His arms are 47 m long and he is 45 from the waist to the shoulder: on his hands he clears the floor by a man's height or two, and could never lift the legs he left in it. So he tears loose at the
// waist, they go down in the pit he made, and he goes tilted forward on four hands, the two of the face that is out trailing behind.
//   `W` is where he is: the ball of his waist (x, y, z in his metres), which way he goes (`dir`), how fast (`v`). He is turned so that the dead face is behind him.
//   One hand is off the floor at a time (`GAIT`), and each comes down ahead of where it would be if he stood, by half of what he goes while it is down. Nothing here strikes anybody: that is the fight's.
import { ARMS, Him } from './titan.js';
import { angDelta, clamp, damp, lerp, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, A3 = Math.PI * 2 / 3, _a = new V3(), _f = new V3();
export const GO = { tilt: 0.5, high: 9.5 /* the ball of his waist over the floor */, beat: 0.86 /* seconds from one hand's coming down to the next's */, up: 0.8 /* how much of a beat a hand is in the air */, arc: 11, v: 6.5, turn: 0.42, front: [44, 14], back: [8, 26] /* where his hands stand from his waist: ahead, and to the side */, sink: 15, slabs: 4.5 };
export const W = { on: false, gone: 0, x: 0, y: 20, z: 0, dir: 0, v: 0, vw: 0, want: 0, beat: 0, n: 0, sunk: 0, dip: 0, dipV: 0, side: 0, sideV: 0, hands: [] };

/* the height of what he broke, at a place: the slabs and the ruin of his knees, as they lie now */
export function floorAt(x, z) {
  let best = 0; const B = Him.body; for (const [n, by] of [['floor', W.sunk * GO.slabs], ['hips', W.sunk * GO.sink]]) { const st = B.stones[Him.no[n]], P = st.p; for (const c of st.chunks) { if ((c.x - x) ** 2 + (c.z - z) ** 2 > c.r * c.r) continue; for (const i of c.list) {
    const ax = P[i], az = P[i + 2], bx = P[i + 3], bz = P[i + 5], cx = P[i + 6], cz = P[i + 8], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * P[i + 1] + v * P[i + 4] + (1 - u - v) * P[i + 7] - by; if (y > best) best = y; } } }
  return best;
}
/* the four he has, as they come round: a front one, the back one across from it, the other front one, the other back one */
export function begin(gone, x, z, dir) {
  Object.assign(W, { on: true, gone, x, z, dir, y: GO.high, v: 0, vw: 0, want: dir, beat: 0, n: 0, dip: 0, dipV: 0, side: 0, sideV: 0 }); const ahead = gone * A3 + Math.PI;
  const L = ARMS.map((A, k) => ({ k, rel: angDelta(ahead, Math.atan2(A.sh.x, A.sh.z)), dead: A.i === gone })), live = L.filter((l) => !l.dead), fr = live.filter((l) => Math.abs(l.rel) < 1).sort((a, b) => a.rel - b.rel), bk = live.filter((l) => Math.abs(l.rel) >= 1).sort((a, b) => a.rel - b.rel);
  W.hands = [[fr[1], 1, true], [bk[0], -1, false], [fr[0], -1, true], [bk[1], 1, false]].map(([l, s, front], i) => ({ k: l.k, s, front, i, P: home(s, front, new V3(), 0), dir })); for (const h of W.hands) h.P.y = floorAt(h.P.x, h.P.z); W.dead = L.filter((l) => l.dead).map((l) => ({ k: l.k, s: Math.sign(l.rel), P: null })); return W;
}
/* where a hand stands, `ahead` seconds from now */
export function home(s, front, out, ahead) { const [f, r] = front ? GO.front : GO.back, d = W.dir + clamp(W.vw * ahead, -0.5, 0.5), x = W.x + Math.sin(W.dir) * W.v * ahead, z = W.z + Math.cos(W.dir) * W.v * ahead, S = Math.sin(d), C = Math.cos(d); return out.set(x + S * f + C * s * r, 0, z + C * f - S * s * r); }
/* one step of it: where he is, then his hands. `on(what, hand)` is told as one lifts and as it comes down */
export function go(dt, HANDS, chest, turned, down, on) {
  const off = angDelta(W.dir, W.want), full = Math.cos(clamp(off, -1.4, 1.4)); W.vw = damp(W.vw, clamp(off * 1.1, -GO.turn, GO.turn), 2, dt); W.dir += W.vw * dt; W.v = damp(W.v, (W.fast ?? GO.v) * Math.max(0, full), 1.4, dt); const moving = W.v > 0.35 || Math.abs(W.vw) > 0.05;
  /* he goes on in heaves: quickest as a hand has just taken his weight */
  const was = W.beat; if (moving || W.beat % 1 > 0.02) W.beat += dt / GO.beat; const u = W.beat % 1, n = Math.floor(W.beat) % 4, pull = 1 + 0.3 * Math.cos(u * Math.PI * 2 + 0.4); W.x += Math.sin(W.dir) * W.v * pull * dt; W.z += Math.cos(W.dir) * W.v * pull * dt;
  const F = Math.floor(W.beat) !== Math.floor(was) || !W.begun; W.begun = true; let low = 0;
  for (const h of W.hands) {
    const H = HANDS[h.k], mine = h.i === n && moving; if (mine && F) { h.from = h.P.clone(); h.fd = h.dir; h.up = true; on && on('lift', h); }
    if (h.up) { const e = sat(u / GO.up), stance = 3.2 * GO.beat, left = (1 - e) * GO.up * GO.beat; home(h.s, h.front, _a, left + stance / 2); if (e < 0.75) { h.to = (h.to || new V3()).copy(_a); h.to.y = floorAt(_a.x, _a.z); h.td = W.dir + h.s * (h.front ? 0.12 : 0.5); }
      const k = e * e * (3 - 2 * e), rise = Math.sin(Math.PI * Math.pow(e, 0.8)); h.P.lerpVectors(h.from, h.to, k); h.P.y += GO.arc * (h.front ? 1 : 0.7) * rise; h.dir = h.fd + angDelta(h.fd, h.td) * k; h.air = rise; if (e >= 1 || !mine) { h.P.copy(h.to); h.dir = h.td; h.up = false; h.air = 0; W.dipV -= h.front ? 7 : 4.5; W.sideV += h.s * 0.22; on && on('down', h); } }
    low += h.P.y - (h.up ? GO.arc * (h.front ? 1 : 0.7) * h.air : 0);
    /* the hand hangs from the wrist as it goes, and is laid heel first */
    H.free = H.dead = false; H.t = H.dur = 1; H.arc = 0; const P = _a.copy(h.P).setY(h.P.y + 2.1); H.to.P.copy(P); H.from.P.copy(P); const q = h.air || 0; turned(_f.set(Math.sin(h.dir), -0.75 * q * (sat(u / GO.up) < 0.6 ? 1 : -0.3), Math.cos(h.dir)), _a.set(-Math.sin(h.dir) * 0.6 * q, -1, -Math.cos(h.dir) * 0.6 * q), H.to.q); H.from.q.copy(H.to.q); H.to.curl = H.from.curl = 0.1 + 0.75 * q;
  }
  /* his weight: it drops on to each hand as that lands, and comes back */
  W.dipV += (-W.dip * 60 - W.dipV * 9) * dt; W.dip += W.dipV * dt; W.sideV += (-W.side * 30 - W.sideV * 7) * dt; W.side += W.sideV * dt; const lift = W.hands.find((h) => h.up), under = floorAt(W.x, W.z);
  W.y = damp(W.y, Math.max(low / 4 * 0.9, under - 5) + GO.high, 1.8, dt); { /* never so high that a hand he stands on is off the floor */ let most = 0; for (const h of W.hands) if (!h.up) most = Math.max(most, HANDS[h.k].short); W.y -= Math.min(most, 4) * Math.min(1, 12 * dt); } chest.bx = W.x; chest.bz = W.z; chest.by = W.y + W.dip - 20; const tilt = GO.tilt + W.dip * 0.018, roll = W.side + (lift ? -lift.s * 0.05 * lift.air : 0);
  /* (toward the hands that hold him, away from the one in the air) */ chest.wx = Math.sin(W.dir) * tilt + Math.cos(W.dir) * roll; chest.wz = Math.cos(W.dir) * tilt - Math.sin(W.dir) * roll; chest.wt = chest.tw + angDelta(chest.tw, W.dir - W.gone * A3 - Math.PI); chest.rate = 5;
  /* the two that are done drag after him */
  for (const d of W.dead) { const H = HANDS[d.k], b = W.dir + Math.PI - d.s * 0.42; _a.set(W.x + Math.sin(b) * 30, 0, W.z + Math.cos(b) * 30); if (!d.P) d.P = _a.clone(); _f.subVectors(d.P, _a); _f.y = 0; const l = _f.length(); if (l > 5) d.P.addScaledVector(_f, (5 - l) / l); d.P.y = damp(d.P.y, floorAt(d.P.x, d.P.z), 6, dt); H.free = H.dead = false; H.lit = 0; H.t = H.dur = 1; H.arc = 0; H.to.P.copy(d.P).setY(d.P.y + 2); H.from.P.copy(H.to.P); turned(_f.set(Math.sin(b), 0, Math.cos(b)), down, H.to.q); H.from.q.copy(H.to.q); H.to.curl = H.from.curl = 0.6; }
}
