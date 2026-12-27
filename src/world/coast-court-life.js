/* global THREE */
/* What moves in the palace's south court (Session 3786; his note, 27 Dec 2026: "maybe a bit more lively"). Who is there, and when, is the end of
   coast-folk-plan.js; what stands there, coast-southcourt.js. Here:
     `ROAM`   how those move about whose place has a `roam`: three children round a tree, dancers, a woman along her line, a sweeper, one who storms off;
     `Court`  the game of bowls and its one bowl, the piper's tune and its beat, the washing, the pigeons, the dog.
   The crowd (coast-folk-crowd.js) makes one Court as it is made itself and steps it: everything here is built then, none of it in the
   middle of play. Nothing decides anything and nothing is saved; past `FAR` metres none of it is drawn or worked out */
import { G, say } from '../game/ctx.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';
import { thing } from './ironhaven-folk-body.js';
import { rng, smooth, sat, damp, dampAngle, hash2 } from '../core/util.js';
import { Y, LINE, RING, CHASE, PIGEONS, BRAZIER, STAND, PLANES, STALLS, strip } from './coast-southcourt-plan.js';

const FAR = 75, V = THREE.Vector3, _p = new V(), _o = new THREE.Object3D(), CENTRE = [430, 43], within = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
/* the tune: a jig, four phrases of two bars, each played as one sound (`court_jig0` to 3, core/coastsounds.js). `BEAT` is half a bar */
export const BEAT = 0.536, ORDER = [0, 1, 0, 1, 2, 3, 2, 3], TUNE = [17.4, 21.6];
const look = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

/* ---------------- who moves about their place ----------------
   Each answers where one is at a time `t`, into `o`: x, z, yaw. The crowd leads them there from where their place is and back */
const chase = (t) => 5.6 * Math.sin(t * 0.163) + 1.3 * Math.sin(t * 0.41);
export const ROAM = {
  /* the first runs, one is after them, the third a little behind; and when the first turns back they all do */
  chase(o, S, t) { const u = t - S.n * 0.62, a = chase(u), d = chase(u + 0.05) - a, r = CHASE.r + 0.35 * Math.sin(u * 0.7 + S.n * 2); o.x = CHASE.x + Math.cos(a) * r; o.z = CHASE.z + Math.sin(a) * r; o.yaw = d > 0 ? Math.atan2(Math.sin(a), -Math.cos(a)) : Math.atan2(-Math.sin(a), Math.cos(a)); },
  /* two and two, hand in hand, turning about each other as they go round the ring */
  dance(o, S, t) { const two = S.n >> 1, a = t * 0.42 + two * Math.PI, b = t * 1.55 * (two ? -1 : 1) + (S.n % 2) * Math.PI, r = two ? 0.36 : 0.44, cx = RING.x + Math.cos(a) * 1.35, cz = RING.z + 0.15 + Math.sin(a) * 1.35; o.x = cx + Math.cos(b) * r; o.z = cz + Math.sin(b) * r; o.yaw = look(o.x, o.z, cx, cz); },
  /* along the line, before the cloth she is at */
  line(o, S) { const k = (washing(G.sky.hour) + 0.5) / LINE.n, u = Math.min(1, k), dx = LINE.b[0] - LINE.a[0], dz = LINE.b[1] - LINE.a[1], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l; o.x = LINE.a[0] + dx * u + nx * 0.62; o.z = LINE.a[1] + dz * u + nz * 0.62; o.yaw = Math.atan2(nx, nz); },
  sweep(o, S, t) { const a = t * 0.05; o.x = S.x + 5.2 * Math.sin(a); o.z = S.z + 1.1 * Math.sin(a * 2.7); o.yaw = Math.cos(a) > 0 ? -Math.PI / 2 : Math.PI / 2; },
  /* she has had enough: off three steps, stands with her back to him, and is back to say one thing more */
  huff(o, S, t) { const u = t % 31, k = smooth(19, 21.4, u) * (1 - smooth(26, 28.2, u)); o.x = S.x + 1.7 * k; o.z = S.z - 1.7 * k; o.yaw = u > 19 && u < 25.6 ? -0.785 : S.yaw; o.off = k > 0.05; },
};
/* how many cloths are on the line at an hour */
export const washing = (h) => (h < 7.7 || h > 17.8 ? 0 : h < 10.2 ? (h - 7.7) / 2.5 * LINE.n : h < 16.9 ? LINE.n : (17.8 - h) / 0.9 * LINE.n);

