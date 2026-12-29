/* global THREE */
// The ground: 128 m chunks at four levels of detail, shaded from world position, and a far backdrop to the horizon.
import * as Land from '../world/land.js';
import { U, lambert, GRASS_TINT } from './shared.js';
import { COMING } from '../core/idle.js';
import { farHeight, REGIONS } from '../world/regions.js';
import { smooth } from '../core/util.js';
import { SHELTER_U, SHELTER_HEAD } from '../world/shelter.js';   /* under a roof the ground stays dry (Session 3519) */

const CH = 128, CN = Land.SIZE / CH, STEPS = [1, 2, 4, 8], RANGES = [230, 520, 1150];

const FPARS = /* glsl */`
${SHELTER_HEAD}uniform sampler2D normalTex; uniform sampler2D maskA; uniform sampler2D maskB; uniform sampler2D noiseTex;
varying vec3 vWN;
#ifdef WIN
varying float vWorn;
#endif
${GRASS_TINT}
// The face of a cliff (Session 3219; Session 3220): courses of rock, each with a shelf on top that faces up and catches
// moss, an overhang under it in shadow, and joints between its blocks. The shelves and overhangs tilt the normal, so the
// sun finds ledges on a face the 2 m heightfield cannot hold; near only, since at a kilometre a course is four pixels.
// Everything small is read on the face itself (along it and up it), never on x and z: sampled on the ground's plane, a
// vertical face draws noise as fine vertical stripes, and that and the even scallops read as a contour map (the critic, 12 Dec).
struct Face { float shelf; float under; float joint; float near; float steep; float tone; float fine; float moss; };
vec4 faceTex(vec3 P, float s, float wz, vec2 off){
  return mix(texture2D(noiseTex, vec2(P.x, P.y) * s + off), texture2D(noiseTex, vec2(P.z, P.y) * s + off), wz);
}
// the joints of one course, read along one horizontal axis; c is the course
float joints(float t, float c, out float blk){
  float w = 2.6 + 4.2 * texture2D(noiseTex, vec2(c * 0.137, 0.71)).r;
  float u = t / w + texture2D(noiseTex, vec2(c * 0.173, 0.29)).g * 3.0;
  blk = floor(u);
  return smoothstep(0.43, 0.49, abs(fract(u) - 0.5));
}
Face cliffFace(vec3 P, inout vec3 N, float sl){
  Face F; float steep = smoothstep(0.4, 0.58, sl); F.steep = steep;
  float d = length(P - cameraPosition);
  F.near = steep * smoothstep(620.0, 180.0, d);
  vec3 o = normalize(vec3(N.x, 0.0, N.z) + vec3(1e-4, 0.0, 0.0));
  // a face that looks east or west is read along z, one that looks north or south along x
  float wz = smoothstep(0.3, 0.7, abs(o.x));
  // the courses wander, and their depth changes from one stretch of the wall to the next (2.6 to 4.6 m)
  float deep = 2.6 + 2.0 * texture2D(noiseTex, P.xz * 0.0023 + 0.41).g;
  float b = P.y / deep + texture2D(noiseTex, P.xz * 0.011).r * 3.6 + texture2D(noiseTex, P.xz * 0.047).b * 0.55
    + texture2D(noiseTex, vec2((P.x + P.z) * 0.0041, 0.37)).g * 3.0;
#ifdef SCARP
  /* a cliff five times the vale's (the Gilded Coast's; Session 3702): a depth that changes along the wall, counted up from
     the sea, leans every course by the time it is a hundred metres up, and the whole face was one even zigzag. Here a
     course keeps its depth, is level but for a slow dip, and is thick in places and gone in others */
  b = P.y / 6.4 + texture2D(noiseTex, P.xz * 0.0031).r * 2.4 + texture2D(noiseTex, P.xz * 0.019 + 0.2).b * 0.3;
  b += 0.42 * sin(b * 1.37) + 0.16 * sin(b * 3.31 + 1.3);
#endif
  // and they are not evenly spaced: a slow wave on the count makes some courses thin and some twice as deep
  b += 0.22 * sin(b * 2.327) + 0.06 * sin(b * 5.71 + 1.3);
  float f = fract(b), course = floor(b);
  float ta = P.x * sign(o.z + 1e-4), tb = -P.z * sign(o.x + 1e-4);
  vec4 nA = faceTex(P, 0.019, wz, vec2(0.0, course * 0.211 - P.y * 0.019));
  // a course runs for some metres along the face and then fades into the rock: ledges come and go, but never all of them
  // at once: where every course faded, tens of metres of face had no ledge, no overhang and few joints, and close to it
  // read as one pale smooth slab (the critic, 21 Dec: the scarp falls' gorge; Session 3361)
  float run = 0.3 + 0.7 * smoothstep(0.4, 0.64, nA.r);
#ifdef SCARP
  float big = smoothstep(0.44, 0.62, faceTex(P, 0.0052, wz, vec2(course * 0.39, 0.17)).g); run = smoothstep(0.4, 0.66, nA.r * 0.55 + big * 0.5);
#endif
  // each course has its own shelf and its own overhang, and the overhang is broken: a deep shadow for a few metres, then
  // a shallow one, then none
  float h1 = texture2D(noiseTex, vec2(course * 0.291, 0.13)).b, h2 = texture2D(noiseTex, vec2(course * 0.117, 0.83)).a;
  float sw = 0.1 + 0.22 * h1, uw = 0.06 + 0.16 * h2;
#ifdef SCARP
  sw *= 0.3 + 1.1 * big; uw *= 0.35 + 1.5 * big;
#endif
  vec4 nB = faceTex(P, 0.07, wz, vec2(course * 0.37, -P.y * 0.07));
  float brk = smoothstep(0.3, 0.7, nB.g) * (0.45 + 0.55 * nB.r);
  F.shelf = smoothstep(1.0 - sw, 1.0 - sw * 0.35, f) * steep * run;
  F.under = smoothstep(uw, 0.0, f) * steep * run * brk;
  float bA, bB;
  float jA = joints(ta, course, bA), jB = joints(tb, course, bB);
  float jn = mix(jA, jB, wz), blk = mix(bA, bB, step(0.5, wz));
  // a long crack now and then runs down through several courses
  float crack = smoothstep(0.47, 0.5, abs(fract(mix(ta, tb, step(0.5, wz)) / 11.0 + faceTex(P, 0.006, wz, vec2(0.5)).g * 2.0) - 0.5))
    * smoothstep(0.55, 0.7, faceTex(P, 0.03, wz, vec2(0.2, 0.6)).b);
  // not every joint shows: some blocks are fused, and a joint is as deep as its course is
  float open = smoothstep(0.22, 0.45, texture2D(noiseTex, vec2(course * 0.193 + blk * 0.117, 0.61)).b);
  F.joint = max(jn * open * (0.3 + 0.7 * run), crack * 0.8) * steep * (1.0 - F.shelf);
  // each block its own shade of grey, and fine grain read on the face
  F.tone = texture2D(noiseTex, vec2(course * 0.137 + blk * 0.0731, blk * 0.0419 + 0.5)).a;
  F.fine = faceTex(P, 0.12, wz, vec2(0.0)).a * 0.6 + faceTex(P, 0.031, wz, vec2(0.3)).b * 0.4;
  // moss: in clumps on the shelves, a little hanging over the lip, and in patches where water seeps; never in stripes
  vec4 nC = faceTex(P, 0.045, wz, vec2(0.7, 0.1));
  float lip = smoothstep(1.0 - sw - 0.08 - 0.22 * nC.g, 1.0 - sw, f) * run;
  float seep = smoothstep(0.62, 0.78, faceTex(P, 0.011, wz, vec2(0.13, 0.57)).g * 0.7 + nC.b * 0.5);
  F.moss = clamp((F.shelf * smoothstep(0.32, 0.55, nC.r) + lip * 0.7 * smoothstep(0.5, 0.7, nC.r)) + seep * (1.0 - F.under) * 0.7, 0.0, 1.0) * steep;
  vec3 up = vec3(0.0, 1.0, 0.0);
  float jt = mix(fract(ta), fract(tb), wz) - 0.5;
  N = normalize(N + F.near * (up * (1.5 * F.shelf - 0.7 * F.under + 0.4 * (f - 0.5) * run) + o * (0.35 * F.shelf + 0.25 * (F.tone - 0.5) - 1.0 * F.joint * sign(jt))));
  return F;
}
/* Ironhaven's red rock, near (Session 3577). The courses above count from the height and a depth that changes along the
   wall: at the vale's thirty metres that leans a course a little, at Ironhaven's three hundred it turns it on end, and
   near the great cliffs every course and every band of colour ran down the face like the grain of a planed board. So
   within 300 m of the eye that region's rock is this, and beyond it what it always was. It is made the way the
   rock is: level beds of unequal depth (from the height and a dip so slight that a bed holds its line for tens
   of metres), and two sets of upright cracks, on planes of x and of z, that cut each bed into blocks. Where one bed
   stands out past the next there is a ledge with dust on it, or a lip with its shadow under it (s, which changes
   sides along the wall); dark water runs down from the ledges. All of it is of the place, so nothing swims, and nothing
   repeats: a read of the noise is laid over another at a turn to it. Read with its own derivatives, so it may sit in a branch */
struct Iron { vec3 col; vec3 n; float k; };
vec3 irX, irY; float irW;   /* how P changes over a pixel, and which way the face looks: set before any read */
float ih(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* the noise on the face, turned by (c, s) so that no two reads line up; m is the scale along and up */
vec4 ironAt(vec2 at, vec2 dx, vec2 dy, vec2 m, vec2 cs, vec2 off){
  mat2 r = mat2(cs.x * m.x, cs.y * m.x, -cs.y * m.y, cs.x * m.y);
  return textureGrad(noiseTex, r * at + off, r * dx, r * dy);
}
vec4 ironTex(vec3 P, vec2 m, vec2 cs, vec2 off){
  vec4 a = vec4(0.0);
  if (irW < 1.0) a += (1.0 - irW) * ironAt(P.xy, irX.xy, irY.xy, m, cs, off);
  if (irW > 0.0) a += irW * ironAt(P.zy, irX.zy, irY.zy, m, cs, off + 0.37);
  return a;
}
/* the cracks of one bed on one set of planes: x, how open the nearest is here; y, the block's own number; z, which side of it we are */
vec3 ironJoint(float t, float bed, float seed, float px){
  float w = 1.9 + 5.2 * ih(vec2(bed, seed)), u = t / w + 17.0 * ih(vec2(bed, seed + 3.0)), e = floor(u + 0.5);
  u += 0.5 * (ih(vec2(e, bed + seed)) - 0.5);   /* no two blocks of a bed as wide */
  float dm = abs(u - floor(u + 0.5)) * w, wide = 0.02 + 0.1 * pow(ih(vec2(e + 5.0, bed * 1.7 + seed)), 3.0), shown = step(0.52, ih(vec2(e, bed * 2.3 + seed)));
  return vec3(shown * smoothstep(wide + px, wide * 0.3, dm) * min(1.0, wide * 2.0 / px + 0.25), floor(u) + seed, shown * sign(u - floor(u + 0.5)) * exp(-dm * 5.0));
}
Iron ironFace(vec3 P, vec3 N, float d){
  Iron R; vec3 o = normalize(vec3(N.x, 0.0, N.z) + vec3(1e-4, 0.0, 0.0)), T = vec3(o.z, 0.0, -o.x);
  float px = max(length(irX), length(irY)), close = smoothstep(34.0, 7.0, d);
  vec4 A = ironTex(P, vec2(0.021), vec2(0.96, 0.28), vec2(0.0)), B = ironTex(P, vec2(0.13), vec2(0.8, -0.6), vec2(0.31, 0.7)), C = ironTex(P, vec2(0.61), vec2(0.6, 0.8), vec2(0.13, 0.4));
  /* the beds */
  float y = P.y + P.x * 0.021 - P.z * 0.013 + (A.r - 0.5) * 1.1 + (B.g - 0.5) * 0.34;
  float a = y * 0.36, b = a + 0.7 * sin(a * 0.9) + 0.065 * sin(a * 4.7 + 1.3), rate = 0.36 * (1.0 + 0.63 * cos(a * 0.9) + 0.305 * cos(a * 4.7 + 1.3));   /* some packed thin, some three times as deep */
  float bed = floor(b), j = floor(b + 0.5), up = (b - j) / rate;   /* up: metres over the nearest bed's edge */
  float s = ironTex(vec3(P.x, j * 9.7, P.z), vec2(0.027), vec2(1.0, 0.0), vec2(0.0)).g * 2.0 - 1.0 + (ih(vec2(j, 9.0)) - 0.5) * 0.9;
  /* the cracks, and the great ones that run down through many beds */
  float jog = (B.r - 0.5) * 0.24 + (C.r - 0.5) * 0.07, tx = P.x + jog, tz = P.z + jog;
  vec3 jx = ironJoint(tx, bed, 1.0, px), jz = ironJoint(tz, bed, 31.0, px), jn = irW > 0.5 ? jz : jx;
  float crack = mix(jx.x, jz.x, irW);
  float tg = (irW > 0.5 ? tz : tx) + (A.r - 0.5) * 3.4, gu = tg / 13.0, ge = floor(gu + 0.5); gu += 0.6 * (ih(vec2(ge, 77.0)) - 0.5);
  float gm = (gu - floor(gu + 0.5)) * 13.0, great = smoothstep(0.16 + px, 0.03, abs(gm)) * smoothstep(0.35, 0.5, A.a);
  float tone = ih(vec2(jn.y, bed)), kind = ih(vec2(bed, 5.0));
  /* what stands out: s over 0, the lower bed, a ledge along its top; under 0, the upper, and a shadow below its lip */
  float bold = 0.25 + 0.75 * smoothstep(0.36, 0.6, A.b), ledge = smoothstep(0.0, 0.5, s) * bold, lip = smoothstep(0.0, 0.5, -s) * bold, below = max(-up, 0.0), above = max(up, 0.0);
  float top = up < 0.0 ? ledge * smoothstep(0.1 + 0.75 * ledge * B.b, 0.0, below) : 0.0;
  float shade = up < 0.0 ? lip * exp(-below / (0.12 + 0.75 * lip * B.r)) : 0.0, seam = smoothstep(0.035 + px, 0.0, abs(up)) * min(1.0, 0.08 / px);
  /* thin beds within some of the thick ones */
  float ly = y / 0.37 + 0.3 * sin(y * 1.9), lam = smoothstep(0.55, 0.9, kind) * smoothstep(0.75, 1.0, abs(fract(ly) * 2.0 - 1.0)) * smoothstep(0.2, 0.05, px) * smoothstep(0.35, 0.6, B.a);
  /* its colour: each bed its own, each block a little off it */
  vec3 c = mix(vec3(0.3, 0.15, 0.092), vec3(0.235, 0.105, 0.065), smoothstep(0.35, 0.65, kind)); c = mix(c, vec3(0.35, 0.2, 0.125), smoothstep(0.8, 0.9, kind) * smoothstep(0.3, 0.6, A.b) * 0.7);
  c *= (0.92 + 0.16 * tone) * (0.72 + 0.56 * A.g) * (0.84 + 0.32 * B.b) * (0.9 + 0.2 * C.g) * (0.76 + 0.3 * C.b + 0.2 * C.a);
  float run = ironTex(P, vec2(0.17, 0.011), vec2(1.0, 0.0), vec2(0.4, 0.2)).g * 0.7 + B.r * 0.3;
  c *= 1.0 - 0.45 * smoothstep(0.5, 0.68, run) * smoothstep(0.4, 0.6, A.b) * (1.0 - top) * (0.5 + 0.5 * exp(-(1.0 - fract(b)) / rate * 0.5));
  c = mix(c, vec3(0.4, 0.27, 0.175) * (0.75 + 0.5 * C.b), top * (0.4 + 0.35 * smoothstep(120.0, 40.0, d)));
  /* a stride away: pits, and a sandy tooth */
  vec2 m = vec2((C.r - 0.5), (C.g - 0.5)) * 0.5;
  if (close > 0.0) {
    vec4 D = ironTex(P, vec2(2.3), vec2(0.89, 0.45), vec2(0.7, 0.2)); float pit = smoothstep(0.6, 0.74, D.b * 0.6 + C.a * 0.4) * close;
    c *= mix(1.0, 0.78 + 0.44 * D.a, close) * (1.0 - 0.4 * pit); m += (vec2(D.r, D.g) - 0.5) * 0.7 * close;
  }
  float afar = 1.0 - 0.45 * smoothstep(70.0, 200.0, d);   /* from far off the shadows run together */
  c *= (1.0 - 0.72 * shade * afar) * (1.0 - 0.6 * max(crack, great) * afar) * (1.0 - 0.45 * seam * bold) * (1.0 - 0.3 * lam);
  R.col = c * vec3(1.36, 1.47, 1.5);
  R.n = normalize(N + o * 0.25 * (1.0 - top) + vec3(0.0, 1.0, 0.0) * (1.3 * top - 0.7 * shade + m.y * 0.6 - 0.25 * lip * exp(-above * 3.0)) + T * ((tone - 0.5) * 0.2 + m.x * 0.6) + (irW > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)) * (jn.z * 0.45 - great * sign(gm) * 0.8));
  return R;
}
/* the ground's noise, read from above on level ground and on the face itself where the ground stands up (Session 3361).
   Read from above, a slope too steep to walk and not yet a cliff (where cliffFace's courses are only part drawn) took
   every blot and moss patch stretched down its whole height, and the mip chosen for so stretched a read blurred the
   rest: close to, the rock was a pale smear with no ledges (the critic, 21 Dec: the scarp falls' gorge, a leap's landing) */
/* what the ground is where a wall meets the grass. Up a face a triangle of the 2 m grid goes by its own slope where it is far
   steeper than the land's smooth normal (below, Session 3316), or each band of the ground draws up the whole face. But
   along a wall's foot the row of triangles between the level and the face is of two kinds, turn about: one far steeper
   than the smooth normal, which drew rock right down to the grass, and one whose smooth normal is steep enough that the
   rule passed it by, which drew grass, then bare earth's ochre, then rock as the smooth normal climbed it. Where the wall
   runs across the grid that was a row of even green teeth with an ochre edge the length of the wall (the critic, 21 Dec,
   and every report since: the north wall on the falls ledge). So near, every triangle steep in itself is at least as
   steep as its own face, and both kinds are rock to the grass; and where the smooth ground under a steep triangle is
   still near level, a noise a few metres across lets the grass up into it here and there. Gentle ground, whose triangles
   are not steep, is as it was. Session 3501 */
vec3 kindN(vec3 s, vec3 f, float sheer, vec3 P){
  vec3 k = normalize(mix(s, f, sheer));
  float near = smoothstep(230.0, 150.0, length(P - cameraPosition));
  float fs = 1.0 - f.y, ss = 1.0 - s.y;
  float facet = smoothstep(0.32, 0.48, fs) * near;
  float ks = mix(1.0 - k.y, max(ss, fs), facet);
  float rn = texture2D(noiseTex, P.xz * 0.19 + vec2(P.y * 0.031, 0.37)).r * 0.65 + texture2D(noiseTex, P.xz * 0.67 + vec2(0.53, P.y * 0.05)).g * 0.35;
  ks -= smoothstep(0.38, 0.62, rn) * 0.5 * smoothstep(0.3, 0.1, ss) * facet;
  k.y = clamp(1.0 - ks, 0.0, 1.0);
  return k;
}
vec4 landTex(vec3 P, float s, float vf, float wz){
  // no branch: a texture read inside one has no derivatives to choose its mip by
  return mix(texture2D(noiseTex, P.xz * s), faceTex(P, s, wz, vec2(0.0)), vf);
}
/* Rock in the snow (Session 3555). The far peaks are a grid of a hundred metres and more, so their slopes are smooth, and
   snow laid by height and slope alone covered them like icing. Ribs of rock run down the face instead (the noise read on
   the face itself and drawn out up and down it): x, the great buttresses; y, the finer ribs between. Snow lies in the
   gullies between them, thinner the steeper the face, and the ribs tilt the light */
vec2 snowRib(vec3 P, float wz){
  vec3 q = vec3(P.x, P.y * 0.42, P.z);
  return vec2(faceTex(q, 0.0016, wz, vec2(0.31, 0.07)).r * 0.55 + faceTex(q, 0.0047, wz, vec2(0.17, 0.43)).g * 0.45, faceTex(q, 0.0131, wz, vec2(0.05, 0.61)).b * 0.6 + faceTex(q, 0.031, wz, vec2(0.71, 0.13)).a * 0.4);
}
float snowOn(float alt, float slope, vec2 rb){
  float r = rb.x * 0.62 + rb.y * 0.38, lie = smoothstep(330.0, 460.0, alt + (rb.y - 0.5) * 160.0);
  return lie * (1.0 - smoothstep(0.5, 0.58, r + (slope - 0.2) * 0.75 - smoothstep(400.0, 760.0, alt) * 0.06));
}
vec3 ribbed(vec3 N, vec3 P){
  float sl = 1.0 - N.y, k = smoothstep(0.05, 0.2, sl) * smoothstep(500.0, 1100.0, length(P - cameraPosition)) * smoothstep(60.0, 260.0, P.y - uHigh);
  if (k <= 0.0) return N;
  vec3 o = normalize(vec3(N.x, 0.0, N.z) + vec3(1e-4, 0.0, 0.0)), t = vec3(-o.z, 0.0, o.x); float wz = smoothstep(0.3, 0.7, abs(o.x));
  vec2 a = snowRib(P - t * 16.0, wz), b = snowRib(P + t * 16.0, wz);
  return normalize(N - t * dot(b - a, vec2(5.0, 2.2)) * k);
}
/* what has come off it: stones on the bank at a wall's foot, each its own size and shade, dark between */
vec3 rubble(vec2 at, float px){
  vec2 c = floor(at), sun = normalize(uSunDir.xz + 1e-4); vec3 best = vec3(9.0, 0.0, 0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = c + vec2(float(i), float(j)); float h = ih(g), r = ih(g + 41.0); vec2 q = at - g - 0.15 - 0.7 * vec2(h, ih(g + 17.0));
    float a = h * 6.28, l = dot(q, sun); q = vec2(q.x * cos(a) - q.y * sin(a), (q.x * sin(a) + q.y * cos(a)) * (1.0 + 0.6 * r)); q = abs(q);
    float e = max(max(q.x, q.y), (q.x + q.y) * 0.76) / (0.2 + 0.5 * r * r); if (e < best.x) best = vec3(e, h, l / (0.2 + 0.5 * r * r));
  }
  return vec3(smoothstep(1.0 + px * 2.0, 0.85, best.x), best.y, clamp(best.z, -1.0, 1.0));   /* whether a stone, whose, and how far round it toward the sun */
}
/* the stones of a paved street, close to: x, how far inside its stone a point is (0 at the joint); y, the stone's own number;
   z, how far from its middle. Cells of a jittered grid, the nearest two of nine (Session 3803) */
vec3 cobble(vec2 p){
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), c = i + g, h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
    vec2 r = g + 0.2 + 0.6 * h - f; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d2) - sqrt(d1), id, sqrt(d1));
}
vec3 terrainAlbedo(vec3 P, vec3 N, vec4 mA, vec4 mB, Face F, Iron R){
  /* the ground close to the eye: its finest read is a metre across, so the first few metres in front of the camera were
     one soft smear and a step further on sharp (the critic, 27 Dec 2026: Hearthwick, the camp). Where a pixel is small
     enough, a grain on all of it and the stones of the paving. Gone by thirty metres at first, which was too near (his note on
     3803, 28 Dec 2026: "too small a radius"): the grain and the ragged edges read the noise, which its mipmaps filter for
     themselves, so they go on to 110 m; the stones are worked out here and are softened as a pixel grows (Session 3853) */
  float fwP = length(fwidth(P.xz)), dEye = length(P - cameraPosition), nearK = smoothstep(110.0, 45.0, dEye);
#ifdef FAR
  nearK = 0.0;
#endif
  float fineN = (texture2D(noiseTex, P.xz * 0.61).r * 0.6 + texture2D(noiseTex, P.xz * 1.7).b * 0.4 - 0.5) * nearK;   /* and the edge of a path or the paving ragged, not the mask's metre-wide blur */
  float slope = 1.0 - N.y;
  float vf = smoothstep(0.2, 0.42, slope), wz = smoothstep(0.3, 0.7, abs(normalize(vec3(N.x, 0.0, N.z) + vec3(1e-4, 0.0, 0.0)).x));
  float n1 = landTex(P, 0.0031, vf, wz).r;
  float n2 = landTex(P, 0.017, vf, wz).g;
  float n3 = landTex(P, 0.11, vf, wz).b;
  float n4 = landTex(P, 0.53, vf, wz).a;
  vec3 g = grassTint(n1, n2, P.xz) * (0.84 + 0.3 * n3);
  g = mix(g, vec3(0.045, 0.07, 0.03), mB.r * 0.7);
  vec3 earth = mix(vec3(0.20, 0.145, 0.085), vec3(0.28, 0.22, 0.13), n2);
  /* where the bank steepens toward rock it is scree, grey and broken, not bare earth: at the foot of every cliff the
     2 m grid lays one row of triangles between the level and the face, and in bare earth's ochre that row drew a band of
     saw teeth along the wall's whole foot (the critic, 21 Dec: the north wall on the falls ledge) */
  vec3 scree = mix(vec3(0.15, 0.145, 0.13), vec3(0.3, 0.29, 0.26), n4) * (0.8 + 0.3 * n3);
  earth = mix(earth, scree, smoothstep(0.14, 0.3, slope));
  if (uBurnK > 0.0) earth = mix(earth, mix(vec3(0.03, 0.027, 0.024), vec3(0.15, 0.14, 0.13), smoothstep(0.4, 0.75, n2 * 0.6 + n4 * 0.4)), 0.88 * burnAt(P.xz, n1, n2));
  float strata = texture2D(noiseTex, vec2(P.y * 0.021 + n2 * 0.22, (P.x + P.z) * 0.0016)).r;
  vec3 rock = mix(vec3(0.11, 0.105, 0.09), vec3(0.29, 0.275, 0.24), strata);
  rock *= 0.66 + 0.68 * texture2D(noiseTex, vec2((P.x + P.z) * 0.021, P.y * 0.0027)).g;
  // on a face the grain is the face's own (n4 on x and z draws stripes there), and each block has its shade
  float grain = mix(n4, F.fine, F.steep);
  rock = mix(rock, vec3(0.24, 0.2, 0.15), n1 * 0.45) * (0.74 + 0.5 * grain);
  float dist = length(P - cameraPosition), fade = smoothstep(1100.0, 400.0, dist);
  /* close to, rock has a grain of its own a hand's breadth to a stride across, pits and small cracks: everything else on
     it is metres across, and from a few metres off a face had nothing finer than its blots, which read as a blur */
  float nd = smoothstep(70.0, 12.0, dist) * vf;
  vec4 gA = faceTex(P, 0.29, wz, vec2(0.21, 0.47)), gB = faceTex(P, 0.83, wz, vec2(0.63, 0.11));
  float grit = gA.g * 0.45 + gA.b * 0.35 + gB.b * 0.2;
  float pit = smoothstep(0.72, 0.84, gB.g * 0.6 + gA.a * 0.5);
  rock *= mix(1.0, (0.72 + 0.56 * grit) * (1.0 - 0.22 * pit), nd);
  rock *= mix(1.0, 0.64 + 0.7 * F.tone, F.steep * fade);
  // the face's courses: overhangs and joints dark, the shelves green with moss
  float mossy = smoothstep(0.35, 0.65, n1 * 0.6 + n2 * 0.6);
  float moss = mix((0.2 + 0.35 * mossy) * smoothstep(0.4, 0.6, 1.0 - N.y), F.moss * (0.55 + 0.45 * mossy), fade);
  rock *= mix(1.0 - 0.22 * smoothstep(0.4, 0.6, 1.0 - N.y), (1.0 - 0.62 * F.under) * (1.0 - 0.42 * F.joint), fade);
  rock = mix(rock, mix(vec3(0.07, 0.1, 0.035), vec3(0.17, 0.22, 0.07), grain) * (0.8 + 0.4 * F.fine), moss);
  if (uRust > 0.0) { rock = mix(rock, dot(rock, vec3(0.34)) * vec3(1.9, 0.86, 0.5), 0.8 * uRust); scree = mix(scree, dot(scree, vec3(0.34)) * vec3(1.6, 0.92, 0.62), 0.6 * uRust); earth = mix(earth, scree, smoothstep(0.14, 0.3, slope) * 0.6 * uRust); }   /* iron in the rock (Ironhaven's; Session 3530) */
  if (R.k > 0.0) rock = mix(rock, R.col, R.k);
  if (uRust > 0.0 && dist < 90.0 && slope > 0.1 && slope < 0.42) {
    float px = dist * 0.0016; vec3 s1 = rubble(P.xz * 0.8, px * 0.8), s2 = rubble(P.xz * 2.3 + 7.0, px * 2.3), s3 = rubble(P.xz * 6.1 + 3.0, px * 6.1);
    vec3 st = vec3(0.2, 0.108, 0.072) * (0.5 + 0.6 * n4), red = vec3(0.33, 0.18, 0.115) * (0.62 + 0.5 * n4);
    st = mix(st, red * (0.6 + 0.4 * s3.y + 0.25 * s3.z), s3.x * 0.8); st = mix(st, red * (0.65 + 0.5 * s2.y + 0.35 * s2.z), s2.x); st = mix(st, red * (0.7 + 0.45 * s1.y + 0.4 * s1.z), s1.x);
    float on = uRust * smoothstep(90.0, 55.0, dist); scree = mix(scree, st, on); earth = mix(earth, scree, smoothstep(0.12, 0.24, slope) * on); rock = mix(rock, scree, on * smoothstep(0.4, 0.27, slope));
  }
  float rockAmt = smoothstep(0.22, 0.4, slope + (n3 - 0.5) * 0.14);
  float earthAmt = smoothstep(0.11, 0.22, slope + (n3 - 0.5) * 0.1) * (1.0 - rockAmt);
  vec3 c = mix(g, earth, earthAmt);
  c = mix(c, rock, rockAmt);
  float alt = P.y - uHigh + (n2 - 0.5) * 34.0;
  c = mix(c, mix(mix(vec3(0.24, 0.26, 0.11), vec3(0.27, 0.17, 0.11), uRust), rock, 0.35 + 0.65 * rockAmt), smoothstep(140.0, 225.0, alt));
  float snow = smoothstep(330.0, 400.0, alt + n3 * 40.0) * smoothstep(0.62, 0.36, slope);
  if (uRust > 0.0) { vec2 rb = snowRib(P, wz); snow = snowOn(alt + n3 * 40.0, slope, rb); }   /* Ironhaven's peaks: rock through the snow (Session 3555) */
  if (uFrost > 0.0) {   /* the Mark (Session 4008): cold dark rock, and snow down to the shore, thin and broken low down, whole on the heights but where ribs of rock stand through it */
    float up = P.y + (n2 - 0.5) * 60.0; vec3 bare = dot(rock, vec3(0.34)) * vec3(0.5, 0.55, 0.64); vec2 rb = snowRib(P * 1.7, wz); float rr = rb.x * 0.62 + rb.y * 0.38;
    c = mix(c, mix(mix(c, dot(c, vec3(0.34)) * vec3(0.55, 0.48, 0.42), earthAmt), bare, rockAmt), 0.9 * uFrost);
    snow = max(frostAt(P.y, slope, n1, n2, n3), smoothstep(130.0, 260.0, up)) * (1.0 - 0.92 * smoothstep(0.50, 0.57, rr + (slope - 0.33) * 0.62) * smoothstep(110.0, 220.0, P.y));
  }
  c = mix(c, vec3(0.86, 0.9, 0.97), snow);
  float shore = smoothstep(1.5, 0.3, P.y + (n3 - 0.5) * 0.6);
  c = mix(c, mix(vec3(0.5, 0.42, 0.28), vec3(0.05, 0.052, 0.058), uFrost) * (0.75 + 0.35 * n4), shore * (1.0 - rockAmt));
  c *= mix(1.0, 0.5, smoothstep(0.3, -0.7, P.y));
  vec3 dirt = mix(vec3(0.27, 0.20, 0.12), vec3(0.37, 0.295, 0.19), n3) * (0.82 + 0.34 * n4);
  /* a road or a track is worn into ground you can walk on, never down a face: the masks are laid from above, so a bank
     standing over the falls track took its dirt down the whole of its height (Session 3316, his note on 3310: "the path
     texture is painted over them"). Past the steepest a path is walked (the land's rule, 1.35 m a metre) it gives way to the rock */
  if (uFrost > 0.0) dirt = dot(dirt, vec3(0.34)) * mix(vec3(0.62, 0.55, 0.48), vec3(1.7, 1.8, 1.95), smoothstep(0.56, 0.66, n2 * 0.5 + n4 * 0.5));   /* a road there is dark mud with snow trodden into it */
  if (uFrost > 0.0) dirt *= mix(vec3(1.0), mix(vec3(0.34, 0.36, 0.42), vec3(0.8), smoothstep(0.64, 0.70, n2 * 0.5 + n4 * 0.5)), smoothstep(11.0, 6.0, P.y));   /* and by the sea it is black sand (Session 4014) */
  float worn = smoothstep(0.5, 0.3, slope + (n3 - 0.5) * 0.08);
  c = mix(c, dirt, smoothstep(0.22, 0.62, mA.r + (n3 - 0.5) * 0.35 + fineN * 0.5) * worn);
  float cob = texture2D(noiseTex, P.xz * 0.93).g;
  vec3 stone = mix(vec3(0.23, 0.215, 0.2), vec3(0.4, 0.385, 0.35), smoothstep(0.3, 0.7, cob)) * (0.85 + 0.3 * n4);
  float setK = smoothstep(75.0, 30.0, dEye) * smoothstep(0.22, 0.08, fwP) * (1.0 - step(0.0001, uHeath));
  #ifdef FAR
  setK = 0.0;
  #endif
  if (setK > 0.0) {   /* cobbles of about a third of a metre, laid by hand: dark joints with earth in them, each stone its own grey, its crown worn pale.
       Where a pixel is a good part of a stone the joint is drawn as wide as the pixel and the stones' own tones are evened,
       toward what the street averages from further off, so they fade as they shrink and never shimmer (Session 3853) */
    vec2 w = vec2(texture2D(noiseTex, P.xz * 0.21).r, texture2D(noiseTex, P.xz * 0.21 + 0.5).b) - 0.5;
    vec3 cb = cobble(P.xz / 0.34 + w * 0.9);
    float px = fwP / 0.34, sharp = smoothstep(0.65, 0.2, px);
    float joint = smoothstep(0.035, 0.14 + 0.9 * px, cb.x), tone = 0.8 + 0.4 * cb.y * sharp + 0.2 * (1.0 - sharp), crown = 1.0 + 0.16 * sharp * (1.0 - smoothstep(0.1, 0.55, cb.z));
    vec3 laid = mix(dirt * 0.55, stone * tone * crown, mix(0.82, joint, sharp));
    stone = mix(stone, laid, setK);
  }
  if (uHeath > 0.0) {   /* and where it is seen, under the Long Stair's arches and in the yards, it is old setts trodden into earth, no flat grey: the same dark as before on the whole (Session 3770) */
    vec2 q = P.xz / vec2(0.62, 0.4); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 cell = floor(q), e = abs(fract(q) - 0.5); float nigh = smoothstep(60.0, 22.0, length(P - cameraPosition)), one = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
    float joint = smoothstep(0.40, 0.47, max(e.x, e.y)), gone = smoothstep(0.42, 0.62, n2 * 0.55 + n3 * 0.45);
    vec3 sett = vec3(0.079, 0.078, 0.077) * (1.0 + nigh * ((one - 0.5) * 0.42 - joint * 0.5 * (1.0 - gone))) * (0.72 + 0.56 * cob), soil = vec3(0.088, 0.072, 0.052) * (0.75 + 0.5 * n4);
    stone = mix(mix(sett, soil, gone * 0.75), stone * 0.86, heathAt(P.xz)); }   /* the ground a city's paving is laid on (Ironhaven's, inside its wall): as dark as the paving, which is not drawn from far off, and white streets showed wherever it was not (Session 3555) */
  c = mix(c, mix(dirt, stone, 0.75 + 0.25 * uHeath), smoothstep(0.3, 0.62, mA.g + (n3 - 0.5) * 0.25 + fineN * 0.5) * worn);
  if (uBurnK > 0.0) {   /* soot on the paving, and ash blown over it; stone where water was carried and feet went; and three long scorches that lead back to one place in the square (Session 3687) */
    float bp = burnAt(P.xz, n1, n2) * worn * smoothstep(0.12, 0.4, mA.r + mA.g);
    vec2 wl = vec2(-33.0, 166.0), dr = vec2(-22.2, 8.6), wp = P.xz - wl; float along = clamp(dot(wp, dr) / dot(dr, dr), 0.0, 1.0), wet = 1.0 - smoothstep(0.9, 2.6, distance(wp, dr * along) + (n3 - 0.5) * 2.2 + (n4 - 0.5) * 1.2);
    wet = max(wet, 1.0 - smoothstep(2.2, 4.6, length(wp) + (n3 - 0.5) * 3.0)); wet = max(wet, 1.0 - smoothstep(1.2, 3.2, length(wp - dr) + (n3 - 0.5) * 2.4)); wet = max(wet, 0.6 * smoothstep(0.52, 0.66, n2 * 0.55 + n4 * 0.45));
    vec2 sq = P.xz - vec2(-40.5, 154.5); float mark = 0.0;
    for (int i = 0; i < 3; i++) { vec2 to = i == 0 ? vec2(-0.6, 0.8) : i == 1 ? vec2(0.62, -0.785) : vec2(0.95, 0.31); float l = dot(sq, to), wd = 0.35 + 0.17 * l; mark = max(mark, smoothstep(3.0, 6.5, l) * smoothstep(23.0, 12.0, l) * smoothstep(wd, wd * 0.35, abs(dot(sq, vec2(-to.y, to.x))) + (n3 - 0.5) * 0.9 + (n4 - 0.5) * 0.6)); }
    c = mix(c, c * vec3(0.3, 0.285, 0.27) + vec3(0.05, 0.048, 0.045) * smoothstep(0.35, 0.75, n2 * 0.55 + n3 * 0.45), bp * (0.6 + 0.4 * smoothstep(0.3, 0.6, n4)) * (1.0 - 0.85 * wet)); c = mix(c, c * 0.16 + vec3(0.002), mark * bp);
  }
  vec3 crop = mix(vec3(0.5, 0.39, 0.13), vec3(0.62, 0.5, 0.19), n3);
  if (uHeath > 0.0) { float u = (P.x + P.z * 0.12) / 13.0, k = fract(sin(floor(u) * 12.9898) * 43758.5453), e = abs(fract(u) - 0.5); crop = mix(crop, k < 0.4 ? vec3(0.34, 0.3, 0.13) : vec3(0.3, 0.19, 0.11), k < 0.7 ? step(0.18, k) * 0.75 : 0.0) * (1.0 - 0.45 * smoothstep(0.44, 0.49, e)); }   /* the reach's fields lie in strips: standing, cut and ploughed (Session 3555) */
  c = mix(c, crop * 0.8, mA.b * 0.9);
  float grainK = nearK * (1.0 - snow);   /* the noise's mipmaps even it out as it shrinks */
  if (grainK > 0.0) { float gr = texture2D(noiseTex, P.xz * 2.3).g * 0.55 + texture2D(noiseTex, P.xz * 6.1 + 0.3).a * 0.45; c *= 1.0 + (gr - 0.5) * 0.3 * grainK; }
  return c;
}
`;
// where the land is not drawn, so that a room below it shows (a region's `holes`: in the vale, the cellar under the inn; Session 3304).
// With a `top`, only under that height: a mouth in a cliff's face (the cave behind the Deepwood's fall; Session 3387)
// With `r` and `plane`, round: within r of x, z, under the tilted plane that `plane()` hands back as [y at the middle,
// rise per metre of x, rise per metre of z], asked when the program is made, after the land is baked (the swallow hole,
// whose land is a 2 m grid that cannot fall sheer: the triangles that lean into it are not drawn; Session 3559)
const holes = (list) => (list || []).map((h) => { const f = (v) => v.toFixed(4), c = Math.cos(h.yaw), s = Math.sin(h.yaw);
  if (h.r !== undefined) { const [y, gx, gz] = h.plane(); return `{ vec2 q = vWPos.xz - vec2(${f(h.x)}, ${f(h.z)}); if (dot(q, q) < ${f(h.r * h.r)} && vWPos.y < ${f(y)} + ${f(gx)} * q.x + ${f(gz)} * q.y) discard; }`; }
  return `{ vec2 q = vWPos.xz - vec2(${f(h.x)}, ${f(h.z)}); if (abs(q.x * ${f(c)} - q.y * ${f(s)}) < ${f(h.hx)} && abs(q.x * ${f(s)} + q.y * ${f(c)}) < ${f(h.hz)}${h.top === undefined ? '' : ` && vWPos.y < ${f(h.top)}`}) discard; }`; }).join('\n');
