/* global THREE */
// The thing in the wreck, over on its side (Session 4000; Michael, 28 Dec 2026: "There needs to be visible thrashing of the crab's
// soft body inside of the ship when it's down. You can't see what is attacking you or how it is attacking. You just take damage").
//
// THE SOFT OF IT lies in the open of the hold, behind the great hatch, and is never still: it coils, arches and beats there, and
// two small hooked legs hold to the hatch's edge and let go and feel about. `lie` lays the one and the other, every frame.
// WHAT STRIKES is one of three things, one at a time (`DOWN`), each drawn doing it: the soft of it coils sideways, its back plates lift and rattle,
// its fan opens, and it lashes across the hold or out through the hatch; the hooked legs are lifted and rake, one after the other; or a leg on the upper side, where the
// thing's mouth and belly are, rears over you and is kicked down. `lash` says when. A blow lands only on whoever the drawn part
// passes through as it comes (`contact`), so what is out of its reach is safe: past the foot of the gangway from the first,
// beyond a leg's length of the hatch's fore edge from the second, behind its back from the third.
//
// Its places are said in the ship's own frame as it lies: [l, out toward the hatches; v, up from the lowest plank; z, along her].
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { heightAt } from './land.js';
import { HULL, J, HIND, SOFT, SORES, TAIL, LEGS, secX, lay, elbow } from './coast-wreck-body.js';
import { clamp, damp, lerp, rng, sat, smooth } from '../core/util.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, UP = new V3(0, 1, 0), AXIS = HULL.axis, N = SOFT - 1;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new M4();
const _p0 = new V3(), _p1 = new V3();
const no = { unblockable: true, parry: false, big: true, heavy: true };
const SLAP = { ...no, name: 'wk_slap', dmg: 1.2, post: 1, stop: 0.08 }, RAKE = { ...no, name: 'wk_hook', dmg: 0.8, post: 1, stop: 0.06 }, KICK = { ...no, name: 'wk_kick', dmg: 1.3, post: 1, stop: 0.1 };
const LIGHT = { fling: 5, up: 3.6, lie: 0.4, rise: 0.8 }, SMALL = { fling: 3.6, up: 2.8, lie: 0.2, rise: 0.7 };
/* `at`: when it lands; `lock`: how long before that it stops following you; `end`: all of it. The sign is everything before `at` less a fifth of a second */
export const DOWN = { slap: { at: 1.05, lock: 0.36, end: 2.0 }, rake: { at: 0.95, lock: 0.34, end: 1.9 }, kick: { at: 1.05, lock: 0.38, end: 2.1 } };
const FAST = 0.2;

const hold = (f) => f.anim.body.at[J.hull];
/* from the ship's frame as it lies to the world, and back */
const out = (f, l, v, z, o) => o.set(f.wk.side * (HULL.half - v), AXIS + l, z).applyMatrix4(hold(f));
const into = (f, p, o) => { o.copy(p).applyMatrix4(_m.copy(hold(f)).invert()); return o.set(o.y - AXIS, HULL.half - o.x * f.wk.side, o.z); };
const ground = (l, z) => HULL.half - secX(clamp(AXIS + l, 0.4, 6.2), clamp(z, 0, 23));

