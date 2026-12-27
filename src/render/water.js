/* global THREE */
// One sheet of water at sea level. Its depth comes from the land's height texture, so shallows, foam and colour need no depth pass.
/* And a region's rivers that run at a height (Session 3340; backlog 4.1): a ribbon laid along each at its own level,
   wider than the water, drawn with the same shader as the sea, which measures depth from the surface it is drawn on
   and so leaves out whatever of the ribbon lies over ground. A river's ripples run down it with its flow, and its
   colour is its own (An Dearg's peat-brown, rust in the shallows: the canon's) */
import { U, HEAD, FOG } from './shared.js';

const VERT = /* glsl */`varying vec3 vW;
#ifdef RIVER
attribute vec2 flow; attribute vec3 shallow; attribute vec3 deep; varying vec2 vFlow; varying vec3 vShallow; varying vec3 vDeep;
#endif
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
#ifdef RIVER
  vFlow = flow; vShallow = shallow; vDeep = deep;
#endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D heightTex; uniform sampler2D noiseTex; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uAway; uniform float uBank; uniform float uNight; uniform vec2 uSea;
varying vec3 vW;
#ifdef RIVER
varying vec2 vFlow; varying vec3 vShallow; varying vec3 vDeep;
#endif
vec2 ripple(vec2 xz){
  vec3 a = texture2D(noiseTex, xz * 0.043 + uTime * vec2(0.011, 0.017)).rgb;
  vec3 b = texture2D(noiseTex, xz * 0.127 - uTime * vec2(0.02, 0.008)).rgb;
  vec3 c = texture2D(noiseTex, xz * 0.41 + uTime * vec2(-0.03, 0.025)).rgb;
  return (a.rg - 0.5) * 0.9 + (b.gb - 0.5) * 0.6 + (c.rb - 0.5) * 0.35;
}
void main(){
  vec2 xz = vW.xz, huv = landUV(xz);
  vec2 at = xz + uSea;   /* where it is in the world: a ship at sea is kept near the middle of the numbers, and the ripples stay where they were (game/crossing.js; Session 3789) */
  float inb = step(0.0, huv.x) * step(huv.x, 1.0) * step(0.0, huv.y) * step(huv.y, 1.0);
  float ground = mix(-24.0, texture2D(heightTex, huv).r, inb) - vW.y;   // under the surface drawn, the sea's or a river's
  if (ground > 0.06) discard;
  float depth = max(-ground, 0.0);
#ifdef RIVER
  // carried down the river: two layers, each slid with the flow for half a cycle and faded out as the other comes in
  float ph0 = fract(uTime * 0.25), ph1 = fract(uTime * 0.25 + 0.5), wb = abs(ph0 - 0.5) * 2.0;
  vec2 o0 = vFlow * ph0 * 4.0, o1 = vFlow * ph1 * 4.0;
  vec2 dn = mix(ripple(xz - o0), ripple(xz - o1 + 17.0), wb) * 0.6;
#else
  vec2 dn = ripple(at) * 0.7;   // a little calmer: the full turn swung the sky's white across the bay in blotches (Session 3531)
#endif
  float dist = length(vW - cameraPosition);
  // rain (render/weather.js): rings spreading where drops land, near the eye only
  if (uRain > 0.0 && dist < 60.0) {
    for (int k = 0; k < 2; k++) {
      vec2 q = xz * (k == 0 ? 1.7 : 2.9) + float(k) * 0.37, cell = floor(q), f = fract(q) - 0.5;
      float ph = fract(sin(dot(cell, vec2(12.9898, 78.233)) + float(k) * 3.1) * 43758.5453);
      vec2 jit = (vec2(fract(ph * 17.3), fract(ph * 31.7)) - 0.5) * 0.5; f -= jit;
      float r = fract(uTime * 1.1 + ph), l = length(f);
      float w = sin(clamp((l - r * 0.42) * 40.0, -3.1416, 3.1416)) * smoothstep(0.06, 0.0, abs(l - r * 0.42)) * (1.0 - r);
      dn += (f / max(l, 1e-3)) * w * 0.9 * uRain * smoothstep(60.0, 20.0, dist);
    }
  }
  vec3 N = normalize(vec3(dn.x, 2.2 + dist * 0.01, dn.y));
  vec3 V = normalize(cameraPosition - vW);
  float fres = 0.025 + 0.975 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  /* in a region with a light of its own the low sky away from the sun has its own colour (render/sky.js, away): the water gives back that one, and meets it
     at the horizon, or an evening's sea to the east was a mauve slab with a hard edge under a blue sky (Session 3758) */
  vec3 low = mix(uHorizon, mix(uAway, uHorizon, smoothstep(-0.75, 0.75, dot(normalize(-V.xz + 1e-5), normalize(uSunDir.xz + 1e-5)))), uBank);
  vec3 sky = mix(low, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.45));
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28;
#ifdef RIVER
  vec3 body = mix(vShallow, vDeep, 1.0 - exp(-depth * 2.2)) * lit;
#else
  /* the vale's water, toned down from a turquoise and a bright blue that read as glass beside the Deepwood's (his note,
     24 Dec 2026: "really fake and almost frutiger-aero style"; Session 3531): a greyer green in the shallows, a deep
     blue-green, and the deep reached sooner, so a river or the bay is not a band of cyan */
  vec3 body = mix(vec3(0.085, 0.235, 0.215), vec3(0.016, 0.06, 0.085), 1.0 - exp(-depth * 0.7)) * lit;
#endif
  // under cloud the water loses its blue and goes the grey-green of the sky over it (render/weather.js)
  body = mix(body, vec3(dot(body, vec3(0.3, 0.55, 0.15))) * vec3(0.85, 1.0, 0.98), uCloud * 0.55) * (1.0 - uCloud * 0.3);
#ifdef RIVER
  /* brown water under trees and banks gives back less of the sky, and that greyed and warmed toward the water's own
     colour: a blue sky laid at full colour over peat-dark water read violet, streaked where the ripples turned it
     (the critic, 24 Dec 2026; Session 3525) */
  fres *= 0.6; sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.7) * vec3(0.86, 0.92, 0.86);
#else
  // the sky the open water gives back is a little greyed and dimmed: at full colour it was a sheet of bright blue (Session 3531)
  fres *= 0.8; sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.6) * vec3(0.8, 0.85, 0.84);
#endif
  vec3 col = mix(body, sky, fres);
  col += uSunColor * pow(max(dot(R, uSunDir), 0.0), 180.0) * 1.6;
#ifdef RIVER
  float fn = mix(texture2D(noiseTex, (xz - o0) * 0.31).a, texture2D(noiseTex, (xz - o1 + 17.0) * 0.31).a, wb);
#else
  float fn = texture2D(noiseTex, at * 0.31 + uTime * vec2(0.02, -0.014)).a;
#endif
  float foam = smoothstep(0.42, 0.0, depth + fn * 0.42 - 0.2 + 0.06 * sin(uTime * 1.4 + at.x * 0.5 + at.y * 0.3));
#ifdef RIVER
  foam *= smoothstep(0.35, 0.75, fn) * 0.6;   // a broken scum at the edge, not a line
#endif
  col = mix(col, vec3(0.82, 0.88, 0.9) * lit, foam * 0.7);
  float alpha = clamp(0.3 + depth * 1.1 + fres + foam * 0.5, 0.0, 1.0);
  col = applyFog(col, vW); if (uBank > 0.0) col = mix(col, mix(low * vec3(0.8, 0.9, 1.0), low, smoothstep(2500.0, 8000.0, dist)), uBank * (1.0 - uNight) * 0.95 * smoothstep(700.0, 5000.0, dist));
  gl_FragColor = vec4(col, alpha);
}`;

