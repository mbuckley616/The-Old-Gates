/* global THREE */
// What fights you: wolves out of the Greywood, the men in the watchtower, the uncleared inside the north door, and
// the keeper before the ring. One mind for all of them: notice, close, wait their turn, wind up where you can see it,
// strike, and stand open a moment after.
import { G, say, shown } from '../game/ctx.js';
import { Actor, LANDING, landing, steepAt } from './actor.js';
import { waterAt } from '../world/land.js';   /* a drop into deep water (Session 3693) */
import { Builder, makeSkeleton, bodyMaterial, buildHuman } from './rig.js';
import { person } from './people.js';   /* which body a person has (Session 3610) */
import { armOf, shieldOf } from './arms.js';   /* what each one's weapon looks like in the hand (Session 3642) */
import { buildDead, deadAhead, deadOf, deadLife, deadBlade, deadRows } from './dead.js';
import { deadWays, WALL } from './deadways.js';   /* the shield soldier and the one that rises (Session 3643) */   /* the dead's own bodies, by place (Session 3636) */
import { HumanAnim } from './anim.js';
import { Ragdoll } from './ragdoll.js';
import { buildBear, bearAhead, BEAR_LOOKS, BearAnim, BEAR } from './bear.js';
import { buildDeer, deerPose } from './deer.js';   /* the deer's body, and its legs, ears, tail and jaw (Session 3513) */
import { Shroud } from './cape.js';
import { STALKER, buildStalker, StalkerAnim, STALKER_AT } from './stalker.js';   /* the quilled stalker, whole in a file of its own (Session 3406) */
import { TROLL, buildTroll, trollAhead, TrollAnim, TrollMind } from './troll.js';
import { KIND as SENTINEL, attachSentinel } from './sentinel.js';
import { DUELIST, duelistRow, duelRows } from './duelist.js';
import { fightRows } from './people.js';   /* the new figure's test fight (Session 3536), on a line of its own */
import { gangs } from './band.js';   /* groups (Session 3529), on a line of its own */
import { CHIEFTAIN } from './chief.js';   /* the Outlaw Chief of Greywatch (Session 3511), on a line of its own */
import { EMBER, attachEmber, emberRow } from './ember.js';   /* the fire elemental, whole in a file of its own (Session 3412) */
import { MIMIC, attachMimic, mimicRow } from './mimic.js';   /* the mimic, whole in a file of its own (Session 3411) */
import { mimicRows } from '../game/mimics.js';   /* and where one may be in the world (Session 3435) */
import { GARGOYLE, gargoyleRow, attachGargoyle } from './gargoyle.js';   /* the gargoyle, whole in a file of its own (Session 3410) */
import { WISP, attachWisp } from './wisp.js'; import { keep } from '../world/gatekeepers.js';   /* the Wind gate's own guard, the first act’s, and on its test links (Session 3667), on a line of its own */
import { spiderAhead } from './spider-body.js';
import { COMING } from '../core/idle.js';
import { SPIDER, SPIDER_AT, attachSpider } from './spider.js';   /* the giant spider, whole in files of its own (Session 3449) */
import { GOAT_KIND, attachGoat, goatRows } from './goat.js';   /* the old road's goats, whole in a file of their own (Session 3452) */
import { MOVES, AXED, GREATED } from '../game/moves.js';
import { blast } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { REGIONS } from '../world/regions.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { S, flag } from '../game/state.js';
import { TROPHY, carriedBy } from '../game/loot.js';   /* what each unique creature always leaves (Session 3433), on a line of its own */
import { SITES, HALL, tierAt, packRows, roamAt } from '../world/layout.js';
import { GATE_FOES } from '../world/oldgate.js';
import { wildRows } from '../world/wild.js';
import { spiderRows } from '../world/nests.js';   /* the spiders that keep their nests (Session 3449), on a line of its own */
import { CRYPT } from '../world/crypt.js';
import { AQUEDUCT, aqueductAt } from '../world/aqueduct.js';
import { HERMITAGE, hermitAt } from '../world/hermitage.js';   /* the hermit's garden, on a line of its own (Session 3504) */
import { MILL, millRound } from '../world/mill.js';   /* the old windmill, on a line of its own (Session 3504) */
import { QUARRY, at as quarryAt } from '../world/quarry.js';   /* the old quarry, on a line of its own (Session 3550) */
import { parking, pressed } from './clearing.js';
import { chainPick, chainActing } from './wardenchain.js';   /* the Warden's runs of two and three swings (Session 3807), on a line of its own */
import { cornered, struck, footing } from './cornered.js';   /* an archer at arm's length (Session 3666), on a line of its own */
import { ENGINE, engineAt } from '../world/engine.js';   /* the old war engine and the basalt columns, on a line of its own (Session 3634) */
import { columnsAt } from '../world/columns.js';
import { WOODCUT } from '../world/woodcut.js';   /* the woodcutters' clearing, on a line of its own (Session 3550) */
import { chapelFoes } from '../world/chapelkeep.js';   /* who is at the chapel in the wood, by the hour, on a line of its own (Session 3590) */
import { crannogFoes, barnFoes, denFoes, boutFoes, mineFoes, fileFoes, scaffoldFoes, holdFoes } from '../world/fieldkeep.js';   /* who is at the old mine head and at the rockfall, on a line of its own (Session 3742) */
import { stageFoes, caravanFoes, theatreFoes } from '../world/towerstage.js';   /* who keeps the round tower and the old theatre, on a line of its own (Session 3653) */
import { fourFoes } from '../world/valefour.js';   /* what lives in the ring fort, the whale, the swallow hole and the oak, on a line of its own (Session 3565) */
import { farmFoes } from '../world/farmstead.js';
import { shrineFoes } from '../world/shrine.js';
import { barrowFoes } from '../world/barrow.js';
import { hollowFoes } from '../world/hollow.js';
import { U } from '../render/shared.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _s = new V3(), _roam = {}, _mid = {};
// who a foe goes for. Alone, that is you.
/* With one beside you (actors/ally.js; `G.ally`) it is one of you two, and only once it is fighting: until then it
   watches for you alone, so that he is never what gives you away. Whoever hurt it last has it for a while (`yours`
   seconds after your blow, `his` after his); with no such blow it goes for the nearer, he counting as `draw` metres
   nearer than he is, and it leaves the one it has only for one nearer by `keep` metres. That he draws them off you
   is the point of him (Michael, 21 Dec 2026); every number is a first guess. One beside you goes for a foe, and
   chooses it himself */
export const MARK = { yours: 3, his: 6, draw: 4, keep: 2.5 };
export const targetOf = (e) => {
  if (e.team === 'ally') return e.markOf();
  if (G.schools && G.schools.mix.page) { const m = G.schools.mix.mark(e); if (m !== undefined) return m; }   /* a double left in your place, on `schools-mix` alone (game/mixfour.js; Session 3699) */
  if (G.schools && G.schools.unseen(e)) return null;   /* shadow's dark (game/schools.js; its test links alone) */
  const p = G.player, a = G.ally;
  if (!p || p.dead || p.zone !== e.zone) return null;
  if (e.sinks && Zones[e.zone].tide && Zones[e.zone].tide.parted(e, p)) return null;   /* it walks the bottom, and you swim over it (world/ironhaven-vault-tide.js; Session 3619) */
  if (G.crown && G.crown.length) { const c = G.crownMark(e, p, a); if (c !== undefined) return c; }   /* a soldier of the Crown afield near it (actors/crown.js; Session 3515), on a line of its own */
  if (!a || a.dead || a.zone !== e.zone || e.ai !== 'fight') return p;
  const h = e.hate; if (h && !h.dead && h.zone === e.zone && G.t - e.hateT < (h === a ? MARK.his : MARK.yours)) return e.mark = h;
  const dp = e.dist(p), da = e.dist(a) - MARK.draw;
  if (e.mark !== a && e.mark !== p) e.mark = da < dp ? a : p;
  else if (e.mark === a ? dp < da - MARK.keep : da < dp - MARK.keep) e.mark = e.mark === a ? p : a;
  return e.mark;
};
const tokens = new Set();
export const TURN = 0.7;   /* seconds between one's blow beginning and the next one's, of those on the same mark (Session 3529) */

