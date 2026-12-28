/* global THREE */
// Who stands in the world for the second act's first road (Session 3930; game/act-two.js is its rule, game/act-two-talk.js its words):
// Lord Caldric in the high seat of the Keep's great hall, from the hour he has sent for you, and the places the compass points at.
// The hall is world/ironhaven-rooms-hall.js, and he is stood by numbers read off it (`highSeat` there), as world/act-one-people.js does,
// for nothing outside Ironhaven may import a piece of it (world/far.js). His two guards are the hall's own, at the foot of the dais
// (world/ironhaven-roomfolk-cast.js, `post2` and `post3`).
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { acting, markAt, wireAct } from '../game/act-one.js';
import { UNDER, row, tick, Two } from '../game/act-two.js';
import { lordSpeaks } from '../game/act-two-talk.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { Talk, stage } from '../game/quests.js';
import { Folk, LOOKS } from '../actors/folk.js';
import { GLOWS } from './cavedark.js';
import { REST } from './ironhaven-roomfolk-poses.js';

const V3 = THREE.Vector3, _h = new V3();
/* sixty or so, and used to being obeyed: iron-grey, shaven, a heavy jaw and a thin mouth; a dark long coat with a fur collar and one line
   of gold. No crown, and nobody's face */
LOOKS.act_caldric = { fair: 0.3, faceSeed: 40, skin: 0xc2977a, hair: 0x8a8882, hairStyle: 'short', tunic: 0x1b2230, dress: 0x1b2230, sleeve: 0x151a25, trousers: 0x1b2230, boots: 0x1a1310, leather: 0x2a1c12, trim: 0x8f7030, mantle: 0x2a221e, skirt: 'long', bulk: 1.12, shoulders: 1.1 };
LINE_MOOD.act_caldric = { '*': 'dour', come: 'heed', question: 'firm', four: 'firm', yes: 'wry', house: 'calm', thanks: 'wry' };

/* the high seat: the cushion's top is `h` over the block he has his feet on */
export const SEAT = { room: 'iron-keep', x: 0, y: 0.78, z: -9.86, yaw: Math.PI, h: 0.535 };
const DOOR = { keep: [0, -433.95], vault: [-400, 60] };

/* the light on him: what the two stands of candles either side of him would lay on a face, from before him and to his left, for the hall's own
   candles are laid on its stone alone (world/ironhaven-rooms-hall-light.js) */
const CANDLES = { zone: SEAT.room, x: -2.3, y: 2.5, z: -7.2, glow: true, r: 0.42, reach: 9, color: [1.0, 0.74, 0.46] };
let lord = null, lift = 0;
/* sat well back, a hand on each arm of the chair; as he comes to a point the right one turns over */
const enthroned = (P, A, e, h, hy) => {
  const y = REST.chair(P, A, e, h, hy), b = Math.sin(A.t * 1.1) * 0.006;
  A.f0.set(0.17, 0.085, -0.56); A.f1.set(-0.16, 0.085, -0.47); P.lean = -0.07 * e + b; P.head = 0.02 + b; P.rw = P.lw = e;
  P.rh.set(0.43 - 0.1 * lift, 0.825 + 0.2 * lift, -0.3 - 0.1 * lift); P.rd.set(-0.15 - 0.5 * lift, 0.25 * lift - 0.1, -1); P.lh.set(-0.43, 0.825, -0.27);
  return y;
};
const MAKES = { question: 1, four: 1, other: 1, house: 1 };   /* (the lines he makes a point in) */
function make() {
  const f = new Folk('act_caldric', { x: SEAT.x, z: SEAT.z, yaw: SEAT.yaw, name: 'Lord Caldric', title: 'Lord of Ironhaven' }); f.zone = SEAT.room; f.pos.y = SEAT.y; f.apart = true; G.folk.push(f); G.actors.push(f);
  const rest = { kind: 'sit', k: 1, h: SEAT.h, pose: enthroned, feet: 0 };
  f.sits = (dt, d) => {
    const s = f.st, p = G.player; f.rig.root.visible = d < 130; if (d >= 130) return; f.pos.set(SEAT.x, SEAT.y, SEAT.z); f.vel.set(0, 0, 0); f.yaw = SEAT.yaw;
    const mine = Talk.id === 'act_caldric' && MAKES[Talk.nid], k = mine ? Math.max(0, Math.sin(G.t * 0.9)) : 0; lift += (k - lift) * (1 - Math.exp(-3 * dt));
    s.x = SEAT.x; s.y = SEAT.y; s.z = SEAT.z; s.yaw = SEAT.yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null; s.gesture = null; s.look = d < 14 && !p.dead ? p.headPos(_h) : null; s.rest = rest; f.anim.update(dt, s);
  };
  return f;
}

/* ---- where to point. Down through the Vault, the next place on its one way, by how far one is (world/ironhaven-vault-plan.js, `T`, for each) */
const QUAY = { x: 5.2, z: -57.2 }, WELL = { x: -9, z: 103.2 }, BAR = { x: -4.8, z: 53.25 }, STAIR = { x: -18, z: 57 }, GREAT = { x: -5.6, z: -60.6 }, POOL = { x: 26, z: 25 }, GATE = { x: 48.4, z: 25 };
function under({ x, y, z }) {
  if (flag('vault_deep')) return S.w.dead['vault:ice'] ? GATE : POOL;      /* the last pool is drained: what is in it, and then the gate */
  if (y > 61.5) return GREAT;                                          /* the far stair, the bridge, and the bell at its end */
  if (y > 56 && z > 54.5) return BAR;                                  /* the gallery over the well, and the bar on its door */
  if (y > 56 && z > 40) return STAIR;
  return y > 56 && z < -50 ? QUAY : WELL;                              /* the first bell; and from there down and across to the second, which carries you up */
}
const door = (id, [x, z]) => { const at = () => { const r = G.rooms && G.rooms[id]; return r && r.door; }; return { zone: 'ironhaven', get x() { const d = at(); return d ? d.x : x; }, get z() { const d = at(); return d ? d.z : z; } }; };
markAt('act_under', door('iron-vault', DOOR.vault), 'iron-vault', () => { const q = under(G.player.pos); return q === GATE ? q : { ...q, on: 'way', words: 'The way down' }; });
markAt('act_caldric', door('iron-keep', DOOR.keep), 'iron-keep', () => SEAT);

wireAct({ two: { row, below: Two.below, tick() {
  const on = acting() && stage(UNDER) >= 30; if (on && !lord) lord = make();
  if (lord) { lord.zone = on ? SEAT.room : ''; lord.mute = !on || !lordSpeaks(); const i = GLOWS.indexOf(CANDLES); if (on && i < 0) GLOWS.push(CANDLES); else if (!on && i >= 0) GLOWS.splice(i, 1); }
  tick();
} } });
