/* global THREE */
// The giant spider of the Deepwood (Session 3449). Michael, a note on his control room, 23 Dec 2026, whole: "Giant
// spiders that create spider webs should be creatures in the deepwood forest / any tall-tree forest. They should be
// able to ambush from above by jumping down onto you, and/or be able to charge you on the forest floor. They should
// have a leap attack where they can cover ground quickly, and if they pounce, a powerful bite attack that applies
// poison damage as well. One attack could be a web-shooting attack, where if you are hit, you get enveloped in
// webbing, and can be dragged to a tree, and attached to a web / strung up from a branch. You should be able to click
// rapidly to free yourself, but it should take ~10-15 seconds of fast clicking (some sort of meter that depletes when
// not actively clicking), and if you are raised into the air / onto a web and bitten there, then instant death.
// Spiders should be fast and deal high damage, but very weak to swords/arrows. Seeing a large spider web with a few
// animal carcasses / human bodies webbed up on them should make you want to run in the opposite direction."
//
// That note is the design, and this file is the creature: its row, and the mind that orders what it does (`think`,
// as the newest fights have). Its body is actors/spider-body.js; where it lives is world/nests.js; being pinned,
// wrapped and hung is actors/taken.js, which every grab in the game is built on.
//
//   On a trunk  It waits head-down on a great tree, six metres up. One who walks under (`SP.under`) is dropped on:
//               it shivers and rattles first (`SP.twitch`), then comes down its line, steering for you until the
//               last `SP.commit` of a second. A roll as it lands, or simply not being there, and it lands beside
//               you, spent. One who is seen and does not come under is come down to, after `SP.patience`.
//   The leap    On the ground it is quicker than you are at a sprint. From five to fifteen metres it gathers
//               (`LEAP.tell`) and leaps where you will be. Landed on, you are borne down and bitten, hard, and
//               poisoned. A raised shield throws it back; a roll leaves it spent beside you.
//   The bite    Close, it rears and strikes: a lighter bite, and a shorter poison.
//   The web     From six to twenty metres, with a great tree near, it rears right up, brings its hind-body under it
//               and throws a strand. It can be rolled, a shield or a trunk stops it. Hit, you are wrapped: it drags
//               you to the tree, climbs it and hangs you from the trunk, then turns head-down above you and comes
//               down to bite. That bite is death, `SP.kill` seconds after the strand took you, never sooner.
//   Loose       Bound, each press of `attack` works you loose (actors/taken.js, `SLIP`: twelve seconds at six presses
//               a second, less for a quicker hand, and the meter runs down while you rest). Loose in the air you
//               fall and land on your feet, and the spider is a second finding out.
//   Weak        Twenty-eight health and no armour: two sword blows or two arrows. One on a trunk that is shot
//               comes down to you.
//
// Rolls that decide a thing come off a stream of its own (its id, the day, a count). No window is under 150 ms: the
// shortest is the drop's commit, 300. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { Actor } from './actor.js';
import { buildSpider, SpiderAnim } from './spider-body.js';
import { strike } from '../game/combat.js';
import { canTake, take, seize, hold, hurt, free, bind, SLIP } from './taken.js';
import { Zones } from '../world/collide.js';
import { S, poison } from '../game/state.js';
import { trunkAt, footOf, barkAt, ontoBark, nearestGreat } from '../world/trunks.js';
import { lambert } from '../render/shared.js';
import { clamp, damp, dampAngle, angDelta, lerp, sat, smooth, rng } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _t = {};
export const SP = {
  perch: 6.2, under: 7.5, twitch: 0.7, patience: 4.5, dropT: 0.85, commit: 0.3, catch: 1.5, track: 9, trackTo: 0.62, spent: 0.9,
  climb: 5.5, down: 7, treeFar: 30,
  maulTell: 0.55, maul: 1.3, after: 2.6, flee: 1.1, spring: 7,
  webCd: 13, webV: 24, line: 2.6, reel: 3, dragV: 8, haulV: 5.6, haulMost: 9, most: 40,
  hang: 3.3, above: 4.4, kill: 16, creep: 5, over: 1.75, biteTell: 0.7, fed: 1.3,
  venom: { bite: 6, maul: 10 },
  home: 46,
};
/* its blows. `hit` is when each lands, so that the mark of a blow about to land is shown as every foe's is
   (actors/foes.js, `tell`) and anything that reads a foe's blow reads these. None is swept as a blade is (`noHit`):
   each is resolved here, once */
const BITE = { name: 'bite', pose: 'rear', tell: 0.44, hit: [0.44, 0.52], dur: 0.95, dmg: 1.5, post: 1.2, reach: 2.6, surge: 9, noHit: true, sfx: 'bear_snap', stop: 0.07 };
const LEAP = { name: 'leap', tell: 0.5, speed: 19, near: 5, far: 15.5, high: 0.16, dmg: 0.5, post: 1.6, big: true, heavy: true, noHit: true, stop: 0.09 };
const WEB = { name: 'web', pose: 'spit', tell: 0.8, hit: [0.8, 0.86], dur: 1.35, near: 6, far: 21, heavy: true, noHit: true };
const WEBHIT = { dmg: 0.12, post: 0, shot: true, web: true, stop: 0.04 };
const MAUL = { dmg: 2.3, post: 0, big: true, stop: 0.1 }, KILL = { dmg: 999, post: 0, big: true, unblockable: true, stop: 0.14 };
export const SPIDER_MOVES = { BITE, LEAP, WEB };
/* Its row (actors/foes.js, `KINDS`). Fast, frail, and it hits hard: half again your sprint, a wolf's health, no armour
   and little footing. Its name is a plain draft */
