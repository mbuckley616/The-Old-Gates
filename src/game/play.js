/* global THREE */
// The run of play: what you can reach and use, going in and out of the door, resting, dying and getting up again,
// the old words, and beginning or taking up a game. Shared state changes here through named actions.
import { G, say, WALL } from './ctx.js';
import { Input } from '../core/input.js';
import * as Land from '../world/land.js';
import { U } from '../render/shared.js';
import { Zones, setZone, isOpen } from '../world/collide.js';
import { REGIONS, loadRegion, regionOf, wayAt, nearing, landing, edgeWind } from '../world/regions.js';
import { LATE, whenLate } from './late.js';
import { Loading } from '../ui/loading.js';   /* a page to read over a long wait (Session 3961) */
import { Mesher, SURF } from '../world/kit.js';
import { S, ITEMS, CARVED, newGame, recalc, give, take, count, earn, rarity, flag, setFlag, perk, gain, takeLevel, dateLine, cool, rekindle, cure, setWait, wentIn } from './state.js';
import { aimFrom, markFrom } from '../actors/sightline.js';
import { Talk, SPELLS, setStage, stage, wireQuests } from './quests.js';
import { strike } from './combat.js';
import { HELD } from './moves.js';
import { Shots, STRAIGHT } from './shots.js';
import { Save } from './save.js';
import { spawnFoes } from '../actors/foes.js';
import { earned } from '../actors/clearing.js';   /* whether a chain's last blow is paid in full (Session 4077) */
import { asleep, abedLabel, knock } from '../actors/folk-day.js';   /* one who is abed, at their door (Session 3588) */
import { HALL, SITES, tierAt, roomAt } from '../world/layout.js';
import { GATE_CHESTS } from '../world/oldgate.js';
import { CRYPT, cryptRise } from '../world/crypt.js';
import { FIRST } from '../world/wayshrines.js';   /* the crypt's own wayshrine (Session 3785) */
import { Tutor } from './tutor.js';
import { Market } from '../world/market.js'; import { lookAbout } from './journal.js';   /* the places you find (Session 3594) */
import { Rest } from './rest.js';   /* the rest as a place you are in: its body, its view, its menu (Session 3459) */
import { Drops, TIER } from './drops.js';
import { plant, LABEL as HERB_LABEL } from '../world/herbs.js';   /* the herbs' plants (Session 3495), on a line of its own */
import { liftHeard } from './lifts.js';
import { Shelter } from '../world/shelter.js';   /* under a roof the rain is heard on the roof (Session 3519) */
import { galeHeard } from '../world/gatewind.js';   /* the wind in the Old Gate's hall (Session 3490) */
import { underAt } from '../world/under.js';   /* places under rock, for the ear (Session 3404) */
import { KINDS, buildChest } from '../world/chests.js';
import { fillChest, chestKind, holdTreasure, treasureLeft, holdsNow } from './loot.js';
import { FARMSTEAD } from '../world/farmstead.js';
import { REDMOUTH } from '../world/redmouth.js';   /* the hamlet's name (Session 3486) */
import { warMood } from './war.js';
import { Lodgings } from '../world/lodgings.js';   /* the lids and the door of the rooms let by the week (Session 3603), on a line of its own */
import { GLOWS } from '../world/cavedark.js';   /* a cave's lights that are not fires (Session 3488) */
import { clamp, damp, lerp } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* Where a light the player carries hangs (into `_b`): dx, dz from the body, and never nearer a wall than r. Beside a wall
   the one that fills a room burned a white spot on it, and a torch's was inside it, which left it black (Session 3604) */
const offWalls = (p, dx, dz, r, up) => { const z = Zones[p.zone]; _b.copy(p.pos); for (let i = 0; i < 2; i++) { if (z) z.resolve(_b, r, p.pos.y + up, 0.5); _b.x += dx / 2; _b.z += dz / 2; } if (z) z.resolve(_b, r, p.pos.y + up, 0.5); };
// the word cut in the staff in the hand, if a staff is in it; the ward's disc, and how brightly it has just flared
const carved = () => { const w = ITEMS[S.c.equip.weapon]; return w && w.word ? CARVED[w.word] : null; };
let wardM = null, wardK = 0;
// a torch in the off hand is one of the world's fires, carried: it burns, lights what is near and is heard, wherever the hand is
const brand = { x: 0, y: 0, z: 0, r: 0.4, zone: 'vale', torch: true }; let brandL = null;
const fade = { v: 1, to: 1, rate: 1, then: null };
const timers = [], chests = [], herbs = [], spots = [], lights = [];
let busy = false, hurt = 0, lastHour = 8, saveT = -1, saveNote = false, autoT = 60, mixT = 0, lightT = 0, askedDeath = false, cor = 0, placeT = 0, again = null;
/* how far off a place's own sound is heard, in metres (Session 3245): the falls from their foot, the camp's canvas
   from the camp's edge (it is CAMP_R across), the gate's hum from the door, which is over the hill from the road.
   First guesses, all of them */
const HEARD = { falls: 180, camp: 40, gate: 160 }, CAMP_R = 14;
/* what is asked of each place's bed from where you stand: the falls thin fast and carry far, the camp is level
   across itself and gone soon after, the gate's hum grows evenly all the way to the door */
export function placesHeard(x, z) {
  const off = (q) => Math.hypot(x - q.x, z - q.z), near = (d, reach) => clamp(1 - d / reach, 0, 1);
  return { falls: near(off(Land.PLACES.falls), HEARD.falls) ** 2, camp: near(Math.max(0, off(SITES.camp) - CAMP_R), HEARD.camp), gate: near(off(SITES.gate), HEARD.gate) };
}
/* the crypt's own light at the slab and at the door: how much there is of it all round, and from overhead */
const CRYPT_LIGHT = { amb: [0.6, 1.0], key: [0.3, 0.9] };
export const REST = { crypt: [15.6, 550.6, 0.5], inn: [-50.4, 178.6, -1.6], camp: [63.4, -386.4, -2.2] };
const NO_NAMES = [];   /* a region with no places named yet; one with some lists them as the vale's are, in its definition's `names` (Session 3342) */
const PLACE_NAMES = [[-40, 150, 92, 'Ashenmoor'], [60, -396, 34, 'The Crown’s Camp'], [60, -440, 30, 'The North Door'], [540, -130, 38, 'The Old Watchtower'], [252, -244, 44, 'The Greywood'], [4, 560, 34, 'The Crypt of First Light'], [112, 30, 26, 'An Dearg'], [REDMOUTH.x, REDMOUTH.z, REDMOUTH.r, REDMOUTH.name], [FARMSTEAD.x, FARMSTEAD.z, FARMSTEAD.r, FARMSTEAD.name], [-140, -430, 40, 'The Falls']];

G.valeNames = PLACE_NAMES;   /* the journal's places are these too (game/journal.js; Session 3594) */
export const fadeTo = (v, dur, then) => { fade.to = v; fade.rate = 1 / Math.max(dur, 0.01); fade.then = then || null; };
G.dark = () => fade.v > 0.97;   /* nothing can be seen: one who walks with you may be put anywhere (actors/ally.js; Session 3769) */
export const after = (sec, fn) => timers.push({ t: sec, fn });
/* the one meaning of "with enemies near": a rest's (and the flask page's button, ui/panels.js) */
G.enemyNear = () => fighting(32);
/* the rest you stand at, or null: where the flask's page may be opened from the pack (ui/panels.js; Session 3458) */
G.restNear = () => { const p = G.player; if (Rest.on) return Rest.place;   /* (one who is resting is at a rest point, a bed too: game/rest.js) */ return (p && spots.find((s) => s.act === 'rest' && s.zone === G.zone && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) < s.r + 1)) || null; };
const cityMix = (m) => { const a = G.IronAlive ? G.IronAlive.mix(m) : m; const b = G.Coast ? G.Coast.mix(a) : a; return G.Mark ? G.Mark.mix(b) : b; };   /* Ironhaven's own bed laid over the open air's (world/ironhaven-alive.js; Session 3568) */
const fighting = (r = 18) => { const p = G.player; return G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === G.zone && f.dist(p) < r); };

