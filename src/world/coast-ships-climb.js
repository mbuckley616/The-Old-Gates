/* global THREE */
/* The Gilded Coast, piece 10: a way up a ship: her rungs out of the water, her anchor's chain, her rigging (Session 3726).
   A way is a line in the ship's own space (`rungs`, `chain`, `shrouds` in coast-ships-hull.js):
     a, b      its foot and its head        face   which way one on it looks       off   how far out from it the body hangs
     to        where one is set down at its head        from   'water' or 'deck': where its foot is        step   between two holds
   One takes hold with the use key, or only by pushing toward it (swimming at the rungs for a third of a second, or coming to it
   through the air); then forward is up and back is down; jump lets go. The body is on her, and goes wherever she goes.
   It is nobody's power and costs nothing */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { clamp, lerp, smooth } from '../core/util.js';

export const CLIMB = { up: 1.9, fast: 2.9, down: 2.6, take: 0.35, push: 0.3 };       // metres a second; seconds. First guesses
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _p = V(), mv = [0, 0], say = (n, v = 0.6) => G.sound && G.sound.play(n, { at: G.player.pos, vol: v });
export const Climb = {
  on: null, ship: null, s: 0, len: 1, k: 0, push: 0, ph: 0, x0: V(), yaw0: 0, wait: 0,
  /* the ways within reach: [ship, way, foot or head] */
  find(ships, p, r) {
    let best = null, bd = r;
    for (const S of ships) {
      if (!S.deck || S.deck.far(p.pos.x, p.pos.z)) continue; const l = S.deck.local(p.pos, _a), air = !p.grounded && !(p.wet > 0.3);
      for (const w of S.lines) {
        if (w.from === 'water' ? !(p.wet > 0.6) && !air : p.wet > 0.6) { if (!(w.from === 'water' && p.grounded)) continue; }
        const A = w.a, B = w.b, n = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L2 = n[0] * n[0] + n[1] * n[1] + n[2] * n[2], len = Math.sqrt(L2);
        const u = clamp(((l.x - A[0]) * n[0] + (l.y + 0.2 - A[1]) * n[1] + (l.z - A[2]) * n[2]) / L2, 0, 1), d = Math.hypot(l.x - lerp(A[0], B[0], u), (l.y + 0.2 - lerp(A[1], B[1], u)) * 0.7, l.z - lerp(A[2], B[2], u));
        if (d < bd && (u < 0.94 || w.from === 'water')) { bd = d; best = { S, w, s: u * len, len, up: true }; }
        /* from its head, on the step round the mast or by the rail: down again */
        const h = Math.hypot(l.x - w.to[0], l.z - w.to[2]); if (p.grounded && Math.abs(l.y - w.to[1]) < 0.4 && h < 0.75 && h < bd) { bd = h; best = { S, w, s: len - 0.5, len, up: false }; }
      }
    }
    return best;
  },
  free(p) { return !this.on && G.control && !G.paused && !G.panelOpen && !p.dead && !p.down && !p.act && p.mode === 'move' && G.t > this.wait; },
  label: (q) => (q.up ? { rigging: 'Climb the rigging', chain: 'Climb the chain', aboard: 'Climb aboard' }[q.w.kind] : 'Climb down'),
  /* with no key: swimming at it, or flying at it */
  reach(ships, p, dt) {
    if (!this.free(p) || (p.grounded && !(p.wet > 0.6)) || !Input.move(mv)) { this.push = 0; return; }
    const q = this.find(ships, p, p.wet > 0.6 ? 1.25 : 0.85); if (!q || !q.up) { this.push = 0; return; }
    const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0], c = Math.cos(q.S.deck.yaw), s = Math.sin(q.S.deck.yaw), f = q.w.face, into = wx * (f[0] * c + f[2] * s) + wz * (-f[0] * s + f[2] * c);
    this.push = Math.abs(into) > 0.35 ? this.push + dt : 0; if (this.push > (p.wet > 0.6 ? CLIMB.push : 0.02)) this.take(q);
  },
  take(q) {
    const p = G.player; Object.assign(this, { on: q.w, ship: q.S, s: q.s, len: q.len, k: 0, push: 0, ph: 0 }); q.S.deck.local(p.pos, this.x0); this.yaw0 = p.yaw - q.S.deck.yaw;
    if (p.riding) p.riding = null; Object.assign(p, { mode: 'ride', act: null, block: false, armed: false, keepOut: false, target: null, sneak: false, gliding: false, leaping: false, charge: -1 }); p.vel.set(0, 0, 0); p.rst.pose = pose; p.restK = 1; Input.clear('jump'); Input.clear('attack'); say(p.wet > 0.4 ? 'step_water' : 'step_wood', 0.7);
  },
  letGo(vx = 0, vy = 0, vz = 0) { const p = G.player; this.on = null; this.wait = G.t + 0.45; if (p.rst.pose === pose) p.rst.pose = null; p.restK = 0; if (p.mode === 'ride') p.mode = 'move'; p.vel.set(vx, vy, vz); p.grounded = false; p.airT = 0.1; },
  /* once a step, after the ships have moved */
  update(dt) {
    const w = this.on; if (!w) return; const p = G.player, d = this.ship.deck, I = Input;
    if (p.mode !== 'ride' || p.dead || p.down || p.zone !== 'coast') { this.letGo(); return; }
    const y = G.control && !G.paused && I.move(mv) ? mv[1] : 0, run = I.down('sprint'), go = y > 0.3 ? (run ? CLIMB.fast : CLIMB.up) : y < -0.3 ? -CLIMB.down : 0, was = this.s; this.k = Math.min(1, this.k + dt / CLIMB.take); if (this.k >= 0.5) this.s += go * dt;
    if (Math.floor(this.s / w.step) !== Math.floor(was / w.step)) say(w.kind === 'chain' ? 'step_stone' : 'step_wood', 0.28);
    this.ph = this.s / w.step; const u = clamp(this.s / this.len, 0, 1), f = w.face, e = smooth(0, 1, this.k), c = Math.cos(d.yaw), s = Math.sin(d.yaw), side = f[0] * c + f[2] * s, fwd = -f[0] * s + f[2] * c;
    _p.set(lerp(w.a[0], w.b[0], u) - f[0] * w.off, lerp(w.a[1], w.b[1], u) - 0.2, lerp(w.a[2], w.b[2], u) - f[2] * w.off); if (e < 1) _p.lerpVectors(this.x0, _p, e); d.world(_p.x, _p.y, _p.z, _b);
    p.pos.copy(_b); p.deck = d; p.deckK = 1; p.vel.set(0, 0, 0); p.yaw = Math.atan2(-side, -fwd); p.grounded = true; p.airT = 0; p.restK = 1; p.wet = Math.max(0, -_b.y);
    if (I.buffered('jump', 0.13)) { this.letGo(-side * 2.4, 3.4, -fwd * 2.4); say('jump', 0.6); return; }
    if (this.s >= this.len && go > 0) { this.on = null; this.wait = G.t + 0.9; p.rst.pose = null; p.restK = 0; d.world(w.to[0], w.to[1], w.to[2], _a); p.boarding = d; p.mode = 'mantle'; p.u = 0.12; p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x: _a.x, y: _a.y, z: _a.z, secs: 0.75 }; return; }
    if (this.s <= 0 && go < 0) { if (w.from === 'deck') { /* down over the rail onto her planks */ d.world(w.a[0] + f[0] * 0.75, this.ship.H.deckAt(w.a[2] / this.ship.H.L), w.a[2], _a); this.on = null; this.wait = G.t + 0.6; p.rst.pose = null; p.restK = 0; p.boarding = d; p.mode = 'mantle'; p.u = 0.3; p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x: _a.x, y: _a.y, z: _a.z, secs: 0.6 }; } else this.letGo(-side * 1.2, 0, -fwd * 1.2); }
  },
};
/* hand over hand: a hand and the other side's foot go up together, a hold at a time (`rs.pose`, actors/anim.js) */
function pose(P, A, e, h, hipsY) {
  const st = Climb.on ? Climb.on.step : 0.45, k = Climb.ph / 2, q = (o) => { const f = (((k + o) % 1) + 1) % 1; return f < 0.5 ? lerp(-0.5, 0.5, smooth(0, 0.5, f)) : lerp(0.5, -0.5, (f - 0.5) * 2); }, a = q(0) * st, b = q(0.5) * st, z = -(Climb.on ? Climb.on.off : 0.3) - 0.03;
  P.rw = P.lw = 1; P.rh.set(0.17, 1.5 + a, z); P.lh.set(-0.17, 1.5 + b, z); P.rd.set(0, 0.3, -1); P.lean = 0.06; P.crouch = 0; P.twist = a * 0.12; P.head = 0.18; A.f0.set(0.12, 0.3 + b, z + 0.1); A.f1.set(-0.12, 0.3 + a, z + 0.1); return hipsY - 0.05;
}
