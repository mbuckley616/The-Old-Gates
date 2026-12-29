/* global THREE */
/* The Mark, piece 17: the ships that go about (Session 4049). Two long ships of the harbour's go out by the strait in the morning and are home before dark; the great one is at the strait's mouth as the dusk horn is
   blown (world/mark-sounds.js), lies under the arches for the night and goes out at first light; and three fishing boats keep off the port and the black sands. Where each is, is the day's hour's
   (world/mark-ships-way.js): nothing is saved, and hours passed over find them where the hour has them.
     mark-ships-way.js    their ways and hours, in numbers        mark-ships-draw.js   what they look like, and what is solid of them
   GIVING WAY. A ship runs down nobody: she looks along her own way, and where yours lies across it, or somebody swims, she holds water till it is clear, and makes the time up after. So what is remembered
   of her, and only while the region is, is how many seconds she is behind her hour.
   A GUEST. Her deck carries whoever stands on it (world/deck.js). She takes nobody out to sea: at the strait's mouth, with you aboard, she backs all the way home, and goes when you are off her.
   They are not boarded, traded with or fought here: that is the open sea's (world/seaships.js). Nobody aboard says anything */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { clamp, damp, rng } from '../core/util.js';
import { U } from '../render/shared.js';
import { Wake } from '../render/wake.js';
import { FarFolk, LOOKS as WEAR, inks, lookOf, newLook } from './ironhaven-folk-body.js';
import { kitMaterial } from './mark-kit-mat.js';
import { GLOWS } from './cavedark.js';
import { Deck } from './deck.js';
import { SHIP } from './ship.js';
import { WATER, at, looseMesh } from './mark-harbour-plan.js';
import { DAY, FISHERS, ROUNDS, pose, row, second } from './mark-ships-way.js';
import { markman } from './markmen.js';
import { FLOOR, TUCK, YARD, boat, gang, gun, long, oar, solid, wide } from './mark-ships-draw.js';

const V3 = THREE.Vector3, PI = Math.PI, _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(1, 1, 1), _w = new V3();
/* metres from the eye: where the people aboard are drawn, a shadow is thrown, a boat is drawn; and from you: where a deck is laid, and a stroke heard */
const NEAR = { folk: 260, shade: 170, boat: 1500, deck: 130, heard: 75 };
/* how far ahead she looks, in seconds; the most she makes up; and the seconds of an oar's stroke */
const LOOK = 12, CATCH = 0.35, STROKE = 2.9;
const M_ = (o) => ({ skirt: 'tunic', hairStyle: 'short', boots: 0x2a2018, beard: true, born: markman, ...o });   /* (Markmen, as whoever is ashore: world/markmen.js; Session 4063) */
Object.assign(WEAR, { markrower1: M_({ tunic: 0x4a3a30, bulk: 1.12 }), markrower2: M_({ tunic: 0x3a4248, wear: { cap: 0x54392a }, bulk: 1.06 }), markrower3: M_({ tunic: 0x5e4632, wear: { hood: 0x3a322c }, full: true, bulk: 1.15 }), markfisher: M_({ tunic: 0x6a5a44, wear: { hood: 0x4a4038 } }) });

/* a calm day is one in three, by its number: her sail stays down and they row */
const still = () => rng('mark:calm:' + (S.w.day || 1))() < 0.33;
const ink = (id, look) => { const l = lookOf(id, look); return inks(l, newLook(id, l)); };
const mod = (v) => ((v % DAY) + DAY) % DAY, near = (v) => { v = mod(v); return v > DAY / 2 ? v - DAY : v; };

