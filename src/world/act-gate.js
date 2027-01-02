/* global THREE */
// The big gate barred, and what follows from it (Session 3710; docs/story/the-wind-gate.md, approved 24 Dec 2026; and his
// word of 27 Dec: "the wind gate should be completed before the water one", so leave comes from the Herald, after the Crypt of Embers). In the first act alone (game/act-one.js, `acting`): a world begun before New Game
// was it (Session 3898), or an ordinary link's, has none of it. In here:
//   the door        shut leaves and three bars across the slit of the North Door, until there is leave (`barred`, game/act-one.js)
//   the Warden      Captain Ronan, who already has the title (world/layout.js) and the words (game/quests.js, `T.captain`): he stands
//                   before the door and not at his fire. Thurstan's sealed paper shown him, he steps aside; or, struck three times, he fights,
//                   once, with the keeper's own fight (`KINDS.warden`) in a man's body. Beaten, he is not dead: he stands aside
//   the first ring  in the Deepwood's small gate (world/gate2.js), cut level in the floor of its last room, behind that room's keeper.
//                   What is done to it is what was done to the hall's (`chooseSigil`): the word, the light, Edna's errand
//   the marks       in the floor of the ring fort's cellar: what is seen when a hand is laid on them (`tickMarks`, Session 4138)
//   the hall        its own guard and the Sky Leviathan (two flags of theirs, set by `begin`), no dead and no Warden (`keep`). Its ring,
//                   once the Leviathan is down, gives the light, which wakes the stones in the world, and teaches no move (his rule, 27
//                   Dec: a gate gives its element; "each move is earned at a place of its own")
//   the three stones  the run's, A STAND-IN beside the way up to this door until the story finds its place (docs/story/the-glide-and-the-
//                   great-jump.md, "Still open"); the great jump's on the tall ruin's roof, where one stood already; and the glide's milestone (world/oldroad.js)
// It says nothing that was not already said somewhere in the game: a word of this is Michael's to write.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag, count, take } from '../game/state.js';
import { stage, setStage } from '../game/quests.js';
import { acting, barred, LEAVE, PAPER, SPINE, markAt, wireAct } from '../game/act-one.js';
import { addSpot, spotOf, startTalk, fadeTo, place } from '../game/play.js';
import { Foe, KINDS } from '../actors/foes.js';
import { LOOKS } from '../actors/folk.js';
import { SITES, FOLK, TALL } from './layout.js';
import { heightAt } from './land.js';
import { GATE2 } from './gate2.js';
import { RATH } from './rath.js';
import { place as ways } from './valefour.js';
import { FARMSTEAD, farmAt } from './farmstead.js';
import { STRUCK as SAID, TALKS, wireDoor } from '../game/act-one-talk.js';
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';
import { GLOW } from './glow.js';
import { GLOWS } from './cavedark.js';
import { SIGNS } from './oldstone.js';
import { U } from '../render/shared.js';
import { Wake } from './gateawake.js';   /* the hall as it is once its seal is mended */

const PI = Math.PI, X = SITES.gate.x, V3 = THREE.Vector3, _a = new V3();
/* the slit: its foot, its height, the wall's face (world/build.js, `gate`) */
const SLIT = { y: 6.2, h: 24, z: -466 };
const POST = { x: X, z: -460.4, yaw: PI }, ASIDE = { x: X + 5.2, z: -461.4, yaw: PI };
const RING = { x: GATE2.forge.x, z: GATE2.forge.z, y: GATE2.forge.y };
/* where Bram's tongs lie in the farm's barn, in the farm's own metres */
export const IRON_AT = [12.6, -8.6];
const KEEPER = GATE2.ids.boss, WIND = 'leviathan:0';
export const RUN = { x: X - 4.6, z: -445.2, y: 6.25 };   /* the run's stone: on the paving before the door, beside the way, between two of its lamps */
const STRUCK = { blows: 3, within: 8, reach: 2.6 };   /* so many blows, in so many seconds, are meant */

let door = null, ring = null, man = null, foe = null, open = 0, spots = false, blows = [], last = null, idle = 0;
const down = (id) => !!S.w.dead[id];