const fcolor = (HOLE) => /* glsl */`
#ifndef FAR
${HOLE}
#endif
#ifdef FAR
  vec3 nrmW = normalize(vWN); vec4 mA = vec4(0.0);
#ifdef WIN
  mA.r = vWorn;
#endif
  vec4 mB = vec4(smoothstep(0.45, 0.62, texture2D(noiseTex, vWPos.xz * 0.0009).g) * smoothstep(230.0, 150.0, vWPos.y - uHigh) * smoothstep(1.0, 6.0, vWPos.y), 0.0, 0.0, 0.0);
  vec3 nKind = nrmW;
#ifdef WIN
  /* the window is lit and shaded by the near ground's rule (below), or where the two meet on a wall the window's half drew
     as a paler panel set into the rock (his *Not right* on the pass, 22 Dec 2026: "a clear break in one zone vs the
     other"; Session 3369) */
  vec3 nFlat = normalize(cross(dFdx(vWPos), dFdy(vWPos))); nFlat *= sign(nFlat.y + 1e-5);
  float sheer = smoothstep(0.45, 0.62, 1.0 - nFlat.y) * smoothstep(0.08, 0.28, nrmW.y - nFlat.y) * smoothstep(230.0, 150.0, length(vWPos - cameraPosition));
  nKind = kindN(nrmW, nFlat, sheer, vWPos);
  nrmW = normalize(mix(nrmW, nFlat, sheer * 0.5));
#endif
#else
  vec2 nq = texture2D(normalTex, landUV(vWPos.xz)).rg * 2.0 - 1.0;
  vec3 nrmW = vec3(nq.x, sqrt(max(1.0 - dot(nq, nq), 0.0)), nq.y);
  vec4 mA = texture2D(maskA, maskUV(vWPos.xz)); vec4 mB = texture2D(maskB, maskUV(vWPos.xz)); mA.r = max(mA.r, trodAt(vWPos.xz));
  /* a wall that stands up inside one cell of the 2 m grid (the falls track's bank, the upper tier's foot over the track's
     top) has its normal read between a flat point and a steep one, so across the cell it goes from level to sheer, and each
     band of the ground (grass, bare earth, a path's dirt, rock) drew as a stripe up the whole face: one pale, smooth, smeared
     face (Session 3316's note, his of 18 Dec: "the whole cliffside does not feel organic"). Where the surface itself is far
     steeper than the normal read says, it is the surface's slope that counts, near, where the grid is full */
  vec3 nFlat = normalize(cross(dFdx(vWPos), dFdy(vWPos))); nFlat *= sign(nFlat.y + 1e-5);
  if (vWN.y > 1.0005) nFlat = nrmW;   /* the strip hung under a square's edge (chunkGeo) is no cliff: drawn as rock, a pixel here and there of it was a dotted line across the grass from high up (Session 3770) */
#ifdef SCARP   /* and from as far as the city: a brink's turf ran down the drop in green panels where the land is drawn coarsely */
  float sheer = smoothstep(0.45, 0.62, 1.0 - nFlat.y) * smoothstep(0.08, 0.28, nrmW.y - nFlat.y) * smoothstep(1800.0, 1400.0, length(vWPos - cameraPosition));
#else
  float sheer = smoothstep(0.45, 0.62, 1.0 - nFlat.y) * smoothstep(0.08, 0.28, nrmW.y - nFlat.y) * smoothstep(230.0, 150.0, length(vWPos - cameraPosition));
#endif
  /* what the ground is (rock, earth, grass, a path) goes by the surface; the light leans only part way to it, or each
     triangle of the grid would show as a hard facet */
  vec3 nKind = kindN(nrmW, nFlat, sheer, vWPos);
  nrmW = normalize(mix(nrmW, nFlat, sheer * 0.5));
#endif
  vec3 nGeo = nKind; Face F; F.shelf = 0.0; F.under = 0.0; F.joint = 0.0; F.near = 0.0; F.steep = 0.0; F.tone = 0.5; F.fine = 0.5; F.moss = 0.0;
#if !defined(FAR) || defined(WIN)
  /* where Ironhaven's own rock covers it whole, what it covers is not worked out; at the edge of that it counts for nothing,
     so a read there with no neighbour to choose its mip by is not seen */
  vec3 nFace = nrmW; float away = length(vWPos - cameraPosition), kIron = uRust * smoothstep(300.0, 210.0, away) * smoothstep(0.2, 0.32, 1.0 - nKind.y);
  if (kIron < 1.0) F = cliffFace(vWPos, nrmW, 1.0 - nKind.y);
#endif
  if (uRust > 0.0) nrmW = ribbed(nrmW, vWPos);
  Iron R; R.k = 0.0; R.col = vec3(0.0); R.n = nrmW;
#if !defined(FAR) || defined(WIN)
  if (uRust > 0.0) {
    irX = dFdx(vWPos); irY = dFdy(vWPos); irW = smoothstep(0.35, 0.65, abs(normalize(vec3(nFace.x, 0.0, nFace.z) + vec3(1e-4, 0.0, 0.0)).x));
    if (kIron > 0.0) { R = ironFace(vWPos, nFace, away); R.k = kIron; nrmW = normalize(mix(nrmW, R.n, kIron)); }
  }
#endif
  diffuseColor.rgb = terrainAlbedo(vWPos, nGeo, mA, mB, F, R);
  /* the swirl under a column of rising air, seen from further off than the grass is drawn (render/shared.js) */
  { float lm = liftRing(vWPos.xz).y; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + vec3(0.04, 0.042, 0.016), lm * 0.6); }
  // wet (render/weather.js): the ground darkens in the rain, bare earth and road the most, and stays dark while it dries;
  // on the level parts of the roads and the yards water stands in the ruts (pud), a sheet that takes the sky
  float pud = 0.0, wetK = uWet > 0.0 ? uWet * (1.0 - roofOver(vWPos)) : 0.0;   /* dry under a roof (world/shelter.js) */
  if (wetK > 0.0) {
    float bare = clamp(mA.r + mA.g, 0.0, 1.0);
    diffuseColor.rgb *= 1.0 - wetK * (0.26 + 0.22 * bare);
    float pn = texture2D(noiseTex, vWPos.xz * 0.11).g * 0.7 + texture2D(noiseTex, vWPos.xz * 0.43).r * 0.3;
    /* the water's edge is soft and the ground about it darker, soaked; the water itself darker still, nearly black where you
       look down into it (Session 3317: pale blots with hard edges, lit brighter than the road at every angle, read as snow) */
    float pw = pn + bare * 0.12 - (1.0 - wetK) * 0.25, pflat = smoothstep(0.35, 0.65, bare) * smoothstep(0.985, 0.996, nGeo.y);
    pud = smoothstep(0.7, 0.86, pw) * pflat;
    diffuseColor.rgb *= 1.0 - smoothstep(0.6, 0.74, pw) * pflat * wetK * 0.3;
    diffuseColor.rgb *= 1.0 - pud * 0.72;
  }
`;
const FNORMAL = /* glsl */`normal = normalize((viewMatrix * vec4(nrmW, 0.0)).xyz);`;
// standing water: the sky's light off it, the more the lower the eye looks across it, and rain ringing it
const FLIGHT = /* glsl */`
if (pud > 0.0) {
  vec3 Vp = normalize(cameraPosition - vWPos);
  /* water's own Fresnel, with no floor: looked down into, a puddle shows its dark bottom; only at a low glance does it take
     the light of the sky low over the land (the haze's colour, darker than the sky overhead), broken by the rain on it */
  float fr = 0.02 + 0.98 * pow(max(1.0 - max(Vp.y, 0.0), 0.0), 5.0);
  vec2 cell = floor(vWPos.xz * 2.5), fc = fract(vWPos.xz * 2.5) - 0.5;
  float ph = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float rr = fract(uTime * 1.3 + ph), ring = smoothstep(0.05, 0.0, abs(length(fc) - rr * 0.45)) * (1.0 - rr) * uRain;
  float brk = 0.75 + 0.25 * texture2D(noiseTex, vWPos.xz * 0.9 + vec2(0.0, uTime * 0.05)).r;
  vec3 refl = mix(uFogColor, uSkyColor, 0.3) * 0.62 * brk + uSunColor * 0.02;
  outgoingLight = mix(outgoingLight, refl, clamp(pud * fr * 0.55 + ring * pud * 0.25, 0.0, 1.0));
}
`;

