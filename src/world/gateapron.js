/* global THREE */
/* The railing round the Wind gate's stone platform, which the Sky Leviathan's wind tears off (Session 4003). Michael, 28 Dec 2026, having fought it: "This is great, but I
   don't feel like you can get blown off? the railings would always keep you on the platform."

   It is twenty-three LENGTHS of about three metres (`CARVED.apron`, laid by world/oldgate.js and drawn here), each of them one of four things:
     whole    solid, and holds a body                          loose   it held somebody through a breath: askew, still solid, and the next breath has it
     going    it shakes for `SHAKE` seconds, still solid       gone    not solid; its foot is left, broken, with a light along it, and the stump of each post
   A breath (`breath`) takes those it blows toward, from the middle of its lane outward, as its front comes to them. One that somebody stands against as it comes is loosened
   and not taken, but in the last stage: what holds you once does not hold you twice. As it rises from a fall (`stage`) its sails throw off more, so that whoever meets few of
   its breaths comes to the same bare edge. A post stands while a length on either side of it does.
   A fight begun again has them all back (`mend`). When it dies, what is gone is gone for good (`keep`: the world's flag `gate_rails`, a bit for each length).
   What is solid is changed by the fight's own steps (`step`). What flies is only drawn, and is worked out from the time it went. */
import { G, say } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { glowMesher, glowMesh } from './glow.js';
import { CARVED, OLDGATE } from './oldgate.js';
import { CUT, Code, rod, sweep, windStone } from './gatecut.js';

const PALE = 0x92938f, BONE = 0xa9a69c, TAU = Math.PI * 2, FL = OLDGATE.floor, FLAG = 'gate_rails', BOSS = 'leviathan:0';
const lerp = (a, b, t) => a + (b - a) * t, frac = (v) => v - Math.floor(v), roll = (n) => frac(Math.sin(n * 91.7 + 2.3) * 43758.5453), sat = (v) => Math.min(1, Math.max(0, v)), path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const SHAKE = 0.32, QUOTA = [0, 9, 16, 21] /* of the 23, how many are gone at the least once it has risen from its first fall, its second, its third */, TAKES = [6, 7, 9];

/* a balustrade from a to b: a foot, a rail with the writing in it, and bars between that lean and cross as grass does. `from`: how far along its writing begins */
export function balustrade(M, C, [ax, az, bx, bz, y0, y1], from = 0, seed) {
  const len = Math.hypot(bx - ax, bz - az), al = Math.abs(bx - ax) > Math.abs(bz - az), F = (t, y, d) => [lerp(ax, bx, t) + (al ? 0 : d), lerp(y0, y1, t) + y, lerp(az, bz, t) + (al ? d : 0)], side = al ? [0, 0, 1] : [1, 0, 0], P = (y) => path(1, (t) => F(t, y, 0)), T = al ? Math.sign(bx - ax) : -Math.sign(bz - az);
  sweep(M, P(0), [0, 1, 0], [[-0.22, -0.4, 0.5], [-0.22, 0.12], [-0.13, 0.2], [0.13, 0.2], [0.22, 0.12], [0.22, -0.4, 0.5]], PALE, { ends: true }); sweep(M, P(0.62), [0, 1, 0], [[-0.09, 0, 0.5], [-0.12, 0.05, 0.3], [-0.12, 0.24, 0.3], [-0.24, 0.29, 0.8], [-0.24, 0.35], [-0.12, 0.41], [0.12, 0.41], [0.24, 0.35], [0.24, 0.29, 0.8], [0.12, 0.24, 0.3], [0.12, 0.05, 0.3], [0.09, 0, 0.5]], BONE, { ends: true, closed: true });
  if (C) for (const e of [-1, 1]) C.run((s, w) => F(e * T > 0 ? s / len : 1 - s / len, 0.765 + w * 0.085, e * 0.125), 0, len, 0.085, 0.17, 1.15, { step: 50, ...(seed === undefined ? {} : { from: e * T > 0 ? from : 60 - from, seed: seed + e }) });
  const n = Math.max(2, Math.round(len / 0.62)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t0 = (i + 0.5) / n, w = e * 0.5 / n; sweep(M, path(5, (t) => F(Math.min(1, Math.max(0, t0 + w * Math.sin((t - 0.5) * Math.PI))), 0.16 + t * 0.5, e * 0.03)), side, [[-0.035, -0.03, 0.7], [-0.035, 0.03], [0.035, 0.03], [0.035, -0.03, 0.7]], PALE, { closed: true }); }
}
export const post = (M, x, y, z) => M.ink(BONE, CUT, 0.05).box(x, y + 0.5, z, 0.24, 0.62, 0.24, 0, 0.7).box(x, y + 1.12, z, 0.29, 0.05, 0.29, 0, 0.8).drum(x, y + 1.17, z, 0.16, 0.02, 0.32, 8, false);
/* a lamp on it: a seed of the gate's light, held by two hoops and touching neither */
export function lampOf(M, W, x, y, z) { W.at(0, 0, 0); W.glow(1.5).drum(x, y + 0.3, z, 0.02, 0.12, 0.17, 6, false).drum(x, y + 0.47, z, 0.12, 0.02, 0.24, 6, false); for (const e of [[1, 0], [0, 1]]) sweep(M, path(12, (t) => [x + e[0] * Math.cos(t * TAU) * 0.25, y + 0.42 + Math.sin(t * TAU) * 0.36, z + e[1] * Math.cos(t * TAU) * 0.25]).slice(0, 12), [e[1], 0, e[0]], rod(0.035, 4), BONE, { loop: true, closed: true }); }

