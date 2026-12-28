/* global THREE */
// The crews in the water, and up out of it (Session 3904; Michael, 28 Dec 2026: "Having crew members swim from the water and climb the boats would be great to add as well", and of one
// who is in the water with them: "they should continue trying to pull you down deeper into the depths of the ocean, until you drown").
//   One of them comes up from under, swims to the side of the ship you are on, climbs it with the water running off him and comes over the rail. Struck while he climbs, he falls back.
//   Those who went over the rail with you are the same men in the same water: thrown off, they hang a moment, and then they come after you, for as long as you are in it; and when you are
// out of it, up the side.
//   HOW A BODY CLIMBS is `CLIMB` below and nowhere else: the way it is drawn, asked with how far up it is. Whoever makes a better climb changes that one function (and `OVER`, for the rail).
import { G, say } from '../game/ctx.js';
import { waterAt } from './land.js';
import { Grip, openAt, rails } from './foggrab.js';
import { clamp, damp, dampAngle, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* `swim`: metres a second, after you and to a ship; `reach`: how near he begins to reach in the water, `wind` and `lunge` as on a deck, and `touch`; `rate`: metres a second up a side; `over`: seconds at the rail;
   `deep`: how far down they will follow; `tries`: thrown off so often in the water, he goes down and does not come back; `out`: how far off the side a body hangs */
export const SEA = { swim: 2.5, home: 1.9, from: 1.9, wind: 0.55, lunge: 0.32, step: 5, touch: 1.05, rate: 1.25, over: 1.15, deep: 60, tries: 3, out: 0.36, wet: 14 };

/* ---- the one place to change. `s` is what the animator is given (actors/anim.js), `P` its hands and trunk; `t` seconds, `m` metres climbed */
export const CLIMB = {
  state(s, f) { s.mode = 'air'; s.vx = s.vz = 0; s.vy = 5 * Math.sin(f.up * 4.6); },
  pose(P, t, m) { const a = Math.sin(m * 4.6), b = Math.max(0, a), c = Math.max(0, -a); P.rw = P.lw = 1; P.rh.set(0.2, 1.3 + 0.42 * b - 0.12 * c, -0.36); P.lh.set(-0.2, 1.3 + 0.42 * c - 0.12 * b, -0.36); P.rd.set(0, 0.9, -0.4); P.lean = 0.12; P.twist = 0.18 * a; P.head = 0.25; },
};
/* the rail: both hands on it, drawn up, and over; `u` 0 to 1 */
export const OVER = {
  state(s, f) { s.mode = 'air'; s.vx = s.vz = 0; s.vy = 4 - 6 * f.ov; },
  pose(P, t, u) { const d = smooth(0.35, 0.9, u); P.rw = P.lw = 1; P.rh.set(0.26, 1.42 - 0.75 * d, -0.42 + 0.2 * d); P.lh.set(-0.26, 1.42 - 0.75 * d, -0.42 + 0.2 * d); P.rd.set(0, 0.7, -0.6); P.lean = 0.25 + 0.4 * Math.sin(Math.PI * u); P.head = 0.2; },
};
const climbing = (f) => f.climbs || (f.climbs = (P, t) => CLIMB.pose(P, t, f.up)), overing = (f) => f.overs || (f.overs = (P, t) => OVER.pose(P, t, f.ov));

/* is his body in this one's hands and not in the ordinary way of a body on its feet */
export const afloat = (f) => f.hands === 'swim' || f.hands === 'grope' || f.hands === 'climb' || f.hands === 'over' || f.hands === 'drop' || f.hands === 'sink' || (f.hands === 'hold');
/* what the animator is told of him, over what an enemy tells it */
export function tell(f, s) {
  if (f.hands === 'climb') CLIMB.state(s, f); else if (f.hands === 'over') OVER.state(s, f);
  else if (f.hands === 'hold') { if (Grip.at !== 'deck') { s.mode = 'air'; s.vy = 1.5 * Math.sin(G.t * 5 + f.slot); s.vx = s.vz = 0; } }
  else if (f.hands === 'drop') { s.mode = 'air'; s.vy = f.vel.y; }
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
export function side(P, q, men, R) { const l = rails(P, q, true, 20).filter((r) => !men.some((m) => m.way && m.hands !== 'sink' && Math.hypot(m.way.x - r.x, m.way.z - r.z) < 1.6)); return l.length ? l[Math.min(l.length - 1, Math.floor(R() * Math.min(l.length, 4)))] : null; }
/* toward a place, under the water, going round what lies there */
function go(f, x, y, z, sp, dt) {
  const dx = x - f.pos.x, dy = y - f.pos.y, dz = z - f.pos.z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, l / 0.6); f.vel.x = damp(f.vel.x, dx / l * sp * k, 3.2, dt); f.vel.y = damp(f.vel.y, dy / l * sp * k, 3.2, dt); f.vel.z = damp(f.vel.z, dz / l * sp * k, 3.2, dt); if (Math.hypot(dx, dz) > 0.3) f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 4, dt); return l;
}
const swam = (f, dt) => {
  f.pos.addScaledVector(f.vel, dt); /* not up through a hull: under anything that floats he is a keel's depth down */
  if (f.pos.y > -3.4 && !openAt(f.pos.x, f.pos.z, -0.1)) f.pos.y = Math.min(f.pos.y, damp(f.pos.y, -3.6, 6, dt)); if (f.pos.y > -1.35) f.pos.y = -1.35;
};

