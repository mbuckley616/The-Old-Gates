/* global THREE */
// Things that fly. An arrow leaves the bow, falls a little on its way, and is a blow where it lands: combat.js's strike
// resolves it, so a shield, a roll and a turn answer an arrow as they answer a blade (docs/design/three-ways-to-fight.md).
// One that misses stays where it stuck, to be had back by walking over it. A dart from a staff (1.7) is the same thing
// made of light: it does not fall, leaves nothing behind, and one that was gathered bursts where it lands. A wand's
// gathered cast is one heavy bolt: no burst, and a harder landing. A Wraith's ember (1.11) is a dart that falls a
// little (`fall` on the blow) and bursts.
import { G, say } from './ctx.js';
import { strike, targets } from './combat.js';
import { S, give } from './state.js';
import { rng } from '../core/util.js';
import { Zones } from '../world/collide.js';
import { heldItem } from '../actors/rig.js';

const V3 = THREE.Vector3;
/* a shot pointed by hand holds its line this far, in metres, and only then begins to fall: "firing fast & straight, with a gradual arc over a distance" (his, 9 Dec 2026). A tapped one, half as fast
   as a full draw, came down a metre under the mark at twenty metres (Session 3956) */
export const STRAIGHT = 25;
// how fast a shot falls, how long one may fly, how long a spent one lies before it is lost, and how many may lie at once
const FALL = 9, LIFE = 3, KEEP = 300, MOST = 40, REACH = 1.3;
const flying = [], stuck = [];
const _hit = new V3(), _d = new V3(), _fwd = new V3(0, 0, -1);

const along = (m, v) => { _d.copy(v).normalize(); m.quaternion.setFromUnitVectors(_fwd, _d); };
const drop = (s) => { if (s.m) s.m.parent?.remove(s.m); };
// a dart that has met something is gone in a puff of its own light
function spent(s) { if (s.def.heavy) { G.fx?.burst(s.p, s.def.color, 30, 5, 0.12); say('spell_hit', s.p, 0.8); G.cam?.shake(0.12); } else { G.fx?.burst(s.p, s.def.color, 14, 3, 0.08); say('dart_hit', s.p, 0.6); } }
// a gathered cast is a blow to everything of the other side within its width, from where it landed
function burst(s) {
  const r = s.def.burst, a = { n: s.n, charge: s.charge };
  for (const o of targets(s.att)) {
    if (o.dead || o.zone !== s.zone) continue; const dx = o.pos.x - s.p.x, dz = o.pos.z - s.p.z;
    if (o.within ? !o.within(s.p.x, s.p.y, s.p.z, r * 0.5) : dx * dx + dz * dz > (r + o.radius) ** 2 || s.p.y < o.pos.y - r || s.p.y > o.pos.y + o.height + r) continue;
    strike(s.att, o, s.def, a, (o.within ? _d.copy(s.p) : _d.set(o.pos.x, o.pos.y + o.height * 0.6, o.pos.z)).clone(), s.p.x, s.p.z);
  }
  G.fx?.burst(s.p, s.def.color, 44, 7, 0.16); G.fx?.ring(s.p.x, Zones[s.zone].groundAt(s.p.x, s.p.z, s.p.y + 0.5), s.p.z, r + 0.4, 0xffe9a8, 0.35); say('spell_hit', s.p); G.cam?.shake(0.16);
}
function stick(s) {
  /* drawn back a hand along its flight, so the head is in the thing it met and the shaft stands out of it */
  _d.copy(s.v).normalize(); s.m.position.copy(s.p).addScaledVector(_d, -0.12); along(s.m, s.v);
  stuck.push({ m: s.m, p: s.m.position, zone: s.zone, at: G.t }); say('arrow_stick', s.p, 0.7);
  while (stuck.length > MOST) drop(stuck.shift());
}
/* what a school does where its shot came down (game/schools.js; its test links alone) */
const fell = (s, o) => { if (s.def.school && G.schools) G.schools.fell(s, o); };

/* an arrow that goes home when it is done (the Swallowtail Bow's, game/treasures.js): true if it is on its way, and so not left here */
const home = (s) => !!s.def.fetch && s.def.fetch(s);

