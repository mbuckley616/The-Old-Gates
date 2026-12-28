/* global THREE */
// A statue of Aldred (Session 3526). Michael, 24 Dec 2026: "do we have anything in the lore or planned in any way to
// have a statue dedicated to Aldred (as a historical figure) anywhere in the game? I feel like inside of Ironhaven or
// something like that could make a lot of sense & would be neat." And of how it should look: "he should look quite
// heroic / stoic - long flowy hair, muscles, a sword thrust into the air, etc. Make him look like a Greek God in a
// really ornate and decorated statue made of marble or polished stone."
//
// Who it is of (docs/lore_canon.md, "The villain"): a legend two and a half centuries old, remembered warmly. He
// healed three children in Ashenmoor and asked no coin; he went deeper into the gates than anyone. Nobody alive joins
// that name to Varek. The city that raised this loved him and carved the hero of its stories, not the man: a young
// man in his prime, twice a man's height and more, bare-chested, a sword thrust up. He is unlike Varek in every way
// but one, kept for a sharp eye (his word: "I like the one sharp feature"): THE MARKS AT THE WRIST. Varek is Old
// Blood, and the Old Blood carry from childhood "pale raised lines under the skin, branching like veins, at the
// wrist, the back of the hand" (canon, Part III). He keeps his under a cuff and under the hand he lays over it, and
// turns the wrist up to read them when he is alone. On this man's left hand, the one held open, the sculptor carved
// them where they were, on the inside of the wrist: the same strokes in the same order as on Varek's own
// (`MARKS`, world/aldredfigure.js, from `bareWrist` of actors/varek.js). It is the one thing a man keeps for two
// hundred and fifty years: the Varek a player meets is bald, gaunt and grey (Michael chose the concept-art body, 23
// Dec 2026), so hair, eyes and bearing have nothing left to match, and the marks are on both of his bodies. Other
// Old Blood have marks too, which is what keeps it a clue: it is the pattern that is his. The hair matches nobody.
//
// Ironhaven, where it will stand, is not built. Until it is, the statue stands nowhere in the world but on its
// jump-in (`aldred-statue`, game/jumps.js), in a small court of its own on a quiet rise in the vale's south-west, as
// the fights that stand on their jump-ins do: the world flag `aldred-statue` raises it and nothing else does.
//
// For whoever builds the city:
//   import { buildAldredStatue } from './aldredstatue.js';
//   const st = buildAldredStatue({ x, z, yaw, y, zone: 'ironhaven', home: group, court: false, size: 15 });
// `x`, `z`: the middle of its plinth. `yaw`: the way he faces, as a body's is. `y`: the ground it stands on (left
// out, the highest land under its court). `home`: what its meshes are added to. `court: false` leaves out the paving
// and its steps, for a square that has its own. `size`: its height in metres from the ground to the sword's point
// (13.3 as modelled; 15, a 6 m plinth and a 9 m man with his sword, is what Ironhaven's plan draws, and what the
// jump-in shows). It returns `{ group, top, show(on), dispose() }`; `show(false)` takes its solids out of the zone
// with it. What it costs, against the plan's 40,000: about 49,000 triangles near to in two draws (the figure 45,000,
// the plinth 3,500; over the 40,000 by the hair and the hands), 11,000 from forty-five metres off (the figure 7,800), one texture of 1024 squared, and a third
// of a second to carve when it is first built. `CUT` in the figure's file is where triangles are traded for
// carving, part by part.
//
// The name on the plinth's front is the only writing on it. Any other words are Michael's.
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { drain } from '../core/util.js';
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { lambert, RIM } from '../render/shared.js';
import { buildFigure, figureAhead, figureMade, GRIP } from './aldredfigure.js';

/* where it stands on its jump-in, how high its court lies, and which way he faces: south and a little east, so that
   the morning is on him and one who looks at him looks north, where the hills are low and he stands against the sky */
import { STATUE_AT } from './aldred-at.js'; export { STATUE_AT };   /* (a file of its own: Session 3669) */
/* the figure's scale (a man of 1.86 m becomes 5.6), the plinth's top over the court, and how far the figure is set
   over so that what touches the ground (two feet, a stone, the mantle's foot) sits in the middle of it */
/* how tall it was modelled, from the ground to the sword's point; `size` asks for another height (the plan of Ironhaven
   draws it at 15 m, and the jump-in shows it so) */
export const TALL = 13.3;
export const FIG = { scale: 3, y: 4.1, dx: 0.3, dz: -0.05, far: 42 };
const MARBLE = 0, GILT = 1;

