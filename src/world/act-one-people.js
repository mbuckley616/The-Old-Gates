/* global THREE */
// Who and what stands in the world for the first act's joined half (Session 3700; game/act-one.js is its rule, and its words are
// game/act-one-talk.js): Thurstan in the Herald's Office, Captain Brynn at the Lake Gate, the oldest stone to be looked at, and in the
// burned village Edna let up to, Brother Oswin to be spoken to, Bram where he fell, and the chest of the room you rented. Made the
// first time the act is on, and never otherwise: an ordinary game has none of it. Imports no piece of Ironhaven (world/far.js): each
// is stood by numbers read off the rooms, given here with what they were read off.
import { G, say, shown } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { stage } from '../game/quests.js';
import { acting, ashen, has, saw, looked, markAt, wireAct, kept, Steps, SPINE } from '../game/act-one.js';
import { talkFor, speaks } from '../game/act-one-talk.js';
import { POINTS } from '../game/rest.js';
import { addSpot } from '../game/play.js';
import { Folk, LOOKS } from '../actors/folk.js';
import { HumanAnim } from '../actors/anim.js';
import { person, redress } from '../actors/people.js';
import { heldItem } from '../actors/rig.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import { HOUSES, ORATORY } from './layout.js';
import { buildChest, HINGE } from './chests.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { Edna, BED, EDNA_DOOR } from './burned-edna.js';   /* her house as the fire left it, and the oratory's door (Session 3790) */
import { Oratory } from './burned-doors.js';
import { layQuivers } from './quivers.js';   /* arrows before the long fights, for one who shoots (Session 3775) */
import './act-two-people.js';   /* and Lord Caldric, and where the second act's road goes (Session 3930) */
import './act-gate.js';   /* the big gate barred, on a line of its own (Session 3710) */

const PI = Math.PI, V3 = THREE.Vector3, _h = new V3();
/* the archivist: the old game's colours for him; and a captain in the Crown's kit, bareheaded. Nobody's faces */
LOOKS.act_aldwyn = { fair: 0.45, skin: 0xd8c0a8, hair: 0xc8c4bc, hairStyle: 'short', beard: 0xc8c4bc, tunic: 0x7a1e22, dress: 0x7a1e22, sleeve: 0x5e171b, trousers: 0x2a2226, boots: 0x241a14, leather: 0x3a2a1c, trim: 0xb08a2e, skirt: 'long', bulk: 0.95 };
LOOKS.act_brynn = { ...LOOKS.captain, beard: undefined, hair: 0x6a4a2e, skin: 0xc8a080, hairStyle: 'tail', bulk: 0.98, shoulders: 1, fair: 0.55 };

/* the reading room over the public hall: its hearth, at the north end (world/ironhaven-rooms-herald.js); its stair's foot */
const AT = { aldwyn: { room: 'iron-herald', x: -7.6, y: 6.86, z: -13.2, yaw: PI, stair: { x: -7.7, z: 15.8, on: 'way', words: 'Up the stair' } }, brynn: { room: 'iron-lakegate', x: -10.6, y: 0, z: -8.0, yaw: Math.atan2(-4.6, 2) },
  stone: { room: 'iron-embers', x: 34.6, y: -33.82, z: 11.5 }, bram: { x: -21.2, z: 131.2, yaw: 2.2 } };
/* the street doors, in the city's metres */
const DOOR = { herald: [-50.5, -333.5], embers: [525.7, 640] };

let folk = null, body = null, box = null, spots = false;
const house = (id, x, z) => { const h = id === 'oratory' ? ORATORY : HOUSES.find((q) => q.id === id), c = Math.cos(h.yaw), s = Math.sin(h.yaw); return { x: h.x + x * c + z * s, z: h.z - x * s + z * c, yaw: h.yaw }; };
const named = (id) => G.folk.find((f) => f.id === id);
const ruined = () => acting() && flag('burned'), clear = () => ruined() && !!S.w.dead['faolchu:0'];

