/* global THREE */
// What a great gate gives you to cast, with F (Session 3912; docs/design/gate-casts.md, a design until Michael has chosen).
// His note, 28 Dec 2026: "Maybe we can add another ability slot to F, which is a pure magical cast that is neither movement, dodge, jump, nor standard
// attack-oriented? Maybe that can be what you learn at each major gate?"
//
//   `gateGives(school, how)` is the one call a gate makes: 'gaoth' or 'uisce' (the other four have no cast yet, and it hands back null), and `how` is
//   'mend' or 'take', by what was done at its seal. It gives that cast, puts it on F, and hands back { name, gloss, line } to tell the player with.
//   Nothing in the ordinary game calls it: the links `gate-cast-wind` and `gate-cast-water` alone do.
//
// A cast is one row of `CASTS`. To add a third: its row here, how it looks in fx/gatecastfx.js, its sounds in core/gatecastsounds.js. A row has
//   school, name, gloss, line    what the player is told; every word is a draft
//   cost, wait, secs, r          magicka; seconds from its end until the next; how long it lasts; how far it reaches. First guesses, all
//   move                         the body's own gesture (the shape of a row of game/moves.js; `fire` is the moment it takes)
//   begin(L), tick(L, dt), end(L)    L is the one that is out: { row, how, x, y, z, zone, t }. `end` runs however it ends, and leaves nothing behind
// It is a row of SPELLS as well, so the pool, the skill's share of the cost, the line under the bars and the character page have it with nothing more.
// One is out at a time. With it out, F again ends it, and the wait begins. The wait is kept for as long as the page is, and not in a save.
import { G, say } from './ctx.js';
import { S, flag, gain } from './state.js';
import { SPELLS } from './quests.js';
import { Shots } from './shots.js';
import { U } from '../render/shared.js';
import { Zones } from '../world/collide.js';
import { Vanes } from '../world/gatevanes.js';
import { Looks } from '../fx/gatecastfx.js';
import { clamp, damp } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3();
const FLOATS = new Set(['wisp', 'gate-fire', 'gate-water', 'gate-stone', 'gate-shadow', 'gate-light']);   /* what has no weight, and hangs where the air stops */
const BRAKE = 0.16, WET = 60;   /* seconds a shot takes to stop; how long a glowing thing stays cold once water has been over it */
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone;
const inside = (L, p, r = L.r) => (p.x - L.x) ** 2 + (p.y - L.y) ** 2 + (p.z - L.z) ** 2 < r * r;

