/* global THREE */
/* The whirl off the Mark's east cliff (Session 4014; piece 12): the sea goes down round a rock, twelve metres at its middle, in a round place a hundred and sixteen metres across.
     ITS WATER   is one sum said in two places, `mawAt` and the same in the shaders (world/swell.js): the sheet that is drawn (`Water.maw`, render/water.js), a body, one who skates, the
                 eye, a wake and a ship all ask it. `MARK.swell` is given here, and is the flat sea wherever the whirl is not
     ITS RULE    is one for whoever is in it (`stream`): it takes you round, against the sun, and it takes you in, both harder the nearer the middle; and the more of your own way goes WITH the
                 round of it, the less it takes you in, until it slings you out. So to make straight for the edge is the hard way out, and to go round with it, bearing outward, is the easy one
     A SWIMMER   it has inside `take` is under, and comes up at the landing below the cliff, hurt and never killed by it (the cold may yet)
     A SHIP      that comes to the rock strikes it (her hull is hurt where the game has hulls: world/hull.js) and is thrown out from it, with her head round
     ONE WHO SKATES can go down it to the rock's landing, which only the whirl lays bare
   What turns in it is `CASKS`, once each: gone by close enough, on foot or aboard, one is stove in and what it held is yours. Numbers are first guesses */
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { after, fadeTo } from '../game/play.js';
import { Drops } from '../game/drops.js';
import { fillNow } from '../game/loot.js';
import { Hull } from './hull.js';
import { SHIP, half } from './ship.js';
import { MARK } from './mark.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { MAW, layMaw, mawAt, mawIn, Swell } from './swell.js';
import { SHELF, WHIRL } from './mark-shore-plan.js';
import { KIT } from '../core/audio.js';
import { whirlSounds } from '../core/whirlsounds.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';

whirlSounds(KIT);
const V3 = THREE.Vector3, _a = new V3();
/* metres a second at the throat: `round` and `into`; `ease`, how much of the second is taken off one who goes wholly with it. `free`: the pace that is wholly with it, on your own arms and for a
   ship or a skater, on whom it pulls `big` times as hard. `take`: metres from the middle. `throw`: how she is let go of, and for how long */
export const PULL = { round: 7.5, into: 8, ease: 1.14, free: [2.4, 6], big: 1.5, take: 23, hurt: 0.35, rock: 19.5, throw: [11, 3.4], heard: 340 };
layMaw(WHIRL);
MARK.swell = (x, z, y) => Math.max(Swell.at(x, z), MARK.water(x, z, y));

/* where the water at a place would take what is going (vx, vz) of its own: metres a second, and how far in it is */
export function stream(x, z, vx, vz, big, out = {}) {
  const t = mawIn(x, z); if (t <= 0) return null; const dx = x - WHIRL.x, dz = z - WHIRL.z, r = Math.hypot(dx, dz) || 1, ux = dx / r, uz = dz / r, tx = uz, tz = -ux;
  const w = clamp((vx * tx + vz * tz) / PULL.free[big ? 1 : 0], 0, 1), round = PULL.round * Math.pow(t, 0.7), into = r < WHIRL.bed + 0.5 ? 0 : PULL.into * (big ? PULL.big : 1) * Math.pow(t, 1.15) * (1 - PULL.ease * w);
  out.x = tx * round - ux * into; out.z = tz * round - uz * into; out.t = t; out.r = r; out.turn = round / r; out.into = into; out.with = w; return out;
}

/* ---------------- one in the water ---------------- */
const own = { x: 0, z: 0 }; let told = 0, taken = 0, wide = false;
export const swimsIn = (p) => !p.dead && !p.deck && p.mode === 'move' && !p.gliding && (p.wet > 0.4 || (p.icy && p.pos.y < mawAt(p.pos.x, p.pos.z) + 0.5));
const air = (p) => (taken || !swimsIn(p) ? null : stream(p.pos.x, p.pos.z, p.vel.x, p.vel.z, !!p.icy && p.wet < 0.4, own));
function take(p) {
  taken = 1; say('whirl_take', p.pos, 1); G.cam.shake(0.4); fadeTo(1, 0.7);
  after(1.0, () => { p.pos.set(SHELF.x + 1.5, SHELF.y + 0.1, SHELF.z - 3); p.vel.set(0, 0, 0); p.yaw = Math.PI; G.cam.yaw = Math.PI; p.wet = 0; });
  after(1.5, () => { if (!p.dead) p.hp = Math.max(1, p.hp - p.hpMax * PULL.hurt); say('step_water', p.pos, 1); fadeTo(0, 1.2); G.emit('note', 'The water has let go of you.'); taken = 0; });
}

