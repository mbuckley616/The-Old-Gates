/* global THREE */
// Bodies built in code: a skeleton, and one skinned mesh made of ringed tubes with weights blended across the joints.
// A figure faces -Z, its right hand is at +X, and it stands 1.8 tall before its root is scaled.
import { footed } from '../render/feet.js';
import { lambert, RIM, mergeGeos } from '../render/shared.js';
import { gearHeld, gearHood, gearHand, gearLeg, gearCoat } from './gear.js';   /* the better gear's own shapes (Session 3591) */

export const HUMAN_BONES = [
  ['hips', null, 0, 0.98, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.27, 0], ['neck', 'chest', 0, 1.5, 0], ['head', 'neck', 0, 1.58, 0],
  ['armR', 'chest', 0.2, 1.435, 0], ['foreR', 'armR', 0.2, 1.155, 0], ['handR', 'foreR', 0.2, 0.895, 0],
  ['armL', 'chest', -0.2, 1.435, 0], ['foreL', 'armL', -0.2, 1.155, 0], ['handL', 'foreL', -0.2, 0.895, 0],
  ['thighR', 'hips', 0.095, 0.94, 0], ['shinR', 'thighR', 0.095, 0.51, 0], ['footR', 'shinR', 0.095, 0.085, 0], ['toeR', 'footR', 0.095, 0.03, -0.12],
  ['thighL', 'hips', -0.095, 0.94, 0], ['shinL', 'thighL', -0.095, 0.51, 0], ['footL', 'shinL', -0.095, 0.085, 0], ['toeL', 'footL', -0.095, 0.03, -0.12],
];

const _c = new THREE.Color();
export class Builder {
  constructor(defs) {
    this.idx = {}; defs.forEach((d, i) => (this.idx[d[0]] = i));
    this.pos = []; this.col = []; this.si = []; this.sw = []; this.ind = [];
    /* what each corner was made as part of (see piece, below): bookkeeping beside the shape, which it does not touch */
    this.tag = null; this.tags = [];
  }
  vert(x, y, z, col, w) {
    if (this.xf) { const p = this.xf(x, y, z); x = p[0]; y = p[1]; z = p[2]; }
    const n = this.pos.length / 3;
    this.pos.push(x, y, z); this.tags.push(this.tag);
    _c.set(col); this.col.push(_c.r, _c.g, _c.b);
    const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
    let sum = 0;
    for (let i = 0; i < w.length && i < 8; i += 2) { a[i / 2] = this.idx[w[i]]; b[i / 2] = w[i + 1]; sum += w[i + 1]; }
    this.si.push(...a); this.sw.push(b[0] / sum, b[1] / sum, b[2] / sum, b[3] / sum);
    return n;
  }
  // rings: [{p:[x,y,z], ru, rv, w:[bone,weight,...] | (cos,sin)=>[...], c:hex}], swept along their centres. o.t, if given,
  // says what each ring is part of by its place in the list (a sleeve's rings are the coat's and its hand's are not)
  tube(rings, o = {}) {
    const u = o.u || [1, 0, 0], v = o.v || [0, 0, 1], seg = o.seg || 10, first = [], was = this.tag, tagOf = (ri) => (o.t ? o.t(ri) : was);
    const a = rings[0].p, b = rings[rings.length - 1].p;
    const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
    const flip = cx * (b[0] - a[0]) + cy * (b[1] - a[1]) + cz * (b[2] - a[2]) < 0;
    rings.forEach((r, ri) => {
      first.push(this.pos.length / 3); this.tag = tagOf(ri);
      for (let k = 0; k < seg; k++) {
        const th = (k / seg) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
        const rv = s < 0 && r.rvF !== undefined ? r.rvF : r.rv;
        const w = typeof r.w === 'function' ? r.w(c, s) : r.w;
        this.vert(r.p[0] + u[0] * c * r.ru + v[0] * s * rv, r.p[1] + u[1] * c * r.ru + v[1] * s * rv, r.p[2] + u[2] * c * r.ru + v[2] * s * rv, r.c, w);
      }
      if (ri > 0) {
        const p0 = first[ri - 1], p1 = first[ri];
        for (let k = 0; k < seg; k++) {
          const k1 = (k + 1) % seg, A = p0 + k, B = p0 + k1, C = p1 + k, D = p1 + k1;
          if (flip) this.ind.push(A, C, B, B, C, D); else this.ind.push(A, B, C, B, D, C);
        }
      }
    });
    const cap = (ri, rev) => {
      this.tag = tagOf(ri);
      const r = rings[ri], w = typeof r.w === 'function' ? r.w(0, 0) : r.w, c = this.vert(r.p[0], r.p[1], r.p[2], r.capC || r.c, w), p = first[ri];
      for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) this.ind.push(c, p + k1, p + k); else this.ind.push(c, p + k, p + k1); }
    };
    if (o.cap !== false && o.cap !== 'end') cap(0, !flip);
    if (o.cap !== false && o.cap !== 'start') cap(rings.length - 1, flip);
    this.tag = was;
    return this;
  }
  ellipsoid(c, r, col, w, o = {}) {
    const ws = o.ws || 8, hs = o.hs || 6, base = this.pos.length / 3, keep = o.keep;
    const pts = [];
    for (let j = 0; j <= hs; j++) for (let i = 0; i < ws; i++) {
      const ph = (j / hs) * Math.PI, th = (i / ws) * Math.PI * 2;
      const x = c[0] + Math.sin(ph) * Math.cos(th) * r[0], y = c[1] + Math.cos(ph) * r[1], z = c[2] + Math.sin(ph) * Math.sin(th) * r[2];
      pts.push([x, y, z]); this.vert(x, y, z, typeof col === 'function' ? col(x, y, z) : col, typeof w === 'function' ? w(x, y, z) : w);
    }
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) {
      const i1 = (i + 1) % ws, A = j * ws + i, B = j * ws + i1, C = (j + 1) * ws + i, D = (j + 1) * ws + i1;
      if (keep) { const m = [(pts[A][0] + pts[D][0]) / 2, (pts[A][1] + pts[D][1]) / 2, (pts[A][2] + pts[D][2]) / 2]; if (!keep(m[0], m[1], m[2])) continue; }
      this.ind.push(base + A, base + B, base + C, base + B, base + D, base + C);
    }
    return this;
  }
  box(c, h, col, w, yaw = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), base = this.pos.length / 3;
    for (let k = 0; k < 8; k++) {
      const x = (k & 1 ? 1 : -1) * h[0], y = (k & 2 ? 1 : -1) * h[1], z = (k & 4 ? 1 : -1) * h[2];
      this.vert(c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs, col, w);
    }
    const f = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5];
    for (const i of f) this.ind.push(base + i);
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ind);
    g.computeVertexNormals();
    return g;
  }
  // The triangles whose three corners were all made under one tag, as a shape of their own, standing as it was built and
  // with no bones: a thing that is worn, off the body (wornPiece, below). Nothing, if no triangle has the tag.
  piece(tag, move) {
    const at = new Map(), pos = [], col = [], ind = [];
    for (let i = 0; i < this.ind.length; i += 3) {
      const tri = [this.ind[i], this.ind[i + 1], this.ind[i + 2]];
      if (tri.some((v) => this.tags[v] !== tag)) continue;
      for (const v of tri) {
        if (!at.has(v)) { at.set(v, pos.length / 3); const q = [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]]; pos.push(...(move ? move(q) : q)); col.push(this.col[v * 3], this.col[v * 3 + 1], this.col[v * 3 + 2]); }
        ind.push(at.get(v));
      }
    }
    if (!ind.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ind); g.computeVertexNormals();
    return g;
  }
}

export function makeSkeleton(defs) {
  const bones = {}, list = [], rest = {};
  for (const [name, parent, x, y, z] of defs) {
    const b = new THREE.Bone(); b.name = name;
    rest[name] = new THREE.Vector3(x, y, z);
    if (parent) { b.position.copy(rest[name]).sub(rest[parent]); bones[parent].add(b); } else b.position.copy(rest[name]);
    bones[name] = b; list.push(b);
  }
  return footed({ bones, list, rest, root: list[0] }, defs);   /* the dark under its feet (render/feet.js; Session 3654) */
}

