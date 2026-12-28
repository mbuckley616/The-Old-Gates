/* global THREE */
/* The turning of the stone (Session 3828; his note of 27 Dec 2026: "The animation to flip the stone over was kind of bad"). A stone two metres
   and a half across is stood on its far edge and let go, as a great wheel would be: hands under the near edge, a first heave that lifts it a
   hand and is lost; then, on a second press, one that wins: up with the legs, in under it with the hands going down its face, over, and back
   out of its way as it falls.
   Everything is read off one clock and one angle. The hands are where the stone is, worked out for the frame they are drawn in (`hand`); the
   feet stand on spots of the floor and leave them only to step (`anim.soles`, actors/anim.js); the body goes between the two.
   Out from the middle of the stone to the player is `s`; the stone's angle is `th`, 0 as it lay and half a turn when it is over. */
import { G } from '../game/ctx.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';
import { Input } from '../core/input.js';

const PI = Math.PI, LIFT = 0.1, LAT = 0.27, HANG = 0.17;
/* a line through [t, v] that never overshoots a key */
const line = (K) => { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return K[i][1] * (2 * u3 - 3 * u2 + 1) + h * m[i] * (u3 - 2 * u2 + u) + K[i + 1][1] * (3 * u2 - 2 * u3) + h * m[i + 1] * (u3 - u2); }; };
/* the first heave, and the second. The body's place out from the middle; the stone's angle; the feet: [which, from, to, s, sideways] */
export const ONE = { secs: 1.25, th: line([[0, 0], [0.22, 0], [0.56, 0.1], [0.74, 0.108], [1.02, 0]]), lost: 1.02 };
export const TWO = { secs: 4.6, lost: 2.62, down: 3.42,
  s: line([[0, 1.6], [0.5, 1.6], [1.15, 1.54], [1.5, 1.36], [1.8, 1.08], [2.3, 0.88], [2.62, 0.76], [2.8, 0.88], [3.35, 1.72], [3.7, 1.74]]),
  th: (() => { const up = line([[0, 0], [0.4, 0], [0.7, 0.07], [1.15, 0.42], [1.32, 0.48], [1.75, 0.92], [2.3, 1.27], [2.62, 1.5]]); return (t) => t < 2.62 ? up(t) : Math.min(PI, 1.5 + (PI - 1.5) * (0.16 * (t - 2.62) / 0.8 + 0.84 * ((t - 2.62) / 0.8) ** 2)); })(),
  steps: [[1, 1.12, 1.4, 1.14, 0.2], [0, 1.52, 1.82, 0.6, 0.2], [1, 1.95, 2.2, 1.34, 0.24], [0, 2.64, 2.88, 1.42, 0.22], [1, 2.9, 3.14, 1.86, 0.2], [0, 3.16, 3.42, 1.72, 0.22]],
  /* where on the stone each hand is, out from its middle: the edge, then its face, one hand at a time */
  grips: [[[0, 1.19], [1.2, 0.94], [1.72, 0.26]], [[0, 1.19], [1.44, 0.82], [1.92, 0.16]]] };
const REGRIP = 0.2, STAND = [[1.43, LAT], [1.5, LAT]];
const _w = new THREE.Vector3(), _m = [0, 0];

