/* global THREE */
/* The Vault of the Tide, its last piece (Session 3656; docs/regions/ironhaven-dungeons.md, rooms 10 to 12, and what swims in the
   water): THE GREAT BELL, THE DEEP, THE WAY HOME. This file is the row, and the last pool's water; beside it
     ironhaven-vault-basin.js    the deep's stone, its stair, the carving and the ice before it
     ironhaven-vault-hunter.js   what swims in the hall, and lies on the bottom: the creature of ice, its two lives
     ironhaven-vault-home.js     the tide takes you home

   THE LAST POOL'S WATER is the hall's until the great bell has been struck, once and for good (the world's flag `vault_deep`). From
   then on, when the hall is empty the pool goes too: its top falls to a hand over the stone in `RUN` seconds after the hall's is out,
   and as the hall's comes back it is filled first, from below, and the two meet at the floor. It is read off the bell's clock as the
   hall's is (`deepY`), so nothing about it can be left half way by a save or a death. One thing is kept: how high it stood as the
   water was called back (`S.w.tide.deep`), for that may be before it had all gone. */
import { G, say } from '../game/ctx.js';
import { S, setFlag, flag, give, count } from '../game/state.js';
import { T, curve } from './ironhaven-vault-plan.js';
import * as PLAN from './ironhaven-vault-plan.js';
import { ID, level, since, isIn } from './ironhaven-vault-tide.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { WATER_U } from './ironhaven-vault-water.js';
import { basin, spot, AT, DEEP_U, iceShut, showIce, ICE_U } from './ironhaven-vault-basin.js';
import { hunter, boss, slain, calmDown, BOSS, LAIR, SEEN, HER, h } from './ironhaven-vault-hunter.js';
import { homeward, pull, home } from './ironhaven-vault-home.js';
import { iceGone } from './ironhaven-greatgate-wake.js';
import { RELIEF_U, relieved } from './ironhaven-vault-relief.js';
import { YARD } from '../actors/ice.js';
import { clamp, damp, lerp } from '../core/util.js';

const D = T.deep, TAU = Math.PI * 2, RUN = 14, FROM = T.SECS - 1, MEET = 8, LOW = D.y + 0.045, ease = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const inside = (x, z, r = D.r) => (x - D.x) ** 2 + (z - D.z) ** 2 < r * r || PLAN.inHeart(x, z);
export function deepY() {
  const L = level(), t = since(); if (!flag('vault_deep')) return L;
  if (!isIn()) return t < FROM ? L : Math.min(L, lerp(curve(FROM, false), LOW, ease((t - FROM) / RUN)));
  if (t >= MEET) return L; const from = S.w.tide && Number.isFinite(S.w.tide.deep) ? S.w.tide.deep : LOW; return Math.min(L, lerp(from, curve(MEET, true), ease(t / MEET)));
}
const bare = () => deepY() < LOW + 0.03;
let last = T.OUT; G.on('tide', (into) => { if (into && S.w.tide) S.w.tide.deep = last; });

