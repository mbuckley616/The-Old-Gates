/* global THREE */
// Varek, as a body (Session 3430). Until now he was a voice (game/opening.js) and writing; his words on the writers'
// card about his first conversation with you, 23 Dec 2026: "I also really want to see Varek in the flesh."
//
// What he looks like is the canon's and nobody else's (docs/lore_canon.md, the peoples' table and Part III 3.2; the
// catalogue's verdict on OG-013 and OG-086, docs/art/catalogue.csv): Old Blood raised a Gatelander, so short, slight,
// grey-pale, black-haired, grey-eyed, in plain dark charcoal clothes, and "never a dark lord": the two concept sheets
// draw a tall bald wraith in a floating robe, and of them only the small things are taken. Those are the marks at his
// wrist (pale raised lines under the skin, branching like veins, hidden by the cuff and by the hand he rests over it),
// the long handwritten list he handles with care (here a long narrow book, worn, as the room's drafts have it: "a
// worn notebook from his coat"), and how he carries himself: patience. He does not age: a man of about forty, tired.
//
// For whoever seats him somewhere (Session 3431 does):
//   const v = buildVarek({ pose: 'sit', seat: 0.45, table: 0.76 });   // or { pose: 'stand' }, the default
//   G.scene.add(v.root);
//   v.anim.update(dt, { x, y, z, yaw, vx: 0, vz: 0, look: p.headPos(vec) });   // every frame, as a villager's is
//   v.anim.play('read');   // 'read' (takes the list out and reads until told otherwise), 'fold' (puts it away),
//                          // 'palm' (turns a hand over and looks at the wrist), 'regard' (the head to one side),
//                          // 'touch' (a hand to where the list is kept)
// `v` is what buildHuman returns (root, mesh, bones, list, rest, defs, spec), with `anim` in place of a HumanAnim.
// Seated, (x, z) is where his hips are and y the floor under his feet; `seat` is the bench's top over that floor and
// `table` the table's (leave it out and his hands lie in his lap); he faces `yaw` as every body does. v.anim.pose may
// be changed at any time. Or let this module keep him: add a row to STANDS under a world flag of your own and set
// that flag in your jump-in (see `varek`, game/jumps.js); he is then an actor who is nobody's enemy and cannot be hit.
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { Actor } from './actor.js';
import { buildHuman, Builder, HUMAN_BONES, bodyMaterial } from './rig.js';
import { HumanAnim } from './anim.js';
import { lambert, RIM } from '../render/shared.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, lerp, rng } from '../core/util.js';
import { ART, LOOK_ART, ownArt, Rags } from './varek-art.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const COAT = 0x3a3b40, COAT_D = 0x26272a, COAT_L = 0x494a50, SCARF = 0x55575d, SCARF_L = 0x62646b, SKIN = 0xa3a09d, LID = 0x8e8884, HAIR = 0x0c0b0e, PALE = 0xe6e3da, SHADE = 0x8f8482;
/* how tall he stands beside you (you are 1): about 1.64 m to your 1.83 */
export const SCALE = 0.9;
export const LOOK = { skin: SKIN, hair: SKIN /* his hair and his brows are his own, below */, hairStyle: 'bald', eyes: 0xb4afa7, tunic: COAT, sleeve: COAT, trousers: 0x2a2b2f, boots: 0x17161a, bootTop: 0.3,
  leather: COAT, trim: COAT, bulk: 0.84, shoulders: 0.9, skirt: null };

