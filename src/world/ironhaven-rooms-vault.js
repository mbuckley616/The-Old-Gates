/* The Vault of the Tide, V0: the tide (Session 3619; docs/regions/ironhaven-dungeons.md, his answers in docs/decisions.md). A
   round hall under the lake, two thirds of it under black water when you come in. Strike a bell and in a little over a minute the water
   is gone; strike it again and it comes back. This file is the room's row and what holds its parts together:

     ironhaven-vault-parts.js    THE LIST OF ITS PIECES, AND HOW A LATER ONE JOINS ON: its head is the contract. Read that first
     ironhaven-vault-plan.js     every number, and the ground, the ceilings and the water's curve, as plain functions
     ironhaven-vault-tide.js     whether it is in or out, how high it stands now, and what it does with a body
     ironhaven-vault-stone.js    the plain shell, part by part, and the stone that is dark where the water was
     ironhaven-vault-giant.js    the marble giant in the middle, and its material, which the bridge has too
     ironhaven-vault-solid.js    what of the walls is solid, and the recesses in the round wall
     ironhaven-vault-water.js    the sheet, the whirls, the falls, the lake in the eye of the roof
     ironhaven-vault-things.js   the bells, the gates, the lamps
     ironhaven-vault-pale.js     the pale thing in the water, its first form
     core/vaultsounds.js         what is heard

   A piece is listed in `ironhaven-vault-parts.js` and edits none of the others. */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { VAULT } from './ironhaven-outside-vault.js';
import { DAY } from './roomkit.js';
import { T, wayY } from './ironhaven-vault-plan.js';
import * as PLAN from './ironhaven-vault-plan.js';
import * as TIDE from './ironhaven-vault-tide.js';
import { ID, wireZone, level, since, isIn, moving } from './ironhaven-vault-tide.js';
import { PIECES, gone } from './ironhaven-vault-parts.js';
import { PARTS, lintels, troughs, mesher, meshOf, stoneMaterial, VAULT_U } from './ironhaven-vault-stone.js';
import { buildSheet, buildFalls, buildRuns, buildPane, WATER_U, spouts } from './ironhaven-vault-water.js';
import { buildBells, buildGates, buildLamps, moveThings, ring, blow, shot, bells } from './ironhaven-vault-things.js';
import { palely, resetPale } from './ironhaven-vault-pale.js';
import { giant, marbleMaterial } from './ironhaven-vault-giant.js';
import { solids } from './ironhaven-vault-solid.js';
import { gloomVolume } from '../render/gloom.js';
import { clamp, damp } from '../core/util.js';
import { Input } from '../core/input.js';
import { Wood } from '../core/wood.js';

let sheet = null, was = T.IN, dripT = 0, runT = 0, sprayT = 0, gulped = true;
const noPale = () => PIECES.some((p) => p.pale === false);

