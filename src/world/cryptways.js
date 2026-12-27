/* global THREE */
// The ways of the crypt that are shut until something is done (Session 3785; Michael, 27 Dec 2026: "The tutorial start in the
// crypt is pretty quick. Also, opening chests isn't really forced/encouraged, it's easy to blow past them. We also do not
// explain or teach the Wayshrines / resting at all."). The rooms are world/crypt.js; this is what opens in them:
//
//   the grille      across the offering room's way on. Its key is in the chest in the same room (`crypt_key`), and is used
//                   up by it. The world's flag `crypt_grille` once it is unlocked.
//   the shrine      the first wayshrine anybody meets, of the same kin as the land's (world/wayshrines.js, `FIRST`): a rest
//                   there does what a rest does everywhere, and one who falls in the crypt after it wakes there and not at
//                   the slab (game/play.js, `respawn`). It is no travel point, and out on the hill it is behind you: the
//                   way out gives back the hill's (`leaveCrypt`).
//   the stone door  beyond it, shut until you have rested there: the world's flag `crypt_shrine`. A line cut in the floor
//                   from the shrine's foot to the door lights with it, and says which did what.
//
// Which way each stands is read from the two flags every frame, so a save, a death or a jump-in needs to tell it nothing: one
// taken up is as it was left, and one that changes before you is seen to move. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, ITEMS, count, take, setFlag, flag, drop } from '../game/state.js';
import { Drops } from '../game/drops.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { CRYPT } from './crypt.js';
import { FIRST, raiseShrines, SHRINE } from './wayshrines.js';
import { GLOWS } from './cavedark.js';
import { KIT } from '../core/audio.js';

export const WAYS = { grille: { up: 2.86, secs: 1.7 }, slab: { down: 3.06, secs: 3.4, wait: 0.9 } };
const LABEL = { locked: 'Try the grille', key: 'Unlock the grille', no: 'It is locked.' };   /* drafts */

const { def, tone, hiss } = KIT;
/* a key in an old lock, then iron run up through stone; and a slab let down into the floor */
def('crypt_grille', 2.4, 0.4, (v, t, p) => {
  for (const [at, f] of [[0, 900], [0.16, 640]]) { hiss(v, t + at, { buf: 'white', f: f * 3 * p, q: 3, dur: 0.04, vol: 0.5 }); tone(v, t + at, { type: 'square', f: f * p, to: f * 0.7, dur: 0.05, vol: 0.12 }); }
  for (let i = 0; i < 11; i++) { const a = t + 0.42 + i * 0.13 * (1 + 0.04 * (i % 3)); hiss(v, a, { buf: 'white', f: (2300 + (i % 3) * 260) * p, q: 5, dur: 0.05, vol: 0.34 }); tone(v, a, { type: 'triangle', f: (410 + (i % 2) * 60) * p, to: 300, dur: 0.07, vol: 0.13 }); }
  tone(v, t + 1.95, { f: 120 * p, to: 62, dur: 0.24, vol: 0.5 });
});
def('crypt_slab', 4.2, 0.5, (v, t, p) => {
  hiss(v, t, { buf: 'pink', ft: 'lowpass', f: 340 * p, to: 210 * p, q: 0.8, dur: 3.3, a: 0.35, hump: 1, vol: 1.1 }); tone(v, t, { type: 'triangle', f: 47 * p, to: 41, dur: 3.3, a: 0.4, hump: 1, vol: 0.42 });
  for (let i = 0; i < 7; i++) hiss(v, t + 0.3 + i * 0.42, { buf: 'pink', f: (620 + (i * 137) % 260) * p, q: 2, dur: 0.12, vol: 0.32 });
  tone(v, t + 3.25, { f: 84 * p, to: 40, dur: 0.42, vol: 0.7 });
});

/* bars, uprights and cross-pieces, a point on the foot of each upright, and the lock's plate: drawn standing in the doorway,
   and run up into the wall over it */
