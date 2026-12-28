/* global THREE */
/* A room behind a door, for any region whose files come after the start (Session 3697; it was written for Ironhaven in
   Session 3569 and was part of world/ironhaven-rooms.js, whose head is still THE RULE of what a room's row holds).
   `openRooms(rows, region, name)` makes each row a zone of its own, known from then on to a save, to the map and to
   `showZone`; `doors(row)` is its two spots, which the region hands on ('built') when it is itself built.
   This file imports no room, so a room may import it */
import { G } from '../game/ctx.js';
import { Zones, roomZone } from './collide.js';
import { mapOf } from './mapmarks.js';
import { TIERS } from './layout.js';
import { GLOWS } from './cavedark.js';
import { smooth, clamp } from '../core/util.js';
import { built } from './roomwork.js';
import { treadSteps, setFires } from './ironhaven-treads.js';

/* the light of a room that asks for nothing else. By day: what comes in at its windows, cool and even, and the sun’s own light
   as the key if it has `sun`. By lamplight: warm and low, a soft key from overhead that sets the furniture on the floor.
   `fill` is how much of the light that goes with you there is. First guesses, all of them */
export const MOOD = {
  day: { amb: [0.62, 0.64, 0.66], ambI: 1.25, gnd: [0.24, 0.19, 0.14], fog: [0.05, 0.047, 0.043], fogD: 0.006, key: [0.86, 0.9, 1.0], keyI: 0.5, dir: [0.25, 0.9, 0.35], rim: [0.2, 0.2, 0.2], fill: 0.35 },
  night: { amb: [0.6, 0.46, 0.34], ambI: 0.95, gnd: [0.22, 0.13, 0.07], fog: [0.032, 0.02, 0.012], fogD: 0.009, key: [1.0, 0.68, 0.38], keyI: 0.75, dir: [0.16, 0.96, 0.22], rim: [0.2, 0.14, 0.1], fill: 0.5 },
};
/* What it is like out of doors, for whatever in a room shows it (a pane, a shaft of light): `k` how light it is, 0 to 1; `sun`
   how much sun comes in, 0 to 1; `col` the colour of the sky at a window, as light. Set each frame while you are in a room */
