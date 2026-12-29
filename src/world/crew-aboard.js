/* global THREE */
// The crew aboard (Session 3953; docs/story/the-crew.md): where each is by the hour, at sea and at a quay, and what each does for you. Their bodies are actors/shipmate.js's,
// their bunks and the table world/crew-berths.js's, and who has a place in her at all is asked of game/crew.js (`aboard()`).
//   Gervase    goes round her with a hammer, which is heard from anywhere in her
//   Sera       is in the bow at sea and calls what is ahead before you could make it out, once for each time she comes up to it; and by the plank at a quay
//   Idir       is at the stove, whose smoke is thicker for it, and at seven in the evening there is supper
//   supper     everybody aboard has a chair, and one is yours. Sit in it and they talk, one short talk a night, and then you may say something. Nothing is lost by not coming
//   night      each is in their own bunk from ten to half past five; but not while you have the wheel in the dark: then Sera stays up with you
// Each place is one object, in her own numbers: x across her, her bow to -z.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { S, fedK, flag, setFed, setFlag } from '../game/state.js';
import { Talk } from '../game/quests.js';
import { CREW, RIDERS, aboard, allyWaits, atSupper, hands, hers, onDeck, riding, round, setDown, tiedAt } from '../game/crew.js';
import { SAID, SUPPERS } from '../game/crew-words.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { Nav, shipOf, shipmate } from '../actors/shipmate.js';
import { BUNKS, CHAIRS, SEAT, TABLE, drawChair, drawCover, drawLaid, drawOwn } from './crew-berths.js';
import { AT, CF, LF } from './ship-below.js';
import { SHIP } from './ship.js';
import { Mesher, SURF } from './kit.js';
import { HARBOURS, SMALL, THINGS } from './seachart.js';
import { PLACES } from './seaplaces.js';
import { ashore, atPot, said, wakes } from './crew-ashore.js';
import { swing, lifted, SMALL as TACK } from '../actors/hammering.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import { angDelta, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _v = new V3(), E = -Math.PI / 2, W = Math.PI / 2, D = SHIP.waist, FO = SHIP.fore, Q = SHIP.quarter;
LOOKS.gervase_crew = LOOKS.gervase; SCALE.gervase_crew = SCALE.gervase; LOOKS.renaud_crew = LOOKS.renaud; LOOKS.finn_quay = LOOKS.finn; SCALE.finn_quay = SCALE.finn;
/* what she wore, with the village's badge gone and a season's weather in it */
LOOKS.sera_crew = { ...LOOKS.sera, armed: undefined };
LOOKS.idir_crew = { fair: 0.4, faceSeed: 17, skin: 0x7a4e30, hair: 0x17110d, hairStyle: 'short', beard: 0x1c1511, tunic: 0x9a4a2c, sleeve: 0xd8cba8, trousers: 0x3c3a34, boots: 0x3a2618, leather: 0x4a3018, apron: 0xcabf9f, trim: 0xb08a3c, bulk: 1.12, shoulders: 1.0, skirt: 'tunic' };