// ---- the stone: white marble with grey veins and a slight polish, two centuries of weather low down, gold leaf
// where `aMat` or the carving's own sheet says so
function stoneMaterial(relief, baseY) {
  return lambert({ vertexColors: true }, {
    key: 'aldred', uniforms: { uRelief: { value: relief }, uBaseY: baseY },
    vpars: 'attribute float aMat; attribute vec2 aUV; varying float vMat; varying vec2 vUV; varying vec3 vWN;',
    vnormal: 'vMat = aMat; vUV = aUV; vWN = normalize(mat3(modelMatrix) * normal);',
    fpars: `#define RIM_K 0.34
      varying float vMat; varying vec2 vUV; varying vec3 vWN; uniform sampler2D uRelief; uniform sampler2D noiseTex; uniform float uBaseY; uniform float uNight; float aSpec; vec3 aSpecCol;`,
    fcolor: /* glsl */`{
      vec3 wp = vWPos; vec3 nn = normalize(vWN); float ao = diffuseColor.g;
      vec4 rl = vec4(0.5, 0.5, 1.0, 0.0); if (vUV.x >= 0.0) rl = texture2D(uRelief, vUV);
      ao *= rl.b;
      vec2 q = wp.xy * 0.07 + wp.zz * vec2(0.05, 0.031);
      float w1 = texture2D(noiseTex, q * 0.6).r, w2 = texture2D(noiseTex, q * 1.7 + w1 * 0.3).g, w3 = texture2D(noiseTex, wp.xz * 0.9 + wp.y * 0.6).b;
      float vein = 1.0 - smoothstep(0.0, 0.05, abs(w2 - 0.5 + (w1 - 0.5) * 0.5));
      float vein2 = 1.0 - smoothstep(0.0, 0.03, abs(texture2D(noiseTex, q * 4.3 + w2 * 0.2).r - 0.5));
      vec3 stone = vec3(0.56, 0.548, 0.52) * (0.92 + 0.12 * w1);
      stone = mix(stone, vec3(0.56, 0.51, 0.42), smoothstep(0.5, 0.9, w1) * 0.22);
      stone = mix(stone, vec3(0.25, 0.265, 0.3), vein * 0.36 + vein2 * 0.14);
      /* what is shut in holds the dirt; rain has run down the faces; lichen and a little moss low down and on what
         faces up */
      float h = wp.y - uBaseY, low = 1.0 - smoothstep(0.0, 3.0, h), up = smoothstep(0.2, 0.9, nn.y);
      stone = mix(stone, stone * vec3(0.6, 0.56, 0.46), (1.0 - ao) * 0.8);
      float streak = texture2D(noiseTex, vec2(dot(wp.xz, vec2(0.7, 0.5)) * 0.55, wp.y * 0.03)).r;
      stone *= 1.0 - 0.16 * smoothstep(0.45, 0.8, streak) * (1.0 - up) * (0.4 + 0.6 * low);
      float lich = smoothstep(0.66, 0.8, texture2D(noiseTex, wp.xz * 0.37 + wp.y * 0.41).b + low * 0.24 + up * 0.1 - 0.1) * (0.07 + 0.93 * low) * (0.5 + 0.5 * w3);
      stone = mix(stone, mix(vec3(0.27, 0.3, 0.19), vec3(0.42, 0.34, 0.13), smoothstep(0.42, 0.7, w2)), lich * 0.5);
      float moss = low * low * smoothstep(0.52, 0.72, w1 + up * 0.25 - 0.1) * (0.3 + 0.7 * up);
      stone = mix(stone, vec3(0.08, 0.12, 0.04), moss * 0.6);
      aSpec = 0.2 * (1.0 - lich) * (1.0 - moss); aSpecCol = vec3(1.0);
      float gold = max(step(0.5, vMat), rl.a);
      stone = mix(stone, vec3(0.7, 0.46, 0.12) * (0.78 + 0.3 * w3), gold); aSpec = mix(aSpec, 1.3, gold); aSpecCol = mix(aSpecCol, vec3(1.0, 0.76, 0.34), gold);
      diffuseColor.rgb = stone * ao;
    }`,
    fnormal: /* glsl */`if (vUV.x >= 0.0) { vec4 r_ = texture2D(uRelief, vUV); vec3 Nw = normalize(vWN), Tw = normalize(cross(vec3(0.0, 1.0, 0.0), Nw));
      vec3 pn = normalize(Nw - (Tw * (r_.r * 2.0 - 1.0) + vec3(0.0, 1.0, 0.0) * (r_.g * 2.0 - 1.0)) * 3.0); normal = normalize((viewMatrix * vec4(pn, 0.0)).xyz); }`,
    flight: /* glsl */`{ vec3 Vv = normalize(vViewPosition), Lv = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
      float sp_ = pow(max(dot(normal, normalize(Vv + Lv)), 0.0), 36.0) * smoothstep(0.0, 0.2, dot(normal, Lv));
      outgoingLight += uSunColor * aSpecCol * sp_ * aSpec * (1.0 - uNight) * (1.0 - 0.8 * uCloud) * (1.0 - gloomAt(vWPos, 0.0)); }` + RIM,
  });
}

