/* global THREE */
/* The street of the drowned town (Session 3825). It was the one way home from the tower while the dead stood thick on the straight line to the ship; since
   Session 3969 they come after you instead (world/sea-dead-chase.js), and it is a way among others, the longest. To the left of the broken bridge it lies open between the roofs of the old merchants' houses, the tallest in the town, whose ridges are the only ones the sea has not
   closed over. It goes out to the town's far end, round the last house, and leaves nothing but the swell between you and your ship's lamp.
     Numbers are the town's own: `u` down the slide, `v` across it (world/seatown.js, whose helpers these houses are built with: `T`). `mid(u)` is the street's
   middle and `wide(u)` its half. Two roofs lie fallen in it as ramps (`RAMPS`): whoever skates up one is thrown from its lip. One house stands in its middle
   (`ISLE`), to be passed on either hand. The left row has one hole (`HOLE`): sooner home. `LIES` and `SLEEP` are where the dead of the town lie; `HOST`, where the crowd rises that goes to the bell (world/sea-dead-lure.js).
     What says where the street is, by day and by night: white water, breaking along the foot of every roof (`foam`). First guesses, all of them */
import { SURF } from './kit.js';
import { G, say } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { footing, ROOFS } from './seatown-roofs.js';
import { rng, clamp, lerp, smooth } from '../core/util.js';

export const LANE = { from: 14, to: 141 }, HOLE = [58, 69], ISLE = 82;
export const mid = (u) => 55 + 5.5 * Math.sin((u - LANE.from) / (LANE.to - LANE.from) * Math.PI * 2), wide = (u) => 6.6 + 3.6 * Math.exp(-(((u - ISLE) / 9) ** 2));
/* where each begins, how long it is, how far off the street's middle, its half width, and how high its lip stands */
export const RAMPS = [{ u: 38, l: 7.5, off: -1.6, w: 3.6, h: 1.75 }, { u: 108, l: 7.5, off: 1.8, w: 3.6, h: 1.75 }];
/* round the end: the way a check goes, [u, v] */
export const HOME = (() => { const w = []; for (let u = 16; u <= 126; u += 8) w.push([u, mid(u) + (Math.abs(u - ISLE) < 9 ? -5.6 : 0)]); return [...w, [133, 59], [135, 71], [126, 88]]; })();
/* six lie here and there in the town and past it, up with the others as one climbs; and four on the bottom, who wake when one goes over them (world/sea-dead-chase.js) */
export const LIES = [[14, 88], [-24, 74], [24, 44], [46, 74], [64, 50], [92, 62]], SLEEP = [[8, 62], [34, 56], [72, 58], [104, 50]];
/* where the crowd rises that goes to the bell, and to nothing else: thick between the tower and the ship, and some way in behind the left row */
export const HOST = (() => {
  const R = rng('sea:town:host'), out = [], put = (u, v, gap) => { if (out.every((q) => Math.hypot(q[0] - u, q[1] - v) > gap)) out.push([u, v]); };
  for (let i = 0; i < 4000 && out.length < 150; i++) { const v = lerp(71, 164, R() ** 1.35), c = -1.5 - 13.5 * (v - 31) / 189; put(c + R.range(-13, 10), v, 2.7); }
  for (let i = 0; i < 600 && out.length < 190; i++) { const u = R.range(12, 88), v = R.range(84, 128); if (v < 88 + (126 - u) * 0.936 - 24) put(u, v, 4.5); } return out;   /* (well inside the way home from the street's end) */
})();

