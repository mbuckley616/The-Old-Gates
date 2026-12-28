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
//   the hall        its own guard and the Sky Leviathan (two flags of theirs, set by `begin`), no dead and no Warden (`keep`). Its ring,
//                   once the Leviathan is down, gives the light, which wakes the stones in the world, and teaches no move (his rule, 27
//                   Dec: a gate gives its element; "each move is earned at a place of its own")
//   the three stones  the run's, A STAND-IN beside the way up to this door until the story finds its place (docs/story/the-glide-and-the-
//                   great-jump.md, "Still open"); the great jump's on the tall ruin's roof, where one stood already; and the glide's milestone (world/oldroad.js)
// It says nothing that was not already said somewhere in the game: a word of this is Michael's to write.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag, count, take } from '../game/state.js';
import { stage, setStage } from '../game/quests.js';
import { acting, barred, LEAVE, LIT, PAPER, SPINE, Steps, markAt, wireAct } from '../game/act-one.js';
import { addSpot, spotOf, startTalk, fadeTo, place } from '../game/play.js';
import { Foe, KINDS } from '../actors/foes.js';
import { LOOKS } from '../actors/folk.js';
import { SITES, FOLK, TALL } from './layout.js';
import { heightAt } from './land.js';
import { GATE2 } from './gate2.js';
import { RATH } from './rath.js';
import { FARMSTEAD, farmAt } from './farmstead.js';
import { STRUCK as SAID, TALKS, wireDoor } from '../game/act-one-talk.js';
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';
import { Wake } from './gateawake.js';   /* what the hall does when its ring gives its light */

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

// ---- the hall's ring (the stones its light wakes are world/oldstones.js's)
const WARM = 'The old carving warms under your hand.', SPENT = 'The stone is warm, and has no more to give you.';
function given(x, y, z) { const p = G.player; p.mp = p.mpMax; say('heal', p.pos); G.fx?.burst(_a.set(x, y, z), [1.0, 0.72, 0.3], 26, 2.4, 0.07); G.emit('note', WARM); G.emit('save'); }
/* E at the hall's ring: true where this has answered for it (game/play.js) */
function light(s) {
  if (!acting()) return false;
  if (!down(WIND)) { G.emit('note', 'The keeper stands between you and the ring.'); say('deny'); } else if (flag(LIT)) G.emit('note', SPENT); else { setFlag(LIT); G.player.mp = G.player.mpMax; G.emit('note', WARM); G.emit('save'); Steps.windDone(); Wake.begin(s); /* and the hall answers (Session 3831) */ }
  return true;
}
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
/* the ring fort's dead, in the act: all of them on their knees toward the great gate, by the compass and through the rock, and a fifth at
   the foot of the stair with its face to a bare wall, so that the first thing seen down there is one of the dead praying at nothing (Session 3799) */
const toGate = (x, z) => Math.atan2(-(X - x), -(SLIT.z - z));
function kneeling(rows) {
  const out = [], K = RATH.stair, F = { x: K.x + 0.25, z: RATH.line[0][1] + 0.5 }; let last = -1;
  /* the four at the burnt farm are the first errand there is, met at level 1 with what the crypt gave: a little less in each than an outlaw has (Session 3799) */
  if (stage(SPINE.bram) < 15) rows = rows.map((o) => (/^farmstead:[0-2]$/.test(o.id) ? { ...o, hp: 42 } : o));
  for (const o of rows) { if (/^rath:[0-3]$/.test(o.id)) { out.push({ ...o, yaw: toGate(o.x, o.z), sight: 5, alone: true, knees: true /* (of 12.5, and deaf to its neighbours: its face is to a wall and it is at its prayers. Go quietly and they are met one or two at a time) */ }); last = out.length - 1; if (o.id === 'rath:3') out.push({ ...o, id: 'rath:4', x: F.x, z: F.z, yaw: toGate(F.x, F.z), lead: false, sight: 5, alone: true, knees: true }); } else out.push(o); }
  return out;
}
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
  tickMan(dt); tickDoor(dt); Wake.update(dt); if (acting()) spotsOnce();
  const on = acting() && G.zone === 'gate2'; if (on && (!ring || ring.userData.how !== S.w.sigil)) { if (ring) { G.scene.remove(ring); ring.geometry.dispose(); } ring = circle(S.w.sigil); } if (ring) ring.visible = on;
}
G.on('death', (a) => { if (a.id === KEEPER) errand(true); /* (told before the world's row has it) */ }); G.on('quest', errand);
{ const [x, z] = farmAt(FARMSTEAD.fire.x, FARMSTEAD.fire.z), [ix, iz] = farmAt(...IRON_AT); markAt('act_farm', { x, z }); markAt('act_iron', { x: ix, z: iz }); }
markAt('act_rath', { x: RATH.stair.x, z: RATH.stair.z }); markAt('act_out', { x: RATH.stair.x, z: RATH.stair.z });
markAt('act_north', { x: X, z: SLIT.z + 2 }, 'gate', () => spotOf('sigil') || false);   /* and inside, its ring */
wireAct({ gate: { tick, keep, turned, light, talk: TALKS.captain } });