// ---- the carving's sheet: four panels, the name, and a wreath, drawn as heights and turned into slopes
const SHEET = 1024, CELL = [512, 304], BAND = [1024, 154];
const PANEL_UV = [[0, 0], [512, 0], [0, 304], [512, 304]].map(([x, y]) => [x / SHEET, y / SHEET, CELL[0] / SHEET, CELL[1] / SHEET]);
const NAME_UV = [0, 608 / SHEET, BAND[0] / SHEET, BAND[1] / SHEET], WREATH_UV = [0, 762 / SHEET, BAND[0] / SHEET, BAND[1] / SHEET];
function* reliefSheet() {
  const cv = document.createElement('canvas'); cv.width = cv.height = SHEET; const x = cv.getContext('2d', { willReadFrequently: true });
  const gv = document.createElement('canvas'); gv.width = gv.height = SHEET; const gx = gv.getContext('2d', { willReadFrequently: true });
  const GROUND = 46, g = (h) => `rgb(${h},${h},${h})`;
  x.fillStyle = g(GROUND); x.fillRect(0, 0, SHEET, SHEET); gx.fillStyle = '#000'; gx.fillRect(0, 0, SHEET, SHEET);
  x.lineCap = x.lineJoin = 'round';
  /* raised shapes take the higher of what is there and themselves; a groove is cut over everything */
  const up = () => { x.globalCompositeOperation = 'lighten'; }, cut = () => { x.globalCompositeOperation = 'source-over'; };
  const limb = (pts, w, h) => { up(); x.strokeStyle = g(h); x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
  const blob = (cx, cy, rx, ry, h, rot = 0) => { up(); x.fillStyle = g(h); x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 6.2832); x.fill(); };
  const poly = (pts, h) => { up(); x.fillStyle = g(h); x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  const groove = (pts, w = 1.6, h = 24) => { cut(); x.strokeStyle = g(h); x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); };
  /* a standing figure in profile: feet at (fx, fy), `H` tall, facing `d` (1 right, -1 left), at height `h` off the
     ground. `o`: `hand` [x, y] where the near hand is, `hand2` the far one, `hair` long, `tunic` short with bare
     legs, `bare` a bare chest over it, `staff`, `bow` how far the head is bowed */
  const person = (fx, fy, H, d, h, o = {}) => {
    const sh = [fx - d * 0.02 * H, fy - 0.8 * H], hd = [fx + d * (0.03 + (o.bow || 0) * 0.1) * H, fy - (0.9 - (o.bow || 0) * 0.04) * H], hip = [fx, fy - 0.5 * H];
    if (o.hand2) limb([[sh[0] + d * 0.03 * H, sh[1] + 0.02 * H], [(sh[0] + o.hand2[0]) / 2 - d * 0.02 * H, (sh[1] + o.hand2[1]) / 2 + 0.05 * H], o.hand2], 0.058 * H, h - 14);
    if (o.tunic) {
      limb([[hip[0] - d * 0.03 * H, hip[1]], [fx - d * 0.07 * H, fy - 0.26 * H], [fx - d * 0.09 * H, fy - 0.02 * H]], 0.075 * H, h - 8); limb([[fx - d * 0.09 * H, fy - 0.015 * H], [fx - d * 0.02 * H, fy - 0.012 * H]], 0.04 * H, h - 8);
      limb([[hip[0] + d * 0.02 * H, hip[1]], [fx + d * 0.07 * H, fy - 0.25 * H], [fx + d * 0.06 * H, fy - 0.02 * H]], 0.08 * H, h); limb([[fx + d * 0.06 * H, fy - 0.015 * H], [fx + d * 0.14 * H, fy - 0.012 * H]], 0.042 * H, h);
      poly([[sh[0] - d * 0.1 * H, sh[1]], [sh[0] + d * 0.11 * H, sh[1] + 0.01 * H], [hip[0] + d * 0.12 * H, hip[1] + 0.02 * H], [hip[0] + d * 0.13 * H, fy - 0.36 * H], [hip[0] - d * 0.14 * H, fy - 0.33 * H], [hip[0] - d * 0.1 * H, hip[1]]], h + 6);
      if (o.bare) groove([[sh[0] - d * 0.09 * H, sh[1] + 0.04 * H], [hip[0] + d * 0.11 * H, hip[1] - 0.04 * H]], 2, h - 26);
      groove([[hip[0] - d * 0.11 * H, hip[1] - 0.02 * H], [hip[0] + d * 0.12 * H, hip[1]]], 2, h - 30);
      for (const k of [-0.06, 0.01, 0.07]) groove([[hip[0] + d * k * H, hip[1] + 0.03 * H], [hip[0] + d * (k * 1.3) * H, fy - 0.36 * H]], 1.5, h - 30);
    } else {
      poly([[sh[0] - d * 0.1 * H, sh[1]], [sh[0] + d * 0.1 * H, sh[1] + 0.01 * H], [hip[0] + d * 0.11 * H, hip[1]], [fx + d * 0.13 * H, fy], [fx - d * 0.2 * H, fy], [hip[0] - d * 0.12 * H, hip[1]]], h);
      for (const k of [-0.12, -0.05, 0.02, 0.08]) groove([[hip[0] + d * k * 0.7 * H, hip[1] - 0.06 * H], [fx + d * (k * 1.25 - 0.03) * H, fy - 0.01 * H]], 1.6, h - 34);
      groove([[hip[0] - d * 0.11 * H, hip[1] - 0.08 * H], [hip[0] + d * 0.11 * H, hip[1] - 0.06 * H]], 2, h - 30);
      limb([[fx + d * 0.04 * H, fy - 0.012 * H], [fx + d * 0.15 * H, fy - 0.012 * H]], 0.036 * H, h);
    }
    limb([[sh[0], sh[1] + 0.03 * H], hd], 0.07 * H, h + 4);
    if (o.hair) { blob(hd[0] - d * 0.035 * H, hd[1] - 0.012 * H, 0.085 * H, 0.078 * H, h + 14); for (const k of [0, 1, 2]) limb([[hd[0] - d * 0.06 * H, hd[1] + (k * 0.03 - 0.02) * H], [hd[0] - d * (0.15 + k * 0.01) * H, hd[1] + (0.05 + k * 0.045) * H], [hd[0] - d * (0.23 - k * 0.02) * H, hd[1] + (0.06 + k * 0.07) * H]], 0.036 * H, h + 12); }
    else blob(hd[0] - d * 0.02 * H, hd[1] - 0.02 * H, 0.075 * H, 0.07 * H, h + 12);
    blob(hd[0] + d * 0.012 * H, hd[1], 0.062 * H, 0.074 * H, h + 18); limb([[hd[0] + d * 0.055 * H, hd[1] + 0.005 * H], [hd[0] + d * 0.08 * H, hd[1] + 0.022 * H]], 0.028 * H, h + 18);
    if (o.hair) groove([[hd[0] - d * 0.03 * H, hd[1] - 0.07 * H], [hd[0] - d * 0.02 * H, hd[1] + 0.02 * H], [hd[0] - d * 0.07 * H, hd[1] + 0.07 * H]], 1.4, h - 6);
    if (o.staff) limb([[o.staff, fy], [o.staff + d * 0.02 * H, fy - 1.05 * H]], 0.028 * H, h + 10);
    if (o.hand) { const el = [(sh[0] + o.hand[0]) / 2 - d * 0.03 * H, (sh[1] + o.hand[1]) / 2 + 0.07 * H]; limb([[sh[0] + d * 0.02 * H, sh[1] + 0.03 * H], el, o.hand], 0.062 * H, h + 26); blob(o.hand[0], o.hand[1], 0.04 * H, 0.03 * H, h + 30, Math.atan2(o.hand[1] - el[1], o.hand[0] - el[0])); }
    return { sh, hd, hip };
  };
  const framed = function* (ox, oy, draw) {
    const [w, h] = CELL; x.save(); x.translate(ox, oy); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    up(); x.fillStyle = g(70); x.fillRect(12, h - 34, w - 24, 22);   /* the ground the scene stands on */
    draw(w, h, h - 34);
    /* the frame: a raised band, a bead inside it, a cut between */
    up(); x.strokeStyle = g(150); x.lineWidth = 12; x.lineJoin = 'miter'; x.strokeRect(6, 6, w - 12, h - 12); x.strokeStyle = g(110); x.lineWidth = 4; x.strokeRect(16, 16, w - 32, h - 32); x.lineJoin = 'round';
    cut(); x.strokeStyle = g(60); x.lineWidth = 1.6; x.strokeRect(12.5, 12.5, w - 25, h - 25);
    x.restore(); x.getImageData(ox, oy, 1, 1); /* the drawing done now, and not all of it when it is read */ yield;
  };
  /* front: the healer among the villagers. A sick man on a low bed; Aldred on one knee beside it, a hand on his brow;
     the house's people standing by */
  yield* framed(0, 0, (w, h, gy) => {
    poly([[20, 20], [w - 20, 20], [w - 20, 48], [w / 2, 30], [20, 48]], 78); for (let i = 0; i < 6; i++) groove([[60 + i * 78, 22], [60 + i * 78, 40]], 1.5, 50);
    person(64, gy, 150, 1, 104, { staff: 96, hand: [94, gy - 96] }); person(120, gy, 138, 1, 122, { hand: [150, gy - 84], hand2: [146, gy - 92], bow: 0.6 });
    person(452, gy, 146, -1, 104, { hand: [428, gy - 108], bow: 0.5 }); person(404, gy, 132, -1, 124, { hand: [384, gy - 78], hand2: [380, gy - 84], bow: 0.8 });
    /* the bed, and the one who lies on it */
    limb([[200, gy - 6], [200, gy - 40]], 9, 150); limb([[384, gy - 6], [384, gy - 62]], 9, 150); limb([[196, gy - 38], [388, gy - 38]], 10, 156);
    blob(356, gy - 52, 26, 12, 170, -0.15); limb([[226, gy - 50], [300, gy - 56], [336, gy - 54]], 26, 176); blob(352, gy - 66, 13, 14, 196); limb([[352, gy - 66], [366, gy - 62]], 8, 196);
    for (const k of [240, 268, 296]) groove([[k, gy - 62], [k + 10, gy - 40]], 1.6, 130);
    /* Aldred, on one knee, leaning over */
    limb([[258, gy - 8], [282, gy - 10], [282, gy - 44], [250, gy - 50]], 17, 206); limb([[232, gy - 6], [240, gy - 46], [252, gy - 52]], 17, 198);
    poly([[232, gy - 46], [270, gy - 44], [296, gy - 112], [262, gy - 122]], 212); groove([[240, gy - 60], [282, gy - 100]], 2, 176);
    blob(278, gy - 128, 15, 13, 226); for (const k of [0, 1, 2]) limb([[268, gy - 130 + k * 5], [250, gy - 116 + k * 8], [238, gy - 100 + k * 12]], 7, 224);
    blob(286, gy - 126, 11, 13, 232); limb([[294, gy - 124], [299, gy - 120]], 5, 232);
    limb([[284, gy - 106], [314, gy - 92], [344, gy - 76]], 11, 238); blob(346, gy - 76, 8, 6, 242);
    limb([[270, gy - 104], [296, gy - 78], [318, gy - 64]], 10, 220);
  });
  /* his right: the great stair, and a man going down it into the dark with a sword */
  yield* framed(512, 0, (w, h, gy) => {
    /* the day he leaves, at the stair's head */
    blob(64, 62, 22, 22, 120); for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.36; groove([[64 + Math.cos(a) * 30, 62 + Math.sin(a) * 30], [64 + Math.cos(a) * 52, 62 + Math.sin(a) * 52]], 2, 28); }
    /* the gate: two great piers and what they carry, and under it the dark, cut back and hatched */
    cut(); x.fillStyle = g(14); x.fillRect(300, 70, 170, gy - 58);
    for (let i = 0; i < 12; i++) groove([[304 + i * 15, 74], [296 + i * 15, gy + 8]], 1.4, 4);
    poly([[262, 40], [508, 40], [508, 76], [262, 76]], 150); for (let i = 0; i < 9; i++) groove([[276 + i * 27, 44], [276 + i * 27, 72]], 1.6, 96);
    poly([[262, 76], [304, 76], [310, gy + 12], [256, gy + 12]], 160); poly([[466, 76], [508, 76], [508, gy + 12], [460, gy + 12]], 130);
    for (let i = 1; i < 5; i++) groove([[259, 76 + i * 34], [308, 76 + i * 34]], 1.5, 110);
    /* the stair, from the day down under the gate, each tread lower and deeper in */
    for (let i = 0; i < 11; i++) { const sx = 28 + i * 38, sy = 124 + i * 13.5, hgt = i < 7 ? 128 - i * 2 : 128 - 14 - (i - 7) * 24; poly([[sx, sy], [sx + 40, sy], [sx + 40, gy + 14], [sx, gy + 14]], Math.max(hgt, 22)); groove([[sx, sy + 1], [sx + 39, sy + 1]], 1.4, Math.max(hgt - 40, 6)); }
    /* the man, a third of the way down, his back to the day */
    const m = person(196, 184, 104, 1, 204, { hair: true, tunic: true, bare: true, hand: [226, 142], hand2: [176, 132] });
    limb([[226, 142], [262, 176]], 4.5, 236); limb([[222, 136], [230, 148]], 3, 236); void m;
  });
  /* behind: a hand raised over three children, and their mother on her knees behind them */
  yield* framed(0, 304, (w, h, gy) => {
    poly([[360, gy], [360, 96], [428, 50], [496, 96], [496, gy]], 74); poly([[352, 100], [428, 44], [504, 100], [504, 88], [428, 34], [352, 88]], 92); cut(); x.fillStyle = g(30); x.fillRect(412, gy - 84, 34, 84); x.fillRect(376, 112, 22, 24);
    person(120, gy, 190, 1, 190, { hair: true, tunic: true, bare: true, hand: [224, gy - 150], hand2: [150, gy - 84] });
    for (let i = 0; i < 5; i++) { const a = 0.75 + i * 0.36; groove([[230 + Math.cos(a) * 16, gy - 144 + Math.sin(a) * 16], [230 + Math.cos(a) * 44, gy - 144 + Math.sin(a) * 44]], 1.8, 22); }
    person(252, gy, 84, -1, 196, { hand: [236, gy - 52] }); person(296, gy, 104, -1, 178, { hand: [276, gy - 70] }); person(340, gy, 122, -1, 160, { hand: [318, gy - 92], bow: 0.3 });
    /* the mother, kneeling, her hands together */
    poly([[372, gy], [444, gy], [436, gy - 34], [410, gy - 92], [384, gy - 88], [378, gy - 40]], 142); blob(392, gy - 104, 13, 14, 160); blob(400, gy - 106, 12, 12, 152);
    limb([[392, gy - 84], [372, gy - 70], [356, gy - 86]], 10, 172); for (const k of [392, 410, 426]) groove([[k, gy - 60], [k + 6, gy - 2]], 1.6, 104);
  });
  /* his left: the coin he would not take. A father holds out a purse, his mended child beside him; Aldred's open hand
     turns it aside */
  yield* framed(512, 304, (w, h, gy) => {
    /* the doorway they have come out of */
    poly([[28, gy], [28, 86], [96, 40], [164, 86], [164, gy]], 74); poly([[20, 90], [96, 34], [172, 90], [172, 78], [96, 24], [20, 78]], 92); cut(); x.fillStyle = g(30); x.fillRect(74, gy - 96, 40, 96);
    person(168, gy, 96, 1, 170, { hand: [190, gy - 58] });
    person(236, gy, 168, 1, 150, { hand: [300, gy - 104], bow: 0.5 });
    /* the purse: a full bag, its neck tied, hanging from his fist */
    blob(304, gy - 84, 15, 18, 206); poly([[297, gy - 100], [311, gy - 100], [308, gy - 108], [300, gy - 108]], 206); groove([[296, gy - 99], [312, gy - 99]], 2, 120); for (const k of [-5, 2]) groove([[304 + k, gy - 96], [304 + k * 1.6, gy - 72]], 1.4, 150);
    person(398, gy, 190, -1, 194, { hair: true, tunic: true, bare: true, hand: [336, gy - 122], hand2: [420, gy - 90] });
    /* his palm, upright against it */
    blob(332, gy - 128, 6, 15, 226);
  });
  /* the name. Cut into the stone, and the cuts leafed with gold */
  { const capH = 92, top = 608 + (BAND[1] - capH) / 2, W = { A: 0.92, L: 0.66, D: 0.84, R: 0.84, E: 0.68 }, gap = 0.3, word = 'ALDRED';
    let tw = 0; for (const c of word) tw += (W[c] + gap) * capH; tw -= gap * capH; let ox = (SHEET - tw) / 2;
    const draw = (c, col, lw, ch) => { c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 8;
      const P = (u, v) => [ox + u * capH, top + v * capH], L = (...pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...P(...p)) : c.moveTo(...P(...p)))); c.stroke(); }, sf = (u, v, k = 0.1) => L([u - k, v], [u + k, v]);
      if (ch === 'A') { L([0.04, 1], [0.46, 0], [0.88, 1]); L([0.2, 0.64], [0.72, 0.64]); sf(0.04, 1); sf(0.88, 1); }
      if (ch === 'L') { L([0.1, 0], [0.1, 1], [0.64, 1], [0.64, 0.86]); sf(0.1, 0); }
      if (ch === 'D') { c.beginPath(); c.moveTo(...P(0.1, 0)); c.lineTo(...P(0.1, 1)); c.lineTo(...P(0.34, 1)); c.bezierCurveTo(...P(0.98, 1), ...P(0.98, 0), ...P(0.34, 0)); c.closePath(); c.stroke(); }
      if (ch === 'R') { L([0.1, 1], [0.1, 0]); c.beginPath(); c.moveTo(...P(0.1, 0)); c.lineTo(...P(0.42, 0)); c.bezierCurveTo(...P(0.86, 0), ...P(0.86, 0.5), ...P(0.42, 0.5)); c.lineTo(...P(0.1, 0.5)); c.stroke(); L([0.4, 0.5], [0.82, 1]); sf(0.1, 1); sf(0.82, 1, 0.08); }
      if (ch === 'E') { L([0.64, 0.14], [0.64, 0], [0.1, 0], [0.1, 1], [0.66, 1], [0.66, 0.86]); L([0.1, 0.5], [0.5, 0.5]); }
      c.restore(); };
    cut(); for (const ch of word) { draw(x, g(0), 13, ch); draw(gx, '#fff', 11, ch); ox += (W[ch] + gap) * capH; }
    /* a sprig each side of it */
    for (const s of [1, -1]) { const cx0 = SHEET / 2 + s * (tw / 2 + 96); limb([[cx0 - s * 60, 685], [cx0 + s * 70, 685]], 4, 120); for (let i = 0; i < 6; i++) for (const o of [1, -1]) blob(cx0 - s * 50 + s * i * 22, 685 + o * 11, 13, 5.5, 130, s * o * -0.5); }
  }
  /* the wreath, for the other three faces: laurel, tied below, its ribbons run out each side */
  { const cx0 = SHEET / 2, cy0 = 762 + BAND[1] / 2;
    for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 24; i++) pts.push([cx0 + s * (40 + i * 16), cy0 + 22 * Math.sin(i * 0.52) * (1 - i / 30) + 10]); limb(pts, 11, 110); groove(pts.map((p) => [p[0], p[1] - 1]), 1.5, 70);
      for (let i = 0; i < 13; i++) { const a = 1.57 - s * (0.3 + i * 0.21), px = cx0 + Math.cos(a) * 50, py = cy0 + Math.sin(a) * 50; for (const o of [1, -1]) blob(px + Math.cos(a) * o * 9, py + Math.sin(a) * o * 9, 15, 6.5, 150 + o * 14, a - s * (1.57 - o * 0.5)); } }
    blob(cx0, cy0 + 50, 9, 7, 180); }

  // heights to slopes: a little blur so that an edge is a slope and not a step, then each square's slope across and up,
  // how shut in it is, and the gold
  yield; const src = x.getImageData(0, 0, SHEET, SHEET).data; yield; const gold = gx.getImageData(0, 0, SHEET, SHEET).data; yield; const N = SHEET, Hh = new Float32Array(N * N), T = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { if (!(i & 131071)) yield; Hh[i] = src[i * 4] / 255; }
  const blur = function* (A, r, n) { for (let pass = 0; pass < n; pass++) { for (let y = 0; y < N; y++) { if (!(y & 127)) yield; let s = 0; const o = y * N; for (let i = -r; i <= r; i++) s += A[o + Math.min(N - 1, Math.max(0, i))]; for (let i = 0; i < N; i++) { T[o + i] = s / (2 * r + 1); s += A[o + Math.min(N - 1, i + r + 1)] - A[o + Math.max(0, i - r)]; } }
    for (let i = 0; i < N; i++) { if (!(i & 63)) yield; let s = 0; for (let y = -r; y <= r; y++) s += T[Math.min(N - 1, Math.max(0, y)) * N + i]; for (let y = 0; y < N; y++) { A[y * N + i] = s / (2 * r + 1); s += T[Math.min(N - 1, y + r + 1) * N + i] - T[Math.max(0, y - r) * N + i]; } } } return A; };
  yield* blur(Hh, 1, 2); const wide = yield* blur(Float32Array.from(Hh), 6, 2), out = new Uint8Array(N * N * 4), DEPTH = 15, enc = (v) => Math.round(255 * (0.5 + 0.5 * Math.max(-1, Math.min(1, v / 3))));
  for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { if (!i && !(y & 63)) yield; const o = y * N + i, l = Hh[y * N + Math.max(0, i - 1)], r = Hh[y * N + Math.min(N - 1, i + 1)], u = Hh[Math.max(0, y - 1) * N + i], d = Hh[Math.min(N - 1, y + 1) * N + i];
    out[o * 4] = enc((r - l) * 0.5 * DEPTH); out[o * 4 + 1] = enc((u - d) * 0.5 * DEPTH);
    out[o * 4 + 2] = Math.round(255 * Math.max(0.42, Math.min(1, 0.84 + 0.2 * Hh[o] - Math.max(0, wide[o] - Hh[o]) * 2.2)));
    out[o * 4 + 3] = gold[o * 4]; }
  const tex = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