// ---- how it lies
const init = (an) => { an.lz = Array.from({ length: SOFT }, () => new V3()); an.softWas = Array.from({ length: SOFT }, () => new V3()); an.hind = [0, 1].map((i) => ({ i, hip: new V3(), knee: new V3(), tip: new V3(), kneeWas: new V3(), tipWas: new V3(), at: new V3(2, 3, 3), to: new V3(), t: i * 0.8, from: null })); an.beatT = 0; an.fury = 0; an.sores = 0; an.hits = []; an.cw = 0; };
/* drawn back to strike it lies as a hermit crab's does out of its shell: coiled sideways, in an S across the hold, the end of it lifted a little behind and the fan open there. How each part of it is turned, toward the hatches and up */
const COIL = [[0.45, -0.42], [0.3, -0.2], [0.1, 0], [-0.15, 0], [-0.85, 0.05], [-1.5, 0.3], [-0.9, 0.5], [0.05, 0.42]];
/* the way it goes when it slaps: from its root, by a bend, to where it is aimed and a little past; as long as it must be, within what it can stretch */
const P0 = new V3(), P1 = new V3(), P2 = new V3(), LINE = Array.from({ length: 25 }, () => new V3());
function path(aim) {
  P0.set(0.1, 2.5, -0.3); P2.copy(aim); if (aim.x > 2.9) P1.set(2.0, Math.max(3.3, aim.y + 0.8), clamp(aim.z, 5.6, 8.0)); else P1.set((aim.x + 0.1) / 2, aim.y + 2.2, aim.z * 0.55);
  let L = 0; for (let n = 0; n < 2; n++) { L = 0; for (let i = 0; i <= 24; i++) { const u = i / 24, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; LINE[i].set(P0.x * a + P1.x * b + P2.x * c, P0.y * a + P1.y * b + P2.y * c, P0.z * a + P1.z * b + P2.z * c); if (i) L += LINE[i].distanceTo(LINE[i - 1]); } if (n || L > N * TAIL.step * 0.74) break; _a.subVectors(P2, P1); _a.y = Math.min(_a.y, 0) * 0.3; _a.normalize(); P2.addScaledVector(_a, Math.min(1.6, N * TAIL.step * 0.74 - L)); }
  return Math.min(L, N * TAIL.step * 1.17);
}
const along = (d, o) => { for (let i = 1; i <= 24; i++) { const s = LINE[i].distanceTo(LINE[i - 1]); if (d <= s || i === 24) return o.lerpVectors(LINE[i - 1], LINE[i], Math.min(1, d / (s || 1))); d -= s; } return o; };