/* ---- what the hands do that nothing else has */
const beat = (t) => { const u = (t * 0.95) % 4; return u < 3 ? u % 1 : -1; };   /* three blows and a rest to listen */
const lift = (u) => (u < 0 ? 0.12 : lifted(u));   /* (the face lands on the nail's head: actors/hammering.js) */
const SEAM = [0.17, 0.19, -0.62], DOWN = [0, -1, 0], AHEAD = [0.1, 0, -1];
/* on his knees at a seam, a hand flat by it; and between the threes he bends his ear to it */
const hammer = (P, t, c) => { const u = c.beat = beat(t), k = c.lift = lift(u); P.rw = P.lw = 1; swing(P, TACK, SEAM, DOWN, AHEAD, k, 0.3, 1.0); P.lh.set(-0.2, 0.25, -0.52); P.lean = 1.2 - 0.25 * k; P.head = u < 0 ? -0.1 : 0.05; if (u < 0) P.tilt = 0.3; };
/* the hammer itself, in his fist: its handle's end at the origin, and its head to -z */
function tool() { const m = new Mesher(39540); m.at(0, 0, 0).ink(0x9a7a4c, SURF.wood, 0.05).box(0, 0, -0.1, 0.012, 0.016, 0.17); m.ink(0x4a4c52, SURF.plain, 0.05).box(0, 0, -0.24, 0.022, 0.06, 0.024); return m.mesh('ship:hammer'); }
/* and what he is at: a length of new timber on the deck before him, and the nail in it */
function nail() { const m = new Mesher(39541); m.at(0, 0, 0).ink(0xa9875a, SURF.wood, 0.05).box(-0.16, 0.08, 0, 0.36, 0.08, 0.075).ink(0x3a3b40, SURF.plain, 0).box(0, SEAM[1] - 0.003, 0, 0.011, 0.003, 0.011).box(0, SEAM[1] - 0.02, 0, 0.005, 0.02, 0.005); return m.mesh('ship:nail'); }
function inHand(c) { const on = c.at === true && c.lift !== undefined; let m = c.tool; if (!m) { m = c.tool = tool(); m.matrixAutoUpdate = true; c.rig.bones.handR.add(m); m.position.set(0, -0.075, -0.005); c.nail = nail(); c.nail.matrixAutoUpdate = true; c.nail.position.set(SEAM[0], 0, SEAM[2]); c.rig.root.add(c.nail); } m.visible = c.nail.visible = on; }
const shade = (P, t) => { const k = smooth(0.2, 0.6, Math.sin(t * 0.21)); P.lw = 1; P.lh.set(-0.3, 1.0, -0.36); P.rw = k; P.rh.set(0.07, 1.63, -0.2); P.rd.set(-0.9, 0.1, -0.2); P.lean = -0.06; };
const flat = (P) => { P.rw = 1; P.rh.set(0.2, 1.02, -0.4); P.rd.set(0, -0.2, -1); };

/* ---- the places */
const ship = (o) => ({ ship: true, ...o }), P = {}; P.bed = {}; P.chair = {};
for (const b of BUNKS) P.bed[b.id] = ship({ x: b.x, y: LF, z: b.z, yaw: b.yaw, lie: b.lie, feet: 0 });
for (const k in CHAIRS) P.chair[k] = ship({ x: CHAIRS[k].x, y: LF, z: CHAIRS[k].z, yaw: CHAIRS[k].yaw, seat: SEAT, rest: 'chair', does: k === 'idir' ? 'talk' : 'eat', tall: TABLE.tall, away: false });
const G_ = {   /* the carpenter's round, by the hour */
  boat: ship({ x: -1.05, y: D, z: 0.3, yaw: 0.6, seat: 0.3, rest: 'kneel', does: hammer, hits: true }), bow: ship({ x: -1.1, y: FO, z: -9.6, yaw: 0.4, seat: 0.3, rest: 'kneel', does: hammer, hits: true }), hold: ship({ x: -1.35, y: LF, z: -7.6, yaw: W, seat: 0.3, rest: 'kneel', does: hammer, hits: true }), stern: ship({ x: 1.9, y: Q, z: 10.6, yaw: Math.PI, seat: 0.3, rest: 'kneel', does: hammer, hits: true }),
  rail: ship({ x: 2.4, y: D, z: 0.9, yaw: E, does: flat }), wheel: ship({ x: 1.75, y: Q, z: 9.0, yaw: 0, does: 'back' }), home: ship({ x: -2.45, y: D, z: 0.0, yaw: W, does: flat }),
};
const S_ = { bow: ship({ x: 0.95, y: FO, z: -9.9, yaw: 0, does: shade, turns: false }), plank: ship({ x: -2.3, y: D, z: 1.0, yaw: W, does: 'back' }), night: ship({ x: 0.95, y: FO, z: -9.9, yaw: 0, does: 'back', turns: false }) };
const I_ = { stove: ship({ x: AT.stove[0] + 0.72, y: CF, z: AT.stove[1], yaw: W, does: 'stir', tall: 0.86, turns: false }), air: ship({ x: 1.6, y: D, z: -0.6, yaw: E, does: 'back' }), wash: ship({ x: 0.72, y: LF, z: -5.1, yaw: W, does: 'wipe', tall: TABLE.tall }) };
const wheel = () => !!(G.sail && G.sail.helm), atSea = () => !tiedAt(), abed = (h) => h >= 22 || h < 5.5;
/* raiders alongside: the crew keep below, at their own places by the table, until they are gone (what each does in that fight is the next session's) */
const fight = () => !!(G.raid && G.raid.on && G.raid.phase !== 'hunt' && G.raid.phase !== 'away');
const who = {
  gervase(h) { if (round()) return flag('crew:home') ? G_.home : G_.wheel; if (abed(h)) return P.bed.gervase; if (atSupper()) return P.chair.gervase; if (h < 7.5) return G_.rail; const k = Math.floor(h * 2); return [G_.boat, G_.hold, G_.boat, G_.rail, G_.bow, G_.stern, G_.rail][k % 7]; },
  sera(h) { const up = abed(h) && wheel() && atSea(); if (up) return S_.night; if (abed(h)) return P.bed.sera; if (atSupper() && !(wheel() && atSea())) return P.chair.sera; return atSea() ? S_.bow : S_.plank; },
  idir(h) { if (abed(h)) return P.bed.idir; if (atSupper()) return P.chair.idir; return h >= 20.5 ? I_.wash : h > 10 && h < 15 && Math.floor(h * 2) % 4 === 0 ? I_.air : I_.stove; },
};
/* a passenger: by the boat by day and in the guest's chair at supper; at night on the spare sail in the hold. A row of `RIDERS` may say otherwise (`where(h)`) */
const GUEST = { day: ship({ x: 1.75, y: D, z: -4.4, yaw: E, does: 'back' }), bed: ship({ x: -1.35, y: LF, z: -8.0, yaw: Math.PI, lie: 0.3, feet: 0 }) };

