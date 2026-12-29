/* global THREE */
// Your ship at a quay, and the plank between them (Session 3863; docs/regions/the-sea.md: "The hours pass, and you wake at that quay"). A harbour with a quay has a
// berth: where she lies against it, where you wake on it, and where the plank goes from. Whoever crosses by the chart wakes ashore there with her tied up behind them
// (`skip`, game/crossing.js), and a rest ashore brings her round to the same place (`fetch` there). A harbour with no quay built yet has no row, and you stay aboard.
//   The plank is out whenever she is tied up, and is drawn in as she leaves. What is saved is the flag `tied`, the berth's id: where she lies is saved with her (game/crossing.js, `keep`).
//   It is a floor of its own (world/deck.js), laid afresh every step from a stone that stands still to a rail that does not, as the planks among the ships in the fog are.
// Inside her rail there is a step to it (`STEP`, world/ship.js), so that the whole way aboard and back is walked. Nothing here may import a piece of the Coast: its numbers are written out.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Zones } from './collide.js';
import { angDelta, clamp } from '../core/util.js';
import { REGIONS } from './regions.js';
import { Deck } from './deck.js';
import { Mesher, SURF } from './kit.js';
import { SHIP, half, railY } from './ship.js';
import { lambert } from '../render/shared.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* (the plank lies where her step is, `STEP`: clear of every shroud. At Redmouth she lies 2.2 m further astern than she did, and at Portclare, with a rock behind her and a tower before the plank's foot, neither can move, and the plank goes aslant; Session 3937) */
/* in the numbers of the region it is in. `ship`: her middle and heading; `wake`: x, the floor, z, and the way you face; `foot`: the plank's end on the stone; `rail`: its other end, in her own space */
export const BERTHS = {
  redmouth: { region: 'vale', ship: [353.14, 354.18, -0.12], wake: [342.6, 1.35, 351, Math.PI / 2], foot: [344.9, 1.42, 353.4], rail: [-3.4, 3.16, 0] },
  portclare: { region: 'coast', ship: [613.2, 755.5, -0.227], wake: [601.4, 3.5, 757.2, 1.35], foot: [603.8, 3.58, 758.1], rail: [-3.45, 3.12, 0] },
};
/* You bring her in, and you tie her up (Session 3943; Michael, 28 Dec 2026: "you should have to get fairly close, and then be given an option to 'Press (something) to tie up the boat', which then
   completes the park, but doesn't totally reposition your boat"). Nothing has the wheel but the player. A place to tie up is a run of stone, not a spot: with her sails in, at no more than `pace` metres
   a second, her side no more than `out` metres further off than she lies when she lies close (or `in` nearer), and within `turn` radians of lying along it with either side to, a plank is looked for from where she
   would lie to the stone (`fits`), and only if there is one is *Tie up* offered at the wheel. On the press the lines go over, what way she has runs out, and she is drawn in: `pull` metres and `swing`
   radians at the most. There she is held, and the plank goes out to her. Setting a sail lets her go.
     Where she is held is kept by the berth's own frame (`frame`): metres along the stone from the plank's foot, metres out from it, radians off its line. A berth may be on something that moves, or not
   always there (`Gangway.add`): its row answers for where it is now, `on` says whether there is a berth at all, and while it is `slack` nobody can tie up at it, and one who has is held by nothing but the plank
   (Session 3987; Michael, 28 Dec 2026: "Have to get a bit closer than I expected, but not bad": `out` was 5, `pull` 2.2, `along` 12 and the longest plank 8.8. She is drawn no quicker for it: `secs` in `make`. And 29 Dec
   2026: "a touch more generous - maybe 5-10 more meters": `out` was 6.4 and `pull` 2.8. Along the stone she is still moved very little, `slide`: she lies where she was put; Session 4062) */
/* how far in over her rail the plank holds a foot. It ended at the very line a body is stopped at by the rail, and it
   leans: asked for from half a metre under it, its end was some millimetres further out, and one who walked at it stood
   and pushed at nothing (Session 4062) */
const LIP = 0.24;
export const TIE = { pace: 2, out: 14, in: 2, along: 18, turn: 0.35, pull: 10.4, slide: 4, swing: 0.13, glide: 0.75, plank: 10, every: 0.15, seen: 110 /* metres: from here a place to tie up is told of (ui/anchors.js) */ };
/* and as she leaves, her people shove her off: `off` metres, and on, and astern, while there is no water before her bow (`far` at the most), at no more than `way` metres a second. The wheel is yours the whole time; what she would
   touch in those moments she is fended off, and her sails stay as you set them */
