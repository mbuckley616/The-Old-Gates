/* global THREE */
/* Ironhaven, rooms behind the city’s doors (Session 3569; docs/regions/ironhaven.md, "What must be done to hold that", 5).

   THE RULE. A room is one row, and a file of its own: `world/ironhaven-rooms-<what>.js` exports it, and it is listed here on
   two lines of its own, an import and a place in `ROWS`, each in the order of the alphabet (so several sessions can add
   one at a time without meeting). Nothing else has to be touched: not `game/play.js`, `world/regions.js` or the map.

     export const INN = {
       id: 'iron-inn',                 the room's zone: `G.zone` while you are in it. A save keeps it: NEVER renamed
       name: 'The Inn in Low Town',    on screen as you come in, on the map’s page and at its door
       within: 'Within the inn …',     how the map’s page says where you are (else "Within " and the name)
       door: { x, z, y, yaw },         where you stand OUTSIDE, in the city’s own metres, your back to the door: `yaw` faces the
                                       street, `y` is the step’s height. You go in from here and come out to here
       spot: { x, z, r },              where `E` answers outside, if not at `door` itself
       stand: [x, z, yaw, y],          where you stand INSIDE as you come in, your back to the door (`y` 0 if it is left out)
       leave: { x, z, r },             where `E` answers inside, if not at `stand` itself
       build(g, zone) { … },           draws it into the group `g`, makes it solid in `zone`, and returns what a region’s
                                       build returns, each optional: `chests`, `spots`, `fires`, `glows` (a light
                                       with no flame drawn), `lamps`, `smokes`
       roof: (x, z) => y,              the ceiling a jump and the camera stop at (none: left open)
       light: { day: {…}, night: {…} },   what differs from `MOOD` below, by day and by lamplight; eased between them by the
                                       hour and the cloud
       sun: true,                      it has windows a low sun comes in at. Then the mesh named `shell` in `build`’s return
                                       (walls with their windows left open, and the roof) throws the shadow by day, and by lamplight
                                       does not, the light then coming from overhead
       air: 0.5,                       how much of the street’s air, rain, birds and night is heard through its walls, 0 to 1
       step: 'step_wood',              what is underfoot, a sound’s name or (x, z, y) => one ('step_stone' if left out)
       plan: [[x0, z0, x1, z1], …],    its floors for the small map, in the room’s own metres
       tick(p, dt, room) { … },        each frame while you are in it, if it needs one
       wake: [x, z, yaw, y],           where one who dies in it begins again (none: where they last rested)
       zone: (Z) => { … },             what its zone is beyond a floor at 0: its ground, its water (Session 3619)
       foes: () => [ … ],               its enemies, as rows of a region’s `foes`, each with `zone` the room’s id
       doors: () => [in, out],         its two spots, if its door is not on the street but in another room, or may be locked
                                       (the room to rent, ironhaven-rooms-loft.js; Session 3599). `door` is then still the
                                       street door of the house it is in: the map and the roads measure from there
     };

   ONE ZONE A ROOM, not one that holds them all. Each has then its own origin (so its builder works in the building’s own
   metres), its own light, roof and sound with no question of which part one is in, its own file and nobody’s ground to
   keep off; two can never be seen, heard or lit at once; and a save names the room and not a coordinate in a warehouse
   of them. What it costs is a zone’s empty grid each, which is nothing. Lay a room out as its outside is: x east, z south,
   the floor at y 0, turned as the building is turned, so the sun comes in at the window it should.

   BUILT WHEN IT IS FIRST GONE INTO, behind the door’s dark, and kept (`raise`): the city’s own load is the same with
   twenty rooms as with none. While you are inside, the whole city is not drawn (`showZone`, game/play.js, hides what is
   built in a region while you are in a room of it), its land is kept, and out is as quick as in.
   A save made inside loads inside, on the same spot. One who dies inside wakes at the last place they rested (a room has no
   `wake` of its own). Weather and wind stop at the door and are heard through the wall. A bed in one is a row of `BEDS`
   (world/beds.js) with `zone` set to the room’s id and `door: true`, so that roads to it are measured from its door. Whoever
   is stood in one is given the room’s id as their zone, as in any other.
   What rooms are furnished with (windows from inside, tables, casks, lanterns, a hearth’s fire) is `ironhaven-rooms-kit.js`.
   A piece edits neither `ironhaven.js`, `ironhaven-parts.js`, `game/jumps.js` nor another piece */