// ---- what is his own, over the common body: one skinned mesh on the same bones
function own(rig) {
  const s = rig.spec, k = s.bulk, ax = 0.2 * s.shoulders, HS = s.headScale || 1.14, B = new Builder(HUMAN_BONES), H = ['head', 1];
  /* a thin raised line from a to b */
  const vein = (a, b, w, c = PALE, r = 0.0011) => { const dy = Math.abs(b[1] - a[1]), o = dy > Math.abs(b[2] - a[2]) && dy > Math.abs(b[0] - a[0]) ? {} : Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]) ? { u: [1, 0, 0], v: [0, 1, 0] } : { u: [0, 1, 0], v: [0, 0, 1] };
    B.tube([{ p: a, ru: r, rv: r, w, c }, { p: b, ru: r, rv: r, w, c }], { seg: 4, ...o }); };

  // the head. Black hair, straight, parted on his left and combed across, so it stands lower over the right brow; kept
  // behind the ears and cut above the collar. No beard: nobody else in the game is both dark and clean-shaven
  B.xf = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS];
  /* (the hair is one shell whose edge is drawn up to the hairline, not cut along it: a cut follows the shell's own
     squares and leaves steps) */
  const head = B.xf, line = (x) => clamp(1.75 - x * 0.22, 1.737, 1.766), temple = (y) => -0.036 + Math.max(0, 1.752 - y) * 0.52;
  B.xf = (x, y, z) => (z < temple(y) && y < line(x) ? head(x, line(x), z) : y < 1.672 && z < 0.03 ? head(x, 1.672, z) : head(x, y, z));
  B.ellipsoid([0, 1.716, 0.012], [0.09, 0.104, 0.11], HAIR, H, { ws: 32, hs: 20 });
  B.xf = head;
  B.ellipsoid([0, 1.655, 0.048], [0.08, 0.084, 0.064], HAIR, ['head', 0.85, 'neck', 0.15], { ws: 14, hs: 8, keep: (x, y, z) => z > 0.026 });
  /* his brows: thin, dark and level (the common face's are left the skin's colour, a ridge under these) */
  for (const sx of [1, -1]) B.tube([{ p: [0.013 * sx, 1.7135, -0.0915], ru: 0.0016, rv: 0.0022, w: H, c: HAIR }, { p: [0.03 * sx, 1.7165, -0.0925], ru: 0.0016, rv: 0.0026, w: H, c: HAIR }, { p: [0.045 * sx, 1.7138, -0.0912], ru: 0.0016, rv: 0.0018, w: H, c: HAIR }], { seg: 5, u: [0, 1, 0], v: [0, 0, 1] });
  /* grey eyes under heavy lids, and the dark under them of a man who has not slept well in a long while */
  for (const sx of [1, -1]) {
    B.ellipsoid([0.031 * sx, 1.6895, -0.0862], [0.0068, 0.0066, 0.0036], 0x6f7f8a, H, { ws: 8, hs: 5 });
    B.ellipsoid([0.031 * sx, 1.6895, -0.0885], [0.0027, 0.0028, 0.0016], 0x09090b, H, { ws: 6, hs: 4 });
    B.ellipsoid([0.031 * sx, 1.6962, -0.081], [0.0136, 0.005, 0.0093], LID, H, { ws: 8, hs: 4 });
    B.ellipsoid([0.031 * sx, 1.6806, -0.0822], [0.0122, 0.003, 0.006], SHADE, H, { ws: 8, hs: 4 });
  }
  /* a straighter, narrower nose than the common face has, and a thin level mouth */
  B.ellipsoid([0, 1.679, -0.0835], [0.0052, 0.021, 0.0088], SKIN, H, { ws: 6, hs: 6 });
  B.box([0, 1.6095, -0.0795], [0.0185, 0.0022, 0.004], 0x7d625e, H);
  B.xf = null;

  // a plain coat to above the knee, buttoned up the breast, its shoulders cut to slope; and a grey wool scarf wound
  // once round the neck with an end tucked down the front: he is cold (canon, Part III 3.2)
  const CW = ['chest', 0.65, 'neck', 0.35], yoke = (c) => (c > 0.75 ? ['chest', 0.75, 'armR', 0.25] : c < -0.75 ? ['chest', 0.75, 'armL', 0.25] : ['chest', 1]);
  const side = (h, t) => (c) => (Math.abs(c) < 0.3 ? ['hips', h, 'thighR', t / 2, 'thighL', t / 2] : c > 0 ? ['hips', h, 'thighR', t] : ['hips', h, 'thighL', t]);
  const SK = [[1.497, 0.085, 0.074, 0.004, CW], [1.48, 0.178, 0.088, 0.002, yoke], [1.448, 0.222, 0.1, 0, yoke], [1.4, 0.176, 0.112, 0, ['chest', 1]], [1.36, 0.165, 0.112, 0, ['chest', 1]],
    [1.27, 0.148, 0.106, 0, ['spine', 0.4, 'chest', 0.6]], [1.18, 0.131, 0.098, 0, ['spine', 1]], [1.1, 0.136, 0.1, 0, ['hips', 0.5, 'spine', 0.5]], [1.03, 0.166, 0.127, 0, ['hips', 1]],
    [0.92, 0.196, 0.14, 0, side(0.75, 0.25)], [0.76, 0.202, 0.15, 0.004, side(0.35, 0.65)], [0.63, 0.203, 0.153, 0.006, side(0.18, 0.82)]];
  B.tube([...SK.map((r) => ({ p: [0, r[0], r[3]], ru: r[1], rv: r[2], w: r[4], c: COAT })), { p: [0, 0.618, 0.006], ru: 0.197, rv: 0.147, w: side(0.18, 0.82), c: COAT_D, capC: 0x0e0e10 }], { seg: 16, cap: 'end' });
  /* where the coat closes, down its front, and four buttons up the breast: dull horn, nothing that shines */
  const mid = (r) => (typeof r[4] === 'function' ? r[4](0) : r[4]), frontAt = (y) => { for (let i = 0; i < SK.length - 1; i++) { const a = SK[i], b = SK[i + 1]; if (y <= a[0] && y >= b[0]) { const t = (a[0] - y) / (a[0] - b[0]); return [lerp(a[2] - a[3], b[2] - b[3], t), mid(t < 0.5 ? a : b)]; } } return [0.1, ['hips', 1]]; };
  for (let i = 2; i < SK.length - 1; i++) { const a = SK[i], b = SK[i + 1];
    B.tube([{ p: [0.014, a[0], a[3] - a[2] - 0.001], ru: 0.0028, rv: 0.0016, w: mid(a), c: COAT_D }, { p: [0.014, b[0], b[3] - b[2] - 0.001], ru: 0.0028, rv: 0.0016, w: mid(b), c: COAT_D }], { seg: 4 }); }
  for (const y of [1.385, 1.295, 1.205, 1.115]) { const [z, w] = frontAt(y); B.ellipsoid([0.014, y, -z - 0.0015], [0.0085, 0.0085, 0.004], 0x4d4e54, w, { ws: 6, hs: 4 }); }
  B.tube([{ p: [0, 1.484, 0.006], ru: 0.074, rv: 0.07, w: CW, c: SCARF }, { p: [0, 1.5, 0.006], ru: 0.09, rv: 0.085, w: CW, c: SCARF }, { p: [0, 1.518, 0.007], ru: 0.092, rv: 0.086, w: CW, c: SCARF_L },
    { p: [0, 1.538, 0.008], ru: 0.086, rv: 0.081, w: CW, c: SCARF }, { p: [0, 1.552, 0.008], ru: 0.068, rv: 0.066, w: CW, c: SCARF }, { p: [0, 1.548, 0.008], ru: 0.058, rv: 0.058, w: CW, c: 0x121214 }], { seg: 12, cap: false });
  B.tube([{ p: [-0.034, 1.5, -0.078], ru: 0.03, rv: 0.012, w: ['chest', 1], c: SCARF }, { p: [-0.04, 1.44, -0.108], ru: 0.031, rv: 0.01, w: ['chest', 1], c: SCARF_L }, { p: [-0.044, 1.355, -0.119], ru: 0.029, rv: 0.008, w: ['chest', 1], c: SCARF }, { p: [-0.045, 1.335, -0.118], ru: 0.027, rv: 0.006, w: ['chest', 1], c: SCARF_L }], { seg: 8 });
  /* the sleeves are cut long: a cuff that comes down over the wrist and what is at it */
  for (const sd of [1, -1]) {
    const S = sd > 0 ? 'R' : 'L', x0 = ax * sd, F = ['fore' + S, 1], W = ['fore' + S, 0.6, 'hand' + S, 0.4], Hn = ['hand' + S, 1];
    B.tube([{ p: [x0, 1.0, 0], ru: 0.0405, rv: 0.043, w: F, c: COAT }, { p: [x0, 0.935, 0], ru: 0.043, rv: 0.046, w: ['fore' + S, 0.8, 'hand' + S, 0.2], c: COAT },
      { p: [x0, 0.898, 0], ru: 0.044, rv: 0.0475, w: W, c: COAT_L }, { p: [x0, 0.9, 0], ru: 0.031, rv: 0.035, w: W, c: 0x0e0e10 }], { seg: 8, cap: false });
    /* the marks (canon Part III, "under the skin": pale raised lines, branching like veins, at the wrist and the back of
       the hand). On the heel of the hand, the palm's side, which lies against the thigh while the arm hangs; and
       fainter across the back of the hand */
    const xi = x0 - sd * 0.0335, xo = x0 + sd * 0.026;
    vein([xi, 0.9, 0], [xi + sd * 0.004, 0.868, 0.002], Hn); vein([xi, 0.9, -0.012], [xi + sd * 0.005, 0.874, -0.02], Hn); vein([xi, 0.9, 0.012], [xi + sd * 0.005, 0.878, 0.021], Hn);
    vein([xi + sd * 0.002, 0.886, -0.006], [xi + sd * 0.002, 0.886, 0.009], Hn);
    vein([xo, 0.898, 0], [xo - sd * 0.003, 0.845, -0.004], Hn, 0xd3cfc7, 0.0009); vein([xo, 0.898, -0.012], [xo - sd * 0.004, 0.852, -0.026], Hn, 0xd3cfc7, 0.0009); vein([xo, 0.898, 0.012], [xo - sd * 0.004, 0.856, 0.024], Hn, 0xd3cfc7, 0.0009);
  }
  const m = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  m.bind(rig.mesh.skeleton, rig.mesh.bindMatrix); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