// ---- the door
function leaves() {
  const g = new THREE.Group(); g.name = 'act:door'; const side = [];
  for (const sx of [-1, 1]) {
    const M = new Mesher(3710 + sx), y = SLIT.y, H = SLIT.h;
    for (let i = 0; i < 4; i++) M.ink([0x3a3026, 0x42362a][i % 2], SURF.wood, 0.1).box(sx * (0.27 + i * 0.52), y + H / 2, 0, 0.25, H / 2, 0.14, 0, 0.7);
    for (let k = 0; k < 9; k++) { const v = y + 1.1 + k * 2.75; M.ink(0x2c2d30, SURF.slab, 0.08).box(sx * 1.04, v, 0.16, 1.03, 0.14, 0.05, 0, 0.8); for (let i = 0; i < 4; i++) M.ink(0x4a4c50, SURF.plain, 0.06).box(sx * (0.27 + i * 0.52), v, 0.22, 0.05, 0.05, 0.02); }
    const m = M.mesh('act:leaf'); m.castShadow = false; g.add(m); side.push([m, sx]);
  }
  const B = new Mesher(3713);
  for (const v of [1.5, 3.4, 5.6]) B.ink(0x4a3c2c, SURF.wood, 0.1).box(0, SLIT.y + v, 0.42, 2.3, 0.17, 0.13, 0, 0.8);
  const bars = B.mesh('act:bars'); g.add(bars);
  g.position.set(X, 0, SLIT.z - 0.5); G.scene.add(g);
  return { g, side, bars };
}
function tickDoor(dt) {
  const here = acting() && G.zone === 'vale'; if (!here) { if (door) door.g.visible = false; return; }
  if (Math.abs(G.player.pos.z - SLIT.z) > 700 && !door) return;
  door = door || leaves(); const want = barred() ? 0 : 1;
  if (open !== want) open = dt <= 0 || Math.hypot(G.player.pos.x - X, G.player.pos.z - SLIT.z) > 120 ? want : Math.min(want, open + dt / 3.4);
  if (want === 0) open = 0;
  /* the bars go up out of the way first, and then the leaves back into the wall */
  const a = Math.min(1, open / 0.35), b = Math.max(0, (open - 0.35) / 0.65), e = b * b * (3 - 2 * b);
  door.bars.position.y = a * 2.2; door.bars.visible = a < 1; for (const [m, sx] of door.side) { m.position.x = sx * 2.15 * e; m.visible = e < 0.999; } door.g.visible = open < 1;
}

// ---- the Warden
const folk = () => man || (man = G.folk.find((f) => f.id === 'captain'));
function stand(f, at, walk) {
  f.home.x = at.x; f.home.z = at.z; f.home.yaw = at.yaw;
  if (walk) { f.wander = 1; f.goal = f.home; f.goalT = 30; f.steps = true; return; }
  f.pos.set(at.x, heightOf(at), at.z); f.vel.set(0, 0, 0); f.yaw = at.yaw; f.wander = 0; f.goal = null; f.steps = false;
}
const heightOf = (at) => (at.z < -440 ? SLIT.y + 0.05 : heightAt(at.x, at.z));
function tickMan(dt) {
  const f = folk(); if (!f) return;
  const at = !acting() ? 'fire' : barred() ? 'post' : 'aside';
  if (f.gateAt !== at) {
    const walk = f.gateAt === 'post' && at === 'aside' && G.zone === 'vale' && f.dist(G.player) < 60; if (f.gateAt || at !== 'fire') stand(f, at === 'fire' ? FOLK.captain : at === 'post' ? POST : ASIDE, walk); f.gateAt = at;
    if (at === 'fire' && foe) stop();
  }
  if (f.steps && !f.goal) { f.steps = false; f.wander = 0; }
  if (at !== 'post') return;
  if (foe) return tickFight(dt, f);
  /* struck: a blow of yours that is swung at him, close and facing him. He is one of the Crown's people and cannot be hurt so */
  const p = G.player, act = p.act; if (G.zone !== 'vale' || !act || act === last || !p.hitting() || p.dead) return;
  const d = Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z); if (d > STRUCK.reach || Math.cos(p.yaw - p.yawTo(f)) < 0.4) return;
  last = act; say('parry', f.pos, 0.7); G.fx?.burst(f.centre(_a), [1.0, 0.8, 0.5], 8, 2.4, 0.03); f.yaw = f.yawTo(p);
  blows = blows.filter((t) => G.t - t < STRUCK.within); blows.push(G.t); utter(blows.length - 1); if (blows.length >= STRUCK.blows) fight(f);
}
/* the keeper's fight in a man's body: his health, his blows and how he answers one who only clicks are `KINDS.warden`'s, untouched; his
   size, his voice and his name are his own */