// one material per body, so each can flash when struck and glow when it should; they share one program
export function bodyMaterial() {
  const flash = { value: 0 }, tint = { value: new THREE.Color(1, 1, 1) }, glow = { value: new THREE.Color(0, 0, 0) };
  const m = lambert({ vertexColors: true }, {
    key: 'body', uniforms: { uFlash: flash, uTint: tint, uGlow: glow },
    fpars: '#define RIM_K 0.28\nuniform float uFlash; uniform vec3 uTint; uniform vec3 uGlow;',
    fcolor: 'diffuseColor.rgb *= uTint;',
    flight: RIM + 'outgoingLight = mix(outgoingLight, vec3(1.6, 1.25, 0.9), uFlash) + uGlow;',
  });
  m.userData = { flash, tint, glow };
  return m;
}

const mirror = (rings, from, to) => rings.map((r) => ({ ...r, p: [-r.p[0], r.p[1], r.p[2]], w: typeof r.w === 'function' ? r.w : r.w.map((x) => (typeof x === 'string' ? x.replace(from, to) : x)) }));

// A person. spec: { skin, hair, hairStyle, tunic, trousers, boots, leather, bulk, shoulders, skirt:'tunic'|'long'|null, hood, beard, armour, eyes }; and what is
// worn over it (backlog 1.12): helm, helmC, helmTrim (see helm()), gauntlet, greaves, greavesTrim, each a colour; surcoat,
// a sleeveless coat of that colour over the armour from the collar to the knee, hemmed in trim, with the armour's hem
// showing under it; mantle, a short cape of that colour over the shoulders, edged in trim (the Crown's, OG-048). For
// what is no longer a person (backlog 1.11, drawn and put to Michael): hollow, a hood with nothing in it but two slits of
// that colour (it needs hood); reach, the arms that much longer from the shoulder; claws, three bone claws on each hand;
// tatters, a long skirt's hem torn into hanging strips of that colour. Drawn again from his note of 11 Dec ("flowing cloth
// material, and the face needs to be more than just 2 slits of light. It should also float a few feet off of the
// ground"): float, nothing below the waist (no legs, feet, belt or skirt: the cloth of a Shroud, cape.js, hangs there);
// gaunt, a face of that colour deep in the hollow hood, long and fleshless, sunk sockets with a point of the hollow's
// light far back in each (in place of the two slits) and the jaw hung open
// What is worn is marked as it is made, each by its slot's name in game/state.js: 'body', the coat from the collar to the hem
// with its sleeves, pauldrons and mantle; 'head', the helm; 'hands', the gauntlets' cuffs; 'legs', the greaves and their
// cops. The marks change nothing of the body: they are what wornPiece (below) takes a piece off it by.
function humanShape(spec = {}) {
  const s = { skin: 0xc9966f, hair: 0x3a2618, tunic: 0x41586b, trousers: 0x2c2a27, boots: 0x3d2a1a, leather: 0x5c4024, trim: 0xa88a4a, bulk: 1, shoulders: 1, skirt: 'tunic', hairStyle: 'short', eyes: 0x14100c, ...spec };
  const B = new Builder(HUMAN_BONES), k = s.bulk, sh = s.shoulders, span = s.span || 1 /* the shoulder joints set wider than `shoulders` alone puts them, for a chest that `bulk` has made broader than its own shoulders (the Outlaw Chief; Session 3537) */, ax = 0.2 * sh * span;
  const defs = HUMAN_BONES.map((d) => d.slice());
  const RE = s.reach || 1, ry = (y) => (y < 1.435 ? 1.435 - (1.435 - y) * RE : y);
  for (const d of defs) if (/^(arm|fore|hand)/.test(d[0])) { d[2] *= sh * span; d[3] = ry(d[3]); }
  const A = s.armour ? s.armour : s.tunic, T = s.surcoat || A, sleeve = s.sleeve || s.tunic;
  /* rags (Session 3635; his note of 26 Dec 2026, "the default clothing looks too much like armor"): what a new character
     wakes in, and what shows wherever nothing is worn. Each part is the rags' own only until a piece is worn over it: the
     shirt (a frayed hem, a cord for a belt, a patch) until there is `armour`, the bare forearm until a bracer or a
     gauntlet, the torn trouser, bare ankle and bound foot until greaves. Only the player's look has it (HERO, player.js) */
  const ragBody = !!s.rags && !s.armour && !s.surcoat, ragArm = !!s.rags && !s.bracer && !s.gauntlet, ragLeg = !!s.rags && !s.greaves;
  const shade = (c, f) => (Math.min(255, Math.round(((c >> 16) & 255) * f)) << 16) | (Math.min(255, Math.round(((c >> 8) & 255) * f)) << 8) | Math.min(255, Math.round((c & 255) * f));

  // torso and neck
  B.tube([
    { p: [0, 0.87, 0], ru: 0.13 * k, rv: 0.098 * k, w: ['hips', 1], c: s.trousers },
    { p: [0, 0.93, 0], ru: 0.158 * k, rv: 0.112 * k, w: ['hips', 1], c: s.trousers },
    { p: [0, 1.0, 0], ru: 0.156 * k, rv: 0.11 * k, w: ['hips', 1], c: T },
    { p: [0, 1.07, 0], ru: 0.14 * k, rv: 0.1 * k, w: ['hips', 0.5, 'spine', 0.5], c: T },
    { p: [0, 1.16, 0], ru: 0.146 * k, rv: 0.104 * k, w: ['spine', 1], c: T },
    { p: [0, 1.26, 0], ru: 0.168 * k * sh, rv: 0.118 * k, w: ['spine', 0.4, 'chest', 0.6], c: T },
    { p: [0, 1.36, 0], ru: 0.186 * k * sh, rv: 0.128 * k, w: ['chest', 1], c: T },
    { p: [0, 1.43, 0], ru: 0.18 * k * sh, rv: 0.12 * k, w: ['chest', 1], c: T },
    { p: [0, 1.478, 0], ru: 0.125 * sh, rv: 0.094, w: ['chest', 1], c: A },
    { p: [0, 1.5, 0], ru: 0.07, rv: 0.066, w: ['chest', 0.6, 'neck', 0.4], c: A },
    { p: [0, 1.508, 0], ru: 0.056, rv: 0.058, w: ['chest', 0.5, 'neck', 0.5], c: s.skin },
    { p: [0, 1.57, -0.004], ru: 0.05, rv: 0.054, w: ['neck', 0.6, 'head', 0.4], c: s.skin },
  ], { seg: 12, t: (i) => (i >= 2 && i <= 9 ? 'body' : null) });

  // head and face, a little larger than life
  const H = ['head', 1], HS = s.headScale || 1.14, hollow = !!(s.hollow && s.hood), hd0 = hollow ? 0x070606 : s.skin;
  B.xf = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS];
  B.tube([
    { p: [0, 1.548, -0.014], ru: 0.02, rv: 0.024, w: H, c: hd0 },
    { p: [0, 1.565, -0.01], ru: 0.046, rv: 0.056, w: H, c: hd0 },
    { p: [0, 1.6, -0.005], ru: 0.063, rv: 0.076, w: H, c: hd0 },
    { p: [0, 1.645, 0], ru: 0.073, rv: 0.088, w: H, c: hd0 },
    { p: [0, 1.69, 0.004], ru: 0.078, rv: 0.095, w: H, c: hd0 },
    { p: [0, 1.74, 0.008], ru: 0.075, rv: 0.092, w: H, c: hd0 },
    { p: [0, 1.782, 0.01], ru: 0.058, rv: 0.074, w: H, c: hd0 },
    { p: [0, 1.805, 0.01], ru: 0.026, rv: 0.034, w: H, c: hd0 },
  ], { seg: 12 });
  if (!s.skull && !hollow) {
    B.ellipsoid([0, 1.648, -0.09], [0.013, 0.022, 0.017], s.skin, H, { ws: 6, hs: 4 });
    for (const sx of [1, -1]) {
      B.ellipsoid([0.031 * sx, 1.69, -0.083], [0.012, 0.009, 0.007], s.eyes, H, { ws: 6, hs: 4 });
      B.box([0.031 * sx, 1.712, -0.087], [0.016, 0.0035, 0.005], s.hair, H, 0.12 * sx);
      B.ellipsoid([0.078 * sx, 1.668, 0.006], [0.008, 0.022, 0.014], s.skin, H, { ws: 5, hs: 4 });
    }
    B.box([0, 1.61, -0.076], [0.017, 0.0028, 0.004], 0x7a4a3c, H);
  }
  const face = (x, y, z) => !(z < -0.028 && y < 1.742 - Math.abs(x) * 0.12);
  if (hollow) {
    /* deeper and drawn forward, so the dark inside sits back from its rim */
    B.ellipsoid([0, 1.7, 0.0], [0.118, 0.155, 0.14], s.hood, (x, y) => (y < 1.6 ? ['chest', 0.6, 'head', 0.4] : H), { ws: 12, hs: 8, keep: (x, y, z) => !(z < -0.07 && y < 1.76 && y > 1.55) });
    B.tube([
      { p: [0, 1.6, 0.01], ru: 0.115, rv: 0.12, w: ['head', 0.5, 'chest', 0.5], c: s.hood },
      { p: [0, 1.52, 0.01], ru: 0.18 * sh, rv: 0.135, w: ['chest', 1], c: s.hood },
      { p: [0, 1.42, 0.005], ru: 0.225 * sh, rv: 0.15, w: ['chest', 1], c: s.hood },
    ], { seg: 12, cap: false });
  } else if (s.hood) {
    B.ellipsoid([0, 1.69, 0.016], [0.1, 0.13, 0.118], s.hood, (x, y) => (y < 1.6 ? ['chest', 0.6, 'head', 0.4] : H), { ws: 12, hs: 8, keep: (x, y, z) => !(z < -0.045 && y < 1.77 && y > 1.57) });
    B.tube([
      { p: [0, 1.6, 0.01], ru: 0.1, rv: 0.105, w: ['head', 0.5, 'chest', 0.5], c: s.hood },
      { p: [0, 1.52, 0.01], ru: 0.17 * sh, rv: 0.125, w: ['chest', 1], c: s.hood },
      { p: [0, 1.44, 0.005], ru: 0.215 * sh, rv: 0.142, w: ['chest', 1], c: s.hood },
    ], { seg: 12, cap: false });
  } else if (s.hairStyle !== 'bald') {
    /* under a helm only what hangs below it is drawn: the crown and the fringe would come through it */
    if (!s.helm) B.ellipsoid([0, 1.716, 0.014], [0.088, 0.104, 0.108], s.hair, H, { ws: 12, hs: 8, keep: face });
    if (!s.helm) B.ellipsoid([0.012, 1.762, -0.058], [0.062, 0.03, 0.04], s.hair, H, { ws: 8, hs: 4 });
    if (s.hairStyle === 'long' || s.hairStyle === 'tail') B.ellipsoid([0, 1.62, 0.05], [0.078, 0.11, 0.062], s.hair, ['head', 0.7, 'chest', 0.3], { ws: 10, hs: 6, keep: (x, y, z) => z > 0.0 });
    if (s.hairStyle === 'tail') B.ellipsoid([0, 1.5, 0.085], [0.035, 0.12, 0.035], s.hair, ['chest', 0.6, 'head', 0.4], { ws: 6, hs: 5 });
    if (s.hairStyle === 'bun') B.ellipsoid([0, 1.76, 0.085], [0.045, 0.045, 0.045], s.hair, H, { ws: 8, hs: 5 });
  }
  if (hollow && s.gaunt) {
    /* the face: long, the cheeks fallen in under the bone, sat back in the hood's dark. Only its front half is made */
    const g = s.gaunt, sunk = new THREE.Color(g).multiplyScalar(0.45).getHex(), pit = 0x050404, fr = (x, y, z) => z < -0.01;
    B.ellipsoid([0, 1.652, -0.03], [0.052, 0.108, 0.064], g, H, { ws: 12, hs: 9, keep: fr });
    for (const sx of [1, -1]) {
      B.ellipsoid([0.023 * sx, 1.688, -0.08], [0.019, 0.016, 0.012], pit, H, { ws: 8, hs: 5 });
      B.ellipsoid([0.036 * sx, 1.615, -0.072], [0.012, 0.036, 0.012], sunk, H, { ws: 6, hs: 5 });
    }
    B.ellipsoid([0, 1.578, -0.08], [0.012, 0.03, 0.012], pit, H, { ws: 8, hs: 6 });
  }
  /* (beardFull: the same beard grown down to the collar; a player's choice, game/state.js LOOKS) */
  if (s.beard) B.ellipsoid(s.beardFull ? [0, 1.565, -0.046] : [0, 1.585, -0.05], s.beardFull ? [0.063, 0.085, 0.056] : [0.058, 0.055, 0.05], s.beard, H, { ws: 8, hs: s.beardFull ? 7 : 5, keep: (x, y, z) => y < 1.625 });
  if (s.helm) { B.tag = 'head'; helm(B, s, H); B.tag = null; }
  B.xf = null;

  // arms
  const cuff = ragArm ? s.skin : s.bracer || sleeve, hand = s.gauntlet || s.glove || s.skin, fk = ragArm ? 0.88 : 1 /* (a bare forearm is thinner than a sleeved one) */;
  const armR = [
    { p: [ax - 0.005, 1.475, 0], ru: 0.04 * k, rv: 0.045 * k, w: ['chest', 0.5, 'armR', 0.5], c: sleeve },
    { p: [ax, 1.44, 0], ru: 0.062 * k, rv: 0.064 * k, w: ['armR', 0.8, 'chest', 0.2], c: sleeve },
    { p: [ax, 1.34, 0], ru: 0.053 * k, rv: 0.055 * k, w: ['armR', 1], c: sleeve },
    { p: [ax, 1.22, 0], ru: 0.046 * k, rv: 0.048 * k, w: ['armR', 1], c: sleeve },
    { p: [ax, 1.155, 0.004], ru: 0.043 * k, rv: 0.045 * k, w: ['armR', 0.5, 'foreR', 0.5], c: sleeve },
    { p: [ax, 1.09, 0], ru: 0.047 * k * fk, rv: 0.049 * k * fk, w: ['foreR', 1], c: cuff },
    { p: [ax, 0.97, 0], ru: 0.037 * k * fk, rv: 0.039 * k * fk, w: ['foreR', 1], c: cuff },
    { p: [ax, 0.925, 0], ru: 0.033 * k, rv: 0.034 * k, w: ['foreR', 0.6, 'handR', 0.4], c: cuff },
    { p: [ax, 0.905, 0], ru: 0.027, rv: 0.031, w: ['foreR', 0.4, 'handR', 0.6], c: hand },
    { p: [ax, 0.86, -0.004], ru: 0.02, rv: 0.044, w: ['handR', 1], c: hand },
    { p: [ax, 0.8, -0.006], ru: 0.018, rv: 0.04, w: ['handR', 1], c: hand },
    { p: [ax, 0.762, -0.006], ru: 0.009, rv: 0.024, w: ['handR', 1], c: hand },
  ];
  const AK = 1.2 * (s.limb || 1);
  const claws = (x0) => { if (s.claws) for (const dz of [-0.024, 0, 0.024]) B.tube([{ p: [x0, 0.77, dz - 0.004], ru: 0.008, rv: 0.008, w: [x0 > 0 ? 'handR' : 'handL', 1], c: s.claws }, { p: [x0, 0.71, dz - 0.022], ru: 0.006, rv: 0.006, w: [x0 > 0 ? 'handR' : 'handL', 1], c: s.claws }, { p: [x0, 0.665, dz - 0.05], ru: 0.0015, rv: 0.0015, w: [x0 > 0 ? 'handR' : 'handL', 1], c: s.claws }], { seg: 5 }); };
  /* the sleeve to the wrist is the coat's; the hand is nobody's, unless a gauntlet is on it: then it is the gauntlet's,
     in the gauntlet's colour, on the body and where the pair is shown alone (his A of 15 Dec 2026, "Cover the hand") */
  const armT = (i) => (i < 8 ? 'body' : s.gauntlet ? 'hands' : null);
  B.xf = (x, y, z) => [ax + (x - ax) * AK, ry(y), z * AK]; B.tube(armR, { seg: 8, t: armT }); claws(ax);
  /* a gauntlet's cuff flares over the wrist, a hand's width long (`cuffK`: wider still, for a pair that must show from behind) */
  const CK = s.cuffK || 1;
  const cuffR = s.gauntlet && [
    { p: [ax, 1.0, 0], ru: 0.047 * k, rv: 0.049 * k, w: ['foreR', 1], c: s.gauntlet },
    { p: [ax, 0.95, 0], ru: 0.054 * k * CK, rv: 0.056 * k * CK, w: ['foreR', 0.8, 'handR', 0.2], c: s.gauntlet },
    { p: [ax, 0.925, 0], ru: 0.057 * k * CK, rv: 0.059 * k * CK, w: ['foreR', 0.6, 'handR', 0.4], c: s.gauntlet },
    { p: [ax, 0.918, 0], ru: 0.04 * k, rv: 0.042 * k, w: ['foreR', 0.5, 'handR', 0.5], c: s.gauntlet },
  ];
  B.tag = 'hands';
  if (cuffR) B.tube(cuffR, { seg: 8, cap: false });
  if (s.gauntlet) gearHand(B, s, ax, 'R', k);
  B.tag = null;
  B.xf = (x, y, z) => [-ax + (x + ax) * AK, ry(y), z * AK]; B.tube(mirror(armR, 'R', 'L'), { seg: 8, t: armT }); claws(-ax);
  B.tag = 'hands';
  if (cuffR) B.tube(mirror(cuffR, 'R', 'L'), { seg: 8, cap: false });
  if (s.gauntlet) gearHand(B, s, -ax, 'L', k);
  B.tag = null;
  B.xf = null;
  B.tag = s.gauntlet ? 'hands' : null;
  B.ellipsoid([ax - 0.012, ry(0.862), -0.046], [0.013, 0.03, 0.013], hand, ['handR', 1], { ws: 5, hs: 4 });
  B.ellipsoid([-ax + 0.012, ry(0.862), -0.046], [0.013, 0.03, 0.013], hand, ['handL', 1], { ws: 5, hs: 4 });
  B.tag = 'body';
  if (s.coat) gearCoat(B, s, k, sh);
  const PK = s.pauldronK || 1;   /* (a shoulder piece that much bigger: the player's first, which must change the outline; Session 3635) */
  if (s.pauldron && !s.mantle) for (const sx of [1, -1]) B.ellipsoid([ax * sx + 0.002 * sx + 0.012 * (PK - 1) * sx, 1.452 + 0.02 * (PK - 1), 0], [0.082 * k * PK, 0.05 * PK, 0.086 * k * PK], s.pauldron, [sx > 0 ? 'armR' : 'armL', 0.5, 'chest', 0.5], { ws: 8, hs: 5, keep: (x, y) => y > 1.42 });
  B.tag = null;

  // legs and boots
  if (!s.float) {
  const lx = 0.095, bootTop = s.bootTop || 0.42;
  const L = (y) => (ragLeg ? s.trousers : y <= bootTop ? s.boots : s.trousers);
  /* under greaves the ankle and the foot are the greaves', in their colour, on the body and where the pair is shown alone
     (his note of 15 Dec 2026 on the gauntlet's hand: "Yes, same for Boots as well with feet.") */
  const shoe = s.greaves || s.boots, legT = (i) => (s.greaves && i >= 8 ? 'legs' : null);   /* (never both: in rags with no greaves the leg has a ring more, and nothing is marked) */
  const legR = [
    { p: [lx, 0.955, 0], ru: 0.086 * k, rv: 0.092 * k, w: ['hips', 0.5, 'thighR', 0.5], c: s.trousers },
    { p: [lx, 0.86, 0], ru: 0.084 * k, rv: 0.09 * k, w: ['thighR', 0.85, 'hips', 0.15], c: s.trousers },
    { p: [lx, 0.7, 0], ru: 0.07 * k, rv: 0.076 * k, w: ['thighR', 1], c: s.trousers },
    { p: [lx, 0.56, 0], ru: 0.058 * k, rv: 0.063 * k, w: ['thighR', 0.75, 'shinR', 0.25], c: s.trousers },
    { p: [lx, 0.51, -0.004], ru: 0.056 * k, rv: 0.06 * k, w: ['thighR', 0.5, 'shinR', 0.5], c: s.trousers },
    { p: [lx, 0.45, 0.004], ru: 0.057 * k, rv: 0.063 * k, w: ['shinR', 0.85, 'thighR', 0.15], c: L(0.45) },
    /* (in rags the trouser ends torn under the knee, the shin and the ankle are bare, and the foot is bound in cloth) */
    ...(ragLeg ? [
      { p: [lx, 0.37, 0.006], ru: 0.064 * k, rv: 0.068 * k, w: ['shinR', 1], c: s.trousers },
      { p: [lx, 0.36, 0.006], ru: 0.046 * k, rv: 0.05 * k, w: ['shinR', 1], c: s.skin },
      { p: [lx, 0.2, 0.002], ru: 0.036, rv: 0.04, w: ['shinR', 1], c: s.skin },
      { p: [lx, 0.16, 0], ru: 0.042, rv: 0.045, w: ['shinR', 0.8, 'footR', 0.2], c: shoe },
    ] : [
      { p: [lx, bootTop, 0.006], ru: 0.062 * k, rv: 0.067 * k, w: ['shinR', 1], c: s.boots },
      { p: [lx, 0.3, 0.004], ru: 0.05 * k, rv: 0.053 * k, w: ['shinR', 1], c: s.boots },
      { p: [lx, 0.14, 0], ru: 0.041, rv: 0.044, w: ['shinR', 0.8, 'footR', 0.2], c: shoe },
    ]),
    { p: [lx, 0.07, 0], ru: 0.04, rv: 0.046, w: ['shinR', 0.3, 'footR', 0.7], c: shoe },
  ];
  const LK = 1.15 * (s.limb || 1);
  /* greaves: a plate from the instep to under the knee, and a cop over the knee itself */
  const grR = s.greaves && [
    { p: [lx, 0.125, -0.002], ru: 0.044, rv: 0.048, w: ['shinR', 0.7, 'footR', 0.3], c: s.greaves },
    { p: [lx, 0.17, -0.004], ru: 0.047, rv: 0.05, w: ['shinR', 0.85, 'footR', 0.15], c: s.greaves },
    { p: [lx, 0.3, -0.002], ru: 0.057 * k, rv: 0.06 * k, w: ['shinR', 1], c: s.greaves },
    { p: [lx, 0.42, 0.002], ru: 0.068 * k, rv: 0.072 * k, w: ['shinR', 1], c: s.greaves },
    { p: [lx, 0.485, 0.002], ru: 0.066 * k, rv: 0.07 * k, w: ['shinR', 0.85, 'thighR', 0.15], c: s.greaves },
  ];
  const knee = (x, side) => B.ellipsoid([x, 0.525, -0.034 * k], [0.064 * k, 0.058, 0.05 * k], s.greavesTrim || s.greaves, ['thigh' + side, 0.5, 'shin' + side, 0.5], { ws: 8, hs: 5 });
  B.xf = (x, y, z) => [lx + (x - lx) * LK, y, z * LK]; B.tube(legR, { seg: 8, t: legT });
  B.tag = 'legs';
  if (grR) { B.tube(grR, { seg: 8, cap: false }); if (!s.bootFold) knee(lx, 'R'); gearLeg(B, s, lx, 'R', k); }
  B.tag = null;
  B.xf = (x, y, z) => [-lx + (x + lx) * LK, y, z * LK]; B.tube(mirror(legR, 'R', 'L'), { seg: 8, t: legT });
  B.tag = 'legs';
  if (grR) { B.tube(mirror(grR, 'R', 'L'), { seg: 8, cap: false }); if (!s.bootFold) knee(-lx, 'L'); gearLeg(B, s, -lx, 'L', k); }
  B.tag = null;
  B.xf = (x, y, z) => [x * 1.0 + Math.sign(x) * 0.004, y, z * 1.12];
  const footR = [
    { p: [lx, 0.05, 0.062], ru: 0.036, rv: 0.046, w: ['footR', 1], c: shoe },
    { p: [lx, 0.056, 0.012], ru: 0.045, rv: 0.056, w: ['footR', 1], c: shoe },
    { p: [lx, 0.046, -0.06], ru: 0.049, rv: 0.046, w: ['footR', 1], c: shoe },
    { p: [lx, 0.035, -0.125], ru: 0.051, rv: 0.035, w: ['footR', 0.5, 'toeR', 0.5], c: shoe },
    { p: [lx, 0.03, -0.175], ru: 0.043, rv: 0.029, w: ['toeR', 1], c: shoe },
    { p: [lx, 0.027, -0.2], ru: 0.022, rv: 0.017, w: ['toeR', 1], c: shoe },
  ];
  B.tag = s.greaves ? 'legs' : null;
  B.tube(footR, { seg: 8, v: [0, 1, 0] }); B.tube(mirror(footR, 'R', 'L'), { seg: 8, v: [0, 1, 0] });
  B.tag = null;
  B.xf = null;

  // what hangs from the belt
  const side = (h, t) => (c) => (Math.abs(c) < 0.3 ? ['hips', h, 'thighR', t / 2, 'thighL', t / 2] : c > 0 ? ['hips', h, 'thighR', t] : ['hips', h, 'thighL', t]);
  B.tag = 'body';
  if (s.skirt === 'tunic' && s.surcoat && s.armour) B.tube([
    /* the mail's own hem, a hand longer than the coat over it */
    { p: [0, 0.9, 0], ru: 0.182 * k, rv: 0.134 * k, w: side(0.7, 0.3), c: A },
    { p: [0, 0.74, 0], ru: 0.198 * k, rv: 0.15 * k, w: side(0.35, 0.65), c: A },
    { p: [0, 0.66, 0], ru: 0.2 * k, rv: 0.152 * k, w: side(0.3, 0.7), c: A, capC: 0x18130f },
  ], { seg: 14, cap: 'end' });
  const FL = s.skirtK || 1;   /* (a skirt that much fuller at the hem: boiled leather stands off the leg) */
  if (s.skirt === 'tunic') {
    B.tube([
      { p: [0, 1.08, 0], ru: 0.15 * k, rv: 0.108 * k, w: ['hips', 0.5, 'spine', 0.5], c: T },
      { p: [0, 1.02, 0], ru: 0.168 * k, rv: 0.122 * k, w: ['hips', 1], c: T },
      { p: [0, 0.9, 0], ru: 0.188 * k, rv: 0.14 * k, w: side(0.7, 0.3), c: T },
      { p: [0, 0.74, 0], ru: 0.21 * k * FL, rv: 0.158 * k * FL, w: side(0.35, 0.65), c: T },
      { p: [0, 0.725, 0], ru: 0.2 * k * FL, rv: 0.15 * k * FL, w: side(0.35, 0.65), c: ragBody ? shade(T, 0.72) : s.trim, capC: 0x18130f },
    ], { seg: 14, cap: 'end' });
    /* a frayed hem: threads and a torn corner hanging from it, and a patch sewn on the skirt's front */
    if (ragBody) {
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2, c = Math.cos(a), sn = Math.sin(a), len = 0.016 + ((i * 5) % 4) * 0.014; B.box([c * 0.203 * k, 0.726 - len / 2, sn * 0.153 * k], [0.02, len / 2, 0.004], shade(T, i % 3 ? 0.8 : 0.66), side(0.35, 0.65)(c), -a + Math.PI / 2); }
      B.box([0.075 * k, 0.86, -0.148 * k], [0.04, 0.045, 0.005], s.patch || shade(T, 0.74), side(0.6, 0.4)(1), 0.12);
    }
  } else if (s.skirt === 'long') {
    const sideS = (c) => (Math.abs(c) < 0.3 ? ['shinR', 0.5, 'shinL', 0.5] : c > 0 ? ['shinR', 0.7, 'thighR', 0.3] : ['shinL', 0.7, 'thighL', 0.3]);
    B.tube([
      { p: [0, 1.08, 0], ru: 0.148 * k, rv: 0.106 * k, w: ['hips', 0.5, 'spine', 0.5], c: s.dress || T },
      { p: [0, 1.0, 0], ru: 0.175 * k, rv: 0.128 * k, w: ['hips', 1], c: s.dress || T },
      { p: [0, 0.8, 0], ru: 0.215 * k, rv: 0.17 * k, w: side(0.5, 0.5), c: s.dress || T },
      { p: [0, 0.5, 0], ru: 0.25 * k, rv: 0.21 * k, w: side(0.1, 0.9), c: s.dress || T },
      { p: [0, 0.17, 0], ru: 0.285 * k, rv: 0.25 * k, w: sideS, c: s.dress || T },
      { p: [0, 0.15, 0], ru: 0.275 * k, rv: 0.24 * k, w: sideS, c: s.trim, capC: 0x18130f },
    ], { seg: 14, cap: 'end' });
    /* a torn hem: strips of uneven length hung from it, each on the leg nearest it */
    if (s.tatters) for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), len = 0.05 + ((i * 7) % 5) * 0.022;
      B.box([c * 0.27 * k, 0.15 - len / 2, sn * 0.23 * k], [0.034, len / 2, 0.006], s.tatters, sideS(c), -a + Math.PI / 2);
    }
  }
  if (s.mantle) {
    /* a short cape over the shoulders, open at the throat, edged in trim. It is built level and then let fall: under the
       shoulder line it hangs further the further back it is (to the shoulder blades behind, the top of the arm at the
       sides, short over the breast), drawn in to lie on the back */
    const mw = (c) => (c > 0.7 ? ['chest', 0.75, 'armR', 0.25] : c < -0.7 ? ['chest', 0.75, 'armL', 0.25] : ['chest', 1]);
    B.xf = (x, y, z) => {
      const drop = Math.max(0, 1.455 - y), zn = Math.max(-1, Math.min(1, z / (0.17 * k))), f = Math.max(0.3, 1 + 2.2 * zn), t = Math.max(0, zn);
      return [x * (1 - 0.06 * t * (drop > 0)), 1.455 - drop * f + (y - Math.min(y, 1.455)), z * (1 - 0.2 * t * Math.min(1, drop / 0.05))];
    };
    B.tube([
      { p: [0, 1.515, 0.006], ru: 0.082, rv: 0.078, w: ['chest', 0.6, 'neck', 0.4], c: s.mantle },
      { p: [0, 1.49, 0.006], ru: 0.17 * sh * k, rv: 0.13 * k, w: mw, c: s.mantle },
      { p: [0, 1.452, 0.008], ru: 0.25 * sh * k, rv: 0.158 * k, w: mw, c: s.mantle },
      { p: [0, 1.4, 0.01], ru: 0.264 * sh * k, rv: 0.168 * k, w: mw, c: s.mantle },
      { p: [0, 1.376, 0.01], ru: 0.266 * sh * k, rv: 0.17 * k, w: mw, c: s.mantle },
      { p: [0, 1.374, 0.01], ru: 0.266 * sh * k, rv: 0.17 * k, w: mw, c: s.trim },
      { p: [0, 1.362, 0.01], ru: 0.262 * sh * k, rv: 0.168 * k, w: mw, c: s.trim },
    ], { seg: 16, cap: false });
    B.xf = null;
  }
  B.tag = null;
  if (s.apron) B.box([0, 0.86, -0.125 * k], [0.1, 0.2, 0.012], s.apron, ['hips', 0.6, 'thighR', 0.2, 'thighL', 0.2]);
  if (ragBody) {
    /* a cord for a belt, knotted at the side, its two ends hanging */
    const cord = s.cord || 0x86714c;
    B.tube([
      { p: [0, 1.05, 0], ru: 0.163 * k, rv: 0.12 * k, w: ['hips', 0.7, 'spine', 0.3], c: cord },
      { p: [0, 1.028, 0], ru: 0.172 * k, rv: 0.127 * k, w: ['hips', 1], c: shade(cord, 0.8) },
    ], { seg: 14, cap: false });
    B.box([0.07 * k, 1.036, -0.122 * k], [0.016, 0.016, 0.01], cord, ['hips', 1]);
    B.box([0.062 * k, 0.975, -0.132 * k], [0.007, 0.05, 0.005], cord, ['hips', 1], 0.1); B.box([0.084 * k, 0.99, -0.13 * k], [0.007, 0.036, 0.005], shade(cord, 0.85), ['hips', 1], -0.14);
  } else {
  B.tube([
    { p: [0, 1.062, 0], ru: 0.158 * k, rv: 0.116 * k, w: ['hips', 0.6, 'spine', 0.4], c: s.leather },
    { p: [0, 1.012, 0], ru: 0.176 * k, rv: 0.13 * k, w: ['hips', 1], c: s.leather },
  ], { seg: 14, cap: false });
  B.box([0, 1.036, -0.126 * k], [0.026, 0.024, 0.008], s.trim, ['hips', 1]);
  }
  }
  return { B, s, defs, HS, ax };
}