class Goer {
  constructor(R) { this.R = R; this.id = R.id; this.L = R.L; this.W = R.W; this.t = 0; this.rate = 1; this.o = {}; this.a = {}; this.fresh = true; this.up = this.oars = 0; this.held = 0; this.calm = false; this.back = false; this.k = R.kind === 'fisher' ? TUCK : 1; }
  at(t, o) { return this.R.kind === 'fisher' ? row(this.R, t, o) : pose(this.R, t, o); }
  /* nearest she comes to a place, by three rounds along her */
  gap(o, x, z) { const c = Math.sin(o.h), s = Math.cos(o.h); let b = 1e9; for (const e of [-0.72, 0, 0.72]) b = Math.min(b, Math.hypot(o.x + c * e * this.L - x, o.z + s * e * this.L - z)); return b - this.W; }
  /* is somebody across her way? asked of where she will be; one she is already drawing away from is no matter */
  blocked(them, dir, room = 2.5, more = 0.35) {
    if (!them.length || this.o.where === 'away') return false; const a = this.a, now = them.map((e) => this.gap(this.o, e.x, e.z) - e.r);
    for (let s = 1; s <= LOOK; s += 1) { const t = this.t + s * dir; if (t < 0 || t > this.R.Ti) break; this.at(t, a); if (a.where === 'away') break; for (let i = 0; i < them.length; i++) { const d = this.gap(a, them[i].x, them[i].z) - them[i].r; if (d < room + s * more && d < now[i] - 0.25) return true; } } return false;
  }
  /* two minutes and more behind her hour, with nobody near where she is or where she should be: she is put back on it, unseen */
  lost(want, guest) { if (guest || Math.abs(near(want - this.t)) < 120 || (this.t >= this.R.Ti && want >= this.R.Ti)) return false; const p = G.player.pos, a = this.a, seen = (o) => { const [x, z] = at(o.x, o.z); return o.y > -19 && Math.hypot(x - p.x, z - p.z) < 420; }; return !seen(this.o) && !seen(this.at(want, a)); }
  /* the other long ships that are about: they meet only when one is late, and then both hold off, and the one with the lower number is the first with leave to go, close by the other if she must */
  others() { const out = this.O || (this.O = []); out.length = 0; for (const q of this.all || []) if (q !== this && q.o.where && q.o.where !== 'home' && q.o.where !== 'away' && Math.hypot(q.o.x - this.o.x, q.o.z - this.o.z) < 130) for (const e of [-0.7, 0, 0.7]) out.push({ x: q.o.x + Math.sin(q.o.h) * e * q.L, z: q.o.z + Math.cos(q.o.h) * e * q.L, r: q.W }); return out; }
  step(dt, hour, them, guest, wait) {
    const R = this.R, want = second(R, hour), jump = this.want === undefined || Math.abs(near(want - this.want - dt * DAY / (G.sky ? G.sky.dayLength : DAY))) > 25 || this.lost(want, guest); this.want = want;
    if (jump) { this.t = want; this.fresh = true; this.back = false; this.rate = 1; } else {
      const home = this.t <= 0 || this.t >= R.Ti, away = R.To && this.t >= R.To && this.t <= R.Tb; let go = 1;
      if (home) { if (want >= R.Ti) this.t = want; else if (this.t >= R.Ti && want < R.Ti / 2 || !(this.t > 0)) this.t = 0; } else if (away && want >= R.To) this.t = clamp(want, R.To, R.Tb);
      if (this.t < R.Ti && (this.t > 0 || want < R.Ti)) {
        const late = near(want - this.t); go = 1 + clamp(late / 40, -1, 1) * CATCH;   /* ahead of her hour she goes slower, behind it faster */
        if (guest && this.o.where === 'out' && this.o.x > 250) this.back = true; if (!guest) this.back = false;
        const dir = this.back ? -1 : 1; if (home && (wait || (guest && this.stay))) go = 0; else if (this.blocked(them, dir)) go = 0; else if (this.leave > 0 ? this.blocked(this.others(), dir, 0.8, 0) : this.blocked(this.others(), dir)) go = 0; else go *= dir;
        /* over a minute late to cast off, and she stays in for the day */ if (home && this.t <= 0 && late > 60 && !guest) go = 0;
        this.held = go ? 0 : this.held + dt; this.leave = this.held > 30 + 40 * this.n ? 60 : Math.max(0, (this.leave || 0) - dt); this.rate = go === 0 && Math.abs(this.rate) < 0.04 ? 0 : damp(this.rate, go, go === 0 ? 1.6 : 0.7, dt); this.t += dt * this.rate; if (this.back && this.t <= 0) { this.t = 0; this.stay = true; } if (!guest) this.stay = false; this.t = Math.max(0, Math.min(this.t, R.Ti));
      }
    }
    this.at(this.t, this.o); this.v = this.o.v * this.rate; return this.o;
  }
}

