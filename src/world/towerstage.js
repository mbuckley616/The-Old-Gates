// Who is at the round tower and at the old theatre (Session 3653; backlog 1.14, owed since Sessions 3637 and 3639):
// enemies the game already has, and each place played in its own way.
//   the round tower: three outlaws who keep it as a lookout. One with a bow stands on the last landing, twenty metres up in
//     the breach, and has the whole meadow under him. Under the wall he has no line, and the way to him is the stair
//     inside. The other two stand at the foot, and cannot follow anyone up the fallen stones to the door. Come up on
//     by the stair, he has an answer (actors/cornered.js; Session 3666); his bed, a jug and his arrows are up there with him.
//   the old theatre, by night: an audience. Five of the Uncleared kneel here and there in the tiers with their faces to the
//     stage. Whoever steps out on it on their feet is seen by the house, and it comes down to them, one after another.
//     Gone round by the wing and crouched, each can be come up on from the side it does not look to.
//     By day the seats are empty (Michael, 26 Dec 2026: "more of a nighttime thing honestly"; Session 3666): there are
//     the marks of knees in the dust at five of them, each with a little clay lamp, and one of the lamps has been left burning.
//   the broken caravan (Session 3694; owed since Session 3692): an ambush. Three outlaws have left it lying where it was
//     robbed, for whoever comes to see, and wait behind the wagons on the side away from the road: from the road, and from
//     the way down, there is nobody there. They hear and see little past the wagons. Come round one, or climb up into
//     view, and all three are on you at once. The one with a bow keeps
//     his place beyond the wool wain, with the fire and the top of the wool before him. Gone round by the south, crouched, they have their backs to you.
// The rows are the vale's, called in actors/foes.js (`table`): the tower's (`stageFoes`) the same at every hour, the
// theatre's (`theatreFoes`) read off the hour, so nothing of it is saved. Every place and number is a first guess.
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { flag, setFlag } from '../game/state.js';
import { Mesher, SURF } from './kit.js';
import { GLOWS } from './cavedark.js';
import { mergeGeos } from '../render/shared.js';
import { Keep } from './chapelkeep.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { band } from '../actors/band.js';
import { TOWER, towerAt, towerTreads, towerBase } from './roundtower.js';
import { THEATRE, theatreAt, theatreBase, rowTop, rowsIn } from './theatre.js';
import { CARAVAN, caravanAt } from './caravan.js';
import { place } from './valefour.js';


/* the tower's three: `bow`, how far round from the breach's middle he stands and how far
   out from the tower's (`hp`: his, half as much again as an archer's; Session 3666): on the broken wall's own lip, for from a step inside it the lip hid the meadow from him; `foot`, the
   two below as a bearing (from the door's) and a distance; `sight`, how far he sees, and how far they do */
export const LOOKOUT = { bow: [0.12, 2.75], hp: 64, foot: [[-0.5, 8, 'sword'], [0.62, 9.5, 'axe']], sight: [18, 11] };
/* the theatre's five: each a bearing about the round floor's middle (0 is up the slope, minus is north) and a row, from 0;
   the first carries what one who leads does. `hp`, `power`: between the ring fort's dead (23, 10) and the gate's (62, 11).
   `sight`: from the middle of the tiers to the stage and a step beyond it. `night`: from when to when they are there, dusk
   to before dawn. `by`: nobody this near sees them come or go: it waits until they have left. `glow`: how much of
   the gate's ember is left in them, to be made out by. `light`: how strong each lamp's is, and how far
   it reaches. `lamp`: how far along the row from each its clay lamp stands, and how far down it */
export const HOUSE = { seats: [[0.12, 1], [-0.62, 3], [0.5, 4], [-0.2, 6], [0.72, 1]], hp: 34, power: 10, sight: 17, stage: [-3.5, 0], night: [20, 5], by: 50, glow: 0.4, light: [0.065, 7], lamp: [0.5, -0.3] };

