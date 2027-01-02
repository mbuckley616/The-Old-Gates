/* global THREE */
// Stone's gift, The Ring (Session 4071; docs/design/gate-casts.md): standing stones come up in a circle, and for as long as they stand "who is in stays in; who is out stays out".
// It is a row of CASTS (game/gatecast.js, whose head is the contract), in a file of its own.
//
//   A BODY is held by the circle itself and not by the stones one sees (`Wall.push`, asked by `Zone.resolve` as `zone.ring`), so nobody slips out between two. It is held to the side
//     its middle was on as the stones came up. Mended, you and whoever fights beside you walk through: the stones go down before you and come up behind. Taken, nobody does.
//     What is very great (a body over `BIG` in radius) is not held: it would be stood in the middle of it.
//   A BLOW by hand does not cross it, from either side (`between`, asked by `strike`); what is cast or shot is told by where it flies.
//   A SHOT of an enemy's that comes to the stones falls there, and can be picked up. Yours goes through: the stone in its way goes down for it.
//   HOW TO SHUT OUT AND HOW TO SHUT IN: it comes up round you, until Arcana 50. From then on it comes up where the middle of the screen points, at most `away` metres off; round the
//     enemy you are locked on to; and about the two of you, if they are close. With nobody locked and one who fights you that close, it comes up round you (Session 4202): one pressed on all sides, who looked
//     ahead, had it rise twelve metres off.
//   PRESSED AGAIN IT IS THROWN DOWN (Session 4202; Michael, 2 January 2027: "You throw the stones down"), from the first and whatever your Arcana: the stones lean, go over outward, and land one
//     after another from before you round to behind (`thrown down`, below). Each strikes whoever is in its way, as it comes to them and as far as `blast` metres out; they hold what they held until the first is down. It is
//     what the spell is for, so an enemy is worth waiting for: one at the stones is under them, one still coming is not. The writing on a stone burns brighter while it has somebody under it (`under`). What is as big as a person goes off its feet and lies past the stones' ends,
//     what is lighter goes further, a beast reels, a troll or a bear reels where it stands, and a boss is only hurt and pushed. One who was shut in with you is under none of them, but the ground goes with the stones: it is thrown down too, and little hurt.
//     None falls on you or on whoever fights beside you (it goes down into the ground instead), none reaches through a wall, and one that holds something up (`stands`) stays where it is.
//     At the last of Arcana they get up again (`twice`), and may be thrown a second time.
//   Whoever cannot come at you for the stones waits for them, and does not give the fight up (`waits`).
//   `stands(x, z)` is for what a stone may hold up: a gate that falls on it stays there (world/gatecast-yard.js).
import { G, say } from './ctx.js';
import { Zones } from '../world/collide.js';
import { strike } from './combat.js';
import { bowl, shoved } from '../actors/bowled.js';
import { aimPoint } from '../actors/sightline.js';
import { isBig } from './cold.js';
import { targetOf } from '../actors/foes.js';
import { RingLooks } from '../fx/ringfx.js';
import { angDelta, clamp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), TAU = Math.PI * 2;
export const STONE = { n: 16, thick: 0.34 /* half through, as a body meets it */, high: 2.3, up: 0.4 /* seconds to come up */, BIG: 2.2, near: 5 /* an enemy this close is shut in with you */ };
/* thrown down: seconds from the key to the first stone's landing, and from that to the last one's; how long they lie before they get up again, if they do, and how long they then stand at least; what one inside takes of the harm, and how long it lies */
export const DOWN = { land: 0.62, wave: 0.2, lie: 0.9, again: 7, within: 0.25, flat: 0.9, half: 0.3 /* radians each way that one stone covers */ };
const RISE = { name: 'ring', spell: true, dmg: 0.25, post: 2.2, big: true, stop: 0.04, unblockable: true }, FALL = { name: 'ring', spell: true, dmg: 1.5 /* a strong blow's, on everyone at once */, post: 3, big: true, stop: 0.02 /* (time stands a moment as the first of them lands, and not at every body on the way down) */, unblockable: true };
/* the arms that throw them: up, and everything brought down and apart */
const HEAVE = { name: 'ring_throw', dur: 0.95, noHit: true, left: [-0.5, 0.95, -0.5], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.24, 0.34, 1.78, -0.2, 0.1, 1, -0.1, 0, -0.14, 0], [0.38, 0.36, 1.7, -0.3, 0.1, 1, -0.2, 0, -0.1, 0.02], [0.58, 0.62, 0.72, -0.5, 0.5, -0.1, -0.85, 0, 0.42, 0.4], [0.76, 0.62, 0.74, -0.5, 0.5, -0.1, -0.85, 0, 0.36, 0.36], [0.95, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] };
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone && f.team === 'foe';
let L = null;   /* the one that stands */

