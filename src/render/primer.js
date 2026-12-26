/* global THREE */
/* The shaders of a start, asked for before its land is made (Session 3669). A shader is made ready by the card's own driver,
   beside the game and not in it; but the first frame waits for every one it draws with, and they were asked for only as that
   frame came (`Post.ready`): two seconds with nothing else left to do, after four in which the driver had nothing to do. So
   they are asked for first, each on a scrap of a mesh that is never drawn, and are ready by the time the world is.
   Three finds a shader again by a key made of its material's kind, its own key (`patch`, shared.js) and what the mesh and
   the lights are like, so a row here is the same material off the same function, on a mesh with the same traits. A row that
   no longer matches costs a few hundredths of a second and changes nothing; one that is missing is asked for later, as it
   was. `G.primed()` says which were of use (the `budget` suite asks it) */
import { material as ground } from './terrain.js';
import { Grass } from './grass.js';
import { Water } from './water.js';
import { trunkMaterial, farMaterial, leafMaterial, rockMaterial } from './flora.js';
import { lifeMaterials } from './life.js';
import { makeKitMaterial } from '../world/kit.js';
import { makeFalls } from '../world/cascade.js';
import { bodyMaterial, metal } from '../actors/rig.js';
import { mappedCloth } from '../actors/cape.js';
import { yokeMaterial } from '../actors/cloaks.js';

/* `def`: the region the start is made in; `played`: a jump-in, where the player stands before you in the blue cloak */
export function prime(G, def, played) {
  const { renderer: r, scene, camera, post } = G, own = new THREE.Scene(), g = new THREE.BufferGeometry(), scrap = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n));
  const put = (mat, o) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; Object.assign(m, o); own.add(m); }, many = { isInstancedMesh: true, instanceColor: null, morphTexture: null }, dyed = { ...many, instanceColor: true }, boned = { isSkinnedMesh: true };
  put(ground(true));
  new Grass(own, 0); const sea = new Water(own, G.sky); sea.region(def);
  for (const great of def.id === 'deepwood' ? [false, true] : [false]) { put(leafMaterial(scrap, great), dyed); put(trunkMaterial(great), many); put(farMaterial(great), dyed); }
  put(leafMaterial(scrap)); put(rockMaterial(), many); put(makeKitMaterial()); put(makeFalls()); put(bodyMaterial(), boned); put(metal());
  { const [hare, fish] = lifeMaterials(); put(hare, dyed); put(fish, many); }
  if (played) { put(yokeMaterial(), boned); put(mappedCloth(scrap)); }
  /* and what a shadow is cut with, by the same traits (three makes these itself, off one material) */
  { const cut = (o) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide, ...o }); for (const o of [null, many, dyed, boned]) put(cut(), { receiveShadow: false, ...o }); put(cut({ map: scrap, alphaTest: 0.45, side: THREE.DoubleSide }), { receiveShadow: false, ...dyed });
    if (played) for (const o of [null, boned]) put(cut({ side: THREE.DoubleSide }), { receiveShadow: false, ...o }); }
  /* the fire's three lights (game/play.js) are part of every lit shader, and are not made yet */
  for (let i = 0; i < 3; i++) own.add(new THREE.PointLight(0xffffff, 0));
  r.setRenderTarget(post.rt); r.compile(own, camera, scene);
  const asked = r.info.programs.map((p) => p.cacheKey), kept = [own];  /* (held, or three lets the shaders go with the scraps) */
  /* the sky's one, and the picture's own three passes, the last of them onto the screen */
  put(G.sky.mat); r.setRenderTarget(post.rt); r.compile(own, camera, scene);
  for (const [m, to] of [[post.down, post.mips[0]], [post.up, post.ups[0]], [post.final, null]]) { post.quad.material = m; r.setRenderTarget(to); r.compile(post.qscene, post.cam); }
  r.setRenderTarget(null);
  G.primed = () => { const by = new Map(r.info.programs.map((p) => [p.cacheKey, p.usedTimes])); return { asked: asked.length, idle: asked.filter((k) => !(by.get(k) > 1)), all: by.size, kept }; };
  /* and the near ground's, which can only be once its land is made: where its holes lie is written into it */
  return () => {
    const late = new THREE.Scene(), m = new THREE.Mesh(g, ground(false, def)); m.receiveShadow = true; late.add(m, ...own.children.filter((o) => o.isPointLight)); kept.push(late);
    r.setRenderTarget(post.rt); r.compile(late, camera, scene); r.setRenderTarget(null); asked.push(r.info.programs[r.info.programs.length - 1].cacheKey);
  };
}