export const Shots = {
  flying, stuck, FALL, stick,
  // the velocity that carries a shot from `from` to `to` at about `speed`: straight there, lifted by what it will fall
  aim(from, to, speed, out, fall = FALL) { out.copy(to).sub(from); const t = Math.max(out.length() / speed, 0.02); out.multiplyScalar(1 / t); out.y += fall * t * 0.5; return out; },
  // `def` is the blow it will be (combat.js), and `charge` how far the draw had gathered
  loose(att, from, vel, def, charge = 1) {
    let m = null; if (!def.dart) { m = heldItem('arrow'); m.position.copy(from); along(m, vel); G.scene.add(m); }
    flying.push({ m, p: from.clone(), v: vel.clone(), att, def, charge, fall: def.fall ?? (def.dart ? 0 : FALL), zone: att.zone, t: 0, x: att.pos.x, z: att.pos.z, n: ++att.swingN });
  },
  update(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const s = flying[i], zone = Zones[s.zone]; let done = false;
      if (s.zone !== G.zone) { drop(s); flying.splice(i, 1); continue; }
      { const how = G.gatecast && G.gatecast.holds(s, dt); if (how) { if (how !== true) { if (how === 'gone') drop(s); flying.splice(i, 1); } continue; } }   /* hung in still air (game/gatecast.js; Session 3912) */
      /* a quarter of a metre at a time: at 45 metres a second a whole step would pass through a wolf */
      const n = Math.max(1, Math.ceil(s.v.length() * dt / 0.25)), h = dt / n;
      for (let k = 0; k < n && !done; k++) {
        if (!s.def.straight || (s.gone = (s.gone || 0) + s.v.length() * h) > s.def.straight) s.v.y -= s.fall * h; s.p.addScaledVector(s.v, h);
        if (zone.shot) zone.shot(s);   /* a bell it may ring on its way (world/ironhaven-vault-things.js; Session 3619) */
        if (G.waterfight && G.waterfight.wets(s, h)) { drop(s); done = true; break; }   /* the water ends it (Session 3920) */
        if (G.schools && G.schools.turned(s)) { drop(s); done = true; break; }
        for (const o of targets(s.att)) {
          if (o.dead || o.zone !== s.zone) continue;
          const dx = o.pos.x - s.p.x, dz = o.pos.z - s.p.z;
          /* yours, pointed by hand, in the head: which may stand out before the body a shot is told by (a wolf's), or be further on inside it (game/headshots.js; Session 3956) */
          const may = s.def.byHand && !s.def.burst && s.att === G.player && o.team === 'foe' && G.heads && dx * dx + dz * dz < (o.within ? 400 : (o.radius + 3) ** 2); let head = may && !o.within /* (one made of parts says first that it is touched, and where: its armour is told by that) */ && G.heads.met(o, s.p, s.v, h, false, _hit);
          if (!head && (o.within ? !o.within(s.p.x, s.p.y, s.p.z, 0.12) /* a body of many parts (actors/colossus.js; Session 3593) */ : dx * dx + dz * dz > (o.radius + 0.12) ** 2 || s.p.y < o.pos.y - 0.1 || s.p.y > o.pos.y + o.height + 0.12)) continue;
          if (may && !head) head = G.heads.met(o, s.p, s.v, h, true, _hit);
          if (s.def.burst) { burst(s); fell(s, o); done = true; break; }
          const how = strike(s.att, o, head ? { ...s.def, head: true } : s.def, { n: s.n, charge: s.charge }, (head ? _hit : s.p).clone(), s.x, s.z);
          /* rolled through, it flies on; met by a guard or a turn, it falls spent at the feet; in the body, it stays there
             until the body falls */
          if (how === 'dodge') continue;
          fell(s, o);
          if ((how === 'block' || how === 'parry') && o.returns && o.returns(s)) drop(s); /* the Stillwater Shield (the same) */
          else if (s.def.dart) spent(s); else if (home(s)) { drop(s); if (o.dead) Shots.back(o); } else if (how === 'hit') { if (o.team === 'foe') o.arrows = (o.arrows || 0) + 1; drop(s); if (o.dead) Shots.back(o); } else if (how === 'block' && o.catches && o.catches(s)) { /* it stays in the shield (actors/deadways.js; Session 3643) */ } else { s.p.y = zone.groundAt(s.p.x, s.p.z, s.p.y) + 0.04; s.v.set(s.v.x * 0.01, -1, s.v.z * 0.01); stick(s); }
          done = true; break;
        }
        if (!done && zone.blocked(s.p.x, s.p.y, s.p.z, 0.04)) { fell(s, null); if (s.def.burst) burst(s); else if (s.def.dart) spent(s); else if (home(s)) drop(s); else stick(s); done = true; }
      }
      if (!done) { s.t += dt; if (s.m) { s.m.position.copy(s.p); along(s.m, s.v); if (s.def.school) G.fx?.wake(s.p, s.def.color, 1.2); } else G.fx?.wake(s.p, s.def.color, s.def.burst || s.def.heavy ? 1.7 : 1); if (s.t > LIFE) { home(s); drop(s); done = true; } }
      if (done) flying.splice(i, 1);
    }
    const p = G.player;
    for (let i = stuck.length - 1; i >= 0; i--) {
      const s = stuck[i]; let gone = G.t - s.at > KEEP;
      if (!gone && p && !p.dead && s.zone === p.zone && G.t - s.at > 0.4 && Math.abs(s.p.y - p.pos.y - 0.8) < 1.6 && (s.p.x - p.pos.x) ** 2 + (s.p.z - p.pos.z) ** 2 < REACH * REACH) { give('arrow', 1); gone = true; }
      if (gone) { drop(s); stuck.splice(i, 1); }
    }
  },
  // what a body gives back when it falls, however it fell: three in four of the arrows in it, by a roll of its own
  back(o) {
    if (!o.arrows || o.team === 'player') return; const R = rng('arrows:' + o.id + ':' + S.w.day + ':' + o.arrows); let n = 0;
    for (let i = 0; i < o.arrows; i++) if (R.chance(0.75)) n++;
    o.arrows = 0; if (n) give('arrow', n);
  },
  // a new game, a save taken up, a door gone through: nothing is left in the air or in the ground
  clear() { for (const s of flying) drop(s); for (const s of stuck) drop(s); flying.length = 0; stuck.length = 0; },
};
