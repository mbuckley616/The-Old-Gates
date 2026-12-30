/* global THREE */
// The moves you have earned (Session 3809). The rule of the gates, Michael's yes of 27 Dec 2026: a great gate gives the use of its
// element, and each MOVE of it is earned at a place of its own (docs/decisions.md; docs/story/the-sitters.md, approved the same day).
//   A move is a school and an action, 'uisce:sprint': the table of what there is is `HAS` in game/mixed.js. What a character has
// earned is `S.c.moves`, and which answers each action is `S.c.moveOn`. They change through `earnMove` and `setMove` and nothing else.
// The three old ones (the wind's run, the great jump, the glide) are still `S.c.swift`, `leap` and `glide`, given by `learn`: here they
// are three more moves by those names, had when they are had.
//   With none earned `G.schools` is null and the game is what it was. With one, the powers of game/schools.js answer to what was
// earned and to nothing else (`earned` there): nothing lights a weapon, no key is taken but P, which opens the page, and a staff costs what it did.
//
// HOW A PLACE GIVES ONE: `earnStone(...)`, once, from the place's `build`, or wherever its zone stands. It draws an old stone (a piece of the
// gates standing out in the world: world/oldstone.js; Session 3826), makes it solid, and asks for the hand. Asleep until `when()` is true; then
// it wakes, and a touch gives the move.
//   id      the spot's own name ('stone:spire')      zone  the zone it stands in      x, z  where       y  the floor (else the ground there)
//   move    'uisce:sprint', 'uisce:jump', 'uisce:dodge' ... or 'swift', 'leap', 'glide'
//   cast    'boulders': a spell, in place of a move (game/gatecast.js, a row that is its `own`); `move` is then 'cloch:cast', which says no more than whose it is (Session 4100)
//   when    () => true once it may wake. Left out, it is awake
//   form    which of the family (`FORMS`, world/oldstone.js): 'great' (left out: open ground, some 6 m tall), 'small' (a room or a roof, 3.6 m),
//           'flat' (a round slab, face up, its middle at x, y, z: for a stone that is laid; turn `st.g` to lay it face down)
//   magic   whose: 'wind', 'water' or 'stone'. Left out, it is the move's own school's. The great jump's and the glide's are the wind's: they wake after its gate
//   yaw     which way its marked face looks; r, how near the hand must be (2.4); label, the prompt's words
//   parent  the group a region's `build` was handed, so that it is hidden with the region. Left out, it is shown by the zone
//   bare    true where the place draws the stone itself: then there is the touch alone, and `lit(on)` is told when it lights
//   off     () => true while it cannot be touched at all (laid face down, behind a door)
//   there   () => false while there is no such stone at all: not drawn, not solid, not touched
//   scene   false: no moment of its own (fx/awaken.js), the move given at once as it was before. True for a `bare` one that wants it. Else as it is drawn
//   reveal  false: the place calls `st.reveal()` itself, when it is ready. Else it plays as `when()` turns true with the player within 45 m
//   into    where the light goes: 'feet', 'hands' or 'body'. Left out, by the action: a run or a leap the feet, a dodge the body, the air the hands
//   heart   [x, y, z], the middle of the light, for a `bare` one (else 1.3 m over x, y, z)
//   tried   (how) => {}, each time a hand is put on it, before anything else is: 'cold', 'gift' or 'spent' (Session 3830)
//   then    () => {}, once: as the moment ends, or at once where there is none or it is cut short
// It hands back `st`: { touch(), reveal(then), awake(), had(), state, g, drawn }. `state` is 'asleep', 'near', 'awake', 'moment' or 'yours'. The move is had, and
// saved, from the instant of the touch, whatever becomes of the moment. Import it straight from a region's piece or a late file, and never from a file of the start.
import { G, say } from './ctx.js';
import { S, learn, recalc } from './state.js';
import { Input } from '../core/input.js';
import { ACTIONS, HAS } from './mixed.js';
import { addSpot } from './play.js';
import { Zones } from '../world/collide.js';
import { buildOldStone } from '../world/oldstone.js';
import { Moment } from '../fx/awaken.js';

