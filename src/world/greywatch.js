/* global THREE */
// Greywatch, the fort (backlog 4.6, "a lesser gate, a fort and a lair"; Session 3481). The map's place 6
// (docs/regions/deepwood-road.md): "a ruined watchtower in a broken ring wall between Droichead and Thorngate, with
// outlaws in its yard and sentinels outside, reached by a side path. The region's fight you choose to take, and a way
// to see the road from above." The canon holds it lore-light: old, abandoned, "locals call it Greywatch", kept now by
// people who do not want to be found. Nobody here is named and nobody speaks.
//
// What stands (in the fort's own frame, turned `rot`: u east, w south of its middle, heights over the yard):
//   the ring wall    sixteen lengths about a yard forty metres across, 5.2 m high where it is whole, with a walk on
//                    its southern half behind a parapet. Two lengths are down and patched in palisade: the east one
//                    has four stakes pulled out of it, and is a way in; the west one is whole. North-west the wall
//                    has slumped to under two metres, with its own stone lying outside it: a jump and a pull
//   the gatehouse    two piers and the arch between them, still standing, a deck over it at the walk's height and a
//                    stub of turret at each outer corner. The lintel of an inner door lies in the yard
//   the tower        at the back of the yard: nine metres square and twenty to its roof, four storeys. Its stair is
//                    gone but for stubs left in the walls, and of each floor a piece is left: the way up is ten jumps
//                    and pulls round the inside of the well (no rise over 1.8 m, no gap over a metre), and needs no
//                    power. Half its roof is left, with a chest on it, and the walls' tops to stand on over that
//   the yard         three tents, a cook fire, a horse line with nothing tied to it, a dry well, two footings of an
//                    older building to stand behind, casks and crates, and a locked strongbox by the largest tent
//   the stair        a flight up the inside of the wall west of the gate, to the walk
// Three ways in, then: the gate (under two archers on the wall), the east palisade's gap (out of their sight until you
// are through it), and the slumped corner behind the tower (nobody watches it, and it comes down beside the tower's
// blind side). The walk is reached by the stair, or up the stepped end of the wall by the east gap.
//
// The land is levelled under it (`greyLand`, laid over the Deepwood's `raw` by the one call at the foot of
// world/deepwood.js: the upland falls about 0.15 a metre to the south here, six metres across the ring), and the wood
// is cleared about it and along its path. Everything a body can touch is solid as drawn. Every number is a first guess.
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { spline, smooth, lerp, clamp, distToPath, rng } from '../core/util.js';
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { band } from '../actors/band.js';
import { CHIEF_LOOK } from '../actors/chief.js';   /* the Outlaw Chief's dress (Session 3511), on a line of its own */   /* the fort is one band (Session 3510), on a line of its own */

/* `y`: the yard's level. `R`: the ring wall's middle line. `wall`, `thick`: its height where whole, and its width.
   `level`: the land is the yard's level inside the first and its own outside the second. `clear`: no tree nearer */
export const GREY = { x: -310, z: -332, y: 152, rot: 0.3, R: 20, wall: 5.2, thick: 2, level: [25, 44], clear: 33, name: 'Greywatch' };
mapMark('deepwood', GREY.name, GREY.x, GREY.z, 'fort', { side: 'n', at: 'at Greywatch', near: 60 });   /* on the Deepwood's map (world/mapmarks.js; Session 3492) */
const CR = Math.cos(GREY.rot), SR = Math.sin(GREY.rot), Y = GREY.y;
export const greyAt = (u, w) => [GREY.x + u * CR + w * SR, GREY.z - u * SR + w * CR];
/* the yaw of one who faces (du, dw) in the fort's frame */
const yawTo = (du, dw) => Math.atan2(-(du * CR + dw * SR), -(-du * SR + dw * CR));

/* the side path: off the road north of the bridge, west along the slope's shoulder over the gully, and up to the gate */
const PATH = [[-144, -347], [-176, -331], [-214, -309], [-250, -296], [-279, -289], [-295, -292], greyAt(0, 30), greyAt(0, 22.5), greyAt(0, 13)];
export const WAY = spline(PATH, 3);
const APPROACH = [...greyAt(12, 44), 30];

/* the tower: its middle in the fort's frame, half its width, its walls' width, its storeys' floors */
const TOWER = { u: 0, w: -9, half: 4.5, wall: 1.2, floors: [5, 10, 15, 20] };
/* where the jump-ins stand, and what each looks at */
export const GREY_AT = {
  path: (() => { const [x, z] = [-262, -293.2], [tx, tz] = greyAt(-3, 6); return [x, z, Math.atan2(-(tx - x), -(tz - z))]; })(),
  yard: [...greyAt(0, 17.9), yawTo(0, -1)],
  top: [...greyAt(TOWER.u - 1.9, TOWER.w - 0.4), yawTo(0.75, 1)], topY: Y + TOWER.floors[3],
  road: (() => { const [x, z] = [-176, -331], [tx, tz] = [GREY.x, GREY.z]; return [x, z, Math.atan2(-(tx - x), -(tz - z))]; })(),
};

/* the land under it: the yard's level to 25 m, the upland's own from 44 */
export function greyLand(h, x, z) {
  const d = Math.hypot(x - GREY.x, z - GREY.z);
  return d >= GREY.level[1] ? h : lerp(h, Y, smooth(GREY.level[1], GREY.level[0], d));
}
/* how much of the wood is left standing: none on the fort or its bank, none on the path */
export function greyClear(x, z) {
  const d = Math.hypot(x - GREY.x, z - GREY.z); if (d > 230) return 1;
  let k = smooth(GREY.clear - 6, GREY.clear + 5, d);
  /* and the bank below the gate is open, so that the fort is seen from the path and the path from the wall */
  k *= smooth(APPROACH[2] - 5, APPROACH[2] + 4, Math.hypot(x - APPROACH[0], z - APPROACH[1]));
  if (k > 0) k *= smooth(3.5, 8, distToPath(WAY, x, z)[0]);
  return k;
}

/* Its outlaws: ids of place and index. Two on the path below the gate, two archers on the wall either side of the
   gatehouse (`stay`: each keeps the post, and looks out over the path, not into the yard), and six in the yard: their
   chief by the fire, three blades (one behind a shield) and two archers, one by the tower's door and one on the gatehouse's inner side. [u, w, kind, looks at, more] */