// ---- geometry out of a Mesher's lists (its `surf` is the stone's `aMat`), with any carved faces added
function stoneGeo(M, faces = []) {
  const p = M.p.slice(), n = M.n.slice(), c = M.c.slice(), m = [], uv = [];
  for (let i = 0; i < M.s.length; i += 2) { m.push(M.s[i]); uv.push(-1, -1); }
  for (const f of faces) for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...f.v[k]); n.push(...f.n); c.push(1, 1, 1); m.push(0); uv.push(f.uv[k][0], f.uv[k][1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(m, 1)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
/* a carved face on the side of the plinth that looks along `side` (0 front, 1 his right, 2 behind, 3 his left): `d`
   out from the middle, `w` by `h`, its foot at `y0`, showing `r` of the sheet */
function carved(side, d, w, h, y0, r) {
  const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][side], R = [N[2], 0, -N[0]];   /* to the right of one who looks at it */
  const P = (u, v) => [N[0] * d + R[0] * (u - 0.5) * w, y0 + v * h, N[2] * d + R[2] * (u - 0.5) * w];
  return { n: N, v: [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], uv: [[r[0], r[1] + r[3]], [r[0] + r[2], r[1] + r[3]], [r[0] + r[2], r[1]], [r[0], r[1]]] };
}

/* the sword, added to the figure's own geometry: marble, its edges and its pommel leafed with gold */
function* addSword(g, S) {
  const pos = Array.from(g.attributes.position.array), nor = Array.from(g.attributes.normal.array), col = Array.from(g.attributes.color.array), mat = Array.from(g.attributes.aMat.array), idx = Array.from(g.index.array);
  const cx = GRIP.x, cz = GRIP.z;
  const quad = (a, b, c, d, m, k = 1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    const mx = (a[0] + b[0] + c[0] + d[0]) / 4 - cx, mz = (a[2] + b[2] + c[2] + d[2]) / 4 - cz, flip = n[0] * mx + n[2] * mz + n[1] * 1e-3 < 0, o = pos.length / 3, V = flip ? [a, d, c, b] : [a, b, c, d]; if (flip) n = n.map((q) => -q);
    for (const q of V) { pos.push(q[0] * S, q[1] * S, q[2] * S); nor.push(...n); col.push(k, k, k); mat.push(m); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x0, x1, y0, y1, z0, z1, m) => { const P = (a, b, c) => [cx + a, b, cz + c]; quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), m); quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), m); quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), m); quad(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), m);
    for (const y of [y0, y1]) { const o = pos.length / 3; for (const q of [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]) { pos.push(q[0] * S, q[1] * S, q[2] * S); nor.push(0, y === y1 ? 1 : -1, 0); col.push(1, 1, 1); mat.push(m); } idx.push(...(y === y1 ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3])); } };
  yield; /* the blade: a leaf, widest two thirds of the way up, a ridge down each face */
  const ST = [[GRIP.y1, 0.026, 0.0075], [GRIP.y1 + 0.2, 0.0235, 0.007], [GRIP.y1 + 0.6, 0.029, 0.0065], [GRIP.y1 + 0.8, 0.021, 0.005], [GRIP.tip, 0.0012, 0.001]];
  for (let i = 0; i < ST.length - 1; i++) { const [y0, w0, t0] = ST[i], [y1, w1, t1] = ST[i + 1];
    for (const sx of [1, -1]) for (const sz of [1, -1]) { const e0 = 0.72, P = (y, w, t, u) => [cx + sx * w * u, y, cz + sz * t * (1 - u)];
      quad(P(y0, w0, t0, 0), P(y0, w0, t0, e0), P(y1, w1, t1, e0), P(y1, w1, t1, 0), MARBLE, 0.95); quad(P(y0, w0, t0, e0), P(y0, w0, t0, 1), P(y1, w1, t1, 1), P(y1, w1, t1, e0), GILT); } }
  /* the guard, its ends turned up a little, a band of gold at its middle; and the pommel under the fist */
  box(-0.1, 0.1, GRIP.y1 - 0.024, GRIP.y1, -0.014, 0.014, MARBLE); for (const s of [1, -1]) box(s > 0 ? 0.086 : -0.112, s > 0 ? 0.112 : -0.086, GRIP.y1 - 0.03, GRIP.y1 + 0.012, -0.017, 0.017, MARBLE);
  box(-0.032, 0.032, GRIP.y1 - 0.027, GRIP.y1 + 0.003, -0.0165, 0.0165, GILT);
  for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.2832, a1 = (i + 1) / 8 * 6.2832, P = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], y = GRIP.y0 + 0.03;
    quad(P(a0, 0.017, y + 0.024), P(a1, 0.017, y + 0.024), P(a1, 0.027, y), P(a0, 0.027, y), GILT); quad(P(a0, 0.027, y), P(a1, 0.027, y), P(a1, 0.006, y - 0.03), P(a0, 0.006, y - 0.03), GILT); }
  yield; const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); yield; out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 1)); out.setAttribute('aUV', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).fill(-1), 2)); out.setIndex(idx); out.computeBoundingSphere(); out.computeBoundingBox();
  g.dispose(); return out;
}