const kind = () => { const k = KINDS.warden; return { ...k, scale: 1.12, height: 2.05, radius: 0.5, mass: 3, bloodless: false, voice: null, idle: 'stand', name: 'Captain Ronan', loot: [], gold: [0, 0], unique: false }; };
function fight(f) {
  KINDS.act_warden = KINDS.act_warden || kind(); blows = [];
  const e = foe = new Foe({ id: 'act:warden', kind: 'act_warden', zone: 'vale', x: f.pos.x, z: f.pos.z, y: f.pos.y, yaw: f.yaw, look: { ...LOOKS.captain, bulk: 1.16 }, weapon: 'greatclub', stay: true });
  f.away = true; f.mute = true; f.rig.root.visible = false; idle = 0;
  /* he is beaten and not killed: at the end of his health he is done, and the way is yours */
  e.onDie = () => { e.release(); e.beaten = true; e.iframe = true; e.dead = true; e.act = null; if (G.boss === e) G.boss = null; };
  G.foes.push(e); G.actors.push(e); e.aggro(true);
}
/* what he says with a blow landing on him is not a talk: a line at the foot of the screen, in his words */
const utter = (k) => G.emit('note', '“' + SAID[k] + '”');
function stop() {
  const e = foe, f = folk(); foe = null; if (e) { e.release(); for (const L of [G.foes, G.actors]) { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); } if (G.player.target === e) G.player.target = null; if (G.boss === e) G.boss = null; e.dispose(); }
  if (f) { f.away = false; f.mute = false; }
}
function tickFight(dt, f) {
  const e = foe;
  if (!G.foes.includes(e)) { stop(); stand(f, POST); return; }   /* everyone was set back at their posts: he is at his */
  if (e.beaten) {
    const { x, y, z } = e.pos, yaw = e.yaw; stop(); f.pos.set(x, y, z); f.yaw = yaw; G.hitstop = 0.4; say('body_land', f.pos, 0.6);
    G.emit('spill', 'foe:act:warden', { x, y, z, zone: 'vale', gold: 0, loot: [['warden_brand', 1]], wait: 0.25 }); setFlag('ronan_beaten'); utter(3); leave(); return;
  }
  idle = e.ai === 'fight' ? 0 : idle + dt; if (idle > 4) { stop(); stand(f, POST); }
}
/* the way is open, by the paper, which he keeps, or by the blow */
export function leave() { if (!acting() || flag(LEAVE)) return; setFlag(LEAVE); if (count(PAPER)) take(PAPER); say('door', _a.set(X, 8, SLIT.z)); say('body_slam', _a, 0.6); G.hud.trackDirty = true; G.emit('save'); }
/* E at the door while it is barred: he has his say, and that is all of it */
function turned() { if (!barred()) return false; const f = folk(); if (foe) return true; f.yaw = f.yawTo(G.player); startTalk('captain', f); return true; }
wireDoor(leave);

// ---- the first ring, in the small gate
/* what has been done to it is seen on the floor (Session 3872: the page said the strokes were drawn back, or had run like wax, and the ring lay there as it was). As it is found: strokes cut
   out past the ring, and a circle closed round all of it. Mended: neither, the circle is open again on the side of the way in, and the light is steady. Taken from: the writing is
   gone but for a thin line, and what ran out of it lies dull on the stone */
