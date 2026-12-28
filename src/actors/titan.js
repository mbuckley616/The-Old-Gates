/* global THREE */
// A giant sixteen and a half times the size of the stone giant (Session 3981), on its test links and nowhere else: a hundred
// and thirty metres of grey stone, kneeling in an empty grey hall, who gets up, takes a step, steps back and kneels again by
// the clock. Nobody fights him and he sees nobody. It is a trial of one question: can a player climb and stand on something
// that size while it moves? What was learnt, with its numbers, is docs/devlog/3981.md.
//
// He is the stone giant's own body (colossus-body.js: its stones, its joints), cut again in metres. Two things are not that
// giant's, because both of its rules broke at this size:
//   what is solid   is every face of him, as it is drawn. The small giant is a few floors and circles near enough to its stones;
//                   here "near enough" is a metre and a half, and a whole body stood inside a stone or on air.
//   who is on him   goes with the stone they are on, through exactly the turn and shift it has just made (as a ship's deck does:
//                   world/deck.js, whose `take` this is). The small giant's floors do not carry, and one stood still on them.
// And one more, which it had no need of: a face too steep to stand on is climbed (`Grip`), anywhere on him, by pushing at it; and
// a face one stands on that turns too steep as he moves is caught hold of.
import { G } from '../game/ctx.js';
import { Zones, roomZone } from '../world/collide.js';
import { Deck } from '../world/deck.js';
import { TIERS } from '../world/layout.js';
import { Mesher, SURF } from '../world/kit.js';
import { lambert } from '../render/shared.js';
import { Input } from '../core/input.js';
import { clamp, lerp, smooth, sat, TAU } from '../core/util.js';
import { buildGiant, Frame, hang } from './colossus-body.js';
import { paceOf, wayOf } from './climb.js';
import './colossus-sounds.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
export const ZONE = 'titan', TITAN = { k: 16.8, x: 0, z: 0, yaw: Math.PI };
/* the hall: half its width and length, and its height */
const HALL = { x: 105, z: 120, top: 190 };
/* `foot`: a face leaning no more than this holds a foot (the upward part of its normal: 0.64 is fifty degrees). `near`: how far from the player his faces are asked for */
const HOLDS = { foot: 0.64, near: 14 };
const V = (a) => new V3(a[0], a[1], a[2]);
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _n = new V3(), _u = new V3(), _w = new V3(), _q = new Q(), _m = new M4(), ONE = new V3(1, 1, 1);
const say = (n, x, y, z, vol, pitch) => G.sound && G.sound.play(n, { at: { x, y, z }, vol, pitch, carry: [70, 320] });

// ---- what he does. Places are the small giant's own metres (`TITAN.k` of ours each), and forward is -z.
/* The clock is a walker's of his size: the time of a step goes with the root of the height, so his is eight and a half times ours */
const KNEEL = { hy: 2.45, hz: 0, hip: [-0.12, 0, 0], spine: [-0.16, 0, 0], chest: [-0.14, 0, 0.03], head: [-0.02, 0.1, 0.1], rh: [2.5, 7.42, -0.35], lh: [-2.5, 7.3, -0.6], rf: [1.05, 0.62, -1.55], lf: [-1.05, 0.5, 2.1], flat: 1 };
const LEAN = { hy: 2.5, hz: -0.75, hip: [-0.3, 0, 0], spine: [-0.3, 0, 0], chest: [-0.2, 0, 0], head: [0.2, 0, 0], rh: [1.9, 3.6, -2.7], lh: [-2.1, 3.3, -2.3], rf: [1.05, 0.62, -1.55], lf: [-1.05, 0.5, 2.1], flat: 0.5 };
const up = (hz, rf, lf, o = {}) => ({ hy: 3.76, hz, hip: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0], rh: [2.15, 3.3, hz - 0.5], lh: [-2.15, 3.1, hz - 0.4], rf: [1.05, 0.62, rf], lf: [-1.05, 0.62, lf], flat: 0, ...o });
const S = -1.55, T = -3.05;
/* [seconds, where it ends, the foot that moves, from when to when of it, how high] */
const DOES = [
  ['kneels', 22, KNEEL], ['leans', 4, LEAN], ['rises', 9, up(S, S, S), 'lf', 0.3, 0.92, 0.55], ['stands', 10, up(S, S, S, { head: [0.12, 0.3, 0] })],
  ['steps', 5.5, up(-2.45, S, T, { hy: 3.6, spine: [-0.06, 0.1, 0], rh: [2.1, 3.3, -3.4], lh: [-2.1, 3.1, -1.9] }), 'lf', 0.16, 0.88, 0.6], ['joins', 4.5, up(T, T, T), 'rf', 0.12, 0.86, 0.5], ['stands on', 8, up(T, T, T, { head: [0.1, -0.3, 0] })],
  ['steps back', 5.5, up(-2.2, S, T, { hy: 3.6 }), 'rf', 0.14, 0.88, 0.5], ['joins back', 4.5, up(S, S, S), 'lf', 0.12, 0.86, 0.5], ['waits', 5, up(S, S, S)], ['kneels down', 13, KNEEL, 'lf', 0.12, 0.6, 0.45],
];
export const ROUND = DOES.reduce((n, d) => n + d[1], 0);
/* when each thing he does begins */
export const WHEN = (() => { let t = 0; const o = {}; for (const d of DOES) { o[d[0]] = t; t += d[1]; } return o; })();
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const P = { hip: [], spine: [], chest: [], head: [], rh: [], lh: [], rf: [], lf: [] };
function poseAt(t) {
  let i = 0, s = ((t % ROUND) + ROUND) % ROUND; while (s >= DOES[i][1]) s -= DOES[i++][1];
  const D = DOES[i], A = DOES[(i + DOES.length - 1) % DOES.length][2], B = D[2], u = s / D[1], e = ease(u);
  for (const n of ['hip', 'spine', 'chest', 'head', 'rh', 'lh', 'rf', 'lf']) for (let j = 0; j < 3; j++) P[n][j] = lerp(A[n][j], B[n][j], e);
  P.hy = lerp(A.hy, B.hy, e); P.hz = lerp(A.hz, B.hz, e); P.flat = lerp(A.flat, B.flat, e); P.does = D[0]; P.i = i;
  for (const f of ['rf', 'lf']) { const mv = D[3] === f, k = mv ? sat((u - D[4]) / (D[5] - D[4])) : 0, q = ease(k); for (let j = 0; j < 3; j++) P[f][j] = lerp(A[f][j], B[f][j], mv ? q : 0); if (mv) P[f][1] += Math.sin(Math.PI * q) * D[6]; }
  P.foot = D[3] || null; P.down = !!D[3] && u >= D[5];
  return P;
}