export function buildHuman(spec = {}) {
  const { B, s, defs, HS } = humanShape(spec);
  const geo = B.geometry();
  const skel = makeSkeleton(defs);
  const mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root);
  mesh.bind(new THREE.Skeleton(skel.list));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh);
  /* the hollow hood's two slits, on the head's bone, in a colour of their own so the light of them blooms */
  if (s.hollow && s.hood && s.gaunt) {
    /* a point of light far back in each socket: one mesh, so placed it is one draw */
    const pts = [1, -1].map((sx) => new THREE.SphereGeometry(0.0055 * HS, 6, 4).translate(0.024 * sx * HS, 1.548 + (1.686 - 1.56) * HS - skel.rest.head.y, -0.091 * HS - skel.rest.head.z));
    const eyes = new THREE.Mesh(mergeGeos(pts), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.hollow).multiplyScalar(s.hollowK || 5), toneMapped: false }));
    skel.bones.head.add(eyes);
  } else if (s.hollow && s.hood) {
    const g = new THREE.BoxGeometry(0.024 * HS, 0.0055 * HS, 0.004), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.hollow).multiplyScalar(s.hollowK || 5), toneMapped: false });
    const eyes = new THREE.Group(), hb = skel.bones.head, hr = skel.rest.head;
    for (const sx of [1, -1]) { const e = new THREE.Mesh(g, m); e.position.set(0.03 * sx * HS, 1.548 + (1.688 - 1.56) * HS - hr.y, -0.09 * HS - hr.z); e.rotation.z = -0.22 * sx; eyes.add(e); }
    hb.add(eyes);
  }
  return { root, mesh, bones: skel.bones, list: skel.list, rest: skel.rest, defs, spec: s };
}

