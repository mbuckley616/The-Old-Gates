/* global THREE */
// Grass as instanced blades in a square that wraps around the eye, cut into tiles so that only what bears grass and is looked
// at is drawn (render/tiles.js; Session 3753).
import { U, lambert, GRASS_TINT } from './shared.js';
import { Tiles, Growth } from './tiles.js';
import { HT, TRACK_GLSL } from './track.js';   /* a beast's track (Session 3827) */
import * as Land from '../world/land.js';

// does a blade stand anywhere in this square? What the shader below asks of the first mask, of every metre of it
const GREEN = new Growth((x, z, w) => {
  if (Math.max(-x - w, x, -z - w, z) > 1023) return false;
  for (let j = -1; j <= w + 1; j++) for (let i = -1; i <= w + 1; i++) if (Land.maskAt(x + i, z + j, 0) + Land.maskAt(x + i, z + j, 1) * 1.4 < 0.67) { for (let v = 0; v <= w; v += 2) for (let u = 0; u <= w; u += 2) if (Land.heightAt(x + u, z + v) > 0.3) return true; return false; }
  return false;
}, () => Land.region().id + (U.maskA.value ? U.maskA.value.version : 0));

function bladeGeo(segs) {
  const pos = [], idx = [];
  for (let i = 0; i < segs; i++) { const y = i / segs, w = 0.5 * (1 - y * 0.7); pos.push(-w, y, 0, w, y, 0); }
  pos.push(0, 1, 0);
  for (let i = 0; i < segs - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  idx.push((segs - 1) * 2, (segs - 1) * 2 + 1, segs * 2);
  return { pos: new Float32Array(pos), idx };
}

const VPARS = /* glsl */`
attribute vec4 aCell;
uniform sampler2D heightTex; uniform sampler2D normalTex; uniform sampler2D maskA; uniform sampler2D maskB; uniform sampler2D noiseTex; uniform sampler2D laidTex;
uniform vec4 uPull; uniform vec2 uGCam; uniform float uGS; uniform float uGH; uniform float uGW; uniform float uGInner;
varying vec3 vGCol; varying vec3 vGN; varying float vGT;
${TRACK_GLSL}
${GRASS_TINT}
`;
const VNORMAL = /* glsl */`
vec2 rel = mod(aCell.xy - uGCam, uGS) - 0.5 * uGS;
vec2 wxz = uGCam + rel;
float gh = texture2D(heightTex, landUV(wxz)).r;
vec4 mA = texture2D(maskA, maskUV(wxz));
mA.r = max(mA.r, trodAt(wxz));
vec4 mB = texture2D(maskB, maskUV(wxz));
vec2 nq = texture2D(normalTex, landUV(wxz)).rg * 2.0 - 1.0;
float ny = sqrt(max(1.0 - dot(nq, nq), 0.0));
float n1 = texture2D(noiseTex, wxz * 0.0031).r;
float n2 = texture2D(noiseTex, wxz * 0.017).g;
float n3 = texture2D(noiseTex, wxz * 0.11).b;
float dist = length(rel);
float ok = smoothstep(0.5 * uGS, 0.34 * uGS, dist) * smoothstep(uGInner * 0.6, uGInner, dist + 0.001);
// none past the loaded region's edge, where the land is another's and the height read here is the edge's own: the blades
// stood on in the air over the far side of the pass where its valley went down (his *Not right*, 22 Dec 2026; Session 3369)
ok *= smoothstep(1023.0, 1006.0, max(abs(wxz.x), abs(wxz.y)));
ok *= smoothstep(0.5, 0.22, mA.r + mA.g * 1.4 + (aCell.w - 0.5) * 0.3);
ok *= smoothstep(0.76, 0.88, ny) * smoothstep(0.35, 1.1, gh) * smoothstep(215.0, 150.0, gh - uHigh);
ok *= smoothstep(0.5, 0.3, texture2D(laidTex, maskUV(wxz)).r);   // none where a city's paving lies (world/laid.js; Session 3887)
if (uFrost > 0.0) ok *= 0.8 * smoothstep(0.55, 0.25, frostAt(gh, 1.0 - ny, n1, n2, n3));   // where snow lies (the Mark; Session 4008)
ok *= 1.0 - mB.r * 0.55 * step(0.35, aCell.z);
float crop = mA.b;
float hgt = uGH * (0.5 + 0.9 * aCell.z) * (0.7 + 0.6 * n2) * mix(1.0, 2.2, crop) * ok
  * (1.0 - 0.72 * burnAt(wxz, n1, n2))
  * mix(1.0, 0.32, 1.0 - mB.a);   // cropped short where hares graze (mask B's alpha, written by render/life.js; Session 3318)
float wid = uGW * (0.75 + 0.5 * aCell.w) * mix(1.0, 0.75, crop);
float ang = aCell.z * 43.0 + aCell.w * 17.0;
vec2 face = vec2(cos(ang), sin(ang));
float t = position.y;
float gust = texture2D(noiseTex, wxz * 0.011 - uTime * 0.03 * uWind.xy).r;
float sway = ((gust - 0.4) * 1.5 + 0.1 * sin(uTime * 2.6 + aCell.z * 31.0)) * uWind.z;
vec2 lean = uWind.xy * sway * 0.55 + vec2(-face.y, face.x) * (aCell.w - 0.5) * 0.7;
vec2 toP = wxz - uPlayer.xz; float pd = length(toP);
lean += toP / max(pd, 0.05) * smoothstep(1.0, 0.25, pd) * step(abs(gh - uPlayer.y), 1.6) * 1.1;
// where the ring fort's hare went by it lies down along her way, and stands again in a few seconds (fx/harelight.js; Session 3827)
vec3 hr = vec3(0.0); if (uHN > 0.5) { hr = hareAt(wxz, 1.35); lean = mix(lean, hr.yz * 2.1, hr.x * 0.92); hgt *= 1.0 - 0.55 * hr.x; }
if (uPull.w != 0.0) { vec2 toU = uPull.xy - wxz; float ud = length(toU); lean += toU / max(ud, 0.05) * uPull.w * smoothstep(uPull.z, uPull.z * 0.35, ud) * smoothstep(0.2, 1.4, ud) * (0.8 + 0.5 * sin(ud * 1.7 + uTime * 9.0 * sign(uPull.w) + aCell.z * 2.0)); }
// under a column of rising air the grass leans round the ring and lies lower, in a wave that goes round with the air, and
// stands as it was at the still middle: what marks the place from the ground and from above (Session 3388)
vec2 toL = wxz - uLift.xy; vec2 lring = liftRing(wxz);
float press = lring.x * (0.75 + 0.25 * lring.y / max(lring.x, 0.001));
lean = lean * (1.0 - 0.5 * press) + vec2(-toL.y, toL.x) / max(length(toL), 0.05) * press * 1.2;
hgt *= 1.0 - 0.45 * press;
float bend = t * t;
vec3 gp = vec3(wxz.x, gh - 0.02, wxz.y);
gp.xz += face * position.x * wid + lean * bend * hgt;
gp.y += t * hgt * (1.0 - 0.3 * min(dot(lean, lean), 1.0) * bend);
vec3 gN = normalize(vec3(nq.x, ny, nq.y) + vec3(lean.x, 0.0, lean.y) * 0.35 * t);
objectNormal = gN; vGN = gN; vGT = t;
vec3 gbase = grassTint(n1, n2, wxz) * (0.84 + 0.3 * n3);
gbase = mix(gbase, vec3(0.045, 0.07, 0.03), mB.r * 0.5);
vec3 gtip = gbase * vec3(1.3, 1.2, 0.95) + vec3(0.012, 0.012, 0.0);
gtip += gtip * hr.x * vec3(0.55, 0.5, 0.6);   /* and shows its paler side */
if (uHL.z > 0.0) { float hl = uHL.z * smoothstep(5.5, 0.6, length(wxz - uHL.xy)); hl *= hl; gtip = mix(gtip, vec3(dot(gtip, vec3(0.5))) * vec3(1.9, 2.1, 2.0), hl * 0.6) + vec3(0.10, 0.11, 0.11) * hl; }   /* a beast of light by it (Session 3849) */
vec3 wheat = mix(vec3(0.4, 0.31, 0.09), vec3(0.8, 0.62, 0.21), t);
vGCol = mix(mix(gbase * 0.6, gtip, t), wheat, crop);
vGCol = mix(vGCol, vGCol * 1.3 + vec3(0.05, 0.052, 0.02), lring.y * 0.65 * (0.3 + 0.7 * t));
`;

function layer(count, S, H, W, inner, segs, seed) {
  const b = bladeGeo(segs);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.pos.length), 3));
  geo.setIndex(b.idx);
  const cells = new Float32Array(count * 4);
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < count; i++) { cells[i * 4] = rnd() * S; cells[i * 4 + 1] = rnd() * S; cells[i * 4 + 2] = rnd(); cells[i * 4 + 3] = rnd(); }
  const u = { uGCam: { value: new THREE.Vector2() }, uGS: { value: S }, uGH: { value: H }, uGW: { value: W }, uGInner: { value: inner }, ...HT };
  const mat = lambert({ side: THREE.DoubleSide }, {
    key: 'grass', uniforms: u, vpars: VPARS, vnormal: VNORMAL, vmain: 'transformed = gp;',
    fpars: 'varying vec3 vGCol; varying vec3 vGN; varying float vGT;',
    fcolor: 'diffuseColor.rgb = vGCol;',
    fnormal: 'normal = normalize((viewMatrix * vec4(vGN, 0.0)).xyz);',
    flight: `{ vec3 Vd = normalize(vWPos - cameraPosition); float tr = pow(max(dot(Vd, uSunDir), 0.0), 3.0); outgoingLight += vGCol * uSunColor * tr * 0.2 * vGT; }`,
  });
  const T = new Tiles({ name: 'grass', geo, cells, S, mat, reach: 0.5 * S, tall: 2.2, growth: GREEN }); T.u = u; return T;
}

export class Grass {
  constructor(scene, quality = 1) {
    this.group = new THREE.Group(); this.group.name = 'grass';
    this.layers = [
      layer(Math.round(150000 * quality), 46, 0.42, 0.07, 0, 3, 7),
      layer(Math.round(80000 * quality), 170, 0.5, 0.2, 17, 2, 99),
    ];
    for (const l of this.layers) this.group.add(l.group);
    scene.add(this.group);
  }
  update(cam) { const { x, y, z } = cam.position; for (const l of this.layers) { l.u.uGCam.value.set(x, z); l.update(x, y, z); } }
}