// ---- his stone. All of it is laid by where a point is in him at rest, in our metres: the same courses and stains a house has
const stone = () => lambert({ vertexColors: true }, {
  key: 'titan', vpars: 'varying vec3 vRest; varying vec3 vRN;', vnormal: 'vRest = position; vRN = normal;',
  fpars: 'uniform sampler2D noiseTex; varying vec3 vRest; varying vec3 vRN;',
  fcolor: /* glsl */`{
    vec3 n = normalize(vRN); vec2 uv = abs(n.y) > 0.6 ? vRest.xz : (abs(n.x) > abs(n.z) ? vRest.zy : vRest.xy);
    float big = texture2D(noiseTex, uv * 0.011 + 0.3).r, mid = texture2D(noiseTex, uv * 0.07).g, fine = texture2D(noiseTex, uv * 0.42).b, grain = texture2D(noiseTex, uv * 1.9).r;
    vec3 c = diffuseColor.rgb * (0.62 + 0.42 * big + 0.24 * mid) * (0.84 + 0.2 * fine + 0.14 * grain);
    /* built, not carved of one piece: courses of two metres, each block of its own shade, the joints dark near by and gone far off */
    vec2 q = vec2(uv.x / 3.4, uv.y / 2.1); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0) + 0.17 * sin(row * 7.1); vec2 cell = vec2(floor(q.x), row), f = fract(q), w = fwidth(uv) + 1e-4;
    float shade = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); c *= 0.9 + 0.2 * shade;
    vec2 e = min(f, 1.0 - f) * vec2(3.4, 2.1); float joint = max(1.0 - smoothstep(0.015, 0.03 + w.x, e.x), 1.0 - smoothstep(0.015, 0.03 + w.y, e.y)); c *= 1.0 - 0.55 * joint * clamp(0.08 / max(w.x, w.y), 0.0, 1.0);
    float run = texture2D(noiseTex, vec2(uv.x * 0.11 + vRest.z * 0.03, uv.y * 0.006)).r; if (abs(n.y) < 0.6) c *= 0.74 + 0.42 * run;
    diffuseColor.rgb = c;
  }`,
});

// ---- the nearest place of a face to a point (a, b, c its corners)
const _ab = new V3(), _ac = new V3(), _ap = new V3();
function nearest(px, py, pz, F, o, out) {
  const ax = F[o], ay = F[o + 1], az = F[o + 2]; _ab.set(F[o + 3] - ax, F[o + 4] - ay, F[o + 5] - az); _ac.set(F[o + 6] - ax, F[o + 7] - ay, F[o + 8] - az); _ap.set(px - ax, py - ay, pz - az);
  const d1 = _ab.dot(_ap), d2 = _ac.dot(_ap); if (d1 <= 0 && d2 <= 0) return out.set(ax, ay, az);
  const bb = _ab.dot(_ab), cc = _ac.dot(_ac), bc = _ab.dot(_ac), d3 = d1 - bb, d4 = d2 - bc; if (d3 >= 0 && d4 <= d3) return out.set(ax, ay, az).add(_ab);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return out.set(ax, ay, az).addScaledVector(_ab, d1 / (d1 - d3));
  const d5 = d1 - bc, d6 = d2 - cc; if (d6 >= 0 && d5 <= d6) return out.set(ax, ay, az).add(_ac);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return out.set(ax, ay, az).addScaledVector(_ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return out.set(ax, ay, az).addScaledVector(_ab, 1 - w).addScaledVector(_ac, w); }
  const den = 1 / (va + vb + vc); return out.set(ax, ay, az).addScaledVector(_ab, vb * den).addScaledVector(_ac, vc * den);
}
/* a face in the list: three corners, its normal, its box, and whose stone it is */
const W = 19;

