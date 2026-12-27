// The Sky Leviathan brought down (Session 3793; Michael, 27 Dec 2026: "while it's grounded, it should try to whip it's head back
// at you and bite you every 3-5 seconds, depending on which side you're on. It should also be more obvious when it's about to
// be grounded ... the whole leviathan should react with a flinch/wobble that shows it's in pain, and there should be more of a
// 'thud' as it lands"). Three things, each a part of leviathan.js's mind and of its body:
//   REEL    the second sail gone, and before it falls: it folds round the hurt, one side of it fluttering, and drops in three
//           lurches (`reel`). A sail lost that does not bring it down has the same in little (`e.wince`).
//   LYING   while it is down it answers every side of itself, 3 to 5 seconds from one to the next. BITE: the neck coils away, the
//           jaw opens, it growls, and the head comes round to whoever stands within its reach, left or right. ROLL: for one by its
//           ribs or behind a wing, it leans away and comes over on them. TAIL: for one at that end. Roll, guard, or step off.
//           Missed or stopped, it lies stretched out with its jaw on the stone, and takes more (`GR.more`) until it draws back.
//   LANDING dust in a ring, chips off the floor, arrows that were stuck there jumping (`thud`). All of that is only seen.
// `kit`: what leviathan.js lends (its blows, its rolls, the stone under a place). Which it does is where you stand; when is off its stream.
import { G } from '../game/ctx.js';
import { clamp, damp, lerp, sat, smooth, TAU } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { Shots } from '../game/shots.js';
import { NODES, STEP, thick } from './leviathan-body.js';
import { cry } from './leviathan-sounds.js';

const V3 = THREE.Vector3, _p = new V3(), _q = new V3();
export const GR = {
  first: [1.2, 2], gap: [3.1, 5], apart: 0.35 /* no two gaps running are nearer alike than this */, tell: { bite: 0.85, roll: 0.95, tail: 0.95 }, least: 0.62 /* its warning is never shorter */, lock: 0.24 /* before it lets go, where you stand is settled */,
  swing: { bite: 0.27, roll: 0.3, tail: 0.38 }, lies: 1.45, back: 0.55, more: 1.35, neck: 6, turn: 2.2, tail: 10, wag: 1.9, reach: 3.1 /* how far from its spine its side comes down */,
  reel: { secs: 1.65, lurch: [0.38, 0.84, 1.28], drop: 1.25 },
};
const BITE = { name: 'lv_bite', dmg: 1.15, post: 2.2, big: true, parry: false, stop: 0.1 }, OVER = { name: 'lv_heave', dmg: 1.1, post: 2.4, big: true, parry: false, stop: 0.1 }, SWEEP = { name: 'lv_sweep', dmg: 1.0, post: 2, big: true, parry: false, stop: 0.09 };
const AWAY = { fling: 4.5, up: 3.4, lie: 0.35, rise: 0.7 };
export const still = () => ({ neck: 0, reach: 1, lift: 0, over: 0, wag: 0, high: 0 });   /* how it lies: its neck's turn, stretch and height; how far it is rolled; its tail's turn and height */