/* The right wrist with the sleeve drawn back from it: a hand's length of bare forearm over the cuff, the cloth pushed up
   in a fold above it, and on the inside of the wrist the marks whole. It hangs on the hand's bone, so its inside is
   the palm's side however the hand is turned, and it is drawn out from the wrist as the sleeve goes back (scale.y) */
function bareWrist(rig, SKIN, COAT, COAT_L) {
  const ax = 0.2 * rig.spec.shoulders, B = new Builder(HUMAN_BONES), W = ['handR', 1], y0 = 0.9;
  B.tag = 'bare';
  B.tube([{ p: [ax, y0 - 0.004, 0], ru: 0.0455, rv: 0.049, w: W, c: SKIN }, { p: [ax, y0 + 0.05, 0], ru: 0.0465, rv: 0.05, w: W, c: SKIN }, { p: [ax, y0 + 0.088, 0], ru: 0.0475, rv: 0.051, w: W, c: SKIN },
    { p: [ax, y0 + 0.09, 0], ru: 0.055, rv: 0.058, w: W, c: COAT_L }, { p: [ax, y0 + 0.108, 0], ru: 0.056, rv: 0.059, w: W, c: COAT }, { p: [ax, y0 + 0.118, 0], ru: 0.047, rv: 0.05, w: W, c: COAT }], { seg: 10, cap: false });
  const xi = ax - 0.047, L = (y, z, y2, z2, r = 0.0013) => { const a = [xi + Math.abs(z) * 0.012, y0 + y, z], b = [xi + Math.abs(z2) * 0.012, y0 + y2, z2], along = Math.abs(y2 - y) > Math.abs(z2 - z);
    B.tube([{ p: a, ru: r, rv: r, w: W, c: PALE }, { p: b, ru: r, rv: r, w: W, c: PALE }], along ? { seg: 4 } : { seg: 4, u: [1, 0, 0], v: [0, 1, 0] }); };
  /* a stem up the middle of the wrist and one to each side, forking as veins do, crossed by short strokes as a script's are */
  L(0, 0, 0.03, 0.002); L(0.03, 0.002, 0.056, -0.003); L(0.056, -0.003, 0.084, 0);
  L(0.002, -0.014, 0.026, -0.018); L(0.026, -0.018, 0.05, -0.013); L(0.05, -0.013, 0.08, -0.021);
  L(0.002, 0.014, 0.022, 0.019); L(0.022, 0.019, 0.046, 0.014); L(0.046, 0.014, 0.078, 0.022);
  L(0.03, 0.002, 0.044, 0.014); L(0.056, -0.003, 0.068, -0.016); L(0.016, -0.016, 0.03, 0.002);
  L(0.014, -0.008, 0.014, 0.01); L(0.04, -0.01, 0.04, 0.004); L(0.064, -0.002, 0.064, 0.016); L(0.074, -0.012, 0.074, -0.002);
  const r = rig.rest.handR, g = B.piece('bare', (q) => [q[0] - ax, q[1] - y0, q[2]]), m = new THREE.Mesh(g, bodyMaterial());
  m.position.set(ax - r.x, y0 - r.y, -r.z); m.castShadow = true; m.frustumCulled = false; m.visible = false;
  rig.bones.handR.add(m);
  return m;
}
/* The list: thousands of names in one long narrow book, its covers worn pale at the edges. It opens flat about its
   spine; local x lies across the open pages, y stands out of them and +z is the foot of the page, toward the reader.
   "The handwriting at the top is neat and careful ... by the bottom it is barely legible" (canon): the left page is
   ruled even, the right goes ragged as it goes down, and its foot is empty. "He left space below it." */
