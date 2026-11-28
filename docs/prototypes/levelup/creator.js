// The creator with the four peoples (the concept artist, 28 Nov 2026; backlog L1, "The creator, with the four peoples"; OG-050, with
// Michael's A on #126, one sheet and nothing scrolls, and his C on #1363, the body lit in a bronze window): the approved sheet, with the
// figure the builder's body at its true size (card F10's, `lookHBGenome` in 54-thirdperson.js), three ways (LEVELS):
//   a  the sheet as approved: the peoples as four names, F10's rows (Body, Height, Build) as words, the 16 styles and 15 beards as steppers.
//   b  the choices you cannot say in a word drawn: the four peoples as four bodies at their true stature, the build as five silhouettes,
//      the height in metres; the style and beard steppers hold only what the builder draws (12 styles; a beard by its length, 5).
//   c  OG-050 as drawn: b, and a strip of six builds of you under the portrait (default, stout, lean, tall, young, mature; age is a new
//      row), and the hair and the beard as strips of your own head in place of the steppers.
// One unit is one metre. Every body is people.js's, rolled by rollGenome from the player's seed and set by the choices as lookHBGenome
// sets it (the skin and hair from the game's own palettes, WORLD.PEOPLES; muscle and weight lerped across the people's ranges by the
// build; the height slider found for a stature in metres by heightFor), dressed as the creator dresses you (tunic, breeches, boots).
import * as THREE from 'three';
import { makePerson, rollGenome, statureOf, heightFor, PEOPLES as HBP, GARMENTS, DRESS_FLAGS } from './people.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LEVELS = { a: 'A, the sheet as approved: words', b: 'B, what a word cannot say, drawn', c: 'C, OG-050 as drawn: strips of you' };
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const hex = n => '#' + n.toString(16).padStart(6, '0');

// ——— the game's own data (87-world-quests.js's PEOPLES, 54-thirdperson.js's LOOK_* rows, 92-creator.js's lines; docs/prototypes/creator/current.json)
export const PEO = ['gatelander', 'markman', 'aurennais', 'oldblood'];
export const PEOPLE = {
  gatelander: { name: 'Gatelander', skin: [0xe8c8a8, 0xf0d0b0, 0xe0b898, 0xd8b090], hair: [0x2a1a10, 0x4a2c14, 0x8a3a1a, 0xa04a20, 0x3a2a1a], gloss: 'Fair, wiry, freckled. The home island’s people; at ease anywhere the old tongue is spoken.' },
  markman: { name: 'Markman', skin: [0xf0dcc8, 0xecd4c0, 0xf4e0d0, 0xe8d0b8], hair: [0xd8c8a0, 0xb8a070, 0x8a8a80, 0xe8dcc0, 0x5a4a3a], gloss: 'Tall, broad, pale. The Mark’s people; warmer welcomes in the north, colder in the Compact’s churches.' },
  aurennais: { name: 'Aurennais', skin: [0xc8a078, 0xb88860, 0xa87850, 0xd0a880], hair: [0x1a1210, 0x2a1a10, 0x3a2818, 0x1a1a1a], gloss: 'Olive, lean, quick. Aurenne’s people; honoured in the ports, mistrusted where the gates are dug.' },
  oldblood: { name: 'Old Blood', skin: [0xd8d0cc, 0xcfc8c4, 0xe0d8d4, 0xc8c0bc], hair: [0x0e0c0c, 0x141212, 0x1a1616], gloss: 'Grey-pale, black-haired, marked at the wrists. The makers’ remnant. Nobody quite agrees what you look like.' } };
