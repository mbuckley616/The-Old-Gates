/* global THREE */
// What is done at a great gate's seal, and the moment in which the gate gives its power (Session 3913; in the game since Session 3932). It stands at the end of the Wind gate, where the ring
// of marks was. The page is docs/design/the-seal.md; the seal itself is world/gateseal.js; what is kept, and what the world is for it, game/sealgates.js; who comes after, game/gatetalk.js.
//
// THE CHOICE is put by the hands, and which is which is plain before either is done (Michael, 28 Dec 2026: "It wasn't clear which option was 'good' or 'bad'"). Before the seal two things can
// be begun, each by a key held down, each with what it gives and what it costs written under it. E MENDS: under it the dark stone slides, the seal eases, light comes back along the rings and
// the air gets up. F, the key of the power itself, TEARS THE LIGHT OUT: under it the rings shudder, the light stammers, the stone cries out and the colour goes. Let go, and all of it goes
// back. Held to its end (`HOLDS` seconds) it is done. Once done, the other of the two is still offered: each gate's choice can be undone.
//
// THE MOMENT is `CUTS[how]`, one row a held view, and a clock: 27.6 seconds mended and 30.4 taken. The two are one scene to its bones and not in its skin: mended, everything is given; taken,
// it is dragged out of the place in jerks, to the same music gone wrong (`-taken`, core/elementpiece.js), and before you are shown yourself you are shown the land. It is the one place in the
// game where the view is taken out of the player's hand, and it is given back behind them, looking the way out. What the gate gives is given and saved in its first instant (`grant`), so a page
// closed in the middle loses nothing. Nothing can hurt you in it, and it goes by the game's own clock, whatever the frame rate. Nobody can pass it over, however often they have seen it (Michael, 28 Dec 2026: "You should not be able to skip these"; Session 3994).
//
// WHAT THE GATE GIVES is game/gatecast.js's: `G.gateGives(school, how)`, asked for as it begins; its name and its key are shown once he has gone, until it is first cast.
import { G, say } from './ctx.js';
import { S, setFlag, flag } from './state.js';
import { Input } from '../core/input.js';
import { U } from '../render/shared.js';
import { SEAL, Seal, ramped as ramp } from '../world/gateseal.js';
import { SIGNS } from '../world/oldstone.js';
import { GLOW, GLOW_U } from '../world/glow.js';
import { HOLD } from '../world/gatewind.js';
import { Vanes } from '../world/gatevanes.js';
import { readyPiece, hushPiece } from '../core/elementpiece.js';
import { buildVarek, varekAhead } from '../actors/varek.js';
import { drawZone } from './play.js';
import { heightAt } from '../world/land.js';
import { GATES, gateOf, setGate } from './sealgates.js';
import { Stranger } from './gatetalk.js';
import { spawnFoes } from '../actors/foes.js';
import { feel } from '../actors/mood.js';
import { Save } from './save.js';

export const HOLDS = 2.6;
/* the words on the screen: drafts, and all there are (his own, `T.sigil` in game/quests.js, are the small gate's, and are not shown here). Of each pair the first is what you do and the second what
   comes of it: said before it is done, for both */
export const WORDS = { mend: ['Mend the seal', 'It gives you its power. The land heals.'], take: ['Tear its light out for yourself', 'A stronger power. The land sickens.'], back: ['Give the light back', 'Your power weakens. The land heals.'], after: ['Tear its light out for yourself', 'Your power grows. The land sickens.'], barred: 'The keeper stands between you and the seal.' };

const PI = Math.PI, V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const _a = new V3(), _b = new V3(), HAND = new V3();
/* he, in what the touch shows: when the light comes up behind him, when he begins to turn, and how far over the ground his body is held (it hangs 0.4 of its own besides, actors/varek-art.js) */
const HE = { comes: 14.5, turns: 16.0, over: 0.25 };
/* where you stand for each: before the wedge with both hands to its grip; or a step to the right, a palm on the seal's own stone */
const stand = (how) => (how === 'mend' ? [0, K.at.z + 1.52] : [0.62, K.at.z + 1.06]);

/* ---- the views, each held, each with its reason. `at(k, t)` with k 0 to 1 over it: [from, to, how wide] */
/* `views(at, hall, land)`: the two rows of a gate, its seal at `at`; `hall` and `land` are the two views no gate shares with another. One with `zone` is seen there, while you stand where you stand */
export function views(S, hall, land) {
  const z = S.z, y = S.floor - 0.42, mend = [
    { id: 'hand', to: 4.0, why: 'what your own hand did: the signs come out of the stone and up your arm, and the place goes still', at: (k, o) => (o.how === 'mend' ? [[1.55 - 0.2 * k, y + 1.85, z + 2.35], [-0.05, y + 1.45, z + 1.0], 40 - 3 * k] : [[2.5 - 0.2 * k, y + 1.85, z + 2.0], [0.5, y + 1.45, z + 0.85], 38 - 3 * k]) },
    { id: 'under', to: 8.6, why: 'how small you are under it, and that it is one made thing: all its light comes in to the heart and down to you', at: (k) => [[-4.4, y + 1.0, z + 12.6 - 0.8 * k], [0.1, y + 8.3 + 0.4 * k, z], 66] },
    { id: 'hall', to: 13.2, ...hall },
    /* (Session 3994: he was seen level, from the front and dead centre, "very comical". His two sheets, OG-013 and OG-086, have him tall, over whoever looks, hung a little off the ground, black against a ring of light) */
    { id: 'glimpse', to: 18.2, why: 'what a touch shows: no stone, only what the stone is written in; then a light far down it, and who hangs before it. From the floor, looking up: he is over you, whole, and to one side', at: (k, o, t) => { const q = ramp(t, 14.4, 18.1); const h = S.foot ?? y; return [[lerp(0.9, 0.62, q), S.floor + lerp(0.45, 0.3, q), z + lerp(1.9, 5.8, q)], [lerp(-0.3, -0.5, q), h + lerp(2.6, 1.95, q), z + 11], lerp(54, 41, q)]; } },
    { id: 'answer', to: 24.0, why: 'from behind the seal, down the length of its ground: what you did, done', at: (k) => [[4.3 - 0.8 * k, y + 21.4, z - 5.6], [0, y + 5.5, z + 14.6], 68] },
    { id: 'yours', to: 27.6, why: 'your face, and the power in your hand', at: (k) => [[-1.15 + 0.2 * k, y + 1.15, z + 7.0 - 0.4 * k], [0.12, y + 2.0, z + 3.8], 52] },
  ];
  /* taken: the seal's end is shorter; then the land outside, going bad as you look at it; then your face, which is not easy */
  const take = mend.map((c) => (c.id === 'answer' ? { ...c, to: 22.2 } : c.id === 'yours' ? { ...c, to: 30.4, why: 'your face, which is not at peace, and the power in your hand', at: (k) => [[-0.62 + 0.1 * k, y + 1.95, z + 6.35 - 0.3 * k], [0.02, y + 1.8, z + 4.1], 32] } : c)); take.splice(take.length - 1, 0, { id: 'land', to: 26.6, why: 'what it cost, and who pays', ...land });
  return { mend, take };
}
/* the wind's own two: its hall from under its roof; and the vale from over its river, the trees, and the gate in the cliff behind them ([x, metres over the ground, z]) */
export const OUT = { zone: 'vale', from: [40, 10, -60], at: [60, 40, -466] };
const HALL = { why: 'the hall answers from end to end, the one time all of it is seen', at: (k) => [[-2 + 4 * k, 45 + 2 * k, -61], [0, -4, -196], 64] };
const LAND = { zone: OUT.zone, at: (k) => [[OUT.from[0] + 1.5 * k, heightAt(OUT.from[0], OUT.from[2]) + OUT.from[1], OUT.from[2] - 7 * k], OUT.at, 50] };
export const CUTS = views(SEAL, HALL, LAND), SPLITS = 18.2, FRONT = 8.7; const lastOf = (how) => K.cuts[how][K.cuts[how].length - 1].to, yoursOf = (how) => K.cuts[how][K.cuts[how].length - 2].to;
/* how a thing goes that is dragged and not given: on, and held, and on again */
const jerk = (k, n = 6) => { const x = clamp(k) * n, i = Math.floor(x), f = x - i; return Math.min(1, (i + ramp(f, 0.45, 0.85)) / n); };
const front = (t) => { const u = t - FRONT; return u < 0 ? -99 : 9 * u + 15 * u * u; };

