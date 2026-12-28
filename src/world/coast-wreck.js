/* The Gilded Coast, piece 17: the wreck and its fight: the crab, climbed. On a test link first (his A on #3206; Session
   3715). What a piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): 440 to 830; 300 to 595.
     coast-wreck-sands.js   the beach: other ships' bones, wet sand, three masts, and what is solid
     coast-wreck-body.js    the ship and the crab, as one mesh on joints
     coast-wreck-crab.js    how it stands, and how it fights
     coast-wreck-deck.js    what of it is stood on, and how it carries who is (Session 3796)
     coast-wreck-sounds.js  how it is heard
   On an ordinary day the wreck lies on the sands and is a wreck: nothing wakes it. The world's flag `coast_wreck`, set by the
   jump-ins alone, puts the fight there; `coast_wreck_tipped` finds it already on its side. */
import { G } from '../game/ctx.js';
import { S, setFlag, give, equip } from '../game/state.js';
import { AT, Sands, buildSands } from './coast-wreck-sands.js';
import { HULK, stillBody } from './coast-wreck-crab.js';

const ID = 'coast:wreck:crab';
/* one who has come this far: the level, the skills and the gear the Coast is made for */
function able(kit) {
  kit.seasoned(); const c = S.c, set = (k, n) => { if (c.skills[k]) c.skills[k] = [n, 0]; }; c.level = 14; c.bonus.hp = (c.bonus.hp || 0) + 80; c.bonus.stam = (c.bonus.stam || 0) + 50; c.bonus.mp = (c.bonus.mp || 0) + 40; set('blade', 46); set('block', 36); set('armor', 34); set('armour', 34); set('bow', 36); set('acrobatics', 34); set('athletics', 34); set('word', 30);
  for (const id of ['steel_sword', 'steel_shield', 'studded_coat']) { give(id, 1, true); equip(id); } give('hunting_bow', 1, true); give('arrow', 60, true); c.swift = c.leap = c.glide = true; setFlag('coast_wreck');
}
export const WRECK = {
  id: 'wreck', order: 17, replaces: ['wreck'],
  clear: [{ x: 764, z: 455, r: 78 }],
  *build(g, zone) { Sands.set(zone); yield* buildSands(g, zone); yield; const b = yield* stillBody(!!S.w.dead[ID]); yield; g.add(b.root); Sands.bodyIs(b); Sands.asleep(); return {}; },
  /* bare sand from the last of the grass to the sea, its edge let wander */
  paint(T) { const Q = []; for (let i = 0; i <= 46; i++) { const z = 372 + i * 4; Q.push([722 - 9 * Math.sin(i * 0.31) - 5 * Math.sin(i * 0.83 + 1) - 14 * Math.sin(i / 46 * Math.PI), z]); } Q.push([800, 556], [800, 372]); T.fill(Q, '#a00000', 2); },
  foes: () => (S.w.flags && S.w.flags.coast_wreck ? [{ id: ID, kind: 'hulk', own: HULK, x: AT.x, z: AT.z, yaw: AT.yaw, zone: 'coast', band: ID, down: !!S.w.flags.coast_wreck_tipped }] : []),
  life: () => ({ flocks: [{ x: 772, z: 470, y: 16, r: 30, n: 9, kind: 1 }] }),
  tick(dt, p) { if (Math.hypot(p.pos.x - AT.x, p.pos.z - AT.z) < 160) Sands.tick(dt); },
  views: [{ jump: 'coast-wreck', name: 'The Gilded Coast: the wreck on the sands' }],
  jumps: (kit) => ({
    'coast-wreck': { name: 'The wreck on the sands', what: 'on the beach between the capital and the harbour town, in the afternoon, with a steel sword and shield, a bow and sixty arrows. Old ships lie about in the sand. One of them is not only a ship: walk down to it. Its planks and its shell turn whatever you have; its legs do not. Go in to one and stay with it: a leg that is struck stands. In the wet sand it gives twice as soon. When another leg goes up over you, or the ship is lifted, get out from under it. See too what its great claw does with a mast; and when it is over, go in after it', hour: 15.4, zone: 'coast', say: 'Walk down to the biggest wreck.', at: kit.facing(716, 446, 758, 462), setup() { able(kit); } },
    'coast-wreck-tipped': { name: 'The wreck, on its side', what: 'the same beach with the thing already thrown over: its hatches open, their gratings let down as ways in. It lies so for a minute, for looking inside; then it gets up, and the fight goes on from there', hour: 15.4, zone: 'coast', say: 'Go up a grating and in by the hatch.', at: kit.facing(745, 446.5, 758, 459), setup() { able(kit); setFlag('coast_wreck_tipped'); } },
  }),
};
void G;