/* where its two baskets of coals stand, as u and v (Session 3770) */
const COALS = [[THEATRE.wall.uw - 1.1, 1.9], [-2.0, -11.5]];

band('roundtower', { zone: 'vale', at: [TOWER.x, TOWER.z], far: 55, horn: null });
/* nobody in the house can come at one who is up on the stage wall, or out over the slab: they let them go */
band('theatre', { zone: 'vale', at: [THEATRE.x, THEATRE.z], far: 48, horn: null, gap: 1.1,
  lost: (p) => Math.hypot(p.pos.x - THEATRE.x, p.pos.z - THEATRE.z) < 30 && p.grounded && p.pos.y > theatreBase() + 4.75 });

const seat = ([th, k]) => { const r = THEATRE.r0 + (k + 0.5) * THEATRE.row; return theatreAt(Math.cos(th) * r, Math.sin(th) * r); };
export function stageFoes() {
  const T = [], A = LOOKOUT, top = towerBase() + towerTreads().at(-1).y;
  { const [x, z] = towerAt(TOWER.a0 + A.bow[0], A.bow[1]); T.push({ id: 'roundtower:0', kind: 'archer', x, z, y: Zones.vale.groundAt(x, z, top + 0.6), yaw: Math.atan2(-Math.cos(TOWER.a0), -Math.sin(TOWER.a0)), sight: A.sight[0], hp: A.hp, stay: true, post: true, band: 'roundtower' }); }
  A.foot.forEach(([a, r, weapon], i) => { const [x, z] = towerAt(TOWER.a0 + a, r); T.push({ id: 'roundtower:' + (i + 1), kind: 'bandit', x, z, yaw: Math.atan2(-(x - TOWER.x), -(z - TOWER.z)), shield: !i, weapon, sight: A.sight[1], lead: !i, stay: true, band: 'roundtower' }); });
  return T;
}
/* the caravan's three, each a place from the dead fire and the point it faces. `sight`: how far they look;
   `gap`: how soon one comes after another, which is what makes it an ambush */
export const AMBUSH = { at: [[0.5, -1.5, 'sword', [0.5, -8]], [8.4, 5.4, 'bow', [4.4, -4]], [-1.4, -1.5, 'axe', [-6, -6]]], sight: 9, gap: 0.3 };
band('caravan', { zone: 'vale', at: [CARAVAN.x, CARAVAN.z], far: 50, horn: null, gap: AMBUSH.gap });
export function caravanFoes() {
  return AMBUSH.at.map(([dx, dz, weapon, [tx, tz]], i) => { const [x, z] = caravanAt(dx, dz), bow = weapon === 'bow'; return { id: 'caravan:' + i, kind: bow ? 'archer' : 'bandit', x, z, yaw: Math.atan2(-(tx - dx), -(tz - dz)), shield: !i, weapon: bow ? undefined : weapon, sight: AMBUSH.sight, lead: !i, stay: true, post: bow, band: 'caravan' }; });
}
export const theatreNight = (hour) => hour >= HOUSE.night[0] || hour < HOUSE.night[1];
export function theatreFoes(hour) {
  const T = [], F = theatreBase(), [sx, sz] = theatreAt(...HOUSE.stage);
  /* all of the vale's made anew (a load, a rest): the hour says. Else they are as they are, until `Audience` changes it */
  if (Audience.on === null || !G.foes.length) Audience.on = theatreNight(hour);
  if (!Audience.on) return T;
  HOUSE.seats.forEach((q, i) => { const [x, z] = seat(q); T.push({ id: 'theatre:' + i, kind: 'dead', family: 'grave', x, z, y: F + rowTop(q[1]), yaw: Math.atan2(-(sx - x), -(sz - z)), hp: HOUSE.hp, power: HOUSE.power, glow: HOUSE.glow, sight: HOUSE.sight, lead: !i, stay: true, band: 'theatre' }); });
  return T;
}