/* the pool's own round of water, of the sheet's stuff but with its own height; the hall's sheet is cut out over it while they differ */
let pool = null; const U = { uTide: { value: T.OUT }, uMove: { value: 0 }, uWhirl: { value: [0, 1, 2].map(() => new THREE.Vector4(D.x, D.z, 9, 0)) }, uHole: { value: 0 }, uSeen: SEEN, uHer: HER, uBoss: DEEP_U.uBoss, uShown: ICE_U.shown };
function swap(s, a, b) { if (!s.includes(a)) throw new Error('the vault’s water has changed: ' + a.slice(0, 40)); return s.replace(a, () => b); }
function water(k) {
  const sheet = k.group.getObjectByName('vault:water'), m = sheet.material, main = 'void main(){\n  vec2 xz = vW.xz;', end = 'gl_FragColor = vec4(applyFog(col, vW), al);';
  /* over the creature the water lets a little more be seen than it does elsewhere */
  const seen = 'if (uSeen.w > 0.01 && up > 0.0) { vec3 A = uSeen.xyz - vW; float s = max(dot(A, -V), 0.0), m = length((A + V * s) * vec3(1.0, 1.25, 1.0)); al = min(al, 1.0 - 0.72 * uSeen.w * exp(-m * m / 9.0) * exp(-s * 0.05)); } ';
  const F = swap(m.fragmentShader, end, seen + end);
  m.fragmentShader = swap('uniform float uHole; uniform vec4 uSeen;\n' + F, main, main + ` if (uHole > 0.5 && vOwn <= 0.0 && distance(xz, vec2(${D.x.toFixed(1)}, ${D.z.toFixed(1)})) < ${(D.r + 0.02).toFixed(2)}) discard; if (uHole > 0.5 && vOwn <= 0.0 && xz.x > 40.0 && xz.x < ${T.heart.x1.toFixed(1)} && xz.y > ${T.heart.z0.toFixed(2)} && xz.y < ${T.heart.z1.toFixed(2)}) discard;`); m.uniforms.uHole = U.uHole; m.uniforms.uSeen = SEEN; m.needsUpdate = true;
  /* its own round, and out over the cut where the gate stands */
  const Q = T.heart, reach = (a) => { const r = D.r + 0.72; if (a < Q.a0 || a > Q.a1) return r; const x = Math.sin(a), z = -Math.cos(a); return Math.max(r, Math.min((Q.x1 - D.x) / x, z < -1e-6 ? (Q.z0 - D.z) / z : z > 1e-6 ? (Q.z1 - D.z) / z : 1e9)); };
  const p = [], own = [], ix = [], rings = 14, seg = 64; p.push(D.x, 0, D.z); own.push(0); for (let j = 1; j <= rings; j++) for (let i = 0; i < seg; i++) { const a = i / seg * TAU, r = reach(a) * j / rings; p.push(D.x + r * Math.sin(a), 0, D.z - r * Math.cos(a)); own.push(0); } for (let i = 0; i < seg; i++) { const e = (i + 1) % seg; ix.push(0, 1 + e, 1 + i); for (let j = 0; j < rings - 1; j++) { const a = 1 + j * seg + i, b = 1 + j * seg + e; ix.push(a, b + seg, a + seg, a, b, b + seg); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(D.x, -6, D.z), 44);
  /* a hand of it over pale stone is seen through */
  const thin = `al *= mix(0.5, 1.0, smoothstep(0.15, 2.2, uTide - (${D.y.toFixed(1)}))); al = max(al, fres * 0.95); col += vec3(0.04, 0.17, 0.23) * shine; al = max(al, shine * 0.5); float in_ = max(her, theirs); al = mix(al, mix(al * 0.72, max(al, 0.86), in_), few); col *= mix(1.0, mix(0.8, 1.0, in_), few) * (1.0 - 0.5 * her); col += vec3(0.05, 0.085, 0.085) * (0.25 + uEye.w) * rim * few; `;
  /* THE LAST OF IT LIES IN POOLS, with wet stone between them (Session 3967): the floor is not level to a finger's breadth. One more is there than the floor has hollows for,
     `uHer`, and that one is somebody (ironhaven-vault-hunter.js). In the others a drop from the roof rings now and then */
  const pools = `float few = 1.0 - smoothstep(0.07, 0.34, uTide - (${D.y.toFixed(1)})), her = 0.0, theirs = 1.0, rim = 0.0; if (few > 0.0) { vec2 hd = xz - uHer.xy; float hl = length(hd); vec2 hn = hd / max(hl, 1e-3);
    float n = texture2D(noiseTex, xz * 0.088 + vec2(0.31, 0.12)).r * 0.62 + texture2D(noiseTex, xz * 0.036 + 0.6).g * 0.38 + (texture2D(noiseTex, xz * 0.19).b - 0.5) * 0.06, far_ = 1.0 - smoothstep(2.6, 4.2, distance(xz, vec2(${LAIR.x.toFixed(1)}, ${LAIR.z.toFixed(1)}))), gate_ = 1.0 - smoothstep(2.0, 6.0, length((xz - vec2(41.5, 25.0)) * vec2(1.0, 0.6)));
    float edge = n - (0.5 + 0.5 * far_ - 0.22 * gate_) * few, w_ = max(fwidth(edge), 0.004); theirs = smoothstep(0.0, w_ * 1.5, edge); rim = theirs * (1.0 - smoothstep(0.0, max(w_ * 2.0, 0.012), edge));   /* (the lip of a pool turns the light) */
    float he = uHer.z * (0.78 + 0.5 * texture2D(noiseTex, hn * 0.12 + 0.37).r + (texture2D(noiseTex, xz * 0.12 + 0.2).r - 0.5) * 1.1 + (texture2D(noiseTex, xz * 0.31).b - 0.5) * 0.3 + 0.12 * sin(uTime * 7.0 + hn.x * 9.0) * uHer.w * step(0.5, uHer.w)) - hl; her = uHer.z > 0.02 ? smoothstep(0.0, max(fwidth(he) * 1.5, 0.02), he) * few : 0.0; rim = max(rim, her * (1.0 - smoothstep(0.0, max(fwidth(he) * 2.0, 0.07), he)));
    vec2 c = floor(xz / 3.2), h2 = fract(sin(vec2(dot(c, vec2(12.99, 78.23)), dot(c, vec2(39.35, 11.13)))) * 43758.5), dq = xz - (c + 0.25 + 0.5 * h2) * 3.2; float age = fract(uTime * (0.10 + 0.08 * h2.x) + h2.y) * 7.0, dl = length(dq); vec2 drip = dq / max(dl, 1e-3) * sin((dl - age * 0.8) * 26.0) * exp(-pow((dl - age * 0.8) * 5.0, 2.0)) * exp(-age * 1.3) * smoothstep(1.5, 1.0, dl);
    rp = mix(rp + drip * 0.9 * few, vec2(0.0), her) + hn * sin(hl * 8.0 + uTime * 9.0) * 0.55 * uHer.w * her; }
  `;
  /* and with so little of it there is hardly a ripple: it mirrors the wall and its arches, the ice, the creature and the day in the roof */
  const S1 = (D.ramp.a - TAU + D.ramp.run / 20).toFixed(3), span = (TAU - D.ramp.run / 20).toFixed(3), mirror = `float low = 1.0 - smoothstep(0.3, 3.0, uTide - (${D.y.toFixed(1)})); if (low > 0.0 && up > 0.0) {
    vec3 N2 = normalize(vec3(-rp.x * 0.3, 1.0, -rp.y * 0.3)); R = reflect(-V, N2); fres = mix(fres, 0.05 + 0.95 * pow(max(1.0 - clamp(dot(N2, V), 0.0, 1.0), 0.0), 3.2), low); vec2 o = xz - vec2(${D.x.toFixed(1)}, ${D.z.toFixed(1)}); float a = max(dot(R.xz, R.xz), 1e-4), b = dot(o, R.xz), t = (-b + sqrt(max(b * b - a * (dot(o, o) - 484.0), 0.0))) / a; vec3 at = vec3(o + R.xz * t, vW.y + R.y * t); float an = atan(at.x, -at.z), g = an < ${S1} ? an + 6.28318 : an, f = abs(fract((g - (${S1})) / ${span} * 18.0) - 0.5) * 5.78, bare = step((g - (${S1})) / ${span}, 1.0);
    float arch = bare * max(step(at.y, -10.4 + sqrt(max(4.58 - f * f, 0.0))) * smoothstep(2.5, 1.7, f), step(-4.4, at.y) * step(at.y, sqrt(max(2.37 - f * f, 0.0))) * smoothstep(1.9, 1.1, f));
    vec3 wall = mix(vec3(0.03, 0.055, 0.052), vec3(0.004, 0.009, 0.011), arch) * (0.35 + uEye.w) * (0.8 + 0.5 * smoothstep(8.0, -26.0, at.x + at.z)); wall = mix(wall, vec3(0.02, 0.11, 0.15), uShown * step(abs(an - 1.5708), 0.33) * step(at.y, -9.6) * smoothstep(7.0, 12.0, distance(cameraPosition.xz, xz))); if (at.y > 4.0) wall = vec3(0.012, 0.022, 0.024) * (0.3 + uEye.w); if (R.y > 0.02 && at.y > 4.0) { vec2 e = xz + R.xz * (91.0 - vW.y) / R.y; wall += vec3(0.5, 0.85, 0.96) * uEye.w * 1.5 * (1.0 - smoothstep(9.0, 14.0, length(e - uEye.xy))); }
    vec3 q = uBoss.xyz - vW; float s = max(dot(q, R), 0.0), m = length(q - R * s); wall += vec3(0.1, 0.4, 0.55) * uBoss.w * exp(-m * m * 0.9); sky = mix(sky, wall, low); }
  float shine = uBoss.w * exp(-dot(xz - uBoss.xz, xz - uBoss.xz) / 22.0) * (1.0 - smoothstep(0.3, 3.0, uTide - (${D.y.toFixed(1)})));   /* its own light on the water about it: what is seen of it from the great bell */
  `, body = 'vec3 body = vec3(0.0014';
  pool = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, uTide: U.uTide, uMove: U.uMove, uWhirl: U.uWhirl, uBoss: U.uBoss, uShown: U.uShown, uHer: U.uHer }, vertexShader: m.vertexShader, fragmentShader: 'uniform vec4 uSeen; uniform vec4 uBoss; uniform float uShown; uniform vec4 uHer;\n' + swap(swap(F, end, thin + end), body, pools + mirror + body), transparent: true, depthWrite: false, side: THREE.DoubleSide })); pool.name = 'vault:last'; pool.renderOrder = 2; pool.matrixAutoUpdate = false; pool.visible = false; k.group.add(pool);
}
/* the zone's own answers, for the last pool (what they are for everywhere else: ironhaven-vault-tide.js) */
function wire(Z) {
  const top = Z.tide.top, water0 = Z.water, soft = Z.tide.soft, flow = Z.tide.flow, own = (x, z) => inside(x, z) && flag('vault_deep') && deepY() < level() - 0.005;
  /* where the water wells up out of a drain it is drawn in a heap (`p.y` in the sheet's vertex shader, ironhaven-vault-water.js): one who
     floats there, and the eye, stand on the heap, or the tide would carry you through under its own surface */
  const heap = (x, z, W) => { let h = 0; for (let i = 0; i < 3; i++) { const w = W[i]; if (w.w > 0.004) { const d2 = ((x - w.x) ** 2 + (z - w.y) ** 2) / (w.z * w.z); if (d2 < 6) h += w.w * (0.75 + 0.2 * Math.sin(pool.material.uniforms.uTime.value * 3.1 + i)) * Math.exp(-d2 * 1.2); } } return h; };
  Z.tide.top = (x, z) => (own(x, z) ? deepY() + heap(x, z, U.uWhirl.value) : top(x, z) + heap(x, z, WATER_U.uWhirl.value));
  Z.water = (x, z, b, dt) => { if (!own(x, z) || (b && b.sinks)) { const w = water0(x, z, b, dt); return b && b === G.player ? w + heap(x, z, WATER_U.uWhirl.value) : w; } let w = deepY() + (b === G.player ? heap(x, z, U.uWhirl.value) : 0); if (b && dt) { const feet = w - 1.25; if (feet > b.pos.y + 1 && PLAN.ground(x, z) < feet) w = Math.min(w, b.pos.y + 1.25 + 9 * dt); } return w; };
  Z.tide.soft = (b, sp) => { if (!own(b.pos.x, b.pos.z)) return soft(b, sp); const w = deepY(); return b.pos.y <= w - 0.9 && w - Z.groundAt(b.pos.x, b.pos.z, b.pos.y) >= PLAN.needs(sp); };
  const V = { x: 0, z: 0 }; Z.tide.flow = (p) => { const a = flow(p), b = pull(p); if (!b) return a; V.x = b.x + (a ? a.x : 0); V.z = b.z + (a ? a.z : 0); return V; };
}

