// The wind in the Old Gate (Session 3490). Michael, 23 Dec 2026: "am I right in thinking that the main gate in the
// starting area should be the Gaoth gate, for Wind? All of the powers we've built so far really align with speed /
// swiftness / flying. Should the gate be designed/built to match that style?" and "treat the main gate ... as the wind
// gate from here on!" Its hall (world/oldgate.js, Session 3446) was silent and its air was still. Here the wind is:
//
//   heard    one bed of the ambience, `gale` (core/gale.js): low and wide on the floor, higher and thinner on the
//            bridges, a gust that crosses the hall from one wall to the other every dozen seconds and is heard to
//            cross, a whistle at the passage's mouth and under the viaduct's arches; and the hall answers every
//            footstep and blow in a long echo (`hall`, a third kind of place under rock: world/under.js);
//   seen     ribbons of dust in one mesh (fx/gatewind.js): up and round inside each column of rising air, along the
//            floor to its foot, and across the hall with each gust; the cloths 3446 hung lean as a gust passes them
//            (`sway`, which oldgate.js adds to their own stir), and so does the cloak of whoever stands in it (`uWind`);
//   ridden   three columns of rising air (`GATE_LIFTS`, which game/lifts.js takes into its list: a column in a room
//            has its `base` given, since no land answers for it), each over a ring cut in the stone.
//
// The columns, and what riding one passes. The stairs are the way for everyone, and each column only lifts a glider
// between two places the stairs already join:
//   the rise    on the east of the floor, which is off the way and where one of the dead and a Wraith stand: from
//               the floor to over the great viaduct beside the east tower. It passes the climb's three flights and
//               the one of the dead on their first landing; the Wraith that keeps the east tower is 17 m from where
//               a rider comes down;
//   the span    over the middle of the great viaduct, where one of the dead stands: it begins at the deck (nobody is
//               lifted from the floor under it, or from the ledge), and carries to 30 m over it, from where the hung
//               bridge and the north-west tower are a glide. It passes the spire's stair. A glide from the viaduct's
//               rail already reached the apron before this was built; the span adds height, not a place;
//   the vault   over the broken end of the old way, under a shaft in the roof: it begins 24 m over the ledge, so
//               only one who is already as high as the spire's head (or at the span's top) is in it, and it goes up
//               into the vault, to 4 m under the roof. For the joy of it: from there everything is downhill.
// No door is passed (the vault's is on the floor, behind its lock; the short bridge is let down from the apron alone),
// and the keeper is in his own ground beyond the north wall, which every way enters by the apron. One who lets go at a
// column's head falls as far as from any bridge here, and dies of it.
// The numbers of the hall are oldgate.js's, written here again because that file reads this one. All first guesses.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { glowMesher, glowMesh, GLOW_U } from './glow.js';
import { under } from './under.js';
import { buildAir, lightAir } from '../fx/gatewind.js';
import { tuneGale } from '../core/gale.js';
import { SECRET_FEEDS, crackHeard, secretIn, stirSecret } from './gatesecret.js';   /* the thread that is drawn off, and the whistle at the crack (Session 3521) */

const FL = -46, TOP = 66, CX = 52, ZS = -56, ZN = -196, DECK = 12, HIGH = 28, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* `room`: game/lifts.js draws nothing for it (this file does); `air`: no ring in the grass; `seen`: how far under its
   foot its ribbons begin, for one that begins in the air; `rise` and `core`: its own pace and how much of its width has
   it (a hall's air comes up a shaft: it is faster than a hillside's and holds to its edge); `hold`: it draws a glider
   toward its middle (game/lifts.js, `liftHold`), since a hall has no room for a column a glide can circle in unaided */