// ---- the wolf: a body along -z on four legs
const WOLF_BONES = [
  ['hips', null, 0, 0.62, 0.3], ['spine', 'hips', 0, 0.63, 0.02], ['chest', 'spine', 0, 0.62, -0.26], ['neck', 'chest', 0, 0.7, -0.46], ['head', 'neck', 0, 0.79, -0.62],
  ['tail', 'hips', 0, 0.64, 0.44], ['tail2', 'tail', 0, 0.56, 0.64],
  ['flU', 'chest', 0.11, 0.58, -0.3], ['flL', 'flU', 0.11, 0.31, -0.29], ['frU', 'chest', -0.11, 0.58, -0.3], ['frL', 'frU', -0.11, 0.31, -0.29],
  ['hlU', 'hips', 0.11, 0.58, 0.3], ['hlL', 'hlU', 0.11, 0.31, 0.38], ['hrU', 'hips', -0.11, 0.58, 0.3], ['hrL', 'hrU', -0.11, 0.31, 0.38],
];
function buildWolf(o) {
  const B = new Builder(WOLF_BONES), f = o.fur, d = o.dark, U = [1, 0, 0], V = [0, 1, 0], H = ['head', 1];
  B.tube([
    { p: [0, 0.62, 0.47], ru: 0.07, rv: 0.08, w: ['hips', 1], c: d },
    { p: [0, 0.63, 0.32], ru: 0.132, rv: 0.15, w: ['hips', 1], c: f },
    { p: [0, 0.62, 0.02], ru: 0.136, rv: 0.152, w: ['spine', 1], c: f },
    { p: [0, 0.6, -0.26], ru: 0.158, rv: 0.19, w: ['chest', 1], c: f },
    { p: [0, 0.66, -0.42], ru: 0.125, rv: 0.15, w: ['chest', 0.6, 'neck', 0.4], c: d },
    { p: [0, 0.74, -0.54], ru: 0.1, rv: 0.112, w: ['neck', 0.6, 'head', 0.4], c: d },
    { p: [0, 0.8, -0.64], ru: 0.094, rv: 0.097, w: H, c: f },
    { p: [0, 0.81, -0.73], ru: 0.086, rv: 0.08, w: H, c: f },
    { p: [0, 0.775, -0.82], ru: 0.05, rv: 0.046, w: H, c: f },
    { p: [0, 0.765, -0.96], ru: 0.036, rv: 0.032, w: H, c: d },
  ], { u: U, v: V, seg: 10 });
  for (const sx of [1, -1]) { B.box([0.056 * sx, 0.905, -0.655], [0.024, 0.055, 0.012], d, H, 0.3 * sx); B.box([0.05 * sx, 0.835, -0.765], [0.013, 0.011, 0.01], o.eye || 0xd8a030, H); }
  B.box([0, 0.775, -0.975], [0.02, 0.016, 0.014], 0x0c0a0a, H);
  B.tube([{ p: [0, 0.65, 0.44], ru: 0.045, rv: 0.05, w: ['hips', 0.5, 'tail', 0.5], c: d }, { p: [0, 0.6, 0.58], ru: 0.055, rv: 0.058, w: ['tail', 1], c: f }, { p: [0, 0.52, 0.74], ru: 0.045, rv: 0.046, w: ['tail2', 1], c: f }, { p: [0, 0.46, 0.87], ru: 0.014, rv: 0.014, w: ['tail2', 1], c: d }], { u: U, v: V, seg: 7 });
  for (const sx of [1, -1]) {
    const x = 0.11 * sx, fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL';
    B.tube([{ p: [x, 0.64, -0.3], ru: 0.058, rv: 0.075, w: ['chest', 0.5, fu, 0.5], c: f }, { p: [x, 0.5, -0.3], ru: 0.048, rv: 0.058, w: [fu, 1], c: f }, { p: [x, 0.31, -0.29], ru: 0.034, rv: 0.038, w: [fu, 0.5, fl, 0.5], c: f }, { p: [x, 0.12, -0.29], ru: 0.027, rv: 0.03, w: [fl, 1], c: d }, { p: [x, 0.035, -0.31], ru: 0.036, rv: 0.046, w: [fl, 1], c: d }, { p: [x, 0, -0.31], ru: 0.02, rv: 0.03, w: [fl, 1], c: d }], { seg: 7 });
    B.tube([{ p: [x, 0.64, 0.3], ru: 0.068, rv: 0.095, w: ['hips', 0.5, hu, 0.5], c: f }, { p: [x, 0.47, 0.3], ru: 0.058, rv: 0.078, w: [hu, 1], c: f }, { p: [x, 0.31, 0.38], ru: 0.034, rv: 0.04, w: [hu, 0.5, hl, 0.5], c: f }, { p: [x, 0.13, 0.37], ru: 0.027, rv: 0.03, w: [hl, 1], c: d }, { p: [x, 0.035, 0.34], ru: 0.036, rv: 0.046, w: [hl, 1], c: d }, { p: [x, 0, 0.34], ru: 0.02, rv: 0.03, w: [hl, 1], c: d }], { seg: 7 });
  }
  const skel = makeSkeleton(WOLF_BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list };
}
// ---- the deer: the wolf's bones under a taller, lighter body, so the same gait carries it; the body and what is a
// deer's own in its gait are in actors/deer.js (Session 3513)
// ---- the boar (backlog 1.11, drawn and put to Michael before it is placed): the wolf's bones again, so the same gait,
// the same ragdoll and the same tell at the jaw carry it, under a body that is all forequarters. The shoulders stand
// higher than the rump, the head is carried low and long, a crest of bristle runs from the poll to the loins, and two
// tusks curl up out of the lower jaw. A big wild boar: 0.95 m at the shoulder, 1.6 m from snout to rump.
const BOAR_BONES = [
  ['hips', null, 0, 0.66, 0.4], ['spine', 'hips', 0, 0.72, 0.06], ['chest', 'spine', 0, 0.74, -0.28], ['neck', 'chest', 0, 0.66, -0.5], ['head', 'neck', 0, 0.58, -0.64],
  ['tail', 'hips', 0, 0.74, 0.6], ['tail2', 'tail', 0, 0.62, 0.66],
  ['flU', 'chest', 0.12, 0.6, -0.3], ['flL', 'flU', 0.12, 0.3, -0.29], ['frU', 'chest', -0.12, 0.6, -0.3], ['frL', 'frU', -0.12, 0.3, -0.29],
  ['hlU', 'hips', 0.11, 0.6, 0.42], ['hlL', 'hlU', 0.11, 0.3, 0.48], ['hrU', 'hips', -0.11, 0.6, 0.42], ['hrL', 'hrU', -0.11, 0.3, 0.48],
];
export function buildBoar(o = {}) {
  /* a warm grizzled brown, the legs and the neck darker and the crest near black: the first coat (0x3e342c) was a dark
     shape on dark grass at twenty metres (the critic, 15 Dec; Session 3266) */
  const f = o.fur || 0x5e4a39, d = o.dark || 0x3a2d23, crest = o.crest || 0x171311, tk = o.tusks || 1 /* how long the tusks are (Session 3917) */, snout = 0x6a4f45, hoof = 0x141010, tusk = 0xd9cdb0;
  const B = new Builder(BOAR_BONES), U = [1, 0, 0], V = [0, 1, 0], H = ['head', 1];
  B.tube([
    { p: [0, 0.7, 0.64], ru: 0.07, rv: 0.08, w: ['hips', 1], c: d },
    { p: [0, 0.68, 0.54], ru: 0.18, rv: 0.24, w: ['hips', 1], c: f },
    { p: [0, 0.7, 0.34], ru: 0.215, rv: 0.29, w: ['hips', 1], c: f },
    { p: [0, 0.71, 0.04], ru: 0.23, rv: 0.31, w: ['spine', 1], c: f },
    { p: [0, 0.74, -0.24], ru: 0.235, rv: 0.33, rvF: 0.29, w: ['chest', 1], c: f },
    { p: [0, 0.71, -0.44], ru: 0.2, rv: 0.26, w: ['chest', 0.6, 'neck', 0.4], c: d },
    { p: [0, 0.64, -0.58], ru: 0.155, rv: 0.18, w: ['neck', 0.5, 'head', 0.5], c: d },
    { p: [0, 0.6, -0.7], ru: 0.12, rv: 0.135, w: H, c: f },
    { p: [0, 0.56, -0.82], ru: 0.085, rv: 0.09, w: H, c: f },
    { p: [0, 0.51, -0.94], ru: 0.06, rv: 0.058, w: H, c: d },
    { p: [0, 0.49, -1.02], ru: 0.052, rv: 0.048, w: H, c: snout, capC: 0x2a1e1c },
  ], { u: U, v: V, seg: 12 });
  /* the crest: a mane of bristle along the spine, tallest over the shoulders, swept back */
  const mane = (z, y, h, w) => ({ p: [0, y, z], ru: 0.028, rv: h, w, c: crest });
  B.tube([mane(-0.62, 0.79, 0.03, ['neck', 1]), mane(-0.5, 0.95, 0.06, ['chest', 0.5, 'neck', 0.5]), mane(-0.32, 1.06, 0.07, ['chest', 1]), mane(-0.14, 1.06, 0.065, ['chest', 0.5, 'spine', 0.5]), mane(0.06, 1.0, 0.055, ['spine', 1]), mane(0.28, 0.96, 0.045, ['hips', 1]), mane(0.48, 0.9, 0.02, ['hips', 1])], { u: U, v: V, seg: 8 });
  for (const sx of [1, -1]) {
    B.box([0.085 * sx, 0.73, -0.7], [0.022, 0.06, 0.04], d, H, 0.5 * sx);
    B.box([0.075 * sx, 0.64, -0.8], [0.012, 0.01, 0.012], 0x0e0a08, H);
    /* a tusk out of the lower jaw, curling up and back past the snout */
    B.tube([{ p: [0.05 * sx, 0.47, -0.93], ru: 0.014, rv: 0.016, w: H, c: tusk }, { p: [0.085 * sx, 0.47 + 0.06 * tk, -0.93 - 0.04 * tk], ru: 0.011 * Math.sqrt(tk), rv: 0.012 * Math.sqrt(tk), w: H, c: tusk }, { p: [(0.05 + 0.05 * tk) * sx, 0.47 + 0.13 * tk, -0.93], ru: 0.007 * Math.sqrt(tk), rv: 0.007 * Math.sqrt(tk), w: H, c: tusk }, { p: [(0.05 + 0.045 * tk) * sx, 0.47 + 0.17 * tk, -0.93 + 0.05 * tk], ru: 0.002, rv: 0.002, w: H, c: tusk }], { seg: 6 });
    const x = 0.12 * sx, fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL';
    B.tube([{ p: [x, 0.74, -0.3], ru: 0.08, rv: 0.13, w: ['chest', 0.5, fu, 0.5], c: f }, { p: [x, 0.5, -0.3], ru: 0.07, rv: 0.095, w: [fu, 1], c: d }, { p: [x, 0.3, -0.29], ru: 0.038, rv: 0.042, w: [fu, 0.5, fl, 0.5], c: d }, { p: [x, 0.1, -0.3], ru: 0.03, rv: 0.032, w: [fl, 1], c: d }, { p: [x, 0.035, -0.32], ru: 0.034, rv: 0.04, w: [fl, 1], c: hoof }, { p: [x, 0, -0.32], ru: 0.026, rv: 0.032, w: [fl, 1], c: hoof }], { seg: 7 });
    B.tube([{ p: [x, 0.72, 0.42], ru: 0.09, rv: 0.15, w: ['hips', 0.5, hu, 0.5], c: f }, { p: [x, 0.48, 0.43], ru: 0.08, rv: 0.11, w: [hu, 1], c: d }, { p: [x, 0.3, 0.48], ru: 0.036, rv: 0.042, w: [hu, 0.5, hl, 0.5], c: d }, { p: [x, 0.1, 0.45], ru: 0.03, rv: 0.032, w: [hl, 1], c: d }, { p: [x, 0.035, 0.43], ru: 0.034, rv: 0.04, w: [hl, 1], c: hoof }, { p: [x, 0, 0.43], ru: 0.026, rv: 0.032, w: [hl, 1], c: hoof }], { seg: 7 });
  }
  /* a thin tail with a tuft, hung down */
  B.tube([{ p: [0, 0.75, 0.6], ru: 0.02, rv: 0.02, w: ['tail', 1], c: d }, { p: [0, 0.64, 0.65], ru: 0.014, rv: 0.014, w: ['tail2', 1], c: d }, { p: [0, 0.54, 0.66], ru: 0.028, rv: 0.028, w: ['tail2', 1], c: crest }, { p: [0, 0.5, 0.66], ru: 0.004, rv: 0.004, w: ['tail2', 1], c: crest }], { seg: 6 });
  const skel = makeSkeleton(BOAR_BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list };
}
/* the bear's body, its gait and its fight are in a file of their own (actors/bear.js; Session 3397) */
export { buildBear };
export { buildDeer, WolfAnim };   /* the deer's body and gait, for the ones that are only drawn (render/wildlife.js; Session 3493) */
class WolfAnim {
  constructor(rig, scale, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = scale; rig.root.scale.setScalar(scale);
    this.phase = r(); this.t = r() * 9; this.pitch = 0; this.fl = 0; this.flv = 0; this.roll = 0; this.hy = 0; this.cr = 0; this.hp = 0; this.np = 0; this.sw = 0;
    this.hipY = this.b.hips.position.y;
  }
  flinch(dx, dz, k = 1) { if (this.rag) return this.rag.kick(dx, dz, k); this.flv += 4 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale']; this.t += dt;
    /* dead, a beast is limp (backlog 1.9; actors/ragdoll.js): it goes over onto a flank and its legs lie where they fall */
    if (s.mode === 'dead') {
      if (!this.rag) this.rag = Ragdoll.beast(this.rig, s);
      this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0); this.roll = 0;
      this.rag.step(dt, s); return;
    }
    this.rag = null;
    const v = Math.hypot(s.vx, s.vz) / sc, run = sat((v - 2) / 3.5);
    if (v > 0.2) this.phase = (this.phase + dt * (1.25 + v * 0.36)) % 1;
    const ph = this.phase * TAU, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const yf = zone.groundAt(s.x + fx * 0.4 * sc, s.z + fz * 0.4 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.4 * sc, s.z - fz * 0.4 * sc, s.y + 1);
    this.pitch = damp(this.pitch, clamp(Math.atan2(yf - yb, 0.8 * sc), -0.5, 0.5), 8, dt);
    let crouch = 0, headP = 0, neckP = 0, tail = -0.45 + Math.sin(this.t * 1.7) * 0.08, roll = 0, snapK = 22, swing = 0;
    const A = s.action;
    if (s.mode === 'stagger') { crouch = 0.2; headP = -0.7; neckP = -0.3; tail = -1.1; }
    else if (A && A.def.pose === 'charge') {
      /* the boar's run: the head goes down and the haunches gather before it, the head stays down through it with
         the tusks leading, and after it the beast stands blowing with its head still low */
      const d = A.def, t = A.t, down = smooth(0.05, d.lunge[0] * 0.7, t) * (1 - smooth(d.lunge[1] + 0.25, d.lunge[1] + 0.85, t)), go = smooth(d.lunge[0] - 0.06, d.lunge[0] + 0.06, t) * (1 - smooth(d.lunge[1] - 0.04, d.lunge[1] + 0.1, t)), blown = smooth(d.lunge[1], d.lunge[1] + 0.2, t) * (1 - smooth(d.dur - 0.3, d.dur, t));
      crouch = 0.16 * down * (1 - go) + 0.04 * go + Math.sin(this.t * 12) * 0.02 * blown; neckP = -0.85 * down; headP = -0.28 * down + 0.3 * go; tail = 0.55; snapK = 14;
    } else if (A && A.def.pose === 'hook') {
      /* the tusks' hook: the head drops and cocks to one side, then is thrown up and across */
      const d = A.def, t = A.t, wind = smooth(0, d.hit[0] * 0.7, t) * (1 - smooth(d.hit[0] - 0.1, d.hit[0], t)), rip = smooth(d.hit[0] - 0.1, d.hit[0] + 0.03, t) * (1 - smooth(d.hit[1], d.hit[1] + 0.32, t));
      crouch = 0.12 * wind - 0.04 * rip; neckP = -0.7 * wind + 0.3 * rip; headP = -0.2 * wind + 0.75 * rip; swing = -0.55 * wind + 0.6 * rip; tail = 0.4; snapK = 30;
    } else if (A && A.def.aside) {
      /* a leap out of reach (actors/answers.js; Session 3917): gathered low, leaning the way it goes, the head kept on its mark */
      const u = A.t / A.def.dur; crouch = 0.14 * Math.sin(u * Math.PI); roll = -0.35 * (A.way ? Math.sign(A.way[0] * fz - A.way[1] * fx) || 1 : 1) * Math.sin(u * Math.PI); headP = 0.25; neckP = -0.2; tail = 0.4; snapK = 30;
    } else if (A) {
      const d = A.def, t = A.t, wind = smooth(0, d.hit[0] * 0.6, t) * (1 - smooth(d.hit[0] - 0.1, d.hit[0], t)), snap = smooth(d.hit[0] - 0.1, d.hit[0] + 0.02, t) * (1 - smooth(d.hit[1], d.hit[1] + 0.3, t));
      crouch = 0.17 * wind - 0.05 * snap; headP = -0.4 * wind + 0.55 * snap; neckP = -0.35 * wind + 0.4 * snap; tail = 0.25; snapK = 30;
    } else if (s.alert) { headP = 0.1; neckP = -0.12; tail = 0.05; crouch = 0.03; }
    else if (s.sleep) { const up = (1 - s.sleep) / 0.6; roll = 1.5; crouch = 0.05; neckP = -0.1; headP = 0.12; swing = 0.95 * up; tail = -0.9; snapK = 4; }   /* lying up: over on its flank, its legs out along the ground, and the head lifted off the earth as something stirs it (Session 3522) */
    else if (s.graze) { neckP = -1.9; headP = -0.25; snapK = 3; }
    else if (v < 0.2) { headP = Math.sin(this.t * 0.4) * 0.15 - 0.1; }
    this.cr = damp(this.cr, crouch, snapK, dt); this.hp = damp(this.hp, headP, snapK, dt); this.np = damp(this.np, neckP, snapK, dt); this.sw = damp(this.sw, swing, snapK, dt);
    this.roll = damp(this.roll, roll, 7, dt);
    this.flv += (-this.fl * 160 - this.flv * 16) * dt; this.fl += this.flv * dt;
    const lie = Math.abs(this.roll) / 1.5;
    this.root.position.set(s.x, s.y + lie * 0.13 * sc, s.z); this.root.rotation.set(this.pitch * (1 - lie), s.yaw, this.roll);
    const bob = Math.sin(ph * 2) * (0.012 + 0.03 * run) * sat(v);
    b.hips.position.y = this.hipY - this.cr + bob - this.fl * 0.05;
    b.hips.rotation.x = Math.sin(ph) * 0.1 * run - this.fl * 0.2; b.spine.rotation.x = -Math.sin(ph) * 0.12 * run + this.cr * 0.5; b.chest.rotation.x = Math.sin(ph + 0.6) * 0.1 * run - this.cr * 0.8;
    b.spine.rotation.y = Math.sin(ph) * 0.07 * sat(v) * (1 - run); b.chest.rotation.y = -Math.sin(ph) * 0.05 * sat(v) * (1 - run);
    let ly = 0;
    if (s.look) ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.9, 0.9);
    this.hy = damp(this.hy, ly, 6, dt);
    b.neck.rotation.set(this.np + this.fl * 0.3, this.hy * 0.5 + this.sw * 0.6, 0); b.head.rotation.set(this.hp - this.np * 0.6, this.hy * 0.5 + this.sw * 0.4, this.sw * 0.5);
    b.tail.rotation.x = tail + Math.sin(ph) * 0.1 * sat(v); b.tail2.rotation.x = tail * 0.4; b.tail.rotation.y = Math.sin(this.t * 3.1) * 0.12 * (s.alert ? 0 : 1);
    const amp = (0.42 + 0.4 * run) * sat(v / 0.7), legs = [['flU', 'flL', 0], ['frU', 'frL', Math.PI * (1 - run) + 0.45 * run], ['hlU', 'hlL', Math.PI], ['hrU', 'hrL', (Math.PI + 0.45) * run]];
    for (const [u, l, off] of legs) {
      const a = ph + off, hind = u[0] === 'h';
      b[u].rotation.x = Math.sin(a) * amp + (hind ? this.cr * 2.2 : -this.cr * 1.6) - b.hips.rotation.x * (hind ? 1 : 0);
      b[l].rotation.x = -Math.max(0, Math.cos(a)) * amp * 1.5 * (hind ? 0.8 : 1) + (hind ? -this.cr * 3.4 : this.cr * 2.6);
    }
    if (this.post) this.post(this, dt, s);   /* a kind's own, laid over the gait (the deer's: actors/deer.js) */
    this.root.updateMatrixWorld(true);
  }
}

// ---- looks
const BANDITS = [
  { skin: 0xb98a66, hair: 0x2a1a12, tunic: 0x4a3a2a, armour: 0x54402c, sleeve: 0x5a5244, trousers: 0x2c2620, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x5a4a2a, pauldron: 0x3a2c1e, bracer: 0x2a1e14, hood: 0x3a342a, beard: 0x2a1a12 },
  { skin: 0xc49a78, hair: 0x5a3a1a, hairStyle: 'short', tunic: 0x5a4a34, armour: 0x4a4436, sleeve: 0x3c3a34, trousers: 0x33291e, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x6a5a34, bracer: 0x2a1e14, beard: 0x5a3a1a, helm: 'cap', helmC: 0x4a3420, helmTrim: 0x2e2116 },
  { skin: 0xa87a58, hair: 0x14100c, hairStyle: 'bald', tunic: 0x3a3a34, armour: 0x3a3a34, sleeve: 0x4a4034, trousers: 0x26221c, boots: 0x1e1610, leather: 0x1e1610, trim: 0x4a4034, pauldron: 0x4a4a4a, bracer: 0x33332e, bulk: 1.1, greaves: 0x3a2c1e },
];
const UNCLEARED = [
  { skin: 0x8c9684, skull: true, hairStyle: 'bald', tunic: 0x2c2a30, armour: 0x38363e, sleeve: 0x2a282e, trousers: 0x24222a, boots: 0x1c1a1c, leather: 0x1c1a1c, trim: 0x7a5c24, pauldron: 0x4a4852, bracer: 0x34323a, glove: 0x76806e, helm: 'nasal', helmC: 0x4e4238, helmTrim: 0x5e3e22 },
  { skin: 0x7e8878, skull: true, hairStyle: 'bald', tunic: 0x34302c, armour: 0x34302c, sleeve: 0x2e2a28, trousers: 0x26221e, boots: 0x1c1a1c, leather: 0x1c1a1c, trim: 0x6a5020, hood: 0x26242a, glove: 0x6c7666 },
  { skin: 0x949e8a, skull: true, hairStyle: 'bald', tunic: 0x3c1a18, armour: 0x4a4a52, sleeve: 0x3a3a42, trousers: 0x24222a, boots: 0x1c1a1c, leather: 0x1c1a1c, trim: 0x8a6a2a, pauldron: 0x5a5a62, bracer: 0x3a3a42, glove: 0x7a8472, gauntlet: 0x46464e, greaves: 0x4a4a52 },
];
/* the gate's Wraith (backlog 1.11; drawn three times and passed as drawn, his A on #2656, 14 Dec, and named by him
   "Wraith"): no legs, a pale hood with a gaunt face deep in it and a point of ember far back in each socket, arms 1.3
   times long with bone claws, and a Shroud of some hundred pale strands over all of it (actors/cape.js). It hangs
   `float` metres up. Every colour a first guess, after the drawing of Session 3226 */
const WRAITH = { skin: 0x9a9c98, skull: true, hairStyle: 'bald', hood: 0xcfcfcb, hollow: 0xff9a34, gaunt: 0xb4b2aa, float: true, reach: 1.3, claws: 0xd6cfb8, tunic: 0xbcbcb9, armour: 0xbcbcb9, sleeve: 0xb2b2b0, bracer: 0xb2b2b0, glove: 0x8e908c, trim: 0x9c9c9a, trousers: 0xbcbcb9, boots: 0xbcbcb9, leather: 0xa4a4a2 };
const WARDEN = { skin: 0x34323a, skull: true, hairStyle: 'bald', tunic: 0x2a282e, armour: 0x3a3842, sleeve: 0x2e2c34, trousers: 0x222026, boots: 0x18161a, leather: 0x18161a, trim: 0xd09a3a, pauldron: 0x4c4a56, bracer: 0x3c3a44, glove: 0x2a282e, hood: 0x26242c, bulk: 1.28, shoulders: 1.22, limb: 1.08, headScale: 1.0 };

