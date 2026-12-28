/* global THREE */
// The men of a raider who has come for you (Session 3911; world/searaid.js says when each of them does what), on her test links and nowhere else. Until she is near they are
// the drawn crew of world/seaships-crew.js; then these ten and their captain stand in their places, and are enemies like any other: each is a body with a mind that is
// asked before the ordinary one (`think`).
//   A man is given one thing to do (`job`): `post`, where he stands on his own planks, with `hands` for what he is at there; a shot, told him by the raid (`shoot`); and once
// the two ships are side by side, `cross`: he goes to the rail, leaps for yours, hangs from it, comes up over it, and drops to your deck. For a second and more he has no hand
// free, and any blow that lands on him then sends him into the water between the hulls. On the same planks as whoever he is after, he fights as an outlaw does.
import { G, say } from '../game/ctx.js';
import { KINDS } from '../actors/foes.js';
import { MOVES } from '../game/moves.js';
import { Shots } from '../game/shots.js';
import { HumanAnim } from '../actors/anim.js';
import { heldItem } from '../actors/rig.js';
import { dressed, LOOKS } from './ironhaven-folk-body.js';
import { SHIP, half, railY } from './ship.js';
import { clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
/* a raider's shot: an archer's, a quarter slower to loose and with twice the reach. The last of its wind-up has a light on the arrow's head */
const LONG = 1.25;
export const SHOT = { ...MOVES.f_shoot, name: 'raid_shot', keys: MOVES.f_shoot.keys.map((q) => [q[0] * LONG, ...q.slice(1)]), dur: 1.75 * LONG, loose: 1.05 * LONG, tell: 0.95, speed: 30, fall: 9, range: 110, minRange: 0, dmg: 0.8 };
if (Array.isArray(MOVES.f_shoot.left) && Array.isArray(MOVES.f_shoot.left[0])) SHOT.left = MOVES.f_shoot.left.map((q) => [q[0] * LONG, ...q.slice(1)]);
const AXE = [[0, -0.23, -0.59, 0, -0.23, -0.77, 0.085], [0, -0.1, -0.6, 0, -0.1, -0.76, 0.075]];
LOOKS.reavercaptain = { ...LOOKS.reaver4, tunic: 0x4a1613, bald: false, hairStyle: 'long', wear: { shawl: 0x8b8a88, sash: 0x8b8a88 }, bulk: 1.28, shoulders: 1.2 };

/* metres and seconds, first guesses. `over`: the leap, the pull up, the drop; `hang`: how far under the top of your rail his feet are as he catches it */
export const CROSS = { leap: 0.55, pull: 1.05, drop: 0.24, down: 0.95, hang: 1.72, in: 0.8, free: 0.62 /* of the pull: after it he has a leg over, and a blow only hurts him */ };
export const HANDS = {
  haul(P, t) { const a = Math.sin(t * 2.9) * 0.5 + 0.5; P.rw = P.lw = 1; P.rh.set(0.08, 1.02 + 0.12 * a, -0.62 + 0.34 * a); P.lh.set(-0.08, 1.08 - 0.1 * a, -0.28 - 0.34 * a); P.rd.set(-0.2, 0.2, -1); P.lean = 0.02 - 0.24 * a; P.crouch = 0.16; P.twist = 0.16 * (a - 0.5); P.head = 0.16; },
  oar(P, t) { const k = Math.sin(t * 0.5) * 0.06; P.rw = 1; P.rh.set(0.32 + k, 1.06, -0.2); P.rd.set(0, 0.2, -1); P.lw = 0.8; P.lh.set(0.12 + k, 1.08, -0.28); P.lean = 0.08; P.head = 0.05; },
  fist(P, t) { const k = Math.max(0, Math.sin(t * 6)); P.rw = 1; P.rh.set(0.26, 1.66 + 0.28 * k, -0.2); P.rd.set(0, 1, -0.2); P.lean = 0.08 + 0.05 * k; P.head = 0.1; },
  /* the iron swung back over the shoulder, and sent: `u` 0 to 1, gone from the hand at 0.7 */
  iron(P, t, u) { const back = smooth(0, 0.45, u) * (1 - smooth(0.6, 0.72, u)), out = smooth(0.62, 0.74, u) * (1 - smooth(0.85, 1, u)); P.rw = 1; P.rh.set(0.3, 1.45 + 0.2 * back, 0.34 * back - 0.62 * out - 0.1); P.rd.set(0, 0.25 - 0.3 * out, -1); P.lw = 0.9; P.lh.set(-0.24, 1.35, -0.5 + 0.4 * out); P.twist = -0.6 * back + 0.4 * out; P.lean = -0.1 * back + 0.26 * out; },
  /* knelt, with the hands behind the head */
  beaten(P) { P.rw = P.lw = 1; P.rh.set(0.16, 1.56, 0.08); P.lh.set(-0.16, 1.56, 0.08); P.rd.set(-1, 0.2, 0.2); P.head = -0.35; P.lean = 0.12; P.crouch = 0.5; },
};

/* from one of your decks to another by her own stairs, or he would press at the break under your feet. Answers whether that is what he is at */
function climbs(f, dt, p, S) {
  if (!S.steps || !p.grounded) return false; const a = S.deck.local(f.pos, _a), x = a.x, y = a.y, z = a.z, h = S.deck.local(p.pos, _b).y; if (Math.abs(h - y) < 0.5 || h > 6) return false; let best = null, bd = 1e9;
  for (const [sx, z0, z1, y0, y1] of S.steps) {
    const up = h > y, k = Math.sign(z1 - z0), on = Math.abs(x - sx) < 0.75 && (z - z0) * k > -0.2 && (z1 - z) * k > -0.2 && y > y0 - 0.2; if (up ? y1 < y + 0.3 : y0 > y - 0.3) continue;
    const at = up ? z0 - k * 0.35 : z1 + k * 0.35, to = up ? z1 + k * 0.7 : z0 - k * 0.7, d = Math.hypot(x - sx, z - at), go = on || (Math.abs(x - sx) < 0.4 && d < 0.6); if ((go ? 0 : d) < bd) { bd = go ? 0 : d; best = [sx, go ? to : at]; }
  }
  if (!best) return false; S.deck.world(best[0], y, best[1], _a); f.steer(_a.x, _a.z, f.k.run * 0.8, dt); return true;
}

const REAVER = {
  ...KINDS.bandit, hp: 56, power: 10, posture: 45, armor: 0.08, walk: 1.6, run: 4.4, fight: 2.3, sight: 600, leash: 1e9, gap: [0.9, 1.9], gold: [6, 16], loot: [['bread', 0.3], ['draught', 0.22], ['arrow', 0.5, 4]], idle: 'stand', name: 'Raider',
  attach(f, T) {
    const o = f.row; f.rig = dressed(f.id, o.look).rig; f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.bow = !!o.bow; f.job = 'post'; f.doing = null; f.farLock = true; f.anim.hold(heldItem(f.bow ? 'roguebow' : 'rogueaxe'), null); f.edge = f.bow ? null : AXE;
    /* what his hands are at is put in as his pose is handed over; and in a crossing the body is where the crossing has it, whatever a step would do */
    const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { const c = f.cross; if (!f.dead && c && c.at !== 'go') { s.mode = 'air'; s.armed = false; s.gesture = c.at === 'pull' ? 'mantle' : null; s.u = c.at === 'pull' ? c.t / CROSS.pull : 0; s.reach = c.at === 'pull' ? c.top - s.y : 0; s.vy = c.vy || 0; } else if (f.doing && !f.act && !f.dead && f.mode === 'move') { s.gesture = f.doing; s.armed = false; } return up(dt, s); };
    const step = f.physics.bind(f); f.physics = (dt) => { if (f.cross && f.cross.at !== 'go' && !f.dead) carry(f, dt); else step(dt); };
    /* his arrow goes up and comes down on you, over the rail between: `mark` is where on you it is meant for (searaid.js, `volleys`) */
    const loose = f.shoot.bind(f); f.shoot = (tg, df) => { if (df !== SHOT || !tg) return loose(tg, df); const h = f.anim.hand(-1, new V3()), m = f.mark || [0, 1.1, 0]; Shots.loose(f, h, Shots.aim(h, new V3(tg.pos.x + m[0], tg.pos.y + m[1], tg.pos.z + m[2]), df.speed, new V3(), df.fall), df, 1); say('bow_loose', f.pos, 0.8); };
    /* a blow while he hangs there, and he is in the water */
    const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { hurt(from, def, kx, kz); if (f.cross && f.cross.at === 'pull' && f.cross.t < CROSS.pull * CROSS.free && !f.dead) { f.hp = 0; f.onDie(from, kx, kz); } };
  },
  think(f, dt, tg) {
    const R = f.raid; if (!R) return true; if (f.cross && f.cross.at !== 'go') { f.mode = 'move'; f.act = null; return true; }
    if (f.act) { if (f.act.def === SHOT && !f.act.fired && f.act.t > SHOT.loose - 0.45 && G.fx && !G.noDraw) G.fx.mote(f.anim.hand(-1, _a), [1.4, 0.9, 0.35], 0.2 + 0.4 * smooth(SHOT.loose - 0.45, SHOT.loose, f.act.t)); return false; }
    if (f.mode === 'hurt' || f.mode === 'stagger') return false; f.doing = null; f.unbalk();
    if (f.job === 'beaten') { still(f, dt); f.doing = HANDS.beaten; return true; }
    if (f.cross) return toRail(f, dt);
    /* the two on one ship: an ordinary fight, but for the stairs */
    const S = f.on; if (R.side && tg && !tg.dead && S.has(tg.pos) && !f.bow) return climbs(f, dt, tg, S);
    if (f.job === 'post') { const w = S.deck.world(f.spot[0], S.deck.local(f.pos, _a).y, f.spot[1], _b), d = Math.hypot(w.x - f.pos.x, w.z - f.pos.z); if (d > 0.4) { f.steer(w.x, w.z, 1.7, dt); return true; } still(f, dt); const y = f.face === undefined && tg ? f.yawTo(tg) : S.deck.yaw + (f.face || 0); f.yaw = dampAngle(f.yaw, y, 5, dt); f.doing = f.hands || null; return true; }
    /* over here with nobody to fight: he turns to where you are, and waits by the rail */
    still(f, dt); if (tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 5, dt); return true;
  },
};
const CAPTAIN = { ...REAVER, hp: 150, power: 13, posture: 80, armor: 0.14, fight: 2.4, gap: [0.8, 1.6], scale: 1.1, gold: [60, 90], loot: [['draught', 1]], name: 'Raider Captain' };
const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); };