/* very weak to arrows: an arrow does 1.8 times its harm to it, so two loosed at a tap kill it, as two blows of a sword
   do. The rest is taken as the blow lands (the bus's 'hit' comes before the count of who is down). The table of what
   each kind takes (`TAKES`, game/combat.js) is not used: the pack measures weapons against each other by it */
export const PIERCED = 0.8;
let pierces = false;
function pierce(att, tgt, dmg, def) { if (tgt && tgt.type === 'spider' && !tgt.dead && def && def.shot && !def.word && !def.spell) tgt.hp -= dmg * PIERCED; }
export const SPIDER = { arboreal: true /* it lives on the great trees: what keeps keepers and trunks apart leaves it be */, hp: 26, power: 13, posture: 26, staggerDur: 1.6, radius: 0.95, height: 1.5, nose: 1.15, mass: 1.5, walk: 1.7, run: 10.5, fight: 4.4, turn: 9, sight: 24, leash: 75, keep: 4.5, gap: [0.55, 1.15], moves: [], gold: [0, 0], loot: [], idle: 'stand', voice: 'stalker_hiss', cry: 'stalker_rattle', dies: 'stalker_shriek', name: 'Giant Spider' };

const roll = (f) => rng('sp:' + f.id + ':' + (++f.sp.n) + ':' + S.w.day);
const groundAt = (f, x, z, y = 1e9) => Zones[f.zone].groundAt(x, z, y);
const still = (f, dt, k = 9) => { f.vel.x = damp(f.vel.x, 0, k, dt); f.vel.z = damp(f.vel.z, 0, k, dt); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- silk: a line between two points, and what wraps the one it has
const silkMat = () => lambert({ color: 0xd9d7cb });
function makeLine(r = 0.022) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 5, 1, true), silkMat()); m.visible = false; m.frustumCulled = false; G.scene.add(m); return m; }
const UPV = new V3(0, 1, 0);
function drawLine(m, a, b) { const l = a.distanceTo(b); if (l < 0.02) { m.visible = false; return; } m.visible = true; m.position.copy(a).lerp(b, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UPV, _c.copy(b).sub(a).multiplyScalar(1 / l)); }
/* the wrapping: a pale shell about the body from the knees to the shoulders, bound round with thicker turns */
function makeCocoon() {
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(0.05 + 0.3 * Math.sin(Math.PI * (0.08 + 0.84 * u)) ** 0.7, (u - 0.5) * 1.3)); }
  const geo = new THREE.LatheGeometry(pts, 10), col = new Float32Array(geo.attributes.position.count * 3), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const band = Math.sin(P.getY(i) * 31 + P.getX(i) * 9) > 0.2 ? 1 : 0.8; col[i * 3] = 0.82 * band; col[i * 3 + 1] = 0.81 * band; col[i * 3 + 2] = 0.74 * band; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, lambert({ vertexColors: true, transparent: true, opacity: 0.9 })); m.visible = false; m.frustumCulled = false; m.castShadow = true; G.scene.add(m); return m;
}
function drawCocoon(m, o, k, worn) {
  const b = o.rig && o.rig.bones; if (!b || !b.hips || !b.chest || k <= 0.01) { m.visible = false; return; }
  const hp = _a.setFromMatrixPosition(b.hips.matrixWorld), ch = _b.setFromMatrixPosition(b.chest.matrixWorld), ax = _c.copy(ch).sub(hp); const l = ax.length() || 1; ax.multiplyScalar(1 / l);
  m.visible = true; m.position.copy(hp).addScaledVector(ax, 0.12); m.quaternion.setFromUnitVectors(UPV, ax);
  const w = (0.55 + 0.45 * k) * (1 - 0.16 * worn); m.scale.set(w, 0.5 + 0.5 * k, w); m.material.opacity = (0.55 + 0.37 * k) * (1 - 0.45 * worn);
}

// ---- on a trunk: its place is a height and a side of one tree
function onTrunk(f, head) {
  const g = f.sp, T = g.tree, y = footOf(T) + g.h; barkAt(T, y, g.ang, 0, f.pos);
  g.up = g.upV.set(Math.cos(g.ang), 0, Math.sin(g.ang)); g.fwd = g.fwdV.set(0, head, 0); g.surface = g.onBark; f.vel.set(0, 0, 0);
  f.yaw = Math.atan2(g.up.x, g.up.z);   /* what its heading is counted as, for a blow's side: out from the bark */
}
function toGround(f) {
  const g = f.sp; g.state = 'ground'; g.up = null; g.fwd = null; g.surface = null; g.feet = 'plant'; g.pose = 'stand'; g.tense = 0; g.turnK = 12; f.act = null;
}
/* off the bark, a body's width out, so that the land's rule has it clear of the trunk */
function offTrunk(f, out = 1.5) { const g = f.sp; if (!g.tree) return; const c = trunkAt(g.tree, f.pos.y, _t); f.pos.x = c.x + Math.cos(g.ang) * (c.r + out); f.pos.z = c.z + Math.sin(g.ang) * (c.r + out); }
/* where the one of the jump-in `spider` stands, in the close wood north of the road, and where one stands to meet it */
export const SPIDER_AT = { x: -430, z: -800, yaw: Math.atan2(-14, -14), from: [14, 14] };
/* the tree it would string one up on: the nearest great tree to them, if one is near */
const treeFor = (o) => nearestGreat(o.pos.x, o.pos.z, SP.treeFar);

