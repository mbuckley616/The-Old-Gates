/* global THREE */
// What gives the cave behind the scarp fall away (Session 3404). Its mouth is behind the falling water and nothing made
// a player look there. Two things a watchful player catches, and nobody is told of either:
// - **A dipper.** A small dark bird with a white bib, as nests behind falls. Now and then it comes down the gorge, low
//   over the pool, and flies straight through the falling water; a while later it comes out the same way. A thin call
//   as it goes. By day only.
// - **The sun at noon.** The mouth looks south, and for a few minutes either side of midday the sun stands square to it:
//   the wet rock inside takes the light, and a faint warm glow shows through the water at the fall's foot.
// Both are drawn only: nothing is solid, saved or rolled from a seeded stream, and nothing of play reads them.
// Every number is a first guess.
import { CAVE } from './fallscave.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';
import { smooth } from '../core/util.js';
import { say } from '../game/ctx.js';

/* the glint is whole at `hour` and gone `span` hours either side (an hour is a hundred seconds). The bird comes `first`
   seconds after you arrive and then every `every`, stays `inside` so long, and flies at `speed` m a second */
export const HINT = { hour: 12, span: 0.8, glow: 1.1, first: [9, 14], every: [55, 110], inside: [14, 28], speed: 8.5 };

const MX = CAVE.line[0][0], MZ = CAVE.line[0][1], POOL = 45;
/* its way in, from high over the gorge's head to the dark behind the mouth: [x, y, z] */
const WAY = [[258, 53.5, 9], [254.2, 48.4, -2], [251.6, 46.3, -13], [250.3, 45.9, -22], [MX, 46.2, MZ - 0.4], [MX - 0.2, 46.5, MZ - 3.2]];
const rnd = (a) => a[0] + Math.random() * (a[1] - a[0]);

function birdGeo() {
  const dark = 0x2b2420, bib = 0xece8de, g = [];
  const blob = (rx, ry, rz, x, y, z, hex) => { const b = new THREE.SphereGeometry(1, 7, 5); b.deleteAttribute('uv'); b.scale(rx, ry, rz); b.translate(x, y, z); return paint(b, hex); };
  g.push(blob(0.055, 0.05, 0.09, 0, 0, 0, dark), blob(0.036, 0.034, 0.04, 0, 0.022, -0.085, 0x4a3426), blob(0.04, 0.034, 0.045, 0, -0.016, -0.055, bib));
  const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-0.025, 0.01, 0.07, 0.025, 0.01, 0.07, 0, 0.02, 0.15], 3)); tail.setIndex([0, 1, 2]); tail.computeVertexNormals(); g.push(paint(tail, dark));
  return mergeGeos(g.map((x) => (x.index ? x : x.setIndex([...Array(x.attributes.position.count).keys()]))));
}
function wingGeo(s) {
  const w = new THREE.BufferGeometry();
  w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.05, s * 0.17, 0, -0.01, 0, 0, 0.06], 3)); w.setIndex([0, 1, 2]); w.computeVertexNormals();
  return paint(w, 0x2b2420);
}

let glint = null, bird = null, wings = null, state = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const CURVE = new THREE.CatmullRomCurve3(WAY.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), LEN = CURVE.getLength();

export const FallsHint = {
  /* made once, with the Deepwood (world/deepwood.js), into its own group */
  build(g) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      /* a soft warm patch, brightest low and in the middle: light on wet rock and on the water under it. Laid over the
         spray, not added to it: the spray is near white at noon, and light added to white is white */
      fragmentShader: 'uniform float uK; varying vec2 vUv; void main() { vec2 p = (vUv - vec2(0.5, 0.42)) * vec2(2.0, 2.4); float d = dot(p, p); gl_FragColor = vec4(vec3(1.5, 0.8, 0.26), min(uK * exp(-d * 1.7) * smoothstep(1.0, 0.5, d), 0.8)); }',
    });
    glint = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.4), mat); glint.name = 'deepwood:glint';
    glint.position.set(MX, POOL + 1.15, MZ + 0.5); glint.renderOrder = 12; glint.visible = false;   /* drawn after the fall (2) and its spray, which else bury it: light in the water, not behind it; the rock still hides it from the side */
    const m = lambert({ vertexColors: true, side: THREE.DoubleSide });
    bird = new THREE.Group(); bird.name = 'deepwood:dipper'; bird.add(new THREE.Mesh(birdGeo(), m));
    wings = [1, -1].map((s) => { const w = new THREE.Mesh(wingGeo(s), m); w.position.set(s * 0.03, 0.02, 0); bird.add(w); return w; });
    bird.scale.setScalar(1.4); bird.visible = false; state = { mode: 'away', t: rnd(HINT.first), u: 0, flap: 0 };
    g.add(glint, bird);
  },
  /* how much of the glint there is at an hour, 0 to 1: for a check, and for the picture */
  glintAt(hour) { return 1 - smooth(0, HINT.span, Math.abs(hour - HINT.hour)); },
  get state() { return state; },
  /* every frame the Deepwood is where you are (main.js): `rain` 0 to 1, `night` 0 to 1 */
  update(dt, t, hour, night, rain) {
    if (!glint) return;
    const k = this.glintAt(hour) * (1 - 0.8 * rain);
    glint.visible = k > 0.01;
    if (glint.visible) glint.material.uniforms.uK.value = HINT.glow * k * (0.78 + 0.16 * Math.sin(t * 2.3) * Math.sin(t * 0.83) + 0.06 * Math.sin(t * 7.1));
    const s = state; s.t -= dt;
    if (s.mode === 'away' || s.mode === 'in') {
      if (s.t > 0) return;
      if (s.mode === 'away' && (night > 0.5 || rain > 0.6)) { s.t = 20; return; }
      s.dir = s.mode === 'away' ? 1 : -1; s.u = s.dir > 0 ? 0 : 1; s.mode = 'fly'; bird.visible = true; s.called = false;
    }
    s.u += s.dir * dt * HINT.speed / LEN;
    const u = Math.min(1, Math.max(0, s.u)); CURVE.getPoint(u, _a); CURVE.getPoint(Math.min(1, Math.max(0, u + s.dir * 0.01)), _b);
    /* it dips as it flies, as a small bird does: a few beats, then a glide a hand lower */
    s.flap += dt * 34; const beat = Math.sin(s.flap * 0.11) > -0.2 ? Math.sin(s.flap) : -0.25;
    bird.position.set(_a.x, _a.y + 0.07 * Math.sin(s.flap * 0.11), _a.z); bird.rotation.set(0, Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)), 0);
    wings[0].rotation.z = beat * 0.95; wings[1].rotation.z = -beat * 0.95;
    if (!s.called && (s.dir > 0 ? u > 0.3 : u < 0.8)) { s.called = true; say('dipper', bird.position, 0.8); }
    if (s.dir > 0 ? s.u >= 1 : s.u <= 0) { bird.visible = false; s.mode = s.dir > 0 ? 'in' : 'away'; s.t = rnd(s.dir > 0 ? HINT.inside : HINT.every); }
  },
};