function stand(id, name, title, at) { const f = new Folk(id, { x: at.x, z: at.z, yaw: at.yaw, name, title }); f.zone = at.room; f.pos.y = at.y; f.apart = true; G.folk.push(f); G.actors.push(f); return f; }
/* one who does not get up: on a chair (`h` its height) or on the ground, turned as they sit, looking at you when you are near */
function seat(f, x, z, y, yaw, h, pose) {
  const rest = { kind: 'sit', k: 1, h: h || 0, pose: pose || h ? (P, A, e, hh, hy) => (pose || REST.chair)(P, A, e, hh, hy) : null, feet: 0 };
  f.sits = (dt, d) => {
    const s = f.st, p = G.player; f.rig.root.visible = d < 130; if (d >= 130) return; f.pos.set(x, y, z); f.vel.set(0, 0, 0); f.yaw = yaw;
    const you = d < 6 && !p.dead; s.x = x; s.y = y; s.z = z; s.yaw = yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null; s.gesture = null; s.look = you ? p.headPos(_h) : null; s.rest = rest; f.anim.update(dt, s);
  };
}

/* Edna, who would not be moved: propped on a pallet with her back to the wall, one leg out and the other drawn up a little, a hand held to
   the hip that is broken and the other in her lap (Session 3790) */
const hurt = (P, A, e, h, hy) => { const b = Math.sin(A.t * 1.25), y = h + 0.11; A.f0.set(0.12, h + 0.07, -0.9); A.f1.set(-0.13, h + 0.06, -0.78); P.lean = -0.2 * e + 0.012 * b; P.crouch = 0; P.curl = 0.16 * e; P.head = 0.1 + 0.01 * b; P.rw = P.lw = e; P.rh.set(0.23, y + 0.09, -0.1); P.rd.set(-0.4, -0.5, -0.8); P.lh.set(-0.06, y + 0.17, -0.24); return hy + (y - hy) * e; };

/* Bram, where he went out: his hammer in one hand until you take it, and the axe that is in the other */
function fallen() {
  const rig = person(LOOKS.bram), root = rig.root, anim = new HumanAnim(rig, { scale: 1.03 }), g = AT.bram, axe = heldItem('axe'); root.scale.setScalar(1.03); G.scene.add(root); root.name = 'act:bram';
  anim.hold(heldItem('hammer'), null); if (anim._place) anim._place(false); rig.bones.handL.add(axe); axe.position.set(0, -0.075, -0.005);
  return { rig, root, anim, axe, s: { x: g.x, y: heightAt(g.x, g.z), z: g.z, yaw: g.yaw, vx: 0.25, vz: 0.5, vy: 0, mode: 'move', u: 0, zone: 'vale', armed: true, block: false, action: null, gesture: null, look: null }, t: 0 };
}
/* the chest that stood in your room, whole, on the ground floor of the ruin with what fell round it */
function strong() {
  const at = house('inn', 1.4, 0.6), root = new THREE.Group(), [b, lid] = buildChest('plain'); lid.position.set(...HINGE); root.add(b, lid); G.scene.add(root); root.name = 'act:chest';
  const y = Zones.vale.groundAt(at.x, at.z, heightAt(at.x, at.z) + 1.2); root.position.set(at.x, y, at.z); root.rotation.y = at.yaw; root.updateMatrixWorld(true); const solid = Zones.vale.box(at.x, at.z, 0.5, 0.32, at.yaw, y - 0.5, y + 0.6);
  return { root, lid, solid, x: at.x, z: at.z, open: 0, want: 0 };
}
G.on('panel', (n) => { if (box && n !== 'store') box.want = 0; });

function spotsOnce() {
  if (spots) return; spots = true; const S1 = AT.stone, B = AT.bram, c = house('inn', 1.4, -0.35);
  addSpot({ id: 'act:stone', zone: S1.room, x: S1.x, z: S1.z, y: S1.y, r: 1.9, label: 'Look at the sigils', when: () => acting() && stage(SPINE.crypt) < 20 && !(S.c.quests[SPINE.crypt] && S.c.quests[SPINE.crypt].n), act: () => { say('ui_page'); looked(); } });
  { const d = house('edna', EDNA_DOOR.x, EDNA_DOOR.z); addSpot({ id: 'act:edna-door', zone: 'vale', x: d.x, z: d.z, r: 1.8, ruin: true, label: 'Push the door', when: () => clear() && Edna.free && !Edna.k && Edna.t < 0, act: () => Edna.push() }); }
  addSpot({ id: 'act:bram', zone: 'vale', x: B.x, z: B.z, r: 2.2, ruin: true, label: '', when() { this.label = has('bram') ? 'Loot' : 'See to Bram'; return clear() && stage(SPINE.home) >= 30 && (!has('bram') || !flag('act_bram')); },
    act: () => { if (!has('bram')) { G.emit('note', 'He’s gone. An axe is still in his hand. The forge behind him is a ruin.'); saw('bram'); } else Steps.hammer(); } });
  addSpot({ id: 'act:chest', zone: 'vale', x: c.x, z: c.z, r: 1.5, ruin: true, label: 'Open your chest', when: () => ruined() && kept('vale-room').length > 0, act: () => { box.want = 1; say('chest', G.player.pos); G.Panels.open('store', { id: 'vale-room' }); } });
}