function circle(how) {
  const M = new Mesher(3711), { x, z } = RING, y = RING.y + 0.038, TAU = Math.PI * 2;   /* (over the forge's own worn floor) */
  /* cut in the floor and not raised on it, so the room's fight is on the floor it always had */
  M.ink(0x2c2622, SURF.slab, 0.06).drum(x, y, z, 3.9, 3.9, 0.016, 40, true);
  const arc = (r, w, a0, a1, n, up) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n; M.box(x + Math.cos(a) * r, y + up, z + Math.sin(a) * r, w, 0.004, Math.abs(a1 - a0) / n * r / 2 + 0.01, -a, 1); } };
  if (how === 'tear') {
    M.ink(0x1d1714, SURF.slab, 0.04).drum(x, y + 0.016, z, 3.3, 3.3, 0.006, 40, true); M.ink(0x35302c, SURF.slab, 0.06).drum(x, y + 0.022, z, 2.5, 2.5, 0.006, 40, true);
    M.ink(0xffffff, SURF.gilt, 0); arc(2.9, 0.018, 0, TAU, 60, 0.026);
    const R = rng('act:ring:run'); M.ink(0x5a4630, SURF.plain, 0.08); for (let i = 0; i < 22; i++) { const a = R.range(0, TAU), l = R.range(0.25, 0.7), r = 3.15 + l / 2; M.box(x + Math.cos(a) * r, y + 0.024, z + Math.sin(a) * r, l / 2 + 0.2, 0.004, R.range(0.03, 0.08), -a, 1); }
  } else {
    M.ink(0xffffff, SURF.script, 0).drum(x, y + 0.016, z, 3.3, 3.3, 0.006, 40, true, 1);
    M.ink(0x35302c, SURF.slab, 0.06).drum(x, y + 0.022, z, 2.5, 2.5, 0.006, 40, true);
    M.ink(0xffffff, SURF.script, 0).drum(x, y + 0.028, z, 0.8, 0.8, 0.006, 16, true, 1);
    M.ink(0xffffff, SURF.gilt, 0); const open = how === 'seal' ? 0.42 : 0; arc(2.36, 0.03, -Math.PI / 2 + open, TAU - Math.PI / 2 - open, 48, 0.03);
    if (how !== 'seal') { arc(3.78, 0.035, 0, TAU, 72, 0.022); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, l = i % 3 ? 0.42 : 0.7, r = 3.1 + l / 2; M.box(x + Math.cos(a) * r, y + 0.026, z + Math.sin(a) * r, l / 2, 0.004, 0.045, -a, 1); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; M.box(x + Math.cos(a) * 1.55, y + 0.03, z + Math.sin(a) * 1.55, 0.72, 0.004, 0.03, -a, 1); } }
  }
  const m = M.mesh('act:ring'); m.castShadow = false; m.userData.how = how; G.scene.add(m); return m;
}
const first = () => { if (!down(KEEPER)) { G.emit('note', 'The keeper stands between you and the ring.'); say('deny'); } else startTalk('sigil', null, new V3(RING.x, RING.y + 0.4, RING.z)); };
/* its keeper down is what the errand waited for, whenever that was */
const errand = (fell) => { if (acting() && stage(SPINE.ring) === 10 && (fell === true || down(KEEPER))) setStage(SPINE.ring, 20); };

// ---- the way off the tall ruin (the hall's own ring is the seal: game/sealmoment.js; the stones its light wakes are world/oldstones.js's)
/* and once the stone on the tall ruin has given the great jump, the way off its roof: it cannot be used up there, the glide is the stone after, and
   the climb down killed both times it was tried (Session 3822) */
const foot = () => { G.control = false; fadeTo(1, 0.6, () => { place(G.player, TALL.x - 1, TALL.z + 25, 0); fadeTo(0, 0.9); G.control = true; G.emit('save'); }); };
function spotsOnce() {
  if (spots) return; spots = true;
  addSpot({ id: 'act:ring', zone: 'gate2', x: RING.x, z: RING.z, y: RING.y, r: 3.6, label: 'Examine the ring of marks', when: acting, act: first });
  addSpot({ id: 'act:down', zone: 'vale', x: TALL.x, z: TALL.z, get y() { return heightAt(TALL.x, TALL.z) + TALL.top; } /* asked as it is wanted: a game may be taken up in another region, whose land it would be read off (Session 3898) */, r: 2.8, ruin: true, label: 'Go down to the foot of the tower', when: () => acting() && !!S.c.leap && G.t > G.player.upT /* (not in the stone's own moment: fx/awaken.js) */, act: foot });
}

/* who is not here while the act is on: the Warden, who is a man outside, and what an opened ring let out at this door, which is shut
   (the hall's dead go by its own guard's flag: world/gatekeepers.js) */
const keep = (rows) => (acting() ? kneeling(rows.filter((o) => o.id !== 'warden' && !/^torn:/.test(o.id))) : rows);
/* the ring fort's dead, in the act: all of them on their knees toward the great gate, by the compass and through the rock, and a fifth by
   the foot of the stair with its face to a bare wall, so that the first thing seen down there is one of the dead praying at nothing (Session 3799) */
/* and the ways through it, for whoever follows you (world/valefour.js, `place`): the chamber, the gallery, the broad stair up east, the house and its door, the green (Session 4138) */
{ const S = RATH.stair, W = RATH.well, D = RATH.F - RATH.deep, F = RATH.F, H = RATH.house, z = RATH.line[1][1], up = W.x + W.n * W.tread;
  ways('rath', { x: RATH.x, z: RATH.z, r: 20, at: () => [[-884.2, z, D], [-888, z, D], [-891, z, D], [S.x, z, D], [S.x, S.z, D], [W.x - 0.6, S.z, D], [up + 0.7, S.z, F], [H.x + H.r + 0.7, S.z, F], [-882, -325, F], [-890, -327, F], [-896.5, -324, F], [-896.5, -315, F], [-888, -311.5, F], [-879, -319.8, F]] }); }
