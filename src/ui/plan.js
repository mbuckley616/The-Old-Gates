/* global THREE */
/* A piece of ground as it would be drawn from straight above (Session 3975): what the town maps (ui/townmap.js) and the small map (ui/minimap.js) are cut from.
   NOTHING ON IT IS LISTED. What is built in a region is looked at from overhead, once, with nothing but its height, its slope and what kind of thing it is (by its mesh's own
   name: paving, stairs, what grows, and everything else, which is stone, timber and roofs); the land, its water and its trodden ways come from the land itself. A second pass
   turns that into ink and paper. So a house has the outline it has, a street lies where it was laid, and whatever is built next is on the map with nothing written.

     plan({ region, x0, z0, x1, z1, w, h })   a canvas `w` by `h` of that ground, north at the top; null while the region has not been built this sitting (`drawable`)

   A STREET OVER ANOTHER. What is uppermost is what is drawn, as from the air: a bridge, a terrace or a wall one can walk is lighter than a roof, and is edged heavily wherever the ground
   falls away from it by more than a man's height, with a soft shade on its lower side; so the street under it is seen to go in at one side and come out at the other. Steps are ruled across.
   The two passes are the card's work: on a player's machine a sheet is a few hundredths of a second. The canvas is made at the size it is asked for, twice as fine inside, and never stretched */
import { G } from '../game/ctx.js';
import * as Land from '../world/land.js';
import { REGIONS } from '../world/regions.js';

/* what moves, what is light or cloth or air, and what is a plainer copy of something else for far off */
const NOT = /water|foam|surf|glow|beam|shaft|haze|mist|smoke|flame|coals|silk|far\b|-far|far:|glint|murk|wood:floor|dark$|boat|ship|fleet|gull|duck|swan|bird|fish|life|guards|figure|cape|hand|hips|rest:|script|stains|marks$|shadow|lid$/i;
const PAVED = /paving|street|court$|quay|floor|sands|:path/i, STEPS = /stair|steps/i, GREEN = /crown|green|bush|tree|leaves|limes|oak|pine|olive|cypress|orchard|plane|plants|ivy|vine|rose|lavender|hedge|crop|wheat|grass|tufts|birch|lilies|flower|garden:beds|creeper/i;
/* (5: a row of houses, whose flat tops are roofs too and not terraces) */
const kindOf = (n) => (/^kit\b/.test(n) ? 5 : STEPS.test(n) ? 3 : PAVED.test(n) ? 2 : GREEN.test(n) ? 4 : 1);
const nameOf = (o, top) => { let n = o.name; for (let q = o.parent; q && q !== top; q = q.parent) n += ' ' + q.name; return n; };

