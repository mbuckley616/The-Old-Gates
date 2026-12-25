/* global THREE */
// The caves gone dark (Session 3488). Michael, 23 Dec 2026, of the troll's lair: "the cave should be VERY dark without a
// torch"; and he approved what Session 3464 made of it: dark by the place and lit by one fire, so that whoever stands in
// it is dark too. The game's other caves were still lit as their hillsides are, with their rock painted dimmer and the
// one who walked in as bright as at noon. This gives each of them its dark, in its own way:
//
//   the wolves' den and the boars' hollow   no fire: the day comes in at the mouth and fails along the way in, and the
//                                           back is all but black. What lives there is a shape, and two eyes.
//   the caves behind the two falls          lit green through the falling water at the mouth, and moving as it moves;
//                                           dim beyond; the vale's has the crack in its roof over the beach besides.
//   the barrow                              what a tomb has: the day down its passage from the door, and nothing else.
//
// Each is a volume or two given to render/gloom.js, fitted between the cave's roof and the rock drawn over it and
// deepening from its mouth: the den and the hollow in their own shape (`gloomMap`), the others, which lie under a
// cliff or a mound, as boxes (`gloomVolume`). A light that is not a fire (the water's green, the crack's day) is a row of
// `GLOWS`: game/play.js lights them with the world's fires, and nothing burns there, is heard or shows a sneak up.
// None of it is a rule of play: nothing is saved, no enemy knows of it. The Deepwood's wolf den was not gone into
// then; it has an inside since Session 3522 (world/woodden.js) and its dark is here with the rest. Every number is a first guess.
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { gloomVolume, gloomMap, gloomAt } from '../render/gloom.js';
import { U } from '../render/shared.js';
import { denLine, BARROW, barrowAt } from './layout.js';
import { hollowLine } from './hollow.js';
import { VCAVE } from './valecave.js';
import { CAVE } from './fallscave.js';
import { woodLine } from './woodden.js';
import { darkRath } from './rath.js';

/* how much of the day is put out at a cave's deepest: by day a little is left, which is all there is to see a den's back
   by; by night none */
const dayK = () => 1 - U.uNight.value;
const deep = (d) => () => d + (1 - d) * U.uNight.value;
const DEN_DARK = 0.955, WET_DARK = 0.93, TOMB_DARK = 0.965;

/* lights that are not fires: { zone, x, y, z, r, color: [r, g, b], reach, glow: true, dark: 1 } (game/play.js) */
export const GLOWS = [];
const glow = (zone, x, y, z, o) => { const g = { zone, x, y, z, glow: true, dark: 1, reach: 16, ...o }; Object.defineProperties(g, Object.getOwnPropertyDescriptors(o)); GLOWS.push(g); return g; };

/* the day that finds its way in past a mouth: a pale light some metres down the way in, too far in to reach the ground
   outside, so that the way out shows as a lit shape from the dark beyond it. Out by night */
const DAYLIT = (r, reach) => ({ reach, r, get color() { const k = dayK(); return [0.78 * k, 0.86 * k, 1.0 * k]; } });
/* a cave swept along its middle line (`L`: x, z, the way in, half width, height, distance in), as the den and the
   hollow are: its dark in its own shape (render/gloom.js, `gloomMap`). At a place of the plan the dark reaches as high
   as the roof does there, an arch a little wider than the cave's own, over the land, which is its floor. Not before the
   mouth's plane, and a stride past the last ring, where the back wall is. The rock drawn over the cave lies a metre and
   more over this everywhere, so none of its outside is in the dark */
function swept(zone, L, o) {
  const H = Land.heightAt, pad = 0.8, m = [L[0].x, L[0].z], E = L[L.length - 1];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of L) { x0 = Math.min(x0, q.x - q.w); x1 = Math.max(x1, q.x + q.w); z0 = Math.min(z0, q.z - q.w); z1 = Math.max(z1, q.z + q.w); }
  const e = pad + 1.5;
  return gloomMap({ zone, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + e, hz: (z1 - z0) / 2 + e, dark: o.dark, mouth: m, ramp: o.ramp }, (x, z) => {
    if ((x - m[0]) * L[0].tx + (z - m[1]) * L[0].tz < -0.25 || (x - E.x) * E.tx + (z - E.z) * E.tz > 1.4) return null;
    let q = null, bd = 1e9, at = 0; for (const c of L) { const d = Math.hypot(x - c.x, z - c.z), k = d / (c.w + pad); if (k < bd) { bd = k; q = c; at = d; } }
    if (bd >= 1) return null;
    /* the roof's own arch (world/build.js, `den`: a point of a ring), two hands wider, for the lumps of the walls, and
       no higher: the den's hump is thin over its chamber where its lumps dip, and an arch a hand higher came out
       through it as black patches on the grass. Lower, and the walls' lumps stood lit inside. The roof itself looks
       down, and what looks down is dark to two metres over this (render/gloom.js, ROOF) */
    return H(x, z) + q.h * Math.sqrt(1 - Math.pow(Math.min(1, at / (q.w + 0.4)), 4.76)) + 0.05;
  });
}

