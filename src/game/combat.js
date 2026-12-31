/* global THREE */
// One resolver for every blow, whoever swings it: does the blade reach, is it dodged, parried, blocked or taken,
// and what follows. Rolls that decide an outcome come from a stream keyed by who struck whom and which swing.
import { G, say } from './ctx.js';
import { Zones } from '../world/collide.js';
import { rng, clamp } from '../core/util.js';
import { rowOf, share, headed, capped, RIGHT } from './weakness.js';   /* who takes more of what (Session 3928) */
import { harmFrom } from './challenge.js';   /* the challenge's five steps (Session 3598), on a line of its own */

const V3 = THREE.Vector3;
const _b = new V3(), _t = new V3(), _p = new V3(), _q = new V3();
export const PARRY_WINDOW = 0.2;
/* Kinds of harm (Michael's A of 10 Dec 2026): an edge (swords, axes), a point (daggers, arrows), weight (maces) and the word (what a staff or a wand
   casts). How much of each a kind of enemy takes is the table of game/weakness.js, and nowhere else (Session 3928) */
/* a blow's kind is its weapon's (the hand's row), but for what has left the hand: the word (a spell is one, whatever is held as it is said; Session 3897), and an arrow */
export const harmKind = (att, def) => (def.word || def.spell ? 'word' : def.shot ? 'point' : (att.hand && att.hand.harm) || 'edge');
// how wide a beast's head and neck are counted, to either side of the line from its middle to its nose
const NECK = 0.25;

/* whom a blow may land on: yours on what fights you, and so the blows of one who fights beside you (`G.ally`,
   actors/ally.js; a side of its own, `'ally'`, so that nothing counted for you is counted for him); theirs on you
   both. Nothing of yours lands on him, nor his on you */
export const targets = (att) => (att.team === 'player' || att.team === 'ally' ? G.foes : !G.player ? [] : G.crown && G.crown.length ? [G.player, ...(G.ally ? [G.ally] : []), ...G.crown] /* and the Crown's soldiers afield (actors/crown.js; Session 3515) */ : G.ally ? [G.player, G.ally] : [G.player]);

/* does the blade go into the skin of it: asked at five steps of the way, and where into `_p` */
const INTO = 0, NEAR = 0.42, LATER = 0.06;   /* (INTO: nothing round the skin. With 0.15 m a blade's point counted in the air beside the Faolchú, who has 0.16 of his own) */
function skinned(o, b0, t0, b1, t1) {
  for (let s = 1; s <= 5; s++) for (let k = 0; k <= 7; k++) { _p.lerpVectors(b0, b1, s / 5); _q.lerpVectors(t0, t1, s / 5); _p.lerp(_q, k / 7); if (G.Skin.at(o, _p.x, _p.y, _p.z, INTO)) return true; } return false;
}