const sees = (f, tg, d) => !!tg && !tg.dead && d < f.sight * (tg.sneak ? 0.45 : 1) && Zones[f.zone].sight(f.pos.x, f.pos.y + 1.2, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z);
const begin = (f, mv, more) => { const a = f.startMove(mv); a.rate = 1; a.did = false; if (more) Object.assign(a, more); f.lastHeavy = !!mv.heavy; return a; };
const spend = (f, secs) => { f.sp.spentT = G.t + secs; f.cool = Math.max(f.cool, secs * 0.6); f.release(); };

/* venom: a bite that lands leaves poison (game/state.js, `poison`), on you alone */
const envenom = (o, secs) => { if (o && o.team === 'player' && !o.dead) poison(secs); };

// ---- coming down on someone: the end of a drop and of a leap
function land(f, tg, fromHigh) {
  const g = f.sp; toGround(f); f.release(); f.grounded = true; f.pos.y = groundAt(f, f.pos.x, f.pos.z, f.pos.y + 1); f.vel.set(0, 0, 0);
  say('pounce_land', f.pos, fromHigh ? 1 : 0.8); G.fx?.dust(f.pos, fromHigh ? 20 : 12); if (tg && tg.team === 'player') { const d = f.dist(tg); if (d < 14) G.cam?.shake((fromHigh ? 0.4 : 0.25) * (1 - d / 14)); }
  g.line.visible = false;
  if (!tg || tg.dead || flat(f.pos, tg.pos) > SP.catch + tg.radius || Math.abs(tg.pos.y - f.pos.y) > 2.2) { g.pose = 'low'; spend(f, SP.spent); return; }
  const a = { n: ++f.swingN, charge: 1 }, pt = new V3(tg.pos.x, tg.pos.y + 1.1, tg.pos.z); let r = 'none';
  const blow = () => (r = strike(f, tg, LEAP, a, pt));
  const d = tg.team === 'player' ? seize(tg, f, blow, 'pinned', { x: -Math.sin(f.yaw) * 2.5, z: -Math.cos(f.yaw) * 2.5 }) : (blow(), null);
  G.emit('pounced', f, tg, r, !!d);
  if (d) { g.state = 'maul'; g.st = 0; g.bit = false; g.victim = tg; g.pose = 'over'; f.pos.x = tg.pos.x; f.pos.z = tg.pos.z; say('tackle', f.pos, 0.9); return; }
  if (f.mode !== 'move') return;   /* turned: its footing is the fight's own rule's now */
  /* thrown back off a shield, or landed on nothing: open a moment either way */
  if (r === 'block') { f.vel.x = Math.sin(f.yaw) * 7; f.vel.z = Math.cos(f.yaw) * 7; g.pose = 'rear'; spend(f, 1.1); } else { g.pose = 'low'; spend(f, r === 'hit' ? 0.5 : SP.spent); }
}

// ---- the strand it throws
function loose(f, tg) {
  const g = f.sp, from = f.anim.tail(new V3()); from.y = Math.max(from.y, groundAt(f, from.x, from.z, from.y + 2) + 0.7);   /* never from under the land it stands on, on a slope */
  const to = tg.centre(new V3()), far = from.distanceTo(to), t = far / SP.webV;
  to.x += tg.vel.x * t * 0.55; to.z += tg.vel.z * t * 0.55;
  g.shot = { p: from.clone(), v: to.sub(from).normalize().multiplyScalar(SP.webV), t: 0, n: ++f.swingN, tg };
  say('mimic_spit', f.pos, 1);
}
function flyShot(f, dt) {
  const g = f.sp, s = g.shot; if (!s) { g.strand.visible = false; g.glob.visible = false; return; }
  const zone = Zones[f.zone], n = Math.max(1, Math.ceil(SP.webV * dt / 0.25)), h = dt / n; let done = false;
  for (let k = 0; k < n && !done; k++) {
    s.p.addScaledVector(s.v, h);
    const o = s.tg;
    if (o && !o.dead && o.zone === f.zone && !s.past) {
      const dx = o.pos.x - s.p.x, dz = o.pos.z - s.p.z;
      if (dx * dx + dz * dz <= (o.radius + 0.28) ** 2 && s.p.y > o.pos.y - 0.1 && s.p.y < o.pos.y + o.height + 0.15) {
        let r = 'none'; const blow = () => (r = strike(f, o, WEBHIT, { n: s.n, charge: 1 }, s.p.clone(), f.pos.x, f.pos.z));
        const tree = treeFor(o), d = tree && canTake(o) ? seize(o, f, blow, 'held') : (blow(), null);
        if (r === 'dodge') { s.past = true; continue; }   /* rolled through: it flies on */
        if (d) wrap(f, o, d, tree); else { G.fx?.dust(s.p, 10); say('arrow_stick', s.p, 0.6); }
        done = true; break;
      }
    }
    if (zone.blocked(s.p.x, s.p.y, s.p.z, 0.06) || s.p.y < zone.groundAt(s.p.x, s.p.z, s.p.y + 1) - 0.05) { G.fx?.dust(s.p, 8); say('arrow_stick', s.p, 0.5); done = true; }
  }
  s.t += dt; if (s.t > 1.6) done = true;
  if (done) { g.shot = null; g.strand.visible = false; g.glob.visible = false; return; }
  g.glob.visible = true; g.glob.position.copy(s.p); drawLine(g.strand, f.anim.tail(_a), s.p);
}
/* the strand has them: bound, and its to haul */
function wrap(f, o, d, tree) {
  const g = f.sp; d.most = SP.most; d.pin.name = 'ch'; bind(o, f, SLIP);
  g.victim = o; g.wrapT = G.t; g.tree = tree; g.webT = G.t + SP.webCd; g.state = 'haul'; g.st = 0; g.tied = false; g.wornK = 0; g.pose = 'haul'; f.act = null; f.release();
  g.at.set(o.pos.x, o.pos.y + 0.5, o.pos.z);
  g.lineL = 0;
  { const c = trunkAt(tree, footOf(tree) + 1, _t); g.ang = Math.atan2(o.pos.z - c.z, o.pos.x - c.x); }
  say('mimic_lash', o.pos, 0.9); G.fx?.dust(g.at, 14); G.emit('webbed', o, f);
}
/* does it still have them */
const has = (f) => { const o = f.sp.victim, d = o && o.down; return !!d && d.by === f && d.phase === 'held' && !o.dead; };
function letGo(f, why) {
  const g = f.sp, o = g.victim; g.victim = null; g.cocoonK = 0; g.line.visible = false;
  if (g.state !== 'ground') { if (g.surface) offTrunk(f); const high = f.pos.y - groundAt(f, f.pos.x, f.pos.z) > 0.7; toGround(f); f.grounded = !high; f.airT = 0; }
  if (why === 'loose') { g.pose = 'rear'; spend(f, 1.2); if (o) { G.fx?.dust(_a.set(o.pos.x, o.pos.y + 1, o.pos.z), 22); say('equip', o.pos, 0.7); } } else f.cool = Math.max(f.cool, 0.6);
}
/* the one it has, hung at a point: where the line holds their chest */
function carry(f, x, y, z) { const g = f.sp; g.at.set(x, y, z); return hold(g.victim, f, x, y, z); }

