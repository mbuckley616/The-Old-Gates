/* global THREE */
/* How stone's places ask for a thing (Session 4098). Michael, 29 Dec 2026, of the first two: "The charge was sweet, the wall was not as clear / intuitive. I had to look back here to know what to do."
   So, in every one of them, and in one manner with the hall of the gate (Session 4091): WHAT IS LIT WITH THE GATE'S WRITING IS WHERE THERE IS SOMETHING TO DO, and nothing else there is; it brightens as one comes near; and
   what no eye can guess, which key and when, is one line at the foot of the screen, in the box the crypt's hints stand in: shown while it is wanted, gone once it has been done.
     Hint.ask(key, pad, words)   this step's line; the first who asks has it. `key` is '' where there is none to press
     Hint.end()                  at the foot of a place's tick: a line nobody asked for goes
     Lit                         writing that is lit by itself: `ring`, `line`, `mesh`; `to(k, dt)` how bright
     Guide                       the same, but no part of the world: a guide laid over it (Session 4121; below) */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { U } from '../render/shared.js';
import { Runes, ownLight } from './mark-loch-stone.js';

const GIFTS = new Set(['The Wall', 'The Pillar', 'The Crack', 'The Charge', 'The Boulders']);
export const Hint = {
  want: null, on: false, line: '',
  ask(key, pad, words) { if (!this.want) this.want = [Input.pad ? pad : key, words]; },
  end() { const p = G.player, q = p && !p.dead && G.control && !p.rapt && !G.cinematic ? this.want : null; this.want = null; if (q) { this.on = true; this.zone = G.zone; if (!this.gone) this.gone = setInterval(() => { if (G.zone !== this.zone) this.clear(); }, 250); /* (a place that has been left has no more ticks to take its line away) */ this.line = q[1]; const told = q[0] && G.hud.bt > 0 && GIFTS.has(G.hud.bTitle.textContent) /* (the gift's own banner has just said that key: one thing at a time; Session 4099) */; G.hud.teach(told ? '' : (q[0] ? '<b>' + q[0] + '</b>' : '') + q[1]); } else if (this.on) this.clear(); },
  clear() { this.on = false; clearInterval(this.gone); this.gone = 0; this.line = ''; G.hud.teach(''); },
};

export class Lit {
  constructor(crest = 0, span = 12) { this.R = new Runes(); this.L = ownLight(0, crest, span); this.k = 0; this.crest = crest; this.s = 0; }
  /* a ring lying on `y(x, z)`: its middle line's radius and half its breadth; `size` the writing's, 0 for a plain line */
  ring(x, z, y, r, hw, size = 0) { const n = r * Math.PI * 2; this.R.strip((s, w) => { const a = s / r, q = r + w * hw, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; return [X, y(X, Z), Z]; }, 0, n, hw, size, 1, { level: true, step: 0.35 }); return this; }
  /* a line of writing between two places, lying on `y(x, z)`, or up a face whose way across is `side` */
  line(a, b, hw, size, o = {}) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, q = o.side || [-d[2] / h, 0, d[0] / h], s0 = this.s; this.R.strip((s, w) => { const k = (s - s0) / l, x = a[0] + d[0] * k + q[0] * w * hw, z = a[2] + d[2] * k + q[2] * w * hw; return [x, o.y ? o.y(x, z) : a[1] + d[1] * k + q[1] * w * hw, z]; }, s0, s0 + l, hw, size, 1, { level: true, step: o.y ? 0.8 : 12 }); this.s = s0 + l; return this; }
  mesh(name, g) { this.m = this.R.mesh(name, this.L); g.add(this.m); return this; }
  to(k, dt) { this.k += (k - this.k) * Math.min(1, dt * 3); if (dt > 1) this.k = k; this.L.uK.value = this.k; this.m.visible = this.k > 0.01; }
  /* where there is something to do now: brighter near it, and it swells if nothing is done */
  call(on, d, dt, idle = 0) { this.to(on ? 1.0 + 0.7 * Math.max(0, 1 - d / 16) + Math.min(1, Math.max(0, idle - 12) / 6) * (0.5 + 0.5 * Math.sin(G.t * 4.2)) : 0, dt); }
}

/* The marks of the crack (Session 4121). Michael, 29 Dec 2026: "It looks like someone in-game painted the ground there, which seems odd. It should be more like a glowing visual that's clearly a UI indicator, not part of the
   world." So there is no writing in it, no groove under it and no weather on it: it hangs a hand over the ice, no mist dims it, and it is of a kind with the ring a great spell is aimed by (`Looks.spot`, fx/schoolfx.js): a bright
   hoop, dashes turning inside it. What that ring has not is a wall of light standing on the hoop, so that from ten metres it is more than a thread; and between two hoops there is a lane, two thin lines with chevrons running in it, away from the end one is nearer to, which is
   the way the blow goes. Light added to white snow is not seen, so each stroke is laid over what is under it and then shines, and none is ever drawn thinner than a pixel and a half.
   All of a line is one mesh. `line` and `ring` are called as Lit's are; `from(a, b)` says how far one is from either end */
