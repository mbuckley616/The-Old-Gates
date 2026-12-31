/* global THREE */
// The player: movement relative to the camera, the acts of whatever is in the hand (game/moves.js, HANDS), the roll, the
// guard; and the camera that follows.
import { G, say, shown } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Actor, yawTo, HEAD, LANDING } from './actor.js';
import { buildHuman, heldItem } from './rig.js';
import { bodyFor } from './people.js';   /* which body: the game's own, or the new figure on its two test links (Session 3536), on a line of its own */
import { HumanAnim, GREAT_BACK, STRAP_BACK } from './anim.js';
import { LAST, goUp, tall } from './climb.js';   /* a whole way up, at a climber's pace (Session 3955) */
import { cloakFor } from './cloaks.js';
const _v3640 = new THREE.Vector3();
import { WARD, spendWard, warmth as warmth3640, ITEMS as ITEMS3640, S as S3640, count as count3688, barefoot } from '../game/state.js';   /* what a warm cloak does (Session 3640) */
const _air = new THREE.Vector3();
import { MOVES, HANDS, MAGE, HELD, AIR, END, LONGER, ends } from '../game/moves.js';
import { seen, Hold, Aim, aimPoint } from './sightline.js';   /* what can be seen, and what the view is on (Session 3896) */
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { U, yours } from '../render/shared.js';   /* `uNear` and `uYou`, a body close against the lens (Sessions 3665, 3923) */
import { liftAt, liftHold } from '../game/lifts.js';
import { TALL } from '../world/layout.js';
import { clamp, damp, dampAngle, angDelta, lerp, smooth, TAU, rng } from '../core/util.js';
import { tick as takenTick, landed as takenLanded, limpOf, riseOf, pull as takenPull, take as takenTake, fling as takenFling } from './taken.js';

const V3 = THREE.Vector3;
const _a = new V3(), _b = new V3(), _c = new V3();
// a foe shorter than this is answered low (a wolf is 0.95 and the Old Wolf 1.25; a man is 1.8). A first guess
const LOW = 1.4;
/* The body is seen through while the camera's arm is short: from `arm[0]` metres, and wholly at `arm[1]`, what of it is within
   `far` of the lens is drawn in a weave (`uNear`, render/shared.js; Session 3665). With your back to any wall the arm comes in to half a metre and the back
   of your own head was the whole picture (the critic, 14 Dec 2026); from Session 3235 until this one the body was then not
   drawn at all, and one hopped up the round tower's stair without seeing oneself (his note, 26 Dec). Aiming it is `aim`
   less: the body stands to one side then, and that view at its nearest has an arm of 1.21 m, so no view that is chosen
   changes the body. Its shadow falls as ever. First guesses, all.
   That is still the rule for anybody else who is near the lens. For you it was not enough (Session 3923; the critic, 28 Dec 2026): the reach shrank with the
   arm, and at a metre of arm stopped short of your own back, which was then drawn whole across the picture; and the arm is not where the eye is once a wall
   at its side, a floor or water has moved it. So yours goes by how far the eye really is from the line from your feet to your head */
const CLOSE = { arm: [1.6, 1.0], far: 1.3, aim: 0.4 };
/* of you: whole from `off[0]` metres and let through in full at `off[1]` (seven dots in ten), and by `more` again from `near[0]` to `near[1]`, where you are most of the picture (eight in ten);
   aimed, you stand aside and it is `aim` less; as far from the lens as you are and `past` more (the last fifth of it is the edge, which is to lie beyond your hands, or they are
   drawn plainly through your back), never less than `least`. It opens
   at the rate `rate[0]` and closes at `rate[1]`, so an eye that comes and goes by a post does not make you blink. First guesses */
const YOU = { off: [1.9, 1.4], aim: 0.55, near: [1.0, 0.5], more: 0.14, past: 0.8, least: 1.6, rate: [16, 5] };
/* the camera keeps `gap` metres clear to each side of itself (the near plane's corner is 0.35 m from the lens), and comes
   to its place aside at `rate` (Session 3408) */
const SHY = { gap: 0.4, rate: 14 };
/* A fall, and the roll that saves it (Session 3248; the plan's 2.7, "falls that hurt and a roll that saves"). Landing
   faster than FALL_FREE m/s, a drop of six metres, costs FALL_HURT of health for each metre a second over it: that
   much was built. The roll: ask for it as you come down, the dodge pressed in the last ROLL_SAVE seconds before your
   feet touch, and you land into a roll, the way you are going, with ROLL_TAKES m/s of the fall not counted. So a drop
   of up to thirteen metres costs nothing rolled, a higher one less, and one from high enough still kills. One asking
   a fall: pressed too soon it is spent, so hammering the button from the top saves nothing. It is a roll like any
   other: it costs the roll's stamina, and with none to give there is no roll and no saving. The window is twice the
   150 ms the co-op rules ask for, and it is measured on the game's clock, not in frames. First guesses, all four */
const FALL_FREE = LANDING.free, FALL_HURT = LANDING.hurt, ROLL_SAVE = 0.3, ROLL_TAKES = 8;
/* a blow's step stops short of a drop taller than `drop` metres, asked `ahead` metres before the body's middle (Session 3507) */
export const BRINK = { drop: 1.5, ahead: 0.3 };
/* Mantling (Session 3249; the plan's 2.7, "mantling onto ledges"). In the air and pressed toward a ledge, you take its
   edge and go up onto it. A ledge is ground, the land's or a floor's, that stands over what is under you by more than
   could be walked up (`step` a metre, the land's own limit) and by no more than `reach` over your feet, with room to
   stand on it, about level a little further in, and nothing between at the height your arms go. The pull takes
   `secs`, the feet rising to the top and then the body going `probe` onto it, and costs `stam` of stamina: with less
   you do not go up. Falling faster than `fast` m/s no edge is caught. A jump lifts the feet 1.2 m and stood you on
   anything up to 1.8 m; with this a ledge of up to two and a half metres is climbed from the ground. You are not
   untouchable in it, and a blow that lands breaks it. First guesses, all of them */
const MANTLE = { reach: 1.4, step: 1.35, probe: 0.7, secs: 0.5, stam: 8, fast: 12 };
/* Swimming (Session 3250; the plan's 2.7, "swimming An Dearg"). Water deeper than the chest bears a body up at the chest
   (Actor.physics), and until now it was walked through there at half pace, as if on a floor. Afloat (the feet `deep`
   under) you swim: `speed` m/s, or `fast` with the sprint held, which costs `stam` of stamina a second in a fight or
   out of one and is not to be had with none. Afloat there is no roll. Still, or busy with a blow or a guard, you
   tread water upright, and fight there as before. Water `soft` deep or more breaks a fall altogether: no hurt, and
   no roll to ask for. Swum hard, it teaches Athletics as running hard does. First guesses, all of them */
export const SWIM = { deep: 1.2, speed: 2.6, fast: 3.8, stam: 6, soft: 2, stroke: 1.15, out: 2 /* how far over the feet a swimmer reaches at a landing: 0.75 m over the water's top */ };
let _held = null, _colour = true, _depth = true;
function holdBack(r, s, c, g, m) { _held = m; _colour = m.colorWrite; _depth = m.depthWrite; m.colorWrite = false; m.depthWrite = false; }
function giveBack() { if (_held) { _held.colorWrite = _colour; _held.depthWrite = _depth; _held = null; } }
/* What a new character wakes in, and what shows wherever nothing is worn: rags (Session 3635; his note of 26 Dec 2026:
   "I think we should start with more plain rags … Getting your first piece of armor / clothing should look and feel
   noticeable"). An undyed shirt with a frayed hem and a cord for a belt, bare forearms, torn trousers, bound feet: no
   shoulder pieces, no bracers, no gold hem, no leather. `leather` and `trim` are the belt and its buckle once a coat is
   worn over the shirt. `rags` is read by both bodies (actors/rig.js, actors/figure.js and figure-wear.js) */
export const HERO = { skin: 0xc79a76, hair: 0x2a1c14, hairStyle: 'short', tunic: 0x9a8d74, sleeve: 0x93866e, trousers: 0x5e5546, boots: 0x80735c, leather: 0x3a2a1a, trim: 0x9a7a3a, patch: 0x6f6654, skirt: 'tunic', rags: true };

// The glide, a prototype (Session 3156, Michael's 5A): metres a second forward and down, how fast it turns, magicka a
// second, and the least magicka it will begin on. Spent, a glider falls like anyone (his 2B): a landing over 17 a
// second hurts. No ordinary game has it yet: only a jump-in sets `S.c.glide`. `bank` is the turn a held left or right
// keeps, in radians a second (his note of 9 Dec, Session 3176; a first guess: a full circle in five seconds). The mouse
// banks it too (his second note of 9 Dec, Session 3185): `aim` is how far the view is turned off the glider's line for
// a full bank, in radians, and `dead` the part of that about the middle that is flying straight.
/* Sneaking (the plan's 2.1; his "An eye at the foot of the crosshair" of 15 Dec 2026). A press of the key crouches and a
   second stands, as the old game had it; a sprint stands you up, and so does deep water. Crouched you go at `pace`
   metres a second, and the camera's pivot comes down `cam` with the head. What a foe makes of one who is crouched is
   in actors/foes.js (SNEAK there). First guesses */
export const CROUCH = { pace: 1.9, cam: 0.34 };
/* The great jump, a prototype (Session 3325; his words of 20 Dec 2026: "the ability to jump 200-300 feet in the air. It
   should require magic, and the magic used in charging the jump would influence the height"). Jump is held to gather it
   and let go to leap. A press let go inside `tap` seconds is the jump everyone has. Held longer, magicka is drawn at
   `rate` a second, up to `most` of it, and each point is `rise` metres of height: 80 m from a full charge, a second
   and three fifths of holding. A charge may be held full for as long as you like; what has been drawn is lost if a
   blow lands, the ground is left or another move is begun. With a direction held the leap is thrown that way, at up
   to `throw` m/s by how full it was, and in the air of a leap you steer: toward `air` m/s the way the stick points,
   gathered at `steer` a second. Nothing of it grows with a level: only the pool it draws on does. A leap's own fall
   does no harm, and the feet are lit from the leap to the landing (his A on #2759, 20 Dec 2026; the other rule tried,
   a fall like any other, is gone: Session 3328). `S.c.leap` says a character has it, and no ordinary game sets it:
   only a jump-in. First guesses, all */
export const LEAP = { tap: 0.16, rate: 50, most: 80, rise: 1, throw: 12, air: 16, steer: 1.8, light: [0.5, 1.1, 2.6] };
/* The wind's run, a prototype (Session 3352; his words of 21 Dec 2026: "magical sprinting for super speed", and his yes
   to a link to try it by). The story's air word alone, as the great jump is the weight word alone and the glide the
   two together. With the sprint held and the feet down the wind gathers under you: over `rise` seconds the run goes
   from a sprint's 7.3 m/s to `speed`, and it is paid in magicka, `cost` a second at the full of it and less on the way
   up, as the glide is and the leap. It will not begin on less than `start`, and spent it is a sprint again until the
   key is let go. It is kept through a jump, so a jump at the full of it is a long one; a blow, a roll, a guard,
   water, a great leap or the glide ends it, and it dies away over `fall` seconds. At speed the feet hold the ground less (`grip`, where a
   runner's is 13), so a turn is a curve and a stop takes a few strides. In a fight it spares the breath a sprint
   costs, and it teaches no Athletics: the wind is doing the running. `S.c.swift` says a character has it, and no
   ordinary game sets it: only a jump-in. First guesses, all */
export const SWIFT = { speed: 18, cost: 8, start: 3, rise: 0.9, fall: 0.35, grip: 6 };
/* Where the great jump is not to be had (his B on #2808, 22 Dec 2026: "This one is challenging in a good way without the
   big jump, but trivial with it"). Within `r` metres of such a place, at any height, a held jump gathers nothing and is
   the jump everyone has when let go; and a leap that comes in from outside goes out in the air: it is steered from there
   as any fall is, and its light leaves the feet. Its own fall still does no harm, since nobody is to be killed by a
   rule they could not see. One place so far, the tall ruin (`TALL.still`, world/layout.js): from its edge a spent leap
   drifts 25 m at most and the stair is 36 m off. The glide and the wind's run are had there as anywhere */
export const STILLS = [{ id: 'tall', zone: 'vale', x: TALL.x, z: TALL.z, r: TALL.still }];
G.stills = STILLS; /* for the console and the suites */
export function stillAt(zone, x, z) { for (const s of STILLS) if (s.zone === zone && Math.hypot(x - s.x, z - s.z) < s.r) return s; return null; }
const JUMP = 7.7, GRAV = 24; /* the jump's speed off the ground and the fall's pull (Actor.physics has the same 24) */
/* With the sprint held it goes `fast` times as quick, whichever way (`aft` times straight back: one going where they cannot see), for `burn` times the magicka (his note of 21 Dec 2026: "hold sprint
   while gliding to fly faster, at a higher mana burn rate"; Session 3348): further in a second and less far on a pool,
   and it sinks no faster. First guesses, both. `drift` is the pace a floating body is carried backwards or to a side
   (his note of 26 Dec 2026; Session 3677), gathered at up to `push` metres a second a second, and at `brake` while there
   is still a flight's way to lose */
export const GLIDE = { speed: 11.5, sink: 1.5, turn: 1.9, bank: 1.25, cost: 4.5, start: 3, aim: 0.5, dead: 0.12, fast: 1.6, aft: 1.4, burn: 2.5, drift: 5.5, push: 13, brake: 9 };

/* a blow turned is an answer earned: whatever breath a chain had left owed is wiped out by it (END, game/moves.js) */
G.on('blocked', (tgt, att) => { if (att && att.owes && att.act) att.act.turned = true; });
G.on('parry', (tgt) => { if (tgt && tgt.owes) { tgt.owe = -9; tgt.links = 0; } });
/* how much of an enemy stands before the place on it that a blow is aimed at: its radius, from its middle; and nothing where that place is on its skin already
   (`onSkin`). The wreck's crab is 3.2 m about, that was taken off a mark on its hide, and no blow at it ever stepped (Session 4067) */
