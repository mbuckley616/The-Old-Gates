/* global THREE */
// What a great gate gives you to cast, with F (Sessions 3912 and 3933; docs/design/gate-casts.md). His A on #3493, 28 Dec 2026: "One spell per gate, as here.
// The old healing spell goes. Water's pool replaces it", and: "Since these will have a cooldown, I think they should somehow scale up in power as you level Arcana".
//
//   `gateGives(school, how)` is the one call a gate makes: 'gaoth', 'uisce' or 'cloch' (the other three have no spell yet, and it hands back null), and `how` is
//   'mend' or 'take', by what was done at its seal. It gives that spell, puts it on F, and hands back { id, name, gloss, line } to tell the player with.
//   A gate that has done its part and has not called it (a save from before its seal could be answered; both have one now, game/sealmoment.js) is answered by `owed`, below.
//
// A spell is one row of `CASTS`. To add a third: its row here, how it looks in fx/gatecastfx.js, its sounds in core/gatecastsounds.js. A row has
//   school, name, gloss, line    what the player is told; every word is a draft
//   cost, wait, secs, r ...      what it is at the start: magicka; seconds from its end until the next; how long it lasts; how far it reaches
//   steps                        what it is from each level of Arcana on: [level, { what changes }, what is said of it, what is said once you have it (nothing, where
//                                `facts` says it)]. They add up, and `stats` is the sum:
//                                read as it is cast, and by the page. Nothing else makes a spell stronger
//   ways                         what is said of it mended, and taken
//   facts(q)                     what it does, in numbers, for the page
//   move                         the body's own gesture (the shape of a row of game/moves.js; `fire` is the moment it takes)
//   begin(L), tick(L, dt), end(L)    L is the one that is out: { row, how, x, y, z, zone, t } and all of `stats`. `end` runs however it ends, and leaves nothing behind
//   own                          true for one that is earned at a place and not at a gate (Session 4100): it is had by its own id, `castGiven(id)` gives it, and it has no mended or taken
//   again(L)                     F with it out, before it is let go: true if that did something else
// It is a row of SPELLS as well, so the pool, the skill's share of the cost, the line under the bars and the character page have it with nothing more.
// One is out at a time. With it out, F again ends it, and the wait begins. The waits are the character's (`S.c.waits`, seconds left) and are saved with them.
//
// TWO SPELLS AND ONE KEY: `pick(id)` puts one on F. Its own number does it (`KEYS`: the schools' numbers, 1 to 6), or the page of powers; on a pad, left on the
// cross goes to the next. Where one number is two spells' (stone's: The Ring and The Boulders), the number again is the other. The line under the bars says which is on F and how long it wants, and what else there is.
import { G, say } from './ctx.js';
import { S, flag, gain, cure } from './state.js';
import { Input } from '../core/input.js';
import { strike } from './combat.js';
import { SPELLS } from './quests.js';
import { Shots } from './shots.js';
import { U } from '../render/shared.js';
import { Zones } from '../world/collide.js';
import { Rime } from './rimewall.js';
import { Ice } from '../fx/rimefx.js';
import { Spill } from '../world/spill.js';
import { Vanes } from '../world/gatevanes.js';
import { Looks } from '../fx/gatecastfx.js';
import { Frost } from '../fx/frostfx.js';
import { bowl, shoved } from '../actors/bowled.js';
import { Cold, isBig } from './cold.js';
import { Moment } from '../fx/awaken.js';
import { MixPage } from '../ui/mixpage.js';
import { RING } from './ringcast.js';
import { BOULDERS, Boulders } from './bouldercast.js';
import { clamp, damp } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
const FLOATS = new Set(['wisp', 'gate-fire', 'gate-water', 'gate-stone', 'gate-shadow', 'gate-light']);   /* what has no weight, and hangs where the air stops */
const STANDS = 3.2;   /* how high over the pool a shot is still taken */
const BRAKE = 0.16, WET = 60;   /* seconds a shot takes to stop; how long a glowing thing stays cold once water has been over it */
/* which number is whose: as they are on the page of powers (ui/mixpage.js) */
const KEYS = { tine: 1, uisce: 2, cloch: 3, gaoth: 4, scath: 5, solas: 6 };
const GUST = { name: 'air', spell: true, dmg: 0.3, post: 2.6, big: true, stop: 0.05, unblockable: true };   /* the wind come back, at 75 */
const BLAST = { name: 'air', spell: true, dmg: 0.2, post: 1.5, big: true, stop: 0.03, unblockable: true };   /* and the blast it begins with: hardly any harm, and a great push */
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone;
const inside = (L, p, r = L.r) => (p.x - L.x) ** 2 + (p.y - L.y) ** 2 + (p.z - L.z) ** 2 < r * r;

