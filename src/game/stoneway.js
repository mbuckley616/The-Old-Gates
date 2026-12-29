/* global THREE */
// Stone, a second try (Session 3602). Michael, 25 Dec 2026: "I think we need to revisit this one … having it be on the
// weapon doesn't feel quite right. It's almost like the player's arm needs to be made of stone … I almost feel like we need
// to do more with power/stability/defense. The player should feel immovable or tanky with this magic. Maybe sprinting
// allows them to truck enemies / knock them down ragdolled? I'm also thinking of Earthbending".
//   So, with stone lit: rock lies over your arms, and blows do not move you or stop what you are doing. Your guard raises
//   a slab out of the ground, and a blow struck behind it sends the slab at them. A strong blow sends the ground up in a
//   line, or in three if the blow went across. The sprint is a charge that knocks people down. The great jump is thrown
//   up on a pillar. The big act heaves the ground under everyone near, and three boulders come up with it, to be thrown
//   one at a time. Every number is a first guess, and none of it is in the ordinary game (game/schools.js).
import { G, say } from './ctx.js';
import { strike, PARRY_WINDOW } from './combat.js';
import { Zones } from '../world/collide.js';
import { ceilAt } from '../actors/actor.js';
import { Input } from '../core/input.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';
import { Looks } from '../fx/schoolfx.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
export const CLOCH = { post: 7, open: 1.3, firm: { cut: 0.42, cost: 3, fell: 12 },
  slab: { stop: 4, again: 0.7, ahead: 1.05, cost: 10, speed: 21, far: 20, wide: 1.35, dmg: 1.1, out: 11, up: 4.5 },
  /* what comes up under your feet: `high` metres in `secs`, and stands `stays` seconds. `r`: how far from its middle one can stand (Session 4046) */
  pillar: { high: 4.6, secs: 0.62, stays: 15, sinks: 1.4, r: 1.12, cost: 14, again: 0.5, least: 1.4 },
  ridge: { far: 9.5, side: 6.5, speed: 17, wide: 0.95, dmg: 0.5, out: 3.5, up: 7.5 },
  run: { speed: 11.5, rise: 0.8, grip: 5, start: 4, cost: 5, each: 3, dmg: 0.7, out: 9, up: 4.5, hit: 7 },
  heave: { cost: 45, r: 10, speed: 20, dmg: 0.8, out: 3, up: 9, big: 0.7, n: 3, secs: 15 },
  hurl: { speed: 27, far: 32, r: 2.1, dmg: 1.5, out: 9, up: 5 } };