export const OLD = { swift: 'gaoth:sprint', leap: 'cloch:jump', glide: 'gaoth:air' };
const OF = Object.fromEntries(Object.entries(OLD).map(([k, m]) => [m, k]));
/* what is said, once, as each is given: its name, and the key it is on. Plain drafts */
const KEY = { sprint: ['Shift', 'L3'], jump: ['Space', 'A'], dodge: ['Q', 'B'], air: ['Space', 'A'], guard: ['right click', 'LB'], rise: ['right click and press Space', 'LB and press A'], blow: ['left click', 'RB'] };
const SAY = {
  'uisce:sprint': ['Skating', 'Hold # to skate, over water too'], 'cloch:sprint': ['The Charge', 'Hold # to charge'], 'gaoth:sprint': ['The Wind’s Run', 'Hold # to run on the wind'],
  'cloch:guard': ['The Wall', 'Hold # and stone comes up before you'], 'cloch:rise': ['The Pillar', 'Hold #: stone comes up under you'], 'cloch:blow': ['The Crack', 'Hold #, then let go: the ground opens before you'],
  'uisce:jump': ['The Water Spout', 'Hold # and water carries you up'], 'cloch:jump': ['The Great Jump', 'Hold #, then let go'], 'scath:jump': ['Left Behind', 'Hold # to go up unseen'], 'solas:jump': ['Daybreak', 'Hold # and light goes off under you'],
  'tine:dodge': ['The Burst', 'Press # to be thrown through fire'], 'uisce:dodge': ['Turning to Water', 'Press # and blows go through you'], 'gaoth:dodge': ['Blown Apart', 'Press # and the wind throws you clear'], 'scath:dodge': ['The Step', 'Press # to step through the dark'],
  'tine:air': ['Flight', 'Hold # in the air to fly'], 'gaoth:air': ['The Glide', 'Hold # in the air to glide'], 'solas:air': ['The Pane', 'Press # in the air to stand on light'],
};
const real = (m) => { const [id, a] = String(m).split(':'); return !!HAS[a] && HAS[a].includes(id); };

/* whether a character has this move, by its school and its action */
export const hasMove = (id, a) => { const m = id + ':' + a; return OF[m] ? !!S.c[OF[m]] : (S.c.moves || []).includes(m); };
/* what answers each action: what was chosen for it, if it is had; plain, if plain was chosen; else whatever is had for it */
export const moveSet = () => Object.fromEntries(ACTIONS.map((a) => { const w = (S.c.moveOn || {})[a], h = HAS[a].filter((id) => hasMove(id, a)); return [a, w === null ? null : h.includes(w) ? w : h[0] || null]; }));

/* A move is earned: kept on the character, put on its action, and told once. False where it was had already */
export function earnMove(m, quiet) {
  m = OLD[m] || m; if (!real(m)) return false; const [id, a] = m.split(':'); if (hasMove(id, a)) return false;
  if (OF[m]) learn(OF[m]); else { S.c.moves = [...(S.c.moves || []), m]; S.c.moveOn = { ...S.c.moveOn, [a]: id }; recalc(); if (G.schoolsOf) G.schoolsOf.renew(true); }
  if (!quiet) tellMove(m); G.emit('earned', m); G.emit('save'); return true;
}
/* and told, once: with it, or as the light of its stone goes home (`quiet`) */
function tellMove(m) {
  const a = m.split(':')[1], [name, how] = SAY[m]; G.emit('banner', name, how.replace('#', KEY[a][Input.pad ? 1 : 0]));
  if (S.c.moves.length && !S.c.schools) G.emit('note', (Input.pad ? 'Right on the cross' : 'P') + ': choose a power for each action');
}
/* a spell, told the same way: its name, its key, and how it shares its number */
function tellCast(id) {
  const C = G.gatecast, q = C.about(id), too = C.had().filter((k) => k !== id && C.number(k) === C.number(id)).map((k) => C.about(k).name); G.emit('banner', q.name, (Input.pad ? 'LT' : 'F') + ': ' + q.line);
  if (too.length) G.emit('note', (Input.pad ? 'Left on the cross' : C.number(id)) + ' changes between ' + [...too, q.name].join(' and '));
}
/* and which of what is had answers an action, or null for plain (the page: game/mixed.js, `choose`) */
export function setMove(a, id) { if (!HAS[a] || (id && !hasMove(id, a))) return false; S.c.moveOn = { ...S.c.moveOn, [a]: id || null }; return true; }
/* one of the old three learnt after a move of the new kind goes onto its action, as the new ones do */
G.on('learnt', (k) => { if (!OLD[k] || !S.c.moves.length || S.c.schools) return; const [id, a] = OLD[k].split(':'); setMove(a, id); if (G.schoolsOf) G.schoolsOf.renew(true); });