const WHO = [
  [1.6, 33.5, 'bandit', [1, 60]], [-2.2, 36.5, 'archer', [-2, 60]],
  [7.4, 18.6, 'archer', [9, 60], { y: Y + GREY.wall, stay: true, post: true }], [-7.4, 18.6, 'archer', [-9, 60], { y: Y + GREY.wall, stay: true, post: true }],
  [1.2, 3.6, 'chieftain', [0, 20], { weapon: 'greataxe', look: CHIEF_LOOK, muster: [greyAt(2.5, 27.5), greyAt(25, -1.3), greyAt(-2, 40), greyAt(-9, -13)] }],   /* the Outlaw Chief (actors/chief.js; Session 3511), and where the men his call brings come from: outside the gate, outside the gap, down the bank, behind the tower */
  [5.2, 8.4, 'bandit', [0, 20], { shield: true, weapon: 'sword' }],
  [-8.2, 0.6, 'bandit', [0, 6]], [8.6, -2.6, 'bandit', [3, 5]],
  [-2.4, -2.6, 'archer', [0, 20], { stay: true }], [10.6, 5.2, 'archer', [0, 20]],
];
export const FOES = WHO.map(([u, w, kind, to, more], i) => { const [x, z] = greyAt(u, w); return { id: 'greywatch:' + i, kind, x, z, yaw: yawTo(to[0] - u, to[1] - w), band: 'greywatch', ...(more || {}) }; });
GREY_AT.ids = FOES.map((f) => f.id); GREY_AT.outside = [FOES[0].id, FOES[1].id]; GREY_AT.chief = FOES[4].id;

/* ---- The fort is one band (actors/band.js; Session 3510): strike one and the horn is blown, and all ten come.
   How they come is the fort's to say, and a foe asks its zone for it (`via`, world/collide.js): where one at `a` must
   make for first to come at `b`, or null where the way is straight. The fort answers from a plan of its own ground
   (`NAV`): a square of half-metre cells, 72 m across in the fort's frame, each open or shut as the zone's own solids
   leave a body room to stand on the ground there (asked of the zone once, the first time anyone needs a way). A way
   is the shortest over open cells, and what is handed back is the furthest point along it that can be walked to
   straight. So one inside comes out by the gate or the east palisade's gap, whichever is nearer its mark, round the
   tower, the tents and the well; one outside goes round the ring; and all of them go home the same way.
   The slumped corner is a jump and a pull, and nobody of the band takes it. One who cannot come at the player at all
   (on the wall's walk, up the tower) comes to the ground under them, and then does as any foe does that is balked
   (actors/foes.js, `BALK`): it draws off to its place, mends, and comes again when the player has moved.
   The two archers of the yard do not come out: each runs to the stair and up it to the walk west of the gate
   (`STATIONS`), and shoots from there over the yard and the bank below the west wall. The two on the gate's posts
   keep them (`post` on their rows). The chief comes last. */
