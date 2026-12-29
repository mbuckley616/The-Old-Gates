/* global THREE */
// What your own ship can take (Session 3973; Michael, 28 Dec 2026: "Hull damage / sinkable ships might be a good addition and add a layer of focus and severity to the sailing gameplay"). In
// every game since Session 4059, for whoever has a ship and the sea to sail her on.
//   how much   `S.w.hull` = { hp, holes: [{ s, z, k }] }: `hp` of 100; an open hole is at the side `s` (1 her right) and `z` metres along her (her bow is minus), with `k` of its `BOARDS` on
//   what hurts rock and ice by how fast she meets them, sand hardly at all, a raider's iron and her hull against yours, and whatever else says `hurt(n, { why, side, z })`. The waves never.
//              A blow of `HURT.hole` or more opens a hole on the side it came from. No single blow sinks one who has more than `HURT.safe` left
//   a hole     lets the sea in, and she loses a little all the while it is open: but her pumps hold her at `LEAK.floor`, so she never goes down of neglect, only of another blow
//   she tells  by the bar at her wheel, by what is heard below, by a list to the hurt side, by lying deeper, by answering her wheel late and going slower
//   patching   below, at the hole, with a hammer: `BOARDS` boards of three blows each, and it costs nothing. Walk off and what is nailed stays nailed. With the last hole shut the pumps clear her, to `PATCH` at most
//   mending    whole, by the shipwright on the quay at either harbour, for gold (world/hullyard.js)
// Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { Input } from '../core/input.js';
import { KIT } from '../core/audio.js';
import { hullSounds } from '../core/hullsounds.js';
import { Mesher, SURF } from './kit.js';
import { SHIP, half, wide } from './ship.js';
import { LF, SKIN } from './ship-below.js';
import { swing, lifted, SMALL } from '../actors/hammering.js';
import { THINGS } from './seachart.js';
import { Gangway } from './gangway.js';
import { SEA } from './sea.js';
import { lambert } from '../render/shared.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';

hullSounds(KIT.def, KIT);
export const FULL = 100, PATCH = 50, BOARDS = 3;
export const HURT = { from: 3, quay: 5 /* and in harbour, where one learns to bring her in (Session 4059) */, rock: 3.2, most: 38, sand: [8, 0.8], hole: 9, safe: 40, left: 6, iron: 5, hulls: 8 };
export const LEAK = { each: 0.25, floor: 15, clear: 3 };
/* below this much of her she is hurt enough to show it: how far she lists (radians), how much deeper she lies (metres), and what is left of her pace and of her answer to the wheel at the worst */
const SHOW = { from: 75, list: 0.085, low: 0.34, pace: 0.55, wheel: 0.5 };
/* where she can be holed: clear of the crew's bunks and table, of the casks and of the stair; at the height of a chest */
export const SPOTS = [[1, -6.2], [1, 3.8], [-1, -6.95], [-1, 2.2]];
const HY = LF + 1.08, NEED = 0.95, CLOSE = 0.72, BLOWS = 3;
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), L = SHIP.len / 2;
/* what stands out at sea that is rock or ice from the water down: its ground is a rock's though nothing solid is built on it */
const HARD = [['light', 90], ['ice', 170], ['perch', 60], ['rings', 330], ['town', 300]];

