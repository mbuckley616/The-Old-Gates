// The roofed places of both regions, given to world/shelter.js (Session 3519). Each is read from its place's own
// exported numbers where it exports them; what a builder kept to itself (an eave's height, a porch's depth) is written
// here as the builder has it, and marked. A place's module is read as a whole (`import * as`), so that a name a later
// session takes away makes one roof fall back to its numbers here and never stops the game from loading.
/* A lean-to's roof is one slope: its volume is level, at the high side. An arch's is level at its crown: what is over
   its haunches is stone. A house that cannot be entered gives nothing (the rain inside a solid is not seen). */
import { heightAt } from './land.js';
import { shelter, Shelter } from './shelter.js';
import * as Layout from './layout.js';
import * as Mill from './mill.js';
import * as Aqueduct from './aqueduct.js';
import * as Woodcut from './woodcut.js';
import * as Wick from './hearthwick.js';
import * as Thorn from './thorngate.js';
import * as Grise from './portegrise.js';
import * as Grey from './greywatch.js';
import * as Droichead from './droichead.js';
import * as Lookout from './lookout.js';
import * as Camps from './woodcamps.js';
import * as Mere from './mere.js';
import * as Ruin from './gate2ruin.js';
import * as Lair from './lair.js';

/* a place in a building's own frame, in the world: the frame every builder uses (layout.js, `within`) */
const at = (h, lx, lz) => { const c = Math.cos(h.yaw || 0), s = Math.sin(h.yaw || 0); return [h.x + lx * c + lz * s, h.z - lx * s + lz * c]; };
/* a roof over part of a building: its middle and half sizes in the building's frame */
const over = (zone, id, kind, h, lx, lz, hx, hz, top, more) => { const [x, z] = at(h, lx, lz); return shelter({ id, zone, kind, x, z, yaw: h.yaw || 0, hx, hz, top, ...more }); };

