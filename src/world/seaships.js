/* global THREE */
// The other ships out on the open sea (Session 3862): a trader who passes and is waved from, the Crown's patrol who comes to look at you, and a raider who comes for
// you. Nothing is fought. On the links that sail and nowhere else, as the sea is (world/sea.js); and only while the open sea is the country that is loaded.
//   Who is out, and where, is the day's and the hour's (world/seaships-course.js); how each is steered, and what she wants, is world/seaships-helm.js; what she looks
// like, world/seaships-kinds.js; who is aboard, world/seaships-crew.js; what is heard of her, core/seashipsounds.js. This file puts them together: each step every ship
// that is out is steered in the world's own numbers, near or far, and the nearest are drawn on the swell, their decks laid where they can be stood on and run into.
//   A ship comes out of the mist of a coast, or from further off than anyone sees, and goes back into one: nobody is put on the sea or taken off it in sight. After
// hours passed over (the skip, a rest) they are where the hour has them.
//   `G.seaships.off` clears the sea of them, for a check that needs it empty; `G.seaships.put(…)` sets one beside you, for a link.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { KIT } from '../core/audio.js';
import { FAR, seaShipSounds } from '../core/seashipsounds.js';
import { clamp, damp, lerp, smooth } from '../core/util.js';
import { U } from '../render/shared.js';
import { Wake } from '../render/wake.js';
import { PACES, PEOPLE, outAt, outOf, way } from './seaships-course.js';
import { LEAST, YOU, gap, minds, steer } from './seaships-helm.js';
import { SeaCrews } from './seaships-crew.js';
import { SeaLamps } from './sealamps.js';   /* and their lamps light them (Session 3874) */
import { SHIPS, berth } from './seaships-kinds.js';
import { Boarding } from './seaships-climb.js';   /* up her side out of the water, and what comes of being on her (Session 3937) */
import { Market } from './seaships-trade.js';   /* a trader who stops for you (Session 3910) */
import { SEA, Seas } from './sea.js';
import { Swell } from './swell.js';

seaShipSounds(KIT);
/* metres: where a deck is laid to be stood on and run into, a wake drawn, a ship drawn at all, and how far off one may come or go */
const SOLID = 260, WAKES = 1000, SEEN = 6500, GONE = 3000, ROOM = 420;
export const BERTHS = 6;
/* on the swell, as yours is (game/sail.js, `RIDE`): radians a second and the damping, and the most she nods and leans */
const RIDE = { rise: [2.6, 0.8], nod: [2.4, 0.8, 0.08], lean: [1.5, 0.8, 0.08] };
/* draft words */
const NOTE = { hunts: { mark: 'A black sail has turned toward you.', gate: 'Patched brown sails have turned toward you.' }, lost: 'She has given up.', caught: 'She has taken your wind.',
  /* a trader and her master (Session 3910) */
  trader: 'A trader. Steer for her, or slow down near her, and she will stop for you.', heaves: 'She has seen you, and is taking in her sails.',
  aurenne: { waits: '“Lie to beside us, sails in. My people will do the rest.”', moored: '“Be welcome aboard. The hold is open, and the prices are honest.”', blade: '“Put that away, if you please. No contract was ever signed under one.”', knocked: '“Have a care! That is new paint.”', sour: '“Enough. I trade with those who can steer.”', goes: '“I have a day to keep. A fair wind to you.”', off: '“A pleasure, and a fair wind to you.”' },
  gate: { waits: '“Take your sails in and lie still. We’ll come to you.”', moored: '“Mind the plank. It has had better days, and so have I.”', blade: '“A drawn sword never got a better price. Put it up.”', knocked: '“She’s old, not deaf. Steer round her.”', sour: '“Twice bitten. Find another ship to lean on.”', goes: '“Daylight won’t wait, and nor will the bread.”', off: '“Go well. Tell them who sold it you.”' } };