// ---- things in the world you can open or gather
/* which of the four chests one is, by what it holds: `chestKind`, game/loot.js (it was here until Session 3435) */
export { chestKind };
/* the wind at a region's edge: how hard it blows where the player stands, and the line it is given (a draft: his to word) */
const WIND = { x: 0, z: 0 }, EDGE_LINE = 'The wind turns you back.', TIDE_LINE = 'The tide sets in here. It always has.'; let edge = 0, edgeSaid = false;
function addChest(d) {
  d.tier = tierAt(d.zone, d.x, d.z); Object.assign(d, holdTreasure(d)); /* a treasure of its own (game/loot.js, `TREASURE`; Session 3859) */ if (!d.loot && !d.gold) Object.assign(d, fillChest(d, !!(d.lock || LOCKS[d.id])), { ruled: true } /* its gear goes by your level as it is opened (Session 3950) */);   /* one its place wrote no fill for is filled by the rule, from its tier and its `reach` (game/loot.js; Session 3396) */
  const y = (d.y ?? Zones[d.zone].groundAt(d.x, d.z, 1e9)) + (d.up || 0), g = new THREE.Group(), sc = d.small ? 0.66 : 1; g.position.set(d.x, y, d.z); g.rotation.y = d.yaw; g.scale.setScalar(sc);   /* `y`: the floor it stands on, for one with a roof over it (without it a chest goes on the topmost thing there: the palace's stood on its lantern's roof; Session 3732); `up`: it stands on something; `small`: a box, not a chest */
  /* which of the four chests it is (world/chests.js): by the best of what it holds, or as its place says (`kind`) */
  d.kind = d.kind || chestKind(d); const [body, lid] = buildChest(d.kind); g.add(body, lid);
  g.visible = d.zone === G.zone; G.scene.add(g); Zones[d.zone].box(d.x, d.z, 0.55 * sc, 0.36 * sc, d.yaw, y - 1, y + 0.6 * sc);
  chests.push({ def: d, zone: d.zone, group: g, lid, open: false, k: 0 });
}
function buildProps() {
  /* the vale's own, now, or when the vale is first made if the game began elsewhere (main.js; Session 3669) */
  const vale = () => {
  const defs = [...G.built.chests.map((c) => ({ ...c, zone: 'vale' })), ...G.crypt.chests.map((c) => ({ ...c, zone: 'crypt' })), { id: 'nave', zone: 'gate', x: -51, z: -62, yaw: -Math.PI / 2, reach: 1 } /* on the descent's first landing since Session 3446 */, ...GATE_CHESTS /* the rooms off the nave (world/oldgate.js; Session 3446) */];
  for (const d of defs) addChest(d);
  for (const h of G.built.herbs) addHerb(h);
  for (const s of G.built.spots) spots.push({ ...s, zone: 'vale' }); spots.push(...Market.spots);
  for (const s of G.hall.spots) spots.push(s);
  for (const s of G.crypt.spots) spots.push(s);
  };
  G.chests = chests;                                    // for the console and a check
  /* and what a region that is loaded later has (world/regions.js, `raise`): its chests stand on its own land, so they
     are made then and not here (Session 3334) */
  const addHerb = (h) => { const mesh = plant(h); mesh.visible = false; G.scene.add(mesh); herbs.push({ def: h, mesh, taken: false, zone: h.zone || 'vale', kind: h.kind || 'moonwort' }); };
  const take = (id, out) => { for (const h of out.herbs || []) addHerb({ ...h, zone: h.zone || id }); for (const c of out.chests || []) addChest({ ...c, zone: c.zone || id }); for (const s of out.spots || []) spots.push({ ...s, zone: s.zone || id }); };   /* (one that names a room of the region's is that room's: world/gate2.js; Session 3437) */
  if (G.built) vale();
  G.on('built', (id, out) => (out === G.built ? vale() /* (the vale itself; a place of its own that is put up later says 'vale' too: actors/gargoyle.js) */ : take(id, out))); for (const id in G.builtOf) if (id !== 'vale') take(id, G.builtOf[id]);
  /* each herb's plant by its kind, and the Deepwood's as its build hands them over (world/herbs.js; Session 3495) */
}
function syncProps() {
  for (const c of chests) { c.open = !!S.w.taken['chest:' + c.def.id] && !treasureLeft(c.def, S.w.taken); c.k = c.open ? 1 : 0; c.lid.rotation.x = c.k * 1.9; c.group.visible = c.zone === G.zone; }
  for (const h of herbs) { const t = S.w.taken['herb:' + h.def.id]; h.taken = t !== undefined && S.w.day - t < 3; h.mesh.visible = !h.taken && G.zone === h.zone; }
  Drops.sync();
}

/* Locks (backlog 2.3; Session 3398). A chest may be locked, at one of the lock's four tiers (ui/lock.js): its row's
   `lock`, or its id in `LOCKS`, which is where a lock is hung on a chest another file builds. It is offered as "Pick
   the lock" (his word, 16 Dec 2026) and opened on the lock's own page with the Lockpicks in the pack, each one that
   snaps there gone from it; with none the page shows none and the lock does not turn. A lock once opened stays open:
   the world's flag `picked:chest:<id>`. The first locked are the outlaws' (Session 3432; his A on #2848, 23 Dec 2026:
   "The outlaws' chests"): the old watchtower's own (the one that is not Corwin's, which a quest wants and stays
   open), the burnt farm's, and the camp's over the Deepwood's broad water, each at the lock of its place's danger
   tier. Outlaws carry Lockpicks, so the fight for one pays for it. A lock counts as a step of reach in what a chest
   holds (game/loot.js). The jump `locked` hangs one on the chest with Corwin's box for itself */
export const LOCKS = { loft: 2, farmstead: 1, 'dw-mere-camp': 2 };
export const lockOf = (d) => (S.w.flags['picked:chest:' + d.id] ? 0 : d.lock || LOCKS[d.id] || 0);
function pickLock(c) {
  if (!G.Panels) return;
  const id = 'chest:' + c.def.id;
  G.Panels.open('lock', { id, tier: lockOf(c.def), picks: count('lockpick'), snap() { take('lockpick'); },
    done(opened) { if (opened) { setFlag('picked:' + id); openChest(c); } else G.emit('save'); } });
}
function openChest(c) {
  const p = G.player, d = c.def, late = d.treasure && S.w.taken['chest:' + d.id]; /* opened before its treasure was in it: the treasure alone (Session 3859) */ c.open = true; S.w.taken['chest:' + d.id] = true; if (d.treasure) S.w.taken['chest:' + d.id + ':treasure'] = true; say('chest', p.pos);
  /* and its own light comes out of it as the lid lifts */
  G.fx.burst(_a.set(c.def.x, c.group.position.y + 0.4 * (c.def.small ? 0.66 : 1), c.def.z), TIER[KINDS.indexOf(c.def.kind)].c, 14 + 8 * KINDS.indexOf(c.def.kind), 2.2, 0.06);
  /* what it holds is thrown out before it as the lid comes up, and lies there to be walked to (game/drops.js) */
  const sc = c.def.small ? 0.66 : 1, y = c.group.position.y;
  Drops.spill('chest:' + d.id + (late ? ':treasure' : ''), c.def.x, y, c.def.z, c.zone, { loot: late ? [[d.treasure, 1]] : holdsNow(d), gold: late ? 0 : d.gold, yaw: c.def.yaw, up: 0.5 * sc, wait: 0.3 }); G.emit('save');
}
const STOREY = 2;                                      /* and a person or their door, who may stand on a step or a bank and never on another floor: m */
export const CHEST_REACH = 1.6;                        /* how far over or under your feet a chest's foot may be, and still be opened: m. A first guess */
function scan(saddle) {   /* (`saddle`: what is in reach of one on a horse, who is asked down to it first; game/ride.js, Session 3578) */
  const p = G.player; if (!G.started || p.dead || p.rapt || G.paused || Talk.id || !G.control || ((p.mode !== 'move' || !p.grounded) && !saddle && p.mode !== 'dive' /* (a chest is opened under water too: game/diving.js) */) || busy || G.opening) return null;
  let best = null, bd = 1e9; const fight = fighting();
  const test = (x, z, r, it) => { const d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d < r && d < bd) { bd = d; best = it; it.d = d; } };
  /* one is spoken to on the floor they are on (his note of 26 Dec 2026: "I am prompted to press E after walking in the Inn to
     talk to Corwin or Nessa, but they are upstairs"; Session 3620) */
  if (!fight) for (const f of G.folk) if (f.zone === G.zone && !f.mute) {
    const abed = asleep(f); if (abed) { for (const s of abed) if (Math.abs(p.pos.y - s.y) < STOREY) test(s.x, s.z, s.r, { type: 'asleep', npc: f, label: abedLabel(f) }); continue; }   /* one in bed, at their door (actors/folk-day.js; Session 3588) */
    if (Math.abs(p.pos.y - f.pos.y) < STOREY) test(f.pos.x, f.pos.z, 3.6, { type: 'talk', npc: f, label: 'Talk to ' + f.name });
  }
  if (!fight && G.askway) for (const q of G.askway.talkers(p)) test(q.x, q.z, q.r, { type: 'talk', npc: q.npc, label: q.label });   /* a town's guards and innkeepers, who tell the way (game/askway.js; Session 3787) */
  if (!fight && G.patrolTalk) for (const w of G.patrolTalk(p)) test(w.pos.x, w.pos.z, 3, { type: 'talk', npc: w, label: 'Talk to the soldier' });   /* the Crown's patrol on the road (world/patrol.js; Session 3532) */
  if (!fight && G.sellers) G.sellers.near(p, test);   /* whoever is at their goods (game/sellers.js; Session 3798) */
  for (const s of spots) { if (s.zone !== G.zone || (G.burned && !s.ruin && G.burned.off(s)) /* the village is burned (world/burned.js; Session 3687) */ || (fight && s.act !== 'leave' && s.act !== 'enter' && !s.door /* `door`: a room's own way in or out (world/gate2.js; Session 3437) */) || (s.when && !s.when()) /* `when`: a spot that is there only some of the time (the same) */ || (s.y !== undefined && Math.abs(p.pos.y - s.y) > CHEST_REACH) /* a spot with a height is offered only to one who stands level with it: the old road's milestone, 58 m over the bay */) continue; test(s.x, s.z, s.r, { type: 'spot', s, label: s.label }); }
  /* a chest is offered only to one who stands about level with it (Session 3338): the scan measured across the ground
     alone, so one on the roof of the outlaws' store was offered the chest on the loft overhead */
  for (const c of chests) if (!c.open && c.zone === G.zone && c.group.visible /* (the sea's places share their numbers: another's is hidden here; Session 3818) */ && Math.abs(p.pos.y - c.group.position.y) < CHEST_REACH) test(c.def.x, c.def.z, 2.1, { type: 'chest', c, label: lockOf(c.def) ? 'Pick the lock' : c.def.small ? 'Open the box' : 'Open the chest' });
  /* and one that is a chest only until it is opened (actors/mimic.js; Session 3435) is offered as a chest is, by the same rule */
  for (const f of G.foes) { const l = f.lair; if (l && l.shut && l.zone === G.zone && Math.abs(p.pos.y - l.y) < CHEST_REACH) test(l.x, l.z, 2.1, { type: 'lair', l, label: 'Open the chest' }); }
  for (const h of herbs) if (!h.taken && h.zone === G.zone) test(h.def.x, h.def.z, 1.8, { type: 'herb', h, label: HERB_LABEL[h.kind] });
  return best;
}
function use(it) {
  const p = G.player;
  if (it.type === 'talk') startTalk(G.askway ? G.askway.talkOf(it.npc) : it.npc.talkId, it.npc);
  else if (it.type === 'asleep') knock(it.npc);
  else if (it.type === 'chest') { if (lockOf(it.c.def)) pickLock(it.c); else openChest(it.c);
  } else if (it.type === 'lair') { it.l.open();
  } else if (it.type === 'herb') { it.h.taken = true; it.h.mesh.visible = false; S.w.taken['herb:' + it.h.def.id] = S.w.day; give(it.h.kind); G.emit('picked', it.h.kind); /* (Alchemy's practice: game/brew.js) */ }
  else {
    const s = it.s;
    if (s.act === 'well') { p.hp = Math.min(p.hpMax, p.hp + 20); p.stam = p.stamMax; say('potion', p.pos); G.fx.heal(p); G.emit('note', 'The water is cold, and tastes of stone.'); }
    else if (s.act === 'board') startTalk('board', null, _a.set(s.x, p.pos.y + 1.4, s.z).clone());
    else if (s.act === 'rest') { if (s.need === 'camp_ok' && !S.c.met.captain) { G.emit('note', 'This is the Crown’s fire. Speak to the captain first.'); say('deny'); } else rest(s.arg); }
    else if (s.act === 'enter') { if (!(G.act && G.act.turned()) /* barred, on the first act's links alone (world/act-gate.js; Session 3710) */) enterZone('gate'); }
    else if (s.act === 'leave') enterZone('vale');
    else if (s.act === 'out') leaveCrypt();
    else if (typeof s.act === 'function') s.act(s, { enterZone, after, fadeTo });   /* a place's own doing (world/gate2.js; Session 3437) */
  }
}

