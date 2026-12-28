// The slip of paper beside a place pointed at on a map (Session 3907; Michael, 28 Dec 2026: "we should have tooltips for when we hover
// over locations that are both discovered & undiscovered"). ui/panels.js puts a round to point at over each place and asks here for the
// rest, by `G.mapSlip`: this file comes with what any game needs (game/late-all.js) and never in a start.
//   A REGION HAS SLIPS by one row of `SPOTS`: the region's id, and a function that hands back its places as { id, x, z, small, slip() }, in
// the numbers its map is asked in. What `slip()` hands back is laid out here:
//   { title, danger: { n, word, shade } or none, text, said (in somebody else's words), notes: [..], state: 'done' | 'left' | '', foot }
// The sea's are world/seaplaces.js's. The vale's are a trial, of nothing but what the journal has already: the day it was found, the last
// entry that names it, and an errand that is marked there. For another region the same row is enough (`written` knows every region's places);
// for it to say what a place is, how dangerous, and whether anything is left there, each place wants a row such as the sea's have.
import { G } from '../game/ctx.js';
import { written } from '../game/journal.js';
import { active, objective, stage, QUESTS } from '../game/quests.js';
import { dayLine } from '../game/calendar.js';
import { MARKS } from '../world/layout.js';
import { mapOf } from '../world/mapmarks.js';
import { regionOf } from '../world/regions.js';

/* what a region's places are, by the journal alone */
function journalSpots(region) {
  const here = active().map((q) => { const st = QUESTS[q].stages[stage(q)], m = st && st.mark && MARKS[st.mark]; if (!m || !objective(q) || regionOf(m.zone || 'vale') !== region) return null; const rooms = mapOf(region).rooms, d = (m.zone || 'vale') === region ? [m.x, m.z] : rooms && (rooms[m.zone] || rooms['*']); /* (within a room it is told at its door) */ return d ? { m: { x: d[0], z: d[1] }, say: objective(q) } : null; }).filter(Boolean);
  return written(region).map((r) => ({ id: r.id, x: r.x, z: r.z, slip: () => {
    const e = here.filter((o) => { let b = null, d = 1e9; for (const p of written(region)) { const c = Math.hypot(p.x - o.m.x, p.z - o.m.z); if (c < d) { d = c; b = p; } } return b.id === r.id && d < 200; });   /* (an errand is told at the place nearest to it, once) */
    return { title: r.name, notes: r.at ? ['Found on ' + dayLine(Math.floor(r.at / 24)) + '.'] : [], text: r.last ? r.last.text : 'Nothing written yet.', state: e.length ? 'left' : '', foot: e.map((o) => o.say).join(' · ') };
  } }));
}
const SPOTS = { sea: () => (G.seachart && G.seachart.spots ? G.seachart.spots() : []), vale: () => journalSpots('vale') };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const GAP = 8, EDGE = 8;
/* `host`: what it lies in, which has a place of its own on the page */
function make(host) {
  const s = el('div', 'pn-slip'); s.setAttribute('role', 'status'); s.hidden = true; host.appendChild(s);
  return {
    el: s, hide() { s.hidden = true; },
    /* `at`: the place's round, and `sheet` the map's, as they stand in the window */
    show(d, at, sheet) {
      s.textContent = ''; s.append(el('h3', '', d.title));
      if (d.danger) { const g = el('div', 'pn-slipdanger ' + d.danger.shade, 'Danger'); for (let i = 1; i <= 5; i++) g.append(el('i', i <= d.danger.n ? 'is-on' : '')); g.insertBefore(el('b', '', d.danger.word), g.firstChild.nextSibling); s.append(g); }
      if (d.text) s.append(el('p', d.said ? 'is-said' : '', d.text)); for (const n of d.notes || []) s.append(el('p', 'pn-slipnote', n));
      if (d.foot) s.append(el('p', 'pn-slipfoot' + (d.state ? ' is-' + d.state : ''), d.foot));
      s.hidden = false; s.style.left = s.style.top = '0'; const H = host.getBoundingClientRect(), w = s.offsetWidth, h = s.offsetHeight, W = innerWidth, T = innerHeight, cx = (at.left + at.right) / 2, cy = (at.top + at.bottom) / 2;
      /* beside it, on the side with more of the map; else on the other; else under it or over it. Never on it, and never past the window's edge */
      const mid = (v, len, all) => Math.max(EDGE, Math.min(all - EDGE - len, v - len / 2)), right = [at.right + GAP, mid(cy, h, T)], left = [at.left - GAP - w, right[1]], under = [mid(cx, w, W), at.bottom + GAP], over = [under[0], at.top - GAP - h];
      const fits = ([x, y]) => x >= EDGE && y >= EDGE && x + w <= W - EDGE && y + h <= T - EDGE, east = cx > (sheet.left + sheet.right) / 2, [x, y] = (east ? [left, right, under, over] : [right, left, under, over]).find(fits) || [under[0], cy > T / 2 ? EDGE : T - EDGE - h];
      s.style.left = x - H.left + 'px'; s.style.top = y - H.top + 'px';
    },
  };
}
G.mapSlip = { make, spots: (region) => (SPOTS[region] ? SPOTS[region]() : []) };