export const About = {
  list: null, boats: null, off: false, folk: 0,
  *make(g) {
    const root = this.root = new THREE.Group(); root.name = 'mark:ships'; g.add(root); this.list = []; const mat = kitMaterial();
    for (const R of ROUNDS) {
      const q = new Goer(R), D = long(R.kind, R.L, R.W); q.root = new THREE.Group(); q.root.name = R.id; q.root.matrixAutoUpdate = false; root.add(q.root);
      for (const k of ['hull', 'sail', 'roll']) { q[k] = looseMesh(q.root, D[k], k); q[k].name = `${R.id}:${k}`; yield; }
      q.deck = new Deck(R.id, 'mark', { out: null, reach: R.L + 6, low: FLOOR }); q.deck.out = solid(q.deck.body, R.L, R.W);
      const l = gang(R.q), p = q.plank = looseMesh(g, l.b, 'plank'), [X, Z] = at(0, 0); p.name = `${R.id}:plank`; p.position.set(X, 0, Z); p.rotation.y = WATER; q.shore = new Deck(R.id + ':plank', 'mark', { out: (x, z) => Math.max(Math.abs(x) - (l.x1 - l.x0) / 2, Math.abs(z) - 0.5), reach: 6, low: -3 });
      const mx = (l.x0 + l.x1) / 2; q.shore.body.floor(0, 0, (l.x1 - l.x0) / 2, 0.5, 0, (x) => l.Y(x + mx)); { const [x, z] = at(mx, l.z); q.shore.set(x, 0, z, WATER, 0, 0, true); }
      q.wake = new Wake((t) => wide(R.W)(t), R.L * 2); q.wake.group.visible = false; g.add(q.wake.group);
      /* her people: one at every oar, one who steers, one before; and where each oar is */
      const G_ = R.L / 13; q.seats = []; for (let i = -4; i <= 4; i++) if (i) for (const s of [-1, 1]) q.seats.push({ s, z: i * 1.75 * G_, x: s * (wide(R.W)(i * 1.75 / 13) + 0.02), y: gun(i * 1.75 / 13) + 0.1 });
      q.men = q.seats.map((e, i) => ({ x: e.s * (Math.abs(e.x) - 0.85), y: FLOOR, z: e.z, yaw: 0, sit: true, ink: ink(R.id + ':' + i, 'markrower' + (1 + i % 3)) })); q.men.push({ x: 0.35, y: FLOOR, z: -R.L * 0.68, yaw: PI, ink: ink(R.id + ':steers', 'markrower3') }, { x: 0, y: FLOOR, z: R.L * 0.66, yaw: PI, ink: ink(R.id + ':looks', 'markrower2') });
      if (R.kind === 'great') { q.lamp = { zone: 'mark', x: 0, y: 0, z: 0, r: 0.7, glow: true, reach: 24, color: [1, 0.62, 0.3], dim: 1 }; GLOWS.push(q.lamp); }
      q.n = this.list.length; q.all = this.list; this.list.push(q); yield;
    }
    this.oars = new THREE.InstancedMesh(oar().geometry(), mat, this.list.reduce((n, q) => n + q.seats.length, 0)); this.oars.name = 'mark:ships:oars'; this.oars.frustumCulled = false; this.oars.castShadow = false; this.oars.receiveShadow = true; g.add(this.oars); yield;
    /* the fishing boats: one hull and one sail, drawn three times */
    const B = boat(), n = FISHERS.length; this.boats = FISHERS.map((R) => { const q = new Goer(R); q.deck = new Deck(R.id, 'mark', { out: null, reach: 8, low: FLOOR * TUCK }); q.deck.out = solid(q.deck.body, 13, 2.7, TUCK); q.men = [{ x: 0.1, y: FLOOR * TUCK, z: -3.1, yaw: PI, sit: true, ink: ink(R.id + ':a', 'markfisher') }, { x: 0.25, y: FLOOR * TUCK, z: 1.3, yaw: PI / 2, ink: ink(R.id + ':b', 'markrower1') }]; return q; });
    for (const k of ['hull', 'sail']) { const m = this['boat' + k] = new THREE.InstancedMesh(B[k].geometry(), mat, n); m.name = 'mark:ships:boat:' + k; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; g.add(m); yield; }
    this.far = new FarFolk([...this.list, ...this.boats].reduce((a, q) => a + q.men.length, 0)); this.far.mesh.name = 'mark:ships:folk'; g.add(this.far.mesh); this.calm = still(); this.day = S.w.day;
    this.update(0, G.sky ? G.sky.hour : 12);
  },
  /* who may not be run down, in the harbour's frame: your ship by her length, and you in the water */
  them() {
    const out = this.T || (this.T = []), s = G.sail, p = G.player, [ox, oz] = at(0, 0), C = Math.cos(WATER), N = Math.sin(WATER), put = (x, z, r) => { const dx = x - ox, dz = z - oz; out.push({ x: dx * C - dz * N, z: dx * N + dz * C, r }); }; out.length = 0;
    if (s && s.on && s.ship && s.zone === 'mark') for (const e of [-0.75, -0.25, 0.25, 0.75]) put(s.x + Math.sin(s.yaw) * e * SHIP.len / 2, s.z + Math.cos(s.yaw) * e * SHIP.len / 2, 4.2);
    if (p && !p.dead && !p.deck && G.zone === 'mark' && p.pos.y < 0.4) put(p.pos.x, p.pos.z, 1.2); return out;
  },
  update(dt, hour) {
    if (!this.far) return; const p = G.player, eye = G.camera ? G.camera.position : p.pos, them = this.them(), t = U.uTime.value; if (this.day !== S.w.day) { this.day = S.w.day; this.calm = still(); }
    this.far.begin(); let n = 0, wake = null, best = 500;
    for (const q of this.list) {
      const guest = p.deck === q.deck, o = q.step(dt, hour, them, guest, p.deck === q.shore), home = o.where === 'home', gone = o.y < -19 || this.off, [X, Z] = at(o.x, o.z), d = Math.hypot(X - eye.x, Z - eye.z), you = Math.hypot(X - p.pos.x, Z - p.pos.z);
      q.root.visible = !gone; q.plank.visible = home && !this.off; if (gone) { q.deck.lift(); q.shore.lift(); q.fresh = true; q.up = 0; q.wake.clear(); q.wake.group.visible = false; for (let i = 0; i < q.seats.length; i++) this.oars.setMatrixAt(n++, _m.makeScale(0, 0, 0)); if (q.lamp) q.lamp.dim = 0; continue; }
      const up = this.calm || Math.abs(q.rate) < 0.3 || q.back ? 0 : o.sail; q.up = q.fresh ? up : damp(q.up, up, 0.5, dt); const oars = o.oars * (1 - q.up); q.oars = q.fresh ? oars : damp(q.oars, oars, 0.9, dt);
      q.deck.set(X, o.y + 0.05 * Math.sin(t * 0.8 + q.R.X), Z, WATER + o.h, 0.004 * Math.sin(t * 0.5 + q.R.X), 0.012 * Math.sin(t * 0.62 + q.R.X) + 0.05 * q.up, q.fresh); q.fresh = false; q.root.matrix.copy(q.deck.m); q.root.matrixWorldNeedsUpdate = true;
      if (you < NEAR.deck) { q.deck.lay(); q.deck.step(dt); } else if (!guest) q.deck.lift(); if (home && you < NEAR.deck) q.shore.lay(); else q.shore.lift();
      const s = q.up; q.sail.visible = s > 0.05; q.roll.visible = !q.sail.visible; q.sail.position.y = 2.5 + (YARD - 2.5) * s; q.sail.scale.y = Math.max(0.05, s); q.sail.rotation.y = 0.22 * s; for (const m of [q.hull, q.sail, q.roll]) m.castShadow = d < NEAR.shade;
      /* the oars: in, they lie along her sides; out, they go round together as fast as she goes */
      const way = clamp(Math.abs(q.v) / 2.4, 0, 1), f = q.phase = ((q.phase || 0) + dt * 2 * PI / STROKE * (q.v < 0 ? -1 : 1) * way) % (2 * PI), out = q.oars, sw = 0.5 * Math.sin(f) * way * out, dip = -0.42 + 0.17 * Math.max(-0.35, Math.cos(f)) * way + 0.3 * (1 - way);
      for (const e of q.seats) { const a = (1 - out) * 1.52 + sw, roll = dip * out; _e.set(0, e.s > 0 ? -a : PI + a, roll); _q.setFromEuler(_e); _p.set(e.x - e.s * (1 - out) * 0.55, e.y - (1 - out) * 0.35, e.z - (1 - out) * 1.2); this.oars.setMatrixAt(n++, _m.compose(_p, _q, _s).premultiply(q.deck.m)); }
      if (you < NEAR.heard && out > 0.6 && way > 0.3 && Math.sin(f) < 0 && q.was >= 0) { const at_ = _w.set(X, 0.4, Z); say('ship_slap', at_, 0.16 * (1 - you / NEAR.heard)); if (Math.random() < 0.5) say('rope_creak', at_, 0.3 * (1 - you / NEAR.heard)); } q.was = Math.sin(f);
      /* her crew sleep ashore, and come and go when nobody is by to see it */
      const crew = !home || (hour > 4.8 && hour < 21); if (q.crew === undefined || !home || you > 45) q.crew = crew; if (q.crew && d < NEAR.folk + q.L) for (const m of q.men) this.put(q, m, m.sit ? 0.13 * Math.cos(f) * way * out : 0);
      if (q.lamp) { q.deck.world(0, 5.7, 0, _p); q.lamp.x = _p.x; q.lamp.y = _p.y; q.lamp.z = _p.z; q.lamp.dim = U.uNight.value; }
      if (d < best && !home) { best = d; wake = q; }
    }
    this.oars.instanceMatrix.needsUpdate = true;
    for (const q of this.list) { const on = q === wake; if (on !== q.wake.group.visible) { q.wake.group.visible = on; q.wake.clear(); } if (on && dt > 0) { const e = q.v < 0 ? 1 : -1, y = q.deck.yaw, c = Math.sin(y), s = Math.cos(y), L = (q.L - 1) * e; q.wake.update(dt, q.deck.pos.x, q.deck.pos.z, y + (e < 0 ? PI : 0), q.deck.pos.x + c * L, q.deck.pos.z + s * L, Math.abs(q.v)); } }
    let seen = false; this.boats.forEach((q, i) => {
      const guest = p.deck === q.deck, o = q.step(dt, hour, them, false, false), [X, Z] = at(o.x, o.z), d = Math.hypot(X - eye.x, Z - eye.z), you = Math.hypot(X - p.pos.x, Z - p.pos.z); if (d < NEAR.boat && !this.off) seen = true; const s = q.up = q.fresh ? o.sail : damp(q.up, this.calm ? 0 : o.sail, 0.5, dt);
      q.deck.set(X, 0.07 * Math.sin(t * 1.1 + i * 2), Z, WATER + o.h, 0.02 * Math.cos(t * 0.8 + i), 0.05 * Math.sin(t * 0.9 + i * 1.7) + 0.06 * s, q.fresh); q.fresh = false; if (you < 60 && !this.off) { q.deck.lay(); q.deck.step(dt); } else if (!guest || this.off) q.deck.lift();
      _n.copy(q.deck.m).scale(_p.setScalar(TUCK)); this.boathull.setMatrixAt(i, _n); this.boatsail.setMatrixAt(i, _n.multiply(_m.makeScale(1, Math.max(0.05, s), 1).setPosition(0, 2.6 + (YARD - 2.6) * s, 0)));
      if (d < NEAR.folk && !this.off && (o.where !== 'home' || d < 60 && q.manned)) { q.manned = true; for (const m of q.men) this.put(q, m, 0); } else q.manned = false;
    });
    for (const m of [this.boathull, this.boatsail]) { m.visible = seen; m.instanceMatrix.needsUpdate = true; }
    this.far.end(); this.folk = this.far.n; this.oars.visible = this.list.some((q) => q.root.visible);
  },
  put(q, m, lean) { q.deck.world(m.x, m.y + (m.sit ? 0.42 * q.k : 0), m.z + lean, _p); this.far.put(_p.x, _p.y, _p.z, q.deck.yaw + m.yaw, 0, 0, m.ink, m.sit); },
};
G.MarkShips = About;   /* `off` clears the water of them, for a check */