export const CASTS = {
  /* wind: the air stops. Every arrow, dart and thrown thing within reach stops with it and hangs, theirs and yours; what floats cannot move; and nothing
     that happens inside is heard outside. When it ends yours go on, all at once, at the one you are locked on to. Theirs drop (mended) or go back (taken) */
  still: { school: 'gaoth', name: 'Still Air', gloss: 'ciúin', line: 'The air stops. Arrows hang in it, and a fight in it is heard by nobody else.', cost: 25, wait: 20, secs: 6, r: 12,
    move: { dur: 0.95, fire: 0.42, noHit: true, left: [-0.42, 1.5, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.3, 0.46, 1.62, -0.2, 0.2, 0.9, -0.3, 0, -0.1, 0], [0.42, 0.44, 1.46, -0.5, 0.1, 0.9, -0.4, 0, 0.08, 0.05], [0.72, 0.44, 1.4, -0.5, 0.1, 0.9, -0.4, 0, 0.08, 0.05], [0.95, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
    begin(L) { L.held = new Map(); say('air_stop', G.player.pos); },
    tick(L) { for (const f of G.foes) if (alive(f) && FLOATS.has(f.type) && !L.held.has(f) && inside(L, f.pos)) hang(L, f); },
    end(L) { for (const [f, was] of L.held) { if (was) f.update = was; else delete f.update; } release(L); say('air_go', _a.set(L.x, L.y, L.z)); if (Vanes.live && L.zone === 'gate') Vanes.blown(L.x, L.z, 24); /* the wind comes back, and what hangs there to be moved by it is (Session 3913) */ },
  },
  /* water: a spring where you stand. It stays there, and mends the living who stand in it: mended, whoever they are; taken, it goes with you, mends
     nobody else, and is half as long. It puts out fire and cools what glows */
  spring: { school: 'uisce', name: 'The Spring', gloss: 'tobar', line: 'Water rises where you stand. Stay in it and it heals you.', cost: 30, wait: 30, secs: 10, r: 3.4, heal: 0.035 /* of a whole body's health, a second */,
    move: { dur: 1.05, fire: 0.5, noHit: true, left: [-0.2, 0.42, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.34, 0.36, 0.86, -0.1, 0.1, 0.3, -0.95, 0.1, 0.42, 0.42], [0.5, 0.36, 0.8, -0.06, 0.1, 0.3, -0.95, 0.14, 0.52, 0.5], [0.76, 0.36, 0.8, -0.06, 0.1, 0.3, -0.95, 0.14, 0.5, 0.48], [1.05, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
    begin(L) { if (L.how === 'take') { L.secs *= 0.5; L.r *= 0.5; } say('spring_rise', G.player.pos); quench(L); },
    tick(L, dt) {
      const p = G.player; if (L.how === 'take') { L.x = p.pos.x; L.y = p.pos.y; L.z = p.pos.z; }
      const n = Math.floor(L.t * 2) !== Math.floor((L.t - dt) * 2); if (n) quench(L);
      if (L.t < 0.5) return;
      for (const o of L.how === 'take' ? [p] : [p, G.ally, ...G.foes]) if (o && !o.dead && !o.gone && o.zone === L.zone && !(o.bloodless || o.type === 'dead') && o.hp < o.hpMax && Math.abs(o.pos.y - L.y) < 1.6 && Math.hypot(o.pos.x - L.x, o.pos.z - L.z) < L.r + (o === p ? 0 : o.radius)) {
        o.hp = Math.min(o.hpMax, o.hp + o.hpMax * this.heal * dt); if (o.team === 'foe') o.hpShown = G.t; if (n) Looks.mend(o);
      }
    },
    end(L) { say('spring_sink', _a.set(L.x, L.y, L.z)); },
  },
};

let live = null, turned = 1, wind = null; const waits = {};
/* wind: a body that floats, held where it hangs: not stepped by its own mind, only drawn (Session 3602's way with the frozen) */
function hang(L, f) { L.held.set(f, Object.prototype.hasOwnProperty.call(f, 'update') ? f.update : null); f.release?.(); f.update = (dt) => { f.vel.set(0, 0, 0); f.tickBody(dt); }; }
/* and what was in flight, let go */
function release(L) {
  const p = G.player, t = p.target && alive(p.target) ? p.target : null;
  for (const s of Shots.flying) {
    const v = s.hung; if (!v) continue; s.hung = null; const mine = s.att.team !== 'foe', sp = v.length();
    if (mine) { if (t) Shots.aim(s.p, t.centre(_a), sp, s.v, s.fall); else s.v.copy(v); s.t = 0; continue; }
    if (L.how === 'take' && s.att !== p && !s.att.dead) { const to = s.att.centre(_a); s.att = p; s.n = ++p.swingN; s.x = s.p.x; s.z = s.p.z; Shots.aim(s.p, to, sp, s.v, s.fall); s.t = 0; continue; }
    s.v.set(v.x * 0.02, 0, v.z * 0.02); s.dropped = true;
  }
}
/* water: whatever burns within it is out, and what glows is cold a while */
function quench(L) {
  let n = 0; const near = (x, z, r) => Math.hypot(x - L.x, z - L.z) < L.r + r + 0.8, z = Zones[L.zone];
  for (const q of (z && z.hot) || []) if (!(q.out > G.t) && near(q.x, q.z, Math.max(q.hx, q.hz)) && Math.abs((typeof q.y === 'number' ? q.y : L.y) - L.y) < 2) { q.out = G.t + WET; n++; if (q.quenched) q.quenched(); Looks.steam(q.x, L.y, q.z, Math.max(q.hx, q.hz)); }
  for (const f of G.foes) { if (f.em) for (const m of f.em.fires) if (!m.gone && near(m.x, m.z, 0.5)) { m.gone = true; m.t = Math.max(m.t, m.life); n++; } if (f.sch && f.sch.burn > G.t && near(f.pos.x, f.pos.z, 0)) f.sch.burn = 0; }
  if (G.schools) for (const q of G.schools.patches) if (near(q.x, q.z, q.r)) q.t = 1e3;
  if (n) say('spring_douse', _a.set(L.x, L.y, L.z));
}

export const GateCast = {
  props: [],   /* what stands on the test links to be tried on (world/gatecast-yard.js) */
  get live() { return live; },
  /* seconds until `id` may be cast again */
  left: (id) => Math.max(0, (waits[id] || 0) - G.t),
  /* asked by the player's cast (actors/player.js): true if one is to begin. With this one out, F lets it go */
  ready(id) {
    if (G.Sealing && G.zone === 'gate' && flag('gate_seal') && G.Sealing.here() && G.Sealing.offers().some((o) => o[1] === 'spell')) return false;   /* at a seal this key is the hand laid on it (game/sealmoment.js) */
    if (live && live.id === id) { if (live.t > 0.5) this.end(); return false; }
    const s = this.left(id); if (s > 0) { say('deny'); G.emit('note', CASTS[id].name + ': ' + Math.ceil(s) + (s > 1 ? ' seconds' : ' second')); return false; }
    return true;
  },
  /* the moment of the gesture at which it takes (game/play.js, `castFire`) */
  begin(id, p) {
    if (live) this.end(); const row = CASTS[id], how = (S.c.casts && S.c.casts[row.school]) || 'mend';
    live = { id, row, how, x: p.pos.x, y: p.pos.y, z: p.pos.z, zone: p.zone, r: row.r, secs: row.secs, t: 0 }; row.begin(live); Looks.begin(live); G.cam?.shake(0.1); gain('arcana', 3); G.emit('gatecast', id);
  },
  end() { const L = live; if (!L) return; live = null; waits[L.id] = G.t + L.row.wait; L.row.end(L); Looks.end(L); },
  /* all of it gone, and nothing waited for: another telling is taken up */
  clear() { if (live) { const L = live; live = null; L.row.end(L); } for (const k in waits) delete waits[k]; Looks.clear(); },
  update(dt) {
    const L = live, p = G.player;
    if (L) { if (p.dead || G.zone !== L.zone) this.end(); else { L.t += dt; L.row.tick(L, dt); if (L.t >= L.secs) this.end(); } }
    /* the wind of the whole place goes down with it: grass, cloth and what is heard */
    turned = damp(turned, live && live.id === 'still' ? 0 : 1, live ? 9 : 3, dt); if (turned > 0.995) turned = 1; G.airless = 1 - turned;
    const w = U.uWind.value; if (turned < 1) { if (wind === null) wind = w.z; w.z = wind * turned; } else if (wind !== null) { w.z = wind; wind = null; }
    Looks.update(live, dt); for (const q of this.props) q.update(dt);
  },
  /* asked of every shot in flight (game/shots.js): true if it is held here and is not to be moved by its own step; 'gone' if it is to be forgotten */
  holds(s, dt) {
    if (s.dropped) {   /* let go with nothing left in it: it falls, and an arrow lies there to be picked up */
      if (s.def.dart) { G.fx?.burst(s.p, s.def.color || [1, 1, 1], 8, 1.5, 0.06); return 'gone'; }
      s.v.y -= Shots.FALL * dt; s.p.addScaledVector(s.v, dt); const g = Zones[s.zone].groundAt(s.p.x, s.p.z, s.p.y + 0.5); if (s.m) { s.m.position.copy(s.p); s.m.rotation.x -= dt * 3; }
      if (s.p.y > g + 0.05) return true; s.p.y = g + 0.05; s.v.set(s.v.x * 0.01, -1, s.v.z * 0.01); Shots.stick(s); return 'left';
    }
    const L = live; if (!L || L.id !== 'still' || s.zone !== L.zone) return false;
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

for (const id in CASTS) { const r = CASTS[id]; SPELLS[id] = { name: r.name, gloss: r.gloss, cost: r.cost, kind: 'gate', desc: r.line, move: r.move, ready: () => GateCast.ready(id), left: () => GateCast.left(id), out: () => !!live && live.id === id, cast: (p) => GateCast.begin(id, p) }; }

/* what a great gate gives. The one way a cast is had */
export function gateGives(school, how = 'mend') {
  const id = Object.keys(CASTS).find((k) => CASTS[k].school === school); if (!id) return null; const r = CASTS[id];
  S.c.casts = { ...S.c.casts, [school]: how === 'take' ? 'take' : 'mend' }; S.c.spell = id; G.emit('skills'); G.emit('save');
  return { id, name: r.name, gloss: r.gloss, line: r.line };
}
G.gateGives = gateGives;   /* asked for by the moment at the seal (game/sealmoment.js; Session 3913) */
