// Names on a map that give way (Session 3975). A place's name is written where the place is, and a door's sign stands on its door: in a town the two meet, and the name was lost under the sign.
// `settle(names, marks, frame)` moves each name to the nearest clear spot beside where it was written, off every mark and off every other name. One with no clear spot near enough is left out until
// the map is looked at closer, for a name a long way from its place tells a lie. It moves them by the CSS `translate`, so the page's own `left`, `top` and `transform` are untouched.
// `gives(frame, key, names, marks)` is for a page that calls it every frame: it works again only when `key` has changed (how near one looks, what stands there), and once the change is over.
const GAP = 2, STEP = 4;
const box = (e, f) => { const r = e.getBoundingClientRect(); return { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height }; };
const meets = (a, x, y, b) => x < b.x + b.w + GAP && x + a.w + GAP > b.x && y < b.y + b.h + GAP && y + a.h + GAP > b.y;
/* the steps to try, the nearest first; up and down before sideways, as a name is wide and low */
const TRY = []; for (let i = -24; i <= 24; i++) for (let j = -14; j <= 14; j++) TRY.push([i * STEP, j * STEP, Math.hypot(i, j * 0.8)]); TRY.sort((a, b) => a[2] - b[2]);
export function settle(names, marks, frame) {
  const f = frame.getBoundingClientRect(); for (const e of names) { e.style.translate = 'none'; e.style.visibility = ''; }
  const taken = marks.map((e) => box(e, f)).filter((b) => b.w > 0), L = names.map((e) => ({ e, b: box(e, f) })).filter((q) => q.b.w > 0); if (!L.length) return false;
  L.sort((p, q) => q.b.w * q.b.h - p.b.w * p.b.h);   /* the greatest first: it has the fewest places to go */
  let left = 0; const to = [];
  for (const { e, b } of L) {
    const mx = b.x + b.w / 2, my = b.y + b.h / 2, in_ = mx > 0 && my > 0 && mx < f.width && my < f.height, far = [b.w * 0.75 + 14, b.h * 2.6 + 14];
    const t = TRY.find(([dx, dy]) => { if (Math.abs(dx) > far[0] || Math.abs(dy) > far[1]) return false; const x = b.x + dx, y = b.y + dy; return (!in_ || (x >= 3 && y >= 3 && x + b.w <= f.width - 3 && y + b.h <= f.height - 3)) && !taken.some((o) => meets(b, x, y, o)); });
    if (t) { taken.push({ x: b.x + t[0], y: b.y + t[1], w: b.w, h: b.h }); to.push([e, t]); } else { left++; to.push([e, null]); }
  }
  for (const [e, t] of to) { if (t) e.style.translate = t[0] + 'px ' + t[1] + 'px'; else e.style.visibility = 'hidden'; }
  return { names: L.length, left };
}
const last = new WeakMap();
export function gives(frame, key, names, marks) {
  let s = last.get(frame); if (!s) last.set(frame, s = { key: null, timer: 0 }); if (s.key === key) return; const first = s.key === null; s.key = key; clearTimeout(s.timer);
  const work = () => { if (frame.isConnected && !settle(names(), marks(), frame)) s.key = null; };   /* (nothing of it to be seen yet: asked again) */
  if (first) work(); else s.timer = setTimeout(work, 70);
}