// A thing that is worn, off the body (the shop's card; Michael's C of 14 Dec 2026, "the thing alone on the shop's card"):
// the body is made as it would be in that look and only what was marked as the slot's is kept, standing as it stands on
// you. Both of its faces are drawn, for it is hollow now and seen into. A pair of gauntlets is brought together, as a
// pair is laid down; on the arms they hang a body's breadth apart. Nothing, if the look puts nothing in that slot.
let _pieceMat = null;
export function wornPiece(spec, slot) {
  const { B, ax } = humanShape(spec), near = 0.09;
  const g = B.piece(slot, slot === 'hands' ? (q) => [q[0] - Math.sign(q[0]) * (ax - near), q[1], q[2]] : null);
  if (!g) return null;
  if (!_pieceMat) { _pieceMat = bodyMaterial(); _pieceMat.side = THREE.DoubleSide; }
  const m = new THREE.Mesh(g, _pieceMat); m.userData.kind = slot;
  return m;
}

// What is worn on the head (backlog 1.12), in the head's own space, over the hood when there is one. spec.helm names the
// kind: 'cap', a boiled-leather cap to the brow; 'nasal', an iron cone with a brow band and a bar down the nose (the
// Crown's, Norman in its look as the Crown is in its names); 'kettle', an iron dome with a brim all round. helmC is its
// colour and helmTrim its band's.
function helm(B, s, H) {
  const c = s.helmC || 0x5a4028, t = s.helmTrim || c, z0 = 0.012, hd = s.hood ? 1.06 : 1;
  if (s.helm === 'hood') return gearHood(B, s, H, s.shoulders);
  const ring = (y, ru, rv, col, w = H) => ({ p: [0, y, z0], ru: ru * hd, rv: rv * hd, w, c: col });
  if (s.helm === 'cap') {
    /* to the brow all round, its rim level, and a tongue of the same leather down over the nose. It came down over the
       nape in a tab, which from behind (where the camera is) read as a nasal worn backwards (his note, 17 Dec 2026) */
    B.ellipsoid([0, 1.718, z0], [0.096 * hd, 0.112 * hd, 0.118 * hd], c, H, { ws: 12, hs: 8, keep: (x, y, z) => y > 1.704 && !(z < -0.02 && y < 1.728) });
    B.tube([ring(1.722, 0.097, 0.117, t), ring(1.708, 0.099, 0.12, t), ring(1.7, 0.096, 0.117, t)], { seg: 12, cap: false });
    /* the tongue is short, a brow-guard to the bridge of the nose and no further: to the nose's tip (6 cm) it read too
       long for the cap it hangs from (his note on 3301's card, 18 Dec 2026; Session 3309) */
    const zn = z0 - 0.117 * hd - 0.005;
    B.box([0, 1.689, zn], [0.011, 0.013, 0.0045], c, H); B.box([0, 1.673, zn - 0.0015], [0.008, 0.006, 0.0045], c, H);
    B.box([0, 1.668, zn - 0.002], [0.0085, 0.0025, 0.005], t, H);
    return;
  }
  // an iron shell: a cone for the nasal helm, a dome for the kettle hat
  const cone = s.helm === 'nasal';
  B.tube([
    ring(1.698, 0.104, 0.122, c),
    ring(1.75, 0.104, 0.122, c),
    ring(1.8, cone ? 0.084 : 0.094, cone ? 0.1 : 0.11, c),
    ring(1.84, cone ? 0.05 : 0.07, cone ? 0.06 : 0.082, c),
    ring(cone ? 1.875 : 1.862, cone ? 0.008 : 0.03, cone ? 0.01 : 0.036, c),
  ], { seg: 14 });
  B.tube([ring(1.722, 0.108, 0.126, t), ring(1.704, 0.11, 0.128, t), ring(1.692, 0.107, 0.125, t)], { seg: 14, cap: false });
  if (cone) B.box([0, 1.668, z0 - 0.122 * hd - 0.004], [0.009, 0.04, 0.006], c, H);
  else B.ellipsoid([0, 1.716, z0], [0.17 * hd, 0.012, 0.185 * hd], c, H, { ws: 16, hs: 4 });
}

