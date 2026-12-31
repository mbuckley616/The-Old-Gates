/* global THREE */
// The giant who holds up the mountain (Session 3981; Michael's C on #3575, 28 Dec 2026: "the three"), on his test links and nowhere else. One body with three faces and
// six arms, all of the mountain's own rock, driven to the knees through the floor. The rock overhead rests on his hands and on the columns that have come down on his heads:
// a hundred metres up. Nobody fights him yet. One after another his hands let go, come down, lie open beside a knee, go up again past his face and take hold; and the
// face that is nearest turns to whoever is there.
//   His shape is `titan.bin`, carved by tools/carve-titan.mjs: twenty-eight stones, each of one piece, that sit in one another as a ball sits in its socket.
//   what is solid   is every face of him, as it is drawn.
//   who is on him   goes with the stone they are on, through exactly the turn and shift it has just made (as a ship's deck does: world/deck.js, whose `take` this is).
//   what is steep   is climbed (`Grip`), anywhere on him, by pushing at it; and a face one stands on that turns too steep as he moves is caught hold of. Space leaps up it.
//   the quick way   is a hand: climb the knee, step on to the palm beside it, and be carried to his cheek. It waits there, and then goes on up to the rock: be off it by then.
// What a grey giant of this size taught before him, and what this one measured: docs/devlog/3981.md.
import { G } from '../game/ctx.js';
import { Zones, roomZone } from '../world/collide.js';
import { Deck } from '../world/deck.js';
import { TIERS } from '../world/layout.js';
import { Mesher, SURF } from '../world/kit.js';
import { lambert } from '../render/shared.js';
import { Input } from '../core/input.js';
import { angDelta, clamp, damp, lerp, rng, smooth, sat, TAU } from '../core/util.js';
import { wayOf } from './climb.js';
import './colossus-sounds.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
export const ZONE = 'titan', TITAN = { x: 0, z: 0, yaw: 0, load: 100.2 };
/* where he stands now, which `Him.stand` says (Session 4033): his zone, the height of his floor, and how high over that floor is the underside of what he holds. His trial's
   hall unless he is told another. His hands go up after a load that rises for as far as his arms are long (`REACH` metres over `TITAN.load`), and past that they are empty.
   A load that moves is `HERE.load` written each step, before he is: he takes whoever is on him with him. `stand` is for being put somewhere, and carries nobody */
export const HERE = { zone: ZONE, floor: 0, load: TITAN.load }; export const REACH = 4, LIFT = 0.8;   /* (and he straightens under it by `LIFT` of that: his chest sits fifteen metres deep in his hips) */
const rise = () => clamp(HERE.load - TITAN.load, 0, REACH);
/* the hall: half its width and length, and its height */
export const HALL = { x: 105, z: 120, top: 190 };
/* `foot`: a face leaning no more than this holds a foot (the upward part of its normal: 0.64 is fifty degrees). `near`: how far from the player his faces are asked for */
const HOLDS = { foot: 0.64, near: 14 };
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _n = new V3(), _u = new V3(), _w = new V3(), _q = new Q(), _m = new M4(), ONE = new V3(1, 1, 1);
const say = (n, x, y, z, vol, pitch) => G.sound && G.sound.play(n, { at: { x, y, z }, vol, pitch, carry: [70, 320] });

