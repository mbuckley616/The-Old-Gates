/* global THREE */
/* The evening the ship goes in (Session 3931; docs/story/the-ship.md, "The launch"). High water, seven in the evening. Everyone left in the town is on the sand
   (world/shipfolk.js), one post still holds her, and it is the player's to knock out with one heavy blow, of whatever is in the hand. Then she goes: a shiver,
   the crack of her blocks, a walk, a run, stern first down the timbers; the sea thrown up on both sides of her; she floats, nods, and is still. Nobody takes
   the view: it is the player's throughout. When she has lost her way the town warps her round to the arm's end, behind a dark, and she is yours
   (`launched`, game/one-tag.js): her plank is out, and one walks along the arm and aboard.
   What is kept is `tag:launched`, from the blow: a save made while she is moving is taken up with her at the arm */
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { S, flag, setFlag } from '../game/state.js';
import { Talk } from '../game/quests.js';
import { addSpot, after, fadeTo } from '../game/play.js';
import { afloat, launched, named, tagged, theShip, whole } from '../game/one-tag.js';
import { BUNKS_EMPTY, HARBOUR } from '../game/ship-words.js';
import { YARD, POST, Yard as Y, drop } from './coast-portclare-yard.js';
import { SHIP, wide } from './ship.js';
import { heightAt } from './land.js';
import { clamp, lerp, sat, smooth } from '../core/util.js';

/* hours: when they come and go, and when the water is high enough for her. Metres along the ways: where her stern is in the sea; where she is all afloat */
const HOURS = [18, 21.4], HIGH = [18.3, 20.4], WET = 36, FLOAT = 84, L = SHIP.len / 2, H = YARD.H;
const T = { shiver: 1.1, go: 2.0, dark: 25, near: 3.1 };
const foot = () => ({ x: YARD.x + POST.x, z: YARD.z + wide(POST.x, 1.35) + POST.out });
const st = { on: false, t: 0, s: 0, v: 0, y: H, p: 0, pv: 0, r: 0, told: 0, slaps: 0, day: -1, spots: false, creak: 0, birds: false }, _a = new THREE.Vector3();
const hour = () => (G.sky ? G.sky.hour : 12), ready = () => whole() && tagged() && named() && !afloat(), high = () => hour() >= HIGH[0] && hour() <= HIGH[1];
/* how far she is off her blocks and how high she stands, at `s` metres down: the ways fall, and then the sea has her */
const stands = (s) => lerp(H, 0, smooth(0, 1, sat(s / FLOAT)));

export const Launch = { st, ready, foot,
  evening: () => (ready() || st.on || st.day === (S.w && S.w.day)) && hour() >= HOURS[0] && hour() < HOURS[1],
  cheering: () => st.on && st.t > T.go + 1 || st.day === (S.w && S.w.day) && G.t - (st.end || -99) < 9,
  /* where she is, for whoever looks at her */
  at: () => (st.on ? { x: YARD.x + st.s, z: YARD.z } : afloat() ? { x: 613, z: 755 } : { x: YARD.x, z: YARD.z }),
  /* the post goes. `by`: the way the blow went */
  strike() {
    if (!ready() || st.on || !Y.ship || !Y.post) return false; Object.assign(st, { on: true, t: 0, s: 0, v: 0, y: H, p: 0, pv: 0, r: 0, told: 0, slaps: 0, creak: 0, day: S.w.day }); Y.launch = true; setFlag('tag:launched'); G.emit('save');
    const f = foot(), y = heightAt(f.x, f.z); _a.set(f.x, y + 1.1, f.z - 0.4); say('wk_mast', _a, 1); say('wk_slam', _a, 0.9); if (G.fx && !G.noDraw) G.fx.burst(_a, [0.9, 0.7, 0.42], 26, 4.5, 0.09); G.cam?.shake?.(0.3);
    for (const c of Y.postSolid || []) c.dead = true; return true;
  },
};
G.launch = Launch;

const sea = (x, z, side, k) => { const fx = G.fx && G.fx.soft; if (!fx || G.noDraw) return; for (let i = 0; i < 8 + 26 * k; i++) { const back = (Math.random() - 0.2) * 3, out = Math.random() * 1.6; fx.emit(x + back, 0.15, z + side * out, 1.5 * Math.random() + st.v * 0.35, (2.2 + Math.random() * 5.5) * (0.45 + 0.7 * k), side * (1.6 + Math.random() * 5.2 * k), 0.9 + Math.random() * 0.9, 0.12 + Math.random() * 0.2, 0.93, 0.96, 0.97, 0.55, 8, 0.6, 0.5); } };
const dust = (x, z) => { const fx = G.fx && G.fx.soft; if (!fx || G.noDraw) return; for (let i = 0; i < 5; i++) fx.emit(x + (Math.random() - 0.5) * 10, heightAt(x, z) + 0.3, z + (Math.random() - 0.5) * 3.4, Math.random() - 0.5, 0.5 + Math.random(), (Math.random() - 0.5) * 2, 1.2 + Math.random(), 0.3 + Math.random() * 0.3, 0.62, 0.56, 0.46, 0.22, 0.6, 1.2, 0.5); };