// Things held: built once per kind, cloned per holder. Each lies along -Z from the grip at its origin.
const _held = {};
export const metal = () => lambert({ vertexColors: true }, { key: 'metal', fpars: '#define RIM_K 1.6', flight: RIM });
// An arrow is wood, iron and feather, and takes almost none of the sky's light on its edges: with a blade's share a
// thing this thin was all edge, and bright white from end to end (his note of 9 Dec, Session 3186). `ARROW` is the
// one kind there is yet: the kinds and tiers to come are told apart by these four colours, the vanes' first.
const dull = () => lambert({ vertexColors: true }, { key: 'dull', fpars: '#define RIM_K 0.2', flight: RIM });
const ARROW = { shaft: 0x4a3422, head: 0x26282c, vane: 0x8a2620, bind: 0x191715 };
const STRING = new THREE.LineBasicMaterial({ color: 0xd9d2bd });
export function heldItem(kind) {
  if (!_held[kind]) _held[kind] = makeHeld(kind);
  const m = _held[kind].clone(); m.userData = { ..._held[kind].userData };
  if (m.userData.bow) {
    /* each bow has a string of its own, drawn by its own hand (anim.js), and an arrow that shows while one is on it */
    const u = m.userData, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, u.tip, u.back, 0, 0, u.back, 0, -u.tip, u.back], 3));
    u.string = new THREE.Line(g, STRING); u.string.frustumCulled = false; u.nocked = heldItem('arrow'); u.nocked.visible = false; u.pull = u.back; m.add(u.string, u.nocked);
  }
  return m;
}
/* The script along the Warden's Brand (backlog 1.13, the bodies' half): "the script along the blade is the same hand as
   the script on the gate". A band of glyphs cut into each of the four flats of a longsword's blade, from a hand above
   the cross to where the point begins to narrow, between two lines, as the Door's rings carry theirs. The strokes are
   their own mesh, a child of the held blade, so that its light is the holder's alone: `warmScript` lights it by how warm
   the blade is, 0 to 1, the Door's gold at full and a dark cut in the steel when cold. Built once, cloned per blade. */