export const TUNICS = [0x6a5a44, 0x5a2a20, 0x2a3a6a, 0x3a4a2a, 0x6a4a1a, 0x2a2a2a, 0x7a6a5a, 0x4a2a4a], BREECHES = [0x3a2a1a, 0x4a4030, 0x2a2a3a, 0x5a3a2a, 0x1a1a1a], BOOTS = [0x2a1c10, 0x4a3018, 0x1a1a1a, 0x5a4a3a];
// the game's 16 style names and what the builder draws for each (LOOK_HB_STYLE): four of them (a crest, curly, an afro, thinning) are short hair at a length
export const STYLES = [['short', 'Cropped', 'short', .22], ['long', 'Long', 'loose', .7], ['tied', 'Tied back', 'tail', .6], ['bald', 'Shorn', 'short', .03], ['braid', 'A braid', 'braid', .75], ['twin', 'Two braids', 'braids', .7],
  ['warrior', 'Warrior braids', 'braids', .55], ['mohawk', 'A crest', 'short', .3], ['curly', 'Curly', 'short', .35], ['afro', 'An afro', 'short', .42], ['shaggy', 'Shaggy', 'loose', .45], ['bun', 'A bun', 'bun', .65],
  ['thin', 'Thinning', 'short', .12], ['crown', 'A crown braid', 'crown', .8], ['plait', 'A plait over the shoulder', 'plait', .8], ['shaved', 'Shaved sides', 'shaved', .8]];
// B and C: the twelve the builder draws, named for what is drawn (the crest, the curls, the afro and the thinning wait for the kit to draw them)
export const STYLES_DRAWN = [['bald', 'Shorn'], ['short', 'Cropped'], ['afro', 'Short'], ['shaggy', 'Shaggy'], ['long', 'Long'], ['tied', 'Tied back'], ['braid', 'A braid'], ['twin', 'Two braids'], ['bun', 'A bun'], ['crown', 'A crown braid'], ['plait', 'A plait'], ['shaved', 'Shaved sides']];
// the 15 beard names and the length the builder draws for each (LOOK_HB_BEARD): one beard, 2 to 7 cm, so a goatee and a walrus are lengths
export const BEARDS = [['no', 'None', 0], ['full', 'Full', .85], ['short', 'Trimmed', .45], ['long', 'Long', 1], ['braided', 'Braided', 1], ['forked', 'Forked', 1], ['goatee', 'Goatee', .35], ['vandyke', 'Goatee and moustache', .45],
  ['walrus', 'Walrus', .6], ['handlebar', 'Handlebar', .5], ['pencil', 'Pencil', .18], ['horseshoe', 'Horseshoe', .55], ['mutton', 'Mutton chops', .5], ['chinstrap', 'Chinstrap', .35], ['stubble', 'Stubble', .12]];
export const BEARDS_DRAWN = [['no', 'None', 0], ['stubble', 'Stubble', .12], ['short', 'Trimmed', .45], ['full', 'Full', .85], ['long', 'Long', 1]];
// the five silhouettes, slight to stocky. F10 offers three builds, 0, .5 and 1 across the people's own range of muscle and weight
// (lookHBGenome's lerp), and inside that range the bodies barely differ: measured on a Gatelander woman's five silhouettes, the area
// grows 5% from slight to strong at three times the range and 19% across the whole slider. So B and C keep the middle at the people's
// middle and run the ends out to the slider's ends (-3 to 3.5 on the same lerp, clamped to .05 and 1): the one rule change they carry
export const BUILDS_IN = [[0, 'Slight'], [.25, 'Lean'], [.5, 'Middling'], [.75, 'Broad'], [1, 'Strong']];
export const BUILDS5 = [[-3, 'Slight'], [-1.25, 'Lean'], [.5, 'Middling'], [2, 'Broad'], [3.5, 'Strong']];
// OG-050's six builds of the same face: the roll, then each pushed one way (stout and lean past the people's range by a quarter of it)
export const SIX = [['default', 'Yours', {}], ['stout', 'Stout', { build: 3.5, weightUp: .1 }], ['lean', 'Lean', { build: -3 }], ['tall', 'Tall', { tall: 1 }], ['young', 'Young', { age: .5 }], ['mature', 'Mature', { age: .78, grey: .55 }]];
// MakeHuman's age: .1875 is 11, .5 is 25, 1 is 90 (the slider is linear in two pieces)
export const yearsOf = a => Math.round(a <= .5 ? 1 + (a / .5) * 24 : 25 + (a - .5) / .5 * 65);