function run(dt) {
  st.t += dt; const t = st.t, p = G.player, me = p.pos;
  /* the post, thrown aside and lying where it fell */
  if (Y.post) { const u = sat(t / 0.55), f = foot(), k = u * u; Y.post.position.set(0.3 * k, 0.5 * Math.sin(Math.PI * u) * 0.4, 0); const c = YARD.z + wide(POST.x, 1.35) + POST.out - YARD.z, y = heightAt(f.x, f.z) + 0.1; const m = new THREE.Matrix4().makeTranslation(-POST.x, -y, -c), q = new THREE.Matrix4().makeRotationX(1.02 * k), w = new THREE.Matrix4().makeTranslation(POST.x + 0.6 * k, y + 0.12 * k, c + 0.5 * k); Y.post.matrixAutoUpdate = false; Y.post.matrix.copy(w).multiply(q).multiply(m); Y.post.matrixWorldNeedsUpdate = true; }
  if (!Y.off && t > T.go - 0.2) { Y.off = true; say('ship_ground', { x: YARD.x + 6, y: 1, z: YARD.z }, 1); }
  /* a shiver first; then a slow start, a run, and the sea to stop her */
  if (t > T.go) { const wet = sat((st.s + L - WET) / 40); st.v += (st.s < 58 ? lerp(0.55, 1.75, sat((t - T.go) / 2.6)) : 0) * dt - st.v * (0.05 + 0.2 * wet * wet) * dt; st.v = clamp(st.v, 0, 10.5); if (st.s >= 58) st.v = Math.max(st.v, st.s < FLOAT + 6 ? 1.6 : 0); st.s += st.v * dt; }
  const ways = st.s < FLOAT ? (stands(st.s + 1) - stands(st.s - 1)) / 2 : 0, afl = sat((st.s - 40) / 40);
  /* her bow stands high as her stern goes in, and drops as she floats: she nods it out */
  const want = -ways * (1 - 0.4 * afl) * 0.8 * (st.s > 0 ? 1 : 0); for (let left = dt; left > 1e-6; left -= 1 / 60) { const d = Math.min(left, 1 / 60); st.pv += (3.4 * (want - st.p) - 0.9 * st.pv) * d; st.p += st.pv * d; }
  st.r = afl * 0.045 * Math.sin((t - 6) * 1.25) * Math.exp(-Math.max(0, t - 9) * 0.12) + (t < T.go ? 0.004 * Math.sin(t * 41) * sat(t / 0.3) : 0); st.y = stands(st.s) + afl * 0.1 * Math.sin(t * 1.4) * Math.exp(-Math.max(0, t - 11) * 0.15);
  const x = YARD.x + st.s, d = Y.ship.deck; d.set(x, st.y, YARD.z, YARD.yaw, st.p, st.r); Y.ship.root.matrixAutoUpdate = false; Y.ship.root.matrix.copy(d.m); Y.ship.root.matrix.setPosition(x - YARD.x, st.y, 0); Y.ship.root.matrixWorldNeedsUpdate = true;
  if (Y.ship.sails) Y.ship.sails.update(dt, 0, 2, 0.22 + 0.2 * sat(st.v / 8), 0, 0, -1);
  /* what is heard: the wood of her, all the way down; the sea when she meets it, and again as she settles; the town */
  st.creak -= dt * (0.5 + st.v * 0.25); if (t > 0.5 && st.creak < 0 && t < 17) { st.creak = 0.55 + Math.random() * 0.4; say(st.v > 1 && st.s < 50 ? 'ship_ground' : 'ship_creak', { x: x + 4, y: 2, z: YARD.z }, st.v > 1 && st.s < 50 ? 0.6 : 0.8); }
  const stern = st.s + L - WET; if (st.s < 46 && t > T.go) dust(x + 10, YARD.z);
  if (stern > 0 && st.v > 0.6) { const k = sat(st.v / 9) * (1 - 0.75 * sat(stern / 85)); for (const e of [-1, 1]) sea(YARD.x + WET + Math.min(stern, 26) * Math.random() * (stern > 26 ? 1 : 0.9) + Math.max(0, stern - 26), YARD.z + e * 2.9, e, k); }
  for (const [at, vol] of [[1, 1], [9, 1], [22, 0.8], [44, 0.6]]) if (stern > at && st.slaps < at) { st.slaps = at; say(at === 9 ? 'plunge' : 'ship_slap', { x: YARD.x + WET + at, y: 0.5, z: YARD.z }, vol); say('ship_slap', { x: YARD.x + WET + at, y: 0.5, z: YARD.z + 5 }, vol); }
  for (const [at, vol] of [[T.go + 1.6, 0.8], [T.go + 5.2, 1], [T.go + 8.4, 1], [T.go + 13, 0.7]]) if (t >= at && t - dt < at) for (const e of [-1, 1]) say('court_cheer', { x: YARD.x + e * 11, y: 1.6, z: YARD.z + 15 }, vol);
  if (t >= T.go + 9 && t - dt < T.go + 9) G.emit('note', 'She floats.', 'quest');
  /* nobody is under her as she goes: whoever stands in her way is put out of it, to the side they are nearer */
  if (G.zone === 'coast' && Math.abs(me.z - YARD.z) < 4.6 && me.x > x - L - 1 && me.x < x + L + 7 && me.y < st.y + 1.5 && !p.dead) me.z += (me.z >= YARD.z ? 1 : -1) * Math.min(7 * dt, 4.6 - Math.abs(me.z - YARD.z));
  if (t > T.dark && !st.told) { st.told = 1; if (G.zone === 'coast' && Math.hypot(me.x - 590, me.z - 800) < 170) fadeTo(1, 0.9); after(1.0, () => { end(); G.emit('note', 'They have brought ' + theShip() + ' round to the end of the arm. Her plank is out.'); fadeTo(0, 1.1); manned(); }); }
}
/* what Renaud calls, in the one place for words, with what he is beside his name (Session 4124) */
const calls = (k) => { if (BUNKS_EMPTY[k]) G.emit('note', HARBOUR + ': “' + BUNKS_EMPTY[k] + '”', 'said'); };
/* and she has nobody to sail her: the quest begins by itself, and Renaud, who has come down to the sand with the rest, says where she lies and whom to ask first (Session 4055; one at a time since 4096) */
function manned() {
  if (!G.crew) return; const w = S.w, near = G.zone === 'coast' && Math.hypot(G.player.pos.x - 590, G.player.pos.z - 800) < 170, say_ = (k) => () => { if (S.w === w) calls(k); };
  after(3.4, () => { if (S.w === w) G.crew.begin(); }); if (near) [G.crew.left().includes('sera') ? 'berth' : 'alone', G.crew.left()[0]].forEach((k, i) => after(5.2 + i * 4.6, say_(k)));
}
/* she is taken off the sand and is the ship one sails */
function end() { st.on = false; st.end = G.t; Y.launch = false; Y.off = false; Y.post = null; drop(); launched(); if (G.tagfolk) G.tagfolk.settle(); }