const seg14 = (x, z) => { const a = 14 * Math.PI / 8, c = Math.cos(a), sn = Math.sin(a); return [GREY.R * sn + x * c + z * sn, GREY.R * c - x * sn + z * c]; };
const STAIR = [seg14(-4.6, -1.62), seg14(3.9, -1.62), seg14(3.7, -0.1)];   /* its foot, its head, and the step across onto the walk */
const STATIONS = { 'greywatch:8': [...STAIR, seg14(1.05, -0.1)], 'greywatch:9': [...STAIR, seg14(-1.05, -0.1)] };   /* the one who gets there first goes furthest along */
const NAV = { half: 36, cell: 0.5, n: 144, shut: null, body: 0.42 };
const _v = { x: 0, z: 0, run: true }, _q = { x: 0, y: 0, z: 0 }, hyp = Math.hypot;
function plan(zone) {
  const n = NAV.n, shut = NAV.shut = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, z] = greyAt(-NAV.half + (i + 0.5) * NAV.cell, -NAV.half + (j + 0.5) * NAV.cell), y = heightAt(x, z);
    _q.x = x; _q.y = y; _q.z = z; if (zone.resolve(_q, NAV.body, y, 1.7)) { shut[j * n + i] = 1; continue; }
    /* and again from the knees: a rail at the chest is overhead to the zone, which lets a body stand under its middle and holds it off at its edges */
    _q.x = x; _q.z = z; if (zone.resolve(_q, NAV.body, y + 0.5, 1.2)) shut[j * n + i] = 1;
  }
}
const cellOf = (v) => clamp(Math.floor((v + NAV.half) / NAV.cell), 0, NAV.n - 1), mid = (i) => -NAV.half + (i + 0.5) * NAV.cell;
/* can one walk straight from cell to cell */
function clearLine(i0, j0, i1, j1) {
  const n = NAV.n, steps = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0)) * 2;
  for (let k = 1; k <= steps; k++) { const t = k / steps; if (NAV.shut[Math.round(j0 + (j1 - j0) * t) * n + Math.round(i0 + (i1 - i0) * t)]) return false; }
  return true;
}
/* the nearest open cell to one that is shut (a mark on a wall, or a body pressed to one) */
function openBy(i, j) {
  const n = NAV.n; if (!NAV.shut[j * n + i]) return [i, j];
  for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj;
    if (a >= 0 && b >= 0 && a < n && b < n && !NAV.shut[b * n + a]) return [a, b];
  }
  return null;
}
const _g = new Float32Array(NAV.n * NAV.n), _from = new Int32Array(NAV.n * NAV.n), _open = [];
/* the shortest way over open cells (A*, eight ways, no corner cut), and of it the furthest point walked to straight: [u, w], or null where the mark itself is */
function wayTo(A, B) {
  const n = NAV.n, s = openBy(cellOf(A[0]), cellOf(A[1])), g = openBy(cellOf(B[0]), cellOf(B[1])); if (!s || !g) return null;
  if (clearLine(s[0], s[1], g[0], g[1])) return null;
  const S = s[1] * n + s[0], E = g[1] * n + g[0]; _g.fill(1e9); _g[S] = 0; _from[S] = -1; _open.length = 0; _open.push(S);
  const f = (c) => _g[c] + hyp((c % n) - g[0], Math.floor(c / n) - g[1]);
  let found = false, guard = 0;
  while (_open.length && guard++ < 30000) {
    let bi = 0, bf = f(_open[0]); for (let k = 1; k < _open.length; k++) { const v = f(_open[k]); if (v < bf) { bf = v; bi = k; } }
    const c = _open[bi]; _open[bi] = _open[_open.length - 1]; _open.pop();
    if (c === E) { found = true; break; }
    const ci = c % n, cj = Math.floor(c / n);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue;
      const q = b * n + a; if (NAV.shut[q]) continue; if (di && dj && (NAV.shut[cj * n + a] || NAV.shut[b * n + ci])) continue;
      const cost = _g[c] + (di && dj ? 1.4142 : 1); if (cost < _g[q]) { if (_g[q] > 1e8) _open.push(q); _g[q] = cost; _from[q] = c; }
    }
  }
  if (!found) return null;
  /* back along it from the mark to the first cell that is a straight walk from here */
  let c = E; while (c !== S && c >= 0 && !clearLine(s[0], s[1], c % n, Math.floor(c / n))) c = _from[c];
  if (c === S || c < 0) { c = E; while (_from[c] !== S && _from[c] >= 0) c = _from[c]; }   /* pressed to a corner: the way's first step */
  return [mid(c % n), mid(Math.floor(c / n))];
}
function greyWay(a, b, e) {
  const dx = a.x - GREY.x, dz = a.z - GREY.z, lim = NAV.half - 1;
  const A = [dx * CR - dz * SR, dx * SR + dz * CR]; if (Math.abs(A[0]) > lim || Math.abs(A[1]) > lim) return null;
  if (!NAV.shut) plan(zoneOf);
  const bx = b.x - GREY.x, bz = b.z - GREY.z;
  let B = [bx * CR - bz * SR, bx * SR + bz * CR], to = null;
  /* one with a station: there by its marks, each in turn, and home by them again */
  const st = e && e.station;
  if (st) {
    if (b === e.home) { e.posted = false; if (e.stn > 0) { const q = st[e.stn - 1]; if (hyp(A[0] - q[0], A[1] - q[1]) < 0.7) e.stn--; if (e.stn > 0) to = st[e.stn - 1]; } }
    else {
      if (e.posted && a.y > Y + GREY.wall - 1) return null; e.posted = false;
      let i = Math.min(e.stn || 0, st.length - 1); if (i >= 2 && a.y < Y + GREY.wall - 1) i = 0;   /* shoved off the walk: to the stair's foot again */
      if (hyp(A[0] - st[i][0], A[1] - st[i][1]) < 0.7 && (i < 1 || a.y > Y + GREY.wall - 0.6)) i++;
      e.stn = i; if (i >= st.length) { e.stn = st.length; e.posted = true; return null; }
      if (i) to = st[i]; else B = st[0];
    }
  }
  if (!to) {
    /* a way is kept four tenths of a second, or until its point is reached */
    const nav = e ? (e.nav || (e.nav = { t: -9, to: null })) : null;
    if (nav && G.t - nav.t < 0.4 && (!nav.to || hyp(A[0] - nav.to[0], A[1] - nav.to[1]) > 0.6)) to = nav.to;
    else { to = wayTo(A, [clamp(B[0], -lim, lim), clamp(B[1], -lim, lim)]); if (nav) { nav.t = G.t; nav.to = to; } }
    if (!to) { if (st && b !== e.home && !e.stn) to = st[0]; else return null; }
  }
  [_v.x, _v.z] = greyAt(to[0], to[1]); return _v;
}
let zoneOf = null;
band('greywatch', { zone: 'deepwood', at: [GREY.x, GREY.z], line: 'A horn sounds over Greywatch', last: (e) => e.type === 'chieftain', station: (e) => STATIONS[e.id] || null });

const GREYS = [0x7c7d74, 0x71726a, 0x85867c, 0x6a6c65], PLANKS = [0x6b5236, 0x5f4a31, 0x75593a, 0x54422d], BEAM = 0x45341f, STAKE = [0x5a4630, 0x4f3e2b, 0x64503a];