export class Turning {
  /* F: the stone's place and size; rest: the floor it lies on; say(name, vol, pitch): a sound at the stone; at(what): told what has happened ('lost', 'over', 'down') */
  constructor(F, rest, say, at) { this.F = F; this.rest = rest; this.say = say; this.at = at; this.phase = null; this.t = 0; this.th = 0; this.held = false; this.pose = (P) => this.draw(P); }
  get busy() { return !!this.phase; }
  begin(p) {
    const a = Math.atan2(p.pos.z - this.F.z, p.pos.x - this.F.x); this.ux = Math.cos(a); this.uz = Math.sin(a); this.yaw = Math.atan2(this.ux, this.uz);
    /* the stone goes over about the line that lies across in front of you, its near edge up and away */
    this.axis = new THREE.Vector3(this.uz, 0, -this.ux).negate(); this.go('come'); this.held = true; this.th = 0; this.jolt = 0; p.pose = this.pose; p.armed = false; this.q = 0; this.w = 0; this.soles = null; this.free = false;
  }
  go(ph) { this.phase = ph; this.t = 0; this.done = {}; }
  once(k, when) { if (this.t < when || this.done[k]) return false; this.done[k] = true; return true; }
  /* walked away from between the two heaves: a way asked for that was not still held from walking up to it */
  away() { if (this.phase !== 'wait') return false; const m = Input.move(_m); if (!m) this.free = true; return m && this.free; }
  heave() { this.go('two'); this.say('ftn_heave', 1, 0.94); }
  /* it has lost you, or you it: a stone not yet past winning lies down again */
  loose(p) { if (p && p.pose === this.pose) p.pose = null; if (p && p.anim) p.anim.soles = null; this.held = false; if (this.phase && this.phase !== 'two') { this.phase = null; this.th = 0; } }
  y(th = this.th) { const F = this.F; return this.rest + LIFT * (1 - smooth(2.2, PI, th)) + F.thick / 2 * Math.abs(Math.cos(th)) + F.stone * Math.sin(th); }
  world(s, l, y, out) { return out.set(this.F.x + this.ux * s + this.uz * l, y, this.F.z + this.uz * s - this.ux * l); }
  /* where a wrist is that holds the stone `d` out from its middle, on the face that was its underside: [s, y] */
  hold(d, th, edge) { const h = this.F.thick / 2, c = Math.cos(th), n = Math.sin(th), y = this.y(th); return [d * c + h * n + lerp(0.045 * n, 0.075 * c + 0.03 * n, edge), y + d * n - h * c + lerp(-0.045 * c - 0.05, 0.1 * c - 0.05 * n, edge)]; }
  hand(i) {
    if (this.phase !== 'two') return this.hold(1.19, this.th, 1);
    const G2 = TWO.grips[i], t = this.t; let k = 0; while (k < G2.length - 1 && t > G2[k + 1][0]) k++;
    const b = this.hold(G2[k][1], this.th, k ? 0 : 1); if (!k) return b; const u = smooth(0, 1, (t - G2[k][0]) / REGRIP); if (u >= 1) return b;
    const a = this.hold(G2[k - 1][1], this.th, k > 1 ? 0 : 1), off = Math.sin(PI * u) * 0.07; return [lerp(a[0], b[0], u) + off, lerp(a[1], b[1], u) - off * 0.4];
  }
  foot(f, i) {   /* one foot, for this moment */
    if (this.phase === 'two') for (let k = TWO.steps.length - 1; k >= 0; k--) { const [w, a, b, s, l] = TWO.steps[k]; if (w !== i || this.t < a) continue; if (f.k !== k) { f.k = k; f.s0 = f.s; f.l0 = f.l; f.down = false; } const u = clamp((this.t - a) / (b - a), 0, 1), e = u * u * (3 - 2 * u); f.s = lerp(f.s0, s, e); f.l = lerp(f.l0, l, e); f.lift = Math.sin(PI * u) * 0.09; if (u >= 1 && !f.down) { f.down = true; this.say('step', 0.5, 1); } break; }
    else if (this.phase === 'down') { const a = i * 0.2 + 0.04, u = clamp((this.t - a) / 0.22, 0, 1), e = u * u * (3 - 2 * u); f.s = lerp(f.s1, STAND[i][0], e); f.l = lerp(f.l1, STAND[i][1], e); f.lift = Math.sin(PI * u) * 0.06; }
    /* the back foot is on its toes while it pushes */
    const push = this.phase === 'two' ? smooth(1.45, 1.7, this.t) * (1 - smooth(2.55, 2.65, this.t)) : 0; f.pitch = i === 1 ? -0.5 * push * (f.lift > 0 ? 0.4 : 1) : 0;
    this.world(f.s, i ? -f.l : f.l, 0, f.at); f.yaw = this.yaw + (i ? 0.2 : -0.2) * (1 - 0.6 * push);
  }
  draw(P) {
    const p = G.player, A = p.anim, F = this.F, t = this.t, ph = this.phase; if (!A || !ph || !this.held) return;
    if (ph !== 'come' && !this.soles) this.soles = A.feet.map((f, i) => { const dx = f.pos.x - F.x, dz = f.pos.z - F.z, s = dx * this.ux + dz * this.uz, l = (dx * this.uz - dz * this.ux) * (i ? -1 : 1); return { s, l, s1: s, l1: l, at: new THREE.Vector3(), lift: 0, pitch: 0, yaw: this.yaw, k: -1 }; });
    if (this.soles) { this.soles.forEach((f, i) => this.foot(f, i)); A.soles = this.soles; }
    /* the hands: to the edge as one goes down to it, on the stone until it has gone, then out for balance and down */
    const two = ph === 'two', gone = two ? smooth(TWO.lost, TWO.lost + 0.16, t) : 0, take = ph === 'come' ? 0 : ph === 'down' ? smooth(0.05, 0.5, t) : 1, w = two ? 1 - smooth(TWO.lost + 0.1, TWO.lost + 0.42, t) : take; let mean = 0;
    for (let i = 0; i < 2; i++) {
      const [s, y] = this.hand(i), out = i ? P.lh : P.rh, cur = i ? A.cur.lh : A.cur.rh, l = (two && (i ? t > 1.42 : t > 1.2) ? 0.2 : LAT) * (i ? -1 : 1); this.world(s, l, y, _w); const dx = _w.x - p.pos.x, dz = _w.z - p.pos.z; out.set(dx * this.uz - dz * this.ux, _w.y - p.pos.y, dx * this.ux + dz * this.uz); mean += out.y / 2;
      if (gone) out.lerp(_w.set((i ? -1 : 1) * 0.44, 0.98, -0.2), gone); if (ph === 'down') { out.z = lerp(-0.2, out.z, take); out.y = lerp(0.75, out.y, take); } cur.copy(out);
    }
    P.rw = P.lw = w; A.cur.rw = A.cur.lw = w; P.rd.set(0, 0.35, -1); P.epole = 0;
    /* the legs and the back: down with the hands and up with them; the hips come up last of all, and the head is up before either */
    const low = ph === 'come' ? 0.25 * smooth(0, 0.5, t) : gone ? 0 : take * clamp((1.04 - mean) / 0.82, 0, 1), strain = ph === 'one' ? smooth(0.05, 0.3, t) * (1 - smooth(0.74, 0.84, t)) : two ? smooth(0.3, 0.5, t) * (1 - smooth(1.2, 1.5, t)) + smooth(1.9, 2.2, t) * (1 - smooth(2.6, 2.7, t)) : 0;
    const shove = two ? smooth(1.62, 1.95, t) * (1 - smooth(2.58, 2.74, t)) : 0, back = two ? smooth(2.64, 2.9, t) * (1 - smooth(3.2, 3.6, t)) : 0, breath = ph === 'wait' ? Math.sin(t * 5.2) : 0;
    P.crouch = 0.52 * low + 0.15 * shove + 0.14 * back + 0.2 * this.jolt - 0.02 * strain * low + 0.012 * breath; P.lean = 1.08 * low - 0.1 * strain * low + 0.62 * shove - 0.26 * back - 0.16 * (two ? smooth(0.85, 1.15, t) * (1 - smooth(1.4, 1.65, t)) : 0) + 0.14 * this.jolt + 0.02 * breath; P.curl = 0.1 * low * (1 - strain); P.head = 0.5 * low + 0.3 * strain + (ph === 'wait' ? -0.25 : 0); for (const k of ['crouch', 'lean']) A.cur[k] = damp(A.cur[k], P[k], 40, G.dt || 1 / 60); P.twist = Math.sin(t * 47) * 0.012 * strain; P.bend = 0; P.spread = 0.2;
    if (two && t > TWO.lost) { /* the arms fall, a little out from the sides while the feet find the floor; and once it is down, the breath: the shoulders go, and come up again */
      const puff = smooth(TWO.down + 0.15, TWO.down + 0.4, t) * (1 - smooth(TWO.secs - 0.25, TWO.secs, t)), b = Math.sin((t - TWO.down) * 6.5); P.aR = P.aL = 0.12 * back; P.ab = 0.08 + 0.3 * back; P.eR = P.eL = 0.28 + 0.15 * back; P.lean += puff * (0.13 + 0.05 * b); P.head -= puff * (0.2 + 0.06 * b); P.crouch += puff * (0.02 + 0.012 * b); }
  }
  /* by the step: the clock, what happens on it, and the body brought where it should be by the next frame. After the player has moved */
  tick(dt, p) {
    this.jolt = Math.max(0, (this.jolt || 0) - dt * 2.4); if (!this.phase) return;
    if (this.held && (p.dead || p.mode !== 'move' || p.act || p.seize || p.pose !== this.pose || this.phase !== 'come' && !p.grounded || this.away())) this.loose(p);
    if (!this.phase) return; this.t += dt; const ph = this.phase, t = this.t; let s = 1.6;
    if (ph === 'come') { const d = Math.hypot(this.F.x + this.ux * 1.6 - p.pos.x, this.F.z + this.uz * 1.6 - p.pos.z); if (t > 0.2 && d < 0.08 || t > 1.4) this.go('down'); }
    else if (ph === 'down') { if (t > 0.6) { this.go('one'); this.say('ftn_heave', 0.8, 1.05); } }
    else if (ph === 'one') { this.th = ONE.th(t); if (this.once('lost', ONE.lost)) this.at('lost'); if (t > ONE.secs) this.go('wait'); }
    else if (ph === 'wait') this.th = 0;
    else { this.th = TWO.th(t); s = TWO.s(t); if (this.once('up', 1.75)) this.say('ftn_heave', 0.9, 0.8); if (this.once('over', TWO.lost)) this.at('over'); if (this.once('down', TWO.down)) { this.jolt = 1; this.at('down'); } if (t > TWO.secs) { this.loose(p); this.phase = null; this.th = PI; return; } }
    /* nobody it does not know stays under it */
    if (!this.held && !p.dead) { const dx = p.pos.x - this.F.x, dz = p.pos.z - this.F.z, d = Math.hypot(dx, dz) || 1; if (d < 1.6 && p.pos.y < this.rest + 1) { p.pos.x += dx / d * 3 * dt; p.pos.z += dz / d * 3 * dt; } }
    if (this.held) { const x = this.F.x + this.ux * s, z = this.F.z + this.uz * s, k = ph === 'come' ? 7 : 1 / Math.max(dt, 1 / 120), m = ph === 'come' ? 2.2 : 3; p.vel.x = clamp((x - p.pos.x) * k, -m, m); p.vel.z = clamp((z - p.pos.z) * k, -m, m); p.yaw = this.yaw; }
  }
}