/* the board over a hole, the hammer going to it */
const NAIL = (P) => {
  const k = Hull.work; if (!k) return; const up = lifted(clamp(Hull.beat, 0, 1)), D = G.sail.ship.deck, p = G.player, c = Math.cos(p.yaw), n = Math.sin(p.yaw), sc = p.anim.scale || 1;
  const mine = (v, o) => { D.world(v[0], v[1], v[2], _c); const x = _c.x - p.pos.x, y = _c.y - p.pos.y, z = _c.z - p.pos.z; o[0] = (c * x - n * z) / sc; o[1] = y / sc; o[2] = (n * x + c * z) / sc; return o; };
  const i = k.q.k, a = mine(nailAt(k.q, i, 0.05, proud(k) + 0.006), _at), b = mine(nailAt(k.q, i, 0.05, -0.5), _in); for (let j = 0; j < 3; j++) b[j] -= a[j];
  /* from the last board's nail to this one's, over the first lift */
  if (i && k.n === k.b && k.b && Hull.beat < 0.5) { const o = mine(nailAt(k.q, i - 1, 0.05, 0.01), _lh), e = 1 - smooth(0, 0.5, Hull.beat); for (let j = 0; j < 3; j++) a[j] += (o[j] - a[j]) * e; }
  swing(P, SMALL, a, b, UPRIGHT, up, 0.24, 1.0); P.crouch = clamp((1.22 - a[1]) * 0.65, 0.03, 0.22); P.lean = 0.34 + clamp((-0.64 - a[2]) * 4, 0, 0.9) - 0.08 * up; P.head = 0.1;   /* (her side leans out over their feet: the higher the board, the further they lean to it) */
  mine(nailAt(k.q, k.q.k, 0.0, 0.085, 0.27), _lh); P.lw = 1; P.lh.set(_lh[0], _lh[1] - 0.03, _lh[2]);
};
/* the haft up and leaning in over the fist, as a nail in a wall is struck */
const UPRIGHT = [-0.85, 1, 0.05], _at = [0, 0, 0], _in = [0, 0, 0], _lh = [0, 0, 0], _c = new V3();
/* the three boards over a hole: how high each lies, its slope, its half length, how far its face is off her side. And the nail being driven, by the end of it that is at his right hand: `along` is how far short of there */
const BOARD = (i) => ({ dy: [-0.2, 0.2, 0][i], t: (i - 1) * 0.05, len: 0.62 + i * 0.03, off: i === 2 ? 0.1 : 0.055 });
const proud = (k) => 0.045 * (1 - (k.n - k.b) / BLOWS) + 0.004;
function nailAt(q, i, v, out, along = 0) {
  const b = BOARD(i), dz = q.s * (b.len - 0.09 - along), y = HY + b.dy + v + b.t * dz, z = q.z + dz, X = (zz, yy) => q.s * (wide(zz, yy) - SKIN), e = 0.05;
  /* square to her side there */
  const ny = -q.s * (X(z, y + e) - X(z, y - e)) / (2 * e), nz = -q.s * (X(z + e, y) - X(z - e, y)) / (2 * e), l = Math.hypot(1, ny, nz), d = b.off + out;
  return [X(z, y) - q.s * d / l, y - ny * d / l, z - nz * d / l];
}

