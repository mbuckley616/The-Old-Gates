// The spirit stag (the concept artist, 4 Dec 2026; backlog L12, "Animals by the hour": "the scenes, the owl, geese and the
// spirit stag remain"). OG-142 lists "a glowing spirit stag" among its rare sights; OG-040's Crownstag,
// the Gatelands' forest monarch with antlers like living branches hung with moss, is its body, so the spirit stag is a Crownstag seen rarely
// at night, not a new kind. The one thing it must never read as is the Stag of Shadows (OG-088, `shadowstag`): a corrupted stag of Scáth,
// near black, violet seams cracking its hide, mist breathing off its antlers. Glow along seams is the binding's mark in this kit; the spirit
// stag is not gate-made (OG-040: "none of it gate-made"), so whatever light it has is even, cool and pale, never cracks.
//
// What the question decides is how loud the spirit stag is (SS_MODES); the body, the size and the place are the same in all three:
//   'pale'   (A) a white hart: the Crownstag in a coat of cream and ash, moss pale on the antlers; no light of its own. By the moon it is the
//                brightest thing in the wood and nothing more; the strangeness is that it is there and that it does not run;
//   'sheen'  (B) A, and by night a faint even sheen in the coat, blue-silver, under the fur (the Lanternfox's light, OG-040, an animal of
//                the same wood that glows): it lights nothing round it; a few pale motes lift off the antlers' moss and fade within 30 cm;
//   'drawn'  (C) OG-142 as drawn: a stag of light. The hide glows bright and smooth (the fur gives way to it), the antlers lit, motes rising
//                half a metre, and a pool of light on the ground and the near trunks, 6 m across.
// spiritStag({ mode, key }) -> { group, C (the creature), tick(t), light (C only), tris, draws, height (withers, m), len (m), antler (span, m) }.
// Everything that varies comes from the creature kit's seeded genome (keyed 'spiritstag:<key>'), never Math.random.
import * as THREE from 'three';
import { PLANS, genome, build, pose } from './creatures.js';

export const SS_MODES = { pale: 'A, a white hart: pale, no light of its own', sheen: 'B, a faint sheen: the Lanternfox\'s light under the fur, a few motes', drawn: 'C, as drawn: a stag of light, the ground lit round it' };
const PALE = { coat: [.84, .82, .76], saddle: [.7, .68, .62], belly: [.94, .93, .9], dark: [.08, .07, .07], hoof: [.2, .18, .16], horn: [.6, .64, .5], mist: [.82, .9, 1] };
const crown = PLANS.crownstag, headOf = (o, mist) => ({ ...o, antlers: { ...o.antlers, ...(mist ? { mist } : {}) }, eyes: o.eyes.map(e => ({ ...e, color: [.04, .04, .05] })) });
Object.assign(PLANS, {
  spiritstagA: { ...crown, name: 'Spirit stag (A, white hart)', src: 'OG-142 (a glowing spirit stag, rare), OG-040 (the Crownstag)', palette: PALE, glow: undefined,
    fur: { len: .03, layers: 8, sx: 260, droop: .35 }, parts: crown.parts.map(([k, o]) => k === 'head' ? [k, headOf(o)] : [k, o]) },
  spiritstagB: { ...crown, name: 'Spirit stag (B, a sheen)', src: 'OG-142, OG-040 (the Lanternfox\'s light)', palette: PALE,
    glow: { color: [1.3, 1.75, 2.7], base: .24, freq: 1, w: .01, all: 0 }, fur: { len: .03, layers: 8, sx: 260, droop: .35 },
    parts: crown.parts.map(([k, o]) => k === 'head' ? [k, headOf(o, { per: 2, rate: .5, rise: .22, drift: .04, r0: .025, r1: .06, alpha: .18 })] : [k, o]) },
  spiritstagC: { ...crown, name: 'Spirit stag (C, as drawn)', src: 'OG-142 as drawn', palette: { ...PALE, coat: [.8, .86, .9], belly: [.92, .95, 1] }, rough: .5,
    glow: { color: [.75, 1.0, 1.55], base: 1, freq: 2.2, w: .05, all: 1 }, fur: { len: .03, layers: 8, sx: 260, droop: .35 },
    parts: crown.parts.map(([k, o]) => k === 'head' ? [k, headOf(o, { per: 7, rate: .8, rise: .55, drift: .08, r0: .04, r1: .14, alpha: .55 })] : [k, o]) }
});

const countTris = g => { let t = 0, d = 0; g.traverse(o => { if (o.isMesh && o.geometry) { t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); d++; } }); return { t: Math.round(t), d }; };
const boxOf = g => { g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingBox(); const bb = o.boundingBox.clone().applyMatrix4(o.matrixWorld); b.union(bb); } else if (o.isMesh) b.expandByObject(o); }); return b; };

export function spiritStag({ mode = 'sheen', key = 'gl:wood:1' } = {}) {
  const plan = { pale: 'spiritstagA', sheen: 'spiritstagB', drawn: 'spiritstagC' }[mode] || 'spiritstagB';
  // one genome for all three: the same animal, only its light differs (the Crownstag's own size, its neck a little longer)
  const g = genome(plan, 'spiritstag:' + key, { sliders: { size: 1, neck: 1.04, head: 1, leg: 1.02, bulk: 1, tail: 1 }, tint: 0, light: 0 });
  const C = build(g); C.gait = 'stand'; pose(C, 0);
  const group = new THREE.Group(); group.add(C.root);
  // the antlers: lit in C, faintly in B; nothing in A
  C.root.traverse(o => { if (o.isMesh && o.userData.tips) { o.material = o.material.clone(); if (mode === 'drawn') o.material.emissive = new THREE.Color(.55, .75, 1.1).multiplyScalar(.9); if (mode === 'sheen') o.material.emissive = new THREE.Color(.25, .34, .5).multiplyScalar(.25); } });
  // B's light is the coat's, not the hooves': the glow under the fur showed through the bare hooves as four white socks
  if (mode === 'sheen') { const hide = C.meshes.find(m => m.name === 'hide'), P = hide.geometry.attributes.position, G = hide.geometry.attributes.aGlow; for (let v = 0; v < P.count; v++) if (P.getY(v) < .16) G.setX(v, 0); G.needsUpdate = true; }
  let light = null;
  if (mode === 'drawn') { light = new THREE.PointLight(new THREE.Color(.66, .8, 1), 3.2, 9, 2); light.position.set(0, 1.25, 0); light.castShadow = false; group.add(light); }
  const st = countTris(C.root), box = boxOf(C.root);
  // the withers: the top of the spine's chest end, in metres over the ground
  C.root.updateMatrixWorld(true); const sp = C.byName['spine' + (C.B.spineNames.length - 1)].getWorldPosition(new THREE.Vector3());
  const tips = []; C.root.traverse(o => { if (o.isMesh && o.userData.tips) tips.push(new THREE.Box3().setFromObject(o)); }); const ab = tips.reduce((b, t) => b.union(t), new THREE.Box3());
  return { group, C, light, hideTris: C.stats.tris, tris: st.t, draws: st.d, height: +box.max.y.toFixed(2), withers: +(sp.y + .1).toFixed(2), len: +C.len.toFixed(2), antler: +(ab.max.x - ab.min.x).toFixed(2),
    tick: t => { pose(C, t * .5); } };
}
