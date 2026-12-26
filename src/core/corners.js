/* Which corner of a drawing is one already met (Session 3587): the same place and facing, to the bit. A wall cut into squares
   has each of its corners in four of them, and what light falls there is asked once. `seen(i)` answers an earlier corner's
   number, or -1 and remembers this one. It keeps so many and forgets the oldest it must: a corner forgotten is only asked again */
export function corners(P, N) {
  const size = 1 << 14, at = new Int32Array(size).fill(-1);
  return (i) => {
    const k = i * 3, x = P[k], y = P[k + 1], z = P[k + 2], a = N[k], b = N[k + 1], c = N[k + 2];
    let h = Math.imul(x * 512 | 0, 73856093) ^ Math.imul(y * 512 | 0, 19349663) ^ Math.imul(z * 512 | 0, 83492791) ^ Math.imul((a * 3 + b * 5 + c * 7) * 64 | 0, 2654435); h = (h ^ h >>> 15) & size - 1;
    const j = at[h], q = j * 3;
    if (j >= 0 && P[q] === x && P[q + 1] === y && P[q + 2] === z && N[q] === a && N[q + 1] === b && N[q + 2] === c) return j;
    at[h] = i; return -1;
  };
}