const SKIN = { past: 0.65, into: 0.1 };
const girth = (t) => (t.onSkin ? 0 : t.radius);
export class Player extends Actor {
  constructor(x, z) {
    super({ id: 'player', team: 'player', x, z, hp: 100, posture: 60, power: 12, armor: 0.08 });
    this.stamMax = this.stam = 100; this.mpMax = this.mp = 40; this.stamT = -9; this.mpT = -9; this.flasks = 3; this.flaskMax = 3;
    this.blockRate = 0.8; this.guardCost = 1; this.rollCost = 17; this.speedK = 1; this.postK = 1; this.spell = null;
    this.target = null; this.combatT = -99; this.walk = false; this.sneak = false; this.atkHeld = 0; this.coyote = 0; this.mv = [0, 0]; this.rollYaw = 0; this.rollDur = 0.6; this.hop = false; this.deadT = 0; this.rollAsk = -1;
    this.canLeap = false; this.charge = -1; this.chargeT = 0; this.leaping = false; this.stilled = false; this.hushed = false; this.leapK = 0; this.rang = false;
    this.canSwift = false; this.swift = 0; this.swiftOut = false;
    /* at rest (game/rest.js; Session 3459): `mode` is 'rest' while seated or abed; `restK` is how far down into it the body is */
    this.restKind = 'sit'; this.restK = 0; this.restH = 0; this.rst = { kind: 'sit', k: 0, h: 0 };
    this.down = null; this.dying = null; this.seize = null; this.felled = false; this.fellUp = -9; this.upT = -9; this.softFall = false; this.breach = false; this.deadAir = false; this.airPin = { phase: 'thrown', pin: { name: 'pel', x: 0, y: 0, z: 0, free: false } }; /* taken off your feet by an enemy (actors/taken.js) */
    this.canGlide = false; this.gliding = false; this.glideOut = false; this.glideTurn = 0; this.glideAim = 0;
    this.look = HERO; this.plain = HERO; this.base = HERO; this.weapon = 'rusty'; this.hand = HANDS.steel; this.shield = false; this.off = null; this.ward = false; this.keepOut = false; this.regenK = 1; this.slip = 0; this.parryBonus = 0; this.owe = -9; this.links = 0; this.broke = -9; this.fresh = true; this.link = null; this.rested = 0; this.heldT = -9; this.asked = false;
    this.rebuild();
  }
  // the body is rebuilt when what it wears changes
  rebuild(spec) {
    if (spec) this.look = spec;
    if (this.rig) this.dispose();
    this.rig = bodyFor(this.look); this.scale = this.look.tall || 1; this.reachK = 1; /* (a blow reaches and carries as far whoever's it is) */ this.anim = new HumanAnim(this.rig, { scale: this.scale, r: rng('breath:you') });   /* (as tall as your people are: PEOPLES, game/state.js) */
    this.anim.hold(this.weapon ? heldItem(this.weapon) : null, this.off ? heldItem(this.off) : null);
    this.anim.onStep = (i, p, v) => { if (this.mode !== 'roll') { this.tread(p, 0.35 + Math.min(v, 7) * 0.06); if (v > 5.5) G.fx?.footDust(p, 3); } };
    G.scene.add(this.rig.root);
    /* a cloak is a thing worn (actors/cloaks.js; Session 3640): with none on, `this.cape` is null */
    if (this.cape) this.cape.dispose();
    this.cape = cloakFor(this.rig, this.look); if (this.cape) G.scene.add(this.cape.mesh);
  }
  /* drawn or not (CLOSE, above). Asked on every frame it is held back, so what is taken into the hand or put on
     meanwhile is held back with the rest */
  unseen(on) {
    this.hidden = on;
    const f = (o) => { if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return; if (on) { o.onBeforeRender = holdBack; o.onAfterRender = giveBack; } else { delete o.onBeforeRender; delete o.onAfterRender; } };
    this.rig.root.traverse(f); if (this.cape) f(this.cape.mesh);
  }
  /* a foot set down. A bare one (Session 4095) is a soft slap on what is hard, and half as loud as a shoe on what gives */
  tread(p, vol) { const on = this.wet > 0.1 ? 'step_water' : this.surface(), hard = on === 'step_stone' || on === 'step_wood'; if (!barefoot()) say(on, p, vol); else say(hard ? 'step_bare' : on, p, vol * (hard ? 0.8 : 0.5)); }
  surface() { const f = G.surfaceAt; return f ? f(this.pos.x, this.pos.z) : 'step_grass'; }
  inCombat() { return G.t - this.combatT < 6; }
  spend(n) { this.stam = Math.max(0, this.stam - n); this.stamT = G.t; }
  /* the ledge ahead that way, if there is one to take (MANTLE): where you would stand on it */
  ledge(yaw, reach = MANTLE.reach) {
    const z = Zones[this.zone], p = this.pos, dx = -Math.sin(yaw), dz = -Math.cos(yaw), M = MANTLE;
    const topAt = (d) => { const x = p.x + dx * d, zz = p.z + dz * d; let g = -1e9; z.pull = true; for (let k = 0.3; k <= reach + 0.11; k += 0.2) g = Math.max(g, z.groundAt(x, zz, p.y + k)); z.pull = false; return g; };   /* `pull`: the drawn edge of a floor is passed over for the floor (world/tops.js; Session 4085) */
    const top = topAt(M.probe), rise = top - p.y;
    if (rise <= M.step * M.probe || rise > reach || Math.abs(topAt(M.probe + 0.4) - top) > 0.5) return null;
    for (const h of [0.4, 1.0, 1.6]) for (const d of [0, 0.5, 1]) if (z.blocked(p.x + dx * M.probe * d, top + h, p.z + dz * M.probe * d)) return null;
    return { x: p.x + dx * M.probe, y: top, z: p.z + dz * M.probe };
  }
  /* in a fast fall, a ledge that this frame's drop would carry the hands past: asked every third of a metre of it, so a slow frame misses none (Session 3909) */
  caught(yaw, dt) {
    const y = this.pos.y, far = -this.vel.y * dt; let L = null; if (far < 0.3) return null;
    for (let d = 0.3; d <= far && !L; d += 0.3) { this.pos.y = y - d; if (Zones[this.zone].groundAt(this.pos.x, this.pos.z, y) > this.pos.y) break; L = this.ledge(yaw); }
    this.pos.y = y; return L;
  }
  mantle(L, yaw) {
    if (!this.grip) this.spend(MANTLE.stam); /* (the Cragsman’s Gloves: game/treasures.js) */ this.mode = 'mantle'; this.u = 0; this.act = null; this.block = false; this.gliding = false; this.leaping = false; this.yaw = yaw; this.vel.set(0, 0, 0);
    this.man = { x0: this.pos.x, y0: this.pos.y, z0: this.pos.z, x: L.x, y: L.y, z: L.z, secs: this.grip || 0 };
    say('jump', this.pos, 0.6); G.emit('mantled');
  }
  /* the great jump's button (LEAP). True in the frame a press is taken or a leap made, so that nothing else is begun in it */
  leapStep(dt, wx, wz, has) {
    const I = Input, L = LEAP;
    if (this.charge < 0) {
      if (!(I.buffered('jump', 0.13) && this.coyote > 0 && this.stam > 2 && this.wet < 0.6)) return false;
      this.charge = 0; this.chargeT = 0; this.hushed = false;
      if (I.down('jump')) return true;
    }
    if (I.down('jump')) {
      this.chargeT += dt;
      if (this.chargeT > L.tap && stillAt(this.zone, this.pos.x, this.pos.z)) { if (!this.hushed) { this.hushed = true; G.sound?.play('still'); G.emit('stilled', this); } } /* nothing gathers here (STILLS) */
      else if (this.chargeT > L.tap) { const d = Math.min(L.rate * dt, L.most - this.charge, this.mp); if (d > 0) { this.mp -= d; this.charge += d; this.mpT = G.t; } }
      return false;
    }
    const spent = this.charge, k = spent / L.most; this.charge = -1;
    this.vel.y = Math.sqrt(JUMP * JUMP + 2 * GRAV * spent * L.rise); this.grounded = false; this.airT = 0; this.coyote = 0;
    if (spent > 0) {
      this.leaping = true; this.leapK = k; this.stilled = false;
      if (has && Math.hypot(this.vel.x, this.vel.z) < L.throw * k) { this.vel.x = wx * L.throw * k; this.vel.z = wz * L.throw * k; }
      if (!G.schools || G.schools.earned) G.fx?.ring(this.pos.x, this.pos.y, this.pos.z, 1 + 2.5 * k, 0x6fb0ff, 0.5); G.cam.shake(0.25 * k);
    } else this.spend(this.inCombat() ? 6 : 0);
    say('jump', this.pos); if (spent > 0) G.sound?.play('leap', { vol: 0.35 + 0.65 * k, pitch: 1.15 - 0.3 * k }); G.emit('jumped'); return true;
  }
  /* the head has met something going up (Actor.physics, `ceilAt`): a knock is heard and felt, and the fall begins. A great
     leap's magicka is spent whatever it met, and it is still a leap coming down: steered, and unhurt by its own fall */
  /* And at a leap's speed it hurts (Session 3374; his note of 22 Dec 2026: "hitting a ceiling / roof at high speed because of
     the super jump should cause damage, almost like a reverse-fall damage"). It is the fall's own rule turned over: a
     knock faster than FALL_FREE costs FALL_HURT of health for each metre a second over it, so a plain jump's never does
     and a leap's does from about seven metres' worth of gathering. And like a fall it can kill (Session 3432; his answer of
     23 Dec 2026: "Yes, it should be able to kill you. You can land softly on your feet, that doesn't mean your head is
     immune to blunt force trauma." As first built it left one of health) */
  onBump(sp) {
    if (sp > HEAD.thud) { say('land', this.pos, clamp(sp / 20, 0.3, 1)); G.cam.shake(clamp(sp / 60, 0.08, 0.4)); }
    if (sp > FALL_FREE && !this.dead) { this.hp -= (sp - FALL_FREE) * FALL_HURT; G.cam.shake(0.5); G.emit('playerHurt'); if (this.hp <= 0) this.onDie(this, 0, 0); else say('hurt', this.pos); }
    G.emit('bumped', this, sp);
  }
  onLand(sp) {
    /* thrown by an enemy, the landing is the move's own and costs nothing (actors/taken.js) */
    if (this.down) { const d = this.down; this.leaping = false; this.rollAsk = -1; takenLanded(this, sp); if (d.felled && d.phase === 'lying' && !(this.wet > 1)) d.lie = FELL.lie; return; }
    /* a great leap ends where it comes down, and takes no harm from its own fall (LEAP) */
    const soft = this.leaping || this.softFall; this.leaping = false; this.stilled = false; this.softFall = false;
    /* into deep water (SWIM.soft): a splash, and nothing else */
    if (this.pos.y < this.waterY - 1 && Zones[this.zone].open && Zones[this.zone].ground(this.pos.x, this.pos.z) < this.waterY - SWIM.soft) { this.rollAsk = -1; if (G.diving && G.diving.plunge(this, sp)) return; if (sp > 3) say('step_water', this.pos, clamp(sp / 12, 0.4, 1)); return; }
    if (Zones[this.zone].tide && Zones[this.zone].tide.soft(this, sp)) { this.rollAsk = -1; if (sp > 3) say(sp > 11 ? 'vault_plunge' : 'step_water', this.pos, clamp(sp / 16, 0.4, 1)); if (sp > 8) { G.fx?.ripple(this.pos.x, this.pos.z, Math.min(5, sp / 5), 26); G.cam.shake(Math.min(0.5, sp / 60)); } return; }   /* and into a room’s water, where there is enough of it for the fall (world/ironhaven-vault-tide.js; Session 3619) */
    if (sp > 6) { say('land', this.pos, clamp(sp / 14, 0.3, 1)); G.fx?.footDust(this.pos, 9); }
    /* the roll asked for on the way down (ROLL_SAVE): it is begun here, the way you are moving, or the way you face if you fell straight */
    const asked = this.rollAsk >= 0 && this.airT - this.rollAsk <= ROLL_SAVE; this.rollAsk = -1; let rolled = false;
    if (asked && this.mode === 'move' && !this.dead && G.control) { const v = Math.hypot(this.vel.x, this.vel.z); this.roll(v > 1 ? Math.atan2(-this.vel.x, -this.vel.z) : this.yaw); rolled = this.mode === 'roll'; }
    const hard = sp - (rolled ? ROLL_TAKES : 0);
    if (soft) { if (sp > FALL_FREE) { if ((!G.schools || G.schools.earned) && !this.water /* (it has a splash of its own: fx/waterform.js) */) G.fx?.ring(this.pos.x, this.pos.y, this.pos.z, 2.2, 0x6fb0ff, 0.5); G.cam.shake(0.3); } }
    else if (hard > FALL_FREE && !this.dead) { this.hp -= (hard - FALL_FREE) * FALL_HURT * (spendWard('fall') ? WARD.fall : 1) /* (a warm Featherfall Cape; Session 3640) */; G.cam.shake(0.5); if (this.hp <= 0) this.onDie(this, 0, 0); }
  }