// ---- what he does. Places are his own metres as he holds the load, seen by one of his faces: x to its right hand's side, y up, z the way it looks
export const A3 = TAU / 3, ARM = { sh: [22.5, 57, 10], el: [31.5, 75, 20.5], wr: [18.5, 95, 23.5], palm: [15.5, 98.2, 25] }, PIVOT = [0, 20, 0], NECK = [0, 58, 0];
/* an arm's turn: when, in seconds, it does each thing. Six of them are his round */
export const ORDER = [[0, 1], [1, 1], [2, 1], [0, -1], [1, -1], [2, -1]], WHEN = { loosens: 0, lowers: 1.5, rests: 8.5, lifts: 16, waits: 23.5, closes: 34, holds: 35.6 } /* (it waits ten seconds at his cheek; it was four and a half: Session 4074) */, TURN = 37, ROUND = TURN * ORDER.length;
/* where the palm goes, and how it is tipped (about its own across and along) */
const PALM = { hold: [ARM.palm, 0, 0], knee: [[10.2, 18.4, 35], 0.06, 0], cheek: [[10.4, 62.6, 22.4], 0, 0] /* (against his face: it had stopped eight metres short of it; Session 4074) */ }, LEAN = 0.17;
const ease = (u) => { u = sat(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const P = { does: '', arm: 0, u: 0, down: 0, lean: 0, palm: new V3(), pitch: 0, curl: 0 };
function poseAt(t) {
  const s = ((t % ROUND) + ROUND) % ROUND, k = Math.floor(s / TURN), u = s - k * TURN; P.arm = k; P.u = u; for (const n in WHEN) if (u >= WHEN[n]) P.does = n;
  const span = (a, b) => ease((u - WHEN[a]) / (WHEN[b] - WHEN[a])), go = (A, B, e, bx, bz) => { const b = Math.sin(Math.PI * e); P.palm.set(lerp(A[0][0], B[0][0], e) + b * bx, lerp(A[0][1], B[0][1], e), lerp(A[0][2], B[0][2], e) + b * bz); P.pitch = lerp(A[1], B[1], e); };
  if (u < WHEN.lowers) { go(PALM.hold, PALM.hold, 0, 0, 0); P.palm.y -= 0.5 * span('loosens', 'lowers'); } else if (u < WHEN.lifts) { go(PALM.hold, PALM.knee, span('lowers', 'rests'), 11, 12); P.palm.y -= 0.5 * (1 - span('lowers', 'rests')); } else if (u < WHEN.closes) go(PALM.knee, PALM.cheek, span('lifts', 'waits'), 7, 9); else go(PALM.cheek, PALM.hold, span('closes', 'holds'), 3, 3);
  P.lean = LEAN * (span('loosens', 'rests') - span('lifts', 'waits')); P.down = span('loosens', 'lowers') - span('closes', 'holds'); P.curl = 0.32 * span('rests', 'lifts') * (1 - span('closes', 'holds')) + 0.12 * P.down;
  return P;
}

// ---- his rock: the layers of the Mark's cliffs, folded with him and slipped along three breaks. All of it is laid by where a point is in him as he holds the load
/* what of his writing is lit, by the fight (actors/titan-fight.js): the band at each wrist (as ARMS counts them), over each face's brow, each face's eyes, and how much of a face's own third still glows */
export const LIT = { uWrist: { value: [0, 0, 0, 0, 0, 0] }, uBrow: { value: [0, 0, 0] }, uEye: { value: [0, 0, 0] }, uAlive: { value: [1, 1, 1] }, uBreak: { value: 0 } /* the writing about his waist, gone out as he tears loose there */, uLead: { value: 1 } /* the holds' own light */, uOpen: { value: 0 } /* and how wide he is let through round the player (titan-eyes.js) */ };
const stone = () => lambert({ side: THREE.DoubleSide }, {
  key: 'titan', uniforms: LIT, vpars: 'attribute float aWay; varying float vWay; attribute vec3 aK; varying vec3 vK; varying vec3 vRest; varying vec3 vRN;', vnormal: 'vRest = position; vRN = normal; vK = aK; vWay = aWay;',
  fpars: /* glsl */`varying float vWay; varying vec3 vK; varying vec3 vRest; varying vec3 vRN; uniform sampler2D noiseTex; uniform float uWrist[6]; uniform float uBrow[3]; uniform float uEye[3]; uniform float uAlive[3]; uniform float uBreak; vec3 kGlow; float kUp;
    /* a row of signs: g in signs across and rows up */
    float signs(vec2 g) { vec2 c = floor(g), f = fract(g); float a = texture2D(noiseTex, c * 0.137 + 0.03).r, b = texture2D(noiseTex, c * 0.071 + 0.5).g, px = fwidth(g.x) * 0.7 + 0.01, n = floor(1.0 + b * 4.99), t = fract(f.y * n + 0.15); float stem = 1.0 - smoothstep(0.07, 0.07 + px, abs(f.x - 0.5)), tick = (1.0 - smoothstep(0.17, 0.17 + px * n, abs(t - 0.5))) * step(abs(f.x - (a > 0.52 ? 0.66 : a > 0.46 ? 0.5 : 0.34)), a > 0.52 || a < 0.46 ? 0.2 : 0.34); return max(stem, tick) * step(0.06, f.y) * step(f.y, 0.94); }`,
  fcolor: /* glsl */`{
    vec3 lp = vRest, nn = normalize(vRN), an = abs(nn), m; float col = smoothstep(0.7, 0.9, vK.y), flo = 1.0 - smoothstep(0.1, 0.25, abs(vK.y - 0.5)), lime = smoothstep(0.35, 0.65, vK.z); vec2 uv = an.y > 0.6 ? lp.xz : vec2(an.x > an.z ? lp.z : lp.x, lp.y);
    float cloud = clamp(0.5 + (texture2D(noiseTex, lp.xy * 0.011 + lp.z * 0.007).r - 0.5) * 1.1 + (texture2D(noiseTex, lp.zy * 0.031 + lp.x * 0.013).g - 0.5) * 0.7, 0.0, 1.0), grain = texture2D(noiseTex, uv * 0.23).g * 0.5 + texture2D(noiseTex, uv * 0.61).b * 0.5, fine = texture2D(noiseTex, uv * 1.7).r, speck = texture2D(noiseTex, uv * 0.083 + 0.4).r;
    vec3 q = lp + 14.0 * (vec3(texture2D(noiseTex, lp.xy * 0.017).r, texture2D(noiseTex, lp.zy * 0.019).g, texture2D(noiseTex, lp.xz * 0.021).b) - 0.5); float vv = abs(sin(dot(q, vec3(0.21, 0.33, 0.17)) * 0.9)), vein = 1.0 - smoothstep(0.02, 0.08 + fwidth(vv), vv);
    float r = length(lp.xz), out_ = step(22.0, r), quiet = smoothstep(23.0, 19.5, r) * smoothstep(56.0, 60.0, lp.y) * smoothstep(90.0, 84.0, lp.y);
    float h0 = lp.y + 0.3 * lp.x - 0.16 * lp.z + 5.5 * sin(lp.x * 0.075 + lp.z * 0.05 + 0.6) + 3.4 * sin(lp.z * 0.12 - lp.y * 0.055 + 1.0), fw = fwidth(h0) + 0.02;
    float h = h0 + (lp.y - 76.0 + 0.34 * lp.x - 0.22 * lp.z > 0.0 ? 6.4 * out_ : 0.0) + (lp.x * 0.72 + lp.y * 0.52 - lp.z * 0.46 - 27.0 > 0.0 ? 4.6 : 0.0) + (lp.z * 0.66 - lp.x * 0.3 + lp.y * 0.69 - 39.0 > 0.0 ? -5.3 : 0.0);
    float hh = h + 0.7 * (cloud - 0.5), f = hh / 3.4, bn = floor(f), bt = fract(f), a = texture2D(noiseTex, vec2(bn * 0.173, 0.31)).r, b = texture2D(noiseTex, vec2((bn + 1.0) * 0.173, 0.31)).r, bed = clamp((mix(a, b, smoothstep(0.8, 0.98, bt)) - 0.5) * 2.6 + 0.5, 0.0, 1.0);
    vec3 pale = vec3(0.60, 0.62, 0.64); m = mix(vec3(0.115, 0.13, 0.16), vec3(0.255, 0.29, 0.345), bed); float thin = sin(hh * 5.1); m *= 0.9 + 0.12 * thin;
    float qz = 1.0 - smoothstep(0.32, 0.32 + fw, abs(mod(hh + 5.0, 23.0) - 11.5)), rs = 1.0 - smoothstep(0.2, 0.2 + fw, abs(mod(hh + 2.0, 31.0) - 15.5)); m = mix(m, pale, qz * 0.85 * smoothstep(0.25, 0.45, cloud)); m = mix(m, vec3(0.40, 0.235, 0.12), rs * 0.8);
    m = mix(m, mix(vec3(0.215, 0.24, 0.28), vec3(0.32, 0.35, 0.395), cloud), quiet); m = mix(m, pale, vein * 0.16 * quiet);
    m = mix(m, mix(vec3(0.10, 0.108, 0.125), vec3(0.215, 0.225, 0.245), cloud * 0.6 + 0.4 * grain), col); m = mix(m, mix(vec3(0.17, 0.175, 0.19), vec3(0.3, 0.3, 0.31), grain), flo); m *= (0.82 + 0.36 * grain) * (0.86 + 0.28 * fine); m = mix(m, m * 0.6, smoothstep(0.6, 0.8, speck) * 0.4); m = mix(m, mix(vec3(0.36, 0.37, 0.37), vec3(0.56, 0.565, 0.55), grain), lime);
    /* how far the rock stands out: the hard beds, and the leaves in each, finer than the mesh can say */
    float bare = (1.0 - quiet) * (1.0 - col) * (1.0 - flo) * (1.0 - lime); kUp = bare * (0.1 * thin * (0.35 + 0.65 * cloud) * smoothstep(1.2, 0.3, fw * 5.1) + 0.35 * mix(a, b, smoothstep(0.8, 0.98, bt))) + 0.05 * grain + 0.02 * fine;
    /* the writing, in one bed of him */
    float on = bare * smoothstep(1.9, 1.5, abs(h - 48.0)) * step(26.0, lp.y) * step(lp.y, 94.0) * smoothstep(0.8, 0.55, an.y), sg = 1.5; vec2 g2 = vec2(atan(lp.x, lp.z) * 22.0, h - 0.75) / vec2(sg * 0.72, sg), gc = floor(g2), gf = fract(g2); float r1 = texture2D(noiseTex, gc * 0.137 + 0.03).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g, px = fwidth(g2.x) * 0.7 + 0.01;
    float stem = 1.0 - smoothstep(0.07, 0.07 + px, abs(gf.x - 0.5)), n = floor(1.0 + r2 * 4.99), t = fract(gf.y * n + 0.15), tick = (1.0 - smoothstep(0.17, 0.17 + px * n, abs(t - 0.5))) * step(abs(gf.x - (r1 > 0.52 ? 0.66 : r1 > 0.46 ? 0.5 : 0.34)), r1 > 0.52 || r1 < 0.46 ? 0.2 : 0.34), sign_ = max(stem, tick) * step(0.06, gf.y) * step(gf.y, 0.94) * on;
    sign_ *= 1.0 - smoothstep(0.25, 0.9, fwidth(g2.y)) * 0.6; m *= 1.0 - 0.75 * sign_; kGlow = vec3(1.0, 0.72, 0.36) * (sign_ * 0.62 + on * 0.02) * 0.95 * (0.55 + 0.45 * sin(lp.y * 0.09 - uTime * 0.5 + 2.0 * texture2D(noiseTex, lp.xz * 0.01).r));
    { int fi = int(mod(floor(atan(lp.x, lp.z) / 2.0943951 + 0.5) + 3.0, 3.0)); float fa = float(fi) * 2.0943951, lx = lp.x * cos(fa) - lp.z * sin(fa), lz = lp.x * sin(fa) + lp.z * cos(fa); vec3 gold = vec3(1.0, 0.66, 0.26);
      /* the way up him: where the hands of whoever climbed him before have worn the stone thin, his own light shows through it, in fine seams along the beds, close together and frayed. From the doors they add
         up to a way; from a metre off they are cracks to put fingers in. They wake for some metres round the climber (whom the eye is near) and lie low elsewhere, and lowest on his face, one line and never over the eye */
      { float face = quiet * smoothstep(55.0, 58.0, lp.y) * step(6.0, lz), eyes = smoothstep(2.6, 4.2, length(vec2(abs(lx) - 3.64, (lp.y - 70.55) * 1.2))), wd = (1.0 - vWay) * 8.0 + 2.6 * (cloud - 0.5) + 1.6 * (grain - 0.5) + 1.1 * face, wy = (1.0 - smoothstep(0.7, 2.5, wd)) * (1.0 - flo) * mix(1.0, 0.45 * eyes, face);
        float sy = hh / 0.5 + 0.4 * (grain - 0.5) + 0.16 * (fine - 0.5), lie = clamp(fwidth(hh) / (0.62 * length(fwidth(lp)) + 1e-4), 0.18, 1.0) /* (a bed that lies level would show a crack a yard wide) */, id = floor(sy), len = texture2D(noiseTex, vec2(id * 0.137 + 0.09, uv.x * 0.034 + id * 0.31)).r, sw = 0.19 * lie * smoothstep(0.6 - 0.3 * wy, 0.8 - 0.3 * wy, len + 0.08 * (fine - 0.5)) * (0.4 + 0.6 * wy) * step(0.02, wy), sd = abs(fract(sy) - 0.5), sp = fwidth(sy) + 0.015, far_ = smoothstep(0.35, 1.1, sp), core = pow(max(1.0 - sd / (sw + sp + 0.001), 0.0), 1.6) * step(0.004, sw), seam = mix(core, sw * 1.5, far_), nigh = 1.0 - smoothstep(9.0, 26.0, length(vViewPosition));
        m *= 0.9; m *= 1.0 - 0.8 * smoothstep(sw + 0.1, sw * 0.6, sd) * step(0.004, sw) * (1.0 - far_); kUp -= 0.3 * step(sd, sw) * (1.0 - far_); kGlow += mix(vec3(0.75, 0.27, 0.05), vec3(1.0, 0.6, 0.2), max(core, far_)) * seam * (0.4 + 0.45 * nigh) * mix(1.0, 0.6, face); }
      if (lp.y > 84.0) { vec3 q = vec3(abs(lx), lp.y, lz) - vec3(18.5, 95.0, 23.5), dir = vec3(-0.541, 0.832, 0.125); float d = dot(q, dir); vec3 o = q - d * dir; float on2 = smoothstep(-4.4, -4.2, d) * smoothstep(-0.4, -0.6, d) * step(length(o), 7.5) * uWrist[fi + (lx > 0.0 ? 0 : 3)]; vec3 u1 = normalize(cross(dir, vec3(0.0, 0.0, 1.0))), u2 = cross(dir, u1); kGlow += gold * on2 * (0.16 + 2.6 * signs(vec2(atan(dot(o, u1), dot(o, u2)) * 3.6, (d + 4.3) / 1.9))); }
      if (lz > 6.0 && lp.y > 66.0 && lp.y < 80.0 && length(lp.xz) < 23.0) { /* a crown's row of rays over the eyes, highest in the middle and falling away at the sides, each its own height, with the brow's cracks through it: from below, as he lies, a level band curls up at its ends and is a mouth full of teeth */
        float cx = lx / 1.15, id = floor(cx + 0.5), fx = abs(cx - id), n1 = texture2D(noiseTex, vec2(id * 0.173 + 0.31, 0.4)).r, base = 75.6 - 0.125 * lx * lx, ht = (2.9 - 0.2 * abs(lx)) * (0.62 + 0.75 * n1), v = (lp.y - base) / ht, w = 0.25 * (1.0 - 0.62 * v), px = fwidth(cx) * 0.7 + 0.01, crack = smoothstep(0.035, 0.09, abs(texture2D(noiseTex, vec2(lx * 0.045 + 0.2, lp.y * 0.03 + 0.1)).g - 0.5));
        float ray = (1.0 - smoothstep(w, w + px, fx)) * step(0.0, v) * step(v, 1.0) * step(abs(lx), 6.4) * step(0.5, abs(mod(id, 5.0) - 3.0) + 0.0); kGlow += gold * ray * crack * 2.3 * uBrow[fi]; vec3 e = vec3(abs(lx) - 3.64, lp.y - 70.55, lz - 13.46); float r2 = length(e); kGlow += gold * uEye[fi] * smoothstep(2.3, 2.15, r2) * smoothstep(1.2, 1.9, e.z) * (0.5 + 1.6 * smoothstep(1.0, 0.2, length(e.xy))); } }
    /* where he tore loose: what had lain against his knees in the dark is out in the light, and is rock newly broken */
    float torn = uBreak * smoothstep(30.0, 22.0, lp.y + 6.0 * (cloud - 0.5)) * step(9.0, lp.y); m = mix(m, mix(vec3(0.2, 0.205, 0.22), vec3(0.44, 0.44, 0.43), clamp(grain * 0.7 + 0.5 * (cloud - 0.3), 0.0, 1.0)), torn * 0.8); kUp += torn * 0.5 * grain;
    diffuseColor.rgb = m * mix(vK.x, max(vK.x, 0.8), torn);
  }`,
  fnormal: /* glsl */`{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(kUp) * r1 + dFdy(kUp) * r2); normal = normalize(abs(det) * normal - clamp(length(g), 0.0, abs(det) * 0.9) * (length(g) > 1e-9 ? normalize(g) : vec3(0.0))); }`,
  flight: 'outgoingLight += kGlow;',
});

// ---- the holds (Session 4118): his gold lines, stood out from the rock. Each is a ledge as long as two hands, with a worn lip, a gold edge under it that is seen from below, and light on the rock behind it.
// Where they are, and how the rock lies under each, is worked out by tools/titan-way.mjs
/* seven places along a ledge; how far its lip stands out at each, and how deep it is there */
const AT = [-1.15, -0.85, -0.45, 0, 0.45, 0.85, 1.15], OUT = [0, 0.72, 0.95, 1, 0.95, 0.72, 0];
/* down it: how high on the rock, which of the three rows of the rock it lies by, how far out (of the lip, and besides), its light, how worn it is, and whether it is only light on the rock */
const LEDGE = [[0.36, 0, 0, 0.02, 0, 0, 1], [0.15, 0, 0, 0.03, 0.7, 0, 1], [0.03, 1, 0, 0.04, 1, 0, 1], [0.03, 1, 0, 0.03, 0.75, 0.2, 0], [0.09, 1, 0.8, 0, 0.12, 0.9, 0], [0.05, 1, 1, 0, 0.05, 1, 0], [0.02, 1, 1.05, 0, 0.8, 0.3, 0], [-0.06, 1, 1.03, 0, 1, 0, 0], [-0.13, 1, 0.94, 0, 0.7, 0, 0], [-0.16, 1, 0.82, 0, 0, 0, 0], [-0.38, 2, 0, -0.12, 0, 0, 0]];
const LIP = 0.4, HB = 40;
function carved(buf, skeleton) {
  const D = new DataView(buf), N = Math.floor(buf.byteLength / HB), C = AT.length, R = LEDGE.length, V = C * R, pos = new Float32Array(N * V * 3), cut = new Uint8Array(N * V * 4), si = new Uint8Array(N * V * 4), sw = new Uint8Array(N * V * 4), to = new Float32Array(N * V), idx = [], n = new V3(), u = new V3(), x = new V3(), c = new V3(), v = new V3();
  for (let i = 0; i < N; i++) {
    const o = i * HB, r = rng('hold:' + i), tip = (r() - 0.5) * 0.16; c.set(D.getInt16(o, true), D.getInt16(o + 2, true), D.getInt16(o + 4, true)).multiplyScalar(1 / 200); n.set(D.getInt8(o + 6), D.getInt8(o + 7), D.getInt8(o + 8)).normalize(); u.set(D.getInt8(o + 9), D.getInt8(o + 10), D.getInt8(o + 11)); u.addScaledVector(n, -u.dot(n)).normalize(); x.crossVectors(u, n);
    for (let k = 0; k < C; k++) { const jut = 0.84 + 0.3 * r(), jog = (r() - 0.5) * 0.09, thick = 0.85 + 0.35 * r(), t = OUT[k], a = AT[k] * (t ? 1 : 0.94 + 0.12 * r());
      LEDGE.forEach(([b, row, lip, more, light, worn, only], q) => { const at = i * V + k * R + q; v.copy(c).addScaledVector(x, a).addScaledVector(u, (only ? b * (0.35 + 0.65 * t) : b * (t ? thick : 0.2)) + jog + a * tip).addScaledVector(n, D.getInt8(o + 16 + row * C + k) / 100 + lip * LIP * t * jut + (t || only ? more : -0.06)).toArray(pos, at * 3);
        cut[at * 4] = light * (0.3 + 0.7 * t) * 255; cut[at * 4 + 1] = worn * 255; cut[at * 4 + 2] = q > 7 ? 110 : 255; /* (in its own shade, under) */ cut[at * 4 + 3] = only * 255; si[at * 4] = D.getUint8(o + 12); sw[at * 4] = 255; to[at] = D.getUint16(o + 14, true) / 10; }); }
    for (let k = 0; k + 1 < C; k++) for (let q = 0; q + 1 < R; q++) { if (q === 2) continue; const at = i * V + k * R + q; idx.push(at, at + 1, at + R + 1, at, at + R + 1, at + R); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCut', new THREE.BufferAttribute(cut, 4, true)); g.setAttribute('aTo', new THREE.BufferAttribute(to, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.computeVertexNormals();
  const m = lambert({ side: THREE.DoubleSide, flatShading: true }, {
    key: 'titanhold', uniforms: LIT, vpars: 'attribute vec4 aCut; attribute float aTo; varying vec4 vCut; varying float vTo; varying vec3 vRest;', vnormal: 'vCut = aCut; vTo = aTo; vRest = position;',
    fpars: /* glsl */`varying vec4 vCut; varying float vTo; varying vec3 vRest; uniform sampler2D noiseTex; uniform float uLead; uniform float uOpen; vec2 gGold;`,
    fcolor: /* glsl */`{ if (uOpen > 0.05 && vWPos.y > uPlayer.y + 0.3) { vec3 pv = (viewMatrix * vec4(uPlayer + vec3(0.0, 1.1, 0.0), 1.0)).xyz, fp = -vViewPosition; float t = dot(fp, pv) / dot(pv, pv); if (t > 0.0 && (1.0 - t) * length(pv) > 0.8 && length(fp / t - pv) < uOpen) discard; }
      float grain = texture2D(noiseTex, vRest.xy * 0.31 + vRest.z * 0.27).g, fine = texture2D(noiseTex, vRest.zy * 1.3 + vRest.x * 0.9).r;
      /* the light on the rock behind it has a ragged edge, as his gold lines have */ float lit = vCut.x + (fine - 0.5) * 0.7 + (grain - 0.5) * 0.4; gGold = vec2(smoothstep(0.36, 0.56, lit), smoothstep(0.5, 1.1, lit)); if (vCut.w > 0.5 && gGold.x < 0.3) discard;
      vec3 m = mix(vec3(0.16, 0.178, 0.21), vec3(0.29, 0.318, 0.36), grain); m = mix(m, mix(vec3(0.44, 0.445, 0.44), vec3(0.62, 0.61, 0.58), fine), smoothstep(0.45, 0.95, vCut.y + 0.35 * (fine - 0.5)) * 0.9) /* worn pale along the lip, where the hands go */; diffuseColor.rgb = m * vCut.z * (0.8 + 0.4 * fine) * (1.0 - 0.85 * gGold.x); }`,
    /* his own gold, as in the lines, and brighter. Near the climber they are awake, and the light goes up from each to the next, toward the brow */
    flight: /* glsl */`{ float nigh = 1.0 - smoothstep(7.0, 24.0, distance(vWPos, uPlayer)), run = pow(0.5 + 0.5 * sin(vTo * 0.75 + uTime * 2.6), 3.0); outgoingLight += mix(vec3(0.75, 0.27, 0.05), vec3(1.0, 0.6, 0.2), gGold.y) * gGold.x * uLead * (0.54 + nigh * (0.1 + 0.55 * run)); }`,
  });
  const mesh = new THREE.SkinnedMesh(g, m); mesh.bind(skeleton, new M4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'titan-holds'; return mesh;
}

// ---- the nearest place of a face to a point (a, b, c its corners)
const _q3 = new V3(), _mi = new M4(), _ab = new V3(), _ac = new V3(), _ap = new V3();
function nearest(px, py, pz, F, o, out) {
  const ax = F[o], ay = F[o + 1], az = F[o + 2]; _ab.set(F[o + 3] - ax, F[o + 4] - ay, F[o + 5] - az); _ac.set(F[o + 6] - ax, F[o + 7] - ay, F[o + 8] - az); _ap.set(px - ax, py - ay, pz - az);
  const d1 = _ab.dot(_ap), d2 = _ac.dot(_ap); if (d1 <= 0 && d2 <= 0) return out.set(ax, ay, az);
  const bb = _ab.dot(_ab), cc = _ac.dot(_ac), bc = _ab.dot(_ac), d3 = d1 - bb, d4 = d2 - bc; if (d3 >= 0 && d4 <= d3) return out.set(ax, ay, az).add(_ab);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return out.set(ax, ay, az).addScaledVector(_ab, d1 / (d1 - d3));
  const d5 = d1 - bc, d6 = d2 - cc; if (d6 >= 0 && d5 <= d6) return out.set(ax, ay, az).add(_ac);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return out.set(ax, ay, az).addScaledVector(_ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return out.set(ax, ay, az).addScaledVector(_ab, 1 - w).addScaledVector(_ac, w); }
  const den = 1 / (va + vb + vc); return out.set(ax, ay, az).addScaledVector(_ab, vb * den).addScaledVector(_ac, vc * den);
}
/* a face in the list: three corners, its normal, its box, whose stone it is, and where it is in that stone's own list */
const W = 20, MOST = 6000;

/* He is a floor that goes somewhere, as a ship's deck is, but one of twenty-eight, each going its own way: the zone asks him as it asks any `Deck` */
class Body extends Deck {
  constructor() { super('titan', ZONE, { out: () => 0, reach: 1e9 }); this.soft = null; this.F = new Float64Array(W * MOST); this.n = 0; this.R = HOLDS.near; this.focus = new V3(); this.carry = true; }
  far() { return false; }
  dry() { return false; }
  /* his stones as they have just been put: the faces within `near` of a place, in the world */
  gather(at) {
    this.focus.copy(at); if (this.n < MOST * 0.3 && this.R < HOLDS.near) this.R = Math.min(HOLDS.near, this.R * 1.25); /* (his face is so finely cut that the list is full before all of it is in, and then what is under the hand may be what was left out: ask nearer; Session 4074) */ while (!this.gathered(at)) this.R *= 0.8;
  }
  gathered(at) {
    this.n = 0; const R = this.R, F = this.F;
    for (let s = 0; s < this.stones.length; s++) { const st = this.stones[s], P = st.p, m = this.bones[s].matrixWorld.elements; for (const ch of st.chunks) {
      const cx = m[0] * ch.x + m[4] * ch.y + m[8] * ch.z + m[12] - at.x, cy = m[1] * ch.x + m[5] * ch.y + m[9] * ch.z + m[13] - at.y, cz = m[2] * ch.x + m[6] * ch.y + m[10] * ch.z + m[14] - at.z, r = ch.r + R; if (cx * cx + cy * cy + cz * cz > r * r) continue;
      for (const i of ch.list) {
        if (this.n >= MOST) return false; const o = this.n * W; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let j = 0; j < 9; j += 3) { const x = P[i + j], y = P[i + j + 1], z = P[i + j + 2], X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14]; F[o + j] = X; F[o + j + 1] = Y; F[o + j + 2] = Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
        if (x0 > at.x + R || x1 < at.x - R || y0 > at.y + R || y1 < at.y - R || z0 > at.z + R || z1 < at.z - R) continue;
        const ux = F[o + 3] - F[o], uy = F[o + 4] - F[o + 1], uz = F[o + 5] - F[o + 2], vx = F[o + 6] - F[o], vy = F[o + 7] - F[o + 1], vz = F[o + 8] - F[o + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue; nx /= l; ny /= l; nz /= l;
        F[o + 9] = nx; F[o + 10] = ny; F[o + 11] = nz; F[o + 12] = x0; F[o + 13] = x1; F[o + 14] = y0; F[o + 15] = y1; F[o + 16] = z0; F[o + 17] = z1; F[o + 18] = s; F[o + 19] = i / 9; this.n++;
      } }
    }
    return true;
  }
  /* the height of face `o` straight over or under a point, or nothing */
  at(o, x, z) {
    const F = this.F; if (x < F[o + 12] || x > F[o + 13] || z < F[o + 16] || z > F[o + 17]) return null;
    let a = 0, b = 0; for (let j = 0; j < 9; j += 3) { const k = (j + 3) % 9, c = (F[o + k] - F[o + j]) * (z - F[o + j + 2]) - (F[o + k + 2] - F[o + j + 2]) * (x - F[o + j]); if (c > 1e-9) a++; else if (c < -1e-9) b++; } if (a && b) return null;
    const ny = F[o + 10]; if (Math.abs(ny) < 1e-4) return null; return F[o + 1] - (F[o + 9] * (x - F[o]) + F[o + 11] * (z - F[o + 2])) / ny;
  }
  ground(x, z, feet, g, drop = 0) {
    let best = -1e9, who = -1; for (let i = 0, o = 0; i < this.n; i++, o += W) { if (this.F[o + 10] < HOLDS.foot || this.F[o + 14] > feet + 0.65) continue; const y = this.at(o, x, z); if (y !== null && y <= feet + 0.65 && y > best) { best = y; who = this.F[o + 18]; } }
    void drop; this.under = who; return best > g ? best : g;
  }
  ceil(x, z, lo, hi) { let c = Infinity; for (let i = 0, o = 0; i < this.n; i++, o += W) { if (this.F[o + 10] > -0.05 || this.F[o + 15] < lo) continue; const y = this.at(o, x, z); if (y !== null && y >= lo && y < c) c = y; } return c <= hi ? c : Infinity; }
  /* the face nearest a point within `r` of it, of those `ok(normal y, the offset)` says will do: { d, o, p } */
  nearestTo(x, y, z, r, ok, out) {
    let bd = r, bo = -1; const F = this.F;
    for (let i = 0, o = 0; i < this.n; i++, o += W) { if (x < F[o + 12] - bd || x > F[o + 13] + bd || y < F[o + 14] - bd || y > F[o + 15] + bd || z < F[o + 16] - bd || z > F[o + 17] + bd || (ok && !ok(F[o + 10], o))) continue; nearest(x, y, z, F, o, _c); const d = Math.hypot(_c.x - x, _c.y - y, _c.z - z); if (d < bd) { bd = d; bo = o; out.copy(_c); } }
    return bo < 0 ? null : { d: bd, o: bo };
  }
  /* within one of his stones: the first of its faces straight up is seen from behind. (They overlap, and the floor he broke goes on into his knees) */
  engulfs(x, y, z) { const F = this.F, up = this.rose || (this.rose = new Float64Array(64)), way = this.rosn || (this.rosn = new Float64Array(64)); up.fill(1e9); way.fill(0); for (let i = 0, o = 0; i < this.n; i++, o += W) { if (F[o + 15] < y) continue; const h = this.at(o, x, z), s = F[o + 18]; if (h !== null && h > y && h < up[s]) { up[s] = h; way[s] = F[o + 10]; } } for (let s = 0; s < this.stones.length; s++) if (up[s] < 1e9 && way[s] > 0) return true; return false; }
  /* how far face `o` is from the nearest of his brows, over his own surface (tools/titan-way.mjs), at a place on it, or at its middle; Infinity where nothing leads up */
  left(o, at) { const F = this.F, w = this.stones[F[o + 18]].way; if (!w) return Infinity; const t = F[o + 19] * 3; let a = 0, b = 0; for (let j = 0; j < 3; j++) { if (w[t + j] === Infinity) continue; const k = !at ? 1 : 1 / (0.05 + Math.hypot(at.x - F[o + j * 3], at.y - F[o + j * 3 + 1], at.z - F[o + j * 3 + 2]) ** 2); a += k; b += k * w[t + j]; } return a ? b / a : Infinity; }
  /* inside one of his stones, near or far from its skin: they are hollow, and the hips are open under the chest. All of a stone is asked, so this is for a pull-up or a leap and not for every step */
  within(x, y, z) {
    for (let s = 0; s < this.stones.length; s++) {
      const P = this.stones[s].p; _q3.set(x, y, z).applyMatrix4(_mi.copy(this.bones[s].matrixWorld).invert()); const X = _q3.x, Y = _q3.y, Z = _q3.z; let up = 1e9, way = 0;
      for (const ch of this.stones[s].chunks) { const dx = ch.x - X, dz = ch.z - Z; if (dx * dx + dz * dz > ch.r * ch.r || ch.y + ch.r < Y) continue; for (const i of ch.list) {
        const ax = P[i] - X, az = P[i + 2] - Z, bx = P[i + 3] - X, bz = P[i + 5] - Z, cx = P[i + 6] - X, cz = P[i + 8] - Z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx; if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const t = u + v + w; if (Math.abs(t) < 1e-9) continue;
        const h = (u * P[i + 1] + v * P[i + 4] + w * P[i + 7]) / t; if (h > Y && h < up) { up = h; way = -t; } } }
      if (up < 1e9 && way > 0) return this.stones[s].name;
    }
    return '';
  }
  /* a line from one place to another goes through some face of him */
  crosses(ax, ay, az, bx, by, bz) {
    const F = this.F, dx = bx - ax, dy = by - ay, dz = bz - az, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    for (let i = 0, o = 0; i < this.n; i++, o += W) {
      if (F[o + 12] > x1 || F[o + 13] < x0 || F[o + 14] > y1 || F[o + 15] < y0 || F[o + 16] > z1 || F[o + 17] < z0) continue; const nx = F[o + 9], ny = F[o + 10], nz = F[o + 11], along_ = dx * nx + dy * ny + dz * nz; if (Math.abs(along_) < 1e-9) continue;
      const t = ((F[o] - ax) * nx + (F[o + 1] - ay) * ny + (F[o + 2] - az) * nz) / along_; if (t < 0 || t > 1) continue; const x = ax + dx * t, y = ay + dy * t, z = az + dz * t; let a = 0, b = 0;
      for (let j = 0; j < 9; j += 3) { const k = (j + 3) % 9, ex = F[o + k] - F[o + j], ey = F[o + k + 1] - F[o + j + 1], ez = F[o + k + 2] - F[o + j + 2], qx = x - F[o + j], qy = y - F[o + j + 1], qz = z - F[o + j + 2], c = (ey * qz - ez * qy) * nx + (ez * qx - ex * qz) * ny + (ex * qy - ey * qx) * nz; if (c > 0) a++; else if (c < 0) b++; } if (!(a && b)) return true;
    }
    return false;
  }
  /* a body is three balls, over the knees, at the waist and at the head: each put out of the faces too steep to stand on */
  push(p, r, feet) {
    let hit = false; const F = this.F, steep = (ny) => ny < HOLDS.foot && ny > -0.94;
    for (const h of [0.55, 1.0, 1.45]) for (let k = 0; k < 2; k++) {
      const y = feet + h, q = this.nearestTo(p.x, y, p.z, 1.1, steep, _a); if (!q) break; const nx = F[q.o + 9], nz = F[q.o + 11], l = Math.hypot(nx, nz); if (l < 0.2) break;
      const side = (p.x - _a.x) * nx + (y - _a.y) * F[q.o + 10] + (p.z - _a.z) * nz; let by = 0;
      /* behind a steep face, and yet over the flat top that the same stone has there, is not within it: a step's side does not push one off the step */
      if (side < 0) { const ax = _a.x, az = _a.z, s = F[q.o + 18], t = this.nearestTo(p.x, y, p.z, q.d + 1e-3, (ny, o) => ny >= HOLDS.foot && F[o + 18] === s, _a), top = t && (p.x - _a.x) * F[t.o + 9] + (y - _a.y) * F[t.o + 10] + (p.z - _a.z) * F[t.o + 11] > 0; _a.x = ax; _a.z = az; if (top) break; by = r + q.d; } else if (q.d < r) by = r - q.d; if (by <= 1e-4) break;
      p.x += nx / l * Math.min(by, 0.6); p.z += nz / l * Math.min(by, 0.6); hit = true;
    }
    return hit;
  }
  blocked(x, y, z, r) { const q = this.nearestTo(x, y, z, 0.4 /* (it was 1.2: and beside a corner of him the eye was told it was in rock, one time in thirteen, and came in on one's neck; Session 4074) */, null, _a); if (!q) return false; if (q.d < r) return true; const o = q.o, F = this.F; return (x - _a.x) * F[o + 9] + (y - _a.y) * F[o + 10] + (z - _a.z) * F[o + 11] < 0; }
  /* which stone someone is on, asked before he has moved: the one under their feet, or the one they left by a jump, for as long as they are near it */
  bearing(a) {
    if (a.zone !== HERE.zone || a.dead && !a.grounded) return null; const g = Grip; if (g.on && a === G.player) return { s: g.s, k: 1 };
    if (a.mode === 'mantle') return a.boarding === this && a.stone >= 0 ? { s: a.stone, k: 1 } : null;
    if (a.grounded) { this.under = -1; const y = this.ground(a.pos.x, a.pos.z, a.pos.y, -1e9); if (this.under >= 0 && Math.abs(y - a.pos.y) < 0.4) { a.stone = this.under; return { s: this.under, k: 1 }; } if (a.pos.y < HERE.floor + 0.7) a.stone = -1; }   /* (a floor that has just turned too steep still carries whoever was on it: they may catch hold) */
    if (!(a.stone >= 0)) return null; const q = this.nearestTo(a.pos.x, a.pos.y + 0.5, a.pos.z, 13, (ny, o) => this.F[o + 18] === a.stone, _a), k = q ? 1 - smooth(4, 13, q.d) : 0; if (k <= 0) a.stone = -1; return k > 0 ? { s: a.stone, k } : null;
  }
}

// ---- hold of him: hand over hand up any face too steep to stand on (made again in Session 4074, on Michael's note that he was hard to climb and clunky)
//   the push        is the way it goes on the screen: up is up the picture and a side is that side of it, whichever way the face looks (`steer`).
//   what stops one  is felt past: a lip, a crease or a gap between two stones is reached over by the hands themselves (`next`), and where nothing is in reach that way they go round by a side (`veer`).
//   nothing drops one but the player: no face within reach is a halt, never a fall. One who walks off an edge of him, or falls by him, catches hold.
//   one who pushes on over the edge of a broken slab   goes over it and climbs down for as long as that push is held. Let go of it, and up is up again.
//   and a map of him   (titan-way.bin) says which way round leads up, when up itself does not (`follow`).
//   a top           is stood on if there is room to stand; a knob is climbed over.
//   sprint          springs from hold to hold, and Space does it once, further. Neither costs stamina: what costs it is holding on while he shakes (actors/titan-fight.js) and striking.
/* `take`: how far from the chest a face is taken by one who runs or falls at it. `wide`: the same for one who has been stopped by it. `off`: how far out the body hangs. `up`, `side`, `down`: metres a second.
   `spring`: how far a leap goes with sprint held, how often, and by Space. `far`: the furthest the hands find the next hold by themselves */
const GRAB = { take: 0.75, wide: 1.5, push: 0.09, chest: 1.12, off: 0.36, up: 1.9, side: 1.2, down: 1.6, spring: [1.7, 0.62, 2.6], far: 3.4 }, mv = [0, 0];
const _r = new V3(), _t = new V3(), _g = new V3(), _f = new V3(), SIDES = [0.6, 1.15, 1.7];
export const Grip = {
  on: false, s: -1, c: new V3(), n: new V3(), m: new V3(0, 0, 1), q: new V3(), wait: 0, push: 0, o: new V3(), way: null, leap: null, still: 0, side: 1, veer: 0, veerT: -9, felt: 0, sprung: 0, quit: false, o0: -1, left: Infinity, low: Infinity, led: null, v: -1,
  frame: { local: (v, out) => out.copy(v).sub(Grip.o), world: (x, y, z, out) => out.set(x, y, z).add(Grip.o), get yaw() { return 0; } },
  /* what is taken hold of; and what may be gone on over, once one holds: nearly a floor, and nearly a roof */
  can: (ny) => ny < HOLDS.foot && ny > -0.8, may: (ny) => ny < 0.9 && ny > -0.86,
  free(p) { return !this.on && G.control && !G.paused && !G.panelOpen && !p.dead && !p.down && !p.act && p.mode === 'move' && !p.gliding && !p.swept && G.t > this.wait; },
  /* the face is one of those his stones hide in one another: there is stone between it and one's breast */
  hid(o, at) { const B = Him.body, F = B.F, p = G.player, x = at.x + F[o + 9] * 0.25, y = at.y + F[o + 10] * 0.25, z = at.z + F[o + 11] * 0.25; if (this.on) return B.crosses(this.c.x + this.n.x * 0.3, this.c.y + this.n.y * 0.3, this.c.z + this.n.z * 0.3, x, y, z); return B.crosses(p.pos.x, p.pos.y + 1, p.pos.z, x, y, z); },
  hold(p, q, at = _a) { const F = Him.body.F; this.c.copy(at); this.n.set(F[q.o + 9], F[q.o + 10], F[q.o + 11]); this.s = F[q.o + 18]; this.o0 = q.o; this.left = Him.body.left(q.o, at); void p; },
  take(p, q) {
    this.hold(p, q); this.o.copy(this.c); this.m.copy(this.n); this.on = true; this.leap = null; this.push = 0; this.k = 0; this.veer = 0; this.led = null; this.low = this.left; this.climbsDown = false; this.quit = false; this.sprung = G.t; this.x0 = p.pos.clone().sub(this.o); if (p.riding) p.riding = null; Object.assign(p, { mode: 'ride', act: null, block: false, armed: false, keepOut: false, target: null, sneak: false, gliding: false, leaping: false, charge: -1 }); p.vel.set(0, 0, 0);
    this.way = wayOf({ p: [[0, -4, 0], [0, 4, 0]], out: [0, 1], y0: 0, step: 0.57 /* (two holds to a reach: longer reaches, not quicker hands) */, kind: 'face', frame: this.frame }); Input.clear('jump'); Input.clear('attack'); G.sound && G.sound.play('step_stone', { at: p.pos, vol: 0.7 });
  },
  /* a top within the hands' reach is gone over: `up` metres over the feet, straight on from a face that looks (hx, hz). `room`: only if there is more of it than a foot's breadth */
  over(p, hx, hz, up, room) {
    const B = Him.body; for (const d of [0.5, 0.85, 1.3]) {
      const x = this.c.x - hx * d, z = this.c.z - hz * d; B.under = -1; const g = B.ground(x, z, p.pos.y + up, -1e9), s = B.under; if (s < 0 || g < p.pos.y + 0.3 || B.ceil(x, z, g + 0.2, g + 1.75) < Infinity || B.engulfs(x, g + 0.6, z) || B.crosses(p.pos.x + hx * 0.1, Math.max(g + 0.9, p.pos.y + 1), p.pos.z + hz * 0.1, x, g + 0.9, z) || B.within(x, g + 0.8, z)) continue;
      if (room) { let n = 0; for (const [a, b] of [[0.7, 0], [0.35, 0.5], [0.35, -0.5]]) if (Math.abs(B.ground(x - hx * a - hz * b, z - hz * a + hx * b, g + 0.3, -1e9) - g) < 0.75) n++; if (n < 2) continue; }
      if (p.riding) p.riding = null; Object.assign(p, { stone: s, boarding: B, mode: 'mantle', u: 0, act: null, block: false, hung: null, man: { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x, y: g, z, secs: 0.45 + 0.25 * sat((g - p.pos.y) / 1.5) } }); this.on = false; this.wait = G.t + 0.1; return true;
    }
    return false;
  },
  stand(p) {
    this.flat = 0; const B = Him.body, x = this.c.x + this.n.x * 0.1, z = this.c.z + this.n.z * 0.1; B.under = -1; const g = B.ground(x, z, this.c.y, -1e9), s = B.under; if (s < 0 || Math.abs(g - this.c.y) > 0.5 || B.ceil(x, z, g + 0.2, g + 1.85) < Infinity || B.within(x, g + 0.9, z)) return false; let n = 0; for (const [a, b] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) if (Math.abs(B.ground(x + a, z + b, g + 0.3, -1e9) - g) < 0.6) n++; if (n < 3) return false;
    Object.assign(p, { stone: s, boarding: B, mode: 'mantle', u: 0, act: null, block: false, hung: null, man: { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x, y: g, z, secs: 0.35 } }); this.on = false; this.wait = G.t + 0.2; return true;
  },
  letGo(p, x = 0, y = 0, z = 0) { this.on = false; this.leap = null; this.wait = G.t + 0.45; this.quit = true; p.hung = null; if (p.mode === 'ride') p.mode = 'move'; p.vel.set(x, y, z); p.grounded = false; p.airT = 0.1; p.stone = this.s; },
  /* with no key but the way: pushed at a face from a standing, flown at in the air, or a floor under one that has turned too steep */
  look(p, dt) {
    if (p.grounded) this.quit = false; if (!this.free(p)) { this.push = 0; return; } const B = Him.body, F = B.F, y = G.cam.yaw, has = Input.move(mv), wx = has ? -Math.sin(y) * mv[1] + Math.cos(y) * mv[0] : 0, wz = has ? -Math.cos(y) * mv[1] - Math.sin(y) * mv[0] : 0, into = (ny, o) => this.can(ny) && wx * F[o + 9] + wz * F[o + 11] < -0.25;
    /* off an edge, or falling by him: caught, unless they let go or leapt off and do not push at him */
    if (!p.grounded && p.stone >= 0 && p.vel.y < 0 && !(p.jumpT > 0)) { const walked = !this.quit && !p.leaping && p.airT < 0.9 && B.ground(p.pos.x, p.pos.z, p.pos.y, HERE.floor) < p.pos.y - 5 /* (a drop one may take is taken: caught by the slab they had walked off, they climbed it again for ever) */, q = (walked || (has && p.vel.y < -3)) && B.nearestTo(p.pos.x, p.pos.y + 0.7, p.pos.z, walked ? 1.6 : 1.2, walked && !has ? (ny) => this.can(ny) && ny > -0.6 : walked ? (ny) => this.can(ny) && ny > -0.6 : into, _a); if (q && !this.hid(q.o, _a)) { this.take(p, q); this.climbsDown = walked && has && B.stones[this.s].name === 'floor'; this.caught = (this.caught || 0) + 1; return; } }
    if (!has) { this.push = 0; return; }
    if (p.grounded && p.stone >= 0 && p.pos.y > HERE.floor + 12 && this.cross(p, wx, wz)) return;
    /* pushed on at an edge, with his side or another top across the gap and in reach: over to it by themselves, with nothing to time or to aim */
    if (p.grounded && p.stone >= 0 && B.ground(p.pos.x + wx * 0.7, p.pos.z + wz * 0.7, p.pos.y + 0.3, -1e9) < p.pos.y - 1.4) {
      for (const s of [1.2, 2, 2.8, 3.6, 4.4]) for (const h of [1.1, 2.2, 0, -1.2]) { const q = B.nearestTo(p.pos.x + wx * s, p.pos.y + h, p.pos.z + wz * s, 0.7, into, _a); if (!q || this.hid(q.o, _a)) continue; _g.copy(_a); const o = q.o; this.take(p, q); this.c.set(p.pos.x, p.pos.y + GRAB.chest, p.pos.z); this.o.copy(this.c); this.n.set(-wx, 0, -wz).normalize(); this.m.copy(this.n); this.x0.set(0, -GRAB.chest, 0); this.k = 1; this.fly(_g, o, 0.25 + 0.09 * s, 0.1 + 0.12 * s); this.leap.out.set(0, 1, 0); return; }
    }
    /* pushed at, and getting nowhere by it: whatever steep thing is before one, from the knee to over the head, is taken or gone up on to. (One who runs by a hand that lies on the floor of the hall in a fight does not mean it: there it takes half a second's push) */
    const l = Math.hypot(wx, wz) || 1, going = (p.vel.x * wx + p.vel.z * wz) / l, stuck = p.grounded && Math.hypot(p.pos.x - (this.px ?? 0), p.pos.z - (this.pz ?? 0)) < 1.3 * dt; this.px = p.pos.x; this.pz = p.pos.z; this.halt = stuck ? (this.halt || 0) + dt : Math.max(0, (this.halt || 0) - dt * 2); void going;
    let q = B.nearestTo(p.pos.x + wx * 0.2, p.pos.y + GRAB.chest, p.pos.z + wz * 0.2, GRAB.take, into, _a);
    if (!q && this.halt > 0.1) for (const h of [GRAB.chest, 0.5, 1.9]) if ((q = B.nearestTo(p.pos.x + wx * 0.3, p.pos.y + h, p.pos.z + wz * 0.3, h === 0.5 ? 0.9 : GRAB.wide, into, _a))) break;
    if (q && this.hid(q.o, _a)) q = null; this.push = q ? this.push + dt : 0; if (!q) return;
    const hand = Him.mind && p.pos.y < HERE.floor + 2.5 && /^(ha|fi|fo)/.test(B.stones[F[q.o + 18]].name); if (this.push < (hand ? 0.5 : p.grounded ? GRAB.push : 0.02)) return;
    const w = Math.hypot(F[q.o + 9], F[q.o + 11]) || 1; this.c.copy(_a); _f.copy(_a); this.push = 0; if (p.grounded && this.over(p, F[q.o + 9] / w, F[q.o + 11] / w, 1.6)) return; _a.copy(_f); if (p.grounded && _a.y < p.pos.y + 0.8) { const r = B.nearestTo(p.pos.x + wx * 0.3, p.pos.y + GRAB.chest, p.pos.z + wz * 0.3, GRAB.wide, into, _a); if (!r) return; q = r; } this.take(p, q);
  },
  /* the hands go from the place held to one further, `to` on face `o`: `secs` of it, out from the stone by `arc` */
  fly(to, o, secs = 0.4, arc = 0.25) { const B = Him.body, inv = _m.copy(B.bones[B.F[o + 18]].matrixWorld).invert(); this.leap = { u: 0, secs, arc, from: this.c.clone(), out: this.m.clone(), s: B.F[o + 18], to: to.clone().applyMatrix4(inv) }; this.s = this.leap.s; Input.clear('jump'); G.sound && G.sound.play(secs > 0.32 ? 'jump' : 'step_stone', { at: G.player.pos, vol: secs > 0.32 ? 0.45 : 0.4 }); },
  /* the way through the air from the place held to another: out from the stone, across, and in; none of it through stone */
  clear(o, to) { const B = Him.body, F = B.F, c = this.c, n = this.n; for (const k of [0.3, 0.9]) { const ax = c.x + n.x * k, ay = c.y + n.y * k, az = c.z + n.z * k, bx = to.x + F[o + 9] * k, by = to.y + F[o + 10] * k, bz = to.z + F[o + 11] * k; if (!B.crosses(ax, ay, az, bx, by, bz) && !B.crosses(bx, by, bz, to.x + F[o + 9] * 0.05, to.y + F[o + 10] * 0.05, to.z + F[o + 11] * 0.05)) return true; } return false; },
  /* the next hold that way (`d`, along the face), from `a` metres to `b`: over a lip, across a gap, out under what juts. The nearest that gets one on */
  next(d, a, b) {
    const B = Him.body, F = B.F; for (let s = a; s <= b + 0.01; s += 0.45) for (const h of [0, 0.8, -0.7, 1.6, 2.4]) {
      if (Math.abs(h) > s + 0.5) continue; _t.copy(this.c).addScaledVector(d, s).addScaledVector(this.n, h); const q = B.nearestTo(_t.x, _t.y, _t.z, 0.65, this.may, _g); if (!q) continue;
      if (_r.subVectors(_g, this.c).dot(d) < Math.max(0.45, s * 0.5) || !this.clear(q.o, _g)) continue;
      return q.o;
    }
    return -1;
  },
  /* off an arm or a hand, for one who pushes on: over to his trunk or his face, wherever that is in reach the way they push. An arm is a way on to him, and never one to be left on */
  cross(p, wx, wz) {
    if ((this.crossT || 0) > G.t) return false; this.crossT = G.t + 0.2; const B = Him.body, F = B.F, st = B.stones[this.on ? this.s : p.stone]; if (!st || st.way) return false; const x = p.pos.x, y = p.pos.y + GRAB.chest, z = p.pos.z, L = [], R = p.pos.y > HERE.floor + 45 ? 10 : 5.5; /* (from high on a raised arm his neck is ten metres off, and the arm itself goes nowhere) */
    for (let i = 0, o = 0; i < B.n; i++, o += W) { const l = B.left(o); if (l > 70 || !this.may(F[o + 10]) || F[o + 12] > x + R || F[o + 13] < x - R || F[o + 14] > y + R || F[o + 15] < y - R || F[o + 16] > z + R || F[o + 17] < z - R) continue; nearest(x, y, z, F, o, _g); const dx = _g.x - x, dy = _g.y - y, dz = _g.z - z, d = Math.hypot(dx, dy, dz); if (d < R && dx * wx + dz * wz > (d < 5.5 ? -0.2 : 0.35) * d) L.push([d + l * 0.05, o, _g.x, _g.y, _g.z, d]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, o, a, b, c, d] of L.slice(0, 8)) {
      const hx = F[o + 9] * 0.3, hy = F[o + 10] * 0.3, hz = F[o + 11] * 0.3; if (B.crosses(x, y + 0.3, z, a + hx, b + hy + 0.2, c + hz)) continue; _g.set(a, b, c);
      if (!this.on) { this.hold(p, { o }, _g); this.take(p, { o }); this.c.set(x, y, z); this.o.copy(this.c); this.n.set(-wx, 0, -wz).normalize(); this.m.copy(this.n); this.x0.set(0, -GRAB.chest, 0); this.k = 1; _g.set(a, b, c); } this.fly(_g, o, 0.25 + 0.075 * d, 0.1 + 0.12 * d); this.leap.out.set(0, 1, 0); return true;
    }
    return false;
  },
  /* on to the map of him: the corner, near the place held, that has least left to go for how far off it is. -1 where there is none */
  join() { const B = Him.body, F = B.F, c = this.c; let v = -1, best = 1e9; for (let i = 0, o = 0; i < B.n; i++, o += W) { const st = B.stones[F[o + 18]]; if (!st.way || F[o + 12] > c.x + 2.5 || F[o + 13] < c.x - 2.5 || F[o + 14] > c.y + 2.5 || F[o + 15] < c.y - 2.5 || F[o + 16] > c.z + 2.5 || F[o + 17] < c.z - 2.5) continue; const t = F[o + 19] * 3; for (let j = 0; j < 3; j++) { const l = st.way[t + j]; if (l === Infinity) continue; const d = Math.hypot(F[o + j * 3] - c.x, F[o + j * 3 + 1] - c.y, F[o + j * 3 + 2] - c.z), k = l * 0.3 + d * (F[o + 18] === this.s ? 1 : 1.5) * 2; if (d < 2.5 && k < best) { best = k; v = st.ids[t + j]; } } } return v; },
  /* one step of the map's way: from corner to corner of him, and over the air where it goes from one stone to another */
  follow(by, p) {
    const B = Him.body, M = Him.map; if (this.v < 0) { this.v = this.join(); if (this.v < 0) return 0; }
    for (let k = 0; k < 4; k++) { _g.fromArray(M.pos, this.v * 3).applyMatrix4(B.bones[M.stone[this.v * 4]].matrixWorld); if (_g.distanceTo(this.c) > 0.12) break; const nx = M.next[this.v]; if (nx === 65535) return 0; this.v = nx; }
    _d.subVectors(_g, this.c); const d = _d.length(); if (d > 1.9) { const q = B.nearestTo(_g.x, _g.y, _g.z, 0.5, null, _a); if (q) { this.fly(_g, q.o, 0.2 + 0.09 * d, 0.2); return -1; } } _d.multiplyScalar(1 / Math.max(d, 1e-6));
    _t.copy(this.c).addScaledVector(_d, Math.min(by, d)); const F = B.F, n = this.n, q = B.nearestTo(_t.x, _t.y, _t.z, 0.8, (ny, o) => F[o + 9] * n.x + ny * n.y + F[o + 11] * n.z > -0.2, _a) || B.nearestTo(_t.x, _t.y, _t.z, 0.8, null, _a); if (q) this.hold(p, q, _t); else this.c.copy(_t); return by;
  },
  /* the way a push goes, along the face held: the picture's up and its right, laid on the stone. Looked at from the edge, where a side is neither, it is the climber's own */
  steer(ux, uy, out) {
    const y = G.cam.yaw, P2 = clamp(G.cam.pitch, -0.55, 1.2), sp = Math.sin(P2), cp = Math.cos(P2), n = this.n, lay = (v) => v.addScaledVector(n, -v.dot(n));
    _w.set(Math.cos(y), 0, -Math.sin(y)); _u.set(-Math.sin(y) * sp, cp, -Math.cos(y) * sp); _d.set(0, 1, 0).cross(n); const own = _d.dot(_w) < 0 ? -1 : 1; lay(_w); if (_w.length() < 0.4) _w.copy(_d).multiplyScalar(own); _w.normalize(); lay(_u); if (_u.lengthSq() < 0.05) _u.set(0, 1, 0), lay(_u); _u.normalize();
    return out.set(0, 0, 0).addScaledVector(_u, uy).addScaledVector(_w, ux).normalize();
  },
  /* so far that way along the stone, if there is stone there: how much of it was got */
  step(d, by) { const B = Him.body, F = B.F, n = this.n; _t.copy(this.c).addScaledVector(d, by); const q = B.nearestTo(_t.x, _t.y, _t.z, 0.5, (ny, o) => this.may(ny) && F[o + 9] * n.x + ny * n.y + F[o + 11] * n.z > 0.15 /* (round a corner, but never from a shelf to the roof over it and back: that is a reach) */, _g); if (!q) return 0; const got = _r.subVectors(_g, this.c).dot(d); if (got < by * 0.4 || this.hid(q.o, _g)) return 0; this.hold(null, q, _g); return got; },
  /* carried: the place held goes where its stone has gone */
  carried(d) { this.c.applyMatrix4(d); this.n.transformDirection(d); this.m.transformDirection(d); this.o.applyMatrix4(d); if (this.leap) { this.leap.from.applyMatrix4(d); this.leap.out.transformDirection(d); } },
  /* within the skin of his trunk or his heads, however one came there (they are hollow, and overlap): out, on to the nearest corner of him that is in the open */
  freed(p, dt) {
    if (p.stone < 0 && !this.on || p.dead || this.leap || (this.inT = (this.inT || 0) + dt) < 0.4) return false; this.inT = 0; const B = Him.body, at = B.within(p.pos.x, p.pos.y + 1.1, p.pos.z); this.ins = at && at !== 'floor' ? (this.ins || 0) + 1 : 0; if (this.ins < 2 || !(this.on || this.free(p))) return false;
    if (!this.on) { this.c.set(p.pos.x, p.pos.y + GRAB.chest, p.pos.z); this.s = p.stone; } let v = -1, best = 1e9; const M = Him.map; if (!M.next) return false;
    if (!/^(hips|chest|head)$/.test(at)) { /* the crook of an arm closes on whoever is in it as the arm folds: out to the nearest face of it, with air before it */ const F = B.F, L = []; for (let i = 0, o = 0; i < B.n; i++, o += W) { if (!this.may(F[o + 10]) && F[o + 10] < 0.64) continue; const x = (F[o] + F[o + 3] + F[o + 6]) / 3, y = (F[o + 1] + F[o + 4] + F[o + 7]) / 3, z = (F[o + 2] + F[o + 5] + F[o + 8]) / 3, d = Math.hypot(x - this.c.x, y - this.c.y, z - this.c.z); if (d < 7) L.push([d, o, x, y, z]); } L.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, o, x, y, z] of L) { if (++n > 60) break; if (B.within(x + F[o + 9] * 0.8, y + F[o + 10] * 0.8, z + F[o + 11] * 0.8)) continue; _g.set(x, y, z); return this.outOf(p, o); } return false; }
    for (let i = 0; i < M.next.length; i++) { if (M.next[i] === 65535) continue; _t.fromArray(M.pos, i * 3).applyMatrix4(B.bones[M.stone[i * 4]].matrixWorld); const d = _t.distanceToSquared(this.c); if (d < best) { best = d; v = i; _g.copy(_t); } } if (v < 0) return false; const q = B.nearestTo(_g.x, _g.y, _g.z, 0.5, null, _a); if (!q) return false;
    return this.outOf(p, q.o);
  },
  outOf(p, o) {
    if (!this.on) { const g = _g.clone(); this.take(p, { o }); _g.copy(g); this.c.set(p.pos.x, p.pos.y + GRAB.chest, p.pos.z); this.o.copy(this.c); this.x0.set(0, -GRAB.chest, 0); this.k = 1; } this.ins = 0; this.out = (this.out || 0) + 1; this.fly(_g, o, 0.3, 0); return true;
  },
  update(dt) {
    const p = G.player, B = Him.body; this.freed(p, dt); if (!this.on) { if (p.zone === HERE.zone) this.look(p, dt); return; }
    if (p.mode !== 'ride' || p.dead || p.down || p.zone !== HERE.zone) { this.on = false; p.hung = null; return; }
    const has = G.control && !G.paused && Input.move(mv), run = Input.down('sprint'), y0 = this.c.y, was = _p.copy(this.c), w0 = this.gone || 0; this.k = Math.min(1, (this.k || 0) + dt / 0.2);
    if (this.leap) {
      const l = this.leap; l.u += dt / l.secs; _b.copy(l.to).applyMatrix4(B.bones[l.s].matrixWorld); const e = smooth(0, 1, l.u), a = Math.sin(Math.PI * sat(e)) * l.arc; this.c.lerpVectors(l.from, _b, e).addScaledVector(l.out, a);
      if (l.u >= 1) { this.leap = null; this.sprung = G.t; const q = B.nearestTo(_b.x, _b.y, _b.z, 1.2, this.may, _a); if (q) this.hold(p, q); else this.c.copy(_b); }
    } else {
      const uy = has && Math.abs(mv[1]) > 0.25 ? mv[1] : 0, ux = has && Math.abs(mv[0]) > 0.25 ? mv[0] : 0, h = Math.hypot(this.n.x, this.n.z) || 1, hx = this.n.x / h, hz = this.n.z / h;
      if (Input.buffered('dodge', 0.13)) { this.letGo(p, hx, 0, hz); return; }
      if (ux || uy) {
        if (this.climbsDown) _d.set(0, -1, 0).addScaledVector(this.n, this.n.y).normalize(); else this.steer(ux, uy, _d); const up = _d.y, to = _f.copy(_d), pace = (up > 0.5 ? GRAB.up : up < -0.5 ? GRAB.down : GRAB.side) * (run ? 1.2 : 1) * this.k * (this.climbsDown ? 1.6 : 1), by = pace * dt;
        /* what is no steeper than a stair is walked, not climbed: they get up on it */
        this.flat = this.n.y > 0.7 && !this.climbsDown ? (this.flat || 0) + dt : 0; if (this.flat > 0.3 && this.stand(p)) return;
        /* a top within the hands' reach is gone over; and down is down on to whatever floor the feet meet */
        if (up > 0.35 && this.over(p, hx, hz, 1.6, this.n.y < 0.7)) return;
        if (up < -0.35) { B.under = -1; const g = B.ground(p.pos.x, p.pos.z, p.pos.y + 0.25, HERE.floor); if (g > p.pos.y - (this.climbsDown ? (this.n.y < -0.3 ? 10 : 3) /* (the last of it is dropped, and more where the slab leans in under them) */ : 0.12)) { const s = B.under; this.letGo(p); this.quit = false; if (g > p.pos.y - 0.3) { p.pos.y = g; p.grounded = true; p.airT = 0; } else p.softFall = true; if (s >= 0) p.stone = s; return; } }
        if (Input.buffered('jump', 0.13)) { const o = up > -0.4 ? this.next(to, 1.5, GRAB.far + 0.6) : -1; if (o >= 0) { this.fly(_g, o, 0.42, 0.3); return this.hang(p, dt); } if (up <= -0.4) { this.letGo(p, hx * 3.4, 3.6, hz * 3.4); return; } }
        /* sprint held: from hold to hold by springs, wherever the stone runs on */
        if (run && up > -0.3 && this.k >= 1 && !this.veer && G.t - this.sprung > GRAB.spring[1] - 0.3) { this.sprung = G.t; const o = this.next(to, GRAB.spring[0], GRAB.spring[0]); if (o >= 0) { this.fly(_g, o, 0.34, 0.16); return this.hang(p, dt); } }
        if (!this.climbsDown && up > -0.4 && this.c.y > HERE.floor + 12 && this.cross(p, -hx * Math.abs(uy) + _w.x * ux, -hz * Math.abs(uy) + _w.z * ux)) return this.hang(p, dt);
        /* straight on; or, past what is in the way, the hands feel for the next hold; or round it, by the side one is already going round it by */
        if (G.t - this.veerT > 0.35) this.veer = 0; const rises = B.stones[this.s].way && uy > 0.4 && Math.abs(ux) < 0.6 && !this.climbsDown, l0 = rises && this.o0 >= 0 ? this.left : Infinity; if (l0 < this.low) this.low = l0;
        /* up is straight up for as long as that leads up. Stopped, or come into a corner that leads nowhere, the hands go the way the map of him has, until there is a good stretch less to go */
        if (this.led !== null && (!rises || l0 < this.led - 2.5)) { this.led = null; this.low = l0; } if (rises && this.led === null && l0 < Infinity && l0 > this.low + 1.8) { this.led = this.low + 1; this.v = -1; }
        let got = this.led !== null || this.veer ? 0 : this.step(to, by);
        if (!got && rises) {
          if (this.led === null) { this.led = l0 < Infinity ? l0 : 1e6; this.v = -1; } got = this.follow(by, p); if (got < 0) return this.hang(p, dt); if (got) this.veer = 0; else this.v = -1;
        }
        if (!got) {
          this.felt -= dt; if (this.felt <= 0) { this.felt = 0.12; const o = this.next(to, 0.5, GRAB.far); if (o >= 0) { this.veer = 0; this.fly(_g, o, 0.2 + 0.09 * _g.distanceTo(this.c), 0.2); return this.hang(p, dt); } }
          for (const e of [1, -1]) { for (const a of SIDES) { _d.copy(to).applyAxisAngle(this.n, a * this.side * e); if ((got = this.step(_d, by))) { if (e < 0) this.side = -this.side; this.veer = a; if (a > 1 || G.t - this.veerT > 0.35) this.veerT = G.t; break; } } if (got) break; }
        }
        if (!got && this.climbsDown) { this.letGo(p, hx * 1.5, 0, hz * 1.5); return; }
      } else if ((this.climbsDown = false) || Input.buffered('jump', 0.13)) { this.letGo(p, hx * 3.4, 3.6, hz * 3.4); G.sound && G.sound.play('jump', { at: p.pos, vol: 0.6 }); return; }
      this.gone = w0 + was.distanceTo(this.c); if (Math.floor(this.gone / 0.55) !== Math.floor(w0 / 0.55)) G.sound && G.sound.play('step_stone', { at: p.pos, vol: 0.25 });
    }
    this.still = has && Math.abs(this.c.y - y0) < 0.1 * dt ? this.still + dt : 0; this.hang(p, dt);
  },
  /* the body: hung from the place held, its face to the stone. The stone's corners are not the body's: it comes round to a new face in a fifth of a second */
  hang(p, dt) {
    this.m.lerp(this.n, 1 - Math.exp(-9 * dt)); if (this.m.lengthSq() < 0.01) this.m.copy(this.n); this.m.normalize(); const m = this.m, h = Math.hypot(m.x, m.z); if (h > 0.25) { this.hx = m.x / h; this.hz = m.z / h; } else if (this.hx === undefined) { this.hx = 0; this.hz = 1; } const hx = this.hx, hz = this.hz;
    const e = smooth(0, 1, this.k), lean = clamp(m.y, -0.7, 0.8), off = GRAB.off + Math.max(0, -lean) * 0.5; _b.set(this.c.x + hx * off, this.c.y - GRAB.chest, this.c.z + hz * off); if (e < 1) { _d.copy(this.x0).add(this.o); _b.lerpVectors(_d, _b, e); }
    p.pos.copy(_b); p.vel.set(0, 0, 0); p.yaw = Math.atan2(hx, hz); p.grounded = true; p.airT = 0; p.deck = Him.body; p.deckK = 1; p.stone = this.s; p.hung = this.way;
    /* and its hands' line, up the face through that place, in a frame that goes with the stone */
    _u.set(0, 1, 0).addScaledVector(m, -m.y).normalize(); const s = 1 / Math.max(_u.y, 0.3); _d.copy(this.c).sub(this.o); const P2 = this.way.p; for (const [i, k] of [[0, -4], [1, 4]]) { P2[i][0] = _d.x + _u.x * k * s; P2[i][1] = _d.y + _u.y * k * s; P2[i][2] = _d.z + _u.z * k * s; } this.way.out[0] = hx; this.way.out[1] = hz; this.way.lo = P2[0][1]; this.way.hi = P2[1][1];
  },
};

// ---- himself
const _s = new V3(), _e = new V3(), _w2 = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _p = new V3(), _m1 = new M4(), _m2 = new M4();
/* a stone laid from `a` to `b` with its elbow's side toward `pole` */
export const along = (a, b, pole, out) => { _x.subVectors(b, a).normalize(); _z.crossVectors(_x, pole).normalize(); _y.crossVectors(_z, _x); return out.makeBasis(_x, _y, _z).setPosition(a); };
/* what each arm is at rest, in the hall's metres: its joints, and the frames its stones were carved in */
export const ARMS = ORDER.map(([i, s]) => { const Y = new M4().makeRotationY(i * A3), at = (v) => new V3(v[0] * s, v[1], v[2]).applyMatrix4(Y), sh = at(ARM.sh), el = at(ARM.el), wr = at(ARM.wr), line = wr.clone().sub(sh).normalize(), pole = el.clone().sub(sh); pole.addScaledVector(line, -pole.dot(line)).normalize(); return { i, s, n: i + (s > 0 ? 'R' : 'L'), Y, Yi: Y.clone().invert(), sh, el, wr, palm: at(ARM.palm), pole, l1: sh.distanceTo(el), l2: el.distanceTo(wr), up: along(sh, el, pole, new M4()).clone().invert(), fo: along(el, wr, pole, new M4()).clone().invert() }; });
export const Him = {
  body: null, t: 0, rate: 1, waves: [], look: 0, over: 0, mind: null /* the fight, while there is one (actors/titan-fight.js): it poses him in the clock's place */, up: 0 /* how far the rock over him has gone up */, bears: null,
  /* which of his faces are awake (`wake`, `sleep`). One that sleeps does not turn, its eyes are dark, and its two arms never let go of the rock; asleep in all three he is a statue */
  awake: [true, true, true], shine: [0, 0, 0],
  build(g) {
    const n0 = new DataView(BYTES).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(BYTES, 4, n0))); let o = 4 + n0; const idx = new Uint16Array(BYTES, o, H.index); o += H.index * 2; const q = new Int16Array(BYTES.slice(o, o + H.verts * 6)); o += H.verts * 6; const nor = new Int8Array(BYTES, o, H.verts * 3); o += H.verts * 3; const k3 = new Uint8Array(BYTES, o, H.verts * 3);
    const pos = Float32Array.from(q, (v) => v * H.scale), si = new Uint8Array(H.verts * 4), sw = new Uint8Array(H.verts * 4), B = this.body = new Body(); B.bones = []; B.stones = []; let v = 0, at = 0;
    H.parts.forEach((r, s) => {
      for (let i = v; i < v + r.v; i++) { si[i * 4] = s; sw[i * 4] = 255; } v += r.v; const p = new Float32Array(r.i * 3), ids = new Uint16Array(r.i), way = WAY && /^(floor|hips|chest|head)$/.test(r.n) ? new Float32Array(r.i) : null, cells = new Map(); let x = 0, y = 0, z = 0;
      for (let i = 0; i < r.i; i++) ids[i] = idx[at + i]; if (way) for (let i = 0; i < r.i; i++) { const d = WAY[idx[at + i]]; way[i] = d === 65535 ? Infinity : d / 20; }
      for (let i = 0; i < r.i; i += 3) { for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) p[(i + j) * 3 + k] = pos[idx[at + i + j] * 3 + k]; const key = [0, 1, 2].map((k) => Math.floor((p[i * 3 + k] + p[i * 3 + 3 + k] + p[i * 3 + 6 + k]) / 24)).join(); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(i * 3); x += p[i * 3]; y += p[i * 3 + 1]; z += p[i * 3 + 2]; }
      const chunks = [...cells.values()].map((list) => { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of list) for (let j = 0; j < 9; j++) { a[j % 3] = Math.min(a[j % 3], p[i + j]); b[j % 3] = Math.max(b[j % 3], p[i + j]); } return { list, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, r: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 }; });
      at += r.i; B.stones.push({ name: r.n, p, way, ids, chunks, c: new V3(x, y, z).multiplyScalar(3 / r.i) }); const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; B.bones.push(b); });
    this.map = { pos, stone: si, next: NEXT }; const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(idx.slice(), 1)); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor.slice(), 3, true)); { const w = new Uint8Array(pos.length / 3); if (MARK) w.set(MARK.subarray(0, w.length)); geo.setAttribute('aWay', new THREE.BufferAttribute(w, 1, true)); } geo.setAttribute('aK', new THREE.BufferAttribute(k3.slice(), 3, true)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    const mesh = this.mesh = new THREE.SkinnedMesh(geo, stone()); mesh.bind(new THREE.Skeleton(B.bones, B.stones.map(() => new M4())), new M4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'titan'; g.add(mesh); if (HOLD) mesh.add(this.holds = carved(HOLD, mesh.skeleton));
    this.no = Object.fromEntries(B.stones.map((s, i) => [s.name, i])); this.old = B.bones.map(() => new M4()); B.zone = HERE.zone; /* (he may have been told his hall before his shape had come: built into the trial's own, he was no floor and no wall in the other, and nobody could stand on him there: Session 4071) */ this.at = new M4().makeRotationY(TITAN.yaw).setPosition(TITAN.x, HERE.floor, TITAN.z); this.inv = this.at.clone().invert(); this.pose(0); this.keep();
  },
  /* told where he is: the zone he is in, the group he is drawn in, the height of its floor at his feet, and his load over that. Called again, he is taken from the one hall to the other */
  stand({ zone = ZONE, group, floor = 0, load = TITAN.load }) {
    const was = this.body; if (was && zone !== HERE.zone) { Grip.on = false; was.lift(); was.zone = zone; } Object.assign(HERE, { zone, floor, load }); if (!was) { if (!BYTES) { this.waits = { zone, group, floor, load }; bring(); } else this.build(group); return; } if (group && this.mesh.parent !== group) group.add(this.mesh);
    this.at.makeRotationY(TITAN.yaw).setPosition(TITAN.x, floor, TITAN.z); this.inv.copy(this.at).invert(); this.pose(this.t); this.keep();
  },
  /* nobody is ever inside him (his note, 29 Dec 2026). Asked after every body has been stepped, whatever they were doing: whose middle is within a stone is put out of its nearest face that has air before it, there and then, so it is never more than a step's worth */
  outside(p) {
    const B = this.body; if (!B || G.zone !== HERE.zone || p.zone !== HERE.zone || !B.n && !p.swept) return; const mid = p.dead || p.down ? 0.5 : 1, x = p.pos.x, y = p.pos.y + mid, z = p.pos.z; if (y > 125 || !B.within(x, y, z)) { this.wasAt = (this.wasAt || new V3()).copy(p.pos); this.wasT = G.t; return; }
    if (!B.n) B.gather(p.pos); const F = B.F, L = []; for (let i = 0, o = 0; i < B.n; i++, o += W) { nearest(x, y, z, F, o, _a); const d = _a.distanceToSquared(_b.set(x, y, z)); L.push([Grip.on && !Grip.leap && !Grip.may(F[o + 10]) ? d + 12 : d /* (one who climbs is put out to where there is still a hold, if there is one within three metres or so) */, o]); } L.sort((a, b) => a[0] - b[0]);
    let n = 0; for (const [, o] of L) { if (++n > 400) break; nearest(x, y, z, F, o, _a); const ny = F[o + 10], off = ny > HOLDS.foot ? mid : 0.42, X = _a.x + (ny > HOLDS.foot ? 0 : F[o + 9] * off), Y = Math.max(HERE.floor + mid, _a.y + (ny > HOLDS.foot ? off + 0.02 : ny * off)), Z = _a.z + (ny > HOLDS.foot ? 0 : F[o + 11] * off); if (B.within(X, Y, Z)) continue;
      p.pos.set(X, Y - mid, Z); const v = p.vel.x * F[o + 9] + p.vel.y * ny + p.vel.z * F[o + 11]; if (v < 0) { p.vel.x -= v * F[o + 9]; p.vel.y -= v * ny; p.vel.z -= v * F[o + 11]; }
      if (Grip.on && !Grip.leap) { if (Grip.may(ny)) Grip.hold(p, { o }, _a); else Grip.letGo(p, F[o + 9] * 2, ny > 0 ? 1 : 0, F[o + 11] * 2); } this.put_ = (this.put_ || 0) + 1; return;
    }
    /* shut in between parts of him, with no face near that looks on air: straight out from the middle of him, as far as it takes */
    if (Grip.on) Grip.letGo(p); const m = B.bones[this.no.chest].matrixWorld.elements, dx = x - m[12] || 0.01, dz = z - m[14], l = Math.hypot(dx, dz); for (let d = 1; d < 60; d += 1) { const X = x + dx / l * d, Z = z + dz / l * d; if (B.within(X, y, Z)) continue; p.pos.set(X, p.pos.y, Z); p.vel.set(dx / l * 4, 0, dz / l * 4); p.softFall = true; p.stone = -1; this.put_ = (this.put_ || 0) + 1; return; }
  },
  /* nor is the eye: it comes in along its own line, toward whoever it looks at, until it is in the open */
  eyed(p, cam) {
    const B = this.body; if (!B || G.zone !== HERE.zone || G.panelOpen || this.seen /* (before his face the fight lets one be seen through him, from further back: actors/titan-eyes.js) */) return; const c = cam.position; if (!B.within(c.x, c.y, c.z)) return; const hx = p.pos.x, hy = p.pos.y + (p.down || p.dead ? 0.5 : 1), hz = p.pos.z; _a.copy(c);
    for (let t = 0.92; t > 0.02; t -= 0.08) { c.set(hx + (_a.x - hx) * t, hy + (_a.y - hy) * t, hz + (_a.z - hz) * t); if (!B.within(c.x, c.y, c.z)) { cam.updateMatrixWorld(); return; } } c.set(hx, hy, hz); cam.updateMatrixWorld();
  },
  keep() { for (let i = 0; i < this.old.length; i++) this.old[i].copy(this.body.bones[i].matrixWorld); },
  pose(t) {
    const p = poseAt(t), B = this.body, set = (n, m) => B.bones[this.no[n]].matrixWorld.multiplyMatrices(this.at, m), one = _m1.identity(), who = ORDER[p.arm]; set('floor', one); set('hips', one);
    /* the chest leans after the hand that has gone down, and trembles with what the other five hold; the heads stay upright under the load and grind along it */
    const up = rise(), Y = ARMS.find((a) => a.i === who[0]).Y, shiver = 0.0035 * p.down * Math.sin(t * 9.1) * Math.sin(t * 2.3), C = this.C || (this.C = new M4()); C.makeTranslation(PIVOT[0], PIVOT[1] + up * LIFT, PIVOT[2]).multiply(Y).multiply(_m2.makeRotationX(p.lean + shiver)).multiply(_m2.makeRotationZ(-who[1] * 0.03 * p.down)).multiply(_m2.copy(Y).invert()).multiply(_m2.makeTranslation(-PIVOT[0], -PIVOT[1], -PIVOT[2])); set('chest', C);
    _a.set(...NECK).applyMatrix4(C); _m2.makeRotationY(this.look).setPosition(_a.x, up * LIFT, _a.z); set('head', _m2); this.over = 0;
    ARMS.forEach((A, k) => {
      const mine = k === p.arm, S2 = _s.copy(A.sh).applyMatrix4(C), H = _m1.identity();
      if (mine) { _b.set(p.palm.x * A.s, p.palm.y + up * smooth(63, ARM.palm[1], p.palm.y), p.palm.z).applyMatrix4(A.Y); H.makeTranslation(_b.x, _b.y, _b.z).multiply(A.Y).multiply(_m2.makeRotationX(p.pitch)).multiply(A.Yi).multiply(_m2.makeTranslation(-A.palm.x, -A.palm.y, -A.palm.z)); } else if (up) H.makeTranslation(0, up, 0);
      _w2.copy(A.wr).applyMatrix4(H); _d.subVectors(_w2, S2); let d = _d.length(); const most = A.l1 + A.l2 - 0.02; if (d > most) { this.over = Math.max(this.over, d - most); d = most; } _d.normalize();
      _p.copy(A.pole); if (mine) { _n.set(A.s, 0.25, -0.35).applyMatrix4(_m2.copy(A.Y)); _p.lerp(_n.multiplyScalar(A.pole.length()), smooth(98, 60, p.palm.y)); } _p.addScaledVector(_d, -_p.dot(_d)).normalize();
      const c = (d * d + A.l1 * A.l1 - A.l2 * A.l2) / (2 * d), h = Math.sqrt(Math.max(0, A.l1 * A.l1 - c * c)); _e.copy(S2).addScaledVector(_d, c).addScaledVector(_p, h);
      set('ha' + A.n, H); { /* the fingers, about the line of the knuckles */ const kn = _a.set((ARM.palm[0] - 0.5) * A.s, ARM.palm[1], ARM.palm[2] + 2.9).applyMatrix4(A.Y); _m2.copy(H).multiply(new M4().makeTranslation(kn.x, kn.y, kn.z)).multiply(A.Y).multiply(new M4().makeRotationX(mine ? -p.curl : 0)).multiply(A.Yi).multiply(new M4().makeTranslation(-kn.x, -kn.y, -kn.z)); set('fi' + A.n, _m2); }
      const pole = _u.copy(_p); set('up' + A.n, along(S2, _e, pole, _m2).multiply(A.up)); set('fo' + A.n, along(_e, _w2, pole, _m2).multiply(A.fo));
    });
  },
  /* the rock overhead goes up off him by so much (the third weight is down), or comes back */
  lift(by) { this.up = by; if (this.rock) { this.rock.position.y = by; this.rock.updateMatrix(); } rock.y0 = TITAN.load + by; if (HERE.zone !== ZONE && this.bears) this.bears(TITAN.load + by); /* (another hall moves its own: world/mark-gatehall-fight.js) */ },
  /* a place on him: a stone by name, and a point of it as he holds the load; the floor that is there, in the hall */
  spot(name, x, y, z) { const B = this.body; _d.set(x, y, z).applyMatrix4(B.bones[this.no[name]].matrixWorld); B.gather(_d); const g = B.ground(_d.x, _d.z, _d.y + 3, -1e9); return g < -1e8 ? null : new V3(_d.x, g, _d.z); },
  put(name, at, yaw) { const q = this.spot(name, ...at), p = G.player; if (!q) return false; Grip.on = false; p.hung = null; p.mode = 'move'; p.act = null; p.pos.copy(q); p.vel.set(0, 0, 0); p.grounded = true; p.stone = this.no[name]; if (yaw !== undefined) { p.yaw = yaw; G.cam.yaw = yaw; } G.cam.init = false; this.body.gather(p.pos); return true; },
  go(t) { this.t = t; this.facing(0, true); this.pose(t); this.keep(); this.did = P.does; this.waves.length = 0; if (G.player) this.body.gather(G.player.pos); },
  /* the face that is nearest turns to whoever is there, at the pace of a millstone; not while they stand on his heads */
  /* how far his heads must turn for the nearest face that is awake to look that way */
  nearest(want) { let b = 9; for (let i = 0; i < 3; i++) if (this.awake[i]) { const d = angDelta(this.look + i * A3, want); if (Math.abs(d) < Math.abs(b)) b = d; } return b === 9 ? 0 : b; },
  sleep() { this.awake.fill(false); this.shine.fill(0); this.turn = 0; const u = ((this.t % TURN) + TURN) % TURN; if (u < WHEN.lowers) { this.t -= u + 0.5; this.did = 'holds'; } },
  /* a face wakes: its eyes light, slowly, and from then on it looks for whoever is there. `quiet`: with no sound */
  wake(i, quiet) { if (this.awake[i] && this.shine[i]) return; this.awake[i] = true; this.shine[i] = 1; if (!quiet && this.body) { const a = i * A3 + this.look; _a.set(Math.sin(a) * 15, 71, Math.cos(a) * 15).applyMatrix4(this.at); say('giant_wake', _a.x, _a.y, _a.z, 1.4, 0.42 + 0.07 * i); say('giant_hum', _a.x, _a.y, _a.z, 0.8, 0.4); G.cam.shake(0.25); } },
  /* his round, but for the arms of a face that sleeps: those are passed over, and with none awake he keeps his hold */
  clock(dt) { const was = Math.floor(this.t / TURN), u = this.t - was * TURN; let to = this.t + dt; if (u >= WHEN.holds || Math.floor(to / TURN) > was) { let k = was + 1, n = 0; while (n < 6 && !this.awake[ORDER[((k % 6) + 6) % 6][0]]) { k++; n++; } if (n === 6) to = Math.min(to, was * TURN + TURN - 0.1); else if (Math.floor(to / TURN) > was) to = k * TURN; } this.t = to; for (let i = 0; i < 3; i++) LIT.uEye.value[i] = damp(LIT.uEye.value[i], this.shine[i], 0.9, dt); },
  facing(dt, now) { const p = G.player; if (!p) return; _a.copy(p.pos).applyMatrix4(this.inv); if (this.body && this.body.stones[p.stone] && p.stone === this.no.head) { this.turn = 0; return; } const want = Math.atan2(_a.x, _a.z), off = this.nearest(want); if (now) { this.look += off; this.turn = 0; return; } const to = clamp(off * 0.35, -0.13, 0.13) * (Math.abs(off) < 0.05 ? 0 : 1); this.turn = (this.turn || 0) + clamp(to - (this.turn || 0), -0.06 * dt, 0.06 * dt); this.look += this.turn * dt; },
  /* a thing he does, felt: dust from the rock overhead, a ring over the floor from where a hand has come down, the ground's shake */
  felt(k, x, y, z, shake) { const p = G.player, on = p.stone >= 0 && (p.deck === this.body || Grip.on), d = on ? 30 : Math.hypot(p.pos.x - x, p.pos.y - y, p.pos.z - z); G.cam.shake(clamp(shake * (1 - d / 160), 0, 0.9)); if (G.fx && !G.noDraw) for (let i = 0; i < 60 * k; i++) { const a = Math.random() * TAU, r = Math.random() * 7; G.fx.soft.emit(x + Math.cos(a) * r, y + Math.random(), z + Math.sin(a) * r, Math.cos(a) * 3, -1 - Math.random() * 3, Math.sin(a) * 3, 3 + Math.random() * 2, 1.4, 0.3, 0.3, 0.32, 0.13, 0.25, 1.3, 1.2); } },
  event(what) {
    const A = ARMS[P.arm], e = _a.copy(A.palm).applyMatrix4(this.body.bones[this.no['ha' + A.n]].matrixWorld), x = e.x, y = e.y, z = e.z;
    if (what === 'loosens') { say('giant_drag', x, y, z, 1.2, 0.3); this.felt(1, x, y, z, 0.35); } else if (what === 'lowers') say('giant_lift', x, y, z, 1, 0.32); else if (what === 'rests') { say('giant_slam', x, y, z, 1.1, 0.55); this.felt(0.6, x, y, z, 0.4); } else if (what === 'lifts') { say('giant_drag', x, y, z, 1.1, 0.34); say('giant_lift', x, y, z, 0.9, 0.36); } else if (what === 'waits') say('giant_drag', x, y, z, 0.6, 0.45); else if (what === 'holds') { say('giant_slam', x, y, z, 1.6, 0.42); say('giant_fall', x, y, z, 0.8, 0.5); this.felt(2, x, y, z, 0.75); }
  },
  /* between the rock overhead and what rises to it nobody stays: thrown out and down, with the air to open a glider in */
  crush(p) { const B = this.body, on = Grip.on || p.stone >= 0; if (!on || p.dead || p.pos.y < HERE.floor + HERE.load - 2.2 || Math.abs(p.pos.x - TITAN.x) > LOAD || Math.abs(p.pos.z - TITAN.z) > LOAD) return; const x = p.pos.x - TITAN.x, z = p.pos.z - TITAN.z, l = Math.hypot(x, z) || 1; if (p.pos.y > HERE.floor + HERE.load - 1.75) p.pos.y = HERE.floor + HERE.load - 1.8; if (B.stones[p.stone] && /^(ha|fi|fo)/.test(B.stones[p.stone].name) && P.does === 'closes') { Grip.letGo(p, x / l * 9, -1, z / l * 9); p.stone = -1; G.cam.shake(0.5); this.thrown = (this.thrown || 0) + 1; } },
  tick(dt) { if (P.does !== this.did) { this.did = P.does; this.event(P.does); } if (P.down > 0.2 && G.fx && !G.noDraw && Math.random() < dt * 14) { const a = Math.random() * TAU, r = Math.random() * LOAD; G.fx.soft.emit(TITAN.x + Math.cos(a) * r, HERE.floor + HERE.load - 0.2, TITAN.z + Math.sin(a) * r, 0, -4, 0, 4, 0.5, 0.33, 0.33, 0.34, 0.2, 0.2, 1.1, 0.6); } },
  /* once a step, before anybody is: he moves, and all who are on him with him */
  update(dt) {
    const B = this.body; if (!B || G.zone !== HERE.zone) { if (Grip.on) { Grip.on = false; if (G.player) G.player.hung = null; } return; } if (!(dt > 0)) return; B.lay();
    const p = G.player, who = []; for (const a of new Set([p, ...G.actors])) { if (!a || !a.pos || !a.vel) continue; const h = B.bearing(a); if (h) who.push([a, h]); else if (a.deck === B) { a.deck = null; a.deckK = 0; } }
    this.keep(); if (this.mind) { this.t += dt * this.rate; this.mind.step(dt); } else { this.clock(dt * this.rate); this.facing(dt * this.rate); this.pose(this.t); }
    if (B.carry) for (const [a, h] of who) {
      B.d.multiplyMatrices(B.bones[h.s].matrixWorld, _m.copy(this.old[h.s]).invert()); const e = B.d.elements; B.turn = Math.atan2(e[8], e[10]); B.dq.setFromRotationMatrix(B.d); a.deck = B; a.deckK = h.k;
      if (a === p) { const c = G.cam; if (Grip.on) Grip.carried(B.d); if (c.init) B.at3(c.piv, h.k); if (c.out) { B.at3(c.out.pos, h.k); B.at3(c.out.at, h.k); } }
      B.take(a, h.k);
    }
    B.gather(p.pos);
    /* thrown off by him: he is in nobody's way until they are clear of him. (His own hand stopped them, and they landed again where they had been struck) */
    if (p.swept) { const w = p.swept; w.t += dt; if (p.dead || w.t > 1.3 || w.t > 0.4 && !B.blocked(p.pos.x, p.pos.y + 1, p.pos.z, 0.9) && !B.engulfs(p.pos.x, p.pos.y + 0.6, p.pos.z)) p.swept = null; else { p.vel.x = w.x; p.vel.z = w.z; B.n = 0; p.stone = -1; } }
    /* pressed under the floor by a stone of his they had hold of, as he came down: out from under it */
    if (p.pos.y < HERE.floor - 0.25 && !p.dead) { const x = p.pos.x - B.bones[this.no.chest].matrixWorld.elements[12], z = p.pos.z - B.bones[this.no.chest].matrixWorld.elements[14], l = Math.hypot(x, z) || 1; if (Grip.on) Grip.letGo(p); p.pos.y = HERE.floor; p.vel.y = 0; p.softFall = true; p.swept = { x: x / l * 15, z: z / l * 15, t: 0 }; B.n = 0; }
    Grip.update(dt); if (this.mind) this.mind.after(dt); else { this.crush(p); this.tick(dt); }
  },
};