export class Water {
  constructor(scene, sky) {
    const u = { uZenith: sky.mat.uniforms.uZenith, uHorizon: sky.mat.uniforms.uHorizon, uAway: sky.mat.uniforms.uAway, uBank: sky.mat.uniforms.uBank, uSea: { value: new THREE.Vector2() } };
    for (const k in U) u[k] = U[k];
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false });
    const g = new THREE.PlaneGeometry(16000, 16000, 1, 1); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    scene.add(this.mesh);
    this.u = u; this.rivers = null;
  }
  /* the rivers of the region that is loaded, from its definition's `rivers()`: each a line of points at their level
     ({x, z, y, and `half` where it differs}), how far either side of its middle the ribbon reaches, its flow in metres
     a second and its colours (`shallow`, `deep`; each river its own, carried on the vertices).
     The ribbon hangs under the sea's sheet, so it is shown and hidden with it (game/play.js) */
  region(def) {
    if (this.rivers) { this.mesh.remove(this.rivers); this.rivers.geometry.dispose(); this.rivers.material.dispose(); this.rivers = null; }
    const m = (this.coming && this.coming.of === def && this.coming.mesh) || this.flow(def); this.coming = null; if (m) this.mesh.add((this.rivers = m));
  }
  /* the same for a region made ahead, to be drawn once before it is loaded (world/regions.js, `ahead`; Session 3802) */
  ahead(def) { this.coming = { of: def, mesh: this.flow(def) }; return this.coming.mesh; }
  flow(def) {
    const list = def.rivers ? def.rivers() : null; if (!list || !list.length) return null;
    const pos = [], flow = [], idx = [], sh = [], dp = [];
    for (const r of list) {
      const L = r.line, base = pos.length / 3, cs = new THREE.Color(r.shallow), cd = new THREE.Color(r.deep);   // each river its own colours (Session 3341)
      for (let i = 0; i < L.length; i++) {
        const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl, p = L[i];
        const hw = p.half || r.half;   // a point may say how wide it is there (the Deepwood brook's pool and gorge)
        pos.push(p.x - tz * hw, p.y, p.z + tx * hw, p.x + tz * hw, p.y, p.z - tx * hw);
        flow.push(tx * r.speed, tz * r.speed, tx * r.speed, tz * r.speed); sh.push(cs.r, cs.g, cs.b, cs.r, cs.g, cs.b); dp.push(cd.r, cd.g, cd.b, cd.r, cd.g, cd.b);
        if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2));
    g.setAttribute('shallow', new THREE.Float32BufferAttribute(sh, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(dp, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, defines: { RIVER: 1 }, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 5; mesh.name = def.id + '-rivers'; return mesh;
  }
}
