/* The Vault of the Tide: the tide takes you home (Session 3656). The last carving read, the water comes in and lifts whoever stands
   there from the lowest floor to the quay, past everything they did: slowly round the hall by the east, before the great gate's face and behind the giant's back and up
   beside its shoulder, and it sets them down on the stair by the quay. It is a current and no more (`pull`, asked by the zone's own
   `flow`): one who swims has it only half as strong, and one who climbs out is let go. The view comes round with it until a hand is
   laid on it. A light goes along under you. Nothing of it is saved: load in the middle, and the water still brings you up. */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { T, RIM0, RIMR, at, rimY } from './ironhaven-vault-plan.js';
import { ID, level, coming, isIn } from './ironhaven-vault-tide.js';
import { WATER_U } from './ironhaven-vault-water.js';
import { clamp, damp, dampAngle, lerp } from '../core/util.js';

const D = T.deep, V = { x: 0, z: 0 };
export const home = { on: false, view: false, k: 0, t: 0 };
/* where it means to have you, with the water so high. The angle runs back from the pool's to the quay's stair, the radius keeps between
   the giant's arms and the rim */
const A0 = Math.atan2(D.x, -D.z), R0 = Math.hypot(D.x, D.z), LAND = (() => { let s = 0; while (rimY(s) > 57.2) s += 0.25; return s; })(), A1 = RIM0 + LAND / RIMR;
export function way(L) {
  const u = clamp((L - 6) / 49, 0, 1), e = u * u * (3 - 2 * u), a = lerp(A0, A1, e), last = clamp((L - 50) / 7, 0, 1); return at(a, lerp(lerp(R0, 40, Math.min(1, u * 2.2)), 60.6, last * last));
}
export function setOff() { home.on = true; home.view = true; home.k = 0; home.t = 0; }
export function pull(p) {
  if (!home.on || p.dead || p.wet < 0.8) return null; const L = level(), [x, z] = way(L), dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz); if (d < 0.05) return null;
  const v = Math.min(3.4, d * 0.7) * home.k * (p.swimming ? 0.5 : 1); V.x = dx / d * v; V.z = dz / d * v; return V;
}
export function homeward(p, dt) {
  if (!home.on) return; home.t += dt; home.k = Math.min(1, home.k + dt / 5); const L = level();
  if (p.dead || G.zone !== ID || !isIn() || (home.t > 6 && p.grounded && p.wet < 0.9) || (!coming() && home.t > T.SECS + 14)) { home.on = false; return; }
  const [x, z] = way(L), c = 0.5 + 0.5 * Math.sin(G.t * 0.7), low = Math.min(p.waterY, L); WATER_U.uPale.value.set(damp(WATER_U.uPale.value.x, p.pos.x + (x - p.pos.x) * 0.4, 1.2, dt), low - 9 - 2 * c, damp(WATER_U.uPale.value.z, p.pos.z + (z - p.pos.z) * 0.4, 1.2, dt), damp(WATER_U.uPale.value.w, 0.5 + 0.2 * c, 0.6, dt));
  WATER_U.uPaleB.value.set(WATER_U.uPale.value.x, low - 13, WATER_U.uPale.value.z, 2.2);
  const C = G.cam; if (Input.lookX || Input.lookY || Math.abs(Input.padLook[0]) + Math.abs(Input.padLook[1]) > 0.05 || p.target || C.cut) home.view = false;
  if (!home.view || !G.control) return;
  /* first up the shaft toward the day, then on the giant as you go round it, and at the last on the quay */
  const u = clamp((L - 4) / 50, 0, 1), tx = u < 0.82 ? T.giant.x : 0, tz = u < 0.82 ? T.giant.z : -62, yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z));
  C.yaw = dampAngle(C.yaw, yaw, 0.55 * home.k, dt); C.pitch = damp(C.pitch, L < 6 ? -0.55 : u < 0.82 ? lerp(-0.42, 0.04, u / 0.82) : 0.1, 0.6 * home.k, dt);
  if (p.mode === 'move' && !p.act) p.yaw = dampAngle(p.yaw, C.yaw, 0.9 * home.k, dt);   /* and you look where it looks */
}