// ---- the stones
const COLD = 'The stone is cold under your hand.', WARM = 'The old carving warms under your hand.', SPENT = 'The stone is warm, and has no more to give you.';
const stones = [], _a = new THREE.Vector3();
const MAGIC = { gaoth: 'wind', uisce: 'water', cloch: 'stone', tine: 'fire', scath: 'shadow', solas: 'light' }, INTO = { sprint: 'feet', jump: 'feet', dodge: 'body', air: 'hands', guard: 'hands', rise: 'feet', blow: 'hands', cast: 'hands' };
export function earnStone(o) {
  const m = OLD[o.move] || o.move; if (!real(m) && !o.cast) throw new Error('earnStone: no such move, ' + o.move);
  const [id, a] = m.split(':'), y = o.y ?? Zones[o.zone].groundAt(o.x, o.z, 1e9), had = () => (o.cast ? !!(S.c.casts || {})[o.cast] : hasMove(id, a)), awake = () => had() || !o.when || !!o.when(), magic = o.magic || (m === OLD.leap ? 'wind' : MAGIC[id]);
  const drawn = o.bare ? null : buildOldStone({ ...o, y, magic }), scene = o.scene ?? !o.bare, heart = o.heart || (drawn ? drawn.heart : [o.x, y + 1.3, o.z]);
  const st = { o, drawn, g: drawn && drawn.g, awake, had, magic, heart, floor: y, into: o.into || INTO[a], was: null, who: null, k: 0, near: 0,
    get state() { return Moment.st === st ? 'moment' : had() ? 'yours' : !awake() ? 'asleep' : st.near > 0.02 ? 'near' : 'awake'; },
    /* uncovered, or first lit: the promise. `then` is called once, as it ends */
    reveal(then) { if (!scene) { if (then) then(); return false; } return Moment.begin('reveal', st, then); } };
  st.touch = () => {
    const p = G.player; if (o.tried) o.tried(had() ? 'spent' : awake() ? 'gift' : 'cold'); if (had()) { G.emit('note', SPENT); return false; } if (!awake()) { G.emit('note', COLD); say('deny'); return false; }
    p.mp = p.mpMax; const told = () => { G.emit('note', WARM); if (o.cast) tellCast(o.cast); else tellMove(m); }, then = () => { if (o.then) o.then(); };
    if (o.cast) G.castGiven(o.cast); else earnMove(m, true); if (scene) Moment.begin('gift', st, then, told); else { say('heal', p.pos); G.fx?.burst(_a.set(...heart), [1.0, 0.72, 0.3], 26, 2.4, 0.07); told(); then(); } return true;
  };
  addSpot({ id: o.id, zone: o.zone, x: o.x, z: o.z, y, r: o.r || 2.4, label: o.label || 'Touch the stone', ruin: o.ruin, when: () => !Moment.on && (!o.off || !o.off()) && (!o.there || o.there()), act: st.touch });
  stones.push(st); return st;
}
/* the gift with no stone (the light of a great gate, which goes into whoever walks through it): `heart` is where the light is, `floor` the ground's height there,
   `magic` 'wind' or 'water', `into` 'feet', 'hands' or 'body'. It is only seen and heard: what it means is set and saved by the place BEFORE it calls this. `then` once, as it ends or is cut short */
export const lightInto = ({ zone, heart, floor, magic, into = 'body', free = false /* you may walk in it (the Wind gate's hall: world/gateawake.js, Session 3831) */, long = false /* it takes as long as a stone's, and the view comes as near (water's gate; Session 3874) */ }, then) => Moment.begin('gift', { free, long, o: { zone, form: 'flat' }, drawn: null, g: null, heart, floor, magic, into, glow: 0, wide: 0, spin: 0 }, then);
/* one for a place built before this file has come (the vale: world/oldstones.js): put up at the first moment `ready` says so */
const later = [];
export const stoneWhen = (ready, make) => { later.push([ready, make]); };
/* each frame (game/schools.js, `update`): which are awake, how near you are, and which are in sight */
export function tickStones(dt = 0) {
  const p = G.player; Moment.update(dt); for (let i = later.length; i--;) if (later[i][0]()) later.splice(i, 1)[0][1]();
  for (const s of stones) {
    const o = s.o, there = !o.there || o.there(), here = G.zone === o.zone && there; if (s.drawn && s.there !== there) { s.there = there; for (const q of s.drawn.solid) q.dead = !there; } if (s.drawn && !o.parent) s.drawn.g.visible = here; if (!here) { s.was = null; continue; }
    const on = s.awake(), first = s.was === null || s.who !== S.c, d = Math.hypot(p.pos.x - s.heart[0], p.pos.y + 1 - s.heart[1], p.pos.z - s.heart[2]);
    if (on !== s.was || first) { if (on && !first && !s.had() && o.reveal !== false && d < 45 && !p.dead) s.reveal(); s.was = on; s.who = S.c; if (o.lit) o.lit(on); if (first) s.k = on ? 1 : 0; }
    if (d < 70 && !s.had()) Moment.hear(s.magic);
    if (d < 16 && !s.had()) { Moment.ready(s.magic); if (G.sound && G.sound.hold && !p.dead) G.sound.hold('stone_hum', (0.25 + 0.75 * s.k) * Math.max(0, 1 - d / 16) * (Moment.on ? 0.3 : 1), s.near * s.k); }
    if (s.drawn) { const w = Math.max(0, Math.min(1, (16 - d) / 12)); s.near += (w - s.near) * Math.min(1, dt * 2.2); s.k += ((on ? 1 : 0) - s.k) * Math.min(1, dt * 1.6); if (d < 420) s.drawn.tick(dt, s); }
  }
}