// called each frame of a move's hit window, after the bodies are posed
export function sweep(att, a) {
  const d = a.def, list = targets(att);
  if (att.team === 'player' && Zones[att.zone].struck) Zones[att.zone].struck(att, a);   /* a bell within the blow (world/ironhaven-vault-things.js; Session 3619) */
  if (d.reach || !att.anim || !att.anim.blade || !att.anim.blade(_b, _t)) {
    // a bite, a fist, a body: an arc in front
    const r = (d.reach || 1.6) * (att.reachK || att.scale), cosA = Math.cos(d.arc || 1.0);
    for (const o of list) {
      if (o.dead || a.hit.has(o) || o.zone !== att.zone) continue;
      const dx = o.pos.x - att.pos.x, dz = o.pos.z - att.pos.z, dist = Math.hypot(dx, dz);
      if (dist > r + o.radius || Math.abs(o.pos.y - att.pos.y) > 2.2) continue;
      if (dist > 0.3 && (dx * att.fx + dz * att.fz) / dist < cosA) continue;
      a.hit.add(o); strike(att, o, d, a, _p.set(o.pos.x - dx * 0.3, o.pos.y + o.height * 0.6, o.pos.z - dz * 0.3));
    }
    return;
  }
  if (att.reachK && att.scale !== att.reachK) { const k = att.reachK / att.scale; _b.sub(att.pos).multiplyScalar(k).add(att.pos); _t.sub(att.pos).multiplyScalar(k).add(att.pos); }   /* yours reaches as far whichever people you are of: read as if on a body of the plain height (Session 4102) */
  _t.sub(_b).multiplyScalar(att.team === 'player' ? 1.14 : 1.04).add(_b);
  if (!a.has) { a.pb.copy(_b); a.pt.copy(_t); a.has = true; }
  for (const o of list) {
    if (o.dead || a.hit.has(o) || o.zone !== att.zone) continue;
    const skin = G.Skin && G.Skin.of(o) ? G.Skin : null;   /* one whose body is asked as it is drawn (actors/drawnbody.js; Session 4082) */
    if (o.swept) { if (o.swept(att, a.pb, a.pt, _b, _t, _p)) { a.hit.add(o); strike(att, o, d, a, _p.clone()); } else if (skin) {
        /* what of it has no name: told a moment after, for the blade may yet come to what has one in the same swing */
        let g = a.graze; if ((!g || g.o !== o) && skinned(o, a.pb, a.pt, _b, _t)) g = a.graze = { o, p: _p.clone(), t: a.t };
        if (g && g.o === o && (a.t - g.t > LATER || a.t + (G.dt || 0) * (a.rate || 1) >= d.hit[1])) { if (o.grazed) o.grazed(g.p); a.graze = null; a.hit.add(o); strike(att, o, d, a, g.p); }
      } continue; }   /* a body of many parts says itself what a blade touched (actors/colossus.js; Session 3593) */
    const rr = o.radius + 0.2 + (d.fat || 0), y0 = o.pos.y - 0.25, y1 = o.pos.y + Math.max(o.height, 1.5) + 0.25;
    /* a beast is longer than it is wide. Its body is counted as a circle about its middle, and its head stands out a
       third of a metre before that circle: a blow seen to pass through a wolf's head counted for nothing (his note of
       9 Dec on the axe and the mace). So the head counts as well, at the height the head is, and no higher */
    const nose = o.nose ? o.nose * o.scale + 0.05 - NECK : 0, yn = o.pos.y + o.height, ox = nose ? o.fx : 0, oz = nose ? o.fz : 0;
    let hit = !!skin && skinned(o, a.pb, a.pt, _b, _t);
    for (let s = 1; s <= 3 && !hit; s++) for (let k = 0; k <= 5; k++) {
      const u = s / 3, w = k / 5;
      _p.lerpVectors(a.pb, _b, u); _q.lerpVectors(a.pt, _t, u); _p.lerp(_q, w);
      if (_p.y < y0 || _p.y > y1 || (skin && !skin.at(o, _p.x, _p.y, _p.z, NEAR) && !(o.also && o.also(_p.x, _p.y, _p.z, 0.15)))) continue;   /* (its circle still counts, but no further off its skin than this) */
      const dx = _p.x - o.pos.x, dz = _p.z - o.pos.z;
      if (dx * dx + dz * dz <= rr * rr || (o.also && o.also(_p.x, _p.y, _p.z, 0.15)) /* a part the hand has chosen, that stands out from it (actors/lockon.js; Session 3857) */) { hit = true; break; }
      if (nose && _p.y <= yn) { const al = clamp(dx * ox + dz * oz, 0, nose), ex = dx - ox * al, ez = dz - oz * al; if (ex * ex + ez * ez <= NECK * NECK) { hit = true; break; } }
    }
    if (hit) { a.hit.add(o); strike(att, o, d, a, _p.clone()); }
  }
  a.pb.copy(_b); a.pt.copy(_t);
}
// a burst around a point (a slam's shock, a spell): everyone of the other side inside it and on the ground
export function blast(att, x, z, r, def, a) {
  let n = 0;
  for (const o of targets(att)) {
    if (o.dead || o.zone !== att.zone) continue;
    const dx = o.pos.x - x, dz = o.pos.z - z;
    if (a && a.only && !a.only.has(o)) continue;   /* (what a maul's head has struck already; game/thump.js) */
    if (dx * dx + dz * dz > (r + o.radius) ** 2 || (def.ground && !o.grounded)) continue;
    strike(att, o, def, a || { n: ++att.swingN, charge: 1 }, _p.set(o.pos.x, o.pos.y + 1, o.pos.z).clone(), x, z); n++;
  }
  return n;
}

/* A blow from hiding (the plan's 2.1): struck by one who is crouched, at a foe that does not yet know of them, it
   does `hand` times its harm, or `shot` times when it is shot, cast or spoken, and a raised guard does not stop it.
   It is shown and heard as a blow into a staggered foe is, with no word. First guesses, both numbers */
