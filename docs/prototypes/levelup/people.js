// People from a genome (Session 770): MakeHuman's base body (CC0) morphed by its own targets, skinned to its own
// skeleton and posed, then dressed in garments cut from MakeHuman's fitting shells ("tights", "skirt", "hair"), which
// the same targets reshape, so every garment fits every body. The genome is a handful of numbers; the look is the
// slice's renderer. Pack: mh_pack.py -> mh/pack.json, mh/pack.bin.
import * as THREE from 'three';
import { fitHead, helm as tierHelm, hoodDress } from './helms.js';

let PACK = null;
// the body's vertices, each once (Session 1294: a Set of its 80,268 indices was made afresh in every loop over them, 2.5 ms each, 56 times a raised hood)
const bodyV = () => PACK.body0 || (PACK.body0 = [...new Set(PACK.G['body'])]);
const earLobe = (x, y, z) => y > .672 && Math.abs(x) > .05 && (z < .047 || (z < .055 && Math.abs(x) > .0755) || (z < .06 && Math.abs(x) > .07 && y > .68));
// the beard's roots beside the ear (Session 1661): past |x| .05 and above y .64 (rest), no card roots on skin facing back (n.z under -.3),
// down and back (n.y under -.5) or in (n.x toward the middle, under .1), on the built body
const BEARD_TURN = { x: .05, y: .64, back: -.3, down: -.5, side: .1 };
// the chin's front (Session 1693): the cut at the tunic's collar (Session 878, rest y .638) took the whole chin with the throat, since the chin
// is at rest y .61 to .635; skin in front of rest z .1 (the chin, at z .135 to .15 on the midline; the throat is at .06 to .075) keeps its roots
const BEARD_CHIN_Z = .125;
const beardLine = x => { const t = Math.max(0, Math.min(1, (Math.abs(x) - .032) / .038)); return .675 + .037 * t ** 1.3; };
// the tied styles' temple line in front of the ear (Session 1640, Michael's note on #272): from the line over the ear (y .742) at the ear's front,
// rising on one easing to the hairline 5 cm forward. Session 1607's flat line to z .08 and then 3 cm a cm drew a square step from the front
// the front hairline's height at the brow's middle in the unmorphed body (Session 1648, Michael's note on #272): the scalp shell's cut, 4 mm
// over it the root regions and the strands' thinning, all falling .03 to the temple (x .075). It was .8, which left a forehead 6.5 cm
// deep from the brow to the first dark hair, high on everyone and most on the women; the temple's line now rises 1 cm less to meet it
const HL_Y = .79, TEMPLE_RISE = .026;
const TEMPLE_Y = z => { const k = Math.max(0, Math.min(1, (z - TEMPLE_Z[0]) / (TEMPLE_Z[1] - TEMPLE_Z[0]))); return .742 + TEMPLE_RISE * k * k * (3 - 2 * k); }, TEMPLE_Z = [.06, .104];
export async function loadPack(base = 'mh/') {
  const [ix, buf] = await Promise.all([fetch(base + 'pack.json').then(r => r.json()), fetch(base + (window.MH_BIN || 'pack.bin')).then(r => r.arrayBuffer())]);
  const N = ix.verts.n, rest = new Float32Array(buf, ix.verts.off, N * 3).slice();
  const T = {}; for (const t of [...ix.targets, ...ix.face]) T[t.name] = { idx: new Uint16Array(buf, t.off, t.n), d: new Int16Array(buf, t.off + t.n * 2, t.n * 3) };
  const G = {}; for (const [k, g] of Object.entries(ix.groups)) G[k] = new Uint32Array(buf, g.off, g.n).slice();
  const skinIndex = new Uint16Array(buf, ix.skinIndex.off, N * 4).slice(), skinWeight = new Float32Array(buf, ix.skinWeight.off, N * 4).slice();
  PACK = { ix, N, rest, T, G, skinIndex, skinWeight };
  // regions of the fitting shells, chosen on the unmorphed body
  const tri = G['helper-tights'], P = rest, cy = i => P[i * 3 + 1], cx = i => P[i * 3];
  const sel = (g, f) => { const out = []; for (let t = 0; t < g.length; t += 3) { const a = g[t], b = g[t + 1], c = g[t + 2], y = (cy(a) + cy(b) + cy(c)) / 3, x = (cx(a) + cx(b) + cx(c)) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3; if (f(x, y, z)) out.push(a, b, c); } return new Uint32Array(out); };
  PACK.R = {
    tunic: sel(tri, (x, y, z) => y > -.08 && y < .63 && slvX(x, y, z) < .43),
    bare: sel(G['body'], (x, y, z) => y > .585 || slvX(x, y, z) > .375),
    bareLegs: sel(G['body'], (x, y, z) => y > .585 || slvX(x, y, z) > .375 || y < -.05),
    trousers: sel(tri, (x, y) => y < .12 && y > -.8),
    boots: sel(tri, (x, y) => y < -.38),
    // the leg wraps (Session 1021): past their cut (rest -.715 to -.405) both ways, so neither edge is a triangle's
    legWraps: sel(tri, (x, y) => y < -.37 && y > -.76 && Math.abs(x) > .06),
    // the bare feet and ankles, for sandals (Session 1015): the body's own skin below rest -.6, and the straps' shell off it
    feet: sel(G['body'], (x, y) => y < -.6 && Math.abs(x) > .1),
    belt: sel(tri, (x, y) => y > .11 && y < .22 && Math.abs(x) < .2),
    // the wide sash belt (Session 1010, OG-056): the region runs past its cut (rest .085 to .225) so neither edge is a triangle's
    sashBelt: sel(tri, (x, y) => y > .055 && y < .255 && Math.abs(x) < .2),
    // the fur mantle (Session 1203): the region runs past its cut (MANTLE_CUT) on every side, so no edge is a triangle's
    mantle: sel(tri, (x, y, z) => y > .366 && y < .635 && Math.abs(x) < .288),
    // the cuffs: a band 4 cm wide at the sleeve's end, cut in the shader (Session 889); the region is wider, so neither edge is a
    // triangle's, and it runs to .411, past the bare skin's own stepped edge (body triangles from .395), which showed as teeth beyond it
    cuffs: sel(tri, (x, y, z) => slvX(x, y, z) > .355 && slvX(x, y, z) < .425),
    // rolled sleeves (Session 1841, L2; OG-069's Bram): the roll's band, off the body's own skin past its edges (ROLL) both ways, and the
    // arm's own skin from under the roll to where the bare hand begins (slvX .375), drawn with the body when the sleeves are rolled
    roll: sel(G['body'], (x, y, z) => y > .25 && y <= .585 && Math.abs(x) > .225 && uaOf(x, y, z) > .6 && uaOf(x, y, z) < .94),
    foreSkin: sel(G['body'], (x, y, z) => y > 0 && y <= .585 && Math.abs(x) > .225 && uaOf(x, y, z) > .72 && slvX(x, y, z) <= .375),
    // a sleeveless tunic (Session 2960): the arm's own skin from 1.5 cm inside the armhole (ARMHOLE) to where the bare hand begins
    armSkin: sel(G['body'], (x, y, z) => y > .1 && y <= .585 && Math.abs(x) > armholeX(y) - .015 && slvX(x, y, z) <= .375),
    skirtShort: sel(G['helper-skirt'], (x, y) => y > -.24),
    skirtLong: sel(G['helper-skirt'], () => true),
    // the beard under a cheek line (Session 840): from the sideburn by the ear (y .712) down to the corner of the mouth
    // (y .675), 2 to 3 cm under the eye (its lower lid is at y .715); Session 770's flat top at y .705 reached the lid.
    // Not the ear (Session 1656, Michael's note on #272): the lobe and the skin behind it (above y .672, z under .047, and to z .055 where
    // the lobe's front stands out of the cheek past |x| .0755) took the dark shell and a fan of cards standing off the lobe; and (Session 1661) the front of
    // its base and the tragus's folds, past |x| .07 above y .68 to z .06, which a big man's ear stands out to |x| .097 and lit as a pale fan
    beard: sel(G['body'], (x, y, z) => y > .6 && !earLobe(x, y, z) && y < beardLine(x) && z > .02 && (Math.hypot(x / 1.1, y - .655) > .022 || y < .64) && !(y > .66 && y < .705 && Math.abs(x) < .018 && z > .15)),
    beardBase: sel(G['body'], (x, y, z) => y > .6 && !earLobe(x, y, z) && y < beardLine(x) - .008 && z > .02 && (Math.hypot(x / 1.1, y - .655) > .022 || y < .64) && !(y > .66 && y < .705 && Math.abs(x) < .018 && z > .15)),
    // the moustache over the whole upper lip, up to the nose's base (y .684) in the middle and lower toward the nostril's
    // wing, where a card stood out by the nose
    moust: sel(G['body'], (x, y, z) => y > .662 && y < .684 - .4 * Math.max(0, Math.abs(x) - .01) && z > .1 && Math.abs(x) < .033),
    scalp: sel(G['body'], (x, y, z) => { const hl = .808 - .035 * (x / .075) ** 2; return y > .64 && Math.abs(x) < .115 && !(z > .015 && y < hl) && !(y < .77 && Math.abs(x) > .06 && z > -.035) && !(z > -.01 && y < .72) && !(y < .69 && z > -.06); }),
    // where hair roots: the old scalp plus the sides down to above the ears and the back down to the nape (Session 804),
    // so a style that lifts the hair up and back (a bun, a braid) does not bare the temples
    scalpRoots: sel(G['body'], (x, y, z) => { const hl = HL_Y - .004 - .03 * (x / .075) ** 2; return y > .66 && Math.abs(x) < .11 && (z > .05 ? y > hl : z > .022 ? y > (Math.abs(x) > .05 ? .755 : .7) : y > .695); }),
    // the short crop's roots (Session 1576, Michael's note on #272): the region above, and at the sides the hair down to 0.7 cm over the ear
    // (its top is at y .735, z .034 to .055) and a sideburn in front of it, to the ear's middle at its back edge and rising 1.6 cm a cm forward.
    // Only the crop: a style combed up and back would drag these roots across the ear, so the others keep the region above
    cropRoots: sel(G['body'], (x, y, z) => { const hl = HL_Y - .004 - .03 * (x / .075) ** 2, ax = Math.abs(x); return y > .66 && ax < .11 && (z > .062 && z < .095 && ax > .062 ? y > Math.min(hl, .708 + 1.6 * (z - .062)) : z > .05 ? y > hl : z > .022 ? y > (ax > .05 ? .742 : .7) : y > .695); }),
    // the tied styles' roots (Session 1607, Michael's note on #272): the region above, and at the sides down to 0.7 cm over the ear (as the crop's)
    // and the temple in front of it to the same line as far as 2.5 cm before the ear, then rising 3 cm a cm to the hairline; the old region left a band of bare skin 3 cm
    // deep from the temple back over the ear under every style combed back to a tie (a tail, a bun, the braids). No sideburn: it is combed up
    tiedRoots: sel(G['body'], (x, y, z) => { const hl = HL_Y - .004 - .03 * (x / .075) ** 2, ax = Math.abs(x), ss = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; return y > .66 && ax < .11 && (z > .05 ? y > hl + (Math.min(hl, TEMPLE_Y(z) - .006) - hl) * ss(.05, .062, ax) : z > .022 ? y > (ax > .05 ? .736 : .7) : y > .695); }),
    // shaved sides' stubble (Session 1582): the crop's region, and the temple between the ear's front and the sideburn (z .05 to .062) down
    // to the line over the ear (.742), where the crop's comes down only to the hairline; only the scalp's shell roots on it, not strands
    shaveRoots: sel(G['body'], (x, y, z) => { const hl = HL_Y - .004 - .03 * (x / .075) ** 2, ax = Math.abs(x); return y > .66 && ax < .11 && (z > .062 && z < .095 && ax > .062 ? y > Math.min(hl, .708 + 1.6 * (z - .062)) : z > .05 && z <= .062 && ax > .062 ? y > Math.min(hl, .742) : z > .05 ? y > hl : z > .022 ? y > (ax > .05 ? .742 : .7) : y > .695); }),
    // the wardrobe's first pieces (Session 805): a waist apron off the skirt shell, its bib off the tights, a hood over the head with the face open
    apron: sel(G['helper-skirt'], (x, y, z) => z > .015 && Math.abs(x) < .2 && y > -.6),
    apronBib: sel(tri, (x, y, z) => z > .03 && Math.abs(x) < .14 && y > .08 && y < .5),
    hood: sel(G['body'], (x, y, z) => y > .6 && !(z > .03 && (x / .06) ** 2 + ((y - .71) / .085) ** 2 < 1)),
    // the laced bodice (Session 888): the torso off the tights; its neckline, straps and armholes are cut in its shader, so they are smooth
    bodice: sel(tri, (x, y) => Math.abs(x) < .21 && y > .11 && y < .65),
    // the mail hauberk (Session 897, OG-019's Iron tier): its body and sleeves off the tights, to the elbow (rest |x| .313) and
    // down under the belt; its skirt off the skirt shell, to a hand above the knee (rest y -.369); both edges cut in the shader
    mailTop: sel(tri, (x, y) => y > .03 && y < .64 && Math.abs(x) < .34),
    mailSkirt: sel(G['helper-skirt'], (x, y) => y > -.32),
    // gauntlets and greaves (Session 1263, card F10: the game's hands and legs pieces on the builder's body): the vambrace off the tights
    // from below the elbow to the wrist (along the forearm, slvX .315 to .418), the glove off the body's own skin from the wrist out,
    // the greave off the tights from the knee to the ankle and the cuisse up the thigh; each a little past its cut, which the shader draws
    vambrace: sel(tri, (x, y, z) => slvX(x, y, z) > .315 && slvX(x, y, z) < .418),
    glove: sel(G['body'], (x, y, z) => y > 0 && slvX(x, y, z) > .398),
    greave: sel(tri, (x, y) => y < -.3 && y > -.76),
    cuisse: sel(tri, (x, y) => y < -.1 && y > -.44 && Math.abs(x) > .015),
  };
  // how far each vertex of the hair's root region lies from that region's border, on the rest body (Session 879): the edges
  // that only one of its triangles uses are the border, and a vertex's number is its distance to the nearest of them, so the
  // temples and the sides above the ears can thin out as the forehead does, where the region stops on a mesh edge
  // (Session 1576: worked out for the crop's region too, PACK.cropEdge; Session 1582, for shaved sides', PACK.shaveEdge); Session 1607, the tied styles', PACK.tiedEdge)
  for (const [R, nm] of [[PACK.R.scalpRoots, 'scalp'], [PACK.R.cropRoots, 'crop'], [PACK.R.shaveRoots, 'shave'], [PACK.R.tiedRoots, 'tied']]) { const cnt = new Map(), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a, edge = new Float32Array(N).fill(-1), segs = [];
    for (let t = 0; t < R.length; t += 3) for (let k = 0; k < 3; k++) { const e = key(R[t + k], R[t + (k + 1) % 3]); cnt.set(e, (cnt.get(e) || 0) + 1); }
    for (const [e, c] of cnt) if (c === 1) segs.push([Math.floor(e / 65536), e % 65536]);
    const d2 = (i, a, b) => { const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3] - ax, by = P[b * 3 + 1] - ay, bz = P[b * 3 + 2] - az, px = P[i * 3] - ax, py = P[i * 3 + 1] - ay, pz = P[i * 3 + 2] - az;
      const s = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))); return (px - s * bx) ** 2 + (py - s * by) ** 2 + (pz - s * bz) ** 2; };
    for (const i of R) if (edge[i] < 0) { let m = 1e9; for (const [a, b] of segs) m = Math.min(m, d2(i, a, b)); edge[i] = Math.sqrt(m); }
    for (let i = 0; i < N; i++) if (edge[i] < 0) edge[i] = 0;
    PACK[nm + 'Edge'] = edge; PACK[nm + 'Border'] = segs.length; }
  return PACK;
}

// ── materials ──
const TRI = `
varying vec3 vRP; varying vec3 vRN;
vec3 triTex(sampler2D t, float s){ vec3 w = abs(normalize(vRN)); w = pow(w, vec3(4.)); w /= (w.x + w.y + w.z);
  return texture2D(t, vRP.zy * s).rgb * w.x + texture2D(t, vRP.xz * s).rgb * w.y + texture2D(t, vRP.xy * s).rgb * w.z; }
`;
function weave(N = 128, kind = 'wool') {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v;
    if (kind === 'wool') { const a = Math.sin(i * .9) * .5 + .5, b = Math.sin(j * .9) * .5 + .5; v = .72 + .2 * (((i >> 2) + (j >> 2)) % 2 ? a : b) + .08 * Math.random(); }
    else if (kind === 'leather') { v = .8 + .15 * Math.sin(i * .21 + Math.sin(j * .17) * 3) * Math.sin(j * .13) + .08 * Math.random(); }
    else { v = .85 + .1 * Math.random(); }
    const k = (j * N + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v * 255; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const TEXW = { wool: null, leather: null };
const sRGB = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
// the sleeve's end, square to the forearm (Session 1228): past |x| .26 and above rest y 0 (the feet are as far out) a point's place along the arm is read on the forearm's own axis,
// from the elbow (rest .3129, .3493, .0132) toward the wrist (.4312, .2452, .1757), and given as the |x| the axis has there, so every
// sleeve number written as a rest |x| (.371, .4, ...) keeps its place on the axis. The rest forearm runs 58 degrees off x (down and
// forward), and a cut at a plain |x| ran down it obliquely: a slanted end whose line crossed the long skinned triangles in teeth.
// SLV_S is the angle round that axis. The same in JS for the regions (slvX).
const SLV_Q = 'vec3(abs(vB.x), vB.y, vB.z) - vec3(.3129, .3493, .0132)', SLV_T = `(abs(vB.x) > .26 && vB.y > 0. ? .3129 + .5225 * dot(${SLV_Q}, vec3(.5225, -.4598, .7178)) : abs(vB.x))`,
  SLV_S = `atan(dot(${SLV_Q}, vec3(0., .8419, .5393)), dot(${SLV_Q}, vec3(.8528, .2818, -.4399)))`;
// the upper arm's own axis (Session 1841, for rolled sleeves): a point's place from the shoulder's joint (rest .1677, .5246, .0146), 0, to the
// elbow's (.3129, .3493, .0132), 1, read on the axis between them; the same in GLSL (UA_T), in plain arithmetic so the game's bake reads it
const uaOf = (x, y, z) => ((Math.abs(x) - .1677) * .638 - (y - .5246) * .7702 - (z - .0146) * .0062) / .2276;
const UA_T = '(((abs(vB.x) - .1677) * .638 - (vB.y - .5246) * .7702 - (vB.z - .0146) * .0062) / .2276)';
const slvX = (x, y, z) => { const a = Math.abs(x); return a > .26 && y > 0 ? .3129 + .5225 * ((a - .3129) * .5225 - (y - .3493) * .4598 + (z - .0132) * .7178) : a; };
// a cut past |x| .35 is the sleeve's end, square to the forearm; a shorter one (the mail's, at the elbow) stays a plain |x|
const CUT = (c) => c ? `if (vB.y < ${c[0].toFixed(3)} + (fract(sin(dot(vB.xz, vec2(91.7, 37.3))) * 4375.) - .5) * ${(c[3] ?? .004).toFixed(4)} || vB.y > ${c[1].toFixed(3)} || ${(c[2] ?? 9) > .35 && (c[2] ?? 9) < 1 ? SLV_T : 'abs(vB.x)'} > ${(c[2] ?? 9).toFixed(3)}) discard;` : '';
// a woven band through the middle of the cuff (Session 889; OG-025's woven red-and-blue cuff bands): across the cuff's width
// (rest |x| .371 to .411) the band's colour fills the middle, its edges stepped in a chevron round the wrist, as a tablet weave is
const BAND = `{ float t = (${SLV_T} - .371) / .04, w = abs(fract((vB.z + .7 * vB.y) * 95.) - .5) * 2.; if (abs(t - .5) < .14 + .12 * w) diffuseColor.rgb = bandC * triTex(tW, 60.); }`;
// the Mark's woven bands (Session 1156; OG-109's Mark formal dress, "blue and red, with woven bands"): a tablet-woven band at the
// tunic's neck, the cuffs and the skirt's hem. Across it (t, 0 to 1) a thread of the motif's colour at each edge, then the ground; along
// it (s, in band widths) a row of lozenges, each a ring of the motif round a dot, one every 1.2 band widths. Both are stepped to the
// threads (14 across, 12 a lozenge along), as a tablet weave is; past a few pixels a step gives way to its average so it does not shimmer
const LOZ = `vec3 lozAt(float t, float s){ float k = clamp(fwidth(s) * 14. - .6, 0., 1.); t = (floor(t * 14.) + .5) / 14.; s = (floor(s / 1.2 * 12.) + .5) / 12.;
  float e = min(t, 1. - t); if (e < .08) return lozM; if (e < .16) return lozG;
  float d = abs(fract(s) - .5) * 2. + abs(t - .5) * 2.9; vec3 c = (d < .2 || (d > .45 && d < .72)) ? lozM : lozG; return mix(c, mix(lozG, lozM, .35), k); }`;
// each place a band lies: GLSL for t and s, and where it runs; below its lower edge, to the cloth's cut, the ground goes on (a hem)
const LOZ_AT = o => o.at.map(a => `{ float t = ${a.t}, s = ${a.s}; if (${a.on || 'true'}) { if (t >= 0. && t <= 1.) diffuseColor.rgb = lozAt(t, s) * triTex(tW, 60.);${a.hem ? ' else if (t < 0.) diffuseColor.rgb = lozG * triTex(tW, 60.);' : ''} } }`).join(' ');
// the three places on the rest body: the neck from rest .58 to .606, round the neck's axis (x 0, z .025, 5.5 cm out); the cuff across
// its width (rest |x| .371 to .411, as the woven cuff band), round the wrist's middle where that slab cuts it (y .285, z .116); the hem 4 cm up from the skirt's cut (a short skirt's at -.2, a long
// one's own edge, -.687 at the sides to -.728 at the front, below), round the body's axis
const LOZ_NECK = { t: '(vB.y - neckY(vB)) / (.606 - neckY(vB))', neck: .026, s: 'atan(vB.x, vB.z - .025) * .055 / .028', on: 'abs(vB.x) < .1' };
const LOZ_CUFF = { t: `(${SLV_T} - .371) / .04`, s: `${SLV_S} * .045 / .04` };
// a long gown's cut is the skirt helper's own edge, not a line: 2.8 cm higher at the sides than at the front (Session 1163). Its band
// is laid up from that edge, read off a table of 48 heights round the body's axis, filled from the edge's points on the rest body
// a knee-length tunic's (Session 1164) runs 5 mm over its cut at -.345, as a short one's does over -.2
const lozHem = sk => { const long = sk === 'long'; return { t: long ? '(vB.y - lozHemY(vB)) / .045' : sk === 'knee' ? '(vB.y + .34) / .04' : '(vB.y + .195) / .04', s: `atan(vB.x, vB.z - .02) * ${long ? '.24' : sk === 'knee' ? '.22' : '.2'} / .04`, hem: true, ...(long ? { lut: true } : {}) }; };
const LOZ_HEM = `uniform float lozHemT[48]; float lozHemY(vec3 p){ float u = (atan(p.x, p.z - .02) / 6.28319 + .5) * 48.; int i = int(floor(u)) % 48; return mix(lozHemT[i], lozHemT[(i + 1) % 48], fract(u)); }`;
// the table: the edges of the long skirt's triangles that only one triangle has, below rest -.5, their points sorted by angle and read
// at 48 even angles, wrapping round the back
function lozHemTable() {
  if (PACK.lozHemT) return PACK.lozHemT; const ix = PACK.R.skirtLong, R0 = PACK.rest, E = new Map();
  for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = ix[t + k], b = ix[t + (k + 1) % 3], key = a < b ? a + ',' + b : b + ',' + a; E.set(key, (E.get(key) || 0) + 1); }
  const seen = new Set(), pts = []; for (const [key, n] of E) if (n === 1) for (const v of key.split(',').map(Number)) if (R0[v * 3 + 1] < -.5 && !seen.has(v)) { seen.add(v); pts.push([Math.atan2(R0[v * 3], R0[v * 3 + 2] - .02), R0[v * 3 + 1]]); }
  pts.sort((a, b) => a[0] - b[0]); const T = new Float32Array(48), m = pts.length;
  for (let i = 0; i < 48; i++) { const a = (i / 48 - .5) * Math.PI * 2; let j = pts.findIndex(q => q[0] > a); if (j < 0) j = m; const p0 = pts[(j - 1 + m) % m], p1 = pts[j % m];
    let a0 = p0[0], a1 = p1[0]; if (j === 0) a0 -= Math.PI * 2; if (j === m) a1 += Math.PI * 2; T[i] = p0[1] + (p1[1] - p0[1]) * (a1 > a0 ? (a - a0) / (a1 - a0) : 0); }
  return PACK.lozHemT = T;
}
// the same reading in JS, for the checks
export function lozHemY(x, z) { const T = lozHemTable(), u = (Math.atan2(x, z - .02) / (Math.PI * 2) + .5) * 48, i = Math.floor(u) % 48; return T[i] + (T[(i + 1) % 48] - T[i]) * (u - Math.floor(u)); }
// a band round the neck (Session 1230; S1220's note: the gown's lower cord ran down into the crease where the collar meets the shoulder,
// and over the back of the shoulders it lay out on their slope, the rings drawn out wide). Its top stays at rest .606; its foot is read off
// a table of 48 heights round the neck's axis (x 0, z .025), each where the band's own depth is measured down the tunic's rest surface
// from the top, not down y: over the front, where the neck stands straight, that is where it was (.578), and where the neck flares into
// the shoulders the band stops short of the flare, as a collar's border does
const NECK_BAND = `uniform float neckT[48]; float neckY(vec3 p){ float u = (atan(p.x, p.z - .025) / 6.28319 + .5) * 48.; int i = int(floor(u)) % 48; return mix(neckT[i], neckT[(i + 1) % 48], fract(u)); }`;
// the table, for a band of the given depth: at each angle a ray out from the neck's axis every millimetre down from .606 meets the
// tunic's rest triangles, the furthest hit being the surface (none, at the cut's own edge: the next one down); the depth is walked down that profile, and the heights smoothed round
function neckBandTable(depth) {
  const k = 'neckT' + depth; if (PACK[k]) return PACK[k]; const ix = PACK.R.tunic, R0 = PACK.rest, tri = [];
  for (let t = 0; t < ix.length; t += 3) { const ys = [0, 1, 2].map(j => R0[ix[t + j] * 3 + 1]); if (Math.max(...ys) > .53 && Math.min(...ys) < .615) tri.push(t); }
  const hit = (y, a) => { const dx = Math.sin(a), dz = Math.cos(a); let best = 0;
    for (const t of tri) { const A = ix[t] * 3, B = ix[t + 1] * 3, C = ix[t + 2] * 3; if (Math.max(R0[A + 1], R0[B + 1], R0[C + 1]) < y || Math.min(R0[A + 1], R0[B + 1], R0[C + 1]) > y) continue;
      const e1x = R0[B] - R0[A], e1y = R0[B + 1] - R0[A + 1], e1z = R0[B + 2] - R0[A + 2], e2x = R0[C] - R0[A], e2y = R0[C + 1] - R0[A + 1], e2z = R0[C + 2] - R0[A + 2];
      const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const sx = -R0[A], sy = y - R0[A + 1], sz = .025 - R0[A + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dz * qz) / det; if (w < 0 || u + w > 1) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > 0 && d < .3) best = Math.max(best, d); } return best; };
  const raw = new Float32Array(48);
  for (let i = 0; i < 48; i++) { const a = (i / 48 - .5) * Math.PI * 2; let y = .606, r = hit(y, a), run = 0;
    while (y > .54) { const y2 = y - .001, r2 = hit(y2, a) || r, l = Math.hypot(.001, r ? r2 - r : 0); if (run + l >= depth) { y -= .001 * (depth - run) / l; break; } run += l; y = y2; r = r2; }
    raw[i] = y; }
  const T = new Float32Array(48); for (let i = 0; i < 48; i++) T[i] = Math.max(raw[i], (raw[(i + 47) % 48] + 2 * raw[i] + raw[(i + 1) % 48]) / 4);
  return PACK[k] = T;
}
// the same reading in JS, for the checks
export function neckBandY(x, z, depth = .028) { const T = neckBandTable(depth), u = (Math.atan2(x, z - .025) / (Math.PI * 2) + .5) * 48, i = Math.floor(u) % 48; return T[i] + (T[(i + 1) % 48] - T[i]) * (u - Math.floor(u)); }
// the Aurennais gown's gold embroidery (Session 1220, L1; OG-110's woman "in red and gold", OG-109's "embroidered formal dress in
// saffron, red and teal"): worked on the gown's own cloth, not woven into a band of its own. Across the border (t, 0 to 1) a couched cord
// along each edge; between them a running vine, one wave every two border widths along it (s), with a ring and its knot in the bay under
// each crest and over each trough and a leaf off the vine where it crosses the middle. The threads are satin-stitched (a sheen across
// each stroke), lie a little proud (the cloth darkens in a hair's width round them) and catch the light as metal does; past a pixel a
// stroke's edge is smoothed so it does not shimmer
const EMB = `float embS(float d, float w){ float f = fwidth(d) * .8 + 1e-4; return (1. - smoothstep(w - f, w + f, d)) * min(1., 2.5 * w / f); }
float embLeaf(vec2 q, vec2 c, vec2 a){ q -= c; vec2 r = vec2(dot(q, a), dot(q, vec2(-a.y, a.x))); return length(r / vec2(.12, .045)); }
vec2 embAt(float t, float s){ float u = s * .5, fu = fract(u), cv = 0., sh = 0.;
  for (int i = 0; i < 2; i++) { float d = abs(t - (i == 0 ? .08 : .92)); cv = max(cv, embS(d, .032)); sh = max(sh, embS(d, .07)); }
  float yv = .5 + .2 * sin(6.28318 * u), sl = .6283 * cos(6.28318 * u), dv = abs(t - yv) / sqrt(1. + sl * sl); cv = max(cv, embS(dv, .034)); sh = max(sh, embS(dv, .075));
  for (int i = 0; i < 2; i++) { vec2 q = vec2((fu - (i == 0 ? .25 : .75)) * 2., t - (i == 0 ? .31 : .69)); float r = length(q); cv = max(cv, max(embS(abs(r - .125), .026), embS(r, .042))); sh = max(sh, embS(abs(r - .125), .06)); }
  for (int i = 0; i < 2; i++) { float x = (fu - (i == 0 ? 0. : .5)) * 2.; x -= floor(x / 2. + .5) * 2.; vec2 a = i == 0 ? vec2(.6, .8) : vec2(.6, -.8), c = i == 0 ? vec2(-.1, .64) : vec2(-.1, .36);
    float l = embLeaf(vec2(x, t), c, a); cv = max(cv, embS(l, 1.)); sh = max(sh, embS(l, 1.6)); }
  return vec2(cv, max(0., sh - cv)); }`;
// (a stroke's cover is scaled down where the pixel spans many times its width: at a triangle's edge the derivatives can be far too
// large, and without it a hair of gold traced the triangles round the border)
// each place it lies (t and s in GLSL, as the woven bands'): s counts border widths round its axis, closing on a whole number of waves
const EMB_AT = o => 'float embK = 0.; ' + o.at.map(a => `{ float t = ${a.t}, s = ${a.s}; if ((${a.on || 'true'}) && t > -.2 && t < 1.2) { vec2 e = embAt(t, s); diffuseColor.rgb *= 1. - .35 * e.y; diffuseColor.rgb = mix(diffuseColor.rgb, embM * (.8 + .2 * sin((s * .9 + t * 2.) * 31.4)) * triTex(tW, 60.), e.x); embK = max(embK, e.x); } }`).join(' ');
// the neck from rest .578, 2.8 cm deep, round the neck's axis (six waves, all the way round); the sleeve's end, 3.6 cm from rest |x| .356, 4 mm short of its cut, round
// the wrist (six waves: the sleeve hangs open, wider than the wrist); the hem 2 cm up from the cut, 5.5 cm deep (a long gown's off the edge's table, thirteen waves round; a
// knee-length one's or a short one's over its line, eleven and ten)
const EMB_NECK = { t: '(vB.y - neckY(vB)) / (.606 - neckY(vB))', s: 'atan(vB.x, vB.z - .025) * 1.90986', neck: .028 };
const EMB_SLEEVE = { t: `(${SLV_T} - .356) / .036`, s: `${SLV_S} * 1.90986` };
const embHem = sk => sk === 'long' ? { t: '(vB.y - lozHemY(vB) - .02) / .055', s: 'atan(vB.x, vB.z - .02) * 4.13803', lut: true } : sk === 'knee' ? { t: '(vB.y + .325) / .045', s: 'atan(vB.x, vB.z - .02) * 3.50141' } : { t: '(vB.y + .18) / .04', s: 'atan(vB.x, vB.z - .02) * 3.18310' };
// folds round a wound band (Session 1010, the sash belt): soft ridges and sharp creases running round the body, n of them across
// the band's width (rest y lo to hi), wandering with the angle round the waist so they are not ruled lines. Drawn in the shader:
// the band's colour darkens into each crease and its normal is bent by the ridges' slope, as a bump map bends it
const FOLDN = `vec3 foldNormal(vec3 sp, vec3 sn, vec2 dH, float fd){ vec3 sx = normalize(dFdx(sp)), sy = normalize(dFdy(sp)), r1 = cross(sy, sn), r2 = cross(sn, sx);
  float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dH.x * r1 + dH.y * r2); return normalize(abs(det) * sn - g); }
`;
const FOLD = f => `float foldH(vec3 p){ float a = atan(p.x, p.z), t = (p.y - ${f.lo.toFixed(3)}) / ${(f.hi - f.lo).toFixed(3)};
  float ph = t * ${f.n.toFixed(1)} + a * .15915 + .35 * sin(a * 2. + 1.3 + t * 2.) + .18 * sin(a * 5. + .4 - t * 3.) + .05 * sin(a * 11. + t * 5.), q = fract(ph);
  float amp = .6 + .4 * (.5 + .5 * sin(t * 7.3 + 1.7 + sin(a * 2. - .6) * 1.4)); float h = 1. - amp * (1. - pow(sin(3.14159 * q), .7));
  float e = min(t, 1. - t); return mix(.7, h, smoothstep(.0, .05, e)); }
${FOLDN}`;
// leg wraps wound round the shin (Session 1021): the angle round each shin's own axis (from the knee's joint at rest y -.369 to the
// ankle's at -.745, read off the skeleton), 0 at the front and growing toward the outside on both legs, so the two are wound as mirrors;
// the turns climb the leg one pitch a turn, each one's lower edge lying over the turn below and the cloth sloping in to pass under the
// next, a crease where they meet; the top 1.2 cm, where the thongs tie, lies flat
const LEGA = `vec2 legD(vec3 p){ return vec2(abs(p.x) - .158 - (-.369 - p.y) * .165, p.z - .032 - (p.y + .369) * .085); }
float legA(vec3 p){ vec2 d = legD(p); return atan(d.x, d.y); }`;
// named WRAP_WIND (Session 1095), not WIND: common.js exports a WIND (the leaves' sway), and the bundle shares one scope
const WRAP_WIND = w => `${LEGA}
float foldH(vec3 p){ vec2 d = legD(p); float a = atan(-d.y, d.x), t = (p.y - ${w.lo.toFixed(3)}) / ${w.pitch.toFixed(4)} - a * .15915 + .018 * sin(a * 3. + p.y * 37.) + .01 * sin(a * 7. - p.y * 61.), q = fract(t);
  float h = smoothstep(0., .18, q) * (1. - smoothstep(.45, 1., q)); return mix(.7, h, clamp((${w.hi.toFixed(3)} - p.y) / .012, 0., 1.)); }
${FOLDN}`;
// two leather thongs crossed round the wraps' top, front and back, in the tie's colour
const TIE = w => `{ float a = legA(vB) * .3183, d = vB.y - ${(w.hi - .011).toFixed(4)}; if (abs(d - .006 * a) < .0028 || abs(d + .006 * a) < .0028) diffuseColor.rgb = tieC * triTex(tW, 9.) * .9; }`;
// a tartan (Session 1146; OG-111's "tartans", a new note in the Gatelands): a sett woven into the cloth, the same stripes in the warp and
// the weft, mirrored at each pivot. Its half is 8.4 cm: 3.2 of the ground (the cloth's own colour), 1.6 of the dark, 0.5 of the ground,
// 1.6 of the dark, 1.2 of the ground and 0.3 of the overcheck, so the ground's wide square sits on the pivot at the back's middle and two
// dark bands run beside each other like tram lines. Where a warp and a weft stripe cross, a 2/2 twill shows each in turn on diagonals of
// 1.5 mm threads, so a dark band over the ground reads half-tone; past a thread a pixel takes the two's average, and a stripe is averaged
// over the pixel's width. Laid round the wearer: across, the arc round a vertical axis (the neck's for the cloak, the head's for the hood)
// from the back's middle, so the front's opening takes the seam; down, the height. Both are read off aTart, the garment's position as built
// (the hood's aBase holds its face opening, not its position)
const TARTAN = `vec3 settC(float x, vec3 g){ float f = abs(mod(x, .168) - .084) * 100.; return f < 3.2 ? g : f < 4.8 ? tartK : f < 5.3 ? g : f < 6.9 ? tartK : f < 8.1 ? g : tartL; }
vec3 settAA(float x, float w, vec3 g){ w = min(w, .02); return .25 * (settC(x - .375 * w, g) + settC(x - .125 * w, g) + settC(x + .125 * w, g) + settC(x + .375 * w, g)); }
vec3 tartanAt(vec3 p, vec3 g){ vec2 d = p.xz - tartO; float u = atan(d.x, -d.y) * tartR, v = p.y; vec3 cw = settAA(u, fwidth(u), g), cf = settAA(v, fwidth(v), g);
  vec2 q = vec2(u, v) / .0015; float tw = step(mod(floor(q.x) + floor(q.y), 4.), 1.5), k = clamp(max(fwidth(q.x), fwidth(q.y)) - .5, 0., 1.);
  return mix(mix(cf, cw, tw), .5 * (cw + cf), k); }`;
// a striped robe (Session 1205, L1; OG-110's Aurennais man "in a striped robe", OG-109's flowing robes): stripes in the warp only, down
// the length of the cloth, repeating every 5.6 cm: 2.8 of the ground (the robe's own colour), 1.6 of the stripe, 0.4 of the ground, 0.4
// of a fine line (or the stripe again), 0.4 of the ground. On the body they are laid round the torso's axis by angle, so they run down
// the chest, the back and the skirt and fan out with the skirt's flare; round it fall a whole 17 repeats, so they close without a seam.
// Past |x| .22, where the robe's sleeve begins, they are laid round the arm's own axis (the shoulder to the elbow, or the elbow to the
// wrist, whichever is nearer, at rest; the angle counted from the front of each, so the stripes meet at the elbow), 5 repeats
// round, so they run down the sleeve to the cuff. A stripe is averaged over the pixel's width, as the tartan's are; the width is read
// off whichever of two angles has no seam there, so the closing line does not blur
const STRIPE_REP = .056, STRIPE_R = 17 * STRIPE_REP / (2 * Math.PI), STRIPE_RA = 5 * STRIPE_REP / (2 * Math.PI);
const STRIPES = `vec3 stripeC(float u, vec3 g){ float f = mod(u, ${STRIPE_REP}) * 100.; return f < 2.8 ? g : f < 4.4 ? strK : f < 4.8 ? g : f < 5.2 ? strL : g; }
vec3 stripeAA(float u, float w, vec3 g){ w = min(w, .02); return .25 * (stripeC(u - .375 * w, g) + stripeC(u - .125 * w, g) + stripeC(u + .125 * w, g) + stripeC(u + .375 * w, g)); }
vec3 stripeAt(vec3 p, vec3 g){ vec2 d = p.xz - strO; float ub = atan(d.x, -d.y) * ${STRIPE_R.toFixed(5)} * strN, wb = min(fwidth(ub), fwidth(atan(-d.x, d.y) * ${STRIPE_R.toFixed(5)} * strN));
  vec3 q = vec3(abs(p.x), p.y, p.z), au = strE - strS, af = strW - strE; float tu = clamp(dot(q - strS, au) / dot(au, au), 0., 1.), tf = clamp(dot(q - strE, af) / dot(af, af), 0., 1.);
  bool up = length(q - strS - au * tu) < length(q - strE - af * tf); vec3 a = normalize(up ? au : af), r = q - (up ? strS : strE); r -= a * dot(r, a);
  vec3 e2 = normalize(vec3(0., 0., 1.) - a * a.z), e1 = cross(a, e2);
  float ua = atan(dot(r, e1), dot(r, e2)) * ${STRIPE_RA.toFixed(5)}, wa = min(fwidth(ua), fwidth(atan(-dot(r, e1), -dot(r, e2)) * ${STRIPE_RA.toFixed(5)}));
  return abs(p.x) < .22 || !strArm ? stripeAA(ub, wb, g) : stripeAA(ua, wa, g); }`;
function clothMat(color, kind = 'wool', o = {}) {
  TEXW[kind] = TEXW[kind] || weave(128, kind);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? (kind === 'leather' ? .62 : .95), metalness: 0, side: o.side ?? THREE.FrontSide });
  // the cut and the hole kept on the material (Session 1196, card F4): the game's middle level bakes a body and drops what they discard
  m.userData.cut = o.cut; m.userData.hole = o.hole;
  m.onBeforeCompile = s => { s.uniforms.tW = { value: TEXW[kind] }; if (o.band) s.uniforms.bandC = { value: o.band };
    s.vertexShader = 'attribute vec3 aBase; varying vec3 vB; varying vec3 vRP; varying vec3 vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = position; vRN = normal; vB = aBase;');
    s.fragmentShader = 'uniform sampler2D tW; varying vec3 vB;\n' + TRI + s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', CUT(o.cut) + (o.hole ? `if (${o.hole}) discard;` : '') + `vec4 diffuseColor = vec4( diffuse * triTex(tW, ${(o.scale ?? (kind === 'leather' ? 9 : 22)).toFixed(1)})${o.inner ? ` * (gl_FrontFacing ? 1. : ${o.inner.toFixed(2)})` : ''}, opacity );` + (o.shade ? ` diffuseColor.rgb *= ${o.shade};` : '') + (o.trim ? ` if (${o.trim.k}) diffuseColor.rgb = trimC * triTex(tW, 60.);` : '') + (o.tartan ? ' diffuseColor.rgb *= tartanAt(vT, diffuse) / max(diffuse, vec3(.004));' : '') + (o.stripe ? ` diffuseColor.rgb *= stripeAt(${o.stripe.vt ? 'vT' : 'vB'}, diffuse) / max(diffuse, vec3(.004));` : '') + (o.band ? BAND : ''));
    // the rest position a tartan or a burnous's stripes are laid on (aTart), where aBase holds something else (the raised hood's opening)
    if (o.tartan || o.stripe?.vt || o.dotsT) { s.vertexShader = 'attribute vec3 aTart; varying vec3 vT;\n' + s.vertexShader.replace('vB = aBase;', 'vB = aBase; vT = aTart;'); s.fragmentShader = 'varying vec3 vT;\n' + s.fragmentShader; }
    if (o.tartan) { const t = o.tartan; s.uniforms.tartK = { value: t.dark }; s.uniforms.tartL = { value: t.line }; s.uniforms.tartO = { value: new THREE.Vector2(...t.o) }; s.uniforms.tartR = { value: t.r };
      s.fragmentShader = 'uniform vec3 tartK; uniform vec3 tartL; uniform vec2 tartO; uniform float tartR;\n' + TARTAN + '\n' + s.fragmentShader; }
    if (o.stripe) { const t = o.stripe; s.uniforms.strK = { value: t.k }; s.uniforms.strL = { value: t.l }; s.uniforms.strO = { value: new THREE.Vector2(...t.o) }; s.uniforms.strS = { value: t.s }; s.uniforms.strE = { value: t.e }; s.uniforms.strW = { value: t.w }; s.uniforms.strN = { value: t.n ?? 1 };
      s.fragmentShader = `const bool strArm = ${!!t.arm};\n` + 'uniform vec3 strK; uniform vec3 strL; uniform vec2 strO; uniform vec3 strS; uniform vec3 strE; uniform vec3 strW; uniform float strN;\n' + STRIPES + '\n' + s.fragmentShader; }
    if (o.band) s.fragmentShader = 'uniform vec3 bandC;\n' + s.fragmentShader;
    // a trim in its own colour where o.trim.k holds (Session 1846, the open coat's edges)
    if (o.trim) { s.uniforms.trimC = { value: o.trim.c }; s.fragmentShader = 'uniform vec3 trimC;\n' + s.fragmentShader; }
    // the Mark's woven bands (Session 1156), laid after everything else on the cloth
    // a band round the neck (Session 1230) reads its foot off the table for its depth; a material carries one (the woven bands or the gown's)
    { const nk = [...(o.loz?.at || []), ...(o.emb?.at || [])].find(a => a.neck); if (nk) { s.uniforms.neckT = { value: Array.from(neckBandTable(nk.neck)) }; s.fragmentShader = NECK_BAND + '\n' + s.fragmentShader; } }
    if (o.loz) { const lut = o.loz.at.some(a => a.lut); if (lut) s.uniforms.lozHemT = { value: Array.from(lozHemTable()) };
      s.uniforms.lozG = { value: o.loz.g }; s.uniforms.lozM = { value: o.loz.m }; s.fragmentShader = 'uniform vec3 lozG; uniform vec3 lozM;\n' + (lut ? LOZ_HEM + '\n' : '') + LOZ + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n ' + LOZ_AT(o.loz)); }
    // the Aurennais gown's gold embroidery (Session 1220), laid after the woven bands, its threads lit as metal
    if (o.emb) { const lut = o.emb.at.some(a => a.lut); if (lut && !o.loz?.at.some(a => a.lut)) { s.uniforms.lozHemT = { value: Array.from(lozHemTable()) }; s.fragmentShader = LOZ_HEM + '\n' + s.fragmentShader; }
      s.uniforms.embM = { value: o.emb.m }; s.fragmentShader = 'uniform vec3 embM;\n' + EMB + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n ' + EMB_AT(o.emb))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .42, embK);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .45, embK);'); }
    // a block print (Session 1029, OG-048's patterned headscarf): sprigs in the print's own colour where the vertex's aPrint is 1
    if (o.print) { s.uniforms.printC = { value: o.print }; s.vertexShader = 'attribute float aPrint; varying float vPr;\n' + s.vertexShader.replace('vB = aBase;', 'vB = aBase; vPr = aPrint;');
      s.fragmentShader = 'uniform vec3 printC; varying float vPr;\n' + SPRIGS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, printC * triTex(tW, ' + (o.scale ?? 22).toFixed(1) + '), printAt(vB, vRN) * vPr);'); }
    // the Old Blood's scattered dot embroidery (Session 1043, OG-066): knots of thread in the dots' own colour, each one shaded as raised
    // (Session 2974, the Veiled Merchant's mantle: o.dotsT reads the dots off the rest position a raised hood keeps in aTart; o.dotsMetal lights the knots as gold thread, as the gown's embroidery is)
    if (o.dots) { s.uniforms.dotsC = { value: o.dots }; s.uniforms.dotsP = { value: o.dotsPowder ? 1 : 0 }; s.fragmentShader = 'uniform vec3 dotsC;\nuniform float dotsP;\nfloat dotsK = 0.;\n' + DOTS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 dk = dotsAt(' + (o.dotsT ? 'vT' : 'vB') + ', vRN); dotsK = dk.x; diffuseColor.rgb = mix(diffuseColor.rgb, dotsC * triTex(tW, ' + (o.scale ?? 22).toFixed(1) + ') * (.8 + .45 * dk.y), dk.x); }'); }
    if (o.dots && o.dotsMetal) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .38, dotsK);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .55, dotsK);');
    if (o.wind && o.wind.tie) { s.uniforms.tieC = { value: o.wind.tie }; s.fragmentShader = 'uniform vec3 tieC;\n' + s.fragmentShader.replace(/(vec4 diffuseColor = vec4\( diffuse \* [^;]*;)/, '$1 ' + TIE(o.wind)); }
    if (o.fold || o.wind) s.fragmentShader = (o.wind ? WRAP_WIND(o.wind) : FOLD(o.fold)) + s.fragmentShader.replace(/(vec4 diffuseColor = vec4\( diffuse \* [^;]*;)/, 'float fH = foldH(vB); $1 diffuseColor.rgb *= .78 + .22 * fH;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = foldNormal(-vViewPosition, normal, vec2(dFdx(fH), dFdy(fH)) * ' + ((o.fold || o.wind).depth ?? 1.1).toFixed(2) + ', faceDirection);'); };
  m.customProgramCacheKey = () => 'cloth' + kind + JSON.stringify(o.cut || 0) + (o.scale || 0) + (o.hole || '') + (o.shade || '') + (o.trim ? 'trim' + o.trim.k : '') + (o.inner || '') + (o.band ? 'band' : '') + (o.tartan ? 'tartan' : '') + (o.stripe ? 'stripe' + !!o.stripe.arm + !!o.stripe.vt : '') + (o.print ? 'print' : '') + (o.dots ? 'dots' + (o.dotsT ? 'T' : '') + (o.dotsMetal ? 'M' : '') : '') + (o.loz ? JSON.stringify(o.loz.at) : '') + (o.emb ? 'emb' + JSON.stringify(o.emb.at) : '') + JSON.stringify(o.fold || 0) + JSON.stringify(o.wind ? { ...o.wind, tie: !!o.wind.tie } : 0);
  return m;
}
// the headscarf's print (Session 1029): a sprig of four round petals on a 2.4 cm grid, each row offset by half, read three ways off the
// rest position as the weave is; where a pixel holds more than a sprig or so it gives way to its average, so it does not shimmer far off.
// Each pixel takes the way the cloth faces most, and the next way only where the two are within 0.05 of each other (Session 2444): the three
// were blended by the eighth power of the normal, and a fifth of the crown showed its sprigs twice over, half-faded, where two ways met
const SPRIGS = `float sprigAt(vec2 p){ p *= 42.; p.x += .5 * mod(floor(p.y), 2.); vec2 f = fract(p) - .5; float a = fwidth(p.x) * .8 + .015, m = 0.;
  for (int k = 0; k < 4; k++) { float t = float(k) * 1.5708 + .4; m = max(m, 1. - smoothstep(.1 - a, .1 + a, length(f - .19 * vec2(cos(t), sin(t))))); } return m; }
float printAt(vec3 p, vec3 n){ vec3 a = abs(normalize(n)); float mx = sprigAt(p.zy), my = sprigAt(p.xz), mz = sprigAt(p.xy), w1, w2, m1, m2;
  if (a.x >= a.y && a.x >= a.z) { w1 = a.x; m1 = mx; if (a.y > a.z) { w2 = a.y; m2 = my; } else { w2 = a.z; m2 = mz; } }
  else if (a.y >= a.z) { w1 = a.y; m1 = my; if (a.x > a.z) { w2 = a.x; m2 = mx; } else { w2 = a.z; m2 = mz; } }
  else { w1 = a.z; m1 = mz; if (a.x > a.y) { w2 = a.x; m2 = mx; } else { w2 = a.y; m2 = my; } }
  float m = mix(m2, m1, .5 + .5 * smoothstep(0., .05, w1 - w2)), k = clamp(length(fwidth(p.xy * 42.)) * 1.2 - .4, 0., 1.); return mix(m, .3, k); }`;
// the dot embroidery (Session 1043, OG-066's "scattered dot embroidery" on undyed linen; OG-067's "small scattered marks"): one cell in
// 1.4 cm of the rest body, a knot of thread in some of them, set anywhere in its cell so they do not read as a grid, 1.1 to 1.9 mm round.
// How many cells hold one rises and falls over 11 cm drifts of the cloth (from 3 in 100 to 45), so they lie scattered, not evenly
// sown. Read off the rest position along whichever axis the cloth faces most (a blend of the three left half-faded ghosts), and given
// way to its average where a pixel holds more than a knot. Or (Session 1125, dress.dotsStyle 'powder', the critic's "oxblood dots on cream
// read as spatter"): powdered as needlework is, one motif in every cell of a half-drop grid 3.5 cm across, each a trefoil of three
// knots 3.2 mm round 3 mm off its middle, turned at random, none left out, so the cloth is sown evenly with a small figure. Powdering is
// the default since Michael's A on #432 (Session 1137, every colour kept); the drifts stay for a genome that asks for 'drift'
const DOTS = `float dh3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(dh3(i), dh3(i + vec3(1., 0., 0.)), f.x), mix(dh3(i + vec3(0., 1., 0.)), dh3(i + vec3(1., 1., 0.)), f.x), f.y),
  mix(mix(dh3(i + vec3(0., 0., 1.)), dh3(i + vec3(1., 0., 1.)), f.x), mix(dh3(i + vec3(0., 1., 1.)), dh3(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
vec2 dotAt(vec2 p, float keep){ p *= 70.; vec2 c = floor(p), f = fract(p); float a = fwidth(p.x) * .8 + .01, m = 0., hi = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 cc = c + vec2(float(i), float(j)); float h = fract(sin(dot(cc, vec2(127.1, 311.7))) * 43758.5453); if (h > keep) continue;
    vec2 o = vec2(fract(h * 17.31), fract(h * 41.77)) * .7 + .15; float r = .08 + .05 * fract(h * 7.9), d = length(f - vec2(float(i), float(j)) - o), k = 1. - smoothstep(r - a, r + a, d);
    if (k > m) { m = k; hi = clamp(1. - d / r, 0., 1.); } } return vec2(m, hi); }
vec2 powderAt(vec2 p){ p *= 28.; vec2 c = floor(p); p.y += .5 * mod(c.x, 2.); c = floor(p); vec2 f = fract(p) - .5; float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453), a = fwidth(p.x) * .8 + .01, m = 0., hi = 0.;
  for (int k = 0; k < 3; k++) { float t = h * 6.2832 + float(k) * 2.0944; float d = length(f - .09 * vec2(cos(t), sin(t))), q = 1. - smoothstep(.045 - a, .045 + a, d); if (q > m) { m = q; hi = clamp(1. - d / .045, 0., 1.); } } return vec2(m, hi); }
vec2 dotsAt(vec3 p, vec3 n){ vec3 w = abs(normalize(n));
  if (dotsP > .5) { float k = clamp(length(fwidth(p.xy * 28.)) * 2.5 - .5, 0., 1.); vec2 m = w.x > w.y && w.x > w.z ? powderAt(p.zy + 3.1) : w.y > w.z ? powderAt(p.xz + 5.7) : powderAt(p.xy); return mix(m, vec2(.02, .5), k); }
  float keep = .03 + .42 * smoothstep(.45, .8, dn3(p * 9. + 2.3)), k = clamp(length(fwidth(p.xy * 70.)) * 1.2 - .5, 0., 1.);
  vec2 m = w.x > w.y && w.x > w.z ? dotAt(p.zy + 3.1, keep) : w.y > w.z ? dotAt(p.xz + 5.7, keep) : dotAt(p.xy, keep); return mix(m, vec2(.02 * keep, .5), k); }`;
// mail (Session 897): rows of riveted rings drawn in the shader on the rest body's coordinates, each row offset by half a
// ring, seen three ways as the cloth's weave is; the gaps between the rings and their holes are dark (the padding under them),
// and where a pixel holds more than a ring or so the pattern gives way to its average, so it does not shimmer at a distance
const RING = '165.', RINGS = `float ringAt(vec2 p){ p *= ${RING}; p.x += .5 * mod(floor(p.y), 2.); vec2 f = fract(p) - .5; float d = length(f * vec2(1., 1.3)), a = fwidth(d) + .02;
  float r = smoothstep(.11 - a, .11 + a, d) * (1. - smoothstep(.52 - a, .52 + a, d)), h = clamp(.55 - f.y - .4 * f.x - d * .6, 0., 1.); return r * (.62 + .45 * h) + (1. - r) * .36; }
float mailAt(vec3 p, vec3 n){ vec3 w = abs(normalize(n)); w = pow(w, vec3(4.)); w /= (w.x + w.y + w.z);
  float m = ringAt(p.zy) * w.x + ringAt(p.xz) * w.y + ringAt(p.xy) * w.z, k = clamp(length(fwidth(p.xy * ${RING})) * 1.2 - .4, 0., 1.); return mix(m, .62, k); }`;
// scales (Session 1058; OG-044's Compact guards in a scale cuirass): bronze plates 2.4 cm wide in rows 3.3 cm apart, each row
// offset by half a plate, each plate hung from the row above and lying over the top of the row below, so a point belongs to the
// highest row whose plate reaches it; a plate is a tongue with a rounded foot, domed across, dark in the gaps at its edges and in
// the shadow under the foot of the plate above, each a little lighter or darker than its neighbours; seen three ways as the rings are
const SCALES = `float scaleAt(vec2 p){ p *= vec2(42., 30.); float a = fwidth(p.y) * .7 + .015, r0 = floor(p.y), r = r0 + 1., e = -1., cx = 0.; vec2 q = vec2(0.);
  for (int i = 0; i < 3; i++) { float o = .5 * mod(r, 2.); cx = floor(p.x - o) + .5 + o; q = vec2(p.x - cx, p.y - r);
    e = q.y > .15 ? (q.y < 1.4 ? .5 - abs(q.x) : -1.) : .5 - length(vec2(q.x, q.y - .15)); if (e > 0.) break; r -= 1.; }
  float o1 = .5 * mod(r + 1., 2.), c1 = floor(p.x - o1) + .5 + o1, d1 = length(vec2(p.x - c1, p.y - r - 1.15)) - .5;
  float edge = smoothstep(.0, .05 + a, e), shade = .5 + .5 * smoothstep(-.02, .32, d1), dome = 1. - 1.6 * q.x * q.x - .25 * clamp(q.y - .15, 0., 1.), t = fract(sin(dot(vec2(cx, r), vec2(12.9898, 78.233))) * 43758.5453);
  return edge * shade * (.82 + .3 * dome) * (.9 + .2 * t) + (1. - edge) * .28; }
float mailAt(vec3 p, vec3 n){ vec3 w = abs(normalize(n)); w = pow(w, vec3(4.)); w /= (w.x + w.y + w.z);
  float m = scaleAt(p.zy) * w.x + scaleAt(p.xz) * w.y + scaleAt(p.xy) * w.z, k = clamp(length(fwidth(p.xy * 36.)) * 1.2 - .4, 0., 1.); return mix(m, .7, k); }`;
// the binding (Session 1068; the cuirass's edges, owed from Session 1058): a band of dark leather 1.6 cm wide round the neck, the
// sleeves and the hem, where the plates are sewn to their lining; its width is laid along the surface, the cut's distance in rest
// height or width divided by how steeply the surface runs across it, so it is as wide over the flat of the shoulder as down the
// hem; it is rolled (lighter down its middle), stitched 3 mm from its inner edge, and takes no metal. o.bind is [neck, sleeve, hem]
const BIND_C = [.05, .026, .012], BIND = (b) => `float bindD(){ vec3 n = normalize(vRN); float sy = sqrt(max(1. - n.y * n.y, .05)), sx = sqrt(max(1. - n.x * n.x, .05));
  return min(min((${b[0].toFixed(3)} - vB.y) / sy, (${b[1].toFixed(3)} - abs(vB.x)) / sx), (vB.y - (${b[2].toFixed(3)})) / sy); }`;
const BIND_MIX = `float bD = bindD(), bA = fwidth(bD) * .7 + .0005, bK = 1. - smoothstep(.016 - bA, .016 + bA, bD), bU = clamp(bD / .016, 0., 1.);
  float bS = (.72 + .4 * (1. - (2. * bU - 1.) * (2. * bU - 1.))) * (1. - .45 * (1. - smoothstep(.0006, .0006 + bA, abs(bD - .013)))) * (.92 + .16 * dn3(vB * 300.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${BIND_C.map(v => v.toFixed(3)).join(', ')}) * bS, bK);`;
// plate (Session 1260, card F10: the game's Steel to Cosmic chest piece, and Bronze's muscle cuirass, on the builder's body): the
// scale cuirass's two shells drawn as hammered sheet, smooth and bright. Plate's shoulders are lames 3.4 cm wide down the arm and its
// skirt lames 4.2 cm deep from the waist to the top of the thigh, each lying over the next (dark in the lap, lighter to its foot), a
// ridge down the breast. The muscle cuirass is one sheet over the body's own shape (the shell follows the chest and belly it lies on),
// and from the waist down hangs in leather strips (pteruges), sixteen round the hips, dark in the gaps; pL is the leather's weight
// 'sheet' (Session 1263, card F10: the gauntlets' and greaves' plate) is the same sheet with no lames on the arm or the shin, and a knee
// cop of lames 3 cm deep over the knee (rest -.47 to -.34), each lying over the one below it
// The tiers' signatures on plate (Session 1265, card F10; the old kit's AR_SIG, Mithril to Cosmic), drawn on the same sheet over the
// rest body: 'fluted', grooves 1.8 cm apart down the front; 'heavy', the sheet darker and a row of rivets round the waist; 'faceted',
// panels a little lighter or darker than their neighbours, as flat facets catch the light; 'scaled', the breast in the scales' plates;
// 'spiked', chevrons carved down the breast; 'inlaid', three lines of the metal's glow across the breast. A glowing tier's light
// (o.glow) lies in the inlay's lines, along the faceted faulds' lames and the fluted waist; gI is its weight
const SIG = (sig) => !sig ? '' : (sig === 'scaled' ? SCALES.split('\nfloat mailAt')[0] + '\n' : '') + `float sigAt(vec3 p, float m){ float ax = abs(p.x), front = step(0., p.z) * step(ax, .19) * step(.13, p.y);
  ${{ fluted: `if (p.z > -.02) m *= .8 + .24 * sqrt(abs(sin(ax / .018 * 3.1416))); gI = step(ax, .25) * (1. - smoothstep(.002, .004, abs(p.y - .1)));`,
    heavy: `m *= .9; if (ax < .25) { float d = length(vec2((fract(p.x / .03) - .5) * .03, p.y - .105)); if (d < .0055) m = 1.2 - d * 50.; }`,
    faceted: `{ float a = floor(atan(p.x, p.z) * 2.5), b = floor(p.y * 14.); m *= .82 + .3 * fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
  gI = step(ax, .25) * (1. - step(.13, p.y)) * step(-.13, p.y) * (1. - smoothstep(.002, .004, min(min(abs(p.y - .096), abs(p.y - .058)), abs(p.y - .016))));`,
    scaled: `if (front > .5) m = mix(m, scaleAt(p.xy) * 1.05, .9);`,
    spiked: `if (front > .5 && abs(fract((ax * 1.4 + p.y) / .07) - .5) < .04) m *= .45;`,
    inlaid: `gI = front * (1. - smoothstep(.002, .004, min(min(abs(p.y - .16), abs(p.y - .24)), abs(p.y - .32))));` }[sig] || ''}
  return m; }`;
const PLATE = (kind, sig) => `float pL = 0., gI = 0.;
${SIG(sig)}
float lameAt(float t, float w){ float u = t / w, f = fract(u), a = fwidth(u) + .01; float g = 1. - smoothstep(0., .07 + a, f) * (1. - smoothstep(.95 - a, 1., f)); return mix(.84 + .26 * f, .36, g); }
float mailAt(vec3 p, vec3 n){ float ax = abs(p.x), m = 1.;
  ${kind === 'sheet' ? `if (p.y < -.34 && p.y > -.47) m = lameAt(-.34 - p.y, .03);` : kind === 'muscle' ? `if (p.y < .12) { float u = atan(p.x, p.z) * 2.5465, f = fract(u), a = fwidth(u) + .02; pL = 1.; m = mix(.9 + .14 * sin(f * 3.1416), .3, 1. - smoothstep(.05, .05 + a, f) * (1. - smoothstep(.95 - a, .95, f))); }`
    : `if (ax > .19) m = lameAt(ax - .19, .034); else if (p.y < .13) m = lameAt(.13 - p.y, .042); else if (p.z > 0.) m = 1. + .14 * (1. - smoothstep(.0, .018, ax));`}
  ${sig && kind !== 'muscle' ? 'm = sigAt(p, m);' : ''}
  float k = clamp(length(fwidth(p.xy * 24.)) * 1.2 - .4, 0., 1.); return mix(m, .92, k); }`;
const PLATE_MIX = `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .17, .09) * mR, pL);`;
// the tier's signature and its glow for plate (Session 1265): D.plateSig, D.plateGlow
function sigOf(D) { return D.plateSig ? { sig: D.plateSig, glow: D.plateGlow ? sRGB(...D.plateGlow) : null } : {}; }
// o.scales 'wood' (Session 2547): the same boards, laced as the bronze's, but a wood's: oiled (roughness .6) and no metal, where
// the bronze's .36 and .72 made a wooden lamellar read as polished copper under the street's light. A metal's colour is its
// reflection, a wood's its albedo, so the same tint taken whole as albedo reads as pale wicker: the boards take .6 of it
function mailMat(color, o = {}) {
  const wd = o.scales === 'wood', m = new THREE.MeshStandardMaterial({ color: wd ? color.clone().multiplyScalar(.6) : color, roughness: o.plate ? .3 : wd ? .6 : o.scales ? .36 : .45, metalness: o.plate ? .85 : wd ? 0 : o.scales ? .72 : .4, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = s => { if (o.plate && o.glow) s.uniforms.glowC = { value: o.glow };
    s.vertexShader = 'attribute vec3 aBase; varying vec3 vB; varying vec3 vRN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRN = normal; vB = aBase;');
    s.fragmentShader = 'varying vec3 vB; varying vec3 vRN;\n' + (o.plate ? (o.glow ? 'uniform vec3 glowC;\n' : '') + PLATE(o.plate, o.sig) : o.scales ? SCALES : RINGS) + '\n' + (o.bind ? DOTS.split('\nvec2 dotAt')[0] + '\n' + BIND(o.bind) + '\n' : '') + s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', CUT(o.cut) + (o.hole ? `if (${o.hole}) discard;` : '') + 'float mR = mailAt(vB, vRN); vec4 diffuseColor = vec4( diffuse * mR, opacity );' + (o.plate ? PLATE_MIX : '') + (o.plate && o.glow ? ' diffuseColor.rgb = mix(diffuseColor.rgb, glowC, gI * .6);' : '') + (o.bind ? BIND_MIX : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.85, roughnessFactor, smoothstep(.2, .45, mR));' + (o.plate ? ' roughnessFactor = mix(roughnessFactor, .75, pL);' : '') + (o.bind ? ' roughnessFactor = mix(roughnessFactor, .72, bK);' : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (o.plate && o.glow ? '\n totalEmissiveRadiance += glowC * gI * 1.6;' : ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (o.bind ? '\n metalnessFactor *= 1. - bK;' : '') + (o.plate ? '\n metalnessFactor *= 1. - pL;' : '')); };
  m.userData.cut = o.cut; m.userData.hole = o.hole; m.userData.bind = o.bind; m.customProgramCacheKey = () => (o.plate || (o.scales ? 'scales' : 'mail')) + (o.plate && o.sig ? ':' + o.sig + (o.glow ? '+glow' : '') : '') + JSON.stringify(o.cut || 0) + (o.hole || '') + JSON.stringify(o.bind || 0);
  return m;
}
// a shadow cut as the garment is, so the triangles past its cut edge cast none (Session 897: the mail's hem threw teeth onto the thighs)
function cutDepth(o) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 aBase; varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = aBase;');
    s.fragmentShader = 'varying vec3 vB;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n' + CUT(o.cut) + (o.hole ? `if (${o.hole}) discard;` : '')); };
  m.customProgramCacheKey = () => 'cutDepth' + JSON.stringify(o.cut || 0) + (o.hole || ''); return m;
}
// a fur's own edge (Session 1203, the mantle): cut on the rest body along a hem lower at the back than at the front, a neckline and a
// ring round each arm, each line broken by noise, the neckline lower on each shell outward (`slope`); within the fringe's width of a line the outer shells thin out, so the edge is a
// slope of fur tips down to the solid shell and not a terrace of eleven cut layers. f: { front, back, top, x, w, rag, slope }
const FRINGE = (f, solid) => ` { float fh = mix(${f.back.toFixed(3)}, ${f.front.toFixed(3)}, smoothstep(-.06, .06, vB.z)) + (nz(vB * vec3(55., 4., 55.)) - .5) * ${f.rag.toFixed(3)};
        float fd = min(min(vB.y - fh, ${f.top.toFixed(3)} - L * ${f.slope.toFixed(3)} - vB.y), ${f.x.toFixed(3)} + (nz(vB * vec3(4., 55., 55.)) - .5) * ${f.rag.toFixed(3)} - abs(vB.x)); if (fd < 0.) discard;
        ${solid ? '' : `keep *= step(L * .85 + .1 + (1. - smoothstep(0., ${f.w.toFixed(3)}, fd)) * .85 * L, strand);`} }`;
export const MANTLE_CUT = { front: .415, back: .385, top: .61, x: .265, w: .022, rag: .018, slope: .025, fold: .55 };
// the mantle's shells stand 3.6 cm off the tunic and 5.5 mm apart, and fold in toward the neck over its last 6 cm (rest y .55 to
// the neckline), to two fifths of that, so its rim closes on the throat as a roll of fur, not a wall standing off it
const mantlePush = k => (x, y) => { const t = Math.max(0, Math.min(1, (y - MANTLE_CUT.fold) / (MANTLE_CUT.top - MANTLE_CUT.fold))); return (.036 + k * .0055) * (1 - .6 * t * t); };
// fur and hair: stacked shells, each cut by noise so strands rise from the surface
function shellMat(color, layer, layers, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, alphaTest: .5 }); m.userData.cut = o.cut; m.userData.hole = o.hole;
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 aBase; varying vec3 vB; varying vec3 vRP;' + (o.edge ? ' attribute float aEdge; varying float vE;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = position; vB = aBase;' + (o.edge ? ' vE = aEdge;' : ''));
    if (o.edge) s.fragmentShader = 'varying float vE;\n' + s.fragmentShader;
    s.fragmentShader = 'varying vec3 vB; varying vec3 vRP;\nfloat hh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat nz(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n'
      + s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', `${CUT(o.cut)}${o.hole ? `if (${o.hole}) discard;` : ''}float hl = 1.; ${o.stub ? `float sk = smoothstep(-.006, .006, abs(vB.x) - ${o.stub} - (nz(vB * vec3(40., 160., 160.)) - .5) * .008);` : ''}${o.hairline ? (o.stub ? 'if (vB.z > .05 && sk < .5) {' : 'if (vB.z > .05) {') + ' float e = vB.y - (' + (o.temple ? 'mix(' + HL_Y + ' - .03 * pow(vB.x / .075, 2.), min(' + HL_Y + ' - .03 * pow(vB.x / .075, 2.), .742 + ' + TEMPLE_RISE + ' * smoothstep(' + TEMPLE_Z[0] + ', ' + TEMPLE_Z[1] + ', vB.z)), smoothstep(.05, .062, abs(vB.x)))' : HL_Y + ' - .03 * pow(vB.x / .075, 2.)') + ' + (nz(vB * vec3(140., 60., 140.)) - .5) * ' + (o.temple ? 'mix(.009, .004, smoothstep(.05, .058, abs(vB.x)))' : '.009') + '); if (e < 0.) discard; hl = smoothstep(0., ' + (o.temple ? 'mix(.014, .007, smoothstep(.05, .058, abs(vB.x)))' : '.014') + ', e); }' : ''}${o.edge ? ` { ${o.temple ? 'float wT = smoothstep(.048, .058, abs(vB.x)) * (1. - smoothstep(.1, .112, vB.z)); ' : ''}${o.temple ? 'float wB = smoothstep(.05, .058, abs(vB.x)) * smoothstep(-.02, -.005, vB.z) * (1. - smoothstep(.1, .115, vB.z)); ' : ''}float w = ${o.temple ? 'max(wT, ' : '('}${o.stub ? 'max(sk, ' : '('}smoothstep(-.04, -.01, vB.z) * (1. - smoothstep(.04, .06, vB.z)))), e = vE + (nz(vB * vec3(140., 60., 140.)) - .5) * ${o.stub ? 'mix(.006, .004, sk)' : '.006'}; ${o.temple ? 'e = mix(e, vB.y - .742 - ' + TEMPLE_RISE + ' * smoothstep(' + TEMPLE_Z[0] + ', ' + TEMPLE_Z[1] + ', vB.z) + .042 * (1. - smoothstep(-.005, .028, vB.z)) + (nz(vB * vec3(140., 60., 140.)) - .5) * .004, wB); ' : ''}if (w > .5 && e < ${o.stub ? 'mix(.0015, -.01, sk)' : '.0015'}) discard; hl = min(hl, mix(1., smoothstep(${o.stub ? 'mix(.0015, -.003, sk), mix(.014, .007, sk)' : o.temple ? '.0015, mix(.014, .007, wT)' : '.0015, .014'}, e), w)); }` : ''} float L = ${(layer / layers).toFixed(3)};
        vec3 q = vRP * vec3(${o.sx ?? 380}., ${o.sy ?? 90}., ${o.sx ?? 380}.); float strand = nz(q) * .7 + nz(q * 2.3) * .3;
        float keep = ${o.solid ? '1.' : 'step(L * .85 + .1, strand)'};${o.fringe ? FRINGE(o.fringe, o.solid) : ''}
        vec4 diffuseColor = vec4(diffuse * (.42 + .75 * L) * (.85 + .3 * strand), keep);${o.skin ? `\n        diffuseColor.rgb = mix(skinC, diffuseColor.rgb, ${o.stub ? 'mix(hl, .42 + .3 * nz(vB * 620.) + .12 * nz(vB * 90.), sk)); diffuseColor.a = mix(diffuseColor.a, step(nz(vB * 620. + 7.) * .9 + .05, hl), sk);' : 'hl);'}` : ''}`);
    // the hairline's fade (Session 875): from the skin's own colour at the edge to the shell's over 1.4 cm, so the roots read as a shadow
    // (Session 1607: o.temple, the tied styles', takes the hairline down the temple to the line over the ear, as their root region does)
    // (Session 1619: and with o.temple the fade by the region's border reaches forward over the temple to z .1, in front of the ear; it stopped
    // at z .06, so the temple's front ended on the region's own triangles, 1 to 1.5 cm a side, as a crisp stepped edge)
    if (o.skin) { s.uniforms.skinC = { value: o.skin }; s.fragmentShader = 'uniform vec3 skinC;\n' + s.fragmentShader; } };
  m.customProgramCacheKey = () => 'shell' + layer + '/' + layers + JSON.stringify({ ...o, skin: !!o.skin });
  return m;
}
function skinMat(c, marks = null, scar = null, rot = 0, freckles = 0, bark = 0) {
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .6, metalness: 0, sheen: .18, sheenColor: new THREE.Color(1, .45, .35), sheenRoughness: .5, vertexColors: true });
  if (marks != null) markSkin(m, marks); if (scar) scarSkin(m, scar); if (freckles > 0) freckleSkin(m, freckles); if (rot > 0) rotSkin(m, rot); if (bark > 0) barkSkin(m, bark); return m;
}
// the Old Blood's marks (Session 1052; canon §3.1, Michael's 2 B on OG-066): not ink but pale raised lines under the skin, branching
// like veins, at the wrist, the back of the hand and the shoulder blade, on both sides. They spread as the Cold rises (§3.3), up the
// arm and at last to the face: `cold` (0..1) carries their reach along a line from the knuckles through the wrist, the elbow, the
// shoulder and the neck to the cheek, from 5 cm past the wrist at 0 to the cheekbone at 1, and grows the patch on each shoulder
// blade from 5 cm across to 15. All of it is drawn in the shader on the rest body (aBase), with no new triangles: the lines are
// the half-way contours of a warped noise at two scales, cut into open strands that taper by a third, slower noise (whole contours
// closed into rings), lighter than the skin and raised by a bump read off their own slope;
// the reach's edge is broken by noise so the marks end in tendrils, and far off they fade to nothing so they do not shimmer
function restJoint(name) { const b = PACK.ix.bones.find(x => x.name === name), L = PACK.ix.joints[b.head], R0 = PACK.rest, v = new THREE.Vector3(); for (const i of L) v.x += R0[i * 3], v.y += R0[i * 3 + 1], v.z += R0[i * 3 + 2]; return v.divideScalar(L.length); }
function markSkin(m, cold) {
  const line = s => { const hd = restJoint('head'), P = [restJoint(`finger3-1.${s}`), restJoint(`wrist.${s}`), restJoint(`lowerarm01.${s}`), restJoint(`upperarm01.${s}`), restJoint('neck01'), hd.clone().add(new THREE.Vector3((s === 'L' ? 1 : -1) * .055, .035, .05))];
      let L = 0; for (let i = 1; i < P.length; i++) L += P[i].distanceTo(P[i - 1]); return { P, L, L0: P[0].distanceTo(P[1]) + .05 }; },
    A = line('L'), B = line('R'), reach = A.L0 + Math.max(0, Math.min(1, cold)) * (A.L - A.L0);
  const blade = s => restJoint(`shoulder01.${s}`).add(new THREE.Vector3(0, -.07, -.075));
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { mkA: { value: A.P }, mkB: { value: B.P }, mkL: { value: reach }, mkS: { value: [blade('L'), blade('R')] }, mkR: { value: .05 + .1 * Math.max(0, Math.min(1, cold)) } });
    sh.vertexShader = 'attribute vec3 aBase; varying vec3 vMk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMk = aBase;');
    sh.fragmentShader = `varying vec3 vMk; uniform vec3 mkA[6]; uniform vec3 mkB[6]; uniform float mkL; uniform vec3 mkS[2]; uniform float mkR; float mkLine = 0.;
float mkH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mkN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(mkH(i), mkH(i + vec3(1, 0, 0)), f.x), mix(mkH(i + vec3(0, 1, 0)), mkH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(mkH(i + vec3(0, 0, 1)), mkH(i + vec3(1, 0, 1)), f.x), mix(mkH(i + vec3(0, 1, 1)), mkH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float mkSeg(vec3 p, vec3 a, vec3 b, float maxT) { vec3 ab = b - a; float l = length(ab); float t = clamp(dot(p - a, ab) / l, 0., min(l, maxT)); return length(p - a - ab / l * t); }
float mkPath(vec3 p, vec3 P[6]) { float d = 9., a = 0.; for (int i = 0; i < 5; i++) { float l = length(P[i + 1] - P[i]); if (mkL > a) d = min(d, mkSeg(p, P[i], P[i + 1], mkL - a)); a += l; } return d; }
float mkMarks(vec3 p) {
  float rag = (mkN(p * 34.) - .5) * .035, d = min(mkPath(p, mkA), mkPath(p, mkB)), m = 1. - smoothstep(.045, .075, d + rag);
  m = max(m, 1. - smoothstep(mkR * .55, mkR, min(length(p - mkS[0]), length(p - mkS[1])) + rag));
  if (m <= 0.) return 0.;
  vec3 q = p * 36. + vec3(mkN(p * 8.), mkN(p * 8. + 5.2), mkN(p * 8. + 9.7)) * 1.8; float n1 = mkN(q), n2 = mkN(q * 2.3 + 3.3), w1 = fwidth(n1), w2 = fwidth(n2);
  float br = mkN(q * .7 + 7.1), tw = smoothstep(.45, .7, br), l1 = 1. - smoothstep(0., (.012 + .022 * tw) + w1, abs(n1 - .5)), l2 = (1. - smoothstep(0., .02 + w2, abs(n2 - .5))) * .55 * smoothstep(.2, .6, n1);
  return max(l1 * smoothstep(.3, .46, br), l2 * smoothstep(.42, .58, br)) * m * (1. - smoothstep(.12, .35, w1)); }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n mkLine = mkMarks(vMk); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1 + vec3(.07, .075, .085), mkLine * .85);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float h = mkLine * .0007; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
   vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); if (abs(det) > 0.) normal = normalize(abs(det) * normal - g); }`); };
  m.customProgramCacheKey = () => 'skin-marks';
}
// a scar (Session 1079, L1; OG-001's extras strip, "the disabled (an eyepatch, scars)"; OG-065's Garrick, scarred): an old cut from
// over the brow down across the eye to the cheek, on one side. It lies on the rest face (aBase), so it is the same on every face
// the morphs make: from 3.4 cm over the eye's middle, 2 mm toward the nose, to 3.8 cm under it, 1.3 cm out, widest (4.8 mm) a little
// above its middle and tapering to its ends, its edges wavering by noise. Healed tissue is paler and pinker than the skin, a little
// shiny and raised, with a puckered margin a shade darker, and the stitches' marks cross it every 6 mm. Drawn in the skin's
// shader, with no new triangles; the brows grow none of their hairs on it (buildBrows)
export function scarLine(side) {
  const R0 = PACK.rest, L = [...new Set(PACK.G[`helper-${side === 'R' ? 'r' : 'l'}-eye`])]; let x = 0, y = 0, z = 0; for (const i of L) { x += R0[i * 3]; y += R0[i * 3 + 1]; z += R0[i * 3 + 2]; }
  x /= L.length; y /= L.length; z /= L.length; const s = Math.sign(x) || 1;
  return { A: [x - s * .002, y + .034], B: [x + s * .013, y - .038], z: z - .025, eye: [x, y, z] };
}
function scarDist(S, x, y) { const ax = S.B[0] - S.A[0], ay = S.B[1] - S.A[1], t = Math.max(0, Math.min(1, ((x - S.A[0]) * ax + (y - S.A[1]) * ay) / (ax * ax + ay * ay))); return { d: Math.hypot(x - S.A[0] - ax * t, y - S.A[1] - ay * t), t }; }
function scarSkin(m, side) {
  const S = scarLine(side), prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
    Object.assign(sh.uniforms, { scA: { value: new THREE.Vector2(...S.A) }, scB: { value: new THREE.Vector2(...S.B) }, scZ: { value: S.z } });
    sh.vertexShader = (sh.vertexShader.includes('attribute vec3 aBase;') ? '' : 'attribute vec3 aBase;\n') + 'varying vec3 vSc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSc = aBase;');
    sh.fragmentShader = `varying vec3 vSc; uniform vec2 scA; uniform vec2 scB; uniform float scZ; float scK = 0., scM = 0.;
float scH(vec3 p) { return fract(sin(dot(p, vec3(91.3, 217.9, 47.1))) * 24634.6345); }
float scN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(scH(i), scH(i + vec3(1, 0, 0)), f.x), mix(scH(i + vec3(0, 1, 0)), scH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(scH(i + vec3(0, 0, 1)), scH(i + vec3(1, 0, 1)), f.x), mix(scH(i + vec3(0, 1, 1)), scH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void scScar(vec3 p) { if (p.z < scZ) return; vec2 ab = scB - scA; float l = length(ab), t = clamp(dot(p.xy - scA, ab) / (l * l), 0., 1.);
  vec2 q = p.xy - scA - ab * t; float d = length(q) + (scN(p * 160.) - .5) * .0012 + (scN(p * 40.) - .5) * .0016, w = .0021 * pow(sin(3.1416 * min(1., t * 1.15)), .55) + .0003, aa = fwidth(d) + .0002;
  scK = 1. - smoothstep(w - aa, w + aa, d); scM = (1. - smoothstep(w, w + .0022, d)) * (1. - scK);
  float s = (t * l) / .006, st = abs(fract(s) - .5), across = abs(dot(q, vec2(-ab.y, ab.x) / l));
  scK = max(scK, (1. - smoothstep(.06, .12, st)) * (1. - smoothstep(w + .0012, w + .0024, across)) * step(.08, t) * step(t, .92) * .28); }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n scScar(vSc); diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .06 * scM), diffuseColor.rgb * vec3(1.08, 1., 1.) + vec3(.11, .07, .075), scK * .9);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .36, scK);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float h = scK * .0005 - scM * .00015; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
   vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); if (abs(det) > 0.) normal = normalize(abs(det) * normal - g); }`); };
  m.customProgramCacheKey = () => (key ? key.call(m) : 'skin') + '+scar' + side;
}

// freckles (Session 2835; canon §2, the Gatelanders "fair to ruddy, freckled"; owed since Session 806, a skin texture): `k` 0..1, how
// thick they lie. Spots in a 3.8 mm cell grid on the rest body (aBase), one at most a cell, kept where a cell's hash falls under the
// density there (a third of the cells to most of them), 1 to 2.6 mm across, a warm brown a little darker on some than others. They lie thickest across the nose's bridge
// and the cheeks under the eyes (an ellipse 13.6 cm wide and 7.2 cm high, 2.8 cm under the eyes' middle, on the face's front only, and
// none on the lids), and more thinly over the tops of the shoulders. Where a cell is under about a pixel the spots give way to their
// average, a faint warm darkening, so they do not shimmer far off. Drawn in the skin's shader, with no new triangles
function freckleSkin(m, k) {
  const E = ['L', 'R'].map(s => new THREE.Vector3(...scarLine(s).eye)), S = ['L', 'R'].map(s => restJoint(`shoulder01.${s}`)), prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, rr) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, rr);
    Object.assign(sh.uniforms, { frK: { value: Math.max(0, Math.min(1, k)) }, frE: { value: E }, frS: { value: S } });
    sh.vertexShader = (sh.vertexShader.includes('attribute vec3 aBase;') ? '' : 'attribute vec3 aBase;\n') + 'varying vec3 vFr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFr = aBase;');
    sh.fragmentShader = `varying vec3 vFr; uniform float frK; uniform vec3 frE[2]; uniform vec3 frS[2];
float frH(vec3 p) { return fract(sin(dot(p, vec3(57.31, 113.7, 241.9))) * 19371.473); }
float frMask(vec3 p) { vec3 c = (frE[0] + frE[1]) * .5; vec2 q = (p.xy - c.xy + vec2(0., .028)) / vec2(.068, .036);
  float f = (1. - smoothstep(.5, 1., length(q))) * smoothstep(c.z - .045, c.z - .03, p.z) * smoothstep(.013, .019, min(length(p - frE[0]), length(p - frE[1])));
  for (int i = 0; i < 2; i++) { vec3 d = p - frS[i] - vec3(0., .025, 0.); f = max(f, .5 * (1. - smoothstep(.035, .1, length(d))) * smoothstep(-.03, .01, d.y)); }
  return f; }
float frSpots(vec3 p) { float dens = frMask(p) * (.3 + .55 * frK); if (dens <= 0.) return 0.;
  vec3 g = p * 263., i = floor(g); float o = 0., aa = length(fwidth(g));
  if (aa > .9) return dens * .16;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = i + vec3(x, y, z); if (frH(c) > dens) continue;
    vec3 pt = c + vec3(frH(c + 3.1), frH(c + 7.7), frH(c + 11.3)); float r = .14 + .2 * frH(c + 5.5), d = length(pt - g);
    o = max(o, (1. - smoothstep(r - .06 - aa * .5, r + aa * .5, d)) * (.55 + .45 * frH(c + 9.2))); }
  return mix(o, dens * .16, smoothstep(.35, .9, aa)); }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float fr = frSpots(vFr); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .46, .34), fr * .85); }'); };
  m.customProgramCacheKey = () => (key ? key.call(m) : 'skin') + '+freckles';
}

// the risen dead's skin (Session 1403; S173's Hollowed and Ghoul, card F4's foes): `rot` 0..1. The skin greys and loses its blood, and
// is mottled in two slow noises, a grey-green of the grave and a dull bruise-purple; dark veins show through it (the half-way
// contours of a warped noise, as the Old Blood's marks are drawn, but darker and only where a third noise lets them); the eyes sink
// into dark hollows (from the eyes' rest places, 3.6 cm round) and the lips go grey. It is dry: rougher, and the skin's warm sheen
// goes. All in the skin's shader on the rest body (aBase), the same on every face and build, with no new triangles.
function rotSkin(m, rot) {
  const r = Math.max(0, Math.min(1, rot)), eyes = ['L', 'R'].map(s => new THREE.Vector3(...scarLine(s).eye)), prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.sheen = .18 * (1 - r); m.roughness = .6 + .3 * r;
  m.onBeforeCompile = (sh, rr) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, rr);
    Object.assign(sh.uniforms, { rtK: { value: r }, rtE: { value: eyes } });
    sh.vertexShader = (sh.vertexShader.includes('attribute vec3 aBase;') ? '' : 'attribute vec3 aBase;\n') + 'varying vec3 vRt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRt = aBase;');
    sh.fragmentShader = `varying vec3 vRt; uniform float rtK; uniform vec3 rtE[2];
float rtH(vec3 p) { return fract(sin(dot(p, vec3(43.7, 171.3, 97.9))) * 31718.927); }
float rtN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(rtH(i), rtH(i + vec3(1, 0, 0)), f.x), mix(rtH(i + vec3(0, 1, 0)), rtH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(rtH(i + vec3(0, 0, 1)), rtH(i + vec3(1, 0, 1)), f.x), mix(rtH(i + vec3(0, 1, 1)), rtH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 rtSkin(vec3 c, vec3 p) {
  float k = rtK, lum = dot(c, vec3(.3, .55, .15));
  c = mix(c, vec3(lum) * vec3(.95, .97, .9), .6 * k) * (1. - .12 * k);
  float n1 = rtN(p * 7.) * .65 + rtN(p * 19.) * .35, n2 = rtN(p * 4. + 11.3) * .6 + rtN(p * 13. + 2.1) * .4;
  c = mix(c, c * vec3(.64, .78, .55), smoothstep(.38, .68, n1) * k);
  c = mix(c, c * vec3(.72, .5, .66), smoothstep(.5, .78, n2) * .9 * k);
  vec3 q = p * 30. + vec3(rtN(p * 6.), rtN(p * 6. + 4.4), rtN(p * 6. + 8.8)) * 2.; float v = rtN(q), w = fwidth(v);
  float vein = (1. - smoothstep(0., .045 + w, abs(v - .5))) * smoothstep(.4, .62, rtN(p * 5. + 21.7)) * (1. - smoothstep(.15, .4, w));
  c = mix(c, c * vec3(.42, .44, .6), vein * .85 * k);
  float e = min(length(p - rtE[0]), length(p - rtE[1])); c *= 1. - .6 * k * (1. - smoothstep(.012, .036, e));
  return c; }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = rtSkin(diffuseColor.rgb, vRt);'); };
  m.customProgramCacheKey = () => (key ? key.call(m) : 'skin') + '+rot';
}

// bark for skin (Session 2944; Bláthnat's, OG-054 at c: the Rooted One "a tree that remembers", the critic's 29 Nov note: "what the art has
// that we lack: bark"): `k` 0..1, how far it has grown over her. She stays a person (Michael's C on #1911, the canon's Old Blood): the bark
// grows up the limbs from the ends, from the fingertips past the wrist and the elbow toward the shoulder, from the toes past the ankle and
// the knee toward the hip, a k's share of each limb's length, and from a half up the neck and over the head. Since Session 2969 (the critic's
// 3 Dec note: "a green mask set in a brown frame") it grows into the face too, over the brow, the cheeks and the chin, and spares only the
// eyes with their lids, the nose's ridge and the mouth, each a little smaller as k rises, so the face reads as grown out of the bark. Its
// edge breaks into islands of plates. The bark itself is
// plates between furrows that run along the limb (the half-way contours of a noise squeezed along the limb's bone; on the neck and head,
// upright), crossed here and there by a crack, grey-brown with a paler grey on some plates and grey-green lichen, the furrows dark with
// moss in them; the plates stand 1.2 mm proud by a bump read off their own slope; rough, and the skin's warm sheen dulled. Far off the
// furrows give way to their average so they do not shimmer. The Old Blood's marks, drawn after, lie over it as pale tracery. All in the
// skin's shader on the rest body (aBase), the same on every pose and build, with no new triangles
export function barkPaths() {
  const out = {}; for (const s of ['L', 'R']) {
    const k = restJoint(`finger3-1.${s}`), w = restJoint(`wrist.${s}`), tip = k.clone().add(k.clone().sub(w).setLength(.075));
    const t = restJoint(`toe3-1.${s}`), a = restJoint(`foot.${s}`), toe = t.clone().add(t.clone().sub(a).setLength(.045));
    out['arm' + s] = [tip, w, restJoint(`lowerarm01.${s}`), restJoint(`upperarm01.${s}`)]; out['leg' + s] = [toe, a, restJoint(`lowerleg01.${s}`), restJoint(`upperleg01.${s}`)]; }
  const E = ['L', 'R'].map(s => new THREE.Vector3(...scarLine(s).eye)); out.face = E[0].clone().add(E[1]).multiplyScalar(.5).add(new THREE.Vector3(0, -.035, 0));
  out.eyeX = Math.abs(E[0].x - E[1].x) / 2; out.neck = [restJoint('neck01'), restJoint('head')]; out.skull = restJoint('head').add(new THREE.Vector3(0, .085, .01)); return out;
}
// the arms lead the legs (Session 2960): at her .75 an arm is bark to the shoulder (1.35·k, the whole arm from k .74), a leg past the knee (1.1·k)
const BARK_ARM = 1.35;
// edge (Session 3029): the scalp's shell of a barked head, whose hairline fades to the skin's plain colour (o.skin) under the fringe: lit
// off the skin, that fade read as a pale green band between the brow's bark and the hair. Its first half is cut away on a ragged line (the
// body's own bark shows to the shell's dark), and what is left of the fade takes the bark by it (1 - hl)
function barkSkin(m, bark, edge = false) {
  const k = Math.max(0, Math.min(1, bark)), P = barkPaths(), len = Q => { let L = 0; for (let i = 1; i < Q.length; i++) L += Q[i].distanceTo(Q[i - 1]); return L; };
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.sheen = .18 * (1 - .6 * k);
  m.onBeforeCompile = (sh, rr) => { if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, rr);
    Object.assign(sh.uniforms, { bkAL: { value: P.armL }, bkAR: { value: P.armR }, bkLL: { value: P.legL }, bkLR: { value: P.legR }, bkRA: { value: Math.min(1, k * BARK_ARM) * len(P.armL) },
      bkRL: { value: Math.min(1, k * 1.1) * len(P.legL) }, bkNk: { value: P.neck }, bkSk: { value: P.skull }, bkFc: { value: P.face }, bkE: { value: P.eyeX }, bkK: { value: k } });
    sh.vertexShader = (sh.vertexShader.includes('attribute vec3 aBase;') ? '' : 'attribute vec3 aBase;\n') + 'varying vec3 vBk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBk = aBase;');
    sh.fragmentShader = `varying vec3 vBk; uniform vec3 bkAL[4]; uniform vec3 bkAR[4]; uniform vec3 bkLL[4]; uniform vec3 bkLR[4]; uniform float bkRA; uniform float bkRL;
uniform vec3 bkNk[2]; uniform vec3 bkSk; uniform vec3 bkFc; uniform float bkE; uniform float bkK; float bkV = 0., bkH = 0.;
float bkHs(vec3 p) { return fract(sin(dot(p, vec3(71.3, 159.1, 33.7))) * 28461.913); }
float bkN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(bkHs(i), bkHs(i + vec3(1, 0, 0)), f.x), mix(bkHs(i + vec3(0, 1, 0)), bkHs(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bkHs(i + vec3(0, 0, 1)), bkHs(i + vec3(1, 0, 1)), f.x), mix(bkHs(i + vec3(0, 1, 1)), bkHs(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void bkLimb(vec3 p, vec3 P[4], float reach, float R, inout float best, inout vec3 ax) { float a = 0.;
  for (int i = 0; i < 3; i++) { vec3 ab = P[i + 1] - P[i]; float l = length(ab); if (reach > a) { float t = clamp(dot(p - P[i], ab) / l, 0., min(l, reach - a)), d = length(p - P[i] - ab / l * t) / R;
      if (d < best) { best = d; ax = ab / l; } } a += l; } }
vec3 bkSkin(vec3 c, vec3 p) {
  float best = 9.; vec3 ax = vec3(0., 1., 0.); bkLimb(p, bkAL, bkRA, .075, best, ax); bkLimb(p, bkAR, bkRA, .075, best, ax); bkLimb(p, bkLL, bkRL, .1, best, ax); bkLimb(p, bkLR, bkRL, .1, best, ax);
  float rag = (bkN(p * 30.) - .5) * .5, m = 1. - smoothstep(.75, 1., best + rag * .5);
  vec3 nb = bkNk[1] - bkNk[0]; float nt = clamp(dot(p - bkNk[0], nb) / dot(nb, nb), 0., 1.), up = smoothstep(.45, .7, bkK);
  float neck = (1. - smoothstep(.06, .075, length(p - bkNk[0] - nb * nt) + rag * .02)) * smoothstep(.55 - .5 * bkK, .75 - .5 * bkK, nt + rag * .2);
  vec2 fq = (p.xy - bkFc.xy) / (vec2(.06, .085) * (1.35 - .5 * bkK)); float face = (1. - smoothstep(.75, 1.2, length(fq) + (bkN(p * 45. + 1.7) - .5) * .7)) * smoothstep(bkFc.z - .085, bkFc.z - .06, p.z);
  vec2 fm = p.xy - bkFc.xy - vec2(0., .035); float fs = 1.3 - .4 * bkK, ny = clamp(-(fm.y + .005) / .043, 0., 1.);
  float fd = min(min(length((vec2(abs(fm.x), fm.y) - vec2(bkE, 0.)) / vec2(.02, .013)), length((fm - vec2(0., -.07)) / vec2(.026, .013))), length(vec2(fm.x, fm.y + .005 + ny * .043)) / mix(.008, .015, ny)) / fs;
  float feat = smoothstep(.9, 1.9, fd + (bkN(p * 60. + 2.9) - .5) * .9);
  float head = max(1. - smoothstep(.13, .15, length(p - bkSk)), face) * mix(1., feat, face);
  if (max(neck, head) * up > m) ax = vec3(0., 1., 0.); m = max(m, max(neck, head) * up);
  if (m <= 0.) return c;
  float isl = smoothstep(.42, .58, m + (bkN(p * 24. + 4.1) - .5) * .6 + (bkN(p * 70. + 8.3) - .5) * .35); if (isl <= 0.) return c;
  float al = dot(p, ax); vec3 cr = p - ax * al, w = vec3(bkN(p * 24.), bkN(p * 24. + 3.1), bkN(p * 24. + 7.3)) - .5;
  vec3 q = cr * 150. + ax * (al * 9.) + w * 1.1; float n = bkN(q), fw = fwidth(n), fur = 1. - smoothstep(0., .1 + fw, abs(n - .5));
  float n2 = bkN(cr * 40. + ax * (al * 110.) + w * 2.), cra = (1. - smoothstep(0., .05 + fwidth(n2), abs(n2 - .5))) * smoothstep(.55, .72, bkN(p * 13. + 5.3));
  float far = smoothstep(.15, .4, fw); fur = mix(max(fur, cra * .8), .3, far);
  vec3 b = mix(vec3(.042, .033, .022), vec3(.1, .092, .075), smoothstep(.3, .7, bkN(q * .3 + 2.2)));
  b = mix(b, vec3(.14, .17, .1), smoothstep(.6, .76, bkN(p * 30. + 11.)) * .75 * (1. - fur));
  b = mix(b, mix(b * .22, vec3(.012, .022, .006), .4), fur);
  bkV = isl; bkH = isl * (1. - fur) * .0012 * (1. - far); return mix(c, b, isl); }
` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (edge ? ' diffuseColor.a *= step(.5 + (nz(vBk * vec3(140., 60., 140.) + 3.7) - .5) * .5, hl); diffuseColor.rgb = mix(diffuseColor.rgb, bkSkin(diffuseColor.rgb, vBk), 1. - hl); bkV *= 1. - hl; bkH *= 1. - hl;' : ' diffuseColor.rgb = bkSkin(diffuseColor.rgb, vBk);'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .92, bkV);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
   vec3 g = sign(det) * (dFdx(bkH) * r1 + dFdy(bkH) * r2); if (abs(det) > 0.) normal = normalize(abs(det) * normal - g); }`); };
  m.customProgramCacheKey = () => (key ? key.call(m) : 'skin') + (edge ? '+barkEdge' : '+bark');
}

// ── the genome ──
// g: 0 woman .. 1 man; age: .1875 is 11, .5 is 25, 1 is 90; muscle, weight, height, prop: 0..1; race: {caucasian, african, asian};
// face: {target: -1..1}; skin, hair, eyes: colours; dress: {tunic, trousers, boots, belt, mantle, skirt: 'short'|'knee'|'long'|null,
// hairLen: 0..1, beard: 0..1}
function macroWeights(G) {
  // under 25 (Session 1081) the child's targets come in, MakeHuman's age of 11 at .1875, the youngest the genome goes; from 25 to 90
  // the young and the old as before, so every grown body is as it was
  const W = {}, gw = { male: G.g, female: 1 - G.g }, a = Math.min(1, Math.max(.1875, G.age ?? .5)), aw = a < .5 ? { child: (.5 - a) / .3125, young: (a - .1875) / .3125 } : { young: 1 - (a - .5) / .5, old: (a - .5) / .5 };
  const lvl = v => v < .5 ? { min: 1 - 2 * v, average: 2 * v, max: 0 } : { min: 0, average: 2 - 2 * v, max: 2 * v - 1 };
  const mw = lvl(G.muscle), ww = lvl(G.weight), h = G.height, hw = h < .5 ? { min: 1 - 2 * h, max: 0 } : { min: 0, max: 2 * h - 1 };
  for (const [r, rw] of Object.entries(G.race)) for (const gn in gw) for (const an in aw) W[`macrodetails/${r}-${gn}-${an}`] = rw * gw[gn] * aw[an];
  for (const gn in gw) for (const an in aw) { const k = gw[gn] * aw[an];
    for (const m in mw) for (const w in ww) if (!(m === 'average' && w === 'average')) W[`macrodetails/universal-${gn}-${an}-${m}muscle-${w}weight`] = k * mw[m] * ww[w];
    for (const hh in hw) W[`macrodetails/height/${gn}-${an}-averagemuscle-averageweight-${hh}height`] = k * hw[hh];
    W[`macrodetails/proportions/${gn}-${an}-averagemuscle-averageweight-idealproportions`] = k * (G.prop ?? .6); }
  return W;
}
function morph(G) {
  const { rest, T, ix } = PACK, P = rest.slice(), add = (t, w) => { if (!t || Math.abs(w) < 1e-4) return; const { idx, d } = t; for (let k = 0; k < idx.length; k++) { const i = idx[k] * 3; P[i] += d[k * 3] * 1e-4 * w; P[i + 1] += d[k * 3 + 1] * 1e-4 * w; P[i + 2] += d[k * 3 + 2] * 1e-4 * w; } };
  for (const [n, w] of Object.entries(macroWeights(G))) add(T[n], w);
  for (const [n, v] of Object.entries(G.face || {})) { const pair = ix.face.filter(f => f.name.startsWith(n + '|')); if (pair.length) { add(T[pair[v > 0 ? 1 : 0].name], Math.abs(v)); } else add(T[n], Math.max(0, v)); }
  return P;
}

// a garment: a fitting shell's region, pushed out along its normals, skinned like the body
// no point is pushed across the body's middle (Session 2932): in a groove on the middle (the small of a slight back, the crotch, between
// the breasts) the normals of the two sides meet, and a 3–5 cm push carried each side's points past the middle's, folding the shell over
// on itself; a point that would cross stops on the middle, so the shell bridges the groove as cloth does
// the skirts (Session 1164 adds the knee-length tunic, OG-109's Mark formal tunic worn longer): a short one is cut from its own small
// region at rest -.2; a knee-length one from the long skirt's shell at -.345, over the kneecap (the joint is at -.369); a long one is the whole shell
const SKIRT_CUT = { short: -.2, knee: -.345, long: -2 }, skirtR = D => D.skirt === 'short' ? PACK.R.skirtShort : PACK.R.skirtLong;
function geomFor(P, index, push = 0) {
  const g = new THREE.BufferGeometry(), pos = P.slice(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals();
  if (push) { const n = g.attributes.normal.array, used = new Uint8Array(PACK.N), R0 = PACK.rest; for (const i of index) used[i] = 1; for (let i = 0; i < PACK.N; i++) if (used[i]) { const d = typeof push === 'function' ? push(R0[i * 3], R0[i * 3 + 1], R0[i * 3 + 2], i) : push; const x0 = pos[i * 3]; pos[i * 3] += n[i * 3] * d; if (x0 * pos[i * 3] < 0) pos[i * 3] = 0; pos[i * 3 + 1] += n[i * 3 + 1] * d; pos[i * 3 + 2] += n[i * 3 + 2] * d; } g.computeVertexNormals(); }
  g.setAttribute('aBase', new THREE.BufferAttribute(PACK.rest, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(PACK.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(PACK.skinWeight, 4)); return g;
}
function clip(index, P, f) { const out = []; for (let t = 0; t < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2], y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3; if (f(y)) out.push(a, b, c); } return new Uint32Array(out); }


// hair cards: strips rooted on a surface, combed and falling under gravity, kept outside the head, tapering to the tip
let STRANDS = null, RND = Math.random;
// a seeded stream for everything a genome's look depends on (the co-op rule: one villager looks the same to everyone)
export function seeded(seed) { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function strandTex() {
  if (STRANDS) return STRANDS; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.clearRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) { const sx = Math.random() * 64, len = 150 + Math.random() * 106, l = 40 + Math.random() * 60, w = .8 + Math.random() * 1.6;
    const g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(${l * 2.5},${l * 2.5},${l * 2.5},1)`); g.addColorStop(.8, `rgba(${l * 2.5},${l * 2.5},${l * 2.5},.9)`); g.addColorStop(1, `rgba(${l * 2.5},${l * 2.5},${l * 2.5},0)`);
    x.strokeStyle = g; x.lineWidth = w; x.beginPath(); x.moveTo(sx, 0); x.bezierCurveTo(sx + (Math.random() - .5) * 6, len * .3, sx + (Math.random() - .5) * 8, len * .7, sx + (Math.random() - .5) * 10, len); x.stroke(); }
  STRANDS = new THREE.CanvasTexture(c); STRANDS.colorSpace = THREE.SRGBColorSpace; return STRANDS;
}
function surfaceOf(P, tris, centre) {
  const nrm = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < tris.length; t += 3) { A.fromArray(P, tris[t] * 3); B.fromArray(P, tris[t + 1] * 3); C.fromArray(P, tris[t + 2] * 3); const n = B.clone().sub(A).cross(C.clone().sub(A));
    for (let k = 0; k < 3; k++) { const v = tris[t + k]; if (!nrm.has(v)) nrm.set(v, new THREE.Vector3()); nrm.get(v).add(n); } }
  const pts = [], ns = []; for (const [v, n] of nrm) { const p = new THREE.Vector3().fromArray(P, v * 3); n.normalize(); if (centre && n.dot(p.clone().sub(centre)) < 0) n.negate(); pts.push(p); ns.push(n); } return { pts, ns };
}
function hairCards(P, tris, o) {
  // roots by area over the triangles
  const area = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); let tot = 0;
  for (let t = 0; t < tris.length; t += 3) { A.fromArray(P, tris[t] * 3); B.fromArray(P, tris[t + 1] * 3); C.fromArray(P, tris[t + 2] * 3); const a = B.clone().sub(A).cross(C.clone().sub(A)).length() / 2; tot += a; area.push(tot); }
  const pos = [], uv = [], idx = [], nor = [], down = new THREE.Vector3(0, -1, 0), back = new THREE.Vector3(0, 0, -1);
  for (let k = 0; k < o.n; k++) {
    let r = RND() * tot, lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < r) lo = m + 1; else hi = m; } const t = lo * 3;
    A.fromArray(P, tris[t] * 3); B.fromArray(P, tris[t + 1] * 3); C.fromArray(P, tris[t + 2] * 3); let u = RND(), v = RND(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = A.clone().multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v), n = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    if (o.outward && n.clone().dot(p.clone().sub(o.outward)) < 0) n.negate();
    const front = o.outward && o.sweep ? Math.max(0, Math.min(1, (p.z - o.outward.z) / .05)) : 0; const want = back.clone().multiplyScalar(o.comb).addScaledVector(down, o.fall * (1 - front)).addScaledVector(down, -.9 * front); const tan = want.clone().addScaledVector(n, -want.dot(n)); if (tan.lengthSq() < 1e-6) tan.copy(down);
    let dir = tan.normalize().addScaledVector(n, o.lift).normalize(); const L = o.len * (.7 + .5 * RND()), seg = o.seg, w0 = o.width * (.8 + .4 * RND());
    const pts = [p.clone().addScaledVector(n, o.rootOff)]; for (let s = 1; s <= seg; s++) { const behind = !o.sweep || pts[s - 1].z < o.outward.z - .01 || pts[s - 1].y < o.hugMinY; dir.addScaledVector(down, behind ? o.grav : 0); if (!behind) dir.addScaledVector(back, .25); dir.normalize(); const q = pts[s - 1].clone().addScaledVector(dir, L / seg);
      for (const S of o.surfs || []) { let bi = 0, bd = 1e9; for (let j = 0; j < S.pts.length; j++) { const d = S.pts[j].distanceToSquared(q); if (d < bd) { bd = d; bi = j; } } const lim = o.rootOff + .0018 * s, h = q.clone().sub(S.pts[bi]).dot(S.ns[bi]); if (bd < .0064 && (h < lim || (o.hug && h < lim + .035 && (o.hugMinY == null || q.y > o.hugMinY)))) q.addScaledVector(S.ns[bi], lim - h); }
      dir.copy(q).sub(pts[s - 1]).normalize();
      if (o.faceZ != null && q.y < p.y - .01 && q.z > o.faceZ) { q.z = o.faceZ - .005; dir.z = Math.min(dir.z, 0); dir.normalize(); }
      if (o.shoulderY && q.y < o.shoulderY && q.z > o.backZ) q.z = o.backZ - RND() * .01; pts.push(q); }
    const base = pos.length / 3; for (let s = 0; s <= seg; s++) { const d = s < seg ? pts[s + 1].clone().sub(pts[s]) : pts[s].clone().sub(pts[s - 1]), sraw = d.clone().cross(n), side = (sraw.length() > .3 * d.length() ? sraw : d.clone().cross(new THREE.Vector3(0, 0, 1))).normalize(), w = w0 * (1 - .55 * s / seg);
      pos.push(pts[s].x - side.x * w, pts[s].y - side.y * w, pts[s].z - side.z * w, pts[s].x + side.x * w, pts[s].y + side.y * w, pts[s].z + side.z * w); nor.push(n.x, n.y, n.z, n.x, n.y, n.z); const vv = s / seg; uv.push(0, vv, 1, vv); if (s < seg) { const a = base + s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const nV = pos.length / 3, si = new Uint16Array(nV * 4), sw = new Float32Array(nV * 4); for (let i = 0; i < nV; i++) { si[i * 4] = o.bone; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const m = new THREE.MeshStandardMaterial({ map: strandTex(), color: o.color, alphaTest: .42, side: THREE.DoubleSide, roughness: .62 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); if (dot(normal, vViewPosition) < 0.) normal = -normal;'); };
  const mesh = new THREE.SkinnedMesh(g, m); mesh.noCast = true; mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: strandTex(), alphaTest: .42 }); return mesh;
}

// ── groomed hair (Session 804): strands that lie on the head ──
// Session 770's cards were combed by a fixed direction and fell free, so at the temples they crossed and stood off the
// head. Here every strand walks over the head's own surface at its own small height (its layer), toward where the style
// sends it: down and back from a centre parting (loose and short), or to a gathering point (a braid, two braids, a tail,
// a bun), where the gathered part is built as a whole: three interleaved locks, a hanging bundle, a coil. Below the head
// a strand or a braid falls under gravity and is pushed off the neck, back and shoulders.
function surfGrid(P, tris, keep, cell = .025) {
  const N = P.length / 3, nx = new Float32Array(N * 3), used = new Uint8Array(N), R = PACK.rest;
  for (let t = 0; t < tris.length; t += 3) { const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { nx[v] += cx; nx[v + 1] += cy; nx[v + 2] += cz; used[v / 3] = 1; } }
  // the cells are one block over the points' bounds, each cell's points in a run of one array in the order they came (Session 1279: the
  // Map of cells, keyed by number since Session 1196, was still the biggest single cost of a body's build; the same points, the same nearest)
  const pts = [], ci = [];
  for (let v = 0; v < N; v++) { if (!used[v] || !keep(R[v * 3], R[v * 3 + 1], R[v * 3 + 2])) continue; const p = new THREE.Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), n = new THREE.Vector3(nx[v * 3], nx[v * 3 + 1], nx[v * 3 + 2]).normalize();
    ci.push(Math.floor(p.x / cell), Math.floor(p.y / cell), Math.floor(p.z / cell)); pts.push({ p, n, v }); }
  let i0 = 1e9, j0 = 1e9, k0 = 1e9, i1 = -1e9, j1 = -1e9, k1 = -1e9; for (let t = 0; t < ci.length; t += 3) { i0 = Math.min(i0, ci[t]); i1 = Math.max(i1, ci[t]); j0 = Math.min(j0, ci[t + 1]); j1 = Math.max(j1, ci[t + 1]); k0 = Math.min(k0, ci[t + 2]); k1 = Math.max(k1, ci[t + 2]); }
  const NI = Math.max(0, i1 - i0 + 1), NJ = Math.max(0, j1 - j0 + 1), NK = Math.max(0, k1 - k0 + 1), at = new Int32Array(NI * NJ * NK + 1), run = new Int32Array(pts.length);
  const X = new Float64Array(pts.length), Y = new Float64Array(pts.length), Z = new Float64Array(pts.length), cOf = t => ((ci[t * 3] - i0) * NJ + ci[t * 3 + 1] - j0) * NK + ci[t * 3 + 2] - k0;
  for (let t = 0; t < pts.length; t++) { at[cOf(t) + 1]++; X[t] = pts[t].p.x; Y[t] = pts[t].p.y; Z[t] = pts[t].p.z; }
  for (let c = 1; c < at.length; c++) at[c] += at[c - 1]; { const fill = at.slice(0, -1); for (let t = 0; t < pts.length; t++) run[fill[cOf(t)]++] = t; }
  return { pts, near(q) { const i = Math.floor(q.x / cell) - i0, j = Math.floor(q.y / cell) - j0, k = Math.floor(q.z / cell) - k0, qx = q.x, qy = q.y, qz = q.z; let best = -1, bd = 1e9;
      for (let a = -1; a <= 1; a++) { const ia = i + a; if (ia < 0 || ia >= NI) continue; for (let b = -1; b <= 1; b++) { const jb = j + b; if (jb < 0 || jb >= NJ) continue; for (let c = -1; c <= 1; c++) { const kc = k + c; if (kc < 0 || kc >= NK) continue;
        const cc = (ia * NJ + jb) * NK + kc; for (let r = at[cc], e = at[cc + 1]; r < e; r++) { const t = run[r], dx = X[t] - qx, dy = Y[t] - qy, dz = Z[t] - qz, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = t; } } } } }
      return best < 0 ? null : pts[best]; },
    // the point of the surface furthest along a direction from a centre: where a gathering point goes
    extreme(c, d, f = () => true) { let best = null, bs = -1e9; for (const e of pts) { if (!f(e.p)) continue; const s = e.p.clone().sub(c).normalize().dot(d); if (s > bs) { bs = s; best = e; } } return best; } };
}
// height of q over the surface (the plane of its nearest point), or null off the surface
const heightOver = (S, q) => { const e = S.near(q); return e ? { e, h: (q.x - e.p.x) * e.n.x + (q.y - e.p.y) * e.n.y + (q.z - e.p.z) * e.n.z } : null; };
let LOCK = null;
function lockTex() {
  if (LOCK) return LOCK; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = 'rgb(205,205,205)'; x.fillRect(0, 0, 64, 256);
  const r = seeded('lock'); for (let i = 0; i < 90; i++) { const sx = r() * 64, l = 150 + r() * 105; x.strokeStyle = `rgba(${l},${l},${l},.8)`; x.lineWidth = .6 + r() * 1.4; x.beginPath(); x.moveTo(sx, 0); x.bezierCurveTo(sx + (r() - .5) * 6, 90, sx + (r() - .5) * 6, 170, sx, 256); x.stroke(); }
  LOCK = new THREE.CanvasTexture(c); LOCK.colorSpace = THREE.SRGBColorSpace; LOCK.wrapS = LOCK.wrapT = THREE.RepeatWrapping; return LOCK;
}
function skinTo(g, bone) { const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }
function cardMat(color) {
  const m = new THREE.MeshStandardMaterial({ map: strandTex(), color, alphaTest: .42, side: THREE.DoubleSide, roughness: .78 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); if (dot(normal, vViewPosition) < 0.) normal = -normal;'); }; return m;
}
// a strand's texture v at its point i of n: from v0 at the root to v1 at the tip, or with vR (Session 1688) from v0 to v1 over its first vR
// points and v1 from there on, so the texture's thin foot is only the root's first few cm and not the first third of a long strand
const strandV = (S, i, n) => S.vR ? S.v0 + (S.v1 - S.v0) * Math.min(1, i / S.vR) : S.v0 + (S.v1 - S.v0) * i / Math.max(1, n - 1);
// cards along strands: each strand is {pts, ns, w}; the card lies flat on the surface under it (its width along strand x normal)
function strandCards(strands, color, bone) {
  // (Session 1315: into arrays of their size, through two vectors kept for the walk, not three new ones a point; the same numbers)
  let nv = 0, ni = 0; for (const S of strands) { const n = S.pts.length; if (n >= 2) { nv += n * 2; ni += (n - 1) * 6; } }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new (nv - 1 >= 65535 ? Uint32Array : Uint16Array)(ni), d = new THREE.Vector3(), side = new THREE.Vector3(); let vp = 0, ip = 0;
  for (const S of strands) { const n = S.pts.length; if (n < 2) continue; const base = vp;
    for (let s = 0; s < n; s++) { if (s < n - 1) d.subVectors(S.pts[s + 1], S.pts[s]); else d.subVectors(S.pts[s], S.pts[s - 1]); d.normalize(); const nn = S.ns[s]; side.crossVectors(d, nn); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
      const w = S.w * (1 - (S.tip ?? .5) * (s / (n - 1)) ** 2), p = S.pts[s], o = vp * 3; pos[o] = p.x - side.x * w; pos[o + 1] = p.y - side.y * w; pos[o + 2] = p.z - side.z * w; pos[o + 3] = p.x + side.x * w; pos[o + 4] = p.y + side.y * w; pos[o + 5] = p.z + side.z * w;
      nor[o] = nor[o + 3] = nn.x; nor[o + 1] = nor[o + 4] = nn.y; nor[o + 2] = nor[o + 5] = nn.z; const v = strandV(S, s, n); uv[vp * 2] = 0; uv[vp * 2 + 1] = v; uv[vp * 2 + 2] = 1; uv[vp * 2 + 3] = v; vp += 2;
      if (s < n - 1) { const a = base + s * 2; idx[ip++] = a; idx[ip++] = a + 1; idx[ip++] = a + 2; idx[ip++] = a + 1; idx[ip++] = a + 3; idx[ip++] = a + 2; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.SkinnedMesh(skinTo(g, bone), cardMat(color)); m.noCast = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: strandTex(), alphaTest: .42 }); return m;
}
// a tube along a centre line (radius per point), textured with lengthwise locks
function tubeGeom(line, rad, sides = 8, twist = 0) {
  const pos = [], uv = [], idx = [], n = line.length; let len = 0;
  for (let s = 0; s < n; s++) { if (s) len += line[s].distanceTo(line[s - 1]); const T = (s < n - 1 ? line[s + 1].clone().sub(line[s]) : line[s].clone().sub(line[s - 1])).normalize();
    const X = new THREE.Vector3(0, 0, 1).cross(T); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); const Y = T.clone().cross(X);
    for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2 + twist * len, p = line[s].clone().addScaledVector(X, Math.cos(a) * rad[s]).addScaledVector(Y, Math.sin(a) * rad[s]); pos.push(p.x, p.y, p.z); uv.push(k / sides, len * 14); }
    if (s < n - 1) for (let k = 0; k < sides; k++) { const a = s * (sides + 1) + k, b = a + sides + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// tubeGeom winds its faces inward (its front faces look into the tube); turned out, so a tube seen from outside is drawn and lit from outside
// indexed geometries joined into one, positions and indices only, its normals worked out again (Session 1236, the tassel)
function mergeGeoms(gs) { const pos = [], idx = []; let n = 0; for (const g of gs) { const p = g.attributes.position.array; for (const v of p) pos.push(v); for (const i of g.index.array) idx.push(i + n); n += p.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// the rolled hood's centre line (Session 1255): the collar's ring repeats points where its columns meet and steps up and down between them,
// so the roll was a crumpled tube. Points within 4 mm of the last are dropped, the rest smoothed four times (the ends kept) and laid
// again 1.5 cm apart along a curve through them (`step`; the fur collar's, Session 1931, 3 cm)
function hoodLine(raw, step = .015) { const pts = [raw[0]]; for (const q of raw.slice(1)) if (q.distanceTo(pts[pts.length - 1]) > .004) pts.push(q.clone());
  if (pts.length < 3) return raw; for (let it = 0; it < 4; it++) { const prev = pts.map(q => q.clone()); for (let i = 1; i < pts.length - 1; i++) pts[i].lerpVectors(prev[i], prev[i - 1].clone().add(prev[i + 1]).multiplyScalar(.5), .5); }
  const c = new THREE.CatmullRomCurve3(pts); return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / step))); }
function turnOut(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); return g; }
const lockMat = color => new THREE.MeshStandardMaterial({ map: lockTex(), color, roughness: .78 });
// a braid's three locks and its core (Session 1501). The locks were laid on the braid's 1 cm line, about four and a half points to a
// crossing, so the depth term (twice the crossing's rate) had two points a wave and each lock was a zigzag of straight sticks; round, apart
// and with the hair's texture wound round them, they read as a chain of twisted links with daylight between. Now: the line is laid again
// three times finer along a curve through it; each lock is an oval, wide in the braid's face and thin through it, so neighbours meet
// edge to edge; the texture runs along the lock as combed hair does (no wind); and a darker core down the middle fills what shows between them.
// pts: the braid's centre line; nrm(i): the outward normal at its point i; per: points to a crossing; tp(s): the taper at point s (a float)
function braidLocks(pts, nrm, w, per, closed, tp, col, bone, mat) {
  const SUB = 3, n = pts.length, M = closed ? n * SUB : (n - 1) * SUB + 1, curve = new THREE.CatmullRomCurve3(pts.map(p => p.clone()), closed, 'centripetal'), out = [];
  const C = [], X = [], N2 = [], S = [];
  for (let j = 0; j < M; j++) { const s = j / SUB, q = curve.getPoint(closed ? j / M : j / (M - 1)), i0 = Math.floor(s) % n, i1 = closed ? (i0 + 1) % n : Math.min(i0 + 1, n - 1), f = s - Math.floor(s);
    const T = curve.getTangent(closed ? j / M : j / (M - 1)).normalize(), Nn = nrm(i0).clone().lerp(nrm(i1), f), x = T.clone().cross(Nn).normalize(); C.push(q); X.push(x); N2.push(x.clone().cross(T)); S.push(s); }
  for (let i = 0; i < 3; i++) { const lk = [];
    for (let j = 0; j < M; j++) { const t = tp(S[j]), ph = S[j] / per * Math.PI * 2 + i * Math.PI * 2 / 3; lk.push(C[j].clone().addScaledVector(X[j], Math.sin(ph) * w * .36 * t).addScaledVector(N2[j], Math.sin(2 * ph) * w * .16 * t)); }
    const pos = [], uv = [], idx = [], sides = 6; let len = 0;
    for (let j = 0; j < M; j++) { if (j) len += lk[j].distanceTo(lk[j - 1]); const T = (closed ? lk[(j + 1) % M].clone().sub(lk[(j + M - 1) % M]) : lk[Math.min(j + 1, M - 1)].clone().sub(lk[Math.max(j - 1, 0)])).normalize();
      const W = N2[j].clone().cross(T).normalize(), Th = T.clone().cross(W), t = tp(S[j]);
      for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, p = lk[j].clone().addScaledVector(W, Math.cos(a) * w * .4 * t).addScaledVector(Th, Math.sin(a) * w * .22 * t); pos.push(p.x, p.y, p.z); uv.push(k / sides, len * 14); }
      if (j < M - 1 || closed) for (let k = 0; k < sides; k++) { const a = j * (sides + 1) + k, b = ((j + 1) % M) * (sides + 1) + k; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.SkinnedMesh(skinTo(turnOut(g), bone), mat); m.name = 'braid' + i; m.userData.axis = { line: lk, sides }; out.push(m); }
  { const line = closed ? pts.concat([pts[0]]) : pts, rad = line.map((q, s) => w * .24 * tp(closed ? 1 : s)), core = new THREE.SkinnedMesh(skinTo(turnOut(tubeGeom(line, rad, 5)), bone), lockMat(col.clone().multiplyScalar(.55)));
    core.name = 'braid3'; core.userData.axis = { line, sides: 5 }; out.push(core); }
  return out;
}
// a line falling from a start under gravity, pushed off the body to a clearance
function drape(S, start, dir0, L, clearAt, o = {}) {
  const line = [start.clone()], dir = dir0.clone().normalize(), step = .01;
  for (let l = 0; l < L; l += step) { const pl = o.pull && o.pull(line[line.length - 1]); if (pl) dir.add(pl); dir.y -= o.grav ?? .25; dir.normalize(); const q = line[line.length - 1].clone().addScaledVector(dir, step);
    const clear = clearAt(q); for (let it = 0; it < 3; it++) { const hit = heightOver(S, q), c = hit && o.room ? clear + o.room[hit.e.v] : clear; if (hit && hit.h < c) q.addScaledVector(hit.e.n, c - hit.h); }
    if (o.keepX != null) q.x = start.x + Math.max(-o.keepX, Math.min(o.keepX, q.x - start.x));
    dir.copy(q).sub(line[line.length - 1]).normalize(); line.push(q); }
  // smoothed, so the push-outs do not leave kinks, then cleared once more
  for (let it = 0; it < 6; it++) for (let i = 1; i < line.length - 1; i++) line[i].lerp(line[i - 1].clone().add(line[i + 1]).multiplyScalar(.5), .5);
  for (const q of line.slice(1)) { const hit = heightOver(S, q), c = clearAt(q) + (hit && o.room ? o.room[hit.e.v] : 0); if (hit && hit.h < c) q.addScaledVector(hit.e.n, c - hit.h); }
  return line;
}
// how far out of its clearance the plait lies down the breast (Session 1665): its own half-thickness, so the locks sit on the cloth
const PLAIT_LIE = .012;
// loose hair's strands reach the strand texture's opaque end this far from the root (Session 1688)
// (Session 2986, the critic's 3 Dec note on Bláthnat: "the fringe's strands end in a hard stair-step line at the brow") a strand's root
// started at v .2 to .85 of strandTex, where at .85 every stroke is already drawn, so a full-width card began on a square end 1.6 cm wide and
// the front hairline was a row of those ends at their roots' heights. Now the root starts at v .1 to .25 (LOOSE_V0), where the strokes, each
// faded out at its own length, begin one by one (all are drawn from v .47), and it climbs to 1 over LOOSE_VR, LOOSE_VE more by the hairline (by
// the square of how fine it is there): the front strands feather in over about a centimetre; the ones behind them, under the front's hair, are
// opaque 9 mm up as before, which the brow's cover (S1681) asks
const LOOSE_VR = .02, LOOSE_VE = .02, LOOSE_V0 = .15, TEMPLE_FEATHER = .005, TEMPLE_FALL = .3;
const HAIR_STYLES = ['short', 'loose', 'braid', 'braids', 'tail', 'bun', 'crown', 'plait', 'shaved'];
export { HAIR_STYLES };
// the sleeve's place along the forearm (Session 1228), for the checks
export { slvX };
export { SWORDS };
function buildHair(P, G, heads, scalpTris, headB, rnd, checks = true) {
  const out = [], style = G.hair?.style ?? ((G.hairLen ?? .3) < .45 ? 'short' : 'loose'), len = G.hair?.len ?? G.hairLen ?? .3, col = sRGB(...G.hairCol);
  const R0 = PACK.rest, neckY0 = .6, S = surfGrid(P, PACK.G['body'], (x, y, z) => (y > neckY0 - .02) || (y > .25 && Math.abs(x) < .2));
  // (Session 1607: the tied styles' region reaches lower at the sides; the head's centre and reach stay the old region's, so the tie does not move)
  const bb = new THREE.Box3(); for (const v of scalpTris === PACK.R.tiedRoots ? PACK.R.scalpRoots : scalpTris) bb.expandByPoint(new THREE.Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); const hc = bb.getCenter(new THREE.Vector3()), hr = bb.getSize(new THREE.Vector3()).multiplyScalar(.5); hc.y -= .02;
  // clear of the clothes: the tunic's layers, and the fur mantle's eleven shells over the shoulders; a coat's collar, its fur, and its hood
    const D = G.dress || {}, neckY = heads['neck01'].y, nk = heads['neck01'], coatC = coatOn(D) ? (D.coatFur ? .085 : .06) : 0, clearAt = q => { const k = Math.max(0, Math.min(1, (neckY - .01 - q.y) / .02)); return .02 + k * k * (3 - 2 * k) * ((D.mantle && q.y > neckY - .3 ? .1 : coatC && q.y > neckY - .3 ? coatC : D.tunic ? .045 : .02) - .02); };
  // a coat's hood lying rolled on the back (Session 1153): over the roll's band (rollAt) the hair is set out from the neck's axis past the
  // roll's outside and 4.5 cm more (a tail's strands fan about that far round its line), easing in over 5 cm above it; below its middle it
  // falls straight on from the roll's widest for a roll's width and eases back over 5 cm, not tucked under it. So it runs from its tie down over the roll. A floor from the axis and not a clearance off the body: 15 cm out, the body's grid finds no near point
  const rollFloor = !(coatC && D.coatHood === 'down') ? null : (() => { const bodyR = th => { const R = rollAt(th), y = neckY + R.y, c = new THREE.Vector3(nk.x, y, nk.z), e = S.extreme(c, new THREE.Vector3(Math.sin(th), 0, -Math.cos(th)), p => Math.abs(p.y - y) < .02); return e ? Math.hypot(e.p.x - nk.x, e.p.z - nk.z) : .08; };
    const T = Array.from({ length: 13 }, (_, i) => bodyR(-ROLL_TH + 2 * ROLL_TH * i / 12));
    return q => { const dx = q.x - nk.x, dz = nk.z - q.z, th = Math.atan2(dx, dz); if (Math.abs(th) > ROLL_TH) return; const R = rollAt(th), dy = q.y - (neckY + R.y), e = .05, w = dy > 0 ? R.r + e : 2 * R.r + e; if (Math.abs(dy) > w) return;
      const f = (th + ROLL_TH) / (2 * ROLL_TH) * 12, i = Math.min(11, Math.floor(f)), bR = T[i] + (T[i + 1] - T[i]) * (f - i), inner = dy < 0 ? R.r : dy < R.r ? Math.sqrt(R.r * R.r - dy * dy) : 0, k = Math.min(1, (w - Math.abs(dy)) / e);
      const floor = bR + (coatC + R.r + inner + .045) * k * k * (3 - 2 * k), rho = Math.hypot(dx, dz); if (rho < floor && rho > 1e-6) { q.x = nk.x + dx / rho * floor; q.z = nk.z - dz / rho * floor; } }; })();
  const onHead = q => q.y > heads['neck01'].y + .03, faceZ = hc.z + .02, backZ = heads['neck01'].z - .04;
  // gathering points, on the surface
  const gp = d => { const e = S.extreme(hc, d.normalize(), p => p.y > heads['neck01'].y + .02); return { p: e.p.clone().addScaledVector(e.n, .012), n: e.n.clone() }; };
  // the plait over the shoulder (Session 1443, OG-025, OG-001; Michael's A on #272): gathered low behind one ear, its side by the seed
  const plaitS = style === 'plait' ? (rnd() < .5 ? -1 : 1) : 0;
  // shaved sides (Session 1446, OG-025's Markmen; Michael's A on #272, "a shaved side"): both sides of the head shorn to a stubble and
  // a strip over the top, about 8 cm wide, combed back into one braid that starts high on the back of the head
  const gather = style === 'shaved' ? [gp(new THREE.Vector3(0, -.2, -1))] : style === 'braid' || style === 'tail' ? [gp(new THREE.Vector3(0, -.55, -1))] : style === 'braids' ? [gp(new THREE.Vector3(-.75, -.75, -.55)), gp(new THREE.Vector3(.75, -.75, -.55))] : style === 'bun' ? [gp(new THREE.Vector3(0, .2, -1))] : plaitS ? [gp(new THREE.Vector3(.8 * plaitS, -.75, -.5))] : [];
  // the crown braid (Session 1443, OG-025's Markwomen): one braid laid round the head as a ring, over the top behind the hairline and low
  // round the back over the occiput, every strand combed to the ring's nearest point. The ring is the head's own surface by bearing, set out
  // by the braid's half-thickness, smoothed round and laid again 1 cm apart, closed
  const crownW = .026 * (.85 + .3 * len), crown = style !== 'crown' ? null : (() => { const raw = [];
    for (let i = 0; i < 48; i++) { const ph = i / 48 * Math.PI * 2, f = (1 + Math.cos(ph)) / 2, el = -.12 + (1.05 + .12) * f * f, d = new THREE.Vector3(Math.sin(ph) * Math.cos(el), Math.sin(el), Math.cos(ph) * Math.cos(el));
      const e = S.extreme(hc, d, p => p.y > heads['neck01'].y + .04); raw.push({ p: e.p.clone(), n: e.n.clone() }); }
    for (let it = 0; it < 4; it++) { const pv = raw.map(r => r.p.clone()), nv = raw.map(r => r.n.clone()); raw.forEach((r, i) => { const a = (i + 47) % 48, b = (i + 1) % 48; r.p.lerpVectors(pv[i], pv[a].clone().add(pv[b]).multiplyScalar(.5), .5); r.n.copy(nv[i]).add(nv[a]).add(nv[b]).normalize(); }); }
    const c = new THREE.CatmullRomCurve3(raw.map(r => r.p.clone().addScaledVector(r.n, crownW * .5 + .004)), true), n = Math.round(c.getLength() / .01), line = c.getSpacedPoints(n);
    // a strand is combed to the ring's foot (its line brought down onto the skin), not its middle, so it lies flat under the braid and
    // does not stand up into it. Each strand goes to the foot at its own bearing round the head's axis, out from a whorl at the crown: combed to
    // the nearest point, the top of the head parted down its middle to the ring's two sides and left a bare line there
    const foot = line.map(q => { const e = S.near(q); return e ? q.clone().sub(e.n.clone().multiplyScalar(crownW * .5)) : q.clone(); }), az = foot.map(f => Math.atan2(f.x - hc.x, f.z - hc.z));
    // a point of the scalp the braid lies over (within its half-width of the foot), which the seam's count reads as covered
    return { line, n, under: q => foot.some(f => f.distanceTo(q) < crownW * .6), near: q => { const a = Math.atan2(q.x - hc.x, q.z - hc.z); let bd = 1e9, bp = null; for (let i = 0; i < n; i++) { const d = Math.abs(((az[i] - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (d < bd) { bd = d; bp = foot[i]; } } return { p: bp }; } }; })();
  // the strands over the head
  const area = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); let tot = 0;
  // (Session 1576: a crop's sideburn, a strip in front of the ear, takes its roots 2.5 times as densely, so it reads as hair and not as a few strands)
  // the tied styles' band (Session 1607): the sides from 0.7 cm over the ear to 2.3 cm above it and the temple in front, which the old region left bare
  const sideBand = (x, y, z) => Math.abs(x) > .055 && z > .015 && z < .09 && y < .765 && y > .735, tiedR = scalpTris === PACK.R.tiedRoots;
  const burnTri = t => { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = scalpTris[t + k] * 3; x += R0[v] / 3; y += R0[v + 1] / 3; z += R0[v + 2] / 3; } return style === 'short' && z > .058 && y < .745 && Math.abs(x) > .045; };
  // (Session 1681) the crop's first 3.5 cm behind the front hairline takes 1.8 times its share of the roots, from the same count: at one share
  // the strands that climb the brow left gaps a centimetre deep between their clumps along the hairline
  const browTri = t => { if (style !== 'short') return false; let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = scalpTris[t + k] * 3; x += R0[v] / 3; y += R0[v + 1] / 3; z += R0[v + 2] / 3; } return z > .06 && Math.abs(x) < .06 && y < HL_Y + .031 - .03 * (x / .075) ** 2; };
  for (let t = 0; t < scalpTris.length; t += 3) { A.fromArray(P, scalpTris[t] * 3); B.fromArray(P, scalpTris[t + 1] * 3); C.fromArray(P, scalpTris[t + 2] * 3); tot += B.clone().sub(A).cross(C.clone().sub(A)).length() / 2 * (burnTri(t) ? 2.5 : browTri(t) ? 1.8 : 1); area.push(tot); }
  // the ears' reach either side of the head (Session 1568): a loose lock passes outside it, as a curtain, not round the ear
  const earW = [0, 0]; if (style === 'loose') for (const i of bodyV()) { const x = P[i * 3] - hc.x, y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(z - hc.z) < .045 && y < hc.y && y > hc.y - .08) { const k = x < 0 ? 0 : 1; earW[k] = Math.max(earW[k], Math.abs(x)); } }
  let rootV = 0, lockN = 0, lockFlat = 0, lockRun = 0, tuckN = 0, tuckTop = -1, sideN = 0, crownMiss = 0, edgeN = 0, edgeW = 0, backN = 0, backW = 0, tN = 0, tW = 0, tbN = 0, tbW = 0; const strands = [], short = style === 'short', free = style === 'loose', L = short ? .05 + .1 * len : free ? .12 + .5 * len : .5, nS = short ? 1400 : free ? 2200 : style === 'crown' ? 3000 : style === 'shaved' ? 4200 : 1700, step = .009, thick = short ? .009 : free ? .02 : .011;
  for (let k = 0; k < nS; k++) {
    let r = rnd() * tot, lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < r) lo = m + 1; else hi = m; } const t = lo * 3;
    A.fromArray(P, scalpTris[t] * 3); B.fromArray(P, scalpTris[t + 1] * 3); C.fromArray(P, scalpTris[t + 2] * 3); let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = A.clone().multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v), side = Math.abs(p.x - hc.x) < .004 ? (rnd() < .5 ? -1 : 1) : Math.sign(p.x - hc.x);
    // a root off the strip, on a shaved style, is stubble: drawn in the scalp's shell (Session 1582), not as cards
    const shT = style === 'shaved' ? .036 + .008 * rnd() : 0, shv = style === 'shaved' && Math.abs(p.x - hc.x) > shT; if (shv) continue;
    const off = .003 + thick * rnd() ** .7, g = crown ? crown.near(p) : gather.length === 2 ? gather[side < 0 ? 0 : 1] : gather[0];
    let q = p.clone(), e = S.near(q), n = e ? e.n.clone() : p.clone().sub(hc).normalize(); q.addScaledVector(n, .003);
    // the parting (Session 874): only the strands rooted forward of the crown split to either side; behind it the side pull
    // grows smoothly from nothing at the midline, so no seam of bare scalp runs down the back of the head
    const sx = Math.max(-1, Math.min(1, (p.x - hc.x) / hr.x)), fore = Math.max(0, Math.min(1, (p.z - hc.z + .02) / .06));
    // the front hairline (Session 875): a strand rooted within 1.5 cm of it is finer, down to a third of the width at the edge,
    // so the hair thins out onto the brow instead of starting at full width on one line
    const r0 = new THREE.Vector3().fromArray(R0, scalpTris[t] * 3).multiplyScalar(1 - u - v).addScaledVector(new THREE.Vector3().fromArray(R0, scalpTris[t + 1] * 3), u).addScaledVector(new THREE.Vector3().fromArray(R0, scalpTris[t + 2] * 3), v);
    // and at the temples and over the ears (Session 879) by the root's distance to the region's border, so the side of the brow
    // is not a step of full-width strands where the region's triangles stop
    const E = scalpTris === PACK.R.cropRoots ? PACK.cropEdge : scalpTris === PACK.R.tiedRoots ? PACK.tiedEdge : PACK.scalpEdge, eD = E[scalpTris[t]] * (1 - u - v) + E[scalpTris[t + 1]] * u + E[scalpTris[t + 2]] * v, wS = Math.max(Math.max(0, Math.min(1, (r0.z + .04) / .03)) * (1 - Math.max(0, Math.min(1, (r0.z - .04) / .02))), tiedR ? Math.max(0, Math.min(1, (Math.abs(r0.x) - .048) / .01)) * (1 - Math.max(0, Math.min(1, (r0.z - .1) / .012))) : 0);
    const hlR = HL_Y - .004 - .03 * (r0.x / .075) ** 2, hlT = tiedR && Math.abs(r0.x) > .062 ? Math.min(hlR, .742 + 3 * Math.max(0, r0.z - .08)) : hlR, eFw = w => Math.min(r0.z > .04 ? Math.max(0, Math.min(1, (r0.y - hlT) / w)) : 1, 1 - wS * (1 - Math.min(1, eD / w))), eF = eFw(.015), fine0 = .35 + .65 * eF * eF * (3 - 2 * eF);
    // the parting closes at the brow (Session 1681, Michael's note on #272): a root within 2 cm of the midline and 3 cm of the front hairline
    // splits to its side less, down to not at all on the line itself, so the parting starts behind the hairline; split from the very edge,
    // the strands either side left a triangle of bare brow 2 cm wide and 2 cm deep in the crop, under their roots' faded ends
    const partK = Math.max(Math.min(1, Math.abs(r0.x) / .025), Math.max(0, Math.min(1, (r0.y - hlR) / .06))), sideW = .45 * (fore * side * partK * partK * (3 - 2 * partK) + (1 - fore) * sx);
    // loose hair's face-framing locks (Session 1568, Michael's note on #272): a root at the side, forward of the crown, sweeps down past the
    // temple and over the ear instead of back over the skull, leaves the head at the side and falls in front of the shoulder
    // it runs back and out over the skull first, so no strand lies on the brow or the temple, and hangs once it is past the face's width
    // (Session 1676) it falls a little back from the ear to 12 cm over the neck's joint, then forward (0.7 to 1 down) until the joint's height, so it
    // comes onto the shoulder in front of its top and goes on down the breast (0.14 to 1); it fell back all the way before, met the shoulder's top
    // behind its crown and ran 10 to 13 cm forward along it almost level, a shelf of hair that pointed at the arm from behind
    const lock = free && Math.abs(sx) > .3 && p.z > hc.z - .025, lockUp = Math.max(0, 1 - (Math.abs(sx) - .3) / .25), tuck = free && D.mantle && !lock, tuckY = tuck ? neckY - .05 - .06 * rnd() : 0, clr = q => tuck ? .02 : clearAt(q), lockZ = q => { const a = Math.max(0, Math.min(1, (neckY + .12 - q.y) / .03)), b = Math.max(0, Math.min(1, (neckY - q.y) / .03)); return -.08 + .78 * a * (1 - b) + .14 * b; }, hang = q => q.y < hc.y + .01 && (q.z < hc.z || Math.abs(q.x - hc.x) > .072);
    // the crop is short at the back and sides (Session 1576): a root within 5 cm over the ear's top (rest y .742) is shorter, down to 0.3 of
    // the length by the ear and at the nape; at the side it is combed back along the head and not down across the ear; the sideburn's, in front of the ear, 1.2 to 2.2 cm
    // whatever the crop's length, fall straight down
    const cropK = short ? Math.max(0, Math.min(1, (r0.y - .742) / .05)) : 1, cropS = cropK < 1 && Math.abs(r0.x) > .045 && r0.z > -.03, burn = cropS && r0.z > .058 && r0.y < .745, cropW = cropS ? (burn ? new THREE.Vector3(0, -1, -.1) : new THREE.Vector3(0, -.4, -1)) : null;
    // the sideburn lies under the front hairline's height, which reads it all as the hairline's edge: it keeps 0.75 of a strand's width
    // the strip's edge (Session 1582): a root within 1.2 cm of it is finer, down to 0.4 of the width, so the strip thins onto the stubble
    // loose hair's locks at the temple (Session 3003): a lock rooted in the band between the brow's corner and the ear, in front of the ear, runs back
    // and out to the curtain over its first 3 to 4 cm, and by the region's edge (within 1.5 cm of it, which is all of that band) it was a third of a
    // strand's width and fading in over 4 cm, so it crossed the temple unseen: the hairline came down the brow to its corner and stopped, and the
    // curtain fell straight from 2 cm behind it, a step. There it thins over TEMPLE_FEATHER instead, and comes up to opaque over LOOSE_VR alone
    const tpl = free && lock && tiedR ? Math.max(0, Math.min(1, (Math.abs(r0.x) - .055) / .01)) * Math.max(0, Math.min(1, (r0.z - .045) / .01)) * (1 - Math.max(0, Math.min(1, (r0.y - .78) / .015))) : 0, eT = tpl ? eFw(TEMPLE_FEATHER) : 0, fineT = tpl ? fine0 + (.35 + .65 * eT * eT * (3 - 2 * eT) - fine0) * tpl : fine0;
    const stK = shT ? Math.max(0, Math.min(1, (shT - Math.abs(p.x - hc.x)) / .012)) : 1, fine = (burn ? Math.max(.75, fineT) : fineT) * (.4 + .6 * stK * stK * (3 - 2 * stK));
    // a woman's (by the genome's sex, G.g) thins out over its lower 2.8 cm and does not end on a line at the ear's middle
    if (burn && r0.y < .708 + .028 * (1 - (G.g ?? .5)) * rnd()) continue;
    const pts = [q.clone()], ns = [n.clone()], dir = new THREE.Vector3(), myL = burn ? .012 + .01 * rnd() : L * (free ? (.7 + .45 * rnd()) * (1 - .22 * sx * sx) : .75 + .4 * rnd()) * (.3 + .7 * cropK), relY = free ? hc.y - .03 - .035 * rnd() : 0; let fell = -1, under = false, nRel = null;
    // the root sits on the skin and the strand rises into its layer over its first 5 cm (Session 877), so the hairline is not
    // a row of strands standing off the forehead and the crown has some lift; loose and short hair stand higher than pulled-back styles
    const offAt = l => { const k = Math.min(1, l / .05); return .003 + (off - .003) * k * k * (3 - 2 * k); };
    for (let l = 0; l < (crown ? .3 : myL + (g ? 1 : 0)); l += step) {
      let want;
      if (g) { want = g.p.clone().sub(q).normalize(); const front = Math.max(0, Math.min(1, (q.z - hc.z + .01) / .05)); if (!crown) want.z -= 1.4 * front; }
      else { const back = Math.max(Math.max(0, Math.min(1, (faceZ + .02 - q.z) / .1)), TEMPLE_FALL * tpl); want = lock ? (hang(q) ? new THREE.Vector3(side * .12, -1, lockZ(q)) : new THREE.Vector3(side * .6, -(.25 + .75 * back), -(1 - .75 * back))) : new THREE.Vector3(sideW, -(.25 + .75 * back), -(1 - .55 * back));
        // loose hair leaves the skull where the skull turns under (its surface faces down), so it parts from it on a tangent and
        // with no ledge; then it falls straight down with a little spread to the side, and never back in toward the head's axis,
        // so it hangs as wide as the head and is not pinched in to the nape
        if (free && (lock || q.z < hc.z) && q.y < hc.y - .02 && (under || n.y < -.08 || q.y < relY - .05)) { under = true; if (fell < 0) { fell = pts.length - 1; nRel = n.clone(); } const ax = new THREE.Vector3(q.x - hc.x, 0, q.z - hc.z).normalize(); want.set(sx * .08, -1, lock ? lockZ(q) : 0);
          const din = dir.x * ax.x + dir.z * ax.z; if (din < 0 && !(tuck && q.y < neckY + .06)) { dir.x -= din * ax.x; dir.z -= din * ax.z; } }
        // under the fur mantle (Session 1668, Michael's note on #272) the hair is worn inside the collar and goes in toward the nape over
        // its last 8 cm, so its foot rounds in under the fur's edge and is not a flat slab standing off the neck with a level, blunt hem
        if (tuck && under && q.y < neckY + .06) { const k = Math.min(1, (neckY + .06 - q.y) / .06); want.x += (nk.x - q.x) * 14 * k; want.z += (nk.z - q.z) * 14 * k; } }
      // up the brow (Session 1681, Michael's note on #272): where the skin faces forward, "back" (−z) is almost all along its normal and the
      // projection below left only the side pull, so a strand rooted on the forehead ran sideways along the hairline and the two sides
      // parted from the midline, leaving a bare triangle over the brow; on skin facing forward the wanted way also climbs, as hair combed
      // back goes up over the brow before it goes back over the skull
      // (Session 1700, Michael's note on #272) a face-framing lock climbs too, by lockUp: all of it at the lock's inner edge (|sx| .3), none
      // 0.25 further out. It used to leave sideways from its root while the strand beside it climbed, so loose hair's front was a square
      // recess between the locks, with a step 1.5 cm deep where one met the other and the notch at the parting between them
      if (!g && !(lock && hang(q)) && !(free && under)) want.y += 1.1 * Math.max(0, Math.min(1, (n.z - .25) / .45)) * (lock ? lockUp : 1);
      if (cropW) want.lerp(cropW, 1 - cropK);
      const stick = g || short || (free ? !under && !(lock && hang(q)) : onHead(q)), hit = stick ? heightOver(S, q) : null;
      if (stick && hit) want.addScaledVector(hit.e.n, -want.dot(hit.e.n));
      want.normalize(); dir.lerp(want, l === 0 ? 1 : .5).normalize();
      const q2 = q.clone().addScaledVector(dir, step), h2 = heightOver(S, q2);
      if (h2) { const o2 = offAt(l + step), c = stick || onHead(q2) ? o2 : clr(q2) + o2; if (stick || h2.h < c) q2.addScaledVector(h2.e.n, c - h2.h); n.copy(h2.e.n); }
      if (!stick) { n.set(q2.x, 0, q2.z - heads['neck01'].z).normalize(); if (nRel) n.lerp(nRel, Math.max(0, 1 - (pts.length - fell) / 8)).normalize(); }
      if (lock) { const cur = side * (q2.x - hc.x), w = earW[side < 0 ? 0 : 1] + .006, k = Math.max(0, Math.min(1, (hc.y + .02 - q2.y) / .03)); if (cur < w) q2.x = hc.x + side * (cur + (w - cur) * k); }
      if (!onHead(q2) && q2.z > backZ && Math.abs(q2.x) < (lock ? .065 : .12)) q2.z = backZ;
      pts.push(q2); ns.push(n.clone()); q = q2;
      if (g && q.distanceTo(g.p) < (crown ? off + .008 : .012)) break;
      // under the fur mantle loose hair is worn inside the collar (Session 874): the fur's eleven shells stand 10 cm off the neck,
      // too thick for the hair to lie over without a tangle where it comes back out, so the strand ends where the collar takes it
      // (Session 1668: a tucked strand goes 5 to 11 cm under the neck's joint, down inside the fur, so its end is never a hem over the collar)
      if (free && D.mantle && under && q.y < (tuck ? tuckY : neckY - .01)) { if (tuck) { tuckN++; tuckTop = Math.max(tuckTop, q.y - neckY); } break; } }
    // what fell is smoothed, so the push-outs over the shoulders and the mantle leave a curve and not a stepped shelf, then cleared once more
    if (fell > 0) { for (let it = 0; it < 8; it++) for (let i = fell + 1; i < pts.length - 1; i++) pts[i].lerp(pts[i - 1].clone().add(pts[i + 1]).multiplyScalar(.5), .5);
      for (const q3 of pts.slice(fell + 1)) { const h3 = heightOver(S, q3), c = (onHead(q3) ? 0 : clr(q3)) + off; if (h3 && h3.h < c) q3.addScaledVector(h3.e.n, c - h3.h); } }
    if (rollFloor) for (const q3 of pts) if (!onHead(q3)) rollFloor(q3);
    // a face-framing lock's longest run below the jaw that is flatter than 25 degrees under the level (Session 1676): a shelf along the shoulder
    if (lock) { lockN++; let run = 0, best = 0; for (let i = 1; i < pts.length; i++) { const d = pts[i].clone().sub(pts[i - 1]), dl = d.length(); if (pts[i].y < hc.y - .08 && dl > 0 && d.y / dl > -.42) { run += dl; best = Math.max(best, run); } else run = 0; } if (best > .03) lockFlat++; lockRun = Math.max(lockRun, best); }
    if (r0.z > .04 && !burn) { if (eF < .5) { edgeN++; edgeW += fine; } else if (eF >= 1) { backN++; backW += fine; } }
    if (sideBand(r0.x, r0.y, r0.z)) sideN++;
    if (r0.z > -.01 && r0.z < .04 && Math.abs(r0.x) > .05) { if (eD < .0075) { tN++; tW += fine; } else if (eD >= .015) { tbN++; tbW += fine; } }
    if (crown && q.distanceTo(g.p) > off + .008) crownMiss++;
    // (Session 1496: a crown's strand ends at the ring at the strand texture's opaque end, v 1, and runs back from there at a braid's .35 m to
    // the texture; run 0 up, as the braids' are, its 2 to 10 cm took only the texture's faded foot, under the alpha test, so the hair round
    // the ring was all but bare skin and the braid stood on it as a hoop. A root by the hairline, finer, starts lower in the fade, so the
    // short strands there thin out onto the brow and do not stop on one hard line)
    // (Session 1576, Michael's note on #272: the short crop's strands ran 0 up too. A 5 to 15 cm strand combed back left its first third
    // under the alpha test, so the crop began 4 cm behind its hairline and the temples and the band over the ear were bare skin. It ends
    // at the opaque end now, as the crown's do, and its roots by the hairline start lower in the fade)
    // (Session 1688, Michael's note on #272: loose hair ran 0 up its whole length, so a 30 cm strand's first 12 cm were the texture's thin foot,
    // under the alpha test; nothing covered the front of the head but the scalp's painted shell, and the strands seemed to start at the crown.
    // Its strands now come up to the opaque end over their first 4 cm and stay there; by the hairline they start lower in the fade, as the crop's do)
    strands.push({ r0x: r0.x, pts, ns, w: (short ? .008 : free ? (lock ? .012 : .008) : crown ? .015 : .011) * (.8 + .4 * rnd()) * fine, tip: free ? .85 : .5, ...crown || short ? { v0: Math.max(0, Math.min(1 - pts.length * step / .35, .2 + .65 * (fine - .35) / .65)), v1: 1 } : free && !g ? { v0: .1 + LOOSE_V0 * (fine - .35) / .65, v1: 1, vR: (LOOSE_VR + LOOSE_VE * (1 - tpl) * (1 - (fine - .35) / .65) ** 2) / step } : { v0: 0, v1: Math.min(1, pts.length * step / (g ? .35 : myL)) } });
    // the front's highest root on the texture (Session 2986): under v .47, where strandTex's strokes still start one by one, no square end
    if (free && !g && r0.z > .04) rootV = Math.max(rootV, strands.at(-1).v0);
  }
  // the brow's cover (Session 1681): over the midline, 4 cm either side of it, the widest stretch no strand's opaque part (its card's v over .55)
  // covers, in three 5 mm bands from 2 to 3.5 cm over the lowest front root; front strands that ran sideways left 1.5 cm bare at the parting
  let partGap = 0; if (checks) { let hy = Infinity; for (const s of strands) if (Math.abs(s.r0x) < .015 && s.pts[0].z > hc.z + .05) hy = Math.min(hy, s.pts[0].y);
    if (hy < Infinity) for (let b = 0; b < 3; b++) { const y0 = hy + .02 + b * .005, iv = [], X = .04; for (const s of strands) s.pts.forEach((q, i) => { if (strandV(s, i, s.pts.length) > .55 && q.z > hc.z && q.y > y0 && q.y < y0 + .005 && Math.abs(q.x - hc.x) < X + .01) iv.push([q.x - hc.x - s.w / 2, q.x - hc.x + s.w / 2]); });
      iv.sort((a, b) => a[0] - b[0]); let at = -X; for (const [a, c] of iv) { if (a > at) partGap = Math.max(partGap, Math.min(a, X) - at); at = Math.max(at, c); if (at >= X) break; } partGap = Math.max(partGap, X - Math.min(at, X)); } }
  // the checks' numbers: strand points under the skin, and strand points lying on the face (by the rest place of the skin under them)
  // and Session 877's: how high the roots sit on the skin, and how high the hair stands over the crown
  // (Session 1315: a third of the hair's time, and no part of the hair; the game asks for none, makePerson's o.hairStats false)
  let rootH = 0, crownH = 0, crownN = 0, inside = 0, onFace = 0, pts = 0, seamN = 0, seamBare = 0, bandN = 0, bandBare = 0, cornerN = 0, cornerBare = 0; if (checks) { for (const st of strands) { const h0 = heightOver(S, st.pts[0]); if (h0) rootH = Math.max(rootH, h0.h); }
  for (const st of strands) for (const q of st.pts) { pts++; const hit = heightOver(S, q); if (!hit) continue; if (hit.h < -.001) inside++; if (q.y > hc.y + .04) { crownH += hit.h; crownN++; }
    const v = hit.e.v, x = R0[v * 3], y = R0[v * 3 + 1], z = R0[v * 3 + 2]; if (hit.h < .03 && z > .05 && y > .6 && y < HL_Y - .01 - .03 * (x / .075) ** 2 && Math.abs(x) < .07) onFace++; }
  // Session 874's number, the seam: points down the back of the scalp's midline, above the occiput, with no strand over them within 4 mm
  const SG = new Map(), sk = (x, y, z) => (Math.floor(x / .01) * 4096 + Math.floor(y / .01)) * 4096 + Math.floor(z / .01);
  for (const st of strands) for (const q of st.pts) { const k = sk(q.x, q.y, q.z); if (!SG.has(k)) SG.set(k, []); SG.get(k).push(q); }
  const nearStrand = (q, n, G_ = SG) => { let bd = 1e9; const i = Math.floor(q.x / .01), j = Math.floor(q.y / .01), k = Math.floor(q.z / .01), d = new THREE.Vector3();
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const w of G_.get(((i + a) * 4096 + (j + b)) * 4096 + (k + c)) || []) { d.copy(w).sub(q); const h = d.dot(n); if (h < -.004 || h > .02) continue; bd = Math.min(bd, d.addScaledVector(n, -h).lengthSq()); } return Math.sqrt(bd); };
  for (let t = 0; t < scalpTris.length; t += 3) { A.fromArray(P, scalpTris[t] * 3); B.fromArray(P, scalpTris[t + 1] * 3); C.fromArray(P, scalpTris[t + 2] * 3);
    const tn = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (tn.dot(A.clone().sub(hc)) < 0) tn.negate();
    for (const q of [A.clone().add(B).add(C).multiplyScalar(1 / 3), A.clone().add(B).multiplyScalar(.5), B.clone().add(C).multiplyScalar(.5), C.clone().add(A).multiplyScalar(.5)]) if (q.z < hc.z - .03 && Math.abs(q.x - hc.x) < .015 && q.y > hc.y - .02) { seamN++; if (nearStrand(q, tn) > .004 && !(crown && crown.under(q))) seamBare++; } }
  // and the band's: points of the region over the ear and the temple with no strand over them within 4 mm (Session 1607)
  // (over the tied styles' region whatever the style, so a style on the old region counts the band it leaves bare)
  const BT = PACK.R.tiedRoots; for (let t = 0; t < BT.length; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = BT[t + k] * 3; x += R0[v] / 3; y += R0[v + 1] / 3; z += R0[v + 2] / 3; } if (!sideBand(x, y, z)) continue;
    A.fromArray(P, BT[t] * 3); B.fromArray(P, BT[t + 1] * 3); C.fromArray(P, BT[t + 2] * 3); const tn = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (tn.dot(A.clone().sub(hc)) < 0) tn.negate();
    for (const q of [A.clone().add(B).add(C).multiplyScalar(1 / 3), A.clone().add(B).multiplyScalar(.5), B.clone().add(C).multiplyScalar(.5), C.clone().add(A).multiplyScalar(.5)]) { bandN++; if (nearStrand(q, tn) > .004) bandBare++; } }
  // the temple's corner (Session 3003): points of the tied styles' region in front of the ear and under the brow's corner (|x| over 6 cm, z .05 to .1,
  // y under .785) with no strand over them within 5 mm where it is drawn at least half opaque (its texture's v .5 on), which a hairline that stops at the
  // brow's corner leaves bare: the step between it and the curtain falling 2 cm behind
  if (free) { const SO = new Map(); for (const st of strands) st.pts.forEach((q, i) => { if (strandV(st, i, st.pts.length) < .5) return; const k = sk(q.x, q.y, q.z); if (!SO.has(k)) SO.set(k, []); SO.get(k).push(q); });
    for (let t = 0; t < BT.length; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = BT[t + k] * 3; x += R0[v] / 3; y += R0[v + 1] / 3; z += R0[v + 2] / 3; } if (!(Math.abs(x) > .06 && z > .05 && z < .1 && y < .785)) continue;
      A.fromArray(P, BT[t] * 3); B.fromArray(P, BT[t + 1] * 3); C.fromArray(P, BT[t + 2] * 3); const tn = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); if (tn.dot(A.clone().sub(hc)) < 0) tn.negate();
      for (const q of [A.clone().add(B).add(C).multiplyScalar(1 / 3), A.clone().add(B).multiplyScalar(.5), B.clone().add(C).multiplyScalar(.5), C.clone().add(A).multiplyScalar(.5)]) { cornerN++; if (nearStrand(q, tn, SO) > .005) cornerBare++; } } } }
  const cards = strandCards(strands, col, headB); cards.name = 'hair'; out.push(cards);
  // what the gathering makes
  const tie = new THREE.MeshStandardMaterial({ color: sRGB(.25, .17, .11), roughness: .7 }), lm = lockMat(col.clone().multiplyScalar(.95));
  let drapeMin = 1, plaitLift = 0;
  const bodyOnly = surfGrid(P, PACK.G['body'], (x, y, z) => y > .25 && Math.abs(x) < .2);
  // the crown's three locks round the closed ring, a whole number of crossings so they meet where they began (no tie: its ends are tucked)
  if (crown) { const { line, n } = crown, per = n / Math.max(1, Math.round(n / 4.5)), w = crownW;
    out.push(...braidLocks(line, i => { const q = line[i], hit = S.near(q); return hit ? q.clone().sub(hit.p).normalize() : q.clone().sub(hc).normalize(); }, w, per, true, () => 1, col, headB, lm));
    { let lo = 1; for (const q of line) { const hit = heightOver(S, q); if (hit) lo = Math.min(lo, hit.h); } drapeMin = lo; } }
  for (const g of gather) {
    // the bun (Session 1613): one dome wound round with hair. It was a round 8-sided tube coiled two and a half turns, which read as a
    // spring or a pastry: deep dark grooves between its rings, a thin tip in the middle and a blunt end. Now it is a half-ellipsoid
    // 4.5 cm across and 3.6 cm out, flattened a little towards a cushion (powers .8 and .75), its base ring sunk into the scalp, the strand texture laid along a 2.5-turn spiral (u steps one
    // tile a turn, so it meets itself without a seam), and the coil kept only as a groove 3.5 mm deep and narrow
    if (style === 'bun') { const Y = g.n.clone().cross(new THREE.Vector3(1, 0, 0)).normalize(), X = Y.clone().cross(g.n).normalize(), R = .045, H = .036, C = g.p.clone().addScaledVector(g.n, .008), turns = 2.5, rows = 26, sides = 48, f0 = -.6;
      const pos = [], uv = [], idx = [];
      for (let s = 0; s <= rows; s++) { const t = s / rows, f = f0 + (Math.PI / 2 - f0) * t, rr = R * Math.pow(Math.cos(f), .8), hh = H * Math.sign(f) * Math.pow(Math.abs(Math.sin(f)), .75);
        for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, u = t * turns - a / (Math.PI * 2), d = .0035 * (Math.pow(Math.abs(Math.sin(Math.PI * u)), .35) - 1) * Math.min(1, (f - f0) / .5);
          const nr = new THREE.Vector3().addScaledVector(X, Math.cos(a) * Math.cos(f) / R).addScaledVector(Y, Math.sin(a) * Math.cos(f) / R).addScaledVector(g.n, Math.sin(f) / H).normalize();
          const p = C.clone().addScaledVector(X, Math.cos(a) * rr).addScaledVector(Y, Math.sin(a) * rr).addScaledVector(g.n, hh).addScaledVector(nr, d); pos.push(p.x, p.y, p.z); uv.push(u, k / sides * 6); }
        if (s < rows) for (let k = 0; k < sides; k++) { const a = s * (sides + 1) + k, b = a + sides + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
      const m = new THREE.SkinnedMesh(skinTo(bg, headB), lm); m.name = 'bun'; m.userData.axis = { line: new Array(rows + 1).fill(C), sides }; out.push(m); continue; }
    const BL = .16 + .42 * len, start = g.p.clone().addScaledVector(g.n, .006), d0 = new THREE.Vector3((g.p.x - hc.x) * .5, -1.6, -.3);
    // the plait is drawn forward round the side of the neck to the front of its shoulder, then falls down the breast
    const shF = plaitS ? heads[plaitS > 0 ? 'shoulder01.L' : 'shoulder01.R'].clone().lerp(nk, .45).add(new THREE.Vector3(0, .05, .07)) : null;
    // (Session 1665: past the shoulder it kept the way it came, forward, and gravity at .12 only bent it down slowly, so from the side it
    // stood off the breast like a stiff rope, its tie 10 cm out in the air. Once it has come round, it is drawn back each step to the
    // front of the body under it, at its clearance, and falls harder: it lies down the breast. The front is the body's nearest-forward
    // point within 1.5 cm across and 1.2 cm up of the plait; the pull never takes it into the body, which the drape still pushes out)
    const frontZ = (x, y) => { let z = -1e9; for (const e of bodyOnly.pts) if (Math.abs(e.p.y - y) < .012 && Math.abs(e.p.x - x) < .015 && e.p.z > z) z = e.p.z; return z > -1e9 ? z : null; };
    let round = false;
    const plaitPull = q => { if (!round && q.z < shF.z) return shF.clone().sub(q).normalize().multiplyScalar(.5); round = true; const f = frontZ(q.x, q.y); if (f == null) return new THREE.Vector3(0, -.2, 0);
      return new THREE.Vector3(0, -.2, Math.max(-.5, Math.min(.2, (f + clearAt(q) + PLAIT_LIE - q.z) * 10))); };
    const line = drape(bodyOnly, start, plaitS ? new THREE.Vector3(.4 * plaitS, -.5, 1) : d0, plaitS ? BL + .08 : BL, q => clearAt(q) + (style === 'tail' ? .006 : 0), plaitS ? { grav: .12, pull: plaitPull } : { keepX: style === 'braids' ? .03 : .06 });
    // set out over the roll, then smoothed and set out again, so it bends over the roll in a curve and not a step
    if (rollFloor) for (let it = 0; it < 6; it++) { for (const q of line.slice(1)) rollFloor(q); if (it < 5) for (let i = 1; i < line.length - 1; i++) line[i].lerp(line[i - 1].clone().add(line[i + 1]).multiplyScalar(.5), .5); }
    for (const q of line.slice(3)) { const hit = heightOver(bodyOnly, q); if (hit) drapeMin = Math.min(drapeMin, hit.h); }
    // how far the plait stands off the front of the body below its shoulder, past where it lies (Session 1665, for the checks): measured
    // from the furthest-forward the body comes above it, so its end hanging clear under the bust, as a rope does, does not count
    if (plaitS) { let hang = -1e9; for (const q of line) { if (q.y > shF.y - .04) continue; const f = frontZ(q.x, q.y); if (f != null) hang = Math.max(hang, f + clearAt(q) + PLAIT_LIE); if (hang > -1e9) plaitLift = Math.max(plaitLift, q.z - hang); } }
    // the tie, a short band where the gathering starts
    // (turned out, Session 1154: it was drawn inside out, its far wall seen through the tail's see-through root)
    { const band = [line[0], line[1], line[2]], m = new THREE.SkinnedMesh(skinTo(turnOut(tubeGeom(band, band.map(() => style === 'tail' ? .022 : .017), 10)), headB), tie); m.name = 'tie'; out.push(m); }
    if (style === 'tail') { const tail = []; for (let k = 0; k < 260; k++) { const a = rnd() * Math.PI * 2, r0 = .012 * Math.sqrt(rnd()), spread = .5 + rnd(), tipLen = .7 + .3 * rnd(), pts = [], ns = [];
        for (let i = 0; i < line.length * tipLen; i++) { const f = i / line.length, T = (line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(0, i - 1)])).normalize(), X = new THREE.Vector3(0, 0, 1).cross(T).normalize(), Y = T.clone().cross(X);
          const rr = r0 * (1 + 1.8 * f * spread); pts.push(line[i].clone().addScaledVector(X, Math.cos(a) * rr).addScaledVector(Y, Math.sin(a) * rr)); ns.push(X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a))); }
        tail.push({ pts, ns, w: .009, v0: 1, v1: 0 }); }
      // (Session 1154: the strand texture is opaque at v 1 and fades to v 0, the canvas flipped; the tail ran 0 to 1, so its root by
      // the tie was see-through and its ends blunt. It runs 1 to 0 now, and its strands start inside the tie, 2.2 cm round)
      const m = strandCards(tail, col, headB); m.name = 'tail'; out.push(m); continue; }
    // a braid: three locks crossing over one another, a tie near the end and a short brush below it
    // (the locks, the bun and the braid's lower tie turned out, Session 1255: wound inward on a single-sided material, each drew the far wall
    // of its own inside, lit from within, so a braid read as crumpled foil; the upper tie was turned out in Session 1154)
    const w = .034 * (.85 + .3 * len), endAt = line.length - 6;
    out.push(...braidLocks(line.slice(0, endAt + 1), i => { const hit = bodyOnly.near(line[i]); return hit ? line[i].clone().sub(hit.p).normalize() : new THREE.Vector3(0, 0, -1); }, w, 4.5, false, s => (1 - .45 * s / endAt) * (s < 3 ? s / 3 * .5 + .5 : 1), col, headB, lm));
    { const band = line.slice(endAt - 1, endAt + 2), m = new THREE.SkinnedMesh(skinTo(turnOut(tubeGeom(band, band.map(() => w * .36), 10)), headB), tie); m.name = 'tie'; m.userData.axis = { line: band, sides: 10 }; out.push(m);
      const brush = []; for (let k = 0; k < 60; k++) { const a = rnd() * Math.PI * 2, pts = [], ns = []; for (let s = endAt; s < line.length; s++) { const f = (s - endAt) / (line.length - endAt), rr = w * .25 * (1 + f); pts.push(line[s].clone().add(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr))); ns.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }
        brush.push({ pts, ns, w: .007, v0: .5, v1: 1 }); }
      const bm = strandCards(brush, col, headB); bm.name = 'brush'; out.push(bm); }
  }
  return { meshes: out, stats: { style, strands: strands.length, gather: gather.length, ...crown ? { ring: crown.n, ringMiss: crownMiss } : {}, ...checks ? { points: pts, inside, onFace, seam: seamN ? +(seamBare / seamN).toFixed(3) : 0, seamN, rootH: +rootH.toFixed(4), crown: +(crownH / Math.max(1, crownN)).toFixed(4) } : {}, drapeMin: +drapeMin.toFixed(4), ...plaitS ? { plaitLift: +plaitLift.toFixed(4) } : {}, ...tuckN ? { tuck: { n: tuckN, top: +tuckTop.toFixed(4) } } : {}, ...lockN ? { locks: { n: lockN, flat: lockFlat, run: +lockRun.toFixed(4) } } : {}, ...checks ? { part: +partGap.toFixed(4), ...free ? { rootV: +rootV.toFixed(3) } : {} } : {}, hairline: { edge: edgeN, ratio: +((edgeW / Math.max(1, edgeN)) / (backW / Math.max(1, backN))).toFixed(3) }, temples: { edge: tN, inner: tbN, ratio: +((tW / Math.max(1, tN)) / (tbW / Math.max(1, tbN))).toFixed(3) }, ...cornerN ? { corner: { n: cornerN, bare: +(cornerBare / cornerN).toFixed(3) } } : {}, sides: { roots: sideN, n: bandN, bare: bandN ? +(bandBare / bandN).toFixed(3) : 0 } } };
}

// ── the cloak (Session 805, B2): cloth hung from the shoulders ──
// Built after the pose, on the posed body: a ring of columns round the base of the neck, each started on the shoulder
// line and let fall under gravity, pushed clear of the body and what it wears (the drape the braids use). Neighbouring
// columns are then held to a spacing that widens toward the hem, folds are rippled in, and the grid becomes the sheet.
// It opens at the throat, where a round brooch pins it (OG-048, OG-059; OG-025's iron clasps). Its hood lies rolled on
// the shoulders, or is up over the head as a fitted shell (a skinned garment, so it follows the head).
function posedBody(body) { body.updateMatrixWorld(true); return skinnedPositions(body, PACK.N); }
// the first n vertices of a mesh where they are drawn now, as getVertexPosition gives them digit for digit (three 0.170's
// applyBoneTransform), but with each bone's matrix (its world matrix by its inverse) made once and not once a weight: the posing was
// a third of a body's build in the game, 0.3 to 1.3 s in one frame (Session 1279; Michael's stutter in towns)
const _skV = new THREE.Vector3();
function skinnedPositions(m, n, into = null, list = null) {
  const g = m.geometry, pa = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, out = into || new Float32Array(n * 3), v = _skV, L = list ? list.length : n;
  const plain = a => a && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 4;
  if (!m.isSkinnedMesh || (g.morphAttributes.position && m.morphTargetInfluences) || !plain(si) || !plain(sw)) {
    for (let q = 0; q < L; q++) { const i = list ? list[q] : q; m.getVertexPosition(i, v); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; } return out; }
  // Vector3.applyMatrix4 written out, term for term in its order, so every digit is the same
  const sk = m.skeleton, Ms = new Array(sk.bones.length), I = si.array, W = sw.array, A = pa.array, bm = m.bindMatrix.elements, bmi = m.bindMatrixInverse.elements, pos3 = pa.itemSize === 3 && !pa.isInterleavedBufferAttribute && !pa.normalized;
  const ap = (r, x, y, z, o) => { const s = 1 / (r[3] * x + r[7] * y + r[11] * z + r[15]); o[0] = (r[0] * x + r[4] * y + r[8] * z + r[12]) * s; o[1] = (r[1] * x + r[5] * y + r[9] * z + r[13]) * s; o[2] = (r[2] * x + r[6] * y + r[10] * z + r[14]) * s; };
  const B3 = [0, 0, 0], T3 = [0, 0, 0], V3 = [0, 0, 0];
  for (let q = 0; q < L; q++) { const i = list ? list[q] : q; if (pos3) ap(bm, A[i * 3], A[i * 3 + 1], A[i * 3 + 2], B3); else { v.fromBufferAttribute(pa, i); ap(bm, v.x, v.y, v.z, B3); } let x = 0, y = 0, z = 0;
    for (let k = 0; k < 4; k++) { const w = W[i * 4 + k]; if (w === 0) continue; const r = I[i * 4 + k];
      const M = Ms[r] || (Ms[r] = new THREE.Matrix4().multiplyMatrices(sk.bones[r].matrixWorld, sk.boneInverses[r]).elements); ap(M, B3[0], B3[1], B3[2], T3); x += T3[0] * w; y += T3[1] * w; z += T3[2] * w; }
    ap(bmi, x, y, z, V3); out[i * 3] = V3[0]; out[i * 3 + 1] = V3[1]; out[i * 3 + 2] = V3[2]; }
  return out;
}
// the coat's hood lying down (Session 1153, OG-109's Mark): a roll of the coat's wool laid across the upper back below the collar, as the
// cloak's hood lies, thickest at the back's middle and tapering to nothing at the shoulders, rising towards them. Each section is set out
// from the neck's axis just far enough to clear the coat and its fur by 4 mm, then smoothed (never back in); buildHair rises over the
// same band (rollAt), and what of the hair comes into it is counted
const ROLL_TH = 1.15, rollAt = th => { const t = th / ROLL_TH; return { y: -.085 + .04 * t * t, r: Math.max(.005, .034 * Math.sqrt(Math.max(0, 1 - t * t))) }; };
function buildCoatHoodDown(G, body, byName, meshes) {
  const D = G.dress, neck = new THREE.Vector3(); byName['neck01'].getWorldPosition(neck); const neckY = neck.y, GAP = .004;
  const under = [], v = new THREE.Vector3(); for (const m of meshes) if (/^coat$|^coatFur\d$/.test(m.name)) { m.updateMatrixWorld(true); const ix = new Set(m.geometry.index.array); for (const i of ix) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y > neckY - .2 && v.y < neckY + .06 && v.z < neck.z + .05 && Math.hypot(v.x - neck.x, v.z - neck.z) < .3) under.push(v.clone()); } }
  const N = 33, th = [], rad = [], ys = [], R = [];
  for (let k = 0; k < N; k++) { const a = -ROLL_TH + 2 * ROLL_TH * k / (N - 1), A = rollAt(a); th.push(a); rad.push(A.r); ys.push(neckY + A.y);
    let need = .05; for (const q of under) { const dy = q.y - ys[k], dx = q.x - neck.x, dz = neck.z - q.z, rho = Math.hypot(dx, dz), dp = Math.atan2(dx, dz) - a, along = rho * Math.cos(dp), side = rho * Math.sin(dp), cl = A.r + GAP;
      const h = cl * cl - dy * dy - side * side; if (h > 0 && along > 0) need = Math.max(need, along + Math.sqrt(h)); }
    R.push(need); }
  const raw = R.slice(); for (let it = 0; it < 4; it++) { const s = R.slice(); for (let k = 1; k < N - 1; k++) R[k] = Math.max(raw[k], (s[k - 1] + 2 * s[k] + s[k + 1]) / 4); }
  const line = th.map((a, k) => new THREE.Vector3(neck.x + Math.sin(a) * R[k], ys[k], neck.z - Math.cos(a) * R[k]));
  let clear = 1e9; for (let k = 0; k < N; k++) for (const q of under) clear = Math.min(clear, q.distanceTo(line[k]) - rad[k]);
  const g = turnOut(tubeGeom(line, rad, 12)), ix = g.index.array;
  const out = [], m = new THREE.Mesh(g, clothMat(sRGB(...D.coat).multiplyScalar(.92), 'wool', { scale: 26 })); m.geometry.setAttribute('aBase', m.geometry.attributes.position); m.name = 'coatHoodDown'; m.castShadow = m.receiveShadow = true; out.push(m);
  // the hair below the crown, every lock of it (the strands, a tail, braids, their ties and brushes), against the roll's segments
  const seg = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return { d: p.distanceTo(a.clone().addScaledVector(ab, t)), t }; };
  let hairIn = 0, hairN = 0; for (const h of meshes) if (/^(hair|tail|braid|brush|tie|bun)$/.test(h.name) && h.isSkinnedMesh) { h.updateMatrixWorld(true); const a = h.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { h.getVertexPosition(i, v); v.applyMatrix4(h.matrixWorld); if (v.y > neckY + .03) continue; hairN++;
      for (let k = 0; k < N - 1; k++) { const s = seg(v, line[k], line[k + 1]); if (s.d < rad[k] + (rad[k + 1] - rad[k]) * s.t - .001) { hairIn++; break; } } } }
  return { meshes: out, stats: { clear: +clear.toFixed(4), n: under.length, hairIn, hairN, drop: +(neckY - ys[(N - 1) / 2]).toFixed(3), tris: ix.length / 3 } };
}
// the cloak's tartan, if it has one: the dark stripe in D.tartan, the overcheck in D.tartanLine (or the dark again), round the axis at o
const tartanOf = (D, o, r) => D.tartan ? { tartan: { dark: sRGB(...D.tartan), line: sRGB(...(D.tartanLine || D.tartan)), o, r } } : {};
// a robe's stripes, if it has them (Session 1205): the stripe in D.robeStripe, the fine line in D.robeStripeLine (or the stripe again), round
// the rest torso's axis (the middle of the tunic's body points, |x| under .2) and the rest arm's, the shoulder's joint to the elbow's to the wrist's
let STRIPE_AX = null;
function stripeOf(D, arm = false) { if (!D.robe || !D.robeStripe) return {};
  if (!STRIPE_AX) { const R0 = PACK.rest; let x = 0, z = 0, n = 0; for (const v of PACK.R.tunic) if (Math.abs(R0[v * 3]) < .2) { x += R0[v * 3]; z += R0[v * 3 + 2]; n++; }
    const [sh, el, wr] = ['upperarm01.L', 'lowerarm01.L', 'wrist.L'].map(restJoint); for (const v of [sh, el, wr]) v.x = Math.abs(v.x); STRIPE_AX = { o: [x / n, z / n], s: sh, e: el, w: wr }; }
  return { stripe: { k: sRGB(...D.robeStripe), l: sRGB(...(D.robeStripeLine || D.robeStripe)), ...STRIPE_AX, arm } }; }
// the Aurennais' burnous (Session 1236, L1; OG-109's Aurenne winter column, hooded cloaks over the robe for the cold nights): the cloak
// in its wool, woven with the robe's warp stripes in D.burnousStripe, laid round the axis at o (the neck's, or the head's for the raised
// hood, read off aTart there), 34 repeats round the neck (twice the robe's, as the cloak stands further out) and 17 round the head;
// no tartan; a plain burnous when it has no stripe colour
const burnousOn = D => !!(D && D.cloak && D.burnous && !D.cape);
// a long cloak closed round the front (Session 2728, Michael's C on #2082): not a shoulder cape, and not worn back over the shoulders
// (D.cloakBack; the burnous is sewn shut, so never back). What the right fist holds at the waist (a tankard, the hammer, a sword at rest)
// were refused under any long cloak, which hung over the fist; a cloak worn back hangs
// behind the arms, so only a closed one refuses them now. The hands' room in a skirt's front is still left out under any long cloak: given
// it, a worn-back cloak's wearer (Maeve of Dunmore, an apron) walked with the left fingers 6.4 cm out through the cloak's side
const cloakShut = D => !!(D && D.cloak && !D.cape && !(D.cloakBack && !burnousOn(D)));
function burnousOf(D, o, vt = false, n = vt ? 1 : 2) { if (!burnousOn(D) || !D.burnousStripe) return {}; if (!STRIPE_AX) stripeOf({ robe: 1, robeStripe: [0, 0, 0] });
  return { stripe: { k: sRGB(...D.burnousStripe), l: sRGB(...D.burnousStripe), o, s: STRIPE_AX.s, e: STRIPE_AX.e, w: STRIPE_AX.w, arm: false, vt, n } }; }
const cloakPattern = (D, o, r, vt = false) => ({ ...(burnousOn(D) ? burnousOf(D, o, vt) : tartanOf(D, o, r)), ...cloakDotsOf(D, vt) });
// gold knots scattered over the cloak and its hood (Session 2974, D.cloakDots, a colour; the Veiled Merchant's mantle, OG-054 at c: the
// critic's "none of the panel's gold dots"): powdered as the Old Blood's dot embroidery is (Session 1125: a trefoil of knots in every cell of a 3.5 cm half-drop grid; scattered, Session 1043's drifts, left most of the mantle bare) in the dots' colour, lit as metal thread
const cloakDotsOf = (D, vt) => D.cloakDots ? { dots: sRGB(...D.cloakDots), dotsPowder: true, dotsMetal: true, ...(vt ? { dotsT: true } : {}) } : {};
// the burnous's tassel (Session 1236), hanging down from the origin: a cord 3 cm long, a knot, and 16 threads 6 cm long flaring to 1.4 cm,
// in the stripe's colour (or the cloak's, darkened); shared by the raised hood's point and, Session 1770, the point of the hood let down
const tasselColour = D => sRGB(...(D.burnousStripe || D.cloak)).multiplyScalar(D.burnousStripe ? .9 : .7);
function tasselGeom() { const parts = [], cord = new THREE.CylinderGeometry(.0025, .0025, .03, 6).translate(0, -.015, 0), kn = new THREE.SphereGeometry(.0065, 10, 8).translate(0, -.032, 0); parts.push(cord, kn);
  for (let t = 0; t < 16; t++) { const a = t / 16 * Math.PI * 2, r0 = .003, r1 = .007 + .0015 * Math.sin(t * 2.3), th = new THREE.CylinderGeometry(.0013, .0013, .06, 4); const pp = th.attributes.position;
    for (let i = 0; i < pp.count; i++) { const k = .5 - pp.getY(i) / .06, r = r0 + (r1 - r0) * k; pp.setXYZ(i, pp.getX(i) + Math.cos(a) * r, -.036 - .06 * k, pp.getZ(i) + Math.sin(a) * r); } parts.push(th); }
  return mergeGeoms(parts); }
// the burnous's hood let down (Session 1770, owed since Session 1236; OG-109's Aurenne winter column): below the roll of its opening the
// hood hangs down the back as a burnous's does, a pointed bag of two layers of the striped wool, 24 cm across under the roll, narrowing to
// its point 34 cm down, with the tassel at the point. Each row of it is laid across the cloak's own row (the arc along the sheet from the
// back's middle column), the inner layer 8 mm off the cloak and the outer as far again as the bag is thick (3.6 cm at the top, 4 mm at
// the point); the tassel hangs from the point along the cloak’s fall, 8 mm or more off it
const BPOINT = { L: .34, W: .12, H: .016, clr: .008, M: 16 };
function buildBurnousPoint(cols, R, kb, neck, rollY, D) {
  const { L, W, H, clr, M } = BPOINT, K = cols.length, rs = (() => { for (let r = 0; r < R; r++) if (cols[kb][r].y < rollY - .006) return r; return 0; })();
  const rows = []; let len = 0; for (let r = rs; r < R && len <= L + 1e-6; r++) { if (r > rs) len += cols[kb][r].distanceTo(cols[kb][r - 1]); rows.push({ r, len }); }
  const at = (r, d) => { const dir = d < 0 ? -1 : 1; let k = kb, rest = Math.abs(d); while (true) { const k2 = k + dir; if (k2 < 0 || k2 >= K) return cols[k][r].clone(); const seg = cols[k2][r].distanceTo(cols[k][r]); if (seg >= rest) return cols[k][r].clone().lerp(cols[k2][r], rest / seg); rest -= seg; k = k2; } };
  const nrm = (r, d) => { const p = at(r, d), a = at(r, d + .01).sub(at(r, d - .01)), dn = at(Math.min(R - 1, r + 1), d).sub(at(Math.max(0, r - 1), d)), n = a.clone().cross(dn).normalize(), rad = new THREE.Vector3(p.x - neck.x, 0, p.z - neck.z); if (n.dot(rad) < 0) n.negate(); return n; };
  // the sheet's triangles round the back's middle, to measure against: a fold's ridge between two rows can stand nearer than the row's own points
  const last = rows[rows.length - 1].r, tris = [], k0 = Math.max(0, kb - 12), k1 = Math.min(K - 1, kb + 12), r0 = Math.max(0, rs - 3), r1 = Math.min(R - 1, last + 10);
  for (let k = k0; k < k1; k++) for (let r = r0; r < r1; r++) { const a = cols[k][r], b = cols[k + 1][r], c = cols[k][r + 1], d = cols[k + 1][r + 1]; tris.push(new THREE.Triangle(a, b, c), new THREE.Triangle(b, d, c)); }
  const v = new THREE.Vector3(), cp = new THREE.Vector3(), best = new THREE.Vector3(), sheet = (q, o) => { let n = 1; for (const t of tris) { t.closestPointToPoint(q, cp); const d = cp.distanceTo(q); if (d < n) { n = d; best.copy(cp); } }
    return o && best.clone().sub(q).dot(o) > 0 ? -n : n; };  // signed when given the outward direction o: behind the sheet is below 0
  // each row's ring; where any of its points comes nearer the sheet than clr, the whole row is lifted out by the shortfall
  const pos = [], idx = [], N = rows.length;
  for (const { r, len: l } of rows) { const s = Math.min(1, l / L), w = Math.max(.0015, W * (1 - Math.pow(s, 1.6))), h = H * Math.pow(1 - s, .7) + .002, ring = [];
    for (let j = 0; j < M; j++) { const ph = j / M * Math.PI * 2, u = Math.cos(ph); ring.push({ p: at(r, u * w), n: nrm(r, u * w), off: clr + h + h * Math.sin(ph) }); }
    let lift = 0; for (let it = 0; it < 3; it++) { let short = 0; for (const q of ring) short = Math.max(short, clr - sheet(q.p.clone().addScaledVector(q.n, q.off + lift), q.n)); if (short <= 1e-4) break; lift += short; }
    for (const q of ring) { const p = q.p.addScaledVector(q.n, q.off + lift); pos.push(p.x, p.y, p.z); } }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('aBase', g.attributes.position); g.setAttribute('aTart', g.attributes.position);
  const m = new THREE.Mesh(g, clothMat(sRGB(...D.cloak).multiplyScalar(.95), 'wool', { scale: 26, ...cloakPattern(D, [neck.x, neck.z], .2) })); m.name = 'hoodPoint';
  // which way the layers face: the ring is wound so its faces look out of the bag (as turnOut leaves a tube)
  { const c = new THREE.Vector3(), n = new THREE.Vector3(); g.computeBoundingBox(); g.boundingBox.getCenter(c); const pa = g.attributes.position, na = g.attributes.normal; let out = 0, tot = 0;
    for (let i = 0; i < pa.count; i += 7) { n.fromBufferAttribute(na, i); const v = new THREE.Vector3().fromBufferAttribute(pa, i).sub(c); out += Math.sign(n.dot(v)); tot++; } if (out < 0) turnOut(g); }
  // the tassel from the point's middle along the cloak's fall, 1 cm further out, and lifted by any shortfall from 8 mm off the sheet
  const tipP = new THREE.Vector3(); for (let j = 0; j < M; j++) tipP.add(v.fromArray(pos, ((N - 1) * M + j) * 3)); tipP.multiplyScalar(1 / M);
  const tn = nrm(last, 0), fall = at(Math.min(R - 1, last + 2), 0).sub(at(Math.max(0, last - 2), 0)).normalize(), tg = tasselGeom();
  tg.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), fall))); tg.translate(...tipP.clone().addScaledVector(tn, .01).toArray());
  for (let it = 0; it < 3; it++) { const ta = tg.attributes.position; let short = 0; for (let i = 0; i < ta.count; i++) short = Math.max(short, clr - sheet(v.fromBufferAttribute(ta, i), tn)); if (short <= 1e-4) break; tg.translate(tn.x * short, tn.y * short, tn.z * short); }
  tg.setAttribute('aBase', tg.attributes.position);
  const tm = new THREE.Mesh(tg, clothMat(tasselColour(D), 'wool', { scale: 90 })); tm.name = 'tassel';
  // how near the bag and the tassel come to the cloak's sheet
  const outOf = q => new THREE.Vector3(q.x - neck.x, 0, q.z - neck.z).normalize();
  let near = 1, tasNear = 1; for (let i = 0; i < pos.length; i += 3) { v.set(pos[i], pos[i + 1], pos[i + 2]); near = Math.min(near, sheet(v, outOf(v))); }
  const ta = tg.attributes.position; for (let i = 0; i < ta.count; i++) tasNear = Math.min(tasNear, sheet(v.fromBufferAttribute(ta, i), tn));
  return { meshes: [m, tm], stats: { rows: N, len: +rows[N - 1].len.toFixed(3), top: +(neck.y - cols[kb][rs].y).toFixed(3), tip: +(neck.y - tipP.y).toFixed(3), tris: idx.length / 3, tasselTris: tg.index.count / 3, near: +near.toFixed(4), tasNear: +tasNear.toFixed(4) } };
}
// how far a full cloak is kept off the hands and lower forearms (Sessions 1944 and 1953): in the hang (wornMask's armRoom) and in the
// drape's push-out and the spacing's clearing (armRoomV, by each surface point's own bone), since the drape places the cloth by the hand
const CLOAK_ARM_ROOM = .03;
// a long cloak worn back stood a hand's width off the arms from the front (the critic, 27 Nov: a narrow-shouldered woman broader at the
// elbows than at the shoulders). Its sides hang plumb from the shoulder line, which stood the tunic's 4 cm room off the deltoid, and each
// column's drape set out half as far outward as down. Session 2734: over the sides (CLOAK_BACK_SIDE rad from the back's middle and
// on round to the opening) the room is less by CLOAK_BACK_CLEAR and the drape sets out at CLOAK_BACK_LEAN of the closed cloak's lean
export const CLOAK_BACK_CLEAR = .02, CLOAK_BACK_SIDE = [1.35, 1.65], CLOAK_BACK_LEAN = .5;
// Session 2807: behind the side, where the forearm's top goes as the arm swings back in the walk (1.07 rad from the back's middle on
// Maeve, dunmore:Maeve, once the peoples' cast moved her frame), the room is CLOAK_BACK_ARM[0] more, eased in from [1] to [2] and out from
// [3] to [4] rad, so the side's front (CLOAK_BACK_SIDE) still lies close: her forearm came 3 to 4 mm through, 4 points in 87,000 over 240
// ticks; at 8 mm more her other forearm still did (2 points, 3 mm), at 1.6 cm none
export const CLOAK_BACK_ARM = [.016, .75, .95, 1.25, 1.45];
// what a shoulder cape's front is not laid over (Session 2404): the hair and beard (loose hair has its own lift), and what is below the cape
const CAPE_NOT_WORN = /^(scalp|hair|brows|beardBase|beard|moust|bun|tie|braid\d|brush|tail|lashes|eyes?|teeth|boots|trousers|legWraps|skirt|sandals)$/;
// per vertex of the pack: m where the vertex's heaviest bone is the lower forearm, the wrist, a metacarpal or a finger, else 0
function armRoomV(m) { const B = PACK.ix.bones, arm = PACK.armBones || (PACK.armBones = new Uint8Array(B.map(b => /^(lowerarm02|wrist|finger|metacarpal)/.test(b.name) ? 1 : 0))), r = new Float32Array(PACK.N);
  for (let v = 0; v < PACK.N; v++) { let b = 0, w = 0; for (let q = 0; q < 4; q++) if (PACK.skinWeight[v * 4 + q] > w) { w = PACK.skinWeight[v * 4 + q]; b = PACK.skinIndex[v * 4 + q]; } if (arm[b]) r[v] = m; } return r; }
// D.cloakBack true is worn over the shoulders (1.3 rad either side of the front open, so the cloth covers each shoulder's top and front);
// a number is its own opening (1.69 hangs it from just behind the shoulders' tops, wholly behind the arms)
export const CLOAK_BACK_OPEN = 1.3;
// a long cloak worn back while the right fist holds a tankard or the hammer forward at the waist (Session 2729): over the right shoulder's
// front its side hung over the forearm and stood out round it in a lump; on that side it is hung from behind the shoulder's top (B's opening)
// and a staff in the right fist (Session 2963, the critic's 3 Dec note on Fiontán): worn over the shoulders' fronts (his 1.0), the right
// side came down over the forearm held forward to the staff and broke into shards round it, and at 1.3 a notch was cut from it at the
// elbow. That side is hung from the shoulder's top (1.4): the cloth still lies over the shoulder, and the arm is in front of it
const CLOAK_BACK_HELD = 1.69, CLOAK_BACK_STAFF = 1.4;
function buildCloak(G, body, byName, rnd, hairMeshes = null, wornOver = null) {
  const D = G.dress, out = [], PP = posedBody(body), S = surfGrid(PP, PACK.G['body'], (x, y) => y > -.75);
  const neck = new THREE.Vector3(); byName['neck01'].getWorldPosition(neck); const neckY = neck.y;
  // a shoulder cape (Session 841; OG-059's short red capes on round brass pins, OG-048): cut to the elbows, wrapped round
  // to a narrow gap at the throat, and flared, so it falls over the arms as a circle of cloth rather than a back panel
  // a long cloak worn back (Session 2699, Michael's 25 Nov note, a prototype for the DECISION): hung from the tops of both shoulders and down
  // the back only, as a cape is worn back (S2364), so the arms and hands are in front of it and nothing of it crosses the breast. Pinned at
  // each shoulder; nothing is thrown back for a spear or a staff, since the arms are already out of it
  const back = !D.cape && !!D.cloakBack && !burnousOn(D);
  const len = D.cloakLen ?? .8, cape = !!D.cape, L = cape ? .24 + .14 * len : .4 + 1.0 * len, K = 56, open = cape ? Math.max(.14, Math.min(1.2, D.capeOpen ?? .14)) : back ? (typeof D.cloakBack === 'number' ? Math.max(.6, Math.min(1.8, D.cloakBack)) : CLOAK_BACK_OPEN) : .38, flare = cape ? 1.55 : 1.12 + .4 * len;
  // over the breast a shoulder cape lies closer (Session 2404, S2393's owed note): a tunic's room (4 cm, for a cloak's sheet hung over a
  // body that walks under it) held the cape's front 6.6 cm off the skin from the collar to under the breast, where the tunic stands 2 cm
  // at most, so its two front panels read as a flat shelf. A cape rides the chest's own bone; from 1.9 rad round from the back's middle
  // the tunic's room eases to 2 cm, so the front lies 4.6 cm off the skin, over the tunic
  const capeFront = q => { if (!cape) return 0; const u = Math.max(0, Math.min(1, (Math.abs(Math.atan2(q.x - neck.x, -(q.z - neck.z))) - 1.9) / .6)); return u * u * (3 - 2 * u); };
  const backSide = q => { if (!back) return 0; const u = Math.max(0, Math.min(1, (Math.abs(Math.atan2(q.x - neck.x, -(q.z - neck.z))) - CLOAK_BACK_SIDE[0]) / (CLOAK_BACK_SIDE[1] - CLOAK_BACK_SIDE[0]))); return u * u * (3 - 2 * u); };
  const backArm = q => { if (!back) return 0; const t = Math.abs(Math.atan2(q.x - neck.x, -(q.z - neck.z))), A = CLOAK_BACK_ARM, e = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }; return A[0] * e(A[1], A[2], t) * (1 - e(A[3], A[4], t)); };
  const clearAt = q => { const k = Math.max(0, Math.min(1, (neckY - .02 - q.y) / .03)); return .03 + k * (backArm(q) + (D.mantle && q.y > neckY - .32 ? .095 : D.tabard ? (D.mail ? .06 : .05) : D.tunic ? .04 - .02 * capeFront(q) - CLOAK_BACK_CLEAR * backSide(q) : .015) - .01); };
  // the shoulder line: for each angle round the neck, the surface point furthest out and a little down from the neck
  // with a spear in the right fist (Session 909) a full cloak is thrown back off the right shoulder, as a Markman frees his
  // weapon arm: it opens from the throat round to just behind the shoulder, so the forearm held forward is out of it
  // A walking staff (Session 1408, the critic's s896 note on the Marsh Hag) is leant on by the hip, the forearm forward and down from
  // an elbow at the side: thrown back to behind the shoulder, the cloak hung from the left alone, a board beside her. It now starts just
  // forward of the right side (−1.9 rad), over the shoulder and the upper arm, so it hangs round her and the hand comes out in front of
  // its edge. A basket still throws it back: hung over the arm, the cloak pushed the arm 0.6 rad out to clear the basket's sides
  // A shoulder cape over a staff (Session 1798, section I): draped over the grip's forearm, the cape's right side came out level with it
  // as a flat slab 38 cm in front of the neck. It opens on the right as the full cloak does, but from the side itself (the cloak's start, just
  // forward of it, caught the forearm in a point at the hem), so the shoulder and upper arm stay under it and the forearm comes out in front
  // A shoulder cape over a crossbow (Session 2247, the forester's crimson cape, S2242): never opened, the cape's right side lay over the
  // forearm and the stock held forward of it and stood out from the shoulder as a slab. The stock is held as the staff is, the upper arm
  // at the side and the forearm forward, so it opens the same way, from the side
  // A shoulder cape over a spear (Session 2807): the spear is held as the staff is, and the cape lay over the forearm with the shaft
  // 0.3 mm from its edge once the Gatelanders' shoulders narrowed; it opens from the side as for a staff
  const capeStaff = cape && (!!D.staff || !!D.spear || !!D.crossbow && !D.chair);
  const thrown = !back && !!(D.spear || D.crossbow || D.staff || D.basket || D.lantern || D.book) && (!cape || capeStaff), low = thrown && !D.spear && !D.crossbow && !D.basket && !D.lantern && !D.book;
  const th0 = capeStaff ? -Math.PI / 2 - .15 : low ? -Math.PI / 2 - .33 : thrown ? -Math.PI / 2 + .35 : -Math.PI + (back && (tankardOn(D) || hammerOn(D)) ? Math.max(open, CLOAK_BACK_HELD) : back && D.staff ? Math.max(open, CLOAK_BACK_STAFF) : open), th1 = Math.PI - open, cols = [], tops = [];
  // the shoulder line, set out evenly along itself (Session 1944): the furthest point in each of K evenly turned directions is not evenly
  // placed. Many directions over the back find the same few points by the spine, and over the shoulders' round a few find points far
  // apart, so a man's 56 columns stood 14 to 0.4 rad over the spine (the seam down the back, its folds crowded into a pleat) and 12 cm
  // apart over the shoulder and arm (the side a few flat facets, the box). The line is sought in three times as many directions, put in
  // order round the neck, and K starts are laid along it at even steps of its own length, each cleared of the body as before
  // A cape opened from the side over a staff or a crossbow (Session 2399, S2393's owed note): only its open side keeps the evenly turned
  // starts, the columns from the opening round to behind the right shoulder (thC), which hang clear of the stock; from there the line is
  // laid by length as every other cape's, so the back is no longer crowded
  const turned = cape && thrown, room = cape ? null : (PACK.cloakRoom || (PACK.cloakRoom = armRoomV(CLOAK_ARM_ROOM))), ring0 = [], polarTh = q => Math.atan2(q.x - neck.x, -(q.z - neck.z));
  const thC = -Math.PI / 2 + .35, sideK = turned ? Math.max(1, Math.round((K - 1) * (thC - th0) / (th1 - th0))) : 0, thS = th0 + sideK / (K - 1) * (th1 - th0), sideQ = [];
  const shoulderAt = th => { const dir = new THREE.Vector3(Math.sin(th), 0, -Math.cos(th)), e = S.extreme(neck, dir.clone().add(new THREE.Vector3(0, -.42, 0)).normalize(), p => p.y > neckY - .16 && p.y < neckY + .03);
    const p = e.p.clone().addScaledVector(e.n, clearAt(e.p) + .006), w = polarTh(p) - th; return { p, n: e.n.clone(), th: th + Math.atan2(Math.sin(w), Math.cos(w)), dth: th }; };
  for (let k = 0; k < sideK; k++) sideQ.push(shoulderAt(th0 + k / (K - 1) * (th1 - th0)));
  for (let k = 0, KK = 3 * K; k < KK; k++) ring0.push(shoulderAt(thS + (k / (KK - 1)) * (th1 - thS)));
  // in order round the neck, each point's angle unwrapped against the direction that found it (a cape's ends reach past the throat), and
  // none past the sweep's own ends (a staff's or a spear's side starts where it did, clear of the shaft)
  const thA = ring0[0].th, thB = ring0[ring0.length - 1].th, ringS = ring0.filter(q => q.th >= thA && q.th <= thB).sort((a, b) => a.th - b.th);
  const ringU = ringS.filter((q, i) => i === 0 || q.p.distanceTo(ringS[i - 1].p) > 1e-4);
  // the line smoothed before it is measured (Session 1962): over the spine the furthest points jump up and down the 19 cm band they are
  // sought in and in and out round the neck, so the line zigzags there and its length counted every zag. The even steps along it fell
  // 1.5 to 3 cm apart across the back where they are 6 cm over the shoulders, and those columns kept their crowding to the hem: a groove
  // down the spine and a step at the middle of the hem. Laid along the line with its zags smoothed out, the starts are even in the cloth;
  // each is cleared of the body as before
  for (let it = 0; it < 6; it++) { const P0 = ringU.map(q => q.p.clone()); for (let i = 1; i < ringU.length - 1; i++) ringU[i].p = P0[i - 1].clone().add(P0[i + 1]).addScaledVector(P0[i], 2).multiplyScalar(.25); }
  const arc = [0]; for (let i = 1; i < ringU.length; i++) arc.push(arc[i - 1] + ringU[i].p.distanceTo(ringU[i - 1].p));
  // a shoulder cape too (Session 2393, S2383's owed note): it kept its evenly turned starts, and over the back the turned directions found the
  // same few points by the spine, so a guild head's 56 columns stood 20 within 0.33 rad of the middle and 0.2 rad apart over the shoulders.
  // The crowded ones made a pleat down the back and a stepped hem under it (2 to 6 cm between neighbours). Its starts are laid along the
  // smoothed line now, as a cloak's; read on 27 caped townsfolk, no column crossed its neighbour (the reason it was held back, Session 1944).
  // A cape opened from the side over a staff or a crossbow kept its turned starts: laid by length, its front side came 99 points into the
  // forester's crossbow (f4people's limit is 60). Since Session 2399 only the open side's columns (sideQ) keep them
  for (const q of sideQ) { const dir = new THREE.Vector3(Math.sin(q.dth), 0, -Math.cos(q.dth)); tops.push({ start: q.p, dir, n: q.n });
    cols.push(drape(S, q.p, dir.clone().multiplyScalar(.5).add(new THREE.Vector3(0, -1, 0)), L, q => clearAt(q) + .006)); }
  for (let k = 0, j = 0, K2 = K - sideK; k < K2; k++) { const s = arc[arc.length - 1] * k / (K2 - 1); while (j < ringU.length - 2 && arc[j + 1] < s) j++;
    const t = Math.max(0, Math.min(1, (s - arc[j]) / Math.max(1e-9, arc[j + 1] - arc[j]))), n = ringU[j].n.clone().lerp(ringU[j + 1].n, t).normalize(), start = ringU[j].p.clone().lerp(ringU[j + 1].p, t);
    for (let it = 0; it < 3; it++) { const cl = clearAt(start) + .006, hit = heightOver(S, start); if (hit && hit.h < cl) start.addScaledVector(hit.e.n, cl - hit.h); }
    const th = polarTh(start), dir = new THREE.Vector3(Math.sin(th), 0, -Math.cos(th)); tops.push({ start, dir, n });
    cols.push(drape(S, start, dir.clone().multiplyScalar(.5 * (1 - (1 - CLOAK_BACK_LEAN) * backSide(start))).add(new THREE.Vector3(0, -1, 0)), L, q => clearAt(q) + .006, { room })); }
  const R = Math.min(...cols.map(c => c.length));
  // hold neighbours to a spacing that widens toward the hem, then clear the body again
  // a shoulder cape's flare fades over the breast (Session 2404, S2393's owed note): the whole sheet was held to spacings 1.55 times its
  // starts' at the hem, so over the chest, where nothing under it is wider than the neck's line, the front pair of panels went out
  // round a circle half as wide again as the shoulders and stood 9 to 18 cm off the body, two flat boards over the chest. The flare is
  // what drops it over the arms as a circle, so it is kept to 1.9 rad from the back's middle and eased to a fifth of itself at the front
  const sp0 = cols.slice(1).map((c, k) => c[0].distanceTo(cols[k][0])), flareK = sp0.map((s, k) => { if (!cape) return 1; const th = Math.abs(polarTh(cols[k][0].clone().add(cols[k + 1][0]).multiplyScalar(.5))), u = Math.max(0, Math.min(1, (th - 1.9) / .8)); return 1 - .8 * u * u * (3 - 2 * u); });
  for (let it = 0; it < 8; it++) {
    for (let r = 1; r < R; r++) { const t = r / (R - 1);
      for (let k = 0; k < K - 1; k++) { const a = cols[k][r], b = cols[k + 1][r], d = a.distanceTo(b), want = sp0[k] * (1 + (flare - 1) * t * flareK[k]); if (d > want * 1.02 || d < want * .6) { const m = a.clone().sub(b).multiplyScalar((d - want) / d * .5); a.sub(m); b.add(m); } } }
    for (const c of cols) for (let r = 1; r < R; r++) { const q = c[r], seg = q.clone().sub(c[r - 1]), l = seg.length(); if (l > .0105) q.copy(c[r - 1]).addScaledVector(seg, .0105 / l);
      const hit = heightOver(S, q), cl = clearAt(q) + .006 + (hit && room ? room[hit.e.v] : 0); if (hit && hit.h < cl) q.addScaledVector(hit.e.n, cl - hit.h); } }
  // the hang (Session 839, #274's A): each column is moved as one curve, in polar terms round the neck's vertical axis.
  // Below the last row where it lies on the body (the shoulder, the arm, the hand), it comes in toward the legs, halfway
  // to the body's outline below it, along a smooth step; then folds are laid down whole columns, out and in, deepening
  // toward the hem, never in closer than the body allows; the hem rises on a fold's ridge and drops in its trough.
  const worn = wornMask(D), H = buildHang(cols, R, PP, neck, clearAt, len, rnd, wornMask(D, { armRoom: cape ? 0 : CLOAK_ARM_ROOM, mantle: !cape, cape }));
  // a shoulder cape over loose hair (Session 2285, S2267's note): the cape is cleared of the body alone, and loose hair falls from the back
  // of the head over the shoulder blades further out than that, so 4% of Caoimhe's came out through her cape's back by up to 2.6 cm. Each
  // column now stands 1 cm over the hair's own outline (its furthest strand at each angle and height round the neck's axis) below 3 cm
  // under the neck, rising to it and falling from it gently down the column (0.4 cm out for each centimetre down), as over a hand
  // and over a tabard (Session 2382, S2364's owed note): the cape was cleared of the body and a tabard's allowance (clearAt, 6 cm over mail),
  // but the tabard's back panel hangs flat across the shoulder blades, over the hollow of the spine, so a guild head's cape (worn back,
  // capeOpen 1) followed the body into that hollow and the panel's red came through it in a strip down the middle of the back. Its columns
  // stand 1 cm over the tabard's own outline the same way as over loose hair (the call passes the tabard with the hair, or alone), and from
  // the cape's first row down, where the hair's starts 3 cm under the neck: the tabard's straps came through at the neckline too
  // and over what is worn at the breast (Session 2404): the front lies closer than the tunic's room now (capeFront), so over an apron's
  // bib, a waistcoat or a bodice it stands 1 cm over their own outline the same way, where the front's room is eased
  let overHair = 0; if (cape && (hairMeshes || wornOver)) { const HP = []; for (const m of hairMeshes || []) if (m.name === 'hair') { const X = posedOf(m); for (let i = 0; i < X.length; i++) HP.push(X[i]); }
    for (const m of hairMeshes || []) if (m.name === 'tabard') { HP.tab = HP.length / 3; const X = posedOf(m); for (let i = 0; i < X.length; i++) HP.push(X[i]); }
    for (const m of wornOver || []) { if (HP.worn == null) HP.worn = HP.length / 3; const X = posedOf(m); for (let i = 0; i < X.length; i++) HP.push(X[i]); }
    if (HP.length) { const nH = HP.length / 3, BH = new Uint8Array(nH).fill(1); BH.off = new Float32Array(nH); for (let i = 0; i < nH; i++) if (HP.worn != null && i >= HP.worn) BH[i] = 3; else if (HP.tab != null && i >= HP.tab) BH[i] = 2;
      const hairR = radialMap(HP, neck.x, neck.z, neckY - L - .1, neckY + .05, BH, b => b === 1), tabR = HP.tab != null ? radialMap(HP, neck.x, neck.z, neckY - L - .1, neckY + .05, BH, b => b === 2) : null;
      const wornR = HP.worn != null ? radialMap(HP, neck.x, neck.z, neckY - L - .1, neckY + .05, BH, b => b === 3) : null;
      const pols = cols.map(c => c.map(q => ({ th: Math.atan2(q.x - neck.x, -(q.z - neck.z)), r: Math.hypot(q.x - neck.x, q.z - neck.z) })));
      let D = cols.map((c, k) => { const pol = pols[k], a = pol.map((p, r) => r < 1 ? p.r : Math.max(p.r, c[r].y < neckY - .03 && !(capeFront(c[r]) > 0) ? hairR(p.th, c[r].y) + .01 : 0, tabR ? tabR(p.th, c[r].y) + .01 : 0)), b = a.slice();
        for (let r = 1; r < R; r++) for (let d = -8; d <= 8; d++) { const j = r + d; if (j < 1 || j >= R) continue; const v = a[j] - .4 * .0105 * Math.abs(d); if (v > b[r]) b[r] = v; }
        return b.map((v, r) => Math.max(0, v - pol[r].r)); });
      // and across the columns: the hair's outline is read strand by strand, so neighbouring columns wanted different lifts and the cape's top
      // stood in a zigzag; the lift is each column's and its neighbours' greatest, blurred 1-2-1 (never under what the column itself needs), twice
      for (let it = 0; it < 2; it++) { const M = D.map((d, k) => d.map((v, r) => Math.max(v, k > 0 ? D[k - 1][r] : 0, k < K - 1 ? D[k + 1][r] : 0)));
        D = M.map((d, k) => d.map((v, r) => (2 * v + (k > 0 ? M[k - 1][r] : v) + (k < K - 1 ? M[k + 1][r] : v)) / 4)); }
      // and down each column the same way, four times: the outline is read in 2 cm bands, and the cape stood in steps a band apart
      for (let it = 0; it < 4; it++) D = D.map(d => { const M = d.map((v, r) => r < 1 ? v : Math.max(v, r > 1 ? d[r - 1] : 0, r < R - 1 ? d[r + 1] : 0));
        return M.map((v, r) => r < 1 ? v : (2 * v + (r > 1 ? M[r - 1] : v) + (r < R - 1 ? M[r + 1] : v)) / 4); });
      // what is worn at the breast is lifted on its own (Session 2407): taken through the hair's maxima, a bib's outline (which leans out as
      // it goes down the breast) was carried up each column from the rows under it, and a bib-wearer's cape stood 4 cm over the bib, not 1.
      // Its lift is only blurred, never widened, then held a few mm under what each point needs (2 mm over the bib at the least)
      // and loose hair worn in front (Session 2427, S2407's owed note): taken through the maxima, a lock that falls off the shoulder's front and
      // leans out down the breast was carried up each column the same way, and a cape over it stood 4 cm over the hair, 9 cm off the breast.
      // At the front (capeFront) the hair's outline is lifted with what is worn there; behind, it is widened as before
      const hairF = (p, q) => q.y < neckY - .03 ? hairR(p.th, q.y) + .01 - p.r : 0;
      if (wornR || (HP.tab ?? HP.worn ?? nH) > 0) { const need = cols.map((c, k) => pols[k].map((p, r) => r < 1 || !(capeFront(c[r]) > 0) ? 0 : Math.max(0, wornR ? wornR(p.th, c[r].y) + .01 - p.r : 0, hairF(p, c[r]))));
        let W = need.map(d => d.slice());
        for (let it = 0; it < 2; it++) W = W.map((d, k) => d.map((v, r) => (2 * v + (k > 0 ? W[k - 1][r] : v) + (k < K - 1 ? W[k + 1][r] : v)) / 4));
        for (let it = 0; it < 4; it++) W = W.map(d => d.map((v, r) => r < 1 ? v : (2 * v + (r > 1 ? d[r - 1] : v) + (r < R - 1 ? d[r + 1] : v)) / 4));
        // the floor steps where the outline's 2 cm bands do (a rumple on the upper chest, a notch in the opening's edge): blurred once more
        // across and twice down, then held no more than 8 mm under the need
        W = W.map((d, k) => d.map((v, r) => Math.max(v, need[k][r] - .005)));
        W = W.map((d, k) => d.map((v, r) => (2 * v + (k > 0 ? W[k - 1][r] : v) + (k < K - 1 ? W[k + 1][r] : v)) / 4));
        for (let it = 0; it < 2; it++) W = W.map(d => d.map((v, r) => r < 1 ? v : (2 * v + (r > 1 ? d[r - 1] : v) + (r < R - 1 ? d[r + 1] : v)) / 4));
        D = D.map((d, k) => d.map((v, r) => Math.max(v, W[k][r], need[k][r] - .008))); }
      cols.forEach((c, k) => { for (let r = 1; r < R; r++) if (D[k][r] > 1e-5) { const p = pols[k][r], rr = p.r + D[k][r]; c[r].x = neck.x + Math.sin(p.th) * rr; c[r].z = neck.z - Math.cos(p.th) * rr; overHair++; } }); } }
  // the notch under the brooch (Session 2420, S2407's owed note): where the shoulder line turns in to the throat (the 2 or 3 columns either side
  // of the opening, 2.3 to 2.6 rad from the back's middle) a column's second to ninth rows stood up to 9 mm inside the line from the row above
  // to the row below, a dent in the opening's edge just under the brooch, on every shoulder cape and deepest over a bib. In a cape's top 12 cm
  // at the front each row is drawn out toward that line, never in, so nothing comes nearer the body and no triangle is added
  let unnotched = 0; if (cape) for (let it = 0; it < 4; it++) for (let k = 0; k < K; k++) { const c = cols[k], pr = c.map(q => Math.hypot(q.x - neck.x, q.z - neck.z));
    for (let r = 1; r < R - 1; r++) { const q = c[r], w = capeFront(q) * Math.max(0, Math.min(1, (.12 - (neckY - q.y)) / .03)), want = (pr[r - 1] + pr[r + 1]) / 2 - pr[r];
      if (w <= 0 || want <= 1e-4) continue; const th = Math.atan2(q.x - neck.x, -(q.z - neck.z)), rr = pr[r] + w * want; q.x = neck.x + Math.sin(th) * rr; q.z = neck.z - Math.cos(th) * rr; if (it === 0) unnotched++; } }
  // the sheet
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < K; k++) for (let r = 0; r < R; r++) { const q = cols[k][r]; pos.push(q.x, q.y, q.z); uv.push(k / (K - 1), r / (R - 1)); }
  // wound so its normals point out of the cloak (Session 917): the shadow's lookup is moved along the vertex normal (normalBias), and
  // with them pointing in, the cloak's outside read its own shadow 2 cm behind it and went dark wherever the key light fell on it
  for (let k = 0; k < K - 1; k++) for (let r = 0; r < R - 1; r++) { const a = k * R + r, b = a + R; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTart', g.attributes.aBase); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const cm = clothMat(sRGB(...D.cloak), D.cloakFur && !burnousOn(D) ? 'leather' : 'wool', { side: THREE.DoubleSide, scale: 26, ...cloakPattern(D, [neck.x, neck.z], .2) }), cloak = new THREE.Mesh(g, cm); cloak.name = 'cloak'; out.push(cloak);
  // an embroidered hem (OG-048, OG-059: red embroidered borders): a band of its own colour over the last 3.5 cm of the
  // sheet, laid 1.5 mm proud of it round the neck's axis so it never sinks into the cloth
  if (D.cloakHem) { const nb = Math.min(R - 2, Math.round(.035 / .0105)), bp = [], bi = [];
    for (let k = 0; k < K; k++) for (let r = R - 1 - nb; r < R; r++) { const q = cols[k][r], dx = q.x - neck.x, dz = q.z - neck.z, l = Math.hypot(dx, dz) || 1; bp.push(q.x + dx / l * .0015, q.y - (r === R - 1 ? .001 : 0), q.z + dz / l * .0015); }
    for (let k = 0; k < K - 1; k++) for (let r = 0; r < nb; r++) { const a = k * (nb + 1) + r, b = a + nb + 1; bi.push(a, b, a + 1, b, b + 1, a + 1); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('aBase', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals();
    const bm = new THREE.Mesh(bg, clothMat(sRGB(...D.cloakHem), 'wool', { side: THREE.DoubleSide, scale: 60 })); bm.name = 'cloakHem'; out.push(bm); }
  // a fur lining turned out at the collar (the Markmen's), or the hood rolled on the shoulders
  // (the rolled hood turned out, Session 1255: tubeGeom winds inward and the cloth is single-sided, so the roll drew its own far wall from inside.
  // The fur collar's shells were left as they were, since their shader reads the layer; Session 1931: it reads the layer and the rest
  // position, never the normal, so they are turned out too, and the collar no longer reads its own shadow (it went near black). Its line is
  // the hood's (hoodLine, 3 cm apart): the raw ring's 11 repeated points and a 22 cm jump gave tubeGeom no direction, and a sixth of each
  // shell faced in)
  const ring = tops.map(t => t.start.clone().addScaledVector(t.n, .012).add(new THREE.Vector3(0, .012, 0)));
  let pointStats = null;
  if (D.cloakFur && !burnousOn(D)) { const fl = hoodLine(ring, .03); for (let s = 0; s < 6; s++) { const m = new THREE.Mesh(turnOut(tubeGeom(fl, fl.map(() => .026 + s * .004), 8)), shellMat(sRGB(...D.cloakFur), s, 6, { sx: 260, sy: 70, solid: s === 0 })); m.geometry.setAttribute('aBase', m.geometry.attributes.position); m.name = 'collar' + s; m.userData.axis = { line: fl, sides: 8 }; out.push(m); } }
  // the column at the middle of the back, and the rolled hood over the columns within 0.8 rad of it, by their angles: a cloak's columns are
  // set out by length since Session 1944, so they are no longer evenly turned (a cape's still are, and keep the old count)
  else if (D.hood === 'down') { const thT = tops.map(t => polarTh(t.start)), kb = thT.reduce((b, t, k) => Math.abs(t) < Math.abs(thT[b]) ? k : b, 0), hw = cape ? 1.25 : .8, kw0 = thT.findIndex(t => t > -hw), kw1 = thT.findLastIndex(t => t < hw) + 1, back = hoodLine(ring.slice(Math.max(0, cape ? kw0 : Math.min(kb - 3, kw0)), cape ? kw1 : Math.max(kb + 4, kw1)).map(q => q.clone().lerp(new THREE.Vector3(neck.x, q.y + .025, neck.z), .25))), m = new THREE.Mesh(turnOut(tubeGeom(back, back.map((_, i) => .03 + .018 * Math.sin(Math.PI * i / (back.length - 1))), 10)), clothMat(sRGB(...D.cloak).multiplyScalar(.92), 'wool', { scale: 26, ...cloakPattern(D, [neck.x, neck.z], .2) })); m.geometry.setAttribute('aBase', m.geometry.attributes.position); m.geometry.setAttribute('aTart', m.geometry.attributes.position); m.name = 'hood'; m.userData.axis = { line: back, sides: 10 }; out.push(m);
    if (burnousOn(D)) { const B = buildBurnousPoint(cols, R, kb, neck, back[Math.floor(back.length / 2)].y, D); out.push(...B.meshes); pointStats = B.stats; } }
  // the brooch at the throat, where the two front columns meet. A shoulder cape worn back (Session 2364, D.capeOpen past half a radian: a
  // guild's head, so the breast's livery shows) has no front to meet: it is pinned at each shoulder, a brooch on either front corner
  const wide = (cape || back) && !thrown && open > .5;
  const a = thrown ? tops[K - 1] : tops[0], b = wide ? tops[0] : tops[K - 1], at = a.start.clone().add(b.start).multiplyScalar(.5), nrm = a.n.clone().add(b.n).normalize();
  // a burnous is sewn shut at the chest and tied at the throat with a knot of its own cord in place of the brooch
  const knot = burnousOn(D), br = knot ? new THREE.Mesh(new THREE.SphereGeometry(.0105, 14, 10), clothMat(sRGB(...(D.burnousStripe || D.cloak)).multiplyScalar(.85), 'wool', { scale: 90 }))
    : D.broochMake === 'herald' ? heraldBrooch(D)
    : new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, .006, 24), new THREE.MeshStandardMaterial({ color: sRGB(...(D.brooch || [.55, .42, .2])), metalness: .9, roughness: .38 }));
  if (knot) br.geometry.setAttribute('aBase', br.geometry.attributes.position);
  br.position.copy(at).addScaledVector(nrm, knot ? .01 : br.userData.device ? .016 : .012); if (br.userData.device) br.position.y += .014; br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm); br.name = knot ? 'knot' : 'brooch'; out.push(br);
  // the herald's device has its own pivot at the rose's middle, so its boss is a small one (Session 2106)
  const boss = new THREE.Mesh(knot ? new THREE.SphereGeometry(.0075, 12, 8) : new THREE.SphereGeometry(br.userData.device ? .0032 : .007, 12, 8), br.userData.device ? new THREE.MeshStandardMaterial({ color: br.material.color, metalness: .8, roughness: .3 }) : br.material); if (knot) boss.geometry.setAttribute('aBase', boss.geometry.attributes.position);
  boss.position.copy(br.position).addScaledVector(nrm, knot ? -.002 : br.userData.device ? .0036 : .005).add(new THREE.Vector3(0, knot ? -.016 : 0, 0)); out.push(boss);
  if (wide && !knot) { const t = tops[K - 1], n2 = t.n.clone().normalize(), b2 = br.clone(), o2 = boss.clone(); b2.position.copy(t.start).addScaledVector(n2, br.userData.device ? .016 : .012); if (br.userData.device) b2.position.y += .014;
    b2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n2); o2.position.copy(b2.position).addScaledVector(n2, br.userData.device ? .0036 : .005); out.push(b2, o2); }
  for (const m of out) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; }
  let minClear = 1, under = 0; for (const c of cols) for (const q of c) { const hit = heightOver(S, q); if (hit) { minClear = Math.min(minClear, hit.h); if (hit.h < .005) under++; } }
  return { meshes: out, stats: { columns: K, rows: R, tris: idx.length / 3, minClear: +minClear.toFixed(4), under, brooch: +br.position.distanceTo(neck).toFixed(3), cape, ...unnotched ? { unnotched } : {}, ...overHair ? { overHair } : {}, hemDrop: +(neck.y - cols.reduce((a, c) => a + c[R - 1].y, 0) / K).toFixed(3), hem: !!D.cloakHem, thrown, ...H.stats, through: armsThrough(cols, R, PP, neck, worn), point: pointStats } };
}

// the body round the neck's axis: for each height (2 cm) and angle (4°) the furthest point of the posed body, so a
// column can ask how far in it may come at any height (Session 839)
// which points of the pack stand for what the person wears under the cloak: the body, and the skirt's fitting shell
// when a skirt is worn (the short tunic's skirt is cut from it, and stands out of the body by up to 2.5 cm, plus its push)
// and a robe's sleeves (Session 888): the tights' shell along the arms, standing out by the robe's own push, up to 4.6 cm at the cuff
// o.armRoom (Session 1944): the lower forearm and the hand read that much further out, for the hang alone. The game poses the arms under a
// cloak from its own driver, a few centimetres from the builder's pose the cloak was hung on, and a column set close over the hand let the
// fingers through in the walk (f4people, dunmore#3:Pádraig); the test of the arms through the sheet still reads them where they are
// the braids and a tail laid over a long cloak (Session 1966). The hair is built before the cloak and keeps its own clearance off the body
// (4.5 cm over a tunic, 10 over the fur mantle), while the cloak stands 6.6 cm off a tunic and 12 off the mantle, with its folds and floors
// on top: where a braid crossed the collar and the shoulder blades, part of it lay under the sheet and the sheet (or the mantle's fur
// through it) showed over the braid in stripes. Read once the cloak is built: for each point of the braids, their ties and brushes, and a
// tail's strands, the nearest point of the sheet (and of its rolled hood and fur collar) within 4 cm, and how far it lies under that point's
// outside. Each point is moved out along that normal by the most wanted near it (within 1.5 cm in full, eased off to nothing at 8 cm), so a
// braid moves whole and does not flatten on the cloth. The plait over the shoulder and loose hair are left (they lie under it).
const HAIR_OVER_GAP = .004, HAIR_OVER_NEAR = .04, HAIR_OVER_IN = .015, HAIR_OVER_OUT = .08;
function hairOverCloak(meshes, cover) {
  const hair = meshes.filter(m => m.isSkinnedMesh && /^(braid\d|tie|brush|tail)$/.test(m.name)), parts = cover.filter(m => /^(cloak|cloakHem|hood|collar\d)$/.test(m.name)); if (!hair.length || !parts.length) return null;
  // the sheet's points and outward normals in a hash of 4 cm cells
  const cell = HAIR_OVER_NEAR, key = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell), grid = new Map(), CP = [], CN = [];
  for (const m of parts) { if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); const a = m.geometry.attributes.position.array, nn = m.geometry.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) { const k = CP.length / 3; CP.push(a[i], a[i + 1], a[i + 2]); CN.push(nn[i], nn[i + 1], nn[i + 2]); const h = key(a[i], a[i + 1], a[i + 2]); let l = grid.get(h); if (!l) grid.set(h, l = []); l.push(k); } }
  const near = (x, y, z, R, G, P) => { let best = -1, bd = R * R; const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const l = G.get((cx + i) + ',' + (cy + j) + ',' + (cz + k)); if (l) for (const q of l) { const d = (P[q * 3] - x) ** 2 + (P[q * 3 + 1] - y) ** 2 + (P[q * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = q; } } } return best; };
  const depth = (x, y, z) => { const q = near(x, y, z, HAIR_OVER_NEAR, grid, CP); if (q < 0) return null; return { q, s: (x - CP[q * 3]) * CN[q * 3] + (y - CP[q * 3 + 1]) * CN[q * 3 + 1] + (z - CP[q * 3 + 2]) * CN[q * 3 + 2] }; };
  // the push wanted at each point of the hair under the sheet (or within the gap over it); three passes at most, the second and third for
  // what the first left under a turn of the sheet (the collar's edge, where the nearest point's normal changes)
  let n0 = 0, under0 = 0, moved0 = 0, push0 = 0, after0 = 0;
  for (let pass = 0; pass < 3; pass++) {
  const W = [], wgrid = new Map(); let n = 0, under = 0;
  for (const m of hair) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const d = depth(a[i], a[i + 1], a[i + 2]); if (!d) continue; n++;
    if (d.s < HAIR_OVER_GAP) { if (d.s < -.001) under++; const k = W.length / 7; W.push(a[i], a[i + 1], a[i + 2], CN[d.q * 3], CN[d.q * 3 + 1], CN[d.q * 3 + 2], HAIR_OVER_GAP - d.s); const h = key(a[i], a[i + 1], a[i + 2]); let l = wgrid.get(h); if (!l) wgrid.set(h, l = []); l.push(k); } } }
  if (!pass) { n0 = n; under0 = under; } if (!under) break;
  // each point moved by the most wanted near it, along that one's normal
  let moved = 0, push = 0, after = 0; const ease = d => d <= HAIR_OVER_IN ? 1 : d >= HAIR_OVER_OUT ? 0 : (t => 1 - t * t * (3 - 2 * t))((d - HAIR_OVER_IN) / (HAIR_OVER_OUT - HAIR_OVER_IN));
  for (const m of hair) { const p = m.geometry.attributes.position, a = p.array, out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 3) { let bw = 0, bk = -1; const cx = Math.floor(a[i] / cell), cy = Math.floor(a[i + 1] / cell), cz = Math.floor(a[i + 2] / cell);
      for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (let w = -2; w <= 2; w++) { const l = wgrid.get((cx + u) + ',' + (cy + v) + ',' + (cz + w)); if (l) for (const k of l) { const d = Math.hypot(W[k * 7] - a[i], W[k * 7 + 1] - a[i + 1], W[k * 7 + 2] - a[i + 2]), e = W[k * 7 + 6] * ease(d); if (e > bw) { bw = e; bk = k; } } }
      if (bk >= 0) { out[i] = W[bk * 7 + 3] * bw; out[i + 1] = W[bk * 7 + 4] * bw; out[i + 2] = W[bk * 7 + 5] * bw; moved++; push = Math.max(push, bw); } }
    for (let i = 0; i < a.length; i++) a[i] += out[i]; p.needsUpdate = true; m.geometry.computeBoundingSphere();
    for (let i = 0; i < a.length; i += 3) { const d = depth(a[i], a[i + 1], a[i + 2]); if (d && d.s < -.001) after++; } }
  moved0 = Math.max(moved0, moved); push0 += push; after0 = after; }
  return { n: n0, under: under0, moved: moved0, push: +push0.toFixed(4), after: after0 };
}
function wornMask(D, o = {}) { const m = new Uint8Array(PACK.N), R0 = PACK.rest; m.off = new Float32Array(PACK.N); for (const v of PACK.G['body']) m[v] = 1; if (o.cape) m.cape = true;
  if (o.armRoom) { const r = armRoomV(o.armRoom); for (const v of PACK.G['body']) if (r[v]) m.off[v] = r[v]; }
  if (D.skirt) { const sk = skirtR(D); for (const v of sk) { m[v] = 2; m.off[v] = .025; } }
  // mail (Session 897): its body off the tights, standing as the tunic does and 9 mm more, and its skirt off the skirt shell, by its own push and 6 to 8 mm more
  if (D.mail && !D.robe) { for (const v of PACK.R.mailTop) { const y = R0[v * 3 + 1], ax = Math.abs(R0[v * 3]); if (ax > .3 || y < .06) continue; m[v] = 3; m.off[v] = .032 + (ax < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) : 0) + .012 * Math.max(0, Math.min(1, (.2 - y) / .1)); }
    for (const v of PACK.R.mailSkirt) { const y = R0[v * 3 + 1]; if (y < -.27) continue; m[v] = 2; m.off[v] = .03 + .012 * Math.max(0, Math.min(1, (.14 - y) / .3)) + .03 * Math.max(0, Math.min(1, (y + .14) / .14)) + (D.skirt && D.skirt !== 'short' ? .006 : 0); } }
  if (D.robe) for (const v of PACK.R.tunic) { const ax = Math.abs(R0[v * 3]); if (ax > .22 && ax < .4) { m[v] = 3; m.off[v] = .016 + .03 * Math.max(0, Math.min(1, (ax - .24) / .16)) ** 1.5; } }
  // the fur mantle's outermost shell (Session 1966; o.mantle, for the hang's last pass alone): its eleventh shell's push and 4 mm, so no
  // fur shows through a cloak's back under the collar. Kind 4, which the floor does not read (the cloak would stand bulky over it)
  if (o.mantle && D.mantle) { const f = mantlePush(10); m.mantle = true; for (const v of PACK.R.mantle) { const x = R0[v * 3], y = R0[v * 3 + 1]; if (Math.abs(x) > MANTLE_CUT.x || y > MANTLE_CUT.top || y < Math.min(MANTLE_CUT.front, MANTLE_CUT.back)) continue; m[v] = 4; m.off[v] = f(x, y) + .004; } }
  return m; }
function radialMap(PP, ax, az, y0, y1, B, keep = null, bridge = false) {
  const NA = 90, NY = Math.ceil((y1 - y0) / .02) + 1, M = new Float32Array(NA * NY), n = PP.length / 3;
  for (let i = 0; i < n; i++) { if (!B[i] || (keep && !keep(B[i]))) continue; const y = PP[i * 3 + 1]; if (y < y0 || y > y1) continue; const dx = PP[i * 3] - ax, dz = PP[i * 3 + 2] - az, r = Math.hypot(dx, dz) + B.off[i];
    const a = ((Math.round((Math.atan2(dx, -dz) + Math.PI) / (2 * Math.PI) * NA) % NA) + NA) % NA, j = Math.round((y - y0) / .02), o = j * NA + a; if (r > M[o]) M[o] = r; }
  const S = new Float32Array(M.length); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) { let m = 0; for (let d = -2; d <= 2; d++) for (let e = -1; e <= 1; e++) { const jj = j + e; if (jj < 0 || jj >= NY) continue; m = Math.max(m, M[jj * NA + (a + d + NA) % NA]); } S[j * NA + a] = m; }
  // bridged (Session 1958): cloth spans a hollow, it does not follow the body into it. Read by angle alone, the gap between the legs (and
  // between an arm and the side) was room, and a long cloak's columns at the middle of the back came in between the legs: a notch at the
  // hem with stepped edges. Each angle is held at least as far out as the chord from any point within 60° of it (r cos of the angle between)
  if (bridge) { const T = S.slice(), W = Math.round(NA / 6), C = Array.from({ length: W + 1 }, (_, d) => Math.cos(d * 2 * Math.PI / NA));
    for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) { let m = T[j * NA + a]; for (let d = 1; d <= W; d++) m = Math.max(m, T[j * NA + (a + d) % NA] * C[d], T[j * NA + (a - d + NA) % NA] * C[d]); S[j * NA + a] = m; } }
  return (th, y) => { const j = Math.max(0, Math.min(NY - 1, Math.round((y - y0) / .02))), a = ((Math.round((th + Math.PI) / (2 * Math.PI) * NA) % NA) + NA) % NA; return S[j * NA + a]; };
}
const SKIRT_CLEAR = .012;
function buildHang(cols, R, PP, neck, clearAt, len, rnd, B) {
  const ax = neck.x, az = neck.z, K = cols.length, polar = q => ({ th: Math.atan2(q.x - ax, -(q.z - az)), r: Math.hypot(q.x - ax, q.z - az) });
  let yLo = 1e9; for (const c of cols) yLo = Math.min(yLo, c[R - 1].y); const yTop = neck.y, bodyR = radialMap(PP, ax, az, yLo - .1, yTop + .05, B);
  // the floor is read apart for the body and for a skirt's shell (Session 1957): the drape's clearance (clearAt, 6 cm under a tunic) is
  // room for the tunic over the body, and was added over the skirt's shell too, which already stands for the skirt (2.5 cm off its
  // fitting shell). So a long cloak over a long skirt stood 9 to 10 cm off it to the ground, and its back never came in to the skirt.
  // Over a skirt's shell (or a mail skirt's) the floor is now the shell and 1.2 cm, over the body and the rest the clearance as before
  const skinR = radialMap(PP, ax, az, yLo - .1, yTop + .05, B, k => k !== 2 && k !== 4, true), skirtR2 = radialMap(PP, ax, az, yLo - .1, yTop + .05, B, k => k === 2, true);
  const setR = (q, th, r) => { q.x = ax + Math.sin(th) * r; q.z = az - Math.cos(th) * r; };
  const floorAt = q => { const p = polar(q); return Math.max(skinR(p.th, q.y) + clearAt(q), skirtR2(p.th, q.y) + SKIRT_CLEAR) + .006; };
  // the columns in order round the axis on every row: the shoulder line can cross itself at the spine, which was hidden
  // while every column stood at one radius and shows as the sheet turned inside out once they come in by different amounts
  let untangled = 0;
  for (let r = 0; r < R; r++) { const P0 = cols.map(c => polar(c[r])), g = .3 * (P0[K - 1].th - P0[0].th) / (K - 1), th = P0.map(p => p.th);
    for (let it = 0; it < 4; it++) { for (let k = 1; k < K; k++) if (th[k] < th[k - 1] + g) th[k] = th[k - 1] + g; for (let k = K - 2; k >= 0; k--) if (th[k] > th[k + 1] - g) th[k] = th[k + 1] - g; }
    for (let k = 0; k < K; k++) if (Math.abs(th[k] - P0[k].th) > 1e-6) { setR(cols[k][r], th[k], P0[k].r); untangled++; } }
  // the last row each column lies on the body, smoothed across the columns so neighbours come in together
  const contact = cols.map(c => { let last = 0; for (let r = 1; r < R; r++) { const q = c[r]; if (q.y > yTop - .1) continue; if (polar(q).r - floorAt(q) < .02) last = r; } return last; });
  for (let it = 0; it < 4; it++) { const c0 = contact.slice(); for (let k = 0; k < K; k++) contact[k] = (c0[Math.max(0, k - 1)] + 2 * c0[k] + c0[Math.min(K - 1, k + 1)]) / 4; }
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // how far each point would come in, worked out per column, then smoothed across the columns before any point moves,
  // so a column over the spine's groove does not drop in alone and crease the sheet
  const dr = cols.map(() => new Float32Array(R)), envs = [];
  for (let k = 0; k < K; k++) { const c = cols[k], r0i = Math.max(1, Math.min(R - 2, Math.round(contact[k]))), q0 = c[r0i], p0 = polar(q0);
    // the body's widest from each row down to the hem, at this column's angle: the curve comes in only where nothing
    // below it would push it out again, so it never bulges back
    const env = new Float32Array(R); env[R - 1] = floorAt(c[R - 1]); for (let r = R - 2; r >= 0; r--) env[r] = Math.max(env[r + 1], floorAt(c[r])); envs.push(env);
    const room = Math.max(0, p0.r - env[R - 1] - .012);
    for (let r = r0i + 1; r < R; r++) { const p = polar(c[r]), want = Math.max(env[r] + .012, p0.r - room * .75 * ss(0, .35, q0.y - c[r].y)); dr[k][r] = Math.min(0, want - p.r); } }
  for (let it = 0; it < 8; it++) for (let r = 1; r < R; r++) { const row = dr.map(d => d[r]); for (let k = 0; k < K; k++) dr[k][r] = (row[Math.max(0, k - 1)] + 2 * row[k] + row[Math.min(K - 1, k + 1)]) / 4; }
  let tapered = 0;
  for (let k = 0; k < K; k++) for (let r = 1; r < R; r++) { if (dr[k][r] > -1e-4) continue; const q = cols[k][r], p = polar(q); setR(q, p.th, Math.max(p.r + dr[k][r], envs[k][r] + .012, floorAt(q))); tapered++; }
  // no sharp lobes: what the hand or the hip pushes out, the cloth rises to and falls from gently, never more than a
  // centimetre out for three down, below the shoulders, along each column (it only ever moves out, so stays clear)
  { const rad = cols.map(c => c.map(q => polar(q).r)), cone = .33, step = .0105;
    for (let k = 0; k < K; k++) { const a = rad[k], b = a.slice(); for (let r = 1; r < R; r++) { if (cols[k][r].y > yTop - .25) continue; for (let d = -12; d <= 12; d++) { const j = r + d; if (j < 1 || j >= R) continue; const v = a[j] - cone * step * Math.abs(d); if (v > b[r]) b[r] = v; } } rad[k] = b; }
    for (let k = 0; k < K; k++) for (let r = 1; r < R; r++) { const q = cols[k][r], p = polar(q); if (rad[k][r] > p.r + 1e-5) setR(q, p.th, rad[k][r]); } }
  // a shoulder cape's columns across, as the lobes are down each (Session 2807): the drape lands each column on the arm by itself, and
  // where the columns stand furthest apart, over the elbow, one fell in between its neighbours (the elder Ciaran's hem 36.6, 33.9, 35.5 cm
  // out, before any fold), so the hem stepped in and out again. Below the collar no column stands more than a centimetre in from any
  // neighbour within six, for each column off: it only moves out, so stays clear of what is under it. Not over the front (past 1.9 rad
  // from the back's middle, where the cape lies close on the breast, S2404): there it stood Orla's cape 6.6 cm off her
  if (B.cape) { const rad = cols.map(c => c.map(q => polar(q).r)), step = .01;
    for (let r = 1; r < R; r++) for (let k = 0; k < K; k++) { const q0 = cols[k][r]; if (q0.y > yTop - .12 || Math.abs(polar(q0).th) > 1.9) continue; let m = rad[k][r]; for (let j = Math.max(0, k - 6); j <= Math.min(K - 1, k + 6); j++) m = Math.max(m, rad[j][r] - step * Math.abs(j - k)); if (m > rad[k][r] + 1e-5) { const q = cols[k][r]; setR(q, polar(q).th, m); } } }
  // how far the hem has come in from the widest the column stands below the shoulders, and how far it still stands
  // off what is under it (the legs, or a long skirt it cannot come in past) at the median column, before the folds
  let hemIn = 0; for (const c of cols) { let w = 0; for (const q of c) if (q.y < yTop - .25) w = Math.max(w, polar(q).r); hemIn += (w - polar(c[R - 1]).r) / K; }
  const hemSlack = cols.map(c => polar(c[R - 1]).r - floorAt(c[R - 1])).sort((a, b) => a - b)[K >> 1];
  // the folds: whole columns, a wave of about six columns with a wander, deepening from the shoulders to the hem
  const ph = rnd() * 6, P = 5.5 + rnd(), Amax = .03 + .025 * len; let deep = 0;
  const fold = cols.map((_, k) => { const e = Math.min(1, k / 2.5, (K - 1 - k) / 2.5), w = Math.sin(2 * Math.PI * k / P + ph + .9 * Math.sin(k * .37 + ph)); return e * Math.sign(w) * Math.abs(w) ** .7; });
  // a shoulder cape's folds rounded across the columns (Session 2424, S2399's owed note): a trough comes in only as far as the room under it,
  // and a cape lies on the shoulders and arms with almost none, so its folds are ridges alone. Where the columns stand furthest apart (over
  // the arm, 4.7 cm at the hem) a ridge was one or two columns going 4 cm out and back with nothing either side, a box, and the hem rose
  // 1.5 cm on it and fell again: two steps over an elder's left elbow. The cape's fold depths are blurred 1-2-1 across the columns, twice,
  // so a ridge rises and falls over four or five columns; a trough is still held to the room under it
  const dd = cols.map(() => new Float32Array(R)), sp = cols.map(() => new Float32Array(R)), PR = cols.map(c => c.map(q => polar(q)));
  const soft = (d, space) => d >= 0 ? d : -space * (1 - Math.exp(d / Math.max(space, 1e-4)));
  for (let k = 0; k < K; k++) for (let r = 1; r < R; r++) { const q = cols[k][r], s = Math.max(0, Math.min(1, (yTop - .12 - q.y) / (yTop - .12 - yLo))), A = Amax * s ** 1.1;
    sp[k][r] = Math.max(0, PR[k][r].r - floorAt(q)); dd[k][r] = soft(A * fold[k], sp[k][r]); }
  if (B.cape) for (let r = 1; r < R; r++) { for (let it = 0; it < 2; it++) { const d0 = dd.map(d => d[r]); for (let k = 0; k < K; k++) dd[k][r] = (d0[Math.max(0, k - 1)] + 2 * d0[k] + d0[Math.min(K - 1, k + 1)]) / 4; }
    for (let k = 0; k < K; k++) if (dd[k][r] < 0) dd[k][r] = Math.max(dd[k][r], -sp[k][r]); }
  for (let k = 0; k < K; k++) for (let r = 1; r < R; r++) { const q = cols[k][r], s = Math.max(0, Math.min(1, (yTop - .12 - q.y) / (yTop - .12 - yLo))), p = PR[k][r], d = dd[k][r];
    setR(q, p.th, p.r + d); q.y += .45 * d * s ** 4; if (Math.abs(d) > deep) deep = Math.abs(d); }
  // nothing it hangs over comes through (Session 898): the folds' troughs and the hem's rise move points in and up after the
  // body's outline was read, and over a stiff mail skirt a few came in past it; any such point goes back out to 4 mm over it
  // (Session 1966: over the fur mantle it reads the mantle's outer shell too, and reaches to 3 cm under the neck, not 10: the fur stood through the back under the collar)
  let floored = 0; const reach = B.mantle ? .03 : .1; for (const c of cols) for (let r = 1; r < R; r++) { const q = c[r]; if (q.y > yTop - reach) continue; const p = polar(q), f = bodyR(p.th, q.y) + .004; if (p.r < f) { setR(q, p.th, f); floored++; } }
  let crossed = 0; for (let r = 0; r < R; r++) for (let k = 1; k < K; k++) if (polar(cols[k][r]).th < polar(cols[k - 1][r]).th) crossed++;
  return { stats: { untangled, crossed, floored, tapered, hemIn: +hemIn.toFixed(4), hemSlack: +hemSlack.toFixed(4), foldDepth: +deep.toFixed(4), foldPeriod: +P.toFixed(2) } };
}
// nothing of the body inside the cloak's span comes out through it: each body point under the shoulders and above the
// hem, between the second column and the second-last, lies nearer the axis than the sheet at its angle and height
function armsThrough(cols, R, PP, neck, BM) {
  const ax = neck.x, az = neck.z, K = cols.length, pol = cols.map(c => c.map(q => ({ th: Math.atan2(q.x - ax, -(q.z - az)), r: Math.hypot(q.x - ax, q.z - az), y: q.y })));
  const at = (k, y) => { const c = pol[k]; let lo = 0; while (lo < R - 2 && c[lo + 1].y > y) lo++; const a = c[lo], b = c[lo + 1], t = Math.max(0, Math.min(1, (a.y - y) / Math.max(1e-6, a.y - b.y))); return { th: a.th + (b.th - a.th) * t, r: a.r + (b.r - a.r) * t }; };
  let yHem = -1e9; for (const c of pol) yHem = Math.max(yHem, c[R - 1].y); const yTop = neck.y - .14, n = PP.length / 3, NB = Math.max(1, Math.ceil((yTop - yHem) / .01)), tab = [];
  for (let j = 0; j <= NB; j++) { const y = yTop - j * .01; tab.push(cols.map((_, k) => at(k, y))); }
  let tested = 0, out = 0;
  for (let i = 0; i < n; i++) { if (!BM[i]) continue; const y = PP[i * 3 + 1]; if (y > yTop || y < yHem + .01) continue; const dx = PP[i * 3] - ax, dz = PP[i * 3 + 2] - az, th = Math.atan2(dx, -dz), r = Math.hypot(dx, dz) + BM.off[i], row = tab[Math.round((yTop - y) / .01)];
    if (th < row[1].th || th > row[K - 2].th) continue; let k = 1; while (k < K - 2 && row[k + 1].th < th) k++; const A = row[k], B = row[k + 1];
    const t = Math.max(0, Math.min(1, (th - A.th) / Math.max(1e-6, B.th - A.th))); tested++; if (r > A.r + (B.r - A.r) * t) out++; }
  return { tested, out };
}

// ── the Crown's tabard (Session 842, B2; OG-048, OG-059): crimson with a gold border, the canon's Crown colours ──
// Two panels on the posed body, front and back, joined over the shoulders, open at the sides, with a hole for the neck.
// Each column is the outline of the body and what it wears, in its upright plane: the cloth falls straight below the furthest point above
// it (the chest, the belly) and is taken in at the belt, then falls straight again to the mid-thigh. No emblem: the
// Crown's device is not in the canon (the concept art's are the image generator's, docs/art/catalogue.csv).
function buildTabard(G, body, byName, worn = null) {
  // what the outline is read from: the body, the tights' shell when a tunic or trousers are worn (the tunic stands up to
  // 3.5 cm off it), the skirt's shell under a skirt; each with how far its garment stands out
  const D = G.dress, PP = posedBody(body), n = PACK.N, B = new Uint8Array(n);
  for (const v of PACK.G['body']) B[v] = 1; if (D.tunic || D.trousers) for (const v of PACK.G['helper-tights']) B[v] = 2; if (D.skirt) for (const v of (skirtR(D))) B[v] = 3;
  // mail under it (Session 897): the tights stand for its body, 9 mm over the tunic, and the skirt's shell for its skirt
  const mail = D.mail && !D.robe; if (mail) for (const v of PACK.R.mailSkirt) if (PACK.rest[v * 3 + 1] > -.27) B[v] = 4;
  const neck = new THREE.Vector3(); byName['neck01'].getWorldPosition(neck); const nY = neck.y, cx = neck.x, cz = neck.z;
  // the shoulders' half width at the armpit's height, and the tabard a little over half of it
  let sh = 0; for (let i = 0; i < n; i++) if (B[i] === 1 && Math.abs(PP[i * 3 + 1] - (nY - .16)) < .02) sh = Math.max(sh, Math.abs(PP[i * 3] - cx));
  let yb = 0, nb = 0; for (const v of PACK.R.belt) { yb += PP[v * 3 + 1]; nb++; } const yBelt = yb / nb;
  // the tunic's own push off the tights' shell, by height (makePerson's), read at the rest height of a posed point
  const tunicPush = (x, y) => { const yr = y - yBelt + .162; return .013 + (Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - yr) / .2)) * (1 - .8 * Math.exp(-(((yr - .16) / .03) ** 2))) : 0) + .002; };
  const ramp = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a))), mailOn = (y, yr = y - yBelt + .162) => yr > .06 && yr < .6 ? .009 + .012 * ramp(.2, .1, yr) : 0;
  const OFF = (i, x, y) => B[i] === 2 ? (D.tunic ? tunicPush(x - cx, y) + (mail ? mailOn(y) : 0) : .01) : B[i] === 3 ? .025 : B[i] === 4 ? (yr => .027 + .012 * ramp(.14, -.16, yr) + .03 * ramp(-.14, 0, yr))(y - yBelt + .162) : 0;
  // the mail's own surface (Session 2384): OFF reads the mail as a push off the tights by height (mailOn) and the belt takes the tabard in
  // to bz under it, but the mail's shell stands further out than that at the small of the back, and a band of its rings came out through
  // the back panel at the belt (the Markman Guildmaster's, 3 to 4 cm wide). The posed points of the mail and its skirt that are drawn (their
  // cuts, as wornClouds reads them) are read beside the body, at their own place, with no push
  const WP = []; if (worn) for (const m of worn) { if (!m || !/^mail(Skirt)?$/.test(m.name)) continue; const X = posedOf(m), R0 = PACK.rest, cut = m.material.userData.cut;
    for (const v of new Set(m.geometry.index.array)) { if (m.name === 'mail' ? Math.abs(R0[v * 3]) >= (cut?.[2] ?? .3) : R0[v * 3 + 1] <= (cut?.[0] ?? -.27)) continue; WP.push(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); } }
  const bz = mail ? .034 : .025, W = sh * .56, NC = 21, yHem = yBelt - .25 - .2 * (D.tabardLen ?? .5), step = .01, clr = (D.mantle ? .05 : D.tunic ? .022 : .012), hole = .068;
  const NY = Math.ceil((nY + .05 - yHem) / step) + 1, front = [], back = [], top = [], cols = [];
  // the body's outline per column: the furthest forward and back, and the top, of the points within 1.5 cm of its x
  for (let c = 0; c < NC; c++) { const x = cx - W + 2 * W * c / (NC - 1), F = new Float32Array(NY).fill(-9), Bk = new Float32Array(NY).fill(9), F1 = F.slice(), B1 = Bk.slice(), TF = F.slice(), TB = Bk.slice(); let yt = -9;
    for (let i = 0; i < n; i++) { if (!B[i] || Math.abs(PP[i * 3] - x) > .015) continue; const y = PP[i * 3 + 1], z = PP[i * 3 + 2], o = OFF(i, PP[i * 3], y); if (y > nY + .05 || y < yHem - .02) continue;
      if (B[i] === 1 && Math.abs(x - cx) > hole && y > yt && Math.abs(z - cz) < .06) yt = y; const j = Math.max(0, Math.min(NY - 1, Math.round((nY + .05 - y) / step))); if (z + o > F[j]) F[j] = z + o; if (z - o < Bk[j]) Bk[j] = z - o; if (B[i] === 1) { if (z > F1[j]) F1[j] = z; if (z < B1[j]) B1[j] = z; } if (B[i] === 2) { if (z > TF[j]) TF[j] = z; if (z < TB[j]) TB[j] = z; } }
    for (let i = 0; i < WP.length; i += 3) { if (Math.abs(WP[i] - x) > .015) continue; const y = WP[i + 1], z = WP[i + 2]; if (y > nY + .05 || y < yHem - .02) continue; const j = Math.max(0, Math.min(NY - 1, Math.round((nY + .05 - y) / step))); if (z > F[j]) F[j] = z; if (z < Bk[j]) Bk[j] = z; }
    // the neck hole: the front starts at the collar's dip, the back a little higher
    const t = Math.max(0, 1 - Math.abs(x - cx) / hole), yf = Math.abs(x - cx) > hole ? yt + clr : nY - .045 - .03 * t, yb = Math.abs(x - cx) > hole ? yt + clr : nY - .02 - .012 * t;
    // straight below the furthest point above, taken in under the belt (2.5 cm off the tights' shell: over the tunic,
    // which stands 1.9 cm off it there, and under the belt's 3 cm, so the belt is worn over the tabard), the step in and out smoothed over 4 cm so the cloth does not crumple at it
    const ZF = new Float32Array(NY).fill(-9), ZB = new Float32Array(NY).fill(9), inB = new Uint8Array(NY); let zf = -9, zb = 9, last = NY;
    for (let j = 0; j < NY; j++) { const y = nY + .05 - j * step; if (y < yHem) { last = j; break; } inB[j] = D.belt && Math.abs(y - yBelt) < .028 && TF[j] > -8 ? 1 : 0;
      if (inB[j]) { zf = Math.max(TF[j] + bz, F[j] + .0045, F1[j] + clr); zb = Math.min(TB[j] - bz, Bk[j] - .0045, B1[j] - clr); } else { zf = Math.max(zf, F[j] + clr); zb = Math.min(zb, Bk[j] - clr); } ZF[j] = zf; ZB[j] = zb; }
    for (let it = 0; it < 3; it++) { const a = ZF.slice(), bb = ZB.slice(); for (let j = 2; j < last - 2; j++) { if (a[j] < -8 || a[j - 2] < -8) continue; ZF[j] = (a[j - 2] + a[j - 1] + a[j] + a[j + 1] + a[j + 2]) / 5; ZB[j] = (bb[j - 2] + bb[j - 1] + bb[j] + bb[j + 1] + bb[j + 2]) / 5;
      if (!inB[j]) { ZF[j] = Math.max(ZF[j], F[j] + clr); ZB[j] = Math.min(ZB[j], Bk[j] - clr); } else { ZF[j] = Math.max(ZF[j], TF[j] + bz, F[j] + .0045, F1[j] + clr); ZB[j] = Math.min(ZB[j], TB[j] - bz, Bk[j] - .0045, B1[j] - clr); } } }
    const floF = Float32Array.from(ZF, (_, j) => inB[j] ? Math.max(TF[j] + bz, F[j] + .0045, F1[j] + clr) : F[j] + clr), floB = Float32Array.from(ZB, (_, j) => inB[j] ? Math.min(TB[j] - bz, Bk[j] - .0045, B1[j] - clr) : Bk[j] - clr);
    cols.push({ x, ZF, ZB, floF, floB, last, yf, yb }); }
  // smoothed across the columns too (each column's outline is read off its own few points, and was lumpy), never in
  // past what is under it
  for (let it = 0; it < 4; it++) { const pf = cols.map(c => c.ZF.slice()), pb = cols.map(c => c.ZB.slice());
    for (let c = 0; c < NC; c++) { const l = Math.max(0, c - 1), r = Math.min(NC - 1, c + 1), C = cols[c];
      for (let j = 0; j < NY; j++) { if (pf[l][j] > -8 && pf[c][j] > -8 && pf[r][j] > -8) C.ZF[j] = Math.max((pf[l][j] + 2 * pf[c][j] + pf[r][j]) / 4, C.floF[j]);
        if (pb[l][j] < 8 && pb[c][j] < 8 && pb[r][j] < 8) C.ZB[j] = Math.min((pb[l][j] + 2 * pb[c][j] + pb[r][j]) / 4, C.floB[j]); } } }
  for (const { x, ZF, ZB, last, yf, yb } of cols) { const f = [], b = [];
    for (let j = 0; j < last; j++) { const y = nY + .05 - j * step; if (y <= yf && ZF[j] > -8) f.push(new THREE.Vector3(x, y, ZF[j])); if (y <= yb && ZB[j] < 8) b.push(new THREE.Vector3(x, y, ZB[j])); }
    front.push(f); back.push(b); top.push({ yf, yb }); }
  // three grids: the front panel and the back panel (each column resampled to the same rows, from its own top to the
  // hem), and over each shoulder a short strip joining their tops outside the neck hole
  const pos = [], col = [], idx = [], crim = sRGB(...D.tabard), gold = sRGB(...(D.tabardTrim || [.72, .55, .2])), NR = 60;
  const at = (line, u) => { const t = u * (line.length - 1), i = Math.min(line.length - 2, Math.floor(t)); return line[i].clone().lerp(line[i + 1], t - i); };
  const grid = (cols, trimRows) => { const base = pos.length / 3, R = cols[0].length;
    for (let c = 0; c < cols.length; c++) for (let r = 0; r < R; r++) { const q = cols[c][r], tc = trimRows(c, r, R) ? gold : crim; pos.push(q.x, q.y, q.z); col.push(tc.r, tc.g, tc.b); }
    for (let c = 0; c < cols.length - 1; c++) for (let r = 0; r < R - 1; r++) { const a = base + c * R + r, b = a + R; idx.push(a, a + 1, b, b, a + 1, b + 1); } };
  const edgeTrim = (c, r, R) => c === 0 || c === NC - 1 || r > R - 4;
  // Session 2390: a column's outline is 1 cm a row and the panel 60 rows to the hem (1.3 to 1.5 cm), so a row's chord cut in under the
  // outline points it passed over: where the mail's skirt flares under the belt, 1 or 2 of its points stood up to 3 mm out of the front.
  // Each chord is now lifted at both its ends by the most it falls short of an outline point between them (out at the front, back at the
  // back), so the panel never lies inside its own outline; no row is added
  let lifted = 0; const rows = (f, s) => { const R = Array.from({ length: NR }, (_, r) => at(f, r / (NR - 1))), k = (f.length - 1) / (NR - 1), lift = new Float32Array(NR);
    for (let r = 0; r < NR - 1; r++) { let d = 0; for (let i = Math.ceil(r * k); i <= Math.floor((r + 1) * k); i++) { const t = i / k - r; d = Math.max(d, s * (f[i].z - (R[r].z * (1 - t) + R[r + 1].z * t))); }
      if (d > 0) { lift[r] = Math.max(lift[r], d); lift[r + 1] = Math.max(lift[r + 1], d); } }
    for (let r = 0; r < NR; r++) { R[r].z += s * lift[r]; lifted = Math.max(lifted, lift[r]); } return R; };
  grid(front.map(f => rows(f, 1)), (c, r, R) => edgeTrim(c, r, R) || (r < 2 && Math.abs(front[c][0].x - cx) <= hole + .01));
  grid(back.map(f => rows(f, -1)), (c, r, R) => edgeTrim(c, r, R) || (r < 2 && Math.abs(back[c][0].x - cx) <= hole + .01));
  for (const sideOf of [c => front[c][0].x < cx - hole, c => front[c][0].x > cx + hole]) { const cs = []; for (let c = 0; c < NC; c++) if (sideOf(c)) cs.push(c); if (cs.length < 2) continue;
    grid(cs.map(c => { const a = back[c][0], e = front[c][0], lift = .012 + .5 * Math.abs(a.y - e.y); return Array.from({ length: 7 }, (_, k) => { const u = k / 6, q = a.clone().lerp(e, u); q.y += lift * Math.sin(Math.PI * u); return q; }); }), (c, r) => c === 0 || c === cs.length - 1); }
  // Session 2242 (#1540 B; OG-091) — a sign on the breast, D.tabardSign: 'shuttle', the Weaver's (the Church's sign, canon §4.1, worn by
  // its inquisitor in OG-091's red where the sheet drew a cross). A shuttle lying level, sharp at both ends, 17 cm by 3.6, with the gold
  // pirn in its slot (the church's shuttle carries gold thread); each point laid on the front panel where it falls, 3 mm proud (the pirn
  // 4.5), so it bends with the cloth
  const zAt = (x, y) => { const u = (x - (cx - W)) / (2 * W) * (NC - 1), c0 = Math.max(0, Math.min(NC - 2, Math.floor(u))), t = Math.max(0, Math.min(1, u - c0));
    const z1 = c => { const L = front[c]; let best = L[0]; for (const q of L) if (Math.abs(q.y - y) < Math.abs(best.y - y)) best = q; return best.z; }; return z1(c0) * (1 - t) + z1(c0 + 1) * t; };
  let sign = 0; if (D.tabardSign === 'shuttle') {
    const red = sRGB(...(D.tabardSignCol || [.62, .1, .08])), gilt = sRGB(.74, .57, .22), y0 = nY - .2, L = .17, H = .036, N = 24;
    const strip = (hw, hh, colr, off, xs) => { const base = pos.length / 3;
      for (let i = 0; i <= N; i++) { const x = cx + (-hw + 2 * hw * i / N), s = (x - cx) / hw, h = hh * Math.pow(Math.max(0, 1 - s * s), xs);
        for (const yy of [y0 + h, y0, y0 - h]) { pos.push(x, yy, zAt(x, yy) + off); col.push(colr.r, colr.g, colr.b); } }
      for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
    const i0 = idx.length; strip(L / 2, H / 2, red, .003, 1.1); strip(.03, .006, gilt, .0045, .25); sign = (idx.length - i0) / 3; }
  // Session 2329 (#1658 B; OG-064) — D.tabardSign 'swords': the Fighters' Guild's crossed swords, as its hall sign has them (SIGN_STYLE's
  // guild_f), on its Guildmaster's oxblood tabard. Two arming swords 20 cm long, point up, each turned 0.62 rad off upright to cross at
  // their middles 25 cm under the neck's root: grip, cross and a blade tapering to its point, in the trim's pale colour (or
  // tabardSignCol). Every point is laid on the front panel where it falls, as the shuttle's are, 3 mm proud; the second sword 0.8 mm over
  // the first where they cross
  if (D.tabardSign === 'swords') {
    const pale = sRGB(...(D.tabardSignCol || D.tabardTrim || [.84, .74, .56])), y0 = nY - .25, L = .2, i0 = idx.length;
    // a band along the direction (dx, dy) from the point a: at k+1 stations u (in metres along it), each with its half width
    const band = (ax, ay, dx, dy, us, hw, off) => { const base = pos.length / 3, nx = -dy, ny = dx;
      for (let k = 0; k < us.length; k++) for (const s of [-1, 0, 1]) { const x = ax + dx * us[k] + nx * s * hw[k], y = ay + dy * us[k] + ny * s * hw[k]; pos.push(x, y, zAt(x, y) + off); col.push(pale.r, pale.g, pale.b); }
      for (let k = 0; k < us.length - 1; k++) for (let j = 0; j < 2; j++) { const a = base + k * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
    for (const [rot, off] of [[.62, .003], [-.62, .0038]]) { const dx = -Math.sin(rot), dy = Math.cos(rot), ax = cx - dx * L * .45, ay = y0 - dy * L * .45;
      const grip = L * .03, bw = L * .055, us = [], hw = [];
      for (const [u, w] of [[0, grip * 1.6], [L * .03, grip * 1.6], [L * .035, grip], [L * .17, grip], [L * .2, bw], [L * .45, bw * .93], [L * .7, bw * .86], [L * .88, bw * .8], [L * .94, bw * .45], [L, 0]]) { us.push(u); hw.push(w); }
      band(ax, ay, dx, dy, us, hw, off);
      // the cross: a bar 8 cm across the blade's foot, 6 mm deep
      const gx = ax + dx * L * .185, gy = ay + dy * L * .185, px = Math.cos(rot), py = Math.sin(rot), cw = L * .2;
      band(gx - px * cw, gy - py * cw, px, py, [0, cw * .1, cw, cw * 1.9, cw * 2], [L * .012, L * .015, L * .015, L * .015, L * .012], off + .0004); }
    sign = (idx.length - i0) / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = clothMat(new THREE.Color(1, 1, 1), 'wool', { side: THREE.DoubleSide, scale: 26 }); m.vertexColors = true; const mesh = new THREE.Mesh(g, m); mesh.name = 'tabard'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  // nothing of the torso, inside the tabard's width and between the shoulders and its hem, in front of the front or behind the back
  let tested = 0, out = 0; for (let i = 0; i < n; i++) { if (!B[i]) continue; const x = PP[i * 3], y = PP[i * 3 + 1], z0 = PP[i * 3 + 2], o = OFF(i, x, y); if (Math.abs(x - cx) > W - .01 || y > nY - .1 || y < yHem + .01) continue;
    const c = Math.round((x - cx + W) / (2 * W) * (NC - 1)), j = Math.round((nY + .05 - y) / step), fr = front[c].find(q => Math.abs(q.y - (nY + .05 - j * step)) < step / 2), bk = back[c].find(q => Math.abs(q.y - (nY + .05 - j * step)) < step / 2); if (!fr || !bk) continue;
    tested++; if (z0 + o > fr.z - .004 || z0 - o < bk.z + .004) out++; }
  return { mesh, stats: { columns: NC, width: +(2 * W).toFixed(3), hemDrop: +(nY - yHem).toFixed(3), tris: idx.length / 3, tested, out, belted: !!D.belt, sign, lifted: +lifted.toFixed(4) } };
}

// ── the Aurennais' sash over one shoulder (Session 989, L1; OG-056: "a long patterned sash wrapped over one shoulder", OG-044's
// indigo and madder sashes) ──
// A band 9 cm wide in a loop from the top of one shoulder, across the chest to the other hip and round the back. The loop lies in
// the plane through the shoulder, the hip and the body's front-to-back line; round it, for each of 144 angles and at five places
// across its width, the band stands just clear of the furthest point of the body (or the tunic, skirt or belt over it) on that
// ray, read from a radial map of everything within its width, as the tabard reads its columns. The arms and the head are left
// out of what it reads. Two printed borders run its edges, in vertex colours: one mesh, one draw.
// the Old Blood's shoulder wrap (Session 1048, OG-066's "single shoulder wrap"): the sash's loop over one shoulder and under the
// other arm, built wide, in plain dark wool. It is gathered to 17 cm over the shoulder's top, spreads to 30 cm over the chest and the
// back, and narrows to 13 cm where it turns under the arm at the hip. Its width lies in 13 rows across, each set clear of what is under
// it as the sash's five are, and over them five soft folds run its length, laid outward only, deeper where it is gathered. No print, no knot
function buildSash(G, body, byName, o = {}) {
  const D = G.dress, PP = posedBody(body), n = PACK.N, R0 = PACK.rest, wrap = !!o.wrap, side = (wrap ? D.shoulderWrapSide : D.sashSide) === 'R' ? -1 : 1;
  const neck = new THREE.Vector3(); byName['neck01'].getWorldPosition(neck); const nY = neck.y, cx = neck.x, cz = neck.z;
  let yb = 0, nb = 0; for (const v of PACK.R.belt) { yb += PP[v * 3 + 1]; nb++; } const yBelt = yb / nb;
  // what it lies over, as triangles with how far each stands out: the body, the tights' shell under a tunic or trousers, the
  // skirt's shell, the belt. The arms (rest |x| past 0.25: the A-pose's arm from the deltoid out) and the neck and head above the
  // collar are not under it. Each triangle is read at 15 points across it, since its corners alone left a fifth of the angles bare
  // a tunic stands off the tights as makePerson pushes it, by the point's rest place (up to 3.5 cm over the chest), and 3 mm more
  const tunicOff = (x, y) => .016 + (Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) * (1 - .8 * waistIn(D, y)) : 0);
  const lists = [[PACK.G['body'], 0]]; if (D.tunic || D.trousers) lists.push([PACK.G['helper-tights'], D.tunic ? tunicOff : .01]);
  // under a sash belt (Session 1019) the band is tucked: it reads neither belt, so it passes under them, and in the belt's band
  // (and 1.5 cm past either edge) it stands 1 mm clear of what is under it, not 7: over a short tunic skirt (2.5 cm off the tights)
  // that leaves it 1.5 mm under the sash belt (3 cm off)
  const tuck = !wrap && sashBeltOn(D), inBand = y => tuck && y > .07 && y < .24;
  if (D.skirt) lists.push([skirtR(D), .025]); if (D.belt && !tuck) lists.push([PACK.R.belt, .032]);
  // the wrap (Session 1048), 17 cm wide over the shoulder, also reads the neck's base, 4 cm over the sash's limit, so its inner edge lies
  // over it, and the cap of the arm on the shoulder's side down to 11 cm under the neck's root, so its outer edge lies over that
  const capOf = v => wrap && Math.abs(R0[v * 3]) > .25 && Math.sign(R0[v * 3]) === side && PP[v * 3 + 1] > nY - .11;
  const ok = v => (Math.abs(R0[v * 3]) <= .25 || capOf(v)) && PP[v * 3 + 1] <= nY + (wrap ? .03 : -.01), SP = [];
  for (const [T, o] of lists) for (let t = 0; t < T.length; t += 3) { const A = T[t], B = T[t + 1], Cc = T[t + 2]; if (!ok(A) || !ok(B) || !ok(Cc)) continue;
    const ux = PP[B * 3] - PP[A * 3], uy = PP[B * 3 + 1] - PP[A * 3 + 1], uz = PP[B * 3 + 2] - PP[A * 3 + 2], vx = PP[Cc * 3] - PP[A * 3], vy = PP[Cc * 3 + 1] - PP[A * 3 + 1], vz = PP[Cc * 3 + 2] - PP[A * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb; for (let k = 0; k < 3; k++) SP.push(PP[A * 3 + k] * wa + PP[B * 3 + k] * wb + PP[Cc * 3 + k] * wc);
      const ry = R0[A * 3 + 1] * wa + R0[B * 3 + 1] * wb + R0[Cc * 3 + 1] * wc; SP.push((typeof o === 'function' ? o(R0[A * 3] * wa + R0[B * 3] * wb + R0[Cc * 3] * wc, ry) : o) - (inBand(ry) ? .006 : 0), nx, ny, nz); } }
  const ST = 7, NP = SP.length / ST;
  // tucked, the sash belt is a ceiling the band (and its end) stays 1.5 mm under: its points, each with how far makePerson pushes it out
  const CPb = []; if (tuck) for (const [T, o] of [[PACK.R.sashBeltDrawn || (PACK.R.sashBeltDrawn = clip(PACK.R.sashBelt, PACK.rest, y => y > .085 && y < .225)), (x, y) => sashBeltPush(D, x, y)]])
    for (let t = 0; t < T.length; t += 3) { const A = T[t], B = T[t + 1], Cc = T[t + 2]; for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb, X3 = [0, 1, 2].map(k => PP[A * 3 + k] * wa + PP[B * 3 + k] * wb + PP[Cc * 3 + k] * wc);
      CPb.push(X3, o(R0[A * 3] * wa + R0[B * 3] * wb + R0[Cc * 3] * wc, R0[A * 3 + 1] * wa + R0[B * 3 + 1] * wb + R0[Cc * 3 + 1] * wc)); } }
  // the shoulder's top, 11 cm out from the neck's line, and the other hip, 9 cm under the belt, just outside the body's side
  let hx = 0; for (let q = 0; q < NP; q++) if (SP[q * ST + 3] === 0 && Math.abs(SP[q * ST + 1] - (yBelt - .09)) < .02) hx = Math.max(hx, -side * (SP[q * ST] - cx));
  const S = new THREE.Vector3(cx + side * (wrap ? .155 : .11), nY - .02, cz), H = new THREE.Vector3(cx - side * (hx + .01), yBelt - .09, cz), C = S.clone().add(H).multiplyScalar(.5);
  const a = S.clone().sub(H).normalize(), e = new THREE.Vector3(0, 0, 1).addScaledVector(a, -a.z).normalize(), N = a.clone().cross(e).normalize();
  // the loop turns at the hip: nothing past it along the band's line is read (the thigh below went on down that line, and the band
  // bellied out round it)
  const uH = H.clone().sub(C).dot(a) - .01;
  const W = .09, NT = 144, NS = 5, tol = .006, M = new Float32Array(NT * NS);
  const sOf = k => (k / (NS - 1) - .5) * W, bin = th => ((Math.round(th / (2 * Math.PI) * NT) % NT) + NT) % NT;
  const d = new THREE.Vector3(); let pts = 0;
  for (let q = 0; q < NP; q++) { const b = q * ST; d.set(SP[b] - C.x, SP[b + 1] - C.y, SP[b + 2] - C.z); if (d.x * SP[b + 4] + d.y * SP[b + 5] + d.z * SP[b + 6] < 0) { SP[b + 4] *= -1; SP[b + 5] *= -1; SP[b + 6] *= -1; }
    const sn = d.dot(N); if (Math.abs(sn) > W / 2 + tol) continue;
    const u = d.dot(a), v = d.dot(e), r = Math.hypot(u, v) + SP[b + 3], t = bin(Math.atan2(v, u)); if (u < uH) continue; pts++;
    for (let k = 0; k < NS; k++) if (Math.abs(sn - sOf(k)) < tol + W / (NS - 1) / 2) { const o = t * NS + k; if (r > M[o]) M[o] = r; } }
  // an angle where nothing was read (none should be, round a torso) takes the nearer of its read neighbours
  let empty = 0; for (let k = 0; k < NS; k++) for (let t = 0; t < NT; t++) if (!M[t * NS + k]) { empty++; for (let dt = 1; dt < NT / 2; dt++) { const r = Math.max(M[((t + dt) % NT) * NS + k], M[((t - dt + NT) % NT) * NS + k]); if (r) { M[t * NS + k] = r; break; } } }
  // the floor: the furthest of the neighbouring angles (two bins each way) and rows, so the band never dips between points
  const F = new Float32Array(M.length); for (let t = 0; t < NT; t++) for (let k = 0; k < NS; k++) { let m = 0; for (let dt = -2; dt <= 2; dt++) for (let dk = -1; dk <= 1; dk++) { const kk = k + dk; if (kk < 0 || kk >= NS) continue; m = Math.max(m, M[((t + dt + NT) % NT) * NS + kk]); } F[t * NS + k] = m; }
  // the band's radius: the floor and 7 mm, then smoothed round the loop and across, never in past the floor
  // the wrap stands 9 mm clear, its rows being 1.25 cm apart where it is widest
  const clr = wrap ? .009 : .007, Rr = Float32Array.from(F, f => f + clr);
  for (let it = 0; it < 6; it++) { const p = Rr.slice(); for (let t = 0; t < NT; t++) for (let k = 0; k < NS; k++) { const o = t * NS + k, l = ((t + NT - 1) % NT) * NS + k, r = ((t + 1) % NT) * NS + k;
    const acr = (p[t * NS + Math.max(0, k - 1)] + p[t * NS + Math.min(NS - 1, k + 1)]) / 2; Rr[o] = Math.max(F[o] + clr, (p[l] + 2 * p[o] + p[r]) / 4 * .7 + acr * .3); } }
  // the planar loop gives the centre line only. Its width is laid across the body's surface there (the surface's normal crossed
  // with the line), not across the loop's plane: at the hip's side the plane stands edge-on to the body, and a band laid in it
  // went into the hip on one edge and stood off on the other. Each of five rows across is then set on its own line out along the
  // surface's normal, 7 mm clear of the furthest point within 1.2 cm of that line (a dip of up to 2 cm in to meet a curving body)
  const cell = .02, grid = new Map(), key = (x, y, z) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + (Math.floor(z / cell) + 512);
  for (let q = 0; q < NP; q++) { const b = q * ST; d.set(SP[b] - C.x, SP[b + 1] - C.y, SP[b + 2] - C.z); if (d.dot(a) < uH) continue; const k = key(SP[b], SP[b + 1], SP[b + 2]); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(q); }
  const near = (p, R, f, Gd = grid) => { const r = Math.ceil(R / cell); const ix = Math.floor(p.x / cell), iy = Math.floor(p.y / cell), iz = Math.floor(p.z / cell);
    for (let x = ix - r; x <= ix + r; x++) for (let y = iy - r; y <= iy + r; y++) for (let z = iz - r; z <= iz + r; z++) { const L = Gd.get((x + 512) * 1048576 + (y + 512) * 1024 + (z + 512)); if (L) for (const q of L) f(q); } };
  const P0 = [], NS0 = [], T0 = [], A0 = [];
  for (let t = 0; t < NT; t++) { const th = t / NT * 2 * Math.PI, r = Rr[t * NS + (NS >> 1)]; P0.push(C.clone().addScaledVector(a, Math.cos(th) * r).addScaledVector(e, Math.sin(th) * r)); }
  for (let t = 0; t < NT; t++) { const p = P0[t], n0 = new THREE.Vector3(); near(p, .03, q => { const b = q * ST, w = .03 - Math.hypot(SP[b] - p.x, SP[b + 1] - p.y, SP[b + 2] - p.z); if (w > 0) n0.x += SP[b + 4] * w, n0.y += SP[b + 5] * w, n0.z += SP[b + 6] * w; });
    if (n0.lengthSq() < 1e-12) n0.copy(p).sub(C); NS0.push(n0.normalize()); T0.push(P0[(t + 1) % NT].clone().sub(P0[(t + NT - 1) % NT]).normalize()); }
  // the surface's normal smoothed round the loop (it is read off a few triangles), then the width across it
  for (let it = 0; it < 4; it++) { const pn = NS0.map(v => v.clone()); for (let t = 0; t < NT; t++) NS0[t].copy(pn[(t + NT - 1) % NT]).add(pn[t]).add(pn[t]).add(pn[(t + 1) % NT]).normalize(); }
  for (let t = 0; t < NT; t++) { const A = NS0[t].clone().cross(T0[t]).normalize(); if (A.dot(N) < 0) A.negate(); A0.push(A); NS0[t] = T0[t].clone().cross(A).normalize().multiplyScalar(NS0[t].dot(T0[t].clone().cross(A)) < 0 ? -1 : 1); }
  // the width round the loop: the sash's 9 cm all round; the wrap's by how high the point sits between the hip and the shoulder
  const ss = (a, b, x) => { const f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }, NS2 = wrap ? 25 : NS, Wt = new Float32Array(NT).fill(W);
  if (wrap) { for (let t = 0; t < NT; t++) { const hf = (P0[t].y - H.y) / (S.y - H.y); Wt[t] = .13 + .17 * ss(.02, .38, hf) - .13 * ss(.72, .98, hf); }
    for (let it = 0; it < 8; it++) { const p = Wt.slice(); for (let t = 0; t < NT; t++) Wt[t] = (p[(t + NT - 1) % NT] + 2 * p[t] + p[(t + 1) % NT]) / 4; } }
  const sOf2 = (t, k) => (k / (NS2 - 1) - .5) * Wt[t];
  // the wrap looks 11 cm under each row, not 5: over hair down the back its loop's middle line stands well out, and a row at its edge
  // must still find the tunic under it
  const RH = new Float32Array(NT * NS2), need = new Float32Array(NT * NS2).fill(-9), rho = .012, Q = new THREE.Vector3(), look = wrap ? .12 : .06;
  for (let t = 0; t < NT; t++) for (let k = 0; k < NS2; k++) { Q.copy(P0[t]).addScaledVector(A0[t], sOf2(t, k)); const Nn = NS0[t]; let h = -9;
    near(Q, look, q => { const b = q * ST, dx = SP[b] - Q.x, dy = SP[b + 1] - Q.y, dz = SP[b + 2] - Q.z, along = dx * Nn.x + dy * Nn.y + dz * Nn.z; if (along < -look + .01) return;
      const perp = Math.hypot(dx - Nn.x * along, dy - Nn.y * along, dz - Nn.z * along); if (perp < rho) h = Math.max(h, along + SP[b + 3]); });
    need[t * NS2 + k] = h > -8 ? h + clr : -9; RH[t * NS2 + k] = h > -8 ? Math.max(-.02, h + clr) : 0; }
  // smoothed round the loop and across, never in past what it must clear
  for (let it = 0; it < 6; it++) { const p = RH.slice(); for (let t = 0; t < NT; t++) for (let k = 0; k < NS2; k++) { const o = t * NS2 + k, l = ((t + NT - 1) % NT) * NS2 + k, r = ((t + 1) % NT) * NS2 + k, acr = (p[t * NS2 + Math.max(0, k - 1)] + p[t * NS2 + Math.min(NS2 - 1, k + 1)]) / 2;
    RH[o] = Math.max(need[o], (p[l] + 2 * p[o] + p[r]) / 4 * .7 + acr * .3); } }
  // the wrap's folds: five along its length, a rise of up to 9 mm where it is gathered and 5 mm where it spreads, nothing at its edges
  const NF = 5, fold = (tt, s) => { if (!wrap) return 0; const u = s / Wt[tt] + .5; return (.004 + .003 * (1 - ss(.17, .28, Wt[tt]))) * (.5 - .5 * Math.cos(2 * Math.PI * NF * u)); };
  const vert = (t, s) => { const tt = ((t % NT) + NT) % NT, kf = Math.max(0, Math.min(NS2 - 1, (s / Wt[tt] + .5) * (NS2 - 1))), k0 = Math.min(NS2 - 2, Math.floor(kf)), f = kf - k0, h = RH[tt * NS2 + k0] * (1 - f) + RH[tt * NS2 + k0 + 1] * f + fold(tt, s);
    return P0[tt].clone().addScaledVector(A0[tt], s).addScaledVector(NS0[tt], h); };
  // three strips across: a border, the field, a border
  const pos = [], col = [], idx = [], field = sRGB(...(wrap ? D.shoulderWrap : D.sash)), edge = sRGB(...(wrap ? D.shoulderWrap : D.sashBorder || [.86, .78, .6]));
  const strip = (s0, s1, c) => { const base = pos.length / 3; for (let t = 0; t <= NT; t++) for (const s of [s0, s1]) { const q = vert(t, s); pos.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); }
    for (let t = 0; t < NT; t++) { const i = base + t * 2; idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); } };
  // the print (Session 990, OG-056's block-printed sashes): down the middle of the field, a row of blocks in the border's colour,
  // two steps of the loop (2.5 cm) long with two between, each its own quads so its edges stay sharp
  const blocks = (s0, s1) => { for (let t = 0; t < NT; t++) { if (t % 4 > 1) continue; const base = pos.length / 3; for (const tt of [t, t + 1]) for (const s of [s0, s1]) { const q = vert(tt, s).addScaledVector(NS0[tt % NT], .0008); pos.push(q.x, q.y, q.z); col.push(edge.r, edge.g, edge.b); }
    idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3); } };
  // the wrap: one sheet of 40 columns across, each fold's crease shaded darker and its ridge lighter, and a rolled hem 1 cm in from either edge a shade darker
  const WN = [], sheet = () => { const NC = 40, base = pos.length / 3; for (let t = 0; t <= NT; t++) { const tt = t % NT; for (let c = 0; c <= NC; c++) { const u = c / NC, q = vert(t, (u - .5) * Wt[tt]); pos.push(q.x, q.y, q.z); WN.push(NS0[tt]);
      const ridge = .5 - .5 * Math.cos(2 * Math.PI * NF * u), hem = (u * Wt[tt] < .01 || (1 - u) * Wt[tt] < .01) ? .78 : 1, k = (.74 + .36 * ridge) * hem; col.push(field.r * k, field.g * k, field.b * k); } }
    // wound so its faces look out along the surface's normal (the material's shading reads the face's own normal)
    const i0 = base + (NT >> 1) * (NC + 1) + (NC >> 1), V = k => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]), fn = V(i0 + 1).sub(V(i0)).cross(V(i0 + NC + 1).sub(V(i0))), out = fn.dot(WN[i0 - base]) > 0;
    for (let t = 0; t < NT; t++) for (let c = 0; c < NC; c++) { const i = base + t * (NC + 1) + c, j = i + NC + 1; if (out) idx.push(i, i + 1, j, j, i + 1, j + 1); else idx.push(i, j, i + 1, i + 1, j, j + 1); } };
  const bw = .014, mw = .011; if (wrap) sheet(); else { strip(-W / 2, -W / 2 + bw, edge); strip(-W / 2 + bw, W / 2 - bw, field); strip(W / 2 - bw, W / 2, edge); if (D.sashPrint !== false) blocks(-mw, mw); }
  const bandTris = idx.length / 3;
  // the knot and its two hanging ends (Session 996, OG-056's sashes knotted at the hip): the knot sits on the band where it turns,
  // a little to the front of the hip's side, and the two ends hang straight down from under it, pushed out only where what they
  // hang over (the thigh, the tunic's skirt, a long skirt) stands further out than the line above. They read everything the
  // band does, the thigh below the hip included, which the loop leaves out
  // under a sash belt (Session 1019) there is no knot: one end comes out from under the belt's lower edge in front of the hip, where
  // the band goes in under it, and hangs 26 cm (Session 1010 had left the knot off and the band over the belt)
  let knot = null; if (!wrap && D.sashKnot !== false) {
    const gridAll = new Map(); for (let q = 0; q < NP; q++) { const b = q * ST, k = key(SP[b], SP[b + 1], SP[b + 2]); let L = gridAll.get(k); if (!L) gridAll.set(k, L = []); L.push(q); }
    // the turn: the loop's lowest point, then 15 cm round it toward the front
    let tl = 0; for (let t = 1; t < NT; t++) if (P0[t].y < P0[tl].y) tl = t; const dir = P0[(tl + 3) % NT].z > P0[(tl + NT - 3) % NT].z ? 1 : -1;
    let tk = tl, run = 0; while (run < .15) { const nx = (tk + dir + NT) % NT; run += P0[tk].distanceTo(P0[nx]); tk = nx; }
    // tucked: from the turn toward the front until the band is 2.5 cm up under the sash belt's lower edge
    let bandLo = 0; if (tuck) { let nb = 0; for (const v of new Set(PACK.R.sashBelt)) if (R0[v * 3 + 1] > .083 && R0[v * 3 + 1] < .09) { bandLo += PP[v * 3 + 1]; nb++; } bandLo /= nb || 1;
      tk = tl; for (let i = 0; i < NT / 4 && P0[tk].y < bandLo + .025; i++) tk = (tk + dir + NT) % NT; }
    const Pk = vert(tk, 0), On = NS0[tk].clone(), O = On.clone().setY(0).normalize(), X = new THREE.Vector3(0, 1, 0).cross(O).normalize(), At = A0[tk], Tt = T0[tk];
    // the band's own points near the knot, which the ends come out from under and hang over
    const BP = []; for (let i = 0; i < pos.length; i += 3) if (Math.hypot(pos[i] - Pk.x, pos[i + 1] - Pk.y, pos[i + 2] - Pk.z) < .14) BP.push(pos[i], pos[i + 1], pos[i + 2]);
    // the knot: a lump 8 cm across the band, 6.8 along it and 4.4 deep, its inner face on the band, bound round its middle in the border's colour
    const kr = tuck ? [.001, .001, .001] : [.04, .034, .022], kc = Pk.clone().addScaledVector(On, kr[2] + .003), KS = 14, KR = tuck ? -1 : 10, kb = pos.length / 3;
    for (let i = 0; i <= KR; i++) { const ph = i / KR * Math.PI; for (let j = 0; j <= KS; j++) { const th = j / KS * 2 * Math.PI, lx = Math.sin(ph) * Math.cos(th), ly = Math.cos(ph), lz = Math.sin(ph) * Math.sin(th);
      const lump = 1 + .14 * Math.sin(3 * th + 1.3) * Math.sin(ph) + .08 * Math.cos(2 * ph), q2 = kc.clone().addScaledVector(At, lx * kr[0] * lump).addScaledVector(Tt, ly * kr[1] * lump).addScaledVector(On, lz * kr[2] * lump);
      pos.push(q2.x, q2.y, q2.z); const c = Math.abs(ly) < .22 ? edge : field; col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < KR; i++) for (let j = 0; j < KS; j++) { const a0 = kb + i * (KS + 1) + j, b0 = a0 + KS + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    // an end: rows 1.5 cm apart down from under the knot (each clear of what is under it there and half a row up), five lines across; each line's offset out along O never comes back in
    const need = (Q, extra) => { let h = -9; near(Q, .05, q => { const b = q * ST, dx = SP[b] - Q.x, dy = SP[b + 1] - Q.y, dz = SP[b + 2] - Q.z, along = dx * O.x + dy * O.y + dz * O.z; if (along < -.06) return;
      if (Math.hypot(dx - O.x * along, dy - O.y * along, dz - O.z * along) < .012) h = Math.max(h, along + SP[b + 3]); }, gridAll);
      for (let i = 0; i < BP.length; i += 3) { const dx = BP[i] - Q.x, dy = BP[i + 1] - Q.y, dz = BP[i + 2] - Q.z, along = dx * O.x + dy * O.y + dz * O.z; if (Math.hypot(dx - O.x * along, dy - O.y * along, dz - O.z * along) < .014) h = Math.max(h, along + .002 - clr); }
      return h > -8 ? h + clr + extra : -9; };
    const ends = [], step = .015, NK = 5;
    const end = (len, s0, splay, w0, w1, h0, under) => { const nr = Math.round(len / step), H2 = [];
      for (let j = 0; j <= nr; j++) { const f = j / nr, w = w0 + (w1 - w0) * Math.min(1, f * 3), cs = s0 + splay * f, row = [];
        for (let k = 0; k < NK; k++) { const s = cs + (k / (NK - 1) - .5) * w, Q = Pk.clone().addScaledVector(X, s).add(new THREE.Vector3(0, -.012 - j * step, 0));
          let h = Math.max(j ? H2[j - 1].h[k] : h0, need(Q, 0), j ? need(Q.clone().add(new THREE.Vector3(0, step / 2, 0)), 0) : -9); if (under) h = Math.max(h, under(j, s) + .006); row.push(h); }
        H2.push({ cs, w, h: row }); }
      // smoothed across each row, never in past the line above or what it hangs over
      const at = (j, s) => { const r = H2[Math.max(0, Math.min(nr, j))], kf = (Math.max(-1, Math.min(1, (s - r.cs) / (r.w / 2))) + 1) / 2 * (NK - 1), k0 = Math.min(NK - 2, Math.floor(kf)), f = kf - k0; return r.h[k0] * (1 - f) + r.h[k0 + 1] * f; };
      const P = (j, u) => { const r = H2[j], s = r.cs + u * r.w / 2; return Pk.clone().addScaledVector(X, s).add(new THREE.Vector3(0, -.012 - j * step, 0)).addScaledVector(O, at(j, s)); };
      const band = (u0, u1, c, j0 = 0, j1 = nr) => { const base = pos.length / 3; for (let j = j0; j <= j1; j++) for (const u of [u0, u1]) { const q2 = P(j, u); pos.push(q2.x, q2.y, q2.z); col.push(c.r, c.g, c.b); }
        for (let j = 0; j < j1 - j0; j++) { const i = base + j * 2; idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); } };
      const bu = bw / ((w0 + w1) / 2) * 2; band(-1, -1 + bu, edge); band(-1 + bu, 1 - bu, field, 0, nr - 1); band(-1 + bu, 1 - bu, edge, nr - 1, nr); band(1 - bu, 1, edge);
      const e = { nr, H2, at, P, len }; ends.push(e); return e; };
    // the longer end behind, the shorter over it, 3 cm apart at the knot and parting as they fall
    // (the longer drifts in toward the body's middle and the shorter barely out, so neither swings into the hand hanging at the side)
    const m = Math.sign((cx - Pk.x) * X.x + (cz - Pk.z) * X.z) || 1, e1 = tuck ? end(.26, 0, m * .012, .05, .07, .003) : end(.32, m * .008, m * .022, .05, .072, .004);
    if (!tuck) end(.25, -m * .016, -m * .006, .046, .066, .01, (j, s) => { const r = e1.H2[Math.min(e1.nr, j)]; return Math.abs(s - r.cs) < r.w / 2 + .02 ? e1.at(j, s) : -9; });
    knot = { kc, kr, At, Tt, On, O, ends, tuck };
  }
  // tucked: in a radial map of the sash belt round the waist's middle (its points pushed out level from there, in 72 directions and
  // 1 cm bands, the nearest in each), every point of the sash within the belt's height is drawn in to 1.5 mm inside it, easing off
  // over 4 cm past its top and bottom edges
  let tuckPulled = 0; if (tuck && CPb.length) { let bx = 0, bz = 0, yb0 = 9, yb1 = -9; const nb = CPb.length / 2; for (let i = 0; i < CPb.length; i += 2) { bx += CPb[i][0] / nb; bz += CPb[i][2] / nb; }
    const NAb = 72, BP3 = []; for (let i = 0; i < CPb.length; i += 2) { const [x, y, z] = CPb[i], r = Math.hypot(x - bx, z - bz), f = (r + CPb[i + 1]) / r; BP3.push(bx + (x - bx) * f, y, bz + (z - bz) * f); yb0 = Math.min(yb0, y); yb1 = Math.max(yb1, y); }
    const NYb = Math.ceil((yb1 - yb0) / .01) + 1, BR = new Float32Array(NAb * NYb).fill(9), ab = (x, z) => ((Math.round(Math.atan2(x - bx, z - bz) / (2 * Math.PI) * NAb) % NAb) + NAb) % NAb, ybn = y => Math.max(0, Math.min(NYb - 1, Math.floor((y - yb0) / .01)));
    for (let i = 0; i < BP3.length; i += 3) { const k = ybn(BP3[i + 1]) * NAb + ab(BP3[i], BP3[i + 2]); BR[k] = Math.min(BR[k], Math.hypot(BP3[i] - bx, BP3[i + 2] - bz)); }
    const lim = (x, y, z) => { let m = 9; const a0 = ab(x, z), b0 = ybn(y); for (let da = -2; da <= 2; da++) for (let db = -1; db <= 1; db++) { const bb = b0 + db; if (bb >= 0 && bb < NYb) m = Math.min(m, BR[bb * NAb + (a0 + da + NAb) % NAb]); } return m; };
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], out = y < yb0 ? yb0 - y : y > yb1 ? y - yb1 : 0; if (out >= .04) continue; const L = lim(x, Math.max(yb0, Math.min(yb1, y)), z); if (L > 8) continue;
      const r = Math.hypot(x - bx, z - bz), want = L - .0015; if (r <= want) continue; const e = 1 - out / .04, nr = r + (want - r) * e * e * (3 - 2 * e), f = nr / r; pos[i] = bx + (x - bx) * f; pos[i + 2] = bz + (z - bz) * f; tuckPulled++; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = clothMat(new THREE.Color(1, 1, 1), 'wool', { side: THREE.DoubleSide, scale: 30 }); m.vertexColors = true; const mesh = new THREE.Mesh(g, m); mesh.name = wrap ? 'shoulderWrap' : 'sash'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  // nothing it lies over comes out through it: at four times the band's own points (half steps round and across), every point
  // within 1 cm of the line out from it along the surface's normal, and within 5 cm of it, lies 3 mm or more under the band
  let tested = 0, out = 0, worst = -1; const seen = new Uint8Array(NP);
  for (let t2 = 0; t2 < NT * 2; t2++) for (let k2 = 0; k2 <= 2 * (NS2 - 1); k2++) { const t = t2 / 2, t0 = Math.floor(t), s = (k2 / (2 * (NS2 - 1)) - .5) * Wt[t0 % NT] * .98, V = t === t0 ? vert(t0, s) : vert(t0, s).add(vert(t0 + 1, s)).multiplyScalar(.5), Nn = NS0[t0 % NT];
    near(V, .05, q => { const b = q * ST, dx = SP[b] - V.x, dy = SP[b + 1] - V.y, dz = SP[b + 2] - V.z, along = dx * Nn.x + dy * Nn.y + dz * Nn.z; if (along < -.05) return;
      if (Math.hypot(dx - Nn.x * along, dy - Nn.y * along, dz - Nn.z * along) > .01) return; const gap = along + SP[b + 3]; if (!seen[q]) { seen[q] = 1; tested++; } worst = Math.max(worst, gap); if (gap > -.003 && seen[q] === 1) { seen[q] = 2; out++; } }); }
  // the arms are not under it, but must not pass through it either: a point of an arm within 1.2 cm of the line out from the band
  // and from 4 cm under it to 6 mm over it is through (makePerson lifts the arm at the hip until none is)
  // the wrap (Session 1048) is also tested against the neck above what it reads: a point of it within
  // 1.2 cm of the line and from 4 cm under to 6 mm over is through. The arm on the shoulder's side is counted apart (armUp): lifting
  // the hip's arm cannot clear it. Where the wrap's edge bridges the armpit it stands up to 4 cm off that arm, which is under it, not
  // through it: there only a point within 2.5 cm under it is counted
  const arm = []; for (const v of PACK.G['body']) if ((Math.abs(R0[v * 3]) > .25 && !capOf(v) || (wrap && PP[v * 3 + 1] > nY + .03)) && !arm.includes(v)) arm.push(v); let armIn = 0, armUp = 0, neckIn = 0; const inArm = new Uint8Array(n);
  for (let t2 = 0; t2 < NT * 2; t2++) for (let k2 = 0; k2 <= 2 * (NS2 - 1); k2++) { const t = t2 / 2, t0 = Math.floor(t), s = (k2 / (2 * (NS2 - 1)) - .5) * Wt[t0 % NT], V = t === t0 ? vert(t0, s) : vert(t0, s).add(vert(t0 + 1, s)).multiplyScalar(.5), Nn = NS0[t0 % NT];
    for (const v of arm) { const dx = PP[v * 3] - V.x, dy = PP[v * 3 + 1] - V.y, dz = PP[v * 3 + 2] - V.z; if (Math.abs(dx) > .05 || Math.abs(dy) > .05 || Math.abs(dz) > .05) continue; const along = dx * Nn.x + dy * Nn.y + dz * Nn.z;
      if (along < -.04 || along > .006 || Math.hypot(dx - Nn.x * along, dy - Nn.y * along, dz - Nn.z * along) > .012) continue; if (!inArm[v]) { inArm[v] = 1; if (Math.abs(R0[v * 3]) <= .25) neckIn++; else if (Math.sign(R0[v * 3]) === side) { if (along > -.025) armUp++; else inArm[v] = 0; } else armIn++; } } }
  // the knot and the ends (Session 996): nothing comes out through the knot (a point of what it lies over, pushed out by its own
  // stand-off, inside the lump), nor through an end (as the band is read, along O at every half row and half line across), and no
  // point of an arm is in the knot or within 1.2 cm of an end's line and from 4 cm under it to 6 mm over it
  let kn = null; if (knot) { const { kc, kr, At, Tt, On, O, ends } = knot, inK = (x, y, z, pad) => { const dx = x - kc.x, dy = y - kc.y, dz = z - kc.z;
      return ((dx * At.x + dy * At.y + dz * At.z) / (kr[0] * .88 + pad)) ** 2 + ((dx * Tt.x + dy * Tt.y + dz * Tt.z) / (kr[1] * .88 + pad)) ** 2 + ((dx * On.x + dy * On.y + dz * On.z) / (kr[2] * .88 + pad)) ** 2 < 1; };
    let knotOut = 0, endTested = 0, endOut = 0, endWorst = -1, endArm = 0, lowest = 9, spread = 0; const sn2 = new Uint8Array(NP), an2 = new Uint8Array(n);
    for (let q = 0; q < NP; q++) { const b = q * ST; if (inK(SP[b] + SP[b + 4] * SP[b + 3], SP[b + 1] + SP[b + 5] * SP[b + 3], SP[b + 2] + SP[b + 6] * SP[b + 3], 0)) knotOut++; }
    for (const v of arm) if (inK(PP[v * 3], PP[v * 3 + 1], PP[v * 3 + 2], .004) && !an2[v]) { an2[v] = 1; endArm++; }
    for (const e of ends) for (let j2 = 0; j2 <= 2 * e.nr; j2++) for (let u2 = -4; u2 <= 4; u2++) { const j = j2 >> 1, V = j2 & 1 ? e.P(j, u2 / 4).add(e.P(j + 1, u2 / 4)).multiplyScalar(.5) : e.P(j, u2 / 4); lowest = Math.min(lowest, V.y);
      for (let q = 0; q < NP; q++) { const b = q * ST, dx = SP[b] - V.x, dy = SP[b + 1] - V.y, dz = SP[b + 2] - V.z; if (Math.abs(dx) > .05 || Math.abs(dy) > .05 || Math.abs(dz) > .05) continue; const along = dx * O.x + dy * O.y + dz * O.z; if (along < -.05) continue;
        if (Math.hypot(dx - O.x * along, dy - O.y * along, dz - O.z * along) > .01) continue; const gap = along + SP[b + 3]; if (!sn2[q]) { sn2[q] = 1; endTested++; } endWorst = Math.max(endWorst, gap); if (gap > -.003 && sn2[q] === 1) { sn2[q] = 2; endOut++; } }
      for (const v of arm) { const dx = PP[v * 3] - V.x, dy = PP[v * 3 + 1] - V.y, dz = PP[v * 3 + 2] - V.z; if (Math.abs(dx) > .05 || Math.abs(dy) > .05 || Math.abs(dz) > .05) continue; const along = dx * O.x + dy * O.y + dz * O.z;
        if (along < -.04 || along > .006 || Math.hypot(dx - O.x * along, dy - O.y * along, dz - O.z * along) > .012) continue; if (!an2[v]) { an2[v] = 1; endArm++; } } }
    if (ends[1]) { const a = ends[0].P(ends[0].nr, 0), b = ends[1].P(ends[1].nr, 0); spread = Math.hypot(a.x - b.x, a.z - b.z); }
    kn = { knotOut, endTested, endOut, endWorst: +endWorst.toFixed(4), endArm, ends: ends.map(e => e.len), drop: +(kc.y - lowest).toFixed(3), spread: +spread.toFixed(3), knotY: +kc.y.toFixed(3), beltY: +yBelt.toFixed(3), tucked: knot.tuck }; }
  // the loop's length, and how high the shoulder's crossing sits over the hip's
  let len = 0; for (let t = 0; t < NT; t++) len += vert(t, 0).distanceTo(vert(t + 1, 0));
    // hair under the wrap (Session 1048), which is not read (a braid's rope hanging off the back drove the band in at the hip, and loose
  // hair made it follow every lock): a triangle of the hair's cards, a tail, a braid's locks, its ties and brush, with a corner under the wrap's sheet (within 1.5 cm of a point of it across,
  // and less than 4 mm out from it along its normal) is taken out of the hair, so the hair goes in under the wrap and comes out below
  // it, and a lock standing out over the wrap stays over it. The cards' triangles are read posed, and the cut is made on their index,
  // once, by makePerson, on the wrap it keeps (cutHair)
  const cutHair = () => { let hairUnder = 0; if (wrap && o.meshes) { const wg = new Map(); for (let i = 0; i < pos.length / 3; i++) { const k = key(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); let L = wg.get(k); if (!L) wg.set(k, L = []); L.push(i); }
    for (const m of o.meshes) if (/^(hair|tail|braid\d|tie|brush)$/.test(m.name)) { const X = posedOf(m), ix = m.geometry.index.array, under = new Uint8Array(X.length / 3), P3 = new THREE.Vector3();
      for (let v = 0; v < under.length; v++) { if (X[v * 3 + 1] > nY) continue; P3.set(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); let best = 9, bi = -1;
        near(P3, .02, i => { const dd = Math.hypot(pos[i * 3] - P3.x, pos[i * 3 + 1] - P3.y, pos[i * 3 + 2] - P3.z); if (dd < best) { best = dd; bi = i; } }, wg);
        if (bi < 0) continue; const Nw = WN[bi], dx = P3.x - pos[bi * 3], dy = P3.y - pos[bi * 3 + 1], dz = P3.z - pos[bi * 3 + 2], along = dx * Nw.x + dy * Nw.y + dz * Nw.z;
        if (along < .004 && Math.hypot(dx - Nw.x * along, dy - Nw.y * along, dz - Nw.z * along) < .015) under[v] = 1; }
      const keep = []; for (let t = 0; t < ix.length; t += 3) { if (under[ix[t]] || under[ix[t + 1]] || under[ix[t + 2]]) { hairUnder++; continue; } keep.push(ix[t], ix[t + 1], ix[t + 2]); }
      if (hairUnder) m.geometry.setIndex(keep); } } return hairUnder; };
  let wMin = 9, wMax = 0; for (const w of Wt) { wMin = Math.min(wMin, w); wMax = Math.max(wMax, w); }
  return { mesh, cutHair, stats: { width: W, wMin: +wMin.toFixed(3), wMax: +wMax.toFixed(3), wTop: +Wt[P0.reduce((b, p, t) => p.y > P0[b].y ? t : b, 0)].toFixed(3), length: +len.toFixed(3), drop: +(S.y - H.y).toFixed(3), side: side > 0 ? 'L' : 'R', tris: idx.length / 3, bandTris, read: pts, empty, tested, out, worst: +worst.toFixed(4), armIn, armUp, neckIn, knot: kn, tuckPulled } };
}

// ── the hood up (Session 823, Michael's note on #274: "the hood is semi-transparent") ──
// Session 805 set the head's own points out onto a ball: the face hole ran back to the ears, so the sides of the head
// showed through it, the ear's folds came out as a red lump, and the ball stopped at the skull, the nape bare under it.
// Now the hood is a cowl of its own: a dome round the head, the ears and the tucked hair, which falls to a hem lying on
// the shoulders over the cloak. The face is cut out of it in front only, from the brow to the throat, edged with a
// rolled hem, and its inside is shaded darker, so it reads as cloth with a thickness. It is skinned to the nearest
// points of the body (the head's above, the neck's and shoulders' below), so it turns with the head.
// o.clr: the hem's clearance over the shoulders, in place of the cloak's (Session 1152, the coat's hood over its fur collar); o.fur: a fur
// ruff round the face's opening, seven shells off the hood's own front, in that colour
// the nearest of a list of points (indices into P) to a place: the first of the nearest in the list's order, as a search over all of
// it finds, but in a grid of 2 cm cells searched ring by ring out from the place's own (Session 1294: a raised hood's 3,700 points each
// searched the body's 6,000 above the chest, 130 ms a hood)
function nearestIn(P, cand, h = .02) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const k of cand) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[k * 3 + a]); hi[a] = Math.max(hi[a], P[k * 3 + a]); }
  const nx = Math.floor((hi[0] - lo[0]) / h) + 1, ny = Math.floor((hi[1] - lo[1]) / h) + 1, nz = Math.floor((hi[2] - lo[2]) / h) + 1;
  const cl = (a, q, m) => Math.max(0, Math.min(m - 1, Math.floor((q - lo[a]) / h)));
  // the cells as one sorted list (Session 1328: a Map of arrays, and a whole cube read at each ring for its shell, was 46 ms of a 95 ms hood):
  // start[c] to start[c + 1] in ord, each cell's list in the candidates' order, as the Map's were
  const nc = nx * ny * nz, cellOf = new Int32Array(cand.length), start = new Int32Array(nc + 1), ord = new Int32Array(cand.length);
  cand.forEach((k, o) => { const c = cl(0, P[k * 3], nx) + nx * (cl(1, P[k * 3 + 1], ny) + ny * cl(2, P[k * 3 + 2], nz)); cellOf[o] = c; start[c + 1]++; });
  for (let c = 0; c < nc; c++) start[c + 1] += start[c]; { const fill = start.slice(0, nc); for (let o = 0; o < cand.length; o++) ord[fill[cellOf[o]]++] = o; }
  const R = Math.max(nx, ny, nz);
  return v => { const ci = cl(0, v.x, nx), cj = cl(1, v.y, ny), ck = cl(2, v.z, nz); let best = -1, bo = -1, bd = 1e9;
    const cell = c => { for (let s = start[c], e = start[c + 1]; s < e; s++) { const o = ord[s], k = cand[o], d = (P[k * 3] - v.x) ** 2 + (P[k * 3 + 1] - v.y) ** 2 + (P[k * 3 + 2] - v.z) ** 2; if (d < bd || d === bd && o < bo) { bd = d; bo = o; best = k; } } };
    for (let r = 0; r <= R; r++) {
      const i0 = Math.max(0, ci - r), i1 = Math.min(nx - 1, ci + r), j0 = Math.max(0, cj - r), j1 = Math.min(ny - 1, cj + r), l0 = Math.max(0, ck - r), l1 = Math.min(nz - 1, ck + r);
      // only the ring's shell: the cells r from the place's own on some axis
      for (let l = l0; l <= l1; l++) { const fl = Math.abs(l - ck) === r; for (let j = j0; j <= j1; j++) { const row = nx * (j + ny * l);
        if (fl || Math.abs(j - cj) === r) for (let i = i0; i <= i1; i++) cell(i + row); else { if (ci - r >= 0) cell(ci - r + row); if (r && ci + r < nx) cell(ci + r + row); } } }
      // stop when nothing outside the cells read can be nearer: the place's distance to the block's nearest face, where the block has not
      // reached the grid's edge (at least r cells, the old bound)
      if (best >= 0) { let m = 1e9; const q = [v.x, v.y, v.z], c0 = [i0, j0, l0], c1 = [i1, j1, l1], n = [nx, ny, nz];
        for (let a = 0; a < 3; a++) { if (c0[a] > 0) m = Math.min(m, q[a] - (lo[a] + c0[a] * h)); if (c1[a] < n[a] - 1) m = Math.min(m, lo[a] + (c1[a] + 1) * h - q[a]); }
        if (bd < m * m) break; } }
    return best; };
}
function buildHoodUp(P, G, meshes, o = {}) {
  const R0 = PACK.rest, body = PACK.G['body'], D = G.dress, pt = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const box = f => { const b = new THREE.Box3(); for (const i of bodyV()) if (f(R0[i * 3], R0[i * 3 + 1], R0[i * 3 + 2])) b.expandByPoint(pt(i)); return b; };
  const head = box((x, y) => y > .66), brow = box((x, y, z) => z > .1 && y > .74 && y < .76), chin = box((x, y, z) => z > .08 && y < .66 && y > .6 && Math.abs(x) < .02);
  const neck = box((x, y) => y > .58 && y < .62 && Math.abs(x) < .08), sh = box((x, y) => Math.abs(x) > .14 && Math.abs(x) < .19 && y > .4 && y < .62);
  const c = head.getCenter(new THREE.Vector3()), hs = head.getSize(new THREE.Vector3()).multiplyScalar(.5), cn = neck.getCenter(new THREE.Vector3());
  // the dome's radii: round the ears at the sides, over the hair on top and behind, open in front of the face
  let rx = hs.x + .028, ryT = hs.y + .03, rzB = c.z - head.min.z + .04, rzF = hs.z * .85, ryB = c.y - chin.min.y;
  // and round the hair, wherever it is not in the face's opening
  const hairM = meshes.filter(m => m.name === 'hair' || m.name === 'scalp');
  const yTop = brow.max.y + .022, yChin = chin.min.y - .012, ox = brow.max.x + .02, yM = (yTop + yChin) / 2, hy = (yTop - yChin) / 2;
  // where the face is open: an oval from the brow to under the chin, and a slot below it to the throat
  const openS = q => { const u = Math.abs(q.x - c.x), y = q.y, sO = ((u / ox) ** 2.6 + (Math.abs(y - yM) / hy) ** 2.6) ** (1 / 2.6); return y < yM ? Math.min(sO, u / (ox * .5)) : sO; };
  { let k = 1; const v = new THREE.Vector3(); for (const m of hairM) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (v.z > c.z && openS(v) < 1.15) continue; v.sub(c); if (v.y < -ryB * .6) continue; k = Math.max(k, Math.hypot(v.x / rx, v.y / (v.y > 0 ? ryT : ryB), v.z / (v.z > 0 ? rzF : rzB)) + .02); } }
    k = Math.min(k, 1.35); rx *= k; ryT *= k; rzB *= k; }
  // in front, over the brow and round the cheeks, the dome comes forward until the head's points that are not in the opening are inside it, 8 mm clear
  for (const i of bodyV()) { if (R0[i * 3 + 1] < .6) continue; const q = pt(i), d = q.clone().sub(c); if (d.z <= 0 || d.y < -ryB * .5 || openS(q) < 1) continue;
    const rest = 1 - (d.x / rx) ** 2 - (d.y / (d.y > 0 ? ryT : ryB)) ** 2; rzF = Math.max(rzF, rest > .05 ? (d.z + .008) / Math.sqrt(rest) : rzF); }
  // and what is still outside (a point at the side of the brow, the scalp's edge) widens the dome all round
  { let k = 1; const v = new THREE.Vector3(), fit = q => { if (q.z > c.z && openS(q) < 1) return; const d = q.clone().sub(c); if (d.y < -ryB * .5) return; k = Math.max(k, Math.hypot(d.x / rx, d.y / (d.y > 0 ? ryT : ryB), d.z / (d.z > 0 ? rzF : rzB)) * 1.01); };
    for (const i of bodyV()) if (R0[i * 3 + 1] > .6) fit(pt(i)); for (const m of hairM) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) fit(v.fromBufferAttribute(a, i)); }
    rx *= k; ryT *= k; rzF *= k; rzB *= k; }
  // the hem lies on the shoulders and the upper back: at each angle round the neck, the body's height there, and clear of the cloak
  const J = 56, I = 64, th0 = 2.05, pos = [], base = [], uv = [], idx = [];
  const hx = (sh.max.x - cn.x) * .82, hzB = cn.z - sh.min.z + .01, hzF = sh.max.z - cn.z, clr = o.clr ?? (D.mantle ? .095 : .04);
  // (the body's points between those heights listed once, Session 1328: each of the hem's 56 columns read all of them)
  const band = bodyV().filter(i => R0[i * 3 + 1] >= .3 && R0[i * 3 + 1] <= .62);
  const yAt = (x, z) => { let y = -1e9; for (const i of band) if ((P[i * 3] - x) ** 2 + (P[i * 3 + 2] - z) ** 2 < .022 ** 2) y = Math.max(y, P[i * 3 + 1]); return y; };
  const yHem0 = sh.max.y + clr;
  // the grid: J columns round the head (0 = the front), I rows from the crown to the hem
  // a burnous's hood (Session 1236) comes to a point: the soft peak behind the crown drawn out 13 cm back and a little up, narrow
  const PK = burnousOn(D) ? { a: .13, n: 18, y: .3 } : { a: .025, n: 3, y: .6 };
  const dome = (ph, th) => { const sx = Math.sin(th) * Math.sin(ph), sy = Math.cos(th), sz = Math.sin(th) * Math.cos(ph), peak = PK.a * Math.max(0, -sz * .7 + sy * .7) ** PK.n;
    return new THREE.Vector3(c.x + sx * rx, c.y + sy * (sy > 0 ? ryT : ryB) + peak * PK.y, c.z + sz * (sz > 0 ? rzF : rzB) - peak); };
  const hemXZ = ph => [cn.x + Math.sin(ph) * hx, cn.z + Math.cos(ph) * (Math.cos(ph) > 0 ? hzF : hzB)];
  let hy0 = []; for (let j = 0; j < J; j++) { const [x, z] = hemXZ(j / J * Math.PI * 2), y = yAt(x, z); hy0.push(y > -1e8 ? Math.min(y + clr, yHem0) : yHem0); }
  for (let it = 0; it < 4; it++) hy0 = hy0.map((y, j) => (hy0[(j + J - 1) % J] + 2 * y + hy0[(j + 1) % J]) / 4);
  const hem = (ph, j) => { const [x, z] = hemXZ(ph); return new THREE.Vector3(x, hy0[j % J], z); };
  // behind, the hood leaves the dome sooner and falls down the nape, so it does not sit on the neck as a ball
  const at = (ph, v, j) => { const vd = .62, t0 = th0 - .5 * Math.max(0, -Math.cos(ph)) ** 1.5; if (v <= vd) return dome(ph, t0 * Math.sqrt(v / vd));
    const a = dome(ph, t0), b = hem(ph, j), t = (v - vd) / (1 - vd), L = a.distanceTo(b), Ta = dome(ph, t0 + .01).sub(a).normalize().multiplyScalar(L * .9), Tb = b.clone().sub(a);
    return a.clone().multiplyScalar(2 * t ** 3 - 3 * t * t + 1).addScaledVector(Ta, t ** 3 - 2 * t * t + t).addScaledVector(b, -2 * t ** 3 + 3 * t * t).addScaledVector(Tb, t ** 3 - t * t); };
  const front = (q, ph) => Math.cos(ph) > 0 && q.z > c.z;
  for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) { const ph = j / J * Math.PI * 2, q = at(ph, i / I, j); pos.push(q.x, q.y, q.z); base.push(front(q, ph) ? openS(q) : 9, 0, Math.cos(ph)); uv.push(j / J, i / I); }
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + J + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 3)); g.setAttribute('aTart', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the rolled hem round the face: where each row crosses the opening's edge, up the left cheek and down the right
  const left = [], right = []; for (let i = 0; i <= I; i++) { const row = []; for (let j = 0; j <= J; j++) { const k = (i * (J + 1) + j) * 3; row.push([base[k], new THREE.Vector3(pos[k], pos[k + 1], pos[k + 2])]); }
    for (let j = 0; j < J; j++) { const [s0, p0] = row[j], [s1, p1] = row[j + 1]; if ((s0 < 1) !== (s1 < 1) && Math.min(s0, s1) < 9 && Math.max(s0, s1) < 9) { const q = p0.clone().lerp(p1, (1 - s0) / (s1 - s0)); (q.x > c.x ? right : left).push(q); } } }
  const rimLine = [...left.reverse(), ...right].map(q => q.clone().add(new THREE.Vector3(c.x - q.x, 0, c.z - q.z).normalize().multiplyScalar(.004)));
  const sm = rimLine.map((q, k) => k && k < rimLine.length - 1 ? q.clone().add(rimLine[k - 1]).add(rimLine[k + 1]).multiplyScalar(1 / 3) : q);
  const rim = turnOut(tubeGeom(sm, sm.map(() => .0075), 8));
  // skin weights from the nearest point of the body
  const cand = bodyV().filter(i => R0[i * 3 + 1] > .4);
  const near = nearestIn(P, cand);
  const skin = geo => { const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(geo.attributes.position, i); const best = near(v);
      for (let q = 0; q < 4; q++) { si[i * 4 + q] = PACK.skinIndex[best * 4 + q]; sw[i * 4 + q] = PACK.skinWeight[best * 4 + q]; } }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return geo; };
  if (!rim.attributes.aBase) rim.setAttribute('aBase', rim.attributes.position);
  const col = sRGB(...D.cloak), hood = new THREE.SkinnedMesh(skin(g), clothMat(col, 'wool', { side: THREE.DoubleSide, scale: 26, inner: .42, hole: 'vB.z > 0. && vB.x < 1.', ...cloakPattern(D, [c.x, c.z], .11, true) })); hood.name = 'hoodUp';
  const hemM = new THREE.SkinnedMesh(skin(rim), clothMat(o.fur ? sRGB(...o.fur).multiplyScalar(.8) : col.clone().multiplyScalar(.9), 'wool', { scale: 26 })); hemM.name = 'hoodHem'; hemM.userData.axis = { line: sm, sides: 8 };
  // the burnous's tassel (Session 1236): from the hood's point a cord 3 cm long, a knot, and a tassel of 16 threads 6 cm long flaring to
  // 1.4 cm, in the stripe's colour (or the cloak's, darkened), hanging straight down; skinned with the hood, so it rides the head
  const tassel = []; let tip = null; if (burnousOn(D)) { tip = dome(Math.PI, Math.PI / 4);
    const tg = tasselGeom().translate(tip.x, tip.y, tip.z); tg.setAttribute('aBase', tg.attributes.position);
    const tm = new THREE.SkinnedMesh(skin(tg), clothMat(tasselColour(D), 'wool', { scale: 90 })); tm.name = 'tassel'; tassel.push(tm); }
  // the fur ruff (Session 1152, OG-109's fur-lined hooded coats): the hood's front, where it is within three tenths of its opening's size again of the
  // face, in seven shells 3.5 mm apart pushed out from the head's middle, cut at the opening's edge as the hood is and on a smooth line outside it, not the triangles' stairs; the hood's own
  // skinning, so the ruff moves with it
  // (Session 1165: a triangle wholly where the shells' shader discards, inside the opening at the front or past the outer line's furthest reach at
  // 1.23, is left out of them: 58% of the hood's front lay inside the opening, so each shell was drawing 1,691 triangles to show 676)
  const furM = []; let furTris = 0; if (o.fur) { const fi = [], bx = i => base[i * 3], bz = i => base[i * 3 + 2]; for (let t = 0; t < idx.length; t += 3) { const v = [idx[t], idx[t + 1], idx[t + 2]];
      if (v.every(i => bx(i) < 1.3) && !v.every(i => bz(i) > 0 && bx(i) < 1) && !v.every(i => bx(i) > 1.23)) fi.push(...v); }
    // the hood's own weights, skinned above on the same points (Session 1328: they were worked out again on a copy)
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    for (let s = 0; s < 7; s++) { const lay = .003 + s * .0035, pp = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const dx = pos[i] - c.x, dy = pos[i + 1] - c.y, dz = pos[i + 2] - c.z, L = Math.hypot(dx, dy, dz) || 1; pp[i] = pos[i] + dx / L * lay; pp[i + 1] = pos[i + 1] + dy / L * lay; pp[i + 2] = pos[i + 2] + dz / L * lay; }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); fg.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 3)); fg.setAttribute('skinIndex', si); fg.setAttribute('skinWeight', sw); fg.setIndex(fi); fg.computeVertexNormals();
      const fm = new THREE.SkinnedMesh(fg, shellMat(sRGB(...o.fur), s, 7, { sx: 260, sy: 70, solid: s === 0, hole: '(vB.z > 0. && vB.x < 1.) || vB.x > 1.2 + (nz(vB * vec3(90., 90., 90.)) - .5) * .06' })); fm.name = 'hoodFur' + s; furM.push(fm); furTris += fi.length / 3; } }
  // what would show through: any point of the head, the ears or the scalp's hair outside the dome, away from the face's opening (the checks'
  // numbers alone, not counted when makePerson's options say hoodStats: false, as the game's do; Session 1328)
  let tested = 0, poke = 0; if (o.stats !== false) { const v = new THREE.Vector3(), test = q => { if (q.y < c.y - ryB * .5) return; tested++; if (q.z > c.z && openS(q) < 1) return;
      const d = q.clone().sub(c); if (Math.hypot(d.x / rx, d.y / (d.y > 0 ? ryT : ryB), d.z / (d.z > 0 ? rzF : rzB)) >= 1) poke++; };
    for (const i of bodyV()) if (R0[i * 3 + 1] > .6) test(pt(i)); for (const m of hairM) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) test(v.fromBufferAttribute(a, i)); } }
  return { meshes: [hood, hemM, ...furM, ...tassel], stats: { tested, poke, furTris, tris: idx.length / 3 + rim.index.count / 3, rimPoints: sm.length, tip: tip && [+(tip.y - c.y).toFixed(3), +(c.z - tip.z).toFixed(3)], tassel: tassel.length ? tassel[0].geometry.index.count / 3 : 0, k: +(rx / (hs.x + .028)).toFixed(3), yHem: +yHem0.toFixed(3) } };
}

// ── the Aurennais' head-wrap (Session 994, L1; OG-044 and OG-056: head-wraps in saffron, red and teal, wound round) ──
// Cloth wound round the head over the tucked hair. Its crown is the kettle helm's fitted dome (headDome) with 1.6 cm of cloth in
// place of 1.2 of iron, and its edge runs across the forehead about 2 cm over the brows, over the tops of the ears and down at the nape,
// where it gathers the hair. Round its lower half lie five wound turns, each a roll of the cloth that runs higher at the front or at
// the back than the one under it, so they cross over the brow and at the nape as a wrap's turns do. The lowest turn, along the edge,
// takes the border's colour when there is one. Rigid, carried by the head bone as the helm is.
// The Gatelanders' headscarf (Session 1029, L1; OG-048's woman in a patterned headscarf, OG-059's headscarves on women) is the same
// cloth tied another way (D.scarf): a kerchief folded corner to corner, its fold across the head 3 cm behind the hairline so the front
// hair shows, over the tops of the ears and down to the nape, where its two corners are knotted over the third, which hangs down the
// back (buildWrapTail). One folded edge in place of the five turns, and the cloth block-printed with sprigs when D.scarfPrint is set
function buildWrap(P, G, heads, byName, hairPts = [], browTop = -9) {
  const R0 = PACK.rest, D = G.dress, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), V = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  let by = 0, bn = 0; for (const i of hv) if (Math.abs(R0[i * 3]) < .05 && R0[i * 3 + 2] > .08 && R0[i * 3 + 1] > .785 && R0[i * 3 + 1] < .8) { by += P[i * 3 + 1]; bn++; } by /= bn;
  const bb = new THREE.Box3(); for (const i of hv) if (R0[i * 3 + 1] > .755) bb.expandByPoint(V(i));
  const sc = !!D.scarf, c = bb.getCenter(new THREE.Vector3()), CL = sc ? .012 : .016, rimY = sc ? th => by - .01 - .04 * Math.sin(th) ** 2 - .12 * Math.max(0, -Math.cos(th)) ** 1.5 : th => by - .012 - .025 * Math.sin(th) ** 2 - .11 * Math.max(0, -Math.cos(th)) ** 1.5; c.y = by - .07;
  const { NT, R, at: at0, phRim, thOf, under } = headDome(P, hv, c, rimY, hairPts, CL), TAU = Math.PI * 2;
  // the taller turban (Session 1017, L1; OG-044's and OG-093's men): the same dome, raised and swelled, and five more turns wound up it.
  // Above the brow line the dome is stretched up by 0.8, and from 2 cm over the edge it stands out from the centre, by 15 per cent at 8 cm; both only move the cloth outward, so the head and the hair stay under it, and the edge itself is not moved
  const tb = !!D.turban && !sc, yS = by - .01; let at = !tb ? at0 : (th, ph, off = 0) => { const p = at0(th, ph, off), h = Math.max(0, Math.min(1, (p.y - rimY(th) - .02) / .06)), s = 1 + .15 * h * h * (3 - 2 * h);
    p.x = c.x + (p.x - c.x) * s; p.z = c.z + (p.z - c.z) * s; if (p.y > yS) p.y = yS + (p.y - yS) * 1.8; return p; };
  // a headscarf's slack (Session 2433, S1029's owed note: the crown was the fitted dome, so it read as a cap). Only outward, so nothing
  // under it comes through: 3 mm of ease growing to the edge; fullness over the temples, between the fold and the ears, up to 1 cm;
  // and the gather to the knot, six creases either side radiating from the nape (where the corners are knotted) up the back and
  // forward over the temples, 1.3 cm deep nearest the knot and half that at the temples, fading out by the crown's top, gone at the knot
  // itself and kept off the cloth the point comes out from under (within 0.32 rad of the back's middle, the lowest quarter)
  const RIMS = new Map(), rimPh = th => { const k = Math.round(th * 1e4); let v = RIMS.get(k); if (v == null) { v = phRim(th); RIMS.set(k, v); } return v; }, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const KN = (() => { const ph = phRim(Math.PI) - .1; return new THREE.Vector3(0, Math.cos(ph), -Math.sin(ph)); })(), KE1 = new THREE.Vector3(0, 1, 0).addScaledVector(KN, -KN.y).normalize(), KE2 = new THREE.Vector3().crossVectors(KN, KE1);
  // each wearer ties hers her own way (Session 2434): the creases' count (5 to 7 either side), where they fall, how much they wander,
  // their depth (1.1 to 1.5 cm) and the temples' fullness (0.8 to 1.2 cm), from a stream of the genome's own, so no other roll moves
  const SR = sc ? seeded((G.seed ?? 'person') + '|scarf') : null, SK = SR ? { n: 10 + Math.floor(SR() * 5), ph: SR() * Math.PI * 2, wob: .3 + SR() * .6, deep: .011 + SR() * .004, tmp: .008 + SR() * .004 } : { n: 12, ph: 0, wob: .6, deep: .013, tmp: .01 };
  const slackOf = (th, ph) => { const s = Math.min(1, ph / rimPh(th)), sp = Math.sin(ph), ux = sp * Math.sin(th), uy = Math.cos(ph), uz = sp * Math.cos(th), psi = Math.acos(Math.max(-1, Math.min(1, ux * KN.x + uy * KN.y + uz * KN.z))),
      be = Math.atan2(ux * KE2.x + uy * KE2.y + uz * KE2.z, ux * KE1.x + uy * KE1.y + uz * KE1.z), cr = ((1 + Math.cos(SK.n * be + SK.ph + SK.wob * Math.sin(3 * be + SK.ph))) / 2) ** 3,
      at_ = Math.abs(((th % TAU) + TAU + Math.PI) % TAU - Math.PI), flat = 1 - (1 - ss(.32, .55, Math.PI - at_)) * ss(.7, .85, s), env = ss(.12, .4, psi) * (1 - .45 * ss(.7, 1.3, psi)) * (1 - ss(1.3, 2, psi)) * flat,
      temple = SK.tmp * Math.exp(-(((at_ - 1.45) / .55) ** 2)) * ss(.35, .85, s) * (1 - .4 * ss(.9, 1, s));
    return { ease: .003 * ss(0, 1, s), temple: temple * (.55 + .45 * cr), gather: SK.deep * env * cr }; };
  const slack = (th, ph) => { const o = slackOf(th, ph); return o.ease + o.temple + o.gather; };
  const atS = at;
  if (sc) { const a1 = at; at = (th, ph, off = 0) => a1(th, ph, off + slack(th, ph)); }
  const topY = at(0, 0).y;
  const NP = 14, tubeV = [], pos = [], col = [], idx = [], prn = [], RIM = Array.from({ length: NT + 1 }, (_, t) => phRim(t / NT * TAU)), cloth = sRGB(...D.wrap), edge = sRGB(...(D.wrapBorder || D.wrap.map(v => v * (sc ? .97 : .82)))), PH_ = th => RIM[Math.round(((th / TAU) * NT % NT + NT) % NT)];
  // the crown, from the top to the edge (its seam, and the turns', at the back), a shade lighter than the turns so the rolls read against it
  // (a headscarf's on a finer grid, 128 round and 28 down, its edge at each column's own rim, so the creases have the points to show)
  { const b0 = pos.length / 3, cc = cloth.clone().multiplyScalar(sc ? 1 : 1.06), NTc = sc ? 128 : NT, NPc = sc ? 28 : NP; const SL = []; for (let j = 0; j < NPc; j++) for (let t = 0; t <= NTc; t++) { const th = Math.PI + t / NTc * TAU, ph = (sc ? rimPh(th) : PH_(th)) * Math.max(.002, j / (NPc - 1)), p = at(th, ph); pos.push(p.x, p.y, p.z); col.push(cc.r, cc.g, cc.b); prn.push(1); SL.push(sc ? slack(th, ph) : 0); }
    // a headscarf's quads are cut along the diagonal that runs with its creases (Session 2439, S2433's owed zigzag): of the two, the one whose
    // ends stand out the same, so a ridge crossing the rows on the slant is drawn along its line and not stepped quad by quad
    for (let j = 0; j < NPc - 1; j++) for (let t = 0; t < NTc; t++) { const a = b0 + j * (NTc + 1) + t, d = a + NTc + 1, o = a - b0;
      if (sc && Math.abs(SL[o] - SL[o + NTc + 2]) < Math.abs(SL[o + 1] - SL[o + NTc + 1])) idx.push(a, d, d + 1, a, d + 1, a + 1); else idx.push(a, d, a + 1, a + 1, d, d + 1); } }
  // the turns: [over the edge at the front, at the back, the roll's radius]; the polar angle where the dome is at that height, by halving
  // a turban's five more are thicker, and their heights are shares of the way from the edge to the top, so they cross higher at the front
  // a headscarf has one: its folded edge, thinner and lying on the head
  const TURNS = sc ? [[.003, .003, .0045]] : [[.007, .007, .0085], [.03, .016, .0105], [.018, .042, .011], [.05, .036, .0105], [.04, .07, .01], ...(tb ? [[.44, .34, .0135, 1], [.36, .52, .014, 1], [.62, .5, .0135, 1], [.54, .7, .013, 1], [.78, .66, .012, 1]] : [])], SIDES = 10, rolls = [];
  const phAt = (th, y) => { let lo = 0, hi = PH_(th); for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (at(th, m).y > y) lo = m; else hi = m; } return (lo + hi) / 2; };
  TURNS.forEach(([yf, yb, rad, share], k) => { const line = [], rr = [];
    for (let t = 0; t <= NT; t++) { const th = Math.PI + t / NT * TAU, w = (1 + Math.cos(th)) / 2, r = rad * (1 + .14 * Math.sin(3 * th + k * 1.7)), f = yf * w + yb * (1 - w);
      line.push(at(th, phAt(th, rimY(th) + (share ? f * (topY - rimY(th)) : f)), r * .4)); rr.push(r); }
    line[NT] = line[0].clone(); const g2 = turnOut(tubeGeom(line, rr, SIDES)), b0 = pos.length / 3, a2 = g2.attributes.position.array;
    // flattened onto the head: a band of cloth, wide along the dome and thin out from it
    for (let s2 = 0; s2 <= NT; s2++) { const L = line[s2], n = L.clone().sub(c).normalize(); for (let q = 0; q <= SIDES; q++) { const o = (s2 * (SIDES + 1) + q) * 3, ox = a2[o] - L.x, oy = a2[o + 1] - L.y, oz = a2[o + 2] - L.z, dn = ox * n.x + oy * n.y + oz * n.z;
      a2[o] = L.x + (ox - n.x * dn) * 1.5 + n.x * dn * .5; a2[o + 1] = L.y + (oy - n.y * dn) * 1.5 + n.y * dn * .5; a2[o + 2] = L.z + (oz - n.z * dn) * 1.5 + n.z * dn * .5; } }
    const c2 = k === 0 ? edge : cloth.clone().multiplyScalar(1 - .05 * (k % 2));
    for (let i = 0; i < a2.length; i += 3) { pos.push(a2[i], a2[i + 1], a2[i + 2]); col.push(c2.r, c2.g, c2.b); prn.push(sc && !D.wrapBorder ? 1 : 0); tubeV.push([b0 + i / 3, line[Math.floor(i / 3 / (SIDES + 1))]]); } for (const i of g2.index.array) idx.push(b0 + i); rolls.push(line); });
  // a turban's crown (Session 1020; OG-044's are wound to the top): three turns cross over it, each from under the upper turns on one
  // side, over the top and down under them on the other, in planes 0.35, -0.5 and 1.45 rad off the front-to-back line, wider and flatter than the turns
  let cross = 0; if (tb) for (const [al, ff, fb, rad] of [[.35, .6, .66, .017], [-.5, .66, .6, .016], [1.45, .62, .62, .016]]) { const line = [], rr = [], NQ = 40;
    const ends = [[al, ff], [al + Math.PI, fb]].map(([th, f]) => [th, phAt(th, rimY(th) + f * (topY - rimY(th)))]);
    for (let q = 0; q <= NQ; q++) { const u = q / NQ * 2 - 1, [th, pe] = u < 0 ? ends[1] : ends[0], r = rad * (1 + .1 * Math.sin(5 * u + al)); line.push(at(th, Math.abs(u) * pe, r * .4)); rr.push(r); }
    const g2 = turnOut(tubeGeom(line, rr, SIDES)), b0 = pos.length / 3, a2 = g2.attributes.position.array;
    for (let s2 = 0; s2 <= NQ; s2++) { const L = line[s2], n = L.clone().sub(c).normalize(); for (let q = 0; q <= SIDES; q++) { const o = (s2 * (SIDES + 1) + q) * 3, ox = a2[o] - L.x, oy = a2[o + 1] - L.y, oz = a2[o + 2] - L.z, dn = ox * n.x + oy * n.y + oz * n.z;
      a2[o] = L.x + (ox - n.x * dn) * 2.4 + n.x * dn * .45; a2[o + 1] = L.y + (oy - n.y * dn) * 2.4 + n.y * dn * .45; a2[o + 2] = L.z + (oz - n.z * dn) * 2.4 + n.z * dn * .45; } }
    const c2 = cloth.clone().multiplyScalar(.97 - .03 * cross); for (let i = 0; i < a2.length; i += 3) { pos.push(a2[i], a2[i + 1], a2[i + 2]); col.push(c2.r, c2.g, c2.b); prn.push(0); } for (const i of g2.index.array) idx.push(b0 + i); cross++; }
  // the print laid on the cloth, not thrown on it (Session 2444, S2433's owed note): the sprigs were read off the creased cloth's own place,
  // so a crease's walls took them as a wall takes a lantern's pattern, spread thin down the slope, and the print lay flat over the gather.
  // Each ring round the knot is measured twice, smooth and creased, out from the crown's middle line; where the creased ring has run
  // further the print is read at the smooth dome's point that far along. A crease then holds the cloth's share of sprigs, crowded and
  // foreshortened on its walls, and the print moves only where the cloth is gathered (none at the front), and only within a crease
  let unfold = null; const PBASE = pos.slice();
  if (sc && D.scarfPrint) { const NPS = 48, NBE = 256, PS = 2.2, MID = NBE / 2, W = NBE + 1, CA = new Float64Array((NPS + 1) * W), SA = new Float64Array((NPS + 1) * W);
    const dirOf = (ps, be) => { const s = Math.sin(ps), cb = Math.cos(be), sb = Math.sin(be), x = KN.x * Math.cos(ps) + (KE1.x * cb + KE2.x * sb) * s, y = KN.y * Math.cos(ps) + (KE1.y * cb + KE2.y * sb) * s, z = KN.z * Math.cos(ps) + (KE1.z * cb + KE2.z * sb) * s;
      return [Math.atan2(x, z), Math.acos(Math.max(-1, Math.min(1, y)))]; };
    for (let i = 0; i <= NPS; i++) { const ps = i / NPS * PS, o = i * W, Pc = [], Ps = []; for (let k = 0; k <= NBE; k++) { const [th, ph] = dirOf(ps, (k / NBE * 2 - 1) * Math.PI); Pc.push(at(th, ph)); Ps.push(atS(th, ph)); }
      for (let k = MID + 1; k <= NBE; k++) { CA[o + k] = CA[o + k - 1] + Pc[k].distanceTo(Pc[k - 1]); SA[o + k] = SA[o + k - 1] + Ps[k].distanceTo(Ps[k - 1]); }
      for (let k = MID - 1; k >= 0; k--) { CA[o + k] = CA[o + k + 1] - Pc[k].distanceTo(Pc[k + 1]); SA[o + k] = SA[o + k + 1] - Ps[k].distanceTo(Ps[k + 1]); }
      // less the excess's mean over one crease's span, so the print is moved within a crease and never drifts round the ring (the drift ran
      // to 4 cm and sheared the print by half again near the edge behind the ears): over a crease's walls the print crowds, between them it eases
      const hw = Math.round(NBE / SK.n / 2), EX = Array.from({ length: W }, (_, k) => CA[o + k] - SA[o + k]), MN = EX.map((_, k) => { let t = 0, m = 0; for (let q = k - hw; q <= k + hw; q++) { t += EX[Math.max(0, Math.min(NBE, q))]; m++; } return t / m; });
      for (let k = 0; k <= NBE; k++) CA[o + k] -= MN[k] - MN[MID]; }
    // the smooth ring's angle at which it has run the creased ring's length, on ring i
    const onRing = (i, be) => { const o = i * W, fb = Math.max(0, Math.min(NBE - 1e-6, (be / Math.PI + 1) / 2 * NBE)), k0 = Math.floor(fb), cv = CA[o + k0] + (CA[o + k0 + 1] - CA[o + k0]) * (fb - k0);
      if (cv <= SA[o]) return -Math.PI; if (cv >= SA[o + NBE]) return Math.PI; let lo = 0, hi = NBE; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (SA[o + m] <= cv) lo = m; else hi = m; }
      const d = SA[o + hi] - SA[o + lo]; return ((lo + (d > 1e-9 ? (cv - SA[o + lo]) / d : 0)) / NBE * 2 - 1) * Math.PI; };
    const moveAt = (th, ph) => { const sp = Math.sin(ph), ux = sp * Math.sin(th), uy = Math.cos(ph), uz = sp * Math.cos(th), ps = Math.acos(Math.max(-1, Math.min(1, ux * KN.x + uy * KN.y + uz * KN.z)));
      if (ps >= PS) return null; const be = Math.atan2(ux * KE2.x + uy * KE2.y + uz * KE2.z, ux * KE1.x + uy * KE1.y + uz * KE1.z), fi = ps / PS * NPS, i0 = Math.min(NPS - 1, Math.floor(fi)), f = fi - i0;
      const b2 = onRing(i0, be) * (1 - f) + onRing(i0 + 1, be) * f; if (Math.abs(b2 - be) < 1e-6) return null; const [t2, p2] = dirOf(ps, b2), [t1, p1] = dirOf(ps, be); return atS(t2, p2).sub(atS(t1, p1)); };
    let most = 0, sum = 0, n = 0; const put = (k, m) => { if (!m) return; PBASE[k * 3] += m.x; PBASE[k * 3 + 1] += m.y; PBASE[k * 3 + 2] += m.z; const l = m.length(); most = Math.max(most, l); sum += l; n++; };
    const NTc = 128; for (let j = 0; j < 28; j++) for (let t = 0; t <= NTc; t++) { const th = Math.PI + t / NTc * TAU; put(j * (NTc + 1) + t, moveAt(th, rimPh(th) * Math.max(.002, j / 27))); }
    for (const [k, L] of tubeV) { const d = L.clone().sub(c); put(k, moveAt(Math.atan2(d.x, d.z), Math.acos(Math.max(-1, Math.min(1, d.y / d.length()))))); }
    // where the gather is a third of its deepest or more: the cloth's own length round the rows, and the print's as the shader reads it, across
    // the dome (each step less what runs out from the head's middle), read off the creased place (as it was) and off the laid one
    let cl = 0, thrown = 0, laid = 0; const across = (A, a, b) => { const dx = A[b * 3] - A[a * 3], dy = A[b * 3 + 1] - A[a * 3 + 1], dz = A[b * 3 + 2] - A[a * 3 + 2], rx = pos[a * 3] - c.x, ry = pos[a * 3 + 1] - c.y, rz = pos[a * 3 + 2] - c.z, rl = Math.hypot(rx, ry, rz), dn = (dx * rx + dy * ry + dz * rz) / rl;
      return Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - dn * dn)); };
    for (let j = 4; j < 27; j++) for (let t = 0; t < NTc; t++) { const th = Math.PI + (t + .5) / NTc * TAU; if (slackOf(th, rimPh(th) * j / 27).gather < SK.deep * .33) continue;
      const a = j * (NTc + 1) + t, b = a + 1; cl += Math.hypot(pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]); thrown += across(pos, a, b); laid += across(PBASE, a, b); }
    unfold = { most: +most.toFixed(4), mean: +(n ? sum / n : 0).toFixed(4), moved: n, cloth: +cl.toFixed(4), thrown: +thrown.toFixed(4), laid: +laid.toFixed(4) }; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(PBASE, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPrint', new THREE.Float32BufferAttribute(prn, 1)); g.setIndex(idx); g.computeVertexNormals();
  // the turns' normals point out of each roll (Session 1238): tubeGeom winds inward, and with the normals in, the shadow's lookup (moved along
  // the normal by normalBias) fell inside the roll, so the whole wrap read its own shadow and went grey, a white turban most of all
  let outward = 0; { const N = g.attributes.normal.array; for (const [k, L] of tubeV) if ((pos[k * 3] - L.x) * N[k * 3] + (pos[k * 3 + 1] - L.y) * N[k * 3 + 1] + (pos[k * 3 + 2] - L.z) * N[k * 3 + 2] > 0) outward++; outward = tubeV.length ? outward / tubeV.length : 1; }
  // the numbers, before it moves to the head bone: the nearest point of the head and of the tucked hair under it, how far the lowest
  // cloth over the brow stands above the brow line, and how low it comes at the nape
  let gap = 1, hairOut = 0, browLow = 9, nape = 9, overBrow = 0; for (const i of hv) { if (!under(i)) continue; const d = V(i).sub(c), r = d.length(); gap = Math.min(gap, R(Math.atan2(d.x, d.z), Math.acos(d.y / r)) - r); }
  for (const p of hairPts) { const d = p.clone().sub(c), r = d.length(); if (p.y > rimY(thOf(p.x, p.z)) && r > R(Math.atan2(d.x, d.z), Math.acos(d.y / r)) - .002) hairOut++; }
  for (let i = 0; i < pos.length; i += 3) { const th = Math.atan2(pos[i] - c.x, pos[i + 2] - c.z); if (Math.abs(th) < .5) { browLow = Math.min(browLow, pos[i + 1]); if (pos[i + 1] < browTop + .005) overBrow++; } if (Math.abs(th) > 2.8) nape = Math.min(nape, pos[i + 1]); }
  // the slack's numbers: its most over the temples (1.2 to 1.7 rad off the front, the lower half), and the gather's deepest crease and how many
  // creases cross a ring 4 cm round the knot (the ridges counted where the depth rises through half its most)
  const slackStats = () => { let temple = 0, gather = 0; for (let t = 0; t < 360; t++) { const th = t / 360 * TAU; for (let j = 1; j <= 20; j++) { const o = slackOf(th, rimPh(th) * j / 20); if (j > 10 && Math.abs(Math.abs(((th + Math.PI) % TAU) - Math.PI) - 1.45) < .25) temple = Math.max(temple, o.temple); gather = Math.max(gather, o.gather); } }
    let creases = 0, prev = null; const r0 = .4; for (let k = 0; k <= 720; k++) { const be = -Math.PI + k / 720 * TAU, u = KN.clone().multiplyScalar(Math.cos(r0)).addScaledVector(KE1, Math.sin(r0) * Math.cos(be)).addScaledVector(KE2, Math.sin(r0) * Math.sin(be)), th = Math.atan2(u.x, u.z), ph = Math.acos(u.y);
      if (ph > rimPh(th)) { prev = null; continue; } const v = slackOf(th, ph).gather > gather * .25; if (prev === false && v) creases++; prev = v; }
    return { temple: +temple.toFixed(4), gather: +gather.toFixed(4), creases, n: SK.n }; };
  const ext = new THREE.Box3(); for (let i = 0; i < pos.length; i += 3) ext.expandByPoint(new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]));
  g.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z);
  const m = clothMat(new THREE.Color(1, 1, 1), 'wool', { side: THREE.DoubleSide, scale: 34, print: sc && D.scarfPrint ? sRGB(...D.scarfPrint) : null }); m.vertexColors = true; const mesh = new THREE.Mesh(g, m); mesh.name = 'wrap'; mesh.castShadow = true; mesh.receiveShadow = !sc; byName['head'].add(mesh);
  return { mesh, stats: { gap: +gap.toFixed(4), hairOut, hairPts: hairPts.length, brow: +(browLow - browTop).toFixed(4), overBrow, napeDrop: +(by - nape).toFixed(3), turns: rolls.length, tris: idx.length / 3, width: +(ext.max.x - ext.min.x).toFixed(3), height: +(ext.max.y - ext.min.y).toFixed(3), top: +(ext.max.y - by).toFixed(3), depth: +(ext.max.z - ext.min.z).toFixed(3), border: !!D.wrapBorder, turban: tb, cross, scarf: sc, front: +(rimY(0) - browTop).toFixed(4), outward: +outward.toFixed(3), slack: sc ? slackStats() : null, unfold } };
}
// ── the veil (Session 1237, L1; OG-109's Aurenne travel column: the head-wrap's end drawn across the face against the road's dust and sun) ──
// A band of cloth round the head under the wrap: across the face from just under the eyes (6 mm under the lower lid) to 2 cm under the
// chin (3.5 cm higher round the back, at the nape), rising past the eyes' outer corners over the cheekbones and the ears to tuck 1.5 cm up under the wrap's lowest turn, and round the
// back from there to the nape. It is laid on a radial map round the head's vertical axis (96 directions, 5 mm bands) of what it covers: the
// face and the neck, the tucked hair, a beard and moustache where they are; 5 mm clear. Cloth does not follow the lips: down each column it
// may come in at most 0.45 of what it falls (so from the nose's tip it falls straight to the chin), and round each band at most 0.3 of
// what it goes round (so it spans from the cheeks to the nose). Its top edge is a rolled hem. Rigid, on the head bone, as the wrap is.
// In D.veil's colour (the Aurennais' indigo, or the wrap's own); only with a wrap that is not a headscarf, and no ear-rings under it
function veilOn(D) { return !!(D && D.veil && D.wrap && !D.scarf && !D.helm && !hoodUpOn(D)); }
function buildVeil(P, G, heads, byName, meshes, hairPts = []) {
  const R0 = PACK.rest, D = G.dress, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), V = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  let by = 0, bn = 0; for (const i of hv) if (Math.abs(R0[i * 3]) < .05 && R0[i * 3 + 2] > .08 && R0[i * 3 + 1] > .785 && R0[i * 3 + 1] < .8) { by += P[i * 3 + 1]; bn++; } by /= bn;
  const bb = new THREE.Box3(); for (const i of hv) if (R0[i * 3 + 1] > .755) bb.expandByPoint(V(i)); const c = bb.getCenter(new THREE.Vector3());
  const rimY = th => by - .012 - .025 * Math.sin(th) ** 2 - .11 * Math.max(0, -Math.cos(th)) ** 1.5;
  const eye = Array.from(PACK.G['helper-l-eye']), lid = Math.min(...eye.map(v => P[v * 3 + 1])); let chin = 9; for (const i of hv) if (Math.abs(R0[i * 3]) < .03 && R0[i * 3 + 2] > .11) chin = Math.min(chin, P[i * 3 + 1]);
  // a beard under it: the front's foot comes down over its lowest card within the face's width, by up to 5 cm more
  let bLow = 9; for (const m of meshes) if (m.name === 'beard' || m.name === 'moust') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i]) < .07 && a[i + 2] > .02) bLow = Math.min(bLow, a[i + 1]); }
  const drop = Math.max(0, Math.min(.05, chin - .02 - (bLow - .006)));
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const yTop = th => { const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); return lid - .006 + (rimY(th) + .015 - (lid - .006)) * ss(.85, 1.45, a); }, yBot = th => { const a = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))); return chin - .02 - drop * (1 - ss(.35, .9, a)) + .035 * ss(.7, 1.6, a); }, yLow = chin - .02 - drop;
  const NT = 96, DY = .005, y0 = yLow - .01, NB = Math.ceil((by + .03 - y0) / DY) + 1, M = new Float32Array(NT * NB), TAU = Math.PI * 2;
  const put = (x, y, z) => { const b = Math.round((y - y0) / DY); if (b < 0 || b >= NB) return; const a = ((Math.round(Math.atan2(x - c.x, z - c.z) / TAU * NT) % NT) + NT) % NT; M[b * NT + a] = Math.max(M[b * NT + a], Math.hypot(x - c.x, z - c.z)); };
  const pts = []; for (const i of bodyV()) if (R0[i * 3 + 1] > .58 || R0[i * 3 + 1] > .5 && Math.abs(R0[i * 3]) < .08 && R0[i * 3 + 2] > 0) pts.push(V(i)); for (const q of hairPts) pts.push(q);
  for (const m of meshes) if (m.name === 'beard' || m.name === 'moust') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > yLow - .005) pts.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); }
  // S2760 — the pose turns the jaw (pose.jaw, -0.12 rad unless given) after this fit, which brings the chin up to 6 mm forward; the lower face
  // (under the lips, within the jaw's width) is laid a second time as the jaw will hold it, so the cloth clears both (it put a speck of the
  // Veiled Merchant's chin through at 0 mm)
  if (heads['jaw']) { const ja = G.pose?.jaw ?? -.12, J = heads['jaw'], rq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ja);
    for (const i of bodyV()) if (R0[i * 3 + 1] < .65 && R0[i * 3 + 1] > .55 && R0[i * 3 + 2] > .03 && Math.abs(R0[i * 3]) < .08) pts.push(V(i).sub(J).applyQuaternion(rq).add(J)); }
  for (const q of pts) put(q.x, q.y, q.z);
  // spread each bin over its neighbours, then let the cloth span: never in faster than it falls or goes round
  let S = new Float32Array(M.length); for (let b = 0; b < NB; b++) for (let a = 0; a < NT; a++) { let m = 0; for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) { const bb2 = b + db; if (bb2 >= 0 && bb2 < NB) m = Math.max(m, M[bb2 * NT + (a + da + NT) % NT]); } S[b * NT + a] = m; }
  for (let b = 0; b < NB; b++) { let m = 0; for (let a = 0; a < NT; a++) m = Math.max(m, S[b * NT + a]); if (!m) for (let a = 0; a < NT; a++) S[b * NT + a] = S[Math.max(0, b - 1) * NT + a]; }
  for (let it = 0; it < 60; it++) for (let b = 0; b < NB; b++) for (let a = 0; a < NT; a++) { const k = b * NT + a, r = S[k], arc = TAU / NT * r;
    S[k] = Math.max(r, b > 0 ? S[k - NT] - .45 * DY : 0, b < NB - 1 ? S[k + NT] - .45 * DY : 0, S[b * NT + (a + 1) % NT] - .3 * arc, S[b * NT + (a + NT - 1) % NT] - .3 * arc); }
  const CL = .005, R = (th, y) => { const u = ((th / TAU) * NT % NT + NT) % NT, v = Math.max(0, Math.min(NB - 1.001, (y - y0) / DY)), a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b, g = (aa, b2) => S[b2 * NT + (aa % NT)];
    return (g(a, b) * (1 - fu) + g(a + 1, b) * fu) * (1 - fv) + (g(a, b + 1) * (1 - fu) + g(a + 1, b + 1) * fu) * fv + CL; };
  // the sheet: NT + 1 columns round (the seam at the back), 18 rows from the bottom to the top edge, a little rumpled
  const NR = 18, pos = [], idx = [], at = (th, y, off = 0) => { const r = R(th, y) + off + .0012 * Math.sin(th * 11 + y * 60); return new THREE.Vector3(c.x + r * Math.sin(th), y, c.z + r * Math.cos(th)); };
  for (let j = 0; j <= NR; j++) for (let t = 0; t <= NT; t++) { const th = Math.PI + t / NT * TAU, p = at(th, yBot(th) + (yTop(th) - yBot(th)) * j / NR); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < NR; j++) for (let t = 0; t < NT; t++) { const a = j * (NT + 1) + t, d = a + NT + 1; idx.push(a, a + 1, d, a + 1, d + 1, d); }
  // the rolled hem along the top, and a narrower one along the bottom
  const hem = (yf, r) => { const L = []; for (let t = 0; t <= NT; t++) { const th = Math.PI + t / NT * TAU; L.push(at(th, yf(th), r * .6)); } L[NT] = L[0].clone(); return turnOut(tubeGeom(L, L.map(() => r), 8)); };
  const parts = [hem(yTop, .0042), hem(yBot, .003)]; let b0 = pos.length / 3; for (const h of parts) { const a = h.attributes.position.array; for (const v of a) pos.push(v); for (const i of h.index.array) idx.push(b0 + i); b0 += a.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the numbers: how far the top edge is under the lower lid within 0.85 rad of the front (the eyes' width and past), the nearest point of
  // what it covers to the cloth, and how many of those points are out through it
  let eyeGap = 9; for (let t = 0; t < NT; t++) { const th = Math.PI + t / NT * TAU; if (Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) < .85) eyeGap = Math.min(eyeGap, lid - yTop(th)); }
  let gap = 1, out = 0, tested = 0; for (const q of pts) { const th = Math.atan2(q.x - c.x, q.z - c.z); if (q.y < yBot(th) || q.y > yTop(th)) continue; tested++; const d = R(th, q.y) - Math.hypot(q.x - c.x, q.z - c.z); gap = Math.min(gap, d); if (d < .001) out++; }
  g.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z);
  const col = sRGB(...(Array.isArray(D.veil) ? D.veil : D.wrap)), mesh = new THREE.Mesh(g, clothMat(col, 'wool', { side: THREE.DoubleSide, scale: 34, inner: .5 })); mesh.name = 'veil'; mesh.castShadow = true; mesh.receiveShadow = true; byName['head'].add(mesh);
  return { mesh, stats: { tris: idx.length / 3, eyeGap: +eyeGap.toFixed(4), gap: +gap.toFixed(4), out, tested, overChin: +(chin - yLow).toFixed(3), beardDrop: +drop.toFixed(3), height: +(yTop(0) - yLow).toFixed(3) } };
}
// ── a head-wrap's tail (Session 1018, L1; OG-044's and OG-056's women: a scarf's end hanging from the wrap down the back) ──
// The wrap's loose end comes out from under its lowest turn (it starts 3 cm up, inside the turns) behind one ear and hangs down the back of the neck onto the shoulder
// blade, 34 cm on a woman and 28 on a man. It is gathered to 5 cm where it leaves the wrap and opens to 10 to 11 within its top
// third. It hangs straight down, never back in toward the body, and lies 6 mm clear of the first thing worn there. That is read off
// a radial map round the neck's middle: the furthest out of everything skinned near the upper back (the body, the tunic, the hair,
// a mantle) and of what is carried rigid there (a sash, the wrap's own turns), in 72 directions and 1 cm bands. Folds open down
// its length. Its last 2.5 cm takes the wrap's border colour, when there is one. Rigid, carried by the chest bone as the necklace is.
// A headscarf's point (Session 1029, D.scarf) is laid the same way, down the middle of the back,
// 9 cm wide under the knot narrowing to its corner 22 cm down (18 on a man), its two edges in the border's colour, printed as the scarf is. The other two
// corners are knotted over it at the nape, a square knot's bow with its two corners 4.5 to 6.5 cm long lying on the point (Session 2438)
function buildWrapTail(G, body, byName, meshes, root) {
  const D = G.dress, man = (G.g ?? .5) > .5, pt = !!D.scarf, side = pt ? 0 : D.wrapTail === 'R' ? -1 : 1, chest = byName['spine03'] || byName['spine04'], wrap = root.getObjectByName('wrap'); if (!wrap) return null;
  root.updateMatrixWorld(true); const neck = new THREE.Vector3().setFromMatrixPosition(byName['neck01'].matrixWorld), PB = posedBody(body);
  const ax = new THREE.Vector3(); let na = 0; for (const i of bodyV()) { const y = PB[i * 3 + 1] - neck.y; if (y > .03 && y < .06 && Math.abs(PB[i * 3] - neck.x) < .09) { ax.x += PB[i * 3]; ax.z += PB[i * 3 + 2]; na++; } } ax.divideScalar(na || 1);
  const thOf = (x, z) => Math.atan2(x - ax.x, z - ax.z), rOf = (x, z) => Math.hypot(x - ax.x, z - ax.z), TAU = Math.PI * 2, dth = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  // where it leaves the wrap: the wrap's lowest points within 0.12 rad of the tail's line, 0.55 rad off the back toward its side
  const th0 = Math.PI - side * .55, WV = wrap.geometry.attributes.position.array.slice(), v3 = new THREE.Vector3(); for (let i = 0; i < WV.length; i += 3) { v3.fromArray(WV, i).applyMatrix4(wrap.matrixWorld); v3.toArray(WV, i); } let yA = 9, rA = 0; for (let i = 0; i < WV.length; i += 3) if (Math.abs(dth(thOf(WV[i], WV[i + 2]), th0)) < .12) yA = Math.min(yA, WV[i + 1]);
  for (let i = 0; i < WV.length; i += 3) if (Math.abs(dth(thOf(WV[i], WV[i + 2]), th0)) < .12 && WV[i + 1] < yA + .02) rA = Math.max(rA, rOf(WV[i], WV[i + 2]));
  const L = pt ? (man ? .18 : .22) : man ? .28 : .34, top = yA + .03, low = top - L - .03;
  // the map: everything near the upper back but the beard, the brows and a hood
  const NA = 72, NY = Math.ceil((top + .03 - low) / .01), M = new Float32Array(NA * NY), aBin = th => ((Math.round(th / TAU * NA) % NA) + NA) % NA, yBin = y => Math.max(0, Math.min(NY - 1, Math.floor((y - low) / .01)));
  const CPa = [], take = (x, y, z) => { if (y < low || y > top + .03 || rOf(x, z) > .32) return; CPa.push(x, y, z); const k = yBin(y) * NA + aBin(thOf(x, z)); M[k] = Math.max(M[k], rOf(x, z)); };
  for (const m of meshes) { if (!m.isSkinnedMesh || /^(beard|moust|brows|hood)/.test(m.name)) continue; const X = m === body ? posedBody(m) : posedOf(m), I = m === body ? PACK.G['body'] : m.geometry.index ? m.geometry.index.array : null;
    if (!I) { for (let i = 0; i < X.length; i += 3) take(X[i], X[i + 1], X[i + 2]); continue; }
    for (let t = 0; t < I.length; t += 3) { const A = I[t] * 3, B = I[t + 1] * 3, Cc = I[t + 2] * 3; if (X[A + 1] < low - .05 && X[B + 1] < low - .05) continue; if (X[A + 1] > top + .08 && X[B + 1] > top + .08) continue;
      for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb; take(X[A] * wa + X[B] * wb + X[Cc] * wc, X[A + 1] * wa + X[B + 1] * wb + X[Cc + 1] * wc, X[A + 2] * wa + X[B + 2] * wb + X[Cc + 2] * wc); } } }
  root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.userData.shield || m === wrap) return; const a = m.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); take(v.x, v.y, v.z); } });
  // each bin's furthest point spread over its neighbours, so nothing falls between two bins
  const S = new Float32Array(M.length); for (let b = 0; b < NY; b++) for (let a = 0; a < NA; a++) { let m = 0; for (let da = -2; da <= 2; da++) for (let db = -1; db <= 1; db++) { const bb = b + db; if (bb >= 0 && bb < NY) m = Math.max(m, M[bb * NA + (a + da + NA) % NA]); } S[b * NA + a] = m; }
  // read between the bins' middles, so the cloth over them has no steps
  const need = (th, y) => { const u = ((th / TAU * NA) % NA + NA) % NA, v = Math.max(0, Math.min(NY - 1.001, (y - low) / .01 - .5)), a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b, g = (aa, bb) => S[bb * NA + (aa % NA)];
    return (g(a, b) * (1 - fu) + g(a + 1, b) * fu) * (1 - fv) + (g(a, b + 1) * (1 - fu) + g(a + 1, b + 1) * fu) * fv; };
  const NR = 44, NC = 10, CLR = .006, edge = sRGB(...(D.wrapBorder || D.wrap.map(v => v * .82))), cloth = sRGB(...D.wrap), wid = pt ? f => .006 + .085 * (1 - f) ** .8 : f => .05 + (man ? .05 : .06) * Math.min(1, f * 3) ** .7;
  const pos = [], col = [], idx = [], prn = [], R = new Float32Array((NR + 1) * (NC + 1)), TH = new Float32Array((NR + 1) * (NC + 1));
  for (let j = 0; j <= NR; j++) { const f = j / NR, y = top - L * f, w = wid(f);
    for (let k = 0; k <= NC; k++) { const u = k / NC - .5, prev = j ? R[(j - 1) * (NC + 1) + k] : rA - .004; let r = prev, th = th0;
      for (let it = 0; it < 2; it++) { th = th0 + u * w / Math.max(.05, r); r = Math.max(prev, need(th, y) + CLR); }
      R[j * (NC + 1) + k] = r; TH[j * (NC + 1) + k] = th; } }
  // folds, opening down its length: only ever outward
  for (let j = 0; j <= NR; j++) for (let k = 0; k <= NC; k++) { const f = j / NR, u = k / NC, o = j * (NC + 1) + k, r = R[o] + .007 * f * (1 - Math.cos(u * TAU * 1.5 + f * 2)) / 2, y = top - L * f, rim = pt ? D.wrapBorder && (k === 0 || k === NC) : f > 1 - .025 / L, c = rim ? edge : cloth.clone().multiplyScalar(1 - .04 * Math.sin(u * TAU * 1.5));
    pos.push(ax.x + r * Math.sin(TH[o]), y, ax.z + r * Math.cos(TH[o])); col.push(c.r, c.g, c.b); prn.push(pt && !rim ? 1 : 0); }
  for (let j = 0; j < NR; j++) for (let k = 0; k < NC; k++) { const a = j * (NC + 1) + k, d = a + NC + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
  // a headscarf's knot, over the point where it leaves the scarf: the point's own radius at an angle and a height, read off its grid
  const Rp = (th, y) => { const f = Math.max(0, Math.min(1, (top - y) / L)), j = Math.round(f * NR), r0 = R[j * (NC + 1) + NC / 2], du = dth(th, th0) * r0 / wid(f); return R[j * (NC + 1) + Math.max(0, Math.min(NC, Math.round((du + .5) * NC)))]; };
  // Session 2438 (S1029's owed note, "a smooth lump with flat ribbon ends"): the knot is a square knot's bow, two lobes where the
  // corners loop round, a raised band across its middle where they cross, a groove either side of the band, and folds on the lobes
  // running out from it; the two ends are the cloth's corners, each tapering to its point with a fold down its middle, splayed apart.
  // Its asymmetry, its tilt, the folds' phase and the ends' lengths and splay come from the wearer's own stream (<seed>|knot), so no
  // other roll moves. The knot's inner face is the old lump's, unchanged.
  let knot = null; if (pt) { const yK = yA - .002, r0 = Rp(th0, yK), n = new THREE.Vector3(Math.sin(th0), 0, Math.cos(th0)), t = new THREE.Vector3(Math.cos(th0), 0, -Math.sin(th0)), C = new THREE.Vector3(ax.x, yK, ax.z).addScaledVector(n, r0 + .011), kc = cloth.clone().multiplyScalar(.93);
    const KR = seeded((G.seed ?? 'person') + '|knot'), KN = { lr: .9 + KR() * .2, tilt: (KR() - .5) * .3, ph: KR() * TAU, len: [.045 + KR() * .02, .045 + KR() * .02], spl: [.018 + KR() * .02, .018 + KR() * .02] };
    const gs = (x, m, w) => Math.exp(-(((x - m) / w) ** 2)), ct = Math.cos(KN.tilt), st = Math.sin(KN.tilt);
    const b0 = pos.length / 3, NA2 = 18, NB2 = 48; for (let a = 0; a <= NA2; a++) for (let b = 0; b <= NB2; b++) { const A = a / NA2 * Math.PI, B = b / NB2 * TAU, sb = Math.sin(B), s = Math.sin(A) * Math.cos(B), as = Math.abs(s), lobe = s > 0 ? KN.lr : 2 - KN.lr;
      // the outward face: lobes standing out, the band in the middle higher still, the grooves between; the lobes' folds run across them
      const sd = s + .35 * Math.cos(A), ad = Math.abs(sd), band = Math.exp(-((sd / .16) ** 6)), phi = Math.atan2(Math.cos(A), as), far = Math.min(1, Math.max(0, (ad - .3) / .25)) * Math.sin(A),
        dep = sb < 0 ? 1 : (.6 + .26 * gs(as, .6, .32) * lobe + .62 * band - .3 * gs(ad, .2, .06) + .2 * Math.sin(5 * phi + KN.ph + (s > 0 ? 0 : 2.1)) * far);
      // the silhouette: the band pinched in its height, the lobes rounder; a little wider for the lobe that is bigger
      const hy = 1 - .1 * band + .08 * gs(as, .65, .25) * lobe, wx = 1 + .06 * (lobe - 1) * Math.sign(s);
      const lx = .024 * wx * s, ly = .015 * hy * Math.cos(A);
      const q = C.clone().addScaledVector(t, lx * ct - ly * st).add(new THREE.Vector3(0, lx * st + ly * ct, 0)).addScaledVector(n, (sb < 0 ? .007 : .011) * dep * Math.sin(A) * sb), sh = 1 - (.2 * gs(ad, .2, .06) + .1 * Math.max(0, -Math.sin(5 * phi + KN.ph + (s > 0 ? 0 : 2.1))) * far) * (sb > 0);
      pos.push(q.x, q.y, q.z); col.push(kc.r * sh, kc.g * sh, kc.b * sh); prn.push(1); }
    for (let a = 0; a < NA2; a++) for (let b = 0; b < NB2; b++) { const i0 = b0 + a * (NB2 + 1) + b, i1 = i0 + NB2 + 1; idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1); }
    // its two ends, the corners, from under the knot down and out over the point: 2.4 cm wide where they leave it, narrowing to their
    // corner; a fold down each one's middle 2 mm high; 6.5 mm over the point (clear of its folds) and more near the knot, the tip lifting
    let endGap = 9; const NQ = 14, NU = 4; for (const [e, s2] of [[0, -1], [1, 1]]) { const e0 = pos.length / 3, eL = KN.len[e]; for (let q = 0; q <= NQ; q++) { const f = q / NQ, y = yK - .004 - eL * f, th = th0 + s2 * (.012 + KN.spl[e] * f) / r0, w = .024 * (1 - f) ** .85 + .001, ec = D.wrapBorder && f > .82 ? edge : cloth.clone().multiplyScalar(.86);
        for (let u = 0; u <= NU; u++) { const uu = u / NU - .5, tu = th + uu * w / r0, base = Rp(tu, y), rr = base + .0065 + .004 * (1 - f) + .002 * (1 - (2 * uu) ** 2) * (1 - f * .6) + .003 * f ** 3; endGap = Math.min(endGap, rr - base); const sh = 1 - .12 * Math.abs(2 * uu) * (u % NU ? 1 : .5);
          pos.push(ax.x + rr * Math.sin(tu), y, ax.z + rr * Math.cos(tu)); col.push(ec.r * sh, ec.g * sh, ec.b * sh); prn.push(D.wrapBorder && f > .82 ? 0 : 1); } }
      for (let q = 0; q < NQ; q++) for (let u = 0; u < NU; u++) { const a = e0 + q * (NU + 1) + u, d = a + NU + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); } }
    knot = { y: +(yK - neck.y).toFixed(3), out: +(r0 + .011 - rA).toFixed(4), endGap: +endGap.toFixed(4), endLen: KN.len.map(v => +v.toFixed(3)), tilt: +KN.tilt.toFixed(2), lobes: +KN.lr.toFixed(2) }; }
  // the numbers: points of what it lies over that come through it, within its width and length; how much of it lies on the body (6 to
  // 12 mm off what is under it); how far its top is from the wrap's lowest turn; and its width at the hem
  let through = 0, tested = 0; for (let i = 0; i < CPa.length; i += 3) { const x = CPa[i], y = CPa[i + 1], z = CPa[i + 2], f = (top - y) / L; if (f < 0 || f > 1) continue; const j = Math.round(f * NR), r0 = R[j * (NC + 1) + NC / 2], du = dth(thOf(x, z), th0) * r0 / wid(f);
    if (Math.abs(du) > .45) continue; tested++; const k = Math.round((du + .5) * NC), r = R[j * (NC + 1) + k]; if (rOf(x, z) > r - .001) through++; }
  let lying = 0; for (let j = 0; j <= NR; j++) { const o = j * (NC + 1) + NC / 2; if (R[o] - need(TH[o], top - L * j / NR) < .012) lying++; }
  let toWrap = 9; { const p = new THREE.Vector3(pos[(NC / 2) * 3], pos[(NC / 2) * 3 + 1], pos[(NC / 2) * 3 + 2]); for (let i = 0; i < WV.length; i += 3) toWrap = Math.min(toWrap, p.distanceTo(new THREE.Vector3(WV[i], WV[i + 1], WV[i + 2]))); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPrint', new THREE.Float32BufferAttribute(prn, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = clothMat(new THREE.Color(1, 1, 1), 'wool', { side: THREE.DoubleSide, scale: 34, print: pt && D.scarfPrint ? sRGB(...D.scarfPrint) : null }); m.vertexColors = true; const mesh = new THREE.Mesh(g, m); mesh.name = 'wrapTail'; mesh.castShadow = true; mesh.receiveShadow = !pt;
  root.add(mesh); chest.attach(mesh);
  const hem = NR * (NC + 1), hw = new THREE.Vector3(pos[hem * 3], 0, pos[hem * 3 + 2]).distanceTo(new THREE.Vector3(pos[(hem + NC) * 3], 0, pos[(hem + NC) * 3 + 2]));
  return { mesh, stats: { side: pt ? 'C' : side > 0 ? 'L' : 'R', point: pt, knot, len: L, through, tested, lying: +(lying / (NR + 1)).toFixed(2), toWrap: +toWrap.toFixed(4), hemWidth: +hw.toFixed(3), lowY: +(top - L - neck.y).toFixed(3), tris: idx.length / 3, border: !!D.wrapBorder } };
}

// ── the circlet (Session 1206, L1; OG-110's Aurennais woman "in red and gold with a circlet", OG-109's and OG-111's jewellery) ──
// A thin band of gold or bronze round the head over the hair, worn 2.6 cm over the brows at the front and 2.2 cm lower at the back, so it
// rests on the forehead and the back of the skull as a ring does. Round the head's vertical axis, in 96 directions, the band's radius
// (lifted at the sides where it must, to pass 8 mm over the ears' tops) is the furthest point of the head or the hair within 1 cm of its height in that direction, 1.5 mm clear, spread to its neighbours and
// smoothed, never under that; so it rides over a braid's root or a loose fall and is never in the hair. It is 7 mm high and 1.8 mm thick,
// its edges rolled, and at the brow it carries a stone (garnet, teal or none) in an oval setting of its own metal. Carried by the head bone
const CIRCLET = { n: 96, h: .007, t: .0018, clear: .0015, band: .01, drop: .022, over: .026 };
function buildCirclet(P, G, heads, byName, meshes) {
  const R0 = PACK.rest, D = G.dress, K = CIRCLET, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6));
  // the head's axis: the middle of the skull's points over the ears' tops; the height at the front, 2.6 cm over the brows. top
  let cx = 0, cz = 0, n = 0, top = -9; for (const i of hv) { if (R0[i * 3 + 1] > .78) { cx += P[i * 3]; cz += P[i * 3 + 2]; n++; } top = Math.max(top, P[i * 3 + 1]); } cx /= n; cz /= n;
  let bt = -9; const bm = meshes.find(m => m.name === 'brows'); if (bm) { const a = bm.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) bt = Math.max(bt, a[i]); }
  if (bt < -1) { for (const i of hv) if (R0[i * 3 + 2] > .1 && R0[i * 3 + 1] > .74 && R0[i * 3 + 1] < .78) bt = Math.max(bt, P[i * 3 + 1]); }
  // over the ears: the ear's top (the outer ear past 7.3 cm from the middle, as the hoops read it) and the band 8 mm over it at the side
  let earTop = -9; for (const i of hv) if (Math.abs(R0[i * 3]) > .073 && R0[i * 3 + 1] > .68 && R0[i * 3 + 1] < .77 && R0[i * 3 + 2] > -.01 && R0[i * 3 + 2] < .065) earTop = Math.max(earTop, P[i * 3 + 1]);
  const yF = bt + K.over, lift = Math.max(0, earTop + .008 - (yF - K.drop / 2)), yAt = th => yF - K.drop * (1 - Math.cos(th)) / 2 + lift * Math.sin(th) ** 2, TAU = Math.PI * 2;
  const pts = []; for (const i of hv) pts.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); let hairN = 0;
  for (const m of meshes) if (/^(hair|tail|braid\d|tie|brush)$/.test(m.name)) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { pts.push([a[i], a[i + 1], a[i + 2]]); hairN++; } }
  const M = new Float32Array(K.n), bin = th => ((Math.round(th / TAU * K.n) % K.n) + K.n) % K.n;
  for (const [x, y, z] of pts) { const th = Math.atan2(x - cx, z - cz); if (Math.abs(y - yAt(th)) > K.band) continue; const b = bin(th); M[b] = Math.max(M[b], Math.hypot(x - cx, z - cz)); }
  let S = M.map((_, a) => { let m = 0; for (let d = -1; d <= 1; d++) m = Math.max(m, M[(a + d + K.n) % K.n]); return m; }); const floor = S.slice();
  for (let k = 0; k < 6; k++) S = S.map((_, a) => Math.max(floor[a], (S[(a - 2 + K.n) % K.n] + S[(a - 1 + K.n) % K.n] + S[a] + S[(a + 1) % K.n] + S[(a + 2) % K.n]) / 5));
  // the band: four rings (inner and outer, top and bottom), the rolled edges as a fifth and sixth a little out, closed round
  const pos = [], idx = [], ring = (dr, dy) => { const o = pos.length / 3; for (let a = 0; a < K.n; a++) { const th = a / K.n * TAU, r = S[a] + K.clear + dr; pos.push(cx + r * Math.sin(th), yAt(th) + dy, cz + r * Math.cos(th)); } return o; };
  const prof = [[0, -K.h / 2], [K.t * .7, -K.h / 2 - .0006], [K.t, -K.h / 2 + .001], [K.t, K.h / 2 - .001], [K.t * .7, K.h / 2 + .0006], [0, K.h / 2]].map(([dr, dy]) => ring(dr, dy));
  for (let j = 0; j < prof.length; j++) { const A = prof[j], B = prof[(j + 1) % prof.length]; for (let a = 0; a < K.n; a++) { const a2 = (a + 1) % K.n; idx.push(A + a, A + a2, B + a, B + a, A + a2, B + a2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the normals point out of the band's middle line: flip the winding if most point in
  { const N = g.attributes.normal.array; let out = 0; for (let k = 0; k < K.n * prof.length; k++) { const x = pos[k * 3] - cx, z = pos[k * 3 + 2] - cz, r = Math.hypot(x, z), y = pos[k * 3 + 1] - yAt(Math.atan2(x, z)), a = Math.round(((Math.atan2(x, z) / TAU) * K.n % K.n + K.n) % K.n) % K.n, rm = S[a] + K.clear + K.t / 2;
      if ((r - rm) * (N[k * 3] * x + N[k * 3 + 2] * z) / r + y * N[k * 3 + 1] > 0) out++; } if (out < K.n * prof.length / 2) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); } }
  const metal = new THREE.MeshStandardMaterial({ color: sRGB(...D.circlet), metalness: .85, roughness: .3 }), grp = new THREE.Group(); grp.name = 'circlet';
  const band = new THREE.Mesh(g, metal); band.name = 'circletBand'; grp.add(band);
  // the setting at the brow: an oval of the metal 1.6 by 1.2 cm standing 1.5 mm proud of the band, and the stone in it
  const rF = S[0] + K.clear + K.t, sg = new THREE.CylinderGeometry(1, 1, .0018, 24); sg.rotateX(Math.PI / 2); sg.scale(.008, .006, 1); sg.translate(cx, yF, cz + rF + .0009);
  const set = new THREE.Mesh(sg, metal); set.name = 'circletSetting'; grp.add(set); let stoneTris = 0;
  if (D.circletStone) { const st = new THREE.SphereGeometry(1, 16, 10); st.scale(.0058, .0042, .0028); st.translate(cx, yF, cz + rF + .0018); const sm = new THREE.Mesh(st, new THREE.MeshPhysicalMaterial({ color: sRGB(...D.circletStone), roughness: .08, metalness: 0, clearcoat: 1, transmission: 0 }));
    sm.name = 'circletStone'; grp.add(sm); stoneTris = st.index.count / 3; }
  // its numbers: hair and head points inside the band (within its height and inside its outer face, outside its inner face less 1 mm), its gap to the forehead, its size
  let through = 0, hairThrough = 0; pts.forEach(([x, y, z], k) => { const th = Math.atan2(x - cx, z - cz), dy = y - yAt(th), r = Math.hypot(x - cx, z - cz), a = bin(th), r0 = S[a] + K.clear; if (Math.abs(dy) < K.h / 2 && r > r0 + .001 && r < r0 + K.t) { through++; if (k >= hv.length) hairThrough++; } });
  let gapF = 9; for (const i of hv) { const th = Math.atan2(P[i * 3] - cx, P[i * 3 + 2] - cz); if (Math.abs(th) < .15 && Math.abs(P[i * 3 + 1] - yF) < K.h / 2) gapF = Math.min(gapF, S[0] + K.clear - Math.hypot(P[i * 3] - cx, P[i * 3 + 2] - cz)); }
  for (const m of grp.children) { m.geometry.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z); m.castShadow = true; } byName['head'].add(grp);
  const tris = grp.children.reduce((a, m) => a + m.geometry.index.count / 3, 0);
  return { mesh: grp, stats: { through, hairThrough, hairPts: hairN, gapFront: +gapF.toFixed(4), overBrow: +(yF - bt).toFixed(4), overEar: +(yAt(Math.PI / 2) - earTop).toFixed(4), lift: +lift.toFixed(4), underTop: +(top - yF).toFixed(3), drop: K.drop, width: +(S[K.n / 4] + S[3 * K.n / 4] + 2 * (K.clear + K.t)).toFixed(3),
    depth: +(S[0] + S[K.n / 2] + 2 * (K.clear + K.t)).toFixed(3), wide: +(Math.max(...S) - Math.min(...S)).toFixed(3), tris, stoneTris, draws: grp.children.length } };
}

// ── a face mask (Session 2759, L2's *The strange and the legendary*, Michael's C on #1911: OG-054 as drawn; the concept artist's
// `strange.js` `faceMask`, 22 Nov 2026, made a kit piece) ──
// A beaten sheet over the face, carried by the head bone: the Veiled Merchant's gold (D.mask 'gold', from 4.5 cm over the eyes to 4 cm under
// them, the veil taking the rest), Fiontán's brass (D.mask 'brass', the brow to 3 cm under the chin) or OG-054's riveted construct (D.mask
// 'construct', dark bronze in plates with rivets, the sockets shaded, a mouth line, and the eye-holes lit pale from inside; constructTex). Round the face's middle
// (the eyes' height, 3.5 cm behind the head bone) in 56 × 36 directions, each bin is the furthest point in it of the face, and of a veil
// when there is one, so the gold lies over the cream; spread to its neighbours and smoothed four times, so it bridges the nose and the lips
// as a sheet does, then stood 5 mm off (4 for the gold). Its outline (an oval, the gold's sides cut back at the ears) and two almond
// eye-holes where the eyes are are an alpha map; no mouth. Never under a helm or a raised hood; a hat's brim (Fiontán's straw) sits over it.
const MASK = { na: 56, nb: 36, a0: -1.45, a1: 1.45 };
function maskOn(D) { return !!(D && D.mask && !D.helm && !(D.tier && tierHelmOn(D))); }
function maskTex(kind) { if (kind === 'construct') return null; const key = 'maskTex_' + kind; if (PACK[key]) return PACK[key];
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d'), w = 512, h = 384, gold = kind === 'gold', rnd = seeded('mask|' + kind);
  const gr = x.createLinearGradient(0, 0, w, h); for (const [t, s] of gold ? [[0, '#c9a050'], [.5, '#e2c37a'], [1, '#a07a34']] : [[0, '#a87a34'], [.45, '#d4a456'], [1, '#8a6024']]) gr.addColorStop(t, s); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.globalAlpha = .06; for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < .5 ? '#5a3a10' : '#fff0c0'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 4, 2 + rnd() * 3, rnd() * 3, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (PACK[key] = t); }
// the construct's face (Session 2965, the critic's 3 Dec note: at full-body distance Fiontán's face read as the Merchant's smooth oval). OG-054's
// pilgrim has a dark, weathered bronze face in plates, deep sockets with pale lit eyes, and a set mouth. Drawn for this face, since the
// sockets and the mouth sit at its own eyes: a darker bronze with grime and verdigris, plate seams (the middle, the brow, from each socket
// down the cheek to the jaw, the jaw's line) each a dark groove with a lit edge, rivets along them, the sockets shaded round the holes, and
// the mouth a dark line with a lit lip under it. `eu` is each eye's [u, v] on the sheet, `mv` the mouth's v
function constructTex(eu, mv) { const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d'), w = 512, h = 384, rnd = seeded('mask|construct');
  const gr = x.createLinearGradient(0, 0, w * .4, h); for (const [t, s] of [[0, '#6a4622'], [.45, '#8c6230'], [1, '#4a3014']]) gr.addColorStop(t, s); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { const v = rnd(); x.globalAlpha = .05 + .07 * rnd(); x.fillStyle = v < .5 ? '#2a1a08' : v < .8 ? '#c89a58' : '#4f6a4a'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 9, 1.5 + rnd() * 5, rnd() * 3, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
  const E = eu.map(([u, v]) => [u * w, (1 - v) * h]), [eL, eR] = E[0][0] < E[1][0] ? E : [E[1], E[0]], my = (1 - mv) * h, browY = Math.min(eL[1], eR[1]) - h * .075, jawY = my + h * .13;
  // the sockets: dark round each hole, fading out over 2.4 times its width
  for (const [ex, ey] of E) { const g = x.createRadialGradient(ex, ey, 2, ex, ey, w * .085); g.addColorStop(0, 'rgba(14,8,2,.95)'); g.addColorStop(.45, 'rgba(20,12,4,.6)'); g.addColorStop(1, 'rgba(20,12,4,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(ex, ey, w * .085, h * .075, 0, 0, Math.PI * 2); x.fill(); }
  const seams = [[[w / 2, 0], [w / 2, browY]], [[w / 2, my + h * .04], [w / 2, h]], [[w * .16, browY + h * .02], [w * .32, browY], [w * .68, browY], [w * .84, browY + h * .02]],
    [[eL[0] - w * .02, eL[1] + h * .05], [eL[0] - w * .05, my], [w * .4, jawY]], [[eR[0] + w * .02, eR[1] + h * .05], [eR[0] + w * .05, my], [w * .6, jawY]], [[w * .4, jawY], [w * .6, jawY]]];
  const path = pts => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) x.lineTo(pts[k][0], pts[k][1]); };
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (const pts of seams) { x.strokeStyle = 'rgba(232,190,120,.55)'; x.lineWidth = 3; x.save(); x.translate(1.5, 2.5); path(pts); x.stroke(); x.restore(); x.strokeStyle = '#1e1206'; x.lineWidth = 5; path(pts); x.stroke(); }
  // the mouth: a set line, a lit lip under it
  x.strokeStyle = 'rgba(232,190,120,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * .43, my + 6); x.quadraticCurveTo(w / 2, my + 2, w * .57, my + 6); x.stroke();
  x.strokeStyle = '#140b03'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * .42, my + 2); x.quadraticCurveTo(w / 2, my - 3, w * .58, my + 2); x.stroke();
  // rivets along the seams, every 26 px, and round the outline
  const rivet = (rx, ry) => { x.fillStyle = '#2a1a08'; x.beginPath(); x.arc(rx + 1, ry + 1.5, 5.5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#d8b070'; x.beginPath(); x.arc(rx, ry, 4.2, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff0c8'; x.beginPath(); x.arc(rx - 1.2, ry - 1.4, 1.4, 0, Math.PI * 2); x.fill(); };
  for (const pts of seams) for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], L = Math.hypot(bx - ax, by - ay), n = Math.floor(L / 26); for (let q = 1; q < n; q++) { const t = q / n, rx = ax + (bx - ax) * t + (ay === by ? 0 : 7), ry = ay + (by - ay) * t + (ay === by ? 7 : 0); rivet(rx, ry); } }
  for (let i = 0; i < 26; i++) { const t = i / 26 * Math.PI * 2; rivet(w / 2 + Math.cos(t) * w * .27, h / 2 + Math.sin(t) * h * .47); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function buildFaceMask(P, G, heads, byName, meshes) {
  const R0 = PACK.rest, D = G.dress, kind = ['gold', 'brass', 'construct'].includes(D.mask) ? D.mask : 'brass', gold = kind === 'gold', K = MASK, head = byName['head'];
  const hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), hp = heads['head'], eyes = [heads['eye.L'], heads['eye.R']];
  const face = [], low = []; for (const i of hv) { const y = P[i * 3 + 1], z = P[i * 3 + 2], x = P[i * 3]; if (z > hp.z - .01 && Math.abs(x - hp.x) < .1) (y > hp.y - .06 ? face : y > hp.y - .12 ? low : []).push(new THREE.Vector3(x, y, z)); }
  // (Session 2844) the chin and the jaw's underside below that band join the sheet's fit and its test, so a mask to the chin lies over the chin:
  // the Merchant's gold, to the chin under his hood, had the chin's point through it; only the band above says where the chin is
  // a veil (on the head bone, in its frame) lies under the gold: its points join the face's
  const over = []; for (const m of head.children) if (m.name === 'veil') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) over.push(new THREE.Vector3(a[i] + hp.x, a[i + 1] + hp.y, a[i + 2] + hp.z)); }
  const eyeY = (eyes[0].y + eyes[1].y) / 2, c = new THREE.Vector3(hp.x, eyeY - .01, hp.z - .035);
  let chin = 9, front = -9; for (const q of face) { if (Math.abs(q.x - c.x) < .02) chin = Math.min(chin, q.y); front = Math.max(front, q.z); }
  const half = gold && over.length > 0, TOP = eyeY + .045, BOT = half ? eyeY - .04 : chin - .03, NA = K.na, NB = K.nb, A0 = K.a0, A1 = K.a1;
  const B0 = Math.atan2(BOT - c.y, front - c.z) - .05, B1 = Math.atan2(TOP - c.y, front - c.z) + .04;
  const R = Array.from({ length: NB + 1 }, () => new Float32Array(NA + 1)), binOf = q => { const d = q.clone().sub(c); return [Math.round((Math.atan2(d.x, d.z) - A0) / (A1 - A0) * NA), Math.round((Math.atan2(d.y, Math.hypot(d.x, d.z)) - B0) / (B1 - B0) * NB), d.length()]; };
  for (const q of [...face, ...low, ...over]) { const [ia, ib, L] = binOf(q); if (ib < -1 || ib > NB + 1) continue; for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) { const a = ia + da, b = ib + db; if (a < 0 || a > NA || b < 0 || b > NB) continue; R[b][a] = Math.max(R[b][a], L); } }
  for (const row of R) { let last = 0; for (let a = 0; a <= NA; a++) if (row[a]) last = row[a]; else row[a] = last; }
  const pass = (src, f) => src.map((row, b) => Float32Array.from(row, (_, a) => { const v = []; for (let db = -3; db <= 3; db++) for (let da = -3; da <= 3; da++) v.push(src[Math.min(NB, Math.max(0, b + db))][Math.min(NA, Math.max(0, a + da))]); return f(v); }));
  let S = pass(R, v => Math.max(...v)); for (let k = 0; k < 4; k++) S = pass(S, v => v.reduce((x, y) => x + y) / v.length);
  // never under a bin's own furthest point: the smoothing would take the nose's tip and the veil's folds inside the sheet
  S = S.map((row, b) => row.map((v, a) => Math.max(v, R[b][a])));
  const lift = gold ? .004 : .005, pos = [], uv = [], idx = [], dir = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  for (let b = 0; b <= NB; b++) for (let a = 0; a <= NA; a++) { const az = A0 + (A1 - A0) * a / NA, el = B0 + (B1 - B0) * b / NB, q = c.clone().addScaledVector(dir(az, el), S[b][a] + lift); pos.push(q.x, q.y, q.z); uv.push(a / NA, b / NB); }
  for (let b = 0; b < NB; b++) for (let a = 0; a < NA; a++) { const i = b * (NA + 1) + a; idx.push(i, i + 1, i + NA + 2, i, i + NA + 2, i + NA + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  // the outline and the eye-holes, at this face's own eyes
  const eu = eyes.map(e => { const d = e.clone().sub(c); return [(Math.atan2(d.x, d.z) - A0) / (A1 - A0), (Math.atan2(d.y, Math.hypot(d.x, d.z)) - B0) / (B1 - B0)]; });
  const ac = document.createElement('canvas'); ac.width = 512; ac.height = 384; { const x = ac.getContext('2d'), w = 512, h = 384; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(w / 2, h / 2, w * (gold ? .36 : .3), h * .52, 0, 0, Math.PI * 2); x.fill();
    if (gold) x.fillRect(w * .14, 0, w * .72, h * .5); x.fillStyle = '#000'; for (const [u, v] of eu) { x.beginPath(); x.ellipse(u * w, (1 - v) * h, w * .034, h * .03, 0, 0, Math.PI * 2); x.fill(); } }
  const alpha = new THREE.CanvasTexture(ac), grp = new THREE.Group(); grp.name = 'mask';
  // the construct's mouth 7.2 cm under the eyes (a man's), on the sheet's own rows; its bronze darker and duller than the brass (Session 2965)
  const cons = kind === 'construct', mv = cons ? (Math.atan2(eyeY - .072 - c.y, front - c.z) - B0) / (B1 - B0) : 0;
  const mat = new THREE.MeshStandardMaterial({ map: cons ? constructTex(eu, mv) : maskTex(kind), alphaMap: alpha, alphaTest: .5, color: 0xffffff, metalness: gold ? .5 : cons ? .5 : .45, roughness: gold ? .3 : cons ? .55 : .4, emissive: cons ? new THREE.Color(.03, .018, .006) : new THREE.Color(gold ? .16 : .1, gold ? .11 : .06, .02), side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(geo, mat); sheet.name = 'maskSheet'; grp.add(sheet); let glowTris = 0;
  // the construct's eyes: a light 2.6 cm across behind each hole, 2 mm in front of the eye; pale blue-white as OG-054 draws them (amber
  // until Session 2965, which was lost in the brass at any distance)
  if (kind === 'construct') for (const e of eyes) { const sg = new THREE.SphereGeometry(.013, 12, 8); sg.translate(e.x, e.y, e.z + .002); const gm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: sRGB(.8, .92, 1), emissive: sRGB(.7, .88, 1), emissiveIntensity: 4 })); gm.name = 'maskEye'; grp.add(gm); glowTris += sg.index.count / 3; }
  // its numbers: face points in front of the sheet inside its outline (none should be), the sheet's least gap to the face there
  const inside = (az, el) => { const u = (az - A0) / (A1 - A0), v = (el - B0) / (B1 - B0); if (u < 0 || u > 1 || v < 0 || v > 1) return false; const ex = (u - .5) / (gold ? .36 : .3), ey = (.5 - v) / .52, inOval = ex * ex + ey * ey < 1 || (gold && u > .14 && u < .86 && v > .5); if (!inOval) return false; return !eu.some(([eU, eV]) => ((u - eU) / .034) ** 2 + ((v - eV) / .03) ** 2 < 1); };
  let through = 0, tested = 0, gap = 9; for (const q of [...face, ...low, ...over]) { const d = q.clone().sub(c), az = Math.atan2(d.x, d.z), el = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (!inside(az, el)) continue;
    const a = Math.round((az - A0) / (A1 - A0) * NA), b = Math.round((el - B0) / (B1 - B0) * NB); tested++; const g2 = S[b][a] + lift - d.length(); gap = Math.min(gap, g2); if (g2 < .001) through++; }
  for (const m of grp.children) { m.geometry.translate(-hp.x, -hp.y, -hp.z); m.castShadow = true; } head.add(grp);
  const tris = geo.index.count / 3 + glowTris;
  return { mesh: grp, stats: { kind, tris, glowTris, through, tested, gap: +gap.toFixed(4), overVeil: over.length, top: +(TOP - eyeY).toFixed(3), bottom: +(BOT - eyeY).toFixed(3), draws: grp.children.length } };
}

// ── hoop earrings (Session 995, L1; OG-044 and OG-056: the Aurennais' coin and hoop jewellery) ──
// A thin ring of gold or bronze through each earlobe. The lobe is the lowest point of the ear on the unmorphed body (the outer ear
// stands past 7.3 cm from the middle between 68 and 75 cm up the rest mesh), carried to the morphed head by its index. The hoop hangs from it in the plane of the head's side, its top 2 mm into the lobe, carried rigid by the head bone
function buildEarrings(P, G, heads, byName) {
  const R0 = PACK.rest, D = G.dress, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), man = (G.g ?? .5) > .5;
  const r = man ? .009 : .0125, tube = man ? .0011 : .0013, metal = new THREE.MeshStandardMaterial({ color: sRGB(...D.earrings), metalness: .85, roughness: .28 });
  const grp = new THREE.Group(); grp.name = 'earrings'; const out = []; let near = 0, lobes = [];
  for (const sg of [-1, 1]) { const ear = hv.filter(i => R0[i * 3] * sg > .073 && R0[i * 3 + 1] > .68 && R0[i * 3 + 1] < .75 && R0[i * 3 + 2] > .03 && R0[i * 3 + 2] < .065);
    let lobe = ear[0]; for (const i of ear) if (R0[i * 3 + 1] < R0[lobe * 3 + 1]) lobe = i;
    const L = new THREE.Vector3(P[lobe * 3] - sg * .002, P[lobe * 3 + 1] + .002, P[lobe * 3 + 2]), C = L.clone().add(new THREE.Vector3(0, -r, 0)); lobes.push(L);
    const g = new THREE.TorusGeometry(r, tube, 8, 36); g.rotateY(Math.PI / 2); g.translate(C.x, C.y, C.z);
    // nothing of the head or the neck within 1.5 mm of the ring, below its top third (which goes through the lobe)
    const pa = g.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k); if (y > C.y + r * .4) continue; const x = pa.getX(k), z = pa.getZ(k);
      for (const i of hv) { const dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < .0015 ** 2) { near++; break; } } }
    g.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z); const m = new THREE.Mesh(g, metal); m.castShadow = true; grp.add(m); out.push(m); }
  byName['head'].add(grp);
  return { mesh: grp, stats: { near, r, drop: +(lobes[0].y - 2 * r - heads['head'].y).toFixed(3), lobes: lobes.map(v => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]), apart: +lobes[0].distanceTo(lobes[1]).toFixed(3), tris: out.reduce((a, m) => a + m.geometry.index.count / 3, 0) } };
}

// ── the eyepatch (Session 1079, L1; OG-001's extras strip, "the disabled (an eyepatch, scars)") ──
// An oval of black or brown leather 5 by 3.8 cm (4.6 by 3.5 on a woman) over the lost eye, on a cord round the head. The face under
// it is read by rays straight in onto the morphed face, and the leather spans the socket as a stiff patch does: its middle stands
// 1.5 mm off the face's highest points within 7 mm, smoothed, and it comes down to 1 mm off the skin at its edge, where a rim 2.5 mm
// deep closes it to the face. Its face is drawn in a canvas: grain, a rolled edge, a stitch line 4 mm in. The cord is one loop in a
// plane through the patch's inner top corner and its outer edge and over the far temple, so it rises across the forehead to the far
// side and passes over the near ear: round the plane it lies on the outermost of the skin, the scalp, the hair, the brows and the
// patch, 0.4 mm off. Both are carried rigid by the head bone; the lost eye's ball is not built
const PATCH_TEX = () => PACK.patchTex || (PACK.patchTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), rnd = seeded('patch');
  x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { const v = 170 + rnd() * 70 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2); }
  const g = x.createRadialGradient(128, 128, 96, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.75, 'rgba(255,255,255,.35)'); g.addColorStop(.9, 'rgba(60,60,60,.5)'); g.addColorStop(1, 'rgba(40,40,40,.8)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#f0f0f0'; x.lineWidth = 3; x.setLineDash([7, 6]); x.beginPath(); x.arc(128, 128, 109, 0, 7); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
function buildEyepatch(P, G, heads, byName, meshes) {
  const R0 = PACK.rest, D = G.dress, side = D.eyepatchSide === 'R' ? 'r' : 'l', man = (G.g ?? .5) > .5, V = (a, i) => new THREE.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
  const L = [...new Set(PACK.G[`helper-${side}-eye`])], c = new THREE.Vector3(); for (const i of L) c.add(V(P, i)); c.divideScalar(L.length); const sx = Math.sign(c.x) || 1;
  const A = man ? .025 : .023, B = man ? .019 : .0175, cx = c.x + sx * .002, cy = c.y + .003;
  // the face in front of the eye: every triangle of the body near it, and the frontmost hit of a ray straight in
  const I = PACK.G['body'], tris = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], d = I[t + 2]; if ([a, b, d].every(i => Math.abs(P[i * 3] - cx) < A + .02 && Math.abs(P[i * 3 + 1] - cy) < B + .02 && P[i * 3 + 2] > c.z - .04)) tris.push(a, b, d); }
  // (Session 1303) the triangles binned by their bounds in 2 mm cells, so a ray reads only those that can hold it: the same hits, and
  // the same highest of them, as reading them all (up to 290 ms an eyepatch)
  const BC = .002, PAD = 1e-5; let bx0 = 9, by0 = 9, bx1 = -9, by1 = -9; for (const i of tris) { bx0 = Math.min(bx0, P[i * 3]); bx1 = Math.max(bx1, P[i * 3]); by0 = Math.min(by0, P[i * 3 + 1]); by1 = Math.max(by1, P[i * 3 + 1]); }
  const bnx = Math.max(1, Math.ceil((bx1 - bx0 + 2 * PAD) / BC)), bny = Math.max(1, Math.ceil((by1 - by0 + 2 * PAD) / BC)), bins = Array.from({ length: bnx * bny }, () => []);
  const bcell = (v, v0, nn) => Math.max(0, Math.min(nn - 1, Math.floor((v - v0 + PAD) / BC)));
  for (let t = 0; t < tris.length; t += 3) { const xs = [0, 1, 2].map(k => P[tris[t + k] * 3]), ys = [0, 1, 2].map(k => P[tris[t + k] * 3 + 1]);
    const i0 = bcell(Math.min(...xs) - PAD, bx0, bnx), i1 = bcell(Math.max(...xs) + PAD, bx0, bnx), j0 = bcell(Math.min(...ys) - PAD, by0, bny), j1 = bcell(Math.max(...ys) + PAD, by0, bny);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) bins[j * bnx + i].push(t); }
  const rayZ = (x, y) => { let best = -9; if (!tris.length || x < bx0 - PAD || x > bx1 + PAD || y < by0 - PAD || y > by1 + PAD) return best;
    for (const t of bins[bcell(y, by0, bny) * bnx + bcell(x, bx0, bnx)]) { const a = tris[t] * 3, b = tris[t + 1] * 3, d = tris[t + 2] * 3, ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], dx = P[d], dy = P[d + 1];
      const det = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy); if (Math.abs(det) < 1e-12) continue; const u = ((by - dy) * (x - dx) + (dx - bx) * (y - dy)) / det, v = ((dy - ay) * (x - dx) + (ax - dx) * (y - dy)) / det, w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; best = Math.max(best, u * P[a + 2] + v * P[b + 2] + w * P[d + 2]); } return best; };
  // a 1 mm grid over the patch and 8 mm round it: the face (gaps filled from their neighbours), its highest within 7 mm, smoothed
  const h = .001, M = .008, nx = Math.round(2 * (A + M) / h) + 1, ny = Math.round(2 * (B + M) / h) + 1, x0 = cx - A - M, y0 = cy - B - M, F = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = rayZ(x0 + i * h, y0 + j * h);
  for (let pass = 0; pass < 6; pass++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (F[j * nx + i] < -1) { let s = 0, n = 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && F[jj * nx + ii] > -1) { s += F[jj * nx + ii]; n++; } } if (n) F[j * nx + i] = s / n; }
  // (Session 1303: the disc read as its rows, each row's highest over its half-width found once per half-width; the same highest)
  const Hd = new Float32Array(nx * ny), R = 7, half = []; for (let dj = -R; dj <= R; dj++) { let w = 0; while ((w + 1) * (w + 1) + dj * dj <= R * R) w++; half.push(w); }
  const rowMax = new Map(); for (const w of new Set(half)) { const o = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let m = -9; for (let ii = Math.max(0, i - w); ii <= Math.min(nx - 1, i + w); ii++) m = Math.max(m, F[j * nx + ii]); o[j * nx + i] = m; } rowMax.set(w, o); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let m = -9; for (let dj = -R; dj <= R; dj++) { const jj = j + dj; if (jj >= 0 && jj < ny) m = Math.max(m, rowMax.get(half[dj + R])[jj * nx + i]); } Hd[j * nx + i] = m; }
  let Hs = Hd; for (let pass = 0; pass < 3; pass++) { const o = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0, n = 0; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) { s += Hs[jj * nx + ii]; n++; } } o[j * nx + i] = s / n; } Hs = o; }
  const samp = (G2, x, y) => { const fi = Math.max(0, Math.min(nx - 1.001, (x - x0) / h)), fj = Math.max(0, Math.min(ny - 1.001, (y - y0) / h)), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    return G2[j * nx + i] * (1 - u) * (1 - v) + G2[j * nx + i + 1] * u * (1 - v) + G2[(j + 1) * nx + i] * (1 - u) * v + G2[(j + 1) * nx + i + 1] * u * v; };
  const NR = 12, NS = 56, pos = [], uv = [], idx = [], at = (r, th) => { const x = cx + A * r * Math.cos(th), y = cy + B * r * Math.sin(th), f = rayZ(x, y) > -1 ? rayZ(x, y) : samp(F, x, y), top = Math.max(samp(Hs, x, y), f) + .0015, k = 1 - r ** 4;
    return new THREE.Vector3(x, y, f + .001 + (top - f - .001) * k); };
  for (let ri = 0; ri <= NR; ri++) for (let s = 0; s <= NS; s++) { const r = ri / NR, th = s / NS * Math.PI * 2, p = at(r, th); pos.push(p.x, p.y, p.z); uv.push(.5 + .5 * r * Math.cos(th) * -sx, .5 + .5 * r * Math.sin(th)); }
  for (let ri = 0; ri < NR; ri++) for (let s = 0; s < NS; s++) { const a = ri * (NS + 1) + s, b = a + NS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  // the rim: from the edge 2.5 mm straight back into the face
  const e0 = NR * (NS + 1), r0 = pos.length / 3; for (let s = 0; s <= NS; s++) { const k = (e0 + s) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2] - .0025); uv.push(uv[(e0 + s) * 2], uv[(e0 + s) * 2 + 1]); }
  for (let s = 0; s < NS; s++) { const a = e0 + s, b = r0 + s; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const leather = new THREE.MeshStandardMaterial({ color: sRGB(...D.eyepatch), map: PATCH_TEX(), roughness: .72, metalness: 0 });
  // what the patch stands over: the lowest it is off the face inside its edge, and any point of the face in front of it
  let gap = 9, through = 0; for (let ri = 1; ri < NR; ri++) for (let s = 0; s < NS; s++) { const k = (ri * (NS + 1) + s) * 3, f = rayZ(pos[k], pos[k + 1]); if (f > -1) gap = Math.min(gap, pos[k + 2] - f); }
  const hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6));
  for (const i of hv) { const x = P[i * 3], y = P[i * 3 + 1], rr = ((x - cx) / A) ** 2 + ((y - cy) / B) ** 2; if (rr < .9 && P[i * 3 + 2] > at(Math.sqrt(rr), Math.atan2((y - cy) / B, (x - cx) / A)).z) through++; }
  // the cord: a loop in the plane through the inner top corner, the outer edge and a point over the far temple
  const edge = (r, th) => at(r, th), Ain = edge(.9, Math.atan2(.8, -sx * .6) ), Aout = edge(.97, Math.atan2(.3, sx * .954));
  const bb = new THREE.Box3(); for (const i of hv) if (R0[i * 3 + 1] > .74) bb.expandByPoint(V(P, i)); const hc = bb.getCenter(new THREE.Vector3());
  const Q = new THREE.Vector3(hc.x - sx * .08, c.y + .052, hc.z + .004), n = Aout.clone().sub(Ain).cross(Q.clone().sub(Ain)).normalize();
  const O = hc.clone().addScaledVector(n, -hc.clone().sub(Ain).dot(n)), u = Ain.clone().add(Aout).multiplyScalar(.5).sub(O); u.addScaledVector(n, -u.dot(n)).normalize(); const w = n.clone().cross(u);
  const cloud = []; for (const i of hv) cloud.push(V(P, i)); for (let k = 0; k < pos.length; k += 3) cloud.push(new THREE.Vector3(pos[k], pos[k + 1], pos[k + 2]));
  const card = new Uint8Array(1 << 20); for (const m of meshes) if (/^(scalp|hair|brows)/.test(m.name)) { const a = m.geometry.attributes.position.array, ix = m.name === 'scalp' ? [...new Set(m.geometry.index.array)] : null;
    if (ix) for (const i of ix) cloud.push(V(a, i)); else for (let k = 0; k < a.length; k += 3) { if (/^hair/.test(m.name)) card[cloud.length] = 1; cloud.push(new THREE.Vector3(a[k], a[k + 1], a[k + 2])); } }
  // keep only what lies within 6 mm of the plane, as radius and angle round O in it
  const NP = 144, RHO = .0045, CR = man ? .0016 : .0014, rad = new Float32Array(NP).fill(-1), TAU = Math.PI * 2, near = [];
  for (const p of cloud) { const d = p.clone().sub(O), off = d.dot(n); if (Math.abs(off) > .006) continue; const a = d.dot(u), b = d.dot(w); near.push([Math.atan2(b, a), Math.hypot(a, b), off, p]); }
  // (Session 1303) each point is offered only to the angles it can reach, within asin(RHO / r) of its own and a hundredth over: the
  // same test then decides, so the same points count
  const cand = Array.from({ length: NP }, () => []); for (const q of near) { const [ang, r] = q, wd = (r > RHO ? Math.asin(RHO / r) : Math.PI / 2) + .01, k0 = Math.floor((ang - wd) / TAU * NP), k1 = Math.ceil((ang + wd) / TAU * NP);
    for (let k = Math.max(k0, k1 - NP + 1); k <= k1; k++) cand[((k % NP) + NP) % NP].push(q); }
  for (let k = 0; k < NP; k++) { const ph = k / NP * TAU, cs = Math.cos(ph), sn = Math.sin(ph); for (const [ang, r] of cand[k]) { let da = Math.abs(ang - ph) % TAU; if (da > Math.PI) da = TAU - da; if (r * Math.sin(Math.min(da, Math.PI / 2)) < RHO && da < Math.PI / 2) rad[k] = Math.max(rad[k], r * Math.cos(da)); } }
  for (let k = 0; k < NP; k++) if (rad[k] < 0) rad[k] = Math.max(rad[(k + NP - 1) % NP], rad[(k + 1) % NP], .06);
  const rs = Array.from(rad, (r, k) => { let s = 0; for (let d = -2; d <= 2; d++) s += rad[(k + d + NP) % NP]; return Math.max(r, s / 5); });
  const line = []; for (let k = 0; k <= NP; k++) { const ph = (k % NP) / NP * TAU; line.push(O.clone().addScaledVector(u, Math.cos(ph) * (rs[k % NP] + CR + .0004)).addScaledVector(w, Math.sin(ph) * (rs[k % NP] + CR + .0004))); }
  const cg = turnOut(tubeGeom(line, line.map(() => CR), 6)), cord = new THREE.MeshStandardMaterial({ color: sRGB(...D.eyepatch).multiplyScalar(1.15), roughness: .7 });
  // what the cord passes through (the skin, the patch, the scalp and the brows; the hair's cards apart), how far over the far
  // eye's middle it runs on the forehead
  // (Session 1303) the segments hashed by their bounds grown by the cord's radius, in 5 mm cells: a point within the radius of one is
  // in its cells, so reading those alone finds the same points through
  const SC = .005, sgrid = new Map(), skey = (i, j, k) => (i * 4096 + j) * 4096 + k, sc = v => Math.floor(v / SC);
  for (let k = 0; k < NP; k++) { const a = line[k], b = line[k + 1], g = CR + .0005; for (let i = sc(Math.min(a.x, b.x) - g); i <= sc(Math.max(a.x, b.x) + g); i++) for (let j = sc(Math.min(a.y, b.y) - g); j <= sc(Math.max(a.y, b.y) + g); j++) for (let l = sc(Math.min(a.z, b.z) - g); l <= sc(Math.max(a.z, b.z) + g); l++) { const key = skey(i, j, l); if (!sgrid.has(key)) sgrid.set(key, []); sgrid.get(key).push(k); } }
  const segD = p => { let m = 9; for (const k of sgrid.get(skey(sc(p.x), sc(p.y), sc(p.z))) || []) { const a = line[k], b = line[k + 1], ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); m = Math.min(m, p.distanceTo(a.clone().addScaledVector(ab, t))); } return m; };
  let cut = 0, hairCut = 0; cloud.forEach((p, i) => { if (Math.abs(p.clone().sub(O).dot(n)) > .004) return; if (segD(p) < CR) card[i] ? hairCut++ : cut++; });
  const far = [...new Set(PACK.G[`helper-${side === 'l' ? 'r' : 'l'}-eye`])], fc = new THREE.Vector3(); for (const i of far) fc.add(V(P, i)); fc.divideScalar(far.length);
  let overFar = 9; for (const p of line) if (Math.abs(p.x - fc.x) < .012 && p.z > fc.z - .02) overFar = Math.min(overFar, p.y - fc.y);
  const grp = new THREE.Group(); grp.name = 'eyepatch'; for (const [geo, mat, nm] of [[g, leather, 'patch'], [cg, cord, 'patchCord']]) { geo.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z); const m = new THREE.Mesh(geo, mat); m.name = nm; m.castShadow = true; grp.add(m); }
  byName['head'].add(grp);
  return { mesh: grp, stats: { side: side.toUpperCase(), size: [+(2 * A).toFixed(3), +(2 * B).toFixed(3)], gap: +gap.toFixed(4), through, cordCut: cut, cordHair: hairCut, overFarEye: +overFar.toFixed(3), tilt: +(Math.acos(Math.abs(n.y)) * 180 / Math.PI).toFixed(1), tris: idx.length / 3 + cg.index.count / 3 } };
}

// ── the coin necklace (Session 1003, L1; OG-044 and OG-056: the Aurennais' coin and hoop jewellery) ──
// A thin metal chain round the base of the neck, lying on whatever is worn there (the skin, a tunic's collar, a sash, a wrap's
// tail), with coins hung from its front half on small rings. The chain is found by rays from inside the neck: level at the nape,
// down onto the shoulders' tops at the sides, steeply down onto the breastbone in front, each ray's last point of what is worn
// within 8 mm of it (the hair, the beard and a raised hood are not under it). Each coin hangs from its ring down the surface, its
// centre found by rays too, a little lower, so its face lies on the chest and not across it. Carried rigid by the chest bone.
// A long chain (`necklaceDrop`, metres further down in front; Session 2981, OG-054's Veiled Merchant): the same loop, its front let
// down onto the breast, lying under a cloak (the mantle is not under it) and worn under a raised hood, whose front it falls clear of;
// it is heavier (3.2 mm) and carries five pieces, a medallion of 3.4 cm in the middle and two pendants of 1.6 cm either side
const COIN_TEX = () => PACK.coinTex || (PACK.coinTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#b0b0b0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 57, 0, 7); x.stroke();
  x.fillStyle = '#e8e8e8'; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; x.beginPath(); x.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 2.6, 0, 7); x.fill(); }
  // the stamp: a ring of eight short rays round a boss, struck a little off centre as hand-struck coins are
  x.strokeStyle = '#efefef'; x.lineWidth = 5; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2; x.beginPath(); x.moveTo(66 + Math.cos(a) * 14, 62 + Math.sin(a) * 14); x.lineTo(66 + Math.cos(a) * 30, 62 + Math.sin(a) * 30); x.stroke(); }
  x.fillStyle = '#f4f4f4'; x.beginPath(); x.arc(66, 62, 9, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); return t; })());
function buildNecklace(G, body, byName, meshes, root) {
  const D = G.dress, man = (G.g ?? .5) > .5, chest = byName['spine03'] || byName['spine04'], drop = Math.max(0, +D.necklaceDrop || 0);
  const neck = new THREE.Vector3().setFromMatrixPosition(byName['neck01'].matrixWorld);
  // what it lies on, read across every triangle near the neck at 15 points (a tunic's points are a few centimetres apart, and
  // between the breast and the collar its cloth is hollow, so its triangles stand out past its points): the body and what is
  // skinned over it, not the hair, the beard or a hood; and the points of what is carried rigid there (a sash, a bodice's lacing)
  const box = (x, y) => y > neck.y - .24 - drop && y < neck.y + .06 && Math.abs(x - neck.x) < .27, CPa = [], under = drop ? /^(beard|moust|brows|scalp|hood|hair|cloak)/ : /^(beard|moust|brows|scalp|hood|hair)/;
  for (const m of meshes) { if (!m.isSkinnedMesh || under.test(m.name)) continue; const X = m === body ? posedBody(m) : posedOf(m), I = m === body ? PACK.G['body'] : m.geometry.index.array;
    for (let t = 0; t < I.length; t += 3) { const A = I[t] * 3, B = I[t + 1] * 3, Cc = I[t + 2] * 3; if (!box(X[A], X[A + 1]) && !box(X[B], X[B + 1]) && !box(X[Cc], X[Cc + 1])) continue;
      for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb; CPa.push(X[A] * wa + X[B] * wb + X[Cc] * wc, X[A + 1] * wa + X[B + 1] * wb + X[Cc + 1] * wc, X[A + 2] * wa + X[B + 2] * wb + X[Cc + 2] * wc); } } }
  root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.userData.shield || drop && /^(cloak|hood|brooch)/.test(m.name)) return; const a = m.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (box(v.x, v.y)) CPa.push(v.x, v.y, v.z); } });
  const CP = Float32Array.from(CPa), clouds = [{ X: CP, ids: null }];
  const NR = 120, RHO = .012, CR = drop ? .0016 : man ? .0011 : .0009, OFF = CR + .001;
  // the neck's own middle, 3 to 6 cm over the neck bone's head (which sits at its back, under the shoulders' line): the middle of
  // the skin's points in that slab
  const PB = posedBody(body), ax = new THREE.Vector3(); let na = 0; for (const i of bodyV()) { const y = PB[i * 3 + 1] - neck.y; if (y > .03 && y < .06 && Math.abs(PB[i * 3] - neck.x) < .09) { ax.x += PB[i * 3]; ax.z += PB[i * 3 + 2]; na++; } } ax.divideScalar(na || 1);
  // a ray from outside, round the neck by phi (0 in front), aimed in at the neck's base: level at the throat (dropping in a U from the sides to
  // 7.5 cm under the neck bone's head in front, 8.5 on a woman, onto the breastbone) and at the nape (1 cm over it), and down from up to 60 degrees above onto the shoulders'
  // tops at the sides, 6.5 cm out from the middle. The chain lies where it meets the first thing worn there; the head and the jaw
  // (more than 5 cm over the neck bone) are not under it
  const radial = ph => new THREE.Vector3(Math.sin(ph), 0, Math.cos(ph));
  const aimAt = (ph, dy = 0) => { const f = (1 + Math.cos(ph)) / 2, s = Math.sin(ph) ** 2; return new THREE.Vector3(ax.x, neck.y + .01 - .04 * f - ((man ? .045 : .055) + drop) * Math.max(0, Math.cos(ph)) ** 1.5 + dy, ax.z).addScaledVector(radial(ph), .065 * s); };
  const inAt = ph => { const al = 1.05 * Math.sin(ph) ** 2; return radial(ph).multiplyScalar(-Math.cos(al)).add(new THREE.Vector3(0, -Math.sin(al), 0)); };
  // each ray starts out in the air: 25 cm out where it is level (a tunic stands up to 3.5 cm off a woman's breast), 10 cm where it
  // comes down onto the shoulders, so it passes under the ears and any hoops in them
  const back = ph => .25 - .15 * Math.sin(ph) ** 2;
  const hitOf = (T, d, ph) => { const o = T.clone().addScaledVector(d, -back(ph)); let first = 9; eachPoint(clouds, (x, y, z) => { if (y > neck.y + .05) return; const dx = x - o.x, dy = y - o.y, dz = z - o.z, dd = dx * d.x + dy * d.y + dz * d.z; if (dd <= 0 || dd > .25 || dd >= first) return;
    if (Math.hypot(dx - d.x * dd, dy - d.y * dd, dz - d.z * dd) < RHO) first = dd; }); return first < 9 ? o.addScaledVector(d, first) : null; };
  const rays = []; for (let k = 0; k < NR; k++) { const ph = k / NR * Math.PI * 2, d = inAt(ph), T = aimAt(ph), h = hitOf(T, d, ph); rays.push({ ph, d, hit: h || T.clone(), missed: !h }); }
  // A chain hangs taut over hollows: the points are smoothed round the loop, then each is set back out along its ray to its
  // clearance over what it met wherever the smoothing took it in
  const missed = rays.filter(r => r.missed).length, hits = rays.map(r => r.hit), P0 = hits.map((h, k) => h.clone().addScaledVector(rays[k].d, -OFF));
  for (let it = 0; it < 12; it++) { const p = P0.map(v => v.clone()); for (let k = 0; k < NR; k++) { P0[k].copy(p[(k + NR - 1) % NR]).add(p[k]).add(p[k]).add(p[(k + 1) % NR]).multiplyScalar(.25);
    const out = rays[k].d.clone().negate(), t = P0[k].clone().sub(hits[k]).dot(out); if (t < OFF) P0[k].addScaledVector(out, OFF - t); } }
  // the smoothing slides points along the surface as well as off it, so three last passes (smoothed again between them) set each back
  // out against a fresh ray through where it now is, not the one it was found by
  for (let it = 0; it < 3; it++) { if (it) { const p = P0.map(v => v.clone()); for (let k = 0; k < NR; k++) P0[k].copy(p[(k + NR - 1) % NR]).add(p[k]).add(p[k]).add(p[(k + 1) % NR]).multiplyScalar(.25); } for (let k = 0; k < NR; k++) { const d = rays[k].d, o = P0[k].clone().addScaledVector(d, -back(rays[k].ph)), h = hitOf(o.clone().addScaledVector(d, back(rays[k].ph)), d, rays[k].ph); if (!h) continue;
    const t = P0[k].clone().sub(h).dot(d.clone().negate()); if (t < OFF) P0[k].addScaledVector(d, -(OFF - t)); } }
  const pts = P0, metal = new THREE.MeshStandardMaterial({ color: sRGB(...D.necklace), metalness: .85, roughness: .32 });
  const line = [...pts, pts[0], pts[1]], chain = new THREE.Mesh(turnOut(tubeGeom(line, line.map(() => CR), 6)), metal); chain.name = 'necklaceChain'; chain.userData.axis = { line, sides: 6 }; chain.castShadow = true;
  const grp = new THREE.Group(); grp.name = 'necklace'; grp.add(chain);
  // the coins: along the front half, every 2.2 cm (2.4 on a man) of chain, the middle one larger
  const arc = [0]; for (let k = 1; k <= NR; k++) arc.push(arc[k - 1] + pts[k - 1].distanceTo(pts[k % NR])); const total = arc[NR];
  const front = [], step = drop ? .024 : man ? .024 : .022, n = drop ? 5 : man ? 7 : 9, half = (n - 1) / 2; for (let j = -half; j <= half; j++) { let s = (j * step + total) % total, k = 0; while (arc[k + 1] < s) k++; front.push({ k, f: (s - arc[k]) / (arc[k + 1] - arc[k]), mid: j === 0 }); }
  const coinMat = new THREE.MeshStandardMaterial({ color: sRGB(...D.necklace), metalness: .9, roughness: .38, map: COIN_TEX(), bumpMap: COIN_TEX(), bumpScale: 1.2 });
  const coins = []; let tris = chain.geometry.index.count / 3, stacked = 0, hangErr = 0;
  for (const c of front) { const P = pts[c.k].clone().lerp(pts[(c.k + 1) % NR], c.f), ph = rays[c.k].ph + c.f * (2 * Math.PI / NR), r = drop ? (c.mid ? .017 : .008) : c.mid ? (man ? .011 : .012) : (man ? .0085 : .009), T = drop && c.mid ? .002 : .0012, hang = r + (drop && c.mid ? .006 : .0035);
    // the coin's centre: the ray a little further down that lands hang below the ring, pushed out by the coin's half-thickness and 0.7 mm
    // (the last one short of it: where the surface steps, as onto the shoulder's top, the one past it can be far off)
    let Q = null, lo = 0, hi = .12; for (let it = 0; it < 14; it++) { const dh = (lo + hi) / 2, d = inAt(ph), q = hitOf(aimAt(ph, -dh), d, ph); if (!q) { hi = dh; continue; } q.addScaledVector(d, -(T / 2 + .0007)); if (q.distanceTo(P) < hang) { lo = dh; Q = q; } else hi = dh; }
    if (!Q) Q = P.clone().add(new THREE.Vector3(0, -hang, 0)); hangErr = Math.max(hangErr, Math.abs(Q.distanceTo(P) - hang));
    const tan = pts[(c.k + 1) % NR].clone().sub(pts[c.k]).normalize(), up = P.clone().sub(Q).normalize(), N = tan.clone().cross(up).normalize(); if (N.dot(radial(ph)) < 0) N.negate();
    // set out along its face until nothing it lies on comes up within its rim to its back and 0.7 mm
    for (let it = 0; it < 3; it++) { let deep = -1; eachPoint(clouds, (x, y, z) => { const dx = x - Q.x, dy = y - Q.y, dz = z - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < -.03 || hh > .02) return; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) > r) return; deep = Math.max(deep, hh + T / 2 + .0007); }); if (deep <= 0) break; Q.addScaledVector(N, deep); }
    // where the chain runs steeply down the coins hang close: one that would cover the coin before it lies over it, as scales do
    let lifted = 0; for (const o2 of coins) if (o2.Q.distanceTo(Q) < o2.r + r + .001) { const dz = Q.clone().sub(o2.Q).dot(N); if (dz < T + .0005) { Q.addScaledVector(N, T + .0005 - dz); lifted = 1; } } stacked += lifted;
    const g = new THREE.CylinderGeometry(r, r, T, 28, 1); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, coinMat); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(N).normalize(), up, N)); m.position.copy(Q); m.castShadow = true; grp.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.0026, .0006, 5, 12), metal); ring.position.copy(P).addScaledVector(up, -.0026); ring.lookAt(ring.position.clone().add(tan)); grp.add(ring);
    tris += g.index.count / 3 + ring.geometry.index.count / 3; coins.push({ Q, N, up, r, T }); }
  // the promises: nothing of what it lies on comes up through a coin (within its rim, from 3 cm behind its face to its back)
  // or through the chain (within its radius and a step along it); and how low the lowest coin hangs under the neck's base
  let coinIn = 0, coinTested = 0, chainIn = 0, chainTested = 0, low = 9, gapMin = 1;
  for (const k of coins) { low = Math.min(low, k.Q.y - k.r); let near = 1; eachPoint(clouds, (x, y, z) => { const dx = x - k.Q.x, dy = y - k.Q.y, dz = z - k.Q.z, h = dx * k.N.x + dy * k.N.y + dz * k.N.z; if (h < -.03 || h > .01) return; const pr = Math.hypot(dx - k.N.x * h, dy - k.N.y * h, dz - k.N.z * h); if (pr > k.r) return; coinTested++; if (h > -k.T / 2) coinIn++; else near = Math.min(near, -k.T / 2 - h); }); gapMin = Math.min(gapMin, near); }
  for (let k = 0; k < NR; k++) { const p = pts[k], d = rays[k].d.clone().negate(); eachPoint(clouds, (x, y, z) => { const dx = x - p.x, dy = y - p.y, dz = z - p.z; if (Math.abs(dx) > .01 || Math.abs(dy) > .01 || Math.abs(dz) > .01) return; const h = dx * d.x + dy * d.y + dz * d.z; if (h < -.02 || Math.hypot(dx - d.x * h, dy - d.y * h, dz - d.z * h) > RHO * .5) return; chainTested++; if (h > -CR) chainIn++; }); }
  let overlap = 0; for (let a = 0; a < coins.length; a++) for (let b = a + 1; b < coins.length; b++) if (coins[a].Q.distanceTo(coins[b].Q) < coins[a].r + coins[b].r && Math.abs(coins[b].Q.clone().sub(coins[a].Q).dot(coins[b].N)) < coins[a].T) overlap++;
  root.add(grp); chest.attach(grp);
  return { mesh: grp, stats: { coins: coins.length, length: +total.toFixed(3), drop: +(neck.y - low).toFixed(3), nape: +(neck.y - pts[NR / 2].y).toFixed(3), coinIn, coinTested, gap: +gapMin.toFixed(4), chainIn, chainTested, overlap, stacked, hangErr: +hangErr.toFixed(4), missed, tris, neck: neck.toArray().map(v => +v.toFixed(3)) } };
}

// ── coins hanging from the belt (Session 1004, L1; OG-056's tooled leather belt with hanging coins) ──
// A row of small struck coins, each on a ring from the belt's lower edge across the front of the body, lying on what is worn
// under it (the tunic's skirt, a long skirt, mail). The edge is the belt's own points at the bottom of what is drawn of it (rest
// y .135 to .15), the furthest out in each direction round the body; each coin's centre is found by a level ray from outside, a
// coin's hang under the ring, and is set out along its face until nothing comes up within its rim. Carried rigid by the hips' bone
// sandals (Session 1015; OG-056: leather sandals with ankle straps). The straps are a leather shell 2.5 mm off the bare foot's
// own skin, cut in the shader on the rest body (u across the foot from its middle line at rest |x| .222, outward positive):
// an ankle strap 1.6 cm wide round the narrowest of the ankle, a strap 1.7 cm wide over the ball of the foot behind the toes,
// one down the instep between them, and one up the back of the heel; nothing of it below the sole's top
const SANDAL_KEEP = '(vB.y > -.81 && ((vB.y > -.728 && vB.y < -.712) || (vB.z > .104 && vB.z < .121) || (abs(abs(vB.x) - .222) < .0065 && vB.z > .02 && vB.z < .115 && vB.y > -.8 && vB.y < -.712) || (abs(abs(vB.x) - .222) < .009 && vB.z < -.02 && vB.y < -.712)))';
const SANDAL_HOLE = `!${SANDAL_KEEP}`;
// the soles: for each foot, the posed body's points along its bottom (rest y under -.795), their outline round the foot's
// line from heel to toe (a convex hull in the ground plane) set out 4 mm, made a slab 1.4 cm deep, 1 cm under the foot's
// lowest point and 4 mm up its sides; rigid, carried by the foot's bone. The person then stands on the soles: the ground is
// otherwise read off the boots' shell (the tights' helper), which runs 2.6 cm under the bare foot. Its numbers: the slab, the
// foot's bottom points inside the outline, how far in from its edge the nearest is, the triangles, the ground
function buildSoles(G, body, byName, meshes, root) {
  const R0 = PACK.rest, PP = posedBody(body), out = { tris: 0, feet: [] }, body0 = PACK.body0 || (PACK.body0 = [...new Set(PACK.G['body'])]);
  const mat = new THREE.MeshStandardMaterial({ color: sRGB(...G.dress.sandals).multiplyScalar(.55), roughness: .7 });
  for (const [side, sg] of [['+x', 1], ['-x', -1]]) { const foot = body0.filter(i => R0[i * 3] * sg > .1 && R0[i * 3 + 1] < -.795);
    if (!foot.length) continue; const pts = foot.map(i => [PP[i * 3], PP[i * 3 + 2]]); let y0 = 1e9; for (const i of foot) y0 = Math.min(y0, PP[i * 3 + 1]);
    // the outline: Andrew's monotone chain, then each corner set out along the mean of its two edges' normals
    const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const p of s) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of [...s].reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    const H = lo.slice(0, -1).concat(hi.slice(0, -1)), n = H.length, OUT = .004, ring = H.map((p, k) => { const a = H[(k + n - 1) % n], b = H[(k + 1) % n];
      const n1 = [p[1] - a[1], a[0] - p[0]], n2 = [b[1] - p[1], p[0] - b[0]], l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1, m = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2], lm = Math.hypot(...m) || 1;
      // the hull runs counter-clockwise in (x, z), so each edge's normal (dz, -dx) points out
      return [p[0] + m[0] / lm * OUT, p[1] + m[1] / lm * OUT]; });
    const yb = y0 - .01, yt = y0 + .004, pos = [], idx = []; out.ground = Math.min(out.ground ?? 9, yb);
    for (const [x, z] of ring) pos.push(x, yb, z, x, yt, z);
    const cx = ring.reduce((a, p) => a + p[0], 0) / n, cz = ring.reduce((a, p) => a + p[1], 0) / n; pos.push(cx, yb, cz, cx, yt, cz); const cb = n * 2, ct = n * 2 + 1;
    for (let k = 0; k < n; k++) { const a = k * 2, b = ((k + 1) % n) * 2; idx.push(a, b, b + 1, a, b + 1, a + 1, ct, a + 1, b + 1, cb, b, a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // the side walls want their own normals, so they are not smoothed into the caps: split into flat faces
    const gf = g.toNonIndexed(); gf.computeVertexNormals(); const m = new THREE.Mesh(gf, mat); m.name = 'sole'; m.castShadow = m.receiveShadow = true;
    // carried by whichever foot bone stands over it
    const fb = ['foot.L', 'foot.R'].map(k => byName[k]).sort((a, b) => Math.abs(a.getWorldPosition(new THREE.Vector3()).x - cx) - Math.abs(b.getWorldPosition(new THREE.Vector3()).x - cx))[0]; root.add(m); fb.attach(m);
    // the foot's bottom points against the outline: inside it, and their least distance in from its edge
    const inside = (x, z) => { let c = false; for (let k = 0, j = n - 1; k < n; j = k++) { const [xi, zi] = ring[k], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const edgeD = (x, z) => { let d = 1e9; for (let k = 0; k < n; k++) { const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % n], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
    let outN = 0, near = 1e9; for (const [x, z] of pts) { if (!inside(x, z)) outN++; else near = Math.min(near, edgeD(x, z)); }
    let len = 0; for (const a of ring) for (const b of ring) len = Math.max(len, Math.hypot(a[0] - b[0], a[1] - b[1]));
    out.feet.push({ side, pts: pts.length, out: outN, near: +near.toFixed(4), len: +len.toFixed(3), corners: n, y: +yb.toFixed(4), depth: .014 }); out.tris += idx.length / 3; }
  return out;
}
// what lies round the belt's lower edge (Session 1004; shared with the Old Blood's charms, Session 1042): the edge's points, its
// middle and height, and the points of everything worn from `below` under the edge to 2 cm over it, the arms apart
function beltReach(body, meshes, root, below) {
  const R0 = PACK.rest, belt = meshes.find(m => m.name === 'belt'); if (!belt) return null;
  const BP = posedOf(belt), edgeIds = [...new Set(belt.geometry.index.array)].filter(i => R0[i * 3 + 1] > .135 && R0[i * 3 + 1] < .15);
  let cx = 0, cz = 0, yE = 0; for (const i of edgeIds) { cx += BP[i * 3]; cz += BP[i * 3 + 2]; yE += BP[i * 3 + 1]; } cx /= edgeIds.length; cz /= edgeIds.length; yE /= edgeIds.length; { let o = 0; for (const i of edgeIds) o += R0[i * 3 + 1] - .135; yE -= o / edgeIds.length; }
  const box = (x, y) => y > yE - below && y < yE + .02, CPa = [], APa = [];
  for (const m of meshes) { if (!m.isSkinnedMesh || /^(beard|moust|brows|scalp|hood|hair)/.test(m.name)) continue; const X = m === body ? posedBody(m) : posedOf(m), I = m === body ? PACK.G['body'] : m.geometry.index.array;
    for (let t = 0; t < I.length; t += 3) { const A = I[t] * 3, B = I[t + 1] * 3, Cc = I[t + 2] * 3; if (!box(X[A], X[A + 1]) && !box(X[B], X[B + 1]) && !box(X[Cc], X[Cc + 1])) continue;
      // the belt's own band, as much of it as is drawn (rest y over .135), so a coin's top is not under it
      if (m === belt && Math.min(R0[I[t] * 3 + 1], R0[I[t + 1] * 3 + 1], R0[I[t + 2] * 3 + 1]) < .135) continue;
      // the arms (rest |x| past .25: the hands hang at the thighs' sides) are only asked whether they hang in front of a coin
      const arm = m === body && Math.abs(R0[I[t] * 3]) > .25;
      for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb; (arm ? APa : CPa).push(X[A] * wa + X[B] * wb + X[Cc] * wc, X[A + 1] * wa + X[B + 1] * wb + X[Cc + 1] * wc, X[A + 2] * wa + X[B + 2] * wb + X[Cc + 2] * wc); } } }
  root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.userData.shield) return; const a = m.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (box(v.x, v.y)) CPa.push(v.x, v.y, v.z); } });
  const CP = Float32Array.from(CPa), NC = CP.length / 3, AP = Float32Array.from(CPa.concat(APa)), NA = AP.length / 3;
  return { R0, belt, BP, edgeIds, cx, cz, yE, CP, NC, AP, NA };
}
function buildBeltCoins(G, body, byName, meshes, root) {
  const D = G.dress, hipB = byName['spine01'] || byName['spine02'], B = beltReach(body, meshes, root, .09); if (!B) return null;
  const { R0, BP, edgeIds, cx, cz, yE, CP, NC, AP, NA } = B;
  const radial = ph => new THREE.Vector3(Math.sin(ph), 0, Math.cos(ph)), angOf = (x, z) => Math.atan2(x - cx, z - cz);
  // the edge's point round the body at phi: the furthest out of the edge's points within 0.06 rad of it, taken down to the band's
  // lower edge (rest .135; the points run 1.5 cm up it, and a coin hung from one started behind the leather)
  const edgeAt = ph => { let best = null, br = 0; for (const i of edgeIds) { let da = angOf(BP[i * 3], BP[i * 3 + 2]) - ph; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > .06) continue; const r = Math.hypot(BP[i * 3] - cx, BP[i * 3 + 2] - cz); if (r > br) { br = r; best = new THREE.Vector3(BP[i * 3], BP[i * 3 + 1] - (R0[i * 3 + 1] - .135), BP[i * 3 + 2]); } } return best; };
  const hitAt = (ph, y) => { const d = radial(ph).negate(), o = new THREE.Vector3(cx, y, cz).addScaledVector(d, -.4); let first = 9; for (let k = 0; k < NC; k++) { const dx = CP[k * 3] - o.x, dy = CP[k * 3 + 1] - o.y, dz = CP[k * 3 + 2] - o.z, dd = dx * d.x + dy * d.y + dz * d.z; if (dd <= 0 || dd >= first) continue; if (Math.hypot(dx - d.x * dd, dy - d.y * dd, dz - d.z * dd) < .008) first = dd; } return first < 9 ? o.addScaledVector(d, first) : null; };
  const metal = new THREE.MeshStandardMaterial({ color: sRGB(...D.beltCoins), metalness: .85, roughness: .32 }), coinMat = new THREE.MeshStandardMaterial({ color: sRGB(...D.beltCoins), metalness: .9, roughness: .38, map: COIN_TEX(), bumpMap: COIN_TEX(), bumpScale: 1.2 });
  const grp = new THREE.Group(); grp.name = 'beltCoins'; const r = .0075, T = .001, hang = r + .0035, coins = []; let tris = 0, gapMin = 1, air = 0, hidden = 0;
  // every 2.6 cm of the edge, across the front from 0.85 rad either side
  const edge0 = []; for (let ph = -.85; ph <= .8501; ph += .02) { const e = edgeAt(ph); if (e) edge0.push({ ph, e, r: Math.hypot(e.x - cx, e.z - cz) }); }
  // not where an arm's sleeve hangs over the belt's side: no point standing out more than 15% past the edge's middle radius
  const rMid = edge0.map(q => q.r).sort((a, b) => a - b)[edge0.length >> 1], edge = edge0.filter(q => q.r < rMid * 1.15);
  let run = 0, last = null; const at = []; for (const q of edge) { if (last) run += q.e.distanceTo(last.e); last = q; at.push(run); } const total = run;
  const n = Math.floor(total / .026) + 1, s0 = (total - (n - 1) * .026) / 2;
  for (let j = 0; j < n; j++) { const s = s0 + j * .026; let k = 0; while (k < at.length - 2 && at[k + 1] < s) k++; const f = Math.max(0, Math.min(1, (s - at[k]) / ((at[k + 1] - at[k]) || 1))), ph = edge[k].ph + f * (edge[k + 1].ph - edge[k].ph), E = edge[k].e.clone().lerp(edge[k + 1].e, f).addScaledVector(radial(ph), .001);
    // the coin hangs straight down from its ring, its face out from the body; where what is under the belt lies further in than the
    // belt's edge it hangs clear of it, as a coin does
    const tan = radial(ph + Math.PI / 2), up = new THREE.Vector3(0, 1, 0), N = radial(ph), Q = E.clone().addScaledVector(up, -hang);
    for (let it = 0; it < 3; it++) { let deep = -1; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - Q.x, dy = CP[q * 3 + 1] - Q.y, dz = CP[q * 3 + 2] - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < -.03 || hh > .02) continue; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) > r) continue; deep = Math.max(deep, hh + T / 2 + .0007); } if (deep <= 0) break; Q.addScaledVector(N, deep); }
    // a coin something hangs in front of (an arm, a wide sleeve, a skirt standing further out) would only show in part: it is not hung
    let hid = false; for (let q = 0; q < NA && !hid; q++) { const dx = AP[q * 3] - Q.x, dy = AP[q * 3 + 1] - Q.y, dz = AP[q * 3 + 2] - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < T / 2 + .0005 || hh > .15) continue; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) < r) hid = true; } if (hid) { hidden++; continue; }
    const g = new THREE.CylinderGeometry(r, r, T, 24, 1); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, coinMat); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(N).normalize(), up, N)); m.position.copy(Q); m.castShadow = true; grp.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.0024, .0006, 5, 12), metal); ring.position.copy(E).addScaledVector(up, -.0022); ring.lookAt(ring.position.clone().add(tan)); grp.add(ring);
    tris += g.index.count / 3 + ring.geometry.index.count / 3; coins.push({ Q, N, r, T, ph }); }
  // the promises: nothing it lies on comes up through a coin, no two coins touch, and every coin's top is under the belt's edge
  let coinIn = 0, tested = 0, touch = 0, top = -9; for (const k of coins) { top = Math.max(top, k.Q.y + k.r - yE); for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - k.Q.x, dy = CP[q * 3 + 1] - k.Q.y, dz = CP[q * 3 + 2] - k.Q.z, hh = dx * k.N.x + dy * k.N.y + dz * k.N.z; if (hh < -.03 || hh > .01) continue; if (Math.hypot(dx - k.N.x * hh, dy - k.N.y * hh, dz - k.N.z * hh) > k.r) continue; tested++; if (hh > -k.T / 2) coinIn++; else gapMin = Math.min(gapMin, -k.T / 2 - hh); } }
  for (const k of coins) { let near = .03; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - k.Q.x, dy = CP[q * 3 + 1] - k.Q.y, dz = CP[q * 3 + 2] - k.Q.z, hh = dx * k.N.x + dy * k.N.y + dz * k.N.z; if (hh > 0 || hh < -.03 || Math.hypot(dx - k.N.x * hh, dy - k.N.y * hh, dz - k.N.z * hh) > k.r) continue; near = Math.min(near, -hh); } air = Math.max(air, near); }
  for (let a = 0; a < coins.length - 1; a++) if (coins[a].Q.distanceTo(coins[a + 1].Q) < 2 * r) touch++;
  root.add(grp); hipB.attach(grp);
  return { mesh: grp, stats: { coins: coins.length, hidden, edge: +total.toFixed(3), coinIn, tested, gap: +gapMin.toFixed(4), touch, air: +air.toFixed(4), top: +top.toFixed(4), tris } };
}

// ── the Old Blood's amulet and charms on the belt (Session 1042, L1; OG-066: "a round stone-and-iron amulet on the belt, belts with
// small hanging charms") ──
// On the left hip (or the right), a round stone 4.4 cm across bound in iron (a rim round its edge, a strap down its face, a boss at
// its middle, a bail at its top) hangs 4.5 cm under the belt's lower edge on a leather thong. Beside it, each on its own shorter
// thong, a boar's tooth bound at its root (toward the front), a small iron ring and a stone bead (toward the back). Each piece hangs
// from its own point of the edge, face out from the body, pushed out as the belt coins are until nothing it lies on comes through it;
// a piece something hangs in front of (an arm, a sleeve) is left off. The thong runs straight from the edge to the piece's top.
// Carried by the hips, as the coins are. `amulet` is the stone's colour and `charms` the charms' thongs' leather; either can be worn alone.
const STONE_TEX = () => PACK.stoneTex || (PACK.stoneTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rnd = seeded('amulet');
  x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 128, 128); for (let k = 0; k < 900; k++) { const v = 110 + Math.floor(rnd() * 70); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 1 + rnd() * 2); }
  // a groove cut round the face a little inside the iron, as a worked stone has
  x.strokeStyle = '#5a5a5a'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.stroke(); const t = new THREE.CanvasTexture(c); return t; })());
function buildBeltCharms(G, body, byName, meshes, root) {
  const D = G.dress, hipB = byName['spine01'] || byName['spine02'], B = beltReach(body, meshes, root, .13); if (!B) return null;
  // under a shoulder wrap (Session 1048), whose loop turns under the arm on the other hip from its shoulder, they hang on the shoulder's side
  const { R0, BP, edgeIds, cx, cz, yE, CP, NC, AP, NA } = B, side = (shoulderWrapOn(D) ? D.shoulderWrapSide : D.amuletSide) === 'R' ? -1 : 1;
  const radial = ph => new THREE.Vector3(Math.sin(ph), 0, Math.cos(ph)), angOf = (x, z) => Math.atan2(x - cx, z - cz), up = new THREE.Vector3(0, 1, 0);
  const edgeAt = ph => { let best = null, br = 0; for (const i of edgeIds) { let da = angOf(BP[i * 3], BP[i * 3 + 2]) - ph; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > .06) continue; const r = Math.hypot(BP[i * 3] - cx, BP[i * 3 + 2] - cz); if (r > br) { br = r; best = new THREE.Vector3(BP[i * 3], BP[i * 3 + 1] - (R0[i * 3 + 1] - .135), BP[i * 3 + 2]); } } return best; };
  // the edge round the front and both hips, as the coins read it, by its length from the front's left end
  const edge0 = []; for (let ph = -1.1; ph <= 1.1001; ph += .02) { const e = edgeAt(ph); if (e) edge0.push({ ph, e, r: Math.hypot(e.x - cx, e.z - cz) }); }
  const rMid = edge0.map(q => q.r).sort((a, b) => a - b)[edge0.length >> 1], edge = edge0.filter(q => q.r < rMid * 1.15);
  let run = 0, last = null; const at = []; for (const q of edge) { if (last) run += q.e.distanceTo(last.e); last = q; at.push(run); }
  const pointAt = s => { if (s < 0 || s > run) return null; let k = 0; while (k < at.length - 2 && at[k + 1] < s) k++; const f = Math.max(0, Math.min(1, (s - at[k]) / ((at[k + 1] - at[k]) || 1))), ph = edge[k].ph + f * (edge[k + 1].ph - edge[k].ph); return { ph, E: edge[k].e.clone().lerp(edge[k + 1].e, f).addScaledVector(radial(ph), .001) }; };
  // the amulet's place: where the edge passes 0.42 rad round from the front (the belt's lower edge has few points, and runs straight between them)
  let sA = 0; { const t = side * .42; for (let k = 0; k < edge.length - 1; k++) if ((edge[k].ph - t) * (edge[k + 1].ph - t) <= 0) { sA = at[k] + (t - edge[k].ph) / ((edge[k + 1].ph - edge[k].ph) || 1) * (at[k + 1] - at[k]); break; } }
  // each piece: its place along the edge from the amulet's, its thong's length, its half height and its depth (for what it lies on),
  // and how far over its middle the thong meets it
  // the angle round the body to a length along the edge (the amulet's, and the purses' own two places)
  const sAt = t => { for (let k = 0; k < edge.length - 1; k++) if ((edge[k].ph - t) * (edge[k + 1].ph - t) <= 0) return at[k] + (t - edge[k].ph) / ((edge[k + 1].ph - edge[k].ph) || 1) * (at[k + 1] - at[k]); return -1; };
  const want = []; if (D.amulet) want.push({ kind: 'amulet', ds: 0, L: .045, r: .0265, T: .011, top: .0295 });
  if (D.charms) want.push({ kind: 'tooth', ds: -.042, L: .03, r: .013, T: .012, top: .014 }, { kind: 'ring', ds: .04, L: .026, r: .0092, T: .0034, top: .0075 }, { kind: 'bead', ds: .063, L: .036, r: .0066, T: .013, top: .0066 });
  // two purses (Session 2307, Eadburh Two-Purses; Michael's B on #1611): a leather bag 9.6 cm deep gathered at its neck, one each side
  // of the buckle 0.4 rad round, hung under the edge on its own cord, 2.5 cm (Session 2322); the right one madder red, so the two read as two
  if (D.purses) want.push({ kind: 'purse', at: .4, L: .025, r: .038, T: .046, top: .052, c: D.purses }, { kind: 'purse', at: -.4, L: .025, r: .038, T: .046, top: .052, c: [.32, .1, .08] });
  // how far a point must move out along N so nothing it lies on comes within T/2 of it, over a disc of radius r
  const clearAt = (Q, N, r, T) => { let deep = 0; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - Q.x, dy = CP[q * 3 + 1] - Q.y, dz = CP[q * 3 + 2] - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < -.03 || hh > .03) continue; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) > r) continue; deep = Math.max(deep, hh + T / 2 + .0005); } return deep; };
  // a purse's shape (Session 2322): the lathe's radius at a height along its axis from its middle, the bag 0.6 as deep as it is wide
  const PH = .096, PURSE = []; for (let i = 0; i <= 14; i++) { const t = i / 14; PURSE.push([-PH / 2 + PH * t - .004, .003 + .035 * Math.sin(Math.PI * Math.min(1, t * 1.12)) * (1 - .62 * t ** 3)]); }
  PURSE.push([PH / 2 - .001, .0095], [PH / 2 + .007, .0125]);
  const purseR = y => { if (y < PURSE[0][0] || y > PURSE[PURSE.length - 1][0]) return 0; let k = 0; while (k < PURSE.length - 2 && PURSE[k + 1][0] < y) k++; const f = (y - PURSE[k][0]) / ((PURSE[k + 1][0] - PURSE[k][0]) || 1); return PURSE[k][1] + f * (PURSE[k + 1][1] - PURSE[k][1]); };
  // how far inside the bag (in its own frame: x across, y up its axis, z out) the deepest of what it lies on comes, with a margin; and how
  // near behind it the nearest comes (the bag resting, not floating)
  const purseIn = (Q, X, Y, Z, m) => { let deep = -1, near = 1, n = 0; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - Q.x, dy = CP[q * 3 + 1] - Q.y, dz = CP[q * 3 + 2] - Q.z, ly = dx * Y.x + dy * Y.y + dz * Y.z, rr = purseR(ly);
      if (rr <= 0) continue; const lx = dx * X.x + dy * X.y + dz * X.z, lz = dx * Z.x + dy * Z.y + dz * Z.z; if (Math.abs(lx) > rr) continue; const half = .6 * rr * Math.sqrt(1 - (lx / rr) ** 2); n++;
      if (Math.abs(lz) < half + m) deep = Math.max(deep, half + m - Math.abs(lz)); else if (lz < 0) near = Math.min(near, -lz - half); } return { deep, near, n }; };
  const pieces = [], hidden = [];
  for (const w of want) { const P0 = pointAt(w.at != null ? sAt(w.at) : sA + side * w.ds); if (!P0) { hidden.push(w.kind); continue; } const { ph, E } = P0, N = radial(ph), Q = E.clone().addScaledVector(up, -(w.L + w.top));
    // Session 2322: a purse hangs from its neck, and the neck from its cord straight down under the belt's edge (S2307 pushed the whole bag
    // out level, so its cord ran out 1.3 rad off plumb to a neck 4 cm off the belt). The neck is pushed out only as far as the tunic under it
    // asks; the bag then swings out from the neck about the belt's line, only as far as what it rests on (the blousing, the hip) asks
    if (w.kind === 'purse') { const X = up.clone().cross(N).normalize(), H = E.clone().addScaledVector(up, -w.L); H.addScaledVector(N, clearAt(H, N, .011, .012));
      let th = 0, Y, Z, Qp, fit = null; for (; th <= 1.2001; th += .01) { Y = up.clone().multiplyScalar(Math.cos(th)).addScaledVector(N, -Math.sin(th)); Z = X.clone().cross(Y); Qp = H.clone().addScaledVector(Y, -(PH / 2 + .007)); fit = purseIn(Qp, X, Y, Z, .0008); if (fit.deep <= 0) break; }
      if (fit.deep > 0) { hidden.push(w.kind); continue; }
      let hid = false; for (let q = 0; q < NA && !hid; q++) { const dx = AP[q * 3] - Qp.x, dy = AP[q * 3 + 1] - Qp.y, dz = AP[q * 3 + 2] - Qp.z, hh = dx * Z.x + dy * Z.y + dz * Z.z; if (hh < w.T / 2 + .0005 || hh > .15) continue; if (Math.hypot(dx - Z.x * hh, dy - Z.y * hh, dz - Z.z * hh) < w.r) hid = true; } if (hid) { hidden.push(w.kind); continue; }
      pieces.push({ ...w, ph, E, N, Q: Qp, H: H.clone().addScaledVector(Y, -.008).addScaledVector(Z, -.0055), X, Y, Z, tilt: +th.toFixed(2) }); continue; }
    for (let it = 0; it < 4; it++) { let deep = -1; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - Q.x, dy = CP[q * 3 + 1] - Q.y, dz = CP[q * 3 + 2] - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < -.03 || hh > .02 + w.T) continue; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) > w.r) continue; deep = Math.max(deep, hh + w.T / 2 + .0007); } if (deep <= 0) break; Q.addScaledVector(N, deep); }
    let hid = false; for (let q = 0; q < NA && !hid; q++) { const dx = AP[q * 3] - Q.x, dy = AP[q * 3 + 1] - Q.y, dz = AP[q * 3 + 2] - Q.z, hh = dx * N.x + dy * N.y + dz * N.z; if (hh < w.T / 2 + .0005 || hh > .15) continue; if (Math.hypot(dx - N.x * hh, dy - N.y * hh, dz - N.z * hh) < w.r) hid = true; } if (hid) { hidden.push(w.kind); continue; }
    pieces.push({ ...w, ph, E, N, Q, H: Q.clone().addScaledVector(up, w.top) }); }
  const iron = new THREE.MeshStandardMaterial({ color: sRGB(.3, .3, .32), metalness: .75, roughness: .5 }), leather = new THREE.MeshStandardMaterial({ color: sRGB(...(D.charms || D.belt || [.3, .2, .13])), roughness: .8 });
  const grp = new THREE.Group(); grp.name = 'beltCharms'; let tris = 0; const add = (g, mat, at, q, name) => { const m = new THREE.Mesh(g, mat); m.quaternion.copy(q); m.position.copy(at); m.castShadow = true; if (name) m.name = name; grp.add(m); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; return m; };
  for (const p of pieces) { const q = new THREE.Quaternion().setFromRotationMatrix(p.Y ? new THREE.Matrix4().makeBasis(p.X, p.Y, p.Z) : new THREE.Matrix4().makeBasis(up.clone().cross(p.N).normalize(), up, p.N)), loc = v => p.Q.clone().add(v.applyQuaternion(q));
    if (p.kind === 'amulet') { const r = .022, T = .009, bev = .0025;
      const disc = new THREE.LatheGeometry([[0, -T / 2], [r - bev, -T / 2], [r, -T / 2 + bev], [r, T / 2 - bev], [r - bev, T / 2], [0, T / 2]].map(([a, b]) => new THREE.Vector2(a, b)), 32); disc.rotateX(Math.PI / 2);
      add(disc, new THREE.MeshStandardMaterial({ color: sRGB(...D.amulet), roughness: .82, map: STONE_TEX(), bumpMap: STONE_TEX(), bumpScale: 1.5 }), p.Q, q, 'amulet');
      add(new THREE.TorusGeometry(r, .0018, 6, 40), iron, p.Q, q);
      for (const z of [1, -1]) add(new THREE.BoxGeometry(.0045, 2 * (r - bev), .0012), iron, loc(new THREE.Vector3(0, 0, z * (T / 2 + .0005))), q);
      { const g = new THREE.SphereGeometry(.0034, 10, 6); g.scale(1, 1, .55); add(g, iron, loc(new THREE.Vector3(0, 0, T / 2 + .0012)), q); }
      { const g = new THREE.TorusGeometry(.0034, .0011, 5, 12); g.rotateY(Math.PI / 2); add(g, iron, loc(new THREE.Vector3(0, r + .0045, 0)), q); } }
    else if (p.kind === 'tooth') { const g = new THREE.ConeGeometry(.0038, .024, 8, 6); g.rotateZ(Math.PI); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const d = .012 - a.getY(i); a.setZ(i, a.getZ(i) + 6 * d * d - .0017); } g.computeVertexNormals();
      add(g, new THREE.MeshStandardMaterial({ color: sRGB(.86, .82, .7), roughness: .55 }), p.Q, q, 'tooth'); add(new THREE.CylinderGeometry(.0043, .0043, .004, 8), leather, loc(new THREE.Vector3(0, .0115, 0)), q); }
    else if (p.kind === 'purse') { const h = .096, pts = [];
      // its side from the round bottom up to the neck, where the cord gathers it to 1 cm, then the gathered frill over the cord
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2((.003 + .035 * Math.sin(Math.PI * Math.min(1, t * 1.12)) * (1 - .62 * t ** 3)), -h / 2 + h * t)); }
      pts.push(new THREE.Vector2(.0095, h / 2 + .003), new THREE.Vector2(.0125, h / 2 + .011), new THREE.Vector2(.0085, h / 2 + .012));
      const bag = new THREE.LatheGeometry(pts, 16); bag.scale(1, 1, .6); bag.translate(0, -.004, 0);
      add(bag, new THREE.MeshStandardMaterial({ color: sRGB(...p.c), roughness: .85, side: THREE.DoubleSide }), p.Q, q, 'purse');
      const tie = new THREE.TorusGeometry(.0105, .0022, 5, 14); tie.rotateX(Math.PI / 2); add(tie, leather, loc(new THREE.Vector3(0, h / 2 - .004, 0)), q); }
    else if (p.kind === 'ring') add(new THREE.TorusGeometry(.0075, .0017, 6, 18), iron, p.Q, q, 'ring');
    else { const g = new THREE.IcosahedronGeometry(.0066, 1); g.scale(1, .85, 1); add(g, new THREE.MeshStandardMaterial({ color: sRGB(.38, .14, .12), roughness: .35 }), p.Q, q, 'bead'); }
    // the thong, from the edge to the piece's top, lying over what bulges between them (a blousing tunic, the hip) as a thong does
    p.thong = []; for (let k = 0; k <= 12; k++) { const S = p.E.clone().lerp(p.H, k / 12); if (k > 0 && k < 12) S.addScaledVector(p.N, clearAt(S, p.N, .003, .0022)); p.thong.push(S); }
    for (let k = 1; k < 12; k++) { const a = p.thong[k - 1], b = p.thong[k + 1], m = a.clone().lerp(b, .5), o = p.thong[k].clone().sub(m).dot(p.N); if (o < 0) p.thong[k].addScaledVector(p.N, -o); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.thong), 16, .0011, 5, false); add(tg, leather, new THREE.Vector3(), new THREE.Quaternion());
    p.slant = +up.angleTo(p.E.clone().sub(p.H)).toFixed(3); p.lift = Math.max(...p.thong.map((S, k) => S.clone().sub(p.E.clone().lerp(p.H, k / 12)).dot(p.N))); }
  // the promises: nothing it lies on comes up through a piece, the pieces hang near (not floating off), none touches another, every
  // piece's top is under the belt's edge, and no thong runs under what is worn
  let pieceIn = 0, tested = 0, gap = 1, air = 0, touch = 0, top = -9, thongIn = 0, thongTested = 0;
  for (const p of pieces) { top = Math.max(top, p.H.y - yE); let near = .05;
    if (p.Y) { const f = purseIn(p.Q, p.X, p.Y, p.Z, 0); tested += f.n; if (f.deep > 0) pieceIn++; else { gap = Math.min(gap, f.near); air = Math.max(air, f.near); } } else {
    for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - p.Q.x, dy = CP[q * 3 + 1] - p.Q.y, dz = CP[q * 3 + 2] - p.Q.z, hh = dx * p.N.x + dy * p.N.y + dz * p.N.z; if (hh < -.05 || hh > .01 + p.T) continue; if (Math.hypot(dx - p.N.x * hh, dy - p.N.y * hh, dz - p.N.z * hh) > p.r) continue; tested++; if (hh > -p.T / 2) pieceIn++; else { gap = Math.min(gap, -p.T / 2 - hh); near = Math.min(near, -p.T / 2 - hh); } }
    air = Math.max(air, near); }
    for (let k = 2; k <= 10; k++) { const S = p.thong[k]; thongTested++; for (let q = 0; q < NC; q++) { const dx = CP[q * 3] - S.x, dy = CP[q * 3 + 1] - S.y, dz = CP[q * 3 + 2] - S.z, hh = dx * p.N.x + dy * p.N.y + dz * p.N.z; if (hh < .0012 || hh > .03) continue; if (Math.hypot(dx - p.N.x * hh, dy - p.N.y * hh, dz - p.N.z * hh) < .003) { thongIn++; break; } } } }
  for (let a = 0; a < pieces.length; a++) for (let b = a + 1; b < pieces.length; b++) if (pieces[a].Q.distanceTo(pieces[b].Q) < pieces[a].r + pieces[b].r + .002) touch++;
  root.add(grp); hipB.attach(grp);
  return { mesh: grp, stats: { pieces: pieces.map(p => p.kind), hidden, ph: pieces.map(p => +p.ph.toFixed(2)), slant: Math.max(0, ...pieces.map(p => p.slant)), tilt: pieces.filter(p => p.Y).map(p => p.tilt), lift: +Math.max(0, ...pieces.map(p => p.lift)).toFixed(4), pieceIn, tested, gap: +gap.toFixed(4), air: +air.toFixed(4), touch, top: +top.toFixed(4), thongIn, thongTested, low: +Math.min(...pieces.map(p => p.Q.y - p.r - yE)).toFixed(3), tris } };
}

// ── the eyebrows (Session 824, Michael's note on #272: "eyebrows look pretty fugly still") ──
// Session 770's brows were a band of the skin's triangles under three noise shells: square-ended blocks, the same
// thickness end to end, a hand's width too high. Now a brow is drawn on the face as a shape (a head at the nose, an
// arch two-thirds out, a tail that thins to nothing), set from the eye's own centre, and filled with short hairs
// lying on the skin, combed as brows grow: up at the head, out along the body, out and down at the tail. The skin
// under it is a shade darker so the hairs read as a brow and not as a scatter. Placed on the unmorphed face and carried
// to the morphed one by the triangle each root falls in, so it follows every face the sliders make.
const BROW_TRIS = () => PACK.browTris || (PACK.browTris = (() => { const R0 = PACK.rest, g = PACK.G['body'], out = [];
  for (let t = 0; t < g.length; t += 3) { const a = g[t], b = g[t + 1], c = g[t + 2], cy = (R0[a * 3 + 1] + R0[b * 3 + 1] + R0[c * 3 + 1]) / 3, cz = (R0[a * 3 + 2] + R0[b * 3 + 2] + R0[c * 3 + 2]) / 3, cx = (R0[a * 3] + R0[b * 3] + R0[c * 3]) / 3;
    if (cy < .72 || cy > .79 || cz < .06 || Math.abs(cx) > .085) continue;
    const ux = R0[b * 3] - R0[a * 3], uy = R0[b * 3 + 1] - R0[a * 3 + 1], uz = R0[b * 3 + 2] - R0[a * 3 + 2], vx = R0[c * 3] - R0[a * 3], vy = R0[c * 3 + 1] - R0[a * 3 + 1], vz = R0[c * 3 + 2] - R0[a * 3 + 2];
    const nz = ux * vy - uy * vx, nl = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz); if (Math.abs(nz) / nl > .25) out.push(a, b, c); } return out; })());
export function browShape(G) {
  // in the unmorphed face's x and y: per side, t from the head (0) to the tail (1)
  const R0 = PACK.rest, eye = side => { const L = [...new Set(PACK.G[`helper-${side}-eye`])]; let x = 0, y = 0; for (const i of L) { x += R0[i * 3]; y += R0[i * 3 + 1]; } return [Math.abs(x / L.length), y / L.length]; };
  const [ex, ey] = eye('l'), man = (G.g ?? .5) > .5, b = G.brow || {}, thick = (b.thick ?? (man ? .62 : .42)), arch = (b.arch ?? (man ? .35 : .6));
  const x0 = ex * .32, x1 = ex * 1.62, at = t => { const x = x0 + (x1 - x0) * t;
    // the lower edge follows the orbit's rim: it rises from the head to the arch and drops a little to the tail
    const low = ey + .0125 + .0035 * arch * Math.sin(Math.PI * Math.min(1, t / .7) * .5) - .004 * Math.max(0, (t - .7) / .3) ** 1.5 * (1 + arch);
    const h = (.0035 + .0065 * thick) * (t < .15 ? .75 + 1.7 * t : 1 - .85 * Math.max(0, (t - .3) / .7) ** 1.3);
    return { x, low, h }; };
  return { x0, x1, at, ex, ey, thick, arch };
}
function buildBrows(P, G, headB) {
  const R0 = PACK.rest, tris = BROW_TRIS(), S = browShape(G), Sc = G.scar ? scarLine(G.scar) : null, out = { tried: 0, roots: 0, lift: 0, headUp: 0, headN: 0, over: 0, scarGap: 0, top: 0, mid: 0, strays: 0 };
  // where a point of the unmorphed face (x, y) lies: its triangle and weights, then the same on the morphed face
  const locate = (x, y) => { for (let t = 0; t < tris.length; t += 3) { const a = tris[t], b = tris[t + 1], c = tris[t + 2], ax = R0[a * 3], ay = R0[a * 3 + 1], bx = R0[b * 3], by = R0[b * 3 + 1], cx = R0[c * 3], cy = R0[c * 3 + 1];
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue; const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const A = new THREE.Vector3().fromArray(P, a * 3), B = new THREE.Vector3().fromArray(P, b * 3), C = new THREE.Vector3().fromArray(P, c * 3);
      return { p: A.clone().multiplyScalar(u).addScaledVector(B, v).addScaledVector(C, w), n: B.clone().sub(A).cross(C.clone().sub(A)).normalize() }; } return null; };
  const pos = [], uv = [], idx = [], nor = [], cols = [], col = sRGB(...G.hairCol).multiplyScalar(G.hairCol[0] > .6 ? .55 : .62);
  // Session 876: the brows draw from their own stream, and the person's stream is moved on by what Session 824's brows took
  // from it (six numbers a hair), so the cloak, drawn after, folds as it did
  const N0 = Math.round(260 + 220 * S.thick); for (let i = 0; i < N0 * 12; i++) RND();
  const rb = seeded((G.seed ?? 'person') + '|brows'), N = Math.round(N0 * 2.4);
  for (const sg of [-1, 1]) for (let k = 0; k < N; k++) {
    // a root: along the brow by area (more at the head and the body than the tail), across it at random
    const t = Math.min(1, rb() ** 1.15), q = S.at(t), stray = rb() < .07, a = stray ? -.35 * rb() : rb(), x = q.x + (rb() - .5) * .002, y = q.low + q.h * a;
    // Session 1454: a brow is densest along its lower middle and thins out to a sixth by its upper edge, so the skin shows through
    // its top and it no longer ends on a drawn line; one root in fourteen is a fine stray up to a third of the brow's height under it
    if (!stray && rb() > Math.min(1, .25 + a / .15) * (1 - .85 * Math.min(1, Math.max(0, (a - .35) / .65)) ** 1.3)) continue;
    // the head starts sparse, so the brow does not begin on a square-cut end at the nose (Session 876)
    if (t < .1 && rb() > .3 + 7 * t) continue;
    // a scar across the brow (Session 1079) leaves a gap in it: no hair roots within 2.8 mm of its line
    if (Sc && scarDist(Sc, sg * x, y).d < .0028) { out.scarGap++; continue; }
    const L = locate(sg * x, y); out.tried++; if (!L) continue; out.roots++; if (stray) out.strays++; else if (a > .7) out.top++; else if (a > .15 && a < .5) out.mid++;
    if (L.n.z < 0) L.n.negate();
    // the comb: up and out at the head (Session 876: about 50 degrees, where Session 824's stood near upright and fanned), out
    // and a little up along the body, out and down at the tail; the upper row lies down over the lower
    const up = t < .18 ? .7 - 1.3 * t : .45 - 1.1 * Math.max(0, t - .45) - .35 * a, dirW = new THREE.Vector3(sg * (t < .18 ? .55 + 2.5 * t : 1), up, 0).normalize();
    dirW.applyAxisAngle(new THREE.Vector3(0, 0, 1), (rb() - .5) * .35);
    // finer and shorter hairs, more of them, and none reaching more than a hair's breadth past the brow's upper edge
    let len = (.0035 + .0045 * rb()) * (t < .15 ? .7 : 1) * (stray ? .55 : 1); const room = q.low + q.h + .0008 - y; if (dirW.y > 0 && len * dirW.y > room) len = Math.max(.0015, room / dirW.y);
    if (t < .18) { out.headUp += dirW.y; out.headN++; } out.over = Math.max(out.over, len * dirW.y - (q.low + q.h - y));
    const tan = dirW.clone().addScaledVector(L.n, -dirW.dot(L.n)).normalize(), w0 = (.0002 + .00014 * rb()) * (stray ? .7 : 1), seg = 3, shade = .95 + .1 * rb();
    const pts = [L.p.clone().addScaledVector(L.n, .0003)]; let lift = .2;
    for (let s = 1; s <= seg; s++) { const d = tan.clone().addScaledVector(L.n, lift).normalize(); pts.push(pts[s - 1].clone().addScaledVector(d, len / seg)); lift -= .17; }
    out.lift = Math.max(out.lift, pts[seg].clone().sub(pts[0]).dot(L.n));
    const base = pos.length / 3; for (let s = 0; s <= seg; s++) { const side = tan.clone().cross(L.n).normalize(), w = w0 * (1 - .8 * s / seg), sh = shade * (stray ? 1 : .86 + .16 * s / seg); cols.push(sh, sh, sh, sh, sh, sh);
      pos.push(pts[s].x - side.x * w, pts[s].y - side.y * w, pts[s].z - side.z * w, pts[s].x + side.x * w, pts[s].y + side.y * w, pts[s].z + side.z * w); nor.push(L.n.x, L.n.y, L.n.z, L.n.x, L.n.y, L.n.z); uv.push(0, s / seg * .9, 1, s / seg * .9); if (s < seg) { const b0 = base + s * 2; idx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const nV = pos.length / 3, si = new Uint16Array(nV * 4), sw = new Float32Array(nV * 4); for (let i = 0; i < nV; i++) { si[i * 4] = headB; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: .85, side: THREE.DoubleSide, vertexColors: true }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); if (dot(normal, vViewPosition) < 0.) normal = -normal;'); };
  const mesh = new THREE.SkinnedMesh(g, m); mesh.name = 'brows'; mesh.noCast = true;
  return { mesh, stats: { hairs: idx.length / 18, tried: out.tried, roots: out.roots, lift: +out.lift.toFixed(4), headUp: +(out.headUp / Math.max(1, out.headN)).toFixed(3), over: +out.over.toFixed(4), scarGap: out.scarGap, top: out.top, mid: out.mid, strays: out.strays, tris: idx.length / 3 } };
}
// how much of a brow lies over a point of the unmorphed face (0 to 1), for the skin's shade
function browCover(S, x, y) { const ax = Math.abs(x); if (ax < S.x0 - .003 || ax > S.x1 + .003) return 0; const t = Math.max(0, Math.min(1, (ax - S.x0) / (S.x1 - S.x0))), q = S.at(t);
  const m = Math.min(y - q.low, q.low + q.h - y), e = Math.min(ax - S.x0, S.x1 - ax); return Math.max(0, Math.min(1, (m + .0025) / .005)) * Math.max(0, Math.min(1, (e + .002) / .004)); }

// ── the bodice's lacing (Session 888): a cord crossing the front opening between seven pairs of eyelets, from the waist up
// The eyelets are the bodice's own points nearest each rest place (1.3 cm either side of the middle), read on the posed
// shell and lifted 3 mm off it along its normal; each crossing runs straight between them, bowed out a little over the gap.
function buildLacing(G, meshes) {
  const D = G.dress, bod = meshes.find(m => m.name === 'bodice'), R0 = PACK.rest, BP = posedOf(bod), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(BP, 3)); pg.setIndex(bod.geometry.index); pg.computeVertexNormals();
  const N = pg.attributes.normal.array, front = [...new Set(PACK.R.bodice)].filter(i => R0[i * 3 + 2] > .03 && Math.abs(R0[i * 3]) < .04 && R0[i * 3 + 1] > .18 && R0[i * 3 + 1] < .5);
  const near = (x, y) => { let bd = 1e9, b = -1; for (const i of front) { const d = (R0[i * 3] - x) ** 2 + (R0[i * 3 + 1] - y) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  const lift = (i, h) => new THREE.Vector3(BP[i * 3] + N[i * 3] * h, BP[i * 3 + 1] + N[i * 3 + 1] * h, BP[i * 3 + 2] + N[i * 3 + 2] * h);
  const NE = 7, eye = []; for (let k = 0; k < NE; k++) { const y = .23 + (.45 - .23) * k / (NE - 1); eye.push([lift(near(-.013, y), .003), lift(near(.013, y), .003)]); }
  const pts = [], mat = lockMat(sRGB(...(D.lace || [.25, .18, .12]))), out = [];
  // every point of the lacing at least 4.5 mm in front of the shell under it (its nearest point, along that point's normal), so
  // a crossing never runs behind the cloth where the bust curves away under it
  const all = [...new Set(PACK.R.bodice)], out_ = q => { let bd = 1e9, b = -1; for (const i of all) { const d = (BP[i * 3] - q.x) ** 2 + (BP[i * 3 + 1] - q.y) ** 2 + (BP[i * 3 + 2] - q.z) ** 2; if (d < bd) { bd = d; b = i; } }
    const h = (q.x - BP[b * 3]) * N[b * 3] + (q.y - BP[b * 3 + 1]) * N[b * 3 + 1] + (q.z - BP[b * 3 + 2]) * N[b * 3 + 2]; if (h < .0045) q.add(new THREE.Vector3(N[b * 3], N[b * 3 + 1], N[b * 3 + 2]).multiplyScalar(.0045 - h)); return q; };
  const seg = (a, b) => { const line = []; for (let t = 0; t <= 8; t++) { const q = out_(a.clone().lerp(b, t / 8)); line.push(q); pts.push(q); } return line; };
  for (let k = 0; k < NE - 1; k++) for (const [a, b] of [[eye[k][0], eye[k + 1][1]], [eye[k][1], eye[k + 1][0]]]) { const ln = seg(a, b), m = new THREE.Mesh(turnOut(tubeGeom(ln, new Array(9).fill(.0022), 6, 30)), mat); m.userData.axis = { line: ln, sides: 6 }; m.name = 'lacing'; out.push(m); }
  // a bow at the top: two loops and two short tails
  { const top = eye[NE - 1][0].clone().lerp(eye[NE - 1][1], .5); top.z += .003;
    for (const sx of [-1, 1]) { const loop = []; for (let t = 0; t <= 12; t++) { const a = Math.PI * 2 * t / 12; loop.push(top.clone().add(new THREE.Vector3(sx * (.009 + .009 * Math.cos(a + Math.PI)) , .005 * Math.sin(a), .002 + .001 * Math.sin(a)))); }
      const tail = [top.clone(), top.clone().add(new THREE.Vector3(sx * .006, -.025, .004)), top.clone().add(new THREE.Vector3(sx * .009, -.045, .003))];
      for (const L of [loop, tail]) { for (let it = 0; it < 2; it++) for (const q of L) out_(q); const m = new THREE.Mesh(turnOut(tubeGeom(L, new Array(L.length).fill(.002), 6)), mat); m.name = 'lacing'; m.userData.axis = { line: L, sides: 6 }; out.push(m); pts.push(...L); } } }
  for (const m of out) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }
  // the checks' number: how far the lacing stands in front of the bodice under it (the nearest of its points, along that point's normal)
  let clear = 1; for (const q of pts) { let bd = 1e9, b = -1; for (const i of all) { const d = (BP[i * 3] - q.x) ** 2 + (BP[i * 3 + 1] - q.y) ** 2 + (BP[i * 3 + 2] - q.z) ** 2; if (d < bd) { bd = d; b = i; } }
    clear = Math.min(clear, (q.x - BP[b * 3]) * N[b * 3] + (q.y - BP[b * 3 + 1]) * N[b * 3 + 1] + (q.z - BP[b * 3 + 2]) * N[b * 3 + 2] - .0022); }
  return { meshes: out, stats: { eyelets: NE * 2, crossings: (NE - 1) * 2, clear: +clear.toFixed(4), span: +(eye[NE - 1][0].y - eye[0][0].y).toFixed(3) } };
}
// ── the robe's cord (Session 887): a rope round the waist, tied at the front to one side, its two ends hanging down the skirt
// Built after the pose from the posed tunic and skirt, like the tabard: a ring over the tunic at the waist, pushed clear of
// the furthest cloth in each direction, and two ends that follow the skirt's front down, with a knot at each tip.
// the kettle helm (Session 897; OG-019's Iron tier: mail and a kettle helm). A rigid iron hat carried by the head bone. Its dome
// is fitted to the skull round a centre at the rim's height: in 72 directions round and 24 down, the furthest point of the head,
// spread to its neighbours and smoothed, then 1.2 cm more (the hair's shell is 2.5 mm, the hair itself tucked as under a hood), so
// it is as close as a hat beaten to the head and never inside it. (An ellipsoid grown until it cleared the occiput came out 31 cm
// deep.) Its rim runs a little over the brows at the front, above the ears at the sides and 4.5 cm lower at the nape; a band
// round the rim, and a brim 4.2 cm wide sloping 30 degrees down with a rolled edge. Its numbers: the head's nearest point to the
// dome, and how many points of the face below the rim rise into the brim
// the dome fitted to the skull round a centre c (Session 897's, for the kettle helm; shared with the head-wrap since Session 994): in 72
// directions round and 24 down, the furthest point of the head above the rim line rimY(θ), and of the tucked hair (4 mm clear, under
// the dome's own clearance CL), spread to its neighbours and smoothed. at(θ, φ, off) is a point on it, phRim(θ) the rim's polar angle
function headDome(P, hv, c, rimY, hairPts, CL) {
  const V = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const thOf = (x, z) => Math.atan2(x - c.x, z - c.z), under = i => P[i * 3 + 1] > rimY(thOf(P[i * 3], P[i * 3 + 2])) - .004;
  const NT = 72, NB = 24, PH = Math.PI * .75, M = new Float32Array(NT * NB), bin = (th, ph) => [((Math.round((th / (Math.PI * 2)) * NT) % NT) + NT) % NT, Math.max(0, Math.min(NB - 1, Math.round(ph / PH * (NB - 1))))];
  const put = (p, extra) => { const d = p.clone().sub(c), r = d.length(), [a, b] = bin(Math.atan2(d.x, d.z), Math.acos(d.y / r)); M[b * NT + a] = Math.max(M[b * NT + a], r + extra); };
  for (const i of hv) if (under(i)) put(V(i), 0);
  // the hair left under it (tucked short) clears it by 4 mm: its points stand in for the head's, less the 1.2 cm
  for (const p of hairPts) if (p.y > rimY(thOf(p.x, p.z)) - .004) put(p, .004 - CL);
  // spread each bin's furthest point over its neighbours (so no point falls between two bins' surfaces), fill the empty bins from
  // the nearest row above, then smooth four times, never below the spread value
  const pass = (S, f) => { const O = new Float32Array(S.length); for (let b = 0; b < NB; b++) for (let a = 0; a < NT; a++) O[b * NT + a] = f(a, b, (da, db) => S[Math.max(0, Math.min(NB - 1, b + db)) * NT + (a + da + NT) % NT]); return O; };
  let S = pass(M, (a, b, at) => { let m = 0; for (let da = -3; da <= 3; da++) for (let db = -2; db <= 2; db++) m = Math.max(m, at(da, db)); return m; });
  for (let b = 1; b < NB; b++) for (let a = 0; a < NT; a++) if (!S[b * NT + a]) S[b * NT + a] = S[(b - 1) * NT + a];
  for (let b = NB - 2; b >= 0; b--) for (let a = 0; a < NT; a++) if (!S[b * NT + a]) S[b * NT + a] = S[(b + 1) * NT + a];
  const floor = S; for (let k = 0; k < 4; k++) S = pass(S, (a, b, at) => { let t = 0; for (let da = -2; da <= 2; da++) for (let db = -1; db <= 1; db++) t += at(da, db); return Math.max(floor[b * NT + a], t / 15); });
  const R = (th, ph) => { const u = ((th / (Math.PI * 2)) * NT % NT + NT) % NT, v = Math.max(0, Math.min(NB - 1.001, ph / PH * (NB - 1))), a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b, g = (aa, bb) => S[bb * NT + (aa % NT)];
    return (g(a, b) * (1 - fu) + g(a + 1, b) * fu) * (1 - fv) + (g(a, b + 1) * (1 - fu) + g(a + 1, b + 1) * fu) * fv + CL; };
  const at = (th, ph, off = 0) => { const r = R(th, ph) + off; return new THREE.Vector3(c.x + r * Math.sin(ph) * Math.sin(th), c.y + r * Math.cos(ph), c.z + r * Math.sin(ph) * Math.cos(th)); };
  const phRim = th => { let lo = 0, hi = PH; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (at(th, m).y > rimY(th)) lo = m; else hi = m; } return (lo + hi) / 2; };
  return { NT, NB, PH, R, at, phRim, thOf, under };
}
function buildHelm(P, G, heads, byName, hairPts = []) {
  const R0 = PACK.rest, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), V = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  let by = 0, bn = 0; for (const i of hv) if (Math.abs(R0[i * 3]) < .05 && R0[i * 3 + 2] > .08 && R0[i * 3 + 1] > .785 && R0[i * 3 + 1] < .8) { by += P[i * 3 + 1]; bn++; } by /= bn;
  const bb = new THREE.Box3(); for (const i of hv) if (R0[i * 3 + 1] > .755) bb.expandByPoint(V(i));
  const c = bb.getCenter(new THREE.Vector3()), CL = .012, rimY = th => by - .004 - .012 * Math.sin(th) ** 2 - .045 * Math.max(0, -Math.cos(th)) ** 1.5; c.y = by - .045;
  const { NT, R, at, phRim, thOf, under } = headDome(P, hv, c, rimY, hairPts, CL);
  const NP = 14, W = .042, SL = Math.tan(30 * Math.PI / 180), pos = [], idx = [], RIM = Array.from({ length: NT + 1 }, (_, t) => phRim(t / NT * Math.PI * 2));
  const grid = (rows, f) => { const b0 = pos.length / 3; for (let j = 0; j < rows; j++) for (let t = 0; t <= NT; t++) { const p = f(t / NT * Math.PI * 2, j / (rows - 1), t); pos.push(p.x, p.y, p.z); }
    for (let j = 0; j < rows - 1; j++) for (let t = 0; t < NT; t++) { const a = b0 + j * (NT + 1) + t, d = a + NT + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); } };
  // the dome, from the crown to the rim; the band, 1.5 cm proud by 2.5 mm; the brim, its top and its underside; the rolled edge
  grid(NP, (th, t, k) => at(th, RIM[k] * Math.max(.002, t)));
  grid(2, (th, t, k) => { if (t > .5) return at(th, RIM[k], .0025); let lo = 0, hi = RIM[k]; for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (at(th, m, .0025).y > rimY(th) + .015) lo = m; else hi = m; } return at(th, lo, .0025); });
  const brimAt = (th, s, dy, k) => { const p = at(th, RIM[k], .0025), d = new THREE.Vector3(p.x - c.x, 0, p.z - c.z).normalize(); return p.addScaledVector(d, s * W).add(new THREE.Vector3(0, -s * W * SL + dy, 0)); };
  grid(4, (th, t, k) => brimAt(th, t, 0, k)); grid(4, (th, t, k) => brimAt(th, 1 - t, -.003, k));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: NT }, (_, t) => brimAt(t / NT * Math.PI * 2, 1, -.0015, t)), true), NT * 2, .0035, 8, true);
  const lea = G.dress.helmKind === 'leather', iron = new THREE.MeshStandardMaterial({ color: sRGB(...G.dress.helm), metalness: lea ? 0 : .5, roughness: lea ? .58 : .4, side: THREE.DoubleSide }), hm = new THREE.Group(); hm.name = 'helm';
  const ext = new THREE.Box3(); for (let t = 0; t < NT; t++) ext.expandByPoint(at(t / NT * Math.PI * 2, RIM[t]));
  // the numbers, before the pieces move to the head bone: the nearest point of the head under the dome, and the face under the brim
  let hairOut = 0; for (const p of hairPts) { const d = p.clone().sub(c), r = d.length(); if (p.y > rimY(thOf(p.x, p.z)) && r > R(Math.atan2(d.x, d.z), Math.acos(d.y / r)) - .002) hairOut++; }
  let gap = 1, face = 0, nf = 0; for (const i of hv) { const p = V(i), d = p.clone().sub(c), r = d.length(), th = Math.atan2(d.x, d.z);
    if (under(i)) { gap = Math.min(gap, R(th, Math.acos(d.y / r)) - r); continue; } nf++;
    const k = Math.round((th / (Math.PI * 2) * NT % NT + NT) % NT), r0 = at(th, RIM[k], .0025), rr = Math.hypot(r0.x - c.x, r0.z - c.z), rp = Math.hypot(d.x, d.z);
    if (rp > rr && rp < rr + W && p.y > rimY(th) - (rp - rr) * SL - .005) face++; }
  for (const geo of [g, edge]) { geo.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z); const m = new THREE.Mesh(geo, iron); m.castShadow = m.receiveShadow = true; hm.add(m); }
  byName['head'].add(hm);
  return { mesh: hm, stats: { gap: +gap.toFixed(4), face, facePts: nf, hairOut, hairPts: hairPts.length, tris: (idx.length + edge.index.count) / 3, width: +(ext.max.x - ext.min.x).toFixed(3), depth: +(ext.max.z - ext.min.z).toFixed(3) } };
}
// the hat (Session 2511; the old rig's role dress, S153: a farmer's or a fisher's straw hat, a merchant's brimmed one). `hat` is its
// colour and `hatKind` its make: 'straw', a plaited round crown and a 10 cm brim that droops; 'felt', a taller flat-topped crown and a
// 6.5 cm brim rolled up at the sides. Fitted as the helm is (headDome over the head and the hair tucked short under it), but worn
// higher: its band sits 6 mm over the brow in front and 4 cm lower behind, a plane tipped back, not the helm's rim to the nape. The crown
// is a superellipse round the dome, in each direction as wide as the dome at its widest plus 4 mm and as tall as it must be for every
// point of the dome to lie inside it, the top level. A band at the crown's foot (`hatBand`, or a dark cord on straw). On the head bone.
// Not with a helm, a raised hood, a wrap or a tier's dress, nor an eyepatch (its cord crosses where the band sits)
function hatOn(D) { return !!(D && D.hat && !D.helm && !hoodUpOn(D) && !D.wrap && !D.tier && !D.eyepatch); }
function strawTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), rnd = seeded('straw');
  x.fillStyle = 'rgb(205,205,205)'; x.fillRect(0, 0, 128, 64);
  // four rows of plait, each a run of short strands laid slant one way over the other, a dark seam between the rows
  for (let r = 0; r < 4; r++) { const y0 = r * 16; for (let i = -2; i < 34; i++) for (const s of [-1, 1]) { const v = 190 + Math.floor(rnd() * 65), x0 = i * 4 + (s > 0 ? 0 : 2);
      x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 2.2; x.beginPath(); x.moveTo(x0, y0 + (s > 0 ? 2 : 8)); x.lineTo(x0 + 5 * s * -1 + 5, y0 + (s > 0 ? 8 : 14)); x.stroke(); }
    x.fillStyle = 'rgba(40,30,20,.55)'; x.fillRect(0, y0, 128, 1.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function buildHat(P, G, heads, byName, hairPts = [], skinPts = null) {
  const D = G.dress, straw = (D.hatKind || 'straw') !== 'felt', R0 = PACK.rest, hv = PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6)), V = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  let by = 0, bn = 0; for (const i of hv) if (Math.abs(R0[i * 3]) < .05 && R0[i * 3 + 2] > .08 && R0[i * 3 + 1] > .785 && R0[i * 3 + 1] < .8) { by += P[i * 3 + 1]; bn++; } by /= bn;
  const bb = new THREE.Box3(); for (const i of hv) if (R0[i * 3 + 1] > .755) bb.expandByPoint(V(i));
  const c = bb.getCenter(new THREE.Vector3()), rimY = th => by + .006 - .02 * (1 - Math.cos(th)), NT = 72, thOf = (x, z) => Math.atan2(x - c.x, z - c.z);
  // the head's and the hair's points over the band, by direction (each bin the furthest of them, spread to its neighbours and smoothed)
  const N = straw ? 2.6 : 4.5, W = straw ? .1 : .065, CLR = .007, Y0 = [], RC = new Array(NT).fill(0), pts = [...hv.map(V), ...hairPts], kOf = th => Math.round((th / (Math.PI * 2) * NT % NT + NT) % NT) % NT;
  for (let k = 0; k <= NT; k++) Y0.push(rimY(k / NT * Math.PI * 2));
  const over = pts.filter(p => p.y > rimY(thOf(p.x, p.z)) - .003);
  for (const p of over) { const k = kOf(thOf(p.x, p.z)); RC[k] = Math.max(RC[k], Math.hypot(p.x - c.x, p.z - c.z)); }
  const sp = RC.map((_, k) => Math.max(...[-2, -1, 0, 1, 2].map(d => RC[(k + d + NT) % NT]))), rc = sp.map((_, k) => (sp[(k - 2 + NT) % NT] + sp[(k - 1 + NT) % NT] + sp[k] + sp[(k + 1) % NT] + sp[(k + 2) % NT]) / 5 + CLR); rc.push(rc[0]);
  // the top: level, as high as it must be for every one of those points to lie inside the crown's superellipse with 7 mm to spare
  let top = 0; for (const p of over) { const k = kOf(thOf(p.x, p.z)), rr = Math.hypot(p.x - c.x, p.z - c.z), q = Math.min(.995, (rr / rc[k]) ** N); top = Math.max(top, Y0[k] + (Math.max(0, p.y - Y0[k]) + CLR) / (1 - q) ** (1 / N)); }
  top += straw ? .006 : .022;
  const crownR = (k, y) => { const h = top - Y0[k], u = Math.max(0, Math.min(1, (y - Y0[k]) / h)); return rc[k] * (1 - u ** N) ** (1 / N); };
  const ptAt = (th, r, y) => new THREE.Vector3(c.x + r * Math.sin(th), y, c.z + r * Math.cos(th));
  const parts = [], mk = () => ({ pos: [], uv: [], idx: [] }), grid = (G2, rows, f) => { const b0 = G2.pos.length / 3; for (let j = 0; j < rows; j++) for (let k = 0; k <= NT; k++) { const [p, u, v] = f(k / NT * Math.PI * 2, j / (rows - 1), k); G2.pos.push(p.x, p.y, p.z); G2.uv.push(u, v); }
    for (let j = 0; j < rows - 1; j++) for (let k = 0; k < NT; k++) { const a = b0 + j * (NT + 1) + k, d = a + NT + 1; G2.idx.push(a, d, a + 1, a + 1, d, d + 1); } };
  // the crown, from its foot to the middle of its top (a felt crown's top dented 1.2 cm along a crease from front to back); the plait's rows run round it
  const NP = 16, crown = mk(), dent = (th, s) => straw ? 0 : .012 * Math.max(0, 1 - s) ** 2 * Math.cos(th) ** 2;
  grid(crown, NP, (th, t0, k) => { const t = 1 - t0, a = t * Math.PI / 2, h = top - Y0[k], r = rc[k] * Math.cos(a) ** (2 / N), y = Y0[k] + h * Math.sin(a) ** (2 / N) - (t > .5 ? dent(th, r / rc[k]) * (t - .5) * 2 : 0);
    return [ptAt(th, r, y), k / NT * 40, (t * (h + rc[k])) / .009]; });
  // the brim, its top and its underside 4 mm under it; a straw brim droops 2.4 cm at its edge, a felt one turns up 1.8 cm at the sides
  const brimY = (th, s) => straw ? -.024 * s ** 1.6 : .018 * s * s * Math.sin(th) ** 2 - .006 * s * s * Math.cos(th) ** 2;
  const brim = mk(), bAt = (th, s, k, dy) => ptAt(th, rc[k] + .001 + s * W, Y0[k] + brimY(th, s) + dy);
  grid(brim, 6, (th, s, k) => [bAt(th, s, k, 0), k / NT * 40, s * W / .009]); grid(brim, 6, (th, s, k) => [bAt(th, 1 - s, k, -.004), k / NT * 40, (1 - s) * W / .009]);
  // the band: 2.6 cm of ribbon (felt) or a 1 cm cord (straw), 1.5 mm proud of the crown
  const band = mk(), BH = straw ? .01 : .026; grid(band, 4, (th, t, k) => { const y = Y0[k] + .002 + (1 - t) * BH; return [ptAt(th, crownR(k, y) + .0015, y), 0, 0]; });
  const geo = G2 => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G2.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G2.uv, 2)); g.setIndex(G2.idx); g.computeVertexNormals(); return g; };
  const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: NT }, (_, k) => bAt(k / NT * Math.PI * 2, 1, k, -.002)), true), NT * 2, .0022, 6, true);
  const tex = straw ? keptTex('straw', strawTex) : null, mat = new THREE.MeshStandardMaterial({ color: sRGB(...D.hat), map: tex, roughness: straw ? .85 : .95 });
  const bandMat = new THREE.MeshStandardMaterial({ color: sRGB(...(D.hatBand || (straw ? [.3, .2, .12] : D.hat.map(v => v * .45)))), roughness: .7 });
  const hm = new THREE.Group(); hm.name = 'hat'; let tris = 0;
  for (const [g, m, name] of [[geo(crown), mat, 'hatCrown'], [geo(brim), mat, 'hatBrim'], [edge, mat, 'hatEdge'], [geo(band), bandMat, 'hatBand']]) {
    tris += g.index.count / 3; g.translate(-heads['head'].x, -heads['head'].y, -heads['head'].z); const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; hm.add(o); }
  // the numbers, before it moves to the head bone: the head's and the hair's points outside the crown over its foot (through it), the nearest
  // of them to it, the skin within the brim's 4 mm or under it by less than 5 mm (an ear, the brow), and the brim's span
  let out = 0, gap = 1, brimHit = 0;
  const test = (p, skin) => { const th = thOf(p.x, p.z), k = kOf(th), rr = Math.hypot(p.x - c.x, p.z - c.z), y0 = Y0[k];
    if (p.y >= y0) { if (p.y > top || rr > crownR(k, p.y)) out++; else gap = Math.min(gap, crownR(k, p.y) - rr); return; }
    if (skin && rr > rc[k] && rr < rc[k] + W + .003) { const s = (rr - rc[k]) / W, yb = y0 + brimY(th, Math.min(1, s)); if (p.y > yb - .009) brimHit++; } };
  for (const i of hv) test(V(i), true); for (const p of hairPts) test(p, false);
  byName['head'].add(hm);
  return { mesh: hm, stats: { kind: straw ? 'straw' : 'felt', out, gap: +gap.toFixed(4), brimHit, tris, crownW: +(rc[NT / 4] + rc[3 * NT / 4]).toFixed(3), crownL: +(rc[0] + rc[NT / 2]).toFixed(3), headW: +(bb.max.x - bb.min.x).toFixed(3), headL: +(bb.max.z - bb.min.z).toFixed(3), crown: +(top - Y0[0]).toFixed(3), span: +(2 * (Math.max(...rc) + W)).toFixed(3) } };
}
// a painted face made once for its colours and kept (Session 1304): a canvas of 512 painted pixel by pixel was ~120 ms a shield,
// made again for every bearer and never let go. The same colours paint the same face (its stream is seeded), so a kept one is shared;
// the 32 last made are kept (the builder page's pickers make a colour at a time)
const KEPT_TEX = new Map(), keptTex = (name, fn, ...a) => { const k = name + JSON.stringify(a); let t = KEPT_TEX.get(k);
  if (!t) { t = fn(...a); KEPT_TEX.set(k, t); if (KEPT_TEX.size > 32) KEPT_TEX.delete(KEPT_TEX.keys().next().value); } return t; };
function shieldTex(col, paint, wood, metal = false) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rnd = seeded('shield'), css = (k, v) => `rgb(${k.map(t => Math.round(Math.max(0, Math.min(1, t * v)) * 255)).join(',')})`;
  for (let b = 0; b < 7; b++) { const x0 = b * 512 / 7, v = .9 + rnd() * .16; x.fillStyle = css(wood, v); x.fillRect(x0, 0, 512 / 7 + 1, 512);
    // the grain, and the seam between two boards
    for (let k = 0; k < 14; k++) { x.strokeStyle = css(wood, v * (.8 + rnd() * .1)); x.lineWidth = .6 + rnd(); x.beginPath(); const gx = x0 + rnd() * 512 / 7; x.moveTo(gx, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(gx + Math.sin(y / 60 + k) * 2.5, y); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(x0 - 1, 0, 2, 512); }
  if (col) { const wood0 = x.getImageData(0, 0, 512, 512), d = wood0.data, ca = col, cb = paint || col, wm = (wood[0] + wood[1] + wood[2]) / 3;
    // a metal face's dints (Session 906): 220 hammer blows at random from the seeded stream, each a soft hollow with a bright lip
    let dint = null; if (metal) { const c2 = document.createElement('canvas'); c2.width = c2.height = 512; const y2 = c2.getContext('2d'); y2.fillStyle = '#c0c0c0'; y2.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 220; k++) { const px = rnd() * 512, py = rnd() * 512, r = 5 + rnd() * 12, gr = y2.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(.7, 'rgba(0,0,0,.06)'); gr.addColorStop(.86, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); y2.fillStyle = gr; y2.fillRect(px - r, py - r, 2 * r, 2 * r); }
      dint = y2.getImageData(0, 0, 512, 512).data; }
    for (let y = 0; y < 512; y++) for (let i = 0; i < 512; i++) { const k = (y * 512 + i) * 4, u = i / 256 - 1, v = y / 256 - 1, r = Math.hypot(u, v), q = paint && (u > 0) !== (v > 0) ? cb : ca;
      // the paint over the boards: the seams and the grain show through a little, and it is worn back to the wood at the rim; a metal face shows hammer dints instead
      const g = metal ? dint[k] / 192 : (d[k] + d[k + 1] + d[k + 2]) / (3 * 255 * wm), wear = metal ? 0 : Math.max(0, Math.min(1, (r - .9) / .1)) * (.4 + .6 * Math.abs(Math.sin(i * .37 + y * .11)));
      for (let ch = 0; ch < 3; ch++) d[k + ch] = Math.round(255 * Math.max(0, Math.min(1, (q[ch] * (.75 + .25 * g)) * (1 - wear) + d[k + ch] / 255 * wear))); }
    x.putImageData(wood0, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// what a person and their clothes are, posed, as clouds of points: the body, each garment's shell, and the pieces built after the pose
// (a cloak, a tabard, a cord). A garment's shell holds every point of the body, but only those its triangles use are cloth (less
// what its shader cuts: the mail's sleeves past the elbow, its skirt below the knee); a skinned cloud keeps its points' rest index,
// so an arm is known. The hair is left out unless asked for
function wornClouds(body, meshes, root, hair = false) {
  const R0 = PACK.rest, clouds = []; root.updateMatrixWorld(true);
  for (const m of meshes) if (m.isSkinnedMesh && !/^(beard|moust|brows|scalp)/.test(m.name) && (hair || m.name !== 'hair')) { const X = m === body ? posedBody(m) : posedOf(m);
    const used = m.userData.used || (m.userData.used = m === body ? [...new Set(PACK.G['body'])] : m.name === 'hair' || !m.geometry.index ? null : [...new Set(m.geometry.index.array)].filter(v => m.name === 'mail' ? Math.abs(R0[v * 3]) < (m.material.userData.cut?.[2] ?? .3) : m.name === 'mailSkirt' ? R0[v * 3 + 1] > (m.material.userData.cut?.[0] ?? -.27) : true));
    clouds.push({ X, ids: used, m }); }
  root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.userData.shield) return; const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); clouds.push({ X: o, ids: null, m }); });
  return clouds;
}
function rigidInto(m, o) { const a = m.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); o[i * 3] = v.x; o[i * 3 + 1] = v.y; o[i * 3 + 2] = v.z; } }
// the clouds again after one bone has turned (Session 1303): the arm lifted clear of a skirt, a shield or a basket 0.03 rad at a time
// posed every worn mesh again at each step (150-310 ms for a basket). Only the points that bone's limb carries move: a skinned point
// with a weight on it or a bone below it, a rigid mesh hung under it. Those are posed again into the same arrays, each as wornClouds
// poses it, so the clouds are the same to the digit; the returned function does it after each turn
function wornMover(clouds, root, bone) {
  const moved = new Set(); bone.traverse(b => moved.add(b));
  const jobs = clouds.map(({ X, m }) => { if (!m.isSkinnedMesh) { for (let p = m.parent; p; p = p.parent) if (moved.has(p)) return true; return false; }
    const n = X.length / 3, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, list = [];
    if (!si || !sw || si.isInterleavedBufferAttribute || sw.isInterleavedBufferAttribute || si.itemSize !== 4 || sw.itemSize !== 4) { for (let i = 0; i < n; i++) list.push(i); return list; }
    const on = m.skeleton.bones.map(b => moved.has(b)), I = si.array, W = sw.array;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (W[i * 4 + k] !== 0 && on[I[i * 4 + k]]) { list.push(i); break; }
    return list; });
  return () => { root.updateMatrixWorld(true); clouds.forEach((c, k) => { const j = jobs[k]; if (j === true) rigidInto(c.m, c.X); else if (j && j.length) skinnedPositions(c.m, c.X.length / 3, c.X, j); }); return clouds; };
}
const eachPoint = (clouds, f) => { for (const { X, ids } of clouds) { const cnt = ids ? ids.length : X.length / 3; for (let k = 0; k < cnt; k++) { const i = ids ? ids[k] : k; f(X[i * 3], X[i * 3 + 1], X[i * 3 + 2], ids ? i : -1); } } };
// the round shield (Session 904; OG-019's heavy line carries one at every tier, OG-025's hold guards a painted round and OG-044's
// guards a bronze one). Seven boards under a painted face (quartered in a second colour if it has one), a rawhide rim and an iron
// boss. Built in its own frame: x across, y up, z out of its face, its back at z 0, the face dished 8 mm toward the boss
const SHIELD_R = .36, SHIELD_HOLE = .062, SHIELD_DOME = .0275;
function shieldParts(D, gripZ = -.011) {
  const R = SHIELD_R, NT = 72, NR = 14, HOLE = SHIELD_HOLE, zF = r => .01 + .008 * (1 - (r / R) ** 2), pos = [], uv = [], idx = [], pos2 = [], uv2 = [], idx2 = [];
  for (let j = 0; j < NR; j++) for (let t = 0; t <= NT; t++) { const r = HOLE + (R - HOLE) * j / (NR - 1), a = t / NT * Math.PI * 2, x = r * Math.cos(a), y = r * Math.sin(a);
    pos.push(x, y, zF(r)); uv.push(x / R * .5 + .5, y / R * .5 + .5); pos2.push(x, y, 0); uv2.push(x / R * .5 + .5, y / R * .5 + .5); }
  for (let j = 0; j < NR - 1; j++) for (let t = 0; t < NT; t++) { const a = j * (NT + 1) + t, b = a + NT + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); idx2.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = (p, u, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; };
  const woodC = [.46, .33, .2], iron = sRGB(...(D.helm || [.42, .43, .45]));
  // a bronze face (OG-044's Compact guards): sheet metal beaten over the boards, so no seam shows and it takes the light as the helm does
  const face = new THREE.Mesh(geo(pos, uv, idx), new THREE.MeshStandardMaterial({ map: keptTex('shield', shieldTex, D.shield, D.shieldPaint, woodC, !!D.shieldMetal), roughness: D.shieldMetal ? .36 : .78, metalness: D.shieldMetal ? .55 : 0 }));
  const backM = new THREE.Mesh(geo(pos2, uv2, idx2), new THREE.MeshStandardMaterial({ map: keptTex('shield', shieldTex, null, null, woodC.map(v => v * .8), false), roughness: .9 }));
  // the boss: a flange nailed over the hole, and a dome 5.5 cm proud of the face
  const prof = [new THREE.Vector2(.092, zF(.092) + .0005), new THREE.Vector2(.09, zF(.09) + .003), new THREE.Vector2(.064, zF(.064) + .004)];
  for (let k = 0; k <= 12; k++) { const p = k / 12 * Math.PI / 2; prof.push(new THREE.Vector2(.058 * Math.cos(p) + .0001, zF(.06) + .012 + .045 * Math.sin(p))); }
  const bg = new THREE.LatheGeometry(prof, 40); bg.rotateX(Math.PI / 2); bg.computeVertexNormals();
  const metal = new THREE.MeshStandardMaterial({ color: iron, metalness: .55, roughness: .38, side: THREE.DoubleSide }), boss = new THREE.Mesh(bg, metal);
  // the rim: rawhide stitched over the edge, and eight rivets round the boss's flange
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .0072, 8, 120), new THREE.MeshStandardMaterial({ color: sRGB(...(D.shieldRim || [.3, .21, .13])), roughness: .7 })); rim.position.z = .0055;
  // the grip: an ash bar across the hole on the back, where the fist closes on it, standing on a cleat either side of the hole (Session 906)
  const ash = new THREE.MeshStandardMaterial({ color: sRGB(...woodC.map(v => v * .85)), roughness: .85 }), GL = HOLE * 2 + .07;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, GL, 12), ash); grip.rotation.z = Math.PI / 2; grip.position.z = gripZ;
  const sh = new THREE.Group(); sh.name = 'shield'; sh.add(face, backM, boss, rim, grip);
  for (const s of [-1, 1]) { const h = -gripZ + .011, cl = new THREE.Mesh(new THREE.BoxGeometry(.024, .03, h), ash); cl.position.set(s * (GL / 2 - .012), 0, -h / 2); sh.add(cl); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, rv = new THREE.Mesh(new THREE.SphereGeometry(.0055, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), metal); rv.rotation.x = Math.PI / 2; rv.position.set(.077 * Math.cos(a), .077 * Math.sin(a), zF(.077) + .003); sh.add(rv); }
  sh.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; } });
  return sh;
}
// the furthest of the clouds' points along N within the shield's rim, round a centre (the arm's points apart, if asked)
// and the furthest of the hand's points that are inside the boss's hole, which do not count against the board (the fist goes into the boss)
function shieldBack(clouds, C, N, armOf = () => false, handOf = () => false) {
  let other = -1, arm = -1, hole = -1, n = 0;
  eachPoint(clouds, (x, y, z, i) => { const dx = x - C.x, dy = y - C.y, dz = z - C.z, dd = dx * N.x + dy * N.y + dz * N.z, rr = Math.hypot(dx - N.x * dd, dy - N.y * dd, dz - N.z * dd);
    if (dd < -.3 || rr > SHIELD_R + .012) return; n++; if (i >= 0 && handOf(i) && rr < SHIELD_HOLE - .008) { hole = Math.max(hole, dd); return; } if (i >= 0 && armOf(i)) arm = Math.max(arm, dd); else other = Math.max(other, dd); });
  return { other, arm, hole, n };
}
// the promise, read back off the shield where its bone carries it: no point of the person or what they wear (or of the strap)
// inside its board, its rim or its boss (in its own frame: within 7.4 cm in front of its back and 3 mm behind it, inside its rim)
function shieldInside(sh, clouds, root) {
  root.updateMatrixWorld(true); const inv = sh.matrixWorld.clone().invert(), v = new THREE.Vector3(); let inside = 0, near = 1;
  // (within the boss's hole only the dome counts: a knuckle may go into its hollow up to its base, 2.75 cm in front of the back)
  eachPoint(clouds, (x, y, z) => { v.set(x, y, z).applyMatrix4(inv); const r = Math.hypot(v.x, v.y); if (r > SHIELD_R + .008 || v.z < -.05 || v.z > .074) return; if (r < SHIELD_HOLE - .004) { if (v.z > SHIELD_DOME - .002) inside++; return; } near = Math.min(near, -v.z); if (v.z > -.003) inside++; });
  return { inside, near: +near.toFixed(4) };
}
// the fingers' hinge (Session 912): the knuckles' line, from the little finger's knuckle to the first finger's, in the metacarpals'
// frame (every finger bone hangs off its metacarpal unturned, so one axis serves all twelve). The bones' own z, about which the
// hand poses curl, is 36° off it in this skeleton: a curl about z is a curl and a sideways twist. A right hand closes turning
// positively about the line, a left hand negatively (the lines are mirrored, the curls are not)
function fistHinge(byName, root, side) {
  root.updateMatrixWorld(true); const at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  return at(`finger2-1.${side}`).sub(at(`finger5-1.${side}`)).normalize().applyQuaternion(byName[`metacarpal2.${side}`].getWorldQuaternion(new THREE.Quaternion()).invert());
}
// a fist closed on a grip (the shields', Session 906): the four fingers' joints bent 1.15, 1.35 and 0.95 rad about their hinge, the thumb as it was
function closeFist(byName, root, side, k = 1) {
  const h = fistHinge(byName, root, side), sg = side === 'R' ? 1 : -1;
  for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.${side}`]; if (b) b.quaternion.setFromAxisAngle(h, sg * k * [1.15, 1.35, .95][j - 1]); }
  root.updateMatrixWorld(true);
}
// held: a centre grip in the left fist with the arm hanging, so the shield hangs at the side with its face turned 1 rad forward
// from the side (OG-019 draws them nearly face on). A rigid piece carried by the left wrist. Its back is laid 5 mm outside the
// furthest point of whatever lies within its rim (the hand and forearm on the grip, the hip, a skirt, mail, a tabard); where
// something other than the arm is that point, the arm is lifted out from the side 0.03 rad at a time, as for a long skirt.
// Its numbers: what is inside it read back off the wrist, the nearest point behind it, the arm's gap to its back, the lift
function buildShield(G, body, byName, meshes, root) {
  const D = G.dress, R = SHIELD_R, TURN = D.shieldTurn ?? 1, CLEAR = .005, R0 = PACK.rest, q = (ax, ay, az) => new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, ay, az, 'XYZ'));
  const wrist = byName['wrist.L'], elbow = byName['lowerarm01.L'], armOf = i => R0[i * 3] > .3, handOf = i => R0[i * 3] > .415;
  // the left hand closes on the grip (Session 906): the four fingers curled to a fist, the thumb as it was
  closeFist(byName, root, 'L');
  let place = null, lift = 0; const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, byName['upperarm01.L']);
  for (let k = 0; k <= 10; k++) {
    if (k) again();
    const e = new THREE.Vector3().setFromMatrixPosition(elbow.matrixWorld), w = new THREE.Vector3().setFromMatrixPosition(wrist.matrixWorld), A = w.clone().sub(e).normalize();
    const O = new THREE.Vector3(1, 0, 0).addScaledVector(A, -A.x).normalize(), F = new THREE.Vector3().crossVectors(A, O); if (F.z < 0) F.negate();
    const N = O.clone().multiplyScalar(Math.cos(TURN)).addScaledVector(F, Math.sin(TURN)).normalize(), U = A.clone().negate(), S = new THREE.Vector3().crossVectors(U, N);
    // the grip is in the fist: the boss is centred on the middle of the four fingers' second joints, and the knuckles go into its
    // hollow, up to a centimetre short of the dome's base
    const G0 = new THREE.Vector3(); for (let f = 2; f <= 5; f++) G0.add(new THREE.Vector3().setFromMatrixPosition(byName[`finger${f}-2.L`].matrixWorld)); G0.divideScalar(4);
    const { other, arm, hole, n } = shieldBack(clouds, G0, N, armOf, handOf), back = Math.max(arm + CLEAR, other + CLEAR, hole - SHIELD_DOME + .01);
    place = { G0, N, U, S, back, armGap: Math.max(0, other - arm), inHole: +(hole - back).toFixed(4), tested: n };
    if (other <= arm || k === 10) break;
    lift += .03; byName['upperarm01.L'].quaternion.multiply(q(0, 0, .03));
  }
  // the grip at the fist's own depth: 8 mm behind its furthest knuckle (the forearm, thicker than the fist, holds the board off it), up to 7 cm off the board (Session 912: 4.5 until the fist closed on its true hinge)
  const { G0, N, U, S, back } = place, sh = shieldParts(D, Math.max(-.07, Math.min(-.011, place.inHole - .008)));
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, U, N)); sh.position.copy(G0).addScaledVector(N, back); root.add(sh); root.updateMatrixWorld(true); wrist.attach(sh);
  const { inside, near } = shieldInside(sh, clouds, root);
  let tris = 0; sh.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); } const low = G0.y - R * Math.abs(U.y) - .007 - floor;
  return { mesh: sh, low, stats: { on: 'arm', armGap: +place.armGap.toFixed(4), inHole: place.inHole, clear: CLEAR, inside, near, tested: place.tested, lift: +lift.toFixed(2), turn: TURN, across: 2 * R, tris, faceDir: +Math.atan2(N.z, N.x).toFixed(3) } };
}
// the kite (Session 911; OG-028's Gatelands shield, a kite painted with the harp). Taller than it is wide: a rounded top 48 cm
// across, the sides drawn in to a point 86 cm below it. Seven boards under a painted field and a harp, a rawhide rim, no boss:
// it is held by enarmes, a strap the forearm goes through under the top and a grip the fist closes on, so it hangs along the
// forearm, its point down. It is bent round its bearer, its edges 4.5 cm behind its middle. Built in its own frame: x across,
// y up (the fist at 0), z out of its face, the back of its middle at z 0
const KITE = { W: .24, TOP: .30, TIP: -.56, BEND: .045, T: .012 };
const kiteZ = u => -KITE.BEND * (u / KITE.W) ** 2;
// the hoplon (Session 913; OG-028's Aurennais shield, the sun-star on a round): 90 cm across and dished 10 cm deep, a bronze lip
// round it; held as the Aurennais hold it, the forearm through a bronze band (the porpax) at its middle and the fist on a grip (the
// antilabe) near its rim, so its middle is 33 cm up the forearm from the fist, by the elbow, and it rests on the upper arm too
const HOPLON = { R: .45, MID: .33, DISH: .1, T: .014 };
// the outline, round from the top: a half circle over the shoulders of the shield, then each side drawn in to the point
const KITE_LINE = (() => { const { W, TOP, TIP } = KITE, yS = TOP - W, out = [];
  for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; out.push([W * Math.cos(a), yS + W * Math.sin(a)]); }
  for (let k = 1; k <= 24; k++) { const t = k / 24; out.push([-W * (1 - t) ** .85 * (1 + .25 * t * (1 - t)), yS + (TIP - yS) * t]); }
  for (let k = 23; k >= 1; k--) { const t = k / 24; out.push([W * (1 - t) ** .85 * (1 + .25 * t * (1 - t)), yS + (TIP - yS) * t]); }
  return out; })();
HOPLON.line = Array.from({ length: 96 }, (_, k) => [HOPLON.R * Math.cos(k / 96 * Math.PI * 2), HOPLON.MID + HOPLON.R * Math.sin(k / 96 * Math.PI * 2)]);
HOPLON.z = (u, v) => -HOPLON.DISH * (u * u + (v - HOPLON.MID) ** 2) / HOPLON.R ** 2; KITE.line = KITE_LINE; KITE.z = u => kiteZ(u); KITE.name = 'kite'; HOPLON.name = 'hoplon'; KITE.armX = .3; HOPLON.armX = .2;
// the outline's distance from the fist along a ray at angle a (the outline is seen whole from there, so one crossing)
function kiteR(a, L = KITE_LINE) { const dx = Math.cos(a), dy = Math.sin(a); let best = 1e9;
  for (let k = 0; k < L.length; k++) { const [x1, y1] = L[k], [x2, y2] = L[(k + 1) % L.length], ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = (x1 * ey - y1 * ex) / den, s = (x1 * dy - y1 * dx) / den; if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t); }
  return best; }
const kiteIn = (u, v, m = 0, H = KITE) => Math.hypot(u, v) < kiteR(Math.atan2(v, u), H.line) + m;
function kiteTex(col, paint, wood) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), rnd = seeded('kite'), css = (k, v, a = 1) => `rgba(${k.map(t => Math.round(Math.max(0, Math.min(1, t * v)) * 255)).join(',')},${a})`;
  const { W, TOP, TIP } = KITE, px = u => (u / W * .5 + .5) * 256, py = v => (TOP - v) / (TOP - TIP) * 512;
  for (let b = 0; b < 7; b++) { const x0 = b * 256 / 7, v = .9 + rnd() * .16; x.fillStyle = css(wood, v); x.fillRect(x0, 0, 256 / 7 + 1, 512);
    for (let k = 0; k < 10; k++) { x.strokeStyle = css(wood, v * (.8 + rnd() * .1)); x.lineWidth = .6 + rnd(); x.beginPath(); const gx = x0 + rnd() * 256 / 7; x.moveTo(gx, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(gx + Math.sin(y / 60 + k) * 2, y); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(x0 - 1, 0, 2, 512); }
  if (col) { // the field over the boards, the grain showing through a little
    x.fillStyle = css(col, 1, .86); x.fillRect(0, 0, 256, 512);
    // the harp (the Gatelands' sign): a curved forepillar, the neck sweeping up to the soundbox's head, the soundbox, and the strings
    // the harp (the Gatelands' sign), as the old Gaelic harp is drawn: the soundbox on the diagonal from its foot up to the left,
    // the neck curving across the top, the forepillar bowed out on the right down to the foot, and the strings plumb between
    const P = paint || [.8, .64, .26], hx = u => px(u * W), hy = v => py(TOP - (TOP - TIP) * v), foot = [.06, .66], sbTop = [-.32, .15], neckEnd = [.32, .2];
    const neckY = u => { const t = (u - sbTop[0]) / (neckEnd[0] - sbTop[0]); return sbTop[1] * (1 - t) ** 2 + 2 * .05 * t * (1 - t) + neckEnd[1] * t * t; };
    x.strokeStyle = css(P, 1); x.lineCap = x.lineJoin = 'round';
    x.lineWidth = 6; for (let u = -.25; u <= .3; u += .068) { const t = (foot[0] - u) / (foot[0] - sbTop[0]), yb = u <= foot[0] ? foot[1] + (sbTop[1] - foot[1]) * t : null;
      const yp = yb ?? (() => { let best = foot[1]; for (let k = 0; k <= 40; k++) { const s = k / 40, bx = neckEnd[0] * (1 - s) ** 3 + 3 * .44 * s * (1 - s) ** 2 + 3 * .3 * s * s * (1 - s) + foot[0] * s ** 3, by = neckEnd[1] * (1 - s) ** 3 + 3 * .36 * s * (1 - s) ** 2 + 3 * .6 * s * s * (1 - s) + foot[1] * s ** 3; if (Math.abs(bx - u) < .01) { best = by; break; } } return best; })();
      x.lineWidth = 2.4; x.beginPath(); x.moveTo(hx(u), hy(yp)); x.lineTo(hx(u), hy(neckY(u)) + 3); x.stroke(); }
    x.lineWidth = 17; x.beginPath(); x.moveTo(hx(foot[0]), hy(foot[1])); x.lineTo(hx(sbTop[0]), hy(sbTop[1])); x.stroke();
    x.lineWidth = 10; x.beginPath(); x.moveTo(hx(sbTop[0]), hy(sbTop[1])); x.quadraticCurveTo(hx(0), hy(.05), hx(neckEnd[0]), hy(neckEnd[1])); x.stroke();
    x.lineWidth = 11; x.beginPath(); x.moveTo(hx(neckEnd[0]), hy(neckEnd[1])); x.bezierCurveTo(hx(.44), hy(.36), hx(.3), hy(.6), hx(foot[0]), hy(foot[1])); x.stroke();
    // a border in the paint's colour inside the rim, and the paint worn back to the wood at the rim
    x.beginPath(); KITE_LINE.forEach(([u, v], k) => k ? x.lineTo(px(u * .9), py(v * .9 + (TOP * .1))) : x.moveTo(px(u * .9), py(v * .9 + (TOP * .1)))); x.closePath(); x.lineWidth = 6; x.strokeStyle = css(P, .95); x.stroke();
    x.beginPath(); KITE_LINE.forEach(([u, v], k) => k ? x.lineTo(px(u), py(v)) : x.moveTo(px(u), py(v))); x.closePath(); x.lineWidth = 9; x.strokeStyle = css(wood, .9, .55); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// the hoplon's face: the round shield's (a painted field, or bronze with its hammer dints) and the sun-star over it, the sign of
// Aurenne: a disc and sixteen rays, long and short by turns, in the paint's colour (gold if it has none)
function hoplonTex(col, paint, wood, metal) {
  const t = shieldTex(col, null, wood, metal), c = t.image, x = c.getContext('2d'), P = paint || [.86, .7, .3], css = `rgb(${P.map(v => Math.round(v * 255)).join(',')})`;
  x.fillStyle = css; x.beginPath(); for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 46 : (k % 4 ? 150 : 205); x.lineTo(256 + r * Math.cos(a), 256 + r * Math.sin(a)); } x.closePath(); x.fill();
  x.beginPath(); x.arc(256, 256, 54, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.stroke(); t.needsUpdate = true; return t;
}
function kiteParts(D, gripZ = -.03, H = KITE, flat = false) {
  const hop = H === HOPLON, { W, TOP, TIP } = KITE, T = H.T, NT = 64, NR = 10, pos = [], uv = [], idx = [], pos2 = [], idx2 = [], u0 = u => hop ? u / H.R * .5 + .5 : u / W * .5 + .5, v0 = v => hop ? (v - H.MID) / H.R * .5 + .5 : (v - TIP) / (TOP - TIP);
  for (let j = 0; j < NR; j++) for (let t = 0; t <= NT; t++) { const a = t / NT * Math.PI * 2, r = kiteR(a, H.line) * (j === 0 ? .002 : j / (NR - 1)), u = r * Math.cos(a), v = r * Math.sin(a);
    pos.push(u, v, H.z(u, v) + T); uv.push(u0(u), v0(v)); pos2.push(u, v, H.z(u, v)); }
  for (let j = 0; j < NR - 1; j++) for (let t = 0; t < NT; t++) { const a = j * (NT + 1) + t, b = a + NT + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); idx2.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = (p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); g.computeVertexNormals(); return g; };
  const woodC = [.46, .33, .2], face = new THREE.Mesh(geo(pos, idx), hop ? new THREE.MeshStandardMaterial({ map: keptTex('hoplon', hoplonTex, D.shield, D.shieldPaint, woodC, !!D.shieldMetal), roughness: D.shieldMetal ? .36 : .7, metalness: D.shieldMetal ? .55 : 0 }) : new THREE.MeshStandardMaterial({ map: keptTex('kite', kiteTex, D.shield, D.shieldPaint, woodC), roughness: .78 }));
  const backM = new THREE.Mesh(geo(pos2, idx2), new THREE.MeshStandardMaterial({ map: keptTex('kite', kiteTex, null, null, woodC.map(v => v * .8)), roughness: .9 }));
  // the rim: rawhide over the edge, following the bend (a hoplon's is its bronze lip, wider and rolled)
  const line = []; for (let k = 0; k <= 96; k++) { const a = k / 96 * Math.PI * 2, r = kiteR(a, H.line), u = r * Math.cos(a), v = r * Math.sin(a); line.push(new THREE.Vector3(u, v, H.z(u, v) + T / 2)); }
  const rim = new THREE.Mesh(turnOut(tubeGeom(line, line.map(() => hop ? .013 : .0075), hop ? 8 : 6)), hop ? new THREE.MeshStandardMaterial({ color: sRGB(...(D.shieldRim || [.62, .45, .22])), metalness: .55, roughness: .38 }) : new THREE.MeshStandardMaterial({ color: sRGB(...(D.shieldRim || [.3, .21, .13])), roughness: .7 })); rim.name = 'shieldRim'; rim.userData.axis = { line, sides: hop ? 8 : 6 };
  // the enarmes: a leather strap the forearm goes through, 17 cm over the fist, and a grip strap the fist closes on, each
  // riveted to the back at its two ends and standing off it to the arm's own depth (gripZ, behind the back)
  const lea = new THREE.MeshStandardMaterial({ color: sRGB(...woodC.map(v => v * .55)), roughness: .8 }), metal = new THREE.MeshStandardMaterial({ color: sRGB(...(D.helm || [.42, .43, .45])), metalness: .55, roughness: .38 });
  const sh = new THREE.Group(); sh.name = 'shield'; sh.add(face, backM, rim);
  const bronze = new THREE.MeshStandardMaterial({ color: sRGB(...(D.shieldRim || [.62, .45, .22])), metalness: .55, roughness: .38 });
  // slung on the back (Session 916) the straps lie slack and flat on the board's back, 2 mm proud of it, as nothing is through them
  for (const [v, half, depth, wd, mat] of hop ? [[H.MID, .065, gripZ - .045, .04, bronze], [0, .05, gripZ, .025, lea]] : [[.17, .07, gripZ - .03, .035, lea], [0, .055, gripZ, .03, lea]]) { const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12, u = -half + 2 * half * t; pts.push(new THREE.Vector3(u, v, H.z(u, v) + (flat ? .002 : depth * Math.sin(Math.PI * t) ** .6))); }
    sh.add(new THREE.Mesh(turnOut(tubeGeom(pts, pts.map(() => flat ? .004 : wd / 2), 4)), mat));
    for (const u of [-half, half]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(.006, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), metal); rv.rotation.x = Math.PI / 2; rv.position.set(u, v, H.z(u, v) + T + .001); sh.add(rv); } }
  sh.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; } });
  return sh;
}
// held on the forearm, its point down: the fist on the grip at the frame's origin, the forearm along its back (the strap under the
// top round it), its face turned 1 rad forward from the side as the round one's is. Its back is laid 5 mm outside the furthest
// point of whatever lies within its outline, read at each point's own place on the bend; where something other than the arm is
// that point, the arm is lifted out from the side 0.03 rad at a time
function kiteBack(clouds, C, S, U, N, armOf, H = KITE) {
  let other = -1, arm = -1, n = 0, ow = null;
  eachPoint(clouds, (x, y, z, i) => { const dx = x - C.x, dy = y - C.y, dz = z - C.z, d = dx * N.x + dy * N.y + dz * N.z; if (d < -.3) return; const u = dx * S.x + dy * S.y + dz * S.z, v = dx * U.x + dy * U.y + dz * U.z;
    if (!kiteIn(u, v, .012, H)) return; n++; const need = d - H.z(u, v); if (i >= 0 && armOf(i)) arm = Math.max(arm, need); else if (need > other) { other = need; ow = [u, v]; } });
  return { other, arm, n, ow };
}
function kiteInside(sh, clouds, root, H = KITE) {
  root.updateMatrixWorld(true); const inv = sh.matrixWorld.clone().invert(), v = new THREE.Vector3(); let inside = 0, near = 1;
  eachPoint(clouds, (x, y, z) => { v.set(x, y, z).applyMatrix4(inv); if (!kiteIn(v.x, v.y, .008, H)) return; const h = v.z - H.z(v.x, v.y); if (h < -.05 || h > H.T + .012) return; near = Math.min(near, -h); if (h > -.003) inside++; });
  return { inside, near: +near.toFixed(4) };
}
function buildKite(G, body, byName, meshes, root) {
  const D = G.dress, TURN = D.shieldTurn ?? (D.shieldShape === 'hoplon' ? .4 : 1), CLEAR = .005, R0 = PACK.rest, q = (ax, ay, az) => new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, ay, az, 'XYZ'));
  const H = D.shieldShape === 'hoplon' ? HOPLON : KITE, wrist = byName['wrist.L'], elbow = byName['lowerarm01.L'], armOf = i => R0[i * 3] > H.armX;
  closeFist(byName, root, 'L');
  let place = null, lift = 0; const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, byName['upperarm01.L']);
  for (let k = 0; k <= 12; k++) {
    if (k) again();
    const e = new THREE.Vector3().setFromMatrixPosition(elbow.matrixWorld), w = new THREE.Vector3().setFromMatrixPosition(wrist.matrixWorld), A = w.clone().sub(e).normalize();
    const O = new THREE.Vector3(1, 0, 0).addScaledVector(A, -A.x).normalize(), F = new THREE.Vector3().crossVectors(A, O); if (F.z < 0) F.negate();
    const N = O.clone().multiplyScalar(Math.cos(TURN)).addScaledVector(F, Math.sin(TURN)).normalize(), U = A.clone().negate(), S = new THREE.Vector3().crossVectors(U, N);
    const G0 = new THREE.Vector3(); for (let f = 2; f <= 5; f++) G0.add(new THREE.Vector3().setFromMatrixPosition(byName[`finger${f}-2.L`].matrixWorld)); G0.divideScalar(4);
    const { other, arm, n, ow } = kiteBack(clouds, G0, S, U, N, armOf, H), back = Math.max(arm + CLEAR, other + CLEAR);
    place = { G0, N, U, S, back, arm, armGap: Math.max(0, other - arm), tested: n, ow };
    if (other <= arm || k === 12) break;
    lift += .03; byName['upperarm01.L'].quaternion.multiply(q(0, 0, .03));
  }
  // the straps stand off the back to the arm's own depth: the forearm's furthest point behind it, less a centimetre
  const { G0, N, U, S, back } = place, sh = kiteParts(D, Math.max(-.07, Math.min(-.015, place.arm - back - .01)), H);
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, U, N)); sh.position.copy(G0).addScaledVector(N, back); root.add(sh); root.updateMatrixWorld(true); wrist.attach(sh);
  const { inside, near } = kiteInside(sh, clouds, root, H);
  let tris = 0; sh.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  let low = 1e9; for (const [u, v] of H.line) low = Math.min(low, G0.y + S.y * u + U.y * v + N.y * (back + H.z(u, v)));
  return { mesh: sh, low: low - floor, stats: { on: 'arm', shape: H.name, armGap: +place.armGap.toFixed(4), clear: CLEAR, inside, near, tested: place.tested, lift: +lift.toFixed(2), turn: TURN, across: H === HOPLON ? 2 * H.R : 2 * KITE.W, tall: H === HOPLON ? 2 * H.R : +(KITE.TOP - KITE.TIP).toFixed(2), tris, faceDir: +Math.atan2(N.z, N.x).toFixed(3) } };
}
// slung (Session 905): under a cloak, which hangs over the arm that would hold it, or a shoulder cape, which stands out over its top
// edge, the shield is carried on the back by its strap (the guige), as OG-019's heavy line draws the strap crossed over the chest.
// The shield hangs with its top 6 cm under the nape, leaning with the back, its own back laid 5 mm outside whatever lies within
// its rim (the back, the cloak and its hood, the hair). A rigid piece carried by the chest bone. The strap, 3.5 cm of leather,
// leaves from under its top edge on the right, goes over the right shoulder, down across the chest to the left hip and round the
// left side under the arm (over the cloak where the cloak hangs over the arm), and goes back under the board's lower edge. It is
// laid along rays from inside the body: at each step it rides 3.5 mm over the furthest point within 3 cm of its ray, and is pulled
// taut, so it bridges hollows as a strap does. It is not drawn under the board
// A kite or a hoplon (Session 916) is slung the same way, the kite point down, its top and the hoplon's rim 6 cm under the nape, its
// back laid 5 mm outside whatever lies within its outline at each point's own place on its bend or dish (kiteBack), so the kite's
// bend and the hoplon's dish wrap round the back; their enarmes, porpax and antilabe lie slack and flat on the board
function buildShieldBack(G, body, byName, meshes, root, heads) {
  const D = G.dress, R = SHIELD_R, CLEAR = .005, R0 = PACK.rest, chest = byName['spine03'] || byName['spine04'], H = D.shieldShape === 'kite' ? KITE : D.shieldShape === 'hoplon' ? HOPLON : null;
  const clouds = wornClouds(body, meshes, root, true), neck = new THREE.Vector3().setFromMatrixPosition(byName['neck01'].matrixWorld);
  const lean = .12, N = new THREE.Vector3(0, Math.sin(lean), -Math.cos(lean)), U = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean)), S = new THREE.Vector3().crossVectors(U, N);
  const top = H ? (H === HOPLON ? H.MID + H.R : KITE.TOP) : R, C0 = new THREE.Vector3(0, neck.y - .06 - top, neck.z), { other, n } = H ? kiteBack(clouds, C0, S, U, N, () => false, H) : shieldBack(clouds, C0, N), back = other + CLEAR, C = C0.clone().addScaledVector(N, back);
  const sh = H ? kiteParts(D, 0, H, true) : shieldParts(D); sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, U, N)); sh.position.copy(C); root.add(sh);
  // the strap: rays from inside the body, from the nape over the right shoulder (x -.1), down across the chest to the left hip, round
  // the left side and back. Its points are on every cloud but the arms' skin and sleeves (it passes between an arm and the side);
  // a cloak's points are kept, so over a cloak it goes over the cloak
  // nor the hair, the head or what the head carries (the strap goes under long hair, and stops at the neck)
  const armSkin = i => Math.abs(R0[i * 3]) > .2 && R0[i * 3 + 1] < .6, strapClouds = wornClouds(body, meshes, root).map(c => c.ids ? { X: c.X, ids: c.ids.filter(i => !armSkin(i)) } : { X: c.X.filter((_, k) => c.X[k - k % 3 + 1] < neck.y + .03), ids: null });
  const hip = new THREE.Vector3().setFromMatrixPosition((byName['pelvis.L'] || byName['spine01']).matrixWorld), sY = neck.y - .02, wY = hip.y + .12, zc = neck.z + .02;
  const guide = []; const add = (c, d) => guide.push({ c, d: d.normalize() });
  for (let k = 0; k <= 8; k++) { const t = k / 8, ph = -1.25 + t * 2.5; add(new THREE.Vector3(-.14, sY - .12, zc), new THREE.Vector3(0, Math.cos(ph), Math.sin(ph))); }
  for (let k = 1; k <= 12; k++) { const t = k / 12; add(new THREE.Vector3(-.14 + .23 * t, sY - .12 - (sY - .12 - wY) * t, zc), new THREE.Vector3(.6 * t * t, .45 * (1 - t), 1)); }
  for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI; add(new THREE.Vector3(.04, wY, zc), new THREE.Vector3(Math.sin(a) * .9 + .6 * Math.cos(a) * 0, 0, Math.cos(a))); }
  // densify the guide to about a centimetre a step along the body, then find each ray's surface (within 3 cm of it)
  const rays = []; for (let k = 0; k < guide.length - 1; k++) for (let s = 0; s < 6; s++) { const t = s / 6; rays.push({ c: guide[k].c.clone().lerp(guide[k + 1].c, t), d: guide[k].d.clone().lerp(guide[k + 1].d, t).normalize() }); } rays.push(guide[guide.length - 1]);
  const W = .0175, OFF = .0035;
  // a cloak's columns stand up to 8 cm apart toward the hem, so its points count within 8 cm of a ray, the body's within 3 cm
  for (const r of rays) { let far = 0; eachPoint(strapClouds, (x, y, z, i) => { const dx = x - r.c.x, dy = y - r.c.y, dz = z - r.c.z, dd = dx * r.d.x + dy * r.d.y + dz * r.d.z; if (dd <= 0 || dd > .45) return; if (Math.hypot(dx - r.d.x * dd, dy - r.d.y * dd, dz - r.d.z * dd) < (i < 0 ? .08 : .03) && dd > far) far = dd; }); r.far = far + OFF; }
  // and no dip narrower than 16 steps: each point at least the lower of the highest on either side within 8 (a closing)
  { const f0 = rays.map(r => r.far); for (let k = 0; k < rays.length; k++) { let L = 0, Rr = 0; for (let j = 1; j <= 8; j++) { if (k - j >= 0) L = Math.max(L, f0[k - j]); if (k + j < rays.length) Rr = Math.max(Rr, f0[k + j]); } rays[k].far = Math.max(f0[k], Math.min(L, Rr) - .004); } }
  // taut: a strap bridges a hollow, so no point sits below the line between its neighbours (four passes)
  for (let p = 0; p < 4; p++) for (let k = 1; k < rays.length - 1; k++) rays[k].far = Math.max(rays[k].far, (rays[k - 1].far + rays[k + 1].far) / 2 - .002);
  let pts = rays.map(r => r.c.clone().addScaledVector(r.d, r.far)), nrm = rays.map(r => r.d);
  // not under the board: the strap starts and ends at its rim (under it is within its rim and less than 8 cm in front of its back)
  root.updateMatrixWorld(true); const inv = sh.matrixWorld.clone().invert(), under = p => { const v = p.clone().applyMatrix4(inv), z0 = H ? H.z(v.x, v.y) : 0; return (H ? kiteIn(v.x, v.y, -.02, H) : Math.hypot(v.x, v.y) < R - .02) && v.z < z0 + .001 && v.z > z0 - .08; };
  let a = 0, b = pts.length - 1; while (a < b && under(pts[a + 1])) a++; while (b > a && under(pts[b - 1])) b--; pts = pts.slice(a, b + 1); nrm = nrm.slice(a, b + 1);
  const pos = [], idx = []; for (let k = 0; k < pts.length; k++) { const t = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]).normalize(), side = new THREE.Vector3().crossVectors(t, nrm[k]).normalize();
    for (const s of [-1, 1]) { const p = pts[k].clone().addScaledVector(side, s * W); pos.push(p.x, p.y, p.z); } if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals(); sg.setAttribute('aBase', sg.attributes.position);
  const strap = new THREE.Mesh(sg, clothMat(sRGB(...(D.belt || [.3, .2, .13])), 'leather', { side: THREE.DoubleSide })); strap.name = 'guige'; strap.castShadow = strap.receiveShadow = true; strap.userData.shield = true; sh.userData.strap = strap;
  // the strap's promise: no point of what it lies on comes up through it: within its width and a step along it, none less than 3 cm
  // over its underside, measured along its own normal (a cloak's free panel further out, which it passes under, is not through it)
  let through = 0, tested = 0, worst = 0; for (let k = 0; k < pts.length; k++) { const d = nrm[k], t0 = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]), t = t0.addScaledVector(d, -t0.dot(d)).normalize(), side = new THREE.Vector3().crossVectors(t, d).normalize(), p0 = pts[k];
    eachPoint(strapClouds, (x, y, z) => { const dx = x - p0.x, dy = y - p0.y, dz = z - p0.z; if (Math.abs(dx * t.x + dy * t.y + dz * t.z) > .006 || Math.abs(dx * side.x + dy * side.y + dz * side.z) > W) return; const h = dx * d.x + dy * d.y + dz * d.z; if (h < -.03 || h > .03) return; tested++; if (h > -.001) { through++; worst = Math.max(worst, h); } }); }
  let len = 0; for (let k = 1; k < pts.length; k++) len += pts[k].distanceTo(pts[k - 1]);
  root.add(strap); chest.attach(sh); chest.attach(strap);
  const { inside, near } = H ? kiteInside(sh, clouds, root, H) : shieldInside(sh, clouds, root);
  let tris = idx.length / 3; sh.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  // a shape's lowest point (the kite's tip, the hoplon's rim) off the ground
  let bottom; if (H) { let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); } let low = 1e9; for (const [u, v] of H.line) low = Math.min(low, C.y + S.y * u + U.y * v + N.y * H.z(u, v)); bottom = +(low - floor).toFixed(3); }
  return { mesh: sh, stats: { on: 'back', shape: H ? H.name : 'round', inside, near, tested: n, across: H === HOPLON ? 2 * H.R : H ? 2 * KITE.W : 2 * R, ...(H ? { tall: H === HOPLON ? 2 * H.R : +(KITE.TOP - KITE.TIP).toFixed(2), bottom } : {}), tris, strap: { len: +len.toFixed(3), through, worst: +worst.toFixed(4), tested, steps: pts.length } } };
}
// ── the satchel (Session 2113, L2; OG-053's travelling scholar: "charcoal coat, hood, satchel"; OG-092's satchel) ──
// A leather bag 27 cm wide, 21 deep and 7 through, hung on the left hip by a strap over the right shoulder, as a scholar carries his
// books. Its body is a rounded box (the bottom's corners 3.5 cm round, the front a little full), a flap over the top falls 62% of
// the way down its front with its lower corners rounded, and two buckled tabs close the flap. The bag hangs from its strap with its
// top at the hip's joint plus 5 cm. It is turned round the hip from the side toward the back (1.75 to 2.2 rad off the front, 0.05 a
// step) until the hanging arm and its sleeve are clear of it, and where they never are the arm is lifted out over it; its back lies
// 5 mm outside whatever else lies within its outline (the hip, the robe, a cloak), leaning in at the top as far as the hip lets
// it. The strap, 3 cm of the same leather, leaves the bag's back end, climbs the back to the right shoulder, goes over it and down
// across the chest to the bag's front end: laid along rays from inside the body as the slung shield's guige is (it rides 3.5 mm over
// the furthest point within 3 cm of its ray, bridging hollows, between the arm and the side). An iron ring holds it at each end.
// Carried by the hips (the bag) and the chest (the strap). `satchel` is the leather's colour
function buildSatchel(G, body, byName, meshes, root) {
  const D = G.dress, R0 = PACK.rest, hipB = byName['spine01'] || byName['spine02'], chest = byName['spine03'] || byName['spine04'], V = THREE.Vector3, up = new V(0, 1, 0);
  const W = .27, H = .21, T = .07, CLEAR = .005;
  const neck = new V().setFromMatrixPosition(byName['neck01'].matrixWorld), legL = new V().setFromMatrixPosition((byName['upperleg01.L'] || byName['pelvis.L']).matrixWorld), yTop = legL.y + .05;
  // the arm on the bag's side, the skin and the sleeve over it: a skinned point whose rest lies out past 0.2 and under the shoulder
  const armOf = i => i >= 0 && R0[i * 3] > .2 && R0[i * 3 + 1] < .6, armAny = i => i >= 0 && Math.abs(R0[i * 3]) > .2 && R0[i * 3 + 1] < .6, clouds = wornClouds(body, meshes, root);
  // the hip's middle at the bag's height: the middle of the body's own points there, the arms apart
  let x0 = 9, x1 = -9, z0 = 9, z1 = -9; { const PP = posedBody(body); for (const i of bodyV()) { if (armAny(i)) continue; const y = PP[i * 3 + 1]; if (Math.abs(y - (yTop - H / 2)) > .04) continue; const x = PP[i * 3], z = PP[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
  const hc = new V((x0 + x1) / 2, yTop, (z0 + z1) / 2);
  // the bag's frame at a turn a (from the front, round to the left) and a lean: S along its width toward the front, U up its back, N out of its back
  const frame = (a, lean) => { const n0 = new V(Math.sin(a), 0, Math.cos(a)), S = new V(-Math.cos(a), 0, Math.sin(a)).negate(), N = n0.clone().multiplyScalar(Math.cos(lean)).addScaledVector(up, Math.sin(lean)), U = new V().crossVectors(N, S).normalize(); return { S: new V().crossVectors(U, N).normalize(), U, N }; };
  // the furthest point along N within the outline, in a band of its height (fr..to, from the top down), the arm's points apart; and the arm's
  // within the bag's own depth (from its back to a centimetre past its front: the arm beside the hip, behind the back, is not in it)
  const reach = (F, C, fr = 0, to = 1) => { let other = -1, arm = -1; eachPoint(clouds, (x, y, z, i) => { const dx = x - C.x, dy = y - C.y, dz = z - C.z, u = dx * F.S.x + dy * F.S.y + dz * F.S.z, v = dx * F.U.x + dy * F.U.y + dz * F.U.z, d = dx * F.N.x + dy * F.N.y + dz * F.N.z;
    if (Math.abs(u) > W / 2 + .008 || v > .008 || v < -H - .008 || d < -.25) return; if (armOf(i)) { if (d > -.003 && d < T + .012) arm = Math.max(arm, d); } else if (-v >= fr * H && -v <= to * H) other = Math.max(other, d); }); return { other, arm }; };
  // turned from the side (1.75 rad off the front) toward the back, 0.05 a step to 2.2, until the arm is clear; where it never is, the
  // arm is lifted out over the bag 0.03 rad at a time (to 0.36) and the turns tried again, as a satchel pushes the arm that hangs on it
  const armB = byName['upperarm01.L'], again = wornMover(clouds, root, armB); let a, F, C, lean = 0, back = 0, turns = 0, armIn = true, lift = 0;
  for (;;) { for (a = 1.75; a <= 2.2 + 1e-9; a += .05, turns++) { F = frame(a, 0); const r0 = reach(F, hc, 0, .5), r1 = reach(F, hc, .5, 1);
      // leaning in at the top as far as the hip lets it: the top half laid on its furthest point and the bottom half on its own
      lean = Math.max(0, Math.min(.3, Math.atan2(r1.other - r0.other, H / 2))); F = frame(a, lean); const r = reach(F, hc); back = r.other + CLEAR; C = hc.clone().addScaledVector(F.N, back);
      armIn = reach(F, C).arm > -1; if (!armIn) break; }
    if (!armIn || lift >= .36 - 1e-9) break; lift += .03; armB.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), .03)); root.updateMatrixWorld(true); again(); }
  if (a > 2.2) a = 2.2;
  // the bag: its body, the flap and its fold over the top, the two tabs (one leather mesh), the buckles and the strap's rings (iron)
  const rr = (w, h, rb, rt, y0) => { const s = new THREE.Shape(), x = w / 2; s.moveTo(-x + rb, y0 - h); s.lineTo(x - rb, y0 - h); s.quadraticCurveTo(x, y0 - h, x, y0 - h + rb); s.lineTo(x, y0 - rt); s.quadraticCurveTo(x, y0, x - rt, y0); s.lineTo(-x + rt, y0); s.quadraticCurveTo(-x, y0, -x, y0 - rt); s.lineTo(-x, y0 - h + rb); s.quadraticCurveTo(-x, y0 - h, -x + rb, y0 - h); return s; };
  const bev = .008, bodyG = new THREE.ExtrudeGeometry(rr(W - 2 * bev, H - 2 * bev, .028, .006, -bev), { depth: T - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 5 }); bodyG.translate(0, 0, bev);
  { const p = bodyG.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < T * .5) continue; const fx = 1 - (p.getX(i) / (W / 2)) ** 2, fy = 1 - ((p.getY(i) + H / 2) / (H / 2)) ** 2; p.setZ(i, z + .009 * Math.max(0, fx) * Math.max(0, fy) * (z - T * .5) / (T * .5)); } }
  const fall = H * .62, flapG = new THREE.ExtrudeGeometry(rr(W + .006, fall, .032, .001, .002), { depth: .004, bevelEnabled: false, curveSegments: 5 }); flapG.translate(0, 0, T + .0025);
  { const p = flapG.attributes.position; for (let i = 0; i < p.count; i++) { const fx = 1 - (p.getX(i) / (W / 2 + .003)) ** 2, fy = 1 - ((p.getY(i) + H / 2) / (H / 2)) ** 2; p.setZ(i, p.getZ(i) + .009 * Math.max(0, fx) * Math.max(0, fy)); } }
  const foldG = new THREE.CylinderGeometry(.006, .006, W + .006, 6, 1, false, 0, Math.PI); foldG.rotateZ(Math.PI / 2); foldG.scale(1, 1, (T + .007) / .012); foldG.rotateY(Math.PI); foldG.translate(0, .0005, T / 2 + .002);
  const leather = [bodyG, flapG, foldG], iron = [], tabs = [];
  for (const s of [-1, 1]) { const x = s * W * .26, yB = -fall + .004, tab = new THREE.BoxGeometry(.018, .07, .003); tab.translate(x, yB - .012, T + .006 + .009 * (1 - (x / (W / 2)) ** 2) * .55); leather.push(tab); tabs.push(x);
    const bk = new THREE.TorusGeometry(.0115, .0018, 4, 4); bk.rotateZ(Math.PI / 4); bk.scale(1, .8, 1); bk.translate(x, yB, T + .0085 + .009 * (1 - (x / (W / 2)) ** 2) * .55); iron.push(bk); }
  const ends = [-1, 1].map(s => new V(s * (W / 2 + .004), -.012, T / 2));
  for (const e of ends) { const g = new THREE.TorusGeometry(.012, .0022, 5, 12); g.rotateY(Math.PI / 2); g.translate(e.x, e.y + .004, e.z); iron.push(g); }
  for (const g of [...leather, ...iron]) if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  const lg = mergeGeoms(leather), ig = mergeGeoms(iron); lg.setAttribute('aBase', lg.attributes.position);
  const lMat = clothMat(sRGB(...D.satchel), 'leather'), iMat = new THREE.MeshStandardMaterial({ color: sRGB(.3, .3, .32), metalness: .75, roughness: .5 });
  const bag = new THREE.Group(); bag.name = 'satchel'; for (const [g, m, nm] of [[lg, lMat, 'satchelBag'], [ig, iMat, 'satchelIron']]) { const me = new THREE.Mesh(g, m); me.name = nm; me.castShadow = me.receiveShadow = true; me.userData.shield = true; bag.add(me); }
  bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.S, F.U, F.N)); bag.position.copy(C); root.add(bag); root.updateMatrixWorld(true);
  const E = ends.map(e => e.clone().applyMatrix4(bag.matrixWorld)), fw = E[1].z > E[0].z ? 1 : 0, Ef = E[fw], Eb = E[1 - fw];
  // (the end further forward takes the run down the chest, the other the run up the back, so the two never cross over the bag)
  // the strap: rays from inside the body, as the guige's: up the back from the bag's back end to the right shoulder, over it, and down the
  // chest to the bag's front end. Its points are on every cloud but the arms' skin and sleeves, and nothing over the neck's foot and
  // 6 cm (the side of a big head stands within 3 cm of the rays over the shoulder)
  // under a shoulder cape, which stands out over the chest and the shoulder blades, the strap goes under it, on what the cape covers
  const strapClouds = clouds.filter(c => !(D.cape && c.m && /^cloak/.test(c.m.name))).map(c => c.ids ? { X: c.X, ids: c.ids.filter(i => !armAny(i) && c.X[i * 3 + 1] < neck.y + .06) } : { X: c.X.filter((_, k) => c.X[k - k % 3 + 1] < neck.y + .03), ids: null });
  const sY = neck.y - .02, zc = neck.z + .02, sh = new V(-.14, sY - .12, zc), guide = [], add = (c, d) => guide.push({ c, d: d.normalize() }), hip = new V(hc.x * .5, yTop + .06, zc);
  for (let k = 12; k >= 1; k--) { const t = k / 12, c = sh.clone().lerp(hip, t), d = new V(0, .45, -1).lerp(Eb.clone().sub(c).normalize(), t * t); add(c, d); }
  for (let k = 0; k <= 8; k++) { const ph = -1.25 + k / 8 * 2.5; add(sh.clone(), new V(0, Math.cos(ph), Math.sin(ph))); }
  for (let k = 1; k <= 12; k++) { const t = k / 12, c = sh.clone().lerp(hip, t), d = new V(0, .45, 1).lerp(Ef.clone().sub(c).normalize(), t * t); add(c, d); }
  const rays = []; for (let k = 0; k < guide.length - 1; k++) for (let s = 0; s < 6; s++) { const t = s / 6; rays.push({ c: guide[k].c.clone().lerp(guide[k + 1].c, t), d: guide[k].d.clone().lerp(guide[k + 1].d, t).normalize() }); } rays.push(guide[guide.length - 1]);
  const SW = .015, OFF = .0035;
  for (const r of rays) { let far = 0; eachPoint(strapClouds, (x, y, z, i) => { const dx = x - r.c.x, dy = y - r.c.y, dz = z - r.c.z, dd = dx * r.d.x + dy * r.d.y + dz * r.d.z; if (dd <= 0 || dd > .45) return; if (Math.hypot(dx - r.d.x * dd, dy - r.d.y * dd, dz - r.d.z * dd) < (i < 0 ? .08 : .03) && dd > far) far = dd; }); r.far = far + OFF; }
  { const f0 = rays.map(r => r.far); for (let k = 0; k < rays.length; k++) { let L = 0, Rr = 0; for (let j = 1; j <= 8; j++) { if (k - j >= 0) L = Math.max(L, f0[k - j]); if (k + j < rays.length) Rr = Math.max(Rr, f0[k + j]); } rays[k].far = Math.max(f0[k], Math.min(L, Rr) - .004); } }
  for (let p = 0; p < 4; p++) for (let k = 1; k < rays.length - 1; k++) rays[k].far = Math.max(rays[k].far, (rays[k - 1].far + rays[k + 1].far) / 2 - .002);
  let pts = rays.map(r => r.c.clone().addScaledVector(r.d, r.far)), nrm = rays.map(r => r.d);
  // each end runs on from where it leaves the body straight to its ring: the last points that are lower than the ring's top, or past it, are dropped
  const trim = (P, Nn, e) => { let k = P.length - 1; while (k > 0 && (P[k].y < e.y + .02 || P[k].distanceTo(e) < .03)) k--; const out = P.slice(0, k + 1), on = Nn.slice(0, k + 1), last = out[out.length - 1], n = Math.max(1, Math.round(last.distanceTo(e) / .01)); for (let j = 1; j <= n; j++) { out.push(last.clone().lerp(e, j / n)); on.push(on[on.length - 1]); } return [out, on]; };
  { const ring = (e, s) => e.clone().addScaledVector(F.U, .016).addScaledVector(F.S, s * -.002); let [p1, n1] = trim(pts, nrm, ring(Ef, fw ? 1 : -1)); p1.reverse(); n1.reverse(); [pts, nrm] = trim(p1, n1, ring(Eb, fw ? -1 : 1)); pts.reverse(); nrm.reverse(); }
  const pos = [], idx = []; for (let k = 0; k < pts.length; k++) { const t = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]).normalize(), side = new V().crossVectors(t, nrm[k]).normalize();
    for (const s of [-1, 1]) { const p = pts[k].clone().addScaledVector(side, s * SW); pos.push(p.x, p.y, p.z); } if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals(); sg.setAttribute('aBase', sg.attributes.position);
  const strap = new THREE.Mesh(sg, clothMat(sRGB(...D.satchel), 'leather', { side: THREE.DoubleSide })); strap.name = 'satchelStrap'; strap.castShadow = strap.receiveShadow = true; strap.userData.shield = true;
  // the strap's promise, as the guige's: no point of what it lies on comes up through it (the free run to each ring is in the air, and counts too)
  let through = 0, tested = 0, worst = 0; for (let k = 0; k < pts.length; k++) { const d = nrm[k], t0 = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]), t = t0.addScaledVector(d, -t0.dot(d)).normalize(), side = new V().crossVectors(t, d).normalize(), p0 = pts[k];
    eachPoint(strapClouds, (x, y, z) => { const dx = x - p0.x, dy = y - p0.y, dz = z - p0.z; if (Math.abs(dx * t.x + dy * t.y + dz * t.z) > .006 || Math.abs(dx * side.x + dy * side.y + dz * side.z) > SW) return; const h = dx * d.x + dy * d.y + dz * d.z; if (h < -.03 || h > .03) return; tested++; if (h > -.001) { through++; worst = Math.max(worst, h); } }); }
  let len = 0; for (let k = 1; k < pts.length; k++) len += pts[k].distanceTo(pts[k - 1]);
  // the bag's promise: no point of the person or what they wear inside its body (in its own frame: within its outline, between its back and its front)
  const inv = bag.matrixWorld.clone().invert(), v = new V(); let inside = 0, armInside = 0, near = 1; eachPoint(clouds, (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (Math.abs(v.x) > W / 2 || v.y > 0 || v.y < -H || v.z > T || v.z < -.05) return; if (v.z > -.001) { inside++; if (armOf(i)) armInside++; } else if (!armOf(i)) near = Math.min(near, -v.z); });
  // the rolled maps (Session 2144, L2; OG-053's "rolled maps of the gates"): `maps` is the parchment's colour. Three rolls lie in the
  // bag along its width, under the flap and below the strap's rings, and stand out past its two ends as rolls carried in a bag too short
  // for them do. Each end stands out as far as it can, from its own most (4 to 7 cm) down to 1.2 cm, 5 mm a step, until nothing of the
  // person or what they wear is within 3 mm of it (the hanging arm, the coat, the hip). Their ends show the sheet rolled on itself
  // (mapsTex: a spiral in ink-edged parchment round a dark core); the middle roll is tied with a red cord round its end that stands out behind
  let mapsSt = null; if (D.maps) { const col = Array.isArray(D.maps) ? D.maps : [.8, .72, .55], rolls = [], mt = [], v2 = new V(), ROLLS = [{ y: -.05, z: T * .32, r: .015, out: [.07, .05], k: 1 }, { y: -.052, z: T * .7, r: .0135, out: [.055, .065], k: .9, tie: true }, { y: -.077, z: T * .52, r: .012, out: [.045, .04], k: 1.06 }];
    let tris = 0, inside = 0, near = 1; const side = new THREE.MeshStandardMaterial({ color: sRGB(...col), roughness: .86 }), cap = new THREE.MeshStandardMaterial({ color: sRGB(...col), roughness: .9, map: mapsTex() });
    for (const R of ROLLS) { const c = (m, k) => { const n = m.clone(); n.color.multiplyScalar(k); if (n.map) n.map = m.map; return n; }, sm = c(side, R.k), cm = c(cap, R.k), out = [];
      // each end in turn: + toward the bag's +x, − toward −x; how far it can stand out before something is within 3 mm of it
      for (const s of [1, -1]) { let o = R.out[s > 0 ? 0 : 1]; for (; o > .012; o -= .005) { let hit = 0; eachPoint(clouds, (x, y, z) => { if (hit) return; v2.set(x, y, z).applyMatrix4(inv); const a = s * v2.x; if (a < W / 2 || a > W / 2 + o + .003) return; if (Math.hypot(v2.y - R.y, v2.z - R.z) < R.r + .003) hit = 1; }); if (!hit) break; } out.push(Math.max(.012, +o.toFixed(3))); }
      const L = W + out[0] + out[1], g = new THREE.CylinderGeometry(R.r, R.r, L, 14, 1, false); g.rotateZ(-Math.PI / 2); g.translate((out[0] - out[1]) / 2, R.y, R.z);
      const m = new THREE.Mesh(g, [sm, cm, cm]); m.name = 'mapRoll'; m.castShadow = m.receiveShadow = true; m.userData.shield = true; bag.add(m); rolls.push(m); mt.push(out); tris += g.index.count / 3;
      if (R.tie) { const tg = new THREE.TorusGeometry(R.r + .0012, .0016, 5, 16); tg.rotateY(Math.PI / 2); for (const dx of [-.004, .004]) { const t = tg.clone(); const bs = fw ? -1 : 1; t.translate(bs * (W / 2 + out[bs > 0 ? 0 : 1] * .55) + dx, R.y, R.z); const tm = new THREE.Mesh(t, clothMat(sRGB(.5, .1, .07), 'wool')); tm.name = 'mapTie'; tm.castShadow = true; tm.userData.shield = true; bag.add(tm); tris += t.index.count / 3; } } }
    // the promise: nothing of the person or what they wear within a roll where it stands out of the bag, and the nearest to one
    eachPoint(clouds, (x, y, z) => { v2.set(x, y, z).applyMatrix4(inv); if (Math.abs(v2.x) < W / 2) return; ROLLS.forEach((R, k) => { const a = Math.abs(v2.x), o = mt[k][v2.x > 0 ? 0 : 1]; if (a > W / 2 + o) return; const d = Math.hypot(v2.y - R.y, v2.z - R.z) - R.r; if (d < 0) inside++; else near = Math.min(near, d); }); });
    mapsSt = { rolls: rolls.length, out: mt, inside, near: +near.toFixed(4), tris }; }
  root.add(strap); hipB.attach(bag); chest.attach(strap);
  const tris = lg.index.count / 3 + ig.index.count / 3 + idx.length / 3 + (mapsSt ? mapsSt.tris : 0);
  return { mesh: bag, stats: { turn: +a.toFixed(2), turns, lift: +lift.toFixed(2), lean: +lean.toFixed(3), armIn, inside, armInside, near: +near.toFixed(4), top: +(yTop - legL.y).toFixed(3), tris, maps: mapsSt, strap: { len: +len.toFixed(3), through, worst: +worst.toFixed(4), tested, steps: pts.length } } };
}
// ── the pack on the back (Session 2217, L8; OG-098's travel pack; Michael's B on #1504: "by island, in looks only") ──
// Three packs, one by island, each carried high on the back by two shoulder straps. `backpack` is the main colour (the wicker, the
// hide, the wool), `backpackKind` which:
// - 'creel', the Gatelands' wicker creel: a basket 46 cm tall, 38 cm across its mouth and 30 at its foot, 23 cm deep at the mouth and
//   17 at the foot, flat against the back and full in front, open at the top with a rolled rim and a linen bundle standing in it.
//   Woven from willow, on the basket's own weave (wickerTex, Session 1033).
// - 'frame', the Mark's pack frame: two birch poles 66 cm long, 32 cm apart, rising 4 cm over the nape, three crossbars and a shelf of
//   two short poles at the foot. A bundle of hide (34 × 42 × 17 cm) stands on the shelf, lashed on with three turns of rope. The birch
//   keeps its bark (birchTex: white, with dark lenticels across it and a darker knot here and there).
// - 'roll', Aurenne's saddle-roll: a roll of striped wool 48 cm long and 19 across, carried across the shoulder blades, striped as a
//   woven blanket is (a madder ground, cream and dark stripes toward each end, an ochre band at the middle), its ends showing the cloth
//   wound on itself, tied with two leather straps.
// Built in its own frame: x across (S), y up its back (U), z out of the back (N); its top edge at y 0, its back on z 0 (the roll's is
// curved, backZ). It leans with the back as far as the back lets it: the upper half and the lower half each laid on their furthest point
// within its outline, as the satchel is, and its back sits 5 mm outside whatever lies within that outline (the back, the hair, a cloak or a
// hood lying down). The arms' own points are left out: the pack rides between them, and the test is that none is inside it.
// Two straps of the belt's leather, 3 cm wide, leave its top and go over each shoulder, down the chest, under the arm and back to its
// foot, laid along rays from inside the body as the guige is (4.5 mm over the furthest point within 3 cm of each ray, bridging hollows).
// The pack and its straps are rigid, carried by the chest bone
const BACKPACK = {
  creel: { W: .38, Wb: .30, H: .46, T: .23, Tb: .17, top: -.05, anc: [[.11, -.035], [.12, -.42]] },
  frame: { W: .36, Wb: .36, H: .66, T: .21, Tb: .21, top: .04, anc: [[.13, -.17], [.14, -.6]] },
  roll: { W: .48, Wb: .48, H: .19, T: .19, Tb: .19, top: -.1, anc: [[.15, -.01], [.15, -.18]] },
};
function rollEndTex() {
  if (FIT_TEX.rollEnd) return FIT_TEX.rollEnd;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), h = N / 2;
  x.fillStyle = '#d8d0c8'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(40,20,14,.8)'; x.lineWidth = 2.2; x.beginPath();
  for (let a = 0; a < Math.PI * 2 * 6; a += .05) { const r = h * (.12 + .86 * a / (Math.PI * 2 * 6)), px = h + r * Math.cos(a), py = h + r * Math.sin(a); a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  x.fillStyle = '#20140e'; x.beginPath(); x.arc(h, h, h * .1, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (FIT_TEX.rollEnd = t);
}
function birchTex() {
  if (FIT_TEX.birch) return FIT_TEX.birch;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#e8e4da'; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 220; k++) { x.fillStyle = `rgba(150,140,120,${.15 + .2 * rnd()})`; x.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 10, 1); }
  // the lenticels: short dark dashes across the pole (u runs round it, v along it)
  for (let k = 0; k < 70; k++) { x.fillStyle = `rgba(30,26,22,${.55 + .4 * rnd()})`; const w = 3 + rnd() * 16; x.fillRect(rnd() * N, rnd() * N, w, 1 + rnd() * 1.6); }
  for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(25,22,18,.85)'; x.beginPath(); x.ellipse(rnd() * N, rnd() * N, 5 + rnd() * 6, 3 + rnd() * 3, 0, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (FIT_TEX.birch = t);
}
// geometries merged with their normals and uvs (mergeGeoms keeps positions only)
function mergeUV(gs) { const pos = [], nor = [], uv = [], idx = []; let n = 0;
  for (let g of gs) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); } for (const i of g.index.array) idx.push(i + n); n += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
// a pole from a to b (in the pack's frame), r its radius, its uv along it
function poleGeom(a, b, r, seg = 8) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, false); g.translate(0, d.length() / 2, 0);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))); g.translate(a.x, a.y, a.z);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * b.distanceTo(a) * 3); return g; }
// the creel's body: a D in plan (flat to the back, full in front) lofted from its foot to its mouth; u round it, v up it
function creelGeom(P) { const NU = 28, NV = 10, pos = [], uv = [], idx = [];
  const sec = (t, w, d) => { const ph = t * Math.PI, c = Math.cos(ph), s = Math.sin(ph), e = .7; return [w / 2 * Math.sign(c) * Math.abs(c) ** e, d * Math.abs(s) ** e]; };
  for (let j = 0; j <= NV; j++) { const f = j / NV, y = -P.H + f * P.H, w = P.Wb + (P.W - P.Wb) * f, d = P.Tb + (P.T - P.Tb) * f;
    for (let i = 0; i <= NU; i++) { const t = i / NU; let px, pz; if (t <= .75) { [px, pz] = sec(t / .75, w, d); } else { const k = (t - .75) / .25; px = -w / 2 + w * k; pz = 0; } pos.push(px, y, pz + .004); uv.push(t * 4, f * P.H * 12.5); } }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  // the foot: a fan from its middle
  const c0 = pos.length / 3; pos.push(0, -P.H, P.Tb * .45); uv.push(.5, .5); for (let i = 0; i < NU; i++) idx.push(c0, i + 1, i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return { g, rim: (t) => sec(t, P.W, P.T) }; }
// the skull's three pieces in its own frame (its top +y, its face +z): [geometry, material, name]
function hornedSkullParts(col) {
  const bone = new THREE.MeshStandardMaterial({ color: sRGB(...(Array.isArray(col) ? col : [.8, .74, .6])), roughness: .75 }), horn = new THREE.MeshStandardMaterial({ color: sRGB(.46, .4, .3), roughness: .6 });
  const bones = [], horns = [], dark = [], V = THREE.Vector3;
  const cran = new THREE.SphereGeometry(.065, 14, 10); cran.scale(1, .85, 1.05); bones.push(cran);
  const face = new THREE.CylinderGeometry(.024, .05, .13, 10); face.scale(1, 1, .7); face.rotateX(Math.PI / 2 + 1.0); face.translate(0, -.07, .045); bones.push(face);
  for (const sx of [-1, 1]) { const eye = new THREE.SphereGeometry(.012, 8, 6); eye.scale(1, .8, .45); eye.translate(sx * .038, -.014, .047); dark.push(eye);
    const pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36, th = Math.PI / 2 + t * Math.PI * 1.6, r = .085 * (1 - .4 * t);
      pts.push(new V(sx * (.05 + .11 * Math.min(1, t * 1.4)), Math.sin(th) * r, .01 + Math.cos(th) * r * .7)); }
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], d = p1.clone().sub(p0), L = d.length(), t = i / (pts.length - 1), r0 = (.022 - .016 * t) * (i % 3 ? 1 : 1.1), r1 = .022 - .016 * (i + 1) / (pts.length - 1);
      const seg = new THREE.CylinderGeometry(r1, r0, L * 1.08, 8, 1, true); seg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())); seg.translate(p0.x + (p1.x - p0.x) / 2, p0.y + (p1.y - p0.y) / 2, p0.z + (p1.z - p0.z) / 2); horns.push(seg); }
    const tip = new THREE.SphereGeometry(.006, 6, 4); tip.translate(pts.at(-1).x, pts.at(-1).y, pts.at(-1).z); horns.push(tip); }
  return [[mergeUV(bones), bone, 'packSkull'], [mergeUV(horns), horn, 'packSkullHorn'], [mergeUV(dark), new THREE.MeshStandardMaterial({ color: sRGB(.08, .06, .05), roughness: 1 }), 'packSkullEyes']];
}
function backpackParts(D, P, kind) {
  const V = THREE.Vector3, grp = new THREE.Group(), col = sRGB(...(Array.isArray(D.backpack) ? D.backpack : [.6, .45, .26])), add = (g, m, nm) => { const me = new THREE.Mesh(g, m); me.name = nm; me.castShadow = me.receiveShadow = true; me.userData.shield = true; grp.add(me); return me; };
  const rope = new THREE.MeshStandardMaterial({ color: sRGB(.55, .47, .34), roughness: .95 });
  const withBase = g => { g.setAttribute('aBase', g.attributes.position); return g; };
  if (kind === 'creel') {
    const { g, rim } = creelGeom(P), tex = wickerTex(), wm = new THREE.MeshStandardMaterial({ color: col, map: tex, bumpMap: tex, bumpScale: 1.4, roughness: .8, side: THREE.DoubleSide }); add(g, wm, 'packBody');
    // the rim: a rod rolled round the mouth, and a second a third of the way down
    for (const [f, r] of [[1, .011], [.36, .007]]) { const w = P.Wb + (P.W - P.Wb) * f, d = P.Tb + (P.T - P.Tb) * f, pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; let px, pz; if (t <= .75) { const ph = t / .75 * Math.PI, c = Math.cos(ph), s = Math.sin(ph); px = w / 2 * Math.sign(c) * Math.abs(c) ** .7; pz = d * Math.abs(s) ** .7; } else { px = -w / 2 + w * (t - .75) / .25; pz = 0; } pts.push(new V(px, -P.H + f * P.H, pz + .004)); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, r, 6, true), new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(.85), map: tex, roughness: .85 }), 'packRim'); }
    // the linen bundle standing in its mouth
    const b = new THREE.SphereGeometry(.1, 14, 10); b.scale(P.W * .42 / .1 * .9, .7, P.T * .42 / .1 * .85); b.translate(0, .005, P.T * .45); add(withBase(b), clothMat(sRGB(.78, .74, .64), 'linen'), 'packLinen');
    // a ledger strapped to its right side (Session 2764; Fiontán's, OG-054 at b and c): 24 cm tall, 17 deep and 5 thick, two boards and a
    // spine of the leather (`packLedger`) round the paper's three cut edges, held by two straps of the belt's leather round it and the creel.
    // It stands 4 mm off the creel's widest point over its height (the rim's rod counted), its spine toward the back, upright
    if (D.packLedger) { const LH = .24, LD = .17, LT = .05, yc = -P.H / 2 - .04, f = (yc + LH / 2 + P.H) / P.H, hw = Math.max((P.Wb + (P.W - P.Wb) * f) / 2, (P.Wb + (P.W - P.Wb) * .36) / 2 + .007), x0 = hw + .004, xc = x0 + LT / 2, zc = .006 + LD / 2;
      const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), bd = .004, lea = [], pg = [], st = [];
      for (const sx of [-1, 1]) lea.push(box(bd, LH, LD, xc + sx * (LT / 2 - bd / 2), yc, zc));
      lea.push(box(LT, LH, bd, xc, yc, zc - LD / 2 + bd / 2));
      pg.push(box(LT - 2 * bd, LH - .008, LD - bd - .004, xc, yc, zc + bd / 2 - .002));
      // each strap a loop of flat leather 2 cm wide round the ledger, its inner run in the gap against the creel's weave, through which it is laced
      for (const dy of [-.065, .065]) { const y = yc + dy, e = .0015, W = LT + 2 * e + .002, Dd = LD + 2 * e + .002; st.push(box(.002, .02, Dd, x0 + LT + e, y, zc), box(.002, .02, Dd, x0 - e, y, zc), box(W, .02, .002, xc, y, zc + LD / 2 + e), box(W, .02, .002, xc, y, zc - LD / 2 - e)); }
      const lm = clothMat(sRGB(...D.packLedger), 'leather', { rough: .7 }), L = add(withBase(mergeUV(lea)), lm, 'packLedger');
      add(withBase(mergeUV(pg)), new THREE.MeshStandardMaterial({ color: sRGB(.82, .76, .6), roughness: .9 }), 'packLedgerPages');
      add(withBase(mergeUV(st)), clothMat(sRGB(...(D.belt || [.3, .2, .13])), 'leather'), 'packLedgerStraps');
      grp.userData.ledger = { x0, x1: x0 + LT, y0: yc - LH / 2, y1: yc + LH / 2, z0: .006, z1: .006 + LD }; }
  } else if (kind === 'frame') {
    const bm = new THREE.MeshStandardMaterial({ color: 0xffffff, map: birchTex(), roughness: .8 }), poles = [], up = [-1, 1].map(s => s * .16);
    for (const x of up) poles.push(poleGeom(new V(x, -P.H, .016), new V(x * .94, 0, .02), .017));
    for (const y of [-.04, -.33, -.6]) poles.push(poleGeom(new V(-.18, y, .02), new V(.18, y, .02), .012));
    for (const x of up) poles.push(poleGeom(new V(x, -P.H + .015, .016), new V(x, -P.H + .045, .22), .013));
    add(mergeUV(poles), bm, 'packFrame');
    // the hide bundle on the shelf, lashed with three turns of rope round it and the frame
    const BW = .34, BH = .42, BT = .17, bev = .035, s = new THREE.Shape(); { const x = BW / 2 - bev, y = BH / 2 - bev; s.moveTo(-x, -BH / 2); s.lineTo(x, -BH / 2); s.quadraticCurveTo(BW / 2, -BH / 2, BW / 2, -y); s.lineTo(BW / 2, y); s.quadraticCurveTo(BW / 2, BH / 2, x, BH / 2); s.lineTo(-x, BH / 2); s.quadraticCurveTo(-BW / 2, BH / 2, -BW / 2, y); s.lineTo(-BW / 2, -y); s.quadraticCurveTo(-BW / 2, -BH / 2, -x, -BH / 2); }
    const bg = new THREE.ExtrudeGeometry(s, { depth: BT - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: 3, curveSegments: 4 }); bg.translate(0, -P.H + .06 + BH / 2, .045 + bev);
    { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const zz = p.getZ(i) - .045, fx = 1 - (p.getX(i) / (BW / 2)) ** 2; p.setZ(i, p.getZ(i) + .025 * Math.max(0, fx) * zz / BT); } bg.computeVertexNormals(); }
    add(withBase(bg), clothMat(col, 'leather', { rough: .8 }), 'packHide');
    const turns = []; for (const y of [-P.H + .06 + BH * .2, -P.H + .06 + BH * .55, -P.H + .06 + BH * .88]) { const pts = [], hw = BW / 2 + .006, z0 = .005, z1 = .045 + BT + .02; for (const [px, pz] of [[-hw, z0], [hw, z0], [hw + .004, (z0 + z1) / 2], [hw * .9, z1], [0, z1 + .012], [-hw * .9, z1], [-hw - .004, (z0 + z1) / 2]]) pts.push(new V(px, y, pz)); turns.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 40, .005, 5, true)); }
    add(mergeUV(turns), rope, 'packRope');
    // a ram's horned skull lashed to the bundle's face (Session 2414, OG-051's Tid; `packSkull` is the bone): the cranium 13 cm across,
    // the long face down and out, two ringed horns curling back from the crown round past the cheeks, 38 cm along the curl; ~1,600 tris
    if (D.packSkull) { const sk = hornedSkullParts(D.packSkull), at = new THREE.Matrix4().makeRotationX(.25).setPosition(0, -P.H + .06 + BH * .7, .045 + BT + .03 + .06);
      for (const [g, m, nm] of sk) { g.applyMatrix4(at); add(withBase(g), m, nm); } }
  } else {
    // the stripes as a woven blanket's, from each end inward: the madder ground, a cream, a dark, a cream, the ground, an ochre band at the middle
    const r = P.H / 2, cream = sRGB(.84, .78, .64), dark = sRGB(.16, .1, .08), ochre = sRGB(.72, .5, .18), mats = { g: clothMat(col, 'wool'), c: clothMat(cream, 'wool'), d: clothMat(dark, 'wool'), o: clothMat(ochre, 'wool') };
    const half = [['g', .05], ['c', .012], ['d', .014], ['c', .012], ['g', .08], ['o', .024]], bands = [...half, ...half.slice(0, -1).reverse()], tot = bands.reduce((a, [, w]) => a + w, 0), by = { g: [], c: [], d: [], o: [] };
    let x0 = -P.W / 2; for (const [k, w] of bands) { const L = w / tot * P.W, g = new THREE.CylinderGeometry(r, r, L, 20, 1, true); g.rotateZ(Math.PI / 2); g.translate(x0 + L / 2, -r, r); by[k].push(g); x0 += L; }
    for (const k in by) add(withBase(mergeGeoms(by[k])), mats[k], k === 'g' ? 'packRoll' : 'packRollStripe');
    // its two ends: the cloth wound on itself (rollEndTex, a spiral of its edge round a dark core)
    const em = new THREE.MeshStandardMaterial({ color: col, map: rollEndTex(), roughness: .95 });
    for (const sx of [-1, 1]) { const e = new THREE.CircleGeometry(r, 20); e.rotateY(sx * Math.PI / 2); e.translate(sx * P.W / 2, -r, r); add(e, em, 'packRollEnd'); }
    // the two straps that tie it, 2.2 cm of leather round it
    const ties = []; for (const x of [-.15, .15]) { const t = new THREE.CylinderGeometry(r + .003, r + .003, .022, 28, 1, true); t.rotateZ(Math.PI / 2); t.translate(x, -r, r); ties.push(t); }
    add(withBase(mergeGeoms(ties)), clothMat(sRGB(...(D.belt || [.3, .2, .13])), 'leather', { side: THREE.DoubleSide }), 'packTies');
  }
  return grp;
}
// the curved back of the roll: how far its back stands off the plane at height v (its top at 0)
const backpackBackZ = (kind, P, v) => { if (kind !== 'roll') return 0; const r = P.H / 2, dy = v + r; return Math.abs(dy) >= r ? r : r - Math.sqrt(r * r - dy * dy); };
// a strap laid along rays from inside the body (the guige's way): each ray's surface within 3 cm of it (8 cm for a rigid piece's points),
// 4.5 mm over it, no dip narrower than 16 steps, pulled taut
function rayStrap(clouds, guide) {
  const rays = []; for (let k = 0; k < guide.length - 1; k++) for (let s = 0; s < 6; s++) { const t = s / 6; rays.push({ c: guide[k].c.clone().lerp(guide[k + 1].c, t), d: guide[k].d.clone().lerp(guide[k + 1].d, t).normalize() }); } rays.push(guide[guide.length - 1]);
  for (const r of rays) { let far = 0; eachPoint(clouds, (x, y, z, i) => { const dx = x - r.c.x, dy = y - r.c.y, dz = z - r.c.z, dd = dx * r.d.x + dy * r.d.y + dz * r.d.z; if (dd <= 0 || dd > .45) return; if (Math.hypot(dx - r.d.x * dd, dy - r.d.y * dd, dz - r.d.z * dd) < (i < 0 ? .08 : .03) && dd > far) far = dd; }); r.far = far + .0045; }
  { const f0 = rays.map(r => r.far); for (let k = 0; k < rays.length; k++) { let L = 0, Rr = 0; for (let j = 1; j <= 8; j++) { if (k - j >= 0) L = Math.max(L, f0[k - j]); if (k + j < rays.length) Rr = Math.max(Rr, f0[k + j]); } rays[k].far = Math.max(f0[k], Math.min(L, Rr) - .004); } }
  for (let p = 0; p < 4; p++) for (let k = 1; k < rays.length - 1; k++) rays[k].far = Math.max(rays[k].far, (rays[k - 1].far + rays[k + 1].far) / 2 - .002);
  return { pts: rays.map(r => r.c.clone().addScaledVector(r.d, r.far)), nrm: rays.map(r => r.d) };
}
function strapMesh(pts, nrm, W, mat, name) {
  const pos = [], idx = []; for (let k = 0; k < pts.length; k++) { const t = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]).normalize(), side = new THREE.Vector3().crossVectors(t, nrm[k]).normalize();
    for (const s of [-1, 1]) { const p = pts[k].clone().addScaledVector(side, s * W); pos.push(p.x, p.y, p.z); } if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('aBase', g.attributes.position);
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.shield = true; return m;
}
function buildBackpack(G, body, byName, meshes, root) {
  const D = G.dress, kind = BACKPACK[D.backpackKind] ? D.backpackKind : 'creel', P = BACKPACK[kind], R0 = PACK.rest, V = THREE.Vector3, CLEAR = .005, chest = byName['spine03'] || byName['spine04'];
  const neck = new V().setFromMatrixPosition(byName['neck01'].matrixWorld), armAny = i => i >= 0 && Math.abs(R0[i * 3]) > .2 && R0[i * 3 + 1] < .6;
  const clouds = wornClouds(body, meshes, root, true), C0 = new V(0, neck.y + P.top, neck.z);
  const frame = lean => { const N = new V(0, Math.sin(lean), -Math.cos(lean)), U = new V(0, Math.cos(lean), Math.sin(lean)); return { S: new V().crossVectors(U, N), U, N }; };
  const halfW = v => (P.Wb + (P.W - P.Wb) * (1 + v / P.H)) / 2;
  // the furthest point within the outline, less the back's own curve there, in a band of its height (fr..to of it, from the top down)
  const reach = (F, fr = 0, to = 1) => { let other = -1; eachPoint(clouds, (x, y, z, i) => { if (armAny(i)) return; const dx = x - C0.x, dy = y - C0.y, dz = z - C0.z, v = dx * F.U.x + dy * F.U.y + dz * F.U.z;
    if (v > .008 || v < -P.H - .008 || -v < fr * P.H || -v > to * P.H) return; const u = dx * F.S.x + dy * F.S.y + dz * F.S.z; if (Math.abs(u) > halfW(Math.min(0, v)) + .008) return; const d = dx * F.N.x + dy * F.N.y + dz * F.N.z; if (d < -.3) return; other = Math.max(other, d - backpackBackZ(kind, P, Math.max(-P.H, Math.min(0, v)))); }); return other; };
  const F0 = frame(0), lean = Math.max(0, Math.min(.3, Math.atan2(reach(F0, 0, .5) - reach(F0, .5, 1), P.H / 2))), F = frame(lean), back = reach(F) + CLEAR, C = C0.clone().addScaledVector(F.N, back);
  const grp = backpackParts(D, P, kind); grp.name = 'backpack'; grp.userData.kind = kind; grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.S, F.U, F.N)); grp.position.copy(C); root.add(grp); root.updateMatrixWorld(true);
  const inv = grp.matrixWorld.clone().invert(), v = new V();
  // the promise: no point of the person or what they wear inside it (within its outline, between its back and 8 cm in), the arms counted apart
  let inside = 0, armInside = 0, near = 1; eachPoint(clouds, (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (v.y > 0 || v.y < -P.H || Math.abs(v.x) > halfW(v.y)) return; const bz = backpackBackZ(kind, P, v.y);
    if (v.z > bz - .001 && v.z < bz + .08) { if (armAny(i)) armInside++; else inside++; } else if (v.z <= bz - .001 && !armAny(i)) near = Math.min(near, bz - v.z); });
  // the ledger (Session 2764): nothing of the person or what they wear within it or 5 mm of it, the arms counted apart, and the nearest arm point
  const LB = grp.userData.ledger; let ledgerSt = null; if (LB) { let lin = 0, larm = 0, lnear = 1; eachPoint(clouds, (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); const dx = Math.max(LB.x0 - v.x, 0, v.x - LB.x1), dy = Math.max(LB.y0 - v.y, 0, v.y - LB.y1), dz = Math.max(LB.z0 - v.z, 0, v.z - LB.z1), d = Math.hypot(dx, dy, dz);
    if (d < .005) { if (armAny(i)) larm++; else lin++; } if (armAny(i)) lnear = Math.min(lnear, d); }); ledgerSt = { inside: lin, armInside: larm, armNear: +lnear.toFixed(4), off: +LB.x0.toFixed(3) }; }
  // the straps: from the pack's top over each shoulder, down the chest, under the arm and back to its foot (the arms' skin left out, as
  // under the guige; nothing over the neck's foot and 3 cm)
  const strapClouds = wornClouds(body, meshes, root).filter(c => !(c.m && /^(backpack|pack)/.test(c.m.name))).map(c => c.ids ? { X: c.X, ids: c.ids.filter(i => !armAny(i) && c.X[i * 3 + 1] < neck.y + .06) } : { X: c.X.filter((_, k) => c.X[k - k % 3 + 1] < neck.y + .03), ids: null });
  const anchor = (u, vv, s) => new V(s * u, vv, backpackBackZ(kind, P, vv) + .006).applyMatrix4(grp.matrixWorld);
  const under = p => { const q = p.clone().applyMatrix4(inv); return q.y < .01 && q.y > -P.H - .01 && Math.abs(q.x) < halfW(Math.max(-P.H, Math.min(0, q.y))) + .01 && q.z < P.T && q.z > -.12; };
  const lmat = clothMat(sRGB(...(D.belt || [.3, .2, .13])), 'leather', { side: THREE.DoubleSide }), straps = []; let through = 0, tested = 0, worst = 0, len = 0, steps = 0;
  const sY = neck.y - .02, zc = neck.z + .02, armY = neck.y - .3;
  for (const s of [-1, 1]) { const guide = [], add = (c, d) => guide.push({ c, d: d.normalize() }), sh = new V(s * .125, sY - .12, zc), top = anchor(P.anc[0][0], P.anc[0][1], s), bot = anchor(P.anc[1][0], P.anc[1][1], s);
    for (let k = 0; k <= 5; k++) { const t = k / 5; add(new V(s * (.11 + .015 * t), Math.min(top.y, sY - .05) + (sY - .12 - Math.min(top.y, sY - .05)) * t, zc), new V(0, .45 * t, -1)); }
    for (let k = 1; k <= 8; k++) { const ph = -1.25 + k / 8 * 2.5; add(sh.clone(), new V(0, Math.cos(ph), Math.sin(ph))); }
    for (let k = 1; k <= 10; k++) { const t = k / 10; add(sh.clone().lerp(new V(s * .14, armY, zc), t), new V(s * .2 * t, .45 * (1 - t), 1)); }
    for (let k = 1; k <= 10; k++) { const a = k / 10 * Math.PI; add(new V(s * .1, armY, zc), new V(s * Math.sin(a), 0, Math.cos(a))); }
    for (let k = 1; k <= 4; k++) { const t = k / 4; add(new V(s * .1, armY + (bot.y - armY) * t, zc), new V(s * .2 * (1 - t), 0, -1)); }
    let { pts, nrm } = rayStrap(strapClouds, guide);
    // each end runs from where it would pass under the pack straight to its anchor
    const trim = (Pp, Nn, e) => { let k = 0; while (k < Pp.length - 1 && under(Pp[k])) k++; const out = Pp.slice(k), on = Nn.slice(k), f = out[0], n = Math.max(1, Math.round(f.distanceTo(e) / .01)), pre = [], pn = []; for (let j = 0; j < n; j++) { pre.push(e.clone().lerp(f, j / n)); pn.push(on[0]); } return [pre.concat(out), pn.concat(on)]; };
    [pts, nrm] = trim(pts, nrm, top); pts.reverse(); nrm.reverse(); [pts, nrm] = trim(pts, nrm, bot); pts.reverse(); nrm.reverse();
    const m = strapMesh(pts, nrm, .015, lmat, 'packStrap'); straps.push(m);
    for (let k = 0; k < pts.length; k++) { const d = nrm[k], t0 = pts[Math.min(k + 1, pts.length - 1)].clone().sub(pts[Math.max(k - 1, 0)]), t = t0.addScaledVector(d, -t0.dot(d)).normalize(), side = new V().crossVectors(t, d).normalize(), p0 = pts[k]; if (under(p0)) continue;
      eachPoint(strapClouds, (x, y, z) => { const dx = x - p0.x, dy = y - p0.y, dz = z - p0.z; if (Math.abs(dx * t.x + dy * t.y + dz * t.z) > .006 || Math.abs(dx * side.x + dy * side.y + dz * side.z) > .015) return; const h = dx * d.x + dy * d.y + dz * d.z; if (h < -.03 || h > .03) return; tested++; if (h > -.001) { through++; worst = Math.max(worst, h); } }); }
    for (let k = 1; k < pts.length; k++) len += pts[k].distanceTo(pts[k - 1]); steps += pts.length; }
  for (const m of straps) root.add(m); root.updateMatrixWorld(true); chest.attach(grp); for (const m of straps) chest.attach(m);
  let tris = 0; for (const o of [grp, ...straps]) o.traverse(m => { if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  let draws = straps.length ? 1 : 0; grp.traverse(m => { if (m.isMesh) draws++; });
  return { mesh: grp, stats: { kind, ledger: ledgerSt, lean: +lean.toFixed(3), back: +back.toFixed(3), inside, armInside, near: +near.toFixed(4), tris, draws, top: +(C.y - neck.y).toFixed(3), strap: { len: +len.toFixed(3), through, worst: +worst.toFixed(4), tested, steps } } };
}
// the end of a rolled map (Session 2144): the sheet wound on itself, a spiral of its edge in faint ink round a dark hollow core
function mapsTex() {
  if (FIT_TEX.maps) return FIT_TEX.maps;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), h = N / 2;
  x.fillStyle = '#d9cfb8'; x.fillRect(0, 0, N, N); x.strokeStyle = 'rgba(70,52,30,.75)'; x.lineWidth = 1.6; x.beginPath();
  for (let a = 0; a < Math.PI * 2 * 7; a += .05) { const r = h * (.22 + .76 * a / (Math.PI * 2 * 7)), px = h + r * Math.cos(a), py = h + r * Math.sin(a); a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  x.fillStyle = '#2a2016'; x.beginPath(); x.arc(h, h, h * .2, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return FIT_TEX.maps = t;
}
// ── the astrolabe (Session 2141, L2; OG-053's travelling scholar: "belt of instruments"; his things: "a brass astrolabe") ──
// A brass astrolabe 13 cm across, hung plumb from the belt at the right hip on a leather thong, its face turned out, as a scholar
// on the road carries the one instrument he will not put in a bag. The mater is a lathe 6 mm thick with a raised limb 6 mm wide
// round its face; the throne over it is a lobed bracket 4.2 cm across with the shackle through it and the hanging ring on that.
// The face is one canvas read as colour and bump, as the herald's device is (astroTex): the limb's degree scale, the plate's
// almucantars, tropics and horizon cut in, and the rete over them raised (its outer ring, the ecliptic set off the middle, the
// bars and thirteen star pointers). A pin and its horse through the middle, the alidade across the back. Built in its own frame:
// x across, y up, z out of its face, its back at z 0, the ring's top (where the thong takes it) at the origin. It hangs from the
// belt's lower edge at the right side (pi/2 round from the front; turned 0.1 rad a step toward the front, to 0.9, then toward the
// back, to 0.4, until the arm and whatever its fist holds are clear), its back laid 5 mm outside whatever lies within its outline and under the thong (the hip, the coat).
// Carried by the hips. `astrolabe` is the brass's colour
const ASTRO = { R: .065, T: .006, back: .002, limb: .006, rim: .0015, drop: .075 };
ASTRO.hang = ASTRO.R + .045;
function astroTex() {
  if (FIT_TEX.astro) return FIT_TEX.astro;
  const W = 512, C = W / 2, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d');
  const gr = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; }, P = (r, a, cx = C, cy = C) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const ring = (r, w, v, cx = C, cy = C) => { x.lineWidth = w; x.strokeStyle = gr(v); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); };
  const line = (a, b, w, v) => { x.lineWidth = w; x.strokeStyle = gr(v); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
  x.fillStyle = gr(.72); x.fillRect(0, 0, W, W);
  // the limb (from 206 out): a raised band, its degree scale cut in, every fifth long, every fifteenth to the inner edge
  ring(232, 52, .9); ring(207, 3, .35); ring(253, 4, .5);
  for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI, l = i % 3 === 0 ? 24 : 12; line(P(256, a), P(256 - l, a), i % 3 === 0 ? 3 : 2, .3); }
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 2 * Math.PI; x.fillStyle = gr(.3); x.beginPath(); x.arc(...P(220, a), 4, 0, 7); x.fill(); }
  // the plate, sunk under the limb: the almucantars (circles of altitude set toward the zenith), the tropics, the horizon, the hours
  x.fillStyle = gr(.6); x.beginPath(); x.arc(C, C, 204, 0, 7); x.fill();
  for (let k = 0; k < 9; k++) { const r = 150 - k * 15, cy = C - 40 - k * 9; x.save(); x.beginPath(); x.arc(C, C, 200, 0, 7); x.clip(); ring(r, 1.6, .4, C, cy); x.restore(); }
  for (const r of [78, 128, 200]) ring(r, 2, .42);
  for (let k = 0; k < 12; k++) { const a = Math.PI * (.05 + k * .075); x.save(); x.beginPath(); x.arc(C, C, 200, 0, 7); x.clip(); line(P(78, a), P(200, a), 1.4, .42); x.restore(); }
  line([C - 200, C], [C + 200, C], 2, .42); line([C, C - 200], [C, C + 200], 2, .42);
  // the rete, raised over the plate: each piece drawn wide in shadow, then in brass, then a lit crown
  const raised = (draw, w) => { for (const [k, v] of [[w + 6, .22], [w, .86], [Math.max(1, w * .35), 1]]) { x.lineWidth = k; x.strokeStyle = gr(v); x.fillStyle = gr(v); draw(); } };
  raised(() => { x.beginPath(); x.arc(C, C, 196, 0, 7); x.stroke(); }, 9);
  raised(() => { x.beginPath(); x.arc(C, C - 42, 128, 0, 7); x.stroke(); }, 12);
  raised(() => { x.beginPath(); x.arc(C, C, 78, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); }, 7);
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) raised(() => { x.beginPath(); x.moveTo(...P(20, a)); x.lineTo(...P(194, a)); x.stroke(); }, 7);
  // the star pointers: a flame from a bar or ring to its star's point
  const stars = [[.3, 182, 150], [.9, 170, 120], [1.35, 158, 120], [1.9, 186, 160], [2.4, 150, 112], [2.8, 176, 140], [3.3, 186, 150], [3.7, 160, 118], [4.1, 140, 100], [4.5, 176, 145], [5.0, 186, 155], [5.5, 150, 110], [5.95, 172, 140]];
  for (const [a, tip, base] of stars) { const t = P(tip, a), l = P(base, a - .09), r = P(base, a + .09), b = P(base - 14, a);
    for (const [w, v] of [[6, .22], [0, .9]]) { x.lineWidth = w; x.strokeStyle = gr(v); x.fillStyle = gr(v); x.beginPath(); x.moveTo(...t); x.quadraticCurveTo(...l, ...b); x.quadraticCurveTo(...r, ...t); x.closePath(); if (w) x.stroke(); else x.fill(); }
    x.fillStyle = gr(1); x.beginPath(); x.arc(...t, 2.6, 0, 7); x.fill(); }
  ring(14, 10, .25); ring(14, 5, .95);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return FIT_TEX.astro = t;
}
export function astrolabeParts(D) {
  const K = ASTRO, R = K.R, parts = [], col = sRGB(...(Array.isArray(D.astrolabe) ? D.astrolabe : [.72, .55, .26]));
  const brass = new THREE.MeshStandardMaterial({ color: col, metalness: .6, roughness: .38, side: THREE.DoubleSide }); brass.map = brass.bumpMap = astroTex(); brass.bumpScale = 2.4; brass.name = 'astrolabe';
  const plain = new THREE.MeshStandardMaterial({ color: col, metalness: .62, roughness: .42 });
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  const cy = -K.hang, zF = K.T;
  // the mater: back, side, the limb's rim and the plate sunk inside it; uv laid flat over the face (the side takes the limb's scale)
  const prof = [[0, K.back], [R, K.back], [R, zF + K.rim], [R - K.limb, zF + K.rim], [R - K.limb, zF], [0, zF]].map(([r, h]) => new THREE.Vector2(r, h));
  const mater = new THREE.LatheGeometry(prof, 56); mater.rotateX(Math.PI / 2); mater.translate(0, cy, 0);
  { const p = mater.attributes.position, uv = mater.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (2 * R), .5 + (p.getY(i) - cy) / (2 * R)); uv.needsUpdate = true; }
  add(mater, brass, 'astroMater');
  // the throne: a lobed bracket standing on the limb, pierced for the shackle
  const s = new THREE.Shape(), y0 = R - .01; s.moveTo(-.021, y0); s.quadraticCurveTo(-.022, R + .006, -.013, R + .011); s.quadraticCurveTo(-.012, R + .024, 0, R + .026);
  s.quadraticCurveTo(.012, R + .024, .013, R + .011); s.quadraticCurveTo(.022, R + .006, .021, y0); s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, R + .017, .0035, 0, Math.PI * 2, true); s.holes.push(hole);
  const th = new THREE.ExtrudeGeometry(s, { depth: K.T - K.back - .001, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0006, bevelSegments: 1, curveSegments: 4 }); th.translate(0, cy, K.back + .0006);
  add(th, plain, 'astroThrone');
  // the shackle through the throne's hole, across the disc's plane; the ring on it, in the plane
  const sh = new THREE.TorusGeometry(.0055, .0015, 6, 14); sh.rotateY(Math.PI / 2); sh.translate(0, cy + R + .0215, K.T / 2 + .0003); add(sh, plain, 'astroShackle');
  const rg = new THREE.TorusGeometry(.0105, .002, 6, 18); rg.translate(0, -.0125, K.T / 2 + .0003); add(rg, plain, 'astroRing');
  // the pin through the middle and its horse across the face; the alidade on the back (between the back and the hip)
  const pin = new THREE.CylinderGeometry(.0028, .0028, K.T + .006, 10); pin.rotateX(Math.PI / 2); pin.translate(0, cy, K.T / 2 + .001); add(pin, plain, 'astroPin');
  const horse = new THREE.BoxGeometry(.016, .004, .0028); horse.translate(0, cy, K.T + .0045); add(horse, plain, 'astroHorse');
  const al = new THREE.BoxGeometry(2 * R - .008, .011, K.back * .9); al.rotateZ(.55); al.translate(0, cy, K.back * .45); add(al, plain, 'astroAlidade');
  return parts;
}
function buildAstrolabe(G, body, byName, meshes, root) {
  const K = ASTRO;
  return hangFromBelt(G, body, byName, meshes, root, { K, R: K.R, low: K.R, T: K.T, ringZ: K.T / 2 + .0003, front: K.T + K.rim, side: 'R', name: 'astrolabe', parts: () => astrolabeParts(G.dress),
    within: v => Math.hypot(v.x, v.y + K.hang) <= K.R || Math.abs(v.x) < .022 && v.y > -K.hang + K.R - .01 && v.y < -K.hang + K.R + .026 });
}
// a thing hung plumb from the belt's lower edge on a leather thong at one hip (Session 2141's astrolabe, made general in Session 2414 for
// the reliquary): `side` 'R' or 'L', turned toward the front a step at a time until that arm and what its fist holds are clear. The
// spec: `K.drop` (the thong's run under the belt) and `K.hang` (from the thong's end to the thing's middle), `R` its half width, `low` how
// far it reaches under its middle, `T` its depth out from the hip, `ringZ` where the thong takes it, `front` its face, `within(v)` whether
// a point in its own frame is inside its outline, `parts()` its meshes (x across, y up, z out, its back at z 0, the thong's end at the origin)
// a robe's cord in place of the belt (Session 2414, Elidan's reliquary): the ring's lower half as the belt's lower edge, its middle and height
function cordReach(root) {
  const cord = root.children.find(m => m.name === 'cord'); if (!cord) return null;
  const BP = cord.geometry.attributes.position.array, n = BP.length / 3; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += BP[i * 3]; cy += BP[i * 3 + 1]; cz += BP[i * 3 + 2]; } cx /= n; cy /= n; cz /= n;
  const edgeIds = []; let yE = 0; for (let i = 0; i < n; i++) if (BP[i * 3 + 1] < cy - .003) { edgeIds.push(i); yE += BP[i * 3 + 1]; } if (!edgeIds.length) return null;
  return { BP, edgeIds, cx, cz, yE: yE / edgeIds.length };
}
function hangFromBelt(G, body, byName, meshes, root, Sp) {
  const D = G.dress, K = Sp.K, R = Sp.R, R0 = PACK.rest, V = THREE.Vector3, hipB = byName['spine01'] || byName['spine02'], CLEAR = .005, sg = Sp.side === 'L' ? 1 : -1;
  const B = beltReach(body, meshes, root, .02) || cordReach(root); if (!B) return null;
  const { BP, edgeIds, cx, cz, yE } = B, yHang = yE - K.drop, yLow = yHang - K.hang - Sp.low - .01;
  // that side's arm, its skin and its sleeve; and the staff, spear or crossbow in that fist (rigid, carried by the wrist), asked as the arm
  const fistRe = Sp.side === 'L' ? /^wrist\.L$|^hand\.L$/ : /^wrist\.R$|^hand\.R$/;
  const inFist = m => { for (let p = m.parent; p; p = p.parent) if (fistRe.test(p.name)) return true; return false; };
  const armOf = i => i >= 0 && sg * R0[i * 3] > .2 && R0[i * 3 + 1] < .6, clouds = wornClouds(body, meshes, root).filter(c => c.m.isSkinnedMesh || !inFist(c.m));
  const held = []; root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && inFist(m)) held.push(m); });
  const heldPts = held.map(m => { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); return o; });
  const frame = ph => { const N = new V(Math.sin(ph), 0, Math.cos(ph)), S = new V(Math.cos(ph), 0, -Math.sin(ph)); return { N, S }; };
  // the belt's lower edge round the body at ph: its furthest point out within 0.08 rad
  const edgeR = ph => { let r = 0; for (const i of edgeIds) { const dx = BP[i * 3] - cx, dz = BP[i * 3 + 2] - cz; let da = Math.atan2(dx, dz) - ph; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < .08) r = Math.max(r, Math.hypot(dx, dz)); } return r; };
  // the furthest point along N within the outline (the disc and the thong's run over it, from the belt's edge down), the arm apart;
  // and the arm's (and what its fist holds) within the instrument's own depth, from its back to a centimetre past its face
  const reach = (F, back = null) => { let other = -1, arm = -1; const look = (x, y, z, isArm) => { if (y > yE + .005 || y < yLow) return; const dx = x - cx, dz = z - cz, u = dx * F.S.x + dz * F.S.z, d = dx * F.N.x + dz * F.N.z;
      if (Math.abs(u) > (y > yHang - .02 ? .02 : R + .008)) return; if (isArm) { if (back != null && d > back - .003 && d < back + Sp.T + .012) arm = Math.max(arm, d); } else other = Math.max(other, d); };
    eachPoint(clouds, (x, y, z, i) => look(x, y, z, armOf(i))); for (const X of heldPts) for (let k = 0; k < X.length; k += 3) look(X[k], X[k + 1], X[k + 2], true); return { other, arm }; };
  let ph, F, back, rE, tries = 0, armIn = true;
  for (const off of Sp.offs || [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, -.1, -.2, -.3, -.4]) { ph = sg * (Math.PI / 2 - off); F = frame(ph); rE = edgeR(ph); back = Math.max(reach(F).other, rE) + CLEAR; tries++; armIn = reach(F, back).arm > -1; if (!armIn) break; }
  if (armIn) { ph = sg * Math.PI / 2; F = frame(ph); rE = edgeR(ph); back = Math.max(reach(F).other, rE) + CLEAR; }
  const grp = new THREE.Group(); grp.name = Sp.name; for (const m of Sp.parts()) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; grp.add(m); }
  grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.S, new V(0, 1, 0), F.N)); grp.position.set(cx, yHang, cz).addScaledVector(F.N, back); root.add(grp); root.updateMatrixWorld(true);
  // the thong, 1.2 cm of the satchel's leather (lighter than the belt; the belt's without one): over the belt's top from behind it, down its face, and on to the ring's top
  const TW0 = .012, at = (r, y) => new V(cx, y, cz).addScaledVector(F.N, r), ringTop = at(back + Sp.ringZ, yHang), pts = [at(rE - .006, yE + .057), at(rE + .003, yE + .052)];
  for (let k = 1; k <= 6; k++) pts.push(at(rE + .003, yE + .052 - .052 * k / 6));
  // below the belt it lies on what it hangs over: at each of ten steps down, 3 mm over the furthest point within its width, drawn taut
  // (no step under the line between its neighbours), and never inside the straight run to the ring
  const NT = 10, far = []; for (let k = 1; k <= NT; k++) { const y = yE + (yHang - yE) * k / NT, lin = rE + .003 + (back + Sp.ringZ - rE - .003) * k / NT; let f = -1;
    eachPoint(clouds, (x, yy, z, i) => { if (armOf(i) || Math.abs(yy - y) > .008) return; const dx = x - cx, dz = z - cz; if (Math.abs(dx * F.S.x + dz * F.S.z) > TW0) return; f = Math.max(f, dx * F.N.x + dz * F.N.z); }); far.push(Math.max(f + .003, lin)); }
  far[NT - 1] = back + Sp.ringZ; for (let q = 0; q < 4; q++) for (let k = 0; k < NT - 1; k++) far[k] = Math.max(far[k], ((k ? far[k - 1] : rE + .003) + far[k + 1]) / 2 - .001);
  for (let k = 1; k <= NT; k++) pts.push(at(far[k - 1], yE + (yHang - yE) * k / NT));
  const TW = TW0 / 2, pos = [], idx = []; for (let k = 0; k < pts.length; k++) { for (const sg of [-1, 1]) { const p = pts[k].clone().addScaledVector(F.S, sg * TW); pos.push(p.x, p.y, p.z); } if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals(); tg.setAttribute('aBase', tg.attributes.position);
  const thong = new THREE.Mesh(tg, clothMat(sRGB(...(D.satchel || D.belt || [.3, .2, .13])), 'leather', { side: THREE.DoubleSide })); thong.name = Sp.name + 'Thong'; thong.castShadow = thong.receiveShadow = true; thong.userData.shield = true;
  // the promise: no point of the person or what they wear inside the instrument (within its disc or throne, between its back and its
  // face's rim), and the nearest under its back
  const inv = grp.matrixWorld.clone().invert(), v = new V(); let inside = 0, near = 1, tested = 0;
  eachPoint(clouds, (x, y, z) => { v.set(x, y, z).applyMatrix4(inv); if (!Sp.within(v) || v.z < -.05 || v.z > Sp.front) return; tested++; if (v.z > -.0005) inside++; else near = Math.min(near, -v.z); });
  root.add(thong); hipB.attach(grp); hipB.attach(thong);
  let tris = idx.length / 3; grp.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: grp, stats: { turn: +ph.toFixed(2), tries, armIn, inside, tested, near: +near.toFixed(4), out: +(back - rE).toFixed(3), below: +(yE - (yHang - K.hang - Sp.low)).toFixed(3), across: 2 * R, tris, held: held.length } };
}
// ── the reliquary (Session 2414, L2; OG-051's Sister Elidan, "candles and a reliquary"; Michael's B on #1704, the sheet's faces) ──
// A box of oak for what the gates give back, 13 cm long, 7 tall and 8 deep, under a gabled lid, gilt at its four corners, round its
// foot and along the ridge, a red stone set in its face; hung from the belt at the left hip on a thong through a leather loop on the
// ridge, its length along the hip (the lantern is in the right fist). Hung as the astrolabe is (`hangFromBelt`). `reliquary` is the oak
const RELIQ = { W: .13, H: .07, T: .08, loop: .016 };
RELIQ.hang = RELIQ.H / 2 + .032 + RELIQ.loop; RELIQ.drop = .06;
export function reliquaryParts(D) {
  const K = RELIQ, parts = [], oak = clothMat(sRGB(...(Array.isArray(D.reliquary) ? D.reliquary : [.3, .19, .1])), 'leather', { rough: .7 }), gilt = new THREE.MeshStandardMaterial({ color: sRGB(.74, .56, .2), metalness: .85, roughness: .32 });
  const add = (gs, m, name) => { const o = new THREE.Mesh(mergeUV(gs), m); o.name = name; parts.push(o); return o; }, cy = -K.hang, cz = K.T / 2 + .002;
  const wood = [], gold = [], box = new THREE.BoxGeometry(K.W, K.H, K.T); box.translate(0, cy, cz); wood.push(box);
  // the lid: two slopes meeting 3 cm over the box's top, a little proud of it all round
  for (const s of [-1, 1]) { const rf = new THREE.BoxGeometry(K.W + .006, .006, K.T * .62); rf.rotateX(s * .62); rf.translate(0, cy + K.H / 2 + .017, cz + s * K.T * .25); wood.push(rf); }
  { const gab = new THREE.Shape(); gab.moveTo(-K.T / 2, 0); gab.lineTo(K.T / 2, 0); gab.lineTo(0, .03); gab.closePath(); const gg = new THREE.ExtrudeGeometry(gab, { depth: K.W - .002, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(-(K.W - .002) / 2, cy + K.H / 2, cz); wood.push(gg); }
  const ridge = new THREE.CylinderGeometry(.004, .004, K.W + .01, 8); ridge.rotateZ(Math.PI / 2); ridge.translate(0, cy + K.H / 2 + .032, cz); gold.push(ridge);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = new THREE.BoxGeometry(.008, K.H + .004, .008); b.translate(sx * (K.W / 2 - .002), cy, cz + sz * (K.T / 2 - .002)); gold.push(b); }
  const band = new THREE.BoxGeometry(K.W + .004, .008, K.T + .004); band.translate(0, cy - K.H / 2 + .006, cz); gold.push(band);
  add(wood, oak, 'reliqBox'); add(gold, gilt, 'reliqGilt');
  const stone = new THREE.SphereGeometry(.007, 10, 8); stone.scale(1, 1, .6); stone.translate(0, cy + .004, cz + K.T / 2 + .002);
  add([stone], new THREE.MeshStandardMaterial({ color: sRGB(.5, .05, .06), metalness: .2, roughness: .2 }), 'reliqStone');
  // the loop on the ridge, across the box's length, that the thong runs through; its top at the origin
  const lp = new THREE.TorusGeometry(K.loop, .003, 6, 12, Math.PI); lp.rotateY(Math.PI / 2); lp.translate(0, cy + K.H / 2 + .032, cz); add([lp], clothMat(sRGB(...(D.belt || [.3, .2, .13])), 'leather'), 'reliqLoop');
  return parts;
}
function buildReliquary(G, body, byName, meshes, root) {
  const K = RELIQ, top = -K.hang + K.H / 2 + .036;
  return hangFromBelt(G, body, byName, meshes, root, { K, R: K.W / 2 + .004, low: K.H / 2 + .002, T: K.T + .006, ringZ: K.T / 2 + .002, front: K.T + .008, side: 'L', name: 'reliquary', offs: [.6, .7, .8, .9, 1, 1.1, 1.2, .5, .4, .3, .2, .1, 0, -.1, -.2, -.3, -.4], parts: () => reliquaryParts(G.dress),
    within: v => Math.abs(v.x) < K.W / 2 + .004 && v.y > -K.hang - K.H / 2 - .002 && v.y < top - .01 * Math.abs(v.z - K.T / 2) / (K.T / 2) });
}
// ── the seal and the scribe's gear (Session 2202, L2; OG-053's travelling scholar: "belt of instruments"; his things: "a wax seal";
// canon Q6: he presses a Royal Mage Corps wax seal into your hand) ──
// The rest of the belt: what a scholar on the road writes and seals with, hung together from one bronze ring at the belt's lower edge
// at the front of the left hip (the satchel rides behind it, the astrolabe on the right). Left to right as he wears it:
// - the penner, a leather pen case 3.1 by 1.9 cm and 18.5 cm long with its cap 5.3 cm over the top, both ends domed, a loop on the cap;
// - the seal matrix, a bronze disc 3.2 cm across and 7 mm thick on a lug, its face cut in reverse (intaglio) with the wheel-and-compass
//   inside a ring of lettering (sealTex: the herald's device mirrored and its relief turned to cuts). The canon names no device for the
//   Corps, so the matrix carries the one Aldwyn wears; a named device is a canvas swap. Its face turned out;
// - the inkhorn, a cow's horn tip 10 cm long, 2.7 cm across its mouth and bent out at its point, a leather collar and a wooden stopper.
// Cords of the satchel's leather run from the ring to the cap's loop, the lug and the collar. Built in its own frame: x across, y up, z out,
// the backs at z 0, the ring at the origin. Placed as the astrolabe is (turned from the front-left until the left arm is clear), but tilted
// about the ring so its back lies along whatever it hangs over (a coat's flare), not plumb off its furthest point.
// Carried by the hips. `penner` is the case's leather, `seal` the matrix's bronze; either asks for the whole set
const SKIT = { drop: .035, clear: .005, pen: { x: -.032, rx: .0155, rz: .0095, top: -.05, bot: -.235, capTop: -.012, capBot: -.065, crx: .0172, crz: .0112 },
  seal: { x: 0, r: .016, t: .007, y: -.034 }, horn: { x: .034, r0: .0135, r1: .002, top: -.03, len: .1, bend: .022 } };
function sealTex() {
  if (FIT_TEX.seal) return FIT_TEX.seal;
  const W = 512, C = W / 2, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d');
  const gr = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; }, ring = (r, w, v) => { x.lineWidth = w; x.strokeStyle = gr(v); x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); };
  // drawn as relief (light is high), then turned over: what stands up on a seal's wax is cut into its matrix
  x.fillStyle = gr(.2); x.fillRect(0, 0, W, W);
  ring(246, 12, .9); ring(196, 6, .9);
  // the legend: 34 letters round the band, each two to four strokes of a seeded hand, a cross at the top where it starts
  let s = 2202; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.lineCap = 'round'; x.strokeStyle = gr(.92); x.lineWidth = 7;
  for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (i + .5) / 34 * 2 * Math.PI; x.save(); x.translate(C + 221 * Math.cos(a), C + 221 * Math.sin(a)); x.rotate(a + Math.PI / 2);
    if (i === 0) { x.beginPath(); x.moveTo(0, -13); x.lineTo(0, 13); x.moveTo(-10, 0); x.lineTo(10, 0); x.stroke(); }
    else { const n = 2 + Math.floor(rnd() * 3); x.beginPath(); for (let k = 0; k < n; k++) { const kind = Math.floor(rnd() * 3), u = -9 + k * 18 / Math.max(1, n - 1);
      if (kind === 0) { x.moveTo(u, -13); x.lineTo(u, 13); } else if (kind === 1) { x.moveTo(u - 6, -13); x.lineTo(u + 6, 13); } else { x.moveTo(u - 7, 0); x.lineTo(u + 7, 0); } } x.stroke(); }
    x.restore(); }
  // the device: the herald's wheel-and-compass, in the middle at three-quarters of its size
  const H = heraldTex().image; x.save(); x.beginPath(); x.arc(C, C, 190, 0, 7); x.clip(); x.drawImage(H, C - 190, C - 190, 380, 380); x.restore();
  // mirrored (a matrix is cut backwards) and its relief inverted into cuts
  const o = document.createElement('canvas'); o.width = o.height = W; const y = o.getContext('2d'); y.translate(W, 0); y.scale(-1, 1); y.drawImage(c, 0, 0);
  y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'difference'; y.fillStyle = '#fff'; y.fillRect(0, 0, W, W);
  y.globalCompositeOperation = 'source-over'; y.fillStyle = 'rgba(255,255,255,.18)'; y.fillRect(0, 0, W, W);
  const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return FIT_TEX.seal = t;
}
// a tube of an elliptic section (rx across, rz deep) from y0 down to y1, its back on z 0, its ends domed (dome: the end's height)
function sKitTube(x0, rx, rz, y0, y1, dome0, dome1, seg = 14) {
  const pts = [], N = 4; for (let k = N; k >= 0; k--) { const a = k / N * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a), y0 + dome0 * Math.sin(a))); }
  for (let k = 0; k <= N; k++) { const a = k / N * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a), y1 - dome1 * Math.sin(a))); }
  pts[0].x = 0; pts[pts.length - 1].x = 0; pts.reverse();
  const g = new THREE.LatheGeometry(pts, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, x0 + p.getX(i) * rx, p.getY(i), rz + p.getZ(i) * rz);
  g.computeVertexNormals(); return g;
}
export function scholarKitParts(D) {
  const K = SKIT, parts = [], add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  const leatherC = sRGB(...(Array.isArray(D.penner) ? D.penner : [.3, .19, .11])), bronzeC = sRGB(...(Array.isArray(D.seal) ? D.seal : [.62, .45, .24]));
  const leather = clothMat(leatherC, 'leather'), cord = clothMat(sRGB(...(D.satchel || D.belt || [.3, .2, .13])), 'leather');
  const bronze = new THREE.MeshStandardMaterial({ color: bronzeC, metalness: .6, roughness: .45 });
  const face = new THREE.MeshStandardMaterial({ color: bronzeC, metalness: .6, roughness: .4 }); face.map = face.bumpMap = sealTex(); face.bumpScale = 2.4; face.name = 'seal';
  const horn = new THREE.MeshStandardMaterial({ color: sRGB(.74, .64, .46), roughness: .42, metalness: .02 }), wood = new THREE.MeshStandardMaterial({ color: sRGB(.36, .24, .14), roughness: .7 });
  // the penner: the case and its cap (a size over it), a loop on the cap's crown
  const P = K.pen; add(sKitTube(P.x, P.rx, P.rz, P.capBot + .006, P.bot, 0, .012), leather, 'pennerCase');
  add(sKitTube(P.x, P.crx, P.crz, P.capTop, P.capBot, .008, 0), leather, 'pennerCap');
  const pl = new THREE.TorusGeometry(.0042, .0013, 5, 10); pl.translate(P.x, P.capTop + .0035, P.crz); add(pl, leather, 'pennerLoop');
  // the seal matrix: the disc, its face toward z (uv flat over it), its edge and back plain; the lug on its top
  const S = K.seal, dg = new THREE.CylinderGeometry(S.r, S.r, S.t, 28); dg.rotateX(Math.PI / 2); dg.translate(S.x, S.y, S.t / 2);
  { const p = dg.attributes.position, uv = dg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + (p.getX(i) - S.x) / (2 * S.r), .5 + (p.getY(i) - S.y) / (2 * S.r)); uv.needsUpdate = true; }
  const faceG = dg.clone(); { const keep = [], I = dg.index.array, p = dg.attributes.position; for (let t = 0; t < I.length; t += 3) if (p.getZ(I[t]) > S.t - 1e-4 && p.getZ(I[t + 1]) > S.t - 1e-4 && p.getZ(I[t + 2]) > S.t - 1e-4) keep.push(I[t], I[t + 1], I[t + 2]); faceG.setIndex(keep);
    const rest = []; for (let t = 0; t < I.length; t += 3) if (!(p.getZ(I[t]) > S.t - 1e-4 && p.getZ(I[t + 1]) > S.t - 1e-4 && p.getZ(I[t + 2]) > S.t - 1e-4)) rest.push(I[t], I[t + 1], I[t + 2]); dg.setIndex(rest); }
  add(faceG, face, 'sealFace'); add(dg, bronze, 'sealMatrix');
  const lugS = new THREE.Shape(); lugS.moveTo(-.006, S.y + S.r - .004); lugS.lineTo(-.0045, S.y + S.r + .006); lugS.quadraticCurveTo(0, S.y + S.r + .0115, .0045, S.y + S.r + .006); lugS.lineTo(.006, S.y + S.r - .004); lugS.closePath();
  const lh = new THREE.Path(); lh.absarc(0, S.y + S.r + .0055, .0022, 0, Math.PI * 2, true); lugS.holes.push(lh);
  const lug = new THREE.ExtrudeGeometry(lugS, { depth: .0035, bevelEnabled: false, curveSegments: 5 }); lug.translate(S.x, 0, .0018); add(lug, bronze, 'sealLug');
  // the inkhorn: a lathe from its mouth to its point, bent outward along its length; the collar and the stopper
  const Hn = K.horn, prof = []; for (let k = 0; k <= 8; k++) { const t = k / 8; prof.push(new THREE.Vector2(Hn.r1 + (Hn.r0 - Hn.r1) * Math.pow(1 - t, .8), Hn.top - Hn.len * t)); }
  prof.unshift(new THREE.Vector2(0, Hn.top)); prof.push(new THREE.Vector2(0, Hn.top - Hn.len)); prof.reverse();
  const hg = new THREE.LatheGeometry(prof, 12), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const t = (Hn.top - hp.getY(i)) / Hn.len; hp.setXYZ(i, Hn.x + hp.getX(i) + Hn.bend * t * t, hp.getY(i), Hn.r0 + hp.getZ(i)); }
  hg.computeVertexNormals(); add(hg, horn, 'inkhorn');
  const col = new THREE.CylinderGeometry(Hn.r0 + .0012, Hn.r0 + .0008, .012, 14); col.translate(Hn.x, Hn.top - .006, Hn.r0); add(col, leather, 'inkhornCollar');
  const st = new THREE.CylinderGeometry(.0085, .0102, .016, 10); st.translate(Hn.x, Hn.top + .008, Hn.r0); add(st, wood, 'inkhornStopper');
  // the ring at the origin, and the cords from it to the cap's loop, the lug and the collar, each sagging a little
  const rg = new THREE.TorusGeometry(.0085, .0017, 6, 16); rg.translate(0, -.0085, .005); add(rg, bronze, 'scholarRing');
  const cordTo = (a, b, sag, name) => { const m = a.clone().lerp(b, .5); m.y -= sag; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b]), 8, .0013, 4, false); add(g, cord, name); };
  const V = THREE.Vector3; cordTo(new V(-.006, -.014, .005), new V(P.x, P.capTop + .0035, P.crz), .004, 'pennerCord');
  cordTo(new V(0, -.017, .004), new V(S.x, S.y + S.r + .0055, .0035), .001, 'sealCord');
  cordTo(new V(.006, -.014, .005), new V(Hn.x - Hn.r0 * .7, Hn.top - .003, Hn.r0 * .6), .004, 'inkhornCord');
  return parts;
}
// what the set covers, in its own frame, piece by piece (for the hang and the promise): [x0, x1, y0, y1, z1]
const SKIT_BOX = (() => { const P = SKIT.pen, S = SKIT.seal, H = SKIT.horn;
  return [[P.x - P.crx, P.x + P.crx, P.bot - .012, P.capTop + .008, 2 * P.crz], [S.x - S.r, S.x + S.r, S.y - S.r, S.y + S.r + .012, .0072], [H.x - H.r0 - .002, H.x + H.r0 + H.bend + .002, H.top - H.len, H.top + .016, 2 * H.r0 + .002]]; })();
function buildScholarKit(G, body, byName, meshes, root) {
  const D = G.dress, K = SKIT, R0 = PACK.rest, V = THREE.Vector3, hipB = byName['spine01'] || byName['spine02'];
  const B = beltReach(body, meshes, root, .02); if (!B) return null;
  const { BP, edgeIds, cx, cz, yE } = B, yHang = yE - K.drop, X0 = -.052, X1 = .062, LOW = .245;
  // the left arm and its sleeve are asked only whether they come in front of it; so is whatever either fist holds (rigid, under a wrist),
  // which counts as an arm here: a staff held forward must not push the set off the belt
  const inFist = m => { for (let p = m.parent; p; p = p.parent) if (/^wrist\.[LR]$|^hand\.[LR]$/.test(p.name)) return true; return false; };
  const armOf = i => i >= 0 && R0[i * 3] > .2 && R0[i * 3 + 1] < .6, clouds = wornClouds(body, meshes, root).filter(c => c.m.isSkinnedMesh || !inFist(c.m));
  const heldPts = []; root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && inFist(m)) { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); heldPts.push(o); } });
  const frame = ph => ({ N: new V(Math.sin(ph), 0, Math.cos(ph)), S: new V(Math.cos(ph), 0, -Math.sin(ph)) });
  // the belt's face at a turn: the furthest of the belt's points (its band and edge, within 6 cm over its lower edge) within 1.5 cm across
  const BN = BP.length / 3, edgeR = ph => { const F = frame(ph); let r = 0; for (let i = 0; i < BN; i++) { const y = BP[i * 3 + 1]; if (y < yE - .005 || y > yE + .06) continue; const dx = BP[i * 3] - cx, dz = BP[i * 3 + 2] - cz; if (Math.abs(dx * F.S.x + dz * F.S.z) > .015) continue; r = Math.max(r, dx * F.N.x + dz * F.N.z); } return r; };
  // at a turn: the back's distance out at the ring (what lies within 2 cm under it, and the belt's edge) and the tilt that clears all
  // below, both 5 mm clear; then whether the left arm comes within the set's depth over its outline. Across, S runs the set's x
  const fit = ph => { const F = frame(ph), rE = edgeR(ph), pts = [], arm = []; let top = rE;
    eachPoint(clouds, (x, y, z, i) => { if (y > yE + .005 || y < yHang - LOW) return; const dx = x - cx, dz = z - cz, u = dx * F.S.x + dz * F.S.z, d = dx * F.N.x + dz * F.N.z;
      if (y > yHang ? Math.abs(u) > .015 : u < X0 || u > X1) return; (armOf(i) ? arm : pts).push(yHang - y, d); });
    for (const X of heldPts) for (let k = 0; k < X.length; k += 3) { const y = X[k + 1]; if (y > yE + .005 || y < yHang - LOW) continue; const dx = X[k] - cx, dz = X[k + 2] - cz, u = dx * F.S.x + dz * F.S.z; if (u < X0 || u > X1) continue; arm.push(yHang - y, dx * F.N.x + dz * F.N.z); }
    for (let k = 0; k < pts.length; k += 2) if (pts[k] < .02) top = Math.max(top, pts[k + 1]); const back = top + K.clear; let tan = 0;
    for (let k = 0; k < pts.length; k += 2) if (pts[k] >= .02) tan = Math.max(tan, (pts[k + 1] + K.clear - back) / pts[k]);
    let armIn = false; for (let k = 0; k < arm.length; k += 2) { const h = arm[k], b = back + Math.max(0, h) * tan; if (arm[k + 1] > b - .003 && arm[k + 1] < b + .03) { armIn = true; break; } }
    return { ph, F, rE, back, tan, armIn }; };
  let best = null, tries = 0; for (const ph of [.45, .35, .55, .25, .65, .75, .15, .85]) { const f = fit(ph); tries++; if (f.armIn) continue; if (!best || f.back - f.rE + f.tan * .1 < best.back - best.rE + best.tan * .1) best = f; if (f.back - f.rE < .04 && f.tan < .35) { best = f; break; } }
  const armIn = !best; if (!best) best = fit(.45);
  const { ph, F, rE, back, tan } = best, tilt = Math.atan(tan);
  const grp = new THREE.Group(); grp.name = 'scholarKit'; for (const m of scholarKitParts(D)) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; grp.add(m); }
  grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.S, new V(0, 1, 0), F.N)).multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), -tilt));
  grp.position.set(cx, yHang, cz).addScaledVector(F.N, back); root.add(grp); root.updateMatrixWorld(true);
  // the thong: over the belt's top from behind it, down its face to the ring, 1.2 cm of the cords' leather
  const at = (r, y) => new V(cx, y, cz).addScaledVector(F.N, r), pts = [at(rE - .006, yE + .057), at(rE + .003, yE + .052)];
  for (let k = 1; k <= 6; k++) pts.push(at(rE + .003, yE + .052 - .052 * k / 6)); pts.push(at(back + .005, yHang + .001));
  const TW = .006, pos = [], idx = []; for (let k = 0; k < pts.length; k++) { for (const sg of [-1, 1]) { const p = pts[k].clone().addScaledVector(F.S, sg * TW); pos.push(p.x, p.y, p.z); } if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  const thong = new THREE.Mesh(tg, clothMat(sRGB(...(D.satchel || D.belt || [.3, .2, .13])), 'leather', { side: THREE.DoubleSide })); thong.name = 'scholarThong'; thong.castShadow = thong.receiveShadow = true; thong.userData.shield = true;
  // the promise: no point of the person or what they wear inside any piece's box (between its back and its front), the nearest under the backs
  const inv = grp.matrixWorld.clone().invert(), v = new V(); let inside = 0, near = 1, tested = 0;
  eachPoint(clouds, (x, y, z) => { v.set(x, y, z).applyMatrix4(inv); if (v.z < -.05) return; for (const [a, b, c, d, e] of SKIT_BOX) { if (v.x < a || v.x > b || v.y < c || v.y > d || v.z > e) continue; tested++; if (v.z > -.0005) inside++; else near = Math.min(near, -v.z); break; } });
  root.add(thong); hipB.attach(grp); hipB.attach(thong);
  let tris = idx.length / 3; grp.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: grp, stats: { turn: +ph.toFixed(2), tries, armIn, tilt: +tilt.toFixed(3), inside, tested, near: +near.toFixed(4), out: +(back - rE).toFixed(3), below: +(yE - (yHang + SKIT.pen.bot - .012)).toFixed(3), tris } };
}
// the spear (Sessions 907, 909 and 910; OG-025's hold guards and OG-044's Compact guards carry one, and it is one of the two new kinds
// of weapon, Michael's 6 A). An ash shaft 2.2 to 2.6 cm thick (as the fist's hole allows) and 45 cm taller than its bearer (2.3 m at the least), an iron socket and a
// leaf-shaped head 18 cm long with a midrib, and an iron shoe on the butt. Held upright in the right fist, its butt on the ground:
// the forearm points forward, rolled so the knuckles stand one over another, and the four fingers close round the shaft
// (fistGrip, in makePerson's pose). The shaft runs up the line of the knuckles, through the fist. Carried by the
// right wrist. Its numbers: the nearest point of the person or what they wear to the shaft (the right hand apart), how many of
// the hand's points are inside the shaft, the hole's own radius, how far the head stands over the crown
// The grip (fistGrip): the shaft is laid in the palm's crease at the fingers' roots, running along the knuckles' line, as near
// the palm as the hand's points allow (with the fingers straight, none of them within its radius and a millimetre, from 3 cm under
// the little finger's knuckle to 9 cm over the first finger's, where the ball of the thumb is); then the four fingers close on it,
// as far as they go before any point of the hand would come inside it
const SPEAR_R = .013;
// the heads by island (Session 918): the socket's and the blade's lengths, the socket's sides, the blade's half-width up its length
// (t from 0 at the socket to 1 at the point), and the rings round the socket (where up it, and their metal)
const spearW = (W, peak, neck) => t => W * (t < peak ? Math.sin(Math.PI / 2 * t / peak) ** .8 : ((1 - t) / (1 - peak)) ** .9) + neck * (1 - t);
const SPEAR_HEADS = {
  leaf: { sock: .09, blade: .18, facets: 14, w: t => .0235 * Math.sin(Math.PI * Math.min(1, t * 1.25) ** .8) * (1 - t * .15) + .007 * (1 - t), rings: [.2, .8], ring: [.62, .45, .22] },
  winged: { sock: .1, blade: .24, facets: 8, w: spearW(.019, .3, .006), rings: [.15, .5, .85], ring: [.78, .78, .8], wings: true },
  long: { sock: .13, blade: .28, facets: 12, w: spearW(.0145, .36, .005), rings: [.12, .3, .7, .88], ring: [.86, .68, .3] } };
// (Session 2182: the game's held spear, wpnBuild's `spear:<head>`, reads the heads from here)
export { SPEAR_HEADS };
function fistGrip(body, byName, root, curl, hinge) {
  const R0 = PACK.rest, hand = PACK.handRV || (PACK.handRV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3] < -.39)), at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  // the thumb's points (skinned more than half to its own bones) are left out: it is posed after, round the shaft
  const tb = new Set(PACK.ix.bones.map((b, k) => /^finger1-\d\.R$/.test(b.name) ? k : -1).filter(k => k >= 0)), SW = PACK.skinWeight, SI = PACK.skinIndex;
  const thumb = PACK.thumbRV || (PACK.thumbRV = new Set(hand.filter(i => { let w = 0; for (let c = 0; c < 4; c++) if (tb.has(SI[i * 4 + c])) w += SW[i * 4 + c]; return w > .5; }))), palmHand = hand.filter(i => !thumb.has(i));
  curl(0); root.updateMatrixWorld(true); let PP = posedBody(body);
  const k2 = at('finger2-1.R'), k5 = at('finger5-1.R'), A = k2.clone().sub(k5).normalize(), M = k2.clone().add(k5).multiplyScalar(.5), L = M.clone().sub(at('wrist.R')); L.addScaledVector(A, -L.dot(A)).normalize();
  // which way the palm faces: the way the middle finger's tip goes as it closes
  const tip = () => { root.updateMatrixWorld(true); return at('finger3-3.R'); }, t0 = tip(); curl(.5); const P = A.clone().cross(L).normalize(); if (tip().sub(t0).dot(P) < 0) P.negate(); curl(0); root.updateMatrixWorld(true);
  const lo = k5.dot(A) - .03, hi = k2.dot(A) + .09, pts = [];
  for (const i of palmHand) { const x = PP[i * 3] - M.x, y = PP[i * 3 + 1] - M.y, z = PP[i * 3 + 2] - M.z, t = x * A.x + y * A.y + z * A.z; if (t + M.dot(A) < lo || t + M.dot(A) > hi) continue; pts.push([x * L.x + y * L.y + z * L.z, x * P.x + y * P.y + z * P.z]); }
  let best = null; for (let u = -.025; u <= -.00499; u += .0025) for (let v = 0; v <= .08001; v += .001) { let r = 1; for (const [a, b] of pts) r = Math.min(r, Math.hypot(a - u, b - v)); if (r >= SPEAR_R + .001) { if (!best || v < best.v) best = { u, v }; break; } }
  const C = M.clone().addScaledVector(L, best.u).addScaledVector(P, best.v);
  // close the fingers on it as a hand closes: each finger's three joints bend together (in the shield's fist's proportions) until a
  // point of the finger would come inside the shaft; then the two outer joints go on bending together, then the last alone, each
  // 0.04 rad at a time and stopping a step short of the shaft, so the finger wraps round it rather than butting into it
  const v = new THREE.Vector3(), w = new THREE.Vector3(), radial = i => { body.getVertexPosition(i, v); w.copy(v).sub(C); return w.addScaledVector(A, -w.dot(A)).length() - SPEAR_R; };
  const fv = PACK.fingerRV || (PACK.fingerRV = (() => { const o = {}; for (let f = 2; f <= 5; f++) { const bs = new Set([1, 2, 3].map(k => PACK.ix.bones.findIndex(b => b.name === `finger${f}-${k}.R`)));
      o[f] = hand.filter(i => { let wt = 0; for (let c = 0; c < 4; c++) if (bs.has(SI[i * 4 + c])) wt += SW[i * 4 + c]; return wt > .3; }); } return o; })());
  const RATIO = [1.15, 1.35, .95], MAXJ = [1.6, 1.8, 1.3]; curl(0); root.updateMatrixWorld(true);
  for (let f = 2; f <= 5; f++) { const bs = [1, 2, 3].map(j => byName[`finger${f}-${j}.R`]), ang = [0, 0, 0], set = () => { bs.forEach((b, k) => b.quaternion.setFromAxisAngle(hinge, ang[k])); bs[0].updateMatrixWorld(true); };
    for (const from of [0, 1, 2]) { const step = RATIO.map((r, k) => k >= from ? .04 * r / RATIO[from] : 0);
      for (let n = 0; n < 60; n++) { const prev = ang.slice(); for (let k = 0; k < 3; k++) ang[k] = Math.min(MAXJ[k], ang[k] + step[k]); set(); if (ang.every((a, k) => a === prev[k]) || fv[f].some(i => radial(i) < -.0005)) { ang.splice(0, 3, ...prev); set(); break; } } } }
  const inside = () => { root.updateMatrixWorld(true); PP = posedBody(body); let n = 0, gap = 1;
    for (const i of hand) { if (thumb.has(i)) continue; w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(C); const r = w.addScaledVector(A, -w.dot(A)).length(); if (r < SPEAR_R - .001) n++; else gap = Math.min(gap, r - SPEAR_R); } return { n, gap }; };
  const got = inside(), bends = [1, 2, 3].map(j => { let t = 0; for (let f = 2; f <= 5; f++) t += 2 * Math.acos(Math.min(1, Math.abs(byName[`finger${f}-${j}.R`].quaternion.w))); return +(t / 4).toFixed(2); });
  // the thumb: turned at its root, of the turns that keep it out of the shaft, the one that brings it nearest round it
  const t1 = byName['finger1-1.R'], q0 = t1.quaternion.clone(), thumbGap = () => { root.updateMatrixWorld(true); PP = posedBody(body); let n = 0, g = 1; const w = new THREE.Vector3();
    for (const i of thumb) { w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(C); const r = w.addScaledVector(A, -w.dot(A)).length() - SPEAR_R; if (r < -.001) n++; g = Math.min(g, r); } return { n, g }; };
  let tq = null, tg = null; for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (let a = -1; a <= 1.001; a += .2) { t1.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax), a)); const c = thumbGap();
    if (c.n === 0 && (!tg || c.g < tg.g)) { tg = c; tq = t1.quaternion.clone(); } }
  if (tq) t1.quaternion.copy(tq); else t1.quaternion.copy(q0); const tf = thumbGap(); got.th = tf.n; got.tgap = tf.g;
  return { A, C, curl: bends, gap: +got.gap.toFixed(4), thumbIn: got.th, thumbGap: +got.tgap.toFixed(4), palm: +best.v.toFixed(4), n: pts.length };
}
function buildSpear(G, body, byName, meshes, root, grip) {
  root.updateMatrixWorld(true); const D = G.dress, RS = SPEAR_R, R0 = PACK.rest, PP = posedBody(body);
  let floor = 1e9, crown = -1e9; for (const i of bodyV()) { floor = Math.min(floor, PP[i * 3 + 1]); crown = Math.max(crown, PP[i * 3 + 1]); }
  const LEN = Math.max(2.3, crown - floor + .45), A = grip.A, B = grip.C.clone().addScaledVector(A, (floor - grip.C.y) / A.y);
  const wood = new THREE.MeshStandardMaterial({ color: sRGB(...D.spear), roughness: .7 }), iron = new THREE.MeshStandardMaterial({ color: sRGB(...(D.helm || [.42, .43, .45])), metalness: .6, roughness: .35 });
  const sp = new THREE.Group(); sp.name = 'spear';
  // the head by island (Session 918, OG-028's strip of spearheads): the Gatelands' leaf (Session 909's), its socket bound with two
  // bronze rings; the Mark's winged head, a long lozenge over a faceted socket with a lug either side of it, its socket ringed with
  // silver; Aurenne's long head, a narrow blade 28 cm long on a long socket banded in gold (the filigree's colour). The spear is as
  // long as before: the shaft gives up what a longer head takes
  const HD = SPEAR_HEADS[D.spearHead] ? D.spearHead : ({ markman: 'winged', aurennais: 'long' })[G.people] || 'leaf', K = SPEAR_HEADS[HD], top = LEN - K.blade, s0 = top - K.sock;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(RS * .92, RS, s0 - .06, 14), wood); shaft.position.y = .06 + (s0 - .06) / 2; sp.add(shaft);
  // the shoe on the butt, and the socket under the head
  const shoe = new THREE.Mesh(new THREE.CylinderGeometry(RS + .001, RS * .55, .06, 14), iron); shoe.position.y = .03; sp.add(shoe);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(RS * .62, RS * .95, K.sock, K.facets), iron); sock.position.y = s0 + K.sock / 2; sp.add(sock);
  const band = K.ring && new THREE.MeshStandardMaterial({ color: sRGB(...K.ring), metalness: .8, roughness: .3 });
  for (const f of K.rings) { const r = RS * (.95 - .33 * f) + .0012, ring = new THREE.Mesh(new THREE.TorusGeometry(r, .0016, 6, 20), band); ring.rotation.x = Math.PI / 2; ring.position.y = s0 + K.sock * f; sp.add(ring); }
  // the blade: a lathe of four sides (a diamond in section) flattened to a quarter, so it is a blade with a midrib
  const prof = []; for (let k = 0; k <= 16; k++) { const t = k / 16, w = K.w(t); prof.push(new THREE.Vector2(Math.max(.0004, t < 1 ? w : .0004), t * K.blade)); }
  const hg = new THREE.LatheGeometry(prof, 4); hg.scale(1, 1, .22); hg.computeVertexNormals(); const head = new THREE.Mesh(hg, iron); head.position.y = top; head.rotation.y = Math.PI / 4; sp.add(head);
  // the Mark's lugs: a wing either side of the socket's top, in the blade's plane, 3.4 cm out from the shaft's line
  if (K.wings) for (const sg of [-1, 1]) { const wg = new THREE.Mesh(new THREE.ConeGeometry(.009, .034, 4), iron); wg.scale.set(1, 1, .45); wg.rotation.z = -sg * Math.PI / 2;
    const at = new THREE.Vector3(sg * (RS * .7 + .016), top - .014, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4); wg.position.copy(at); wg.rotation.y = Math.PI / 4; sp.add(wg); }
  sp.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; } });
  sp.position.copy(B); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A); root.add(sp); root.updateMatrixWorld(true);
  // what comes near the shaft: every cloud's points but the right hand's, by their distance to its axis over its length
  let clear = 1, fist = 0; const w = new THREE.Vector3(); eachPoint(wornClouds(body, meshes, root), (x, y, z, i) => { w.set(x, y, z).sub(B); const t = w.dot(A); if (t < 0 || t > LEN) return; const r = w.addScaledVector(A, -t).length();
    if (i >= 0 && R0[i * 3] < -.39) { if (r < RS - .001) fist++; return; } clear = Math.min(clear, r - RS); });
  byName['wrist.R'].attach(sp);
  let tris = 0; sp.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: sp, stats: { head: HD, headLen: +(K.sock + K.blade).toFixed(3), headW: +(2 * Math.max(...prof.map(v => v.x))).toFixed(4), clear: +clear.toFixed(4), fist, shaft: +(2 * RS).toFixed(4), gap: grip.gap, thumbIn: grip.thumbIn, thumbGap: grip.thumbGap, palm: grip.palm, gripPts: grip.n, curl: grip.curl, len: +LEN.toFixed(3), lean: +Math.acos(Math.min(1, A.y)).toFixed(3), over: +(B.y + LEN * A.y - crown).toFixed(3), tris } };
}
// the old's walking staff (Session 1085, L1; OG-001's elder's carved staff, OG-042's Old Blood elder's tall carved staff, OG-065's
// Síle and her knotwork staff), carried in the right fist as the spear is: the same grip, its foot on the ground where the fist's line
// meets it. Wood, never quite straight: it bends a centimetre or so between the fist and either end, and is true through the fist. By
// people (its bend turned by the genome's own colours, so it is the same from a saved genome): the Gatelands a hazel staff with the knob of its root left on, its foot bare; the Mark an ash staff shod in iron, an iron
// ring under its knob; Aurenne an olive staff with a turned knob of bronze and a bronze shoe; the Old Blood the tall staff, carved in
// knotwork for 20 cm under its knob, shod in iron. Its top stands under the chin, or over the crown for the Old Blood
const STAFFS = {
  hazel: { top: -.2, knob: 1.75, carve: 0, shoe: null, ring: null, cap: null },
  ash: { top: -.17, knob: 1.55, carve: 0, shoe: [.42, .43, .45], ring: [.42, .43, .45], cap: null },
  olive: { top: -.22, knob: 1.6, carve: 0, shoe: [.62, .45, .22], ring: null, cap: [.62, .45, .22] },
  carved: { top: .1, knob: 1.9, carve: .2, shoe: [.42, .43, .45], ring: null, cap: null },
  pilgrim: { top: -.1, knob: 1.05, carve: 0, shoe: [.62, .46, .2], ring: [.62, .46, .2], cap: null, wheel: { orb: .03, r: .085, tube: .0045, spokes: 8, rise: .08, charms: 3 } },
  hoe: { top: -.3, knob: 1.06, carve: 0, bendK: .2, shoe: null, ring: null, cap: null, hoe: { eye: .11, sock: .075, rSock: .0175, w0: .115, w1: .155, ahead: .07, t0: .0045, t1: .0016, iron: [.32, .31, .3], edge: [.6, .6, .62] } } };
// the farmer's hoe (Session 2517; the old rig's farmer, S153, held one in the driver): a sawn haft of ash (bent 2 mm, not a staff's 1 cm) in the staff's walking grip, its
// top at the shoulder, ending 11 cm over the ground in an iron socket 7.5 cm long; under the socket a short gooseneck and the blade, a
// plate 11.5 cm wide at the neck and 15.5 cm at the edge, 4.5 mm thick there and 1.6 mm at the edge (filed bright), its edge resting on
// the ground 7 cm ahead of the haft's foot, as a farmer stands leaning on it. Asked for by name (staffMake 'hoe'); never by people
// the walking grip (Session 1094): a staff is leant on, not held out as a spear is, so its forearm drops 38° forward and down from
// the elbow (the spear's runs on almost level), the fist by the hip and the staff's foot a hand ahead of the toes; the wrist cocks
// up to keep the knuckles plumb, as before
const STAFF_ARM = new THREE.Vector3(-.1, -.62, .78);
const staffSeed = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
// the staff's centre line (in its frame: y up its axis from the foot, the fist at yF) and its radius at a height and an angle round it.
// The knob is a bulb whose middle is a little over half way up it; a root's knob is lumpy, a turned one round
function staffShape(K, LEN, yF, ph) {
  const RS = SPEAR_R, kn = RS * K.knob, KH = kn * 1.7;
  const bend = y => { const u = y < yF ? (yF - y) / yF : (y - yF) / (LEN - yF), w = Math.max(0, Math.min(1, (Math.abs(y - yF) - .12) / .25)); return w * Math.sin(Math.PI * Math.min(1, u)) * .011 * (K.bendK ?? 1); };
  const off = y => { const a = ph + (y > yF ? 0 : 2.1), b = bend(y); return new THREE.Vector3(b * Math.cos(a), 0, b * Math.sin(a)); };
  const r = (y, th) => { const t = LEN - y; let R = RS * (y < yF - .12 ? .9 + .1 * y / (yF - .12) : y > yF + .12 ? 1 + .08 * (y - yF - .12) / (LEN - yF - .12) : 1);
    if (t < KH) { const s = 1 - t / KH, bulb = kn * Math.sqrt(Math.max(0, 1 - ((s - .55) / .45) ** 2)) * (K.cap ? 1 : 1 + .1 * Math.sin(3 * th + 7 * s + ph) + .06 * Math.sin(5 * th - 4 * s)); R = s < .55 ? Math.max(R, bulb) : bulb; }
    // the knotwork: two crossing spirals cut 1.6 mm into the wood, a lattice of strands for the carve's length under the knob
    else if (K.carve && t < KH + K.carve) { const a = 2 * th + y * 70, b = 2 * th - y * 70, g = Math.min(Math.abs(Math.sin(a)), Math.abs(Math.sin(b))), e = Math.min(1, (t - KH) / .012, (KH + K.carve - t) / .012); R -= .0016 * e * Math.max(0, 1 - g / .28); }
    return Math.max(R, .0003); };
  return { off, r, KH, kn };
}
// a tube of rings round the bent centre line, from y0 to y1, closed at the foot when it starts there
function staffTube(S, y0, y1, n, NS) {
  const pos = [], idx = []; for (let k = 0; k <= n; k++) { const y = y0 + (y1 - y0) * k / n, o = S.off(y); for (let j = 0; j < NS; j++) { const th = j / NS * Math.PI * 2, R = S.r(y, th); pos.push(o.x + R * Math.cos(th), y, o.z + R * Math.sin(th)); } }
  for (let k = 0; k < n; k++) for (let j = 0; j < NS; j++) { const a = k * NS + j, b = k * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
  if (y0 === 0) { const c0 = pos.length / 3, o = S.off(0); pos.push(o.x, 0, o.z); for (let j = 0; j < NS; j++) idx.push(c0, j, (j + 1) % NS); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildStaff(G, body, byName, meshes, root, grip) {
  root.updateMatrixWorld(true); const D = G.dress, R0 = PACK.rest, PP = posedBody(body);
  let floor = 1e9, crown = -1e9; for (const i of bodyV()) { floor = Math.min(floor, PP[i * 3 + 1]); crown = Math.max(crown, PP[i * 3 + 1]); }
  // the walking grip's measures (Session 1094): the fist's height up the body, and how far ahead of the toes the foot comes down
  let toe = -1e9; for (const i of bodyV()) if (PP[i * 3 + 1] < floor + .12) toe = Math.max(toe, PP[i * 3 + 2]);
  const make = STAFFS[D.staffMake] ? D.staffMake : ({ markman: 'ash', aurennais: 'olive', oldblood: 'carved' })[G.people] || 'hazel', K = STAFFS[make];
  const A = grip.A, B = grip.C.clone().addScaledVector(A, (floor - grip.C.y) / A.y), yF = grip.C.clone().sub(B).dot(A), LEN = (crown + K.top - floor) / A.y, ph = staffSeed([G.seed ?? 'person', G.people, ...D.staff, ...(G.skin || [])].map(v => typeof v === 'number' ? Math.round(Math.max(0, Math.min(1, v)) * 255) : v).join('|')) * Math.PI * 2;
  const S = staffShape(K, LEN, yF, ph), NS = 32, yK = LEN - S.KH, yC = yK - K.carve - .02;
  const wood = new THREE.MeshStandardMaterial({ color: sRGB(...D.staff), roughness: .62 }), metal = c => new THREE.MeshStandardMaterial({ color: sRGB(...c), metalness: .7, roughness: .35 });
  const st = new THREE.Group(); st.name = 'staff';
  // the wood in two runs of rings: 4 cm apart up the plain shaft, 3 mm apart over the carving and the knob; a turned knob is bronze
  const H = K.hoe, yE = H ? H.eye / A.y + H.sock - .02 : 0;
  const lo = new THREE.Mesh(staffTube(S, yE, yC, Math.ceil((yC - yE) / .04), NS), wood), hi = new THREE.Mesh(staffTube(S, yC, K.cap ? yK : LEN, Math.ceil(((K.cap ? yK : LEN) - yC) / .003), NS), wood); lo.name = hi.name = 'staffWood'; st.add(lo, hi);
  if (K.cap) { const m = new THREE.Mesh(staffTube(S, yK, LEN, 16, NS), metal(K.cap)); m.name = 'staffKnob'; st.add(m); }
  // the shoe on its foot and the ring under the knob, each on the centre line where it sits
  if (K.shoe) { const o = S.off(.03), m = new THREE.Mesh(new THREE.CylinderGeometry(SPEAR_R * .9 + .0012, SPEAR_R * .82, .06, 16), metal(K.shoe)); m.position.set(o.x, .03, o.z); st.add(m); }
  if (K.ring) { const y = yK - .009, o = S.off(y), R = S.r(y, 0) + .0014, m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .016, 16), metal(K.ring)); m.position.set(o.x, y, o.z); st.add(m); }
  const wheelSt = K.wheel ? staffWheel(K.wheel, S, LEN, st, metal(K.ring || K.shoe)) : null;
  st.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; } });
  st.position.copy(B); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A); root.add(st); root.updateMatrixWorld(true);
  const hoeSt = H ? hoeHead(H, st, A, B, floor) : null;
  // what comes near it: every cloud's points but the right hand's, by their distance to its bent centre line against its widest
  // radius at that height; and the fist's points inside it
  let clear = 1, fist = 0; const w = new THREE.Vector3(), rMax = y => { let m = 0; for (let j = 0; j < 16; j++) m = Math.max(m, S.r(y, j / 16 * Math.PI * 2)); return m; };
  eachPoint(wornClouds(body, meshes, root), (x, y, z, i) => { w.set(x, y, z).sub(B); const t = w.dot(A); if (t < 0 || t > LEN) return; const d = w.addScaledVector(A, -t).sub(S.off(t).applyQuaternion(st.quaternion)).length();
    if (d > .08) return; const R = rMax(t); if (i >= 0 && R0[i * 3] < -.39) { if (d < R - .001) fist++; return; } clear = Math.min(clear, d - R); });
  // the hoe's blade (Session 2517): every worn point within 5 mm of it (its plate, in its own frame), the feet first
  if (hoeSt) { const Bd = st.userData.hoeBlade, v = new THREE.Vector3(); let near = 0, best = 1; eachPoint(wornClouds(body, meshes, root), (x, y, z) => { v.set(x, y, z).applyMatrix4(Bd.inv); const u = -v.y / Bd.Lb;
      if (u < -.1 || u > 1.1) return; const w = (Bd.H.w0 + (Bd.H.w1 - Bd.H.w0) * Math.max(0, Math.min(1, u))) / 2, dx = Math.max(0, Math.abs(v.x) - w), dy = Math.max(0, -u, u - 1) * Bd.Lb, dz = Math.max(0, Math.abs(v.z) - Bd.H.t0 / 2), d = Math.hypot(dx, dy, dz);
      best = Math.min(best, d); if (d < .005) near++; });
    hoeSt.near = near; hoeSt.clear = +best.toFixed(4); }
  byName['wrist.R'].attach(st);
  let tris = 0; st.traverse(m => { if (m.isMesh) tris += m.geometry.index.count / 3; });
  // its normals point out of it (away from the centre line at their height), so the key light falls on its outside
  let out = 0, nv = 0; for (const m of [lo, hi]) { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { const y = P.getY(i), o = S.off(y); if (y < .001) continue; nv++; if ((P.getX(i) - o.x) * N.getX(i) + (P.getZ(i) - o.z) * N.getZ(i) > 0) out++; } }
  let bendMax = 0, trueAt = 0; for (let y = 0; y <= LEN; y += .01) { const b = S.off(y).length(); bendMax = Math.max(bendMax, b); if (Math.abs(y - yF) < .1) trueAt = Math.max(trueAt, b); }
  return { mesh: st, stats: { make, len: +LEN.toFixed(3), top: +(B.y + LEN * A.y - crown).toFixed(3), foot: +(B.y - floor).toFixed(4), lean: +Math.acos(Math.min(1, A.y)).toFixed(3), fistAt: +(yF / LEN).toFixed(3), fistH: +((grip.C.y - floor) / (crown - floor)).toFixed(3), ahead: +(B.z - toe).toFixed(3), knob: +(2 * S.kn).toFixed(4),
    bend: +bendMax.toFixed(4), trueAtFist: +trueAt.toFixed(4), carve: K.carve, hoe: hoeSt, wheel: wheelSt && wheelStats(wheelSt, st, wornClouds(body, meshes, root), crown), outward: +(out / nv).toFixed(3), clear: +clear.toFixed(4), fist, gap: grip.gap, thumbIn: grip.thumbIn, thumbGap: grip.thumbGap, palm: grip.palm, gripPts: grip.n, curl: grip.curl, tris } };
}
// the pilgrim's staff head (Session 2941; OG-054's Clockwork Pilgrim, Fiontán): over the knob a brass collar and a short stem, then a
// ring of brass standing in the staff's own plane across the body (its x), so it is seen whole from in front, eight spokes from it to an
// orb of brass at its hub, a thinner ring through it square to it, and three small charms hung on cords from the ring's lower half. In the staff's frame (y up its axis);
// returns the ring's centre height, its radius and the parts for the measures
function staffWheel(W, S, LEN, st, brass) {
  const o = S.off(LEN), parts = [], put = (g, name, x, y, z) => { const m = new THREE.Mesh(g, brass); m.name = name; m.position.set(o.x + x, y, o.z + z); st.add(m); parts.push(m); return m; };
  const cy = LEN + W.rise + W.r;
  put(new THREE.CylinderGeometry(SPEAR_R * 1.05, SPEAR_R * 1.25, .03, 16), 'staffCollar', 0, LEN - .01, 0);
  put(new THREE.CylinderGeometry(SPEAR_R * .55, SPEAR_R * .7, W.rise + W.tube, 12), 'staffStem', 0, LEN + (W.rise + W.tube) / 2, 0);
  put(new THREE.TorusGeometry(W.r, W.tube, 8, 48), 'staffRing', 0, cy, 0);
  put(new THREE.SphereGeometry(W.orb, 20, 14), 'staffOrb', 0, cy, 0);
  // a thinner ring through the first, square to it (along the staff's z), so the head reads as a sphere of rings from the side
  put(new THREE.TorusGeometry(W.r * .62, W.tube * .6, 6, 36), 'staffRing', 0, cy, 0).rotation.y = Math.PI / 2;
  for (let k = 0; k < W.spokes; k++) { const a = k / W.spokes * Math.PI * 2, L = W.r - W.orb * .7, m = put(new THREE.CylinderGeometry(W.tube * .45, W.tube * .45, L, 6), 'staffSpoke', Math.cos(a) * (W.orb * .7 + L / 2), cy + Math.sin(a) * (W.orb * .7 + L / 2), 0); m.rotation.z = a - Math.PI / 2; }
  // the charms: a cord 4 to 7 cm down from the ring at 205°, 245° and 335° (clear of the stem under the ring), a teardrop of brass at its foot
  for (let k = 0; k < W.charms; k++) { const a = [205, 245, 335][k % 3] * Math.PI / 180, x = Math.cos(a) * W.r, y = cy + Math.sin(a) * W.r, L = .04 + .015 * ((k * 7) % 3);
    put(new THREE.CylinderGeometry(.0008, .0008, L, 4), 'staffCord', x, y - L / 2, 0);
    const d = put(new THREE.SphereGeometry(.008, 10, 8), 'staffCharm', x, y - L - .008, 0); d.scale.set(1, 1.6, 1); }
  return { cy, r: W.r, parts };
}
// the head's measures once the staff is in the fist: its top over the crown, and its clearance from every worn point (the hat's brim
// first): every second vertex of its parts against the clouds' points within 10 cm of the head's bounding sphere
function wheelStats(Wh, st, clouds, crown) {
  st.updateMatrixWorld(true); const pts = [], v = new THREE.Vector3();
  for (const m of Wh.parts) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 2) pts.push(v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).clone()); }
  let clear = 1, top = -1e9; const c = new THREE.Vector3(); for (const p of pts) { top = Math.max(top, p.y); c.add(p); } c.multiplyScalar(1 / pts.length); let rad = 0; for (const p of pts) rad = Math.max(rad, p.distanceTo(c));
  eachPoint(clouds, (x, y, z) => { if (Math.hypot(c.x - x, c.y - y, c.z - z) > rad + .1) return; for (const p of pts) { const d = Math.hypot(p.x - x, p.y - y, p.z - z); if (d < clear) clear = d; } });
  let tris = 0; for (const m of Wh.parts) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
  return { clear: +clear.toFixed(4), top: +(top - crown).toFixed(3), parts: Wh.parts.length, tris };
}
// the hoe's iron (Session 2517), laid in the world's frame and carried by the staff's group: the socket round the haft's foot along its
// axis, the gooseneck from the socket's mouth forward and down, and the blade from the neck to its edge on the ground, square across the
// body (its width along x). Returns its measures: the edge's height over the ground, how far ahead of the haft's foot it rests, the
// blade's widths and length, its slope from the plumb, the socket's mouth over the ground
function hoeHead(H, st, A, B, floor) {
  const iron = new THREE.MeshStandardMaterial({ color: sRGB(...H.iron), metalness: .6, roughness: .55 }), bright = new THREE.MeshStandardMaterial({ color: sRGB(...H.edge), metalness: .85, roughness: .3 });
  const up = new THREE.Vector3(0, 1, 0), fw = new THREE.Vector3(0, 0, 1), parts = [], put = (g, m, name, at, dir) => { const o = new THREE.Mesh(g, m); o.name = name; o.position.copy(at); if (dir) o.quaternion.setFromUnitVectors(up, dir.clone().normalize()); parts.push(o); return o; };
  const tE = H.eye / A.y, Q = B.clone().addScaledVector(A, tE), M = Q.clone().addScaledVector(A, H.sock / 2);
  put(new THREE.CylinderGeometry(SPEAR_R + .0025, H.rSock, H.sock, 16), iron, 'hoeSocket', M, A);
  // the neck: from the socket's mouth 2.2 cm forward and 2.2 cm down, a bar 1.5 by 1 cm
  const T = Q.clone().addScaledVector(fw, .022).addScaledVector(up, -.022), nk = T.clone().sub(Q);
  put(new THREE.CylinderGeometry(.0055, .0075, nk.length() + .012, 10), iron, 'hoeNeck', Q.clone().add(T).multiplyScalar(.5), nk).scale.set(1, 1, .7);
  // the blade: from T to its edge's middle on the ground, ahead of the haft's foot by H.ahead, thinning to the edge
  const E = new THREE.Vector3(Q.x, floor + .0015, B.z + H.ahead), run = E.clone().sub(T), Lb = run.length(), dn = run.clone().normalize(), side = new THREE.Vector3(1, 0, 0), nrm = dn.clone().cross(side).normalize();
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = .5 - P.getY(i), w = H.w0 + (H.w1 - H.w0) * u, t = H.t0 + (H.t1 - H.t0) * u, sh = Math.max(0, 1 - u / .25);
    // the shoulders rounded off where the neck meets it, the edge straight
    P.setXYZ(i, P.getX(i) * w * (1 - .22 * sh * sh), -u * Lb, P.getZ(i) * t); }
  g.computeVertexNormals();
  const bl = put(g, iron, 'hoeBlade', T); bl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, dn.clone().negate(), nrm));
  // the edge filed bright: a strip 6 mm deep along the blade's foot
  const eg = put(new THREE.BoxGeometry(H.w1 * .995, .006, H.t1 + .0006), bright, 'hoeEdge', E.clone().addScaledVector(dn, -.003)); eg.quaternion.copy(bl.quaternion);
  let tris = 0; for (const m of parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; st.attach(m); tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; }
  bl.updateMatrixWorld(true); Object.defineProperty(st.userData, 'hoeBlade', { value: { inv: bl.matrixWorld.clone().invert(), H, Lb }, enumerable: false, configurable: true });
  return { edgeH: +(E.y - floor).toFixed(4), ahead: +(E.z - B.z).toFixed(3), w: [H.w0, H.w1], len: +Lb.toFixed(3), slope: +Math.acos(Math.min(1, -dn.y)).toFixed(3), eyeH: +(Q.y - floor).toFixed(3), tris };
}
// the crossbow (Session 941; L7, OG-028, Michael's 6 A: the spear and the crossbow first), carried point down in the right fist by
// the wrist of its tiller, the stock plumb through the fist as the spear's shaft is, the butt up by the forearm and the prod and its
// stirrup down by the shin, the prod spanning fore and aft so neither tip comes near the leg, the bolt's face turned out. Unspanned:
// the string braced straight across the tiller's top, no bolt. The make by island (L7's rule): the Gatelands a yew prod lashed on
// with cord and a bone nut; the Mark a short iron prod in an iron bridle; Aurenne a lacquered prod of horn and sinew with horn
// tips, bound in gold. Built in its own frame: y along the tiller to the butt, the grip's middle at 0, x out of the bolt's face, z along the prod
const CROSSBOWS = {
  wood: { span: .66, bend: .05, prod: [.6, .4, .2], metal: false, bind: [.3, .2, .13], binds: 3, nut: [.86, .82, .72], stirrup: [.42, .43, .45] },
  steel: { span: .6, bend: .035, prod: [.5, .51, .53], metal: true, bind: [.4, .41, .43], binds: 2, bindMetal: true, nut: [.5, .51, .53], stirrup: [.42, .43, .45] },
  horn: { span: .64, bend: .055, prod: [.36, .13, .08], metal: false, tips: [.82, .74, .58], bind: [.86, .68, .3], binds: 2, bindMetal: true, nut: [.62, .45, .22], stirrup: [.62, .45, .22] } };
export { CROSSBOWS };
// the tiller's section along its length: half its depth (a, out of the bolt's face), half its width (c), how square it is (e, 1 round),
// and how far its middle drops toward the belly (o). Round in the fist; a squared fore-stock to the prod; the butt deepening and dropping
const CB_FRONT = -.6, CB_BUTT = .31, CB_PROD = -.54;
function tillerAt(y) { const L = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)), R = SPEAR_R;
  if (y < -.075) { const t = (y - CB_FRONT) / .04; return { a: L(.019, .024, t), c: L(.016, .019, t), e: .45, o: 0 }; }
  if (y < -.06) { const t = (y + .075) / .015; return { a: L(.024, R, t), c: L(.019, R, t), e: L(.45, 1, t), o: 0 }; }
  if (y < .115) return { a: R, c: R, e: 1, o: 0 };
  if (y < .13) { const t = (y - .115) / .015; return { a: L(R, .018, t), c: L(R, .017, t), e: L(1, .5, t), o: 0 }; }
  const t = (y - .13) / (CB_BUTT - .13); return { a: L(.018, .05, t ** .8), c: L(.017, .026, t), e: .5, o: -.026 * t * t };
}
// a tube of superelliptic section swept along a path of frames: p the point, n and b the section's axes, a and c their half sizes
function sweepTube(frames, S = 12) {
  const pos = [], idx = [], n = frames.length;
  for (const f of frames) for (let k = 0; k < S; k++) { const th = k / S * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), u = f.a * Math.sign(cs) * Math.abs(cs) ** f.e, w = f.c * Math.sign(sn) * Math.abs(sn) ** f.e;
    pos.push(f.p.x + f.n.x * u + f.b.x * w, f.p.y + f.n.y * u + f.b.y * w, f.p.z + f.n.z * u + f.b.z * w); }
  for (let j = 0; j < n - 1; j++) for (let k = 0; k < S; k++) { const a = j * S + k, b = j * S + (k + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
  for (const [j, s] of [[0, -1], [n - 1, 1]]) { const ci = pos.length / 3, f = frames[j]; pos.push(f.p.x, f.p.y, f.p.z); for (let k = 0; k < S; k++) { const a = j * S + k, b = j * S + (k + 1) % S; if (s < 0) idx.push(ci, a, b); else idx.push(ci, b, a); } }
  // wound outward when the path runs along b × n; else every triangle is turned over
  const f0 = frames[0], dir = frames[1].p.clone().sub(f0.p); if (dir.dot(f0.b.clone().cross(f0.n)) < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function crossbowParts(D, make) {
  const K = CROSSBOWS[make], X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), parts = [];
  const mat = (c, metal) => new THREE.MeshStandardMaterial({ color: sRGB(...c), metalness: metal ? .65 : 0, roughness: metal ? .35 : .65 });
  const wood = mat(D.crossbow, false), dark = mat([.08, .06, .05], false);
  // the tiller
  const tf = []; for (let k = 0; k <= 90; k++) { const y = CB_FRONT + (CB_BUTT - CB_FRONT) * k / 90, s = tillerAt(y); tf.push({ p: new THREE.Vector3(s.o, y, 0), n: X, b: Z, a: s.a, c: s.c, e: s.e }); }
  parts.push(new THREE.Mesh(sweepTube(tf, 16), wood));
  const top = tillerAt(CB_PROD).a, px = top + .006;
  // the prod: bowed, its tips swept 3.5 to 6 cm back toward the butt, thinning to them; seated across the tiller's top
  const yAt = z => CB_PROD + K.bend * (2 * z / K.span) ** 2, pf = [];
  for (let k = 0; k <= 32; k++) { const z = -K.span / 2 + K.span * k / 32, t = Math.abs(2 * z / K.span), dy = 4 * K.bend * z / K.span ** 2 * 2, tan = new THREE.Vector3(0, dy, 1).normalize(), b = new THREE.Vector3(0, 1, 0).addScaledVector(tan, -tan.y).normalize();
    pf.push({ p: new THREE.Vector3(px, yAt(z), z), n: X, b, a: .016 - .006 * t, c: .014 - .0075 * t, e: .6 }); }
  const prod = new THREE.Mesh(sweepTube(pf), mat(K.prod, K.metal)); parts.push(prod);
  const tipY = yAt(K.span / 2);
  if (K.tips) for (const s of [-1, 1]) { const tp = new THREE.Mesh(new THREE.CylinderGeometry(.0072, .0085, .05, 10), mat(K.tips, false)); tp.rotation.x = Math.PI / 2; tp.position.set(px, tipY - .002, s * (K.span / 2 - .022)); parts.push(tp); }
  // the string, braced straight from nock to nock over the tiller's top, and its two nocks
  const str = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, K.span - .02, 6), mat([.78, .72, .6], false)); str.rotation.x = Math.PI / 2; str.position.set(px, tipY - .004, 0); parts.push(str);
  // the bridle: the prod bound to the tiller fore and aft of it (cord, or iron, or gold)
  const bindM = mat(K.bind, K.bindMetal); for (let k = 0; k < K.binds; k++) for (const s of [-1, 1]) { const y = CB_PROD + s * (.024 + k * .011), sc = tillerAt(y);
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, .1, 6, 20), bindM); r.rotation.x = Math.PI / 2; r.scale.set(sc.a + .0025, sc.c + .0025, .025); r.position.set(sc.o, y, 0); parts.push(r); }
  // the nut, half sunk in the tiller's top; the groove the bolt lies in; the long trigger lever under the belly, ahead of the fingers
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .03, 14), mat(K.nut, make !== 'wood')); nut.rotation.x = Math.PI / 2; nut.position.set(tillerAt(-.15).a, -.15, 0); parts.push(nut);
  const gr = new THREE.Mesh(new THREE.BoxGeometry(.002, .33, .005), dark); gr.position.set(tillerAt(-.33).a + .0002, -.335, 0); parts.push(gr);
  const lev = new THREE.Mesh(new THREE.BoxGeometry(.007, .075, .008), mat([.42, .43, .45], true)); lev.position.set(-tillerAt(-.12).a - .0045, -.115, 0); lev.rotation.z = .06; parts.push(lev);
  // the stirrup at the front, for the foot when it is spanned
  const st = new THREE.Mesh(new THREE.TorusGeometry(.05, .0055, 6, 24), mat(K.stirrup, true)); st.rotation.y = Math.PI / 2; st.scale.set(1, 1.3, 1); st.position.set(0, CB_FRONT - .052, 0); parts.push(st);
  // a gold ferrule at the butt's heel and the grip's ends, for Aurenne's fine work
  if (make === 'horn') for (const y of [-.07, .123, CB_BUTT - .012]) { const sc = tillerAt(y), r = new THREE.Mesh(new THREE.TorusGeometry(1, .12, 6, 20), bindM); r.rotation.x = Math.PI / 2; r.scale.set(sc.a + .002, sc.c + .002, .02); r.position.set(sc.o, y, 0); parts.push(r); }
  return { parts, K, px, tipY };
}
// whether a point in the crossbow's frame is inside it (the tiller by its section, the prod as a bowed box, the stirrup by its box),
// and how far outside the nearest of them it is
function crossbowDist(K, px, x, y, z) {
  let d = 1;
  if (y >= CB_FRONT && y <= CB_BUTT) { const s = tillerAt(y), u = Math.abs(x - s.o) / s.a, w = Math.abs(z) / s.c, q = u ** (2 / s.e) + w ** (2 / s.e); d = Math.min(d, Math.min(s.a, s.c) * (q ** (s.e / 2) - 1)); }
  if (Math.abs(z) <= K.span / 2) { const t = Math.abs(2 * z / K.span), yc = CB_PROD + K.bend * t * t; d = Math.min(d, Math.max(Math.abs(x - px) - (.016 - .006 * t), Math.abs(y - yc) - (.014 - .0075 * t))); }
  d = Math.min(d, Math.max(Math.abs(x) - .006, Math.abs(y - (CB_FRONT - .052)) - .07, Math.abs(z) - .056));
  return d;
}
function buildCrossbow(G, body, byName, meshes, root, grip) {
  root.updateMatrixWorld(true); const D = G.dress, R0 = PACK.rest, PP = posedBody(body);
  let floor = 1e9; for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]);
  const make = CROSSBOWS[D.crossbowMake] ? D.crossbowMake : ({ markman: 'steel', aurennais: 'horn' })[G.people] || 'wood', P = crossbowParts(D, make);
  const cb = new THREE.Group(); cb.name = 'crossbow'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; cb.add(m); }
  // its frame in the world: y the fist's axis, z the body's forward made square to it (and turned), x out of the bolt's face, turned away from the body
  // (turned 16° about the tiller, so the prod's back tip swings out from the thigh behind the fist)
  const A = grip.A.clone().normalize(), F0 = new THREE.Vector3(0, 0, 1).addScaledVector(A, -A.z).normalize(), S0 = A.clone().cross(F0), sw = S0.x * Math.sign(grip.C.x) < 0 ? 1 : -1;
  const F = F0.clone().multiplyScalar(Math.cos(.28)).addScaledVector(S0, sw * Math.sin(.28)), T = A.clone().cross(F);
  if (T.x * grip.C.x < 0) T.negate(); const Zw = T.clone().cross(A);
  cb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, A, Zw)); cb.position.copy(grip.C); root.add(cb); root.updateMatrixWorld(true);
  const inv = cb.matrixWorld.clone().invert(), v = new THREE.Vector3();
  let clear = 1, fist = 0, handN = 0, low = 1e9;
  eachPoint(wornClouds(body, meshes, root), (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (v.y < CB_FRONT - .14 || v.y > CB_BUTT + .01 || Math.abs(v.z) > P.K.span / 2 + .01) return; const d = crossbowDist(P.K, P.px, v.x, v.y, v.z);
    if (i >= 0 && R0[i * 3] < -.39) { handN++; if (d < -.001) fist++; return; } clear = Math.min(clear, d); });
  cb.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let k = 0; k < a.count; k++) { v.fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld); low = Math.min(low, v.y); } });
  byName['wrist.R'].attach(cb);
  let tris = 0; cb.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  const butt = new THREE.Vector3(0, CB_BUTT, 0).applyMatrix4(cb.matrixWorld), out = T.x * Math.sign(grip.C.x);
  return { mesh: cb, stats: { make, span: P.K.span, len: +(CB_BUTT - CB_FRONT + .12).toFixed(3), clear: +clear.toFixed(4), fist, handPts: handN, low: +(low - floor).toFixed(3), butt: +(butt.y - floor).toFixed(3), out: +out.toFixed(3), lean: +Math.acos(Math.min(1, A.y)).toFixed(3), gap: grip.gap, thumbIn: grip.thumbIn, thumbGap: grip.thumbGap, curl: grip.curl, gripPts: grip.n, tris } };
}
// ── the Gatelanders' basket (Session 1033, L1; OG-048's farm woman with a basket, OG-059's "a basket", both sheets' woven baskets) ──
// An oval market basket of willow carried by its bow handle in the right fist, the arm hanging straight with the weight, the
// basket plumb under the fist with its length fore and aft along the leg. Stakes and weavers drawn on a canvas (randed over and
// under, the stakes showing between the rows), a rolled rim, and a bow handle wrapped in a spiral of skeins. In it a linen cloth
// over the load (D.basketCloth) or, with no cloth, a heap of apples. Its numbers, in metres: 38 cm long and 27 wide at the rim, 30
// and 20 at the foot, 17 deep, the handle's crown 15 cm over the rim. Built in its own frame: x along its length, y up, z across,
// the foot's middle at 0. The arm is lifted out from the side, three hundredths of a radian at a time, until nothing of the person
// or what they wear (the right hand apart) is within a centimetre of its sides
const BASKET = { a0: .15, b0: .1, a1: .19, b1: .135, D: .17, h: .15, flat: .065, wall: .007, R: SPEAR_R };
function wickerTex() {
  if (TEXW.wicker) return TEXW.wicker; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
  // eight stakes across the tile and eight rows of weavers up it; a weaver passes in front of a stake on alternate rows and stakes,
  // and is round in section (darker at its top and bottom edges); where it passes behind, the stake shows, round across its width
  const S = N / 8, Rw = N / 8;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const si = Math.floor(i / S), rj = Math.floor(j / Rw), fu = (i % S) / S, fv = (j % Rw) / Rw;
    const stake = Math.abs(fu - .5) < .17, front = (si + rj) % 2 === 0, gap = fv < .06 || fv > .94; let v;
    if (gap) v = .22;
    else if (stake && !front) v = .55 + .4 * Math.sin(Math.PI * (fu - .33) / .34);
    else { const e = Math.sin(Math.PI * fv), bow = front ? .1 * Math.cos(Math.PI * (fu - .5)) : -.12 * (stake ? 0 : 1 - Math.abs(fu - .5) * 2); v = (.45 + .5 * e) * (1 + bow); }
    v *= .9 + .1 * Math.sin(i * 1.7 + j * .3) * Math.sin(j * .9); const k = (j * N + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, v * 255)); img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return (TEXW.wicker = t);
}
function basketParts(D) {
  const K = BASKET, NT = 64, NJ = 10, parts = [], tex = wickerTex(), col = sRGB(...D.basket);
  const willow = new THREE.MeshStandardMaterial({ color: col, map: tex, bumpMap: tex, bumpScale: 1.4, roughness: .8, side: THREE.DoubleSide });
  const ax = s => K.a0 + (K.a1 - K.a0) * s ** .8, bz = s => K.b0 + (K.b1 - K.b0) * s ** .8, pos = [], uv = [], idx = [];
  // the wall, outside and in (the inside a wall's thickness in), and the foot under it; u runs five tiles round (40 stakes), v a tile in 8 cm
  for (const [off, flip] of [[0, false], [K.wall, true]]) { const b0 = pos.length / 3;
    for (let j = 0; j <= NJ; j++) { const s = j / NJ, y = (flip ? K.wall : 0) + s * (K.D - (flip ? K.wall : 0)); for (let t = 0; t <= NT; t++) { const th = t / NT * Math.PI * 2; pos.push((ax(s) - off) * Math.cos(th), y, (bz(s) - off) * Math.sin(th)); uv.push(t / NT * 5, y / .08); } }
    for (let j = 0; j < NJ; j++) for (let t = 0; t < NT; t++) { const a = b0 + j * (NT + 1) + t, b = a + NT + 1; if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  for (const [y, off, flip] of [[0, 0, true], [K.wall, K.wall, false]]) { const c0 = pos.length / 3; pos.push(0, y, 0); uv.push(0, 0);
    for (let t = 0; t <= NT; t++) { const th = t / NT * Math.PI * 2; pos.push((K.a0 - off) * Math.cos(th), y, (K.b0 - off) * Math.sin(th)); uv.push(Math.cos(th) * 2, Math.sin(th) * 2); }
    for (let t = 0; t < NT; t++) if (flip) idx.push(c0, c0 + 1 + t, c0 + 2 + t); else idx.push(c0, c0 + 2 + t, c0 + 1 + t); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(idx); wg.computeVertexNormals();
  const wall = new THREE.Mesh(wg, willow); wall.name = 'basketWall'; parts.push(wall);
  // the rim: a roll 1 cm round over the wall's top, and the bow handle, a tube 2.6 cm thick (the spear's, so the fist closes on it as it
  // does on a shaft) from 3 cm down the wall at one end, over the top, to the other, straight and level for 13 cm over its crown where the fist closes; both wound with skeins (u along their length)
  const rimPts = []; for (let t = 0; t <= NT; t++) { const th = t / NT * Math.PI * 2; rimPts.push(new THREE.Vector3((K.a1 - K.wall / 2) * Math.cos(th), K.D + .004, (K.b1 - K.wall / 2) * Math.sin(th))); }
  const rg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 96, .0105, 8, true); { const u = rg.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 60 + u.getY(k), u.getY(k) * .6); }
  const hp = [], e = K.a1 - K.wall / 2 - .002; for (let k = 0; k <= 40; k++) { const x = -e + 2 * e * k / 40, u = Math.max(0, (Math.abs(x) - K.flat) / (e - K.flat)); hp.push(new THREE.Vector3(x, K.D - .03 + (K.h + .03) * Math.sqrt(Math.max(0, 1 - u * u)), 0)); }
  const hc = new THREE.CatmullRomCurve3(hp), hg = new THREE.TubeGeometry(hc, 64, K.R, 10, false); { const u = hg.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * 40 + u.getY(k) * 1.2, u.getY(k) * .8); }
  const rim = new THREE.Mesh(rg, willow); rim.name = 'basketRim'; parts.push(rim); const handle = new THREE.Mesh(hg, willow); handle.name = 'basketHandle'; parts.push(handle);
  // what is in it: a cloth over the load, domed a little and rucked, tucked in under the rim; or apples heaped to just over it
  if (D.basketCloth) { const cp = [], ci = [], NR = 8; for (let r = 0; r <= NR; r++) for (let t = 0; t <= NT; t++) { const s = r / NR, th = t / NT * Math.PI * 2, rr = s * .97;
      cp.push((K.a1 - K.wall) * rr * Math.cos(th), K.D - .006 + .045 * (1 - s * s) + .006 * Math.sin(5 * th + 1.3) * s * s + .004 * Math.sin(3 * th) * s, (K.b1 - K.wall) * rr * Math.sin(th)); }
    for (let r = 0; r < NR; r++) for (let t = 0; t < NT; t++) { const a = r * (NT + 1) + t, b = a + NT + 1; ci.push(a, a + 1, b, a + 1, b + 1, b); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); cg.computeVertexNormals();
    const cloth = new THREE.Mesh(cg, clothMat(sRGB(...D.basketCloth), 'wool', { side: THREE.DoubleSide, scale: 40 })); cloth.name = 'basketCloth'; parts.push(cloth); }
  else { const ap = [], an = [], ac = [], ai = [], sg = new THREE.SphereGeometry(.036, 12, 9), rnd = seeded('apples'), P = sg.attributes.position, Nn = sg.attributes.normal, I = sg.index.array;
    const spots = []; for (const [n, rr, y] of [[1, 0, K.D - .02], [6, .55, K.D - .03], [5, .3, K.D + .012]]) for (let k = 0; k < n; k++) { const th = (k + (n === 5 ? .5 : 0)) / n * Math.PI * 2; spots.push([(K.a1 - .05) * rr * Math.cos(th) * (n === 5 ? 1.2 : 1), y + (n === 1 ? .03 : 0), (K.b1 - .05) * rr * Math.sin(th)]); }
    for (const [x0, y0, z0] of spots) { const b = ap.length / 3, red = rnd() < .7, c = red ? [.55 + .15 * rnd(), .1 + .08 * rnd(), .06] : [.45, .55 + .1 * rnd(), .15], s = .9 + .2 * rnd();
      for (let k = 0; k < P.count; k++) { const y = P.getY(k); ap.push(x0 + P.getX(k) * s, y0 + y * s * .88 - (Math.abs(y) > .03 ? .004 * Math.sign(y) : 0), z0 + P.getZ(k) * s); an.push(Nn.getX(k), Nn.getY(k), Nn.getZ(k)); const sh = .8 + .2 * (y / .036); ac.push(...c.map(v => v * sh)); }
      for (const i of I) ai.push(b + i); }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); ag.setAttribute('normal', new THREE.Float32BufferAttribute(an, 3)); ag.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); ag.setIndex(ai);
    const apples = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 })); apples.name = 'basketApples'; parts.push(apples); }
  return { parts, handleCurve: hc, ax, bz };
}
// whether a point in the basket's frame is within its sides (grown by m): under the rim, inside the oval at its height
function basketIn(K, ax, bz, x, y, z, m) { if (y < -m || y > K.D + m) return false; const s = Math.max(0, Math.min(1, y / K.D)); return (x / (ax(s) + m)) ** 2 + (z / (bz(s) + m)) ** 2 < 1; }
function buildBasket(G, body, byName, meshes, root, grip) {
  const D = G.dress, K = BASKET, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], P = basketParts(D);
  const bk = new THREE.Group(); bk.name = 'basket'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; bk.add(m); } root.add(bk);
  // the grip is kept in the wrist's frame, so it goes where the arm goes
  root.updateMatrixWorld(true); const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = grip.A.clone().transformDirection(toW);
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), A = Al.clone().transformDirection(wr.matrixWorld); A.y = 0; A.normalize(); if (A.z < 0) A.negate();
    const Y = new THREE.Vector3(0, 1, 0), Z = A.clone().cross(Y); bk.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, Y, Z)); bk.position.copy(C).addScaledVector(Y, -(K.D + K.h)); root.updateMatrixWorld(true); return C; };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm);
  const test = () => { const inv = bk.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0;
    eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && R0[i * 3] < -.39) return; v.set(x, y, z).applyMatrix4(inv); if (v.y < -.02 || v.y > K.D + .02) return; tested++;
      if (basketIn(K, P.ax, P.bz, v.x, v.y, v.z, .01)) n++; const s = Math.max(0, Math.min(1, v.y / K.D)), e = Math.hypot(v.x / P.ax(s), v.z / P.bz(s)); if (e > 1) clear = Math.min(clear, (e - 1) * Math.min(P.ax(s), P.bz(s))); });
    return { n, clear, tested }; };
  let lift = 0, T; place(); for (;;) { T = test(); if (!T.n || lift >= .6) break; lift += .03; arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.03)); place(); again(); }
  // the fist on the handle: the right hand's points inside the handle's tube, by their distance to its curve near the crown
  const inv = bk.matrixWorld.clone().invert(), v = new THREE.Vector3(), HP = P.handleCurve.getSpacedPoints(200); let fist = 0, handN = 0;
  eachPoint(clouds, (x, y, z, i) => { if (i < 0 || R0[i * 3] >= -.39) return; v.set(x, y, z).applyMatrix4(inv); let d = 1; for (const p of HP) d = Math.min(d, p.distanceTo(v)); if (d < .05) handN++; if (d < K.R - .001) fist++; });
  const foot = bk.getWorldPosition(new THREE.Vector3()).y - floor; wr.attach(bk);
  let tris = 0; bk.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: bk, stats: { load: D.basketCloth ? 'cloth' : 'apples', inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2), fist, handPts: handN, foot: +foot.toFixed(3), gap: grip.gap, thumbIn: grip.thumbIn, thumbGap: grip.thumbGap, curl: grip.curl, gripPts: grip.n, tris } };
}
// ── the lantern (Session 1809, L2; OG-069's and OG-057's Niamh, who carries one) ──
// A round horn lantern of blackened iron carried by its bail in the right fist, as the basket is: the arm hanging with the weight, the
// hand turned fingers down and the four fingers closed round the bail's wooden sleeve at its crown (the basket's grip, fistGrip). The
// lantern hangs plumb under the fist. Its numbers, in metres: a base plate 13 cm across, four straps between two bands round panes of
// horn 15 cm high and 11 across, a cone of a cap 7 cm high with a ring on its point, the bail from the cap's rim to a crown 6 cm over the
// ring, a sleeve 10 cm long round its straight top (the bail's wires come down outside the fist). The horn glows as a candle behind it would (an emissive amber, D.lanternLit unless
// false); its own light is the game's to give, not the kit's. Built in its own frame: x along the bail's crown, y up, the foot at 0.
// The arm is lifted clear of everything worn, three hundredths of a radian at a time, as for the basket
const LANTERN = { r: .056, base: .066, H: .15, foot: .018, cap: .07, top: .305, flat: .05, wire: .004, R: SPEAR_R, rr: .069 };
function lanternParts(D) {
  const K = LANTERN, parts = [], iron = new THREE.MeshStandardMaterial({ color: sRGB(...D.lantern), metalness: .6, roughness: .55 }), lit = D.lanternLit !== false;
  const horn = new THREE.MeshStandardMaterial({ color: sRGB(.62, .42, .2), emissive: lit ? sRGB(.9, .5, .16) : new THREE.Color(0), emissiveIntensity: lit ? .5 : 0, roughness: .5, side: THREE.DoubleSide });
  const wood = new THREE.MeshStandardMaterial({ color: sRGB(.34, .23, .14), roughness: .7 });
  const add = (g, m, name, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.name = name; parts.push(o); return o; };
  const y0 = K.foot, y1 = K.foot + K.H, yc = y1 + K.cap;
  add(new THREE.CylinderGeometry(K.base, K.base + .004, K.foot, 24), iron, 'lanternBase', 0, K.foot / 2, 0);
  add(new THREE.CylinderGeometry(K.r, K.r, K.H, 24, 1, true), horn, 'lanternHorn', 0, (y0 + y1) / 2, 0);
  for (const y of [y0 + .004, y1 - .004]) add(new THREE.TorusGeometry(K.r + .002, .0045, 6, 32), iron, 'lanternBand', 0, y, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI * 2, s = add(new THREE.BoxGeometry(.009, K.H, .005), iron, 'lanternStrap', Math.sin(a) * (K.r + .002), (y0 + y1) / 2, Math.cos(a) * (K.r + .002)); s.rotation.y = a; }
  add(new THREE.CylinderGeometry(.006, K.base, K.cap, 24, 1, true), iron, 'lanternCap', 0, y1 + K.cap / 2, 0);
  add(new THREE.CylinderGeometry(K.base, K.base, .006, 24), iron, 'lanternRim', 0, y1 + .003, 0);
  add(new THREE.TorusGeometry(.013, .0035, 6, 16), iron, 'lanternRing', 0, yc + .012, 0);
  // the bail: from a lug at each side of the cap's rim up and in to the crown, straight and level over its middle, where the sleeve is
  const e = K.base, hp = []; for (let k = 0; k <= 48; k++) { const x = -e + 2 * e * k / 48, u = Math.max(0, (Math.abs(x) - K.flat) / (e - K.flat)); hp.push(new THREE.Vector3(x, y1 + .004 + (K.top - y1 - .004) * Math.sqrt(Math.max(0, 1 - u * u)), 0)); }
  const hc = new THREE.CatmullRomCurve3(hp); add(new THREE.TubeGeometry(hc, 64, K.wire, 6, false), iron, 'lanternBail');
  add(new THREE.CylinderGeometry(K.R, K.R, 2 * K.flat, 12), wood, 'lanternGrip', 0, K.top, 0).rotation.z = Math.PI / 2;
  return { parts, handleCurve: new THREE.LineCurve3(new THREE.Vector3(-K.flat, K.top, 0), new THREE.Vector3(K.flat, K.top, 0)) };
}
function buildLantern(G, body, byName, meshes, root, grip) {
  const D = G.dress, K = LANTERN, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], P = lanternParts(D);
  const ln = new THREE.Group(); ln.name = 'lantern'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; ln.add(m); } root.add(ln);
  root.updateMatrixWorld(true); const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = grip.A.clone().transformDirection(toW);
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), A = Al.clone().transformDirection(wr.matrixWorld); A.y = 0; A.normalize(); if (A.z < 0) A.negate();
    const Y = new THREE.Vector3(0, 1, 0), Z = A.clone().cross(Y); ln.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, Y, Z)); ln.position.copy(C).addScaledVector(Y, -K.top); root.updateMatrixWorld(true); return C; };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm), top = K.foot + K.H + K.cap;
  // what is within a centimetre of the lantern's body (its foot to the cap's point, inside its widest round), the right hand apart
  const test = () => { const inv = ln.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0;
    eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && R0[i * 3] < -.39) return; v.set(x, y, z).applyMatrix4(inv); if (v.y < -.02 || v.y > top + .02) return; tested++;
      const r = Math.hypot(v.x, v.z); if (r < K.rr + .01) n++; clear = Math.min(clear, r - K.rr); });
    return { n, clear, tested }; };
  let lift = 0, T; place(); for (;;) { T = test(); if (!T.n || lift >= .6) break; lift += .03; arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.03)); place(); again(); }
  // the fist on the sleeve: the right hand's points inside it
  const inv = ln.matrixWorld.clone().invert(), v = new THREE.Vector3(), HP = P.handleCurve.getSpacedPoints(60); let fist = 0, handN = 0;
  eachPoint(clouds, (x, y, z, i) => { if (i < 0 || R0[i * 3] >= -.39) return; v.set(x, y, z).applyMatrix4(inv); let d = 1; for (const p of HP) d = Math.min(d, p.distanceTo(v)); if (d < .05) handN++; if (d < K.R - .001) fist++; });
  const foot = ln.getWorldPosition(new THREE.Vector3()).y - floor; wr.attach(ln);
  let tris = 0; ln.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: ln, stats: { lit: D.lanternLit !== false, inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2), fist, handPts: handN, foot: +foot.toFixed(3), gap: grip.gap, thumbIn: grip.thumbIn, curl: grip.curl, gripPts: grip.n, tris } };
}
// ── the book (Session 2135, L2; OG-053's private study: "cream undertunic, red over-robe, a book") ──
// Aldwyn's tooled journal, carried shut by its spine in the right fist with the arm hanging, on the lantern's grip (the basket's fist,
// fistGrip): the spine runs fore and aft through the hand and the book hangs plumb under it, its covers to either side. Its numbers, in
// metres: 23 cm along the spine, 17 from the spine to the fore-edge, 3 cm thick; boards of 4 mm in D.book's leather standing 3 mm proud
// of the cream text block, a round spine with two raised bands, and on each cover the Crown's wheel-and-compass in gold (the herald's
// brooch's work, heraldTex, 7 cm across), as the sheet's journal has the wheel on its cover. Built in its own frame: x along the spine,
// y up, the fore-edge at 0, the spine's middle at K.top. The arm is lifted clear of everything worn, as for the lantern
const BOOK = { L: .23, H: .17, T: .03, board: .004, proud: .003, dev: .035 };
// what moves with the book is not tested against it (Session 2570): the right hand (rest x under -.39) and the wrist above it, to -.37.
// A woman's wrist (a Gatelander priest's, clergy.js) lay 2 mm inside the cover's slab, every lift took it along, and the arm was swung
// out to the loop's 0.6 rad limit for points no lift could clear: the book held out at arm's length, 18 points still inside
const BOOK_WRIST = -.37;
BOOK.top = BOOK.H - BOOK.T / 2;
function bookParts(D) {
  const K = BOOK, parts = [], leather = new THREE.MeshStandardMaterial({ color: sRGB(...D.book), roughness: .72, side: THREE.DoubleSide });
  const paper = new THREE.MeshStandardMaterial({ color: sRGB(.86, .82, .7), roughness: .9 });
  const gold = new THREE.MeshStandardMaterial({ color: sRGB(...(D.bookGilt || [.74, .57, .22])), metalness: .55, roughness: .42 }); gold.map = gold.bumpMap = heraldTex(); gold.bumpScale = 2.4; gold.name = 'herald';
  const add = (g, m, name, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.name = name; parts.push(o); return o; };
  const bh = K.top, zb = K.T / 2 - K.board / 2;
  add(new THREE.BoxGeometry(K.L - 2 * K.proud, bh - K.proud, K.T - 2 * K.board), paper, 'bookBlock', 0, (bh + K.proud) / 2, 0);
  for (const s of [1, -1]) add(new THREE.BoxGeometry(K.L, bh, K.board), leather, 'bookBoard', 0, bh / 2, s * zb);
  add(new THREE.CylinderGeometry(K.T / 2, K.T / 2, K.L, 16, 1, true, 0, Math.PI), leather, 'bookSpine', 0, K.top, 0).rotation.z = Math.PI / 2;
  for (const x of [-K.L * .27, K.L * .27]) add(new THREE.CylinderGeometry(K.T / 2 + .0022, K.T / 2 + .0022, .007, 16, 1, true, 0, Math.PI), leather, 'bookBand', x, K.top, 0).rotation.z = Math.PI / 2;
  for (const s of [1, -1]) add(new THREE.CylinderGeometry(K.dev, K.dev, .0012, 32), gold, 'bookDevice', 0, bh / 2, s * (K.T / 2 + .0006)).rotation.x = Math.PI / 2;
  return { parts, handleCurve: new THREE.LineCurve3(new THREE.Vector3(-.05, K.top, 0), new THREE.Vector3(.05, K.top, 0)) };
}
function buildBook(G, body, byName, meshes, root, grip) {
  const D = G.dress, K = BOOK, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], P = bookParts(D);
  const bk = new THREE.Group(); bk.name = 'book'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; bk.add(m); } root.add(bk);
  root.updateMatrixWorld(true); const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = grip.A.clone().transformDirection(toW);
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), A = Al.clone().transformDirection(wr.matrixWorld); A.y = 0; A.normalize(); if (A.z < 0) A.negate();
    const Y = new THREE.Vector3(0, 1, 0), Z = A.clone().cross(Y); bk.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, Y, Z)); bk.position.copy(C).addScaledVector(Y, -K.top); root.updateMatrixWorld(true); return C; };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm);
  // what is within a centimetre of the book (its box, the device's gilt on the covers included), the right hand apart
  const hx = K.L / 2, hz = K.T / 2 + .0012;
  const test = () => { const inv = bk.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0;
    eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && R0[i * 3] < BOOK_WRIST) return; v.set(x, y, z).applyMatrix4(inv); if (v.y < -.02 || v.y > K.H + .02 || Math.abs(v.x) > hx + .02) return; tested++;
      const d = Math.abs(v.z) - hz; if (d < .01 && Math.abs(v.x) < hx + .01 && v.y > -.01 && v.y < K.H + .01) n++; clear = Math.min(clear, d); });
    return { n, clear, tested }; };
  let lift = 0, T; place(); for (;;) { T = test(); if (!T.n || lift >= .6) break; lift += .03; arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.03)); place(); again(); }
  // the fist on the spine: the right hand's points within 5 cm of it, and those inside its round
  const inv = bk.matrixWorld.clone().invert(), v = new THREE.Vector3(), HP = P.handleCurve.getSpacedPoints(60); let fist = 0, handN = 0;
  eachPoint(clouds, (x, y, z, i) => { if (i < 0 || R0[i * 3] >= -.39) return; v.set(x, y, z).applyMatrix4(inv); let d = 1; for (const p of HP) d = Math.min(d, p.distanceTo(v)); if (d < .05) handN++; if (d < K.T / 2 - .001) fist++; });
  const foot = bk.getWorldPosition(new THREE.Vector3()).y - floor; wr.attach(bk);
  let tris = 0; bk.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: bk, stats: { inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2), fist, handPts: handN, foot: +foot.toFixed(3), gap: grip.gap, thumbIn: grip.thumbIn, curl: grip.curl, gripPts: grip.n, tris, device: 'herald' } };
}
// ── the tankard (Session 1829, L2; OG-069's Corwin, "tankard in hand") ──
// A pewter tankard of ale held by its handle in the right fist, the forearm forward and a little down at the waist, the knuckles
// standing one over another (the staff's and the spear's fist, fistGrip) so the handle runs plumb through the hand and the tankard
// stands upright on the palm's side of it, where the fingers come through. Its numbers, in metres: 15 cm tall, 9 cm across the foot
// and 8 across the rim, tapering; a moulded foot, two scored bands, the ale 2 cm under the rim with a head of foam. The handle, rising 9 mm over the rim, is a D
// of round pewter 2.2 cm thick, standing 2.6 cm off the wall, so four fingers pass between it and the side. Built in its own frame:
// y up the handle, the tankard's axis at the origin, the handle out along -x, the foot at 0. The arm is lifted clear of everything
// worn, three hundredths of a radian at a time, as for the lantern
// not under a full cloak: it hangs over the fist at the waist (an Old Blood woman's could not be cleared by lifting the arm 0.6); a cape is fine
const tankardOn = D => !!D.tankard && !D.basket && !D.lantern && !D.book && !D.chair && !cloakShut(D);
// a sword at rest (Session 2366, the critic's 17 Nov note): held in the fist alone, it was carried as a tankard is, the forearm out and the
// grip plumb, so the blade stood point-up beside the head (its tip 1.74 to 2.4 m off the ground). Now the arm hangs, the forearm a little
// forward, the knuckles turned fore and aft and the wrist dropped, so the blade runs forward and down from the fist at DIP below the level
const SWORD_REST = { ARM: new THREE.Vector3(-.05, -.9, .42), DIP: .5 };
const TANKARD = { H: .148, rB: .046, rT: .041, wall: .0035, fill: .02, R: .011, gap: .026, top: .136, bot: .016, cr: .01, ARM: new THREE.Vector3(-.1, -.3, .95) };
const tankR = (y, K = TANKARD) => K.rB + (K.rT - K.rB) * Math.max(0, Math.min(1, y / K.H));
function tankardParts(D, fit) {
  const K = { ...TANKARD, ...fit }, parts = [], pewter = new THREE.MeshStandardMaterial({ color: sRGB(...D.tankard), metalness: .35, roughness: .45 });
  const dark = new THREE.MeshStandardMaterial({ color: sRGB(...D.tankard.map(c => c * .55)), metalness: .6, roughness: .5 });
  const ale = new THREE.MeshStandardMaterial({ color: sRGB(.36, .2, .07), roughness: .25 }), foam = new THREE.MeshStandardMaterial({ color: sRGB(.88, .82, .68), roughness: .9 });
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  // the body: a lathe from the middle of the foot, out over the moulding, up the tapered side, over the rim and down the inside to the ale
  const prof = [new THREE.Vector2(0, 0), new THREE.Vector2(K.rB + .001, 0), new THREE.Vector2(K.rB + .0035, .003), new THREE.Vector2(K.rB + .0035, .008), new THREE.Vector2(K.rB + .0008, .011)];
  for (let k = 1; k <= 10; k++) { const y = .011 + (K.H - .011) * k / 10; prof.push(new THREE.Vector2(tankR(y, K), y)); }
  prof.push(new THREE.Vector2(K.rT + .0012, K.H + .0015), new THREE.Vector2(K.rT - K.wall, K.H + .0015), new THREE.Vector2(K.rT - K.wall, K.H - K.fill - .004));
  add(new THREE.LatheGeometry(prof, 40), pewter, 'tankardBody');
  for (const y of [.03, K.H - .022]) { const b = add(new THREE.TorusGeometry(tankR(y, K) + .0003, .0011, 5, 40), dark, 'tankardBand'); b.position.y = y; b.rotation.x = Math.PI / 2; }
  const aleY = K.H - K.fill, ri = K.rT - K.wall + (K.rB - K.rT) * K.fill / K.H - .0004;
  const a = add(new THREE.CircleGeometry(ri, 32), ale, 'tankardAle'); a.rotation.x = -Math.PI / 2; a.position.y = aleY;
  // the head: a low dome of foam over most of the ale, standing 6 mm proud at its middle
  const f = add(new THREE.SphereGeometry(1, 32, 6, 0, Math.PI * 2, 0, Math.PI / 2), foam, 'tankardFoam'); f.scale.set(ri * .96, .006, ri * .96); f.position.y = aleY;
  // the handle: out level from the wall under the rim, round a corner, plumb down through the fist, round again and back in level to the wall near the foot
  const xg = K.rB + K.gap + K.R, hp = [], corner = (cx, cy, a0, a1) => { for (let k = 0; k <= 8; k++) { const t = a0 + (a1 - a0) * k / 8; hp.push(new THREE.Vector3(cx + K.cr * Math.cos(t), cy + K.cr * Math.sin(t), 0)); } };
  hp.push(new THREE.Vector3(-tankR(K.top, K) + .004, K.top, 0)); corner(-xg + K.cr, K.top - K.cr, Math.PI / 2, Math.PI); corner(-xg + K.cr, K.bot + K.cr, Math.PI, Math.PI * 1.5); hp.push(new THREE.Vector3(-tankR(K.bot, K) + .004, K.bot, 0));
  const path = new THREE.CurvePath(); for (let k = 1; k < hp.length; k++) path.add(new THREE.LineCurve3(hp[k - 1], hp[k]));
  add(new THREE.TubeGeometry(path, 96, K.R, 10, false), pewter, 'tankardHandle');
  // a thumb-piece on the handle's top, a little lip for the thumb to rest on
  const tp = add(new THREE.SphereGeometry(.007, 10, 6), pewter, 'tankardThumb'); tp.scale.set(1.2, .6, 1); tp.position.set(-xg + K.cr * .3, K.top + K.R * .7, 0);
  return { parts, path, xg, yC: K.yC, top: K.top, bot: K.bot, K };
}
function buildTankard(G, body, byName, meshes, root, grip) {
  const D = G.dress, K0 = TANKARD, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  // which way the tankard stands from the handle: the way the fingers go round it, out of the palm (the fingertips' side of the grip)
  root.updateMatrixWorld(true); const A0 = grip.A.clone().normalize(), L0 = at('finger3-1.R').add(at('finger4-1.R')).multiplyScalar(.5).sub(at('wrist.R')); L0.addScaledVector(A0, -L0.dot(A0)).normalize();
  const X0 = A0.clone().cross(L0).normalize(), tip = at('finger3-3.R').add(at('finger4-3.R')).multiplyScalar(.5).sub(grip.C); if (tip.dot(X0) < 0) X0.negate();
  // the handle cut to the hand: the four fingers' reach up and down the grip where they pass round it and through the loop (the first
  // finger curls up as it closes, more on a big hand), and the handle's top and foot 3 mm clear of them; the foot stays near the tankard's
  { const PP = posedBody(body), w = new THREE.Vector3(); let lo = 1, hi = -1;
    for (const i of PACK.handRV) { if (PACK.thumbRV.has(i)) continue; w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const x = w.dot(X0); if (x < -.02 || x > K0.gap + K0.R) continue; const y = w.dot(A0); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    var fit = { yC: K0.bot + K0.R + .003 - lo }; fit.top = Math.max(K0.top, fit.yC + hi + K0.R + .003); fit.H = Math.max(K0.H, fit.top + .012); }
  const P = tankardParts(D, fit), K = P.K, tk = new THREE.Group(); tk.name = 'tankard'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; tk.add(m); } root.add(tk);
  const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = A0.clone().transformDirection(toW), Xl = X0.clone().transformDirection(toW);
  const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), Y = Al.clone().transformDirection(wr.matrixWorld), X = Xl.clone().transformDirection(wr.matrixWorld); X.addScaledVector(Y, -X.dot(Y)).normalize();
    tk.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); tk.position.copy(C).addScaledVector(X, P.xg).addScaledVector(Y, -P.yC); root.updateMatrixWorld(true); };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm), HP = P.path.getSpacedPoints(80);
  const handleD = v => { let d = 1; for (const p of HP) d = Math.min(d, p.distanceTo(v)); return d; };
  // what is within 8 mm of the tankard's side or 5 mm of its handle, the right hand apart
  const test = () => { const inv = tk.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0;
    eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && R0[i * 3] < -.39) return; v.set(x, y, z).applyMatrix4(inv); if (v.y < -.02 || v.y > K.H + .03 || v.x < -P.xg - .03 || Math.abs(v.z) > K.rB + .03) return; tested++;
      const r = Math.hypot(v.x, v.z), side = v.y <= K.H + .006 ? r - tankR(v.y, K) - .0035 : 1, hd = handleD(v) - K.R; if (side < .008 || hd < .005) n++; clear = Math.min(clear, side, hd); });
    return { n, clear, tested }; };
  // the thumb: the fist's own (fistGrip's, turned clear of the handle) can lie along the tankard's side or into it; it is turned at its
  // root again, of the turns that keep every point of the hand out of the pewter, to the one that brings its tip nearest the thumb-piece
  place(); const thumb = PACK.handRV, t1 = byName['finger1-1.R'], q0 = t1.quaternion.clone(), tpW = () => tk.getObjectByName('tankardThumb').getWorldPosition(new THREE.Vector3());
  const thumbCost = () => { root.updateMatrixWorld(true); const PP = posedBody(body), inv = tk.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0;
    for (const i of thumb) { v.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).applyMatrix4(inv); if (v.y > -.002 && v.y < K.H + .004 && Math.hypot(v.x, v.z) < tankR(v.y, K) + .0045 || handleD(v) < K.R + .001) n++; }
    return { n, d: at('finger1-3.R').distanceTo(tpW()) }; };
  let tq = null, tb = thumbCost(), thumbWas = tb.n; if (tb.n) tb = null; else tq = q0.clone();
  for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (let a = -1.2; a <= 1.201; a += .15) { t1.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax), a)); const c = thumbCost();
    if (!tb || c.n < tb.n || c.n === tb.n && c.d < tb.d) { tb = c; tq = t1.quaternion.clone(); } }
  t1.quaternion.copy(tq); again();
  // the arm lifted out from the side rolls the fist with it: the wrist takes the roll back each step, so the tankard stays upright
  const upright = () => { root.updateMatrixWorld(true); const A = Al.clone().transformDirection(wr.matrixWorld), fix = new THREE.Quaternion().setFromUnitVectors(A, A0), pw = wr.parent.getWorldQuaternion(new THREE.Quaternion());
    wr.quaternion.copy(pw.clone().invert().multiply(fix).multiply(pw).multiply(wr.quaternion)); };
  let lift = 0, T; place(); for (;;) { T = test(); if (!T.n || lift >= .6) break; lift += .03; arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.03)); upright(); place(); again(); }
  // the right hand: its points inside the handle's pewter or the tankard's side (the fingers come through between them), and near the grip
  const inv = tk.matrixWorld.clone().invert(), v = new THREE.Vector3(); let handIn = 0, handN = 0, sideIn = 0;
  eachPoint(clouds, (x, y, z, i) => { if (i < 0 || R0[i * 3] >= -.39) return; v.set(x, y, z).applyMatrix4(inv); const hd = handleD(v); if (hd < .05) handN++; if (hd < K.R - .001) handIn++;
    if (v.y > 0 && v.y < K.H && Math.hypot(v.x, v.z) < tankR(v.y, K) - .001) sideIn++; });
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(tk.getWorldQuaternion(new THREE.Quaternion())), lean = Math.acos(Math.min(1, up.y)), wp = tk.getWorldPosition(new THREE.Vector3());
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  wr.attach(tk); let tris = 0; tk.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: tk, stats: { height: +K.H.toFixed(3), handle: [+P.bot.toFixed(3), +P.top.toFixed(3), +P.yC.toFixed(3)], thumbWas, thumbIn: tb.n, thumbTip: +tb.d.toFixed(4), inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2), handIn, sideIn, handPts: handN, lean: +lean.toFixed(3), foot: +(wp.y - floor).toFixed(3), gap: grip.gap, curl: grip.curl, gripPts: grip.n, tris } };
}
// ── the smith's hammer (Session 1835, L2; OG-069's and OG-057's Bram, "props: family hammer") ──
// A cross-peen hand hammer held by the throat of its haft in the right fist, as the tankard is held (the forearm forward and a little
// down at the waist, the knuckles one over another, fistGrip's fist), the head standing just over the first finger and the haft hanging
// plumb through the hand and on down past it. Its numbers, in metres: an ash haft 34 cm long, 2.6 cm through in the fist (the spear's
// shaft, so the fist that closes on a spear closes on it), thinning to 2 cm at the neck under the head and swelling to 3 cm at its butt;
// an iron head 11.5 cm long and 3 cm deep, 2.8 cm across: the face's end 5 cm from the haft, square with its corners bevelled and its
// face polished bright, the peen's end 6.5 cm out, drawn down to a blunt edge across the haft (a cross peen). The haft shows through
// the head's eye on top with an iron wedge driven in it. Built in its own frame: y up the haft, the haft's axis at the origin and the
// fist's middle at 0, the face along -x and the peen along +x. The head is turned about the haft to the bearing (of sixteen) where it
// stands furthest from everything worn, and the arm is lifted clear as for the tankard, the wrist taking the lift's roll back
// not with a tankard, which takes the fist first; nor under a full cloak, which hangs over the fist at the waist, as for the tankard
const hammerOn = D => !!D.hammer && !D.tankard && !D.basket && !D.lantern && !D.book && !D.chair && !cloakShut(D);
const HAMMER = { L: .34, rFist: SPEAR_R, rNeck: .01, rButt: .015, face: .05, peen: .065, h: .03, d: .028, edge: .003, bevel: .004, iron: [.3, .3, .32], bright: [.66, .66, .68] };
// the haft's radius at a height up it (from its butt at 0 to its top at L): the swell at the butt, the fist's run, the neck under the head
// (a palm that closes tighter than the spear's shaft has the haft pared to it inside the fist, where the hand hides it: rIn over the
// fingers' run lo to hi, up the height counted from the fist's middle, eased back to the full haft within 1.5 cm either side)
const hamR = (y, yF, L, K = HAMMER) => { const g0 = yF - .07, g1 = yF + .03; let r;
  if (y < g0) r = K.rFist + (K.rButt - K.rFist) * Math.max(0, Math.min(1, (g0 - y) / .1)) ** 1.5; else if (y <= g1) r = K.rFist; else r = K.rFist + (K.rNeck - K.rFist) * Math.min(1, (y - g1) / Math.max(.01, L - K.h - g1));
  if (K.rIn != null && K.rIn < K.rFist) { const u = y - yF, o = Math.max(0, K.lo - u, u - K.hi) / .015, s = o >= 1 ? 1 : o * o * (3 - 2 * o); r = Math.min(r, K.rIn + (K.rFist - K.rIn) * s); }
  return r; };
function hammerParts(D, fit) {
  const K = { ...HAMMER, ...fit }, parts = [], add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  const ash = new THREE.MeshStandardMaterial({ color: sRGB(...D.hammer), roughness: .6 }), iron = new THREE.MeshStandardMaterial({ color: sRGB(...K.iron), metalness: .7, roughness: .45 });
  const bright = new THREE.MeshStandardMaterial({ color: sRGB(...K.bright), metalness: .85, roughness: .25 });
  // the haft: a lathe up its length, its butt rounded off, its top flush with the head's
  const y0 = K.yB, y1 = K.yT, prof = [new THREE.Vector2(0, y0)];
  for (let k = 0; k <= 80; k++) { const y = y0 + (y1 - y0) * k / 80, r = hamR(y - y0, K.yF - y0, y1 - y0, K) * (k === 0 ? .7 : k === 1 ? .94 : 1); prof.push(new THREE.Vector2(r, y)); }
  prof.push(new THREE.Vector2(0, y1)); add(new THREE.LatheGeometry(prof, 20), ash, 'hammerHaft');
  // the head: a box of 30 runs along its length, its peen half drawn down to the edge and its face's end bevelled
  const g = new THREE.BoxGeometry(K.face + K.peen, K.h, K.d, 30, 2, 2), P = g.attributes.position, yH = y1 - K.h / 2;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i) + (K.peen - K.face) / 2, y = P.getY(i), z = P.getZ(i);
    if (x > .016) { const t = Math.min(1, (x - .016) / (K.peen - .016)), s = 1 - (1 - K.edge / K.h) * t ** 1.3; y *= s; }
    if (x < -K.face + .006) { const t = (-K.face + .006 - x) / .006, s = 1 - t * K.bevel / Math.min(K.h, K.d) * 2; y *= s; z *= s; }
    P.setXYZ(i, x, y + yH, z); }
  g.computeVertexNormals(); add(g, iron, 'hammerHead');
  // the face polished bright, and the wedge in the eye on top
  const f = add(new THREE.PlaneGeometry(K.d - 2 * K.bevel - .001, K.h - 2 * K.bevel - .001), bright, 'hammerFace'); f.rotation.y = -Math.PI / 2; f.position.set(-K.face - .0004, yH, 0);
  const w = add(new THREE.BoxGeometry(.0016, .003, K.rNeck * 1.6), iron, 'hammerWedge'); w.position.set(0, y1 + .0012, 0);
  return { parts, K, yH };
}
// how far a point (in the hammer's frame) is outside it: the haft as a tube of its radius, the head as its box
function hammerDist(K, x, y, z) {
  let d = 1; if (y >= K.yB && y <= K.yT) d = Math.hypot(x, z) - hamR(y - K.yB, K.yF - K.yB, K.yT - K.yB, K);
  const hx = Math.max(-K.face - x, x - K.peen), hy = Math.abs(y - (K.yT - K.h / 2)) - K.h / 2, hz = Math.abs(z) - K.d / 2, o = Math.hypot(Math.max(hx, 0), Math.max(hy, 0), Math.max(hz, 0));
  return Math.min(d, o > 0 ? o : Math.max(hx, hy, hz));
}
function buildHammer(G, body, byName, meshes, root, grip) {
  const D = G.dress, K0 = HAMMER, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  root.updateMatrixWorld(true); const A0 = grip.A.clone().normalize();
  // the haft cut to the hand: the four fingers' reach up and down it where they close round it, the head's foot 1.5 cm over the highest
  // (the first finger's knuckle), and the haft's butt the rest of its length below
  { const PP = posedBody(body), w = new THREE.Vector3(); let lo = 1, hi = -1;
    for (const i of PACK.handRV) { if (PACK.thumbRV.has(i)) continue; w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const y = w.dot(A0); if (w.addScaledVector(A0, -y).length() > .045) continue; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    // the palm's closest point to the haft's line over that run: the haft pared 0.5 mm inside it, if the fist closes tighter than its 2.6 cm
    let rMin = 1; for (const i of PACK.handRV) { w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const y = w.dot(A0); if (y < lo - .015 || y > hi + .015) continue; rMin = Math.min(rMin, w.addScaledVector(A0, -y).length()); }
    var fit = { yF: 0, yT: hi + .015 + K0.h, lo, hi, rIn: Math.max(.0095, Math.min(K0.rFist, rMin - .0005)) }; fit.yB = fit.yT - K0.L; }
  const P = hammerParts(D, fit), K = P.K, hm = new THREE.Group(); hm.name = 'hammer'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; hm.add(m); } root.add(hm);
  const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = A0.clone().transformDirection(toW);
  let bear = 0; const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), Y = Al.clone().transformDirection(wr.matrixWorld).normalize();
    // the bearing: the head's line turned about the haft from the body's forward made square to it
    const F = new THREE.Vector3(0, 0, 1).addScaledVector(Y, -Y.z).normalize(), X = F.clone().applyAxisAngle(Y, bear);
    hm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); hm.position.copy(C); root.updateMatrixWorld(true); };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm); let inY, inD;
  // what is within 8 mm of it, the right hand apart; and the right hand's points inside its haft or its head
  const test = () => { const inv = hm.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0, handIn = 0, headIn = 0; inY = [1, -1]; inD = 0;
    eachPoint(clouds, (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (v.y < K.yB - .03 || v.y > K.yT + .03 || Math.abs(v.z) > .05 || v.x < -K.face - .03 || v.x > K.peen + .03) return; const d = hammerDist(K, v.x, v.y, v.z);
      if (i >= 0 && R0[i * 3] < -.39) { if (d < -.001) { handIn++; inY[0] = Math.min(inY[0], v.y); inY[1] = Math.max(inY[1], v.y); inD = Math.min(inD, d); if (v.y > K.yT - K.h - .001) headIn++; } return; } tested++; if (d < .008) n++; clear = Math.min(clear, d); });
    return { n, clear, tested, handIn, headIn }; };
  // the bearing of sixteen that stands furthest from everything worn, the hand's points in its head counting against it first
  let best = null; for (let k = 0; k < 16; k++) { bear = k / 16 * Math.PI * 2; place(); const T = test(); if (!best || T.headIn < best.T.headIn || T.headIn === best.T.headIn && T.clear > best.T.clear) best = { k, T }; }
  bear = best.k / 16 * Math.PI * 2;
  const upright = () => { root.updateMatrixWorld(true); const A = Al.clone().transformDirection(wr.matrixWorld), fix = new THREE.Quaternion().setFromUnitVectors(A, A0), pw = wr.parent.getWorldQuaternion(new THREE.Quaternion());
    wr.quaternion.copy(pw.clone().invert().multiply(fix).multiply(pw).multiply(wr.quaternion)); };
  let lift = 0, T; place(); again(); for (;;) { T = test(); if (!T.n || lift >= .6) break; lift += .03; arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.03)); upright(); place(); again(); }
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(hm.getWorldQuaternion(new THREE.Quaternion())), lean = Math.acos(Math.min(1, up.y));
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  const butt = new THREE.Vector3(0, K.yB, 0).applyMatrix4(hm.matrixWorld), head = new THREE.Vector3(0, K.yT, 0).applyMatrix4(hm.matrixWorld);
  wr.attach(hm); let tris = 0; hm.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: hm, stats: { len: +(K.yT - K.yB).toFixed(3), headLen: +(K.face + K.peen).toFixed(3), grip: [+fit.lo.toFixed(3), +fit.hi.toFixed(3)], haftIn: +(2 * K.rIn).toFixed(4), bearing: best.k, inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2),
    handIn: T.handIn, handInAt: T.handIn ? [+inY[0].toFixed(3), +inY[1].toFixed(3), +inD.toFixed(4)] : null, headIn: T.headIn, thumbIn: grip.thumbIn, lean: +lean.toFixed(3), buttH: +(butt.y - floor).toFixed(3), headH: +(head.y - floor).toFixed(3), gap: grip.gap, curl: grip.curl, gripPts: grip.n, tris } };
}
// ── swords by island (Session 2096, L7; OG-028's board of the three islands' weapons and its strip of blade profiles and pommels) ──
// The kit's first sword, of six makes, carried upright in the right fist as the hammer is (the forearm out before the body, the
// blade straight up from the fist), its true edge toward the knuckles. OG-028 gives each island its own: the Gatelands an arming
// sword (a wheel pommel, a straight bronze-bound cross, one broad fuller); the Mark a Norse sword (a five-lobed pommel over a short
// thick cross, a broad blade with a wide fuller to a rounded point, a line of runes inlaid at the forte, silver fittings); and
// Aurenne, whose kris, chakram and war fan the catalogue swaps for "a falchion, a flyssa, a nimcha, a takouba", those four: the
// takouba (straight, double-edged, three narrow fullers, a disc pommel 7 cm across, a plain cross), the nimcha (curved, single-edged,
// quillons turned toward the blade, a knuckle guard, a hooked pommel), the falchion (single-edged, widening to a clipped point near
// the back) and the flyssa (long, straight and single-edged, tapering to a needle point, an angular brass-bound pommel and hardly a
// guard). Aurenne's three straight-hilted and curved blades take a gilt collar at the forte, the filigree's colour. Numbers in metres:
// `blade` its length; `w0`, `w1` the edge's half width at the forte and at the point's start, `back` the back's (equal for a double
// edge; a single edge's spine is `back` from the middle and as thick as the blade); `th` half its thickness at the forte; `point`
// the share of its length the point takes and `round` its shape (0 straight to the tip, 1 a round tip); `curve` how far the tip is
// swept back, over its length; fullers as [middle, half width, depth, how far up] across the blade (-1 the back, 1 the edge)
const SWORDS = {
  arming: { blade: .76, w0: .026, w1: .021, back: null, th: .0034, point: .14, round: .15, curve: 0, fullers: [[0, .3, .5, .7]],
    cross: { len: .19, h: .013, d: .017, turn: 0 }, pommel: 'wheel', work: 'knot', grip: .095, fit: [.62, .45, .22], gripCol: [.3, .2, .13] },
  norse: { blade: .78, w0: .029, w1: .026, back: null, th: .0032, point: .08, round: .85, curve: 0, fullers: [[0, .42, .4, .86]], runes: true,
    cross: { len: .11, h: .018, d: .023, turn: 0 }, pommel: 'lobed', grip: .09, fit: [.74, .74, .77], gripCol: [.24, .17, .12] },
  takouba: { blade: .8, w0: .021, w1: .019, back: null, th: .003, point: .1, round: .3, curve: 0, fullers: [[-.42, .1, .5, .55], [0, .1, .5, .62], [.42, .1, .5, .55]], collar: true,
    cross: { len: .14, h: .01, d: .014, turn: 0 }, pommel: 'disc', work: 'fili', grip: .11, fit: [.86, .68, .3], gripCol: [.36, .2, .12] },
  nimcha: { blade: .78, w0: .02, w1: .018, back: .006, th: .0042, point: .16, round: 0, curve: .075, fullers: [[-.35, .22, .35, .7]], collar: true,
    cross: { len: .1, h: .012, d: .015, turn: .55 }, knuckle: true, pommel: 'hook', work: 'fili', grip: .1, fit: [.86, .68, .3], gripCol: [.12, .09, .08] },
  falchion: { blade: .66, w0: .022, w1: .036, back: .004, th: .0036, point: .2, round: .6, curve: 0, clip: true, fullers: [],
    cross: { len: .13, h: .012, d: .016, turn: 0 }, pommel: 'cap', grip: .095, fit: [.4, .41, .43], gripCol: [.3, .2, .13] },
  flyssa: { blade: .82, w0: .021, w1: .021, back: .005, th: .0048, point: 1, round: 0, curve: 0, fullers: [], collar: true, facets: true,
    cross: { len: .05, h: .01, d: .02, turn: 0 }, pommel: 'flyssa', work: 'fili', grip: .11, fit: [.86, .68, .3], gripCol: [.42, .3, .2] } };
// each pommel's box for the clearance test, round its middle: x and y (from the grip's foot) of the middle, and its half sizes
const SWORD_POMMEL = { wheel: [0, -.025, .027, .027, .013], lobed: [0, -.013, .036, .015, .013], disc: [0, -.036, .035, .035, .006], hook: [-.016, -.012, .026, .021, .011], cap: [0, -.012, .019, .016, .016], flyssa: [.006, -.025, .028, .027, .016] };
const SWORD_BY_PEOPLE = { gatelander: 'arming', markman: 'norse', aurennais: 'takouba', oldblood: 'arming' };
const swordOn = D => !!D.sword && !D.hammer && !D.tankard && !D.basket && !D.lantern && !D.book && !D.chair && !cloakShut(D);
// the blade's half widths, its half thickness and its middle's sweep at t (0 the forte, 1 the tip), in the blade's own frame
function swordAt(K, t) { const p = K.point, s = t < 1 - p ? 0 : (t - (1 - p)) / p, E = .0004;
  let we = t < 1 - p ? K.w0 + (K.w1 - K.w0) * t / (1 - p) : K.w1, wb = K.back == null ? we : K.back;
  if (s > 0) { if (K.clip) { we *= Math.cos(s * Math.PI / 2) ** .7; wb = K.back * (1 - s ** 3); }
    else { const f = K.round * Math.sqrt(Math.max(0, 1 - s * s)) + (1 - K.round) * (1 - s); we *= f; if (K.back == null) wb = we; else wb = K.back * Math.min(1, f * 1.6); } }
  return { we: Math.max(E, we), wb: Math.max(E, wb), th: Math.max(.0005, K.th * (1 - .5 * t) * (s > 0 ? Math.max(.25, 1 - s) : 1)), c: -K.curve * t * t }; }
function swordBlade(K) {
  const U = new Set([-1, -.7, -.35, 0, .35, .7, 1]); for (const [m, hw] of K.fullers) for (const f of [-1, -.5, 0, .5, 1]) U.add(+Math.max(-1, Math.min(1, m + f * hw)).toFixed(3));
  const us = [...U].sort((a, b) => a - b), single = K.back != null, NR = 56, pos = [], idx = [], M = us.length;
  for (let r = 0; r <= NR; r++) { const t = 1 - (1 - r / NR) ** 1.4, S = swordAt(K, t), y = t * K.blade, ring = [];
    for (const u of us) { const x = u < 0 ? u * S.wb : u * S.we;
      // the bevel to the edge (both sides of a double edge, the edge's side of a single one; the flyssa's spine faceted too)
      let z = S.th; const bev = u > 0 || !single ? Math.abs(u) : 0; if (bev > .35) z *= (1 - bev) / .65 + .04;
      if (K.facets && u < 0) z *= 1 - .35 * Math.abs(u);
      for (const [m, hw, dep, to] of K.fullers) { const d = Math.abs(u - m) / hw; if (d < 1 && t < to) z *= 1 - dep * Math.cos(d * Math.PI / 2) ** 2 * Math.min(1, (to - t) / .05); }
      ring.push([x + S.c, z]); }
    for (const [x, z] of ring) pos.push(x, y, z); for (let k = M - 1; k >= 0; k--) pos.push(ring[k][0], y, -ring[k][1]); }
  const RS = 2 * M; for (let r = 0; r < NR; r++) for (let k = 0; k < RS; k++) { const a = r * RS + k, b = r * RS + (k + 1) % RS, c = a + RS, d = b + RS; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// ── the fittings' work (Session 2100, OG-028: "Celtic knotwork, runic carving and filigree") ──
// Cut as a texture over the fittings, no triangle added: one canvas read as both colour (the ground and the grooves darker) and bump.
// The Gatelands' bronze takes knotwork: a two-cord twist, over and under at each crossing, framed by a line each side, round the
// wheel pommel's rim, along the cross's faces, and as a ring round the boss on the wheel's two faces. Aurenne's gilt takes filigree:
// fine wire scrolls on a matt ground with granules in their loops and beaded wire at each edge, round the collar and the pommel's
// rim, and a rosette of eight scrolls on the takouba's disc. A band's tile is one twist (two crossings, or two scrolls) and twice as
// long as the band is wide; `fitBandUV` lays it along a face's long side, the band across the short.
const FIT_TEX = {};
function fitTex(kind) {
  if (FIT_TEX[kind]) return FIT_TEX[kind];
  const ring = kind.endsWith('Ring'), W = ring ? 512 : 512, H = ring ? 512 : 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const gr = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
  // a path's point at t (0..1 along the band) and o (across it, in pixels from its middle): straight along a band, round a ring
  const R0 = ring ? (kind === 'knotRing' ? 180 : 0) : 0, at = ring ? (t, o) => [W / 2 + (R0 + o) * Math.cos(t * 2 * Math.PI), H / 2 + (R0 + o) * Math.sin(t * 2 * Math.PI)] : (t, o) => [t * W, H / 2 + o];
  const line = (f, t0, t1, w, v, cap = 'round') => { x.lineWidth = w; x.strokeStyle = gr(v); x.lineCap = cap; x.lineJoin = 'round'; x.beginPath(); const N = Math.max(8, Math.ceil((t1 - t0) * (ring ? 720 : 240))); for (let i = 0; i <= N; i++) { const p = f(t0 + (t1 - t0) * i / N); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); };
  const dot = (p, r, v) => { const g = x.createRadialGradient(p[0] - r * .3, p[1] - r * .3, r * .1, p[0], p[1], r); g.addColorStop(0, gr(Math.min(1, v + .08))); g.addColorStop(1, gr(v * .72)); x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); };
  if (kind.startsWith('knot')) {
    x.fillStyle = gr(.66); x.fillRect(0, 0, W, H);
    // the twist: two cords crossing n times a turn (twice a tile), each drawn as its groove, its body and its crown; then at each crossing the cord
    // that goes over is drawn again across it, butt-ended, so the other passes under
    const n = ring ? 9 : 1, amp = ring ? 30 : 62, cw = ring ? 24 : 40;
    const cord = s => t => at(t, s * amp * Math.sin(2 * Math.PI * n * t));
    const body = (f, t0, t1, cap) => { line(f, t0, t1, cw + 14, .28, cap); line(f, t0, t1, cw, .86, cap); line(f, t0, t1, cw * .42, 1, cap); };
    for (const s of [1, -1]) line(cord(s), -.1, 1.1, cw + 14, .28);
    for (const s of [1, -1]) { line(cord(s), -.1, 1.1, cw, .86); line(cord(s), -.1, 1.1, cw * .42, 1); }
    const d = .19 / (2 * n); for (let k = -1; k <= 2 * n + 1; k++) { const tk = k / (2 * n), s = k % 2 ? 1 : -1; body(cord(s), tk - d, tk + d, 'butt'); }
    // the frame: a raised line each side, a groove inside it
    const fo = ring ? [amp + cw / 2 + 14, -(amp + cw / 2 + 14)] : [H / 2 - 12, -(H / 2 - 12)];
    for (const o of fo) { line(t => at(t, o), -.05, 1.05, 18, .28); line(t => at(t, o), -.05, 1.05, 10, .95); }
  } else {
    x.fillStyle = gr(.6); x.fillRect(0, 0, W, H);
    // a scroll: a wire spiralling in from its start, `turns` round, to a granule at its eye
    const scroll = (cx, cy, r, a0, dir, turns, w) => { x.lineWidth = w; x.strokeStyle = gr(.97); x.lineCap = 'round'; x.beginPath(); const N = 60;
      for (let i = 0; i <= N; i++) { const f = i / N, a = a0 + dir * f * turns * 2 * Math.PI, rr = r * (1 - .78 * f); const p = [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); dot([cx, cy], w * 1.1, .95); };
    if (!ring) {
      // the stem: a wave along the middle; at each crest a scroll curling off toward the edge, a granule in each trough's bay; beaded wire at both edges
      const A = 34, stem = t => at(t, A * Math.sin(2 * Math.PI * 2 * t));
      line(stem, -.05, 1.05, 12, .34); line(stem, -.05, 1.05, 7, .97);
      for (let k = 0; k < 5; k++) { const t = (k + .25) / 2, sd = k % 2 ? 1 : -1, [cx, cy] = at(t, 0); scroll(cx + 14 * sd, cy - sd * 78, 40, sd > 0 ? Math.PI : 0, -sd, 1.6, 6);
        scroll(cx - 52 * sd, cy - sd * 64, 22, sd > 0 ? 0 : Math.PI, sd, 1.3, 5); const [gx, gy] = at(t + .25, 0); for (let j = 0; j < 3; j++) dot([gx + (j - 1) * 11, gy - sd * (64 + (j === 1 ? 10 : 0))], 5.5, .95); }
      for (const o of [H / 2 - 13, -(H / 2 - 13)]) { line(t => at(t, o), -.05, 1.05, 4, .8); for (let i = 0; i < 33; i++) dot(at(i / 32, o), 6.5, .97); }
    } else {
      // the rosette: a granule cluster at the eye, a ring of granules, eight petals each a pair of scrolls back to back, a wire ring and a beaded edge
      const C = [W / 2, H / 2]; dot(C, 22, .98); for (let i = 0; i < 6; i++) dot([C[0] + 30 * Math.cos(i * Math.PI / 3), C[1] + 30 * Math.sin(i * Math.PI / 3)], 9, .95);
      x.lineWidth = 6; x.strokeStyle = gr(.95); x.beginPath(); x.arc(C[0], C[1], 52, 0, 7); x.stroke();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
        line(f => [C[0] + ux * (56 + 120 * f) , C[1] + uy * (56 + 120 * f)], 0, 1, 6, .95);
        for (const s of [1, -1]) scroll(C[0] + ux * 150 + vx * s * 38, C[1] + uy * 150 + vy * s * 38, 34, a + Math.PI + s * .9, s, 1.5, 5.5);
        const b = a + Math.PI / 8; for (let j = 0; j < 3; j++) dot([C[0] + (128 + j * 34) * Math.cos(b), C[1] + (128 + j * 34) * Math.sin(b)], 7 - j, .95); }
      x.lineWidth = 7; x.strokeStyle = gr(.95); x.beginPath(); x.arc(C[0], C[1], 218, 0, 7); x.stroke();
      for (let i = 0; i < 64; i++) { const a = i / 64 * 2 * Math.PI; dot([C[0] + 240 * Math.cos(a), C[1] + 240 * Math.sin(a)], 9, .97); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return FIT_TEX[kind] = t;
}
// a fitting's material with its work, from the plain one; bumpScale in three's screen units
const fitWork = (m, kind) => { const w = m.clone(); w.map = w.bumpMap = fitTex(kind); w.bumpScale = 2.4; w.name = kind; return w; };
// ── the herald's brooch (Session 2106, OG-053: "a gold wheel-and-compass device on the shoulder") ──
// The Crown's device on Aldwyn's brooch, as the fittings' work is (Session 2100): one canvas read as colour and bump, no triangle added.
// A wheel of eight spokes in a raised felloe, a compass rose laid over it (four long points on the quarters, four short between, each
// point lit on one face and shaded on the other, so it stands as a ridge), a hub ring round the pivot and a beaded edge. The spokes
// run between the rose's points. The disc is 4.8 cm across where the plain brooch is 4.2, so the device carries at a few metres; its
// side takes the felloe's gold (one texel), so at the bodies' middle level (one material, baked) it is the plain gold disc.
function heraldTex() {
  if (FIT_TEX.herald) return FIT_TEX.herald;
  const W = 512, C = W / 2, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d');
  const gr = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; }, P = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
  const ring = (r, w, v) => { x.lineWidth = w; x.strokeStyle = gr(v); x.beginPath(); x.arc(C, C, r, 0, 7); x.stroke(); };
  const dot = (p, r, v) => { const g = x.createRadialGradient(p[0] - r * .3, p[1] - r * .3, r * .1, p[0], p[1], r); g.addColorStop(0, gr(Math.min(1, v + .05))); g.addColorStop(1, gr(v * .7)); x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); };
  const tri = (a, b, d, v) => { x.fillStyle = gr(v); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...d); x.closePath(); x.fill(); };
  x.fillStyle = gr(.74); x.fillRect(0, 0, W, W);
  // the felloe: a raised ring between two grooves; the spokes, tapered toward the rim, each between a groove and its crown
  ring(206, 40, .3); ring(206, 28, .9); ring(206, 10, 1);
  for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    for (const [w0, w1, val] of [[17, 12, .3], [12, 8, .88], [5, 3, 1]]) { x.fillStyle = gr(val); x.beginPath();
      x.moveTo(C + 52 * u[0] + w0 * v[0], C + 52 * u[1] + w0 * v[1]); x.lineTo(C + 190 * u[0] + w1 * v[0], C + 190 * u[1] + w1 * v[1]);
      x.lineTo(C + 190 * u[0] - w1 * v[0], C + 190 * u[1] - w1 * v[1]); x.lineTo(C + 52 * u[0] - w0 * v[0], C + 52 * u[1] - w0 * v[1]); x.closePath(); x.fill(); } }
  // the rose: the short points first, then the long over them; a point is two halves either side of its ridge, one lit and one shaded,
  // drawn over a darker outline so it stands off the ground
  const point = (a, len, half) => { const tip = P(len, a), l = P(half, a - Math.PI / 4), r = P(half, a + Math.PI / 4), o = P(0, 0);
    const out = (q, s) => [q[0] + (q[0] - C) * s, q[1] + (q[1] - C) * s];
    x.lineJoin = 'miter'; x.lineWidth = 9; x.strokeStyle = gr(.26); x.beginPath(); x.moveTo(...tip); x.lineTo(...l); x.lineTo(...o); x.lineTo(...r); x.closePath(); x.stroke();
    tri(tip, l, o, .98); tri(tip, r, o, .7); };
  for (let k = 0; k < 4; k++) point((k + .5) * Math.PI / 2 - Math.PI / 2, 132, 30);
  for (let k = 0; k < 4; k++) point(k * Math.PI / 2 - Math.PI / 2, 228, 44);
  // the hub round the pivot, and the beaded edge outside the felloe
  ring(34, 14, .28); ring(34, 7, 1);
  ring(244, 6, .7); for (let i = 0; i < 40; i++) dot(P(244, i / 40 * 2 * Math.PI), 8.5, .97);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return FIT_TEX.herald = t;
}
function heraldBrooch(D) {
  const g = new THREE.CylinderGeometry(.024, .024, .006, 32), uv = g.attributes.uv, side = g.groups[0], idx = g.index;
  // the side's uv all on the felloe's crown (206 of 256 out from the middle), so the rim reads as the device's gold
  for (let j = side.start; j < side.start + side.count; j++) uv.setXY(idx.getX(j), .5, .5 + 206 / 512);
  uv.needsUpdate = true; g.clearGroups();
  const m = new THREE.MeshStandardMaterial({ color: sRGB(...(D.brooch || [.78, .6, .22])), metalness: .55, roughness: .42 }); m.map = m.bumpMap = heraldTex(); m.bumpScale = 2.4; m.name = 'herald';
  const o = new THREE.Mesh(g, m); o.userData.device = 'herald'; return o;
}
// a band's uv on a box-like piece: along each face's long side in tiles twice the face's short side, across the short side 0 to 1
function fitBandUV(g) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
  g.computeBoundingBox(); const bb = g.boundingBox, lo = [bb.min.x, bb.min.y, bb.min.z], ext = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z];
  for (let i = 0; i < P.count; i++) { const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], a = n.indexOf(Math.max(...n)), [b, c2] = [0, 1, 2].filter(k => k !== a), L = ext[b] >= ext[c2] ? b : c2, S = L === b ? c2 : b, p = [P.getX(i), P.getY(i), P.getZ(i)];
    uv[i * 2] = (p[L] - lo[L]) / (2 * ext[S]); uv[i * 2 + 1] = (p[S] - lo[S]) / ext[S]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
// a cylinder's side in tiles twice its height round (its caps keep their disc mapping)
function fitCylUV(g, r, h) { const uv = g.attributes.uv, side = g.groups[0], idx = g.index, k = Math.max(1, Math.round(2 * Math.PI * r / (2 * h))), seen = new Set();
  for (let j = side.start; j < side.start + side.count; j++) { const i = idx.getX(j); if (seen.has(i)) continue; seen.add(i); uv.setX(i, uv.getX(i) * k); } uv.needsUpdate = true; return g; }
export function swordParts(D, make, fit) {
  const K = { ...SWORDS[make], ...fit }, parts = [], add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  const steel = new THREE.MeshStandardMaterial({ color: sRGB(.66, .67, .7), metalness: .85, roughness: .28 }), fitM = new THREE.MeshStandardMaterial({ color: sRGB(...K.fit), metalness: .8, roughness: .32 });
  const wrap = new THREE.MeshStandardMaterial({ color: sRGB(...(Array.isArray(D.sword) ? D.sword : K.gripCol)), roughness: .75 }), dark = new THREE.MeshStandardMaterial({ color: sRGB(.08, .07, .07), metalness: .5, roughness: .6 });
  // the grip: a lathe from the pommel to the guard, the fist's run pared to the hand as the hammer's haft is
  const prof = [new THREE.Vector2(0, K.yG0)]; for (let k = 0; k <= 40; k++) { const y = K.yG0 + (K.yG1 - K.yG0) * k / 40; prof.push(new THREE.Vector2(swordGripR(K, y), y)); } prof.push(new THREE.Vector2(0, K.yG1));
  add(new THREE.LatheGeometry(prof, 16), wrap, 'swordGrip');
  // the guard: a bar across the blade's plane, or two quillons turned toward the blade (the nimcha's)
  const C = K.cross, yC = K.yG1 + C.h / 2;
  if (!C.turn) { const g = new THREE.BoxGeometry(C.len, C.h, C.d, 8, 1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const f = 1 - .3 * (Math.abs(P.getX(i)) / (C.len / 2)) ** 2; P.setY(i, P.getY(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals(); add(K.work === 'knot' ? fitBandUV(g) : g, K.work === 'knot' ? fitWork(fitM, 'knotBand') : fitM, 'swordGuard').position.y = yC; }
  else for (const s of [-1, 1]) { const q = add(new THREE.BoxGeometry(C.len / 2, C.h * .8, C.d * .8), fitM, 'swordGuard'); q.rotation.z = s * C.turn; q.position.set(s * C.len / 4 * Math.cos(C.turn), yC + C.len / 4 * Math.sin(C.turn), 0);
    const b = add(new THREE.SphereGeometry(C.h * .6, 10, 8), fitM, 'swordGuard'); b.position.set(s * C.len / 2 * Math.cos(C.turn), yC + C.len / 2 * Math.sin(C.turn), 0); }
  // the blade, from the guard's top
  const yB = K.yG1 + C.h, bl = add(swordBlade(K), steel, 'swordBlade'); bl.position.y = yB;
  // the Mark's runes inlaid at the forte down the fuller's floor, both faces; Aurenne's gilt collar over the forte
  if (K.runes) { const rg = new THREE.BoxGeometry(.0016, .009, .0006); for (let k = 0; k < 9; k++) { const t = .05 + k * .018, S = swordAt(K, t), z = S.th * (1 - K.fullers[0][2]) + .0003; for (const sd of [-1, 1]) { const r = add(rg, dark, 'swordRunes'); r.position.set((k % 3 - 1) * .0035 * (k % 2 ? 1 : -.5), yB + t * K.blade, sd * z); r.rotation.z = (k % 4 - 1.5) * .35; } } }
  if (K.collar) { const S = swordAt(K, .02), g = new THREE.BoxGeometry(S.we + S.wb + .003, .022, 2 * S.th + .003); g.translate((S.we - S.wb) / 2, 0, 0); add(K.work === 'fili' ? fitBandUV(g) : g, K.work === 'fili' ? fitWork(fitM, 'filiBand') : fitM, 'swordCollar').position.y = yB + .011; }
  // the pommel under the grip
  const yP = K.yG0; let pm;
  if (K.pommel === 'wheel') { pm = add(fitCylUV(new THREE.CylinderGeometry(.027, .027, .02, 24), .027, .02), [fitWork(fitM, 'knotBand'), fitWork(fitM, 'knotRing'), fitWork(fitM, 'knotRing')], 'swordPommel'); pm.rotation.x = Math.PI / 2; pm.position.y = yP - .025; const boss = add(new THREE.CylinderGeometry(.011, .011, .026, 14), fitM, 'swordPommel'); boss.rotation.x = Math.PI / 2; boss.position.y = yP - .025; }
  else if (K.pommel === 'lobed') { const bar = add(new THREE.BoxGeometry(.07, .014, .024), fitM, 'swordPommel'); bar.position.y = yP - .007;
    for (let k = 0; k < 5; k++) { const x = (k - 2) * .0135, lb = add(new THREE.SphereGeometry(.0085, 10, 8), fitM, 'swordPommel'); lb.scale.set(1, 1.2 - .25 * Math.abs(k - 2) / 2, 1.3); lb.position.set(x, yP - .016 - .006 * (1 - Math.abs(k - 2) / 2), 0); } }
  else if (K.pommel === 'disc') { pm = add(fitCylUV(new THREE.CylinderGeometry(.035, .035, .011, 28), .035, .011), [fitWork(fitM, 'filiBand'), fitWork(fitM, 'filiRing'), fitWork(fitM, 'filiRing')], 'swordPommel'); pm.rotation.x = Math.PI / 2; pm.position.y = yP - .036; const nk = add(new THREE.CylinderGeometry(.006, .009, .004, 10), fitM, 'swordPommel'); nk.position.y = yP - .002; }
  else if (K.pommel === 'hook') { const hk = add(new THREE.CapsuleGeometry(.0105, .035, 4, 10), fitM, 'swordPommel'); hk.rotation.z = -1.0; hk.position.set(-.016, yP - .012, 0); }
  else if (K.pommel === 'cap') { pm = add(new THREE.SphereGeometry(.019, 14, 10), fitM, 'swordPommel'); pm.scale.set(1, .8, .8); pm.position.y = yP - .012; }
  else { pm = add(fitCylUV(new THREE.CylinderGeometry(.022, .013, .05, 6), .0175, .05), [fitWork(fitM, 'filiBand'), fitM, fitM], 'swordPommel'); pm.scale.set(1.2, 1, .7); pm.position.set(.006, yP - .025, 0); pm.rotation.z = -.25; }
  // the nimcha's knuckle guard: a bar from the guard's edge-side quillon round before the fingers to the pommel
  let kn = null; if (K.knuckle) { const x0 = C.len / 2 * Math.cos(C.turn) * .55, pts = [new THREE.Vector3(x0, yC, 0), new THREE.Vector3(K.kx, yC - .03, 0), new THREE.Vector3(K.kx, (yC + yP) / 2, 0), new THREE.Vector3(K.kx * .8, yP + .012, 0), new THREE.Vector3(.004, yP - .004, 0)];
    kn = new THREE.CatmullRomCurve3(pts); add(new THREE.TubeGeometry(kn, 24, .0036, 6), fitM, 'swordKnuckle'); }
  return { parts, K, yB, yC, kn }; }
// the grip's radius at a height (the fist's middle at 0): the full grip, pared inside the fingers' run as the hammer's haft is
function swordGripR(K, y) { const r0 = SPEAR_R * (1 - .06 * ((y - (K.yG0 + K.yG1) / 2) / ((K.yG1 - K.yG0) / 2)) ** 2); if (K.rIn == null || K.rIn >= r0) return r0;
  const o = Math.max(0, K.lo - y, y - K.hi) / .015, s = o >= 1 ? 1 : o * o * (3 - 2 * o); return Math.min(r0, K.rIn + (r0 - K.rIn) * s); }
// how far a point (in the sword's frame) is outside it: the grip, the blade by its section, the guard's and the pommel's boxes, the knuckle bar
function swordDist(P, x, y, z) { const K = P.K, C = K.cross; let d = 1;
  if (y >= K.yG0 && y <= K.yG1) d = Math.hypot(x, z) - swordGripR(K, y);
  const t = (y - P.yB) / K.blade; if (t >= 0 && t <= 1) { const S = swordAt(K, t), dx = Math.max(S.c - S.wb - x, x - S.c - S.we), dz = Math.abs(z) - S.th, o = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)); d = Math.min(d, o > 0 ? o : Math.max(dx, dz)); }
  const box = (cx, cy, hx, hy, hz) => { const a = Math.abs(x - cx) - hx, b = Math.abs(y - cy) - hy, c = Math.abs(z) - hz, o = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)); return o > 0 ? o : Math.max(a, b, c); };
  d = Math.min(d, box(0, P.yC + (C.turn ? C.len / 4 * Math.sin(C.turn) : 0), C.len / 2 * Math.cos(C.turn) + (C.turn ? C.h * .6 : 0), C.h / 2 + (C.turn ? C.len / 4 * Math.sin(C.turn) : 0), C.d / 2));
  const PB = SWORD_POMMEL[K.pommel]; d = Math.min(d, box(PB[0], K.yG0 + PB[1], PB[2], PB[3], PB[4]));
  if (P.kn) for (let k = 0; k <= 24; k++) { const q = P.kn.getPoint(k / 24); d = Math.min(d, Math.hypot(x - q.x, y - q.y, z - q.z) - .0036); }
  return d; }
function buildSword(G, body, byName, meshes, root, grip) {
  const D = G.dress, R0 = PACK.rest, wr = byName['wrist.R'], arm = byName['upperarm01.R'], at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  const make = SWORDS[D.swordMake] ? D.swordMake : SWORD_BY_PEOPLE[G.people] || 'arming', K0 = SWORDS[make];
  root.updateMatrixWorld(true); const A0 = grip.A.clone().normalize();
  // the grip cut to the hand, as the hammer's haft: the fingers' run up and down it, the guard 1.2 cm over the first finger's knuckle,
  // the grip its make's length down from there (or longer, for a broad hand), and pared inside the fist where it closes tighter than 2.6 cm
  const kd = (() => { const k = at('finger2-1.R').add(at('finger5-1.R')).multiplyScalar(.5).sub(grip.C); return k.addScaledVector(A0, -k.dot(A0)); })();
  { const PP = posedBody(body), w = new THREE.Vector3(); let lo = 1, hi = -1;
    for (const i of PACK.handRV) { if (PACK.thumbRV.has(i)) continue; w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const y = w.dot(A0); if (w.addScaledVector(A0, -y).length() > .045) continue; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    let rMin = 1; for (const i of PACK.handRV) { w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const y = w.dot(A0); if (y < lo - .015 || y > hi + .015) continue; rMin = Math.min(rMin, w.addScaledVector(A0, -y).length()); }
    // the guard over the thumb too, where it closes round the grip above the first finger (within the cross's reach of the grip's line)
    let top = hi; for (const i of PACK.thumbRV) { w.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]).sub(grip.C); const y = w.dot(A0); if (w.addScaledVector(A0, -y).length() < Math.max(.03, K0.cross.len / 2 + .01)) top = Math.max(top, y); }
    const yG1 = Math.max(hi + .012, top + .006); var fit = { lo, hi, yG1, yG0: Math.min(yG1 - K0.grip, lo - .012), rIn: Math.max(.0095, Math.min(SPEAR_R, rMin - .0005)), kx: kd.length() + .022 }; }
  const P = swordParts(D, make, fit), K = P.K, sw = new THREE.Group(); sw.name = 'sword'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; sw.add(m); } root.add(sw);
  const toW = wr.matrixWorld.clone().invert(), Cl = grip.C.clone().applyMatrix4(toW), Al = A0.clone().transformDirection(toW), Kl = kd.clone().normalize().transformDirection(toW);
  // its frame: y up the grip, x (the true edge) toward the knuckles
  const place = () => { root.updateMatrixWorld(true); const C = Cl.clone().applyMatrix4(wr.matrixWorld), Y = Al.clone().transformDirection(wr.matrixWorld).normalize(), X = Kl.clone().transformDirection(wr.matrixWorld); X.addScaledVector(Y, -X.dot(Y)).normalize();
    sw.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); sw.position.copy(C); root.updateMatrixWorld(true); };
  const clouds = wornClouds(body, meshes, root), again = wornMover(clouds, root, arm); let inY, inD;
  let near = null; const test = () => { const inv = sw.matrixWorld.clone().invert(), v = new THREE.Vector3(); let n = 0, clear = 1, tested = 0, handIn = 0, hiltIn = 0; inY = [1, -1]; inD = 0; near = null;
    for (const cl of clouds) eachPoint([cl], (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (v.y < K.yG0 - .06 || v.y > P.yB + K.blade + .02 || Math.abs(v.z) > .05 || Math.abs(v.x) > .2) return; const d = swordDist(P, v.x, v.y, v.z);
      if (i >= 0 && R0[i * 3] < -.39) { if (d < -.001) { handIn++; inY[0] = Math.min(inY[0], v.y); inY[1] = Math.max(inY[1], v.y); inD = Math.min(inD, d); if (v.y > K.yG1 || v.y < K.yG0 || Math.hypot(v.x, v.z) > SPEAR_R + .002) hiltIn++; } return; } tested++; if (d < .008) n++; if (d < clear) { clear = d; near = [cl.m === body ? 'body' : cl.m.name || '?', i, +v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; } });
    return { n, clear, tested, handIn, hiltIn }; };
  const upright = () => { root.updateMatrixWorld(true); const A = Al.clone().transformDirection(wr.matrixWorld), fix = new THREE.Quaternion().setFromUnitVectors(A, A0), pw = wr.parent.getWorldQuaternion(new THREE.Quaternion());
    wr.quaternion.copy(pw.clone().invert().multiply(fix).multiply(pw).multiply(wr.quaternion)); };
  // lifted only while it gains: what rides with the hand (the thumb's root, a cuff) is not left behind by lifting
  const turn = a => { arm.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a)); upright(); place(); again(); };
  let lift = 0, T; place(); again(); T = test(); while (T.n && lift < .6) { turn(-.03); const T2 = test(); if (T2.clear <= T.clear + .0005 && T2.n >= T.n) { turn(.03); break; } lift += .03; T = T2; }
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sw.getWorldQuaternion(new THREE.Quaternion())), lean = Math.acos(Math.min(1, up.y));
  let floor = 1e9; { const PP = posedBody(body); for (const i of bodyV()) floor = Math.min(floor, PP[i * 3 + 1]); }
  const tip = new THREE.Vector3(swordAt(K, 1).c, P.yB + K.blade, 0).applyMatrix4(sw.matrixWorld), pom = new THREE.Vector3(0, K.yG0, 0).applyMatrix4(sw.matrixWorld);
  const edge = new THREE.Vector3(1, 0, 0).applyQuaternion(sw.getWorldQuaternion(new THREE.Quaternion())), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
  wr.attach(sw); let tris = 0; sw.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { mesh: sw, stats: { make, len: +(P.yB + K.blade - K.yG0 + .03).toFixed(3), blade: K.blade, width: +(2 * Math.max(...[0, .2, .4, .6, .8].map(t => (swordAt(K, t).we + swordAt(K, t).wb) / 2))).toFixed(4), grip: +(K.yG1 - K.yG0).toFixed(3),
    gripIn: +(2 * K.rIn).toFixed(4), inside: T.n, tested: T.tested, clear: +T.clear.toFixed(4), lift: +lift.toFixed(2), near, handIn: T.handIn, handInAt: T.handIn ? [+inY[0].toFixed(3), +inY[1].toFixed(3), +inD.toFixed(4)] : null, hiltIn: T.hiltIn,
    thumbIn: grip.thumbIn, lean: +lean.toFixed(3), tipH: +(tip.y - floor).toFixed(3), pommelH: +(pom.y - floor).toFixed(3), edgeFwd: +edge.dot(fwd).toFixed(3), gap: grip.gap, tris } };
}
// ── the clay pipe (Session 1816, L2; OG-069's Edna, who smokes one) ──
// A short white clay pipe, the cutty of a Gatelands hearth, held in the teeth at the left corner of the mouth and carried by the head.
// Its numbers, in metres: a stem 9 cm long from the mouthpiece, 3.5 mm thick at the bowl and 2.6 at the lips, sagging a few millimetres
// over its length; a bowl 3.6 cm tall, 2 cm across its rim and 1.4 at its foot, with a little heel under it, its inside burnt dark and a
// dull ember in it (D.pipeLit unless false). The mouthpiece sits 1.2 cm inside the corner of the lips, where the face's own joints put
// it (the upper lip's corner, oris03, and the lower's, oris07), so it fits every face. The stem goes out forward, down and a little out;
// if anything worn (the body, the hair, a collar, a cape's brooch) comes within 2 mm of the stem past the lips or of the bowl, it is
// turned out from the face and up a little at a time (.05 rad out and .02 up a step) until nothing does
const PIPE = { stem: .09, rIn: .0013, r0: .0026, r1: .0035, sag: .004, bowlH: .036, bowlR: .01, footR: .007, wall: .0018, inside: .012, clr: .002 };
function pipeParts(D, dir, side) {
  const K = PIPE, parts = [], lit = D.pipeLit !== false;
  const clay = new THREE.MeshStandardMaterial({ color: sRGB(...D.pipe), roughness: .62 }), burnt = new THREE.MeshStandardMaterial({ color: sRGB(.14, .1, .08), roughness: .9, side: THREE.DoubleSide });
  const ember = new THREE.MeshStandardMaterial({ color: sRGB(.2, .14, .1), emissive: lit ? sRGB(.9, .32, .08) : new THREE.Color(0), emissiveIntensity: lit ? .6 : 0, roughness: .9 });
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; parts.push(o); return o; };
  // the stem's curve: from the mouthpiece (the frame's origin) along dir, sagging under its own length, then up a touch into the bowl
  const down = new THREE.Vector3(0, -1, 0), pts = []; for (let k = 0; k <= 12; k++) { const s = k / 12; pts.push(dir.clone().multiplyScalar(K.stem * s).addScaledVector(down, K.sag * Math.sin(Math.PI * s * .9))); }
  const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 24, 1, 8, false), pa = tube.attributes.position, uv = tube.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3();
  // the stem tapers from the bowl to the lips: each ring's points pulled in to its own radius round the curve
  for (let i = 0; i < pa.count; i++) { const s = uv.getX(i); curve.getPointAt(s, c); v.fromBufferAttribute(pa, i).sub(c); pa.setXYZ(i, ...c.clone().addScaledVector(v, K.r0 + (K.r1 - K.r0) * s).toArray()); }
  tube.computeVertexNormals(); add(tube, clay, 'pipeStem');
  // the mouthpiece's end, a round cap
  const tip = add(new THREE.SphereGeometry(K.r0, 8, 6), clay, 'pipeTip');
  // the bowl: a lathe from the heel up, its rim level, leaning forward a little from the stem's end, the stem meeting it near its foot
  const E = curve.getPointAt(1), out = new THREE.Vector3(dir.x, 0, dir.z).normalize(), prof = [];
  prof.push(new THREE.Vector2(0, -.004), new THREE.Vector2(K.footR * .5, -.004), new THREE.Vector2(K.footR, 0));
  for (let k = 1; k <= 8; k++) { const t = k / 8; prof.push(new THREE.Vector2(K.footR + (K.bowlR - K.footR) * Math.sin(t * Math.PI / 2), K.bowlH * t)); }
  prof.push(new THREE.Vector2(K.bowlR - K.wall, K.bowlH)); for (let k = 7; k >= 2; k--) { const t = k / 8; prof.push(new THREE.Vector2(Math.max(.002, K.footR + (K.bowlR - K.footR) * Math.sin(t * Math.PI / 2) - K.wall), K.bowlH * t)); }
  const bowl = add(new THREE.LatheGeometry(prof, 24), clay, 'pipeBowl'); bowl.geometry.computeVertexNormals();
  const inner = add(new THREE.CylinderGeometry(K.bowlR - K.wall - .0003, K.footR - K.wall, K.bowlH * .78, 16, 1, true), burnt, 'pipeChar');
  const coal = add(new THREE.CircleGeometry(K.bowlR - K.wall - .0006, 16), ember, 'pipeEmber'); coal.rotation.x = -Math.PI / 2;
  // the bowl's frame: its axis up, leaned .22 away from the mouth; its foot just past the stem's end, so the stem runs into its side
  const axis = new THREE.Vector3(0, 1, 0).addScaledVector(out, .22).normalize(), qb = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis), base = E.clone().addScaledVector(out, K.footR * .6).addScaledVector(axis, -.006);
  bowl.quaternion.copy(qb); bowl.position.copy(base);
  inner.quaternion.copy(qb); inner.position.copy(base).addScaledVector(axis, K.bowlH * .61);
  coal.quaternion.premultiply(qb); coal.position.copy(base).addScaledVector(axis, K.bowlH * .78);
  // the points the clearance reads: along the stem past the lips (from the mouthpiece's inside depth plus 6 mm), and round the bowl
  const probes = []; for (let k = 0; k <= 40; k++) { const s = k / 40; if (s * K.stem < K.inside + .006) continue; probes.push({ p: curve.getPointAt(s), r: K.r0 + (K.r1 - K.r0) * s }); }
  for (let k = 0; k <= 8; k++) probes.push({ p: base.clone().addScaledVector(axis, K.bowlH * k / 8), r: K.footR + (K.bowlR - K.footR) * Math.sin(k / 8 * Math.PI / 2) });
  return { parts, probes, side };
}
// ── the glass-grinder's lenses (Session 2307, Philo's tell; L2, OG-006, Michael's B on #1611: "Philo's lenses on his brow") ──
// A leather band 1.4 cm wide round the head 4.5 cm over the eyes, laid 4 mm out from whatever is widest there (the skin or the hair) at
// each of 48 bearings round the head's middle, so it follows every head and haircut. On its front, over each eye, a brass-rimmed lens
// 3.8 cm across pushed up on the brow and tipped 0.35 rad to the sky; over the right one a third, smaller, on a hinge, swung half
// down. `lenses` is the rims' metal; carried by the head bone, as the pipe and the eyepatch are. Not under a helm, a raised hood or a veil
function buildLenses(G, body, byName, meshes, root) {
  const D = G.dress, head = byName['head'], clouds = wornClouds(body, meshes, root, true), V = new THREE.Vector3(); root.updateMatrixWorld(true);
  const eye = n => root.worldToLocal(byName[n].getWorldPosition(new THREE.Vector3())), eL = eye('eye.L'), eR = eye('eye.R'), yB = (eL.y + eR.y) / 2 + .045, hw = .007;
  const hc = root.worldToLocal(head.getWorldPosition(new THREE.Vector3())), cx = (eL.x + eR.x) / 2, cz = hc.z, NB = 48, rad = new Float32Array(NB);
  // the widest of everything worn at the band's height, by bearing round the head's own vertical
  eachPoint(clouds, (x, y, z) => { if (Math.abs(y - yB) > hw + .004) return; const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz); if (r > .2) return;
    const b = ((Math.round(Math.atan2(dx, dz) / (Math.PI * 2) * NB) % NB) + NB) % NB; if (r > rad[b]) rad[b] = r; });
  for (let b = 0; b < NB; b++) if (!rad[b]) rad[b] = Math.max(rad[(b + NB - 1) % NB], rad[(b + 1) % NB]);
  const R = Float32Array.from(rad, (r, b) => Math.max(r, rad[(b + 1) % NB], rad[(b + NB - 1) % NB]) + .004);
  const rAt = th => { const u = ((th / (Math.PI * 2)) * NB % NB + NB) % NB, i = Math.floor(u), f = u - i; return R[i] * (1 - f) + R[(i + 1) % NB] * f; };
  const leather = new THREE.MeshStandardMaterial({ color: sRGB(.22, .14, .09), roughness: .8, side: THREE.DoubleSide }), rim = new THREE.MeshStandardMaterial({ color: sRGB(...D.lenses), metalness: .9, roughness: .35 });
  const glass = new THREE.MeshStandardMaterial({ color: sRGB(.7, .8, .78), metalness: .1, roughness: .05, transparent: true, opacity: .45 });
  const grp = new THREE.Group(); grp.name = 'lenses'; let tris = 0; const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; o.userData.shield = true; grp.add(o); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; return o; };
  // the band: a strip of 96 by 2, its outer face and its inner, 2 mm of leather
  { const N = 96, pos = [], idx = []; for (let k = 0; k <= N; k++) { const th = k / N * Math.PI * 2, r = rAt(th), sx = Math.sin(th), sz = Math.cos(th);
      for (const [dr, dy] of [[.002, -hw], [.002, hw], [0, hw], [0, -hw]]) pos.push(cx + sx * (r + dr), yB + dy, cz + sz * (r + dr)); }
    for (let k = 0; k < N; k++) for (let q = 0; q < 4; q++) { const a = k * 4 + q, b = k * 4 + (q + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, leather, 'lensBand'); }
  // a lens: an open brass tube 2 cm deep, the glass at its front, a lip round it, facing out along the band's normal and tipped up
  const lensAt = (x, y, r, tip, out, name) => { const th = Math.atan2(x - cx, Math.sqrt(Math.max(1e-6, rAt(0) ** 2 - (x - cx) ** 2))), n = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
    const base = new THREE.Vector3(cx, y, cz).addScaledVector(n, rAt(th) + .002 + out), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tip));
    const ax = new THREE.Vector3(0, 0, 1).applyQuaternion(q), parts = [];
    const tube = new THREE.CylinderGeometry(r + .004, r + .005, .02, 16, 1, true); tube.rotateX(Math.PI / 2); tube.translate(0, 0, .01); parts.push([tube, rim, name + 'Rim']);
    const gl = new THREE.CircleGeometry(r, 16); gl.translate(0, 0, .019); parts.push([gl, glass, name + 'Glass']);
    const lip = new THREE.TorusGeometry(r + .0035, .0028, 5, 16); lip.translate(0, 0, .02); parts.push([lip, rim, name + 'Lip']);
    for (const [g, m, nm] of parts) { g.applyQuaternion(q); g.translate(base.x, base.y, base.z); add(g, m, nm); }
    return { base, ax, r }; };
  const tip = -.35, lensL = lensAt(eL.x, yB + .006, .019, tip, 0, 'lensL'), lensR = lensAt(eR.x, yB + .006, .019, tip, 0, 'lensR');
  // the third, 2.4 cm across, before the right one on its hinge, swung half down (1.1 rad from the brow)
  const third = lensAt(eR.x - Math.sign(eR.x - cx) * .006, yB + .03, .012, -1.1, .024, 'lens3');
  { const hg = new THREE.BoxGeometry(.006, .006, .03); hg.translate(eR.x - Math.sign(eR.x - cx) * .024, yB + .02, lensR.base.z + .008); add(hg, rim, 'lensHinge'); }
  // the promise: nothing worn (the skin, the hair) within 1 mm of the lenses' rims and glass
  root.add(grp); root.updateMatrixWorld(true); const own = new Set(grp.children); let near = 1, inside = 0;
  const probes = []; for (const L of [lensL, lensR, third]) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, u = new THREE.Vector3(Math.cos(a), Math.sin(a), 0); for (const d of [0, .02]) probes.push(L.base.clone().add(u.multiplyScalar(L.r + .005).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), L.ax))).addScaledVector(L.ax, d)); }
  eachPoint(clouds.filter(c => !own.has(c.m)), (x, y, z) => { if (Math.abs(y - yB) > .08) return; for (const p of probes) { const d = Math.hypot(x - p.x, y - p.y, z - p.z); if (d < near) near = d; if (d < .001) inside++; } });
  head.attach(grp);
  const band = [...R].map(r => r - .004);
  return { mesh: grp, stats: { y: +(yB - (eL.y + eR.y) / 2).toFixed(3), bandR: [+Math.min(...band).toFixed(3), +Math.max(...band).toFixed(3)], lenses: 3, near: +near.toFixed(4), inside, tris: Math.round(tris) } };
}
// ── a scholar's spectacles (Session 2507; the old rig's scholar wore them, S153, and the trade's dress owed them since S2504) ──
// Two round wire rims 3.4 cm across, one before each eye, each set 7 mm out from the frontmost of the brow and the cheek round that eye,
// so they sit on every face; a bridge arched over the nose, 3 mm clear of it; and straight arms from the rims' outer edges back to the
// ears, angled out as far as the head is wide (the skin only: the hair lies over them, as hair does), then bent down 1.6 cm behind each
// ear's root. `specs` is the wire's metal; carried by the head bone, as the lenses are. Not under a helm or a veil, nor with the lenses
// or an eyepatch (both are worn on the eyes)
function buildSpecs(G, body, byName, meshes, root) {
  const D = G.dress, head = byName['head'], skinC = wornClouds(body, meshes, root, false).filter(c => c.m === body); root.updateMatrixWorld(true);
  // the face's own frame (the head may be turned in the root's): x from the right eye to the left, y up, z out of the face; the eyes' middle at 0
  const eye = n => root.worldToLocal(byName[n].getWorldPosition(new THREE.Vector3())), eL0 = eye('eye.L'), eR0 = eye('eye.R'), hc = root.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  const O = eL0.clone().add(eR0).multiplyScalar(.5), X = eL0.clone().sub(eR0).normalize(), Y = new THREE.Vector3(0, 1, 0).addScaledVector(X, -X.y).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
  if (Z.dot(O.clone().sub(hc)) < 0) { X.negate(); Z.negate(); }
  const M = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(O), Mi = M.clone().invert(), T = new THREE.Vector3();
  const pts = []; eachPoint(skinC, (x, y, z) => { if (Math.abs(x - O.x) + Math.abs(y - O.y) + Math.abs(z - O.z) > .4) return; T.set(x, y, z).applyMatrix4(Mi); pts.push(T.x, T.y, T.z); });
  const each = f => { for (let i = 0; i < pts.length; i += 3) f(pts[i], pts[i + 1], pts[i + 2]); };
  const eL = eL0.clone().applyMatrix4(Mi), eR = eR0.clone().applyMatrix4(Mi);
  // the ears (the earrings' vertices of the pack's rest head: out past 7.3 cm, 0.68 to 0.75 up, 3 to 6.5 cm forward), posed; the rest's +x is the frame's +x or -x
  const R0 = PACK.rest, BX = skinC[0].X, earV = (PACK.headV || (PACK.headV = [...new Set(PACK.G['body'])].filter(i => R0[i * 3 + 1] > .6))).filter(i => Math.abs(R0[i * 3]) > .073 && R0[i * 3 + 1] > .68 && R0[i * 3 + 1] < .75 && R0[i * 3 + 2] > .03 && R0[i * 3 + 2] < .065);
  const flip = (() => { const i = earV.find(i => R0[i * 3] > .073); if (i === undefined) return 1; T.set(BX[i * 3], BX[i * 3 + 1], BX[i * 3 + 2]).applyMatrix4(Mi); return T.x > 0 ? 1 : -1; })();
  const r = .017, wire = .0011, wireMat = new THREE.MeshStandardMaterial({ color: sRGB(...D.specs), metalness: .9, roughness: .3 });
  const glass = new THREE.MeshStandardMaterial({ color: sRGB(.78, .84, .84), metalness: .1, roughness: .04, transparent: true, opacity: .22, depthWrite: false });
  const grp = new THREE.Group(); grp.name = 'specs'; let tris = 0; const add = (g, m, name) => { g.applyMatrix4(M); const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = m === wireMat; o.receiveShadow = true; o.userData.shield = true; grp.add(o); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; return o; };
  // the face before each eye: the frontmost skin within the rim and 4 mm round it
  const front = (x, y, rr) => { let z = -9; each((px, py, pz) => { if (Math.hypot(px - x, py - y) < rr && pz > z) z = pz; }); return z; };
  const zL = front(eL.x, eL.y, r + .004), zR = front(eR.x, eR.y, r + .004), zF = Math.max(zL, zR) + .007;
  const lens = (e, name) => { const c = new THREE.Vector3(e.x, e.y - .001, zF); const t = new THREE.TorusGeometry(r, wire, 6, 40); t.translate(c.x, c.y, c.z); add(t, wireMat, name + 'Rim');
    const gl = new THREE.CircleGeometry(r, 24); gl.translate(c.x, c.y, c.z); add(gl, glass, name + 'Glass'); return c; };
  const cL = lens(eL, 'specL'), cR = lens(eR, 'specR'), probes = [];
  const tube = (pts3, name) => { const cv = new THREE.CatmullRomCurve3(pts3), g = new THREE.TubeGeometry(cv, pts3.length * 6, wire, 6, false); for (const q of cv.getSpacedPoints(pts3.length * 12)) { q.piece = name; probes.push(q); } add(g, wireMat, name); return g; };
  for (const c of [cL, cR]) for (let k = 0; k < 40; k++) { const q = new THREE.Vector3(c.x + r * Math.cos(k / 40 * Math.PI * 2), c.y + r * Math.sin(k / 40 * Math.PI * 2), c.z); q.piece = 'rim'; probes.push(q); }
  // the bridge: from each rim's inner top, arched up and forward over the nose's top, 3 mm clear of it
  const nose = front(0, .004, .006), iL = new THREE.Vector3(cL.x - r * .94, cL.y + r * .34, zF), iR = new THREE.Vector3(cR.x + r * .94, cR.y + r * .34, zF);
  tube([iL, new THREE.Vector3(0, cL.y + r * .5, Math.max(zF, nose + .003 + wire)), iR], 'specBridge');
  // the arms: the head's width at the arm's height by depth (the skin only), each from an end-piece at the temple, the straight line that clears the
  // skin by 2.5 mm as far as the ear's root, then bent down behind it
  const yA = .004, arms = [];
  for (const [c, sg] of [[cL, 1], [cR, -1]]) { const xh = c.x * sg + r + wire, z0 = zF;
    // the ear's root: the widest skin from the eyes' height to 3 cm under it, 4 cm or more behind the glass
    let ez = 0, en = 0, ezMax = -9; for (const i of earV) { if (R0[i * 3] * sg * flip <= .073) continue; T.set(BX[i * 3], BX[i * 3 + 1], BX[i * 3 + 2]).applyMatrix4(Mi); ez += T.z; en++; ezMax = Math.max(ezMax, T.z); }
    const zE = en ? (ez / en + ezMax) / 2 : z0 - .09, N = 24, w = new Float32Array(N + 1).fill(-9);
    each((px, py, pz) => { if (Math.abs(py - yA) > .005 || pz > z0 || pz < zE - .006) return; const k = Math.round((z0 - pz) / (z0 - zE) * N); if (k >= 0 && k <= N && px * sg > w[k]) w[k] = px * sg; });
    const kT = Math.round(N / 4), kE = Math.round(N * .85); let xT = xh; for (let k = 0; k <= kT; k++) if (w[k] > -9) xT = Math.max(xT, w[k] + .0025);
    // the arm hugs the head: the line from the temple to the ear root's width, pushed out wherever the head is wider than it (2.5 mm off)
    const zT = z0 - (z0 - zE) * kT / N, wAt = k => { let m = -9; for (let j = Math.max(0, k - 1); j <= Math.min(N, k + 1); j++) m = Math.max(m, w[j]); return m; };
    const xE = Math.max(xT, wAt(kE) + .0035), s = (xE - xT) / (zT - zE), line = k => xT + (xE - xT) * (k - kT) / (kE - kT), mid = [];
    for (const f of [1 / 3, 2 / 3]) { const k = Math.round(kT + (kE - kT) * f); mid.push(new THREE.Vector3(Math.max(line(k), wAt(k) + .0025) * sg, yA, z0 - (z0 - zE) * k / N)); }
    const end = new THREE.Vector3(xE * sg, yA, zE), hinge = new THREE.Vector3(xh * sg, c.y + r * .3, z0), temple = new THREE.Vector3(xT * sg, yA, zT);
    // from the temple back, each point pushed out to clear the skin in its own slice (the ear's root under the tail and the hook) by 2.5 mm
    const back = [temple, ...mid, end, end.clone().add(new THREE.Vector3(0, -.009, -.006)), end.clone().add(new THREE.Vector3(-sg * .001, -.016, -.004))];
    for (const q of back) { let m = -9; each((px, py, pz) => { if (Math.abs(py - q.y) < .005 && Math.abs(pz - q.z) < .005 && px * sg > m) m = px * sg; }); if (m + .0025 > q.x * sg) q.x = (m + .0025) * sg; }
    tube([hinge, new THREE.Vector3((xh + .4 * (xT - xh)) * sg, yA + .001, z0 - .004), new THREE.Vector3(xT * sg, yA, z0 - (z0 - zT) * .6), ...back], sg > 0 ? 'specArmL' : 'specArmR');
    arms.push({ hinge, end, s, out: +(xT - xh).toFixed(4) }); }
  // the promise: no skin within the wire (rims, bridge, arms), and how near it comes
  let near = 1, inside = 0, nearAt = ''; each((x, y, z) => { if (Math.abs(y) > .05) return; for (const p of probes) { const d = Math.hypot(x - p.x, y - p.y, z - p.z); if (d < near) { near = d; nearAt = p.piece + '@' + [p.x, p.y, p.z].map(v => v.toFixed(3)).join(','); } if (d < wire) inside++; } });
  const gap = Math.min(zF - zL, zF - zR);
  root.add(grp); root.updateMatrixWorld(true); head.attach(grp);
  return { mesh: grp, stats: { gap: +gap.toFixed(4), across: +(2 * r).toFixed(3), near: +(near - wire).toFixed(4), nearAt, inside, splay: arms.map(a => +a.s.toFixed(3)), endPiece: arms.map(a => a.out), armLen: arms.map(a => +a.hinge.distanceTo(a.end).toFixed(3)), tris: Math.round(tris) } };
}
// ── the Weaver's shuttle on a cord (Session 2307; Siadhal's tell, L2, OG-006, Michael's B on #1611; the Church's sign is a shuttle where a
// sheet draws a cross, canon §4.1) ──
// A boat-pointed tin shuttle 6 cm long, its bobbin slot open, hung upright on the breast 17 cm under the neck's root on a cord round the
// neck. It is laid 4 mm out from the frontmost of whatever is worn there (the shirt, a waistcoat, a cloak's open edges), and each point of
// its cord is lifted over what bulges between the neck and the shuttle, as the charms' thongs are. `shuttle` is the metal; carried by the
// spine's bone over it. Any pilgrim or Prior can wear it
function buildShuttle(G, body, byName, meshes, root) {
  const D = G.dress, clouds = wornClouds(body, meshes, root, false), loc = n => root.worldToLocal(byName[n].getWorldPosition(new THREE.Vector3())); root.updateMatrixWorld(true);
  const nk = loc('neck01'), yC = nk.y - .17, len = .06, w = len * .17;
  // the frontmost worn point near the middle at a height, within half-width hx
  const frontAt = (x, y, hx = .03, dy = .012) => { let z = -9; eachPoint(clouds, (px, py, pz) => { if (Math.abs(py - y) < dy && Math.abs(px - x) < hx && pz > z) z = pz; }); return z; };
  const fz = frontAt(0, yC, .035, len / 2 + .004);
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.quadraticCurveTo(-len * .2, w, 0, w); sh.quadraticCurveTo(len * .2, w, len / 2, 0); sh.quadraticCurveTo(len * .2, -w, 0, -w); sh.quadraticCurveTo(-len * .2, -w, -len / 2, 0);
  const hole = new THREE.Path(); hole.absellipse(0, 0, len * .2, w * .35, 0, Math.PI * 2); sh.holes.push(hole);
  const T = len * .12, g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: true, bevelSize: len * .02, bevelThickness: len * .02, bevelSegments: 1, curveSegments: 8 });
  g.rotateZ(Math.PI / 2); g.translate(0, yC, fz + .004 + len * .02);
  const tin = new THREE.MeshStandardMaterial({ color: sRGB(...D.shuttle), metalness: .85, roughness: .4 }), cordM = new THREE.MeshStandardMaterial({ color: sRGB(.3, .24, .16), roughness: .9 });
  const grp = new THREE.Group(); grp.name = 'shuttle'; let tris = 0; const add = (geo, m, name) => { const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = o.receiveShadow = true; o.userData.shield = true; grp.add(o); tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return o; };
  add(g, tin, 'shuttleTin');
  // the cord: from either side of the neck's root, round its front and down to the shuttle's top point, each point lifted over the chest
  const top = new THREE.Vector3(0, yC + len / 2 + .002, fz + .004 + len * .02 + T / 2), nr = (() => { let x0 = 9, x1 = -9, zc = 0, n = 0; eachPoint(clouds, (px, py, pz) => { if (Math.abs(py - (nk.y - .02)) < .01 && Math.abs(px) < .09) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); zc += pz; n++; } }); return { hx: (x1 - x0) / 2, zc: n ? zc / n : nk.z }; })();
  const cords = [], lifted = []; let cordIn = 0, cordTested = 0;
  for (const sx of [-1, 1]) { const a = new THREE.Vector3(sx * (nr.hx * .8 + .004), nk.y - .02, nr.zc + .02), pts = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16, P = a.clone().lerp(top, t); P.x = a.x * (1 - t) ** 1.4 + top.x * (1 - (1 - t) ** 1.4); if (k > 0 && k < 16) { const z = frontAt(P.x, P.y, .006, .006); if (z > -9) P.z = Math.max(P.z, z + .003); } pts.push(P); }
    for (let k = 1; k < 16; k++) { const m = pts[k - 1].clone().lerp(pts[k + 1], .5); if (pts[k].z < m.z) pts[k].z = m.z; }
    for (let k = 5; k < 15; k++) { cordTested++; const z = frontAt(pts[k].x, pts[k].y, .004, .004); if (z > pts[k].z - .0005) cordIn++; }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .0018, 5, false), cordM, 'shuttleCord'); cords.push(pts); }
  // the promise: nothing worn in front of the shuttle's face, nor through it
  let through = 0; const bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position); eachPoint(clouds, (x, y, z) => { if (x > bb.min.x && x < bb.max.x && y > bb.min.y && y < bb.max.y && z > bb.min.z) through++; });
  // carried by the spine's bone nearest under it
  const bone = ['spine05', 'spine04', 'spine03', 'spine02'].map(n => byName[n]).filter(Boolean).sort((p, q) => Math.abs(loc(p.name).y - yC) - Math.abs(loc(q.name).y - yC))[0];
  root.add(grp); bone.attach(grp);
  return { mesh: grp, stats: { under: +(nk.y - yC).toFixed(3), out: +(bb.min.z - fz).toFixed(4), through, cordIn, cordTested, bone: bone.name, tris: Math.round(tris) } };
}
// ── the wheel at the breast (Session 2764; Fiontán's, OG-054 at c: "a wheel turning at his breast", Michael's C on #1911) ──
// A brass porthole 9 cm across on the breast, 14 cm under the neck's root and on the middle line, inside the sash where it crosses from
// the left shoulder, as if the robe opened on what turns inside him: a bezel (a ring 8 mm thick) round a dark well, and in it two gears,
// one of fourteen teeth 6 cm across, one of eight 3 cm across meshing with it up and to his left, both inside the bezel's 7.4 cm opening. It is laid 4 mm out from the frontmost of whatever is worn there (the
// robe, the sash, the pack's straps), and carried by the spine's bone nearest it, as the guild's star is. `wheel` is the brass
function buildBreastWheel(G, body, byName, meshes, root) {
  const D = G.dress, clouds = wornClouds(body, meshes, root, false), loc = n => root.worldToLocal(byName[n].getWorldPosition(new THREE.Vector3())); root.updateMatrixWorld(true);
  // the straps are rigid and kept out of the worn clouds (userData.shield): the wheel is laid over them too
  root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && /^(packStrap|satchelStrap)/.test(m.name)) { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); clouds.push({ X: o, ids: null, m }); } });
  const nk = loc('neck01'), yC = nk.y - .14, xC = nk.x - .01, R = .046, T = .008;
  let fz = -9; eachPoint(clouds, (px, py, pz) => { if (Math.hypot(py - yC, px - xC) < R + .004 && pz > fz) fz = pz; });
  const z0 = fz + .004, col = sRGB(...D.wheel), brass = new THREE.MeshStandardMaterial({ color: col, metalness: .85, roughness: .34 }), dark = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(.75), metalness: .85, roughness: .42 });
  const grp = new THREE.Group(); grp.name = 'breastWheel'; let tris = 0; const add = (geo, m, name) => { geo.translate(xC, yC, z0); const o = new THREE.Mesh(geo, m); o.name = name; o.castShadow = o.receiveShadow = true; o.userData.shield = true; grp.add(o); tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return o; };
  // the bezel: a ring, its back on z 0, its rounded face 8 mm out; the well behind the gears closes it
  { const sh = new THREE.Shape(); sh.absarc(0, 0, R, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, R - .009, 0, Math.PI * 2, true); sh.holes.push(h);
    add(new THREE.ExtrudeGeometry(sh, { depth: T - .003, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, .0015), brass, 'wheelBezel'); }
  add(new THREE.CircleGeometry(R - .007, 32).translate(0, 0, .001), new THREE.MeshStandardMaterial({ color: sRGB(.05, .04, .03), roughness: .9 }), 'wheelWell');
  const gear = (Rg, teeth, x, y, rot, m, name) => { const s = new THREE.Shape(); for (let i = 0; i <= teeth * 4; i++) { const t = i / (teeth * 4) * Math.PI * 2 + rot, rr = (i % 4 < 2) ? Rg : Rg * .8; i ? s.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : s.moveTo(rr * Math.cos(t), rr * Math.sin(t)); }
    const h = new THREE.Path(); h.absarc(0, 0, Rg * .22, 0, Math.PI * 2, true); s.holes.push(h); if (Rg > .03) for (let k = 0; k < 4; k++) { const w = new THREE.Path(), a = k * Math.PI / 2 + rot + .3; w.absarc(Math.cos(a) * Rg * .5, Math.sin(a) * Rg * .5, Rg * .17, 0, Math.PI * 2, true); s.holes.push(w); }
    return add(new THREE.ExtrudeGeometry(s, { depth: .004, bevelEnabled: false, curveSegments: 8 }).translate(x, y, .002), m, name); };
  gear(.03, 14, -.011, -.01, .2, brass, 'wheelGear');
  gear(.015, 8, .017, .016, 0, dark, 'wheelPinion');
  // the promise: nothing worn in front of the wheel's face, nor through it
  let through = 0; const bb = new THREE.Box3(); grp.children.forEach(o => { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox); });
  eachPoint(clouds, (x, y, z) => { if (Math.hypot(x - xC, y - yC) < R && z > bb.min.z) through++; });
  const bone = ['spine05', 'spine04', 'spine03', 'spine02'].map(n => byName[n]).filter(Boolean).sort((p, q) => Math.abs(loc(p.name).y - yC) - Math.abs(loc(q.name).y - yC))[0];
  root.add(grp); bone.attach(grp);
  return { mesh: grp, stats: { under: +(nk.y - yC).toFixed(3), off: +(xC - nk.x).toFixed(3), across: 2 * R, out: +(bb.min.z - fz).toFixed(4), through, bone: bone.name, draws: grp.children.length, tris: Math.round(tris) } };
}
// ── the patches on a robe (Session 2769; Fiontán's, OG-054 at c: "patched robes", Michael's C on #1911) ──
// D.patches of them (a count; 0, none): squares of wool 9 to 15 cm, darker or lighter than the robe or a faded madder, each turned a little,
// sewn on with a running stitch. Each is cut from the robe's own shell: the triangles of the tunic or the skirt under its square, lifted
// 2.5 mm along the shell's normals, so it bends and is skinned exactly as the robe is, with its own copies of the robe's skin weights (the
// pack's arrays are shared by every body, S2020). The square's edge and its stitches are the texture's alpha, so the cut's ragged triangles
// never show. A patch is laid only where it can be seen: on the robe's body (not the sleeves, inside the shell's cut), above the knees and
// under the shoulders, with nothing worn within 4 cm in front of it (the sash, the cord, the creel and its straps, the arms, the staff), and
// at least 16 cm from the others. Its place is seeded by the genome's own roll. One mesh, one draw, cast no shadow (it lies on the robe)
const PATCH_WOOL = [[.42, .36, .28], [.7, .64, .52], [.36, .3, .22], [.5, .3, .2]];
const ROBE_PATCH_TEX = () => PACK.robePatchTex || (PACK.robePatchTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = seeded('robePatch'), e = 9;
  // the wool to its turned-under edge, a little uneven; a weave of short dark and light flecks; the running stitch 6 px in
  x.clearRect(0, 0, 128, 128); x.fillStyle = '#ececec'; x.beginPath(); const pts = []; for (let s = 0; s < 4; s++) for (let k = 0; k < 8; k++) { const t = k / 8, j = (r() - .5) * 3, a = e + t * (128 - 2 * e);
    pts.push(s === 0 ? [a, e + j] : s === 1 ? [128 - e + j, a] : s === 2 ? [128 - a, 128 - e + j] : [e + j, 128 - a]); }
  pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill(); x.save(); x.clip();
  for (let k = 0; k < 900; k++) { const v = 190 + r() * 65 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1); }
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; x.stroke(); x.restore();
  x.strokeStyle = '#3a2a1c'; x.lineWidth = 2.4; x.setLineDash([6, 5]); x.strokeRect(e + 6, e + 6, 128 - 2 * e - 12, 128 - 2 * e - 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
function buildRobePatches(G, body, byName, meshes, root, skeleton) {
  const D = G.dress, n = Math.min(24, Math.round(D.patches) || 0); if (!n) return null; root.updateMatrixWorld(true);
  const shells = meshes.filter(m => m.isSkinnedMesh && /^(tunic|skirt)$/.test(m.name)); if (!shells.length) return null;
  const R0 = PACK.rest, loc = nm => root.worldToLocal(byName[nm].getWorldPosition(new THREE.Vector3())), sh = loc('upperarm01.L').y, knee = loc('lowerleg01.L').y;
  // what lies in front of the robe: everything worn but the robe itself, and the body's arms (the body under the robe is behind it)
  const clouds = wornClouds(body, meshes, root, false).filter(c => !shells.includes(c.m));
  // the straps are rigid and kept out of the worn clouds (userData.shield), as the wheel found: a patch under one is hidden too
  root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && /^(packStrap|satchelStrap)/.test(m.name)) { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); clouds.push({ X: o, ids: null, m }); } });
  // the shell's own scale, rest units to posed metres: the bones carry the stature (the spine's skin matrix, over the root's own scale)
  const sb = byName['spine03'], K = new THREE.Matrix4().multiplyMatrices(sb.matrixWorld, skeleton.boneInverses[skeleton.bones.indexOf(sb)]).getMaxScaleOnAxis() / root.matrixWorld.getMaxScaleOnAxis();
  const cand = []; for (const m of shells) { const X = posedOf(m), P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, cut = m.material.userData.cut || [-9, 9], used = [...new Set(m.geometry.index.array)];
    for (const i of used) { const ry = R0[i * 3 + 1], rx = R0[i * 3]; if (Math.abs(rx) > .19 || ry < cut[0] + .03 || ry > cut[1] - .05 || Math.abs(N[i * 3 + 1]) > .55) continue;
      const y = X[i * 3 + 1]; if (y > sh - .07 || y < knee + .08) continue; cand.push([m, i, X]); } }
  const rnd = seeded((G.seed ?? 'person') + '|patches'), cand0 = cand.length, placed = [], A = { position: [], normal: [], uv: [], color: [], skinIndex: [], skinWeight: [], src: [] };
  let tries = 0, hidden = 0, crowded = 0;
  while (placed.length < n && cand.length) { tries++;
    // a spot found crowded or hidden is dropped from the draw, so no try is spent on it again
    const ci = Math.floor(rnd() * cand.length), [m, i, X] = cand[ci], drop = () => { cand[ci] = cand[cand.length - 1]; cand.pop(); }, p = new THREE.Vector3(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), Nb = new THREE.Vector3().fromArray(m.geometry.attributes.normal.array, i * 3).normalize();
    const s = .09 + rnd() * .06, h = s * (.8 + rnd() * .35), turn = (rnd() - .5) * .7, col = PATCH_WOOL[Math.floor(rnd() * PATCH_WOOL.length)];
    if (placed.some(q => q.distanceTo(p) < .16)) { crowded++; drop(); continue; }
    // nothing worn within 4 cm of the patch's face, out to 12 cm in front of it (the normal at rest: the robe is not turned on the bone at rest)
    let near = false; const r2 = Math.max(s, h) * .5 + .04; eachPoint(clouds, (x, y, z) => { if (near) return; const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = dx * Nb.x + dy * Nb.y + dz * Nb.z; if (d < -.005 || d > .12) return;
      if (dx * dx + dy * dy + dz * dz - d * d < r2 * r2) near = true; }); if (near) { hidden++; drop(); continue; }
    placed.push(p);
    // the square's frame on the shell at rest: up along the shell, across it, turned
    const P = m.geometry.attributes.position.array, Nn = m.geometry.attributes.normal.array, c = new THREE.Vector3().fromArray(P, i * 3), up = new THREE.Vector3(0, 1, 0).addScaledVector(Nb, -Nb.y).normalize(), ac = new THREE.Vector3().crossVectors(up, Nb).normalize();
    const u0 = ac.clone().multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn)), v0 = up.clone().multiplyScalar(Math.cos(turn)).addScaledVector(ac, -Math.sin(turn)), hs = s / 2 / K, hh = h / 2 / K, lift = .0025 / K;
    const lin = sRGB(...col), idx = m.geometry.index.array, si = m.geometry.attributes.skinIndex.array, sw = m.geometry.attributes.skinWeight.array, V = new THREE.Vector3();
    const inside = v => { V.fromArray(P, v * 3).sub(c); const a = V.dot(u0), b = V.dot(v0), d = V.dot(Nb); return { a, b, ok: Math.abs(d) < hs && Nb.x * Nn[v * 3] + Nb.y * Nn[v * 3 + 1] + Nb.z * Nn[v * 3 + 2] > .4 }; };
    for (let t = 0; t < idx.length; t += 3) { const T = [idx[t], idx[t + 1], idx[t + 2]], Q = T.map(inside); if (!Q.every(q => q.ok) || !Q.some(q => Math.abs(q.a) < hs && Math.abs(q.b) < hh) && !(Q.every(q => Math.abs(q.a) < hs * 1.6 && Math.abs(q.b) < hh * 1.6))) continue;
      T.forEach((v, k) => { A.position.push(P[v * 3] + Nn[v * 3] * lift, P[v * 3 + 1] + Nn[v * 3 + 1] * lift, P[v * 3 + 2] + Nn[v * 3 + 2] * lift); A.normal.push(Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]);
        A.uv.push(Q[k].a / (2 * hs) + .5, Q[k].b / (2 * hh) + .5); A.color.push(lin.r, lin.g, lin.b); A.src.push(shells.indexOf(m), v); for (let j = 0; j < 4; j++) { A.skinIndex.push(si[v * 4 + j]); A.skinWeight.push(sw[v * 4 + j]); } }); } }
  if (!placed.length) return { mesh: null, stats: { n: 0, asked: n, hidden, crowded, cand: cand0 } };
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(A.skinWeight, 4));
  const mat = new THREE.MeshStandardMaterial({ map: ROBE_PATCH_TEX(), vertexColors: true, alphaTest: .5, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.name = 'robePatches'; mesh.noCast = true; mesh.userData.src = { shells: shells.map(s => s.name), at: new Int32Array(A.src) }; root.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skeleton, body.bindMatrix); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; meshes.push(mesh);
  return { mesh, stats: { n: placed.length, asked: n, hidden, crowded, cand: cand0, K: +K.toFixed(3), tris: A.position.length / 9, draws: 1, lowest: +Math.min(...placed.map(q => q.y)).toFixed(3), highest: +Math.max(...placed.map(q => q.y)).toFixed(3), front: placed.filter(q => q.z > 0).length } };
}
// ── the patches on a cloak (Session 2947; Fiontán's, OG-054 at c: "patched robes", the outer layer patched) ──
// D.cloakPatches of them (a count; 0, none). Since S2941 his cream cloak hangs over the robe's back and sides and hid 10 of its 12 patches,
// and OG-054 patches what is seen. The same squares of wool as the robe's (PATCH_WOOL, ROBE_PATCH_TEX), 12 to 20 cm, each cut from the cloak's
// own sheet: the triangles of the sheet under its square, lifted 2.5 mm along the sheet's outward normals (S917 wound them out), so it lies
// exactly on the cloth. The cloak is laid as a mesh on the root, not skinned, so the patches are too, beside it with its transform: the game
// skins both whole to the pelvis (hbSkinLoose) and gives both the legs' share by their place (hbCloakLegs reads the name). Only on the outside
// below the shoulders' 12 cm and above the hem's band, off the sheet's edges, with nothing worn within 4 cm in front of it (the creel, its
// straps, the arms, the staff), at least 22 cm from the others. One mesh, one draw, cast no shadow
function buildCloakPatches(G, meshes, root) {
  const D = G.dress, n = Math.min(16, Math.round(D.cloakPatches) || 0); if (!n) return null; root.updateMatrixWorld(true);
  const cloak = root.getObjectByName('cloak'); if (!cloak || cloak.isSkinnedMesh) return null;
  const g0 = cloak.geometry, P = g0.attributes.position.array, Nn = g0.attributes.normal.array, uv = g0.attributes.uv.array, idx = g0.index.array, nv = g0.attributes.position.count;
  const R = Math.round(1 / (uv[3] || 1)) + 1, K = nv / R, hemRows = D.cloakHem ? 4 : 0, Mw = cloak.matrixWorld, Nm = new THREE.Matrix3().getNormalMatrix(Mw);
  // what lies in front of the sheet: everything worn and held but the sheet, its hem and the patches
  const clouds = wornClouds(meshes.find(m => m.isSkinnedMesh && m.name === '') || meshes[0], meshes, root, false).filter(c => !/^(cloak|cloakHem|cloakPatches|robePatches)$/.test(c.m.name));
  // the straps are rigid and kept out of the worn clouds (userData.shield), as the wheel and the robe's patches found
  root.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && /^(packStrap|satchelStrap)/.test(m.name)) { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); clouds.push({ X: o, ids: null, m }); } });
  const W = i => new THREE.Vector3().fromArray(P, i * 3).applyMatrix4(Mw), WN = i => new THREE.Vector3().fromArray(Nn, i * 3).applyMatrix3(Nm).normalize();
  const cand = []; for (let k = 2; k < K - 2; k++) for (let r = 12; r < R - hemRows - 6; r++) { const i = k * R + r; if (Math.abs(Nn[i * 3 + 1]) > .6) continue; cand.push(i); }
  const rnd = seeded((G.seed ?? 'person') + '|cloakPatches'), cand0 = cand.length, placed = [], A = { position: [], normal: [], uv: [], color: [], src: [] };
  let hidden = 0, crowded = 0, V = new THREE.Vector3();
  // Session 2952: only the wools that stand off the cloak's own colour by .2 of luminance (on Fiontán's cream the cream square vanished);
  // the same draws are made, so every patch keeps its spot and size and only its colour can change
  const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], cl = Array.isArray(D.cloak) ? lum(D.cloak) : .5, wool0 = PATCH_WOOL.filter(c => Math.abs(lum(c) - cl) >= .2), wool = wool0.length >= 2 ? wool0 : PATCH_WOOL;
  while (placed.length < n && cand.length) {
    const ci = Math.floor(rnd() * cand.length), i = cand[ci], drop = () => { cand[ci] = cand[cand.length - 1]; cand.pop(); }, p = W(i), Nb = WN(i);
    const s = .12 + rnd() * .08, h = s * (.8 + rnd() * .35), turn = (rnd() - .5) * .7, col = wool[Math.floor(rnd() * wool.length)];
    if (placed.some(q => q.distanceTo(p) < .22)) { crowded++; drop(); continue; }
    let near = false; const r2 = Math.max(s, h) * .5 + .04; eachPoint(clouds, (x, y, z) => { if (near) return; const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = dx * Nb.x + dy * Nb.y + dz * Nb.z; if (d < -.005 || d > .12) return;
      if (dx * dx + dy * dy + dz * dz - d * d < r2 * r2) near = true; }); if (near) { hidden++; drop(); continue; }
    placed.push(p);
    // the square's frame on the sheet in its own space: up along the sheet, across it, turned
    const c = new THREE.Vector3().fromArray(P, i * 3), nb = new THREE.Vector3().fromArray(Nn, i * 3).normalize(), up = new THREE.Vector3(0, 1, 0).addScaledVector(nb, -nb.y).normalize(), ac = new THREE.Vector3().crossVectors(up, nb).normalize();
    const u0 = ac.clone().multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn)), v0 = up.clone().multiplyScalar(Math.cos(turn)).addScaledVector(ac, -Math.sin(turn)), hs = s / 2, hh = h / 2, lift = .0025, lin = sRGB(...col);
    const inside = v => { V.fromArray(P, v * 3).sub(c); const a = V.dot(u0), b = V.dot(v0), d = V.dot(nb); return { a, b, ok: Math.abs(d) < hs && nb.x * Nn[v * 3] + nb.y * Nn[v * 3 + 1] + nb.z * Nn[v * 3 + 2] > .4 }; };
    for (let t = 0; t < idx.length; t += 3) { const T = [idx[t], idx[t + 1], idx[t + 2]], Q = T.map(inside); if (!Q.every(q => q.ok) || !Q.some(q => Math.abs(q.a) < hs && Math.abs(q.b) < hh) && !(Q.every(q => Math.abs(q.a) < hs * 1.6 && Math.abs(q.b) < hh * 1.6))) continue;
      T.forEach((v, k) => { A.position.push(P[v * 3] + Nn[v * 3] * lift, P[v * 3 + 1] + Nn[v * 3 + 1] * lift, P[v * 3 + 2] + Nn[v * 3 + 2] * lift); A.normal.push(Nn[v * 3], Nn[v * 3 + 1], Nn[v * 3 + 2]);
        A.uv.push(Q[k].a / (2 * hs) + .5, Q[k].b / (2 * hh) + .5); A.color.push(lin.r, lin.g, lin.b); A.src.push(v); }); } }
  if (!placed.length) return { mesh: null, stats: { n: 0, asked: n, hidden, crowded, cand: cand0, wools: wool.length } };
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); g.setAttribute('aBase', g.attributes.position);
  const mat = new THREE.MeshStandardMaterial({ map: ROBE_PATCH_TEX(), vertexColors: true, alphaTest: .5, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'cloakPatches'; mesh.noCast = true; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.src = new Int32Array(A.src);
  mesh.position.copy(cloak.position); mesh.quaternion.copy(cloak.quaternion); mesh.scale.copy(cloak.scale); cloak.parent.add(mesh); mesh.updateMatrixWorld(true);
  const back = placed.filter(q => q.z < 0).length;
  return { mesh, stats: { n: placed.length, asked: n, hidden, crowded, cand: cand0, wools: wool.length, tris: A.position.length / 9, draws: 1, back, side: placed.length - back, lowest: +Math.min(...placed.map(q => q.y)).toFixed(3), highest: +Math.max(...placed.map(q => q.y)).toFixed(3) } };
}
// ── the ivy (Session 2782; Bláthnat's, OG-054 at c: "half grown into the tree", the ivy the elm's and not hers, Michael's C on #1911) ──
// D.ivy, a colour (the leaves' middle green): trails of ivy over the shoulders and down the breast and the hair's fall, and, with the
// lap's blanket, over the wool. A trail starts near the top of where it may grow and walks down what is worn, a step of 3 to 4.5 cm at a
// time, wandering a little from side to side; each step lays a leaf (three-lobed, 4 to 7 cm, cupped along its midrib, its tip lifted off
// the cloth, turned out from the stem to one side and then the other) and a stem 3 mm wide to the last. On the body every leaf and stem
// point is skinned by the point of the tunic or the hair it grows from (its own copy of those weights, S2020), so the ivy bends with them;
// on the blanket it rides the blanket. Nothing is laid within 3.5 cm of an arm or 3 cm of a hand. Two meshes, one on the skeleton and one
// on the blanket, one material: the leaf's alpha, the stems drawn from its solid middle
const IVY = { body: 110, lap: 110, step: [.03, .045], size: [.04, .07], lift: .004, stem: .003, armClear: .035, handClear: .03, trail: [5, 12] };
const IVY_TEX = () => PACK.ivyTex || (PACK.ivyTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 120); x.quadraticCurveTo(20, 100, 8, 64); x.quadraticCurveTo(30, 60, 36, 46);
  x.quadraticCurveTo(40, 14, 64, 6); x.quadraticCurveTo(88, 14, 92, 46); x.quadraticCurveTo(98, 60, 120, 64); x.quadraticCurveTo(108, 100, 64, 120); x.fill();
  x.strokeStyle = 'rgba(205,222,170,1)'; x.lineWidth = 2; x.globalCompositeOperation = 'source-atop'; for (const [a, b] of [[64, 10], [16, 62], [112, 62]]) { x.beginPath(); x.moveTo(64, 112); x.lineTo(a, b); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
const IVY_STEM_UV = [.4, .5];
// one trail's leaves and stems into A: pts are [{ p (where it is laid, in the frame A is built in), n (out of the surface), w (skin: [i0..3, w0..3] or null) }]
function ivyTrail(A, pts, rnd, base, K, room = null) {
  const dark = base.clone().multiplyScalar(.55), light = new THREE.Color(Math.min(1, base.r * 1.7), Math.min(1, base.g * 1.6), Math.min(1, base.b * 1.4)), stemC = sRGB(.26, .22, .12);
  const push = (p, n, uv, c, w) => { A.position.push(p.x, p.y, p.z); A.normal.push(n.x, n.y, n.z); A.uv.push(uv[0], uv[1]); A.color.push(c.r, c.g, c.b); if (A.skinIndex) { A.skinIndex.push(...w.slice(0, 4)); A.skinWeight.push(...w.slice(4)); } };
  let side = rnd() < .5 ? 1 : -1, leaves = 0;
  for (let k = 0; k < pts.length; k++) { const { p, n, w } = pts[k], nx = pts[Math.min(k + 1, pts.length - 1)], pv = pts[Math.max(k - 1, 0)];
    const dir = nx.p.clone().sub(pv.p); dir.addScaledVector(n, -dir.dot(n)); if (dir.lengthSq() < 1e-12) dir.set(0, -1, 0).addScaledVector(n, n.y); dir.normalize();
    // the stem to the next step
    if (k < pts.length - 1) { const q = nx.p, nq = nx.n, acr = new THREE.Vector3().crossVectors(n, dir).normalize().multiplyScalar(IVY.stem / 2 / K), L = IVY.lift * .5 / K;
      const a0 = p.clone().addScaledVector(n, L).sub(acr), a1 = p.clone().addScaledVector(n, L).add(acr), b0 = q.clone().addScaledVector(nq, L).sub(acr), b1 = q.clone().addScaledVector(nq, L).add(acr);
      for (const [v, nn, ww] of [[a0, n, w], [b0, nq, nx.w], [a1, n, w], [a1, n, w], [b0, nq, nx.w], [b1, nq, nx.w]]) push(v, nn, IVY_STEM_UV, stemC, ww); }
    // the leaf, turned out to one side of the stem, its tip lifted
    const s = (IVY.size[0] + rnd() * (IVY.size[1] - IVY.size[0])) / K, turn = side * (.6 + rnd() * .5); side = -side;
    const tip = dir.clone().applyAxisAngle(n, turn), acr = new THREE.Vector3().crossVectors(tip, n).normalize(), c = p.clone().addScaledVector(n, IVY.lift / K).addScaledVector(tip, s * .45);
    const col = new THREE.Color().lerpColors(dark, light, rnd()), cup = .3 + rnd() * .15, rise = .2 + rnd() * .2;
    // a leaf with no room for its whole blade (a hand on the blanket, an arm by the hair; read where it is posed) is left off; the stem goes on past it
    if (room && !room(pts[k].x.clone().add(c).sub(p), s * .6 * K)) continue;
    const at = (u, v) => { const x = (u - .5) * s, y = (v - .5) * s, z = -Math.abs(x) * cup + v * s * rise; return c.clone().addScaledVector(acr, x).addScaledVector(tip, y).addScaledVector(n, z); };
    const nrm = n.clone().addScaledVector(tip, -rise * .5).normalize();
    for (let i = 0; i < 2; i++) { const u0 = i / 2, u1 = (i + 1) / 2, Q = [[u0, 0], [u1, 0], [u0, 1], [u1, 0], [u1, 1], [u0, 1]];
      for (const [u, v] of Q) push(at(u, v), nrm, [u, v], col, w); }
    leaves++; }
  return leaves;
}
// walks a trail over a cloud of candidate points (each { p, n, w, x: the posed point, for the walk's own sense of down })
function ivyWalk(cand, grid, cell, start, rnd, steps, ok) {
  const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`, near = (P, r) => { const out = [], x0 = Math.floor((P.x - r) / cell), x1 = Math.floor((P.x + r) / cell), y0 = Math.floor((P.y - r) / cell), y1 = Math.floor((P.y + r) / cell), z0 = Math.floor((P.z - r) / cell), z1 = Math.floor((P.z + r) / cell);
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) { const L = grid.get(`${a},${b},${c}`); if (L) for (const i of L) out.push(i); } return out; };
  const trail = [start], dir = new THREE.Vector3((rnd() - .5) * .8, -1, (rnd() - .5) * .3).normalize(), used = new Set([start]);
  while (trail.length < steps) { const cur = cand[trail[trail.length - 1]], st = IVY.step[0] + rnd() * (IVY.step[1] - IVY.step[0]); let best = -1, bs = -9;
    for (const i of near(cur.x, st * 1.3)) { if (used.has(i)) continue; const d = cand[i].x.clone().sub(cur.x), L = d.length(); if (L < st * .7 || L > st * 1.3) continue; d.divideScalar(L);
      const sc = d.dot(dir) + (rnd() - .5) * .5; if (sc > bs && sc > .2 && ok(i)) { bs = sc; best = i; } }
    if (best < 0) break; const d = cand[best].x.clone().sub(cur.x).normalize(); dir.lerp(d, .5).add(new THREE.Vector3((rnd() - .5) * .35, -.12, 0)).normalize(); used.add(best); trail.push(best); }
  return trail;
}
function ivyGrid(cand, cell) { const g = new Map(); cand.forEach((c, i) => { const k = `${Math.floor(c.x.x / cell)},${Math.floor(c.x.y / cell)},${Math.floor(c.x.z / cell)}`; (g.get(k) || g.set(k, []).get(k)).push(i); }); return g; }
function buildIvy(G, body, byName, meshes, root, skeleton) {
  const D = G.dress; if (!D.ivy) return null; root.updateMatrixWorld(true); const R0 = PACK.rest, base = sRGB(...D.ivy), rnd = seeded((G.seed ?? 'person') + '|ivy');
  const loc = nm => root.worldToLocal(byName[nm].getWorldPosition(new THREE.Vector3())), sh = loc('upperarm01.L').y, neck = loc('neck01').y, shX = Math.abs(loc('upperarm01.L').x - loc('upperarm01.R').x) / 2;
  const sb = byName['spine03'], K = new THREE.Matrix4().multiplyMatrices(sb.matrixWorld, skeleton.boneInverses[skeleton.bones.indexOf(sb)]).getMaxScaleOnAxis() / root.matrixWorld.getMaxScaleOnAxis();
  // the arms and hands, posed: nothing laid near them
  const PB = posedBody(body), armB = body.skeleton.bones.map(b => /^(upperarm|lowerarm|wrist|finger|metacarpal|thumb)/.test(b.name)), BI = body.geometry.attributes.skinIndex.array, BW = body.geometry.attributes.skinWeight.array, arm = [];
  for (const i of bodyV()) { let w = 0; for (let k = 0; k < 4; k++) if (armB[BI[i * 4 + k]]) w += BW[i * 4 + k]; if (w > .5) arm.push(new THREE.Vector3(PB[i * 3], PB[i * 3 + 1], PB[i * 3 + 2])); }
  const hands = handVerts(body).map(i => new THREE.Vector3(PB[i * 3], PB[i * 3 + 1], PB[i * 3 + 2]));
  const clear = (P, pts, r) => { const r2 = r * r; for (const q of pts) if (q.distanceToSquared(P) < r2) return false; return true; };
  const stats = { body: 0, lap: 0, trails: 0, tris: 0, draws: 0, on: [] };
  // ── on the body: the tunic's shell and the hair, from 30 cm under the shoulders to the neck's root ──
  const srcs = meshes.filter(m => m.isSkinnedMesh && /^(tunic|robe|mantle|cowl|hair)$/.test(m.name)), cand = [], restNeck = restJoint('neck01');
  for (const m of srcs) { const X = posedOf(m), P = m.geometry.attributes.position.array, Nn = m.geometry.attributes.normal?.array, hair = m.name === 'hair', si = m.geometry.attributes.skinIndex.array, sw = m.geometry.attributes.skinWeight.array;
    const ids = hair ? Array.from({ length: Math.floor(m.geometry.attributes.position.count / 5) }, (_, k) => k * 5) : [...new Set(m.geometry.index.array)];
    for (const i of ids) { const x = new THREE.Vector3(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]); if (x.y < sh - .3 || x.y > neck + .04 || Math.abs(x.x) > shX * 1.1) continue;
      if (!hair) { const ry = R0[i * 3 + 1]; let w = 0; for (let k = 0; k < 4; k++) if (armB[si[i * 4 + k]]) w += sw[i * 4 + k]; if (w > .3) continue; }
      const p = new THREE.Vector3().fromArray(P, i * 3); let n;
      if (hair || !Nn) n = new THREE.Vector3(p.x - restNeck.x, 0, p.z - restNeck.z).normalize(); else n = new THREE.Vector3().fromArray(Nn, i * 3).normalize();
      if (!clear(x, arm, IVY.armClear) || !clear(x, hands, IVY.handClear)) continue;
      cand.push({ p, n, x, w: [si[i * 4], si[i * 4 + 1], si[i * 4 + 2], si[i * 4 + 3], sw[i * 4], sw[i * 4 + 1], sw[i * 4 + 2], sw[i * 4 + 3]], m: m.name }); } }
  const mkA = skin => ({ position: [], normal: [], uv: [], color: [], skinIndex: skin ? [] : null, skinWeight: skin ? [] : null });
  const mat = new THREE.MeshStandardMaterial({ map: IVY_TEX(), vertexColors: true, alphaTest: .5, roughness: .55, side: THREE.DoubleSide });
  const lay = (cand, want, startOk, A, room = null) => { if (!cand.length) return 0; const cell = IVY.step[1] * 1.3, grid = ivyGrid(cand, cell); let n = 0, tries = 0; const top = cand.map((c, i) => i).filter(startOk), on = new Set(), by = new Map(); for (const i of top) (by.get(cand[i].m) || by.set(cand[i].m, []).get(cand[i].m)).push(i); const kinds = [...by.values()];
    // the trails' starts taken from each surface in turn (the hair has far more points than the tunic, and would take them all)
    while (n < want && tries++ < 200 && top.length) { const pool = kinds[tries % kinds.length], s = pool[Math.floor(rnd() * pool.length)], steps = Math.min(want - n, IVY.trail[0] + Math.floor(rnd() * (IVY.trail[1] - IVY.trail[0])));
      const tr = ivyWalk(cand, grid, cell, s, rnd, steps, i => !on.has(i)); if (tr.length < 3) continue; tr.forEach(i => on.add(i));
      // keep the trail's points off those already laid by a leaf's breadth
      n += ivyTrail(A, tr.map(i => cand[i]), rnd, base, A.K, room); stats.trails++; } return n; };
  if (cand.length) { const A = mkA(true); A.K = K; const ys = cand.map(c => c.x.y).sort((a, b) => a - b), yTop = ys[Math.floor(ys.length * .75)];
    stats.body = lay(cand, IVY.body, i => cand[i].x.y >= yTop, A, (c, r) => clear(c, hands, r + IVY.handClear * .5) && clear(c, arm, r * .6 + .01)); stats.on = [...new Set(cand.map(c => c.m))];
    if (stats.body) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(A.skinWeight, 4));
      const mesh = new THREE.SkinnedMesh(g, mat); mesh.name = 'ivy'; root.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skeleton, body.bindMatrix); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; meshes.push(mesh);
      stats.tris += A.position.length / 9; stats.draws++; } }
  // ── on the blanket: its outer face, in the root's frame, then carried by it ──
  const lapM = root.getObjectByName('lap');
  if (lapM) { lapM.updateMatrixWorld(true); const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(lapM.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(toRoot);
    const P = lapM.geometry.attributes.position, Nn = lapM.geometry.attributes.normal, lc = [], ctr = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const x = new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(toRoot); ctr.add(x); lc.push(x); } ctr.divideScalar(P.count); ctr.z -= .1;
    const NX = LAP_WOOL.NX + 1, cand2 = [];
    for (let i = 0; i < P.count; i++) { const c = i % NX, x = lc[i]; if (c < 2 || c > NX - 3 || Math.floor(i / NX) > Math.floor(P.count / NX) - 2) continue; if (!clear(x, hands, IVY.handClear + .02)) continue;
      const n = new THREE.Vector3().fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); if (n.dot(x.clone().sub(ctr)) < 0) n.negate(); cand2.push({ p: x, n, x, w: null }); }
    const A = mkA(false); A.K = 1; const ys = cand2.map(c => c.x.y).sort((a, b) => a - b), yTop = ys[Math.floor(ys.length * .6)];
    stats.lap = lay(cand2, IVY.lap, i => cand2[i].x.y >= yTop, A, (c, r) => clear(c, hands, r + IVY.handClear * .5));
    if (stats.lap) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
      const mesh = new THREE.Mesh(g, mat); mesh.name = 'lapIvy'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.shield = true; root.add(mesh); mesh.updateMatrixWorld(true); lapM.attach(mesh); stats.tris += A.position.length / 9; stats.draws++; } }
  stats.tris = Math.round(stats.tris); stats.K = +K.toFixed(3); stats.cand = cand.length; return { stats };
}
// ── the birds that keep her company (Session 2783; Bláthnat's three bluebirds, OG-054 at c: "three bluebirds for the wren", Michael's C on #1911) ──
// D.birds, a count (0 to 3): bluebirds, 15 cm from beak to tail, a blue back, head and wings, a rust breast, a pale belly, black eyes and
// beak, perched: the first on her left shoulder, the second on her right, the third on the blanket by her left knee. Each stands on the
// highest of what is under its feet within 3 cm (the hair, the ivy, the wool), 2 mm over it, faces forward and a little out, and is
// carried by what it stands on: a shoulder's bird by the shoulder's bone, the lap's by the root bone the blanket rides. All three are one
// skinned mesh, one draw, each bird's points weighted wholly to its bone. Nothing of a bird within 2 cm of a hand
const BIRD = { len: .15, perch: .002, foot: .03, handClear: .02, kinds: [{ on: 'L', ry: .4 }, { on: 'R', ry: -.5 }, { on: 'lap', ry: .7 }] };
// one bird in its own frame: feet at the origin, facing +z, in metres; a non-indexed geometry with a colour per vertex. Session 2974 (the critic,
// 3 Dec: "blue spheres with dot eyes"): one smooth body from the tail's root to the beak, swelling at the breast and narrowing at the neck, sitting
// upright as a perched bluebird does; the colours blended, not stepped; folded wings and a tail cut into feathers; a beak in two parts and a glint in each eye
function birdGeo() {
  const blue = sRGB(.16, .36, .78), crown = sRGB(.3, .52, .9), dark = sRGB(.06, .13, .34), rust = sRGB(.72, .36, .15), belly = sRGB(.9, .87, .8), black = sRGB(.03, .03, .04), horn = sRGB(.16, .15, .15), glint = sRGB(1, 1, 1), parts = [];
  const mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t))), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const add = (g, col, m) => { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i), i) : col; c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); parts.push(g); };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  // the body and the head as one surface round a spine in the middle plane (y, z) from the tail's root to the beak's base, a ring every step;
  // each ring's width and depth from the table (s, half-width, half-depth, how much more it hangs below the spine than above)
  const spine = new THREE.CatmullRomCurve3([[0, .032, -.046], [0, .036, -.022], [0, .043, .002], [0, .053, .018], [0, .064, .026], [0, .07, .036], [0, .068, .05]].map(p => new THREE.Vector3(...p)));
  const R = [[0, .006, .006, 0], [.12, .014, .013, .1], [.36, .0215, .023, .2], [.55, .02, .021, .15], [.68, .0135, .0135, 0], [.8, .0165, .0155, 0], [.93, .0115, .01, 0], [1, .004, .0035, 0]];
  const rAt = s => { let i = 0; while (i < R.length - 2 && s > R[i + 1][0]) i++; const a = R[i], b = R[i + 1], t = ss(0, 1, (s - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
  const NS = 26, NA = 14, ring = [], fr = new THREE.Vector3(), up = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= NS; i++) { const s = i / NS, c = spine.getPointAt(s), t = spine.getTangentAt(s); up.crossVectors(t, X).normalize(); const [w, d, sag] = rAt(s), row = [];
    for (let j = 0; j < NA; j++) { const a = j / NA * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); fr.copy(c).addScaledVector(X, sa * w).addScaledVector(up, ca * d * (ca < 0 ? 1 + sag : 1)); row.push({ p: fr.clone(), s, up: ca, side: sa }); } ring.push(row); }
  // the colour of a point of the body: blue above, a rust breast and throat, a pale belly under the tail, the crown brighter, the face darker by the eye
  const bodyCol = q => { const { s, up: u } = q; let k = mix(blue, crown, ss(.72, .9, s) * ss(.2, .8, u)); const under = ss(.05, -.35, u), front = ss(.2, .45, s) * (1 - ss(.78, .86, s));
    k = mix(k, mix(belly, rust, front + ss(.3, .4, s) * .2), under * (s < .78 ? 1 : 1 - ss(.78, .86, s))); k = mix(k, dark, ss(.86, .97, s) * ss(-.3, .1, Math.abs(q.side) - .2) * .5); return k; };
  { const P = [], C = [], I = [], put = q => { P.push(q.p.x, q.p.y, q.p.z); const k = bodyCol(q); C.push(k.r, k.g, k.b); return P.length / 3 - 1; };
    const id = ring.map(row => row.map(put)), tail = put({ p: spine.getPointAt(0).add(new THREE.Vector3(0, -.002, -.004)), s: 0, up: 0, side: 0 }), tip = put({ p: spine.getPointAt(1).add(new THREE.Vector3(0, 0, .002)), s: 1, up: 0, side: 0 });
    for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const a = id[i][j], b = id[i][(j + 1) % NA], c = id[i + 1][j], d = id[i + 1][(j + 1) % NA]; I.push(a, c, b, b, c, d); }
    for (let j = 0; j < NA; j++) I.push(id[0][(j + 1) % NA], tail, id[0][j], id[NS][j], tip, id[NS][(j + 1) % NA]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); parts.push(g.toNonIndexed()); }
  // the beak, two parts, the upper a little longer and hooked down at its tip
  { const b0 = spine.getPointAt(1); const g = new THREE.ConeGeometry(.0034, .013, 8); g.rotateX(Math.PI / 2); g.scale(.75, .7, 1); add(g, horn, M(0, b0.y + .0012, b0.z + .0055, .12));
    const h = new THREE.ConeGeometry(.0028, .010, 8); h.rotateX(Math.PI / 2); h.scale(.7, .55, 1); add(h, mix(horn, black, .5), M(0, b0.y - .0018, b0.z + .004, -.06)); }
  // the eyes set into the head's sides, glossy black with a glint toward the light (a pale ring round each stood off the head like a loop, and was left out)
  { const hc = spine.getPointAt(.83), [w] = rAt(.83); for (const s of [1, -1]) { const ex = s * (w - .002), ey = hc.y + .002, ez = hc.z + .004;
    add(new THREE.SphereGeometry(.0028, 8, 6), black, M(ex, ey, ez)); add(new THREE.SphereGeometry(.0008, 6, 4), glint, M(ex + s * .0021, ey + .001, ez + .0012)); } }
  // a folded wing: a long blade from the shoulder to past the rump, the coverts in front blue, the flight feathers behind darker, their tips
  // cut into five points; laid along the body's side and closing over the back toward its tip
  const wingShape = () => { const L = .068, Hh = .024, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.004, .014, .016, Hh, .03, Hh * .95);
    const tips = 5; for (let k = 0; k < tips; k++) { const u0 = .03 + (L - .03) * k / tips, u1 = .03 + (L - .03) * (k + 1) / tips, v0 = Hh * .95 * (1 - .85 * k / tips), v1 = Hh * .95 * (1 - .85 * (k + 1) / tips);
      sh.lineTo(u1 - .002, v0 * .5 + v1 * .5 + .0015); sh.lineTo(u1, v1); } sh.lineTo(L - .004, -.001); sh.bezierCurveTo(.04, -.006, .012, -.006, 0, 0); return { sh, L, Hh }; };
  // each point of the blade is laid on the body: along the spine from the shoulder back past the tail's root, round the body from its side to
  // its back, 1.2 mm over it; toward the tip it closes over the back so the two tips cross above the tail
  { const { sh, L, Hh } = wingShape(), len = spine.getLength(), t0 = spine.getTangentAt(0), on = new THREE.Vector3(), nU = new THREE.Vector3();
    const at = (u, vn, w, s) => { const sa = .6 - u * .86; let c, t, bw, bd; if (sa >= 0) { c = spine.getPointAt(sa); t = spine.getTangentAt(sa); [bw, bd] = rAt(sa); } else { c = spine.getPointAt(0).addScaledVector(t0, sa * len); t = t0; bw = bd = .0065; }
      nU.crossVectors(t, X).normalize(); const a = (1.85 - 1.25 * vn) * (1 - .68 * ss(.5, 1, u)) + .06 * ss(.5, 1, u), r = 1.06 + w / .012;
      return on.copy(c).addScaledVector(X, s * Math.sin(a) * (bw * r + .0012)).addScaledVector(nU, Math.cos(a) * (bd * r + .0012)).clone(); };
    for (const s of [1, -1]) { const g = new THREE.ExtrudeGeometry(sh, { depth: .0018, bevelEnabled: false, curveSegments: 4 }), p = g.attributes.position, uv = [];
      for (let i = 0; i < p.count; i++) { const u = Math.max(0, p.getX(i) / L), vn = (p.getY(i) + .006) / (Hh + .006), v = at(u, vn, p.getZ(i), s); uv.push(u, vn); p.setXYZ(i, v.x, v.y, v.z); }
      let G2 = g.index ? g.toNonIndexed() : g; G2.setAttribute('wuv', new THREE.Float32BufferAttribute(g.index ? Array.from(g.index.array).flatMap(k => [uv[k * 2], uv[k * 2 + 1]]) : uv, 2));
      // the far side's blade is the near side's mirrored: turn its triangles round so they face out
      if (s < 0) for (const A of Object.values(G2.attributes)) { const n = A.itemSize, a = A.array; for (let i = 0; i < a.length; i += 3 * n) for (let k = 0; k < n; k++) { const t = a[i + n + k]; a[i + n + k] = a[i + 2 * n + k]; a[i + 2 * n + k] = t; } }
      G2.deleteAttribute('normal'); G2.deleteAttribute('uv'); G2.computeVertexNormals(); const W = G2.attributes.wuv; add(G2, (x, y, z, i) => { const u = W.getX(i), vn = W.getY(i);
        let k = mix(blue, crown, ss(.4, 1, vn) * (1 - ss(.15, .45, u)) * .7); k = mix(k, dark, ss(.4, .8, u)); const fe = ((vn * 5) % 1 + 1) % 1; if (u > .42 && fe < .14) k = mix(k, black, .5); return k; }); } }
  // the tail: a fan of feathers held a little down behind, notched at the end, each feather's shaft drawn darker
  { const sh = new THREE.Shape(), L = .058; sh.moveTo(-.007, 0); sh.lineTo(.007, 0); sh.lineTo(.0125, -L); sh.lineTo(.006, -L + .004); sh.lineTo(0, -L + .006); sh.lineTo(-.006, -L + .004); sh.lineTo(-.0125, -L); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: .0022, bevelEnabled: false }); g.rotateX(Math.PI / 2 + .5); add(g, (x, y, z) => { const f = ((x / .005) % 1 + 1) % 1; return f < .12 ? black : mix(dark, blue, .35); }, M(0, .031, -.044)); }
  // the legs and the toes, gripping
  for (const s of [1, -1]) { add(new THREE.CylinderGeometry(.0013, .0013, .016, 5), horn, M(s * .008, .008, .004));
    for (const a of [-.5, 0, .5, Math.PI]) { const g = new THREE.CylinderGeometry(.001, .001, .011, 4); g.rotateX(Math.PI / 2); g.translate(0, 0, .0055); add(g, horn, M(s * .008, .001, .004, 0, a)); } }
  const out = new THREE.BufferGeometry(), A = { position: [], normal: [], color: [] };
  for (const g of parts) { if (!g.attributes.normal) g.computeVertexNormals(); for (const k of ['position', 'normal', 'color']) A[k].push(...g.attributes[k].array); }
  for (const k of ['position', 'normal', 'color']) out.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3)); return out;
}
function buildBirds(G, body, byName, meshes, root, skeleton) {
  const D = G.dress, n = Math.max(0, Math.min(3, Math.round(D.birds) || 0)); if (!n) return null; root.updateMatrixWorld(true);
  const loc = nm => root.worldToLocal(byName[nm].getWorldPosition(new THREE.Vector3())), PB = posedBody(body), hands = handVerts(body).map(i => new THREE.Vector3(PB[i * 3], PB[i * 3 + 1], PB[i * 3 + 2]));
  // what a bird may stand on: everything worn with the hair, the body's ivy, and the blanket and its ivy (rigid, kept out of the clouds)
  const clouds = wornClouds(body, meshes, root, true); for (const nm of ['lap', 'lapIvy']) { const m = root.getObjectByName(nm); if (m) { const o = new Float32Array(m.geometry.attributes.position.count * 3); rigidInto(m, o); clouds.push({ X: o, ids: null, m }); } }
  const top = (x, z, r, yMax, only = null) => { let y = -9; eachPoint(only ? clouds.filter(c => only.includes(c.m.name)) : clouds, (px, py, pz) => { if (py < yMax && (px - x) ** 2 + (pz - z) ** 2 < r * r && py > y) y = py; }); return y; };
  const lapM = root.getObjectByName('lap'), geo0 = birdGeo(), A = { position: [], normal: [], color: [], skinIndex: [], skinWeight: [] }, placed = [];
  const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); mesh.name = 'birds'; root.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skeleton, body.bindMatrix);
  for (const K of BIRD.kinds.slice(0, n)) { let at, bone, yMax, only = null;
    // on the lap: on the blanket (and its ivy) over the left thigh, 55% of the way from the hip to the knee and toward the middle (the hand lies at 80%), no higher than 20 cm over the hip
    if (K.on === 'lap') { if (!lapM) continue; const kn = loc('lowerleg01.L'), hp = loc('upperleg01.L'); at = new THREE.Vector3().lerpVectors(hp, kn, .55); at.x = hp.x * .3; bone = byName['root']; yMax = hp.y + .2; only = ['lap', 'lapIvy']; }
    // on a shoulder: 85% of the way from the neck's root to the shoulder joint, on top of what is there, nothing over the neck's root counted (the head and its hair)
    else { const sh = loc('upperarm01.' + K.on), nk = loc('neck01'); at = new THREE.Vector3(nk.x + (sh.x - nk.x) * .85, 0, sh.z - .005); bone = byName['shoulder01.' + K.on] || byName['upperarm01.' + K.on]; yMax = nk.y + .01; }
    at.y = top(at.x, at.z, BIRD.foot, yMax, only) + BIRD.perch;
    // the bird posed in the root's frame, then taken back through its bone's skinning to the bind space the mesh is drawn from
    const posed = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, K.ry, 0)), new THREE.Vector3(1, 1, 1));
    const bi = skeleton.bones.indexOf(bone), S = new THREE.Matrix4().multiplyMatrices(mesh.bindMatrixInverse, new THREE.Matrix4().multiplyMatrices(bone.matrixWorld, skeleton.boneInverses[bi])).multiply(mesh.bindMatrix);
    const toLocal = new THREE.Matrix4().copy(mesh.matrixWorld).invert().multiply(root.matrixWorld), inv = new THREE.Matrix4().copy(S).invert().multiply(toLocal).multiply(posed);
    const g = geo0.clone(); g.applyMatrix4(inv); A.position.push(...g.attributes.position.array); A.normal.push(...g.attributes.normal.array); A.color.push(...g.attributes.color.array);
    for (let i = 0; i < g.attributes.position.count; i++) { A.skinIndex.push(bi, 0, 0, 0); A.skinWeight.push(1, 0, 0, 0); }
    let hand = 9; const P = geo0.attributes.position, V = new THREE.Vector3(); for (let i = 0; i < P.count; i += 3) { V.fromBufferAttribute(P, i).applyMatrix4(posed); for (const h of hands) hand = Math.min(hand, V.distanceTo(h)); }
    placed.push({ on: K.on, bone: bone.name, at: at.toArray().map(v => +v.toFixed(3)), hand: +hand.toFixed(3) }); }
  const g = mesh.geometry; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(A.skinWeight, 4));
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; meshes.push(mesh);
  geo0.computeBoundingBox(); const bb = geo0.boundingBox;
  return { stats: { n: placed.length, placed, tris: A.position.length / 9, draws: 1, perBird: geo0.attributes.position.count / 3, len: +(bb.max.z - bb.min.z).toFixed(3), tall: +bb.max.y.toFixed(3) } };
}
// ── the twigs from her shoulders (Session 2789; Bláthnat's, OG-054 at c: "half grown into the tree", Michael's C on #1911) ──
// D.twigs, a colour (the bark at the root; the tips are paler and greyer): six bare twigs, three a side, growing out of the back of her
// shoulders and fanning up and back behind her head, as the prototype has them. Each forks twice into two, then twice again (15 limbs a
// twig), 1.1 cm across at the root and thinning to 2 mm, about 30 cm from root to tip. A root is set 6 mm into the hindmost of what she
// wears over the shoulder blade, so it grows out of her and is never stood off her back. Every limb is steered back, and again, until it is
// 3 cm clear of her head and its hair (above the neck's root) and 2.5 cm clear of a bird. One mesh, one draw, carried by the upper spine's
// bone nearest the roots. The hair's fall down her back is not steered round: the twigs come up through it
const TWIG = { roots: [[.3, .08, .2], [.55, .05, .5], [.8, .03, .85]], len: [.14, .19], fork: .65, rad: .0055, tip: .001, depth: 3, sink: .006, headClear: .03, birdClear: .025, seg: 6 };
function buildTwigs(G, body, byName, meshes, root) {
  const D = G.dress; if (!D.twigs) return null; root.updateMatrixWorld(true); const rnd = seeded((G.seed ?? 'person') + '|twigs');
  const loc = nm => root.worldToLocal(byName[nm].getWorldPosition(new THREE.Vector3())), nk = loc('neck01');
  // what she wears without the hair (the back the roots sit in), and what the limbs keep clear of: the head and its hair over the neck's root, and the birds
  const worn = wornClouds(body, meshes, root, false).filter(c => !/^(birds|ivy)$/.test(c.m.name)), keep = [];
  eachPoint(wornClouds(body, meshes, root, true), (x, y, z) => { if (y > nk.y + .02) keep.push([x, y, z, TWIG.headClear]); });
  { const b = root.getObjectByName('birds'); if (b) { const X = posedOf(b); for (let i = 0; i < X.length / 3; i += 2) keep.push([X[i * 3], X[i * 3 + 1], X[i * 3 + 2], TWIG.birdClear]); } }
  const gap = (P) => { let g = 9; for (const [x, y, z, r] of keep) { const d = Math.hypot(P.x - x, P.y - y, P.z - z) - r; if (d < g) g = d; } return g; };
  const segGap = (a, b) => { let g = 9; for (let k = 1; k <= 4; k++) g = Math.min(g, gap(new THREE.Vector3().lerpVectors(a, b, k / 4))); return g; };
  const bark = sRGB(...D.twigs), pale = bark.clone().lerp(sRGB(.5, .47, .4), .55), A = { position: [], normal: [], color: [] }, roots = [];
  let limbs = 0, steered = 0, minGap = 9;
  const limb = (from, d, L, r0, depth) => { let to = from.clone().addScaledVector(d, L), tries = 0;
    // steered back (−z) and out from the middle, a little at a time, until it is clear
    while (segGap(from, to) < 0 && tries < 24) { d.z -= .12; d.x += Math.sign(from.x - nk.x || 1) * .05; d.normalize(); to = from.clone().addScaledVector(d, L); tries++; }
    if (tries) steered++; minGap = Math.min(minGap, segGap(from, to)); limbs++;
    const r1 = depth ? r0 * .6 : TWIG.tip, g = new THREE.CylinderGeometry(r1, r0, L, TWIG.seg, 1, true).toNonIndexed(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    g.applyQuaternion(q); g.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    const f = 1 - depth / TWIG.depth, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const top = (P.getY(i) - from.y) * d.y + (P.getX(i) - from.x) * d.x + (P.getZ(i) - from.z) * d.z > L / 2, c = bark.clone().lerp(pale, Math.min(1, (f + (top ? .33 : 0)) * .9));
      A.position.push(P.getX(i), P.getY(i), P.getZ(i)); A.normal.push(N.getX(i), N.getY(i), N.getZ(i)); A.color.push(c.r, c.g, c.b); }
    if (depth > 0) for (let k = 0; k < 2; k++) { const nd = d.clone().add(new THREE.Vector3((k ? 1 : -1) * (.25 + rnd() * .3), .25, (rnd() - .6) * .4)).normalize(); limb(to, nd, L * TWIG.fork, r1, depth - 1); } };
  for (const s of [1, -1]) { const sh = loc('upperarm01.' + (s > 0 ? 'L' : 'R'));
    for (const [f, up, out] of TWIG.roots) { const x = nk.x + (sh.x - nk.x) * f, y = nk.y - .05 - (1 - f) * .02 + up * .2;
      // the hindmost of what she wears in a 2.5 cm column at the root's spot: the root goes 6 mm into it
      let bz = 9; eachPoint(worn, (px, py, pz) => { if (Math.abs(px - x) < .0125 && Math.abs(py - y) < .0125 && pz < bz) bz = pz; }); if (bz === 9) continue;
      const at = new THREE.Vector3(x, y, bz + TWIG.sink), d = new THREE.Vector3(Math.sign(x - nk.x) * out, 1, -.3 - rnd() * .2).normalize();
      roots.push(at.clone()); limb(at, d, TWIG.len[0] + rnd() * (TWIG.len[1] - TWIG.len[0]), TWIG.rad, TWIG.depth); } }
  const geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.Float32BufferAttribute(A[k], 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.name = 'twigs'; m.castShadow = m.receiveShadow = true; m.userData.shield = true;
  const yC = roots.reduce((a, p) => a + p.y, 0) / Math.max(1, roots.length), bone = ['spine01', 'spine02', 'spine03', 'spine04'].map(n => byName[n]).filter(Boolean).sort((p, q) => Math.abs(loc(p.name).y - yC) - Math.abs(loc(q.name).y - yC))[0];
  root.add(m); bone.attach(m); root.updateMatrixWorld(true); m.userData.roots = roots.map(p => m.worldToLocal(root.localToWorld(p.clone())).toArray());
  let top = -9; for (let i = 1; i < A.position.length; i += 3) top = Math.max(top, A.position[i]);
  return { mesh: m, stats: { twigs: roots.length, limbs, steered, gap: +minGap.toFixed(4), tris: A.position.length / 9, draws: 1, bone: bone.name, over: +(top - nk.y).toFixed(3) } };
}
// ── the Mages' Guild's star (Session 2329; Michael's B on #1658, OG-064: the guild's livery over the people's own) ──
// The hall sign's star (SIGN_STYLE's guild_m) worn as a brooch on the Archmage's deep blue robe: eight points, 7 cm across tip to tip
// (the long points 3.6 cm from the middle, the short 2.6, the notches 1.4), 4 mm thick, its middle 6 cm to the wearer's right of the
// middle line and 20 cm under the neck's root. It is laid 4 mm out from the frontmost of whatever is worn there, as the shuttle is, and
// carried by the spine's bone nearest it. `guildStar` is the metal (the guild's pale: the cuffs' and the cord's colour)
function buildGuildStar(G, body, byName, meshes, root) {
  const D = G.dress, clouds = wornClouds(body, meshes, root, false), loc = n => root.worldToLocal(byName[n].getWorldPosition(new THREE.Vector3())); root.updateMatrixWorld(true);
  const nk = loc('neck01'), yC = nk.y - .2, xC = nk.x - .06, R = .036, T = .004;
  let fz = -9; eachPoint(clouds, (px, py, pz) => { if (Math.abs(py - yC) < R + .004 && Math.abs(px - xC) < R + .004 && pz > fz) fz = pz; });
  const sh = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? .014 : (i % 4 ? .026 : R), x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1 }); g.translate(xC, yC, fz + .004 + .0012);
  const m = new THREE.MeshStandardMaterial({ color: sRGB(...D.guildStar), metalness: .85, roughness: .32, emissive: sRGB(...D.guildStar), emissiveIntensity: .12 });
  const grp = new THREE.Group(); grp.name = 'guildStar'; const o = new THREE.Mesh(g, m); o.name = 'guildStarMetal'; o.castShadow = o.receiveShadow = true; o.userData.shield = true; grp.add(o);
  // the promise: nothing worn in front of the star's face, nor through it
  let through = 0; const bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position); eachPoint(clouds, (x, y, z) => { if (x > bb.min.x && x < bb.max.x && y > bb.min.y && y < bb.max.y && z > bb.min.z) through++; });
  const bone = ['spine05', 'spine04', 'spine03', 'spine02'].map(n => byName[n]).filter(Boolean).sort((p, q) => Math.abs(loc(p.name).y - yC) - Math.abs(loc(q.name).y - yC))[0];
  root.add(grp); bone.attach(grp);
  return { mesh: grp, stats: { under: +(nk.y - yC).toFixed(3), side: +(nk.x - xC).toFixed(3), out: +(bb.min.z - fz).toFixed(4), through, bone: bone.name, tris: Math.round((g.index ? g.index.count : g.attributes.position.count) / 3) } };
}
function buildPipe(G, body, byName, meshes, root, heads, jp, bones) {
  const D = G.dress, K = PIPE, side = D.pipeSide === 'R' ? 'R' : 'L', sg = side === 'R' ? -1 : 1, head = byName['head'], tail = n => jp(bones.find(b => b.name === n).tail);
  // the corner of the mouth, between the lips' corners, and the mouthpiece the stem's length inside it along the stem
  const C = tail('oris03.' + side).add(tail('oris07.' + side)).multiplyScalar(.5), clouds = wornClouds(body, meshes, root, true), R0 = PACK.rest;
  let turn = 0, pp, grp, T;
  const test = () => { root.updateMatrixWorld(true); const W = pp.probes.map(q => ({ p: q.p.clone().applyMatrix4(grp.matrixWorld), r: q.r })), bb = new THREE.Box3(); for (const q of W) bb.expandByPoint(q.p); bb.expandByScalar(.03); let n = 0, clear = 1;
    eachPoint(clouds, (x, y, z) => { if (x < bb.min.x || x > bb.max.x || y < bb.min.y || y > bb.max.y || z < bb.min.z || z > bb.max.z) return; for (const q of W) { const d = Math.hypot(x - q.p.x, y - q.p.y, z - q.p.z) - q.r; if (d < clear) clear = d; if (d < K.clr) { n++; break; } } });
    return { n, clear }; };
  for (;;) { const dir = new THREE.Vector3(sg * (.3 + turn), -.32 + turn * .4, .9).normalize();
    if (grp) { head.remove(grp); grp.traverse(m => m.geometry && m.geometry.dispose()); }
    pp = pipeParts(D, dir, side); grp = new THREE.Group(); grp.name = 'pipe'; for (const m of pp.parts) { m.castShadow = true; m.receiveShadow = true; m.userData.shield = true; grp.add(m); }
    // in the head bone's own frame, which at rest is the body's (as the eyes are set)
    grp.position.copy(C).sub(heads['head']).addScaledVector(dir, -K.inside); head.add(grp); T = test(); if (!T.n || turn >= .5) break; turn += .05; }
  let tris = 0; grp.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  // the mouthpiece inside the lips: the tip nearer the head's middle than the corner is
  const hc = heads['head'], tipIn = grp.position.clone().add(hc).distanceTo(new THREE.Vector3(hc.x, C.y, hc.z)) < C.distanceTo(new THREE.Vector3(hc.x, C.y, hc.z));
  return { mesh: grp, stats: { side, lit: D.pipeLit !== false, inside: T.n, clear: +T.clear.toFixed(4), turn: +turn.toFixed(2), tipIn, corner: C.toArray().map(v => +v.toFixed(4)), tris } };
}
// the sash belt's promises (Session 1010), read on the posed meshes round the waist's own axis, at 15 points on every triangle: in 72
// angles and 1 cm rows, nothing worn under it (the tunic, a skirt, a bodice, mail, the body) stands out past its inside, no point of
// an arm is within it, and a leather belt worn over it lies outside it
// the wheeled chair (Session 1106; L1, OG-065's Garrick, "a veteran in a wheeled chair"): an oak armchair on two big cart wheels
// beside the seat and two small wheels under its front legs, a footboard hung from its front, a handle off each back post for whoever
// pushes it. The person sits first (makePerson's seated pose) and the chair is built to them, in the root's frame: the seat under the
// lowest point of the seat and thighs, the back behind the furthest point of the back, the arms under the forearms, the footboard
// under the soles; the ground is under the footboard and both pairs of wheels stand on it. Plain wood and iron, no hand rims: it is pushed
// the seated pose (Session 1106): radians at the hip and knee, the thighs' spread, the forearms' aim (out, down, forward)
// ── seated on the place's own seat (Session 2774; Bláthnat, the Rooted One, on the elm's root: OG-054 at c, Michael's C on #1911) ──
// D.seat: the chair's legs (SEAT) with no chair built; the soles are the ground, and the seat the place must give is reported (`seat`:
// its height over the ground, its back and front) for the place's builder to set its root, stone or bench to. The hands are laid on
// the knees (`seatHands`): each upper arm swung forward until the forearm reaches 72% of the way down the thigh, the forearm aimed there,
// the palm turned down and the fingers bent a little over it, and lifted until no point of the hand is under what lies on the thigh
// (the lap's blanket, D.lap, or the thigh's own cloth). Nothing hangs from a fist, and nothing is worn that hangs to the ground (the chair's rules)
const SEAT_HAND = { along: .8, back: .085, wristUp: .015, over: .028, curl: [.24, .2, .12], gap: .006 };
function handVerts(body) {
  if (body.userData.handV) return body.userData.handV; const B = body.skeleton.bones.map(b => /^(wrist|finger|metacarpal|thumb)/.test(b.name)), I = body.geometry.attributes.skinIndex.array, W = body.geometry.attributes.skinWeight.array, out = [];
  for (const i of bodyV()) { let w = 0; for (let k = 0; k < 4; k++) if (B[I[i * 4 + k]]) w += W[i * 4 + k]; if (w > .5) out.push(i); } return (body.userData.handV = out);
}
function seatHands(body, byName, root, pose, plumb, lift = 0) {
  const Q = (ax, ay, az) => new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, ay, az, 'XYZ')), at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld), wq = b => b.getWorldQuaternion(new THREE.Quaternion());
  const setWorld = (b, R) => { b.quaternion.copy(wq(b.parent).invert().multiply(R)); root.updateMatrixWorld(true); }, X = new THREE.Vector3(1, 0, 0), R0 = PACK.rest, out = {};
  root.updateMatrixWorld(true); const PP = posedBody(body);
  for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, ua = byName['upperarm01.' + s], lb = byName['lowerarm01.' + s], tw = byName['lowerarm02.' + s];
    // the target: the thigh's top (the body's own, the cloth's allowance over it) 72% of the way from the hip's joint to the knee's
    const T = at('upperleg01.' + s).lerp(at('lowerleg01.' + s), SEAT_HAND.along); let top = -1e9;
    for (const i of bodyV()) { const ry = R0[i * 3 + 1]; if (ry > -.05 || ry < -.6 || Math.abs(R0[i * 3]) > .22) continue; if (Math.abs(PP[i * 3] - T.x) < .035 && Math.abs(PP[i * 3 + 2] - T.z) < .035) top = Math.max(top, PP[i * 3 + 1]); }
    if (top > -1e8) T.y = top + SEAT_HAND.over + (typeof lift === 'object' ? lift[s] || 0 : lift);
    // the wrist a hand's length back along the thigh from there and a little over it; the upper arm swung from where it hangs (back or
    // forward) as far as puts the wrist there, the forearm aimed at it
    const dT = at('lowerleg01.' + s).sub(at('upperleg01.' + s)).normalize(), Tw = T.clone().addScaledVector(dT, -SEAT_HAND.back).add(new THREE.Vector3(0, SEAT_HAND.wristUp, 0));
    const base = plumb.clone().multiply(Q(0, 0, -sg * pose.arm)), swing = a => { ua.quaternion.copy(base); lb.quaternion.copy(Q(pose.elbow, 0, 0)); tw.quaternion.identity(); byName['wrist.' + s].quaternion.identity(); root.updateMatrixWorld(true); setWorld(ua, new THREE.Quaternion().setFromAxisAngle(X, -a).multiply(wq(ua))); };
    let best = null; for (let a = -.6; a <= 1.2001; a += .02) { swing(a); const e = at('lowerarm01.' + s), d = Math.abs(Tw.distanceTo(e) - at('wrist.' + s).distanceTo(e)); if (!best || d < best.d) best = { a, d }; }
    swing(best.a); const e = at('lowerarm01.' + s);
    setWorld(lb, new THREE.Quaternion().setFromUnitVectors(at('wrist.' + s).sub(e).normalize(), Tw.clone().sub(e).normalize()).multiply(wq(lb)));
    // the palm down by the forearm's twist bone (the chair's turn): the knuckles' line level, the first finger's toward the body's middle
    const ax = at('wrist.' + s).sub(at('lowerarm01.' + s)).normalize(), flat = u => u.addScaledVector(ax, -u.dot(ax)).normalize(), kn = flat(at('finger2-1.' + s).sub(at('finger5-1.' + s))), tg = flat(new THREE.Vector3(-sg, 0, 0));
    setWorld(tw, new THREE.Quaternion().setFromAxisAngle(ax, Math.atan2(kn.clone().cross(tg).dot(ax), kn.dot(tg))).multiply(wq(tw)));
    // the hand laid from the wrist along the thigh to the target (the wrist bent), then the fingers a little over it
    const wb = byName['wrist.' + s], w0 = at('wrist.' + s); setWorld(wb, new THREE.Quaternion().setFromUnitVectors(at('finger3-1.' + s).sub(w0).normalize(), T.clone().sub(w0).normalize()).multiply(wq(wb)));
    const hinge = at('finger2-1.' + s).sub(at('finger5-1.' + s)).normalize().applyQuaternion(wq(byName['metacarpal2.' + s]).invert());
    for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.${s}`]; if (b) b.quaternion.setFromAxisAngle(hinge, -sg * SEAT_HAND.curl[j - 1]); }
    root.updateMatrixWorld(true); out[s] = { swing: +best.a.toFixed(2), miss: +best.d.toFixed(3), at: T.toArray().map(v => +v.toFixed(3)), f3: at('finger3-1.' + s).toArray().map(v => +v.toFixed(3)) }; }
  return (body.userData.seatArms = out);
}
// the seat's measures and the lap, then the hands onto it: each hand's points are cast straight up and down against what lies on the
// thigh; any under it lifts that hand by its depth, any gap over the gap's allowance lowers it, four times at most
function buildSeat(G, body, byName, meshes, root, pose, plumb, lapFn) {
  root.updateMatrixWorld(true); const R0 = PACK.rest, clouds = wornClouds(body, meshes, root);
  let ground = 1e9, seatY = 1e9; eachPoint(clouds, (x, y, z, i) => { ground = Math.min(ground, y); if (i >= 0 && R0[i * 3 + 1] > -.42 && R0[i * 3 + 1] < .08 && Math.abs(R0[i * 3]) < .25) seatY = Math.min(seatY, y); });
  let backZ = 1e9, pitZ = 1e9, hipX = 0; eachPoint(clouds, (x, y, z, i) => { if (i < 0 || Math.abs(R0[i * 3]) > .25) return; const ry = R0[i * 3 + 1];
    if (ry > -.42 && ry < .08 && y < seatY + .06) { backZ = Math.min(backZ, z); hipX = Math.max(hipX, Math.abs(x)); }
    if (ry > -.56 && ry < -.42 && y < seatY + .004) pitZ = Math.min(pitZ, z); });
  const lap = lapFn ? lapFn(G, body, byName, meshes, root, clouds) : null, hv = handVerts(body), rc = new THREE.Raycaster(), up = new THREE.Vector3(0, 1, 0), dn = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3();
  // what the hands lie on: the lap, or (with none) the posed thigh's cloth, which the target's allowance already clears
  const onto = lap ? [lap.mesh] : null, lift = { L: 0, R: 0 }; let hands = null;
  const measure = () => { const PP = posedBody(body), r = { L: { under: 0, depth: 0, gap: 1e9 }, R: { under: 0, depth: 0, gap: 1e9 } };
    for (const i of hv) { const s = PP[i * 3] > 0 ? 'L' : 'R'; v.set(PP[i * 3], PP[i * 3 + 1], PP[i * 3 + 2]); rc.set(v, up); rc.far = .25; const h = rc.intersectObjects(onto, false)[0];
      if (h) { r[s].under++; r[s].depth = Math.max(r[s].depth, h.distance); continue; } rc.set(v, dn); rc.far = .25; const d = rc.intersectObjects(onto, false)[0]; if (d) r[s].gap = Math.min(r[s].gap, d.distance); }
    return r; };
  for (let k = 0; k < 6 && onto; k++) { hands = measure(); let moved = false;
    for (const s of ['L', 'R']) { const h = hands[s]; if (h.under) { lift[s] += h.depth + SEAT_HAND.gap * .5; moved = true; } else if (h.gap < 1e8 && h.gap > SEAT_HAND.gap * 2) { lift[s] -= h.gap - SEAT_HAND.gap; moved = true; } }
    if (!moved) break; seatHands(body, byName, root, pose, plumb, lift); }
  if (onto) hands = measure();
  return { ground, stats: { seatH: +(seatY - ground).toFixed(3), back: +backZ.toFixed(3), front: +(pitZ - .01).toFixed(3), width: +(2 * hipX).toFixed(3), lift: { L: +lift.L.toFixed(3), R: +lift.R.toFixed(3) }, arms: body.userData.seatArms,
    hands: hands && Object.fromEntries(['L', 'R'].map(s => [s, { under: hands[s].under, gap: hands[s].gap < 1e8 ? +hands[s].gap.toFixed(4) : null }])), lap: lap && lap.stats } };
}
// the lap's blanket (D.lap, a colour; Session 2774, the prototype's `lap`): wool over the thighs and the knees, falling to the ankles. It
// is laid over what is worn there, not a fixed profile: down the thighs, round the knees and down the shins (the joints' line), each
// row's points are pushed out from that line to the furthest of what is worn under them (the arms left out) within 4.5 cm across and
// 3 cm along, and a centimetre more, so it bridges the knees' gap; past the thighs its sides fall away. One sheet, both faces drawn,
// carried by the root bone (the pelvis), as the chair's seat is under it
const LAP_WOOL = { reach: .17, edge: .78, fall: [.15, .08], over: .01, NX: 24, sides: .13, hem: .07, win: [.045, .03], NA: 11, NK: 6, NB: 13 };
// the wool's weave: a twill in light and dark flecks, a darker band round its sides and its hem (u across, v down to the hem)
const LAP_TEX = () => PACK.lapTex || (PACK.lapTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = seeded('lapWool');
  x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 256; k += 4) { x.strokeStyle = k % 8 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.12)'; x.lineWidth = 2; x.beginPath(); x.moveTo(k - 256, 0); x.lineTo(k, 256); x.moveTo(k, 0); x.lineTo(k + 256, 256); x.stroke(); }
  for (let k = 0; k < 2500; k++) { const v = 170 + r() * 85 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1); }
  x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(0, 238, 256, 10); x.fillRect(5, 0, 6, 232); x.fillRect(245, 0, 6, 232); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, 230, 256, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
function buildLap(G, body, byName, meshes, root, clouds) {
  const D = G.dress, R0 = PACK.rest, C = LAP_WOOL; root.updateMatrixWorld(true);
  const at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld), mid = a => at(a + '.L').add(at(a + '.R')).multiplyScalar(.5);
  const hL = at('upperleg01.L'), hR = at('upperleg01.R'), H = mid('upperleg01'), Kn = mid('lowerleg01'), F = mid('foot'), cx = H.x, half = Math.abs(hL.x - hR.x) / 2 + C.sides;
  const hand = new Set(handVerts(body)), pts = []; eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && (Math.abs(R0[i * 3]) > .24 || R0[i * 3 + 1] > -.02 || hand.has(i))) return; if (y < F.y - .05 || y > H.y + C.reach || Math.abs(x - cx) > half + .06) return; pts.push(x, y, z); });
  // the stations along the line: thigh, the knee's turn, shin; each a base (y, z), its tangent and its outward normal
  const yz = v => new THREE.Vector2(v.y, v.z), tA = yz(Kn).sub(yz(H)), LA = tA.length(); tA.normalize(); const nA = new THREE.Vector2(tA.y, -tA.x);
  const F2 = new THREE.Vector2(F.y + C.hem, 0); const tB = new THREE.Vector2(-1, (F.z - Kn.z) / Math.max(.05, Kn.y - F.y)).normalize(), nB = new THREE.Vector2(tB.y, -tB.x), LB = (Kn.y - F2.x) / -tB.x;
  const S = []; for (let j = 0; j < C.NA; j++) S.push({ b: yz(H).addScaledVector(tA, LA * (.02 + .98 * j / C.NA)), n: nA.clone(), t: tA.clone(), part: 'thigh' });
  const a0 = Math.atan2(nA.y, nA.x), a1raw = Math.atan2(nB.y, nB.x); let a1 = a1raw; while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - a0 < -Math.PI) a1 += 2 * Math.PI;
  for (let j = 0; j <= C.NK; j++) { const a = a0 + (a1 - a0) * j / C.NK, n = new THREE.Vector2(Math.cos(a), Math.sin(a)); S.push({ b: yz(Kn), n, t: new THREE.Vector2(-n.y, n.x), part: 'knee' }); }
  for (let j = 1; j <= C.NB; j++) S.push({ b: yz(Kn).addScaledVector(tB, LB * j / C.NB), n: nB.clone(), t: tB.clone(), part: 'shin' });
  const NS = S.length, NX = C.NX, colX = c => cx - half + 2 * half * c / NX, d = Array.from({ length: NS }, () => new Float32Array(NX + 1).fill(-1e9));
  for (let k = 0; k < pts.length; k += 3) { const x = pts[k], py = pts[k + 1], pz = pts[k + 2], c0 = Math.max(0, Math.ceil((x - C.win[0] - cx + half) / (2 * half) * NX)), c1 = Math.min(NX, Math.floor((x + C.win[0] - cx + half) / (2 * half) * NX));
    for (let j = 0; j < NS; j++) { const s = S[j], ry = py - s.b.x, rz = pz - s.b.y, along = ry * s.t.x + rz * s.t.y; if (Math.abs(along) > C.win[1]) continue; const o = ry * s.n.x + rz * s.n.y; if (o > C.reach || s.part === 'knee' && o < 0) continue;
      for (let c = c0; c <= c1; c++) if (o > d[j][c]) d[j][c] = o; } }
  // rows with nothing under them at their ends take their nearest; a row with nothing takes the last; then smoothed, never inward
  for (let j = 0; j < NS; j++) { const r = d[j]; let any = false; for (let c = 0; c <= NX; c++) if (r[c] > -1e8) any = true; if (!any) { r.set(j ? d[j - 1] : new Float32Array(NX + 1).fill(.08)); continue; }
    for (let c = 0; c <= NX; c++) if (r[c] < -1e8) { let best = 1e9, v = 0; for (let e = 0; e <= NX; e++) if (r[e] > -1e8 && Math.abs(e - c) < best) { best = Math.abs(e - c); v = r[e]; } r[c] = v; }
    // drawn taut across: the row's upper hull, so it spans the knees' and the shins' gap instead of dipping into it
    const hull = []; for (let c = 0; c <= NX; c++) { while (hull.length > 1) { const [a, b2] = hull.slice(-2); if ((r[b2] - r[a]) * (c - a) <= (r[c] - r[a]) * (b2 - a)) hull.pop(); else break; } hull.push(c); }
    for (let h = 0; h < hull.length - 1; h++) { const a = hull[h], b2 = hull[h + 1]; for (let c = a + 1; c < b2; c++) r[c] = r[a] + (r[b2] - r[a]) * (c - a) / (b2 - a); } }
  for (let c = 0; c <= NX; c++) for (let pass = 0; pass < 2; pass++) for (let j = 1; j < NS - 1; j++) d[j][c] = Math.max(d[j][c], (d[j - 1][c] + d[j + 1][c]) / 2);
  const pos = [], uv = [], col = [], idx = [], wool = sRGB(...D.lap), rnd = seeded((G.seed ?? 'person') + '|lap');
  for (let j = 0; j < NS; j++) { const s = S[j], tt = j / (NS - 1); for (let c = 0; c <= NX; c++) { const u = (c / NX) * 2 - 1, x = colX(c), au = Math.abs(u), k = au > C.edge ? (au - C.edge) / (1 - C.edge) : 0;
      // its sides fall away past the thighs; its folds run down the shins; a little uneven at the hem
      const fold = s.part === 'shin' ? .007 * (Math.cos(u * Math.PI * 3.5 + j * .15) * .5 + .5) * Math.min(1, (j - C.NA - C.NK) / 4) : 0, o = d[j][c] + C.over + fold;
      let y = s.b.x + s.n.x * o, z = s.b.y + s.n.y * o; if (s.part !== 'shin') y -= k ** 1.5 * C.fall[0]; else z -= k ** 1.5 * C.fall[1]; if (j === NS - 1) y += .012 * Math.sin(u * 9 + 1.3);
      pos.push(x, y, z); uv.push(c / NX, tt); const sh = .94 + rnd() * .08; col.push(wool.r * sh, wool.g * sh, wool.b * sh); } }
  for (let j = 0; j < NS - 1; j++) for (let c = 0; c < NX; c++) { const a = j * (NX + 1) + c; idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: LAP_TEX(), vertexColors: true, roughness: .95, side: THREE.DoubleSide })); mesh.name = 'lap'; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.shield = true;
  root.add(mesh); mesh.updateMatrixWorld(true);
  // the promise: every point of the legs under it (inside its sides, over its hem) has the blanket outward of it along its station's normal
  const rc = new THREE.Raycaster(), P = new THREE.Vector3(), N = new THREE.Vector3(); let through = 0, tested = 0;
  for (let k = 0; k < pts.length; k += 3) { const x = pts[k], py = pts[k + 1], pz = pts[k + 2]; if (Math.abs(x - cx) > half * .75 || py < F2.x + .03) continue;
    let bj = 0, bd = 1e9; for (let j = 0; j < NS; j++) { const dd = Math.hypot(py - S[j].b.x, pz - S[j].b.y); if (S[j].part !== 'knee' && dd < bd) { const along = (py - S[j].b.x) * S[j].t.x + (pz - S[j].b.y) * S[j].t.y; if (Math.abs(along) < LA / C.NA) { bd = dd; bj = j; } } }
    if (bd > C.reach || bj < 2) continue; tested++; P.set(x, py, pz); N.set(0, S[bj].n.x, S[bj].n.y); rc.set(P, N); rc.far = .3; if (!rc.intersectObject(mesh, false).length) through++; }
  byName['root'].attach(mesh);
  return { mesh, stats: { tris: idx.length / 3, draws: 1, rows: NS, through, tested, width: +(2 * half).toFixed(3), hemY: +(F2.x).toFixed(3), bone: 'root' } };
}
const SEAT = { hip: 1.5, knee: 1.32, spread: .07, foreOut: .03, foreDown: -.02, curl: [.5, .45, .3] };
const CHAIR = { R: .31, r: .075, tyre: .016, spokes: 10, board: .028, rail: [.05, .032], post: .042, foot: .06, gap: .002 };
function buildChair(G, body, byName, meshes, root) {
  root.updateMatrixWorld(true); const D = G.dress, R0 = PACK.rest, C = CHAIR, clouds = wornClouds(body, meshes, root);
  const at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
  // the measures, off everything worn: the seat (rest y -.42 to .08 inside the arms), the back (rest y .1 to .55), the soles, the forearms
  let seatY = 1e9, hipX = 0, backZ = 1e9, kneeZ = -1e9, footY = 1e9, footZ = [1e9, -1e9], footX = 0, shinX = 0, top = -1e9, pitZ = 1e9;
  const fore = ['L', 'R'].map(s => ({ e: at('lowerarm01.' + s), w: at('wrist.' + s), y: 1e9, x: 0, n: 0, z: [1e9, -1e9] })), v = new THREE.Vector3();
  eachPoint(clouds, (x, y, z, i) => { if (i < 0) return; const rx = Math.abs(R0[i * 3]), ry = R0[i * 3 + 1]; top = Math.max(top, y);
    if (ry > -.42 && ry < .08 && rx < .3) { seatY = Math.min(seatY, y); kneeZ = Math.max(kneeZ, z); }
    if (ry > .1 && ry < .55 && rx < .25) backZ = Math.min(backZ, z);
    if (ry < -.55) shinX = Math.max(shinX, Math.abs(x));
    if (ry < -.74) { footY = Math.min(footY, y); footZ[0] = Math.min(footZ[0], z); footZ[1] = Math.max(footZ[1], z); footX = Math.max(footX, Math.abs(x)); }
    if (rx > .28 && ry < .35) for (const F of fore) { const a = F.w.clone().sub(F.e), t = v.set(x, y, z).sub(F.e).dot(a) / a.lengthSq(); if (t < -.1 || t > 1.05) continue; if (v.addScaledVector(a, -t).length() > .07) continue;
      F.y = Math.min(F.y, y); F.x += x; F.n++; F.z[0] = Math.min(F.z[0], z); F.z[1] = Math.max(F.z[1], z); } });
  // a sole built after the pose (a sandal's) is under the foot too
  eachPoint(clouds, (x, y, z, i) => { if (i < 0 && y < seatY - .2) { footY = Math.min(footY, y); footZ[0] = Math.min(footZ[0], z); footZ[1] = Math.max(footZ[1], z); footX = Math.max(footX, Math.abs(x)); } if (i < 0) return; if (R0[i * 3 + 1] > -.42 && R0[i * 3 + 1] < .08 && Math.abs(R0[i * 3]) < .3 && y < seatY + .22) hipX = Math.max(hipX, Math.abs(x));
    // the backs of the knees, which the bend draws down below the seat's line: the seat stops a centimetre short of them
    if (R0[i * 3 + 1] > -.56 && R0[i * 3 + 1] < -.42 && Math.abs(R0[i * 3]) < .3 && y < seatY + .004) pitZ = Math.min(pitZ, z); });
  for (const F of fore) F.x /= F.n || 1;
  // the hair down the back (a braid, a tail, loose hair) lies between the back and the chair's: the back stands behind it too
  const hairPts = []; for (const m of meshes) if (m.name === 'hair') { const X = posedOf(m); for (let k = 0; k < X.length; k += 3) hairPts.push(X[k], X[k + 1], X[k + 2]); }
  let hairZ = 1e9; for (let k = 0; k < hairPts.length; k += 3) if (hairPts[k + 1] > seatY && Math.abs(hairPts[k]) < hipX + .05 && hairPts[k + 2] < backZ + .06) hairZ = Math.min(hairZ, hairPts[k + 2]);
  const bodyBack = backZ; backZ = Math.min(backZ, hairZ);
  const P = C.post, ground = footY - C.gap - C.board - C.foot, sTop = seatY - C.gap, backTop = sTop + Math.max(.42, (top - sTop) * .62), railX = Math.max(Math.abs(fore[0].x), Math.abs(fore[1].x), hipX + P / 2 + .012), W = railX + P / 2;
  // and behind whatever else is worn within its height and width, the arms apart (a head-wrap's or a headscarf's knot at the nape)
  eachPoint(clouds, (x, y, z, i) => { if (y > sTop + .05 && y < backTop + .02 && Math.abs(x) < W && !(i >= 0 && Math.abs(R0[i * 3]) > .3)) backZ = Math.min(backZ, z); });
  const z0 = backZ - C.gap - C.board, zb0 = z0 - P, zF = Math.min(kneeZ - .085, pitZ - .01), railFs = { [-1]: at('finger3-1.R').z - .018, 1: at('finger3-1.L').z - .018 }, railF = Math.min(railFs[-1], railFs[1]);
  // each arm's top just under the lowest thing over it, from the back post to the knuckles (the forearm, the elbow, a sleeve)
  let railY = Math.min(fore[0].y, fore[1].y);
  eachPoint(clouds, (x, y, z) => { if (y < sTop + .08) return; for (const s of [-1, 1]) if (Math.abs(x - s * railX) < C.rail[0] / 2 + .003 && z > zb0 && z < railFs[s]) railY = Math.min(railY, y); });
  railY -= C.gap;
  const wood = new THREE.MeshStandardMaterial({ color: sRGB(...D.chair), roughness: .7 }), dark = new THREE.MeshStandardMaterial({ color: sRGB(...D.chair).multiplyScalar(.7), roughness: .75 }), iron = new THREE.MeshStandardMaterial({ color: sRGB(.16, .15, .14), metalness: .75, roughness: .45 });
  const ch = new THREE.Group(); ch.name = 'chair'; const boxes = [];
  const box = (name, x0, x1, y0, y1, zA, zB, m = wood) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, zB - zA), b = new THREE.Mesh(g, m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (zA + zB) / 2); b.name = name; ch.add(b); boxes.push({ name, lo: [x0, y0, zA], hi: [x1, y1, zB] }); return b; };
  // the seat, a board between the arms' posts; its frame under it to the posts
  box('chairSeat', -W, W, sTop - C.board, sTop, z0, zF);
  // the back: two posts behind the back's furthest point, from under the seat to the shoulder blades, and three rails between
  for (const s of [-1, 1]) box('chairPost', s * W - P / 2, s * W + P / 2, ground + C.R * .9, backTop, zb0, z0 + .002);
  for (const f of [.3, .62, .94]) box('chairBack', -W + P / 2, W - P / 2, sTop + (backTop - sTop) * f - .035, sTop + (backTop - sTop) * f + .035, zb0 + .01, z0, dark);
  // the push handles, back from the posts' tops
  for (const s of [-1, 1]) box('chairHandle', s * W - .014, s * W + .014, backTop - .06, backTop - .03, zb0 - .14, zb0, dark);
  // the arms: a rail under each forearm from the back post to the front post, which stands on the seat's front corner and goes down to its small wheel
  for (const s of [-1, 1]) { box('chairArm', s * railX - C.rail[0] / 2, s * railX + C.rail[0] / 2, railY - C.rail[1], railY, zb0, railFs[s]);
    box('chairLeg', s * W - P / 2, s * W + P / 2, ground + 2 * C.r + .01, railY - C.rail[1], railF - P / 2, railF + P / 2); }
  // the side frames under the seat, the axle's brackets and the axle
  for (const s of [-1, 1]) box('chairRail', s * W - P / 2, s * W + P / 2, sTop - C.board - .05, sTop - C.board, zb0, railF + P / 2);
  const wz = z0 + .08, wy = ground + C.R, wx = W + P / 2 + .03;
  for (const s of [-1, 1]) box('chairBracket', s * W - P / 2, s * W + P / 2, wy - .03, sTop - C.board - .05, wz - .025, wz + .025, dark);
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 2 * wx + .05, 12), iron); a.rotation.z = Math.PI / 2; a.position.set(0, wy, wz); a.name = 'chairAxle'; ch.add(a); }
  // the footboard under the soles, on two hangers from the seat's front rail
  const fx = Math.max(footX, shinX) + .015, fz0 = Math.min(footZ[0] - .02, zF - .02), fz1 = footZ[1] + .03;
  box('chairFoot', -fx - .03, fx + .03, footY - C.gap - C.board, footY - C.gap, fz0, fz1);
  for (const s of [-1, 1]) box('chairHanger', s > 0 ? fx : -fx - .03, s > 0 ? fx + .03 : -fx, footY - C.gap - C.board, sTop - C.board - .05, fz0, fz0 + .03, dark);
  // a wheel: an iron tyre on a wooden felloe, turned spokes, a hub; in the yz plane at x
  const wheel = (name, x, y, z, R, n) => { const g = new THREE.Group(); g.name = name;
    const t = new THREE.Mesh(new THREE.TorusGeometry(R - C.tyre / 2, C.tyre / 2 + .002, 8, 48), iron); t.rotation.y = Math.PI / 2; g.add(t);
    const f = new THREE.Mesh(new THREE.TorusGeometry(R - C.tyre - .016, .02, 8, 48), wood); f.rotation.y = Math.PI / 2; f.scale.set(1, 1, .9); g.add(f);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(R * .14, R * .14, .07, 16), dark); h.rotation.z = Math.PI / 2; g.add(h);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(.009, .012, R - C.tyre - .03, 8), wood); s.position.set(0, Math.cos(a) * R * .5, Math.sin(a) * R * .5); s.rotation.x = a; g.add(s); }
    g.position.set(x, y, z); ch.add(g); return g; };
  for (const s of [-1, 1]) wheel('chairWheel', s * wx, wy, wz, C.R, C.spokes);
  const casters = [-1, 1].map(s => wheel('chairCaster', s * W, ground + C.r, railF, C.r, 6));
  ch.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; } }); root.add(ch); root.updateMatrixWorld(true);
  // what is through it: every worn point inside a board by more than 3 mm, and inside a big wheel's disc
  const through = {}; let clear = 1;
  eachPoint(clouds, (x, y, z, i) => { for (const b of boxes) { const d = Math.min(x - b.lo[0], b.hi[0] - x, y - b.lo[1], b.hi[1] - y, z - b.lo[2], b.hi[2] - z); if (d > 0) clear = Math.min(clear, -d); if (d > .003) { through[b.name] = (through[b.name] || 0) + 1; if (i >= 0 && (through.at || []).length < 8) (through.at = through.at || []).push([b.name, +R0[i * 3].toFixed(3), +R0[i * 3 + 1].toFixed(3), +d.toFixed(3)]); } }
    for (const s of [-1, 1]) if (Math.abs(x - s * wx) < .02 && Math.hypot(y - wy, z - wz) < C.R) through.chairWheel = (through.chairWheel || 0) + 1; });
  for (let k = 0; k < hairPts.length; k += 3) for (const b of boxes) { const x = hairPts[k], y = hairPts[k + 1], z = hairPts[k + 2]; if (Math.min(x - b.lo[0], b.hi[0] - x, y - b.lo[1], b.hi[1] - y, z - b.lo[2], b.hi[2] - z) > .003) through.hair = (through.hair || 0) + 1; }
  let tris = 0; ch.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  return { ground, boxes, wheel: { x: wx, y: wy, z: wz, R: C.R }, stats: { seatH: +(sTop - ground).toFixed(3), railH: +(railY - ground).toFixed(3), backH: +(backTop - ground).toFixed(3), width: +(2 * (wx + .02)).toFixed(3), wheelR: C.R,
    wheelsDown: +Math.abs(wy - C.R - ground).toFixed(4), castersDown: +Math.max(...casters.map(c => Math.abs(c.position.y - C.r - ground))).toFixed(4), seatGap: +(seatY - sTop).toFixed(4), footGap: +(footY - (footY - C.gap)).toFixed(4), foreGap: fore.map(F => +(F.y - railY).toFixed(4)),
    behind: +(bodyBack - backZ).toFixed(3), railX: +railX.toFixed(3), hipX: +hipX.toFixed(3), clear: +clear.toFixed(4), through, tris } };
}
// the crossbow across the knees (Session 1116; OG-065's Garrick, whose long gun the catalogue makes a crossbow): laid flat on both
// thighs over the knees, the bolt's face up, the butt to the sitter's right and the prod out past the left wheel. It is let down
// onto what is under it until the nearest point is 2 mm off (the thighs, and only the thighs, bear it), then moved forward a
// centimetre at a time while any of it is in a board of the chair, a wheel, or a hand on the chair's arm
const LAP = { gap: .002, back: .07, prodOut: .025 };
function buildLapCrossbow(G, body, byName, meshes, root, Ch) {
  root.updateMatrixWorld(true); const D = G.dress, R0 = PACK.rest, clouds = wornClouds(body, meshes, root);
  const make = CROSSBOWS[D.crossbowMake] ? D.crossbowMake : ({ markman: 'steel', aurennais: 'horn' })[G.people] || 'wood', P = crossbowParts(D, make), K = P.K;
  const cb = new THREE.Group(); cb.name = 'crossbow'; for (const m of P.parts) { m.castShadow = m.receiveShadow = true; m.userData.shield = true; cb.add(m); }
  // the knees: the furthest forward of the seat and thighs (as the chair measures them)
  let kneeZ = -1e9; eachPoint(clouds, (x, y, z, i) => { if (i >= 0 && R0[i * 3 + 1] > -.42 && R0[i * 3 + 1] < .08 && Math.abs(R0[i * 3]) < .3) kneeZ = Math.max(kneeZ, z); });
  // its frame: the tiller across the lap (its butt toward -x, the right), the prod's span fore and aft, the bolt's face up
  cb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1)));
  const prodX = Ch.wheel.x + .02 + K.bend + LAP.prodOut, v = new THREE.Vector3(), w = new THREE.Vector3(), inv = new THREE.Matrix4();
  // the nearest worn point under it at a height, and what it is (the thigh's: rest y -.56 to .08, inside the hips)
  const near = () => { root.updateMatrixWorld(true); inv.copy(cb.matrixWorld).invert(); let d0 = 1, on = null;
    eachPoint(clouds, (x, y, z, i) => { v.set(x, y, z).applyMatrix4(inv); if (v.y < CB_FRONT - .14 || v.y > CB_BUTT + .01 || Math.abs(v.z) > K.span / 2 + .01 || v.x > .2) return; const d = crossbowDist(K, P.px, v.x, v.y, v.z);
      if (d < d0) { d0 = d; on = i >= 0 ? (R0[i * 3 + 1] > -.56 && R0[i * 3 + 1] < .08 && Math.abs(R0[i * 3]) < .3 ? 'thigh' : 'body ' + R0[i * 3].toFixed(2) + ',' + R0[i * 3 + 1].toFixed(2)) : 'worn'; } }); return { d: d0, on }; };
  // what of it is in the chair: its points inside a board (by more than a millimetre) or a big wheel's disc
  const inChair = () => { root.updateMatrixWorld(true); const hit = {}; cb.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let k = 0; k < a.count; k++) { w.fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld);
      for (const b of Ch.boxes) if (Math.min(w.x - b.lo[0], b.hi[0] - w.x, w.y - b.lo[1], b.hi[1] - w.y, w.z - b.lo[2], b.hi[2] - w.z) > -.001) hit[b.name] = (hit[b.name] || 0) + 1;
      for (const s of [-1, 1]) if (Math.abs(w.x - s * Ch.wheel.x) < .025 && Math.hypot(w.y - Ch.wheel.y, w.z - Ch.wheel.z) < Ch.wheel.R + .005) hit.chairWheel = (hit.chairWheel || 0) + 1; } }); return hit; };
  let st = null, z = kneeZ - LAP.back, hit = {};
  root.add(cb); for (let k = 0; k <= 15; k++, z += .01) {
    // let down: the highest height that is too near and the lowest that is clear, halved twenty times
    let hi = 2, lo = -1; cb.position.set(prodX + CB_PROD, hi, z); for (let j = 0; j < 20; j++) { const y = (hi + lo) / 2; cb.position.y = y; if (near().d >= LAP.gap) hi = y; else lo = y; }
    cb.position.y = hi; st = near(); hit = inChair(); if (!Object.keys(hit).length && st.on === 'thigh') break; }
  (byName.root || byName['spine05'] || root).attach(cb);
  let tris = 0; cb.traverse(m => { if (m.isMesh) tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; });
  const end = y => new THREE.Vector3(0, y, 0).applyMatrix4(cb.matrixWorld);
  return { mesh: cb, stats: { make, span: K.span, gap: +st.d.toFixed(4), on: st.on, through: hit, overKnee: +(kneeZ - z).toFixed(3), prodX: +end(CB_PROD).x.toFixed(3), buttX: +end(CB_BUTT).x.toFixed(3), wheelX: +Ch.wheel.x.toFixed(3),
    level: +Math.abs(end(CB_BUTT).y - end(CB_PROD).y).toFixed(4), parent: cb.parent.name, tris } };
}
function sashBeltStats(meshes, root) {
  const sb = meshes.find(m => m.name === 'sashBelt'); if (!sb) return null; const R0 = PACK.rest, lo = .085, hi = .225;
  const pts = (m, f) => { const P = posedOf(m), I = m.geometry.index.array, out = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (!f(a, b, c)) continue;
    for (let i = 0; i <= 4; i++) for (let j = 0; i + j <= 4; j++) { const wa = i / 4, wb = j / 4, wc = 1 - wa - wb; out.push([0, 1, 2].map(k => P[a * 3 + k] * wa + P[b * 3 + k] * wb + P[c * 3 + k] * wc)); } } return out; };
  const ry = i => R0[i * 3 + 1], rx = i => Math.abs(R0[i * 3]), within = (y0, y1) => (a, b, c) => Math.min(ry(a), ry(b), ry(c)) >= y0 && Math.max(ry(a), ry(b), ry(c)) <= y1;
  const S = pts(sb, within(lo, hi)); let cx = 0, cz = 0, y0 = 9, y1 = -9; for (const p of S) { cx += p[0]; cz += p[2]; y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } cx /= S.length; cz /= S.length;
  const NA = 72, NR = Math.ceil((y1 - y0) / .01), bin = p => { const a = Math.floor(((Math.atan2(p[0] - cx, p[2] - cz) / (2 * Math.PI)) + 1) * NA) % NA, r = Math.floor((p[1] - y0) / .01); return r < 0 || r >= NR ? -1 : r * NA + a; };
  const rad = p => Math.hypot(p[0] - cx, p[2] - cz), sR = new Float32Array(NA * NR).fill(9); for (const p of S) { const b = bin(p); if (b >= 0) sR[b] = Math.min(sR[b], rad(p)); }
  let tested = 0, out = 0, worst = -1, armTested = 0, armIn = 0, beltTested = 0, beltUnder = 0; const under = {};
  const body = meshes[0]; for (const m of meshes) { if (m !== body && !['tunic', 'skirt', 'bodice', 'waistcoat', 'mail', 'mailSkirt', 'trousers'].includes(m.name)) continue; let o = 0;
    for (const p of pts(m, (a, b, c) => within(lo + .01, hi - .01)(a, b, c) && Math.max(rx(a), rx(b), rx(c)) < .25)) { const b = bin(p); if (b < 0 || sR[b] > 8) continue; tested++; const g = rad(p) - sR[b]; worst = Math.max(worst, g); if (g > -.002) { out++; o++; } }
    under[m === body ? 'body' : m.name] = o; }
  for (const p of pts(body, (a, b, c) => Math.min(rx(a), rx(b), rx(c)) > .25)) { if (p[1] < y0 + .005 || p[1] > y1 - .005) continue; const b = bin(p); if (b < 0 || sR[b] > 8) continue; armTested++; const g = rad(p) - sR[b]; if (g < .003 && g > -.06) armIn++; }
  const belt = meshes.find(m => m.name === 'belt'); if (belt) for (const p of pts(belt, within(.14, .185))) { const b = bin(p); if (b < 0 || sR[b] > 8) continue; beltTested++; if (rad(p) < sR[b] + .001) beltUnder++; }
  let w = 0; { const c = [], P = posedOf(sb); for (const i of new Set(sb.geometry.index.array)) if (ry(i) > lo && ry(i) < hi && R0[i * 3 + 2] > .05 && rx(i) < .03) c.push(P[i * 3 + 1]); w = c.length ? Math.max(...c) - Math.min(...c) : 0; }
  let round = 0; for (let a = 0; a < NA; a++) { const r = Math.floor(NR / 2), v = sR[r * NA + a]; if (v < 8) round += v * 2 * Math.PI / NA; }
  // the sash tucked under it (Session 1019): every point of the sash within the band (5 mm in from its edges) lies inside it
  let sashTested = 0, sashOut = 0; const sh = root && root.getObjectByName('sash'); if (sh) { sh.updateMatrixWorld(true); const a = sh.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(sh.matrixWorld); const p = [v.x, v.y, v.z]; if (p[1] < y0 + .005 || p[1] > y1 - .005) continue; const b = bin(p); if (b < 0 || sR[b] > 8) continue; sashTested++; if (rad(p) > sR[b] - .001) sashOut++; } }
  return { tested, out, worst: +worst.toFixed(4), under, armTested, armIn, beltTested, beltUnder, sashTested, sashOut, width: +w.toFixed(3), round: +round.toFixed(3), rows: NR, empty: [...sR].filter(v => v > 8).length };
}
// the leg wraps' promises, on the posed body (Session 1021): no point of the trousers (or of the bare leg, without them) out through
// the wraps between their cut edges, how far the wraps stand off what is under them, and none of the wraps' lowest 2 cm out through the boot
function legWrapStats(body, meshes) {
  const R0 = PACK.rest, wr = meshes.find(m => m.name === 'legWraps'), tr = meshes.find(m => m.name === 'trousers'), bt = meshes.find(m => m.name === 'boots'), side = (i, h) => R0[i * 3] * R0[h * 3] > 0;
  const inBand = (lo, hi) => i => { const y = R0[i * 3 + 1]; return y > lo && y < hi && Math.abs(R0[i * 3]) > .06; };
  const under = tr ? [...new Set(tr.geometry.index.array)].filter(inBand(-.69, -.415)) : (PACK.body0 || (PACK.body0 = [...new Set(PACK.G['body'])])).filter(inBand(-.69, -.415));
  const t = shellThrough(tr ? posedOf(tr) : posedBody(body), under, wr, PACK.R.legWraps, 1, side), out = { under: tr ? 'trousers' : 'leg', pts: t.n, through: t.bad, gap: t.gap };
  if (bt) { const low = [...new Set(PACK.R.legWraps)].filter(inBand(-.712, -.695)), b = shellThrough(posedOf(wr), low, bt, PACK.R.boots, 1, side); out.bootPts = b.n; out.bootThrough = b.bad; }
  out.tris = wr.geometry.index.count / 3; out.turns = +((-.405 + .715) / .055).toFixed(1); return out;
}
function posedOf(m) { m.updateMatrixWorld(true); return skinnedPositions(m, m.geometry.attributes.position.count); }
// the hands against a long skirt, on the posed body (Session 887), radially: in 2 cm bands and 36 directions round the
// skirt's own middle, a hand point (rest x past .415) is inside if it is nearer that middle than the furthest of the skirt's points there
// the resting hands against the thighs (Session 2794; the concept artist's note on #2185): seen from the front, how far each hand's points
// lie inside the leg's outer edge at their own height (the body's points within 30 cm of the middle, on the hand's side, in a 2 cm band).
// 0 or less is a hand hung beside the thigh; much more is a hand laid in front of it, toward the groin
export const THIGH_HANDS = { in: .03, steps: 15 };
export function handsOnThighs(body, PP = posedBody(body)) { const R0 = PACK.rest, hands = PACK.handV || (PACK.handV = [...new Set(PACK.G['body'])].filter(i => Math.abs(R0[i * 3]) > .415)), band = y => Math.floor(y / .02), out = { L: -1, R: -1 };
  const leg = { L: new Map(), R: new Map() }; for (const i of bodyV()) { if (Math.abs(R0[i * 3]) > .3) continue; const x = PP[i * 3], s = x > 0 ? 'L' : 'R', b = band(PP[i * 3 + 1]); leg[s].set(b, Math.max(leg[s].get(b) || 0, Math.abs(x))); }
  for (const h of hands) { const x = PP[h * 3], s = R0[h * 3] > 0 ? 'L' : 'R', e = leg[s].get(band(PP[h * 3 + 1])); if (e === undefined) continue; out[s] = Math.max(out[s], e - (s === 'L' ? x : -x)); }
  return { L: +out.L.toFixed(3), R: +out.R.toFixed(3), worst: +Math.max(out.L, out.R).toFixed(3) }; }
function handsInSkirt(body, skirt, PP = posedBody(body), sv0, thin = 0) {
  const R0 = PACK.rest, SP = posedOf(skirt), sv = sv0 || PACK.skirtV || (PACK.skirtV = [...new Set(PACK.R.skirtLong)]), B = new Map(), C = new Map(), band = y => Math.floor(y / .02), dir = (dx, dz) => Math.round((Math.atan2(dx, dz) / (Math.PI * 2) + 1) * 36) % 36;
  for (const i of sv) { const b = band(SP[i * 3 + 1]); const c = C.get(b) || [0, 0, 0]; c[0] += SP[i * 3]; c[1] += SP[i * 3 + 2]; c[2]++; C.set(b, c); }
  for (const i of sv) { const b = band(SP[i * 3 + 1]), c = C.get(b), dx = SP[i * 3] - c[0] / c[2], dz = SP[i * 3 + 2] - c[1] / c[2], k = b + ':' + dir(dx, dz); B.set(k, Math.max(B.get(k) || 0, Math.hypot(dx, dz))); }
  const hands = PACK.handV || (PACK.handV = [...new Set(PACK.G['body'])].filter(i => Math.abs(R0[i * 3]) > .415));
  // a band cut across by the garment's hem holds a few of its points, whose middle is off the body's (Session 1058: 23 points at a scale cuirass's hem
  // put it 7 cm forward), so a garment cut short can ask that a band thinner than `thin` points is not read, as mailStats does
  let n = 0, bad = 0; for (const h of hands) { const b = band(PP[h * 3 + 1]), c = C.get(b); if (!c || c[2] < thin) continue; const dx = PP[h * 3] - c[0] / c[2], dz = PP[h * 3 + 2] - c[1] / c[2], R = B.get(b + ':' + dir(dx, dz)); if (!R) continue; n++; if (Math.hypot(dx, dz) < R - .003) bad++; }
  return { n, bad };
}
// points of an inner surface (PP, posed) against a garment's posed shell: for each, the nearest of the shell's points (those keep
// allows), and how far out along the shell's own normal there it stands; sign 1 counts those more than 2 mm outside (Session 887)
function shellThrough(PP, verts, m, idx, sign, keep = () => true) { const SP = posedOf(m), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(SP, 3)); pg.setIndex(m.geometry.index); pg.computeVertexNormals();
    const N = pg.attributes.normal.array, sv = [...new Set(idx)]; let bad = 0, gap = 0;
    for (const h of verts) { let bd = 1e9, bs = -1; for (const i of sv) { if (!keep(i, h)) continue; const d = (SP[i * 3] - PP[h * 3]) ** 2 + (SP[i * 3 + 1] - PP[h * 3 + 1]) ** 2 + (SP[i * 3 + 2] - PP[h * 3 + 2]) ** 2; if (d < bd) { bd = d; bs = i; } }
      const o = (PP[h * 3] - SP[bs * 3]) * N[bs * 3] + (PP[h * 3 + 1] - SP[bs * 3 + 1]) * N[bs * 3 + 1] + (PP[h * 3 + 2] - SP[bs * 3 + 2]) * N[bs * 3 + 2]; if (sign * o > .002) bad++; gap += -o; } return { n: verts.length, bad, gap: +(gap / verts.length).toFixed(4) };
}
// the mail's promises, on the posed body (Session 897): no point of the upper arm out through its sleeve, none of the tunic out
// through its body (but in the crease under the arm, where the arm's own skin folds both shells), none of the legs, the tunic's skirt or the trousers out of its skirt (radially, in 2 cm bands round its middle, as the hands are tested)
// what is drawn of it: a hand's breadth above the knee, or a scale cuirass's to the top of the thigh (Session 1058), from its cut
const mailSkirtV = (ms) => { const lo = (ms?.material.userData.cut?.[0] ?? -.27) + .01, k = 'mailSkirtV' + lo.toFixed(3); return PACK[k] || (PACK[k] = [...new Set(PACK.R.mailSkirt)].filter(i => PACK.rest[i * 3 + 1] > lo)); };
function mailStats(body, meshes) {
  const PP = posedBody(body), R0 = PACK.rest, out = {}, mail = meshes.find(m => m.name === 'mail'), ms = meshes.find(m => m.name === 'mailSkirt'), tunic = meshes.find(m => m.name === 'tunic');
  const body0 = PACK.body0 || (PACK.body0 = [...new Set(PACK.G['body'])]), side = (i, h) => R0[i * 3] * R0[h * 3] >= 0;
  const upper = body0.filter(i => { const ax = Math.abs(R0[i * 3]), y = R0[i * 3 + 1]; return ax > .2 && ax < Math.min(.29, mail.material.userData.cut[2] - .01) && y > .3 && y < .58; });
  const a = shellThrough(PP, upper, mail, PACK.R.mailTop, 1, (i, h) => side(i, h) && Math.abs(R0[i * 3]) > .17); out.armOut = a.bad; out.armPts = a.n;

  // read against what is drawn of the shell (Session 1058): a scale cuirass's sleeve is cut at |x| .25, and with the arm bent on a spear
  // the cut-away forearm part of the shell lay nearest a tunic point at the waist; and the tunic past the cut is not under it
  const cx = mail.material.userData.cut[2], tx = Math.min(.28, cx - .02), tk = 'mailTunicV' + tx.toFixed(3);
  const tv = PACK[tk] || (PACK[tk] = [...new Set(PACK.R.tunic)].filter(i => { const ax = Math.abs(R0[i * 3]), y = R0[i * 3 + 1]; return ax < tx && y > .16 && y < .56 && !(ax > .11 && y > .34); }));
  const t = shellThrough(posedOf(tunic), tv, mail, PACK.R.mailTop, 1, (i, h) => side(i, h) && Math.abs(R0[i * 3]) < cx); out.tunicOut = t.bad; out.tunicPts = t.n;
  const SP = posedOf(ms), sv = mailSkirtV(ms), lo = Math.max(-.24, ms.material.userData.cut[0] + .03), C = new Map(), B = new Map(), band = y => Math.floor(y / .02), dir = (dx, dz) => Math.round((Math.atan2(dx, dz) / (Math.PI * 2) + 1) * 36) % 36;
  for (const i of sv) { const b = band(SP[i * 3 + 1]), c = C.get(b) || [0, 0, 0]; c[0] += SP[i * 3]; c[1] += SP[i * 3 + 2]; c[2]++; C.set(b, c); }
  for (const i of sv) { const b = band(SP[i * 3 + 1]), c = C.get(b), k = b + ':' + dir(SP[i * 3] - c[0] / c[2], SP[i * 3 + 2] - c[1] / c[2]); B.set(k, Math.max(B.get(k) || 0, Math.hypot(SP[i * 3] - c[0] / c[2], SP[i * 3 + 2] - c[1] / c[2]))); }
  // a band needs 12 of the skirt's points for its middle (Session 2807; 24 before): a scale cuirass's short skirt holds 21–29 in a band,
  // so at 24 a body could pass with no point tested at all ("0 of 0")
  let n = 0, bad = 0; const test = (X, list) => { for (const h of list) { const b = band(X[h * 3 + 1]), c = C.get(b); if (!c || c[2] < 12) continue; const dx = X[h * 3] - c[0] / c[2], dz = X[h * 3 + 2] - c[1] / c[2], R = B.get(b + ':' + dir(dx, dz)); if (!R) continue; n++; if (Math.hypot(dx, dz) > R + .003) bad++; } };
  test(PP, body0.filter(i => { const y = R0[i * 3 + 1]; return Math.abs(R0[i * 3]) < .2 && y > lo && y < .05; }));
  for (const nm of ['trousers', 'skirt', 'tunic']) { const m = meshes.find(q => q.name === nm); if (!m) continue; const idx = [...new Set(m.geometry.index.array)].filter(i => { const y = R0[i * 3 + 1]; return Math.abs(R0[i * 3]) < .2 && y > lo && y < .05; }); test(posedOf(m), idx); }
  out.legsOut = bad; out.legPts = n; return out;
}
// the robe's promises, on the posed body: no point of the hands inside the skirt, no point of the forearm out through its
// sleeve, and how far the sleeve stands off the wrist at the cuff (the nearest cloth point over each, along its normal)
function robeStats(body, meshes) {
  const PP = posedBody(body), R0 = PACK.rest, out = {};
  const through = (...a) => shellThrough(PP, ...a);
  const body0 = [...new Set(PACK.G['body'])], skirt = meshes.find(m => m.name === 'skirt'), tunic = meshes.find(m => m.name === 'tunic');
  const fore = body0.filter(i => Math.abs(R0[i * 3]) > .3 && Math.abs(R0[i * 3]) < .385 && Math.abs(R0[i * 3 + 2]) < .06);
  { const H = handsInSkirt(body, skirt); out.handsInSkirt = H.bad; out.handPts = H.n; }
  const arm = (i, h) => Math.abs(R0[i * 3]) > .22 && R0[i * 3] * R0[h * 3] > 0, sl = through(fore, tunic, PACK.R.tunic, 1, arm); out.armThrough = sl.bad; out.forePts = sl.n;
  // the sleeve's width: from its cloth at the cuff (rest .385 to .4) and above the elbow (.27 to .28) to the nearest skin of that arm
  const TP = posedOf(tunic), tv = [...new Set(PACK.R.tunic)], armSkin = body0.filter(i => Math.abs(R0[i * 3]) > .22 && Math.abs(R0[i * 3]) < .4);
  const off = (lo, hi) => { let t = 0, n = 0; for (const i of tv) { const x = Math.abs(R0[i * 3]); if (x < lo || x > hi) continue; let bd = 1e9; for (const h of armSkin) if (R0[h * 3] * R0[i * 3] > 0) bd = Math.min(bd, (TP[i * 3] - PP[h * 3]) ** 2 + (TP[i * 3 + 1] - PP[h * 3 + 1]) ** 2 + (TP[i * 3 + 2] - PP[h * 3 + 2]) ** 2); t += Math.sqrt(bd); n++; } return +(t / Math.max(1, n)).toFixed(4); };
  out.cuffGap = off(.385, .4); out.upperGap = off(.27, .28);
  return out;
}
// the winter coat's promises, on the posed body (Session 1147): no point of the arm out through its sleeve (the upper arm and the
// forearm, to 2 cm short of the cuff), the coat standing out of the tunic over the whole closed body and the sleeves (the same point of
// both shells, along the tunic's normal; the crease under the arm left out, where the arm's own skin folds both), and no point of the legs,
// the trousers or the skirt under it out of its skirt (radially, in 2 cm bands round its middle, as mailStats reads the mail's); of the tunic,
// only what is drawn of it (above its cut, rest .12 over a skirt, -.02 without): the points under the cut lay 4.5 to 5.5 mm out and are never seen
function coatStats(body, meshes, hem, tunicLo) {
  const PP = posedBody(body), R0 = PACK.rest, out = {}, coat = meshes.find(m => m.name === 'coat'), cs = meshes.find(m => m.name === 'coatSkirt'), tunic = meshes.find(m => m.name === 'tunic');
  const body0 = PACK.body0 || (PACK.body0 = [...new Set(PACK.G['body'])]), side = (i, h) => R0[i * 3] * R0[h * 3] >= 0;
  const arm = body0.filter(i => { const ax = Math.abs(R0[i * 3]); return ax > .22 && ax < .385; });
  const a = shellThrough(PP, arm, coat, PACK.R.tunic, 1, (i, h) => side(i, h) && Math.abs(R0[i * 3]) > .2); out.armOut = a.bad; out.armPts = a.n;
  const CP = posedOf(coat), TP = posedOf(tunic), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(TP, 3)); g.setIndex(tunic.geometry.index); g.computeVertexNormals();
  const N = g.attributes.normal.array; let n = 0, min = 1, thin = 0;
  for (const i of PACK.coatTunicV || (PACK.coatTunicV = [...new Set(PACK.R.tunic)].filter(i => { const ax = Math.abs(R0[i * 3]), y = R0[i * 3 + 1]; return y > .2 && y < .6 && ax < .39 && !(ax > .11 && ax < .26 && y > .34 && y < .5); }))) {
    const h = (CP[i * 3] - TP[i * 3]) * N[i * 3] + (CP[i * 3 + 1] - TP[i * 3 + 1]) * N[i * 3 + 1] + (CP[i * 3 + 2] - TP[i * 3 + 2]) * N[i * 3 + 2]; n++; min = Math.min(min, h); if (h < .006) thin++; }
  out.tunicPts = n; out.tunicMin = +min.toFixed(4); out.tunicThin = thin;
  const SP = posedOf(cs), lo = hem + .03, sv = PACK['coatSkirtV' + hem.toFixed(3)] || (PACK['coatSkirtV' + hem.toFixed(3)] = [...new Set(PACK.R.skirtLong)].filter(i => PACK.rest[i * 3 + 1] > hem)), C = new Map(), B = new Map(), band = y => Math.floor(y / .02), dir = (dx, dz) => Math.round((Math.atan2(dx, dz) / (Math.PI * 2) + 1) * 36) % 36;
  for (const i of sv) { const b = band(SP[i * 3 + 1]), c = C.get(b) || [0, 0, 0]; c[0] += SP[i * 3]; c[1] += SP[i * 3 + 2]; c[2]++; C.set(b, c); }
  for (const i of sv) { const b = band(SP[i * 3 + 1]), c = C.get(b), k = b + ':' + dir(SP[i * 3] - c[0] / c[2], SP[i * 3 + 2] - c[1] / c[2]); B.set(k, Math.max(B.get(k) || 0, Math.hypot(SP[i * 3] - c[0] / c[2], SP[i * 3 + 2] - c[1] / c[2]))); }
  let ln = 0, bad = 0; const test = (X, list) => { for (const h of list) { const b = band(X[h * 3 + 1]), c = C.get(b); if (!c || c[2] < 24) continue; const dx = X[h * 3] - c[0] / c[2], dz = X[h * 3 + 2] - c[1] / c[2], R = B.get(b + ':' + dir(dx, dz)); if (!R) continue; ln++; if (Math.hypot(dx, dz) > R + .003) bad++; } };
  const inLegs = i => { const y = R0[i * 3 + 1]; return Math.abs(R0[i * 3]) < .2 && y > lo && y < .05; };
  test(PP, body0.filter(inLegs)); for (const nm of ['trousers', 'skirt', 'tunic']) { const m = meshes.find(q => q.name === nm); if (m) test(posedOf(m), [...new Set(m.geometry.index.array)].filter(i => inLegs(i) && (nm !== 'tunic' || R0[i * 3 + 1] > tunicLo))); }
  out.legsOut = bad; out.legPts = ln; out.hem = +hem.toFixed(3); return out;
}
function buildCord(G, body, meshes) {
  const D = G.dress, tunic = meshes.find(m => m.name === 'tunic'), skirt = meshes.find(m => m.name === 'skirt'), R0 = PACK.rest, r = .0065;
  const TP = posedOf(tunic), SP = posedOf(skirt), tv = [...new Set(PACK.R.tunic)], sv = [...new Set(PACK.R.skirtLong)];
  // the waist: the tunic's points at rest height .155 to .18, their middle, and the furthest out in each of 48 directions
  const ring = tv.filter(i => Math.abs(R0[i * 3 + 1] - .167) < .013 && Math.abs(R0[i * 3]) < .25); let cx = 0, cy = 0, cz = 0; for (const i of ring) { cx += TP[i * 3]; cy += TP[i * 3 + 1]; cz += TP[i * 3 + 2]; } cx /= ring.length; cy /= ring.length; cz /= ring.length;
  const NA = 48, rad = new Float32Array(NA), ys = new Float32Array(NA).fill(cy);
  // the skirt's top overlaps the tunic under the cord and stands further out in places, so its points there count too
  // and every point of the tunic within 2 cm of the cord's height, not only the band it was found by, so it rides over the belly's bulge
  const sRing = sv.filter(i => R0[i * 3 + 1] > .145 && Math.abs(SP[i * 3 + 1] - cy) < .02), tRing = tv.filter(i => R0[i * 3 + 1] > .1 && R0[i * 3 + 1] < .3 && Math.abs(R0[i * 3]) < .25 && Math.abs(TP[i * 3 + 1] - cy) < .02), pts = [...tRing.map(i => [TP, i]), ...sRing.map(i => [SP, i])];
  for (const [A, i] of pts) { const dx = A[i * 3] - cx, dz = A[i * 3 + 2] - cz, a = Math.round(((Math.atan2(dx, dz) / (Math.PI * 2)) + 1) * NA) % NA, d = Math.hypot(dx, dz); if (d > rad[a]) { rad[a] = d; if (A === TP) ys[a] = A[i * 3 + 1]; } }
  for (let a = 0; a < NA; a++) if (!rad[a]) rad[a] = Math.max(rad[(a + NA - 1) % NA], rad[(a + 1) % NA]);
  const need = Float32Array.from(rad, v => v + r + .002); let R = need.slice(), Y = ys.slice();
  for (let it = 0; it < 6; it++) { const a0 = R.slice(), y0 = Y.slice(); for (let a = 0; a < NA; a++) { const l = (a + NA - 1) % NA, q = (a + 1) % NA; R[a] = Math.max(need[a], (a0[l] + 2 * a0[a] + a0[q]) / 4); Y[a] = (y0[l] + 2 * y0[a] + y0[q]) / 4; } }
  const at = a => new THREE.Vector3(cx + Math.sin(a / NA * Math.PI * 2) * R[a], Y[a], cz + Math.cos(a / NA * Math.PI * 2) * R[a]);
  const line = []; for (let a = 0; a <= NA; a++) line.push(at(a % NA));
  // the knot, a fifth of the way round from the front toward the left hip, and the two ends down the skirt's front from it
  const kA = NA - Math.round(NA * .1), knot = at(kA), meshesOut = [], mat = lockMat(sRGB(...D.cord));
  const add = (g, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; meshesOut.push(m); };
  add(turnOut(tubeGeom(line, line.map(() => r), 8, 40)), 'cord'); meshesOut[meshesOut.length - 1].userData.axis = { line, sides: 8 };
  { const kg = new THREE.SphereGeometry(r * 1.9, 12, 8); kg.translate(knot.x, knot.y - r * .4, knot.z + r * .6); add(kg, 'cordKnot'); }
  let endClear = 1, tested = 0;
  for (const [dx, L] of [[-.011, .3], [.009, .24]]) { const pts = [], x = knot.x + dx; let z = knot.z + r;
    for (let y = knot.y - r; y > knot.y - L; y -= .01) { let zf = -9; for (const i of sv) { if (Math.abs(SP[i * 3] - x) < .02 && Math.abs(SP[i * 3 + 1] - y) < .015 && SP[i * 3 + 2] > zf) zf = SP[i * 3 + 2]; }
      for (const i of tv) { if (Math.abs(TP[i * 3] - x) < .02 && Math.abs(TP[i * 3 + 1] - y) < .015 && TP[i * 3 + 2] > zf) zf = TP[i * 3 + 2]; }
      if (zf > -8) z = Math.max(zf + r + .003, z - .004); pts.push(new THREE.Vector3(x, y, z)); }
    for (let it = 0; it < 3; it++) for (let k = 1; k < pts.length - 1; k++) pts[k].z = Math.max(pts[k].z, (pts[k - 1].z + pts[k + 1].z) / 2);
    const rr = pts.map((_, k) => k >= pts.length - 3 ? r * 1.45 : r * .85); add(turnOut(tubeGeom(pts, rr, 8, 40)), 'cordEnd'); meshesOut[meshesOut.length - 1].userData.axis = { line: pts, sides: 8 };
    // the checks' number: how far each end lies in front of the cloth behind it
    for (const q of pts) { let zf = -9; for (const i of sv) if (Math.abs(SP[i * 3] - q.x) < .008 && Math.abs(SP[i * 3 + 1] - q.y) < .008) zf = Math.max(zf, SP[i * 3 + 2]); if (zf > -8) { tested++; endClear = Math.min(endClear, q.z - zf - r); } } }
  // and how far the ring stands off the tunic under it, and how many of the tunic's waist points it holds inside
  let inside = 0; for (const [A, i] of pts) { const dx = A[i * 3] - cx, dz = A[i * 3 + 2] - cz, a = Math.round(((Math.atan2(dx, dz) / (Math.PI * 2)) + 1) * NA) % NA; if (Math.hypot(A[i * 3] - cx, A[i * 3 + 2] - cz) > R[a] - r) inside++; }
  return { meshes: meshesOut, stats: { ringPts: pts.length, inside, endClear: +endClear.toFixed(4), tested, waist: +(2 * Math.PI * R.reduce((a, b) => a + b, 0) / NA).toFixed(3) } };
}
// how far the tunic is taken in at the waist (0 to 1, by rest y): under a leather belt over 3 cm round its middle (rest .16), under a
// sash belt (Session 1010) over the band's whole width (rest .085 to .225), easing out over 3 cm past either edge
function waistIn(D, y) { return sashBeltOn(D) ? Math.exp(-((Math.max(0, Math.abs(y - .155) - .06) / .03) ** 2)) : Math.exp(-(((y - .16) / .03) ** 2)); }
// the sash belt is worn on a tunic or a skirt, never under a robe (its cord takes the waist), a tabard or an apron (which hang over it),
// nor over mail, whose skirt stands 5 cm out at the waist and is belted in leather
function shoulderWrapOn(D) { return !!(D.shoulderWrap && !D.sash && !D.cloak && !D.bib && !D.tabard && !D.mail); }
function sashBeltOn(D) { return !!(D.sashBelt && !D.robe && !D.tabard && !D.apron && !D.mail); }
// how far the sash belt stands off the tights' shell: 8 mm over the tunic as makePerson pushes it there (or 12 over the bodice, whose lower edge is inside the band),
// and never in past the leather belt's 3 cm, which clears a skirt's top
function sashBeltPush(D, x, y) { const inner = Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) * (1 - .8 * waistIn(D, y)) : 0;
  let d = (D.tunic ? .013 + inner : 0) + .008; if (D.bodice || waistcoatOn(D)) d = Math.max(d, .021 + inner + .012); return Math.max(d, .03); }
// the waistcoat (Session 1143) is a man's piece over a tunic, never with a bodice (the same shell), a robe, mail or scales, a tabard or a
// bib (which lie on the same chest); its hole in rest space: the V at the front of the neck, from the breastbone (rest y .44) widening
// 0.35 cm a centimetre up, and the armholes, curving in from the shell's 19 cm under the arm to 16 cm at the shoulder
// the waistcoat's front edge (Session 1144): the right front lapped over the left, its edge 1.2 cm to the wearer's right of the buttons'
// line and from the belt up to where it meets the V, drawn as the shadow it casts, a dark line 2 mm wide fading out over another 1.5 mm
// rolled sleeves (Session 1841, L2; OG-069's Bram, "sleeves rolled"): only over a tunic, and not under a coat or as a robe (makePerson
// drops the flag for both). Rolled above the elbow, along the upper arm (uaOf, 0 at the shoulder's joint, 1 at the elbow's, 22.8 cm in
// the rest body): the sleeve is cut at .8, the roll covers .68 to .87, 4.3 cm wide, so its lower edge lies 1.6 cm over the bare skin and
// the cut is under it. Below the elbow the bend tore the tights' shell (its points there are weighted to the upper arm) into strips
const ROLL = { cut: .8, lo: .68, hi: .87, push: .028 };
// the arm's points past the roll's cut (the upper arm and below it), for the tunic's hole: no point of the body's side is so far out
const ROLL_ARM = 'abs(vB.x) > .225 && vB.y > .1';
const rolledOn = D => !!(D && D.sleevesRolled && D.tunic && !D.robe && !coatOn(D) && !sleevelessOn(D));
// a sleeveless tunic (Session 2960; OG-054's Rooted One, whose arms are bark to the shoulder): D.sleeveless cuts the tunic at the
// waistcoat's armhole (Session 1144), 19 cm from the middle under the arm curving in to 16 cm at the shoulder's top, and the arm's own skin
// is drawn from under the cut to the hand. Only over a tunic, and not as a robe, under a coat, or with mail or scales on the same shell; it
// takes the cuffs and the rolled sleeves' place. The cut is plain arithmetic (no smoothstep), so the game's middle-level bake keeps it.
const armholeX = y => .19 - .03 * Math.min(1, Math.max(0, (y - .38) / .105));
const ARMHOLE = 'vB.y > .1 && abs(vB.x) > .19 - .03 * min(1., max(0., (vB.y - .38) / .105))';
function sleevelessOn(D) { return !!(D && D.sleeveless && D.tunic && !D.robe && !D.mail && !D.scales && !coatOn(D)); }
const ROLL_SHADE = `(.62 + .48 * sqrt(max(0., sin(3.14159 * fract(3. * clamp((${UA_T} - ${ROLL.lo.toFixed(3)}) / ${(ROLL.hi - ROLL.lo).toFixed(3)}, 0., .999))))))`;
const WAISTCOAT_EDGE = '(vB.z > .02 && vB.y < .46 ? 1. - .5 * (1. - smoothstep(.001, .0025, abs(vB.x + .012))) : 1.)';
const WAISTCOAT_HOLE = '(vB.z > .02 && vB.y > .44 && abs(vB.x) < .006 + .35 * (vB.y - .44)) || abs(vB.x) > .19 - .03 * smoothstep(.38, .485, vB.y)';
// the winter coat (Session 1147; OG-109's Gatelands winter column, "fur-lined winter coats"): the outer layer, so a coat takes the
// cloak's, the mantle's, the apron's, the sash's and the shoulder wrap's place, and covers a waistcoat, a bodice and the cuffs; never over
// a robe, mail or scales or under a tabard (which lie on the same shells), nor in a wheeled chair (its skirt hangs to the calf)
// a hood up over the head: the cloak's, or the coat's (Session 1152)
// a helm by tier in place of the kettle helm: every tier but Iron (3), whose helm the kettle is
function tierHelmOn(D) { return !!(D && D.helm && D.tier && D.tier !== 3); }
function hoodUpOn(D) { return !!(D && (D.cloak && D.hood === 'up' || coatOn(D) && D.coatHood === 'up' || cowlOn(D))); }
// a hood worn up with no coat and no hooded cloak (Session 1269, card F10: the game's light line's hood), D.cowl its colour
function cowlOn(D) { return !!(D && D.cowl && !(D.cloak && D.hood) && !coatOn(D)); }
// the circlet (Session 1206) is worn on a bare head: never under a helm, a raised hood, a head-wrap or a headscarf
function circletOn(D) { return !!(D && D.circlet && !D.helm && !hatOn(D) && !D.wrap && !hoodUpOn(D)); }
function coatOn(D) { return !!(D && D.coat && !D.robe && !D.mail && !D.scales && !D.tabard && !D.chair && !D.seat); }
// its hem, from the coat's length: .75 (the default) is mid-calf, rest y -.6; 0 is a jacket's skirt over the hips, 1 is to the ankle
const coatHem = D => -.3 - .4 * (D.coatLen ?? .75);
// its front: the right front lapped over the left, the edge 3.1 cm to the wearer's right of the middle, drawn as the shadow it casts
// (as the waistcoat's is, Session 1144); a fur trim lies along it from the hem to the collar, on the lapping front's side
const COAT_EDGE = '(vB.z > .02 ? 1. - .5 * (1. - smoothstep(.001, .0025, abs(vB.x + .031))) : 1.)';
const COAT_FUR = { body: '!((abs(vB.x) < .1 && vB.y > .57) || (vB.z > .02 && vB.x > -.031 && vB.x < .004 && (vB.y > .19 || vB.y < .135)) || ' + SLV_T + ' > .368)', skirt: (hem) => `!(vB.y < ${(hem + .045).toFixed(3)} || (vB.z > .02 && vB.x > -.031 && vB.x < .004 && vB.y < .135))` };
// an open coat (Session 1846, L2; OG-069's Corwin, "red-and-gold coat over a waistcoat"): D.coatOpen leaves the fronts apart from the
// collar to the hem, so the waistcoat, the belt and the tunic show between them. The gap is 13 cm across from the hem's top to the chest,
// widens 5 cm a decimetre up the chest to the lapels and 1.6 cm a decimetre down the skirt as it hangs. It is written in plain
// arithmetic (no smoothstep), so the game's middle-level bake (hbCutFn) drops it too. D.coatTrim edges it 1.4 cm wide: both fronts,
// the hem and the cuffs. An open coat keeps the waistcoat under it and the belt under it (makePerson), and takes no fur. Its body stands
// 2 cm over the tunic. With no belt over its waist to hide the seam, the skirt's top stands 3 mm over the body where they overlap (rest
// y .1 to .17; the tunic blouses over the hips under the belt, so the body there is 5.5 cm off the skin and the skirt's own 3.8) and
// eases back to the skirt's own over the next 12 cm down
const OPEN_W = { body: '(.065 + .25 * max(0., vB.y - .38))', skirt: '(.065 + .08 * max(0., .1 - vB.y))' };
const COAT_OPEN = { body: `(vB.z > .02 && abs(vB.x) < ${OPEN_W.body})`, skirt: `(vB.z > .02 && abs(vB.x) < ${OPEN_W.skirt})` };
const COAT_TRIM = { body: `((vB.z > .02 && abs(vB.x) < ${OPEN_W.body} + .014) || ${SLV_T} > .388)`, skirt: hem => `((vB.z > .02 && abs(vB.x) < ${OPEN_W.skirt} + .014) || vB.y < ${(hem + .014).toFixed(3)})` };
const coatOpenOn = D => coatOn(D) && !!D.coatOpen;
function waistcoatOn(D) { return !!(D.waistcoat && D.tunic && !D.bodice && !D.robe && !D.mail && !D.scales && !D.tabard && !D.bib); }
// ── the waistcoat's buttons (Session 1143): six round buttons down the closed front, from just over the belt to under the V, each the
// shell's own point nearest the middle at its height, read on the posed shell and set on it along its normal, a flattened dome
function buildButtons(G, meshes) {
  const D = G.dress, wc = meshes.find(m => m.name === 'waistcoat'), R0 = PACK.rest, BP = posedOf(wc), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(BP, 3)); pg.setIndex(wc.geometry.index); pg.computeVertexNormals();
  const N = pg.attributes.normal.array, all = [...new Set(PACK.R.bodice)], front = all.filter(i => R0[i * 3 + 2] > .03 && Math.abs(R0[i * 3]) < .03 && R0[i * 3 + 1] > .15 && R0[i * 3 + 1] < .45);
  const near = y => { let bd = 1e9, b = -1; for (const i of front) { const d = R0[i * 3] ** 2 + (R0[i * 3 + 1] - y) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
  const NB = 6, mat = lockMat(sRGB(...(D.waistcoatLeather ? [.55, .5, .42] : [.32, .24, .16]))), geo = new THREE.SphereGeometry(.0055, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), out = [];
  let gap = 0; const at = [];
  for (let k = 0; k < NB; k++) { const i = near(.175 + (.41 - .175) * k / (NB - 1)), n = new THREE.Vector3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize(), p = new THREE.Vector3(BP[i * 3], BP[i * 3 + 1], BP[i * 3 + 2]);
    const m = new THREE.Mesh(geo, mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); m.scale.set(1, .45, 1); m.position.copy(p).addScaledVector(n, .0006); m.name = 'button'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; out.push(m); at.push(p); }
  // the checks' numbers: the widest step between two buttons, and the span from the lowest to the highest
  for (let k = 1; k < at.length; k++) gap = Math.max(gap, at[k].distanceTo(at[k - 1]));
  return { meshes: out, stats: { buttons: out.length, step: +gap.toFixed(3), span: +(at[NB - 1].y - at[0].y).toFixed(3), tris: out.length * geo.index.count / 3 } };
}
// a person built in one go, or a step at a time (Session 1294): makePersonSteps is the build, with a yield between its pieces (the
// body, each garment, the hair, the brows, the beard, the hood, the pose, each thing hung on after), so the game can spread one body
// over several frames; makePersonIter hands it out, keeping its own seeded stream (RND) apart from any other build made between steps
export function makePerson(G, o = {}) { const it = makePersonSteps(G, o); for (;;) { const r = it.next(); if (r.done) return r.value; } }
export function makePersonIter(G, o = {}) { const it = makePersonSteps(G, o); let mine = null;
  return { next() { const outer = RND; if (mine) RND = mine; try { return it.next(); } finally { mine = RND; RND = outer; } } }; }
function* makePersonSteps(G, o = {}) {
  // the Cold (Session 1053; canon §3.3, "pallor deepens, eyes grey"; OG-066's eye strip, pale grey to silver and ice blue): the
  // eyes go toward an ice grey, nine tenths of the way at a Cold of 1, and the skin toward its own grey, a little cooler and
  // lighter, three fifths of the way; the genome keeps its own colours, so the Cold can rise and fall over them
  // (o.coldColours === false leaves them, for a check of the marks alone)
  const cold = Math.max(0, Math.min(1, G.marks ?? 0)); if (cold > 0 && o.coldColours !== false) { const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), L = .3 * G.skin[0] + .59 * G.skin[1] + .11 * G.skin[2];
    G = { ...G, eyes: mix(G.eyes, [.76, .8, .85], .9 * cold), skin: mix(G.skin, [L + .02, L + .03, L + .06].map(v => Math.min(1, v)), .6 * cold) }; }
  // the robe (Session 887, B2): one cloth from the shoulders to the ankles, worn as the tunic and the long skirt in the robe's
  // colour, with sleeves that widen to the cuff and a fuller hem; a rope cord takes the belt's place, nothing under it shows
  if (G.dress?.robe) { const R = G.dress; G = { ...G, dress: { ...R, tunic: R.robe, skirt: 'long', skirtColor: R.robe, trousers: null, belt: null, sashBelt: null, cuffs: null, sleevesRolled: false, cord: R.cord || [.62, .55, .42] } }; }
  // mail (Session 897) is worn over a padded coat, the tunic, and belted over: a man or woman in mail without either gets them
  // seated in a wheeled chair (Session 1106) nothing is worn or carried that hangs to the ground or is built round a standing body: no
  // cloak, tabard, sash or shoulder wrap, apron, long skirt or mail skirt's hang over the lap, nothing in the fist and no shield; a long skirt gives way to trousers
  // (a crossbow stays: it is laid across the knees, Session 1116); a knee-length tunic (Session 1164) is cut short
  // seated on what the place gives (D.seat, Session 2774: Bláthnat on the elm's root) the same: no chair is built, the place's own seat is under them
  if (G.dress?.chair || G.dress?.seat) { const C = G.dress; G = { ...G, dress: { ...C, cloak: null, hood: null, tabard: null, sash: null, shoulderWrap: null, apron: null, bib: null, shield: null, spear: null, staff: null, basket: null, lantern: null, book: null, tankard: null, hammer: null, wrapTail: null,
    ...(C.skirt === 'knee' ? { skirt: 'short' } : {}), ...(C.skirt === 'long' || C.robe ? { skirt: null, robe: null, trousers: C.trousers || C.skirtColor || C.robe || [.3, .26, .2] } : {}) } }; }
  if (G.dress?.mail && !G.dress.robe) { const M = G.dress; G = { ...G, dress: { ...M, tunic: M.tunic || [.6, .54, .42], belt: M.belt || [.24, .16, .1] } }; }
  if (coatOn(G.dress)) { const C = G.dress; G = { ...G, dress: { ...C, tunic: C.tunic || [.6, .54, .42], belt: C.belt || [.24, .16, .1], cloak: null, hood: null, mantle: null, apron: null, bib: false, sash: null, shoulderWrap: null, waistcoat: C.coatOpen ? C.waistcoat : null, coatFur: C.coatOpen ? null : C.coatFur, bodice: null, sashBelt: null, cuffs: null, cuffBand: null, sleevesRolled: false } }; }
  // the Mark's woven bands (Session 1156) run round the cuffs too: a tunic with bands and no cuffs of its own gets them in its colour
  if (G.dress?.bands && !G.dress.robe && !G.dress.cuffs && G.dress.tunic && !coatOn(G.dress)) G = { ...G, dress: { ...G.dress, cuffs: G.dress.tunic } };
  const P = morph(G), { ix } = PACK, rest0 = PACK.rest; RND = seeded(G.seed ?? 'person'); let hairStats = null, hoodStats = null, browStats = null;
  // the feet on the ground
  let minY = 1e9; for (let i = 1; i < P.length; i += 3) if (P[i] < minY) minY = P[i];
  // the skeleton, its joints read off the morphed body
  const jp = name => { const L = ix.joints[name], v = new THREE.Vector3(); for (const i of L) v.add(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); return v.divideScalar(L.length); };
  const bones = [], byName = {}, heads = {};
  for (const b of ix.bones) { const bone = new THREE.Bone(); bone.name = b.name; heads[b.name] = jp(b.head); bones.push(bone); byName[b.name] = bone;
    if (b.parent) { byName[b.parent].add(bone); bone.position.copy(heads[b.name]).sub(heads[b.parent]); } else bone.position.copy(heads[b.name]); }
  const skeleton = new THREE.Skeleton(bones), root = new THREE.Group(), meshes = [];
  const D0 = G.dress || {}, bodyIdx0 = D0.tunic ? (D0.trousers || D0.skirt === 'long' ? (D0.sandals ? PACK.R.bareFeet || (PACK.R.bareFeet = new Uint32Array([...PACK.R.bare, ...PACK.R.feet])) : PACK.R.bare) : PACK.R.bareLegs) : PACK.G.body,
    bodyIdx = sleevelessOn(D0) ? (PACK['armless' + bodyIdx0.length] || (PACK['armless' + bodyIdx0.length] = new Uint32Array([...bodyIdx0, ...PACK.R.armSkin]))) : rolledOn(D0) ? (PACK['rolled' + bodyIdx0.length] || (PACK['rolled' + bodyIdx0.length] = new Uint32Array([...bodyIdx0, ...PACK.R.foreSkin]))) : bodyIdx0, body = new THREE.SkinnedMesh(geomFor(P, bodyIdx), skinMat(sRGB(...G.skin), G.marks ?? null, G.scar || null, G.rot || 0, G.freckles || 0, G.bark || 0));
  // skin tones by region: lips and cheeks warmer, the brow a touch darker
  { const col = new Float32Array(PACK.N * 3), BS = browShape(G); for (let i = 0; i < PACK.N; i++) { const x = rest0[i * 3], y = rest0[i * 3 + 1], z = rest0[i * 3 + 2]; let r = 1, g = 1, b = 1;
      const lip = Math.exp(-((x / .022) ** 2) - ((y - .655) / .009) ** 2) * (z > .13 ? 1 : 0), cheek = Math.exp(-(((Math.abs(x) - .05) / .025) ** 2) - ((y - .69) / .02) ** 2) * (z > .07 ? 1 : 0), nose = Math.exp(-((x / .02) ** 2) - ((y - .69) / .015) ** 2) * (z > .14 ? 1 : 0);
      r += .12 * lip + .06 * cheek + .05 * nose; g -= .14 * lip + .05 * cheek + .04 * nose; b -= .1 * lip + .04 * cheek + .03 * nose;
      if (G.hairCol && z > .08 && y > .72 && y < .79) { const w = browCover(BS, x, y) * .28; r *= 1 - w; g *= 1 - w * 1.1; b *= 1 - w * 1.2; } col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b; }
    body.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  meshes.push(body);
  yield;
  const D = G.dress || {}, lozOf = at => D.bands && !D.robe && !coatOn(D) ? { loz: { g: sRGB(...D.bands), m: sRGB(...(D.bandsMotif || [.5, .14, .12])), at: [at] } } : {}, embOf = (...at) => D.gownBorder && !D.bands && (!D.robe || D.robeBorder && !D.robeStripe) && !coatOn(D) ? { emb: { m: sRGB(...D.gownBorder), at } } : {}, push = (k, idx, mat, d) => { const m = new THREE.SkinnedMesh(geomFor(P, idx, d), mat); m.name = k; meshes.push(m); return m; };
  // under a skirt (a man's tunic skirt, from rest .17 to -.2) the trousers stop 8 cm up inside its hem (Session 1010): at the seat the
  // skirt's shell lies inside the tights' and the trousers came out through it in patches; the skirt is drawn both sides, so its inside shows above them
  // over sandals (Session 1015) the trousers stop above the ankle, at rest -.665, so the straps round it show
  if (D.trousers) push('trousers', PACK.R.trousers, clothMat(sRGB(...D.trousers), 'wool', { cut: [D.sandals ? -.665 : -.78, D.skirt ? -.12 : .1] }), .008);
  if (D.sandals) { const o = { hole: SANDAL_HOLE }; push('sandals', PACK.R.feet, clothMat(sRGB(...D.sandals), 'leather', o), .0025).customDepthMaterial = cutDepth(o); }
  // leg wraps (Session 1021; OG-048's boot wraps, OG-059's laced boots and leg wraps): a wool band wound from the ankle to under the
  // knee (rest -.715 to -.405) over the trousers, 1.6 cm off the tights where the trousers are 0.8 (0.6 over a bare leg), tied at the top with two thongs
  // in the boots' leather; the boots are cut down to the ankle (rest -.69), so the wraps' lowest 2.5 cm go in under them
  const WRAPS = { lo: -.715, hi: -.405, pitch: .055, depth: 1.1 };
  if (D.legWraps) { const o = { cut: [WRAPS.lo, WRAPS.hi, 9, .001], scale: 26, wind: { ...WRAPS, tie: sRGB(...(D.boots || D.sandals || D.belt || [.3, .2, .12])) } }; push('legWraps', PACK.R.legWraps, clothMat(sRGB(...D.legWraps), 'wool', o), D.trousers ? .016 : .006).customDepthMaterial = cutDepth(o); }
  if (D.boots && !D.sandals) push('boots', PACK.R.boots, clothMat(sRGB(...D.boots), 'leather', { cut: [-2, D.legWraps ? -.69 : -.43, 9, .002] }), .02);
  // a robe's tunic ends under the cord (rest .145), so its hem does not stand out over the skirt; its sleeves widen from above the elbow to 3 cm off the arm at the cuff: a shell skinned as the arm is, so the arm
  // never comes through it, and seen from both sides, since its open cuff shows the inside
  const sleeve = x => D.robe ? .03 * Math.max(0, Math.min(1, (Math.abs(x) - .24) / .16)) ** 1.5 : 0;
  const tunicPush = (x, y) => .013 + sleeve(x) + (Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) * (1 - .8 * waistIn(D, y)) : 0);
  // the winter coat's two shells (Session 1147), defined here since the belt rides over them: see the coat, below
  const coat = coatOn(D), coatOpen = coatOpenOn(D), coatPush = (x, y) => tunicPush(x, y) + (coatOpen ? .02 : .014), cHem = coat ? coatHem(D) : 0, coatSkirtPush = (x, y) => .028 + .008 * Math.max(0, Math.min(1, (y + .05) / .15)) + .012 * Math.max(0, Math.min(1, (.14 - y) / .3)) + .025 * Math.max(0, Math.min(1, (-.1 - y) / .45)) ** 1.2;
  yield;
  if (D.tunic) push('tunic', PACK.R.tunic, clothMat(sRGB(...D.tunic), 'wool', { cut: [D.robe ? .145 : D.skirt ? .12 : -.02, .612, rolledOn(D) ? 9 : .4, .002], ...(sleevelessOn(D) ? { hole: ARMHOLE } : rolledOn(D) ? { hole: `${ROLL_ARM} && ${UA_T} > ${ROLL.cut.toFixed(3)}` } : {}), ...(D.robe ? { side: THREE.DoubleSide, inner: .55 } : {}), ...(D.dots ? { dots: sRGB(...D.dots), dotsPowder: D.dotsStyle !== 'drift' } : {}), ...lozOf(LOZ_NECK), ...embOf(EMB_NECK, EMB_SLEEVE), ...stripeOf(D, true) }), tunicPush);
  // a laced bodice over the chemise (Session 888; OG-110's green laced gown, OG-109's Gatelands bodices): 8 mm over the
  // tunic, ending under the belt (rest .14), open down the front between the eyelets, so the chemise shows in the gap; the lacing is built after the pose
  if (D.bodice) push('bodice', PACK.R.bodice, clothMat(sRGB(...D.bodice), 'wool', { cut: [.14, .62, .19, .002], hole: '(vB.z > .03 && abs(vB.x) < .0085 && vB.y > .2 && vB.y < .5) || (vB.y > .485 && (abs(vB.x) < .068 || abs(vB.x) > .148))', side: THREE.DoubleSide, inner: .5 }), (x, y) => .021 + (Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) * (1 - .8 * waistIn(D, y)) : 0));
  // a man's waistcoat (Session 1143; OG-109's Gatelands waistcoats over the tunic): the bodice's shell and push, 8 mm over the tunic
  // and ending under the belt, in wool or leather; sleeveless, its armholes curving in to 16 cm from the middle at the shoulder (the
  // bodice's straps stop at 14.8), a V at the neck down to the breastbone, closed down the front by buttons built after the pose
  if (waistcoatOn(D)) push('waistcoat', PACK.R.bodice, clothMat(sRGB(...D.waistcoat), D.waistcoatLeather ? 'leather' : 'wool', { cut: [.14, .62, .19, .002], hole: WAISTCOAT_HOLE, shade: WAISTCOAT_EDGE, side: THREE.DoubleSide, inner: .5 }), (x, y) => .021 + (Math.abs(x) < .2 ? .022 * Math.max(0, Math.min(1, (.46 - y) / .2)) * (1 - .8 * waistIn(D, y)) : 0));
  if (D.skirt) push('skirt', skirtR(D), clothMat(sRGB(...(D.skirtColor || D.tunic)), 'wool', { side: THREE.DoubleSide, cut: [SKIRT_CUT[D.skirt] ?? -.2, .17, 9, .01], ...lozOf(lozHem(D.skirt)), ...embOf(embHem(D.skirt)), ...(D.dots && (!D.skirtColor || hex(D.skirtColor) === hex(D.tunic)) ? { dots: sRGB(...D.dots), dotsPowder: D.dotsStyle !== 'drift' } : {}), ...stripeOf(D) }), (x, y) => .012 + .012 * Math.max(0, Math.min(1, (.14 - y) / .3)) + (D.robe ? .035 * Math.max(0, Math.min(1, (-.35 - y) / .45)) ** 1.2 : 0));
  // the mail hauberk (Session 897; OG-019's Iron tier, mail to the knee under a belt): its body 9 mm over the tunic, its sleeves
  // to the elbow (cut at rest |x| .3), its neck at the tunic's; its skirt off the skirt shell, 1.2 cm over a skirt's, from under the
  // belt to above the knee. Both are shells skinned as the body is, so no arm or leg comes through them; the belt rides 8 mm out on the mail
  const mail = D.mail && !D.robe;
  // a scale cuirass (Session 1058; OG-044's Compact guards) is the same two shells in bronze scales: its sleeves cut short, at
  // the middle of the upper arm (rest |x| .25), its skirt over the hips to the top of the thigh (rest y -.13); plates on their lining
  // stand thicker than rings, so its body is 3 mm further out (under a woman's bust two points of the tunic came 3 mm through at 9)
  // Its edges are bound in leather (Session 1068): the neck, the sleeves and the hem, and the hem is cut straight where the rings'
  // is ragged (o.binding === false leaves the band off and the hem straight, for a check of the band alone)
  // Plate and the muscle cuirass (Session 1260) are the scale cuirass's cut, unbound, in sheet metal (D.plate 'plate' or 'muscle', over D.mail's colour)
  yield;
  if (mail) { const pl = D.plate === 'plate' || D.plate === 'muscle' ? D.plate : null, sc = !!D.scales || !!pl, bd = sc && !pl && o.binding !== false, sg = pl === 'plate' ? sigOf(D) : {}, top = { cut: [.06, .6, sc ? .25 : .3, .003], scales: D.scales === 'wood' && !pl ? 'wood' : sc, plate: pl, ...sg, bind: bd ? [.6, .25, -9] : 0 }, skirt = { side: THREE.DoubleSide, cut: [sc ? -.13 : -.27, .17, 9, sc ? .002 : .012], scales: D.scales === 'wood' && !pl ? 'wood' : sc, plate: pl, ...sg, bind: bd ? [9, 9, -.13] : 0 };
    push('mail', PACK.R.mailTop, mailMat(sRGB(...D.mail), top), (x, y) => tunicPush(x, y) + (sc ? .012 : .009) + .012 * Math.max(0, Math.min(1, (.2 - y) / .1))).customDepthMaterial = cutDepth(top);
    push('mailSkirt', PACK.R.mailSkirt, mailMat(sRGB(...D.mail), skirt), (x, y) => .024 + .012 * Math.max(0, Math.min(1, (.14 - y) / .3)) + .03 * Math.max(0, Math.min(1, (y + .14) / .14)) + (D.skirt && D.skirt !== 'short' ? .006 : 0)).customDepthMaterial = cutDepth(skirt); }
  // the wide sash belt (Session 1010; OG-056's "wide sash belts in rust red and indigo"): a band of cloth 14 cm wide wound round
  // the waist over the tunic, which is taken in under its whole width, its folds drawn in the shader; a leather belt is worn over it
  if (sashBeltOn(D)) push('sashBelt', PACK.R.sashBelt, clothMat(sRGB(...D.sashBelt), 'wool', { cut: [.085, .225, 9, .0008], scale: 30, fold: { lo: .085, hi: .225, n: 5 } }), (x, y) => sashBeltPush(D, x, y));
  if (D.belt) push('belt', PACK.R.belt, clothMat(sRGB(...D.belt), 'leather', { cut: [.135, .19, 9, .0005] }), coat && !coatOpen ? (x, y) => coatPush(x, y) + .008 : sashBeltOn(D) ? (x, y) => sashBeltPush(D, x, y) + .007 : mail ? .038 : .03);
  // gauntlets and greaves (Session 1263, card F10; the game's hands and legs pieces, as its old kit drew them by family): D.vambrace over
  // the sleeve from below the elbow to the wrist, 1.6 cm over the tunic; D.gloves over the hand's own skin, 3.5 mm off it, from the wrist;
  // D.greaves from the ankle to under the knee, 3 cm off the leg (1 cm over a boot), and D.cuisses up the thigh to under the hips, 2 cm
  // off it. Each kind is 'sheet' (plate, with a knee cop of lames), 'mail' (rings), 'scales' (the lamellar's boards), 'wood' (the same
  // boards matte, as a wooden lamellar's; Session 2547) or 'leather';
  // the hand's kinds are 'sheet', 'mail' or 'leather'. All are shells skinned as the body is, so they move with the arm and the leg
  const armour = (col, kind, o) => kind === 'leather' ? clothMat(sRGB(...col), 'leather', o) : mailMat(sRGB(...col), { ...o, plate: kind === 'sheet' ? 'sheet' : null, scales: kind === 'wood' ? 'wood' : kind === 'scales', ...(kind === 'sheet' ? sigOf(D) : {}) });
  if (D.vambrace) { const o = { hole: `${SLV_T} < .325 || ${SLV_T} > .413` }; push('vambrace', PACK.R.vambrace, armour(D.vambrace, D.vambraceKind || 'sheet', o), coat ? (x, y) => coatPush(x, y) + .012 : (x, y) => tunicPush(x, y) + .016).customDepthMaterial = cutDepth(o); }
  if (D.gloves) { const o = { hole: `${SLV_T} < .404` }; push('gloves', PACK.R.glove, armour(D.gloves, D.glovesKind || 'leather', o), .0035).customDepthMaterial = cutDepth(o); }
  if (D.greaves) { const k = D.greavesKind || 'sheet', o = { cut: [-.72, k === 'sheet' ? -.34 : -.37, 9, .001] }; push('greaves', PACK.R.greave, armour(D.greaves, k, o), .03).customDepthMaterial = cutDepth(o);
    if (D.cuisses) { const c = { cut: [-.4, -.14, 9, .001] }; push('cuisses', PACK.R.cuisse, armour(D.greaves, k, c), .02).customDepthMaterial = cutDepth(c); } }
  yield;
  // rolled sleeves (Session 1841): the tunic cut 4.6 cm above the elbow, and the roll over its end, the sleeve's own cloth turned up three
  // times: a band 4.3 cm wide, off the arm's own skin by 2.8 cm (1.3 over the sleeve), each turn lighter on its crown and dark in the crease between; no cuffs
  if (rolledOn(D)) { const o = { hole: `${UA_T} < ${ROLL.lo.toFixed(3)} || ${UA_T} > ${ROLL.hi.toFixed(3)}`, shade: ROLL_SHADE };
    push('roll', PACK.R.roll, clothMat(sRGB(...D.tunic), 'wool', o), ROLL.push).customDepthMaterial = cutDepth(o); }
  if (D.cuffs && !rolledOn(D) && !sleevelessOn(D)) push('cuffs', PACK.R.cuffs, clothMat(sRGB(...D.cuffs), 'wool', { hole: `${SLV_T} < .371 || ${SLV_T} > .411`, ...(D.bands ? lozOf(LOZ_CUFF) : D.cuffBand ? { band: sRGB(...D.cuffBand) } : {}) }), .02);
  // the winter coat (Session 1147): its body and sleeves the tunic's shell 1.4 cm further out, to the wrist (rest |x| .405) and down under
  // the belt to rest .1, 2 cm past the tunic's own edge under it, so no tunic shows between the belt and the coat's skirt; its skirt off the skirt shell, from under the belt to its hem, 1.6 cm over a skirt's (2.4 at the waist, over the coat's own body there) and flaring to 2.5 cm more at
  // the hem, so it hangs over a man's tunic skirt, a woman's long skirt and the trousers alike; heavy wool, its inside darker; belted over
  if (coat) { const cm = { scale: 18, shade: coatOpen ? null : COAT_EDGE, side: THREE.DoubleSide, inner: .45 }, tc = coatOpen && D.coatTrim ? sRGB(...D.coatTrim) : null;
    push('coat', PACK.R.tunic, clothMat(sRGB(...D.coat), 'wool', { ...cm, cut: [.1, .618, .405, .002], ...(coatOpen ? { hole: COAT_OPEN.body } : {}), ...(tc ? { trim: { c: tc, k: COAT_TRIM.body } } : {}) }), coatPush);
    const sk = { ...cm, cut: [cHem, .17, 9, .006], ...(coatOpen ? { hole: COAT_OPEN.skirt } : {}), ...(tc ? { trim: { c: tc, k: COAT_TRIM.skirt(cHem) } } : {}) }; push('coatSkirt', PACK.R.skirtLong, clothMat(sRGB(...D.coat), 'wool', sk), coatOpen ? (x, y) => Math.max(coatSkirtPush(x, y), (coatPush(x, Math.max(y, .1)) + .003 - coatSkirtPush(x, y)) * Math.max(0, Math.min(1, (y + .02) / .12)) + coatSkirtPush(x, y)) : coatSkirtPush).customDepthMaterial = cutDepth(sk);
    // the fur (D.coatFur): seven shells 3.5 mm apart over the coat at the collar (5 cm round the neck), down the lapping front's edge (3.5 cm wide,
    // broken by the belt), round the cuffs (3.7 cm) and the hem (4.5 cm); the shells are cut from the regions they cover, so they cost little
    if (D.coatFur) { const sub = (k, idx, f) => PACK[k] || (PACK[k] = (() => { const R0 = PACK.rest, o = []; for (let t = 0; t < idx.length; t += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += R0[idx[t + j] * 3] / 3; y += R0[idx[t + j] * 3 + 1] / 3; z += R0[idx[t + j] * 3 + 2] / 3; } if (f(x, y, z)) o.push(idx[t], idx[t + 1], idx[t + 2]); } return new Uint32Array(o); })());
      const fb = sub('coatFurBody', PACK.R.tunic, (x, y, z) => (Math.abs(x) < .12 && y > .55) || (z > .01 && x > -.05 && x < .02) || slvX(x, y, z) > .345), hk = 'coatFurSkirt' + cHem.toFixed(3), fs = sub(hk, PACK.R.skirtLong, (x, y, z) => y < cHem + .07 || (z > .01 && x > -.05 && x < .02 && y < .16));
      for (let s = 0; s < 7; s++) { const lay = .002 + s * .0035;
        push('coatFur' + s, fb, shellMat(sRGB(...D.coatFur), s, 7, { sx: 260, sy: 70, solid: s === 0, cut: [.1, .63, .405, .002], hole: COAT_FUR.body }), (x, y) => coatPush(x, y) + lay);
        push('coatHem' + s, fs, shellMat(sRGB(...D.coatFur), s, 7, { sx: 260, sy: 70, solid: s === 0, cut: [cHem, .17, 9, .006], hole: COAT_FUR.skirt(cHem) }), (x, y) => coatSkirtPush(x, y) + lay); } } }
  yield;
  if (D.apron) { const lea = !!D.apronLeather, am = clothMat(sRGB(...D.apron), lea ? 'leather' : 'wool', { side: THREE.DoubleSide, cut: [lea ? -.52 : -.42, .175, .155, .004] });
    // over the belt (Session 2427): the apron is tied over it (sashBeltOn), but its top stood at the belt's own depth, the two within a
    // millimetre of each other at the hips, and the belt came through the apron's waist in a row of spikes either side of the bib. From 2 cm
    // under the belt's band up, the apron stands 5 mm further out (over a mail belt, 1.3 cm), still under the bib's 4 cm
    const aBelt = D.belt && !sashBeltOn(D) ? (mail ? .013 : .005) : 0;
    push('apron', PACK.R.apron, am, (x, y) => .03 + .012 * Math.max(0, Math.min(1, (.1 - y) / .4)) + aBelt * Math.max(0, Math.min(1, (y - .11) / .02))); if (D.bib) push('bib', PACK.R.apronBib, clothMat(sRGB(...D.apron), lea ? 'leather' : 'wool', { side: THREE.DoubleSide, cut: [.1, .46, .105, .003] }), .04); }
  // a fur mantle over the shoulders: eleven shells
  // (Session 1203: its edges cut in the shader, MANTLE_CUT, and its shadow cut near the same lines)
  yield;
  if (D.mantle) { const md = cutDepth({ cut: [(MANTLE_CUT.front + MANTLE_CUT.back) / 2, MANTLE_CUT.top, MANTLE_CUT.x, .01] });
    for (let k = 0; k < 11; k++) push('mantle' + k, PACK.R.mantle, shellMat(sRGB(...D.mantle), k, 11, { sx: 260, sy: 70, solid: k === 0, fringe: MANTLE_CUT }), mantlePush(k)).customDepthMaterial = md; }
  // hair: cards rooted on the hair shell (off the face), a layer of shell underneath so no scalp shows; brows; beard and moustache as short cards
  yield;
  if (G.hairCol) { const scalp = PACK.R.scalpRoots;
    // the short crop roots on its own region, over the ears and down the sideburns (Session 1576); hair tucked under a hood, a helm or a wrap keeps the old one
    // and so do shaved sides (Session 1582), whose stubble is the shell's own, out to that region's border
    // the styles combed back to a tie, a bun or a braid root on theirs, down over the ears and the temples (Session 1607)
    const sty = !(hoodUpOn(D) || D.helm || D.wrap || hatOn(D)) && (G.hair?.style ?? ((G.hairLen ?? .3) < .45 ? 'short' : 'loose')), crop = sty === 'short' || sty === 'shaved', low = sty && !crop, roots = crop ? PACK.R.cropRoots : low ? PACK.R.tiedRoots : scalp, rootEdge = sty === 'shaved' ? PACK.shaveEdge : crop ? PACK.cropEdge : low ? PACK.tiedEdge : PACK.scalpEdge;
    // (Session 1649, Michael's note on #272: loose hair roots on the tied styles' region too, down to the line over the ear and the temple in
    // front of it; on Session 804's region it left a bare band 3 cm deep from the temple back over the ear, where the hair falls from)
    const sm = push('scalp', sty === 'shaved' ? PACK.R.shaveRoots : roots, shellMat(sRGB(...G.hairCol).multiplyScalar(.55), 0, 3, { solid: true, hairline: true, edge: true, skin: sRGB(...G.skin), ...sty === 'shaved' ? { stub: .04 } : {}, ...low ? { temple: true } : {} }), (x, y, z, i) => { if (sty === 'shaved' && Math.abs(x) > .03) return .0015; const w = Math.max(0, Math.min(1, (z + .04) / .03)) * (1 - Math.max(0, Math.min(1, (z - .03) / .02))), k = 1 - w * (1 - Math.min(1, rootEdge[i] / .012)); return .0008 + .0017 * k * k * (3 - 2 * k); });
    if (G.bark > 0) barkSkin(sm.material, G.bark, true);
    // the temples' fade (Session 879): the shell reads its distance to the root region's border, worked out once on the rest body,
    // and at the sides comes down onto the skin toward that border (0.8 mm, from 2.5), so its faded edge is not a ledge seen side-on by the ear
    sm.geometry.setAttribute('aEdge', new THREE.BufferAttribute(rootEdge, 1));
    const headB = ix.bones.findIndex(b => b.name === 'head'), bb = new THREE.Box3(); for (const v of scalp) bb.expandByPoint(new THREE.Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); const hc = bb.getCenter(new THREE.Vector3()), hr = bb.getSize(new THREE.Vector3()).multiplyScalar(.5).addScalar(.004); hc.y -= .02; hr.y += .02;
    const tuck = hoodUpOn(D) || D.helm || D.wrap || hatOn(D) ? { ...G, hair: { style: 'short', len: Math.min(G.hair?.len ?? .3, .3) } } : G;
    // under a hood the hair is tucked in: only the scalp's shell, which shows at the hairline
    const H = buildHair(P, tuck, heads, roots, headB, RND, o.hairStats !== false); meshes.push(...H.meshes.filter(m => tuck === G || (D.helm || D.wrap || hatOn(D)) && !hoodUpOn(D) || m.name !== 'hair')); hairStats = H.stats;
    // the plait over the shoulder (Session 1448), and every braid and tail down the back (Session 1449): what lies below the neck rides the chest, not
    // the head, so a turn of the head no longer swings it across the breast or the back. Its locks, ties, brush and a tail's strands pass from the head's
    // bone to the chest's (the necklace's) between 2 cm over the neck's base and 8 cm under it
    // Loose hair too (Session 2255): on the head's bone alone, what fell down the back swung with every nod and turn of the game's driver
    // while a cloak hung still from the root, and its strands came through the sheet's back by up to 2 cm (dunmore#4:Niamh, 5,150 points)
    const looseRide = H.stats.style === 'loose';
    if (looseRide || /^(plait|braid|braids|tail|shaved)$/.test(H.stats.style)) { const chB = ix.bones.findIndex(b => b.name === 'spine03'), y0 = heads['neck01'].y + .02, y1 = heads['neck01'].y - .08;
      for (const m of H.meshes) if (looseRide ? m.name === 'hair' : /^(braid\d|tie|brush|tail)$/.test(m.name)) { const pa = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex.array, sw = m.geometry.attributes.skinWeight.array;
        for (let i = 0; i < pa.count; i++) { const k = Math.max(0, Math.min(1, (y0 - pa.getY(i)) / (y0 - y1))), w = k * k * (3 - 2 * k); si[i * 4] = headB; sw[i * 4] = 1 - w; si[i * 4 + 1] = chB; sw[i * 4 + 1] = w; } } }
    yield;
    { const B = buildBrows(P, G, headB); meshes.push(B.mesh); browStats = B.stats; }
    yield;
    // a mask to the chin (Session 2759: the brass and the construct; the gold stops under the eyes) is worn on a shaven face
    if (G.beard && !(maskOn(G.dress) && G.dress.mask !== 'gold')) { const jawB = ix.bones.findIndex(b => b.name === 'jaw');
      push('beardBase', PACK.R.beardBase, shellMat(sRGB(...G.hairCol).multiplyScalar(.6), 0, 3, { solid: true }), .0015);
      // under a tunic the throat below its collar (rest y .63) grows no beard: those hairs came out through the cloth (Session 878)
      const beardTris = D0.tunic ? (PACK.R.beardTunic || (PACK.R.beardTunic = (() => { const R = PACK.rest, B = PACK.R.beard, o = []; for (let t = 0; t < B.length; t += 3) if (Math.min(R[B[t] * 3 + 1], R[B[t + 1] * 3 + 1], R[B[t + 2] * 3 + 1]) > .638 || R[B[t] * 3 + 2] + R[B[t + 1] * 3 + 2] + R[B[t + 2] * 3 + 2] > 3 * BEARD_CHIN_Z) o.push(B[t], B[t + 1], B[t + 2]); return o; })())) : PACK.R.beard;
      // no card roots beside the ear where the built body's skin faces back, down and back, or in toward the neck (Session 1661, the tuft
      // owed by Session 1656): the crease under the lobe, the tragus's folds and the jaw's turn below them. A card rooted there had no
      // downhill to fall along, so it lay flat along the jaw and caught the light, a pale tuft under the ear. Read on this body's own
      // normals (outward from the head), since a bigger ear turns more of that skin away; the dark shell (beardBase) still covers it
      const R0 = PACK.rest, bRoots = []; { const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), c = new THREE.Vector3();
        for (let t = 0; t < beardTris.length; t += 3) { const a = beardTris[t], b = beardTris[t + 1], d = beardTris[t + 2], rx = (R0[a * 3] + R0[b * 3] + R0[d * 3]) / 3, ry = (R0[a * 3 + 1] + R0[b * 3 + 1] + R0[d * 3 + 1]) / 3;
          if (Math.abs(rx) > BEARD_TURN.x && ry > BEARD_TURN.y) { A.fromArray(P, a * 3); B.fromArray(P, b * 3); C.fromArray(P, d * 3); c.copy(A).add(B).add(C).divideScalar(3); const n = B.sub(A).cross(C.sub(A)).normalize(); if (n.dot(c.sub(hc)) < 0) n.negate();
            if (n.z < BEARD_TURN.back || (n.y < BEARD_TURN.down && n.z < 0) || n.x * Math.sign(rx) < BEARD_TURN.side) continue; }
          bRoots.push(a, b, d); } }
      const bc = hairCards(P, bRoots, { n: 520, len: .02 + .05 * G.beard, seg: 4, width: .011, lift: .15, comb: -.1, fall: 1, grav: .2, rootOff: .002, bone: jawB, color: sRGB(...G.hairCol).multiplyScalar(.92), outward: hc, hug: true, surfs: [surfaceOf(P, PACK.R.beard, hc)] }); bc.userData.roots = bRoots.length / 3; bc.userData.turned = (beardTris.length - bRoots.length) / 3;
      bc.name = 'beard'; meshes.push(bc);
      const mc = hairCards(P, PACK.R.moust, { n: 110, len: .028, seg: 3, width: .009, lift: .2, comb: -.1, fall: 1, grav: .2, rootOff: .002, bone: headB, color: sRGB(...G.hairCol).multiplyScalar(.92), outward: hc });
      mc.name = 'moust'; meshes.push(mc); } }
  yield;
  if (D.cloak && D.hood === 'up') { const H = buildHoodUp(P, G, meshes, { stats: o.hoodStats }); meshes.push(...H.meshes); hoodStats = H.stats; }
  // the coat's hood (Session 1152, OG-109's Mark: fur-lined hooded coats), the cloak's hood in the coat's wool, its hem clear of the coat's
  // shoulders and its fur collar, and with the coat's fur round the face
  else if (coatOn(D) && D.coatHood === 'up') { const H = buildHoodUp(P, { ...G, dress: { ...D, cloak: D.coat, tartan: null, tartanLine: null, burnous: false } }, meshes, { clr: D.coatFur ? .075 : .05, fur: D.coatFur, stats: o.hoodStats }); meshes.push(...H.meshes); hoodStats = H.stats; }
  // the hood alone (Session 1269): the cloak's hood in D.cowl's colour, its hem clear of what is worn on the shoulders as the coat's is
  else if (cowlOn(D)) { const H = buildHoodUp(P, { ...G, dress: { ...D, cloak: D.cowl, tartan: null, tartanLine: null, burnous: false } }, meshes, { clr: D.cloak || D.mail ? .06 : .05, stats: o.hoodStats }); meshes.push(...H.meshes); hoodStats = H.stats; }
  yield;
  root.add(bones[0]); root.updateMatrixWorld(true);
  for (const m of meshes) { root.add(m); m.updateMatrixWorld(true); m.bind(skeleton); m.castShadow = !m.noCast; m.receiveShadow = true; m.frustumCulled = false; }
  // eyes: a white ball with an iris, set in the helper's sockets, carried by the head
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8d0c4'; x.fillRect(0, 0, 128, 128);
    const gr = x.createRadialGradient(64, 64, 3, 64, 64, 15); gr.addColorStop(0, '#050403'); gr.addColorStop(.32, '#050403'); gr.addColorStop(.36, `rgb(${G.eyes.map(v => v * 255 | 0)})`); gr.addColorStop(.9, `rgb(${G.eyes.map(v => v * 150 | 0)})`); gr.addColorStop(1, '#ece6dc');
    x.fillStyle = gr; x.beginPath(); x.ellipse(64, 64, 15, 22, 0, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // under an eyepatch (Session 1079) the eye is lost, and its ball is not built
  for (const side of ['l', 'r']) { if (D.eyepatch && side === (D.eyepatchSide === 'R' ? 'r' : 'l')) continue; const L = new Set(PACK.G[`helper-${side}-eye`]), c = new THREE.Vector3(); let r = 0; for (const i of L) c.add(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); c.divideScalar(L.size); for (const i of L) r = Math.max(r, c.distanceTo(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])));
    const eg = new THREE.SphereGeometry(r * .8, 32, 24); eg.rotateY(-Math.PI / 2); const e = new THREE.Mesh(eg, new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: .08, clearcoat: 1 }));
    const head = byName['head']; head.updateWorldMatrix(true, false); e.position.copy(c).sub(heads['head']); e.position.z -= r * .12; head.add(e); }
  yield;
  let helmStats = null; if (D.helm && !tierHelmOn(D)) { const hp = []; for (const m of meshes) if (m.name === 'hair') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) hp.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); } helmStats = buildHelm(P, G, heads, byName, hp).stats; }
  // the hat (Session 2511), over the same tucked hair
  let hatStats = null; if (hatOn(D)) { const hp = []; for (const m of meshes) if (m.name === 'hair') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) hp.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); } hatStats = buildHat(P, G, heads, byName, hp).stats; }
  // the eyepatch (Session 1079), on the face under whatever is on the head; its cord over the hair
  let patchStats = null; if (D.eyepatch) patchStats = buildEyepatch(P, G, heads, byName, meshes).stats;
  // hoop earrings (Session 995), when no raised hood covers the ears
  let earStats = null; if (D.earrings && !hoodUpOn(D) && !veilOn(D)) earStats = buildEarrings(P, G, heads, byName).stats;
  // the head-wrap (Session 994), over the same tucked hair, when no helm or raised hood is on the head
  let wrapStats = null; if (D.wrap && !D.helm && !hoodUpOn(D)) { const hp = []; for (const m of meshes) if (m.name === 'hair') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) hp.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); } let bt = -9; const bm = meshes.find(m => m.name === 'brows'); if (bm) { const a = bm.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) bt = Math.max(bt, a[i]); } wrapStats = buildWrap(P, G, heads, byName, hp, bt).stats; }
  // the veil (Session 1237), the wrap's end across the face, over the tucked hair and the beard
  let veilStats = null; if (wrapStats && veilOn(D)) { const hp = []; for (const m of meshes) if (m.name === 'hair') { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) hp.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); } veilStats = buildVeil(P, G, heads, byName, meshes, hp).stats; }
  // the circlet (Session 1206), over the hair, when nothing else is on the head
  let circletStats = null; if (circletOn(D)) circletStats = buildCirclet(P, G, heads, byName, meshes).stats;
  // the face mask (Session 2759), over the face and a veil, on the head bone
  let maskStats = null; if (maskOn(D)) maskStats = buildFaceMask(P, G, heads, byName, meshes).stats;
  yield;
  // pose: arms down from the A-pose, a slight bend at the elbow, weight on one leg, the head turned a little
  const q = (ax, ay, az) => new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, ay, az, 'XYZ'));
  const pose = Object.assign({ arm: .73, elbow: .62, head: 0, hip: 0 }, G.pose || {});
  // under a stoop (Session 1082) the arms are swung back by the back's whole bow, so they hang plumb from the shoulders as before
  const plumb = q(-.24 * (pose.stoop || 0), 0, 0);
  byName['upperarm01.L'].quaternion.copy(plumb.clone().multiply(q(0, 0, -pose.arm))); byName['upperarm01.R'].quaternion.copy(plumb.clone().multiply(q(0, 0, pose.arm)));
  byName['lowerarm01.L'].quaternion.copy(q(pose.elbow, 0, 0)); byName['lowerarm01.R'].quaternion.copy(q(pose.elbow, 0, 0));
  byName['head'].quaternion.copy(q(.04, pose.head, 0)); if (byName['jaw']) byName['jaw'].quaternion.copy(q(pose.jaw ?? -.12, 0, 0)); byName['spine05'].quaternion.copy(q(0, 0, pose.hip));
  // the stoop of age (Session 1082, L1; OG-001's Edna, OG-065's Bronwen): the upper back bowed forward through its two highest
  // bones, and the neck lifted back by most of it so the face still looks ahead
  if (pose.stoop) { for (const n of ['spine02', 'spine01']) byName[n].quaternion.multiply(q(.12 * pose.stoop, 0, 0)); byName['neck01'].quaternion.multiply(q(-.18 * pose.stoop, 0, 0)); }
  for (const side of ['L', 'R']) { const sg = side === 'L' ? -1 : 1; for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.${side}`]; if (b) b.quaternion.copy(q(0, 0, sg * (.25 + .12 * j))); } }
  // the hands beside the thighs, not before them (Session 2794; the concept artist's note on #2185): a woman's wider hips, and a heavier or
  // stronger body, put the hanging hands in front of the hip at the genome's own arm. Standing, the arms are lifted out from the side two
  // hundredths of a radian at a time until no point of either hand lies more than THIGH_HANDS.in inside the leg's outer edge, seen from the
  // front (handsOnThighs). Not seated, and not under a full cloak (built round the arms where they are, as the skirt's lift below)
  let thighs = null; if (!D.chair && !D.seat && !(D.cloak && !D.cape)) { let k = 0; for (; ; k++) { root.updateMatrixWorld(true); thighs = handsOnThighs(body); if (thighs.worst <= THIGH_HANDS.in || k >= THIGH_HANDS.steps) break; pose.arm -= .02;
      byName['upperarm01.L'].quaternion.copy(plumb.clone().multiply(q(0, 0, -pose.arm))); byName['upperarm01.R'].quaternion.copy(plumb.clone().multiply(q(0, 0, pose.arm))); }
    thighs.lift = +(k * .02).toFixed(2); thighs.arm = +pose.arm.toFixed(3); }
  // seated (Session 1106; OG-065's Garrick): the thighs swung forward to level and spread a little, the shins sloped forward to the
  // footboard, the feet level; the forearms laid forward along the chair's arms, the upper arms lifted out from the side, three
  // hundredths of a radian at a time, until each forearm lies outside the hips by the arm post's width (the chair is built to them after)
  // seated on the place's own seat (D.seat, Session 2774): the chair's legs, the hands laid on the knees (seatHands) in place of the chair's arms
  if (D.seat && !D.chair) { for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; byName['upperleg01.' + s].quaternion.copy(q(-SEAT.hip, 0, sg * SEAT.spread)); byName['lowerleg01.' + s].quaternion.copy(q(SEAT.knee, 0, 0)); byName['foot.' + s].quaternion.copy(q(SEAT.hip - SEAT.knee, 0, 0)); }
    root.updateMatrixWorld(true); seatHands(body, byName, root, pose, plumb, 0); }
  let seatArms = 0; if (D.chair) { const at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld);
    for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; byName['upperleg01.' + s].quaternion.copy(q(-SEAT.hip, 0, sg * SEAT.spread)); byName['lowerleg01.' + s].quaternion.copy(q(SEAT.knee, 0, 0)); byName['foot.' + s].quaternion.copy(q(SEAT.hip - SEAT.knee, 0, 0)); }
    const fore = () => { for (const s of ['L', 'R']) { const lb = byName['lowerarm01.' + s], sg = s === 'L' ? 1 : -1; root.updateMatrixWorld(true); lb.quaternion.copy(q(pose.elbow, 0, 0)); root.updateMatrixWorld(true);
      const wq = lb.getWorldQuaternion(new THREE.Quaternion()), Q = new THREE.Quaternion().setFromUnitVectors(at('wrist.' + s).sub(at('lowerarm01.' + s)).normalize(), new THREE.Vector3(sg * SEAT.foreOut, SEAT.foreDown, 1).normalize()).multiply(wq);
      lb.quaternion.copy(lb.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q)); root.updateMatrixWorld(true);
      // the palm turned down onto the arm's end by the forearm's twist bone: the knuckles' line level, the first finger's toward the body's middle
      const tw = byName['lowerarm02.' + s], ax = at('wrist.' + s).sub(at('lowerarm01.' + s)).normalize(), flat = u => u.addScaledVector(ax, -u.dot(ax)).normalize(), kn = flat(at('finger2-1.' + s).sub(at('finger5-1.' + s))), tg = flat(new THREE.Vector3(-sg, 0, 0));
      const tq = tw.getWorldQuaternion(new THREE.Quaternion()), R = new THREE.Quaternion().setFromAxisAngle(ax, Math.atan2(kn.clone().cross(tg).dot(ax), kn.dot(tg)));
      tw.quaternion.copy(tw.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(R.multiply(tq))); root.updateMatrixWorld(true);
      // the fingers bent over the arm's front end, about the knuckles' line
      const hinge = at('finger2-1.' + s).sub(at('finger5-1.' + s)).normalize().applyQuaternion(byName['metacarpal2.' + s].getWorldQuaternion(new THREE.Quaternion()).invert());
      for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.${s}`]; if (b) b.quaternion.setFromAxisAngle(hinge, -sg * SEAT.curl[j - 1]); } } root.updateMatrixWorld(true); };
    for (let k = 0; k <= 15; k++) { fore(); const PP = posedBody(body); let hx = 0; for (const i of bodyV()) { const rx = Math.abs(PACK.rest[i * 3]), ry = PACK.rest[i * 3 + 1]; if (ry > -.42 && ry < .08 && rx < .3) hx = Math.max(hx, Math.abs(PP[i * 3])); }
      const wx = Math.min(Math.abs(at('wrist.L').x), Math.abs(at('wrist.R').x), Math.abs(at('lowerarm01.L').x), Math.abs(at('lowerarm01.R').x)); if (wx > hx + .045 || k === 15) break; seatArms += .03;
      byName['upperarm01.L'].quaternion.copy(plumb.clone().multiply(q(0, 0, -(pose.arm - seatArms)))); byName['upperarm01.R'].quaternion.copy(plumb.clone().multiply(q(0, 0, pose.arm - seatArms))); } }
  // a long skirt (and so a robe) stands out at the thigh, where the hands hang: the arms are lifted out from the side, three
  // hundredths of a radian at a time, until no point of either hand is inside it (Session 887; the genome's pose is unchanged)
  // Not under a full cloak: it hangs over the hands and is built round the arms where they are, so lifting them only lumps it
  // A mail skirt stands out further still, and is lifted clear of the same way (Session 897)
  // A short skirt too (Session 1011): the hands hang beside its lower half, and fingertips showed through its front at the thigh
  yield;
  let lift = 0, skirtHands = null; const skM = !D.chair && !D.seat && !(D.cloak && !D.cape) && (meshes.find(m => m.name === 'coatSkirt') || meshes.find(m => m.name === 'mailSkirt') || D.skirt && meshes.find(m => m.name === 'skirt'));
  const skV = skM && skM.name === 'mailSkirt' ? mailSkirtV(skM) : skM && skM.name === 'skirt' && D.skirt === 'short' ? PACK.skirtShortV || (PACK.skirtShortV = [...new Set(PACK.R.skirtShort)].filter(i => PACK.rest[i * 3 + 1] > -.2)) : skM && skM.name === 'skirt' && D.skirt === 'knee' ? PACK.skirtKneeV || (PACK.skirtKneeV = [...new Set(PACK.R.skirtLong)].filter(i => PACK.rest[i * 3 + 1] > SKIRT_CUT.knee)) : undefined;
  // a winter coat's skirt (Session 1147) stands 1.6 to 2.4 cm over a long skirt, so its hands may lift two steps further (to .36; a woman's needed .33)
  const kMax = skM && skM.name === 'coatSkirt' ? 12 : 10;
  if (skM) for (let k = 0; k <= kMax; k++) { root.updateMatrixWorld(true); skirtHands = handsInSkirt(body, skM, undefined, skV, skM.name === 'mailSkirt' && (D.scales || D.plate) ? 24 : 0); if (!skirtHands.bad || k === kMax) break; lift += .03;
    byName['upperarm01.L'].quaternion.copy(plumb.clone().multiply(q(0, 0, -(pose.arm - lift)))); byName['upperarm01.R'].quaternion.copy(plumb.clone().multiply(q(0, 0, pose.arm - lift))); }
  if (skirtHands) skirtHands.lift = +lift.toFixed(2);
  // a spear in the right fist (Sessions 907, 909 and 910), after the arms are lifted clear of a long skirt: the forearm turned to point forward and a little down, then rolled about
  // itself so the knuckles stand one over another (the first finger's on top) and the shaft can run up and down through the fist;
  // the shaft is laid in the palm and the four fingers close on it (fistGrip). (The elbow's own x is not its hinge: 1.45 rad
  // about it swung the forearm round a cone, backward)
  yield;
  let spearGrip = null, wristFix = 0; const swordRest = swordOn(D) && !D.spear && !(D.crossbow && !D.chair) && !D.staff && !tankardOn(D) && !hammerOn(D); if (D.spear || D.crossbow && !D.chair || D.staff || tankardOn(D) || hammerOn(D) || swordOn(D)) { const lb = byName['lowerarm01.R'], at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld), wq = () => lb.getWorldQuaternion(new THREE.Quaternion());
    const setWorld = Q => lb.quaternion.copy(lb.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q)); root.updateMatrixWorld(true);
    setWorld(new THREE.Quaternion().setFromUnitVectors(at('wrist.R').sub(at('lowerarm01.R')).normalize(), (D.staff && !D.spear && !D.crossbow ? STAFF_ARM : swordRest ? SWORD_REST.ARM : !D.spear && !(D.crossbow && !D.chair) ? TANKARD.ARM : new THREE.Vector3(-.12, -.2, 1)).clone().normalize()).multiply(wq())); root.updateMatrixWorld(true);
    const ax = at('wrist.R').sub(at('lowerarm01.R')).normalize(), flat = v => v.addScaledVector(ax, -v.dot(ax)).normalize(), kn = flat(at('finger2-1.R').sub(at('finger5-1.R'))), up = flat(swordRest ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
    setWorld(new THREE.Quaternion().setFromAxisAngle(ax, Math.atan2(kn.clone().cross(up).dot(ax), kn.dot(up))).multiply(wq())); root.updateMatrixWorld(true);
    // what the roll leaves, the wrist takes: the hand turned so it runs on level from the forearm and its knuckles stand plumb
    const wr = byName['wrist.R'], frame = (L, K) => { K = K.clone().normalize(); L = L.clone().addScaledVector(K, -L.dot(K)).normalize(); return new THREE.Matrix4().makeBasis(L, K, L.clone().cross(K)); };
    const mid = at('finger3-1.R').add(at('finger4-1.R')).multiplyScalar(.5), cur = frame(mid.sub(at('wrist.R')), at('finger2-1.R').sub(at('finger5-1.R'))), tgt = swordRest ? frame(ax.clone(), new THREE.Vector3(0, -Math.sin(SWORD_REST.DIP), Math.cos(SWORD_REST.DIP))) : frame(new THREE.Vector3(ax.x, 0, ax.z), new THREE.Vector3(0, 1, 0));
    const fix = new THREE.Quaternion().setFromRotationMatrix(tgt.multiply(cur.transpose())); wristFix = +(2 * Math.acos(Math.min(1, Math.abs(fix.w)))).toFixed(3);
    wr.quaternion.copy(wr.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(fix.multiply(wr.getWorldQuaternion(new THREE.Quaternion()))));
    // the fingers' hinge is the knuckles' line, not the bones' own z (36° off it in this skeleton: about z the curled fingers rose
    // up the shaft instead of closing round it). Every finger bone hangs off its metacarpal unturned, so one axis serves them all
    root.updateMatrixWorld(true); const hinge = at('finger2-1.R').sub(at('finger5-1.R')).normalize().applyQuaternion(byName['metacarpal2.R'].getWorldQuaternion(new THREE.Quaternion()).invert());
    const curl = s => { for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.R`]; if (b) b.quaternion.setFromAxisAngle(hinge, s * [1.15, 1.35, .95][j - 1]); } };
    spearGrip = fistGrip(body, byName, root, curl, hinge); }
  // a basket in the right fist (Session 1033), when it holds no spear or crossbow: the arm straight with the weight, the hand turned so
  // its fingers point down and its knuckles run level fore and aft, then the four fingers close round the handle's crown (fistGrip)
  let basketGrip = null, basketWrist = 0; if ((D.basket || D.lantern || D.book) && !D.spear && !D.crossbow && !D.staff) { const at = n => new THREE.Vector3().setFromMatrixPosition(byName[n].matrixWorld), wr = byName['wrist.R'];
    byName['lowerarm01.R'].quaternion.copy(q(.12, 0, 0)); root.updateMatrixWorld(true);
    const frame = (L, K) => { K = K.clone().normalize(); L = L.clone().addScaledVector(K, -L.dot(K)).normalize(); return new THREE.Matrix4().makeBasis(L, K, L.clone().cross(K)); };
    const mid = at('finger3-1.R').add(at('finger4-1.R')).multiplyScalar(.5), kn = at('finger2-1.R').sub(at('finger5-1.R')), cur = frame(mid.sub(at('wrist.R')), kn), tgt = frame(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, Math.sign(kn.z) || 1));
    const fix = new THREE.Quaternion().setFromRotationMatrix(tgt.multiply(cur.transpose())); basketWrist = +(2 * Math.acos(Math.min(1, Math.abs(fix.w)))).toFixed(3);
    wr.quaternion.copy(wr.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(fix.multiply(wr.getWorldQuaternion(new THREE.Quaternion()))));
    root.updateMatrixWorld(true); const hinge = at('finger2-1.R').sub(at('finger5-1.R')).normalize().applyQuaternion(byName['metacarpal2.R'].getWorldQuaternion(new THREE.Quaternion()).invert());
    const curl = s => { for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const b = byName[`finger${f}-${j}.R`]; if (b) b.quaternion.setFromAxisAngle(hinge, s * [1.15, 1.35, .95][j - 1]); } };
    basketGrip = fistGrip(body, byName, root, curl, hinge); }
  yield;
  let tabardStats = null, tabardMesh = null; if (D.tabard) { root.updateMatrixWorld(true); const T = buildTabard(G, body, byName, meshes.filter(m => /^mail(Skirt)?$/.test(m.name))); root.add(T.mesh); tabardStats = T.stats; tabardMesh = T.mesh; }
  // the sash (Session 989): the arm at its hip is lifted out from the side, three hundredths of a radian at a time, until no point of it is through the band.
  // Its knot's hanging ends (Session 996) fall over the front of the thigh, where the relaxed hand lies: then the arm is swung back
  // from the shoulder, as far again at most, until the hand hangs at the thigh's side behind them
  yield;
  let sashStats = null; if (D.sash) { const hipArm = byName[D.sashSide === 'R' ? 'upperarm01.L' : 'upperarm01.R'], sg = D.sashSide === 'R' ? 1 : -1; let T, lift = 0, swing = 0;
    const back = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())), .03);
    for (;;) { root.updateMatrixWorld(true); T = buildSash(G, body, byName); const ends = T.stats.knot ? T.stats.knot.endArm : 0;
      if (T.stats.armIn && lift < .3) { lift += .03; hipArm.quaternion.multiply(q(0, 0, sg * .03)); }
      else if (ends && swing < .3) { swing += .03; const pw = hipArm.parent.getWorldQuaternion(new THREE.Quaternion()); hipArm.quaternion.premultiply(pw).premultiply(back).premultiply(pw.invert()); }
      else break; }
    root.add(T.mesh); sashStats = { ...T.stats, armLift: +lift.toFixed(2), armSwing: +swing.toFixed(2) }; }
  // the Old Blood's shoulder wrap (Session 1048), the sash's loop built wide: never with a sash, a cloak or cape, a bib, a tabard or mail,
  // which it would lie under or through. The arm at its hip is lifted as the sash's is
  yield;
  let shoulderWrapStats = null; if (shoulderWrapOn(D)) { const hipArm = byName[D.shoulderWrapSide === 'R' ? 'upperarm01.L' : 'upperarm01.R'], sg = D.shoulderWrapSide === 'R' ? 1 : -1; let T, lift = 0;
    for (;;) { root.updateMatrixWorld(true); T = buildSash(G, body, byName, { wrap: true, meshes }); if (T.stats.armIn && lift < .3) { lift += .03; hipArm.quaternion.multiply(q(0, 0, sg * .03)); } else break; }
    root.add(T.mesh); shoulderWrapStats = { ...T.stats, armLift: +lift.toFixed(2), hairUnder: T.cutHair() }; }
  yield;
  let laceStats = null; if (D.bodice) { root.updateMatrixWorld(true); const L = buildLacing(G, meshes); for (const m of L.meshes) root.add(m); laceStats = L.stats; }
  let buttonStats = null; if (waistcoatOn(D)) { root.updateMatrixWorld(true); const B = buildButtons(G, meshes); for (const m of B.meshes) root.add(m); buttonStats = B.stats; }
  let cordStats = null; if (D.cord) { root.updateMatrixWorld(true); const C = buildCord(G, body, meshes); for (const m of C.meshes) root.add(m); cordStats = C.stats; if (D.robe && o.robeStats !== false) Object.assign(cordStats, robeStats(body, meshes)); }
  // the head-wrap's tail (Session 1018), on the back over everything there, before the necklace that lies over it; never under a cloak
  // and a headscarf's point and knot (Session 1029), the same way
  yield;
  let tailStats = null; if ((D.wrapTail || D.scarf) && wrapStats && !D.cloak) tailStats = buildWrapTail(G, body, byName, meshes, root)?.stats ?? null;
  // the coin necklace (Session 1003), over everything at the neck but a cloak, which hangs over it; none under a raised hood but a long one (Session 2981), which falls clear of its front
  yield;
  let neckStats = null; if (D.necklace && (!hoodUpOn(D) || D.necklaceDrop > 0)) { root.updateMatrixWorld(true); neckStats = buildNecklace(G, body, byName, meshes, root).stats; }
  // coins hanging from the belt (Session 1004), when nothing hangs over the belt's front (a tabard, an apron)
  let beltCoinStats = null; if (D.beltCoins && D.belt && !D.tabard && !D.apron) { root.updateMatrixWorld(true); beltCoinStats = buildBeltCoins(G, body, byName, meshes, root)?.stats ?? null; }
  // the Old Blood's amulet and charms on the belt (Session 1042), when nothing hangs over the belt's front, as for the coins
  let charmStats = null; if ((D.amulet || D.charms || D.purses) && D.belt && !D.tabard && !D.apron) { root.updateMatrixWorld(true); charmStats = buildBeltCharms(G, body, byName, meshes, root)?.stats ?? null; }
  yield;
  let sandalSt = null; if (D.sandals) { root.updateMatrixWorld(true); sandalSt = buildSoles(G, body, byName, meshes, root); }
  let sashBeltSt = null; if (sashBeltOn(D)) { root.updateMatrixWorld(true); sashBeltSt = sashBeltStats(meshes, root); }
  yield;
  let coatSt = null; if (coat && o.coatStats !== false) { root.updateMatrixWorld(true); coatSt = coatStats(body, meshes, cHem, D.skirt ? .12 : -.02); }
  let mailSt = null; if (mail && o.mailStats !== false) { root.updateMatrixWorld(true); mailSt = mailStats(body, meshes); }
  yield;
  let coatHoodSt = null; if (coat && D.coatHood === 'down') { root.updateMatrixWorld(true); const C = buildCoatHoodDown(G, body, byName, meshes); for (const m of C.meshes) root.add(m); coatHoodSt = C.stats; }
  yield;
  let cloakStats = null; if (D.cloak) { root.updateMatrixWorld(true); const C = buildCloak(G, body, byName, RND, D.cape && (hairStats && hairStats.style === 'loose' || tabardMesh) ? [...(hairStats && hairStats.style === 'loose' ? meshes : []), ...(tabardMesh ? [tabardMesh] : [])] : null, D.cape ? meshes.filter(m => m.isSkinnedMesh && m !== body && m !== tabardMesh && !CAPE_NOT_WORN.test(m.name)) : null); for (const m of C.meshes) root.add(m); cloakStats = C.stats;
    if (!D.cape && hairStats && /^(braid|braids|tail|shaved)$/.test(hairStats.style)) cloakStats.hairOver = hairOverCloak(meshes, C.meshes); }
  // the satchel (Session 2113), over everything worn, before the shield
  yield;
  let satchelStats = null; if (D.satchel) satchelStats = buildSatchel(G, body, byName, meshes, root).stats;
  // the pack on the back (Session 2217), over everything worn and the satchel's strap
  yield;
  let backpackStats = null; if (D.backpack) { root.updateMatrixWorld(true); backpackStats = buildBackpack(G, body, byName, meshes, root).stats; }
  // the round shield (Session 904), last: it is laid outside everything else, and lifts the left arm clear where it must. Under a
  // cloak, which hangs over the arm that holds it, or a shoulder cape, which stands 8 cm out over the board's top edge, it is slung on the back (Session 905)
  yield;
  let shieldStats = null; if (D.shield && !D.cloak) { const S = (D.shieldShape === 'kite' || D.shieldShape === 'hoplon' ? buildKite : buildShield)(G, body, byName, meshes, root); shieldStats = { ...S.stats, bottom: +S.low.toFixed(3) }; }
  // (a kite or a hoplon is slung too since Session 916; Sessions 911 and 913 left it off under a cloak)
  else if (D.shield) shieldStats = buildShieldBack(G, body, byName, meshes, root, heads).stats;
  yield;
  let spearStats = null; if (D.spear) spearStats = { ...buildSpear(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a crossbow in the same fist (Session 941), when it holds no spear
  let crossbowStats = null; if (D.crossbow && !D.spear && !D.chair) crossbowStats = { ...buildCrossbow(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a walking staff in the same fist (Session 1085), when it holds no spear or crossbow
  let staffStats = null; if (D.staff && !D.spear && !D.crossbow) staffStats = { ...buildStaff(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a tankard in the same fist (Session 1829), when it holds no spear, crossbow or staff (nor a basket or lantern, which take the fist first)
  let tankardStats = null; if (tankardOn(D) && !D.spear && !(D.crossbow && !D.chair) && !D.staff && spearGrip) tankardStats = { ...buildTankard(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a smith's hammer in the same fist (Session 1835), held as the tankard is, when it holds nothing else
  let hammerStats = null; if (hammerOn(D) && !D.spear && !(D.crossbow && !D.chair) && !D.staff && spearGrip) hammerStats = { ...buildHammer(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a sword in the same fist (Session 2096), held as the hammer is, when it holds nothing else
  let swordStats = null; if (swordOn(D) && !D.spear && !(D.crossbow && !D.chair) && !D.staff && spearGrip) swordStats = { ...buildSword(G, body, byName, meshes, root, spearGrip).stats, wrist: wristFix };
  // a basket in the same fist (Session 1033), when it holds no spear, crossbow or staff; last, as it is lifted clear of all the rest
  yield;
  // a lantern in the same fist (Session 1809), on the basket's grip; it takes the fist from a basket
  let basketStats = null, lanternStats = null, bookStats = null; if (basketGrip && D.lantern) lanternStats = { ...buildLantern(G, body, byName, meshes, root, basketGrip).stats, wrist: basketWrist };
  // a book in the same fist (Session 2135), on the lantern's grip, when it holds no basket or lantern
  else if (basketGrip && D.book && !D.basket) bookStats = { ...buildBook(G, body, byName, meshes, root, basketGrip).stats, wrist: basketWrist };
  else if (basketGrip) basketStats = { ...buildBasket(G, body, byName, meshes, root, basketGrip).stats, wrist: basketWrist };
  // the astrolabe on the belt at the right hip (Session 2141), after what the right fist holds, so it hangs clear of the arm and of that
  let astroStats = null; if (D.astrolabe && D.belt) { const A = buildAstrolabe(G, body, byName, meshes, root); astroStats = A && A.stats; }
  // the reliquary on the belt at the left hip (Session 2414), after what either fist holds
  let reliqStats = null; if (D.reliquary && (D.belt || D.robe || D.cord)) { const A = buildReliquary(G, body, byName, meshes, root); reliqStats = A && A.stats; }
  // the seal, the penner and the inkhorn on the belt at the front-left (Session 2202), after the astrolabe
  let sKitStats = null; if ((D.penner || D.seal) && D.belt) { const S = buildScholarKit(G, body, byName, meshes, root); sKitStats = S && S.stats; }
  // the clay pipe in the teeth (Session 1816), after everything worn, so it is turned clear of all of it; not under a helm, a raised hood or a veil
  // the glass-grinder's lenses on the brow (Session 2307), after everything worn on the head
  let lensStats = null; if (D.lenses && !D.helm && !hatOn(D) && !hoodUpOn(D) && !veilOn(D) && !(D.tier && tierHelmOn(D))) lensStats = buildLenses(G, body, byName, meshes, root)?.stats ?? null;
  // a scholar's spectacles (Session 2507), after everything worn on the head; not with the lenses or an eyepatch
  let specStats = null; if (D.specs && !D.lenses && !D.eyepatch && !D.helm && !veilOn(D) && !(D.tier && tierHelmOn(D))) specStats = buildSpecs(G, body, byName, meshes, root)?.stats ?? null;
  // the Weaver's shuttle on its cord (Session 2307), over everything worn on the breast
  let shuttleStats = null; if (D.shuttle && !D.tabard) shuttleStats = buildShuttle(G, body, byName, meshes, root)?.stats ?? null;
  // the Mages' Guild's star (Session 2329), over everything worn on the breast but a tabard
  let starStats = null; if (D.guildStar && !D.tabard) starStats = buildGuildStar(G, body, byName, meshes, root)?.stats ?? null;
  // the wheel at the breast (Session 2764), over everything worn on the breast and the pack's straps
  let wheelStats = null; if (D.wheel && !D.tabard) wheelStats = buildBreastWheel(G, body, byName, meshes, root)?.stats ?? null;
  // the patches on a robe (Session 2769), cut from its shell, after everything that can stand in front of them
  let patchesStats = null; if (D.patches > 0 && D.robe) patchesStats = buildRobePatches(G, body, byName, meshes, root, skeleton)?.stats ?? null;
  // and on the cloak over it (Session 2947), cut from the cloak's sheet
  let cloakPatchesStats = null; if (D.cloakPatches > 0 && D.cloak) cloakPatchesStats = buildCloakPatches(G, meshes, root)?.stats ?? null;
  let pipeStats = null; if (D.pipe && !D.helm && !hoodUpOn(D) && !veilOn(D) && !(D.tier && tierHelmOn(D))) pipeStats = buildPipe(G, body, byName, meshes, root, heads, jp, ix.bones).stats;
  // seated on the place's seat (Session 2774): the lap's blanket built over what is worn, then the hands lifted onto it
  let seatSt = null; if (D.seat && !D.chair) seatSt = buildSeat(G, body, byName, meshes, root, pose, plumb, D.lap ? buildLap : null);
  // the ivy (Session 2782), after the seat: on the tunic and the hair, and on the lap's blanket once it is laid and the hands are on it
  let ivySt = null; if (D.ivy) ivySt = buildIvy(G, body, byName, meshes, root, skeleton)?.stats ?? null;
  // the birds (Session 2783), last of what she wears: they stand on the ivy and the wool
  let birdSt = null; if (D.birds > 0) birdSt = buildBirds(G, body, byName, meshes, root, skeleton)?.stats ?? null;
  // the twigs from her shoulders (Session 2789), after the birds: they keep clear of them and of her head
  let twigSt = null; if (D.twigs) twigSt = buildTwigs(G, body, byName, meshes, root)?.stats ?? null;
  // the wheeled chair (Session 1106), last, built to the seated body and everything on it
  yield;
  let chairSt = null; if (D.chair) { const Ch = buildChair(G, body, byName, meshes, root); chairSt = { ...Ch.stats, armLift: +seatArms.toFixed(2), ground: Ch.ground };
    // and a crossbow across the knees (Session 1116), laid on them after the chair, clear of it
    if (D.crossbow) chairSt.lap = buildLapCrossbow(G, body, byName, meshes, root, Ch).stats; }
  const legWrapSt = D.legWraps ? legWrapStats(body, meshes) : null;
  // the armour's helm by tier (Session 1197; helms.js, OG-052, Michael's C of 18 Oct: from Steel up the face is shut), last, on the head
  // as dressed: fitted to the head, the tucked hair and a raised hood, and carried by the head bone. Iron is the kettle helm above; a
  // robe's raised hood under a tier takes that tier's dressing (a circlet, antlers, horns, the crescent or the halo) and no helm
  yield;
  let tierFit = null; if (D.tier && (tierHelmOn(D) || hoodUpOn(D) && !D.helm)) { root.updateMatrixWorld(true); const F = fitHead({ root, skeleton, byName, meshes }), h = D.helm ? tierHelm(D.tier, F, { bold: true, closed: true }) : hoodDress(D.tier, F, { bold: true });
    if (h) { byName['head'].add(h.group); tierFit = { F, h }; const st = { tier: D.tier, tris: h.tris, draws: h.draws, gap: h.gap, size: h.size, above: h.top }; if (D.helm) helmStats = st; else hoodStats = { ...(hoodStats || {}), dress: st }; } }
  root.position.y = -(chairSt ? chairSt.ground : seatSt ? seatSt.ground : sandalSt ? sandalSt.ground : minY); return { root, skeleton, byName, meshes, thighs, hat: hatStats, lenses: lensStats, specs: specStats, wheel: wheelStats, patches: patchesStats, cloakPatches: cloakPatchesStats, ivy: ivySt, birds: birdSt, twigs: twigSt, shuttle: shuttleStats, guildStar: starStats, coldLook: { eyes: G.eyes, skin: G.skin }, buttons: buttonStats, hair: hairStats, cloak: cloakStats, tabard: tabardStats, sash: sashStats, shoulderWrap: shoulderWrapStats, wrap: wrapStats, veil: veilStats, wrapTail: tailStats, earrings: earStats, circlet: circletStats, mask: maskStats, eyepatch: patchStats, necklace: neckStats, beltCoins: beltCoinStats, beltCharms: charmStats, sandals: sandalSt, sashBelt: sashBeltSt, cord: cordStats, lacing: laceStats, skirtHands, hood: hoodStats, brows: browStats, helm: helmStats, mail: mailSt, shield: shieldStats, satchel: satchelStats, backpack: backpackStats, astrolabe: astroStats, reliquary: reliqStats, scholarKit: sKitStats, spear: spearStats, crossbow: crossbowStats, staff: staffStats, basket: basketStats, lantern: lanternStats, book: bookStats, tankard: tankardStats, hammer: hammerStats, sword: swordStats, pipe: pipeStats, legWraps: legWrapSt, chair: chairSt, seat: seatSt && seatSt.stats, coat: coatSt, coatHood: coatHoodSt, tierFit };
}

// palettes from OG-025: undyed wool, browns, slate blue, madder red; furs; ash-blond to red hair; pale to weathered skin
const SKIN = [[.86, .70, .60], [.82, .64, .53], [.78, .60, .50], [.88, .74, .66]], HAIR = [[.70, .58, .40], [.52, .38, .24], [.62, .34, .18], [.80, .70, .52], [.40, .30, .20], [.86, .84, .80]];
const WOOL = [[.32, .26, .2], [.24, .27, .32], [.30, .32, .26], [.20, .2, .22], [.45, .16, .12], [.18, .24, .3]], LEATHER = [[.3, .2, .13], [.22, .15, .1], [.36, .25, .16]], FUR = [[.42, .34, .26], [.3, .24, .18], [.55, .48, .4], [.25, .2, .17]], PALE_FUR = [[.9, .89, .86], [.87, .83, .74], [.78, .78, .77]];
export function markGenome(rnd, g, o = {}) {
  const pick = a => a[Math.floor(rnd() * a.length)], pickW = W => { let r = rnd() * Object.values(W).reduce((a, b) => a + b, 0); for (const [k, w] of Object.entries(W)) if ((r -= w) < 0) return k; return Object.keys(W)[0]; };
  const old = o.age ?? .5 + rnd() * .15;
  return { g, age: old, muscle: g > .5 ? .62 + rnd() * .3 : .5 + rnd() * .2, weight: .45 + rnd() * .25, height: g > .5 ? .72 + rnd() * .22 : .62 + rnd() * .2, prop: .7, race: { caucasian: 1 },
    face: { 'head-square': g > .5 ? .3 + rnd() * .5 : rnd() * .3, 'chin-width': (rnd() - .3) * .8, 'chin-prominent': (rnd() - .4) * .8, 'nose-scale-vert': (rnd() - .4) * .7, 'nose-point-width': (rnd() - .5) * .6, 'nose-curve': (rnd() - .5) * .8,
      'l-cheek-bones': .3 + rnd() * .5, 'r-cheek-bones': .3 + rnd() * .5, 'forehead-trans': (rnd() - .5) * .5, 'torso-vshape': g > .5 ? .3 + rnd() * .5 : 0, 'neck-scale-horiz': g > .5 ? .3 : -.2, 'mouth-scale-horiz': (rnd() - .5) * .4 },
    seed: o.seed ?? Math.floor(rnd() * 1e9).toString(36), skin: pick(SKIN), eyes: pick([[.45, .55, .62], [.35, .45, .55], [.5, .52, .45], [.38, .3, .2]]), hairCol: o.hair ?? pick(HAIR), hair: { style: o.style ?? pickW(g > .5 ? { short: 7, tail: 1.5, braids: 1.5 } : { braid: 3.5, braids: 2.5, bun: 2, tail: 1, loose: 1 }), len: g > .5 ? .25 + rnd() * .35 : .55 + rnd() * .3 }, beard: g > .5 ? (o.beard ?? .6 + rnd() * .4) : 0,
    dress: { tunic: pick(WOOL), trousers: g > .5 ? pick(WOOL.slice(0, 4)) : null, boots: pick(LEATHER), belt: pick(LEATHER), mantle: o.mantle === false ? null : pick(FUR), skirt: g > .5 ? 'short' : 'long', skirtColor: g > .5 ? null : pick(WOOL), cuffs: rnd() < .5 ? pick(WOOL) : null },
    pose: { arm: .68 + rnd() * .1, elbow: .5 + rnd() * .3, head: (rnd() - .5) * .4, hip: (rnd() - .5) * .04 } };
}

// ── the saved genome (Session 804): what the builder page writes and the game will read ──
// { species, v, seed, people, sliders: {body and face, by name}, race, palette: {skin, hair, eyes} as hex, hair: {style, len, beard},
//   dress: {garment: hex, skirt: 'short'|'knee'|'long'|null}, pose }. Numbers to three places, so a person is a few hundred bytes.
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const unhex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const r3 = v => Math.round(v * 1000) / 1000, round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r3(v)]));
export const BODY_SLIDERS = ['g', 'age', 'muscle', 'weight', 'height', 'prop'], GARMENTS = ['tunic', 'trousers', 'boots', 'belt', 'mantle', 'cuffs', 'skirtColor', 'cloak', 'cloakFur', 'cloakHem', 'cloakDots', 'brooch', 'apron', 'tabard', 'tabardTrim', 'sash', 'sashBorder', 'wrap', 'wrapBorder', 'earrings', 'necklace', 'beltCoins', 'sashBelt', 'sandals', 'robe', 'cord', 'bodice', 'lace', 'cuffBand', 'mail', 'helm', 'shield', 'shieldPaint', 'shieldRim', 'spear', 'crossbow', 'legWraps', 'scarfPrint', 'basket', 'basketCloth', 'amulet', 'charms', 'dots', 'shoulderWrap', 'eyepatch', 'staff', 'chair', 'waistcoat', 'tartan', 'tartanLine', 'coat', 'coatFur', 'bands', 'bandsMotif', 'robeStripe', 'robeStripeLine', 'circlet', 'circletStone', 'gownBorder', 'burnousStripe', 'veil', 'vambrace', 'gloves', 'greaves', 'plateGlow', 'cowl', 'lantern', 'pipe', 'tankard', 'hammer', 'coatTrim', 'sword', 'satchel', 'backpack', 'book', 'penner', 'seal', 'astrolabe', 'maps', 'purses', 'lenses', 'specs', 'hat', 'hatBand', 'shuttle', 'guildStar', 'reliquary', 'packSkull', 'wheel', 'packLedger', 'lap', 'ivy', 'twigs'], DRESS_FLAGS = { hood: null, cloakLen: .8, bib: false, apronLeather: false, cape: false, tabardLen: .5, sashSide: 'L', sashPrint: true, sashKnot: true, turban: false, scarf: false, wrapTail: null, shieldTurn: 1, shieldMetal: false, shieldShape: 'round', scales: false, spearHead: null, crossbowMake: null, swordMake: null, amuletSide: 'L', shoulderWrapSide: 'L', eyepatchSide: 'L', staffMake: null, dotsStyle: 'powder', waistcoatLeather: false, coatLen: .75, coatHood: null, tier: null, burnous: false, plate: null, vambraceKind: 'sheet', glovesKind: 'leather', greavesKind: 'sheet', cuisses: false, plateSig: null, sleevesRolled: false, sleeveless: false, coatOpen: false, broochMake: null, backpackKind: null, tabardSign: null, capeOpen: .14, cloakBack: false, hatKind: 'straw', helmKind: null, mask: null, necklaceDrop: 0, patches: 0, cloakPatches: 0, seat: false, birds: 0, robeBorder: false };
export function toSaved(G) {
  const D = G.dress || {}, dress = {}; for (const k of GARMENTS) if (D[k]) dress[k] = hex(D[k]); dress.skirt = D.skirt || null; for (const [k, d] of Object.entries(DRESS_FLAGS)) if (D[k] != null && (typeof D[k] === 'number' ? r3(D[k]) : D[k]) !== d) dress[k] = typeof D[k] === 'number' ? r3(D[k]) : D[k];
  const style = G.hair?.style ?? ((G.hairLen ?? .3) < .45 ? 'short' : 'loose');
  return { species: 'human', v: 1, seed: String(G.seed ?? 'person'), people: G.people || 'markman', sliders: round({ ...Object.fromEntries(BODY_SLIDERS.map(k => [k, G[k] ?? (k === 'prop' ? .6 : .5)])), ...(G.face || {}) }),
    race: round(G.race || { caucasian: 1 }), palette: { skin: hex(G.skin), hair: hex(G.hairCol || [0, 0, 0]), eyes: hex(G.eyes) }, hair: { style, len: r3(G.hair?.len ?? G.hairLen ?? .3), beard: r3(G.beard || 0), ...(G.brow ? { brow: [r3(G.brow.thick), r3(G.brow.arch)] } : {}) },
    dress, pose: round(G.pose || {}), ...(G.marks != null ? { marks: { cold: r3(G.marks) } } : {}), ...(G.scar ? { scar: G.scar } : {}), ...(G.rot ? { rot: r3(G.rot) } : {}), ...(G.freckles ? { freckles: r3(G.freckles) } : {}), ...(G.bark ? { bark: r3(G.bark) } : {}) };
}
export function fromSaved(J) {
  if (!J || J.species !== 'human') throw new Error('not a human genome'); const S = J.sliders || {}, G = { seed: J.seed, people: J.people, race: { ...(J.race || { caucasian: 1 }) }, face: {} };
  for (const [k, v] of Object.entries(S)) if (BODY_SLIDERS.includes(k)) G[k] = v; else G.face[k] = v;
  G.skin = unhex(J.palette.skin); G.hairCol = unhex(J.palette.hair); G.eyes = unhex(J.palette.eyes);
  G.hair = { style: J.hair?.style || 'short', len: J.hair?.len ?? .3 }; G.beard = J.hair?.beard || 0; if (J.hair?.brow) G.brow = { thick: J.hair.brow[0], arch: J.hair.brow[1] };
  G.dress = { skirt: J.dress?.skirt || null }; for (const [k, d] of Object.entries(DRESS_FLAGS)) G.dress[k] = J.dress?.[k] ?? d; for (const k of GARMENTS) if (J.dress?.[k]) G.dress[k] = unhex(J.dress[k]); G.pose = { ...(J.pose || {}) }; if (J.marks) G.marks = J.marks.cold ?? 0; if (J.scar) G.scar = J.scar; if (J.rot) G.rot = J.rot; if (J.freckles) G.freckles = J.freckles; if (J.bark) G.bark = J.bark; return G;
}
// ── the four peoples (Session 806, B3): slider ranges over the one human body, from the canon's peoples table (§2) and the
// kept sheets (OG-048 and OG-059 Gatelanders, OG-025 Markmen, OG-044 Aurennais, OG-066 the Old Blood). A people sets the
// ranges and the palettes; the seed picks inside them. Heights are given in metres (Michael's 1 B: the heroic hybrid, about
// 1.80 m, the Markmen taller and the Old Blood short) and turned into the height slider by measuring the morphed body. The Old Blood's marks under the skin are drawn in the skin's shader (Session 1052, markSkin); the Gatelanders' freckles too (Session 2835, freckleSkin).
const U = (a, b) => [a, b];
export const PEOPLES = {
  gatelander: { name: 'Gatelanders', race: { caucasian: [.9, 1], african: [0, .05], asian: [0, .05] },
    body: { m: { metres: [1.72, 1.84], muscle: [.52, .7], weight: [.36, .52] }, f: { metres: [1.6, 1.72], muscle: [.45, .6], weight: [.38, .54] } },
    skin: [[.9, .74, .64], [.88, .69, .58], [.86, .64, .54], [.92, .77, .69]], hair: [[.62, .3, .14], [.5, .22, .1], [.72, .38, .18], [.25, .17, .12], [.36, .24, .15]], eyes: [[.42, .55, .4], [.4, .52, .62], [.38, .3, .2]],
    styles: { m: { short: 6, tail: 2 }, f: { braid: 3, tail: 2, bun: 2, loose: 2, plait: 1.5 } },
    wool: [[.45, .16, .12], [.3, .36, .22], [.55, .42, .2], [.2, .3, .4], [.62, .58, .5]], cloak: .65, hood: .5, cape: .5, capes: [[.5, .14, .1], [.45, .16, .12], [.3, .36, .22]], brooch: [.62, .47, .22], legWraps: [0, .45], scarf: [.85, 0], basket: [.4, .12], waistcoat: .35, tartan: .2, setts: [[[.32, .38, .24], [.12, .17, .12], [.5, .14, .1]], [[.45, .16, .12], [.12, .14, .24], null], [[.4, .3, .2], [.16, .12, .09], [.62, .47, .22]]], apron: [.35, .3], mantle: 0, brow: { m: { thick: [.5, .75], arch: [.3, .5] }, f: { thick: [.35, .55], arch: [.5, .75] } } },
  markman: { name: 'Markmen', race: { caucasian: [1, 1], african: [0, 0], asian: [0, 0] },
    body: { m: { metres: [1.84, 1.98], muscle: [.66, .92], weight: [.48, .7] }, f: { metres: [1.72, 1.84], muscle: [.52, .7], weight: [.46, .64] } },
    skin: [[.92, .8, .74], [.9, .77, .7], [.88, .74, .66]], hair: [[.8, .72, .56], [.72, .64, .5], [.86, .8, .66], [.62, .54, .42]], eyes: [[.55, .6, .62], [.5, .56, .6], [.45, .55, .62]],
    styles: { m: { short: 5, braids: 2, tail: 2, shaved: 3 }, f: { braids: 4, braid: 3, bun: 1, plait: 3, crown: 2 } },
    wool: [[.32, .26, .2], [.24, .27, .32], [.3, .32, .26], [.2, .2, .22], [.45, .16, .12]], cloak: .3, fur: true, brooch: [.35, .35, .37], apron: [.15, .1], mantle: .8, paleMantle: .4, cuffBands: .7, brow: { m: { thick: [.7, .95], arch: [.15, .35] }, f: { thick: [.45, .65], arch: [.35, .55] } } },
  aurennais: { name: 'Aurennais', race: { caucasian: [.3, .65], african: [.25, .7], asian: [0, .15] },
    body: { m: { metres: [1.74, 1.86], muscle: [.5, .66], weight: [.32, .46] }, f: { metres: [1.62, 1.74], muscle: [.42, .56], weight: [.34, .48] } },
    skin: [[.74, .56, .42], [.64, .46, .33], [.52, .36, .25], [.4, .27, .19], [.31, .21, .15]], hair: [[.1, .07, .06], [.16, .11, .08], [.22, .15, .1]], eyes: [[.3, .2, .12], [.22, .15, .1], [.35, .28, .16]],
    styles: { m: { short: 7, tail: 1 }, f: { braids: 3, braid: 2, bun: 3, loose: 1 } },
    wool: [[.86, .81, .71], [.9, .86, .78], [.25, .35, .55], [.74, .55, .25], [.8, .78, .74]], cloak: .1, brooch: [.7, .55, .25], apron: [.1, 0], mantle: 0, sash: .45, wrap: [.45, .3], turban: [.2, .85], wrapTail: [.55, .25], earrings: [.6, .25], necklace: [.35, .12], beltCoins: .25, sashBelt: .35, sandals: .7, robe: .2, striped: .75, circlet: .15, gown: .2,
    robes: [[[.88, .84, .74], [.2, .26, .5], [.55, .18, .12]], [[.9, .86, .78], [.55, .18, .12], [.74, .52, .16]], [[.25, .35, .55], [.88, .84, .74], null], [[.74, .55, .25], [.36, .24, .15], [.12, .42, .42]], [[.12, .42, .42], [.88, .84, .74], [.74, .52, .16]]], brow: { m: { thick: [.6, .85], arch: [.4, .6] }, f: { thick: [.45, .65], arch: [.6, .85] } } },
  oldblood: { name: 'the Old Blood', race: { caucasian: [.6, .8], african: [0, .05], asian: [.2, .4] },
    body: { m: { metres: [1.56, 1.66], muscle: [.32, .46], weight: [.24, .36] }, f: { metres: [1.46, 1.56], muscle: [.3, .44], weight: [.26, .38] } },
    skin: [[.82, .78, .76], [.78, .74, .72], [.85, .81, .79]], hair: [[.05, .05, .06], [.08, .07, .08], [.11, .1, .11]], eyes: [[.66, .68, .7], [.58, .6, .63]],
    styles: { m: { short: 5, tail: 3 }, f: { loose: 3, braid: 3, tail: 2 } },
    wool: [[.18, .17, .2], [.3, .12, .12], [.28, .22, .32], [.82, .8, .74], [.36, .34, .33]], cloak: .5, hood: .2, brooch: [.4, .4, .42], apron: [0, 0], mantle: 0, amulet: .5, charms: .45, dots: .6, shoulderWrap: .45, marks: .8, brow: { m: { thick: [.3, .5], arch: [.1, .3] }, f: { thick: [.2, .4], arch: [.2, .4] } } },
};
// ── the peoples' cast (Session 2807): what the canon's table (§2) says of each body, as leans on MakeHuman's face and frame targets, added
// to the seed's own face so you are still you in all four. The Gatelanders long-faced and wiry (an oval head, a long straight nose, a
// firm chin, hollow cheeks, narrow through the body); the Markmen broad and heavy-boned (a square head, a wide jaw and low brow ridge, a thick neck, wide
// shoulders); the Aurennais lean and fine (an oval face, high cheekbones, an arched nose, full lips, narrow hips, long in the leg); the
// Old Blood slight and strange (a small pointed face under a wide high brow, large eyes, a small nose and mouth, a thin neck, narrow
// shoulders, the head large for the body; their blend leans east, asian .2–.4 where it was .05–.25). The head's shape carries most of
// it (MakeHuman's oval narrows the jaw, its triangle widens it, `head-fat` under zero hollows the cheeks); the nose and lips are finer
// strokes. `prop` is MakeHuman's ideal proportions (.7 before: longer legs and a smaller head as it rises).
// The shoulders' lean (`torso-scale-horiz`) reads only near full strength, so it runs from −.85 to +.7; the Old Blood's muscle and weight
// ranges were lowered with it (.4–.54 and .28–.4 for a man before), since slight is the canon's word. A woman takes the jaw's and the
// hips' leans at JAW_F of a man's, and neither the V nor the shoulders' lean: on her the torso target moves the bust, and a scale
// cuirass let the tunic through under it at most values (7 mm at −.31, at −.05 and +.2 too); each lean is moved by up to ±CAST_JIT, seeded by the person
const CAST_JAW = new Set(['head-square', 'head-triangular', 'chin-width', 'chin-bones', 'chin-prominent', 'neck-scale-horiz', 'torso-scale-horiz', 'hip-scale-horiz', 'forehead-temple']), JAW_F = .6, CAST_JIT = .08;
const CASTS = {
  gatelander: { prop: .6, face: { 'head-oval': .5, 'head-fat': -.45, 'head-scale-horiz': -.2, 'chin-height': .3, 'chin-prominent': .3, 'nose-scale-vert': .5, 'nose-point-width': -.3,
    'mouth-upperlip-height': -.3, 'neck-scale-horiz': -.15, 'torso-scale-horiz': -.4, 'hip-scale-horiz': -.05 } },
  markman: { prop: .8, face: { 'head-square': .7, 'head-triangular': .35, 'head-fat': .2, 'head-scale-horiz': .2, 'chin-width': .5, 'chin-bones': .6, 'chin-height': .15, 'eyebrows-trans': -.5,
    'forehead-temple': .3, 'nose-scale-horiz': .3, 'nose-width1': .3, 'neck-scale-horiz': .5, 'torso-scale-horiz': .7, 'torso-vshape': .3 } },
  aurennais: { prop: .92, face: { 'head-oval': .6, 'head-fat': -.25, 'head-scale-horiz': -.1, 'l-cheek-bones': .6, 'r-cheek-bones': .6, 'nose-curve': .7, 'nose-scale-vert': .3,
    'mouth-lowerlip-height': .6, 'mouth-upperlip-height': .4, 'mouth-scale-horiz': .15, 'chin-width': -.25, 'chin-height': .1, 'neck-scale-horiz': -.15, 'torso-scale-horiz': -.45, 'hip-scale-horiz': -.4 } },
  oldblood: { prop: .35, face: { 'head-oval': .7, 'head-fat': -.35, 'chin-width': -.7, 'chin-height': -.35, 'chin-bones': -.5, 'l-cheek-bones': .7, 'r-cheek-bones': .7, 'forehead-trans': .4,
    'forehead-temple': .4, 'eyebrows-trans': .35, 'l-eye-height2': .7, 'r-eye-height2': .7, 'nose-scale-horiz': -.5, 'nose-scale-vert': -.45, 'nose-point-width': -.4,
    'mouth-scale-horiz': -.45, 'mouth-upperlip-height': -.3, 'neck-scale-horiz': -.55, 'torso-scale-horiz': -.85, 'hip-scale-horiz': -.2 } },
};
export function peopleCast(G, P, sx, seed) {
  const C = CASTS[G.people]; if (!C) return; const r = seeded(seed + '|cast'), f = G.face = { ...(G.face || {}) };
  for (const [k, v] of Object.entries(C.face)) { const j = (r() - .5) * 2 * CAST_JIT; if (sx === 'f' && (k === 'torso-vshape' || k === 'torso-scale-horiz')) continue; const w = sx === 'f' && CAST_JAW.has(k) ? v * JAW_F : v;
    f[k] = Math.max(-1, Math.min(1, (f[k] || 0) + w + j)); }
  G.prop = C.prop + (r() - .5) * .1;
}
// standing height in metres of a genome's body (crown to sole, unposed), and the height slider that gives a wanted stature
// Session 1468: the stature from the heights alone, morphed as morph() morphs them (the same adds in the same order into float32, so the
// same numbers to the bit), over the body's vertices each once. heightFor asks it nine times a genome (1.8 ms each when every vertex was
// morphed): every target before the first of height's is the same in all nine, so `pre` keeps the heights as they stand there
function morphY(G, pre) {
  const { rest, T, ix, N } = PACK, add = (t, w) => { if (!t || Math.abs(w) < 1e-4) return; const { idx, d } = t; for (let k = 0; k < idx.length; k++) Y[idx[k]] += d[k * 3 + 1] * 1e-4 * w; };
  const W = Object.entries(macroWeights(G)); let Y, i = 0;
  if (pre && pre.Y) { Y = pre.Y.slice(); i = pre.n; } else { Y = new Float32Array(N); for (let v = 0; v < N; v++) Y[v] = rest[v * 3 + 1]; }
  if (pre && !pre.Y) { const h = W.findIndex(([n]) => n.includes('/height/')); for (; i < h; i++) add(T[W[i][0]], W[i][1]); pre.Y = Y.slice(); pre.n = i; }
  for (; i < W.length; i++) add(T[W[i][0]], W[i][1]);
  for (const [n, v] of Object.entries(G.face || {})) { const pair = ix.face.filter(f => f.name.startsWith(n + '|')); if (pair.length) { add(T[pair[v > 0 ? 1 : 0].name], Math.abs(v)); } else add(T[n], Math.max(0, v)); }
  return Y;
}
export function statureOf(G, pre) { const Y = morphY(G, pre), V = bodyV(); let lo = 1e9, hi = -1e9; for (let t = 0; t < V.length; t++) { const y = Y[V[t]]; if (y < lo) lo = y; if (y > hi) hi = y; } return hi - lo; }
export function heightFor(G, metres) { let a = 0, b = 1; const pre = {}; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (statureOf({ ...G, height: m }, pre) < metres) a = m; else b = m; } return (a + b) / 2; }
// freckles by people: [share, least, most] (Session 2835)
const FRECKLES = { gatelander: [.7, .35, 1], markman: [.12, .15, .45], aurennais: [.03, .1, .3] };
export function peopleGenome(rnd, people, g, o = {}) {
  const P = PEOPLES[people] || PEOPLES.markman, G = markGenome(rnd, g, { ...o, mantle: false }), sx = g > .5 ? 'm' : 'f', pick = a => a[Math.floor(rnd() * a.length)], in_ = ([a, b]) => a + (b - a) * rnd();
  const pickW = W => { let r = rnd() * Object.values(W).reduce((a, b) => a + b, 0); for (const [k, w] of Object.entries(W)) if ((r -= w) < 0) return k; return Object.keys(W)[0]; };
  G.people = people; for (const [k, r] of Object.entries(P.body[sx])) if (k !== 'metres') G[k] = in_(r);
  G.race = Object.fromEntries(Object.entries(P.race).map(([k, r]) => [k, in_(r)])); { const t = Object.values(G.race).reduce((a, b) => a + b, 0); for (const k in G.race) G.race[k] /= t; }
  G.skin = pick(P.skin); G.hairCol = o.hair ?? pick(P.hair); G.eyes = pick(P.eyes); G.hair = { style: o.style ?? pickW(P.styles[sx]), len: G.hair.len };
  const D = G.dress; D.tunic = pick(P.wool); if (D.trousers) D.trousers = pick(P.wool.slice(0, 4)); if (D.skirtColor) D.skirtColor = pick(P.wool);
  if (rnd() < P.mantle) D.mantle = pick([[.42, .34, .26], [.3, .24, .18], [.55, .48, .4], [.25, .2, .17]]);
  if (rnd() < P.cloak) { D.cloak = pick(P.wool.slice(0, 4)); D.cloakLen = .45 + rnd() * .5; D.brooch = P.brooch; if (P.fur && rnd() < .7) D.cloakFur = [.5, .42, .32]; else if (rnd() < (P.hood ?? 0) + .4) D.hood = rnd() < (P.hood ?? 0) ? 'up' : 'down'; }
  // the people's cast of face and frame (Session 2807, Michael on #2185: "way more distinct ... it just looks like a height difference"),
  // laid on the seed's own face before the stature is measured, from a stream of its own so every other roll of a seed is as it was
  peopleCast(G, P, sx, String(o.seed ?? 'person'));
  G.height = heightFor(G, in_(P.body[sx].metres));
  if (rnd() < P.apron[sx === 'f' ? 0 : 1]) { D.apron = g > .5 ? [.36, .25, .16] : pick([[.8, .76, .66], [.72, .68, .58]]); D.apronLeather = g > .5; D.bib = rnd() < .6; }
  // the brows by people (Session 826), drawn last so every earlier roll of a seed is as it was
  if (P.brow) G.brow = { thick: in_(P.brow[sx].thick), arch: in_(P.brow[sx].arch) };
  // a shoulder cape for those without a cloak (Session 841, the Gatelanders' short capes), drawn after the brows for the same reason
  if (P.cape && !D.cloak && rnd() < P.cape) { D.cloak = pick(P.capes); D.cape = true; D.cloakLen = rnd(); D.brooch = P.brooch; if (rnd() < .6) D.cloakHem = pick([[.62, .47, .22], [.3, .36, .22], [.2, .3, .4]]); }
  // the Markmen's woven cuff bands (Session 889, OG-025: red and blue), drawn last for the same reason
  if (P.cuffBands && rnd() < P.cuffBands) { const [a, b] = pick([[[.5, .14, .12], [.2, .28, .45]], [[.2, .28, .45], [.5, .14, .12]]]); D.cuffs = a; D.cuffBand = b; }
  // the Aurennais' sash over one shoulder (Session 989, OG-056: indigo, madder, saffron and olive, block-printed borders), for those
  // with no cloak and no bib to cover it, drawn last for the same reason
  if (P.sash && !D.cloak && !D.bib && rnd() < P.sash) { D.sash = pick([[.2, .26, .5], [.55, .18, .12], [.74, .52, .16], [.36, .38, .2]]); D.sashBorder = pick([[.86, .7, .35], [.9, .82, .6], [.55, .18, .12]]); D.sashSide = rnd() < .75 ? 'L' : 'R'; }
  // the Aurennais' head-wraps (Session 994, OG-044 and OG-056: saffron, madder, teal, indigo and undyed), more often on the women,
  // never with a raised hood, drawn last for the same reason
  if (P.wrap && !(D.cloak && D.hood === 'up') && rnd() < P.wrap[sx === 'f' ? 0 : 1]) { D.wrap = pick([[.78, .55, .16], [.6, .16, .12], [.12, .42, .42], [.2, .26, .5], [.88, .84, .74]]); if (rnd() < .5) D.wrapBorder = pick([[.86, .7, .35], [.9, .82, .6], [.55, .18, .12]]); }
  // the Aurennais' hoops (Session 995, OG-044 and OG-056: gold and bronze), more often on the women, drawn last for the same reason
  if (P.earrings && rnd() < P.earrings[sx === 'f' ? 0 : 1]) D.earrings = pick([[.85, .66, .3], [.7, .45, .22]]);
  // the coin necklace (Session 1003), drawn after the hoops so every earlier roll of a seed is as it was; in the hoops' metal when there are any
  if (P.necklace && rnd() < P.necklace[sx === 'f' ? 0 : 1]) D.necklace = D.earrings || pick([[.85, .66, .3], [.7, .45, .22]]);
  // coins on the belt (Session 1004, OG-056's tooled belt with hanging coins), drawn last for the same reason, in the metal already worn
  if (P.beltCoins && D.belt && !D.tabard && !D.apron && rnd() < P.beltCoins) D.beltCoins = D.necklace || D.earrings || pick([[.85, .66, .3], [.7, .45, .22]]);
  // the wide sash belt (Session 1010, OG-056: rust red and indigo), on an uncovered waist, drawn last for the same reason; the leather
  // belt stays over it where coins hang from it, and on four in ten of the rest
  if (P.sashBelt && !D.tabard && !D.apron && rnd() < P.sashBelt) { D.sashBelt = pick([[.55, .22, .12], [.17, .2, .4]]); if (!D.beltCoins && rnd() > .4) D.belt = null; }
  // sandals in place of boots (Session 1015, OG-056's leather sandals with ankle straps), in the boots' leather, drawn last for the same reason
  if (P.sandals && D.boots && rnd() < P.sandals) { D.sandals = D.boots; D.boots = null; }
  // the head-wrap wound up into a taller turban (Session 1017, OG-044's and OG-093's men; OG-109's and OG-111's turbans), mostly on the
  // men, drawn last for the same reason
  if (P.turban && D.wrap && rnd() < P.turban[sx === 'f' ? 0 : 1]) D.turban = true;
  // the wrap's tail hanging down the back (Session 1018, OG-044's and OG-056's women), more often on the women, never under a cloak, drawn last for the same reason
  if (P.wrapTail && D.wrap && !D.cloak && rnd() < P.wrapTail[sx === 'f' ? 0 : 1]) D.wrapTail = rnd() < .7 ? 'L' : 'R';
  // the Gatelanders' leg wraps (Session 1021, OG-048 and OG-059), on men in trousers and boots, in undyed, brown, moss or grey wool, drawn last for the same reason
  if (P.legWraps && D.trousers && D.boots && rnd() < P.legWraps[sx === 'f' ? 0 : 1]) D.legWraps = pick([[.62, .58, .5], [.45, .38, .3], [.3, .36, .22], [.42, .42, .4]]);
  // the Gatelanders' headscarves (Session 1029, OG-048 and OG-059: on women), never under a cloak or a helm, in madder, moss, sea blue,
  // ochre or undyed wool; seven in ten block-printed in a colour not the field's, half with a red border; drawn last for the same reason
  if (P.scarf && !D.cloak && !D.helm && rnd() < P.scarf[sx === 'f' ? 0 : 1]) { const F = [[.45, .16, .12], [.3, .36, .22], [.2, .3, .4], [.6, .46, .2], [.8, .76, .66]], k = Math.floor(rnd() * F.length); D.wrap = F[k]; D.scarf = true;
    if (rnd() < .7) D.scarfPrint = k === 4 ? pick([[.5, .14, .1], [.2, .3, .4]]) : pick([[.86, .82, .7], [.8, .62, .3]]); if (rnd() < .5) D.wrapBorder = k === 0 ? [.8, .62, .3] : [.55, .14, .1]; }
  // the Gatelanders' baskets (Session 1033, OG-048's farm woman, OG-059), more often on the women, in buff, brown or peeled willow; six in
  // ten with a linen cloth over the load (undyed, or madder), the rest heaped with apples; drawn last for the same reason
  if (P.basket && !D.spear && !D.crossbow && rnd() < P.basket[sx === 'f' ? 0 : 1]) { D.basket = pick([[.62, .47, .28], [.46, .33, .2], [.74, .64, .46]]); if (rnd() < .6) D.basketCloth = pick([[.84, .8, .7], [.8, .76, .66], [.6, .22, .16]]); }
  // the Old Blood's amulet and charms on the belt (Session 1042, OG-066), on a belt no tabard or apron covers: the stone in slate,
  // ash or a dusk grey-violet, on the left hip on seven in ten; the charms' thongs in the belt's leather; drawn last for the same reason
  if (P.amulet && D.belt && !D.tabard && !D.apron) { if (rnd() < P.amulet) { D.amulet = pick([[.32, .34, .37], [.55, .54, .52], [.36, .32, .4]]); if (rnd() < .3) D.amuletSide = 'R'; } if (rnd() < P.charms) D.charms = D.belt; }
  // the Old Blood's dot embroidery (Session 1043, OG-066): on an undyed tunic in oxblood, slate or dusk violet thread; on a dark one, half
  // as often, in bone; drawn last for the same reason
  if (P.dots && D.tunic) { const undyed = D.tunic[0] > .6; if (rnd() < P.dots * (undyed ? 1 : .5)) D.dots = undyed ? pick([[.42, .14, .12], [.3, .32, .36], [.34, .26, .4]]) : [.84, .8, .7]; }
  // the Old Blood's shoulder wrap (Session 1048, OG-066's dark asymmetric layer over the undyed linen), for those with no cloak, cape,
  // sash or bib: on an undyed tunic at the people's rate, on a dark one at half of it, in umber, slate, ash, oxblood or dusk violet
  // wool not the tunic's own, over the left shoulder on seven in ten; drawn last so every earlier roll of a seed is as it was
  if (P.shoulderWrap && D.tunic && !D.cloak && !D.sash && !D.bib && !D.tabard) { const undyed = D.tunic[0] > .6; if (rnd() < P.shoulderWrap * (undyed ? 1 : .5)) {
    const W = [[.4, .34, .3], [.36, .38, .42], [.48, .46, .44], [.44, .2, .18], [.4, .32, .44]].filter(c => Math.hypot(c[0] - D.tunic[0], c[1] - D.tunic[1], c[2] - D.tunic[2]) > .08);
    D.shoulderWrap = pick(W); if (rnd() < .3) D.shoulderWrapSide = 'R'; } }
  // the Old Blood's marks under the skin (Session 1052; canon §3.1: a child either shows them or does not), on the people's share; one
  // in eight of those marked has read past the Withdrawal's law and carries the Cold, the marks spread a fifth to two thirds of the way
  // up toward the face; the rest barely past the wrist; drawn last for the same reason
  if (P.marks && rnd() < P.marks) G.marks = rnd() < .125 ? .2 + .45 * rnd() : .06 * rnd();
  // the hurt (Session 1079; OG-001's extras strip asks for the disabled, an eyepatch and scars, in every town): an old cut across one
  // eye on one man in fourteen and one woman in forty, of every people; one in four of those lost the eye and wears a patch over it,
  // in black or brown leather; drawn last for the same reason
  if (rnd() < (sx === 'f' ? .025 : .07)) { G.scar = rnd() < .5 ? 'L' : 'R'; if (rnd() < .25) { D.eyepatch = pick([[.11, .095, .085], [.24, .15, .09]]); D.eyepatchSide = G.scar; } }
  // a child (Session 1081, L1; OG-081's children and young people, "each at child scale"; OG-109 to OG-111: children's clothes as small
  // copies of their parents'): the same roll, so a child dresses as the grown folk of its people do, then made 11 to 15 years old
  // from a stream of its own, slighter (muscle .3 to .45, weight .3 to .45), four fifths of the people's middle stature at 11 and 92 per cent at 15, and with nothing a
  // grown body carries: no beard, no scar or patch, no helm, mail, tabard, shield, spear or crossbow, and an Old Blood child's
  // marks barely past the wrist (canon §3.1: a child shows them or does not; the Cold comes of reading)
  // the old (Session 1082, L1; OG-001's Edna, "a white-haired old healer"; OG-065's grey-haired Bronwen): the same roll, then 64 to 90
  // years old from a stream of their own, a little less muscle, the hair (and so the brows and beard) gone most of the way to grey
  // or white (fair hair always to white, so it never darkens), and on six in ten a stoop, more of one the older they are
  if (o.old) { const ro = seeded(String(o.seed ?? 'person') + '|old'), t = ro(); G.age = .8 + .2 * t; G.muscle = Math.max(.2, G.muscle - .1 - .08 * ro());
    const w = ro() < .5 || .3 * G.hairCol[0] + .59 * G.hairCol[1] + .11 * G.hairCol[2] > .55 ? [.86, .85, .83] : [.66, .65, .63], k = .55 + .4 * t + .05 * ro(); G.hairCol = G.hairCol.map((v, i) => v + (w[i] - v) * Math.min(1, k));
    if (ro() < .6) G.pose = { ...(G.pose || {}), stoop: +(.25 + .5 * t + .25 * ro()).toFixed(3) };
    // a walking staff (Session 1085), drawn after the rest so every earlier roll is as it was: on a third of the old, more of the
    // older and the stooped, and on half the Old Blood's (their elders' carved staff), when the right fist holds nothing else
    const sr = ro(), pk = a => a[Math.floor(ro() * a.length)]; if (!D.spear && !D.crossbow && !D.basket && sr < (G.people === 'oldblood' ? .5 : .3) + .15 * t + (G.pose?.stoop ? .1 : 0)) D.staff = G.people === 'oldblood' ? pk([[.2, .16, .13], [.3, .24, .19]]) : G.people === 'aurennais' ? pk([[.5, .4, .28], [.42, .32, .2]]) : pk([[.45, .33, .2], [.36, .26, .16], [.52, .42, .3]]); }
  // the Gatelanders' waistcoats (Session 1143, OG-109: "tunics, waistcoats"), on the men over a tunic where nothing else lies on the chest,
  // in the people's earth greens, browns and muted blue, or in brown leather on three in ten; from a stream of their own, so every other roll of a seed is as it was
  // the Mark women's pale furs (Session 1203, OG-110: "a woman in a white fur mantle over blue"): of the women who wear the mantle,
  // two in five wear it in white fox, cream ermine or snow hare; from a stream of their own, so every other roll of a seed is as it was
  if (P.paleMantle && sx === 'f' && D.mantle) { const rp = seeded(String(o.seed ?? 'person') + '|paleMantle'); if (rp() < P.paleMantle) D.mantle = PALE_FUR[Math.floor(rp() * PALE_FUR.length)]; }
  if (P.waistcoat && sx === 'm') { const rw = seeded(String(o.seed ?? 'person') + '|waistcoat'); if (rw() < P.waistcoat) { const lea = rw() < .3; D.waistcoat = lea ? [.36, .24, .15] : [[.3, .36, .22], [.42, .3, .18], [.2, .3, .4], [.28, .26, .2]][Math.floor(rw() * 4)]; D.waistcoatLeather = lea; if (!waistcoatOn(D)) { D.waistcoat = null; D.waistcoatLeather = false; } } }
  // the Gatelanders' tartan (Session 1151; Michael's A on #445: "a note, on cloaks"): one cloak or shoulder cape in five woven in a sett,
  // one of three (a moss ground in dark green with a madder overcheck, a madder ground in dark blue, a brown ground in near-black with
  // an ochre one), the cloak taking the sett's ground; never on a fur-lined cloak; from a stream of its own, so every other roll of a seed is as it was
  if (P.tartan && D.cloak && !D.cloakFur) { const rt = seeded(String(o.seed ?? 'person') + '|tartan'); if (rt() < P.tartan) { const [ground, dark, line] = P.setts[Math.floor(rt() * P.setts.length)]; D.cloak = ground; D.tartan = dark; if (line) D.tartanLine = line; } }
  // the Aurennais men's robes (Session 1205; OG-110's man "in a striped robe", OG-109's flowing robes in linen and cotton): one man in five
  // wears a robe in place of the tunic and trousers, three in four of those striped (undyed with indigo and a madder line, undyed with
  // madder and saffron, blue with cream, saffron with umber and a teal line, teal with cream and saffron), the rest plain in the ground's
  // colour; nothing that rides on the belt the robe's cord replaces (the coins); from a stream of its own, so every other roll of a seed is as it was
  if (P.robe && sx === 'm' && !D.mail && !D.tabard) { const rr = seeded(String(o.seed ?? 'person') + '|robe'); if (rr() < P.robe) { const [ground, stripe, line] = P.robes[Math.floor(rr() * P.robes.length)];
    D.robe = ground; D.beltCoins = null; if (rr() < P.striped) { D.robeStripe = stripe; if (line) D.robeStripeLine = line; } } }
  // the Aurennais women's circlets (Session 1206; OG-110's woman "in red and gold with a circlet"): on 15% of the women whose head is
  // bare, in the metal of the hoops or the coins if she wears them, else gold or bronze; seven in ten set with a garnet or a teal stone
  // at the brow; from a stream of its own, so every other roll of a seed is as it was
  if (P.circlet && sx === 'f' && !D.wrap && !D.helm && !(D.cloak && D.hood === 'up')) { const rc = seeded(String(o.seed ?? 'person') + '|circlet'); if (rc() < P.circlet) { D.circlet = D.earrings || D.necklace || (rc() < .7 ? [.85, .66, .3] : [.7, .45, .22]); if (rc() < .7) D.circletStone = rc() < .6 ? [.5, .06, .08] : [.08, .42, .4]; } }
  // the Aurennais women's embroidered gowns (Session 1220; OG-110's woman "in red and gold", OG-109's "embroidered formal dress in saffron,
  // red and teal"): one woman in five in a long skirt and no apron wears the gown, its bodice and skirt in one cloth, madder on half of
  // them, saffron or teal on the rest, worked in gold at the neck, the sleeves' ends and the hem (on saffron, in madder thread on two in
  // five); the cuffs of another cloth come off; from a stream of its own, so every other roll of a seed is as it was
  if (P.gown && sx === 'f' && D.skirt === 'long' && !D.apron && !D.mail && !D.tabard) { const rg = seeded(String(o.seed ?? 'person') + '|gown'); if (rg() < P.gown) { const k = rg(), c = k < .5 ? [.6, .14, .1] : k < .75 ? [.78, .55, .16] : [.1, .38, .38];
    D.tunic = c; D.skirtColor = c; D.cuffs = null; D.cuffBand = null; D.gownBorder = c[0] === .78 && rg() < .4 ? [.5, .1, .08] : [.85, .66, .3]; } }
  // freckles (Session 2835; canon §2: the Gatelanders freckled): seven Gatelanders in ten, a few Markmen, hardly an Aurennais and no Old
  // Blood, thicker on a child; from a stream of their own, so every other roll of a seed is as it was
  { const F = FRECKLES[people]; if (F) { const rf = seeded(String(o.seed ?? 'person') + '|freckles'); if (rf() < F[0] + (o.child ? .15 : 0)) G.freckles = Math.min(1, F[1] + (F[2] - F[1]) * rf() + (o.child ? .2 : 0)); } }
  if (o.child) { const rc = seeded(String(o.seed ?? 'person') + '|child'), ta = rc(); G.age = .1875 + .09 * ta; G.muscle = .3 + .15 * rc(); G.weight = .3 + .15 * rc(); G.beard = 0; G.scar = null;
    for (const k of ['helm', 'mail', 'scales', 'plate', 'tabard', 'tabardTrim', 'shield', 'shieldPaint', 'shieldRim', 'spear', 'crossbow', 'eyepatch', 'staff', 'staffMake', 'lantern', 'pipe', 'tankard', 'hammer', 'sword', 'swordMake', 'tier']) D[k] = DRESS_FLAGS[k] ?? null;
    if (G.marks != null) G.marks = Math.min(G.marks, .06 * rc()); const M = P.body[sx].metres, f = .8 + .12 * ta + .03 * (rc() - .5); G.height = heightFor(G, (M[0] + M[1]) / 2 * f);
    // a cloak or cape cut to the child (its length in buildCloak is in metres: .4 + the length, or a cape's .24 + .14 of it), so a long one does not pool on the ground
    if (D.cloak) D.cloakLen = Math.max(0, D.cape ? ((.24 + .14 * (D.cloakLen ?? .8)) * f - .24) / .14 : (.4 + (D.cloakLen ?? .8)) * f - .4); }
  return G;
}
// a genome rolled from a seed, inside a people's ranges (Markfolk by default, as Session 804 rolled them)
export function rollGenome(seed, o = {}) { const rnd = seeded(seed), g = o.g ?? (rnd() < .5 ? 0 : 1); if (o.people) return peopleGenome(rnd, o.people, g, { seed: String(seed), child: !!o.child, old: !!o.old && !o.child }); const G = markGenome(rnd, g, { seed: String(seed) }); G.people = 'markman'; return G; }
// The cast (Session 1792, backlog L2; OG-069 for the bodies and turnarounds, OG-057 for the props): the named people of Act I, each
// one person wherever they stand, drawn from the sheet over a genome rolled from their name, so the face's sliders, the eyes and the
// brows stay the builder's own and only what the sheet fixes is set. The canon over the sheet: Bram grey (thirty years at the forge;
// OG-057 has him grey where OG-069 draws him dark), Niamh and Áine Gatelanders, Corwin's people never said (Michael's 11 C: he keeps
// the people the game gives him). `dress` replaces the roll's whole wardrobe, so nothing rolled (a tartan, leg wraps) rides over it.
// Corwin's coat is open since Session 1846 (OG-069): red, to the knee, gold at its edges, over the waistcoat. Bram's sleeves are rolled since Session 1841 (OG-069): above the elbow, three turns. Bram's hammer is his since Session 1835 (OG-069, OG-057): a cross-peen hand hammer on an ash haft, in his right fist. Corwin's tankard is his since Session 1829 (OG-069): pewter, of ale, in his right fist. Edna's clay pipe is hers
// since Session 1816 (OG-069): a short white cutty in the left corner of her mouth, its ember lit.
// Niamh's lantern is hers since Session 1809 (OG-069, OG-057): a horn lantern of blackened iron in her right fist, lit.
// Edna's and Áine's sticks (OG-069), held back in Session 1792 while a short cape was dragged out over the staff's forearm, are theirs again
// since Session 1798 (the cape opens on the staff's side): hazel, the Gatelanders' make.
export const CAST = {
  // barrel-chested, the beard short and full, grey; the leather apron with its bib over undyed linen; arms that work iron
  Bram: { people: 'gatelander', g: 1, age: .75, muscle: .9, weight: .68, metres: 1.82, hairCol: [.7, .69, .66], hair: { style: 'short', len: .3 }, beard: .45,
    brow: { thick: .85, arch: .3 },
    dress: { tunic: [.74, .68, .56], trousers: [.28, .24, .2], boots: [.3, .2, .13], belt: [.36, .25, .16], apron: [.36, .25, .16], apronLeather: true, bib: true, hammer: [.62, .5, .34], sleevesRolled: true } },
  // white hair in a bun, a dark green shawl (the short cape) over brown and madder layers, the long skirt
  Edna: { people: 'gatelander', g: 0, age: .85, muscle: .3, weight: .5, metres: 1.6, hairCol: [.88, .87, .85], hair: { style: 'bun', len: .7 }, pose: { stoop: .45 },
    dress: { tunic: [.42, .3, .2], skirtColor: [.45, .16, .12], boots: [.3, .2, .13], belt: [.36, .25, .16], cuffs: [.3, .36, .22],
      cloak: [.17, .25, .16], cape: true, cloakLen: 1, brooch: [.62, .47, .22], cloakHem: [.62, .47, .22], staff: [.36, .26, .16], staffMake: 'hazel', pipe: [.84, .81, .74] } },
  // lean, dark curls worn long, clean-shaven for the grin; the sheet's red-and-gold coat open to the knee over the ochre-gold waistcoat
  // and a linen shirt (Session 1846; it was a madder tunic under the waistcoat while the kit's coat was the closed winter coat), good boots
  Corwin: { people: 'gatelander', g: 1, age: .6, muscle: .5, weight: .32, metres: 1.8, hairCol: [.16, .11, .08], hair: { style: 'short', len: .6 }, beard: 0,
    brow: { thick: .6, arch: .55 },
    dress: { tunic: [.78, .72, .6], trousers: [.2, .18, .16], boots: [.22, .14, .09], belt: [.22, .14, .09], waistcoat: [.55, .4, .17], waistcoatLeather: false, tankard: [.66, .67, .68],
      coat: [.5, .12, .1], coatOpen: true, coatLen: .4, coatTrim: [.7, .54, .24] } },
  // dark hair, loose to the shoulders (to the waist it was 215k triangles of hair); the black hooded cloak, hood down, on a round brooch; grey wool under it
  Niamh: { people: 'gatelander', g: 0, age: .68, muscle: .55, weight: .4, metres: 1.7, hairCol: [.1, .08, .07], hair: { style: 'loose', len: .45 },
    dress: { tunic: [.42, .42, .4], skirtColor: [.28, .26, .2], boots: [.22, .14, .09], belt: [.22, .14, .09],
      cloak: [.1, .1, .11], cloakLen: .9, hood: 'down', brooch: [.6, .6, .62], lantern: [.17, .16, .15] } },
  // a long white braid over the shoulder, the deep red wrap with its woven border
  Áine: { people: 'gatelander', g: 0, age: .88, muscle: .25, weight: .42, metres: 1.58, hairCol: [.9, .89, .87], hair: { style: 'plait', len: .85 }, pose: { stoop: .3 },
    dress: { tunic: [.8, .76, .66], skirtColor: [.3, .26, .22], boots: [.3, .2, .13], belt: [.36, .25, .16],
      cloak: [.45, .1, .08], cape: true, cloakLen: .9, brooch: [.42, .43, .45], cloakHem: [.2, .28, .45], staff: [.45, .33, .2], staffMake: 'hazel' } },
  // Session 2103 (L2, OG-053 kept over OG-092; Michael's 10 B): the Royal Herald at Ironhaven, 150 years in the post and afraid to die, so
  // older and frailer than the sheet's vigorous fifty: Old Blood (short and slight, grey-pale), his black gone to iron grey, a short beard,
  // a stoop on the carved staff of his people. The herald's dress in the Crown's crimson and gold (canon §1.5): a crimson robe to the
  // ankle, a gold cord at the waist, a short crimson shoulder cape with a gold border, and the gold wheel-and-compass brooch at the
  // shoulder. His marks barely past the wrist (`marks`), where the robe's sleeve hides them, as he has hidden them for a century and a half;
  // the face drawn thin (`face`: no fat, the cheekbones up, the jaw and neck narrowed), since the old-age targets alone left it heavy
  Aldwyn: { people: 'oldblood', fixed: true, g: 1, age: .95, muscle: .22, weight: .24, metres: 1.6, hairCol: [.64, .63, .61], hair: { style: 'short', len: .55 }, beard: .25,
    brow: { thick: .55, arch: .35 }, pose: { stoop: .6 }, marks: .05, face: { 'head-fat': -.8, 'head-oval': .5, 'l-cheek-bones': .6, 'r-cheek-bones': .6, 'chin-width': -.3, 'neck-scale-horiz': -.4 },
    dress: { tunic: [.46, .08, .07], robe: [.46, .08, .07], skirtColor: [.46, .08, .07], boots: [.18, .12, .09], cord: [.72, .55, .2],
      cloak: [.5, .09, .08], cape: true, cloakLen: .5, cloakHem: [.72, .55, .2], brooch: [.78, .6, .22], broochMake: 'herald', staff: [.24, .19, .15], staffMake: 'carved' },
    // Session 2113 (OG-053's second outfit, the travelling scholar): a charcoal coat to the shin with its hood down, over a dark tunic and
    // trousers, belted, the satchel on the left hip on its strap over the right shoulder, the same staff. `castGenome(name, { outfit })`
    outfits: { travel: { tunic: [.3, .27, .25], trousers: [.17, .16, .15], boots: [.16, .11, .08], belt: [.2, .14, .1], coat: [.21, .21, .22], coatLen: .9, coatHood: 'down',
      satchel: [.34, .22, .13], staff: [.24, .19, .15], staffMake: 'carved', astrolabe: [.72, .55, .26], maps: [.8, .72, .55],
      penner: [.3, .19, .11], seal: [.62, .45, .24] },
    // Session 2135 (OG-053's third outfit, the private study): the cream undertunic to the floor, belted, under the red over-robe worn
    // open to the ankle and edged in gold, house shoes, no staff indoors; his tooled journal shut in his right hand, the wheel on its covers
    study: { tunic: [.82, .76, .62], skirtColor: [.82, .76, .62], skirt: 'long', belt: [.3, .18, .1], boots: [.2, .13, .09], coat: [.5, .1, .08], coatOpen: true, coatLen: 1,
      coatTrim: [.72, .55, .2], book: [.32, .15, .09] } } },
  // Session 2307 (L2, OG-006; Michael's B on #1611, "one tell each"): the quest writer's five from *The Underworld*, as the concept
  // artist's `underworld.js` drew them at B, so that each wears the sheet's body the day the draft's people are placed. Each reads at
  // meeting distance and none reads as criminal. Philo's lenses on his brow and Siadhal's tin shuttle are owed pieces of the kit.
  // Philo, the fence at Port Blackhand: an Aurennais lens-grinder, lean and quick, olive; the grinder's leather apron, sleeves rolled, his
  // lenses pushed up on his brow (Session 2307)
  Philo: { people: 'aurennais', g: 1, age: .5, muscle: .45, weight: .3, metres: 1.74, hairCol: [.1, .07, .05], hair: { style: 'short', len: .4 }, beard: .35,
    dress: { tunic: [.6, .5, .36], trousers: [.34, .26, .18], sandals: [.4, .28, .18], belt: [.4, .28, .18], apron: [.36, .24, .14], apronLeather: true, sleevesRolled: true,
      lenses: [.62, .46, .2] } },
  // Uallach, the broker in Aurenne's capital: Old Blood, small, very still; dark layers over undyed linen, the marks at both wrists
  Uallach: { people: 'oldblood', fixed: true, g: 0, age: .62, muscle: .3, weight: .32, metres: 1.56, hairCol: [.05, .05, .06], hair: { style: 'braid', len: .8 }, marks: .3,
    dress: { tunic: [.62, .58, .5], skirtColor: [.12, .11, .13], boots: [.14, .11, .09], belt: [.16, .12, .1], shoulderWrap: [.1, .09, .12], shoulderWrapSide: 'R',
      dots: [.32, .1, .1], dotsStyle: 'powder', amulet: [.46, .46, .44] } },
  // Brógán, the black market off carts on the Gatelands' river at night: broad, wet to the knee; a short oilskin, a shuttered lantern
  Brógán: { people: 'gatelander', g: 1, age: .55, muscle: .7, weight: .72, metres: 1.78, hairCol: [.36, .2, .1], hair: { style: 'short', len: .5 }, beard: .8,
    dress: { tunic: [.38, .36, .3], trousers: [.2, .19, .17], boots: [.12, .1, .08], belt: [.22, .14, .09], coat: [.13, .14, .1], coatLen: .45, coatTrim: [.1, .1, .08],
      lantern: [.2, .2, .2] } },
  // Eadburh Two-Purses, the duellist for hire at Caer Slige's yard: Markish, tall, ash-blond, a scar through her left eyebrow, the two
  // purses at her belt, the sword in her fist (Mark duels are legal, so she works in the open)
  Eadburh: { people: 'markman', g: 0, age: .45, muscle: .78, weight: .42, metres: 1.84, hairCol: [.72, .66, .52], hair: { style: 'plait', len: .6 }, scar: 'L',
    dress: { tunic: [.3, .14, .1], trousers: [.18, .17, .16], boots: [.16, .11, .08], belt: [.22, .14, .09], bands: [.5, .12, .1], bandsMotif: [.16, .22, .46],
      vambrace: [.3, .2, .12], vambraceKind: 'leather', sword: [.42, .43, .45], swordMake: 'norse', skirt: 'short', purses: [.22, .14, .09] } },
  // Siadhal, the highwayman-pilgrim on a moor road: Gatelander, thin; a pilgrim's hooded cloak over a highwayman's leather, the staff,
  // the tin shuttle on its cord (Session 2307)
  Siadhal: { people: 'gatelander', g: 1, age: .4, muscle: .5, weight: .28, metres: 1.8, hairCol: [.22, .14, .08], hair: { style: 'short', len: .55 }, beard: .45,
    dress: { tunic: [.3, .26, .2], trousers: [.2, .17, .14], boots: [.18, .12, .08], belt: [.22, .14, .09], waistcoat: [.26, .16, .1], waistcoatLeather: true,
      cloak: [.34, .3, .24], cloakLen: .95, hood: 'up', brooch: [.62, .62, .6], staff: [.4, .3, .2], staffMake: 'hazel', sword: [.42, .43, .45], swordMake: 'falchion',
      shuttle: [.62, .62, .6] } },
  // Session 2414 (L2, OG-051; Michael's B on #1704, "the sheet's faces"): the quest writer's five *Travellers*, who move from place to place by
  // the game-week, as the concept artist's `travellers.js` drew them at B, each recognisable across a square without a pack. The ram's skull
  // on Tid's pack frame and Elidan's reliquary, laid on after the build in the prototype, are pieces of the kit now (`packSkull`, `reliquary`).
  // Zahra al-Mahdi, the navigator, on the quay of one of Aurenne's three largest ports: dark, long locs, gold hoops and the coin necklace; a
  // navy coat open over cream, trimmed in cream; the brass astrolabe at her belt, the satchel with its roll of charts
  Zahra: { people: 'aurennais', g: 0, age: .42, muscle: .5, weight: .35, metres: 1.72, hairCol: [.04, .03, .03], hair: { style: 'braids', len: .95 }, skin: [.3, .19, .12],
    dress: { tunic: [.82, .77, .64], trousers: [.16, .14, .14], boots: [.2, .14, .1], belt: [.22, .14, .09], coat: [.06, .08, .2], coatLen: .82, coatTrim: [.82, .77, .64], coatOpen: true,
      earrings: [.74, .56, .2], necklace: [.74, .56, .2], astrolabe: [.62, .46, .2], satchel: [.4, .26, .14], maps: [.82, .74, .56] } },
  // Tidwulf, called Tid, the hunter, at the inn door of the Mark's town nearest a living lair: broad and scarred, braided and bearded; a
  // fur-collared coat, leg wraps, the Mark's pack frame with a ram's horned skull lashed to its bundle (his wolf is the creature kit's)
  Tidwulf: { people: 'markman', g: 1, age: .5, muscle: .85, weight: .55, metres: 1.88, hairCol: [.5, .36, .2], hair: { style: 'plait', len: .7 }, beard: .9, scar: 'R',
    dress: { tunic: [.34, .28, .2], trousers: [.2, .18, .16], boots: [.16, .11, .08], belt: [.22, .14, .09], coat: [.24, .17, .11], coatLen: .7, coatFur: [.46, .4, .32],
      legWraps: [.36, .32, .26], backpack: [.4, .32, .24], backpackKind: 'frame', packSkull: [.8, .74, .6] } },
  // Sister Elidan, of the shrines, a week in the church of one Gatelands town in four: an older face; a cream robe under the long crimson
  // scapular, a crimson cord; a lit lantern in her right fist and the reliquary at her left hip
  Elidan: { people: 'gatelander', g: 0, age: .72, muscle: .35, weight: .5, metres: 1.62, hairCol: [.56, .52, .48], hair: { style: 'bun', len: .6 },
    dress: { tunic: [.82, .77, .64], robe: [.82, .77, .64], tabard: [.46, .06, .07], tabardLen: .85, cord: [.46, .06, .07], boots: [.2, .15, .1], belt: [.22, .14, .09],
      lantern: [.22, .22, .22], reliquary: [.3, .19, .1] } },
  // Cuimín, the reader, one of the awake (§10a), at the door of the nearest gate with a warm stone: Old Blood, slight, the hair gone white
  // with the Cold and the marks up to the face; dark grey layers, a grey shoulder wrap, a thin silver circlet
  Cuimín: { people: 'oldblood', fixed: true, g: 1, age: .8, muscle: .3, weight: .22, metres: 1.6, hairCol: [.86, .86, .84], hair: { style: 'loose', len: .7 }, beard: .2, marks: .95,
    dress: { tunic: [.3, .3, .32], trousers: [.2, .2, .22], boots: [.14, .11, .09], belt: [.16, .12, .1], shoulderWrap: [.42, .41, .4], circlet: [.74, .74, .72] } },
  // Markos Serra, the patron, on the counting-house steps of Aurenne's capital: a dark beard; a wine velvet coat open over cream, trimmed
  // in gold, gold at the ears, a gold cup in his fist
  Markos: { people: 'aurennais', g: 1, age: .55, muscle: .4, weight: .62, metres: 1.76, hairCol: [.06, .04, .03], hair: { style: 'short', len: .5 }, beard: .9, skin: [.6, .43, .3],
    dress: { tunic: [.82, .77, .64], trousers: [.1, .08, .08], boots: [.12, .08, .06], belt: [.12, .08, .06], coat: [.3, .04, .09], coatLen: .8, coatTrim: [.74, .56, .2], coatOpen: true,
      tankard: [.74, .56, .2], earrings: [.74, .56, .2] } },
  // The strange and the legendary, I (the quest writer's draft of 22 Nov, unapproved; Michael's C on #1911, OG-054 as drawn: the concept
  // artist's `strange.js` level c, Session 2759). The Veiled Merchant, one of the awake, who sells back what you sold anywhere: tall, his
  // people never shown (Aurennais in his speech), a cream head-wrap with its veil drawn across the face and a featureless gold mask over it
  // but for the eyes, a long cream coat trimmed in gold, pale gloves, a gold chain
  Veiled: { people: 'aurennais', g: 1, age: .5, muscle: .4, weight: .3, metres: 1.9, skin: [.2, .12, .08], hairCol: [.05, .04, .035], hair: { style: 'short', len: .3 }, beard: 0,
    dress: { robe: [.09, .1, .26], tunic: [.09, .1, .26], skirt: 'long', gownBorder: [.85, .66, .3], robeBorder: true, cord: [.74, .56, .2], trousers: [.08, .08, .14], boots: [.14, .11, .09],
      cloak: [.84, .79, .66], cloakDots: [.8, .6, .24], cloakLen: .8, hood: 'up', brooch: [.74, .56, .2], gloves: [.86, .84, .78], glovesKind: 'leather', mask: 'gold', necklace: [.74, .56, .2], necklaceDrop: .2 } },
  // Fiontán, the pilgrim in the brass face (Session 2761): a Gatelander, tall and stooped, a chronicler a day behind you on the road. At c,
  // OG-054's construct, its corrections kept (a man, not a made thing): the riveted brass face with the eyes lit, the hands in brass, an undyed
  // robe under a madder sash, the straw hat, the hazel staff and the wicker creel; the ledger strapped to the creel and the wheel at the breast (Session 2764), and twelve patches on the robe (Session 2769)
  // OG-054's three layers (Session 2941): the robe madder under a gold border at the neck, cuffs and hem, a cream cloak worn over the
  // shoulders with a gold hem, the sash gold; the staff the pilgrim's, hazel under a brass ring of eight spokes round a brass orb, three charms hung from it;
  // the cloak worn over the shoulders' fronts (Session 2963, the critic's 3 Dec note: at 1.3 it hung as two boards down his sides), its
  // right side hung from behind the shoulder, clear of the staff's forearm
  Fiontán: { people: 'gatelander', g: 1, age: .62, muscle: .45, weight: .3, metres: 1.86, hairCol: [.32, .3, .28], hair: { style: 'short', len: .4 }, beard: 0, pose: { stoop: .16 },
    dress: { robe: [.42, .09, .08], robeBorder: true, gownBorder: [.74, .56, .2], cloak: [.84, .79, .66], cloakLen: .9, cloakBack: 1.0, cloakHem: [.74, .56, .2], cord: [.4, .32, .22], sash: [.74, .56, .2], sashPrint: false, boots: [.22, .15, .1], hat: [.8, .7, .45], hatKind: 'straw', staff: [.4, .3, .2], staffMake: 'pilgrim',
      backpack: [.5, .4, .26], backpackKind: 'creel', mask: 'construct', gloves: [.62, .46, .2], glovesKind: 'sheet',
      packLedger: [.26, .12, .07], wheel: [.62, .46, .2], patches: 12, cloakPatches: 8 } },
  // Bláthnat, the Rooted One (Session 2774): Old Blood, small and old, sat at the foot of the oldest elm by a Gatelands shrine since the elm
  // was a switch. At c, OG-054 as drawn (Michael's C on #1911): the skin green-grey, the hair dark with moss in it and loose to the waist,
  // the marks to the elbow, a moss-green tunic and trousers, barefoot, seated on the root (D.seat: the place gives the seat) with a
  // wool blanket over her knees (D.lap) and her hands on it; the ivy over her shoulders, her hair and the wool (D.ivy, Session 2782), and three bluebirds, on her shoulders and the wool (D.birds, Session 2783), and the twigs from her shoulders (D.twigs, Session 2789);
  // bark over her hands and feet, up her arms and legs past the elbow and the knee, up the neck and round the face (`bark`, Session 2944)
  // and her tunic sleeveless (Session 2960; rolled to the elbow in Session 2955), so the bark shows up the whole arm, as OG-054's arms are bark
  Bláthnat: { people: 'oldblood', fixed: true, g: 0, age: .97, muscle: .3, weight: .2, metres: 1.5, skin: [.3, .37, .27], hairCol: [.1, .14, .06], hair: { style: 'loose', len: .85 }, marks: .3, bark: .75,
    dress: { tunic: [.24, .25, .14], trousers: [.2, .2, .12], sleeveless: true, seat: true, lap: [.24, .3, .2], ivy: [.16, .34, .09], birds: 3, twigs: [.27, .21, .15] } } };
// a cast member's genome: their name's roll, then the sheet. `o.people` keeps a people the caller already knows (Corwin's), unless the
// sheet's is `fixed` (Aldwyn's Old Blood, which the game's Gatelander driver does not know; Session 2103); `o.outfit` dresses them in one of
// their sheet's other outfits in place of the first (Aldwyn's `travel`, Session 2113; `study`, Session 2135), the same face and body
export function castGenome(name, o = {}) {
  const C = CAST[name]; if (!C) return null; const people = !C.fixed && o.people && PEOPLES[o.people] ? o.people : C.people;
  const G = rollGenome('cast:' + name, { people, g: C.g });
  for (const k of ['age', 'muscle', 'weight', 'hairCol', 'beard', 'skin']) if (C[k] != null) G[k] = Array.isArray(C[k]) ? C[k].slice() : C[k];
  G.hair = { ...C.hair }; if (C.brow) G.brow = { ...C.brow }; if (C.face) G.face = { ...(G.face || {}), ...C.face }; G.pose = { ...(G.pose || {}), stoop: 0, ...(C.pose || {}) }; G.scar = C.scar || null; G.bark = C.bark || 0; G.marks = people === 'oldblood' ? C.marks ?? G.marks : null;
  G.dress = { ...Object.fromEntries(GARMENTS.map(k => [k, null])), ...DRESS_FLAGS, skirt: C.g ? 'short' : 'long', ...JSON.parse(JSON.stringify(C.outfits?.[o.outfit] || C.dress)) };
  G.height = heightFor(G, C.metres); G.cast = name; return G;
}