function think(f, dt, tg, d) {
  const g = f.sp, p = f.pos; g.st += dt; g.strike = Math.max(0, (g.strike || 0) - dt * 2.2);
  flyShot(f, dt);
  /* the wrapping is drawn for as long as it has someone, and comes off them when it has not */
  g.cocoonK = damp(g.cocoonK, g.victim && has(f) ? 1 : 0, g.victim ? 5 : 9, dt);
  if (g.victim) { const b = g.victim.down && g.victim.down.bound; g.wornK = b ? b.v : 0; }
  drawCocoon(g.cocoon, g.victim || G.player, g.cocoonK, g.wornK || 0);
  const st = g.state;
  if (st === 'ground') return ground(f, dt, tg, d);
  if (st === 'perch') {
    onTrunk(f, -1); g.pose = 'cling'; g.feet = 'plant'; g.tense = 0;
    if (!tg || tg.dead) { g.seenT = 0; return true; }
    const T = g.tree, under = Math.hypot(tg.pos.x - T.x, tg.pos.z - T.z), clear = Zones[f.zone].sight(p.x + g.up.x, p.y, p.z + g.up.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z);
    if (clear && under < SP.under * (tg.sneak ? 0.55 : 1) && Math.abs(tg.pos.y - footOf(T)) < 4) { f.aggro(); g.state = 'twitch'; g.st = 0; say('stalker_rattle', p, 1); return true; }
    /* seen and not come under, or the nest roused by another of them: after a while it comes down to them */
    g.seenT = f.ai === 'fight' ? g.seenT + dt * 2 : clear && d < f.sight * (tg.sneak ? 0.45 : 1) ? g.seenT + dt : 0;
    if (g.seenT > SP.patience) { f.aggro(); g.state = 'descend'; g.st = 0; }
    return true;
  }
  if (st === 'twitch') {
    /* the tell: it shivers on the bark, its line fixed above it, and turns its head out toward them */
    onTrunk(f, -1); g.tense = 1; g.pose = 'cling';
    drawLine(g.line, barkAt(g.tree, p.y + 2.2, g.ang, 0.05, _a), f.anim.tail(_b));
    if (g.st >= SP.twitch) {
      const at = tg && !tg.dead ? tg.pos : p;
      g.state = 'drop'; g.st = 0; g.from.copy(p).addScaledVector(g.up, 0.9); g.aim.set(at.x, 0, at.z); g.anchor.copy(barkAt(g.tree, p.y + 2.2, g.ang, 0.05, _a));
      g.surface = null; g.feet = 'reach'; g.pose = 'air'; g.tense = 0; f.grounded = false; say('stalker_hiss', p, 1);
    }
    return true;
  }
  if (st === 'drop') {
    /* down its line onto them: it steers for where they are until the last `commit`, and then it is committed */
    const k = sat(g.st / SP.dropT);
    if (tg && !tg.dead && g.st < SP.dropT - SP.commit) { const far = Math.hypot(tg.pos.x - g.tree.x, tg.pos.z - g.tree.z), lim = SP.under + 3, q = far > lim ? lim / far : 1; g.aim.x = g.tree.x + (tg.pos.x - g.tree.x) * q; g.aim.z = g.tree.z + (tg.pos.z - g.tree.z) * q; }
    const gy = groundAt(f, g.aim.x, g.aim.z, g.from.y), e = k * k * (3 - 2 * k), ox = p.x, oy = p.y, oz = p.z;
    p.set(lerp(g.from.x, g.aim.x, e), lerp(g.from.y, gy, k * k), lerp(g.from.z, g.aim.z, e));
    f.vel.set((p.x - ox) / Math.max(dt, 1e-3), (p.y - oy) / Math.max(dt, 1e-3), (p.z - oz) / Math.max(dt, 1e-3));
    /* head first, its back to the sky */
    const sp = Math.hypot(f.vel.x, f.vel.y, f.vel.z); if (sp > 0.5) { g.fwd = g.fwdV.set(f.vel.x / sp, f.vel.y / sp * 0.75, f.vel.z / sp).normalize(); g.up = g.upV.set(-g.fwdV.x * 0.3, 1, -g.fwdV.z * 0.3).normalize(); f.yaw = Math.atan2(-f.vel.x, -f.vel.z); }
    g.turnK = 14; drawLine(g.line, g.anchor, f.anim.tail(_b));
    if (k >= 1) land(f, tg, true);
    return true;
  }
  if (st === 'descend' || st === 'climb') {
    /* down the trunk head first to the ground, to fight; or up it again, to wait */
    const up = st === 'climb'; g.h = up ? Math.min(SP.perch, g.h + SP.climb * dt) : Math.max(0.6, g.h - SP.down * dt);
    onTrunk(f, up ? 1 : -1); g.pose = 'cling'; g.feet = 'plant'; g.turnK = 7;
    if (!up && g.h <= 0.6) { offTrunk(f, 1.6); toGround(f); f.grounded = false; f.airT = 0; f.cool = 0.25; f.yaw = tg ? f.yawTo(tg) : f.yaw; }
    else if (up && g.h >= SP.perch) { g.state = 'perch'; g.turnK = 3; f.ai = 'idle'; f.woke = false; f.hp = f.hpMax; g.seenT = 0; }
    return true;
  }
  if (st === 'leap') {
    const L = g.leap;
    /* for the first part of it, it comes down where they are going, not where they were when it sprang: `SP.track` metres a second of correction, and none at the last, which is when a roll takes you out from under it */
    if (tg && !tg.dead && g.st < L.T * SP.trackTo) { const ex = tg.pos.x - L.x1, ez = tg.pos.z - L.z1, e = Math.hypot(ex, ez), m = Math.min(e, SP.track * dt); if (e > 0.01) { L.x1 += ex / e * m; L.z1 += ez / e * m; L.y1 = groundAt(f, L.x1, L.z1, tg.pos.y + 1.5); } }
    const k = sat(g.st / L.T), ox = p.x, oy = p.y, oz = p.z, nx = lerp(L.x0, L.x1, k), nz = lerp(L.z0, L.z1, k), ny = lerp(L.y0, L.y1, k) + L.h * 4 * k * (1 - k);
    /* a trunk in its way stops it there, and it drops */
    /* (asked a body's height over the land under it, never under the land: on a slope the leap's own line dips below the ground near its end, and the land is not a trunk) */
    if (Zones[f.zone].blocked(nx, Math.max(ny, groundAt(f, nx, nz, ny + 1.5)) + 1.0, nz, 0.4)) { toGround(f); f.grounded = false; f.airT = 0; f.vel.set(0, 0, 0); spend(f, 1.0); g.pose = 'low'; return true; }
    p.set(nx, Math.max(ny, groundAt(f, nx, nz, ny + 1.5)), nz);
    f.vel.set((p.x - ox) / Math.max(dt, 1e-3), (p.y - oy) / Math.max(dt, 1e-3), (p.z - oz) / Math.max(dt, 1e-3));
    g.feet = k < 0.45 ? 'spread' : 'reach'; g.pose = 'air';
    if (f.act) f.act.t += dt;
    if (k >= 1) { const a = f.act; f.act = null; f.last = LEAP; land(f, tg, false); if (a) f.swung(a, tg); }
    return true;
  }
  if (st === 'maul') {
    /* over the one it bore down: the bite, and then it springs off them */
    const o = g.victim; g.pose = g.st < SP.maulTell - 0.18 ? 'over' : 'bite'; g.feet = 'plant'; still(f, dt, 12);
    if (!o || !hold(o, f)) { g.victim = null; toGround(f); f.cool = 0.5; return true; }
    p.x = damp(p.x, o.pos.x - Math.sin(f.yaw) * -0.5, 10, dt); p.z = damp(p.z, o.pos.z - Math.cos(f.yaw) * -0.5, 10, dt);
    if (!g.bit && g.st >= SP.maulTell) { g.bit = true; g.strike = 1; say('bear_snap', p, 1); if (hurt(o, f, MAUL) === 'hit') envenom(o, SP.venom.maul); }
    if (g.st >= SP.maul) { free(o, f); g.victim = null; toGround(f); f.vel.x = Math.sin(f.yaw) * SP.spring; f.vel.z = Math.cos(f.yaw) * SP.spring; f.cool = SP.after; g.backT = G.t + 0.9; }   /* and it keeps off while they get up: a pin is never followed by another before they have their feet */
    return true;
  }
  /* it has someone wrapped */
  if (!has(f)) { letGo(f, g.victim && !g.victim.dead && !g.victim.down ? 'loose' : 'lost'); return true; }
  const o = g.victim, T = g.tree, base = footOf(T);
  if (st === 'haul') {
    /* to the tree's foot, on the side it took them from, the line paid out behind it and they dragged on the end of it */
    const c = trunkAt(T, base + 0.8, _t), fx = c.x + Math.cos(g.ang) * (c.r + 1.5), fz = c.z + Math.sin(g.ang) * (c.r + 1.5);
    const l = f.steer(fx, fz, SP.haulV, dt); g.pose = 'haul'; g.feet = 'plant';
    const tail = f.anim.tail(_a), dx = tail.x - g.at.x, dz = tail.z - g.at.z, far = Math.hypot(dx, dz);
    /* the line is as long as the throw was, and is drawn in as it goes: they are pulled over the ground, never snatched across it */
    g.lineL = Math.max(SP.line, (g.lineL || far) - SP.reel * dt);
    let x = g.at.x, z = g.at.z; if (far > g.lineL) { const step = Math.min(far - g.lineL, SP.dragV * dt); x += dx / far * step; z += dz / far * step; }
    carry(f, x, groundAt(f, x, z, p.y + 3) + 0.5, z); drawLine(g.line, tail, g.at);
    if (l < 0.9) { g.state = 'hoist'; g.st = 0; g.h = 0.5; f.vel.set(0, 0, 0); g.turnK = 7; if (o.down) o.down.view = { pos: new V3(c.x, base, c.z) }; /* the view turns to the tree they are hung on (Cam, actors/player.js) */ }
    else if (g.st > SP.haulMost) { free(o, f); letGo(f, 'lost'); }   /* it cannot get them there: it lets them go */
    return true;
  }
  /* on the trunk with them: up it, the one it has drawn up after it and tied off; then head-down above them; then down */
  const hangY = base + SP.hang, hp = barkAt(T, hangY, g.ang, 0.42, _b), top = SP.hang + SP.above;
  if (st === 'hoist') {
    g.h = Math.min(top, g.h + SP.climb * 0.8 * dt); onTrunk(f, 1); g.pose = 'cling'; g.feet = 'plant';
    const want = Math.min(hangY, base + g.h - SP.line), gy = groundAt(f, g.at.x, g.at.z, p.y) + 0.5, y = Math.max(Math.min(gy, hangY), want), kx = 1 - Math.exp(-5 * dt);
    carry(f, g.at.x + (hp.x - g.at.x) * kx, y, g.at.z + (hp.z - g.at.z) * kx);
    if (g.h >= top) { g.state = 'gloat'; g.st = 0; g.tied = true; g.turnK = 2.2; }
  } else if (st === 'gloat') {
    onTrunk(f, -1); g.pose = 'cling'; carry(f, hp.x, hangY, hp.z);
    if (G.t >= g.wrapT + SP.kill - SP.creep && g.st > 1.2) { g.state = 'creep'; g.st = 0; g.h0 = g.h; say('stalker_rattle', p, 0.8); }
  } else if (st === 'creep') {
    /* down to them, slowly enough to be watched; the jaws open over the last of it, and then the bite, which is death */
    const k = sat(g.st / (SP.creep - SP.biteTell)); g.h = lerp(g.h0, SP.hang + SP.over, k * k * (3 - 2 * k)); onTrunk(f, -1); carry(f, hp.x, hangY, hp.z);
    g.tense = smooth(0.5, 1, k); g.pose = g.st > SP.creep - SP.biteTell ? 'bite' : 'cling';
    if (g.st >= SP.creep) { g.strike = 1; say('bear_snap', p, 1); say('maul', p, 0.8); hurt(o, f, KILL); g.state = 'fed'; g.st = 0; g.tense = 0; }
  } else if (st === 'fed') {
    onTrunk(f, -1); g.pose = 'cling'; carry(f, hp.x, hangY, hp.z);
    if (g.st >= SP.fed) { free(o, f); return true; }   /* it lets what is left of them fall; and, having nobody, comes down itself */
  }
  /* their line: to its spinnerets until they are tied off, and after that to the bark above them */
  if (g.victim) drawLine(g.line, g.tied ? barkAt(T, hangY + 2.3, g.ang, 0.02, _a) : f.anim.tail(_a), g.at);
  return true;
}