export const DAY = { k: 1, sun: 1, col: new THREE.Vector3(1, 1, 1), dir: new THREE.Vector3(0, 1, 0) };
const NIGHT_SKY = [0.016, 0.024, 0.046], NOON = [1.0, 1.06, 1.12], LOW = [1.15, 0.72, 0.42];
function outside() {
  const s = G.sky, h = ((s.hour - 6) / 12) * Math.PI, d = DAY.dir.set(Math.cos(h), Math.sin(h) * 1.15, Math.sin(h) * 0.62 + 0.12).normalize();   /* the sun as render/sky.js has it, asked by the hour so that the first frame has it too */
  const cloud = G.weather ? clamp(G.weather.now.cloud, 0, 1) : 0, up = smooth(-0.1, 0.22, d.y), low = 1 - smooth(0.05, 0.4, d.y);
  DAY.k = up * (1 - 0.3 * cloud); DAY.sun = smooth(0.0, 0.16, d.y) * (1 - cloud) * (1 - cloud);
  const c = [0, 1, 2].map((i) => NIGHT_SKY[i] + ((NOON[i] + (LOW[i] - NOON[i]) * low * (1 - cloud)) - NIGHT_SKY[i]) * DAY.k); DAY.col.set(c[0], c[1], c[2]);
}
const mix = (a, b, k) => a + (b - a) * k;
const TREADS_OWN = new Set(['iron-embers', 'iron-vault', 'iron-heart']);   /* the two dungeons, and water's seal, keep the floors they were laid with */
const BACK = 2.3, TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2];   /* what one is brought in for, and how far aside one may be turned for it, straight first (radians) */
/* the room as the game holds it (`G.rooms`; game/play.js, `showZone`) */
class Room {
  constructor(row, region) {
    this.region = region;
    this.row = row; this.group = new THREE.Group(); this.group.name = row.id; this.group.visible = false;
    this.name = row.name; this.door = row.door; this.at = { x: row.door.x, z: row.door.z }; this.stand = row.stand; this.air = row.air ?? 0.5; this.step = row.step; this.plan = row.plan; this.wake = row.wake; this.fill = 0.4;
    this.day = { ...MOOD.day, ...(row.light && row.light.day) }; this.night = { ...MOOD.night, ...(row.light && row.light.night) };
    this.light = { amb: [0, 0, 0], gnd: [0, 0, 0], fog: [0, 0, 0], key: [0, 0, 0], rim: [0, 0, 0], ambI: 1, fogD: 0, fogY: 0, keyI: 0, dir: new THREE.Vector3(0, 1, 0) };
    this.out = null; this.set();
  }
  /* built the first time anyone goes in: a part of a second, behind the door’s dark */
  raise() { this.ahead = 0; if (this.out) return; const t0 = performance.now(), w = this.making(); while (!w.next().done); this.ms = performance.now() - t0; }
  /* the same a piece at a time, from outside its door (`atDoors`; Session 3880): begun once, and whoever goes in before it is done finishes it */
  making() { return this.work || (this.work = this.make()); }
  *make() {
    const { row } = this, out = yield* built(() => row.build(this.group, Zones[row.id])); yield; G.scene.add(this.group);
    if (!TREADS_OWN.has(row.id)) { this.treads = yield* treadSteps(this.group, Zones[row.id]); yield; setFires(out.fires, Zones[row.id]); }   /* its floors to its boards (Session 3668), and its fires solid (3675) */
    for (const k of ['smokes', 'fires', 'lamps']) for (const f of out[k] || []) { f.zone = row.id; G.fx[k].push(f); }
    for (const l of out.glows || []) GLOWS.push({ zone: row.id, glow: true, dark: 1, reach: 14, r: 0.6, color: [1.0, 0.6, 0.28], ...l });   /* a light with no flame that the game draws: a wheel of candles, a lantern */
    const own = (l) => (l || []).map((o) => ({ ...o, zone: row.id }));
    this.out = out; G.emit('built', this.region, { spots: own(out.spots), chests: own(out.chests) }); this.work = null;
  }
  /* the light as the hour and the cloud have it. The key is one lamp: the sun while enough of it comes in, and the lamps’ own when it has gone, never both */
  set() {
    if (G.sky) outside(); const L = this.light, D = this.day, N = this.night, k = DAY.k;
    for (const c of ['amb', 'gnd', 'fog', 'rim']) for (let i = 0; i < 3; i++) L[c][i] = mix(N[c][i], D[c][i], k);
    for (const c of ['ambI', 'fogD']) L[c] = mix(N[c], D[c], k); this.fill = mix(N.fill, D.fill, k);
    const sun = !!this.row.sun && DAY.sun > 0.02;
    if (sun) { L.dir.copy(DAY.dir); const low = 1 - smooth(0.05, 0.4, DAY.dir.y); L.key[0] = 1; L.key[1] = 0.93 - 0.3 * low; L.key[2] = 0.8 - 0.45 * low; L.keyI = (D.sunI ?? 3.2) * DAY.sun; }
    else { L.dir.fromArray(k > 0.5 ? D.dir : N.dir).normalize(); for (let i = 0; i < 3; i++) L.key[i] = mix(N.key[i], D.key[i], k); L.keyI = mix(N.keyI, D.keyI, k) * (this.row.sun ? 1 - smooth(0.0, 0.02, DAY.sun) : 1); }
    if (this.out && this.out.shell) this.out.shell.castShadow = sun;
  }
  /* How far in one is stood on coming through any of its doors (game/play.js, `enterZone`; Session 3763). A door's own place has the wall at its back,
     where the view is inside your head and you are drawn see-through (`CLOSE`, actors/player.js); and the view is never moved for want of
     room (Session 3684). So it is the body that is brought in: straight on, over level floor one could have walked, to the first place with
     `BACK` metres clear behind it. Where there is none, to the best there is, turned a little aside if that is what finds the room.
     A row with `climb` has its door at a stair's foot, and one is brought a few of its steps up (Session 3770) */
  comeIn(p) {
    let y = p.pos.y, eye = y + 1.5 * p.scale; const Z = Zones[this.row.id], x0 = p.pos.x, z0 = p.pos.z, yaw0 = p.yaw, climb = this.row.climb, sx = -Math.sin(yaw0), sz = -Math.cos(yaw0), pitch = G.cam.pitch, cp = Math.cos(pitch), up = Math.sin(pitch);
    const behind = (x, z, yaw) => { const s = Math.min(0.48, BACK * 0.16), a = x + Math.cos(yaw) * s, b = z - Math.sin(yaw) * s; return Z.blocked(a, eye, b, 0.12) ? 0 : Z.ray(a, eye, b, Math.sin(yaw) * cp, up, Math.cos(yaw) * cp, BACK + 0.3, 0.15) - 0.3; };
    const ahead = (x, z, yaw) => Z.ray(x, eye, z, -Math.sin(yaw), 0, -Math.cos(yaw), 1.6, 0.2) >= 1.5;
    let best = null, first = 0; const q = { x: 0, z: 0 };
    for (let d = 0; d < 3.4; d += 0.15) {
      q.x = x0 + sx * d; q.z = z0 + sz * d; const x = q.x, z = q.z; const g = d ? Z.groundAt(x, z, y + 0.3) : y; if (d && (Z.resolve(q, 0.32, y, 1.7) || Math.abs(g - y) > (climb ? 0.29 : 0.06))) break; y = g; eye = y + 1.5 * p.scale;
      for (const t of TURNS) { const yaw = yaw0 + t, b = behind(x, z, yaw); if (!d && !t) first = b; if (t && !ahead(x, z, yaw)) continue; const k = Math.min(b, BACK) - Math.abs(t) * 0.55 - d * 0.02; if (!best || k > best.k) best = { k, x, y, z, yaw, b }; }
      if (best.b >= BACK && best.yaw === yaw0) break;
    }
    if (first >= BACK || best.k <= first + 0.1) return;
    p.pos.x = best.x; p.pos.y = best.y; p.pos.z = best.z; p.yaw = G.cam.yaw = best.yaw; G.cam.init = false;
  }
  tick(p, dt) { this.set(); if (this.row.tick) this.row.tick(p, dt, this); }
}
/* Whoever walks up to a door for the first time has the room behind it made as they come, `PIECE` milliseconds a frame, the nearest door first, and
   a rest after a piece that ran long (Session 3880; called by game/play.js). One begun is finished before another is, walked away from or not, and is
   then kept as every room gone into always was: so of rooms made and not yet gone into no more are held than `HELD` (a room is 5 to 40 MB of shapes,
   and a city's are 260), and past that a first door is dark for as long as it was. It is the door one goes toward, or stands by. Only a room whose `build` is itself in steps (a generator): one that is not would stop the street for
   longer than its door's dark does. A page that measures (`?perf`) makes none */
