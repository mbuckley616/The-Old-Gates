/* A region's land is worked out in rows, and more hands than one may do them (Session 3774). A sheet is one run of numbers laid in
   `n` rows of `w`, done `by` rows at a time (a slab); `row(j, a, b)` writes cells a to b of row j into it, a cell being `k` numbers
   (all of the row, if they are not given). `have[s]` says slab s is there, `left` how many are not, `given[s]` that somebody else
   worked it out. Whoever fills it passes over what is there, and `tell(s)`, if it is set, hears of each slab done here. `on` is a sheet
   this one leans on: nothing is done while that one is short.
   Two threads begin at the ends and the game itself in the middle (`way`: 1 from the first slab on, -1 from the last back, 0 from
   the middle out), so they meet once and nobody waits for anybody: with no threads at all the one hand does the whole */
export const sheet = (A, w, by, k, row, on) => { const n = A.length / w, m = Math.ceil(n / by); return { A, w, n, by, k, row, on, way: 0, have: new Uint8Array(m), given: new Uint8Array(m), left: m, tell: null }; };
export function* fill(S) {
  const m = S.have.length, mid = m >> 1, at = (i) => (S.way > 0 ? i : S.way < 0 ? m - 1 - i : i & 1 ? mid - 1 - (i >> 1) : mid + (i >> 1));
  while (S.left) for (let i = 0; i < m + (S.way ? 0 : m & 1); i++) {
    const s = at(i); if (s < 0 || s >= m || S.have[s]) continue;
    for (let j = s * S.by, e = Math.min(S.n, j + S.by); j < e && !S.have[s]; j++) { S.row(j, 0, S.w / S.k); yield; if (S.on && S.on.left) return; }
    if (!S.have[s]) { S.have[s] = 1; S.left--; if (S.tell) S.tell(s); }
  }
}
export const slab = (S, s) => S.A.slice(s * S.by * S.w, (s + 1) * S.by * S.w);
/* a slab from another thread. A thread fetches its files for itself, and for ten minutes after a new build that may be another copy
   than this page's: eight of its cells are worked out here as well (`sure` leaves that out), and all must agree. False: they did not */
export function put(S, s, D, sure) {
  if (S.have[s] || (S.on && S.on.left)) return true;
  const from = s * S.by, rows = Math.min(S.by, S.n - from), cells = S.w / S.k; if (D.length !== rows * S.w) return false;
  if (!sure) for (let q = 0; q < 8; q++) {
    const r = (q * 5 + s) % rows, c = (s * 131 + q * 397) % cells, o = r * S.w + c * S.k; S.row(from + r, c, c + 1);
    for (let i = 0; i < S.k; i++) if (S.A[from * S.w + o + i] !== D[o + i]) return false;
  }
  S.A.set(D, from * S.w); S.have[s] = S.given[s] = 1; S.left--; return true;
}
/* and everything another thread gave, and everything made from it, to be done again here */
export const refuse = (S) => { for (let s = 0; s < S.have.length; s++) if (S.have[s] && (S.given[s] || S.on)) { S.given[s] = S.have[s] = 0; S.left++; } };
