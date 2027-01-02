/* global THREE */
// The duelling court (Session 4056; backlog 1.14, owed to places since Session 3925). Michael, 28 Dec 2026, on the outlaws'
// bouts at the vale's tiltyard: "Maybe somewhere else in the game we can repeat this but with 3 duelists." This is that place,
// in the close old wood at the Deepwood's north, at (−220, −915), where nothing stood within eighty metres: a walled court of
// grey stone that was a school of the sword once, roofless now but for a walk along its north wall. Its middle is a round of
// flags with the old masters' circle cut into it, a ring and the lines across it that the feet keep to, worn pale. Along the
// north wall a walk under a lean-to roof on columns, where the ones whose turn it is not stand and look on; along the west wall
// the racks the blades stood in, rusted; a hacked post to strike at; benches inside the gate. The way in is the gate in the south
// wall, or the breach in the east. Three Duelists hold bouts in it (Session 4156; `SCHOOL`, below).
// The way up is the ruin: in the north-east corner the walk's roof has come down at its end into a slope of rubble, which is
// walked up onto the roof; along the roof west, where a stretch of it and of the wall behind it has fallen in (a running jump;
// a walking one drops you into the walk, three metres, unhurt); then the door high in the corner tower's side, into its loft
// and the chest. The tower's ground door is choked with fallen stone. Its name is a draft, and every number a first guess.
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { rng, smooth } from '../core/util.js';
import { G } from '../game/ctx.js';
import { boutsOf } from './fieldkeep.js';   /* the tiltyard's bouts, which are held here as they are there */
import { vary } from '../actors/duelist.js';

const TAU = Math.PI * 2;
/* The court's own frame: + x east, + z south, turned by `yaw`. `R`: how far its ground is dead level, `out`: where the land is its
   own again. `h`, `t`: the walls' half size to their outer face, their height and thickness. `gate` the south wall's gap (half),
   `breach` the east wall's (z from, to; what is left of it). `walk`: the roofed walk along the north wall, its front `front`, its
   roof's height at the front and at the wall, and the stretch fallen in (`gap`, x); the north wall broken behind it to `brk` (x and
   the height left). `ramp`: the rubble up onto it, x from and to, and the z where it meets the ground. `tower`: the north-west
   tower's inner corner, its height, its loft's floor, the door into it from the roof (z from, to). `round`: the circle's middle and
   radius. `from`: where the jump-in stands; `chest` in the loft */
export const COURT = {
  id: 'duelcourt', x: -220, z: -915, yaw: 0.12, R: 25, out: 42, name: 'The Sword Court',
  h: 15, t: 1.0, H: 4.2,
  gate: 1.8, breach: [-2, 4, 0.35],
  walk: { front: -10.2, yF: 3.4, yW: 4.2, gap: [-2.0, 1.2], brk: [-2.3, 1.5, 1.0], cols: [-7, -3, 1, 5, 9] },
  ramp: { x: [10.4, 14], foot: -1.4 },
  tower: { in: -9, top: 9.4, loft: 4.35, door: [-13.3, -11.7] },
  round: { x: 0, z: 2.5, r: 7 },
  from: [1.5, 22],
  chest: [-13.2, -12.5],
};
const C = COURT;
const cs = Math.cos(C.yaw), sn = Math.sin(C.yaw);
/* a point of the court's frame in the world */
export const courtAt = (lx, lz) => [C.x + lx * cs + lz * sn, C.z - lx * sn + lz * cs];
/* the world's yaw of one who faces + x of the court's frame turned by `a` (a body faces (−sin yaw, −cos yaw)) */
export const courtYaw = (lx, lz) => { const dx = lx * cs + lz * sn, dz = -lx * sn + lz * cs; return Math.atan2(-dx, -dz); };
const off = (x, z) => Math.hypot(x - C.x, z - C.z);
let Y = null;   /* the height its ground is laid at: the land's own at its middle, read once from the land under it */
export const courtY = () => (Y === null ? heightAt(C.x, C.z) : Y);
/* the walk's roof: its height at z of the frame */
export const roofY = (lz) => C.walk.yF + (C.walk.front - lz) / (C.walk.front + C.h - C.t) * (C.walk.yW - C.walk.yF);
/* the rubble's top at z of the frame, from the ground at its foot to the roof's front */
const rampY = (lz) => Math.max(0, Math.min(1, (C.ramp.foot - lz) / (C.ramp.foot - C.walk.front))) * (C.walk.yF + 0.02);

/* ---- the three who hold the court (Session 4156). One stands in the round and the other two look on from the walk; each comes out when the one before him is down
   (world/fieldkeep.js, `boutsOf`: every name here means what it means at the tiltyard). Lay a hand on one who is looking on, and all who are left come at once,
   without a bow. They are back after a rest. The third grade (game/grades.js), built for a character of level 9 or so in studded leather with a steel sword. None is the fight before him:
     0  the shield     one hand, and a shield he does not put down: a quick blow is turned aside and answered. A held one beats the shield down. He feints at nothing and
                       gives no ground. Under half his health he leaves off hiding and comes on, blow after blow, and is open when he has done
     1  the greatsword both hands from the first, and no guard at all: a long reach, and whoever trades blows with him loses. He is struck when a run of his is over
     2  the master     bareheaded and grey, and a longsword: he reads you, feints, slips out of a blow and thrusts, and at half his health takes it in both hands
   His blows are the Duelist's own (actors/duelist.js), so each is told and timed as one already met; what differs is which of them a man uses. `sight` is short, so that the way
   up the rubble to the roof and the chest goes by behind them: it is stepping up to the round that begins it. The first two carry a small purse and a draught and no piece of gear, because
   they are back after every rest and a Duelist on the road is not; the third pays as one on the road does, and is the only one who leaves a clasp (`noTrophy`; Session 4207). Every number is a first guess */
