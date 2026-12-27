/* global THREE */
/* The Gilded Coast's house kit: what its houses are drawn with (Session 3703). `world/coast-kit.js` is the contract; only
   the kit's own files import this one.
   `Pen` is the house buffer of Ironhaven's kit (`Buf`, world/ironhaven-kit-house.js) with two things more: a face may be
   drawn in a frame of its own, so that a front, a back and a side are drawn by the same lines (`frame`), and a corner may
   carry a `flag` (below). `wallMaterial` is the houses' to walk past, `farMaterial` theirs from afar */
import { lambert } from '../render/shared.js';
import { Buf } from './ironhaven-kit-house.js';

/* what a face is made of: the shader's own list, not the Mesher's (`SURF`) */
export const M = { plain: 0, plaster: 1, ashlar: 2, worn: 3, wood: 4, window: 5, cloth: 6, tile: 7, louvre: 8, rustic: 9, pane: 10, leaf: 11, flag: 12, brick: 13 };

export class Pen extends Buf {
  constructor(far, cap) { super(far, cap); this.flag = 0; this.hx = this.hy = this.hz = 0; this.hc = 1; this.hs = 0; }
  _v(x, y, z, nx, ny, nz, k, eu, ev) { const i = super._v(x, y, z, nx, ny, nz, k, eu, ev); if (this.flag && !this.far) this.e[i * 2 + 1] = this.flag; return i; }
  home(h) { this.at(h); this.hx = h.x; this.hz = h.z; this.hc = h.cs; this.hs = h.sn; return this; }
  /* the frame of one of the house's faces: its middle at (lx, lz) of the house, looking `turn` quarter turns round from
     the front (1: the right side, 2: the back, 3: the left). x runs along the face, z out of it */
  frame(lx = 0, lz = 0, turn = 0) {
    this.ox = this.hx + lx * this.hc + lz * this.hs; this.oz = this.hz - lx * this.hs + lz * this.hc;
    const c = [1, 0, -1, 0][turn & 3], s = [0, 1, 0, -1][turn & 3]; this.cs = this.hc * c - this.hs * s; this.sn = this.hs * c + this.hc * s; return this;
  }
  /* a face seen from both sides */
  two(...q) { const [ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, k0 = 1, k1 = 1] = q; this.quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, k0, k1); return this.quad(bx, by, bz, ax, ay, az, dx, dy, dz, cx, cy, cz, k0 * 0.86, k1 * 0.86); }
}

/* A corner's flag: 1 sways in the wind. 2 and over is a shutter's leaf that is there for half the day only: an even one by
   night and an odd one by day, eight households (2-3, 4-5, ... 16-17) each closing at its own moment of dusk. The leaf not
   wanted is drawn back into the wall behind it. So half the unlit windows of the city are closed at night and it costs
   nothing to do. A lit window's is 32 and over (and stands still: until Session 3760 it swayed too, out of its own frame): at what point of the night it goes dark (`sleeps`, 0 to 223; Session 3735), which
   the wall from afar works out for itself from the same two numbers */
