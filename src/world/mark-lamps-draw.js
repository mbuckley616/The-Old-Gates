/* global THREE */
/* The Mark by night: what is read off the city as it is drawn, and a light at each lamp and fire (Session 4051). Only `mark-lamps.js` calls this */
import { U } from '../render/shared.js';
import { LAMP_U } from '../render/lamplight.js';
import { M } from './mark-kit-mat.js';

/* every lit window's faces in the region, by the front they are in: [middle, the way it looks, area, when it sleeps]. The house kit's (its number of sleep is the second number of a corner) and the old
   kit's (which has none: it burns all night), whoever's piece they are, so that a street built later is lit with no word to this file */
export function* panes(root, inBox) {
  const all = [], by = new Map(); root.traverse((m) => { if (m.isMesh && m.geometry.attributes.aSurf && /^mark:/.test(m.name) && !/^mark:(lamps|ships|folk)|:far/.test(m.name)) all.push(m); });
  for (const m of all) {
    const g = m.geometry, P = g.attributes.position, S = g.attributes.aSurf, p = P.array, s = S.array, q = S.itemSize, w = P.itemSize, I = g.index && g.index.array, n = I ? I.length : P.count; if (!p || !s || P.isInterleavedBufferAttribute) continue; let W = null;
    for (let k = 0; k < n; k += 3) {
      if (k && !(k % 240000)) yield; const a = I ? I[k] : k, id = s[a * q]; if (id < M.window - 0.1 || id > M.window + 0.45) continue; if (!W) { m.updateWorldMatrix(true, false); W = m.matrixWorld.elements; }
      const o = a * w, b = (I ? I[k + 1] : k + 1) * w, c = (I ? I[k + 2] : k + 2) * w, ux = p[b] - p[o], uy = p[b + 1] - p[o + 1], uz = p[b + 2] - p[o + 2], vx = p[c] - p[o], vy = p[c + 1] - p[o + 1], vz = p[c + 2] - p[o + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, l = Math.hypot(X, Y, Z); if (l < 1e-6 || Math.abs(Y) > l * 0.5) continue;
      const mx = (p[o] + p[b] + p[c]) / 3, my = (p[o + 1] + p[b + 1] + p[c + 1]) / 3, mz = (p[o + 2] + p[b + 2] + p[c + 2]) / 3, x = W[0] * mx + W[4] * my + W[8] * mz + W[12], y = W[1] * mx + W[5] * my + W[9] * mz + W[13], z = W[2] * mx + W[6] * my + W[10] * mz + W[14]; if (!inBox(x, z)) continue;
      const nx = (W[0] * X + W[8] * Z) / l, nz = (W[2] * X + W[10] * Z) / l, A = Math.round(Math.atan2(nx, nz) * 5), e = A / 5, sx = Math.sin(e), cz = Math.cos(e), key = A + ',' + Math.round((x * sx + z * cz) / 2.6) + ',' + Math.round((x * cz - z * sx) / 4.5) + ',' + Math.round(y / 8);
      let t = by.get(key); if (!t) by.set(key, (t = { x: 0, y: 0, z: 0, nx: 0, nz: 0, a: 0, low: 1e9, s: 1 })); const r = l / 2; t.x += x * r; t.y += y * r; t.z += z * r; t.nx += nx * r; t.nz += nz * r; t.a += r; t.low = Math.min(t.low, y); t.s = Math.min(t.s, q > 1 ? s[a * q + 1] / 255 : 0);
    }
    yield;
  }
  for (const t of by.values()) { t.x /= t.a; t.y /= t.a; t.z /= t.a; const l = Math.hypot(t.nx, t.nz) || 1; t.nx /= l; t.nz /= l; }
  return [...by.values()];
}

/* a light at each lamp and fire: a soft round of it near by, and from out on the water a point that never sinks under a pixel or two (as the Coast's are, Session 3735; yellower for a lamp, redder for a fire; `warm` under 0 is a glow in smoke).
   rows: { x, y, z, t: when it is lit, big: how much larger than a lamp, warm } */
export function sparks(rows) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(rows.flatMap((l) => [l.x, l.y, l.z]), 3)); g.setAttribute('aT', f(rows.flatMap((l) => [l.t, l.big || 1, l.warm]), 3)); g.computeBoundingSphere();
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uLampOn: LAMP_U.uLampOn, uFogDensity: U.uFogDensity, uTall: { value: 1080 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`uniform vec4 uLampOn; uniform float uTall, uFogDensity; attribute vec3 aT; varying vec3 vC;
      void main() {
        vec4 v = viewMatrix * vec4(position, 1.0); float d = max(length(v.xyz), 0.01), t = aT.x;
        v.xyz *= 1.0 - min(0.5, (0.7 + d * 0.006) / d);   /* in front of what holds it */
        float px = projectionMatrix[1][1] * uTall * 0.5 / d, want = 1.5 * aT.y * px, least = uTall * 0.003 * sqrt(aT.y); gl_PointSize = max(want, least);
        float far = smoothstep(90.0, 380.0, d), k = mix(0.13, 2.6, far) * smoothstep(1.0, 6.0, d) * exp(-d * uFogDensity * 0.35) * mix(1.0, 0.6, smoothstep(700.0, 1700.0, d));
        if (aT.z < 0.0) k = 0.34 * smoothstep(14.0, 60.0, d) * exp(-d * uFogDensity * 0.35);   /* smoke with a fire under it */
        vC = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.64, 0.27), clamp(aT.z - 3.0, 0.0, 1.0)) * k * smoothstep(t, t + 0.035, uLampOn.y) * step(0.001, uLampOn.x);
        gl_Position = projectionMatrix * v; if (vC.r < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r >= 1.0) discard; float w = 1.0 - r; gl_FragColor = vec4(vC * w * w * (1.0 + 2.0 * w * w * w), 1.0); }` }));
  m.name = 'mark:lamps:sparks'; m.matrixAutoUpdate = false; m.renderOrder = 7; m.frustumCulled = false; m.visible = false; const v = new THREE.Vector2(); m.onBeforeRender = (r) => { const T = r.getRenderTarget(); m.material.uniforms.uTall.value = T ? T.height : r.getDrawingBufferSize(v).y; }; return m;
}