/* ---- the bodies: made one a frame, and only when there is somebody to be */
/* while she is going down, or lies on a bank: in her boat, and then on the quay by the shipwright (world/sinking.js; Session 3973) */
const lost = (id) => (G.hull ? G.hull.sink.where(id) : undefined);
const F = {}, NAMES = { gervase: ['Gervase', 'Ship’s Carpenter'], sera: ['Sera', 'Lookout'], idir: ['Idir', 'Cook, of Aurenne'] };
const own = { sera: () => (hers('sera') ? 'Lookout' : 'Of Ashenmoor') };
function body(id) {
  const [name, title] = NAMES[id], here = () => (hers(id) || (id === 'gervase' && round())) && !!shipOf();
  const f = shipmate(id + '_crew', { name, title: own[id] ? own[id]() : title, plan: () => { if (own[id]) f.title = own[id](); const w = lost(id); if (w !== undefined) return w; if (here()) return fight() && !round() ? P.chair[id] : who[id](G.sky.hour); return id === 'gervase' ? null : ashore[id](); }, during: id === 'idir' ? (n, c, g) => { if (n === 'which') { g.face = 0.67 + Math.PI; return 'back'; } if (n === 'yes' || n === 'no1') return 'eat'; return null; } : id === 'gervase' ? (n) => (n === 'home' || n === 'bunk' ? flat : null) : null, muted: id === 'idir' ? () => atPot() : null });
  f.wakes = id === 'sera' ? wakes : null; if (id === 'gervase') f.after = (c) => { c.at = f.aboard && !!f.place() && !!f.place().hits && !f.busy() && Talk.npc !== f; inHand(c); }; F[id] = f; return f;
}
const extra = { finn: () => shipmate('finn_quay', { name: 'Finn', title: 'On Leave', plan: () => ashore.finn(), muted: () => !!(G.crewAshore && G.crewAshore.w.step === 'gone') }), renaud: () => shipmate('renaud_crew', { name: 'Renaud', title: 'Harbour Master', plan: () => ashore.renaud(), muted: () => true }) };
function passenger(id) { const R = RIDERS[id], key = 'rider_' + id; if (R.look && !LOOKS[key]) LOOKS[key] = typeof R.look === 'string' ? LOOKS[R.look] : R.look; return shipmate(key, { name: R.name || '', title: R.title || 'Passenger', plan: () => { const w = lost(id); if (w !== undefined) return w; if (!flag('rider:' + id) || !shipOf()) return R.ashore ? R.ashore() : null; const h = G.sky.hour; return (R.where && R.where(h)) || (abed(h) ? GUEST.bed : atSupper() ? P.chair.guest : GUEST.day); }, during: R.during || null, muted: R.mute ? () => true : null }); }

/* ---- one who walks with you and has been told to wait on her: at supper they have the guest's chair, and at night the bed in the small room. They are set there and
   not walked there, and only while you are not looking: their legs are their own (actors/ally-way.js), and know nothing of a ship's stairs */