let _scriptGeo = null;
function scriptGeo() {
  if (_scriptGeo) return _scriptGeo;
  const len = 1.12, W = 0.03, T = 0.007, z0 = -0.1, z1 = -len * 0.82, pos = [];
  /* a point on a flat: a is how far from the ridge toward the edge (0 to 1), z along the blade; lifted off the steel a hair */
  const P = (sx, sy, a, z) => { const k = 1 - 0.2 * (z0 - z) / (z0 - z1), w = W * k, t = T * k, n = Math.hypot(w, t);
    return [sx * (t * (1 - a) + 0.0006 * w / n), sy * (a * w + 0.0006 * t / n), z]; };
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const q = (a0, a1, za, zb) => { const A = P(sx, sy, a0, za), B = P(sx, sy, a1, za), C = P(sx, sy, a1, zb), D = P(sx, sy, a0, zb); pos.push(...A, ...B, ...C, ...A, ...C, ...D); };
    const A0 = 0.2, A1 = 0.74, za = -0.15, zb = -0.86, bar = 0.07;
    /* the two lines the band runs between */
    q(A0, A0 + bar, za, zb); q(A1 - bar, A1, za, zb);
    /* the glyphs: a cell to each, of an upright, a bar across, a tick or a hook, with now and then a gap between words */
    const lo = A0 + bar * 2, hi = A1 - bar * 2, s = 0.0024;
    for (let z = za - 0.008; z > zb + 0.02;) {
      if (r() < 0.12) { z -= 0.012; continue; }
      const cw = 0.014 + r() * 0.01, m = r();
      q(lo, hi, z, z - s);
      if (m < 0.45) q(lo + (hi - lo) * 0.45, lo + (hi - lo) * 0.55, z, z - cw);
      else if (m < 0.7) q(r() < 0.5 ? lo : hi - (hi - lo) * 0.12, r() < 0.5 ? lo + (hi - lo) * 0.12 : hi, z, z - cw);
      if (r() < 0.6) q(lo, lo + (hi - lo) * (0.3 + r() * 0.7), z - cw + s, z - cw);
      if (r() < 0.3) q(hi - (hi - lo) * 0.4, hi, z - cw * 0.5, z - cw * 0.5 - s);
      z -= cw + 0.006;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return (_scriptGeo = g);
}
// the cut channel's own colour: a stone darker than the steel, warmed a little when lit
const CUT = new THREE.Color(0x1c1814), CUT_WARM = new THREE.Color(0x5a3a1c);
/* the script on a held blade, made the first time it is asked for: a blade is made again whenever what is worn changes */
export function scriptOn(item) {
  const u = item.userData; if (u.script) return u.script;
  const m = new THREE.Mesh(scriptGeo(), lambert({ color: CUT.clone(), emissive: 0x000000, side: THREE.DoubleSide }, { key: 'script' }));
  m.frustumCulled = false; item.add(m); return (u.script = m);
}
/* k: how warm, 0 to 1. t: the clock, for a slow breath in the light like the Door's. Warm, the strokes are the Door's
   gold, as bright at full as its script; they fade with the charge, and are only a dark cut once it is spent */
export function warmScript(item, k, t) {
  const m = scriptOn(item), e = k > 0 ? 1.5 * (0.25 + 0.75 * k) * (0.85 + 0.15 * Math.sin(t * 1.1)) : 0;
  m.material.emissive.setRGB(1.0 * e, 0.52 * e, 0.12 * e); m.material.color.copy(CUT).lerp(CUT_WARM, k > 0 ? 0.3 + 0.7 * k : 0);
}
function makeHeld(kind) {
  const parts = [], col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const boxg = (w, h, d, x, y, z, hex) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return col(g, hex); };
  let len = 0.9, mat = metal(), extra = null;
  if (kind === 'sword' || kind === 'longsword' || kind === 'rusty') {
    len = kind === 'longsword' ? 1.12 : 0.88;
    const steel = kind === 'rusty' ? 0x6e5f52 : 0xc9ced6, g = new THREE.BufferGeometry();
    // a blade with a ridge: a diamond section tapering to the point
    const w = kind === 'longsword' ? 0.03 : 0.027, t = 0.007, z0 = -0.1, z1 = -len * 0.82, z2 = -len;
    const P = [[0, w, z0], [t, 0, z0], [0, -w, z0], [-t, 0, z0], [0, w * 0.8, z1], [t * 0.8, 0, z1], [0, -w * 0.8, z1], [-t * 0.8, 0, z1], [0, 0, z2]];
    const F = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4, 4, 8, 5, 5, 8, 6, 6, 8, 7, 7, 8, 4];
    const pos = []; for (const i of F) pos.push(...P[i]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    parts.push(col(g, steel), boxg(0.024, 0.2, 0.03, 0, 0, -0.088, 0x8a6a30), boxg(0.028, 0.034, 0.15, 0, 0, -0.01, 0x3a2616), boxg(0.04, 0.04, 0.04, 0, 0, 0.075, 0x8a6a30));
  } else if (kind === 'dagger') {
    /* half a sword: a broad short blade with a ridge, a stub of a guard */
    len = 0.46; const g = new THREE.BufferGeometry(), w = 0.03, t = 0.007, z0 = -0.09, z1 = -len * 0.7, z2 = -len;
    const P = [[0, w, z0], [t, 0, z0], [0, -w, z0], [-t, 0, z0], [0, w * 0.75, z1], [t * 0.8, 0, z1], [0, -w * 0.75, z1], [-t * 0.8, 0, z1], [0, 0, z2]];
    const F = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4, 4, 8, 5, 5, 8, 6, 6, 8, 7, 7, 8, 4];
    const pos = []; for (const i of F) pos.push(...P[i]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    parts.push(col(g, 0xc9ced6), boxg(0.022, 0.11, 0.026, 0, 0, -0.08, 0x8a6a30), boxg(0.026, 0.032, 0.13, 0, 0, -0.01, 0x2a1c12), boxg(0.034, 0.034, 0.03, 0, 0, 0.065, 0x8a6a30));
  } else if (kind === 'axe') {
    len = 0.8;
    parts.push(boxg(0.03, 0.035, 0.85, 0, 0, -0.34, 0x4a3320), boxg(0.02, 0.26, 0.16, 0, -0.1, -0.68, 0x8d9299), boxg(0.035, 0.06, 0.1, 0, 0.0, -0.68, 0x5a5f66));
  } else if (kind === 'mace') {
    /* a haft and a flanged iron head */
    len = 0.74;
    parts.push(boxg(0.03, 0.03, 0.66, 0, 0, -0.26, 0x4a3320), boxg(0.1, 0.1, 0.14, 0, 0, -0.66, 0x5a5f66), boxg(0.17, 0.028, 0.1, 0, 0, -0.66, 0x8d9299), boxg(0.028, 0.17, 0.1, 0, 0, -0.66, 0x8d9299), boxg(0.04, 0.04, 0.04, 0, 0, 0.08, 0x5a5f66));
  } else if (kind === 'hammer') {
    /* a forge hammer: a short haft through a square head. The head lies across the hand (along X), since a mace's blows
       go round and not down: one end is the face, worn bright, and the other the peen, a blunt wedge across the haft */
    len = 0.6; const zc = -0.52, F = -1;
    parts.push(boxg(0.028, 0.032, 0.67, 0, 0, -0.245, 0x5c4630), boxg(0.034, 0.038, 0.05, 0, 0, 0.085, 0x3e2e1e),
      boxg(0.15, 0.082, 0.086, 0.015 * F, 0, zc, 0x4a4e55), boxg(0.018, 0.074, 0.078, 0.097 * F, 0, zc, 0xc9ced6), boxg(0.055, 0.078, 0.04, -0.085 * F, 0, zc, 0x4a4e55));
  } else if (kind === 'hoe') {
    /* a field hand's hoe (backlog 3.3; Session 3314): a long ash haft and a flat iron blade set across its end, hanging
       below it; carried slung on the back like a great blade, worked with both hands */
    len = 1.45;
    parts.push(boxg(0.032, 0.032, 1.5, 0, 0, -0.55, 0x7a5c3a), boxg(0.05, 0.05, 0.08, 0, -0.02, -1.27, 0x3a3a3c), boxg(0.17, 0.2, 0.018, 0, -0.12, -1.27, 0x5a5e64), boxg(0.17, 0.02, 0.022, 0, -0.22, -1.27, 0x9a9ea4));
    extra = { great: true };
  } else if (kind === 'greatsword') {
    /* a man's height of blade on a grip for both hands: the right hand is under the cross, the left below it */
    len = 1.5; const g = new THREE.BufferGeometry(), w = 0.036, t = 0.009, z0 = -0.11, z1 = -len * 0.86, z2 = -len;
    const P = [[0, w, z0], [t, 0, z0], [0, -w, z0], [-t, 0, z0], [0, w * 0.8, z1], [t * 0.8, 0, z1], [0, -w * 0.8, z1], [-t * 0.8, 0, z1], [0, 0, z2]];
    const F = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4, 4, 8, 5, 5, 8, 6, 6, 8, 7, 7, 8, 4];
    const pos = []; for (const i of F) pos.push(...P[i]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    parts.push(col(g, 0xc9ced6), boxg(0.026, 0.36, 0.034, 0, 0, -0.095, 0x8a6a30), boxg(0.03, 0.036, 0.4, 0, 0, 0.12, 0x2a1c12), boxg(0.05, 0.05, 0.05, 0, 0, 0.34, 0x8a6a30));
    extra = { great: true };
  } else if (kind === 'greataxe') {
    /* a haft as long as a man's legs and one broad bearded bit, a spike behind it: both hands (the Outlaw Chief's, actors/chief.js; Session 3511) */
    len = 1.3;
    parts.push(boxg(0.034, 0.038, 1.56, 0, 0, -0.52, 0x4a3320), boxg(0.022, 0.4, 0.3, 0, -0.15, -1.1, 0x8d9299), boxg(0.024, 0.14, 0.2, 0, -0.38, -1.06, 0x9a9fa6), boxg(0.044, 0.09, 0.17, 0, 0.0, -1.1, 0x4a4e55), boxg(0.02, 0.13, 0.05, 0, 0.1, -1.1, 0x8d9299), boxg(0.046, 0.05, 0.05, 0, 0, 0.27, 0x4a4e55),
      /* rings on the haft, one for each he has taken off a hand */
      boxg(0.05, 0.054, 0.022, 0, 0, -0.6, 0xc09a3c), boxg(0.05, 0.054, 0.018, 0, 0, -0.66, 0xb8bcc2), boxg(0.05, 0.054, 0.022, 0, 0, -0.72, 0xc09a3c), boxg(0.05, 0.054, 0.016, 0, 0, -0.78, 0x9a6a3a), boxg(0.05, 0.054, 0.02, 0, 0, -0.84, 0xc09a3c));
    extra = { great: true };
  } else if (kind === 'greatclub') {
    len = 1.5;
    parts.push(boxg(0.05, 0.05, 1.0, 0, 0, -0.4, 0x3a2e24), boxg(0.2, 0.2, 0.62, 0, 0, -1.2, 0x4d4a48), boxg(0.26, 0.07, 0.07, 0, 0, -1.3, 0xd09a3a));
  } else if (kind === 'shield') {
    len = 0;
    const g = new THREE.CylinderGeometry(0.34, 0.34, 0.035, 14); g.rotateZ(Math.PI / 2); g.scale(1, 1.12, 1);
    const b = new THREE.SphereGeometry(0.07, 8, 6); b.translate(0.03, 0, 0);
    const rim = new THREE.TorusGeometry(0.34, 0.02, 5, 14); rim.rotateY(Math.PI / 2); rim.scale(1, 1.12, 1);
    parts.push(col(g, 0x6a4a2c), col(b, 0x9a9da3), col(rim, 0x7d8087));
  } else if (kind === 'bow' || kind === 'wornbow') {
    // a stave along Y with the grip at the origin, its tips bent back toward the archer (+Z); the arrow lies along -Z.
    // The worn bow is the same stave with the wax gone out of it: ash gone grey, as the old staff's is
    len = 0; const N = 7, TIP = 0.64, BACK = 0.17, zAt = (y) => BACK * (y / TIP) ** 2;
    for (let sg = -1; sg <= 1; sg += 2) for (let i = 0; i < N; i++) {
      const y0 = (i / N) * TIP * sg, y1 = ((i + 1) / N) * TIP * sg, z0 = zAt(y0), z1 = zAt(y1), k = 1 - 0.5 * (i + 0.5) / N;
      const g = new THREE.BoxGeometry(0.026 * k, Math.hypot(y1 - y0, z1 - z0) + 0.004, 0.032 * k); g.rotateX(Math.atan2(z1 - z0, y1 - y0)); g.translate(0, (y0 + y1) / 2, (z0 + z1) / 2); parts.push(col(g, kind === 'wornbow' ? 0x77705f : 0x8a6a42));
    }
    parts.push(boxg(0.032, 0.13, 0.038, 0, 0, 0, 0x2a1c12)); extra = { bow: true, tip: TIP, back: BACK };
  } else if (kind === 'staff') {
    // a pole along Z with the grip at the origin: the butt behind it (+Z), and before it the head with its one cut mark
    len = 0.75;
    parts.push(boxg(0.032, 0.034, 1.56, 0, 0, 0.17, 0x77705f), boxg(0.044, 0.044, 0.05, 0, 0, -0.6, 0x2a1c12), boxg(0.054, 0.058, 0.15, 0, 0, -0.68, 0x6a6354),
      boxg(0.058, 0.014, 0.085, 0, 0, -0.68, 0xf1e6b8), boxg(0.014, 0.062, 0.085, 0, 0, -0.68, 0xf1e6b8), boxg(0.04, 0.04, 0.05, 0, 0, 0.93, 0x4a4d52));
    extra = { staff: true };
  } else if (kind === 'wand') {
    // a forearm of the staff's ash: a bound grip at the origin, and near the tip the same cut mark
    len = 0.37;
    parts.push(boxg(0.024, 0.026, 0.13, 0, 0, -0.005, 0x2a1c12), boxg(0.017, 0.018, 0.29, 0, 0, -0.215, 0x77705f), boxg(0.03, 0.03, 0.02, 0, 0, 0.068, 0x4a4d52),
      boxg(0.026, 0.007, 0.05, 0, 0, -0.3, 0xf1e6b8), boxg(0.007, 0.027, 0.05, 0, 0, -0.3, 0xf1e6b8));
    extra = { wand: true };
  } else if (kind === 'arrow') {
    // the point at the origin and the shaft behind it along +Z, so an arrow is placed by where its head is
    // Dark, and each part its own colour: a walnut shaft, a black iron broadhead, red vanes bound on with dark thread
    len = 0.72; mat = dull();
    const A = ARROW, head = new THREE.ConeGeometry(0.02, 0.08, 4); head.rotateX(-Math.PI / 2); head.translate(0, 0, 0.04); head.scale(1, 0.3, 1);
    parts.push(col(head, A.head), boxg(0.017, 0.017, 0.03, 0, 0, 0.085, A.bind), boxg(0.013, 0.013, len - 0.07, 0, 0, (len + 0.07) / 2, A.shaft),
      boxg(0.042, 0.003, 0.11, 0, 0, len - 0.085, A.vane), boxg(0.003, 0.042, 0.11, 0, 0, len - 0.085, A.vane),
      boxg(0.017, 0.017, 0.012, 0, 0, len - 0.15, A.bind), boxg(0.016, 0.016, 0.022, 0, 0, len - 0.011, A.bind));
  } else if (kind === 'torch') {
    len = 0.5;
    parts.push(boxg(0.03, 0.03, 0.5, 0, 0, -0.2, 0x4a3320), boxg(0.06, 0.06, 0.1, 0, 0, -0.48, 0x2a1a10), boxg(0.045, 0.045, 0.03, 0, 0, -0.41, 0x6a5a3c));
  }
  const own = gearHeld(kind); if (own) { parts.push(own.geo); len = own.len; extra = own.extra; }   /* the better gear (actors/gear.js) */
  const pos = [], colr = [];
  for (const p of parts) { pos.push(...p.attributes.position.array); colr.push(...p.attributes.color.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.userData.len = len; m.userData.kind = kind; if (extra) Object.assign(m.userData, extra);
  return m;
}