const BW = 0.074, BH = 0.19, BT = 0.013;
let _bookMat = null;
function buildList() {
  const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const box = (w, h, d, x, y, z, hex, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return col(g, hex); };
  const join = (parts) => { const pos = [], c = []; for (const p of parts) { pos.push(...p.attributes.position.array); c.push(...p.attributes.color.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  if (!_bookMat) _bookMat = lambert({ vertexColors: true }, { key: 'dull', fpars: '#define RIM_K 0.2', flight: RIM });
  const R = rng('varek:list'), INK = 0x2a2622;
  const leaf = (sx) => {
    /* the hinge is at the top of the pages, so that shut, the two leaves lie page to page */
    const parts = [box(BW, 0.004, BH, sx * BW / 2, 0.002 - BT, 0, 0x3a2c22), box(BW - 0.006, 0.0012, BH - 0.008, sx * BW / 2, -BT - 0.0002, 0, 0x5a4636),
      box(BW - 0.007, BT - 0.0045, BH - 0.012, sx * (BW / 2 - 0.0015), -(BT - 0.0045) / 2 - 0.0004, 0, 0xcabf9f), box(BW - 0.008, 0.0006, BH - 0.013, sx * (BW / 2 - 0.0015), -0.0002, 0, 0xd9cfb2)];
    const rows = 17, z0 = -BH / 2 + 0.014, dz = (BH - 0.028) / (rows - 1), last = sx > 0 ? 11 : rows;
    for (let i = 0; i < last; i++) {
      /* how far gone the hand is: nothing on the left page, more with every line down the right */
      const bad = sx > 0 ? i / 10 : 0; let x = 0.008 + R() * 0.002 * bad;
      while (x < BW - 0.014) { const len = Math.min(0.007 + R() * 0.012, BW - 0.012 - x); parts.push(box(len, 0.0005, 0.0022 + bad * 0.0012, sx > 0 ? x + len / 2 : -BW + 0.006 + x + len / 2, 0.0003, z0 + i * dz + (R() - 0.5) * 0.004 * bad, INK, (R() - 0.5) * 0.5 * bad)); x += len + 0.004 + R() * 0.004 + bad * R() * 0.01; if (bad > 0.6 && R() < 0.3) break; }
    }
    const m = new THREE.Mesh(join(parts), _bookMat); m.castShadow = true; return m;
  };
  const book = new THREE.Group(), left = leaf(-1), right = leaf(1);
  /* a page being turned, seen only while it turns */
  const page = new THREE.Mesh(join([box(BW - 0.008, 0.0005, BH - 0.013, BW / 2 - 0.0015, 0, 0, 0xd9cfb2)]), _bookMat); page.visible = false;
  /* a leaf torn out of it, which the hand that tore it carries (VarekAnim, `tear`) */
  const loose = new THREE.Mesh(join([box(BW - 0.008, 0.0006, BH - 0.013, 0, 0, 0, 0xd9cfb2)]), _bookMat); loose.visible = false;
  book.add(left, right, page); book.visible = false; book.userData = { left, right, page, loose, faces: null };
  /* What is written on the two open pages, as a picture (a canvas, twice as wide as a page is): laid over the ruled
     strokes for as long as it is set, so that a view brought close reads what a scene has put there. `null` takes it off */
  book.face = (canvas, level = 0.5) => {
    const U = book.userData;
    if (!canvas) { if (U.faces) for (const m of U.faces) m.visible = false; return; }
    if (!U.faces) {
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const mat = new THREE.MeshBasicMaterial({ map: tex }); U.faces = [-1, 1].map((sx) => {
        const g = new THREE.PlaneGeometry(BW - 0.008, BH - 0.013); g.rotateX(-Math.PI / 2); g.translate(sx * (BW / 2 - 0.0015), 0.0012, 0);
        const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (sx > 0 ? 0.5 : 0));
        const m = new THREE.Mesh(g, mat); (sx > 0 ? right : left).add(m); return m; });
      U.tex = tex; U.mat = mat;
    }
    if (U.tex.image !== canvas) U.tex.image = canvas; U.tex.needsUpdate = true; U.mat.color.setScalar(level); for (const m of U.faces) m.visible = true;
  };
  return book;
}

/* Which Varek. Michael saw both and chose, 23 Dec 2026: "The Concept-Art Varek is WAY better. Plain one is not the one
   I want." So he is the one of the two concept sheets (actors/varek-art.js) wherever he is built, and the plain man of
   the canon (LOOK, `own`, above) is kept here unused: nothing in the game asks for him. (`o.plain` still builds him, for
   whoever wants to see what was turned down; `o.art` is no longer read.) Session 3445 */
export function buildVarek(o = {}) {
  const art = !o.plain, rig = buildHuman({ ...(art ? LOOK_ART : LOOK), ...(o.look || {}) });
  rig.art = art;
  rig.own = art ? ownArt(rig) : own(rig); rig.root.add(rig.own);
  rig.bare = bareWrist(rig, art ? ART.skin : SKIN, art ? ART.robe : COAT, art ? ART.robeL : COAT_L);
  rig.book = buildList(); rig.root.add(rig.book); rig.root.add(rig.book.userData.loose);
  rig.anim = new VarekAnim(rig, o);
  rig.update = (dt, s) => rig.anim.update(dt, s); rig.play = (name) => rig.anim.play(name);
  return rig;
}

// ---- how he holds himself and what his hands do
/* Standing at ease his hands are folded low before him, the left laid over the right wrist: the habit of a man with
   something at his wrist. Walking, they are clasped behind his back. Places are in the body's own space as it stands
   (x to his right hand, y up from his feet at a height of 1.8, -z before him): the right wrist, the way that hand's
   thumb side points, and the left wrist */
const EASE = { r: [0.062, 0.965, -0.172], d: [-1, -0.12, -0.12], l: [-0.036, 0.992, -0.202] };
const BACK = { r: [0.05, 1.0, 0.135], d: [-0.9, -0.1, 0.4], l: [-0.055, 1.025, 0.14] };
const LAP = { r: [0.07, 1.035, -0.22], d: [-1, 0, -0.15], l: [-0.03, 1.055, -0.25] };
/* where the list is kept, over the heart inside the coat: the right hand goes there for it, palm to the breast */
const BREAST = { r: [0.0, 1.275, -0.158], d: [0, 1, 0] };
/* reading: the book lies open on the left hand before the breastbone and the right follows the lines */
const READ = { l: [-0.115, 1.2, -0.29], pass: [0.035, 1.24, -0.3], open: [0.115, 1.235, -0.265], dn: [-1, 0.05, -0.1] };
const PALM = { r: [0.07, 1.23, -0.3], mid: [0, 0.25, -1], up: [1, 0.12, -0.22], l: [0.0, 1.195, -0.32] };
export const GESTURES = { read: 3.4, fold: 3.1, palm: 5.8, regard: 3.4, touch: 3.2 };
/* What he does with the list once it is open (Session 3445: Michael, 23 Dec 2026, "we do a lot of 'telling' and not
   enough 'showing'"): each a few seconds, begun with `anim.act(name, o)` and done one after another. Seconds each
   takes; a `leaf` is that long for every page turned */
export const ACTS = { leaf: 0.42, write: 1.5, strike: 0.9, blot: 1.2, tear: 1.3, lay: 1.7, shut: 0.6 };
/* and how the open list is held between them, until told otherwise (`anim.hold(name)`): 'still' (open, his eyes on
   whoever he is given to look at), 'finger' (shut on one finger to keep the place: he is not reading), 'show' (turned
   round and put forward, for someone opposite to read), 'shut' (closed in the hand), or nothing: he reads */
export const HOLDS = ['still', 'finger', 'show', 'shut'];
const HIPY = 0.98, KNEE = 0.51, THIGH = 0.43;
const _a = new V3(), _b = new V3(), _c = new V3(), _look = new V3(), _q = new QT(), _q2 = new QT(), _E = new THREE.Euler(), _m = new THREE.Matrix4(), _x = new V3(), _y = new V3(), _z = new V3();
const mix = (out, a, b, t) => out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
/* the book's lie in the body's space: put away, flat to the breast with its foot down; read, open to his face */
const frame = (x, y, z) => new QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(...x), new V3(...y).normalize(), new V3(...z).normalize()));
const Q_SHOW = frame([-1, 0, 0], [0, 0.64, -0.77], [0, -0.77, -0.64]), _UP = new V3(0, 1, 0);
const Q_STOW = frame([-1, 0, 0], [0, 0, -1], [0, -1, 0]), Q_READ = frame([1, 0, 0], [0, 0.82, 0.572], [0, -0.572, 0.82]), Q_TABLE = frame([1, 0, 0], [0, 0.97, 0.243], [0, -0.243, 0.97]);