// ---- on the ground
function ground(f, dt, tg, d) {
  const g = f.sp, p = f.pos, a = f.act;
  g.up = null; g.fwd = null; g.surface = null;
  if (f.mode === 'hurt' || f.mode === 'stagger') { g.pose = 'low'; g.feet = 'plant'; f.act = null; return false; }   /* a struck body is the fight's own rule's */
  if (!f.grounded) { g.pose = 'air'; g.feet = 'reach'; return true; }
  g.feet = 'plant';
  if (G.t < g.spentT) { still(f, dt); return true; }
  if (f.ai !== 'fight') {
    /* at rest under its web; or on its way back to its tree */
    if (f.ai === 'return' || (g.homeKind === 'perch' && f.ai === 'idle')) return goHome(f, dt, tg, d);
    g.pose = 'stand'; still(f, dt); f.yaw = dampAngle(f.yaw, f.home.yaw, 2, dt);
    if (f.distHome() > 2) { f.ai = 'return'; return true; }
    g.seeT -= dt; if (g.seeT <= 0) { g.seeT = 0.25; if (sees(f, tg, d)) f.aggro(); }
    return true;
  }
  if (!tg || f.distHome() > f.leash || d > f.sight * 2.8) { f.ai = 'return'; f.release(); f.act = null; return true; }
  const want = f.yawTo(tg), near = d - tg.radius - f.radius;
  if (a) {
    const df = a.def;
    if (df === LEAP || df.name === 'leap') {
      /* gathered low, its legs drawn in, turned to them: then it is in the air */
      g.pose = 'low'; g.tense = 1; still(f, dt, 12); f.yaw = dampAngle(f.yaw, want, f.turn, dt); a.t += dt;
      if (a.t >= df.tell) {
        const T = a.T, tx = tg.pos.x + tg.vel.x * T * 0.6, tz = tg.pos.z + tg.vel.z * T * 0.6, dx = tx - p.x, dz = tz - p.z, far = Math.hypot(dx, dz) || 1, q = Math.min(1, (LEAP.far + 1.5) / far);
        g.leap = { x0: p.x, y0: p.y, z0: p.z, x1: p.x + dx * q, z1: p.z + dz * q, y1: 0, T, h: 1.1 + far * q * LEAP.high };
        g.leap.y1 = groundAt(f, g.leap.x1, g.leap.z1, p.y + 3); g.state = 'leap'; g.st = 0; g.tense = 0; f.grounded = false; f.yaw = Math.atan2(-dx, -dz); say('swing_heavy', p, 0.9);
      }
      return true;
    }
    const t0 = df.hit[0];
    if (a.t < t0 - 0.12) f.yaw = dampAngle(f.yaw, want, f.turn, dt);
    a.t += dt;
    if (df === BITE) {
      g.pose = a.t < t0 - 0.13 ? 'rear' : a.t < t0 + 0.2 ? 'bite' : 'stand'; g.tense = a.t < t0 ? 1 : 0;
      const sp = a.t >= t0 - 0.13 && a.t < t0 + 0.02 ? BITE.surge : 0; f.vel.x = damp(f.vel.x, f.fx * sp, 30, dt); f.vel.z = damp(f.vel.z, f.fz * sp, 30, dt);
      if (!a.did && a.t >= t0) {
        a.did = true; g.strike = 1; say(BITE.sfx, p, 0.9);
        const dx = tg.pos.x - p.x, dz = tg.pos.z - p.z, l = Math.hypot(dx, dz) || 1;
        if (!tg.dead && l - tg.radius < BITE.reach && (dx * f.fx + dz * f.fz) / l > 0.45 && Math.abs(tg.pos.y - p.y) < 2) {
          const how = strike(f, tg, BITE, a, new V3(tg.pos.x, tg.pos.y + 1.1, tg.pos.z)); a.hit.add(tg);
          if (how === 'hit') envenom(tg, SP.venom.bite);
        }
      }
    } else {
      /* the web: right up on its back legs, its hind-body brought under it, and the strand thrown */
      g.pose = a.t < t0 + 0.15 ? 'spit' : 'stand'; g.tense = a.t < t0 ? 1 : 0; still(f, dt, 12);
      if (!a.did && a.t >= t0) { a.did = true; if (!tg.dead) loose(f, tg); }
    }
    if (f.act === a && a.t >= df.dur) {
      f.act = null; f.release(); g.tense = 0; const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day); f.cool = R.range(f.k.gap[0], f.k.gap[1]); f.last = df; f.swung(a, tg);
      if (df === BITE) g.backT = G.t + 0.45;   /* in, a bite, and out again */
    }
    return true;
  }
  g.tense = 0;
  /* what next */
  const off = Math.abs(angDelta(f.yaw, want));
  if (f.cool <= 0 && off < 0.6 && G.t >= g.backT && f.aiT > 0.3 && !tg.down) {
    const R = roll(f), clear = near > 4 ? Zones[f.zone].sight(p.x, p.y + 1.3, p.z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z) : true; let mv = null;
    if (near >= WEB.near && near <= WEB.far && clear && G.t >= g.webT && canTake(tg) && treeFor(tg) && R.chance(f.last === WEB ? 0.3 : 0.6)) mv = WEB;
    else if (near >= LEAP.near && near <= LEAP.far && clear && R.chance(f.last === LEAP ? 0.55 : 0.85)) mv = LEAP;
    else if (near < BITE.reach - 0.7) mv = BITE;
    if (mv && f.token()) {
      if (mv === LEAP) { const T = clamp((near + 1.4) / LEAP.speed, 0.38, 0.9); begin(f, { ...LEAP, hit: [LEAP.tell + T - 0.06, LEAP.tell + T + 0.04], dur: LEAP.tell + T + 0.3 }, { T }); say('stalker_rattle', p, 0.7); }
      else { begin(f, mv); if (mv === WEB) say('stalker_hiss', p, 1); }
      f.vel.x *= 0.3; f.vel.z *= 0.3; return true;
    }
  }
  /* closing, or giving ground after a bite, or circling while it waits its turn: always moving, and quick */
  const backing = G.t < g.backT, wait = f.cool > 0 || f.crowded();
  g.strafeT -= dt; if (g.strafeT <= 0) { g.strafeT = 0.9 + f.turns() * 1.6; g.strafe = -g.strafe; }
  const ring = wait ? f.keep + 1.5 : BITE.reach - 1.3, fw = backing ? -1 : near > ring + 0.6 ? 1 : near < ring - 0.8 ? -0.8 : 0, sd = wait && !backing && near < ring + 4 ? g.strafe : 0;
  const sp = backing ? f.k.run * 0.8 : near > ring + 3.5 ? f.k.run : f.k.fight, fx = -Math.sin(want), fz = -Math.cos(want);
  g.pose = Math.hypot(f.vel.x, f.vel.z) > 5 ? 'run' : 'stand';
  f.vel.x = damp(f.vel.x, (fx * fw - fz * sd * 0.8) * sp, 9, dt); f.vel.z = damp(f.vel.z, (fz * fw + fx * sd * 0.8) * sp, 9, dt);
  f.yaw = dampAngle(f.yaw, want, f.turn, dt);
  return true;
}
/* back where it waits: to its tree's foot and up it, or to its place under the web; whole again when it is there */
function goHome(f, dt, tg, d) {
  const g = f.sp; g.pose = 'stand'; f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.25 * dt);
  if (tg && d < f.sight * 0.55 && f.distHome() < f.leash * 0.5 && sees(f, tg, d)) { f.aggro(true); return true; }
  if (g.homeKind !== 'perch') { if (f.steer(f.home.x, f.home.z, f.k.walk * 2.2, dt) < 1.2) { f.ai = 'idle'; f.woke = false; } return true; }
  const T = g.homeTree, c = trunkAt(T, footOf(T) + 0.8, _t), x = c.x + Math.cos(g.homeAng) * (c.r + 1.4), z = c.z + Math.sin(g.homeAng) * (c.r + 1.4);
  if (f.steer(x, z, f.k.walk * 2.6, dt) < 1.0) { g.tree = T; g.ang = g.homeAng; g.h = 0.6; g.state = 'climb'; g.st = 0; g.turnK = 7; f.ai = 'return'; }
  return true;
}
SPIDER.think = think;