const BITE = { name: 'bite', dur: 1.2, hit: [0.6, 0.74], dmg: 1.0, post: 1.0, lunge: [0.5, 0.72, 2.6], sfx: 'wolf_bark', stop: 0.05, tell: 0.5, range: 3.3, reach: 1.55, arc: 0.95 };
const LEAP = { name: 'leap', dur: 1.6, hit: [0.8, 0.98], dmg: 1.4, post: 1.6, lunge: [0.72, 0.98, 5.4], sfx: 'wolf_bark', stop: 0.07, tell: 0.72, range: 6.6, minRange: 3.6, reach: 1.7, arc: 0.9, big: true };
/* the boar's own (backlog 1.11; his A of 14 Dec 2026). Close in, its tusks hook up and across where a wolf bites: a short
   reach, and more weight than harm. From further off it puts its head down and runs: the line is set before the run
   and is not changed, it runs on until it is `past` its mark by that many metres or has covered the run's whole
   length, and it ends winded for a second. So a roll or a step to the side is out of it, and a step or a roll
   back is not (only a sprint from the moment its head goes down outruns it); a guard holds it at a price, and
   nothing turns it (`parry`). Every number here is a first guess */
const HOOK = { name: 'hook', pose: 'hook', dur: 1.15, hit: [0.52, 0.66], dmg: 1.0, post: 1.5, lunge: [0.44, 0.64, 1.7], sfx: 'boar_grunt', stop: 0.06, tell: 0.46, range: 2.6, reach: 1.4, arc: 1.05 };
const CHARGE = { name: 'charge', pose: 'charge', dur: 3.1, hit: [0.9, 2.1], dmg: 1.5, post: 2.2, lunge: [0.9, 2.1, 12.6], past: 2.4, sfx: 'boar_squeal', stop: 0.1, tell: 0.9, range: 10, minRange: 4.5, reach: 1.15, arc: 0.6, big: true, parry: false };
const QUAKE = { name: 'quake', dmg: 0.8, post: 1.6, big: true, ground: true, stop: 0.1, parry: false, unblockable: true };
/* One blow in four is heavy (backlog 1.8; Michael's A on #430). A kind's heavy blow is the move marked `heavy`; where
   it has none in reach, the blow that is in reach is held deeper and lands as an outlaw's chop does beside its cut:
   one and a half blows' harm and 1.8 of the weight, or 15% over its own where that is more. First guesses, both */
const HEAVY = 0.25, held = new Map();
/* A foe that cannot come at its mark (Session 3256; the keeper wedged on a brazier while an archer stood in the aisle).
   Its way is shut when something solid stands between it and its mark, so that a body of its width cannot go straight
   there: a blow that misses on open floor is only a miss, and counts for nothing here. Its longest reach first: once
   a blow of its has touched nothing with its way shut and the mark has not moved, or it has tried `soon` seconds to
   come nearer with something solid before it, it throws a blow that reaches from where it stands, if it has one (the
   keeper's slam: its wave through the floor starts `blade` metres before its feet at a man's size). It is balked
   after `clock` seconds of trying to come nearer with something solid before it and not `room` metres made, or after
   `blows` blows running that touched nothing, its way shut at each, while the mark stood within `stood` metres of one
   place. Balked, it draws off: home, mending `mend` of
   itself a second, which is four times what one drawn past its leash mends (an outlaw walking home under arrows was
   shot down in the back). It is not drawn again while its mark stands within `left` metres of where it stood, nor
   before it is whole; a blow by hand brings it round at once. First guesses, every one */
const BALK = { clock: 6, soon: 2, blows: 3, room: 1, stood: 1.5, left: 3, blade: 1.64, mend: 1 };
/* Falls (his A on #3163, 26 Dec 2026: "Yes, the same as for you ... Knocking someone off a ledge can win a fight"; Session
   3693). What a fall costs is `landing` (actor.js), the player's own rule. So none of them may be led over an edge: a
   step of its own, a blow's too, is not taken over a drop of more than `drop` metres, looked for `ahead` metres on
   (`brink`), and one held at such an edge is one that cannot come at its mark (BALK). What sends them over is a blow, or
   whatever else throws them. Deep water breaks a fall for them as for you, so a drop into it holds nobody. One walking
   home to a place that far under it is not held, or it might never be there, and nobody is hurt by a fall on the way home. Not touched: a gargoyle and a spider, which come down of
   themselves and land in a way of their own, and whoever is on your side. `mine`: a fall this soon after a blow is that
   blow's doing */
const BRINK = { drop: LANDING.free ** 2 / 48, ahead: 0.35, crack: 0.2, deep: 2, mine: 8, under: 12 };
/* One shot at from far off hurries (Session 3258; the plan's 1.8). A foe whose kind has a `hurry` pace, and whose mark
   has had a shot on the string more than `far` metres from it, closes at that pace for `secs` seconds after the last
   such draw, all the way into the reach of its blows: one who backs away shooting has it at that reach in six seconds
   where it followed seven metres behind (its blows still fall short of a body that keeps backing), and one who stops
   shooting is come at as before. The dead have the pace (3.6, where they run at 2.7 and fight at 1.5; a body
   that shoots walks backward at 2.2). First guesses.
   His A of 16 Dec 2026 (card `who-hurries`): "Every foe that fights by hand", the chief and his band with the dead.
   An outlaw and the Toll-keeper hurry at the pace they run (4.3 and 4.1), where inside ten metres they had come on at
   the pace they fight (2.2 and 2.0) and never reached one who backed away shooting. The archer shoots back, and the
   wolves and boars already come at a run: neither has the pace (Session 3329) */
const HURRY = { far: 6, secs: 3 };
/* What a foe that knows nothing yet makes of one who is crouched (the plan's 2.1: "Crouch; sight, hearing and light; a
   blow from hiding. Crouched, cover close by hides you"). One who stands is noticed exactly as before; none of this
   touches them.
   Sight: a crouched body is seen `sight` times as far as a standing one, and in the dark `dark` times that (`light`:
   daylight, or a fire within `fire` metres, a torch in the hand among them); only by a foe turned toward it (`cone`,
   the cosine: every kind, the ones that stand watch too); and only by a clear line to its chest, `body` metres up,
   which is what makes a thing of counter height close by hide it (his A on #420 for the old game, carried by the plan).
   Hearing: a crouched step is heard `hear` metres off (the old game's metre: inside a blade's reach, so one can be
   come up on from behind) and a crouched body that keeps still `still`, through anything; a roll is heard at `roll`.
   Being seen or heard is not yet being known: it fills the foe's `notice`, in `quick` seconds when seen close by and
   `slow` at the end of its sight, in `heard` seconds when only heard, and unseen and unheard it empties in `lose`.
   From `look` of it the foe turns to where it last had the mark, from `seek` it walks there, and full, it knows:
   the fight, as if it had seen one who stood. The eye on the page (ui/hud.js) is shut while no foe's notice is over
   `stir`, half open while one's is, and open when one fights. First guesses, all of them */
export const SNEAK = { sight: 0.5, dark: 0.6, fire: 9, cone: 0.1, body: 0.8, hear: 1, still: 0.8, roll: 5, quick: 0.5, slow: 2, heard: 0.8, lose: 3, look: 0.25, seek: 0.55, stir: 0.04 };
/* Practice in Sneak (its line, his of 16 Dec 2026: "Raised by moving unseen close to those who would know you"). Close is
   as near as a crouched body is seen by day with no skill at all; one who would know you is one with a clear line to you
   if you stood; unseen is neither seen nor heard by it. The metres gone so are told four times a second (`crept`), and
   one foe teaches `most` of them until it is put back, so that nobody learns it going round one kneeling dead man */
export const CREEP = { most: 12 };
/* how far this mark is seen crouched, by its Sneak (`HIDE`, game/state.js); 1 for one who has no such skill */
export const hides = (tg) => (tg && tg.hideK) || 1;
/* what the eye on the page shows of a body: 0 nothing knows of it, 1 something is looking for it, 2 it is seen */
export function watched(a) {
  let w = 0;
  for (const o of G.foes) { if (o.dead || !shown(o) || o.zone !== a.zone || targetOf(o) !== a) continue; if (o.ai === 'fight' || o.ai === 'flee') return 2; if (o.notice > SNEAK.stir) w = 1; }
  return w;
}
/* how well lit a body is, 0 to 1: the day's light in the vale (none under the gate), or the nearest fire's */
export function lightAt(a) {
  let l = Zones[a.zone].open ? 1 - U.uNight.value : 0;
  if (l < 1 && G.fx) for (const f of G.fx.fires) if (f.zone === a.zone) l = Math.max(l, 1 - Math.hypot(f.x - a.pos.x, f.z - a.pos.z) / SNEAK.fire);
  return clamp(l, 0, 1);
}
const heavyOf = (m) => { if (!held.has(m)) held.set(m, { ...m, of: m, heavy: true, big: true, dmg: Math.max(1.5, m.dmg * 1.15), post: Math.max(1.8, m.post * 1.15) }); return held.get(m); };
/* seconds until a blow's hit begins, the stretch a heavy one is held through counted at its own pace */
const toHit = (a, rate) => { const h = a.hold; let s = a.def.hit[0] - a.t; if (h && a.t < h[1]) s += (h[1] - Math.max(a.t, h[0])) * (1 / h[2] - 1); return s / rate; };
/* A blow is told in the last 0.15 s before it comes: gold on the weapon's edge, red for a heavy one (his B on #1278;
   a beast's is at its jaw, his B of 14 Nov). Where each weapon's edge is, in its own space: the grip at the origin
   and the blade along -Z (actors/rig.js, `makeHeld`); the last number is how big its motes are */
const TELL = 0.15, GOLD = [2.6, 1.75, 0.45], RED = [2.9, 0.13, 0.06];
const BLADE = [[0, 0.027, -0.12, 0, 0, -0.88, 0.075], [0, -0.027, -0.12, 0, 0, -0.88, 0.075]];
const EDGES = { greataxe: [[0, -0.2, -0.86, 0, -0.2, -1.12, 0.09]], sword: BLADE, rusty: BLADE, axe: [[0, -0.23, -0.59, 0, -0.23, -0.77, 0.085], [0, -0.1, -0.6, 0, -0.1, -0.76, 0.075]], greatclub: [[0.1, 0.1, -0.9, 0.1, 0.1, -1.5, 0.16], [-0.1, -0.1, -0.9, -0.1, -0.1, -1.5, 0.16]] };
/* the fights on test links alone whose files come after the start (game/late-all.js lays them here, and their rows in KINDS; Session 3800) */
export const GUESTS = {};
/* and whoever a late file has standing in a region: each a function of the region's name that hands back rows (world/roadside.js; Session 3870) */
export const MORE = [], moreRows = (region) => MORE.flatMap((f) => f(region));
/* a kind's own body, and what is laid over how it moves: { build, attach } (the Warden's: game/late-all.js lays it here, before any game begins; Session 3832) */
export const BODIES = {};
export const KINDS = {
  wolf: { hp: 30, power: 8, posture: 30, radius: 0.42, height: 0.95, nose: 0.97, mass: 0.7, walk: 1.5, run: 6.4, fight: 3.2, turn: 9, sight: 22, leash: 60, keep: 3.4, gap: [0.7, 1.7], moves: [BITE], gold: [0, 0], loot: [['wolf_pelt', 0.45]], idle: 'wander', voice: 'wolf_growl', cry: 'wolf_yelp', name: 'Wolf' },
  alpha: { hp: 96, power: 11, posture: 60, radius: 0.55, height: 1.25, nose: 0.97, mass: 1.3, scale: 1.36, walk: 1.6, run: 6.9, fight: 3.4, turn: 9, sight: 26, leash: 70, keep: 3.8, gap: [0.6, 1.4], moves: [BITE, LEAP], loot: [['wolf_pelt', 1]], idle: 'wander', voice: 'wolf_growl', cry: 'wolf_yelp', name: 'The Old Wolf', unique: true },
  /* the quilled stalker: its row, its body and its mind are its own file's (actors/stalker.js; Session 3406) */
  stalker: STALKER,
  bandit: { hp: 52, power: 9, posture: 45, armor: 0.1, walk: 1.5, run: 4.3, fight: 2.2, hurry: 4.3, turn: 7, sight: 17, leash: 46, keep: 2.6, gap: [0.9, 2.0], moves: ['f_slash', 'f_back', 'f_chop', 'f_lunge'], gold: [4, 14], loot: [['bread', 0.3], ['draught', 0.12], ['lockpick', 0.2]], idle: 'wander', name: 'Outlaw' },
  chief: { hp: 92, power: 11, posture: 70, armor: 0.16, walk: 1.5, run: 4.1, fight: 2.0, hurry: 4.1, turn: 7, sight: 18, leash: 46, keep: 2.6, gap: [0.8, 1.6], moves: ['f_slash', 'f_back', 'f_chop', 'f_lunge'], gold: [22, 30], loot: [['draught', 1]], idle: 'stand', name: 'The Toll-keeper', shield: true, scale: 1.06 },
  /* the duelist (Session 3401): its row, its blows and its mind are actors/duelist.js. One is made where the jump-in `duelist` sets its flag, and one at each place where the day's roll has a Duelist wait (`duelRows`; Session 3423) */
  duelist: DUELIST,
  /* the Outlaw Chief of Greywatch (Session 3511): his row, his blows and his mind (`think`) are actors/chief.js */
  chieftain: CHIEFTAIN,
  // one who shoots: `ranged` is where it likes to stand and how near a blade may come before it gives ground. Run down, or
  // come up on at its post, it has one hurried shot and then a knife (`cornered`, actors/cornered.js; Session 3666), and is the lesser for it: up close is still the way to kill it
  archer: { hp: 40, power: 9, posture: 35, armor: 0.06, walk: 1.5, run: 4.3, fight: 2.2, turn: 7, sight: 26, leash: 46, keep: 2.6, gap: [1.2, 2.2], moves: ['f_shoot'], ranged: { ring: 15, shy: 6 }, gold: [4, 14], loot: [['arrow', 1, 5], ['bread', 0.3], ['lockpick', 0.2], ['draught', 0.12]], idle: 'wander', name: 'Outlaw Archer', think: cornered, hurt: struck },
  /* the Greywood's boar (backlog 1.11; Michael's B on #2634, 11 Dec: "The boar is fine"). Its body is the places
     builder's, and its name a stand-in of theirs. Its fight is its own since Session 3225: the hook and the charge
     above, a grunt and a squeal (core/audio.js), and numbers between a wolf's and the Old Wolf's: more to cut
     through than a wolf and a harder blow, slower to turn, and it stands further off (`keep`) so that it has the
     room to run. It leaves its meat every time and a tusk one time in two (his A of 14 Dec; game/state.js). It roots
     while it is left alone */
  boar: { hp: 56, power: 10, posture: 55, radius: 0.5, height: 1.07, nose: 1.0, mass: 1.4, walk: 1.2, run: 6.0, fight: 2.6, turn: 5, sight: 18, leash: 55, keep: 4.6, gap: [1.0, 2.0], moves: [HOOK, CHARGE], gold: [0, 0], loot: [['boar_meat', 1], ['boar_tusk', 0.5]], idle: 'wander', roots: true, voice: 'boar_grunt', cry: 'boar_grunt', dies: 'boar_squeal', name: 'Boar' },
  /* the bear (1.14): an elite beast with a fight of its own, its row and all of it in actors/bear.js (Session 3397).
     It is made only where the jump-in `bear` sets its flag */
  bear: BEAR,
  // game: it does not fight. It runs from what it sees, and comes back when the wood is quiet
  deer: { hp: 22, power: 0, posture: 30, radius: 0.42, height: 1.5, mass: 0.8, walk: 1.2, run: 8.4, fight: 0, turn: 8, sight: 20, leash: 90, keep: 0, gap: [9, 9], moves: [], prey: true, loot: [['venison', 1, 2], ['deer_hide', 0.7]], idle: 'wander', name: 'Deer' },
  /* the goats of the old road's pasture: game, as the deer are, with a body and a mind of their own (actors/goat.js; Session 3452) */
  goat: GOAT_KIND,
  dead: { hp: 62, power: 11, posture: 55, armor: 0.1, walk: 1.2, run: 2.7, fight: 1.5, hurry: 3.6, turn: 4.5, sight: 12.5, leash: 60, keep: 2.4, gap: [1.0, 2.2], moves: ['d_chop', 'd_sweep'], gold: [0, 6], loot: [['draught', 0.1], ['ember', 0.333]], idle: 'kneel', voice: 'undead_groan', bloodless: true, metal: true, name: 'The Uncleared' },
  /* the gate's Wraith: its body is the places builder's (WRAITH above, `float`, `height` to the top of its hood). Its
     fight is its own since Session 3242 (the list he passed on 14 Dec 2026: "it keeps its distance and throws the
     ember"; #2634's offer: 8 to 12 m off, claws only when cornered). It holds between `shy` and `far` metres of its
     mark: it comes on from beyond `far` or for a clear line, and gives ground inside `shy` at its whole pace
     (`back`), which is more than your walk and less than your run. From there it throws (game/moves.js, `wr_ember`),
     a throw every three or four seconds. Its claws are for one who has run it down or pinned it against the stone:
     it is frailer than the Uncleared and a blow stops its own. It takes every kind of harm alike, as it did. A wail
     and a sigh of its own (core/audio.js). What it leaves is the stand-in's still: embers as things are not his yet.
     Every number a first guess */
  wraith: { hp: 48, power: 11, posture: 40, armor: 0, height: 2.5, float: 0.9, walk: 1.2, run: 3.4, fight: 2.6, turn: 5, sight: 12.5, leash: 60, keep: 2.4, gap: [1.5, 2.4], moves: ['wr_ember', 'wr_rake', 'wr_claw'], ranged: { ring: 10, far: 12, shy: 8, back: 1 }, tellAt: 'hand', gold: [0, 6], loot: [['draught', 0.1], ['ember', 0.333]], idle: 'stand', voice: 'wraith_wail', dies: 'wraith_sigh', bloodless: true, name: 'Wraith' },
  /* the Clearing Light (Session 3399; a draft name): what Light's gate makes to keep itself. Its row, its body, its
     moves and its mind (`think`, asked in `update` before the fight's own) are all in actors/sentinel.js. It is made
     only where the jump-in `sentinel` sets its flag */
  sentinel: SENTINEL,
  /* the fire elemental (Session 3412; a draft name): its row, its body, the fire it leaves on the ground and its mind
     (`think`, as the Clearing Light's is) are all in actors/ember.js. Made only where the jump-in `ember` sets its flag */
  ember: EMBER,
  /* the mimic (Session 3411): a chest until it is opened. Its row, its body, its cellar and its mind (`think`, as the
     Clearing Light's) are actors/mimic.js. Made only where the jump-in `mimic` sets its flag */
  mimic: MIMIC,
  /* the gargoyle (Session 3410): the first flyer. Its row, its body, its court and its mind (`think`, as the Clearing
     Light's) are actors/gargoyle.js. Made only where the jump-in `gargoyle` sets its flag */
  gargoyle: GARGOYLE,
  /* the wisp of the Wind gate (Session 3667): its row, its body and its mind (`think`) are actors/wisp.js. Made only where a test link sets its flag */
  wisp: WISP,
  /* the giant spider of the Deepwood's nests (Session 3449): its row, its body and its mind (`think`) are actors/spider.js */
  spider: SPIDER,
  /* one who fights beside you (actors/ally.js): a stand-in soldier, a test of the thing (his yes of 21 Dec 2026). The
     watchtower men's blows behind a shield, with more to cut through than their chief: he is there to stand in front
     of what would be standing round you, more than to kill it. He keeps your sprint's pace. First guesses, all */
  soldier: { hp: 150, power: 8, posture: 80, armor: 0.2, poise: 1, walk: 1.6, run: 7.6, fight: 2.4, hurry: 4.6, turn: 8, sight: 30, leash: 30, keep: 2.6, gap: [1.0, 1.9], moves: ['f_slash', 'f_back', 'f_chop', 'f_lunge'], shield: true, name: 'Soldier' },
  /* the cave troll (Session 3400): its body, its blows and its mind are its own, in actors/troll.js. Made only where
     the jump-in `troll` sets its flag */
  troll: TROLL,
  warden: { acting: chainActing /* (his chains: actors/wardenchain.js; Session 3807) */, hp: 480, power: 15, posture: 150, armor: 0.18, radius: 0.74, height: 3.0, mass: 4, scale: 1.66, walk: 1.5, run: 3.7, fight: 2.0, turn: 3.4, sight: 27, leash: 48, keep: 4.6, gap: [0.9, 1.7], moves: ['w_sweep', 'w_back', 'w_slam', 'w_charge'], poise: 1, staggerDur: 3.2, idle: 'stand', voice: 'boss_roar', bloodless: true, metal: true, name: 'The Warden of the North Door', unique: true, boss: true, parked: { within: 3.6, swung: 1.6, secs: 9, cools: 1, knocks: 3, knock: 1.2, keeps: 0.5, earned: 1, missed: 1.5, steady: 5, trade: 1.8, shot: 2.2 } /* (against one who only clicks: Michael's A on #3105; Session 3613. `keeps` 1 to 0.5 and `trade` 1.5 to 1.8 in Session 3791: one who stopped at arm's length before clicking broke his footing and won every time) */, loot: [['warden_brand', 1], ['ember', 1, 3]], gold: [120, 120] },
};