/* the rock he holds: half its breadth */
export const LOAD = 36;
// ---- the hall: grey, empty, and with a few things in it whose size is known (a door, rails, lamps), or nothing says how tall he is
function hall(g) {
  const M = new Mesher(3981), { x: X, z: Z, top: T } = HALL, L = new Mesher(5), grey = 0x6b6d70;
  M.ink(0x55575a, SURF.slab, 0.1); for (let x = -X; x < X; x += 7.5) for (let z = -Z; z < Z; z += 7.5) M.box(x + 3.75, -0.5, z + 3.75, 3.73, 0.5, 3.73, 0, 1);
  for (const [w, l, at] of [[X, 1, (u, d) => [u, Z + d]], [X, 1, (u, d) => [u, -Z - d]], [Z, 0, (u, d) => [X + d, u]], [Z, 0, (u, d) => [-X - d, u]]]) {
    for (let y = 0; y < T; y += 12) for (let u = -w; u < w - 0.1; u += 15) { const [x, z] = at(u + 7.5, 1.5); M.ink(grey, SURF.block, 0.12); M.box(x, y + 6, z, l ? 7.5 : 1.5, 6, l ? 1.5 : 7.5, 0, 1); }
    for (let u = -w; u <= w + 0.1; u += 30) { const [x, z] = at(u, -0.6); M.ink(0x7a7c7f, SURF.block, 0.08); M.box(x, T / 2, z, l ? 2.2 : 1.6, T / 2, l ? 1.6 : 2.2, 0, 1); }
    /* walks round the walls, with a rail a person's height, and a lamp every fifteen metres */
    for (const y of [24, 60, 96, 132]) { const [x, z] = at(0, -1.2); M.ink(0x808285, SURF.slab, 0.05); M.box(x, y - 0.3, z, l ? w : 1.4, 0.3, l ? 1.4 : w, 0, 1); const [rx, rz] = at(0, -2.5); M.box(rx, y + 1.05, rz, l ? w : 0.09, 0.07, l ? 0.09 : w, 0, 1); for (let u = -w + 1.5; u < w; u += 3) { const [px, pz] = at(u, -2.5); M.box(px, y + 0.5, pz, 0.06, 0.5, 0.06, 0, 1); } for (let u = -w + 7.5; u < w; u += 15) { const [px, pz] = at(u, -0.2); L.ink(0xffffff); L.box(px, y + 2.1, pz, 0.22, 0.3, 0.22, 0, 1); } }
    for (let u = -w + 7.5; u < w; u += 15) { const [px, pz] = at(u, -0.2); L.ink(0xffffff); L.box(px, 2.6, pz, 0.2, 0.3, 0.2, 0, 1); }
  }
  M.ink(0x2a2a2c, SURF.plain, 0); M.box(0, 1.3, Z - 0.35, 0.8, 1.3, 0.4, 0, 1); M.ink(0x8d8f92, SURF.slab, 0.04); for (const s of [-1, 1]) M.box(s * 1.1, 1.45, Z - 0.5, 0.3, 1.45, 0.5, 0, 1); M.box(0, 3.1, Z - 0.5, 1.5, 0.25, 0.55, 0, 1);
  M.ink(0x3c3d40, SURF.stone, 0.05); M.box(0, T + 1, 0, X + 3, 1, Z + 3, 0, 1);
  /* the foot of the mountain, on his hands: a slab, and columns over it to the roof */
  const K = new Mesher(3982); K.ink(0x64676d, SURF.block, 0.1); K.box(0, TITAN.load + 3, 0, LOAD, 3, LOAD, 0, 1); for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) { const n = Math.abs(Math.sin(i * 12.9 + k * 78.2)); K.ink([0x4a4d53, 0x565a60, 0x3f4247][Math.floor(n * 3)], SURF.stone, 0.08); K.drum(i * 7.8 + (k % 2) * 3.4, TITAN.load + 5.5, k * 7.2, 4.5, 4.5, T - TITAN.load - 5, 6); }
  /* fires round him, at the feet of the broken floor: what warms his flanks */
  for (const [x, z] of [[78, 62], [-80, 58], [70, -84], [-74, -80]]) { M.ink(0x2a2b2e, SURF.stone, 0.05); M.drum(x, 0, z, 1.4, 2.6, 4, 9); M.ink(0xff8a2a, SURF.ember, 0.05); M.drum(x, 4, z, 2.2, 0, 5, 8); zone.circle(x, z, 2.6, 0, 4.4); const l = new THREE.PointLight(0xffa24a, 1300, 95, 1.7); l.position.set(x * 0.93, 10, z * 0.93); g.add(l); }
  const m = M.mesh('titan-hall'); m.castShadow = false; g.add(m); const k = Him.rock = K.mesh('titan-rock'); k.castShadow = false; g.add(k); const l = L.mesh('titan-lamps'); l.material = lambert({ color: 0x000000, emissive: new THREE.Color(3.2, 1.9, 0.8) }, { key: 'titanlamp' }); l.castShadow = false; g.add(l);
}
/* its light: one high window's worth from before him and to his right, and a haze that thickens the way he goes up: his knees are of this
   room and his head is of the weather */