const far = (p) => Math.hypot(p.x - L.x, p.z - L.z), out = (p) => far(p) > L.r;
/* who the stones go down for: mended, you and whoever fights beside you */
const lets = (p) => L.how !== 'take' && (p === G.player.pos || (G.ally && p === G.ally.pos));
const Wall = {
  push(p, r, feet, height) {
    if (!L || L.open || L.zone !== G.zone || r > STONE.BIG || lets(p)) return false; const i = at(p.x, p.z), y = L.ys[i]; if (y === null || feet > y + STONE.high || feet + height < y - 1) return false;
    const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz) || 1e-4, w = (STONE.thick + r) * smooth(0, STONE.up, L.t - L.since); if (Math.abs(d - L.r) >= w) return false;
    const to = d > L.r ? L.r + w : Math.max(0, L.r - w); p.x = L.x + dx / d * to; p.z = L.z + dz / d * to; return true;
  },
};
/* which stone stands at a bearing */
const at = (x, z) => { const a = Math.atan2(x - L.x, z - L.z); return ((Math.round(a / TAU * STONE.n) % STONE.n) + STONE.n) % STONE.n; };

/* where it comes up */
function where(q) {
  const p = G.player, t = p.target && alive(p.target) ? p.target : null; q.x = p.pos.x; q.z = p.pos.z; q.y = p.pos.y; if (!q.away || (!t && G.foes.some((f) => alive(f) && f.ai === 'fight' && targetOf(f) === p && Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) < STONE.near && Math.abs(f.pos.y - p.pos.y) < 3))) return;
  if (t && Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) < STONE.near) { q.x = (p.pos.x + t.pos.x) / 2; q.z = (p.pos.z + t.pos.z) / 2; }
  else { const m = t ? _a.copy(t.pos) : aimPoint(_a) || _a, dx = m.x - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, q.away) / d; q.x += dx * k; q.z += dz * k; }
  /* on ground that goes with yours, and not behind a wall: as far along the way to it as that is so */
  const Z = Zones[p.zone], x = q.x, z = q.z; for (let k = 1; k >= 0; k -= 0.1) { q.x = p.pos.x + (x - p.pos.x) * k; q.z = p.pos.z + (z - p.pos.z) * k; q.y = Z.groundAt(q.x, q.z, p.pos.y + 1.6); if (Math.abs(q.y - p.pos.y) < 1.2 + 5 * k && Z.sight(p.pos.x, p.pos.y + 1.4, p.pos.z, q.x, q.y + 1.2, q.z)) break; }
}
/* thrown off their feet, outward from the middle and by what they weigh: `to` is how far from it one of a man's weight comes down, `lie` how long they are there. What is too big for that reels; a boss does not */
function thrown(f, kx, kz, to, lie) {
  const m = f.mass || 1, d = far(f.pos), v = clamp((to - d) / 0.56, 2, 8) / Math.max(0.6, m) ** 0.6;
  if (isBig(f)) { f.vel.x += kx * 6 / m; f.vel.z += kz * 6 / m; if (!f.boss && f.mode !== 'stagger') f.onStagger?.(1.4); return; }
  if (bowl(f, kx * v, 5 / Math.sqrt(Math.max(0.8, m)), kz * v, lie / Math.sqrt(Math.max(1, m)))) return;
  if (f.bowled) return; if (f.mode !== 'stagger') f.onStagger?.(1.5); f.vel.x = kx * v * 1.5; f.vel.z = kz * v * 1.5; if (f.grounded) { f.vel.y = 3.6 / Math.sqrt(Math.max(0.6, m)); f.grounded = false; }   /* (a beast: off the ground a moment, and reeling) */
}
/* up they come, and where they do so hard (`throws`) whoever stands there is thrown down, to the side they were on */
function rise(l) {
  l.since = l.t; l.fell = null; l.open = false; Zones[l.zone].ring = Wall; say('ring_rise', _a.set(l.x, l.y, l.z)); G.cam?.shake(0.3); if (!l.throws) return; const p = G.player, n = ++p.swingN;
  for (const f of [...G.foes]) {
    if (!alive(f) || f.radius > STONE.BIG) continue; const d = far(f.pos); if (Math.abs(d - l.r) > STONE.thick + f.radius + 0.25 || Math.abs(f.pos.y - l.y) > 3) continue; const s = d > l.r ? 1 : -1, kx = (f.pos.x - l.x) / (d || 1) * s, kz = (f.pos.z - l.z) / (d || 1) * s;
    if (strike(p, f, RISE, { n, charge: 1 }, f.centre(new V3()), f.pos.x - kx, f.pos.z - kz) === 'hit' && !f.dead) thrown(f, kx, kz, d + (s > 0 ? 2.8 : 1.4), 1.2);
  }
}
/* how far over a stone is, `t` seconds after they were thrown: a slow lean while the earth gives, and then all at once; and a jolt as it lands. What is seen and what is struck are both read from this */
const over = (l, i, t) => { if (l.spare[i]) return 0; const e = l.land[i], u = clamp(t / e, 0, 1), b = t - e; return l.lean[i] * (0.1 * smooth(0, 0.5, u) + 0.9 * clamp((u - 0.3) / 0.7, 0, 1) ** 2.3 - (b > 0 && b < 0.26 ? 0.05 * Math.sin(b / 0.26 * Math.PI) : 0)); };
/* whoever a stone would fall on, as they stand now: `give(f, d)` for each */
function beneath(l, i, reach, give) {
  const a = i / STONE.n * TAU; for (const f of [...G.foes]) {
    if (!alive(f)) continue; const dx = f.pos.x - l.x, dz = f.pos.z - l.z, d = Math.hypot(dx, dz) || 1, big = f.radius > STONE.BIG ? f.radius : 0;
    if (d + big < l.r - 0.2 || d > l.r + reach + f.radius || f.pos.y > l.ys[i] + 3 || f.pos.y + f.height < l.ys[i] - 2.5 || Math.abs(angDelta(Math.atan2(dx, dz), a)) > DOWN.half + big / d) continue; give(f, d);
  }
}
/* thrown down: which of them go, how far each has room to, and when each lands */
function throwDown(l) {
  const p = G.player, Z = Zones[l.zone], n = STONE.n, first = at(l.x + p.fx, l.z + p.fz), mine = [p, G.ally].filter((o) => o && !o.dead && o.zone === l.zone); l.fell = l.t; l.n = ++p.swingN; l.struck = new Set(); l.landed = 0; l.over = over; let held = false;
  l.land = new Float32Array(n); l.lean = new Float32Array(n); l.reach = new Float32Array(n); l.spare = new Uint8Array(n);   /* (`spare`: 1 goes down into the ground, 2 stays as it is) */
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, sx = Math.sin(a), sz = Math.cos(a), x = l.x + sx * l.r, z = l.z + sz * l.r, y = l.ys[i], k = Math.abs(((i - first + n * 1.5) % n) - n / 2); l.land[i] = DOWN.land + DOWN.wave * k / (n / 2); if (y === null) continue;
    if (l.holds && l.holds[i] > G.t - 0.4) { l.spare[i] = 2; held = true; continue; }
    if (mine.some((o) => { const d = far(o.pos); return d > l.r - 0.5 && d < l.r + l.blast + 0.6 && Math.abs(angDelta(Math.atan2(o.pos.x - l.x, o.pos.z - l.z), a)) * d < 1.3; })) { l.spare[i] = 1; continue; }
    let q = 1; for (; q > 0.2; q -= 0.2) if (Z.sight(x, y + 1.3, z, x + sx * (l.blast * q + 0.6), y + 1.3, z + sz * (l.blast * q + 0.6))) break; l.reach[i] = q > 0.2 ? l.blast * q : 0;
    const m = Math.min(2.2, l.blast), g = Z.groundAt(x + sx * m, z + sz * m, y + 1.6); l.lean[i] = l.reach[i] < l.blast * 0.7 ? 0.35 : Math.PI / 2 - 0.03 - Math.atan2(clamp(g - y, -2, 1.5), m);
  }
  l.last = DOWN.land + DOWN.wave; l.secs = Math.max(l.t + l.last + (held ? 1 : 0.12), l.twice ? l.t + l.last + DOWN.lie + DOWN.again : 0); const c = _a.set(l.x, l.y, l.z); if (G.sound) G.sound.play('ring_sink', { at: c, vol: 1, pitch: 0.72 }); G.cam?.shake(0.14);
  if (p.grounded && p.mode === 'move') { p.startMove(HEAVE); p.mode = 'attack'; p.block = false; } p.armed = true; p.combatT = G.t; RingLooks.fall(l);
}
/* one of them going over: it strikes whoever it has come down to, and nobody twice */
function falls(l, i, t) {
  if (l.ys[i] === null || l.spare[i] || G.player.dead) return; const p = G.player, tip = over(l, i, t), down = t >= l.land[i]; if (tip < 0.1) return;
  beneath(l, i, l.reach[i], (f, d) => {
    if (l.struck.has(f) || (!down && tip < 0.16 + Math.atan2(Math.max(0.1, d - l.r - f.radius * 0.3), Math.min(f.height, STONE.high)))) return; l.struck.add(f); const kx = (f.pos.x - l.x) / d, kz = (f.pos.z - l.z) / d;
    if (strike(p, f, FALL, { n: l.n, charge: l.hurt }, f.centre(new V3()), l.x, l.z) === 'hit' && !f.dead) thrown(f, kx, kz, l.r + l.blast + 1.1, l.lie);
  });
}
/* and one of them down */
function lands(l) {
  if (!l.open) {   /* the first: what they held is let go, and whoever was shut in has the ground go from under them */
    l.open = true; const Z = Zones[l.zone]; if (Z.ring === Wall) Z.ring = null; G.cam?.shake(0.55); G.hitstop = Math.max(G.hitstop, 0.07); if (G.sound) G.sound.play('boulder_break', { at: _a.set(l.x, l.y, l.z), vol: 1, pitch: 0.62 });
    const p = G.player; if (!p.dead) for (const f of [...G.foes]) { const d = far(f.pos) || 1; if (!alive(f) || l.struck.has(f) || f.radius > STONE.BIG || d >= l.r - 0.2 || Math.abs(f.pos.y - l.y) > 2) continue; l.struck.add(f); if (strike(p, f, FALL, { n: l.n, charge: l.hurt * DOWN.within }, f.centre(new V3()), l.x, l.z) === 'hit' && !f.dead) thrown(f, (f.pos.x - l.x) / d, (f.pos.z - l.z) / d, d + 1.2, DOWN.flat); }
  } else G.cam?.shake(0.05);
}
/* an enemy the stones keep from the one it wants: it waits, and the fight is not given up for it */
function waits() { if (L.open) return; for (const f of G.foes) { if (!alive(f) || f.ai !== 'fight') continue; const o = targetOf(f); if (o && o.pos && out(f.pos) !== out(o.pos)) { f.balk = 0; f.balked = false; f.whiffs = 0; } } }