// ——— the player's genome, as lookHBGenome (54-thirdperson.js) makes it from the creator's look
export function youGenome(L) {
  const people = HBP[L.people] ? L.people : 'gatelander', g = L.body === 'woman' ? 0 : 1, sx = g ? 'm' : 'f', B = HBP[people].body[sx], lerp = (r, t) => r[0] + (r[1] - r[0]) * t;
  const G = rollGenome(L.seed || 'player:you', { people, g });
  G.skin = rgb(L.skin ?? PEOPLE[people].skin[0]); G.hairCol = rgb(L.hair ?? PEOPLE[people].hair[0]);
  const st = STYLES.find(s => s[0] === L.style); if (st) G.hair = { style: st[2], len: st[3] };
  G.beard = g ? (BEARDS.find(b => b[0] === L.beard)?.[2] || 0) : 0;
  const bt = L.build ?? .5; G.muscle = lerp(B.muscle, bt); G.weight = lerp(B.weight, bt) + (L.weightUp || 0);
  G.muscle = Math.max(.05, Math.min(1, G.muscle)); G.weight = Math.max(.05, Math.min(1, G.weight));
  if (L.age != null) G.age = L.age;
  if (L.grey) G.hairCol = G.hairCol.map((c, i) => c + ([.64, .63, .61][i] - c) * L.grey);
  // the creator dresses you in its tunic, breeches and boots and nothing the roll gave (no cloak, scarf, basket or apron)
  const D = { skirt: null, ...DRESS_FLAGS }; for (const k of GARMENTS) D[k] = null;
  D.tunic = rgb(L.tunic ?? TUNICS[1]); D.trousers = rgb(L.breeches ?? BREECHES[0]); D.boots = rgb(L.boots ?? BOOTS[0]); D.belt = [.3, .2, .12];
  // the arms at rest are lifted a little from the sides on a heavier, stronger body (a smaller pose.arm than people.js's .73), so the hands fall by the thighs and not before them
  G.dress = D; G.pose = { arm: +(L.arm ?? (.73 - .1 * g - .45 * Math.max(0, G.weight - .45) - .2 * Math.max(0, G.muscle - .6))).toFixed(3) }; G.scar = null;
  G.height = heightFor(G, L.metres ?? lerp(B.metres, L.tall ?? .5));
  return G;
}
export const rangeOf = (people, body) => HBP[people].body[body === 'woman' ? 'f' : 'm'].metres;

// ——— the stage: the body standing at rest (people.js's own pose, the arms down), three lights as the sheet's portrait has them
function lights(scene, o = {}) {
  scene.add(new THREE.HemisphereLight(0xf4ead8, 0x4a3a28, o.lit ? .55 : .8));
  const key = new THREE.DirectionalLight(0xffe2b8, o.lit ? 3.2 : 2.8); key.position.set(-2.2, 3.4, 3.2); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa8c4ff, o.lit ? 2.4 : 1.1), rim2 = new THREE.DirectionalLight(0xffd8a0, o.lit ? .8 : .4); rim.position.set(2.4, 2.6, -2.8); rim2.position.set(-2.6, 1.2, -2.4); scene.add(rim, rim2);
  return key;
}
const trisOf = root => { let t = 0; root.traverse(m => { if (m.isMesh && m.visible) { const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return Math.round(t); };
function body(G) { const P = makePerson(G); P.root.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); P.root.updateMatrixWorld(true); return P; }
const headAt = P => { const b = P.byName['head'] || P.byName['neck02'] || P.byName['neck01']; return b.getWorldPosition(new THREE.Vector3()); };

// the live portrait (the bronze window, Michael's C on #1363): its own renderer on the page's canvas; draw(yaw) turns it
export function portrait(canvas, G, o = {}) {
  const W = canvas.width, H = canvas.height, R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setClearColor(0, 0);
  const scene = new THREE.Scene(), P = body(G); scene.add(P.root); P.root.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  const key = lights(scene, { lit: true }); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 2.3, bottom: -.2, near: .5, far: 9 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(.75, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .55 })); fl.receiveShadow = true; scene.add(fl);
  const stature = statureOf(G), cam = new THREE.PerspectiveCamera(18, W / H, .5, 30), fitH = (o.span || stature + .5), dist = fitH / 2 / Math.tan(THREE.MathUtils.degToRad(9)) * Math.max(1, (H / W) / 1.6 * .62 + .38), aim = V(0, fitH / 2 - .2, 0);
  const draw = yaw => { cam.position.set(Math.sin(yaw) * dist, aim.y + .05 * dist, Math.cos(yaw) * dist); cam.lookAt(aim); R.render(scene, cam); };
  R.info.autoReset = false; R.info.reset(); draw(o.yaw ?? -.3);
  return { tris: trisOf(P.root), calls: R.info.render.calls, stature: +stature.toFixed(3), draw };
}