export class VarekAnim {
  constructor(rig, o = {}) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.art = !!rig.art; this.scale = o.scale || (this.art ? ART.scale : SCALE);
    this.pose = o.pose === 'sit' ? 'sit' : 'stand'; this.seat = o.seat ?? 0.45; this.table = o.table ?? null;
    this.h = new HumanAnim(rig, { scale: this.scale, r: o.r || rng('varek:breath'), float: this.art ? ART.float : 0 });
    /* the rags that hang from him: points in the world, so their mesh is put beside his body's root, not under it */
    this.rags = this.art ? new Rags(rig, this.scale) : null; this.glide = 0;
    this.t = 0; this.g = null; this.gt = 0; this.next = null; this.out = 0; this.open = 0; this.ref = 0; this.lie = 0; this.bare = 0; this.walk = 0; this.sit = this.pose === 'sit' ? 1 : 0;
    this.reading = false; this.turn = -1; this.turnT = 6; this.tilt = 0; this.glance = 0;
    this.keep = null; this.doing2 = null; this.acts = []; this.openK = 1; this.showK = 0; this.loose = 0; this.back = false; this.rate = 1; this.gave = false;
    this.R = new V3(...EASE.r); this.D = new V3(...EASE.d).normalize(); this.L = new V3(...EASE.l);
    this.key = [0, 0, 0, 0, 0, 0, -1, 0, 0, 0]; this.left = [0, 0, 0]; this.A = { keys: [this.key], t: 0, def: {}, left: this.left, snap: 9 };
    this.s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: this.A, gesture: null, look: null };
  }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  hand(side, out) { return out.setFromMatrixPosition((side > 0 ? this.b.handR : this.b.handL).matrixWorld); }
  /* what he is doing with his hands, or null */
  get doing() { return this.g || (this.doing2 ? this.doing2.name : this.reading ? 'reading' : null); }
  /* how the open list is held from now on (HOLDS), or null to read it */
  hold(name) { this.keep = HOLDS.includes(name) ? name : null; }
  /* something done with the open list (ACTS), after whatever is already asked for; `o`: n and dir (pages, and 1 on or
     -1 back) for a leaf, `blind` (his eyes stay where they were), `sleeve` (a blot with the cuff), `then` (the hold it
     leaves), `k` (how much of its time it takes: under 1 is a man in a hurry). Answers with the seconds it takes */
  act(name, o = {}) { if (!ACTS[name]) return 0; const n = Math.max(1, o.n | 0 || 1), k = o.k > 0 ? o.k : 1, dur = ACTS[name] * (name === 'leaf' ? n : 1) * k; this.acts.push({ ...o, name, n, dur, each: ACTS[name] * k, t: 0 }); return dur; }
  /* the list in his hand and open at once, with nothing shown of taking it out (for one who is found already holding it) */
  take() { this.g = null; this.next = null; this.reading = true; this.openK = 1; this.acts.length = 0; this.doing2 = null; this.loose = 0; }
  /* and gone from his hands at once */
  drop() { this.g = null; this.next = null; this.reading = false; this.acts.length = 0; this.doing2 = null; this.keep = null; this.loose = 0; this.showK = 0; }
  /* the seconds until everything asked of his hands is done */
  get busy() { let t = this.g ? (GESTURES[this.g] - this.gt) / this.rate : 0; if (this.next) t += GESTURES[this.next] / this.rate; if (this.doing2) t += this.doing2.dur - this.doing2.t; for (const a of this.acts) t += a.dur; return t; }
  /* begins a gesture. One already under way is finished first; with the list out, anything but 'fold' puts it away first */
  play(name) {
    if (!GESTURES[name]) return false;
    if (name === 'read' && (this.reading || this.g === 'read')) return true;
    if (name === 'fold' && !this.reading && this.g !== 'read') return false;
    if (name === 'fold') { this.acts.length = 0; this.doing2 = null; this.loose = 0; }
    if (this.g) { this.next = name; return true; }
    if (this.reading && name !== 'fold') { this.next = name; name = 'fold'; }
    this.g = name; this.gt = 0; return true;
  }
  // s: what a villager's body is given (x, y, z, yaw, vx, vz, look), and `pose` to change how he is
  update(dt, s) {
    const b = this.b, sc = this.scale, st = this.s;
    if (s.pose) this.pose = s.pose;
    this.t += dt;
    st.x = s.x; st.y = s.y; st.z = s.z; st.yaw = s.yaw; st.vx = s.vx || 0; st.vz = s.vz || 0;
    const sit = this.sit = damp(this.sit, this.pose === 'sit' ? 1 : 0, 6, dt), v = Math.hypot(st.vx, st.vz) / sc, art = this.art;
    this.walk = damp(this.walk, v > 0.25 && !this.g && !this.reading && !art ? 1 : 0, 4, dt);
    /* the one of the sheets does not walk: he hangs a hand's breadth over the ground and is carried, leaning into it */
    if (art) { this.glide = damp(this.glide, sat(v / 1.1), 3, dt); st.vx = 0; st.vz = 0; this.h.float = ART.float * (1 - sit); }
    /* seated: how far the hips come down, and the table's top in the standing body's measure */
    const hipY = this.seat / sc + 0.12, drop = (HIPY - hipY) * sit, top = this.table === null ? null : this.table / sc + drop;
    /* work that is done before the breast is done over the table instead, where there is one */
    const lift = top === null ? 0 : Math.max(0, top + 0.05 - READ.l[1]) * sit;

    // ---- where the hands rest
    const R = this.R, D = this.D, L = this.L;
    mix(R, EASE.r, BACK.r, this.walk); mix(D, EASE.d, BACK.d, this.walk); mix(L, EASE.l, BACK.l, this.walk);
    if (sit > 0.001) {
      if (top === null) { R.lerp(_a.set(...LAP.r), sit); D.lerp(_a.set(...LAP.d), sit); L.lerp(_a.set(...LAP.l), sit); }
      else { R.lerp(_a.set(0.075, top + 0.03, -0.37), sit); D.lerp(_a.set(-1, 0, -0.1), sit); L.lerp(_a.set(-0.035, top + 0.05, -0.395), sit); }
    }
    let lean = 0.02 + 0.1 * sit * (top === null ? 0.4 : 1) + 0.09 * this.glide, twist = Math.sin(this.t * 0.23) * 0.03 * (1 - sit), tilt = 0, look = s.look || null, own = 0;

    // ---- a gesture under way
    let g = this.g, t = this.gt;
    if (g) { t = this.gt += dt * this.rate; if (t >= GESTURES[g]) { if (g === 'read') { this.reading = true; this.openK = 1; this.turnT = 5 + (this.t % 3); } if (g === 'fold') this.reading = false; this.g = g = null; if (this.next) { const n = this.next; this.next = null; this.play(n); g = this.g; t = this.gt; } } }
    if (g) this.showK = damp(this.showK, 0, 6, dt);
    let out = this.reading ? 1 : 0, open = this.reading ? 1 : 0, ref = this.reading ? 1 : 0, lie = this.reading ? 1 : 0, bare = 0;
    const rl = _b.set(READ.l[0], READ.l[1] + lift, READ.l[2] - 0.05 * (lift > 0 ? 1 : 0)), ro = _c.set(READ.open[0], READ.open[1] + lift, READ.open[2] - 0.05 * (lift > 0 ? 1 : 0));
    if (g === 'read') {
      /* the right hand to the breast and in; out with the book, across to the left hand, which takes it; then the right
         opens it and settles on the page */
      const a = smooth(0, 0.9, t), c = smooth(1.2, 2.2, t), d = smooth(2.3, 3.1, t);
      out = smooth(0.8, 1.3, t); lie = smooth(1.3, 2.2, t); ref = smooth(1.95, 2.4, t); open = smooth(2.5, 3.3, t);
      R.lerp(_a.set(...BREAST.r), a); D.lerp(_a.set(...BREAST.d), a).normalize();
      R.lerp(_a.set(READ.pass[0], READ.pass[1] + lift, READ.pass[2]), c); D.lerp(_a.set(...READ.dn), c).normalize(); R.lerp(ro, d);
      L.lerp(rl, c); own = smooth(1.3, 2.4, t); lean += 0.04 * c;
    } else if (g === 'fold') {
      /* shut under the right hand, taken by it, and put back over the heart; the hand rests there a moment after */
      const a = smooth(0, 0.8, t), c = smooth(1.0, 1.9, t), d = smooth(2.3, 3.1, t);
      open = Math.min(this.openK, 1 - smooth(0.05, 0.75, t)); ref = 1 - smooth(0.7, 1.1, t); lie = 1 - smooth(1.0, 1.8, t); out = 1 - smooth(1.75, 2.2, t);
      R.copy(ro); D.set(...READ.dn).normalize(); R.lerp(_a.set(READ.pass[0], READ.pass[1] + lift, READ.pass[2]), a);
      R.lerp(_a.set(...BREAST.r), c); D.lerp(_a.set(...BREAST.d), c).normalize();
      mix(_a, EASE.r, EASE.r, 0); if (sit > 0.5) _a.copy(top === null ? _x.set(...LAP.r) : _x.set(0.075, top + 0.03, -0.37)); R.lerp(_a, d);
      D.lerp(_a.set(...(sit > 0.5 ? LAP.d : EASE.d)), d).normalize();
      _a.copy(L); L.copy(rl).lerp(_a, smooth(1.1, 2.0, t)); own = 1 - smooth(0.9, 1.9, t); lean += 0.04 * (1 - c);
    } else if (this.reading) {
      R.copy(ro); D.set(...READ.dn).normalize(); L.copy(rl); own = 1; lean += 0.04;
      let A = this.doing2; if (!A && this.acts.length) { A = this.doing2 = this.acts.shift(); A.t = 0; }
      const keep = A ? null : this.keep, show = this.showK = damp(this.showK, keep === 'show' ? 1 : 0, 3.2, dt);
      open = this.openK = damp(this.openK, keep === 'finger' ? 0.2 : keep === 'shut' || (A && A.name === 'shut') ? 0 : 1, 7, dt);
      if (A) {
        /* one thing done with the open list (ACTS): the hand's place is the page's, moved */
        A.t += dt; const u = sat(A.t / A.dur); this.turn = -1; if (A.blind) own = 0;
        if (A.name === 'leaf') {
          /* pages turned one after another, on or back: the hand goes across with each */
          const k = (A.t / A.each) % 1, on = A.dir >= 0; this.turn = u < 1 ? k : -1; this.back = !on;
          R.x -= 0.07 * (on ? smooth(0.1, 0.9, k) : 1 - smooth(0.1, 0.9, k)); R.y += 0.035 * Math.sin(Math.PI * k);
        } else if (A.name === 'write') { R.x += 0.012 - 0.034 * u + Math.sin(A.t * 21) * 0.004; R.y += 0.004 * Math.abs(Math.sin(A.t * 21)); R.z += 0.02; lean += 0.03; }
        else if (A.name === 'strike') { R.x += lerp(0.02, -0.05, smooth(0.2, 0.7, u)); R.z += 0.02; R.y += 0.008 * (1 - smooth(0.1, 0.25, u)) + 0.02 * smooth(0.75, 1, u); lean += 0.02; }
        else if (A.name === 'blot') { const k = Math.sin(Math.PI * smooth(0, 1, u)); R.x -= 0.03 + (A.sleeve ? 0.045 * k + Math.sin(A.t * 8) * 0.01 * k : 0); R.y -= 0.014 * k; R.z += 0.02; if (A.sleeve) { D.lerp(_a.set(-0.6, -0.3, -0.75), k).normalize(); lean += 0.05 * k; } }
        else if (A.name === 'tear') {
          /* the hand to the head of the page, a grip, and the leaf pulled away up and to his right */
          const up = smooth(0, 0.3, u), pull = smooth(0.42, 0.85, u); R.z -= 0.06 * up * (1 - pull); R.x -= 0.03 * up; R.x += 0.14 * pull; R.y += 0.07 * pull; R.z -= 0.03 * pull; this.loose = smooth(0.42, 0.5, u); this.gave = false;
        } else if (A.name === 'lay') {
          /* he leans over the table and leaves the leaf on the far side of it */
          const k = smooth(0, 0.5, u) * (1 - smooth(0.68, 1, u)); R.x += 0.14 * (1 - k); R.y += 0.07 * (1 - k) - 0.05 * k; R.z -= 0.03 + 0.42 * k; lean += 0.42 * k; own = 0; if (u > 0.56 && this.loose) { this.loose = 0; this.gave = true; }
        } else if (A.name === 'shut') { R.x -= 0.05 * u; R.y += 0.03 * Math.sin(Math.PI * u); }
        if (A.t >= A.dur) { this.doing2 = null; this.turn = -1; if (A.then !== undefined) this.hold(A.then); }
      } else if (keep === 'finger') {
        /* shut on one finger, to keep the place: the right hand lies along its foot with a finger between the leaves, and he looks up */
        R.x -= 0.075; R.y += 0.012; R.z += 0.085; D.set(-0.7, 0.15, -0.7).normalize(); own = 0;
      } else if (keep === 'show') {
        /* turned round and put forward for whoever sits opposite: a hand at each side of it */
        R.x += 0.05 * show; R.z -= 0.2 * show; R.y += 0.09 * show; L.x -= 0.05 * show; L.z -= 0.2 * show; L.y += 0.09 * show; lean += 0.12 * show; own = 0;
      } else if (keep === 'still' || keep === 'shut') { own = 0; if (keep === 'shut') { R.x -= 0.05; } }
      else {
        /* reading: the right hand goes slowly down the page, and now and then turns one; every so often he looks up */
        this.turnT -= dt; if (this.turnT <= 0 && this.turn < 0) { this.turn = 0; this.back = false; this.turnT = 7 + (this.t % 4); }
        const u = (this.t * 0.11) % 1; R.y -= 0.02 * u; R.z += 0.045 * u; R.x -= 0.012;
        if (this.turn >= 0) { this.turn += dt / 1.2; const k = Math.sin(Math.PI * sat(this.turn)); R.x -= 0.07 * smooth(0.1, 0.9, this.turn) * (this.turn < 1 ? 1 : 0); R.y += 0.035 * k; if (this.turn >= 1.25) this.turn = -1; }
        this.glance = (this.t % 9.5) > 8.1 ? 1 : 0; if (this.glance) own = 0;
      }
    } else if (g === 'palm') {
      /* the right hand is brought up and turned over, and he looks at what is on the inside of the wrist as a man reads a
         line he has read before; then the left hand draws the cuff back down over it */
      const a = smooth(0, 1.0, t), c = smooth(0.9, 1.8, t), back = smooth(3.9, 4.7, t), d = smooth(4.8, 5.8, t);
      R.lerp(_a.set(PALM.r[0], PALM.r[1] + lift, PALM.r[2]), a * (1 - d));
      D.lerp(_a.set(...PALM.mid), a * (1 - d)).normalize(); D.lerp(_a.set(...PALM.up), c * (1 - back)).normalize();
      bare = smooth(1.2, 2.0, t) * (1 - smooth(4.0, 4.6, t)); own = smooth(0.7, 1.5, t) * (1 - smooth(3.7, 4.4, t));
      L.lerp(_a.set(PALM.l[0], PALM.l[1] + lift, PALM.l[2]), smooth(3.5, 4.2, t) * (1 - d)); lean += 0.03 * a * (1 - d);
    } else if (g === 'regard') {
      /* the head a little to one side: he asked, and is curious about the answer */
      const a = smooth(0, 0.9, t) * (1 - smooth(2.5, 3.4, t)); tilt = 0.17 * a; lean += 0.035 * a; twist += 0.05 * a;
    } else if (g === 'touch') {
      /* a hand laid where the list is kept, to know it is there */
      const a = smooth(0, 0.9, t) * (1 - smooth(2.2, 3.1, t)); R.lerp(_a.set(BREAST.r[0], BREAST.r[1], BREAST.r[2] + 0.012), a); D.lerp(_a.set(...BREAST.d), a).normalize();
    }
    this.out = out; this.open = open; this.ref = ref; this.lie = lie; this.bare = bare;

    // ---- the common body, given his hands
    const K = this.key; K[1] = R.x; K[2] = R.y; K[3] = R.z; K[4] = D.x; K[5] = D.y; K[6] = D.z; K[7] = twist; K[8] = lean; K[9] = 0;
    this.left[0] = L.x; this.left[1] = L.y; this.left[2] = L.z;
    /* his eyes: on what his hands hold while they hold his mind, and otherwise on whoever he is given to look at. The
       hips have not come down yet when the head is turned, so what is looked at is raised by as much */
    if (own > 0.5) { if (out > 0.5) this.rig.book.getWorldPosition(_look); else this.hand(1, _look); look = _look; }
    else if (look) look = _look.copy(look);
    if (look && drop > 0) look.y += drop * sc * (own > 0.5 ? 0 : 1);
    st.look = look;
    this.h.update(dt, st);
    this.tilt = damp(this.tilt, tilt, 5, dt);
    if (Math.abs(this.tilt) > 0.001) { b.head.quaternion.multiply(_q.setFromEuler(_E.set(0, 0, this.tilt, 'XYZ'))); b.neck.quaternion.multiply(_q.setFromEuler(_E.set(0, 0, this.tilt * 0.4, 'XYZ'))); }

    // ---- seated: the hips down onto the bench, the thighs out along it, the shins down to the floor
    if (sit > 0.001) {
      const hy = lerp(b.hips.position.y, hipY, sit), th = (Math.PI / 2 - Math.asin(clamp((hy - 0.04 - KNEE) / THIGH, -0.5, 0.95))) * sit;
      b.hips.position.y = hy;
      for (const sd of [1, -1]) {
        const S = sd > 0 ? 'R' : 'L';
        b['thigh' + S].quaternion.slerp(_q.setFromEuler(_E.set(th, -0.1 * sd, 0, 'YXZ')), sit);
        b['shin' + S].quaternion.slerp(_q.setFromEuler(_E.set(-th - 0.1 + 0.08 * sd, 0, 0, 'XYZ')), sit);
        b['foot' + S].quaternion.slerp(_q.setFromEuler(_E.set(0.1 - 0.08 * sd, 0.1 * sd, 0, 'YXZ')), sit);
      }
    }
    if (art && sit < 0.999) {
      /* afloat, the legs hang, a knee a little before the other and the feet let fall */
      for (const sd of [1, -1]) {
        const S = sd > 0 ? 'R' : 'L', k = 1 - sit, sway = Math.sin(this.t * 0.7 + sd) * 0.02;
        b['thigh' + S].quaternion.slerp(_q.setFromEuler(_E.set(0.1 + 0.06 * sd + sway - 0.12 * this.glide, 0, 0, 'XYZ')), k);
        b['shin' + S].quaternion.slerp(_q.setFromEuler(_E.set(-0.2 - 0.06 * sd - 0.2 * this.glide, 0, 0, 'XYZ')), k);
        b['foot' + S].quaternion.slerp(_q.setFromEuler(_E.set(-0.55, 0, 0, 'XYZ')), k);
      }
    }
    this.root.updateMatrixWorld(true);
    if (this.rags) { const rg = this.rags; if (!rg.mesh.parent && this.root.parent) { let top = this.root.parent; while (top.parent) top = top.parent; top.add(rg.mesh); } rg.mesh.visible = this.root.visible; rg.floor = s.y; rg.update(dt, this.t); }

    // ---- the list, and the sleeve
    const bk = this.rig.book, U = bk.userData;
    bk.visible = out > 0.02;
    if (bk.visible) {
      /* carried by whichever hand has it: before the right hand's fingers as it is taken out, on the left hand once that
         has it; its lie turned from flat to the breast to open to his face */
      const tb = lift > 0 ? Q_TABLE : Q_READ;
      this.hand(1, _a); this.root.worldToLocal(_a); _a.x -= 0.058; _a.y += 0.03 - 0.05 * lie; _a.z -= 0.03 + 0.04 * lie;
      this.hand(-1, _x); this.root.worldToLocal(_x); _x.x += 0.085; _x.y += 0.052; _x.z -= 0.07;
      bk.position.copy(_a).lerp(_x, this.ref); bk.quaternion.copy(Q_STOW).slerp(tb, lie); bk.scale.setScalar(0.25 + 0.75 * out);
      /* turned to whoever sits opposite: round in its own plane, tipped up to their eyes, and held out over the table */
      if (this.showK > 0.002) { const k = smooth(0, 1, this.showK); _q.copy(tb).multiply(_q2.setFromAxisAngle(_UP, Math.PI * k)); bk.quaternion.copy(_q).slerp(Q_SHOW, k * k); bk.position.z -= 0.05 * k; bk.position.y += 0.03 * k; }
      /* shut, the right leaf lies over on the left; open, both lie a little up from flat */
      const o = this.open; U.left.rotation.z = -0.13 * o; U.right.rotation.z = lerp(Math.PI, 0.13, o);
      U.page.visible = this.turn >= 0 && this.turn < 1; if (U.page.visible) { const k = smooth(0, 1, this.turn); U.page.rotation.z = lerp(0.16, Math.PI - 0.16, this.back ? 1 - k : k); }
    }
    /* the leaf he has torn out, in the fingers of his right hand until he lays it down */
    const lf = this.rig.book.userData.loose; lf.visible = this.loose > 0.02 && this.root.visible;
    if (lf.visible) { this.hand(1, _a); this.root.worldToLocal(_a); lf.position.set(_a.x - 0.06, _a.y + 0.012, _a.z - 0.05); lf.quaternion.copy(Q_TABLE); lf.scale.setScalar(this.loose); }
    const bw = this.rig.bare; bw.visible = bare > 0.03; if (bw.visible) bw.scale.set(1, bare, 1);
  }
}