/* ---------------- a ship ---------------- */
const ship = { out: {}, till: 0, at: -9 };
function shipStream() {
  const s = G.sail; if (s.zone !== 'mark' || G.region !== 'mark') return null; const v = stream(s.x, s.z, s.fx * s.v, s.fz * s.v, true, ship.out); if (!v || G.player.deck !== s.ship.deck) return null;   /* (with nobody aboard her anchor holds) */
  const ux = (s.x - WHIRL.x) / v.r, uz = (s.z - WHIRL.z) / v.r;
  if (G.t < ship.till) { const k = (ship.till - G.t) / PULL.throw[1]; v.x += ux * (v.into + PULL.throw[0] * k); v.z += uz * (v.into + PULL.throw[0] * k); }
  else { let near = 1e9; for (const k of [-1, -0.5, 0, 0.5, 1]) { const l = SHIP.len / 2 * k; near = Math.min(near, Math.hypot(s.x + Math.sin(s.yaw) * l - WHIRL.x, s.z + Math.cos(s.yaw) * l - WHIRL.z) - half(k)); }
    if (near < PULL.rock && G.t - ship.at > 4) { ship.at = s.hitAt = G.t; ship.till = G.t + PULL.throw[1]; Hull.struck({ x: ux, z: uz, fast: 11, rock: true }); _a.set(s.x, 0, s.z); say('ship_rock', _a, 1); G.cam.shake(0.6); s.v *= 0.4; G.emit('note', 'She has struck. Go round with the water, and out.'); } }
  v.spin = v.turn * 0.9; return v;
}

/* ---------------- what turns in it ---------------- [metres out, bearing, what it is] */
const CASKS = [[45, 0.4], [38, 2.1], [33, 3.6], [29.5, 5.2], [26.5, 1.2], [24, 4.2]], WOOD = [[41, 1.2, 0], [35, 4.7, 1], [30, 2.6, 2], [48, 3.4, 2], [27, 0.1, 1]];
const list = []; let MADE = null;
const caskKey = (i) => 'mark:shore:cask:' + i;
function flotsam(g) {
  const C = new Mesher(4014); C.at(0, 0, 0); for (const [y, r0, r1, h] of [[-0.5, 0.33, 0.42, 0.35], [-0.15, 0.42, 0.42, 0.3], [0.15, 0.42, 0.33, 0.35]]) C.ink(0x5a4430, SURF.wood, 0.12).drum(0, y, 0, r0, r1, h, 12, true, 0.9, true); C.ink(0x2c2b2a, SURF.plain, 0.06); for (const y of [-0.36, -0.12, 0.08, 0.32]) C.drum(0, y, 0, 0.415, 0.415, 0.05, 12, true); const cask = C.mesh('mark:shore:cask');
  const kinds = [0, 1, 2].map((k) => { const M = new Mesher(4020 + k), R = rng('mark:shore:wood' + k); M.at(0, 0, 0);
    if (k === 0) { /* the bow of a long ship, on its side, with the neck of its beast */ for (let i = 0; i < 7; i++) { const z = -0.9 + i * 0.34, l = 3.6 - i * 0.28; M.ink(i % 2 ? 0x4a3a2b : 0x3b2e23, SURF.wood, 0.12).box(0.3 * i * 0.3, 0.05 + 0.1 * Math.sin(i), z, l, 0.045, 0.16, 0.05 * i - 0.12); } for (let i = 0; i < 4; i++) M.ink(0x33271d, SURF.wood, 0.08).box(-2 + i * 1.4, -0.05, 0, 0.08, 0.1, 1.2, 0.1); for (let i = 0; i < 6; i++) { const a = i * 0.3; M.ink(0x3b2a1e, SURF.wood, 0.06).box(3.4 + Math.sin(a) * 1.4, 0.1 + i * 0.06, -0.9 - (1 - Math.cos(a)) * 1.4, 0.36, 0.13, 0.17, a); } }
    else if (k === 1) M.ink(0x4d3b2a, SURF.wood, 0.08).log(0, 0.02, 0, 0.17, 4.2, 8, 0).ink(0xb8ad92, SURF.cloth, 0.1).box(1.4, 0.12, 0.9, 1.5, 0.02, 0.9, 0.2);
    else for (let i = 0; i < 4; i++) M.ink(0x54402e, SURF.wood, 0.14).box(R.range(-0.6, 0.6), 0.03 + i * 0.02, i * 0.36 - 0.6, R.range(0.9, 1.7), 0.035, 0.15, R.range(-0.4, 0.4));
    return M.mesh('mark:shore:wood'); });
  const put = (src, r, a, o) => { const m = src.clone(); m.matrixAutoUpdate = true; m.castShadow = true; g.add(m); list.push({ m, r, a, ...o }); return m; };
  CASKS.forEach(([r, a], i) => put(cask, r, a, { cask: i })); WOOD.forEach(([r, a, k]) => put(kinds[k], r, a, {}));
}
const round = (q) => q.a - G.t * PULL.round * Math.pow((WHIRL.r - q.r) / (WHIRL.r - WHIRL.bed), 0.7) / q.r;
export const caskAt = (i) => { const q = list.find((e) => e.cask === i), a = round(q); return [WHIRL.x + Math.cos(a) * q.r, WHIRL.z + Math.sin(a) * q.r]; };
const mine = [];
function drift(p) {
  const s = G.sail, aboard = s && s.on && p.deck === s.ship.deck, reach = aboard ? SHIP.len / 2 + 3 : 0;
  for (const q of list) {
    const has = q.cask !== undefined; if (has && flag(caskKey(q.cask))) { q.m.visible = false; continue; } q.m.visible = true;
    const a = round(q), x = WHIRL.x + Math.cos(a) * q.r, z = WHIRL.z + Math.sin(a) * q.r, t = mawIn(x, z), tilt = Math.atan(2 * WHIRL.deep * t / (WHIRL.r - WHIRL.bed)), bob = 0.12 * Math.sin(G.t * 1.7 + q.a * 9);
    q.m.position.set(x, mawAt(x, z) + bob + (has ? 0.05 : 0), z); q.m.rotation.set(0, -a, 0); q.m.rotateZ(tilt); if (has) { q.m.rotateX(1.25); q.m.rotateY(G.t * 0.9 + q.a); } else q.m.rotateY(q.a * 5 + Math.sin(G.t * 0.3 + q.a) * 0.3);
    if (!has || p.dead || taken) continue; let near = false;
    if (aboard) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c; near = Math.abs(lz) < reach && Math.abs(lx) < half(clamp(lz / (SHIP.len / 2), -1, 1)) + 3; }
    else near = !p.deck && swimsIn(p) && Math.hypot(x - p.pos.x, z - p.pos.z) < 3.4;
    if (near) { setFlag(caskKey(q.cask)); _a.set(x, p.pos.y, z); say('whirl_cask', _a, 1); const id = caskKey(q.cask), f = fillNow({ id, tier: 4, reach: q.r < 30 ? 1 : 0, small: true }); const e = Drops.spill(id, p.pos.x, p.pos.y, p.pos.z, 'mark', { loot: f.loot, gold: f.gold, up: 1 }); if (!aboard) mine.push({ e, t: G.t + 1.1 }); G.emit('save'); }
  }
  /* what one going at that pace broke open goes with them, and is not left behind on the water */
  for (let i = mine.length - 1; i >= 0; i--) if (G.t > mine[i].t) { for (const e of mine[i].e) if (Drops.live.includes(e)) Drops.take(e); mine.splice(i, 1); }
}