/* the way it lies, along its spine toward its head, and the side of it a turn over 0 goes to */
const F = { x: 0, z: 0 };
const facing = (B, a, b) => { const x = B.p[a].x - B.p[b].x, z = B.p[a].z - B.p[b].z, l = Math.hypot(x, z) || 1; F.x = x / l; F.z = z / l; return F; };
/* a bow of `n` lengths from node `at`, bent by `turn` in all, `s` as long as it lies: calls back with each point and which way it runs there */
function bow(x, z, fx, fz, n, turn, s, fn) { for (let i = 1; i <= n; i++) { const a = turn * (i - 0.5) / n, c = Math.cos(a), w = Math.sin(a), dx = fx * c - fz * w, dz = fz * c + fx * w; x += dx * STEP * s; z += dz * STEP * s; fn(i, x, z, dx, dz); } }
/* how the head best comes at a place: [how near its jaws get, the turn, the stretch] */
function biteAt(B, o) {
  const p = B.p[GR.neck], f = facing(B, GR.neck, GR.neck + 2), fx = f.x, fz = f.z; let best = [1e9, 0, 1];
  for (let t = -GR.turn; t <= GR.turn + 1e-6; t += 0.1) for (const s of [0.78, 1, 1.22]) { let d = 0; bow(p.x, p.z, fx, fz, GR.neck, t, s, (i, x, z, dx, dz) => { if (i === GR.neck) d = Math.hypot(x + dx * 1.5 - o.pos.x, z + dz * 1.5 - o.pos.z); }); if (d + 0.06 * Math.abs(t) < best[0] + 0.06 * Math.abs(best[1])) best = [d, t, s]; }
  return best;
}
function tailAt(B, o) {
  const n = NODES - 1 - GR.tail, p = B.p[GR.tail], f = facing(B, GR.tail, GR.tail - 2), fx = f.x, fz = f.z; let best = [1e9, 0];
  for (let t = -GR.wag; t <= GR.wag + 1e-6; t += 0.1) { let d = 1e9; bow(p.x, p.z, fx, fz, n, t, 1, (i, x, z) => { if (i > 2) d = Math.min(d, Math.hypot(x - o.pos.x, z - o.pos.z)); }); if (d + 0.05 * Math.abs(t) < best[0] + 0.05 * Math.abs(best[1])) best = [d, t]; } return best;
}
/* where one stands by it: the nearest length of its spine, how far off, and on which side */
function by(B, o) { let b = 1e9, at = 0, s = 1; for (let j = 2; j < NODES - 1; j++) { const q = B.p[j], d = Math.hypot(o.pos.x - q.x, o.pos.z - q.z); if (d < b) { b = d; at = j; const f = facing(B, j - 1, j + 1); s = (o.pos.x - q.x) * -f.z + (o.pos.z - q.z) * f.x >= 0 ? 1 : -1; } } return [b, at, s]; }
/* what it does about somebody: their side of it has its own answer. One who is out of reach of all of it is snapped at all the same */
export function answer(f, o) {
  const B = f.lv.body, near = !!o && Math.abs(o.pos.y - B.p[5].y + 0.9) < 2.4; if (!o) return { k: 'bite', at: 0.9, reach: 1 };
  const [d, t, s] = biteAt(B, o), [w, j, side] = by(B, o); if (near) { if (d < 0.95) return { k: 'bite', at: t, reach: s }; if (j >= 4 && j <= 13 && w < GR.reach + 0.6) return { k: 'roll', at: side, reach: 1 }; const [dt, tt] = tailAt(B, o); if (dt < 1) return { k: 'tail', at: tt, reach: 1 }; }
  return { k: 'bite', at: t, reach: Math.max(1, s) };
}