function* build(g, zone) {
  const k = { T, plan: PLAN, tide: { ...TIDE, ring }, group: g, zone, mesher, mesh: (M, name, o) => { const m = meshOf(M, name, o); if (m) g.add(m); return m; }, stone: (m) => { m.material = stoneMaterial(); return m; } };
  const parts = { ...PARTS, giant }; for (const id in parts) if (!gone(id)) { parts[id](k); yield; }
  { const m = g.getObjectByName('vault:bridge'); if (m) m.material = marbleMaterial(); }   /* what the giant carries is of the giant’s marble */
  lintels(zone); yield; solids(zone); yield; troughs(k); yield; const spots = [...buildBells(k)]; yield; spots.push(...buildGates(k)); yield; const glows = buildLamps(k, wayY); yield; const out = { spots, glows, chests: [], fires: [], lamps: [], smokes: [] }; yield;
  sheet = buildSheet(); yield; g.add(sheet, buildFalls()); yield; g.add(buildRuns()); yield; g.add(buildPane());
  zone.lookUp = (p) => (Math.hypot(p.x - T.well.x, p.z - T.well.z) < T.well.r ? -1.2 : -1.0);
  zone.struck = blow; zone.shot = shot;
  /* dark by the place: the well to within a few metres of its top, and the hall of pillars, deeper as one goes in */
  if (!gone('dark')) { const W = T.well, P = T.pillars; gloomVolume({ zone: ID, x: W.x, z: W.z, hx: W.r + 0.7, hz: W.r + 0.7, top: 59, round: 1, dark: () => 0.82 - 0.5 * clamp((G.player.pos.y - 10) / 46, 0, 1), mouth: [0, 0], ramp: [0, 1] }); gloomVolume({ zone: ID, x: (P.x0 + P.x1) / 2, z: (65.5 + P.z1) / 2, hx: (P.x1 - P.x0) / 2 + 0.6, hz: (P.z1 - 65.5) / 2 + 0.6, top: 13.3, round: 0, dark: 0.8, mouth: [11.3, 64], ramp: [2, 40] }); } yield;
  for (const p of PIECES) if (p.build) { const w = p.build(k) || {}, o = w.next ? yield* w : w; for (const q in out) if (o[q]) out[q].push(...o[q]); yield; }
  was = level(); return out;
}
/* its music (core/vault-scores.js): one piece while the water is still or coming, given up to a fight; and one for its going, which nothing takes the place of */
const going = () => moving() && !isIn();
Wood.clock('vault-drain', () => (G.zone === ID && going() ? since() : null));
/* each frame you are in it. `real` is the clock's; what moves by the game's own time asks `G.t` */
let t0 = 0;
function tick(p, real, room) {
  const dt = clamp(G.t - t0, 0, 0.1); t0 = G.t; const L = level(), t = since(), mv = moving(), into = isIn(), pace = mv ? Math.sin(Math.PI * clamp(t / T.SECS, 0, 1)) : 0, U = VAULT_U;
  U.uTide.value = L; U.uMove.value = (into ? 1 : -1) * pace; U.uEye.value.w = 0.05 + 0.95 * DAY.k; U.uRing.value = Math.max(0, U.uRing.value - real / T.RING);
  /* what it has left runs with water while it goes, and for a minute and a half after; and is dark for as long as it is out */
  U.uRun.value = into ? (mv ? Math.max(0, U.uRun.value - real / 6) : 0) : clamp(mv ? t / 5 : 1 - (t - T.SECS) / 95, 0, 1); U.uDry.value = into && !mv ? 0.35 : 1;
  for (let i = 0; i < 3; i++) { const w = WATER_U.uWhirl.value[i], far = L - (i ? 3.2 : 0), k = into ? 0.9 * pace : -pace * clamp((26 - far) / 20 + 0.35, 0, 1) * (i && L < 3.9 ? 0 : 1); w.w = damp(w.w, k, 2.5, real); }
  sheet.geometry.setDrawRange(0, L > 13.1 && L < T.niche.y || L > T.niche.y + T.niche.high ? sheet.userData.well : sheet.userData.all);
  if (room.out) moveThings(dt);
  /* one who is under it stands and looks up at whoever swims over; what lies deep is not seen */
  for (const f of G.foes) if (f.zone === ID && f.sinks) { const under = L - f.pos.y; f.under = under; f.gaze = under > 2 && p.wet > 1 && !f.dead ? p.pos : null; if (under > 2) f.woke = true; if (f.rig) f.rig.root.visible = f.rig.root.visible && under < 15; }
  if (!noPale()) palely(p, dt); for (const q of PIECES) { if (q.wet) q.wet(L, was, dt, t); if (q.ask) q.ask(p, dt); if (q.light) q.light(room.light); }
  heard(p, L, mv, into, pace, real); if (dt > 0) spray(p, L, mv, into, pace, dt);
  if (mv && !into && L < 4.6 && !gulped) { gulped = true; say('vault_gulp', { x: T.pools[0].x, y: 4, z: T.pools[0].z }, 1); } if (into) gulped = false;
  was = L;
  /* seen from under a roof the water has reached: the dark of it, closer */
  const sunk = p.wet > 1 && G.Zones[ID].tide.top(p.pos.x, p.pos.z) - p.waterY > 0.6;   /* (the last pool has a top of its own: Session 3656) */ room.light.fogD = sunk ? 0.09 : room.light.fogD;
}
const near = (p, L) => clamp(1 - Math.max(0, p.pos.y - L) / 34, 0, 1);
function heard(p, L, mv, into, pace, real) {
  if (!G.sound || !G.sound.hold) return; let dull = 1; for (const q of PIECES) if (q.hush) dull *= q.hush(); const inside = (p.pos.z > -90 ? 1 : clamp((p.pos.z + 157) / 67, 0, 1)) * dull;   /* (`hush`: behind a shut door it is faint, and has no edge to it) */ if (mv) G.sound.hold('tide', (0.25 + 0.75 * pace) * inside, near(p, L) * dull);
  /* the passage is heard from the floor when the hall is empty */
  runT -= real; if (L < T.FLOOR + 0.3 && runT <= 0) { runT = 1.7; if (p.pos.y < 20 && p.pos.z < T.pass.z1 + 8) say('vault_run', { x: 11.3, y: T.FLOOR + 1, z: clamp(p.pos.z + 6, T.R - 1, T.pass.z1) }, 0.9); }
  lift(p, L, mv && into, real);
  /* a bell hums to one who comes by it while the water is still */
  if (!mv) { let n = 0; for (const b of bells) n = Math.max(n, clamp(1 - (Math.hypot(b.at.x - p.pos.x, b.at.z - p.pos.z) - 1.5) / 9, 0, 1) * (Math.abs(b.at.y - p.pos.y) < 6 ? 1 : 0)); if (n > 0) G.sound.hold('bellhum', n * n, 1); }
  /* the falls that never stop */
  let d = 1e9; for (const s of spouts) if (!s.kind) d = Math.min(d, Math.hypot(s.x - p.pos.x, s.z - p.pos.z)); G.sound.hold('fallwater', 0.5 * inside / (1 + (d / 26) ** 2) + 0.05 * inside, clamp(1 - d / 40, 0, 1) * dull);
  dripT -= real; if (dripT <= 0) { dripT = !into ? 0.25 + Math.random() * (mv ? 0.5 : 1.2) : 2.5 + Math.random() * 4; const a = Math.random() * 6.28, r = 4 + Math.random() * 18; say('vault_drip', { x: p.pos.x + Math.sin(a) * r, y: p.pos.y + 2, z: p.pos.z + Math.cos(a) * r }, 0.25 + Math.random() * 0.4); }
}
/* THE VIEW LIFTS as the well begins to carry you, for its light is overhead: slowly, over some eight seconds, and is given back at the top. Any
   hand on it, by mouse or stick, and it is yours for the rest of that ride (Session 3630) */