// ---- Varek as someone who stands in the world: nobody's enemy, in nobody's list of who can be struck or spoken to
/* where the jump-in `varek` has him: on the open rise at the vale's western edge, the vale and the village below it to the east and the low sun on his face. Each row of STANDS
   is a world flag and where he is while it is set; a jump-in or a scene that wants him adds its own (ours is `varek`) */
export const VAREK_AT = { x: -450, z: 312, yaw: Math.PI / 2, off: 3 };
/* (both rows are the one Varek since his pick of 23 Dec 2026; `varek-art` is kept because its link was handed out) */
export const STANDS = { varek: { x: VAREK_AT.x, z: VAREK_AT.z, yaw: VAREK_AT.yaw, zone: 'vale', pose: 'stand', idle: true },
  'varek-art': { x: VAREK_AT.x, z: VAREK_AT.z, yaw: VAREK_AT.yaw, zone: 'vale', pose: 'stand', idle: true } };
/* what his hands find to do when nobody tells them, in this order, a while apart */
const _eye = new THREE.Vector3();
const IDLE = ['regard', 'read', 'palm', 'touch', 'regard', 'read'];
export class Varek extends Actor {
  constructor(row) {
    super({ id: 'varek', team: 'folk', name: 'Varek', x: row.x, z: row.z, y: row.y, yaw: row.yaw || 0, zone: row.zone || 'vale', hp: 999, scale: row.plain ? SCALE : ART.scale, height: row.plain ? 1.64 : 2.3 });
    this.row = row; this.home = { x: row.x, z: row.z, yaw: row.yaw || 0 }; this.goal = null; this.turning = false;
    this.rig = buildVarek({ pose: row.pose, seat: row.seat, table: row.table, plain: row.plain }); this.anim = this.rig.anim;
    this.idleT = 5; this.idleN = 0; this.readT = 0; this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  /* sends him on foot to (x, z); he stops there */
  walkTo(x, z) { this.goal = { x, z }; }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 130, a = this.anim, seated = a.pose === 'sit';
    this.rig.root.visible = near; if (!near) { if (a.rags) a.rags.mesh.visible = false; return; }
    let look = null, sp = 0;
    if (this.goal && !seated) {
      const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, l = Math.hypot(dx, dz);
      if (l < 0.25) this.goal = null; else { sp = 1.15 * smooth(0.1, 0.8, l); this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), 4, dt); }
    }
    if (d < 14 && !p.dead) {
      look = p.headPos(_eye);
      /* he follows you with his head, and only when you have gone round past his shoulder does he turn to you, unhurried */
      if (!this.goal && !seated) { const off = Math.abs(angDelta(this.yaw, this.yawTo(p))); if (off > 1.2) this.turning = true; else if (off < 0.12) this.turning = false; if (this.turning) this.yaw = dampAngle(this.yaw, this.yawTo(p), 1.6, dt); }
    }
    if (this.row.idle && !this.goal) {
      /* the list is read for a while and then put away; between times, one of his own small gestures */
      if (a.reading) { this.readT += dt; if (this.readT > 9) { a.play('fold'); this.readT = 0; this.idleT = 5; } }
      else if (!a.doing) { this.idleT -= dt; if (this.idleT <= 0) { a.play(IDLE[this.idleN++ % IDLE.length]); this.idleT = 5.5; } }
    }
    if (seated) { this.vel.set(0, 0, 0); } else { this.vel.x = damp(this.vel.x, this.fx * sp, 6, dt); this.vel.z = damp(this.vel.z, this.fz * sp, 6, dt); this.physics(dt); }
    /* he is solid enough not to be walked through */
    if (d < 0.75 && !p.dead) { const k = (0.75 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.look = look;
    a.update(dt, s);
  }
  dispose() { const r = this.rig, rg = this.anim.rags; if (rg) { rg.mesh.parent?.remove(rg.mesh); rg.mesh.geometry.dispose(); } r.root.parent?.remove(r.root); for (const m of [r.mesh, r.own, r.bare]) { m.geometry.dispose(); m.material.dispose(); } for (const m of r.book.children) m.geometry.dispose(); }
}
/* he is where a set flag says he is, and nowhere otherwise; kept in G.varek, and asked again whenever the world's enemies
   are made (a new game, a jump-in, a rest), as the one beside you is (actors/ally.js) */
export function syncVarek() {
  let row = null; for (const k in STANDS) if (flag(k)) { row = STANDS[k]; break; }
  const v = G.varek;
  if (v && v.row !== row) { v.dispose(); const i = G.actors.indexOf(v); if (i >= 0) G.actors.splice(i, 1); G.varek = null; }
  if (row && !G.varek) { G.varek = new Varek(row); G.actors.push(G.varek); }
  return G.varek || null;
}
export function wireVarek() { G.on('foes', (add) => { if (!add) syncVarek(); }); }