const LIGHT = { amb: [0.42, 0.5, 0.64], ambI: 0.62, gnd: [0.2, 0.16, 0.12], fog: [0.07, 0.085, 0.115], fogD: 0.0019, fogY: 0, fogB: 0.0001, key: [1.0, 0.93, 0.82], keyI: 3.0, dir: new V3(-0.36, 0.4, 0.84).normalize(), rim: [0.3, 0.36, 0.46] };

const zone = roomZone(ZONE); zone.region = 'vale'; zone.roof = () => HALL.top; zone.lookUp = () => -1.2; TIERS[ZONE] = 3;
for (const [x, z, a, b] of [[0, HALL.z + 1, HALL.x + 4, 1], [0, -HALL.z - 1, HALL.x + 4, 1], [HALL.x + 1, 0, 1, HALL.z + 4], [-HALL.x - 1, 0, 1, HALL.z + 4]]) zone.box(x, z, a, b, 0, -2, HALL.top);
const rock = zone.box(0, 0, LOAD, LOAD, 0, TITAN.load, HALL.top);
const group = new THREE.Group(); group.visible = false; group.name = 'titan-room';
(G.rooms || (G.rooms = {}))[ZONE] = { group, light: LIGHT, wake: [0, 112, 0], fill: 1, raise() { if (!this.up) { this.up = true; hall(group); G.scene.add(group); } Him.stand({ group }); }, tick() {} };
G.titan = { Him, Grip, bring: () => bring(), WHEN, ROUND, poseAt, HOLDS };