Shelter.places('vale', () => {
  const Z = 'vale', S = Layout.SITES;
  /* Ashenmoor's houses with rooms, and the farm: thatch from the eaves (0.5 past the gables, 0.62 past front and back)
     to the ridge; walls 2.5 on a 0.42 base, the inn's 5.1 (build.js, `house`: its own numbers) */
  for (const h of Layout.HOUSES) {
    if (!h.room) continue;
    const gy = heightAt(h.x, h.z), d = h.d / 2;
    shelter({ id: 'house:' + h.id, zone: Z, kind: 'thatch', x: h.x, z: h.z, yaw: h.yaw, hx: h.w / 2 + 0.5, hz: d + 0.62, top: gy + 0.42 + (h.kind === 'inn' ? 5.1 : 2.5) - 0.12, rise: d * 1.1 + 0.45 });
    /* the forge's porch, boards on posts, 4.1 m out from its front wall; open on three sides */
    if (h.kind === 'forge') over(Z, 'forge-porch', 'wood', h, 0, -d - 2.05, h.w / 2, 2.05, gy + 3.3, { open: true });
  }
  /* the oratory: slate, its ridge along its length */
  const O = Layout.ORATORY; if (O) shelter({ id: 'oratory', zone: Z, kind: 'slate', x: O.x, z: O.z, yaw: O.yaw, hx: O.w / 2 + 0.35, hz: O.d / 2 + 0.3, top: heightAt(O.x, O.z) + 3.97, rise: 5.0, ridge: 'z' });
  /* cloth: the awning at Mira's door, Barnaby's stall, Corwin's wagon. Little room under any of them, but rain through
     cloth is seen */
  const mira = Layout.HOUSES.find((h) => h.id === 'mira'); if (mira) over(Z, 'mira-awning', 'canvas', mira, -mira.w / 2 * 0.55, -mira.d / 2 - 0.5, 1.0, 0.5, heightAt(mira.x, mira.z) + 2.72, { open: true });
  if (S.stall) over(Z, 'stall', 'canvas', S.stall, 0, -0.25, 1.8, 1.25, heightAt(S.stall.x, S.stall.z) + 2.45, { open: true });
  if (S.wagon) over(Z, 'wagon-awning', 'canvas', S.wagon, 0, 1.9, 1.6, 1.0, heightAt(S.wagon.x, S.wagon.z) + 2.5, { open: true });
  /* the hamlet's net shed: thatch on four posts */
  const shed = Layout.HAMLET && Layout.HAMLET.shed; if (shed) shelter({ id: 'net-shed', zone: Z, kind: 'thatch', x: shed.x, z: shed.z, yaw: shed.yaw, hx: 3.05, hz: 2.45, top: heightAt(shed.x, shed.z) + 2.35, rise: 1.3, open: true });
  /* the old windmill: round, so the square that fits inside its wall, to its boarded cap */
  const M = Mill.MILL; if (M) shelter({ id: 'mill', zone: Z, kind: 'wood', x: M.x, z: M.z, yaw: M.yaw, hx: 2.6, hz: 2.6, top: heightAt(M.x, M.z) + 10.6 });
  /* the woodcutters' lean-to of bark slabs */
  const L = Woodcut.WOODCUT && Woodcut.WOODCUT.shelter; if (L) shelter({ id: 'woodcut-lean-to', zone: Z, kind: 'wood', x: L.x, z: L.z, yaw: L.yaw, hx: L.w + 0.1, hz: L.d + 0.27, top: heightAt(L.x, L.z) + L.front, open: true });
  /* the broken aqueduct: under each length of it that still stands, to the crown of its arch (its channel is 1.3 deep) */
  const A = Aqueduct.AQUEDUCT;
  if (A && Aqueduct.aqueductTop) { const top = Aqueduct.aqueductTop() - 1.3; [[4, 7.7], [11.3, 15], [19, 30], [34, 36.5], [49, 60], [64, 66], [86.5, 90], [94, 96.5]].forEach(([a, b], i) => shelter({ id: 'aqueduct:' + i, zone: Z, kind: 'stone', x: A.x + (a + b) / 2, z: A.z, hx: (b - a) / 2, hz: 2.5, top, open: true })); }
  /* the North Door's recess: five arches of stone, each narrower and lower than the one before it, 30 m deep. Each to
     where its arch springs: over that it is drawn as open air between the rings */
  if (S.gate) for (let i = 0; i < 5; i++) { const a = 30 - 5.2 * i; shelter({ id: 'north-door:' + i, zone: Z, kind: 'stone', x: S.gate.x, z: -439 - 6 * i, hx: a * 0.6, hz: 3, top: 6.2 + 100 - 14 * i - 1.732 * a + a * 0.9, open: true }); }
});

