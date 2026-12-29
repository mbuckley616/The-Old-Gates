/* global THREE */
// When your ship has taken more than she can (Session 3973; Michael's A on #3514, 28 Dec 2026): she sinks, and you can get her back. Where she lies and how she is had again: Session 4059, on his note of 29 Dec
// ("realistically when would you ever see it in that state? I would think most people would just immediately pay the harbormaster").
//   She never goes down in deep water. There is timber and there are casks in her: she fills, swims on awash, and the sea carries her in to the shallows off Portclare (`HOME`, world/shoals.js), in plain sight of
// its quay, where she settles with her stern dry and her masts up.
//   the minute     `SINK.secs` from the blow. Her crew take the boat and lie off her, calling. You may fetch what is in your cabin's chest, or go. Nobody of the crew is ever lost
//   then           one still aboard goes with her to the shallows; one in the water sees her go off awash, and the boat keeps within a few strokes of them, wherever they swim
//   the boat       rows you to Portclare, whose harbour master has her raised. Your crew wait there on the quay (`where`, asked by world/crew-aboard.js)
//   the wreck      is herself, lying there: her cabin can be walked into and its chests opened, and nothing in them is lost. Her lower deck is full of the sea, and shut
//   what is lost   for a while: the goods you were trading (`WARES`, game/wares.js), which lie in their casks on the sand by her
//   had again      two ways, and the harbour master says both (game/raise-ship.js): raised now, his divers bring the goods up and keep a third (`divers`); or fetched by you first, swum to or rowed (`rowed`; the boatman is
//                  world/wreckboat.js, and the first time is free). With no goods by her, only the first
//   raising her    gold and a night. For one who has too little, all they have, and three nights: nobody is left with no ship for good
// Kept: `S.w.hull.going` the seconds she has; `S.w.wreck` = { at: a bank's id, quay: a harbour's, home: you are ashore, rowed: the free trip is had }; `S.w.sunk` by a bank's id, what lies there.
// Told on the bus: 'wreck' as she is lost, 'ashore' as you are on land or on her, 'afloat' as she is raised. The words are drafts, the numbers first guesses.
import { G, say } from '../game/ctx.js';
import { S, give, pay, setFlag, take } from '../game/state.js';
import { REST, after, fadeTo } from '../game/play.js';
import { WARES } from '../game/wares.js';
import { aboard } from '../game/crew.js';
import { Loading } from '../ui/loading.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { HULL as BOAT, boat as drawBoat } from './hamlet.js';
import { SHIP, outside } from './ship.js';
import { CF, WELL } from './ship-below.js';
import { HARBOURS } from './seachart.js';
import { BERTHS, Gangway, berthAt } from './gangway.js';
import { REGIONS, raiseAhead } from './regions.js';
import { Hull } from './hull.js';
import { HOME, LIES, groundOf, seen, shoal } from './shoals.js';
import { Swell } from './swell.js';
import { angDelta, damp, dampAngle, lerp, rng, smooth } from '../core/util.js';

