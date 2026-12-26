/* The pale thing in the Vault of the Tide, its first form (Session 3619; Michael’s answer to the plan’s second question: something
   pale is in the water, it comes for you if you stay in too long, and turns out to be the boss). Here it is only seen as a light
   under dark water (`ironhaven-vault-water.js` draws it in the sheet, from the two points this keeps) and felt once. The creature
   of ice (`actors/ice.js`) becomes it in V4, whose row then says `pale: false`.

   Far down it circles from the first minute. Its patience is counted only while you swim in the hall itself with deep water under
   you and the water still or coming; as the water leaves it is drawn down with it into the last pool. The first time it waits
   `wait[0]` seconds, then less. It is always seen to come (`rise`), goes round close under you (`round`), and strikes from beneath: harm that a
   healthy character lives through, and a throw toward the nearest way out. Out of the water, it goes down again. */
import { G, say } from '../game/ctx.js';
import { theirs } from '../game/challenge.js';
import { T, at, RIM0, RIMR, rimY, RIM_LONG } from './ironhaven-vault-plan.js';
import { level, moving, coming, isIn, push, topAt } from './ironhaven-vault-tide.js';
import { WATER_U } from './ironhaven-vault-water.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { clamp, damp, lerp } from '../core/util.js';

export const PALE = { wait: [40, 28, 20], deep: 9, rise: 6, round: 4.5, close: 3.4, far: 27, down: 25, harm: 0.42, most: 0.7, throw: 10.5, long: 0.95, cool: 6 };
const TAU = Math.PI * 2;
export const pale = { x: 20, y: 20, z: 20, a: 0, t: 0, state: 'deep', swum: 0, times: 0, glow: 0.7, tail: [0, 0, 0] };

/* where one may come out: the quay’s stair wherever the water stands on it, the far steps, the last pool’s ramp */
export function wayOut(x, z) {
  const L = level(), out = []; let s = 0; for (; s < RIM_LONG; s += 1) if (rimY(s) <= L - 0.4) break; { const [a, b] = at(RIM0 + s / RIMR, 61.5); out.push([a, b]); }
  if (L > 55) { const S = T.pier.steps; out.push([(S[0] + S[1]) / 2, T.pier.z - 3]); out.push([T.quay.x1 + 2, T.quay.z]); }
  let best = out[0], bd = 1e9; for (const q of out) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } } return best;
}
const inHall = (p) => Math.hypot(p.pos.x, p.pos.z) < T.R && p.wet > 1.2 && !p.dead && topAt(p.pos.x, p.pos.z) - G.Zones[p.zone].ground(p.pos.x, p.pos.z) > PALE.deep;
export function resetPale() { pale.state = 'deep'; pale.swum = 0; pale.t = 0; push.t = 0; }
/* `dt`: the game’s own seconds */
export function palely(p, dt) {
  const L = level(), D = T.deep, out = !isIn(), P = pale, wet = inHall(p); P.t += dt; push.t = Math.max(0, push.t - dt / PALE.long);
  /* where it means to be: a slow round far down, or in its last pool, or after you */
  let gx, gy, gz, k = 0.5, sp = 0.16;
  if (out) {   /* drawn down with the water, and then behind the grate */
    const shut = !moving(); gx = D.x + (shut ? Math.sin(P.a * 0.6) * 1.5 : Math.sin(P.a) * 10); gz = shut ? D.grate.z + 0.4 : D.z - Math.cos(P.a) * 10; gy = shut ? D.grate.y : Math.min(L - 8, 12); if (gy < D.y + 3) gy = D.y + 3; P.state = 'deep'; P.swum = 0; k = 0.45;
  } else {
    if (wet) P.swum += dt; else P.swum = Math.max(0, P.swum - dt * 2);
    if (P.state === 'deep') { gx = 6 + Math.sin(P.a) * 30; gz = 8 - Math.cos(P.a) * 30; gy = clamp(L - PALE.down - 6 * Math.sin(P.a * 0.7), D.y + 4, L - 6); if (Math.hypot(gx, gz + 17) < 15) gx += 14; if (wet && P.swum > PALE.wait[Math.min(P.times, PALE.wait.length - 1)] && !coming()) { P.state = 'rise'; P.t = 0; say('vault_pale', null, 0.7); } }
    else if (!wet) { P.state = 'deep'; P.swum = 0; if (P.t > 1) say('vault_pale_go', null, 0.5); }
    if (P.state === 'rise') { const u = clamp(P.t / PALE.rise, 0, 1); gx = p.pos.x + Math.sin(P.a) * lerp(16, PALE.close, u); gz = p.pos.z - Math.cos(P.a) * lerp(16, PALE.close, u); gy = L - lerp(24, 6, u); k = 1.6; sp = lerp(0.3, 1.5, u); if (P.t > PALE.rise) { P.state = 'round'; P.t = 0; } }
    else if (P.state === 'round') { const u = clamp(P.t / PALE.round, 0, 1); gx = p.pos.x + Math.sin(P.a) * PALE.close; gz = p.pos.z - Math.cos(P.a) * PALE.close; gy = L - lerp(6, 4.2, u); k = 4; sp = lerp(1.6, 2.6, u); if (P.t > PALE.round) { P.state = 'strike'; P.t = 0; say('vault_pale_up', null, 0.9); } }
    else if (P.state === 'strike') { gx = p.pos.x; gz = p.pos.z; gy = L - 1.2; k = 7; sp = 0; if (P.t > 0.55) { hit(p); P.state = 'deep'; P.swum = 0; P.t = 0; P.times++; } }
  }
  P.a = (P.a + sp * dt) % (TAU * 100); P.x = damp(P.x, gx, k, dt); P.y = damp(P.y, gy, k, dt); P.z = damp(P.z, gz, k, dt);
  /* its length is where it has been: the tail follows the head */
  const len = 4.6, dx = P.tail[0] - P.x, dy = P.tail[1] - P.y, dz = P.tail[2] - P.z, l = Math.hypot(dx, dy, dz) || 1; if (l > len) { P.tail[0] = P.x + dx / l * len; P.tail[1] = P.y + dy / l * len; P.tail[2] = P.z + dz / l * len; }
  P.glow = damp(P.glow, P.state === 'deep' ? 0.62 : P.state === 'rise' ? 0.85 : 1.05, 1.5, dt);
  const flick = 0.86 + 0.14 * Math.sin(G.t * 1.3) * Math.sin(G.t * 0.47); WATER_U.uPale.value.set(P.x, Math.min(P.y, L - 1.4), P.z, P.glow * flick * 1.5); WATER_U.uPaleB.value.set(P.tail[0], Math.min(P.tail[1], L - 1.6), P.tail[2], P.state === 'deep' ? 1.5 : 1.15);
}
function hit(p) {
  const q = p.hpMax, h = Math.min(PALE.most, PALE.harm * theirs()) * q, [x, z] = wayOut(p.pos.x, p.pos.z), dx = x - p.pos.x, dz = z - p.pos.z, l = Math.hypot(dx, dz) || 1;
  p.hp -= h; G.cam.shake(0.9); G.emit('playerHurt'); VAULT_U.uRing.value = 1; G.fx.ripple(p.pos.x, p.pos.z, 4, 30); say('vault_strike', null, 1);
  if (p.hp <= 0) { p.onDie(p, 0, 0); return; }
  say('hurt', p.pos); p.act = null; p.grounded = false; p.airT = 0; p.vel.y = 9.5; push.x = dx / l * PALE.throw; push.z = dz / l * PALE.throw; push.t = 1;
}