let own = 0, seen = 0;   /* 0 no ride, 1 the view is ours, 2 the player's */
function lift(p, L, rising, dt) {
  const W = T.well, I = Input, inside = Math.hypot(p.pos.x - W.x, p.pos.z - W.z) < W.r && p.wet > 0.9 && !p.dead && !p.target, C = G.cam;
  if (!rising || !inside) { if (own === 1 && inside === false) own = 2; if (!rising) own = 0; if (own !== 1) return; }
  if (!own) { own = 1; seen = 0; } if (I.lookX || I.lookY || Math.abs(I.padLook[0]) + Math.abs(I.padLook[1]) > 0.05 || C.cut) own = 2;
  if (own !== 1 || !G.control) return; seen += dt;
  if (L < W.top - 17) C.pitch = damp(C.pitch, -0.92, 0.5 * clamp(seen / 3, 0, 1), dt); else C.pitch = damp(C.pitch, 0.06, 0.55, dt);
}
/* white where a fall meets the water, where you can see it */
function spray(p, L, mv, into, pace, dt) {
  sprayT -= dt; if (sprayT > 0) return; sprayT = 0.09; const S0 = G.fx.soft, y = Math.max(L, T.FLOOR) + 0.1, lit = 0.25 + 0.5 * DAY.k, c = G.camera.position;
  for (const s of spouts) { if (s.kind === 1 && (into || !mv || L > s.top - 1 || Math.random() > pace * 0.5)) continue; if (s.kind === 2 && (!into || !mv || Math.random() > pace * 0.6)) continue; if ((s.x - c.x) ** 2 + (s.z - c.z) ** 2 > 90 * 90) continue; const n = s.kind ? 1 : 9; for (let i = 0; i < n; i++) S0.emit(s.x + (Math.random() - 0.5) * s.w, y, s.z + (Math.random() - 0.5) * s.w * 0.6, (Math.random() - 0.5) * 2.4, 1 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4, 1.1 + (s.kind ? 0 : 1.1), s.kind ? 0.5 : 0.8, 0.62 * lit, 0.75 * lit, 0.72 * lit, 0.2, 3, 0.8, 1.4); }
}
/* the drowned dead, plain ones for now, in the plan's three, three and two on the floor; and two on the high gallery. ONE KNOCKED OFF THE
   GALLERY SINKS like the rest, does not drown, and walks the bottom until it goes home: nobody here floats but you */
