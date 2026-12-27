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
// HOW A PLACE GIVES ONE: `earnStone(...)`, once, from the place's `build`, or wherever its zone stands. It draws the old upright
// stone, makes it solid, and asks for the hand. Cold until `when()` is true, then its marks are lit and a touch gives the move.
//   id      the spot's own name ('stone:spire')      zone  the zone it stands in      x, z  where       y  the floor (else the ground there)
//   move    'uisce:sprint', 'uisce:jump', 'uisce:dodge' ... or 'swift', 'leap', 'glide'
//   when    () => true once it may wake. Left out, it is awake
//   yaw     which way its marked face looks; r, how near the hand must be (2.4); label, the prompt's words
//   parent  the group a region's `build` was handed, so that it is hidden with the region. Left out, it is shown by the zone
//   bare    true where the place draws the stone itself: then there is the touch alone, and `lit(on)` is told when it lights
//   off     () => true while it cannot be touched at all (laid face down, behind a door)
//   then    () => {}, once, as the move is given
// It hands back { touch, awake, had }. Import it straight from a region's piece or a late file, and never from a file of the start.
import { G, say } from './ctx.js';
import { S, learn, recalc } from './state.js';
import { Input } from '../core/input.js';
import { ACTIONS, HAS } from './mixed.js';
import { addSpot } from './play.js';
import { Zones } from '../world/collide.js';
import { Mesher, SURF } from '../world/kit.js';
import { mergeGeos } from '../render/shared.js';
import { rng } from '../core/util.js';

export const OLD = { swift: 'gaoth:sprint', leap: 'cloch:jump', glide: 'gaoth:air' };
const OF = Object.fromEntries(Object.entries(OLD).map(([k, m]) => [m, k]));
/* what is said, once, as each is given: its name, and the key it is on. Plain drafts */
const KEY = { sprint: ['Shift', 'L3'], jump: ['Space', 'A'], dodge: ['Q', 'B'], air: ['Space', 'A'] };
const SAY = {
  'uisce:sprint': ['Skating', 'Hold # to skate, over water too'], 'cloch:sprint': ['The Charge', 'Hold # to charge'], 'gaoth:sprint': ['The Wind’s Run', 'Hold # to run on the wind'],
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
export function earnMove(m) {
  m = OLD[m] || m; if (!real(m)) return false; const [id, a] = m.split(':'); if (hasMove(id, a)) return false;
  if (OF[m]) learn(OF[m]); else { S.c.moves = [...(S.c.moves || []), m]; S.c.moveOn = { ...S.c.moveOn, [a]: id }; recalc(); if (G.schoolsOf) G.schoolsOf.renew(true); }
  const [name, how] = SAY[m]; G.emit('banner', name, how.replace('#', KEY[a][Input.pad ? 1 : 0]));
  if (S.c.moves.length && !S.c.schools) G.emit('note', (Input.pad ? 'Right on the cross' : 'P') + ': choose a power for each action');
  G.emit('earned', m); G.emit('save'); return true;
}
/* and which of what is had answers an action, or null for plain (the page: game/mixed.js, `choose`) */
export function setMove(a, id) { if (!HAS[a] || (id && !hasMove(id, a))) return false; S.c.moveOn = { ...S.c.moveOn, [a]: id || null }; return true; }
/* one of the old three learnt after a move of the new kind goes onto its action, as the new ones do */
G.on('learnt', (k) => { if (!OLD[k] || !S.c.moves.length || S.c.schools) return; const [id, a] = OLD[k].split(':'); setMove(a, id); if (G.schoolsOf) G.schoolsOf.renew(true); });

// ---- the stones
const COLD = 'The stone is cold under your hand.', WARM = 'The old carving warms under your hand.', SPENT = 'The stone is warm, and has no more to give you.';
const stones = [], _a = new THREE.Vector3();
/* the old upright slab: a foot, a leaf, and the marks on both faces, which are drawn only while it is awake */
function slab(o, y) {
  const g = new THREE.Group(), M = new Mesher(3809), E = [], R = rng('earned:' + o.id); g.name = o.id; g.position.set(o.x, y, o.z); g.rotation.y = o.yaw || 0;
  M.ink(0x6b6860, SURF.stone, 0.12).box(0, 0.1, 0, 0.95, 0.16, 0.7, 0, 0.8).ink(0x77736a, SURF.stone, 0.12).box(0, 1.15, 0, 0.55, 1.0, 0.24, 0, 0.75);
  /* a stem and the strokes across it, its own for each stone. Cut as lines: the kit's own script (`SURF.script`) is laid by the world, in signs
     a third of a metre across, and on a leaf this narrow, turned, it was a flat orange board */
  const cut = (x, h, w, t, k, s) => { const q = new THREE.BoxGeometry(w, t, 0.014); q.rotateZ(k); q.translate(x, h, s * 0.242); E.push(q); };
  for (const s of [-1, 1]) { cut(0, 1.2, 0.026, 1.5, 0, s); for (let h = 0.56; h < 1.86; h += 0.13) { const n = 1 + Math.floor(R() * 4), side = Math.floor(R() * 4); for (let i = 0; i < n && h < 1.88; i++, h += 0.062) { const w = side === 2 ? 0.44 : 0.24; cut(side === 0 ? -0.13 : side === 1 ? 0.13 : 0, h, w, 0.024, side === 3 ? 0.55 : 0, s); } } }
  const lit = new THREE.Mesh(mergeGeos(E), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.25, 0.62, 0.14) })); lit.name = o.id + ':lit'; lit.castShadow = false; lit.visible = false; g.add(M.mesh(o.id + ':stone'), lit); (o.parent || G.scene).add(g);
  Zones[o.zone].box(o.x, o.z, 0.95, 0.7, o.yaw || 0, y - 1, y + 0.26); Zones[o.zone].box(o.x, o.z, 0.55, 0.26, o.yaw || 0, y - 1, y + 2.15);
  return { g, lit };
}
export function earnStone(o) {
  const m = OLD[o.move] || o.move; if (!real(m)) throw new Error('earnStone: no such move, ' + o.move);
  const [id, a] = m.split(':'), y = o.y ?? Zones[o.zone].groundAt(o.x, o.z, 1e9), had = () => hasMove(id, a), awake = () => had() || !o.when || !!o.when(), drawn = o.bare ? null : slab(o, y);
  const touch = () => {
    const p = G.player; if (had()) { G.emit('note', SPENT); return false; } if (!awake()) { G.emit('note', COLD); say('deny'); return false; }
    p.mp = p.mpMax; say('heal', p.pos); G.fx?.burst(_a.set(o.x, y + 1.3, o.z), [1.0, 0.72, 0.3], 26, 2.4, 0.07); G.emit('note', WARM); earnMove(m); if (o.then) o.then(); return true;
  };
  addSpot({ id: o.id, zone: o.zone, x: o.x, z: o.z, y, r: o.r || 2.4, label: o.label || 'Touch the stone', when: o.off ? () => !o.off() : undefined, act: touch });
  const st = { o, drawn, awake, had, touch, was: null }; stones.push(st); return st;
}
/* each frame (game/schools.js, `update`): which are lit, and which are in sight */
export function tickStones() {
  for (const s of stones) { const here = G.zone === s.o.zone; if (s.drawn && !s.o.parent) s.drawn.g.visible = here; if (!here) continue; const on = s.awake(); if (on === s.was) continue; s.was = on; if (s.drawn) s.drawn.lit.visible = on; if (s.o.lit) s.o.lit(on); }
}