// ---- talk
export function startTalk(id, npc, at) {
  const p = G.player, to = npc ? npc.pos : at;
  p.mode = 'talk'; p.act = null; p.block = false; p.target = null; p.armed = false; p.keepOut = false; p.faceTo = to; G.talking = true; G.prompt = null;
  const dx = to.x - p.pos.x, dz = to.z - p.pos.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, zn = Zones[G.zone];
  const ty = npc ? npc.pos.y + 1.46 * npc.scale : to.y;
  let side = 1; _a.set(p.pos.x - fx * 1.6 - fz * 1.15, p.pos.y + 1.66, p.pos.z - fz * 1.6 + fx * 1.15);
  if (zn.blocked(_a.x, _a.y, _a.z, 0.3)) { side = -1; _a.set(p.pos.x - fx * 1.6 + fz * 1.15, p.pos.y + 1.66, p.pos.z - fz * 1.6 - fx * 1.15); }
  G.cam.frame(_a, _b.set(to.x - fz * 0.25 * side, ty, to.z + fx * 0.25 * side), 38, 0.9);
  /* (the hand's own view, `yaw` and `pitch`, is left as it is: when the talk ends it is given back as it was; Session 3806) */
  Input.release(); Talk.open(id, npc);
}

// ---- the door, and the two grounds either side of it
/* Standing someone at a height they stood at before (a save taken up, a rest woken at; Session 3497). `up`: how far over
   the kept height the ground is looked for, so a floor a hand higher than it was is still found; `off`: how far from
   the kept height the floor found may be and still be the one stood on (further, and it has gone or was never one: a
   save from the air); `r`: the room a body needs. Answers the floor's height there, or null where there is none to
   stand on at that height or the place is inside something */