/* the near ground's holes are written into its shader, so a region with holes of its own has a program of its own */
export function material(far, def, win) {
  const cut = far ? '' : holes(def.holes);
  const m = lambert({ side: THREE.DoubleSide }, {
    key: win ? 'terrainWin' : far ? 'terrainFar' : cut || def.scarp ? 'terrain:' + def.id : 'terrain',
    vmain: 'if (uSunk.w > 0.0) { vec3 at = (modelMatrix * vec4(transformed, 1.0)).xyz; float q = distance(at.xz, uSunk.xy); transformed.y -= uSunk.w * uSunk.z * smoothstep(330.0, 180.0, q); }',
    vpars: 'uniform vec4 uSunk; varying vec3 vWN;\n#ifdef WIN\nattribute float worn; varying float vWorn;\n#endif', vnormal: 'vWN = normal;\n#ifdef WIN\nvWorn = worn;\n#endif',
    fpars: FPARS, fcolor: fcolor(cut), fnormal: FNORMAL, flight: FLIGHT, uniforms: SHELTER_U,
  });
  if (!far && def.scarp) m.defines = { SCARP: 1 };   /* its courses are a great cliff's (`cliffFace`) */
  if (far) m.defines = win ? { FAR: 1, WIN: 1 } : { FAR: 1 };
  return m;
}