let R = null;
/* the card's half of it, made the first time a map is drawn */
function kit() {
  if (R) return R;
  const look = (k) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uKind: { value: k } },
    vertexShader: 'varying vec3 vAt; void main(){ vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n p = modelMatrix * p; vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'precision highp float; uniform float uKind; varying vec3 vAt; void main(){ vec3 n = normalize(cross(dFdx(vAt), dFdy(vAt))); if (n.y < 0.0) n = -n; gl_FragColor = vec4(vAt.y, uKind, n.x, n.z); }' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(); quad.frustumCulled = false; flat.add(quad);
  const ink = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { tTop: { value: null }, tLand: { value: null }, tMask: { value: null }, uPx: { value: new THREE.Vector2() }, uM: { value: 1 }, uAt: { value: new THREE.Vector4() }, uPen: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: INK });
  const soft = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uPx: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; uniform vec2 uPx; varying vec2 vUv; void main(){ gl_FragColor = vec4(0.25 * (texture2D(t, vUv + uPx * vec2(-.5, -.5)) + texture2D(t, vUv + uPx * vec2(.5, -.5)) + texture2D(t, vUv + uPx * vec2(-.5, .5)) + texture2D(t, vUv + uPx * vec2(.5, .5))).rgb, 1.0); }' });
  return (R = { looks: [null, look(1), look(2), look(3), look(4), look(5)], quad, flat, ink, soft, void: new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(-9999.0, 0.0, 0.0, 0.0); }' }), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2600), eye: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) });
}
const INK = `precision highp float;
uniform sampler2D tTop, tLand, tMask; uniform vec2 uPx; uniform float uM, uPen; uniform vec4 uAt; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec4 top(vec2 uv){ return texture2D(tTop, uv); }
vec2 land(vec2 uv){ return texture2D(tLand, uv).rg; }                    /* the ground, and the water's top over it */
float level(vec2 uv){ float y = top(uv).r; vec2 l = land(uv); return max(y, max(l.x, l.y)); }
void main(){
  vec2 uv = vUv, at = uAt.xy + uv * uAt.zw; vec4 T = top(uv); vec2 L = land(uv); vec4 K = texture2D(tMask, uv);
  float ground = max(L.x, L.y), h = T.r - ground, wet = L.y - L.x; bool on = T.r > -5000.0 && h > -0.25;
  float grain = 0.955 + 0.06 * noise(at * 0.11) + 0.035 * noise(at * 0.7);
  vec3 c = vec3(0.878, 0.812, 0.63);                                       /* bare paper: ground nobody has built on */
  vec2 e = vec2(3.0 * uPx.x * max(1.0, 1.0 / uM), 0.0), ez = vec2(0.0, e.x * uPx.y / uPx.x);
  float sx = land(uv + e).x - land(uv - e).x, sz = land(uv + ez).x - land(uv - ez).x, run = 2.0 * e.x / uPx.x * uM; vec2 g = vec2(sx, sz) / max(run, 0.01);
  c = mix(c, vec3(0.72, 0.72, 0.49), 0.42 * K.r);                          /* wood, and grass in a city */
  c = mix(c, vec3(0.93, 0.80, 0.45), 0.55 * K.b);                          /* what is sown */
  c = mix(c, vec3(0.955, 0.905, 0.77), 0.95 * smoothstep(0.06, 0.55, K.g)); /* trodden ways, and what is paved, with a thin edge to them */
  c = mix(c, vec3(0.42, 0.29, 0.16), 0.42 * (1.0 - smoothstep(0.5, 1.6, abs(K.g - 0.3) / max(fwidth(K.g), 0.0008))) * step(0.004, fwidth(K.g) / uM * 0.5));
  float steep = length(g); c = mix(c, vec3(0.36, 0.24, 0.12), clamp((steep - 0.25) * 0.42, 0.0, 0.42) + clamp(-(g.x + g.y) * 0.22, 0.0, 0.16));
  if (wet > 0.05) { float d = clamp(wet / 2.5, 0.0, 1.0); c = mix(vec3(0.62, 0.71, 0.69), vec3(0.46, 0.575, 0.60), d); float w = abs(fract(at.y / 5.0 + 0.16 * sin(at.x * 0.13)) - 0.5); c *= 1.0 - 0.07 * smoothstep(0.06, 0.0, w) * step(0.45, noise(at * vec2(0.09, 0.3))); }
  bool roof = false, deck = false;
  if (on) {
    float up = sqrt(max(0.0, 1.0 - T.b * T.b - T.a * T.a)), lit = -(T.b + T.a) * 0.707;
    if (T.g > 4.5 && h > 2.1) { roof = true; c = up > 0.965 ? vec3(0.70, 0.525, 0.365) : mix(vec3(0.53, 0.36, 0.24), vec3(0.76, 0.565, 0.395), clamp(0.55 + 0.75 * lit, 0.0, 1.0)); }
    else if (T.g > 3.5 && T.g < 4.5) { if (h > 0.6) { c = mix(vec3(0.52, 0.565, 0.33), vec3(0.66, 0.68, 0.42), 0.5 + 0.5 * lit); } else c = mix(c, vec3(0.66, 0.68, 0.42), 0.4); }
    else if (T.g > 2.5 && T.g < 3.5) { c = vec3(0.90, 0.835, 0.69); deck = h > 2.0; float s = abs(fract(T.r / 0.5) - 0.5); c = mix(c, vec3(0.42, 0.29, 0.16), 0.5 * smoothstep(0.16, 0.04, s)); }
    else if ((T.g > 1.5 && T.g < 3.5) || h < 0.75) { c = vec3(0.955, 0.905, 0.77); deck = h > 2.0; }
    else if (h < 2.1) { c = vec3(0.80, 0.70, 0.52); }
    else if (up > 0.965) { c = vec3(0.84, 0.75, 0.585); deck = true; }     /* flat, and high: a bridge, a terrace, a wall's walk, a tower's top */
    else { roof = true; c = mix(vec3(0.53, 0.36, 0.24), vec3(0.76, 0.565, 0.395), clamp(0.55 + 0.75 * lit, 0.0, 1.0)); }
  }
  /* the pen: wherever one thing stands over the next by more than a step, on the higher side of the fall */
  float me = max(on ? T.r : -9999.0, ground), fall = 0.0, shade = 0.0, rim = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; vec2 o = vec2(cos(a), sin(a)) * uPx * uPen; vec4 q = top(uv + o); vec2 l = land(uv + o); float y = max(q.r, max(l.x, l.y)); if (on || y > -4000.0) fall = max(fall, on ? me - y : 0.0); if ((wet > 0.05) != (l.y - l.x > 0.05) && !on) rim = 1.0; if (roof && (q.g < 1.5 || q.g > 4.5) && q.r > -5000.0 && abs(q.r - me) < 3.0 && dot(q.ba - T.ba, q.ba - T.ba) > 0.25) rim = max(rim, 0.45); }
  for (int i = 1; i < 5; i++) { float y = level(uv + vec2(-1.0, -1.0) * uPx * uPen * float(i) * 1.15); shade = max(shade, smoothstep(1.5, 5.0, y - me) * (1.0 - float(i) * 0.16)); }   /* and what lies in its lee, to the south-east */
  c = mix(c, vec3(0.24, 0.15, 0.08), 0.42 * shade);
  float line = T.g > 3.5 && T.g < 4.5 ? 0.5 * smoothstep(1.0, 2.5, fall) : smoothstep(0.7, 1.6, fall) * (h > 2.0 ? 1.0 : 0.45);
  c = mix(c, vec3(0.16, 0.095, 0.04), 0.9 * max(line, 0.8 * rim * step(0.5, rim) + rim * step(rim, 0.5)));
  gl_FragColor = vec4(c * grain, 1.0);
}`;