// ---- the lengths. `L`: { a, b, x, z, h (half its length), al (it runs along x), nx, nz (out over the hall), solid, lamp, st, at, wx, wz }
const L = [], POSTS = [];   /* a post: { x, z, of: [the lengths it ends] } */
const WHOLE = 0, LOOSE = 1, GOING = 2, GONE = 3;
let drawn = null, dirty = true;
for (const f of CARVED.apron) lay(f);   /* (this file comes after the hall is built, or before it: either way `lay` is asked once for each side) */
function lay({ ax, az, bx, bz, parts }) {
  const n = parts.length, al = Math.abs(bx - ax) > Math.abs(bz - az), nx = al ? 0 : Math.sign(ax), nz = al ? 1 : 0, first = L.length;
  parts.forEach((q, i) => { const a = [lerp(ax, bx, i / n), lerp(az, bz, i / n)], b = [lerp(ax, bx, (i + 1) / n), lerp(az, bz, (i + 1) / n)]; L.push({ a, b, x: q.x, z: q.z, h: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, al, nx, nz, box: q.box, lamp: q.lamp, bulb: null, st: WHOLE, at: 0, wx: nx, wz: nz, from: i * 3 }); });
  for (let i = 0; i <= n; i++) { const t = Math.min(1 - 0.3 / 16, Math.max(0.3 / 16, i / n)); POSTS.push({ x: lerp(ax, bx, t), z: lerp(az, bz, t), of: [i ? first + i - 1 : -1, i < n ? first + i : -1].filter((k) => k >= 0) }); }
}
const solid = (l, on) => { l.box.dead = !on; if (l.bulb) l.bulb.dead = !on || l.st === LOOSE; };
function put(l, st, at = -99) { l.st = st; l.at = at; solid(l, st !== GONE); dirty = true; }
const left = () => L.reduce((n, l) => n + (l.st < GOING ? 1 : 0), 0);

