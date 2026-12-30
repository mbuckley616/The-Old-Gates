/* global THREE
   Since Session 4081 (his notes of 29 Dec 2026) no bear hunts in a pair: there are four, each alone on a moor of its own (`AT.bears.homes`), and how one hunts is mark-wild-hunt.js; the captain's
   great axe is mark-wild-axe.js */
/* The Mark, piece 14: the wild (Session 4016). docs/regions/the-mark.md, "In the wild": "White bears that hunt in pairs: one holds your eye while the other
   comes round. Trolls asleep under snow, which look like boulders until you are close. Captains who fight you one to one, inside a ring of shields that
   pushes you back in." Three fights, each where it lives, off the road and in sight of it: the bears on the moor over Port Blackhand
   (mark-wild-bear.js), the trolls in the boulders under the pass (mark-wild-troll.js), the ring on the level ground by the north road
   (mark-wild-ring.js). The snow keeps their tracks and yours (mark-wild-tracks.js). A fire burns by each, for the cold is on out here.
   What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: what is left, the moor, the wood, the pass.
   None of it is nearer than 45 m to a road; every place and number is a first guess */
import { Mesher } from './kit.js';
import { lambert } from '../render/shared.js';
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { mapMark } from './mapmarks.js';
import { rng, sat, smooth, TAU } from '../core/util.js';
import { bear } from './mark-wild-bear.js';
import { afar, trod, blowing } from './mark-wild-hunt.js';
import { troll, lump } from './mark-wild-troll.js';
import { captainRow, makeRing, POLE, ring, RING, talkSpot } from './mark-wild-ring.js';
import './mark-ring-men.js';   /* how the others of the seven fight (Session 4103) */
import './mark-ring-three.js';
import { captain as ofTheSeven, onlyLeft } from './mark-captains.js';
import { makeTracks, walker, fill, print } from './mark-wild-tracks.js';
import './mark-wild-sounds.js';
import { give, equip } from '../game/state.js';

/* where each is. `shelf`: a level piece of the slope under the pass, for a troll to have room on */
export const AT = {
  /* one to a moor, and each a long way from a road, a door or anybody's fire: east of the port road, the heath over the farm, the western moor, and behind the loch */
  bears: { homes: { moor: [648, 562, 1.4], heath: [200, 560, 0.4], west: [-300, 520, 2.2], north: [-290, -312, 0.9] }, fire: [483, 503] },
  shelf: { x: 290, z: -470, r: 24, y: 171 }, trolls: [[290, -477, 2.6], [540, -280, 0.4]], camp: [271, -456], camp2: [521, -262],
  ring: [740, -320], gate: 0.9, ringfire: [727, -299],
};
const SH = AT.shelf;
const boulders = (cx, cz, seed, n, r0, r1, keep) => { const R = rng('mark:wild:rocks:' + seed), out = []; for (let i = 0, g = 0; i < n && g < 400; g++) { const a = R() * TAU, d = r0 + (r1 - r0) * R(), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, r = 1.0 + R() * 1.1; if (keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + r) || out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 1.6)) continue; out.push({ x, z, r, s: i % 4, yaw: R() * TAU }); i++; } return out; };