const STAND = { up: 0.3, off: 0.7, r: 0.25 };
export function floorAt(zone, x, z, y) {
  const zn = Zones[zone]; if (!zn || !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return null;
  let g = zn.groundAt(x, z, y + STAND.up); if (zn.tide) g = Math.max(g, zn.tide.top(x, z) - 1.25) /* borne up by a room’s water (Session 3619) */; if (!Number.isFinite(g) || Math.abs(g - y) > STAND.off) return null;
  if (zn.solid !== undefined && zn.ground(x, z) >= zn.solid) return null;
  return zn.blocked(x, g + 0.9, z, STAND.r) ? null : g;
}
/* (`y`, where it is known: the height the feet were at. The body is stood on the floor at that height, not on the
   highest thing there: an upper room, a bridge's deck, a cave's floor under a hill. `floorAt` says whether there is one) */
export function place(p, x, z, yaw, y) {
  p.pos.set(x, Zones[p.zone].groundAt(x, z, y === undefined ? 1e9 : y + STAND.up), z); if (Zones[p.zone].tide) p.pos.y = Math.max(p.pos.y, Zones[p.zone].water(x, z) - 1.25); p.vel.set(0, 0, 0); p.yaw = yaw; p.anim.started = false; p.grounded = true; if (!p.dead) p.mode = 'move'; p.act = null; p.target = null;
  G.cam.yaw = yaw; G.cam.pitch = 0.16; G.cam.init = false; G.cam.cut = null;
}
/* A zone is a region's outdoors or one of its rooms. Showing one loads its region first if another is loaded
   (world/regions.js: a second or two, so this is called with the screen dark). The land, the grass, the trees and the
   water are drawn in any region's outdoors; what is built is each region's own, shown in its outdoors (Session 3334) */
export function showZone(name) {
  loadRegion(regionOf(name)); if (G.rooms && G.rooms[name] && G.rooms[name].raise) G.rooms[name].raise();   /* a room built when it is first gone into (world/ironhaven-rooms.js; Session 3569) */
  if (name === 'gate' && G.hall && G.hall.raise) G.hall.raise();   /* and the Old Gate's hall is carved (world/gateornate.js; Session 3831) */
  if (G.rooms && G.rooms[name]) wentIn(name); setZone(name); G.player.zone = name; Shots.clear(); drawZone(name); syncProps();
}
/* which of the zones is drawn, and nothing else: whoever is in one stays in it. (A scene that looks out of the gate for a few seconds, at the land: game/sealmoment.js; Session 3932) */
export function drawZone(name) {
  const out = isOpen(name); G.zone = name;
  G.terrain.group.visible = G.grass.group.visible = G.flora.group.visible = G.water.mesh.visible = out; if (name === 'sea') G.grass.group.visible = false; /* (none is laid there, and the last land's went on being drawn, a million triangles of it; Session 3854) */ for (const id in G.builtOf) G.builtOf[id].group.visible = name === id; if (G.hall) { G.hall.group.visible = name === 'gate'; G.crypt.group.visible = name === 'crypt'; }
  for (const k in G.rooms || {}) G.rooms[k].group.visible = name === k;   /* a room built with its region (`G.rooms`: world/gate2.js; Session 3437) */
  G.sky.setInterior(out ? null : G.rooms && G.rooms[name] ? G.rooms[name].light : name === 'crypt' ? G.crypt.light : G.hall.light);
}
/* Waking on the slab (docs/story/the-crypt.md, room 1), through your own eyes (Michael, 17 Dec 2026: "the camera faces
   the ceiling, from the perspective of the player lying on the stone slab. But the player is already visibly standing,
   and does not move. That doesn't make sense. We need to embody the player's POV, and demonstrate them rising from the
   tomb/coffin"; Session 3293). The view is your head's from the first frame to the last: on your back with the vault
   over you, your eyes opening, shutting and opening; your head turned to one side and the other; sat up, with the way
   out before your feet; your legs over the side and the floor coming up; stood beside the slab. Only then does the
   view draw back out of your head to its place behind you, and your body is drawn from that moment and not before.
   (A body seen lying and getting up from outside is still owed, to the bodies: nothing in the rig lies down but the dead.)
   RISE is the head's path: [seconds, where the eyes are, what they look at, how wide the picture], each measured from
   the slab's middle with north as -z, eased from one to the next. WAKING is the blink (the dark lifts to `peek` in
   `open` seconds, shuts in `shut`, and lifts for good in `clear`) and how long the view takes to draw back (`out`).
   All first guesses */
const WAKING = { open: 0.9, peek: 0.3, shut: 0.35, clear: 1.5, out: 1.3 }, CRYPT_NEXT = 2.5;
const RISE = [
  [0.0, [0, 0.82, 0.78], [0, 5.2, 0.45], 62],          // on your back: the vault
  [2.9, [0, 0.82, 0.78], [0, 5.2, 0.45], 62],
  [3.9, [0, 0.83, 0.78], [-2.6, 3.4, 0.1], 62],        // the head turned to one side,
  [5.0, [0, 0.83, 0.78], [2.4, 3.8, -0.1], 62],        // and to the other
  [5.4, [0, 0.84, 0.76], [1.2, 4.6, -0.4], 62],
  [6.9, [0, 1.4, 0.16], [0.2, 1.6, -6], 60],           // sat up: the way out, past your feet
  [7.5, [0, 1.4, 0.16], [0.8, 1.35, -6], 60],
  [8.3, [0.64, 1.2, 0.2], [1.5, 0.15, -1.3], 60],      // legs over the side: the floor
  [9.3, [1.15, 1.62, 0.2], [1.15, 1.52, -6], 58],      // stood
  [9.6, [1.15, 1.62, 0.2], [1.15, 1.52, -6], 58],
];
let waking = null;
/* a whole save stood up, or a new one, as the loading page is asked about it: it waits for what a start does without, and the title may still be on the screen (ui/loading.js; Session 3961) */
const SAVED = { telling: true, wait: whenLate, get ready() { return LATE.here; } };
/* a rising cut short by a new telling: the body is drawn again */
const unwake = () => { if (waking) { waking = null; G.player.unseen(false); } };
export function wakeInCrypt() {
  const p = G.player, w = CRYPT.wake;
  if (G.zone !== 'crypt') showZone('crypt');
  place(p, w[0], w[1], w[2]); G.control = false; G.cinematic = true; p.unseen(true);
  waking = { t: 0, said: 0 }; rise(0);
  /* the eyes open, shut and open */
  fade.v = 1; fadeTo(WAKING.peek, WAKING.open, () => fadeTo(0.94, WAKING.shut, () => fadeTo(0, WAKING.clear)));
}
/* the head's view at this moment of the rising, given to the camera whole (a view shown from elsewhere, held at its end) */
function rise(dt) {
  const w = waking, p = G.player, s = CRYPT.slab, end = RISE[RISE.length - 1][0];
  if (G.zone !== 'crypt' || p.dead) { waking = null; p.unseen(false); G.cam.release(); G.cinematic = false; return; }
  w.t += dt; let i = 0; while (i < RISE.length - 2 && w.t >= RISE[i + 1][0]) i++;
  const A = RISE[i], B = RISE[i + 1], k = clamp((w.t - A[0]) / (B[0] - A[0]), 0, 1), e = k * k * (3 - 2 * k), breath = Math.sin(w.t * 1.7) * 0.006;
  _a.set(s.x + lerp(A[1][0], B[1][0], e), lerp(A[1][1], B[1][1], e) + breath, s.z + lerp(A[1][2], B[1][2], e));
  _b.set(s.x + lerp(A[2][0], B[2][0], e), lerp(A[2][1], B[2][1], e), s.z + lerp(A[2][2], B[2][2], e));
  G.cam.frame(_a, _b, lerp(A[3], B[3], e), 0.01); G.cam.cutK = 1; G.cam.yaw = 0; G.cam.pitch = 0.16;
  p.unseen(true);
  /* what is heard of it: cloth on stone as you sit up, and your feet finding the floor */
  if (w.said < 1 && w.t >= 5.6) { w.said = 1; say('roll', p.pos, 0.25); }
  if (w.said < 2 && w.t >= 8.5) { w.said = 2; say('step_stone', p.pos, 0.6); }
  if (w.said < 3 && w.t >= 8.8) { w.said = 3; say('step_stone', p.pos, 0.5); }
  if (w.t >= end) { waking = null; p.unseen(false); G.cam.release(WAKING.out); G.cinematic = false; G.control = true; Input.capture(); }
}
/* Out of the crypt (its door's spot, `out`): the day comes in white, and you stand on the hill where a new game has
   always begun, with the morning it has always begun on. There is no way back in: the crypt on the hill is a block */
export function leaveCrypt() {
  if (busy) return; busy = true; G.control = false; say('door', G.player.pos);
  const tint = G.post.final.uniforms.uFadeTo.value; tint.setRGB(1.15, 1.08, 0.94);
  fadeTo(1, 1.5, () => {
    const p = G.player; showZone('vale'); place(p, Land.PLACES.spawn.x, Land.PLACES.spawn.z, 0);
    S.w.restAt = 'crypt'; /* the hill's wayshrine, as for every new game: the one inside is behind you (Session 3785) */ G.hud.lastPlace = ''; setFlag('crypt_left'); Save.write();
    after(1.6, () => G.emit('banner', 'The Old Gates', 'Ashenmoor Vale'));
    if (!stage('out_of_dark')) after(6.5, () => setStage('out_of_dark', 10));
    fadeTo(0, 2.8, () => { tint.setRGB(0, 0, 0); G.control = true; busy = false; });
  });
}
/* the dark before another place, and no lighter until Ironhaven's files are here: the place may be one of theirs, or the
   point one wakes at (world/far.js; Session 3669). They are in a second or two after the start, so this is seldom a wait */
/* (`to`: the zone gone to, or a function that says it. A long wait has a page to read over it: ui/loading.js; Session 3961) */
export const darkFar = (secs, fn, to) => fadeTo(1, secs, () => Loading.during(to, fn));
/* Out of one region and into its neighbour, on foot (world/regions.js, `wayAt`): the screen goes dark as you reach
   the edge, the neighbour is loaded, and you stand as far inside it as the way sets, facing as you faced, with the
   neighbour's name over you. Whoever was after you is left behind (a foe whose zone is not yours gives up) */
export function travel(w) {
  if (busy) return; busy = true; G.control = false;
  darkFar(0.7, () => {
    const p = G.player, [x, z] = landing(w, p.pos.x, p.pos.z), yaw = p.yaw;
    showZone(w.to); place(p, x, z, yaw); if (G.ride) G.ride.crossed(w.to); /* mounted, and still mounted (Session 3578) */ spawnFoes();
    G.hud.lastPlace = ''; Save.write();
    after(1.2, () => G.emit('banner', REGIONS[w.to].name, ''));
    fadeTo(0, 1.2, () => { G.control = true; busy = false; });
  }, w.to);
}
/* `to`, for a door that is not the North Door's (world/gate2.js; Session 3437): where you stand beyond it, { x, z, yaw },
   the place's `name`, whether it is a gate's door going in (`gate`), and what is done once you stand there (`then`) */
export function enterZone(name, to) {
  if (busy) return; busy = true; G.control = false; say('door', G.player.pos);
  darkFar(0.6, () => {
    const p = G.player; showZone(name);
    if (to) place(p, to.x, to.z, to.yaw, to.y); else if (name === 'gate') place(p, 0, -7, 0); else place(p, SITES.gate.x, -461.5, Math.PI);
    if (to && G.rooms && G.rooms[name] && G.rooms[name].comeIn) G.rooms[name].comeIn(p);   /* a room's door has no room for a view behind it (world/roomkit.js; Session 3763) */
    G.hud.lastPlace = ''; G.hud.placeName(to ? to.name : name === 'gate' ? 'The Nave' : 'The North Door');
    /* a gate feeds what holds a charge, for nothing: by your coming in through its door (his A of 15 Dec 2026) */
    if (name === 'gate' || (to && to.gate)) rekindle();
    if (to && to.then) to.then();
    if (name === 'gate' && !flag('been_inside')) { setFlag('been_inside'); after(1.2, () => G.emit('banner', G.act && G.act.on ? 'The Wind Gate' /* (his word, 27 Dec 2026: the gate at home is the wind's; Session 3822) */ : 'The Dungeon of Shadows', 'Inside the North Door')); }
    Save.write();
    fadeTo(0, 0.9, () => { G.control = true; busy = false; });
  }, name);
}

// ---- rest, death, and getting up again
/* A rest point used (game/rest.js has the rest as you see it: the body, the view, the leaf beside you). A wayshrine or a
   fire is sat down at where it stands; a bed is got into behind a short dark, being up a stair from whoever sold it */
export function rest(where) {
  const p = G.player; if (busy || p.dead || Rest.on) return;
  if (G.enemyNear()) { G.emit('note', 'Not with enemies near.'); say('deny'); return; }
  if (!Rest.far(where)) { Rest.begin(where); return; }
  busy = true; G.control = false;
  fadeTo(1, 0.5, () => { busy = false; Rest.begin(where, { settled: true }); fadeTo(0, 0.9); });
}
/* What a rest does, which is not a choice (his word of 23 Dec 2026): whole again, the flask full, the enemies back, and
   here is where you wake if you fall. It passed six hours until Session 3459; now time passes only if you choose it */
export function restNow(where) {
  const p = G.player;
  p.hp = p.hpMax; p.stam = p.stamMax; p.mp = p.mpMax; p.flasks = p.flaskMax; p.post = 0; p.mend = null; p.boosts = null; /* (what the flask holds is filled by its own row of `G.restOptions` as each rest begins: game/brew.js, Session 3458) */ S.w.restAt = where;
  if (G.cold) G.cold.clear();   /* and warms you through (game/coldland.js; Session 3988) */
  cure();   /* a rest ends poison (game/state.js; Session 3449) */
  if (/^act-/.test(G.jumped || '') || where === 'sea-light' || where === 'sea-ice' || where === 'sea-orla' || where === 'ship' /* the bed below in her (Session 3861) */ /* (and a bed out at sea is woken in, not the link begun again; Session 3814) */ || where === FIRST.id /* and in the crypt, whose links show just that (Session 3785) */) again = null;   /* the first act gone on with from one of its links: once you have rested, a death wakes you there and does not begin the link again (Session 3761) */
  setWait(null);   /* and whoever was told to wait somewhere is with you again (Session 3769) */
  spawnFoes(); syncProps(); say('bell'); if (G.crossing) G.crossing.fetch();
}
/* a place's spot as the scan holds it, by its id, and one added after the places were built (game/rest.js) */
export const spotOf = (id) => spots.find((s) => s.id === id) || null;
/* every spot there is, for a map that signs the doors (ui/townmap.js; Session 3975): read, never written */
export const allSpots = () => spots;
G.at = { spots, spotOf, asleep };   /* for what marks a place (game/questmarks.js, ui/worldmarks.js; Session 3977) */
export const addSpot = (s) => { spots.push(s); return s; };
/* the zone one who has died will wake in, near enough for the page over a long wait (ui/loading.js): `respawn` decides */
const wakesIn = () => { if (G.zone === 'crypt' || (G.rooms && G.rooms[G.zone] && G.rooms[G.zone].wake)) return G.zone; const bed = Rest.wake ? Rest.wake(S.w.restAt) : null; return (bed && bed.zone) || (REST[S.w.restAt] || [])[3] || 'vale'; };
export function respawn() {
  if (busy) return; busy = true;
  darkFar(0.6, () => {
    if (again) { again(); Input.capture(); return; }
    /* one who dies in the crypt wakes at its wayshrine, or beside the slab again if they have not rested there yet (docs/story/the-crypt.md; Session 3785) */
    /* (and one who dies in a room that has a `wake` of its own begins again there: the lesser gate, just inside its door; world/gate2.js, Session 3437) */
    if (/^sea-/.test(S.w.restAt || '') && !(G.crossing && G.crossing.on)) S.w.restAt = null; if (S.w.restAt === 'ship' && !(G.sail && G.sail.on)) S.w.restAt = null; /* nor one aboard with no ship (Session 3861) */   /* a bed at sea with no ship at sea is not to be had again: the crypt's door instead (Session 3814) */
    const p = G.player, room = G.rooms && G.rooms[G.zone] && G.rooms[G.zone].wake ? G.zone : null, under = G.zone === 'crypt', r = room ? G.rooms[room].wake : under ? (S.w.restAt === FIRST.id && REST[FIRST.id]) || CRYPT.wake : REST[S.w.restAt] || REST.crypt;
    /* (one who last rested in a bed wakes beside it, on its floor: the rest says where, with the height; Session 3497) */
    const bed = !room && !under && Rest.wake ? Rest.wake(S.w.restAt) : null;
    if (bed && (bed.zone === 'sea' || S.w.restAt === 'ship') && G.crossing) G.crossing.home();   /* the ship is with whoever wakes in the lighthouse (Session 3814) */
    showZone(room || (under ? 'crypt' : bed ? bed.zone : r[3] /* a rest point of another region's names its zone (`addPoint`, game/rest.js; Session 3487) */ || 'vale'));
    if (bed && floorAt(bed.zone, bed.x, bed.z, bed.y) !== null) { p.revive(bed.x, bed.z, bed.yaw); place(p, bed.x, bed.z, bed.yaw, bed.y); } else { p.revive(r[0], r[1], r[2]); place(p, r[0], r[1], r[2], room ? r[3] : undefined /* (a room’s own waking place may say its height: Session 3619) */); }
    if (G.crossing) G.crossing.fetch(); if (G.crossing && G.crossing.on && G.zone === 'sea') G.crossing.seat();
    setWait(null); Save.stand(null); spawnFoes(); askedDeath = false; G.paused = false; Input.capture(); if (under) G.crypt.sheaf();   /* an archer's arrows (world/cryptways.js; Session 3785) */
    Save.write(); G.emit('banner', '', dateLine(S.w.day, G.sky.hour));
    fadeTo(0, 1.3, () => { G.control = true; busy = false; });
  }, () => wakesIn());
}

// ---- beginning, and taking up again
function syncSpell() { const sp = SPELLS[S.c.spell]; G.player.spell = sp ? { ...sp, cost: sp.cost * (perk('arcana', 25) ? 0.8 : 1) } : null; G.player.mpRegen = perk('arcana', 100) ? 2.4 : 1.2; G.player.mpMod = perk('arcana', 25) ? 0.8 : 1; }
function apply() {
  const p = G.player; Shots.clear();
  /* a telling that begins while the glass still hangs (game/opening.js) takes it down first */
  if (G.opening) G.opening.stop();
  if (G.waterfight) G.waterfight.end();   /* a kick or a thrust in the water still going (game/waterfight.js; Session 3969) */
  if (G.gatecast) G.gatecast.clear();   /* a cast still out, and its wait (game/gatecast.js; Session 3912) */
  if (G.feast) G.feast.stop();   /* and the stage of a draft's jump-in (game/feast.js) */
  if (LATE.here) LATE.all.Diving.sync();   /* the diving test's place, there on its links alone (game/diving.js; Session 3614) */
  Rest.sync();   /* nobody is resting in a telling just taken up, and its wayshrines are lit as it found them (game/rest.js) */
  p.dead = false; p.mode = 'move'; p.act = null; p.target = null; p.deck = null; p.deckK = 0; p.boarding = null; /* (nor aboard of what the last telling had you on; Session 3969) */ if (S.w.zone === 'sea' && G.crossing) G.crossing.raise(S.w.sea); /* (a page just opened has no sea yet; Session 4110) */ p.zone = Zones[S.w.zone] ? S.w.zone : 'vale';
  recalc(true);
  p.hp = S.c.hp > 0 ? Math.min(S.c.hp, p.hpMax) : p.hpMax; p.flasks = Math.min(S.c.flasks ?? p.flaskMax, p.flaskMax); p.mp = Math.min(S.c.mp ?? p.mpMax, p.mpMax); p.stam = p.stamMax;
  syncSpell();
  G.sky.hour = lastHour = S.w.hour; cor = S.w.corrupt / 3; U.uCorrupt.value = cor;
  if (p.zone === 'sea' && G.crossing) G.crossing.back(S.w.sea, true);
  showZone(p.zone);
  /* where you stood, at the height you stood at, if the save kept one and there is still a floor there (Session 3497);
     else as a save was always taken up: the gate's door, a room's waking place, or the top of whatever is at the place */
  Save.stand(null);
  if (floorAt(p.zone, S.w.x, S.w.z, S.w.y) !== null) place(p, S.w.x, S.w.z, S.w.yaw || 0, S.w.y);
  else if (Zones[p.zone].tide) place(p, ...G.rooms[p.zone].wake); else if (p.zone === 'gate') place(p, 0, -7, 0); else if (S.w.x === null || S.w.x === undefined || (p.zone === 'crypt' && Zones.crypt.ground(S.w.x, S.w.z) >= Zones.crypt.solid) || (G.rooms && G.rooms[p.zone] && Zones[p.zone].ground(S.w.x, S.w.z) >= Zones[p.zone].solid)) place(p, ...(G.rooms && G.rooms[p.zone] ? G.rooms[p.zone].wake || G.rooms[p.zone].stand : p.zone === 'crypt' ? CRYPT.wake : p.zone === 'vale' ? [Land.PLACES.spawn.x, Land.PLACES.spawn.z, 0] : [Land.region().places.arrive.x, Land.region().places.arrive.z, Math.PI / 2])); else place(p, S.w.x, S.w.z, S.w.yaw || 0);
  if (G.diving) G.diving.wake(p);
  spawnFoes(); syncProps();
  G.started = true; G.paused = false; busy = false; askedDeath = false; G.hud.trackDirty = true; G.hud.quiet = false; G.hud.lastPlace = '';
}
/* the opening's second line, by what was laid on you. The sword's is the slice's; the bow's and the staff's he passed
   as written on 10 Dec */
const WAKE = {
  sword: 'Stone under your back. A sword laid on your chest, the way they lay a knight’s.',
  bow: 'Stone under your back. A bow laid at your side with its arrows, the way they lay a hunter’s.',
  staff: 'Stone under your back. A staff laid in your hands, the way they lay a pilgrim’s.',
  /* the wand's: "The healer's" (his answer of 15 Dec 2026, out of four put to him) */
  wand: 'Stone under your back. A wand laid along your arm, the way they lay a healer’s.',
};
/* how long the line stands on black once it has arrived, in seconds. It was 4, a first guess: "there was not enough
   time to read the line … We need more time with the black screen before the waking animation plays" (Michael, 23 Dec
   2026; Session 3372) */
const WAKE_HOLD = 7;
// `make` is what the sheet chose, { name, laid, majors }, or a name alone (the slice's character by that name)
const worldSeed = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] || 1; } catch (e) { return (Math.random() * 4294967295 + 1) >>> 0; } };
export function startNew(make) {
  Tutor.reset();
  const m = typeof make === 'string' ? { name: make } : make || {};
  /* (from a jump-in, the opening's, the rows are the jump's own) */
  /* (and a new game begun from a jump is its own telling: dying in it is the game's dying, not the jump begun again) */
  /* a world has a number of its own, rolled once as it begins and kept in its row (`S.w.seed`; Session 3435): what differs
     from one telling to the next is read off it (game/mimics.js). A jump-in names its own, and under a script it is 0 */
  const seed = m.seed === undefined ? (G.testing ? 0 : worldSeed()) : m.seed;
  timers.length = 0; again = null; unwake(); newGame({ ...m, seed }); S.c.name = (m.name || '').trim() || 'Wanderer';
  if ((m.road || G.road /* (G.quick's: dev.js) */) !== 'old') G.act.begin();   /* a new game is the first act (his A on #3441, 28 Dec 2026; Session 3898): the world's row says so from its first moment, and a world begun before that day has no such word and keeps the older road. A check or a measure that wants that one asks for it by name */
  if (G.jumped) Save.clear(); else Save.begin(); apply();   /* a character of its own, beside whoever there is (game/save.js; Session 3598) */
  fade.v = fade.to = 1; G.control = false; G.cinematic = true;
  /* one line, the one that is by what was laid on you, and it goes by itself (his "keep the one line" of 16 Dec 2026,
     on docs/story/the-crypt.md). There were three and a key to press: "You do not remember lying down." before it, which
     the fall from the glass now says, and "The door of the crypt stands open on morning." after it, which stops being
     true once the door is yours to open */
  G.hud.showIntro([S.c.laid in WAKE ? WAKE[S.c.laid] : WAKE.sword], () => {
    /* one who wakes inside the crypt opens their eyes on its vault; the hill, the game's name and the first quest are at its door (leaveCrypt) */
    if (G.zone === 'crypt') { wakeInCrypt(); return; }
    G.cinematic = false; G.control = true; fadeTo(0, 2.6); Input.capture();
    after(1.2, () => G.emit('banner', 'The Old Gates', 'Ashenmoor Vale'));
    after(6.5, () => setStage('out_of_dark', 10));
    after(11, () => { G.hud.hintT = 24; });
  }, WAKE_HOLD);
}
/* `took`: a save chosen in the register, as `Save.keep` gave it; with none, the one being played or the newest */
export function continueGame(took) {
  if (!Save.read(took)) return false;
  /* a save that reads can still be one this build cannot stand up: it is left in its rows, and the title says so */
  try { apply(); } catch (e) { console.error('the save could not be stood up', e); Save.stumbled(); newGame(); G.started = false; return false; }
  fade.v = 1; fadeTo(0, 1.6); G.control = true; Input.capture();
  after(0.8, () => G.emit('banner', '', dateLine(S.w.day, S.w.hour)));
  if (Save.unborn) { Save.unborn = false; after(4, () => G.emit('note', 'A Gatelander’s gift: your magicka comes back a little faster.')); }   /* a save from before one could choose (Session 4102): told once, for the next write says who it is */
  return true;
}
/* A save chosen in the register (ui/register.js). From the title it is taken up as Continue is. In the middle of a game the
   screen goes dark first, and what that game still owed (its timers, a fight, a horse under you, a rest) goes with it. The
   game then writes its own save where you now stand, so that Continue is this one from here on */