export const GATE_LIFTS = [
  { id: 'gate:rise', zone: 'gate', room: true, air: true, x: 28, z: -122, r: 13, base: FL, tall: 70, rise: 20, core: 0.9, hold: 14, name: 'the rise' },
  { id: 'gate:span', zone: 'gate', room: true, air: true, x: 2, z: -101, r: 16, base: DECK, tall: 32, rise: 14, core: 0.85, hold: 12, seen: 16, name: 'the span' },
  { id: 'gate:vault', zone: 'gate', room: true, air: true, x: 0, z: -78, r: 17, base: 24, tall: 38, rise: 14, core: 0.85, hold: 12, seen: 12, name: 'the vault' },
];
/* where the two jump-ins stand: [x, z, yaw] */
export const WIND_AT = { floor: [27, -141, Math.PI], top: [22.5, -103, Math.PI / 2] };

// ---- the gust: read off the clock, so what is heard, what is seen and what leans are one gust
/* (four seconds from wall to wall, and then a long rest; it took eight and a half, every thirteen, until Session 3831) */
export const GUST = { every: 21, cross: 4.2, wide: 24, reach: 80 };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/* what the hall's waking does to it (world/gateawake.js, Session 3831): `k` the gusts, `bed` how much of the wind is heard, `blow` the one great gust where you stand, `warm` */
export const HOLD = { k: 1, bed: 1, blow: 0, warm: 0, dx: 0, dz: 0, gale: null /* the Leviathan's, while it blows: { x, z, k } (actors/leviathan-wind.js; Session 3968) */ };
const _g = { x: 0, k: 0, wide: GUST.wide, way: 1 };
export function gust(t) {
  const n = Math.floor(t / GUST.every), u = (t - n * GUST.every) / GUST.cross, way = hash(n) < 0.5 ? -1 : 1;
  _g.way = way; _g.x = way * GUST.reach * (2 * Math.min(u, 1) - 1); _g.k = u < 1 ? (0.72 + 0.28 * hash(n + 0.5)) * Math.sin(Math.PI * u) ** 0.5 : 0; _g.k *= HOLD.k;
  return _g;
}
/* how hard it blows at a place across the hall, 0 to 1 */
export const gustAt = (g, x) => { const d = (x - g.x) / g.wide; return g.k * Math.exp(-d * d); };
/* how far a cloth hung at x leans with it, radians (oldgate.js) */
export const sway = (t, x) => { const g = gust(t); return g.way * gustAt(g, x) * 0.22 + (HOLD.gale ? HOLD.gale.k * (0.3 * HOLD.gale.x + 0.12 * Math.sin(t * 9 + x)) : 0); };

/* how far inside the hall a place is: 0 at the passage's mouth and at the keeper's door, 1 a few strides in */
export function hallIn(x, y, z) {
  if (z > ZS) return secretIn(x, y, z);   /* (the chamber in the south wall keeps a little of it by its crack: world/gatesecret.js) */
  if (x < -CX || x > CX || z < ZN) return 0;
  if (Math.abs(x) > 16) return 1;         /* the two thresholds are in the middle of their walls; along the rest of a wall the hall is the hall (Session 3521) */
  return clamp(Math.min(ZS - z, z - ZN) / 7, 0, 1);
}
under({ id: 'oldgate-hall', zone: 'gate', kind: 'hall', size: 60, box: [-CX, CX, ZN, ZS], at: (x, y, z) => { const k = hallIn(x, y, z); return k > 0 ? { k } : null; } });

/* how much of the hall's wind the mix asks for (game/play.js): less of it while a fight is on, so it sits under one */
export function galeHeard(p) {
  const k = hallIn(p.pos.x, p.pos.y, p.pos.z); if (k <= 0) return 0;
  const fight = G.boss || G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === 'gate' && f.dist(p) < 30);
  return k * (fight ? 0.5 : 0.85) * HOLD.bed;
}
/* what the bed is told (core/gale.js): the listener's height, the gust where they stand and the side its front is on,
   and how near a narrow place is */
