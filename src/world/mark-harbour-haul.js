/* The Mark's harbour, the way out of it. A ship comes in bow first and has no room to turn under an arch, so when she sets a sail with stone before her bow the quay's men haul her out by the stern, straight and
   slowly, till she lies clear of the arches, and swing her there till her bow is to the open sea. Taking her sails in stops them. Nothing is kept: it is asked afresh of where she lies. */
import { G, say } from '../game/ctx.js';
import { angDelta, clamp } from '../core/util.js';
import { Gangway } from './gangway.js';
import { MIDS, WATER, at } from './mark-harbour-plan.js';

export const HAUL = { ahead: 20, after: 0.5, way: 2.6, swing: -62, clear: -46, lean: 0.9, turn: 0.17 };
const C = Math.cos(WATER), N = Math.sin(WATER), [ox, oz] = at(0, 0), st = { on: false, t: 0, v: 0 };
export const hauling = () => st.on;
export function haul(dt) {
  const s = G.sail, off = () => { st.on = false; st.t = st.v = 0; }; if (!s || !s.on || !s.ship || s.zone !== 'mark' || Gangway.tied || !s.set) return off();
  const SEA = WATER - Math.PI / 2, dx = s.x - ox, dz = s.z - oz, x = dx * C - dz * N, z = dx * N + dz * C, d = angDelta(s.yaw, WATER), left = angDelta(s.yaw, SEA); if (z < -140 || Math.abs(x + 4) > 48 || (st.on ? z > -20 || Math.abs(left) < 0.12 : z > HAUL.clear || Math.abs(d) > HAUL.lean)) return off();
  /* being shoved off from the jetty first (world/gangway.js): held from running up on the quay meanwhile */ if (Gangway.from) { s.v = Math.min(s.v, 0.2); st.t = HAUL.after; return; }
  if (!st.on) { if (st.t < HAUL.after) st.t = s.v < 1.2 && s.touch(s.x + s.fx * HAUL.ahead, s.z + s.fz * HAUL.ahead, s.yaw) ? st.t + dt : 0; if (st.t < HAUL.after || z > -84) return; st.on = true; st.v = 0; G.emit('note', 'The quay’s men haul her out by the stern.'); say('fog_rope', G.player.pos, 0.7); }
  /* astern, and in toward the middle of the arch she lies under and square to it as she goes; what would touch she does without */
  const swing = z > HAUL.swing; st.v = z > HAUL.clear ? Math.max(0, st.v - dt * 1.2) : Math.min(HAUL.way, st.v + dt * 0.7); st.w = swing ? Math.min(HAUL.turn, (st.w || 0) + dt * 0.08) : 0; const m = MIDS.reduce((a, c) => (Math.abs(c - x) < Math.abs(a - x) ? c : a)), u = swing ? 0 : clamp(m - x, -0.7, 0.7) * Math.min(1, st.v) * dt, w = st.v * dt, r = swing ? Math.sign(left) * st.w * dt : clamp(d, -0.09, 0.09) * dt * 2, now = s.touch(s.x, s.z, s.yaw), can = (a, b, q) => { const X = s.x + a * C + b * N, Z = s.z - a * N + b * C, h = s.touch(X, Z, s.yaw + q); if (h && !(now && h.n <= now.n)) return false; s.x = X; s.z = Z; s.yaw += q; return true; };
  s.v = 0; s.spin = 0; void (can(u, w, r) || can(u, w, 0) || can(0, w, 0) || can(u, 0, r) || can(u, 0, 0) || can(0, 0, r));
}
