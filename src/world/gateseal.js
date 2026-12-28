/* global THREE */
// The seal at the end of a great gate (Session 3913): the Wind gate's, where the ring of marks was (in the game since Session 3932). Michael, 28 Dec 2026: "We
// also certainly need to revisit the choices and the setup for when you interact with these seals, and possibly the look of the seals themselves."
// The page it is built from is docs/design/the-seal.md; what is done at it, and the moment it gives its power, are game/sealmoment.js.
//
// WHAT IT IS. The old stones (world/oldstone.js) are pieces torn off a gate's face. This is the face, whole: a spine of two slabs, split from top to
// bottom, that stands up out of the old drum to a heart fifteen metres over it; and about the heart four great rings, open at the foot so that the spine passes
// through them, which is so that they can swing round it, as a vane does. Light runs up the split, into the heart and round the rings.
// WHAT IS WRONG WITH IT. The split is stopped. A wedge of dark stone has been driven up it from the height of a hand, and from the wedge a bar goes out to each
// end of each ring and holds it shut. The dark stone is cut all over in the same signs, very small, close and even: one careful hand, over years. Where a
// bar touches a ring its light dies, and the rings strain at the bars.
//
//   Seal.build()             once, the first time the gate is entered
//   Seal.on(yes)             there, or not (its solid too)
//   Seal.tick(dt)            every frame, from `Seal.s`: what the moment, or the hand, asks of it (each 0 to 1 unless said)
//     s.free   the bars gone and the rings swinging      s.out   how far the dark stone is drawn, in metres (over 1.6 it falls)      s.broke  seconds since the bars broke (−1: whole)
//     s.pull   the light drawn out of it, from the outermost ring in      s.lit  the moment's own light      s.near  how near anybody is      s.calm  every light held down (the hush)
import { G } from '../game/ctx.js';
import { lambert, U } from '../render/shared.js';
import { GLOW } from './glow.js';
import { Zones } from './collide.js';
import { Cut, FACE, BUMP, SIGNS } from './oldstone.js';

const PI = Math.PI, D = PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/* where it stands: the heart, the floor of the old drum, and where the hands go. The rings are [from, to, thick], metres */
export const SEAL = { x: 0, z: -254.6, floor: 0.42, heart: 15, hand: 1.42, r: 7.1, stand: 1.28 };
/* A SEAL FOR EACH GATE (Session 3960): `makeSeal(at, q)` hands back one, `at` as `SEAL` is, and `q`:
     id       its name, by which its own shader is kept         light    the gate's own light (world/glow.js)
     ink      the stone's two colours, or the wind's            bed      the drum's floor
     zone     () => the zone it is solid in                     group    () => where it is drawn
     swing    how far its rings swing once free, in radians
     more     (seal, group, stone) => …   what is this gate's own about it, as it is built; and `tick(seal, dt)`, each frame */
const RINGS = [[1.95, 2.95, 0.72], [3.2, 4.2, 0.66], [4.45, 5.5, 0.6], [5.75, 7.1, 0.56]], SPLIT = 0.21, WIDE = 1.12, THICK = 1.05, SIGN = 0.29, SMALL = 0.082;
const gap = ([a]) => Math.asin(clamp(1.42 / a, 0, 0.96)) / D;   /* the opening at a ring's foot, half of it, in degrees */