let thaw = 0, runT = 0; const _v = new THREE.Vector3();
export const DEEPS = {
  id: 'deep', replaces: ['deep'], pale: false, last: deepY,
  *build(k) {
    YARD[BOSS] = { x: D.x, z: D.z, go: 15.4 }; yield* relieved(); basin(k); yield; water(k); yield; wire(k.zone); const [bx, bz] = spot(AT.chest, 20.7);
    return {
      chests: [{ id: 'vault:deep', x: bx, z: bz, y: D.y, yaw: -AT.chest + Math.PI, tier: 3, reach: 3 }],
    };
  },
  struck(b) { if (b.id === 'great' && !flag('vault_deep')) { setFlag('vault_deep'); G.emit('save'); } },
  wet(L, was, dt) {
    const d = deepY(), t = since(), out = !isIn(), going = out && flag('vault_deep') && t > FROM && d > LOW + 0.03, rising = !out && t < MEET && d < L - 0.01; last = d;
    const apart = d < L - 0.01, pace = going ? Math.sin(Math.PI * clamp((t - FROM) / RUN, 0, 1)) : rising ? 1 : 0; pool.visible = apart; U.uHole.value = apart ? 1 : 0; U.uTide.value = d; U.uMove.value = going ? -pace : pace;
    U.uWhirl.value[0].w = damp(U.uWhirl.value[0].w, going ? -pace * clamp((d - D.y - 1) / 5, 0, 1) : rising ? 0.9 : 0, 3, dt); DEEP_U.uTide.value = d; DEEP_U.uRun.value = apart ? (going ? 1 : clamp(1 - (t - FROM - RUN) / 95, 0, 1)) : VAULT_U.uRun.value;
    /* heard as the hall's is, from its own top */
    const p = G.player; if ((going || rising) && G.sound && G.sound.hold) G.sound.hold('tide', 0.35 + 0.65 * pace, clamp(1 - Math.abs(p.pos.y - d) / 30, 0, 1));
    runT -= dt; if (going && d < D.y + 1.4 && runT <= 0) { runT = 60; const [x, z] = spot(AT.grate, 20); say('vault_gulp', { x, y: D.y, z }, 1); }
    if (rising && dt > 0) { const [x, z] = spot(AT.grate, 20.8); for (let i = 0; i < 3; i++) G.fx.soft.emit(x, Math.max(d, D.y) + 0.2, z, (D.x - x) * 0.3 + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (D.z - z) * 0.3 + (Math.random() - 0.5) * 3, 1, 0.5, 0.4, 0.5, 0.5, 0.25, 5, 0.5, 1.2); }
  },
  ask(p, dt) {
    if (dt > 0) hunter(p, dt, deepY(), bare()); homeward(p, dt);
    { const [x, z] = spot(AT.carving, 21.2); RELIEF_U.uNear.value = damp(RELIEF_U.uNear.value, p.pos.y < D.y + 6 ? clamp((11 - Math.hypot(p.pos.x - x, p.pos.z - z)) / 8, 0, 1) : 0, 2, dt); }   /* the carving wakes as one comes to it */
    thaw = iceGone(); const f = boss(); if (f && !f.gone && f.anim.grow > 0.5) { f.anim.heart(_v); U.uBoss.value.set(_v.x, _v.y, _v.z, f.anim.wet ? clamp(f.anim.wet.front - 1.8, 0, 1) : 1);   /* (its light is seen on the water only once it has a body to hold it: a pool gives nothing away; Session 3967) */ } else U.uBoss.value.w = 0; iceShut(thaw < 0.7); showIce(1 - thaw);   /* (it goes as the gate is reached: ironhaven-greatgate-wake.js) */
  },
  get foes() { return [{ id: BOSS, kind: 'ice', x: LAIR.x, z: LAIR.z, y: D.y, yaw: LAIR.yaw }]; },
  jumps: ({ seasoned, S: s }) => {
    const row = (name, what, tell, at, y, into, setup) => ({ name: 'The Vault of the Tide: ' + name, what, hour: 12, zone: ID, say: tell, at, y, setup() { seasoned(); calmDown(); home.on = false; s.w.tide = { in: into, at: -1e9 }; if (setup) setup(); for (const id of ['hunting_bow', 'old_staff']) if (!count(id)) give(id, 1, true); const n = 60 - count('arrow'); if (n > 0) give('arrow', n, true); } }), empty = () => { s.w.flags.vault_deep = true; };
    const [fx, fz] = spot(D.ramp.a + D.ramp.run / 20 + 0.09, 19.6), [cx, cz] = spot(AT.gate, 13);
    return {
      'ironhaven-vault-pale': row('what swims in it', 'You are in the water, in the middle of the great hall, with fifty metres of it under you. Something down there gives a light. Stay in, and in about a quarter of a minute it comes up: first the light, then its shape beneath your feet, then it strikes where you are. Keep swimming and it misses. Get out and it leaves you alone.', 'Stay in the water. When it goes for you, swim.', [13, -34, 2.4], 56.75, true, () => { h.swum = 32; }),
      'ironhaven-vault-great': row('the great bell', 'Beside the great bell, at the end of the high bridge. Strike it and all the water goes, the last deep pool as well, and there is nothing to be seen on its floor but what the water leaves behind.', 'Strike the bell, and watch the round pool.', [-3.2, -57.4, -2.6], 74, true),
      'ironhaven-vault-deep': row('the fight in the deep', 'At the bottom of the last pool, with the water gone and only pools left on the floor. One of them is not a pool. Step in it and it runs together, climbs up and freezes into the horse of ice. Where it charges, the wet floor freezes, and you slide on it. When it falls, the great gate behind it wakes.', 'Walk across the floor.', [fx, fz, Math.atan2(-(D.x - fx), -(D.z - fz))], D.y, false, empty),
      'ironhaven-vault-home': row('the tide takes you home', 'The creature is beaten, and water’s great gate stands open before you, with a chest by its steps. Walk into the water that stands in it, and choose what to do at the seal behind it. When you walk back out the water comes in, and carries you up through the whole hall to where you began.', 'Open the chest, then walk into the gate. Then let the water take you.', [cx, cz, -AT.gate], D.y, false, () => { empty(); s.w.dead[BOSS] = true; }),
    };
  },
};