/* dusk seats them and the hour before dawn takes them (each frame, main.js). `spawn` is `spawnFoes` (actors/foes.js) */
let FLAMES = null, LAMPS = [], DOOR = null;
export const Audience = {
  on: null,
  update(hour, spawn) {
    if (!G.started || G.region !== 'vale') { this.on = null; return; }
    const h = theatreNight(hour), p = G.player; if (this.on === null) this.on = h;
    if (FLAMES && FLAMES.visible !== this.on) { FLAMES.visible = this.on; for (const l of LAMPS) l.zone = this.on ? 'vale' : ''; }
    if (DOOR && p) DOOR.zone = this.on && p.pos.x < THEATRE.x + THEATRE.wall.ue ? 'vale' : '';   /* the coals before the door light nothing through the wall */
    if (h === this.on || (p && Math.hypot(p.pos.x - THEATRE.x, p.pos.z - THEATRE.z) < HOUSE.by)) return;
    this.on = h; if (h) spawn(true); else Keep.clear('theatre:');
  },
};

/* what there is to see of them at any hour (world/build.js): where each of the audience kneels, its marks in the dust, the lamp;
   and on the tower, what the archer sleeps on, drinks from and shoots. All of it flat or against the wall: none of it is solid */
export function dressStage(scene, out) {
  const M = new Mesher(3666), R = rng('towerstage'), F = theatreBase(), [sx, sz] = theatreAt(...HOUSE.stage);
  const oval = (x, y, z, rx, rz) => { for (let i = 0, n = 10; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; M.tri([x, y, z], [x + Math.cos(b) * rx, y, z + Math.sin(b) * rz], [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]); } };
  /* a little clay lamp by each: all of them lit by night, and by day the first alone, left burning. The flame stands on the lamp's lip */
  const [la, lb] = HOUSE.lamp, flames = [], pool = [], shade = [];
  LAMPS = [];
  HOUSE.seats.forEach((q, i) => {   /* (in each one's own terms: -z is the way it faces) */
    const [x, z] = seat(q); M.at(x, F + rowTop(q[1]), z, Math.atan2(-(sx - x), -(sz - z)));
    M.ink(0x928876, SURF.block, 0.05); oval(0, 0.007, 0.1, 0.34, 0.4); oval(0.12, 0.009, 0.26, 0.26, 0.3);
    M.ink(0x4f483e, SURF.plain, 0.05); for (const s of [-1, 1]) { oval(s * 0.15, 0.013, -0.1 + R.range(-0.03, 0.03), 0.07, 0.1); oval(s * 0.16, 0.013, 0.34 + R.range(-0.04, 0.04), 0.03, 0.11); }
    M.ink(0x9a5f3e, SURF.plain, 0.05).drum(la, 0, lb, 0.055, 0.075, 0.045, 9, false, 0.9).drum(la, 0.045, lb, 0.075, 0.03, 0.02, 9, true, 0.9).box(la, 0.045, lb - 0.085, 0.022, 0.014, 0.04, 0, 1);
    const at = new THREE.Vector3(la, 0.09, lb - 0.115).applyMatrix4(M.m), g = new THREE.SphereGeometry(0.017, 6, 6); g.scale(1, 2.3, 1); g.translate(at.x, at.y, at.z); flames.push(g);
    /* its glow is small and hangs clear of the stone, which cut a larger one off in a line. What it lights: the nearest
       three to whoever is about are real lights (GLOWS), and all five have a pool of it laid on the seat, spread thin to nothing */
    const l = { x: at.x, y: at.y + 0.1, z: at.z, lit: 0.7, size: 0.36 }, o = { zone: '', x: at.x, y: at.y - 0.12, z: at.z, glow: true, r: HOUSE.light[0], reach: HOUSE.light[1], color: [1.0, 0.56, 0.22] }; out.lamps.push(l); GLOWS.push(o); LAMPS.push(o); if (i) LAMPS.push(l);
    for (let a = 0; a < 16; a++) for (let b = 0; b < 5; b++) { const c = [[a, b], [a, b + 1], [a + 1, b + 1], [a + 1, b]].map(([m, n]) => { const t = m / 16 * Math.PI * 2, r = n / 5 * 0.72; return [new THREE.Vector3(la + Math.cos(t) * r, 0.02, Math.max(-0.7, lb - 0.115 + Math.sin(t) * r)).applyMatrix4(M.m), (1 - n / 5) ** 2]; }); for (const k of [0, 2, 1, 0, 3, 2]) { pool.push(...c[k][0].toArray()); shade.push(0.2 * c[k][1], 0.1 * c[k][1], 0.035 * c[k][1]); } }
  });
  { const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, 0.42) }), one = new THREE.Mesh(flames[0], mat); FLAMES = new THREE.Mesh(mergeGeos(flames.slice(1)), mat); one.name = FLAMES.name = 'theatre lamps'; FLAMES.visible = false; scene.add(one, FLAMES);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pool, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    const lit = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); lit.name = 'theatre lamplight'; FLAMES.add(lit);
    /* two iron baskets of coals, kept by whoever keeps the lamps and lit with them: one before the middle door, on the side one comes
       from, and one at the stage's dark end. The place was so black by night that one saw neither the doors nor the stage (Session 3770) */
    const coals = []; for (const [u, v] of COALS) {
      const [x, z] = theatreAt(u, v), y = u > THEATRE.stage.u0 && u < THEATRE.stage.u1 ? F + THEATRE.stage.h : heightAt(x, z);
      M.at(x, y, z, v).ink(0x2c2a2a, SURF.plain, 0.06); for (let i = 0; i < 3; i++) { const a = i * 2.094, c = Math.cos(a), s = Math.sin(a); M.box(c * 0.2, 0.38, s * 0.2, 0.022, 0.4, 0.022); }
      M.drum(0, 0.36, 0, 0.21, 0.21, 0.03, 9, false).drum(0, 0.7, 0, 0.2, 0.33, 0.2, 9, false).drum(0, 0.7, 0, 0.2, 0.2, 0.02, 9, true).ink(0x1d1a19, SURF.stone, 0.2).drum(0, 0.72, 0, 0.2, 0.27, 0.13, 9, true);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.02 + 0.024 * i, c = new THREE.DodecahedronGeometry(0.05 + 0.012 * (i % 3), 0); c.scale(1, 0.7, 1); c.translate(x + Math.cos(a) * d, y + 0.875 + (i % 2) * 0.02, z + Math.sin(a) * d); coals.push(c); }
      Zones.vale.circle(x, z, 0.3, y - 1, y + 0.9);
      const l = { x, y: y + 1.05, z, lit: 0.5, size: 1.1, zone: '' }, o = { zone: '', x, y: y + 0.75, z, glow: true, r: 0.42, reach: 15, color: [1.0, 0.46, 0.16] }; out.lamps.push(l); GLOWS.push(o); LAMPS.push(o, l); if (u < THEATRE.wall.uw) DOOR = o;
    }
    const bed = new THREE.Mesh(mergeGeos(coals), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.42, 0.09) })); bed.name = 'theatre coals'; FLAMES.add(bed); }
  { const y = towerBase() + towerTreads().at(-1).y, on = (da, r, up = 0) => { const a = TOWER.a0 + da, [x, z] = towerAt(a, r); return M.at(x, y + up, z, -a + Math.PI / 2); };
    /* the bed: a hide on straw along the wall, a blanket thrown back off it, a rolled one at its head */
    on(1.2, 1.95); M.ink(0x8f7b4c, SURF.cloth, 0.14).box(0, 0.03, 0, 0.84, 0.035, 0.34, 0, 0.94); M.ink(0x6b4f34, SURF.cloth, 0.1).box(0.05, 0.075, 0, 0.74, 0.014, 0.28, 0.03, 0.98); M.ink(0x59624a, SURF.cloth, 0.08).box(0.36, 0.1, 0.03, 0.4, 0.022, 0.31, 0.12, 0.96);
    on(1.2, 1.95); M.m.multiply(new THREE.Matrix4().makeTranslation(-0.66, 0.15, -0.26).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); M.ink(0x59624a, SURF.cloth, 0.08).drum(0, 0, 0, 0.09, 0.09, 0.52, 9, true, 0.95);
    on(0.86, 2.12); M.ink(0x8a5a3c, SURF.plain, 0.06).drum(0, 0, 0, 0.06, 0.1, 0.1, 9, false, 0.85).drum(0, 0.1, 0, 0.1, 0.04, 0.09, 9, false, 0.95).drum(0, 0.19, 0, 0.04, 0.05, 0.05, 9, true, 1);
    /* a basket of arrows, on their points */
    on(-0.3, 2.08); M.ink(0x7a6242, SURF.cloth, 0.12).drum(0, 0, 0, 0.1, 0.13, 0.34, 9, true, 0.8);
    for (let i = 0; i < 9; i++) { const u = R.range(-0.07, 0.07), v = R.range(-0.07, 0.07), h = R.range(0.6, 0.72); M.ink(0x9b8258, SURF.wood, 0.06).box(u, h / 2 + 0.05, v, 0.007, h / 2, 0.007, 0, 1); M.ink(i % 3 ? 0xb9b1a0 : 0x7d3a2c, SURF.cloth, 0.06).box(u, h - 0.02, v, 0.022, 0.06, 0.003, i, 1).box(u, h - 0.02, v, 0.003, 0.06, 0.022, i, 1); } }
  M.m.identity(); const mesh = M.mesh('towerstage'); scene.add(mesh); return mesh;
}