const vec = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
export function makeSeal(SEAL, q) {
const INK = q.ink || [0x9c988d, 0xd2cdbf], SWING = q.swing ?? 0.95;
/* the seal's own light. uS: free, pull, lit, calm; uT: the two hands' trials, the dark stone's slip and how near you are */
const LIGHT = /* glsl */`{
  vec3 lp = vWPos - vec3(${SEAL.x.toFixed(1)}, ${SEAL.heart.toFixed(1)}, ${SEAL.z.toFixed(1)}); float ln = mod(vV.y, 20.0), ringy = step(0.5, ln) * step(ln, 5.5), R = ${SEAL.r.toFixed(1)}, night = 1.0;
  float out_ = ringy > 0.5 ? vV.x : clamp(-lp.y / ${(SEAL.heart).toFixed(1)}, 0.0, 1.0), len = vU.x, side = abs(vA) / 3.1416;   /* side: 0 at a ring's foot, 1 over the heart */
  if (uDark > 0.5) {   /* the stone that was put in: its light does not move */
    float seen = 1.0 - smoothstep(0.05, 0.5, max(fwidth(vU.x), fwidth(vU.y)) / uSize); outgoingLight += vec3(0.36, 0.27, 0.62) * cutK * (0.9 + 0.5 * uT.z + 0.6 * uS.z) * (1.0 - uS.w) * (0.35 + 0.65 * seen); 
  } else {
    float free = uS.x, pull = uS.y;
    /* shut, the light comes round each ring from the top and goes out as it nears the bars; now and then it tries, and stutters */
    float ph = fract((ringy > 0.5 ? (1.0 - side) * 0.8 : out_ * 1.2) + ln * 0.23 - uTime * 0.085), run = smoothstep(0.0, 0.07, ph) * smoothstep(0.5, 0.04, ph), fl = step(0.42, fract(sin(floor(uTime * 11.0) * 12.99 + ln * 4.1) * 4375.5));
    float dies = ringy > 0.5 ? smoothstep(0.16 - 0.1 * uT.x, 0.5 - 0.3 * uT.x, side + 0.06 * (texture2D(noiseTex, vU.xy * 0.11).r - 0.5)) : mix(0.16, 1.0, uT.x) * smoothstep(0.2, 0.9, 1.0 - out_);
    float shut = (0.95 + 3.6 * run) * dies + 1.1 * run * fl * smoothstep(0.55, 0.16, side) * smoothstep(0.02, 0.14, side) * ringy;
    /* open, it runs up the spine and out through the rings, and nothing stops it */
    float ph2 = fract((ringy > 0.5 ? -side * 0.7 - vV.x * 1.6 : out_ * 1.7) + uTime * 0.3), run2 = smoothstep(0.0, 0.06, ph2) * smoothstep(0.6, 0.05, ph2), open = 1.9 + 4.6 * run2;
    float str = mix(shut, open, free) + uS.z * (2.6 + 3.0 * run2);
    /* under a hand that takes, it stammers, ring by ring */
    str *= 1.0 - 0.75 * uT.y * step(0.45, fract(sin(floor(uTime * 13.0) * 78.2 + ln * 9.7) * 4375.5)); str += 2.2 * uT.y * step(0.93, fract(sin(floor(uTime * 17.0) * 41.7 + ln * 3.3) * 4375.5));
    /* and drawn out: the outermost ring first, the heart next, the spine from its head to its foot, with a bright edge to it */
    float order = ringy > 0.5 ? (1.0 - vV.x) * 0.5 : 0.5 + 0.5 * (1.0 - out_), left = smoothstep(pull * 1.12 - 0.1, pull * 1.12, order), edge = exp(-abs(order - pull * 1.08) * 26.0) * smoothstep(0.0, 0.05, pull) * smoothstep(1.0, 0.93, pull);
    str = str * left + 7.0 * edge; str *= 1.0 - uS.w;
    outgoingLight *= mix(1.0, mix(0.4, 1.0, smoothstep(0.07, 0.3, side)), ringy * (1.0 - free));   /* the stone itself has gone dull where it is held */
    if (vU.z > 0.5 && vU.z < 1.5) outgoingLight += uLight * str * (cutK * 1.35 + 0.03); else if (vU.z > 2.5) outgoingLight += uLight * str * 0.05;
    /* the stone round so much light is lit by it: the dark of this ground is deep, and a seal must be seen from the far end of it */
    outgoingLight += diffuseColor.rgb * uLight * (0.12 + 0.13 * min(str, 5.0)) * left * (1.0 - 0.8 * uS.w) + diffuseColor.rgb * vec3(0.055, 0.06, 0.07) * (1.0 - 0.6 * uS.w);
  }
}`;
const U2 = { uS: { value: new THREE.Vector4(0, 0, 0, 0) }, uT: { value: new THREE.Vector4(0, 0, 0, 0) }, uLight: { value: new THREE.Vector3(...q.light) } };
function stone(dark, size) {
  const u = { ...U2, uInk0: { value: vec(dark ? 0x17151b : INK[0]) }, uInk1: { value: vec(dark ? 0x2c2931 : INK[1]) }, uSize: { value: size }, uFoot: { value: 0 }, uDamp: { value: 0 }, uGrown: { value: 0 }, uDark: { value: dark ? 1 : 0 } };
  const m = lambert({ side: THREE.DoubleSide }, { key: 'gateseal:' + q.id, uniforms: u, vpars: 'attribute vec3 aU; attribute vec2 aV; varying vec3 vU; varying vec2 vV; varying vec3 vWN; varying float vA;', vnormal: 'vU = aU; vV = aV; vWN = mat3(modelMatrix) * normal; vA = atan(position.x, -position.y);',
    fpars: `varying vec3 vU; varying vec2 vV; varying vec3 vWN; varying float vA; uniform sampler2D noiseTex; uniform vec4 uS; uniform vec4 uT; uniform vec3 uLight; uniform vec3 uInk0; uniform vec3 uInk1; uniform float uSize; uniform float uFoot; uniform float uDamp; uniform float uGrown; uniform float uDark; float cutK; float cutW;\n${SIGNS}`,
    fcolor: `{${FACE}}`, fnormal: BUMP, flight: LIGHT });
  return m;
}
/* light in the open: up the split, and the heart. One plane each, and nothing in the air about them */
const VEIN = `varying vec2 vP; uniform sampler2D noiseTex; uniform float uTime; uniform vec4 uS; uniform vec4 uT; uniform vec3 uLight; uniform float uHeart; uniform vec2 uCut;
void main(){ float a = 0.0; vec3 c = uLight;
  if (uHeart < 0.5) { float y = vP.y, open = uS.x, over = smoothstep(uCut.y - 0.4, uCut.y + 1.6, y), n = texture2D(noiseTex, vec2(vP.x * 0.6 + 0.3, y * 0.09 - uTime * 0.22)).r, n2 = texture2D(noiseTex, vec2(vP.x * 1.7, y * 0.31 - uTime * 0.55)).g, ph = fract(y * 0.11 - uTime * 0.42), run = smoothstep(0.0, 0.05, ph) * smoothstep(0.6, 0.05, ph);
    float leak = smoothstep(0.62, 0.95, abs(vP.x) / ${SPLIT.toFixed(2)}) * (0.12 + 0.5 * uT.x) * smoothstep(uCut.x - 0.1, uCut.x + 0.3, y); a = mix(max(over * (0.16 + 0.5 * n), leak), 0.7 + 1.5 * run + 0.6 * n2, open);
    float o = 0.5 + 0.5 * y / ${SEAL.heart.toFixed(1)}; a *= smoothstep(uS.y * 1.12 - 0.12, uS.y * 1.12, 1.5 - o); a = a * (1.0 - uS.w) + uS.z * (0.9 + 1.4 * n); }
  else { float r = length(vP), an = atan(vP.y, vP.x), sw = texture2D(noiseTex, vec2(an / 6.2832 * 2.0 + 0.7 * r - uTime * 0.05, r * 0.5 - uTime * 0.16)).r, core = exp(-r * r * 3.4), b = mix(0.28 + 0.1 * sin(uTime * 7.0) * step(0.4, fract(uTime * 0.7)), 1.5, uS.x);
    a = (core * (0.7 + 1.2 * sw) + 0.35 * smoothstep(0.35, 0.8, sw) * smoothstep(1.0, 0.4, r)) * b * smoothstep(1.02, 0.86, r); a *= 1.0 - smoothstep(0.5, 0.62, uS.y); a = a * (1.0 - uS.w) + uS.z * 2.6 * core; }
  gl_FragColor = vec4(c * a, 0.0); }`;
const vein = (heart) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: VEIN, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...U2, noiseTex: U.noiseTex, uTime: U.uTime, uHeart: { value: heart ? 1 : 0 }, uCut: { value: CUTAT } } });
const CUTAT = new THREE.Vector2(-13.6, -4.2);   /* where the dark stone begins and ends in the split, from the heart */