/* ---------------- bodies ---------------- */
const paint = (g, hex) => { const k = new THREE.Color(hex), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) { C[i] = k.r; C[i + 1] = k.g; C[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; };
const ball = (x, y, z, a, b, c, hex) => paint(new THREE.IcosahedronGeometry(1, 1).scale(a, b, c).translate(x, y, z), hex);
/* a dove or a pigeon, 30 cm long, its feet at the origin and its head to −z */
export const dove = (back = 0xcfccc4, tail = 0xa9a7a4, head = 0xb8bcc4, neck = 0x9aa79c) => mergeGeos([ball(0, 0.115, 0, 0.06, 0.06, 0.105, back), ball(0, 0.115, 0.13, 0.035, 0.014, 0.085, tail), ball(0, 0.205, -0.085, 0.031, 0.034, 0.036, head), ball(0, 0.165, -0.07, 0.032, 0.05, 0.036, neck), ball(0, 0.2, -0.125, 0.009, 0.009, 0.02, 0x4a4038), ...[-1, 1].map((s) => ball(s * 0.022, 0.03, 0, 0.007, 0.045, 0.012, 0xb0604a))]);
const matte = (o = {}, key = 'coast:court') => lambert({ vertexColors: true, ...o }, { key, fpars: '#define RIM_K 0.2', flight: RIM });

/* Pigeons: they walk about after crumbs, and the whole flock goes up when somebody runs at it, round once over the square, and down again a way off */
class Flock {
  constructor(root, n = 18) {
    const R = this.R = rng('coast:court:pigeons'); this.n = n; this.m = new THREE.InstancedMesh(dove(0x8d949c, 0x5c636b, 0x5f6872, 0x5f7a6c), matte(), n); this.m.name = 'coast:court:pigeons'; this.m.castShadow = true;
    const W = new THREE.BufferGeometry(), P = []; for (const s of [-1, 1]) for (const q of [[[0.03, 0, -0.07], [0.29, 0.1, -0.03], [0.03, 0, 0.09]], [[0.29, 0.1, -0.03], [0.24, 0.08, 0.08], [0.03, 0, 0.09]]]) for (const [x, y, z] of q) P.push(s * x, y, z);
    W.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); W.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); paint(W, 0x757d86); this.w = new THREE.InstancedMesh(W, matte({ side: THREE.DoubleSide }), n); this.w.name = 'coast:court:wings'; for (const m of [this.m, this.w]) { m.frustumCulled = false; root.add(m); }
    this.home = PIGEONS[0]; this.b = Array.from({ length: n }, (_, i) => { const [x, z] = this.near(this.home); return { x, z, y: 0, tx: x, tz: z, yaw: R() * 6.28, t: R() * 3, i, fly: -1, wait: 0 }; });
  }
  near([x, z]) { const a = this.R() * 6.283, r = 0.3 + 2.1 * Math.sqrt(this.R()); return [x + Math.cos(a) * r, z + Math.sin(a) * r * 0.8]; }
  up(to) { this.home = to; const R = this.R; for (const b of this.b) { b.wait = R() * 0.45; b.fly = 0; b.fx = b.x; b.fz = b.z; [b.lx, b.lz] = this.near(to); b.a0 = Math.atan2(b.z - 30, b.x - 431) + (R() - 0.5) * 0.5; b.rr = 6 + R() * 3.5; b.h = 6 + R() * 2.6; b.secs = 5.6 + R() * 1.8; b.dir = this.b[0].i === b.i ? (R() < 0.5 ? 1 : -1) : this.b[0].dir; } say('pigeon_clap', _p.set(this.b[0].x, Y + 1, this.b[0].z), 1); this.goes = (this.goes || 0) + 1; }
  update(dt, on, hour, leap) {
    this.m.visible = this.w.visible = on; if (!on) return; if (leap) { this.home = PIGEONS[hour > 17 || hour < 5 ? 1 : 0]; for (const b of this.b) { [b.x, b.z] = this.near(this.home); b.tx = b.x; b.tz = b.z; b.y = 0; b.fly = -1; b.wait = 0; } } const p = G.player.pos, v = Math.hypot(G.player.vel.x, G.player.vel.z), R = this.R, busy = this.b.some((b) => b.fly >= 0), rest = PIGEONS[hour > 17 || hour < 5 ? 1 : 0]; let near = 99; for (const b of this.b) near = Math.min(near, Math.hypot(b.x - p.x, b.z - p.z));
    if (!busy && p.y < Y + 3 && near < (v > 3 ? 4.2 : 1.1)) this.up(this.home === PIGEONS[1] || hour > 17 ? rest === PIGEONS[1] && this.home === PIGEONS[1] ? PIGEONS[0].map((q, i) => q + [16.5, 11][i]) : rest : PIGEONS[1]);
    else if (!busy && this.home !== rest && near > 9 && (this.back = (this.back || 0) + dt) > 14) { this.back = 0; this.up(rest); } let fly = 0;
    if (!busy && near < 14 && (this.coo = (this.coo ?? 4) - dt) < 0) { this.coo = 6 + R() * 11; const b = this.b[Math.floor(R() * this.n)]; say('pigeon_coo', _p.set(b.x, Y + 0.2, b.z), 0.7); }
    for (const b of this.b) {
      let pitch = 0, flap = 0; if (b.wait > 0) b.wait -= dt;
      if (b.fly >= 0 && b.wait <= 0) {
        b.fly += dt / b.secs; const u = Math.min(1, b.fly), out = smooth(0, 0.3, u), back = smooth(0.66, 1, u), a = b.a0 + b.dir * u * 5.2, ox = 431 + Math.cos(a) * b.rr, oz = 30 + Math.sin(a) * b.rr * 0.8, x = b.x, z = b.z;
        b.x = (b.fx + (ox - b.fx) * out) * (1 - back) + b.lx * back; b.z = (b.fz + (oz - b.fz) * out) * (1 - back) + b.lz * back; const y = b.h * smooth(0, 0.34, u) * (1 - smooth(0.62, 1, u)); pitch = sat((y - b.y) * 6) * 0.5; b.y = y; if (dt > 0) b.yaw = dampAngle(b.yaw, look(x, z, b.x, b.z), 9, dt);
        flap = Math.sin(G.t * (u < 0.35 || u > 0.8 ? 46 : 27) + b.i) ; fly++; if (u >= 1) { b.fly = -1; b.y = 0; b.tx = b.x; b.tz = b.z; b.t = 1 + R() * 2; }
      } else {
        const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); b.t -= dt; if (d < 2) { b.tx = b.x + dx / (d || 1) * 1.6; b.tz = b.z + dz / (d || 1) * 1.6; b.t = 1.2; } else if (b.t <= 0) { [b.tx, b.tz] = this.near(this.home); b.t = 2 + R() * 5; }
        const ex = b.tx - b.x, ez = b.tz - b.z, e = Math.hypot(ex, ez); if (e > 0.06) { const k = Math.min(1, (d < 2 ? 1.5 : 0.32) * dt / e); b.x += ex * k; b.z += ez * k; b.yaw = dampAngle(b.yaw, look(0, 0, ex, ez), 8, dt); } else pitch = -Math.max(0, Math.sin(G.t * 7 + b.i * 1.7)) * (Math.sin(G.t * 0.9 + b.i * 2.1) > -0.3 ? 0.75 : 0);
      }
      _o.position.set(b.x, Y + b.y, b.z); _o.rotation.set(pitch, b.yaw, 0, 'YXZ'); _o.scale.set(1, 1, 1); _o.updateMatrix(); this.m.setMatrixAt(b.i, _o.matrix);
      _o.position.y += 0.135; _o.scale.set(b.fly >= 0 ? 1 : 0, flap * 2.2, 1); _o.updateMatrix(); this.w.setMatrixAt(b.i, _o.matrix);
    }
    this.w.visible = fly > 0; this.flying = fly; this.m.instanceMatrix.needsUpdate = true; if (fly) this.w.instanceMatrix.needsUpdate = true;
  }
}