/* ---------------- made, and every frame ---------------- */
export function buildWhirl(g, zone) { zone.air = air; MADE = G.water.maw(); g.add(MADE); flotsam(g); }
/* the wide spray over it, that is seen from the loch's mouth to the pass (fx/smoke.js); and the wet at its foot */
export const spray = () => [...[[0.3, 92, 20], [1.9, 74, 16], [3.5, 84, 18], [5.0, 66, 15]].map(([b, tall, wide]) => ({ x: WHIRL.x + Math.cos(b) * 13, y: -9, z: WHIRL.z + Math.sin(b) * 13, k: 2.6, tall, wide })), ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: WHIRL.x + Math.cos(i * 1.05) * 20, y: -10, z: WHIRL.z + Math.sin(i * 1.05) * 20, k: 2.2, s: 2.6, mist: true }))];
export function tickWhirl(dt, p) {
  const on = MAW.deep > 0, x = p.pos.x, z = p.pos.z, d = Math.hypot(x - WHIRL.x, z - WHIRL.z), Z = Zones.mark; if (!on) return;
  if (G.sail) G.sail.stream = shipStream;
  /* the wind off the edge of the country would push whoever goes round the far side of it into it, and is let drop here */
  const w = d < WHIRL.r + 30; if (w && !Z.wide) { Z.wide = 1016; wide = true; } else if (!w && wide) { if (Z.wide === 1016) Z.wide = 0; wide = false; }
  if (d > 900) return; drift(p); if (d < PULL.heard) G.sound?.hold('whirl', Math.pow(1 - d / PULL.heard, 1.5), smooth(120, 20, d));
  if (taken || !G.control) return; const s = G.sail, aboard = s && s.on && p.deck === s.ship.deck, t = aboard ? mawIn(s.x, s.z) : swimsIn(p) ? mawIn(x, z) : 0;
  if (t > 0.18 && G.t - told > 45) { told = G.t; G.emit('note', aboard ? 'The water has hold of her. Go round with it, and out.' : 'The water has hold of you. Go round with it, and out.'); }
  if (t > 0 && !aboard && !p.icy && d < PULL.take) take(p);
}
void S; void lerp;
