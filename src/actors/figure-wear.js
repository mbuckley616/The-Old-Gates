// What the new figure wears (Session 3611). actors/figure.js makes the body, in the player's first clothes; this file
// lays on it everything else a look can ask for, by the same keys actors/rig.js and actors/gear.js read:
//
//   hood                a cloth hood round the face, with its cowl on the shoulders
//   helm                'cap', 'nasal', 'kettle' (helmC, helmTrim), and 'hood', the hide hood of gear.js
//   skirt               'tunic' (the coat's own skirt, as figure.js had it), 'long' (a dress or a robe to the ankle, in
//                       `dress` or the coat's colour), or none
//   apron               a panel down the front of whichever skirt is on
//   mantle              a short cape over the shoulders, closed at the throat, edged in trim
//   surcoat             a sleeveless coat over the armour, its skirt to the knee and the armour's hem under it
//   coat                the long hide coat: skirts to the knee, an edge down the breast, a strap across, studs
//   gauntletPlate, gauntletFold, greavesPlate, bootFold     the better gear's own (gear.js)
//   headScale, span, limb                                   a larger head, shoulders set wider, heavier limbs
//
// Everything is part of the figure's one mesh on its own bones: cloth hangs and moves by whose bones each corner
// follows, and nothing here adds a bone or a draw. A long skirt follows the thigh above the knee and the shin below
// it, each side its own leg and the middle both, so it parts in a stride and breaks at the knee of one who sits.
//
// figure.js calls `wearing(M, s, Q, K, body)` once it knows the body's shape, and then the hooks of what it returns,
// each where its part of the body is made: `trunk` (the coat's own cloth, corner by corner), `head` (after the head
// is set on the shoulders), `arm` and `leg` (once a side), `skirts` and `body`. `K` is figure.js's own tools, handed
// over so that this file imports nothing from it; `skullAt` among them is the head's size, asked point by point, so a
// hood and a helmet fit whatever skull figure.js makes.
//
// What is not drawn here, and keeps its wearer on the old body: `hollow`, `gaunt`, `skull`, `claws`, `reach`, `float`
// and `tatters`, which are no longer a person's (`wearable`, below).
import { kidSize, kidSkirt } from './figure-child.js';
const RAD = Math.PI / 180;

/* can the new figure wear this look? No, for what is not a person */
export const NOT_WORN = ['hollow', 'gaunt', 'skull', 'claws', 'reach', 'float', 'tatters'];
export const wearable = (spec = {}) => !NOT_WORN.some((k) => spec[k]);

/* is a colour iron or steel? What is grey is metal, what has a hue is hide or cloth: a look says no more than that */
const grey = (c) => { const hi = Math.max(c[0], c[1], c[2]), lo = Math.min(c[0], c[1], c[2]); return hi - lo < 0.16 * hi + 0.004; };