const P2 = { within: 2.4, swung: 1.6, secs: 9, cools: 1, knocks: 2, knock: 0.8, firm: 2, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 2.4 };
export const SCHOOL = {
  ring: [0, 1], rail: [null, [3, -12], [-5, -12]], way: [[1, -6.5]], look: [0, 15], band: 'duelcourt',
  beat: 3, pace: 2.2, sight: 8, call: 26, meet: 4, over: 45,
  men: [
    { weapon: 'sword', shield: true, noTrophy: true, hp: 200, power: 19, posture: 80, scale: 1.08, lead: 1, habits: ['answers'], fights: { sight: 26, gold: [20, 30], loot: [['draught', 1]] },
      look: { helm: 'kettle', hood: 0x4a4030, tunic: 0x3a3022, surcoat: 0x5a4628, sleeve: 0x3a3022, skin: 0xc9a07a, hair: 0x4a3420, beard: false, bulk: 1.02 }, cloak: { color: 0x24502c, trim: 0x10200f, length: 1.0 } },
    { weapon: 'greatsword', noTrophy: true, hp: 280, power: 25, posture: 110, scale: 1.2, lead: 1, habits: ['chops'], fights: { sight: 26, gold: [20, 30], loot: [['draught', 1]], parked: P2 }, way: [[1, -6.5]],
      look: { helm: 'nasal', hood: 0x3a2428, tunic: 0x30181c, surcoat: 0x5c1c28, sleeve: 0x30181c, skin: 0xb48c6c, hair: 0x1a1512, beard: true, bulk: 1.14, shoulders: 1.08 }, cloak: { color: 0x1c1c22, trim: 0x8a6c2e, length: 1.05 } },
    { weapon: 'longsword', hp: 310, power: 23, posture: 90, scale: 1.12, lead: -1, habits: ['feints', 'slips', 'answers', 'chains'], fights: { sight: 26, parked: P2 }, way: [[-5, -8.8], [-1, -6]],
      look: { helm: undefined, hood: undefined, tunic: 0x20201e, surcoat: 0x18181a, sleeve: 0x20201e, skin: 0xd2ae8c, hair: 0x8c8880, beard: true, bulk: 0.96 }, cloak: { color: 0x2c4a7a, trim: 0x0f1826, length: 1.22 } },
  ],
};
/* What makes a man of the Duelist's own fight: which blow stands in for which. The mind (actors/duelist.js) lays down each run of blows in `dm.seq`; his is changed as it is laid down.
   `one`: the first's, who keeps one hand and a true blade through both halves of his fight; `two`: the second's, who does not lie with his sword */
const ONE = { du_feint: 'du_cut', du_feint2: 'du_cut', du_mow: 'du_cut', du_mowback: 'du_back', du_crown: 'du_chop', du_drive: 'du_thrust' }, TWO = { du_feint2: 'du_mow' };
/* the shield brought round before him and let fall to his side, a step back, as the other two take their swords in both hands: from now on he does not hide */
const BARE = { name: 'du_bare', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], [0.3, 0.44, 1.5, 0.1, 0.5, 0.8, 0.3, -0.5, 0.06, 0.02], [0.62, 0.44, 1.5, 0.1, 0.5, 0.8, 0.3, -0.5, 0.06, 0.02], [0.9, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0.04]], dur: 0.9, hit: [9, 9], noHit: true, lunge: [0.04, 0.4, -1.8], slip: true };
function manner(f) {
  const i = f.boutN, m = f.dm, own = {}; for (const mv of f.k.moves) own[mv.name] = mv;
  const len = (f.anim.item && f.anim.item.userData.len) || 1.1; f.edge = [[0, 0.03, -0.12, 0, 0, -len + 0.04, 0.075], [0, -0.03, -0.12, 0, 0, -len + 0.04, 0.075]];   /* the light on the edge runs as far as his blade does */
  if (i === 2) return;
  f.moves = f.moves.filter((q) => !!q.two === !!i);   /* (what the body itself throws when it is pressed: `pickMove`) */
  const swap = i ? TWO : ONE, turned = (run) => {
    const n = run.length ? run[0].name : '';
    if (!i && n === 'du_stance') return [BARE];
    if (n === 'du_slip' || n === 'du_slip2') return i ? [own.du_mowback] : [];   /* neither gives ground: the first has his shield, the second swings through you */
    return run.map((q) => (swap[q.name] ? own[swap[q.name]] : q));
  };
  let run = m.seq; Object.defineProperty(m, 'seq', { get: () => run, set: (v) => { run = turned(v); } });
  if (i) { Object.defineProperty(m, 'phase', { get: () => 2, set() {} }); Object.defineProperty(m, 'upT', { get: () => -9, set() {} }); }   /* both hands from the first, and his sword is never up for yours */
}
/* (when the terms are broken nobody bows) */
const bouts = boutsOf(SCHOOL, courtAt, (f) => { f.dm.bowed = true; f.dm.bow = null; });
export const schoolBroken = () => bouts.broken();
function schoolAt(f, hour, out, dl, tg) {
  const r = bouts(f, hour, out, dl, tg); if (!f.manner) { f.manner = true; manner(f); }
  if (f.boutN < 2 && f.anim.item) f.anim.item.userData.great = f.boutN === 1;   /* (the mind's halves would have it otherwise) */
  return r;
}
const faces = (at, to) => courtYaw(to[0] - at[0], to[1] - at[1]);
/* their rows. `y` is asked as a row is used, when the Deepwood is the land loaded: a floor's height, or one who waits would be set on the roof over him */
const ROWS = SCHOOL.men.map(({ look, cloak, lead, habits, scale, fights, way, ...o }, i) => {
  const on = SCHOOL.rail[i] || SCHOOL.ring, [x, z] = courtAt(...on), v = vary('duelcourt:' + i), L = { ...v.look, ...look }; for (const k in L) if (L[k] === undefined) delete L[k];
  return { id: 'duelcourt:' + i, kind: 'duelist', x, z, get y() { return courtY() + 0.1; }, yaw: faces(on, i ? SCHOOL.ring : SCHOOL.look), sight: i ? 0 : SCHOOL.sight, grade: 3, lead: i === 2, stay: true, route: [[x, z]], slot: [0, 0], at: schoolAt, band: SCHOOL.band, scale, look: L, vary: { ...v, look: L, cloak: { ...v.cloak, ...cloak }, scale, lead, habits }, ...o };
});