export const Apron = {
  L, get size() { return L.length; }, whole: left,
  /* the wind has begun: `w` is its lane ({ way, x, z, dx, dz }), `n` how often its maker has fallen, `front` how fast it comes */
  breath(w, n, front, who = null) {
    const fx = w.dx * w.way, fz = w.dz * w.way, list = [];
    L.forEach((l) => { if (l.st >= GOING || l.nx * fx + l.nz * fz < 0.3) return; const ax = l.x - w.x, az = l.z - w.z, far = ax * w.dx + az * w.dz, s = Math.abs(ax * w.dz - az * w.dx); if (s > 9.5 || (w.way > 0 ? far < 0 : far < -10)) return; list.push([s, l, Math.max(0, far)]); });
    list.sort((p, q) => p[0] - q[0]); list.slice(0, TAKES[Math.min(n, 2)]).forEach(([, l, far], i) => {
      /* one that somebody is against holds them this once */
      if (n < 2 && l.st === WHOLE && who && Math.abs((who.pos.x - l.x) * l.nx + (who.pos.z - l.z) * l.nz) < 1.6 && Math.abs(l.al ? who.pos.x - l.x : who.pos.z - l.z) < l.h + 0.7 && Math.abs(who.pos.y) < 1) { put(l, LOOSE, G.t + 0.4); say('lv_stone', at_(l), 0.6); return; }
      put(l, GOING, G.t + (w.way > 0 ? far / front : 0.2) + SHAKE + i * 0.09); l.wx = fx * 0.8 + l.nx * 0.5; l.wz = fz * 0.8 + l.nz * 0.5; });
  },
  /* it is up from a fall, the `n`th: no fewer than so many are gone. `x, z`: where it rose from. `now`: for a link that begins there, with nothing to be seen going */
  stage(n, o, now = false) {
    const go = QUOTA[Math.min(n, 3)] - (L.length - left()); if (go <= 0) return;
    /* what is left at the last is not one by one all round, but here and there two together */
    L.filter((l) => l.st < GOING).map((l) => [now ? roll(L.indexOf(l) * 1.7) : Math.hypot(l.x - o.x, l.z - o.z), l]).sort((p, q) => p[0] - q[0]).slice(0, go).forEach(([, l], i) => { if (now) put(l, GONE); else { put(l, GOING, G.t + SHAKE + i * 0.08); l.wx = l.nx; l.wz = l.nz; } });
  },
  step() { for (const l of L) if (l.st === GOING && G.t >= l.at) { l.st = GONE; solid(l, false); dirty = true; say('lv_rail', at_(l), 0.9); G.cam?.shake(0.12); if (!G.noDraw && G.fx) for (let i = 0; i < 16; i++) G.fx.soft.emit(l.x + (l.al ? rnd(l.h) : 0), 0.1 + Math.random(), l.z + (l.al ? 0 : rnd(l.h)), l.wx * (3 + rnd(3)), 0.6 + rnd(1.2), l.wz * (3 + rnd(3)), 0.8, 0.35, 0.62, 0.62, 0.62, 0.35, 0, 1.4, 1.2); } },
  /* the hall's wind goes out where the railing was: grit and dust along the stone and over the edge, while anybody is near enough to see it */
  draught(dt) { const p = G.player, F = G.fx; if (!F || !p || Math.abs(p.pos.y) > 12 || p.pos.z > -120) return; for (const l of L) if (l.st === GONE && Math.random() < dt * 5) { const u = rnd(l.h), k = 1 + Math.random() * 2; F.soft.emit(l.x - l.nx * k + (l.al ? u : 0), 0.05 + Math.random() * 0.25, l.z - l.nz * k + (l.al ? 0 : u), l.nx * 4.5 + rnd(0.6), 0.1, l.nz * 4.5 + rnd(0.6), 1.1, 0.12, 0.8, 0.84, 0.9, 0.22, 0, 0.7, 0.3); } },
  /* every frame, from world/gatewind.js */
  tick() { Apron.step(); if (!G.noDraw && drawn) { Apron.fly(); Apron.draught(G.dt || 1 / 60); } },
  mend() { for (const l of L) if (l.st) put(l, WHOLE); },
  /* its end: whatever had come loose goes too, and it is written down */
  keep() { let m = 0; L.forEach((l, i) => { if (l.st === LOOSE) put(l, GOING, G.t + 0.6 + i * 0.05); if (l.st >= GOING) m |= 1 << i; }); setFlag(FLAG, m); },
  /* as the world's row has it: whole while its maker lives, and as that fight left it afterwards */
  sync() { if (G.foes && G.foes.some((f) => f.id === BOSS && !f.dead && f.ai === 'fight')) return; const m = S.w.dead[BOSS] ? S.w.flags[FLAG] | 0 : 0; L.forEach((l, i) => { const on = m >> i & 1; if (on ? l.st < GOING : l.st !== WHOLE) put(l, on ? GONE : WHOLE); }); },
  raise,
};
const _p = new THREE.Vector3(), at_ = (l) => _p.set(l.x, 0.8, l.z), rnd = (a) => (Math.random() * 2 - 1) * a;
G.apron = Apron; G.on('foes', () => Apron.sync());