/* down, moment by moment: `e.ga` is what it is about, `e.lie` how it lies. True while it is about something, for it does not get up in the middle of it */
export function lying(f, dt, tg, left, quick, kit) {
  const e = f.lv, L = e.lie, B = e.body; let a = e.ga;
  if (!a) {
    settle(L, dt, 5); if (e.nextGa === undefined) { e.nextGa = e.t + kit.roll(f, 'first').range(...GR.first); e.lastGap = 0; }
    if (e.t < e.nextGa || left < 2 || !tg) return false;
    let g = kit.roll(f, 'gap').range(...GR.gap); if (Math.abs(g - e.lastGap) < GR.apart) g += g > 4 ? -2 * GR.apart : 2 * GR.apart; e.lastGap = g; e.nextGa = e.t + g;
    a = e.ga = { ...answer(f, tg), t: 0, who: new Set(), n: 0, out: null }; a.tell = Math.max(GR.least, GR.tell[a.k] / quick); a.swing = GR.swing[a.k]; if (a.k === 'bite') a.from = a.at > 0 ? -0.75 : 0.75; else if (a.k === 'tail') a.from = a.at > 0 ? -0.8 : 0.8; cry(a.k === 'tail' ? 'lv_coil' : 'lv_growl', a.k === 'tail' ? B.p[15] : B.head, 1); e.gaCount = (e.gaCount || 0) + 1;
  }
  a.t += dt; const T = a.tell, W = a.swing, u = sat((a.t - T) / W), told = a.t < T;
  if (told) {   /* it follows you with its aim until it is nearly let go, on the side it chose */
    if (tg && T - a.t > GR.lock) { if (a.k === 'bite') { const [d, t, s] = biteAt(B, tg); if (d < 2.6 && t * a.from < 0.12) { a.at = t; a.reach = s; } } else if (a.k === 'tail') { const [d, t] = tailAt(B, tg); if (d < 2 && t * a.from < 0) a.at = t; } }
    const k = smooth(0, T * 0.62, a.t); if (a.k === 'bite') { L.neck = lerp(0, a.from, k); L.lift = 1.15 * k; L.reach = lerp(1, 0.82, k); } else if (a.k === 'roll') { L.over = -0.42 * a.at * k; L.lift = 0.45 * k; L.neck = 0.35 * a.at * k; } else { L.wag = lerp(0, a.from, k); L.high = 0.7 * k; }
  } else if (u < 1 || !a.did) {
    if (!a.did) { a.did = true; cry(a.k === 'bite' ? 'lv_bite' : a.k === 'roll' ? 'lv_heave' : 'lv_lash', a.k === 'tail' ? B.p[15] : a.k === 'roll' ? B.heart : B.head, 1); }
    const k = u * u * (3 - 2 * u); if (a.k === 'bite') { L.neck = lerp(a.from, a.at, k); L.lift = lerp(1.15, 0.42, u); L.reach = lerp(0.82, a.reach, k); } else if (a.k === 'roll') { L.over = lerp(-0.42, 1, k) * a.at; L.lift = 0.45 * (1 - u); L.neck = lerp(0.35, 0.15, u) * a.at; } else { L.wag = lerp(a.from, a.at * 1.12, k); L.high = 0.7; }
    struck(f, a, u, kit);
  } else {
    if (!a.out) { struck(f, a, 1, kit); a.out = a.got ? 'hit' : 'miss'; a.end = a.t + (a.got ? 0.2 : GR.lies); if (!a.got) e.laid = G.t; if (a.k === 'roll') G.cam?.shake(0.22 * sat(1.6 - B.heart.distanceTo(G.player.pos) / 14)); }
    if (a.t < a.end) { L.lift = damp(L.lift, 0, 9, dt); L.high = damp(L.high, 0, 7, dt); if (a.k !== 'bite') L.neck = damp(L.neck, a.got ? 0 : 0.5 * Math.sign(a.at), 6, dt); L.reach = damp(L.reach, a.got ? 1 : 1.16, 6, dt); if (a.k === 'roll') L.over = damp(L.over, 0.45 * a.at, 3, dt); }
    else { settle(L, dt, 6); if (a.t > a.end + GR.back) e.ga = null; }
  }
  return !!e.ga;
}
const settle = (L, dt, k) => { L.neck = damp(L.neck, 0, k, dt); L.reach = damp(L.reach, 1, k, dt); L.lift = damp(L.lift, 0, k, dt); L.over = damp(L.over, 0, k, dt); L.wag = damp(L.wag, 0, k, dt); L.high = damp(L.high, 0, k, dt); };
export const laid = (e) => e.state === 'down' && !!e.ga && e.ga.out === 'miss' && e.ga.t < e.ga.end;   /* stretched out, and taking more */
/* whom it catches, once each */
function struck(f, a, u, kit) {
  const B = f.lv.body, land = (o, def, q, from, T) => { a.who.add(o); if (kit.hits(f, o, def, q.x, q.y, q.z, from.x, from.z, T) === 'hit') a.got = true; };
  for (const o of kit.marks(f)) {
    if (a.who.has(o)) continue; const y = o.pos.y;
    if (a.k === 'bite') { if (u > 0.35) for (const [q, r] of [[B.nose, 0.85], [B.head, 0.85], [B.p[0], 0.6]]) if (Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < r + o.radius && q.y > y - 0.7 && q.y < y + o.height + 0.8) { land(o, BITE, _p.set(o.pos.x, y + 1.1, o.pos.z), B.p[4], null); break; } }
    else if (a.k === 'roll') { if (u > 0.55) { const [w, j, side] = by(B, o); if (side === a.at && j >= 3 && j <= 14 && w < GR.reach - 1.25 * Math.abs(f.lv.lie.over) + o.radius && Math.abs(B.p[j].y - y - 0.6) < 2) land(o, OVER, _p.set(o.pos.x, y + 1, o.pos.z), B.p[j], AWAY); } }
    else for (let j = GR.tail + 2; j < NODES; j++) { const q = B.p[j]; if (Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < 0.4 + o.radius + thick(j * STEP) && q.y > y - 0.1 && q.y < y + o.height + 0.3) { land(o, SWEEP, _p.copy(q), _q.set(o.pos.x + (q.x - o.pos.x) * 3, 0, o.pos.z + (q.z - o.pos.z) * 3), AWAY); break; } }
  }
}
/* the chain laid as `e.lie` says: its neck and its tail bowed, its middle thrown over */
export function layDown(e, under) {
  const L = e.lie, P = e.body.p; if (Math.abs(L.over) > 0.004) for (let j = 1; j < 15; j++) { const f = facing(e.body, Math.max(0, j - 1), j + 1), b = Math.sin(Math.PI * (j - 0.5) / 14.5), s = 1.25 * L.over * b; _p.set(-f.z * s, 0.5 * b * Math.max(0, 1 - Math.abs(L.over)) * Math.min(1, Math.abs(L.over) * 3), f.x * s); e.push[j].copy(_p); } if (Math.abs(L.over) > 0.004) for (let j = 1; j < 15; j++) P[j].add(e.push[j]);
  const go = (at, n, turn, s, dir, lift) => { const p = P[at], f = facing(e.body, at, at - 2 * dir), fx = f.x, fz = f.z; bow(p.x, p.z, fx, fz, n, turn, s, (i, x, z) => { const q = P[at + dir * i], v = i / n, r = thick((at + dir * i) * STEP) * 0.8 + 0.1; q.x = x; q.z = z; q.y = Math.max(under(x, p.y + 1, z) + r, p.y - 1.5) + lift * smooth(0, 0.9, v) + (dir < 0 ? 0.12 * Math.sin(Math.PI * v) * lift : 0); }); };
  if (Math.abs(L.neck) > 0.004 || L.lift > 0.004 || Math.abs(L.reach - 1) > 0.004) go(GR.neck, GR.neck, L.neck, L.reach, -1, L.lift);
  if (Math.abs(L.wag) > 0.004 || L.high > 0.004) go(GR.tail, NODES - 1 - GR.tail, L.wag, 1, 1, L.high);
}