/* ---- the way to a mark in the court (the Deepwood's `via`; the vale's own is world/valefour.js, whose manner this is): points one can stand on, and from each which others can be walked to in a
   straight line, found by walking it, once. Only for the three, and only when something stands between one and his mark. Round the walls by the corners, in at the gate and the breach,
   up the rubble and along the roof as far as where it has fallen in: past that there is no way for them, and they do what any enemy does before a wall */
const NODES = [[0, 18.5], [0, 15], [0, 12], [-8, 11], [8, 11], [-11, 4], [-11, -4], [-9.5, -8], [11.5, 10], [11.6, 5], [12, 1], [15.2, 1], [18.5, 1], [0, 2.5], [-6.5, 0], [6.5, 0], [0, -6.5], [-5, -8.6], [-1, -8.6], [3, -8.6], [7, -8.6], [-5, -12], [-1, -12], [3, -12], [7, -12], [9.3, -5],
  [12.2, 0], [12.2, -3.5], [12.2, -7], [12.2, -11], [9, -12], [5, -12, 1], [2, -12, 1], [12.2, -12.5], [18.5, 18.5], [-18.5, 18.5], [18.5, -18.5], [0, -18.5], [-18.5, -18.5], [18.5, 9], [18.5, -9], [-18.5, 0], [9, 18.5], [-9, 18.5]];
const WAY = { every: 0.35, off: 1.5, r: 46 }, _w = { x: 0, z: 0 };
let N = null;
/* the height one's feet come to who walks straight from a to b, or null where something is in the way */
function walk(Z, ax, y, az, bx, bz, r, short = 0) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, d = l - short, n = Math.max(1, Math.ceil(d / 0.3)); if (d <= 0) return y;
  for (let i = 1; i <= n; i++) {
    const x = ax + dx / l * d * i / n, z = az + dz / l * d * i / n, g = Z.groundAt(x, z, y); if (Math.abs(g - y) > 0.5) return null; y = g;
    _w.x = x; _w.z = z; if (Z.resolve(_w, r, y, 1.6)) return null;
  }
  return y;
}
function graph(Z) {
  const y0 = courtY(), P = NODES.map(([u, v, up]) => { const [x, z] = courtAt(u, v); return [x, z, Z.groundAt(x, z, y0 + (up || (u > 8 && v < C.walk.front) ? roofY(v) + 0.3 : u > C.ramp.x[0] && v < C.ramp.foot ? rampY(v) + 0.3 : 0.6))]; }), n = P.length;
  const D = P.map((a, i) => P.map((b, j) => { if (i === j) return 0; const l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > 24) return 1e9; const y = walk(Z, a[0], a[2], a[1], b[0], b[1], 0.4); return y !== null && Math.abs(y - b[2]) < 0.4 ? l : 1e9; }));
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
  return { P, D };
}
export const courtGraph = (Z) => N || (N = graph(Z));
function courtWay(Z, a, b, e) {
  if (!e || e.band !== SCHOOL.band || (off(a.x, a.z) > WAY.r && off(b.x, b.z) > WAY.r)) return null;
  const o = e.wayC || (e.wayC = { t: -9, x: 0, z: 0, on: false });
  if (G.t - o.t < WAY.every && G.t >= o.t && !(o.on && Math.hypot(a.x - o.x, a.z - o.z) < 0.35)) return o.on ? o : null;
  o.t = G.t; o.on = false; o.run = e.ai === 'fight' && Math.hypot(a.x - b.x, a.z - b.z) > 6;
  const by = b.y === undefined ? e.homeY : b.y, y0 = walk(Z, a.x, a.y, a.z, b.x, b.z, e.radius, 0.5); if (y0 !== null && Math.abs(y0 - by) < WAY.off) return null;
  const { P, D } = courtGraph(Z), end = [];
  P.forEach((q, j) => { const l = Math.hypot(b.x - q[0], b.z - q[1]); if (Math.abs(q[2] - by) > 4 || l > 24) return; const y = walk(Z, q[0], q[2], q[1], b.x, b.z, e.radius, 0.5); if (y !== null && Math.abs(y - by) < WAY.off) end.push([j, l]); });
  if (!end.length) return null;
  const order = P.map((q, i) => { let c = 1e9; for (const [j, l] of end) c = Math.min(c, D[i][j] + l); return [q, c + Math.hypot(a.x - q[0], a.z - q[1])]; }).filter((q) => q[1] < 1e8).sort((p, q) => p[1] - q[1]);
  for (const [q] of order) { if (Math.hypot(a.x - q[0], a.z - q[1]) < 0.4) continue; const y = walk(Z, a.x, a.y, a.z, q[0], q[1], e.radius); if (y !== null && Math.abs(y - q[2]) < 0.6) { o.x = q[0]; o.z = q[1]; o.on = true; return o; } }
  return null;
}