const indexCache = {};
function indexFor(n) {
  if (indexCache[n]) return indexCache[n];
  const w = n + 1, idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  // skirts: one strip a side, hanging from the edge vertices
  const base = w * w;
  const side = (get, o, flip) => {
    for (let i = 0; i < n; i++) {
      const a = get(i), b = get(i + 1), c = base + o + i, d = c + 1;
      if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
  };
  side((i) => i, 0, false);
  side((i) => n * w + i, w, true);
  side((i) => i * w, 2 * w, true);
  side((i) => i * w + n, 3 * w, false);
  return (indexCache[n] = new THREE.BufferAttribute(new Uint16Array(idx), 1));
}

function joined(L) {
  const g = new THREE.BufferGeometry(), V = L[0].attributes.position.count, I = L[0].index.count, P = new Float32Array(V * 3 * L.length), N = new Float32Array(V * 3 * L.length), X = new (V * L.length > 65535 ? Uint32Array : Uint16Array)(I * L.length);
  L.forEach((q, k) => { P.set(q.attributes.position.array, V * 3 * k); N.set(q.attributes.normal.array, V * 3 * k); const a = q.index.array; for (let i = 0; i < I; i++) X[I * k + i] = a[i] + V * k; });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.computeBoundingSphere(); return g;
}
function chunkGeo(cx, cz, lod) {
  const step = STEPS[lod], n = (CH / Land.RES) / step, w = n + 1, H = Land.heightGrid(), GN = Land.N;
  const i0 = cx * (CH / Land.RES), j0 = cz * (CH / Land.RES);
  const pos = new Float32Array((w * w + 4 * w) * 3), nor = new Float32Array((w * w + 4 * w) * 3);
  let p = 0;
  const put = (gi, gj, drop) => {
    const k = gj * GN + gi;
    if (drop && (gi === 0 || gj === 0 || gi === GN - 1 || gj === GN - 1)) drop = 110;
    pos[p] = gi * Land.RES - Land.HALF; pos[p + 1] = H[k] - drop; pos[p + 2] = gj * Land.RES - Land.HALF;
    nor[p] = 0; nor[p + 1] = drop && drop < 110 ? 9 : 1; nor[p + 2] = 0; p += 3;   /* 9 tells the shader it is a hung strip's foot; at the region's own rim it is a face to be seen */
  };
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) put(i0 + i * step, j0 + j * step, 0);
  const drop = step * Land.RES * 1.6 + 1;
  for (let i = 0; i < w; i++) put(i0 + i * step, j0, drop);
  for (let i = 0; i < w; i++) put(i0 + i * step, j0 + n * step, drop);
  for (let j = 0; j < w; j++) put(i0, j0 + j * step, drop);
  for (let j = 0; j < w; j++) put(i0 + n * step, j0 + j * step, drop);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(indexFor(n));
  g.computeBoundingSphere();
  return g;
}