/* a region's own things to be looked at, gathered once: copies that share the shapes, in a scene of their own, so that nothing of the game's is touched */
const SEEN = {};
function seen(region) {
  const top = G.builtOf[region] && G.builtOf[region].group; if (!top) return null;
  const lost = region === 'vale' && !!(G.burned && G.burned.on), key = top.children.length + (lost ? ':burned' : ''); if (SEEN[region] && SEEN[region].n === key) return SEEN[region].scene;
  const K = kit(), scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false; top.updateMatrixWorld(true);
  const take = (from) => from.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const n = nameOf(o, from); if (NOT.test(n.replace(/coast:kit:\S*/, 'kit'))) return;   /* (the Coast's houses are one plain mesh a district, 'coast:kit:…:far', and are the fine ones only near you) */
    const m = K.looks[kindOf(n.replace(/coast:kit:\S*/, 'kit'))], q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m);
    if (o.isInstancedMesh) { q.instanceMatrix = o.instanceMatrix; q.frustumCulled = false; } q.matrixAutoUpdate = false; q.matrixWorldAutoUpdate = false; q.matrixWorld.copy(o.matrixWorld); scene.add(q);
  });
  if (lost) { for (const c of top.children) if (c.visible) take(c); const b = G.scene.children.find((c) => c.children.some((q) => q.name === 'burned:houses')); if (b) { b.updateMatrixWorld(true); take(b); } } else take(top);   /* (Ashenmoor burned is other meshes: world/burned.js) */
  SEEN[region] = { scene, n: key }; return scene;
}
export const drawable = (region) => !!G.builtOf[region] || (!!REGIONS[region] && !REGIONS[region].build && region !== 'vale');

