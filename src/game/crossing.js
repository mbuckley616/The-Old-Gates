/* global THREE */
// Leaving one coast and coming in to another (Session 3789; docs/regions/the-sea.md, section 4), on the links that sail and nowhere else: the
// world's flag `sea` says so. Michael, 27 Dec 2026: "Considering we do loading zones to transition between zones, how would this work with
// ships?" This is how.
//   Only one country is loaded at a time, and the sea is one of them (world/sea.js). A bank of sea mist lies off each coast, on the line where the
// one gives way to the other (`GATES`). You sail into it; when nothing can be seen past the ship, what is beyond the mist is changed; you sail out.
//   Nothing aboard is touched. The ship is not taken anywhere: the place she is in changes its name round her. She is moved out of one zone and
// into the other with everybody on her deck (`Deck.move`), and where the two count from different middles, every number she and they
// have is moved by the difference in the same instant (`Deck.shift`), as is the pattern on the water. So the wheel stays in your hands, and the
// heading, the pace, the wake, the hour, a jump in the air and the view all go on.
//   The light is eased. Each country has its own sky, so the light it had is held and let go over `EASE` seconds (`light`).
//   There is no waiting, because the next coast is made on the way to it, a piece at a time (`ahead`; `raiseAhead`, world/regions.js). If she
// comes to the mist before it is ready, the mist lasts until it is.
//   And at sea the numbers are kept small: when she is `far` from the middle of them, the middle is moved to her.
import { G, say } from './ctx.js';
import { S, flag, setFlag } from './state.js';
import { Input } from '../core/input.js';
import { clamp, lerp, smooth } from '../core/util.js';
import { U } from '../render/shared.js';
import { SeaMist } from '../render/seamist.js';
import { Zones } from '../world/collide.js';
import { REGIONS, raiseAhead } from '../world/regions.js';
import { Loading } from '../ui/loading.js';
import * as Land from '../world/land.js';
import { GATES, HARBOURS, THINGS, landAt, ISLES, wayBetween } from '../world/seachart.js';
import { berthAt, Gangway } from '../world/gangway.js';
import { SEA, Seas } from '../world/sea.js';
import { Swell } from '../world/swell.js';
import { spawnFoes } from '../actors/foes.js';
import { Drops } from './drops.js';
import { Light } from '../world/lighthouse-live.js'; import { LIGHT } from '../world/lighthouse.js'; import { Fog } from '../world/fogbank.js'; import { Deep } from '../world/fogdeep.js';
import { Ice } from '../world/seaice-live.js'; import { Town } from '../world/seatown-live.js'; import { Rings } from '../world/fiverings-live.js';
import { Island } from '../world/seaisle-live.js';   /* the island that breathes (Session 3854) */
import { Perch } from '../world/seaperch-live.js';   /* the ship on the rock (Session 3838) */
import '../world/searaid.js';   /* and one who fights, on her links (Session 3911) */
import { SeaShips } from '../world/seaships.js';   /* the other ships that are out (Session 3862) */
import { FarSights } from '../world/seafar.js';   /* and what is seen a long way off (Session 3874) */
import { fadeTo, after, showZone } from './play.js';
import { chartKnows, chartWatch, readyChart } from '../ui/seachart-ink.js';   /* the chart in the book (Session 3858) */
import { SeaDead } from '../world/sea-dead.js';   /* the drowned round a tower at sea (Session 3825) */

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* metres: from where the mist begins to where it is whole; how far from the line she must be before that mist can take her again.
   Seconds: at the most how fast it thickens, and how long it is in lifting. `thick`: how much of what is a metre further off it hides */
export const MIST = { deep: 90, clear: 150, up: 2.6, down: 5, thick: 0.0165 };
const EASE = 8, REST = 0.4, LONG = 20;   /* `REST`: seconds between one piece of the next coast longer than `LONG` ms and the next, while she is still far from it */
/* the ways of hiding the change that were tried beside the mist (`Crossing.how`, for a check; the devlog has what each came to) */
const HOW = { mist: { line: 0 }, squall: { line: 0, thick: 0.012, up: 9, down: 9, deep: 200 }, horizon: { line: 900, thick: 0 } };

/* metres outside a coast's line, under 0 within it */
const past = (id, x, z) => { const o = REGIONS[id].origin; return Math.max(Math.abs(x - o[0]), Math.abs(z - o[1])) - GATES[id] - HOW[Crossing.how].line; };