export function wearing(M, s, Q, K, body) {
  const { sm, lerp, gs, C, mul, mixc, noise, worn, wmix, sect, wTorso, wArm, wLeg, curve, skullAt, noseAt, HP } = K;
  const { trunk, k, sh, ax, defs } = body, wo = body.wo || 0;   /* (wo: a woman's build, fuller at the hip) */
  const bk = lerp(1, k, 0.8);   /* how much of a body's bulk what lies on the shoulders takes */
  const far = Q.seg <= 6, B = !far && Q.extras >= 1, seg = Q.seg;
  const tunic = C(s.tunic), armour = s.armour !== undefined && s.armour !== null ? C(s.armour) : null, coat = C(s.surcoat || (s.cuirass && s.under) || s.armour || s.tunic), trim = C(s.trim), leather = C(s.leather);
  const mail = !!s.metal, hide = armour && !mail, cloth = !armour || !!s.surcoat;
  const long = s.skirt === 'long' && !s.float, dark = [0.012, 0.01, 0.008];
  const hk = s.child ? kidSize(s.child) : (s.headScale || 1.14) / 1.14, skull = (y, phi, t = 0) => skullAt(y, phi, t, hk);

  // ---- what lies on the shoulders lies on the body as it is: the trunk's and the arms' own sections at a height,
  // and the line a cloth drawn taut round them takes (their hull). `drape(a, y, off, tight)` is the cloth's point at
  // an angle round from the front: on the hull, or drawn in to the body itself by `tight`
  const arms = {}, lines = new Map(), O = [0, 0.01];
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const hullOf = (pts) => {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), lo = [], up = [];
    for (const q of P) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    lo.pop(); up.pop(); return lo.concat(up);
  };
  const reach = (poly, dx, dz) => {
    let best = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const wx = a[0] - O[0], wz = a[1] - O[1], tt = (wx * ez - wz * ex) / den, uu = (wx * dz - wz * dx) / den;
      if (tt > best && uu >= -1e-6 && uu <= 1 + 1e-6) best = tt;
    }
    return best;
  };
  const lineAt = (y) => {
    y = Math.min(1.494, y); const key = Math.round(y * 1000); let L = lines.get(key); if (L) return L;
    const ring = (f, n) => { const r = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = f(Math.cos(a), Math.sin(a)); r.push([q[0], q[2]]); } return r; };
    const parts = [ring((c, sn) => trunk(y, c, sn), 20)];
    if (y < 1.49) for (const S of ['R', 'L']) if (arms[S]) parts.push(ring((c, sn) => arms[S](y, c, sn), 12));
    L = { parts, hull: hullOf([].concat(...parts)) }; lines.set(key, L); return L;
  };
  const drape = (a, y, off = 0, tight = 0) => {
    const L = lineAt(y), dx = Math.sin(a), dz = -Math.cos(a); let r = reach(L.hull, dx, dz);
    if (tight > 0) { let b = 0; for (const q of L.parts) b = Math.max(b, reach(q, dx, dz)); r = lerp(r, b || r, tight); }
    /* (round the front and the back of the arm's cap a little more is left: the arm turns in its sleeve as it hangs) */
    if (off > 0.008 && !far && y < 1.49) off += 0.008 * sm(0.999, 0.97, Math.abs(dx)) * sm(0.8, 0.9, Math.abs(dx));
    return [O[0] + dx * (r + off), y, O[1] + dz * (r + off)];
  };
  /* is the body's outside at this angle the arm, and not the trunk? */
  const armAt = (a, y) => { const L = lineAt(y), dx = Math.sin(a), dz = -Math.cos(a); let b = 0; for (let i = 1; i < L.parts.length; i++) b = Math.max(b, reach(L.parts[i], dx, dz)); return b > reach(L.parts[0], dx, dz); };
  /* whose bones cloth on the shoulder follows: the chest's, and out on the arm the sleeve's own */
  const onArm = (p, base, f = 1) => { const l = Math.hypot(p[0] - O[0], p[2] - O[1]) || 1, t = f * sm(0.84, 0.95, Math.abs(p[0] - O[0]) / l);   /* (shared round the shoulder, so that an edge slides when the arm is raised and does not tear) */ return t > 0.01 ? wmix(base, wArm(p[0] > 0 ? 'R' : 'L', p[1]), t) : base; };
  let later = null;

  // ---- the trunk's own cloth: what figure.js's coat is made of, corner by corner
  const W = { long, hidesLegs: long && !far && !s.child };
  W.trunk = (p, col, y, i, n) => {
    if (y < 1.0 || far) return { p, c: col };
    const flute = i % 2 ? 1 : -1, side = i === Math.round(n / 4) || i === Math.round((3 * n) / 4);
    if (s.surcoat && armour && y > 1.47) col = mul(worn(armour, p, 0.03), 0.9 + 0.2 * (Math.round(y * 60) % 2));   /* the mail stands out of a surcoat's neck */
    else if (mail && !s.surcoat) col = mul(col, 0.94 + 0.12 * ((i + Math.round(y * 60)) % 2));                      /* rings, row on row */
    else if (cloth) {
      /* cloth gathers into a belt and blouses over it; a seam runs down each side */
      const g = gs(y - 1.115, 0.04), f = 1 + 0.03 * gs(y - 1.13, 0.028) + 0.016 * flute * g;
      p = [p[0] * f, p[1], p[2] * f]; col = mul(col, 1 - 0.13 * (flute < 0 ? g : 0) - (side && y > 1.1 && y < 1.4 ? 0.12 : 0));
    } else if (hide) col = mul(col, 1 - (side && y > 1.08 && y < 1.42 ? (Math.round(y * 70) % 2 ? 0.3 : 0.08) : 0));   /* stitched down the sides */
    return { p, c: col };
  };
  /* a sleeve of mail is rings too */
  W.sleeve = (col, y) => (mail && !far ? mul(col, 0.92 + 0.16 * (Math.round(y * 60) % 2)) : col);

  // ---- a skirt: cloth hung from the belt. o.K, its sections down y ([y, half width, depth before, depth behind]);
  // o.amp(y), how deep its folds stand; o.w(x, y), whose bones; o.col(y, fold, p). It answers `at(y, a, grow)`, the
  // point of its cloth at an angle round from the front, so that what lies on it (an apron) can ask
  const hang = (o) => {
    const SK = curve(o.K), ns = Q.skirt, nf = Q.folds ? o.nf || 7 : 0, hem = o.K[o.K.length - 1][0], sub = Q.folds ? (o.sub === undefined ? 2 : o.sub) : far ? 0 : 1;
    const wave = (a) => (nf ? Math.sin(a * nf + 0.6 * Math.sin(a * 2)) : 0);
    const at = (y, a, grow = 0) => { const t = SK(Math.max(y, hem)), th = a - Math.PI / 2, f = (1 + o.amp(Math.max(y, hem)) * wave(a) + grow) * (1 + wo * 0.07 * gs(y - 0.93, 0.1)) * (s.child ? kidSkirt(y) : 1), /* (a woman's gown is taken in at the side where her hand hangs, or the hand at rest is inside the cloth: her arm hangs nearer than a man's; Session 3623) */ q = sect(Math.cos(th), Math.sin(th), t[1] * k * f * (o.shut ? 1 - wo * 0.14 * gs(y - 0.82, 0.08) : 1), t[2] * k * f, t[3] * k * f, 2.3); return [q[0], y, 0.004 + q[1]]; };
    let ys = SK.span(sub); if (o.band) ys = ys.concat([hem + o.band]).sort((a, b) => b - a);
    M.loft(ys, ns, (y, c, sn, j, i) => {
      const a = (i / ns) * Math.PI * 2, drop = j === ys.length - 1 && nf && o.ragged ? o.ragged * Math.sin(a * nf * 0.5 + 1) : 0, p = at(y, a); p[1] += drop;
      return { p, c: o.col(y, wave(a) * sm(1.0, hem, y), p), w: o.w(p[0], y, p[2]) };
    });
    /* its inside, seen from below and when it swings: dark, drawn in from the hem */
    const up = o.inside || [0.04];
    /* a long skirt near has a lining: the cloth's own inside from the hem to over the knee, fold for fold, in shade and
       shut across its top. Without it the far half of a skirt thrown forward by a running leg was not there at all,
       and the hills showed through where its inside should be */
    if (o.shut && !far) {
      const ly = ys.filter((y) => y < (o.shut === true ? 0.64 : o.shut)).reverse();
      M.loft(ly, ns, (y, c, sn, j, i) => { const a = (i / ns) * Math.PI * 2, p = at(y, a, -0.022), out = at(y, a) /* (it moves with the cloth it lines corner for corner, and is folded on the same diagonals, `turn`: it came through the front of every gown in a dark square; Session 3959) */; if (!j && nf && o.ragged) p[1] += o.ragged * Math.sin(a * nf * 0.5 + 1); return { p, c: mul(o.col(Math.max(y, 0.18), 0, p), lerp(0.34, 0.16, j / (ly.length - 1))), w: o.w(out[0], y, out[2]) }; }, { capB: true, flip: true, turn: true });
    } else
    if (!far || o.shut) M.loft([hem].concat(up.map((d) => hem + d)), ns, (y, c, sn, j, i) => { const p = at(y, (i / ns) * Math.PI * 2, j ? -0.1 - 0.12 * j : -0.03); return { p, c: j ? dark : mul(o.col(hem, 0, [0, hem, 0]), 0.3), w: o.w(p[0], y, p[2]) }; }, o.shut ? { capB: true, flip: true } /* (turned inward: it is what is seen INTO when the hem lifts, the far wall in shade) */ : {});
    return { at, hem, w: o.w, ys, ns };
  };
  /* whose bones a long skirt's cloth follows */
  const wLong = (x, y, z = 0) => {
    /* Above the knee, the thigh's. Below it the front goes with the shin, so that a leg thrown forward in a run
       carries the cloth before it and does not come through; the back keeps a share with the hips and hangs */
    const front = sm(0.03, -0.05, z), low = sm(0.56, 0.38, y);
    const h = sm(0.8, 1.02, y) + lerp(0.3, 0.04, front) * low, r = sm(-0.035, 0.035, x), sn = lerp(0.6, 0.92, front) * low, leg = 1 - h;
    return { hips: h, thighR: leg * (1 - sn) * r, thighL: leg * (1 - sn) * (1 - r), shinR: leg * sn * r, shinL: leg * sn * (1 - r) };
  };
  /* and a short one's: the thigh's own from a hand under the belt, or a lifted thigh comes through it */
  const wTunic = (x, y) => { const h = lerp(1, 0.08, sm(1.02, 0.8, y)), r = sm(-0.03, 0.03, x); return { hips: h, thighR: (1 - h) * r, thighL: (1 - h) * (1 - r) }; };
  const TUNIC = [[1.06, 0.142, 0.098, 0.096], [0.99, 0.168, 0.116, 0.121], [0.9, 0.189, 0.133, 0.14], [0.8, 0.2, 0.144, 0.151], [0.745, 0.205, 0.149, 0.155], [0.73, 0.206, 0.15, 0.156]];
  let skirt = null;
  W.skirts = () => {
    if (s.float) return;
    const metal = mail && !s.surcoat;
    if (long) {
      /* a dress or a robe: close on the hips and the thigh, so that it lies on the lap of one who sits, and full
         from the knee to the ankle */
      const dc = C(s.dress || s.surcoat || s.armour || s.tunic), up = (y) => (s.child && y < 0.76 ? 0.76 - (0.76 - y) * 0.68 : y);   /* (a girl's comes to the calf, and her stockings show; Session 3707) */
      skirt = hang({
        K: [[1.06, 0.142, 0.098, 0.096], [0.99, 0.168, 0.118, 0.122], [0.9, 0.19, 0.131, 0.138], [0.76, 0.202, 0.134, 0.146], [0.6, 0.212, 0.14, 0.154], [0.45, 0.23, 0.156, 0.172], [0.3, 0.25, 0.178, 0.194], [0.17, 0.27, 0.2, 0.216], [0.15, 0.272, 0.202, 0.218]].map((r) => [up(r[0]), r[1], r[2], r[3]]),
        nf: 9, sub: 1, amp: (y) => lerp(0.02, 0.085, sm(0.95, 0.2, y)), w: wLong, ragged: 0.006, inside: [0.1, 0.24], shut: true,
        col: (y, fold, p) => (y < up(0.172) ? mul(trim, 0.9 + 0.1 * fold) : mul(worn(dc, p, 0.09), 0.86 + 0.24 * fold - 0.05 * sm(0.5, 0.2, y))),
      });
    } else if (s.skirt === 'tunic') {
      const Kc = s.coat ? TUNIC.slice(0, 4).concat([[0.72, 0.211, 0.153, 0.16], [0.63, 0.218, 0.158, 0.167], [0.6, 0.22, 0.16, 0.169], [0.568, 0.221, 0.161, 0.17]]) : s.child ? TUNIC.slice(0, 4).concat([[0.72, 0.21, 0.152, 0.159], [0.635, 0.217, 0.157, 0.165], [0.62, 0.218, 0.158, 0.166]]) /* (a child's smock comes to the knee) */ : TUNIC, edge = s.coat ? C(s.coat) : trim, hemTop = s.coat ? 0.6 : s.child ? 0.64 : 0.75;
      /* under a surcoat the armour's own hem, a hand longer, cut in points if it is mail */
      if (s.surcoat && armour && !far) {
        const U = curve([[0.78, 0.196, 0.14, 0.147], [0.7, 0.2, 0.144, 0.151], [0.655, 0.201, 0.145, 0.152]]), ns = Q.skirt;
        M.loft([0.78, 0.672, 0.655], ns, (y, c, sn, j, i) => { const t = U(y), q = sect(c, sn, t[1] * k, t[2] * k, t[3] * k, 2.3), p = [q[0], y + (j === 2 && mail ? (i % 2 ? 0.014 : -0.006) : 0), 0.004 + q[1]]; return { p, c: mul(worn(armour, p, 0.03), mail ? 0.84 + 0.26 * ((i + j) % 2) : 0.9), w: wTunic(p[0], y) }; });
        M.loft([0.655, 0.7], ns, (y, c, sn, j) => { const t = U(y), f = j ? 0.8 : 0.96, q = sect(c, sn, t[1] * k * f, t[2] * k * f, t[3] * k * f, 2.3); return { p: [q[0], y, 0.004 + q[1]], c: dark, w: wTunic(q[0], y) }; });
      }
      /* in rags (Session 3635) the hem is the shirt's own cloth, frayed and uneven, with a patch sewn on the skirt's front;
         `skirtK` is a skirt that much fuller at the hem (boiled leather stands off the leg) */
      const rag = !!s.rags && s.armour === undefined && !s.surcoat, FL = s.skirtK || (s.woman && !s.child ? 1.08 : 1) /* (her thighs are as wide as the hem was, and her breeches came through it at every step; Session 4139) */, Kf = FL === 1 ? Kc : Kc.map((r) => { const f = 1 + (FL - 1) * sm(1.0, 0.76, r[0]); return [r[0], r[1] * f, r[2] * f, r[3] * f]; });
      skirt = hang({
        K: Kf, nf: Q.folds > 1 ? 9 : 7, amp: (y) => 0.075 * sm(1.03, 0.75, y) * (metal ? 0.55 : 1), w: wTunic, shut: s.child ? 0.86 : undefined /* (a smock to the knee is seen into as he walks: lined like a gown; Session 3707) */, inside: [0.04], sub: s.coat ? 1 : 2, ragged: rag ? 0.022 : 0,
        col: (y, fold, p) => (y < hemTop ? (rag ? mul(worn(coat, p, 0.1), 0.66 + 0.1 * fold) : mul(edge, 0.9 + 0.1 * fold)) : mul(worn(coat, p, metal ? 0.03 : 0.08), (0.88 + 0.2 * fold) * (metal ? 0.92 + 0.16 * (Math.round(y * 60) % 2) : 1))),
      });
    }
    if (s.apron && skirt) {
      W.apronAt = M.pos.length;   /* (figure-burnt.js leaves a lent one clean) */
      /* an apron: a panel of its own cloth on the skirt's front, from the belt, a little shorter than a long skirt
         and a little longer than a short one; a band across its top, and its strings round to the back */
      const ac = C(s.apron), top = 1.05, end = long ? 0.5 : 0.66, ns = skirt.ns, m = Math.max(1, Math.round((0.62 / (Math.PI * 2)) * ns)), nu = 2 * m + 1;
      /* (its points are the skirt's own, row for row and fold for fold, a centimetre further out and on the same
         bones: laid between them it was left behind where a knee lifted the skirt, and the skirt came through) */
      /* (and its hem is one of the skirt's own rows: ending between two, its last span bent where the skirt's did not, and
         the gown came through it at a lifted knee; Session 3626) */
      const hemY = skirt.ys.reduce((b, y) => (Math.abs(y - end) < Math.abs(b - end) ? y : b), skirt.ys[0]), rows = [top].concat(skirt.ys.filter((y) => y < top - 0.01 && y > hemY - 0.001)), nv = rows.length;
      M.grid(nu, nv, (i, j) => {
        const u = (i - m) / m, v = j / (nv - 1), y = rows[j], a = ((i - m) / ns) * Math.PI * 2, q = skirt.at(y, a), p = skirt.at(y, a, 0.085 + 0.03 * v), fold = Math.sin(u * 5 + v * 2);
        return { p, c: mul(worn(ac, p, 0.06), (j === 0 ? 0.8 : 0.93 + 0.07 * fold) * (i === 0 || i === nu - 1 || j === nv - 1 ? 0.84 : 1)), w: skirt.w(q[0], Math.max(y, skirt.hem), q[2]) };
      }, { inside: [0, 0.85, 0.05] });
    }
  };

  // ---- the head: its size, and what is worn on it
  W.head = (h0) => {
    if (hk !== 1) {
      for (let i = h0; i < M.pos.length; i += 3) for (let a = 0; a < 3; a++) M.pos[i + a] = HP[a] + (M.pos[i + a] - HP[a]) * hk;
      for (const d of defs) if (/^(jaw|lids|eye)/.test(d[0])) for (let a = 0; a < 3; a++) d[2 + a] = HP[a] + (d[2 + a] - HP[a]) * hk;
    }
    if (s.hollow) return;
    const hoodHide = s.helm === 'hood', was = M.tag; M.tag = s.helm ? 'head' : null;
    if (s.hood) hood(C(s.hood), null, !!s.helm);
    if (hoodHide) hood(C(s.helmC || 0x3a4034), C(s.helmTrim || s.helmC || 0x3a4034), true);
    else if (s.helm) helm();
    M.tag = was; if (s.circlet && !s.helm) circlet();
  };


  /* the head's own measure, read off the skull as figure.js makes it */
  const measure = () => {
    let X = 0, zF = 0, zB = 0; for (let y = 1.6; y <= 1.78; y += 0.02) { X = Math.max(X, skull(y, Math.PI / 2)[0]); zF = Math.min(zF, skull(y, 0)[2]); zB = Math.max(zB, skull(y, Math.PI)[2]); }
    return { X, zF, zB, top: skull(1.8, 0)[1], chin: skull(1.5635, 0)[1] };
  };
  /* A hood: hoops from its edge round the face back over the crown to a point behind, as a hood is cut; a roll at
     the edge, the dark inside it, and a cowl from the neck out onto the shoulders. `tr`, when given, is a hide hood's
     stitching; `close` draws it nearer the head (under a helmet, and for hide) */
  function hood(c, tr, close) {
    const m = measure(), t = tr ? 0.021 : close ? 0.012 : 0.018, H = { head: 1 }, hs = hk * 0.95 / 0.95;
    const cy = m.chin + 0.56 * (m.top - m.chin), cz = (m.zF + m.zB) / 2 + 0.004, rx = m.X + t, ryU = m.top - cy + t, rzF = cz - m.zF + t + 0.008, rzB = m.zB - cz + t + (close ? 0.004 : 0.02);
    /* (eD: under the face the edge comes forward again, to pass under the chin before the throat, where it is seen whole; behind the jaw it ran into the jaw's corner and seemed cut off square) */
    const e0 = 0.42, e1 = close ? 0.44 : 0.5, eD = far ? 0 : 0.3, ryD = (cy - m.chin + (far ? 0.014 : 0.02) * hs) / Math.sqrt(1 - (e0 + eD) * (e0 + eD));
    const nb = far ? 8 : 18, K = far ? 3 : 6, cen = [0, cy, cz];
    const g0 = (b) => Math.acos(e0 + e1 * Math.pow(Math.max(0, Math.cos(b)), 1.4) + eD * Math.pow(Math.max(0, -Math.cos(b)), 1.5));
    const P = (b, u, d = 0) => {
      const g = lerp(g0(b), Math.PI, u), sg = Math.sin(g), cg = Math.cos(g), cb = Math.cos(b), bag = close ? 0 : 0.016 * hs * sm(0.3, 0.85, u) * Math.max(0, cb + 0.3), wr = B ? 1 + 0.025 * Math.sin(b * 5 + u * 7) * sm(0, 0.4, u) : 1;
      /* (under the face the edge is squarer than an oval: it goes down beside the jaw and under it, and does not run into the jaw's corner) */
      const cl = cb > 0 || far ? cb : -Math.pow(-cb, 0.55);
      return [(rx - d) * sg * Math.sin(b) * wr, cy + ((cb > 0 ? ryU : ryD) - d) * sg * cl * wr + bag * 0.4, cz - ((cg > 0 ? rzF : rzB) - d) * cg + bag];
    };
    const B0 = (i) => ((i + 0.5) / nb) * Math.PI * 2;
    M.grid(nb, K + 1, (i, j) => { const b = B0(i), u = j / K, p = P(b, u); return { p, c: mul(worn(c, p, tr ? 0.06 : 0.1), (j === 0 ? 1.06 : 1) * (0.9 + 0.1 * Math.cos(b)) * (tr && B && i % 5 === 0 ? 0.74 : 1)), w: H }; }, { wrap: true, capB: true, inside: cen });
    if (!far) {
      /* the dark inside it, as far back as is seen past a cheek */
      M.grid(nb, 3, (i, j) => { const b = B0(i), p = P(b, j * 0.16, 0.004 + 0.003 * j); return { p, c: j ? dark : mul(c, 0.3), w: H }; }, { wrap: true, inside: cen, flip: true });
      /* and a roll round its edge */
      const nr = 4, rr = (tr ? 0.0075 : 0.0095) * hs;
      M.grid(nb, nr, (i, j) => {
        const b = B0(i), p = P(b, 0), q = (j / nr) * Math.PI * 2, o = [Math.sin(b), Math.cos(b)], r = rr * Math.cos(q);
        return { p: [p[0] + o[0] * r, p[1] + o[1] * r, p[2] - 0.002 + rr * Math.sin(q)], c: mul(tr || c, tr ? 0.9 + 0.2 * Math.sin(q) : 0.78 + 0.26 * Math.sin(q)), w: H };
      }, { wrap: true, inside: [0, cy, cz - rzF * 0.5] });
      M.grid(nb, 2, (i, j) => { const b = B0(i), p = P(b, 0), q = ((j ? 0 : nr - 1) / nr) * Math.PI * 2, o = [Math.sin(b), Math.cos(b)], r = rr * Math.cos(q); return { p: [p[0] + o[0] * r, p[1] + o[1] * r, p[2] - 0.002 + rr * Math.sin(q)], c: mul(tr || c, tr ? 0.9 + 0.2 * Math.sin(q) : 0.78 + 0.26 * Math.sin(q)), w: H }; }, { wrap: true, inside: [0, cy, cz - rzF * 0.5] });
    }
    /* the cowl: from inside the hood at the neck down to the collar, then lying on the slope of the shoulders, over
       their edge and a little way down the arm, close to it. Under a mantle it ends at the collar, for the mantle
       lies where it would. It is made last, when the arms are there to lie on */
    const top = cy - ryD * 0.55;
    later = () => {
      const was = M.tag; M.tag = tr ? 'head' : null;
      const nc = far ? 8 : 18, N0 = [[top, 0.074 * hs, 0.082 * hs, 0.08 * hs], [1.538, 0.09, 0.092, 0.094]];
      const rows = s.mantle ? [0, 1, 2] : far ? [0, 3, 4] : [0, 1, 2, 3, 3.5, 4], hemj = rows.length - 1;
      const ring = (jj, i, d = 0) => {
        const j = rows[jj], th = (i / nc) * Math.PI * 2, a = far ? th : th + 0.36 * Math.sin(2 * th), sa = Math.sin(a), ca = Math.cos(a), side = Math.abs(sa), front = Math.max(0, ca);
        /* (its top ring dips under the chin and rises beside the jaw to meet the hood's edge, so the opening is round) */
        const neck = (r) => [sa * r[1] * (r === N0[0] ? 1 + 0.16 * side * front : 1), r[0] + (r === N0[0] ? hs * (0.034 * sm(0.25, 0.95, side) - 0.008 * sm(0.5, 1, front)) : 0), 0.012 - ca * (ca > 0 ? r[2] : r[3])];
        if (j < 2) return neck(N0[j]);
        const ys = 1.466 + 0.014 * side, yh = 1.444 - 0.026 * front - 0.006 * side, fold = B ? 0.004 * Math.sin(a * 7 + 0.8) : 0;
        if (j === 2) { const n = neck(N0[1]), q = drape(a, 1.492, 0.015 - d), w = s.mantle ? 0.45 : 0.9; return [lerp(n[0], q[0], w), lerp(n[1], q[1], w * 0.93), lerp(n[2], q[2], w)]; }
        return j === 3 ? drape(a, ys, 0.017 - d) : j === 3.5 ? drape(a, (ys + yh) / 2, 0.018 - d) : drape(a, yh, 0.019 + fold - d);
      };
      const cw = (p) => (p[1] > 1.56 ? { head: 0.6, chest: 0.4 } : p[1] > 1.52 ? { neck: 0.4, chest: 0.6 } : onArm(p, { chest: 1 }));
      M.grid(nc, rows.length, (i, j) => { const p = ring(j, i); return { p, c: mul(worn(c, p, tr ? 0.06 : 0.1), 0.86 + 0.14 * (j / hemj) - (B && j === hemj ? 0.1 : 0)), w: cw(p) }; }, { wrap: true, inside: [0, 1.5, 0.01] });
      M.tag = was; if (tr && !far) M.tag = 'head'; if (tr && !far) M.grid(nc, 2, (i, j) => { const p = ring(hemj, i, j ? 0 : -0.004); return { p: [p[0], p[1] + (j ? 0 : 0.014), p[2]], c: mul(tr, 0.95), w: cw(p) }; }, { wrap: true, inside: [0, 1.44, 0.01] });
      M.tag = was;
    };
  }

  /* a circlet of gold leaves over the hair (`circlet`, its colour; Session 3859): a thin band, higher before than behind, and
     thirteen leaves standing out of it, the tallest over the brow */
  function circlet() {
    const c = C(s.circlet), was = M.tag, H = { head: 1 }, nu = far ? 10 : 36, off = s.hood ? 0.034 : 0.021, cen = [0, 1.735, 0.012], lie = (phi) => 1.742 + 0.012 * Math.cos(phi), at = (phi, dy, t) => skull(lie(phi) + dy, phi, off + t);
    M.tag = 'head';
    M.grid(nu, 4, (i, j) => { const phi = (i / nu) * Math.PI * 2, p = at(phi, [-0.006, -0.005, 0.005, 0.006][j], [-0.004, 0.002, 0.002, -0.004][j]); return { p, c: mul(c, j === 2 ? 1.25 : j === 1 ? 0.9 : 0.6), w: H }; }, { wrap: true, inside: cen });
    if (!far) for (let q = -6; q <= 6; q++) {
      const phi = q * 0.27, k = 1 - 0.5 * Math.abs(q) / 6, h = 0.036 * k + 0.008, wide = 0.0098 * (0.6 + 0.4 * k), lean = q * 0.05;
      for (const side of [1, -1]) M.grid(3, 5, (i, j) => { const v = j / 4, e = (i - 1) * side, ww = wide * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.86 * v)), a = phi + (e * ww + lean * h * v) / 0.1, p = at(phi, 0, 0.003 + 0.012 * Math.sin(v * 2.4) + (i === 1 ? 0.0025 : 0)), d = Math.hypot(p[0], p[2]); return { p: [Math.sin(a) * d, p[1] + h * v, -Math.cos(a) * d + (p[2] + Math.cos(phi) * d)], c: mul(c, i === 1 ? 1.35 : 0.85 + 0.3 * v), w: H }; }, {});
    }
    M.tag = was;
  }

  /* A helmet, on the skull's own shape: 'cap', boiled leather to the brow with a tongue over the nose's bridge;
     'nasal', an iron cone with a brow band and a bar down the nose; 'kettle', an iron dome with a brim all round.
     Over a hood it is made that much larger */
  function helm() {
    const c = C(s.helmC || 0x5a4028), tr = C(s.helmTrim || s.helmC || 0x5a4028), nu = far ? 8 : 20, H = { head: 1 }, off = s.hood ? 0.027 : 0.012, kind = s.helm, iron = grey(c) || !!s.helmPlate;
    const rim = kind === 'cap' ? 1.712 : 1.706, cone = kind === 'nasal', cen = skull(1.705, 0, 0); cen[2] = (skull(1.705, 0)[2] + skull(1.705, Math.PI)[2]) / 2;
    const at = (y, phi, t) => skull(Math.max(1.6, y), phi, t);
    const tj = far ? 3 : 4, ys = far ? [rim - 0.004, rim, rim + 0.016, 1.77, 1.8] : [rim - 0.004, rim - 0.002, rim, rim + 0.014, rim + 0.016, 1.745, 1.77, 1.787, 1.797, 1.8];
    M.grid(nu, ys.length, (i, j) => {
      const phi = (i / nu) * Math.PI * 2, y = ys[j], t = j === 0 ? off - 0.008 : off + (j < tj ? 0.0035 : 0), p = at(y, phi, t), up = (cone ? 0.05 * sm(1.72, 1.8, y) : 0) + (kind === 'kettle' ? 0.006 : 0);
      const kk = cone ? 1 - 0.3 * sm(1.75, 1.8, y) : 1, q = [p[0] * kk, p[1] + up * hk, cen[2] + (p[2] - cen[2]) * kk];
      /* iron takes the sky on its crown and a line of it along the ridge; leather is sewn of four pieces */
      const ridge = i === 0 || i === nu / 2, seam = !iron && B && (i % Math.round(nu / 4) === 0);
      const col = j === 0 ? dark : j < tj ? mul(tr, j === 1 ? 0.7 : iron ? 1.12 : 1) : iron ? mul(c, (0.84 + 0.34 * sm(1.72, 1.8, y)) * (ridge && B ? 1.22 : 1)) : mul(worn(c, q, 0.07), seam ? 0.66 : 1);
      return { p: q, c: col, w: H };
    }, { wrap: true, capB: true, inside: cen });
    if (kind === 'kettle') M.grid(nu, far ? 3 : 4, (i, j) => { if (far && j === 2) j = 3; const phi = (i / nu) * Math.PI * 2, p = at(rim + 0.004, phi, off), o = [0, 0.034, 0.036, 0][j] * hk, dy = [0.004, -0.012, -0.016, -0.002][j] * hk, l = Math.hypot(p[0], p[2] - cen[2]) || 1; return { p: [p[0] * (1 + o / l), p[1] + dy + 0.006 * hk, cen[2] + (p[2] - cen[2]) * (1 + o / l)], c: j === 3 ? mul(c, 0.4) : j === 1 ? mul(c, 1.2) : c, w: H }; }, { wrap: true, inside: [0, cen[1] - 0.04, cen[2]] });
    /* THE METALS' HELMS (Session 3950; OG-019). 'crested': bronze, with cheeks that leave the face and a stiff red crest from the brow to the nape.
       'great', the steel ones: cheeks that nearly meet and a ridge over the brow; `helmWing` a wing swept back from each temple, `helmHorn` a horn */
    if (kind === 'crested' || kind === 'great') {
      const great = kind === 'great', a0 = great ? 0.3 : 0.62, a1 = great ? Math.PI : 1.75, low = great ? 1.592 : 1.612, nc = far ? 4 : 9, cr = (y) => at(y, 0, off);
      for (const sx of [1, -1]) M.grid(nc, 5, (i, j) => { const u = i / (nc - 1), v = Math.min(j, 3) / 3, phi = sx * lerp(a0 + (great ? 0.03 : 0.14) * v, a1, u), y = lerp(rim - 0.002, lerp(low, great ? 1.628 : 1.662, Math.pow(u, great ? 3 : 1.3)), v), p = skull(Math.max(1.6, y), phi, off + (j === 4 ? -0.006 : 0.0015 + 0.004 * Math.min(1, v * 3)) + (great ? 0.03 * sm(0.45, 0.8, u) * Math.min(1, v * 3) : 0)); return { p: [p[0], y, p[2]], c: mul(c, j === 4 ? 0.3 : i === 0 || j === 3 ? 1.28 : 0.98 - 0.1 * v), w: H }; }, { inside: cen });
      const comb = (hi, wide, col, y0, y1) => { const n = far ? 6 : 14; M.grid(4, n, (i, j) => { const t = j / (n - 1), a = lerp(y0, y1, t), R = [cen[1] - 0.008, cen[2]], dir = [Math.cos(a), -Math.sin(a)], q = skull(Math.max(1.7, 1.705 + 0.095 * Math.max(0, dir[0])), a > 0 ? 0 : Math.PI, off), rr = dir[0] > 0.35 ? lerp(0.118, 0.105 * hk, dir[0]) : Math.hypot(q[1] - R[0], q[2] - R[1]), o = i === 1 || i === 2 ? hi * Math.sin(Math.PI * lerp(0.16, 0.9, t)) ** 0.6 : -0.012, x = (i < 2 ? 1 : -1) * wide; return { p: [x, R[0] + dir[0] * (rr + o), R[1] + dir[1] * (rr + o)], c: mul(col, i === 1 || i === 2 ? (j % 2 ? 1.25 : 0.95) : 0.7), w: H }; }, { wrap: true, capA: true, capB: true, inside: cen }); };
      if (s.helmCrest !== undefined) comb(great ? 0.032 : 0.062, great ? 0.0085 : 0.0125, C(s.helmCrest), 1.15, great ? -1.2 : -1.75);
      if (!far) { const b = cr(1.712); M.box([0, b[1] + 0.004, b[2] - 0.004], [0.052 * hk, 0.006, 0.004], mul(tr, 1.2), H); }
      if (s.helmKnap) for (const [a, L, r] of far ? [[0.45, 0.12, 0.03]] : [[0.72, 0.115, 0.022], [0.2, 0.135, 0.025], [-0.32, 0.105, 0.022], [-0.8, 0.08, 0.019]]) { const e = [cen[1] - 0.008, cen[2]], q = [Math.cos(a), -Math.sin(a)], back = [Math.cos(a - 0.55), -Math.sin(a - 0.55)]; splint([0, e[0] + q[0] * 0.105, e[1] + q[1] * 0.108], [0, e[0] + q[0] * 0.105 + back[0] * L, e[1] + q[1] * 0.108 + back[1] * L], r, s.helmKnap, H); }   /* (Session 4015) a comb of splinters, leaning back */
      /* a wing or a horn from each temple: a blade that bends as it goes up */
      const fin = s.helmWing !== undefined ? s.helmWing : s.helmHorn; if (fin !== undefined && !far) { const f = C(fin), wing = s.helmWing !== undefined; for (const sx of [1, -1]) for (let k0 = 0; k0 < (wing ? 3 : 1); k0++) { const p0 = skull(1.735 - k0 * 0.018, sx * (1.5 + (wing ? 0.12 : -0.25)), off), L = wing ? 0.125 - k0 * 0.03 : 0.115; M.grid(6, 7, (i, j) => { const v = j / 6, a = (i / 6) * Math.PI * 2, r = (wing ? 0.034 - 0.006 * k0 : 0.0145) * (1 - v) ** 0.7 + 0.0006, up = L * (wing ? v : Math.sin(v * 1.35)), outw = wing ? 0.012 + 0.045 * v : 0.052 * Math.sin(v * 2.1), bk = wing ? 0.1 * v * v + 0.022 * k0 : -0.012 * v; return { p: [p0[0] + sx * (outw + Math.cos(a) * r * (wing ? 0.22 : 1)), p0[1] + up, p0[2] + bk + Math.sin(a) * r], c: mul(f, 0.8 + 0.4 * v), w: H }; }, { wrap: true, capA: true, capB: true, inside: [p0[0] + sx * 0.012, p0[1] + L / 2, p0[2] + (wing ? 0.02 : 0)] }); } }
    }
    /* the bar runs from the band to the nose's tip and stands clear of it all the way (Session 3676: a straight box in the plane of the brow, it went in at the bridge and came out under the nose) */
    if (cone) {
      const a = at(1.712, 0, off + 0.003), b = noseAt(1.64, 0.008, hk), tip = Math.min(...[1.64, 1.645, 1.65, 1.655].map((y) => noseAt(y, 0.008, hk)[2])), w = [0.0095, 0.0075, 0.0085, 0.0105], mid = noseAt(1.665, 0.008, hk);
      M.grid(4, 4, (i, j) => { const v = j / 3, z = Math.min(lerp(a[2], tip, v), j === 2 ? mid[2] : 9), sx = i === 0 || i === 3 ? 1 : -1, back = i > 1 ? 0.004 : 0; return { p: [sx * w[j] * hk, lerp(a[1], b[1], v), z + back], c: mul(c, i > 1 ? 0.7 : 1.1), w: H }; }, { wrap: true, capA: true, capB: true, inside: [0, (a[1] + b[1]) / 2, (a[2] + tip) / 2 + 0.002] });
    }
    if (kind === 'cap') { const p = at(1.698, 0, off + 0.002); M.box([0, p[1], p[2] - 0.002], [0.011 * hk, 0.012 * hk, 0.004], c, H); }
  }

  /* adamant's splinters (Session 4015): four faces to a point, standing on a plate from `a` to `b` */
  const splint = (a, b, r, hex, w) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), n = d.map((v) => v / l), u = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [-n[1], n[0], 0], m = Math.hypot(...u), U = u.map((v) => v / m), V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], g = C(hex);
    for (let f = 0; f < 4; f++) { const at = (i, k, q) => { const t = (i + 0.2) * Math.PI / 2; return a.map((v, x) => v + d[x] * k + (U[x] * Math.cos(t) * 0.7 + V[x] * Math.sin(t)) * r * q); }, c = mul(g, [1.15, 0.62, 0.85, 0.42][f]); M.grid(2, 3, (i, j) => ({ p: at(f + i, [0, 0.24, 1][j], [0.7, 1, 0.03][j]), c, w }), { inside: a.map((v, x) => v + d[x] * 0.3) }); } };
  // ---- the arms: what the better gauntlets add, and a sleeveless coat's arm hole
  W.arm = (S, sx, arm) => {
    arms[S] = (y, c, sn) => arm(y, c, sn);
    const ring = (ys, go, col, o) => M.loft(ys, seg, (y, c, sn, j) => { const p = arm(y, sx * c, sn, go[j]); return { p, c: col(j, p), w: wArm(S, y) }; }, o);
    if (s.gauntlet && s.gauntletPlate) {
      /* steel: a bell up the forearm with a bright lip, a band at the wrist, and three plates over the back of the hand */
      const g = C(s.gauntlet), pl = C(s.gauntletPlate);
      if (far) ring([1.079, 1.066, 1.0, 0.955], [0.012, 0.025, 0.013, 0.009], (j) => (j < 2 ? mul(pl, 1.15) : g));
      else ring([1.079, 1.075, 1.062, 1.058, 1.0, 0.955], [0.012, 0.024, 0.025, 0.022, 0.013, 0.009], (j) => (j === 0 ? dark : j < 3 ? mul(pl, 1.15) : mul(g, j === 3 ? 0.8 : 1)));
      if (!far) {
        ring([0.937, 0.935, 0.92, 0.918], [0.016, 0.027, 0.027, 0.016], (j) => mul(pl, j === 1 ? 1.15 : 0.95));
        [[-0.017, 0.034, 0.0165], [-0.047, 0.036, 0.016], [-0.077, 0.034, 0.0145]].forEach(([ly, d, w], i) => M.box([sx * (ax + 0.036 - i * 0.001), 0.895 + ly, -0.002], [0.0055, w, d], mul(i % 2 ? g : pl, i % 2 ? 1 : 1.1), { ['hand' + S]: 1 }));
      }
    }
    if (s.gauntlet && s.gauntletKnap && !far) for (const [y, l] of [[1.04, 0.05], [1.0, 0.042], [0.965, 0.034]]) splint(arm(y, sx, 0.15, 0.008), [arm(y, sx, 0.15, 0.03)[0] + sx * 0.012, y + l, 0.022], 0.0125, s.gauntletKnap, wArm(S, y));
    if (s.gauntlet && s.gauntletFold && !far) {
      /* a soft glove: its cuff turned back, and a strap at the wrist */
      const f = C(s.gauntletFold);
      ring([0.943, 0.945, 0.985, 1.0, 1.004], [0.012, 0.025, 0.029, 0.029, 0.014], (j, p) => mul(worn(f, p, 0.08), j === 0 ? 0.4 : j === 3 ? 1.12 : 1));
      ring([0.92, 0.918, 0.908, 0.906], [0.02, 0.027, 0.027, 0.02], () => mul(f, 0.8));
    }
    if (s.gauntlet && s.gauntletHorn && !far) {
      /* a climber's glove (Session 3859): laced up the forearm, and four claws of horn sewn over the knuckles, each bent down past the finger */
      const f = C(s.gauntletHorn), g = C(s.gauntlet);
      for (const y of [0.932, 0.95, 0.968]) ring([y + 0.004, y + 0.003, y - 0.003, y - 0.004], [0.014, 0.021, 0.021, 0.014], () => mul(f, 0.62));
      for (let q = 0; q < 4; q++) { const z = -0.029 + q * 0.0185, x0 = ax + 0.028, y0 = 0.868; M.grid(5, 5, (i, j) => { const v = j / 4, a = (i / 5) * Math.PI * 2, r = 0.0078 * (1 - 0.86 * v), bow = 0.02 * Math.sin(v * 2.2); return { p: [sx * (x0 + bow + Math.cos(a) * r), y0 - 0.058 * v, z + Math.sin(a) * r], c: mul(f, 0.72 + 0.4 * v), w: { ['hand' + S]: 1 } }; }, { wrap: true, capA: true, capB: true, inside: [sx * (x0 + 0.01), y0 - 0.03, z] }); }
      M.box([sx * (ax + 0.03), 0.874, -0.001], [0.006, 0.009, 0.036], mul(g, 0.7), { ['hand' + S]: 1 });
    }
    M.tag = 'body';
    if (s.knap && s.pauldron !== undefined && !s.mantle) { const w = s.cloak ? { ['arm' + S]: 0.5, chest: 0.5 } : { ['cap' + S]: 1 }; for (const [x, z, X, Y, Z, r] of far ? [[0.03, 0, 0.13, 0.13, 0, 0.034]] : [[0.035, 0.012, 0.118, 0.115, 0.02, 0.031], [0.012, -0.045, 0.062, 0.1, -0.075, 0.026], [0.0, 0.058, 0.05, 0.085, 0.09, 0.025], [0.058, -0.02, 0.125, 0.04, -0.045, 0.024]]) splint([sx * (ax + x), 1.488 - x * 0.35, z], [sx * (ax + X), 1.488 + Y, Z], r, s.knap, w); }
    if (s.surcoat && !far && !s.mantle) ring([1.418, 1.414, 1.396, 1.392], [0.002, 0.01, 0.011, 0.002], (j, p) => mul(worn(C(s.surcoat), p, 0.06), j === 3 ? 0.4 : j === 2 ? 0.78 : 0.94));
    /* a cloth sleeve ends in a hem at the wrist, where nothing is worn over it */
    if (!(s.fire && s.fire.bare && s.fire.bare[S]) && B && s.bracer === undefined && !s.gauntlet && !s.rags && !s.linen && !s.bathe) ring([0.936, 0.934, 0.92, 0.918], [0.001, 0.0065, 0.007, 0.001], (j, p) => mul(worn(C(s.sleeve || s.tunic), p, 0.08), j === 3 ? 0.45 : j === 2 ? 0.8 : 1.04));
  };

  // ---- the legs: a steel greave's keel, wing and lips; a soft boot's turned top and straps
  W.leg = (S, sx, leg) => {
    const ring = (ys, go, col) => M.loft(ys, seg, (y, c, sn, j) => { const p = leg(y, sx * c, sn, go[j]); return { p, c: col(j, p), w: wLeg(S, y) }; });
    if (s.greaves && s.greavesPlate) {
      const pl = C(s.greavesPlate);
      ring([0.492, 0.488, 0.472, 0.468], [0.012, 0.024, 0.025, 0.014], (j) => mul(pl, j === 1 ? 1.18 : j === 3 ? 0.6 : 1));
      if (!far) {
        ring([0.144, 0.14, 0.126, 0.122], [0.01, 0.019, 0.02, 0.01], (j) => mul(pl, j === 1 ? 1.15 : 0.9));
        /* the keel down the shin */
        M.grid(3, 6, (i, j) => { const y = lerp(0.465, 0.15, j / 5), p = leg(y, (i - 1) * 0.3, -1, i === 1 ? 0.03 : 0.014); return { p, c: mul(pl, i === 1 ? 1.2 : 0.9), w: wLeg(S, y) }; }, { inside: [sx * 0.095, 0.3, 0] });
        if (s.greavesKnap) { splint(leg(0.47, sx * 0.25, -1, 0.008), [sx * 0.105, 0.6, leg(0.47, 0, -1, 0.05)[2]], 0.026, s.greavesKnap, wLeg(S, 0.45)); splint(leg(0.4, sx, -0.4, 0.004), [leg(0.4, sx, -0.4, 0.035)[0], 0.485, leg(0.4, sx, -0.4, 0.02)[2]], 0.017, s.greavesKnap, wLeg(S, 0.4)); }
        /* and a wing outside the knee */
        M.grid(6, 4, (i, j) => { const a = (i / 6) * Math.PI * 2, b = (j / 3) * 1.45; return { p: [sx * (0.095 + 0.066 * k + 0.02 * Math.cos(b)), 0.525 + 0.056 * Math.sin(b) * Math.sin(a), -0.004 + 0.05 * Math.sin(b) * Math.cos(a)], c: mul(pl, 1.05 - 0.2 * (j / 3)), w: { ['thigh' + S]: 0.5, ['shin' + S]: 0.5 } }; }, { wrap: true, capA: true, inside: [sx * 0.095, 0.525, 0] });
      }
    }
    if (s.greaves && s.bootFold && !far) {
      const f = C(s.bootFold);
      ring([0.494, 0.49, 0.43, 0.422, 0.42], [0.012, 0.027, 0.031, 0.028, 0.014], (j, p) => mul(worn(f, p, 0.08), j === 0 ? 0.4 : j === 4 ? 0.45 : j === 1 ? 1.1 : 1));
      for (const y of [0.3]) ring([y + 0.01, y + 0.008, y - 0.008, y - 0.01], [0.012, 0.021, 0.021, 0.012], () => mul(f, 0.82));
      M.box(leg(0.3, sx, 0, 0.022), [0.005, 0.01, 0.009], mul(trim, 0.8), wLeg(S, 0.3));
    }
    if (s.greaves && s.bootFur && !far) {
      /* a boot with its fur outside (Session 3859): six laps of it down the shin, each standing off at its foot, ragged and paler there */
      const f = C(s.bootFur), nu = 26, laps = 9;
      for (let q = 0; q < laps; q++) { const y = 0.492 - q * 0.041; M.grid(nu, 3, (i, j) => { const a = ((i + (q % 2) * 0.5) / nu) * Math.PI * 2, tooth = i % 2 ? 1 : 0.45, yy = y - (j === 0 ? 0 : j === 1 ? 0.03 : 0.036 + 0.036 * tooth), p = leg(Math.max(0.1, yy), Math.cos(a), Math.sin(a), [0.011, 0.02, 0.015 + 0.012 * tooth][j]); return { p, c: mul(f, (j === 0 ? 0.5 : j === 1 ? 0.95 : 1.3) * (0.78 + 0.44 * noise(i * 3.7, q * 5.1, 2.3))), w: wLeg(S, yy) }; }, { wrap: true }); }
    }
  };

  // ---- what lies over the body: the mantle; the long coat's studs, edge and strap; a surcoat's neck
  W.body = () => {
    if (later) later();
    /* the shoulder of a tunic: the trunk's cloth goes over the shoulder into the sleeve, with a seam where the sleeve
       is set in and a fold where the arm meets the chest, before and behind */
    if (!far && !s.linen && !s.bathe && s.pauldron === undefined && !s.mantle) for (const sx of [1, -1]) {
      const cut = s.hood || s.helm === 'hood' ? 3 : 0;   /* (a hood's cowl lies over the top of it) */
      const ys = [1.494, 1.48, 1.462, 1.44, 1.415, 1.392, 1.375].slice(cut), tg = [0, 0, 0.1, 0.4, 0.75, 1, 1].slice(cut), of = [0.001, 0.004, 0.005, 0.004, 0.0025, 0.001, 0].slice(cut);   /* (drawn in to the body as it goes down: it has no lower edge) */
      /* (a body of cloth, or of hide, goes over the shoulder in its own colour and ends on the arm in a ring, figure.js: only a surcoat or mail has the sleeve's colour here) */
      const sl = armour && (s.surcoat || mail) ? C(s.sleeve || s.tunic) : long && typeof s.dress === 'number' ? C(s.dress) : coat, a0 = 0.2 * Math.PI, a1 = 0.8 * Math.PI;
      const pt = (a, j) => drape(sx * a, ys[j], of[j], tg[j]);
      /* where the arm meets the chest on each row, before and behind: the seam, and the cloth's columns are set on it */
      const find = (j, from) => { const y = ys[j]; if (!armAt(sx * Math.PI / 2, y)) return Math.PI / 2; let lo = from, hi = Math.PI / 2; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; if (armAt(sx * m, y)) hi = m; else lo = m; } return (lo + hi) / 2; };
      const SF = ys.map((y, j) => find(j, a0)), SB = ys.map((y, j) => find(j, a1));
      const col = [[0, 0], [0, 0.5], [0, 1], [1, 0], [1, 0.25], [1, 0.5], [1, 0.75], [1, 1], [2, 0], [2, 0.5], [2, 1]];
      M.grid(col.length, ys.length, (i, j) => {
        const [part, e] = col[i], a = part === 0 ? lerp(a0, SF[j], e) : part === 1 ? lerp(SF[j], SB[j], e) : lerp(SB[j], a1, e), end = i === 0 || i === col.length - 1, y = ys[j];
        const p = end ? drape(sx * a, y, 0.0005, 1) : pt(a, j), seam = (part !== 1 && (i === 2 || i === 8)) || (part === 1 && (e === 0 || e === 1));
        return { p, c: mul(worn(part === 1 ? sl : long && typeof s.dress === 'number' ? C(s.dress) : coat, p, 0.08), seam ? (part === 1 ? 0.9 : 0.74) : 1), w: part === 1 || i === 2 || i === 8 ? wArm(sx > 0 ? 'R' : 'L', y) : onArm(p, wTorso(y)) };
      }, { inside: [sx * ax * 0.6, 1.42, 0.005] });
    }
    if (s.mantle) { M.lie = 0.012; mantle(); M.lie = 0; }   /* (laid on the shoulders once they are made: figure-lay.js; Session 4139) */
    /* A CUIRASS (Session 3950; OG-019): one shell over the mail, breast and back, lipped at the neck, the arms and the waist. `cuirass: 'muscle'` is cast to a
       body's shape; 'plate' has a keel down the breast, a second plate over the belly and lames under the belt; `cuirassMark` is what is laid on it */
    if (s.cuirass && armour) {
      const mus = s.cuirass === 'muscle', ns = far ? 10 : 40, pc = C(s.cuirassC === undefined ? s.armour : s.cuirassC), mk = s.cuirassMark !== undefined ? C(s.cuirassMark) : null, ys = far ? [1.47, 1.4, 1.25, 1.1, 1.076] : [1.468, 1.465, 1.445, 1.42, 1.395, 1.37, 1.345, 1.32, 1.3, 1.284, 1.27, 1.25, 1.232, 1.22, 1.208, 1.19, 1.172, 1.16, 1.148, 1.13, 1.115, 1.1, 1.09, 1.082, 1.079], g2 = (v, w) => Math.exp(-((v / w) ** 2));
      M.loft(ys, ns, (y, cs, sn, j) => {
        const f = sn < 0 ? -sn : 0, b = sn > 0 ? sn : 0, x = Math.abs(cs), end = j === 0 || j === ys.length - 1; let h = 0, sh0 = 1;
        if (mus) { const pec = f * g2(y - 1.345, 0.052) * g2(x - 0.42, 0.34), cut = f * g2(y - 1.284, 0.013) * g2(x - 0.4, 0.4), mid = f * g2(x, 0.075) * sm(1.4, 1.34, y), row = f * sm(0.5, 0.3, x) * (g2(y - 1.22, 0.009) + g2(y - 1.16, 0.009) + g2(y - 1.115, 0.009)), sp = b * g2(x, 0.07), bl = b * g2(y - 1.36, 0.05) * g2(x - 0.45, 0.2); h = 0.017 * pec - 0.008 * cut - 0.006 * mid - 0.005 * row - 0.006 * sp + 0.008 * bl; sh0 = Math.max(0.3, 1 + 0.34 * pec - 0.62 * cut - 0.5 * mid - 0.5 * row - 0.4 * sp + 0.2 * bl); }
        else { const keel = f * g2(x, 0.1), lap = g2(y - 1.19, 0.014), side = g2(x - 0.72, 0.05) * (f + b); h = 0.013 * keel * sm(1.44, 1.36, y) + (y > 1.19 ? 0.006 : 0) + 0.004 * f * sm(1.2, 1.3, y); sh0 = 1 + 0.3 * keel - 0.34 * lap - 0.2 * side + (y > 1.19 && y < 1.22 ? 0.2 : 0); }
        const lip = !end && (j <= 1 || j >= ys.length - 3), t = trunk(y, cs, sn), o = end ? 0.002 : 0.0135 + h + (lip ? 0.004 : 0), l = Math.hypot(cs, sn) || 1;
        return { p: [t[0] + cs / l * o, y, t[2] + sn / l * o], c: end ? mul(pc, 0.35) : lip && mk ? mul(mk, 1.05) : mul(pc, sh0), w: wTorso(y) };
      }, { inside: [0, 1.25, 0] });
      if (mk && !far) { const on = (x, y, o) => { const cc = x / (0.17 * k), t = trunk(y, cc, -Math.sqrt(Math.max(0, 1 - cc * cc))); return [t[0], y, t[2] - o]; };
        /* two lines from the shoulders to the middle of the breast, and a boss where they meet */
        if (!mus) { for (const sx of [1, -1]) M.grid(2, 7, (i, j) => { const u = j / 6, p = on(sx * lerp(0.105, 0.012, u), lerp(1.43, 1.285, u * u) + (i ? 0.011 : 0), 0.027 + 0.005 * u); return { p, c: mul(mk, i ? 1.2 : 0.8), w: wTorso(p[1]) }; }, { inside: [0, 1.3, 0.05] }); const p = on(0, 1.285, 0.034); M.box([p[0], p[1], p[2]], [0.013, 0.019, 0.005], mul(mk, 1.25), wTorso(1.285)); } }
      if (skirt && s.skirt === 'tunic') {
        if (mus) { /* strips of dyed leather hung from its lower edge, each with a stud */
          const n = far ? 8 : 16, sc = C(s.strips || s.trim); for (let q = 0; q < n; q++) { const a0 = (q + 0.08) / n * Math.PI * 2, a1 = (q + 0.92) / n * Math.PI * 2; M.grid(2, far ? 2 : 5, (i, j) => { const v = far ? j : j / 4, y = lerp(1.015, 0.83, v), a = i ? a1 : a0, p = skirt.at(y, a, 0.035 + 0.05 * v), r = skirt.at(y, a); return { p, c: mul(j === (far ? 1 : 4) ? pc : sc, (q % 2 ? 1.12 : 0.88) * (i ? 1 : 0.86)), w: skirt.w(r[0], y, r[2]) }; }, { inside: [0, 0.92, 0] }); }
        } else for (const [y0, y1, o, e] of [[1.015, 0.965, 0.03, 1.1], [0.972, 0.905, 0.045, 0.96], [0.912, 0.845, 0.06, 0.86]].slice(0, far ? 1 : 3)) M.loft([y0, (y0 + y1) / 2, y1 + 0.006, y1], far ? 8 : 24, (y, cs, sn, j, i) => { const a = (i / (far ? 8 : 24)) * Math.PI * 2, p = skirt.at(y, a, o + 0.012 * j), r = skirt.at(y, a); return { p, c: j === 3 ? mul(pc, 0.4) : j === 2 ? mul(mk || pc, 1.1) : mul(pc, e * (j ? 1 : 0.85)), w: skirt.w(r[0], y, r[2]) }; }, { inside: [0, 0.95, 0] });
      }
    }
    if (s.coat && !far) {
      const t = C(s.coat), on = (y, x, f, o = 0.004) => { const c = Math.max(-0.98, Math.min(0.98, x / (0.19 * k))), p = trunk(y, c, f * Math.sqrt(1 - c * c)); return [p[0], p[1], p[2] + f * o]; };
      /* studs in rows on the breast and the back */
      for (const f of [-1, 1]) for (const y of [1.17, 1.25, 1.33]) for (const x of [-0.118, -0.068, 0.068, 0.118]) { const p = on(y, x * k, f, 0.003); M.grid(4, 2, (i, j) => { const a = (i / 4) * Math.PI * 2 + 0.785; return { p: j ? [p[0], p[1], p[2] + f * 0.006] : [p[0] + 0.0085 * Math.cos(a), p[1] + 0.0085 * Math.sin(a), p[2]], c: mul(t, j ? 1.35 : 0.85), w: wTorso(y) }; }, { wrap: true, inside: [p[0], p[1], p[2] - f * 0.02] }); }
      /* the edge down the breast, where it closes */
      M.grid(2, 9, (i, j) => { const y = lerp(1.46, 1.09, j / 8), p = on(y, 0.004 + i * 0.02, -1, 0.005); return { p, c: mul(t, 0.8 + 0.2 * (j % 2)), w: wTorso(y) }; }, { inside: [0, 1.25, 0] });
      /* and a strap across, from the left hip to the right shoulder, before and behind */
      for (const f of [-1, 1]) M.grid(2, 9, (i, j) => { const u = j / 8, x = (-0.13 + 0.26 * u) * k, y = 1.1 + 0.34 * u + (i ? 0.03 : 0), p = on(y, x, f, 0.007); return { p, c: mul(worn(leather, p, 0.08), i ? 1 : 0.8), w: wTorso(y) }; }, { inside: [0, 1.25, 0] });
    }
  };

  /* The mantle: a short cape. From a band at the neck it follows the slope of the shoulders, bends at their edge
     and hangs a hand's breadth down the upper arm, close to it; to the breast before and the shoulder blades behind;
     closed at the throat with a clasp, edged in trim, with a few folds toward the hem */
  function mantle() {
    const mc = C(s.mantle), nu = far ? 8 : 22, V = far ? [0, 0.4, 1] : [0, 0.1, 0.2, 0.4, 0.58, 0.78, 0.92, 0.96, 1], nv = V.length, U1 = 0.4;
    const A = (i) => { const th = ((i + 0.5) / nu) * Math.PI * 2; return far ? th : th + 0.32 * Math.sin(2 * th); };   /* (set closer over the shoulders, where the arm's cap is round) */
    const A_ = (i) => ((i + 0.5) / nu) * Math.PI * 2;   /* round from the front; no column on the front line, where it closes */
    const wave = (a) => Math.sin(a * 7 + 0.7 * Math.sin(a * 3));
    const at = (a, u, d = 0) => {
      const sa = Math.sin(a), ca = Math.cos(a), back = Math.max(0, -ca), front = Math.max(0, ca), side = Math.abs(sa);
      const y1 = 1.468 + 0.014 * side, y2 = 1.392 - 0.014 * side * side - 0.085 * back * back + 0.004 * front;
      const n = [sa * 0.086, far ? 1.512 : 1.526, 0.01 - ca * 0.08], cap = far ? 0 : 0.009 * sm(0.55, 0.85, side) /* (and over the shoulder's cap a little more, where an arm brought across the breast lifts it) */;
      if (u <= U1) {
        const e = u / U1, q = drape(a, lerp(1.494, y1, e), 0.014 + cap * e - d), w = far ? e : sm(0, 0.6, e), p = [lerp(n[0], q[0], w), lerp(n[1], q[1], w), lerp(n[2], q[2], w)];
        if (far) return p;
        /* (never inside the coat it lies on: between the neck and the shoulder the straight way cut through the slope of the shoulders, and the coat stood out of it in teeth; Session 3959) */
        const o = drape(a, p[1], 0.009 - d); return Math.hypot(o[0] - O[0], o[2] - O[1]) > Math.hypot(p[0] - O[0], p[2] - O[1]) ? o : p;
      }
      const e = (u - U1) / (1 - U1), fold = B ? 0.004 * e * wave(a) : 0;
      return drape(a, lerp(y1, y2, e) + (B ? 0.004 * e * e * wave(a + 0.9) : 0), 0.014 + cap * (1 - 0.6 * e) + 0.003 * sm(0, 0.3, e) + fold - d);
    };
    const mw = (p, u) => (u < 0.1 ? { chest: 0.7, neck: 0.3 } : onArm(p, { chest: 1 }, sm(0.2, U1, u)));
    M.grid(nu, nv, (i, j) => { const a = A(i), u = V[j], p = at(a, u), fold = B ? wave(a) * sm(U1, 1, u) : 0; return { p, c: u > 0.9 && !far ? mul(trim, (0.92 + 0.1 * fold) * (u === 1 ? 0.7 : 1)) : mul(worn(mc, p, 0.09), 0.9 + 0.16 * fold - 0.08 * sm(0.2, 0, u)), w: mw(p, u) }; }, { wrap: true, inside: [0, 1.42, 0.01] });
    if (far) return;
    /* the hem's own thickness, turned in, and the band at the neck standing a little */
    M.grid(nu, 2, (i, j) => { const a = A(i), p = at(a, 1, j ? 0.011 : 0); return { p, c: j ? dark : mul(mc, 0.4), w: mw(p, 1) }; }, { wrap: true, inside: [0, 1.6, 0.01] });
    M.grid(nu, 3, (i, j) => { const a = A(i), p = at(a, 0); return { p: [p[0] * (1 + 0.02 * (j === 1)), p[1] + [0.0, 0.009, 0.01][j], 0.01 + (p[2] - 0.01) * (1 + 0.02 * (j === 1))], c: mul(mc, j === 2 ? 0.5 : 1.05), w: { chest: 0.7, neck: 0.3 } }; }, { wrap: true, inside: [0, 1.5, 0.01] });
    /* the clasp */
    const cl = at(0.0001, 0.12); M.box([0, cl[1] - 0.004, cl[2] - 0.004], [0.017, 0.011, 0.004], mul(trim, 1.15), { chest: 0.8, neck: 0.2 });
  }
  return W;
}
