/* global THREE */
// The head of the thing in the ice, once it is out (Session 3963; actors/icebound.js is the rest of its mind). Michael, 28 Dec 2026: "the mouth needs to be way more mobile/reactive. I was basically
// inside of it's mouth attacking it and it did next to nothing", and "There should be a big attack it does where it rears its head back, and then quickly snaps at you ... it should deathshake
// you for more damage, then ragdoll toss you."
//   the head    goes after whoever it fights, its jaws working, its tongue after them; struck in the face it starts back, and it gapes
//   the bite    one who stands in its mouth or against it is bitten: the head is drawn back and up with its jaws wide (`tell`), and comes down where they stood `lock` before. It is over in a second
//               and a quarter, and begins again at once if they are there still. The side of its head is where to stand
//   the snap    the great one. The head goes up and back over its shoulders, slowly, and it is heard to draw its breath in; then it comes down over all the ground there is, faster than anything else it does.
//               Got past, its teeth are fast in the ice and its mouth hangs open: nothing hurts it more. Caught, one is held in the teeth (actors/taken.js), shaken from side to side four
//               times with harm at each, and thrown across the hall. Nothing struck at it lets them go. One who was whole when it caught them lives (`spare`), and it is not done twice in `every` seconds
//   the arms    go round its body and never through it, nor through each other (`clear`): each elbow is let turn about its own arm until it is out of the way of all that is laid before it
// It is handed what it needs of icebound.js once (`jaws(K)`), and nothing here knows of the rest. All of it is in the ice's own numbers. Its times are the game's own, and it draws no lot.
import { G } from '../game/ctx.js';
import { strike } from '../game/combat.js';
import { canTake, fling, hold, hurt, seize } from './taken.js';
import { HALL, out } from '../world/seaice.js';
import { ARM, ARMN, B, GREAT, SPN } from './icebound-body.js';
import { angDelta, clamp, damp, lerp, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new V3();
export const JAWS = {
  bite: { tell: 0.6, lock: 0.17, go: 0.13, shut: 0.14, rest: 0.38, r: 1.35, back: 2.4 },
  /* `at`: from the first of it to when the head goes; `lock`: how long before that it stops following; `far`: from its middle to the furthest its teeth close */
  snap: { at: 2.15, lock: 0.5, run: 0.2, far: 19, near: 8.5, r: 1.55, held: 5.4, lift: 0.4, shakes: [0.62, 1.04, 1.46, 1.88], toss: 2.42, end: 3.7, fling: 14, up: 7.5, every: 24, first: 7 },
  spare: 0.05, warn: 0.85, cap: 0.13,
};
const no = { unblockable: true, parry: false, big: true, heavy: true };
const BITE = { name: 'ib_bite', parry: false, big: true, dmg: 1.05, post: 2, stop: 0.08 }, CATCH = { ...no, name: 'ib_catch', dmg: 1.7, post: 0, stop: 0.16 }, SHAKE = { ...no, name: 'ib_shake', dmg: 1.12, post: 0, stop: 0.05 }, SHUT = { ...no, name: 'ib_shut', dmg: 1.5, post: 3, stop: 0.12 };
const SHOVED = { fling: 9, up: 4.4, lie: 0.7, rise: 0.9 };

export function jaws(K) {
  const { cry, floorAt, flat, foes, land, loc, off, shake, chips, spot } = K, dirAt = (a, pitch, o) => o.set(Math.cos(a) * Math.cos(pitch), Math.sin(pitch), Math.sin(a) * Math.cos(pitch));
  /* how far one stands along its mouth from the hinge, and how far aside; `_c` is left at the place on its middle line beside them */
  const along = (e, p) => { const h = Math.hypot(e.skd.x, e.skd.z) || 1e-3, x = e.skd.x / h, z = e.skd.z / h, dx = p.x - e.sk.x, dz = p.z - e.sk.z, a = dx * x + dz * z; _c.copy(e.sk).addScaledVector(e.skd, a / h); return [a / h, -dx * z + dz * x]; };
  const inMouth = (e, p, pad = 0) => { const [a, b] = along(e, p); return a > 0.7 && a < 8.3 + pad && Math.abs(b) < lerp(1.75, 1.2, sat(a / 7)) + 0.35 + pad && _c.y - 2.9 < p.y + 1.7; };

  /* ---------------- what it does about nothing in particular ---------------- */
  /* how it carries its head: over the ground, and after them. `rel`: how far round from its front they are */
  function poise(e, gape, d, rel, p) {
    const near = sat((15 - d) / 6), a0 = clamp(rel, -0.8, 0.8), t = G.t, y = 7.1 + 0.5 * Math.sin(t * 0.9) - 0.7 * near, sk = spot(e, 8.7 - 0.9 * near + 0.3 * Math.sin(t * 0.63), a0 * 4.6, y, new V3()); let yaw = e.th + a0 * 1.1, pitch = -0.30;
    if (p) { const l = flat(p, sk.x, sk.z); yaw = e.th + clamp(angDelta(e.th, Math.atan2(p.z - sk.z, p.x - sk.x)), -1.05, 1.05); if (l < 1.5) yaw = e.th + a0; pitch = clamp(-Math.atan2(sk.y - p.y - 1.2, Math.max(l, 3)), -0.62, -0.1); }
    /* the jaws work: a little always, and now and then wide */
    const g = t * 0.53 + e.n * 0.37, yawn = smooth(0.86, 0.93, g % 1) * (1 - smooth(0.97, 1, g % 1)), chew = 0.09 * Math.max(0, Math.sin(t * 2.7)) * Math.max(0, Math.sin(t * 0.8 + 1)) * 3;
    e.want = { hump: 7.4 + 0.25 * Math.sin(t * 1.1), sk, dir: dirAt(yaw, pitch + 0.16 * yawn, new V3()), gape: gape + 0.10 + chew + 0.62 * yawn * (0.4 + 0.6 * near), rate: 4.2, jaw: 9 }; e.tongueTo = 0.2 + 0.55 * near + 0.5 * yawn;
  }
  /* struck there: it starts back from the side it came from, and its mouth comes open */
  function flinch(e, k, x, z) { if (!e.body || (G.t - (e.flT ?? -9)) < 0.45) return; e.flT = G.t; e.flK = k; const [, b] = along(e, { x, z }); e.flS = b > 0 ? -1 : 1; cry('ib_yelp', e.sk, k > 1 ? 1 : 0.6); }
  /* laid over all it means to do, last of all, as it is drawn: the starting back, and its shaking */
  function over(e, dt, b) {
    const w = e.want, q = G.t - (e.flT ?? -9); if (q < 0.5 && !(e.mv && e.mv.k === 'snap' && e.mv.t < JAWS.snap.at + JAWS.snap.run + 0.05)) { const u = Math.sin(Math.min(1, q / 0.5) * Math.PI) * e.flK; _a.set(-e.skd.z, 0, e.skd.x); w.sk.addScaledVector(_a, 0.75 * u * e.flS); w.sk.y += 0.35 * u; w.dir.addScaledVector(_a, 0.22 * u * e.flS).normalize(); w.gape = Math.min(1.15, w.gape + 0.4 * u); w.rate = Math.max(w.rate, 11); w.jaw = Math.max(w.jaw || 0, 16); }
    e.wild = damp(e.wild || 0, e.wildTo || 0, 8, dt); e.tongueK = damp(e.tongueK ?? 0.2, e.tongueTo ?? 0.2, 7, dt); e.wildTo = 0; if (b) yields(e, dt, b);
  }

  /* ---------------- the bite ---------------- */
  function bite(f, dt, p, P, busy) {
    const e = f.ib, D = JAWS.bite; let b = e.bt; if (!b) { if (busy || p.dead || p.down || !inMouth(e, P, 0)) { e.inT = 0; return; } e.inT = (e.inT || 0) + dt; if (e.inT < (_c.y - P.y < 3.2 ? 0.08 : 0.7)) return; /* against it: at once. Only under it, as it hangs there: after a moment */ b = e.bt = { t: 0, sk: e.sk.clone(), dir: e.skd.clone(), aim: new V3().copy(P), n: 0 }; cry('ib_gape', e.sk, 0.8); }
    if (busy && !b.shut) { e.bt = null; return; } const t = b.t += dt, w = e.want; if (t < D.tell - D.lock) b.aim.copy(P); const fy = floorAt(b.aim.x, b.aim.z), dx = b.aim.x - b.sk.x, dz = b.aim.z - b.sk.z, l = Math.hypot(dx, dz), a = l > 1.2 ? Math.atan2(dz, dx) : Math.atan2(b.dir.z, b.dir.x), yaw = e.th + clamp(angDelta(e.th, a), -1.2, 1.2), cx = Math.cos(yaw), cz = Math.sin(yaw);
    if (t < D.tell) { const u = smooth(0, D.tell * 0.75, t); w.sk.set(b.aim.x - cx * (6.6 + D.back * u), fy + 3.1 + 1.5 * u, b.aim.z - cz * (6.6 + D.back * u)); dirAt(yaw, lerp(-0.2, -0.12, u), w.dir); w.gape = 0.3 + 0.8 * u; w.rate = 10; w.jaw = 13; e.tongueTo = 0.5; e.wildTo = 0.25 * u; return; }
    const u = sat((t - D.tell) / D.go), z = sat((t - D.tell - D.go) / D.shut); w.sk.set(b.aim.x - cx * 5.3, fy + 1.9, b.aim.z - cz * 5.3); dirAt(yaw, -0.16, w.dir); w.rate = 26; w.gape = u < 1 ? 1.05 : 0.02; w.jaw = u < 1 ? 14 : 40; e.tongueTo = 0.1;
    if (u >= 1 && !b.shut) { b.shut = true; cry('ib_clack', b.aim, 1); shake(b.aim, 0.22, 16); chips(b.aim, 4, 3, 0.14); const n = ++f.swingN; for (const o of foes(f)) { loc(o, _d); if (off(_d) > 2.6 || flat(_d, b.aim.x, b.aim.z) > D.r + o.radius) continue; const how = land(f, o, BITE, null, n, b.aim.x - cx * 3, b.aim.z - cz * 3); if (how === 'hit' && !o.dead) { const [X, Z] = out(cx, cz); o.vel.x += X * 6; o.vel.z += Z * 6; } } }
    if (z >= 1) { const v = smooth(D.tell + D.go + D.shut, D.tell + D.go + D.shut + D.rest, t); w.sk.y += 1.6 * v; w.sk.x -= cx * 1.4 * v; w.sk.z -= cz * 1.4 * v; w.gape = 0.12; w.rate = 7; w.jaw = 9; } if (t > D.tell + D.go + D.shut + D.rest) { e.bt = null; e.inT = 0; }
  }

  /* ---------------- the snap ---------------- */
  const teeth = (e, o) => { o.copy(e.sk).addScaledVector(e.skd, 4.9); o.y -= 0.35; return o; };
  function snap(f, dt, m, p, d, rel) {
    const e = f.ib, D = JAWS.snap, t0 = m.t - dt, t = m.t, at = (k) => t0 < k && t >= k; e.agape = false;
    if (t < D.at) {
      if (t < D.at - D.lock) { e.th += clamp(rel, -1, 1) * 1.0 * dt; const a = Math.atan2(p.z - e.c.z, p.x - e.c.x), b = e.th + clamp(angDelta(e.th, a), -0.75, 0.75), r = clamp(d, D.near, D.far); m.a = b; m.aim.set(e.c.x + Math.cos(b) * r, 0, e.c.z + Math.sin(b) * r); }
      const u = smooth(0, 1.35, t), v = smooth(D.at - 0.7, D.at - 0.15, t); if (!m.told) { m.told = true; cry('ib_draw', e.sk, 1); m.y0 = e.sk.y; }
      /* up, and back over its own shoulders, till its throat is what one sees; and its face comes down on to them */
      e.want.sk = spot(e, lerp(8.6, 2.2, u) - 1.0 * v, 0, lerp(7.2, 11.6, u) + 0.4 * v, new V3()); dirAt(m.a, lerp(lerp(-0.25, 0.5, u), -0.34, v), e.want.dir); e.want.gape = lerp(0.12, 0.42, u) + 0.72 * v; e.want.hump = 7.4 + 1.2 * u; e.want.rate = 5; e.want.jaw = 7; e.tongueTo = 0.3 + 0.4 * v; e.wildTo = 0.5 * v; m.c0 = e.c.clone(); if (v > 0) { e.want.sk.x += 0.07 * Math.sin(G.t * 43) * v; e.want.sk.y += 0.07 * Math.sin(G.t * 37) * v; } return true;
    }
    const ca = Math.cos(m.a), sa = Math.sin(m.a), y = floorAt(m.aim.x, m.aim.z); if (!m.go) { m.go = true; cry('ib_lunge', e.sk, 1); m.r = Math.hypot(m.aim.x - m.c0.x, m.aim.z - m.c0.z); }
    if (!m.got && !m.done) {
      const u = sat((t - D.at) / D.run), k = Math.max(0, m.r - 12.5) + 1.5, v = smooth(0, 1, u), x = m.c0.x + ca * k * v, z = m.c0.z + sa * k * v; if (((x / 27) ** 2 + ((z - HALL.z) / 14) ** 2) < 1 || Math.abs(z - HALL.z) < Math.abs(e.c.z - HALL.z)) { e.c.x = x; e.c.z = z; }
      /* from where it hung to where they stood, down a curve, with its under jaw along the ice at the end of it */
      m.s0 = m.s0 || e.sk.clone(); m.d0 = m.d0 || e.skd.clone(); const w = u * u * (3 - 2 * u); _a.set(m.aim.x - ca * 4.9, y + 1.0, m.aim.z - sa * 4.9); e.want.sk.lerpVectors(m.s0, _a, w); e.want.sk.y += 1.4 * Math.sin(u * Math.PI); e.want.dir.lerpVectors(m.d0, dirAt(m.a, 0.42, _b), w).normalize(); e.sk.copy(e.want.sk); e.skd.copy(e.want.dir); e.want.rate = 60; e.want.gape = 1.12; e.want.jaw = 30; e.want.hump = 6.0; e.tongueTo = 0.35;
      if (u < 1) return true; const n = ++f.swingN, inIt = (o) => { loc(o, _d); const dx = _d.x - m.aim.x, dz = _d.z - m.aim.z, l = clamp(dx * ca + dz * sa, -3.4, 1.7); return off(_d) < 2.4 && Math.hypot(dx - ca * l, dz - sa * l) < D.r + o.radius; }; shake(m.aim, 0.75, 40);
      for (const o of foes(f)) { if (!inIt(o)) continue; const [X, Z] = out(m.c0.x, m.c0.z), blow = () => strike(f, o, CATCH, { n, charge: 1 }, o.centre(new V3()), X, Z); if (!m.got && canTake(o)) { const h0 = o.hp, whole = h0 >= o.hpMax * 0.98, x0 = o.pos.clone(); if (seize(o, f, blow, 'held')) { m.got = o; m.g0 = t; m.whole = whole; m.per = Math.max(h0 - o.hp, 0.01) / CATCH.dmg; o.down.eyeAt = x0.clone(); m.eye0 = x0; m.n = 0; e.seen = { o, at: o.down.eyeAt, t: 0 }; } } else blow(); }
      if (m.got) { cry('ib_clack', m.aim, 1); cry('ib_maul', m.aim, 1); G.hitstop = Math.max(G.hitstop, 0.12); m.yaw = m.a; m.y = y; return true; }
      m.done = true; m.t1 = t; m.end = t + D.held; cry('ib_slam', m.aim, 1); cry('ib_burst', m.aim, 0.45); chips(m.aim, 26, 7, 0.4); K.dust(m.aim.x, 3.6, m.aim.z, 2.4, 26); e.took = 0; return true;
    }
    return m.got ? mauled(f, dt, m, t) : fast(f, dt, m, t, y, ca, sa);
  }
  /* it bit the ice: its under jaw is in it to the teeth, and the rest of its head stands open over it, and pulls */
  function fast(f, dt, m, t, y, ca, sa) {
    const e = f.ib; if (e.took > JAWS.cap * f.hpMax && m.end - t > JAWS.warn) m.end = t + JAWS.warn; const l = m.end - t, w = l < JAWS.warn ? 1 - l / JAWS.warn : 0;
    if (l > 0) {
      e.open = true; e.agape = true; const tug = Math.max(0, Math.sin(t * 3.1)) ** 3 * 0.35; e.want.sk.set(m.aim.x - ca * 4.9, y + 0.55 + 0.25 * tug, m.aim.z - sa * 4.9); dirAt(m.a + 0.05 * Math.sin(t * 6.2) * tug, 0.72 + 0.08 * tug, e.want.dir); e.want.gape = 0.92 + 0.08 * tug; e.want.hump = 5.4 + 0.5 * tug; e.want.rate = 9; e.want.jaw = 9; e.tongueTo = 0.75 + 0.2 * Math.sin(t * 2.3); e.wildTo = 0.18 + 0.6 * w;
      if (w > 0) { if (!m.warned) { m.warned = true; cry('ib_tug', m.aim, 1); } e.want.sk.y += 0.22 * w * Math.sin(G.t * 40); e.want.hump += 1.1 * w; if (Math.random() < dt * 26) chips(m.aim, 1, 3.4, 0.18); } return true;
    }
    /* out, and shut on whatever is still in it */
    if (!m.free) { m.free = true; cry('ib_rip', m.aim, 1); cry('ib_clack', m.aim, 1); shake(m.aim, 0.45, 30); chips(m.aim, 14, 6, 0.3); const n = ++f.swingN; for (const o of foes(f)) { loc(o, _d); if (off(_d) > 2.6 || !(inMouth(e, _d, 0.35) || flat(_d, m.aim.x, m.aim.z) < 2.2)) continue; land(f, o, SHUT, SHOVED, n, e.c.x, e.c.z); } }
    e.want.gape = 0.03; e.want.jaw = 34; e.want.rate = 6; return l > -0.8;
  }
  /* it has them */
  function mauled(f, dt, m, t) {
    const e = f.ib, D = JAWS.snap, o = m.got, q = t - m.g0, q0 = q - dt, at = (k) => q0 < k && q >= k, held = o.down && o.down.by === f && o.down.phase === 'held'; if (!held && !m.gone) { m.gone = true; m.g1 = q; }
    if (!m.gone) {
      /* up off the ice, and then the whole of its neck goes: to one side and to the other, as a dog does with a rat */
      const u = smooth(0, D.lift, q), P = D.shakes, s0 = P[0], st = P[1] - P[0], on = smooth(s0 - 0.3, s0 - 0.05, q), ph = (q - s0) / st, side = on * Math.cos(Math.min(ph, 3) * Math.PI), wind = smooth(P[3], D.toss - 0.16, q), go = smooth(D.toss - 0.16, D.toss + 0.06, q), yaw = m.a + 0.50 * side; m.far = m.far || across(e, m.a);
      const Y = lerp(lerp(yaw, m.a - m.far * 0.75, wind), m.a + m.far * 0.6, go), cx = Math.cos(m.a), cz = Math.sin(m.a), sx = Math.cos(Y), sz = Math.sin(Y), lift = lerp(1.0, 5.0, u) + 0.35 * Math.abs(side) + 1.3 * wind, bx = m.aim.x - cx * 7.0, bz = m.aim.z - cz * 7.0;
      e.want.sk.set(bx + (sx - cx) * 1.6, m.y + lift, bz + (sz - cz) * 1.6); dirAt(Y, lerp(0.3, -0.12, u) + 0.24 * wind, e.want.dir); e.want.gape = 0.26; e.want.jaw = 26; e.want.rate = 17; e.want.hump = 7.8; e.roll = 0.3 * side * on; e.tongueTo = 0.05;
      const k = P.findIndex((x) => at(x)); if (k >= 0) { const spare = JAWS.spare * o.hpMax, dmg = m.whole ? Math.min(SHAKE.dmg, Math.max(0.02, (o.hp - spare) / (m.per * 1.2) / (4 - k))) : SHAKE.dmg; hurt(o, f, { ...SHAKE, dmg }); cry('ib_shaken', e.sk, 1); shake(e.sk, 0.10, 20); G.fx?.burst(o.pos, [0.5, 0.02, 0.02], 10, 4, 0.06); }
      teeth(e, _q); const [X, Z] = out(_q.x, _q.z); hold(o, f, X, _q.y, Z); watch(e, o, dt, sea(bx + cx * 4.9, m.y + 1.6, bz + cz * 4.9));
      if (q >= D.toss) { const a = m.a + m.far * 1.15, [vx, vz] = out(Math.cos(a), Math.sin(a)); m.gone = true; m.g1 = q; fling(o, f, vx * D.fling, D.up, vz * D.fling); cry('ib_sweep', e.sk, 1); cry('ib_roar', e.sk, 0.8); }
      return true;
    }
    e.roll = 0; const v = q - m.g1; e.want.gape = 0.75 * (1 - smooth(0.5, 1.0, v)) + 0.1; e.want.rate = 5; e.want.jaw = 12; return v < D.end - D.toss;
  }
  const sea = (x, y, z) => { const [X, Z] = out(x, z); return _b.set(X, y, Z); };
  /* the view of one it has goes with the middle of it and not with every shake; and is let go after them, eased, once they are thrown (`eyeAt`: Cam, actors/player.js) */
  function watch(e, o, dt, to) { const s = e.seen; if (!s) return; if (to) s.at.lerp(to, 1 - Math.exp(-3.2 * dt)); else { s.t += dt; s.at.lerp(o.pos, 1 - Math.exp(-(4 + 12 * s.t) * dt)); if ((s.t > 0.9 && s.at.distanceTo(o.pos) < 0.3) || s.t > 3 || !o.down) { if (o.down) o.down.eyeAt = null; e.seen = null; } } }
  function after(f, dt) { const e = f.ib; if (e.seen && !(e.mv && e.mv.got && !e.mv.gone)) watch(e, e.seen.o, dt, null); if (!e.mv || e.mv.k !== 'snap') e.roll = 0; }
  /* which way is across the hall, and not into a wall: 1 or -1 */
  function across(e, a) { const room = (s) => { let r = 0; const c = Math.cos(a + s * 1.15), z = Math.sin(a + s * 1.15); while (r < 22 && ((e.sk.x + c * (4 + r)) / 34) ** 2 + ((e.sk.z + z * (4 + r) - HALL.z) / 20) ** 2 < 1) r += 1; return r; }; return room(1) >= room(-1) ? 1 : -1; }

  /* its head goes to the other side of itself from a hand that comes down before it. `hx, hz`: where the hand is; `sd`: which hand; `k`: how far it has got out of the way */
  function aside(e, hx, hz, sd, k) { const c = Math.cos(e.th), s = Math.sin(e.th), dx = hx - e.c.x, dz = hz - e.c.z, F = dx * c + dz * s, L = -dx * s + dz * c, w = e.want, y = w.sk.y, bl = clamp(L * 0.45 - sd * 3.2, -5.2, 5.2), al = L - sd * 6.2, a = e.th + clamp(Math.atan2(al - bl, Math.max(F - 8.2, 2.5)), -0.75, 0.75), pt = Math.asin(clamp(w.dir.y, -1, 1)); w.sk.lerp(spot(e, 8.2, bl, y, _a), k); w.dir.lerp(dirAt(a, pt, _b), k).normalize(); }

  /* ---------------- its arms, round it ---------------- */
  /* what an elbow keeps clear of: balls along its back, its head, its under jaw, and the arms laid before this one */
  const balls = []; let nb = 0; const ball = (x, y, z, r) => { const b = balls[nb] || (balls[nb] = [0, 0, 0, 0]); nb++; b[0] = x; b[1] = y; b[2] = z; b[3] = r; };
  const THICK = [0, 0.35, 0.5, 0.7, 0.95, 1.3, 1.75, 2.15, 2.5, 2.75, 2.8, 2.6, 2.1, 1.6, 1.25, 1.1];
  function body(e, b) {
    nb = 0; for (let i = 4; i <= SPN; i++) { const q = b.back[i]; ball(q.x, q.y, q.z, THICK[i]); if (i < SPN) { const n = b.back[i + 1]; ball((q.x + n.x) / 2, (q.y + n.y) / 2, (q.z + n.z) / 2, (THICK[i] + THICK[i + 1]) / 2); } }
    for (let k = -1.5; k < 7.4; k += 0.85) ball(e.sk.x + e.skd.x * k, e.sk.y + e.skd.y * k, e.sk.z + e.skd.z * k, lerp(1.6, 0.7, sat((k - 0.5) / 6.5))); const J = b.bones[B.jaw].matrix.elements; for (let k = 0.5; k < 6.8; k += 0.9) ball(J[12] + J[8] * k - J[4] * 0.25, J[13] + J[9] * k - J[5] * 0.25, J[14] + J[10] * k - J[6] * 0.25, lerp(1.4, 0.6, k / 6.8));
  }
  /* how deep an arm bent that way goes into what is there. What lies against its own shoulder is not asked */
  function deep(S, E, H, G_) { let n = 0; const la = S.distanceTo(E), lb = E.distanceTo(H), L = la + lb; for (let i = 2; i <= 12; i++) { const s = i / 12 * L, x = s < la ? _c.lerpVectors(S, E, s / la) : _c.lerpVectors(E, H, (s - la) / lb), r = lerp(G_.r0, G_.r1, s / L); for (let k = 0; k < nb; k++) { const b = balls[k], dx = x.x - b[0], dy = x.y - b[1], dz = x.z - b[2], R = r + b[3] + 0.12, q = dx * dx + dy * dy + dz * dz; if (q < R * R) n += (R - Math.sqrt(q)) * (i < 4 ? 0.25 : 1); } } return n; }
  const _u = new V3(), _v = new V3(), _w = new V3(), _E = new V3();
  function elbow(S, H, pole, th, G_, o) { _u.subVectors(H, S); const d = _u.length() || 1e-3, k = Math.max(1, d / ((G_.a + G_.b) * 0.995)), A = G_.a * k, C = G_.b * k; _u.multiplyScalar(1 / d); _v.copy(pole).addScaledVector(_u, -pole.dot(_u)); if (_v.lengthSq() < 1e-6) _v.set(0, 1, 0); _v.normalize(); _w.crossVectors(_u, _v); const x = clamp((d * d + A * A - C * C) / (2 * d), -A, A), h = Math.sqrt(Math.max(0, A * A - x * x)); _v.multiplyScalar(Math.cos(th)).addScaledVector(_w, Math.sin(th)); return o.copy(S).addScaledVector(_u, x).addScaledVector(_v, h); }
  const TRY = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8];
  /* the pole an arm is laid with: the one asked for, turned as little as will clear what is there, and turned there at a joint's pace */
  function clear(e, i, S, H, pole, dt) {
    const T = e.turn = e.turn || [0, 0, 0, 0], G_ = i < 2 ? ARM : GREAT; let best = 1e9, w = 0; for (const c of [T[i], ...TRY]) { const E = elbow(S, H, pole, c, G_, _E); let n = deep(S, E, H, G_) + 0.12 * Math.abs(c) + 0.10 * Math.abs(c - T[i]); if (E.y < floorAt(E.x, E.z) + G_.r0) n += 2 + (floorAt(E.x, E.z) + G_.r0 - E.y) * 2; if (n < best) { best = n; w = c; } }
    T[i] = dt > 0 ? T[i] + clamp((w - T[i]) * Math.min(1, 14 * dt), -7 * dt, 7 * dt) : w; elbow(S, H, pole, T[i], G_, _E); const p = _E.clone().sub(S); return p;
  }
  /* where an arm grows from: on its body wherever that has gone, and never in the air beside it */
  function root(b, S) { let n = 1e9, at = 0; for (let i = 8; i <= SPN; i++) { const d = S.distanceTo(b.back[i]) - THICK[i] * 0.62; if (d < n) { n = d; at = i; } } if (n > 0) S.lerp(b.back[at], n / Math.max(S.distanceTo(b.back[at]), 1e-3)); return S; }
  /* and once laid it is in the way of the next */
  function laid(b, i) { const L = b.line[i], g = i < 2 ? ARM : GREAT; for (let k = 1; k <= ARMN; k++) { const r = lerp(g.r0, g.r1, k / ARMN); ball(L[k].x, L[k].y, L[k].z, r); ball((L[k].x + L[k - 1].x) / 2, (L[k].y + L[k - 1].y) / 2, (L[k].z + L[k - 1].z) / 2, r); } ball(b.hand[i].x, b.hand[i].y, b.hand[i].z, i < 2 ? 0.7 : 1.2); }
  /* an arm as it is drawn, bent off whatever it would still go through: its shoulder and its hand stay, and what is between bows. The bow is eased from frame to frame */
  const push = Array.from({ length: ARMN + 1 }, () => new V3());
  function bow(e, i, dt) {
    const g = i < 2 ? ARM : GREAT, W = e.bowed = e.bowed || Array.from({ length: 4 }, () => Array.from({ length: ARMN + 1 }, () => new V3())), q = W[i]; return (L) => {
      for (const v of push) v.set(0, 0, 0); for (let n = 0; n < 10; n++) {
        for (let k = 3; k < ARMN; k++) { const r = lerp(g.r0, g.r1, k / ARMN) + 0.1; for (let j = 0; j < nb; j++) { const b = balls[j], x = L[k].x + push[k].x - b[0], y = L[k].y + push[k].y - b[1], z = L[k].z + push[k].z - b[2], l = Math.hypot(x, y, z) || 1e-3, w = r + b[3] - l; if (w > 0) { const m = w / l * (k === 3 ? 0.4 : 0.9); push[k].x += x * m; push[k].y += y * m; push[k].z += z * m; } } }
        if (n < 9) for (let k = 1; k < ARMN; k++) push[k].multiplyScalar(0.5).addScaledVector(push[k - 1], 0.25).addScaledVector(push[k + 1], 0.25); }
      for (let k = 1; k < ARMN; k++) { q[k].lerp(push[k], dt > 0 ? 1 - Math.exp(-40 * dt) : 1); L[k].add(q[k]); const y = floorAt(L[k].x, L[k].z) + 0.3; if (L[k].y < y) L[k].y = y; }
    };
  }
  /* and its head gives way to its great arms, where it is not biting */
  function yields(e, dt, b) {
    const v = e.give = e.give || new V3(), m = e.mv, w = e.want, go = (m && m.k === 'snap' && m.t > JAWS.snap.at - 0.1) || (e.bt && e.bt.t > JAWS.bite.tell); v.multiplyScalar(Math.exp(-(go ? 6 : 1.6) * dt)); if (!go) for (let n = 0; n < 9; n++) {
      const c = Math.cos(v.y), s = Math.sin(v.y), dx = w.dir.x * c - w.dir.z * s, dz = w.dir.x * s + w.dir.z * c; let far = 0.04, fx = 0, fz = 0, at = 0; for (let i = 2; i < 4; i++) for (let k = 4; k <= ARMN + 1; k++) { const q = k > ARMN ? e.feet[i - 2].p : b.line[i][k], r = k > ARMN ? 1.6 : lerp(GREAT.r0, GREAT.r1, k / ARMN); for (let h = -0.5; h < 7.4; h += 0.8) { const x = w.sk.x + v.x + dx * h - q.x, y = k > ARMN && m && m.k === 'pound' && m.side === i - 2 ? 0 /* that hand is coming down: out from under it, and not only from beside it */ : w.sk.y + w.dir.y * h - 0.3 - q.y, z = w.sk.z + v.z + dz * h - q.z, l = Math.hypot(x, y, z), p = r + lerp(1.65, 0.85, sat(h / 7)) + 0.15 + 0.5 * w.gape - l; if (p > far) { const o = Math.hypot(x, z) || 1e-3; far = p; fx = x / o; fz = z / o; at = h; } } }
      if (far <= 0.04) break; v.x += fx * far * 0.6; v.z += fz * far * 0.6; v.y = clamp(v.y + (dx * fz - dz * fx) * far * 0.9 * at / (at * at + 8), -1.1, 1.1); const l = Math.hypot(v.x, v.z); if (l > 4) { v.x *= 4 / l; v.z *= 4 / l; } }
    w.sk.x += v.x; w.sk.z += v.z; const c = Math.cos(v.y), s = Math.sin(v.y), x = w.dir.x; w.dir.x = x * c - w.dir.z * s; w.dir.z = x * s + w.dir.z * c; if (Math.hypot(v.x, v.z) > 0.2 || Math.abs(v.y) > 0.05) w.rate = Math.max(w.rate, 12);
  }
  /* a hand of the small pair kept out of its own head, its neck and the great arms: `q` is moved */
  function away(q, r) { for (let n = 0; n < 2; n++) for (let k = 0; k < nb; k++) { const b = balls[k], dx = q.x - b[0], dy = q.y - b[1], dz = q.z - b[2], l = Math.hypot(dx, dy, dz) || 1e-3, w = r + b[3] - l; if (w > 0) { q.x += dx / l * w; q.y += dy / l * w * 0.5; q.z += dz / l * w; } } const y = floorAt(q.x, q.z) + r * 0.8; if (q.y < y) q.y = y; return q; }
  return { poise, flinch, over, bite, snap, after, inMouth, clear, bow, laid, root, body, away, aside };
}