export function lie(an, dt, A, tip, dead) {
  if (!an.lz) init(an); const f = an.f, e = f.wk, s = e.side || 1, M = A[J.hull], U = an.body.u; an.sag = damp(an.sag, tip > 0.6 ? 1 : 0, tip > 0.6 ? 3 : 7, dt); const g = an.sag, st = e.mv && e.mv.k === 'tip' && !dead ? e.mv.st : null;
  if (!e.awake && !dead && an.sores) { an.sores = 0; for (const q of U.sore.value) q.w = 0; }
  an.fury = Math.max(0, an.fury - dt * 0.9); const live = dead ? Math.max(0, 1 - f.deadT / 1.6) : 1, heave = Math.pow(Math.max(0, Math.sin(an.t * 0.83)), 6) + (e.mv && e.mv.heave ? 1 : 0); an.beatT += dt * (1.35 + 1.5 * an.fury + 1.1 * heave) * live; const w = an.beatT;
  const slap = st && st.k === 'slap' ? st : null, D = DOWN.slap, rear = slap ? smooth(0, 0.6, slap.t) * (1 - smooth(D.end - 0.7, D.end, slap.t)) : st && st.k === 'rake' ? 0.22 * smooth(0, 0.5, st.t) * (1 - smooth(1.1, 1.7, st.t)) : 0; an.cw = damp(an.cw, rear, 14, dt);
  an.flush = damp(an.flush, slap && slap.t < D.at ? smooth(0.05, 0.5, slap.t) : Math.max(0.12 * live, Math.min(1, an.fury * 1.3)), 9, dt); U.spread.value = damp(U.spread.value, slap && slap.t < D.at + 0.3 ? smooth(0, 0.45, slap.t) : 0.12 * heave * live + 0.5 * an.fury, 12, dt);   /* the plates of its back, and its fan */
  let L = 0; if (slap && slap.t > D.at - FAST - 0.05) L = path(slap.aim);
  /* never still: a wave goes down it, side to side and up and down, and all of it curls slowly one way and then the other */
  const curl = Math.sin(w * 0.47 + 0.6), r3 = 0.75 + 0.35 * heave + 0.35 * an.fury; let l = 0.1, v = 2.5, z = -0.3, rl = l, rv = v, rz = z;
  for (let i = 0; i < SOFT; i++) {
    const u = i / N, p = an.lz[i], sq = 1 - 0.13 * heave * (0.5 + 0.5 * Math.sin(w * 3.2)); _a.set(l, v, z); _b.set(rl, rv, rz);
    if (i < N) { const a = live * r3 * (0.62 * Math.sin(w * 1.75 - i * 0.72) * (0.35 + u) + curl * 0.26 * i * 0.55) + (dead ? 0.12 : 0.1), b = -0.5 * (1 - u) + live * r3 * (0.3 * Math.sin(w * 2.3 - i * 0.95 + 1) + 0.12 * heave) * (0.25 + u) + 0.22 * u * u - (dead ? 0.35 : 0), k = TAIL.step * 0.93 * sq; l += Math.sin(a) * Math.cos(b) * k; v += Math.sin(b) * k; z += Math.cos(a) * Math.cos(b) * k;
      { const c = COIL[i], q = TAIL.step * 0.93, a = c[0] + 0.05 * Math.sin(an.t * 19 + i), k = Math.cos(c[1]) * q; rl = Math.max(-2.5 + TAIL.r[i + 1] * 0.6, rl + Math.sin(a) * k); rz += Math.cos(a) * k; rv = Math.max(rv + Math.sin(c[1]) * q, Math.max(ground(rl, rz), ground(rl - 0.8, rz)) + TAIL.r[i + 1] * 0.8); }
      const r = TAIL.r[i + 1], lo = Math.max(ground(l, z) + r * 0.86, ground(l - r * 0.7, z) + r * 0.6), hi = 6.6; l = clamp(l, -2.6 + r * 0.7, 3.1 - r * 0.45); z = Math.min(z, 10.2); if (v < lo) v = lo; if (v > hi) v = hi; }
    _a.lerp(_b, an.cw); if (L) { const c = smooth(D.at - FAST - 0.03 + 0.012 * i, D.at - 0.05 + 0.006 * i, slap.t) * (1 - smooth(D.at + 0.3 + 0.02 * (N - i), D.end, slap.t)); along(L * u, _c); _c.y = Math.max(_c.y, (_c.x < 3 ? ground(_c.x, _c.z) : 1.5) + TAIL.r[i] * 0.8); _a.lerp(_c, c); }
    p.copy(_a);
  }
  /* struck, it starts away from the blow, there most, and shudders */
  for (const h of an.hits) { h.t += dt; const k = Math.exp(-h.t * 5) * Math.cos(h.t * 24) * 0.55 * Math.min(1, h.t * 30); for (let i = 1; i < SOFT; i++) an.lz[i].addScaledVector(h.d, k * (h.big ? 1.5 : 1) * Math.exp(-((i - h.i) ** 2) / 3)); } if (an.hits.length && an.hits[0].t > 1.2) an.hits.shift();
  /* and in the world; while it stands it holds all this drawn up short behind its shell (Session 3796) */
  for (let i = 0; i < SOFT; i++) { const u = i / N, o = an.soft[i], p = an.lz[i]; an.softWas[i].copy(o); _b.set(0.14 * Math.sin(u * 3.2), AXIS + 1.0 + 0.5 * u, 0.1 + an.inn * 2.2 + i * 0.32); o.set(s * (HULL.half - p.y), AXIS + p.x, p.z); o.lerpVectors(_b, _c.copy(o), g).applyMatrix4(M); }
  _d.setFromMatrixColumn(M, 1).lerp(UP, g); for (let i = 0; i < SOFT; i++) {
    const a = an.soft[Math.max(0, i - 1)], b = an.soft[Math.min(N, i + 1)]; _z.subVectors(b, a).normalize(); if (!i) _x.crossVectors(_d, _z); else _x.addScaledVector(_z, -_x.dot(_z)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x);
    let q = 1 + live * 0.035 * Math.sin(w * 4.2 - i * 0.9) ; for (const h of an.hits) q -= 0.16 * Math.exp(-h.t * 4 - ((i - h.i) ** 2) / 1.5); q *= 1 - 0.55 * (1 - g); A[J.soft(i)].makeBasis(_x, _y, _z).scale(_q.set(q, q, 1)).setPosition(an.soft[i]);
  }
  { const h = an.hits[an.hits.length - 1], D = U.dent.value; if (h && !dead) { D.set(h.p.x, h.p.y, h.p.z + h.i * TAIL.step, h.t < 0.05 ? h.t / 0.05 : Math.exp(-(h.t - 0.05) * 7) * Math.cos((h.t - 0.05) * 21)); D.w *= h.big ? 0.62 : 0.4; } else D.w = 0; }   /* it gives under the blow, and comes back past where it was */
  hinds(an, dt, A, g, live, st); if (!G.noDraw && an.hits.length) spill(an, dt);
}