/* the land under it, a dot every metre or two: its height and its water's, and what is laid or grows there. A row at a time, for one who draws in spare moments */
function* ground(o) {
  const W = o.x1 - o.x0, D = o.z1 - o.z0, step = Math.max(1, Math.max(W, D) / 700), nx = Math.ceil(W / step) + 1, nz = Math.ceil(D / step) + 1, a = new Float32Array(nx * nz * 4), b = new Uint8Array(nx * nz * 4), def = REGIONS[o.region], wet = def.water, lim = Land.HALF - 1;
  /* the region's roads, drawn over by grass or not, as wide as a cart */
  const cv = document.createElement('canvas'); cv.width = nx; cv.height = nz; const q = cv.getContext('2d', { willReadFrequently: true }); q.strokeStyle = '#fff'; q.lineCap = q.lineJoin = 'round';
  for (const n in def.roads) { q.lineWidth = (n === 'main' ? 3.6 : 2.2) / step; q.beginPath(); def.roads[n].forEach((p, i) => q[i ? 'lineTo' : 'moveTo']((p.x - o.x0) / W * nx, (p.z - o.z0) / D * nz)); q.stroke(); }
  const road = q.getImageData(0, 0, nx, nz).data; yield;
  const row = (j) => { for (let i = 0, k = j * nx * 4; i < nx; i++, k += 4) {
    const x = Math.max(-lim, Math.min(lim, o.x0 + (i + 0.5) / nx * W)), z = Math.max(-lim, Math.min(lim, o.z0 + (j + 0.5) / nz * D)); a[k] = Land.heightAt(x, z); a[k + 1] = Math.max(0, wet ? wet(x, z) : 0); if (a[k + 1] < a[k] - 40) a[k + 1] = a[k] - 40; a[k + 3] = 1;
    b[k] = 255 * Math.max(Land.forestAt(x, z), 0); b[k + 1] = Math.max(255 * Math.min(1, Land.maskAt(x, z, 1)), road[k + 3] * 0.8); b[k + 2] = 255 * Math.min(1, Land.maskAt(x, z, 2)); b[k + 3] = 255; } };
  if (o.region === G.region) for (let j = 0; j < nz; j++) { row(j); if (j % 3 === 2) { yield; if (o.region !== G.region) return null; } } else Land.look(def, () => { for (let j = 0; j < nz; j++) row(j); });
  const t = (d, type) => { const q = new THREE.DataTexture(d, nx, nz, THREE.RGBAFormat, type); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; };
  return [t(a, THREE.FloatType), t(b, THREE.UnsignedByteType)];
}

/* the trees that are the land's own (render/flora.js), which no mesh of a place holds: a crown each */
function crowns(cv, o) {
  const F = G.flora, kept = F && F.grown && F.grown[o.region], kinds = kept ? kept.kinds : o.region === G.region && F ? F.kinds : null; if (!kinds) return;
  const g = cv.getContext('2d'), k = cv.width / (o.x1 - o.x0), pad = 6; g.lineWidth = Math.max(0.6, Math.min(1.4, k * 0.3)); g.strokeStyle = 'rgba(46,42,16,.75)';
  for (const q of kinds) for (const t of q.list) {
    if (t.x < o.x0 - pad || t.x > o.x1 + pad || t.z < o.z0 - pad || t.z > o.z1 + pad) continue; const r = (q.sp === 'bush' ? 0.8 : 2.3) * (t.s || 1) * k, x = (t.x - o.x0) * k, y = (t.z - o.z0) * k; if (r < 0.7) continue;
    g.fillStyle = 'rgba(46,34,14,.24)'; g.beginPath(); g.arc(x + r * 0.3, y + r * 0.3, r, 0, 7); g.fill(); g.fillStyle = q.sp === 'bush' ? '#a3a568' : '#949a58'; g.beginPath(); for (let a = 0, n = r > 5 ? 7 : 5, s = t.x * 7.3; a < n; a++) { const u = s + a / n * 6.2832, v = 3.1416 / n; g.arc(x + Math.cos(u) * r * 0.62, y + Math.sin(u) * r * 0.62, r * 0.47, u - v - 0.65, u + v + 0.65); } g.closePath(); g.fill(); if (q.sp !== 'bush') g.stroke();
  }
}