const PITCH = 1.5, HOOP = 1.4, HANG = 0.1, WALL = 1.05;
export class Guide extends Lit {
  constructor() { super(); this.L = { uK: { value: 0 }, uDir: { value: 1 }, uFlow: { value: 0 } }; this.way = 1; this.p = []; this.q = []; this.ix = []; }
  /* a corner: where it is, and what the shader is told of it: 0, metres along, across, how long; 1, metres from a hoop's middle; 2, round it and up it */
  at(x, y, z, kind, a, b, c = 0) { this.p.push(x, y, z); this.q.push(kind, a, b, c); return this.p.length / 3 - 1; }
  line(a, b, hw, size, o) {
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), n = o.flat ? 1 : Math.ceil(l / 0.8), w = 0.95; let was = null;
    for (let i = 0; i <= n; i++) { const k = i / n, now = [-1, 1].map((e) => { const x = a[0] + dx * k - dz / l * e * w, z = a[2] + dz * k + dx / l * e * w; return this.at(x, o.y(x, z) + HANG, z, 0, l * k, e * w, l); }); if (was) this.ix.push(was[0], was[1], now[1], was[0], now[1], now[0]); was = now; } return this;
  }
  ring(x, z, y) {
    const h = y(x, z) + HANG, R = HOOP + 0.3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => this.at(x + u * R, h, z + v * R, 1, u * R, v * R)); this.ix.push(c[0], c[1], c[2], c[0], c[2], c[3]);
    const n = 28; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, X = x + Math.cos(a) * HOOP, Z = z + Math.sin(a) * HOOP, k = this.at(X, h, Z, 2, a, 0); this.at(X, h + WALL, Z, 2, a, 1); if (i) this.ix.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } return this;
  }
  mesh(name, g) {
    const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); G3.setAttribute('aG', new THREE.Float32BufferAttribute(this.q, 4)); G3.setIndex(this.ix); G3.computeBoundingSphere();
    const m = this.m = new THREE.Mesh(G3, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, ...this.L }, vertexShader: GUIDE[0], fragmentShader: GUIDE[1], transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 7; m.castShadow = m.receiveShadow = false; g.add(m); return this;
  }
  /* it turns about when one is plainly nearer the other end, and not at every step across the middle */
  from(a, b, dt) { if (Math.abs(a - b) > 3) this.way = a < b ? 1 : -1; const d = this.L.uDir; d.value += (this.way - d.value) * Math.min(1, dt * 5); this.L.uFlow.value = (this.L.uFlow.value + d.value * dt * 1.5) % (PITCH * 6); return this; }
}
const GUIDE = ['attribute vec4 aG; varying vec4 vG; void main(){ vG = aG; if (aG.x > 1.5) vG.w = abs(dot(vec2(cos(aG.y), sin(aG.y)), normalize(cameraPosition.xz - position.xz))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', /* glsl */`
uniform float uTime, uNight, uK, uDir, uFlow; varying vec4 vG;
/* a stroke w wide either side of its middle, d from it: x its body, y the light about it. Never thinner than can be seen, and never of more light for that */
vec2 stroke(float d, float w, float glow){ float f = fwidth(d), h = max(w, f * 0.75); return vec2(smoothstep(h + f * 0.75, h - f * 0.75, d) * mix(1.0, w / h, 0.45), exp(-d * d / (glow * glow))); }
void main(){
  vec2 s = vec2(0.0); float wash = 0.0;
  if (vG.x < 0.5) {
    float w = abs(vG.z), c = vG.y - uFlow + uDir * w * 0.95, d = abs(fract(c / ${PITCH.toFixed(2)}) - 0.5) * ${PITCH.toFixed(2)}, in_ = smoothstep(0.0, 0.7, vG.y) * smoothstep(0.0, 0.7, vG.w - vG.y);
    float crest = pow(0.5 + 0.5 * cos((vG.y - uFlow) * ${(Math.PI * 2 / (PITCH * 6)).toFixed(5)}), 3.0);
    s = stroke(d, 0.13, 0.26) * vec2(smoothstep(0.5, 0.46, w), smoothstep(0.75, 0.3, w)) * (0.75 + 0.45 * crest); s = max(s, stroke(abs(w - 0.66), 0.045, 0.14)) * in_;
  } else if (vG.x < 1.5) {
    float r = length(vG.yz), a = atan(vG.y, vG.z); s = stroke(abs(r - ${HOOP.toFixed(2)}), 0.045, 0.14);
    vec2 i = stroke(abs(r - ${(HOOP * 0.82).toFixed(3)}), 0.03, 0.08) * smoothstep(0.04, 0.0, abs(fract(a * 1.9099 + uTime * 0.12) - 0.5) - 0.25); s = max(s, i * 0.8); wash = step(r, ${HOOP.toFixed(2)}) * 0.16 * r;
  } else { float h = 1.0 - vG.z; wash = h * h * smoothstep(0.05, 1.0, vG.w) * mix(0.55, 0.8, 1.0 - uNight); }
  float k = min(uK, 2.2), day = 1.0 - uNight; vec3 core = mix(vec3(1.7, 0.96, 0.23), vec3(2.3, 0.84, 0.03), day), halo = mix(vec3(0.52, 0.25, 0.035), vec3(1.45, 0.5, 0.015), day);
  float b = s.x, g = clamp(s.y * 0.6 + wash, 0.0, 1.0) * (1.0 - b), on = min(uK, 1.0);
  gl_FragColor = vec4((core * b + halo * g) * (on * 0.6 + k * 0.4), (b * 0.97 + g * mix(0.35, 0.92, day)) * on);
}`];
