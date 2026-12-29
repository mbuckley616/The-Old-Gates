/* global THREE */
/* The Mark's house kit: what its houses are drawn with (Session 4011). `world/mark-kit.js` is the contract. Any file of the Mark may import `Pen`, `M` and
   `kitMaterial` from here, to cut a stair, a bridge or a quay from the houses' own stone, timber and snow; none may change them, and their names and arguments are as firm as the contract's. The easy way is
   `D.shape` there, which hands over a pen that already draws into the piece's meshes. By hand:
     const P = new Pen(false, 1 << 12), h = { x, z, F: y, a: yaw };  new Kit(P, P).home(h);  P.ink(0x666a71, M.block, 0.03).box(x0, x1, y0, y1, z0, z1, 63);
     const m = new THREE.Mesh(P.geometry(), kitMaterial());       (a pen that drew nothing has `P.ni` 0: make no mesh of it)
   `ink(colour, stuff, spread)` says what is drawn from then on, `spread` how much one face's shade may differ from the next. Then `F(x0, x1, y0, y1, z)` a face to the front, `T(x0, x1, z0, z1, y)` one that
   looks up, `U` down, `L` and `R` (z0, z1, y0, y1, x) to the sides, `box(..., sides, k)` (sides: 1 front, 2 back, 4 left, 8 right, 16 top, 32 under, 63 all), `quad` (four corners, anticlockwise as one looks at
   it), `tri`, `beam`, `drum`. Never give `quad` a corner twice: its normal is nothing and it is drawn black; use `tri`.
   `Pen` is the house buffer of Ironhaven's kit (as the Coast's kit has it, with a frame for a face) and two things more: `beam` and `drum`. One material draws all of it: a
   corner says what it is made of (`M`), and the second number of a corner is a flag of that stuff's own (`aSurf.y`): for a lit window when its people sleep, for trodden snow how trodden */
import { lambert } from '../render/shared.js';
import { Pen as Base } from './coast-kit-mat.js';

export const M = { plain: 0, rubble: 1, block: 2, log: 3, board: 4, window: 5, pane: 6, shingle: 7, snow: 8, ends: 9, grain: 10, cloth: 11, ice: 12, iron: 13, trod: 14, carved: 15, fire: 16, hide: 17, turf: 18 };

export class Pen extends Base {
  /* a squared timber from one place to another, `r` half its thickness (and `q` the other way, if it is a plank) */
  beam(ax, ay, az, bx, by, bz, r, q = r) {
    let dx = bx - ax, dy = by - ay, dz = bz - az; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let ux, uy, uz; if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; uz = 0; } else { const m = Math.hypot(dx, dz); ux = -dz / m; uy = 0; uz = dx / m; }
    let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux; { const m = Math.hypot(vx, vy, vz) || 1; vx /= m; vy /= m; vz /= m; }
    const at = (e, s, t) => (e ? [bx + ux * s * r + vx * t * q, by + uy * s * r + vy * t * q, bz + uz * s * r + vz * t * q] : [ax + ux * s * r + vx * t * q, ay + uy * s * r + vy * t * q, az + uz * s * r + vz * t * q]);
    const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = S.map(([s, t]) => at(0, s, t)), B = S.map(([s, t]) => at(1, s, t));
    for (let i = 0; i < 4; i++) { const j = (i + 1) & 3; this.quad(...A[j], ...A[i], ...B[i], ...B[j], 0.86, 1); }
    this.quad(...A[0], ...A[1], ...A[2], ...A[3], 0.9, 0.9); return this.quad(...B[1], ...B[0], ...B[3], ...B[2], 0.95, 0.95);
  }
  /* round, upright: `r0` at the foot, `r1` at the head, `n` sides; `lid` closes its head */
  drum(x, y, z, r0, r1, h, n = 8, lid = true, k0 = 0.8) {
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      if (r1 > 0.001) this.quad(x + cb * r0, y, z + sb * r0, x + ca * r0, y, z + sa * r0, x + ca * r1, y + h, z + sa * r1, x + cb * r1, y + h, z + sb * r1, k0, 1); else this.tri(x + cb * r0, y, z + sb * r0, x + ca * r0, y, z + sa * r0, x, y + h, z, k0, 1);
      if (lid && r1 > 0.001) this.tri(x + cb * r1, y + h, z + sb * r1, x + ca * r1, y + h, z + sa * r1, x, y + h, z); }
    return this;
  }
}