/* What the one that leads a roaming pack carries besides its kind's own, by the tier of the place it roams (backlog
   1.10's open half, "loot follows the tier"; 1.14). First guesses, all of them. One of the outlaws' has a purse and
   what is in `loot`, each a chance and a count. A beast has nothing a tier could put in a purse: the leader gives up
   everything its kind can (every chance in its own list is taken as sure), and one more of the first for each tier
   over the first. Rolled off the foe's own stream after its kind's rolls, so nobody else's change */
export const SPOILS = {
  1: { gold: [10, 18], loot: [['draught', 0.5]] },
  2: { gold: [20, 36], loot: [['draught', 1], ['arrow', 1, 6]] },
  3: { gold: [34, 56], loot: [['draught', 1], ['yarrow', 0.6], ['arrow', 1, 8]] },
};
/* A Healing Draught is a pickup that fills an empty drink in the middle of a fight (his A on #3181, 26 Dec 2026; Session
   3673), so who falls beside whom decides how likely one is. A kind's own chance (`draught` in its `loot`) is what one
   met alone leaves. Of those who fight together each that falls adds `more` to the next one's, and the count begins
   again when one has been left: four at once give one back at about the third. `near`, `within`: metres and seconds that
   make it the same fight. Beasts carry none; the unique fights leave what their rows say, once, beaten. First guesses */