/* He is a floor that goes somewhere, as a ship's deck is, but one of eighty, each going its own way: the zone asks him as it asks any `Deck` */
class Body extends Deck {
  constructor() { super('titan', ZONE, { out: () => 0, reach: 1e9 }); this.soft = null; this.F = new Float64Array(W * 3000); this.n = 0; this.focus = new V3(); this.carry = true; }
  far() { return false; }
  dry() { return false; }
  /* his stones as they have just been put: the faces within `near` of a place, in the world */
  gather(at) {
    this.focus.copy(at); this.n = 0; const R = HOLDS.near, F = this.F;
    for (let s = 0; s < this.stones.length; s++) {
      const st = this.stones[s], e = this.bones[s].matrixWorld.elements, dx = e[12] - at.x, dy = e[13] - at.y, dz = e[14] - at.z, r = st.r + R; if (dx * dx + dy * dy + dz * dz > r * r) continue;
      const P = st.p, m = _m.copy(this.bones[s].matrixWorld).elements;
      for (let i = 0; i < P.length; i += 9) {
        if (this.n >= 3000) return; const o = this.n * W; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let j = 0; j < 9; j += 3) { const x = P[i + j], y = P[i + j + 1], z = P[i + j + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14]; F[o + j] = X; F[o + j + 1] = Y; F[o + j + 2] = Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
        if (x0 > at.x + R || x1 < at.x - R || y0 > at.y + R || y1 < at.y - R || z0 > at.z + R || z1 < at.z - R) continue;
        const ux = F[o + 3] - F[o], uy = F[o + 4] - F[o + 1], uz = F[o + 5] - F[o + 2], vx = F[o + 6] - F[o], vy = F[o + 7] - F[o + 1], vz = F[o + 8] - F[o + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue; nx /= l; ny /= l; nz /= l;
        F[o + 9] = nx; F[o + 10] = ny; F[o + 11] = nz; F[o + 12] = x0; F[o + 13] = x1; F[o + 14] = y0; F[o + 15] = y1; F[o + 16] = z0; F[o + 17] = z1; F[o + 18] = s; this.n++;
      }
    }
  }
  /* the height of face `o` straight over or under a point, or nothing */
  at(o, x, z) {
    const F = this.F; if (x < F[o + 12] || x > F[o + 13] || z < F[o + 16] || z > F[o + 17]) return null;
    let a = 0, b = 0; for (let j = 0; j < 9; j += 3) { const k = (j + 3) % 9, c = (F[o + k] - F[o + j]) * (z - F[o + j + 2]) - (F[o + k + 2] - F[o + j + 2]) * (x - F[o + j]); if (c > 1e-9) a++; else if (c < -1e-9) b++; } if (a && b) return null;
    const ny = F[o + 10]; if (Math.abs(ny) < 1e-4) return null; return F[o + 1] - (F[o + 9] * (x - F[o]) + F[o + 11] * (z - F[o + 2])) / ny;
  }
  ground(x, z, feet, g, drop = 0) {
    let best = -1e9, who = -1; for (let i = 0, o = 0; i < this.n; i++, o += W) { if (this.F[o + 10] < HOLDS.foot || this.F[o + 14] > feet + 0.65) continue; const y = this.at(o, x, z); if (y !== null && y <= feet + 0.65 && y > best) { best = y; who = this.F[o + 18]; } }
    void drop; this.under = who; return best > g ? best : g;
  }
  ceil(x, z, lo, hi) { let c = Infinity; for (let i = 0, o = 0; i < this.n; i++, o += W) { if (this.F[o + 10] > -0.05 || this.F[o + 15] < lo) continue; const y = this.at(o, x, z); if (y !== null && y >= lo && y < c) c = y; } return c <= hi ? c : Infinity; }
  /* the face nearest a point within `r` of it, of those `ok(normal y, the offset)` says will do: { d, o, p } */
  nearestTo(x, y, z, r, ok, out) {
    let bd = r, bo = -1; const F = this.F;
    for (let i = 0, o = 0; i < this.n; i++, o += W) { if (x < F[o + 12] - bd || x > F[o + 13] + bd || y < F[o + 14] - bd || y > F[o + 15] + bd || z < F[o + 16] - bd || z > F[o + 17] + bd || (ok && !ok(F[o + 10], o))) continue; nearest(x, y, z, F, o, _c); const d = Math.hypot(_c.x - x, _c.y - y, _c.z - z); if (d < bd) { bd = d; bo = o; out.copy(_c); } }
    return bo < 0 ? null : { d: bd, o: bo };
  }
  /* a body is three balls, over the knees, at the waist and at the head: each put out of the faces too steep to stand on */
  push(p, r, feet) {
    let hit = false; const F = this.F, steep = (ny) => ny < HOLDS.foot && ny > -0.94;
    for (const h of [0.55, 1.0, 1.45]) for (let k = 0; k < 2; k++) {
      const y = feet + h, q = this.nearestTo(p.x, y, p.z, 1.1, steep, _a); if (!q) break; const nx = F[q.o + 9], nz = F[q.o + 11], l = Math.hypot(nx, nz); if (l < 0.2) break;
      const side = (p.x - _a.x) * nx + (y - _a.y) * F[q.o + 10] + (p.z - _a.z) * nz; let by = 0; if (side < 0) by = r + q.d; else if (q.d < r) by = r - q.d; if (by <= 1e-4) break;
      p.x += nx / l * Math.min(by, 0.6); p.z += nz / l * Math.min(by, 0.6); hit = true;
    }
    return hit;
  }
  blocked(x, y, z, r) { const q = this.nearestTo(x, y, z, 1.2, null, _a); if (!q) return false; if (q.d < r) return true; const o = q.o, F = this.F; return (x - _a.x) * F[o + 9] + (y - _a.y) * F[o + 10] + (z - _a.z) * F[o + 11] < 0; }
  /* which stone someone is on, asked before he has moved: the one under their feet, or the one they left by a jump, for as long as they are near it */
  bearing(a) {
    if (a.zone !== ZONE || a.dead && !a.grounded) return null; const g = Grip; if (g.on && a === G.player) return { s: g.s, k: 1 };
    if (a.mode === 'mantle') return a.boarding === this && a.stone >= 0 ? { s: a.stone, k: 1 } : null;
    if (a.grounded) { this.under = -1; const y = this.ground(a.pos.x, a.pos.z, a.pos.y, -1e9); if (this.under >= 0 && Math.abs(y - a.pos.y) < 0.4) { a.stone = this.under; return { s: this.under, k: 1 }; } if (a.pos.y < 0.7) a.stone = -1; }   /* (a floor that has just turned too steep still carries whoever was on it: they may catch hold) */
    if (!(a.stone >= 0)) return null; const q = this.nearestTo(a.pos.x, a.pos.y + 0.5, a.pos.z, 13, (ny, o) => this.F[o + 18] === a.stone, _a), k = q ? 1 - smooth(4, 13, q.d) : 0; if (k <= 0) a.stone = -1; return k > 0 ? { s: a.stone, k } : null;
  }
}

// ---- hold of him: hand over hand up any face too steep to stand on
/* `take` metres from the chest within which a face is taken; `reach`, how far the next stone may be, for one who jumps to it */
const GRAB = { take: 0.62, push: 0.22, reach: 3.4, lunge: 0.55, chest: 1.12, off: 0.36 }, mv = [0, 0];
export const Grip = {
  on: false, s: -1, c: new V3(), n: new V3(), q: new V3(), wait: 0, push: 0, o: new V3(), way: null, leap: null, still: 0,
  frame: { local: (v, out) => out.copy(v).sub(Grip.o), world: (x, y, z, out) => out.set(x, y, z).add(Grip.o), get yaw() { return 0; } },
  can: (ny) => ny < HOLDS.foot && ny > -0.55,
  free(p) { return !this.on && G.control && !G.paused && !G.panelOpen && !p.dead && !p.down && !p.act && p.mode === 'move' && !p.gliding && G.t > this.wait; },
  hold(p, q) { const F = Him.body.F; this.c.copy(_a); this.n.set(F[q.o + 9], F[q.o + 10], F[q.o + 11]); this.s = F[q.o + 18]; this.o.copy(this.c); void p; },
  take(p, q) {
    this.hold(p, q); this.on = true; this.leap = null; this.push = 0; this.k = 0; this.x0 = p.pos.clone().sub(this.o); if (p.riding) p.riding = null; Object.assign(p, { mode: 'ride', act: null, block: false, armed: false, keepOut: false, target: null, sneak: false, gliding: false, leaping: false, charge: -1 }); p.vel.set(0, 0, 0);
    this.way = wayOf({ p: [[0, -4, 0], [0, 4, 0]], out: [0, 1], y0: 0, step: 0.42, kind: 'face', frame: this.frame }); Input.clear('jump'); Input.clear('attack'); G.sound && G.sound.play('step_stone', { at: p.pos, vol: 0.7 });
  },
  /* a top within the hands' reach is gone over: `up` metres over the feet, straight on from a face that looks (hx, hz) */
  over(p, hx, hz, up) {
    const B = Him.body; for (const d of [0.5, 0.85, 1.3]) {
      const x = this.c.x - hx * d, z = this.c.z - hz * d; B.under = -1; const g = B.ground(x, z, p.pos.y + up, -1e9), s = B.under; if (s < 0 || g < p.pos.y + 0.3 || B.ceil(x, z, g + 0.2, g + 1.75) < Infinity) continue;
      if (p.riding) p.riding = null; Object.assign(p, { stone: s, boarding: B, mode: 'mantle', u: 0, act: null, block: false, hung: null, man: { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x, y: g, z, secs: 0.6 + 0.25 * sat((g - p.pos.y) / 1.5) } }); this.on = false; this.wait = G.t + 0.3; return true;
    }
    return false;
  },
  letGo(p, x = 0, y = 0, z = 0) { this.on = false; this.leap = null; this.wait = G.t + 0.45; p.hung = null; if (p.mode === 'ride') p.mode = 'move'; p.vel.set(x, y, z); p.grounded = false; p.airT = 0.1; p.stone = this.s; },
  /* with no key but the way: pushed at a face from a standing, flown at in the air, or a floor under one that has turned too steep */
  look(p, dt) {
    if (!this.free(p)) { this.push = 0; return; } const B = Him.body, y = G.cam.yaw, has = Input.move(mv), wx = has ? -Math.sin(y) * mv[1] + Math.cos(y) * mv[0] : 0, wz = has ? -Math.cos(y) * mv[1] - Math.sin(y) * mv[0] : 0, into = (ny, o) => this.can(ny) && wx * B.F[o + 9] + wz * B.F[o + 11] < -0.35;
    if (!p.grounded && p.stone >= 0 && p.airT < 0.35 && p.vel.y < 0 && !(p.jumpT > 0)) { const q = B.nearestTo(p.pos.x, p.pos.y + 0.3, p.pos.z, 1.5, (ny, o) => ny < HOLDS.foot && ny > 0.05 && B.F[o + 18] === p.stone, _a); if (q) { this.take(p, q); this.caught = (this.caught || 0) + 1; return; } }
    if (!has) { this.push = 0; return; } const q = B.nearestTo(p.pos.x + wx * 0.2, p.pos.y + GRAB.chest, p.pos.z + wz * 0.2, GRAB.take, into, _a); this.push = q ? this.push + dt : 0; if (q && this.push > (p.grounded ? GRAB.push : 0.02)) { const F = B.F, l = Math.hypot(F[q.o + 9], F[q.o + 11]) || 1; this.c.copy(_a); this.push = 0; if (p.grounded && this.over(p, F[q.o + 9] / l, F[q.o + 11] / l, 1.5)) return; B.nearestTo(p.pos.x + wx * 0.2, p.pos.y + GRAB.chest, p.pos.z + wz * 0.2, GRAB.take, into, _a); this.take(p, q); return; }
    /* and from the top of one stone to the side of the next over it, by a jump at the edge: it is over one's head there, and hung from by its face */
    if (p.grounded && p.stone >= 0 && Input.pressed('jump')) { const r = B.nearestTo(p.pos.x, p.pos.y + 2.1, p.pos.z, 2.1, (ny, o) => this.can(ny) && B.F[o + 18] !== p.stone && B.F[o + 15] > p.pos.y + 2.4, _a); if (r && _a.y > p.pos.y + 1) { const to = _a.clone(), o = r.o; this.take(p, r); this.c.set(p.pos.x, p.pos.y + GRAB.chest, p.pos.z); this.o.copy(this.c); this.x0.set(0, -GRAB.chest, 0); this.fly(to, o); } }
  },
  fly(to, o) { const B = Him.body, inv = _m.copy(B.bones[B.F[o + 18]].matrixWorld).invert(); this.leap = { u: 0, from: this.c.clone(), s: B.F[o + 18], to: to.clone().applyMatrix4(inv) }; this.s = this.leap.s; Input.clear('jump'); G.sound && G.sound.play('jump', { at: G.player.pos, vol: 0.6 }); },
  /* carried: the place held goes where its stone has gone */
  carried(d) { this.c.applyMatrix4(d); this.n.transformDirection(d); this.o.applyMatrix4(d); if (this.leap) this.leap.from.applyMatrix4(d); },
  update(dt) {
    const p = G.player, B = Him.body; if (!this.on) { if (p.zone === ZONE) this.look(p, dt); return; }
    if (p.mode !== 'ride' || p.dead || p.down || p.zone !== ZONE) { this.on = false; p.hung = null; return; }
    const F = B.F, has = G.control && !G.paused && Input.move(mv), run = Input.down('sprint'), h = Math.hypot(this.n.x, this.n.z) || 1, hx = this.n.x / h, hz = this.n.z / h; this.k = Math.min(1, (this.k || 0) + dt / 0.3);
    if (this.leap) {
      const l = this.leap; l.u += dt / GRAB.lunge; _b.copy(l.to).applyMatrix4(B.bones[l.s].matrixWorld); const e = smooth(0, 1, l.u); this.c.lerpVectors(l.from, _b, e); this.c.y += Math.sin(Math.PI * e) * 0.25;
      if (l.u >= 1) { const q = B.nearestTo(_b.x, _b.y, _b.z, 0.8, (ny) => this.can(ny), _a); this.leap = null; if (!q) { this.letGo(p); return; } this.hold(p, q); }
    } else {
      const uy = has && Math.abs(mv[1]) > 0.3 ? mv[1] : 0, ux = has && Math.abs(mv[0]) > 0.4 ? mv[0] : 0, sp = uy ? paceOf(this.way, uy, run) : ux ? 0.6 : 0;
      _u.set(0, 1, 0).addScaledVector(this.n, -this.n.y).normalize(); _w.crossVectors(_u, this.n);   /* up the face, and to the climber's right */
      _d.copy(this.c).addScaledVector(_u, sp * Math.sign(uy) * dt * this.k).addScaledVector(_w, ux ? ux * 0.6 * dt : 0);
      const q = B.nearestTo(_d.x, _d.y, _d.z, 0.55, (ny) => this.can(ny), _a), y0 = this.c.y, was = this.c.clone();
      if (!q) { this.letGo(p); return; } const o0 = this.o.clone(); this.hold(p, q); this.o.copy(o0); this.gone = (this.gone || 0) + was.distanceTo(this.c); this.still = uy > 0 && this.c.y - y0 < sp * dt * 0.25 ? this.still + dt : 0;
      if (Math.floor(this.gone / 0.42) !== Math.floor((this.gone - was.distanceTo(this.c)) / 0.42)) G.sound && G.sound.play('step_stone', { at: p.pos, vol: 0.25 });
      /* a top within the hands' reach is gone over */
      if (uy > 0 && this.over(p, hx, hz, 1.55)) return;
      if (Input.buffered('jump', 0.13)) {
        /* on to the next stone, if one is in reach the way one is going; or off */
        const lx = ux * 0.9, s0 = this.s, r = B.nearestTo(this.c.x + _u.x * 1.9 + _w.x * lx + hx * 0.4, this.c.y + _u.y * 1.9 + _w.y * lx, this.c.z + _u.z * 1.9 + _w.z * lx + hz * 0.4, GRAB.reach - 1.2, (ny, o) => this.can(ny) && F[o + 18] !== s0 && F[o + 15] > this.c.y + 0.5, _a);
        if (r && uy >= 0 && has) this.fly(_a, r.o); else { this.letGo(p, hx * 3.4, 3.6, hz * 3.4); G.sound && G.sound.play('jump', { at: p.pos, vol: 0.6 }); return; }
      }
      if (Input.buffered('dodge', 0.13)) { this.letGo(p, hx, 0, hz); return; }
    }
    /* the body: hung from the place held, its face to the stone */
    const e = smooth(0, 1, this.k), lean = clamp(this.n.y, -0.5, 0.6); _b.set(this.c.x + hx * (GRAB.off + Math.max(0, -lean) * 0.5), this.c.y - GRAB.chest, this.c.z + hz * (GRAB.off + Math.max(0, -lean) * 0.5)); if (e < 1) { _d.copy(this.x0).add(this.o); _b.lerpVectors(_d, _b, e); }
    p.pos.copy(_b); p.vel.set(0, 0, 0); p.yaw = Math.atan2(hx, hz); p.grounded = true; p.airT = 0; p.deck = B; p.deckK = 1; p.stone = this.s; p.hung = this.way;
    /* and its hands' line, up the face through that place, in a frame that goes with the stone */
    _u.set(0, 1, 0).addScaledVector(this.n, -this.n.y).normalize(); const s = 1 / Math.max(_u.y, 0.3); _d.copy(this.c).sub(this.o); const P2 = this.way.p; for (const [i, k] of [[0, -4], [1, 4]]) { P2[i][0] = _d.x + _u.x * k * s; P2[i][1] = _d.y + _u.y * k * s; P2[i][2] = _d.z + _u.z * k * s; } this.way.out[0] = hx; this.way.out[1] = hz; this.way.lo = P2[0][1]; this.way.hi = P2[1][1];
  },
};

// ---- himself
export const Him = {
  body: null, t: 0, rate: 1, was: null, waves: [], log: null,
  build(g) {
    const rig = buildGiant(), k = TITAN.k, src = rig.mesh.geometry, n = src.attributes.position.count, geo = new THREE.BufferGeometry(), pos = src.attributes.position.array.map((v) => v * k), col = src.attributes.color.array, si = src.attributes.skinIndex.array;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', src.attributes.normal); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', src.attributes.skinIndex); geo.setAttribute('skinWeight', src.attributes.skinWeight);
    const B = this.body = new Body(); B.bones = rig.list; B.stones = rig.stones; for (const s of B.stones) { s.p = []; s.r *= k; } for (let i = 0; i < n; i++) { const s = B.stones[si[i * 4]]; s.p.push(pos[i * 3] - s.c.x * k, pos[i * 3 + 1] - s.c.y * k, pos[i * 3 + 2] - s.c.z * k); }
    const sk = new THREE.Skeleton(B.bones, B.stones.map((s) => new M4().makeTranslation(-s.c.x * k, -s.c.y * k, -s.c.z * k))), mesh = this.mesh = new THREE.SkinnedMesh(geo, stone()); mesh.bind(sk, new M4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'titan'; g.add(mesh);
    this.rig = rig; this.F = new Frame(); this.F.flat = new M4(); this.old = B.bones.map(() => new M4()); this.at = new M4().makeRotationY(TITAN.yaw).setPosition(TITAN.x, 0, TITAN.z); this.aq = new Q().setFromRotationMatrix(this.at); this.pose(0); for (let i = 0; i < B.bones.length; i++) this.old[i].copy(B.bones[i].matrixWorld); rig.mesh.material.dispose();
  },
  pose(t) {
    const p = poseAt(t), F = this.F, k = TITAN.k; F.trunk(0, p.hy, p.hz, 0, p);
    for (const [U, L, H, to, s] of [['rU', 'rL', 'rH', p.rh, 1], ['lU', 'lL', 'lH', p.lh, -1]]) F.limb('chest', U, L, H, V(to), _d.set(s * 1.2, -0.2, 0.5).clone(), null, 0, p.flat);
    for (const [U, L, H, to] of [['tR', 'sR', 'fR', p.rf], ['tL', 'sL', 'fL', p.lf]]) F.limb('hips', U, L, H, V(to), new V3(0, lerp(0.1, -1.4, smooth(0.4, 1.6, to[2] - p.hz)), -1), null, 0, 1);
    hang(this.rig, F, { open: 0, lift: 0, spread: 0, shiver: 0 }, t);
    for (const b of this.body.bones) { b.matrixWorld.decompose(_a, _q, _b); _a.multiplyScalar(k).applyMatrix4(this.at); _q.premultiply(this.aq); b.matrixWorld.compose(_a, _q, ONE); }
  },
  /* a place on him by the name of its stone: the highest that a foot will hold on, (dx, dz) from its middle */
  top(name, dx = 0, dz = 0) { const B = this.body, i = B.stones.findIndex((s) => s.name === name), e = B.bones[i].matrixWorld.elements; _d.set(e[12] + dx, e[13], e[14] + dz); B.gather(_a.copy(_d).setY(_d.y + B.stones[i].r * 0.6)); const y = B.ground(_d.x, _d.z, _d.y + B.stones[i].r + 1, -1e9); return y < -1e8 ? null : new V3(_d.x, y, _d.z); },
  put(name, dx, dz, yaw) { const q = this.top(name, dx, dz), p = G.player; if (!q) return false; Grip.on = false; p.hung = null; p.mode = 'move'; p.act = null; p.pos.copy(q); p.vel.set(0, 0, 0); p.grounded = true; p.stone = this.body.stones.findIndex((s) => s.name === name); if (yaw !== undefined) { p.yaw = yaw; G.cam.yaw = yaw; } G.cam.init = false; this.body.gather(p.pos); return true; },
  go(t) { this.t = t; this.pose(t); for (let i = 0; i < this.old.length; i++) this.old[i].copy(this.body.bones[i].matrixWorld); this.landed = P.down ? P.i : -1; this.waves.length = 0; if (G.player) this.body.gather(G.player.pos); },
  plant(foot) {
    const f = P[foot], c = _a.set(f[0], 0, f[2] - 0.4).multiplyScalar(TITAN.k).applyMatrix4(this.at), x = c.x, z = c.z, p = G.player, d = Math.hypot(p.pos.x - x, p.pos.z - z); this.waves.push({ x, z, r: 11, hit: false, t: 0 });
    setTimeoutIn(d / 340, () => { say('giant_slam', x, 2, z, 1.6, 0.42); say('giant_slam', x, 2, z, 1.4, 0.7); say('giant_fall', x, 6, z, 0.9, 0.5); });
    if (G.fx) for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, r = 12 + Math.random() * 3; G.fx.soft.emit(x + Math.cos(a) * r, 0.4 + Math.random(), z + Math.sin(a) * r, Math.cos(a) * (9 + Math.random() * 9), 1 + Math.random() * 3, Math.sin(a) * (9 + Math.random() * 9), 3 + Math.random() * 3, 4.5, 0.3, 0.3, 0.3, 0.13, 0.3, 1.3, 1.6); }
    if (!p.dead && p.zone === ZONE && p.pos.y < 3 && Math.abs(p.pos.x - x) < 11.4 && Math.abs(p.pos.z - z) < 13) { p.hp = 0; G.emit('playerHurt'); p.onDie(p, 0, 0); }
  },
  tick(dt) {
    const p = G.player; for (let i = soon.length - 1; i >= 0; i--) if ((soon[i].t -= dt) <= 0) soon.splice(i, 1)[0].fn();
    for (const w of this.waves) {
      w.t += dt; w.r += 55 * dt; const d = Math.hypot(p.pos.x - w.x, p.pos.z - w.z), on = p.stone >= 0 && (p.deck === this.body || Grip.on), far = on ? 60 : d;
      if (!w.hit && w.r >= Math.min(far, 200)) { w.hit = true; const k = clamp(1.05 - far / 130, 0.12, 0.95); G.cam.shake(k); /* and the floor jumps under one who stands on it near by */ if (!on && p.grounded && p.pos.y < 0.7 && d < 60 && p.mode === 'move') { p.vel.y = lerp(5.5, 2.2, sat(d / 60)); p.grounded = false; p.airT = 0; } }
      if (G.fx && w.r < 90 && !G.noDraw) for (let i = 0; i < 7; i++) { const a = Math.random() * TAU; G.fx.soft.emit(w.x + Math.cos(a) * w.r, 0.2, w.z + Math.sin(a) * w.r, Math.cos(a) * 3, 1.2, Math.sin(a) * 3, 1.6, 0.7, 0.34, 0.33, 0.32, 0.22 * (1 - w.r / 90), 0.4, 1.5, 1.2); }
    }
    this.waves = this.waves.filter((w) => w.r < 240);
  },
  /* once a step, before anybody is: he moves, and all who are on him with him */
  update(dt) {
    const B = this.body; if (!B || G.zone !== ZONE) { if (Grip.on) { Grip.on = false; if (G.player) G.player.hung = null; } return; } if (!(dt > 0)) return; B.lay();
    const p = G.player, who = []; for (const a of new Set([p, ...G.actors])) { if (!a || !a.pos || !a.vel) continue; const h = B.bearing(a); if (h) who.push([a, h]); else if (a.deck === B) { a.deck = null; a.deckK = 0; } }
    for (let i = 0; i < this.old.length; i++) this.old[i].copy(B.bones[i].matrixWorld);
    this.t += dt * this.rate; this.pose(this.t); if (P.down && this.landed !== P.i) { this.landed = P.i; this.plant(P.foot); } if (!P.foot) this.landed = -1;
    if (P.i !== this.did) { this.did = P.i; if (P.foot || P.does === 'leans') { const e = B.bones[B.stones.findIndex((s) => s.name === 'lintel')].matrixWorld.elements; say('giant_drag', e[12], e[13], e[14], 1.2, 0.3); say('giant_lift', e[12], e[13], e[14], 1, 0.32); } }
    if (B.carry) for (const [a, h] of who) {
      B.d.multiplyMatrices(B.bones[h.s].matrixWorld, _m.copy(this.old[h.s]).invert()); const e = B.d.elements; B.turn = Math.atan2(e[8], e[10]); B.dq.setFromRotationMatrix(B.d); a.deck = B; a.deckK = h.k;
      if (a === p) { const c = G.cam; if (Grip.on) Grip.carried(B.d); if (c.init) B.at3(c.piv, h.k); if (c.out) { B.at3(c.out.pos, h.k); B.at3(c.out.at, h.k); } }
      B.take(a, h.k);
    }
    B.gather(p.pos); Grip.update(dt); this.tick(dt);
  },
};
const soon = [], setTimeoutIn = (t, fn) => soon.push({ t, fn });