export const SINK = { secs: 60, drift: 2.6, row: 3.6, price: 100, share: 3 /* the divers keep one in so many */, fare: 5, nights: 3 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), YARDS = { redmouth: 'vale', portclare: 'coast' }, RAISED = 'portclare', FERRY = [609.5, 762.5, -0.23];
/* one whose bed went down with her, or lies out at sea, wakes on the quay by the shipwright */
for (const id in YARDS) { const [x, , z, yaw] = BERTHS[id].wake; REST['quay:' + id] = [x, z, yaw, YARDS[id]]; }
/* by the shipwright, one place to each, in the numbers of the country it is in */
const WAIT = { redmouth: [[341.2, 1.35, 350.9, -1.9], [343.6, 1.35, 346.4, 2.6], [343.9, 1.35, 352.2, -0.9], [343.4, 1.35, 355.2, -0.4], [341.8, 1.35, 353.8, -1.4]], portclare: [[595.6, 3.5, 757.0, -1.2], [595.0, 3.5, 760.8, -1.7], [597.6, 3.5, 764.0, -0.6], [593.2, 3.5, 758.8, -1.5], [598.0, 3.5, 760.2, -0.9]] };
const CALLS = { gervase: ['Gervase', ['She’s filling faster than I can bail. Leave her!', 'Leave her, I said! I can build another ship.']], sera: ['Sera', ['The boat’s here. Jump!', 'She’s going. Come away from her!']], idir: ['Idir', ['Leave the pots! I have left the pots!', 'My friend, the sea does not wait. Jump!']] };
const pull = (P, t) => { const k = 0.5 + 0.5 * Math.sin(t * 1.7); P.rw = P.lw = 1; P.rh.set(0.24, 0.92 + 0.06 * k, -0.62 + 0.3 * k); P.lh.set(-0.24, 0.92 + 0.06 * k, -0.62 + 0.3 * k); P.rd.set(0, 0, -1); P.lean = 0.24 - 0.34 * k; };
const say_ = (who, line) => G.emit('note', `${who}: “${line}”`, 'said');
const cased = (s) => s[0].toUpperCase() + s.slice(1);