Shelter.places('deepwood', () => {
  const Z = 'deepwood';
  /* ---- Hearthwick (world/hearthwick.js). Tile, which is heard as slate. The floors are the town's own, kept in AT
     as it is built */
  const AT = Wick.AT || {}, INN = Wick.INN || { x: 338, z: 372, yaw: Math.PI }, STABLE = Wick.STABLE || { x: 368.1, z: 365, yaw: Math.PI / 2 }, SMITHY = Wick.SMITHY || { x: 366, z: 403, yaw: 0 }, TRADER = Wick.TRADER || { x: 334, z: 402, yaw: 0 };
  const innF = AT.inn && AT.inn.F !== undefined ? AT.inn.F : heightAt(INN.x, INN.z) + 0.4, stF = AT.stable && AT.stable.F !== undefined ? AT.stable.F : heightAt(STABLE.x, STABLE.z) + 0.3;
  /* the inn, to its eaves (0.85 and 0.95 past its walls) and up to its ridge; the hood over its street door */
  shelter({ id: 'wick-inn', zone: Z, kind: 'slate', x: INN.x, z: INN.z, yaw: INN.yaw, hx: 9.85, hz: 6.45, top: innF + 5.34, rise: 7.05 });
  over(Z, 'wick-inn-hood', 'slate', INN, -1.55, -6.1, 1.15, 0.6, innF + 2.89, { open: true });
  /* the stable: its west side open on posts along its whole length */
  shelter({ id: 'wick-stable', zone: Z, kind: 'slate', x: STABLE.x, z: STABLE.z, yaw: STABLE.yaw, hx: 15, hz: 4.35, top: stF + 2.79, rise: 4.12, open: true });
  /* the smithy's forge, a lean-to on four posts on the street side of the house; the trader's pent over the counter */
  over(Z, 'wick-forge', 'slate', SMITHY, 0.75, -5.5, 4.15, 2.1, heightAt(SMITHY.x + 0.75, SMITHY.z - 5.5) + 3.75, { open: true });   /* on four posts since Session 3509 */
  over(Z, 'wick-pent', 'slate', TRADER, 1.9, -4.175, 1.85, 0.575, heightAt(TRADER.x + 1.9, TRADER.z - 4.2) + 2.9, { open: true });
  /* the market stall's canvas, the well's little roof and the field shelter in the paddock (their places are the
     builder's own numbers) */
  shelter({ id: 'wick-stall', zone: Z, kind: 'canvas', x: 342.473, z: 395.377, yaw: 0.12, hx: 1.7, hz: 1.175, top: heightAt(342.5, 395.6) + 2.4, open: true });
  shelter({ id: 'wick-well', zone: Z, kind: 'slate', x: 355.5, z: 361.5, hx: 1.5, hz: 0.95, top: heightAt(355.5, 361.5) + 2.72, rise: 1.0, open: true });
  shelter({ id: 'wick-field-shelter', zone: Z, kind: 'slate', x: 331, z: 329.125, hx: 2.9, hz: 1.825, top: heightAt(331, 329.1) + 2.75, open: true });

  /* ---- Thorngate (world/thorngate.js): its ground is level */
  const T = Thorn.THORN;
  if (T) {
    const L = T.level;
    shelter({ id: 'thorn-gate', zone: Z, kind: 'stone', x: T.gx, z: T.zn - 0.075, hx: 2.4, hz: 1.075, top: L + 3.9, open: true });
    shelter({ id: 'thorn-guardroom', zone: Z, kind: 'slate', x: (T.x0 + 0.3 + T.gx - 6.2) / 2, z: T.zn + 4.6, hx: 5.6, hz: 4.25, top: L + 2.6, rise: 3.04 });
    shelter({ id: 'thorn-barracks', zone: Z, kind: 'slate', x: T.x0 + 3.95, z: T.zn + 16.8, hx: 4.1, hz: 6.95, top: L + 2.5, rise: 2.93, ridge: 'z' });
    shelter({ id: 'thorn-stable', zone: Z, kind: 'thatch', x: T.x1 - 3.35, z: (T.zn + 19.4 + T.zs - 2.4) / 2, hx: 3.45, hz: 5.5, top: L + 3.76, open: true });
  }
  /* ---- La Porte Grise (world/portegrise.js): the store's lean-to and the stable in its yard, and the gate's arch */
  const P = Grise.GRISE;
  if (P && Grise.at) {
    const g = (id, kind, lx, lz, hx, hz, up, more) => { const [x, z] = Grise.at(lx, lz); shelter({ id, zone: Z, kind, x, z, yaw: P.yaw, hx, hz, top: P.level + up, open: true, ...more }); };
    g('grise-store', 'slate', 17.625, 15.45, 2.275, 6.05, 3.31);
    g('grise-stable', 'slate', 23.9, 39, 4.0, 6.5, 4.44);
    g('grise-gate', 'stone', 0, 0, 2.1, 3.2, 5.4);
  }
  /* ---- Greywatch (world/greywatch.js): the gatehouse's passage, the ruined tower's doorway and what is left of its roof */
  const W = Grey.GREY;
  if (W && Grey.greyAt) {
    const g = (id, u, w, hx, hz, up) => { const [x, z] = Grey.greyAt(u, w); shelter({ id, zone: Z, kind: 'stone', x, z, yaw: W.rot, hx, hz, top: W.y + up, open: true }); };
    g('grey-gatehouse', 0, 20.1, 1.7, 2.7, 4.1);
    g('grey-tower-door', 0, -5.1, 0.8, 0.6, 2.6);
    shelter({ id: 'grey-tower-roof', zone: Z, kind: 'stone', x: -314.48, z: -340.04, yaw: W.rot, hx: 1.4, hz: 3.3, top: W.y + 19.5, open: true });
  }
  /* ---- the Droichead (world/droichead.js): under its nine arches, to their crowns, and the two gate arches on its deck */
  const B = Droichead.bridgeAt && Droichead.bridgeAt();
  if (B) {
    shelter({ id: 'droichead-arches', zone: Z, kind: 'stone', x: B.x, z: B.z, yaw: B.yaw, hx: B.face, hz: 3.6, top: B.level + 10.4, open: true });
    for (const sd of [-1, 1]) { const [x, z] = B.at(sd * B.gate, 0); shelter({ id: 'droichead-gate:' + (sd < 0 ? 'n' : 's'), zone: Z, kind: 'stone', x, z, yaw: B.yaw, hx: 1.25, hz: 1.7, top: B.y + 5.2, floor: B.y - 0.5, open: true }); }
  }
  /* ---- the hunters' lookout (world/lookout.js): the thatched hide in the far tree, and the hide lean-to at its foot */
  const K = Lookout.LOOKOUT;
  if (K) {
    const gy = heightAt(K.x, K.z + 5.2);
    shelter({ id: 'lookout-hide', zone: Z, kind: 'thatch', x: K.x - 9.75, z: K.z - 13, hx: 1.75, hz: 3.5, top: gy + K.top + 2.16, rise: 1.0, ridge: 'z', floor: gy + K.top - 0.5, open: true });
    shelter({ id: 'lookout-lean-to', zone: Z, kind: 'canvas', x: K.x + 0.57, z: K.z - 7.64, yaw: -1.3708, hx: 1.75, hz: 1.245, top: heightAt(K.x + 0.4, K.z - 7.6) + 2.0, open: true });
  }
  /* ---- hides stretched on poles at the camps (world/woodcamps.js, world/mere.js) */
  const C = Camps.CAMPS && Camps.CAMPS.lookout; if (C) shelter({ id: 'camp-lean-to', zone: Z, kind: 'canvas', x: C.x + 5.72, z: C.z + 3.35, yaw: -1.2, hx: 1.65, hz: 1.175, top: heightAt(C.x + 5.6, C.z + 3.4) + 1.9, open: true });
  if (Mere.MERE) [[-289.66, -246.31, 0.5], [-280.11, -244.69, -0.75]].forEach(([x, z, yaw], i) => shelter({ id: 'mere-lean-to:' + i, zone: Z, kind: 'canvas', x, z, yaw, hx: 1.65, hz: 1.175, top: heightAt(x, z) + 1.9, open: true }));
  /* ---- the lesser gate's ruin (world/gate2ruin.js): three rings of stone over its door, each lower than the last */
  const R = Ruin.RUIN;
  if (R) { const base = heightAt(R.x, R.z - 5) + 0.25; R.rings.forEach((r, i) => shelter({ id: 'ruin-ring:' + i, zone: Z, kind: 'stone', x: R.x, z: R.z - 1.5 - R.step * i, hx: r * 0.8, hz: 1.5, top: base + r * 0.6, open: true })); }
  /* ---- the brow of rock over the mouth of the troll's lair (world/lair.js); the cave behind it is the dark's own */
  const D = Lair.LAIR; if (D) shelter({ id: 'lair-brow', zone: Z, kind: 'stone', x: D.x + 1.2, z: D.z, hx: 1.2, hz: 4, top: D.level + 5.1, open: true });
});