export const RingCast = {
  get live() { return L; },
  /* the stones between two bodies: no hand reaches over them. One who is on the line itself is on neither side */
  between(a, b, def) {
    if (!L || L.open || L.zone !== a.zone || L.t - L.since < STONE.up * 0.6 || def.shot || def.spell || def.word || !a.pos || !b.pos || a.radius > STONE.BIG || b.radius > STONE.BIG) return false;
    const u = far(a.pos), v = far(b.pos); if ((u > L.r) === (v > L.r) || Math.abs(u - L.r) < 0.3 || Math.abs(v - L.r) < 0.3) return false; const y = L.ys[at(b.pos.x, b.pos.z)]; return y !== null && b.pos.y < y + STONE.high && a.pos.y < y + STONE.high;
  },
  /* the top of a stone that stands within `r` of a place, or null: what comes down on it is held there. Asked of a stone again and again, it is holding something (`holds`), and is not thrown */
  stands(zone, x, z, r = 0.8) { if (!L || L.zone !== zone || L.t - L.since < STONE.up) return null; for (let i = 0; i < STONE.n; i++) { if (L.ys[i] === null || (L.fell !== null && L.spare[i] !== 2)) continue; const a = i / STONE.n * TAU; if (Math.hypot(L.x + Math.sin(a) * L.r - x, L.z + Math.cos(a) * L.r - z) < r) { (L.holds || (L.holds = new Float64Array(STONE.n).fill(-9)))[i] = G.t; return L.ys[i] + STONE.high; } } return null; },
};
G.ringcast = RingCast;