// ---- the hall: grey, empty, and with a few things in it whose size is known (a door, rails, lamps), or nothing says how tall he is
function hall(g) {
  const M = new Mesher(3981), { x: X, z: Z, top: T } = HALL, L = new Mesher(5), grey = 0x6b6d70;
  M.ink(0x55575a, SURF.slab, 0.1); for (let x = -X; x < X; x += 7.5) for (let z = -Z; z < Z; z += 7.5) M.box(x + 3.75, -0.5, z + 3.75, 3.73, 0.5, 3.73, 0, 1);
  for (const [w, l, at] of [[X, 1, (u, d) => [u, Z + d]], [X, 1, (u, d) => [u, -Z - d]], [Z, 0, (u, d) => [X + d, u]], [Z, 0, (u, d) => [-X - d, u]]]) {
    for (let y = 0; y < T; y += 12) for (let u = -w; u < w - 0.1; u += 15) { const [x, z] = at(u + 7.5, 1.5); M.ink(grey, SURF.block, 0.12); M.box(x, y + 6, z, l ? 7.5 : 1.5, 6, l ? 1.5 : 7.5, 0, 1); }
    for (let u = -w; u <= w + 0.1; u += 30) { const [x, z] = at(u, -0.6); M.ink(0x7a7c7f, SURF.block, 0.08); M.box(x, T / 2, z, l ? 2.2 : 1.6, T / 2, l ? 1.6 : 2.2, 0, 1); }
    /* walks round the walls, with a rail a person's height, and a lamp every fifteen metres */
    for (const y of [24, 60, 96, 132]) { const [x, z] = at(0, -1.2); M.ink(0x808285, SURF.slab, 0.05); M.box(x, y - 0.3, z, l ? w : 1.4, 0.3, l ? 1.4 : w, 0, 1); const [rx, rz] = at(0, -2.5); M.box(rx, y + 1.05, rz, l ? w : 0.09, 0.07, l ? 0.09 : w, 0, 1); for (let u = -w + 1.5; u < w; u += 3) { const [px, pz] = at(u, -2.5); M.box(px, y + 0.5, pz, 0.06, 0.5, 0.06, 0, 1); } for (let u = -w + 7.5; u < w; u += 15) { const [px, pz] = at(u, -0.2); L.ink(0xffffff); L.box(px, y + 2.1, pz, 0.22, 0.3, 0.22, 0, 1); } }
    for (let u = -w + 7.5; u < w; u += 15) { const [px, pz] = at(u, -0.2); L.ink(0xffffff); L.box(px, 2.6, pz, 0.2, 0.3, 0.2, 0, 1); }
  }
  M.ink(0x2a2a2c, SURF.plain, 0); M.box(0, 1.3, Z - 0.35, 0.8, 1.3, 0.4, 0, 1); M.ink(0x8d8f92, SURF.slab, 0.04); for (const s of [-1, 1]) M.box(s * 1.1, 1.45, Z - 0.5, 0.3, 1.45, 0.5, 0, 1); M.box(0, 3.1, Z - 0.5, 1.5, 0.25, 0.55, 0, 1);
  M.ink(0x3c3d40, SURF.stone, 0.05); M.box(0, T + 1, 0, X + 3, 1, Z + 3, 0, 1);
  const m = M.mesh('titan-hall'); m.castShadow = false; g.add(m); const l = L.mesh('titan-lamps'); l.material = lambert({ color: 0x000000, emissive: new THREE.Color(3.2, 1.9, 0.8) }, { key: 'titanlamp' }); l.castShadow = false; g.add(l);
}
/* its light: one high window's worth from before him and to his right, and a haze that thickens the way he goes up: his knees are of this
   room and his head is of the weather */