const ALLY = { chair: [CHAIRS.guest.x, LF, CHAIRS.guest.z - 0.5, Math.PI], room: [-1.5, LF, 1.4, W] }; let sent = null;
function companion() {
  const a = G.ally, d = shipOf(); if (!a || !d || !allyWaits() || riding().length) { sent = null; return; } const h = G.sky.hour, k = atSupper() ? 'chair' : abed(h) ? 'room' : null; if (k === sent || !k) { sent = k; return; }
  const p = G.player.pos, c = G.cam, see = (v) => { const e = Math.hypot(v.x - p.x, v.z - p.z); return e < 14 && Math.abs(v.y - p.y) < 1.8 && Math.cos(Math.atan2(-(v.x - p.x), -(v.z - p.z)) - c.yaw) > 0.2; }; const q = ALLY[k]; d.world(q[0], q[1], q[2], _v); if (see(a.pos) || see(_v)) return;
  a.pos.copy(_v); a.vel.set(0, 0, 0); a.yaw = q[3] + d.yaw; a.home.x = _v.x; a.home.z = _v.z; a.home.yaw = a.yaw; a.spotY = _v.y; a.deck = a.homeDeck = d; a.deckK = 1; a.grounded = true; a.anim.started = false; sent = k;
}

/* ---- what is set out in her: a chair for whoever has a place, a thing of their own by their bunk, and supper */
const T = { root: null, cover: {}, chairs: {}, own: {}, laid: {}, lamp: null };
const has = (k) => k === 'you' || k === 'fourth' || (k === 'guest' ? riding().length > 0 || allyWaits() : hers(k));
function set() {
  const root = G.Below && G.Below.root, deck = shipOf(); if (!root || !deck) return; if (T.root !== root) { T.root = root; T.chairs = {}; T.own = {}; T.cover = {}; T.laid = {}; T.lamp = null; T.solid = {}; T.box = null; }
  const any = hands().length > 0; for (const k in CHAIRS) {
    let q = T.chairs[k]; if (!q) { if (!T.box) T.box = [drawChair().mesh('ship:chair'), drawChair(true).mesh('ship:stool')]; const o = T.box[k === 'fourth' || k === 'guest' ? 1 : 0]; q = T.chairs[k] = new THREE.Mesh(o.geometry, o.material); q.position.set(CHAIRS[k].x, LF, CHAIRS[k].z); q.rotation.y = CHAIRS[k].yaw; q.castShadow = q.receiveShadow = true; root.add(q); }
    /* the stool that is nobody's yet is there once anybody else is; and yours is drawn out a little, always */
    q.visible = k === 'fourth' ? any : k === 'you' ? any : has(k);
  }
  for (const id of CREW) { let q = T.own[id]; if (!q) { q = T.own[id] = drawOwn(id).mesh('ship:own:' + id); root.add(q); } q.visible = hers(id); let c = T.cover[id]; if (!c) { c = T.cover[id] = drawCover(id).mesh('ship:cover:' + id); c.receiveShadow = true; root.add(c); } c.visible = !!F[id] && F[id].asleep && F[id].aboard; }
  const eat = any && atSupper() && !gone(), whom = ['you', ...hands(), ...(hers('idir') && hands().length === 3 ? ['fourth'] : []), ...(has('guest') ? ['guest'] : [])], key = whom.join('+'); for (const k in T.laid) T.laid[k].visible = eat && k === key; if (eat && !T.laid[key]) { T.laid[key] = drawLaid(whom).mesh('ship:laid'); root.add(T.laid[key]); }
}
/* today's is eaten: as the character keeps it, so that a save taken up at table is not a second supper */
const had = () => supper.done === S.w.day || !!(S.c.fed && S.c.fed.day === S.w.day);
const gone = () => supper.done === S.w.day && supper.up > 25;