export const Sinking = {
  w: null, drift: null, boat: null, who: [], calls: 0, told: 0, wrecked: false, creak: 0, busy: false, seats: {}, quays: {},
  get going() { const h = S.w.hull; return Hull.has && h && h.going > 0 ? h.going : 0; }, get wreck() { return Hull.has && S.w.wreck || null; },
  /* she cannot be sailed */
  get down() { return !!(this.going || this.wreck); },
  /* 0 as she is struck, 1 as she goes */
  get k() { return this.wreck ? 1 : this.going ? smooth(0, 1, 1 - this.going / SINK.secs) : 0; },

  /* ---------------- she is lost ---------------- */
  begin() {
    const s = G.sail, C = G.crossing; if (this.down) return true; if (!C || !C.on) return false; Hull.row.going = SINK.secs; this.calls = 0; this.creak = 0; if (s.helm) s.letGo(); s.trim(0); this.crew();
    if (S.w.restAt === 'ship' || /^sea-/.test(S.w.restAt || '')) S.w.restAt = 'quay:' + this.quay(); say('hull_burst', s.ship.deck.world(0, 1, -4, _a), 1); G.emit('note', 'She is going down. You have a minute.'); G.emit('save'); return true;
  },
  /* everybody with a place in her but one who walks with you, who stays by you */
  crew() { this.who = aboard().filter((q) => q.kind !== 'ally').map((q) => q.id); },
  quay() { return RAISED; },
  /* how many things you were trading lie by her */
  goods() { const w = this.wreck, L = w && (S.w.sunk || {})[w.at]; return L ? L.reduce((n, q) => n + q[1], 0) : 0; },
  /* the minute is over, or you have gone: where she will lie, and what was in her hold with her */
  lose() {
    const q = HOME; S.w.hull.going = 0; S.w.wreck = { at: q.id, quay: this.quay(), home: false }; const all = S.w.sunk || (S.w.sunk = {}), there = all[q.id] || (all[q.id] = []); let n = 0;
    for (const [id, k] of S.c.inv.filter((e) => WARES[e[0]] && e[1] > 0).map((e) => [e[0], e[1]])) { take(id, k); const e = there.find((o) => o[0] === id); if (e) e[1] += k; else there.push([id, k]); n += k; }
    this.cargo = n; G.emit('wreck'); G.emit('save');
  },
  over() {
    if (this.inHer(G.player)) { this.carry(); return; } this.lose(); this.drift = { t: 0 }; G.emit('note', 'She floats off, full of the sea. The current has her.');
  },
  inHer(p) { const d = G.sail.ship.deck; if (!p || p.dead || p.zone !== d.zone || d.far(p.pos.x, p.pos.z)) return false; const l = d.local(p.pos, _a); return outside(l.x, l.z) < 0.7 && l.y > -1.6; },
  /* one who stayed goes where she goes: a dark, and she lies on the bank with them on her stern */
  carry() {
    if (this.busy) return; this.busy = true; G.control = false; const w = S.w; fadeTo(1, 1.1, () => Loading.during('coast', () => {
      this.busy = false; if (S.w !== w) return; const C = G.crossing, s = G.sail, p = G.player; if (!this.wreck) this.lose(); const q = shoal(S.w.wreck.at); S.w.wreck.home = true; this.ferry = 'wreck'; C.ease = 0; C.seen = null; C.m = 0; if (G.zone !== 'coast') { for (const _ of raiseAhead('coast')); C.swap('coast'); C.ease = 0; C.held = null; } s.v = s.set = s.spin = s.rud = s.off = 0; C.just = 'coast';
      this.hold(); s.sway(0); s.place(true); C.seat(); this.stand(p); this.boat = null; G.sky.hour = (G.sky.hour + 1) % 24; if (G.crewmates) G.crewmates.settle();
      after(1.2, () => G.emit('note', 'The sea has carried her to ' + q.name + ', and set her down.')); if (this.cargo) after(6, () => G.emit('note', 'What you were trading lies on the sand beside her.')); if (G.Diving) G.Diving.sync(); G.emit('ashore'); G.emit('save'); fadeTo(0, 1.6, () => { G.control = true; });
    }));
  },
  stand(p) { const d = G.sail.ship.deck; d.world(1.5, SHIP.quarter + 0.05, 7.2, p.pos); p.mode = 'move'; p.act = null; p.vel.set(0, 0, 0); p.wet = 0; p.grounded = true; p.deck = d; p.deckK = 1; p.yaw = G.cam.yaw = d.yaw - 0.4; G.cam.pitch = 0.12; G.cam.init = false; if (p.cape && p.cape.reset) p.cape.reset(); const a = G.ally; if (a) { d.world(-1.2, SHIP.quarter + 0.05, 7.4, a.pos); a.vel.set(0, 0, 0); a.deck = d; a.fresh = true; } },
  /* her place on the bank: [X, Z, yaw] of the world */
  lies() { const q = shoal(S.w.wreck.at) || HOME; return [q.x + q.berth[0], q.z + q.berth[1], q.berth[2]]; },
  hold() { const C = G.crossing, [X, Z, yaw] = this.lies(), [x, z] = C.at(), s = G.sail; if (s.helm) s.letGo(); s.v = s.spin = s.rud = 0; if (s.set) s.trim(0); if (Math.hypot(X - x, Z - z) > 0.3 || Math.abs(angDelta(yaw, s.yaw)) > 0.01) C.put(X, Z, yaw); },

  /* ---------------- the boat ---------------- */
  make() { const M = new Mesher(39790); M.at(0, 0, 0); drawBoat(M, { len: 5.4, band: 0x9a3b2a, row: true }, rng('ship:boat')); const m = M.mesh('ship:boat'); m.matrixAutoUpdate = true; m.visible = false; G.scene.add(m); return m; },
  /* it is out, and by whom it lies: her, or whoever is in the water */
  out() { return !!(this.going || (this.wreck && !this.wreck.home)); },
  row(dt) {
    const C = G.crossing, p = G.player, s = G.sail, d = s.ship.deck, o = REGIONS[G.region].origin, m = this.mesh || (this.mesh = this.make()); if (this.wreck && this.wreck.home && G.zone === 'coast' && G.sail.on) { this.moored(m); return; } if (!this.out() || !G.sail.on || s.zone !== G.zone) { m.visible = false; this.boat = null; return; }
    const swims = !p.dead && p.zone === s.zone && !this.inHer(p) && (p.wet > 0.4 || p.icy || p.mode === 'dive'), her = d.world(6.9, 0, 3.4, _a); let b = this.boat, X = her.x + o[0], Z = her.z + o[1], yaw = s.yaw;
    if (!b) { b = this.boat = { X, Z, yaw, v: 0, kept: 0 }; this.crew(); }
    if (swims || b.with) { b.with = !p.dead && !this.inHer(p) && (swims || Math.hypot(b.X - her.x - o[0], b.Z - her.z - o[1]) > 25); if (b.with) { const x = p.pos.x + o[0], z = p.pos.z + o[1], dx = b.X - x, dz = b.Z - z, l = Math.hypot(dx, dz) || 1; if (l > 90) { b.X = x + dx / l * 45; b.Z = z + dz / l * 45; } X = l < 3.4 ? b.X : x + dx / l * 3; Z = l < 3.4 ? b.Z : z + dz / l * 3; yaw = l > 5 ? Math.atan2(dx, dz) : b.yaw; } }
    const dx = X - b.X, dz = Z - b.Z, l = Math.hypot(dx, dz); if (l > 60 && !b.with) { b.X = X; b.Z = Z; b.yaw = yaw; b.v = 0; } else { b.v = damp(b.v, Math.min(SINK.row, l * 0.9), 2, dt); if (l > 0.02) { const g = Math.min(l, b.v * dt); b.X += dx / l * g; b.Z += dz / l * g; } b.yaw = dampAngle(b.yaw, l > 4 ? Math.atan2(-dx, -dz) : yaw, 1.4, dt); }
    /* nobody swims through it */
    const x = b.X - o[0], z = b.Z - o[1], c = Math.cos(b.yaw), n = Math.sin(b.yaw), y = Swell.at(x, z) - 0.06 + 0.04 * Math.sin(G.t * 1.3); { const ex = p.pos.x - x, ez = p.pos.z - z, u = (ex * c - ez * n) / 1.35, v = (ex * n + ez * c) / 3.1, r = Math.hypot(u, v); if (r < 1 && r > 0.01 && Math.abs(p.pos.y - y) < 1.6 && !this.inHer(p)) { p.pos.x = x + ex / r; p.pos.z = z + ez / r; } }
    b.x = x; b.z = z; b.y = y; m.visible = true; m.position.set(x, y, z); m.rotation.set(0.02 * Math.sin(G.t * 1.1), b.yaw, 0.03 * Math.sin(G.t * 0.9 + 1), 'YXZ');
    this.who.forEach((id, i) => { const q = this.seat(id, i), at = [0.05, -0.42, 0.5, -0.2, -0.2][i % 5] * 2.7, e = i > 3 ? -0.35 : i > 2 ? 0.35 : 0; q.x = x + at * n + e * c; q.z = z + at * c - e * n; q.y = y + BOAT.floor + 0.03; q.yaw = b.yaw + (i === 0 || i === 1 ? Math.PI : 0); const f = G.folk.find((k) => k.id === id + '_crew' || k.id === 'rider_' + id); if (f && f.l && f.place() === q) { f.l.set(q.x, q.y, q.z); f.lyaw = q.yaw; } });
  },
  /* she lies on the shallows and you are ashore: the boat is at the quay with its man by it, or by her while you are out there (world/wreckboat.js) */
  moored(m) {
    const p = G.player, d = G.sail.ship.deck, far = Math.hypot(p.pos.x - G.sail.x, p.pos.z - G.sail.z); if (this.ferry === 'wreck') { if (far > 55) this.ferry = 'quay'; } else if (far < 32 && !this.busy) { d.world(-7.2, 0, 6.5, _a); G.camera.getWorldDirection(_b); const c = G.camera.position; if (_b.x * (_a.x - c.x) + _b.z * (_a.z - c.z) < 0) this.ferry = 'wreck'; } /* (he comes out for one who swam, while you are not looking) */ const out = this.ferry === 'wreck', her = d.world(-7.2, 0, 6.5, _a), [x, z, yaw] = out ? [her.x, her.z, G.sail.yaw] : FERRY, y = -0.06 + 0.04 * Math.sin(G.t * 1.3);
    const b = this.boat = { x, y, z, yaw, ferry: true }; m.visible = true; m.position.set(x, y, z); m.rotation.set(0.02 * Math.sin(G.t * 1.1), yaw, 0.03 * Math.sin(G.t * 0.9 + 1), 'YXZ'); const c = Math.cos(yaw), n = Math.sin(yaw), q = this.man, at = 0.2; q.x = x + at * n; q.z = z + at * c; q.y = y + BOAT.floor + 0.03; q.yaw = yaw; return b;
  },
  ferry: 'quay', man: { zone: 'coast', x: 0, z: 0, y: 0, yaw: 0, seat: 0.38, rest: 'chair', does: 'back', turns: false, there: true },
  fare() { const w = this.wreck; return w && w.rowed ? Math.min(SINK.fare, S.c.gold) : 0; },
  /* rowed out to her, and back */
  rowed(out) {
    if (this.busy) return; this.busy = true; G.control = false; const w = S.w, gold = out ? this.fare() : 0; fadeTo(1, 0.8, () => { this.busy = false; if (S.w !== w || !this.wreck) { G.control = true; fadeTo(0, 0.6); return; } if (gold) pay(gold); if (out) this.wreck.rowed = true; const p = G.player; this.ferry = out ? 'wreck' : 'quay';
      if (out) this.stand(p); else { const [x, y, z, yaw] = BERTHS[RAISED].wake; p.deck = null; p.deckK = 0; p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.mode = 'move'; p.act = null; p.wet = 0; p.yaw = G.cam.yaw = yaw; G.cam.init = false; if (p.cape && p.cape.reset) p.cape.reset(); if (G.ally) { G.ally.pos.set(x - 1.2, y, z + 0.8); G.ally.vel.set(0, 0, 0); G.ally.deck = null; G.ally.fresh = true; } } G.emit('save'); fadeTo(0, 1, () => { G.control = true; }); });
  },
  seat(id, i) { const k = id + ':' + i + ':' + G.zone; return this.seats[k] || (this.seats[k] = { zone: G.zone, x: 0, z: 0, y: 0, yaw: 0, seat: 0.38, rest: 'chair', does: i === 0 ? pull : 'back', turns: false, there: true }); },
  /* where one of hers is while she is not to be lived in; nothing: wherever they would be (world/crew-aboard.js) */
  where(id) {
    if (!this.down) return id === 'gervase' && G.crewmends ? G.crewmends.at() : undefined;   /* (at a hole in her side with his boards: world/crew-mends.js; Session 4055) */
    if (!this.who.length) this.crew(); const i = this.who.indexOf(id); if (i < 0) return undefined; if (this.out()) return this.boat ? this.seat(id, i) : null;
    const w = this.wreck, k = w.quay + ':' + i, q = WAIT[w.quay][i % 5] /* (five, on the days when two are waiting for one bunk: game/crew-raid.js; Session 3999) */; return this.quays[k] || (this.quays[k] = { zone: YARDS[w.quay], x: q[0], y: q[1], z: q[2], yaw: q[3], does: i & 1 ? 'back' : null, there: true });
  },
  /* into the boat, and to the harbour */
  leave() {
    if (this.busy) return; this.busy = true; G.control = false; const w = S.w; const id = this.wreck ? this.wreck.quay : this.quay(), to = YARDS[id]; fadeTo(1, 0.9, () => Loading.during(to, () => {
      this.busy = false; if (S.w !== w) return; const C = G.crossing, s = G.sail, [x, z] = C.at(); if (!this.wreck) this.lose(); S.w.wreck.quay = id; S.w.wreck.home = true; this.drift = null; const h = Math.max(1, Math.round(Math.hypot(HARBOURS[id].x - x, HARBOURS[id].z - z) / 1100));
      C.ease = 0; C.seen = null; C.m = 0; if (G.zone !== to) { for (const _ of raiseAhead(to)); C.swap(to); C.ease = 0; C.held = null; } C.just = to; this.hold(); Gangway.wake(id, s); C.seat(); this.row(0); G.sky.hour = (G.sky.hour + h) % 24; G.hud.lastPlace = ''; if (G.crewmates) G.crewmates.settle();
      after(0.8, () => G.emit('banner', cased(HARBOURS[id].say), h + (h > 1 ? ' hours' : ' hour') + ' in the boat')); if (G.Diving) G.Diving.sync(); G.emit('ashore'); G.emit('save'); fadeTo(0, 1.4, () => { G.control = true; });
    }));
  },

  /* ---------------- raised ---------------- */
  price() { return SINK.price; },
  /* what his divers bring up, all of it that lies there but their third */
  divers() { const at = S.w.wreck && S.w.wreck.at, L = (S.w.sunk || {})[at]; if (!L || !L.length) return 0; let own = Math.floor(this.goods() / SINK.share), n = 0; const back = L.map((q) => [...q]).sort((a, b) => b[1] - a[1]); for (let i = 0; own > 0; i = (i + 1) % back.length) if (back[i][1] > 0) { back[i][1]--; own--; } for (const [id, k] of back) if (k) { give(id, k, true); n += k; } S.w.sunk[at] = []; return n; },
  raised(id) { const s = G.sail, C = G.crossing; S.w.wreck = null; this.drift = null; Hull.whole(); if (s.ship) this.show(false); if (s.on && C.on) { C.put(...berthAt(id)); Gangway.wake(id, s); } else { S.w.sea = [0, 0, ...berthAt(id)]; setFlag('tied', id); } G.emit('afloat'); if (G.crewmates) G.crewmates.settle(); },

  /* ---------------- each step (world/hull.js) ---------------- */
  update(dt) {
    if (this.w !== S.w) { this.w = S.w; this.drift = null; this.boat = null; this.who = []; this.busy = false; } const s = G.sail, p = G.player, h = S.w.hull;
    if (this.going) {
      const t0 = SINK.secs - h.going, t = t0 + dt; if (!G.paused && !Hull.held) h.going = Math.max(0, h.going - dt); if (s.set) s.trim(0); if (s.helm) s.letGo(); const c = this.who.filter((id) => CALLS[id]);
      for (const [n, at] of [[0, 4], [1, 24], [2, 44]]) if (t0 < at && t >= at && c.length) { const [name, L] = CALLS[c[n % c.length]]; say_(name, L[n >= c.length || n === 2 ? 1 : 0]); }
      if (t0 < 48 && t >= 48) G.emit('note', 'She is nearly gone.'); if ((this.creak -= dt) <= 0) { this.creak = 2.4 + Math.random() * 2; say('ship_creak', s.ship.deck.world(0, 2, Math.random() * 16 - 8, _a), 0.9); } this.foam(dt, s, 1);
      if (h.going <= 0) { h.going = 0; this.over(); }
    } else if (this.wreck && this.drift) {
      /* she goes off down the wind, awash; and when she is out of sight she is where she was going */
      const q = this.drift; q.t += dt; const [wx, wz] = s.wind(), far = Math.hypot(p.pos.x - s.x, p.pos.z - s.z), v = SINK.drift * smooth(0, 6, q.t) * (1 + far / 120); s.v = 0; s.x += wx * v * dt; s.z += wz * v * dt; this.foam(dt, s, 0.4); if (this.inHer(p)) { this.drift = null; this.carry(); } else { G.camera.getWorldDirection(_b); const away = _b.x * (s.x - p.pos.x) + _b.z * (s.z - p.pos.z) < 0; if (far > 420 || (far > 130 && away)) { this.drift = null; this.hold(); } }
    } else if (this.wreck && !this.busy) { this.hold(); const [X, Z] = this.lies(), o = REGIONS[G.region].origin; if (!this.wreck.home && !p.dead && Math.hypot(p.pos.x + o[0] - X, p.pos.z + o[1] - Z) > 1800) this.wreck.home = true; }
    this.show(!!this.wreck); this.row(dt); this.casks();
  },
  /* another save's ship, or none: dry again, and her boat and casks put away */
  clear() { this.w = null; this.drift = this.boat = null; this.who = []; this.busy = false; for (const m of [this.mesh, this.pile]) if (m) m.visible = false; if (this.wrecked && G.sail && G.sail.ship) this.show(false); },
  /* how she lies, over what the swell does with her */
  lay(s) { const k = this.k, w = this.wreck && !this.drift; if (w) { const q = LIES.port; s.y = -q.low; s.pitch = q.pitch; s.roll = q.roll; return; } s.roll = lerp(s.roll - Hull.list, LIES.roll + s.roll * 0.4, k); s.pitch = lerp(s.pitch, LIES.pitch + s.pitch * 0.4, k); s.y -= lerp(Hull.low, LIES.low, k); },
  foam(dt, s, k) { if (!dt || G.noDraw || !G.fx) return; this.spit = (this.spit || 0) + dt * 60 * k; while (this.spit >= 1) { this.spit--; const z = Math.random() * 24 - 13, e = Math.random() < 0.62 ? 1 : -1; s.ship.deck.world(e * 3.9, 0, z, _b); const y = Swell.at(_b.x, _b.z); G.fx.soft.emit(_b.x, y + 0.05, _b.z, (Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 1.1, (Math.random() - 0.5) * 0.7, 0.8, 0.09 + Math.random() * 0.12, 0.85, 0.9, 0.92, 0.4, 5, 0.4, 0.5); } },
  /* a wreck or a ship: the sea comes into her or it does not, her lower deck is shut, and under the water she is seen as what lies under it is */
  show(on) {
    if (!on && !this.cap) { this.wrecked = false; return; } /* (nothing is laid on her until she is one: the lid of the stair cut five places on her deck off from the rest; Session 4059) */ if (on === this.wrecked && this.cap) return; this.wrecked = on; const ship = G.sail.ship, d = ship.deck; if (!this.cap) {
      this.inside = d.inside; const x = (WELL.x0 + WELL.x1) / 2, z = (WELL.z0 + WELL.z1) / 2 + 0.6, M = new Mesher(39791); M.at(0, 0, 0); for (let i = 0; i < 7; i++) M.ink([0x6b5134, 0x5d462d, 0x775b3b][i % 3], SURF.wood, 0.1).box(x + 0.02 * Math.sin(i * 7), CF + 0.03 + 0.012 * (i % 2), z - 0.95 + i * 0.32, 0.6, 0.03, 0.15, 0.05 * Math.sin(i * 3.1)); this.cap = M.mesh('ship:cap'); ship.root.add(this.cap); this.lid = d.body.floor(x, z, 0.62, 1.15, 0, () => (Sinking.wrecked ? CF + 0.06 : -1e9)); }
    this.cap.visible = on; if (this.lid) this.lid.gone = !on; d.inside = on ? null : this.inside; const to = seen(), from = kitMaterial(); if (to) ship.root.traverse((q) => { if (q.isMesh && q.material === (on ? from : to)) q.material = on ? to : from; }); Hull.draw();
  },

  /* ---------------- what was in her hold ---------------- */
  /* the bank that is near, if anything lies on it */
  near() { if (!Hull.has || !S.w.sunk || G.zone !== 'sea' && G.zone !== 'coast') return null; const o = REGIONS[G.zone].origin, p = G.player.pos; for (const id in S.w.sunk) { const q = shoal(id); if (q && (q.region || 'sea') === G.zone && S.w.sunk[id].length && Math.hypot(q.x - o[0] - p.x, q.z - o[1] - p.z) < 400) return q; } return null; },
  casks() {
    const q = this.near(), m = this.pile; if (!q) { if (m) m.visible = false; return; } if (!m) { const M = new Mesher(39792), R = rng('ship:casks'); for (const [x, z, y, a, up] of [[0, 0, 0, 0.3, 1], [0.95, 0.35, 0, 1.2, 1], [0.35, -0.95, 0.33, 0.5, 0], [-0.9, -0.6, 0.33, 2.1, 0], [0.5, 0.2, 0.95, 0.9, 1]]) { if (up) { M.at(x, y, z, a).ink(R.pick([0x7a5836, 0x6a4a2e]), SURF.wood, 0.08).drum(0, 0, 0, 0.3, 0.36, 0.45, 10).drum(0, 0.45, 0, 0.36, 0.3, 0.45, 10).ink(0x4c4c50).drum(0, 0.16, 0, 0.345, 0.355, 0.06, 10, false).drum(0, 0.68, 0, 0.355, 0.345, 0.06, 10, false); } else { M.at(x, y, z, a).ink(R.pick([0x7a5836, 0x6a4a2e]), SURF.wood, 0.08).log(0, 0, 0, 0.34, 0.45, 10).ink(0x4c4c50).log(0.25, 0, 0, 0.36, 0.03, 10).log(-0.25, 0, 0, 0.36, 0.03, 10); } }
      this.pile = M.mesh('ship:casks'); this.pile.matrixAutoUpdate = true; this.pile.castShadow = false; G.scene.add(this.pile); }
    const [x, y, z] = this.lie(q); this.pile.material = seen() || kitMaterial(); this.pile.visible = true; this.pile.position.set(x, y, z);
  },
  lie(q) { const [bx, bz, yaw] = q.berth, c = Math.cos(yaw), s = Math.sin(yaw), x = bx + 8.8 * c - 4 * s, z = bz - 8.8 * s - 4 * c, o = REGIONS[q.region || 'sea'].origin; return [x + q.x - o[0], groundOf(q, x, z) - 0.06, z + q.z - o[1]]; },
  /* where what she had in her lies, in the Coast's own numbers */
  port() { return this.lie(HOME); },
  gather(q) { const L = S.w.sunk[q.id]; let n = 0; for (const [id, k] of L) { give(id, k, true); n += k; } S.w.sunk[q.id] = []; say('chest', G.player.pos); G.emit('goods'); G.emit('note', n > 1 ? 'You have your goods again, all ' + n + '.' : 'You have your goods again.'); G.emit('save'); },

  /* ---------------- what interact would do (game/sail.js asks) ---------------- */
  prompt() {
    const p = G.player; if (!Hull.has || p.down || p.act || this.busy) return null; const q = this.near(); if (q) { const [x, y, z] = this.lie(q); if ((p.mode === 'dive' || p.pos.y < -1.6) && Math.hypot(p.pos.x - x, p.pos.z - z) < 2.6 && Math.abs(p.pos.y + 0.6 - y) < 3) return { type: 'ship', label: 'Take back your goods', go: () => this.gather(q) }; }
    const b = this.boat; if (!b || p.mode !== 'move') return null; const her = this.inHer(p); if (her && G.Below) { const e = G.Below.prompt(); if (e) return e; if (G.Below.has(p)) return null; } if (Math.hypot(b.x - p.pos.x, b.z - p.pos.z) > (her ? 6.8 : 4.8)) return null;
    if (b.ferry) return this.ferry === 'wreck' ? { type: 'ship', label: 'Be rowed back to the quay', go: () => this.rowed(false) } : null;
    const id = this.wreck ? this.wreck.quay : this.quay(); return { type: 'ship', label: (this.who.length ? 'Go with the boat to ' : 'Take the boat to ') + HARBOURS[id].say, go: () => this.leave() };
  },
  /* the wrecks on the chart (ui/seachart-ink.js) */
  marks() { if (!Hull.has) return []; const w = S.w.wreck, all = new Set([...Object.keys(S.w.sunk || {}), ...(w ? [w.at] : [])]); return [...all].map((id) => { const q = shoal(id), goods = ((S.w.sunk || {})[id] || []).length > 0, here = !!w && w.at === id && !this.drift; return q && { id: 'wreck:' + id, x: q.x, z: q.z, here, goods, slip: () => ({ title: cased(q.name), text: here ? 'My ship lies here, in plain sight of the quay.' : 'My ship lay here once.', notes: goods ? ['What I was trading is on the sand there. I shall have to dive for it.'] : [], state: here || goods ? 'left' : 'done', foot: here ? 'The harbour master at Portclare can raise her.' : '' }) }; }).filter(Boolean); },
};
Hull.sink = Sinking;