  /* how far off an enemy may be locked. One who shoots stands further off than one who strikes (and a drawn shot goes only where it is locked or where the hand points it), and what
     flies off down a hall and comes back (`farLock`: the Sky Leviathan) could not be locked again until it was nearly on you (Session 3884). A blade's is as it was */
  get shoots() { const m = this.hand && MOVES[this.hand.quick]; return !!(m && m.shot); }
  get magic() { const m = this.hand && MOVES[this.hand.quick]; return !!(m && m.word); }
  lockReach(o) { return !this.shoots ? 26 : o.farLock ? Math.min(o.farLock, 60) : 32; }
  pickTarget() {
    const cy = G.cam.yaw, fx = -Math.sin(cy), fz = -Math.cos(cy), can = [];
    for (const o of G.foes) {
      if (o.dead || o.zone !== this.zone || !shown(o)) continue;
      const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > this.lockReach(o) || d < 0.01) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < 0.2) continue;
      can.push([d * (1.6 - dot), o]);
    }
    return this.inSight(can);
  }
  /* of what might be chosen ([how near, body] each), the best that can be seen: never through the ground or a wall (actors/sightline.js; Session 3896) */
  inSight(can) { can.sort((a, b) => a[0] - b[0]); for (const [, o] of can) if (seen(this, o)) return o; return null; }
  // the nearest foe roughly where a blow is aimed, to lean a free swing toward
  assist(yaw, reach = 3.4) {
    const can = [];
    for (const o of G.foes) {
      if (o.dead || o.zone !== this.zone || !shown(o)) continue;
      const d = this.dist(o); if (d > reach + o.radius) continue;
      const da = Math.abs(angDelta(yaw, this.yawTo(o))); if (da > 1.05) continue;
      can.push([d + da * 2, o]);
    }
    return this.inSight(can);
  }
  /* the one before you whose footing is broken, or whose blow has just been turned (actor.js, OPEN), and who has not yet had the answer to it. One who shoots
     answers where the view points, as all their shots go: at what is locked, or what the middle of the screen is on (Sessions 3896 and 3956) */
  opened(wantYaw, has) { const st = this.shoots ? this.pointed(2.6) : this.assist(has ? wantYaw : this.yaw, 2.6); return st && (st.mode === 'stagger' || G.t < st.openT) && !st.riposted ? st : null; }
  /* the body the middle of the screen is on, or the one that is locked, if it is as near as that */
  pointed(reach) { if (!this.target) aimPoint(_a); const o = this.target || Aim.on; return o && !o.dead && this.dist(o) <= reach + o.radius ? o : null; }
  attack(name, wantYaw, has) {
    const def = MOVES[name], tires = this.tires(def); if (this.stam < 4 && tires) { G.emit('nostam'); return false; }
    /* a held cast is paid for in magicka as it leaves the staff (game/play.js; a dart in stamina, here, as a swing is): with too little in the pool the word does not answer */
    if (def.word) { if (this.mp < this.castCost(def)) { G.emit('nomp'); return false; } }
    else if (def.shot && this.ammo && this.ammo() < 1) { G.emit('noammo'); return false; }
    if (tires) this.spend(tires * (this.stamMod ? this.stamMod(def) : 1)); this.armed = true; this.combatT = G.t; this.block = false;
    const a = this.startMove(def); this.mode = 'attack'; a.kept = this.atkHeld > 0; a.heels = !!def.hold && G.t - this.heldT < END.heavy; this.asked = false;
    if (name === this.hand.quick) this.fresh = G.t - Math.max(this.owe, this.broke) > END.look;   /* a chain begun after a look, and not on the last one's heels: its last blow is paid in full (`earned`, actors/clearing.js) */
    const t = this.target || (def.shot ? null : this.assist(has ? wantYaw : this.yaw));
    a.aim = t; a.aimYaw = has ? wantYaw : this.yaw;
    /* a shot goes the camera's way: at the locked foe, or with no lock at whatever the mark is on, tapped or drawn, from a bow, a staff or a wand (his notes, 28 Dec 2026: "bows should
       always aim where you aim, even when just rapid firing"; Sessions 3896 and 3956). Nothing pulls it to an enemy */
    if (def.shot) { a.mark = this.target; a.aim = this.target; a.aimYaw = G.cam.yaw; if (def.drawn) say(def.word ? 'gather' : 'bow_draw', this.pos, 0.7); }
    if (t && def.lunge) a.lungeK = this.stepK(t, def); a.low = this.lowAt(t);
    return true;
  }
  /* The breath after a chain (END, game/moves.js, has the rule; Session 4077). `owe`: the moment before which no blow may begin. `links`: the blows of the chain that
     may still be taken up, 0 when there is none; `link`, the one that comes next in it; `rested`, how long the whole of this breath is, for the body.
     A blow is past landing: what it leaves owed */
  owes(a) {
    const d = a.def, secs = END[this.hand.name] ?? END.other; a.paid = true; if (d.crit) { this.owe = -9; this.links = 0; return; } if (!secs || d.air || (d.noHit && !d.shot)) return;
    if (a.turned && !d.hold && !(ends(d) && !this.further(d))) { this.links = 0; this.owe = -9; return; }   /* turned by a shield: the chain is done with, at no price, and the next begun from its first blow. Carried on, it brought one who only clicks to a greatsword's last blow over and over */
    let share = 0;
    if (d.hold) { if (d.mp) return; share = a.heels ? 1 : END.cut[this.links]; this.heldT = a.heels ? -9 : G.t; this.links = 0; if (!share) return; }
    else if (ends(d) && !this.further(d)) { share = 1; this.links = 0; }
    else { this.links = Math.min(this.links + 1, END.cut.length - 1); share = END.cut[this.links]; this.link = this.further(d) || d.next; this.linkOf = this.hand; }
    this.rested = secs * share; this.owe = G.t + this.rested;
    /* the last stroke is held through the breath it owes: the key it ends in, before the one that brings the weapon back to where it is carried (actors/anim.js; the look only; Session 4120) */
    this.stay = a.stay = share === 1 ? { key: d.keys[d.keys.length - 2], grip: d.two ? d.grip || 0.16 : 0 } : null;
  }
  /* the blow that follows this one for a hand that has learnt a longer chain (LONGER, game/moves.js; Session 4077), or null */
  further(d) { const L = LONGER[this.hand.name]; return L && d.name === L.after && S3640.w?.flags.longer && S3640.c.skills[L.skill][0] >= L.at ? L.blow : null; }
  /* whether a blow may begin, and how old a press of a button may be and still count: older for one made while the breath ran */
  mayStrike() { return this.links > 0 || G.t >= this.owe; }
  keeps(win) { return G.t - this.owe < 0.1 ? Math.max(win, END.keep) : win; }
  /* what is left of a whole chain's breath, 1 to 0, for the body (actors/anim.js); none for a chain only put down */
  get breath() { return this.links || this.mode !== 'move' || !(this.rested > 0.8 * (END[this.hand.name] ?? END.other)) ? 0 : clamp((this.owe - G.t) / this.rested, 0, 1); }
  // how much of a blow's step is taken: as much as brings its bearer to the weapon's distance from the foe, and no nearer
  skinOf(t) { return G.Skin.near(t, _a.set(this.pos.x, this.pos.y + 1.15, this.pos.z), this.yawTo(t), _b); }
  stepK(t, def) { return clamp(this.roomTo(t) / def.lunge[2], 0.08, 1); }
  /* and that in metres */
  roomTo(t) {
    const near = this.hand.near || 1.05, d = this.dist(t) - girth(t);
    /* and where a great creature's skin, along the way of the blow, is well within its circle, as far as the skin (actors/drawnbody.js; Session 4082). Never less than the
       circle asks, or a paw held out stops it short; nor for a hand's breadth, or it goes in under what throws one off who stands too near */
    if (G.Skin && !t.onSkin && G.Skin.of(t)) { const q = this.skinOf(t); if (q !== null && q - d > SKIN.past) return q + SKIN.into - near; }
    return d - near;
  }
  /* the charge of a held blow (`rush`, game/moves.js; Session 4120): up to its pace as the weapon is back, and eased out of it before its end or before whoever it is aimed at. What it has
     covered is counted (`a.run`), so that neither the frame's length nor how long the button is held can carry it past its end; an edge stops it as it stops a step (`brink`). It is paid by the metre: free, one who only holds
     the button won two bouts in ten in the tiltyard, and on main none. A charge that a wall or an edge has stopped for a tenth of a second is over: nobody runs on the spot, or pays for it (Session 4143) */
  rush(a, dt) {
    const [far, pace, tires] = a.def.rush;
    if (a.at) { a.shut = Math.hypot(this.pos.x - a.at[0], this.pos.z - a.at[1]) < a.at[2] * 0.25 ? (a.shut || 0) + dt : 0; if (a.shut > 0.1) a.run = far; }
    const t = this.target || (a.aim && !a.aim.dead ? a.aim : a.aim = this.assist(this.yaw)), left = this.stam > 0 ? Math.max(0, Math.min(far - (a.run || 0), t ? this.roomTo(t) : far)) : 0;
    a.pace = Math.min(damp(a.pace || 0, Math.min(pace * (this.wet > 0.45 ? 0.5 : 1), left * 14), 24, dt), left / Math.max(dt, 1e-4)); a.run = (a.run || 0) + a.pace * dt; this.vel.x = this.fx * a.pace; this.vel.z = this.fz * a.pace;
    a.at = a.pace > 2 ? [this.pos.x, this.pos.z, a.pace * dt] : null;
    if (a.pace > 0.3) this.spend(tires * a.pace * dt);
  }
  /* how far a blow is bent down to what it is aimed at, 0 to 1, where that is hide lying low before one: a sword at the breast went over the wreck's crab and a dagger
     over that again (Session 4067). The body is drawn bending to it (actors/anim.js), and it is the drawn blade that strikes */
  lowAt(t) {
    /* and over a great creature whose back is under the blade (a mimic's lid): what of it lies before one says how low (Session 4082) */
    if (t && !t.onSkin && G.Skin && G.Skin.of(t) && this.skinOf(t) !== null) return clamp((1.12 - (_b.y - this.pos.y)) / 0.5, 0, 1) * ((this.hand.near || 1.05) < 0.8 ? 1.2 : 0.6);
    return t && t.onSkin && t.aimAt ? clamp((1.05 - (t.aimAt.y - this.pos.y)) / 0.8, 0, 1) * ((this.hand.near || 1.05) < 0.8 ? 1.7 : 1) /* a short blade is taken lower */ : 0;
  }
  // draw the weapon and keep it out, or put it away. A named act: it is the hand's, and a host could send it on
  sheath(out) { this.armed = out; this.keepOut = out; if (!out) this.block = false; say('equip', this.pos, 0.6); G.emit('sheath', this, out); }
  /* what a move costs in breath: a shot from the Swallowtail Bow, nothing (`easy`: game/treasures.js; Session 3909) */
  tires(def) { return this.easy && def.shot && !def.word ? 0 : def.stam || 0; }
  /* and in magicka: a held cast of a staff or a wand. Its darts have none (MAGE, game/moves.js) */
  castCost(def) { return (def.mp || 0) * (this.mpMod || 1) * (this.casts && this.casts.cost || 1); }
  /* magicka back a second, once none has been spent for a moment: Fluent, the hand, Will (the level's page shows it: `foresee`, game/state.js) */
  mpBack() { return (this.mpRegen || 1.2) * (this.hand.mage ? MAGE.back : 1) * (this.mpAttr || 1); }
  // whether a move could begin now: what attack() refuses, asked without the refusal's cue
  canBegin(def) { return !(this.stam < 4 && this.tires(def)) && !(def.word ? this.mp < this.castCost(def) : def.shot && this.ammo && this.ammo() < 1); }
  /* whether the pace the body has would take it, this step, to where the ground lies more than BRINK.drop under the
     feet: the body's middle is what stands on a floor, so that is what is asked, BRINK.ahead in front of where it
     would be. Water bears a body up 1.25 m under its top, as in `physics` */
  brink(dt) {
    const sp = Math.hypot(this.vel.x, this.vel.z); if (sp < 0.05) return false;
    const z = Zones[this.zone], p = this.pos, k = dt + BRINK.ahead / sp, x = p.x + this.vel.x * k, zz = p.z + this.vel.z * k;
    let g = z.groundAt(x, zz, p.y + 0.6); if (z.open || z.water) { const w = z.decks && z.dry(x, p.y, zz) ? -1e9 : z.open ? waterAt(x, zz, p.y) : z.water(x, zz); if (g < w - 1.25) g = w - 1.25; }
    return p.y - g > BRINK.drop;
  }
  /* the blows made in the air (AIR, game/moves.js): whether one may be begun, and the one that is. Off a jump taken at a
     sprint and still carrying it, the leap's; else the fall's. One a jump: a second press in the air is not a second blow */
  aloft(afloat) { return !this.grounded && !afloat && !this.gliding && !!this.hand.fall && (this.vel.y > 1 || this.airT > AIR.after); }
  airStrike(wantYaw, has) {
    const I = Input; I.clear('attack'); I.clear('heavy'); if (this.airBlow) return false;
    const fast = this.offSp > AIR.off && Math.hypot(this.vel.x, this.vel.z) > AIR.leap.least;
    if (!this.attack(fast ? this.hand.leap : this.hand.fall, wantYaw, has)) return false;
    this.airBlow = true; this.act.carry = Math.hypot(this.vel.x, this.vel.z); G.emit('airBlow', this, this.act.def); return true;
  }
  /* a blow off a jump that has met nobody and goes into what is stood on: earth thrown up, more for a heavier thing, and the sound of it. The look and the sound only */
  grounds(d, at) { const w = d.post > 4 ? 1 : 0.5, soft = /grass|dirt|sand|snow|mud|leaf/.test(this.surface()); G.fx?.dust(at, Math.round(14 * w)); if (!soft) G.fx?.spark(at, 'block', Math.round(8 * w), this.fx, this.fz); say(soft ? 'body_slam' : 'block', at, soft ? 0.5 * w : 0.6); }
  /* whether the feet meet the ground within `secs`, falling as they are */
  landsIn(secs) { const z = Zones[this.zone]; let g = z.groundAt(this.pos.x, this.pos.z, this.pos.y); if ((z.open || z.tide) && g < this.waterY - 1.25) g = this.waterY - 1.25; return this.vel.y < 0 && this.pos.y + this.vel.y * secs - 0.5 * GRAV * secs * secs <= g; }
  roll(yaw) {
    if (this.stam < 4) { G.emit('nostam'); return; }
    this.spend(this.rollCost); this.act = null; this.block = false; this.mode = 'roll'; this.u = 0;
    this.hop = yaw === null; this.rollDur = this.hop ? 0.36 : 0.6; this.rollYaw = this.hop ? this.yaw : yaw;
    if (!this.hop) this.yaw = yaw;
    say('roll', this.pos); G.emit('rolled');
  }
  onHurt(from, def, kx, kz) { if (this.mode === 'dive' && G.waterfight) { this.combatT = G.t; G.waterfight.struck(this, kx, kz, def); G.emit('playerHurt'); say('hurt', this.pos); return; } /* (struck under water you are pushed, and stay under it: game/waterfight.js; Session 3920) */ if (G.schools && G.schools.firm(this, kx, kz)) return; /* stone (game/stoneway.js; its test links alone) */ super.onHurt(from, def, kx, kz); this.armed = true; this.combatT = G.t; G.emit('playerHurt'); say('hurt', this.pos); if (def && def.fell && from) this.floor(from, def, kx, kz); }
  /* knocked off your feet (FELL): launched back the way the blow went, limp, landing, lying, getting up. The state is
     the one an enemy's throw uses (actors/taken.js): nothing lands on one who is in it, and coming down costs nothing */
  floor(from, def, kx, kz) {
    const k = typeof def.fell === 'number' ? def.fell : 1, n = Math.hypot(kx, kz) || 1;
    const d = takenTake(this, from, 'pinned'); if (!d) return false;
    d.felled = true; d.rise = FELL.rise; this.felled = true; this.post = 0;
    takenFling(this, from, kx / n * FELL.fling * k, FELL.up * k, kz / n * FELL.fling * k);
    say('body_slam', this.pos, 0.7); G.emit('felled', this, from, def);
    return true;
  }
  /* thrown down by a blow and not yet up, or up for less than FELL.beat: whoever fights them begins no blow (actors/foes.js) */
  get floored() { return this.felled || G.t - this.fellUp < FELL.beat; }
  onStagger(dur) { if (this.down || this.mode === 'dive') { this.post = 0; return; } super.onStagger(dur); }
  onDie(from, kx, kz) {
    if (G.raid && G.raid.spare(this, from)) return;   /* raiders at sea want your purse first (game/raidyield.js; Session 3972) */
    if (G.ringOfShields && G.ringOfShields.spare(this, from)) return;   /* nobody dies in the Mark's ring of shields (world/mark-wild-ring.js; Session 4103) */
    /* killed in an enemy's hands, or by the blow its grab opens with: not dead until the move has been played out on
       the body and it has come to rest (actors/taken.js; Session 3441). The cry is now; the death is then */
    const d = this.down;
    if (!this.dying && from && from !== this && ((d && d.by === from && (d.phase === 'held' || d.phase === 'pinned')) || this.seize === from)) { this.dying = { from, t: G.t }; this.hp = 0; this.target = null; say('death', this.pos); G.emit('playerDying', from); return; }
    const was = this.dying;
    /* dead in the air (a head on a roof, a blow taken off a jump): the body falls as a body does, and the limp figure
       falls with it, hung on it until the ground has it (`airPin`, below; Session 3468) */
    this.deadAir = !was && !this.grounded;
    super.onDie(from, kx, kz); this.down = null; this.dying = null; this.deadT = 0; this.target = null; if (was) this.vel.set(0, 0, 0); else say('death', this.pos); G.emit('playerDead', from);
  }
  revive(x, z, yaw = 0) { this.rapt = false; this.knelt = null; this.dryT = -9; this.mend = null; this.warm = 0; this.boosts = null; this.dead = false; this.deadAir = false; this.felled = false; this.fellUp = -9; this.down = null; this.dying = null; this.mode = 'move'; this.hp = this.hpMax; this.stam = this.stamMax; this.mp = this.mpMax; this.flasks = this.flaskMax; this.post = 0; this.pos.set(x, Zones[this.zone].groundAt(x, z, 1e9), z); this.vel.set(0, 0, 0); this.yaw = yaw; this.act = null; this.anim.started = false; this.grounded = true; }

  update(dt) {
    const I = Input, ctl = G.control && !this.dead && !G.paused && !this.rapt /* held by an old stone's moment (fx/awaken.js; Session 3826): the view stays the hand's */, mv = this.mv, has = ctl && I.move(mv) && !(this.kneesT > G.t) /* the knees take the end of a slide (actors/climb.js; Session 3986) */, h = this.hand;
    const cy = G.cam.yaw, sn = Math.sin(cy), cs = Math.cos(cy);
    const wx = has ? -sn * mv[1] + cs * mv[0] : 0, wz = has ? -cs * mv[1] - sn * mv[0] : 0, wantYaw = has ? Math.atan2(-wx, -wz) : this.yaw;
    if (this.target && (this.target.dead || this.target.zone !== this.zone || this.dist(this.target) > (this.target.farLock || 34) /* (`farLock`: what goes off down a hall and comes back is not let go of; actors/leviathan.js) */)) { const o = this.target.dead ? (G.lock ? G.lock.after(this) /* whoever is in the fight and in sight (actors/lockon.js; Session 3857) */ : this.pickTarget()) : null; this.target = o; }
    if (this.target && (!shown(this.target) || Hold.lost(this, dt))) this.target = null;   /* out of sight too long (Session 3896) */
    const tgt = this.target;
    if (ctl && I.pressed('lock')) { this.target = tgt ? null : this.pickTarget(); if (this.target) { this.armed = true; this.combatT = G.t; say('ui_tick'); } }
    if (ctl && I.pressed('walk')) this.walk = !this.walk;
    if (ctl && I.pressed('sneak') && this.mode === 'move' && this.grounded && this.wet <= SWIM.deep) this.sneak = !this.sneak;
    if (this.sneak && (this.dead || this.wet > SWIM.deep || this.gliding)) this.sneak = false;
    /* the sheath button (his #399): the weapon is put away or drawn by hand. Drawn by hand it stays out until it is put
       away by hand; drawn by a blow or a guard it goes back of itself when the fight is over, as before. What the off
       hand holds is never put away by it */
    /* a chain that has been put down is put down for good by a roll, a guard, a jump, a drink or a blow taken; what it owes runs on (END) */
    if (this.owe > G.t + 3) this.owe = -9;   /* (the clock was set back: a new game, a measured run) */
    if (this.links && this.linkOf !== this.hand) { this.links = 0; this.owe = -9; }   /* another weapon taken up: a chain put down with the last one is not its debt */
    if (this.mode === 'hurt' || this.mode === 'stagger' || this.mode === 'down') this.broke = G.t;
    if (this.links && (this.mode === 'hurt' || this.mode === 'stagger' || this.mode === 'down')) { this.links = 0; this.owe = -9; }   /* broken off by a blow taken: that is price enough, and nobody gets up to find the next press refused */
    if (this.links && (G.t >= this.owe && !(this.act && !this.act.paid) || (this.mode !== 'move' && this.mode !== 'attack') || this.block || !this.grounded || (this.act && this.act.def === MOVES.drink))) this.links = 0;
    if (ctl && I.pressed('sheath') && this.weapon && this.mode === 'move' && this.grounded && !I.down('block')) this.sheath(!this.armed);
    this.atkHeld = ctl && (I.down('attack') || I.down('heavy')) ? this.atkHeld + dt : 0; if (!(this.atkHeld > 0)) this.winded = false;
    if (!(this.atkHeld > 0)) this.asked = false; else if ((I.pressed('attack') || I.pressed('heavy')) && !this.mayStrike()) this.asked = true;
    if (G.t - this.stamT > 0.75) this.stam = Math.min(this.stamMax, this.stam + (this.block ? 11 : 34) * this.regenK * (this.coldK || 1) /* cold (game/coldland.js; Session 3988) */ * (this.boosts && this.boosts.stam ? this.boosts.stam.k : 1) * dt);
    // the glide: in the air with jump held, once the leap has turned over. It ends on the ground, on letting go, or
    // when the magicka is gone, and it will not begin again on a pool that has just run dry.
    if (this.grounded || !(ctl && I.down('jump'))) this.glideOut = false;
    this.gliding = this.canGlide && ctl && !this.grounded && this.mode === 'move' && I.down('jump') && !this.glideOut && this.wet < 0.1
      && (this.gliding || (this.vel.y <= 0 && this.airT > 0.18 && this.mp > GLIDE.start));
    if (!this.gliding) { this.glideTurn = 0; this.onward = this.coasting = false; this.driftR = this.driftF = 0; this.hover = damp(this.hover || 0, 0, 6, dt); }
    /* food mends slowly (game/state.js, `useItem`; docs/design/healing.md): what it gave at once it gives over ten seconds
       of the game's own time, and health lost by any road since the last step stops what is left of it */
    /* what a changed drink leaves running (game/brew.js; Session 3458): its time, in the game's own seconds */
    if (this.boosts) for (const k in this.boosts) if ((this.boosts[k].left -= dt) <= 0 || this.dead) delete this.boosts[k];
    if (this.warm > 0) this.warm -= dt;
    if (this.mend) {
      const m = this.mend;
      if (this.dead || this.hp < m.at - 1e-6) { this.mend = null; if (!this.dead) G.emit('mendStopped'); }
      else { const g = Math.min(m.left, m.rate * dt, this.hpMax - this.hp); this.hp += g; m.left -= m.rate * dt; m.at = this.hp; if (m.left <= 1e-6 || this.hp >= this.hpMax) this.mend = null; }
    }
    if (this.grounded) this.glideAim = 0;
    /* with a staff or a wand in the hand, a second after the last of it was spent and with both feet down, magicka comes back
       faster than with anything else (MAGE, game/moves.js). In any other hand, in the air, or sooner, it trickles. A dart
       spends none, so it holds nothing up; a guard slows the breath that pays for it, a ward's too, and not this */
    if (this.gliding || this.swift > 0 || (this.act && this.act.def.mp && !this.act.fired)) this.mpT = G.t;
    if (!this.gliding && this.charge < 0 && !(this.swift > 0)) this.mp = Math.min(this.mpMax, this.mp + this.mpBack() / (h.mage && !(this.grounded && G.t - this.mpT > MAGE.wait) ? MAGE.back : 1) * (this.well || 1) /* by the Standing Stones' middle stone (world/circle.js; Session 3483) */ * (this.boosts && this.boosts.mp ? this.boosts.mp.k : 1) * dt);
    this.iframe = false;
    if (this.grounded && !this.steep) this.coyote = 0.1; else this.coyote -= dt; /* no footing on a face too steep to walk: actors/actor.js */
    if (this.armed && !this.keepOut && !this.inCombat() && !tgt && this.mode === 'move') this.armed = false;
    let sprint = false;

    if (this.grounded) { this.rollAsk = -1; this.leaping = false; this.stilled = false; this.airBlow = false; this.offSp = Math.hypot(this.vel.x, this.vel.z); /* the pace the feet leave the ground with (AIR, game/moves.js) */ }
    /* a charge is lost with the footing, to a blow, or to another move begun (LEAP) */
    if (this.charge >= 0 && (this.mode !== 'move' || !ctl || this.coyote <= 0 || this.wet > SWIM.deep /* (begun in the shallows and gathered through a wave that washes over the rock: it was dropped at 0.6, its magicka gone; Session 3860) */)) this.charge = -1;
    /* in the air and pressed toward a ledge within reach: its edge is taken (MANTLE) */
    if (this.mode === 'move' && ctl && has && !this.grounded && !this.gliding && (this.grip || this.vel.y > -MANTLE.fast) && (this.grip || this.stam >= MANTLE.stam) && this.wet < 0.1) { const L = this.ledge(wantYaw) || (this.grip ? this.caught(wantYaw, dt) : null); if (L) this.mantle(L, wantYaw); }
    /* and out of the water, where a place says so and nowhere else (`landings` of its zone, circles; Session 3761): what lies level with the water is a step of a
       metre and a quarter to one who swims, so the Vault's landing, just awash, was a wall. Swum at, it is climbed out on to */
    if (this.wet > SWIM.deep && this.mode === 'move' && ctl && has && !this.act && !this.block && (Zones[this.zone].landings || []).some((q) => Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < q.r)) { const L = this.ledge(wantYaw, SWIM.out); if (L) this.mantle(L, wantYaw); }
    const afloat = this.wet > SWIM.deep; this.afloat = afloat;
    if (G.diving) G.diving.ask(this, dt, ctl, afloat);   /* under the water, on its test links alone (game/diving.js; Session 3614) */
    if (G.waterfight) G.waterfight.tick(this, dt, afloat);   /* a blow in the water, on it and under it (game/waterfight.js; Session 3920) */
    /* the wind's run is lost to anything but running (SWIFT), and a pool run dry is forgiven when the key is let go */
    if (!(ctl && I.down('sprint'))) this.swiftOut = false;
    if (this.mode !== 'move') this.swift = Math.max(0, this.swift - dt / SWIFT.fall);
    if (this.mode === 'move') {
      this.block = ctl && I.down('block') && this.grounded && !(this.guardOff > G.t);   /* `guardOff`: until when it is held aside by another's hand (actors/faolchu.js; Session 3681) */
      if (ctl && I.pressed('block')) { this.parryT = G.t; this.armed = true; this.combatT = G.t; }
      sprint = ctl && I.down('sprint') && has && !this.block && this.grounded && (this.stam > 1 || !(afloat || this.inCombat()));
      if (sprint) this.sneak = false; this.sprints = sprint ? G.t : -9;   /* (asked by a wind: actors/leviathan-wind.js) */
      let sp = (this.sneak ? CROUCH.pace : this.block ? 2.1 : sprint ? 7.3 : this.walk ? 1.9 : 4.9) * this.speedK; if (this.chill > G.t && this.chill < G.t + 9) sp *= 0.55; /* gone over by a water wisp (actors/gate-wisps.js; Session 3680, its test link alone) */ if (this.mire) sp *= this.mire;   /* ground that holds the feet: a nest's strands (world/nests.js; Session 3449) */
      if (afloat) sp = (this.block ? 1.05 : sprint ? SWIM.fast : SWIM.speed) * this.speedK * (this.swims || 1); else if (this.wet > 0.45) sp *= this.swims ? 0.75 : 0.5; /* (`swims`: the Otterskin Boots, game/treasures.js) */
      /* the wind's run (SWIFT): gathered with the feet down, kept through a jump, paid in magicka for as long as it is run on */
      const windy = this.canSwift && ctl && I.down('sprint') && has && !this.block && !this.swiftOut && this.wet < 0.45 && (sprint || (!this.grounded && this.swift > 0 && !this.gliding && !this.leaping)) && (this.swift > 0 || this.mp > SWIFT.start);
      if (windy) { if (this.grounded) this.swift = Math.min(1, this.swift + dt / SWIFT.rise); this.mp = Math.max(0, this.mp - SWIFT.cost * this.swift * dt); if (this.mp <= 0) this.swiftOut = true; sp = lerp(7.3, SWIFT.speed, this.swift) * this.speedK; }
      else this.swift = Math.max(0, this.swift - dt / SWIFT.fall);
      if (G.schools) sp = G.schools.pace(this, sp, sprint, dt);   /* and stone's charge (game/stoneway.js; its test links alone) */
      const sw = this.swift;
      if (sprint && ((afloat && !this.swims) || (!afloat && this.inCombat() && sw < 1))) this.spend((afloat ? SWIM.stam * (this.warm > 0 ? 0.5 : 1) /* (Orla's soup: game/state.js, `warm`) */ : 9 * (1 - sw)) * dt);
      /* running hard is what teaches Athletics: every ten metres of it is one use (game/quests.js) */
      if (sprint) { this.ran = (this.ran || 0) + Math.hypot(this.vel.x, this.vel.z) * dt * (1 - sw); if (this.ran >= 10) { this.ran -= 10; G.emit('ran'); } }
      /* a leap that comes where the great jump is not to be had goes out (STILLS), and is a fall from there, a soft one */
      if (this.leaping && !this.grounded && !this.stilled && stillAt(this.zone, this.pos.x, this.pos.z)) { this.stilled = true; G.sound?.play('still'); G.emit('stilled', this); }
      const fly = this.leaping && !this.grounded && !this.stilled, acc = this.grounded ? lerp(13, SWIFT.grip, sw) * (this.slick || 1) /* ice underfoot (actors/ice.js; Session 3592) */ : fly ? LEAP.steer : this.breach ? G.diving.LEAP.steer /* thrown out of the water (game/diving.js; Session 3648) */ : 2.5; if (fly) sp = LEAP.air; /* a leap is steered in the air */
      if (this.gliding) {
        // borne forward the way the body lies. It runs on magicka as a sprint runs on stamina, and it never climbs (the
        // fall is held in Actor.physics). Left and right bank it: the stick's side is a rate of turn, eased in and out
        // as a bank is and kept for as long as the stick is held with forward, and the camera comes round with it (Cam.update). It
        // was a heading to turn to, so a held key turned the body a quarter round and then flew straight. Forward
        // alone still brings it round to where the stick points, at a glider's rate and no faster.
        // The mouse is a stick as well (`glideAim`, kept by Cam.update): the view pushed to one side is a bank to that
        // side, held for as long as the view is left there, and brought back to the middle it is straight flight. While
        // it is off the middle, forward does not bring the body round to the view: that was what ended a bank made
        // with the mouse after a moment (his second note of 9 Dec). About the middle the stick forgets what little it
        // holds, so the middle is always where the view is.
        // With no way asked for it goes nowhere (his note of 26 Dec 2026: "You should be able to glide in place"; Session
        // 3664): what way it has dies away over a second or so, it stands upright on the air and sinks as gently as it
        // did, the view is free, and the body comes round to it slowly, so that forward then is the way you look.
        // Back, left or right without forward is a drift (his note of 26 Dec 2026: "glide directionally / strafe glide";
        // Session 3677): the body goes that way at `GLIDE.drift` and goes on facing the way you look. What decides is
        // whether forward is held (`onward`), never the pace. From full flight nothing snaps: back brakes first, and a
        // side alone goes on being the bank it was for as long as there is a flight's way on, less of it as that dies,
        // and is the drift to that side by the time it has.
        const onward = this.onward = has && mv[1] > (this.onward ? 0.25 : 0.4) * Math.hypot(mv[0], mv[1]), adrift = has && !onward;
        /* the sprint in any direction (his note of 27 Dec 2026: "I'd like to still be able to 'sprint' in each direction") */
        const quick = I.down('sprint') && has, aftK = Math.max(0, -mv[1] / (Math.hypot(mv[0], mv[1]) || 1)), dsp = GLIDE.drift * (quick ? lerp(GLIDE.fast, GLIDE.aft, aftK * aftK) : 1), gsp = onward ? GLIDE.speed * (quick ? GLIDE.fast : 1) : 0;
        this.mp = Math.max(0, this.mp - GLIDE.cost * (this.buoy || 1) * (quick ? GLIDE.burn : 1) * dt); if (this.mp <= 0) this.glideOut = true;
        const way = smooth(6, 10, this.vel.x * this.fx + this.vel.z * this.fz), side = has && Math.abs(mv[0]) > 0.2 ? clamp(mv[0] * 1.42, -1, 1) * (onward ? 1 : way) : 0;
        this.hover = damp(this.hover || 0, onward ? 0 : 1, onward ? 5 : 2.6, dt); if (!onward) this.glideAim = 0;
        const off = Math.abs(this.glideAim) - GLIDE.dead, aim = off > 0 ? Math.sign(this.glideAim) * off / (1 - GLIDE.dead) : 0;
        if (!aim) this.glideAim = damp(this.glideAim, 0, 3, dt);
        this.glideTurn = damp(this.glideTurn, clamp(aim - side, -1, 1) * GLIDE.bank, 5, dt); this.yaw += this.glideTurn * dt;
        if (onward && !side && !aim) this.yaw += clamp(angDelta(this.yaw, wantYaw), -GLIDE.turn * dt, GLIDE.turn * dt);
        if (!onward) { const q = adrift ? 1 : 0.7; this.yaw += clamp(angDelta(this.yaw, G.cam.yaw) * (adrift ? 3 : 2), -GLIDE.turn * q * dt, GLIDE.turn * q * dt); }
        if (onward) this.coasting = true; else if (adrift) this.coasting = false;
        if (adrift) {
          const gx = wx * dsp - this.vel.x, gz = wz * dsp - this.vel.z, d = Math.hypot(gx, gz), most = lerp(GLIDE.push, GLIDE.brake, smooth(dsp, dsp + 2.5, Math.hypot(this.vel.x, this.vel.z)));
          if (d > 1e-5) { const k = Math.min(d * (1 - Math.exp(-5 * dt)), most * dt) / d; this.vel.x += gx * k; this.vel.z += gz * k; }
        } else { const k = onward ? 2.4 : this.coasting ? 1.7 : 3.4; this.vel.x = damp(this.vel.x, this.fx * gsp, k, dt); this.vel.z = damp(this.vel.z, this.fz * gsp, k, dt); }
        /* which way the body is asked to lean, in its own space (right, and forward), for actors/anim.js */
        const cs3 = Math.cos(this.yaw), sn3 = Math.sin(this.yaw); this.driftR = adrift ? wx * cs3 - wz * sn3 : 0; this.driftF = adrift ? -wx * sn3 - wz * cs3 : 0;
      } else {
        if (this.icy && G.schools) G.schools.skate(this, dt, wx, wz, has, sprint);
        else { this.vel.x = damp(this.vel.x, wx * sp, acc, dt); this.vel.z = damp(this.vel.z, wz * sp, acc, dt); }
        if (tgt && !sprint) this.yaw = dampAngle(this.yaw, this.yawTo(tgt), 12, dt);
        else if (has) this.yaw = dampAngle(this.yaw, wantYaw, afloat ? 5 : sprint ? 9 : 13, dt);   /* (a swimmer comes round as a body does in water; Session 3648) */
      }
      if (afloat && G.waterfight && G.waterfight.asked(this, dt, ctl, mv, has, false)) { /* a blow made treading water, and nothing of the land's (Session 3920) */ }
      else if (ctl) {
        if (G.schools && G.schools.asked(this, dt, wx, wz, has)) { /* a school's power (game/schools.js; its test links alone) */ }
        else if (this.canLeap && this.leapStep(dt, wx, wz, has)) { /* taken */ }
        else if (!this.canLeap && I.buffered('jump', 0.13) && this.coyote > 0 && this.stam > 2 && this.wet < 0.6) { this.vel.y = JUMP; this.grounded = false; this.airT = 0; this.coyote = 0; this.spend(this.inCombat() ? 6 : 0); say('jump', this.pos); G.emit('jumped'); }
        /* in the air the dodge is the asking for a roll on landing, and only the first of a fall counts (onLand, ROLL_SAVE) */
        else if (!this.grounded && I.pressed('dodge')) { I.clear('dodge'); if (this.rollAsk < 0) this.rollAsk = this.airT; }
        else if (this.grounded && !afloat && I.buffered('dodge', 0.2)) this.roll(has ? wantYaw : null);
        else if (this.grounded && this.mayStrike() && I.buffered('heavy', this.keeps(0.2))) this.attack(h.held, wantYaw, has); /* asked in this order: `buffered` takes the press it finds */
        else if (this.aloft(afloat) && this.mayStrike() && (I.buffered('attack', 0.2) || I.buffered('heavy', 0.2))) this.airStrike(wantYaw, has);
        else if ((this.mayStrike() || this.opened(wantYaw, has)) && I.buffered('attack', this.keeps(0.2))) {
          /* (one who shoots answers where the view points, as all their shots go: at what is locked, or what the middle of the screen is on; Sessions 3896 and 3956) */
          const st = this.opened(wantYaw, has);
          /* the answer: once at a foe whose footing is broken, and once at one whose blow has just been turned (actor.js, OPEN) */
          if (st) { st.riposted = this.attack(h.answer, this.yawTo(st), true); if (st.riposted) { const a = this.act; if (!a.def.shot) a.aim = st; st.openT = -9; /* at a foe that stands no higher than your chest, a wolf, the answer is made low (`low`, moves.js): all but the axe's passed over its back */ if (a.def.low && st.height < LOW) a.keys = a.def.low; /* marked for the eye and the ear: the foe stays open to the eye until it lands */ a.answer = true; st.reelT = Math.max(st.reelT, G.t + (a.def.hit ? a.def.hit[1] : a.def.loose || 0.3) + 0.12); say('riposte', this.pos); } }
          else if (!this.attack(sprint && Math.hypot(this.vel.x, this.vel.z) > 6 ? h.moving : this.links && !this.shoots ? this.link : h.quick, wantYaw, has) && h.mage) this.winded = true;
        }
        /* asked for while the breath ran, and the button still down as it ends: the held blow */
        else if (this.asked && this.grounded && this.mayStrike() && this.atkHeld > 0.15 && this.canBegin(MOVES[h.held])) this.attack(h.held, wantYaw, has);
        /* no stamina for a dart, and the button still down: the held cast asks none, and begins (Session 3927) */
        else if (this.winded && this.grounded && this.atkHeld > 0.15 && this.canBegin(MOVES[h.held])) { this.winded = false; this.attack(h.held, wantYaw, has); }
        else if (I.pressed('flask') && this.grounded && !(I.pad && G.prompt && G.prompt.trade) /* (before one who trades a pad's Y is that: game/trade.js) */) this.drink();
        else if (I.pressed('spell') && this.grounded) this.cast();
      }
    } else if (this.mode === 'attack') {
      const a = this.act, d = a.def;
      if (d.hold && !a.released) {
        /* a heavy blow is gathered for most of a second and then goes of itself, or as its charge ends if that is later (`rush`; it gathers no more harm by it); a drawn bow is held
           for as long as the breath lasts, full after half a second */
        const full = a.held >= 0.85;
        if (this.atkHeld > 0 && (d.drawn ? !d.breath || this.easy || this.stam > 0 : !full || (a.pace > 0.5 && a.held < d.rush[3]))) {
          if (a.t >= d.hold) {
            a.t = d.hold; a.held += dt;
            if (d.drawn) { const fill = 0.5 * (d.word && this.casts && this.casts.gather || 1); a.charge = 1 + Math.min(a.held / fill, 1) * (HELD - 1); if (d.breath && !this.easy) this.spend(d.breath * dt); if (a.held >= fill && !a.glow) { a.glow = true; say('ui_tick'); } }
            else { if (!full) a.charge = 1 + a.held * 0.55; if (a.held > 0.3 && !a.glow) { a.glow = true; G.fx?.charge(this); } }
          }
        }
        else if (a.t >= d.hold) a.released = true;
      }
      /* a tap that is held becomes the held blow, if the held blow can begin. With too little magicka for the gathered
         cast the dart that was tapped goes as a dart, and the bar says why, once. (His note of 9 Dec: the cast was refused
         and the dart set back to its start on every frame the button was down, the bar shaken each time) */
      /* `kept`: the button that threw this blow has not been let go since. `told`: it has been down too long for a tap.
         `can`: there is the breath and the footing for the held blow */
      const at = d.hit ? d.hit[0] : d.loose, told = this.atkHeld > (d.told || d.heavyAt + 0.03), can = (this.stam > 8 || MOVES[h.held].mp > 0) && this.grounded; if (!(this.atkHeld > 0)) a.kept = false;
      const turn = d.heavyAt && a.t >= d.heavyAt && a.t < at && told && can;
      if (turn && !a.short && !this.canBegin(MOVES[h.held])) { a.short = true; G.emit(MOVES[h.held].word ? 'nomp' : 'nostam'); }
      if (turn && !a.short) { this.stam += d.stam; this.attack(h.held, wantYaw, has); this.act.t = 0.1; }
      else {
        if (d.shot && !a.fired && a.mark !== this.target) a.aim = a.mark = this.target;   /* a lock taken or let go with the shot not yet gone (Session 3896) */
        if (d.shot && !a.fired && !(a.aim && !a.aim.dead)) a.aimYaw = G.cam.yaw;
        if (a.t < (d.hit ? d.hit[0] : d.fire || d.loose || 0)) { const ay = a.aim && !a.aim.dead ? this.yawTo(a.aim) : has && d.hit ? wantYaw : a.aimYaw; if (ay === +ay) this.yaw = dampAngle(this.yaw, ay, 15, dt); }
        /* the step is measured as it begins, and not when the blow did. A slow blow steps a quarter of a second after it
           starts, and a held one whenever it is let go: measured at the start, it went to where the foe had been, so a
           blow wound up beside a wolf that had since backed off did not step at all and fell short (his note of 9 Dec on
           the axe and the mace: "the power attacks not lunging forward") */
        if (d.lunge && !a.stepped && a.t + dt * a.rate >= d.lunge[0] && !(d.hold && !a.released)) {
          a.stepped = true; const t = this.target || (a.aim && !a.aim.dead ? a.aim : this.assist(this.yaw));
          if (t) { a.low = this.lowAt(t); a.lungeK = this.stepK(t, d); if (!a.aim || a.aim.dead) a.aim = t; } else a.lungeK = 1;
        }
        if (d.lunge && d.hold && !a.released) a.lungeK = 0;   /* and none of it while the blow is held: a sword's step begins at the very moment it is held at, and was taken for as long as it was, seven metres and more (found in Session 4070; mended in 4077) */
        /* a blow in the air (AIR): it is held up until the ground is a blade's time off, and comes down as the feet do */
        if (d.air) { if (!a.down && (this.grounded || this.landsIn(d.lead))) a.down = true; a.rate = !a.down && a.t >= d.fall ? 0 : 1; /* and the leap's finds its mark as it flies, if it had none when it was begun */ if (d.air === 'leap' && !this.grounded && !(a.aim && !a.aim.dead)) a.aim = this.target || this.assist(this.yaw, AIR.leap.seek); }
        const vx = this.vel.x, vz = this.vel.z, t0 = a.t, alive = this.runMove(dt);
        if (d.rush && !a.released && alive && a.held > 0) this.rush(a, dt);
        if (!a.paid && a.t >= Math.min(d.hit ? d.hit[1] : d.loose || 99, d.chain || 99)) this.owes(a);
        /* and a blow's own step never carries the feet off a height (BRINK; the critic, 23 and 24 Dec: a tap of attack and
           then of heavy on the watchtower's top walked a player off it, eleven metres and 37 health). The step is cut
           short at the edge and the blow is struck from there; a walk, a roll and a jump go over an edge as they did */
        if (this.icy && this.grounded && G.schools) G.schools.slide(this, vx, vz, dt, wx, wz); /* on the schools' ice a blow does not stop the feet */ else if (this.grounded && !d.air && this.brink(dt)) { this.vel.x = 0; this.vel.z = 0; }
        /* and neither stops the body in the air: the fall's keeps the way it had, the leap's goes the way it faces */
        /* and with nobody under it, it goes into the ground */
        if (d.air && !a.met && this.grounded && a.t >= d.hit[1] - 0.02) { a.met = true; if (!a.hit.size && this.anim.blade(_a, _b) && _b.y < this.pos.y + 0.45) this.grounds(d, _b); }
        if (d.air && !this.grounded) { if (d.air === 'leap') { /* and no nearer the one it is thrown at than the weapon's own distance */ const t = a.aim && !a.aim.dead ? a.aim : null, c = t && this.dist(t) - girth(t) < (h.near || 1.05) ? 0 : a.carry; this.vel.x = this.fx * c; this.vel.z = this.fz * c; } else { this.vel.x = vx; this.vel.z = vz; } }
        /* a quick blow does not land while the button that threw it is still down and a held blow could follow: it
           waits a hair short of landing until a tap or a hold is told, and no frame carries it past the moment it
           turns. Let go, it lands at once; held, it becomes the held blow next frame. (His note of 10 Dec: with the
           dagger a held button gave the stab and no more. The stab lands at 0.10 s and a hold was told at 0.12, so the
           stab had always landed first, but for one frame's length in a thousand. Nothing is held up for the other
           weapons, whose first blows land later than a hold is told; for them this only stops a long frame stepping
           over the turn) */
        if (d.heavyAt && a.kept && !a.short && alive && t0 < at && a.t >= at && can && this.canBegin(MOVES[h.held])) a.t = at - 0.001;
        if (d.fire && !a.fired && a.t >= d.fire) { a.fired = true; G.emit('castFire', this); }
        if (d.loose && !a.fired && a.t >= d.loose) { a.fired = true; G.emit('loose', this, a); }
        /* a draw can be let down, into a roll or behind the stave, and the arrow stays in the quiver */
        if (d.drawn && !a.fired && ctl && alive) { if (I.buffered('dodge', 0.2)) this.roll(has ? wantYaw : null); else if (I.pressed('block')) { this.act = null; this.mode = 'move'; this.parryT = G.t; } }
        /* a shot is made at a walk from its first moment to its last, a bow's as a staff's: a snap at a dart's pace, a
           drawn arrow at a gathered cast's, and neither stops the feet once it has gone (his note of 9 Dec on the bow) */
        if (d.walk && alive && this.act === a) { this.vel.x = damp(vx, wx * d.walk, 10, dt); this.vel.z = damp(vz, wz * d.walk, 10, dt); }
        if (d === MOVES.drink) { this.vel.x = damp(this.vel.x, wx * 1.8, 10, dt); this.vel.z = damp(this.vel.z, wz * 1.8, 10, dt); if (a.t > 0.45 && a.t < 0.95) this.hp = Math.min(this.hpMax, this.hp + this.flaskHeal * dt / 0.5); }
        if (alive && a.t >= (d.chain || 9) && ctl && !(d.air && !this.grounded)) {
          if (this.mayStrike() && I.buffered('attack', 0.4)) this.attack(this.further(d) || d.next, wantYaw, has);
          else if (this.mayStrike() && I.buffered('heavy', 0.4)) this.attack(h.held, wantYaw, has);
          else if (I.buffered('dodge', 0.3)) this.roll(has ? wantYaw : null);
          else if (I.down('block')) { this.act = null; this.mode = 'move'; this.parryT = G.t; }
          else if (has && a.t > d.chain + 0.14) { this.act = null; this.mode = 'move'; }
        }
        if (!this.act && this.mode === 'attack') this.mode = 'move';
      }
    } else if (this.mode === 'roll') {
      this.u += dt / this.rollDur; const k = this.u;
      const sp = this.hop ? -6.6 * (1 - k * 0.6) : 8.0 * (k < 0.62 ? 1 : 1 - (k - 0.62) / 0.38 * 0.72);
      this.vel.x = -Math.sin(this.rollYaw) * sp; this.vel.z = -Math.cos(this.rollYaw) * sp;
      this.iframe = this.hop ? k > 0.05 && k < 0.6 : k > 0.08 && k < 0.58 + this.slip / this.rollDur;
      if (k >= 1) { this.mode = 'move'; this.u = 0; if (ctl && this.mayStrike() && I.buffered('attack', 0.3)) this.attack(h.moving, wantYaw, has); }
    } else if (this.mode === 'hurt' || this.mode === 'stagger') {
      this.mt -= dt; this.vel.x = damp(this.vel.x, 0, 7, dt); this.vel.z = damp(this.vel.z, 0, 7, dt);
      if (this.mt <= 0) this.mode = 'move';
      else if (this.mode === 'hurt' && this.mt < 0.12 && ctl && I.buffered('dodge', 0.25)) this.roll(has ? wantYaw : null);
    } else if (this.mode === 'down') {
      /* taken off your feet: held, thrown, lying, getting up (actors/taken.js). Nothing is read from the keys */
      if (ctl && this.down && this.down.bound && I.pressed('attack')) takenPull(this);   /* but, bound, the presses that work it loose (Session 3449) */
      if (ctl && this.down && this.down.braced && I.pressed('attack')) this.down.shove = G.t;   /* pinned under a spider, a press is a shove that is seen (actors/bound.js; Session 3496) */
      if (this.down) takenTick(this, dt);
      if (this.felled && !this.down) { this.felled = false; this.fellUp = G.t; }
    } else if (this.mode === 'mantle') {
      /* up, then on: the feet come up to the top over the first seven tenths, and the body goes onto it over the last half */
      const m = this.man, up0 = tall(m); if (up0) this.u = goUp(m, this.u, dt, ctl && I.down('sprint')); /* up a whole ladder, at a climber's pace (actors/climb.js; Session 3955) */ else this.u += dt / (m.secs || MANTLE.secs) /* (a longer pull says how long: the rungs under the Vault's flood door, Session 3678) */; const k = Math.min(this.u, 1), y0 = up0 && !m.on ? m.y0 + (m.s || 0) : m.y0, up = up0 ? (m.on ? k : smooth(LAST.u, 0.7, k)) : smooth(0, 0.7, k), on = up0 && m.on ? k : smooth(0.5, 1, k);
      this.pos.set(lerp(m.x0, m.x, on), m.rise ? (k < 0.78 ? lerp(y0, m.y + m.rise, smooth(up0 ? LAST.u : 0, 0.62, k)) : m.y + m.rise * (1 - smooth(0.78, 1, k))) : lerp(y0, m.y, up), lerp(m.z0, m.z, on)); /* `rise`: a rail to go over that stands so much higher than the place beyond it (Session 3905) */ this.vel.set(0, 0, 0);
      if (k >= 1) { this.mode = 'move'; this.u = 0; this.grounded = true; this.airT = 0; this.rollAsk = -1; say(this.surface(), this.pos, 0.5); }
    } else if (this.mode === 'power') { if (!G.schools || !G.schools.powered(this, dt, ctl)) this.mode = 'move';   /* flying as fire, or come down as it (game/schools.js; its test links alone) */
    } else if (this.mode === 'dead') {
      this.u += dt; this.deadT += dt; this.vel.x = damp(this.vel.x, 0, 5, dt); this.vel.z = damp(this.vel.z, 0, 5, dt);
    } else if (this.mode === 'dive') { G.diving.swim(this, dt, ctl, mv, has);
    } else if (this.mode === 'talk') {
      this.vel.x = damp(this.vel.x, 0, 12, dt); this.vel.z = damp(this.vel.z, 0, 12, dt); this.block = false;
      if (this.faceTo) this.yaw = dampAngle(this.yaw, yawTo(this.pos.x, this.pos.z, this.faceTo.x, this.faceTo.z), 8, dt);
    } else if (this.mode === 'rest' || this.mode === 'ride' /* in the saddle: the horse is what moves (game/ride.js; Session 3517) */) { const w = this.mode === 'ride' && this.riding && this.riding.walk; this.vel.set(w ? w[0] : 0, 0, w ? w[1] : 0) /* (the steps to a horse's side are the walker's own: the riding moves the body and this is only what the legs are drawn by; Session 3533) */; this.block = false; this.grounded = true; this.airT = 0; }
    /* the way down into a rest takes REST_BODY.down seconds and the way up out of it REST_BODY.up; the body is where game/rest.js puts it */
    this.restK = clamp(this.restK + dt / (this.mode === 'rest' && !this.restUp ? REST_BODY.down : -REST_BODY.up), 0, 1);
    /* spent, the air lets go and the whole weight comes back: a long fall kills a glider as it kills anyone (Michael's 2B,
       8 Dec). Letting go to drop and holding again to be caught is how a careful one comes down with magicka in hand. */
    this.sprinting = sprint; this.sink = this.gliding ? GLIDE.sink * (this.soar || 1) : 0; /* (`soar`: the Cloak of the Five Rings, game/treasures.js) */
    /* rising air carries a glider up, and nobody else (his answer of 8 Dec: lift comes from the world; game/lifts.js) */
    this.lift = this.gliding ? liftAt(G.zone, this.pos.x, this.pos.y, this.pos.z) : 0; if (this.lift > 0) liftHold(G.zone, this.pos, this.vel, dt); /* a hall's column holds what it lifts (Session 3490) */
    /* what a bow in the hand is doing: `drawing` while an arrow is on the string (a shield comes up against it), `aiming`
       while a full draw is held (the camera comes in over the shoulder), and how far up or down the shot is pointed */
    const shot = this.mode === 'attack' && this.act && this.act.def.shot && !this.act.fired ? this.act : null, at = shot && shot.aim && !shot.aim.dead ? shot.aim : null;
    this.drawing = !!shot; this.aiming = !!shot && !!shot.def.drawn;
    this.aimPitch = !shot ? 0 : at ? Math.atan2((at.aimAt ? at.centre(_a).y : at.pos.y + at.height * 0.6) - this.pos.y - 1.43, Math.max(this.dist(at), 0.5)) : clamp(0.03 - G.cam.pitch, -0.7, 0.9);
    /* a body going up onto a ledge is carried there: nothing falls and nothing is pushed while it is */
    const px0 = this.pos.x, pz0 = this.pos.z;
    /* nothing lands for a moment on one who has just got up (TAKEN.grace) */
    if (G.t < this.upT) this.iframe = true;
    if (this.mode !== 'mantle' && this.mode !== 'rest' && this.mode !== 'ride' && !(this.down && this.down.phase === 'held') && !this.borne && this.mode !== 'dive' && !this.drowned) this.physics(dt);
    /* how fast the body has truly gone, whatever it was pushed at: a drift that a wall has stopped leans little (Session 3677) */
    if (this.gliding && dt > 0) this.gone = damp(this.gone || 0, Math.min(Math.hypot(this.pos.x - px0, this.pos.z - pz0) / dt, 30), 8, dt); else this.gone = 0;
    if (this.drowned) G.diving.settle(this, dt);
    this.tickBody(dt);
    if (this.post > 0 && G.t - this.postT > 1.5) this.post = Math.max(0, this.post - 25 * dt);

    const s = this.st, hop = this.mode === 'roll' && this.hop;
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.vy = this.vel.y;
    /* one who died in the air is drawn as a thrown body is, limp and hung by the hips on where the body is, until it
       has come down: the limp figure of the dead begins at rest and falls at its own pace, and it hung under the roof
       for seconds after the body had left it (Michael, 23 Dec 2026: "Body gets stuck in the ceiling, does not ragdoll
       down until several seconds later") */
    if (this.deadAir && (!this.dead || this.grounded || this.wet > 0.3 || this.deadT > 8)) this.deadAir = false;
    const hung = this.dead && this.deadAir; if (hung) { const a = this.airPin; a.pin.x = this.pos.x; a.pin.y = this.pos.y + 0.95; a.pin.z = this.pos.z; }
    const rise = riseOf(this); s.limp = hung ? this.airPin : this.dead ? null : limpOf(this); s.rise = rise;
    s.mode = hung ? 'air' : this.dead ? 'dead' : rise >= 0 && rise < 0.5 ? 'stagger' : this.mode === 'roll' && !hop ? 'roll' : this.mode === 'stagger' ? 'stagger' : this.mode === 'mantle' || (!this.grounded && this.airT > 0.09) ? (this.gliding || this.missile ? 'glide' : 'air') : 'move'; s.missile = this.missile; s.dive = this.dive || 0; s.hover = this.hover || 0; s.driftR = this.gliding ? this.driftR : 0; s.driftF = this.gliding ? this.driftF : 0; s.gone = this.gone || 0; s.gazeYaw = this.gliding ? angDelta(this.yaw, G.cam.yaw) : 0; s.gazePitch = this.gliding ? 0.12 - G.cam.pitch : 0;
    if (G.diving && (this.mode === 'dive' || this.breach)) G.diving.pose(this, s, dt);
    const man = this.mode === 'mantle';
    /* afloat and under way, with no blow or guard in hand: the swimmer's lie, and a stroke heard each time it comes round */
    const swim = afloat && s.mode === 'move' && this.mode === 'move' && !this.act && !this.block && Math.hypot(this.vel.x, this.vel.z) > 0.6; this.swimming = swim;
    /* and afloat with nothing in hand and nowhere to go, the same body treading water (actors/underwater-pose.js; Session 3648) */
    s.tread = !swim && afloat && s.mode === 'move' && this.mode === 'move' && !this.act && !this.block && (!this.armed || !!G.waterfight) && !this.pose; if (s.tread) s.mode = 'swim';
    if (swim) { s.mode = 'swim'; this.strokeT = (this.strokeT || 0) + dt * (sprint ? 1.4 : 1); if (this.strokeT >= SWIM.stroke) { this.strokeT -= SWIM.stroke; say('step_water', this.pos, 0.5); } } else this.strokeT = SWIM.stroke * 0.6;
    s.strike = G.waterfight ? G.waterfight.pose(this, dt) : null; if (s.strike && this.mode === 'move' && s.mode === 'swim') { s.tread = true; }   /* (Session 3920) */
    s.breath = this.breath; s.stay = this.stay; s.u = this.u; s.armed = this.armed; s.block = this.block; s.action = this.act; s.fall = this.fallDir; s.easy = G.opening ? this.atEase || 0 : 0; s.gesture = man ? 'mantle' : this.pose || null /* `pose`: hands asked for by a scene (game/feast.js, Session 3431) */; s.reach = man ? this.man.y + (this.u < 0.78 ? this.man.rise || 0 : 0) - this.pos.y : 0; s.climb = (man ? this.man.way : this.mode === 'ride' ? this.hung : null) || null; s.climbOn = man && !!this.man.on; s.lip = man ? this.man.lip || null : null; s.deck = man ? this.boarding || this.deck || null : null; /* what is climbed, for the body to be laid on (actors/climb.js; Session 3905) */ s.sneak = this.sneak && this.mode !== 'mantle';
    /* the great jump's body (LEAP; how it looks is actors/anim.js's): how full a charge being gathered is, and how great a leap under way */
    s.gather = this.charge >= 0 && this.chargeT > LEAP.tap && this.mode !== 'mantle' ? 0.1 + 0.9 * this.charge / LEAP.most : 0; s.leap = this.leaping && !this.grounded && !this.stilled ? Math.max(this.leapK, 0.05) : 0;
    /* and the wind's run's (SWIFT): how much of it is under the feet */
    const run = this.mode === 'move' && !this.gliding && !(this.leaping && !this.grounded) ? this.swift : 0; s.swift = run;
    if (this.restK > 0) { const r = this.rst; r.kind = this.restKind; r.k = this.restK; r.h = this.restH; s.rest = r; } else s.rest = this.knelt || null; /* (on one knee before raiders: game/raidyield.js) */
    s.look = tgt ? tgt.headPos(_a) : this.lookAt || null; s.aim = shot ? this.aimPitch : null;
    s.skate = this.icy && this.grounded && (this.mode === 'move' || this.mode === 'attack') ? this.skate : null;   /* on the schools' ice the legs skate (Session 3602) */
    this.anim.arrows = count3688('arrow'); this.anim.update(dt, s);
    if (this.rig.tick) { this.rig.shut = this.dead; this.rig.tick(dt, s); }   /* the new figure's eyes, mouth and fingers (actors/figure.js; Session 3536) */
    if (this.shiver) this.shiver(this.rig, dt);   /* one who is cold (game/coldland.js; Session 3988) */
    /* the answer's blade carries the parry's light to the wound */
    if (this.act && this.act.answer && this.act.def.hit && this.act.t < this.act.def.hit[1]) G.fx?.streak(this, dt);
    /* the enchanted feet (his A on #2759, 20 Dec 2026): how they look is fx/fx.js's `feet` */
    if (G.schools && !G.schools.earned && !G.noDraw) G.schools.feet(this, this.charge > 0 ? 0.3 + 0.7 * this.charge / LEAP.most : 0, this.leaping && !this.grounded && !this.stilled, dt, run);   /* white air, or stone, in place of the blue light (game/schools.js) */
    else if (G.fx && !G.noDraw) G.fx.feet(this, this.charge > 0 ? 0.3 + 0.7 * this.charge / LEAP.most : 0, this.leaping && !this.grounded && !this.stilled, dt, run);
    /* what is heard with them (his note of 20 Dec 2026; HELD in core/audio.js): a soft hum under a charge, rising as it
       fills, and one soft bell when it can take no more; and the air going by, under the glide and in a great leap */
    if (G.sound) {
      const c = this.charge > 0, full = c && (this.charge >= LEAP.most - 0.01 || this.mp <= 0);
      G.sound.hold('charge', c ? (full ? 0.75 : 1) : 0, c ? this.charge / LEAP.most : 0);
      if (full && !this.rang) say('charged'); this.rang = full;
      const sp = Math.hypot(this.vel.x, this.vel.y, this.vel.z), fly = this.leaping && !this.grounded && !this.gliding;
      G.sound.hold('glide', this.gliding ? Math.min(1, 0.55 + 0.45 * clamp(sp / 16, 0, 1) + 0.04 * this.lift) : fly ? 0.9 * clamp(sp / 45, 0, 1) : 0.7 * run, clamp(sp / (fly ? 45 : run ? 22 : 16), 0, 1));
    }
    /* a scene that poses the body itself (a seat at a table: game/feast.js) does it here, `settle(rig, dt)`, after the
       animator and before the cloak is stepped, so the cloak hangs from the shoulders as they are drawn. Done after
       this update, the cloak was pinned where the standing shoulders had been and hung in the air over a seated back
       (Michael, 23 Dec 2026: "Player's cape floats above them, not anchored to the players back while seated") */
    if (this.settle) { this.settle(this.rig, dt); this.rig.root.updateMatrixWorld(true); }
    /* the glide is a power and needs no cloak (his word of 26 Dec 2026: "I don't think the cloak is what you glide on").
       The air itself shows off the hands: a thin pale thread from each, quiet */
    if (this.gliding && G.fx && !G.noDraw) {
      this.airAcc = (this.airAcc || 0) + dt * 26; const B = this.rig.bones;
      while (this.airAcc >= 1) { this.airAcc -= 1; for (const h of [B.handL, B.handR]) { _air.setFromMatrixPosition(h.matrixWorld); G.fx.soft.emit(_air.x, _air.y, _air.z, this.vel.x * 0.25, this.vel.y * 0.25 + 0.2, this.vel.z * 0.25, 0.45, 0.035, 0.86, 0.9, 0.95, 0.11, 0, 1.2, 0.1); } }
    }
    /* a warm cloak of hush runs down as you creep: a charge for every few metres crouched and moving */
    if (this.sneak && this.quiet < 1 && this.grounded) { this.crept3640 = (this.crept3640 || 0) + Math.hypot(this.vel.x, this.vel.z) * dt; if (this.crept3640 >= WARD.hush) { this.crept3640 -= WARD.hush; spendWard('hush'); } }
    if (!this.cape) return;
    this.cape.floor = this.mode === 'dive' || this.breach || this.drowned ? this.pos.y - 3 : this.pos.y; 
    { const over = this.mode === 'roll'; this.cape.tuck = damp(this.cape.tuck, over ? 1 : 0, over ? 40 : 7, dt); }
    this.cape.low = damp(this.cape.low, this.gliding ? 1 : 0, 6, dt); this.cape.air = damp(this.cape.air, this.gliding ? (this.gone || 0) / GLIDE.speed : 0, 5, dt);   /* a glider's cloak flaps in the wind of the way (cape.js) */
    /* a two-hander on the back lies over the cloak and holds it down, from before it is laid there until it has been lifted clear */
    if (this.cape.warmth) { const ck = S3640.c.equip.cloak; this.cape.warmth(ck && ITEMS3640[ck] && ITEMS3640[ck].charge ? warmth3640(ck) : 1); }
    /* a blade that hangs at the hip, for the cloth to lie off: four points down it from the hilt */
    { const sw = this.anim.case || this.anim.item, on = sw && sw.parent === this.rig.bones.hips; /* (its scabbard hangs there with it in the hand too, and a bow's quiver; Session 3688) */ if (on) { const B = this.cape.bl3640 || (this.cape.bl3640 = new Float32Array(12)); for (let n = 0; n < 4; n++) { _v3640.set(0, 0, -0.06 - n * 0.2); sw.localToWorld(_v3640); B[n * 3] = _v3640.x; B[n * 3 + 1] = _v3640.y; B[n * 3 + 2] = _v3640.z; } this.cape.blade = B; } else this.cape.blade = null; }
    const it = this.anim.item; this.cape.under = it && it.userData.great && (this.anim.case || this.anim.draw < 0.5) ? this.anim.draw < 0.5 && !this.anim.case ? GREAT_BACK : STRAP_BACK : null; this.cape.mesh.visible = this.rig.root.visible && !this.anim.bound; if (this.cape.collar) this.cape.collar.visible = !this.anim.bound; /* under the silk while bound (actors/bound.js) */ this.cape.update(dt, G.t);
  }
  drink() {
    if (G.t < this.dryT) { say('deny'); G.emit('note', 'Your hands are shaking too much. In a moment.'); return; }   /* (just up from one knee: game/raidyield.js) */
    if (this.flasks <= 0 || this.hp >= this.hpMax) { say('deny'); G.emit('note', this.flasks <= 0 ? 'The flask is empty.' : null); return; }
    this.flasks--; this.flaskHeal = (this.drinkBase || this.hpMax) * 0.5; this.startMove(MOVES.drink); this.mode = 'attack'; say('potion', this.pos); G.fx?.heal(this); G.emit('drank', this);
  }
  cast() {
    const sp = this.spell; if (!sp || (sp.ready && !sp.ready())) return;   /* (a gate's cast has a wait of its own: game/gatecast.js; Session 3912) */
    if (this.mp < sp.cost) { say('deny'); G.emit('note', 'Not enough magicka.'); return; }
    this.mp -= sp.cost; this.mpT = G.t; this.armed = true; this.combatT = G.t; const a = this.startMove(sp.move || MOVES.cast); this.mode = 'attack'; a.aim = this.target || this.assist(G.cam.yaw, 24); a.aimYaw = G.cam.yaw; if (!sp.move) say('spell_cast', this.pos);
  }
}