/* ---- supper */
const supper = { row: null, done: 0, up: 0 };
const eats = () => atSupper() && !fight() && hands().length > 0 && hands().some((id) => F[id] && F[id].place() === P.chair[id] && !F[id].busy());
const rowFor = () => { const H = hands(), n = Number(flag('crew:suppers')) || 0, all = SUPPERS.filter((q) => q.needs.every((k) => H.includes(k)) && (q.needs.length > 1 || H.length === 1)); return all.length ? all[n % all.length] : null; };
const NAME = (id) => (NAMES[id] ? NAMES[id][0] : id);
/* the whole table as one talk: each line has the one who says it for its speaker, so that the view and the faces go round */
function table() {
  const row = supper.row, nodes = {}; const go = (id) => { Talk.npc = F[id]; const p = G.player; p.faceTo = F[id].pos; };
  row.say.forEach(([id, t], i) => { const last = i === row.say.length - 1; nodes['s' + i] = [t, last ? [...row.opts.map((o, k) => [o[0], 'a' + k]), ['(You eat.)', null]] : [['…', 's' + (i + 1)]], () => { go(id); return 0; }, i === 0 ? () => (hers('idir') ? 'He fills your bowl first, and waits to hear what you think of it.' : 'There is one lamp, and it swings.') : null]; });
  row.opts.forEach((o, k) => { nodes['a' + k] = [o[2], [['(You eat.)', null]], () => { go(o[1]); return 0; }]; });
  return { id: 'crew_supper', root: () => 's0', nodes };
}
const seated = { on: false, from: null, t: 0, talk: false };
export function sitDown() {
  const d = shipOf(), p = G.player; if (!d || seated.on) return; seated.on = true; seated.t = 0; seated.k = 0; seated.talk = false; seated.from = d.local(p.pos, new V3()).clone(); p.act = null; p.armed = false; p.block = false; p.sneak = false; p.target = null; p.vel.set(0, 0, 0); p.mode = 'rest'; p.restKind = 'sit'; p.restUp = false; p.restH = SEAT; p.rst.pose = REST.chair;
  if (eats() && !had()) { supper.row = rowFor(); } else supper.row = null;
}
/* and what it does for you, in a line */
function eaten() { const n = hands().filter((id) => F[id] && F[id].place() === P.chair[id]).length || 1; if (setFed(n)) G.emit('note', `You are well fed. Until supper tomorrow you have ${Math.round(fedK(n) * 100)}% more stamina, and it comes back faster.`, 'quest'); }
export function getUp() { const p = G.player, d = shipOf(); if (!seated.on) return; seated.on = false; if (d && p.mode === 'rest') { d.world(CHAIRS.you.x + 0.62, LF, CHAIRS.you.z + 0.25, p.pos); p.mode = 'move'; p.vel.set(0, 0, 0); } p.rst.pose = null; }
function sitting(dt) {
  if (!seated.on) return; const p = G.player, d = shipOf(); if (!d || p.dead || (p.mode !== 'rest' && p.mode !== 'talk')) { seated.on = false; return; } seated.t += dt; const k = smooth(0, 0.7, seated.t), q = CHAIRS.you;
  d.world(seated.from.x + (q.x - seated.from.x) * k, LF, seated.from.z + (q.z - seated.from.z) * k, p.pos); p.vel.set(0, 0, 0); p.yaw += angDelta(p.yaw, q.yaw + d.yaw) * Math.min(1, dt * 6);
  if (supper.row && !seated.talk && seated.t > 1.6) { seated.talk = true; const t = table(), f = F[supper.row.say[0][0]]; if (!f || !eats()) { supper.row = null; return; } supper.done = S.w.day; supper.up = 0; setFlag('crew:suppers', (Number(flag('crew:suppers')) || 0) + 1); G.talking = true; G.prompt = null; Talk.play(t, f); }
  else if (seated.talk && !Talk.id && supper.row) { supper.row = null; eaten(); G.emit('save'); }
  if (!Talk.id && seated.t > 1 && ['forward', 'back', 'left', 'right', 'jump'].some((a) => Input.down(a))) getUp();
}

/* ---- what she calls. `see` is how far off a thing is first drawn (world/seaplaces.js); she is this much before it */
const BEFORE = 320, called = {}; let next = 0, lastSaid = -99;
const word = (a) => (Math.abs(a) < 0.3 ? 'ahead' : a > 0 ? 'off to the left' : 'off to the right');
function calls() {
  if (G.t < next) return; next = G.t + 0.7; const s = G.sail, f = F.sera; if (!hers('sera') || !s || !s.on || !atSea() || !f || (f.place() !== S_.bow && f.place() !== S_.night) || !G.crossing || !G.crossing.at || Talk.id || G.t - lastSaid < 9) return; if (!onDeck() && !wheel()) return;
  const [x, z] = G.crossing.at(), see = (id, tx, tz, r, text) => { const d = Math.hypot(tx - x, tz - z), a = angDelta(s.yaw, Math.atan2(-(tx - x), -(tz - z))); if (d > r * 1.25) { called[id] = 0; return false; } if (called[id] || d > r || Math.abs(a) > 1.25) return false; called[id] = 1; lastSaid = G.t; const line = text.replace('{way}', word(a)); said(['Sera', line]); say('seaship_hail2', f.pos, 0.5); G.crewmates.last = { id, d, line }; return true; };
  if ((G.fogK || 0) > 0.4) return;
  for (const id in THINGS) { const q = THINGS[id], text = id === 'light' && flag('lit:light') ? SAID.lit : SAID[id]; if (text && q && see(id, q.x, q.z, ((PLACES[id] || {}).see || 900) + BEFORE, text)) return; }
  for (const id in SMALL) if (SAID[id] && see(id, SMALL[id].x, SMALL[id].z, 800, SAID[id])) return;
  for (const id in HARBOURS) { const q = HARBOURS[id]; if (SAID[id] && (id !== 'aurenne' || hers('idir')) && see(id, q.x, q.z, 1100, SAID[id])) return; }
  for (const q of (G.seaships && G.seaships.on && G.seaships.runs) || []) if (SAID[q.kind] && see('ship:' + q.id, q.x, q.z, 950, SAID[q.kind])) return;
}

