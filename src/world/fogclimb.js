/* global THREE */
// The crews in the water, and up out of it (Session 3904; Michael, 28 Dec 2026: "Having crew members swim from the water and climb the boats would be great to add as well", and of one
// who is in the water with them: "they should continue trying to pull you down deeper into the depths of the ocean, until you drown").
//   One of them comes up from under, swims to the side of the ship you are on, climbs it with the water running off him and comes over the rail. Struck while he climbs, he falls back.
//   Those who went over the rail with you are the same men in the same water: thrown off, they hang a moment, and then they come after you, for as long as you are in it; and when you are
// out of it, up the side.
//   How a body climbs is `actors/climb.js`; `CLIMB` below hands him his way up, and `OVER` the rail.
import { G, say } from '../game/ctx.js';
import { waterAt } from './land.js';
import { Zones } from './collide.js';
import { Grip, hangs, openAt, rails } from './foggrab.js';
import { wayOf } from '../actors/climb.js';
import { crawls, told } from './fogcrawl.js';
import { PAW, pawing, paws, slips } from './fogcast.js';   /* her side, with way on her (Session 4075) */
import { clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* `swim`: metres a second, after you and to a ship; `reach`: how near he begins to reach in the water, `wind` and `lunge` as on a deck, and `touch`; `rate`: metres a second up a side; `over`: seconds at the rail;
   `deep`: how far down they will follow; `tries`: thrown off so often in the water, he goes down and does not come back; `out`: how far off the side a body hangs */
export const SEA = { along: 0.75 /* of your own pace, while he draws his arms back */, swim: 2.5, home: 1.9, from: 2.3, wind: 0.5, lunge: 0.32, step: 5.8, touch: 1.28, rate: 0.65, over: 1.15, deep: 60, tries: 3, out: 0.36, wet: 14 };

/* ---- how a body climbs is `actors/climb.js` (Session 3905): he is handed the way up her side, its holds where her planks are at each height, and the rail for its edge */
const hang = (f) => {
  const w = f.way; if (f.clb === w && f.clw) return f.clw; f.clb = w; const p = [];
  for (let y = f.y0; y < w.y + 0.7; y += 0.45) { const y1 = f.pos.y; f.pos.y = y - 0.9; const o = off(f, w) - SEA.out + 0.05; f.pos.y = y1; p.push([w.x + w.dx * o, y, w.z + w.dz * o]); }
  let out = [w.dx, w.dz], edge = [w.x + w.dx * 0.5, w.y + 0.86, w.z + w.dz * 0.5], y0 = f.y0; const D = w.D; /* (in her own space, so that his hands go with her) */
  if (D) { const q = (a) => { const l = D.local(_a.set(a[0], a[1], a[2]), _a); return [l.x, l.y, l.z]; }; for (let i = 0; i < p.length; i++) p[i] = q(p[i]); edge = q(edge); out = [w.l[3] - w.l[0], w.l[5] - w.l[2]]; y0 = p[0][1]; }
  return (f.clw = wayOf({ p, kind: 'face', out, y0, step: 0.45, edge, frame: D }));
};
export const CLIMB = { state(s, f) { s.mode = 'air'; s.vx = s.vz = s.vy = 0; s.gesture = null; s.climb = hang(f); } };
export const OVER = { state(s, f) { s.mode = 'air'; s.vx = s.vz = s.vy = 0; s.climb = hang(f); s.gesture = 'mantle'; s.u = Math.min(1, f.ov); s.reach = f.way.y + 0.86 - f.top; s.climbOn = false; } };

/* is his body in this one's hands and not in the ordinary way of a body on its feet */
export const afloat = (f) => f.hands === 'crawl' || f.hands === 'stare' || f.hands === 'swim' || f.hands === 'grope' || f.hands === 'climb' || f.hands === 'over' || f.hands === 'drop' || f.hands === 'sink' || f.hands === 'paw' || f.hands === 'fall' || (f.hands === 'hold');
/* what the animator is told of him, over what an enemy tells it */
export function tell(f, s) {
  s.climb = null; if (f.hands === 'crawl') told(f, s); else if (f.hands === 'stare') { if (f.cling) { s.mode = 'air'; s.vx = s.vz = s.vy = 0; s.gesture = null; s.climb = f.cling.way; } } else if (f.hands === 'climb') CLIMB.state(s, f); else if (f.hands === 'over') OVER.state(s, f);
  else if (f.hands === 'hold') { if (Grip.at !== 'deck') { s.mode = 'air'; s.vy = 1.5 * Math.sin(G.t * 5 + f.slot); s.vx = s.vz = 0; } }
  else if (f.hands === 'drop' || f.hands === 'fall') { s.mode = 'air'; s.vy = f.vel.y; }
  else if (f.hands === 'paw') { s.mode = 'air'; s.vx = s.vz = 0; s.vy = Math.sin(G.t * 5) * 1.5; s.gesture = PAW(f); }
  else if (f.hands === 'swim' || f.hands === 'grope' || f.hands === 'sink') {
    const L = f.look || (f.look = { ph: 0, k: 0, up: 0, spear: 0, pitch: 0, hang: 1, fast: 0, arch: 0 }), v = Math.hypot(f.vel.x, f.vel.y, f.vel.z), top = waterAt(f.pos.x, f.pos.z, 0); if (f.pos.y > top - 0.2) { s.mode = 'air'; s.vy = f.vel.y; return; }
    if (f.hands === 'grope') { s.mode = 'air'; s.vx = s.vz = 0; s.vy = Math.sin(G.t * 4) * 2; return; } s.mode = 'under'; s.gesture = null; s.under = L; void v;
  }
}
const stroke = (f, dt) => { const L = f.look || (f.look = { ph: 0, k: 0, up: 0, spear: 0, pitch: 0, hang: 1, fast: 0, arch: 0 }), v = Math.hypot(f.vel.x, f.vel.y, f.vel.z), go = v > 0.8 && !(f.stun > 0); L.ph = (L.ph + (go ? dt / 1.5 : 0)) % 1; L.k = damp(L.k, go ? 1 : 0, 5, dt); L.hang = damp(L.hang, go ? 0 : 1, 3, dt); L.pitch = damp(L.pitch, go ? clamp(Math.asin(clamp(f.vel.y / v, -1, 1)), -1.3, 1.3) : 0, 3, dt); L.up = f.hands === 'sink' ? 1 : 0; };
const drips = (f, dt) => { f.dripT = (f.dripT || 0) - dt; if (f.dripT <= 0 || G.noDraw || !G.fx) return; const k = f.dripT / SEA.wet; if (Math.random() > dt * 60 * k) return; G.fx.soft.emit(f.pos.x + (Math.random() - 0.5) * 0.5, f.pos.y + 0.4 + Math.random() * 1.1, f.pos.z + (Math.random() - 0.5) * 0.5, 0, -0.4, 0, 0.5, 0.022 + Math.random() * 0.03, 0.74, 0.8, 0.84, 0.6, 9.8, 0.2, 0); };
const splash = (f, k = 1) => { say('step_water', f.pos, 0.9 * k); if (G.noDraw || !G.fx) return; G.fx.wy = 0; G.fx.ripple(f.pos.x, f.pos.z, 1.2 * k, 18); for (let i = 0; i < 26 * k; i++) { const a = Math.random() * 6.283, o = 0.4 + Math.random() * 1.1; G.fx.soft.emit(f.pos.x + Math.cos(a) * 0.3, 0.05, f.pos.z + Math.sin(a) * 0.3, Math.cos(a) * o, 1 + Math.random() * 2.2, Math.sin(a) * o, 0.6 + Math.random() * 0.4, 0.05 + Math.random() * 0.09, 0.8, 0.86, 0.88, 0.5, 9, 0.5, 0.2); } };

/* how far off the rail's line he hangs at the height he is at: her side falls in toward the water, and he keeps to it */
function off(f, w) { const P = f.on; if (!P || !P.inset) return 0.5 + SEA.out; const l = P.deck.local(_b.set(w.x, f.pos.y + 0.9, w.z), _b), z = l.z, y = l.y, l2 = P.deck.local(_a.set(w.x + w.dx, f.pos.y + 0.9, w.z + w.dz), _a); return 0.5 + SEA.out - P.inset(z, y) * Math.min(1, Math.abs(l2.x - l.x)); }

/* the place on a ship's side to come up at: open water under it, near you, and not where another is climbing */
export function side(P, q, men, R) { const l = rails(P, q, true, 20).filter((r) => !men.some((m) => m.way && m.hands !== 'sink' && Math.hypot(m.way.x - r.x, m.way.z - r.z) < 1.6)); const w = l.length ? l[Math.min(l.length - 1, Math.floor(R() * Math.min(l.length, 4)))] : null; if (w) { const D = P.deck, a = D.local(_a.set(w.x, w.y, w.z), _a).clone(), b = D.local(_b.set(w.x + w.dx, w.y, w.z + w.dz), _b); w.D = D; w.l = [a.x, a.y, a.z, b.x, b.y, b.z]; } return w; }
/* where that place on her is now. She moves, at her berth on the sea and under way, and he climbed to where her rail had been, and stepped over it on to nothing (Session 3991) */
const rides = (w) => { if (!w.D) return w; const l = w.l; w.D.world(l[0], l[1], l[2], _a); w.D.world(l[3], l[4], l[5], _b); w.x = _a.x; w.y = _a.y; w.z = _a.z; const x = _b.x - _a.x, z = _b.z - _a.z, n = Math.hypot(x, z) || 1; w.dx = x / n; w.dz = z / n; return w; };
/* toward a place, under the water, going round what lies there */
function go(f, x, y, z, sp, dt) {
  const dx = x - f.pos.x, dy = y - f.pos.y, dz = z - f.pos.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, l / 0.6); f.vel.x = damp(f.vel.x, dx / l * sp * k, 3.2, dt); f.vel.y = damp(f.vel.y, dy / l * sp * k, 3.2, dt); f.vel.z = damp(f.vel.z, dz / l * sp * k, 3.2, dt); if (Math.hypot(dx, dz) > 0.3) f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 4, dt); return l;
}
const swam = (f, dt) => {
  f.pos.addScaledVector(f.vel, dt); /* not up through a hull: under anything that floats he is a keel's depth down */
  if (f.pos.y > -3.4 && !openAt(f.pos.x, f.pos.z, -0.1)) f.pos.y = Math.min(f.pos.y, damp(f.pos.y, -3.6, 6, dt)); if (f.pos.y > -1.35) f.pos.y = Math.max(f.hands === 'grope' ? -0.8 : -1.35, Math.min(f.pos.y, -1.35));
};