/* the marks the compass and the maps point at: a room's by its street door (game/act-one.js, `toward`) */
/* Edna's window first, whoever is nearer: Bram's words are of what she saw. After her, the nearer of the two; and all three are free */
const nearest = () => { const lies = ashen(); if (lies) return lies; const L = { bram: AT.bram, oswin: house('oratory', 0, -ORATORY.d / 2 - 0.95), edna: house('edna', EDNA_DOOR.x, EDNA_DOOR.z) /* (each at the door: on a house's middle the mark brought you from the square to its back wall) */ }; let b = L.edna, bd = 1e9; if (!has('edna')) return b; const p = G.player && G.player.pos; for (const k in L) if (!has(k)) { const d = p && G.zone === 'vale' ? Math.hypot(L[k].x - p.x, L[k].z - p.z) : 0; if (d < bd) { bd = d; b = L[k]; } } return b; };
const door = (id) => { const r = G.rooms && G.rooms[id]; return r && r.door; };
const city = (id, x, z) => ({ zone: 'ironhaven', get x() { const d = door(id); return d ? d.x : x; }, get z() { const d = door(id); return d ? d.z : z; } });
markAt('act_aldwyn', city('iron-herald', ...DOOR.herald), 'iron-herald', () => (G.player.pos.y < 4 ? AT.aldwyn.stair : AT.aldwyn));
markAt('act_brynn', city('iron-lakegate', -400, 40), 'iron-lakegate', () => AT.brynn);
markAt('act_embers', city('iron-embers', ...DOOR.embers), 'iron-embers', () => { const q = downTo(G.player.pos); return q === AT.stone ? q : { ...q, on: 'way', words: 'The way down' }; });   /* (a step of the way is marked as one: game/questmarks.js; Session 3977) */
/* The oldest stone lies thirty-four metres under the ash hall, and a mark on it from up there turned you round at the chimney and sent you
   back the way you came (Session 3761). So the mark is the next place on the one way down, until you stand on the stone's own floor */
function downTo({ x, y, z }) {
  if (y < -32) return x > 90.8 || z < -30 ? (z < -26 ? { x: 97.2, z: -20 } : { x: 89.4, z: -0.9 }) /* the long dark, and its door */ : AT.stone;
  if (x > 66 && z < -30) return { x: 97.2, z: -46 };        /* the stair to the lower floor */
  if (y < -15.5) return { x: 67.5, z: -51 };                /* the dripping room */
  if (z < -6 || y < -2) return { x: 50.4, z: -42 };         /* the long stair */
  return x > 44 ? { x: 50.4, z: -8 } : { x: 45, z: -0.6 };  /* the chimney, and the halls before it */
}
/* the nearest enemy still up in the room you stand in, one on your own floor before one under it */
const alive = () => { let b = null, bd = 1e9; const p = G.player.pos; for (const f of G.foes) if (!f.dead && shown(f) && f.zone === G.zone) { const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) + 4 * Math.abs(f.pos.y - p.y); if (d < bd) { bd = d; b = f.pos; } } return b || false; };
markAt('act_vault', city('iron-vault', -400, 60), 'iron-vault', alive);
markAt('act_edna', { x: -80, z: 145.4 });
markAt('act_three', { get x() { return nearest().x; }, get z() { return nearest().z; }, get on() { return kindOf()[0]; }, get words() { return kindOf()[1]; } });
/* and what it is that is nearest (game/questmarks.js; Session 3977) */
function kindOf() { const n = nearest(); return n === ashen() ? ['thing', 'What is lying in the ash'] : n === AT.bram ? ['thing', 'Bram'] : Math.hypot(n.x + 80, n.z - 146) < 14 ? ['door', 'Edna'] : ['door', 'Brother Oswin']; }

/* the inn's bed is not slept in, travelled to or woken by once it has burned: one who last rested there wakes on the crypt's hill */
POINTS.inn.lapsed = () => (ruined() ? { zone: 'vale', x: 15.6, get y() { return heightAt(15.6, 550.6); } /* read once the vale is there: one may die in another region (Session 3898) */, z: 550.6, yaw: 0.5 } : null);