const Seal = {
  g: null, box: null, s: { free: 0, out: 0, broke: -1, pull: 0, lit: 0, near: 0, calm: 0, mend: 0, take: 0 }, rings: [], bars: [], wedge: null, turn: [0, 0, 0, 0],
  build() {
    if (this.g) return; const g = (this.g = new THREE.Group()); g.name = 'gate-seal'; g.position.set(SEAL.x, SEAL.heart, SEAL.z); const pale = stone(false, SIGN), dark = stone(true, SMALL), H = SEAL.heart - SEAL.floor, W = WIDE - SPLIT, R = SEAL.r;
    const page = (i, w, size) => 7 + i + 20 * Math.max(2, Math.round(Math.max(1, Math.round(w * 0.8 / size)) / 0.62)), add = (C, name, m, to = g) => { const q = C.mesh(name, m); q.castShadow = false; to.add(q); return q; };
    /* the spine: each slab in three lengths, a hand's breadth narrower as they go up */
    for (const s of [-1, 1]) { const C = new Cut(R); [[-H - 0.1, -9.3, 0, THICK], [-9.3, -4.9, 0.1, THICK * 0.9], [-4.9, -1.62, 0.2, THICK * 0.8]].forEach(([a, b, in_, d], i) => { const x0 = SPLIT, x1 = WIDE - in_; C.ring = page(i + (s > 0 ? 3 : 0), x1 - x0, SIGN); C.arc(s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, a, b, d, 5 + i, { straight: true, worn: 0.07, sign: SIGN, jag: 0 }); }); add(C, 'gate-seal:spine' + s, pale); }
    /* the heart: a ring that never moves, on the spine's head */
    { const C = new Cut(R); C.ring = 0; C.arc(1.02, 1.62, 0, PI * 2, 0.95, 1, { jag: 0, worn: 0.08, sign: SIGN }); add(C, 'gate-seal:heart', pale); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vein(true)); m.renderOrder = 6; m.scale.setScalar(1.0); g.add(m); this.eye = m; }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(SPLIT * 2, H - 1.5), vein(false)); m.geometry.translate(0, -(H + 1.5) / 2, 0); m.renderOrder = 6; g.add(m); }
    this.rings = RINGS.map((q, i) => { const C = new Cut(R), a = gap(q); C.ring = i + 1; C.arc(q[0], q[1], (-90 + a) * D, (270 - a) * D, q[2], 60 + i, { jag: 0, worn: 0.07, sign: SIGN }); return add(C, 'gate-seal:ring' + i, pale); });
    /* the dark stone: the wedge, in one, and a bar to each end of each ring. Each is its own mesh, about its own middle, so that it can fall */
    this.wedge = new THREE.Group(); g.add(this.wedge); const [y0, y1] = [CUTAT.x, CUTAT.y];
    { const C = new Cut(R), n = 4; for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, w = 0.34 - 0.055 * i; C.ring = page(i, w * 2, SMALL); C.arc(-w, w, a, b + 0.02, 1.62 - 0.12 * i, 80 + i, { straight: true, worn: 0.03, sign: SMALL, jag: i === 0 ? 0.12 : 0 }); } 
      /* its foot: a grip, where whoever set it held it */ C.ring = page(7, 0.9, SMALL); C.arc(-0.47, 0.47, y0 + 0.08, y0 + 0.34, 1.9, 91, { straight: true, worn: 0.05, sign: SMALL, jag: 0.05 }); add(C, 'gate-seal:wedge', dark, this.wedge); }
    this.bars = []; RINGS.forEach((q, i) => { const a = gap(q) * D, m = (q[0] + q[1]) / 2; for (const s of [-1, 1]) {
      const ex = s * Math.sin(a + 0.34 / m) * m, ey = -Math.cos(a + 0.34 / m) * m, sx = s * 0.1, sy = Math.max(ey - 0.5, y0 + 1) - 0.25 * i, L = Math.hypot(ex - sx, ey - sy) + 0.5, C = new Cut(R); C.ring = page(i, 0.42, SMALL); C.arc(-0.21, 0.21, -L / 2, L / 2, 0.3, 100 + i * 2 + s, { straight: true, worn: 0.03, sign: SMALL, jag: 0.1 });
      /* and at its end a claw over the ring's own edge */ C.ring = page(i + 4, 0.8, SMALL); C.arc(-0.44, 0.44, L / 2 - 0.5, L / 2 - 0.02, 0.36, 120 + i * 2 + s, { straight: true, worn: 0.04, sign: SMALL, jag: 0.06 });
      const o = add(C, 'gate-seal:bar', dark), at = [(ex + sx) / 2, (ey + sy) / 2, THICK * 0.5 + 0.13]; o.position.set(...at); o.rotation.z = Math.atan2(ey - sy, ex - sx) - PI / 2; this.bars.push({ m: o, at, rz: o.rotation.z, w: i * 0.13 + (s > 0 ? 0.07 : 0), s, seed: i * 2 + (s > 0 ? 1 : 0) }); } });
    /* the drum's top, laid over the old ring of marks: three rings of the same script about the spine's foot, and the split goes on through them to where you stand */
    { const C = new Cut(R), d = new THREE.Group(); d.position.set(SEAL.x, SEAL.floor + 0.012, SEAL.z + 2.6); d.rotation.x = -PI / 2; [[0.7, 1.75], [1.95, 3.1], [3.3, 4.55]].forEach(([a, b], i) => { C.ring = i + 12; const o = Math.asin(0.26 / a) / D; C.arc(a, b, (90 + o) * D, (450 - o) * D, 0.08, 140 + i, { jag: 0, worn: 0.02, sign: SIGN }); }); const m = add(C, 'gate-seal:drum', pale, d); m.receiveShadow = true;
      const f = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), lambert({ color: q.bed || 0x26262b, side: THREE.DoubleSide }, { key: 'gateseal-bed' })); f.position.z = 0.03; d.add(f); this.drum = d; q.group().add(d); }
    q.group().add(g); this.box = q.zone().box(SEAL.x, SEAL.z, WIDE, THICK / 2, 0, -1, SEAL.heart); if (q.more) q.more(this, g, stone); this.on(false);
  },
  on(yes) { if (!this.g) return; this.g.visible = this.drum.visible = yes; this.box.dead = !yes; },
  tick(dt) {
    const s = this.s, t = G.t; if (!this.g || !this.g.visible) return; U2.uS.value.set(s.free, s.pull, s.lit, s.calm); U2.uT.value.set(s.mend, s.take, s.near, 0);
    /* shut, each ring strains at its bars every few seconds, and is brought up short; free, each swings about the spine at its own pace, one one way and the next the other, never so far that the round of them is lost */
    this.rings.forEach((m, i) => { const go = [0.42, -0.31, 0.23, -0.16][i]; if (s.free > 0.001) this.turn[i] += go * s.free * dt * (1 + 3 * s.lit); else if (s.reset) this.turn[i] = 0;
      const u = (t * 0.19 + i * 0.27) % 1, tug = Math.exp(-u * 16) * Math.sin(u * 150) * 0.004 * (1 - s.mend) /* it eases under a mending hand, and shudders under one that takes */ + s.take * (0.007 * Math.sin(t * 47 + i * 2) + 0.012 * Math.sin(t * 13 + i) * Math.sin(t * 5.1 + i)), sag = s.sag || 0;
      m.rotation.set(sag * [0.05, -0.07, 0.09, -0.06][i], SWING * Math.sin(this.turn[i]), tug * (1 - s.free) + sag * [0.07, -0.05, 0.06, 0.045][i]); m.position.y = -sag * (0.12 + 0.1 * i); m.updateMatrix(); });
    /* the dark stone, drawn down out of the split; then it falls, and lies in pieces that are gone */
    const w = this.wedge, b = s.broke; w.position.y = -Math.min(s.out, 0.72) - (b > 0.0 ? 6 * b * b : 0); w.position.x = s.take * 0.014 * Math.sin(t * 43); w.visible = b < 0 || b < 0.5;
    if (q.tick) q.tick(this, dt);
    for (const q of this.bars) { const u = b < 0 ? -1 : b - q.w; if (u < 0) { q.m.visible = true; q.m.position.set(...q.at); q.m.position.x += s.take * 0.013 * Math.sin(t * 37 + q.seed); q.m.rotation.set(0, 0, q.rz); continue; }
      q.m.position.set(q.at[0] + q.s * 1.4 * u, q.at[1] + 1.2 * u - 4.9 * u * u, q.at[2] + (1.2 + 0.5 * (q.seed % 3)) * u); q.m.rotation.set(u * (1.4 + q.seed % 3), u * 0.8 * q.s, q.rz + u * 1.7 * q.s); q.m.visible = q.m.position.y > -SEAL.heart + 0.3; }
  },
};
return Seal;
}
/* the wind's */
export const Seal = makeSeal(SEAL, { id: 'wind', light: GLOW.wind, zone: () => Zones.gate, group: () => (G.hall && G.hall.group ? G.hall.group : G.scene) });
export const damped = damp, ramped = (t, a, b) => smooth((t - a) / (b - a));