function fireAt(M, x, z, fires, k = 1) {
  const y = Land.heightAt(x, z), R = rng('mark:wild:fire:' + x); M.at(x, y, z);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.ink(0x4a4c50, 3, 0.1).drum(Math.cos(a) * 0.72 * k, -0.1, Math.sin(a) * 0.72 * k, 0.2, 0.13, 0.3, 6); }
  M.ink(0x2a2522, 0).drum(0, -0.05, 0, 0.62 * k, 0.5 * k, 0.1, 9); M.ink(0x3a2a20, 1);
  for (let i = 0; i < 4; i++) M.log(Math.cos(i * 1.6) * 0.1, 0.12 + i * 0.05, Math.sin(i * 1.6) * 0.1, 0.075, 0.42 * k, 6, i * 0.8 + R() * 0.3);
  fires.push({ x, y: y + 0.4, z, r: 0.5 * k }); return y;
}
function* build(g, zone) {
  const fires = [], M = new Mesher(4016); makeTracks(g, zone); yield;
  /* ---- the bears' ground: hunters who came for them. A sledge on its side, a pack, a spear in the snow */
  const [bx, bz] = AT.bears.fire; let y = fireAt(M, bx, bz, fires); M.at(bx - 2.6, Land.heightAt(bx - 2.6, bz + 1.4), bz + 1.4, 0.5).ink(0x5a4632, 1);
  for (const s of [-1, 1]) { M.box(0, 0.42 + s * 0.38, 0.05 * s, 1.25, 0.045, 0.05); M.box(1.32, 0.42 + s * 0.38, -0.12, 0.14, 0.045, 0.05, 0.9); } for (let i = 0; i < 5; i++) M.box(-1 + i * 0.5, 0.42, 0.06, 0.05, 0.4, 0.03); M.ink(0x7a6a50, 0).box(-0.3, 0.22, 0.42, 0.42, 0.22, 0.3, 0.3); M.ink(0x3c3128, 0).box(0.5, 0.14, 0.5, 0.3, 0.14, 0.24, -0.4);
  M.at(bx + 1.9, Land.heightAt(bx + 1.9, bz + 1.8), bz + 1.8).ink(0x6a5238, 1).drum(0, -0.3, 0, 0.022, 0.02, 2.3, 6); M.ink(0x9aa0a8, 4).drum(0, 2.0, 0, 0.045, 0.004, 0.3, 4);
  zone.box(bx - 2.6, bz + 1.4, 1.25, 0.5, 0.5, y - 1, y + 0.8); yield;
  /* ---- the trolls': boulders with their snow on, among which one is not. A cold camp somebody left, and a fire of last night's */
  const rocks = [...boulders(SH.x, SH.z, 'a', 13, 7.5, 25, [[AT.trolls[0][0], AT.trolls[0][1], 5.5], [...AT.camp, 4.5]]), ...boulders(...AT.trolls[1], 'b', 9, 8, 21, [[AT.trolls[1][0], AT.trolls[1][1], 6], [...AT.camp2, 4.5]])].filter((o) => Land.slopeAt(o.x, o.z) < 0.8), mat = lambert({ vertexColors: true }), at = new THREE.Object3D();
  for (let s = 0; s < 4; s++) { const L = rocks.filter((o) => o.s === s); if (!L.length) continue; const m = new THREE.InstancedMesh(lump(40 + s, 1, 1, 0.78), mat, L.length); m.name = 'mark:wild:rocks' + s; m.castShadow = m.receiveShadow = true; L.forEach((o, i) => { const h = Land.heightAt(o.x, o.z); at.position.set(o.x, h + o.r * 0.12, o.z); at.rotation.set(0, o.yaw, 0); at.scale.setScalar(o.r); at.updateMatrix(); m.setMatrixAt(i, at.matrix); zone.circle(o.x, o.z, o.r * 0.86, h - 2, h + o.r * 0.8); }); m.computeBoundingSphere(); g.add(m); yield; }
  for (const c of [AT.camp, AT.camp2]) { y = fireAt(M, c[0], c[1], fires); M.at(c[0] + 1.9, y, c[1] + 0.6, 1.2).ink(0x5a4632, 1).log(0, 0.2, 0, 0.2, 1.1, 8); }
  /* what is left of who sat there first: a pack trodden flat, a boot, a helm */
  M.at(AT.camp[0] - 1.7, Land.heightAt(AT.camp[0] - 1.7, AT.camp[1] + 1.2), AT.camp[1] + 1.2, 0.6).ink(0x6b4a34, 0).box(0, 0.06, 0, 0.36, 0.06, 0.3); M.ink(0x3b2e22, 0).box(0.8, 0.09, 0.3, 0.06, 0.1, 0.15, 0.5); M.ink(0x7a7f86, 4).drum(-0.7, 0, 0.5, 0.13, 0.05, 0.16, 8); yield;
  /* ---- the ring: trodden ground, posts with shields of those who have stood in it, their fire and their gear outside it */
  const [rx, rz] = AT.ring; makeRing({ at: AT.ring, id: 'mark:wild:captain:0' /* (the nine men's own seed) */, face: AT.gate, group: g }); fireAt(M, ...AT.ringfire, fires, 1.25);
  const post = (a, d, c) => { const x = rx + Math.cos(a) * d, z = rz + Math.sin(a) * d, h = Land.heightAt(x, z), yaw = Math.atan2(-(rx - x), -(rz - z)); M.at(x, h, z, yaw).ink(0x4a372a, 1).drum(0, -0.5, 0, 0.13, 0.1, 3.4, 7); M.ink(0x5c4630, 1).box(0, 1.9, -0.14, 0.4, 0.4, 0.03); M.ink(c, 0).box(0, 1.9, -0.18, 0.28, 0.28, 0.02); M.ink(0x7d828a, 4).drum(0, 1.9, -0.2, 0.09, 0.09, 0.01, 8); M.ink(0xdfe7f0, 0).drum(0, 2.88, 0, 0.13, 0.04, 0.1, 7); M.ink(c, 0).cloth([-0.02, 2.85, 0], [0.75, 2.75, 0.1], [0.68, 2.2, 0.12], [-0.02, 2.25, 0], 0.5); zone.circle(x, z, 0.2, h - 1, h + 3); };
  [0x7a2c22, 0x3f4f5a, 0x71603f, 0x7a2c22, 0x3f4f4a].forEach((c, i) => post(AT.gate + 1.1 + i * 1.02, 13.2, c)); post(AT.gate + 0.42, 14.5, 0x7a2c22); post(AT.gate - 0.42, 14.5, 0x7a2c22);
  /* and the pole that whoever stands there today flies their flag from (`cloth`, mark-wild-ring.js; Session 4103) */
  { const a = AT.gate + POLE.turn, x = rx + Math.cos(a) * POLE.r, z = rz + Math.sin(a) * POLE.r, h = Land.heightAt(x, z), Y = Math.atan2(Math.cos(AT.gate + POLE.looks), Math.sin(AT.gate + POLE.looks)); M.at(x, h, z, Y).ink(0x4a372a, 1).drum(0, -0.5, -0.13, 0.09, 0.06, POLE.h + 0.9, 7); M.ink(0x5c4630, 1).box(0, POLE.h - 0.08, -0.05, 0.68, 0.035, 0.035); zone.circle(x, z, 0.12, h - 1, h + POLE.h); }
  const q = [AT.ringfire[0] - 2.4, AT.ringfire[1] + 0.8]; y = Land.heightAt(...q); M.at(q[0], y, q[1], 0.7).ink(0x5a4632, 1).log(0, 0.22, 0, 0.22, 1.4, 8); M.at(AT.ringfire[0] + 1.2, Land.heightAt(AT.ringfire[0] + 1.2, AT.ringfire[1] + 2.4), AT.ringfire[1] + 2.4, 0.2).ink(0x5a4632, 1).log(0, 0.22, 0, 0.22, 1.2, 8); M.ink(0x6d5a45, 1).drum(1.9, -0.05, 0.4, 0.32, 0.3, 0.8, 10); yield;
  const m = M.mesh('mark:wild:things'); m.castShadow = m.receiveShadow = true; g.add(m);
  return { fires, spots: [talkSpot(...AT.ring, Land.heightAt(...AT.ring))], smokes: fires.map((f) => ({ x: f.x, y: f.y + 0.7, z: f.z, k: 0.6 })) };
}
/* the two links: a moor with its bear 80 metres behind you, and the way it went laid in the snow; and the same bear near */
const FOLLOWED = { at: [560, 528, 1.25], bear: [636, 553], way: [[541, 548], [545, 536], [547, 522], [553, 508], [568, 500], [588, 504], [606, 518], [622, 536], [636, 553]] }, NEAR = { at: [560, 528, -1.89], bear: [592, 538.5] };
const whiteBear = () => G.foes.find((f) => f.id === 'mark:wild:bear:moor' && !f.dead);
function followed() {
  const f = whiteBear(), W = FOLLOWED.way; let left = 0, side = 1; for (let i = 1; i < W.length; i++) { const [ax, az] = W[i - 1], [bx, bz] = W[i], l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(ax - bx, az - bz); for (let s = left; s < l; s += 1.05) { const u = s / l, x = ax + (bx - ax) * u, z = az + (bz - az) * u; side = -side; print(x + Math.cos(yaw) * 0.48 * side, z - Math.sin(yaw) * 0.48 * side, yaw, 0.74, 0.62); } left = 0; }
  if (f) { f.pos.set(FOLLOWED.bear[0], Land.heightAt(...FOLLOWED.bear), FOLLOWED.bear[1]); f.yaw = f.yawTo(G.player); Object.assign(f.hunt, { stage: 'trail', t: 0, crossed: true }); }
}
/* the bears that are too far off for the game to step them; and one who has been behind a door is lost to all of them */
let was = 0; function hunts(dt, p) { const gap = G.t - was; was = G.t; for (const f of G.foes) { if (f.type !== 'whitebear' || !f.hunt) continue; if (gap > 5 && f.ai !== 'idle' && !f.dead) f.reset(); else if (gap > 5) f.hunt.stage = 'rest'; afar(f, dt, p); } }
/* you leave tracks too */
const foot = walker(0.74, 0.1, 0.34, 0.24);
function tick(dt, p) { if (!p) return; ring()?.tick(dt, p); fill(); trod(p); blowing(dt, p); hunts(dt, p); if (!p.dead && p.mode === 'move') foot(p.pos.x, p.pos.z, p.yaw, p.pos.y, p.grounded); }