export const Hull = {
  on: false, w: null, list: 0, low: 0, root: null, beat: 0, work: null, phase: '', leakT: 0, pumpT: 0, told: 0,
  get has() { return !!flag('ship') && !!flag('sea'); },
  /* how she is, for whoever shows it (the book's page of her, the harbour master): `state` 'sound' | 'hurt' | 'holed' | 'sinking' | 'wrecked'; `hp` of 100, `holes`, `goods` lying by her, and a line of plain words */
  how() { const k = this.sink, w = k.wreck, hp = Math.round(this.hp), holes = this.holes().length, goods = k.goods(), state = w ? 'wrecked' : k.going ? 'sinking' : holes ? 'holed' : hp < FULL ? 'hurt' : 'sound'; return { state, hp, holes, goods, words: { wrecked: 'She lies in the shallows off Portclare. The harbour master there can raise her.', sinking: 'She is going down.', holed: holes > 1 ? 'She has ' + holes + ' holes below. Nail boards over them.' : 'She has a hole below. Nail boards over it.', hurt: 'She is hurt. A shipwright can mend her, at Redmouth or Portclare.', sound: 'She is sound.' }[state] }; },
  get row() { return S.w.hull || (S.w.hull = { hp: FULL, holes: [] }); },
  get hp() { return this.has && S.w.hull ? S.w.hull.hp : FULL; },
  holes() { return this.has && S.w.hull ? S.w.hull.holes : []; },
  /* how much of her is gone past what she does not feel: 0 to 1 */
  get bad() { return clamp((SHOW.from - this.hp) / SHOW.from, 0, 1); },
  get pace() { return this.has ? lerp(1, SHOW.pace, this.bad) : 1; }, get wheel() { return this.has ? lerp(1, SHOW.wheel, this.bad) : 1; },

  /* ---------------- hurt ---------------- */
  /* `n` of a hundred. `side`: -1 her left, 1 her right; `z`: metres along her. True if it opened a hole */
  hurt(n, { why = 'rock', side = 0, z = 0 } = {}) {
    if (!this.has || !(n > 0) || this.sink.down) return false; const h = this.row, was = h.hp; h.hp = Math.max(was > HURT.safe || (h.told || 0) < 2 /* nobody loses her who has not been told twice (`tell`; Session 4059) */ ? Math.min(was, HURT.left) : 0, was - n); let made = false;
    if (n >= HURT.hole) { const s = side || (h.holes.length & 1 ? -1 : 1), free = SPOTS.filter(([a, b]) => a === s && !h.holes.some((q) => q.s === a && q.z === b)).sort((a, b) => Math.abs(a[1] - z) - Math.abs(b[1] - z))[0]; if (free) { h.holes.push({ s: free[0], z: free[1], k: 0 }); made = true; say('hull_burst', this.at(h.holes.at(-1)), 0.9); this.draw(); } }
    G.emit('hull', { hp: h.hp, was, why, side, hole: made }); if (h.hp <= 0) this.lost(); else this.tell(was, made); return made;
  },
  /* she is gone (world/sinking.js): but never while raiders are on her, for one fight at a time is enough */
  lost() { if ((G.raid && G.raid.on) || !this.sink.begin()) { this.row.hp = 1; G.emit('note', 'She is all but gone. Patch her.'); } },
  tell(was, made) {
    const h = this.row, hp = h.hp; if (hp < 25 && (was >= 25 || (h.told || 0) < 2)) { h.told = 2; G.emit('note', 'One more like that and she will sink.'); } else if (made) { h.told = Math.max(1, h.told || 0); G.emit('note', 'She is holed. Go below and nail boards over it.'); }
  },
  /* she has met something: game/sail.js says so, with which way off it she was pushed and how fast she was */
  struck({ x, z, fast, rock }) {
    if (!this.has) return; const s = G.sail, c = Math.cos(s.yaw), n = Math.sin(s.yaw), lx = -(x * c - z * n), lz = -(x * n + z * c), hard = rock || this.rocky(), d = hard ? clamp((fast - (s.zone === 'sea' ? HURT.from : HURT.quay)) * HURT.rock, 0, HURT.most) : Math.max(0, fast - HURT.sand[0]) * HURT.sand[1];
    if (d >= 0.5) this.hurt(d, { why: hard ? 'rock' : 'sand', side: Math.abs(lx) > 0.12 ? Math.sign(lx) : 0, z: lz * L });
  },
  rocky() { const s = G.sail; if (s.zone !== 'sea') return false; const X = s.x + SEA.origin[0], Z = s.z + SEA.origin[1]; return HARD.some(([id, r]) => Math.hypot(THINGS[id].x - X, THINGS[id].z - Z) < r); },

  /* ---------------- mended ---------------- */
  /* one more board on the hole `i`: true once it is shut */
  nail(i) { const h = this.row, q = h.holes[i]; if (!q) return false; q.k++; const shut = q.k >= BOARDS; if (shut) { h.holes.splice(i, 1); (h.shut || (h.shut = [])).push([q.s, q.z]); if (!h.holes.length) G.emit('note', h.hp < PATCH ? 'The last hole is shut. The pumps are clearing her.' : 'The last hole is shut.'); G.emit('nailed'); G.emit('save'); } this.draw(); return shut; },
  /* made whole: by the shipwright */
  whole() { S.w.hull = { hp: FULL, holes: [] }; this.told = 0; this.draw(); G.emit('hull', { hp: FULL, was: 0, why: 'mended', side: 0, hole: false }); },
  at(q, out = new V3()) { return G.sail.ship.deck.world(q.s * (wide(q.z, HY) - SKIN), HY, q.z, out); },
  near() { const s = G.sail, p = G.player; if (!this.has || this.sink.down || !s.on || p.deck !== s.ship.deck || !p.grounded || p.mode !== 'move') return -1; const l = s.ship.deck.local(p.pos, _a); if (Math.abs(l.y - LF) > 0.5) return -1; let b = -1, d = 1.3; this.holes().forEach((q, i) => { const e = Math.hypot(l.x - q.s * (wide(q.z, HY) - SKIN - NEED), l.z - q.z); if (e < d) { d = e; b = i; } }); return b; },
  prompt() { if (this.work) return null; const i = this.near(); return i < 0 ? null : { type: 'ship', label: this.holes()[i].k ? 'Go on with the boards' : 'Nail boards over the hole', go: () => this.begin(i) }; },
  begin(i) { const p = G.player; this.work = { q: this.holes()[i], n: 0, b: 0, w: S.w }; this.beat = -0.6; p.armed = false; p.pose = NAIL; this.tool(true); this.draw(); Input.clear('jump'); Input.clear('attack'); },
  quit() { const p = G.player; this.work = null; this.tool(false); this.draw(); if (p.pose === NAIL) p.pose = null; },
  /* the hammer, in the hand while the work is on; the shield is on the back for as long */
  tool(on) {
    const p = G.player, a = p.anim; if (!this.hand) { if (!on) return; const m = new Mesher(39760); m.at(0, 0, 0).ink(0x7d5a36, SURF.wood, 0.05).box(0, 0, -0.07, 0.013, 0.016, 0.17).ink(0x5a5d62, SURF.plain, 0.05).box(0, 0, -0.24, 0.022, 0.06, 0.024); this.hand = m.mesh('hull:hammer'); this.hand.material = G.sail.ship.mat; this.hand.matrixAutoUpdate = true; /* (or it lies at the wrist, not in the fist) */ }
    this.hand.removeFromParent(); if (on) { a.b.handR.add(this.hand); this.hand.position.set(0, -0.075, -0.005); } a.sling = on ? 1 : 0; if (this.peg) this.peg.visible = on;
  },
  hammer(dt) {
    const k = this.work; if (!k) return; const p = G.player, s = G.sail, i = this.holes().indexOf(k.q), mv = this.mv || (this.mv = [0, 0]);
    if (i < 0 || k.w !== S.w || p.dead || p.down || p.act || p.mode !== 'move' || p.deck !== s.ship.deck || (G.control && !G.paused && (Input.move(mv) || Input.pressed('jump') || Input.pressed('dodge') || Input.pressed('attack')))) { this.quit(); return; }
    /* he is brought to it, and turned to it, as she goes */
    const q = k.q; const nz = nailAt(q, q.k, 0, 0)[2] - q.s * 0.02; s.ship.deck.world(q.s * (wide(nz, HY) - SKIN - CLOSE), LF, nz, _a); const e = 1 - Math.exp(-6 * dt); p.pos.x += (_a.x - p.pos.x) * e; p.pos.z += (_a.z - p.pos.z) * e; p.vel.x = p.vel.z = 0; const to = s.yaw - q.s * Math.PI / 2; p.yaw += Math.atan2(Math.sin(to - p.yaw), Math.cos(to - p.yaw)) * e;
    const was = this.beat; this.beat += dt / 0.62; if (was < 0.74 && this.beat >= 0.74) { say('hull_nail', this.at(q, _b), 0.8); k.n++; } if (this.beat >= 1) { this.beat -= 1; if (k.n - k.b >= BLOWS) { k.b = k.n; if (this.nail(i)) { this.quit(); return; } } }
    /* the nail he is driving */
    { const g = this.peg, a = nailAt(q, q.k, 0.05, proud(k)), b = nailAt(q, q.k, 0.05, -0.5); g.position.set(...a); g.quaternion.setFromUnitVectors(_b.set(0, 0, -1), _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); }
  },

  /* ---------------- drawn ---------------- */
  make() {
    const s = G.sail.ship, root = this.root = new THREE.Group(); root.name = 'ship:hull'; this.marks = SPOTS.map(([e, z], n) => {
      const X = (dz, y) => e * (wide(z + dz, y) - SKIN), P = (dz, dy, off) => [X(dz, HY + dy) - e * off, HY + dy, z + dz], g = new THREE.Group(), gap = new Mesher(39730 + n), N = 11, r = (i) => 0.24 + 0.1 * Math.abs(Math.sin(i * 2.7 + n)); gap.at(0, 0, 0);
      /* the dark of it, the broken ends round it */
      gap.ink(0x05080a, SURF.plain, 0); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, A = P(Math.cos(a) * r(i) * 1.25, Math.sin(a) * r(i), 0.022), B = P(Math.cos(b) * r((i + 1) % N) * 1.25, Math.sin(b) * r((i + 1) % N), 0.022), O = P(0, 0, 0.022); gap.tri(O, A, B).tri(O, B, A); }
      for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * 6.2832, q = r(i >> 1), long = 0.1 + 0.11 * Math.abs(Math.sin(i * 5.3 + n)); gap.ink(i % 3 ? 0xb58f5c : 0x8a683e, SURF.wood, 0.1); const o = P(Math.cos(a) * q * 1.3, Math.sin(a) * q * 1.05, 0.02), t = P(Math.cos(a) * q * 1.3 + (i & 1 ? long : -long) * 0.5, Math.sin(a) * (q - long * 0.7), 0.1 + long * 0.6), w = [o[0], o[1] + 0.035, o[2] + 0.03]; gap.tri(o, w, t).tri(w, o, t); }
      const boards = [-0.2, 0.2, 0].map((dy, i) => { const m = new Mesher(39740 + n * 4 + i), t = (i - 1) * 0.05, len = 0.62 + i * 0.03; m.at(0, 0, 0).ink([0xa98a5e, 0x9a7a50, 0xb6966a][i], SURF.wood, 0.05); const off = i === 2 ? 0.1 : 0.055, C = (dz, y, o) => P(dz, dy + y + t * dz, o), hh = 0.115; const a = C(-len, -hh, off), b = C(len, -hh, off), c = C(len, hh, off), d = C(-len, hh, off), a2 = C(-len, -hh, 0.01), b2 = C(len, -hh, 0.01), c2 = C(len, hh, 0.01), d2 = C(-len, hh, 0.01);
        m.quad(a, b, c, d).quad(d, c, c2, d2).quad(b, a, a2, b2).quad(b, b2, c2, c).quad(a2, a, d, d2); m.ink(0x2c2c30, SURF.plain, 0); for (const u of [-len + 0.09, len - 0.09]) for (const v of [-0.05, 0.05]) { const o = C(u, v, off + 0.008); m.box(o[0], o[1], o[2], 0.006, 0.013, 0.013); } const o = m.mesh('ship:hull:board'); o.material = s.mat; o.castShadow = false; return o; });
      const o = gap.mesh('ship:hull:hole'); o.material = s.mat; o.castShadow = false; g.add(o, ...boards); g.userData = { hole: o, boards, s: e, z }; root.add(g); return g; });
    /* the water in her: one sheet from bow to stair, cut to her side */
    { const g = new THREE.BufferGeometry(), P = [], I = [], z0 = -9.35, z1 = 4.8, n = 18; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), w = wide(z, LF + 0.2) - SKIN - 0.03; P.push(-w, 0, z, 0, 0, z, w, 0, z); if (i < n) { const a = i * 3; for (const k of [0, 1]) I.push(a + k, a + 3 + k, a + 1 + k, a + 1 + k, a + 3 + k, a + 4 + k); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals();
      const w = this.water = new THREE.Mesh(g, lambert({ color: 0x1b2b2c, transparent: true, opacity: 0.84, side: THREE.DoubleSide })); w.name = 'ship:hull:water'; w.renderOrder = 2; w.visible = false; root.add(w); this.flat = Float32Array.from(P); }
    { const m = new Mesher(39761); m.at(0, 0, 0).ink(0x3a3b40, SURF.plain, 0).box(0, 0, 0.003, 0.012, 0.012, 0.003).box(0, 0, -0.03, 0.005, 0.005, 0.03); const o = this.peg = m.mesh('ship:hull:nail'); o.material = s.mat; o.castShadow = false; o.visible = false; o.matrixAutoUpdate = true; root.add(o); }
    s.root.add(root); this.draw();
  },
  draw() { if (!this.root) return; const on = this.has, h = S.w.hull, shut = h && h.shut || []; for (const g of this.marks) { const u = g.userData, q = this.holes().find((o) => o.s === u.s && o.z === u.z), old = shut.some(([a, b]) => a === u.s && b === u.z); u.hole.visible = on && !!q; u.boards.forEach((b, i) => { b.visible = on && (q ? i < q.k || i === q.k && !!this.work && this.work.q === q : old); }); } },

  /* ---------------- each step of hers (game/sail.js, before she is set down) ---------------- */
  update(dt) {
    const s = G.sail; if (!this.has) { if (this.on) { this.on = false; this.list = this.low = 0; this.quit(); this.draw(); this.sink.clear(); if (this.water) this.water.visible = false; if (this.meter) this.meter.style.opacity = '0'; } return; }
    if (!this.root) this.make(); if (!this.on || this.w !== S.w) { this.on = true; this.w = S.w; this.list = this.low = 0; this.phase = ''; this.shown = null; this.draw(); }
    this.sink.update(dt); if (this.sink.down) { this.sunk(dt); return; }
    const h = this.row, p = G.player, open = h.holes.length, aboard = p.deck === s.ship.deck, tied = !!Gangway.tied;
    /* the sea coming in; and with every hole shut, the pumps clearing her */
    if (this.held) { /* it waits */ } else if (open && aboard && !tied && h.hp > LEAK.floor) { const was = h.hp; h.hp = Math.max(LEAK.floor, h.hp - LEAK.each * open * dt); this.tell(was, false); } else if (!open && h.hp < PATCH) h.hp = Math.min(PATCH, h.hp + LEAK.clear * dt);
    const R = G.raid && G.raid.on ? G.raid.phase : ''; if (R !== this.phase) { if (this.phase === 'close' && R === 'hook') this.hurt(HURT.iron, { why: 'iron', side: G.raid.side }); else if (this.phase === 'hook' && R === 'lashed') this.hurt(HURT.hulls, { why: 'hulls', side: G.raid.side }); this.phase = R; }
    /* she leans to where the sea is coming in */
    const side = h.holes.reduce((a, q) => a + q.s, 0), to = this.bad * SHOW.list * clamp(side || (open ? 0.4 : 0), -1, 1); this.list = damp(this.list, to, 0.5, dt); this.low = damp(this.low, this.bad * SHOW.low, 0.4, dt);
    this.hammer(dt); this.live(dt, s, open);
  },
  /* raiders have you on one knee (game/raidyield.js; Session 3972): nothing gets worse where you cannot see to it */
  get held() { return !!(G.raid && G.raid.on && G.raid.phase === 'parley'); },
  /* the deeper lie and the list, laid over what the swell does with her */
  lay(s) { if (!this.on) return; if (this.sink.down) { this.sink.lay(s); return; } s.roll -= this.list; s.y -= this.low; },
  /* the water in her as she goes */
  sunk(dt) { const g = this.sink.going, w = this.water; if (this.work) this.quit(); this.deep = g ? damp(this.deep || 0, 0.3 + 0.95 * this.sink.k, 0.8, dt) : 0; w.visible = !!g && !!G.Below && G.Below.has(G.player); w.position.y = LF; if (w.visible && !G.noDraw) this.level(1.4); this.show(); },
  /* it lies level, however she leans: each corner of it where the level is, and no higher than `most` */
  level(most) { const s = G.sail, w = this.water, P = w.geometry.attributes.position, F = this.flat, tx = Math.tan(s.roll), tz = Math.tan(s.pitch); for (let i = 0; i < P.count; i++) P.setY(i, clamp(this.deep - F[i * 3] * tx * 0.8 + F[i * 3 + 2] * tz * 0.5 + 0.012 * Math.sin(G.t * 2.1 + F[i * 3] * 1.7 + F[i * 3 + 2] * 0.9), -0.05, most)); w.position.y = LF; P.needsUpdate = true; w.geometry.computeVertexNormals(); },
  live(dt, s, open) {
    const p = G.player, w = this.water, below = G.Below && G.Below.has(p), wet = open || this.hp < PATCH - 0.5 ? clamp((PATCH + 16 - this.hp) / 62, 0, 1) : 0; this.deep = damp(this.deep || 0, wet * 0.36, 0.5, dt); w.visible = below && this.deep > 0.02;
    if (w.visible && !G.noDraw) this.level(0.7);
    if (open && (this.leakT -= dt) <= 0) { this.leakT = 1.5 + Math.random() * 0.5; for (const q of this.holes()) say('hull_leak', this.at(q, _b), below ? 0.6 : 0.22); }
    /* the sea thrown in at each hole */
    if (dt && !G.noDraw && G.fx && below) for (const q of this.holes()) { this.jet = (this.jet || 0) + dt * 170 * (1 - q.k / (BOARDS + 1)); while (this.jet >= 1) { this.jet--; this.at({ s: q.s, z: q.z + (Math.random() - 0.5) * 0.3 }, _b); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), v = -q.s * (1.5 + Math.random()), side = (Math.random() - 0.5) * 0.8; G.fx.soft.emit(_b.x, _b.y + (Math.random() - 0.5) * 0.2, _b.z, c * v + n * side + s.fx * s.v, 0.4 + Math.random() * 0.6, -n * v + c * side + s.fz * s.v, 0.45, 0.022 + Math.random() * 0.03, 0.5, 0.6, 0.64, 0.26, 9, 0, 0.35); } }
    /* the pumps, going for as long as there is water in her: over her side by the mainmast */
    if (this.deep > 0.03) { this.pumpT -= dt; if (this.pumpT <= 0) { this.pumpT = 1.6; s.ship.deck.world(-half(0.12) - 0.1, SHIP.waist + 0.1, 0.12 * L, _a); say('hull_pump', _a, 0.45); this.gush = 0.7; } if (this.gush > 0) { this.gush -= dt; if (!G.noDraw && G.fx && dt) { s.ship.deck.world(-half(0.12) - 0.15, SHIP.waist + 0.15, 0.12 * L, _a); const c = Math.cos(s.yaw), n = Math.sin(s.yaw); for (let i = 0; i < 3; i++) { const v = -(1.6 + Math.random() * 0.8); G.fx.soft.emit(_a.x, _a.y, _a.z, c * v + s.fx * s.v * 0.8, 0.5 + Math.random() * 0.4, -n * v + s.fz * s.v * 0.8, 0.8, 0.09, 0.75, 0.82, 0.86, 0.55, 9, 0, 0.25); } } } }
    this.show();
  },
  /* the bar: over the line that says her sails, for one who steers, or who is aboard her while she is hurt */
  show() {
    const h = G.hud && G.hud.root, s = G.sail, p = G.player; if (!h) return; const hp = this.hp, on = s.on && !this.sink.wreck && (s.helm || p.deck === s.ship.deck && (hp < FULL - 0.5 || this.work));
    if (!this.meter) { if (!on) return; const d = this.meter = document.createElement('div'); d.className = 'ship-hull'; d.style.cssText = 'position:absolute;left:50%;bottom:124px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;color:#e4d3a8;font-size:14px;letter-spacing:.04em;white-space:nowrap;opacity:0;transition:opacity .4s;pointer-events:none;text-shadow:0 1px 2px #000'; d.innerHTML = '<span>Hull</span><span style="position:relative;display:block;width:170px;height:8px;background:rgba(14,11,8,.8);border:1px solid rgba(196,170,120,.55)"><i style="position:absolute;left:0;top:0;bottom:0;display:block"></i><b style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(228,211,168,.45)"></b></span><span></span>'; h.appendChild(d); }
    const d = this.meter; d.style.opacity = on ? '1' : '0'; if (!on) return; const n = this.holes().length, g = this.sink.going, key = Math.round(hp * 2) + ':' + n + ':' + !!g; if (key === this.shown) return; this.shown = key; const f = d.children[1].firstChild; f.style.width = hp + '%'; f.style.background = hp < 25 ? '#a3341f' : hp < 60 ? '#b98a35' : '#8f9a6a'; d.children[2].textContent = g ? 'Going down' : n ? (n > 1 ? n + ' holes below' : 'A hole below') : '';
  },
};
G.hull = Hull;