/* The dog, nobody's. It has somewhere to be at each hour: asleep in the sun, under the counter for what is dropped, round the children, by the
   music, beside the fire; and now and then in the quiet hours it gets up, trots off, and lies down again elsewhere. One unit ball, drawn once for each part of it */
const COAT = 0x9a6f45, PALE = 0xc9a87c, DARK = 0x4a3526;
const DOG = [[0, 0, 0.02, 0.105, 0.12, 0.25, COAT], [0, 0.01, -0.17, 0.115, 0.135, 0.15, COAT], [0, 0.0, -0.08, 0.11, 0.125, 0.19, COAT], [0, 0.0, 0.16, 0.1, 0.115, 0.13, COAT], [0, -0.05, -0.02, 0.085, 0.08, 0.22, PALE], ['n', 0.085, 0.07, COAT], ['h', 0, 0, 0, 0.08, 0.075, 0.095, COAT], ['h', 0, -0.022, -0.115, 0.04, 0.036, 0.075, PALE], ['h', 0, -0.006, -0.18, 0.017, 0.015, 0.015, DARK], ['h', 0.068, 0.035, 0.025, 0.018, 0.055, 0.036, DARK], ['h', -0.068, 0.035, 0.025, 0.018, 0.055, 0.036, DARK],
  ...[[1, -1], [-1, -1], [1, 1], [-1, 1]].flatMap(([s, f]) => [['l', s, f, 0], ['l', s, f, 1]]), ['t', 0], ['t', 1]];