/* his shape, 1.1 MB: fetched the first time it is asked for, `bring()`, and once. A place he stands in calls it while one is on the way there. What starts with him (his own links, the list of links, a script's browser) has it before the first
   frame; `stand` called before it has come remembers what it was told, and he is there when it is */
let BYTES = null, HOLD = null, WAY = null, NEXT = null, MARK = null, coming = null; const get = (f) => fetch(new URL(f, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
export const bring = () => coming || (coming = Promise.all([get('./titan.bin'), get('./titan-way.bin')]).then(([b, w0]) => { if (!b) { coming = null; return false; } BYTES = b; if (w0) { const n = new DataView(b).getUint32(0, true), N0 = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))).verts; HOLD = w0.slice(N0 * 5); w0 = w0.slice(0, N0 * 5); } if (w0) { const n = w0.byteLength / 5; WAY = new Uint16Array(w0, 0, n); NEXT = new Uint16Array(w0, n * 2, n); MARK = new Uint8Array(w0, n * 4, n); } const w = Him.waits; Him.waits = null; if (w && !Him.body) Him.stand(w); return true; }));
if (navigator.webdriver && !/[?&]far=late\b/.test(location.search) || /[?&](jump=titan|jumps\b)/.test(location.search)) await bring();

/* his links: a named place, an hour of his round, and where one stands: up on him, where he will have carried you a second and a half in */
const kit = ({ blooded, glide }) => { blooded(); glide(); };
export const titanJumps = (own) => {
  const row = (name, what, say2, at, begin) => ({ name, what, say: say2, zone: ZONE, at, hour: 12, setup() { kit(own); }, open: begin });
  return {
    titan: row('The giant under the mountain', 'A test, and not yet in the game: the giant with three faces and six arms who holds up the mountain, in an empty grey hall. One hand after another lets go, comes down beside a knee, goes up past his face and takes hold again. The face nearest you turns to you. He does not fight. Walk to him and climb him.', 'Walk to him, and climb.', [0, 108, 0], () => { Him.go(-3); G.cam.pitch = -0.36; }),
    'titan-foot': row('The giant: a hand comes down', 'A test: at one of his knees, as a hand comes down beside it. Push at the stone and you climb it; Space leaps up it. From the top of the knee, step on to the palm: it takes you up to his face, and waits there a moment. Get off before it goes on up to the rock.', 'Climb the knee, and step on to the hand.', [6, 60, 0], () => { Him.go(-26); Him.put('floor', [6, 6, 60], 0); G.cam.pitch = -0.2; }),
    'titan-hand': row('The giant: in his hand', 'A test: in the palm of his hand as it lies beside his knee. In a few seconds it takes you up to his cheek, forty-five metres, and waits there ten seconds; then it closes on the rock overhead. Step off on to his face, or jump and glide.', 'It is about to rise.', [9.8, 35.4, 0], () => { Him.go(WHEN.lifts - 5); Him.put('ha0R', [15.5, 99.5, 25], 0); }),
    'titan-knee': row('The giant: on his knee', 'A test: on top of his knee, twenty metres up, as one of his hands lets go of the rock and comes down beside you. When it lies still, step on to the palm: it takes you up to his face.', 'A hand is coming down on your right.', [0, 38, 0], () => { Him.go(0.5); Him.put('hips', [0, 22, 38], 0); G.cam.pitch = -0.25; }),
  };
};