function drawGrille() {
  const M = new Mesher(37851), q = CRYPT.grille, w = q.w, h = 2.98;
  for (let i = 0; i < 7; i++) { const x = -w + 0.11 + i * (2 * w - 0.22) / 6; M.ink(0x4a4543, SURF.plain, 0.14).box(x, h / 2 + 0.08, 0, 0.026, h / 2 - 0.08, 0.026, 0.78, 0.8); M.drum(x, 0, 0, 0.004, 0.036, 0.17, 5, true); }
  for (const y of [0.42, 1.3, 2.2, 2.86]) M.ink(0x3c3836, SURF.plain, 0.12).box(0, y, 0, w - 0.02, 0.045, 0.022, 0, 0.9);
  /* the lock is on the offering room's side (+z), its plate bright round the hole from use */
  M.ink(0x6b6259, SURF.plain, 0.08).box(0, 1.3, 0.055, 0.17, 0.2, 0.035, 0, 0.9); M.ink(0xb99a4a, SURF.gilt, 0.05).box(0, 1.3, 0.093, 0.075, 0.1, 0.006, 0, 1); M.ink(0x0a0909, 0, 0).box(0, 1.325, 0.101, 0.02, 0.02, 0.004, 0.78, 1).box(0, 1.285, 0.101, 0.011, 0.034, 0.004, 0, 1);
  const m = M.mesh('crypt-grille'), k = new THREE.Group(); k.add(m); k.position.set(0, q.y, q.z); return k;   /* (a mesher's mesh keeps the matrix it was made with: what moves is a group round it) */
}
/* the stone door: one slab, its two faces cut with the shrine's own ring, which glows once it has been rested at */
function ringOf(M, z, r0, r1, n, s) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (r, t) => [Math.cos(t) * r, 1.75 + Math.sin(t) * r, z], q = [P(r0, a), P(r1, a), P(r1, b), P(r0, b)]; if (s > 0) M.quad(...q); else M.quad(q[0], q[3], q[2], q[1]); } }
function drawSlab() {
  const M = new Mesher(37852), L = new Mesher(37853), q = CRYPT.slabDoor, w = q.w;
  M.ink(0x59554e, SURF.slab, 0.08).box(0, 1.52, 0, w + 0.06, 1.52, 0.16, 0, 0.8); M.ink(0x6b665c, SURF.stone, 0.08);
  for (const s of [-1, 1]) { for (const x of [-1, 1]) M.box(x * (w - 0.1), 1.5, s * 0.17, 0.09, 1.45, 0.02, 0, 0.85); M.box(0, 2.9, s * 0.17, w - 0.19, 0.08, 0.02, 0, 1).box(0, 0.14, s * 0.17, w - 0.19, 0.08, 0.02, 0, 0.8); M.ink(0x2a2724, SURF.plain, 0.05); ringOf(M, s * 0.163, 0.4, 0.62, 24, s); M.ink(0x6b665c, SURF.stone, 0.08); }
  L.ink(0xffa040, SURF.ember, 0); for (const s of [-1, 1]) ringOf(L, s * 0.168, 0.47, 0.55, 24, s);
  const g = new THREE.Group(), m = M.mesh('crypt-slab'), l = L.mesh('crypt-slab-lit'); l.castShadow = false; l.visible = false; g.add(m, l); g.position.set(0, q.y, q.z); return { g, lit: l };
}
/* the line in the floor from the shrine's foot to the door's: cut in the stone from the first, and lit when the door is let down */
function drawLine() {
  const y = CRYPT.shrine.y, za = CRYPT.shrine.z - 1.2, zb = CRYPT.slabDoor.z + 0.18, both = [];
  for (const [hex, surf, w, up, name] of [[0x23211f, SURF.plain, 0.085, 0.006, 'crypt-line'], [0xffa040, SURF.ember, 0.04, 0.011, 'crypt-line-lit']]) {
    const M = new Mesher(37854); M.ink(hex, surf, 0); M.quad([-w, y + up, za], [w, y + up, za], [w, y + up, zb], [-w, y + up, zb]); const m = M.mesh(name); m.castShadow = false; both.push(m);
  }
  both[1].visible = false; return both;
}