const CLEAR = { off: 3.4, far: 15, ahead: 12, way: 1.3, secs: 16 };
/* the stone a plank's foot can stand on: metres along it from `foot`, toward her bow as the row has her */
const STONE = { redmouth: [-0.9, 3.8], portclare: [-0.4, 1.1] };
/* what her two lines are made fast to, the one astern of the plank as the row has her first: the jetty's corner posts; the parapet and the tower. A place that draws lines of its own has no row here */
const POSTS = { redmouth: [[345.36, 2.0, 357.4], [345.36, 2.0, 344.6]], portclare: [[603.2, 4.0, 763.09], [605.78, 4.0, 755.48]] }, ALONG = 0.45, SEG = 12;
/* how near the place a row gives she must be put down to be taken as tied there (a harbour woken in, a link, a save from before anybody tied up) */
const NEAR = 1.6, TURN = 0.12, WIDE = 0.42;
const PLACES = Object.entries(BERTHS).map(([id, b]) => ({ id, b, run: STONE[id] })), there = (q) => q.b.on !== false;
/* the berth's frame as it is now: the foot, `t` along the stone and `n` out from it, and her own place in it */
const frame = (b) => { const [X, Z, yaw] = b.ship, F = b.foot, tx = -Math.sin(yaw), tz = -Math.cos(yaw), e = b.rail[0] < 0 ? 1 : -1, nx = Math.cos(yaw) * e, nz = -Math.sin(yaw) * e, dx = X - F[0], dz = Z - F[2]; return { F, yaw, tx, tz, nx, nz, e, a: dx * tx + dz * tz, o: dx * nx + dz * nz }; };
const into = (f, x, z, yaw) => { const dx = x - f.F[0], dz = z - f.F[2]; return { a: dx * f.tx + dz * f.tz, o: dx * f.nx + dz * f.nz, q: angDelta(f.yaw, yaw) }; };
const from = (f, l) => [f.F[0] + f.tx * l.a + f.nx * l.o, f.F[2] + f.tz * l.a + f.nz * l.o, f.yaw + l.q];
/* the plank is bowed up in its middle, so that whoever walks it is over the top of her rail before they come to her side (what is solid of a rail stands out further than it is drawn: world/ship.js) */
const CAMBER = 0.35;
/* her berth at a harbour, in the world's numbers: [x, z, yaw], or null where there is no quay */
export const berthAt = (id) => { const b = BERTHS[id]; if (!b) return null; const o = REGIONS[b.region].origin; return [b.ship[0] + o[0], b.ship[1] + o[1], b.ship[2]]; };