const V3 = THREE.Vector3, _v = new V3(), _w = new V3();

/* the lamps they carry, as they are seen from far off at night */
const lampMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 } },
  vertexShader: 'attribute vec2 aLit; attribute vec3 aInk; uniform float uPx; varying float vK; varying vec3 vC; void main(){ vec4 q = viewMatrix * modelMatrix * vec4(position, 1.0); vK = aLit.x; vC = aInk; gl_Position = projectionMatrix * q; gl_PointSize = aLit.x > 0.0 ? aLit.y * uPx : 0.0; }',
  fragmentShader: 'varying float vK; varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vK <= 0.0) discard; float c = exp(-r * r * 26.0) * 2.6 + pow(max(1.0 - r, 0.0), 2.6) * 0.42; gl_FragColor = vec4(vC * c * vK, 1.0); }' });

export const SeaShips = {
  made: false, on: false, off: false, runs: [], gone: {}, spent: {} /* the raider who has had her chase of a day, and when the patrol last had enough of you: kept though the sea is left and come back to */, hulls: [], root: null, now: 0, clock: 0, odd: 0, asks: 0, ox: 0, oz: 0, w: { now: 0, you: null, ships: [], wind: [0.8, 0.6], rough: 0, lee: 1, ground: (x, z) => Seas.rough(x, z) },
  /* made once, with the sea */
  build(root) {
    if (this.made) return; this.made = true; this.root = new THREE.Group(); this.root.name = 'sea:ships'; root.add(this.root); let n = 0;
    for (const id in SHIPS) for (let i = 0; i < SHIPS[id]; i++) { const b = berth(...id.split(':'), i); b.root.visible = false; this.root.add(b.root); b.wake = new Wake((t) => b.H.half(t), b.H.L * 2); b.wake.group.visible = false; this.root.add(b.wake.group); b.q = null; b.sea = { y: 0, v: 0, p: 0, pv: 0, r: 0, rv: 0, at: -9 }; b.slot = n; n += b.lamps.length; b.turn = 0; b.out = 1; b.heel = 0; this.hulls.push(b); }
    const g = this.lamps = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('aInk', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(g, lampMat()); this.points.name = 'sea:ships:lamps'; this.points.frustumCulled = false; this.points.renderOrder = 9; this.root.add(this.points); this.crew = new SeaCrews(this.root); Market.build(this.root);
  },
  end() { this.clear(); this.on = false; this.spent = {}; },
  clear() { Market.clear(); for (const q of this.runs) this.drop(q); this.runs.length = 0; this.gone = {}; if (this.made) { this.crew.hide(); this.points.visible = false; SeaLamps.update(null); } if (G.sail) G.sail.lee = 1; if (G.sound && G.sound.hold) G.sound.hold('seahull', 0, 0); },
  drop(q) { const b = q.b; if (!b) return; b.q = q.b = null; b.deck.lift(); b.root.visible = b.wake.group.visible = false; b.wake.clear(); },
  hour() { return (S.w.day || 1) * 24 + G.sky.hour; },

  /* ---------------- who is out ---------------- */
  /* everyone the hour has out, set where it has them */
  fill() {
    this.clear(); this.on = true; this.clock = this.hour(); this.odd = 0; const you = this.you();
    for (const o of outAt(S.w.day || 1, G.sky.hour, S.w.seed || 0, G.sky.dayLength)) {
      const q = this.start(o, o.s); /* not on top of you, nor of one another: further along, then */ for (let i = 0; i < 12 && !this.clearOf(q, you, 520); i++) { o.s += 160; if (!q.W.closed && o.s > q.W.len - 200) break; this.seat(q, o.s); }
      if (!this.clearOf(q, you, 520) || (!q.W.closed && o.s > q.W.len - 200) || this.w.ground(q.x, q.z) > -6) { this.gone[q.id] = 1; continue; } this.runs.push(q);
    }
  },
  start(o, s) { const q = { id: o.id, kind: o.kind, people: o.people || PEOPLE[o.kind][0], way: o.way, W: way(o.way), state: 'way', since: this.now, v: 0, spin: 0, b: null, again: 0, think: 0 }; this.seat(q, s); q.v = q.top = PACES[q.kind].beside * PACES[q.kind].cruise; if (this.spent[q.id] !== undefined) { if (q.kind === 'patrol') q.again = this.spent[q.id]; else if (q.kind === 'trader') q.sour = true; else q.done = true; } return q; },
  seat(q, s) { q.s = q.W.wrap(s); q.W.at(q.s, q); if (s < 0) { q.x += Math.sin(q.yaw) * -s; q.z += Math.cos(q.yaw) * -s; q.s = 0; } q.head = q.want = q.yaw; },
  clearOf(q, you, r) { if (you && Math.hypot(q.x - you.x, q.z - you.z) < r) return false; return !this.runs.some((o) => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < 130); },
  /* those whose hour has come since: out of the mist of their coast */
  come() {
    const day = S.w.day || 1, you = this.you(), O = outAt(day, G.sky.hour, S.w.seed || 0, G.sky.dayLength), ids = {}; for (const o of O) { ids[o.id] = 1; if (this.gone[o.id] || this.runs.some((q) => q.id === o.id)) continue; if (o.s > 900) { this.gone[o.id] = 1; continue; } const q = this.start(o, -60); if (this.clearOf(q, you, ROOM)) this.runs.push(q); }
    for (const id in this.gone) if (!ids[id] && !id.startsWith('put')) delete this.gone[id];
  },

  /* your ship, in the world's numbers */
  you() {
    const s = G.sail, y = this.me || (this.me = {}); if (!s || !s.on) return null; const [x, z] = G.crossing.at(), p = G.player; y.x = x; y.z = z; y.yaw = s.yaw; y.v = s.v; y.spin = s.spin; y.aboard = (s.helm || p.deck === s.ship.deck) && !p.dead; y.tied = !!G.tradeHeld; y.hidden = (G.fogK || 0) > 0.4 || G.crossing.m > 0.5; return y;
  },
  /* one set down beside you, for a link: `right` and `ahead` metres from your middle, what she has in mind, and whose she is; `with`: beside those put there already */
  put(kind, right, ahead, { yaw = 0, v, state = 'way', way: id, people = PEOPLE[kind][0], with: beside = false } = {}) {
    if (!this.on) this.fill(); const y = this.you(), c = Math.cos(y.yaw), s = Math.sin(y.yaw); if (!beside) for (const q of this.runs.slice()) if (q.kind === kind || Math.hypot(q.x - y.x, q.z - y.z) < 1700) { this.drop(q); this.gone[q.id] = 1; this.runs.splice(this.runs.indexOf(q), 1); }
    const q = this.start({ id: `put:${kind}:${people}`, kind, people, way: id }, 0); q.x = y.x + c * right - s * ahead; q.z = y.z - s * right - c * ahead; q.yaw = q.head = q.want = y.yaw + yaw; q.v = q.top = v ?? y.v; q.s = q.W.near(q.x, q.z, 0, true); q.state = state; this.runs.push(q);
    if (state === 'come') { q.with = 0; q.side = Math.sign(right) || 1; } if (state === 'hunt') { q.best = 1e9; q.gained = this.now; q.blind = q.shoal = q.close = 0; } return q;
  },

  /* ---------------- a step ---------------- */
  update(dt) {
    if (!this.made) return; if (this.off || G.zone !== 'sea') { if (this.on) { this.clear(); this.on = false; } return; } if (!this.on) this.fill();
    const w = this.w; this.now += dt; w.now = this.now; this.asks -= dt;
    if (this.asks <= 0) { this.asks = 0.5; const h = this.hour(), off = Math.abs(h - this.clock) > 0.25; this.odd = off ? this.odd + 1 : 0; if (this.odd > 1) this.fill(); else if (!off) { this.clock = h; this.come(); } } else this.clock += dt * 24 / G.sky.dayLength;
    w.you = this.you(); w.ships = this.runs; w.wind = G.sail.wind(); w.rough = smooth(0.4, 0.9, Swell.blow) * Swell.k; w.lee = 1; w.spared = !!G.raid && G.raid.spared();
    for (let left = dt; left > 1e-6; left -= 0.1) { const d = Math.min(left, 0.1); for (const q of this.runs) { if (q.raid) { q.raid.steer(d, w); continue; } /* (one who fights: world/searaid.js; Session 3911) */ q.guest = this.aboard(q) || (Market.q === q && !!Market.d && G.player.deck === Market.d); minds(q, d, w, (what) => this.tell(what, q)); if (this.aboard(q) && (q.kind === 'patrol' || !q.W.closed && q.s > q.W.len - 260)) q.pace = 0; /* (she takes nobody into the mist with her) */ if (q.state !== 'warp' && q.state !== 'moored' && q.state !== 'off') steer(q, d, w); } }
    Boarding.update(dt, this.runs, this.now); Market.update(dt, w, this.runs, (what, q) => this.tell(what, q));
    G.sail.lee = w.lee;
    for (const q of this.runs.slice()) { if (q.W.closed) continue; const d = w.you ? Math.hypot(q.x - w.you.x, q.z - w.you.z) : 1e9; if (q.s > q.W.len - 40 && (outOf(q.x, q.z) < -45 || d > GONE) && !this.aboard(q)) { this.drop(q); this.gone[q.id] = 1; this.runs.splice(this.runs.indexOf(q), 1); } }
    this.draw(dt); if (G.raid) G.raid.update(dt);
  },
  aboard(q) { return !!q.b && G.player.deck === q.b.deck; },
  /* is this the deck of one of these, or her plank? */
  guest(d) { return !!d && (d === Market.d || this.hulls.some((b) => b.q && b.deck === d)); },
  tell(what, q) {
    if (q.kind === 'trader') { this.trades(what, q); return; } if (q.done || q.again > this.now) this.spent[q.id] = q.again;
    const at = _v.set(q.x - this.ox, 6, q.z - this.oz), cry = (id, far, vol) => { if (G.sound) G.sound.play(id, { at: at.clone(), vol, carry: FAR[far] }); }, note = (t) => { if (this.w.you && this.w.you.aboard) G.emit('note', t); };
    if (what === 'looks') { q.hailAt = G.t; cry('seaship_pipe', 'pipe', 0.7); this.later = [G.t + 2.6, 'seaship_hail', q]; } else if (what === 'sighted') cry('seaship_bell', 'bell', 0.8); else if (what === 'done') cry('seaship_pipe', 'pipe', 0.6);
    else if (what === 'hunts') { cry('seaship_horn', 'horn', 0.9); note(NOTE.hunts[q.people]); } else if (what === 'caught') { q.hailAt = G.t; cry('seaship_roar', 'roar', 0.8); note(NOTE.caught); } else if (what === 'taken') cry('seaship_horn', 'horn', 0.7); else if (what !== 'leaves') { cry('seaship_horn', 'horn', 0.55); note(NOTE.lost); }
    this.log = this.log || []; this.log.push([Math.round(this.now), what, q.id, w3(this.w.you, q)]); if (this.log.length > 60) this.log.shift();
  },

  /* and what is heard and read of a trader (Session 3910) */
  trades(what, q) {
    /* they read the name on your stern, and call it across once (Session 3931) */
    if (what === 'hail' && this.w.you && this.w.you.aboard && G.oneTag && G.oneTag.afloat() && !q.sour) G.emit('note', '“Ahoy, ' + G.oneTag.theShip() + '!”');
    if (q.sour) this.spent[q.id] = 1; const at = _v.set(q.x - this.ox, 6, q.z - this.oz), cry = (id, far, vol) => { if (G.sound) G.sound.play(id, { at: at.clone(), vol, carry: FAR[far] }); }, y = this.w.you, near = y && Math.hypot(y.x - q.x, y.z - q.z) < 430, L = NOTE[q.people] || NOTE.gate, said = L[what === 'waits' && q.guest ? 'moored' : what];
    if (what === 'hail' || what === 'heaves' || what === 'waits' || what === 'moored') q.hailAt = G.t; if (what === 'hail') { cry('seaship_bell', 'bell', 0.7); this.later = [G.t + 1.2, 'seaship_hail', q, G.t + 3.4, 'seaship_hail2']; if (y && y.aboard && !this.told && !q.sour && !(G.raid && G.raid.on)) { this.told = true; G.emit('note', NOTE.trader); } }
    else if (what === 'heaves') { cry('seaship_bell', 'bell', 0.8); this.later = [G.t + 1.6, 'seaship_hail', q]; if (y && y.aboard) G.emit('note', NOTE.heaves); this.told = true; }
    else { if (what === 'waits' || what === 'goes' || what === 'off') cry('seaship_hail2', 'hail', 0.8); else if (what !== 'moored') cry('seaship_bell', 'bell', 0.8); if (said && near) G.emit('note', said); }
    this.log = this.log || []; this.log.push([Math.round(this.now), what, q.id, w3(y, q)]); if (this.log.length > 60) this.log.shift();
  },

  /* ---------------- drawn ---------------- */
  draw(dt) {
    const o = SEA.origin, eye = G.camera.position, p = G.player, dx = this.ox - o[0], dz = this.oz - o[1], moved = dx || dz; this.ox = o[0]; this.oz = o[1];
    if (moved) for (const b of this.hulls) if (b.q) { const d = b.deck; d.pos.x += dx; d.pos.z += dz; d.m.setPosition(d.pos); d.inv.copy(d.m).invert(); b.wake.shift(dx, dz); }
    /* the nearest have the hulls */
    for (const q of this.runs) q.d = Math.hypot(q.x - o[0] - eye.x, q.z - o[1] - eye.z);
    for (const id in SHIPS) { const L = this.runs.filter((q) => q.kind + ':' + q.people === id).sort((a, b) => a.d - (a.b ? 200 : 0) - b.d + (b.b ? 200 : 0)); L.forEach((q, i) => { if (i >= SHIPS[id] && q.b) this.drop(q); }); L.slice(0, SHIPS[id]).forEach((q) => { if (!q.b) { const b = this.hulls.find((e) => e.id === id && !e.q); if (b) { b.q = q; q.b = b; b.sea.at = -9; b.fresh = true; } } }); }
    const night = U.uNight.value, w = G.weather && G.weather.now, thick = clamp((w ? w.rain * 0.8 + w.mist * 0.8 : 0) + G.crossing.m + (G.fogK || 0), 0, 1), near = {}, P = this.lamps.attributes.position, A = this.lamps.attributes.aLit, C = this.lamps.attributes.aInk; let loud = 0, run = 0; this.points.visible = night > 0.02 && this.hulls.some((b) => b.q); this.points.material.uniforms.uPx.value = (G.renderer ? G.renderer.domElement.height : 720) / 720;
    for (const b of this.hulls) {
      const q = b.q; if (!q) { b.lamps.forEach((_, i) => A.setX(b.slot + i, 0)); continue; } const x = q.x - o[0], z = q.z - o[1], d = q.d; this.ride(b, dt, x, z);
      b.deck.set(x, b.sea.y - 0.05, z, q.yaw, b.sea.p, b.sea.r + b.heel, b.fresh); const my = Math.hypot(p.pos.x - x, p.pos.z - z); if (my < SOLID !== b.deck.on) { if (my < SOLID) b.deck.lay(); else b.deck.lift(); } if (b.deck.on && (my < b.deck.reach + 30 || (q.raid && q.raid.crewed))) b.deck.step(dt);
      b.root.matrix.copy(b.deck.m); b.root.matrixWorldNeedsUpdate = true; b.root.visible = d < SEEN; b.show(d); b.fresh = false;
      /* the yards come round to the wind, and the canvas: a raider lies under a shortened sail until she wants all of it */
      const [wx, wz] = this.w.wind, cy = Math.cos(q.yaw), sy = Math.sin(q.yaw), lx = wx * cy - wz * sy, fair = -sy * wx - cy * wz, lies = q.state === 'heave' || q.state === 'warp' || q.state === 'moored', way = clamp(q.v / 2.5, 0, 1), want = q.kind === 'raider' ? (q.state === 'hunt' || q.state === 'beside' || q.state === 'leave' ? 1 : 0.62) : lies ? 0 : 1, all = q.state === 'show';
      b.turn = damp(b.turn, q.furl !== undefined ? 1.35 /* (alongside: her yard lies along her, clear of yours) */ : lies ? (lx > 0 ? -1.3 : 1.3) /* (her yards are laid along her, clear of yours) */ : clamp(-lx * 0.7, -0.7, 0.7), 0.5, dt); b.out = all ? 1 : damp(b.out, q.furl ?? want * lerp(0.35, 1, way), 0.7, dt); b.trim(b.turn, b.out, lerp(0.35, 1, (fair + 1) / 2) * (0.94 + 0.06 * Math.sin(G.t * 0.7 + b.slot))); b.heel = damp(b.heel, clamp(-q.spin * q.v * 0.05 - lx * 0.035, -0.11, 0.11), 0.9, dt);
      const wake = d < WAKES; if (wake !== b.wake.group.visible) { b.wake.group.visible = wake; b.wake.clear(); } const sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), L = b.H.L; if (wake) b.wake.update(dt, x, z, q.yaw, x + sx * (L - 1), z + sz * (L - 1), q.v);
      if (!G.noDraw && G.fx && d < 260 && q.v > 6) { b.spray = (b.spray || 0) + dt * (q.v - 5) * 2; while (b.spray >= 1) { b.spray -= 1; const e = Math.random() < 0.5 ? -1 : 1, X = x - sx * (L - 0.6) + cy * e, Z = z - sz * (L - 0.6) - sy * e; G.fx.soft.emit(X, 0.3 + Swell.at(X, Z), Z, -sx * q.v * 0.5 + cy * e * (1.5 + Math.random() * 2), 1.4 + Math.random() * 2.2, -sz * q.v * 0.5 - sy * e * (1.5 + Math.random() * 2), 0.6 + Math.random() * 0.4, 0.13, 0.92, 0.95, 0.97, 0.5, 7, 0.5, 0.5); } }
      b.lamps.forEach(([a, h, c, k, red], i) => { b.deck.world(a, h, c, _w); P.setXYZ(b.slot + i, _w.x, _w.y, _w.z); const s = _w.distanceTo(eye); A.setXY(b.slot + i, d < SEEN ? k * night * 0.75 * Math.exp(-s / lerp(5000, 700, thick)) * smooth(2, 12, s) : 0, 10 + clamp(900 / s, 0, 30)); if (red) C.setXYZ(b.slot + i, 1, 0.16, 0.05); else C.setXYZ(b.slot + i, 1, 0.72, 0.4); });
      if (!(q.raid && q.raid.crewed) && (!near[b.id] || near[b.id].q.d > d)) near[b.id] = b;
      const r = Math.max(0, b.H.out(...own(b, p.pos))), n = clamp(1 - r / 60, 0, 1); if (n * n > loud) { loud = n * n; run = clamp(q.v / 15, 0, 1); } if (r < 80) { b.creak = (b.creak ?? 2) - dt * (0.5 + run); if (b.creak <= 0) { b.creak = 2.5 + Math.random() * 5; say(Math.random() < 0.7 ? 'ship_creak' : 'ship_canvas', b.deck.world(0, 4, 0, _w), 0.4); } }
    }
    P.needsUpdate = A.needsUpdate = C.needsUpdate = true; SeaLamps.update(this.hulls); this.crew.update(dt, near); Market.draw(dt, this.hulls); if (G.sound && G.sound.hold) G.sound.hold('seahull', loud * (0.25 + 0.75 * run), run);
    const l = this.later; if (l && G.t >= l[0]) { const q = l[2]; if (q.b && G.sound) G.sound.play(l[1], { at: q.b.deck.world(0, 5, 0, new V3()), vol: 0.75, carry: FAR.hail }); this.later = l[3] ? [l[3], l[4], q] : null; }
  },
  /* the swell under her: its mean, and its slope along her and across, come to slowly */
  ride(b, dt, x, z) {
    const s = b.sea, q = b.q, c = Math.cos(q.yaw), n = Math.sin(q.yaw), L = b.H.L, W = b.H.s.beam / 2; let h = 0, a = 0, r = 0; if (Swell.k <= 0) { s.y = s.p = s.r = s.v = s.pv = s.rv = 0; return; }
    for (const i of q.d < 700 ? [-0.8, 0, 0.8] : [0]) for (const e of [-1, 1]) { const lz = i * L, lx = e * W, k = Swell.at(x + lx * c + lz * n, z - lx * n + lz * c); h += k; a -= k * lz; r += k * lx; }
    const N = q.d < 700 ? 6 : 2, cap = (v, m) => m * Math.tanh(v / m), to = [h / N, N === 6 ? cap(a / (4 * 0.64 * L * L), RIDE.nod[2]) : 0, cap(0.6 * r / (N * W * W), RIDE.lean[2])];
    if (!(G.t - s.at < 0.5) || b.fresh) { s.y = to[0]; s.p = to[1]; s.r = to[2]; s.v = s.pv = s.rv = 0; } s.at = G.t;
    for (let left = dt; left > 1e-6; left -= 1 / 60) { const d = Math.min(left, 1 / 60), go = (v, u, t, [w, y]) => u + (w * w * (t - v) - 2 * y * w * u) * d; s.v = go(s.y, s.v, to[0], RIDE.rise); s.y += s.v * d; s.pv = go(s.p, s.pv, to[1], RIDE.nod); s.p += s.pv * d; s.rv = go(s.r, s.rv, to[2], RIDE.lean); s.r += s.rv * d; }
  },
  /* the lamps that answer the lighthouse (world/sea.js): a place for each, from its middle; one with no ship is out of the world */
  answers(x, z) { const L = this.list || (this.list = Array.from({ length: BERTHS }, () => [0, 0, 0])); for (let i = 0; i < BERTHS; i++) { const b = this.hulls[i], q = b && b.q && this.on ? b.deck.world(b.lamps[0][0], b.lamps[0][1], b.lamps[0][2], _w) : null; L[i][0] = q ? q.x - x : 1e5; L[i][1] = q ? q.y : 0; L[i][2] = q ? q.z - z : 1e5; } return L; },
  /* for a check: the least water between any two hulls now, yours with them */
  least() { let m = 1e9; const y = this.you(), L = this.runs; for (let i = 0; i < L.length; i++) { for (let j = i + 1; j < L.length; j++) m = Math.min(m, gap(L[i], PACES[L[i].kind], L[j], PACES[L[j].kind])); if (y) m = Math.min(m, gap(L[i], PACES[L[i].kind], y, YOU)); } return m; }, LEAST,
};
const own = (b, p) => { const l = b.deck.local(p, _w); return [l.x, l.z]; };
const w3 = (y, q) => (y ? Math.round(Math.hypot(y.x - q.x, y.z - q.z)) : -1);
G.seaships = SeaShips;