// ---- the plinth: three steps, a base that carries the name, a die with a carved panel on each face between corner
// piers, a cornice with its row of blocks, and an urn at each corner of the steps
const TIER = { steps: [[3.7, 0.22], [3.2, 0.44], [2.7, 0.66]], base: [2.02, 0.92, 1.62], die: [1.6, 1.82, 3.7], top: 2.0 };
function buildPlinth() {
  const M = new Mesher(3526), W = 0xffffff, ink = (j = 0.05) => M.ink(W, MARBLE, j);
  let y0 = 0; for (const [hw, y1] of TIER.steps) { ink(0.06).box(0, (y0 + y1) / 2, 0, hw, (y1 - y0) / 2, hw, 0, 0.9); y0 = y1; }
  /* courses, each [half-width, from, to] */
  for (const [hw, a, b] of [[2.24, 0.66, 0.8], [2.14, 0.8, 0.87], [2.08, 0.87, 0.92], [TIER.base[0], 0.92, 1.62], [2.1, 1.62, 1.69], [2.16, 1.69, 1.75], [1.98, 1.75, 1.8], [TIER.die[0], 1.8, 3.7],
    [1.66, 3.7, 3.76], [1.74, 3.76, 3.84], [1.94, 3.9, 3.98], [TIER.top, 3.98, 4.1]]) ink().box(0, (a + b) / 2, 0, hw, (b - a) / 2, hw, 0, 0.95);
  ink().box(0, 3.87, 0, 1.76, 0.03, 1.76);
  /* the row of blocks under the cornice */
  for (let i = 0; i < 15; i++) { const u = -1.82 + i * 0.26; for (const s of [1, -1]) { ink(0.08).box(u, 3.87, s * 1.84, 0.075, 0.03, 0.075); ink(0.08).box(s * 1.84, 3.87, u, 0.075, 0.03, 0.075); } }
  /* a pier at each corner of the die, with a foot and a head */
  for (const sx of [1, -1]) for (const sz of [1, -1]) { ink().box(sx * 1.52, 2.75, sz * 1.52, 0.14, 0.95, 0.14, 0, 0.94); ink().box(sx * 1.52, 1.86, sz * 1.52, 0.17, 0.06, 0.17); ink().box(sx * 1.52, 3.64, sz * 1.52, 0.17, 0.06, 0.17); ink().box(sx * 1.52, 3.55, sz * 1.52, 0.155, 0.03, 0.155); }
  /* the urns, each on a block at a corner of the top step */
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const ux = sx * 2.42, uz = sz * 2.42; let y = 0.66;
    ink().box(ux, y + 0.25, uz, 0.26, 0.25, 0.26, 0, 0.92); ink().box(ux, y + 0.53, uz, 0.3, 0.03, 0.3); y += 0.56;
    for (const [r0, r1, hh] of [[0.2, 0.14, 0.05], [0.09, 0.075, 0.1], [0.1, 0.21, 0.07], [0.21, 0.3, 0.14], [0.3, 0.32, 0.1], [0.32, 0.26, 0.12], [0.26, 0.15, 0.1], [0.15, 0.13, 0.08], [0.13, 0.22, 0.06], [0.24, 0.24, 0.03]]) { ink(0.04).drum(ux, y, uz, r0, r1, hh, 16, true, 0.97); y += hh; }
    ink().drum(ux, y, uz, 0.17, 0.02, 0.1, 16, true, 1); ink().drum(ux, y + 0.08, uz, 0.045, 0.05, 0.05, 8); ink().drum(ux, y + 0.13, uz, 0.05, 0, 0.05, 8);
    for (const s of [1, -1]) M.ink(W, MARBLE, 0.04).box(ux + s * 0.31, 0.66 + 0.56 + 0.52, uz, 0.035, 0.08, 0.025); }
  const faces = [];
  for (let s = 0; s < 4; s++) { faces.push(carved(s, TIER.die[0] + 0.002, 2.72, 1.615, 1.94, PANEL_UV[s])); faces.push(carved(s, TIER.base[0] + 0.002, 3.72, 0.56, 0.99, s === 0 ? NAME_UV : WREATH_UV)); }
  return stoneGeo(M, faces);
}

