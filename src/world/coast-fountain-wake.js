/* global THREE */
/* What the square does when the stone is uncovered (Session 3828; his note of 27 Dec 2026: "There should be more of a dramatic 'whoa - this is
   something important that will give me power'"). The water stops where it is, in every channel, and the drops hang in the air (`flow`: a
   clock of its own that all this water is drawn by). Light goes out from the stone in lines of the old script, along the paving to whoever stands
   there first and then every way, and up the three needles on the rim. It stays so until the stone is touched and the fountain runs.
   One mesh; each corner of it knows how far the light must come to reach it (`aD`, metres) and which way it lies (`aA`) */
import { GLOW } from './glow.js';
import { U } from '../render/shared.js';
import { rng, TAU } from '../core/util.js';
import { Y, F } from './coast-fountain-plan.js';

/* the clock the fountain's water is drawn by: `rate` 1 as the world goes, 0 stopped */
export const flow = { u: { value: 0 }, rate: 1, tick(dt) { this.u.value += dt * this.rate; } };
/* a material of the garden's water that goes by that clock, and shares all else */
let own = null;
export const flowing = (m) => { if (own) return own; own = m.clone(); own.uniforms = { ...m.uniforms, uTime: flow.u }; return own; };

const VERT = /* glsl */`attribute float aD; attribute float aA; varying float vD; varying vec3 vW; uniform float uAim; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vD = aD * (1.0 + 0.55 * (0.5 - 0.5 * cos(aA - uAim))) ; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`varying float vD; varying vec3 vW; uniform float uFront; uniform float uDim; uniform float uTime; uniform vec3 uCol; void main(){ float q = uFront - vD; if (q < 0.0) discard;
  float head = exp(-q * 1.6), pulse = 0.5 + 0.5 * sin(vD * 2.3 - uTime * 2.6), a = (0.42 + 0.34 * pulse * pulse + 2.2 * head) * uDim; gl_FragColor = vec4(uCol * a, min(0.8, q * 3.0) * min(uDim, 1.0)); }`;
export class Wake {
  constructor(g) {
    const R = rng('coast:fountain:wake'), p = [], d = [], a = []; this.on = false; this.front = 0; this.dim = 0;
    const tri = (A, B, C, da, db, dc, w) => { p.push(...A, ...B, ...C); d.push(da, db, dc); a.push(w, w, w); }, quad = (A, B, C, D, da, db, w) => { tri(A, B, C, da, da, db, w); tri(A, C, D, da, db, db, w); };
    /* the way out from the stone along one line: over the bed, down its steps, over the basin's floor and its rim, and across the square: [r, height] */
    const e = 0.012, out = [[1.3, 1 + e], [1.985, 1 + e], [2 + e, 0.985], [2 + e, 0.66 + e], [2.44, 0.66 + e], [2.45 + e, 0.65], [2.45 + e, 0.33 + e], [2.94, 0.33 + e], [2.95 + e, 0.32], [2.95 + e, 0.045], [F.r - 0.53, 0.045], [F.r - 0.53, F.rim + e], [F.r + 0.03, F.rim + e], [F.r + 0.03, 0.02], [8.8, 0.02]], low = out.map(([r, y]) => [r === F.r - 0.53 ? F.r - 0.46 : r === F.r + 0.03 ? F.r - 0.04 : r, y > F.rim && r > 4 ? 0.3 + e : y])   /* (two stones of the rim, to the south, are broken low) */;
    for (let i = 0; i < 20; i++) {
      const w = (i + 0.5) / 20 * TAU, c = Math.cos(w), s = Math.sin(w), end = R.range(6.4, 8.8), at = (r, y, l) => [F.x + c * r - s * l, Y + y, F.z + s * r + c * l]; let way = 0; const line = Math.abs(w - Math.PI / 2) < 0.26 ? low : out;
      for (let k = 1; k < line.length; k++) {
        const [r0, y0] = line[k - 1], [r1q, y1] = line[k], r1 = Math.min(r1q, end), L = Math.hypot(r1 - r0, y1 - y0), h = 0.014; if (L < 0.03) continue;
        quad(at(r0, y0, -h), at(r0, y0, h), at(r1, y1, h), at(r1, y1, -h), way, way + L, w);
        /* the script: strokes off the line, to one side or the other, in words */
        if (Math.abs(y1 - y0) < 0.02) for (let q = 0.1; q < L - 0.12; q += 0.105) { if (R() < 0.22) { q += 0.16; continue; } const r = r0 + (r1 - r0) * q / L, n = R(), l0 = n < 0.4 ? 0.02 : n < 0.8 ? -0.15 : -0.13, l1 = n < 0.4 ? 0.15 : n < 0.8 ? -0.02 : 0.13, y = y0 + 0.001; quad(at(r, y, l0), at(r, y, l1), at(r + 0.022, y, l1), at(r + 0.022, y, l0), way + q, way + q + 0.02, w); if (R() < 0.45) { const l = l0 + (l1 - l0) * R(); quad(at(r - 0.04, y, l - 0.011), at(r - 0.04, y, l + 0.011), at(r + 0.06, y, l + 0.011), at(r + 0.06, y, l - 0.011), way + q, way + q + 0.08, w); } }
        way += L;
      }
    }
    /* the needles: a line up each face, and strokes across it */
    for (const w of [0, Math.PI, 1.5 * Math.PI]) {
      const x = F.x + Math.cos(w) * (F.r + 0.3), z = F.z + Math.sin(w) * (F.r + 0.3), [y0, w0, y1, w1] = NEEDLE;
      for (let f = 0; f < 4; f++) { const b = f * Math.PI / 2, c = Math.cos(b), s = Math.sin(b), wide = (y) => w0 + (w1 - w0) * (y - y0) / (y1 - y0) + 0.008, at = (y, l) => [x + c * wide(y) - s * l, Y + y, z + s * wide(y) + c * l], n = 8;
        for (let i = 0; i < n; i++) { const a0 = y0 + 0.1 + (y1 - y0 - 0.2) * i / n, a1 = y0 + 0.1 + (y1 - y0 - 0.2) * (i + 1) / n; quad(at(a0, -0.013), at(a0, 0.013), at(a1, 0.013), at(a1, -0.013), 5.4 + a0 * 1.3, 5.4 + a1 * 1.3, w); }
        for (let y = y0 + 0.16; y < y1 - 0.2; y += 0.1) { if (R() < 0.25) continue; const m = wide(y) * 0.72, n1 = R(), l0 = n1 < 0.33 ? 0 : -m, l1 = n1 > 0.66 ? 0 : m; quad(at(y, l0), at(y, l1), at(y + 0.022, l1), at(y + 0.022, l0), 5.4 + y * 1.3, 5.43 + y * 1.3, w); } }
    }
    const geo = new THREE.BufferGeometry(), A = (n, v, k) => geo.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); A('position', p, 3); A('aD', d, 1); A('aA', a, 1); this.u = { uFront: { value: 0 }, uDim: { value: 0 }, uAim: { value: 0 }, uTime: U.uTime, uCol: { value: new THREE.Vector3(...GLOW.water) } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 })); this.mesh.name = 'coast:fountain:wake'; this.mesh.visible = false; this.mesh.castShadow = this.mesh.receiveShadow = false; this.mesh.renderOrder = 3; g.add(this.mesh);
  }
  /* lit: from the stone, to `p` first. `at once` where one comes back to it */
  begin(p, atOnce) { this.on = true; this.front = atOnce ? 60 : 0; this.u.uAim.value = Math.atan2(p.pos.z - F.z, p.pos.x - F.x); }
  end() { this.on = false; }
  tick(dt) { if (this.on) { this.front += dt * (2.4 + this.front * 1.1); this.dim = Math.min(1, this.dim + dt * 4); } else this.dim = Math.max(0, this.dim - dt * 0.5); this.mesh.visible = this.dim > 0.01; this.u.uFront.value = this.front; this.u.uDim.value = this.dim * (1.25 - 0.45 * U.uNight.value); }
}
const NEEDLE = [1.14, 0.36, 4.7, 0.17];