export const Stone = {
  S: null, up: 0, slabT: -9, thrown: [], ridges: [], heaves: [], boulders: [], flung: [], pillars: [], pillarT: -9, runK: 0, hitT: 0,
  init(S) { this.S = S; },
  clear() { this.up = 0; this.thrown = []; this.ridges = []; this.heaves = []; this.boulders = []; this.flung = []; for (const q of [...this.pillars]) this.unpillar(q); this.runK = 0; },
  get on() { return this.S.lit === 'cloch' && !G.player.dead; },
  /* the slab alone: with stone lit, or as a move that was earned (`cloch:guard`; Session 4046) */
  get walls() { return this.on || (this.S.way('guard') === 'cloch' && !G.player.dead); },

  /* ---- immovable: a blow neither pushes you nor stops what you are doing, does less, and costs a little magicka */
  taken(def) { const p = G.player, F = CLOCH.firm, cost = def.fell ? F.fell : F.cost; this.firmly = this.on && !def.unfirm && (this.S.free || p.mp >= cost); if (!this.firmly) return 1; p.post = 0; if (!this.S.free) { p.mp -= cost; p.mpT = G.t; } return F.cut; },
  firm(p, kx, kz) { if (!this.firmly) return false; this.firmly = false; p.anim.flinch?.(kx, kz, 0.35); p.flash = 0.5; p.armed = true; p.combatT = G.t; G.emit('playerHurt'); G.sound?.play('rock_hit', { vol: 0.7, at: p.pos }); p.centre(_a); Looks.stone(_a.addScaledVector(_b.set(kx, 0, kz), -0.35), 9); return true; },

  /* ---- the slab */
  stops(att, tgt, def, pt) {
    if (!this.walls || this.up < 0.5 || !tgt.block || G.t - tgt.parryT <= PARRY_WINDOW + (tgt.parryBonus || 0)) return false;
    const from = def.shot ? null : att, dx = (from ? from.pos.x : pt.x) - tgt.pos.x, dz = (from ? from.pos.z : pt.z) - tgt.pos.z, l = Math.hypot(dx, dz) || 1; if ((dx * tgt.fx + dz * tgt.fz) / l < 0.3) return false;
    const p = tgt, cost = CLOCH.slab.stop * (def.big || def.fell ? 2.5 : 1); if (!this.S.free) { if (p.mp < cost) { this.fallSlab(p); return false; } p.mp -= cost; p.mpT = G.t; }
    this.shake = 0.12; p.combatT = G.t; G.sound?.play('rock_hit', { vol: 0.9, at: p.pos }); Looks.stone(_a.set(p.pos.x + p.fx * CLOCH.slab.ahead, p.pos.y + 1, p.pos.z + p.fz * CLOCH.slab.ahead), 14); G.cam?.shake(def.big ? 0.3 : 0.12); if (def.fell) this.fallSlab(p); return true;
  },
  fallSlab(p) { this.up = 0; this.slabT = G.t; Looks.stone(_a.set(p.pos.x + p.fx, p.pos.y + 0.7, p.pos.z + p.fz), 34); G.sound?.play('rock_hit', { vol: 1, pitch: 0.8, at: p.pos }); },
  /* a blow struck behind it: it goes at them. Asked first of all things a free hand may do */
  shove(p) {
    if (!this.walls || !p.block || this.up < 0.6 || !(Input.buffered('attack', 0.2) || Input.buffered('heavy', 0.2))) return false; const C = CLOCH.slab; if (!this.S.pay(C.cost)) { say('deny'); return true; }
    const yaw = p.target ? p.yawTo(p.target) : p.yaw; this.up = 0; this.slabT = G.t; this.thrown.push({ x: p.pos.x - Math.sin(yaw) * C.ahead, y: p.pos.y, z: p.pos.z - Math.cos(yaw) * C.ahead, yaw, dx: -Math.sin(yaw), dz: -Math.cos(yaw), d: 0, hit: new Set(), zone: p.zone }); if (this.thrown.length > 3) this.thrown.shift();
    this.S.show(p, 'push'); G.sound?.play('rock_rise', { vol: 1, pitch: 1.2, at: p.pos }); say('swing_heavy', p.pos); G.cam?.shake(0.25); return true;
  },

  /* ---- a strong blow: the ground goes up ahead of it, in a line, or in three if the blow went across */
  /* a pillar, up under your own feet: jump, while the guard is held. It is stood on and climbed off like any stone, and it goes back down by itself. Another cannot be raised on
     one of your own that will sink: it would go down with it. Whoever is told of it before it comes (`pillar`, one object) may move its middle, change its height, and take it
     over once it is up (`up(q)`), as the dead beacon's stumps do (world/mark-stones-beacon.js) */
  pillar(p, z) {
    const C = CLOCH.pillar, I = Input; if (!(p.block || G.t - (this.blockT ?? -9) < 0.12) || !I.pressed('jump')) return false; if (!p.grounded || p.wet > 0.5) return false; I.clear('jump');
    const under = this.pillars.find((q) => q.zone === p.zone && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < q.r + 0.3 && Math.abs(p.pos.y - q.top) < 0.4), afloat = z.decks && z.decks.some((d) => Math.abs(d.ground(p.pos.x, p.pos.z, p.pos.y, -1e9, 0) - p.pos.y) < 0.2);
    if (under || afloat || G.t - this.pillarT < C.again) { say('deny'); return true; }
    const q = { x: p.pos.x, y: p.pos.y, z: p.pos.z, r: C.r, high: C.high, stays: C.stays, zone: p.zone, t: 0, top: p.pos.y, up: null }; G.emit('pillarAt', q); /* (a place may set its middle before the room over it is measured, or say `no`: the dead beacon; Session 4099) */ if (q.no) { say('deny'); return true; } const lid = ceilAt(z, q.x, q.z, p.pos.y + p.height, p.pos.y + p.height + C.high + 0.4); if (lid < Infinity) q.high = Math.min(q.high, lid - p.pos.y - p.height - 0.25);
    if (q.high < C.least) { say('deny'); G.emit('note', 'There is no room over you for that'); return true; } if (!this.S.pay(C.cost)) { say('deny'); if (G.t - (this.shortT ?? -9) > 2.5) { this.shortT = G.t; G.emit('note', 'Not enough magicka.'); } /* (it was a small sound and nothing more: he stood at the halfway point of the beacon and thought that there was no way up; Session 4099) */ return true; }
    this.pillarT = G.t; G.emit('pillar', q); q.f = z.floor(q.x, q.z, q.r, q.r, 0, q.top, true); const R = (q.r + 0.04) ** 2; q.f.in = (x, zz) => x * x + zz * zz < R; q.box = z.circle(q.x, q.z, q.r - 0.04, q.y - 1, q.top - 0.02); this.pillars.push(q);
    p.block = false; p.vel.y = 0; p.armed = true; Looks.dustAt(q.x, q.y, q.z, 22, 3); Looks.stone(_a.set(q.x, q.y + 0.3, q.z), 18); G.sound?.play('rock_rise', { vol: 1.1, pitch: 0.8, at: p.pos }); G.cam?.shake(0.3); G.emit('jumped');
    for (const f of [...G.foes]) { if (f.dead || f.gone || f.zone !== q.zone || Math.abs(f.pos.y - q.y) > 2) continue; const dx = f.pos.x - q.x, dz = f.pos.z - q.z, l = Math.hypot(dx, dz) || 1; if (l > q.r + f.radius + 0.7) continue; if (this.S.heavyKind(f)) this.S.press(f, 0.3); else this.S.fling(f, dx / l, dz / l, 3.5, 5); }
    return true;
  },
  unpillar(q) { const i = this.pillars.indexOf(q); if (i < 0) return; this.pillars.splice(i, 1); const L = Zones[q.zone].floors, j = L.indexOf(q.f); if (j >= 0) L.splice(j, 1); Zones[q.zone].remove(q.box); },
  stand(p, dt) {
    const C = CLOCH.pillar; if (p.block) this.blockT = G.t;
    for (const q of [...this.pillars]) {
      const was = q.top; q.t += dt; const a = C.secs, b = a + q.stays; if (q.t >= a && q.up) { const f = q.up; q.up = null; q.top = q.y + q.high; q.f.y = q.top; this.unpillar(q); f(q); if (Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < q.r + 0.4 && Math.abs(p.pos.y - was) < 0.5) p.pos.y = q.top; continue; }
      const k = q.t < a ? 1 - (1 - q.t / a) ** 2 : q.t < b ? 1 : 1 - clamp((q.t - b) / C.sinks, 0, 1) ** 1.6; q.top = q.y + q.high * k; if (q.t > b + C.sinks) { this.unpillar(q); Looks.dustAt(q.x, q.y, q.z, 10, 1.6); continue; }
      const on = !p.dead && p.zone === q.zone && Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < q.r + 0.12 && p.vel.y < 1 && p.pos.y > was - 0.35 && p.pos.y < was + 0.3; q.f.y = q.top; q.box.y1 = q.top - 0.02;
      if (on) { if (q.t < a) { const d = Math.hypot(p.pos.x - q.x, p.pos.z - q.z), m = 0.55; if (d > m) { const s = Math.min(1, dt * 9) * (1 - m / d); p.pos.x += (q.x - p.pos.x) * s; p.pos.z += (q.z - p.pos.z) * s; } } p.pos.y = q.top; p.vel.y = Math.min(p.vel.y, 0); if (q.t >= a && q.t - dt < a) { G.sound?.play('rock_hit', { vol: 0.8, pitch: 0.75, at: p.pos }); G.cam?.shake(0.18); } }
      if (q.t < a && Math.random() < dt * 40) Looks.stone(_a.set(q.x + (Math.random() - 0.5) * 2, q.y + 0.1, q.z + (Math.random() - 0.5) * 2), 2); if (q.t > b - 1.6 && q.t < b && Math.random() < dt * 14) { Looks.stone(_a.set(q.x + (Math.random() - 0.5) * 1.6, q.top - 0.3, q.z + (Math.random() - 0.5) * 1.6), 2); if (on) G.cam?.shake(0.06); }
    }
  },
  using(a) { const p = G.player; return a === 'guard' ? this.up > 0.3 && this.walls : a === 'rise' ? this.pillars.some((q) => q.t < CLOCH.pillar.secs + 0.3) : !!(this.S.sw && this.S.sw.id === 'cloch' && this.S.sw.a === p.act); },
  ridge(p, across, charge) { const C = CLOCH.ridge; for (const o of across ? [-0.52, 0, 0.52] : [0]) { const yaw = p.yaw + o; const q = { x: p.pos.x, y: p.pos.y, z: p.pos.z, dx: -Math.sin(yaw), dz: -Math.cos(yaw), d: 1.1, n: 1.1, far: across ? C.side : C.far, charge, hit: this.shared || (this.shared = new Set()), zone: p.zone }; this.ridges.push(q); G.emit('ridge', q); /* (a place may ask which way it went: world/mark-stones-ice.js) */ } this.shared = null; G.sound?.play('rock_rise', { vol: 1, at: p.pos }); G.cam?.shake(0.3); },

  /* ---- the charge: the sprint, with stone on you */
  pace(p, sp, sprint, dt) {
    const C = CLOCH.run, go = this.S.charges && !p.dead && sprint && !p.icy && p.wet < 0.45 && (this.S.free || p.mp > (this.runK > 0 ? 0 : C.start)); this.runK = go ? Math.min(1, this.runK + dt / C.rise) : 0; if (!go) return sp;
    if (!this.S.free) { p.mp = Math.max(0, p.mp - C.cost * this.runK * dt); p.mpT = G.t; } return lerp(sp, C.speed * p.speedK, smooth(0, 1, this.runK));
  },
  charge(p, dt) {
    const C = CLOCH.run, S = this.S; if (p.mode !== 'move') this.runK = 0; if (!(this.runK > 0.25)) { this.runN = 0; return; } const sp = Math.hypot(p.vel.x, p.vel.z), z = Zones[p.zone];
    this.runN = (this.runN || 0) + sp * dt; if (this.runN > 1.25) { this.runN -= 1.25; this.runS = -(this.runS || 1); const x = p.pos.x - p.fx * 0.5 + p.fz * 0.3 * this.runS, zz = p.pos.z - p.fz * 0.5 - p.fx * 0.3 * this.runS; if (p.grounded) { Looks.rockTooth(x, z.groundAt(x, zz, p.pos.y + 0.6), zz, -p.fx * 0.5, -p.fz * 0.5, 0.3, 0.42, 0, 0.5); Looks.dustAt(x, p.pos.y, zz, 5, 1.6); G.sound?.play('rock_step', { vol: 0.75, at: p.pos }); G.cam?.shake(0.05); } }
    if (sp < C.hit) return;
    for (const f of [...G.foes]) {
      if (f.dead || f.gone || f.zone !== p.zone || S.of(f).hold || G.t - (S.of(f).ram || -9) < 1.2) continue; const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1; if (l > f.radius + 1.05 || Math.abs(f.pos.y - p.pos.y) > 1.8 || (dx * p.fx + dz * p.fz) / l < 0.1) continue;
      S.of(f).ram = G.t; if (!S.free) p.mp = Math.max(0, p.mp - C.each); const big = S.heavyKind(f); const how = strike(p, f, { name: 'charge', word: true, ours: true, skill: 'arcana', dmg: C.dmg, post: big ? 4 : 1.5, big: true, stop: big ? 0.1 : 0.05, unblockable: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3()), p.pos.x, p.pos.z);
      G.sound?.play('rock_hit', { vol: 1, at: f.pos }); say('body_slam', f.pos, 0.8); Looks.stone(f.centre(_a), 16); G.cam?.shake(big ? 0.5 : 0.3); if (how !== 'hit' || f.dead) continue;
      /* a little to the side it stood on, so that a charge through a crowd parts it */
      const sd = clamp((dx * p.fz - dz * p.fx) * -1, -0.5, 0.5); if (big) { S.press(f, 0.55); this.runK = 0; p.vel.multiplyScalar(0.2); } else S.fling(f, p.fx + p.fz * -sd, p.fz + p.fx * sd, C.out, C.up, { force: true });
    }
  },

  /* ---- the big act: the ground heaves outward from you, and three boulders come up with it and hang there */
  heave(p) {
    const K = CLOCH.heave; this.heaves.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: 0.8, n: 1.4, hit: new Set(), zone: p.zone }); this.boulders = Array.from({ length: K.n }, (_, i) => ({ a: i, t: 0, until: G.t + K.secs, sp: 0.5 + i * 0.13, k: 0.01, x: p.pos.x, y: p.pos.y - 0.6, z: p.pos.z }));
    Looks.quake(p.pos.x, p.pos.y, p.pos.z, K.r); say('boss_slam', p.pos, 1.1); G.sound?.play('rock_rise', { vol: 1.3, pitch: 0.7, at: p.pos }); G.cam?.shake(0.75);
  },
  hurl(p) {
    const b = this.boulders.reduce((q, e) => (!q || e.y > q.y ? e : q), null); if (!b) return false; this.boulders.splice(this.boulders.indexOf(b), 1); const H = CLOCH.hurl, t = p.target || p.assist(G.cam.yaw, H.far); if (t && !t.dead) t.centre(_a); else this.S.spot(p, H.far, _a);
    const d = _a.clone().sub(_b.set(b.x, b.y, b.z)), l = d.length() || 1, T = l / H.speed; d.multiplyScalar(1 / T); d.y += 9 * T * 0.5; this.flung.push({ ...b, k: 1, sp: 6, t: 0, vx: d.x, vy: d.y, vz: d.z, zone: p.zone }); this.S.show(p, 'throw'); G.sound?.play('gust', { vol: 0.8, pitch: 0.6, at: p.pos }); say('swing_heavy', p.pos); p.armed = true; p.combatT = G.t; return true;
  },
  burstAt(x, y, z) {
    const H = CLOCH.hurl; Looks.stone(_a.set(x, y + 0.2, z), 34); Looks.dustAt(x, y, z, 16, 3); G.sound?.play('rock_hit', { vol: 1.2, pitch: 0.8, at: _a }); G.cam?.shake(0.3);
    this.S.around(x, y + 0.5, z, H.r, { name: 'boulder', dmg: H.dmg, post: 3, big: true, stop: 0.07, unblockable: true }, null, H.out, H.up);
  },

  /* ---- every step of the game */
  tick(dt) {
    const p = G.player, S = this.S, z = Zones[p.zone]; this.shake = damp(this.shake || 0, 0, 14, dt);
    const want = this.walls && p.block && (this.on || G.t - p.parryT > PARRY_WINDOW + (p.parryBonus || 0)) /* (earned, a tap of guard is the parry and no more: the wall comes of holding; Session 4046) */ && p.grounded && p.mode === 'move' && G.t - this.slabT > CLOCH.slab.again && (S.free || p.mp >= CLOCH.slab.stop) ? 1 : 0; if (want && this.up < 0.05) { G.sound?.play('rock_rise', { vol: 0.7, pitch: 1.35, at: p.pos }); Looks.dustAt(p.pos.x + p.fx, p.pos.y, p.pos.z + p.fz, 9, 1.4); } this.up = clamp(this.up + dt / (want ? 0.16 : -0.22), 0, 1);
    this.charge(p, dt); if (this.pillars.length || p.block) this.stand(p, dt);
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const q = this.thrown[i], C = CLOCH.slab; q.d += C.speed * dt; q.x += q.dx * C.speed * dt; q.z += q.dz * C.speed * dt; const g = z.groundAt(q.x, q.z, q.y + 0.9), wall = z.blocked(q.x, q.y + 0.9, q.z, 0.3) || g > q.y + 0.9; q.y = damp(q.y, g, 20, dt); if (Math.random() < dt * 40) Looks.dustAt(q.x, g, q.z, 2, 1.2);
      for (const f of [...G.foes]) { if (f.dead || f.gone || f.zone !== q.zone || q.hit.has(f)) continue; const rx = f.pos.x - q.x, rz = f.pos.z - q.z; if (Math.abs(rx * q.dx + rz * q.dz) > 0.6 + f.radius || Math.abs(rx * -q.dz + rz * q.dx) > C.wide + f.radius || Math.abs(f.pos.y - q.y) > 2) continue; q.hit.add(f); if (strike(p, f, { name: 'slab', word: true, ours: true, skill: 'arcana', dmg: C.dmg, post: 3, big: true, stop: 0.06, unblockable: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3()), f.pos.x - q.dx, f.pos.z - q.dz) !== 'hit' || f.dead) continue; if (S.heavyKind(f)) { S.press(f, 0.4); q.d = 99; } else S.fling(f, q.dx, q.dz, C.out, C.up, { force: true }); }
      if (q.d > C.far || wall || q.zone !== p.zone) { this.thrown.splice(i, 1); Looks.stone(_a.set(q.x, q.y + 0.8, q.z), 40); Looks.dustAt(q.x, q.y, q.z, 14, 2.2); G.sound?.play('rock_hit', { vol: 1, pitch: 0.85, at: _a }); }
    }
    for (let i = this.ridges.length - 1; i >= 0; i--) {
      const q = this.ridges[i], C = CLOCH.ridge; q.d += C.speed * dt; let end = q.d > q.far || q.zone !== p.zone;
      while (q.n < q.d && q.n < q.far) { const x = q.x + q.dx * q.n, zz = q.z + q.dz * q.n, g = z.groundAt(x, zz, q.y + 1.2); if (Math.abs(g - q.y) > 1.3) { end = true; break; } q.y = g; const k = 0.75 + 0.5 * Math.random(); for (const s of [-1, 1]) Looks.rockTooth(x + -q.dz * 0.3 * s, g, zz + q.dx * 0.3 * s, q.dx * 0.55 - q.dz * 0.25 * s, q.dz * 0.55 + q.dx * 0.25 * s, 0.62 * k, 1.35 * k * (s > 0 ? 1 : 0.8), 0, 0.75); Looks.dustAt(x, g, zz, 4, 1.8); q.n += 0.62; }
      const x = q.x + q.dx * q.d, zz = q.z + q.dz * q.d; for (const f of [...G.foes]) { if (f.dead || f.gone || f.zone !== q.zone || q.hit.has(f)) continue; const rx = f.pos.x - q.x, rz = f.pos.z - q.z, al = rx * q.dx + rz * q.dz; if (al < 0.4 || al > q.d + f.radius || Math.abs(rx * -q.dz + rz * q.dx) > C.wide + f.radius || Math.abs(f.pos.y - q.y) > 2) continue; q.hit.add(f); if (strike(p, f, { name: 'ridge', word: true, ours: true, skill: 'arcana', dmg: C.dmg, post: 2.2, big: true, stop: 0.04, unblockable: true }, { n: ++p.swingN, charge: q.charge }, f.centre(new V3()), f.pos.x - q.dx, f.pos.z - q.dz) !== 'hit' || f.dead) continue; if (S.heavyKind(f)) S.press(f, 0.25); else S.fling(f, q.dx, q.dz, C.out, C.up); }
      if (end || z.blocked(x, q.y + 0.9, zz, 0.1)) this.ridges.splice(i, 1);
    }
    for (let i = this.heaves.length - 1; i >= 0; i--) {
      const q = this.heaves[i], K = CLOCH.heave; q.r += K.speed * dt; for (const f of [...G.foes]) { if (f.dead || f.gone || f.zone !== q.zone || q.hit.has(f)) continue; const rx = f.pos.x - q.x, rz = f.pos.z - q.z, l = Math.hypot(rx, rz) || 1; if (l > Math.min(q.r, K.r) + f.radius || Math.abs(f.pos.y - q.y) > 14) continue; q.hit.add(f); f.release?.(); if (!f.grounded) f.vel.y = Math.min(f.vel.y, -14); if (strike(p, f, { name: 'heave', word: true, ours: true, skill: 'arcana', dmg: K.dmg, post: 2, big: true, stop: 0.02, unblockable: true }, { n: ++p.swingN, charge: 1 }, f.centre(new V3()), q.x, q.z) !== 'hit' || f.dead) continue; if (S.heavyKind(f)) { S.press(f, K.big); f.act = null; } else S.fling(f, rx / l, rz / l, K.out, K.up, { force: true }); }
      if (q.r > K.r + 1) this.heaves.splice(i, 1);
    }
    if (this.boulders.length && (p.dead || S.sel !== 'cloch')) { for (const b of this.boulders) Looks.stone(_a.set(b.x, b.y, b.z), 6); this.boulders.length = 0; }
    this.boulders = this.boulders.filter((b) => { b.t += dt; const sd = [-1.15, 1.15, 0][b.a], hi = [1.95, 1.95, 2.75][b.a]; b.k = damp(b.k, 1, 6, dt); b.x = damp(b.x, p.pos.x + Math.cos(p.yaw) * sd - p.fx * 0.25, 11, dt); b.z = damp(b.z, p.pos.z - Math.sin(p.yaw) * sd - p.fz * 0.25, 11, dt); b.y = damp(b.y, p.pos.y + hi + Math.sin(b.t * 1.7 + b.a * 2) * 0.09, 6, dt); if (G.t < b.until) return true; Looks.stone(_a.set(b.x, b.y, b.z), 10); return false; });
    for (let i = this.flung.length - 1; i >= 0; i--) { const b = this.flung[i]; b.t += dt; b.vy -= 9 * dt; let done = b.t > 3 || b.zone !== p.zone; const n = 4; for (let k = 0; k < n && !done; k++) { b.x += b.vx * dt / n; b.y += b.vy * dt / n; b.z += b.vz * dt / n; if (z.blocked(b.x, b.y, b.z, 0.3) || b.y < z.groundAt(b.x, b.z, b.y + 1) + 0.3) done = true; for (const f of G.foes) if (!f.dead && !f.gone && f.zone === b.zone && Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < f.radius + 0.5 && b.y > f.pos.y - 0.4 && b.y < f.pos.y + f.height + 0.5) done = true; } if (done) { this.flung.splice(i, 1); this.burstAt(b.x, b.y - 0.3, b.z); } }
  },
  /* the great jump's look with stone lit: pebbles rise and the ground cracks as it is gathered, a pillar throws you, and the ground takes you back hard */
  feet(p, k, fly, dt) {
    const f = this.ft || (this.ft = { was: false }), g = p.pos; if (k > 0 && !fly) { this.gk = (this.gk || 0) + dt * (4 + 14 * k); while (this.gk > 1) { this.gk -= 1; const a = Math.random() * 6.283, r = 0.55 + Math.random() * 0.9 * (0.4 + k), x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; Looks.rise(x, g.y + 0.05, z); if (Math.random() < 0.4) Looks.rockTooth(x, Zones[p.zone].groundAt(x, z, g.y + 0.5), z, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.28 + 0.2 * k, 0.25 + 0.4 * k, 0, 0.3); } G.sound?.hold('charge', 0, 0); if (G.t - (this.grT || -9) > 0.45) { this.grT = G.t; G.sound?.play('rock_step', { vol: 0.4 + 0.5 * k, pitch: 0.8 + 0.3 * k, at: g }); } }
    if (fly && !f.was) { const y = Zones[p.zone].groundAt(g.x, g.z, g.y + 0.5), q = clamp(p.leapK, 0.1, 1); Looks.pillar(g.x, y, g.z, q); G.sound?.play('rock_rise', { vol: 1.1, pitch: 1.1 - 0.4 * q, at: g }); f.top = y; }
    if (fly && Math.random() < dt * 30) Looks.crumb(g.x, g.y, g.z);
    if (f.was && !fly && p.grounded) { const q = clamp(p.leapK, 0.1, 1); Looks.landed(g.x, g.y, g.z, 1.4 + 2 * q); G.sound?.play('rock_hit', { vol: 0.8 + 0.4 * q, pitch: 0.75, at: g }); G.cam?.shake(0.2 + 0.3 * q); }
    f.was = fly;
  },
  draw(p, dt) { const F = Looks.stoneFx; F.wear(p, this.on || (this.up > 0.3 && this.walls), dt, (v, n) => Looks.crumbs(v, n)); const C = CLOCH.slab; F.guard(smooth(0, 1, this.up), p.pos.x + p.fx * C.ahead, Zones[p.zone].groundAt(p.pos.x + p.fx * C.ahead, p.pos.z + p.fz * C.ahead, p.pos.y + 0.6), p.pos.z + p.fz * C.ahead, p.yaw, this.shake || 0); for (let i = 0; i < 3; i++) F.fly(i, this.thrown[i]); F.pillars(this.pillars); for (let i = 0; i < 6; i++) F.boulder(i, i < 3 ? this.boulders[i] : this.flung[i - 3]); },
};