const _h = { high: 0, gust: 0, pan: 0, whistle: 0, pitch: 1 };
function heard(p, cam, yaw, g) {
  const x = p.pos.x, y = p.pos.y, z = p.pos.z;
  _h.high = clamp((y - FL) / (HIGH - FL), 0, 1);
  { const d = (x - g.x) / (g.wide * 1.35); _h.gust = Math.max(g.k * (0.22 + 0.78 * Math.exp(-d * d)), HOLD.blow, HOLD.gale ? HOLD.gale.k : 0); }   /* (heard wider than it is felt, and a little of it from wall to wall, on the side it is on: it crosses in half the time it did, and was over in a second; Session 3831) */ _h.warm = HOLD.warm;
  _h.pan = g.k > 0 ? clamp((g.x - cam.position.x) * Math.cos(yaw) / 30, -1, 1) : 0;
  if (HOLD.k < 1) { _h.whistle = 0; _h.pitch = 1; return _h; }
  const mouth = 1 - Math.hypot(x, y - 1.5, z - ZS) / 20, arch = x > -24 && x < 42 && y < DECK + 1 ? 0.8 * (1 - Math.hypot(z + 103, Math.max(0, -6 - y) * 0.35) / 13) : 0;
  const crack = crackHeard(x, y, z);   /* through the crack it is thinner and higher, so it is told from the mouth's (Session 3521) */
  _h.whistle = clamp(Math.max(mouth, arch, crack), 0, 1); _h.pitch = crack > Math.max(mouth, arch) ? 1.45 : 1;
  return _h;
}

// ---- what is built: the rings in the stone, and the air's one mesh
let air = null, blown = false, tuneT = 0, acc = 0;
/* a ring cut in a floor at y: a band of pale stone, the gate's marks round it, and a grating in its middle. Flat: it is
   drawn, and walked over */
function ring(M, x, y, z, R, grate, W) {
  const n = Math.max(16, Math.round(R * 4));
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU, c = Math.cos(a), s = Math.sin(a);
    M.ink(i % 2 ? 0x9aa0ac : 0x7c828e, SURF.slab, 0.04).box(x + c * R, y + 0.02, z + s * R, R * Math.tan(Math.PI / n) * 0.96, 0.02, 0.28, Math.PI / 2 - a, 1);
    if (i % 4 === 1) W.glow(1, true).box(x + c * (R - 0.62), y + 0.025, z + s * (R - 0.62), R * Math.tan(Math.PI / n) * 0.5, 0.015, 0.05, Math.PI / 2 - a, 1);
  }
  if (!grate) return;
  M.ink(0x15161a, SURF.slab, 0.02).drum(x, y, z, grate, grate, 0.03, 16, true);
  for (let i = -3; i <= 3; i++) { const hx = Math.sqrt(Math.max(0.01, grate * grate - (i * grate / 3.6) ** 2)) * 0.98; M.ink(0x5a5e68, SURF.slab, 0.05).box(x, y + 0.045, z + i * grate / 3.6, hx, 0.02, 0.07, 0, 1); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; M.ink(0x6c717c, SURF.slab, 0.04).box(x + Math.cos(a) * (grate + 0.2), y + 0.03, z + Math.sin(a) * (grate + 0.2), (grate + 0.2) * Math.tan(Math.PI / 16), 0.03, 0.2, Math.PI / 2 - a, 1); }
}
/* called by oldgate.js as it builds, with the nave's own group */
export function buildGateWind(group) {
  const [A, B, C] = GATE_LIFTS, M = new Mesher(3490), W = glowMesher(3491); M.at(0, 0, 0);   /* (W: the rings' marks, in the gate's own light: world/glow.js, Session 3514) */
  ring(M, A.x, FL, A.z, 9, 3.2, W);                       /* the rise: a great grating in the floor, and its ring */
  ring(M, B.x, DECK, -103, 3.3, 0, W); ring(M, B.x, FL, B.z, 7, 2.4, W);   /* the span: a ring on the viaduct's deck, and the shaft's mouth under it */
  ring(M, C.x, 0, -81, 4.2, 0, W); ring(M, C.x, FL, C.z, 8, 2.8, W);       /* the vault: a ring on the stub of the old way, and one on the floor */
  const marks = M.mesh('gate:wind-rings'); marks.castShadow = false; group.add(marks); group.add(glowMesh(W, 'gate:wind-rings-glow'));
  const feeds = [
    [[-34, FL + 1.2, -150], [A.x - 9, FL + 1.6, A.z - 2]], [[44, FL + 1.2, -72], [A.x + 2, FL + 1.6, A.z + 9]],   /* along the floor to the rise */
    [[4, -34, -140], [B.x, 4, -108]],                  /* up under the viaduct's arches to the span */
    [[0, 2.5, ZS + 1], [C.x, 18, C.z + 4]],            /* out of the passage's mouth and up into the vault's */
    ...SECRET_FEEDS,                                   /* and a thread drawn off the vault's head (world/gatesecret.js) */
  ];
  air = buildAir(GATE_LIFTS, feeds, { x0: -CX + 2, x1: CX - 2, z0: ZN + 8, z1: ZS - 8, lo: -30, hi: 44 });
  group.add(air);
  return air;
}