function takeUp(took) {
  const go = () => {
    const p = G.player, was = G.started; timers.length = 0; again = null; saveT = -1; saveNote = false; autoT = 75; G.hitstop = 0; G.talking = false; G.hud.bq.length = 0; Talk.close(); Tutor.reset(); if (G.hud.introDrop) G.hud.introDrop(); unwake();
    if (was) { p.revive(p.pos.x, p.pos.z, p.yaw); G.cam.release(); }
    if (continueGame(took)) { G.cinematic = false; Save.write(); } else { G.started = false; fadeTo(0, 0.6); }
  };
  let zone = null; try { zone = JSON.parse(took.raw[1]).zone; } catch (e) { /* `continueGame` will say what is wrong with it */ }
  const load = () => Loading.during(zone, go, SAVED);
  if (!G.started) { load(); return; }
  busy = true; G.control = false; if (fade.v >= 1) load(); else fadeTo(1, 0.35, load);
}
// a jump-in (game/jumps.js): one moment set up whole, with no title before it and no opening lines. `setup` makes the
// save; dying in a jump begins it again.
/* A scene that comes before a telling (the glass: game/opening.js, his A of 16 Dec 2026 on how New Game begins). A
   fresh character is stood at `at` at `hour`, and `open` takes over. Nothing is saved while it lasts and nothing in
   the player's rows is touched: what the scene makes it hands to `startNew`, which is where the telling before this
   one is set aside */