const STONE = [0x7f7a71, 0x77736a, 0x858077, 0x6f6b63, 0x8a857b], MOSS = [0x66684f, 0x5e6249], DARK = [0x5a564f, 0x524e48], ROOF = [0x6a665e, 0x625e57, 0x716d65, 0x5b5750];
const WOOD = [0x5a4c3d, 0x524536, 0x63543f], RUST = [0x6b4a33, 0x5c3f2c, 0x775237], FLAG = [0x8c867a, 0x847e72, 0x938d80, 0x7d776c];

function build(g, zone) {
  const y0 = courtY(), M = new Mesher(4049), R = rng('duelcourt'), h = C.h, t = C.t, H = C.H, i = h - t, W = C.walk, T = C.tower;
  M.at(C.x, y0, C.z, C.yaw);   /* everything is drawn in the court's own frame, over its ground */
  const solid = (x0, x1, z0, z1, a, b) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = courtAt((x0 + x1) / 2, (z0 + z1) / 2); return zone.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, C.yaw, y0 + a, y0 + b); };
  const floor = (x0, x1, z0, z1, y, high = false) => { if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0]; const [x, z] = courtAt((x0 + x1) / 2, (z0 + z1) / 2); const c = (z0 + z1) / 2; return zone.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, C.yaw, typeof y === 'function' ? (lx, lz) => y0 + y(lz + c) : y0 + y, high); };
  const stone = (k = STONE) => M.ink(R.pick(k), SURF.ruin, 0.1);
  const span = (x0, x1, z0, z1, a, b, foot = 0.86) => M.box((x0 + x1) / 2, (a + b) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(b - a) / 2, Math.abs(z1 - z0) / 2, 0, foot);

  /* ---- a stretch of wall in coursed blocks, `ax` the way it runs: 'x' from a0 to a1 between b0 and b1 across, or 'z'. `top` its
     height, a number or a function of where along it; the top course ragged where it is broken. Solid and stood on along its top */
  function wall(ax, a0, a1, b0, b1, top, { stand = true } = {}) {
    if (a1 - a0 < 0.05) return; const course = 0.52, base = typeof top === 'function' ? top : () => top, seed = Math.round(a0 * 31 + b0 * 17);
    /* its top ragged: a metre in four or so has lost its last course, drawn and stood on alike (a wall low enough to step over keeps its own) */
    const topAt = (a) => base(a) - (stand && ((Math.floor(a - a0) * 2654435761 + seed * 40503) >>> 0) % 9 < 2 ? course : 0);
    for (let y = -0.3, k = 0; ; y += course, k++) {
      let a = a0 + (k % 2 ? 0.45 : 0); if (k % 2) { const l = 0.45; put(a0, a0 + l, y, k); }
      let any = false;
      while (a < a1 - 0.02) {
        const l = Math.min(R.range(0.75, 1.35), a1 - a), mid = a + l / 2, hi = topAt(mid);
        if (y < hi - 0.05) { any = true; put(a, a + l, y, k, Math.min(course, hi - y)); }
        a += l;
      }
      if (!any) break;
    }
    function put(p, q, y, k, hy = course) { if (y >= topAt((p + q) / 2) - 0.05) return; const j = R.range(-0.025, 0.025), lo = Math.max(y, -0.3); (R() < 0.07 ? stone(MOSS) : stone()); if (ax === 'x') span(p + 0.01, q - 0.01, b0 + j, b1 + j, lo, y + hy - 0.01, k ? 1 : 0.8); else span(b0 + j, b1 + j, p + 0.01, q - 0.01, lo, y + hy - 0.01, k ? 1 : 0.8); }
    /* what is solid: in pieces a metre long, each to its own height; and its top stood on */
    for (let a = a0; a < a1 - 0.01; a += 1) {
      const b = Math.min(a1, a + 1), hi = Math.min(topAt(a + 0.001), topAt(b - 0.001), topAt((a + b) / 2));
      if (ax === 'x') { solid(a, b, b0, b1, -1, hi); if (stand) floor(a, b, b0, b1, hi, hi > 1); } else { solid(b0, b1, a, b, -1, hi); if (stand) floor(b0, b1, a, b, hi, hi > 1); }
    }
  }
  /* the four walls. The north runs from the tower to the east wall's corner, broken behind the walk's fallen stretch */
  const brk = (x) => { const [p, q, lo] = W.brk; if (x < p || x > q) return H; const u = (x - p) / (q - p); return lo + (H - lo) * Math.min(1, Math.abs(u - 0.45) * 3.2) ** 1.5; };
  wall('x', T.in, h, -h, -i, brk);
  wall('x', -h, -C.gate, i, h, H); wall('x', C.gate, h, i, h, H);   /* the south, either side of the gate */
  wall('z', T.in, h - t, -h, -i, H);   /* the west, from the tower south */
  { const [b0, b1, low] = C.breach;   /* the east, with its breach: fallen to a stub, stepped over */
    wall('z', -i, b0, i, h, (z) => (z > b0 - 1.2 ? H - (z - (b0 - 1.2)) * 1.6 : H)); wall('z', b1, i, i, h, (z) => (z < b1 + 1.2 ? H - ((b1 + 1.2) - z) * 1.6 : H));
    wall('z', b0, b1, i, h, low, { stand: false }); }
  /* the gate: two piers out from the wall's face, a lintel over the way through, and a stone at its foot worn hollow */
  for (const s of [-1, 1]) { stone(DARK); span(s * C.gate, s * (C.gate + 1.1), i - 0.2, h + 0.45, -0.3, H + 0.75); stone(); span(s * (C.gate - 0.06), s * (C.gate + 1.16), i - 0.26, h + 0.51, H + 0.75, H + 0.95); solid(s * C.gate, s * (C.gate + 1.1), i - 0.2, h + 0.45, -1, H + 0.95); floor(s * C.gate, s * (C.gate + 1.1), i - 0.2, h + 0.45, H + 0.95, true); }
  stone(DARK); span(-C.gate - 0.1, C.gate + 0.1, i - 0.1, h + 0.3, H - 0.75, H + 0.35); solid(-C.gate, C.gate, i - 0.1, h + 0.3, H - 0.75, H + 0.35); floor(-C.gate, C.gate, i - 0.1, h + 0.3, H + 0.35, true);
  stone(FLAG); span(-C.gate, C.gate, i, h, -0.2, 0.04);

  /* ---- the north-west tower: four walls to `top`, battered at the foot, its ground door filled with fallen stone; its loft a
     floor of planks on joists, the door into it from the walk's roof in its east side */
  { const o0 = -h, o1 = T.in, tt = 0.9, top = T.top, [d0, d1] = T.door, L = T.loft;
    for (const [x0, x1, z0, z1] of [[o0, o1, o0, o0 + tt], [o0, o0 + tt, o0 + tt, o1 - tt], [o0, o1, o1 - tt, o1]]) {
      for (let y = -0.3, k = 0; y < top; y += 0.52, k++) { (R() < 0.1 ? stone(MOSS) : stone()); span(x0 - (k ? 0 : 0.12), x1 + (k ? 0 : 0.12), z0 - (k ? 0 : 0.12), z1 + (k ? 0 : 0.12), y, Math.min(top, y + 0.51)); }
      solid(x0, x1, z0, z1, -1, top); floor(x0, x1, z0, z1, top, true);
    }
    /* the east side, with the door high in it, and the ground door under it blocked */
    const ex0 = o1 - tt, ex1 = o1;
    for (let y = -0.3, k = 0; y < top; y += 0.52, k++) {
      const y1 = Math.min(top, y + 0.51), cut = y1 > L + 0.05 && y < L + 2.3; (R() < 0.1 ? stone(MOSS) : stone());
      if (!cut) span(ex0, ex1, o0 + tt, o1 - tt, y, y1); else { span(ex0, ex1, o0 + tt, d0, y, y1); stone(); span(ex0, ex1, d1, o1 - tt, y, y1); }
    }
    solid(ex0, ex1, o0 + tt, d0, -1, top); solid(ex0, ex1, d1, o1 - tt, -1, top); solid(ex0, ex1, d0, d1, -1, L - 0.7);   /* (under the sill, low enough that one stepping up off the roof is not stopped by it) */ solid(ex0, ex1, d0, d1, L + 2.3, top);
    floor(ex0, ex1, d0, d1, L, true); stone(DARK); span(ex0 - 0.05, ex1 + 0.2, d0 - 0.15, d1 + 0.15, L + 2.3, L + 2.6);   /* the sill and the lintel */
    floor(ex0, ex1, o0 + tt, o1 - tt, top, true);
    /* the loft: planks on joists, a little light through the boards' gaps */
    for (let x = o0 + tt + 0.1; x < ex0 - 0.05; x += 0.42) { M.ink(R.pick(WOOD), SURF.wood, 0.12); span(x, Math.min(ex0, x + 0.4), o0 + tt, o1 - tt, L - 0.08, L); }
    for (const z of [o0 + tt + 0.6, (o0 + o1) / 2, o1 - tt - 0.6]) { M.ink(DARK[0], SURF.wood, 0.1); span(o0 + tt, ex0, z - 0.11, z + 0.11, L - 0.34, L - 0.08); }
    floor(o0 + tt, ex0, o0 + tt, o1 - tt, L, true); solid(o0 + tt, ex0, o0 + tt, o1 - tt, L - 0.35, L - 0.02);
    /* in the loft: a cot frame, a broken stool, and the rack for the master's own blade, empty */
    M.ink(WOOD[1], SURF.wood, 0.1); span(o0 + tt + 1.5, o0 + tt + 3.4, o0 + tt + 0.1, o0 + tt + 0.95, L, L + 0.42); M.ink(0x7a6c52, SURF.cloth, 0.1); span(o0 + tt + 1.55, o0 + tt + 3.35, o0 + tt + 0.15, o0 + tt + 0.9, L + 0.42, L + 0.5); zone.box(...courtAt(o0 + tt + 2.45, o0 + tt + 0.52), 0.95, 0.43, C.yaw, y0 + L - 0.1, y0 + L + 0.5);
    M.ink(WOOD[2], SURF.wood, 0.1); span(o0 + tt, o0 + tt + 0.12, o1 - tt - 1.5, o1 - tt - 0.3, L + 1.3, L + 1.42); span(o0 + tt, o0 + tt + 0.12, o1 - tt - 1.5, o1 - tt - 0.3, L + 1.7, L + 1.82);
    /* the ground floor inside: fallen stone to the joists' height under the door's line, so the dark under the loft is stone */
    stone(DARK); span(o0 + tt, ex0, o0 + tt, o1 - tt, -0.2, 1.2);
    for (let k = 0; k < 9; k++) { const s = R.range(0.35, 0.7); stone(); M.box(ex1 + R.range(0.1, 1.1), s * 0.45, R.range(d0 - 0.6, d1 + 0.6), s, s * 0.5, s * 0.8, R.range(0, 3), 0.8); }
  }

  /* ---- the walk along the north wall: columns on square bases, a beam along their heads, rafters to the wall, and a roof of
     stone slabs, fallen in over `gap` (and the wall behind it, `brk`); at its east end down into a slope of rubble */
  { const f = W.front, back = -i, [g0, g1] = W.gap;
    for (const x of W.cols) { stone(DARK); span(x - 0.4, x + 0.4, f - 0.4, f + 0.4, -0.2, 0.35); M.ink(R.pick(STONE), SURF.stone, 0.08).drum(x, 0.35, f, 0.27, 0.23, W.yF - 0.65, 9, false); stone(DARK); span(x - 0.36, x + 0.36, f - 0.36, f + 0.36, W.yF - 0.3, W.yF - 0.14); zone.circle(...courtAt(x, f), 0.32, y0 - 1, y0 + W.yF); }
    /* the beam, broken with the roof over the gap */
    const beam = (x0, x1) => { M.ink(R.pick(WOOD), SURF.wood, 0.1); span(x0, x1, f - 0.2, f + 0.2, W.yF - 0.14, W.yF + 0.1); };
    beam(T.in, g0 - 0.3); beam(g1 + 0.3, C.ramp.x[0] - 0.4);
    /* the roof: slabs in rows from the front to the wall, the ends of the gap ragged */
    const slab = (x0, x1) => {
      for (let z = f + 0.3, r = 0; z > back + 0.01; z -= 0.95, r++) {
        const z1 = Math.max(back, z - 0.95), a = roofY(z), b = roofY(z1); let x = x0 + (r % 2) * 0.35;
        if (r % 2) { stone(ROOF); quadSlab(x0, x, z, z1, a, b); }
        while (x < x1 - 0.02) { const l = Math.min(R.range(0.9, 1.4), x1 - x); (R() < 0.12 ? stone(MOSS) : stone(ROOF)); quadSlab(x, x + l, z, z1, a, b); x += l; }
      }
    };
    function quadSlab(x0, x1, za, zb, ya, yb) {   /* a slab 0.16 thick lying on the slope, its top at ya over za and yb over zb */
      const P = (x, y, z) => [x, y, z], d = 0.16;
      M.quad(P(x0, ya, za), P(x1, ya, za), P(x1, yb, zb), P(x0, yb, zb)).quad(P(x1, ya - d, za), P(x0, ya - d, za), P(x0, yb - d, zb), P(x1, yb - d, zb));
      M.quad(P(x0, ya - d, za), P(x0, ya, za), P(x1, ya, za), P(x1, ya - d, za)).quad(P(x0, yb - d, zb), P(x0, yb, zb), P(x0, ya, za), P(x0, ya - d, za)).quad(P(x1, ya - d, za), P(x1, ya, za), P(x1, yb, zb), P(x1, yb - d, zb));
    }
    slab(T.in, g0); slab(g1, h - t);
    for (let x = T.in + 0.6; x < h - t; x += 1.5) if (x < g0 - 0.6 || x > g1 + 0.6) { M.ink(R.pick(WOOD), SURF.wood, 0.1); M.quad([x - 0.08, roofY(f) - 0.16, f], [x + 0.08, roofY(f) - 0.16, f], [x + 0.08, roofY(back) - 0.16, back], [x - 0.08, roofY(back) - 0.16, back]); }
    /* stood on: either side of the gap, the roof's slope; held from under by nothing a body need ask */
    floor(T.in, g0, back, f + 0.3, roofY, true); floor(g1, h - t, back, f + 0.3, roofY, true);
    /* what fell: slabs and a rafter on the walk's floor under the gap, and the wall's stones on the ground behind it */
    for (let k = 0; k < 10; k++) { const x = R.range(g0 - 0.6, g1 + 0.6), z = R.range(back + 0.4, f - 0.2), s = R.range(0.35, 0.65); stone(); M.box(x, 0.08 + s * 0.12, z, s, 0.09, s * 0.7, R.range(0, 3), 0.85); }
    M.ink(WOOD[2], SURF.wood, 0.1).log((g0 + g1) / 2, 0.55, (back + f) / 2, 0.12, 1.9, 6, 0.7);
    for (let k = 0; k < 9; k++) { const x = R.range(W.brk[0] - 1, W.brk[1] + 1), z = R.range(-h - 2.6, -h - 0.4), s = R.range(0.3, 0.6); stone(); M.box(x, s * 0.4, z, s, s * 0.5, s * 0.7, R.range(0, 3), 0.8); }
    /* the floor of the walk, old flags */
    for (let x = T.in; x < h - t - 0.01; x += 1.2) for (let z = back; z < f + 0.4; z += 1.0) { M.ink(R.pick(FLAG), SURF.slab, 0.1); span(x + 0.02, Math.min(h - t, x + 1.18), z + 0.02, Math.min(f + 0.4, z + 0.98), -0.2, 0.05); }
  }

  /* ---- the rubble: the walk's east end come down, the roof's slabs, its beam, the wall's top stones, in a slope from the
     court's floor up to the roof's front; stood on as a slope and solid in steps under it */
  { const [x0, x1] = C.ramp.x, z0 = W.front, z1 = C.ramp.foot, n = 26;
    for (let k = 0; k < n; k++) {   /* the slope drawn as tumbled blocks, each lying on it */
      const z = z1 + (z0 - z1) * (k + R()) / n, x = R.range(x0 + 0.3, x1 - 0.2), s = R.range(0.45, 0.85), y = rampY(z);
      (R() < 0.2 ? stone(MOSS) : stone()); M.box(x, y - s * 0.32, z, s, s * 0.42, s * 0.75, R.range(-0.5, 0.5), 0.75);
    }
    /* a skin under the blocks, so the slope reads whole from the court */
    stone(DARK); const S = (x, z) => [x, rampY(z) - 0.12, z];
    M.quad(S(x0, z1), S(x1, z1), S(x1, z0), S(x0, z0)); M.quad([x0, -0.2, z1], [x0, -0.2, z0], S(x0, z0), S(x0, z1));
    M.ink(WOOD[0], SURF.wood, 0.1).box((x0 + x1) / 2 - 0.4, rampY((z0 + z1) / 2) + 0.12, (z0 + z1) / 2, 0.14, 0.12, (z1 - z0) / 2 + 0.6, 0.12, 0.9);   /* the walk's beam, down the slope */
    floor(x0, x1, z0, z1, rampY, false);
    for (let k = 0; k < 6; k++) { const a = z1 + (z0 - z1) * k / 6, b = z1 + (z0 - z1) * (k + 1) / 6; solid(x0, x1, a, b, -1, rampY(a) - 0.05); }
  }

  /* ---- the round: flags laid in rings, the ring and the lines of the circle cut into them and worn pale; a kerb of one course */
  { const { x: cx, z: cz, r } = C.round, rings = [0, 1.6, 3.2, 4.8, 6.2, r];
    for (let k = 0; k < rings.length - 1; k++) {
      const n = 6 + k * 7;
      for (let j = 0; j < n; j++) {
        const a = (j + (k % 2) * 0.5) / n * TAU, b = (j + 1 + (k % 2) * 0.5) / n * TAU, r0 = rings[k] + 0.03, r1 = rings[k + 1] - 0.03, e = 0.035 / Math.max(0.5, r1);
        const P = (q, rr) => [cx + Math.sin(q) * rr, 0.035, cz + Math.cos(q) * rr];
        M.ink(R.pick(FLAG), SURF.slab, 0.12); if (k) M.quad(P(a + e, r1), P(b - e, r1), P(b - e, r0), P(a + e, r0)); else M.tri(P(a, r1), P(b, r1), [cx, 0.035, cz]);
      }
    }
    /* the circle: a ring at 5.5 m, the square in it, its two diameters and the diagonals, pale lines of cut stone */
    const line = (a, b, w = 0.07) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w; M.ink(0xa69f8e, SURF.plain, 0.06).quad([a[0] + nx, 0.045, a[1] + nz], [b[0] + nx, 0.045, b[1] + nz], [b[0] - nx, 0.045, b[1] - nz], [a[0] - nx, 0.045, a[1] - nz]); };
    const ring = (rr, n = 48) => { for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU; line([cx + Math.sin(a) * rr, cz + Math.cos(a) * rr], [cx + Math.sin(b) * rr, cz + Math.cos(b) * rr], 0.06); } };
    ring(5.5); ring(2.2, 24);
    const q = 5.5 / Math.SQRT2, sq = [[q, q], [q, -q], [-q, -q], [-q, q]].map(([a, b]) => [cx + a, cz + b]);
    for (let j = 0; j < 4; j++) line(sq[j], sq[(j + 1) % 4], 0.05);
    for (let j = 0; j < 4; j++) { const a = j / 4 * TAU / 2; line([cx + Math.sin(a) * 5.5, cz + Math.cos(a) * 5.5], [cx - Math.sin(a) * 5.5, cz - Math.cos(a) * 5.5], 0.05); }
    /* the kerb: a low course round it, broken where the feet went in and out, at the gate's side and the walk's */
    for (let j = 0; j < 40; j++) {
      const a = (j + 0.5) / 40 * TAU, s = Math.sin(a), c = Math.cos(a); if (Math.abs(s) < 0.2) continue;   /* the gaps: north and south */
      (R() < 0.15 ? stone(MOSS) : stone(DARK)); M.box(cx + s * (r + 0.2), 0.05, cz + c * (r + 0.2), 0.55, 0.12, 0.2, Math.atan2(s, c), 0.85);
    }
  }

  /* ---- the west wall's racks: two frames of rails, a few blades left in them leaning, rusted, and two fallen */
  for (const z0 of [-6.5, 1.5]) {
    const x = -i + 0.35; M.ink(R.pick(WOOD), SURF.wood, 0.1);
    for (const z of [z0, z0 + 4]) span(x - 0.07, x + 0.07, z - 0.07, z + 0.07, 0, 1.6);
    span(x - 0.06, x + 0.06, z0, z0 + 4, 1.38, 1.5); span(x + 0.32, x + 0.44, z0, z0 + 4, 0.28, 0.38); span(x - 0.07, x + 0.44, z0 - 0.06, z0 + 0.06, 0.28, 0.38); span(x - 0.07, x + 0.44, z0 + 3.94, z0 + 4.06, 0.28, 0.38);
    for (let k = 0; k < 6; k++) { if (R() < 0.3) continue; const z = z0 + 0.4 + k * 0.62, a = 0.1 + R() * 0.06; M.ink(R.pick(RUST), SURF.plain, 0.12); M.quad([x + 0.38, 0.35, z - 0.03], [x + 0.38, 0.35, z + 0.03], [x - 0.02 + 0.1, 1.42 + a, z + 0.02], [x - 0.02 + 0.1, 1.42 + a, z - 0.02]); M.quad([x + 0.38, 0.35, z + 0.03], [x + 0.38, 0.35, z - 0.03], [x - 0.02 + 0.1, 1.42 + a, z - 0.02], [x - 0.02 + 0.1, 1.42 + a, z + 0.02]); M.ink(WOOD[0], SURF.wood, 0.1); span(x + 0.02, x + 0.16, z - 0.17, z + 0.17, 1.42, 1.47); }
    zone.box(...courtAt(x + 0.2, z0 + 2), 0.3, 2.05, C.yaw, y0 - 1, y0 + 1.6);
  }
  for (let k = 0; k < 2; k++) { M.ink(R.pick(RUST), SURF.plain, 0.12); const x = -i + 1.1 + k * 0.5, z = -1.4 + k * 1.6, a = R.range(0, 3); M.at(C.x, y0, C.z, C.yaw); M.box(x, 0.03, z, 0.5, 0.012, 0.035, a, 1); M.ink(WOOD[0], SURF.wood, 0.1).box(x - Math.cos(a) * 0.55, 0.035, z + Math.sin(a) * 0.55, 0.06, 0.02, 0.16, a, 1); }

  /* ---- a post to strike at, hacked half through, on a stone; and the benches inside the gate, stood on */
  { const [px, pz] = [9, 7]; stone(DARK); span(px - 0.5, px + 0.5, pz - 0.5, pz + 0.5, -0.2, 0.22); M.ink(WOOD[1], SURF.wood, 0.12).drum(px, 0.22, pz, 0.2, 0.17, 1.75, 8, true); M.ink(0x7d6a4f, SURF.wood, 0.1).drum(px, 1.0, pz, 0.205, 0.13, 0.08, 8, false); zone.circle(...courtAt(px, pz), 0.3, y0 - 1, y0 + 1.97); }
  for (const s of [-1, 1]) { const x0 = s * (C.gate + 2.2), x1 = s * (C.gate + 9.5); stone(DARK); span(x0, x1, i - 0.62, i - 0.02, -0.2, 0.46); floor(x0, x1, i - 0.62, i - 0.02, 0.46); }

  /* ---- the court's floor: old flags under the grass about the walls' feet, worn to earth in the middle, broken up by roots */
  for (let k = 0; k < 70; k++) { const x = R.range(-i + 0.6, i - 0.6), z = R.range(W.front + 0.8, i - 0.8); if (Math.hypot(x - C.round.x, z - C.round.z) < C.round.r + 1.2) continue; const s = R.range(0.35, 0.6); M.ink(R.pick(FLAG), SURF.slab, 0.14); M.box(x, 0.02, z, s, 0.03, s * R.range(0.6, 1), R.range(0, 3), 1); }
  /* outside: stones fallen out of the breach, and two blocks by the gate's piers */
  { const [b0, b1] = C.breach; for (let k = 0; k < 16; k++) { const z = R.range(b0 - 1, b1 + 1), x = h + R.range(0.2, 3.5), s = R.range(0.3, 0.7); stone(); M.box(x, s * 0.42, z, s, s * 0.5, s * 0.72, R.range(0, 3), 0.8); if (s > 0.55) zone.circle(...courtAt(x, z), s * 0.6, y0 - 1, y0 + s * 0.9); } }

  const mesh = M.mesh('deepwood:duelcourt'); g.add(mesh);
  const [cx, cz] = courtAt(...C.chest), [ax, az] = courtAt(C.chest[0] + 1, C.chest[1]);
  return { chests: [{ id: 'dw-duelcourt', x: cx, z: cz, y: y0 + T.loft, yaw: Math.atan2(-(ax - cx), -(az - cz)), reach: 2 }] };
}

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js, as the places before it): its ground laid level, no wood
   in it or close about its walls, no rock strewn in it, its yard trodden, and its name */