const houses = [], spots = [];
/* one of them: its middle, half its ridge, half its width, the ridge's height over the sea, its roof's rise, its turn */
function tall(T, M, Z, R, u, v, ha, hb, top, rise, turn, gone, o = {}) {
  const [x, z] = T.at(u, v), y = Math.max(-25, (Math.hypot(u - 28, v) < 100 ? T.lowest(u, v, 3.4) : -24) - 0.3), h = top - rise - y, P = new T.Put(M, Z, x, y, z, turn, o.lean ?? R.range(0.004, 0.018)), wall = R.pick([0xc3b79c, 0xb4ab95, 0xa99f8a, 0xbba68a]), tile = R.pick([0xb0613f, 0xa45a3d, 0xb97048, 0x74828a, 0x68767f]);
  P.box(0, h / 2, 0, ha, h / 2, hb, wall, R() < 0.4 ? SURF.stone : SURF.plaster, { skip: 3, jit: 0.04 }); T.ends(P, ha, hb, h, rise, wall); T.roof(P, R, ha, hb, h, rise, tile, gone, 0.12, false); footing(P, Z, ha, hb, h, rise); /* and stood on: world/seatown-roofs.js (Session 3944) */
  /* its stepped gables, which are what stands out of the water longest */
  P.draw((K) => { K.ink(0x9b927f, SURF.block, 0.08); const n = 5; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, w = hb * (1 - k) + 0.1; for (const t of i === n - 1 ? [0] : [-1, 1]) K.box(s * (ha + 0.05), h + rise * k + 0.28, t * w, 0.2, rise / n / 2 + 0.3, i === n - 1 ? 0.55 : hb / n / 2 + 0.16); } });
  /* rows of windows, going down out of sight */
  for (let hh = h - 1.4; hh > Math.max(0.8, h - 9); hh -= 2.7) for (const s of [-1, 1]) for (const b of [-0.5, 0.5]) { P.box(s * (ha + 0.05), hh, b * hb, 0.05, 0.75, 0.55, 0x9a8f79, SURF.block, { solid: false }); P.box(s * (ha + 0.09), hh, b * hb, 0.05, 0.62, 0.42, 0x1f2a2b, SURF.plain, { solid: false }); }
  if (o.stack) { const a = -Math.sign(o.stack) * ha * 0.55, t = -y + Math.abs(o.stack); P.box(a, (h + t) / 2, 0.2, 0.5, (t - h) / 2, 0.62, 0x8d5a45, SURF.block); P.box(a, t + 0.06, 0.2, 0.62, 0.1, 0.74, 0x9b927f, SURF.block, { solid: false }); for (const q of [-0.28, 0.28]) P.box(a, t + 0.4, 0.2 + q, 0.14, 0.28, 0.14, 0xa45a3d, SURF.plain, { solid: false }); }
  /* where the sea cuts it: half its length and half its width there */
  const k = clamp((-y - h) / rise, 0, 0.95), c = P.w(0, 0, -y); houses.push({ x: c[0], z: c[1], yaw: P.yaw, ha: ha + 0.3, hb: hb * (1 - k) + 0.15 });
}
/* a roof that came down whole into the street and lies on what is under it, one long edge in the water */
function ramp(T, M, Z, R, q) {
  const e = 0.01, dir = Math.atan2(mid(q.u + e) - mid(q.u), e), v = mid(q.u + q.l / 2) + q.off, [x, z] = T.at(q.u + q.l / 2, v), P = new T.Put(M, Z, x, 0, z, -dir), a = q.l / 2, lo = -0.55, y = (t) => lerp(lo, q.h, t);
  P.draw((K) => {
    const n = 7, m = 8, S = 0.16; K.ink(0x7a4632, SURF.stone, 0.1).quad([-a, lo - 0.04, q.w], [a, q.h - 0.04, q.w], [a, q.h - 0.04, -q.w], [-a, lo - 0.04, -q.w]); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t0 = i / n, t1 = (i + 1) / n, a0 = lerp(-a, a, t0), a1 = lerp(-a, a, t1) + 0.1, b0 = lerp(-q.w, q.w, j / m), b1 = lerp(-q.w, q.w, (j + 1) / m), d = R.range(0, 0.035); K.ink(0xa45a3d, SURF.stone, 0.2); K.quad([a0, y(t0) + d + 0.05, b1], [a1, y(t1) + d, b1], [a1, y(t1) + d, b0], [a0, y(t0) + d + 0.05, b0], 0.8, 0.8, 1.05, 1.05); }
    K.ink(0x5a4833, SURF.wood, 0.1); for (const s of [-1, 1]) K.quad([-a, lo - S, s * q.w], [a, q.h - S, s * q.w], [a, q.h, s * q.w], [-a, lo, s * q.w]); K.quad([a, q.h - S, -q.w], [a, q.h - S, q.w], [a, q.h, q.w], [a, q.h, -q.w]);
    for (let j = 0; j <= 4; j++) { const b = lerp(-q.w + 0.2, q.w - 0.2, j / 4); K.box(a - 0.25, q.h - 0.42, b, 0.5, 0.11, 0.09); K.box(a - 0.8, (q.h - 0.5) / 2 - 1.2, b, 0.11, (q.h - 0.5) / 2 + 1.2, 0.11); }
  });
  const f = Z.floor(x, z, a + 0.05, q.w, P.yaw, (lx) => y(clamp((lx + a) / (2 * a), 0, 1))), [bx, bz] = P.w(a - 0.7, 0); Z.box(bx, bz, 0.3, q.w - 0.1, P.yaw, -2.5, q.h - 0.7);
  spots.push({ ...q, x, z, a, c: P.c, s: P.s, f, slope: (q.h - lo) / q.l }); houses.push({ x: P.w(0.7, 0)[0], z: P.w(0.7, 0)[1], yaw: P.yaw, ha: a - 1.2, hb: q.w + 0.05 });
}

