/* global THREE */
// The jump-in `climb-look` (Session 3905): a ladder, a rope, a ship's side and a row of ledges side by side on open ground, to look at how a body climbs
// (actors/climb.js, whose head is the call for any body). Walk against one and you are on it: forward is up, back is down, jump lets go, at the pace
// of the ships' rungs (world/coast-ships-climb.js). The ledges are caught by jumping, as every ledge is. It stands while its link is open, and nothing of it is saved.
import { G, say } from './ctx.js';
import { addSpot } from './play.js';
import { landed, paceOf, room, slip, wayOf } from '../actors/climb.js';
import { Rope } from '../world/ropes.js';
import { Input } from '../core/input.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { Mesher, SURF } from '../world/kit.js';
import { lerp, smooth } from '../core/util.js';

const ID = 'climb-look', AT = [24, 144], HIGH = 5.4, mv = [0, 0], V = new THREE.Vector3();
/* the wall's face is at x = 0 of the stand's own numbers and looks east; z runs along it */
export const Look = {
  ways: [], on: null, k: 0, push: 0, wait: 0, mesh: null, made: [], x0: V.clone(),
  make() {
    if (this.mesh) return; const [X, Z] = AT, zone = Zones.vale, M = new Mesher(3905), y0 = heightAt(X + 1, Z), top = y0 + HIGH, low = y0 - 1.5, keep = (it) => { this.made.push(it); return it; };
    const block = (x0, x1, z0, z1, y, ink = 0x8a8577) => { M.ink(ink, SURF.block, 0.08).box(X + (x0 + x1) / 2, (low + y) / 2, Z + (z0 + z1) / 2, (x1 - x0) / 2, (y - low) / 2, (z1 - z0) / 2); keep(zone.box(X + (x0 + x1) / 2, Z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, low, y - 0.05)); keep(zone.floor(X + (x0 + x1) / 2, Z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y)); };
    /* the ledges, four of them, each one's height over the last; and the wall the other three are on, which the last of them comes out on */
    for (let i = 0; i < 3; i++) block(-3.4, 0.9 - i * 1.5, -9.6, -5.4, y0 + 1.35 * (i + 1), i & 1 ? 0x7d7a6e : 0x938d7d); block(-3.4, 0, -5.4, 6, top);
    let M2 = M; const spar = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = Math.abs(d[1]) > l * 0.7 ? [1, 0, 0] : [0, 1, 0], c = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], m = Math.hypot(...c), n = c.map((v) => v / m), w = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]].map((v) => v / l), at = (p, k) => { const s = Math.sin(k * 1.0472), q = Math.cos(k * 1.0472); return [0, 1, 2].map((i) => p[i] + (n[i] * q + w[i] * s) * r); }; for (let k = 0; k < 6; k++) M2.quad(at(a, k + 1), at(a, k), at(b, k), at(b, k + 1)); };
    /* the ladder: two poles against the wall and a rung every 36 cm */
    { const z = Z - 3.4, x = X + 0.16; M.ink(0x6d5233, SURF.wood, 0.05); for (const e of [-1, 1]) spar([x, low, z + e * 0.3], [x, top + 0.02, z + e * 0.3], 0.036); M.ink(0x8a6b45, SURF.wood, 0.08); for (let y = y0 + 0.3; y < top - 0.1; y += 0.36) spar([x, y, z - 0.3], [x, y, z + 0.3], 0.022); this.ways.push({ id: 'ladder', name: 'ladder', z, off: 0.42, x, way: wayOf({ p: [[x, y0 + 0.3, z], [x, top, z]], out: [1, 0], y0: y0 + 0.32, step: 0.36, rails: 0.3, pole: 0.036, bar: 0.022, edge: [X, top, z] }) }); }
    /* the rope: from the arm of a post that stands back from the edge, hanging clear of the wall. It sways, and one goes round it at the top (world/ropes.js; Session 3955) */
    { const z = Z, x = X + 0.45, h = top + 3.2; M.ink(0x5c4329, SURF.wood, 0.05); spar([X - 1.7, top - 0.1, z], [X - 1.7, h + 0.3, z], 0.1); spar([X - 1.8, h + 0.1, z], [x + 0.25, h + 0.1, z], 0.08); spar([X - 1.7, h - 0.9, z], [X - 0.8, h + 0.06, z], 0.06); keep(zone.circle(X - 1.7, z, 0.14, top - 0.1, h + 0.3));
      const K = new Mesher(3955), foot = [x, y0 + 0.25, z], n = 34; M2 = K; K.ink(0xa58a5c, SURF.cloth, 0.12); for (let i = 0; i < n; i++) spar([x, lerp(foot[1], h, i / n), z], [x, lerp(foot[1], h, (i + 1) / n) + 0.01, z], i & 1 ? 0.024 : 0.027); spar([x, y0 + 0.22, z], [x, y0 + 0.36, z], 0.05); M2 = M;
      const line = (this.line = K.mesh('climb-look:rope')); line.castShadow = true; G.scene.add(line); this.rope = new Rope({ zone: 'vale', foot, top: [x, h, z], out: [1, 0], mesh: line }); keep(this.rope.post); this.ways.push({ id: 'rope', name: 'rope', z, off: 0.35, x, rope: this.rope, over: { y: top, into: [-1, 0], at: [X, z] }, way: this.rope.way }); }
    /* the ship's side: planks that swell out over the ground and come in again to the rail, with battens to climb */
    { const z = Z + 3.7, side = (y) => 0.25 + 0.55 * Math.sin(Math.PI * smooth(0, 1, (y - y0 + 1.2) / (HIGH + 2.2))), n = 14, R = [0x5a3c26, 0x6b4a2e, 0x64452b]; for (let i = 0; i < n; i++) { const a = lerp(low, top, i / n), b = lerp(low, top, (i + 1) / n), xa = X + side(a), xb = X + side(b); M.ink(i === n - 1 ? 0x2a211a : i === n - 4 ? 0xa88a4c : R[i % 3], SURF.wood, 0.08).quad([xa, a, z + 1.7], [xa, a, z - 1.7], [xb, b, z - 1.7], [xb, b, z + 1.7]); for (const e of [-1, 1]) M.ink(R[0], SURF.wood, 0.05).quad([X - 0.02, a, z + e * 1.7], [xa, a, z + e * 1.7], [xb, b, z + e * 1.7], [X - 0.02, b, z + e * 1.7]); } M.ink(0x2a211a, SURF.wood).quad([X - 0.05, top, z + 1.7], [X + side(top) + 0.03, top, z + 1.7], [X + side(top) + 0.03, top, z - 1.7], [X - 0.05, top, z - 1.7]);
      keep(zone.box(X + 0.3, z, 0.3, 1.7, 0, low, top - 0.05)); keep(zone.floor(X + 0.14, z, 0.16, 1.7, 0, top)); const p = []; for (let y = y0 + 0.3; y < top - 0.2; y += 0.42) { M.ink(0x9a7b50, SURF.wood, 0.1).box(X + side(y) + 0.05, y, z, 0.07, 0.035, 0.3); p.push([X + side(y) + 0.1, y + 0.03, z]); } this.ways.push({ id: 'side', name: 'ship’s side', z, off: 0.36, x: null, way: wayOf({ p, out: [1, 0], y0: y0 + 0.33, step: 0.42, edge: [X + side(top), top, z] }) }); }
    this.y0 = y0; this.top = top; this.mesh = M.mesh('climb-look'); this.mesh.castShadow = this.mesh.receiveShadow = true; G.scene.add(this.mesh);
    for (const w of this.ways) { w.foot = [this.at(w, y0) + w.off, w.z]; if (!w.spot) addSpot((w.spot = { id: 'climb-look:' + w.id, zone: 'vale', x: X - 0.7, y: top, z: w.z, r: 0.9, label: 'Climb down', when: () => !!this.mesh && !this.on, act: () => this.take(w, HIGH - 0.6) })); }
    this.tick = { update: (dt) => this.update(dt) }; G.actors.push(this.tick);
  },
  end() { if (!this.mesh) return; if (this.on) this.off(); G.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; G.scene.remove(this.line); this.line.geometry.dispose(); const F = Zones.vale.floors; for (const it of this.made) { it.dead = true; const i = F.indexOf(it); if (i >= 0) F.splice(i, 1); } this.made.length = 0; for (const w of this.ways) w.spot.when = () => false; this.ways.length = 0; const i = G.actors.indexOf(this.tick); if (i >= 0) G.actors.splice(i, 1); },
  /* how far out a way is at a height */
  at(w, y) { const P = w.way.p; if (w.x !== null) return w.x; let i = 0; while (i < P.length - 2 && P[i + 1][1] < y) i++; return lerp(P[i][0], P[i + 1][0], Math.min(1, Math.max(0, (y - P[i][1]) / (P[i + 1][1] - P[i][1])))); },
  take(w, s) { const p = G.player; this.on = w; if (w.rope) { say('fog_rope', p.pos, 0.6); return w.rope.take(p, p.pos.y > this.top - 0.5 ? w.over : null); } this.s = s; this.k = 0; this.x0.copy(p.pos); Object.assign(p, { mode: 'ride', act: null, block: false, armed: false, target: null, sneak: false, gliding: false, leaping: false, charge: -1, hung: w.way }); p.vel.set(0, 0, 0); Input.clear('jump'); say('step_wood', p.pos, 0.6); },
  /* a slide heard while it lasts, and its end */
  runs(w, p) { const v = w.way.slip || 0; if (v > 0 && G.sound) G.sound.hold(w.rope ? 'slide_rope' : 'slide_pole', smooth(0.5, 2.2, v), Math.min(1, v / 4)); },
  down(p) { landed(p); say('land', p.pos, 0.4); },
  off(x = 0, y = 0) { const p = G.player, w = this.on; this.on = null; if (w) w.way.slip = 0; if (w && w.rope) w.rope.leave(p); this.push = 0; this.wait = G.t + 0.5; p.hung = null; if (p.mode === 'ride') p.mode = 'move'; p.vel.set(x, y, 0); p.grounded = false; p.airT = 0.1; },
  update(dt) {
    const p = G.player, w = this.on; if (G.jumped !== ID) return this.end(); this.rope.step(dt); if (p.dead || p.down || G.zone !== 'vale') { if (w) this.off(); return; } const go = G.control && !G.paused && Input.move(mv);
    if (!w) {
      this.push = go && p.mode === 'move' && !p.act && G.t > this.wait && p.pos.y < this.top - 1 ? this.push : 0; const y = G.cam.yaw, into = Math.sin(y) * mv[1] - Math.cos(y) * mv[0];
      const q = go && into > 0.6 && p.mode === 'move' && !p.act && G.t > this.wait && this.ways.find((v) => Math.abs(p.pos.z - v.z) < 0.6 && p.pos.y < this.top - 1.4 && p.pos.x - this.at(v, p.pos.y) < 0.85 && p.pos.x > this.at(v, p.pos.y) - 0.3); if (!q) { this.push = 0; return; }
      this.push += dt; if (this.push > (p.grounded ? 0.12 : 0.02)) { this.push = 0; this.take(q, Math.max(0, p.pos.y - this.y0) + 0.05); } return;
    }
    if (p.mode !== 'ride') { this.on = null; w.way.slip = 0; if (w.rope) w.rope.free(p); p.hung = null; return; }
    const by = !go ? 0 : mv[1] > 0.3 ? 1 : mv[1] < -0.3 ? -1 : 0, run = Input.down('sprint');
    if (w.rope) { if (Input.buffered('jump', 0.13)) { this.off(2.4, 3.4); say('jump', p.pos, 0.6); return; } const r = w.rope.ride(p, dt, by, run, w.over); this.runs(w, p); if (r === 'foot' && w.rope.fast) say('land', p.pos, 0.4); if (w.rope.moved) { w.rope.moved = false; if (!w.way.slip) say('fog_rope', p.pos, 0.22); } if (r !== 'on') { this.on = null; this.push = 0; this.wait = G.t + 0.7; } return; }
    const was = this.s; this.k = Math.min(1, this.k + dt / 0.35); const free = this.k > 0.5, left = by < 0 || w.way.slip > 0 ? Math.min(room(p), this.s) : 1, fell = free ? slip(w.way, dt, by < 0 && run, left) : -1, v = by && fell < 0 ? paceOf(w.way, by, run) : 0; if (free) this.s += fell > 0 ? -fell : v < 0 ? -Math.min(-v * dt, left) : v * dt; this.runs(w, p); if (!w.way.slip && Math.floor(this.s / 0.42) !== Math.floor(was / 0.42)) say(w.id === 'rope' ? 'fog_rope' : 'step_wood', p.pos, 0.25);
    const y = this.y0 + this.s, e = smooth(0, 1, this.k); p.pos.set(lerp(this.x0.x, this.at(w, y) + w.off, e), lerp(this.x0.y, y, e), lerp(this.x0.z, w.z, e)); p.vel.set(0, 0, 0); p.yaw = Math.PI / 2; p.grounded = true; p.airT = 0;
    if (Input.buffered('jump', 0.13)) { this.off(2.4, 3.4); say('jump', p.pos, 0.6); return; }
    if (this.s > HIGH - 0.4 && v > 0) { this.on = null; this.wait = G.t + 0.9; p.hung = null; p.mode = 'mantle'; p.u = 0.12; p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x: AT[0] - 0.75, y: this.top, z: w.z, secs: 0.75, way: w.way }; } else if ((this.s <= 0.002 || (left <= 0.002 && room.floor)) && (v < 0 || fell >= 0)) { if (fell >= 0) this.down(p); this.off(0.8, 0); }
  },
};
export const climbLook = ({ arrived, carry, hand }) => ({
  [ID]: { name: 'Climbing: four things side by side', what: 'A test: a wall on open ground with, from the left, a ship’s side, a rope, a ladder and three ledges on it. Walk against any of the first three and you are on it: forward is up, back is down, run is a little faster, jump lets go. Hold run on the way down a rope or a ladder and you slide; let go of run and you stop sliding. Stop half way and you hang there. The rope sways, and at its top you go round it and step off to one side. At the top the use key takes you down again. Jump at the ledges to climb them.', hour: 10.5,
    say: 'Walk against the ladder, the rope or the ship’s side. Jump at the ledges.', at: [AT[0] + 7.5, AT[1] - 1, Math.PI / 2], setup() { arrived(); carry('steel_sword', 'studded_coat'); hand(20, 10, 10, 10, 5, 10, 10); }, open() { Look.make(); } },
});