/* whose planks he is on now */
function lands(f, q) { const P = f.planksAt ? f.planksAt(q) : null; if (P) f.on = P; f.homeDeck = f.deck = f.on.deck; f.deckK = 1; f.home.x = q.x; f.home.z = q.z; f.homeY = q.y; }
/* how far in from the rail there are planks for his feet, and how high: at a raked stern half a metre in is still over the sea, and he stepped down on to nothing (Session 3952) */
function lands0(f, w) { const D = f.on.deck; for (let u = 0.55; u < 3; u += 0.2) { const x = w.x - w.dx * u, z = w.z - w.dz * u, y = D.ground(x, z, w.y + 1, -1e9); if (y > w.y - 0.9 && !D.blocked(x, y + 0.9, z, 0.2)) return [u, y - w.y]; } return [0.55, 0]; }
/* what one of them in the water does. `men`: all there are; `P`: the deck you stand on, or null; `R`: his stream of rolls */
export function water(f, dt, p, men, P, R) {
  const top = waterAt(f.pos.x, f.pos.z, 0); f.grounded = false; f.airT = 0; f.wet = 0; f.doing = null; stroke(f, dt); if (f.way) { rides(f.way); if (f.hands === 'climb' || f.hands === 'over') f.top = f.way.y + 0.86 - 1.34; }
  switch (f.hands) {
    /* over whatever is in his way (world/fogcrawl.js; Session 3952): struck while he is off his feet he falls; and it ends on somebody's planks, or in the water */
    case 'crawl': {
      if (f.hp < f.hhp - 0.01) { const over = f.crk !== 'flat' && Zones.sea.groundAt(f.pos.x, f.pos.z, f.pos.y) < -5; f.hands = over ? 'drop' : ''; f.mode = over ? 'move' : 'hurt'; f.mt = 0.5; f.grounded = false; f.vel.set(0, 0, 0); lands(f, f.pos); say('fog_sigh', f.pos, 1); return; }
      drips(f, dt); const on = crawls(f, dt), d = Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z), near = f.crk === 'flat' && d < 1.5 && Math.abs(p.pos.y - f.pos.y) < 0.6 && f.on.deck.body.groundAt(f.on.deck.local(f.pos, _a).x, _a.z, _a.y) > _a.y - 0.3; if (on && !near) return;
      if (f.pos.y < top - 0.7 && !Zones.sea.dry(f.pos.x, f.pos.y + 0.1, f.pos.z) /* (in her hold he is under the sea's top and not in it: he swam down through her floor; Session 3991) */) { splash(f, 0.8); f.hands = 'swim'; f.way = null; f.wayT = 0; f.homeDeck = f.deck = null; f.vel.set(0, -2, 0); return; } f.hands = ''; f.grounded = true; f.airT = 0; const v = f.cr.leap ? 0.45 : 0; f.vel.set(f.vel.x * v, 0, f.vel.z * v); if (f.to && !on) f.on = f.to.P; lands(f, f.pos); if (f.cr.leap) say('step_wood', f.pos, 1.4); f.cool = Math.max(f.cool, 0.35); return;
    }
    case 'sink': f.vel.x = damp(f.vel.x, 0, 1, dt); f.vel.z = damp(f.vel.z, 0, 1, dt); f.vel.y = f.pos.y > top - 0.3 ? f.vel.y - 12 * dt : damp(f.vel.y, -1.7, 1.5, dt); f.pos.addScaledVector(f.vel, dt); f.lost = (f.lost || 0) + dt; return;
    case 'drop': f.vel.y -= 13 * dt; f.pos.addScaledVector(f.vel, dt); f.doing = null; if (f.pos.y < top - 0.8) { splash(f); say('fog_sigh', f.pos, 0.7); f.vel.y = -3; f.hands = 'sink'; } return;
    /* over your rail, and he swims; and his hands on her side, and she goes from under them (world/fogcast.js; Session 4075) */
    case 'fall': f.vel.y -= 13 * dt; f.pos.addScaledVector(f.vel, dt); if (f.pos.y < top - 0.8) { splash(f); f.vel.multiplyScalar(0.3); f.vel.y = -2.5; f.hands = 'swim'; f.way = null; f.wayT = 0; f.stun = 1.6; } return;
    case 'paw': if (!pawing(f, dt)) { f.hands = 'swim'; f.stun = 0.9; f.way = null; f.wayT = 1.5; f.pawed = (f.pawed || 0) + 1; f.vel.set(0, -0.6, 0); say('fog_lap', f.pos, 1); say('fog_sigh', f.pos, 0.6); } return;
    case 'swim': case 'grope': {
      f.stun = Math.max(0, (f.stun || 0) - dt); if (f.pos.y > top - 0.9) { f.vel.y -= 13 * dt; f.pos.addScaledVector(f.vel, dt); if (f.pos.y <= top - 0.9) { splash(f); f.vel.multiplyScalar(0.4); } return; }
      if ((f.off3 || 0) >= SEA.tries) { f.hands = 'sink'; return; }
      if (f.stun > 0) { f.vel.multiplyScalar(Math.exp(-1.6 * dt)); swam(f, dt); return; }
      const under = p.mode === 'dive', hung = p.pos.y < 0.9 && !!hangs(p) /* (on a net, and his feet still in reach from the water; Session 3991) */, wet = !p.dead && (under || (p.wet > 0.9 && p.mode === 'move') || hung); if (p.dead) { f.hands = 'sink'; return; }
      if (f.pos.y < -SEA.deep) { f.hands = 'sink'; return; }
      if (wet && !Grip.men.includes(f)) {
        const tx = p.pos.x, ty = p.pos.y - 0.55, tz = p.pos.z, d = Math.hypot(tx - f.pos.x, ty - f.pos.y, tz - f.pos.z); f.way = null;
        if (f.hands === 'grope') {
          f.ht += dt; f.doing = f.rch2 || (f.rch2 = (P2) => { const w = smooth(0, 0.35, f.ht), g = smooth(SEA.wind, SEA.wind + 0.15, f.ht); P2.rw = P2.lw = 1; P2.rh.set(lerp(0.2, 0.5, w) * (1 - g) + 0.14 * g, 1.2 + 0.45 * w, -0.25 - 0.35 * g); P2.lh.set(-lerp(0.2, 0.5, w) * (1 - g) - 0.14 * g, 1.2 + 0.4 * w, -0.25 - 0.35 * g); P2.rd.set(0, 0.8, -0.6); P2.head = 0.4; P2.lean = -0.15 * w + 0.4 * g; });
          f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - tx, f.pos.z - tz), 6, dt); if (f.ht < SEA.wind) { /* (he goes along with one who swims, most of the way, or whoever kept moving could never be reached; a turn or a burst of speed still loses him; Session 3952) */ const e = Math.exp(-5 * dt); f.vel.x = lerp(p.vel.x * SEA.along, f.vel.x, e); f.vel.z = lerp(p.vel.z * SEA.along, f.vel.z, e); f.vel.y *= e; f.aim = null; } else if (f.ht < SEA.wind + SEA.lunge) { if (!f.aim) f.aim = _a.set(tx - f.pos.x, ty - f.pos.y, tz - f.pos.z).normalize().multiplyScalar(SEA.step).clone(); f.vel.copy(f.aim); if (d < SEA.touch) { if (!Grip.lay(f, p)) { f.hands = 'swim'; f.stun = 0.6; } return; } } else { if (Grip.who === f) Grip.who = null; f.hands = 'swim'; f.stun = 1; f.cool = 0.8; }
          swam(f, dt); return;
        }
        if (d < SEA.from && f.cool <= 0 && Grip.may(f, p)) { Grip.who = f; f.hands = 'grope'; f.ht = 0; f.hhp = f.hp; say('fog_reach', f.pos, 0.8); return; }
        /* (they wait under you, a body's length off, until it is their turn) */
        const turn = !Grip.who && f.rank < 3 && (G.t > Grip.next - 0.8 || Grip.men.length), near = turn ? 0.2 : 1.9, lead = clamp(d / 4, 0, 1) * 0.7, g = turn ? 0 : f.stareN * 2.4, ring = turn ? 0 : 1.2 + (f.stareN % 5) * 0.55; /* (each has a place of his own round you; Session 3952) */
        if (d > near + 0.2) go(f, tx + p.vel.x * lead + Math.cos(g) * ring, ty - (turn ? 0 : 1 + (f.stareN % 4) * 0.7), tz + p.vel.z * lead + Math.sin(g) * ring, SEA.swim, dt); else f.vel.multiplyScalar(Math.exp(-2 * dt)); swam(f, dt); return;
      }
      if (f.hands === 'grope') f.hands = 'swim';
      /* you are out of it: to the side of whatever you stand on, and up */
      if (!f.way || f.wayP !== P) { f.wayT = (f.wayT || 0) - dt; if (f.wayT <= 0 && P) { f.wayT = 1.2; f.way = side(P, p.pos, men, R); f.wayP = P; } if (!f.way) { go(f, f.pos.x + Math.sin(G.t * 0.3 + (f.slotN || 0)) * 2, -2.6, f.pos.z + Math.cos(G.t * 0.3) * 2, 0.6, dt); swam(f, dt); return; } }
      const w = f.way, o = 0.5 + SEA.out, fx = w.x + w.dx * o, fz = w.z + w.dz * o, h = Math.hypot(fx - f.pos.x, fz - f.pos.z); go(f, fx, h > 2.5 ? -2.4 : -1.35, fz, SEA.home, dt); swam(f, dt);
      if (h < 1.7 && f.pos.y > -2.6 && slips(f)) { paws(f); splash(f, 0.6); return; }
      if (h < 0.35 && f.pos.y > -1.9) { f.hands = 'climb'; f.off = undefined; f.on = P; f.homeDeck = null; f.up = 0; f.y0 = f.pos.y; f.top = w.y + 0.86 - 1.34; f.hhp = f.hp; f.dripT = SEA.wet; splash(f, 0.8); say('fog_rise', f.pos, 1); } return;
    }
    case 'climb': case 'over': {
      const w = f.way; if (f.hp < f.hhp - 0.01 || !w) { f.hands = 'drop'; f.vel.set(w ? w.dx * 1.8 : 0, 1.5, w ? w.dz * 1.8 : 0); f.mode = 'move'; f.act = null; say('fog_sigh', f.pos, 1); return; } if (f.hands === 'climb' && slips(f) && (f.pos.y - f.y0) / (f.top - f.y0) < 0.6) { paws(f); return; } drips(f, dt); f.yaw = dampAngle(f.yaw, Math.atan2(w.dx, w.dz), 9, dt); f.vel.set(0, 0, 0); const o = f.off = damp(f.off ?? 0.86, off(f, w), 9, dt);
      if (f.hands === 'climb') { f.up += SEA.rate * dt * (0.7 + 0.6 * Math.abs(Math.cos(f.up * 4.6))); f.pos.set(damp(f.pos.x, w.x + w.dx * o, 8, dt), Math.min(f.top, f.y0 + f.up), damp(f.pos.z, w.z + w.dz * o, 8, dt)); if ((f.knockT = (f.knockT || 0) - dt) <= 0) { f.knockT = 0.7; say('fog_hand', f.pos, 0.8); } if (f.pos.y >= f.top - 1e-3) { f.hands = 'over'; f.ov = 0; f.land = lands0(f, w); say('fog_heave', f.pos, 0.6); } return; }
      f.ov += dt / SEA.over; const u = Math.min(1, f.ov), a = smooth(0.25, 0.85, u), ys = lerp(f.top, w.y + 0.95, smooth(0, 0.5, u)); f.pos.set(lerp(w.x + w.dx * o, w.x - w.dx * f.land[0], a), u < 0.6 ? ys : lerp(w.y + 0.95, w.y + f.land[1], smooth(0.6, 1, u)), lerp(w.z + w.dz * o, w.z - w.dz * f.land[0], a));
      if (u >= 1) { f.hands = ''; f.way = null; f.grounded = true; f.airT = 0; f.homeDeck = f.deck = f.on.deck; f.deckK = 1; f.cool = 0.5; f.home.x = f.pos.x; f.home.z = f.pos.z; f.homeY = f.pos.y; say('step_wood', f.pos, 0.9); } return;
    }
    default:
  }
}
export { drips, splash };