// one offscreen renderer for every picture on the strips; each picture is drawn once into its own 2D canvas and its body let go
let OFF = null;
function off(W, H) { if (!OFF) { OFF = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); OFF.setPixelRatio(1); OFF.toneMapping = THREE.ACESFilmicToneMapping; OFF.setClearColor(0, 0); }
  OFF.setSize(W, H, false); return OFF; }
// a picture: frame 'full' (the whole body, `span` metres of height so that a strip compares statures) or 'head' (the head and shoulders);
// ink: the body's own outline filled with one ink (the silhouettes), the hair cards' alpha kept so the hair keeps its edge
export function picture(G, o = {}) {
  const W = o.w || 160, H = o.h || 320, R = off(W, H), scene = new THREE.Scene(), t0 = performance.now(), P = body(G); scene.add(P.root); lights(scene);
  const stature = statureOf(G), cam = new THREE.PerspectiveCamera(o.frame === 'head' ? 14 : 16, W / H, .3, 40), yaw = o.yaw ?? -.25;
  let aim, dist;
  if (o.frame === 'head') { const h = headAt(P); aim = V(h.x, h.y + .04, h.z); dist = (o.fit || .44) / 2 / Math.tan(THREE.MathUtils.degToRad(7)); }
  else { const span = o.span || stature + .2; aim = V(0, span / 2, 0); dist = span / 2 / Math.tan(THREE.MathUtils.degToRad(8)); }
  cam.position.set(aim.x + Math.sin(yaw) * dist, aim.y + (o.frame === 'head' ? .02 : .03) * dist, aim.z + Math.cos(yaw) * dist); cam.lookAt(aim);
  if (o.frame === 'head') { const f = new THREE.DirectionalLight(0xfff0dc, 1.6); f.position.copy(cam.position).add(V(0, .6, 0)); f.target.position.copy(aim); scene.add(f, f.target); }
  R.info.autoReset = false; R.info.reset(); R.render(scene, cam);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.drawImage(R.domElement, 0, 0);
  if (o.ink) { const im = x.getImageData(0, 0, W, H), d = im.data, c = o.ink; for (let i = 0; i < d.length; i += 4) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = d[i + 3] > 40 ? Math.min(255, d[i + 3] * 1.4) : 0; } x.putImageData(im, 0, 0);
    // the silhouette's area and its widest row, so the five builds can be told apart by number as well as by eye
    let area = 0, wide = 0; for (let y = 0; y < H; y++) { let n = 0; for (let xx = 0; xx < W; xx++) if (d[(y * W + xx) * 4 + 3] > 128) n++; area += n; if (n > wide) wide = n; } o.out = { area, wide }; }
  const tris = trisOf(P.root); scene.remove(P.root);
  return { canvas: cv, tris, stature: +stature.toFixed(3), ms: Math.round(performance.now() - t0), ...(o.out || {}) };
}
export const INK = [62, 40, 22], RUBRIC = [122, 31, 16];