export const REFILL = { more: 0.25, near: 26, within: 60 };
export function draughtChance(f, p) {
  if (p >= 1 || f.unique) return p; let last = -1e9, n = 0; const by = [];
  for (const o of G.foes) if (o !== f && o.dead && o.zone === f.zone && o.fellT !== undefined && G.t - o.fellT < REFILL.within && f.dist(o) < REFILL.near) { by.push(o); if (o.gave) last = Math.max(last, o.fellT); }
  for (const o of by) if (o.fellT > last) n++;
  return Math.min(1, p + REFILL.more * n);
}
function spoils(f, R, loot) {
  const k = f.k, tier = Math.min(3, f.tier);
  if (!(k.gold && k.gold[1])) {
    for (const [id, , n] of k.loot || []) if (!loot.some((q) => q[0] === id)) loot.push([id, n || 1]);
    if (tier > 1 && k.loot && k.loot[0]) loot.push([k.loot[0][0], tier - 1]);
    return 0;
  }
  const sp = SPOILS[tier]; for (const [id, p, n] of sp.loot) if (R.chance(p) && !(id === 'draught' && loot.some((q) => q[0] === id)) /* (one from one body) */) loot.push([id, n || 1]);
  return R.int(sp.gold[0], sp.gold[1]);
}
/* how far a place is from the eye, or 1e9 where it lies behind it: what is drawn only for show is done loosely there (actors/cape.js, `Shroud`) */
const fromEye = (p) => { const c = G.camera; if (!c) return 0; const e = c.matrixWorld.elements, dx = p.x - e[12], dy = p.y + 1 - e[13], dz = p.z - e[14]; return dx * e[8] + dy * e[9] + dz * e[10] > 4 ? 1e9 : Math.hypot(dx, dy, dz); };
export class Foe extends Actor {
  constructor(o) {
    if (G.grading) o = G.grading.row(o);   /* its grade, and what it wears for it (game/grades.js; Session 3917) */
    const k = o.own || KINDS[o.kind];   /* `own`: a kind that is in no table here and brings its row with it (actors/gate-wisps.js; Session 3680) */
    super({ ...k, ...o, team: o.team || 'foe', kind: o.kind === 'alpha' ? 'wolf' : o.kind === 'chief' || o.kind === 'archer' ? 'bandit' : o.kind });
    /* how far its head stands out before its middle, in metres at its own scale: a blow through the head counts (combat.js, `sweep`) */
    this.nose = k.nose || 0;
    this.sinks = !!o.sinks; this.row = o; this.k = k; this.type = o.kind; this.name = o.name ? o.name /* (a row may name its own: world/gate2.js; Session 3934) */ : o.route && o.kind === 'alpha' ? KINDS.wolf.name : k.name /* an alpha that leads a roaming pack is a wolf, not the Greywood's own (Session 3394) */; this.home = { x: o.x, z: o.z, yaw: o.yaw || 0 }; this.homeY = o.y; /* the height it was set at, where its row says one: under a floor (Session 3565) */ this.tier = tierAt(o.zone || 'vale', o.x, o.z);
    this.sight = o.sight ?? k.sight; /* (a row may say how far its own sees: world/chapelkeep.js) */ this.leash = k.leash; this.turn = k.turn; this.keep = k.keep * this.scale;
    this.moves = k.moves.map((m) => (typeof m === 'string' ? (o.weapon === 'axe' && AXED[m]) || (o.weapon === 'greataxe' && GREATED[m]) || MOVES[m] : m));
    /* its turns: when it first looks up, which way it circles and for how long, where it wanders. One stream a foe and a
       day, so the same fight begun the same way goes the same way (the measuring run repeats, and a host could send it) */
    const T = this.turns = rng('turn:' + o.id + ':' + S.w.day);
    this.ai = 'idle'; this.aiT = T() * 3; this.cool = 0; this.strafe = T() < 0.5 ? 1 : -1; this.strafeT = 0; this.hpShown = -99; this.gone = false; this.deadT = 0; this.sink = 0; this.seeT = 0; this.sees = false; this.balk = 0; this.whiffs = 0; this.pin = null; this.stood = null; this.balked = false; this.lost = null; this.off = false;
    this.bloodless = !!k.bloodless; this.metal = !!k.metal; this.staggerDur = k.staggerDur; this.unique = !!((k.unique && !o.route) || o.unique); /* one of a pack is back when its pack is */ this.boss = !!k.boss; this.shielded = !!k.shield || !!o.shield; this.wary = -9; this.hurryT = -9; this.notice = 0; this.heardAt = null; this.spied = false; this.hears = false; this.spyT = 0; this.crept = 0; this.arrows = 0;
    this.goal = null; this.goalT = T() * 5; this.last = null; this.rate = 1; this.woke = false; this.clear = true;
    /* one of a pack that roams (world/layout.js, `PACKS`): its home is its place in the pack, wherever the hour has the pack */
    this.route = o.route || null; this.slot = o.slot || null; this.phase = o.phase || 0; this.lead = !!o.lead; this.stay = !!o.stay; this.band = o.band || null /* one of a band, which answers for its own (actors/band.js; Session 3510) */; this.posted = !!o.post /* one who shoots from a post keeps its feet there through a fight too (the windmill's stage; Session 3504) */; this.pace = 0;
    /* a heavy blow's wind-up is a second, or the longest of the kind's ordinary blows at close quarters and 0.35 s
       more. One who shoots has none */
    this.heavies = !k.ranged && !k.prey; this.lastHeavy = false; this.stuck = 0; this.asked = -9; this.tellN = 0; this.edge = null;
    this.heavyTell = Math.max(1, Math.max(0, ...this.moves.filter((m) => !m.heavy && !m.minRange).map((m) => m.tell || 0)) + 0.35);
    const R = rng('look:' + o.id);
    if (o.own) o.own.attach(this, T);
    else if (GUESTS[o.kind]) GUESTS[o.kind].attach(this, T, o);
    else if (this.kind === 'wolf') {
      this.rig = buildWolf(o.fur ? o.fur : o.kind === 'alpha' ? { fur: 0x4c4a48, dark: 0x2a2928, eye: 0xe8c040 } : R.pick([{ fur: 0x77746e, dark: 0x4a4844 }, { fur: 0x6a665e, dark: 0x3e3c38 }, { fur: 0x8a857a, dark: 0x55524c }]));
      this.anim = new WolfAnim(this.rig, this.scale * R.range(0.95, 1.06), T);
    } else if (o.kind === 'boar') {
      this.rig = buildBoar(o.fur || R.pick([{}, { fur: 0x4a3a2c, dark: 0x2a2018 }, { fur: 0x463e36, dark: 0x27211c, crest: 0x1c1612 }]));
      this.anim = new WolfAnim(this.rig, this.scale * R.range(0.92, 1.04), T);
    } else if (o.kind === 'bear') {
      this.rig = buildBear(o.fur || R.pick(BEAR_LOOKS));
      this.anim = new BearAnim(this.rig, this.scale * R.range(0.97, 1.04), T);
    } else if (o.kind === 'stalker') {
      this.rig = buildStalker(); this.anim = new StalkerAnim(this.rig, this.scale, T, this);
    } else if (o.kind === 'troll') {
      this.rig = buildTroll(); this.anim = new TrollAnim(this.rig, T); this.mind = new TrollMind(this);
    } else if (o.kind === 'sentinel') {
      attachSentinel(this, T);
    } else if (o.kind === 'ember') {
      attachEmber(this, T);
    } else if (o.kind === 'mimic') {
      attachMimic(this, T, o, targetOf);
    } else if (o.kind === 'gargoyle') {
      attachGargoyle(this, T);
    } else if (o.kind === 'wisp') {
      attachWisp(this, T, o);
    } else if (o.kind === 'spider') {
      attachSpider(this, T, o);
    } else if (o.kind === 'goat') {
      attachGoat(this, T, o);
    } else if (o.kind === 'deer') {
      this.rig = buildDeer({ ...R.pick([{ fur: 0x8a623c, dark: 0x5a3e26 }, { fur: 0x94703f, dark: 0x60452a }, { fur: 0x7d5a38, dark: 0x4e3722 }]), antlers: !!o.antlers });
      this.anim = new WolfAnim(this.rig, this.scale * (o.antlers ? 1.08 : R.range(0.9, 0.98)), T); this.anim.post = deerPose;
    } else {
      const look = o.look ? o.look : o.kind === 'warden' ? WARDEN : o.kind === 'wraith' ? WRAITH : o.kind === 'dead' ? R.pick(UNCLEARED) : o.kind === 'chief' ? { ...BANDITS[2], armour: 0x5a2420, trim: 0x8a6a2a, bulk: 1.14 } : R.pick(BANDITS);
      const own = BODIES[o.kind], draft = own && own.build();   /* (Session 3832) */
      this.rig = draft ? draft : o.kind === 'dead' ? buildDead(deadOf(o)) : person(look, { who: this, old: o.kind === 'warden' || o.kind === 'wraith' }); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T, float: k.float });
      const w = o.kind === 'warden' ? 'greatclub' : o.kind === 'dead' ? 'rusty' : o.kind === 'archer' ? 'bow' : o.weapon || R.pick(['axe', 'sword', 'axe']);
      if (o.kind !== 'wraith') { this.anim.hold(draft ? this.rig.maul : o.kind === 'dead' ? deadBlade(o) : armOf(o, w), this.shielded ? shieldOf(o) : null); this.edge = EDGES[w] || null; }
      if (o.kind === 'warden') { this.rig.mesh.material.userData.glow.value.setRGB(0.011, 0.005, 0.001); this.anim.onStep = (i, p) => { if (this.ai !== 'idle') { say('boss_step', p, 0.8); const d = this.dist(G.player); if (d < 16) G.cam.shake(0.1 * (1 - d / 16)); G.fx?.dust(p, 3); } }; }
      if (draft) own.attach(this);
      if (o.kind === 'dead') this.rig.mesh.material.userData.glow.value.setRGB(0.012, 0.007, 0.002).multiplyScalar(o.glow ?? 1);   /* a row's own `glow`: where there is no light but it, all of it is a flat orange figure (world/valefour.js; Session 3565) */
      if (o.kind === 'dead') { deadLife(this, o); deadWays(this, o); }
    }
    if (o.kind === 'wraith') this.shroud = new Shroud(this.rig, { glow: 0x0b0c0f });
    /* a kind with a mind of its own (actors/duelist.js) is handed the body once, here, and the one way a foe finds its mark */
    if (k.mind) k.mind(this, targetOf, o);
    this.rig.root.visible = false; G.scene.add(this.rig.root); if (this.shroud) { this.shroud.mesh.visible = false; G.scene.add(this.shroud.mesh); }
    this.at = typeof o.at === 'function' ? o.at : null;
    if (G.grading) G.grading.put(this);
    if (this.route) { this.roam(); this.pos.set(this.home.x, Zones[this.zone].groundAt(this.home.x, this.home.z, this.homeY === undefined ? 1e9 : this.homeY + 1), this.home.z); this.yaw = this.home.yaw; }
  }
  /* a roaming pack's home moves with the hour, the same for everyone who asks and with nothing saved */
  roam() { const hr = G.sky ? G.sky.hour : S.w.hour || 0, dl = G.sky ? G.sky.dayLength : 2400, q = this.at ? this.at(this, hr, _roam, dl, targetOf(this)) /* a den's wolves: in it or out of it by the hour, each in a place of its own (world/woodden.js; Session 3522) */ : roamAt(this.route, hr, this.phase, _roam, dl); this.home.x = q.x + (this.at ? 0 : this.slot[0]); this.home.z = q.z + (this.at ? 0 : this.slot[1]); this.home.yaw = q.yaw; this.pace = q.pace; }
  dispose() { if (this.mind) this.mind.dispose(); super.dispose(); if (this.shroud) { this.shroud.mesh.parent?.remove(this.shroud.mesh); this.shroud.mesh.geometry.dispose(); } }
  /* one of a loose pack put where the hour has it: were that in a trunk, on a face or in water, it is set nearer the pack's
     middle, whose round was found clear of them (world/layout.js, `looseAt`; Session 3842) */
  setDown() {
    const Z = Zones[this.zone], x = this.home.x, z = this.home.z, m = roamAt(this.route, G.sky ? G.sky.hour : S.w.hour || 0, this.phase, _mid, G.sky ? G.sky.dayLength : 2400);
    for (let k = 1; k >= 0; k -= 0.25) { const px = m.x + (x - m.x) * k, pz = m.z + (z - m.z) * k, y = Z.ground(px, pz); this.pos.x = px; this.pos.z = pz; if (y > waterAt(px, pz) + 0.3 && !steepAt(Z, px, pz) && !Z.resolve(_s.set(px, y, pz), this.radius * 0.9, y, this.height)) return; }
  }
  distHome() { return Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z); }
  /* two may strike at once, or one where that one is a boss. With someone beside you (`G.ally`) that is two on each
     of you, counted among those going for the same mark; alone it is the count it always was */
  crowded() { const lim = this.boss ? 1 : 2; if (tokens.has(this)) return false; if (!G.ally && !(G.crown && G.crown.length) /* nor a soldier of the Crown afield (actors/crown.js) */) return tokens.size >= lim; const m = targetOf(this); let n = 0; for (const o of tokens) if (targetOf(o) === m) n++; return n >= lim; }
  /* and no two begin within `TURN` seconds of each other (Session 3529): of a pair one presses while the other waits its opening */
  token() { if (tokens.has(this)) return true; if (this.crowded()) return false; if (!this.boss && tokens.size && G.t - tokens.at < TURN) return false; tokens.add(this); tokens.at = G.t; return true; }
  release() { tokens.delete(this); }
  aggro(quiet, hand) {
    if (G.schools && G.schools.unseen(this)) return;   /* nothing rouses one that has lost you in shadow's dark (game/schools.js; its test links alone) */
    this.notice = 0; this.heardAt = null; if (G.gatecast && G.gatecast.hushed(this)) quiet = true;   /* its shout is not heard out of still air (game/gatecast.js; Session 3912) */
    /* game does not turn on you: it bolts, and the rest of the herd with it */
    if (this.k.prey) { if (this.dead || this.ai === 'flee') return; this.ai = 'flee'; this.aiT = 0; this.goal = null; if (!quiet) for (const o of G.foes) if (o !== this && o.type === this.type && o.zone === this.zone && this.dist(o) < 20) o.aggro(true); return; }
    if (this.ai === 'fight' || this.dead) return;
    /* one that has drawn off is not drawn back by a mark still standing where it could not be come at, nor before it
       is whole: an arrow from that place is not answered. A blow by hand is (`hand`) */
    if (this.off && !hand && (this.shy(targetOf(this)) || this.hp < this.hpMax)) return;
    this.off = false; this.lost = null; this.unbalk();
    this.ai = 'fight'; this.cool = this.woke ? 0.4 : this.k.idle === 'kneel' ? 1.5 : 0.7; this.woke = true; this.aiT = 0;
    if (this.k.voice) say(this.k.voice, this.pos, quiet ? 0.5 : 1); else if (!quiet) G.emit('roused', this);   /* a man with no cry of his own shouts (core/voicelist.js; Session 3935) */
    if (this.k.beast) this.k.beast.aggro(this, targetOf(this));
    if (this.boss) { G.boss = this; G.emit('boss', this); }
    if (!quiet) for (const o of G.foes) if (o !== this && !o.dead && o.zone === this.zone && o.ai !== 'fight' && !o.waits /* one who only looks on, for as long as the terms hold (world/fieldkeep.js, `boutAt`; Session 3875) */ && this.dist(o) < 15 && o.kind === this.kind) o.aggro(true);
  }
  onHurt(from, def, kx, kz) { super.onHurt(from, def, kx, kz); this.hpShown = G.t; this.hate = from; this.hateT = G.t; if (this.mode === 'hurt') this.release(); this.aggro(false, !(def.shot || def.spell || def.word)); if (this.k.cry) say(this.k.cry, this.pos, 0.7); if (this.k.hurt) this.k.hurt(this, from, def); /* a kind that takes a blow its own way (actors/stalker.js) */ }
  onStagger(dur) { super.onStagger(dur); this.release(); this.riposted = false; this.hpShown = G.t; }
  onParried(by) { super.onParried(by); this.release(); this.hpShown = G.t; this.cool = 0.6; }
  onDie(from, kx, kz) {
    this.release(); super.onDie(from, kx, kz); this.deadT = 0; if (G.boss === this) G.boss = null;
    /* one of the herd dropping sends the rest off, as one of them hurt does */
    if (this.k.prey) for (const o of G.foes) if (o !== this && o.type === this.type && o.zone === this.zone && this.dist(o) < 20) o.aggro(true);
    const R = rng('drop:' + this.id + ':' + S.w.day), k = this.k;
    /* what it carried falls round it and lies there (game/drops.js; his note of 17 Dec 2026): the same rolls as ever, off
       the same stream, but nothing goes to your pack until you walk to it */
    const gold = k.gold && k.gold[1] ? R.int(k.gold[0], k.gold[1]) : 0, loot = [];
    for (const [id, p, n] of k.loot || []) if (R.chance(id === 'draught' ? draughtChance(this, p) : p)) loot.push([id, n || 1]);
    const more = (this.lead ? spoils(this, R, loot) : 0) + (G.grading && this.team === 'foe' ? G.grading.pay(this, loot) : 0);
    this.fellT = G.t; this.gave = loot.some((q) => q[0] === 'draught');
    { const arm = carriedBy(this, S.w.day); if (arm) loot.push([arm, 1]); }   /* now and then a piece of what they fought with, by their grade and never over your level (Session 3950) */
    if (TROPHY[this.type] && !this.row.noTrophy) loot.push([TROPHY[this.type], 1]);   /* a unique creature's one thing of its own, every time (game/loot.js; Session 3433): after every roll, so no roll moves. A row may say it leaves none (the sword school's first two; Session 4207) */
    if (gold + more || loot.length) G.emit('spill', 'foe:' + this.id + ':' + S.w.day, { x: this.pos.x, y: this.pos.y, z: this.pos.z, zone: this.zone, gold: gold + more, loot, wait: 0.25 + (this.holds || 0) /* seconds it is kept back, for one who is not down at once: it lies in the world's rows already (Session 3832) */ });
    if (this.unique) S.w.dead[this.id] = true;
    say(k.dies || (this.kind === 'wolf' ? 'wolf_yelp' : this.kind === 'deer' ? 'deer_bleat' : this.boss ? 'boss_roar' : this.bloodless ? 'undead_groan' : 'death'), this.pos);
    if (this.boss && !this.mind) { G.emit('banner', 'The Keeper is Down', 'The way to the ring is open'); G.hitstop = 0.5; G.cam.shake(0.8); } else if (this.boss) G.hitstop = 0.5;
  }
  onLand(sp) {
    if (this.dead || this.team !== 'foe') return;
    const Z = Zones[this.zone];
    if (this.pos.y < this.waterY - 1 && (Z.open || Z.water) && Z.ground(this.pos.x, this.pos.z) < this.waterY - BRINK.deep) { if (sp > 3) say('step_water', this.pos, clamp(sp / 12, 0.4, 1)); return; }
    if (Z.tide && Z.tide.soft(this, sp)) return;   /* and a flooded room's, where there is enough of it for the fall */
    if (sp > 9) { say('body_land', this.pos, clamp(sp / 20, 0.4, 1)); G.fx?.dust(this.pos, 8); }
    const n = this.ai === 'return' ? 0 : Math.round(landing(sp)); if (n < 1) return;
    this.hp -= n; this.fellFor = n; this.hpShown = G.t; G.fx?.number(this.centre(_a), n, 'hit'); G.emit('fell', this, n);
    if (this.hp <= 0) this.onDie(this.hate && G.t - this.hateT < BRINK.mine ? this.hate : this, 0, 0);
  }
  /* asked before it is moved: a step of its own over a drop that would hurt it is turned along the edge, or not taken; nor,
     coming down off a low step, does it carry on over the next edge (`firm`: where it last stood, for as long as it is in
     the air of its own doing). A crack narrower than `crack` is walked across, as it always was */
  brink(dt) {
    this.atEdge = false; const p = this.pos, v = this.vel, B = BRINK;
    if (this.mode !== 'move' || (this.ai === 'return' && this.homeUnder()) || this.team !== 'foe' || v.y > 0 || (!this.grounded && !this.firm)) { this.firm = null; return; }
    if (this.grounded && Zones[this.zone].groundAt(p.x, p.z, p.y) > p.y - 0.6) { const o = this.firm || (this.firm = { x: 0, y: 0, z: 0 }); o.x = p.x; o.y = p.y; o.z = p.z; }
    if (!this.firm) return;
    const y = this.firm.y, on = (vx, vz) => {
      const s = Math.hypot(vx, vz); if (s < 1e-4) return true; const at = (k) => this.deep(p.x + vx / s * k, p.z + vz / s * k, y), step = s * dt;
      return !(at(step) && (s < 1 || at(step + B.crack))) && !(at(B.ahead) && at(B.ahead + B.crack));
    };
    if (on(v.x, v.z)) return; this.atEdge = true; this.edgeAt = G.t;
    if (on(v.x, 0)) v.z = 0; else if (on(0, v.z)) v.x = 0; else v.x = v.z = 0;
  }
  /* and once it has been: one that is over the drop all the same, and not by a blow or a leap (the edge's own stone put it
     out, or another's shoulder), is set back where it stood */
  regain() {
    const o = this.firm, p = this.pos, v = this.vel; if (!o || this.grounded || !this.deep(p.x, p.z, o.y)) return;
    const l = Math.hypot(v.x, v.z); if (Math.hypot(o.x - p.x, o.z - p.z) > 1.5 || (l >= 1 && !this.deep(p.x + v.x / l * BRINK.crack, p.z + v.z / l * BRINK.crack, o.y))) return;
    p.set(o.x, o.y, o.z); v.set(0, 0, 0); this.grounded = true; this.airT = 0; this.atEdge = true;
  }
  homeUnder() { return Zones[this.zone].groundAt(this.home.x, this.home.z, this.homeY === undefined ? 1e9 : this.homeY + 1) < this.pos.y - BRINK.drop; }
  deep(x, z, y) { const Z = Zones[this.zone], g = Z.groundAt(x, z, y); return g <= y - BRINK.drop && !(Z.open && waterAt(x, z) > g + BRINK.deep); }
  quake(def) {
    const a = this.anim, hit = a.blade && a.blade(_a, _a) ? _a : _a.set(this.pos.x + this.fx * 3, this.pos.y, this.pos.z + this.fz * 3);
    const y = Zones[this.zone].groundAt(hit.x, hit.z, this.pos.y + 1);
    G.fx?.ring(hit.x, y, hit.z, def.quake, def.ring || 0xffa050, 0.55); say('boss_slam', hit); G.cam.shake(0.55);
    const n = blast(this, hit.x, hit.z, def.quake, QUAKE); if (this.act) this.act.waved = n > 0;
  }
  // an arrow at where its mark stands as the string is let go: one that keeps moving is missed, one that stands is not
  /* an ember leaves the hand that threw it, and is aimed `lead` of the way to where a mark that keeps its pace will be */
  shoot(tg, df) {
    if (!tg) return; const from = this.anim.hand(df.ember ? 1 : -1, new V3()), to = tg.centre(new V3());
    if (df.lead) { const t = from.distanceTo(to) / df.speed * df.lead; to.x += tg.vel.x * t; to.z += tg.vel.z * t; }
    Shots.loose(this, from, Shots.aim(from, to, df.speed, new V3(), df.fall ?? Shots.FALL), df, 1); say(df.ember ? df.sfx : 'bow_loose', this.pos, 0.8);
  }
  /* begin a blow at a mark d away: its pace, how long a heavy one is held, how far its step in carries. The one way a
     foe begins a blow, so that a check throws one exactly as the foe would (Session 3202) */
  begin(mv, tg, d) {
    const a = this.startMove(mv); a.rate = this.rate; this.vel.x *= 0.3; this.vel.z *= 0.3; if (mv.shot) say(mv.wind || 'bow_draw', this.pos, 0.9);
    /* a heavy blow is told by its length: the wind-up creeps through its last tenth of a second, before the step
       in, for as long as makes it up, and never less than a quarter second over the blow's own */
    this.lastHeavy = !!mv.heavy;
    if (mv.heavy) { const th = Math.min(mv.lunge ? mv.lunge[0] : mv.hit[0], mv.hit[0]) - 0.02, ta = Math.max(0, th - 0.12), more = Math.max(0.25, this.heavyTell - mv.tell); a.hold = [ta, th, (th - ta) / (th - ta + more)]; }
    if (mv.lunge) { const room = d - tg.radius - this.radius - (mv.reach ? mv.reach * 0.45 : 0.75 * this.scale); a.lungeK = clamp(room / (mv.lunge[2] * this.scale), 0.12, 1); }
    /* a run that goes through its mark and `past` it is made at the run's own pace, however near the mark stood */
    if (mv.past) a.lungeK = 1;
    return a;
  }
  pickMove(d, tg) {
    if (this.mind) return this.mind.pick(d, tg); /* a troll chooses for itself (actors/troll.js) */
    /* its longest reach: its last blow touched nothing with its way shut, the mark stands where it stood and the way
       is shut still; or it has pressed on something solid a while. And it has a blow that reaches from where it stands */
    const st = this.stood;
    if (this.balk > BALK.soon || (this.whiffs && st && Math.hypot(tg.pos.x - st.x, tg.pos.z - st.z) < BALK.stood && this.shut(tg))) { const far = this.reaching(d, tg); if (far) return far; }
    const run = this.type === 'warden' && chainPick(this, d, tg); if (run) return run;   /* (Session 3807) */
    /* a kind with a mind of its own orders its own blows (the bear, actors/bear.js) */
    if (this.k.beast) return this.k.beast.pick(this, d, tg);
    const R = rng('ai:' + this.id + ':' + this.swingN), reach = d - tg.radius;
    /* heavy or not is a roll on the foe and the blow's count, never two running: the same fight goes the same way */
    const heavy = this.heavies && !this.lastHeavy && rng('heavy:' + this.id + ':' + this.swingN).chance(HEAVY);
    const near = this.moves.filter((m) => reach <= m.range * 0.94 && d >= (m.minRange || 0)), own = near.filter((m) => !!m.heavy === heavy);
    /* a heavy roll with no heavy blow in reach holds an ordinary one deeper. An ordinary roll with only a heavy one
       in reach strikes nothing, and the foe closes; if it has stood so, asking every frame, for most of a second it
       strikes with what it has */
    if (G.t - this.asked > 0.2) this.stuck = 0; this.asked = G.t;
    if (near.length && !own.length && !heavy) { if (!this.stuck) this.stuck = G.t; } else this.stuck = 0;
    const from = own.length ? own : heavy || (this.stuck && G.t - this.stuck > 0.7) ? near : own;
    if (!from.length) return null;
    const c = from.filter((m) => m !== this.last), m = c.length ? R.pick(c) : from[0];
    this.stuck = 0;
    return heavy && !m.heavy ? heavyOf(m) : m;
  }
  /* the blow in hand told: motes along the weapon's edge, or at a beast's jaw. Cosmetic, so by the frame */
  tell(a, dt) {
    const c = a.def.heavy ? RED : GOLD, glow = G.fx.glow, it = this.anim.item;
    this.tellN += dt * 150; const n = Math.floor(this.tellN); this.tellN -= n;
    if (it && this.edge) {
      it.updateWorldMatrix(true, false);
      for (const e of this.edge) for (let i = 0; i < n; i++) { const u = Math.random(); _a.set(e[0] + (e[3] - e[0]) * u, e[1] + (e[4] - e[1]) * u, e[2] + (e[5] - e[2]) * u).applyMatrix4(it.matrixWorld); glow.emit(_a.x, _a.y, _a.z, 0, 0, 0, 0.1, e[6] * this.scale, c[0], c[1], c[2], 1); }
    } else if (this.k.tellAt === 'hand') {
      const h = this.anim.hand(1, _b);
      for (let i = 0; i < n; i++) glow.emit(h.x + (Math.random() - 0.5) * 0.2, h.y + (Math.random() - 0.5) * 0.2, h.z + (Math.random() - 0.5) * 0.2, 0, 0, 0, 0.1, 0.12, c[0], c[1], c[2], 1);
    } else if (this.anim.head) {
      const h = this.anim.head(_b), sc = this.scale;
      for (let i = 0; i < n; i++) { const u = 0.08 + Math.random() * 0.26; glow.emit(h.x + this.fx * u * sc, h.y - (0.02 + u * 0.22) * sc, h.z + this.fz * u * sc, 0, 0, 0, 0.1, 0.13 * sc, c[0], c[1], c[2], 1); }
    }
  }
  steer(tx, tz, sp, dt, face = true) {
    const dx = tx - this.pos.x, dz = tz - this.pos.z, l = Math.hypot(dx, dz) || 1;
    this.vel.x = damp(this.vel.x, dx / l * sp, 8, dt); this.vel.z = damp(this.vel.z, dz / l * sp, 8, dt);
    if (face && l > 0.3) this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), this.turn, dt);
    return l;
  }
  update(dt) {
    const p = G.player;
    /* a pack that roams goes its round whether or not anyone is near: one out of everyone's sight, and in no fight, is
       simply put where the hour has it, whole again, so that it is met where it would have walked to */
    if (this.route && !this.dead) { this.roam(); if (this.ai !== 'fight' && (this.zone !== G.zone || this.dist(p) >= 120)) { if (this.ai !== 'idle' || this.hp < this.hpMax) this.reset(); else { this.pos.x = this.home.x; this.pos.z = this.home.z; if (this.looseN) this.setDown(); this.pos.y = Zones[this.zone].groundAt(this.pos.x, this.pos.z, this.homeY === undefined ? 1e9 : this.homeY + 1); this.yaw = this.home.yaw; } } }
    const dp = this.dist(p), live = this.zone === G.zone && !this.gone && (dp < 120 || this.ai === 'fight');
    this.rig.root.visible = live; if (this.shroud) this.shroud.mesh.visible = live; if (!live) { if (this.ai === 'fight' && this.zone !== G.zone) this.reset(); return; }
    if (this.mind) this.mind.update(dt, this.dead ? null : targetOf(this));
    if (this.dead) {
      this.u += dt; this.deadT += dt; this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt); this.physics(dt); this.tickBody(dt);
      if (this.deadT > 16) { this.sink += dt * 0.22; if (this.sink > 1.2) this.gone = true; }
      this.pose(dt, null); return;
    }
    const tg = targetOf(this), d = tg ? this.dist(tg) : 1e9, k = this.k;
    this.cool -= dt; this.aiT += dt; this.block = false;
    if (k.parked && this.ai === 'fight') { parking(this, tg, d, dt, k.parked); if (pressed(this, k.parked)) this.cool = Math.min(this.cool, 0); }   /* a kind whose row alone gives it the rule against one who only clicks (actors/clearing.js; Session 3596) */
    if (k.think && k.think(this, dt, tg, d)) { /* a kind with a mind of its own has done its thinking (actors/sentinel.js) */ }
    else if (this.mode === 'hurt' || this.mode === 'stagger') {
      this.mt -= dt; this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt);
      if (this.mt <= 0) { this.mode = 'move'; this.riposted = false; this.cool = Math.max(this.cool, 0.3); }
    } else if (this.act) {
      const a = this.act, df = a.def;
      const t0 = df.hit ? df.hit[0] : df.loose;
      if (tg && a.t < t0 - 0.1) this.yaw = dampAngle(this.yaw, this.yawTo(tg), this.turn * (a.t < t0 - 0.32 ? 1 : 0.35), dt);
      if (a.hold) a.rate = this.rate * (a.t >= a.hold[0] && a.t < a.hold[1] ? a.hold[2] : 1);
      /* a run that goes `past` its mark: it is over that many metres beyond the mark, wherever the mark has gone since
         the line was set, and the rest of the run's stretch is skipped. A mark that keeps ahead of it is run after
         for the whole stretch */
      if (df.past && a.t >= df.lunge[0] && a.t < df.lunge[1]) {
        a.ran = (a.ran || 0) + Math.hypot(this.vel.x, this.vel.z) * dt;
        if (a.gone === undefined && tg && (tg.pos.x - this.pos.x) * this.fx + (tg.pos.z - this.pos.z) * this.fz < 0) a.gone = a.ran;
        if (a.gone !== undefined && a.ran - a.gone >= df.past) a.t = df.lunge[1];
      }
      if (k.acting) k.acting(this, a, dt, tg); /* a kind with blows of its own sees to each frame of one (actors/stalker.js) */
      const alive = this.runMove(dt);
      if (df.loose && !a.fired && a.t >= df.loose) { a.fired = true; this.shoot(tg, df); }
      if (df.quake && !a.quaked && a.t >= df.hit[1]) { a.quaked = true; this.quake(df); }
      if (!alive) { this.release(); const R = rng('gap:' + this.id + ':' + this.swingN); this.cool = R.range(k.gap[0], k.gap[1]) * (df.gapK || 1) * (this.rate > 1 ? 0.7 : 1); this.last = df.of || df; this.mode = 'move'; this.swung(a, tg); if (k.beast) k.beast.after(this, a, tg); }
    } else if (this.ai === 'idle') {
      const hid = !!(tg && tg.sneak);
      if (this.notice >= SNEAK.look && this.heardAt) this.peer(dt); else this.idle(dt);
      if (tg && d < this.sight && !hid) {
        /* one who stands: as it always was, to the letter (the glimpse and its clock are this branch's alone) */
        this.seeT -= dt;
        if (this.seeT <= 0) { this.seeT = 0.25; const cone = (this.fx * (tg.pos.x - this.pos.x) + this.fz * (tg.pos.z - this.pos.z)) / (d || 1); this.sees = (d < 5 || cone > 0.1 || k.idle !== 'wander' || tg.sprinting) && Zones[this.zone].sight(this.pos.x, this.pos.y + this.height * 0.8, this.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z); }
        if (this.sees) this.aggro(); else this.forget(dt);
      } else if (tg && d < this.sight) {
        /* one who is crouched: a glimpse of its own, and a standing body's old glimpse is let go */
        this.sees = false; this.spyT -= dt;
        if (this.spyT <= 0) { this.spyT = 0.25; this.spied = this.spots(tg, d); this.hears = !(G.gatecast && G.gatecast.hushed(tg)) && d < (tg.mode === 'roll' ? SNEAK.roll : Math.hypot(tg.vel.x, tg.vel.z) > 0.5 ? SNEAK.hear : SNEAK.still) * (this.ear || 1) * (tg.quiet || 1) /* (a warm cloak of hush: game/state.js, `wardOn`; Session 3640) */ /* one asleep has only its ears, and they are sharper (world/woodden.js; Session 3522) */; this.creep(tg, d); }
        if (this.spied || this.hears) {
          const byEye = this.spied ? 1 / (SNEAK.quick + (SNEAK.slow - SNEAK.quick) * sat(d / (this.sight * SNEAK.sight * hides(tg)))) : 0;
          this.notice += dt * Math.max(byEye, this.hears ? 1 / SNEAK.heard : 0);
          this.heardAt = this.heardAt || { x: 0, z: 0 }; this.heardAt.x = tg.pos.x; this.heardAt.z = tg.pos.z;
          if (this.notice >= SNEAK.look) this.woke = true;
          if (this.notice >= 1) this.aggro();
        } else this.forget(dt);
      } else this.forget(dt);
    } else if (this.ai === 'flee') {
      /* away from what frightened it, as fast as it goes, until it is well clear or has run a while; then it walks home */
      if (!tg || d > 60 || this.aiT > 9) this.ai = 'return';
      else this.steer(this.pos.x + (this.pos.x - tg.pos.x) / (d || 1) * 8, this.pos.z + (this.pos.z - tg.pos.z) / (d || 1) * 8, k.run, dt);
    } else if (this.ai === 'return') {
      /* one that drew off stands at home, turned to its mark and mending, for as long as the mark keeps the place it
         could not be come at; and it neither settles nor comes again before it is whole. Once the mark has left that
         place it comes again from wherever it is, as one still in the fight would */
      const shy = this.shy(tg), whole = !this.off || this.hp >= this.hpMax; let l = this.distHome();
      const hv = this.band && Zones[this.zone].via ? Zones[this.zone].via(this.pos, this.home, this) : null;   /* one of a band is given its way home (actors/band.js; Session 3510) */
      if (hv) this.steer(hv.x, hv.z, k.walk * 1.7, dt); else if (l >= 1.2 || !shy) l = this.steer(this.home.x, this.home.z, k.walk * 1.7, dt);
      else { this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt); this.yaw = dampAngle(this.yaw, this.yawTo(tg), this.turn, dt); }
      this.hp = Math.min(this.hpMax, this.hp + this.hpMax * (this.off ? BALK.mend : 0.25) * dt);
      if (this.off && !shy && whole && tg && d < this.sight * 2.8) this.aggro(true);
      else if (l < 1.2) { if (!shy && whole) { this.ai = 'idle'; this.off = false; this.yaw = this.home.yaw; this.woke = false; } }
      else if (tg && !shy && whole && d < this.sight * 0.55 && this.distHome() < this.leash * 0.5 && (!tg.sneak || this.spots(tg, d))) this.aggro(true);
    } else if (!tg || this.distHome() > this.leash || d > this.sight * 2.8) { this.ai = 'return'; this.release(); if (G.boss === this) G.boss = null; }
    else if (k.fights && k.fights(this, dt, tg, d)) { /* a kind that fights its own way has seen to itself this frame (actors/stalker.js) */ }
    else {
      /* where something it cannot cross lies between them, its zone names the way round, and it walks that, striking nothing, until the way is straight */
      const via = (Zones[this.zone].rime ? Zones[this.zone].rime.way(this, tg) : null) /* the ice at The Spring's edge (game/rimewall.js; Session 4065) */ || (this.deck && this.deck.way && this.grounded && !k.ranged ? this.deck.way.round(this, tg, this.wayTo || (this.wayTo = new V3())) : null) /* on a deck, whoever it is and whatever stands there (world/deckway.js; Session 3938) */ || (Zones[this.zone].via && !(d < (k.overs || 0)) /* one who strikes over what is between them, from this near (world/fieldkeep.js; Session 3925) */ ? Zones[this.zone].via(this.pos, tg.pos, this) : null);
      const want = via ? Math.atan2(this.pos.x - via.x, this.pos.z - via.z) : this.yawTo(tg), off = Math.abs(angDelta(this.yaw, want));
      this.yaw = dampAngle(this.yaw, want, this.turn, dt);
      /* one who shoots looks, four times a second, whether there is a clear line to its mark */
      const rg = k.ranged; if (rg) { this.seeT -= dt; if (this.seeT <= 0) { this.seeT = 0.25; this.clear = Zones[this.zone].sight(this.pos.x, this.pos.y + 1.45, this.pos.z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z); } }
      /* it cannot come at its mark, and nothing it has reaches: it draws off */
      if (this.balked) this.drawOff(tg);
      const mv = !via && !this.balked && this.ai === 'fight' && this.cool <= 0 && !tg.floored /* one a blow has thrown down is let up first (FELL, actors/player.js) */ && off < 0.55 && this.aiT > 0.3 && (!rg || this.clear) ? this.pickMove(d, tg) : null;
      if (this.ai !== 'fight') { this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt); }
      else if (mv && this.token()) this.begin(mv, tg, d);
      else {
        // close in; or, waiting a turn, hold off and circle
        const wait = this.cool > 0 || this.crowded(), ring = rg ? rg.ring : (wait ? this.keep + 1.1 : this.moves[0].range * 0.8) + tg.radius;
        /* one who shoots holds its ground at range, closes only for a clear line, and gives ground to a blade */
        const f = via ? 1 : rg ? (!this.clear || d > (rg.far || ring + 6) ? 1 : d < rg.shy ? -1 : 0) : d > ring + 0.5 ? 1 : d < ring - 0.7 ? -0.7 : 0; let sp = via ? (via.run ? k.run /* a way that is run (world/greywatch.js; Session 3510) */ : k.fight) : f > 0 && k.hurry && G.t - this.hurryT < HURRY.secs ? k.hurry : d > ring + 5 ? k.run : k.fight * (f < 0 ? (rg && rg.back) || 0.8 : 1); if (k.beast && k.beast.pace && !via) sp = k.beast.pace(this, sp, f, d); /* a beast that says how fast it comes on (actors/bear.js; Session 3442) */
        this.strafeT -= dt; if (this.strafeT <= 0) { this.strafeT = 1.5 + this.turns() * 2.5; this.strafe = -this.strafe; }
        const sd = !via && wait && d < ring + 3 ? this.strafe * 0.75 : 0, fx = -Math.sin(want), fz = -Math.cos(want);
        /* the clock of a way shut: it runs while it tries to come nearer, something solid stands half a metre on toward
           its mark, and it has not made a metre from where the clock began. A comrade in the way does not count */
        /* and an edge has a clock of its own (BRINK), which pacing along it does not start again: it runs for one lately held
           at a drop, or whose mark is that far under it and near, until it has found a way a metre down */
        if (!via && (G.t - this.edgeAt < 1 || (d < BRINK.under && tg.grounded && tg.pos.y < this.pos.y - BRINK.drop)) && !(this.edgeY - this.pos.y > 1)) { if (!this.edgeT) this.edgeY = this.pos.y; this.edgeT += dt; if (this.edgeT >= BALK.clock) this.balked = true; } else { this.edgeT = 0; this.edgeY = this.pos.y; }
        if (f > 0) {
          const o = this.pin;
          if (!o || Math.hypot(this.pos.x - o.x, this.pos.z - o.z) > BALK.room) { this.pin = { x: this.pos.x, z: this.pos.z }; this.balk = 0; }
          else if (Zones[this.zone].resolve(_a.set(this.pos.x + fx * 0.5, this.pos.y, this.pos.z + fz * 0.5), this.radius * 0.9, this.pos.y, this.height)) { this.balk += dt; if (this.balk >= BALK.clock) this.balked = true; }
        }
        let vx = (fx * f + fz * -sd) * sp, vz = (fz * f + fx * sd) * sp;
        if (this.posted && rg && !(this.homeY !== undefined && this.pos.y < this.homeY - 2) /* one knocked down off it has no post to keep (Session 3653) */) vx = vz = 0;   /* it neither closes for a line nor gives ground: under its post, or behind the post's own stone, is out of its bow */
        for (const o of G.foes) { if (o === this || o.dead || o.zone !== this.zone) continue; const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz), rr = this.radius + o.radius + 0.5; if (od < rr && od > 0.01) { vx += ox / od * (rr - od) * 5; vz += oz / od * (rr - od) * 5; } }
        this.vel.x = damp(this.vel.x, vx, 7, dt); this.vel.z = damp(this.vel.z, vz, 7, dt);
        /* a shield is raised while waiting a turn up close, and all the way in against a drawn bow: it stays up most of a
           second after the string is let go, which is longer than the arrow is in the air */
        if (tg.drawing) { this.wary = G.t; if (d > HURRY.far) this.hurryT = G.t; }
        this.block = this.shielded && !(this.broke > G.t) /* a shield soldier's guard, broken, stays down a while */ && off < 0.6 && ((wait && d < 5.5) || (G.t - this.wary < 0.8 && d < 34) || (!!this.wall && d < WALL.near) /* a shield soldier's is up all the way in (actors/deadways.js) */);
      }
      if (this.boss && !this.mind && this.rate === 1 && this.hp < this.hpMax * 0.5) { this.rate = 1.16; this.rig.mesh.material.userData.glow.value.setRGB(0.05, 0.017, 0.003); say('boss_roar', this.pos); G.cam.shake(0.5); G.emit('banner', '', 'The script along its arms begins to burn'); }
    }
    if (k.beast) k.beast.tick(this, dt, tg, d);
    this.brink(dt);
    if (this.corner) footing(this, dt);   /* one who keeps a post does not step off it (actors/cornered.js; Session 3666) */
    this.physics(dt); this.regain(); this.tickBody(dt);
    this.pose(dt, tg);
    const act = this.act; if (act && act.def.hit && G.fx) { const s = toHit(act, this.rate); if (s <= TELL && s > -0.04) this.tell(act, dt); }
    /* an ember is seen to kindle in the hand through the whole of the throw's wind-up: that, and its sound, are its tell */
    if (act && act.def.ember && !act.fired && G.fx) G.fx.mote(this.anim.hand(1, _a), act.def.color, 0.15 + 0.5 * clamp(act.t / act.def.loose, 0, 1));
  }
  idle(dt) {
    const k = this.k;
    /* on the move with its pack: at the pack's pace in its own place, and quicker when it has fallen behind. At rest it
       does as its kind does about a home that stands still */
    if (this.route && (this.pace || this.distHome() > 7)) {
      const l = this.distHome();
      if (l > 0.8) this.steer(this.home.x, this.home.z, l > 4 ? k.walk * 1.3 : Math.max(this.pace, 0.5), dt); else { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); }
      this.goal = null; return;
    }
    if (k.idle === 'wander' && !this.stay /* one set on a post stands at it (Session 3402) */ && !this.asleep /* nor does one asleep in its den walk (Session 3522) */) {
      this.goalT -= dt;
      if (this.goalT <= 0) { const T = this.turns; this.goalT = 3 + T() * 7; const a = T() * TAU, r = T() * (this.row.strays || 6) /* how far one wanders from its place, where its row says (Session 3792) */; this.goal = T() < 0.6 ? { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r } : null; }
      if (this.goal && this.steer(this.goal.x, this.goal.z, k.walk, dt) < 0.6) this.goal = null;
      if (!this.goal) { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); }
    } else { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); this.yaw = dampAngle(this.yaw, this.home.yaw, 3, dt); }
  }
  pose(dt, tg) {
    const s = this.st, fight = this.ai === 'fight';
    s.x = this.pos.x; s.y = this.pos.y - this.sink; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.vy = this.vel.y; s.zone = this.zone;
    s.mode = this.dead ? 'dead' : this.mode === 'stagger' || (this.k.idle === 'kneel' && this.ai === 'idle' && !this.woke) ? 'stagger' : 'move';
    s.u = this.u; s.armed = fight || this.boss || !!this.act; s.block = this.block; s.action = this.act; s.fall = this.fallDir; s.gesture = null; s.alert = fight || this.ai === 'flee';
    s.look = tg && fight ? tg.headPos(_a) : this.gaze || null;   /* (`gaze`: what one on the bottom looks up at; Session 3619) */
    /* a shot is pointed up or down at its mark until it is loosed; game puts its head down when it stands easy */
    s.aim = this.act && this.act.def.shot && !this.act.fired && tg ? Math.atan2(tg.pos.y + tg.height * 0.6 - this.pos.y - (this.k.float || 0) - 1.43 * this.scale, Math.max(this.dist(tg), 0.5)) : null;
    s.graze = !!(this.k.prey || this.k.roots) && this.ai === 'idle' && !this.goal; s.open = G.t < this.reelT; s.sleep = this.asleep ? 1 - 0.6 * (this.stir || 0) : 0;   /* lying up in its den, and how deep (world/woodden.js; Session 3522) */
    this.anim.update(dt, s);
    /* its strands follow the bones as they now lie, and rest on the floor under it once it has fallen */
    if (this.shroud) { this.shroud.floor = this.pos.y; this.shroud.update(dt, G.t, fromEye(this.pos)); }
  }
  // back to where it started, whole
  /* a blow that touched its mark, or whose wave through the floor struck it, shows the mark can be come at, and every
     clock running on that mark starts again: a crowd under a wall that lands one blow in four seconds is still a
     fight. One that touched nothing, with something solid between it and the mark, while the mark stood where it
     stood at the last such blow is counted. A shot is neither, and nor is a miss on open floor */
  swung(a, tg) {
    if (a.hit.size || a.waved) { for (const o of G.foes) if (o.ai === 'fight' && o.zone === this.zone && (o === this || targetOf(o) === tg)) o.unbalk(); return; }
    if (a.def.shot || !tg || !this.shut(tg)) return;
    const s = this.stood;
    if (s && Math.hypot(tg.pos.x - s.x, tg.pos.z - s.z) < BALK.stood) this.whiffs++; else { this.stood = { x: tg.pos.x, z: tg.pos.z }; this.whiffs = 1; }
    if (this.whiffs >= BALK.blows) this.balked = true;
  }
  /* does it know of this body: is it fighting it, or running from it (game/combat.js asks, for a blow from hiding) */
  /* one that is fighting the one beside you knows of you both: its back is not a blow from hiding */
  knows(a) { if (this.ai !== 'fight' && this.ai !== 'flee') return false; const t = targetOf(this); return t === a || (!!t && (t === G.ally || t.team === 'ally' /* a soldier of the Crown (actors/crown.js) */)); }
  /* is a crouched mark in this one's sight: near enough for the light it stands in, before it, and its chest in a clear line */
  spots(tg, d, cone = (this.fx * (tg.pos.x - this.pos.x) + this.fz * (tg.pos.z - this.pos.z)) / (d || 1)) {
    return d < this.sight * SNEAK.sight * hides(tg) * (SNEAK.dark + (1 - SNEAK.dark) * lightAt(tg)) && cone > SNEAK.cone
      && Zones[this.zone].sight(this.pos.x, this.pos.y + this.height * 0.8, this.pos.z, tg.pos.x, tg.pos.y + SNEAK.body, tg.pos.z);
  }
  /* a quarter second of one crouched and moving close by this one, and not noticed by it (CREEP) */
  creep(tg, d) {
    const m = Math.min(Math.hypot(tg.vel.x, tg.vel.z) * 0.25, CREEP.most - this.crept);
    if (m < 0.1 || this.spied || this.hears || d >= this.sight * SNEAK.sight || !Zones[this.zone].sight(this.pos.x, this.pos.y + this.height * 0.8, this.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z)) return;
    this.crept += m; G.emit('crept', tg, m, this);
  }
  /* one that has half noticed something: it turns to where it last had it, and with more of it walks there. With
     nothing more to go on it forgets, and goes home as one that had drawn off does */
  peer(dt) {
    const o = this.heardAt, dx = o.x - this.pos.x, dz = o.z - this.pos.z, l = Math.hypot(dx, dz);
    if (this.notice >= SNEAK.seek && l > 1.2 && this.distHome() < this.leash * 0.5) this.steer(o.x, o.z, this.k.walk, dt);
    else { this.vel.x = damp(this.vel.x, 0, 8, dt); this.vel.z = damp(this.vel.z, 0, 8, dt); if (l > 0.3) this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), this.turn, dt); }
  }
  forget(dt) {
    if (this.notice <= 0) return;
    this.notice = Math.max(0, this.notice - dt / SNEAK.lose);
    if (this.notice <= 0) { this.heardAt = null; if (this.ai === 'idle' && this.distHome() > 1.2) this.ai = 'return'; else if (this.ai === 'idle') this.woke = false; }
  }
  unbalk() { this.balk = 0; this.edgeT = 0; this.edgeY = this.pos.y; this.edgeAt = -9; this.whiffs = 0; this.pin = null; this.stood = null; this.balked = false; }
  /* something solid stands between it and its mark: a body of its width cannot go straight there */
  shut(tg) {
    const Z = Zones[this.zone], dx = tg.pos.x - this.pos.x, dz = tg.pos.z - this.pos.z, d = Math.hypot(dx, dz), to = d - tg.radius;
    for (let at = 0.5; at < to; at += 0.5) if (Z.resolve(_s.set(this.pos.x + dx / d * at, this.pos.y, this.pos.z + dz / d * at), this.radius * 0.9, this.pos.y, this.height)) return true;
    return false;
  }
  /* its longest reach from where it stands: a blow whose wave through the floor covers the gap with its step stopped */
  reaching(d, tg) { return this.moves.find((m) => m.quake && d - tg.radius <= BALK.blade * this.scale + m.quake * 0.9) || null; }
  /* it gives the fight up and goes home, remembering where its mark stood */
  drawOff(tg) { this.lost = { x: tg.pos.x, y: tg.pos.y, z: tg.pos.z }; this.off = true; this.unbalk(); this.ai = 'return'; this.release(); if (G.boss === this) G.boss = null; }
  shy(tg) {
    const o = this.lost; if (!o) return false;
    if (tg && Math.hypot(tg.pos.x - o.x, tg.pos.z - o.z) < BALK.left && Math.abs(tg.pos.y - o.y) < 1.5) return true;
    this.lost = null; return false;
  }
  reset() { if (this.mind) this.mind.reset(); this.unbalk(); this.lost = null; this.off = false; this.release(); this.arrows = 0; this.lastHeavy = false; this.wary = -9; this.hurryT = -9; this.notice = 0; this.heardAt = null; this.spied = false; this.hears = false; this.spyT = 0; this.crept = 0; this.ai = 'idle'; this.act = null; this.mode = 'move'; this.hp = this.hpMax; this.post = 0; this.pos.set(this.home.x, Zones[this.zone].groundAt(this.home.x, this.home.z, this.homeY === undefined ? 1e9 : this.homeY), this.home.z); this.yaw = this.home.yaw; this.vel.set(0, 0, 0); this.woke = false; this.rate = 1; this.hate = null; this.mark = null; if (G.boss === this) G.boss = null; if (this.anim.started !== undefined) this.anim.started = false; }
}

