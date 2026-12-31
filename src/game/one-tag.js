// The One Tag: the quest that gives you your ship (Session 3931; docs/story/the-ship.md, passed by Michael on 28 Dec 2026, #3467). THE RULES, and
// nothing that is drawn: Renaud, Gervase and Thibault stand in world/shipfolk.js, the yard and her launch are world/coast-portclare-yard.js and
// coast-launch.js, each part lies where its own place is built, and every word the four say is game/ship-words.js.
//   the quest      `one_tag`: 10 (the paper), 20 (three things to find), 30 (whole: a name, and a push), 100 (she floats). Its four journal entries are
//                  the page's own. It is begun by Lord Caldric's charge (game/act-two.js) or by Thurstan's own talk, whichever comes first.
//   a part         is cut loose where it is (`cut(id)`, the world's flag `tag:<id>`), and the tide takes it: from then on it lies in the yard. Gervase puts
//                  it in (`fit(id)`, `yard:<id>`: Session 3902's flags). One found before you were told of it waits there for you.
//   her name       `S.w.shipName`, set by `nameShip` and cleaned there and again whenever it is read: letters, spaces, a hyphen, an apostrophe, twenty at most
//   the launch     `tag:launched` from the blow, and `launched()` makes her yours: `ship`, `sea` and her berth at Portclare, which are what her own links set
import { G } from './ctx.js';
import { S, ITEMS, flag, setFlag, give, take, count } from './state.js';
import { QUESTS, Talk, stage, setStage } from './quests.js';
import { MARKS } from '../world/layout.js';
import { LINE_MOOD } from './talkmood.js';
import { sat, sit, sitter, sitterQuest } from './sitters.js';
import { THURSTAN, RENAUD, GERVASE, THIBAULT } from './ship-words.js';
import { berthAt } from '../world/gangway.js';
import './act-one-things.js';
import { startTalk } from './play.js';

export const PARTS = ['rudder', 'mast', 'sails'], TAG = 'ship_tag', Q = 'one_tag', MOST = 20;
export const loose = (id) => !!flag('tag:' + id), fitted = (id) => !!flag('yard:' + id), whole = () => PARTS.every(fitted);
export const afloat = () => !!flag('tag:launched'), named = () => !!flag('tag:named'), tagged = () => count(TAG) > 0 || !!flag('tag:given'), told = () => stage(Q) >= 20;