const REACH = 45, BY = 10, PIECE = 3, HELD = 100e6, STEPPED = Object.getPrototypeOf(function* () {}), MEASURED = new URLSearchParams(location.search).has('perf'); let rest = 0, now = null;
const weigh = (g) => { let b = 0; const seen = new Set(); g.traverse((o) => { const q = o.geometry; if (!q || seen.has(q)) return; seen.add(q); for (const a in q.attributes) b += (q.attributes[a].array || q.attributes[a].data.array).byteLength; }); return b; };
G.atDoors = (p, dt) => {
  rest -= dt; if (rest > 0 || MEASURED || !G.rooms) return;
  if (!now || now.out || now.region !== G.zone) {
    now = null; let near = REACH, held = 0; const vx = p.vel.x, vz = p.vel.z, v = Math.hypot(vx, vz); for (const id in G.rooms) held += G.rooms[id].ahead || 0; if (held > HELD) { rest = 1; return; }
    for (const id in G.rooms) { const R = G.rooms[id]; if (R.out || !R.row || R.region !== G.zone || Object.getPrototypeOf(R.row.build) !== STEPPED) continue; const x = R.at.x - p.pos.x, z = R.at.z - p.pos.z, d = Math.hypot(x, z); if (d < near && (d < BY || (v > 0.5 && x * vx + z * vz > 0.7 * d * v))) { near = d; now = R; } }
    if (!now) { rest = 0.2; return; }
  }
  const w = now.making(), t0 = performance.now(); let t = t0;
  do { if (w.next().done) { now.ahead = weigh(now.group); return; } const n = performance.now(); if (n - t > 16) { rest = 0.3; return; } t = n; } while (t - t0 < PIECE);
};
/* every room is a zone from the moment its row is here, so a save made in one is known before anything is built */
export function openRooms(rows, region, street) {
  for (const r of rows) {
    r.region = region; r.street = r.street || street;
    const Z = roomZone(r.id); Z.region = region; if (r.roof) Z.roof = r.roof; if (r.zone) r.zone(Z); TIERS[r.id] = TIERS[r.id] || 3;
    (G.rooms || (G.rooms = {}))[r.id] = new Room(r, region);
    const m = mapOf(region); (m.rooms || (m.rooms = {}))[r.id] = [r.door.x, r.door.z, r.within || 'Within ' + r.name.replace(/^The /, 'the ')];
  }
}
/* the two spots of a room: at its door in the street, and inside */
export function doors(r) {
  if (r.doors) return r.doors();
  const d = r.door, o = r.spot || d, s = r.stand, l = r.leave || { x: s[0], z: s[1] };
  return [
    { id: r.id + ':in', zone: r.region, x: o.x, z: o.z, y: d.y, r: o.r || 1.7, label: r.enter || 'Go in: ' + r.name, door: true, act: (q, play) => (G.act && G.act.shut(r.id)) /* the first act joined (game/act-one.js; Session 3710) */ ? G.sound && G.sound.play('deny') : play.enterZone(r.id, { x: s[0], z: s[1], yaw: s[2], y: s[3] || 0, name: r.name }) },
    { id: r.id + ':out', zone: r.id, x: l.x, z: l.z, y: s[3] || 0, r: l.r || 1.7, label: r.exit || 'Go out to the street', door: true, act: (q, play) => play.enterZone(r.region, { x: d.x, z: d.z, yaw: d.yaw, y: d.y, name: r.street }) },
  ];
}