/* What keeps the two places that had nothing to fight (backlog 1.14, owed to this lane since Sessions 3417 and 3440;
   Session 3504). Every place and number is a first guess.
   The hermit's garden: three boars that have come in by the breach and root in his beds, the list's "a herb patch that
   something guards". Each stands in the garden's own frame (`hermitAt`): the old one in the aisle between the four beds,
   one on the open grass before the cell, one inside the breach. The first carries what a pack's leader does (`SPOILS`).
   The windmill: three outlaws. An archer keeps the stage (the gallery, 4.2 m up) on the doors' side of the gap, over the
   cart track, and stays on it (a row's `post`): reaching him is the place's own way up, the fallen sail and the jump.
   Two stand at the foot before the ground door, the first with a shield and the band's purse */
export const GARDEN_FOES = [[-3, -2.5, 1.9], [3.6, 2.6, -0.9], [-10, 2.6, 2.6]];
export const MILL_FOES = { archer: [22, 0.85], foot: [[14, 8.5], [-22, 10.5]] };
export function gardenFoes() { return GARDEN_FOES.map((q, i) => { const [x, z] = hermitAt(q[0], q[1]); return { id: 'hermit:' + i, kind: 'boar', x, z, yaw: HERMITAGE.yaw + q[2], lead: !i }; }); }
export function millFoes() {
  const A = MILL_FOES, r = MILL.r0 + (MILL.r1 - MILL.r0) * MILL.floor / MILL.h, [ax, az] = millRound(A.archer[0], r + A.archer[1]), out = (x, z) => Math.atan2(-(x - MILL.x), -(z - MILL.z));
  const T = [{ id: 'mill:0', kind: 'archer', x: ax, z: az, yaw: out(ax, az), stay: true, post: true }];
  A.foot.forEach((q, i) => { const [x, z] = millRound(q[0], q[1]); T.push({ id: 'mill:' + (i + 1), kind: 'bandit', x, z, yaw: out(x, z), shield: !i, weapon: !i ? 'sword' : undefined, lead: !i }); });
  return T;
}
/* And the two after them (backlog 1.14, owed since Sessions 3505 and 3506; Session 3550). First guesses again.
   The woodcutters' clearing: three wolves that have taken the camp for the winter. One lies at the cold hearth before
   the lean-to, watching the track, with a pack leader's spoils; one lies in the corner the thrown oak's trunk makes with
   its root plate, 14 m behind the first and of its group (`gangs`, 16 m); one lies behind the charcoal mound and is
   the first to come, from 22 m, at anyone on the track. All three are on the near side of the trunk: two set behind
   it could not come round it and gave the fight up (`BALK`). The landing and its chest are 75 m off, out of their sight.
   The quarry: three outlaws who hold the pit as a place to shoot down into. Two archers keep the first bench, 4 m
   over the floor, one at the head of the haul road on the north side and one on the south side, and stay on it (a
   row's `post`): each is walked to, by the haul road and round the back, past the jump to the chest. One with a shield
   and the band's purse stands on the floor by the crane. Each place is in the quarry's own frame (`quarryAt`) */