function build(g, zone) {
  const M = new Mesher(3481), R = rng('greywatch'), out = { fires: [], smokes: [], chests: [] };
  { const was = zone.via; zoneOf = zone; NAV.shut = null; zone.via = (p, q, e) => (was && was(p, q, e)) || greyWay(p, q, e); }   /* how the fort's own come and go (Session 3510) */
  const wet = (y) => 0.55 * clamp(1 - (y - Y) / 2.6, 0, 1);
  M.surfAt = (v, s) => (s === SURF.ruin ? 14 + 0.9 * wet(v.y) : s === SURF.block ? 15 + 0.45 * wet(v.y) : s);
  M.at(GREY.x, Y, GREY.z, GREY.rot);
  const zb = (u, w, hu, hw, yaw, y0, y1) => zone.box(...greyAt(u, w), hu, hw, yaw + GREY.rot, Y + y0, Y + y1);
  const zf = (u, w, hu, hw, yaw, y, high) => zone.floor(...greyAt(u, w), hu, hw, yaw + GREY.rot, Y + y, !!high);
  const zc = (u, w, r, y0, y1) => zone.circle(...greyAt(u, w), r, Y + y0, Y + y1);
  /* a block of the old stone from y0 to y1, solid, and stood on unless `top` is false. `high`: an upper stage, which
     holds only who stands on it (world/collide.js) */
  const stone = (u, w, hu, hw, y0, y1, yaw = 0, o = {}) => {
    M.ink(o.hex || R.pick(GREYS), o.surf || SURF.ruin, 0.1).box(u, (y0 + y1) / 2, w, hu, (y1 - y0) / 2, hw, yaw, o.foot || 0.82);
    zb(u, w, hu, hw, yaw, y0 <= 0 ? -3 : y0, y1); if (o.top !== false) zf(u, w, hu, hw, yaw, y1, o.high);
  };
  const wood = (u, y, w, hu, hy, hw, yaw = 0, hex) => M.ink(hex || R.pick(PLANKS), SURF.wood, 0.12).box(u, y, w, hu, hy, hw, yaw);
  /* loose stone lying about (x, z): the big ones solid and stood on, the small ones only drawn */
  const rubble = (u, w, spread, n, big = 0.5) => {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * spread, x = u + Math.cos(a) * d, z = w + Math.sin(a) * d, k = R.range(0.16, big), yaw = R() * 3, hy = k * R.range(0.5, 0.8);
      M.ink(R.pick(GREYS), SURF.block, 0.14).box(x, hy - 0.06, z, k, hy, k * R.range(0.6, 0.95), yaw, 0.7);
      if (hy > 0.2) { zb(x, z, k * 0.9, k * 0.6, yaw, -1, hy * 2 - 0.06); zf(x, z, k * 0.9, k * 0.6, yaw, hy * 2 - 0.06); }
    }
  };

  // ---- the ring wall: sixteen lengths, each in four pieces of its own height (0: gone), south first and round by the east
  const N = 16, T = GREY.thick, L = GREY.R * Math.tan(Math.PI / N) + T / 2 * Math.tan(Math.PI / N), H = GREY.wall;
  const TOPS = [null, [H, H, H, H], [H, H, H, H], [H, H, 3.6, 2.0], null, [1.6, 3.0, 4.4, 4.4], [H, H, H, H], [H, H, H, 4.3],
    [4.0, 4.0, 3.2, 2.6], [1.9, 1.5, 1.2, 1.7], [2.4, 3.2, 3.2, 4.4], [H, H, H, 3.4], null, [2.2, 3.8, H, H], [H, H, H, H], [H, H, H, H]];
  const segAt = (i, x, z) => { const a = i * Math.PI * 2 / N, c = Math.cos(a), s = Math.sin(a); return [GREY.R * s + x * c + z * s, GREY.R * c - x * s + z * c, a]; };
  for (let i = 0; i < N; i++) {
    const tops = TOPS[i]; if (!tops) continue;
    const n = tops.length, hl = L / n;
    for (let k = 0; k < n; k++) {
      const h = tops[k], x = -L + hl * (2 * k + 1), [u, w, a] = segAt(i, x, 0);
      stone(u, w, hl + 0.01, T / 2, -1.6, h, a);
      /* the parapet: a kerb half a metre high, which an archer sees over and no foot crosses, and a merlon standing on it
         between each two pieces. None stands by the two posts either side of the gate, where it would hide the path */
      if (h === H) { const [pu, pw] = segAt(i, x, T / 2 - 0.24); stone(pu, pw, hl + 0.01, 0.24, h, h + 0.5, a, { foot: 1 });
        if (k < n - 1 && tops[k + 1] === H && i !== 1 && i !== 15) { const [mu, mw] = segAt(i, x + hl, T / 2 - 0.24); stone(mu, mw, 0.5, 0.24, h + 0.5, h + (i % 5 === 2 && k === 1 ? 0.8 : 1.3), a, { foot: 1 }); } }
      else if (R() < 0.7) { const [bu, bw] = segAt(i, x + R.range(-0.4, 0.4), R.range(-0.4, 0.4)); M.ink(R.pick(GREYS), SURF.block, 0.14).box(bu, h + 0.14, bw, 0.34, 0.15, 0.26, a + R() * 2, 0.8); }   /* a loose block left on a broken top */
    }
    /* a buttress against the outer face of a whole length */
    if (tops.every((h) => h >= 4.3) && i % 2 === 0) { const [bu, bw, a] = segAt(i, 0, T / 2 + 0.45); stone(bu, bw, 0.7, 0.45, -2, 3.4, a, { hex: 0x6d6e66 }); const [cu, cw] = segAt(i, 0, T / 2 + 0.25); stone(cu, cw, 0.6, 0.25, 3.4, 4.3, a, { hex: 0x76776e }); }
  }
  /* the two posts either side of the gate, boarded in by those who keep them now: planks knee high along the walk's
     inner edge and across it at each end. An archer sees over them and stays behind them; anyone else steps over */
  for (const i of [1, 15]) {
    const zi = -T / 2 + 0.07, zo = T / 2 - 0.5, xe = L - 0.35;
    const board = (x, z, hx, hz) => { const [u, w, a] = segAt(i, x, z); M.ink(R.pick(PLANKS), SURF.wood, 0.12).box(u, H + 0.27, w, hx, 0.27, hz, a); zb(u, w, hx, hz, a, H, H + 0.54); };
    board(0, zi, xe, 0.05); board(-xe, (zi + zo) / 2, 0.05, (zo - zi) / 2); board(xe, (zi + zo) / 2, 0.05, (zo - zi) / 2);
    for (const x of [-xe, -xe / 3, xe / 3, xe]) { const [u, w, a] = segAt(i, x, zi); M.ink(BEAM, SURF.wood, 0.1).box(u, H + 0.34, w, 0.06, 0.34, 0.07, a); }
  }
  /* what came off the wall, lying outside it and in: most at the slumped corner, where it is the step up */
  { const [u, w] = segAt(9, 0.6, 2.2); rubble(u, w, 2.6, 16, 0.62); const [u2, w2] = segAt(9, -0.5, -2.0); rubble(u2, w2, 2.0, 9, 0.45); }
  { const [u, w] = segAt(10, -2, 1.9); rubble(u, w, 1.8, 7, 0.5); } { const [u, w] = segAt(8, 2.6, 1.9); rubble(u, w, 1.6, 6, 0.45); }
  for (const [i, x] of [[3, 3.3], [5, -3.3], [11, 3.4], [13, -3.4]]) { const [u, w] = segAt(i, x, R.range(-0.6, 0.6)); rubble(u, w, 1.7, 8, 0.5); }

  // ---- the two breaches, patched in palisade: pointed stakes on two rails. The east one has a gap in it
  const palisade = (i, gap) => {
    const z = -0.35, n = Math.round(L * 2 / 0.34);
    for (let k = 0; k < n; k++) {
      const x = -L + 0.17 + k * 0.34; if (gap && x > gap[0] && x < gap[1]) continue;
      const [u, w] = segAt(i, x, z + R.range(-0.05, 0.05)), h = R.range(2.9, 3.4), r = R.range(0.13, 0.16);
      M.ink(R.pick(STAKE), SURF.wood, 0.14).drum(u, -0.5, w, r, r * 0.92, h + 0.5 - 0.4, 6, false, 0.75).drum(u, h - 0.4, w, r * 0.92, 0, 0.4, 6, false, 1);
    }
    const run = (x0, x1) => { const [u, w, a] = segAt(i, (x0 + x1) / 2, z); zb(u, w, (x1 - x0) / 2, 0.17, a, -2, 3.1);
      for (const y of [0.9, 2.2]) { const [ru, rw] = segAt(i, (x0 + x1) / 2, z - 0.2); wood(ru, y, rw, (x1 - x0) / 2, 0.06, 0.05, a, BEAM); } };
    if (gap) { run(-L, gap[0]); run(gap[1], L); } else run(-L, L);
    if (gap) for (let k = 0; k < 4; k++) { const [u, w, a] = segAt(i, (gap[0] + gap[1]) / 2 + R.range(-0.5, 0.5), -1.6 - k * 0.42); M.ink(R.pick(STAKE), SURF.wood, 0.14).log(u, 0.12, w, 0.13, 1.6, 6, a + 1.2 + R.range(-0.25, 0.25)); }   /* the stakes pulled out of it, lying inside */
  };
  palisade(4, [0.4, 2.2]); palisade(12, null);

  // ---- the gatehouse: two piers, the arch between them in ten courses, a deck over it, a turret's stub at each outer corner
  {
    const w0 = 17.4, w1 = 22.8, wc = (w0 + w1) / 2, hw = (w1 - w0) / 2, half = 1.7, HG = H;
    for (const s of [-1, 1]) stone(s * (half + 1.5), wc, 1.5, hw, -1.6, HG, 0, { hex: 0x77786f });
    const K = 10; for (let k = 0; k < K; k++) { const u = -half + (k + 0.5) * half * 2 / K, e = Math.max(Math.abs(u) - half / K * 0.5, 0) / half, y0 = 2.5 + 1.6 * Math.sqrt(Math.max(0, 1 - e * e)); stone(u, wc, half / K + 0.005, hw, y0, HG, 0, { high: true, hex: k % 2 ? 0x6f7068 : 0x7b7c73, foot: 0.7 }); }
    /* the arch's ring, proud of the face on both sides, and its keystone */
    for (const f of [w0 - 0.07, w1 + 0.07]) { for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9, u = Math.cos(a) * (half + 0.2), y = 2.5 + Math.sin(a) * 1.8; M.ink(k === 4 ? 0x8d8e84 : 0x64655e, SURF.block, 0.1).box(u, y, f, 0.3, k === 4 ? 0.36 : 0.24, 0.07, 0, 1); }
      for (const s of [-1, 1]) M.ink(0x64655e, SURF.block, 0.1).box(s * (half + 0.2), 1.25, f, 0.24, 1.25, 0.07, 0, 0.8); }
    stone(0, w1 - 0.24, half + 2.1, 0.24, HG, HG + 0.5, 0, { foot: 1 }); for (const u of [-1.9, 0, 1.9]) stone(u, w1 - 0.24, 0.5, 0.24, HG + 0.5, HG + 1.3, 0, { foot: 1 });   // the parapet over the gate, and its merlons
    stone(-(half + 2.4), w1 - 0.8, 0.8, 0.8, HG, HG + 2.3, 0, { high: true }); stone(half + 2.4, w1 - 0.8, 0.8, 0.8, HG, HG + 1.2, 0, { high: true });
    M.ink(R.pick(GREYS), SURF.block, 0.14).box(half + 2.2, HG + 1.36, w1 - 0.9, 0.36, 0.16, 0.3, 0.6, 0.8);
    /* an iron bracket where a gate hung, and the gate's own timber lying in the passage's mouth, out of the way */
    M.ink(0x2c2a27, SURF.plain, 0.05).box(-half + 0.05, 2.1, w0 + 0.5, 0.05, 0.08, 0.16).box(-half + 0.05, 0.6, w0 + 0.5, 0.05, 0.08, 0.16);
    /* the lintel of an inner door, down in the yard: a long stone to crouch a fight behind */
    stone(3.6, 13.2, 1.7, 0.42, -0.2, 0.75, 0.5, { surf: SURF.block, hex: 0x7f8076 });
  }

  // ---- the stair to the walk: a flight up the inside of the wall west of the gate, rising toward it
  {
    const i = 14, n = 15, run = 0.5, x0 = -3.7, zc0 = -T / 2 - 0.62, hwid = 0.62, rise = H / n;
    for (let k = 0; k < n; k++) {
      const [u, w, a] = segAt(i, x0 + run * (k + 0.5), zc0), top = rise * (k + 1);
      M.ink(k % 2 ? 0x77786f : 0x6c6d65, SURF.ruin, 0.1).box(u, (top - 0.5) / 2, w, run / 2 + 0.005, (top + 0.5) / 2, hwid, a, 0.8);
      if (top > 0.75) zb(u, w, run / 2, hwid, a, -1, top - 0.4);   /* solid from the side, and never in the way of one on the flight */
    }
    const [u, w, a] = segAt(i, x0 + run * n / 2, zc0), hl = run * n / 2;
    zone.floor(...greyAt(u, w), hl, hwid, a + GREY.rot, (lx) => Y + clamp((lx + hl + run * 0.5) / (hl * 2), 0, 1) * H);
  }

  // ---- the tower
  {
    const K = TOWER, cu = K.u, cw = K.w, O = K.half, I = K.half - K.wall, mid = O - K.wall / 2, F = K.floors;
    const at = (tu, tw) => [cu + tu, cw + tw];
    /* its walls, each in three pieces with a top of its own. North and south run the whole width; east and west between them */
    const NORTH = [20.9, 21.0, 20.8], SOUTH = [21.0, 19.8, 18.6], WEST = [21.0, 20.4, 21.0], EAST = [21.0, 20.0, 18.6];
    for (let k = 0; k < 3; k++) {
      const tu = -O + 1.5 + k * 3;
      stone(...at(tu, -mid), 1.5, K.wall / 2, -1.6, NORTH[k], 0, { high: true });
      if (k !== 1) stone(...at(tu, mid), 1.5, K.wall / 2, -1.6, SOUTH[k], 0, { high: true });
      else { stone(...at(-1.15, mid), 0.35, K.wall / 2, -1.6, SOUTH[k], 0, { high: true }); stone(...at(1.15, mid), 0.35, K.wall / 2, -1.6, SOUTH[k], 0, { high: true }); stone(...at(0, mid), 0.8, K.wall / 2, 2.6, SOUTH[k], 0, { high: true, foot: 0.6 }); }
      const tw = -I + 1.1 + k * 2.2;
      stone(...at(-mid, tw), K.wall / 2, 1.1, -1.6, WEST[k], 0, { high: true }); stone(...at(mid, tw), K.wall / 2, 1.1, -1.6, EAST[k], 0, { high: true });
    }
    /* a plinth round its foot, a string course at each floor, quoins up the four corners, and slits: what makes it a tower */
    for (const [tu, tw, hu, hw] of [[0, -O - 0.2, O + 0.4, 0.2], [-O - 0.2, 0, 0.2, O], [O + 0.2, 0, 0.2, O]]) stone(...at(tu, tw), hu, hw, -1.6, 1.1, 0, { hex: 0x6a6b63 });
    for (const s of [-1, 1]) stone(...at(s * (O - 1.55), O + 0.2), 1.75, 0.2, -1.6, 1.1, 0, { hex: 0x6a6b63 });
    for (const y of [F[0], F[1], F[2]]) { M.ink(0x8a8b81, SURF.block, 0.08); M.box(...[cu, y, cw - O - 0.06], O + 0.1, 0.14, 0.07, 0, 1).box(cu, y, cw + O + 0.06, O + 0.1, 0.14, 0.07, 0, 1).box(cu - O - 0.06, y, cw, 0.07, 0.14, O + 0.1, 0, 1).box(cu + O + 0.06, y, cw, 0.07, 0.14, O + 0.1, 0, 1); }
    for (const [su, sw] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const top = Math.min(su < 0 ? 21 : sw < 0 ? 21 : 18.6, 21); for (let y = 0.3; y < top - 0.5; y += 0.62) { const long = Math.round(y / 0.62) % 2; M.ink(long ? 0x8b8c82 : 0x7f8077, SURF.block, 0.08).box(cu + su * (O + 0.03 - (long ? 0.42 : 0.24)), y, cw + sw * (O + 0.03 - (long ? 0.24 : 0.42)), long ? 0.42 : 0.24, 0.26, long ? 0.24 : 0.42, 0, 1); } }
    M.ink(0x070707, 0, 0);
    for (const y of [7.6, 12.6, 17.2]) { M.box(cu - 1.6, y, cw - O - 0.02, 0.11, 0.7, 0.02, 0, 1).box(cu + 1.6, y, cw - O - 0.02, 0.11, 0.7, 0.02, 0, 1).box(cu - O - 0.02, y, cw, 0.02, 0.7, 0.11, 0, 1).box(cu + O + 0.02, y, cw - 1.2, 0.02, 0.7, 0.11, 0, 1); if (y < 15) M.box(cu - 2, y, cw + O + 0.02, 0.11, 0.7, 0.02, 0, 1).box(cu + 2, y, cw + O + 0.02, 0.11, 0.7, 0.02, 0, 1); }
    /* the door's dressed jambs and its lintel */
    M.ink(0x8a8b81, SURF.block, 0.08).box(cu - 0.92, 1.3, cw + O + 0.05, 0.14, 1.3, 0.08, 0, 0.8).box(cu + 0.92, 1.3, cw + O + 0.05, 0.14, 1.3, 0.08, 0, 0.8).box(cu, 2.76, cw + O + 0.05, 1.2, 0.18, 0.08, 0, 1);

    /* inside: a stub of the stair, a slab left in the wall on two corbels */
    const stub = (tu, tw, hu, hw, top) => {
      const [u, w] = at(tu, tw); M.ink(R.pick([0x8a8b81, 0x7f8077]), SURF.block, 0.1).box(u, top - 0.17, w, hu, 0.17, hw, 0, 0.75);
      const wallU = Math.abs(tu) > Math.abs(tw) ? Math.sign(tu) : 0, wallW = wallU ? 0 : Math.sign(tw);
      for (const s of [-0.55, 0.55]) M.ink(0x64655e, SURF.block, 0.1).box(u + wallU * (hu - 0.22) + (wallU ? 0 : s * hu), top - 0.56, w + wallW * (hw - 0.22) + (wallW ? 0 : s * hw), wallU ? 0.22 : 0.12, 0.22, wallW ? 0.22 : 0.12, 0, 0.7);
      zb(u, w, hu, hw, 0, top - 0.34, top); zf(u, w, hu, hw, 0, top, true);
    };
    /* what is left of a floor: planks on joists, between u0..u1 and w0..w1 of the tower's frame */
    const deck = (u0, u1, w0, w1, top, alongU) => {
      const [u, w] = at((u0 + u1) / 2, (w0 + w1) / 2), hu = (u1 - u0) / 2, hw = (w1 - w0) / 2;
      if (alongU) { for (let z = w0 + 0.14; z < w1; z += 0.28) wood(u + R.range(-0.03, 0.03), top - 0.05, cw + z, hu - R.range(0, 0.12), 0.05, 0.13); for (const x of [u0 + 0.5, (u0 + u1) / 2, u1 - 0.5]) wood(cu + x, top - 0.21, w, 0.09, 0.11, hw, 0, BEAM); }
      else { for (let x = u0 + 0.14; x < u1; x += 0.28) wood(cu + x, top - 0.05, w + R.range(-0.03, 0.03), 0.13, 0.05, hw - R.range(0, 0.12)); for (const z of [w0 + 0.5, (w0 + w1) / 2, w1 - 0.5]) wood(u, top - 0.21, cw + z, hu, 0.11, 0.09, 0, BEAM); }
      zb(u, w, hu, hw, 0, top - 0.32, top); zf(u, w, hu, hw, 0, top, true);
    };
    /* the way up, from the floor: fallen stone in the south-west corner, then round the well */
    stone(...at(-2.25, 2.25), 1.05, 1.05, -0.2, 1.3, 0, { surf: SURF.block, hex: 0x77786f }); stone(...at(-0.95, 2.6), 0.5, 0.6, -0.2, 0.32, 0.2, { surf: SURF.block });
    stub(-2.65, 0.3, 0.65, 1.0, 3.2); stub(-2.65, -1.9, 0.65, 0.9, F[0]);   /* the second is level with the floor it leads onto, and meets it */
    deck(-2.0, I, -I, -1.5, F[0], true);                         // the first floor's north side
    stub(2.65, -0.6, 0.65, 0.8, 6.8); stub(2.65, 1.9, 0.65, 0.8, 8.5); stub(0.9, 2.65, 0.6, 0.65, 9.3);
    deck(-I, 0, 0.2, I, F[1], false);                            // the second floor's south-west quarter
    stub(-2.65, -0.9, 0.65, 0.8, 11.8); stub(-1.4, -2.65, 1.0, 0.65, 13.5);
    deck(0.4, I, -I, 0.4, F[2], true);                           // the third floor's north-east quarter
    stub(2.65, 1.3, 0.65, 0.7, 16.8); stub(1.0, 2.65, 0.8, 0.65, 18.5);
    /* what is left of the roof: the west side of it, stone flags on the last vault's haunch */
    { const [u, w] = at((-I - 0.5) / 2, 0), hu = (I - 0.5) / 2; M.ink(0x76776e, SURF.ruin, 0.1).box(u, F[3] - 0.25, w, hu, 0.25, I, 0, 0.7); zb(u, w, hu, I, 0, F[3] - 0.5, F[3]); zf(u, w, hu, I, 0, F[3], true);
      for (let k = 0; k < 5; k++) M.ink(R.pick(GREYS), SURF.block, 0.14).box(u + hu + 0.1 + R.range(-0.1, 0.25), F[3] - 0.3 - R.range(0, 0.3), cw - I + 0.7 + k * 1.3, 0.3, 0.2, 0.42, R.range(-0.3, 0.3), 0.7); }
    /* a pole on the highest corner, its banner long gone to a rag */
    M.ink(BEAM, SURF.wood).drum(cu - O + 0.6, 21, cw - O + 0.6, 0.06, 0.04, 3.4, 6); M.ink(0x4a4a44, SURF.cloth, 0.08).cloth([cu - O + 0.6, 24.3, cw - O + 0.6], [cu - O + 1.5, 24.2, cw - O + 0.6], [cu - O + 1.35, 23.75, cw - O + 0.6], [cu - O + 0.6, 23.6, cw - O + 0.6], 1);
    /* the roof's chest, against the north wall, its front to the south, where the climb comes up */
    { const [u, w] = at(-1.9, -2.45), [x, z] = greyAt(u, w); out.chests.push({ id: 'greywatch-top', x, z, yaw: yawTo(0, 1), reach: 2, up: Y + F[3] - zone.groundAt(x, z, 1e9) }); }
  }

  // ---- the yard
  const tent = (u, w, yaw, col, s) => {
    const c = Math.cos(yaw), sn = Math.sin(yaw), P = (x, z) => [u + x * c + z * sn, w - x * sn + z * c];
    M.ink(col, SURF.cloth, 0.1).roof(u, 0.02, w, 2.2 * s, 1.5 * s, 1.9 * s, yaw, 0x15110e, 0.02);
    for (const e of [-1, 1]) { const [pu, pw] = P(e * 2.2 * s, 0); wood(pu, 1.0 * s, pw, 0.045, 1.0 * s, 0.045, yaw, BEAM); }
    for (const [hz, y0, y1] of [[1.25, -1, 0.55], [0.85, 0.55, 1.15], [0.42, 1.15, 1.75]]) zb(u, w, 2.2 * s, hz * s, yaw, y0 * s, y1 * s);
  };
  const fire = (u, w, r = 1) => {
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; M.ink(0x5a564e, SURF.stone).box(u + Math.cos(a) * 0.7, 0.08, w + Math.sin(a) * 0.7, 0.15, 0.12, 0.12, a); }
    M.ink(0x2a1a10, SURF.wood).log(u, 0.16, w, 0.07, 0.5, 6, 0.5).log(u, 0.2, w, 0.07, 0.5, 6, 2.1).log(u, 0.24, w, 0.06, 0.45, 6, 3.6);
    M.ink(0xff8030, SURF.ember, 0).box(u, 0.1, w, 0.32, 0.06, 0.32, 0.4, 1);
    /* a pot on an iron tripod over it */
    M.ink(0x2c2a27, SURF.plain, 0.05); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.4; M.box(u + Math.cos(a) * 0.42, 0.62, w + Math.sin(a) * 0.42, 0.025, 0.64, 0.025, 0, 1); }
    M.drum(u, 0.62, w, 0.2, 0.26, 0.3, 8, false);
    const [x, z] = greyAt(u, w); out.fires.push({ x, y: Y + 0.25, z, r }); out.smokes.push({ x, y: Y + 1.2, z, k: 1 }); zc(u, w, 0.72, -1, 1.25);
  };
  const cask = (u, w, s = 1) => { M.ink(0x6b4f33, SURF.wood, 0.1).drum(u, 0, w, 0.3 * s, 0.32 * s, 0.85 * s, 9, true); M.ink(0x2c2a27, SURF.plain, 0.05).drum(u, 0.18 * s, w, 0.325 * s, 0.325 * s, 0.04, 9, false).drum(u, 0.62 * s, w, 0.33 * s, 0.33 * s, 0.04, 9, false); zc(u, w, 0.33 * s, -1, 0.85 * s); zf(u, w, 0.23 * s, 0.23 * s, 0, 0.85 * s); };
  const crate = (u, w, s, yaw, y = 0) => { wood(u, y + s, w, s, s, s, yaw, 0x6b4f33); wood(u, y + s * 2 + 0.015, w, s * 1.03, 0.02, s * 1.03, yaw, BEAM); zb(u, w, s, s, yaw, y - (y ? 0 : 1), y + s * 2 + 0.035); zf(u, w, s, s, yaw, y + s * 2 + 0.035); };

  fire(2.2, 5.4);
  /* logs to sit on by it */
  for (const [u, w, yaw] of [[4.3, 6.2, 1.2], [1.4, 7.6, 0.1], [0.2, 4.2, 1.9]]) { M.ink(0x4f3e2b, SURF.wood, 0.14).log(u, 0.2, w, 0.21, 0.85, 7, yaw); const c = Math.cos(yaw), s = Math.sin(yaw); zone.wall(...greyAt(u - 0.85 * c, w + 0.85 * s), ...greyAt(u + 0.85 * c, w - 0.85 * s), 0.4, Y - 1, Y + 0.41); }
  tent(-10.2, 7.6, 0.9, 0x6a5a40, 0.95); tent(10.4, 10.2, -0.75, 0x5c5240, 0.9);
  tent(-11.6, -3.4, 1.75, 0x4d4a3c, 1.25);                       // the chief's, the largest, by the west palisade
  /* the strongbox, beside the chief's tent and facing the yard: locked (`lock`, game/play.js) */
  { const [x, z] = greyAt(-8.6, -6.6); out.chests.push({ id: 'greywatch-box', x, z, yaw: yawTo(1, 0.35), reach: 2, lock: 2 }); }
  /* the horse line along the east wall: four posts, a rail, tethers hanging, a trough and a heap of old hay. No horses */
  {
    const pts = [[14.2, -6.4], [14.9, -3.4], [15.3, -0.4], [15.2, 2.6]];
    for (const [u, w] of pts) { M.ink(BEAM, SURF.wood, 0.1).drum(u, -0.3, w, 0.09, 0.08, 1.6, 6, true); zc(u, w, 0.1, -1, 1.3); }
    for (let k = 0; k < 3; k++) { const [a, b] = [pts[k], pts[k + 1]], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; M.ink(0x5a4630, SURF.wood, 0.1).log((a[0] + b[0]) / 2, 1.12, (a[1] + b[1]) / 2, 0.055, l, 6, yaw); zone.wall(...greyAt(a[0], a[1]), ...greyAt(b[0], b[1]), 0.14, Y + 0.95, Y + 1.2);
      for (const t of [0.3, 0.7]) M.ink(0x8d7c54, SURF.cloth, 0.05).box(lerp(a[0], b[0], t), 0.8, lerp(a[1], b[1], t), 0.015, 0.3, 0.015, 0, 1); }
    wood(12.9, 0.3, -2.2, 0.32, 0.3, 1.2, 0.12, 0x5a4630); M.ink(0x15110e, 0, 0.02).box(12.9, 0.56, -2.2, 0.24, 0.05, 1.1, 0.12, 1); zb(12.9, -2.2, 0.32, 1.2, 0.12, -1, 0.6); zf(12.9, -2.2, 0.32, 1.2, 0.12, 0.6);
    M.ink(0x9a8a4c, SURF.thatch, 0.12).drum(13.4, -0.1, 4.6, 1.0, 0.5, 0.55, 9, true, 0.8); zc(13.4, 4.6, 0.85, -1, 0.45); zf(13.4, 4.6, 0.55, 0.55, 0, 0.45);
  }
  /* the dry well, a slab drawn over its mouth */
  { const u = 6.4, w = -0.4; M.ink(0x71726a, SURF.ruin, 0.1).drum(u, -0.3, w, 1.12, 1.05, 1.12, 12, false, 0.75); M.ink(0x5d5e57, SURF.block, 0.1).drum(u, 0.74, w, 1.02, 1.02, 0.08, 12, true, 1); zc(u, w, 1.1, -1, 0.82); zf(u, w, 0.74, 0.74, 0, 0.82); zf(u, w, 0.74, 0.74, Math.PI / 4, 0.82);
    for (const s of [-1, 1]) { M.ink(BEAM, SURF.wood, 0.1).box(u + s * 0.95, 1.3, w, 0.07, 0.6, 0.07); zc(u + s * 0.95, w, 0.1, 0.8, 1.9); } M.ink(BEAM, SURF.wood, 0.1).log(u, 1.86, w, 0.06, 1.05, 6, 0); }
  /* two footings of an older building, chest high: what to stand behind when the archers have seen you */
  stone(-5.4, 12.2, 2.3, 0.4, -0.3, 1.25, 0.15); stone(-7.5, 10.6, 0.4, 1.5, -0.3, 0.95, 0.15); stone(8.2, 14.0, 1.9, 0.4, -0.3, 1.3, -0.5);
  stone(-3.0, -1.2, 0.4, 1.7, -0.3, 1.2, -0.1); rubble(-4.2, 11.4, 1.4, 5, 0.4); rubble(8.6, 13, 1.2, 4, 0.4);
  /* stores: casks and crates by the fire and by the gate's stair */
  cask(5.6, 3.2); cask(6.3, 3.9, 0.9); crate(7.2, 2.6, 0.42, 0.3); crate(7.25, 2.62, 0.3, 0.9, 0.875);
  crate(-6.2, 3.2, 0.45, 0.6); cask(-7.1, 4.1); crate(-10.4, 13.2, 0.4, 0.2); cask(-9.3, 13.9, 0.95);
  /* the banner's pole, down across the yard */
  M.ink(BEAM, SURF.wood, 0.1).log(-2.6, 0.09, 14.6, 0.07, 2.6, 6, 0.35); M.ink(0x4a4a44, SURF.cloth, 0.08).box(-4.9, 0.04, 15.6, 0.5, 0.03, 0.32, 0.4, 1);

  // ---- the path's two marker stones, leaning, where it leaves the road's side of the slope
  for (const t of [0.3, 0.62]) { const i = Math.round(t * (WAY.length - 2)), p = WAY[i], q = WAY[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), x = p.x - dz / l * 2.8, z = p.z + dx / l * 2.8, y = heightAt(x, z) - 0.2, h = 0.62;
    M.at(x, y, z, R() * 3); M.m.multiply(new THREE.Matrix4().makeRotationZ(0.12)); M.ink(0x7a7b71, SURF.block, 0.1).box(0, h, 0, 0.3, h, 0.2, 0, 0.75); M.at(GREY.x, Y, GREY.z, GREY.rot); zone.circle(x, z, 0.34, y - 1, y + h * 2); }

  M.surfAt = null; g.add(M.mesh('deepwood:greywatch'));
  return out;
}

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js), as the lesser gate does: the level ground
   under it, what is built, the path and the trodden yard, the cleared wood, the name over the place and its outlaws */
export function greywatch(def) {
  const raw0 = def.raw, build0 = def.build, paint0 = def.paint, forest0 = def.forest;
  def.raw = (x, z, far) => greyLand(raw0(x, z, far), x, z);
  def.build = function* (g, zone) {
    const out = yield* build0(g, zone); yield; const fort = build(g, zone);
    for (const k of ['chests', 'fires', 'smokes']) out[k] = [...(out[k] || []), ...fort[k]];
    return out;
  };
  def.paint = function* (g, T) {
    yield* paint0(g, T); yield;
    T.stroke(WAY, 3.4, '#600000', 1.6); T.stroke(WAY, 1.6, '#8c0000', 0.8);   // the path, narrower than the road
    T.disc(GREY.x, GREY.z, GREY.R + 2.5, '#008000', 2.5);                         // the yard and under the wall, trodden bare
  };
  def.forest = (x, z, h) => forest0(x, z, h) * greyClear(x, z);
  def.names = [...(def.names || []), [GREY.x, GREY.z, 46, GREY.name]];
  def.foes.push(...FOES);
  return def;
}