import { G } from '../game/ctx.js';
import { Zones, roomZone } from './collide.js';
import { mapOf } from './mapmarks.js';
import { TIERS } from './layout.js';
import { GLOWS } from './cavedark.js';
import { smooth, clamp } from '../core/util.js';
import { BARRACKS } from './ironhaven-rooms-barracks.js';
import { CHAPELROOM } from './ironhaven-rooms-chapel.js';
import { EMBERS } from './ironhaven-rooms-embers.js';
import { FINEHOUSE } from './ironhaven-rooms-finehouse.js';
import { FURNACE_ROOM } from './ironhaven-rooms-furnace.js';
import { HALL } from './ironhaven-rooms-hall.js';
import { HERALD_ROOM } from './ironhaven-rooms-herald.js';
import { INN } from './ironhaven-rooms-inn.js';
import { LAKEGATE } from './ironhaven-rooms-lakegate.js';
import { LIBRARY } from './ironhaven-rooms-library.js';
import { LOFT } from './ironhaven-rooms-loft.js';
import { OLDHOUSE } from './ironhaven-rooms-oldhouse.js';
import { SMITHY } from './ironhaven-rooms-smithy.js';
import { SUPPLIES } from './ironhaven-rooms-supplies.js';
import { VAULTROOM } from './ironhaven-rooms-vault.js';
import { setTreads, setFires } from './ironhaven-treads.js';

