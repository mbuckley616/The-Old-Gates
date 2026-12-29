/* global THREE */
// Under the water (Session 3614): a test of diving, on its three links alone. Michael, 25 Dec 2026, asked whether one
// should be able to: "Yes, with a breath that runs out", and "Would like to see a swimming test ... considering we're
// maybe going to add sailing ... This also potentially influences the magic system as water / underwater traversal might
// be enhanced by adding certain magic spells."
//
// All of it hangs on one flag of the world's row, `dive`, which the links' own setups set ('water', or 'magic' for the
// power as well). Without it `G.diving` is null, every line that asks for it elsewhere does nothing, no place is built
// and the sea holds a body up at the chest as it always did. Nothing here is saved: a save is not made under water.
//
// HOW IT GOES. Afloat, the dive key puts you under. That is C on a keyboard, the key that goes down in most games and
// one with nothing to do in the water; the sneak press does it too (Ctrl, or up on a pad's cross), as crouching is the
// nearest thing to it on land. It is C that is told, because the key is also HELD to go down, and Ctrl held with W is
// the browser's own way to shut the page, which no page can stop. Under water you swim where you look: forward is along the
// view, up and down with it; jump rises (with the power in hand, when no way is asked for) and the dive key sinks whatever way you look. The body has weight: a stroke
// drives it in pulses, it glides on after, and it comes round in a curve. Let go of everything and you hang where you
// are. Come up through the top and you swim as before, with a gasp.
// Falling into deep water takes you under by how fast you fell; if you then press nothing you drift up again.
//
// BREATH is a bar of its own, seen under water only. The last quarter of it is told by a heart in the ears and by the
// picture closing in. With none left health goes, a little at a time: from the farthest place in the test from air a
// swimmer has air again with half their health. In the open, or in a pocket of air, it is back in about two seconds.
//
// THE POWER (`dive-magic` only) is on jump (Session 3648; Michael, 26 Dec 2026: "I wonder if it would be better mapped to Space though, as
// sprint is just meant to be swimming faster?"). Swimming any way at all with jump held, magicka throws you where you look like a
// spear, for as long as it is held and there is magicka, and while it flows no breath is used. Held with no way asked for, jump is what it is without
// the power: you rise, at no cost; and so it is when the magicka has run out. Sprint is swimming faster, with the power or without.
// It is a trial: no school has it.
// THE LEAP: "if you're using the power to rise to the surface and you break through the surface while using it, it should thrust
// you maybe 10-15 feet in the air, like a dolphin jump. From there, you could glide or use other magic." Up through the top with the power
// on, you are thrown 3 m clear of it at the shallowest and 4.5 at the steepest, along the line you came up; near the
// top the power bends upward to it. In the air you are one who has jumped, and all that is had there is had at once.
import { G } from './ctx.js';
import { S } from './state.js';
import { Input } from '../core/input.js';
import { Zones, CELL } from '../world/collide.js';
import * as Land from '../world/land.js';
import { buildSite, within } from '../world/divesite.js';
import { AT } from '../world/searock.js';
import { Under } from '../fx/underwater.js';
import { clamp, damp, lerp, angDelta, sat } from '../core/util.js';

const V3 = THREE.Vector3, say = (n, p, k) => { if (G.sound) G.sound.play(n, p ? { at: p, vol: k } : { vol: k }); };
export const DIVE = {
  speed: 3.0, fast: 4.3, rise: 2.8,          // metres a second at an easy stroke, with sprint, and straight up or down
  drag: 0.95, side: 2.6,                     // how quickly the water takes the way off a glide (a second's share), and off a slide sideways
  turn: 2.3, tilt: 2.0,                      // how fast the body comes round, and tips, in radians a second
  stroke: 1.75, quick: 1.15,                 // seconds a stroke, easy and with sprint
  breath: 30, burn: 1.45, back: 2.2,         // seconds of it, how much faster sprint uses it, seconds to have it all back
  last: 0.25, hurt: 5.5,                     // the share of it that is told, and health lost a second when it is gone
  held: 2, pressed: 14,                      // how much faster it goes with somebody's arms round you, and what is lost then
  mid: 0.95, r: 0.46,                        // the body's middle over its feet as it lies in the water, and how big it is there
  top: -1.22,                                // feet as high as this are at the top: the head is out
  fall: 4.5, sink: 2.3,                      // a fall faster than this goes under; how quickly the water stops it
};
export const SPEAR = { speed: 13, cost: 22, start: 8, least: 0.4, turn: 1.1, gather: 14 };
/* the leap: how high the feet go over the water, shallowest and steepest; the least and the most it goes along; how fast one must come up
   to be thrown; from how deep the power bends to it, and how steeply; how much of the way is lost in the air to steering */