export function startScene(at, hour, open) {
  Tutor.reset(); again = null; timers.length = 0; G.hud.bq.length = 0;
  newGame(); S.w.hour = hour; apply();
  const p = G.player; p.revive(at[0], at[1], at[2] || 0); place(p, at[0], at[1], at[2] || 0);
  fade.v = 1; fadeTo(0, 1.4); G.control = true; G.cinematic = false; Input.capture();
  open();
}
export function startJump(j, setup) {
  Tutor.reset();
  /* (one that `lives` is a long road and not a moment: a death on it is the game's own dying, and wakes you where you last rested; Session 3761) */
  again = j.lives ? null : () => startJump(j, setup);
  /* nothing owed by the telling before this one: its timers and its waiting banners go */
  /* (nor its opening line, if that still stood: left up, its end woke you in the crypt a second time, part way through
     the jump that had just woken you there; Session 3293) */
  timers.length = 0; G.hud.bq.length = 0; if (G.hud.introDrop) G.hud.introDrop(); unwake(); if (G.Panels.current === 'journal') G.Panels.close();   /* (nor a book left open: Session 3594) */
  newGame(j.make); Save.clear(); S.w.hour = j.hour ?? 12; setup(); S.w.zone = j.zone || S.w.zone || 'vale';
  apply();
  const p = G.player; p.revive(j.at[0], j.at[1], j.at[2] || 0); place(p, j.at[0], j.at[1], j.at[2] || 0);
  if (j.pitch) G.cam.pitch = j.pitch;   /* looked down on from higher: a parapet hides what is below from the usual height */
  G.hud.quiet = !j.quest; G.hud.trackDirty = true;
  if (j.y !== undefined) p.pos.y = j.y;   /* a jump-in under the land (a cave): its own height, since `place` stands you on the land over it */
  fade.v = 1; fadeTo(0, 1.4); G.control = true; G.cinematic = false; Input.capture();
  after(0.9, () => G.emit('banner', j.name, j.say || 'A jump-in. Your own save is not touched.'));
  /* a jump that is a scene of its own (the opening) takes over from here */
  if (j.open) j.open();
}