export const WOODCUT_FOES = [[41.5, 354.5, -1.5], [39, 368, -0.9], [72.5, 373.6, 0.3]];
export const QUARRY_FOES = { bench: [[24, 15], [18, -15]], floor: [14, 1] };
export function woodcutFoes() { return WOODCUT_FOES.map((q, i) => ({ id: 'woodcut:' + i, kind: 'wolf', x: q[0], z: q[1], yaw: q[2], lead: !i, stay: true })); }
export function quarryFoes() {
  const A = QUARRY_FOES, [mx, mz] = quarryAt(-QUARRY.apron, 0), out = (x, z) => Math.atan2(-(mx - x), -(mz - z));
  const T = A.bench.map((q, i) => { const [x, z] = quarryAt(q[0], q[1]); return { id: 'quarry:' + i, kind: 'archer', x, z, yaw: out(x, z), stay: true, post: true }; });
  const [x, z] = quarryAt(A.floor[0], A.floor[1]); T.push({ id: 'quarry:2', kind: 'bandit', x, z, yaw: out(x, z), shield: true, weapon: 'sword', lead: true, stay: true });
  return T;
}
/* And the two after those (backlog 1.14, owed since Sessions 3608 and 3631; Session 3634). First guesses again.
   The war engine: three outlaws who have made a watch post of it. An archer stands on the throwing arm
   itself, over the axle six metres up, and stays there (a row's `post`): the arm is the way to him and to the chest past
   him, and he looks down it. (Stood in the box by the chest he saw nobody: its sides and the arm hid all the ground.) One
   with a shield and the band's purse stands beside the arm, half way along it, and one with an axe by the far frame. They
   see less far than an outlaw does (`sight`): nobody has come here in years.
   The columns: four wolves at rest on the low pavement round the stand, two on each side of the way
   to its stair, and slow to notice (`sight`): one who comes within ten metres rouses a pair, and one who goes crouched up the middle
   rouses neither. None can follow up the stair. Each place is in
   the engine's or the stand's own frame */