const FOES = [
  ['a:0', -24, -28, 0.6], ['a:1', -29, -23.5, 1.1], ['a:2', -20.5, -22, 0.2], ['b:0', -21, 26, 0.4], ['b:1', -26, 30.5, 0.8], ['b:2', -19, 33, 0], ['c:0', 14.5, 57, 0.2], ['c:1', 9.4, 54.5, -0.2],
  ['g:0', -14.6, 80, Math.PI, 60], ['g:1', -12.2, 76.5, Math.PI, 60],
];
const wading = (hold) => { S.w.tide = { in: hold, at: -1e9 }; };
export const VAULTROOM = {
  id: ID, name: 'The Vault of the Tide', within: 'Within the Vault of the Tide',
  get door() { const o = VAULT.out; return { x: o[0], z: o[1], y: VAULT.sill, yaw: o[2] }; }, get spot() { return { x: VAULT.spot[0], z: VAULT.spot[1], r: 4.2 }; }, enter: 'Go in: the Vault of the Tide', exit: 'Go out to the lake', street: 'The Vault’s door',
  stand: [0, -154.6, Math.PI, 106], leave: { x: 0, z: -156, r: 1.8 }, wake: T.wake, air: 0, step: (x, z, y) => (G.Zones[ID].tide.top(x, z) > y + 0.05 ? 'step_water' : 'step_stone'),
  music: (fight) => (going() ? 'vault-drain' : fight ? null : 'vault-still'),
  zone: wireZone, build, tick, roof: PLAN.roof,
  light: { day: { amb: [0.4, 0.53, 0.58], ambI: 0.95, gnd: [0.09, 0.145, 0.175], fog: [0.022, 0.044, 0.056], fogD: 0.0042, key: [0.58, 0.86, 0.95], keyI: 0.9, dir: [0.12, 0.98, 0.06], rim: [0.03, 0.05, 0.046], fill: 0.2 }, night: { amb: [0.3, 0.4, 0.42], ambI: 0.6, gnd: [0.07, 0.11, 0.12], fog: [0.009, 0.017, 0.019], fogD: 0.0048, key: [0.3, 0.5, 0.55], keyI: 0.28, dir: [0.12, 0.98, 0.06], rim: [0.02, 0.034, 0.034], fill: 0.24 } },
  plan: [[-4, -157, 4, -64], [-46, -46, 46, 46], [T.pillars.x0, T.pillars.z0, T.pillars.x1, T.pillars.z1], [T.gallery.x0, 64, T.gallery.x1, T.gallery.z1], [T.well.x - 5, T.well.z - 5, T.well.x + 5, T.well.z + 5]],
  foes() { return [...(gone('dead') ? [] : FOES.map(([n, x, z, yaw, y]) => ({ id: 'vault:' + n, kind: 'dead', x, z, y: y || T.FLOOR, yaw, sinks: true, stay: true }))), ...PIECES.flatMap((p) => p.foes || [])].map((f) => ({ zone: ID, ...f })); },
  jumps: (kit) => Object.assign({}, ...PIECES.map((p) => (p.jumps ? p.jumps(kit) : {})), {
    'ironhaven-vault': { name: 'The Vault of the Tide: the first bell', what: 'the great round hall under the lake off Ironhaven, still plain stone, two thirds full of black water. The bell beside you moves the water: strike it with your weapon, shoot it, or press E, and in a little over a minute the hall is empty and you can walk down to its floor. Strike it again and the water comes back. Something pale is swimming far down', hour: 12, zone: ID, say: 'Strike the bell.', at: [2.4, -58.6, -2.35], y: 60, setup() { kit.blooded(); wading(true); resetPale(); } },
    'ironhaven-vault-well': { name: 'The Vault of the Tide: the ride up the well', what: 'at the foot of a dark well 58 metres deep, the water out of the hall. Strike the bell and the water comes back, and carries you up to the top in the dark', hour: 12, zone: ID, say: 'Strike the bell, and let the water carry you up.', at: [-9.2, 105.8, 0], y: 4, setup() { kit.blooded(); wading(false); resetPale(); } },
    'ironhaven-vault-bridge': { name: 'The Vault of the Tide: the high bridge', what: 'on the bridge across the top of the hall, held up by a marble giant, sixteen metres over the water. Step off: with the water in it is a dive and does no hurt. The great bell at the bridge’s end lets the water out, and then the same step kills', hour: 12, zone: ID, say: 'Step off the side.', at: [0, 6, 0], y: 74, setup() { kit.blooded(); wading(true); resetPale(); } },
  }),
};
export { bells };