export const Crossing = {
  far: 700,   /* metres from the middle of the numbers that she may be at sea before they are brought to her */
  on: false, how: 'mist', m: 0, just: null, work: null, held: null, ease: 0, log: [], white: 0, looked: 0, banks: null, bed: null,
  /* the sea made for a save that was made on it, in a page where nobody has sailed yet: the ship herself follows at the first step (`Sail.sync`), and puts you where you were (Session 4110) */
  raise(q) { if (!flag('ship') || !flag('sea') || !Array.isArray(q) || q.length !== 5 || !q.every(Number.isFinite)) return; Seas.build(); if (!this.on) { SEA.origin[0] = q[0]; SEA.origin[1] = q[1]; } },
  /* the ship is put to sea by a link (`Sail.begin`): what only a crossing needs is made */
  begin(sail) {
    this.sail = sail; this.on = true; this.world = S.w; this.m = 0; this.just = null; this.ease = 0; this.held = null; this.work = null; this.log = []; this.white = this.looked = 0; this.shut();
    Seas.build(); readyChart(); SeaShips.build(G.scene); Zones.vale.wide = GATES.vale + 2400; Zones.coast.wide = GATES.coast + 2400;
    if (!this.banks) this.banks = Object.keys(GATES).map((id) => { const [ox, oz] = REGIONS[id].origin, L = GATES[id], at = []; for (let q = -L; q < L; q += 44) for (const [x, z] of [[q, -L], [q, L], [-L, q], [L, q]]) for (const e of [-26, 26]) { const X = ox + x * (1 + e / L), Z = oz + z * (1 + e / L); if (landAt(X, Z, ISLES[0], Object.values(REGIONS).filter((r) => r !== SEA)) < -8 && !Object.keys(GATES).some((k) => k !== id && past(k, X, Z) < 40)) at.push([X, Z]); } const b = new SeaMist(at, id); G.scene.add(b.mesh); return b; });
    G.water.rough(G.post, G.camera, G.scene); this.seat();
  },
  end() { if (this.world === S.w) S.w.sea = this.keep(); /* (indoors she is put away, and is where she was when you come out; Session 3858) */ this.on = false; SeaShips.end(); FarSights.end(); Light.pin(false); Fog.pin(false); Ice.pin(false); Town.pin(false); Island.pin(false); Rings.pin(false); Perch.pin(false); Fog.quiet(false); Fog.k = G.fogK = 0; U.uMurk.value.w = 0; Swell.still(); G.water.swell(false); this.shut(); Seas.show(null); for (const b of this.banks || []) b.mesh.visible = false; if (G.region !== 'sea') { G.terrain.far.visible = true; G.terrain.group.visible = !!Zones[G.zone].open; } G.water.u.uSea.value.set(0, 0); G.water.mesh.position.x = G.water.mesh.position.z = 0; Zones.vale.wide = Zones.coast.wide = undefined; U.uAirGlow.value.y = Land.region().haze || 0; if (G.weather) G.weather.force = null; },
  get o() { return REGIONS[G.region].origin; },
  /* from out here the way to a region is the way to its harbour (game/questmarks.js; Session 4096) */
  wayTo(region) { const [x, z] = this.at(); let b = null, d = 1e9; for (const id in HARBOURS) { const q = HARBOURS[id], e = Math.hypot(q.x - x, q.z - z); if (q.region === region && e < d) { d = e; b = q; } } return b && { x: b.x - x + this.sail.x, z: b.z - z + this.sail.z, words: b.say }; },
  at() { const o = (REGIONS[this.sail.zone] || REGIONS[G.region]).origin; return [this.sail.x + o[0], this.sail.z + o[1]]; },   /* (by the country she is in: you may be in another, abed; Session 3858) */
  /* everything that is drawn by where the loaded numbers begin */
  seat() {
    const o = this.o, sea = G.zone === 'sea'; Seas.show(G.zone); for (const b of this.banks) { b.mesh.position.set(-o[0], 0, -o[1]); b.mesh.visible = this.how === 'mist'; } G.water.u.uSea.value.set(o[0], o[1]);
    this.swell(0); this.sheet();
    G.terrain.far.visible = false;   /* its own backdrop knows no sea beyond it: the rough islands stand there instead */ if (sea) G.terrain.group.visible = false;
  },
  /* the middle of the numbers has gone a hand's width, and everything near it with it: what does not go along is put where it stands (world/seaice-live.js) */
  drift() { const o = this.o; for (const b of this.banks) b.mesh.position.set(-o[0], 0, -o[1]); G.water.u.uSea.value.set(o[0], o[1]); Seas.settle(); },
  /* the sheet of the sea goes along with her out there, or it ends 8 km from the middle (and its ripples jump when the numbers are moved) */
  sheet() { const sea = G.zone === 'sea', q = G.water.mesh.position, c = G.camera.position; G.water.swell(sea); q.x = sea ? c.x : 0; q.z = sea ? c.z : 0;  },   /* (its middle is under the eye: the nearer the water, the finer it is) */
  /* the waves, before she is set on them (game/sail.js): out on the open sea and nowhere else */
  swell(dt) { if (G.zone === 'sea') { Swell.update(dt, ...this.at(), SEA.origin, REGIONS); this.float(); } else if (Swell.k || !Swell.fresh) Swell.still(); },
  /* what lies in the water goes up and down with it */
  float() { for (const e of Drops.live) { const d = e.d; if (e.deck || d.zone !== 'sea' || d.y < -3 /* (it lies on a floor under it: the drowned town's) */) continue; if (e.floats === undefined) e.floats = Zones.sea.groundAt(d.x, d.z, d.y + 1) < -5; if (e.floats) { d.y = Swell.at(d.x, d.z); e.g.position.y = d.y; } } },
  /* the ship and all aboard, and every number near her, moved by (x, z): nothing has gone anywhere */
  shift(x, z) { const s = this.sail; if (!x && !z) return; s.ship.deck.shift(x, z); s.x += x; s.z += z; s.wake.shift(x, z); s.ship.root.matrix.copy(s.ship.deck.m); s.ship.root.matrixWorldNeedsUpdate = true; },
  /* she is somewhere else at once (a crossing passed over, a bed woken in, a save taken up): (x, z) in the numbers begun at `to`, or in the land's own. What was left lying does
     not go with her, as it does when only the numbers move: loot at the lighthouse lay about at the next harbour (Session 3860) */
  leap(x, z, to) {
    const s = this.sail, o = SEA.origin, sea = s.zone === 'sea' && to, dx = x - s.x, dz = z - s.z, bx = (sea ? o[0] - to[0] : 0) - dx, bz = (sea ? o[1] - to[1] : 0) - dz; this.shift(dx, dz); if (sea) { o[0] = to[0]; o[1] = to[1]; }
    for (const e of Drops.live) if (e.d.zone === s.zone && !e.deck) for (const q of [e.d, e, e.from]) if (q) { q.x += bx; q.z += bz; }
  },
  /* what is round her is changed for another country, in one frame */
  swap(to) {
    const t0 = performance.now(), from = this.o.slice(), s = this.sail, d = s.ship.deck, p = G.player; this.held = this.seen ? this.seen.slice() : null; this.ease = this.held ? 1 : 0;
    if (to === 'sea') { SEA.origin[0] = from[0]; SEA.origin[1] = from[1]; } const T = REGIONS[to].origin; this.shift(from[0] - T[0], from[1] - T[1]);
    const kept = G.foes.filter((f) => f.deck === d); d.move(to); p.zone = to; if (G.ally) G.ally.zone = to; s.zone = to; const by = G.ally && G.ally.pos.clone();
    G.foes = G.foes.filter((f) => !kept.includes(f)); showZone(to); const t1 = performance.now(); spawnFoes(); G.foes.push(...kept); if (by) { G.ally.pos.copy(by); G.ally.fresh = false; }
    this.seat(); this.just = to === 'sea' ? G.crossedFrom : to; this.work = null; G.hud.lastPlace = '';
    const name = to === 'sea' ? '' : REGIONS[to].name; if (name) after(this.how === 'horizon' ? 0.5 : 2.6, () => G.emit('banner', name, ''));
    this.log.push({ to, t: G.t, ms: performance.now() - t0, load: G.regionMs, show: t1 - t0, foes: performance.now() - t1, long: this.long }); this.long = [];
  },
  update(dt) {
    if (!this.on) return; const s = this.sail, here = G.zone, how = HOW[this.how], cfg = { ...MIST, ...how }, aboard = G.player.deck === s.ship.deck; let want = 0;
    if (s.zone !== here && (here === 'sea' || GATES[here])) this.put(...this.at(), s.yaw);   /* you woke somewhere else, and she is where she was */
    /* the way between two countries is yours as much as hers: one who swims, skates or glides in finds the coast there, as she does (Session 3858) */
    const o = this.o, me = G.player.pos, [x, z] = aboard ? this.at() : [me.x + o[0], me.z + o[1]], afloat = aboard || (!!Zones[here] && (G.player.wet > 0.2 || !!G.player.icy || Zones[here].groundAt(me.x, me.z, me.y) < -1.5));
    if (here === 'sea') {
      /* (by where you are and not where she is: with her tied up at the town and you skating to the lighthouse, each place took the numbers from the other every frame,
         and the lighthouse had no quay, no door and no floor; Session 3860) */
      this.pin(me.x + SEA.origin[0], me.z + SEA.origin[1]); this.sheet();
      if (Math.abs(me.x) > this.far || Math.abs(me.z) > this.far) { const dx = Math.round(me.x / 64) * 64, dz = Math.round(me.z / 64) * 64; this.shift(-dx, -dz); SEA.origin[0] += dx; SEA.origin[1] += dz; this.seat(); }
      let next = null, near = 1e9; for (const id in GATES) { const d = past(id, x, z); if (this.just === id && (d > MIST.clear || d < -45)) this.just = null; if (d < near) { near = d; next = id; } }
      if (this.just !== next) { want = how.thick === 0 ? 1 : smooth(cfg.deep, 8, near); if (near < 6 && this.ahead(next, 0, dt) && (this.m > 0.985 || !cfg.thick)) { this.swap(next); return; } }
      if (near < 2600) this.ahead(next, want > 0 ? 0 : near, dt);
    } else if (GATES[here]) {
      const d = past(here, x, z); if (this.just === here && (d < -MIST.clear || d > 45)) this.just = null;
      if (this.just !== here && afloat) { want = how.thick === 0 ? 1 : smooth(-cfg.deep, -8, d); if (d > -6 && (this.m > 0.985 || !cfg.thick)) { G.crossedFrom = here; this.swap('sea'); return; } }
      this.ahead('sea', 1e9, dt);
    }
    if (!cfg.thick) want = 0; this.m = clamp(this.m + clamp(want - this.m, -dt / cfg.down, dt / cfg.up), 0, 1);
    if (this.m > 0.35) this.looked += dt; if (this.m > 0.9) this.white += dt;   /* how long it was all the player could see: for the check */
    if (this.how === 'squall') G.weather.force = this.m > 0.001 ? { rain: smooth(0.1, 0.8, this.m), cloud: smooth(0, 0.5, this.m), mist: 0, wet: this.m } : null;
    Light.update(dt); Ice.update(dt); Town.update(dt); Island.update(dt); Rings.update(dt); Perch.update(dt); SeaShips.update(dt); FarSights.update(dt); Seas.update(G.t); Fog.update(dt); Deep.update(dt); chartWatch(aboard); if (aboard) this.reached(x, z); this.helm(); SeaDead.update(dt);
  },
  /* near the lighthouse the numbers begin at its tower's middle, so that what is kept by its place there stands still (world/lighthouse-live.js; Session 3814); and near the ships in the fog at theirs (world/fogbank.js; Session 3817) */
  pin(x, z) {
    const o = SEA.origin, at = (q) => o[0] === q.x && o[1] === q.z;
    for (const q of [THINGS.light, THINGS.fog, THINGS.town /* and the drowned town's (Session 3818) */, THINGS.back, THINGS.rings /* and the five rings' (Session 3837) */, THINGS.perch]) if (!at(q) && Math.hypot(x - q.x, z - q.z) < (q === THINGS.town ? 520 : 600)) { const dx = q.x - o[0], dz = q.z - o[1]; this.shift(-dx, -dz); o[0] = q.x; o[1] = q.z; this.seat(); }
    Light.pin(at(THINGS.light)); Fog.pin(at(THINGS.fog)); Town.pin(at(THINGS.town)); Island.pin(at(THINGS.back)); Rings.pin(at(THINGS.rings)); Perch.pin(at(THINGS.perch)); Ice.hold(this, x, z);
  },
  /* one who last lay down in the lighthouse wakes there (game/play.js, `respawn`), wherever the ship had got to: she lies off its quay */
  home() {
    if (!this.on) return; if (G.hull && G.hull.sink.down) { this.pin(...this.at()); this.m = 0; this.seat(); return; } /* (she lies where she was lost; Session 3973) */ if (S.w.restAt === 'ship') { const s = this.sail; s.v = s.set = s.spin = s.rud = 0; this.m = 0; this.seat(); return; } /* a bed aboard is wherever she is (world/ship-below-live.js; Session 3861) */
    const s = this.sail, ice = S.w.restAt === 'sea-ice', orla = S.w.restAt === 'sea-orla' /* (in Orla's bunk: she lies at the rock's ledge; Session 3944) */, q = ice ? THINGS.ice : orla ? THINGS.town : THINGS.light; if (G.zone !== 'sea') { this.swap('sea'); this.ease = 0; this.held = null; } const o = SEA.origin; if (ice || Math.hypot(s.x + o[0] - q.x, s.z + o[1] - q.z) > (orla ? 290 : 160)) { const a = LIGHT.moor[0] * Math.PI / 180, [mx, mz] = orla ? Town.berth : ice ? [64, 45.5] /* (off the ice’s shelf; Session 3840) */ : [Math.cos(a) * LIGHT.moor[1], Math.sin(a) * LIGHT.moor[1]]; this.leap(mx, mz, [q.x, q.z]); s.v = s.set = s.spin = s.rud = 0; s.wake.clear(); this.turn(orla ? Math.atan2(0.8, -0.6) : ice ? Math.atan2(0.8, 0.6) + Math.PI / 2 : Math.PI * 0.75); }
    this.pin(...this.at()); this.m = 0; this.seat();
  },
  /* for a save (game/save.js): where the sea's numbers begin and where she lies, or a place out here is a few metres from nowhere. Loaded after sailing on, it woke its
     owner in the open water beside wherever she had got to, up to three kilometres off (Session 3860) */
  /* one who stands in her, or sleeps, is kept by where that is in her: she lies otherwise in the swell when the save is taken up, and a place kept in the world's numbers was
     then a hand under the hold's floor or through her side, and one woke in the sea (Session 3861) */
  aboard() { const s = this.sail, p = G.player; if (!this.on || G.zone !== s.zone) return null; if (G.seaships && G.seaships.guest(p.deck)) return [0, 2.12, 3.6, 0]; /* aboard a trader, or on her plank: she will not be there when it is loaded, and you wake on your own deck (Session 3910) */ if (p.deck !== s.ship.deck) return null; const d = s.ship.deck, l = d.local(G.rest && G.rest.stand ? G.rest.stand : p.pos, _b), r = (v) => Math.round(v * 1000) / 1000; return [r(l.x), r(l.y), r(l.z), r(p.yaw - d.yaw)]; },
  keep() { if (!this.on) return flag('ship') && flag('sea') && S.w.sea || null; const o = this.o, [x, z] = this.at(), r = (v) => Math.round(v * 100) / 100; return [o[0], o[1], r(x), r(z), r(this.sail.yaw)]; },
  back(q, load) {
    if (!this.on || !Array.isArray(q) || q.length !== 5 || !q.every(Number.isFinite)) return; if (!load) { this.put(q[2], q[3], q[4]); return; }
    if (S.w.zone === 'sea' && G.zone !== 'sea') this.swap('sea'); this.ease = 0; this.held = null; this.m = 0;
    if (S.w.onIsle) { delete S.w.onIsle; const b = THINGS.back; if (b.x < 1e6) { const c = Math.cos(b.yaw || 0), n = Math.sin(b.yaw || 0), at = (x, z) => [x * c + z * n, z * c - x * n], m = at(56.4, -148), y = at(42, 60); q = [b.x, b.z, b.x + m[0], b.z + m[1], b.yaw || 0]; [S.w.x, S.w.z] = y; S.w.y = 3.6; } }   /* (saved on the low green island before the sea was made wide: it lies elsewhere today, and another way about. You stand on its shore, and she is at its beach; game/save.js, Session 4097) */
    const s = this.sail; this.leap(q[2] - q[0], q[3] - q[1], G.zone === 'sea' ? q : null); s.v = s.set = s.spin = s.rud = 0; s.wake.clear(); this.turn(q[4]); const h = S.w.aboard, d = s.ship.deck, own = Array.isArray(h) && h.length === 4 && h.every(Number.isFinite); if (own) { d.world(h[0], h[1] + 0.02, h[2], _b); S.w.x = _b.x; S.w.y = _b.y; S.w.z = _b.z; S.w.yaw = d.yaw + h[3]; }
    if (Number.isFinite(S.w.x) && Number.isFinite(S.w.z)) { G.player.pos.x = S.w.x; G.player.pos.z = S.w.z; if (Number.isFinite(S.w.y)) G.player.pos.y = S.w.y; G.cam.yaw = S.w.yaw || 0; if (own) { const p = G.player; p.yaw = S.w.yaw; p.deck = d; p.deckK = 1; p.vel.set(0, 0, 0); } } if (G.zone === 'sea') this.pin(G.player.pos.x + q[0], G.player.pos.z + q[1]); this.seat();
  },
  /* she lies at (X, Z) of the world, her sails in, and nobody aboard goes with her */
  put(X, Z, yaw) {
    const s = this.sail, d = s.ship.deck, o = this.o; if (s.zone !== G.zone) { d.move(G.zone); s.zone = G.zone; } Object.assign(s, { x: X - o[0], z: Z - o[1], yaw, v: 0, set: 0, spin: 0, rud: 0, off: 0 }); s.wake.clear(); d.lay(); s.sway(0); s.place(true); s.draw(0); this.seat();
  },
  /* a night's rest on a coast with a harbour, and she has been brought round to its quay, wherever she was left ("she waits at the last quay": docs/regions/the-sea.md, 3). So nobody who came in
     without her has to swim back for her, and nobody who sees her from where they stand finds her moved (Session 3858) */
  fetch() {
    if (G.hull && G.hull.sink.down) return; if (!flag('ship') || !flag('sea') || S.w.restAt === 'ship' /* (a bed aboard her: she is with you) */ || this.on && G.player.deck === this.sail.ship.deck) return; const id = Object.keys(HARBOURS).find((k) => HARBOURS[k].region === G.region), q = HARBOURS[id], w = this.on ? this.at() : S.w.sea ? S.w.sea.slice(2, 4) : null;
    if (!q || !w || Math.hypot(w[0] - q.at[0], w[1] - q.at[1]) < 700) return; const at = berthAt(id) || q.at; S.w.sea = [0, 0, ...at]; if (this.on && GATES[G.zone]) this.put(...at); else if (this.on) { this.world = null; } G.emit('note', 'Your ship has been brought round to ' + q.say + '.');
  },
  /* the coast she is making for (and the region one walks towards: game/play.js, Session 3880), made ready: true once it is. Far off, a short piece a frame and a rest after a long one; at the mist, all there is */
  ahead(id, near, dt, ms = 3 /* milliseconds of a frame it may have: more for one who sits still at a rest, and then with no rest after a long piece (game/rest.js; Session 3888) */) {
    const w = this.work && this.work.id === id ? this.work : (this.work = { id, gen: raiseAhead(id), done: false, rest: 0, long: [] }); if (w.done) return true; w.rest -= dt; if (w.rest > 0 && near > 0 && ms === 3) return false;
    const t0 = performance.now(), most = near > 0 ? ms : 60; let t = t0;
    do {
      let q; if (w.warm) { const r = w.warm.next(); q = r.value; if (r.done) w.warm = null; else if (q === 'wait') break; }   /* (the card is making its shaders: another frame) */
      else { const r = w.gen.next(); if (r.done) { w.done = true; break; } q = r.value; if (q && q.isObject3D) { w.warm = G.post.warm(q, G.camera, G.scene); w.name = q.name; } }
      const n = performance.now(); if (n - t > LONG) { w.long.push([typeof q === 'string' ? q : '', w.name || '', Math.round(n - t)]); w.rest = REST; } t = n; if (q === 'first' && near > 0) break;   /* (a card may finish a shader only as it is first drawn with: one a frame) */
    } while (t - t0 < most); this.long = w.long;
    return w.done;
  },

  /* ---------------- the light ----------------
     called when the sky and the weather have set the frame's (main.js). What they set is what a country's own light is; after a change the
     difference from what it was is let go of little by little, and the mist is laid over that */
  light(dt) {
    if (!this.on || !Zones[G.zone].open || G.sky.interior) return; const k = G.sky, u = k.mat.uniforms, f = G.post.final.uniforms;
    U.uAirGlow.value.y = Land.region().haze || 0;
    if (!k.fair) u.uAway.value.copy(u.uHorizon.value);   /* only a country with a light of its own sets this one each frame: left as it was, what is let go of below was added to it sixty times a second, and off the Coast by night the whole sky went a hard blue for some seconds (Session 3874) */
    const C = this.C || (this.C = [u.uZenith, u.uHorizon, u.uGlow, u.uCloudLit, u.uCloudDark, u.uAway, U.uFogColor, U.uFogSun, U.uSkyColor, U.uSunColor, { value: k.sun.color }, { value: k.hemi.color }, { value: k.hemi.groundColor }]), N = this.N || (this.N = [[u.uCover, 'value'], [u.uBank, 'value'], [k.sun, 'intensity'], [k.hemi, 'intensity'], [U.uFogDensity, 'value'], [U.uFogFlat, 'value'], [f.uSat, 'value'], [U.uAirGlow.value, 'y']]);
    const now = []; for (const c of C) now.push(c.value.r, c.value.g, c.value.b); for (const [o, n] of N) now.push(o[n]);
    if (this.ease > 0) {
      if (this.held) { this.off = this.held.map((v, i) => v - now[i]); this.held = null; } this.ease = Math.max(0, this.ease - dt / EASE); const e = smooth(0, 1, this.ease); for (let i = 0; i < now.length; i++) now[i] += this.off[i] * e;
      C.forEach((c, i) => c.value.setRGB(now[i * 3], now[i * 3 + 1], now[i * 3 + 2])); N.forEach(([o, n], i) => { o[n] = now[C.length * 3 + i]; });
    }
    this.seen = now; const here = G.zone === 'sea', m = this.m, how = HOW[this.how], g = U.uFogColor.value, l = g.r * 0.3 + g.g * 0.55 + g.b * 0.15; const ng = U.uNight.value, gy = lerp(0.55, 0.16, ng); _a.set(lerp(g.r, l * 1.02, gy), lerp(g.g, l * 1.04, gy), lerp(g.b, l * 1.06, gy)).multiplyScalar(lerp(1.12, 1.03, ng)); /* (by night it is as blue as the night: greyed as by day it stood on the sea brown; Session 3874) */
    for (const b of this.banks) b.u.uMist.value.setRGB(_a.x, _a.y, _a.z); if (here) Fog.light(k, u); if (m <= 0) return;
    const s = smooth(0, 0.85, m), to = (c, q) => c.setRGB(lerp(c.r, _a.x, q), lerp(c.g, _a.y, q), lerp(c.b, _a.z, q));
    to(g, m); to(U.uFogSun.value, m); for (const c of [u.uZenith, u.uHorizon, u.uAway, u.uCloudLit, u.uCloudDark]) to(c.value, s); u.uGlow.value.multiplyScalar(1 - s); u.uSunDisc.value *= 1 - s;
    k.sun.intensity *= 1 - 0.75 * s; U.uSunColor.value.multiplyScalar(1 - 0.75 * s); U.uAirGlow.value.y *= 1 - s;
    U.uFogFlat.value = Math.max(U.uFogFlat.value, (how.thick || MIST.thick) * m * m / U.uFogDensity.value);
  },

  /* ---------------- at the wheel ---------------- */
  /* a harbour come in to is one that can be made for without sailing the way again */
  reached(x, z) { for (const id in HARBOURS) if (!flag('sailed:' + id) && Math.hypot(HARBOURS[id].x - x, HARBOURS[id].z - z) < 330) setFlag('sailed:' + id); },
  /* what lies ahead, and how long to it as she goes */
  words() {
    /* a region's harbour is where she lies in it, or it is "ahead" as she leaves it; the name being said is held until another is plainly the better, or it changes with every swell; and with a place before her bow nothing beyond it is named (Session 3860) */
    const s = this.sail, [x, z] = this.at(); let best = null, b = 0.62, near = 0; for (const [id, q] of [...Object.entries(HARBOURS), ...Object.entries(THINGS)]) { const [qx, qz] = q.region ? q.at : [q.x, q.z], dx = qx - x, dz = qz - z, d = Math.hypot(dx, dz), c = (dx * s.fx + dz * s.fz) / (d || 1), was = this.said === id; if (THINGS[id] && (d < 260 && c > 0.8 || id === 'fog' && d < 320)) near = 1; /* (in the fog there is nothing ahead to name) */ if (d < 260 || d > (THINGS[id] ? 1800 : 9500 /* (eleven minutes: seven kilometres before the islands were moved apart; Session 4097) */) || THINGS[id] && chartKnows(id) < 2) continue; /* (no place is named before one has stood on it: the chart's own rule; Session 3858) */ const v = c - d / 26000 + (was ? 0.12 : 0); if (c > (was ? 0.72 : 0.8) && v > b) { b = v; best = [q, d, id]; } }
    if (near) best = null; this.said = best ? best[2] : null;
    if (!best) return ''; const min = best[1] / s.pace() / 60; /* (by the wind as she lies in it: at an ordinary pace it said eleven minutes for sixteen; Session 4097) */ return best[0].say[0].toUpperCase() + best[0].say.slice(1) + (min < 0.75 ? ' close ahead' : ' ahead, ' + (min < 1.5 ? 'a minute' : Math.round(min) + ' minutes'));
  },
  helm() {
    const b = this.sail.bar; if (!b) return; if (!b.children[3]) for (let i = 0; i < 2; i++) { const e = document.createElement('span'); e.style.opacity = '.75'; b.appendChild(e); }
    const a = this.sail.helm ? this.words() : '', t = this.sail.helm && this.made().length && !this.leaf ? 'T to skip the crossing' : ''; if (b.children[2].textContent !== a) b.children[2].textContent = a; if (b.children[3].textContent !== t) b.children[3].textContent = t;
    if (this.sail.helm && !this.leaf && G.control && !G.paused && Input.buffered('rest')) this.ask();
  },
  /* the harbours she has made before, but for the one she lies in */
  made() { if (G.hull && G.hull.sink.down) return []; if (G.fogHeld || G.tradeHeld || (G.raid && G.raid.on)) return []; /* (not with a stranger's lines on her: world/fogtie.js; Session 3851) */ const [x, z] = this.at(); return Object.keys(HARBOURS).filter((id) => flag('sailed:' + id) && Math.hypot(HARBOURS[id].x - x, HARBOURS[id].z - z) > 420); },
  /* the last harbour's name is worked out as the nearest: the way is as long as it would have been from there */
  hours(id) { const [x, z] = this.at(), q = HARBOURS[id]; let near = null, d = 1e9; for (const k in HARBOURS) { const e = Math.hypot(HARBOURS[k].x - x, HARBOURS[k].z - z); if (e < d) { d = e; near = k; } } const L = d < 700 ? wayBetween(near, id) : Math.hypot(q.x - x, q.z - z) * 1.15; return (L / 14) * 24 / G.sky.dayLength; },
  /* (draft words, all of them) */
  ask(stay = 'Stay at the wheel', more = null) {
    if (this.leaf || !G.control) return; const r = document.createElement('div'), list = this.made(); r.className = 'sea-skip'; r.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:55;min-width:20em;padding:1.1em 1.5em;border-radius:3px;background:#e6d5ab;color:#2e1c0c;border:1px solid #5a4128;font:17px/1.4 var(--body);pointer-events:auto;text-shadow:none;box-shadow:0 8px 40px rgba(0,0,0,.5)';
    r.innerHTML = '<div style="font:24px/1.1 var(--display);color:#7a1f10;margin-bottom:.4em">Skip the crossing</div><div style="margin-bottom:.6em">You have made these harbours before. The hours pass, and you wake there.</div>';
    const rows = [...list.map((id) => { const h = Math.max(1, Math.round(this.hours(id))); return [HARBOURS[id].say + ', ' + (h === 1 ? 'an hour' : h + ' hours'), () => this.skip(id)]; }), ...(more ? [more] : []), [stay, () => this.shut()]];
    rows.forEach(([t, go], i) => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = 'all:unset;display:block;cursor:pointer;padding:.35em .7em;margin:.15em 0;border:1px solid rgba(90,65,40,.4);border-radius:3px;font:18px/1.3 var(--body)'; b.textContent = (i + 1) + '.  ' + t; b.onclick = go; r.appendChild(b); });
    const key = (e) => { if (G.paused) return; const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code), i = n ? +n[1] - 1 : e.code === 'Escape' || e.code === 'KeyT' ? rows.length - 1 : -1; if (rows[i]) { e.preventDefault(); e.stopPropagation(); rows[i][1](); } };
    addEventListener('keydown', key, true); this.leaf = { r, key }; this.sail.panel = true; G.hud.root.appendChild(r); G.control = false; G.mouseFree = true; Input.release(); say('ui_open');
  },
  shut() { const l = this.leaf; if (!l) return; removeEventListener('keydown', l.key, true); l.r.remove(); this.leaf = null; G.control = true; G.mouseFree = false; for (const a of ['attack', 'interact', 'rest']) Input.clear(a); Input.capture(); },
  /* the crossing passed over: dark, the hours gone, and she lies off that harbour with her sails in and you at her wheel */
  skip(id) {
    const h = this.hours(id), q = HARBOURS[id], to = q.region || 'sea', s = this.sail, quay = berthAt(id), at = quay || q.at; this.shut(); G.control = false;
    fadeTo(1, 0.9, () => Loading.during(to, () => {   /* (a coast not yet made is a wait: ui/loading.js; Session 3961) */
      this.ease = 0; this.seen = null; this.m = 0; if (to !== G.zone) { if (to !== 'sea') for (const _ of raiseAhead(to)); this.swap(to); this.ease = 0; this.held = null; } if (to === 'sea') this.leap(0, 0, at); else { const o = this.o; this.leap(at[0] - o[0], at[1] - o[1]); }
      s.v = 0; s.set = 0; s.spin = 0; s.rud = 0; s.off = 0; /* (or what last shoved her off goes on shoving her here) */ s.wake.clear(); this.turn(at[2]); this.just = q.region || null; this.seat();
      if (quay) Gangway.wake(id, s);   /* ashore, on the quay, with her tied up behind you (Session 3863) */
      G.sky.hour = (G.sky.hour + h) % 24; /* (the day turns by itself: game/play.js) */ G.hud.lastPlace = '';
      after(0.8, () => G.emit('banner', q.say, h < 1.5 ? 'An hour later' : Math.round(h) + ' hours later')); fadeTo(0, 1.4, () => { G.control = true; });
    }));
  },
  /* she is laid on a heading with everybody aboard turned with her */
  turn(yaw) { const s = this.sail, d = s.ship.deck; s.yaw = yaw; s.place(false); d.step(0); G.cam.yaw = yaw; G.cam.init = false; },
};
G.crossing = Crossing; G.Seas = Seas;