/* A spider's row (`o`) may say where it waits: `perch`, the angle of the side of the nearest great tree it clings to
   (it is stood at that tree's foot); with none it stands on the ground where it is put */
export function attachSpider(f, T, o = {}) {
  if (!pierces) { pierces = true; G.on('hit', pierce); }
  const tree = o.perch !== undefined ? nearestGreat(o.x, o.z, 14) : null;
  f.sp = { state: 'ground', st: 0, n: 0, pose: 'stand', feet: 'plant', tense: 0, strike: 0, turnK: 12, up: null, fwd: null, surface: null, upV: new V3(), fwdV: new V3(),
    tree, ang: o.perch || 0, h: SP.perch, homeKind: tree ? 'perch' : 'ground', homeTree: tree, homeAng: o.perch || 0, seenT: 0, seeT: T() * 0.25, spentT: -9, backT: -9, webT: -9, strafe: T() < 0.5 ? 1 : -1, strafeT: 0,
    from: new V3(), aim: new V3(), anchor: new V3(), at: new V3(), leap: null, shot: null, victim: null, wrapT: -9, tied: false, cocoonK: 0, wornK: 0, bit: false, h0: 0,
    line: makeLine(0.022), strand: makeLine(0.03), glob: null, cocoon: makeCocoon(), onBark: null };
  const g = f.sp; g.onBark = (p, out) => ontoBark(g.tree, p, out);
  g.glob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), silkMat()); g.glob.visible = false; G.scene.add(g.glob);
  f.rig = buildSpider({ r: rng('spider-look:' + f.id) }); f.anim = new SpiderAnim(f.rig, f, T); f.heavies = false;
  if (tree) { g.state = 'perch'; onTrunk(f, -1); }
  /* on a trunk, on its line and in the air its place is its own; on the ground, and dead, the land's rule has it */
  const phys = Actor.prototype.physics.bind(f);
  f.physics = (dt) => { if (f.dead || g.state === 'ground' || g.state === 'maul' || g.state === 'haul') return phys(dt); f.grounded = g.state !== 'drop' && g.state !== 'leap'; f.wet = 0; };
  /* struck anywhere but on the ground, it loses its hold and falls: whoever it had is let go */
  const hurtIt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    const up = g.state !== 'ground' && g.state !== 'maul';
    /* in the air it is not turned by a light blow: it is cut, and it lands all the same. One that breaks its footing (a heavy blow, or the second) knocks it out of the air, and one that kills it does (`onStagger`, `onDie`) */
    if (g.state === 'leap' || g.state === 'drop') { f.hpShown = G.t; f.hate = from; f.hateT = G.t; f.anim.flinch?.(kx, kz); return; }
    if (g.state === 'perch' || g.state === 'twitch' || g.state === 'climb' || g.state === 'descend') { hurtIt(from, def, kx, kz); f.mode = 'move'; f.mt = 0; g.state = 'descend'; g.line.visible = false; return; }
    if (up || g.state === 'maul') { const o = g.victim; if (o) free(o, f); if (up) letGo(f, 'lost'); else { g.victim = null; toGround(f); } }
    hurtIt(from, def, kx, kz);
    g.backT = G.t + SP.flee; f.cool = Math.max(f.cool, 0.5);   /* cut and still alive, it springs back out of reach before it comes again: it is never stood beside and hacked down */
  };
  const stag = f.onStagger.bind(f); f.onStagger = (dur) => { if (g.state !== 'ground') { const o = g.victim; if (o) free(o, f); if (g.state === 'maul') { g.victim = null; toGround(f); } else letGo(f, 'lost'); } stag(dur); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => {
    const o = g.victim; if (o) free(o, f); g.victim = null; g.shot = null; g.line.visible = false; g.strand.visible = false; g.glob.visible = false;
    if (g.state !== 'ground') { if (g.surface) offTrunk(f, 1.3); const high = f.pos.y - groundAt(f, f.pos.x, f.pos.z) > 0.7; toGround(f); f.grounded = !high; f.airT = 0; }
    die(from, kx, kz); if (!f.grounded) { f.vel.x *= 0.3; f.vel.z *= 0.3; }
  };
  f.onLand = (sp) => { if (sp > 4) { G.fx?.dust(f.pos, 12); say('body_land', f.pos, 0.8); } };
  const reset = f.reset.bind(f); f.reset = () => {
    const o = g.victim; if (o) free(o, f); reset();
    Object.assign(g, { state: tree ? 'perch' : 'ground', st: 0, pose: 'stand', feet: 'plant', tense: 0, up: null, fwd: null, surface: null, tree, ang: g.homeAng, h: SP.perch, seenT: 0, spentT: -9, backT: -9, webT: -9, shot: null, victim: null, tied: false, cocoonK: 0, leap: null });
    g.line.visible = g.strand.visible = g.glob.visible = g.cocoon.visible = false; if (tree) onTrunk(f, -1); f.grounded = true; f.anim.started = false;
  };
  const dispose = f.dispose.bind(f); f.dispose = () => {
    const o = g.victim; if (o) free(o, f);
    for (const m of [g.line, g.strand, g.glob, g.cocoon]) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); }
    f.rig.eyes.children[0]?.geometry.dispose(); dispose();
  };
}
/* For a jump-in: the strand has already taken you (game/jumps.js, `spider-web`). The spider of that id wraps the player
   where they stand, as its own strand would have */
export function webbed(id) {
  const f = G.foes.find((x) => x.id === id), o = G.player; if (!f || !o || !f.sp) return false;
  const tree = treeFor(o); if (!tree) return false;
  if (f.ai !== 'fight') f.aggro(true);
  const d = take(o, f, 'held'); if (!d) return false;
  wrap(f, o, d, tree); return true;
}