const face = (x, z, x2, z2) => { const [a, b] = at(x, z), [c, d] = at(x2, z2); return [a, b, Math.atan2(-(c - a), -(d - b))]; };
export const GOING = {
  id: 'ships', order: 17.7, replaces: [],
  *build(g) { yield* About.make(g); },
  tick(dt, p, hour) { About.update(dt, hour); },
  jumps(kit) {
    const setup = () => { kit.glider(200); };
    return {
      'mark-ships-out': { name: 'The Mark: a ship puts out', what: 'on a jetty under the great arches of the snowy city’s harbour, in the morning, beside a long ship about to leave. She backs out by her oars, turns, and goes to sea', hour: 8.14, zone: 'mark', say: 'She leaves in a few seconds. You can go aboard by the plank first: she will carry you.', at: face(28, -113, 40, -60), y: 2.62, setup },
      'mark-ships-dusk': { name: 'The Mark: the great ship comes in', what: 'on the bank below the snowy city’s wall at dusk, by the strait. The horn is about to be blown on the top street, and the great black ship is coming in from the sea', hour: 18.42, zone: 'mark', say: 'Wait for the horn, and watch the mouth of the strait.', at: face(118, -83.2, 330, -14), y: 6.2, setup },
      'mark-ships-boats': { name: 'The Mark: the fishing boats', what: 'on the black beach by the pirates’ town, on a fair morning, with small boats fishing off it', hour: 9.7, zone: 'mark', say: 'Two boats work the bay, and another is further along the shore.', at: [540, 800, Math.atan2(40, -136)], y: 2.27, setup },
    };
  },
};
