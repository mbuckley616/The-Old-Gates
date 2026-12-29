/* The Gilded Coast, piece 17: the wreck and its fight: the crab, climbed. On a test link first (his A on #3206; Session
   3715). What a piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): 440 to 830; 300 to 595.
     coast-wreck-sands.js   the beach: other ships' bones, wet sand, three masts, and what is solid
     coast-wreck-body.js    the ship and the crab, as one mesh on joints
     coast-wreck-crab.js    how it stands, and how it fights
     coast-wreck-deck.js    what of it is stood on, and how it carries who is (Session 3796)
     coast-wreck-sounds.js  how it is heard
   It is there in every game since Session 3931, for one of the masts in the sand is what your ship wants (docs/story/the-ship.md): to cut
   one while the thing lives is to wake it. `coast_wreck_tipped`, on a jump-in alone, finds it already on its side. */
import { G } from '../game/ctx.js';
import { S, flag, setFlag, give, equip } from '../game/state.js';
import { addSpot, after } from '../game/play.js';
import { say } from '../game/ctx.js';
import { cut, fitted, loose, tagSet } from '../game/one-tag.js';
import { AT, Sands, buildSands } from './coast-wreck-sands.js';
import { HULK, stillBody } from './coast-wreck-crab.js';

const ID = 'coast:wreck:crab';
/* one who has come this far: the level, the skills and the gear the Coast is made for */
function able(kit) {
  kit.seasoned(); const c = S.c, set = (k, n) => { if (c.skills[k]) c.skills[k] = [n, 0]; }; c.level = 14; c.bonus.hp = (c.bonus.hp || 0) + 80; c.bonus.stam = (c.bonus.stam || 0) + 50; c.bonus.mp = (c.bonus.mp || 0) + 40; set('blade', 46); set('block', 36); set('armor', 34); set('armour', 34); set('bow', 36); set('acrobatics', 34); set('athletics', 34); set('word', 30);
  for (const id of ['steel_sword', 'steel_shield', 'studded_coat']) { give(id, 1, true); equip(id); } give('hunting_bow', 1, true); give('arrow', 60, true); c.swift = c.leap = c.glide = true; setFlag('coast_wreck');
}
/* ---- the mast (Session 3931). One is cut out of the sand by a prompt at its foot, once the beach is quiet; which one is remembered, and it is not there again */
const T = { spots: false, busy: false, falling: null };
const crab = () => G.foes.find((f) => f.id === ID), quiet = () => { const f = crab(); return f ? f.dead : !!S.w.dead[ID]; }, gone = () => (flag('tag:mast:at') ? +flag('tag:mast:at') - 1 : -1);
function spots() {
  T.spots = true; Sands.masts.forEach((m, i) => addSpot({ id: 'wreck:mast:' + i, zone: 'coast', x: m.x, z: m.z, r: 2.3, label: 'Cut the mast from the sand', when: () => !T.busy && !loose('mast') && !fitted('mast') && !!S.w.flags && (quiet() || !!crab() && !crab().wk?.awake && !crab().wk?.mv),
    act() {
      say('wk_knock', { x: m.x, y: m.y + 1, z: m.z }, 1); if (!quiet()) { const f = crab(); G.emit('note', 'Something under the sand has felt that.'); if (f && f.wk) f.wk.lit = true; return; }
      T.busy = true; after(0.45, () => say('wk_knock', { x: m.x, y: m.y + 1, z: m.z }, 1)); after(0.95, () => { say('wk_mast', { x: m.x, y: m.y + 1, z: m.z }, 1); if (!m.down) Sands.fell(m, Math.atan2(m.x - G.player.pos.x, m.z - G.player.pos.z)); T.falling = { m, t: 0 }; setFlag('tag:mast:at', String(i + 1)); });
    } }));
}
/* what the mast does then: down, and off along the wet sand with the tide */
function mast(dt) {
  if (!T.spots && Sands.masts.length) spots(); const k = gone(), q = T.falling; if (q) { q.t += dt; if (q.t < 2.1) return; if (!q.told) { q.told = true; cut('mast'); say('ship_slap', q.m, 1); } const u = (q.t - 2.1) / 2.2; q.m.mesh.position.x += dt * 5 * u; q.m.mesh.position.y -= dt * 0.55; if (u > 1) { T.falling = null; T.busy = false; } else return; }
  Sands.masts.forEach((m, i) => { if (i === k) { m.gone = true; m.down = true; m.solid.dead = true; m.mesh.visible = false; } else if (m.gone) { m.gone = m.down = false; m.solid.dead = false; m.lean = 0; m.mesh.visible = true; m.drawn(); } });
}
export const WRECK = {
  id: 'wreck', order: 17, replaces: ['wreck'],
  clear: [{ x: 764, z: 455, r: 78 }],
  *build(g, zone) { Sands.set(zone); yield* buildSands(g, zone); yield; const b = yield* stillBody(!!S.w.dead[ID]); yield; g.add(b.root); Sands.bodyIs(b); Sands.asleep(); return {}; },
  /* bare sand from the last of the grass to the sea, its edge let wander */
  paint(T) { const Q = []; for (let i = 0; i <= 46; i++) { const z = 372 + i * 4; Q.push([722 - 9 * Math.sin(i * 0.31) - 5 * Math.sin(i * 0.83 + 1) - 14 * Math.sin(i / 46 * Math.PI), z]); } Q.push([800, 556], [800, 372]); T.fill(Q, '#a00000', 2); },
  foes: () => (S.w.flags ? [{ id: ID, kind: 'hulk', own: HULK, x: AT.x, z: AT.z, yaw: AT.yaw, zone: 'coast', band: ID, down: !!S.w.flags.coast_wreck_tipped  }] : []),
  life: () => ({ flocks: [{ x: 772, z: 470, y: 16, r: 30, n: 9, kind: 1 }] }),
  tick(dt, p) { if (Math.hypot(p.pos.x - AT.x, p.pos.z - AT.z) < 160) { Sands.tick(dt); mast(dt); } },
  views: [{ jump: 'coast-wreck', name: 'The Gilded Coast: the wreck on the sands' }],
  jumps: (kit) => ({
    'coast-wreck': { name: 'The wreck on the sands', what: 'on the beach between the capital and the harbour town, in the afternoon, with a steel sword and shield, a bow and sixty arrows. Old ships lie about in the sand. One of them is not only a ship: walk down to it. Its planks and its back turn whatever you have; its legs, its two claws and its face do not, and a leg or a claw that is broken stays broken. It goes slower with each leg. With all four of one side gone it falls over, its face and belly open, and thrashes every few seconds. The low waves of sand are for jumping; a shadow on the sand is something about to land there', hour: 15.4, zone: 'coast', say: 'Walk down to the biggest wreck.', at: kit.facing(716, 446, 758, 462), setup() { able(kit); } },
    'coast-mast': { name: 'The One Tag: the mast', what: 'on the wreck beach by one of the masts in the sand, with nothing left alive there. Cut the mast loose, and it goes away with the tide', hour: 15.4, zone: 'coast', say: 'Cut the mast from the sand.', at: kit.facing(764.6, 484.4, 767, 481), setup() { able(kit); tagSet({ at: 20 }); S.w.dead[ID] = true; } },
    'coast-wreck-tipped': { name: 'The wreck, on its side', what: 'the same beach with four of its legs already broken and the thing on its side, its face, its belly and its hatches open. Its soft body thrashes in the hold. It coils sideways, rattles its plates and opens its tail fan before it lashes out, lifts its hooked legs before they rake, and draws a leg up over its mouth before it kicks. After most of a minute it heaves itself up on the claw of that side, unless that is broken too', hour: 15.4, zone: 'coast', say: 'It is down. Strike the soft body through the hatch, or its face, and listen for its plates.', at: kit.facing(745, 446.5, 758, 459), setup() { able(kit); setFlag('coast_wreck_tipped'); } },
  }),
};
void G;