/* His bow is the climb's: the first time he falls, however he does, it is left lying on the landing by where he stood (over and
   above what any archer carries, which falls with him), and it lies there until somebody comes up for it. Once in a world */
G.on('death', (f) => {
  if (f.id !== 'roundtower:0' || flag('towerbow')) return;
  setFlag('towerbow'); const b = f.corner && f.corner.bow, [x, z] = b ? [b.position.x, b.position.z] : towerAt(TOWER.a0 + LOOKOUT.bow[0], 1.6), y = towerBase() + towerTreads().at(-1).y; if (b) b.visible = false;
  G.emit('spill', 'roundtower:bow', { x, y, z, zone: 'vale', loot: [['hunting_bow', 1]], wait: 0.4 });
});

/* the way about the theatre for one with stone between it and its mark (world/valefour.js, `via`): the round floor, the
   step, the stage, and the tiers in five lines up from the floor */
place('theatre', { x: THEATRE.x, z: THEATRE.z, r: 27, at: () => {
  const F = theatreBase(), P = THEATRE, o = [], put = (u, v, y) => { const [x, z] = theatreAt(u, v); o.push([x, z, F + y]); };
  for (const [u, v] of [[0.4, 0], [0.4, -5], [0.4, 5], [4.5, 0], [3.5, -4.5], [3.5, 4.5]]) put(u, v, 0);
  put(P.stage.u1 + 0.4, 0, P.stage.h / 2);
  for (const v of [-12, -6, 0, 6, 12]) put(-2.6, v, P.stage.h);
  for (const th of [-1.4, -0.95, -0.45, 0.05, 0.5, 0.8]) for (const k of [0, 3, 6, 9]) { const s = Math.floor((th + Math.PI / 2) / Math.PI * P.sectors); if (k >= rowsIn(s)) continue; const [x, z] = seat([th, k]); o.push([x, z, F + rowTop(k)]); }
  return o;
} });