const LIGHT = { amb: [0.5, 0.55, 0.64], ambI: 0.95, gnd: [0.17, 0.16, 0.15], fog: [0.21, 0.24, 0.285], fogD: 0.0042, fogY: 0, fogB: 0.0001, key: [1.0, 0.95, 0.86], keyI: 2.3, dir: new V3(0.5, 0.72, 0.5).normalize(), rim: [0.34, 0.38, 0.46] };

const zone = roomZone(ZONE); zone.region = 'vale'; zone.roof = () => HALL.top; zone.lookUp = () => -1.2; TIERS[ZONE] = 3;
for (const [x, z, a, b] of [[0, HALL.z + 1, HALL.x + 4, 1], [0, -HALL.z - 1, HALL.x + 4, 1], [HALL.x + 1, 0, 1, HALL.z + 4], [-HALL.x - 1, 0, 1, HALL.z + 4]]) zone.box(x, z, a, b, 0, -2, HALL.top);
const group = new THREE.Group(); group.visible = false; group.name = 'titan-room';
(G.rooms || (G.rooms = {}))[ZONE] = { group, light: LIGHT, wake: [0, 112, 0], fill: 1, raise() { if (Him.body) return; hall(group); Him.build(group); G.scene.add(group); }, tick() {} };
G.titan = { Him, Grip, WHEN, ROUND, poseAt, HOLDS };