let mat = null;
export function kitMaterial() {
  if (mat) return mat;
  mat = lambert({ vertexColors: true }, {
    key: 'markkit',
    vpars: 'attribute vec2 aSurf; varying vec2 vS; varying vec3 vWN; uniform float uNight; uniform sampler2D noiseTex;',
    vnormal: 'vS = aSurf; vWN = normal;',
    vmain: `if (abs(aSurf.x - ${M.cloth.toFixed(1)}) < 0.5 && aSurf.y > 0.5) { float ph = uTime * 2.0 + position.x * 0.9 + position.z * 0.7 + position.y * 1.1, g = texture2D(noiseTex, position.xz * 0.02 - uTime * 0.04 * uWind.xy).r; transformed.xz += uWind.xy * (sin(ph) * 0.1 + (g - 0.3) * 0.4) * uWind.z; }`,
    fpars: 'varying vec2 vS; varying vec3 vWN; uniform float uNight; uniform sampler2D noiseTex; vec3 kEm;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos; float id = floor(vS.x + 0.5), flat_ = step(0.75, abs(nn.y)), F = vS.y; kEm = vec3(0.0);
      vec2 tg = length(nn.xz) > 0.02 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0);
      vec2 uv = flat_ > 0.5 && id != 7.0 ? wp.xz : vec2(dot(wp.xz, tg), wp.y);
      float n1 = texture2D(noiseTex, uv * 0.045).r, n2 = texture2D(noiseTex, uv * 0.23).g, n3 = texture2D(noiseTex, uv * 1.1).b;
      vec3 c = diffuseColor.rgb;
      if (id == 0.0) c *= 0.9 + 0.2 * n2;
      else if (id == 1.0 || id == 2.0) {
        /* field stone, no two of a size (1), or the great dark blocks of the terraces (2); both with ice and lichen in the joints */
        vec2 sz = id == 1.0 ? vec2(0.62, 0.34) : vec2(1.7, 0.78), q = uv / sz; q += (vec2(n2, n3) - 0.5) * (id == 1.0 ? 0.42 : 0.1); float row = floor(q.y); q.x = q.x * (0.8 + 0.5 * fract(row * 0.618)) + row * 0.43;
        vec2 f = fract(q), cell = floor(q), fw = fwidth(uv / sz) + 0.001; float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, tone2 = texture2D(noiseTex, cell * 0.0417 + 0.11).r;
        vec2 e = min(f, 1.0 - f) * sz; float seen = 1.0 - smoothstep(0.25, 0.7, max(fw.x, fw.y)), w = id == 1.0 ? 0.045 : 0.03, j = 1.0 - smoothstep(w * 0.4, w * 1.6, min(e.x, e.y));
        c *= mix(1.0, (0.62 + 0.62 * tone) * (0.86 + 0.28 * n3), 0.35 + 0.65 * seen); c = mix(c, c * vec3(1.12, 1.0, 0.84), step(0.62, tone2) * 0.6 * seen); c *= 1.0 - 0.6 * j * seen;
        c = mix(c, vec3(0.6, 0.68, 0.78), smoothstep(0.6, 0.8, n1 * 0.6 + n2 * 0.4) * j * 0.55 * seen);
        if (id == 2.0) c *= 0.8 + 0.4 * n1;
      }
      else if (id == 3.0) {
        /* round logs laid one on another, the gap between them stopped with moss */
        float v = uv.y / 0.36, f = fract(v), fw = fwidth(v), seen = 1.0 - smoothstep(0.3, 0.8, fw), gr = texture2D(noiseTex, vec2(uv.x * 0.12 + floor(v) * 0.37, uv.y * 2.0)).g, tone = texture2D(noiseTex, vec2(floor(v) * 0.131, floor(uv.x * 0.14 + floor(v) * 0.5) * 0.17)).a;
        float r = sqrt(max(1.0 - (f * 2.0 - 1.0) * (f * 2.0 - 1.0), 0.0)); c *= mix(0.78, (0.34 + 0.74 * r) * (0.86 + 0.2 * f), seen) * (0.72 + 0.4 * gr) * (0.82 + 0.36 * tone);
      }
      else if (id == 4.0) {
        /* planks set upright, tarred, each its own shade; a narrow lath over every joint */
        float u = uv.x / 0.24, f = fract(u), fw = fwidth(u), seen = 1.0 - smoothstep(0.35, 0.9, fw), tone = texture2D(noiseTex, vec2(floor(u) * 0.0731, 0.4)).a, gr = texture2D(noiseTex, vec2(uv.x * 2.2, uv.y * 0.14)).g;
        c *= (0.7 + 0.42 * gr) * mix(0.95, 0.72 + 0.56 * tone, 0.3 + 0.7 * seen); c *= 1.0 - 0.62 * (1.0 - smoothstep(0.03, 0.12, min(f, 1.0 - f))) * seen; c = mix(c, c * 1.5 + 0.02, smoothstep(0.6, 0.85, n1) * 0.35);
      }
      else if (id == 5.0) { float up = awake(wp, F / 255.0); kEm = vec3(1.0, 0.5, 0.15) * (0.7 + 0.4 * n1) * max(0.16, paneLit(wp, uNight) * up) * 2.3; c = vec3(0.16, 0.1, 0.05); }
      else if (id == 6.0) { float sky = smoothstep(-0.2, 0.9, fract(wp.y * 0.31) * 0.5 + n1 * 0.6); c = mix(vec3(0.02, 0.024, 0.03), vec3(0.24, 0.32, 0.42) * (1.0 - 0.9 * uNight), 0.35 * sky); }
      else if (id == 7.0) {
        /* split shingles in courses, silvered by weather */
        float sl = max(0.12, length(nn.xz)), v = wp.y / sl / 0.34, row = floor(v); vec2 t = vec2(dot(wp.xz, tg) / 0.26 + row * 0.47, v), f = fract(t), fw = fwidth(t);
        float seen = 1.0 - smoothstep(0.35, 0.9, max(fw.x, fw.y)), tone = texture2D(noiseTex, vec2(floor(t.x), row) * 0.0531 + 0.21).a, lap = 0.62 + 0.38 * smoothstep(0.0, 0.3, f.y), gap = smoothstep(0.02, 0.12, min(f.x, 1.0 - f.x));
        c *= mix(0.86, lap * mix(0.55, 1.0, gap), seen) * (0.7 + 0.6 * mix(0.5, tone, seen)) * (0.86 + 0.26 * n1);
      }
      else if (id == 8.0) { c *= 0.94 + 0.08 * n2 + 0.04 * n1; float d = length(cameraPosition - wp), gl = texture2D(noiseTex, uv * 5.3).a * texture2D(noiseTex, uv * 7.9 + cameraPosition.xz * 0.05).r; c += smoothstep(0.62, 0.74, gl) * 0.5 * (1.0 - smoothstep(6.0, 22.0, d)); }
      else if (id == 9.0) {
        /* the ends of stacked logs */
        vec2 q = uv / 0.25; q.x += floor(q.y) * 0.5; vec2 f = fract(q) - 0.5; float r = length(f), fw = max(fwidth(q.x), fwidth(q.y)), seen = 1.0 - smoothstep(0.35, 0.9, fw), tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a;
        c *= (0.7 + 0.5 * tone); c = mix(c * 0.55, mix(c * (0.82 + 0.18 * sin(r * 46.0)), c * 0.35, smoothstep(0.36, 0.44, r)) * (1.0 - 0.9 * smoothstep(0.46, 0.5, r)), seen);
      }
      else if (id == 10.0) { float gr = texture2D(noiseTex, flat_ > 0.5 ? vec2(uv.x * 0.2, uv.y * 2.2) : vec2(uv.x * 2.2, uv.y * 0.16)).g; c *= 0.7 + 0.48 * gr; }
      else if (id == 11.0) c *= 0.86 + 0.24 * n2;
      else if (id == 12.0) { c *= 0.82 + 0.4 * n2; kEm = c * 0.05; }
      else if (id == 13.0) c *= 0.8 + 0.4 * n2;
      else if (id == 14.0) {
        /* snow over flagstones: F, 0 nobody walks there, 255 swept and worn to the stone */
        float trod = F / 255.0; vec2 q = uv / vec2(0.92, 0.66); q += (vec2(n2, n3) - 0.5) * vec2(0.16, 0.2); float row = floor(q.y); q.x = q.x * (0.75 + 0.5 * fract(row * 0.618)) + row * 0.37; vec2 f = fract(q), fw = fwidth(uv) / vec2(0.92, 0.66); float tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a, seen = 1.0 - smoothstep(0.15, 0.6, max(fw.x, fw.y)), jt = min(min(f.x, 1.0 - f.x) * 0.92, min(f.y, 1.0 - f.y) * 0.66);
        vec3 stone = vec3(0.13, 0.14, 0.155) * mix(1.0, 0.6 + 0.8 * tone, seen) * (0.8 + 0.4 * n3); float rime = smoothstep(0.35, 0.7, n2 * 0.6 + n3 * 0.5) * 0.4, bare = smoothstep(0.42, 0.68, trod * 0.9 + (n1 - 0.5) * 0.7 + (n2 - 0.5) * 0.5 + (tone - 0.5) * 0.3 * seen) * mix(0.72, smoothstep(0.0, 0.06, jt + (n3 - 0.5) * 0.05), seen * 0.62) * (1.0 - rime);
        c *= 0.93 + 0.1 * smoothstep(0.3, 0.7, n1); vec3 snow = c * (0.95 + 0.07 * n2) * mix(vec3(1.0), vec3(0.78, 0.8, 0.84), smoothstep(0.1, 0.5, trod) * (0.5 + 0.5 * n3)); c = mix(snow, stone, bare);
      }
      else if (id == 15.0) {
        /* carved: two ribbons plaited along the timber, cut into its face */
        float L = flat_ > 0.5 ? wp.x + wp.z : dot(wp.xz, tg) + wp.y * 0.9, a = L * 21.0, v = sin(a * 0.5 + 1.0) * 0.9, fw = fwidth(L) * 21.0, seen = 1.0 - smoothstep(0.7, 2.0, fw);
        float s = min(abs(v - sin(a) * 0.7), abs(v + cos(a) * 0.7)), cut = 1.0 - smoothstep(0.2, 0.5, s); c *= mix(0.92, 0.74 + 0.5 * cut, seen) * (0.82 + 0.3 * n2);
      }
      else if (id == 16.0) { float fl = 0.7 + 0.3 * sin(uTime * 7.0 + wp.x * 3.0 + wp.z * 2.0) * sin(uTime * 3.1 + wp.x); kEm = c * (0.6 + 0.8 * n3) * fl * 3.4; c *= 0.2; }
      else if (id == 17.0) c *= 0.7 + 0.5 * n1 + 0.2 * n3;
      else c *= 0.6 + 0.5 * n2 + 0.35 * n3;
      diffuseColor.rgb = c;
    }`,
    flight: 'outgoingLight += kEm;',
  });
  return mat;
}