/* The way's window (Session 3353). His *Not right* on the pass (21 Dec 2026): "beyond the trigger zone that prompts
   travelling to the next zone, it looks like shit ... complete the path beyond the trigger zone so it looks more
   immersive." Beyond the loaded region's square the land is the backdrop, a grid whose cells are a hundred metres
   across there, drawn with no road and no rock: from the stones at the pass's crest, twelve metres short of the
   crossing, the road stopped at your feet and past it lay one smooth yellow slope, the defile's walls gone. So beyond
   each way the neighbour's own land is drawn near (`winGeo`): `WIN.along` either side of the way and `WIN.out` out from
   the edge, a few metres a step near the edge and wider further out, with its roads worn in (`worn`, which the shader
   reads as the near ground reads its road mask) and its faces drawn as the near ground's are. The backdrop is sunk
   under all of it but its rim (`underWindow`), and the window's rim goes down under the backdrop, so the one gives way
   to the other out where the haze is. No grass and no trees on it yet. It is shown only within `WIN.near` of the way,
   with the backdrop sunk under it then and whole otherwise: from the village it drew the pass's walls in a gap of the
   golden hour's skyline, which is composed (its fixed view). First guesses, all of them */
const WIN = { along: 380, out: 900, da: 2, n: 120, rim: 150, sink: 150, drop: 8, near: 450, lap: 2, under: 3 };
/* and a mend (Session 3571): a stretch of a region's edge with no way through it, where what is beyond stands so high and
   so steep that the backdrop's cells cannot hold it. East of Ironhaven the red cliff ran out of the square at x 1024 and
   from there was four or five great flat faces of the backdrop, set back from it and in another tone: a cut end, seen
   from the city's east wall and half the heath (found by Session 3555). It is a window like a way's, but of a size of its
   own (`size`) and always there, with the backdrop always sunk under it, so nothing changes as one walks */