/* the card's programs made beforehand and beside the game, or the first square of the small map would hold a frame for as long as they take. True once they are there; asked again, it only says so */
let ready = null;
export function warm() {
  if (ready !== null) return ready; ready = false; const K = kit(), r = G.renderer, had = r.getRenderTarget(), box = new THREE.BoxGeometry(1, 1, 1), one = new THREE.Scene(), opt = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, A = new THREE.WebGLRenderTarget(8, 8, opt), B = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false });
  one.add(new THREE.InstancedMesh(box, K.looks[2], 1), ...K.looks.slice(1).map((m) => new THREE.Mesh(box, m)), new THREE.Mesh(K.quad.geometry, K.void)); const two = new THREE.Scene(); two.add(new THREE.Mesh(K.quad.geometry, K.ink), new THREE.Mesh(K.quad.geometry, K.soft));
  const done = () => { ready = true; for (const q of [A, B, box, one.children[0]]) q.dispose(); };
  try { r.setRenderTarget(A); const a = r.compileAsync(one, K.cam); r.setRenderTarget(B); const b = r.compileAsync(two, K.eye); Promise.all([a, b]).then(done, done); } catch (e) { done(); } finally { r.setRenderTarget(had); }
  return ready;
}

/* in steps, each a millisecond or a few: the return is the canvas, or a promise of it where `o.later` lets the card take its time over handing it back */
export function* planSteps(o) {
  if (!drawable(o.region)) return null; const K = kit(), r = G.renderer, W = o.x1 - o.x0, D = o.z1 - o.z0, w = Math.max(8, Math.round(o.w)), h = Math.max(8, Math.round(o.h || o.w * D / W)), big = r.capabilities.maxTextureSize, fine = Math.max(w, h) * 2 <= Math.min(big, 6144) ? 2 : 1, fw = w * fine, fh = h * fine;
  const got = yield* ground(o), opt = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
  if (!got) return null; const [tl, tm] = got, s = seen(o.region); yield;
  const A = new THREE.WebGLRenderTarget(fw, fh, opt), B = new THREE.WebGLRenderTarget(fw, fh, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }), C = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  /* each pass a step of its own, and the card left as it was found after each: a frame may be drawn between any two */
  const pass = (fn) => {
    const had = { t: r.getRenderTarget(), c: r.getClearColor(new THREE.Color()), a: r.getClearAlpha(), auto: r.autoClear, sh: r.shadowMap.autoUpdate, info: r.info.autoReset }; r.shadowMap.autoUpdate = false; r.autoClear = false; r.info.autoReset = false;
    try { fn(); } finally { r.setRenderTarget(had.t); r.setClearColor(had.c, had.a); r.autoClear = had.auto; r.shadowMap.autoUpdate = had.sh; r.info.autoReset = had.info; }
  };
  /* looked at from overhead with the picture's first row the north's, so that what is read back is a canvas row by row */
  pass(() => {
    const c = K.cam; c.left = W / 2; c.right = -W / 2; c.top = D / 2; c.bottom = -D / 2; c.position.set((o.x0 + o.x1) / 2, 1400, (o.z0 + o.z1) / 2); c.up.set(0, 0, 1); c.lookAt(c.position.x, 0, c.position.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    r.setRenderTarget(A); r.setClearColor(0x000000, 0); r.clear(true, true, false); K.quad.material = K.void; r.render(K.flat, K.eye); if (s) r.render(s, c);
  }); yield;
  pass(() => {
    const u = K.ink.uniforms; u.tTop.value = A.texture; u.tLand.value = tl; u.tMask.value = tm; u.uPx.value.set(1 / fw, 1 / fh); u.uM.value = W / fw; u.uAt.value.set(o.x0, o.z0, W, D); u.uPen.value = (o.pen || 1) * fine; K.quad.material = K.ink; r.setRenderTarget(B); r.render(K.flat, K.eye);
    K.soft.uniforms.t.value = B.texture; K.soft.uniforms.uPx.value.set(1 / fw, 1 / fh); K.quad.material = K.soft; r.setRenderTarget(C); r.render(K.flat, K.eye);
  }); for (const q of [A, B, tl, tm]) q.dispose(); yield;
  const px = new Uint8Array(w * h * 4), made = () => { C.dispose(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); crowns(cv, o); return cv; };
  if (o.later) return r.readRenderTargetPixelsAsync(C, 0, 0, w, h, px).then(made);
  pass(() => r.readRenderTargetPixels(C, 0, 0, w, h, px)); return made();
}
export function plan(o) { const g = planSteps(o); for (;;) { const s = g.next(); if (s.done) return s.value; } }