/* its links: a named place, an hour of his round, and where one stands: up on him, where he will have carried you a second and a half in */
const kit = ({ blooded, glide }) => { blooded(); glide(); };
export const titanJumps = (own) => {
  const row = (name, what, say2, at, begin) => ({ name, what, say: say2, zone: ZONE, at, hour: 12, setup() { kit(own); }, open: begin });
  return {
    titan: row('A giant of 130 metres', 'A test, and no part of the game: a giant a hundred and thirty metres tall, of grey stone, in an empty grey hall. He kneels, gets up, takes a step, steps back and kneels again, about every minute and a half. He does not fight. Walk to him and climb him.', 'Walk to him, and climb.', [0, 112, 0], () => { Him.go(WHEN.kneels + 6); G.cam.pitch = -0.5; }),
    'titan-foot': row('A giant of 130 metres: at his foot', 'A test: beside his front foot as he kneels. Push at the stone and you climb it: up and down with the same keys, Space on to the next stone, dodge to let go. In fifteen seconds he gets up.', 'Push at the stone to climb it.', [-17.6, 46, 0], () => { Him.go(WHEN.kneels + 7); }),
    'titan-knee': row('A giant of 130 metres: on his knee', 'A test: on his raised knee, forty metres up, as he kneels. In a few seconds he gets up, and the knee turns under you: you catch hold of it. Climb, or let go and glide.', 'He is about to get up.', [-15.8, 15.9, 0], () => { Him.go(WHEN.leans - 7); Him.put('thighBR', 0, 0, 0); }),
    'titan-shoulder': row('A giant of 130 metres: on his shoulder', 'A test: standing on his shoulder, a hundred and ten metres up, as he takes a step forward, steps back and kneels. Walk about on it while he does.', 'He is about to step.', [-28.8, 26, 0], () => { Him.go(WHEN.steps - 5); Him.put('shR', 0, 0, Math.PI); }),
  };
};