const MEND = { ironhaven: [{ id: 'eastcliff', edge: 'e', at: -500, size: { ...WIN, along: 620, out: 1300, da: 4, n: 84 } }] };
const mends = () => MEND[Land.region().id] || [];
const outOf = (w, x, z) => (w.edge === 'w' ? -x : w.edge === 'e' ? x : w.edge === 'n' ? -z : z) - Land.HALF;
const alongOf = (w, x, z) => (w.edge === 'w' || w.edge === 'e' ? z : x) - w.at;
const under = (w, W, x, z) => { const s = outOf(w, x, z); return s > -W.sink && s < W.out - W.sink && Math.abs(alongOf(w, x, z)) < W.along - W.sink; };
function underWindow(x, z) {
  for (const w of Land.region().ways || []) {
    if (w.shut) continue;   /* a shut way has no window: nobody comes near enough to want one (Session 3530) */
    // and inside the square too, where the backdrop is otherwise let down to it slowly: its first cell out from the edge
    // stood up through the window there as one green slope
    if (under(w, WIN, x, z)) return true;
  }
  return false;
}
const underMend = (x, z) => { for (const w of mends()) if (under(w, w.size, x, z)) return true; return false; };
/* the neighbour's roads, as segments in the loaded region's measure */
function roadsOf(w) {
  const R = Land.region(), N = w.to && REGIONS[w.to], segs = [];
  if (!N || !N.roads) return segs;
  const dx = N.origin[0] - R.origin[0], dz = N.origin[1] - R.origin[1];
  /* only those that reach the window (Session 3530): a neighbour with a kilometre of roads far from the way cost the window a second of measuring to them */
  const near = (x, z) => { const s = outOf(w, x, z); return s > -30 && s < WIN.out + 30 && Math.abs(alongOf(w, x, z)) < WIN.along + 30; };
  for (const k in N.roads) { const P = N.roads[k]; for (let i = 1; i < P.length; i++) if (near(P[i - 1].x + dx, P[i - 1].z + dz) || near(P[i].x + dx, P[i].z + dz)) segs.push([P[i - 1].x + dx, P[i - 1].z + dz, P[i].x + dx, P[i].z + dz]); }
  return segs;
}
function segDist(x, z, s) {
  const ex = s[2] - s[0], ez = s[3] - s[1], l = ex * ex + ez * ez || 1;
  const t = Math.max(0, Math.min(1, ((x - s[0]) * ex + (z - s[1]) * ez) / l));
  return Math.hypot(x - s[0] - ex * t, z - s[1] - ez * t);
}
/* (a road further off than its worn ground is wide leaves none here: it is not measured to; Session 3587) */
const WORN = 4.5, nigh = (x, z, s) => x > Math.min(s[0], s[2]) - WORN && x < Math.max(s[0], s[2]) + WORN && z > Math.min(s[1], s[3]) - WORN && z < Math.max(s[1], s[3]) + WORN;
function winGeo(w) { const o = {}; for (const _ of winRows(w, o)); return o.geo; }
/* the same a few points at a time, while its region is the one loaded: put in `out.geo` */
function* winRows(w, out) {
  const W = w.size || WIN;
  const na = Math.round((W.along * 2) / W.da), no = W.n + 1, wa = na + 1, wo = no + 1;
  const pos = new Float32Array(wa * wo * 3), worn = new Float32Array(wa * wo), idx = [];
  const sd = w.edge === 'w' || w.edge === 'n' ? -1 : 1, side = w.edge === 'w' || w.edge === 'e';
  // the roads near enough to matter, for the worn ground
  const segs = roadsOf(w).filter((g) => { const mx = (g[0] + g[2]) / 2, mz = (g[1] + g[3]) / 2; const s = outOf(w, mx, mz), a = Math.abs(alongOf(w, mx, mz)); return s > -20 && s < W.out + 20 && a < W.along + 20; });
  for (let j = 0; j < wo; j++) {
    // the first row lies under the near ground's edge, `WIN.lap` inside it and `WIN.under` down, and the second is that
    // edge to the centimetre: the two grids met at the edge on rows of different steps (5 m against 2), and where they
    // parted the sky showed through the pass's floor and walls (his *Not right* on the pass, 22 Dec 2026; Session 3369)
    const s = j === 0 ? -W.lap : W.out * Math.pow((j - 1) / (no - 1), 1.6);
    for (let i = 0; i < wa; i++) {
      if (i % 40 === 39) yield;
      const a = -W.along + i * W.da, k = j * wa + i;
      const x = side ? sd * (Land.HALF + s) : w.at + a, z = side ? w.at + a : sd * (Land.HALF + s);
      // its rim goes down under the backdrop
      const rim = Math.max(smooth(W.out - W.rim, W.out, s), smooth(W.along - W.rim, W.along, Math.abs(a)));
      const y = j === 0 ? Land.heightAt(x, z) - W.under : j === 1 ? Land.heightAt(x, z) : farHeight(x, z);
      pos[k * 3] = x; pos[k * 3 + 1] = y - rim * W.drop; pos[k * 3 + 2] = z;
      let d = 1e9; for (const g of segs) if (nigh(x, z, g)) d = Math.min(d, segDist(x, z, g));
      worn[k] = Math.max(0.44 * smooth(4.4, 2.1, d), 0.56 * smooth(2.1, 1.3, d));
    }
  }
  for (let j = 0; j < no; j++) for (let i = 0; i < na; i++) { const a = j * wa + i, b = a + 1, c = a + wa, d = c + 1; idx.push(a, c, b, b, c, d); }
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('worn', new THREE.BufferAttribute(worn, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the grid runs along the edge one way or the other by which edge it is, so its winding does too: the ground faces up
  const nr = g.attributes.normal.array; if (nr[wa * 3 + 1] < 0) for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
  // the edge and the row under it take the normals of the ground beyond: lit by the lap's slope, the edge drew as a pale
  // line across the road
  for (let i = 0; i < wa * 3; i++) nr[i] = nr[wa * 3 + i] = nr[wa * 6 + i];
  out.geo = g;
}

function farGeo(win) { const o = {}; for (const _ of farRows(Land.region(), win, o)); return o.geo; }
/* the same, a third of a row at a time, whichever region is loaded meanwhile (`Terrain.ahead`): put in `out.geo` */
function* farRows(def, win, out) {
  const n = 110, span = 15000, w = n + 1, pos = new Float32Array(w * w * 3), idx = [];
  const inner = Land.HALF;
  const point = (i, j) => {
    // denser near the middle: warp the grid so cells grow with distance
    const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1;
    const x = Math.sign(u) * Math.pow(Math.abs(u), 1.7) * span * 0.5, z = Math.sign(v) * Math.pow(Math.abs(v), 1.7) * span * 0.5;
    const k = (j * w + i) * 3;
    const edge = Math.max(Math.abs(x), Math.abs(z));
    let y = edge < inner ? Land.rawHeight(x, z) : farHeight(x, z);   /* beyond the square, the neighbours' land where they lie (world/regions.js) */
    if ((win && underWindow(x, z)) || underMend(x, z)) y -= 320;
    else if (edge < inner) y -= 320 * Math.min(1, (inner - edge) / 80);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
  };
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i += 37) { Land.asIf(def, () => { for (let e = Math.min(w, i + 37), q = i; q < e; q++) point(q, j); }); yield; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  out.geo = g;
}

export class Terrain {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.name = 'terrain';
    this.mats = {}; this.mat = this.mats[Land.region().id] = material(false, Land.region());
    this.chunks = [];
    for (let cz = 0; cz < CN; cz++) for (let cx = 0; cx < CN; cx++) {
      const mesh = new THREE.Mesh(chunkGeo(cx, cz, 3), this.mat);
      mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.chunks.push({ cx, cz, mesh, geos: [null, null, null, mesh.geometry], lod: 3, x: (cx + 0.5) * CH - Land.HALF, z: (cz + 0.5) * CH - Land.HALF });
    }
    this.backs = {}; this.coming = {}; this.views = {}; COMING.push((id) => this.viewAhead(id));   /* each region's backdrop, and its windows and mends, kept (Session 3587) */
    this.farGeos = this.backs[Land.region().id] = [farGeo(false), null]; this.far = new THREE.Mesh(this.farGeos[0], material(true));
    this.far.matrixAutoUpdate = false; this.far.frustumCulled = false;
    this.group.add(this.far);
    this.winMat = material(true, null, true); this.wins = [];
    this.windows();
    scene.add(this.group);
    this.lastX = 1e9; this.lastZ = 1e9;
  }
  /* Chunks that lie side by side at one coarse step are drawn as one (Session 3753): four by four where all sixteen are at one of the two
     coarsest, else two by two at any but the finest. The same triangles in a third of the draws: a high place looked out over a hundred and
     fifty chunks. A block is made the first time it is wanted and kept with the chunks it is of */
  blocks() {
    for (const m of this.whole || []) m.visible = false; this.whole = []; for (const c of this.chunks) c.mesh.visible = true;
    const B = this.block || (this.block = new Map()), at = (x, z) => this.chunks[z * CN + x];
    for (const w of [4, 2]) for (let cz = 0; cz < CN; cz += w) for (let cx = 0; cx < CN; cx += w) {
      const lod = at(cx, cz).lod; if (lod < (w === 4 ? 2 : 1)) continue; const set = []; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const c = at(cx + i, cz + j); if (c.lod === lod && c.mesh.visible) set.push(c); } if (set.length < w * w) continue;
      const key = w + ':' + cx + ':' + cz + ':' + lod; let m = B.get(key);
      if (!m) { m = new THREE.Mesh(joined(set.map((c) => c.geos[lod])), this.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); B.set(key, m); }
      m.material = this.mat; m.visible = true; this.whole.push(m); for (const c of set) c.mesh.visible = false;
    }
  }
  unblock() { for (const m of (this.block || new Map()).values()) { this.group.remove(m); m.geometry.dispose(); } this.block = null; this.whole = []; for (const c of this.chunks) c.mesh.visible = true; }
  /* another region has been loaded (world/land.js, `use`): every chunk is cut again from its heights, coarsest first as
     at the start, and the backdrop with them. The meshes stay; what they were cut from before is let go (Session 3331) */
  rebuild() {
    const def = Land.region(); this.mat = this.mats[def.id] || (this.mats[def.id] = material(false, def)); this.unblock();
    for (const c of this.chunks) {
      for (const g of c.geos) if (g) g.dispose();
      c.geos = [null, null, null, chunkGeo(c.cx, c.cz, 3)]; c.lod = 3; c.mesh.geometry = c.geos[3]; c.mesh.material = this.mat;
    }
    for (const _ of this.ahead(def)); this.farGeos = this.backs[def.id]; this.far.geometry = this.farGeos[0];
    this.windows();
    this.lastX = 1e9; this.lastZ = 1e9;
  }
  /* a region's backdrop before it is loaded, in spare time (world/regions.js, `landAhead`; Session 3587) */
  *ahead(def) {
    if (this.backs[def.id]) return;
    const o = this.coming[def.id] || (this.coming[def.id] = { geo: null, work: null }); if (!o.work) o.work = farRows(def, false, o);
    while (!o.work.next().done) yield;
    if (!this.backs[def.id]) this.backs[def.id] = [o.geo, null];
  }
  /* the ground's material for a region not loaded yet, and the windows' onto its neighbours, each on a mesh to draw it once by (render/post.js, `warm`; Session 3789) */
  taste(def) { const m = this.mats[def.id] || (this.mats[def.id] = material(false, def)); return [m, this.winMat].map((q) => { const o = new THREE.Mesh(this.chunks[0].mesh.geometry, q); o.receiveShadow = true; return o; }); }
  /* the loaded region's windows onto its neighbours, made again from its ways (`winGeo`) */
  windows() {
    for (const m of [...this.wins, ...this.mended || []]) this.group.remove(m);
    const id = Land.region().id, had = this.views[id];
    if (had) { this.wins = had.wins; this.mended = had.mended; for (const m of this.wins) { m.visible = false; this.group.add(m); } for (const m of this.mended) this.group.add(m); return; }
    const v = this.view(); this.wins = v.wins; this.mended = v.mended; for (const m of [...this.wins, ...this.mended]) this.group.add(m);
  }
  /* made, and in nobody's sight: for a region that is loaded, or one that is coming */
  view(geos) {
    const id = Land.region().id, wins = (Land.region().ways || []).filter((w) => REGIONS[w.to] && !w.shut /* the edge's wind holds everyone 40 m off a shut way: the backdrop is enough there, and the window cost the Deepwood a second of its load (Session 3530) */).map((w) => {
      const out = {}, m = new THREE.Mesh(new THREE.BufferGeometry(), this.winMat); m.userData.job = { work: winRows(w, out), out }; m.name = 'window:' + w.id; m.visible = false;
      const side = w.edge === 'w' || w.edge === 'e', sd = w.edge === 'w' || w.edge === 'n' ? -1 : 1;
      m.userData.at = side ? [sd * Land.HALF, w.at] : [w.at, sd * Land.HALF];
      m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
    });
    const mended = mends().map((w, i) => { const m = new THREE.Mesh(geos ? geos[i] : winGeo(w), this.winMat); m.name = 'mend:' + w.id; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; });
    return (this.views[id] = { wins, mended });
  }
  /* and cut before anybody is there (core/idle.js, `COMING`; Session 3880) */
  *viewAhead(id) { const G_ = []; if (!this.views[id]) for (const w of mends()) { const o = {}; yield* winRows(w, o); G_.push(o.geo); yield; } const v = this.views[id] || this.view(G_); yield; for (const m of v.wins) yield* this.cut(m); yield* this.sunk(id); }
  /* A window is made in spare time (Session 3587): it and the backdrop that is sunk under it were a third of a second of every
     start of the game, and few go near the pass. One who comes near first finds it made there and then, in the frame it is
     first shown in (`showWindows`) */
  *windowsAhead() {
    const id = Land.region().id, wins = this.wins, here = () => Land.region().id === id && this.wins === wins; if (!wins.length) return;
    for (const m of wins) for (const _ of this.cut(m)) { yield; if (!here()) return; }
    for (const _ of this.sunk(id)) { yield; if (!here()) return; }
  }
  *cut(m) { const J = m.userData.job; if (!J) return; while (!J.work.next().done) yield; m.geometry = J.out.geo; m.userData.job = null; }
  *sunk(id) {
    const B = this.backs[id]; if (B[1]) return;
    const o = B.o || (B.o = {}), work = B.work || (B.work = farRows(REGIONS[id], true, o)); while (!work.next().done) yield; B[1] = o.geo; B.work = B.o = null;
  }
  /* a window shows only near its way, and the backdrop is sunk under it only while it shows */
  showWindows(x, z) {
    let any = false;
    for (const m of this.wins) { const a = m.userData.at; m.visible = Math.hypot(x - a[0], z - a[1]) < WIN.near; any = any || m.visible; if (m.visible && m.userData.job) for (const _ of this.cut(m)); }
    if (any && !this.farGeos[1]) for (const _ of this.sunk(Land.region().id));
    const g = this.farGeos[any ? 1 : 0]; if (g && this.far.geometry !== g) this.far.geometry = g;
  }
  update(cam) {
    const x = cam.position.x, z = cam.position.z;
    this.showWindows(x, z);
    if (Math.abs(x - this.lastX) + Math.abs(z - this.lastZ) < 6) return;
    this.lastX = x; this.lastZ = z;
    let built = 0, pending = false;
    for (const c of this.chunks) {
      const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - CH * 0.5;
      const lod = d < RANGES[0] ? 0 : d < RANGES[1] ? 1 : d < RANGES[2] ? 2 : 3;
      if (lod === c.lod) continue;
      if (!c.geos[lod]) { if (built > 3 && lod > 0) { pending = true; continue; } c.geos[lod] = chunkGeo(c.cx, c.cz, lod); built++; }
      c.mesh.geometry = c.geos[lod]; c.lod = lod;
    }
    if (pending) this.lastX = 1e9; else this.blocks();
  }
}
