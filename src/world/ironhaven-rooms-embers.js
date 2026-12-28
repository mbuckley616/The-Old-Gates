/* The Crypt of Embers as a room of Ironhaven's (Session 3618): the row by which the game reaches it. What it is made of is
   `embers.js` (the rule for a later piece, and every number), `embers-pieces.js` (the list) and each piece's own module;
   what its fire and its dead do is game/embers.js. A later piece has nothing to change here */
import { Zones, roomZone } from './collide.js';
import { ID, E, ROCK, PIECES, ROOMSOF, ground, roof, stone, shutGroup, isShut, hold, roomAt, byFeet } from './embers.js';
import './embers-pieces.js';
import { heightAt } from './land.js';
import { gloomVolume } from '../render/gloom.js';
import { under } from './ironhaven-rooms-light.js';
import { Embers } from '../game/embers.js';
import { G } from '../game/ctx.js';
import { shine, watch } from './embers-light.js';

/* the rock is the ground, as in the Crypt of First Light: known from the moment the page loads, since its dead stand on it */
const Z = roomZone(ID); Z.ground = ground; Z.land = true; Z.solid = ROCK; byFeet(Z); void Zones;
/* the dark, which belongs to the place: it comes on down the stair, and past it only fire is seen by. The hall's is thinner
   once its hearth burns */
const dark = (r, a, b) => () => a + (b - a) * Math.min(1, Math.max(0, r.front / 26));
gloomVolume({ zone: ID, x: -6.4, z: 0, hx: 16.4, hz: 9, top: 14, dark: 0.95, mouth: [-23, 0], ramp: [1.5, 15] });
gloomVolume({ zone: ID, x: 25.5, z: 0, hx: 15.5, hz: 9, top: 14, dark: dark(ROOMSOF.ash, 0.965, 0.8), mouth: [-200, 0], ramp: [0, 1] });

/* only the room you look from is drawn, with those on either side of it in the order they are listed, and any it names itself as seen (`sees`) */
let meshes = null;
function seen(room) {
  if (!meshes) { meshes = {}; G.rooms[ID].group.traverse((o) => { for (const id in ROOMSOF) if (o.isMesh && o.name === ID + ':' + id) meshes[id] = o; }); }
  const ids = Object.keys(ROOMSOF), c = G.camera.position, at = roomAt(c.x, c.z, c.y) || room, i = at ? ids.indexOf(at.id) : -1, two = at && (at.id === 'stair' || (at.id === 'dark' && c.z < -14 /* nearer the ring's door the stair is out of sight; Session 3644 */)) ? 2 : 1;
  for (let k = 0; k < ids.length; k++) if (meshes[ids[k]]) meshes[ids[k]].visible = i < 0 || Math.abs(k - i) <= two || !!(at.sees && at.sees.includes(ids[k]));
}
function* build(g, zone) {
  const out = { spots: [], fires: [], glows: [], chests: [], lamps: [], smokes: [] }, kit = { stone, shutGroup, hold: (...a) => hold(zone, ...a), light: Embers.light, douse: Embers.douse, lit: Embers.isLit };
  for (const p of PIECES) { const o = p.build(g, zone, kit) || {}; for (const k in out) out[k].push(...(o[k] || [])); for (const s of p.shut || []) { g.add(shutGroup(s.id)); if (isShut(s.id)) s.hold(kit); } yield; }
  out.spots.push(...Embers.spots()); Embers.raise(g); watch(); return out;
}
export const EMBERS = {
  id: ID, name: 'The Crypt of Embers', within: 'Within the Crypt of Embers', street: 'The heath', exit: 'Go out to the heath', enter: 'Go in: The Crypt of Embers',
  /* the iron door in the mound's porch (ironhaven-outside-crypt.js): outside it, facing the court */
  door: { x: 525.7, z: 640, get y() { return heightAt(520, 640) + 0.5; }, yaw: Math.PI / 2 }, spot: { x: 526.4, z: 640, r: 2.1 },
  stand: [E.door.x + 1.9, 0, -Math.PI / 2, E.top], leave: { x: E.door.x + 0.7, z: 0, r: 1.6 }, wake: E.fire.wake,
  silent: true, air: 0.05, build, roof,
  light: {
    day: { amb: [0.62, 0.68, 0.8], ambI: 1.0, gnd: [0.2, 0.19, 0.18], fog: [0.02, 0.021, 0.024], fogD: 0.014, keyI: 0.5, dir: [-0.75, 0.62, 0.1], key: [0.9, 0.86, 0.76], rim: [0.1, 0.11, 0.13], fill: 0.1 },
    night: { amb: [0.3, 0.36, 0.52], ambI: 0.42, gnd: [0.1, 0.1, 0.11], fog: [0.014, 0.015, 0.018], fogD: 0.014, keyI: 0.12, dir: [-0.75, 0.62, 0.1], key: [0.5, 0.6, 0.85], rim: [0.08, 0.09, 0.12], fill: 0.1 },
  },
  step: (x, z) => { for (const p of PIECES) { const s = p.step && p.step(x, z); if (s) return s; } return 'step_stone'; },
  plan: PIECES.flatMap((p) => p.plan || []),
  heard: (p) => { const o = Embers.heard(p); for (const q of PIECES) if (q.heard) for (const [k, v] of Object.entries(q.heard(p))) o[k] = Math.max(o[k] || 0, v); return o; },
  outside: (g, zone) => { for (const q of PIECES) if (q.outside) q.outside(g, zone); },
  foes: () => [...Embers.rows(), ...PIECES.flatMap((p) => (p.foes ? p.foes() : []))],   /* (and any a piece has that are not of the dead: `foes`; Session 3644) */
  tick(p, dt, room) { under(p, roof); seen(roomAt(p.pos.x, p.pos.z, p.pos.y)); Embers.tick(p, dt, room, roomAt(p.pos.x, p.pos.z, p.pos.y)); for (const q of PIECES) if (q.tick) q.tick(p, dt); shine(); },
  jumps: (kit) => Object.assign({}, ...PIECES.map((p) => (p.jumps ? p.jumps(kit) : {}))),
};