export function duelCourt(def) {
  const raw0 = def.raw, build0 = def.build, paint0 = def.paint, forest0 = def.forest, swept0 = def.flora && def.flora.swept, town0 = def.flora && def.flora.town, great0 = def.flora && def.flora.great;
  def.raw = (x, z, far) => {
    const h = raw0(x, z, far); if (Math.abs(x - C.x) > C.out || Math.abs(z - C.z) > C.out) return h;
    if (Y === null) Y = +raw0(C.x, C.z).toFixed(2);   /* (the near land's, whoever asks first: a neighbour's backdrop asks with `far`) */
    const d = off(x, z); return d >= C.out ? h : Y + (h - Y) * smooth(C.R, C.out, d);
  };
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; const mine = build(g, zone); N = null; { const was = zone.via; zone.via = (a, b, e) => (was && was(a, b, e)) || courtWay(zone, a, b, e); } out.chests = [...mine.chests, ...(out.chests || [])]; return out; };
  def.paint = function* (g, T) {
    yield* paint0(g, T); yield;
    const [x, z] = courtAt(0, 0); T.disc(x, z, C.h + 3, '#004000', 3);                 /* the yard trodden, and no grass up the walls' feet */
    const [rx, rz] = courtAt(C.round.x, C.round.z); T.disc(rx, rz, C.round.r + 1.2, '#500000', 1);   /* none on the round, nor under the walk's roof */
    T.stroke([C.tower.in + 0.5, C.h - C.t - 0.5].map((lx) => { const [x, z] = courtAt(lx, (C.walk.front - C.h + C.t) / 2); return { x, z }; }), C.walk.front + C.h - C.t + 1, '#500000', 1);
    const [gx, gz] = courtAt(0, C.h + 4); T.disc(gx, gz, 3.5, '#300000', 2);
  };
  def.forest = (x, z, h) => forest0(x, z, h) * (Math.abs(x - C.x) > 40 || Math.abs(z - C.z) > 40 ? 1 : smooth(24, 34, off(x, z)));
  if (def.flora) {
    def.flora.swept = (x, z) => (swept0 && swept0(x, z)) || off(x, z) < 26;
    def.flora.town = (x, z) => (off(x, z) < 25 ? 0 : town0 ? town0(x, z) : 1e9);
    if (great0) def.flora.great = (x, z) => (off(x, z) < 34 ? 0 : great0(x, z));
  }
  def.foes.push(...ROWS);
  def.names = [...(def.names || []), [C.x, C.z, 28, C.name]];
  return def;
}