/* ---- the vale's four: called once, as the vale is built (world/build.js) */
export function darkVale() {
  const zone = 'vale';
  darkRath({ gloomVolume, glow, deep, DAYLIT });   /* the ring fort's souterrain: a passage and a chamber under the green (world/rath.js; Session 3551) */
  { /* the wolves' den: eight metres of passage and the chamber, the hump's rock a metre and a half over both. The day is
       gone by the chamber's door */
    const L = denLine(), dark = deep(DEN_DARK), ramp = [0.3, 9.5];
    swept(zone, L, { dark, ramp });
    const q = L.find((c) => c.s >= 4.5); glow(zone, q.x, Land.heightAt(q.x, q.z) + 1.1, q.z, DAYLIT(0.15, 8.5));
  }
  { /* the boars' hollow: the way in, which climbs, and the chamber round the bend. The day reaches the bend and no further */
    const L = hollowLine(), dark = deep(DEN_DARK), ramp = [0.6, 12];
    swept(zone, L, { dark, ramp });
    const q = L.find((c) => c.s >= 10); glow(zone, q.x, Land.heightAt(q.x, q.z) + 1.2, q.z, DAYLIT(0.4, 12));
  }
  { /* the cave behind the falls: the flooded hallway north under the cliff, and the beach's chamber east of its end. Its
       rock lies under a cliff, so the tops need no care. The water's green stands in the mouth, and the crack's day on the
       beach: both are the day's, and are out by night */
    const C = VCAVE, l = C.line, m = [l[0][0], l[0][1]], dark = deep(0.86) /* a long swim with no light of its own between the mouth and the crack: more of the day is left in it, so the way on shows */, ramp = [0.5, 11];
    gloomVolume({ zone, x: -140.6, z: (m[1] + 0.3 - 446) / 2, hx: 3.6, hz: (m[1] + 0.3 + 446) / 2, top: 3.9, dark, mouth: m, ramp });
    gloomVolume({ zone, x: -133, z: -446.4, hx: 9.2, hz: 6.4, top: 6.6, dark, mouth: m, ramp });
    const wave = () => { const t = U.uTime.value; return 0.72 + 0.16 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1) + 0.12 * Math.sin(t * 5.1 + 2); };
    glow(zone, m[0] - 0.2, 0.6, m[1] - 4.5, { reach: 22, get r() { return 0.4 * wave(); }, get color() { const k = dayK(); return [0.46 * k, 1.0 * k, 0.72 * k]; } });
    /* the crack: over the beach, four and a half metres short of the cave's end */
    const cx = (l[8][0] + l[9][0]) / 2, cz = (l[8][1] + l[9][1]) / 2;
    glow(zone, cx, 2.3, cz, { reach: 19, r: 0.27, get color() { const k = dayK(); return [0.92 * k, 0.95 * k, 1.0 * k]; } });
  }
  { /* the barrow: the passage from the door and the chamber at its end, under the mound's turf. Its frame is turned a
       quarter, so along the passage is west in the world */
    const P = BARROW, T0 = P.splay, dz = -P.face * Math.cos(T0), W = barrowAt, H = Land.heightAt;
    let gy = -1e9; for (let lz = dz - 0.6; lz <= P.room.z1 + 0.8; lz += 0.5) for (let lx = -P.room.hw - 0.8; lx <= P.room.hw + 0.8; lx += 0.5) gy = Math.max(gy, H(...W(lx, lz)));   /* the floor's level, as world/barrow.js finds it */
    const box = (lx0, lx1, lz0, lz1) => { const a = W(lx0, lz0), b = W(lx1, lz1); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, hx: Math.abs(a[0] - b[0]) / 2, hz: Math.abs(a[1] - b[1]) / 2 }; };
    const m = W(0, dz), dark = deep(TOMB_DARK), ramp = [0.2, 8.2];
    gloomVolume({ zone, ...box(-P.pass.hw - 0.75, P.pass.hw + 0.75, dz + 0.1, P.room.z0), top: gy + P.pass.h + 0.75, dark, mouth: m, ramp });
    gloomVolume({ zone, ...box(-P.room.hw - 0.75, P.room.hw + 0.75, P.room.z0, P.room.z1 + 0.75), top: gy + P.room.h + 0.8, dark, mouth: m, ramp });
  }
}