/* asked every frame on the Coast, after the yard */
export function launch(dt) {
  if (!S.w || !G.started) return; if (st.w !== S.w) { st.w = S.w; if (st.on) { st.on = false; Y.launch = false; Y.off = false; drop(); } st.day = st.came = -1; } if (!st.spots) spots();
  if (st.on) { if (!Y.ship) { end(); return; } run(dt); return; } if (afloat() && !flag('ship')) { launched(); return; } if (!ready() || !high() || Talk.id || G.zone !== 'coast') return;
  /* the blow: a heavy one, of anything, that lands where the post stands. (A shot of any kind counts as it is loosed at it, from as near) */
  const p = G.player, a = p.act, f = foot(), dx = f.x - p.pos.x, dz = f.z - p.pos.z, r = Math.hypot(dx, dz);
  if (r < 24 && st.came !== S.w.day && G.control && !G.opening) { st.came = S.w.day; after(1.6, () => { if (!st.on && ready() && G.zone === 'coast') calls('comes'); }); }   /* once an evening: why there is a crowd */
  if (r < 9 && !st.hint) { st.hint = true; G.emit('note', 'High water. One heavy blow will do it.'); } else if (r > 30) st.hint = false;
  if (!a || r > T.near || a.launch || p.dead) return; const d = a.def, from = d && (d.hit ? d.hit[0] : d.loose); if (!d || from === undefined || a.t < from || !(d.big || d.heavy || d.drawn || d === MOVES[p.hand.held])) return;
  if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (r || 1) < 0.2 && r > 0.8) return; a.launch = true; Launch.strike();
}
function spots() {
  st.spots = true; const f = foot(); addSpot({ id: 'yard:wait', zone: 'coast', x: f.x, z: f.z + 0.6, r: 2.6, label: 'Wait for high water', when: () => ready() && !st.on && !high() && !st.wait,
    act: () => { st.wait = true; fadeTo(1, 0.6); after(0.7, () => { const h = G.sky.hour; G.sky.hour = (h + ((18.7 - h) % 24 + 24) % 24) % 24; st.wait = false; if (G.tagfolk) G.tagfolk.settle(); after(0.5, () => fadeTo(0, 1)); G.emit('save'); }); } });
}