let was = null;
/* the two who are found in the ruin have been through it too (Session 3983; actors/figure-burnt.js): put on as they are set down there, and off again in a world where it stands */
const FIRE = { edna: { n: 5.1, soot: 0.75, loose: true, bare: { L: 1.136 } }, oswin: { n: 8.1, soot: 0.85, hem: 0.16 } }, WORN = {};
const through = (id, on) => { const f = named(id); if (f) redress(f.rig, on ? (WORN[id] = WORN[id] || { ...LOOKS[id], fire: FIRE[id] }) : LOOKS[id]); };
function tick(dt) {
  /* Corwin took the children east in it */
  if (G.wagon) { const gone = ruined(); if (G.wagon.solid.dead !== gone) G.wagon.solid.dead = gone; G.wagon.m.visible = !gone; }
  if (!acting()) { if (folk) { for (const f of [folk.aldwyn, folk.brynn]) f.mute = true, f.zone = ''; } if (body) body.root.visible = false; if (box) { box.root.visible = false; box.solid.dead = true; } was = null; for (const id of ['edna', 'oswin']) { const f = named(id); if (f) f.sits = null; through(id, false); } return; }
  layQuivers(); spotsOnce(); if (!folk) folk = { aldwyn: stand('act_aldwyn', 'Thurstan', 'Royal Herald', AT.aldwyn), brynn: stand('act_brynn', 'Captain Brynn', 'Captain of the Gatehouse', AT.brynn) };
  folk.aldwyn.zone = AT.aldwyn.room; folk.brynn.zone = AT.brynn.room; folk.aldwyn.mute = !speaks('act_aldwyn'); folk.brynn.mute = !speaks('act_brynn');
  if (G.zone !== 'vale' || !G.burned) { was = null; if (body) body.root.visible = false; if (box) { box.root.visible = false; box.solid.dead = true; } for (const id of ['edna', 'oswin']) { const f = named(id); if (f && f.sits) { f.sits = null; f.st.rest = null; } through(id, false); } return; }
  /* the ruin: its two living come to be spoken to when what hunts it is dead */
  const free = clear(); if (was !== free) {
    was = free; G.burned.letIn(free); through('oswin', true); through('edna', true); const e = named('edna'), o = named('oswin');
    if (o) { const q = house('oratory', 1.5, 2.6); o.mute = !free; seat(o, q.x, q.z, Zones.vale.groundAt(q.x, q.z, heightAt(ORATORY.x, ORATORY.z) + 1), ORATORY.yaw, 0); }
    if (e) { const q = house('edna', BED.x, BED.z); e.day = null; e.zone = free ? 'vale' : ''; e.mute = !free; if (free) seat(e, q.x, q.z, Zones.vale.groundAt(q.x, q.z, heightAt(-80, 141) + 0.6), q.yaw, 0.1, hurt); e.mood = free ? 'pain' : null; }
  }
  /* neither is spoken to through a wall: not till her door is down and his has been opened (Session 3790) */
  if (free) { const e = named('edna'), o = named('oswin'); if (e) e.mute = !Edna.open; if (o) o.mute = Oratory.shut; }
  const p = G.player.pos;
  if (!body && Math.hypot(p.x - AT.bram.x, p.z - AT.bram.z) < 150) body = fallen();
  if (body) {
    const b = body; b.root.visible = true; if (b.anim.item) b.anim.item.visible = !flag('act_bram');
    if (b.t < 9) { const n = b.t === 0 ? 240 : 1; for (let i = 0; i < n && b.t < 9; i++) { b.t += 1 / 30; b.s.mode = b.t < 0.1 ? 'move' : 'dead'; b.s.u = Math.max(0, b.t - 0.1); b.anim.update(1 / 30, b.s); } }   /* fallen long before you come: it settles before it is drawn */
  }
  if (!box && kept('vale-room').length) box = strong();
  if (box) { const on = kept('vale-room').length > 0 || box.want > 0; box.root.visible = true; box.solid.dead = false; if (!on) box.want = 0; const k = box.open; box.open += (box.want - box.open) * (1 - Math.exp(-9 * dt)); if (box.open !== k) box.lid.rotation.x = 1.75 * box.open; }
}
wireAct({ talk: talkFor, tick });
export { AT };