mapMark('mark', 'The White Bear’s Moor', 512, 500, 'wood', { near: 60 });
mapMark('mark', 'The Drifts', SH.x, SH.z, 'wood', { near: 60 });
mapMark('mark', 'The Ring of Shields', ...AT.ring, 'post', { near: 60 });

export const WILD = {
  id: 'wild', order: 14, replaces: ['boulders'], build, tick,
  land: [{ box: [SH.x - 46, SH.x + 46, SH.z - 46, SH.z + 46], y: (x, z, h) => { const k = smooth(46, SH.r, Math.hypot(x - SH.x, z - SH.z)); return k > 0 ? h + (SH.y + (h - SH.y) * 0.06 - h) * k : h; } },
    { box: [AT.ring[0] - 22, AT.ring[0] + 22, AT.ring[1] - 22, AT.ring[1] + 22], y: (x, z, h) => { const k = smooth(22, 12, Math.hypot(x - AT.ring[0], z - AT.ring[1])); return k > 0 ? h + (90.4 + (h - 90.4) * 0.12 - h) * k : h; } }],
  clear: [{ x: SH.x, z: SH.z, r: 34 }, { x: 540, z: -280, r: 26 }, { x: 740, z: -320, r: 24 }, { x: AT.ringfire[0], z: AT.ringfire[1], r: 6 }, { x: 505, z: 495, r: 38 }],
  paint: (T) => { T.disc(...AT.ring, 9.5, '#700000', 3); },
  get foes() { return [...Object.entries(AT.bears.homes).map(([id, at], i) => bear(id, at, i % 2)), troll(0, AT.trolls[0]), troll(1, AT.trolls[1]), captainRow()].filter(Boolean); },   /* (who stands in the ring is asked as the table is made: it goes by the day; Session 4103) */
  names: [[SH.x, SH.z, 40, 'The Drifts'], [...AT.ring, 24, 'The Ring of Shields'], [508, 494, 45, 'The White Bear’s Moor']],
  views: [{ jump: 'mark-wild-ring', name: 'The Mark, the ring of shields' }],
  jumps: ({ seasoned, S }) => {
    /* one who has come this far north: level 12, in Ironhaven's steel and a wolf's collar */
    const worn = () => { seasoned(); for (const id of ['steel_sword', 'iron_shield', 'studded_coat', 'fur_cloak']) { give(id, 1, true); equip(id); } const c = S.c, k = c.skills; k.blade = [50, 0]; k.guard = [38, 0]; k.acrobatics = [34, 0]; k.athletics = [32, 0]; c.level = 12; Object.assign(c.bonus, { hp: 90, stam: 35, mp: 160 }); c.marks = 0; c.points = 0; }, row = (name, what, at, say, hour = 10.5, more = null) => ({ name, what, hour, zone: 'mark', say, at, setup() { worn(); if (more) more(); } });
    return {
      'mark-wild-bears': { ...row('The Mark: something is following you', 'One white bear, and great tracks across the snow before you that are not yours. It is behind you, a long way off, and it is coming', FOLLOWED.at, 'Those are not your tracks. There is a fire ahead.'), open() { followed(); } },
      'mark-wild-bear-near': { ...row('The Mark: the white bear, the fight', 'The white bear alone, thirty metres off and already looking at you', NEAR.at, 'Keep it in front of you.'), open() { const f = whiteBear(); if (f) { f.pos.set(NEAR.bear[0], Land.heightAt(...NEAR.bear), NEAR.bear[1]); f.yaw = f.yawTo(G.player); Object.assign(f.hunt, { stage: 'come', t: 0 }); } } },
      'mark-wild-troll': row('The Mark: the drifts', 'A field of boulders with snow on them. One of them is not a boulder', [269, -452, -0.95], 'One of these is breathing.'),
      ...Object.fromEntries([['osk', 'the youngest of the seven captains, with a sword and a shield'], ['inga', 'a captain with a mace and a shield as tall as you are'], ['hakon', 'a captain with a spear, and the longest arms on the island'], ['ketil', 'a captain as broad as a door, with an axe to throw in each hand'], ['svala', 'the smallest of the captains, with two knives'], ['eirik', 'the oldest of the captains, with a greatsword, waiting']].map(([id, who]) => ['mark-ring-' + id, (() => { const r = row('The Mark: ' + ofTheSeven(id).name + ', in the ring of shields', `Nine with shields stand in a ring, and in the middle ${who}. Walk in, and it shuts. Win, and you have a token for one piece of adamant; lose, and it costs you the day`, [729.5, -300.5, -0.62], 'Walk in at the gap.'), set = r.setup; r.setup = () => { set(); onlyLeft(id); }; return r; })()])),
      'mark-wild-ring': row('The Mark: the ring of shields', 'Nine with shields stand in a ring, and a captain waits in the middle. Walk in, and it shuts', [729.5, -300.5, -0.62], 'Walk in at the gap, or walk away.', 10.5, () => onlyLeft('gunnar')),
      'mark-wild-ring-axe': { ...row('The Mark: the captain’s great axe', 'Inside the ring, a third of the captain’s health gone. He throws down his shield, the great axe comes to him over the heads, and he comes for you', [743.6, -315.4, 0.66], 'Jump the low swing. Step aside from what comes straight down.', 10.5, () => onlyLeft('gunnar')), open() { const g = ring(), f = g?.cap; if (f) { f.hp = f.hpMax * RING.half - 1; g.begin(f); } } },
    };
  },
};
