/* global THREE */
// The fog that stays (Session 3817; docs/regions/the-sea.md, the fifth of its seven places): a bank of fog in the open sea that never lifts, with eleven
// ships in it moored side by side and nobody aboard. world/fogships.js says which ships and what joins them. This is what goes on there.
//   The fog is the haze itself, thicker in one round place (`MURK`, render/shared.js): nothing is hung in the air to be seen edge on. The sea is calm in it (`CALM`, world/swell.js).
//   Each ship rides what swell there is at her own weight, and each crossing is laid afresh every step between the two it is fast to. Nothing else moves, but for one plank.
//   How the way back is found is the player's own doing: each ship has a lantern on a post, dark, and one that is lit is seen through the fog twice as far as the ship it
// stands on. Your own ship shows a light at her stern and rings her bell for as long as you are in the fog.
//   What is remembered are flags of the world's: a lantern lit (`fog:lamp:<n>`), the plank that went (`fog:plank`), and the chest.
//   Everything here is kept in the raft's own numbers, which are the sea's while a ship is near (`Fog.pinned`; game/crossing.js moves them there).
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Input } from '../core/input.js';
import { U, lambert } from '../render/shared.js';
import { Drops } from '../game/drops.js';
import { Zones } from './collide.js';
import { Deck } from './deck.js';
import { GLOWS } from './cavedark.js';
import { Mesher, SURF } from './kit.js';
import { Swell } from './swell.js';
import { wayOf } from '../actors/climb.js';
import { THINGS } from './seachart.js';
import { SHIP } from './ship.js';
import { line } from './hamlet.js';
import { LINKS, SHIPS, raise } from './fogships.js';
import { OLD, beam, spar } from './fogship-kit.js';
import { Finds } from './fogfinds.js'; import { CHEST, Tie } from './fogtie.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';

const Q = THINGS.fog, V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), N = SHIPS.length;
/* metres: how wide the bank is from its middle and how high; `thick`: how much of it there is to a metre (a hull is half gone at 15 of them and gone at 35).
   `light`: how many metres take two thirds off a lantern; `bell`: seconds between one stroke of your ship's and the next */
export const BANK = { r: 230, h: 66, thick: 0.052, light: 34, bell: 7 };
/* a plank that goes: seconds from the crack, once you are off it, until it falls */
const GOES = 0.9;
/* the ropes that hold them to one another: [ship, x, y, z] in the raft's plan, twice */
const LINES = [['tub', 19.6, 2.8, 12], ['long', 17.6, 1.3, 14], ['tub', 19.8, 2.8, 23], ['long', 17.7, 1.3, 25], ['long', 13.3, 1.3, 15], ['carrack', 11.3, 4.1, 18], ['long', 13.3, 1.3, 27], ['carrack', 11.4, 5.7, 30], ['carrack', 3.5, 4.1, 20], ['galley', 0.9, 1.9, 18], ['carrack', 3.5, 5.7, 31], ['galley', 0.9, 1.9, 30], ['galley', -4.4, 1.9, 21], ['lugger', -6.6, 2.0, 19], ['galley', -4.3, 1.9, 14], ['lugger', -6.9, 2.0, 13.4],
  ['junk', -11.1, 3.0, -21], ['hulk', -8.5, 4.4, -26], ['junk', -11, 5.3, -32], ['hulk', -8.6, 4.4, -37], ['hulk', -1.2, 4.4, -29], ['lighter', 3, 1.4, -27], ['hulk', -1.6, 4.4, -40], ['lighter', 3.4, 1.4, -37], ['lighter', 9, 1.4, -31], ['great', 17, 6.7, -23], ['cutter', 13.6, 2.4, -6.1], ['great', 15.7, 6.8, -9], ['cutter', 13.6, 2.4, -2.9], ['great', 16, 6.8, 0], ['great', 22, 8, 2], ['tub', 22.4, 4.2, 7.4]];