/* ---------------- from one ship to the other ---------------- */
/* `to`: the planks he goes to; `z`: where along your ship, in her own measure; `s`: on which of your sides they lie */
export function crossTo(f, to, s, z) { f.cross = { to, s, z, at: 'go', t: 0, late: 0 }; f.release(); f.job = 'over'; }
const mineIn = (s, z) => [s * (half(z / (SHIP.len / 2)) - CROSS.in), SHIP.waist + 0.02, z];
function herIn(R, z) { const w = R.mine.deck.world(R.side * SHIP.beam / 2, 2, z, _c), l = R.hers.deck.local(w, _c), H = R.q.b.H, lz = clamp(l.z, -10.4, 10.4); return [-R.side * (H.half(lz / H.L) - 0.72), H.deckAt(lz / H.L) + 0.02, lz]; }
function toRail(f, dt) {
  const c = f.cross, R = f.raid, S = f.on, a = S === R.mine ? mineIn(c.s, c.z) : herIn(R, c.z), l = S.deck.local(f.pos, _a); c.late += dt;
  /* off the wheel's deck, or the bow's, by the stairs first */
  if (S === R.mine && l.y > SHIP.waist + 0.6 && S.steps) { let best = null, bd = 1e9; const x = l.x, z = l.z, y = l.y; for (const [sx, z0, z1, , y1] of S.steps) { if (Math.abs(y1 - y) > 1.6 && y > y1) continue; const k = Math.sign(z1 - z0), at = Math.abs(x - sx) < 0.6 ? z0 - k * 0.8 : z1 + k * 0.4, d = Math.hypot(x - sx, z - at); if (d < bd) { bd = d; best = [sx, at]; } } if (best && c.late < 6) { S.deck.world(best[0], y, best[1], _b); f.steer(_b.x, _b.z, 3.2, dt); return true; } }
  const w = S.deck.world(a[0], l.y, a[2], _b), d = Math.hypot(w.x - f.pos.x, w.z - f.pos.z);
  if (d > 0.55 && !(d < 1.6 && c.late > 2.5) && c.late < 6) { f.steer(w.x, w.z, 3.6, dt); return true; }
  /* (`late`: one kept from the rail by his own friends goes from where he is) */
  const up = c.to === R.mine, t = c.z / (SHIP.len / 2); c.from = S.deck.local(f.pos, new V3()).clone(); c.fd = S.deck; c.t = 0; c.at = up ? 'leap' : 'down'; f.act = null; f.doing = null; f.grounded = false;
  if (up) { c.rail = railY(t); c.out = [c.s * (half(t) + 0.42), c.rail - CROSS.hang, c.z]; c.on = mineIn(c.s, c.z); } else c.on = herIn(R, c.z);
  say('jump', f.pos, 0.8); return true;
}
/* where he is in it. Worked out afresh each step from where the two ships are now, so nothing slides and nothing is left behind */
function carry(f, dt) {
  const c = f.cross, R = f.raid, A = c.fd, B = c.to.deck, was = f.pos.y; c.t += dt; f.vel.set(0, 0, 0); f.grounded = false; f.airT = 0; f.deck = B; f.deckK = 1;
  if (c.at === 'leap') { const u = Math.min(1, c.t / CROSS.leap); A.world(c.from.x, c.from.y, c.from.z, _a); B.world(c.out[0], c.out[1], c.out[2], _b); f.pos.lerpVectors(_a, _b, u); f.pos.y += 0.7 * 4 * u * (1 - u); f.yaw = dampAngle(f.yaw, B.yaw + c.s * Math.PI / 2, 14, dt); if (u >= 1) { c.at = 'pull'; c.t = 0; f.yaw = B.yaw + c.s * Math.PI / 2; c.top = B.world(c.out[0], c.rail, c.out[2], _a).y; say('raid_grab', f.pos, 0.9); } }
  else if (c.at === 'pull') { const u = Math.min(1, c.t / CROSS.pull), up = smooth(0.12, 0.72, u), on = smooth(0.55, 1, u); f.yaw = B.yaw + c.s * Math.PI / 2; B.world(lerp(c.out[0], c.on[0], on), lerp(c.out[1], c.rail - 0.08, up), c.z, f.pos); c.top = B.world(c.s * half(c.z / 14), c.rail, c.z, _a).y; if (u >= 1) { c.at = 'drop'; c.t = 0; } }
  else if (c.at === 'drop') { const u = Math.min(1, c.t / CROSS.drop); B.world(c.on[0], lerp(c.rail - 0.08, c.on[1], u * u), c.z, f.pos); if (u >= 1) landed(f, c); }
  else { const u = Math.min(1, c.t / CROSS.down); A.world(c.from.x, c.from.y, c.from.z, _a); B.world(c.on[0], c.on[1], c.on[2], _b); f.pos.lerpVectors(_a, _b, smooth(0.12, 1, u)); f.pos.y = lerp(_a.y, _b.y, u * u) + 4 * u * (1 - u) * 1.15; if (u >= 1) landed(f, c); }
  c.vy = dt > 0 ? (f.pos.y - was) / dt : 0; void R;
}
function landed(f, c) { f.on = c.to; f.deck = f.homeDeck = c.to.deck; f.deckK = 1; f.cross = null; f.grounded = true; f.home.x = f.pos.x; f.home.z = f.pos.z; f.firm = null; f.pin = null; f.job = f.raid.phase === 'yield' ? 'beaten' : 'over'; f.cool = 0.45; say('body_land', f.pos, 0.5); say('step_wood', f.pos, 1); f.raid.came(f); }