export const sleeps = (mask, idx) => ((mask % 1021) * 37 + idx * 89) % 224;
let near = null;
export function wallMaterial() {
  if (near) return near;
  near = lambert({ vertexColors: true }, {
    key: 'coastkit',
    vpars: 'attribute vec2 aSurf; varying float vS; varying vec3 vWN; uniform sampler2D noiseTex; uniform float uNight;',
    vnormal: 'vS = aSurf.x + max(0.0, aSurf.y - 32.0) * 0.002; vWN = normal;',
    vmain: `if (aSurf.y > 1.5 && aSurf.y < 31.5) { float who = floor(aSurf.y * 0.5 + 0.01), odd = aSurf.y - who * 2.0, shut = step(0.12 + 0.09 * who, uNight + 0.001); if (abs(shut - odd) < 0.5) transformed -= normal * 0.4; }
      else if (aSurf.y > 0.5 && aSurf.y < 1.5) { float ph = uTime * 2.4 + position.x * 0.9 + position.z * 0.7 + position.y * 1.1, g = texture2D(noiseTex, position.xz * 0.02 - uTime * 0.04 * uWind.xy).r; transformed.xz += uWind.xy * (sin(ph) * 0.1 + (g - 0.3) * 0.4) * uWind.z; }`,
    fpars: 'varying float vS; varying vec3 vWN; uniform float uNight; uniform sampler2D noiseTex; vec3 kEm;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos; float id = floor(vS + 0.5), flat_ = step(0.75, abs(nn.y)); kEm = vec3(0.0);
      vec2 tg = length(nn.xz) > 0.02 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0);
      vec2 uv = flat_ > 0.5 && id != 7.0 ? wp.xz : vec2(dot(wp.xz, tg), wp.y);
      float n1 = texture2D(noiseTex, uv * 0.045).r, n2 = texture2D(noiseTex, uv * 0.23).g, n3 = texture2D(noiseTex, uv * 1.1).b;
      vec3 c = diffuseColor.rgb;
      if (id == 0.0) c *= 0.92 + 0.16 * n2;
      else if (id == 1.0) c *= 0.88 + 0.14 * n1 + 0.08 * n3;
      else if (id == 2.0 || id == 9.0) {
        /* dressed blocks: pale, close jointed; the ground floor's (9) cut deep between the courses */
        float deep = id - 7.0; vec2 sz = id == 9.0 ? vec2(1.25, 0.52) : vec2(0.95, 0.42), q = uv / sz; q.x += floor(q.y) * 0.5; vec2 f = fract(q), cell = floor(q), fw = fwidth(uv) + 0.001;
        float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, jy = min(f.y, 1.0 - f.y) * sz.y, jx = min(f.x, 1.0 - f.x) * sz.x, w = id == 9.0 ? 0.035 : 0.012;
        float j = max(1.0 - smoothstep(w, w + fw.y + 0.008, jy), (1.0 - smoothstep(w * 0.6, w * 0.6 + fw.x + 0.006, jx)) * (id == 9.0 ? 0.6 : 0.8)) * (1.0 - smoothstep(0.1, 0.35, max(fw.x, fw.y)));
        c *= (0.9 + 0.17 * tone) * (0.94 + 0.12 * n3) * (1.0 - j * (id == 9.0 ? 0.3 : 0.13)); c = mix(c, c * vec3(0.93, 0.88, 0.78), smoothstep(0.5, 0.85, n1) * 0.6);
      }
      else if (id == 3.0) {
        /* old plaster: stained, and off in places, the rubble showing warm behind it */
        c *= 0.8 + 0.24 * n1 + 0.1 * n3; c = mix(c, c * vec3(0.8, 0.74, 0.64), smoothstep(0.5, 0.85, texture2D(noiseTex, vec2(uv.x * 0.5, uv.y * 0.05)).r) * 0.55);
        float off = smoothstep(0.66, 0.7, n1 * 0.62 + n2 * 0.5 - 0.02); vec2 q = uv / vec2(0.42, 0.2); q.x += floor(q.y) * 0.5; vec2 f = fract(q); float tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a, m = smoothstep(0.0, 0.12, f.x) * smoothstep(1.0, 0.88, f.x) * smoothstep(0.0, 0.2, f.y) * smoothstep(1.0, 0.8, f.y);
        c = mix(c, vec3(0.42, 0.29, 0.18) * (0.7 + 0.6 * tone) * mix(0.6, 1.0, m), off * 0.7);
      }
      else if (id == 4.0) { float gr = texture2D(noiseTex, flat_ > 0.5 ? vec2(uv.x * 0.2, uv.y * 2.2) : vec2(uv.x * 2.2, uv.y * 0.16)).g; c *= 0.74 + 0.42 * gr; }
      else if (id == 5.0) { kEm = vec3(1.0, 0.56, 0.2) * (0.75 + 0.35 * n1) * paneLit(wp, uNight) * awake(wp, (vS - 5.0) * 2.2321) * 2.2; c *= 0.5; }
      else if (id == 6.0) c *= 0.88 + 0.2 * n2;
      else if (id == 7.0) {
        /* clay tile: round rolls running down the slope, each course lapping the one under it, no two quite one red */
        float sl = max(0.12, length(nn.xz)), v = wp.y / sl; vec2 t = vec2(dot(wp.xz, tg) / 0.27, v / 0.38), f = fract(t), cell = floor(t), fw = fwidth(t);
        float seen = 1.0 - smoothstep(0.35, 0.9, max(fw.x, fw.y)), tone = texture2D(noiseTex, cell * 0.0531 + 0.21).a, roll = 0.62 + 0.5 * sin(f.x * 3.14159), lap = 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.2, f.y)) + 0.1 * smoothstep(0.7, 1.0, f.y);
        c *= mix(0.92, roll * lap, seen) * (0.84 + 0.32 * mix(0.5, tone, seen)) * (0.86 + 0.24 * n1); c = mix(c, c * vec3(1.12, 1.22, 1.3), smoothstep(0.62, 0.8, tone) * 0.35 * seen); c = mix(c, vec3(0.3, 0.26, 0.13), smoothstep(0.62, 0.88, n2 * 0.6 + n1 * 0.45) * 0.3);
      }
      else if (id == 8.0) { float f = fract(uv.y / 0.075), fw = fwidth(uv.y / 0.075); c *= (0.9 + 0.16 * n2) * mix(0.84, 0.66 + 0.4 * smoothstep(0.0, 0.75, f), 1.0 - smoothstep(0.3, 0.8, fw)); }
      else if (id == 10.0) { float sky = smoothstep(-0.2, 0.9, fract(wp.y * 0.31) * 0.5 + n1 * 0.6); c = mix(c, vec3(0.24, 0.33, 0.4) * (1.0 - 0.9 * uNight), 0.35 * sky); }
      else if (id == 11.0) c *= 0.6 + 0.8 * n3;
      else if (id == 12.0) { vec2 q = uv / vec2(0.8, 0.6); q.x += floor(q.y) * 0.5; vec2 f = fract(q); float tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a; c *= (0.82 + 0.26 * tone) * mix(0.7, 1.0, smoothstep(0.0, 0.05, f.x) * smoothstep(0.0, 0.06, f.y)) * (0.92 + 0.16 * n3); }
      else { vec2 q = uv / vec2(0.27, 0.085); q.x += floor(q.y) * 0.5; vec2 f = fract(q), fw = fwidth(q); float tone = texture2D(noiseTex, floor(q) * 0.0731 + 0.37).a, m = smoothstep(0.0, 0.1, f.x) * smoothstep(0.0, 0.22, f.y), s = 1.0 - smoothstep(0.3, 0.8, max(fw.x, fw.y)); c *= mix(0.9, (0.74 + 0.5 * tone) * mix(1.25, 1.0, m), s); }
      diffuseColor.rgb = c;
    }`,
    flight: 'outgoingLight += kEm;',
  });
  return near;
}

/* From afar a wall is one face, and its windows, their shutters and which of them are lit are drawn on it by the shader. A
   corner carries where it stands in the wall's own grid (bays across, five at most, and storeys up, of which the fourth and
   those over it share a row) and two numbers: a bit for each window that is lit, and a bit for each that is there with the
   colour of the house's shutters over them (`SHADE`, 0 none) */
export const SHADE = [[0, 0, 0], [0.29, 0.37, 0.39], [0.3, 0.38, 0.27], [0.4, 0.24, 0.16], [0.36, 0.41, 0.43], [0.5, 0.4, 0.24], [0.23, 0.31, 0.35], [0.42, 0.32, 0.27]];
let afar = null;
export function farMaterial() {
  if (afar) return afar;
  afar = lambert({ vertexColors: true }, {
    key: 'coastfar', vpars: 'attribute vec4 aWin; varying vec4 vWin;', vnormal: 'vWin = aWin;',
    fpars: 'varying vec4 vWin; uniform float uNight; vec3 fEm;',
    fcolor: /* glsl */`{
      fEm = vec3(0.0);
      if (vWin.w > 0.5) {
        vec2 c = floor(vWin.xy), f = fract(vWin.xy), fw = fwidth(vWin.xy); float idx = c.x + 5.0 * min(c.y, 3.0), ok = step(-0.5, c.x) * step(c.x, 4.5) * step(-0.5, c.y), w = vWin.w + 0.5;
        float ex = mod(floor(w / exp2(idx)), 2.0) * ok, lit = mod(floor((vWin.z + 0.5) / exp2(idx)), 2.0), hue = mod(floor(w / 1048576.0), 8.0);
        float dx = abs(f.x - 0.5), y = smoothstep(0.2 - fw.y, 0.2 + fw.y, f.y) * (1.0 - smoothstep(0.76 - fw.y, 0.76 + fw.y, f.y)), melt = 1.0 - smoothstep(0.3, 0.8, max(fw.x, fw.y));
        float win = (1.0 - smoothstep(0.16 - fw.x, 0.16 + fw.x, dx)) * y, leaf = (1.0 - smoothstep(0.32 - fw.x, 0.32 + fw.x, dx)) * y - win;
        float m = ex * mix(0.15, win, melt), l = ex * mix(0.12, leaf, melt) * step(0.5, hue);
        vec3 shade = hue < 1.5 ? vec3(${SHADE[1]}) : hue < 2.5 ? vec3(${SHADE[2]}) : hue < 3.5 ? vec3(${SHADE[3]}) : hue < 4.5 ? vec3(${SHADE[4]}) : hue < 5.5 ? vec3(${SHADE[5]}) : hue < 6.5 ? vec3(${SHADE[6]}) : vec3(${SHADE[7]});
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, shade, l * 0.85), vec3(0.06, 0.07, 0.08), m);
        fEm = vec3(1.0, 0.56, 0.2) * (2.0 + 4.5 * smoothstep(260.0, 900.0, length(vWPos - cameraPosition))) * smoothstep(0.0, 0.5, uNight) * lit * awake(vWPos, mod(mod(floor(vWin.z + 0.5), 1021.0) * 37.0 + idx * 89.0, 224.0) / 224.0) * m;
      }
      vec3 fn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
      fEm += vec3(1.0, 0.45, 0.16) * diffuseColor.rgb * 0.13 * smoothstep(0.35, 0.15, abs(fn.y)) * smoothstep(0.0, 0.6, uNight) * (uLampOn.z > 0.0 ? 0.12 + 0.88 * awake(vWPos, 0.16) : 1.0) * smoothstep(300.0, 800.0, length(vWPos - cameraPosition));
    }`,
    flight: 'outgoingLight += fEm;',
  });
  return afar;
}