const calm = () => { if (blown) { U.uWind.value.set(0.8, 0.6, 1); blown = false; } };
export const GateWind = {
  lifts: GATE_LIFTS, gust, get mesh() { return air; },
  /* each frame (main.js): the gust, the cloak, the bed's tune, and grit going up the columns */
  update(dt, cam, fx) {
    G.apron?.tick();   /* the platform's railing, and what of it is in the air (world/gateapron.js; Session 4003) */
    const p = G.player;
    if (G.zone !== 'gate' || !p) { calm(); GLOW_U.uGlowGust.value.y = 0; return; }
    const g = gust(G.t), here = hallIn(p.pos.x, p.pos.y, p.pos.z);
    GLOW_U.uGlowGust.value.set(g.x, g.k, g.wide, g.way);   /* what glows with the gate's magic is brightest where the air moves (world/glow.js) */
    if (air && !G.noDraw) lightAir(air, G.renderer, g);
    /* the cloak, and any cloth of the kit's own, take the wind the vale's grass takes (`uWind`): its way and its strength */
    if (here > 0) { U.uWind.value.set(g.way * 0.9, 0.35, 0.9 + 2.2 * gustAt(g, p.pos.x) * here); if (HOLD.gale) { const w = HOLD.gale; U.uWind.value.set(w.x, w.z, 1 + 8 * w.k); } blown = true; } else calm();
    tuneT -= dt; if (tuneT <= 0 && here > 0) { tuneT = 0.1; tuneGale(heard(p, cam, G.cam ? G.cam.yaw : 0, g)); }
    if (!fx || G.noDraw || dt <= 0) return;
    stirSecret(dt, cam, fx);
    acc = Math.min(acc + dt, 0.1); let ticks = 0; while (acc > 1 / 30) { acc -= 1 / 30; ticks++; }
    const cp = cam.position;
    for (const l of GATE_LIFTS) {
      if (Math.hypot(cp.x - l.x, cp.z - l.z) > 90) continue;
      for (let k = ticks * 4; k > 0; k--) {
        const a = Math.random() * TAU, d = l.r * (0.1 + 0.8 * Math.sqrt(Math.random())), s = Math.sin(a), c = Math.cos(a), round = 2.5 + 2 * d / l.r;
        fx.soft.emit(l.x + c * d, l.base - (l.seen || 0) + 0.3 + Math.random() ** 1.6 * (l.tall + (l.seen || 0) - 10), l.z + s * d, -s * round, l.rise * (0.5 + 0.4 * (1 - d / l.r)), c * round, 1.4 + Math.random(), 0.03 + Math.random() * 0.035, 0.9, 0.92, 0.95, 0.5, 0, 0.1);
      }
    }
  },
};
G.GateWind = GateWind;