/* ---- his hammer: on the stroke, as his arm has it, and from anywhere in her */
let was = 0;
function hits() { const f = F.gervase; if (!f || !f.aboard || !f.place() || !f.place().hits || f.busy() || Talk.npc === f) { was = 0; return; } const u = f.c.beat ?? -1, now = u >= 0.72 ? 1 : 0; if (now && !was && Math.hypot(f.pos.x - G.player.pos.x, f.pos.z - G.player.pos.z) < 40) say('wk_knock', f.pos, 0.5); was = now; }

/* her stove, when he is at it */
const smoke = { x: 0, y: 0, z: 0, zone: 'none', k: 0.8 };
function stove() { const d = shipOf(), f = F.idir, on = !!d && !!f && f.aboard && f.place() === I_.stove, i = G.fx.smokes.indexOf(smoke); if (on) { const [x, z, y] = AT.pipe; d.world(x, y + 0.1, z, _v); smoke.x = _v.x; smoke.y = _v.y; smoke.z = _v.z; smoke.zone = d.zone; if (i < 0) G.fx.smokes.push(smoke); } else if (i >= 0) G.fx.smokes.splice(i, 1); }

let once = false, world = null;
function tick(dt) {
  if (!G.started || !S.w || !G.crew) return; if (world !== S.w) { world = S.w; for (const k in called) delete called[k]; settle(); supper.done = 0; }
  if (G.region === 'coast' && G.sitters && !once) { once = true; G.crew.wire(); }
  for (const k in F) F[k].wake();
  const d = shipOf(), some = aboard().length > 0 || G.region === 'coast'; if (!some || !G.crew.afloat()) { if (seated.on) getUp(); return; }
  if (d) Nav.ready(d, G.Below && G.Below.bar ? [G.Below.bar] : []);
  const far = G.region !== 'coast'; for (const id of CREW) if (!F[id] && (hers(id) || (id === 'gervase' ? round() : !far))) { body(id); return; }
  for (const k in extra) if (!F[k] && !far && (k === 'renaud' ? G.crewAshore.watching() : true)) { F[k] = extra[k](); return; }
  for (const id of Object.keys(RIDERS)) if (!F['rider:' + id] && (flag('rider:' + id) || (RIDERS[id].ashore && RIDERS[id].ashore()))) { F['rider:' + id] = passenger(id); return; }
  if (d) { set(); companion(); hits(); stove(); calls(); } sitting(dt); if (!atSupper()) supper.up = 0; else if (supper.done === S.w.day && !Talk.id) supper.up += dt;
  const at = tiedAt(); if (at) for (const id of riding()) if (flag('rider:' + id) === at) setDown(id, at);
}
export function settle() { for (const k in F) if (F[k]) F[k].settle(); }
G.actors.push({ id: 'crew:aboard', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });

/* asked with her other prompts (game/sail.js) */
export function prompt() {
  const d = shipOf(), p = G.player; if (!d || seated.on || p.mode !== 'move' || !hands().length || !onDeck()) return null; d.local(p.pos, _v); if (_v.y > LF + 0.5) return null; if (Math.hypot(_v.x - CHAIRS.you.x, _v.z - CHAIRS.you.z) > 1.15) return null;
  return { type: 'ship', label: eats() && !had() ? 'Sit down to supper' : 'Sit at the table', go: sitDown };
}
G.crewmates = { F, P, T, G_, S_, I_, GUEST, supper, seated, settle, prompt, sitDown, getUp, eats, called, last: null, table, set, said };