// ---- hurt, and falling
/* how much of a wince is in it now, 0 to 1, and to which side: a sail gone; or the last of them that it could spare */
export function pain(e) { const w = e.wince; if (!w) return 0; const u = G.t - w.at; if (w.big) return e.state === 'reel' ? smooth(0, 0.12, u) : e.state === 'fall' && !e.landed ? 0.55 : 0; if (u > 0.95) { e.wince = null; return 0; } return 0.55 * smooth(0, 0.09, u) * (1 - smooth(0.4, 0.95, u)); }
/* what is left of its flight before it falls: it swings off its line toward the hurt, and drops, and catches itself, and drops. True when that is over */
export function reeling(f, dt, kit) {
  const e = f.lv, R = GR.reel, w = e.wince, u = e.t, s = w ? w.side : 1; e.v += clamp(4.5 - e.v, -16 * dt, 8 * dt);
  while (e.lurch < R.lurch.length && u > R.lurch[e.lurch]) { e.lurch++; cry('lv_lurch', e.head, 0.75 + 0.12 * e.lurch); G.cam?.shake(0.14 * sat(1.4 - e.head.distanceTo(G.player.pos) / 30)); }
  const fallen = (t) => R.lurch.reduce((n, l) => n + smooth(l, l + 0.2, t) - 0.28 * smooth(l + 0.2, l + 0.42, t), 0) * R.drop, dy = fallen(u - dt) - fallen(u), turn = (s * 0.9 + 1.5 * Math.sin(u * 7.5)) * dt, c = Math.cos(turn), n = Math.sin(turn), dx = e.dir.x * c - e.dir.z * n, dz = e.dir.z * c + e.dir.x * n, l = Math.hypot(dx, dz) || 1, st = e.v * dt;
  for (const [k, h] of [[1, 1], [1, 0], [0, 1]]) { const x = e.head.x + dx / l * st * k, y = e.head.y + dy * h, z = e.head.z + dz / l * st * k; if (!kit.clear(x, y, z, 0.6) || (h && dy < 0 && y < kit.under(x, y, z) + 1.6)) continue; kit.moveTo(e, x, y, z); e.dir.set(dx / l, 0, dz / l); break; }
  return u > R.secs;
}
/* folded round the hurt: what is added to a length of it */
export function fold(e, k, j, q, lx, lz) { const w = e.wince; if (!k || !w) return; const h = j - (w.at_ ?? 5), m = h > 0 ? Math.min(2.6, 0.032 * h * h) : 0.075 * h * h, t = G.t * 13; q.x += lx * k * (w.side * m + 0.12 * Math.sin(t - j * 0.8)); q.z += lz * k * (w.side * m + 0.12 * Math.sin(t - j * 0.8)); q.y += k * (0.42 * Math.exp(-h * h * 0.09) - 0.03 * Math.min(h * h, 40) * 0.5); }
/* how it rides the blow of the floor: up off it once and again, less each time, its length one after another */
export const bounce = (e, j) => { const u = G.t - e.thudT - j * 0.014; return u > 0 && u < 1.6 ? 0.55 * Math.exp(-3 * u) * Math.abs(Math.sin(u * 7.2)) : 0; };