/* ---------------- who they are ---------------- */
/* `rail`: on whichever side you are, this far along her; `at`: a place of their own */
export const CREW = [
  { look: 'reaver1', bow: true, rail: 6.3 }, { look: 'reaver2', bow: true, rail: 3.8 }, { look: 'reaver5', bow: true, rail: -3.5 }, { look: 'reaver3', bow: true, rail: -6.1 }, { look: 'reaver1', bow: true, rail: -8.8 },
  { look: 'reaver3', at: [0.45, 1.0], hands: 'haul', face: -Math.PI / 2 }, { look: 'reaver5', rail: 1.2, iron: true, hands: 'fist' }, { look: 'reaver2', at: [-0.55, -10.2], hands: 'fist' }, { look: 'reaver4', at: [0.05, 10.95], face: 0, hands: 'oar' }, { look: 'reaver5', at: [0.6, 8.9], hands: 'fist' },
  { look: 'reavercaptain', at: [-0.7, 9.0], captain: true },
];
export function enlist(R, i, side) {
  const o = CREW[i], b = R.q.b, H = b.H, e = -side, z = o.at ? o.at[1] : o.rail, x = o.at ? o.at[0] : e * (H.half(z / H.L) - 0.66), y = b.deck.body.groundAt(x, z, H.deckAt(z / H.L) + 0.3), v = b.deck.world(x, y, z, new V3());
  const [f] = G.muster([{ id: 'raid:' + i, kind: 'bandit', own: o.captain ? CAPTAIN : REAVER, look: o.look, bow: o.bow, zone: 'sea', x: v.x, y: v.y, z: v.z, yaw: b.deck.yaw + (o.face || 0) }]); if (!f) return null;
  Object.assign(f, { raid: R, on: R.hers, spot: [x, z], face: o.face, hands: HANDS[o.hands] || null, captain: !!o.captain, iron: !!o.iron, homeDeck: b.deck, deck: b.deck, deckK: 1, ai: 'fight', woke: true, aiT: 1 }); return f;
}
/* the bow is dropped and an axe is in the hand */
export function toAxe(f) { if (!f.bow || f.dead) return; if (f.act && f.act.def === SHOT) f.act = null; f.release(); f.bow = false; f.anim.hold(heldItem('rogueaxe'), null); f.edge = AXE; say('equip_iron', f.pos, 0.6); }
export const shoot = (f, tg) => { f.doing = null; f.begin(SHOT, tg, f.dist(tg)); };
export function vanish(f) { f.gone = true; if (f.release) f.release(); G.foes = G.foes.filter((q) => q !== f); G.actors = G.actors.filter((q) => q !== f); if (G.player.target === f) G.player.target = null; f.dispose(); }