/* the hooked legs: each has hold of the hatch's edge, one high and one low, and now and then lets go, feels about and takes hold again */
const SPREAD = [new V3(2.9, 6.3, 5.2), new V3(3.7, 3.5, 6.4)];   /* thrown wide as the body is drawn back */
const GRIP = [new V3(3.1, 5.6, 4.35), new V3(3.0, 2.5, 4.4)], FEEL = [new V3(3.4, 6.0, 5.6), new V3(3.3, 3.2, 5.9)], RISE = [new V3(-0.7, 3.7, -0.9), new V3(-2.1, 2.6, 0.5)];
function hinds(an, dt, A, g, live, st) {
  const f = an.f, e = f.wk, M = A[J.hull], s = e.side || 1, rk = st && st.k === 'rake' ? st : null, D = DOWN.rake; for (const h of an.hind) {
    const i = h.i, bone = (k) => A[J.hind(i, k)]; h.kneeWas.copy(h.knee); h.tipWas.copy(h.tip); h.t += dt * live * (1 + an.fury);
    if (g < 0.3) { for (let k = 0; k < 2; k++) bone(k).makeScale(0.01, 0.01, 0.01).setPosition(an.soft[2]); h.tip.copy(an.soft[2]); h.knee.copy(h.tip); h.at.set(1, 3, 2.5); continue; }
    const c = h.t % 2.6, off = smooth(0, 0.3, c) * (1 - smooth(0.9, 1.15, c)); h.to.lerpVectors(GRIP[i], FEEL[i], off); if (off > 0) { h.to.y += 0.5 * Math.sin(an.t * 7 + i) * off; h.to.x -= 0.5 * Math.cos(an.t * 5.3) * off; } if (live < 1) h.to.lerp(_a.set(1.4, 0.8 + i * 0.3, 3.8 + i), 1 - live);
    let fast = 9; if (st && st.k === 'slap' && !rk) { const o = smooth(0, 0.5, st.t) * (1 - smooth(1.1, 1.7, st.t)); h.to.lerp(_a.copy(SPREAD[i]), o); h.to.y += 0.07 * Math.sin(an.t * 31 + i * 2) * o; } if (rk) { const t0 = D.at - FAST + i * 0.24, up = smooth(0, 0.45, rk.t) * (1 - smooth(D.end - 0.5, D.end, rk.t)); _a.copy(rk.aim).add(RISE[i]); if (rk.t < t0) { h.to.lerp(_a, up); h.to.y += 0.1 * Math.sin(an.t * 34 + i) * up; h.from = null; } else { if (!h.from) { h.from = h.at.clone(); say('wk_raking', h.tip, 0.9); } const v = sat((rk.t - t0) / FAST); _b.copy(rk.aim).addScaledVector(_c.subVectors(rk.aim, h.from), 0.55); _b.y = Math.max(_b.y, 0.35); if (v < 1) { h.at.lerpVectors(h.from, _b, v * (0.35 + 0.65 * v)); fast = 0; } else h.to.lerp(_b, up); } }
    if (fast) { h.at.x = damp(h.at.x, h.to.x, fast, dt); h.at.y = damp(h.at.y, h.to.y, fast, dt); h.at.z = damp(h.at.z, h.to.z, fast, dt); }
    /* its hip goes with the soft of it, on the side that looks out */
    _a.copy(an.lz[2]).lerp(an.lz[3], 0.5); _a.x += TAIL.r[2] * 0.55; _a.y += i ? -0.2 : TAIL.r[2] * 0.62; h.hip.set(s * (HULL.half - _a.y), AXIS + _a.x, _a.z).applyMatrix4(M); _b.set(s * (HULL.half - h.at.y), AXIS + h.at.x, h.at.z).applyMatrix4(M);
    _d.setFromMatrixColumn(M, 1).multiplyScalar(0.5).addScaledVector(UP, i ? 0.35 : 1); elbow(h.hip, _b, HIND[0], HIND[1], _d, h.knee); h.tip.copy(_b); const k = smooth(0.3, 1, g); lay(bone(0), h.hip, h.knee, _d, k); lay(bone(1), h.knee, _b, _d, k);
  }
}
/* and what comes out of it where it was struck, for a second after */
function spill(an, dt) {
  const F = G.fx && G.fx.soft; if (!F) return; for (const h of an.hits) if (h.t < 1.1) { _a.copy(h.p).applyMatrix4(an.body.at[J.soft(h.i)]); for (let n = Math.floor(dt * 70 * (1.1 - h.t) + Math.random()); n > 0; n--) F.emit(_a.x + (Math.random() - 0.5) * 0.25, _a.y, _a.z + (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 1.2 - h.k.x * 0.8, 0.5 * Math.random(), (Math.random() - 0.5) * 1.2 - h.k.z * 0.8, 0.8, 0.07 + Math.random() * 0.1, 0.17, 0.008, 0.012, 0.95, 9, 0.3, 0.4); }
}
/* struck in the soft of it: `p`, where; it is marked there, it starts, its folds darken and it spills */
export function struck(f, p, from, big) {
  const an = f.anim; G.fx?.burst(p, [0.24, 0.012, 0.018], 14, 3.4, 0.1); if (!an.lz) return; let k = -1, b = 1e9; for (let i = 0; i < SOFT; i++) { const d = p.distanceTo(an.soft[i]) - TAIL.r[i]; if (d < b) { b = d; k = i; } } an.fury = Math.min(1, an.fury + 0.7); if (b > 0.8) return;   /* its belly, and not this */
  const m = an.body.at[J.soft(k)], q = _a.copy(p).applyMatrix4(_m.copy(m).invert()), r = Math.hypot(q.x, q.y) || 1; if (r > TAIL.r[k]) { q.x *= TAIL.r[k] / r; q.y *= TAIL.r[k] / r; } q.z = clamp(q.z, -0.6, 0.6); const w = an.body.u.sore.value[an.sores++ % SORES]; w.set(q.x, q.y, q.z + k * TAIL.step, 1);
  const d = into(f, p, new V3()).sub(an.lz[k]).multiplyScalar(-1).normalize(), kx = from && from.pos ? _b.subVectors(p, from.pos).setY(0).normalize().clone() : new V3(); d.y = Math.max(d.y, -0.2); an.hits.push({ i: k, d, p: q.clone(), k: kx, t: 0, big }); if (an.hits.length > 5) an.hits.shift();
}

// ---- what of it a blade meets besides the round of it
/* the spread blades of its fan and its two hooked legs, as they are drawn on this frame: is a point in one (Session 4067: a blade seen to go into them did nothing) */
const FAN = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
export function fringe(an, p, pad) {
  if (!an.lz || an.sag < 0.6) return false; for (const h of an.hind) { if (segP(p, h.hip, h.knee) < 0.24 + pad) return true; _b.set(0, 0.36, -HIND[1] * 0.5).applyMatrix4(an.body.at[J.hind(h.i, 1)]); /* the shin is bowed */ if (segP(p, h.knee, _b) < 0.22 + pad || segP(p, _b, h.tip) < 0.2 + pad) return true; }
  if (p.distanceTo(an.soft[N]) > 3.2) return false; const s = an.body.u.spread.value; _c.copy(p).applyMatrix4(_m.copy(an.body.at[J.soft(N)]).invert()); for (const w of FAN) { const a = w * (0.55 + 0.75 * s), l = 2.2 - 0.55 * w * w; _a.set(0, 0.05, -0.2); _b.set(Math.sin(a) * l, 0.4 + 0.45 * s * l, Math.cos(a) * l - 0.2); if (segP(_c, _a, _b) < 0.15 + pad) return true; } return false;
}
const segP = (p, a, b) => { _x.subVectors(b, a); _y.subVectors(p, a); const u = clamp(_x.dot(_y) / (_x.lengthSq() || 1), 0, 1); return _y.addScaledVector(_x, -u).length(); };
/* the place on its skin nearest one who stands at `c` (their chest), for each length of it: calls `fn(place, how far)` */
export function skins(an, c, fn) { for (let i = 0; i < N; i++) { const a = an.soft[i], b = an.soft[i + 1]; _x.subVectors(b, a); _y.subVectors(c, a); const u = clamp(_x.dot(_y) / (_x.lengthSq() || 1), 0, 1), r = lerp(TAIL.r[i], TAIL.r[i + 1], u) * 0.95; _a.copy(a).addScaledVector(_x, u); _z.subVectors(c, _a); const d = _z.length() || 1; fn(_b.copy(_a).addScaledVector(_z, Math.min(1, r / d)), d - r); } }

// ---- when it strikes, and whom
/* could each of the three get to one who stands there: `q` is where they are in the ship's frame */
const through = (z) => z > 4.5 && z < 9.1;
const CAN = {
  slap: (f, q) => q.y > -1.5 && q.y < 5 && (q.x < 2.9 ? q.x > -2.9 && q.z > 1 && q.z < 10.2 : through(q.z) && q.x < 5.7),
  rake: (f, q) => q.y > -1 && q.y < 5.5 && q.x > -2.9 && (q.x < 2.9 ? q.z > 0.5 : through(q.z) && q.x < 4.4) && Math.hypot(q.x - f.anim.lz[2].x - 0.9, q.y - f.anim.lz[2].y, q.z - f.anim.lz[2].z - 0.5) < HIND[0] + HIND[1] - 0.15,
  kick: (f, q, o) => leg(f, q, o.pos.x, o.pos.z) >= 0 && o.pos.y < f.pos.y + 3,
};
/* the leg it would kick with: one of the upper side that comes down there. Not behind its back, and not on its own ship */
function leg(f, q, x, z) { const an = f.anim, e = f.wk; if (q.x > (q.z < -3.4 ? 3 : 1) || (q.z > -0.4 && q.x > -4.2)) return -1; let b = 8.7, k = -1; for (let i = 0; i < LEGS; i++) { if (e.gone[i] || an.feet[i].out < 0.5) continue; _a.setFromMatrixPosition(an.body.at[J.leg(i, 1)]); const r = Math.hypot(_a.x - x, _a.z - z); if (r < b) { b = r; k = i; } } return k; }

export function stopLash(f, m) { if (m && m.st) { if (m.st.k === 'kick') m.st.H.shadow(f, null); m.st = null; } }
export function lash(f, m, t, dt, end, H) {
  const e = f.wk, an = f.anim, Q = m.lash || (m.lash = { first: 2.7, gap: [2.9, 3.6] }); if (!an.lz) return; m.thr ??= t + Q.first; if (m.thr > 1e6 && end > 1e5) m.thr = t + 2;   /* `thr`: when the next lands */
  if (!m.st && t >= m.thr - 1.05) {
    if (end - m.thr < 1.7 && end < 1e5) { m.thr = 1e7; return; }
    const R = rng('lash:' + f.id + ':' + f.swingN + ':' + S.w.day), L = []; let tg = null, b = 1e9; for (const o of H.foes(f)) { const r = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z); if (r < b) { b = r; tg = o; } }
    if (tg) { into(f, _q.set(tg.pos.x, tg.pos.y + 0.9, tg.pos.z), _q); const q = _q.clone(); for (const k in CAN) if (CAN[k](f, q, tg)) L.push(k); }
    if (L.length > 1 && L.includes(m.lastK)) L.splice(L.indexOf(m.lastK), 1);
    /* nobody within reach of any: it beats about all the same */
    const all = ['slap', 'rake']; if (e.gone.some((g) => !g)) all.push('kick'); const k = L.length ? L[Math.floor(R() * L.length)] : all[Math.floor(R() * all.length)], st = { k, t: 0, tg: L.length ? tg : null, aim: new V3(), n: ++f.swingN, hits: new Set(), at: DOWN[k].at, end: DOWN[k].end, H };
    if (k === 'slap') st.aim.set(4.4, 2.8, 6.4 + R() * 1.4); else if (k === 'rake') st.aim.set(2.6, 2.4, 5.4); else { out(f, -5.6, 0, -4.4 + R() * 2, _a); st.x = _a.x; st.z = _a.z; st.i = tg && L.length ? leg(f, _q, tg.pos.x, tg.pos.z) : -1; if (st.i < 0) st.i = e.gone.indexOf(false); } m.st = st; m.lastK = k;
    say(k === 'slap' ? 'wk_bunch' : k === 'rake' ? 'wk_hooks' : 'wk_rear', k === 'slap' ? an.soft[5] : k === 'rake' ? an.hind[0].tip : an.knee[st.i], 1); m.thr = t + 1.05 + R.range(Q.gap[0], Q.gap[1]);
  }
  const st = m.st; if (!st) return; const D = DOWN[st.k], t0 = st.t; st.t += dt; const at = (x) => t0 < x && st.t >= x;
  /* it follows whom it is after until it is let go; one who has gone out of its reach it no longer follows */
  if (st.tg && st.t < D.at - D.lock) { const o = st.tg; into(f, _q.set(o.pos.x, o.pos.y + 0.9, o.pos.z), _q); if (st.k === 'kick') { if (Math.hypot(o.pos.x - an.hip.x, o.pos.z - an.hip.z) < 10) { st.x = o.pos.x; st.z = o.pos.z; } } else if (CAN[st.k](f, _q, o) || st.t < 0.05) st.aim.copy(_q); }
  if (st.k === 'kick') { if (st.t < D.at) H.shadow(f, st.x, st.z, lerp(2.2, 0.9, st.t / D.at), 0.5 * smooth(0.1, 0.7, st.t)); if (at(D.at)) { H.shadow(f, null); G.cam?.shake(0.25); H.spray(st.x, st.z, 14, 1.2); } if (at(D.at - FAST)) say('wk_kick', _a.set(st.x, heightAt(st.x, st.z) + 1, st.z), 1); }
  if (st.k === 'slap' && at(D.at - 0.06)) { say('wk_slap', an.soft[6], 1); G.cam?.shake(0.25); }
  if (contact(f, st)) { /* it has landed on somebody */ }
  if (st.t >= D.end) m.st = null;
}
/* the drawn part passing through a body: from where it was a step ago to where it is, in four, so that a slow frame loses nothing */
const segD = (p, a, b) => { _x.subVectors(b, a); _y.subVectors(p, a); const u = clamp(_x.dot(_y) / (_x.lengthSq() || 1), 0, 1); return _y.addScaledVector(_x, -u).length(); };
const near = (o, a, b) => { let d = 1e9; for (let n = 0; n < 5; n++) { _d.set(o.pos.x, o.pos.y + 0.3 + n / 4 * Math.max(0.2, o.height - 0.6), o.pos.z); d = Math.min(d, segD(_d, a, b)); } return d - 0.3; };
/* how far a body is from the part of it that is striking, its thickness and theirs taken off: under nothing is touching. `was`: 1, as it is now; 0, as it was a step ago */
export function off(f, st, o, was = 1, part = -1) {
  const an = f.anim; let d = 1e9; if (st.k === 'slap') { /* its fan, and then the rest */ for (const k of [0, 1]) { const A = k ? an.soft : an.softWas; (k ? _p1 : _p0).copy(A[N]).addScaledVector(_z.subVectors(A[N], A[N - 1]).normalize(), TAIL.fan); } _a.lerpVectors(an.softWas[N], an.soft[N], was); _b.lerpVectors(_p0, _p1, was); d = near(o, _a, _b) - 0.35; for (let i = 2; i < N; i++) { _a.lerpVectors(an.softWas[i], an.soft[i], was); _b.lerpVectors(an.softWas[i + 1], an.soft[i + 1], was); d = Math.min(d, near(o, _a, _b) - (TAIL.r[i] + TAIL.r[i + 1]) / 2 * 0.97); } }
  else if (st.k === 'rake') { for (const h of an.hind) if (part < 0 || part === h.i) { _a.lerpVectors(h.kneeWas, h.knee, was); _b.lerpVectors(h.tipWas, h.tip, was); d = Math.min(d, near(o, _a, _b) - 0.18); } }
  else { _a.lerpVectors(an.kneeWas[st.i], an.knee[st.i], was); _b.lerpVectors(an.ankleWas[st.i], an.ankle[st.i], was); d = near(o, _a, _b) - 0.32; } return d;
}
export function contact(f, st) {
  const D = DOWN[st.k], an = f.anim, e = f.wk, t = st.t; let any = false;
  for (let p = 0; p < (st.k === 'rake' ? 2 : 1); p++) {
    const a = D.at + p * 0.24; if (t < a - FAST + 0.01 || t > a + 0.07) continue; for (const o of st.H.foes(f)) { const key = p ? o.id + ':2' : o; if (st.hits.has(key)) continue; let hit = false; for (let n = 1; n <= 4 && !hit; n++) hit = off(f, st, o, n / 4, p) <= 0; if (!hit) continue; st.hits.add(key); any = true;
      /* thrown the way it was going; and one who is in the hold, out toward the hatch */
      into(f, o.pos, _q); const in_ = _q.x > -3 && _q.x < 3 && _q.z > 0 && _q.z < HULL.len, c = Math.cos(e.hy) * e.side, n = -Math.sin(e.hy) * e.side; let kx, kz; if (in_) { kx = c; kz = n; } else if (st.k === 'slap') { kx = an.soft[N].x - an.soft[4].x; kz = an.soft[N].z - an.soft[4].z; } else { kx = o.pos.x - f.pos.x; kz = o.pos.z - f.pos.z; }
      st.H.land(f, o, st.k === 'slap' ? SLAP : st.k === 'rake' ? RAKE : KICK, st.k === 'rake' ? SMALL : LIGHT, st.n, f.pos.x, f.pos.z, kx, kz); } }
  return any;
}