/* what one of them in the water does. `men`: all there are; `P`: the deck you stand on, or null; `R`: his stream of rolls */
export function water(f, dt, p, men, P, R) {
  const top = waterAt(f.pos.x, f.pos.z, 0); f.grounded = false; f.airT = 0; f.wet = 0; f.doing = null; stroke(f, dt);
  switch (f.hands) {
    case 'sink': f.vel.x = damp(f.vel.x, 0, 1, dt); f.vel.z = damp(f.vel.z, 0, 1, dt); f.vel.y = f.pos.y > top - 0.3 ? f.vel.y - 12 * dt : damp(f.vel.y, -1.7, 1.5, dt); f.pos.addScaledVector(f.vel, dt); f.lost = (f.lost || 0) + dt; return;
    case 'drop': f.vel.y -= 13 * dt; f.pos.addScaledVector(f.vel, dt); f.doing = null; if (f.pos.y < top - 0.8) { splash(f); say('fog_sigh', f.pos, 0.7); f.vel.y = -3; f.hands = 'sink'; } return;
    case 'swim': case 'grope': {
      f.stun = Math.max(0, (f.stun || 0) - dt); if (f.pos.y > top - 0.9) { f.vel.y -= 13 * dt; f.pos.addScaledVector(f.vel, dt); if (f.pos.y <= top - 0.9) { splash(f); f.vel.multiplyScalar(0.4); } return; }
      if ((f.off3 || 0) >= SEA.tries) { f.hands = 'sink'; return; }
      if (f.stun > 0) { f.vel.multiplyScalar(Math.exp(-1.6 * dt)); swam(f, dt); return; }
      const under = p.mode === 'dive', wet = !p.dead && (under || (p.wet > 0.9 && p.mode === 'move')); if (p.dead) { f.hands = 'sink'; return; }
      if (f.pos.y < -SEA.deep) { f.hands = 'sink'; return; }
      if (wet && !Grip.men.includes(f)) {
        const tx = p.pos.x, ty = p.pos.y - 0.55, tz = p.pos.z, d = Math.hypot(tx - f.pos.x, ty - f.pos.y, tz - f.pos.z); f.way = null;
        if (f.hands === 'grope') {
          f.ht += dt; f.doing = f.rch2 || (f.rch2 = (P2) => { const w = smooth(0, 0.35, f.ht), g = smooth(SEA.wind, SEA.wind + 0.15, f.ht); P2.rw = P2.lw = 1; P2.rh.set(lerp(0.2, 0.5, w) * (1 - g) + 0.14 * g, 1.2 + 0.45 * w, -0.25 - 0.35 * g); P2.lh.set(-lerp(0.2, 0.5, w) * (1 - g) - 0.14 * g, 1.2 + 0.4 * w, -0.25 - 0.35 * g); P2.rd.set(0, 0.8, -0.6); P2.head = 0.4; P2.lean = -0.15 * w + 0.4 * g; });
          f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - tx, f.pos.z - tz), 6, dt); if (f.ht < SEA.wind) { f.vel.multiplyScalar(Math.exp(-5 * dt)); f.aim = null; } else if (f.ht < SEA.wind + SEA.lunge) { if (!f.aim) f.aim = _a.set(tx - f.pos.x, ty - f.pos.y, tz - f.pos.z).normalize().multiplyScalar(SEA.step).clone(); f.vel.copy(f.aim); if (d < SEA.touch) { if (!Grip.lay(f, p)) { f.hands = 'swim'; f.stun = 0.6; } return; } } else { if (Grip.who === f) Grip.who = null; f.hands = 'swim'; f.stun = 1; f.cool = 0.8; }
          swam(f, dt); return;
        }
        if (d < SEA.from && f.cool <= 0 && Grip.may(f, p)) { Grip.who = f; f.hands = 'grope'; f.ht = 0; f.hhp = f.hp; say('fog_reach', f.pos, 0.8); return; }
        /* (they wait under you, a body's length off, until it is their turn) */
        const near = G.t > Grip.next - 0.8 || Grip.men.length ? 0.2 : 1.9; if (d > near + 0.2) go(f, tx, ty - (near > 1 ? 1.2 : 0), tz, SEA.swim, dt); else f.vel.multiplyScalar(Math.exp(-2 * dt)); swam(f, dt); return;
      }
      if (f.hands === 'grope') f.hands = 'swim';
      /* you are out of it: to the side of whatever you stand on, and up */
      if (!f.way || f.wayP !== P) { f.wayT = (f.wayT || 0) - dt; if (f.wayT <= 0 && P) { f.wayT = 1.2; f.way = side(P, p.pos, men, R); f.wayP = P; } if (!f.way) { go(f, f.pos.x + Math.sin(G.t * 0.3 + (f.slotN || 0)) * 2, -2.6, f.pos.z + Math.cos(G.t * 0.3) * 2, 0.6, dt); swam(f, dt); return; } }
      const w = f.way, o = 0.5 + SEA.out, fx = w.x + w.dx * o, fz = w.z + w.dz * o, h = Math.hypot(fx - f.pos.x, fz - f.pos.z); go(f, fx, h > 2.5 ? -2.4 : -1.35, fz, SEA.home, dt); swam(f, dt);
      if (h < 0.35 && f.pos.y > -1.9) { f.hands = 'climb'; f.off = undefined; f.on = P; f.homeDeck = null; f.up = 0; f.y0 = f.pos.y; f.top = w.y + 0.86 - 1.34; f.hhp = f.hp; f.dripT = SEA.wet; splash(f, 0.8); say('fog_rise', f.pos, 1); } return;
    }
    case 'climb': case 'over': {
      const w = f.way; if (f.hp < f.hhp - 0.01 || !w) { f.hands = 'drop'; f.vel.set(w ? w.dx * 1.8 : 0, 1.5, w ? w.dz * 1.8 : 0); f.mode = 'move'; f.act = null; say('fog_sigh', f.pos, 1); return; } drips(f, dt); f.yaw = dampAngle(f.yaw, Math.atan2(w.dx, w.dz), 9, dt); f.vel.set(0, 0, 0); const o = f.off = damp(f.off ?? 0.86, off(f, w), 9, dt);
      if (f.hands === 'climb') { f.doing = climbing(f); f.up += SEA.rate * dt * (0.7 + 0.6 * Math.abs(Math.cos(f.up * 4.6))); f.pos.set(damp(f.pos.x, w.x + w.dx * o, 8, dt), Math.min(f.top, f.y0 + f.up), damp(f.pos.z, w.z + w.dz * o, 8, dt)); if ((f.knockT = (f.knockT || 0) - dt) <= 0) { f.knockT = 0.7; say('fog_hand', f.pos, 0.8); } if (f.pos.y >= f.top - 1e-3) { f.hands = 'over'; f.ov = 0; say('fog_heave', f.pos, 0.6); } return; }
      f.ov += dt / SEA.over; f.doing = overing(f); const u = Math.min(1, f.ov), a = smooth(0.25, 0.85, u), ys = lerp(f.top, w.y + 0.95, smooth(0, 0.5, u)); f.pos.set(lerp(w.x + w.dx * o, w.x - w.dx * 0.55, a), u < 0.6 ? ys : lerp(w.y + 0.95, w.y, smooth(0.6, 1, u)), lerp(w.z + w.dz * o, w.z - w.dz * 0.55, a));
      if (u >= 1) { f.hands = ''; f.way = null; f.grounded = true; f.airT = 0; f.homeDeck = f.deck = f.on.deck; f.deckK = 1; f.cool = 0.5; f.home.x = f.pos.x; f.home.z = f.pos.z; f.homeY = f.pos.y; say('step_wood', f.pos, 0.9); } return;
    }
    default:
  }
}
export { drips, splash };