const toGate = (x, z) => Math.atan2(-(X - x), -(SLIT.z - z));
function kneeling(rows) {
  const out = [], F = { x: RATH.stair.x + 1.7, z: RATH.stair.z + 2.4 }; let last = -1;
  /* the four at the burnt farm are the first errand there is, met at level 1 with what the crypt gave: a little less in each than an outlaw has (Session 3799) */
  if (stage(SPINE.bram) < 15) rows = rows.map((o) => (/^farmstead:[0-2]$/.test(o.id) ? { ...o, hp: 42 } : o));
  for (const o of rows) { if (/^rath:[0-3]$/.test(o.id)) { out.push({ ...o, yaw: toGate(o.x, o.z), sight: 5, alone: true, knees: true /* (of 12.5, and deaf to its neighbours: its face is to a wall and it is at its prayers. Go quietly and they are met one or two at a time) */ }); last = out.length - 1; if (o.id === 'rath:3') out.push({ ...o, id: 'rath:4', x: F.x, z: F.z, yaw: toGate(F.x, F.z), lead: false, sight: 5, alone: true, knees: true }); } else out.push(o); }
  return out;
}
// ---- the marks in the ring fort's cellar, touched (Session 4138). Michael: "When you touch the marks on the floor, it seems like it triggers the great
// gate to 'begin burning'. It doesn't feel like touching it is a big deal / there is no animation or anything. I'm not understanding what is meant by this
// happening." So the thing is shown from end to end. You go down on a knee and lay a hand on the floor; the ring takes light from under it, both ways
// round; and out of the ring a line of the same writing runs along the floor, round the turn, up the stair and out over the green toward the great gate,
// no faster than you can go after it. Come up, and there the gate takes fire (world/act-stir.js). It stays lit, its light always going the one way, until Edna has
// written it down. Nothing of it is saved: the errand's own stage says whether it is lit. The view is never turned
const HAND = { hold: 1.5, down: 0.32, off: 1.05, ring: [0.3, 1.15], from: 1.2, pace: 6.5, wide: 0.26 };
const KNEE = { crouch: 0.74, lean: 1.1, head: -0.55, twist: 0.6 };   /* as at a stone that lies (fx/awaken.js) */
let lit = null, touchT = -1, stood = null, held = null, turn = 0;
const ramp = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const kneel = (P) => { const t = touchT, k = ramp(t, 0, HAND.down) * (1 - ramp(t, HAND.off, HAND.hold)); P.rw = k; P.rd.set(0.1, -0.6, -0.75); P.rh.set(0.16, 0.07, -0.62); P.lw = k * 0.9; P.lh.set(-0.2, 0.27, -0.16); P.crouch = KNEE.crouch * k; P.lean = KNEE.lean * k; P.head = KNEE.head * k; P.twist = KNEE.twist * k; };
const letUp = () => { if (!held) return; held.rapt = false; if (held.pose === kneel) held.pose = null; held = null; };
/* the way the light goes: points a step apart, [x, y, z], from the ring's edge to the land before the gap; on the stair up each riser and along each tread */
function lightWay() {
  const C = RATH.chamber, W = RATH.well, S = RATH.stair, D = RATH.F - RATH.deep + 0.05, r = 1.5, gx = S.x, z0 = C.z, z1 = W.z, L = [], to = (x, z, y) => L.push([x, y, z]);
  const line = (ax, az, bx, bz, y) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.3)); for (let i = 0; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; to(x, z, y); } }, arc = (x, z, a0, a1, y) => { for (let i = 0; i < 9; i++) { const a = a0 + (a1 - a0) * i / 9; to(x + Math.cos(a) * r, z + Math.sin(a) * r, y); } };
  line(C.x - 0.55 - 1.5, z0, gx + r, z0, D); arc(gx + r, z0 - r, PI / 2, PI, D); line(gx, z0 - r, gx, z1 + r, D); arc(gx + r, z1 + r, PI, PI * 1.5, D); line(gx + r, z1, W.x + W.tread - 0.1, z1, D);
  for (let m = 1; m <= W.n; m++) { const x = W.x + m * W.tread - 0.05, y = D + (m - 1) * W.rise; to(x, z1, y); to(x, z1, y + W.rise); }
  const top = L.length, x1 = RATH.x + RATH.counter[2] + 1, go = Math.atan2(SLIT.z - z1, X - x1); line(W.x + W.n * W.tread + 0.3, z1, x1, z1, null);
  for (let i = 0; i < 90; i++) { const k = Math.min(1, i / 25) * go; const q = L[L.length - 1]; to(q[0] + Math.cos(k) * 0.3, q[2] + Math.sin(k) * 0.3, null); }
  return { L, top };
}
function light() {
  const { L, top } = lightWay(), n = L.length, P = [], A = [], I = [], at = [0]; let dx = -1, dz = 0;
  for (let i = 0; i < n; i++) if (L[i][1] === null) { L[i][1] = heightAt(L[i][0], L[i][2]) + 0.07; L[i].land = true; }
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]));
  for (let i = 0; i < n; i++) {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l > 0.02) { dx = (b[0] - a[0]) / l; dz = (b[2] - a[2]) / l; }
    for (const s of [-1, 1]) { const x = L[i][0] - dz * s * HAND.wide, z = L[i][2] + dx * s * HAND.wide; P.push(x, L[i].land ? heightAt(x, z) + 0.07 : L[i][1], z); A.push(at[i], s, i >= top ? 1 : 0); }
    if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const un = { uTime: U.uTime, noiseTex: U.noiseTex, uC: { value: new V3(...GLOW.wind) }, uRun: { value: 0 }, uEnd: { value: at[n - 1] }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) } }, opt = { uniforms: un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const line = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...opt, vertexShader: 'attribute vec3 way; varying vec3 vW; void main(){ vW = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D noiseTex; uniform float uTime; uniform float uRun; uniform float uEnd; uniform vec3 uC; varying vec3 vW;
${SIGNS}
      void main(){
        float s = vW.x, y = vW.y * 0.5 + 0.5, front = uRun - s; if (front < 0.0) discard;
        float px = clamp(fwidth(s) / 0.34, 0.01, 1.0), e = clamp(px * 0.7, 0.03, 0.4), sign = mix(signAt(vec2(s / 0.34, clamp((y - 0.16) / 0.68, 0.0, 1.0)), e, 5.0), 0.3, smoothstep(0.35, 0.9, px));
        float pw = fwidth(y), rw = max(0.022, pw * 0.8), rim = (smoothstep(rw + pw, rw, abs(y - 0.1)) + smoothstep(rw + pw, rw, abs(y - 0.9))) * clamp(0.05 / rw, 0.3, 1.0), halo = exp(-abs(y - 0.5) * 7.0);
        float lead = exp(-front * 1.1), beat = fract(uTime * 0.7 - s * 0.085), go = beat * beat * beat;   /* (what moves in it moves one way: out) */
        float k = (sign * 1.1 + rim * 0.6) * (0.42 + 1.5 * go + 2.2 * lead) + halo * (0.04 + 0.1 * go + 0.55 * lead);
        k *= (1.0 - 0.6 * smoothstep(0.3, 0.9, px)) * smoothstep(uEnd, uEnd - 30.0, s) * smoothstep(0.0, 0.3, s) * (1.0 + 0.5 * vW.z) * (0.72 + 0.56 * texture2D(noiseTex, vec2(s * 0.11, y * 0.06)).r); gl_FragColor = vec4(uC * k, 1.0);
      }` }));
  /* the ring's own cuts, lit from under the hand both ways round: the same shape as is cut there, laid over it */
  const cut = G.scene.getObjectByName('act:marks'), ring = cut && new THREE.Mesh(cut.geometry, new THREE.ShaderMaterial({ ...opt, vertexShader: 'varying vec3 vQ; void main(){ vQ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime; uniform vec4 uRing; uniform vec3 uC; varying vec3 vQ;
      void main(){ vec2 d = vQ.xz - uRing.xy; float a = abs(mod(atan(d.x, d.y) - uRing.z + 9.42477796, 6.2831853) - 3.14159265) / 3.14159265, f = uRing.w * 1.15 - a; if (f <= 0.0) discard;
        gl_FragColor = vec4(uC * (0.85 + 2.6 * exp(-f * 7.0) * step(uRing.w, 0.999) + 0.35 * sin(uTime * 2.2 - a * 5.0)), 1.0); }` }));
  /* and the floor about it, lit by it: brightest along the ring, gone a metre off */
  const hg = new THREE.PlaneGeometry(6, 6); hg.rotateX(-PI / 2); hg.translate(RATH.chamber.x - 0.55, RATH.F - RATH.deep + 0.045, RATH.chamber.z);
  const pool = new THREE.Mesh(hg, new THREE.ShaderMaterial({ ...opt, vertexShader: 'varying vec3 vQ; void main(){ vQ = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform sampler2D noiseTex; uniform float uTime; uniform vec4 uRing; uniform vec3 uC; varying vec3 vQ;
      void main(){ vec2 d = vQ.xz - uRing.xy; float r = length(d), a = abs(mod(atan(d.x, d.y) - uRing.z + 9.42477796, 6.2831853) - 3.14159265) / 3.14159265, f = smoothstep(0.0, 0.12, uRing.w * 1.15 - a), e = abs(r - 1.28);
        gl_FragColor = vec4(uC * f * (0.5 * exp(-e * 5.0) + 0.1 * exp(-e * 1.6)) * smoothstep(3.0, 2.0, r) * (0.7 + 0.6 * texture2D(noiseTex, vQ.xz * 0.35).r) * (1.0 + 0.15 * sin(uTime * 1.9)), 1.0); }` }));
  const out = new THREE.Group(); out.name = 'act:touched'; for (const m of [line, ring, pool]) if (m) { m.frustumCulled = false; m.renderOrder = 6; m.castShadow = false; out.add(m); } G.scene.add(out);
  const C = RATH.chamber, y = RATH.F - RATH.deep;
  /* and its light on the walls: it goes with the front of the line, and when that is out on the land it lies in the ring */
  const lamp = { zone: 'vale', x: C.x - 0.55, y: y + 0.5, z: C.z, glow: true, dark: 1, r: 0, reach: 9, color: GLOW.wind, of: null, took(l) { this.of = l; } }; GLOWS.push(lamp);
  return { out, un, lamp, L, at, n, top, home: [lamp.x, lamp.y, lamp.z] };
}
function begin(p) {
  touchT = 0; const C = RATH.chamber, cx = C.x - 0.55, dx = p.pos.x - cx, dz = p.pos.z - C.z, d = Math.hypot(dx, dz);
  /* to the nearest of it: outward for one who stands within the ring */
  const s = d < 1.28 ? -1 : 1, yaw = d > 0.05 ? Math.atan2(dx * s, dz * s) : p.yaw; held = p; p.rapt = true; p.pose = kneel; turn = yaw; p.vel.x = p.vel.z = 0; p.sneak = false; if (p.armed) { p.armed = false; p.keepOut = false; } p.upT = Math.max(p.upT || 0, G.t + HAND.hold);
  lit.un.uRing.value.set(cx, C.z, Math.atan2(p.pos.x - Math.sin(yaw) * 0.62 - cx, p.pos.z - Math.cos(yaw) * 0.62 - C.z), 0); lit.did = 0;
}
function tickMarks(dt) {
  const p = G.player, k = acting() && G.zone === 'vale' && G.built ? stage(SPINE.marks) : -1, by = k >= 10 && k < 100 && Math.hypot(p.pos.x - RATH.x, p.pos.z - RATH.z) < 160, near = by && k >= 15;
  if (held && (held !== p || p.dead || !near || touchT >= HAND.hold)) letUp();
  if (by && !lit && G.scene.getObjectByName('act:marks')) lit = light();
  if (near && lit && stood === 10 && k === 15 && Math.hypot(p.pos.x - lit.home[0], p.pos.z - lit.home[2]) < 3 && p.pos.y < RATH.F - 2) begin(p); else if (near && touchT < 0) touchT = 1e3;   /* (a game taken up again finds it lit from end to end) */
  if (k >= 0) stood = k; if (k >= 0 && k < 15) touchT = -1;
  if (!lit) return; lit.out.visible = by; if (!near) { lit.un.uRun.value = lit.un.uRing.value.w = lit.lamp.r = 0; return; }   /* (drawn dark before the touch, so that its shaders are ready when the hand comes down) */
  if (held) { p.vel.x = p.vel.z = 0; const d = Math.atan2(Math.sin(turn - p.yaw), Math.cos(turn - p.yaw)); p.yaw += d * Math.min(1, dt * 11); }
  const was = touchT, t = (touchT += dt), { un, lamp, L, at } = lit, run = t > 900 ? 1e3 : Math.max(0, t - HAND.from) * HAND.pace, c = (a) => was < a && t >= a;
  un.uRun.value = run; un.uRing.value.w = t > 900 ? 1 : ramp(t, HAND.ring[0], HAND.ring[1]);
  if (c(HAND.ring[0])) { say('sigil_seal', p.pos, 0.9); G.cam.shake?.(0.16); }
  if (c(HAND.from)) {
    say('gate_call', p.pos, 0.8); G.cam.shake?.(0.3); const C = RATH.chamber, f = G.fx && G.fx.soft;   /* the old roof feels it: dust out of its joints, all down the way */
    if (f) for (let i = 0; i < 150; i++) { const a = Math.random() * 6.283, in_ = i < 90, r = 1 + Math.random() * 2.2; f.emit(in_ ? C.x + Math.cos(a) * r : RATH.stair.x + Math.random() * 8 - 1, RATH.F - 1.2 - Math.random() * 0.4, in_ ? C.z + Math.sin(a) * r : C.z + Math.random() * 3 - 1.5, 0, -0.4 - Math.random() * 0.5, 0, 1.0 + Math.random() * 0.6, 0.018 + Math.random() * 0.03, 0.34, 0.3, 0.25, 0.5, 1.4, 1.5); }
  }
  /* where the front of it is */
  let [x, y, z] = lit.home; const out = run > at[lit.top] + 6;
  if (run > 0 && !out) { let i = 1; while (i < lit.n - 1 && at[i] < run) i++; [x, y, z] = L[i]; y += 0.45; if (G.fx && G.fx.glow && Math.random() < dt * 60) G.fx.glow.emit(x + Math.random() * 0.5 - 0.25, y - 0.35, z + Math.random() * 0.5 - 0.25, 0, 0.5 + Math.random() * 0.8, 0, 0.7, 0.04, 0.8, 0.86, 0.9, 1, 0, 0.6); }
  lamp.x = x; lamp.y = y; lamp.z = z; lamp.r = un.uRing.value.w * (run > 0 && !out ? 0.62 : t < 900 && run === 0 ? 0.8 : 0.42); const l = lamp.of; if (l && l.of === lamp) l.position.set(x, y + 0.5, z);
}
G.on('continue', () => { letUp(); touchT = -1; stood = null; });
/* The new order brings you to each of the great fights younger than the old one did, so in the act each is made to your measure: the
   same count of blows to bring it down and the same share of your health in each of its own, as when it was last found fair (Session
   3799; the entry has the figures). Of its health, and of its strength */
const EASE = { 'faolchu:0': [0.76, 0.76], 'leviathan:0': [0.52, 0.7], 'embers:giant': [0.7, 0.58], 'gate2:warden': [1.1, 0.78] };
/* (the Warden is the first of them met: his figures are Session 3934's, measured with the character of that step. The fire elemental that stood there before him, at 0.7 and 0.56, beat both who walked the act, five times between them; so did the crowds of the Crypt of
   Embers, who get up again, four times: each of those strikes three quarters as hard. Session 3822) */
const CROWD = /^embers:(ash|stair|wet|drip|dark):/;
function ease() { if (acting()) for (const f of G.foes) { const k = EASE[f.id] || (CROWD.test(f.id) ? [1, 0.75] : null); if (!k || f.eased) continue; f.eased = true; f.hpMax = Math.round(f.hpMax * k[0]); f.hp = f.hpMax; f.power *= k[1]; } }
G.on('foes', ease);
function tick(dt) {
  tickMan(dt); tickDoor(dt); tickMarks(dt); Wake.update(dt); if (acting()) spotsOnce();
  const on = acting() && G.zone === 'gate2'; if (on && (!ring || ring.userData.how !== S.w.sigil)) { if (ring) { G.scene.remove(ring); ring.geometry.dispose(); } ring = circle(S.w.sigil); } if (ring) ring.visible = on;
}
G.on('death', (a) => { if (a.id === KEEPER) errand(true); /* (told before the world's row has it) */ }); G.on('quest', errand);
{ const [x, z] = farmAt(FARMSTEAD.fire.x, FARMSTEAD.fire.z); markAt('act_farm', { x, z }); markAt('act_iron', { x, z }); /* (the farm, and not the tongs: they are to be found; Session 3977) */ }
markAt('act_rath', { x: RATH.stair.x, z: RATH.stair.z }); markAt('act_out', { x: RATH.stair.x, z: RATH.stair.z });
markAt('act_north', { x: X, z: SLIT.z + 2 }, 'gate', () => spotOf('sigil') || false);   /* and inside, its ring */
wireAct({ gate: { tick, keep, turned, talk: TALKS.captain } });
