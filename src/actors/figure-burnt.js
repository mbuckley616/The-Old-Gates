// One who came out of a fire (Session 3983; Michael, 28 Dec 2026, of the four from Ashenmoor: "They should all be dirty / have torn or damaged clothes ... They do not look as
// though they've barely survived a horrific attack"). Anybody's look may carry `fire`, and actors/figure-shape.js lays it over whatever else they wear, in the same mesh and the
// same draw. Soot, burned cloth, torn cloth and bandages: no blood, and nothing of a wound.
//
//   soot   0 to 1: how black they are, by place: brow, cheeks, hands, the front of the coat, the cloth toward its hem
//   mud    0 to 1: how far up the legs and the skirt they are brown with wet ground
//   hem    metres: how far the hem of a skirt or a tunic is burned away, in tongues, no two of them alike
//   bare   { R, L }: a sleeve that ends there, torn, and a bare arm below it. 1.335 is the shoulder's seam (the sleeve gone), 1.136 the elbow
//   bind   { R, L }: [from, to], the heights on the arm a bandage goes round it (the wrist is at 0.9, the elbow at 1.155)
//   brow   true: a bandage round the head
//   loose  true: hair drawn back has come loose at the temples
//   wept   true: the soot has run under the eyes
//   spare  true: the apron is clean: somebody lent it
//   n      any number: which soot this one's is
//
// `redress(rig, look)` (actors/people.js) puts a person into another look where they stand, which is how it is washed off. A shape file: it asks the game for nothing.
export const LINEN = 0xcdc4ad;
const CHAR = [0.012, 0.0105, 0.0095], SCORCH = [0.055, 0.032, 0.018], MUD = [0.07, 0.05, 0.03];

/* the burned hem, soot and mud, on all that has been made. `at` is where the skirt's and the apron's corners are in it, [first, after the last]; `eye` where an eye stands */
export function burnt(M, s, K, at, eye) {
  const f = s.fire, { sm, gs, noise } = K, n = f.n || 0, P = M.pos, col = M.col, soot = f.soot || 0, mud = f.mud || 0, name = [];
  for (const k in M.idx) name[M.idx[k]] = k;
  const field = (x, y, z) => 0.5 + 0.34 * noise(x * 0.34 + n * 1.7, y * 0.3 + n, z * 0.36 - n) + 0.24 * noise(x * 0.95 - n, y * 0.8 + n * 2.3, z * 0.9);
  const into = (i, c, w) => { if (w > 0) for (let a = 0; a < 3; a++) col[i + a] += (c[a] - col[i + a]) * Math.min(0.97, w); };
  /* ---- the hem: drawn up in tongues, the rows over it closing up so that none passes another */
  if (f.hem && at[1] > at[0]) {
    let lo = 9; for (let i = at[0]; i < at[1]; i += 3) lo = Math.min(lo, P[i + 1]);
    const band = f.spare ? Math.min(f.hem * 2.2 + 0.05, 0.35) : f.hem * 2.2 + 0.05;   /* (over a lent apron's hem nothing moves, or the gown would come through it) */
    for (let i = at[0]; i < at[1]; i += 3) {
      const y = P[i + 1]; if (y > lo + band + 0.2) continue;
      const a = Math.atan2(P[i], P[i + 2]), tongue = Math.pow(0.5 + 0.28 * Math.sin(a * 3 + n) + 0.22 * Math.sin(a * 7 + n * 2.1), 1.4) * 0.8 + 0.2 * (0.5 + 0.5 * Math.sin(a * 11 + n * 3)), up = f.hem * Math.min(1, tongue);
      const t = Math.max(0, 1 - (y - lo) / band), y1 = y + up * t, over = y1 - (lo + up);
      if (!(f.spare && i >= at[2])) { into(i, SCORCH, 0.85 * (1 - sm(0.03, 0.1 + f.hem * 1.1, over))); into(i, CHAR, 0.97 * (1 - sm(0.02, 0.05 + f.hem * 0.6, over))); }
      P[i + 1] = y1;
    }
  }
  /* ---- soot and mud, corner by corner */
  for (let i = 0, v = 0; i < P.length; i += 3, v++) {
    const x = P[i], y = P[i + 1], z = P[i + 2], b = name[M.si[v * 4]] || '';
    if (/^eye/.test(b) || (f.spare && i >= at[2] && i < at[1]) || (M.linen && M.linen.some((r) => i >= r[0] && i < r[1]))) continue;
    const q = field(x, y, z); let k;
    if (/^(head|jaw|lid|lip|corn|brow|under)/.test(b)) { k = 0.78 * sm(0.4, 0.62, q) + 0.22; if (f.wept) k *= 1 - 0.85 * gs(Math.abs(x) - eye[0], 0.0055) * sm(eye[1] - 0.004, eye[1] - 0.012, y) * sm(eye[1] - 0.07, eye[1] - 0.045, y); if (/^lid|^under/.test(b)) k *= 0.6; }
    else if (/^(hand|thumb|fin)/.test(b)) k = 0.5 + 0.4 * sm(0.35, 0.62, q);
    else k = 0.3 + (0.5 + 0.1 * sm(0.05, -0.1, z) + 0.15 * sm(0.9, 0.4, y)) * sm(0.42, 0.6, q) + 0.25 * sm(0.4, 0.05, y);
    into(i, CHAR, k * soot);
    if (mud) into(i, MUD, mud * (/^(hand|thumb|fin)/.test(b) ? 0.55 * sm(0.3, 0.6, 1 - q) : 0.9 * sm(0.62, 0.2, y + 0.3 * (q - 0.5))));
  }
}
/* a strip wound round and round, from a to b: rows of corners by `ring(y, out)`, each turn lying over the last */
export function bound(M, K, seg, a, b, point, w, tint = 1) {
  const c = K.mul(K.C(LINEN), tint), turns = Math.max(2, Math.round((a - b) / 0.022)), ys = [a + 0.002], o = [0.001], sh = [0.6], from = M.pos.length;
  for (let k = 0; k < turns; k++) { const y0 = a - ((a - b) * k) / turns, y1 = a - ((a - b) * (k + 1)) / turns; ys.push(y0, y1 + 0.003); o.push(0.0085, 0.0062); sh.push(1.02, 0.72); }
  ys.push(b - 0.002); o.push(0.001); sh.push(0.5);
  M.loft(ys, seg, (y, cs, sn, j) => { const p = point(y, cs, sn, o[j]); return { p, c: K.mul(K.worn(c, p, 0.08), sh[j]), w: w(y) }; });
  (M.linen = M.linen || []).push([from, M.pos.length]);
}