// The camera: an arm behind the shoulder that the land and walls shorten, that leans to a locked foe, and shakes when struck.
/* Knocked down (Session 3468; Michael's A on DECISION #2903, 23 Dec 2026: "Its big hits knock you down", of the Warden,
   which fell to one who stood before it and only swung; and his note on it, 24 Dec: "When i said knock me down, I meant
   literally send me to the ground, ragdolled. With that massive hammer/maul, any direct hit should launch the player
   backwards & have them ragdoll, and recover afterwards"; Session 3471). A blow whose move says `fell` (game/moves.js)
   and that lands on a player's body, not rolled through, not guarded, not turned, throws them: `fling` metres a second
   back the way the blow went and `up` metres a second up, limp in the air; then `lie` seconds where they land and the
   getting up every taken body has (TAKEN.rise). The blow in hand is lost. Being thrown costs the whole of the
   opening a blow leaves (the thrower has recovered before you are up), so whoever fights you begins no new blow while
   you are down, nor for `beat` seconds after you are up: it walks to you, and the fight goes on from there. A move may scale its throw (`fell: 1.3`).
   His note on the throw (24 Dec, Session 3498): "The launch is right for his lunge attack. But for any swinging attacks,
   the launch should be a bit further. Also, the recovery time in all circumstances is too fast. It should be a bit more
   ragdoll time & a slightly slower recovery from the ground." So the Warden's three swings scale theirs (`fell: 1.2`,
   game/moves.js) and its charge does not; `lie` is 0.6 (was 0.2), and the getting up takes `rise` seconds (TAKEN.rise is 0.9).
   First guesses */