export const CASTS = {
  /* wind: the air stops. Every arrow, dart and thrown thing within reach stops with it and hangs, theirs and yours; what floats cannot move; and nothing
     that happens inside is heard outside. When it ends yours go on, all at once, at the one you are locked on to. Theirs drop (mended) or go back (taken).
     It begins with a blast (Session 3982, his: "a concussive blast that knocks anything inside of it over"), and what goes out of it hits harder the more Arcana there is, to twice as hard (`force`).
     `blast`: how far that reaches; `bowl`: how far out it takes whoever can be off their feet, for `lie` seconds; `hurt`: its harm, over the first cast's. The rest are pushed, and one that is no boss reels */
  still: { school: 'gaoth', name: 'Still Air', gloss: 'ciúin', line: 'A blast of air, and then the air stops. Arrows hang in it, and a fight in it is heard by nobody else.', cost: 25, wait: 20, secs: 6, r: 12, blast: 5, bowl: 0, force: 1, lie: 0.85, hurt: 1,
    steps: [
      [25, { r: 15, blast: 8, force: 1.25 }, 'It reaches 15 metres, the blast pushes further, and what you let go of hits a quarter harder.'],
      [50, { secs: 8, seek: true, bowl: 5, force: 1.5 }, 'It lasts 8 seconds. The blast knocks down whoever is close, and each thing you left hanging finds an enemy by itself.', 'Each thing you left hanging finds an enemy by itself.'],
      [75, { wait: 14, gust: true }, 'When it ends the wind comes back hard, and staggers every enemy still in it. A shorter wait.', 'The wind comes back hard then, and staggers every enemy still in it.'],
      [100, { secs: 10, follow: true, blast: 15, bowl: 15, force: 2, lie: 2, hurt: 4 }, 'The blast knocks down everyone within 15 metres. Everything sent out of it hits twice as hard. It lasts 10 seconds and goes with you.', 'It goes with you.'],
    ],
    ways: { mend: 'When it ends, enemy arrows drop, and you can pick them up.', take: 'When it ends, enemy arrows fly back at whoever shot them.' },
    facts: (q) => `${q.r} metres round you, for ${q.secs} seconds. Then a wait of ${q.wait}. The blast ${q.bowl ? 'knocks down whoever is within ' + q.bowl + ' metres' + (q.blast > q.bowl ? ' and pushes back whoever is within ' + q.blast : '') : 'pushes back whoever is within ' + q.blast + ' metres'}.${q.force > 1 ? ' What is sent out of it does ' + (q.force === 2 ? 'double' : Math.round((q.force - 1) * 100) + '% more') + ' damage.' : ''}`,
    move: { dur: 0.95, fire: 0.42, noHit: true, left: [-0.42, 1.5, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.3, 0.46, 1.62, -0.2, 0.2, 0.9, -0.3, 0, -0.1, 0], [0.42, 0.44, 1.46, -0.5, 0.1, 0.9, -0.4, 0, 0.08, 0.05], [0.72, 0.44, 1.4, -0.5, 0.1, 0.9, -0.4, 0, 0.08, 0.05], [0.95, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
    begin(L) { L.held = new Map(); say('air_blast', G.player.pos); say('air_stop', G.player.pos); blast(L); },
    tick(L) { if (L.follow) { const p = G.player.pos; L.x = p.x; L.y = p.y; L.z = p.z; } for (const f of G.foes) if (alive(f) && FLOATS.has(f.type) && !L.held.has(f) && inside(L, f.pos)) hang(L, f); },
    end(L) { for (const [f, was] of L.held) { if (was) f.update = was; else delete f.update; } release(L); if (L.gust) gust(L); say('air_go', _a.set(L.x, L.y, L.z)); if (Vanes.live && L.zone === 'gate') Vanes.blown(L.x, L.z, 24); /* the wind comes back, and what hangs there to be moved by it is (Session 3913) */ },
  },
  /* water: a spring where you stand. It heals you and freezes them (his note of 28 Dec 2026, Session 3982: "maybe instead of healing enemies it rapidly freezes them? There's not much
     incentive to stay put inside of it"; until then it healed an enemy as well). Mended it stays there, and heals whoever fights beside you too; taken, it goes with you, heals nobody else,
     and is half as long and seven tenths as wide. It is wider at every step (his, 29 Dec, Session 4006: "maybe the radius can increase as well with spell level?"), and from 50 its rim stands up and
     takes the speed out of whatever an enemy shoots into it from outside (`stand`): that falls, and can be picked up. Mended, that rim is ice, `wall` metres high: a sill at first, and at 100 a wall over the head
     that no enemy comes in by (game/rimewall.js; his, 29 Dec, Session 4065). Taken, the pool goes with you, and a wall that did would push the whole field before it: its rim stays water. (At 50 and 75 a wall made the spell worse: the crowd that had been slowed and cut down in the pool waited whole outside it.) Where it lies is a `Spill` (world/spill.js), `L.pool`: ask that, never the radius. It puts out fire and cools what glows. `cold`, `slow`, `solid`: game/cold.js */
  spring: { school: 'uisce', name: 'The Spring', gloss: 'tobar', line: 'Water rises where you stand. In it you heal, and enemies grow cold and slow.', cost: 30, wait: 30, secs: 10, r: 5, heal: 0.035 /* of a whole body's health, a second */, cold: 4, slow: 0.3, solid: 0, wall: 0.25,
    /* its healing hardly grows, on purpose: a flask's drink is half your health in a moment, and the pool never gives as much, nor as fast (Session 3933's table) */
    steps: [
      [25, { r: 6.5, wall: 0.4, slow: 0.4 }, 'The pool is wider, and enemies in it are slower.'],
      [50, { r: 8, wait: 27, clean: true, stand: true, wall: 0.55, cold: 3, slow: 0.5 }, 'Wider again. The water stands up at its edge, and enemy arrows fall as they pass it. It washes poison out of you, and your stamina comes back twice as fast in it.', 'The water stands up at its edge, and enemy arrows fall as they pass it. It washes out poison, and your stamina comes back twice as fast in it.'],
      [75, { r: 9.5, wall: 0.8, secs: 12, wait: 24, cold: 2.2, slow: 0.65 }, 'It is wider, and lasts longer. Enemies in it soon move at a third of their pace.'],
      [100, { r: 11, wait: 20, heal: 0.038, call: true, wall: 2, cold: 1.2, solid: 1 }, (how) => 'It is wider than ever, and enemies in it freeze solid in little more than a second, until it ends.' + (how === 'take' ? '' : ' A wall of ice stands round it: you can walk through, and enemies and their arrows cannot, unless they are very strong. Press the key again away from it, and it comes to you, once.'), (how) => 'A blow frees the one it hits, and does half as much again. Bosses, bears and trolls are slowed, and never frozen.' + (how === 'take' ? '' : ' Enemies cannot come through the wall of ice at its edge, nor shoot through it; you can walk through. Press the key again away from the pool, and it comes to you, once.')],
    ],
    ways: { mend: 'It stays where it is, and heals whoever fights beside you too.', take: 'It goes with you and heals only you. It is smaller, and lasts half as long.' },
    how(q, how) { if (how !== 'take') return; q.secs *= 0.5; q.r = Math.round(q.r * 7) / 10; q.call = false; q.wall = 0; },
    facts: (q) => `${Math.round(q.r * 2)} metres across, for ${q.secs} seconds: ${Math.round(q.heal * q.secs * 100)}% of your health in all. Then a wait of ${q.wait}. Enemies in it ${q.solid ? 'freeze solid until it ends' : 'lose up to ' + Math.round(q.slow * 100) + '% of their speed'}.`,
    move: { dur: 1.05, fire: 0.5, noHit: true, left: [-0.2, 0.42, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.34, 0.36, 0.86, -0.1, 0.1, 0.3, -0.95, 0.1, 0.42, 0.42], [0.5, 0.36, 0.8, -0.06, 0.1, 0.3, -0.95, 0.14, 0.52, 0.5], [0.76, 0.36, 0.8, -0.06, 0.1, 0.3, -0.95, 0.14, 0.5, 0.48], [1.05, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
    begin(L) { L.pool = new Spill(); L.deck = G.player.deck || null; if (L.deck) L.on = _a.set(L.x, L.y, L.z).clone().applyMatrix4(L.deck.inv); pour(L); if (L.wall) L.rime = new Rime(L); say('spring_rise', G.player.pos); quench(L); },
    tick(L, dt) {
      const p = G.player; if (L.how === 'take') { L.x = p.pos.x; L.y = p.pos.y; L.z = p.pos.z; } else if (L.deck) { if (L.deck.on && L.deck.zone === L.zone) { _a.copy(L.on).applyMatrix4(L.deck.m); L.x = _a.x; L.y = _a.y; L.z = _a.z; } else L.deck = null; } pour(L); if (L.rime) L.rime.tick(dt);
      const n = Math.floor(L.t * 2) !== Math.floor((L.t - dt) * 2); if (n) quench(L);
      if (L.t < 0.5) return;
      for (const f of G.foes) if (alive(f) && f.team === 'foe' && within(L, f)) Cold.chill(f, dt, L);
      if (L.clean && within(L, p)) { cure(); if (G.t - p.stamT > 0.75) p.stam = Math.min(p.stamMax, p.stam + (p.block ? 11 : 34) * p.regenK * dt); }
      for (const o of L.how === 'take' ? [p] : [p, G.ally]) if (o && !o.dead && !o.gone && o.zone === L.zone && o.hp < o.hpMax && within(L, o)) { o.hp = Math.min(o.hpMax, o.hp + o.hpMax * L.heal * dt); if (n) Looks.mend(o); }
    },
    again(L) { const p = G.player; if (!L.call || within(L, p) || !p.grounded) return false; L.call = false; L.x = p.pos.x; L.y = p.pos.y; L.z = p.pos.z; L.deck = p.deck || null; if (L.deck) L.on = _a.copy(p.pos).clone().applyMatrix4(L.deck.inv); if (L.rime) L.rime.fall(true); pour(L); if (L.wall) { L.rime = new Rime(L); } say('spring_rise', p.pos); Looks.begin(L); quench(L); return true; },
    end(L) { if (L.rime) L.rime.fall(); Cold.over(L); say('spring_sink', _a.set(L.x, L.y, L.z)); },
  },
  /* stone: standing stones in a circle, that keep in who is in and out who is out (Session 4071): a file of its own */
  ring: RING,
  /* and boulders to throw, which no gate gives (`own`; Session 4100): a file of its own */
  boulders: BOULDERS,
};

let live = null, turned = 1, wind = null, tell = null, look = 0;
/* the water, laid out from where it is now; on a ship, whose planks go somewhere, looked at afresh five times a second */
function pour(L) { const Z = Zones[L.zone], ship = Z.decks && Z.decks.length > 0, now = ship && !(G.t - L.laid < 0.2 && G.t >= L.laid); if (now || !ship) { L.laid = G.t; L.pool.pour(Z, L.x, L.y, L.z, L.r, !!now); } }
const within = (L, o) => { let y = L.pool.at(o.pos.x, o.pos.z); if (y === null && o !== G.player && L.pool.meets(o.pos.x, o.pos.z, o.radius)) y = L.y; return y !== null && Math.abs(o.pos.y - y) < 1.6 + Math.abs(y - L.y) * 0.2; };
const waits = () => S.c.waits || (S.c.waits = {});
/* wind: the blast it begins with. Whoever it can take off their feet within `bowl` is thrown outward and lies; the rest within `blast` are pushed, and at the last step what cannot fall (a beast, one too heavy) reels, but a boss */
function blast(L) {
  const p = G.player, Z = Zones[L.zone], n = ++p.swingN; Frost.blast(L.x, L.y, L.z, L.blast, L.zone); G.cam?.shake(0.12 + L.blast * 0.025);
  for (const f of [...G.foes]) {
    if (!alive(f) || f.team !== 'foe' || !inside(L, f.pos, L.blast + f.radius) || !Z.sight(L.x, L.y + 1.2, L.z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) continue;
    const dx = f.pos.x - L.x, dz = f.pos.z - L.z, d = Math.hypot(dx, dz) || 1, near = 1 - clamp(d / (L.blast + 1), 0, 1), out = 4 + 4 * near, down = d <= L.bowl;
    if (strike(p, f, BLAST, { n, charge: L.hurt }, f.centre(new V3()), L.x, L.z) !== 'hit' || f.dead) continue;
    if (down && bowl(f, dx / d * out * 0.55, 4 + near, dz / d * out * 0.55, L.lie)) continue;
    if (isBig(f)) { f.vel.x += dx / d * out / (f.mass || 1); f.vel.z += dz / d * out / (f.mass || 1); if (L.bowl >= 15 && !f.boss && f.mode !== 'stagger') f.onStagger(1.6); } else if (down && f.mode !== 'stagger') f.onStagger(1.6); else if (f.mode !== 'stagger') shoved(f, dx / d, dz / d, out + 6);
  }
}
/* wind, at 75: it comes back all at once from the middle outward, and nobody it can reach keeps their feet under them */
function gust(L) {
  const p = G.player, Z = Zones[L.zone]; if (p.dead || G.zone !== L.zone) return; const n = ++p.swingN;
  for (const f of [...G.foes]) if (alive(f) && f.team === 'foe' && inside(L, f.pos) && Z.sight(L.x, L.y + 1.2, L.z, f.pos.x, f.pos.y + f.height * 0.6, f.pos.z)) strike(p, f, GUST, { n, charge: 1 }, f.centre(new V3()), L.x, L.z);
}
/* wind, at 50: who each thing let go of is for, with nobody locked on to: the nearest it can see, and no two at one while another has none */
function finds(L) {
  const Z = Zones[L.zone], all = G.foes.filter((f) => alive(f) && f.team === 'foe' && !f.k?.prey && Math.hypot(f.pos.x - L.x, f.pos.z - L.z) < 45), had = new Map();
  return (s) => { let best = null, k = 1e9; for (const f of all) { const c = f.centre(_b), q = (had.get(f) || 0) * 100 + c.distanceTo(s.p); if (q < k && Z.sight(s.p.x, s.p.y, s.p.z, c.x, c.y, c.z)) { k = q; best = f; } } if (best) had.set(best, (had.get(best) || 0) + 1); return best; };
}
/* wind: a body that floats, held where it hangs: not stepped by its own mind, only drawn (Session 3602's way with the frozen) */
function hang(L, f) { L.held.set(f, Object.prototype.hasOwnProperty.call(f, 'update') ? f.update : null); f.release?.(); f.update = (dt) => { f.vel.set(0, 0, 0); f.tickBody(dt); }; }
/* and what was in flight, let go */
function release(L) {
  const p = G.player, lock = p.target && alive(p.target) ? p.target : null, find = L.seek && !lock ? finds(L) : null;
  for (const s of Shots.flying) {
    const v = s.hung; if (!v) continue; s.hung = null; if (s.att.team !== 'foe' || L.how === 'take') { s.charge *= L.force; if (L.force > 1) G.fx?.burst(s.p, [0.9, 1.05, 1.1], 5 * L.force, 2 * L.force, 0.06); } const mine = s.att.team !== 'foe', sp = v.length();
    if (mine) { const t = lock || (find && find(s)); if (t) Shots.aim(s.p, t.centre(_a), sp, s.v, s.fall); else s.v.copy(v); s.t = 0; continue; }
    if (L.how === 'take' && s.att !== p && !s.att.dead) { const to = s.att.centre(_a); s.att = p; s.n = ++p.swingN; s.x = s.p.x; s.z = s.p.z; Shots.aim(s.p, to, sp, s.v, s.fall); s.t = 0; continue; }
    s.v.set(v.x * 0.02, 0, v.z * 0.02); s.dropped = true;
  }
}
/* water: whatever burns within it is out, and what glows is cold a while */
function quench(L) {
  let n = 0; const near = (x, z, r) => L.pool.meets(x, z, r + 0.8), z = Zones[L.zone];
  for (const q of (z && z.hot) || []) if (!(q.out > G.t) && near(q.x, q.z, Math.max(q.hx, q.hz)) && Math.abs((typeof q.y === 'number' ? q.y : L.y) - L.y) < 2) { q.out = G.t + WET; n++; if (q.quenched) q.quenched(); Looks.steam(q.x, L.y, q.z, Math.max(q.hx, q.hz)); }
  for (const f of G.foes) { if (f.em) for (const m of f.em.fires) if (!m.gone && near(m.x, m.z, 0.5)) { m.gone = true; m.t = Math.max(m.t, m.life); n++; } if (f.sch && f.sch.burn > G.t && near(f.pos.x, f.pos.z, 0)) f.sch.burn = 0; }
  if (G.schools) for (const q of G.schools.patches) if (near(q.x, q.z, q.r)) q.t = 1e3;
  if (n) say('spring_douse', _a.set(L.x, L.y, L.z));
}

export const GateCast = {
  props: [],   /* what stands on the test links to be tried on (world/gatecast-yard.js) */
  get live() { return live; },
  plain: (f) => Frost.plain(f),
  KEYS,
  /* seconds until `id` may be cast again */
  left: (id) => waits()[id] || 0,
  /* what `id` is at a level of Arcana: the row's own numbers, and every step reached laid over them */
  stats(id, lv = S.c.skills.arcana[0], how = this.how(id)) { const r = CASTS[id], q = { cost: r.cost, wait: r.wait, secs: r.secs, r: r.r, heal: r.heal || 0 }; for (const k of ['blast', 'bowl', 'force', 'cold', 'slow', 'solid', 'wall', 'lie', 'hurt', 'away', 'n', 'hits', 'down']) if (r[k] !== undefined) q[k] = r[k]; for (const [at, gives] of r.steps) if (lv >= at) Object.assign(q, gives); if (r.how) r.how(q, how); return q; },
  how: (id) => (!CASTS[id].own && S.c.casts && S.c.casts[CASTS[id].school]) || 'mend',
  /* the spells you have, in their numbers' order */
  had: () => Object.keys(CASTS).filter((id) => S.c.casts && S.c.casts[CASTS[id].own ? id : CASTS[id].school]).sort((a, b) => KEYS[CASTS[a].school] - KEYS[CASTS[b].school]),
  number: (id) => KEYS[CASTS[id].school],
  /* for the page: what it does now, what it has come to do, and what the next step brings */
  about(id) {
    const r = CASTS[id], lv = S.c.skills.arcana[0], how = this.how(id), word = (w) => (typeof w === 'function' ? w(how) : w || ''), next = r.steps.find((q) => q[0] > lv);
    return { id, school: r.school, name: r.name, line: r.line, now: r.facts(this.stats(id)), way: r.ways[how], got: r.steps.filter((q) => q[0] <= lv).map((q) => word(q[3])).filter(Boolean), next: next ? { at: next[0], say: word(next[2]) } : null, on: S.c.spell === id };
  },
  /* put on F: the one way it is changed by hand */
  pick(id, quiet) { if (!this.had().includes(id)) return false; if (S.c.spell !== id) { S.c.spell = id; G.emit('skills'); G.emit('save'); if (!quiet) say('ui_tick'); } return true; },
  /* asked by the player's cast (actors/player.js): true if one is to begin. With this one out, F lets it go */
  ready(id) {
    if (G.Sealing && G.Sealing.kits[G.zone] && G.Sealing.here() && G.Sealing.offers().some((o) => o[1] === 'spell')) return false;   /* at a seal this key is the hand laid on it (game/sealmoment.js) */
    if (live && live.id === id) { if (live.t > 0.5 && !(live.row.again && live.row.again(live))) this.end(); return false; }
    const s = this.left(id); if (s > 0) { say('deny'); G.emit('note', CASTS[id].name + ': ' + Math.ceil(s) + (s > 1 ? ' seconds' : ' second')); return false; }
    return true;
  },
  /* the moment of the gesture at which it takes (game/play.js, `castFire`) */
  begin(id, p) {
    if (live) this.end(); const row = CASTS[id], how = this.how(id);
    live = { id, row, how, x: p.pos.x, y: p.pos.y, z: p.pos.z, zone: p.zone, t: 0, ...this.stats(id) }; row.begin(live); Looks.begin(live); G.cam?.shake(0.1); gain('arcana', p.inCombat() ? 8 : 3); /* (a spell is cast once or twice in a fight, where a blow is landed ten times: used in one it teaches as much as three of them) */ G.emit('gatecast', id);
  },
  end() { const L = live; if (!L) return; live = null; waits()[L.id] = L.wait; L.row.end(L); Looks.end(L); },
  /* all of it gone: another telling is taken up, whose own waits came with it */
  clear() { if (live) { const L = live; live = null; L.gust = false; L.row.end(L); } Boulders.clear(); tell = null; look = 0; Looks.clear(); Ice.clear(); Cold.clear(); },
  update(dt) {
    const L = live, p = G.player, W = waits(); if (dt > 0) for (const k in W) if ((W[k] -= dt) <= 0) delete W[k];
    if (G.started && dt > 0) { this.keys(); if ((look -= dt) <= 0) { look = 0.25; owed(); } }
    if (L) { if (p.dead || G.zone !== L.zone) this.end(); else { L.t += dt; L.row.tick(L, dt); if (L.t >= L.secs) this.end(); } }
    /* the wind of the whole place goes down with it: grass, cloth and what is heard */
    turned = damp(turned, live && live.id === 'still' ? 0 : 1, live ? 9 : 3, dt); if (turned > 0.995) turned = 1; G.airless = 1 - turned;
    const w = U.uWind.value; if (turned < 1) { if (wind === null) wind = w.z; w.z = wind * turned; } else if (wind !== null) { w.z = wind; wind = null; }
    Cold.update(dt); Ice.update(dt); Boulders.update(dt); if (S.c.spell === 'spring') Ice.ahead(); Looks.update(live, dt); for (const q of this.props) q.update(dt);
  },
  /* the number of a spell puts it on F, and left on a pad's cross the next one; P has the page, where nothing else has opened it (game/schools.js). On the schools' test links those keys are theirs */
  keys() {
    if (MixPage.shown && !MixPage.M.page) MixPage.update(); if (S.c.schools || !G.control || G.paused || G.talking || G.panelOpen || G.player.dead) return; const ids = this.had(); if (!ids.length) return;
    for (const n of new Set(ids.map((id) => this.number(id)))) if (Input.pressed('school' + n)) { const its = ids.filter((id) => this.number(id) === n); this.pick(its[(its.indexOf(S.c.spell) + 1) % its.length]); }   /* (one that is not in hand first gives its number's first) */
    if (Input.pressed('schoolNext') && ids.length > 1) this.pick(ids[(ids.indexOf(S.c.spell) + 1) % ids.length]);
    if (!G.schools && (Input.pressed('tryPage') || (Input.pad && Input.pressed('power')))) MixPage.open();
  },
  /* asked of every shot in flight (game/shots.js): true if it is held here and is not to be moved by its own step; 'gone' if it is to be forgotten */
  holds(s, dt) {
    if (s.dropped) {   /* let go with nothing left in it: it falls, and an arrow lies there to be picked up */
      if (s.def.dart) { G.fx?.burst(s.p, s.def.color || [1, 1, 1], 8, 1.5, 0.06); return 'gone'; }
      s.v.y -= Shots.FALL * dt; s.p.addScaledVector(s.v, dt); const g = Zones[s.zone].groundAt(s.p.x, s.p.z, s.p.y + 0.5); if (s.m) { s.m.position.copy(s.p); s.m.rotation.x -= dt * 3; }
      if (s.p.y > g + 0.05) return true; s.p.y = g + 0.05; s.v.set(s.v.x * 0.01, -1, s.v.z * 0.01); Shots.stick(s); return 'left';
    }
    const L = live; if (!L || s.zone !== L.zone) return false;
    if (L.row.holds) return L.row.holds(L, s, dt);
    if (L.id === 'spring') {   /* the rim that stands takes the speed out of what an enemy sends in from outside it */
      if (L.rime && L.rime.high > 1) {   /* ice: an arrow stands in it, and what bursts or is only light is gone on it. Over the top of it a shot comes in */
        const u = L.rime.met(s, dt); if (u === null) return false; s.p.addScaledVector(s.v, u); say('ice_crack', s.p, 0.7); if (!s.m) { G.fx?.burst(s.p, s.def.color || [1, 1, 1], 10, 1.8, 0.06); return 'gone'; }
        Shots.stick(s); L.rime.stuck.push(Shots.stuck[Shots.stuck.length - 1]); return 'left';
      }
      if (!L.stand || L.t < 0.5 || s.att.team !== 'foe' || Math.hypot(s.x - L.x, s.z - L.z) < L.r) return false; const y = L.pool.at(s.p.x, s.p.z); if (y === null || s.p.y < y - 0.5 || s.p.y > y + STANDS) return false;
      Looks.took(s.p, s.v, y); say('water_catch', s.p); s.v.set(s.v.x * 0.03, 0, s.v.z * 0.03); s.dropped = true; return true;
    }
    if (L.id !== 'still') return false;
    if (!s.hung) { if (!inside(L, s.p)) return false; s.hung = s.v.clone(); s.hungT = 0; say('air_catch', s.p, 0.7); }
    const v = s.hung, u = 1 - clamp(s.hungT / BRAKE, 0, 1), was = s.hungT; s.hungT += dt;
    /* it stops within a pace or so however fast it came, and trembles there */
    if (u > 0) { const step = Math.min(dt, BRAKE - was) * u * Math.min(1, 14 / (v.length() || 1)); _a.copy(s.p).addScaledVector(v, step); if (!Zones[s.zone].blocked(_a.x, _a.y, _a.z, 0.04)) s.p.copy(_a); }
    if (s.m) { s.m.position.copy(s.p); s.m.position.y += Math.sin(G.t * 31 + s.n) * 0.006; } else G.fx?.wake(s.p, s.def.color, 0.8);
    return true;
  },
  /* nothing done where the air is still is heard outside it: a shout that calls the others, a footfall (actors/foes.js, actors/band.js) */
  hushed: (at) => !!live && live.id === 'still' && at.zone === live.zone && inside(live, at.pos),
};
G.gatecast = GateCast;

for (const id in CASTS) { const r = CASTS[id]; SPELLS[id] = { name: r.name, gloss: r.gloss, cost: r.cost, kind: 'gate', desc: r.line, move: r.move, ready: () => GateCast.ready(id), left: () => GateCast.left(id), out: () => !!live && live.id === id, again: () => (live && live.row.press ? live.row.press(live) : live && live.call && !within(live, G.player) ? 'again to bring it to you' : 'again to end it'), cast: (p) => GateCast.begin(id, p) }; }

/* what a great gate gives. The one way a cast is had */
export function gateGives(school, how = 'mend') {
  const id = Object.keys(CASTS).find((k) => CASTS[k].school === school && !CASTS[k].own); if (!id) return null; const r = CASTS[id];
  S.c.casts = { ...S.c.casts, [school]: how === 'take' ? 'take' : 'mend' }; S.c.spell = id; G.emit('skills'); G.emit('save');
  return { id, name: r.name, gloss: r.gloss, line: r.line };
}
/* one that is earned at a place of its own */
export function castGiven(id) { S.c.casts = { ...S.c.casts, [id]: 'mend' }; S.c.spell = id; G.emit('skills'); G.emit('save'); }
/* What a gate has done and not yet paid for. The Wind gate's ring or its seal answered, or water's light gone into you, and no spell of it in your hand: it is given now, as its
   seal or its ring was left, and mended where nothing says. So a character who finished that gate before there were spells to give has one the next time they are taken up, and the old word they
   had goes as it comes. It is told once nothing else is being told */
function owed() {
  const act = !!(G.act && G.act.on), c = S.c.casts || {}, { gaoth: w, uisce: u, cloch: k } = S.w.gates || {} /* (what was done at its seal: game/sealgates.js) */, due = !c.gaoth && (w || (act ? flag('act_lit') : S.w.sigil)) ? ['gaoth', w || (!act && S.w.sigil === 'tear' ? 'take' : 'mend')] : !c.uisce && (u || flag('water_answered')) ? ['uisce', u || 'mend' /* (answered before it had a seal to choose at: Session 3960) */] : !c.cloch && k ? ['cloch', k] : null;
  if (due) tell = gateGives(...due);
  if (tell && !Moment.on && !G.cinematic && G.control && !G.talking && !G.panelOpen) { const many = GateCast.had().length > 1; G.emit('banner', tell.name, (Input.pad ? 'LT' : 'F') + ': ' + tell.line); if (many) G.emit('note', Input.pad ? 'Left on the cross: change which spell is ready' : GateCast.had().map((id) => GateCast.number(id) + ' ' + CASTS[id].name).join(', ') + ': press its number to put it on F'); tell = null; }
}
G.on('resting', () => { for (const k in waits()) delete S.c.waits[k]; });   /* nothing is waited for after a rest */
G.castGiven = castGiven; G.gateGives = gateGives;   /* asked for by the moment at the seal (game/sealmoment.js; Session 3913) */