export const Gangway = {
  at: null, place: null, tied: null, from: null, d: null, root: null, len: 0, w: null, last: null, fresh: 0, seen: null, seenT: -9,
  /* a berth that is no harbour's, and so is not in `BERTHS`: nobody wakes at it. `b.run`: the stone the plank can stand on */
  add(id, b) { PLACES.push({ id, b, run: b.run || [0, 0] }); },

  /* ---------------- whether she could lie here ---------------- */
  /* what stands in the world but herself and her plank */
  alone(s, fn) { const Z = Zones[s.zone], was = Z.decks; Z.decks = was ? was.filter((d) => d !== s.ship.deck && d !== this.d) : was; try { return fn(Z); } finally { Z.decks = was; } },
  /* the plank for her lying at `l` in berth `q`: her rail's end in her own space and the foot's place on the stone, or null. The quay's own `foot` first where it is near enough, or where she lies as the row has her, and else the stone nearest her step, and so aslant only as far as it must be */
  plank(s, q, f, l) {
    const b = q.b, about = Math.abs(l.q) > Math.PI / 2, rail = about ? [-b.rail[0], b.rail[1], b.rail[2]] : b.rail, [x, z, yaw] = from(f, l), c = Math.cos(yaw), n = Math.sin(yaw), rx = x + rail[0] * c + rail[2] * n, rz = z - rail[0] * n + rail[2] * c, y = f.F[1] - 0.08, ra = (rx - f.F[0]) * f.tx + (rz - f.F[2]) * f.tz;
    return this.alone(s, (Z) => {
      const on = Z.groundAt(f.F[0], f.F[2], y + 0.7), [lo, hi] = q.run, a0 = Math.abs(ra) < 2.6 || (!about && Math.abs(l.a - f.a) < 0.6) ? 0 : clamp(ra, lo, hi), foot = (a) => { for (let o = 0; o > -1.3; o -= 0.15) { const X = f.F[0] + f.tx * a + f.nx * o, Y = f.F[2] + f.tz * a + f.nz * o, g = Z.groundAt(X, Y, y + 0.7); if (Math.abs(g - on) < 0.35 && !Z.blocked(X, g + 0.4, Y, 0.3)) return { a, o, dy: g - on, X, Y }; } return null; };
      for (let k = 0; k < 24; k++) {
        const a = a0 + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.35; if (a < lo - 1e-6 || a > hi + 1e-6) continue; const p = foot(a); if (!p) continue; const dx = rx - p.X, dz = rz - p.Y, L = Math.hypot(dx, dz, rail[1] - y); if (L > TIE.plank || L < 1.2) continue;
        let ok = true; for (let i = 1; i < 14 && ok; i++) { const t = i / 14; if (Z.blocked(p.X + dx * t, y + (rail[1] - y) * t + 0.75, p.Y + dz * t, 0.4)) ok = false; } if (ok) return { rail, about, foot: p, len: L };
      } return null; });
  },
  /* where she would lie if she were tied up now, or null: her way run out, and as much of the pull and the turn as she can have without touching anything */
  fits(s, q) {
    const f = frame(q.b), l = into(f, s.x, s.z, s.yaw), about = Math.abs(l.q) > Math.PI / 2, off = about ? angDelta(l.q, Math.PI) : -l.q; if (Math.abs(off) > (q.b.turn || TIE.turn) || l.o - f.o > TIE.out || l.o - f.o < -TIE.in || l.a < f.a + q.run[0] - TIE.along || l.a > f.a + q.run[1] + TIE.along) return null;
    const v = s.v * TIE.glide, a = l.a + (s.fx * f.tx + s.fz * f.tz) * v, o = l.o + (s.fx * f.nx + s.fz * f.nz) * v, pull = clamp(o - f.o, 0, TIE.pull), turn = clamp(off, -TIE.swing, TIE.swing), zr = (about ? -1 : 1) * -q.b.rail[2], ra = a + zr, side = clamp(clamp(ra, q.run[0], q.run[1]) - ra, -TIE.slide, TIE.slide);
    for (const e of Math.abs(side) > 0.3 ? [side, 0] : [0]) for (const k of [1, 0.66, 0.33, 0]) for (const h of Math.abs(turn) > 0.01 ? [1, 0] : [0]) {
      const to = { a: a + e, o: o - pull * k, q: l.q + turn * h }; if (s.touch(...from(f, to)) || (pull * k > 3 && [0.3, 0.6].some((u) => s.touch(...from(f, { a: a + e * u, o: o - pull * k * u, q: l.q + turn * h * u }))))) continue; /* (nor may she be drawn through anything on the way in) */ const p = this.plank(s, q, f, to); if (p) return { q, at: l, to, p };
    }
    return null;
  },
  /* what the wheel is offered. Looked for a few times a second and only by a quay */
  offer(s) {
    if (!s || !(s.cross || s.apart) || !s.ship || !s.on || this.tied || s.set || Math.abs(s.v) > TIE.pace || G.zone !== s.zone || G.fogHeld || G.tradeHeld || (G.raid && G.raid.on)) return (this.seen = null);
    if (G.t - this.seenT < TIE.every && G.t >= this.seenT) return this.seen; this.seenT = G.t; this.seen = null;
    for (const q of PLACES) { if (q.b.region !== s.zone || !there(q) || q.b.slack) continue; const b = q.b.foot; if (Math.hypot(b[0] - s.x, b[2] - s.z) > 44) continue; const r = this.fits(s, q); if (r) return (this.seen = r); } return null;
  },
  /* the nearest place she could be tied up at, for one who has the wheel, or null: where she would lie there (along the stone from where she is now), how far off, and whether *Tie up* is offered now (Session 3987) */
  near(s) {
    if (!s || !(s.cross || s.apart) || !s.ship || !s.on || !s.helm || this.tied || G.zone !== s.zone || G.fogHeld || G.tradeHeld || (G.raid && G.raid.on)) return null; let best = null;
    for (const q of PLACES) {
      if (q.b.region !== s.zone || !there(q) || q.b.slack) continue; const f = frame(q.b), l = into(f, s.x, s.z, s.yaw), a = clamp(l.a, f.a + q.run[0], f.a + q.run[1]), d = Math.hypot(l.a - a, l.o - f.o); if (d > TIE.seen || (best && d > best.d)) continue;
      const [x, z] = from(f, { a, o: f.o, q: 0 }); best = { id: q.id, q, x, z, d };
    }
    if (best) { const r = this.offer(s); best.now = !!r && r.q === best.q; } return best;
  },
  prompt(s) { return this.offer(s) ? { type: 'ship', label: 'Tie up', go: () => this.make(s) } : null; },
  /* her lines, each from its post over her rail, going out over the first second and hanging a little slack after: two strips crossed, laid afresh as she works */
  rope(s) {
    const k = this.tied, P = k && POSTS[k.id]; if (!P || G.zone !== s.zone) { if (this.lines) this.lines.visible = false; return; }
    if (!this.lines) { const g = new THREE.BufferGeometry(), n = 2 * (SEG + 1) * 4, I = []; for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.577), 3)); for (let r = 0; r < 2; r++) for (let i = 0; i < SEG; i++) for (const o of [0, 2]) { const a = (r * (SEG + 1) + i) * 4 + o; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } g.setIndex(I); this.lines = new THREE.Mesh(g, lambert({ color: 0xa08a5e })); this.lines.name = 'sea:gangway:lines'; this.lines.frustumCulled = false; G.scene.add(this.lines); }
    this.lines.visible = true; const e = k.p.about ? -1 : 1, x = k.p.rail[0] < 0 ? -1 : 1, u = clamp(k.t, 0, 1), A = this.lines.geometry.attributes.position; let n = 0;
    P.forEach(([px, py, pz], r) => { const z = (r ? -1 : 1) * e * ALONG, d = s.ship.deck.world(x * half(z), railY(z) + 0.02, z * SHIP.len / 2, _a), dx = d.x - px, dy = d.y - py, dz = d.z - pz, l = Math.hypot(dx, dz) || 1, sag = Math.min(1, 0.2 + l * 0.05), w = 0.04, ox = -dz / l * w, oz = dx / l * w;
      for (let i = 0; i <= SEG; i++) { const t = i / SEG * u, X = px + dx * t, Y = py + dy * t - Math.sin(Math.PI * t) * sag, Z = pz + dz * t; A.setXYZ(n++, X, Y - w, Z); A.setXYZ(n++, X, Y + w, Z); A.setXYZ(n++, X - ox, Y, Z - oz); A.setXYZ(n++, X + ox, Y, Z + oz); } }); A.needsUpdate = true;
  },
  /* the lines go over */
  make(s) {
    this.seenT = -9; const r = this.offer(s); if (!r) return false; const d = Math.hypot(r.to.a - r.at.a, r.to.o - r.at.o), turn = Math.abs(r.to.q - r.at.q); this.hold(r.q, r.to, r.p); const f = frame(r.q.b);
    Object.assign(this.tied, { at: r.at, t: 0, secs: clamp(1.5 + d * 0.55 + turn * 5, 1.8, 7), va: (s.fx * f.tx + s.fz * f.tz) * s.v, vo: (s.fx * f.nx + s.fz * f.nz) * s.v }); s.spin = 0; say('fog_rope', _a.set(s.x, 3, s.z), 0.8); this.seen = null; return true;
  },
  hold(q, to, p) { this.from = null; this.tied = { id: q.id, q, to, at: to, p, t: 9, secs: 1, va: 0, vo: 0 }; setFlag('tied', q.id); },
  /* she was put down here (a harbour woken in, a link, a save taken up): tied, if that is where she lies at a berth, or where she was tied up when the save was made */
  adopt(s, id) {
    for (const q of PLACES) { if (q.b.region !== s.zone || !there(q) || (id && q.id !== id)) continue; const f = frame(q.b), l = into(f, s.x, s.z, s.yaw), z = q.b.rail[2] * 2, about = Math.abs(l.q) > Math.PI / 2, own = Math.hypot(l.o - f.o, about ? l.a - f.a + z : l.a - f.a) < NEAR && (about ? Math.PI - Math.abs(l.q) : Math.abs(l.q)) < TURN; if (!own && !id && flag('tied') !== q.id) continue; if (Math.hypot(l.a, l.o) > 34) continue; const p = this.plank(s, q, f, l); if (p) { this.hold(q, l, p); return true; } } return false;
  },
  free() { if (!this.tied) return; this.tied = null; setFlag('tied', false); },
  /* the ship is taken off the sea (you went indoors, or another country is loaded): she is as she was when she is put back */
  end() { if (this.at) this.off(); if (this.lines) this.lines.visible = false; this.tied = this.from = this.last = this.seen = null; },

  /* asked by the ship before she moves: true, and she has been moved here */
  tie(s, dt) {
    if (!(s.cross || s.apart) || !s.ship || G.zone !== s.zone) { if (this.at) this.off(); this.tied = this.from = null; return false; }
    const [X, Z] = s.cross ? G.crossing.at() : [s.x, s.z]; if (this.w !== S.w || !this.last || Math.hypot(X - this.last[0], Z - this.last[1]) > 4) { this.w = S.w; this.tied = this.from = null; this.fresh = 2; } this.last = [X, Z];
    if (this.fresh > 0) { this.fresh -= dt; if (this.tied || s.set || Math.abs(s.v) > 0.4) this.fresh = 0; else if (this.adopt(s)) this.fresh = 0; else if (this.fresh <= 0 && flag('tied')) setFlag('tied', false); }
    const k = this.tied; if (!k) return this.from ? this.cast(s, dt) : false; const b = k.q.b;
    if (s.set) { const f = frame(b); this.from = { q: k.q, o: into(f, s.x, s.z, s.yaw).o, t: 0, u: 0 }; this.free(); say('fog_rope', _a.set(s.x, 3, s.z), 0.5); return this.cast(s, dt); }
    if (!there(k.q) || G.tradeHeld || G.fogHeld) { this.free(); return false; }
    const f = frame(b); if (b.slack) { k.at = k.to = into(f, s.x, s.z, s.yaw); k.t = 9; if (this.d && this.reach(s) > this.len * 2 + 1.6) this.free(); return false; }
    k.t += dt; const u = Math.min(1, k.t / k.secs), T = k.secs, h = u * u * (3 - 2 * u), m = u * (1 - u) * (1 - u) * T, l = { a: k.at.a + (k.to.a - k.at.a) * h + k.va * m, o: k.at.o + (k.to.o - k.at.o) * h + k.vo * m, q: k.at.q + angDelta(k.at.q, k.to.q) * h };
    [s.x, s.z, s.yaw] = from(f, l); s.v *= Math.exp(-2.2 * dt); if (u >= 1 || s.v < 0.05) s.v = 0; s.spin = 0; s.off = 0; if (u >= 1 && k.t - dt < T) say('ship_ground', _a.set(s.x, 0, s.z), 0.22); return true;
  },
  /* let go of, and shoved off: she goes as the wheel and the wind have her, and whatever part of that would touch, she does without */
  cast(s, dt) {
    const c = this.from, f = there(c.q) && frame(c.q.b); if (!f || c.q.b.region !== s.zone || (c.t += dt) > CLEAR.secs) { this.from = null; return false; }
    const out = into(f, s.x, s.z, s.yaw).o - c.o, shut = !!s.touch(s.x + s.fx * CLEAR.ahead, s.z + s.fz * CLEAR.ahead, s.yaw), push = out < CLEAR.off || (shut && out < CLEAR.far); if ((!push && !s.touch(s.x, s.z, s.yaw) && out > CLEAR.off) || out > CLEAR.far) { this.from = null; return false; }
    c.u = push ? Math.min(CLEAR.way, c.u + dt * 0.8) : 0; if (shut) s.v = Math.min(s.v, 0.4); const m = c.u * dt, fx = s.fx * s.v * dt, fz = s.fz * s.v * dt, t = s.spin * dt, back = shut ? 0.8 : 0, ox = (f.nx - s.fx * back) * m, oz = (f.nz - s.fz * back) * m, now = s.touch(s.x, s.z, s.yaw), can = (x, z, r) => { const h = s.touch(s.x + x, s.z + z, s.yaw + r); return !h || (now && h.n <= now.n); };
    for (const [x, z, r, k] of [[fx + ox, fz + oz, t, 1], [fx + ox, fz + oz, 0, 1], [ox, oz, t, 0], [ox, oz, 0, 0]]) if (can(x, z, r)) { s.x += x; s.z += z; s.yaw += r; if (!k) s.v *= Math.exp(-3 * dt); if (!r) s.spin *= Math.exp(-4 * dt); return true; }
    s.v *= Math.exp(-5 * dt); s.spin *= Math.exp(-5 * dt); return true;
  },
  /* the plank's end on the stone, now; and how long a plank would have to be */
  foot(o) { const k = this.tied, f = frame(k.q.b), p = k.p.foot; return o.set(f.F[0] + f.tx * p.a + f.nx * p.o, f.F[1] + p.dy, f.F[2] + f.tz * p.a + f.nz * p.o); },
  reach(s) { this.foot(_a); return s.ship.deck.world(...this.tied.p.rail, _b).distanceTo(_a); },
  update(s) {
    const k = this.tied, q = k && k.t >= k.secs ? k : null; if (q !== this.place) { if (this.at) this.off(); if (q) this.out(q, s); }
    if (this.at) this.lay(s); this.rope(s);
  },
  out(q, s) {
    const b = this.b = q.q.b, W = b.wide || WIDE; this.place = q; this.at = q.id; const h = this.len = this.reach(s) / 2;
    const d = this.d = new Deck('gangway', b.region, { out: () => 1e9, reach: h + 2, low: -1e6 }), up = (z) => CAMBER * (1 - (z / h) * (z / h)); d.body.floor(0, -LIP / 2, W, h + LIP / 2, 0, (x, z) => up(Math.max(-h, z - LIP / 2)));   /* (its far end is to -z: her rail) */
    const M = new Mesher(3863), N = 8, T = 0.07; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) {
      const x = (k - 1) * W * 0.67, w = W * 0.32, a = -h + 2 * h * i / N, c = -h + 2 * h * (i + 1) / N, A = up(a), C = up(c); M.ink([0x8a6c44, 0x7d6240, 0x92744b][k], SURF.wood, 0.05);
      M.quad([x - w, A, a], [x - w, C, c], [x + w, C, c], [x + w, A, a]).quad([x - w, A - T, a], [x + w, A - T, a], [x + w, C - T, c], [x - w, C - T, c]);
      for (const e of [-1, 1]) { const q = [[x + e * w, A - T, a], [x + e * w, C - T, c], [x + e * w, C, c], [x + e * w, A, a]]; M.quad(...(e < 0 ? q : q.reverse())); } if (!i || i === N - 1) { const z = i ? c : a, q = [[x - w, -T, z], [x + w, -T, z], [x + w, 0, z], [x - w, 0, z]]; M.quad(...(i ? q : q.reverse())); }
    }
    M.ink(0x5a4630, SURF.wood, 0.1); for (let z = -h + 0.25; z < h - 0.1; z += 0.45) M.box(0, up(z) + 0.012, z, W * 0.94, 0.02, 0.03); for (const z of [-h * 0.6, h * 0.6]) M.box(0, up(z) - T - 0.03, z, W * 0.9, 0.035, 0.06);
    this.root = M.mesh('sea:gangway'); this.root.castShadow = this.root.receiveShadow = this.root.matrixAutoUpdate = true; G.scene.add(this.root); d.lay();
  },
  off() { this.d.lift(); G.scene.remove(this.root); this.root.geometry.dispose(); if (G.player.deck === this.d) G.player.deck = null; if (G.zone === this.b.region) say('ship_wheel', this.root.position, 0.6); this.at = this.place = this.d = this.root = null; },
  lay(s) {
    this.foot(_a); s.ship.deck.world(...this.place.p.rail, _b); const dx = _b.x - _a.x, dz = _b.z - _a.z, yaw = Math.atan2(-dx, -dz), p = Math.atan2(_b.y - _a.y, Math.hypot(dx, dz)), l = _a.distanceTo(_b), t = this.len / l;
    /* her rail keeps her end, and the other slides a little on the stone as she works */
    this.d.set(_b.x - dx * t, _b.y - (_b.y - _a.y) * t, _b.z - dz * t, yaw, p, 0, true); this.root.position.copy(this.d.pos); this.root.rotation.set(p, yaw, 0, 'YXZ'); this.root.visible = true;
  },
  /* you, ashore and on your feet, she lying behind you; and whoever is with you beside you */
  wake(id, s) {
    this.tied = this.from = this.last = null;   /* (she has just been put there: `adopt`) */
    const [x, y, z, yaw] = BERTHS[id].wake, p = G.player; if (s.helm) s.letGo(); p.deck = null; p.deckK = 0; p.mode = 'move'; p.act = null; p.pos.set(x, y + 0.02, z); p.vel.set(0, 0, 0); p.yaw = yaw; p.wet = 0; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset();
    G.cam.yaw = yaw; G.cam.pitch = 0.1; G.cam.init = false; const a = G.ally; if (a) { a.deck = null; a.pos.set(x + Math.cos(yaw) * 1.1, y + 0.02, z - Math.sin(yaw) * 1.1); a.vel.set(0, 0, 0); a.fresh = true; }
  },
};