export const RING = {
  school: 'cloch', name: 'The Ring', gloss: 'fáinne', line: 'Standing stones rise in a circle. Who is in stays in, and who is out stays out. Press again, and they fall on everyone round them.', cost: 30, wait: 30, secs: 10, r: 4, away: 0, look: true,
  blast: 2.8 /* how far past the circle they fall: a stone's own length */, hurt: 1 /* their harm, over the first cast's */, lie: 1.5,
  steps: [
    [25, { secs: 12, hurt: 1.15 }, 'It stands for 12 seconds, and the stones hit harder as they fall.'],
    [50, { away: 12, hurt: 1.35 }, 'You choose where it rises, up to 12 metres off: where you look, or round the enemy you are locked on to. The stones hit harder.', 'It rises where you look, up to 12 metres off, or round the enemy you are locked on to. One who is close is shut in with you.'],
    [75, { wait: 24, throws: true, blast: 4 }, 'The stones throw down whoever stands where they rise, and are flung further as they fall. A shorter wait.', 'The stones throw down whoever stands where they rise.'],
    [100, { wait: 20, twice: true }, 'Once thrown down, the stones get up again, and you can throw them a second time. A shorter wait.', 'Once thrown down, the stones get up again, and you can throw them a second time.'],
  ],
  ways: { mend: 'You can walk through it, and so can whoever fights beside you.', take: 'Nobody can walk through it, and that includes you, until you throw it down.' },
  facts: (q) => `${q.r * 2} metres wide, for ${q.secs} seconds. Then a wait of ${q.wait}. No blade reaches across it. Enemy arrows stop at it, and yours do not. Press the key again and the stones fall outward: whoever is within ${Math.round(q.blast)} metres of them is hit hard and knocked down. One who is inside with you is knocked down too, and hardly hurt.`,
  /* both hands down to the ground, and up */
  move: { dur: 1.05, fire: 0.5, noHit: true, left: [-0.24, 0.5, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.3, 0.34, 0.72, -0.2, 0.1, 0.3, -0.95, 0, 0.46, 0.46], [0.5, 0.42, 1.3, -0.36, 0.1, 0.8, -0.5, 0, 0.1, 0.1], [0.76, 0.42, 1.36, -0.36, 0.1, 0.85, -0.5, 0, 0.04, 0.04], [1.05, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
  press: (l) => (l.fell === null ? 'again to throw the stones down' : l.twice ? 'the stones will get up again' : 'down they go'),
  begin(l) {
    where(l); L = l; l.fell = null; l.deck = G.player.deck || null; if (l.deck) l.on = _a.set(l.x, l.y, l.z).clone().applyMatrix4(l.deck.inv); const Z = Zones[l.zone]; l.ys = []; l.down = new Float32Array(STONE.n); l.under = new Uint8Array(STONE.n);
    for (let i = 0; i < STONE.n; i++) { const a = i / STONE.n * TAU, x = l.x + Math.sin(a) * l.r, z = l.z + Math.cos(a) * l.r, y = Z.groundAt(x, z, l.y + 1.6); l.ys.push(Math.abs(y - l.y) < 3.2 ? y : null); }
    RingLooks.begin(l); rise(l);
  },
  /* on a ship that goes somewhere, it goes with her: as it stands, and as it lies after (fx/ringfx.js) */
  carry(l) { if (!l.deck) return; if (!l.deck.on || l.deck.zone !== l.zone) { l.deck = null; return; } _a.copy(l.on).applyMatrix4(l.deck.m); const y = _a.y - l.y; l.x = _a.x; l.y = _a.y; l.z = _a.z; for (let i = 0; i < STONE.n; i++) if (l.ys[i] !== null) l.ys[i] += y; },
  tick(l, dt) {
    waits(); RING.carry(l);
    if (l.fell !== null) {
      const t = l.t - l.fell; if (!l.heard && t >= DOWN.land - 0.32) { l.heard = true; if (G.sound) G.sound.play('ring_fall', { at: _a.set(l.x, l.y, l.z), vol: 1.2, pitch: 0.86 }); }   /* (its own thuds come a third of a second in) */
      for (let i = 0; i < STONE.n; i++) if (!(l.landed & 1 << i)) { falls(l, i, t); if (t >= l.land[i]) { l.landed |= 1 << i; lands(l); } }
      if (l.twice && t >= l.last + DOWN.lie) { l.twice = false; l.heard = false; RingLooks.again(l); rise(l); }
    }
    else { l.under.fill(0); for (let i = 0; i < STONE.n; i++) if (l.ys[i] !== null) beneath(l, i, l.blast, () => { l.under[i] = 1; }); }
    /* the stones that are in the way of one they let through go down, and come up behind them; so do those that would have fallen on one */
    const p = G.player, near = l.how === 'take' ? [] : [p, G.ally].filter((o) => o && !o.dead && o.zone === l.zone);
    for (let i = 0; i < STONE.n; i++) { const a = i / STONE.n * TAU, x = l.x + Math.sin(a) * l.r, z = l.z + Math.cos(a) * l.r; let to = 0; if (l.fell === null) { for (const o of near) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 1.35) to = 1; if ((l.shot || (l.shot = {}))[i] > G.t) to = 1; } else if (l.spare[i] === 1) to = 1; l.down[i] += clamp(to - l.down[i], -dt * 3, dt * 9); }
    RingLooks.update(l, dt);
  },
  /* a shot in flight: an enemy's is stopped at the stones; yours finds the stone in its way gone down */
  holds(l, s, dt) {
    if (l.open || l.t - l.since < STONE.up * 0.5) return false; const ax = s.p.x - l.x, az = s.p.z - l.z, bx = ax + s.v.x * dt, bz = az + s.v.z * dt, a = Math.hypot(ax, az) - l.r, b = Math.hypot(bx, bz) - l.r;
    if (s.att.team !== 'foe') { if (Math.abs(a) < 5) l.shot = { ...l.shot, [at(s.p.x + s.v.x * 0.03, s.p.z + s.v.z * 0.03)]: G.t + 0.25 }; return false; }
    if (a > 0 === b > 0) return false; const k = a / (a - b), y = s.p.y + s.v.y * dt * k, i = at(l.x + ax + (bx - ax) * k, l.z + az + (bz - az) * k); if (l.ys[i] === null || y > l.ys[i] + STONE.high || y < l.ys[i] - 0.3) return false;
    s.p.set(l.x + ax + (bx - ax) * k * 0.97, y, l.z + az + (bz - az) * k * 0.97); say('ring_hit', s.p); G.fx?.burst(s.p, [0.8, 0.76, 0.68], 8, 2, 0.05); s.v.set(s.v.x * -0.03, 0, s.v.z * -0.03); s.dropped = true; return true;
  },
  /* the key again: thrown down, if they are not down already */
  again(l) { if (l.fell === null) throwDown(l); return true; },
  end(l) { const Z = Zones[l.zone]; if (Z && Z.ring === Wall) Z.ring = null; L = null; if (l.fell === null) say('ring_sink', _a.set(l.x, l.y, l.z)); RingLooks.end(l); },
};