/* everything here made, and handed to the crypt as built (main.js): its spots with the rest, and `tick` to the game's step (play.js) */
export function buildWays(out) {
  const Z = Zones.crypt, g = out.group, R = CRYPT.grille, D = CRYPT.slabDoor;
  const bars = drawGrille(), slab = drawSlab(), [line, lineLit] = drawLine(); g.add(bars, slab.g, line, lineLit);
  /* the bars stop a body and neither the eye nor the camera (`soft`); the slab stops all three */
  const barsAt = Z.box(0, R.z, R.w, 0.16, 0, R.y - 1, R.y + 3.1); barsAt.soft = true;
  const slabAt = Z.box(0, D.z, D.w + 0.05, 0.18, 0, D.y - 1, D.y + 3.1);
  const { spots } = raiseShrines(g, Z, [FIRST], 'crypt', 60);
  for (const s of spots) out.spots.push({ ...s, zone: 'crypt', y: CRYPT.shrine.y });
  /* its light on the room: a cold glint before it is found, a fire's warmth after (a light that is no fire: world/cavedark.js) */
  const glow = { zone: 'crypt', x: 0, y: CRYPT.shrine.y + SHRINE.ember + 0.1, z: CRYPT.shrine.z + 1.7 /* before it and not in it: the side one comes from is lit, and its posts are not burned white */, glow: true, dark: 1, reach: 15, r: 0.35, color: [0.62, 0.72, 0.95] }; GLOWS.push(glow);
  /* and the candle's worth over the grille's lock, so that the way on is seen with what shuts it */
  GLOWS.push({ zone: 'crypt', x: 0, y: R.y + 2.0, z: R.z + 1.3, glow: true, dark: 1, reach: 6, r: 0.14, color: [1.0, 0.62, 0.3] });
  out.spots.push({ id: 'crypt-grille', zone: 'crypt', x: 0, z: R.z + 0.5, y: R.y, r: 1.7, label: LABEL.locked,
    when() { this.label = count('crypt_key') ? LABEL.key : LABEL.locked; return !flag('crypt_grille'); },
    act() { const at = { x: 0, y: R.y + 1.3, z: R.z }; if (!count('crypt_key')) { G.emit('note', LABEL.no); say('deny'); return; } take('crypt_key'); setFlag('crypt_grille'); say('crypt_grille', at); G.emit('save'); } });
  /* one whose weapon is a bow and who is short of arrows finds what is wanting by the wayshrine each time they rest there or wake
     there, and by the slab if they wake there: nobody sells any down here, and a bow with none is no weapon. It makes the quiver
     up to a number and never past it, so it is no way to gather them. 48: a quick shot does three to the dead, and one who only
     clicks spends 38 on the last two. Both numbers are first guesses */
  out.sheaf = () => {
    if ((ITEMS[S.c.equip.weapon] || {}).hand !== 'bow') return;
    const lit = flag('crypt_shrine'), n = (lit ? 48 : 20) - count('arrow'), k = 'chest:crypt-quiver:0'; Drops.forget(k); if (n < 5) return;
    drop({ k, id: 'arrow', n, x: lit ? 3.0 : 1.7, y: lit ? CRYPT.shrine.y : 0, z: lit ? CRYPT.shrine.z + 2.2 : -1.7, zone: 'crypt', day: S.w.day }); Drops.sync();
  };
  /* the first rest: the door */
  G.on('resting', (id) => { if (id !== FIRST.id) return; const first = !flag('crypt_shrine'); setFlag('crypt_shrine'); out.sheaf(); if (first) G.emit('save'); });

  let of = null, a = 0, b = 0, wait = 0, going = false;
  const ease = (k) => k * k * (3 - 2 * k);
  out.tick = (p, dt) => {
    const wantA = flag('crypt_grille') ? 1 : 0, wantB = flag('crypt_shrine') ? 1 : 0;
    if (of !== S.w) { of = S.w; a = wantA; b = wantB; wait = 0; going = false; }   /* another telling, or this one taken up again: as it was left */
    a = wantA ? Math.min(1, a + dt / WAYS.grille.secs) : 0;
    /* the ring and the line light first, and the slab goes down after them */
    if (!wantB) { b = 0; wait = 0; going = false; } else if (b < 1) { wait += dt; if (wait > WAYS.slab.wait) { if (!going) { going = true; say('crypt_slab', { x: 0, y: D.y, z: D.z }); G.cam.shake?.(0.12); } b = Math.min(1, b + dt / WAYS.slab.secs); } }
    bars.position.y = R.y + ease(a) * WAYS.grille.up; barsAt.dead = a > 0.75;
    slab.g.position.y = D.y - ease(b) * WAYS.slab.down; slabAt.dead = b > 0.8; slab.g.visible = b < 1;
    slab.lit.visible = lineLit.visible = !!wantB;
    glow.r = wantB ? 0.85 + 0.05 * Math.sin(G.t * 7.3) * Math.sin(G.t * 3.1) : 0.35; glow.color = wantB ? WARM : COLD;
  };
}
const WARM = [1.0, 0.6, 0.27], COLD = [0.62, 0.72, 0.95];