export const Lane = {
  houses, ramps: spots, on: -1,
  /* its houses, with the town's (`buildTown`): `M` what stands in the water, `Z` the town's own solids */
  build(T, M, Z) {
    houses.length = spots.length = ROOFS.length = 0; const R = rng('sea:town:lane'), step = 10.4; let i = 0;
    for (let u = 18; u < 141; u += step, i++) for (const s of [-1, 1]) {
      if (s > 0 && (u > 124 || (u > HOLE[0] - 4 && u < HOLE[1] + 3))) continue; const ha = R.range(5, 6.6), top = i % 3 === 1 ? R.range(2.6, 3.3) : R.range(1.3, 2.2), lean = Math.atan2(mid(u + 1) - mid(u - 1), 2);
      tall(T, M, Z, R, u + R.range(-0.5, 0.5), mid(u) + s * (wide(u) + ha), ha, R.range(3.7, 4.4), top, R.range(3.6, 4.4), Math.PI / 2 - lean + R.range(-0.08, 0.08), R() < 0.3 ? 0.4 : 0.05, { stack: i % 3 === 1 ? s * 4.6 : i % 3 === 2 && s > 0 ? -3.6 : 0 });
    }
    tall(T, M, Z, R, ISLE, mid(ISLE), 4.6, 2.5, 2.4, 3.4, 0.04, 0.3, { stack: 4.4 });
    /* the last: it stands across the street's end and turns you for home */
    tall(T, M, Z, R, 148.5, 54, 6.2, 4.4, 3.4, 4.4, Math.PI / 2, 0.05, { stack: 6.2 }); tall(T, M, Z, R, 150, 68.5, 5.6, 4, 1.9, 4, Math.PI / 2 + 0.25, 0.4);
    for (const q of RAMPS) ramp(T, M, Z, R, q);
  },
  /* white water along the foot of each roof, coming and going; drawn over the sea (render/water.js) */
  foam() {
    const P = [], A = [], I = []; for (const h of houses) {
      if (h.round) { const n = h.round.length; let run = (h.x * 7.3 + h.z * 3.1) % 50; for (let i = 0; i < n; i++) { const p = h.round[i], q = h.round[(i + 1) % n], k = P.length / 3, o = (e) => { const l = Math.hypot(e[0] - h.x, e[1] - h.z), f = 1 + 2.3 / l; return [h.x + (e[0] - h.x) * f, h.z + (e[1] - h.z) * f]; }, l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (const [e, d, w] of [[p, 0, 0], [q, 0, l], [o(q), 1, l], [o(p), 1, 0]]) { P.push(e[0], 0.05, e[1]); A.push(d, run + w); } run += l; I.push(k, k + 2, k + 1, k, k + 3, k + 2); } continue; }   /* a rock's (world/seatown-ring.js) */
      const c = Math.cos(h.yaw), s = Math.sin(h.yaw), n = 0, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], O = 2.3, w = (a, b) => [h.x + a * c + b * s, h.z - a * s + b * c]; let run = (h.x * 7.3 + h.z * 3.1) % 50;
      for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], l = (p[0] === q[0] ? h.hb : h.ha) * 2, k = P.length / 3; for (const [e, d] of [[p, 0], [q, 0], [q, O], [p, O]]) { const [x, z] = w(e[0] * (h.ha + d), e[1] * (h.hb + d)); P.push(x, 0.05, z); A.push(d / O, run + (e === q ? l : 0)); } run += l; I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight, noiseTex: U.noiseTex },
      vertexShader: 'attribute vec2 aF; varying vec2 vF; varying vec3 vP; void main() { vF = aF; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uNight; uniform sampler2D noiseTex; varying vec2 vF; varying vec3 vP;
        void main() { float d = clamp(vF.x, 0.0, 1.0), surge = 0.5 + 0.5 * sin(uTime * 1.15 + vF.y * 0.11 + vP.x * 0.05); float n = texture2D(noiseTex, vP.xz * 0.19 + vec2(uTime * 0.02, -uTime * 0.014)).r, f = texture2D(noiseTex, vP.xz * 0.61 - uTime * 0.03).g;
          float edge = 0.16 + 0.55 * surge + (n - 0.5) * 0.9, a = 1.0 - smoothstep(edge - 0.35, edge, d); float g_ = texture2D(noiseTex, vP.xz * 1.7 + uTime * 0.05).r; a *= smoothstep(0.38, 0.66, 0.6 * f + 0.4 * g_ + 0.3 * (1.0 - d) * (0.4 + 0.6 * surge)); a = max(a, (1.0 - smoothstep(0.02, 0.05 + 0.08 * g_, d)) * 0.85) * (1.0 - smoothstep(0.86, 1.0, d));
          gl_FragColor = vec4(vec3(0.86, 0.94, 0.96) * mix(1.0, 0.2, uNight), a * 0.92); }` }));
    m.renderOrder = 7; m.name = 'sea:town:foam'; m.frustumCulled = false; return m;
  },
  /* the ramps' throw, and a wave that breaks on a roof near you */
  update(dt) {
    const p = G.player; if (p.zone !== 'sea') return; let on = -1;
    if (p.icy && !p.dead) spots.forEach((q, i) => {
      const dx = p.pos.x - q.x, dz = p.pos.z - q.z, a = dx * q.c - dz * q.s, b = dx * q.s + dz * q.c, up = p.vel.x * q.c - p.vel.z * q.s; if (Math.abs(b) > q.w + 0.2 || Math.abs(a) > q.a + 1.2 || p.pos.y < 0.2 || p.pos.y > q.h + 0.4) return; on = i;
      if (p.grounded && a > q.a - 0.75 - up * dt && up > 7) { p.vel.y = up * q.slope * 0.8 + 1.6; p.grounded = false; p.airT = 0; p.glue = false; if (p.skate) p.skate.flung = true; G.schoolsOf?.rooster(p, 26, 1.3); G.sound?.play('skate_push', { vol: 0.9, pitch: 0.8, at: p.pos }); }
    });
    if (p.icy && !p.grounded && Math.hypot(p.pos.x, p.pos.z) < 60) p.softFall = true;   /* off the bridge's end the wave takes you: the first step on this costs nothing */
    this.on = on; if (G.noDraw || !G.fx) return;
    if ((this.t = (this.t || 0) - dt) > 0) return; this.t = 0.12; const h = houses[Math.floor(Math.random() * houses.length)], d = Math.hypot(h.x - p.pos.x, h.z - p.pos.z); if (d > 75) return;
    const e = Math.random() < 0.5, s = Math.random() < 0.5 ? 1 : -1, c = Math.cos(h.yaw), sn = Math.sin(h.yaw), t = Math.random() * 2 - 1, k = 0.6 + Math.random() * 0.8; for (let i = 0; i < 16; i++) { const j = t + (Math.random() - 0.5) * 0.35, a = e ? s * h.ha : j * h.ha, b = e ? j * h.hb : s * h.hb, oa = e ? s : 0, ob = e ? 0 : s, v = 0.5 + Math.random(); G.fx.soft.emit(h.x + a * c + b * sn, 0.1, h.z - a * sn + b * c, (oa * c + ob * sn) * v, (1.4 + Math.random() * 2.6) * k, (-oa * sn + ob * c) * v, 0.6 + Math.random() * 0.4, 0.05 + Math.random() * 0.08, 0.9, 0.96, 0.98, 0.6, 9, 0.6, 0.1); }
    if (d < 30 && Math.random() < 0.25) say('step_water', p.pos, 0.35);
  },
};
G.lane = Lane;
