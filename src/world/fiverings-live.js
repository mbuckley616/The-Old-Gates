/* global THREE */
// The five rings as something that goes on (Session 3837; world/fiverings.js built them): the flight, the rings' light and their notes, the rising air, the
// set of the sea back to the quay, and what is had for all five.
//   A flight begins at the first ring that is glided through, and ends when the feet or the water are touched. A ring lit in it gives back all the magicka
// one has, and a push. Five in one flight, and it is done for good (`rings:open`, the world's): they stay lit, and a great column of rising air stands past
// the last of them from then on, as high as the court that hangs there. Fewer, and they go dark one after another, and it is to be flown again.
//   Nobody is hurt by missing: over the water here a fall costs nothing, and the sea sets back along the rocks to the quay.
// All of it is kept in the third ring's own numbers, which are the sea's while a ship is near (`Rings.pinned`; game/crossing.js moves them there).
import { G, say } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { ringSounds } from '../core/ringsounds.js';
import { flag, setFlag } from '../game/state.js';
import { LIFTS } from '../game/lifts.js';
import { Zones } from './collide.js';
import { perch } from '../render/perched.js';
import { U } from '../render/shared.js';
import { AIR, COURT, DIR, FIRST, GREAT, MADE, OPEN, QUAY, RINGS, at, back } from './fiverings.js';
import { clamp, damp, smooth } from '../core/util.js';

ringSounds(KIT.def, KIT);
const PUSH = { secs: 0.9, a: 15 }, SET = 5.2, _v = new THREE.Vector3(), flow = { x: 0, z: 0 };
const gulls = () => MADE.tops.flatMap((t, i) => [0, 1, 2].map((k) => { const a = i * 1.7 + k * 2.2; return [t.x + Math.cos(a) * t.r * 0.7, t.top + 0.03, t.z + Math.sin(a) * t.r * 0.7, a * 57, 0.8]; }));