export const ROWS = [
  BARRACKS,
  CHAPELROOM,
  EMBERS,
  FINEHOUSE,
  FURNACE_ROOM,
  HALL,
  HERALD_ROOM,
  INN,
  LAKEGATE,
  LIBRARY,
  LOFT,
  OLDHOUSE,
  SMITHY,
  SUPPLIES,
  VAULTROOM,
];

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
const TREADS_OWN = new Set(['iron-embers', 'iron-vault']);   /* the two dungeons keep the floors they were laid with */
/* the room as the game holds it (`G.rooms`; game/play.js, `showZone`) */
class Room {
  constructor(row) {
    this.row = row; this.group = new THREE.Group(); this.group.name = row.id; this.group.visible = false;
    this.name = row.name; this.door = row.door; this.at = { x: row.door.x, z: row.door.z }; this.stand = row.stand; this.air = row.air ?? 0.5; this.step = row.step; this.plan = row.plan; this.wake = row.wake; this.fill = 0.4;
    this.day = { ...MOOD.day, ...(row.light && row.light.day) }; this.night = { ...MOOD.night, ...(row.light && row.light.night) };
    this.light = { amb: [0, 0, 0], gnd: [0, 0, 0], fog: [0, 0, 0], key: [0, 0, 0], rim: [0, 0, 0], ambI: 1, fogD: 0, fogY: 0, keyI: 0, dir: new THREE.Vector3(0, 1, 0) };
    this.out = null; this.set();
  }
  /* built the first time anyone goes in: a part of a second, behind the door’s dark */
  raise() {
    if (this.out) return; const { row } = this, t0 = performance.now(), out = this.out = row.build(this.group, Zones[row.id]) || {}; G.scene.add(this.group);
    if (!TREADS_OWN.has(row.id)) { this.treads = setTreads(this.group, Zones[row.id]); setFires(out.fires, Zones[row.id]); }   /* its floors to its boards (Session 3668), and its fires solid (3675) */
    for (const k of ['smokes', 'fires', 'lamps']) for (const f of out[k] || []) { f.zone = row.id; G.fx[k].push(f); }
    for (const l of out.glows || []) GLOWS.push({ zone: row.id, glow: true, dark: 1, reach: 14, r: 0.6, color: [1.0, 0.6, 0.28], ...l });   /* a light with no flame that the game draws: a wheel of candles, a lantern */
    const own = (l) => (l || []).map((o) => ({ ...o, zone: row.id }));
    G.emit('built', 'ironhaven', { spots: own(out.spots), chests: own(out.chests) });
    this.ms = performance.now() - t0;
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
  tick(p, dt) { this.set(); if (this.row.tick) this.row.tick(p, dt, this); }
}
/* every room is a zone from the moment the page loads, so a save made in one is known before anything is built */
for (const r of ROWS) {
  const Z = roomZone(r.id); Z.region = 'ironhaven'; if (r.roof) Z.roof = r.roof; if (r.zone) r.zone(Z); TIERS[r.id] = TIERS[r.id] || 3;
  (G.rooms || (G.rooms = {}))[r.id] = new Room(r);
  const m = mapOf('ironhaven'); (m.rooms || (m.rooms = {}))[r.id] = [r.door.x, r.door.z, r.within || 'Within ' + r.name.replace(/^The /, 'the ')];
}
/* the two spots of a room: at its door in the street, and inside */
function doors(r) {
  if (r.doors) return r.doors();
  const d = r.door, o = r.spot || d, s = r.stand, l = r.leave || { x: s[0], z: s[1] };
  return [
    { id: r.id + ':in', zone: 'ironhaven', x: o.x, z: o.z, y: d.y, r: o.r || 1.7, label: r.enter || 'Go in: ' + r.name, door: true, act: (q, play) => play.enterZone(r.id, { x: s[0], z: s[1], yaw: s[2], y: s[3] || 0, name: r.name }) },
    { id: r.id + ':out', zone: r.id, x: l.x, z: l.z, y: s[3] || 0, r: l.r || 1.7, label: r.exit || 'Go out to the street', door: true, act: (q, play) => play.enterZone('ironhaven', { x: d.x, z: d.z, yaw: d.yaw, y: d.y, name: r.street || 'Ironhaven' }) },
  ];
}
export const ROOMS = {
  id: 'rooms', order: 16,
  get foes() { return ROWS.flatMap((r) => (r.foes ? r.foes() : [])); },   /* who fights you in one of them, each row with its own `zone` (the Crypt of Embers; Session 3618) */
  build(g, zone) {
    for (const r of ROWS) if (r.outside) r.outside(g, zone);   /* a door the street does not have yet, drawn by its room (the Armory’s) */
    G.emit('built', 'ironhaven', { spots: ROWS.flatMap(doors) });
    G.roomfolkReady = G.roomfolkReady || import('./ironhaven-roomfolk.js').catch((e) => { console.error('ironhaven room folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });   /* the people in them, made as each is entered (Session 3579) */
    return null;
  },
  jumps: (kit) => Object.assign({}, ...ROWS.map((r) => (r.jumps ? r.jumps(kit) : {})), {
    /* two rooms at the hour their people make them (`ironhaven-roomfolk.js`; Session 3579) */
    'ironhaven-inn-evening': { name: 'Ironhaven: the inn, full', what: 'inside the inn in Low Town in the evening, with the day’s work over: fourteen people at the tables, in the booths, behind the bar, by the fire and up on the gallery. Every room in the city now has people in it at the hours it is used. They nod, let you by, and start if you draw a sword', hour: 19.4, zone: 'iron-inn', say: 'Walk among the tables.', at: [3.4, 0.95, -Math.PI / 2], y: 0, setup() {} },
    'ironhaven-barracks-mess': { name: 'Ironhaven: the barracks at dinner', what: 'inside the barracks at midday, with twelve soldiers off duty at the long tables and a cook at the pot. Later they train at the straw men, play dice and sleep in the bunks', hour: 12.55, zone: 'iron-barracks', say: 'Dinner in the barracks.', at: [0, -2, 0], y: 0, setup() {} },
  }),
};