export const LEAP = { low: 3, high: 4.5, along: 2.6, most: 11, need: 2.5, from: 3.2, bend: 1.02, steer: 0.45 };

/* a sphere kept out of all that is solid, in every direction: the land, the zone's solids, and a rock that is a field */
const _c = new V3(), _n = new V3();
const _k = new V3(), _w = new V3();
function keepOut(z, c, r, v) {
  let hit = solid(z, c, r, v);
  /* and of what stands there as a deck does, the ship's own hull or a thing out in the sea, asked in its own numbers (world/deck.js; Session 3818) */
  if (z.decks) for (const d of z.decks) { if (d.far(c.x, c.z)) continue; d.local(c, _k); if (v) _w.copy(v).applyQuaternion(_t.setFromRotationMatrix(d.inv)); if (!solid(d.body, _k, r, v && _w)) continue; hit = true; c.copy(_k).applyMatrix4(d.m); if (v) v.copy(_w).applyQuaternion(_t.setFromRotationMatrix(d.m)); }
  return hit;
}
const _t = new THREE.Quaternion();
function solid(z, c, r, v) {
  let hit = false; const out = (nx, ny, nz, d) => { c.x += nx * d; c.y += ny * d; c.z += nz * d; if (v) { const into = v.x * nx + v.y * ny + v.z * nz; if (into < 0) { v.x -= nx * into; v.y -= ny * into; v.z -= nz * into; } } hit = true; };
  for (let pass = 0; pass < 2; pass++) {
    const e = 0.6, h = z.under ? z.under(c.x, c.z) /* where the bed is out of all reach (world/sea.js; Session 3904) */ : z.ground(c.x, c.z); if (c.y - r < h + 1.5) { const gx = (z.ground(c.x + e, c.z) - z.ground(c.x - e, c.z)) / (2 * e), gz = (z.ground(c.x, c.z + e) - z.ground(c.x, c.z - e)) / (2 * e), l = Math.hypot(gx, 1, gz), d = (c.y - h) / l; if (d < r) out(-gx / l, 1 / l, -gz / l, r - d); }
    for (let cz = Math.floor((c.z - r) / CELL); cz <= Math.floor((c.z + r) / CELL); cz++) for (let cx = Math.floor((c.x - r) / CELL); cx <= Math.floor((c.x + r) / CELL); cx++) {
      const a = z.grid.get(cx + ',' + cz); if (!a) continue;
      for (const it of a) {
        if (it.dead || it.cam || it.y1 < c.y - r || it.y0 > c.y + r) continue;
        const dx = c.x - it.x, dz = c.z - it.z, qy = clamp(c.y, it.y0, it.y1); let nx, nz, side;   /* `side`: how far outside its plan, under 0 inside it, and the way out */
        if (it.t === 0) { const l = Math.hypot(dx, dz) || 1e-4; side = l - it.r; nx = dx / l; nz = dz / l; }
        else if (it.t === 1) {
          const lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c, px = Math.abs(lx) - it.hx, pz = Math.abs(lz) - it.hz; let ax, az;
          if (px > 0 && pz > 0) { side = Math.hypot(px, pz); ax = px / side * Math.sign(lx); az = pz / side * Math.sign(lz); } else if (px > pz) { side = px; ax = Math.sign(lx) || 1; az = 0; } else { side = pz; ax = 0; az = Math.sign(lz) || 1; }
          nx = ax * it.c + az * it.s; nz = -ax * it.s + az * it.c;
        } else { side = -1e9; for (const q of it.e) { const d = (c.x - q[0]) * q[2] + (c.z - q[1]) * q[3]; if (d > side) { side = d; nx = q[2]; nz = q[3]; } } }
        const over = c.y - qy;   /* over 0 above its top, under 0 below its foot, 0 beside it */
        if (over === 0) { if (side >= r) continue; const toTop = it.y1 - c.y + r, toFoot = c.y - it.y0 + r, toSide = r - side; if (toSide <= toTop && toSide <= toFoot) out(nx, 0, nz, toSide); else if (toTop < toFoot) out(0, 1, 0, toTop); else out(0, -1, 0, toFoot); }
        else if (side <= 0) { const d = r - Math.abs(over); if (d > 0) out(0, Math.sign(over), 0, d); }
        else { const l = Math.hypot(side, over); if (l < r) out(nx * side / l, over / l, nz * side / l, r - l); }
      }
    }
    if (z.rock) { const d = z.rock.at(c.x, c.y, c.z); if (d < r) { const n = z.rock.out(c.x, c.y, c.z), k = Math.min(0.6, (r - d) / n.k); out(n.x, n.y, n.z, k); } }
    if (!hit) break;
  }
  return hit;
}