/* ---- the Deepwood's: the cave behind the scarp falls. Called as the region is built (world/deepwood.js) */
export function darkDeepwood(zone) {
  const C = CAVE, l = C.line, m = [l[0][0], l[0][1]], dark = deep(WET_DARK), ramp = [0.4, 8];
  gloomVolume({ zone, x: m[0] - 0.2, z: (m[1] + 0.2 - 35.6) / 2, hx: 2.7, hz: (m[1] + 0.2 + 35.6) / 2, top: C.top + 0.4, dark, mouth: m, ramp });
  gloomVolume({ zone, x: 245.2, z: -33.8, hx: 5.4, hz: 3.1, top: C.top + 0.4, dark, mouth: m, ramp });
  const wave = () => { const t = U.uTime.value; return 0.72 + 0.16 * Math.sin(t * 2.1 + 1) * Math.sin(t * 0.8) + 0.12 * Math.sin(t * 4.7); };
  glow(zone, m[0] - 0.2, C.dry + 0.9, m[1] - 3.2, { reach: 15, get r() { return 0.5 * wave(); }, get color() { const k = dayK(); return [0.46 * k, 1.0 * k, 0.72 * k]; } });
  { /* the wolves' den (world/woodden.js; Session 3522): the day comes a little way down the squeeze and is a grey shape in
       the first chamber's door; the second chamber, round the bend, has none of it */
    const L = woodLine(), q = L.find((c2) => c2.s >= 3.2);
    swept(zone, L, { dark: deep(0.965), ramp: [0.2, 7.5] });
    glow(zone, q.x, Land.heightAt(q.x, q.z) + 1.0, q.z, DAYLIT(0.13, 8));
  }
}

/* ---- eyes. A beast in the dark is a shape against whatever light there is, and two eyes that catch it: a wolf's pale
   green, a boar's dull amber. Drawn only on one that stands in a dark place, on its head's bone, and only while it
   lives; a wolf in the open is as it was */
const SHINE = { wolf: { at: [0.05, 0.047, -0.152], r: 0.02, c: [0.62, 1.0, 0.5] }, boar: { at: [0.076, 0.062, -0.166], r: 0.02, c: [1.0, 0.62, 0.2] } };
let eyeG = null;
function shine(f) {
  const s = SHINE[f.kind], head = f.rig && f.rig.bones && f.rig.bones.head; if (!s || !head) return (f.rig.shine = false);
  eyeG = eyeG || new THREE.SphereGeometry(1, 6, 4);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false }), g = new THREE.Group();
  for (const sx of [1, -1]) { const e = new THREE.Mesh(eyeG, mat); e.position.set(s.at[0] * sx, s.at[1], s.at[2]); e.scale.setScalar(s.r); e.frustumCulled = false; g.add(e); }
  g.userData.mat = mat; g.userData.c = s.c; head.add(g); return (f.rig.shine = g);
}
export const CaveDark = {
  update() {
    if (!G.started || !G.foes) return;
    const near = G.gloomNear;
    for (const f of G.foes) {
      const r = f.rig; if (!r || r.shine === false || (!r.shine && !near)) continue;
      const g = near && !f.dead && f.zone === G.zone ? gloomAt(f.zone, f.pos.x, f.pos.y + 0.5, f.pos.z) : 0;
      if (g < 0.35) { if (r.shine) r.shine.visible = false; continue; }
      const e = r.shine || shine(f); if (!e) continue;
      const k = 2.4 * Math.min(1, (g - 0.35) / 0.4) * (f.asleep ? f.stir || 0 : 1) /* one asleep in its den has its eyes shut until something stirs it (world/woodden.js; Session 3522) */, c = e.userData.c; e.visible = true; e.userData.mat.color.setRGB(c[0] * k, c[1] * k, c[2] * k);
    }
  },
};