export const HIDDEN = { hand: 3, shot: 2 };
const WASTED = 0.7;   /* armour from which a blow is shown for a wasted one */
export function strike(att, tgt, def, a, pt, fromX = att.pos.x, fromZ = att.pos.z) {
  if (tgt.dead) return 'none';
  if (G.ringcast && G.ringcast.between(att, tgt, def)) return 'none';   /* standing stones are between them (game/ringcast.js; Session 4071) */
  if (att.team === 'foe' && Zones[att.zone]?.rime?.stops(att, tgt, def, pt)) return 'none';   /* it fell on the ice at The Spring's edge (game/rimewall.js; Session 4065) */
  /* a school's part in a blow (game/schools.js), on its test links alone: a dome stops one, stone goes through a guard, and what follows one that landed is told at the end */
  const sch = G.schools, mine = !!sch && att === G.player; if (sch && sch.stops(att, tgt, def, pt)) return 'none';
  /* a blow you are no part of (his on them, theirs on him) is seen and heard, and is not felt: no held frame, no
     shake, and a small grey number */
  const felt = att.team !== 'ally' && tgt.team !== 'ally';
  let kx = tgt.pos.x - fromX, kz = tgt.pos.z - fromZ; const kl = Math.hypot(kx, kz) || 1; kx /= kl; kz /= kl;
  if (tgt.iframe) { G.emit('dodged', tgt, att, def); return 'dodge'; }
  /* one that is not to be struck now, by any hand or from any side: a Duelist in its bow (`meets`, actors/duelist.js; Session 3650) */
  if (tgt.meets && tgt.meets(att, def)) {
    G.fx?.spark(pt, 'parry', 22); say('parry', pt); if (felt) { G.hitstop = Math.max(G.hitstop, 0.1); G.cam?.shake(0.3); }
    if (!(def.shot || def.spell || def.word)) att.onParried(tgt); G.emit('parry', tgt, att); return 'parry';
  }
  const R = rng('h:' + att.id + ':' + tgt.id + ':' + a.n);
  const crit = !!def.crit || tgt.mode === 'stagger', hid = !!att.sneak && !!tgt.knows && !tgt.knows(att), keen = crit || hid;
  let dmg = att.power * def.dmg * (a.charge || 1) * R.range(0.93, 1.07) * (crit ? (def.crit ? 1 : 1.6) : 1) * (hid ? (def.shot || def.spell || def.word ? HIDDEN.shot : HIDDEN.hand) : 1);
  if (att.dmgMod) dmg *= att.dmgMod(tgt, def, a);
  if (mine) dmg *= sch.harm(tgt, def, a);
  /* a warm blade's harm is partly the word's (att.wordPart; game/state.js, embers), and each part is taken as its own
     kind is. What is cast, shot or spoken is not the blade's, and is as it was */
  const T = rowOf(tgt), part = def.word || def.shot || def.spell ? 0 : att.wordPart || 0;
  let took = share(T, harmKind(att, def), def.shot) * (1 - part) + share(T, 'word') * part; if (mine) took = sch.takes(tgt, def, took); const shotHead = !!def.head && tgt.armor < WASTED; dmg = shotHead ? capped(dmg * headed(T, harmKind(att, def), took, (crit ? (def.crit ? def.dmg : 1.6) : 1) * (hid ? HIDDEN.shot : 1)), dmg * took, took, tgt.hpMax) : dmg * took; if (tgt.soft) dmg *= tgt.soft(def); /* laid out, for a moment, and taking more (actors/leviathan-body.js; Session 3793) */ if (sch && tgt === G.player) dmg *= sch.taken(def); /* stone holds you up */
  const hard = harmFrom(att);   /* the challenge: what the blow takes from health, and only that (a guard pays what it always paid) */
  const facing = tgt.fx * -kx + tgt.fz * -kz > 0.15;
  if (tgt.block && facing && !def.unblockable && !keen && !(mine && sch.breaks(tgt, def, a, pt))) {
    if (G.t - tgt.parryT <= PARRY_WINDOW + (tgt.parryBonus || 0) && def.parry !== false) {
      G.fx?.spark(pt, 'parry', 22); say('parry', pt); G.hitstop = Math.max(G.hitstop, 0.1); G.cam?.shake(0.3);
      /* a blade turned leaves its owner open. An arrow turned leaves the archer where it stood, thirty metres off */
      if (!def.shot) att.onParried(tgt); G.emit('parry', tgt, att);
      return 'parry';
    }
    /* a ward is a guard as any other, and costs the stamina a block does (MAGE, moves.js) */
    const big = def.big ? 1.5 : 1, ward = !!tgt.ward;
    if (tgt.team === 'player') {
      const cost = tgt.mirror && def.shot ? 0 /* the Stillwater Shield (game/treasures.js; Session 3909) */ : dmg * 0.95 * big * (tgt.guardCost || 1); tgt.stam -= cost; tgt.stamT = G.t;
      const chip = dmg * hard * (1 - (tgt.blockRate || 0.8)); if (chip > 0.5) { tgt.hp = Math.max(1, tgt.hp - chip); }
      if (tgt.stam <= 0) { tgt.stam = 0; tgt.onStagger(1.15); }
      else { tgt.vel.x += kx * 2.6 * big; tgt.vel.z += kz * 2.6 * big; tgt.anim.flinch(kx, kz, 0.6 * big); }
    } else {
      /* a guard stops the harm of a blow and not its weight: what the weapon adds to that (a mace's 60%) is added here too */
      const n = def.post * 13 * (att.postK || 1); tgt.post += tgt.braced ? tgt.braced(def, n) : n; tgt.postT = G.t;   /* `braced`: its feet are set (actors/clearing.js; Session 3596) */
      if (tgt.post >= tgt.postMax) tgt.onStagger(2.2); else { tgt.vel.x += kx * 2; tgt.vel.z += kz * 2; tgt.anim.flinch(kx, kz, 0.6); }
    }
    G.fx?.spark(pt, 'block', 10); say(ward ? 'ward' : 'block', pt); if (felt) { G.hitstop = Math.max(G.hitstop, 0.045); G.cam?.shake(0.14 * big); }
    G.emit('blocked', tgt, att, dmg);
    return 'block';
  }
  const heft = att.hand && att.hand.through && !def.shot && !def.spell && !def.word && tgt.armor < WASTED ? att.hand.through : 1;   /* a maul's goes part way through steel too, though not through what is proof (HANDS, moves.js; Session 4078) */
  dmg *= hard * (1 - clamp(tgt.armor, 0, 0.8) * heft * (att.through ?? 1) /* a high grade's blow goes part way through what you wear (game/grades.js; Session 3852) */);
  dmg = Math.max(1, Math.round(dmg));
  tgt.hp -= dmg; tgt.post += def.post * 10 * (att.postK || 1) * (att.postMod ? att.postMod(def) : 1); tgt.postT = G.t;
  G.fx?.spark(pt, tgt.bloodless ? 'dust' : 'hit', def.big || keen ? 18 : 10, kx, kz);
  /* a blow the foe cares little for is a small grey number and a knock with no ring in it; one it cares for is a pale gold one */
  /* and so is one that lands on what turns most of it aside: the stone giant's dark stone, the Leviathan's bone, a gargoyle while it is stone. One who shoots from across a room had
     no other way to know that the arrow was wasted, and its bar goes grey for a moment too (ui/hud.js; Session 3884). Only what is seen and heard: the harm is as it was */
  const poor = took < 1 || (tgt.team === 'foe' && tgt.armor >= WASTED); if (poor) tgt.poorT = G.t;
  /* the blow that suits what it hit (game/weakness.js): it cracks, bleeds or is thrown, with a sound of its own, and the bar goes gold for a moment (fx/struck.js; ui/hud.js) */
  const right = !poor && !!T && took >= RIGHT; if (right) tgt.keenT = G.t;
  /* one in the head: a red-orange number, a sharp mark at the crosshair (ui/hud.js) and a crack of its own, whatever else the blow was: never the gold of the right weapon (Session 3956) */
  if (shotHead) { tgt.headT = G.t; G.headT = G.t; say('head_hit', pt); }
  G.fx?.number(pt, dmg, shotHead && felt ? 'head' : !felt ? 'hit dull' : (keen ? 'crit' : tgt.team === 'player' ? 'hurt' : 'hit') + (poor ? ' dull' : took > 1 ? ' keen' : ''));
  say(poor ? 'hit_dull' : keen ? 'crit' : tgt.metal ? 'hit_metal' : 'hit_flesh', pt);
  if (felt) { G.hitstop = Math.max(G.hitstop, (def.stop || 0.05) * (keen ? 1.5 : 1)); G.cam?.shake(tgt.team === 'player' ? 0.45 : def.big || keen ? 0.3 : 0.16); }
  G.emit('hit', att, tgt, dmg, def);
  if (tgt.hp <= 0) tgt.onDie(att, kx, kz);
  else if (tgt.post >= tgt.postMax && tgt.mode !== 'stagger') { tgt.onHurt(att, def, kx, kz); tgt.onStagger(tgt.staggerDur || 2); }
  else tgt.onHurt(att, def, kx, kz);
  if (right) {
    if (T.knock && !tgt.dead) { tgt.vel.x += kx * T.knock; tgt.vel.z += kz * T.knock; }
    if (G.struck) G.struck(tgt, T, part > 0 || harmKind(att, def) === 'word', pt, kx, kz, def.big || keen);
  }
  if (mine) sch.landed(tgt, def, a, pt, kx, kz, dmg);
  return 'hit';
}