// ---- what the floor does
const CHIPS = 42, S0 = (r) => (Math.random() * 2 - 1) * r, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Euler(), SC = new V3(); let geo = null;
export class Floor {
  constructor(root) { geo = geo || new THREE.DodecahedronGeometry(1, 0); this.m = new THREE.InstancedMesh(geo, lambert({ color: 0x8f8c86 }), CHIPS); this.m.frustumCulled = false; this.m.visible = false; this.m.castShadow = true; this.list = []; this.t = 99; this.hop = []; root.add(this.m); }
  /* the blow: at the middle of it, along the way it lies */
  thud(e, under) {
    const B = e.body, S = G.fx && !G.noDraw ? G.fx.soft : null; this.t = 0; this.list.length = 0; this.m.visible = !!S; if (!S) return;
    const soft = (q, a, v, up, size, life, al) => S.emit(q.x + Math.cos(a) * 0.6, under(q.x, q.y, q.z) + 0.15, q.z + Math.sin(a) * 0.6, Math.cos(a) * v, up, Math.sin(a) * v, life, size, 0.2, 0.2, 0.215, al, 0.5, 1.9, 1.5);
    for (const [j, n, v] of [[4, 90, 12], [8, 40, 8], [1, 36, 8]]) for (let i = 0; i < n; i++) soft(B.p[j], i / n * TAU + S0(0.06), v * (0.8 + 0.35 * Math.random()), 0.5 + Math.random() * 1.1, 0.35 + Math.random() * 0.3, 1.3 + Math.random() * 0.8, 0.26); for (let i = 0; i < 46; i++) soft(B.p[Math.floor(Math.random() * 12)], Math.random() * TAU, 1.5 + Math.random() * 3, 2 + Math.random() * 4, 0.5, 1.8, 0.22);
    for (let i = 0; i < CHIPS; i++) { const q = B.p[2 + Math.floor(Math.random() * 9)], a = Math.random() * TAU, r = 1.2 + Math.random() * 6, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = under(x, q.y, z); if (Math.abs(y - under(q.x, q.y, q.z)) > 1.2) continue; const k = 1.25 - r / 9; this.list.push({ x, y, z, g: y, vx: Math.cos(a) * 1.6 * k + S0(0.5), vy: (3.2 + Math.random() * 3) * k, vz: Math.sin(a) * 1.6 * k + S0(0.5), s: 0.05 + Math.random() * 0.09, a: Math.random() * 6, w: 6 + Math.random() * 9 }); }
    this.hop = Shots.stuck.filter((s) => s.m && Math.hypot(s.m.position.x - B.p[5].x, s.m.position.z - B.p[5].z) < 11).map((s) => ({ m: s.m, y: s.m.position.y }));
  }
  update(dt) {
    if (this.t > 9) return; this.t += dt; for (const h of this.hop) h.m.position.y = h.y + (this.t < 0.36 ? 0.3 * Math.sin(Math.PI * this.t / 0.36) : 0); if (this.t > 0.4) this.hop.length = 0;
    let n = 0; for (const c of this.list) { c.vy -= 15 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < c.g + c.s * 0.6) { c.y = c.g + c.s * 0.6; c.vy = c.vy < -1.2 ? -0.36 * c.vy : 0; c.vx *= 0.5; c.vz *= 0.5; c.w *= 0.45; } c.a += c.w * dt; SC.setScalar(c.s * (1 - smooth(7, 8.6, this.t))); M4.compose(_p.set(c.x, c.y, c.z), Q.setFromEuler(X.set(c.a, c.a * 0.7, 0)), SC); this.m.setMatrixAt(n++, M4); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.t > 8.8) { this.m.visible = false; this.t = 99; }
  }
  dispose() { this.m.material.dispose(); this.m.dispose(); }
}