/* ---- her name */
export function cleanName(t) {
  const s = [...String(t ?? '').normalize('NFC').replace(/['`´‘]/g, '’').replace(/[^\p{L} \-’]/gu, '').replace(/ +/g, ' ').replace(/^[ \-’]+/, '')].slice(0, MOST).join('').replace(/[ \-]+$/, '');
  return /\p{L}/u.test(s) ? s : '';
}
export const shipName = () => cleanName(S.w && S.w.shipName);
/* as she is spoken of: “the Patience”, and “The Grey Heron” not twice */
export const theShip = () => { const n = shipName(); return !n ? 'your ship' : /^the /i.test(n) ? n : 'the ' + n; };
export function nameShip(t) { const n = cleanName(t); if (!n) return false; S.w.shipName = n; setFlag('tag:named'); G.emit('shipname', n); if (G.hud) G.hud.trackDirty = true; G.emit('save'); return true; }

/* ---- the tag: the one on forty hooks */
Object.defineProperty(ITEMS, TAG, { enumerable: true, configurable: true, value: { type: 'quest', value: 0, get name() { const n = shipName(); return n && named() ? 'Ship’s Tag: ' + n : 'Ship’s Tag'; }, get desc() { return 'A wooden tag from the harbour office at Portclare, off the only hook of forty that had one. ' + (named() ? 'Her new name is on it, in white.' : 'Turned over, it says: Patience.'); } } });
export const giveTag = () => { if (tagged()) return; setFlag('tag:given'); give(TAG); };
/* she is on the water, and it goes back on its hook */
const hang = () => { if (count(TAG)) take(TAG, count(TAG)); if (!flag('tag:hung')) { setFlag('tag:hung'); G.emit('note', 'The tag goes back on its hook.'); } };

/* ---- the parts */
const GONE = { rudder: 'The rudder goes down into the water, and the tide takes it.', mast: 'The mast comes down. The tide will have it by evening.', sails: 'The sail goes over the wall, down to the tide.' };
export function cut(id) { if (loose(id) || fitted(id)) return false; setFlag('tag:' + id); G.emit('note', GONE[id]); G.emit('save'); return true; }
export function fit(id) { if (fitted(id)) return false; setFlag('tag:' + id); setFlag('yard:' + id); moveOn(); G.emit('save'); return true; }
/* whether what lies in the yard may be put in: Gervase must know whose errand it is. (The yard's own test link, Session 3902, asks nobody) */
export const mayFit = (id) => !fitted(id) && (loose(id) || flag('yard')) && (tagged() || !!flag('yard'));
/* asked after anything that could move it on */
export function moveOn() {
  const at = stage(Q); if (!at || at >= 100) return;
  if (afloat()) setStage(Q, 100); else if (whole() && tagged()) setStage(Q, 30); if (G.hud) G.hud.trackDirty = true;
}
/* hers and yours: the sea opens with her (game/crossing.js), and she lies at the arm's end with her plank out (world/gangway.js) */
export function launched() {
  setFlag('tag:launched'); if (flag('ship')) { moveOn(); return; } S.w.sea = [0, 0, ...berthAt('portclare')]; setFlag('sailed:portclare'); setFlag('sea'); setFlag('ship', 'helm');
  moveOn(); if (G.sail) G.sail.sync(); G.emit('save');
}

/* ---- the marks and the quest */
const FORT_FOOT = { x: 309, z: 672 }, FORT_TOP = { x: 309.6, z: 649.6, y: 36.3 }, WAREHOUSE = { x: 434.4, z: 746.5 }, SHELF = 'coast-warehouse';
const mark = (id, o) => { MARKS['sitter_' + id] = { zone: 'coast', ...o }; return 'sitter_' + id; };
const M = {
  office: mark('tag_office', { x: 442, z: 777, room: 'coast-harbour-office' }), bench: mark('tag_gervase', { get x() { return G.tagfolk ? G.tagfolk.gervase().x : 446.4; }, get z() { return G.tagfolk ? G.tagfolk.gervase().z : 781; } }),
  rudder: mark('tag_rudder', { ...WAREHOUSE, room: SHELF }), mast: mark('tag_mast', { x: 768, z: 456 }), sails: mark('tag_sails', { get x() { return G.player && G.player.pos.y > 30 ? FORT_TOP.x : FORT_FOOT.x; }, get z() { return G.player && G.player.pos.y > 30 ? FORT_TOP.z : FORT_FOOT.z; } }),
  renaud: mark('tag_renaud', { x: 577.9, z: 844.3 }), yard: mark('tag_yard', { x: 566, z: 842 }), post: mark('tag_post', { x: 576.7, z: 841 }),
};
/* charged by Lord Caldric, and not yet been to Thurstan for the paper (“See him when we are done”; game/act-two-talk.js) */
const unread = () => !!flag('act') && !tagged() && !sat('thurstan:ship');
const WHAT = { rudder: 'a rudder', mast: 'a mast', sails: 'sails' }, WHERE = { rudder: 'The rudder: under the warehouse, at seven', mast: 'A mast: the wreck north of the town', sails: 'Her sails: over the old fort’s tower' };
const list = (a) => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const lacking = () => PARTS.filter((id) => !loose(id) && !fitted(id)), lying = () => PARTS.filter((id) => loose(id) && !fitted(id));
/* what it asks of you first: what lies in the yard while you are near, else the next thing that is wanting */
const next = () => { const a = lacking(), b = lying(), p = G.player && G.player.pos; return b.length && (!a.length || G.zone === 'coast' && p && Math.hypot(p.x - 572, p.z - 833) < 130) ? 'yard' : a[0] || 'yard'; };
sitterQuest(Q, { name: 'The One Tag', story: true, stages: {
  10: { get obj() { return unread() ? 'See Thurstan about a ship' : tagged() ? 'Find Gervase, who was her carpenter' : 'Show your commission to the harbour master at Portclare'; }, get mark() { return unread() ? 'act_aldwyn' : tagged() ? M.bench : M.office; }, log: 'Two gates on this island, and four that are not. Thurstan has found me a ship. He has not seen her.' },
  20: { get obj() { const n = next(); return n === 'yard' ? 'Have Gervase put in ' + list(lying().map((id) => (id === 'sails' ? 'her sails' : 'the ' + id))) : 'She wants ' + list(lacking().map((id) => WHAT[id])) + '. ' + WHERE[n]; }, get mark() { return M[next()]; }, log: 'She stands on the sand at Portclare with her side open. She wants a rudder, a mast and sails. Gervase has the planks.' },
  30: { get obj() { return !named() ? 'Tell Gervase what she is to be called' : seeHim() ? 'Talk to Renaud, the harbour master, on the sand by ' + theShip() : toldPost() || afloat() ? 'At high water, seven in the evening, knock out the last post under ' + theShip() : 'Be on the sand by ' + theShip() + ' at seven in the evening, to launch her'; }, get mark() { return !named() ? M.bench : seeHim() ? M.renaud : M.post; }, log: 'She is whole. She wants a name, and a push.' },
  100: { log: 'She floats.' } } });

/* ---- Thurstan, at his desk. He speaks of her once the gate under the lake has answered, and Lord Caldric has charged you with the other four, where that is in the game */
const UNDER = 'gate_under_lake';
export const thurstanKnows = () => stage(Q) >= 10 || !!flag('water_answered') && (!QUESTS[UNDER] || stage(UNDER) >= 100);
const Thurstan = sitter('ship_thurstan', { words: THURSTAN, when: {
  'You have been to the bottom of the lake': () => true,
  'You have heard, and not been to Portclare': () => !!sat('thurstan:ship'),
  'The ship is in the water': afloat,
}, does: { take() { sit('thurstan:ship'); if (stage(Q) < 10) setStage(Q, 10); } } });
/* once he has told you, he has his other talk too: turn about */
let turn = 0;
export const thurstan = (other) => (!thurstanKnows() ? null : sat('thurstan:ship') && turn++ % 2 ? other : Thurstan);

/* ---- Renaud, the harbour master */
/* who may still be asked to sail with you: game/crew.js, which is built on this file */
const needs = () => (G.crew ? G.crew.left() : []);
/* on the evening of the launch he is on the sand (world/shipfolk.js), and is talked to there (Session 4131). `renaud:post`: he has told you what is yours to do. `renaud:berth`: he has something to tell
   you, from the blow until he has said it (`owes`, game/crew.js); a world where she floated before there was this has it not, and is asked nothing. One who knocks the post out without him loses nothing */
export const toldPost = () => !!sat('renaud:post'), onSand = () => named() && !afloat() && !!G.launch && G.launch.evening();
const seeHim = () => onSand() && !toldPost(), still = () => afloat() && !!G.launch && G.launch.evening();
sitter('renaud', { words: RENAUD, when: {
  'You come without the commission': () => true,
  'You come with it': () => stage(Q) >= 10,
  'You have the tag': tagged,
  'It is the evening of the launch': onSand, 'He has told you about the last post': () => onSand() && toldPost(), 'The post still stands': () => !afloat(), 'The post is down': afloat, 'It is still the evening of the launch': still,
  'He has not told you where he tied your ship up': () => !!G.crew && G.crew.owes(), 'Sera is on the quay': () => needs().includes('sera'), 'Gervase is aboard': () => !!G.crew && (G.crew.hers('gervase') || !!G.crew.round()),
  'The ship is in the water': afloat, 'You have bunks empty': () => needs().length > 0, 'He is not aboard': () => needs().includes('gervase'), 'She is not aboard': () => needs().includes('sera'), 'The cook is not aboard': () => needs().includes('idir'),
}, does: { pay: giveTag, where: giveTag, empty: hang, sand() { sit('renaud:post'); if (G.hud) G.hud.trackDirty = true; }, bunks() { G.crew.heard(); } } });

/* ---- Gervase, her carpenter. What he says of a part he says once, and puts it in when you have done talking */
const news = (id) => () => tagged() && told() && !sat('gervase:' + id) && (loose(id) || fitted(id));
let put = null;
const seesPart = (id) => () => { sit('gervase:' + id); if (!fitted(id)) put = id; };
const Gervase = sitter('gervase', { words: GERVASE, when: {
  'You look at her before you have the tag': () => true,
  'You have the tag': tagged,
  'You come back with nothing': () => tagged() && told(),
  'The rudder has come': news('rudder'), 'The mast has come': news('mast'), 'The sails have come': news('sails'),
  'All three are in': () => tagged() && whole(),
  'She is in the water': afloat,
  'Any time you come back': () => afloat() && !!sat('gervase:launched'),
  'only if you carry Bram’s hammer': () => count('forge_hammer') > 0,
}, does: {
  need() { if (stage(Q) < 20) setStage(Q, 20); moveOn(); },
  rudder: seesPart('rudder'), mast: seesPart('mast'), sails: seesPart('sails'),
  launched() { sit('gervase:launched'); }, bram() { sit('gervase:bram'); },
}, picks: { 'brush: 0': () => nameShip('Patience'), 'think: 0': () => nameShip('Patience') } });
/* “I have another.” leads to the page where you write it, and to his brush only when it is written. And with her name on, and not yet launched, he says again
   what is left to do: his own line for it, without the painting */
for (const n of ['brush', 'think']) { const N = Gervase.nodes[n], i = GERVASE.nodes[n].opts.findIndex((o) => o[0] === 'I have another.'); N[1][i][1] = null; N[1][i][3] = () => ask(true); }
Gervase.words = { ...GERVASE, nodes: { ...GERVASE.nodes, post: GERVASE.nodes.named } };   /* (every node has its words beside it: the `jumps` suite reads the two together) */
Gervase.nodes.post = [GERVASE.nodes.named.say[0][1], Gervase.nodes.named[1]];
{ const root = Gervase.root; Gervase.root = () => (named() && !afloat() ? 'post' : root()); }
function ask(talk) { const npc = G.tagfolk ? G.tagfolk.man() : null; Promise.resolve().then(() => G.Panels.open('shipname', { done: (t) => { if (!nameShip(t) || !talk) return; if (npc) startTalk('gervase', npc); else Talk.open('gervase', npc); Talk.go('named'); } })); }
/* painted again, free, at any harbour's quay (world/shipfolk.js has the brush) */
export const rename = () => ask(false);
G.on('talkClose', () => { const id = put; put = null; if (id && !fitted(id)) G.emit('yard:fit', id); else moveOn(); });

/* ---- Thibault, the garrison */
sitter('thibault', { words: THIBAULT, when: {
  'You climb up to him': () => true,
  'You left without the sail': () => !!sat('thibault:asked') && told(),
  'You have the sail': () => loose('sails') || fitted('sails'),
  'only once Gervase has told you': told,
  'Before she sails': () => !afloat(), 'After': afloat,
}, does: { sail() { sit('thibault:asked'); }, give() { cut('sails'); } } });

LINE_MOOD.ship_thurstan = { '*': 'calm', offer: 'tired', wrong: 'wry', paid: 'amused', after: 'pleased' };
LINE_MOOD.renaud = { '*': 'dour', paper: 'noticing', name: 'calm', pay: 'amused', empty: 'pleased', sand: 'pleased', crowd: 'calm', pot: 'calm', tied: 'pleased', bunks: 'calm', sera: 'calm', fire: 'calm' };
LINE_MOOD.gervase = { '*': 'dour', sail: 'wary', went: 'sad', r: 'sad', rr: 'sad', left: 'wry', rudder: 'pleased', rudder2: 'wry', mast: 'pleased', mast2: 'wry', sails: 'pleased', sails2: 'amused', think: 'amused', hammer: 'noticing', bram: 'calm', launched: 'pleased', come: 'sad', thanks: 'pleased', after: 'pleased' };
LINE_MOOD.thibault = { '*': 'calm', first: 'noticing', sail: 'wary', roof: 'pleased', give: 'pleased', hat: 'amused', after: 'pleased' };

/* a jump-in's own way to stand somewhere in it: how far the quest is, what has been cut loose, what is in her, what she is called */
export function tagSet({ at = 0, off = [], fit: on = [], name = '' }) {
  if (at) { S.c.quests[Q] = { ...(S.c.quests[Q] || {}) }; setStage(Q, at); } if (at >= 20) { giveTag(); sit('gervase:went'); } for (const id of [...off, ...on]) setFlag('tag:' + id); for (const id of on) { setFlag('yard:' + id); sit('gervase:' + id); } if (name) { S.w.shipName = cleanName(name); setFlag('tag:named'); }
}
G.oneTag = { PARTS, cut, fit, mayFit, loose, fitted, whole, named, afloat, tagged, launched, shipName, theShip, cleanName, nameShip, rename, giveTag, moveOn, thurstan, thurstanKnows };