export const Fog = {
  made: false, pinned: false, k: 0, ships: [], links: [], lamps: [], chest: null, push: 0, creak: 2, lap: 1, bell: 3, knock: 5, plank: null, root: null, up: null, thick: BANK.thick, want: undefined,
  /* once, as the sea is made. `root`: what is drawn there */
  build(root) {
    if (this.made) return; this.made = true; this.root = new THREE.Group(); this.root.name = 'sea:fog'; root.add(this.root);
    for (const row of SHIPS) {
      const M = new Mesher(3817 + row.n), d = new Deck('fog:' + row.id, 'sea', { out: () => 1e9, reach: 30, low: -1e6 }); raise(row, M, d); d.reach = [].concat(row.s)[0].L / 2 + 19; const m = M.mesh('sea:fog:' + row.id); m.castShadow = m.receiveShadow = m.matrixAutoUpdate = true; this.root.add(m); d.lay();
      this.ships.push({ row, d, m, y: 0, p: 0, r: 0, ph: row.n * 1.7 });
    }
    this.place(0, true);
    for (const q of LINKS) this.links.push(this.link(q)); this.ropes(); this.lights();
    const c = SHIPS[N - 1], [cx, cz] = this.out(c, c.chest[0], c.chest[1]), n = Zones.sea.n; G.emit('built', 'sea', { chests: [{ id: CHEST, loot: [['cast_off', 1]], gold: 60, zone: 'sea', x: cx, z: cz, y: 2.62, yaw: c.yaw }] }); this.chest = (G.chests || []).find((q) => q.def.id === CHEST);
    for (const l of Zones.sea.grid.values()) for (const it of l) if (it.id === n) it.dead = true;   /* (its box is the ship's own, that goes with her) */ this.ships[N - 1].d.body.box(c.chest[0], c.chest[1], 0.55, 0.36, 0, 1.6, 3.2);
    const was = G.surfaceAt; G.surfaceAt = (x, z) => (Fog.pinned && G.zone === 'sea' && Fog.on(G.player.pos) ? 'step_wood' : was(x, z)); Finds.build(this); this.tie = new Tie(this, this.root); this.pin(false, true);
  },
  /* a ship's own place in the raft's plan, as she lies in still water, and back */
  out(s, x, z) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + x * c + z * n, s.z - x * n + z * c]; },
  own(s, x, z) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c]; },
  ship(id) { return this.ships.find((q) => q.row.id === id); },
  /* what a body on the raft stands on, a ship or a crossing, or null */
  on(p) { for (const l of [this.ships, this.links]) for (const q of l) { if (!q.d.on || q.d.far(p.x, p.z)) continue; const g = q.d.ground(p.x, p.z, p.y + 0.1, -1e9); if (g > -1e8 && Math.abs(g - p.y) < 0.4) return q; } return null; },

  /* ---------------- what joins them ---------------- */
  end([id, x, y, z]) { const s = this.ship(id), [lx, lz] = this.own(s.row, x, z); return { s, v: new V3(lx, y, lz) }; },
  link(q) {
    const a = this.end(q.a), b = this.end(q.b), len = Math.hypot(q.a[1] - q.b[1], q.a[2] - q.b[2], q.a[3] - q.b[3]), h = len / 2, w = q.w, sag = q.sag || 0, d = new Deck('fog:' + q.id, 'sea', { out: () => 1e9, reach: h + 2, low: -1e6 }), g = new THREE.Group(); g.name = 'sea:fog:' + q.id; this.root.add(g);
    const l = { q, a, b, len, d, g, dip: 0, dipTo: 0, t: -1, fell: 0, far: 0 }, low = (z) => -(sag + l.dip) * (1 - Math.pow(Math.min(1, Math.abs(z / h)), l.dip > sag ? 1 : 2)); l.low = low; d.body.floor(0, 0, w, h + 0.15, 0, (x, z) => low(z));
    const mesh = (f, at) => { const M = new Mesher(q.id.length * 77 + (at || 0)); f(M); const m = M.mesh('sea:fog:' + q.id); m.castShadow = m.receiveShadow = m.matrixAutoUpdate = true; m.position.z = at || 0; g.add(m); return m; };
    if (q.rotten) {   /* two long boards, grey and soft, that meet over a third laid under them: each half hangs from its own end when it goes */
      l.halves = [1, -1].map((e) => mesh((M) => { let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) { M.ink(k ? 0x7a7362 : 0x6c6556, SURF.wood, 0.18); const x = (k - 0.5) * w; for (let i = 0; i < 6; i++) beam(M, [x + (R() - 0.5) * 0.02, -0.03, -e * h * i / 6 * 1.0], [x + (R() - 0.5) * 0.03, -0.03, -e * h * (i + 1) / 6 * (i === 5 ? 1.02 + k * 0.05 * e : 1)], w * 0.47, 0.028); } M.ink(0x4e4a3e, SURF.wood, 0.1); for (const f of [0.12, 0.5, 0.86]) M.box(0, -0.085, -e * h * f, w * 0.95, 0.03, 0.06); M.ink(0x3c4a28, SURF.cloth, 0.3); for (let i = 0; i < 7; i++) M.box((R() - 0.5) * w * 1.5, 0.002, -e * h * R(), 0.05 + R() * 0.08, 0.008, 0.06 + R() * 0.12); }, e * h));
    } else if (q.kind === 'plank') mesh((M) => { for (let k = 0; k < 2; k++) { M.ink(k ? 0x857a64 : 0x776c58, SURF.wood, 0.14).box((k - 0.5) * w, -0.035, (k - 0.5) * 0.12, w * 0.48, 0.03, h + 0.05); } M.ink(0x5a5140, SURF.wood, 0.1); for (let z = -h + 0.3; z < h; z += 0.55) M.box(0, 0.004, z, w * 0.85, 0.014, 0.028); });
    else if (q.kind === 'rope') mesh((M) => {
      const R = (i) => { const s = Math.sin(i * 91.7) * 4373.1; return s - Math.floor(s); }; M.ink(0x8a7750, SURF.cloth, 0.1); const K = 16, up = (z) => low(z) + 0.95 + 0.1 * Math.abs(z / h);
      for (const e of [-1, 1]) for (let i = 0; i < K; i++) { const z0 = lerp(-h, h, i / K), z1 = lerp(-h, h, (i + 1) / K); spar(M, [e * w, low(z0) - 0.06, z0], [e * w, low(z1) - 0.06, z1], 0.035, 0.035, 5, false); spar(M, [e * (w + 0.12), up(z0), z0], [e * (w + 0.12), up(z1), z1], 0.026, 0.026, 5, false); line(M, [e * w, low(z0) - 0.05, z0], [e * (w + 0.12), up((z0 + z1) / 2), (z0 + z1) / 2], 0.012); line(M, [e * (w + 0.12), up((z0 + z1) / 2), (z0 + z1) / 2], [e * w, low(z1) - 0.05, z1], 0.012); }
      for (let i = 0, z = -h + 0.1; z < h; i++, z += 0.33) { if (R(i) < 0.1) continue; M.ink(R(i + 9) < 0.5 ? 0x8b6e4a : 0x765c3e, SURF.wood, 0.16); const t = (R(i + 3) - 0.5) * 0.09; beam(M, [-w - 0.04, low(z) - 0.03 + t, z + t], [w + 0.04, low(z) - 0.03 - t * 0.5, z - t], 0.11, 0.022); }
    });
    else mesh((M) => {   /* a cargo net, hauled tight between a spar at each end */
      M.ink(0x5d4f38, SURF.wood); for (const z of [-h, h]) spar(M, [-w - 0.25, -0.02, z], [w + 0.25, -0.02, z], 0.09, 0.09, 7); M.ink(0x7b6b4a, SURF.cloth, 0.12); const K = 7, J = Math.round(h * 2 / 0.3); for (let i = 0; i <= K; i++) { const x = lerp(-w, w, i / K), r = i === 0 || i === K ? 0.04 : 0.022; for (let j = 0; j < J; j++) { const z0 = lerp(-h, h, j / J), z1 = lerp(-h, h, (j + 1) / J), sg = (x_, z_) => low(z_) - 0.03 - 0.05 * (1 - (x_ / w) ** 2); spar(M, [x, sg(x, z0), z0], [x, sg(x, z1), z1], r, r, 4, false); } } for (let j = 1; j < J; j++) { const z = lerp(-h, h, j / J); for (let i = 0; i < K; i++) { const x0 = lerp(-w, w, i / K), x1 = lerp(-w, w, (i + 1) / K); line(M, [x0, low(z) - 0.03 - 0.05 * (1 - (x0 / w) ** 2), z], [x1, low(z) - 0.03 - 0.05 * (1 - (x1 / w) ** 2), z], 0.02); } }
    });
    d.lay(); if (q.rotten) this.plank = l; return l;
  },
  /* the ropes between them, drawn again as they work: one mesh, each a slack line of six lengths */
  ropes() {
    const K = 6, S = 5, n = LINES.length / 2, P = new Float32Array(n * (K + 1) * S * 3), Nn = new Float32Array(P.length), I = []; for (let l = 0; l < n; l++) for (let k = 0; k < K; k++) for (let i = 0; i < S; i++) { const a = (l * (K + 1) + k) * S + i, b = (l * (K + 1) + k) * S + (i + 1) % S; I.push(a, b, a + S, b, b + S, a + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setIndex(I); const m = new THREE.Mesh(g, lambert({ color: new THREE.Color(OLD).multiplyScalar(1.3), side: THREE.DoubleSide }, { key: 'sea:rope' })); m.name = 'sea:fog:ropes'; m.frustumCulled = false; m.castShadow = true; this.root.add(m);
    this.tied = { m, K, S, ends: LINES.map((q) => this.end(q)) };
  },
  slack() {
    const { m, K, S, ends } = this.tied, P = m.geometry.attributes.position, W = m.geometry.attributes.normal; let o = 0; for (let l = 0; l < ends.length; l += 2) { ends[l].s.d.world(ends[l].v.x, ends[l].v.y, ends[l].v.z, _a); ends[l + 1].s.d.world(ends[l + 1].v.x, ends[l + 1].v.y, ends[l + 1].v.z, _b); const dx = _b.x - _a.x, dz = _b.z - _a.z, h = Math.hypot(dx, dz) || 1, ux = -dz / h, uz = dx / h, sag = 0.25 + 0.05 * h; for (let k = 0; k <= K; k++) { const t = k / K, x = lerp(_a.x, _b.x, t), y = lerp(_a.y, _b.y, t) - 4 * sag * t * (1 - t), z = lerp(_a.z, _b.z, t); for (let i = 0; i < S; i++, o++) { const a = i / S * 6.283, c = Math.cos(a), s = Math.sin(a); P.setXYZ(o, x + ux * c * 0.045, y + s * 0.045, z + uz * c * 0.045); W.setXYZ(o, ux * c, s, uz * c); } } } P.needsUpdate = W.needsUpdate = true;
  },

  /* ---------------- the lights ---------------- */
  lights() {
    const n = N + 9, g = this.pg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    /* a small bright flame, and the fog lit round it. (No depth is written; the fog between is taken off it here, not in the shader) */
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
      vertexShader: 'attribute vec2 aLit; uniform float uPx; varying float vK; varying float vC; void main(){ vec4 q = viewMatrix * modelMatrix * vec4(position, 1.0); float d = max(-q.z, 0.3); vK = aLit.x; float s = clamp(aLit.y / d * uPx, 6.0 * uPx, 900.0); vC = clamp(0.055 * aLit.y / d * uPx, 1.6, 40.0) / s; q.xyz *= 1.0 - min(0.3, d * 0.3) / d; gl_Position = projectionMatrix * q; gl_PointSize = aLit.x > 0.0 ? s : 0.0; }',
      fragmentShader: 'varying float vK; varying float vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vK <= 0.0) discard; float e = max(1.0 - r, 0.0), c = exp(-r * r / (vC * vC)) * 2.4 + e * e * e * 0.30 + e * e * 0.05; gl_FragColor = vec4(vec3(1.0, 0.66, 0.32) * c * vK, 1.0); }' })); this.points.frustumCulled = false; this.points.renderOrder = 9; this.points.name = 'sea:fog:lamps'; this.root.add(this.points);
    this.lamps = this.ships.map((s, i) => ({ s, v: new V3(...s.row.lamp), k: 0, glow: { zone: 'sea', x: 0, y: 0, z: 0, glow: true, r: 0.12, reach: 12, dark: 0.55, color: [1, 0.62, 0.3], phase: i } })); this.mine = { zone: 'sea', x: 0, y: 0, z: 0, glow: true, r: 0.12, reach: 13, color: [1, 0.66, 0.34] };
  },
  lit(i) { return i === N - 1 || flag('fog:away') /* (they keep their lamps burning now; world/fogtie.js, Session 3851) */ || flag('fog:lamp:' + (i + 1)); },
  shine(g, on) { const i = GLOWS.indexOf(g); if (on && i < 0) GLOWS.push(g); else if (!on && i >= 0) GLOWS.splice(i, 1); },
  lantern(i, dt) { const l = this.lamps[i], w = l.s.d.world(l.v.x, l.v.y, l.v.z, _c); l.k = this.lit(i) ? Math.min(1, l.k + dt * 1.4) : 0; l.glow.x = w.x; l.glow.y = w.y; l.glow.z = w.z; this.shine(l.glow, this.pinned && l.k > 0); return l; },
  glows(dt) {
    const P = this.pg.attributes.position, A = this.pg.attributes.aLit, e = G.camera.position, day = lerp(1, 0.42, 1 - U.uNight.value), t = G.t; this.points.material.uniforms.uPx.value = (G.renderer ? G.renderer.domElement.height : 720) / 720;
    const put = (i, w, k, big) => { const d = Math.hypot(e.x - w.x, e.y - w.y, e.z - w.z); P.setXYZ(i, w.x, w.y, w.z); A.setXY(i, k * day * Math.exp(-d / BANK.light) * (0.93 + 0.07 * Math.sin(t * 7.3 + i * 2) * Math.sin(t * 3.1 + i)) * 1.25, big); };
    for (let i = 0; i < N; i++) { const l = this.lantern(i, dt); put(i, l.glow, l.k, i === N - 1 ? 2600 : 2100); }
    const s = G.sail, on = this.pinned && s && s.on && this.near(s.x, s.z) < BANK.r + 60; if (on) { s.ship.deck.world(...MINE, _c); this.mine.x = _c.x; this.mine.y = _c.y; this.mine.z = _c.z; } this.shine(this.mine, !!on); put(N, this.mine, on ? 1.15 : 0, 2600); this.tie.lights.forEach((l, i) => put(N + 1 + i, l, l.k * 1.9, 2300)); /* (a lamp to each line on her) */ P.needsUpdate = A.needsUpdate = true;
  },
  /* no music in it (`G.music`, a scene's own: game/play.js) */
  quiet(on) { if (on && !this.hushed && !G.music) { this.hushed = true; G.music = 'none'; } else if (!on && this.hushed) { this.hushed = false; if (G.music === 'none') G.music = null; } },
  near(x, z) { return Math.hypot(x, z); },

  /* ---------------- each step ---------------- */
  /* the sea's numbers begin at the raft's middle, or they do not */
  pin(on, now) { if (on === this.pinned && !now) return; this.pinned = on; if (this.chest) this.chest.group.visible = on && G.zone === 'sea'; if (!on) { for (const l of this.lamps) this.shine(l.glow, false); this.shine(this.mine, false); this.up = null; if (this.tie && this.tie.phase) this.tie.far() ? this.tie.won() : this.tie.reset(); /* (far off nothing asks the lines any more: whoever drowned with one on their ship and woke elsewhere had a ship that would not go; Session 3904) */ } },
  /* where the raft lies in the loaded numbers */
  get o() { const o = G.Seas.region.origin; return [Q.x - o[0], Q.z - o[1]]; },
  place(dt, jump) {
    const [X, Z] = this.o, t = G.t;
    for (const s of this.ships) {
      const r = s.row, L = [].concat(r.s)[0].L * 0.36, cx = X + r.x, cz = Z + r.z, fx = Math.sin(r.yaw) * L, fz = Math.cos(r.yaw) * L, w = r.heavy; let y = 0, p = 0;
      if (Swell.k > 0) { const a = Swell.at(cx - fx, cz - fz), b = Swell.at(cx + fx, cz + fz), m = Swell.at(cx, cz); y = (a + b + m) / 3 * lerp(1, 0.62, (w - 1) / 1.6); p = clamp((a - b) / (2 * L), -0.03, 0.03) / w; }
      const e = jump ? 1 : 1 - Math.exp(-dt * 2.2 / w); s.y += (y - s.y) * e; s.p += (p - s.p) * e; s.r = (0.011 * Math.sin(t * 0.72 / Math.sqrt(w) + s.ph) + 0.006 * Math.sin(t * 0.41 + s.ph * 2)) / Math.sqrt(w);
      s.d.set(cx, s.y, cz, r.yaw, s.p, s.r, true); s.m.position.copy(s.d.pos); s.m.rotation.set(s.p, r.yaw, s.r, 'YXZ');
    }
  },
  lay(l) { l.a.s.d.world(l.a.v.x, l.a.v.y, l.a.v.z, _a); l.b.s.d.world(l.b.v.x, l.b.v.y, l.b.v.z, _b); const dx = _b.x - _a.x, dz = _b.z - _a.z, yaw = Math.atan2(-dx, -dz), p = Math.atan2(_b.y - _a.y, Math.hypot(dx, dz)); l.d.set((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2, yaw, p, 0, true); l.g.position.copy(l.d.pos); l.g.rotation.set(p, yaw, 0, 'YXZ'); },
  /* the middle of the bank. It is the raft's; but it goes with your ship while one of theirs is aboard her (world/fogcast.js; Session 4075) */
  mid() { const [X, Z] = this.o, q = this.tie && this.tie.lead; return q ? [X + q[0], Z + q[1]] : [X, Z]; },
  settle() { if (!this.made) return; this.place(0, true); this.tie.ways(); for (const l of this.links) this.lay(l); this.slack(); this.drift(); },
  drift() { const [X, Z] = this.mid(), on = G.zone === 'sea'; U.uMurk.value.set(X, Z, BANK.r, on ? this.thick : 0); U.uMurkB.value.set(BANK.h, G.t * 0.004, G.t * 0.0026); },
  update(dt) {
    if (!this.made) return; this.thick = this.want > 0.2 ? this.want : damp(this.thick, this.want ?? BANK.thick, 0.7, dt || 0); this.drift(); if (G.zone !== 'sea') { this.root.visible = false; if (this.k) this.k = G.fogK = 0; this.quiet(false); if (this.pinned) this.pin(false); this.tie.update(dt); return; }
    const [X, Z] = this.mid(), e = G.camera.position, p = G.player, dx = e.x - X, dz = e.z - Z, far = Math.hypot(dx, dz), q = Math.hypot(far / BANK.r, e.y / BANK.h); this.k = G.fogK = smooth(1.02, 0.72, q); this.root.visible = far < 1000; this.quiet(this.k > (this.hushed ? 0.3 : 0.5)); if (this.chest) this.chest.group.visible = this.pinned; if (!this.root.visible) return;
    this.place(dt, false); for (const l of this.links) this.lay(l); this.slack(); this.goes(dt); this.glows(dt);
    this.tie.update(dt); if (!this.pinned) return; Finds.update();
    if (this.chest) { const c = SHIPS[N - 1].chest, s = this.ships[N - 1], w = s.d.world(c[0], 2.6, c[1], _c), g = this.chest.group; g.position.copy(w); g.rotation.set(s.p, s.row.yaw, s.r, 'YXZ'); this.chest.def.x = w.x; this.chest.def.y = w.y; this.chest.def.z = w.z; }
    for (const a of Drops.live) { const d = a.d; if (a.deck || a.floats || d.zone !== 'sea' || Math.hypot(d.x, d.z) > 60) continue; const y = Zones.sea.groundAt(d.x, d.z, d.y + 0.4); if (y > -1) { d.y = y; a.g.position.y = y; } }
    if (this.up) this.climbing(dt); else this.reach(dt); if (this.k > 0.02) this.sounds(dt, p);
  },
  /* the plank from the 5th to the 6th: it bends and speaks under you, and once you are over it goes. Whoever turns back half way finds it whole */
  goes(dt) {
    const l = this.plank, p = G.player; if (!l) return; const gone = flag('fog:plank');
    if (gone && l.t < 0) { l.t = 9; l.fell = 1.36; } if (gone && l.d.on) l.d.lift(); else if (!gone && !l.d.on) { l.d.lay(); l.t = -1; l.fell = 0; l.v = 0; l.far = 0; }
    if (l.d.on && this.pinned) {
      const w = l.d.local(p.pos, _c), h = l.len / 2, on = p.grounded && Math.abs(w.x) < 0.6 && Math.abs(w.z) < h && Math.abs(w.y - l.low(w.z)) < 0.35, f = 0.5 - w.z / l.len; l.dipTo = on ? 0.34 * (1 - Math.pow(Math.abs(w.z) / h, 2)) : 0;
      if (on) { const n = Math.floor(f * 5); if (n !== l.step) { l.step = n; l.d.world(0, 0, w.z, _b); say('ship_creak', _b, 0.5 + 0.12 * n); } l.far = Math.max(l.far, f); } else if (l.t < 0 && l.far > 0.8 && p.grounded && Math.hypot(p.pos.x + 21, p.pos.z - 6) < 13 && f > 0.8) { l.t = 0; l.d.world(0, 0, 0, _b); say('fog_crack', _b, 0.9); } else if (p.wet > 0.5 || f < 0.1) l.far = 0;
      l.dip = damp(l.dip, l.t >= 0 ? 0.5 : l.dipTo, 9, dt);
    }
    if (l.t >= 0 && !gone) { l.t += dt; if (l.t > GOES) { setFlag('fog:plank'); l.t = 9; l.d.lift(); l.d.world(0, -0.8, 0, _b); say('fog_crack', _b, 0.8); this.splash = 0.55; } }
    if (gone && l.fell < 1.36) { l.v = (l.v || 0) + dt * 5.5; l.fell += l.v * dt; if (l.fell >= 1.36) { l.fell = 1.36; l.v = 0; } } if (this.splash > 0 && (this.splash -= dt) <= 0) { l.d.world(0, 0, 0, _b); _b.y = 0; say('fog_lap', _b, 1); if (G.fx && !G.noDraw) for (let i = 0; i < 70; i++) G.fx.soft.emit(_b.x + (Math.random() - 0.5) * 4, 0.1, _b.z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.6, 1.6 + Math.random() * 2.6, (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 0.5, 0.12, 0.8, 0.84, 0.86, 0.45, 8, 0.5, 0.5); }
    const a = Math.atan2(l.dip, l.len / 2) + l.fell; l.halves[0].rotation.x = -a; l.halves[1].rotation.x = a;
  },

  /* ---------------- the ways up out of the water ---------------- */
  /* the net at whose foot a body is: in the water, or on what lies alongside and is a good deal lower */
  net(p) {
    const wet = p.wet > 0.6; let best = null, bd = 1e9; for (const s of this.ships) { if (s.d.far(p.pos.x, p.pos.z)) continue; const l = s.d.local(p.pos, _c); for (const u of s.row.ups) { const out = (l.x - u.x) * u.e, along = Math.abs(l.z - u.z); if (out < -0.5 || out > (wet ? 2 : 3.3) || along > 1.7 || (!wet && l.y > u.top - 1.2)) continue; const d = Math.abs(out) + along; if (d < bd) { bd = d; best = { s, u }; } } } return best;
  },
  prompt() {
    const p = G.player; if (!this.pinned || p.mode !== 'move' || p.down || p.act || p.dead || this.up) return null;
    const t = this.tie.prompt() || Finds.prompt(p); if (t) return t;
    if (p.wet > 0.6 || p.grounded) { const n = this.net(p); if (n) return { type: 'ship', label: 'Climb the net', go: () => this.climb(n) }; }
    if (p.grounded) for (let i = 0; i < N - 1; i++) { if (this.lit(i)) continue; const g = this.lamps[i].glow; if (Math.hypot(g.x - p.pos.x, g.z - p.pos.z) < 1.7 && Math.abs(g.y - 1.5 - p.pos.y) < 1.3) return { type: 'ship', label: 'Light the lantern', go: () => { setFlag('fog:lamp:' + (i + 1)); say('fog_lamp', _c.set(g.x, g.y, g.z), 0.8); p.yaw = Math.atan2(p.pos.x - g.x, p.pos.z - g.z); G.emit('save'); } }; }
    return null;
  },
  /* pushing at one is asking for it, as it is at your own ship's rungs */
  reach(dt) {
    const p = G.player, mv = this.mv || (this.mv = [0, 0]); if (p.dead || p.down || p.act || p.mode !== 'move' || !(p.wet > 0.6 || p.grounded) || G.paused || !G.control || !Input.move(mv)) { this.push = 0; return; } const n = this.net(p); if (!n) { this.push = 0; return; }
    const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0], a = n.s.row.yaw, into = -n.u.e * (wx * Math.cos(a) - wz * Math.sin(a)), l = n.s.d.local(p.pos, _c), W = this.stood || (this.stood = [0, 0]), still = Math.hypot(p.pos.x - W[0], p.pos.z - W[1]) < 1.3 * dt; W[0] = p.pos.x; W[1] = p.pos.z; this.push = into > 0.5 && Math.abs(l.z - n.u.z) < 1.15 && (still || p.wet > 0.6) ? this.push + dt : 0;   /* (brought up against something: his speed says nothing of that) */ if (this.push > (p.wet > 0.6 ? 0.33 : 0.45)) { this.push = 0; this.climb(n); }
  },
  climb({ s, u }) { const p = G.player; this.up = { s, u, at: 0 }; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = s.row.yaw + u.e * Math.PI / 2; const w = s.d.world(u.x + u.e * 0.42, 0, u.z, _c), y = Math.max(p.pos.y, s.y - 1.1); if (p.wet > 0.4) say('step_water', p.pos, 0.8); this.pull(w.x, p.pos.y + 0.02 < y ? y : p.pos.y + 0.12, w.z, 0.3 + 0.11 * Math.hypot(w.x - p.pos.x, w.z - p.pos.z)); },
  /* the net as it is drawn (`net`, world/fogship-kit.js; the one let down, world/fogtie.js), for the body on it (actors/climb.js; Session 3905) */
  netWay({ s, u }) { if (u.way) return u.way; const p = [], step = (u.rail - u.foot) / u.rows; for (let i = 0; i <= u.rows; i++) { const y = u.foot + i * step; p.push([u.side(y), y, u.z]); } return (u.way = wayOf({ p, out: [u.e, 0], y0: u.foot, step, frame: s.d, edge: [u.x, u.rail, u.z] })); },
  pull(x, y, z, secs) { const p = G.player; p.mode = 'mantle'; p.u = 0; p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x, y, z, secs, way: this.netWay(this.up), on: this.up.at === 0 }; },
  climbing() {
    const c = this.up, p = G.player; if (p.dead || p.down) { this.up = null; return; } if (p.mode === 'mantle') return;
    if (c.at === 0) { c.at = 1; const w = c.s.d.world(c.u.in, c.u.top, c.u.z, _c), h = w.y - p.pos.y; this.pull(w.x, w.y, w.z, 0.7 + h * 0.36); say('fog_rope', p.pos, 0.7); } else this.up = null;
  },

  /* ---------------- what is heard ----------------
     sound goes first in it (`G.fogK`, game/play.js, takes the wind and the birds away); what is left is near: timbers, rope, water between the hulls, and your own bell */
  sounds(dt, p) {
    const any = () => { let b = null, bd = 1e9; for (let i = 0; i < 3; i++) { const s = this.ships[Math.floor(Math.random() * N)], d = Math.hypot(s.d.pos.x - p.pos.x, s.d.pos.z - p.pos.z); if (d < bd) { bd = d; b = s; } } return b; }, still = 1 - Math.max(this.tie.gaze.hush, this.tie.hush) /* (it all goes quiet while they stare: world/fogstare.js; Session 3952) */, v = (0.4 + 0.6 * this.k) * still;
    if ((this.creak -= dt) <= 0) { this.creak = 1.6 + Math.random() * 3.6; const s = any(), l = [].concat(s.row.s)[0].L; s.d.world(0, 1, (Math.random() - 0.5) * l * 0.8, _c); say('ship_creak', _c, (0.35 + Math.random() * 0.4) * v); }
    if ((this.lap -= dt) <= 0) { this.lap = 0.9 + Math.random() * 1.8; const s = any(), h = s.row.hull, e = Math.random() < 0.5 ? -1 : 1, t = Math.random() * 1.4 - 0.7; s.d.world(e * h.half(t), 0, t * h.L, _c); say('fog_lap', _c, (0.35 + Math.random() * 0.45) * v); }
    if ((this.knock -= dt) <= 0) { this.knock = 5 + Math.random() * 8; const s = any(); s.d.world(0, 2, 0, _c); say(Math.random() < 0.5 ? 'fog_rope' : 'fog_knock', _c, (0.4 + Math.random() * 0.3) * v); }
    const s = G.sail; if (s && s.on && (this.bell -= dt) <= 0) { this.bell = BANK.bell; if (this.near(s.x, s.z) < BANK.r) { s.ship.deck.world(0, 5, -SHIP.len * 0.3, _c); const d = Math.hypot(_c.x - p.pos.x, _c.z - p.pos.z); if (G.sound) G.sound.play('fog_bell', { at: _c.clone(), vol: (0.75 * smooth(150, 6, d) + 0.12) * still, carry: [60, 240] }); } }
  },

  /* ---------------- the light ----------------
     called when the sky, the weather and the mist have set the frame's (game/crossing.js). The fog's colour is the haze's own, paler; and to an eye in it the sun is a brightness overhead and no more */
  light(k, u) {
    if (!this.made) return; const g = U.uFogColor.value, l = g.r * 0.3 + g.g * 0.55 + g.b * 0.15, night = U.uNight.value, m = this.k, C = U.uMurkC.value, s = U.uSunColor.value;
    const warm = (1 - m) * (1 - night) * 0.1; C.setRGB(lerp(g.r, l, 0.62) * 1.1 + s.r * warm, lerp(g.g, l * 1.015, 0.62) * 1.1 + s.g * warm, lerp(g.b, l * 1.04, 0.62) * 1.1 + s.b * warm); C.r = Math.max(C.r, 0.016); C.g = Math.max(C.g, 0.021); C.b = Math.max(C.b, 0.029);
    if (m <= 0) return; for (const c of [u.uZenith, u.uHorizon, u.uAway, u.uCloudLit, u.uCloudDark]) c.value.lerp(C, m);   /* (what the water shows of the sky) */
    k.sun.intensity *= 1 - 0.86 * m; s.multiplyScalar(1 - 0.86 * m); u.uSunDisc.value *= 1 - m; u.uGlow.value.multiplyScalar(1 - m); U.uAirGlow.value.y *= 1 - m; k.hemi.intensity *= 1 + 0.35 * m;
  },
};
/* your own ship's light: over her stern rail */
const MINE = [0, 6.6, SHIP.len / 2 + 0.05];
G.fog = Fog;
