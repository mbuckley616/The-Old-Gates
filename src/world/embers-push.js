/* Whatever in the Crypt of Embers is heaved at with a held key (Session 3659): the ring's stone door and the last grille. His
   note of 26 Dec 2026: "pressing E to push it open has no animation, so you cannot tell if you're doing anything or not."
   So a push is answered at once and all the way: the hands are on the thing, the body is in it, the feet work, the thing
   gives by shoves, and the prompt fills. Let go, or be struck, and it stays where it had got to: nothing is lost of it.
   o = { take: seconds from shut to open, label, at(k) => [x, z, yaw] where the body stands, hands(P, k, e) sets them (e: how hard,
         0 to 1), shove(k): a shove begins, done(play),
         view: { pos, at, fov } where it is seen from, if the eye behind you could not see it } */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';

export const SHOVE = 0.85, WORK = 0.6;   /* a shove, and how much of it moves the thing; the rest is the feet set again */
const mv = [0, 0];
export class Heave {
  constructor(o) { this.o = o; this.k = 0; this.on = false; this.pose = (P) => { o.hands(P, this.k, this.e); }; this.e = 0; }
  begin(play) { const p = G.player; Object.assign(this, { on: true, t: 0, n: -1, hp: p.hp, play, e: 0 }); const v = this.o.view; if (v) G.cam.frame(v.pos, v.at, v.fov, 0.45); this.tick(p, 0); }
  stop() { if (!this.on) return; this.on = false; if (G.player.pose === this.pose) G.player.pose = null; if (this.o.view) G.cam.release(0.9); }
  tick(p, dt) {
    if (!this.on) return; const o = this.o, [x, z, yaw] = o.at(this.k), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let away = false; if (Input.move(mv)) { const s = Math.sin(G.cam.yaw), c = Math.cos(G.cam.yaw), wx = c * mv[0] - s * mv[1], wz = -s * mv[0] - c * mv[1]; away = wx * fx + wz * fz < -0.25; }
    if (p.dead || p.mode !== 'move' || p.act || p.hp < this.hp - 0.5 || away || !Input.down('interact')) { this.stop(); return; }
    this.t += dt; const u = (this.t % SHOVE) / SHOVE, n = Math.floor(this.t / SHOVE), r = u < WORK ? Math.sin(u / WORK * Math.PI) : 0; if (n > this.n) { this.n = n; o.shove(this.k); }
    this.e += (0.45 + 0.55 * r - this.e) * Math.min(1, dt * 14); this.k = Math.min(1, this.k + dt / o.take * r * Math.PI / 2 / WORK);
    /* carried with it: onto its place in the first moment, and forward as it gives */
    const q = Math.min(1, dt * 12), nx = p.pos.x + (x - p.pos.x) * q, nz = p.pos.z + (z - p.pos.z) * q; if (dt) { p.vel.x = (nx - p.pos.x) / dt; p.vel.z = (nz - p.pos.z) / dt; } p.pos.x = nx; p.pos.z = nz; p.yaw = yaw; p.armed = false; p.pose = this.pose;
    G.held = { label: o.label, k: this.k, t: G.t };
    if (this.k >= 1) { this.stop(); o.done(this.play); }
  }
}
/* a short reach of the hand, for what is done with one press (a torch taken from its stand, or lit again): there, and back */
export function reach(to, secs = 0.7) { const t0 = G.t, p = G.player, fn = (P) => { const u = (G.t - t0) / secs; if (u >= 1 || u < 0) { if (p.pose === fn) p.pose = null; return; } const k = Math.sin(Math.PI * u); to(P, k); }; p.pose = fn; }