// ---- what is left at its foot today, and the court it stands in (the kit's own stone and cloth)
const GREYS = [0xa39c8c, 0x9a9484, 0xaba492, 0x938d7f];
function buildCourt(court) {
  const M = new Mesher(35260);
  if (court) {
    const { half, steps, rise, tread } = COURT;
    M.ink(0x8d8676, SURF.plaster, 0.1).box(0, -3, 0, half, 2.97, half);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const edge = Math.abs(i) === 4 || Math.abs(j) === 4, mid = Math.max(Math.abs(i), Math.abs(j)) === 2; M.ink(edge ? 0x7d7769 : mid ? 0xb4ad9c : GREYS[(i * 7 + j * 13 + 40) % 4], SURF.plaster, 0.14).box(i * (half / 4.5), -0.02 + M.rnd() * 0.012, j * (half / 4.5), half / 4.5 / 2 - 0.02, 0.03, half / 4.5 / 2 - 0.02, (M.rnd() - 0.5) * 0.01); }
    /* the walk up to it: a causeway at the court's own height, a step down at its far end */
    { const { hw, len } = WALK, z0 = -half - len / 2; M.ink(0x8d8676, SURF.plaster, 0.1).box(0, -3, z0, hw, 2.97, len / 2); for (let i = 0; i < len / 1.5; i++) for (const sx of [-1, 0, 1]) M.ink(sx ? GREYS[(i * 3 + sx + 5) % 4] : 0xb4ad9c, SURF.plaster, 0.14).box(sx * hw * 2 / 3, -0.02 + M.rnd() * 0.012, -half - 0.75 - i * 1.5, hw / 3 - 0.02, 0.03, 0.73);
      for (let k = 1; k <= steps; k++) M.ink(GREYS[k % 4], SURF.plaster, 0.14).box(0, -k * rise - 2, -half - len - (k - 0.5) * tread, hw, 2, tread / 2); }
    for (let k = 1; k <= steps; k++) { const h = half + k * tread, y = -k * rise; M.ink(GREYS[k % 4], SURF.plaster, 0.14); for (const s of [1, -1]) { M.box(0, y - 2, s * (h - tread / 2), h, 2, tread / 2); M.box(s * (h - tread / 2), y - 2, 0, tread / 2, 2, h - tread); } }
  }
  /* candle stubs on the steps before the name, two of them burning; flowers laid down, and a bunch in a jar */
  const R = () => M.rnd(), stepY = (z) => (z < -3.2 ? 0.22 : z < -2.7 ? 0.44 : 0.66);
  for (let i = 0; i < 9; i++) { const cx = -1.5 + i * 0.36 + (R() - 0.5) * 0.2, cz = -2.4 - R() * 1.1, y = stepY(cz - 0.0), hh = 0.05 + R() * 0.16, r = 0.03 + R() * 0.012;
    M.ink(0xe2d7b6, SURF.plain, 0.08).drum(cx, y, cz, r * 1.7, r * 1.5, 0.012, 7); M.drum(cx, y + 0.01, cz, r, r * 0.95, hh, 7); M.ink(0x1c1712, SURF.plain, 0).drum(cx, y + hh + 0.01, cz, 0.004, 0.003, 0.02, 4);
    if (i === 2 || i === 6) { M.ink(0xffb24a, SURF.ember, 0).drum(cx, y + hh + 0.022, cz, 0.012, 0, 0.05, 5); } }
  const BLOOM = [0xd8d2c0, 0xc23a34, 0xd9b53a, 0x7d86c8, 0xcf6f9a];
  const flower = (fx, y, fz, yaw, len, col) => { const c = Math.cos(yaw), s = Math.sin(yaw); M.ink(0x4e6a2c, SURF.plain, 0.1).box(fx, y + 0.012, fz, len / 2, 0.008, 0.008, yaw); M.ink(0x56762f, SURF.plain, 0.1).box(fx + c * len * 0.1, y + 0.014, fz - s * len * 0.1, 0.05, 0.004, 0.022, yaw + 0.5);
    const hx = fx + c * len / 2, hz = fz - s * len / 2; M.ink(col, SURF.plain, 0.12).drum(hx, y + 0.004, hz, 0.045, 0.03, 0.03, 6); M.ink(0xcaa43a, SURF.plain, 0.1).drum(hx, y + 0.03, hz, 0.014, 0.008, 0.012, 5); };
  for (let i = 0; i < 14; i++) { const fx = -2.2 + R() * 4.4, fz = -2.35 - R() * 1.2; flower(fx, stepY(fz), fz, R() * 6.28, 0.26 + R() * 0.14, BLOOM[Math.floor(R() * BLOOM.length)]); }
  { const jx = 1.25, jz = -2.52; M.ink(0x8a5a3c, SURF.plain, 0.1).drum(jx, 0.66, jz, 0.07, 0.1, 0.12, 8); M.drum(jx, 0.78, jz, 0.1, 0.06, 0.06, 8);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, l = 0.2 + R() * 0.14, tx = jx + Math.cos(a) * 0.1, tz = jz + Math.sin(a) * 0.1; M.ink(0x4e6a2c, SURF.plain, 0.1).box((jx + tx) / 2, 0.84 + l / 2, (jz + tz) / 2, 0.006, l / 2, 0.006); M.ink(BLOOM[i % BLOOM.length], SURF.plain, 0.12).drum(tx, 0.84 + l, tz, 0.03, 0.045, 0.03, 6); } }
  return M.mesh('aldred-court');
}
/* his two figures, begun in spare time (world/regions.js, `landAhead`; Session 3587) */
export const statueAhead = [1, 0].map((detail) => () => figureAhead({ scale: FIG.scale, detail }));
/* and both of them on a thread of their own, for a start that is made in the city (main.js; Session 3669). Resolves when
   they are here, or as soon as it is known that they will not be: then they are carved as they always were */