export const FELL = { fling: 7, up: 5.5, lie: 0.6, rise: 1.2, beat: 1.5 };
/* the way down into a rest and the way up out of it, in seconds (first guesses): down is unhurried, up is quick */
export const REST_BODY = { down: 1.3, up: 0.5 };
const _mv = [0, 0], EYE = { over: 0.25, head: 0.4 };   /* how far the eye is kept over the ground; and a floor more than a quarter of a metre over the eye and your head is none (0.65 less this; Cam.update) */
/* The view is the player's hand's. Want of room never turns it, tilts it or sends it round you: an eye that went up and over you by itself was built and taken out again (Sessions 3665, 3672 and 3684; his note,
   26 Dec 2026: "It's affected other areas of the game and it feels somewhat annoying now"). With no room behind you the
   arm is short and you are seen through (CLOSE), and that is all */
export class Cam {
  constructor(camera) { this.c = camera; this.yaw = 0; this.pitch = 0.2; this.dist = 4.2; this.want = 4.2; this.arm = 4.2; this.piv = new V3(); this.trauma = 0; this.fov = 58; this.t = 0; this.cut = null; this.cutK = 0; this.pos = new V3(); this.at = new V3(); this.init = false; }
  shake(k) { this.trauma = Math.min(1, this.trauma + k); }
  snap(p) { this.init = false; this.yaw = p.yaw; }
  update(dt, p) {
    const I = Input; this.t += dt; if (G.lock) G.lock.update(dt, p, this);   /* a flick to the next (actors/lockon.js; Session 3857) */
    if (G.control && !G.paused) {
      /* a glider's mouse is a stick, while it is going anywhere: what it turns the view by is kept as a lean to that side, up to a full one, and the
         view goes no further off the glider's line than that. The body banks by it (Player.update) */
      let turn = -I.lookX * 0.0024 * I.sens - (p.gliding ? 0 : I.padLook[0] * 2.6 * dt); if (G.lock && !p.gliding) turn = G.lock.turn(turn, dt);   /* a flick to the next is not to throw the view past it */
      if (p.gliding && p.onward && I.move(_mv)) { const a = clamp(p.glideAim + turn / GLIDE.aim, -1, 1); turn = (a - p.glideAim) * GLIDE.aim; p.glideAim = a; }
      this.yaw += turn - (p.gliding ? I.padLook[0] * 2.6 * dt : 0); this.pitch += (I.lookY * 0.0022 * I.sens + I.padLook[1] * 1.8 * dt) * (I.invertY ? -1 : 1);
      this.want = clamp(this.want + I.wheel * 0.5, 2.2, 8);
    }
    /* a glider's held turn brings the camera round with it, so the way ahead stays in view */
    if (p.gliding && p.glideTurn) this.yaw += p.glideTurn * dt;
    const t = p.target, rd = p.riding || null;   /* in the saddle (game/ride.js; Session 3517): the view sits higher, draws back and widens with the horse's pace, and comes round behind it when it is left alone */
    if (rd && rd.follow > 0 && !t && !this.cut) this.yaw = dampAngle(this.yaw, rd.yaw, rd.follow, dt);
    this.tiltTo = 0; if (t && !this.cut && t.eye) t.eye(this, p, dt);   /* one far taller than a view is long sees to it itself (actors/colossus.js; Session 3593) */
    else if (t && !this.cut) {
      const d = p.dist(t), wy = yawTo(p.pos.x, p.pos.z, t.pos.x, t.pos.z);
      this.yaw = dampAngle(this.yaw, wy, 5.5, dt); this.pitch = p.mode === 'dive' ? damp(this.pitch, clamp(Math.atan2(p.pos.y + 1.3 - (t.pos.y + t.height / 2), Math.max(d, 1)), -1.1, 1.1), 4, dt) /* under water, up and down too (Session 3920) */ : damp(this.pitch, clamp(0.3 - d * 0.012 + (p.pos.y - t.pos.y) * 0.03 - (t.height - 1.8) * 0.06, 0.02, 0.5), 3, dt);
    }
    /* one who is bound and hauled (actors/spider.js; Session 3449) cannot turn to see what has them: the view comes round to
       it, or to what the taker names (`view`), from further off, and looks up when they are hung under it */
    const bv = !this.cut && p.down && p.down.bound ? p.down.view || p.down.by : null;
    if (bv && bv.pos) { const far = Math.hypot(bv.pos.x - p.pos.x, bv.pos.z - p.pos.z); if (far > 0.5) this.yaw = dampAngle(this.yaw, yawTo(p.pos.x, p.pos.z, bv.pos.x, bv.pos.z), 2.2, dt); this.pitch = damp(this.pitch, clamp(0.34 - (p.down.by.pos.y - p.pos.y) * 0.1, -0.2, 0.36), 2.2, dt); }
    this.pitch = clamp(this.pitch, Zones[G.zone]?.lookUp ? Zones[G.zone].lookUp(G.player.pos) : -1.0, 1.3);   /* (`lookUp`: a place whose light is straight overhead; Session 3619) */
    const hy = 1.5 * p.scale + (t ? 0.12 : 0) - (p.sneak ? CROUCH.cam : 0) + (rd ? rd.lift : 0) - (p.mode === 'dive' ? 0.3 : 0);
    if (!this.init) { this.piv.set(p.pos.x, p.pos.y + hy, p.pos.z); this.init = true; this.arm = this.want; this.out = null; this.shy = 0; this.jumped = true; }
    const ew = p.down && p.down.eyeAt || p.pos; /* one a creature shakes in its teeth is looked at where that is done, and not after every shake (actors/icebound-jaws.js; Session 3963) */ this.piv.x = damp(this.piv.x, ew.x, 22, dt); this.piv.z = damp(this.piv.z, ew.z, 22, dt); this.piv.y = damp(this.piv.y, ew.y + hy, p.grounded ? 10 : 16, dt);
    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = Math.cos(this.yaw) * cp;
    this.aimK = damp(this.aimK || 0, p.aiming ? 1 : 0, 7, dt);
    /* the arm starts from the shoulder, and the shoulder stands further out to the side the longer the arm is */
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), zone = Zones[p.zone], oy = this.piv.y, sideOf = (arm) => (0.48 + 0.16 * this.aimK) * Math.min(1, arm / 3 + this.aimK);
    /* a glider is seen from further off, with more of the land in view */
    const in_ = this.closer || 0 /* a scene that asks for the view nearer, 0 to 1, and never turned (an old stone's gift: fx/awaken.js; Session 3848) */, want = Math.min(this.most || 99 /* the longest a scene lets it be (world/crew-table.js; Session 4054) */, (lerp(this.want, Math.min(this.want, 2.15), in_) + (bv ? 2.6 : 0) + (t && t.eye ? this.eyeFar || 0 : 0) + (this.wide || 0) /* (drawn back, and never turned: before a face as big as a house; actors/titan-eyes.js, Session 4086) */ + (rd ? (rd.far || 0) /* a ship's wheel (game/sail.js; Session 3698) */ + 1.1 + 1.9 * rd.k : 0) + (p.gliding ? 2 : p.missile ? 3.2 : p.leaping ? 2.5 * p.leapK : 1.2 * p.swift)) * (1 - 0.45 * this.aimK));
    const freeAt = (arm) => { const s = sideOf(arm); return Math.max(0.5, zone.ray(this.piv.x + rx * s, oy, this.piv.z + rz * s, dx, dy, dz, want + 0.35, 0.3) - 0.3); };
    /* What is in the way shortens the arm at once. It grows again only if the view from where the shoulder would then
       stand is as clear: beside a post the longer arm put the shoulder behind the post, which shortened it, which
       cleared it, which lengthened it, twice a second (the critic, 15 Dec 2026, by the inn's fire). Where the whole step
       is not clear half of it is tried, so the arm comes to rest just short of what stops it */
    zone.past = !!(rd && rd.fast > 0) && !this.cut; const free = freeAt(this.arm);
    if (free < this.arm) this.arm = this.wide > 3 && !this.cut ? damp(this.arm, free, 2.5, dt) /* (a hand as big as a house that goes by between is let by, and does not throw the view in) */ : free;
    else { let next = damp(this.arm, Math.min(free, want), 5, dt); if (next - this.arm > 0.004 && freeAt(next) < next) { next = (this.arm + next) / 2; if (freeAt(next) < next) next = this.arm; } this.arm = next; }
    /* the eye stays on its own line, and the ground is kept `EYE.over` under it there. Where it would be nearer than that, or in it, the arm gives way by just so much, at once, and
       grows again as an arm does. It was lifted on to what it was in, or brought in by quarters, and each of those threw the view round in a frame, 30 degrees by a doorway
       (Sessions 3872 and 3971). A floor over your head is a ceiling to it and not ground: what stops the eye under one is the line */
    const eyeAt = (arm) => { const s = sideOf(arm); return this.pos.set(this.piv.x + rx * s + dx * arm, oy + dy * arm, this.piv.z + rz * s + dz * arm); };
    const over = (arm) => { const q = eyeAt(arm); return q.y >= zone.groundAt(q.x, q.z, Math.max(q.y, oy) - EYE.head) + EYE.over; };
    if (!(this.wide > 3) && !over(this.arm)) { let hi = this.arm, lo = hi; while (lo > 0) { lo = Math.max(0, lo - 0.12); if (over(lo)) break; hi = lo; } for (let i = 0; i < 6 && lo < hi; i++) { const m = (lo + hi) / 2; if (over(m)) lo = m; else hi = m; } this.arm = lo; }
    const side = sideOf(this.arm), ox = this.piv.x + rx * side, oz = this.piv.z + rz * side; eyeAt(this.arm);
    /* too near to draw the body whole (CLOSE); a view that is being shown from elsewhere (`cut`) always has it. (`close`: one
       under the water held in by rock hides it still, for that frame: game/diving.js) */
    if (this.close) { p.unseen(false); this.close = false; }
    U.uNear.value = this.near = this.cut ? 0 : CLOSE.far * smooth(CLOSE.arm[0], CLOSE.arm[1], this.arm + CLOSE.aim * this.aimK);
    let raised = 0; if (zone.tide) zone.tide.clear(this.pos, ox, oy, oz);   /* (Session 3619) */
    if (G.diving && Zones[p.zone].open) G.diving.eye(this, p, dt);
    else if (Zones[p.zone].open && !(Zones[p.zone].decks && Zones[p.zone].dry(this.pos.x, this.pos.y, this.pos.z)) /* (below in a ship: Session 3861) */) { const wy = waterAt(this.pos.x, this.pos.z, p.pos.y) + 0.2; if (this.pos.y < wy) this.pos.y = wy; }   /* over the water, whatever its level there */
    else if (Zones[p.zone].tide) { const wy = Math.min(p.waterY, Zones[p.zone].tide.top(this.pos.x, this.pos.z)) + 0.2; if (this.pos.y < wy) { if (this.pitch < -0.3 && Zones[p.zone].lookUp?.(p.pos) < -1) raised = wy - this.pos.y; this.pos.y = wy; } }   /* (Session 3619; and in the well, whose light is overhead, a view the water holds up still looks as steeply as it was asked to: Session 3630) */
    /* kept off what stands beside it. The arm is one line, and a face that runs along that line is never met by it: with
       a steep wall at the right shoulder the lens stood a hand off the rock, and the near plane cut through it (the
       places builder, Session 3407). What is clear to each side of where the camera stands is measured, out to SHY.gap,
       and the whole view steps aside by what is short of it; in a slot with a wall on each side it keeps the middle */
    const gR = zone.ray(this.pos.x, this.pos.y, this.pos.z, rx, 0, rz, SHY.gap, 0.1), gL = zone.ray(this.pos.x, this.pos.y, this.pos.z, -rx, 0, -rz, SHY.gap, 0.1); zone.past = false;
    const shy = this.cut ? 0 : gR < SHY.gap && gL < SHY.gap ? (gL - gR) / 2 : gL - gR;
    this.shy = damp(this.shy || 0, shy, SHY.rate, dt); if (Math.abs(this.shy) < 0.002 && !shy) this.shy = 0;
    const sx = rx * this.shy, sz = rz * this.shy; this.pos.x -= sx; this.pos.z -= sz;
    if (rd && !this.cut) rd.clear(this.pos);   /* never inside the horse's head or neck */
    this.at.set(ox - sx - dx * 2, oy - dy * 2 + 0.016 * (this.arm + 2) /* the same tip whatever the arm (Session 3971) */ + raised, oz - sz - dz * 2);
    /* a lock whose enemy is far overhead (`tiltTo`, asked each frame by its `eye`: actors/wardenwind.js; Session 3949): the eye stays where it is and looks up, and
       comes down again of itself when nothing asks. `flat` is how it looked before that */
    { const X = this.at.x - this.pos.x, Y = this.at.y - this.pos.y, Z = this.at.z - this.pos.z, h = Math.hypot(X, Z); this.flat = Math.atan2(Y, h); const was = this.tilt || 0; this.tilt = was + clamp(damp(was, this.cut ? 0 : this.tiltTo, 9, dt) - was, -1.7 * dt, 1.5 * dt); if (this.tilt < 0.001) this.tilt = 0;
      if (this.tilt && h > 0.01) { const L = Math.hypot(h, Y), a = Math.min(1.35, this.flat + this.tilt), k = Math.cos(a) * L / h; this.at.set(this.pos.x + X * k, this.pos.y + Math.sin(a) * L, this.pos.z + Z * k); } }
    /* the view leans in for the answer to a blow turned */
    /* (`narrow`: a view that is asked to come in close without coming nearer, as the glass asks while a look is chosen) */
    let fov = 58 - (this.narrow || 0) - 10 * in_ + (p.sprinting ? 6 : 0) + (p.mode === 'roll' ? 3 : 0) + (p.gliding ? 9 : p.leaping ? 8 * p.leapK : p.mode === 'dive' ? 13 * G.diving.look.spear : 7 * p.swift) + 9 * Math.min(1, this.tilt / 0.4) - 11 * this.aimK - (p.act && p.act.answer ? 7 : 0) + (rd ? 9 * rd.k : 0);
    if (this.cut) {
      this.cutK = Math.min(1, this.cutK + dt / (this.cut.ease || 0.8)); const e = this.cutK * this.cutK * (3 - 2 * this.cutK);
      this.pos.lerp(this.cut.pos, e); this.at.lerp(this.cut.at, e); fov = lerp(fov, this.cut.fov || 50, e); this.out = null;
    } else {
      if (this.cutK > 0) this.cutK = 0;
      /* a view let go over some seconds (`release(secs)`) comes back to its place behind you, and is not cut to it */
      if (this.out) { const o = this.out; o.k = Math.min(1, o.k + dt / o.secs); const e = o.k * o.k * (3 - 2 * o.k); this.pos.lerpVectors(o.pos, this.pos, e); this.at.lerpVectors(o.at, this.at, e); fov = lerp(o.fov, fov, e); this.fov = fov; if (o.k >= 1) this.out = null; }
    }
    this.through(dt, p, rd);
    const c = this.c; c.position.copy(this.pos); c.lookAt(this.at);
    if (this.trauma > 0) {
      const k = this.trauma * this.trauma, n = (s) => Math.sin(this.t * s * 31.7 + s * 5.1) * Math.sin(this.t * s * 17.3 + s);
      c.position.x += n(1.1) * 0.09 * k; c.position.y += n(1.7) * 0.09 * k; c.rotation.z += n(2.3) * 0.022 * k; c.rotation.x += n(2.9) * 0.012 * k;
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }
    this.fov = damp(this.fov, fov, 5, dt);
    if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  }
  /* how far you are let through (YOU): `off` is the eye's distance from you, `veil` how openly, 0 to 1. In the open it is one distance, and nothing else is asked */
  through(dt, p, rd) {
    const q = this.pos, y = clamp(q.y, p.pos.y + 0.3, p.pos.y + 1.65 * p.scale), d = this.off = Math.hypot(q.x - p.pos.x, q.y - y, q.z - p.pos.z);
    const want = this.cut ? 0 : 1 - smooth(YOU.off[1], YOU.off[0], d + YOU.aim * this.aimK) + YOU.more * (1 - smooth(YOU.near[1], YOU.near[0], d)), fresh = this.cut || this.veil === undefined || this.jumped; this.jumped = false;
    let k = fresh ? want : damp(this.veil, want, YOU.rate[want > this.veil ? 0 : 1], dt); if (k < 0.004 && !want) k = 0; this.veil = k;
    U.uYou.value.set(k ? Math.max(YOU.least, d + YOU.past) : 0, k); if (this.steed && !(rd && rd.root === this.steed)) { yours(this.steed, false); this.steed = null; } if (!k) return;
    yours(p.rig.root); if (p.cape) yours(p.cape.mesh); if (rd && rd.root) yours(this.steed = rd.root);   /* asked again each frame of it: a hand takes a thing up, and a body is made anew with what it wears */
  }
  frame(pos, at, fov, ease) { this.cut = { pos: pos.clone(), at: at.clone(), fov, ease }; this.cutK = 0; }
  /* the view given back: at once, or over `secs` from where it was being shown from (Session 3292) */
  release(secs) { this.out = secs && this.cut ? { pos: this.pos.clone(), at: this.at.clone(), fov: this.c.fov, k: 0, secs } : null; this.cut = null; this.init = true; }
}