/* ---- what a touch shows. Every surface gone, and the writing it is made of in its place, line under line, laid by where in the world it is: from the hand outward (uAt, the
   radius it has got to). You are in it, made of the same, brighter; and one other, who is not (uHim: his place, and how far about him the writing has gone out; uShow: how black he is, how much of his face is had, and how high it is), before a ring of light (uBack: its middle, and how bright) */
const GLIMPSE = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform sampler2D noiseTex; uniform float uTime; uniform vec4 uAt; uniform vec3 uEye; uniform vec3 uLight; uniform vec4 uMan; uniform vec4 uHim; uniform vec4 uBack; uniform vec3 uShow; uniform float uAll; varying vec2 vUv;
${SIGNS}
vec3 placeAt(vec2 u){ vec4 h = uInvVP * vec4(u * 2.0 - 1.0, texture2D(tDepth, u).x * 2.0 - 1.0, 1.0); return h.xyz / h.w; }
void main(){
  float z = texture2D(tDepth, vUv).x; vec4 h = uInvVP * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 w = h.xyz / h.w; float m = distance(w, uAt.xyz), in_ = smoothstep(uAt.w, uAt.w - 0.25 - uAt.w * 0.12, m), edge = exp(-abs(uAt.w - m) * (2.0 + 5.0 / max(uAt.w, 0.3))) * step(0.01, uAt.w) * (1.0 - uAll);
  if (in_ + edge < 0.004) discard;
  vec3 dx = dFdx(w), dy = dFdy(w), n = cross(dx, dy); n /= max(length(n), 1e-9); vec3 an = abs(n); vec2 uv = an.y > 0.6 ? w.xz : an.x > an.z ? w.zy : w.xy; float dist = distance(w, uEye);
  /* the nearer, the smaller it is written: a wall is written in lines, and each line in lines */
  float lev = clamp(floor(log2(max(dist, 0.5) * 0.36)), -2.0, 4.0), s = 0.135 * exp2(lev), px = clamp(max(length(dFdx(uv)), length(dFdy(uv))) / s, 0.004, 1.5), e = clamp(px * 0.7, 0.02, 0.35), far = smoothstep(0.35, 0.8, px);
  vec2 q = uv / s; float col = floor(q.x / 0.62 / 24.0), up = floor(uTime * (0.5 + hashS(vec2(col, lev + 9.0))) * 1.4); vec2 g = lineAt(floor(-q.y) + 400.0 + up * step(0.6, hashS(vec2(col, 5.0))), q.x / 0.62 - col * 24.0, fract(q.y), 22.0, col + lev * 7.0, e);
  vec2 q2 = uv.yx / (s * 0.5) + 7.0; vec2 g2 = lineAt(floor(-q2.y) + 90.0, q2.x / 0.62 - floor(q2.x / 0.62 / 30.0) * 30.0, fract(q2.y), 28.0, lev + 3.0, min(e * 2.0, 0.4)); float ink = mix(g.x, 0.4 * g.y, far) + 0.34 * mix(g2.x, 0.34 * g2.y, smoothstep(0.18, 0.4, px)), row = floor(-q.y), pulse = smoothstep(0.9, 1.0, fract(dist * 0.05 - uTime * 0.5)); 
  float brk = clamp(max(length(dx), length(dy)) / max(dist * 0.02, 0.01) - 0.6, 0.0, 1.0);   /* where one thing ends and the next begins, a line */
  float k = ink * (0.85 + 1.0 * pulse) * (0.5 + 0.5 * exp(-dist * 0.02)) + 0.45 * brk + 0.03 + 0.05 * smoothstep(8.0, 40.0, dist); if (z >= 0.99999) k = 0.0;
  vec3 b = w - uMan.xyz; if (length(b.xz) < 0.72 && b.y > 0.04 && b.y < 2.2) { float by = b.y / 0.042, bx = (atan(b.z, b.x) * 0.36 + b.y * 0.1) / 0.042, pb = clamp(length(vec2(dFdx(by), dFdy(by))), 0.01, 1.0); k = uMan.w * (0.12 + 0.95 * mix(lineAt(floor(-by) + 90.0, bx - floor(bx / 26.0) * 26.0, fract(by), 24.0, 3.0, clamp(pb * 0.7, 0.04, 0.4)).x, 0.4, smoothstep(0.4, 0.9, pb))) + 0.8 * brk; }
  /* him: nothing is written on him. He is black, with the light behind him along his edges; and of his face, once it has come round, one side */
  vec3 v = w - uHim.xyz, add = vec3(0.0); bool his = uHim.w > 0.0 && length(v.xz) < 1.25 && v.y > 0.05 && v.y < 3.4; k *= mix(1.0, smoothstep(uHim.w - 1.2, uHim.w, length(v.xz)), uShow.x);   /* and as he knows, what is written about him goes out */
  if (his) { vec2 one = 1.0 / vec2(textureSize(tDepth, 0)); float wide = max(1.0, 0.0028 / one.y), rim = 0.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; vec3 q = placeAt(vUv + vec2(cos(a), sin(a)) * wide * one); rim += step(0.5, distance(q, uEye) - dist); }
    vec3 m = normalize(cross(placeAt(vUv + vec2(one.x, 0.0) * wide) - w, placeAt(vUv + vec2(0.0, one.y) * wide) - w) + 1e-7); if (dot(m, uEye - w) < 0.0) m = -m;
    k *= 1.0 - uShow.x; add = uLight * smoothstep(0.1, 0.6, rim / 8.0) * 0.55 * uBack.w + vec3(0.5, 0.49, 0.47) * uShow.y * (1.0 - step(0.5, rim)) * smoothstep(uShow.z, uShow.z + 0.08, v.y) * smoothstep(0.05, 0.9, dot(m, normalize(vec3(0.85, 0.2, -0.45)))) * 0.8; }
  /* the ring of light he hangs before: on a plane of its own behind him, and hidden by whatever stands nearer than it */
  else if (uBack.w > 0.0) { vec3 d = w - uEye; float l = (uBack.z - uEye.z) / (abs(d.z) < 1e-4 ? 1e-4 : d.z); if (l > 0.0 && l < 1.0 || z >= 0.99999 && l > 0.0) { vec2 q = uEye.xy + d.xy * l - uBack.xy; float r = length(q), a = atan(q.y, q.x), R = 2.35 + 0.16 * (texture2D(noiseTex, vec2(a * 0.35, uTime * 0.05)).r - 0.5);
      float ray = texture2D(noiseTex, vec2(a * 1.1, uTime * 0.02 - r * 0.03)).g; float torn = smoothstep(0.2, 0.62, texture2D(noiseTex, vec2(a * 0.9 + uTime * 0.03, r * 0.35 - uTime * 0.04)).r); add = uLight * uBack.w * ((0.35 + 1.1 * torn) * exp(-abs(r - R) * mix(30.0, 13.0, torn)) + 0.5 * exp(-abs(r - R) * 1.7) * (0.25 + 1.3 * ray * ray) + 0.24 * smoothstep(R + 0.3, 0.0, r)); }
    add += uLight * uBack.w * 0.1 * exp(-0.35 * length(w - vec3(uBack.x, uHim.y, uBack.z))) * step(l, 9.0); }
  gl_FragColor = vec4(uLight * (k * in_ + 0.16 * edge * smoothstep(0.02, 0.3, uAt.w)) + add, max(in_, his ? 1.0 : 0.0));
}`;
let vision = null;
function lens() {
  if (vision) return vision; vision = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GLIMPSE, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    uniforms: { tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, noiseTex: U.noiseTex, uTime: U.uTime, uAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uEye: { value: new V3() }, uLight: { value: new V3(...GLOW.wind) }, uMan: { value: new THREE.Vector4() }, uHim: { value: new THREE.Vector4(0, 0, 0, 0) }, uBack: { value: new THREE.Vector4(0, 0, 0, 0) }, uShow: { value: new V3(1, 0, 9) }, uAll: { value: 0 } } });
  if (G.post) { const f = G.post.final.uniforms; vision.uniforms.tDepth = f.tDepth; vision.uniforms.uInvVP = f.uInvVP; } return vision;
}
const over = (post, camera) => { vision.uniforms.uEye.value.copy(camera.position); post.pass(vision, null); };

/* ---- what the gate gives, and what the world is from then on: a named change, whole, in one step */
export function grant(how, id = 'gaoth') {
  setGate(id, how); spawnFoes(true); /* (who walks a land that has gone bad) */ const gift = G.gateGives ? G.gateGives(id, how) : null; Save.write(); G.emit('save');   /* (written there and then, not in the half second a save waits: whoever closes the page on the first frame has it) */
  return gift;
}

/* ---- WHAT A GATE BRINGS TO IT (Session 3960; docs/design/the-seal.md). A kit is all that differs from gate to gate, and `Sealing.kits[zone]` is where one is put: the wind's is here, water's in
   world/ironhaven-rooms-waterseal.js. Whatever a kit turns, it puts back in `off`
     gate, at, seal, light     its row of GATES, where its seal stands, the seal (`makeSeal`, world/gateseal.js) and its colour
     cuts, land, lies          its views, the one of the land, and the region that is in
     tries                     what there is to try the power on: { build, on(yes), tick(dt), live }
     rest(how, m, t, dt)       the place when nothing is being done, `m` and `t` how far the two holds have got
     hall(o, t, mend, dt, out, last)   and through the moment; `out`: how far the lights have gone out
     moved, front, freed       what of its element goes through the air: at the hand, across the hall (`n(r)` is r a second), and as the wheel goes free
     seen(cut)                 told which view it is now; null, that it is over
     pitch                     how high or low the view looks as it is given back (0.08, a little down, if nothing is said)
     off()                     you have left, and nothing of it stays
     say                       its own sounds for three moments: hall, haul, free */
const WIND = {
  gate: GATES.gaoth, at: SEAL, seal: Seal, light: GLOW.wind, cuts: CUTS, land: LAND, lies: 'vale', tries: Vanes, say: { hall: 'seal_hall', haul: 'seal_haul', free: 'seal_free' }, eye: new V3(0, 0, -126),
  seen(cut) { G.seenFrom = cut === 'hall' ? this.eye : null; },
  off() { GLOW_U.uWake.value.set(-99, 1, 0, 0); HOLD.k = HOLD.bed = 1; HOLD.blow = HOLD.warm = 0; },
  rest(how, m, t) {
    const u = GLOW_U.uWake.value; if (how === 'mend') { u.set(-99, 1 - 0.7 * t, 1, 0); HOLD.warm = 1; HOLD.bed = 1 - 0.8 * t; } else if (how === 'take') { u.set(-99, 0.12 + 0.5 * m, 0, 0); HOLD.k = 0; HOLD.bed = 0.12 + 0.6 * m; HOLD.blow = 0.5 * m; } else { u.set(-99, 1 - 0.6 * t, 0, 0); HOLD.bed = Math.max(0.05, 1 - 0.95 * t); HOLD.k = 1 - t; HOLD.blow = 0.9 * m; }
  },
  hall(o, t, mend, dt, out, LAST) {
    const u = GLOW_U.uWake.value, fr = front(t), end = ramp(t, SPLITS + 1.2, SPLITS + 4.6), on = ramp(t, FRONT - 0.05, FRONT + 0.1); u.set(fr, 1 - out, mend ? 1 * ramp(t, 11, 13) : ramp(t, 11, 13) * (1 - end), on * (1 - ramp(t, 12, 14)));
    /* taken, nothing is lit by it: the light the hall has is hauled in from its far end to where you stand, and it is dark behind */
    const stam = 0.55 + 0.45 * Math.sin(t * 23) * Math.sin(t * 7.3), haul = jerk((t - FRONT) / 4.2, 7); if (!mend) { if (t < FRONT) u.set(-99, 1 - 0.7 * out * stam, 0, 0); else if (t < 13.2) u.set(lerp(262, 4, haul), 0.03, 0, 1.4); else u.set(-99, 0.05, 0, 0); }
    HOLD.k = 0; HOLD.warm = mend ? ramp(t, SPLITS + 1, LAST) : 0; HOLD.bed = t < FRONT ? 1 - out : t < 13.2 ? ramp(t, FRONT, FRONT + 0.3) : t < SPLITS ? 0 : mend ? ramp(t, SPLITS + 0.3, SPLITS + 1.4) : 0.5 * (1 - end); HOLD.blow = 1.7 * ramp(t, FRONT, FRONT + 0.5) * (1 - ramp(t, 12.6, 13.2)) + (mend ? 1.6 * ramp(t, SPLITS + 0.6, SPLITS + 1.6) * (1 - ramp(t, 23.5, LAST)) : 0);
  },
  moved(t, mend, out, LAST) { U.uPull.value.set(0, SEAL.z, 26, t < 4 ? 0 : t < 8.6 ? 1.6 * ramp(t, 4.4, 6) : mend && t > SPLITS + 0.8 ? -2.0 * (1 - ramp(t, 22, LAST)) : 0); U.uWind.value.set(0, 1, t < FRONT ? 1 - 0.95 * out : mend && t > SPLITS + 0.8 ? 3.4 * (1 - 0.6 * ramp(t, 23, LAST)) : t < 13.2 ? (mend ? 2.5 : 1.2) : 0.1); },
  front(t, mend, n, F) { if (t > FRONT && t < 13.2) { const f = front(t); for (let i = mend ? n(1100) : 0; i--;) { const a = rnd(1.1), z = SEAL.z + 2.6 + Math.cos(a) * f, x = Math.sin(a) * f; if (z < -196 || Math.abs(x) > 68) continue; F.soft.emit(x, -30 + Math.random() * 60, z, Math.sin(a) * 26, rnd(2), Math.cos(a) * 26, 1.1, 0.3 + Math.random() * 0.4, 0.86, 0.9, 0.95, 0.4, 0, 0.3); } } },
  freed(t, n, F, L) { for (let i = n(420 * ramp(t, SPLITS + 0.8, SPLITS + 1.6)); i--;) { const x = rnd(7), y = Math.random() * 20; F.soft.emit(x, y, SEAL.z + 1 + Math.random() * 6, rnd(2), rnd(1), 14 + Math.random() * 12, 1.3, 0.05 + Math.random() * 0.06, 0.9, 0.93, 0.97, 0.5, 0, 0.2); if (i % 2) F.glow.emit(x, y, SEAL.z + 2, rnd(1.5), rnd(1), 16, 1.2, 0.05, L[0], L[1], L[2], 1, 0, 0.2); } },
};
let K = WIND;   /* the gate one is at */

export const Sealing = {
  kits: { gate: WIND }, get gate() { return K.gate; }, scene: null, hold: null, k: 0, was: null, ui: null, him: null, readyFor: false, given: null, heard: false, music: false,
  state() { return gateOf(this.gate.id); },
  /* what can be begun, as things stand: [which of the two, its key, its words] */
  offers() { if (Stranger.here(this.gate.id)) return []; const h = this.state(); return [h !== 'mend' && ['mend', 'interact', h === 'take' ? WORDS.back : WORDS.mend], h !== 'take' && ['take', 'spell', h === 'mend' ? WORDS.after : WORDS.take]].filter(Boolean); },
  here() { const p = G.player; return Math.hypot(p.pos.x - K.at.x, p.pos.z - (K.at.z + 1.3)) < 2.3 && p.pos.z > K.at.z && p.pos.y < K.at.floor + 1.6; },

  update(dt) {
    const p = G.player, Q = G.started && p ? this.kits[G.elsewhere || G.zone] : null; if (this.was && Q !== K) { this.was = null; this.end(true); Stranger.away(); K.seal.on(false); K.tries.on(false); this.show([]); K.off(); this.heard = this.readyFor = false; } if (!Q) return; K = Q;
    if (this.was !== S.w) { if (this.was) this.end(true); this.was = S.w; Stranger.away(); K.seal.build(); K.tries.build(); K.seal.on(true); K.tries.on(true); lens(); if (vision) vision.uniforms.uLight.value.set(...K.light); this.k = 0; this.given = null; K.seal.s.reset = true; this.settle(1e3); K.seal.s.reset = false; }
    const A = G.sealAsked; if (A) { G.sealAsked = null; if (A.w === S.w) { this.ready(); this.begin(A.how); } }   /* a link that opens on the moment itself */
    const d = Math.hypot(p.pos.x - K.at.x, p.pos.z - K.at.z); K.seal.s.near = ramp(-d, -16, -3); if (d < 60 && !this.heard) this.heard = !!readyPiece(this.gate.element, ['great', 'taken']);   /* the piece it is all heard to, fetched as you come (asked again until there is a sound to ask) */
    if (d < 60 && !this.him) (this.ahead = this.ahead || varekAhead()).next();   /* (he takes a third of a second to make: a piece of him a frame as you come, and he is whole long before `ready` asks; Session 3995) */
    if (d < 26 && !this.readyFor) this.ready();
    if (this.scene) { K.tries.live = this.scene.t > SPLITS + 0.8; this.play(dt); } else { this.settle(dt); Stranger.update(dt, this.gate.id); this.choose(dt, d); this.power(dt); }
    K.seal.tick(dt); K.tries.tick(dt);
  },
  /* its shaders and the body in the glimpse, made as you come up to it, so that the moment waits for nothing */
  ready() {
    this.readyFor = true; lens(); say('stone_near', G.player.pos);
    if (!this.him) { const v = (this.him = buildVarek({ pose: 'stand' })); v.root.visible = false; G.scene.add(v.root); }
    if (G.post && !G.noDraw) { const r = G.renderer, had = r.getRenderTarget(), q = new THREE.Mesh(G.post.quad.geometry, vision); r.setRenderTarget(null); r.compile({ traverse: (fn) => fn(q), traverseVisible() {} }, G.post.cam, G.post.qscene); r.setRenderTarget(had); }
  },
  /* the seal and the hall as they are when nothing is being done: shut; mended, awake and turning; or taken, and dark */
  settle(dt) {
    const s = K.seal.s, how = this.state(), to = (a, b, k = 1.6) => a + (b - a) * (1 - Math.exp(-k * dt)), h = this.hold, m = h && h.how === 'mend' ? this.k : 0, t = h && h.how === 'take' ? this.k : 0;
    s.free = to(s.free, how === 'mend' ? 1 - 0.7 * t : 0); s.pull = to(s.pull, how === 'take' ? 1 - 0.35 * m : 0.42 * t, how === 'take' ? 1.6 : 8); s.sag = to(s.sag || 0, how === 'take' ? 1 - 0.5 * m : 0); s.out = to(s.out, 0.46 * m, 9); s.broke = how === 'mend' ? 9 : -1; s.lit = to(s.lit, 0, 2.5); s.calm = to(s.calm, 0, 3); s.mend = how === 'mend' ? 0 : m; s.take = t;
    K.rest(how, m, t, dt);
    if (t > 0) U.uCorrupt.value = Math.max(U.uCorrupt.value, 0.85 * t); else if (m > 0) U.uCorrupt.value *= 1 - 0.7 * m;   /* the colour goes under the one hand, and comes back under the other */
    if (h) { const [x, z] = [0, K.at.z]; if (m > 0) { U.uPull.value.set(x, z, 14, -0.9 * m); U.uWind.value.set(0, 1, 0.6 + 2.2 * m); } else U.uPull.value.set(x, z, 12, 0.5 * t); this.held3913 = true; } else if (this.held3913) { this.held3913 = false; U.uPull.value.w = 0; }
  },
  /* the two keys, at the seal */
  choose(dt, d) {
    const p = G.player, free = !p.dead && !p.down && G.control && !G.paused && !G.talking && !G.panelOpen && !G.cinematic && p.grounded && (p.mode === 'move' || this.hold), near = free && this.here(), O = near && this.gate.down() ? this.offers() : []; if (near && !this.gate.down() && Input.pressed('interact')) { Input.clear('interact'); G.emit('note', WORDS.barred); say('deny'); }
    if (this.hold && (!O.length || !Input.down(this.hold.key))) this.loose();
    if (!this.hold && this.k <= 0.02) for (const [how, key] of O) if (Input.pressed(key)) { Input.clear(key); this.hold = { how, key, t: 0, beat: 0, x: p.pos.x, z: p.pos.z }; p.armed = false; p.keepOut = false; p.target = null; p.act = null; p.pose = this.pose = (P) => this.hands(P); say(how === 'mend' ? 'seal_grip' : 'seal_palm', p.pos); break; }
    const h = this.hold; if (h) {
      h.t += dt; this.k = clamp(h.t / HOLDS); p.rapt = true; p.vel.x = p.vel.z = 0; p.upT = Math.max(p.upT, G.t + 0.3); const [x, z] = stand(h.how), e = Math.min(1, dt * 7); p.pos.x += (x - p.pos.x) * e; p.pos.z += (z - p.pos.z) * e; p.yaw += Math.atan2(Math.sin(-p.yaw), Math.cos(-p.yaw)) * Math.min(1, dt * 9);
      if (h.t > h.beat) { h.beat += 0.42; const n = h.n = (h.n || 0) + 1; if (h.how === 'mend') { say('seal_draw', p.pos, 0.4); say('seal_ease' + (n - 1) % 6, p.pos, 0.6 + 0.4 * this.k); } else { say('seal_pull', p.pos, 0.5 + 0.5 * this.k); if (n % 2) say('seal_cry', p.pos, 0.45 + 0.55 * this.k); G.cam.shake(0.05 + 0.12 * this.k); } } if (G.cam) G.cam.closer = -0.8 * ramp(this.k, 0, 0.6);   /* the view draws back, never turned: more of the seal is in it */ this.dust(dt, h.how, this.k);
      if (this.k >= 1) { const how = h.how; this.hold = null; this.begin(how); return; }
    } else if (this.k > 0) this.k = Math.max(0, this.k - dt * 1.8);
    this.show(O.map(([how, key, [label, sub]]) => ({ key, label, sub, bad: how === 'take', k: h && h.how === how ? this.k : 0, off: h && h.how !== how })));
  },
  loose() { const p = G.player; if (this.hold && this.hold.how === 'take') Stranger.loosed = this.gate.id; this.hold = null; p.rapt = false; if (p.pose === this.pose) p.pose = null; if (G.cam) G.cam.closer = 0; if (this.k > 0.1) say('seal_back', p.pos, this.k); },
  /* the hands. `mend`: both to the wedge's foot, and the body's weight on it as it comes down. `take`: a palm to the stone, and then the arm drawn back with what it has hold of */
  hands(P) {
    const sc = this.scene, h = sc || this.hold; if (!h) return; const t = sc ? sc.t : 0, k = sc ? 1 : ramp(h.t, 0, 0.4), w = sc ? 1 : this.k, home = sc ? ramp(t, SPLITS + 0.1, SPLITS + 0.2) : 0; 
    if (home > 0.5) { const Y = yoursOf(sc.how), Z = lastOf(sc.how), up = ramp(t, Y + 0.2, Y + 1.4), end = 1 - ramp(t, Z - 0.1, Z + 0.4); P.rw = 0.95 * end; P.rh.set(lerp(0.3, 0.27, up), lerp(0.95, 1.2, up), lerp(-0.12, -0.44, up)); P.rd.set(0.1, 0.9, -0.3); P.lw = 0.6 * end; P.lh.set(-0.27, 0.92, -0.08); P.head = lerp(0.04, -0.2, up) * end; P.lean = -0.03; return; }
    if (h.how === 'mend') { const y = 1.38 - 0.3 * w; P.rw = P.lw = k; P.rh.set(0.33, y, -0.5); P.lh.set(-0.33, y, -0.5); P.rd.set(-0.5, 0.2, -0.8); P.crouch = 0.24 * w * k; P.lean = lerp(0.12, -0.2, w) * k; P.head = (sc ? 0.42 * ramp(t, 4, 5) : 0.1 - 0.1 * w) * k; }
    else { P.rw = k; P.rd.set(0, 0.8, -0.6); P.rh.set(0.12 + 0.06 * w, 1.42, lerp(-0.52, -0.4, w * (sc ? 1 : 0.5))); P.lw = 0.45 * k; P.lh.set(-0.27, 1.0, -0.16); P.lean = lerp(0.14, 0.02, w) * k; P.head = (sc ? 0.42 * ramp(t, 4, 5) : 0.08) * k; }
  },
  dust(dt, how, k) {
    const F = G.fx; if (!F || dt <= 0) return; const L = K.light;
    if (how === 'mend') for (let i = Math.round(dt * 90 * k + Math.random() * 0.5); i-- > 0;) { const y = 1.5 + Math.random() * 7; F.soft.emit(rnd(0.3), y, K.at.z + 0.7, rnd(0.6), -0.4, 0.4 + Math.random() * 1.8 * k, 1.1, 0.07 + Math.random() * 0.06, 0.5, 0.49, 0.47, 0.4, 1.6, 0.6); if (Math.random() < 0.4) F.glow.emit(rnd(0.3), y, K.at.z + 0.7, rnd(0.8), 0.4, 1 + 3 * k, 0.8, 0.035, L[0], L[1], L[2], 1, 0, 0.5); }
    else { G.player.anim.hand(1, HAND); for (let i = Math.round(dt * 150 * k + Math.random() * 0.5); i-- > 0;) { const l = 0.5 + Math.random() * 0.4, x = rnd(0.9), y = 2.6 + Math.random() * 4, z = K.at.z + 0.62; F.glow.emit(x, y, z, (HAND.x - x) / l, (HAND.y - y) / l, (HAND.z - z) / l, l, 0.045, L[0] * 1.3, L[1] * 1.3, L[2] * 1.3, 1, 0, 0); } }
  },

  // ---- the moment
  begin(how, quiet) {
    const p = G.player, was = this.state(); this.scene = { how, t: 0, was, cor: U.uCorrupt.value, from: { free: K.seal.s.free, pull: K.seal.s.pull, sag: K.seal.s.sag || 0, out: K.seal.s.out }, cut: null, marks: new Set() }; if (G.gatecast) G.gatecast.end(); this.given = null; this.due = !was; this.scene.gift = grant(how, this.gate.id); this.told = false;
    this.k = 0; G.cinematic = true; G.control = false; p.rapt = true; p.armed = false; p.target = null; p.act = null; p.block = false; p.mode = 'move'; p.vel.set(0, 0, 0); p.pose = this.pose = (P) => this.hands(P); [p.pos.x, p.pos.z] = stand(how); p.yaw = 0; p.pos.y = Math.max(p.pos.y, K.at.floor);
    if (G.cam) G.cam.closer = 0; G.prompt = null; G.music = 'none'; this.music = true; lens(); if (!this.readyFor) this.ready(); Input.release && Input.release(); this.show([]); if (!quiet) say('seal_first', p.pos); return this.scene;
  },
  play(dt) {
    const o = this.scene, p = G.player, s = K.seal.s, was = o.t, mend = o.how === 'mend'; o.t += dt; const t = o.t, at = (x, fn) => { if (was < x && t >= x && !o.marks.has(x)) { o.marks.add(x); fn(); } }; p.upT = Math.max(p.upT, G.t + 1.5); p.vel.x = p.vel.z = 0; p.rapt = true;
    if (p.dead) { this.end(true); return; }
    /* the view */
    const V = K.cuts[o.how], LAST = lastOf(o.how), Y = yoursOf(o.how); let i = 0; while (i < V.length - 1 && t >= V[i].to) i++; const C = V[i], t0 = i ? V[i - 1].to : 0, k = clamp((t - t0) / (C.to - t0)), [a, b, f] = C.at(k, o, t); if (G.cam) { if (!G.cam.cut) G.cam.frame(_a, _b, f, 0); G.cam.cut.pos.set(...a); G.cam.cut.at.set(...b); G.cam.cut.fov = f; G.cam.cutK = 1; }
    if (o.cut !== C.id) { if (C.id === 'answer') { p.pos.x = 0; p.pos.z = K.at.z + 4.1; p.yaw = PI; } if (C.id === 'yours') { o.cut = C.id; feel(p, mend ? 'calm' : 'pain', mend ? 6 : 2.0); if (!mend) p.mood = 'afraid'; }
      this.outside(C.zone || null); o.cut = C.id; if (K.seen) K.seen(C.id); }
    /* the hall: every light goes out; one front of wind crosses it, and all that is written is lit behind it; then, mended, it stays, or taken, it goes back into the dark */
    const out = ramp(t, 0.8, 3.2); K.hall(o, t, mend, dt, out, LAST);
    G.corruptHeld = mend && t < FRONT ? o.cor : undefined; if (!mend) U.uCorrupt.value = C.id === 'land' ? ramp(t, t0 + 0.7, C.to - 0.5) : lerp(o.cor, 0.95, ramp(t, 0, 3));   /* taken, the colour goes from the first moment; and outside it is seen to go */
    /* the seal: shut and going dark; every ring's light in to the heart, down the spine and into you; then what you did */
    const F = o.from; s.calm = out * (1 - ramp(t, 4.4, 5.4)); s.mend = 0; s.take = mend || t > SPLITS + 3.4 ? 0 : t < FRONT ? 0.9 : 0.35; s.lit = (mend ? 1 : 0.3) * 0.9 * ramp(t, 4.6, 7.6) * (1 - ramp(t, 8.2, 9.2)) + (mend ? 1.1 * ramp(t, SPLITS + 0.9, SPLITS + 1.8) * (1 - ramp(t, 22.5, 25)) : 0);
    s.pull = t < 4.2 ? F.pull * (1 - ramp(t, 2, 4)) : t < SPLITS ? 0 : mend ? 0 : ramp(t, SPLITS + 0.4, 23.6); s.sag = t < SPLITS ? F.sag : mend ? F.sag * (1 - ramp(t, SPLITS, SPLITS + 1)) : lerp(F.sag, 1, ramp(t, SPLITS + 1, 23.4));
    if (!mend) { s.calm *= 0.4; s.pull = t < 4.2 ? Math.max(F.pull * (1 - ramp(t, 2, 4)), 0) : t < SPLITS ? 0.55 * jerk((t - 4.4) / 4, 5) : lerp(0.55, 1, jerk((t - SPLITS - 0.3) / 3.2, 5)); s.sag = lerp(F.sag, 1, ramp(t, SPLITS + 0.8, 21.8)); }
    if (o.was === 'mend') { s.free = mend ? 1 : 1 - ramp(t, SPLITS + 0.4, 21.5); s.broke = mend ? 9 : t < SPLITS ? 9 : -1; s.out = 0; } else { s.free = mend ? ramp(t, SPLITS + 1.0, SPLITS + 2.6) : 0; s.broke = mend && t > SPLITS + 0.5 ? t - SPLITS - 0.5 : -1; s.out = F.out * (mend ? 1 : 1 - ramp(t, 0, 0.8)); }
    /* what is seen as you touch it: a little, about the hand; and then all of it */
    const v = vision.uniforms, near = 1.25 * ramp(t, 0.9, 3.0) * (1 - ramp(t, 3.5, 4.0)), all = t >= 13.2 && t < SPLITS; if (i === 0) p.anim.hand(1, HAND); v.uAt.value.set(HAND.x, HAND.y, HAND.z, all ? 0.5 + 420 * ramp(t, 13.2, 14.4) ** 2 : near); v.uAll.value = all ? ramp(t, 13.6, 14.4) : 0; v.uMan.value.set(p.pos.x, p.pos.y, p.pos.z, 1);
    const see = all || (near > 0.02 && i === 0); if (G.post) { if (see) G.post.over = over; else if (G.post.over === over) G.post.over = null; G.post.flash = (t > FRONT ? (mend ? 0.7 : 0.2) * Math.exp(-(t - FRONT) * 3) : 0) + (t > SPLITS ? 0.9 * Math.exp(-(t - SPLITS) * 4) : 0) + (all ? 0.5 * Math.exp(-(t - 13.2) * 5) : 0); }
    /* and the one who is not written: his back to you, until he knows; then all of him comes round, and his face last. Two chords, hung on what is seen of him and on no clock */
    const H = this.him; v.uHim.value.w = v.uBack.value.w = 0; v.uShow.value.set(1, 0, 9); if (H) { const on = all && t >= HE.comes; this.seeHim(on);
      if (on) { const x = 0.35, z = K.at.z + 11, y = K.at.foot ?? K.at.floor - 0.42, turn = ramp(t, HE.turns, HE.turns + 1.5), light = ramp(t, HE.comes, HE.comes + 0.9);
        v.uHim.value.set(x, y, z, 0.01 + 5.2 * ramp(t, HE.turns + 0.3, 18.1)); v.uBack.value.set(x - 0.15, y + 2.3, z + 2.2, light); v.uShow.value.set(ramp(t, HE.comes, HE.comes + 0.5), ramp(t, HE.turns + 0.9, HE.turns + 1.7), v.uShow.value.z);
        H.anim.update(Math.min(dt, 0.05), { x, y: y + HE.over + 0.03 * Math.sin(t * 1.1), z, yaw: PI + 0.25 + turn * 2.35, vx: 0, vz: 0, look: t > HE.turns + 0.75 ? _a.set(...a) : _a.set(x - 1.5, y + 2.2, z + 12) }); H.root.updateMatrixWorld(true); v.uShow.value.z = H.bones.head.getWorldPosition(_b).y - y;   /* (where his chin is: the light on his face is on nothing under it) */
        if (!o.marks.has('he')) { o.marks.add('he'); say('varek_there', p.pos); G.sound && G.sound.dip && G.sound.dip(0.85, 3); } if (turn > 0.6 && !o.marks.has('turned')) { o.marks.add('turned'); say('varek_turns', p.pos); } } }
    /* the wind, in what it moves */
    if (K.moved) K.moved(t, mend, out, LAST);
    /* the land it will be shown is laid ready as he turns round, a few pieces a frame: else its first moment is of hills still being made */
    if (!mend && t > 13.6 && t < 22 && G.region === K.lies) { o.eye = o.eye || { position: new V3(...K.land.at(0)[0]) }; G.terrain.update(o.eye); }
    this.air(dt, o, t, mend);
    at(0.7, () => say('seal_still', p.pos)); at(4.0, () => say(mend ? 'seal_gather' : 'seal_torn', p.pos)); if (!mend) for (const [x, v] of [[0.35, 0.8], [2.2, 0.5], [5.2, 0.6], [7.0, 0.8], [SPLITS + 0.9, 1]]) at(x, () => { say('seal_cry', p.pos, v); G.cam.shake(0.25 * v); }); at(FRONT, () => { say(mend ? K.say.hall : K.say.haul, p.pos); G.cam.shake(0.5); }); at(13.2, () => say('seal_glimpse', p.pos)); at(SPLITS + 0.5, () => { say(mend ? K.say.free : 'seal_dead', p.pos); G.cam.shake(mend ? 0.6 : 0.35); }); at(Y + 0.1, () => say(mend ? 'seal_yours' : 'seal_yours_dark', p.pos));
    if (mend) for (let n = 0; n < 4; n++) at(SPLITS + 1.5 + n * 0.42, () => { say('seal_bar', p.pos, 0.6 + 0.1 * n); G.cam.shake(0.12); }); else for (let n = 0; n < 4; n++) at(SPLITS + 1.1 + n * 0.9, () => say('seal_ring_out', p.pos, 1 - 0.12 * n)); if (!mend) at(22.2, () => say('seal_land', p.pos));
    if (t >= LAST) this.end();
  },
  air(dt, o, t, mend) {
    const F = G.fx, p = G.player; if (!F || dt <= 0) return; const L = K.light, n = (r) => Math.floor(r * dt + Math.random());
    if (t > 0.9 && t < 4) { p.anim.hand(1, HAND); for (let i = n(60); i--;) F.glow.emit(HAND.x + rnd(0.5), HAND.y + rnd(0.5), HAND.z + rnd(0.3), rnd(0.1), 0.15, rnd(0.1), 1.2, 0.018, L[0], L[1], L[2], 1, 0, 0.5); }
    /* the light in from the rings to the heart, and down */
    const tug = mend ? 1 : 2.4 * (Math.sin(t * 7.8) > 0.35);   /* taken, it comes in handfuls */
    if (t > 4.4 && t < 8.2) { for (let i = n(300 * tug); i--;) { const a = Math.random() * 6.283, r = 3 + Math.random() * 8, l = 0.9; F.glow.emit(Math.cos(a) * r, K.at.heart + Math.sin(a) * r, K.at.z + 1, -Math.cos(a) * r / l - Math.sin(a) * 2.4, -Math.sin(a) * r / l + Math.cos(a) * 2.4, 0, l, 0.07, L[0] * 1.4, L[1] * 1.4, L[2] * 1.4, 1, 0, 0); } if (t > 5.4) for (let i = n(220 * tug); i--;) { const l = 0.8, y = 4 + Math.random() * 11; F.glow.emit(rnd(0.3), y, K.at.z + 0.7, rnd(0.1), (p.pos.y + 1.2 - y) / l, (p.pos.z - K.at.z - 0.7) / l, l, 0.075, L[0] * 1.6, L[1] * 1.6, L[2] * 1.6, 1, 0, 0); } }
    /* the front over the hall's floor and up its air */
    K.front(t, mend, n, F, L);
    if (t > SPLITS && t < (mend ? 24 : 22)) { if (mend) K.freed(t, n, F, L);
      else { for (let i = n(260 * tug * (1 - ramp(t, 21, 21.8))); i--;) { const a = Math.random() * 6.283, r = 2 + Math.random() * 5, l = 1.1, x = Math.cos(a) * r, y = K.at.heart + Math.sin(a) * r; F.glow.emit(x, y, K.at.z + 0.8, -x / l, (1.4 - y) / l, (p.pos.z - K.at.z - 0.8) / l, l, 0.07, L[0] * 1.5, L[1] * 1.5, L[2] * 1.5, 1, 0, 0); } for (let i = n(60); i--;) F.soft.emit(rnd(7), 8 + Math.random() * 14, K.at.z + 0.5, rnd(0.2), -1.5, rnd(0.2), 3, 0.06, 0.4, 0.39, 0.4, 0.5, 2.4, 0.3); } }
    const Y = yoursOf(o.how); if (t > Y) { p.anim.hand(1, HAND); const k = ramp(t, Y + 0.2, Y + 1.2); for (let i = n(150 * k); i--;) { const a = Math.random() * 6.283, r = 0.05 + 0.16 * Math.random(); F.glow.emit(HAND.x + Math.cos(a) * r, HAND.y + 0.05 + Math.random() * 0.25, HAND.z + Math.sin(a) * r, -Math.sin(a) * 1.4, 0.35, Math.cos(a) * 1.4, 0.45, 0.026, L[0] * 1.4, L[1] * 1.4, L[2] * 1.4, 1, 0, 0.2); } }
  },
  /* the dark figure, and the ragged edge of what he wears, which hangs in the scene by itself (`rags`, actors/varek.js) and would be left in the air without him */
  seeHim(yes) { const v = this.him; if (!v) return; v.root.visible = yes; if (!yes && v.anim.rags) v.anim.rags.mesh.visible = false; },
  /* the land outside, shown for a few seconds while you stand where you stand: what is drawn changes, and where anybody is does not. A save made meanwhile is made of the gate (`G.elsewhere`) */
  outside(to) { if (to ? G.zone === to : !G.elsewhere) return; if (to) { G.elsewhere = G.elsewhere || G.zone; drawZone(to); } else { const z = G.elsewhere; G.elsewhere = null; drawZone(z); if (G.hud) G.hud.lastPlace = ''; } if (G.cam) G.cam.update(1e-5, G.player); },
  /* over, or cut short: the view and the player given back, and nothing left on */
  end(short) {
    const o = this.scene, p = G.player; if (this.hold) this.loose(); this.seeHim(false); if (G.post && G.post.over === over) G.post.over = null; if (this.music) { this.music = false; if (G.music === 'none') G.music = null; } if (!o) return; this.outside(null); if (p) { p.mood = null; }
    this.scene = null; if (K.seen) K.seen(null); G.corruptHeld = undefined; if (G.post) G.post.flash = 0; U.uPull.value.w = 0; G.cinematic = false; G.control = true; if (p) { p.rapt = false; if (p.pose === this.pose) p.pose = null; } this.show([]); Input.clear && Input.clear('interact');
    const s = K.seal.s; s.broke = o.how === 'mend' ? 9 : -1; s.free = o.how === 'mend' ? 1 : 0; s.pull = o.how === 'take' ? 1 : 0; s.sag = o.how === 'take' ? 1 : 0; s.out = 0; s.calm = s.mend = s.take = 0;
    if (short) { hushPiece(0.6); if (G.cam && G.cam.cut) G.cam.release(); return; } p.pos.x = 0; p.pos.z = K.at.z + 4.1; p.yaw = PI; if (G.cam) { G.cam.yaw = PI; G.cam.pitch = K.pitch ?? 0.08; G.cam.release(1.1); } this.given = o.gift; if (o.how === 'take') feel(p, 'pain', 1.5); G.emit('save');
  },

  // ---- the first use of it: its key and its name on the screen until it is cast, for the one who has just been given it. The hung rings are what there is to try it on (world/gatevanes.js)
  power() {
    const p = G.player; K.tries.live = !!this.state(); if (Stranger.here(this.gate.id)) { this.show([]); return; }   /* not while he is there */
    if (this.due || this.gate.owed()) { this.due = false; this.gate.pay(); } if (this.given && !this.told) { this.told = true; G.emit('note', this.given.name + '. ' + this.given.line); }
    const busy = this.hold || G.paused || !G.control || p.dead || G.panelOpen || G.talking || this.here();
    if (this.given && !busy) this.show([{ key: 'spell', label: this.given.name, k: 0, tap: true }]); else if (!this.here() && !this.hold) this.show([]);
  },

  /* ---- what is written on the screen: a key and a few words, one row for each thing that can be done, and a line under it that fills while it is held */
  show(rows) {
    const pad = Input.pad, K = { interact: pad ? 'X' : 'E', spell: pad ? 'LT' : 'F' }, key = rows.map((r) => K[r.key] + r.label + (r.off ? '-' : '')).join('|'); if (!this.ui) { if (!rows.length) return; const root = G.hud && G.hud.root && G.hud.root.parentNode; if (!root) return; this.ui = document.createElement('div'); this.ui.className = 'sealrows'; root.appendChild(this.ui); }
    if (this.said !== key) { this.said = key; this.ui.innerHTML = ''; for (const r of rows) { const e = document.createElement('div'); e.className = 'prompt on held'; e.style.cssText = `position:relative;left:auto;bottom:auto;transform:none;transition:none;opacity:${r.off ? 0.25 : 1}`; const b = document.createElement('b'); b.textContent = K[r.key]; const w = document.createElement('span'); w.textContent = (!r.tap ? 'Hold  ·  ' : '') + r.label; e.append(b, w); if (r.sub) { const q = document.createElement('small'); q.textContent = r.sub; q.style.cssText = `display:block;margin-top:.35em;font-size:.84em;opacity:.85;color:${r.bad ? '#e2a08c' : '#cfe0c0'}`; w.appendChild(q); e.style.display = 'flex'; e.style.alignItems = 'flex-start'; } this.ui.appendChild(e); } this.ui.style.cssText = `position:absolute;left:0;right:0;bottom:${this.scene ? 6 : 15}%;display:${rows.length ? 'flex' : 'none'};justify-content:center;gap:26px;pointer-events:none;z-index:4`; }
    rows.forEach((r, i) => { const e = this.ui.children[i]; if (e) e.style.setProperty('--held', (100 * r.k).toFixed(1) + '%'); });
  },
};
G.Sealing = Sealing; G.on('gatecast', () => { Sealing.given = null; });
/* what a touch shows, lent to him as he goes: the place about him in its writing, and he with nothing written on him (game/gatetalk.js) */
Stranger.lens = (x, y, z, wide) => {
  if (!vision || !G.post) return; if (!(wide > 0.05)) { if (G.post.over === over) G.post.over = null; return; }
  const v = vision.uniforms, p = G.player; v.uAt.value.set(x, y + 1.2, z, wide); v.uAll.value = 0; v.uMan.value.set(p.pos.x, p.pos.y, p.pos.z, 0.6); v.uHim.value.set(x, y, z, 1.3); v.uBack.value.w = 0; v.uShow.value.set(1, 0, 9); G.post.over = over;
};