export const statueAside = () => new Promise((done) => {
  let w, left = 2; const over = () => { clearTimeout(late); if (w) w.terminate(); done(left === 0); }, late = setTimeout(over, 6000);
  try { w = new Worker(new URL(`./aldredworker.js?scale=${FIG.scale}`, import.meta.url), { type: 'module' }); w.onmessage = (e) => { figureMade(e.data); if (--left === 0) over(); }; w.onerror = over; } catch (e) { over(); }
});
const COURT = { half: 7, steps: 3, rise: 0.25, tread: 0.6 }, WALK = { hw: 2.1, len: 12 };

/* The statue, built at a place. See the head of the file */
export const buildAldredStatue = (o) => drain(statueSteps(o));
/* and in steps, for the city's own (world/ironhaven-kingsway.js; Session 3886): the carving a millisecond at a time where it was not begun before */
export function* statueSteps({ x, z, yaw = 0, y, zone = 'vale', home, court = true, size = TALL } = {}) {
  /* `k`: how much bigger than it was modelled; the court, where there is one, keeps its own size */
  const k = size / TALL, Z = Zones[zone], c = Math.cos(yaw), s = Math.sin(yaw), W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  if (y === undefined) { y = -1e9; for (let i = -9; i <= 9; i += 1.5) for (let j = -9; j <= 9; j += 1.5) y = Math.max(y, Land.heightAt(x + i, z + j)); y += 0.08; }
  const group = new THREE.Group(); group.name = 'aldred-statue'; group.position.set(x, y, z); group.rotation.y = yaw; group.updateMatrix(); group.matrixAutoUpdate = false;
  const body = new THREE.Group(); body.scale.setScalar(k); body.updateMatrix(); body.matrixAutoUpdate = false; group.add(body);
  const add = (m, to = body) => { m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); to.add(m); return m; };
  const relief = yield* reliefSheet(), mat = stoneMaterial(relief, { value: y });
  add(new THREE.Mesh(buildPlinth(), mat)).name = 'aldred-plinth';
  yield; for (const f of statueAhead) yield* f(); /* the figure, carved for near to and plain for far off */
  const lod = new THREE.LOD(); lod.position.set(FIG.dx, FIG.y, FIG.dz); lod.matrixAutoUpdate = false; lod.updateMatrix();
  const near = new THREE.Mesh(yield* addSword(buildFigure({ scale: FIG.scale, detail: 1 }), FIG.scale), mat); yield; const far = new THREE.Mesh(yield* addSword(buildFigure({ scale: FIG.scale, detail: 0 }), FIG.scale), mat);
  for (const m of [near, far]) { m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'aldred-figure'; }
  lod.addLevel(near, 0); lod.addLevel(far, FIG.far * k); lod.autoUpdate = true; body.add(lod);
  yield; add(buildCourt(court), group);
  (home || (G.builtOf && G.builtOf[zone] && G.builtOf[zone].group) || G.scene).add(group); group.updateMatrixWorld(true);

  // what is solid: every step is stood on, and so is the plinth's top; the die, the urns and the man are walls
  const solid = [], floors = [];
  const floor = (hw, fy, lz = 0, hz = hw) => { const [fx, fz] = W(0, lz); floors.push({ x: fx, z: fz, hx: hw, hz, c, s, y: y + fy, r: Math.hypot(hw, hz), high: false }); solid.push(Z.box(fx, fz, hw, hz, yaw, -1e9, y + fy - 0.02)); };
  if (court) { for (let i = COURT.steps; i >= 1; i--) { floor(COURT.half + i * COURT.tread, -i * COURT.rise); floor(WALK.hw, -i * COURT.rise, -COURT.half - (WALK.len + i * COURT.tread) / 2, (WALK.len + i * COURT.tread) / 2); }
    floor(COURT.half, 0); floor(WALK.hw, 0, -COURT.half - WALK.len / 2, WALK.len / 2); }
  for (const [hw, fy] of TIER.steps) floor(hw * k, fy * k);
  floor(2.24 * k, 0.8 * k); floor(2.16 * k, 1.75 * k); floor(TIER.die[0] * k, 3.7 * k);
  { const [fx, fz] = W(0, 0), t = TIER.top * k; solid.push(Z.box(fx, fz, t, t, yaw, y + 3.76 * k, y + FIG.y * k - 0.02)); floors.push({ x: fx, z: fz, hx: t, hz: t, c, s, y: y + FIG.y * k, r: t * 1.4143, high: true }); }
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const [ux, uz] = W(sx * 2.42 * k, sz * 2.42 * k); solid.push(Z.box(ux, uz, 0.3 * k, 0.3 * k, yaw, y + 0.6 * k, y + 1.22 * k)); solid.push(Z.circle(ux, uz, 0.3 * k, y + 1.2 * k, y + 2.2 * k)); }
  /* the man: his legs and the cloth, the stone under his foot, the mantle's foot, and his trunk */
  for (const [lx, lz, r, a, b] of [[0.0, 0.1, 0.9, 0, 4.4], [0.5, -1.0, 0.62, 0, 1.9], [-0.5, 1.1, 0.75, 0, 2.2], [0, 0.1, 0.8, 4.3, 5.7]]) { const [fx, fz] = W((FIG.dx + lx) * k, (FIG.dz + lz) * k); solid.push(Z.circle(fx, fz, r * k, y + (FIG.y + a) * k, y + (FIG.y + b) * k)); }
  for (const f of floors) Z.floors.push(f);
  return { group, top: y, size, solid, floors, on: true,
    show(on) { if (this.on === on) return; this.on = on; group.visible = on; for (const it of solid) it.dead = !on; for (const f of floors) { const i = Z.floors.indexOf(f); if (on && i < 0) Z.floors.push(f); else if (!on && i >= 0) Z.floors.splice(i, 1); } },
    dispose() { this.show(false); group.parent?.remove(group); group.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); mat.dispose(); relief.dispose(); },
  };
}

// ---- on its jump-in, and nowhere else: asked again whenever the world's enemies are made (a new game, a jump-in, a
// rest), as Varek is (actors/varek.js)
export function syncStatue() {
  const want = !!flag('aldred-statue');
  if (want && !G.aldred) G.aldred = buildAldredStatue({ ...STATUE_AT, size: 15 });   /* (its `y` is given, so that the jump-in knows the height of the walk it stands you on) */
  if (G.aldred) G.aldred.show(want);
  return G.aldred || null;
}
G.on('foes', (add) => { if (!add) syncStatue(); });