// ---- drawn: each length whole, each broken, each post and each stump are a run of corners of one mesh; which of them are drawn is its index
function raise(group) {
  if (!L.length) for (const f of CARVED.apron) lay(f);
  const M = new Mesher(4003), W = glowMesher(4004), C = new Code(), Z = Zones.gate, runs = []; M.at(0, 0, 0); W.at(0, 0, 0);
  const run = (show, draw) => { const a = [M.size, W.size, C.ix.length]; draw(); runs.push({ show, r: [[a[0], M.size], [a[1], W.size], [a[2], C.ix.length]] }); };
  L.forEach((l, i) => {
    run(() => l.st === WHOLE || (l.st === GOING && !l.loose), () => { balustrade(M, C, [...l.a, ...l.b, 0, 0], l.from, 7 + (i % 5) * 9); if (l.lamp) lampOf(M, W, l.x, 1.5, l.z); });
    /* what is left of it: its foot, bitten into, and a thin light along the break */
    run(() => l.st === GONE, () => { const n = 7, w = l.h / n; M.ink(PALE, SURF.block, 0.1); for (let j = 0; j < n; j++) { const s = (j + 0.5) / n * 2 - 1, r = roll(i * 13 + j), h = 0.02 + 0.13 * r * r, d = (r - 0.62) * 0.16; M.box(l.al ? l.x + s * l.h : l.x + l.nx * d, h - 0.2, l.al ? l.z + l.nz * d : l.z + s * l.h, l.al ? w * 0.98 : 0.13 + 0.08 * r, 0.2, l.al ? 0.13 + 0.08 * r : w * 0.98, (roll(i + j * 7) - 0.5) * 0.16, 0.8); }
      /* the break itself is lit, on the side that is seen from the stone: ragged along its top */
      W.at(0, 0, 0); for (let j = 0; j < 12; j++) { const s = (j + 0.5) / 12 * 2 - 1, h = 0.05 + 0.1 * roll(i * 5 + j * 3), o = 0.235; W.glow(0.9 + 0.7 * roll(j + i)).box(l.al ? l.x + s * l.h : l.x - l.nx * o, h / 2, l.al ? l.z - l.nz * o : l.z + s * l.h, l.al ? l.h / 12 * 0.8 : 0.012, h / 2, l.al ? 0.012 : l.h / 12 * 0.8); }
      C.thread((s, q) => { const u = s / (2 * l.h), o = 0.27 + q * 0.06 + 0.03 * Math.sin(s * 5 + i) + 0.06; return [l.al ? lerp(l.a[0], l.b[0], u) : l.x - l.nx * o, 0.03, l.al ? l.z - l.nz * o : lerp(l.a[1], l.b[1], u)]; }, 0, 2 * l.h, 0.06, 2.2, { step: 0.3 }); });
    if (l.lamp) { l.bulb = Z.circle(l.x, l.z, 0.26, 0.9, 2.3); solid(l, l.st !== GONE); }
  });
  POSTS.forEach((p, i) => {
    run(() => p.of.some((k) => L[k].st < GONE), () => post(M, p.x, 0, p.z));
    run(() => p.of.every((k) => L[k].st === GONE), () => { const h = 0.3 + 0.16 * roll(i); M.ink(BONE, CUT, 0.05).box(p.x, h / 2 - 0.1, p.z, 0.24, h / 2 + 0.1, 0.24, 0, 0.7); for (const [a, b, k] of [[1, 1, 0.2], [-1, 1, 0.04], [1, -1, 0.09], [-1, -1, 0.14]]) M.box(p.x + a * 0.12, h + k / 2, p.z + b * 0.12, 0.11, k / 2 + 0.01, 0.11, roll(i + a + b * 3) * 0.3, 0.85); W.at(0, 0, 0); W.glow(1.5).box(p.x, h + 0.02, p.z, 0.2, 0.02, 0.2); W.glow(1.3).box(p.x + 0.02, h + 0.05, p.z - 0.02, 0.05, 0.08, 0.05); });
  });
  const meshes = [M.mesh('gate:apron'), glowMesh(W, 'gate:apron-glow'), C.mesh('gate:apron-code')]; meshes[0].material = windStone(); meshes[0].castShadow = false;
  const ix = meshes.map((m, k) => { m.frustumCulled = false; group.add(m); const g = m.geometry, own = k === 2 ? Uint32Array.from(g.index.array) : null, n = own ? own.length : g.attributes.position.count, a = new THREE.BufferAttribute(new Uint32Array(n), 1); g.setIndex(a); return { g, own, a }; });
  const pieces = flying(group);
  drawn = () => { dirty = false; ix.forEach((q, k) => { let n = 0; for (const r of runs) if (r.show()) for (let i = r.r[k][0]; i < r.r[k][1]; i++) q.a.array[n++] = q.own ? q.own[i] : i; q.a.needsUpdate = true; q.g.setDrawRange(0, n); }); };
  drawn();
  group.add(pieces);
}
/* what has come away: three metres of railing as three pieces, the head of a post, and rubble, each one thrown from the place it stood in. Two draws, and nothing in them when nothing flies */
const PER = 3, BITS = 7, MOST = 12;
function flying(group) {
  const M = new Mesher(4005), R = new Mesher(4006), root = new THREE.Group(); M.at(0, 0, 0); balustrade(M, null, [-0.5, 0, 0.5, 0, -0.55, -0.55]); R.at(0, 0, 0); R.ink(BONE, CUT, 0.08).box(0, 0, 0, 0.5, 0.42, 0.46, 0.3, 0.6).box(0.22, 0.2, 0.1, 0.32, 0.38, 0.3, 0.9, 0.7);
  const make = (m, n, name) => { const g = m.mesh(name).geometry, q = new THREE.InstancedMesh(g, windStone(), n); q.name = name; q.frustumCulled = false; q.castShadow = false; q.count = 0; root.add(q); return q; }, A = make(M, MOST * PER, 'gate:apron-lengths'), B = make(R, MOST * BITS, 'gate:apron-rubble');
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), ax = new THREE.Vector3(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const lie = (I, n, l, i, u, y, t, r, k) => {   /* `u`: where along its length it stood; `r`: its own number; t: seconds since it went, or less than nothing while it shakes */
    p.set(l.x + (l.al ? u : 0), y, l.z + (l.al ? 0 : u)); q0.setFromAxisAngle(up, l.al ? 0 : Math.PI / 2); ax.set(roll(r) - 0.5, roll(r + 1) - 0.5, roll(r + 2) - 0.5).normalize();
    if (t > 0) { const v = 5 + 5 * roll(r + 3), w = 1 - Math.exp(-2.2 * t), g = 7.5 * t * t; p.x += (l.wx * v + (roll(r + 4) - 0.5) * 3) * (t * 0.7 + w * 0.6); p.z += (l.wz * v + (roll(r + 5) - 0.5) * 3) * (t * 0.7 + w * 0.6); p.y += (2.2 + 3 * roll(r + 6)) * t - g; q0.premultiply(q.setFromAxisAngle(ax, t * (2.5 + 5 * roll(r + 7)))); }
    else { const j = l.st === LOOSE ? 0.05 + 0.1 * roll(r + 8) : 0.02, b = l.st === LOOSE ? 0 : 1; p.x += l.nx * j + b * 0.03 * Math.sin(G.t * 71 + r); p.z += l.nz * j + b * 0.03 * Math.sin(G.t * 83 + r * 2); q0.multiply(q.setFromAxisAngle(ax, j * 0.9 + b * 0.03 * Math.sin(G.t * 64 + r * 3))); }
    if (p.y < FL - 1) return n; m.compose(p, q0, s.setScalar(k)); I.setMatrixAt(n, m); return n + 1;
  };
  Apron.fly = () => {
    let a = 0, b = 0; for (const [i, l] of L.entries()) { const t = l.st === LOOSE ? -0.01 : G.t - l.at, loose = l.st === LOOSE || (l.st >= GOING && t > -SHAKE); if (loose !== !!l.loose) { l.loose = loose; dirty = true; } if (!loose || t > 4) continue; const w = l.h * 2 / PER;
      for (let k = 0; k < PER && a < MOST * PER; k++) a = lie(A, a, l, i, (k + 0.5) * w - l.h, 0.55, t, i * 31 + k * 11, w); if (t > 0) for (let k = 0; k < BITS && b < MOST * BITS; k++) b = lie(B, b, l, i, (k + 0.5) / BITS * 2 * l.h - l.h, 0.4 + 0.5 * roll(k + i), t, i * 17 + k * 23 + 5, 0.16 + 0.34 * roll(i * 3 + k * 5)); }
    for (const [I, n] of [[A, a], [B, b]]) { if (n || I.count) I.instanceMatrix.needsUpdate = true; I.count = n; }
    if (dirty) drawn();
  };
  return root;
}