export const Play = {
  init() {
    wireQuests(); buildProps();
    const p = G.player;
    // what practice has taught the hand
    p.dmgMod = (tgt, def) => { let k = def.plain && !earned(tgt, p) ? def.plain / def.dmg : 1; /* (the last blow of a chain; Session 4077) */ if (def.third && perk('blade', 25)) k *= 1.25; if (tgt.mode === 'stagger' && perk('blade', 75)) k *= 1.5; if (p.answer && G.t - p.answer < 4 && perk('guard', 75)) { k *= 1.5; p.answer = 0; } if (def.word && perk('arcana', 50)) k *= 1.25; return k; };
    p.postMod = (def) => (def.big && perk('blade', 50) ? 1.5 : 1);
    p.stamMod = (def) => (def.light && perk('blade', 100) ? 0.67 : 1);
    // the bow: what is in the quiver, an arrow loosed, and the arrows a body gives back when it falls (game/shots.js)
    p.ammo = () => count('arrow');
    G.on('noammo', () => { say('deny'); G.emit('note', 'No arrows.'); });
    G.on('loose', (who, a) => {
      if (who !== p) return; const d = a.def, to = new V3(), k = clamp((a.charge - 1) / (HELD - 1), 0, 1);
      if (d.word) {
        /* a held cast (1.7) is paid for as it leaves, and every one leaves the staff's head or the wand's tip as the word cut there:
           straight, at its own pace. A gathered one is a burst from a staff and one heavy bolt from a wand */
        const w = carved(), cost = p.castCost(d), head = new V3(), byHand = !a.aim || a.aim.dead || !!G.lock && G.lock.part === 'head' /* pointed, or locked on a head: what a headshot is earned by (game/headshots.js; Session 3956) */, heavy = !!d.burst || !!d.heavy; if (!w || p.mp < cost) { say('deny'); return; }
        if (cost) { p.mp -= cost; p.mpT = G.t; } if (!p.anim.blade(_a, head)) p.anim.hand(1, head);
        if (!a.aim || a.aim.dead) aimFrom(p, head, to); else markFrom(p, head, a.aim, to);
        const wide = d.burst && d.burst * (p.casts.wide || 1);   /* (a school widens what the staff in the hand would burst) */
        Shots.loose(p, head, Shots.aim(head, to, d.speed * (p.casts.far || 1), new V3(), 0), { name: d.name, shot: true, byHand, dart: true, word: true, skill: 'arcana', dmg: d.dmg, post: d.post, stop: heavy ? 0.08 : 0.05, crit: d.crit, big: !!d.crit || (!!d.big && k > 0.8), burst: wide, heavy: !!d.heavy, color: w.color, ...(G.schools ? G.schools.cast({ ...d, burst: wide }, heavy) : null) }, a.charge);
        say(heavy ? 'spell_cast' : 'dart', p.pos, heavy ? 0.5 + k * 0.4 : 0.8); return;
      }
      if (!take('arrow', 1)) return; const from = p.anim.hand(-1, new V3()), v = d.speed + ((d.full || d.speed) - d.speed) * k, vel = new V3();
      /* a shot you point, tapped or drawn, leaves on the line you point it on, from the bow to what the mark is on, with nothing added: it
         goes straight for `STRAIGHT` metres, falls from there, and over a long way the mark is held high. One the game points (at a foe locked, and at nothing else:
         a tapped shot was pulled to the nearest before you until Session 3956) is an archer's, at the middle of the body and allowing for the fall */
      const own = !a.aim || a.aim.dead; if (own) vel.copy(aimFrom(p, from, to)).sub(from).setLength(v); else Shots.aim(from, markFrom(p, from, a.aim, to), v, vel);
      Shots.loose(p, from, vel, { name: d.name, shot: true, byHand: own || !!G.lock && G.lock.part === 'head', straight: own ? STRAIGHT : 0, skill: 'bow', dmg: d.dmg, post: d.post, stop: 0.05, crit: d.crit, big: d.big || k > 0.8, ...(G.schools ? G.schools.arrow(d, k) : null), ...(G.treasures ? G.treasures.arrow() : null) }, a.charge);
      say('bow_loose', p.pos, 0.6 + k * 0.4);
    });
    G.on('death', (o) => Shots.back(o));
    /* the crypt's first has fallen: the other two are let in, and come down the last stair already looking for you (CRYPT_NEXT, a first guess) */
    G.on('death', (o) => { if (o.id === 'crypt:0') after(CRYPT_NEXT, () => { if (G.zone !== 'crypt' || p.dead) return; spawnFoes(true); for (const f of G.foes) if (f.id === 'crypt:1' || f.id === 'crypt:2') f.aggro(true); }); });
    Tutor.init(); Rest.init(document.getElementById('ui'));
    // the ward: a disc of the staff's light before the body while the guard is held, which flares when it turns a blow
    {
      /* faint at its middle and bright at its rim, so what is behind it can still be seen coming */
      const g = new THREE.CircleGeometry(0.8, 36), n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const k = i ? 1 : 0.1; c[i * 3] = k; c[i * 3 + 1] = 0.9 * k; c[i * 3 + 2] = 0.62 * k; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.scale(1, 1.12, 1);
      wardM = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); wardM.visible = false; G.scene.add(wardM);
    }
    G.on('parry', (tgt) => { if (tgt === p && p.ward) wardK = 1; });
    G.on('blocked', (tgt) => { if (tgt === p && p.ward) wardK = Math.max(wardK, 0.45); });
    /* each blow of a warm blade that lands runs it down by one; what is cast, shot or spoken is not the blade's */
    G.on('hit', (att, tgt, dmg, def) => { if (att === p && !def.word && !def.shot && !def.spell) cool(S.c.equip.weapon); });
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffa050, 0, 22, 2); l.castShadow = false; G.scene.add(l); lights.push(l); }
    G.follow = () => { for (const l of lights) if (l.of && l.of.goes) l.position.set(l.of.x, l.of.y + 0.5, l.of.z); };   /* the lamps of a ship are carried with her between two looks at which are near (Session 3861) */

    /* whoever begins a talk, and however: the answers are there to be clicked (Session 4054; at supper the mouse was still the view's) */
    G.on('talkOpen', () => Input.release());
    G.on('talkClose', () => { G.talking = false; if (p.mode === 'talk') p.mode = 'move'; p.faceTo = null; G.cam.release(G.talkOut || 0); /* (eased back from the view on the speaker: game/talkview.js; Session 3658) */ G.talkOut = 0; if (!G.panelOpen && G.started && !p.dead) Input.capture(); });
    G.on('panel', (name) => { G.panelOpen = !!name; if (!name) for (const a of ['attack', 'dodge', 'jump', 'heavy', 'interact', 'flask', 'spell']) Input.clear(a); });
    // these arrive mid-sentence; let the speaker finish before the world answers
    const later = (fn) => Promise.resolve().then(fn);
    G.on('shop', (id) => later(() => { Talk.close(); G.Panels?.open('shop', id); }));
    G.on('rest', (where) => later(() => { Talk.close(); rest(where); }));
    G.on('ending', () => later(() => { Talk.close(); Save.write(); if (G.act && G.act.on && !G.act.done) return; /* the road goes on, until the act is over (game/act-one.js) */ if (G.Panels) G.Panels.open('ending'); else G.emit('banner', 'North, to Ironhaven', 'Here this telling ends, for now.'); }));
    G.on('read', (it) => G.Panels?.open('book', it));
    G.on('respawn', respawn);
    /* (no game begins before what a start does without has come: game/late.js; Session 3800) */
    G.on('newGame', (make) => Loading.during('crypt', () => startNew(make), SAVED));
    G.on('glass', () => whenLate((all) => all.Opening.start()));
    G.on('continue', (took) => (took ? whenLate(() => takeUp(took)) : Loading.during(() => Save.zone(), () => continueGame(), SAVED)));
    G.on('save', (manual) => { saveT = manual ? 0.01 : 0.6; saveNote = saveNote || !!manual; });
    G.on('playerHurt', () => { hurt = 1; });
    /* your own death is a fall and a break in the music (backlog 1.9): it stops where it is, and is not asked for
       again until you rise (the mix below) */
    G.on('playerDead', () => { S.c.deaths++; G.control = false; Talk.close(); if (G.sound) G.sound.music('none', true); });
    G.on('sigil', () => { syncSpell(); spawnFoes(true); G.cam.shake(0.6); });
    G.on('skills', syncSpell);
    G.on('castFire', () => {
      const sp = SPELLS[S.c.spell]; if (!sp) return; if (sp.cast) { sp.cast(p); return; } /* a gate's (game/gatecast.js; Session 3912) */ const k = perk('arcana', 50) ? 1.25 : 1;
      if (sp.kind === 'heal') { p.hp = Math.min(p.hpMax, p.hp + sp.power * k); G.fx.heal(p); say('heal', p.pos); gain('arcana', 3); return; }
      const from = p.anim.hand(-1, new V3()), t = p.target || p.assist(p.yaw, 24), dir = new V3();
      if (t) t.centre(dir).sub(from).normalize(); else dir.set(p.fx, 0.01, p.fz).normalize();
      G.fx.bolt(from, dir, 30, cor > 0.3 ? [1.5, 0.7, 2.8] : [2.8, 1.1, 0.25], (hit, pt) => {
        say('spell_hit', pt); G.cam.shake(0.12);
        if (hit) strike(p, hit, { name: 'caor', spell: true, dmg: sp.power * k / p.power, post: 1.6, stop: 0.07, unblockable: true }, { n: ++p.swingN, charge: 1 }, pt.clone());
      });
      gain('arcana', 1.5);
    });
  },
  update(dt, real) {
    const p = G.player, post = G.post.final.uniforms;
    // the frame's fade, the red at its edge, the grey of death
    if (fade.v !== fade.to) { const s = Math.sign(fade.to - fade.v); fade.v += s * fade.rate * real; if ((fade.to - fade.v) * s <= 0) { fade.v = fade.to; const f = fade.then; fade.then = null; if (f) f(); } }
    post.uFade.value = fade.v;
    if (waking) rise(dt);
    Drops.update(dt);
    hurt = Math.max(0, hurt - real * 1.6); post.uHurt.value = Math.max(hurt * 0.75, G.started && !p.dead && p.hp < p.hpMax * 0.3 ? 0.22 + Math.sin(G.t * 5) * 0.06 : 0);
    post.uDeath.value = damp(post.uDeath.value, p.dead ? 1 : 0, p.dead ? 1.2 : 6, real);
    post.uExposure.value = damp(post.uExposure.value, isOpen(G.zone) ? 1.0 : 1.22, 2, real);
    /* the crypt runs from dark to light: its own light is dimmest at the slab and fullest at the door (CRYPT_LIGHT, first guesses) */
    { const R = G.rooms && G.rooms[G.zone]; if (R && R.tick) R.tick(p, real); }   /* a room whose light differs from place to place sets its own (world/gate2.js) */
    if (G.zone === 'crypt') { const k = cryptRise(p.pos.z), L = G.crypt.light; L.ambI = CRYPT_LIGHT.amb[0] + (CRYPT_LIGHT.amb[1] - CRYPT_LIGHT.amb[0]) * k; L.keyI = CRYPT_LIGHT.key[0] + (CRYPT_LIGHT.key[1] - CRYPT_LIGHT.key[0]) * k; if (G.crypt.tick) G.crypt.tick(p, dt); }
    if (!G.started) { G.prompt = null; mixT -= real; if (mixT <= 0 && G.sound && G.sound.ready) { mixT = 0.5; G.sound.music('title'); G.sound.ambience({ wind: 0.5, birds: 0.4, river: 0, night: 0, cave: 0, fire: 0 }); } return; }
    Shots.update(dt); Tutor.update(dt);
    /* the staff: light gathers at its head while a cast is held, and the ward stands before the body while it is up */
    if (G.schoolsOf) G.schoolsOf.update(dt, real);
    if (G.gatecast) G.gatecast.update(dt);   /* what a great gate gives to cast (Session 3912) */
    const act = p.act, cw = carved(), up = !!cw && p.ward && p.block && !p.dead; wardK = Math.max(0, wardK - dt * 3.5);
    if (cw && act && act.def.word && act.def.drawn && !act.fired && act.t >= act.def.hold - 0.06 && p.anim.blade(_a, _b)) G.fx.mote(_b, (G.schools && G.schools.hue) || cw.color, clamp(act.held / (0.5 * (p.casts.gather || 1)), 0, 1));
    if (wardM) { wardM.visible = up || (!!cw && wardK > 0); if (wardM.visible) { wardM.position.set(p.pos.x + p.fx * 0.74, p.pos.y + 1.12, p.pos.z + p.fz * 0.74); wardM.rotation.y = p.yaw; wardM.scale.setScalar(1 + wardK * 0.35); wardM.material.opacity = (up ? 0.3 + 0.06 * Math.sin(G.t * 9) : 0) + wardK * 0.7; } }
    {
      const fires = G.fx.fires, i = fires.indexOf(brand), tq = G.torch && G.torch.zone === G.zone ? G.torch : null /* a torch that the air can put out (game/embers.js; Session 3618) */, lit = !p.dead && !(tq && tq.out) && p.anim.flame(_a);
      brand.dim = tq ? tq.k : 1; brand.r = 0.4 * (0.5 + 0.5 * brand.dim); brand.vx = tq ? tq.lx : 0; brand.vz = tq ? tq.lz : 0; brand.low = tq ? tq.low : 1; if (brandL && tq) brandL.intensity = 27.6 * brand.dim * brand.low;
      if (lit) { brand.x = _a.x; brand.y = _a.y; brand.z = _a.z; brand.zone = p.zone; if (i < 0) { fires.push(brand); lightT = 0; } offWalls(p, _a.x - p.pos.x, _a.z - p.pos.z, 0.8, 1.2); brand.lx = _b.x; brand.lz = _b.z; if (brandL) brandL.position.set(_b.x, _a.y + 0.45, _b.z); }
      else if (i >= 0) { fires.splice(i, 1); brandL = null; lightT = 0; }
    }
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
    // the clock, and what your choice did to the light
    const h = G.sky.hour; if (h < lastHour - 12) S.w.day++; lastHour = h; S.w.hour = h; Market.tick(); Lodgings.tick(p, dt); if (G.act) G.act.tick(dt);   /* the first act joined (Session 3700) */
    cor = damp(cor, G.corruptHeld ?? S.w.corrupt / 3, 0.35, dt); /* (`corruptHeld`: a scene that has not come to it yet, game/sealmoment.js; Session 3913) */ U.uCorrupt.value = cor; G.sky.cover = 0.5 - 0.17 * cor;
    // the way out of a region, walked
    if (!busy && !p.dead && G.control && !G.opening && isOpen(G.zone)) { const q = G.ride && G.ride.phase ? G.ride.lead() : p.pos /* (a horse is taken through a little sooner, by its pace: Session 3578) */, w = wayAt(q.x, q.z), next = !w && nearing(q.x, q.z); if (w) travel(w); else if (next && G.crossing && !G.crossing.on) G.crossing.ahead(next, 1e9, dt) /* (`G.crossing` comes after the first frame: Session 3895) */; else if (G.atDoors) G.atDoors(p, dt) /* the room behind the door one walks up to (world/roomkit.js) */; }
    /* and an edge that is no way: the wind off it turns you back (world/regions.js, `edgeWind`), and says so once each
       time you come into it */
    edge = !p.dead && !G.opening && isOpen(G.zone) && !Zones[G.zone].wide && !(G.hareHunt && G.hareHunt.lax(p)) /* running down a hare, or riding her home (Session 3964) */ ? edgeWind(p.pos.x, p.pos.z, WIND) : 0; p.blow = edge > 0 ? WIND : Zones[G.zone].tide ? Zones[G.zone].tide.flow(p) : Zones[G.zone].air ? Zones[G.zone].air(p, dt) : null /* what moving water carries (Session 3619), and the Wind gate's wisps (3667, on its test links alone) */;
    if (edge > 0.3 && !edgeSaid) { edgeSaid = true; const sea = p.wet > 0.5 && flag('act') && !flag('ship') && !flag('tide:told'); /* one who swims for it before they have a ship is told why, the first time (docs/story/the-ship.md; Session 3931) */ if (sea) setFlag('tide:told'); G.emit('note', sea ? TIDE_LINE : EDGE_LINE); } else if (edge < 0.05) edgeSaid = false;
    // reach
    Rest.update(dt, real);   /* one who rests: the way down, the leaf, the hours passing (game/rest.js) */
    const it = Rest.on ? null : (G.sail && G.sail.prompt()) || (G.ride && G.ride.prompt(scan)) || scan() || (G.ally && G.ally.prompt()) /* last of all, one who walks with you: to wait, or to come (actors/ally.js; Session 3769) */; if (it && G.trade) G.trade.put(it); G.prompt = it;   /* (a horse to get up on or down from: game/ride.js, Session 3517) */
    if (it && it.trade && G.trade.press(it, use)) { /* one who trades, by the one key for it (Session 4090) */ } else if (it && Input.pressed('interact')) { if (it.go) it.go(); else use(it); }
    for (const c of chests) if (c.open && c.k < 1) { c.k = Math.min(1, c.k + dt * 2.2); c.lid.rotation.x = (1 - (1 - c.k) ** 3) * 1.9; }
    if (stage('out_of_dark') === 10 && Math.hypot(p.pos.x + 40, p.pos.z - 150) < 64) setStage('out_of_dark', 100);
    placeT -= dt; if (placeT <= 0 && isOpen(G.zone)) { placeT = 0.5; let n = ''; for (const q of G.zone === 'vale' ? PLACE_NAMES : REGIONS[G.zone].names || NO_NAMES) if (Math.hypot(p.pos.x - q[0], p.pos.z - q[1]) < q[2]) { n = q[3]; break; } G.hud.placeName(n); if (!G.opening) lookAbout(G.zone, p.pos.x, p.pos.z); /* and what you have found is in your journal */ }
    // dying
    if (p.dead && !askedDeath && p.deadT > 2.8) { askedDeath = true; if (G.Panels) G.Panels.open('death'); }
    if (p.dead && askedDeath && !G.Panels && Input.pressed('interact')) respawn();
    Save.stand(p);   /* where you last stood on something, for a save made in the air (game/save.js) */
    // saving: soon after something worth keeping, and now and then besides
    if (G.opening) saveT = 0; /* nobody is saved on the glass: the one who stands there is not yet anyone */
    if (saveT > 0) { saveT -= real; if (saveT <= 0) { const ok = Save.write(); if (saveNote && ok) G.emit('note', 'Saved'); saveNote = false; /* (a write that fails says so itself, and why: game/save.js) */ } }
    autoT -= real; if (autoT <= 0) { autoT = 75; if (!fighting(40) && !busy && !G.opening) Save.write(); }
    // light from the nearest fires, once it is dark enough to matter
    lightT -= real;
    if (lightT <= 0) {
      lightT = 0.2; const vale = isOpen(G.zone), k = vale ? Math.max(U.uNight.value, G.gloom || 0) : 1; /* `G.gloom`: under rock, as by night (render/gloom.js) */ let n = 0; brandL = null;
      if (!vale) { const l = lights[n++]; offWalls(p, 0, 0.4, 1.2, 1.6); l.position.set(_b.x, p.pos.y + 2.3, _b.z); l.color.setRGB(0.8, 0.82, 1.0); l.intensity = 9 * (G.rooms?.[G.zone]?.fill ?? 1); l.distance = 16; }
      if (k > 0.03 || G.gloomNear) {   /* or a dark place is near: its fires are lit at any hour (`dark` on a fire; render/gloom.js) */
        const near = [];
        for (const f of G.fx.fires) { if (f.zone !== G.zone || f.baked) continue; /* `baked`: its light is in the city's table (render/lamplight.js; Session 3567) */ const d = (f.x - p.pos.x) ** 2 + (f.z - p.pos.z) ** 2; if (d < 42 * 42) near.push([d, f]); }
        for (const f of GLOWS) { if (f.zone !== G.zone) continue; const d = (f.x - p.pos.x) ** 2 + (f.z - p.pos.z) ** 2; if (d < 42 * 42) near.push([d, f]); }   /* a cave's light that is no fire (world/cavedark.js; Session 3488) */
        near.sort((a, b) => a[0] - b[0]);
        for (const [, f] of near) { if (n >= lights.length) break; const l = lights[n++]; l.position.set(f.x, f.y + (f.torch ? 0.45 : 0.5), f.z); if (f.took) f.took(l); /* one that is carried moves it every frame (game/treasures.js) */ if (f === brand) { brandL = l; l.position.set(brand.lx, f.y + 0.45, brand.lz); } if (f.color) l.color.setRGB(f.color[0], f.color[1], f.color[2]); else if (f.ring || (f.amber && !vale)) l.color.setRGB(1.0 - cor * 0.45, 0.55 - cor * 0.25, 0.2 + cor * 0.8); else l.color.setRGB(1.0, 0.56, 0.22); l.intensity = 46 * (f.glow ? f.r : Math.max(f.r, 0.6)) * Math.max(k, f.dark || 0) * (f.ring ? 1.6 : 1) * (f.dim ?? 1) * (f.low ?? 1); l.distance = f.reach || 24; l.of = f; }
      }
      for (; n < lights.length; n++) lights[n].intensity = 0;
    }
    /* what you hear. A room first (Session 3237): whether you stand in one, and how far its door stands open; the
       sound's own module does the rest. A fire the other side of a wall, a hearth heard from the road or the forge's
       fire from Bram's room, is heard at WALL of itself, a first guess */
    const here = G.zone === 'vale' ? roomAt(p.pos.x, p.pos.z) : null;
    G.here = here ? here.id : null;
    const behind = G.rooms && G.rooms[G.zone] && G.rooms[G.zone].door ? G.rooms[G.zone] : null;   /* a room behind a door of a city: the street’s air through its wall (world/ironhaven-rooms.js; Session 3569) */
    if (G.sound && G.sound.ready) G.sound.indoors(here || behind ? 1 : 0, here ? (G.built.doors.find((o) => o.id === here.id)?.open ?? 0) : 0);
    /* and under rock (Session 3404; world/under.js): the place you stand in, if it is one, and how far in. Heard only */
    const rock = G.started && !G.opening ? underAt(G.zone, p.pos.x, p.pos.y, p.pos.z) : null;
    G.under = rock ? rock.id : null;
    if (G.sound && G.sound.ready) G.sound.under(rock ? rock.kind : null, rock ? rock.k : 0, rock);
    mixT -= real;
    if (mixT <= 0 && G.sound && G.sound.ready) {
      mixT = 0.5; const vale = G.zone === 'vale', out = isOpen(G.zone), night = behind ? G.sky.night : U.uNight.value, air = behind ? behind.air : 0, at = behind ? behind.at : p.pos;
      G.sound.hour(G.sky ? G.sky.hour : S.w.hour, night);
      G.sound.music(G.music && !p.dead ? G.music /* a scene's own (fx/hush.js), which no fight's music is laid over */ : warMood(!p.dead && behind && behind.row && behind.row.music && behind.row.music(fighting(30)) /* a room with music of its own, told whether there is a fight (the Vault's: Session 3649) */ || (p.dead || (behind && behind.row && behind.row.silent) /* a room with no music at all (Session 3618) */ ? 'none' : G.opening ? 'glass' : G.zone === 'crypt' ? (fighting(30) ? 'combat' : 'none') : vale ? (fighting(30) ? 'combat' : Math.hypot(p.pos.x + 40, p.pos.z - 150) < (G.burned ? 150 : 100) ? (G.burned ? 'none' : 'village') : 'vale') : out || behind ? (fighting(30) ? 'combat' : Land.region().music ? Land.region().music(at.x, at.z) /* a region with music of its own, by where you stand in it (the Deepwood's three: game/woodmusic.js; Session 3494) */ : 'vale') : G.boss ? 'boss' : 'gate')));   /* a fight is given one of five written pieces by what is in it (game/war.js; Session 3450) */
      let fire = 0;
      for (const f of G.fx.fires) if (f.zone === G.zone) {
        if (f.room === undefined) f.room = f.torch || f.zone !== 'vale' ? null : roomAt(f.x, f.z);
        fire = Math.max(fire, (1 - Math.hypot(f.x - p.pos.x, f.z - p.pos.z) / 9) * (f.torch ? 0.4 : f.room === here ? 1 : WALL));
      }
      /* rain is heard as hard as it falls (render/weather.js), and the birds go quiet under it (Session 3338) */
      const rain = (out || behind) && G.weather ? clamp(G.weather.now.rain, 0, 1) * (out ? 1 : air) : 0;
      const roofed = Shelter.heard(G.zone, p.pos, rain);   /* how much of it is the open air's and how much is on the roof over you (world/shelter.js) */
      /* another region's water, heard as its definition says (`heard`; the Deepwood's river, brook and fall, Session 3355) */
      const def = !vale && out ? Land.region() : null, far = def && def.heard ? def.heard(p.pos.x, p.pos.z) : null;
      if (G.opening) G.sound.ambience({ wind: 0.12, cave: 0.35 });
      else G.sound.ambience(cityMix({ rain: roofed.rain, roof: roofed.roof, wind: out ? (0.5 + cor * 0.3 + edge * 0.5) * (1 - 0.85 * (G.fogK || 0)) /* (the fog that stays: world/fogbank.js) */ * (1 - (G.airless || 0)) /* (the air stopped: game/gatecast.js) */ : 0.08, birds: out ? (1 - night) * 0.7 * (1 - (G.fogK || 0)) * (1 - cor) * (1 - 0.85 * rain) * (1 - Math.max(G.still || 0, G.burned ? G.burned.k : 0)) /* the wood gone quiet (render/wildlife.js; Session 3493) */ : 0, river: vale ? clamp(1 - Land.riverDist(p.pos.x, p.pos.z) / 42, 0, 1) : far ? far.river : 0, night: out ? night * 0.7 * (1 - Math.max(G.still || 0, G.burned ? G.burned.k : 0)) : 0, cave: out || behind ? 0 : 0.8, fire: clamp(fire, 0, 1), ...(behind ? { wind: 0.5 * air, birds: (1 - night) * 0.7 * air * (1 - 0.85 * rain), night: night * 0.7 * air } : null), ...(behind && behind.row.heard ? behind.row.heard(p) : null) /* a room's own bed (the Furnace House's; Session 3584) */, lift: out ? liftHeard(G.zone, p.pos.x, p.pos.y, p.pos.z) : 0, ...(vale ? placesHeard(p.pos.x, p.pos.z) : far ? { falls: far.falls } : null), ...(G.zone === 'gate' ? { gale: galeHeard(p), lift: liftHeard(G.zone, p.pos.x, p.pos.y, p.pos.z) } : null) /* the Old Gate's wind and its columns (world/gatewind.js) */ }));
    }
  },
  HALL,
};