export const Rings = {
  pinned: false, made: false, lit: [], flown: false, was: null, wasU: 0, push: 0, glide: -9, out: null, wake: 0, seen: 0, keep: false, columns: [],
  get open() { return !!flag('rings:open'); },
  /* once, as the sea is made. `m`: the mesh of its rocks, which carries the rest of it wherever it stands */
  build(m) {
    if (this.made) return; this.made = true; for (const r of MADE.rings) m.add(r.g); m.add(MADE.court.g, MADE.surf, MADE.glow, this.feet()); this.lit = MADE.rings.map(() => false); for (const r of [...MADE.rings, MADE.court]) { const lum = r.mat.userData.u.uLight; Object.assign(r, { k: 0, glow: 0, had: 0, lum, col: lum.value.toArray() }); }
    for (const q of [...AIR, GREAT]) { const [x, z] = at(q.u, q.v), l = { id: q.id, zone: null, x, z, r: q.r, tall: q.tall, rise: q.rise, floor: 0.3, base: 0.3, air: true, core: 0.85, soft: q === GREAT ? 1.9 : 0.7 + q.rise * 0.13 }; if (q === GREAT) l.hold = 9; this.columns.push(l); LIFTS.push(l); }
    const [x, z] = at(COURT.u + 3.6, COURT.v), here = () => this.pinned; G.emit('built', 'sea', { chests: [{ id: 'sea-rings', zone: 'sea', x, z, y: COURT.y, yaw: Math.atan2(-(MADE.court.x - x), -(MADE.court.z - z)), reach: 3 }] }); this.chests = (G.chests || []).filter((q) => q.def.id === 'sea-rings'); this.boxes = []; for (const l of Zones.sea.grid.values()) for (const it of l) if (Math.hypot(it.x - x, it.z - z) < 1.5 && it.y0 > 90 && !this.boxes.includes(it)) this.boxes.push(it);
    (Zones.sea.landings || (Zones.sea.landings = [])).push(...[[QUAY.x + QUAY.hx + 3.5, QUAY.z + 1.5, 6], [QUAY.x - QUAY.hx - 3.5, QUAY.z + 1.5, 6], [QUAY.x, QUAY.z + 4, 8]].map(([a, b, r]) => ({ x: a, z: b, r, wide: r, rings: true })));
    const air = Zones.sea.air; Zones.sea.air = (p, dt) => this.set(p) || (air ? air(p, dt) : null);
    perch({ region: 'sea', id: 'sea:rings', kind: 'gull', at: gulls(), near: 9, r: 16, up: 7, far: 420, when: here }); this.pin(false, true);
  },
  /* the foot of each column on the water: white water that goes round, seen from over it, and less of it the weaker the air is */
  feet() {
    const g = new THREE.Group(); g.name = 'sea:rings:feet'; this.foot = [...AIR, GREAT].map((q, i) => {
      const [x, z] = at(q.u, q.v), P = new THREE.PlaneGeometry(q.r * 2.3, q.r * 2.3); P.rotateX(-Math.PI / 2); const m = new THREE.Mesh(P, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight, noiseTex: U.noiseTex, uK: { value: 0 }, uR: { value: q.r } },
        vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uTime, uNight, uK, uR; uniform sampler2D noiseTex; varying vec2 vP;
          void main() { float r = length(vP) / uR, a = atan(vP.y, vP.x); if (r > 1.12) discard; vec2 q = vec2(cos(a - uTime * 0.5 + r * 3.4), sin(a - uTime * 0.5 + r * 3.4)) * r * uR; float n = texture2D(noiseTex, q * 0.045).r, f = texture2D(noiseTex, q * 0.16 + 0.3).g, arm = 0.5 + 0.5 * sin(a * 3.0 - uTime * 1.5 + r * 9.0 + n * 4.0);
            float rim = smoothstep(0.55, 0.9, r) * smoothstep(1.12, 0.94, r), k = rim * (0.35 + 0.65 * smoothstep(0.35, 0.7, f + 0.25 * arm)) + 0.6 * smoothstep(0.1, 0.4, r) * smoothstep(0.95, 0.5, r) * smoothstep(0.62, 0.9, arm * 0.7 + f * 0.6);
            gl_FragColor = vec4(vec3(0.86, 0.94, 0.96) * mix(1.0, 0.22, uNight), min(k * uK, 0.9)); }` })); m.position.set(x, 0.35, z); m.renderOrder = 7; m.name = 'sea:rings:water:foot' + i; m.visible = false; m.userData.want = q === GREAT ? 1.5 : q.rise * 0.13; g.add(m); return m; }); return g;
  },
  pin(on, now) {
    if (!this.made || (on === this.pinned && !now)) return; this.pinned = on; for (const b of this.boxes) b.dead = !on; for (const c of this.chests) c.group.visible = on && G.zone === 'sea'; for (const q of Zones.sea.landings || []) if (q.rings) q.r = on ? q.wide : 0; this.airs(); this.was = null; if (!on) { this.lit.fill(false); this.flown = false; }
  },
  airs() { this.columns.forEach((l, i) => { l.zone = this.pinned && (i < 4 || this.open) ? 'sea' : null; }); },
  /* the sea's set: a swimmer among the rocks is carried back along them, down their lee side, to the quay */
  /* (it lets go by the quay itself and round your ship: it ran at 5.2 m a second right up to the west end, and nobody could swim from the quay to a ship ten metres off its other side; Session 3860) */
  set(p) {
    if (!this.pinned || p !== G.player || p.zone !== 'sea' || p.grounded && p.wet < 0.6 || p.wet < 0.6 || p.deck || p.icy) return null; const [u, v] = back(p.pos.x, p.pos.z), qx = QUAY.x - QUAY.hx - 6 - p.pos.x, qz = QUAY.z + 2 - p.pos.z, d = Math.hypot(qx, qz); if (d < 7 || u > 330 || u < -240 || Math.abs(v) > 110) return null;
    let x, z; if (d < 60) { x = qx / d; z = qz / d; } else { const b = clamp((-27 - v) * 0.05, -1, 1), l = Math.hypot(1, b); [x, z] = at(-1 / l, b / l); } const k = SET * smooth(5, 22, d) * (1 - smooth(260, 330, u)) * (1 - smooth(80, 110, Math.abs(v))) * smooth(12, 30, Math.hypot(Math.max(0, Math.abs(p.pos.x - QUAY.x) - QUAY.hx), Math.max(0, Math.abs(p.pos.z - QUAY.z) - QUAY.hz))) * (G.sail ? smooth(18, 36, Math.hypot(G.sail.x - p.pos.x, G.sail.z - p.pos.z)) : 1); flow.x = x * k; flow.z = z * k; return flow;
  },
  /* one ring flown through */
  pass(i) {
    const p = G.player, r = MADE.rings[i]; this.push = PUSH.secs; p.mp = p.mpMax; this.flown = true; r.glow = 1; if (this.open) { say('ring_note' + i, _v.set(r.x, r.y, r.z), 0.8); return; } if (this.lit[i]) return; this.lit[i] = true; const n = this.lit.filter(Boolean).length; say('ring_note' + (n - 1), p.pos, 1); this.ring(r, 60);
    if (n === 5) this.all();
  },
  /* all five in one flight */
  all() {
    setFlag('rings:open'); this.airs(); this.wake = G.t; for (const r of MADE.rings) r.glow = 1.3; MADE.court.glow = 1.3; const [x, z] = at(GREAT.u, GREAT.v); say('ring_all', G.player.pos, 1); G.cam.shake(0.25); this.boil = G.t + 5; this.bx = x; this.bz = z; G.emit('banner', 'The rings are awake', ''); G.emit('save');
  },
  ring(r, n) { if (G.noDraw || !G.fx) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = 1 + Math.random() * 0.15, X = Math.cos(a) * OPEN[0] * k, Y = Math.sin(a) * OPEN[1] * k; G.fx.glow.emit(r.x - DIR[1] * X, r.y + Y, r.z + DIR[0] * X, DIR[0] * (6 + Math.random() * 10), Math.sin(a) * 1.5, DIR[1] * (6 + Math.random() * 10), 0.7 + Math.random() * 0.7, 0.06, 0.9, 0.95, 1, 0.9, 0, 0.4); } },
  /* a flight that is over with fewer than five: they go out one after another, the last of them first */
  done() { this.flown = false; if (this.open || !this.lit.some(Boolean)) return; this.out = { t: 0.5, l: this.lit.map((q, i) => (q ? i : -1)).filter((i) => i >= 0).reverse() }; },

  fly(dt) {
    const p = G.player; if (p.zone !== 'sea' || p.dead) { this.was = null; if (this.flown) this.done(); return; } const P = p.pos, w = this.was, [u] = back(P.x, P.z);
    if (!p.grounded && p.wet < 0.1 && Zones.sea.groundAt(P.x, P.z, P.y + 0.5) < 0.2) p.softFall = true; if (p.gliding) this.glide = G.t; if (this.keep && !p.grounded) this.keep = false;
    if (w && Math.abs(u - this.wasU) < 12) MADE.rings.forEach((r, i) => {
      const c = RINGS[i].u; if ((this.wasU - c) * (u - c) > 0 || u === this.wasU) return; const t = (c - this.wasU) / (u - this.wasU), x = w.x + (P.x - w.x) * t - r.x, z = w.z + (P.z - w.z) * t - r.z, y = w.y + (P.y - w.y) * t + 0.9 - r.y, v = back(x, z)[1];
      if ((v / (OPEN[0] + 1.6)) ** 2 + (y / (OPEN[1] + 1.4)) ** 2 < 1 && !p.grounded) { if (G.t - this.glide < 0.5) this.pass(i); else this.late = { i, t: G.t }; }
    });
    /* (through the first of them one comes at a run, and the wings are open an instant after) */
    if (this.late) { if (p.gliding) { this.pass(this.late.i); this.late = null; } else if (G.t - this.late.t > 1 || p.grounded) this.late = null; }
    (this.was || (this.was = new THREE.Vector3())).copy(P); this.wasU = u;
    if (this.push > 0) { this.push -= dt; if (p.gliding) { const a = PUSH.a * dt; p.vel.x += p.fx * a; p.vel.z += p.fz * a; } }
    if (this.open && p.gliding) { const [x, z] = at(GREAT.u, GREAT.v); if (Math.hypot(P.x - x, P.z - z) < GREAT.r) p.mp = p.mpMax; }
    if (this.flown && !this.keep && (p.grounded || p.wet > 0.3)) this.done();
  },
  light(r, on, dt, eye, i) {
    r.k = damp(r.k, on ? 1 : 0, on ? 3 : 1.6, dt); r.glow = damp(r.glow, 0, 0.9, dt); r.had = damp(r.had, this.open && G.t - this.wake > 7 ? 0.45 : 0, 0.6, dt); const near = smooth(95, 25, Math.hypot(eye.x - r.x, eye.y - (r.y || COURT.y), eye.z - r.z)); r.lum.value.set(...r.col.map((c) => c * (0.07 + 1.18 * Math.max(r.k, Math.min(1, r.glow))))); r.st.set(r.k, near, r.glow, r.had * (1 - Math.min(1, r.glow)));
    if (i < 0) return; const t = G.t, k = 1 - r.k, e = k * k * (3 - 2 * k);
    for (const q of r.parts) {
      const w = Math.sin(t * 0.5 + q.seed), o = 0.05 * r.k + 0.22 * Math.min(1, r.glow); if (q.side === 'slab') { q.m.position.set(q.dir[0] * o, 0.05 * Math.sin(t * 0.37 + q.seed) - 0.3 * e, 0); q.m.rotation.z = 0.012 * w; continue; }
      if (q.at) { q.m.position.set(q.at[0] + q.home[0] + q.dir[0] * o + e * 0.13 * w, q.at[1] + q.home[1] + q.dir[1] * o - e * (0.2 + 0.1 * Math.sin(t * 0.43 + q.seed)), e * 0.3 * Math.sin(q.seed * 3)); q.m.rotation.set(e * 0.3 * Math.sin(q.seed), e * 0.35 * Math.cos(q.seed * 2 + t * 0.2), e * 0.3 * w); continue; }
      q.m.rotation.z = q.slip * e + 0.006 * w * r.k; q.m.position.set(q.home[0] + q.dir[0] * o * (0.6 + q.b * 0.4), q.home[1] + q.dir[1] * o * (0.6 + q.b * 0.4), 0);
    }
  },
  update(dt) {
    if (!this.made) return; for (const c of this.chests) c.group.visible = this.pinned && G.zone === 'sea'; const open = this.open; if (open !== this.wasOpen) { this.wasOpen = open; this.airs(); } if (!this.pinned || G.paused) return; const p = G.player; this.fly(dt);
    if (this.out) { this.out.t -= dt; if (this.out.t <= 0) { const i = this.out.l.shift(); if (i === undefined || open) this.out = null; else { this.out.t = 0.32; if (this.lit[i]) { this.lit[i] = false; const r = MADE.rings[i]; if (G.sound) G.sound.play('ring_out', { vol: 0.7, pitch: 0.8 + i * 0.12, at: _v.set(r.x, Math.min(r.y, p.pos.y + 12), r.z) }); } } } }
    const n = this.lit.filter(Boolean).length; if (n && (!open || G.t - this.wake < 9) && G.sound) G.sound.hold('rings', open ? 1 - smooth(5, 9, G.t - this.wake) : 1, n / 5); if (open && G.t - this.wake > 9) this.lit.fill(false);
    MADE.rings.forEach((r, i) => this.light(r, open || this.lit[i], dt, G.camera.position, i)); this.light(MADE.court, open, dt, G.camera.position, -1);
    this.foot.forEach((m, i) => { const u = m.material.uniforms.uK; u.value = damp(u.value, i < 4 || open ? m.userData.want : 0, 0.8, dt); m.visible = u.value > 0.02; });
    if (G.noDraw || !G.fx) return;
    if (this.boil > G.t) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * GREAT.r, x = this.bx + Math.cos(a) * d, z = this.bz + Math.sin(a) * d; G.fx.soft.emit(x, 0.2, z, -Math.sin(a) * 5, 6 + Math.random() * 13, Math.cos(a) * 5, 0.9 + Math.random() * 0.9, 0.12 + Math.random() * 0.3, 0.86, 0.93, 0.95, 0.55, 5, 0.5, 0.4); }
    if (p.wet > 0.6 && p.blow === flow && Math.random() < dt * 14) { const x = p.pos.x + (Math.random() - 0.5) * 12, z = p.pos.z + (Math.random() - 0.5) * 12; G.fx.soft.emit(x, p.waterY + 0.06, z, flow.x * 1.3, 0.1, flow.z * 1.3, 0.9, 0.09, 0.9, 0.96, 0.98, 0.5, 0, 0.3, 0.1); }
  },
};
G.fiverings = Rings;
