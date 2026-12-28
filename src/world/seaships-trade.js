/* global THREE */
// A trader who stops for you (Session 3910; his note, 28 Dec 2026: "Traders should slow down if you approach them, and they should have a healthy offering of various goods, some rare").
//   Who she is and where, and whether she stops, is hers to decide (`minds`, world/seaships-helm.js). This is what comes after: she lies still under a white and green cloth run up
// her mast, and when you have taken in your sails near her she is worked in to your side by her own people, whichever way she lies, your ship held where it is. A plank goes out from
// your rail to hers, and her master comes down to her hatch, where what she sells is laid out to be seen (game/seatrader.js has what that is).
//   You are never carried off. While she lies alongside, or one of you stands on her planks, she makes no sail at all; it is your own ship that ends it, by setting a sail: then the plank
// is drawn in, she is pushed off to give you room, and goes. Nothing here is saved but one rare thing sold.
//   What she minds: a blade in your hand, and she sells nothing until it is put away; and being run into. Once is a warning. Twice, or hard, and she is gone, and stops for you no more.
import { G, say } from '../game/ctx.js';
import { angDelta, clamp, damp, smooth } from '../core/util.js';
import { thing, THINGS, hasThing } from '../actors/things.js';
import { Trader } from '../game/seatrader.js';
import { follow } from '../game/seamasters.js';   /* and what her master has to say (Session 3937) */
import { PACES } from './seaships-course.js';
import { LEAST, YOU, gap } from './seaships-helm.js';
import { Deck } from './deck.js';
import { Mesher, SURF } from './kit.js';
import { half, SHIP, STEP } from './ship.js';
import { GATE } from './seaships-kinds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* metres and seconds. `side`, `along`: how near you she must lie for her people to work her in; `gap`: the water left between the two hulls; `way`, `swing`: how fast they do it; `off`: how far she is
   pushed from you as you leave, and for how long */
const IN = { side: 46, along: 48, gap: 2.7, way: 1.7, swing: 0.12, gain: 0.7, off: 9, secs: 11, slow: 3.4 };
/* the plank's end at your rail, in your ship's space (the step inside it is `STEP`, world/ship.js), whichever side */
const MINE = [3.4, 3.16, STEP.z], WIDE = 0.46, CAMBER = 0.35;
const TREAD = { out: 0.17, half: 0.19, down: 0.3 };
const shy = 3;   /* seconds after a blade is put away before she will sell again */

/* a white cloth with a green band: she means to trade, and means no harm */
function flag() {
  const m = new Mesher(3910), n = 10, P = (u, v) => [0.05 * Math.sin(u * 6), 0.95 - v * 1.9 - 0.18 * u * u, 0.25 + u * 3.3]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i / n, b = (i + 1) / n, c = j / 3, d = (j + 1) / 3; m.ink(j === 1 ? 0x2f7a4c : 0xf2efe4, SURF.cloth, 0.03).quad(P(a, c), P(b, c), P(b, d), P(a, d), 1, 1, 1, 1, a, b, b, a); }
  const q = m.mesh('sea:trade:flag'); q.material = q.material.clone(); q.material.side = THREE.DoubleSide; q.castShadow = true; q.matrixAutoUpdate = true; return q;
}