const day = [[6, 9.6, 'nap', PLANES[8][0] + 2.9, PLANES[8][1] - 1.5], [9.6, 10.9, 'roam'], [10.9, 13.1, 'beg', STAND.x + 1.75, STAND.z - 0.75], [13.1, 15.4, 'nap', PLANES[3][0] - 2.7, PLANES[3][1] - 1.2], [15.4, 17.5, 'play'], [17.5, 21.5, 'sit', RING.x + 3.9, RING.z + 2.2], [21.5, 6, 'nap', BRAZIER.x - 0.35, BRAZIER.z - 1.15]];
const HAUNTS = [[STAND.x + 1.75, STAND.z - 0.8, 'beg'], [437.6, 46.4, 'nap'], [STALLS[3][0] + 2.3, STALLS[3][1] + 0.4, 'beg'], [420.6, 52.2, 'nap']];
class Dog {
  constructor(root) {
    this.m = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 2), 0xffffff), matte(), DOG.length); this.m.name = 'coast:court:dog'; this.m.castShadow = true; this.m.frustumCulled = false; root.add(this.m); const c = new THREE.Color();
    DOG.forEach((q, i) => this.m.setColorAt(i, c.set(typeof q[0] === 'number' || q[0] === 'h' || q[0] === 'n' ? q[q.length - 1] : q[0] === 't' ? (q[1] ? PALE : COAT) : q[3] ? PALE : COAT))); this.x = this.z = 0; this.yaw = 0; this.k = { sit: 0, lie: 0, wag: 0, go: 0 }; this.ph = 0; this.leg = -1; this.look = 0;
  }
  want(h) {
    const L = day.find(([a, b]) => within(h, a, b)), t = G.t; if (L[2] === 'roam') { const q = HAUNTS[Math.floor(t / 26) % HAUNTS.length]; return [q[2], q[0], q[1]]; }
    if (L[2] === 'play') { const a = chase(t - 2.1); return ['run', CHASE.x + Math.cos(a) * 3.3, CHASE.z + Math.sin(a) * 3.3]; }
    if (L[2] === 'nap' && h > 6 && h < 21 && t % 70 > 58) return ['sit', L[3] + 1.6, L[4] - 1.9]; return L.slice(2);
  }
  update(dt, on, hour, leap) {
    this.m.visible = on; if (!on) { this.set = false; return; } const p = G.player.pos, [does, tx, tz] = this.want(hour); if (!this.set || leap) { this.set = true; this.x = tx; this.z = tz; this.v = 0; }
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), pd = Math.hypot(p.x - this.x, p.z - this.z), go = d > (this.v > 0.1 ? 0.12 : 0.5), max = does === 'run' ? 3.6 : 1.7; this.v = damp(this.v || 0, go ? Math.min(max, 0.4 + d * 1.6) : 0, 5, dt); const K = this.k;
    if (go && d > 0.01) { this.yaw = dampAngle(this.yaw, look(0, 0, dx, dz), 6, dt); const s = Math.min(d, this.v * dt); this.x += dx / d * s; this.z += dz / d * s; _q.x = this.x; _q.z = this.z; if (G.Zones.coast.resolve(_q, 0.22, Y, 0.6)) { this.x = _q.x; this.z = _q.z; } } else if (does === 'beg') this.yaw = dampAngle(this.yaw, look(this.x, this.z, STAND.x, STAND.z - 0.8), 3, dt); else if (does === 'sit') this.yaw = dampAngle(this.yaw, look(this.x, this.z, RING.x, RING.z), 3, dt);
    const still = !go, close = pd < 2.6 && !G.player.dead; K.sit = damp(K.sit, still && (does === 'sit' || does === 'beg' || does === 'nap' && close) ? 1 : 0, 4, dt); K.lie = damp(K.lie, still && does === 'nap' && !close ? 1 : 0, 3, dt); K.wag = damp(K.wag, close || does === 'beg' || does === 'run' ? 1 : does === 'sit' ? 0.4 : 0, 4, dt); K.go = damp(K.go, this.v > 0.2 ? 1 : 0, 8, dt); this.ph += this.v * dt * 7.4;
    if (does === 'run' && (this.bark = (this.bark ?? 3) - dt) < 0 && pd < 40) { this.bark = 5 + hash2(Math.floor(G.t), 3, 1) * 12; say('court_dog', _p.set(this.x, Y + 0.4, this.z), 0.8); }
    let hy = close ? look(this.x, this.z, p.x, p.z) - this.yaw : Math.sin(G.t * 0.31) * 0.6 * K.sit; hy = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(hy), Math.cos(hy)))); this.look = damp(this.look, hy * (1 - K.lie), 5, dt); this.draw(p);
  }
  draw() {
    const { sit, lie, wag, go } = this.k, c = Math.cos(this.yaw), s = Math.sin(this.yaw), bob = go * 0.018 * Math.abs(Math.sin(this.ph)), hip = 0.43 * (1 - lie) + 0.12 * lie - 0.03 * sit + bob + lie * 0.006 * Math.sin(G.t * 1.7), tilt = 0.62 * sit, cy = Math.cos(tilt), sy = Math.sin(tilt); let i = 0;
    const put = (x, y, z, a, b, d, rx = 0, ry = 0) => { _o.position.set(this.x + x * c + z * s, Y + y, this.z - x * s + z * c); _o.rotation.set(rx, this.yaw + ry, 0, 'YXZ'); _o.scale.set(a, b, d); _o.updateMatrix(); this.m.setMatrixAt(i++, _o.matrix); };
    /* the back is hung from the shoulders, and drops behind as it sits */
    const sh = hip + 0.02, bk = (z, y) => [sh + y * cy - (z + 0.2) * sy, -0.2 + (z + 0.2) * cy + y * sy], nod = -0.55 * lie + 0.05 * Math.sin(G.t * 0.8) - (go ? 0.04 * Math.sin(this.ph) : 0), hx = 0, hY = sh + 0.24 * (1 - lie) - 0.02 * lie + 0.05 * sit, hz = -0.4 - 0.04 * lie, L = this.look, cl = Math.cos(L), sl = Math.sin(L), cn = Math.cos(nod), sn = Math.sin(nod);
    for (const q of DOG) {
      if (typeof q[0] === 'number') { const [y, z] = bk(q[2], q[1]); put(q[0], y, z, q[3], q[4], q[5], tilt); }
      else if (q[0] === 'n') put(hx, (sh + 0.03 + hY) / 2, (-0.24 + hz) / 2, 0.07, 0.075, 0.07 + 0.09 * (1 - lie * 0.4), Math.atan2(hY - sh - 0.03, 0.17));
      else if (q[0] === 'h') { const [, x, y, z, a, b, d] = q, z1 = z * cn + y * sn, y1 = y * cn - z * sn; put(hx + x * cl + z1 * sl, hY + y1, hz + z1 * cl - x * sl, a, b, d, nod, L); }
      else if (q[0] === 'l') {
        const [, e, f, low] = q, front = f < 0, a = go * 0.62 * Math.sin(this.ph + (e * f > 0 ? 0 : Math.PI)), fold = front ? lie : Math.max(lie, sit), top = front ? sh - 0.05 : bk(0.17, -0.04)[0], zt = front ? -0.2 : bk(0.17, -0.04)[1], h = Math.max(0.05, top), len = h / 2;
        if (fold > 0.5) { if (low) put(e * (front ? 0.07 : 0.105), 0.03, front ? zt - 0.2 : zt - 0.16, 0.026, 0.026, 0.11); else put(e * (front ? 0.08 : 0.1), front ? 0.09 : 0.1, front ? zt - 0.04 : zt - 0.02, front ? 0.035 : 0.05, front ? 0.05 : 0.085, front ? 0.07 : 0.11); }
        else { const k = low ? 1.45 : 0.5, bend = low ? a - go * 0.4 * Math.max(0, Math.cos(this.ph + (e * f > 0 ? 0 : Math.PI))) : a; put(e * 0.07, top - len * k * Math.cos(a), zt - len * k * Math.sin(a) * 1.1, low ? 0.03 : front ? 0.048 : 0.055, len * (low ? 0.7 : 0.85), low ? 0.034 : front ? 0.06 : 0.08, -bend); }
      } else { const n = q[1], [y, z] = bk(0.25, 0.05), w = wag * 0.75 * Math.sin(G.t * 13) * (0.6 + 0.5 * n), up = 0.55 * (1 - Math.max(sit, lie)) + 0.12, r = 0.05 + 0.12 * n; put(Math.sin(w) * r, Math.max(0.025, y + up * r), z + Math.cos(w) * r, 0.021 - n * 0.005, 0.021 - n * 0.005, 0.08, up, w); }
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const _q = { x: 0, z: 0 };

/* the washing: nine cloths on one mesh, the far end of its list left off until they are hung */
function cloths(root) {
  const g = new THREE.BufferGeometry(), P = [], C = [], N = [], I = [], k = new THREE.Color(), dx = LINE.b[0] - LINE.a[0], dz = LINE.b[1] - LINE.a[1], l = Math.hypot(dx, dz), HUE = [0xe6decb, 0xd8cdb2, 0x9fb4bb, 0xe6decb, 0xc98f6a, 0xe2d8c0, 0xb9a86e, 0xd9d4c6, 0xe6decb];
  for (let i = 0; i < LINE.n; i++) { const w = [0.92, 0.6, 0.72, 0.95, 0.55, 0.9, 0.66, 0.8, 0.9][i], h = [1.35, 0.9, 1.1, 1.3, 0.85, 1.4, 0.95, 1.05, 1.3][i], u0 = (i + 0.5) / LINE.n * l - w / 2, o = P.length / 3; k.set(HUE[i]); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { P.push(u0 + c / 3 * w, -r / 4 * h, 0); C.push(k.r, k.g, k.b); N.push(-dz / l, 0, dx / l); } for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const a = o + r * 4 + c; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }
  const rest = P.slice(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(g, matte({ side: THREE.DoubleSide })); m.name = 'coast:court:washing'; m.castShadow = true; m.frustumCulled = false; root.add(m); const A = g.attributes.position.array;
  return { m, update(n) {
    const t = G.t, k = Math.round(n); m.visible = k > 0; if (!k) return; g.setDrawRange(0, k * 72);
    for (let i = 0; i < k * 20; i++) { const u = rest[i * 3], y = rest[i * 3 + 1], q = 0.02 + 0.12 * -y, w = q * (Math.sin(t * 1.5 + u * 1.3 - y * 1.6) + 0.5 * Math.sin(t * 2.7 + u * 2.9)) + q * 0.7, e = u / l; A[i * 3] = LINE.a[0] + dx * e + dz / l * w; A[i * 3 + 1] = Y + LINE.y - 0.1 * Math.sin(Math.PI * e) + y + 0.02 * -y * Math.sin(t * 1.5 + u); A[i * 3 + 2] = LINE.a[1] + dz * e - dx / l * w; } g.attributes.position.needsUpdate = true;
  } };
}

export class Court {
  constructor(crowd) {
    this.crowd = crowd; this.root = new THREE.Group(); this.root.name = 'coast:court'; crowd.root.add(this.root); this.at = RING.piper; this.playing = false; this.beat = 0; this.bar = -1; this.cheer = 0; this.bowl = 9; this.n = -1;
    this.flock = new Flock(this.root); this.dog = new Dog(this.root); this.cloths = cloths(this.root); this.ball = new THREE.Mesh(ball(0, 0, 0, 0.055, 0.055, 0.055, 0x5a3a22), matte()); this.ball.name = 'coast:court:bowl'; this.ball.castShadow = true; this.root.add(this.ball);
    const by = (k) => crowd.people.find((c) => c.stay ? c.stay.does === k : c.legs.some((g) => g.does === k)); this.piper = by('pipe'); this.thrower = by('bowl'); this.cook = by('ladle'); this.kids = crowd.people.filter((c) => c.legs.some((g) => g.does === 'run'));
    for (const k of ['pipe', 'tabor', 'ladle']) thing(k);   /* what the piper and the cook hold is made now, and not as somebody walks up */
  }
  /* where one whose place has a `roam` is: led there from the place over a second, and back to it as they leave */
  lead(c, q, t, dt) {
    const S = q.B, on = q.there && S && S.roam, r = c.led || (c.led = { x: 0, z: 0, k: 0 }); if (!on && r.k < 0.002) return; if (r.f !== this.crowd.frame) { r.f = this.crowd.frame; r.k = this.crowd.leap ? (on ? 1 : 0) : on ? Math.min(1, r.k + dt / 1.4) : Math.max(0, r.k - dt / 1.1); if (on) { _r.off = false; ROAM[S.roam](_r, S.base || (S.base = { x: S.x, z: S.z, yaw: S.yaw, n: S.n }), t); r.x = _r.x - S.base.x; r.z = _r.z - S.base.z; S.yaw = _r.yaw; r.off = _r.off; } }
    const k = r.k * r.k * (3 - 2 * r.k); q.x += r.x * k; q.z += r.z * k;
  }
  update(dt, on, hour, leap) {
    const p = G.player.pos, near = on && Math.hypot(p.x - CENTRE[0], p.z - CENTRE[1]) < FAR && Math.abs(p.y - Y) < 40; this.root.visible = near;
    if (this.smoke === undefined) { this.smoke = G.fx.smokes.find((s) => s.court) || null; if (this.smoke) this.smoke.y0 = this.smoke.y; } if (this.smoke) this.smoke.y = this.cook && !this.cook.hide && this.cook.there ? this.smoke.y0 : -999;
    if (!near) { this.playing = false; this.dog.set = false; return; }
    /* the tune, a phrase at a time, for as long as he is there to play it */
    this.playing = !!this.piper && !this.piper.hide && this.piper.there && this.piper.scared <= 0 && within(hour, ...TUNE); const T = G.t, secs = BEAT * 4;
    if (this.playing) { if (this.t0 === undefined) { this.t0 = T; this.bar = -1; } const b = Math.floor((T - this.t0) / secs); this.beat = ((T - this.t0) / BEAT) % 1; if (b !== this.bar) { this.bar = b; say('court_jig' + ORDER[b % 8], _p.set(RING.piper[0], Y + 1.4, RING.piper[1]), 1); this.phrases = (this.phrases || 0) + 1; }
      const c = Math.floor((T - this.t0) / BEAT); if (c !== this.clapped) { this.clapped = c; const n = this.crowd.people.reduce((s, q) => s + (q.there && q.does === 'clap' && !q.hide ? 1 : 0), 0); if (n) say('court_clap', _p.set(RING.x, Y + 1.3, RING.z - 1), Math.min(1, 0.3 + n * 0.09)); } } else { this.t0 = undefined; this.beat = (T / BEAT) % 1; }
    /* bowls: one throw in thirteen seconds. Where it lies is the throw's number's, and one in two is worth a cheer */
    const by = this.thrower, plays = by && !by.hide && by.there && by.scared <= 0; this.cheer = Math.max(0, this.cheer - dt); this.ball.visible = !!plays;
    if (plays) {
      const n = Math.floor(T / 13), u = T - n * 13, good = hash2(n, 5, 9) < 0.55, to = good ? 2.75 + 0.3 * hash2(n, 2, 1) : 0.4 + 1.4 * hash2(n, 3, 1), side = good ? 0.02 : (hash2(n, 4, 1) - 0.5) * 1.6, hand = by.anim && by.near && u < 2.85; this.bowl = u;
      if (hand) { const r = by.anim.cur.rh, c = Math.cos(by.yaw), s = Math.sin(by.yaw), k = by.look.h, x = r.x * k, z = (r.z - 0.03) * k; this.ball.position.set(by.pos.x + x * c + z * s, Y + (r.y - 0.06) * k, by.pos.z - x * s + z * c); this.ball.visible = u > 0.4; if (u > 0.4 && u < 0.45) this.done = -1; }
      else { const w = sat((u - 2.85) / 3.3), e = 1 - (1 - w) * (1 - w), a = -2.95 + (to + 2.95) * e, [x, z] = strip(a, side * e + 0.1 * (1 - e)); this.ball.position.set(x, Y + 0.055 + 0.34 * Math.max(0, 1 - w * 9), z); this.ball.rotation.set(0, 0, -a * 18); this.ball.visible = u >= 2.85; if (u >= 3.2 && u < 3.6 && this.rolled !== n) { this.rolled = n; say('court_bowl', _p.set(x, Y, z), 0.8); } if (w >= 1 && this.done !== n) { this.done = n; if (good && u < 7) { this.cheer = 2.4; this.cheers = (this.cheers || 0) + 1; const [cx, cz] = strip(1, 1.9); say('court_cheer', _p.set(cx, Y + 1.5, cz), 1); } } }
    }
    /* the children are heard, and the pan */
    if ((this.kid = (this.kid ?? 2) - dt) < 0) { this.kid = 2.4 + 5 * Math.random(); const c = this.kids[Math.floor(Math.random() * this.kids.length)]; if (c && c.there && c.does === 'run' && !c.hide) say('court_child', c.pos, 0.8); }
    if (this.cook && this.cook.there && !this.cook.hide && (this.pan = (this.pan ?? 1) - dt) < 0) { this.pan = 2.6 + 2 * Math.random(); say('court_pan', _p.set(STAND.x - 0.45, Y + 1, STAND.z), 0.5); }
    this.cloths.update(washing(hour)); this.flock.update(dt, within(hour, 6.2, 19.5), hour, leap); this.dog.update(dt, true, hour, leap);
  }
}
const _r = { x: 0, z: 0, yaw: 0, off: false };