export const ENGINE_FOES = { arm: [-0.6, 0], foot: [[-5.5, 3.6, 'sword'], [3.4, -5.4, 'axe']], sight: 15 };
export const COLUMN_FOES = [[9.2, 10, 0.5], [8.5, -9.8, -0.6], [-4, 12.3, 0.7], [-6.5, -10.5, 0.2]], COLUMN_SIGHT = 10;
export function engineFoes() {
  const A = ENGINE_FOES, [x0, z0] = engineAt(ENGINE.from.u, ENGINE.from.v), out = (x, z) => Math.atan2(-(x0 - x), -(z0 - z)), [ax, az] = engineAt(...A.arm);
  const T = [{ id: 'engine:0', kind: 'archer', x: ax, z: az, y: Zones.vale.groundAt(ax, az, 1e9), yaw: out(ax, az), sight: A.sight, stay: true, post: true }];
  A.foot.forEach(([u, v, weapon], i) => { const [x, z] = engineAt(u, v); T.push({ id: 'engine:' + (i + 1), kind: 'bandit', x, z, yaw: out(x, z), shield: !i, weapon, sight: A.sight, lead: !i, stay: true }); });
  return T;
}
export function columnFoes() { return COLUMN_FOES.map(([u, v, t], i) => { const [x, z] = columnsAt(u, v), [ox, oz] = columnsAt(u * 2, v * 2); return { id: 'columns:' + i, kind: 'wolf', x, z, yaw: Math.atan2(-(ox - x), -(oz - z)) + t, sight: COLUMN_SIGHT, lead: !i, stay: true }; }); }
/* where the jump `flask` stands its wolf: open, level grass thirty metres west of the wayshrine (Session 3447) */
export const FLASK_MEN = [[-24, -10.5], [-26.5, -7.5], [-27.5, -12]].map(([x, z]) => [SITES.shrine.x + x, SITES.shrine.z + z]);
// ---- who lairs where. Ids are place and index, so a save can name the ones that stay dead.
/* before a region is gone into (core/idle.js, `COMING`; Session 3880): the shapes that take long to work out, in pieces, and then each of its enemies made once
   and put away, as a rest does with them all, so that what they are drawn from has been worked out when they are made to stay (a troll's shape is a fifth of a second) */
COMING.push(function* beasts() {
  for (const o of table()) {
    if (S.w.dead[o.id]) continue;
    if (o.kind === 'troll') yield* trollAhead(); else if (o.kind === 'dead') yield* deadAhead(o); else if (GUESTS[o.kind] && GUESTS[o.kind].ahead) yield* GUESTS[o.kind].ahead(); else if (BODIES[o.kind] && BODIES[o.kind].ahead) yield* BODIES[o.kind].ahead(); else if (o.kind === 'bear') yield* bearAhead(); else if (o.kind === 'spider') { yield* spiderAhead({ seed: 'spider-look:' + o.id }); yield; }
    new Foe(o).dispose(); yield;
  }
});
function table() {
  const d = SITES.den, r = SITES.ruin, T = [];
  /* only the loaded region's are made (Session 3334): a body's ground is the loaded land's, and one made for another
     region would stand at that land's height. Any region but the vale names its own in its definition (`foes`) */
  /* a region's roaming packs come last, here and in the vale, so that those who were here before them keep their order */
  if (G.region !== 'vale') { for (const o of REGIONS[G.region].foes || []) T.push({ ...o, zone: o.zone || G.region /* one of a room of the region's keeps its room (world/gate2.js; Session 3437) */ }); T.push(...packRows(G.region)); T.push(...duelRows(G.region, S.w.day)) /* the Duelists who wait here today (actors/duelist.js; Session 3423) */; T.push(...wildRows(G.region, G.sky ? G.sky.hour : S.w.hour || 0)) /* by night, the stalker in tonight's stretch of the Deepwood (world/wild.js; Session 3434) */; T.push(...spiderRows(G.region)) /* the spiders at their nests (world/nests.js; Session 3449) */; if (flag('spider')) T.push({ id: 'spider:0', kind: 'spider', zone: 'deepwood', x: SPIDER_AT.x, z: SPIDER_AT.z, yaw: SPIDER_AT.yaw }) /* and one in the open, on its jump-in alone */; T.push(...moreRows(G.region)); return T; }
  [[168, -34], [175, -25]].forEach((q, i) => T.push({ id: 'road:' + i, kind: 'wolf', x: q[0], z: q[1] }));
  [[-7, -8], [6, -10], [-3, -15], [10, -5]].forEach((q, i) => T.push({ id: 'den:' + i, kind: 'wolf', x: d.x + q[0], z: d.z + q[1] }));
  T.push({ id: 'alpha', kind: 'alpha', x: d.x + 1, z: d.z - 5, yaw: Math.PI });
  /* the third of the four stands back with a bow (1.6) */
  [[-4, 11], [3, 12.5], [-7, 4], [9, 5]].forEach((q, i) => T.push({ id: 'ruin:' + i, kind: i === 2 ? 'archer' : 'bandit', x: r.x + q[0], z: r.z + q[1], shield: i === 3, weapon: i === 3 ? 'sword' : undefined }));
  [[0, 0], [5, -4], [-4, -6]].forEach((q, i) => T.push({ id: 'deer:' + i, kind: 'deer', x: SITES.glade.x + q[0], z: SITES.glade.z + q[1], antlers: !i }));
  /* two boars rooting between the glade and the den, inside the wood's ring (1.11), in the most open ground of that part
     of the wood: no trunk, bush or rock within 2.6 m of the line from 28 m east-north-east to either (Session 3227; they
     stood among the oaks 23 m south-east of here, and the jump to them opened on a trunk with one boar behind it). Each
     stands broadside to the way in from the east, so the first look at them is their length, the crest and the tusks
     (Session 3266), not a rump */
  [[-79.7, 1, 2.6], [-76.2, -5, -0.55]].forEach((q, i) => T.push({ id: 'boar:' + i, kind: 'boar', x: d.x + q[0], z: d.z + q[1], yaw: q[2] }));
  /* the boars of the hollow, the cave over the bay: a sow and two young before its mouth, the old boar in its chamber (world/hollow.js; Session 3391) */
  T.push(...hollowFoes());
  T.push({ id: 'ruin:chief', kind: 'chief', x: r.x + 0.5, z: r.z + 2.5, yaw: Math.PI, weapon: 'sword' });
  /* (each where the way through the great hall passes since Session 3446: the passage, the ledge, the descent's first landing, the floor, the climb's first landing, the great viaduct, the spire's base, the north-west tower and the apron; q[2] is the height) */
  /* (in twos and threes since Session 3529, each a group that comes as one: the second of the passage stands with the first; the floor's with a new one before the Wraith at the climb's foot; the viaduct's by the Wraith of the tower at the climb's head; the spire's with the one on the north-west tower. The landings' two each have a new one beside them, `GATE_FOES`) */
  [[-3.5, -44], [1, -47.5], [-48, -62, -16], [3, -158.5, -46], [47.5, -191, -31], [40, -100.5, 12], [-35, -150.5, 26], [-38, -153, 26], [5.5, -186]].forEach((q, i) => T.push({ id: 'hall:' + i, kind: 'dead', zone: 'gate', x: q[0], z: q[1], y: q[2] || 0, yaw: Math.PI + (i % 2 ? 0.5 : -0.4) }));
  /* two Wraiths in the nave's middle, off the line down it and apart from the Uncleared round them (1.11) */
  [[14, -164, 0.3, -46], [45, -103, -0.3, 12]].forEach((q, i) => T.push({ id: 'wraith:' + i, kind: 'wraith', zone: 'gate', x: q[0], z: q[1], y: q[3], yaw: Math.PI + q[2] }));
  T.push({ id: 'warden', kind: 'warden', zone: 'gate', x: 0, z: HALL.wardenZ, y: 0, yaw: Math.PI });
  T.push(...GATE_FOES);   /* the dead and the Wraiths off the way through the great hall (world/oldgate.js; Session 3446) */
  /* the crypt's own (docs/story/the-crypt.md): half the health and half the harm of the nave's, and each down for good
     (`unique`), so that one who dies there wakes to the rooms they cleared. The first kneels beyond the low wall; the
     other two are let in when it has fallen, and come down the last stair together (game/play.js) */
  CRYPT.dead.forEach((q, i) => { if ((i !== 1 && i !== 2) || S.w.dead['crypt:0']) T.push({ id: 'crypt:' + i, kind: 'dead', zone: 'crypt', x: q[0], z: q[1], yaw: Math.PI, hp: 31, power: 5.5, unique: true, ...q[2] }); });
  /* the duelist, on its jump-in alone until Michael has fought it and said where it lives (Session 3401) */
  if (flag('duelist')) T.push(duelistRow());
  /* and the Duelists who wait in the vale today, by each place's roll for the day (actors/duelist.js; Session 3423) */
  T.push(...duelRows('vale', S.w.day));
  /* the gargoyle, asleep on its court's gate, on its jump-in alone (Session 3410; 3424) */
  if (flag('gargoyle')) T.push(gargoyleRow());
  // what the door lets out once the ring is opened
  if (flag('torn')) [[150, -118], [124, -206], [94, -296], [70, -350]].forEach((q, i) => T.push({ id: 'torn:' + i, kind: 'dead', x: q[0], z: q[1] }));
  /* the Clearing Light, on the keeper's ground and on its jump-in alone (Session 3399). It looks north, at one who
     stands with the ring at their back: seen from there it hangs against the dark of the nave, and not against the
     lit script of the end wall, where it was lost */
  for (const k in GUESTS) if (GUESTS[k].flag && flag(GUESTS[k].flag)) T.push(GUESTS[k].row());   /* the giant, the Faolchú, the creature of ice, the Sky Leviathan */
  if (flag('sentinel')) T.push({ id: 'sentinel:0', kind: 'sentinel', zone: 'gate', x: 0, z: HALL.wardenZ + 4, y: 0, yaw: 0 });
  /* the fire elemental, on a stone floor of its own and on its jump-in alone (Session 3412; actors/ember.js lays the floor) */
  if (flag('ember')) T.push(emberRow());
  /* the mimic, one of three chests in a cellar put up for its jump-in alone (Session 3411; actors/mimic.js) */
  if (flag('mimic')) T.push(mimicRow());
  /* and in the world: the one or two of the caves' and the nave's suspect places that hold one in this telling (game/mimics.js; Session 3435) */
  T.push(...mimicRows('vale'));
  /* the bear, shown on its jump-in alone until it is placed (1.14; Session 3356) */
  /* the jump `flask` (Session 3447): one wolf thirty metres from the wayshrine, which has not seen you */
  if (flag('school_field')) T.push(...G.schoolsOf.rows());   /* the schools' practice field, on its test links alone (game/schoolfield.js) */
  if (flag('flask_men')) FLASK_MEN.forEach(([x, z], i) => T.push({ id: 'flask:' + [3, 4, 12][i] /* (ids whose rolls leave one Healing Draught between the three, whoever falls first; `draughtChance`) */, kind: 'bandit', x, z, yaw: -Math.PI / 2, hp: 24, stay: true }));
  if (flag('bear')) T.push({ id: 'bear:0', kind: 'bear', x: SITES.bear.x, z: SITES.bear.z, yaw: SITES.bear.yaw });
  /* the quilled stalker, on its jump-in alone (Session 3406) */
  if (flag('stalker')) T.push({ id: 'stalker:0', kind: 'stalker', x: STALKER_AT.x, z: STALKER_AT.z, yaw: STALKER_AT.yaw });
  /* the cave troll, on its jump-in alone (Session 3400) */
  /* two outlaws to fight in the new figure, on its jump-in alone (Session 3536; actors/people.js) */
  T.push(...fightRows());
  T.push(...deadRows());   /* the dead stood up to be looked at, on their two links (Session 3636) */
  if (flag('troll')) T.push({ id: 'troll:0', kind: 'troll', x: SITES.troll.x, z: SITES.troll.z, yaw: SITES.troll.yaw });
  /* the outlaws who keep the burnt farmstead in the south-west (1.14; Session 3382; world/farmstead.js) */
  T.push(...farmFoes());
  T.push(...packRows('vale'));
  /* two boars by the broken aqueduct's fallen pier (world/aqueduct.js; Session 3384), after the packs so that everyone
     who was here before them keeps their order */
  AQUEDUCT.boars.forEach((q, i) => { const [x, z] = aqueductAt(q[0], q[1]); T.push({ id: 'aqueduct:' + i, kind: 'boar', x, z, yaw: q[2] }); });
  /* the four goats on the old road's pasture, 58 m over the bay (actors/goat.js; Session 3452) */
  T.push(...goatRows());
  /* the boars in the hermit's garden and the outlaws at the old windmill (Session 3504), before those the hour brings */
  T.push(...gardenFoes(), ...millFoes());
  /* and the wolves in the woodcutters' clearing and the outlaws in the quarry (Session 3550), after them */
  T.push(...woodcutFoes(), ...quarryFoes());
  /* and after them, what lives in the vale's four newest places (world/valefour.js; Session 3565) */
  T.push(...fourFoes());
  /* and after them the war engine's outlaws and the columns' wolves (Session 3634) */
  T.push(...engineFoes(), ...columnFoes());
  /* and after them the round tower's outlaws (world/towerstage.js; Session 3653) */
  T.push(...stageFoes());
  /* and after them the three who wait behind the broken caravan's wagons (the same file; Session 3694) */
  T.push(...caravanFoes());
  /* and after them the old mine head's outlaws, who are out until somebody climbs it, and the wolves that go up and down by the rockfall (world/fieldkeep.js; Sessions 3742 and 3743) */
  T.push(...mineFoes(), ...fileFoes());
  /* and after them the crannog's outlaws, the tithe barn's five and the bear under the hunting lodge (the same file; Session 3841) */
  T.push(...crannogFoes(), ...barnFoes(), ...denFoes());
  T.push(...boutFoes());   /* and after them the three who hold bouts at the old tiltyard (the same file; Session 3875) */
  T.push(...scaffoldFoes(), ...holdFoes());   /* and after them the unfinished keep's outlaws and the cliff stair's (the same file; Session 4038) */
  /* and after them the chapel's: its grave robbers by day, its dead by night (world/chapelkeep.js; Session 3590) */
  T.push(...chapelFoes(G.sky ? G.sky.hour : S.w.hour || 0));
  /* and after them, so that nobody's place in the table moves at dusk: the two that keep the foot of the hilltop shrine by
     night, and are gone by day (world/shrine.js; Session 3381) */
  T.push(...shrineFoes(G.sky ? G.sky.hour : S.w.hour || 0));
  /* and after them, so that nobody's place in the table moves: the barrow's Uncleared, and by night its two Wraiths
     (world/barrow.js; Session 3389) */
  T.push(...barrowFoes(G.sky ? G.sky.hour : S.w.hour || 0));
  /* and after them, so that nobody's place in the table moves: by night, the old theatre's audience (world/towerstage.js; Session 3666) */
  T.push(...theatreFoes(G.sky ? G.sky.hour : S.w.hour || 0));
  /* and last, so that nobody's place in the table moves on the day one falls or another comes: the bears on their rounds
     in the vale's two far woods (world/wild.js; Session 3434) */
  T.push(...wildRows('vale', G.sky ? G.sky.hour : S.w.hour || 0));
  T.push(...moreRows('vale'));
  return T;
}
// everyone back at their posts; or, with `add`, only those the world has newly let in
export function spawnFoes(add) {
  if (!add) {
    for (const f of G.foes) { f.release(); f.dispose(); const i = G.actors.indexOf(f); if (i >= 0) G.actors.splice(i, 1); }
    G.foes.length = 0; tokens.clear(); G.boss = null;
  }
  const rows = gangs(keep(table()), G.region, (o) => !!KINDS[o.kind].prey);
  for (const o of G.grading ? G.grading.thin(rows) : rows /* those who stand together answer for each other (actors/band.js; Session 3529) */) {
    if (S.w.dead[o.id] || (add && G.foes.some((f) => f.id === o.id))) continue;
    const f = new Foe(o); G.foes.push(f); G.actors.push(f);
  }
  if (G.player && !add) G.player.target = null;
  /* whoever walks beside you is set at your side again when these are (actors/ally.js, which listens: it is built on this file) */
  G.emit('foes', !!add);
}