export const Market = {
  q: null, st: '', t: 0, u: 0, end: 1, side: 1, d: null, plank: null, len: 0, hit: -1e9, flags: new Map(), laid: null, goods: [], fright: -99, dip: 0,
  build(root) { this.root = root; },
  /* what she and you are about, asked by who else must know: is this ship lying to for you, and has her master his counter open */
  open(q) { return !!q && (q.state === 'heave' || q.state === 'moored') && q.v < 1.2 && !q.sour && G.t - this.fright > shy; },
  clear() { this.drop(); for (const m of this.flags.values()) this.root.remove(m); this.flags.clear(); this.shut(); G.tradeHeld = false; Trader.at = null; },
  /* the plank in, your ship free, and nobody held */
  drop() { if (this.d) { const p = G.player; if (p.deck === this.d) { p.deck = null; p.deckK = 0; } this.d.lift(); this.root.remove(this.plank); this.plank.geometry.dispose(); this.d = this.plank = null; } this.q = null; this.st = ''; G.tradeHeld = false; },

  /* before the ships are drawn and after they are steered: `ships`, those out; `tell(what, q)` as theirs is */
  update(dt, w, ships, tell) {
    const s = G.sail, y = w.you, p = G.player; let q = this.q; if (q && (!ships.includes(q) || !q.b || !y || p.dead)) { if (q.state === 'warp' || q.state === 'moored' || q.state === 'off') { q.state = 'heave'; q.since = w.now; } this.drop(); q = null; }
    /* run into: your ship has struck something, and she is what was there */
    if (s && s.hitAt !== this.hit) { const first = this.hit < -1e8; this.hit = s.hitAt; if (!first && y) for (const o of ships) if (o.kind === 'trader' && o.b && gap(y, YOU, o, PACES.trader) < 3.2 && o.state !== 'off') { o.knocks = (o.knocks || 0) + 1; if (o.knocks > 1 || (this.pace || 0) > 7) { if (this.q === o) this.drop(); o.sour = true; tell('sour', o); } else tell('knocked', o); break; } }
    this.pace = y ? Math.abs(y.v) : 0;
    if (!q && y) for (const o of ships) { if (o.state !== 'heave' || o.v > 0.7 || !o.b || o.sour || w.now < (o.no || 0) || s.set || Math.abs(s.v) > IN.slow || G.fogHeld || (G.raid && G.raid.on)) continue; const [lx, lz] = this.from(y, o.x, o.z); if (Math.abs(lx) > IN.side || Math.abs(lz) > IN.along) continue; this.take(o, y, lx); q = o; break; }
    if (q) {
      this.t += dt; const raid = G.raid && G.raid.on && G.raid.phase !== 'away' && !q.guest;   /* a raider who fights has come (world/searaid.js): the trader lets go of you at once, unless you stand on her */
      if (this.st !== 'off' && (s.set || raid)) { if (this.d) { say('ship_wheel', this.plank.position, 0.6); } this.lift(); this.st = q.state = 'off'; this.t = 0; this.u = 0; G.tradeHeld = false; tell('off', q); }
      if (this.st === 'in') { if (this.work(q, y, dt, this.place(q, y))) { this.st = q.state = 'moored'; this.lay(q); tell('moored', q); } else if (this.t > 75) { q.no = w.now + 60; q.state = 'heave'; this.drop(); return; } }
      else if (this.st === 'off') { const a = this.place(q, y, IN.off); if (this.t < IN.secs) this.work(q, y, dt, a, 1.2); else { q.state = 'heave'; q.since = w.now; q.idle = 1e9; this.drop(); } }
      else if (this.st === 'moored') { const a = this.place(q, y); q.x = a.x; q.z = a.z; q.yaw = a.yaw; q.v = q.spin = 0; }
    }
    /* a blade out, aboard her or beside her */
    if (this.near(p)) { if (p.armed) { if (G.t - this.fright > shy + 6) tell('blade', this.near(p)); this.fright = G.t; } }
  },
  /* alongside at once, the plank out, for a link: `q` has her hull already */
  now(q) { const y = G.seaships.you(), [lx] = this.from(y, q.x, q.z); this.drop(); this.take(q, y, lx); const a = this.place(q, y); q.x = a.x; q.z = a.z; q.yaw = a.yaw; q.lies = true; this.st = q.state = 'moored'; q.b.fresh = true; q.b.turn = 1.3; q.b.out = 0; G.seaships.draw(0); this.lay(q); const m = this.flags.get(q.b); if (m) m.userData.k = 1; },
  near(p) { for (const b of this.hulls || []) if (b.q && b.kind === 'trader' && (b.q.state === 'heave' || b.q.state === 'moored') && (p.deck === b.deck || (this.d && p.deck === this.d) || (this.q === b.q && this.st === 'moored' && b.deck.local(p.pos, _a).length() < 24))) return b.q; return null; },
  /* a place, from yours: to your right, and behind you */
  from(y, x, z) { const dx = x - y.x, dz = z - y.z, c = Math.cos(y.yaw), n = Math.sin(y.yaw); return [dx * c - dz * n, dx * n + dz * c]; },
  take(q, y, lx) { this.q = q; this.st = 'in'; this.t = 0; this.u = 0; this.side = lx < 0 ? -1 : 1; this.end = Math.abs(angDelta(y.yaw, q.yaw)) < Math.PI / 2 ? 1 : -1; q.state = 'warp'; q.v = q.spin = 0; G.tradeHeld = true; say('fog_rope', _a.set(q.x - G.seaships.ox, 3, q.z - G.seaships.oz), 0.7); },
  /* where she must lie for her gate to be over against yours: her right side to you or her left, as she lies already */
  gate(b) { const g = GATE[b.people], H = b.H, t = g / H.L; return { x: H.half(t), y: H.side(t), z: g }; },
  place(q, y, more = 0) {
    const g = this.gate(q.b), sd = this.side, yaw = y.yaw + (this.end > 0 ? 0 : Math.PI), lx = sd * (half(MINE[2] / (SHIP.len / 2)) + IN.gap + more + g.x), lz = MINE[2] - g.z * this.end, c = Math.cos(y.yaw), n = Math.sin(y.yaw); return { x: y.x + lx * c + lz * n, z: y.z - lx * n + lz * c, yaw };
  },
  /* a step nearer it, or what of a step can be taken without touching you; answers when she is there */
  work(q, y, dt, a, way = IN.way) {
    const [lx, lz] = this.from(y, q.x, q.z), [tx, tz] = this.from(y, a.x, a.z), clear = Math.abs(tx) + 0.6; let gx = tx - lx, gz = tz - lz; if (Math.abs(gz) > 3 && Math.abs(lx) < clear) gx = this.side * clear - lx, gz *= Math.abs(lx) > clear - 1.5 ? 1 : 0;   /* (off your bow or your stern: out to the side first, and then along) */
    const d = Math.hypot(gx, gz), r = angDelta(q.yaw, a.yaw); this.u = Math.min(way, this.u + IN.gain * dt, 0.1 + d * 0.4); const m = Math.min(d, this.u * dt), e = Math.sign(r) * Math.min(Math.abs(r), (0.008 + Math.min(IN.swing, Math.abs(r) * 0.5)) * dt), c = Math.cos(y.yaw), n = Math.sin(y.yaw), ux = d ? gx / d * m : 0, uz = d ? gz / d * m : 0, was = gap(q, PACES.trader, y, YOU), T = this.T || (this.T = {});
    for (const [px, pz, pr] of [[ux, uz, e], [0, 0, e], [ux, uz, 0], [this.side * m, 0, 0]]) { if (Math.abs(px) + Math.abs(pz) + Math.abs(pr) < 1e-9) continue; T.x = q.x + px * c + pz * n; T.z = q.z - px * n + pz * c; T.yaw = q.yaw + pr; const g = gap(T, PACES.trader, y, YOU); if (g < Math.min(LEAST, was - 1e-9)) continue; q.x = T.x; q.z = T.z; q.yaw = T.yaw; break; }
    q.v = q.spin = 0; return Math.hypot(tx - lx, tz - lz) < 0.05 && Math.abs(r) < 0.004;
  },

  /* ---------------- the plank ---------------- */
  /* its two ends in the world: your rail and hers */
  ends(q) { const g = this.gate(q.b), e = -this.side * this.end; G.sail.ship.deck.world(this.side * MINE[0], MINE[1], MINE[2], _a); q.b.deck.world(e * (g.x - 0.45), g.y + 0.07, g.z, _b); },
  lay(q) {
    this.ends(q); const h = this.len = _a.distanceTo(_b) / 2 + 0.06, d = this.d = new Deck('sea:trade:plank', 'sea', { out: () => 1e9, reach: h + 2, low: -1e6 }), up = (z) => CAMBER * (1 - (z / h) * (z / h)); d.body.floor(0, 0, WIDE, h, 0, (x, z) => up(z)); for (const e of [-1, 1]) d.body.floor(0, e * (h + TREAD.out), WIDE, TREAD.half, 0, () => -TREAD.down);
    const M = new Mesher(3911), N = 8, T = 0.07; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
      const x = (k - 1) * WIDE * 0.67, w = WIDE * 0.32, a = -h + 2 * h * i / N, c = -h + 2 * h * (i + 1) / N, A = up(a), C = up(c); M.ink([0x9a7c52, 0x8a6c44, 0xa3855a][k], SURF.wood, 0.05); M.quad([x - w, A, a], [x - w, C, c], [x + w, C, c], [x + w, A, a]).quad([x - w, A - T, a], [x + w, A - T, a], [x + w, C - T, c], [x - w, C - T, c]);
      for (const e of [-1, 1]) { const v = [[x + e * w, A - T, a], [x + e * w, C - T, c], [x + e * w, C, c], [x + e * w, A, a]]; M.quad(...(e < 0 ? v : v.reverse())); } if (!i || i === N - 1) { const z = i ? c : a, v = [[x - w, -T, z], [x + w, -T, z], [x + w, 0, z], [x - w, 0, z]]; M.quad(...(i ? v : v.reverse())); }
    }
    /* a tread hung inside each rail, for the last of the way up: she rides higher or lower than you as the sea goes, and the plank's foot is then over a man's step */
    for (const e of [-1, 1]) { const z = e * (h + TREAD.out); M.ink(0x8a6c44, SURF.wood, 0.05).box(0, -TREAD.down - 0.03, z, WIDE, 0.03, TREAD.half); M.ink(0x5a4630, SURF.wood, 0.1); for (const x of [-WIDE + 0.05, WIDE - 0.05]) M.box(x, -TREAD.down / 2, e * (h + 0.03), 0.035, TREAD.down / 2 + 0.03, 0.03); }
    M.ink(0x5a4630, SURF.wood, 0.1); for (let z = -h + 0.25; z < h - 0.1; z += 0.45) M.box(0, up(z) + 0.012, z, WIDE * 0.94, 0.02, 0.03); this.plank = M.mesh('sea:trade:plank'); this.plank.matrixAutoUpdate = true; this.plank.castShadow = this.plank.receiveShadow = true; this.root.add(this.plank); d.lay(); this.set(); say('ship_ground', this.plank.position, 0.35);
  },
  lift() { const q = this.q, st = this.st; this.drop(); this.q = q; this.st = st; },
  set() { this.ends(this.q); const dx = _b.x - _a.x, dz = _b.z - _a.z, yaw = Math.atan2(-dx, -dz), p = Math.atan2(_b.y - _a.y, Math.hypot(dx, dz)); this.d.set((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2, yaw, p, 0, true); this.plank.position.copy(this.d.pos); this.plank.rotation.set(p, yaw, 0, 'YXZ'); },

  /* ---------------- drawn, once the decks are where they are ---------------- */
  draw(dt, hulls) {
    this.hulls = hulls; if (this.d) this.set(); let at = null, best = 1e9;
    for (const b of hulls) {
      if (b.kind !== 'trader') continue; const q = b.q, up = q && !q.sour && (q.state === 'heave' || q.state === 'warp' || q.state === 'moored'); let m = this.flags.get(b); if (!m && !up) continue; if (!m) { m = this.cloth ? new THREE.Mesh(this.cloth.geometry, this.cloth.material) : (this.cloth = flag()); m.userData.k = 0; this.root.add(m); this.flags.set(b, m); }
      m.userData.k = clamp(m.userData.k + (up ? dt / 5 : -dt / 2.5), 0, 1); m.visible = m.userData.k > 0.01 && !!q && b.root.visible; if (m.visible) { const k = smooth(0, 1, m.userData.k), f = FLAG[b.people]; b.deck.world(f[0], f[1] + (f[2] - f[1]) * k, f[3], m.position); const [wx, wz] = G.seaships.w.wind; m.rotation.set(0.05 * Math.sin(G.t * 2.1), Math.atan2(wx, wz) + 0.12 * Math.sin(G.t * 1.3), 0.06 * Math.sin(G.t * 1.7)); }
      if (up && q.v < 1.2) { const r = b.deck.pos.distanceTo(G.player.pos); if (r < best) { best = r; at = b; } }
    }
    /* what she sells, laid out on her hatch: seen from your own rail */
    if (at && best < 40) this.show(at); else this.shut(); Trader.at = at && this.open(at.q) ? at : null; follow();
    this.dip = damp(this.dip, 0, 1, dt);
  },
  show(b) {
    const S = Trader.stock(b.q), key = b.q.id + S.sells.join(); if (this.laid !== key) { this.shut(); this.laid = key; this.g = new THREE.Group(); this.g.name = 'sea:trade:goods'; this.g.matrixAutoUpdate = false; this.root.add(this.g); this.goods = [];
      const C = HATCH[b.people], ids = S.sells.filter(hasThing).slice(0, 10), n = ids.length, per = Math.ceil(n / 2), box = new THREE.Box3(), v = new V3();
      ids.forEach((id, i) => { const m = thing(id), side = i < per ? -1 : 1, k = i % per; box.setFromBufferAttribute(m.geometry.attributes.position).getSize(v); const z = clamp((THINGS[id].size || 0.3) * 1.5 / Math.max(v.x, v.y, v.z), 0.05, Math.min(0.5 / Math.max(v.x, v.z), 0.62 / v.y)); m.scale.setScalar(z); const flat = !!THINGS[id].sway; m.rotation.order = 'YXZ'; if (flat) m.rotation.x = -Math.PI / 2; /* (what is flat lies down) */ m.position.set(C.x + side * C.hx * 0.5, C.y + 0.012 - (flat ? box.min.z : box.min.y) * z, C.z + ((k + 0.5) / per * 2 - 1) * C.hz * 0.86); m.rotation.y = side * Math.PI / 2 + 0.5 * Math.sin(i * 2.4); m.castShadow = false; /* (ten small things in every map of the shadows were a hundred thousand triangles) */ this.g.add(m); this.goods.push(m); }); }
    this.g.matrix.copy(b.deck.m); this.g.matrixWorldNeedsUpdate = true;
  },
  shut() { if (!this.g) return; this.root.remove(this.g); for (const m of this.goods) m.geometry.dispose(); this.g = null; this.goods = []; this.laid = null; },
};
/* in each people's ship: the cloth's halyard ([x, from, to, z]) and the top of the hatch its goods are laid on */
const FLAG = { aurenne: [0.9, 5, 14.5, 1.6], gate: [0.9, 5, 12.5, 9.2] }, HATCH = { aurenne: { x: 0, y: 2.94, z: -3.1, hx: 1.25, hz: 1.7 }, gate: { x: 0, y: 3.24, z: 1.4, hx: 1.25, hz: 1.4 } };
G.seamarket = Market;