export const Diving = {
  DIVE, SPEAR, LEAP, keepOut,
  p: null, magic: false, hold: null /* those who have hold of you under it, and what the pull has come to: `under(p, dt, ctl)` answers how many (world/foggrab.js; Session 3904) */, breath: DIVE.breath, t: 0, plunging: 0, drift: false, hit: 0, gulp: 0, spear: 0, spearT: 0, spearOut: false, deepest: 0, off: 0, wasUnder: false, camY: null, head: new V3(0, 0, -1),
  look: { ph: 0, k: 0, up: 0, spear: 0, pitch: 0, hang: 1, fast: 0, arch: 0 }, ry: 0, rp: 0,
  get under() { const p = G.player; return !!p && (p.mode === 'dive' || !!p.drowned); },

  // ---- into it and out of it
  /* asked each step before the body moves: afloat and the dive key pressed, and there is water to go into */
  ask(p, dt, ctl, afloat) {
    const wet = afloat || p.mode === 'dive';
    if (wet && ctl && Input.pressed('walk')) p.walk = !p.walk;   /* (in the water the key is this one's: it is not also the turning of a walk on or off, which it had just done) */
    if (p.mode !== 'dive') {
      p.drowned = p.drowned && p.dead; if (p.breach && (p.grounded || p.gliding || p.mode !== 'move' || p.dead)) p.breach = false;
      if (p.breach) { this.spray(p, dt); if (G.cam.pitch < 0.14) G.cam.pitch = damp(G.cam.pitch, 0.14, 2.4, dt); }   /* (the view, turned up to come out, comes level, so the way over and down is seen; the mouse still has it) */
      if (!p.drowned) { this.breath = Math.min(DIVE.breath, this.breath + DIVE.breath / DIVE.back * dt); this.gulp = 0; }
      if (afloat && p.mode === 'move' && ctl && (Input.pressed('walk') || Input.pressed('sneak')) && this.room(p)) this.enter(p, -2.6);
    }
  },
  /* a save made afloat in the pocket or the hollow is taken up there, not on the rock over it */
  wake(p) { const w = S.w; if (Zones[p.zone].rock && w.y < 0 && w.y > -1.6 && Zones[p.zone].rock.at(w.x, 0, w.z) > 0.4) p.pos.set(w.x, Math.max(-1.25, Zones[p.zone].groundAt(w.x, w.z, w.y + 0.3)), w.z); },
  /* where the top of the water is for a body: the sea's, but in a room under it that holds air (world/seatown-live.js; Session 3818) */
  top(at) { return G.zone === 'sea' ? Land.waterAt(at.x, at.z, at.y) /* (and out on the open sea the swell's: Session 3904) */ : 0; },
  room(p) { const z = Zones[p.zone], t = this.top(p.pos); return !!z.open && (G.zone === 'sea' || !!S.w.flags.dive || wreck() && Math.hypot(p.pos.x - G.sail.x, p.pos.z - G.sail.z) < 60) && Math.abs(p.waterY - t) < (G.zone === 'sea' ? 0.3 : 1e-6) && z.groundAt(p.pos.x, p.pos.z, p.pos.y) < t - 2.1; },
  enter(p, vy) {
    p.mode = 'dive'; p.act = null; p.block = false; p.target = null; p.sneak = false; p.armed = false; p.grounded = false; p.gliding = false; p.wet = 0; p.airT = 0; p.drowned = false; p.vel.y = vy;
    this.t = 0; this.plunging = 0; this.drift = false; this.spear = 0; this.spearT = 0; this.spearOut = Input.down('jump'); this.ry = this.rp = 0; p.breach = false; this.gulp = 0; this.deepest = 0;
    this.pitch = -0.7; this.ph = 0.05; this.look.hang = 0; say('dive_in', p.pos, 0.7); Under.burst(p, 18);
  },
  /* fallen in from a height (actors/player.js, onLand): under by how fast you fell */
  plunge(p, sp) {
    if (sp < DIVE.fall || G.t < (p.offIce || 0) /* (the ice went from under you: you are left swimming; Session 3969) */ || !this.room(p)) return false;
    if (G.zone === 'sea' && !S.w.flags.dive && !p.breach) return false;   /* on the open sea a fall leaves you afloat, as it always did: thrown under, one who held on forward swam down and drowned. The dive key takes you under, and hands do (Session 3904) */
    const lie = p.breach ? clamp(this.look.pitch, -1.3, -0.6) : -1.25; this.enter(p, -Math.min(sp - 1.6, 22)); this.plunging = 1; this.drift = true; this.pitch = lie; say('plunge', p.pos, clamp(sp / 16, 0.45, 1)); Under.burst(p, 30 + sp * 4); return true;
  },
  surface(p) {
    const spent = this.breath / DIVE.breath, sp = p.vel.y; const top = this.top(p.pos); p.mode = 'move'; p.pos.y = top - 1.25; p.vel.y = 0; p.grounded = true; p.wet = 1.25; p.airT = 0; this.spear = 0;
    say(spent < 0.4 ? 'gasp' : 'breath_in', p.pos, spent < 0.4 ? 1 : 0.6); say('step_water', p.pos, clamp(0.4 + sp * 0.12, 0.4, 1)); if (G.fx) { G.fx.wy = top; G.fx.ripple(p.pos.x, p.pos.z, 1.3, 20); }
  },

  /* out through the top with the power on: one who has jumped, from here on */
  leap(p) {
    const top = this.top(p.pos), v = p.vel, k = sat((v.y - LEAP.need) / (SPEAR.speed * 0.95 - LEAP.need)), H = this.head, vy = Math.sqrt(48 * (lerp(LEAP.low, LEAP.high, k) + top - p.pos.y)), vh = Math.hypot(v.x, v.z), h = clamp(vh * vy / v.y, LEAP.along, LEAP.most), l = Math.hypot(H.x, H.z) || 1;
    v.set(H.x / l * h, vy, H.z / l * h); p.mode = 'move'; p.grounded = false; p.airT = 0; p.coyote = 0; p.wet = 0; p.act = null; p.breach = true; this.spear = 0; this.spearOut = true; this.look.arch = 0; Input.clear('jump');
    say('plunge', p.pos, 0.75); say('breath_in', p.pos, 0.6); G.cam.shake(0.22); Under.burst(p, 40);
    const F = G.fx; if (!F) return; F.wy = top; F.ripple(p.pos.x, p.pos.z, 1.4, 22); F.ripple(p.pos.x, p.pos.z, 2.6, 26);
    /* a crown of water thrown up round him and drawn up after him, and the white of it */
    for (let i = 0; i < 44; i++) { const a = Math.random() * 6.283, u = Math.random(), o = 0.5 + 1.6 * (1 - u); F.soft.emit(p.pos.x + Math.cos(a) * 0.3 + H.x * u, 0.1 + u * 0.8, p.pos.z + Math.sin(a) * 0.3 + H.z * u, Math.cos(a) * o + v.x * 0.3 * u, 1.6 + u * vy * 0.5, Math.sin(a) * o + v.z * 0.3 * u, 0.55 + Math.random() * 0.45, 0.16 + Math.random() * 0.2, 0.82, 0.9, 0.93, 0.24, 8, 1.2, 0.5); }
    for (let i = 0; i < 170; i++) { const a = Math.random() * 6.283, r = 0.15 + Math.random() * 0.45, o = 0.6 + Math.random() * 2.2, u = Math.random(); F.soft.emit(p.pos.x + Math.cos(a) * r, 0.05, p.pos.z + Math.sin(a) * r, Math.cos(a) * o + v.x * 0.35 * u, 2.5 + u * vy * 0.62, Math.sin(a) * o + v.z * 0.35 * u, 0.7 + Math.random() * 0.5, 0.03 + Math.random() * 0.07, 0.8, 0.9, 0.92, 0.6, 9.8, 0.5, 0.05); }
  },
  /* the water that runs off one in the air */
  spray(p, dt) { const F = G.fx; if (!F || G.noDraw || p.pos.y < -0.6) return; const n = dt * 90 * Math.exp(-2.2 * p.airT); for (let i = 0; i < n || Math.random() < n - i; i++) { const u = Math.random() * 1.7 - 0.8, H = this.head; F.soft.emit(p.pos.x + H.x * u + (Math.random() - 0.5) * 0.35, p.pos.y + 0.95 + H.y * u, p.pos.z + H.z * u + (Math.random() - 0.5) * 0.35, p.vel.x * 0.6, p.vel.y * 0.6, p.vel.z * 0.6, 0.6, 0.025 + Math.random() * 0.035, 0.8, 0.9, 0.92, 0.6, 9.8, 0.3, 0); } },
  /* is there sky enough over the water here to be thrown into: not in a cave */
  sky(p) { const k = Zones[p.zone].rock; if (k) for (let y = 0.8; y < 6; y += 0.6) if (k.at(p.pos.x, y, p.pos.z) < 0.5) return false; return true; },

  // ---- the swimming itself
  swim(p, dt, ctl, mv, has) {
    const I = Input, D = DIVE, L = this.look, z = Zones[p.zone], v = p.vel; this.t += dt;
    const top = this.top(p.pos); p.grounded = false; p.wet = 0; p.airT = 0; p.waterY = top; p.block = false; p.swift = 0;
    const gripped = this.hold ? this.hold.under(p, dt, ctl) : 0, thrown = gripped > 0 && this.magic && ctl && I.down('jump') && (this.spear || p.mp >= SPEAR.start); if (gripped) this.drift = false;   /* held by hands: you go where they go, unless the power takes you all straight up */
    const cy = G.cam.yaw, cp = -G.cam.pitch, jump = ctl && I.down('jump') && (!gripped || thrown), down = ctl && !gripped && (I.down('walk') || I.down('sneak')) && this.t > 0.25;
    /* what is asked for: along the view, and across it */
    let wx = 0, wy = 0, wz = 0; if (has) { const c = Math.cos(cp); wx = -Math.sin(cy) * c * mv[1] + Math.cos(cy) * mv[0]; wy = Math.sin(cp) * mv[1]; wz = -Math.cos(cy) * c * mv[1] - Math.sin(cy) * mv[0]; }
    if (gripped) { wx = wz = 0; wy = thrown ? 1 : 0; }
    let wl = Math.min(1, Math.hypot(wx, wy, wz)); const any = wl > 0.1 || jump || down; if (any) this.drift = false;

    /* the power: a throw, for as long as it is held and paid for */
    if (this.magic) {
      if (!I.down('jump')) this.spearOut = false;
      if (jump && wl > 0.1 && !this.spearOut && !this.spear && p.mp >= SPEAR.start) { this.spear = 1; this.spearT = 0; this.drift = false; this.plunging = 0; say('spear_go', p.pos, 1); Under.burst(p, 26); G.cam.shake(0.16); }
      if (this.spear) { this.spearT += dt; p.mp = Math.max(0, p.mp - SPEAR.cost * dt); p.mpT = G.t; if ((!jump && this.spearT > SPEAR.least) || p.mp <= 0) { this.spear = 0; this.spearOut = p.mp <= 0 || this.spearOut; say('spear_end', p.pos, 0.6); } }
      if (this.spear && wl <= 0.1) { const c = Math.cos(cp); wx = -Math.sin(cy) * c; wy = Math.sin(cp); wz = -Math.cos(cy) * c; wl = 1; }   /* (let go of the stick and it still goes where you look) */
    }
    const up = jump && !this.spear, fast = !this.spear && ctl && I.down('sprint') && wl > 0.1;

    /* the body comes round to it, no faster than a body does in water, and takes up a turn and lets go of it softly (`ry`, `rp`) */
    if (G.waterfight) { if (gripped) G.waterfight.end(); else G.waterfight.asked(p, dt, ctl, mv, has, true); }   /* a thrust, a kick away, a cast, a drink (Session 3920); held by hands, the same button is only the breaking free (world/foggrab.js) */
    let ry = 0, rp; const turned = wl > 0.1 && this.plunging < 0.05;
    if (turned) {
      let wantP = clamp(Math.asin(clamp(wy / wl, -1, 1)), -1.35, 1.35); if (this.spear && wantP > 0.2 && p.pos.y > top + D.top - LEAP.from && this.sky(p)) wantP = Math.max(wantP, LEAP.bend);
      const q = this.spear ? this.spearT < 0.25 ? 3.4 : SPEAR.turn : D.turn, t = this.spear ? this.spearT < 0.25 ? 3.4 : 1.6 : D.tilt; ry = Math.hypot(wx, wz) > 0.05 ? clamp(angDelta(p.yaw, Math.atan2(-wx, -wz)) * 3.2, -q, q) : 0; rp = clamp((wantP - this.pitch) * 3.2, -t, t);
    } else rp = this.spear ? 0 : ((up && !down ? 0.9 : down && !up ? -0.7 : this.plunging > 0.05 ? -1.25 : 0) - this.pitch) * (up || down ? 2.4 : 1.3);
    const aim = G.waterfight ? G.waterfight.steer(p) : null; if (aim) [ry, rp] = aim;
    this.ry = damp(this.ry, ry, aim ? 20 : 9, dt); this.rp = damp(this.rp, rp, aim ? 20 : 9, dt); p.yaw += this.ry * dt; this.pitch = clamp(this.pitch + this.rp * dt, -1.4, 1.4);
    const cP = Math.cos(this.pitch), H = this.head.set(-Math.sin(p.yaw) * cP, Math.sin(this.pitch), -Math.cos(p.yaw) * cP);

    /* the stroke: the arms' pull and the legs' kick drive it, and between them it glides */
    const go = this.spear || this.plunging > 0.05 ? 0 : wl, per = lerp(D.stroke, D.quick, L.fast); this.ph = (this.ph + dt / per * (go > 0.1 ? 1 : 0)) % 1; if (go <= 0.1 && this.ph > 0.02) this.ph = Math.min(1, this.ph + dt / per) % 1;
    const beat = (a, b) => (this.ph > a && this.ph < b ? Math.sin((this.ph - a) / (b - a) * Math.PI) : 0), push = 1.9 * beat(0.14, 0.5) + 1.9 * beat(0.82, 1), pace = fast ? D.fast : D.speed;
    if (go > 0.1) { const was = this.lastPh || 0; if ((was < 0.16 && this.ph >= 0.16) || (was < 0.84 && this.ph >= 0.84)) say('stroke_under', p.pos, fast ? 0.7 : 0.45); } this.lastPh = this.ph;
    const face = wl > 0.1 ? sat(0.35 + 0.65 * (H.x * wx + H.y * wy + H.z * wz) / wl) : 0;   /* turned away from where it is wanted, it does not drive */
    const drive = go * pace * D.drag * (0.42 + push) * (aim ? 0.3 : 1) * face;
    if (this.spear && gripped) { const q = SPEAR.speed * Math.max(0.3, 1 - 0.13 * gripped); v.x = damp(v.x, 0, 4, dt); v.y = damp(v.y, q, 5, dt); v.z = damp(v.z, 0, 4, dt); }
    else if (gripped) { v.x = damp(v.x, 0, 1.4, dt); v.z = damp(v.z, 0, 1.4, dt); v.y = damp(v.y, -this.hold.sink[gripped] * (0.8 + 0.3 * Math.sin(this.t * 3.6)), 2.2, dt); }
    else if (this.spear) { v.x = damp(v.x, H.x * SPEAR.speed, SPEAR.gather, dt); v.y = damp(v.y, H.y * SPEAR.speed, SPEAR.gather, dt); v.z = damp(v.z, H.z * SPEAR.speed, SPEAR.gather, dt); }
    else {
      const sp0 = v.x * H.x + v.y * H.y + v.z * H.z, k = Math.exp(-(D.drag + (Math.abs(sp0) > 5 ? 1.4 : 0)) * dt), ks = Math.exp(-(go > 0.1 ? D.side : D.drag * 1.25) * dt), n = sp0 * k + drive * dt;
      const sx = v.x - H.x * sp0, sy = v.y - H.y * sp0, sz = v.z - H.z * sp0; v.x = H.x * n + sx * ks; v.y = H.y * n + sy * ks; v.z = H.z * n + sz * ks;
      if (this.plunging > 0) { v.y *= Math.exp(-(D.sink - D.drag) * dt); this.plunging = Math.max(0, this.plunging - dt / 1.1); if (v.y > -0.7) this.plunging = 0; }
      if (up !== down) { const to = up ? D.rise : -D.rise; if (up ? v.y < to : v.y > to) v.y = damp(v.y, to, 1.9, dt); } else if (this.drift && !this.plunging) v.y = damp(v.y, 1.9, 1.1, dt);
    }
    /* moved a quarter of a metre at a time, so that nothing thin is ever gone through */
    const sp = v.length(), n = Math.max(1, Math.ceil(sp * dt / 0.22)), c = _c.set(p.pos.x, p.pos.y + D.mid, p.pos.z); let hit = false;
    for (let i = 0; i < n; i++) {
      c.addScaledVector(v, dt / n); if (keepOut(z, c, D.r, v)) hit = true;
      /* and the head and the hands before it, as the body lies */
      const f = 0.55 * (1 - 0.6 * L.hang); _n.copy(c).addScaledVector(H, f); const hx = _n.x, hy = _n.y, hz = _n.z; if (keepOut(z, _n, 0.27, v)) { c.x += _n.x - hx; c.y += _n.y - hy; c.z += _n.z - hz; hit = true; }
    }
    if (hit && this.spear && sp - v.length() > 5) { this.spear = 0; this.spearOut = true; G.cam.shake(0.35); say('body_land', p.pos, 0.6); }
    c.x = clamp(c.x, -1016, 1016); c.z = clamp(c.z, -1016, 1016); const lid = this.top(_n.set(c.x, c.y - D.mid, c.z)) + D.top + D.mid + 0.1, high = c.y > lid; if (high) c.y = lid;
    p.pos.set(c.x, c.y - D.mid, c.z); this.deepest = Math.min(this.deepest, p.pos.y);

    /* the look of it */
    L.ph = this.ph; L.k = damp(L.k, go > 0.1 ? 1 : 0, 5, dt); L.fast = damp(L.fast, fast ? 1 : 0, 4, dt); L.spear = damp(L.spear, this.spear ? 1 : 0, 10, dt); L.up = damp(L.up, (up ? 1 : 0) - (down ? 1 : 0), 4, dt);
    L.hang = damp(L.hang, go > 0.1 || this.spear || this.plunging > 0.05 ? 0 : clamp(1 - (sp - 0.6) / 2.2, 0, 1), 2.6, dt); if (gripped && !this.spear) { this.plunging = 0; this.pitch = damp(this.pitch, 0, 3, dt); L.hang = damp(L.hang, 1, 7, dt); L.up = damp(L.up, 1, 6, dt); } /* (held: upright, and fighting for the top of it) */ L.pitch = this.pitch; L.arch = damp(L.arch, 0, 5, dt);

    /* breath, and what it is to have none */
    if (!this.spear) this.breath = Math.max(0, this.breath - dt * (gripped ? D.held * (this.hold.burn ? this.hold.burn() : 1) : fast ? D.burn : 1) * (p.warm > 0 ? 0.75 : 1));
    if (this.breath <= 0 && !p.dead) {
      this.gulp += dt; p.hp -= (gripped ? D.pressed : D.hurt) * dt; if (this.gulp > 1.1) { this.gulp = 0; say('gulp', p.pos, 1); G.cam.shake(0.2); G.emit('playerHurt'); Under.burst(p, 14); }
      if (p.hp <= 0) { p.hp = 0; p.drowned = true; p.onDie(p, 0, 0); return; }
    }
    /* and out at the top: the head breaks it, unless you are still going down */
    if (this.spear) { if (p.pos.y >= top + D.top - 0.06 && v.y > LEAP.need && this.sky(p)) this.leap(p); else if (high) v.y = Math.min(v.y, 0); if (p.mode !== 'dive' || !high || this.sky(p)) return; }   /* (thrown along just under the top you stay under it, but in a cave's pool you come up as ever) */
    if (p.pos.y >= this.top(p.pos) + D.top - 0.06 && v.y > -0.2 && this.t > 0.35 && !down && !gripped) this.surface(p);
  },
  /* one who has died under it goes slowly down to the bed */
  settle(p, dt) { const v = p.vel; v.x = damp(v.x, 0, 1, dt); v.z = damp(v.z, 0, 1, dt); v.y = damp(v.y, -0.5, 1.2, dt); _c.set(p.pos.x + v.x * dt, p.pos.y + DIVE.mid + v.y * dt, p.pos.z + v.z * dt); keepOut(Zones[p.zone], _c, 0.4, v); p.pos.set(_c.x, _c.y - DIVE.mid, _c.z); p.grounded = false; p.wet = 0; p.airT = 0; },
  /* what the animator is told (actors/underwater-pose.js). In the leap the body lies along its way, over the top and down, bent like a bow */
  pose(p, s, dt) {
    if (p.breach) { if (s.mode !== 'air' || p.act) return; const L = this.look, v = p.vel, w = Math.atan2(v.y, Math.max(3, Math.hypot(v.x, v.z))), c = Math.cos(L.pitch = damp(L.pitch, clamp(w, -1.3, 1.3), 14, dt)); L.arch = damp(L.arch, 1 - 0.6 * sat(Math.abs(v.y) / 14), 7, dt); L.spear = damp(L.spear, 1, 10, dt); L.hang = damp(L.hang, 0, 8, dt); L.up = L.fast = 0; this.head.set(-Math.sin(p.yaw) * c, Math.sin(L.pitch), -Math.cos(p.yaw) * c); }
    s.mode = 'under'; s.under = this.look;
  },

  /* The camera under water (Cam.update). It is on the side of the water's top that your head is on, a hand's breadth from
     it at the least, and when that changes it crosses in a fifth of a second and never rests with the water across it */
  eye(cam, p, dt) {
    const under = this.under, y = cam.pos.y, top = under ? this.top(cam.pos) || this.top(p.pos) : 0, to = under ? Math.min(y, top - 0.32) : Math.max(y, Land.waterAt(cam.pos.x, cam.pos.z, y) + 0.2);
    if (under !== this.wasUnder && this.camY !== null) this.off = clamp(this.camY - to, -3, 3); this.wasUnder = under;
    this.off *= Math.exp(-11 * dt); if (Math.abs(this.off) < 0.05) this.off = 0; cam.pos.y = to + this.off; if (this.off && Math.abs(cam.pos.y - top) < 0.12 && Math.sign(this.off) === (under ? 1 : -1)) { cam.pos.y = top + (under ? -0.32 : 0.2); this.off = 0; }
    /* and never in the rock: the arm starts from beside the head, and in a narrow way that is in the wall. From the body, which is
       always clear of it, the eye goes only as far as the rock lets it */
    const rock = Zones[p.zone].rock; if (rock && Math.hypot(cam.pos.x - AT.x, cam.pos.z - AT.z) < 40) {
      const x = p.pos.x, y0 = p.pos.y + (under ? DIVE.mid : 1.45), z = p.pos.z, dx = cam.pos.x - x, dy = cam.pos.y - y0, dz = cam.pos.z - z, l = Math.hypot(dx, dy, dz), n = Math.ceil(l / 0.12); let k = 1;
      for (let i = 1; i <= n; i++) if (rock.at(x + dx * i / n, y0 + dy * i / n, z + dz * i / n) < 0.2) { k = Math.max(0.05, (i - 1.5) / n); break; }
      if (k < 1) { cam.pos.set(x + dx * k, y0 + dy * k, z + dz * k); if (l * k < 0.8) { p.unseen(true); cam.close = true; } }
    }
    this.camY = cam.pos.y; return true;
  },

  // ---- on, off, and a frame of what is not a rule
  /* asked as a telling begins (game/play.js, `apply`), before anyone is stood anywhere */
  wrecked: () => wreck(),
  sync() {
    const F = S.w.flags || {}, f = F.dive, on = !!f || (!!F.sea && G.zone === 'sea') || wreck() /* and about your own wreck off Portclare (Session 4059) */ /* the open sea is dived in by anybody: the vale's water and the coasts' are not (world/fogdeep.js; Session 3904) */; if (!on && !this.site) return;
    const sea = on && S.w.flags.sea;   /* (at sea the place to dive is the sea's own: the drowned town. The test's rock stands in the vale; Session 3818) */
    if (on && !sea && !this.rock) this.rock = buildSite(); if (this.rock && this.site !== this.rock) this.rock.set(false); if (on) { this.site = sea ? AFAR : this.rock; Under.build(this); bar(); }
    this.site.set(on); G.diving = on ? this : null; this.magic = f === 'magic'; this.breath = DIVE.breath; this.spear = 0; this.wasUnder = false; this.camY = null; this.off = 0; if (G.player) G.player.drowned = false; if (!on) { Under.off(); if (barEl) barEl.style.display = 'none'; }
  },
  frame(dt, real) {
    const p = G.player, D = DIVE, deep = this.under; this.site.tick(dt);
    const q = this.breath / D.breath, low = deep ? sat(1 - q / D.last) : 0; this.low = low;
    if (barEl) { const show = deep && !p.dead; if (barOn !== show) { barOn = show; barEl.style.display = show ? '' : 'none'; } if (show) { barFill.style.width = (q * 100).toFixed(1) + '%'; barEl.classList.toggle('low', q < D.last); } }
    Under.frame(dt, this, p);
    if (G.sound && deep && !p.dead) {
      const sp = p.vel.length(); G.sound.hold('deep', 0.55 + 0.45 * sat(-p.pos.y / 14), sat(sp / 6)); if (this.spear) G.sound.hold('spear', 1, sat(this.spearT));
      /* the heart in the ears: slow and far off while there is breath, near and quick as it goes */
      this.heart = (this.heart || 0) - dt; if (this.heart <= 0) { this.heart = lerp(1.15, 0.52, low); say('heart_under', null, 0.18 + 0.82 * low); this.pulse = 1; }
    }
    this.pulse = Math.max(0, (this.pulse || 0) - dt * 2.6);
  },
};
G.Diving = Diving;   /* (for the open sea's own: world/fogdeep.js) */
/* a site that is not there */
/* your own ship lies off Portclare, and what was in her on the sand beside her: the one place on that coast where anybody dives */
const wreck = () => G.zone === 'coast' && !!G.hull && !!G.hull.sink.wreck && !!G.sail && G.sail.on;
const AFAR = { floor: { ship: 0 }, set() {}, tick() {} };
/* the bar: with the others, under them, there only while you are under */
let barEl = null, barFill = null, barOn = null;
function bar() { const v = document.querySelector('.vitals'); if (!v || barEl) return; barEl = document.createElement('div'); barEl.className = 'bar br'; barEl.style.display = 'none'; barFill = document.createElement('i'); barFill.className = 'fill'; barEl.appendChild(barFill); v.appendChild(barEl); }
/* breath for one the links stand under the water already */
export function startUnder(at) { const p = G.player, d = Diving; p.pos.set(at.x, at.y - DIVE.mid, at.z); p.vel.set(0, 0, 0); d.enter(p, 0); d.t = 1; d.pitch = 0; d.look.hang = 1; p.yaw = G.cam.yaw = at.yaw; G.cam.pitch = 0.02; G.cam.init = false; d.wasUnder = true; d.camY = null; }
export { within };
